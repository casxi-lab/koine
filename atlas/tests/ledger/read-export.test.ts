// Reading the export (koine/0.3/A05/T02 D3; the start record's inventory,
// progress/data/koine-0.3/a05-t02-inventory.tsv, rows no 28–35, and the scan's rows, no 48–122 and the
// batch 2 appended ones, progress/data/koine-0.3/a05-t02-b2-scan.tsv): which projects are switched (the
// ledger effectivity table), which export and which stage directory is read (DD-214), and that a switched
// stage reads its status rows, decisions and findings from the rendered page while its pointer page is
// read only for its exception sections. The samples are the importer's (tests/fixtures/import/, 护栏 8),
// exported through batch 1's importer and renderer (fixture-read.ts).

import { afterEach, describe, expect, it } from 'vitest';
import { GitRepo } from '../../extractor/lib/git.ts';
import { Snapshot, type ExtractCtx } from '../../extractor/lib/context.ts';
import { effectivityTable, readLedgerView, renderedPage, type LedgerView } from '../../extractor/lib/ledger-view.ts';
import { withTableSpec } from '../../extractor/lib/spec.ts';
import { vocab } from '../../extractor/lib/vocab.ts';
import { extractStatus, type StatusPart } from '../../extractor/sources/status.ts';
import { configureIds, idKeys } from '../../shared/ids.ts';
import { toRoot } from '../../ledger/import/links.ts';
import { branchFiles, chain, commitBranch } from '../lib/ledger-branch.ts';
import { ReadRepo, TS, pointerPage, tracking } from './fixture-read.ts';

const LIMIT = { timeout: 120_000 };
const repos: ReadRepo[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.remove();
});
const repo = (...a: ConstructorParameters<typeof ReadRepo>) => {
  const r = new ReadRepo(...a);
  repos.push(r);
  return r;
};

/** Run `fn` with koine's own table spec and its keys as the run's. */
async function withKoineSpec<T>(fn: () => Promise<T>): Promise<T> {
  const before = idKeys();
  configureIds(vocab(TS).ids);
  try {
    return await withTableSpec(TS, fn);
  } finally {
    configureIds(before);
  }
}

/** The context of a commit of the repository (what the status reader needs). */
function ctxAt(r: ReadRepo, commit: string): ExtractCtx {
  const build = new GitRepo(r.work, 'casxi-build');
  const snap = new Snapshot(build, commit);
  return { build, buildHead: commit, repos: {}, infos: [], snap, src: (p, l, e, a) => snap.src(p, l, e, a) } as ExtractCtx;
}
const viewAt = (r: ReadRepo, commit: string, env: NodeJS.ProcessEnv = {}): Promise<LedgerView> =>
  withKoineSpec(() => { const c = ctxAt(r, commit); return readLedgerView(c.snap, c.build, env); });
const statusAt = (r: ReadRepo, commit: string): Promise<StatusPart> => withKoineSpec(() => extractStatus(ctxAt(r, commit)));

describe('which projects are switched and which export is read (no 28, 35)', () => {
  it('the effectivity table: 台账 is switched; 影子, 已回退 and no row are read from the pages; a row it cannot read is an error', () => {
    const src = () => ({ repo: 'casxi-build', sha: '0'.repeat(40), path: 'docs/governance/tracking.md' });
    const t = withTableSpec(TS, () => effectivityTable(tracking({ koine: ['0.3', '台账'], kalyx: ['0.2', '影子'], kyto: ['0.1', '已回退'] }), src));
    expect(t.rows.map(r => [r.project, r.stage, r.state])).toEqual([['koine', '0.3', '台账'], ['kalyx', '0.2', '影子'], ['kyto', '0.1', '已回退']]);
    expect(t.diagnostics).toEqual([]);
    const bad = withTableSpec(TS, () => effectivityTable(tracking({ koine: ['0.3', '切换'], kosmo: ['x', '台账'], nobody: ['0.1', '台账'] }), src));
    expect(bad.rows).toEqual([]);
    expect(bad.diagnostics.map(d => [d.level, d.code])).toEqual([['error', 'ledger-table-row'], ['error', 'ledger-table-row'], ['error', 'ledger-table-row']]);
  });

  it('no switched project: only tracking.md is read, not the branch (the bundle stays the one before)', LIMIT, async () => {
    const r = repo({ koine: ['0.3', '影子'] });
    const v = await viewAt(r, r.git('rev-parse', 'HEAD').trim());
    expect(v.switched.size).toBe(0);
    expect(v.sha).toBeUndefined();
    expect(v.diagnostics).toEqual([]);
  });

  it('a switched project without a ledger branch is an error; its stage reads PLANNED, NOT RUN', LIMIT, async () => {
    const r = repo();
    const c = r.cutover('koine');
    const v = await viewAt(r, c);
    expect(v.diagnostics.map(d => [d.level, d.code])).toEqual([['error', 'ledger-export-missing']]);
    expect(v.switched.get('koine')?.page).toBeUndefined();
  });

  it('reads the stage of the table at the branch tip; a new stage has no directory yet; an old commit reads its stage (DD-214)', LIMIT, async () => {
    const r = repo();
    const a = r.git('rev-parse', 'HEAD').trim();
    await r.exportAt(a);
    const c = r.cutover('koine');
    const v = await viewAt(r, c);
    expect(v.diagnostics).toEqual([]);
    expect(v.switched.get('koine')?.dir).toBe('snapshot/koine-0.3');
    expect(v.switched.get('koine')?.page).toContain('由台账生成，非权威');
    // the instantiation of 0.4 changes the table's 阶段: the tip has no snapshot/koine-0.4/ yet, and keeps koine-0.3/
    const d = r.merge({ 'docs/governance/tracking.md': tracking({ koine: ['0.4', '台账'] }) });
    const w = await viewAt(r, d);
    expect(w.switched.get('koine')?.dir).toBe('snapshot/koine-0.4');
    expect(w.switched.get('koine')?.page).toBeUndefined();
    expect(w.diagnostics.map(x => [x.level, x.code])).toEqual([['info', 'ledger-export-pending']]);
    // a commit whose table still says 0.3 reads 0.3 at the same tip
    expect((await viewAt(r, c)).switched.get('koine')?.page).toBe(v.switched.get('koine')?.page);
  });

  it('a branch that is not what the export writes is an error (ledger/export/branch.ts)', LIMIT, async () => {
    const r = repo();
    const events = chain([{ type: 'slots.set', project: 'koine', subject: 'koine', payload: { slots: 6, decision: 'OD-D274', date: '2026-12-05' } }]);
    const files = branchFiles(events, { [renderedPage('koine', '0.3')]: '# x（由台账生成，非权威）\n' });
    commitBranch(r.work, { ...files, '.github/workflows/x.yml': 'on: push\n' }, '2026-12-07T09:00:00Z');
    const v = await viewAt(r, r.cutover('koine'));
    expect(v.diagnostics.map(d => [d.level, d.code])).toEqual([['error', 'ledger-export-unreadable']]);
  });

  it('ATLAS_LEDGER_REF names another ref of the branch', LIMIT, async () => {
    const r = repo();
    const a = r.git('rev-parse', 'HEAD').trim();
    const first = (await r.exportAt(a)).commit;
    r.git('update-ref', 'refs/heads/pinned', first);
    r.git('update-ref', '-d', 'refs/heads/ledger');
    const c = r.cutover('koine');
    expect((await viewAt(r, c)).diagnostics.map(d => d.code)).toEqual(['ledger-export-missing']);
    expect((await viewAt(r, c, { ATLAS_LEDGER_REF: 'pinned' })).sha).toBe(first);
  });
});

/** A status row, finding or decision as compared across the cutover: the facts, not where they were read. */
const facts = (s: StatusPart, project: string) => ({
  rows: Object.values(s.status).filter(x => x.id.startsWith(`${project}/`)).map(x => [x.id, x.work, x.result, toRoot(x.note ?? '', x.src.path)]).sort(),
  findings: s.entities.filter(e => e.kind === 'finding' && e.project === project).map(e => e as unknown as Record<string, unknown>)
    .map(f => [f.id, f.state, f.day, f.text, f.ownerTasks, f.assignees, f.sourceTask]).sort(),
  decisions: s.entities.filter(e => e.kind === 'owner-decision' && e.project === project).map(e => e as unknown as Record<string, unknown>)
    .map(o => [o.id, o.state, o.decidedDay ?? null, o.tasks]).sort(),
});

describe('a switched stage is read from the rendered page (no 28, 31, 32)', () => {
  it('across the cutover the same entities: the page before, the export after, with the export\'s source and seq', LIMIT, async () => {
    const r = repo();
    const a = r.git('rev-parse', 'HEAD').trim();
    const { commit: ledger } = await r.exportAt(a);
    const c = r.cutover('koine');
    const before = await statusAt(r, a);
    const after = await statusAt(r, c);
    const [x, y] = [facts(before, 'koine'), facts(after, 'koine')];
    expect(y.rows).toEqual(x.rows);
    expect(y.decisions).toEqual(x.decisions);
    // DD-201: RESOLVED on the page, but no record resolves it, so the ledger keeps it OPEN (等补记录; batch 1, no 6)
    const changed = (f: unknown[]) => f[0] === 'DD-201';
    expect(y.findings.filter(f => !changed(f))).toEqual(x.findings.filter(f => !changed(f)));
    expect(y.findings.find(changed)?.[1]).toBe('open');
    expect(x.findings.find(changed)?.[1]).toBe('resolved');
    // the rows come from the rendered page at the ledger commit; the pointer page gives none of the seven sections
    const row = after.status['koine/0.3/A05/T01'];
    expect([row.src.path, row.src.sha, row.page]).toEqual([renderedPage('koine', '0.3'), ledger, renderedPage('koine', '0.3')]);
    expect(after.nextItems.filter(n => n.task.startsWith('koine/'))).toEqual([]);
    const f = after.entities.find(e => e.id === 'DD-224') as { src?: { path: string }; ledger?: unknown };
    expect(f.src?.path).toBe(renderedPage('koine', '0.3'));
    expect(f.ledger).toEqual({});
    // the other projects are read from their pages as before
    expect(facts(after, 'kalyx')).toEqual(facts(before, 'kalyx'));
    const said = (ds: StatusPart['diagnostics']) => ds.filter(d => d.level !== 'info').map(d => [d.level, d.code, d.message, d.src?.path]);
    expect(said(after.diagnostics)).toEqual(said(before.diagnostics.filter(d => !d.src?.path.startsWith('progress/projects/koine-'))));
  });

  it('the pointer page is read only for its exception sections; its seven sections are never read (no 32)', LIMIT, async () => {
    const r = repo();
    await r.exportAt(r.git('rev-parse', 'HEAD').trim());
    // a pointer page that (wrongly) still holds a status row and a finding: neither is read
    const pointer = pointerPage('koine', '0.3').replace('## 任务\n\n', '## 任务\n\n| ID | 工作状态 | 验证结果 | 说明 |\n| --- | --- | --- | --- |\n| koine/0.3/A05/T02 | COMPLETE | PASS | 不读 |\n\n')
      .replace('### 已处置\n\n', '### 已处置\n\n| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |\n| --- | --- | --- | --- | --- | --- | --- |\n| DD-299 | 2026-12-06 | RESOLVED | 样例 | （中）不读 | — | — |\n\n');
    const c = r.cutover('koine');
    const d = r.merge({ 'progress/projects/koine-0.3.md': pointer });
    const s = await statusAt(r, d);
    expect(s.status['koine/0.3/A05/T02'].work).toBe('PLANNED');
    expect(s.status['koine/0.3/A05/T02'].src.path).toBe(renderedPage('koine', '0.3'));
    expect(s.entities.some(e => e.id === 'DD-299')).toBe(false);
    expect(c).not.toBe(d);
  });
});
