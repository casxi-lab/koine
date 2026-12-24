// Join rules for the registers and counts (package "registers" of the review): start and close
// marks on task events (data-registers-3, data-timeline-1), owner decisions decided only by what
// names them (data-registers-1) and filled from their last open row (data-registers-6), deleted
// findings that waited for the owner (data-registers-4), cancelled tasks and the phase history of
// frozen versions (data-registers-10, data-timeline-2/3), and project state from the versions
// (data-registers-11). Every entity here is invented.

import { describe, expect, it } from 'vitest';
import type {
  Adr, ChangeEvent, Doc, Entity, HistoryRecord, OwnerDecision, Project, PullRequest, SourceRef, Task, Version,
} from '../../shared/model.ts';
import { frozenPhaseHistory, join, markTaskEvents, projectStateOf, type JoinInput } from '../../extractor/join.ts';
import type { ParsedRecord } from '../../extractor/lib/records.ts';
import { OriginMarks } from '../../extractor/lib/origins.ts';
import { OldReading } from '../../extractor/old-reading/index.ts';
import { fillFromRow, judgeDecider, recordStatesDecider, type DeciderEvidence } from '../../extractor/old-reading/join.ts';
import type { FindingX, OwnerDecisionX, StatusInfo } from '../../extractor/sources/status.ts';
import type { RegisterTimes } from '../../extractor/timeline.ts';
import { originReader } from '../../shared/origins.ts';
import type { LedgerView } from '../../extractor/lib/ledger-view.ts';
import { joinInput } from '../lib/join-input.ts';

const SHA = '0123456789abcdef0123456789abcdef01234567';
const at = (path: string, line?: number): SourceRef => ({ repo: 'casxi-build', path, sha: SHA, ...(line ? { line } : {}) });
const c = (n: number) => String(n).padStart(40, '0');
const PAGE = 'progress/projects/krepi-0.1.md';

function ev(kind: ChangeEvent['kind'], entity: string, n: number, to: string, extra: Partial<ChangeEvent> = {}): ChangeEvent {
  const t = `2026-11-${String(n).padStart(2, '0')}T10:00:00-08:00`;
  return { id: `${c(n).slice(0, 10)}:${kind}:${entity}`, t, day: t.slice(0, 10), commit: c(n), kind, entity, title: entity, to, ...extra };
}
const rec = (task: string, kind: HistoryRecord['recordKind'], n: number) => ({
  task, tasks: [task], recordKind: kind, addedCommit: c(n), addedAt: `2026-11-${String(n).padStart(2, '0')}T10:00:00-08:00`,
});
const marked = (events: ChangeEvent[]) => events.filter(e => e.marks).map(e => `${e.day} ${e.subject ?? e.entity} ${e.marks!.join(',')}`);

describe('markTaskEvents', () => {
  it('starts at the first IN PROGRESS or COMPLETE; an owner pause of a task that never started is not a start', () => {
    const A = 'kyto/0.1/E00/T00', B = 'krepi/0.1/F04/T08', D = 'krepi/0.1/F00/T02';
    const events = [
      ev('task-added', A, 3, 'PLANNED / NOT RUN'), ev('task-status', A, 11, 'BLOCKED / NOT RUN'), ev('task-status', A, 12, 'PLANNED / NOT RUN'),
      ev('task-added', B, 3, 'PLANNED / NOT RUN'), ev('task-status', B, 9, 'IN PROGRESS / NOT RUN'), ev('task-status', B, 10, 'BLOCKED / NOT RUN'),
      ev('task-status', B, 11, 'IN PROGRESS / NOT RUN'), ev('task-status', B, 12, 'COMPLETE / PASS'),
      ev('task-added', D, 3, 'PLANNED / NOT RUN'), ev('task-status', D, 5, 'COMPLETE / PASS'),     // PLANNED → COMPLETE in one PR
    ];
    markTaskEvents(events, []);
    expect(marked(events)).toEqual([
      `2026-11-09 ${B} task-started`, `2026-11-12 ${B} task-closed`, `2026-11-05 ${D} task-started,task-closed`,
    ]);
  });

  it('counts a pause to BLOCKED as the start when the start record came first', () => {
    const T = 'krepi/0.1/F01/T00';
    const events = [ev('task-added', T, 3, 'PLANNED / NOT RUN'), ev('task-status', T, 6, 'BLOCKED / NOT RUN'), ev('task-status', T, 8, 'IN PROGRESS / NOT RUN')];
    markTaskEvents(events, [rec(T, 'start', 5)]);
    expect(marked(events)).toEqual([`2026-11-06 ${T} task-started`]);
  });

  it('counts rows first listed IN PROGRESS or COMPLETE together with a record of the task (同日补登), not history imports', () => {
    const S = 'kalyx/0.1/F00/T03', P = 'kalyx/0.1/F00/T02', I = 'cas/M00/T00', R = 'cas/0.5/F00/T00';
    const events = [
      ev('task-added', S, 7, 'IN PROGRESS / NOT RUN'), ev('task-status', S, 8, 'COMPLETE / PASS'),
      ev('task-added', P, 6, 'COMPLETE / PASS'),
      ev('task-added', I, 1, 'COMPLETE / PASS', { entity: 'cas', subject: I }),      // archived namespace, legacy evidence record
      ev('task-added', R, 2, 'IN PROGRESS / PASS'), ev('task-status', R, 4, 'COMPLETE / PASS'),
    ];
    markTaskEvents(events, [rec(S, 'start', 7), rec(P, 'directive', 6), rec(I, 'evidence', 1)]);
    expect(marked(events)).toEqual([
      `2026-11-07 ${S} task-started`, `2026-11-08 ${S} task-closed`, `2026-11-06 ${P} task-started,task-closed`,
      `2026-11-04 ${R} task-closed`,
    ]);
  });

  it('marks once per task, also when a row is removed and listed again', () => {
    const T = 'krepi/0.1/F00/T01';
    const events = [
      ev('task-added', T, 1, 'PLANNED / NOT RUN'), ev('task-status', T, 2, 'IN PROGRESS / NOT RUN'), ev('task-removed', T, 3, ''),
      ev('task-added', T, 4, 'IN PROGRESS / NOT RUN'), ev('task-status', T, 5, 'COMPLETE / PASS'), ev('task-status', T, 6, 'IN PROGRESS / NOT RUN'),
      ev('task-status', T, 7, 'COMPLETE / PASS'),
    ];
    markTaskEvents(events, []);
    expect(marked(events)).toEqual([`2026-11-02 ${T} task-started`, `2026-11-05 ${T} task-closed`]);
  });
});

describe('owner decisions, versions and projects', () => {
  const row: NonNullable<RegisterTimes['lastRow']> = {
    question: '0.2 的线程运行时继续建在 newlib 上，还是直接做静态 glibc', concerns: '`krepi/0.1/F01/T02`、`krepi/0.1/F05/T00`',
    recommendation: '`krepi/0.1/F05/T00` 按 newlib 搬运', title: '0.2 的线程运行时继续建在 newlib 上，还是直接做静态 glibc',
    commit: c(8), page: PAGE, line: 150,
  };
  const od = (over: Partial<OwnerDecision>): OwnerDecision => ({
    id: 'OD-K04', kind: 'owner-decision', title: 'OD-K04', project: 'krepi', number: 'OD-K04', question: '', concerns: '', tasks: [],
    state: 'decided', present: false, stateSource: 'prose', src: at(PAGE, 54), ...over,
  });

  it('fills a decided OD from its last open row; an open row at HEAD is left alone', () => {
    const o = od({});
    expect(fillFromRow(o, row, 'casxi-build')).toBe(true);
    expect(o).toMatchObject({
      title: row.title, question: row.question, concerns: row.concerns, tasks: ['krepi/0.1/F01/T02', 'krepi/0.1/F05/T00'],
      recommendation: row.recommendation, fromRow: { repo: 'casxi-build', path: PAGE, sha: c(8), line: 150 },
    });
    // A prose title in parentheses stays the title; the question becomes the full one.
    const titled = od({ title: 'CI runner 与分支保护', question: 'CI runner 与分支保护', tasks: ['krepi/0.1/F05/T00'] });
    fillFromRow(titled, row, 'casxi-build');
    expect(titled).toMatchObject({ title: 'CI runner 与分支保护', question: row.question, tasks: ['krepi/0.1/F05/T00', 'krepi/0.1/F01/T02'] });
    const open = od({ state: 'open', present: true, stateSource: 'table', question: 'Q' });
    expect(fillFromRow(open, row, 'casxi-build')).toBe(false);
    expect(open.question).toBe('Q');
  });

  it('derives the phase history of a frozen version from its daily counts', () => {
    const p = (day: string, total: number, complete: number, inProgress = 0) => ({ day, total, complete, inProgress, blocked: 0 });
    expect(frozenPhaseHistory([p('2026-10-14', 25, 23, 2), p('2026-10-15', 30, 25, 5), p('2026-11-04', 94, 81, 12), p('2026-11-05', 94, 81, 12), p('2026-11-06', 81, 81)], '2026-11-05', true))
      .toEqual([{ day: '2026-10-14', phase: 'active' }, { day: '2026-11-05', phase: 'frozen' }]);
    expect(frozenPhaseHistory([p('2026-11-08', 3, 0), p('2026-11-09', 3, 0), p('2026-11-10', 3, 0)], '2026-11-10', true))
      .toEqual([{ day: '2026-11-08', phase: 'planned' }, { day: '2026-11-10', phase: 'frozen' }]);
    expect(frozenPhaseHistory([], '2026-11-10', true)).toEqual([]);
  });

  it('reads the ADR a record says decided an OD, clause by clause', () => {
    // progress/history/krepi/2026-11-05-f01-decisions.md (casxi-build 6ee2e93), lines 5, 20 and 35.
    const text = [
      '- ADR：`krepi/0.1/F01/T00` 为 [ADR-0020](../../../docs/decisions/0020-krepi-threat-model-integrity.md)，`krepi/0.1/F01/T01` 为 [ADR-0021](../../../docs/decisions/0021-krepi-object-abi-vm-execution.md)；OD-K12–OD-K14 都从状态页的“待负责人决定”删去；三项任务各剩 1 个 krepi PR。',
      '- OD-K12 已由 ADR-0020 作出结论，从状态页删去；以本任务为依赖的 5 个契约任务仍等本任务 COMPLETE（TS-06）。',
      '- OD-K13 已由 [该 ADR](../../../docs/decisions/0021-krepi-object-abi-vm-execution.md) 作出结论，从状态页删去。',
    ].join('\n');
    expect(recordStatesDecider(text, 'OD-K12')).toEqual(['ADR-0020']);
    expect(recordStatesDecider(text, 'OD-K13')).toEqual(['ADR-0021']);
    expect(recordStatesDecider(text, 'OD-K14')).toEqual([]);
    // Not a decision: still waiting, or the ADR only in an aside.
    expect(recordStatesDecider('OD-K05 与 ADR-0030 无关，仍待负责人决定。', 'OD-K05')).toEqual([]);
    expect(recordStatesDecider('OD-K04 已作出结论（见 ADR-0021 的读法）。', 'OD-K04')).toEqual([]);
    expect(recordStatesDecider('OD-K40 由 ADR-0050 作出结论。', 'OD-K4')).toEqual([]);
  });

  it('keeps a decider only with evidence that names the pair, and says how sure', () => {
    const ev = (via: DeciderEvidence['via'] extends Set<infer V> ? V[] : never, more: Partial<DeciderEvidence> = {}): DeciderEvidence => ({ via: new Set(via), ...more });
    expect(judgeDecider('ADR-0022', ev(['adr-text']))).toBe('high');
    expect(judgeDecider('ADR-0042', ev(['front-matter']))).toBe('high');
    expect(judgeDecider('ADR-0020', ev(['register', 'record', 'same-pr']))).toBe('high');      // OD-K12
    expect(judgeDecider('ADR-0036', ev(['register', 'adr-mentions']))).toBe('high');           // OD-M01
    expect(judgeDecider('ADR-0020', ev(['register']))).toBe('medium');
    expect(judgeDecider('ADR-0020', ev(['record']))).toBe('medium');
    expect(judgeDecider('ADR-0050', ev(['register'], { table: true }))).toBe('high');          // a 已决定 row
    // Listed among several ADRs for several ODs: only with the ADR's own mention or a record.
    expect(judgeDecider('ADR-0020', ev(['register'], { listed: true }))).toBeUndefined();
    expect(judgeDecider('ADR-0021', ev(['register', 'adr-mentions'], { listed: true }))).toBe('medium');
    expect(judgeDecider('ADR-0020', ev(['register', 'record'], { listed: true }))).toBe('medium');
    // An ADR of the removing PR that names the OD: only when nothing else names an ADR.
    expect(judgeDecider('ADR-0021', ev(['adr-mentions', 'same-pr']))).toBeUndefined();
    expect(judgeDecider('ADR-0021', ev(['adr-mentions', 'same-pr']), true)).toBe('low');
    expect(judgeDecider('ADR-0021', ev(['same-pr']), true)).toBeUndefined();
    // Records and documents.
    const R = 'progress/history/krepi/2026-11-05-f01-decisions.md';
    expect(judgeDecider(R, ev(['register', 'record']))).toBe('high');
    expect(judgeDecider(R, ev(['register']))).toBe('medium');
    expect(judgeDecider(R, ev(['same-pr']))).toBe('low');
    expect(judgeDecider(R, ev([]))).toBeUndefined();
  });

  it('gives a live project the state of its versions', () => {
    expect(projectStateOf('planned', [{ phase: 'active' }, { phase: 'future' }])).toBe('active');
    expect(projectStateOf('planned', [{ phase: 'planned' }, { phase: 'future' }])).toBe('planned');
    expect(projectStateOf('active', [{ phase: 'done' }, { phase: 'future' }])).toBe('active');
    expect(projectStateOf('active', [{ phase: 'planned' }])).toBe('planned');
    expect(projectStateOf('frozen', [{ phase: 'frozen' }])).toBe('frozen');
    expect(projectStateOf('active', [])).toBe('active');
  });
});

// ---- a join over a small invented project ------------------------------------------------------

const K = (t: string) => `krepi/0.1/F00/${t}`;
function task(t: string, over: Partial<Task> = {}): Task {
  return {
    id: K(t), kind: 'task', title: t, project: 'krepi', version: 'krepi@0.1', milestone: 'krepi/0.1/F00', stream: 'F', deliverable: '', deps: [],
    depsRaw: '—', criteria: [], excludes: '—', budget: { raw: 'S' }, work: 'PLANNED', result: 'NOT RUN', statusHistory: [], records: [], batches: [],
    prs: [], adrs: [], findings: [], artifacts: [], src: at('plans/krepi-0.1.md', 20), ...over,
  };
}
function version(id: string, project: Project['project'], over: Partial<Version> = {}): Version {
  return {
    id, kind: 'version', title: id, project, version: id.split('@')[1], order: 0, phase: 'planned', instantiated: true, checkpoints: [], milestones: [],
    scopeItems: [], stages: [], src: at(`plans/${project}.md`, 5), ...over,
  };
}
function adr(n: number, over: Partial<Adr> = {}): Adr {
  const path = `docs/decisions/00${n}-demo.md`;
  return {
    id: `ADR-00${n}`, kind: 'adr', title: `ADR ${n}`, number: n, statusText: '已采纳', status: 'accepted', projects: ['krepi'], header: [], relations: [],
    inbound: [], decisions: [], delivers: [], concludes: [], basis: [], amendedBy: [], fromFrontMatter: true, path, src: at(path, 1), ...over,
  };
}
const doc = (path: string, kind: Doc['kind']): Doc => ({ id: path, kind, title: path, path, docKind: kind === 'adr' ? 'adr' : 'record', headings: [], bytes: 1, contentShard: 'misc-0', src: at(path) });
const decided = (id: string, decidedBy: string[]): OwnerDecisionX => ({
  id, kind: 'owner-decision', title: id, project: 'krepi', number: id, question: '', concerns: '', tasks: [], state: 'decided', decidedBy, present: false,
  stateSource: 'prose', decidedText: 'OD-K12、OD-K13 分别已由 ADR-0020、ADR-0021 作出结论', src: at(PAGE, 54),
});
const removed = { t: '2026-11-05T12:00:00-08:00', commit: c(5), pr: 'casxi-build#179' };

function scenario(): JoinInput {
  const REC = 'progress/history/krepi/2026-11-05-f01-decisions.md';
  const START = 'progress/history/krepi/2026-11-07-f00-t01-start.md';
  const status = (id: string, work: StatusInfo['work']): StatusInfo => ({ id, kind: 'task', work, result: 'NOT RUN', page: PAGE, src: at(PAGE, 30) });
  const records: ParsedRecord[] = [{
    id: START, kind: 'record', title: 'start', project: 'krepi', dir: 'krepi', recordKind: 'start', task: K('T01'), tasks: [K('T01')], day: '2026-11-07',
    checked: [], progress: {}, closes: false, prs: [], merges: [], baseline: [], artifacts: [], adrs: [], findings: [], resolves: [], amendedBy: [],
    fromFrontMatter: false, confidence: 'high', extra: { addedCommit: 'f'.repeat(40) }, fieldConfidence: {}, src: at(START, 1), addedBy: 'casxi-build#233', addedAt: '2026-11-07T18:10:00-08:00',
  }];
  const deletedFinding: FindingX = {
    id: 'KD-30', kind: 'finding', title: 'KD-30', project: 'krepi', number: 'KD-30', text: '', owner: '负责人（OD-K16），在 `krepi/0.1/V00/T00` 批 3 之前',
    state: 'awaiting-owner', stateSource: 'prose', ownerTasks: [], present: true, src: at(PAGE, 80),
  };
  const timelineEvents: ChangeEvent[] = [
    ev('task-added', K('T00'), 3, 'PLANNED / NOT RUN'), ev('task-status', K('T00'), 11, 'BLOCKED / NOT RUN'),
    { ...ev('task-added', K('T01'), 7, 'IN PROGRESS / NOT RUN'), commit: 'f'.repeat(40) },
  ];
  return {
    generatedAt: '2026-11-12T10:00:00-08:00',
    repos: [{ key: 'casxi-build', owner: 'erthoaers', name: 'casxi-build', head: SHA, ref: 'origin/main', url: 'https://github.com/erthoaers/casxi-build' }],
    plans: {
      entities: [
        { id: 'krepi', kind: 'project', title: 'krepi', project: 'krepi', displayName: 'casξ · krepi', role: '', state: 'planned', versions: [], src: at('progress/README.md', 9) } satisfies Project,
        { id: 'cas', kind: 'project', title: 'cas', project: 'cas', displayName: 'casxi · CAS', role: '', state: 'frozen', versions: [], frozenAt: { day: '2026-11-05' }, src: at('progress/README.md', 20) } satisfies Project,
        version('krepi@0.1', 'krepi'), version('cas@0.5', 'cas', { phase: 'frozen' }),
        task('T00'), task('T01'), task('T02', { work: 'CANCELLED' }),
      ] satisfies Entity[],
      edges: [], diagnostics: [],
    },
    status: {
      entities: [decided('OD-K12', ['ADR-0020', REC]), decided('OD-K13', ['ADR-0021', REC])], edges: [], diagnostics: [],
      status: { [K('T00')]: status(K('T00'), 'BLOCKED'), [K('T01')]: status(K('T01'), 'IN PROGRESS') }, archived: {}, next: {}, nextItems: [], active: [],
      checkpoints: {}, pages: [], projects: [], stages: [],
    },
    adrs: { entities: [adr(20, { pr: 'casxi-build#179' }), adr(21, { pr: 'casxi-build#179' }), adr(22, { pr: 'casxi-build#179', concludes: ['OD-K14'] })], edges: [], diagnostics: [], adrs: [] },
    records: { entities: records, edges: [], diagnostics: [] },
    docs: {
      part: { entities: [doc('docs/decisions/0020-demo.md', 'adr'), doc('docs/decisions/0021-demo.md', 'adr'), doc('docs/decisions/0022-demo.md', 'adr'), doc(START, 'record')], edges: [], diagnostics: [] },
      shards: {}, searchDocs: [],
      // ADR-0021 names OD-K12 in passing; only the status page's pairing says which ADR decided it.
      backlinks: { 'OD-K12': [{ from: 'ADR-0021', line: 4 }], 'OD-K14': [{ from: 'ADR-0022', line: 3 }] },
    },
    components: { part: { entities: [], edges: [], diagnostics: [] }, events: [], repos: [] },
    timeline: {
      timeline: {
        commits: [], events: timelineEvents,
        burnup: { 'cas@0.5': [{ day: '2026-11-04', total: 94, complete: 81, inProgress: 12, blocked: 1 }, { day: '2026-11-06', total: 81, complete: 81, inProgress: 0, blocked: 0 }] },
      },
      part: { entities: [{ id: 'casxi-build#179', kind: 'pr', title: 'F01 decisions', repo: 'casxi-build', number: 179, tasks: [], records: [], url: '', mergedAt: removed.t } satisfies PullRequest], edges: [], diagnostics: [] },
      statusHistory: {}, pathTimes: { [START]: { created: { t: '2026-11-07T18:10:00-08:00', commit: 'f'.repeat(40), pr: 'casxi-build#233' }, lastChanged: { t: '2026-11-07T18:10:00-08:00', commit: 'f'.repeat(40) }, changes: 1, prs: [] } },
      registerTimes: {
        'OD-K12': { kind: 'owner-decision', page: PAGE, removedIn: removed, states: [], lastRow: { question: '威胁模型与完整性策略', concerns: '`krepi/0.1/F01/T00` D3', title: '威胁模型与完整性策略', commit: c(4), page: PAGE, line: 157 } },
        'OD-K13': { kind: 'owner-decision', page: PAGE, removedIn: removed, states: [] },
        'OD-K14': { kind: 'owner-decision', page: PAGE, removedIn: removed, states: [] },
        'KD-30': { kind: 'finding', page: PAGE, removedIn: { ...removed, pr: 'casxi-build#188' }, states: [{ ...removed, state: 'awaiting-owner' }, { ...removed, state: 'deleted' }] },
      },
      rowPermits: new Map([['OD-K12', new OldReading().permit({ kind: 'page', file: PAGE, project: 'krepi', stage: '0.1' })!]]),
    },
    history: {
      findings: [deletedFinding],
      ownerDecisions: [{ id: 'OD-K14', kind: 'owner-decision', title: 'Q14', project: 'krepi', number: 'OD-K14', question: 'Q14', concerns: '', tasks: [], state: 'open', present: true, stateSource: 'table', src: at(PAGE, 159) }],
    },
    diagnostics: [],
  };
}

describe('join: owner decisions named in a list of several ADRs', () => {
  // Invented: the page says "OD-K12、OD-K13 已由 ADR-0020、ADR-0021 作出结论" (no 分别). ADR-0021
  // names OD-K13; the removing PR's record says "OD-K12 已由 ADR-0020 作出结论".
  const input = scenario();
  const REC = 'progress/history/krepi/2026-11-05-f01-decisions.md';
  const listed = (id: string): OwnerDecisionX => ({ ...decided(id, ['ADR-0020', 'ADR-0021', REC]), listedAdrs: ['ADR-0020', 'ADR-0021'] });
  input.status.entities = [listed('OD-K12'), listed('OD-K13')];
  const rec: ParsedRecord = {
    ...(input.records.entities[0] as ParsedRecord), id: REC, recordKind: 'decision', task: undefined, tasks: [], day: '2026-11-05',
    src: at(REC, 1), addedBy: 'casxi-build#179', addedAt: removed.t,
  };
  input.records.entities = [...input.records.entities, rec];
  input.docs.part.entities = [...input.docs.part.entities, { ...doc(REC, 'record'), contentShard: 'records-0' }];
  input.docs.shards = { 'records-0': { [REC]: '# F01 决策\n\n- OD-K12 已由 ADR-0020 作出结论，从状态页删去。\n' } };
  input.docs.backlinks = { 'OD-K13': [{ from: 'docs/decisions/0021-demo.md', line: 4 }], 'OD-K12': [{ from: REC, line: 3 }] };
  input.timeline.pathTimes[REC] = { created: { t: removed.t, commit: c(5), pr: 'casxi-build#179' }, lastChanged: { t: removed.t, commit: c(5) }, changes: 1, prs: [] };
  const out = join(input);
  const e = new Map(out.core.entities.map(x => [x.id, x]));
  const links = (id: string) => (e.get(id) as OwnerDecision).decidedByLinks?.map(l => `${l.id.startsWith('ADR-') ? l.id : 'record'} ${l.via.join('+')} ${l.confidence}`);

  it('keeps only the ADRs that something else pairs with the OD', () => {
    expect(links('OD-K12')).toEqual(['ADR-0020 register+record medium', 'record register+same-pr medium']);
    // ADR-0021 names OD-K13 (a backlink from its file path, keyed by document id).
    expect(links('OD-K13')).toEqual(['ADR-0021 register+adr-mentions+same-pr medium', 'record register medium']);
    expect((e.get('ADR-0020') as Adr).concludes).toEqual(['OD-K12']);
    expect((e.get('ADR-0021') as Adr).concludes).toEqual(['OD-K13']);
    expect(out.core.diagnostics.find(d => d.code === 'join-od-decider-unconfirmed')!.message).toMatch(/OD-K12←ADR-0021.*OD-K13←ADR-0020|OD-K13←ADR-0020.*OD-K12←ADR-0021/);
  });
});

describe('join: registers and counts', () => {
  const out = join(scenario());
  const e = new Map(out.core.entities.map(x => [x.id, x]));

  it('marks what the prose of a page and the last open row say of a decision as read the old way, the cells of a table as a column\'s', () => {
    const input = scenario(), old = new OldReading(), marks = new OriginMarks();
    // a row of the decided table (T13) has no question: its last open row gives it
    input.status.entities.push({ ...decided('OD-K15', ['ADR-0020']), stateSource: 'decided-table', decidedText: '甲' } as OwnerDecisionX);
    input.timeline.registerTimes['OD-K15'] = { ...input.timeline.registerTimes['OD-K12'] };
    const permit = input.timeline.rowPermits!.get('OD-K12')!;
    input.timeline.rowPermits!.set('OD-K15', permit);
    const { core } = join({ ...input, old, origins: marks });
    const read = originReader(marks.origins(core, old).origins), fields = ['state', 'question', 'concerns', 'tasks', 'decidedBy', 'decidedText'];
    expect(core.entities.find(x => x.id === 'OD-K15')).toMatchObject({ question: '威胁模型与完整性策略', tasks: ['krepi/0.1/F01/T00'] });
    expect(['OD-K13', 'OD-K15'].map(id => fields.map(f => read.of('owner-decision', id, f)))).toEqual([fields.map(() => 'old'), ['column', 'old', 'old', 'old', 'old', 'column']]);
    expect(core.edges.filter(x => x.kind === 'concludes' && x.to !== 'OD-K14' && !x.aggregate).map(x => `${x.from} ${x.to} ${read.edge(x)}`).sort())
      .toEqual(['ADR-0020 OD-K12 old', 'ADR-0020 OD-K15 old', 'ADR-0021 OD-K13 old']);
  });

  it('names only the ADR the status page pairs with the OD, or one that names it, as deciding it', () => {
    expect((e.get('OD-K12') as OwnerDecision).decidedBy).toEqual(['ADR-0020', 'progress/history/krepi/2026-11-05-f01-decisions.md']);
    expect((e.get('OD-K13') as OwnerDecision).decidedBy).toEqual(['ADR-0021', 'progress/history/krepi/2026-11-05-f01-decisions.md']);
    // OD-K14 has no page clause: its ADR concludes it (and names it); the other ADRs of the PR do not.
    expect((e.get('OD-K14') as OwnerDecision).decidedBy).toEqual(['ADR-0022']);
    // The ADRs list the ODs the page says they decided; those concludes edges are prose.
    expect((e.get('ADR-0020') as Adr).concludes).toEqual(['OD-K12']);
    expect((e.get('ADR-0021') as Adr).concludes).toEqual(['OD-K13']);
    expect(out.core.edges.filter(x => x.kind === 'concludes').map(x => `${x.from}→${x.to} ${x.structured} ${x.src?.path}`)).toEqual([
      `ADR-0020→OD-K12 false ${PAGE}`, `ADR-0021→OD-K13 false ${PAGE}`, 'ADR-0022→OD-K14 true docs/decisions/0022-demo.md',
    ]);
  });

  it('records the evidence and confidence of each pair, the same on both sides', () => {
    const REC = 'progress/history/krepi/2026-11-05-f01-decisions.md';
    expect((e.get('OD-K12') as OwnerDecision).decidedByLinks).toEqual([
      { id: 'ADR-0020', via: ['register'], confidence: 'medium' }, { id: REC, via: ['register'], confidence: 'medium' },
    ]);
    expect((e.get('OD-K14') as OwnerDecision).decidedByLinks).toEqual([
      { id: 'ADR-0022', via: ['front-matter', 'adr-mentions', 'same-pr'], confidence: 'high' },
    ]);
    expect((e.get('ADR-0020') as Adr).concludesLinks).toEqual([{ od: 'OD-K12', via: ['register'], confidence: 'medium' }]);
    expect((e.get('ADR-0022') as Adr).concludesLinks).toEqual([{ od: 'OD-K14', via: ['front-matter', 'adr-mentions', 'same-pr'], confidence: 'high' }]);
    // ADR-0021 came with the removing PR and names OD-K12 in passing: reported, not counted.
    expect(out.core.diagnostics.filter(d => d.code === 'join-od-decider-unconfirmed').map(d => d.message)).toEqual([
      expect.stringContaining('OD-K12←ADR-0021'),
    ]);
    for (const x of out.core.entities) {
      if (x.kind === 'owner-decision') {
        expect(x.decidedByLinks?.map(l => l.id) ?? []).toEqual(x.decidedBy ?? []);
        expect('listedAdrs' in x).toBe(false);
        for (const id of (x.decidedBy ?? []).filter(i => i.startsWith('ADR-'))) expect((e.get(id) as Adr).concludes).toContain(x.id);
      }
      if (x.kind === 'adr' && 'concludes' in x) for (const od of x.concludes) expect((e.get(od) as OwnerDecision | undefined)?.decidedBy ?? [x.id]).toContain(x.id);
    }
  });

  it('fills a decided OD from its last open row', () => {
    expect(e.get('OD-K12')).toMatchObject({ title: '威胁模型与完整性策略', question: '威胁模型与完整性策略', tasks: ['krepi/0.1/F01/T00'], fromRow: { sha: c(4), line: 157 } });
    expect((e.get('OD-K13') as OwnerDecision).fromRow).toBeUndefined();
  });

  it('resolves a deleted finding that waited for the owner', () => {
    expect(e.get('KD-30')).toMatchObject({ present: false, state: 'resolved', stateSource: 'deleted' });
  });

  it('counts cancelled tasks apart and keeps the phase history of a frozen version', () => {
    expect(e.get('krepi@0.1')).toMatchObject({ counts: { total: 2, complete: 0, inProgress: 1, blocked: 1, planned: 0 }, cancelled: 1, phase: 'active' });
    expect((e.get('krepi@0.1') as Version).phaseHistory).toBeUndefined();
    expect((e.get('cas@0.5') as Version).phaseHistory).toEqual([{ day: '2026-11-04', phase: 'active' }, { day: '2026-11-05', phase: 'frozen' }]);
  });

  it('gives the project the state of its versions over progress/README.md, with a note', () => {
    expect(e.get('krepi')).toMatchObject({ state: 'active', readmeState: 'planned' });
    expect(e.get('cas')).toMatchObject({ state: 'frozen' });
    expect((e.get('cas') as Project).readmeState).toBeUndefined();
    expect(out.core.diagnostics.filter(d => d.code === 'join-project-state-derived').map(d => d.message)).toEqual([
      'krepi: progress/README.md gives planned, its versions give active (krepi@0.1 active); the versions win',
    ]);
  });

  it('marks start and close events in the bundle timeline', () => {
    // T00: an owner pause, no start. T01: listed IN PROGRESS in the commit that added its start record.
    expect(marked(out.timeline.events)).toEqual([`2026-11-07 ${K('T01')} task-started`]);
  });
});

describe('join: a task the plan read has cancelled that a page has a row of (0.3\'s DD-428)', () => {
  const [LIVE, GONE] = ['koine/0.4/A00/T00', 'koine/0.4/A00/T01'];
  /** The two tasks as the join leaves them, each with a row IN PROGRESS, their version's counts and what is said of values without an origin mark. */
  const run = (ledger?: LedgerView) => {
    const input = joinInput({ tasks: [{ id: LIVE }, { id: GONE }], records: [] });
    Object.assign(input.plans.entities.find(e => e.id === GONE)!, { work: 'CANCELLED', cancelled: { successor: '—' } });
    for (const id of [LIVE, GONE]) input.status.status[id] = { id, kind: 'task', work: 'IN PROGRESS', result: 'NOT RUN', page: 'progress/projects/koine-0.4.md', src: at('progress/projects/koine-0.4.md', 9) };
    const old = new OldReading(), origins = new OriginMarks();
    const { core } = join({ ...input, old, origins, ...(ledger ? { ledger } : {}) });
    const e = new Map(core.entities.map(x => [x.id, x]));
    const task = (id: string) => e.get(id) as Task;
    const v = e.get('koine@0.4') as Version;
    return {
      works: [LIVE, GONE].map(id => [task(id).work, task(id).active]), ledger: task(GONE).ledger, total: v.counts?.total, cancelled: v.cancelled,
      unmarked: origins.origins(core, old).diagnostics.map(d => d.message),
    };
  };
  /** koine switched at 0.4, the T56 of its export with a row of each task: IN PROGRESS in a slot, `gone` of the cancelled one over it. */
  const exported = (gone: { work?: string; slot?: boolean; wait?: { reason: string } } = {}): LedgerView => {
    const row = (seq: number) => ({ work: 'IN PROGRESS', verdict: 'NOT RUN', slot: true, checked: [], pending: [], seq });
    return {
      rows: [{ project: 'koine', stage: '0.4', state: '台账' }],
      switched: new Map([['koine', { project: 'koine', stage: '0.4', since: '0.4', dir: 'snapshot/koine-0.4', tasks: new Map([[LIVE, row(6)], [GONE, { ...row(7), ...gone }]]) }]]),
      files: [], claims: [], merged: new Set(), lowTaken: new Map(), backSince: new Map(), diagnostics: [],
    };
  };

  it('of a switched project it is CANCELLED, in no slot and not counted; its ledger mark stays', () => {
    expect(run(exported())).toEqual({ works: [['IN PROGRESS', true], ['CANCELLED', undefined]], ledger: { seq: 7, slot: true }, total: 1, cancelled: 1, unmarked: [] });
  });

  // The slot function has no reading of a cancelled task, so the export writes a started one as out of the slots and
  // waiting for one; a wait a session set before the cancellation stays in T56 too.
  it.each(['not-in-slot', 'prerequisite'])('of a switched project what T56 says it waits for (%s) stays in its ledger mark, with the origin of it', reason => {
    expect(run(exported({ work: 'BLOCKED', slot: false, wait: { reason } }))).toEqual({
      works: [['IN PROGRESS', true], ['CANCELLED', undefined]], ledger: { seq: 7, slot: false, wait: { reason } }, total: 1, cancelled: 1, unmarked: [],
    });
  });

  it('of a project on its pages the row is taken, as the stage checks say it is wrong (stage-status-cancelled)', () => {
    const { works, ledger, total, cancelled } = run();
    expect([works.map(([work]) => work), ledger, total, cancelled]).toEqual([['IN PROGRESS', 'IN PROGRESS'], undefined, 2, undefined]);
  });
});

describe('join: what the wording of a cell gave, from structure (koine/0.3/A02/T01 D2, D3)', () => {
  const T = 'kosmo/0.1/F00/T00', HISTORY = 'progress/history/kosmo/2026-12-08';
  const record = (kind: string, keys: string[]) => ['---', `kind: ${kind}`, 'date: 2026-12-08', ...keys, '---', '', '# 记录', ''].join('\n');

  it('the batch that found a finding is that of the record that registers it, not a “批 3” of its 来源', () => {
    const batch = (n: number, findings: string) => ({ path: `${HISTORY}-f00-t00-batch${n}.md`, pr: n, text: record('batch', [`task: ${T}`, `batch: ${n}`, 'criteria_unchecked: 1', `findings: [${findings}]`]) });
    const input = joinInput({ tasks: [{ id: T }], records: [batch(1, 'UD-01'), batch(2, 'UD-02')], findings: ['UD-01', 'UD-02', 'UD-03'] });
    for (const f of input.status.entities as FindingX[]) { f.project = 'kosmo'; f.sourceText = `\`${T}\` 批 3`; f.sourceTask = T; }
    const found = join(input).core.entities.filter(e => e.kind === 'finding') as FindingX[];
    expect(found.map(f => [f.id, f.sourceBatch])).toEqual([['UD-01', 1], ['UD-02', 2], ['UD-03', undefined]]);
  });

  it('the tag object of a checkpoint is the tag\'s, and the retracted commits of the name are the other checkpoint records\'', () => {
    const checkpoint = (n: number, tag: string, commit: string) => ({ path: `${HISTORY}-checkpoint-${n}.md`, text: record('checkpoint', [`tag: ${tag}`, `commit: kosmo@${commit}`]) });
    const input = joinInput({ tasks: [{ id: T }], records: [checkpoint(1, 'kosmo@v0.1.0', 'aaaaaaa'), checkpoint(2, 'kosmo@v0.1.0', 'bbbbbbb'), checkpoint(3, 'kosmo@v0.1.0-dev.1', 'ccccccc')] });
    const id = 'kosmo@v0.1.0', sha = 'b'.repeat(40);
    input.plans.entities.push({ id, kind: 'checkpoint', title: id, project: 'kosmo', version: 'kosmo@0.1', tag: 'v0.1.0', order: 0, tasks: [T], src: at('plans/kosmo-0.1.md') } as unknown as Entity);
    input.components.part.entities.push({ id: 'tag:kosmo/v0.1.0', kind: 'tag', title: 'v0.1.0', repo: 'kosmo', name: 'v0.1.0', sha, annotated: true, object: 'd'.repeat(40), onMain: true } as unknown as Entity);
    input.status.checkpoints[id] = { id, project: 'kosmo', version: 'kosmo@0.1', tag: 'v0.1.0', order: 0, tagged: true, tagCell: '`v0.1.0` → `bbbbbbb`', sha: 'bbbbbbb', records: [], src: at('progress/projects/kosmo-0.1.md') };
    const c = join(input).core.entities.find(e => e.id === id);
    expect(c).toMatchObject({ tagged: { sha, tagObject: 'd'.repeat(40), entity: 'tag:kosmo/v0.1.0' }, retracted: [{ sha: 'aaaaaaa', text: '' }] });
  });

  it('a checkpoint of koine is compared with its records and tags by the key of its repository, casxi-build (0.3\'s DD-524)', () => {
    const task = 'koine/0.4/A00/T00', id = 'koine@v0.4.0', sha = 'b'.repeat(40);
    const checkpoint = (n: number, commit: string) => ({ path: `progress/history/koine/2026-12-08-checkpoint-${n}.md`, text: record('checkpoint', ['tag: koine@v0.4.0', `commit: koine@${commit}`]) });
    const input = joinInput({ tasks: [{ id: task }], records: [checkpoint(1, 'aaaaaaa'), checkpoint(2, 'bbbbbbb')] });
    (input.plans.entities.find(e => e.id === 'koine') as Project).repo = { owner: 'casxi-lab', name: 'koine' };
    input.plans.entities.push({ id, kind: 'checkpoint', title: id, project: 'koine', version: 'koine@0.4', tag: 'v0.4.0', order: 0, tasks: [task], src: at('plans/koine-0.4.md') } as unknown as Entity);
    input.components.part.entities.push({ id: 'tag:casxi-build/v0.4.0', kind: 'tag', title: 'v0.4.0', repo: 'casxi-build', name: 'v0.4.0', sha, annotated: true, object: 'd'.repeat(40), onMain: true } as unknown as Entity);
    input.status.checkpoints[id] = { id, project: 'koine', version: 'koine@0.4', tag: 'v0.4.0', order: 0, tagged: true, tagCell: '`v0.4.0` → `bbbbbbb`', sha: 'bbbbbbb', records: [], src: at('progress/projects/koine-0.4.md') };
    expect(join(input).core.entities.find(e => e.id === id)).toMatchObject({ tagged: { sha, entity: 'tag:casxi-build/v0.4.0' }, retracted: [{ sha: 'aaaaaaa', text: '' }] });
  });
});
