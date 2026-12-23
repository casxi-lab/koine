// What a switched project's facts are read from (koine/0.3/A02/T01 D3 and D4, its inference list nos 14–16 and 18): whole
// runs of the extractor on the importer's samples with a small koine 0.3 plan (fixture-read.ts), koine switched, the
// other projects read from their pages. The marks of the bundle (Core.origins) and the board of the query command
// (query/board.ts) say of each value of the four classes where it comes from; the cases change the export and the pages
// apart, so that a mark by project alone, or a value still read from the wording of the rendered page, fails them.

import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { board, boardText } from '../../query/board.ts';
import type { Core, Origin, Task } from '../../shared/model.ts';
import { edgeKey, originReader } from '../../shared/origins.ts';
import type { BoardProject } from '../../shared/query.ts';
import { CLOSED_BY } from '../../extractor/lib/ledger-view.ts';
import { OldReading } from '../../extractor/old-reading/index.ts';
import { commitBranch, type EventDraft } from '../lib/ledger-branch.ts';
import { extractSample } from '../lib/sample-tree.ts';
import { exportKoine, instantiateKoine, koineEvent, openFinding, ReadRepo, sinceCutover, stagePlan, tracking, UNDONE } from './fixture-read.ts';

const LIMIT = { timeout: 300_000 };
const T04 = 'koine/0.3/G00/T04';
const T02 = 'koine/0.3/A05/T02';
const PAGE = 'progress/projects/koine-0.3.md';
const SNAPSHOT = 'snapshot/koine-0.3';
const repos: ReadRepo[] = [];
afterEach(() => {
  for (const r of repos.splice(0)) r.remove();
});
const repo = (files: Record<string, string> = {}) => {
  const r = new ReadRepo(undefined, files);
  repos.push(r);
  return r;
};
const bundle = async (r: ReadRepo, rev: string): Promise<Core> => (await extractSample(r.work, rev, path.join(mkdtempSync(path.join(tmpdir(), 'ro-')), 'data'))).core;
const page = readFileSync(fileURLToPath(new URL(`../fixtures/import/${PAGE}`, import.meta.url)), 'utf8');
const edited = (...subs: [string, string][]) => subs.reduce((t, [was, now]) => {
  expect(t).toContain(was);
  return t.replace(was, () => now);
}, page);

/** What the ledger took of koine 0.3 after its cutover at `c`, one event for each input the marks tell apart. */
const taken = (c: string): EventDraft[] => [
  ...sinceCutover(c),
  koineEvent('slots.set', 'koine', { slots: 5, decision: 'OD-D274', date: '2026-12-08', stage: '0.3' }),
  koineEvent('wait.set', UNDONE, { reason: 'prerequisite', criteria: [], on: `${T04}#D2`, until: 'T04 关闭' }),
  openFinding('DD-234', '中', '登记时就有承接任务', { payload: { stage: 'koine/0.3', date: '2026-12-08', severity: '中', origin: '`koine/0.3/A05/T01` 批 2', text: '登记时就有承接任务', suggestion: '样例', assignees: [T04] } }),
  koineEvent('finding.assign', 'DD-233', { assignees: [T02], basis: 'OD-D291' }),
  koineEvent('decision.open', 'OD-D292', { question: '先写哪一节', options: ['甲', '乙'], tasks: [T04], criteria: [], asked_by: 'koine' }),
];
/** The branch with `files` in place of the export's (undefined: without the file), in a new commit. */
const rewrite = (r: ReadRepo, files: Record<string, string | undefined>) => {
  const now = Object.fromEntries(r.git('ls-tree', '-r', '--name-only', 'ledger').split('\n').filter(Boolean).map(f => [f, r.git('show', `ledger:${f}`)]));
  const next = Object.fromEntries(Object.entries({ ...now, ...files }).filter((x): x is [string, string] => x[1] !== undefined));
  commitBranch(r.work, next, '2026-12-08T12:00:00Z');
};
const of = (core: Core, project: string): BoardProject => board(core, [project], []).projects[0];
const seqs = (r: ReadRepo) => {
  const events = r.git('show', 'ledger:events/2026-12-07.jsonl').split('\n').filter(Boolean).map(l => JSON.parse(l) as { seq: number; type: string; subject: string });
  return (type: string, subject: string) => events.findLast(e => e.type === type && e.subject === subject)?.seq;
};

describe('the board of a switched project (koine/0.3/A02/T01 D4)', () => {
  it('gives each value of the four classes from the export; the others apart, from their pages', LIMIT, async () => {
    const r = repo();
    const a = r.git('rev-parse', 'HEAD').trim();
    // kosmo in its shadow period: the export holds its import, and its page is what is read
    const c = r.cutover('koine', { koine: ['0.3', '台账'], kosmo: ['0.1', '影子'] });
    await exportKoine(r, a, c, '0.3', taken(c));
    const seq = seqs(r);
    const permit = vi.spyOn(OldReading.prototype, 'permit');
    const core = await bundle(r, c);
    // every leave to read the old way is the run's one OldReading's, which counts it: no parser is called without one
    const { contexts, results } = permit.mock;
    const counters = new Set(contexts.filter((_, i) => results[i].value !== undefined).map(o => (o as unknown as { counter: unknown }).counter));
    expect(counters.size).toBe(1);
    permit.mockRestore();
    const p = of(core, 'koine');
    expect([p.switched, p.stage, p.version]).toEqual([true, '0.3', { value: 'koine@0.3', source: 'column' }]);
    expect(p.slots!.count).toEqual({ value: 5, source: 'ledger', seq: seq('slots.set', 'koine') });
    const task = Object.fromEntries(p.slots!.tasks.map(t => [t.id, t]));
    expect(Object.keys(task)).toHaveLength(6);
    expect(task[UNDONE].wait).toEqual({ value: { reason: 'prerequisite', on: `${T04}#D2`, until: 'T04 关闭' }, source: 'ledger', seq: seq('wait.set', UNDONE) });
    // the import's (its note said so), and none: both are the export's
    expect(task[T04].wait).toMatchObject({ value: { reason: 'owner-decision' }, source: 'ledger' });
    expect(task[T02].wait).toMatchObject({ value: null, source: 'ledger' });
    expect(p.slots!.tasks.every(t => t.work.source === 'ledger' && t.slot.source === 'ledger')).toBe(true);
    const finding = Object.fromEntries(p.findings!.map(f => [f.id, f]));
    expect(finding['DD-234']).toEqual({ id: 'DD-234', state: { value: 'open', source: 'ledger', seq: seq('finding.open', 'DD-234') }, tasks: { value: [T04], source: 'ledger', seq: seq('finding.open', 'DD-234') } });
    expect(finding['DD-233'].tasks).toEqual({ value: [T02], source: 'ledger', seq: seq('finding.assign', 'DD-233') });
    // of the findings the page of a stage closed before the switch defines, T61 has the one still open; the other is
    // counted, not listed
    expect(finding['DD-150']).toMatchObject({ state: { value: 'open', source: 'ledger' }, tasks: { value: [T02], source: 'ledger' } });
    expect([finding['DD-116'], p.outside.findings > 0]).toEqual([undefined, true]);
    const decision = Object.fromEntries(p.decisions!.map(d => [d.id, d]));
    expect(decision['OD-D291']).toMatchObject({ state: { value: 'decided', source: 'ledger' }, tasks: { value: [UNDONE], source: 'ledger' }, answeredBy: { value: 'owner', source: 'ledger' }, recordedIn: { value: null, source: 'ledger' } });
    expect(decision['OD-D292']).toMatchObject({ state: { value: 'open', source: 'ledger' }, tasks: { value: [T04], source: 'ledger' }, answeredBy: { value: null, source: 'ledger' } });
    // an imported row: where it is recorded from its 记入 cell, its tasks none, its answer no event
    expect(decision['OD-D285']).toMatchObject({ state: { value: 'decided', source: 'ledger' }, tasks: { value: [], source: 'ledger' }, answeredBy: { value: null }, recordedIn: { value: ['progress/history/koine/2026-12-04-g00-t03-start.md'], source: 'ledger' } });
    expect(p.sources).toMatchObject({ old: 0, derived: 0, field: 0, column: 1 });

    const all = board(core, [], []);
    expect(all.switched).toEqual({ old: 0, oldCallsOutsideD3: 0 });
    expect(all.projects.map(x => [x.project, x.switched])).toEqual([['koine', true], ...all.notSwitched.map(x => [x.project, false])]);
    expect(all.notSwitched.map(x => x.project).sort()).toEqual(['kalyx', 'kosmo', 'krepi', 'kyto']);
    expect(all.notSwitched.filter(x => x.old === 0 || x.oldCalls === 0)).toEqual([]);
    const kosmo = of(core, 'kosmo');
    expect([kosmo.sources.ledger, kosmo.findings!.every(f => f.state.source === 'column')]).toEqual([0, true]);
    // the text and the JSON are the same for the same bundle, and name the projects that are not switched apart
    expect(boardText(board(core, [], []))).toBe(boardText(all));
    expect(boardText(all)).toContain('switched: old values 0; old calls outside D3 0\n\nnot switched, counted apart\n');

    // the marks: each value of a marked field has one, `old` only with a call of the old reading for its project
    expect(core.diagnostics.filter(d => d.code === 'origin-missing')).toEqual([]);
    const { origins } = core;
    const ids = new Set([...core.entities.map(e => e.id), ...core.edges.map(edgeKey)]);
    const marked = origins!.except.flatMap(x => x.ids);
    expect([marked.filter(id => !ids.has(id)), new Set(marked).size]).toEqual([[], marked.length]);
    const old = origins!.except.filter(x => (Object.values(x.fields) as Origin[]).includes('old')).flatMap(x => x.ids);
    expect(old.filter(id => /^koine\//.test(id) || /^DD-2/.test(id))).toEqual([]);
    // a finding of a stage closed before the switch: its row's cells are the page's columns, its state the export's
    const read = originReader(origins!);
    // the active slots computed for a switched project are the ledger's events', not its page's wording
    expect([...new Set(core.entities.filter(e => e.kind === 'task' && e.activeComputed).map(t => read.of('task', t.id, 'activeComputed')))]).toEqual(['derived']);
    expect(['text', 'day', 'state', 'ownerTasks'].map(f => read.of('finding', 'DD-150', f))).toEqual(['column', 'column', 'ledger', 'ledger']);
    expect(['text', 'day', 'sourceText', 'state', 'ownerTasks'].map(f => read.of('finding', 'DD-234', f))).toEqual(['ledger', 'ledger', 'ledger', 'ledger', 'ledger']);
    expect(origins!.old.map(x => `${x.name}: ${x.calls} call(s) on ${x.files} file(s) or PR(s), ${x.reason}${x.project ? ` ${x.project}` : ''}`))
      .toEqual(core.diagnostics.filter(d => d.code === 'old-reading').map(d => d.message.replace(/ \([^)]*\)$/, '')));

    // the rendered page says something else of each class: nothing changes, as the export is what is read
    rewrite(r, { [`${SNAPSHOT}/status.md`]: r.git('show', `ledger:${SNAPSHOT}/status.md`)
      .replace(/\| DD-233 \|([^|]*)\| OPEN \|/, '| DD-233 |$1| RESOLVED |').replace(/`koine\/0\.3\/G00\/T04` \|$/gm, '`koine/0.3/A05/T00` |')
      .replace(/^\| 5 \| OD-D274 \|/m, '| 9 | OD-D274 |').replace(/\| OD-D292 \| 先写哪一节 \| [^|]* \|/, '| OD-D292 | 先写哪一节 | `koine/0.3/A05/T00` |')
      .replace(/^(\| koine\/0\.3\/A05\/T01 \| IN PROGRESS \| NOT RUN \| )/m, '$1纯等待负责人决定；') });
    expect(of(await bundle(r, c), 'koine')).toEqual(p);

    // without a finding's row in T61 it is out of the range; without slots.tsv N is the stage's initial value
    const rows = r.git('show', `ledger:${SNAPSHOT}/findings.tsv`).split('\n');
    rewrite(r, { [`${SNAPSHOT}/findings.tsv`]: rows.filter(l => !l.startsWith('DD-234\t')).join('\n'), [`${SNAPSHOT}/slots.tsv`]: undefined });
    const less = of(await bundle(r, c), 'koine');
    expect(less.findings!.map(f => f.id)).toEqual(p.findings!.map(f => f.id).filter(id => id !== 'DD-234'));
    expect(less.outside).toEqual({ ...p.outside, findings: p.outside.findings + 1 });
    expect(less.slots!.count).toEqual({ value: 4, source: 'derived' });
  });

  it('a project rolled back is the error ledger-rolled-back, which names the pull request to revert first; the wording of its page is not read (OD-D653)', LIMIT, async () => {
    const r = repo();
    const a = r.git('rev-parse', 'HEAD').trim();
    const c = r.cutover('koine');
    await exportKoine(r, a, c, '0.3', taken(c));
    const row = '| 编号 | 决定日期 | 结论 | 记入 |\n| --- | --- | --- | --- |\n';
    const table = tracking({ koine: ['0.3', '已回退'], kosmo: ['0.1', '台账'] });
    const back = r.merge({ 'docs/governance/tracking.md': table, [PAGE]: edited([row, `${row}| OD-D292 | 2026-12-08 | 甲 | — |\n`]) });
    const core = await bundle(r, back);
    const said = core.diagnostics.filter(d => d.code === 'ledger-rolled-back');
    expect(said.map(d => [d.level, d.src?.path, d.src?.line])).toEqual([['error', 'docs/governance/tracking.md', table.split('\n').indexOf('| koine | 0.3 | 已回退 |') + 1]]);
    expect(said[0].message).toContain('gives koine as 已回退');
    expect(said[0].message).toContain(`revert ${CLOSED_BY} in a pull request of its own first`);
    expect(CLOSED_BY).toMatch(/^koine#[1-9][0-9]{3}$/);
    // no call of the old reading but D3's and those for the projects that are not switched; no value of koine by wording
    const all = board(core, [], []);
    expect(all.switched).toEqual({ old: 0, oldCallsOutsideD3: 0 });
    expect(all.notSwitched.find(p => p.project === 'koine')).toEqual({ project: 'koine', old: 0, oldCalls: 0 });
    // its page's decided row is worded only: not read, though the export has the decision
    expect(core.entities.some(e => e.id === 'OD-D292')).toBe(false);
    // the columns are read, and every value has its mark: none says that it was read by wording
    const read = originReader(core.origins!);
    expect(all.projects.find(p => p.project === 'koine')).toMatchObject({ switched: false, slots: { count: { value: 6, source: 'column' } } });
    expect([...new Set(core.entities.filter(e => e.kind === 'task' && e.activeComputed).flatMap(t => ['active', 'activeComputed'].map(f => read.of('task', t.id, f))))]).toEqual(['derived']);
    // 下一步 is not read, so the slots are not checked against it
    expect(core.diagnostics.filter(d => ['origin-missing', 'active-slot-mismatch'].includes(d.code))).toEqual([]);
    // the next pull request too, while the row reads so, one for each project rolled back; none at the cutover
    const both = await bundle(r, r.merge({ 'docs/governance/tracking.md': tracking({ koine: ['0.3', '已回退'], kosmo: ['0.1', '已回退'] }) }));
    expect(both.diagnostics.filter(d => d.code === 'ledger-rolled-back').map(d => /gives (\w+) as 已回退/.exec(d.message)?.[1])).toEqual(['koine', 'kosmo']);
    expect(board(both, [], []).switched).toEqual({ old: 0, oldCallsOutsideD3: 0 });
    expect(board(both, ['kosmo'], []).notSwitched).toEqual([{ project: 'kosmo', old: 0, oldCalls: 0 }]);
    expect(both.diagnostics.filter(d => d.code === 'origin-missing')).toEqual([]);
    expect((await bundle(r, c)).diagnostics.filter(d => d.code === 'ledger-rolled-back')).toEqual([]);
  });

  it('a project rolled back after it left the stage it switched at: the page of that stage is not read by its wording either (OD-D653)', LIMIT, async () => {
    const r = repo();
    const a = r.git('rev-parse', 'HEAD').trim();
    const c = r.cutover('koine');
    await exportKoine(r, a, c, '0.3', sinceCutover(c));
    const i = instantiateKoine(r, '0.3', '0.4', stagePlan('0.4'));
    await exportKoine(r, a, i, '0.4', sinceCutover(c));
    // its 0.3 page is back in git, 下一步 and the notes with it
    const core = await bundle(r, r.merge({ 'docs/governance/tracking.md': tracking({ koine: ['0.4', '已回退'] }), [PAGE]: page }));
    const read = originReader(core.origins!);
    const tasks = core.entities.filter((e): e is Task => e.kind === 'task' && e.version === 'koine@0.3');
    expect(tasks.length).toBeGreaterThan(0);
    expect(tasks.filter(t => (['active', 'next', 'activeLabel'] as const).some(k => t[k] !== undefined && read.of('task', t.id, k) === 'old')).map(t => t.id)).toEqual([]);
    expect(core.diagnostics.filter(d => d.code === 'active-slot-mismatch' && d.message.startsWith('koine/0.3/'))).toEqual([]);
    // the functions that read a status page were called on no page more than while it was switched
    const pageCalls = (c: Core) => c.origins!.old.filter(o => ['parseNext', 'parseOwnerDecisions', 'pageSlots', 'introSources', 'inheritSameAs'].includes(o.name));
    expect(pageCalls(core)).toEqual(pageCalls(await bundle(r, i)));
  });
});

describe('a switched project\'s 下一步 and notes are not read (inference list nos 14 to 16)', () => {
  it('下一步 is the pages\' of the projects that are not switched; an imported note that waits for the owner, or names a finding, changes no active slot and gives no event', LIMIT, async () => {
    // T56 is not written: the slots are the function's on the ledger's events, where nothing waits (the wait the import
    // took from the note is cleared); two of them, so that a task that gave up its own would let another in
    const read = async (text: string) => {
      const r = repo({ [PAGE]: text });
      const a = r.git('rev-parse', 'HEAD').trim();
      const c = r.cutover('koine');
      await r.exportAt(a, [...sinceCutover(c), koineEvent('wait.clear', T04, { reason: 'owner-decision' }), koineEvent('slots.set', 'koine', { slots: 2, decision: 'OD-D274', date: '2026-12-08', stage: '0.3' })]);
      const core = await bundle(r, c);
      const tasks = core.entities.filter((e): e is Task => e.kind === 'task' && e.version === 'koine@0.3');
      expect(tasks.some(t => t.note?.includes('批 1 勾选 D1'))).toBe(true);
      const next = core.diagnostics.filter(d => d.code === 'old-reading' && d.message.startsWith('parseNext: ')).flatMap(d => / not-switched (\S+)/.exec(d.message)?.[1] ?? []);
      return { active: tasks.filter(t => t.active).map(t => t.id).sort(), events: tasks.filter(t => t.findingEvents?.length).map(t => t.id), next };
    };
    const waits = await read(edited(['已开工，未勾选；', '已开工，DD-224 新登记；']));
    expect.soft(waits.next, 'no 14').toEqual(['kalyx', 'kosmo', 'krepi', 'kyto']);
    expect.soft(waits.active, 'no 15').toEqual([UNDONE, T04]);
    expect.soft((await read(edited(['批 1 勾选 D1，纯等待负责人决定；', '批 1 勾选 D1；']))).active, 'no 15').toEqual(waits.active);
    expect.soft(waits.events, 'no 16').toEqual([]);
  });
});
