// Reading the export (koine/0.3/A05/T02 D3; the start record's inventory,
// progress/data/koine-0.3/a05-t02-inventory.tsv, rows no 28–35, and the scan's rows, no 48–122 and the
// batch 2 appended ones, progress/data/koine-0.3/a05-t02-b2-scan.tsv): which projects are switched (the
// ledger effectivity table), which export and which stage directory is read (DD-214), and that a switched
// stage reads its status rows, decisions and findings from the rendered page while its pointer page is
// read only for its exception sections. The samples are the importer's (tests/fixtures/import/, 护栏 8),
// exported through batch 1's importer and renderer (fixture-read.ts).

import { rmSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { GitRepo } from '../../extractor/lib/git.ts';
import { Snapshot, type ExtractCtx } from '../../extractor/lib/context.ts';
import { effectivityTable, pointerOf, readLedgerView, renderedPage, type LedgerView } from '../../extractor/lib/ledger-view.ts';
import { withTableSpec } from '../../extractor/lib/spec.ts';
import { ledgerSlots } from '../../extractor/page-slots.ts';
import { ledgerSpec } from '../../ledger/spec-json.ts';
import type { PlanStage } from '../../shared/ledger/next.ts';
import { vocab } from '../../extractor/lib/vocab.ts';
import { extractStatus, type StatusPart } from '../../extractor/sources/status.ts';
import { configureIds, idKeys } from '../../shared/ids.ts';
import type { Sample } from '../../shared/model.ts';
import { branchFiles, chain, commitBranch, type EventDraft } from '../lib/ledger-branch.ts';
import { NEW_ROW, ROWS_01, SAMPLES_01, sampleSection } from '../status/samples-fixture.ts';
import { exportKoine, koineEvent, ReadRepo, sinceCutover, TS, pointerPage, tracking } from './fixture-read.ts';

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
    const src = (line?: number) => ({ repo: 'casxi-build', sha: '0'.repeat(40), path: 'docs/governance/tracking.md', ...(line ? { line } : {}) });
    const t = withTableSpec(TS, () => effectivityTable(tracking({ koine: ['0.3', '台账'], kalyx: ['0.2', '影子'], kyto: ['0.1', '已回退'] }), src));
    expect(t.rows.map(r => [r.project, r.stage, r.state])).toEqual([['koine', '0.3', '台账'], ['kalyx', '0.2', '影子'], ['kyto', '0.1', '已回退']]);
    expect(t.diagnostics).toEqual([]);
    // read by the one reader of the table (ledger/agent/effectivity.ts, as the gate and the agent read it): a state
    // or stage it cannot read leaves the whole table unread, every project read from its pages, as the gate's ledgerOf
    const bad = withTableSpec(TS, () => effectivityTable(tracking({ koine: ['0.3', '切换'], kalyx: ['0.2', '台账'] }), src));
    expect(bad.rows).toEqual([]);
    expect(bad.diagnostics.map(d => [d.level, d.code, d.src?.line])).toEqual([['error', 'ledger-table-row', 3]]);
    expect(withTableSpec(TS, () => effectivityTable(tracking({ kosmo: ['x', '台账'] }), src)).diagnostics.map(d => d.code)).toEqual(['ledger-table-row']);
    // a row of no project key, or a project's second row: that project alone is read from its pages
    const other = withTableSpec(TS, () => effectivityTable(tracking({ nobody: ['0.1', '台账'], koine: ['0.3', '台账'] }), src));
    expect(other.rows.map(r => [r.project, r.state, r.line])).toEqual([['koine', '台账', 8]]);
    expect(other.diagnostics.map(d => [d.code, d.src?.line])).toEqual([['ledger-table-row', 7]]);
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

  it('reads the stage of the table at the branch tip; a new stage has no directory yet, the latest earlier stage of the export is read beside it; an old commit reads its stage (DD-214; koine/0.3/A04/T03 D3, koine/0.3/A04/T07 D2)', LIMIT, async () => {
    const r = repo();
    const a = r.git('rev-parse', 'HEAD').trim();
    await r.exportAt(a);
    const c = r.cutover('koine');
    const v = await viewAt(r, c);
    expect(v.diagnostics).toEqual([]);
    expect(v.switched.get('koine')?.dir).toBe('snapshot/koine-0.3');
    expect(v.switched.get('koine')?.page).toContain('由台账生成，非权威');
    expect(v.switched.get('koine')?.prior).toBeUndefined();
    // the instantiation of 0.4 changes the table's 阶段: the tip has no snapshot/koine-0.4/ yet, and keeps koine-0.3/, the
    // latest stage it holds a page of: 0.3 is read beside 0.4 as `c` reads it (the rehearsal's r10, 0.3's DD-373); 0.4 has
    // no page, its tasks and milestones read PLANNED, NOT RUN
    const d = r.merge({ 'docs/governance/tracking.md': tracking({ koine: ['0.4', '台账'] }) });
    const w = await viewAt(r, d);
    expect(w.switched.get('koine')?.dir).toBe('snapshot/koine-0.4');
    expect(w.switched.get('koine')?.page).toBeUndefined();
    const prior = w.switched.get('koine')?.prior;
    const { prior: _none, ...first } = v.switched.get('koine')!;
    expect(prior).toEqual(first);
    expect(w.diagnostics.map(x => [x.level, x.code])).toEqual([['info', 'ledger-export-pending']]);
    expect(w.diagnostics[0].message).toContain('0.3, the latest earlier stage the export holds, is read from snapshot/koine-0.3/');
    // the next pull request, whose first parent names 0.4 already, reads the same (koine/0.3/A04/T07 D2; OD-D641)
    const later = await viewAt(r, r.merge({ 'docs/x.md': '# x\n' }));
    expect([later.switched, later.diagnostics.map(x => x.message)]).toEqual([w.switched, w.diagnostics.map(x => x.message)]);
    // a commit whose table still says 0.3 reads 0.3 at the same tip
    expect((await viewAt(r, c)).switched.get('koine')?.page).toBe(v.switched.get('koine')?.page);
  });

  it('the export holds the tasks of a project founded after the commit read: a worktree that has not taken in main since reads its own projects as before (koine/0.4/A05/T02)', LIMIT, async () => {
    const r = repo();
    const { events } = await r.exportAt(r.git('rev-parse', 'HEAD').trim());
    const c = r.cutover('koine');
    const before = await viewAt(r, c);
    const files = Object.fromEntries(r.git('ls-tree', '-r', '--name-only', 'ledger').split('\n').filter(f => f.startsWith('snapshot/')).map(f => [f, r.git('show', `ledger:${f}`)]));
    const T = 'kzeta/0.1/H00/T00', kzeta = (type: string, subject: string, payload: Record<string, unknown>): EventDraft => ({ type, project: 'kzeta', subject, payload });
    const later = [...events, ...chain([
      kzeta('cutover', 'kzeta', { stage: '0.1', commit: c, deadline: '2026-12-07' }), kzeta('claim.propose', T, { claim: 'start', record: 'progress/history/kzeta/2026-12-07-h00-t00-start.md', values: {} }),
      kzeta('wait.set', T, { reason: 'owner-decision', criteria: [] }), kzeta('batch.open', T, { batch: 1, criteria: ['D1'], agents: { writers: 1, reviewers: 1, verifiers: 1 } }),
    ], events.length + 1, events.at(-1)!.hash as string)];
    commitBranch(r.work, branchFiles(later, files), '2026-12-07T10:00:00Z');
    const after = await viewAt(r, c);
    expect([after.head?.seq, after.diagnostics.map(d => d.code)]).toEqual([events.length + 4, before.diagnostics.map(d => d.code)]);
    expect(after.switched).toEqual(before.switched);
    const plan = { project: 'koine', stage: '0.3', tasks: [], records: [] } as unknown as PlanStage;
    expect(ledgerSlots(ledgerSpec(TS), plan, later)).toEqual(ledgerSlots(ledgerSpec(TS), plan, events));
  });

  it('a branch that is not what the export writes is an error (ledger/export/branch.ts)', LIMIT, async () => {
    const r = repo();
    const events = chain([{ type: 'slots.set', project: 'koine', subject: 'koine', payload: { slots: 6, decision: 'OD-D274', date: '2026-12-05', stage: '0.3' } }]);
    const files = branchFiles(events, { [renderedPage('koine', '0.3')]: '# x（由台账生成，非权威）\n' });
    commitBranch(r.work, { ...files, '.github/workflows/x.yml': 'on: push\n' }, '2026-12-07T09:00:00Z');
    const v = await viewAt(r, r.cutover('koine'));
    expect(v.diagnostics.map(d => [d.level, d.code])).toEqual([['error', 'ledger-export-unreadable']]);
  });

  it('the stage read beside a new one is the latest earlier one the export holds a page of, from the stage of the cutover on; without a `cutover` event no stage bounds it (koine/0.3/A04/T07 D2)', LIMIT, async () => {
    const r = repo();
    const c = r.cutover('koine');
    const cut = (stage: string) => koineEvent('cutover', 'koine', { stage, commit: c, deadline: '2027-01-06' });
    const page = (stage: string) => ({ [renderedPage('koine', stage)]: `# koine ${stage}（由台账生成，非权威）\n` });
    const at = async (events: EventDraft[], files: Record<string, string>, stage: string) => {
      commitBranch(r.work, branchFiles(chain(events), files), '2026-12-07T09:00:00Z');
      const s = (await viewAt(r, r.merge({ 'docs/governance/tracking.md': tracking({ koine: [stage, '台账'] }) }))).switched.get('koine')!;
      return [s.prior?.stage, s.since];
    };
    const files = { ...page('0.2'), ...page('0.3'), ...page('0.9'), ...page('0.10'), ...page('0.12') };
    // 0.10 is later than 0.9 and 0.12 than the new stage
    expect(await at([cut('0.3')], files, '0.11')).toEqual(['0.10', '0.3']);
    // a directory without the page is not a stage the export has written
    expect(await at([cut('0.3')], { ...page('0.3'), 'snapshot/koine-0.4/tasks.tsv': 'task\n' }, '0.5')).toEqual(['0.3', '0.3']);
    // 0.2 is before the cutover's stage: its pages are in git
    expect(await at([cut('0.3')], page('0.2'), '0.4')).toEqual([undefined, '0.3']);
    expect(await at([koineEvent('id.lease', 'DD', { from: 232, to: 240 })], page('0.2'), '0.5')).toEqual(['0.2', '0.2']);
  });

  /** koine switched at 0.3 and exported whole (`c`), then 0.4 instantiated (`next`), whose stage the export has not written; what a read of a commit says. */
  async function exported(r: ReadRepo): Promise<{ c: string; next: string; said(commit: string): Promise<unknown[]>; listed(): string[] }> {
    const a = r.git('rev-parse', 'HEAD').trim();
    const c = r.cutover('koine');
    await exportKoine(r, a, c, '0.3', sinceCutover(c));
    const next = r.merge({ 'docs/governance/tracking.md': tracking({ koine: ['0.4', '台账'] }) });
    return {
      c, next, said: async commit => (await viewAt(r, commit)).diagnostics.map(d => [d.level, d.code, d.src?.path]),
      listed: () => r.git('ls-tree', '-r', '--name-only', 'ledger').split('\n').filter(Boolean),
    };
  }
  const PENDING = ['info', 'ledger-export-pending', 'docs/governance/tracking.md'];

  it.each(['tasks.tsv', 'status.md', 'findings.tsv', 'decisions.tsv'])('(iii) %s, listed by the branch and not read by git, is an error naming it, not a file the export has not written (koine/0.3/A04/T07 D1, D2; 0.3\'s DD-463)', LIMIT, async name => {
    const r = repo();
    const { c, next, said, listed } = await exported(r);
    expect([await said(c), await said(next)]).toEqual([[], [PENDING]]);
    const file = `snapshot/koine-0.3/${name}`;
    const blob = r.git('rev-parse', `ledger:${file}`).trim();
    rmSync(path.join(r.work, '.git', 'objects', blob.slice(0, 2), blob.slice(2)));
    expect(listed()).toContain(file);
    const unreadable = ['error', 'ledger-export-unreadable', file];
    // the stage read beside a new one is read the same way, and 0.4 is still the stage the export has not written
    expect([await said(c), await said(next)]).toEqual([[unreadable], [unreadable, PENDING]]);
  });

  it('a snapshot file the branch does not list is not written yet, as before: nothing is said of tasks.tsv, and a stage without status.md is info (koine/0.3/A04/T07 D2)', LIMIT, async () => {
    const r = repo();
    const { c, said, listed } = await exported(r);
    const all = Object.fromEntries(listed().map(f => [f, r.git('show', `ledger:${f}`)]));
    const without = (name: string) => commitBranch(r.work, Object.fromEntries(Object.entries(all).filter(([f]) => f !== `snapshot/koine-0.3/${name}`)), '2026-12-07T13:00:00Z');
    without('tasks.tsv');
    expect(await said(c)).toEqual([]);
    without('status.md');
    expect(await said(c)).toEqual([PENDING]);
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

/**
 * A status row, finding or decision as compared across the cutover: the facts, not where they were read. A note is
 * compared as written: the rendered page is read as its status page writes it (lib/ledger-view.ts pageForm, no 75).
 */
const facts = (s: StatusPart, project: string) => ({
  rows: Object.values(s.status).filter(x => x.id.startsWith(`${project}/`)).map(x => [x.id, x.work, x.result, x.note ?? '']).sort(),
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
    // a decision's tasks are T57's: an imported row has none, its cell being text (T12; koine/0.3/A02/T01, 推断清单第 18 项)
    expect(x.decisions.some(o => (o[3] as string[]).length > 0)).toBe(true);
    expect(y.decisions).toEqual(x.decisions.map(o => [o[0], o[1], o[2], []]));
    // DD-201: RESOLVED on the page, but no record resolves it, so the ledger keeps it OPEN (等补记录; batch 1, no 6)
    const changed = (f: unknown[]) => f[0] === 'DD-201';
    expect(y.findings.filter(f => !changed(f))).toEqual(x.findings.filter(f => !changed(f)));
    expect(y.findings.find(changed)?.[1]).toBe('open');
    expect(x.findings.find(changed)?.[1]).toBe('resolved');
    // the rows come from the rendered page at the ledger commit; the pointer page gives none of the seven sections
    const row = after.status['koine/0.3/A05/T01'];
    expect([row.src.path, row.src.sha, row.page]).toEqual([renderedPage('koine', '0.3'), ledger, renderedPage('koine', '0.3')]);
    expect(after.nextItems.filter(n => n.task.startsWith('koine/'))).toEqual([]);
    // a finding's values are the events' (its seq T61's), its source the row the export writes of it
    const f = after.entities.find(e => e.id === 'DD-224') as { src?: { path: string; sha: string; line?: number }; ledger?: { seq?: number } };
    expect([f.src?.path, f.src?.sha]).toEqual([renderedPage('koine', '0.3'), ledger]);
    expect(r.git('show', `${ledger}:${f.src!.path}`).split('\n')[f.src!.line! - 1]).toMatch(/^\| DD-224 \|/);
    expect(typeof f.ledger?.seq).toBe('number');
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

/** A rendered page of koine 0.3 with one fault of each kind the status reader judges (no 84–92, 94–101, 108, 149). */
const FAULTY = [
  '# koine 0.3 阶段：当前状态（由台账生成，非权威）', '',
  '## 里程碑', '', '| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |', '| koine/0.3/G00 | IN PROGRESS | NOT RUN | 决策 |', '',
  '## 任务', '', '| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |',
  '| koine/0.3/G00/T03 | COMPLETE | PASS | 好 |', '| koine/0.3/G00/T03 | COMPLETE | PASS | 重复 |', '| kosmo/0.1/F00/T00 | PLANNED | NOT RUN | 别的项目 |',
  '| 不是编号 | PLANNED | NOT RUN | 编号 |', '| koine/0.3/A05/T00 | DONE | PASS | 词 |', '| koine/0.3/A05/T01 | IN PROGRESS | 看情况 | 结果 |',
  '| koine/0.3/A05/T02 | PLANNED | NOT RUN |', '| koine/0.3/C00/T05 | BLOCKED | NOT RUN，等决定 | 自由文字 |', '',
  '## 下一步', '', '1. 不是条目', '2. `koine/0.3/A05/T09`（活动）：没有这个任务。', '',
  '## 待负责人决定', '', '| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |', '| --- | --- | --- | --- |',
  '| OD-D290 | 甲 | 乙 | 丙 |', '| OD-D290 | 甲 | 乙 | 丙 |', '| X-1 | 甲 | 乙 | 丙 |', '',
  '### 已决定', '', '| 编号 | 决定日期 | 结论 | 记入 |', '| --- | --- | --- | --- |', '| OD-D274 | 12-05 | 结论 | — |', '| ZZ | 2026-12-05 | 结论 | — |', '',
  '## 发现登记', '', '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |', '| --- | --- | --- | --- | --- | --- | --- |',
  '| DD-200 | 2026-11-30 | OPEN | 样例 | （中）甲 | 乙 | — |', '| DD-200 | 2026-11-30 | OPEN | 样例 | （中）重复 | 乙 | — |',
  '| D-1 | 2026-11-30 | OPEN | 样例 | （中）编号 | 乙 | — |', '| KD-01 | 2026-11-30 | OPEN | 样例 | （中）别的前缀 | 乙 | — |', '',
  '| 编号 | 说明 |', '| --- | --- |', '| DD-201 | 表头不对 |', '',
  '### 已处置', '', '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |', '| --- | --- | --- | --- | --- | --- | --- |', '',
  '## 附', '', '| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |', '| --- | --- | --- | --- |', '| OD-D291 | 甲 | 乙 | 丙 |', '',
].join('\n');

describe('the status reader judges the milestone and task rows of the rendered page (no 84–92, 108, 149)', () => {
  it('each fault is reported at its line of the rendered page in the export; its 下一步 is not read', LIMIT, async () => {
    const r = repo();
    r.cutover('koine');
    const ledger = commitBranch(r.work, branchFiles(chain([]), { [renderedPage('koine', '0.3')]: FAULTY }), '2026-12-07T09:30:00Z');
    const s = await statusAt(r, r.git('rev-parse', 'HEAD').trim());
    const lineOf = (start: string) => FAULTY.split('\n').findIndex(l => l.startsWith(start)) + 1;
    const at = s.diagnostics.filter(d => d.src?.path === renderedPage('koine', '0.3')).map(d => [d.code, d.src?.line, d.src?.sha === ledger]);
    for (const [code, start] of [
      ['status-duplicate', '| koine/0.3/G00/T03 | COMPLETE | PASS | 重复 |'], ['status-foreign-id', '| kosmo/0.1/F00/T00'],
      ['status-bad-id', '| 不是编号'], ['status-result-unparsed', '| koine/0.3/A05/T01'],
      ['table-row-width', '| koine/0.3/A05/T02'], ['status-free-text', '| koine/0.3/C00/T05'],
    ] as const) {
      const line = lineOf(start);
      expect(at, `${code} at ${line}`).toContainEqual([code, line, true]);
    }
    // the work state out of the vocabulary is the stage checks' alone (stage-status-row; 0.3's DD-220)
    expect(at.some(([code]) => code === 'status-vocabulary')).toBe(false);
    // its registers are not read: the decisions and findings are the events' (sources/ledger-registers.ts), here none
    expect(at.filter(([code]) => /^(?:od|finding)-|^table-header-drift$/.test(code as string))).toEqual([]);
    expect(s.entities.filter(e => (e.kind === 'finding' || e.kind === 'owner-decision') && e.src?.path !== 'progress/projects/koine-0.2.md' && e.project === 'koine')).toEqual([]);
    // the row of another project's task is also on that project's page: status rows on two pages
    expect(s.diagnostics.filter(d => d.code === 'status-duplicate' && d.message.includes('two pages')).map(d => [d.src?.path, d.src?.line]))
      .toContainEqual([renderedPage('koine', '0.3'), lineOf('| kosmo/0.1/F00/T00')]);
    // 下一步 is the ledger's: the rendered page's (none is rendered) is not read
    expect(s.diagnostics.filter(d => d.code === 'next-item-unparsed' || d.code === 'next-unknown-task')).toEqual([]);
    expect(s.nextItems.filter(n => n.task.startsWith('koine/'))).toEqual([]);
    // no 86: the rendered page is read with the current headers only (`rendered`; the export writes it with them), so a
    // status table under an old header (lib/legacy.ts) is not read there and gives no status-header-variant, which a
    // page in git under that header gives (review 1 L2)
    const head = '| ID | 工作状态 | 验证结果 | 判据与证据 |';
    const OLD = FAULTY.replace('## 任务\n\n| ID | 工作状态 | 验证结果 | 说明 |', `## 任务\n\n${head}`);
    expect(OLD).not.toBe(FAULTY);
    commitBranch(r.work, branchFiles(chain([]), { [renderedPage('koine', '0.3')]: OLD }), '2026-12-07T09:40:00Z');
    const old = await statusAt(r, r.git('rev-parse', 'HEAD').trim());
    const onPage = old.diagnostics.filter(d => d.src?.path === renderedPage('koine', '0.3'));
    expect(onPage.filter(d => d.code.startsWith('status-'))).toEqual([]);
    expect([s.status['koine/0.3/G00/T03']?.work, old.status['koine/0.3/G00/T03']]).toEqual(['COMPLETE', undefined]);
  });
});

/**
 * The sample registers of two stage pages of a switched project (koine/0.3/A04/T06 D1 shape p, D3 (a), (c); 0.3's DD-438):
 * as in the cutover rehearsal's r10, kyto switched at 0.1 (the cutover PR, then the `cutover` event), a sample record PR
 * filled the exception section 样件登记 of its 0.1 pointer page with the five samples of samples-fixture.ts, and the
 * instantiation of 0.2 sets the table's 阶段 to 0.2, links the 0.2 page from the overview and adds it, a pointer page
 * whose exception section (i) copies the five rows, (ii) lists one new sample only or (c) has no row yet (r10's second
 * run). Both pages are pointer pages (0.1 and 0.2 are from the cutover stage on, lib/ledger-view.ts isLedgerStage), read
 * for their exception sections; by the owner's reading (D2, OD-D633) only the current stage page's 样件登记 is read and
 * the 0.1 page with rows is the info `sample-closed-stage`. The D1 cases fail on the base commit of the fix, as
 * tests/status/samples.test.ts says of shape g.
 */
describe('samples on two pointer pages of a switched project (koine/0.3/A04/T06 D1, shape p; D3 (a), (c))', () => {
  const P01 = 'progress/projects/kyto-0.1.md';
  const P02 = 'progress/projects/kyto-0.2.md';
  /** A kyto pointer page whose exception section 样件登记 (after 下一步, as metadata.md#指向页 places it) lists `rows`. */
  const withSamples = (stage: string, rows: readonly string[]) => pointerPage('kyto', stage).replace('## 待负责人决定\n', `${sampleSection(rows).join('\n')}\n## 待负责人决定\n`);
  /** kyto switched at 0.1 with the five samples on its pointer page; the commit of the sample record PR. */
  const switched = async (r: ReadRepo): Promise<string> => {
    const a = r.git('rev-parse', 'HEAD').trim();
    const c = r.cutover('kyto');
    await r.exportAt(a, [{ type: 'cutover', project: 'kyto', subject: 'kyto', payload: { stage: '0.1', commit: c, deadline: '2027-01-06' } }]);
    return r.merge({ [P01]: withSamples('0.1', ROWS_01) });
  };
  /** The instantiation PR of kyto 0.2 (r10's shape: the table, the overview's row and the new pointer page). */
  const instantiate = (r: ReadRepo, rows: readonly string[]): string => r.merge({
    'docs/governance/tracking.md': tracking({ kyto: ['0.2', '台账'] }),
    'progress/README.md': r.read('progress/README.md').replace('[kyto 0.1 状态](projects/kyto-0.1.md)；[0.1 阶段计划](../plans/kyto-0.1.md)', '[kyto 0.2 状态](projects/kyto-0.2.md)；[0.2 阶段计划](../plans/kyto-0.2.md)'),
    [P02]: withSamples('0.2', rows),
  });
  const samples = (s: StatusPart) => s.entities.filter((e): e is Sample => e.kind === 'sample');
  /** The diagnostics but info on kyto's pages, as [level, code, message, path, line]. */
  const said = (s: StatusPart) => s.diagnostics.filter(d => d.level !== 'info' && d.src?.path.startsWith('progress/projects/kyto-'))
    .map(d => [d.level, d.code, d.message, d.src?.path, d.src?.line]);
  const lineOf = (text: string, row: string) => text.split('\n').indexOf(row) + 1;
  /** The diagnostics sample-closed-stage, as [level, message, path, line]; closedP01 the info on the 0.1 page's five rows. */
  const closed = (s: StatusPart) => s.diagnostics.filter(d => d.code === 'sample-closed-stage').map(d => [d.level, d.message, d.src?.path, d.src?.line]);
  const closedP01 = (text: string) => [['info', `5 rows of the sample register are not samples: the page is not the project's current stage page (the first link of its overview row; T15)`, P01, lineOf(text, ROWS_01[0])]];

  it('p-i: the 0.2 pointer page copies the five rows: its five samples, no sample-duplicate', LIMIT, async () => {
    const r = repo();
    await switched(r);
    const d = instantiate(r, ROWS_01);
    // the 0.2 stage the export has not written, 0.1 read beside it; both pages are pointer pages
    const v = await viewAt(r, d);
    expect([v.switched.get('kyto')?.stage, v.switched.get('kyto')?.since, v.switched.get('kyto')?.prior?.stage]).toEqual(['0.2', '0.1', '0.1']);
    expect(['0.1', '0.2'].map(x => pointerOf(v, 'kyto', x)?.stage)).toEqual(['0.2', '0.2']);
    const s = await statusAt(r, d);
    const p02 = r.read(P02);
    expect(said(s)).toEqual([]);
    expect(closed(s)).toEqual(closedP01(r.read(P01)));
    expect(samples(s).map(({ id: _id, src: _src, ...rest }) => rest)).toEqual(SAMPLES_01);
    expect(samples(s).map(x => [x.id, x.src?.path, x.src?.line])).toEqual(ROWS_01.map((row, i) => [`sample:kyto:${i + 1}`, P02, lineOf(p02, row)]));
  });

  it('p-ii: the 0.2 pointer page lists one new sample only: that sample, sample:kyto:1, no sample-duplicate', LIMIT, async () => {
    const r = repo();
    await switched(r);
    const d = instantiate(r, [NEW_ROW]);
    const s = await statusAt(r, d);
    expect(said(s)).toEqual([]);
    expect(closed(s)).toEqual(closedP01(r.read(P01)));
    expect(samples(s).map(x => [x.id, x.title, x.state, x.src?.path, x.src?.line])).toEqual([['sample:kyto:1', '试验板己（样例）', '已授权未下单', P02, lineOf(r.read(P02), NEW_ROW)]]);
  });

  it('(a) one stage page with a sample register, a pointer page: the samples and their records', LIMIT, async () => {
    // The sample's id is its row on the page; a fix that changes the id changes only that (D3 (a)).
    const r = repo();
    const c = await switched(r);
    expect(pointerOf(await viewAt(r, c), 'kyto', '0.1')?.stage).toBe('0.1');
    const s = await statusAt(r, c);
    const p01 = r.read(P01);
    expect(said(s)).toEqual([]);
    expect(closed(s)).toEqual([]);
    expect(samples(s).map(({ id: _id, src: _src, ...rest }) => rest)).toEqual(SAMPLES_01);
    expect(samples(s).map(x => [x.id, x.src?.path, x.src?.line])).toEqual(ROWS_01.map((row, i) => [`sample:kyto:${i + 1}`, P01, lineOf(p01, row)]));
  });

  it('(c) the 0.2 pointer page has no sample row yet, the 0.1 page five: kyto has no sample, no warning or error', LIMIT, async () => {
    const r = repo();
    await switched(r);
    const s = await statusAt(r, instantiate(r, []));
    expect(said(s)).toEqual([]);
    expect(closed(s)).toEqual(closedP01(r.read(P01)));
    expect(samples(s)).toEqual([]);
  });
});
