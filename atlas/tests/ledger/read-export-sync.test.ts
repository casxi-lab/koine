// The whole extractor on a switched project (koine/0.3/A05/T02 D3): `npm run sync` on the importer's samples with a
// small koine 0.3 plan (fixture-read.ts), before and after koine's cutover, the export imported from the samples on
// the `ledger` branch. What the join does with a switched stage (Version.ledger, Core.ledger, the rows the export has
// none of, the slots of 下一步, the README's 见台账, the criteria's pending and rejected claims) and the ledger group of
// /quality (inventory no 40–45: the extractor's diagnostics). Inventory rows are named where a case asserts them.

import { mkdtempSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { definedFindings } from '../../ci/warnings.ts';
import type { Core, Criterion, Milestone, Task, Version } from '../../shared/model.ts';
import type { Slice } from '../../shared/slice.ts';
import { slice } from '../../slice/main.ts';
import { closedWithoutMergeReason } from '../../shared/ledger/reasons.ts';
import { commitBranch } from '../lib/ledger-branch.ts';
import { extractSample } from '../lib/sample-tree.ts';
import { depthTable } from '../stages/fixture.ts';
import { DONE, exportKoine, instantiateKoine, koineEvent, koinePlan, pointerPage, ReadRepo, sinceCutover, stagePlan, tracking, TS, UNDONE } from './fixture-read.ts';
import type { ExportView, FindingsInput } from '../../ledger/export/snapshot.ts';
import { exportRenderer } from '../../ledger/import/render.ts';
import { factsIndex, ledgerFacts } from '../../shared/ledger/facts.ts';
import { activeSlots, type PlanStage } from '../../shared/ledger/next.ts';
import { KYKLO_METADATA, spec } from './agent-fixture.ts';

const LIMIT = { timeout: 300_000 };
const repos: ReadRepo[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.remove();
});
const repo = (...a: ConstructorParameters<typeof ReadRepo>) => {
  const r = new ReadRepo(...a);
  repos.push(r);
  return r;
};

/** The bundle of the repository at `rev` (with `env` set for the run), written to `out`. */
async function bundle(r: ReadRepo, rev: string, env: Record<string, string> = {}, out = path.join(mkdtempSync(path.join(tmpdir(), 'rs-')), 'data')): Promise<Core> {
  const before = Object.fromEntries(Object.keys(env).map(k => [k, process.env[k]]));
  Object.assign(process.env, env);
  try {
    return (await extractSample(r.work, rev, out)).core;
  } finally {
    for (const [k, v] of Object.entries(before)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

// The repositories the run looks for are under a new directory each run: their warnings are left out.
const said = (c: Core) => c.diagnostics.filter(d => d.level !== 'info' && !d.code.startsWith('repo-')).map(d => [d.level, d.code, d.message, d.src?.path])
  .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
const entity = <T>(c: Core, id: string) => c.entities.find(e => e.id === id) as T;
const koineWork = (c: Core) => c.entities.filter((e): e is Task | Milestone => (e.kind === 'task' || e.kind === 'milestone') && e.id.startsWith('koine/0.3/')).map(w => [w.id, w.work, w.result]).sort();
const codes = (c: Core, prefix: string) => c.diagnostics.filter(d => d.code.startsWith(prefix)).map(d => [d.level, d.code]);

describe('the bundle across the cutover (no 28, 31, 55, 57, 62, 64, 67, 105–112)', () => {
  it('reads the same before and after; the switched stage names its export', LIMIT, async () => {
    const r = repo();
    const a = r.git('rev-parse', 'HEAD').trim();
    const { commit: ledger } = await r.exportAt(a);
    const c = r.cutover('koine');
    const [before, after] = [await bundle(r, a), await bundle(r, c)];
    // nothing new to say: no join-status-missing, active-slot-mismatch (下一步 is the ledger's) or readme-state-* of the
    // README's 见台账, no join-project-state-derived; the info ones too (the findings' and decisions'
    // join-finding-late-claim, join-finding-source-record, join-od-decider-unconfirmed, join-dangling-ref; no 56, 60,
    // 61, 69), but for those that judge the documents' text, which the cutover PR changes (the pointer page): the two
    // that count it, and the link checks of the page (sources/links.ts; the samples' links that miss are on it); and the
    // counts of the old readings, which koine's rules, plans and architecture take only before its switch
    const text = (d: Core['diagnostics'][number]) => d.code.startsWith('link-') && d.src?.path === 'progress/projects/koine-0.3.md';
    const saidOn = (c: Core) => said({ ...c, diagnostics: c.diagnostics.filter(d => !text(d)) });
    expect(saidOn(after)).toEqual(saidOn(before));
    const all = (c: Core) => c.diagnostics.filter(d => !d.code.startsWith('repo-') && d.code !== 'join-backlink-unresolved' && d.code !== 'search-budget' && d.code !== 'old-reading' && !text(d))
      .map(d => `${d.level} ${d.code} ${d.message}`).sort();
    expect(all(after)).toEqual(all(before));
    expect(koineWork(after)).toEqual(koineWork(before));
    expect(entity<Version>(after, 'koine@0.3').ledger).toEqual({ sha: ledger, dir: 'snapshot/koine-0.3', page: 'snapshot/koine-0.3/status.md' });
    expect(entity<Version>(before, 'koine@0.3').ledger).toBeUndefined();
    expect(after.ledger).toMatchObject({ ref: 'ledger', sha: ledger, switched: [{ project: 'koine', stage: '0.3', dir: 'snapshot/koine-0.3' }] });
    expect(after.ledger?.files[0]).toMatchObject({ file: 'events/2026-12-07.jsonl', first: 1 });
    expect(before.ledger).toBeUndefined();
    // the CI's register reads the findings the export gives (ci/warnings.ts definedFindings; no 55)
    expect([...definedFindings(after.entities)].filter(f => f.startsWith('DD-')).sort()).toEqual([...definedFindings(before.entities)].filter(f => f.startsWith('DD-')).sort());
    // the tasks of the switched stage carry the export's marks (no tasks.tsv yet: none set)
    expect(entity<Task>(after, 'koine/0.3/A05/T01').ledger).toEqual({});
    expect(entity<Task>(before, 'koine/0.3/A05/T01').ledger).toBeUndefined();
  });

  it('a 下一步 that disagrees with TS-17 is no longer judged once the project is switched (no 62, 64)', LIMIT, async () => {
    const r = repo();
    const page = r.read('progress/projects/koine-0.3.md');
    const a = r.merge({ 'progress/projects/koine-0.3.md': page.replace(/\n1\. `koine\/0\.3\/A05\/T01`[^\n]*\n/, '\n') });
    await r.exportAt(a);
    const c = r.cutover('koine');
    expect(codes(await bundle(r, a), 'active-slot').length).toBeGreaterThan(0);
    expect(codes(await bundle(r, c), 'active-slot')).toEqual([]);
  });

  it('a task a plan change adds and the next stage\'s instantiation read PLANNED, NOT RUN without a diagnostic; the instantiation, and the pull request after it, read 0.3 as its first parent does (no 33, 57, 79; koine/0.3/A04/T03 D3, koine/0.3/A04/T07 D2)', LIMIT, async () => {
    const r = repo();
    const a = r.git('rev-parse', 'HEAD').trim();
    await r.exportAt(a);
    const c = r.cutover('koine');
    // the export after the cutover carries its event (the stage it switched at: 0.3)
    await r.exportAt(a, [{ type: 'cutover', project: 'koine', subject: 'koine', payload: { stage: '0.3', commit: c, deadline: '2027-01-06' } }]);
    // with the plan change, an ADR that concludes a decision of 0.3 and a record that resolves a finding of 0.3: both are
    // in the export's 0.3 only (the rehearsal's r10: adr.concludes and record.resolves, 0.3's DD-373)
    const adr = '---\nkind: adr\nstatus: accepted\ndate: 2026-12-07\nprojects: [koine]\nconcludes: [OD-D274]\n---\n\n# ADR-0100：实例化的样例\n\n样例 ADR：结论引 0.3 的一条决定。\n';
    const record = '---\nkind: batch\ndate: 2026-12-07\ntask: koine/0.3/G00/T04\nbatch: 1\ncriteria_unchecked: 1\nresolves: [DD-224]\n---\n\n本批未勾选（第 1 次）\n\n# 批次记录：koine/0.3/G00/T04 批 1\n';
    const added = r.merge({
      'plans/koine-0.3.md': koinePlan('| koine/0.3/A05/T03 | 新加的任务 | — | D1：甲。<br>D2：乙。 | — | M；≤3 个 PR |'),
      'docs/decisions/0100-instantiation-sample.md': adr, 'progress/history/koine/2026-12-07-g00-t04-batch1.md': record,
    });
    const b = await bundle(r, added);
    expect([entity<Task>(b, 'koine/0.3/A05/T03').work, entity<Task>(b, 'koine/0.3/A05/T03').result]).toEqual(['PLANNED', 'NOT RUN']);
    expect(b.diagnostics.filter(d => /status-missing|status-unknown/.test(d.code) && d.message.includes('koine/0.3'))).toEqual([]);
    // koine 0.4: the table's 阶段, the plan (its 预算 cells written as T02 says), a pointer page and the README's link
    const plan4 = koinePlan().replaceAll('koine/0.3/', 'koine/0.4/').replace('# koine 0.3', '# koine 0.4').replaceAll('| M；≤3 个 PR |', '| M，≤3 PR |');
    const readme = r.read('progress/README.md').replace('[koine 0.3 状态](projects/koine-0.3.md)；[0.3 阶段计划](../plans/koine-0.3.md)', '[koine 0.4 状态](projects/koine-0.4.md)；[0.4 阶段计划](../plans/koine-0.4.md)');
    const pointer = r.read('progress/projects/koine-0.3.md').replaceAll('0.3', '0.4');
    const next = r.merge({ 'docs/governance/tracking.md': tracking({ koine: ['0.4', '台账'] }), 'plans/koine-0.4.md': plan4, 'progress/projects/koine-0.4.md': pointer, 'progress/README.md': readme });
    const n = await bundle(r, next);
    expect(koineWork(n).length).toBeGreaterThan(0);
    expect(n.entities.filter((e): e is Task => e.kind === 'task' && e.id.startsWith('koine/0.4/')).every(t => t.work === 'PLANNED' && t.result === 'NOT RUN')).toBe(true);
    // 0.3, the latest stage the export holds, is read from the export as at the first parent `added`: its tasks', decisions'
    // and findings' states are the first parent's bundle's, and the ADR and the record name defined entities
    const facts = (x: Core) => ({
      work: koineWork(x).filter(([id]) => String(id).startsWith('koine/0.3/')),
      registers: x.entities.filter(e => (e.kind === 'owner-decision' || e.kind === 'finding') && 'project' in e && e.project === 'koine')
        .map(e => [e.id, (e as { state?: string }).state]).sort(),
    });
    expect(facts(n)).toEqual(facts(b));
    expect(entity<Task>(n, 'koine/0.3/A05/T00').work).toBe('COMPLETE');
    expect(entity<Task>(n, 'koine/0.3/A05/T01').work).toBe('IN PROGRESS');
    const dangling = (x: Core) => x.diagnostics.filter(d => d.code === 'join-dangling-ref').map(d => [d.level, d.message]);
    expect(dangling(n)).toEqual(dangling(b));
    expect(dangling(n).filter(([, m]) => /OD-D274|DD-224/.test(String(m)))).toEqual([]);
    const aboutKoine = (x: Core) => said(x).filter(d => String(d[2]).includes('koine/0.'));
    expect(aboutKoine(n)).toEqual(aboutKoine(b));
    const pending = n.diagnostics.filter(d => d.code === 'ledger-export-pending');
    expect(pending.length).toBe(1);
    expect(pending[0].message).toContain('0.3, the latest earlier stage the export holds, is read from snapshot/koine-0.3/');
    // the next pull request, whose first parent's table names 0.4 too, before the export writes 0.4: 0.3 is still read from
    // its directory, its decisions and findings still defined (koine/0.3/A04/T07 D2; OD-D641, 0.3's DD-378)
    const later = r.merge({ 'docs/x.md': '# x\n' });
    const l = await bundle(r, later);
    expect(l.diagnostics.filter(d => d.code === 'ledger-export-pending').map(d => d.message)).toEqual([pending[0].message]);
    expect(facts(l)).toEqual(facts(b));
    expect(dangling(l)).toEqual(dangling(b));
  });
});

/**
 * koine/0.3/A04/T07 (D1 (i), (ii); D2): koine switched at 0.3 goes on to 0.4 and 0.5. An ADR and a record on main name a
 * decision and a finding of 0.3 imported at the cutover (OD-D274, DD-224) and one of each the ledger took after it
 * (OD-D291, DD-233). 0.3's queue holds a task before the COMPLETE one it depends on; 0.4's G00/T03 depends on a task of 0.3
 * and its G00/T04 on G00/T03, the depth limit being 2. Each case reads a pull request after the instantiation's merge:
 * its first parent names 0.4 already.
 */
describe('the stages a switched project left (koine/0.3/A04/T07 D2; 0.3\'s DD-461, DD-378)', () => {
  const NAMED = ['OD-D274', 'OD-D291', 'DD-224', 'DD-233'];
  const STAGE = ['stage-queue-dependency', 'stage-queue-order', 'stage-depth'];
  const stages = (c: Core) => c.diagnostics.filter(d => STAGE.includes(d.code)).map(d => [d.level, d.code]).sort();
  const dangling = (c: Core, ids: readonly string[]) => c.diagnostics.filter(d => d.code === 'join-dangling-ref' && ids.some(id => d.message.includes(id))).map(d => [d.level, d.message]);
  const pending = (c: Core) => c.diagnostics.filter(d => d.code === 'ledger-export-pending').map(d => [d.level, d.message]);
  const T04 = 'koine/0.4/G00/T03';
  /** koine switched at 0.3 and exported, the ADR and the record (naming `named`) merged, then 0.4 instantiated, its G00/T03 on `dep`. */
  async function left(dep: string, named: readonly string[] = NAMED): Promise<{ r: ReadRepo; a: string; drafts: ReturnType<typeof sinceCutover>; base: string; next: string }> {
    const r = repo({ koine: ['0.3', '影子'] }, { 'plans/koine.md': `# koine 交付计划\n\n链深上限见下面的 [小表](#链深上限)。\n${depthTable(2)}`, 'plans/koine-0.3.md': stagePlan('0.3', { 'koine/0.3/G00/T04': DONE }) });
    const a = r.git('rev-parse', 'HEAD').trim();
    const c = r.cutover('koine');
    const drafts = sinceCutover(c);
    await exportKoine(r, a, c, '0.3', drafts);
    const base = r.merge({
      'docs/decisions/0100-sample.md': `---\nkind: adr\nstatus: accepted\ndate: 2026-12-07\nprojects: [koine]\nconcludes: [${named.filter(x => x.startsWith('OD-')).join(', ')}]\n---\n\n# ADR-0100：样例\n\n样例。\n`,
      'progress/history/koine/2026-12-07-g00-t04-batch1.md': `---\nkind: batch\ndate: 2026-12-07\ntask: koine/0.3/G00/T04\nbatch: 1\ncriteria_unchecked: 1\nresolves: [${named.join(', ')}]\n---\n\n本批未勾选（第 1 次）\n\n# 批次记录：koine/0.3/G00/T04 批 1\n`,
    });
    return { r, a, drafts, base, next: instantiateKoine(r, '0.3', '0.4', stagePlan('0.4', { [T04]: dep, 'koine/0.4/G00/T04': T04 })) };
  }
  /** What the bundle holds of the named decisions and findings, without where each was read. */
  const facts = (c: Core) => NAMED.map(id => entity<Record<string, unknown> | undefined>(c, id)).map(e => e && [e.id, e.state, e.title, e.question ?? e.text, e.tasks ?? e.ownerTasks, e.decidedText ?? e.owner]);

  it('(i) the export has not written the new stage: 0.3 is read from its directory, whatever the first parent\'s table names', LIMIT, async () => {
    const { r, base, next } = await left(DONE);
    const b = await bundle(r, base);
    expect(stages(b)).toEqual([]);
    const n = await bundle(r, next);
    const l = await bundle(r, r.merge({ 'docs/x.md': '# x\n' }));
    expect({ stages: stages(l), dangling: dangling(l, NAMED) }).toEqual({ stages: [], dangling: [] });
    expect(facts(l)).toEqual(facts(b));
    // the instantiation itself reads the same, and both say which stage is read beside the new one
    expect([stages(n), dangling(n, NAMED), facts(n)]).toEqual([[], [], facts(b)]);
    expect(pending(l)).toEqual(pending(n));
    expect(pending(l)).toEqual([['info', expect.stringContaining('; 0.3, the latest earlier stage the export holds, is read from snapshot/koine-0.3/')]]);
  });

  it('(ii) the export has written the new stage: 0.3 is the projection\'s of the events, the same without its directory on the branch', LIMIT, async () => {
    const { r, a, drafts, base, next } = await left(DONE);
    const b = await bundle(r, base);
    await exportKoine(r, a, next, '0.4', drafts);
    const later = r.merge({ 'docs/x.md': '# x\n' });
    const out = path.join(mkdtempSync(path.join(tmpdir(), 'rs-')), 'data');
    const l = await bundle(r, later, {}, out);
    expect({ stages: stages(l), dangling: dangling(l, NAMED) }).toEqual({ stages: [], dangling: [] });
    expect(pending(l)).toEqual([]);
    expect(entity<Task>(l, DONE).work).toBe('COMPLETE');
    // as 0.3's rendered page gave them before, but for a table of the page now 0.4's (the decision asked and answered)
    expect(facts(l)).toEqual(facts(b));
    // the slice quotes a finding of 0.3 from the event that registered it: DD-224's 承接任务 is A05/T02
    const repos = mkdtempSync(path.join(tmpdir(), 'sr-'));
    symlinkSync(r.work, path.join(repos, 'casxi-build'), 'dir');
    const cut = JSON.parse((await slice(['koine/0.3/A05/T02', '--data', out, '--json'], { ...process.env, CASXI_REPOS: repos })).stdout) as Slice;
    const quoted = cut.segments.filter(x => x.kind === 'finding' && x.path.startsWith('events/'));
    expect(quoted.map(x => x.id)).toEqual(['DD-224']);
    for (const x of ['"type":"genesis"', '"finding.row"', '"DD-224"']) expect(quoted[0].text).toContain(x);
    // the directory of 0.3 is not read (OD-D285 question 1): without it the bundle is the same but for the branch's commit
    const files = Object.fromEntries(r.git('ls-tree', '-r', '--name-only', 'ledger').split('\n').filter(Boolean).map(f => [f, r.git('show', `ledger:${f}`)]));
    expect(Object.keys(files).filter(f => f.startsWith('snapshot/koine-0.3/')).length).toBeGreaterThan(0);
    const old = r.git('rev-parse', 'ledger').trim();
    const now = commitBranch(r.work, Object.fromEntries(Object.entries(files).filter(([f]) => !f.startsWith('snapshot/koine-0.3/'))), r.git('show', '-s', '--format=%cI', later).trim());
    const m = await bundle(r, later);
    const same = (c: Core) => JSON.parse(JSON.stringify([c.entities, c.edges, c.diagnostics.filter(d => !d.code.startsWith('repo-'))]).replaceAll(old, '<ledger>').replaceAll(now, '<ledger>')) as unknown;
    expect(same(m)).toEqual(same(l));
  });

  it('a dependency of 0.3 that is not COMPLETE, and numbers no stage registered, are still reported, before the export writes the new stage and after', LIMIT, async () => {
    const { r, a, drafts, next } = await left(UNDONE, ['OD-D274', 'OD-D299', 'DD-224', 'DD-299']);
    for (const write of [false, true]) {
      if (write) await exportKoine(r, a, next, '0.4', drafts);
      const l = await bundle(r, r.merge({ [`docs/x${write}.md`]: '# x\n' }));
      expect(l.diagnostics.filter(d => d.code === 'stage-queue-dependency').map(d => [d.level, d.message])).toEqual([['error', `${T04}: depends on ${UNDONE}, which is neither COMPLETE nor queued`]]);
      expect(dangling(l, ['OD-D299', 'DD-299']).map(([level, m]) => [level, String(m).split(':')[0]])).toEqual([['warning', 'adr.concludes'], ['warning', 'record.resolves'], ['info', 'record.resolves']]);
    }
  });

  it('the next stage change: 0.5\'s instantiation reads 0.4 beside it and 0.3 from the events, and so does the pull request after it', LIMIT, async () => {
    const { r, a, drafts, base, next } = await left(DONE);
    const b = await bundle(r, base);
    await exportKoine(r, a, next, '0.4', drafts);
    const third = instantiateKoine(r, '0.4', '0.5', stagePlan('0.5'));
    for (const rev of [third, r.merge({ 'docs/x.md': '# x\n' })]) {
      const l = await bundle(r, rev);
      expect({ stages: stages(l), dangling: dangling(l, NAMED) }).toEqual({ stages: [], dangling: [] });
      expect(facts(l)).toEqual(facts(b));
      expect(pending(l)).toEqual([['info', expect.stringContaining('; 0.4, the latest earlier stage the export holds, is read from snapshot/koine-0.4/')]]);
    }
  });
});

describe('the overview\'s stage and the effectivity table\'s (0.3\'s DD-451)', () => {
  it('an instantiation that changes the table and not the overview\'s first link is one error at the row, in 影子 too', LIMIT, async () => {
    const r = repo();
    const a = r.git('rev-parse', 'HEAD').trim();
    const c = r.merge({ 'docs/governance/tracking.md': tracking({ koine: ['0.4', '影子'], kyto: ['0.1', '影子'] }) });
    const line = r.read('progress/README.md').split('\n').findIndex(l => l.startsWith('| casξ · koine |')) + 1;
    const stages = async (rev: string) => (await bundle(r, rev)).diagnostics.filter(d => d.code === 'readme-record-stage').map(d => [d.level, d.src?.path, d.src?.line, d.message]);
    expect(await stages(a)).toEqual([]);
    expect(await stages(c)).toEqual([['error', 'progress/README.md', line, expect.stringMatching(/of koine is progress\/projects\/koine-0\.3\.md, but .* gives stage 0\.4: /)]]);
  });
});

describe('a row of the rendered page the plans do not define (no 58, 78)', () => {
  it('is reported at its line in the export, by the join and by the stage checks', LIMIT, async () => {
    const r = repo();
    const a = r.git('rev-parse', 'HEAD').trim();
    const { commit: ledger } = await r.exportAt(a);
    r.cutover('koine');
    // a plan change cancels nothing but drops C00/T05's row (and its milestone's queue entry) from the plan
    const plan = koinePlan().replace(/\| koine\/0\.3\/C00\/T05 \|[^\n]*\n/, '').replace(/\| \d+ \| `koine\/0\.3\/C00\/T05` \|[^\n]*\n/, '');
    const b = await bundle(r, r.merge({ 'plans/koine-0.3.md': plan }));
    const at = b.diagnostics.filter(d => d.message.includes('koine/0.3/C00/T05') && /status-unknown|status-undefined/.test(d.code)).map(d => [d.code, d.src?.path, d.src?.sha === ledger]);
    expect(at).toEqual([['stage-status-undefined', 'snapshot/koine-0.3/status.md', true], ['join-status-unknown', 'snapshot/koine-0.3/status.md', true]]);
  });
});

describe('the slice of a switched stage\'s task (no 29)', () => {
  it('quotes its status row, findings and decisions from the rendered page at the ledger commit', LIMIT, async () => {
    const r = repo();
    const a = r.git('rev-parse', 'HEAD').trim();
    const c = r.cutover('koine');
    await exportKoine(r, a, c, '0.3', [
      ...sinceCutover(c), koineEvent('decision.open', 'OD-D292', { question: '规则页先写哪一节', options: ['甲', '乙'], tasks: ['koine/0.3/G00/T04'], criteria: [], asked_by: 'koine' }),
    ]);
    const ledger = r.git('rev-parse', 'ledger').trim();
    const run = async (rev: string) => {
      const out = path.join(mkdtempSync(path.join(tmpdir(), 'sl-')), 'data');
      await bundle(r, rev, {}, out);
      const repos = mkdtempSync(path.join(tmpdir(), 'sr-'));
      symlinkSync(r.work, path.join(repos, 'casxi-build'), 'dir');
      return JSON.parse((await slice(['koine/0.3/G00/T04', '--data', out, '--json'], { ...process.env, CASXI_REPOS: repos })).stdout) as Slice;
    };
    const [before, after] = [await run(a), await run(c)];
    const seg = (s: Slice, kind: string) => s.segments.filter(x => x.kind === kind).map(x => ({ path: x.path, sha: x.sha, text: x.text }));
    const rendered = 'snapshot/koine-0.3/status.md';
    // the decisions naming it: before, the row whose 涉及任务 the wording of the page's cell gives; after, the one asked of
    // it in the ledger, whose tasks T57 gives (an imported row has none; koine/0.3/A02/T01 D3), at its row of the export
    expect(seg(before, 'owner-decision').map(x => x.text.split(' | ')[0])).toEqual(['| OD-D290']);
    expect(seg(after, 'owner-decision').map(x => [x.path, x.sha])).toEqual([[rendered, ledger]]);
    expect(seg(after, 'owner-decision')[0].text).toMatch(/^\| OD-D292 \| 规则页先写哪一节 \|/);
    // its status row (the sample has no version table, so the page's version names no status page: no row before)
    expect(seg(after, 'status-row').map(x => [x.path, x.sha, x.text.split(' | ').slice(0, 3).join(' | ')])).toEqual([[rendered, ledger, '| koine/0.3/G00/T04 | IN PROGRESS | NOT RUN']]);
  });
});

describe('the ledger marks of a switched stage (no 38, 39)', () => {
  it('T56 gives a task its seq, start and slot; the active slots are T56\'s', LIMIT, async () => {
    const r = repo();
    const a = r.git('rev-parse', 'HEAD').trim();
    const inSlot = new Set(['koine/0.3/A05/T02', 'koine/0.3/G00/T04']);
    const plan = ['G00/T03', 'G00/T04', 'A05/T00', 'A05/T01', 'A05/T02', 'C00/T05'].map(t => `koine/0.3/${t}`);
    await r.exportAt(a, [], { view: { planTasks: (p, s) => (p === 'koine' && s === '0.3' ? plan : p === 'koine' ? [] : undefined), inActiveSlot: t => inSlot.has(t) } });
    const b = await bundle(r, r.cutover('koine'));
    const t = entity<Task>(b, 'koine/0.3/A05/T02');
    expect(t.ledger?.slot).toBe(true);
    expect(t.active).toBe(true);
    expect(typeof t.ledger?.seq).toBe('number');
    expect(entity<Task>(b, 'koine/0.3/A05/T01').ledger).toMatchObject({ slot: false, start: 'effective' });
    expect(entity<Task>(b, 'koine/0.3/A05/T01').active).toBe(false);
  });

  it('a reserved row is judged by the export\'s slot, in the stage checks alone (no 63, 65, 138; 0.3\'s DD-503)', LIMIT, async () => {
    const r = repo();
    const a = r.merge({ 'plans/koine-0.3.md': koinePlan('', 'koine/0.3/A05/T01') });
    const plan = ['G00/T03', 'G00/T04', 'A05/T00', 'A05/T01', 'A05/T02', 'C00/T05'].map(t => `koine/0.3/${t}`);
    // the renderer of an agent before DD-352: the projection's work state (no T56 given), so the rendered row can say
    // IN PROGRESS where T56 holds no slot
    const before = exportRenderer(() => ({ spec, names: t => TS.names(t) }));
    const slots = (inSlot: Set<string>, render = (p: string, s: string, _t: ReadonlyMap<string, string>, i?: FindingsInput) => before(p, s, new Map(), i)) => ({
      view: { planTasks: (p: string, s: string) => (p === 'koine' && s === '0.3' ? plan : p === 'koine' ? [] : undefined), inActiveSlot: (t: string) => inSlot.has(t), render },
    });
    await r.exportAt(a, [], slots(new Set()));
    const c = r.cutover('koine');
    const reserved = (b: Core) => b.diagnostics.filter(d => /reserved|active-slot/.test(d.code)).map(d => [d.code, d.message.replace(/^.*?koine\/0\.3\/A05\/T01:? /, '')]);
    let b = await bundle(r, c);
    expect(reserved(b)).toEqual([
      ['reserved-next-step', 'is IN PROGRESS, but the export gives it no active slot (T56 slot)'],
    ]);
    // the task's work state is T56's (here BLOCKED: out of the slots, without the active-slot function), DD-352
    expect(entity<Task>(b, 'koine/0.3/A05/T01').work).toBe('BLOCKED');
    await r.exportAt(a, [], slots(new Set(['koine/0.3/A05/T01'])));
    expect(reserved(await bundle(r, c))).toEqual([]);
    // the renderer now: the rendered row says T56's work state, so the page and T56 agree and nothing is said
    await r.exportAt(a, [], slots(new Set(), exportRenderer(() => ({ spec, names: t => TS.names(t) }))));
    b = await bundle(r, c);
    expect(reserved(b)).toEqual([]);
    expect(entity<Task>(b, 'koine/0.3/A05/T01').work).toBe('BLOCKED');
  });

  it('a task of the stage read takes T56\'s work state, the active-slot function\'s, over the rendered row: an idle reserved row is PLANNED and out of the slots (DD-352)', LIMIT, async () => {
    const r = repo();
    const a = r.merge({ 'plans/koine-0.3.md': koinePlan('', 'koine/0.3/A05/T01') });
    const ids = ['G00/T03', 'G00/T04', 'A05/T00', 'A05/T01', 'A05/T02', 'C00/T05'].map(t => `koine/0.3/${t}`);
    const stage: PlanStage = { project: 'koine', stage: '0.3', records: [], tasks: ids.map((id, i) => ({ id, queue: i + 1, deps: [], criteria: ['D1', 'D2'], ...(id === 'koine/0.3/A05/T01' ? { reserved: true } : {}) })) };
    const koine = (p: string, s: string) => p === 'koine' && s === '0.3';
    // as the agent wires it (export-view.ts): T56 from the active-slot function; the rendered page as an agent before
    // DD-352 wrote it, the projection's IN PROGRESS (the export of koine@36e21928 and @e0216d65: their T56 PLANNED)
    const before = exportRenderer(() => ({ spec, names: t => TS.names(t) }));
    const view = (render: NonNullable<ExportView['render']>): Partial<ExportView> => ({
      planTasks: (p, s) => (koine(p, s) ? ids : p === 'koine' ? [] : undefined),
      slots: (p, s, input) => (koine(p, s) ? activeSlots(stage, ledgerFacts(spec, input.group, p, factsIndex(spec, input.events), s), spec) : undefined),
      render,
    });
    const { commit: ledger } = await r.exportAt(a, [], { view: view((p, s, _t, i) => before(p, s, new Map(), i)) });
    const row = (at: string, file: string) => r.git('show', `${at}:snapshot/koine-0.3/${file}`).split('\n').find(l => l.startsWith('| koine/0.3/A05/T01 |') || l.startsWith('koine/0.3/A05/T01\t'))!;
    expect(row(ledger, 'status.md')).toMatch(/^\| koine\/0\.3\/A05\/T01 \| IN PROGRESS \|/);
    expect(row(ledger, 'tasks.tsv').split('\t')[1]).toBe('PLANNED');
    const c = r.cutover('koine');
    const read = async () => {
      const b = await bundle(r, c);
      const t = entity<Task>(b, 'koine/0.3/A05/T01');
      return { work: t.work, active: t.active, activeComputed: t.activeComputed, counts: entity<Version>(b, 'koine@0.3').counts };
    };
    const old = await read();
    expect(old).toMatchObject({ work: 'PLANNED', active: false });
    expect(old.activeComputed).toBeUndefined();
    expect(old.counts).toMatchObject({ inProgress: 1, planned: 2 });
    // the export of an agent with this change: the rendered row says PLANNED too, and the bundle reads the same
    const { commit: now } = await r.exportAt(a, [], { view: view(before) });
    expect(row(now, 'status.md')).toMatch(/^\| koine\/0\.3\/A05\/T01 \| PLANNED \|/);
    expect(await read()).toEqual(old);
  });

  it('a criterion whose last claim is pending reads 待证, one rejected 驳回, with the claim\'s seq, record and reason', LIMIT, async () => {
    const r = repo();
    const a = r.git('rev-parse', 'HEAD').trim();
    const record = 'progress/history/koine/2026-12-07-a05-t01-batch1.md';
    const claim = (verb: string, criteria: string[], extra: Record<string, unknown> = {}) => ({
      type: `claim.${verb}`, project: 'koine', subject: 'koine/0.3/A05/T01', payload: { claim: 'checked', record, values: { criteria_checked: criteria }, ...extra },
    });
    const { events } = await r.exportAt(a, [claim('propose', ['D1', 'D2']), claim('reject', ['D2'], { reason: 'the record checks D1 only' })]);
    const b = await bundle(r, r.cutover('koine'));
    const seq = (i: number) => events[events.length - 2 + i].seq;
    expect(entity<Criterion>(b, 'koine/0.3/A05/T01#D1').ledger).toEqual({ state: 'pending', seq: seq(0), record });
    expect(entity<Criterion>(b, 'koine/0.3/A05/T01#D2').ledger).toEqual({ state: 'rejected', seq: seq(1), record, reason: 'the record checks D1 only' });
    // /quality's 被驳回的宣称 (no 41)
    const rejected = b.diagnostics.filter(d => d.code === 'ledger-claim-rejected');
    expect(rejected.map(d => [d.level, d.message, d.src?.path, d.src?.line])).toEqual([['info', `台账#${seq(1)}: the checked claim of koine/0.3/A05/T01 (D2) in ${record} was rejected: the record checks D1 only`, 'events/2026-12-07.jsonl', seq(1)]]);
  });
});

describe('the ledger group of /quality (no 41–45)', () => {
  it('a claim pending too long, or rejected that late as its pull request closed, is listed (no 42)', LIMIT, async () => {
    // the reason as the reconciler writes it (shared/ledger/reasons.ts; review 1 M3); a late rejection for another reason is not listed
    const r = repo();
    const a = r.git('rev-parse', 'HEAD').trim();
    const record = (n: number) => `progress/history/koine/2026-12-0${n}-g00-t04-batch2.md`;
    const claim = (verb: string, n: number, at: string, extra: Record<string, unknown> = {}) => ({
      type: `claim.${verb}`, project: 'koine', subject: 'koine/0.3/G00/T04', at, payload: { claim: 'checked', record: record(n), values: { criteria_checked: ['D2'] }, ...extra },
    });
    await r.exportAt(a, [
      claim('propose', 1, '2026-12-01T08:00:00Z'), claim('reject', 1, '2026-12-06T08:00:00Z', { reason: closedWithoutMergeReason('koine#5') }),
      claim('propose', 2, '2026-12-02T08:00:00Z'),
      claim('propose', 3, '2026-12-06T08:00:00Z'), claim('reject', 3, '2026-12-06T09:00:00Z', { reason: closedWithoutMergeReason('koine#6') }),
      claim('propose', 4, '2026-12-01T09:00:00Z'), claim('reject', 4, '2026-12-06T10:00:00Z', { reason: 'D2 is not met: the pull request koine#7 was closed without merging, then reopened' }),
    ], { exportedAt: '2026-12-07T08:00:30Z' });
    const b = await bundle(r, r.cutover('koine'));
    const stale = b.diagnostics.filter(d => d.code === 'ledger-claim-stale').map(d => d.message.replace(/台账#\d+/g, '台账#n'));
    expect(stale).toEqual([
      `台账#n: the checked claim of koine/0.3/G00/T04 (D2) in ${record(1)} was pending 5 days until its pull request was closed without merging (台账#n)`,
      `台账#n: the checked claim of koine/0.3/G00/T04 (D2) in ${record(2)} has been pending 5 days at the export (2026-12-07T08:00:30Z); its pull request may still be open (the reconciler rejects the claim once it reads a close)`,
    ]);
  });

  it('the export reconciled through an earlier commit than the one read lags (no 43)', LIMIT, async () => {
    // the run stands on the first parent of the commit read: `d` is a pull request's test merge commit on main `c`
    // (never reconciled itself; review 1 L6)
    const r = repo();
    const a = r.git('rev-parse', 'HEAD').trim();
    await r.exportAt(a, [], { reconciledThrough: a });
    const c = r.cutover('koine');
    const d = r.merge({ 'docs/x.md': '# x\n' });
    const lag = (await bundle(r, d)).diagnostics.filter(d => d.code === 'ledger-export-lag');
    expect(lag.map(d => [d.level, d.src?.path])).toEqual([['info', 'HEAD.json']]);
    expect(lag[0].message).toContain(`reconciled through ${a.slice(0, 8)}`);
    expect(lag[0].message).toContain(`not through ${c.slice(0, 8)}, the main commit the run stands on`);
    await r.exportAt(a, [], { reconciledThrough: c });
    expect((await bundle(r, d)).diagnostics.filter(d => d.code === 'ledger-export-lag')).toEqual([]);
  });

  it('a record merged after the cutover that no claim confirms is an unlinked PR (no 45)', LIMIT, async () => {
    const r = repo();
    const a = r.git('rev-parse', 'HEAD').trim();
    await r.exportAt(a);
    const c = r.cutover('koine');
    const recordText = '---\nkind: batch\ndate: 2026-12-07\ntask: koine/0.3/A05/T01\nbatch: 1\n---\n\n本批勾选：D1\n\n# 批次记录\n';
    const merged = r.merge({ 'progress/history/koine/2026-12-07-a05-t01-batch1.md': recordText });
    const cut = { type: 'cutover', project: 'koine', subject: 'koine', payload: { stage: '0.3', commit: c, deadline: '2027-01-06' } };
    await r.exportAt(a, [cut]);
    const b = await bundle(r, merged);
    expect(b.diagnostics.filter(d => d.code === 'ledger-pr-unlinked').map(d => d.message)).toEqual([
      `casxi-build#2 (${merged.slice(0, 8)}) changes progress/history/koine/2026-12-07-a05-t01-batch1.md of koine, switched at ${c.slice(0, 8)}, but no claim of the ledger confirms its merge`,
    ]);
    await r.exportAt(a, [cut, { type: 'record.merged', project: 'koine', subject: 'progress/history/koine/2026-12-07-a05-t01-batch1.md', payload: { commit: merged } }]);
    expect((await bundle(r, merged)).diagnostics.filter(d => d.code === 'ledger-pr-unlinked')).toEqual([]);
  });

  it('the shadow report the run is given gives one diagnostic per difference, also before any cutover (no 44)', LIMIT, async () => {
    const r = repo();
    const a = r.git('rev-parse', 'HEAD').trim();
    const dir = mkdtempSync(path.join(tmpdir(), 'sh-'));
    const report = path.join(dir, 'shadow.json');
    writeFileSync(report, JSON.stringify({
      schema: 1, day: '2026-12-07', commit: a, ledger: 'b'.repeat(40), sha256: { page: 'c'.repeat(64), export: 'd'.repeat(64) },
      differences: [{ project: 'koine', kind: 'entity', id: 'koine/0.3/A05/T01', page: 'IN PROGRESS', export: 'PLANNED' }],
    }));
    const b = await bundle(r, a, { ATLAS_SHADOW_REPORT: report });
    expect(b.diagnostics.filter(d => d.code === 'ledger-shadow-diff').map(d => [d.level, d.message])).toEqual([
      ['info', `2026-12-07 (${a.slice(0, 8)}, ledger bbbbbbbb): koine entity koine/0.3/A05/T01: the page gives IN PROGRESS, the export PLANNED`],
    ]);
    writeFileSync(report, '{"schema":2}');
    expect((await bundle(r, a, { ATLAS_SHADOW_REPORT: report })).diagnostics.filter(d => d.code === 'ledger-shadow-diff').map(d => d.message)).toEqual([`${report} is not a shadow report (ShadowReport of extractor/ledger-quality.ts); not read`]);
  });
});

/**
 * koine/0.4/A05/T02: kyklo founded on the ledger while the export holds koine's samples only. Its founding commit writes the
 * key table's row (sample values), the effectivity table's as 台账, the pointer page, the plan, the overview's row, and a
 * founding record and an ADR that name two decisions its session registers after the merge.
 */
describe('a project founded on the ledger, before its session registers the numbers of its founding (koine/0.4/A05/T02)', () => {
  const RECORD = 'progress/history/kyklo/2026-12-07-founding.md';
  const head = (o: Record<string, string>) => `---\n${Object.entries(o).map(([k, v]) => `${k}: ${v}`).join('\n')}\n---\n\n`;
  async function founded(): Promise<{ r: ReadRepo; before: string; founding: string }> {
    const r = repo();
    const before = r.git('rev-parse', 'HEAD').trim();
    await r.exportAt(before);
    const overview = r.read('progress/README.md').replace(/^\| casξ · koine \|.*$/m, l => `${l}\n${l.replaceAll('koine', 'kyklo').replaceAll('0.3', '0.1').replace('IN PROGRESS', '见台账')}`);
    const founding = r.merge({
      'docs/governance/metadata.md': KYKLO_METADATA,
      'docs/governance/tracking.md': tracking({ koine: ['0.3', '影子'], kyklo: ['0.1', '台账'] }), 'progress/README.md': overview,
      'plans/kyklo-0.1.md': koinePlan().replaceAll('koine', 'kyklo').replaceAll('0.3', '0.1'), 'progress/projects/kyklo-0.1.md': pointerPage('kyklo', '0.1'),
      [RECORD]: `${head({ kind: 'founding', date: '2026-12-07', projects: '[kyklo]', resolves: '[OD-Y01, OD-Y02]', adrs: '[ADR-0100]' })}# kyklo 立项\n\n决定见 OD-Y01、OD-Y02。\n`,
      'docs/decisions/0100-kyklo.md': `${head({ kind: 'adr', status: 'accepted', date: '2026-12-07', projects: '[kyklo]', concludes: '[OD-Y01, OD-Y02]' })}# ADR-0100：kyklo 立项\n\n样例。\n`,
    });
    return { r, before, founding };
  }
  const dangling = (c: Core) => c.diagnostics.filter(d => d.code === 'join-dangling-ref' && /OD-Y/.test(d.message)).map(d => `${d.level} ${d.message.split(':')[0]}: ${/OD-Y.*$/.exec(d.message)![0]}`);

  it('(v) the decisions the founding record resolves and the ADR concludes are not reported, at the founding commit and at a later one (D1)', LIMIT, async () => {
    const { r, founding } = await founded();
    expect(dangling(await bundle(r, founding))).toEqual([]);
    expect(dangling(await bundle(r, r.merge({ 'docs/x.md': '# x\n' })))).toEqual([]);
  });

  it('a number another record names before it is registered is reported as before (D2)', LIMIT, async () => {
    const { r } = await founded();
    const later = r.merge({ 'progress/history/maintenance/2026-12-08-findings.md': `${head({ kind: 'maintenance', date: '2026-12-08', resolves: '[OD-Y01, OD-Y03]' })}# 维护记录\n\n见 OD-Y01、OD-Y03。\n` });
    expect(dangling(await bundle(r, later))).toEqual(['warning record.resolves: OD-Y03']);
  });
});
