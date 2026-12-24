// A switched project's rendered page read as its status page writes it (koine/0.3/A05/T02 inventory no 75): the export
// writes the page's relative links relative to snapshot/<project>-<stage>/status.md (`../history/…` becomes
// `../../progress/history/…`, 12 characters more a link), so the extractor counts a status note's characters and
// resolves its links with the links rebased to the status page's place, progress/projects/<project>-<stage>.md. Before
// it did, a note of 300 characters with five links was an error after the cutover (stage-status-note) and a 记入 link to
// a heading of the page named the snapshot (join-dangling-ref).
//
// The cell texts the ledger took from sessions, as the export writes them into that page (koine/0.3/A05/T06 D1 (d), D4;
// 0.3's DD-407): a pipe escaped, so the row is as wide as its header; an `origin` that links a record not merged yet is
// refused by the writing tool's preview (here the local one), so no such link reaches the page (join-dangling-ref).
//
// The milestone and task tables of that page once the project is switched (koine/0.3/A05/T06 D1 (e), D3; 0.3's DD-408):
// derived from the T56 the export writes beside it and from the claims and the events, the head saying so (a cancelled
// task T56 lists, having events, among them; a COMPLETE task's note without the phase T56 keeps); the extractor judges
// the milestone rows of a page with that mark against that T56 (errors), of one without it only with info, and says
// once that a page with the mark and no T56 beside it is not judged. And the sample export of D1 (d) and (e) that D6
// reads (design row 25).
//
// A row of that page the plan of the commit read does not define or has cancelled while the T56 beside it lists it
// (koine/0.3/A05/T07 D1 (d), D5; 0.3's DD-417, DD-409): the export read another plan than the commit (a plan change since,
// a cancelled task with events), so its stage-status-undefined, stage-status-cancelled and join-status-unknown are info;
// on a page without the mark, a page in git of a project not switched and the page a rollback renders back, as before.
// What else the bundle takes from the plan and the files of the commit read then (0.3's DD-428, DD-429): such a cancelled
// task is CANCELLED and not counted, its ledger mark kept; an 承接任务 the T56 lists is defined; a record the export
// says a decision is recorded in, which the commit does not have, is info.

import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Answer } from '../../ledger/agent/agent.ts';
import { agentExportView } from '../../ledger/agent/export-view.ts';
import { KoineMain, type MainPages } from '../../ledger/agent/koine-main.ts';
import type { ExportView } from '../../ledger/export/snapshot.ts';
import { localAgent } from '../../ledger/write/local.ts';
import type { LedgerEvent } from '../../shared/ledger/projection.ts';
import type { Core, OwnerDecision, Task } from '../../shared/model.ts';
import { GitRepo } from '../../extractor/lib/git.ts';
import { withTableSpec } from '../../extractor/lib/spec.ts';
import { gitReplayIO } from '../../extractor/timeline.ts';
import { extractSample } from '../lib/sample-tree.ts';
import { tempDirs } from '../lib/temp-dirs.ts';
import type { EventDraft } from '../lib/ledger-branch.ts';
import { exportRenderer } from '../../ledger/import/render.ts';
import { GitTree } from '../../ledger/import/tree.ts';
import { AddOrder, PlanCache, readPlan } from '../../ledger/plan.ts';
import { prepare } from '../../ledger/rollback/main.ts';
import { spec } from './agent-fixture.ts';
import { CLOSE, CLOSE_TEXT, closeEvents, koinePlan, planView, planWithG00T05, ReadRepo, sinceCutover, STAGES, TS } from './fixture-read.ts';

const LIMIT = { timeout: 300_000 };
const temp = tempDirs();

const bundle = async (r: ReadRepo, rev: string): Promise<Core> => (await extractSample(r.work, rev, path.join(temp('rp'), 'data'))).core;
/** The stage-status-note errors without their place (the page and line differ across the cutover). */
const notes = (c: Core) => c.diagnostics.filter(d => d.code === 'stage-status-note').map(d => [d.level, d.message.replace(/^\S+:\d+: /, '')]);
const dangling = (c: Core) => c.diagnostics.filter(d => d.code === 'join-dangling-ref').map(d => d.message).sort();

/** `text` filled with 甲 to `length` characters. */
const fill = (text: string, length: number) => text + '甲'.repeat(length - [...text].length);
const links = (n: number) => Array.from({ length: n }, (_, i) => `[记录 ${i + 1}](../history/koine/2026-12-05-g00-t04-start.md)`).join('、');

/**
 * The samples with three changes on koine's page, exported, then koine's cutover: a note of 300 characters with five
 * links (360 in the snapshot), one of 301 with one link (313 in the snapshot), and OD-D274's 记入 linking the page's own
 * heading as koine's live page does; the bundles before and after the cutover.
 */
async function setUp(r: ReadRepo): Promise<{ before: Core; after: Core }> {
  const page = r.read('progress/projects/koine-0.3.md');
  const at300 = fill(`批 1 勾选 D1，纯等待负责人决定；${links(5)}；`, 300);
  const at301 = fill(`已开工，未勾选；${links(1)}；`, 301);
  const changed = page
    .replace(/(\| koine\/0\.3\/G00\/T04 \| IN PROGRESS \| NOT RUN \| )[^\n]*( \|)\n/, `$1${at300}$2\n`)
    .replace(/(\| koine\/0\.3\/A05\/T01 \| IN PROGRESS \| NOT RUN \| )[^\n]*( \|)\n/, `$1${at301}$2\n`)
    .replace(/(\| OD-D274 \|[^\n]*\.md#负责人的决定\))( \|)/, '$1、[活动位数](#活动位数)$2');
  expect([changed.includes(at300), changed.includes(at301), changed.includes('、[活动位数](#活动位数) |')]).toEqual([true, true, true]);
  const a = r.merge({ 'progress/projects/koine-0.3.md': changed });
  await r.exportAt(a);
  // the export writes the links relative to its snapshot
  expect(r.git('show', 'ledger:snapshot/koine-0.3/status.md')).toContain('](../../progress/history/koine/2026-12-05-g00-t04-start.md)');
  const c = r.cutover('koine');
  return { before: await bundle(r, a), after: await bundle(r, c) };
}

describe('the rendered page is read as the status page writes it (no 75)', () => {
  const r = new ReadRepo();
  let set: Promise<{ before: Core; after: Core }>;
  beforeAll(() => {
    set = setUp(r);
  });
  afterAll(() => r.remove());

  it('counts a status note as the page writes it (stage-status-note)', LIMIT, async () => {
    const { before, after } = await set;
    const over = [['error', 'status note for koine/0.3/A05/T01 has 301 characters, limit 300']];
    expect(notes(before)).toEqual(over);
    expect(notes(after)).toEqual(over);
    // the error points into the export, at the rendered page
    expect(after.diagnostics.find(d => d.code === 'stage-status-note')?.src?.path).toBe('snapshot/koine-0.3/status.md');
  });

  it('resolves a link to the page\'s own heading to the status page (decidedBy, join-dangling-ref)', LIMIT, async () => {
    const { before, after } = await set;
    const od = (x: Core) => x.entities.find(e => e.id === 'OD-D274') as OwnerDecision;
    expect(od(before).decidedBy).toEqual(['progress/history/koine/2026-12-05-a05-t00-close.md', 'progress/projects/koine-0.3.md']);
    expect(od(after).decidedBy).toEqual(od(before).decidedBy);
    expect(dangling(after).filter(m => m.includes('snapshot/'))).toEqual([]);
    expect(dangling(after)).toEqual(dangling(before));
  });

  it('replays the rendered page as the page writes it: a note it records is the page\'s (status history)', LIMIT, async () => {
    await set;
    const blob = r.git('rev-parse', 'ledger:snapshot/koine-0.3/status.md').trim();
    // without the parse cache, which keeps a page by its blob and would answer for an earlier reading (review 1 M-2)
    vi.stubEnv('ATLAS_CACHE', 'off');
    try {
      const snap = await withTableSpec(TS, () => gitReplayIO(new GitRepo(r.work, 'casxi-build')).page(blob, 'snapshot/koine-0.3/status.md'));
      const note = snap.rows.find(x => x.id === 'koine/0.3/G00/T04')?.note;
      expect([...(note ?? '')].length).toBe(300);
      expect(note).toContain('](../history/koine/2026-12-05-g00-t04-start.md)');
    } finally {
      vi.unstubAllEnvs();
    }
  });
});

/** The ledger after koine's cutover at `c`: the cutover event and DD's lease (main group), then `more`. */
const afterCutover = (c: string, more: EventDraft[] = []): EventDraft[] => [
  { type: 'cutover', project: 'koine', subject: 'koine', payload: { stage: '0.3', commit: c, deadline: '2027-01-06' } },
  { type: 'id.lease', project: 'koine', subject: 'DD', payload: { from: 290, to: 300 }, mode: 'ledger' },
  ...more,
];
/** A finding the ledger registered on koine 0.3 after the cutover, with the cells given. */
const finding = (id: string, cells: { origin?: string; text?: string; assignees?: string[] }): EventDraft => ({
  type: 'finding.open', project: 'koine', subject: id, mode: 'ledger',
  payload: { stage: 'koine/0.3', date: '2026-12-08', severity: '中', origin: cells.origin ?? '`koine/0.3/A05/T01` 批 2（koine#2，合并前登记）', text: cells.text ?? '样例', suggestion: '样例', assignees: cells.assignees ?? [] },
});

describe('the cell texts the export writes into the rendered page (DD-407; koine/0.3/A05/T06 D1 (d), D4)', () => {
  const repos: ReadRepo[] = [];
  afterAll(() => repos.forEach(x => x.remove()));

  it('a pipe in a finding the ledger registered: the export escapes it, and the extractor reads the row as wide as its header (table-row-width; design row 6)', LIMIT, async () => {
    const x = new ReadRepo();
    repos.push(x);
    const a = x.git('rev-parse', 'HEAD').trim();
    const c = x.cutover('koine');
    // DD-405's first registration (seq 6609), the event made here, not previewed (KD-239: the cell keeps its escapes)
    const text = '`overviewRow` 只认迁移之前的变体（`| casξ · <项目> | 见台账 |`）；已转义的照所写：`a\\|b`';
    await x.exportAt(a, afterCutover(c, [finding('DD-290', { text })]));
    const wide = (await bundle(x, c)).diagnostics.filter(d => d.code === 'table-row-width');
    expect.soft(wide.map(d => [d.level, d.src?.path, d.message])).toEqual([]);
    const row = x.git('show', 'ledger:snapshot/koine-0.3/status.md').split('\n').find(l => l.startsWith('| DD-290 |'));
    expect(row).toContain('| （中）`overviewRow` 只认迁移之前的变体（`\\| casξ · <项目> \\| 见台账 \\|`）；已转义的照所写：`a\\|b` |');
  });

  it('an origin that links a record not merged yet: the local preview refuses it, naming the cell, so the export holds no such link (join-dangling-ref; design rows 8, 21)', LIMIT, async () => {
    const x = new ReadRepo();
    repos.push(x);
    const a = x.git('rev-parse', 'HEAD').trim();
    const c = x.cutover('koine');
    const { events } = await x.exportAt(a, afterCutover(c));
    // DD-404's first registration (seq 6608): its record's path, before the record's pull request merged
    const record = 'progress/history/koine/2026-12-08-a05-t01-batch2.md';
    const draft = finding('DD-290', { origin: `\`koine/0.3/A05/T01\` [批 2](/${record}#发现)（批 2 写作者）` });
    const answer = await localPreview(x, c, events, { type: draft.type, subject: draft.subject, payload: draft.payload });
    expect.soft(answer.outcomes?.[0]).toMatchObject({
      status: 'refused', code: 'cell-origin', reason: expect.stringContaining(`payload.origin (T14 来源), cell-origin: a link the rendered page resolves to ${record}, which is not a file of koine's main`),
    });
    // what the preview let through is exported (a refused draft: none)
    await x.exportAt(a, afterCutover(c, answer.ok ? [draft] : []));
    const dangling = (await bundle(x, c)).diagnostics.filter(d => d.code === 'join-dangling-ref' && d.message.includes(record));
    expect(dangling.map(d => [d.level, d.message])).toEqual([]);
    // the same finding citing the pull request instead (as the corrections of seq 6613–6615 wrote it) passes and reads clean
    const cited = finding('DD-291', { origin: '`koine/0.3/A05/T01` 批 2 批次记录（koine#2，合并前登记；记录合并后由其 `findings` 记入）' });
    expect((await localPreview(x, c, events, { type: cited.type, subject: cited.subject, payload: cited.payload })).ok).toBe(true);
  });
});

/**
 * The writing tool's local preview (ledger/write/local.ts: the ledger agent's code, with the pages and the files of main
 * at `rev` as KoineMain reads them) of `draft` on `events`, from a koine worktree.
 */
async function localPreview(r: ReadRepo, rev: string, events: LedgerEvent[], draft: Record<string, unknown>): Promise<Answer> {
  const pages = await new KoineMain(r.work).read(rev);
  return localAgent({ pages, events }, '/w', () => '2026-12-09T10:00:00Z').handle({ op: 'preview', actor: { session: 'project', label: 'calculator-1' }, events: [draft] }, '/w/koine/0.3-a05-t06');
}

/** The rows of G00 on a page: its milestone row, then its task rows. */
const g00 = (text: string) => text.split('\n').filter(l => /^\| koine\/0\.3\/G00(\/T\d{2})? \|/.test(l));
const RENDERED = 'snapshot/koine-0.3/status.md';
/** What the extractor says of the milestone rows of koine's rendered page: level, code and message without its place. */
const milestoneSaid = (c: Core) => c.diagnostics.filter(d => d.code.startsWith('stage-milestone-') && d.src?.path === RENDERED).map(d => [d.level, d.code, d.message.replace(/^\S+:\d+: /, '')]);
/** The bullets of a page's head that say its milestone and task tables are the ledger's (the mark; koine/0.3/A05/T06 D3). */
const marks = (text: string) => text.split('\n').filter(l => l.startsWith('- 里程碑与任务由台账推出：'));
/** The rows of a T56 (tasks.tsv) by task: column → field. */
function t56(text: string): Map<string, Record<string, string>> {
  const [head, ...rows] = text.trimEnd().split('\n').map(l => l.split('\t'));
  return new Map(rows.map(r => [r[0], Object.fromEntries(head.map((h, i) => [h, r[i]]))]));
}
/** koinePlan with `ids` cancelled by a plan change: their task rows and queue entries out (the queue renumbered), each a row of 取消的任务 (T05). */
function planCancelling(...ids: string[]): string {
  let n = 0;
  const lines = koinePlan().split('\n').filter(l => !ids.some(id => l.startsWith(`| ${id} |`) || l.includes(`| \`${id}\` |`)))
    .map(l => (/^\| \d+ \| `koine\/0\.3\//.test(l) ? l.replace(/^\| \d+ \|/, `| ${++n} |`) : l));
  const table = ['| 取消的 ID | 取消日期 | 原范围 | 继任 |', '| --- | --- | --- | --- |', ...ids.map(id => `| ${id} | 2026-12-08 | 样例 | — |`)];
  return lines.join('\n').replace('## 取消的任务\n\n无。', ['## 取消的任务', '', ...table].join('\n'));
}
/** The export's view as the agent wires it (ledger/agent/export-view.ts), main's plan that of `commit`. */
async function agentView(work: string, commit: string): Promise<ExportView> {
  const plan = await readPlan(new GitTree(work, commit), new PlanCache(), new Map(), undefined, new AddOrder(work));
  const columns = Object.fromEntries(['T56', 'T57', 'T58', 'T59', 'T60', 'T61'].map(t => [t, TS.names(t)])) as MainPages['columns'];
  return agentExportView({ main: () => ({ spec, columns, stages: new Map(Object.entries(STAGES)), plan, table: TS }), taken: () => [], recordedIn: () => undefined });
}
/** A list of criterion keys as the note writes them: runs of three or more as Da–Db. */
function keysText(keys: readonly string[]): string {
  const ns = keys.map(k => Number(k.slice(1))).sort((x, y) => x - y);
  const runs: number[][] = [];
  for (const n of ns) (runs.at(-1)?.at(-1) === n - 1 ? runs.at(-1)!.push(n) : runs.push([n]));
  return runs.flatMap(r => (r.length >= 3 ? [`D${r[0]}–D${r.at(-1)}`] : r.map(n => `D${n}`))).join('、');
}

describe('the milestone and task tables the export writes into the rendered page (DD-408; koine/0.3/A05/T06 D1 (e), D3)', () => {
  const repos: ReadRepo[] = [];
  afterAll(() => repos.forEach(x => x.remove()));
  const repo = () => {
    const x = new ReadRepo();
    repos.push(x);
    return x;
  };

  it('after a close record merges and a plan change adds a task to its milestone: the milestone row from the T56 beside it, a row for each task of that T56, its note the criteria checked, the batch (its phase while the task is not COMPLETE) and the last merged record (design rows 9, 15, 16)', LIMIT, async () => {
    const x = repo();
    const a = x.git('rev-parse', 'HEAD').trim();
    const c = x.cutover('koine');
    // G00/T04's batch 1 reaches ready and A05/T01's batch 2 goes out to review (batch.phase, as the project session
    // writes it); G00/T04's close record merges and the reconciler confirms it; then a plan change adds G00/T05
    const phases: EventDraft[] = [
      { type: 'batch.phase', project: 'koine', subject: 'koine/0.3/G00/T04', payload: { batch: 1, phase: 'ready' } },
      { type: 'batch.phase', project: 'koine', subject: 'koine/0.3/A05/T01', payload: { batch: 2, phase: 'review', round: 1, edge: 'out' } },
    ];
    const m1 = x.merge({ [CLOSE]: CLOSE_TEXT });
    const m2 = x.merge({ 'plans/koine-0.3.md': planWithG00T05() });
    await x.exportAt(a, afterCutover(c, [...phases, ...closeEvents(m1)]), { view: await planView(x.work, m2) });
    const page = x.git('show', `ledger:${RENDERED}`);
    const tasks = t56(x.git('show', 'ledger:snapshot/koine-0.3/tasks.tsv'));
    expect.soft([...tasks.keys()].filter(t => t.startsWith('koine/0.3/G00/'))).toEqual(['koine/0.3/G00/T03', 'koine/0.3/G00/T04', 'koine/0.3/G00/T05']);
    // T56 keeps the phase of a closed task's last batch (it is not cleared on close): the note of the COMPLETE G00/T04
    // gives its batch alone, not 批 1（ready）; A05/T01, IN PROGRESS, its batch with the phase (review 1, R1-1)
    expect.soft(['koine/0.3/G00/T04', 'koine/0.3/A05/T01'].map(t => [tasks.get(t)?.work_state, tasks.get(t)?.batch, tasks.get(t)?.phase])).toEqual([['COMPLETE', '1', 'ready'], ['IN PROGRESS', '2', 'review']]);
    expect.soft(g00(page)).toEqual([
      '| koine/0.3/G00 | IN PROGRESS | NOT RUN | 决策；3 个任务；T03、T04 COMPLETE |',
      '| koine/0.3/G00/T03 | COMPLETE | PASS | D1、D2 勾选；[2026-12-05-g00-t03-close](../../progress/history/koine/2026-12-05-g00-t03-close.md) |',
      '| koine/0.3/G00/T04 | COMPLETE | PASS | D1、D2 勾选；批 1；[2026-12-08-g00-t04-close](../../progress/history/koine/2026-12-08-g00-t04-close.md) |',
      '| koine/0.3/G00/T05 | PLANNED | NOT RUN | 未开工 |',
    ]);
    expect.soft(page.split('\n').filter(l => l.startsWith('| koine/0.3/A05/T01 |')).map(l => l.split(' | ')[3])).toEqual([expect.stringMatching(/(^|；)批 2（review）(；|$)/)]);
    // each task of the T56 has one row, its work state and result T56's, its note opening with T56's checks and batch,
    // the phase but for a COMPLETE task
    const rows = page.split('\n').filter(l => /^\| koine\/0\.3\/[A-Z]\d{2}\/T\d{2} \|/.test(l)).map(l => l.slice(2, -2).split(' | '));
    expect.soft(rows.map(r => r[0]).sort()).toEqual([...tasks.keys()]);
    for (const [id, work, result, note] of rows) {
      const t = tasks.get(id)!;
      const checked = t.criteria_checked === '-' ? [] : t.criteria_checked.split(';');
      const phase = t.phase === '-' || t.work_state === 'COMPLETE' ? '' : `（${t.phase}）`;
      const opening = [...(checked.length ? [`${keysText(checked)} 勾选`] : []), ...(t.batch === '-' ? [] : [`批 ${t.batch}${phase}`])].join('；');
      expect.soft([id, work, result, note.startsWith(opening)], note).toEqual([id, t.work_state, t.verdict, true]);
    }
    // the head says how the two tables were made, and the extractor judges the milestone rows against that T56: nothing to say
    expect.soft(marks(page)).toHaveLength(1);
    expect(milestoneSaid(await bundle(x, m2))).toEqual([]);
  });

  it('a plan change cancels a task the ledger has events of: T56 still lists it, so the page has its row and its milestone row counts it, and the milestone rows are judged clean; the extractor reading that plan says stage-status-cancelled of the row, info since koine/0.3/A05/T07 (design row 15; review 1, R1-5; DD-409)', LIMIT, async () => {
    const x = repo();
    const a = x.git('rev-parse', 'HEAD').trim();
    const c = x.cutover('koine');
    // A05/T01 (started: events in the ledger) and A05/T02 (an imported row, PLANNED, no event) cancelled; the export
    // after the plan change reads its plan
    const [started, idle] = ['koine/0.3/A05/T01', 'koine/0.3/A05/T02'];
    const m1 = x.merge({ 'plans/koine-0.3.md': planCancelling(started, idle) });
    await x.exportAt(a, afterCutover(c), { view: await planView(x.work, m1) });
    const page = x.git('show', `ledger:${RENDERED}`);
    const tasks = t56(x.git('show', 'ledger:snapshot/koine-0.3/tasks.tsv'));
    expect.soft([tasks.has(started), tasks.has(idle)]).toEqual([true, false]);
    const rowsOf = (id: string) => page.split('\n').filter(l => l.startsWith(`| ${id} |`));
    expect.soft([rowsOf(started).length, rowsOf(idle).length]).toEqual([1, 0]);
    expect.soft(rowsOf('koine/0.3/A05')).toEqual(['| koine/0.3/A05 | IN PROGRESS | NOT RUN | 台账；2 个任务；T00 COMPLETE；T01 IN PROGRESS |']);
    const core = await bundle(x, m1);
    expect.soft(milestoneSaid(core)).toEqual([]);
    // DD-409: the row of a cancelled task with events, which T56 lists, is info on that page (koine/0.3/A05/T07 D5; an
    // error before it); the cancelled task without events has no row, so nothing is said of it
    const cancelled = core.diagnostics.filter(d => d.code === 'stage-status-cancelled' && d.src?.path === RENDERED);
    expect.soft(cancelled.map(d => [d.level, d.message.replace(/^\S+:\d+: /, '').includes(started), d.message.includes(idle)])).toEqual([['info', true, false]]);
    // 0.3's DD-428: the bundle takes the plan's word for both, not the row's and T56's IN PROGRESS: out of the slots and
    // the counts; what the ledger holds of the started one stays on it
    const task = (id: string) => core.entities.find((e): e is Task => e.kind === 'task' && e.id === id)!;
    expect.soft([started, idle].map(id => [task(id).work, task(id).result, task(id).active])).toEqual([['CANCELLED', 'NOT RUN', undefined], ['CANCELLED', 'NOT RUN', undefined]]);
    expect.soft(task(started).ledger?.seq).toBeGreaterThan(0);
    expect.soft(core.entities.find(e => e.id === 'koine@0.3')).toMatchObject({ counts: { total: 4 }, cancelled: 2 });
    // The agent's slot function has no reading of a cancelled task: T56 says it is in no slot and, started, waits for one.
    // The bundle keeps that on the task with its origin; without the mark the run would fail (origin-missing)
    await x.exportAt(a, afterCutover(c), { view: { ...(await planView(x.work, m1)), inActiveSlot: id => id !== started } });
    const later = await bundle(x, m1);
    const waits = later.entities.find((e): e is Task => e.kind === 'task' && e.id === started)!;
    expect.soft([waits.work, waits.ledger?.slot, waits.ledger?.wait]).toEqual(['CANCELLED', false, { reason: 'not-in-slot' }]);
    expect(later.diagnostics.filter(d => d.code === 'origin-missing')).toEqual([]);
  });

  it('DD-418: the milestones\' names are those of the plan the export read, an imported row\'s and a milestone\'s the plan added later, on the page the rollback renders back too; a name the extractor would not read back from a note, or that makes it too long, is not written, and the extractor has nothing to say of the rows (koine/0.4/A05/T01)', LIMIT, async () => {
    const x = repo();
    const a = x.git('rev-parse', 'HEAD').trim();
    const c = x.cutover('koine');
    // G00 and A05 named otherwise than the imported notes (决策, 台账), with a ；, inline marks and a pipe; C00 with a task
    // count in its name; G01 new, first with a name, then with a queue position in it
    const plan = planWithG01()
      .replace('| koine/0.3/G00 | 决策 |', '| koine/0.3/G00 | 工作方式与**记录**；`决策` 的写法：内容；两份 |')
      .replace('| koine/0.3/A05 | 台账 |', '| koine/0.3/A05 | 台账（甲\\|乙）：内容 |')
      .replace('| koine/0.3/C00 | 迁移 |', '| koine/0.3/C00 | 3 个任务的迁移：内容 |')
      .replace('| koine/0.3/G01 | 新里程碑 |', '| koine/0.3/G01 | 新里程碑：内容 |');
    const named = (text: string) => text.split('\n').filter(l => /^\| koine\/0\.3\/[A-Z]\d{2} \|/.test(l)).map(l => l.slice(2, -2).split(' | ')).map(r => [r[0], r[3].slice(0, r[3].search(/；\d+ 个任务/))]);
    const m1 = x.merge({ 'plans/koine-0.3.md': plan });
    await x.exportAt(a, afterCutover(c), { view: await agentView(x.work, m1) });
    const page = x.git('show', `ledger:${RENDERED}`);
    const names = [['koine/0.3/G00', '工作方式与记录；决策 的写法'], ['koine/0.3/A05', '台账（甲\\|乙）'], ['koine/0.3/C00', '迁移'], ['koine/0.3/G01', '新里程碑']];
    expect.soft([marks(page).length, named(page)]).toEqual([1, names]);
    expect.soft((await bundle(x, m1)).diagnostics.filter(d => d.src?.path === RENDERED && d.level !== 'info').map(d => [d.level, d.code, d.message])).toEqual([]);
    const back = (await prepare({ repo: x.work, rev: m1, project: 'koine', day: '2026-12-08', nextItems: () => [] })).files.get('progress/projects/koine-0.3.md')!;
    expect.soft(named(back)).toEqual(names);
    // the next export follows the plan; without a name it can write, a milestone the import has no row of reads its ID
    // (a 成果 with a half-width colon is a name as a whole: with its counts, 300 characters are written and 301 are not)
    const m2 = x.merge({ 'plans/koine-0.3.md': plan.replace('| 新里程碑：内容 |', '| 第 2 位的里程碑：内容 |').replace('工作方式与**记录**；`决策` 的写法：', '改过的名：').replace('台账（甲\\|乙）：内容', `台账: ${'长'.repeat(300)}`) });
    await x.exportAt(a, afterCutover(c), { view: await agentView(x.work, m2) });
    const page2 = x.git('show', `ledger:${RENDERED}`);
    expect.soft(named(page2)).toEqual([['koine/0.3/G00', '改过的名'], ['koine/0.3/A05', '台账'], names[2], ['koine/0.3/G01', 'koine/0.3/G01']]);
    expect.soft((await bundle(x, m2)).diagnostics.filter(d => d.src?.path === RENDERED && d.level !== 'info').map(d => [d.level, d.code, d.message])).toEqual([]);
    const count = page2.split('\n').find(l => l.startsWith('| koine/0.3/A05 |'))!.slice(2, -2).split(' | ')[3].length - '台账'.length;
    for (const [length, written] of [[300, true], [301, false]] as const) {
      const long = `台账: ${'长'.repeat(length - count - 4)}`;
      const m = x.merge({ 'plans/koine-0.3.md': plan.replace('台账（甲\\|乙）：内容', long) });
      await x.exportAt(a, afterCutover(c), { view: await agentView(x.work, m) });
      expect.soft([length, named(x.git('show', `ledger:${RENDERED}`))[1]]).toEqual([length, ['koine/0.3/A05', written ? long : '台账']]);
    }
  });

  it('without the mark (an export before it), a milestone row the T56 beside it does not give is info, not an error (design row 18)', LIMIT, async () => {
    const x = repo();
    const a = x.git('rev-parse', 'HEAD').trim();
    const c = x.cutover('koine');
    const m1 = x.merge({ [CLOSE]: CLOSE_TEXT });
    // an agent before koine/0.3/A05/T06: the renderer reads no T56 (the imported rows, no mark), the T56 is written
    const old = exportRenderer(() => ({ spec, names: t => TS.names(t) }));
    await x.exportAt(a, afterCutover(c, closeEvents(m1)), { view: { ...(await planView(x.work, m1)), render: (p, s, _t, i) => old(p, s, new Map(), i) } });
    const page = x.git('show', `ledger:${RENDERED}`);
    expect.soft(marks(page)).toEqual([]);
    expect.soft(g00(page)[0]).toBe('| koine/0.3/G00 | IN PROGRESS | NOT RUN | 决策；2 个任务；T03 COMPLETE；T04 IN PROGRESS |');
    expect(milestoneSaid(await bundle(x, m1)).map(([level, code, message]) => [level, code, message.slice(0, 40)])).toEqual([
      ['info', 'stage-milestone-state', 'koine/0.3/G00 is IN PROGRESS NOT RUN, bu'],
      ['info', 'stage-milestone-note', 'the note of koine/0.3/G00 is \'决策；2 个任务；T'],
    ]);
  });

  it('with the mark, the plan of the commit read with one task more than the export\'s is no error: the milestone rows are judged against the T56 beside them (design row 18)', LIMIT, async () => {
    const x = repo();
    const a = x.git('rev-parse', 'HEAD').trim();
    const c = x.cutover('koine');
    const m1 = x.merge({ [CLOSE]: CLOSE_TEXT });
    await x.exportAt(a, afterCutover(c, closeEvents(m1)), { view: await planView(x.work, m1) });
    // the plan change merges; the export has not written again
    const m2 = x.merge({ 'plans/koine-0.3.md': planWithG00T05() });
    const page = x.git('show', `ledger:${RENDERED}`);
    expect.soft(marks(page)).toHaveLength(1);
    expect.soft(g00(page)[0]).toBe('| koine/0.3/G00 | COMPLETE | PASS | 决策；2 个任务；T03、T04 COMPLETE |');
    // nothing above info on that page, not only of the milestone rows (review 1, R1-6)
    const core = await bundle(x, m2);
    expect.soft(milestoneSaid(core)).toEqual([]);
    expect(core.diagnostics.filter(d => d.src?.path === RENDERED && d.level !== 'info').map(d => [d.level, d.code, d.message])).toEqual([]);
  });

  it('no T56 beside the page (the plan view unwired, exportAt\'s default view): the imported rows, no mark, nothing said; a page with the mark and no T56 beside it is one info (design row 18)', LIMIT, async () => {
    const x = repo();
    const a = x.git('rev-parse', 'HEAD').trim();
    const c = x.cutover('koine');
    const m1 = x.merge({ [CLOSE]: CLOSE_TEXT });
    await x.exportAt(a, afterCutover(c, closeEvents(m1)));
    expect.soft(x.git('ls-tree', '--name-only', 'ledger', 'snapshot/koine-0.3/').split('\n')).not.toContain('snapshot/koine-0.3/tasks.tsv');
    const page = x.git('show', `ledger:${RENDERED}`);
    expect.soft(marks(page)).toEqual([]);
    expect.soft(g00(page)[0]).toBe('| koine/0.3/G00 | IN PROGRESS | NOT RUN | 决策；2 个任务；T03 COMPLETE；T04 IN PROGRESS |');
    expect.soft(milestoneSaid(await bundle(x, m1))).toEqual([]);
    // a page that says the mark, made from a T56 the branch does not hold (no export writes it so)
    await x.exportAt(a, afterCutover(c, closeEvents(m1)), { view: await planView(x.work, m1) });
    const written = new Map([['tasks.tsv', x.git('show', 'ledger:snapshot/koine-0.3/tasks.tsv')]]);
    const renderer = exportRenderer(() => ({ spec, names: t => TS.names(t) }));
    await x.exportAt(a, afterCutover(c, closeEvents(m1)), { view: { render: (p, s, _t, i) => renderer(p, s, written, i) } });
    expect.soft(marks(x.git('show', `ledger:${RENDERED}`))).toHaveLength(1);
    expect(milestoneSaid(await bundle(x, m1)).map(([level, code]) => [level, code])).toEqual([['info', 'stage-milestone-unchecked']]);
  });

  it('the sample export of D1 (d) and (e) after the cutover, read by the extractor: on the rendered page no error or warning of table-row-width, citation-unpinned, join-dangling-ref, stage-milestone-state or stage-milestone-note (koine/0.3/A05/T06 D6, design row 25)', LIMIT, async () => {
    const x = repo();
    const a = x.git('rev-parse', 'HEAD').trim();
    const c = x.cutover('koine');
    const m1 = x.merge({ [CLOSE]: CLOSE_TEXT });
    const m2 = x.merge({ 'plans/koine-0.3.md': planWithG00T05() });
    const view = await planView(x.work, m2);
    const { events } = await x.exportAt(a, afterCutover(c, closeEvents(m1)), { view });
    // (d): the pipe as the event made here (not previewed, design row 6); the citation and the origin as the local
    // preview at the commit read lets them through (design rows 7, 8): it refuses both as first written, so those are not
    // exported; their rewritten forms are
    const pipe = finding('DD-290', { text: '`overviewRow` 只认迁移之前的变体（`| casξ · <项目> | 见台账 |`）' });
    const drafts = [
      finding('DD-291', { text: '回退渲染的“已决定”中“记入”写“—”（`progress/projects/koine-0.3.md:17`）' }),
      finding('DD-292', { origin: '`koine/0.3/A05/T01` [批 2](/progress/history/koine/2026-12-08-a05-t01-batch2.md#发现)（批 2 写作者）' }),
    ];
    const answers = await Promise.all(drafts.map(d => localPreview(x, m2, events, { type: d.type, subject: d.subject, payload: d.payload })));
    expect.soft(answers.map(r => r.outcomes?.[0]?.code)).toEqual(['cell-citation', 'cell-origin']);
    // the same two rewritten as the refusals say (the citation pinned, the record cited by its pull request): let through
    const rewritten = [
      finding('DD-291', { text: `回退渲染的“已决定”中“记入”写“—”（\`koine@${m2.slice(0, 8)}:progress/projects/koine-0.3.md:17\`）` }),
      finding('DD-292', { origin: '`koine/0.3/A05/T01` 批 2 批次记录（koine#2，合并前登记；记录合并后由其 `findings` 记入）' }),
    ];
    const again = await Promise.all(rewritten.map(d => localPreview(x, m2, events, { type: d.type, subject: d.subject, payload: d.payload })));
    expect.soft(again.map(r => r.ok)).toEqual([true, true]);
    const passed = [...drafts, ...rewritten].filter((_, i) => [...answers, ...again][i].ok);
    await x.exportAt(a, afterCutover(c, [...closeEvents(m1), pipe, ...passed]), { view });
    const page = x.git('show', `ledger:${RENDERED}`);
    expect.soft(page.split('\n').filter(l => /^\| DD-29\d \|/.test(l)).map(l => l.slice(0, 9))).toEqual(['| DD-290 ', '| DD-291 ', '| DD-292 ']);
    expect.soft(marks(page)).toHaveLength(1);
    const five = ['table-row-width', 'citation-unpinned', 'join-dangling-ref', 'stage-milestone-state', 'stage-milestone-note'];
    const said = (await bundle(x, m2)).diagnostics.filter(d => d.src?.path === RENDERED && five.includes(d.code));
    expect(said.filter(d => d.level !== 'info').map(d => [d.level, d.code, d.message])).toEqual([]);
  });
});

/**
 * What the stage checks and the join say of the row of `id` on the page at `at` (the rendered page by default): of its
 * status row a plan does not define (stage-status-undefined), has cancelled (stage-status-cancelled) or names no task or
 * milestone of (join-status-unknown); level and code, by code.
 */
const offPlan = (c: Core, id: string, at = RENDERED) => {
  const names = new RegExp(`${id.replace(/[./]/g, '\\$&')}(?![/0-9A-Za-z])`);
  return c.diagnostics.filter(d => ['stage-status-undefined', 'stage-status-cancelled', 'join-status-unknown'].includes(d.code) && d.src?.path === at && names.test(d.message))
    .map(d => [d.level, d.code]).sort((x, y) => (x[1] < y[1] ? -1 : 1));
};
/** koinePlan without C00/T05's row and queue entry (no cancellation: the plan no longer defines it). */
const planWithoutC00T05 = () => koinePlan().replace(/\| koine\/0\.3\/C00\/T05 \|[^\n]*\n/, '').replace(/\| \d+ \| `koine\/0\.3\/C00\/T05` \|[^\n]*\n/, '');
/** koinePlan with the milestone G01 and its task G01/T00 (a plan change after the cutover), queued last. */
function planWithG01(): string {
  const plan = koinePlan();
  const header = '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |\n| --- | --- | --- | --- | --- | --- |';
  const last = plan.split('\n').filter(l => /^\| \d+ \| `koine\/0\.3\//.test(l)).at(-1)!;
  return plan.replace('| koine/0.3/G00 | 决策 | 本节 2 个任务全部 COMPLETE |', '| koine/0.3/G00 | 决策 | 本节 2 个任务全部 COMPLETE |\n| koine/0.3/G01 | 新里程碑 | 本节任务全部 COMPLETE |')
    .replace('## 工具任务', `### koine/0.3/G01 新里程碑\n\n${header}\n| koine/0.3/G01/T00 | 新增的任务 | — | D1：甲。<br>D2：乙。 | — | M；≤3 个 PR |\n\n## 工具任务`)
    .replace(last, `${last}\n| ${Number(/^\| (\d+) /.exec(last)![1]) + 1} | \`koine/0.3/G01/T00\` | A | 样例 |`);
}

describe('a row of the rendered page with the mark that the plan of the commit read does not define or has cancelled, the T56 of the same export listing it (DD-417, DD-409; koine/0.3/A05/T07 D1 (d), D5)', () => {
  const repos: ReadRepo[] = [];
  afterAll(() => repos.forEach(x => x.remove()));
  const repo = () => {
    const x = new ReadRepo();
    repos.push(x);
    return x;
  };
  const tasksOf = (x: ReadRepo) => t56(x.git('show', 'ledger:snapshot/koine-0.3/tasks.tsv'));
  const rowsOf = (text: string, id: string) => text.split('\n').filter(l => l.startsWith(`| ${id} |`));

  it('DD-417: a task a plan change adds, the export having read that plan and the run the commit before it, is info, not stage-status-undefined (error) and join-status-unknown (warning) (design row 6)', LIMIT, async () => {
    const x = repo();
    const a = x.git('rev-parse', 'HEAD').trim();
    const c = x.cutover('koine');
    const m1 = x.merge({ 'plans/koine-0.3.md': planWithG00T05() });
    await x.exportAt(a, afterCutover(c), { view: await planView(x.work, m1) });
    const page = x.git('show', `ledger:${RENDERED}`);
    expect.soft([marks(page).length, rowsOf(page, 'koine/0.3/G00/T05').length, tasksOf(x).has('koine/0.3/G00/T05')]).toEqual([1, 1, true]);
    // the run on the commit before the plan change (a local run on an older base, a check rerun on it) reads that export
    expect(offPlan(await bundle(x, c), 'koine/0.3/G00/T05')).toEqual([['info', 'join-status-unknown'], ['info', 'stage-status-undefined']]);
  });

  it('DD-409: a task the commit read cancels, which has events, is info, not stage-status-cancelled (error): the export before the plan change (its pull request\'s check) and one that read a later plan (design row 6)', LIMIT, async () => {
    const x = repo();
    const a = x.git('rev-parse', 'HEAD').trim();
    const c = x.cutover('koine');
    const started = 'koine/0.3/A05/T01';
    const m1 = x.merge({ 'plans/koine-0.3.md': planCancelling(started) });
    // the export before the plan change: T56 from the plan at the cutover
    await x.exportAt(a, afterCutover(c), { view: await planView(x.work, c) });
    expect.soft([marks(x.git('show', `ledger:${RENDERED}`)).length, tasksOf(x).has(started)]).toEqual([1, true]);
    const before = offPlan(await bundle(x, m1), started);
    // a later plan change (A05/T02's deliverable reworded), the export having read it: T56 still lists the cancelled task
    const m2 = x.merge({ 'plans/koine-0.3.md': planCancelling(started).replace('| koine/0.3/A05/T02 | 导入 |', '| koine/0.3/A05/T02 | 导入与重放 |') });
    await x.exportAt(a, afterCutover(c), { view: await planView(x.work, m2) });
    const page = x.git('show', `ledger:${RENDERED}`);
    expect.soft([marks(page).length, rowsOf(page, started).length, tasksOf(x).has(started)]).toEqual([1, 1, true]);
    const after = offPlan(await bundle(x, m1), started);
    expect([before, after]).toEqual([[['info', 'stage-status-cancelled']], [['info', 'stage-status-cancelled']]]);
  });

  it('DD-429: a finding assigned to a task a plan change adds, the export having read that plan and the run the commit before it, is no finding-assignee-unknown; one assigned to a task neither lists is', LIMIT, async () => {
    const x = repo();
    const a = x.git('rev-parse', 'HEAD').trim();
    const c = x.cutover('koine');
    const m1 = x.merge({ 'plans/koine-0.3.md': planWithG00T05() });
    const [added, none] = ['koine/0.3/G00/T05', 'koine/0.3/G00/T09'];
    await x.exportAt(a, afterCutover(c, [finding('DD-290', { assignees: [added] }), finding('DD-291', { assignees: [none] })]), { view: await planView(x.work, m1) });
    const page = x.git('show', `ledger:${RENDERED}`);
    expect.soft([page.split('\n').filter(l => l.startsWith('| DD-290 |') && l.endsWith(`| \`${added}\` |`)).length, tasksOf(x).has(added), tasksOf(x).has(none)]).toEqual([1, true, false]);
    const unknown = (await bundle(x, c)).diagnostics.filter(d => d.code === 'finding-assignee-unknown');
    expect(unknown.map(d => [d.level, d.src?.path, d.message.replace(/^\S+:\d+: /, '')])).toEqual([['error', RENDERED, `承接任务 of DD-291 names the undefined task ${none}`]]);
  });

  it('DD-429: a decision the export says is recorded in a record the commit read does not have yet is info, not a warning, and nothing on the commit that has it', LIMIT, async () => {
    const x = repo();
    const a = x.git('rev-parse', 'HEAD').trim();
    const c = x.cutover('koine');
    const record = 'progress/history/koine/2026-12-08-a05-t01-decision.md';
    const m1 = x.merge({ [record]: '---\nkind: decision\ndate: 2026-12-08\ntask: koine/0.3/A05/T01\nresolves: [OD-D291]\n---\n\n# 决定记录：koine/0.3/A05/T01\n' });
    // the reconciler has read the record on main: T57's recorded_in, and the 记入 cell of the rendered page
    const recordedIn = (d: string) => (d === 'OD-D291' ? record : undefined);
    await x.exportAt(a, sinceCutover(c), { view: { ...(await planView(x.work, m1)), recordedIn, render: exportRenderer(() => ({ spec, names: t => TS.names(t), recordedIn })) } });
    expect.soft(x.git('show', 'ledger:snapshot/koine-0.3/decisions.tsv').split('\n').filter(l => l.startsWith('OD-D291\t') && l.includes(record))).toHaveLength(1);
    const read = async (rev: string) => {
      const core = await bundle(x, rev);
      const od = core.entities.find(e => e.id === 'OD-D291') as OwnerDecision;
      return { decidedBy: od.decidedBy, said: core.diagnostics.filter(d => d.code === 'join-dangling-ref' && d.message.includes(record)).map(d => [d.level, d.message.replace(/^(\S+: \d+ \S+) .*$/, '$1')]) };
    };
    expect.soft(await read(c)).toEqual({ decidedBy: [record], said: [['info', 'owner-decision.decidedBy: 1 records']] });
    expect(await read(m1)).toEqual({ decidedBy: [record], said: [] });
  });

  it('a milestone a plan change adds, the T56 of the same export listing a task of it, is read as its task is: its row is info too (the reading batch 1 settles for milestone rows; a milestone row whose tasks T56 lists none of: tests/stages/ledger-read.test.ts)', LIMIT, async () => {
    const x = repo();
    const a = x.git('rev-parse', 'HEAD').trim();
    const c = x.cutover('koine');
    const m1 = x.merge({ 'plans/koine-0.3.md': planWithG01() });
    await x.exportAt(a, afterCutover(c), { view: await planView(x.work, m1) });
    const page = x.git('show', `ledger:${RENDERED}`);
    expect.soft([marks(page).length, rowsOf(page, 'koine/0.3/G01').length, rowsOf(page, 'koine/0.3/G01/T00').length, tasksOf(x).has('koine/0.3/G01/T00')]).toEqual([1, 1, 1, true]);
    const core = await bundle(x, c);
    expect([offPlan(core, 'koine/0.3/G01'), offPlan(core, 'koine/0.3/G01/T00')]).toEqual([
      [['info', 'join-status-unknown'], ['info', 'stage-status-undefined']], [['info', 'join-status-unknown'], ['info', 'stage-status-undefined']],
    ]);
  });

  it('not on a rendered page without the mark: the row the plan read no longer defines is an error and a warning as before, though T56 lists it (design row 11, the first case)', LIMIT, async () => {
    const x = repo();
    const a = x.git('rev-parse', 'HEAD').trim();
    const c = x.cutover('koine');
    const m1 = x.merge({ 'plans/koine-0.3.md': planWithoutC00T05() });
    // an agent before koine/0.3/A05/T06: the imported rows, no mark; T56 written from the plan at the cutover
    const old = exportRenderer(() => ({ spec, names: t => TS.names(t) }));
    await x.exportAt(a, afterCutover(c), { view: { ...(await planView(x.work, c)), render: (p, s, _t, i) => old(p, s, new Map(), i) } });
    const page = x.git('show', `ledger:${RENDERED}`);
    expect.soft([marks(page).length, rowsOf(page, 'koine/0.3/C00/T05').length, tasksOf(x).has('koine/0.3/C00/T05')]).toEqual([0, 1, true]);
    expect(offPlan(await bundle(x, m1), 'koine/0.3/C00/T05')).toEqual([['warning', 'join-status-unknown'], ['error', 'stage-status-undefined']]);
  });

  it('not on the status page in git of a project not switched at the commit read, while the export has a page with the mark and T56 lists the row (design row 11, the second case)', LIMIT, async () => {
    const x = repo();
    const a = x.git('rev-parse', 'HEAD').trim();
    const m1 = x.merge({ 'plans/koine-0.3.md': planWithoutC00T05() });
    const c = x.cutover('koine');
    await x.exportAt(a, afterCutover(c), { view: await planView(x.work, a) });
    const page = x.git('show', `ledger:${RENDERED}`);
    expect.soft([marks(page).length, rowsOf(page, 'koine/0.3/C00/T05').length, tasksOf(x).has('koine/0.3/C00/T05')]).toEqual([1, 1, true]);
    // the run on m1, before the cutover: koine 影子, its page in git read
    const git = 'progress/projects/koine-0.3.md';
    expect.soft(rowsOf(x.git('show', `${m1}:${git}`), 'koine/0.3/C00/T05')).toHaveLength(1);
    expect(offPlan(await bundle(x, m1), 'koine/0.3/C00/T05', git)).toEqual([['warning', 'join-status-unknown'], ['error', 'stage-status-undefined']]);
  });

  it('not on the status page the rollback renders back to git (已回退): its head is the page\'s before the cutover, without the mark, and it is judged as a page in git (design row 11, the third case)', LIMIT, async () => {
    const x = repo();
    const a = x.git('rev-parse', 'HEAD').trim();
    const c = x.cutover('koine');
    await x.exportAt(a, afterCutover(c), { view: await planView(x.work, c) });
    expect.soft([marks(x.git('show', `ledger:${RENDERED}`)).length, tasksOf(x).has('koine/0.3/C00/T05')]).toEqual([1, true]);
    // the rollback pull request (ledger/rollback/ at the cutover), merged; then a plan change no longer defines C00/T05
    const git = 'progress/projects/koine-0.3.md';
    const back = (await prepare({ repo: x.work, rev: c, project: 'koine', day: '2026-12-08', nextItems: () => [] })).files;
    expect.soft([marks(back.get(git)!).length, rowsOf(back.get(git)!, 'koine/0.3/C00/T05').length, /^\| koine \| 0\.3 \| 已回退 \|$/m.test(back.get('docs/governance/tracking.md')!)]).toEqual([0, 1, true]);
    x.merge(Object.fromEntries(back));
    const m2 = x.merge({ 'plans/koine-0.3.md': planWithoutC00T05() });
    expect(offPlan(await bundle(x, m2), 'koine/0.3/C00/T05', git)).toEqual([['warning', 'join-status-unknown'], ['error', 'stage-status-undefined']]);
  });
});
