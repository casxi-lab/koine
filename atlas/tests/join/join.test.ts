// Join rules on small synthetic inputs (no repository needed). Every entity here is invented; the
// shapes are those the extractor modules produce (sources/*.ts, timeline.ts).

import { describe, expect, it } from 'vitest';
import type {
  Adr, Batch, ChangeEvent, Checkpoint, Criterion, Diagnostic, Doc, Edge, Entity, Finding, HistoryRecord, Milestone, Project, PullRequest,
  SourceRef, Stage, Tag, Task, Version,
} from '../../shared/model.ts';
import {
  addedAfter, checkReferences, cleanEdges, countTasks, dedupeArtifacts, diagnosticSummary, edgeKey, join, scopeNameMentions,
  mergeDiagnostics, missingReason, parseCounter, prOwners, registrar, retargetEvent, standIn, versionPhase, type ChangeEventX,
  type CriterionCheck, type JoinInput,
} from '../../extractor/join.ts';
import { assignCounters, budgetUse, noteOwners } from '../../extractor/old-reading/join.ts';
import { pageSlots, type PageTask } from '../../extractor/old-reading/slots.ts';
import { OldReading } from '../../extractor/old-reading/index.ts';
import { OriginMarks } from '../../extractor/lib/origins.ts';
import type { ParsedRecord } from '../../extractor/lib/records.ts';
import { buildSearchDocs, searchPlain } from '../../extractor/search.ts';
import type { FindingX, NextItem, OwnerDecisionX, StatusInfo } from '../../extractor/sources/status.ts';
import { parseCtx } from '../../extractor/lib/context.ts';
import { attachRecordGit, parseRecord } from '../../extractor/sources/records.ts';
import type { RegisterTimes, StatusChangeX } from '../../extractor/timeline.ts';

const SHA = '0123456789abcdef0123456789abcdef01234567';
const at = (path: string, line?: number): SourceRef => ({ repo: 'casxi-build', path, sha: SHA, ...(line ? { line } : {}) });
const PLAN = 'plans/demo-0.1.md';
const PAGE = 'progress/projects/demo-0.1.md';

// ---------------------------------------------------------------------------------------------
// Builders

function project(over: Partial<Project> = {}): Project {
  return { id: 'krepi', kind: 'project', title: 'krepi', project: 'krepi', displayName: 'casξ · krepi', role: '内核', state: 'active', versions: [], repo: { owner: 'casxi-lab', name: 'krepi' }, ...over };
}
function version(over: Partial<Version> = {}): Version {
  return {
    id: 'krepi@0.1', kind: 'version', title: 'krepi 0.1', project: 'krepi', version: '0.1', order: 0, phase: 'planned', instantiated: true,
    checkpoints: [], milestones: ['krepi/0.1/F00'], scopeItems: [], stages: [], src: at('plans/krepi.md', 10), ...over,
  };
}
function milestone(over: Partial<Milestone> = {}): Milestone {
  return {
    id: 'krepi/0.1/F00', kind: 'milestone', title: 'F00', project: 'krepi', version: 'krepi@0.1', stream: 'F', number: '00',
    outcome: '', closeCondition: '', tasks: [], work: 'PLANNED', result: 'NOT RUN', statusHistory: [], src: at(PLAN, 5), ...over,
  };
}
function task(n: number, over: Partial<Task> = {}): Task {
  const id = `krepi/0.1/F00/T${String(n).padStart(2, '0')}`;
  return {
    id, kind: 'task', title: `T${n}`, project: 'krepi', version: 'krepi@0.1', milestone: 'krepi/0.1/F00', stream: 'F',
    deliverable: `deliverable ${n}`, deps: [], depsRaw: '—', criteria: [`${id}#D1`, `${id}#D2`], excludes: '—',
    budget: { raw: 'M' }, queue: n + 1, work: 'PLANNED', result: 'NOT RUN', statusHistory: [], records: [], batches: [], prs: [],
    adrs: [], findings: [], artifacts: [], src: at(PLAN, 20 + n), ...over,
  };
}
function criterion(taskId: string, key: string): Criterion {
  return { id: `${taskId}#${key}`, kind: 'criterion', title: `${taskId} ${key}`, project: 'krepi', task: taskId, key, text: `criterion ${key}`, progress: [], src: at(PLAN, 30) };
}
function record(path: string, over: Partial<ParsedRecord> = {}): ParsedRecord {
  return {
    id: path, kind: 'record', title: path, project: 'krepi', dir: 'krepi', recordKind: 'batch', tasks: [], checked: [], progress: {},
    closes: false, prs: [], merges: [], baseline: [], artifacts: [], adrs: [], findings: [], resolves: [], amendedBy: [],
    fromFrontMatter: false, confidence: 'high', extra: {}, fieldConfidence: {}, src: at(path, 1), ...over,
  };
}
function doc(path: string, kind: Doc['kind'] = 'doc', over: Partial<Doc> = {}): Doc {
  return {
    id: path, kind, title: path, path, docKind: kind === 'record' ? 'record' : kind === 'adr' ? 'adr' : 'other', headings: [], bytes: 10,
    contentShard: 'misc-0', created: { t: '2026-11-01T10:00:00-07:00', commit: SHA }, src: at(path), ...over,
  };
}
function adr(n: number, over: Partial<Adr> = {}): Adr & { path: string } {
  const id = `ADR-${String(n).padStart(4, '0')}`;
  return {
    id, kind: 'adr', title: `ADR ${n}`, number: n, statusText: '已采纳', status: 'accepted', projects: ['krepi'], header: [], relations: [],
    inbound: [], decisions: [], delivers: [], concludes: [], basis: [], amendedBy: [], fromFrontMatter: false,
    path: `docs/decisions/${String(n).padStart(4, '0')}-demo.md`, src: at(`docs/decisions/${String(n).padStart(4, '0')}-demo.md`, 1), ...over,
  };
}
function pr(id: string, over: Partial<PullRequest> = {}): PullRequest {
  const [repo, n] = id.split('#');
  return { id, kind: 'pr', title: id, repo, number: Number(n), tasks: [], records: [], url: '', ...over };
}
function status(id: string, over: Partial<StatusInfo> = {}): StatusInfo {
  return { id, kind: id.includes('/T') ? 'task' : 'milestone', work: 'PLANNED', result: 'NOT RUN', page: PAGE, src: at(PAGE, 40), ...over };
}
function finding(id: string, over: Partial<FindingX> = {}): FindingX {
  return { id, kind: 'finding', title: id, project: 'krepi', number: id, text: `text of ${id}`, owner: '', state: 'open', stateSource: 'none', ownerTasks: [], present: true, src: at(PAGE, 90), ...over };
}
function next(taskId: string, ordinal: number, active?: boolean): NextItem {
  return { task: taskId, ordinal, raw: `\`${taskId}\`（${active ? '活动' : '不在活动位'}）：…`, tags: [active ? '活动' : '不在活动位'], tagsRaw: '', body: '…', ...(active !== undefined ? { active } : {}), src: at(PAGE, 70 + ordinal) };
}
const when = (t: string, commit = SHA, pr?: string) => ({ t, commit, ...(pr ? { pr } : {}) });

function input(over: {
  plans?: Entity[]; planEdges?: Edge[]; status?: Record<string, StatusInfo>; next?: NextItem[]; statusEntities?: Entity[];
  checkpoints?: JoinInput['status']['checkpoints']; stages?: JoinInput['status']['stages'];
  adrs?: Entity[]; adrEdges?: Edge[]; records?: Entity[]; docs?: Doc[]; shards?: JoinInput['docs']['shards'];
  backlinks?: JoinInput['docs']['backlinks']; components?: Entity[]; timelineEntities?: Entity[];
  statusHistory?: Record<string, StatusChangeX[]>; registerTimes?: Record<string, RegisterTimes>;
  history?: JoinInput['history']; diagnostics?: Diagnostic[];
} = {}): JoinInput {
  return {
    generatedAt: '2026-11-12T10:00:00-08:00',
    repos: [
      { key: 'casxi-build', owner: 'erthoaers', name: 'casxi-build', head: SHA, ref: 'origin/main', url: 'https://github.com/erthoaers/casxi-build' },
      { key: 'krepi', owner: 'casxi-lab', name: 'krepi', head: SHA, ref: 'origin/main', url: 'https://github.com/casxi-lab/krepi' },
    ],
    plans: { entities: over.plans ?? [], edges: over.planEdges ?? [], diagnostics: [] },
    status: {
      entities: over.statusEntities ?? [], edges: [], diagnostics: [], status: over.status ?? {}, archived: {}, next: {}, nextItems: over.next ?? [],
      active: [], checkpoints: over.checkpoints ?? {}, pages: [], projects: [], stages: over.stages ?? [],
    },
    adrs: { entities: over.adrs ?? [], edges: over.adrEdges ?? [], diagnostics: [], adrs: [] },
    records: { entities: over.records ?? [], edges: [], diagnostics: [] },
    docs: { part: { entities: over.docs ?? [], edges: [], diagnostics: [] }, shards: over.shards ?? {}, backlinks: over.backlinks ?? {}, searchDocs: [] },
    components: { part: { entities: over.components ?? [], edges: [], diagnostics: [] }, events: [], repos: [] },
    timeline: {
      timeline: { commits: [], events: [], burnup: {} }, part: { entities: over.timelineEntities ?? [], edges: [], diagnostics: [] },
      statusHistory: over.statusHistory ?? {}, pathTimes: {}, registerTimes: over.registerTimes ?? {},
    },
    ...(over.history ? { history: over.history } : {}),
    diagnostics: over.diagnostics ?? [],
  };
}

const byId = (out: ReturnType<typeof join>) => new Map(out.core.entities.map(e => [e.id, e]));

// ---------------------------------------------------------------------------------------------

describe('small rules', () => {
  it('counts tasks by state, without cancelled ones', () => {
    expect(countTasks([{ work: 'COMPLETE' }, { work: 'IN PROGRESS' }, { work: 'BLOCKED' }, { work: 'PLANNED' }, { work: 'CANCELLED' }]))
      .toEqual({ total: 4, complete: 1, inProgress: 1, blocked: 1, planned: 1 });
  });

  it('reads counters, never summing several (data-adrs-records-7)', () => {
    expect(parseCounter('8/16')).toEqual({ done: 8, total: 16 });
    // The first, or the one whose total is the denominator's; the text keeps all of them.
    expect(parseCounter('3/5、22/22、7/8')).toEqual({ done: 3, total: 5, text: '3/5、22/22、7/8' });
    expect(parseCounter('7/28、1/4', 28)).toEqual({ done: 7, total: 28, text: '7/28、1/4' });
    expect(parseCounter('1/4、7/28', 28)).toEqual({ done: 7, total: 28, text: '1/4、7/28' });
    expect(parseCounter('全部')).toBeUndefined();
  });

  it('derives the version phase', () => {
    const c = (complete: number, inProgress = 0, total = 3) => ({ total, complete, inProgress, blocked: 0, planned: total - complete - inProgress });
    expect(versionPhase({ projectState: 'frozen', instantiated: true, counts: c(3), gateTagged: true })).toBe('frozen');
    expect(versionPhase({ projectState: 'archived', instantiated: false, gateTagged: false })).toBe('frozen');
    expect(versionPhase({ instantiated: true, counts: c(3), gateTagged: true })).toBe('done');
    expect(versionPhase({ instantiated: true, counts: c(3), gateTagged: false })).toBe('active');   // all complete, tag missing
    expect(versionPhase({ instantiated: true, counts: c(0, 1), gateTagged: false })).toBe('active');
    expect(versionPhase({ instantiated: true, counts: c(0), gateTagged: false })).toBe('planned');
    expect(versionPhase({ instantiated: false, gateTagged: false })).toBe('future');
  });

  // The extractor's active slots, by the one function of shared/ledger/next.ts on the status pages'
  // facts (old-reading/slots.ts; koine/0.3/A03/T01 D2, no 79): these cases are the ones computeActiveSlots
  // had, with the same results (the pages of projects not switched read as before).
  const slotsOf = (project: string, tasks: readonly PageTask[], w: (id: string) => never, o: { slots?: number; reservedRunnable?: (id: string) => boolean } = {}) =>
    pageSlots(project, '0.1', tasks, w, { slots: o.slots ?? 3, ...(o.reservedRunnable ? { reservedRunnable: o.reservedRunnable } : {}) }).active;

  it('computes koine\'s reading of TS-17 with N slots (ADR-0079 decisions 2 and 3)', () => {
    const work: Record<string, string> = {};
    const t = (id: string, queue: number, w: 'PLANNED' | 'IN PROGRESS' | 'BLOCKED', deps: string[] = [], note?: string, reserved?: true): PageTask => {
      work[id] = w;
      return { id, queue, work: w, deps, ...(note ? { note } : {}), ...(reserved ? { reserved: { runnable: false } } : {}) };
    };
    const tasks = [
      t('koine/0.1/A00/T00', 1, 'PLANNED'),
      t('koine/0.1/G00/T00', 2, 'IN PROGRESS', [], 'ADR 送审，纯等待负责人决定'),  // listed, takes no slot
      t('koine/0.1/A01/T00', 3, 'PLANNED'),
      t('koine/0.1/G00/T02', 4, 'PLANNED'),
      t('koine/0.1/C00/T00', 5, 'PLANNED', ['koine/0.1/G00/T00']),  // dep not complete
      t('koine/0.1/G00/T01', 6, 'PLANNED'),
    ];
    const w = (id: string) => work[id] as never;
    const koine = (slots: number, list = tasks, runnable?: (id: string) => boolean) =>
      slotsOf('koine', list, w, { slots, ...(runnable ? { reservedRunnable: runnable } : {}) });
    expect(koine(2)).toEqual(['koine/0.1/A00/T00', 'koine/0.1/G00/T00', 'koine/0.1/A01/T00']);
    expect(koine(3)).toEqual(['koine/0.1/A00/T00', 'koine/0.1/G00/T00', 'koine/0.1/A01/T00', 'koine/0.1/G00/T02']);
    // Resumed after the owner's decision (决定后收尾): still listed, still no slot.
    tasks[1] = t('koine/0.1/G00/T00', 2, 'IN PROGRESS', [], '决定后收尾，D6 待合并');
    expect(koine(2)).toEqual(['koine/0.1/A00/T00', 'koine/0.1/G00/T00', 'koine/0.1/A01/T00']);
    // A second decision task waiting on the owner holds a slot: only the first of the queue is passed over, so
    // G00/T01 (6th) gets none.
    const two = [...tasks.slice(0, 3), t('koine/0.1/G00/T02', 4, 'IN PROGRESS', [], 'ADR 送审，纯等待负责人决定'), ...tasks.slice(4)];
    expect(koine(3, two)).toEqual(['koine/0.1/A00/T00', 'koine/0.1/G00/T00', 'koine/0.1/A01/T00', 'koine/0.1/G00/T02']);
    // A runnable reserved row takes a slot ahead of the queue; a started task beyond the slots stays listed.
    const reserved = (id: string) => id === 'koine/0.1/A02/T01';
    const withReserved = [...tasks, t('koine/0.1/A02/T01', 19, 'PLANNED', [], '预留，已处置 0 项', true)];
    expect(koine(2, withReserved, reserved)).toEqual(['koine/0.1/A02/T01', 'koine/0.1/A00/T00', 'koine/0.1/G00/T00']);
    withReserved[2] = t('koine/0.1/A01/T00', 3, 'IN PROGRESS');
    expect(koine(2, withReserved, reserved)).toEqual(['koine/0.1/A02/T01', 'koine/0.1/A00/T00', 'koine/0.1/G00/T00', 'koine/0.1/A01/T00']);
    // While the reserved row runs it keeps its slot; a task it displaced is BLOCKED (TS-18), runnable, taken by place.
    withReserved[withReserved.length - 1] = t('koine/0.1/A02/T01', 19, 'IN PROGRESS', [], '预留，DD-03 处置中', true);
    withReserved[2] = t('koine/0.1/A01/T00', 3, 'BLOCKED', [], '为预留行让出活动位，按 TS-18 记 BLOCKED，解除条件：预留行处置 DD-03');
    expect(koine(2, withReserved, reserved)).toEqual(['koine/0.1/A02/T01', 'koine/0.1/A00/T00', 'koine/0.1/G00/T00']);
    expect(koine(3, withReserved, reserved)).toEqual(['koine/0.1/A02/T01', 'koine/0.1/A00/T00', 'koine/0.1/G00/T00', 'koine/0.1/A01/T00']);
    // Without koine's reading the same queue gives TS-17's first N runnable items, the waiting task holding a slot.
    expect(slotsOf('kalyx', tasks, w)).toEqual(['koine/0.1/A00/T00', 'koine/0.1/G00/T00', 'koine/0.1/A01/T00']);
    expect(slotsOf('kalyx', tasks, w, { slots: 4 })).toEqual(['koine/0.1/A00/T00', 'koine/0.1/G00/T00', 'koine/0.1/A01/T00', 'koine/0.1/G00/T02']);
  });

  it('computes TS-17 active slots over the queue', () => {
    const work: Record<string, string> = { A: 'COMPLETE', B: 'IN PROGRESS', C: 'PLANNED', D: 'BLOCKED', E: 'PLANNED', F: 'PLANNED', G: 'PLANNED', H: 'PLANNED' };
    const tasks: PageTask[] = [
      { id: 'A', queue: 1, work: 'COMPLETE', deps: [] },
      { id: 'D', queue: 2, work: 'BLOCKED', deps: [], note: '负责人暂停' },
      { id: 'B', queue: 3, work: 'IN PROGRESS', deps: ['A'] },
      { id: 'C', queue: 4, work: 'PLANNED', deps: ['B'] },            // dep not complete
      { id: 'E', queue: 5, work: 'PLANNED', deps: [], reserved: { runnable: false } },  // idle reserved row (SR line)
      { id: 'F', queue: 6, work: 'PLANNED', deps: ['A'] },
      { id: 'G', queue: 7, work: 'PLANNED', deps: [] },
      { id: 'H', queue: 8, work: 'PLANNED', deps: [] },                // fourth runnable: no slot
      { id: 'X', work: 'PLANNED', deps: [] },                          // not in the queue
    ];
    const w = (id: string) => work[id] as never;
    expect(slotsOf('krepi', tasks, w)).toEqual(['B', 'F', 'G']);
    expect(slotsOf('krepi', tasks, w, { reservedRunnable: id => id === 'E' })).toEqual(['B', 'E', 'F']);
    // A started task BLOCKED only because it is outside the active slots (TS-18) still counts.
    const ts18: PageTask[] = [{ id: 'D', queue: 1, work: 'BLOCKED', deps: [], note: '不在活动位，按 TS-18 记 BLOCKED' }, ...tasks.slice(2)];
    expect(slotsOf('krepi', ts18, w)).toEqual(['D', 'B', 'F']);
  });

  it('deduplicates edges and drops those with unknown endpoints', () => {
    const e = (from: string, to: string, kind: Edge['kind'], over: Partial<Edge> = {}): Edge => ({ from, to, kind, structured: false, ...over });
    const { edges, dropped } = cleanEdges([
      e('a', 'b', 'depends'), e('a', 'b', 'depends', { structured: true }),
      e('x', 'y', 'adr', { label: 'revises' }), e('x', 'y', 'adr', { label: 'supplements' }),
      e('v1', 'v2', 'version-prereq', { structured: true }), e('v1', 'v2', 'version-prereq', { aggregate: { count: 3, structured: 0 }, label: '版本前提 ×3' }),
      e('a', 'system/M17/T03', 'handoff'), e('a', 'system/M18/T00', 'handoff'),
    ], id => !id.startsWith('system/'));
    expect(edges).toHaveLength(5);
    expect(edges.find(x => x.kind === 'depends')!.structured).toBe(true);
    expect(edges.filter(x => x.kind === 'adr').map(x => x.label)).toEqual(['revises', 'supplements']);
    expect(edges.filter(x => x.kind === 'version-prereq')).toHaveLength(2);
    expect(dropped.get('handoff')!.count).toBe(2);
  });

  it('keeps target-scope summaries apart from task-level ones of the same kind and versions', () => {
    const agg = (structured: number, over: Partial<Edge> = {}): Edge => ({
      from: 'krepi@0.3', to: 'kyto@0.2', kind: 'version-prereq', structured: structured > 0, aggregate: { count: 2, structured }, ...over,
    });
    const { edges } = cleanEdges([
      agg(2, { label: '版本前提 ×2' }), agg(2, { label: '目标全集前提 ×2', targetScope: true }), agg(0, { label: '目标全集前提 ×2', targetScope: true }),
    ], () => true);
    expect(edges.map(e => [e.label, !!e.targetScope])).toEqual([['版本前提 ×2', false], ['目标全集前提 ×2', true]]);
    expect(edgeKey(agg(1))).not.toBe(edgeKey(agg(1, { targetScope: true })));
  });

  it('reads the entry references of scope items (the project before 「名称」) as backlinks, not their own row (koine/0.3/A02/T01 item 25)', () => {
    const SCOPE = 'plans/kyto-target-scope.md', ADR = 'docs/decisions/0039-kyto-form-families-and-cm5-platform.md';
    const items = [
      { id: 'scope:kyto:HIL 的 CM5 板型', name: 'HIL 的 CM5 板型', project: 'kyto', src: at(SCOPE, 2) },
      { id: 'scope:kyto:CM5 载板首版', name: 'CM5 载板首版', project: 'kyto', src: at(SCOPE, 3) },
    ];
    const shards = {
      'plans-0': { [SCOPE]: ['| 条目 | 内容 |', '| HIL 的 CM5 板型 | CM5 上的 HIL |', '| CM5 载板首版 | 前提：kyto「HIL 的 CM5 板型」；kyto「CM5 载板首版」另测 |'].join('\n') },
      'adr-0': { [ADR]: [
        '- 关系：kyto「HIL 的 CM5 板型」与 kyto 目标全集 0.2「HIL 的 CM5 板型」同在一行；kyto「不存在的条目」不是条目。',
        // Without its project, or with another one's, 「名称」 is text (R01, 0.2's C00): no backlink.
        '「CM5 载板首版」；krepi「CM5 载板首版」。',
        '[kyto「CM5 载板首版」](x.md)、kyto「HIL 的 CM5 板型」「CM5 载板首版」。',
      ].join('\n') },
    };
    expect(scopeNameMentions(shards, items)).toEqual({
      'scope:kyto:CM5 载板首版': [{ from: ADR, line: 3 }],
      'scope:kyto:HIL 的 CM5 板型': [{ from: ADR, line: 1 }, { from: ADR, line: 3 }, { from: SCOPE, line: 3 }],
    });
  });

  it('merges and summarises diagnostics', () => {
    const d = (level: Diagnostic['level'], code: string, message = 'm'): Diagnostic => ({ level, code, message, src: at('a.md', 1) });
    const merged = mergeDiagnostics([[d('info', 'b'), d('error', 'a')], [d('info', 'b'), d('info', 'b', 'other')]]);
    expect(merged).toHaveLength(3);
    expect(diagnosticSummary(merged)).toEqual(['error a: 1', 'info b: 2']);
  });

  it('assigns component PRs to the task whose note names them, else to the earliest implementation record', () => {
    const prs = new Map([['krepi#5', pr('krepi#5')], ['krepi#6', pr('krepi#6')], ['casxi-build#300', pr('casxi-build#300')]]);
    const notes = noteOwners([
      { id: 'krepi/0.1/F00/T01', project: 'krepi', note: 'D1 已勾选；krepi #5 `abc1234`、#6 `def5678`；见 [记录](../history/x.md#5)' },
      { id: 'krepi/0.1/F00/T02', project: 'krepi', note: '依赖 #6 的合并' },
    ], id => prs.get(id), p => p);
    expect([...notes]).toEqual([['krepi#5', 'krepi/0.1/F00/T01']]);   // #6 is named by two notes
    const owners = prOwners([
      record('r/late.md', { task: 'krepi/0.1/F00/T03', prs: ['krepi#6'], addedAt: '2026-11-02T10:00:00-08:00', day: '2026-11-02' }),
      record('r/early.md', { task: 'krepi/0.1/F00/T02', prs: ['krepi#6', 'casxi-build#300'], addedAt: '2026-11-01T10:00:00-07:00', day: '2026-11-01' }),
      record('r/start.md', { task: 'krepi/0.1/F00/T04', recordKind: 'start', prs: ['krepi#6'], addedAt: '2026-10-01T10:00:00-07:00', day: '2026-10-01' }),
    ], id => prs.get(id), notes);
    expect(owners.get('krepi#5')).toBe('krepi/0.1/F00/T01');
    expect(owners.get('krepi#6')).toBe('krepi/0.1/F00/T02');
    expect(owners.has('casxi-build#300')).toBe(false);
  });

  it('builds search documents per entity, merged with the document text', () => {
    expect(searchPlain('见 [记录](../x.md)、`krepi/0.1/F00/T01`<br>**粗体** $x$')).toBe('见 记录、 krepi/0.1/F00/T01 粗体 x');
    const t = task(1);
    const docs = buildSearchDocs([t, criterion(t.id, 'D1'), record('progress/history/krepi/r.md')], [
      { id: 'progress/history/krepi/r.md', kind: 'record', title: 'r', text: '记录正文' },
      { id: 'plans/x.md', kind: 'doc', title: 'x', text: '计划正文' },
    ]);
    // A criterion is searched as part of its task.
    expect(docs.find(d => d.id === t.id)!.text.split(' ')).toEqual(expect.arrayContaining(['criterion', 'd1']));
    expect(docs.some(d => d.kind === 'criterion')).toBe(false);
    expect(docs.find(d => d.id === 'progress/history/krepi/r.md')!.text).toContain('记录正文');
    expect(docs.map(d => d.id)).toContain('plans/x.md');
  });
});

describe('join', () => {
  const T0 = 'krepi/0.1/F00/T00', T1 = 'krepi/0.1/F00/T01', T2 = 'krepi/0.1/F00/T02', T3 = 'krepi/0.1/F00/T03';
  const START = 'progress/history/krepi/2026-11-01-f00-t01-start.md';
  const BATCH1 = 'progress/history/krepi/2026-11-02-f00-t01-batch1.md';
  const CLOSE = 'progress/history/krepi/2026-11-03-f00-t01-close.md';
  const ADR_PATH = 'docs/decisions/0042-demo.md';

  const base = () => {
    const tasks = [
      task(0, { work: 'COMPLETE' }),
      task(1),
      task(2, { deps: [T0] }),
      task(3, { deps: [T1] }),
    ];
    const crit = tasks.flatMap(t => t.criteria.map(c => criterion(t.id, c.split('#')[1])));
    return input({
      plans: [
        project({ versions: ['krepi@0.1'], currentVersion: 'krepi@0.1' }),
        // The frozen System: its findings (DS-) and decisions are archived namespaces (lib/vocab.ts).
        project({ id: 'system', project: 'system', title: 'system', displayName: 'casxi · System', state: 'frozen', repo: { owner: 'erthoaers', name: 'casxi-system' } }),
        version({ checkpoints: ['krepi@v0.1.0'] }),
        { id: 'krepi@v0.1.0', kind: 'checkpoint', title: 'v0.1.0', project: 'krepi', version: 'krepi@0.1', tag: 'v0.1.0', order: 0, tasks: tasks.map(t => t.id), src: at(PLAN, 3) } satisfies Checkpoint,
        milestone({ tasks: tasks.map(t => t.id) }),
        ...tasks, ...crit,
        { id: 'R03', kind: 'stage', title: 'R03', key: 'R03', goal: '', start: '', acceptance: '', work: 'PLANNED', result: 'NOT RUN', evidence: '', versions: [], src: at('plans/roadmap.md', 9) } satisfies Stage,
      ],
      planEdges: [
        { from: T2, to: T0, kind: 'depends', structured: true },
        { from: T3, to: 'system/M17/T03', kind: 'handoff', structured: false },
      ],
      status: {
        [T0]: status(T0, { work: 'COMPLETE', result: 'PASS' }),
        [T1]: status(T1, { work: 'COMPLETE', result: 'PASS', note: 'D1、D2 已勾选；krepi #5 `abc1234`；KD-02 新登记', findingEvents: [{ finding: 'KD-02', event: 'registered' }] }),
        [T2]: status(T2, { work: 'IN PROGRESS' }),
        [T3]: status(T3),
        'krepi/0.1/F00': status('krepi/0.1/F00', { work: 'IN PROGRESS' }),
      },
      next: [next(T2, 1, true), next(T3, 2, false)],
      stages: [{ key: 'R03', name: '串口计算器', work: 'IN PROGRESS', result: 'NOT RUN', evidence: '联合证据', links: [], src: at('progress/README.md', 29) }],
      checkpoints: { 'krepi@v0.1.0': { id: 'krepi@v0.1.0', project: 'krepi', version: 'krepi@0.1', tag: 'v0.1.0', order: 0, tagged: false, tagCell: '未打', records: [], src: at(PAGE, 60) } },
      statusEntities: [
        finding('KD-01', { sourceTask: T0 }),
        finding('KD-02'),
        finding('KD-03'),
        finding('KD-04', { addedIn: undefined }),
        // A 来源 cell naming a PR, added by the same PR as KD-04 (whose one task would be inferred).
        finding('KD-05', { addedIn: undefined, sourcePr: 'casxi-build#101', sourceText: '`casxi-build#101`' }),
        { id: 'OD-K01', kind: 'owner-decision', title: 'Q', project: 'krepi', number: 'OD-K01', question: 'Q', concerns: '', tasks: [], state: 'decided', present: false, stateSource: 'prose', src: at(PAGE, 120) } satisfies OwnerDecisionX,
      ],
      registerTimes: {
        'KD-01': { kind: 'finding', addedIn: when('2026-11-01T09:00:00-07:00', SHA, 'casxi-build#100'), states: [{ ...when('2026-11-01T09:00:00-07:00'), state: 'open' }] },
        'KD-04': { kind: 'finding', addedIn: when('2026-11-02T09:00:00-08:00', SHA, 'casxi-build#101'), states: [{ ...when('2026-11-02T09:00:00-08:00'), state: 'open' }] },
        'KD-05': { kind: 'finding', addedIn: when('2026-11-02T09:00:00-08:00', SHA, 'casxi-build#101'), states: [{ ...when('2026-11-02T09:00:00-08:00'), state: 'open' }] },
        'KD-09': {
          kind: 'finding', page: PAGE, addedIn: when('2026-11-01T09:00:00-07:00', SHA, 'casxi-build#100'), removedIn: when('2026-11-04T09:00:00-08:00', SHA, 'casxi-build#103'),
          states: [{ ...when('2026-11-01T09:00:00-07:00'), state: 'absorbed' }, { ...when('2026-11-04T09:00:00-08:00'), state: 'deleted' }],
        },
        'KD-10': {
          kind: 'finding', page: PAGE, addedIn: when('2026-11-01T09:00:00-07:00', SHA, 'casxi-build#100'), removedIn: when('2026-11-04T09:00:00-08:00', SHA, 'casxi-build#103'),
          states: [{ ...when('2026-11-01T09:00:00-07:00'), state: 'open' }, { ...when('2026-11-04T09:00:00-08:00'), state: 'deleted' }],
        },
        'OD-K01': { kind: 'owner-decision', page: PAGE, addedIn: when('2026-10-30T09:00:00-07:00'), removedIn: when('2026-11-03T09:00:00-08:00', SHA, 'casxi-build#102'), states: [] },
        'DS-01': { kind: 'finding', page: 'progress/archive/system.md', states: [] },
      },
      history: { findings: [finding('KD-09', { present: true, src: at(PAGE, 91) }), finding('KD-10', { present: true })], ownerDecisions: [] },
      statusHistory: {
        [T0]: [
          { t: '2026-10-30T10:00:00-07:00', commit: SHA, work: 'PLANNED', result: 'NOT RUN' },
          { t: '2026-10-31T10:00:00-07:00', commit: SHA, work: 'IN PROGRESS', result: 'NOT RUN' },
          { t: '2026-11-01T10:00:00-07:00', commit: SHA, work: 'COMPLETE', result: 'PASS' },
        ],
      },
      records: [
        record(START, { recordKind: 'start', task: T1, tasks: [T1], day: '2026-11-01', prs: ['krepi#4'], addedBy: 'casxi-build#110', addedAt: '2026-11-01T12:00:00-07:00', denominators: { D2: { total: 16, text: '16 项' } } }),
        record(BATCH1, { task: T1, tasks: [T1], day: '2026-11-02', batch: 1, checked: ['D1'], progress: { D2: '8/16' }, prs: ['krepi#5', 'krepi#0'], addedBy: 'casxi-build#111', addedAt: '2026-11-02T12:00:00-08:00', findings: ['KD-03'], artifacts: [{ repo: 'krepi', path: 'verification/open.json' }] }),
        record(CLOSE, { recordKind: 'close', task: T1, tasks: [T1], day: '2026-11-03', batch: 2, checked: ['D2'], closes: true, prs: ['krepi#5', 'krepi#6'], merges: ['krepi@abc1234'], addedBy: 'casxi-build#112', addedAt: '2026-11-03T12:00:00-08:00', adrs: ['ADR-0042'], artifacts: [{ repo: 'krepi', path: 'verification/open.json' }] }),
        record('progress/history/krepi/2026-11-04-f00-t03-directive.md', { recordKind: 'directive', task: T3, tasks: [T3], day: '2026-11-04', checked: ['D1'] }),
        record('progress/history/krepi/2026-11-01-f00-t02-batch1.md', { task: T2, tasks: [T2], day: '2026-11-01', batch: 1, prs: ['krepi#5'], addedAt: '2026-11-01T08:00:00-07:00' }),
        record('progress/history/krepi/2026-11-03-plan-change.md', { recordKind: 'plan-change', tasks: [T1, T3], day: '2026-11-03', addedBy: 'casxi-build#102', addedAt: '2026-11-03T09:00:00-08:00', resolves: ['OD-K01'] }),
        { ...doc('docs/proposals/demo.md'), contentShard: '', proposal: { family: 'other', tasks: [], criteria: [] } } as Doc,
      ],
      docs: [
        doc(START, 'record'), doc(BATCH1, 'record'), doc(CLOSE, 'record'), doc('progress/history/krepi/2026-11-03-plan-change.md', 'record'),
        doc(ADR_PATH, 'adr', { headings: [{ depth: 1, text: 'ADR-0042', anchor: 'adr-0042', line: 1 }] }),
        doc('docs/proposals/demo.md', 'doc', { contentShard: 'docs-proposals-0' }),
        doc('plans/demo.md'),
      ],
      shards: { 'misc-0': { [ADR_PATH]: '# ADR-0042', [START]: 'start', [BATCH1]: 'b1', [CLOSE]: 'close', 'progress/history/krepi/2026-11-03-plan-change.md': 'pc', 'plans/demo.md': 'plan' }, 'docs-proposals-0': { 'docs/proposals/demo.md': 'p' } },
      backlinks: { 'KD-02': [{ from: ADR_PATH, line: 3 }, { from: 'plans/demo.md', line: 1 }], 'system/M01': [{ from: 'plans/demo.md', line: 2 }] },
      adrs: [adr(42, { path: ADR_PATH, src: at(ADR_PATH, 1), delivers: [`${T3}#D1`], concludes: ['OD-K01'], basis: ['docs/proposals/demo.md'], pr: 'casxi-build#102' })],
      components: [
        pr('krepi#4', { mergedAt: '2026-10-31T10:00:00-07:00' }),
        pr('krepi#5', { mergedAt: '2026-11-02T10:00:00-08:00', mergeCommit: 'abc1234abc1234abc1234abc1234abc1234abc12', title: 'impl' }),
        pr('krepi#6', { mergedAt: '2026-11-03T10:00:00-08:00' }),
        { id: 'tag:krepi/v0.1.0', kind: 'tag', title: 'krepi v0.1.0', repo: 'krepi', name: 'v0.1.0', sha: 'f'.repeat(40), t: '2026-11-04T10:00:00-08:00', url: '' } satisfies Tag,
      ],
      timelineEntities: [
        pr('casxi-build#100', { mergedAt: '2026-11-01T09:00:00-07:00', tasks: [T0] }),
        pr('casxi-build#110', { mergedAt: '2026-11-01T12:00:00-07:00', tasks: [] }),
        pr('casxi-build#111', { mergedAt: '2026-11-02T12:00:00-08:00' }),
        pr('casxi-build#112', { mergedAt: '2026-11-03T12:00:00-08:00' }),
        pr('casxi-build#101', { mergedAt: '2026-11-02T09:00:00-08:00', tasks: [T2] }),
        pr('casxi-build#102', { mergedAt: '2026-11-03T09:00:00-08:00' }),
      ],
    });
  };

  it('puts status, history, records, batches and criteria onto tasks', () => {
    const out = join(base());
    const e = byId(out);
    const t1 = e.get(T1) as Task;
    expect(t1).toMatchObject({ work: 'COMPLETE', result: 'PASS', started: '2026-11-01', closed: '2026-11-03' });
    expect(t1.records).toEqual([START, BATCH1, 'progress/history/krepi/2026-11-03-plan-change.md', CLOSE]);
    // krepi#0 is not a PR; krepi#4 is named by the start record only (a baseline).
    expect(t1.batches.map(b => [b.n, b.kind, b.checked, b.prs])).toEqual([[1, 'batch', ['D1'], ['krepi#5']], [2, 'close', ['D2'], ['krepi#5', 'krepi#6']]]);
    expect(t1.prs).toEqual(['casxi-build#110', 'krepi#5', 'casxi-build#111', 'casxi-build#102', 'krepi#6', 'casxi-build#112']);
    // T2's batch record names krepi#5 in passing; the PR stays T1's (its status note names it).
    expect((e.get(T2) as Task).prs).toEqual(['casxi-build#101']);
    expect((e.get(T2) as Task).batches[0].prs).toEqual([]);
    expect(t1.adrs).toEqual(['ADR-0042']);
    expect(t1.artifacts).toEqual([{ repo: 'krepi', path: 'verification/open.json' }]);
    expect(t1.findingEvents).toEqual([{ finding: 'KD-02', event: 'registered' }]);
    const d1 = e.get(`${T1}#D1`) as Criterion, d2 = e.get(`${T1}#D2`) as Criterion;
    expect(d1.checked).toEqual({ batch: 1, record: BATCH1, day: '2026-11-02', prs: ['krepi#5'] });
    expect(d2.checked?.batch).toBe(2);
    expect(d2.progress).toEqual([{ record: BATCH1, batch: 1, done: 8, total: 16, day: '2026-11-02' }]);
    expect(d2.denominator).toEqual({ total: 16, text: '16 项', record: START });
    // A criterion ticked outside a numbered batch (directive record): checked without a batch number.
    expect((e.get(`${T3}#D1`) as Criterion).checked).toEqual({ record: 'progress/history/krepi/2026-11-04-f00-t03-directive.md', day: '2026-11-04', prs: [], via: 'record-line', confidence: 'high' });
    expect((e.get(T3) as Task).batches).toEqual([]);
    // started/closed from the status history when there are no records.
    expect(e.get(T0)).toMatchObject({ started: '2026-10-31', closed: '2026-11-01' });
    expect((e.get(T0) as Task).statusHistory).toHaveLength(3);
    expect(e.get('krepi/0.1/F00')).toMatchObject({ work: 'IN PROGRESS', counts: { total: 4, complete: 2, inProgress: 1, blocked: 0, planned: 1 } });
    expect(e.get('R03')).toMatchObject({ work: 'IN PROGRESS', evidence: '联合证据' });
    // Component PRs get their tasks and records from the records.
    expect(e.get('krepi#5')).toMatchObject({ tasks: [T1], records: ['progress/history/krepi/2026-11-01-f00-t02-batch1.md', BATCH1, CLOSE] });
    expect((e.get('casxi-build#111') as PullRequest).tasks).toEqual([T1]);
  });

  it('computes active slots and cross-checks 下一步', () => {
    const out = join(base());
    const e = byId(out);
    // Runnable in queue order: T1 is COMPLETE, T2 IN PROGRESS (deps complete), T3 (dep T1 complete).
    expect(e.get(T2)).toMatchObject({ active: true, activeComputed: true, next: { ordinal: 1, tags: ['活动'] } });
    expect((e.get(T2) as Task).activeLabel).toContain(T2);
    // 下一步 says T3 is not in a slot; TS-17 says it is: the flag wins, with a warning.
    expect(e.get(T3)).toMatchObject({ active: false, activeComputed: true });
    expect(out.core.diagnostics.filter(d => d.code === 'active-slot-mismatch').map(d => d.message)).toEqual([expect.stringContaining(T3)]);
  });

  it('joins findings: sources, register times and rows that exist only in git history', () => {
    const out = join(base());
    const e = byId(out);
    expect(e.get('KD-01')).toMatchObject({ sourceTask: T0, sourceFrom: 'status', addedIn: { pr: 'casxi-build#100' }, present: true });
    expect(e.get('KD-02')).toMatchObject({ sourceTask: T1, sourceFrom: 'note' });
    expect(e.get('KD-03')).toMatchObject({ sourceTask: T1, sourceFrom: 'record', sourceRecord: BATCH1 });
    expect(e.get('KD-04')).toMatchObject({ sourceTask: T2, sourceFrom: 'pr' });
    // The row states its source as a PR: no task is inferred from that PR.
    expect(e.get('KD-05')).toMatchObject({ sourcePr: 'casxi-build#101', sourceFrom: 'status' });
    expect((e.get('KD-05') as Finding).sourceTask).toBeUndefined();
    expect((e.get(T1) as Task).findings).toEqual(['KD-02', 'KD-03']);
    // Deleted rows: state from the last state before the deletion, else resolved.
    expect(e.get('KD-09')).toMatchObject({ present: false, state: 'absorbed', stateSource: 'deleted', removedIn: { pr: 'casxi-build#103' }, src: { line: 91 } });
    expect(e.get('KD-10')).toMatchObject({ present: false, state: 'resolved', stateSource: 'deleted' });
    expect(e.has('DS-01')).toBe(false);
    expect(out.core.diagnostics.some(d => d.code === 'join-archived-register')).toBe(true);
  });

  it('joins owner decisions with the ADRs and records that decided them', () => {
    const e = byId(join(base()));
    // ADR-0042 concludes it and was added by the PR that removed the row; the plan-change record
    // added by that PR resolves it.
    expect((e.get('OD-K01') as OwnerDecisionX).decidedBy).toEqual(['ADR-0042', 'progress/history/krepi/2026-11-03-plan-change.md']);
    expect(e.get('OD-K01')).toMatchObject({ state: 'decided', removedIn: { pr: 'casxi-build#102' } });
  });

  it('keeps one entity per document: ADRs by ADR id with the doc fields, records and proposals by path', () => {
    const out = join(base());
    const e = byId(out);
    expect(e.has(ADR_PATH)).toBe(false);
    expect(e.get('ADR-0042')).toMatchObject({ kind: 'adr', path: ADR_PATH, contentShard: 'misc-0', docKind: 'adr', headings: [{ anchor: 'adr-0042' }] });
    expect(out.shards['misc-0']['ADR-0042']).toBe('# ADR-0042');
    expect(out.shards['misc-0'][ADR_PATH]).toBeUndefined();
    expect(e.get(START)).toMatchObject({ kind: 'record', recordKind: 'start', path: START, contentShard: 'misc-0', created: { commit: SHA } });
    expect(e.get('docs/proposals/demo.md')).toMatchObject({ kind: 'doc', contentShard: 'docs-proposals-0' });
    // decided_by is the proposal's front matter; an ADR whose basis is the proposal does not fill it in (0.2's DD-168).
    expect((e.get('docs/proposals/demo.md') as Doc).proposal?.decidedBy).toBeUndefined();
    expect(out.core.entities.filter(x => x.kind === 'doc').every(x => (x as Doc).contentShard)).toBe(true);
    // Backlinks are re-keyed to the ADR id; mentions of ids that are not entities are dropped.
    expect(out.backlinks['KD-02']).toEqual([{ from: 'ADR-0042', line: 3 }, { from: 'plans/demo.md', line: 1 }]);
    expect(out.backlinks['system/M01']).toBeUndefined();
  });

  it('derives version phase, counts and tags, checkpoint counts', () => {
    const inp = base();
    let e = byId(join(inp));
    expect(e.get('krepi@0.1')).toMatchObject({ phase: 'active', counts: { total: 4, complete: 2 } });
    expect(e.get('krepi@v0.1.0')).toMatchObject({ counts: { total: 4, complete: 2 } });
    expect((e.get('krepi@0.1') as Version).tag).toBe('tag:krepi/v0.1.0');
    // Everything complete and the checkpoint tagged: done.
    for (const s of Object.values(inp.status.status)) if (s.kind === 'task') s.work = 'COMPLETE';
    inp.status.checkpoints['krepi@v0.1.0'] = { ...inp.status.checkpoints['krepi@v0.1.0'], tagged: true, sha: 'fffffff', day: '2026-11-04', records: [CLOSE] };
    e = byId(join(inp));
    expect(e.get('krepi@0.1')).toMatchObject({ phase: 'done' });
    expect(e.get('krepi@v0.1.0')).toMatchObject({ tagged: { sha: 'f'.repeat(40), day: '2026-11-04', entity: 'tag:krepi/v0.1.0' }, receiptRecords: [CLOSE] });
    // Frozen projects: frozen.
    (inp.plans.entities[0] as Project).state = 'frozen';
    expect(byId(join(inp)).get('krepi@0.1')).toMatchObject({ phase: 'frozen' });
  });

  it('cleans edges, adds ADR edges and commits, and merges diagnostics', () => {
    const out = join(base());
    const kinds = out.core.edges.map(x => `${x.kind}:${x.from}>${x.to}`);
    expect(kinds).toContain(`depends:${T2}>${T0}`);
    expect(kinds).toContain(`delivers:ADR-0042>${T3}#D1`);
    expect(kinds).toContain('concludes:ADR-0042>OD-K01');
    expect(kinds).toContain('basis:ADR-0042>docs/proposals/demo.md');
    expect(kinds.some(k => k.startsWith('handoff'))).toBe(false);
    expect(out.core.diagnostics.find(d => d.code === 'join-edge-dropped')!.message).toMatch(/^1 handoff edges/);
    // The merge commit a record names becomes a Commit entity linked to its PR.
    expect(byId(out).get('krepi@abc1234')).toMatchObject({ kind: 'commit', pr: 'krepi#5', sha: 'abc1234abc1234abc1234abc1234abc1234abc12', title: 'impl' });
    expect(out.searchDocs.find(d => d.id === 'ADR-0042')).toBeDefined();
    const ids = out.core.entities.map(x => x.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('ticks outside criteria lines, findings by section, frozen versions', () => {
  const T0 = 'krepi/0.1/F00/T00', T1 = 'krepi/0.1/F00/T01';
  const START = 'progress/history/krepi/2026-11-03-f00-t00-start.md';
  const CLOSE = 'progress/history/krepi/2026-11-03-f00-t00-close.md';
  const DECIDE = 'progress/history/krepi/2026-11-05-f00-decisions.md';
  const tick = (task: string, keys: string[], from: 'section-line' | 'start-results' | 'line-note' | 'close-summary', inStart = false) => ({
    task, keys, line: 3, in: inStart ? 'start' as const : 'this' as const, from,
    confidence: from === 'section-line' ? 'high' as const : from === 'close-summary' ? 'low' as const : 'medium' as const,
  });
  const make = () => {
    const tasks = [
      task(0, { work: 'COMPLETE', criteria: [`${T0}#D1`, `${T0}#D2`, `${T0}#D3`, `${T0}#D4`] }),
      task(1, { work: 'COMPLETE', criteria: [`${T1}#D1`, `${T1}#D2`] }),
    ];
    return input({
      plans: [
        project({ versions: ['krepi@0.1'] }), version(), milestone({ tasks: tasks.map(t => t.id) }), ...tasks,
        ...tasks.flatMap(t => t.criteria.map(c => criterion(t.id, c.split('#')[1]))),
        // A frozen version (an archived stage plan) and its task.
        version({ id: 'cas@0.5', project: 'cas', version: '0.5', phase: 'frozen', milestones: ['cas/0.5/F00'], plan: 'plans/archive/cas-0.5.md' }),
        milestone({ id: 'cas/0.5/F00', project: 'cas', version: 'cas@0.5', tasks: ['cas/0.5/F00/T00'] }),
        task(0, { id: 'cas/0.5/F00/T00', project: 'cas', version: 'cas@0.5', milestone: 'cas/0.5/F00', criteria: [], queue: 1 }),
        project({ id: 'cas', project: 'cas', title: 'cas', state: 'frozen', versions: [] }),
        project({ id: 'system', project: 'system', title: 'system', state: 'archived', versions: [] }),
      ],
      status: {
        [T0]: status(T0, { work: 'COMPLETE', result: 'PASS' }), [T1]: status(T1, { work: 'COMPLETE', result: 'PASS' }),
        'krepi/0.1/F00': status('krepi/0.1/F00', { work: 'COMPLETE', result: 'PASS' }),
      },
      statusEntities: [finding('KD-17'), finding('KD-23'), finding('KD-30')],
      records: [
        record(START, { recordKind: 'start', task: T0, tasks: [T0], day: '2026-11-03', addedBy: 'casxi-build#162', extra: { ticks: [tick(T0, ['D2', 'D3'], 'start-results')] } }),
        record(CLOSE, {
          recordKind: 'close', task: T0, tasks: [T0], day: '2026-11-03', batch: 1, checked: ['D1'], closes: true, addedBy: 'casxi-build#163',
          extra: { ticks: [tick(T0, ['D2', 'D3', 'D4'], 'line-note', true), tick(T0, ['D1', 'D2', 'D3', 'D4'], 'close-summary')] },
        }),
        record(DECIDE, {
          recordKind: 'decision', task: 'krepi/0.1/F00', tasks: ['krepi/0.1/F00', T0, T1], day: '2026-11-05', addedBy: 'casxi-build#179',
          findings: ['KD-17', 'KD-23', 'KD-30'], extra: { ticks: [tick(T1, ['D1', 'D2'], 'section-line')], findingTasks: { 'KD-17': T1, 'KD-23': T0 } },
        }),
      ],
      timelineEntities: [pr('casxi-build#179', { mergedAt: '2026-11-05T10:00:00-08:00' })],
    });
  };

  it('ticks criteria from start results, line notes and task sections, with how they were read', () => {
    const e = byId(join(make()));
    const check = (id: string) => (e.get(id) as Criterion).checked as CriterionCheck | undefined;
    expect(check(`${T0}#D1`)).toEqual({ batch: 1, record: CLOSE, day: '2026-11-03', prs: [] });
    expect(check(`${T0}#D2`)).toEqual({ record: START, day: '2026-11-03', prs: ['casxi-build#162'], via: 'start-results', confidence: 'medium' });
    // Only the close record says D4 was ticked at start: the start record, stated in the close record.
    expect(check(`${T0}#D4`)).toEqual({ record: START, day: '2026-11-03', prs: ['casxi-build#162'], via: 'line-note', confidence: 'medium', statedIn: CLOSE });
    expect(check(`${T1}#D1`)).toEqual({ record: DECIDE, day: '2026-11-05', prs: ['casxi-build#179'], via: 'section-line', confidence: 'high' });
    expect(check(`${T1}#D2`)?.via).toBe('section-line');
  });

  it('falls back to a closing record\'s summary last, with low confidence', () => {
    const inp = make();
    const close = inp.records.entities.find(r => r.id === CLOSE) as ParsedRecord;
    close.extra.ticks = [tick(T0, ['D1', 'D2', 'D3', 'D4'], 'close-summary')];
    inp.records.entities = inp.records.entities.filter(r => r.id !== START);
    const c = byId(join(inp)).get(`${T0}#D3`) as Criterion;
    expect(c.checked).toEqual({ record: CLOSE, day: '2026-11-03', prs: [], via: 'close-summary', confidence: 'low' });
  });

  it('attributes findings to the task of the section that registers them, and keeps the record', () => {
    const e = byId(join(make()));
    expect(e.get('KD-17')).toMatchObject({ sourceTask: T1, sourceFrom: 'record', sourceRecord: DECIDE });
    expect(e.get('KD-23')).toMatchObject({ sourceTask: T0, sourceRecord: DECIDE });
    // No section and a milestone as the record's task: no source task, but the record.
    expect((e.get('KD-30') as Finding).sourceTask).toBeUndefined();
    expect(e.get('KD-30')).toMatchObject({ sourceRecord: DECIDE });
    expect((e.get(T1) as Task).findings).toEqual(['KD-17']);
  });

  it('gives frozen versions the archived status, without active slots or missing-status warnings', () => {
    const inp = make();
    inp.status.archived['cas/0.5/F00/T00'] = status('cas/0.5/F00/T00', { work: 'COMPLETE', result: 'PASS', page: 'progress/archive/cas-0.5.md' });
    const out = join(inp);
    const e = byId(out);
    expect(e.get('cas/0.5/F00/T00')).toMatchObject({ work: 'COMPLETE', result: 'PASS' });
    expect((e.get('cas/0.5/F00/T00') as Task).active).toBeUndefined();
    expect(e.get('cas@0.5')).toMatchObject({ phase: 'frozen', counts: { total: 1, complete: 1 } });
    expect(e.get('cas')).toMatchObject({ versions: ['cas@0.5'] });
    expect(out.core.diagnostics.filter(d => d.code === 'join-status-missing')).toEqual([]);
    expect(out.core.diagnostics.find(d => d.code === 'join-status-missing-archived')?.message).toMatch(/^1 tasks and milestones of frozen versions/);
  });

  it('points events about ids that are not entities at a stand-in, keeping the id', () => {
    const exists = (id: string) => ['cas@0.5', 'cas', 'system', 'kyto@0.1', 'kyto'].includes(id);
    expect(standIn('cas/0.5/F04/T09', exists)).toBe('cas@0.5');
    expect(standIn('cas/M00', exists)).toBe('cas');
    expect(standIn('system/M04/T00', exists)).toBe('system');
    expect(standIn('kyto/0.1/F00/T01', exists)).toBe('kyto@0.1');
    expect(standIn('kyma@0.1', exists)).toBeUndefined();
    expect(standIn('DS-01', exists, 'system')).toBe('system');
    const ev: ChangeEvent = { id: 'x', t: '2026-10-09T01:11:42-07:00', day: '2026-10-09', commit: SHA, kind: 'task-added', entity: 'system/M04/T00', title: '新增任务 system/M04/T00', project: 'system' };
    expect(retargetEvent(ev, exists)).toEqual({ ...ev, entity: 'system', subject: 'system/M04/T00' } satisfies ChangeEventX);
    expect(retargetEvent({ ...ev, entity: 'cas@0.5' }, exists)).toEqual({ ...ev, entity: 'cas@0.5' });
    // In the join: every event ends on an entity.
    const inp = make();
    inp.timeline.timeline.events = [ev, { ...ev, id: 'y', kind: 'version-instantiated', entity: 'cas@0.5', project: 'cas' }];
    const out = join(inp);
    expect(out.timeline.events.map(x => x.entity)).toEqual(['system', 'cas@0.5']);
    expect(out.core.diagnostics.find(d => d.code === 'join-event-stand-in')?.message).toMatch(/^1 change events are about 1 ids/);
  });

  it('reports dangling references by place and reason', () => {
    const exists = (id: string) => id === 'kyto@0.1';
    // System is frozen (Project.state): DS- and OD-NN are its archived namespaces.
    expect(['krepi#0', 'system/M17/T03', 'DS-01', 'kyto/0.1/F00/T01', 'KD-82', 'nothing'].map(id => missingReason(id, exists, new Set(['system']))))
      .toEqual(['pr', 'archived', 'archived', 'retired', 'unregistered', 'unknown']);
    const t = task(1, { deps: ['system/M17/T03'], prs: ['krepi#7'], findings: ['KD-99'], criteria: [] });
    const ds = checkReferences([project(), version({ milestones: [] }), t], [{ from: t.id, to: 'krepi/0.1/F09/T09', kind: 'depends', structured: true }],
      { commits: [], events: [{ id: 'e', t: '', day: '', commit: SHA, kind: 'task-status', entity: 'krepi/0.1/F00/T07', title: '' }], burnup: {} }, {});
    const lines = ds.map(d => `${d.level} ${d.message.replace(/, e\.g\. .*$/, '')}`);
    expect(lines).toEqual([
      'warning edge.depends: 1 retired ids of a version that exists (renumbered or never instantiated)',
      'warning event.task-status: 1 retired ids of a version that exists (renumbered or never instantiated)',
      'info task.deps: 1 ids of archived namespaces (system/…, cas/… before 0.5, DS-, OD-NN)',
      'info task.findings: 1 finding ids that never reached a status page register (registered and resolved in one PR)',
      'warning task.milestone: 1 retired ids of a version that exists (renumbered or never instantiated)',
      'info task.prs: 1 PRs that are not merged PR entities (closed probes, other repositories)',
    ]);
  });

  it('a record the export names for a decision and the commit read does not have is info, any other a warning (0.3\'s DD-429)', () => {
    const [LATER, GONE] = ['progress/history/krepi/2026-12-08-decision.md', 'progress/history/krepi/2026-12-01-gone.md'];
    const decision = (id: string, decidedBy: string[]) => ({
      id, kind: 'owner-decision', title: id, project: 'krepi', number: id, tasks: [], present: true, state: 'decided', stateSource: 'decided-table', decidedBy, src: at(PAGE, 30),
    }) as unknown as Entity;
    const said = (ods: Entity[], recorded?: ReadonlyMap<string, string>) => checkReferences([project(), ...ods], [], { commits: [], events: [], burnup: {} }, {}, recorded)
      .map(d => [d.level, d.message.replace(/ \(.*(?=, e\.g\. )/, '')]);
    // OD-K7's 记入 cell also links a record that is nowhere; OD-K8 names the same record, but the export does not say so
    const ods = [decision('OD-K7', [LATER, GONE]), decision('OD-K8', [LATER])];
    expect(said(ods, new Map([['OD-K7', LATER]]))).toEqual([
      ['info', `owner-decision.decidedBy: 1 records the export names, e.g. ${LATER}`],
      ['warning', `owner-decision.decidedBy: 2 ids that are not entities, e.g. ${GONE}, ${LATER}`],
    ]);
    expect(said(ods)).toEqual([['warning', `owner-decision.decidedBy: 2 ids that are not entities, e.g. ${LATER}, ${GONE}`]]);
  });
});

// ---------------------------------------------------------------------------------------------
// What each task produced: PRs per batch, ADRs, counters, budget, finding sources (the review's
// attribution findings: coverage-1/2, data-adrs-records-1–4, -6–9, -12, data-registers-8/9).

describe('attribution', () => {
  const T0 = 'krepi/0.1/F00/T00', T1 = 'krepi/0.1/F00/T01';
  const H = 'progress/history/krepi';
  const START = `${H}/2026-11-01-f00-t01-start.md`, B1 = `${H}/2026-11-02-f00-t01-batch1.md`, STOP = `${H}/2026-11-02-f00-t01-stop.md`;
  const CLOSE = `${H}/2026-11-03-f00-t01-close.md`, PLANNING = `${H}/2026-11-03-layout.md`, LATER = `${H}/2026-11-05-f00-t00-batch1.md`;
  const A40 = 'docs/decisions/0040-demo.md', A19 = 'docs/decisions/0019-demo.md', A36 = 'docs/decisions/0036-demo.md';

  const scenario = () => {
    const tasks = [task(0, { work: 'COMPLETE' }), task(1, { work: 'COMPLETE', budget: { raw: 'M；≤2 PR（ADR 与 krepi 文档各 1 个）', prLimit: 2 }, criteria: [`${T1}#D1`, `${T1}#D2`, `${T1}#D3`] })];
    const crit = [criterion(T0, 'D1'), criterion(T0, 'D2'), criterion(T1, 'D1'), criterion(T1, 'D2'), criterion(T1, 'D3')];
    return input({
      plans: [project({ versions: ['krepi@0.1'] }), version(), milestone({ tasks: tasks.map(t => t.id) }), ...tasks, ...crit],
      status: { [T0]: status(T0, { work: 'COMPLETE', result: 'PASS' }), [T1]: status(T1, { work: 'COMPLETE', result: 'PASS' }) },
      statusEntities: [
        // KD-25: the row came with #180; a later record of another task lists it while resolving it.
        finding('KD-25', { present: false }),
        // KD-71: the 来源 cell links another record first; the record of the adding PR registers it.
        finding('KD-71', { sourceRecord: PLANNING }),
      ],
      registerTimes: {
        'KD-25': { kind: 'finding', addedIn: when('2026-11-01T13:00:00-07:00', SHA, 'casxi-build#110'), states: [] },
        'KD-71': { kind: 'finding', addedIn: when('2026-11-03T12:00:00-08:00', SHA, 'casxi-build#112'), states: [] },
      },
      records: [
        record(START, {
          recordKind: 'start', task: T1, tasks: [T1], day: '2026-11-01', prs: ['casxi-build#110'], mentionedPrs: ['casxi-build#99', 'krepi#3'],
          extra: { selfPr: true }, citedAdrs: ['ADR-0040', 'ADR-0036'], addedBy: 'casxi-build#110', addedAt: '2026-11-01T13:00:00-07:00',
          denominators: { D1: { total: 93, counts: [93, 7] }, D2: { total: 9, counts: [9, 2] }, D3: { total: 28, counts: [28, 22] } },
        }),
        // Batch 1 is delivered by its own casxi-build PR ("本 PR 中的 ADR"); its counters: one keyed to
        // the wrong criterion, one loose, two on one criterion.
        record(B1, {
          task: T1, tasks: [T1], day: '2026-11-02', batch: 1, checked: ['D1'], prs: ['casxi-build#111'], extra: { selfPr: true },
          progress: { D2: '9/93', D3: '7/28、1/4' }, looseProgress: ['9/9'], addedBy: 'casxi-build#111', addedAt: '2026-11-02T12:00:00-08:00',
        }),
        // The stop of batch 2 came before the close numbered 2 on the same day.
        record(CLOSE, {
          recordKind: 'close', task: T1, tasks: [T1], day: '2026-11-03', batch: 2, checked: ['D2', 'D3'], closes: true, prs: ['krepi#5'], mentionedPrs: ['casxi-build#111'],
          findings: ['KD-71'], addedBy: 'casxi-build#112', addedAt: '2026-11-03T12:00:00-08:00',
          budgetStated: { used: 2, limit: 2, text: '这是预算 2 个 PR 中的第 2 个' },
        }),
        record(STOP, { recordKind: 'stop', task: T1, tasks: [T1], day: '2026-11-03', batch: 2, addedBy: 'casxi-build#113', addedAt: '2026-11-03T08:00:00-08:00', adrs: ['ADR-0036'] }),
        // A planning record that leaves T0 alone has no task; its ADR is its own.
        record(PLANNING, { recordKind: 'decision', tasks: [], day: '2026-11-03', citedAdrs: ['ADR-0019'], addedBy: 'casxi-build#114', addedAt: '2026-11-03T13:00:00-08:00' }),
        record(LATER, { task: T0, tasks: [T0], day: '2026-11-05', batch: 1, checked: ['D1', 'D2'], findings: ['KD-25'], resolves: ['KD-25'], addedBy: 'casxi-build#115', addedAt: '2026-11-05T12:00:00-08:00' }),
        record(`${H}/2026-11-01-security-page.md`, { recordKind: 'plan-change', task: T1, tasks: [T1], day: '2026-11-01', addedBy: 'casxi-build#110', addedAt: '2026-11-01T13:00:00-07:00' }),
      ],
      backlinks: { 'KD-25': [{ from: `${H}/2026-11-01-security-page.md`, line: 5 }] },
      adrs: [
        adr(40, { path: A40, pr: 'casxi-build#110', statusText: `已采纳。本 ADR 与 \`${T1}\` 的开工记录在同一个 PR 中提交。` }),
        adr(19, { path: A19, pr: 'casxi-build#114' }),
        adr(36, { path: A36, pr: 'casxi-build#90', basisDocs: ['docs/decisions/', 'docs/proposals/demo.md'] }),
        adr(38, { pr: 'casxi-build#111', delivers: [`${T1}#D1`] }),
      ],
      components: [pr('krepi#5', { mergedAt: '2026-11-03T10:00:00-08:00' }), pr('krepi#3', { mergedAt: '2026-10-30T10:00:00-08:00' })],
      timelineEntities: ['casxi-build#110', 'casxi-build#111', 'casxi-build#112', 'casxi-build#113', 'casxi-build#114', 'casxi-build#115'].map((id, i) => pr(id, { mergedAt: `2026-11-0${i + 1}T12:00:00-08:00` })),
    });
  };

  it('takes batch PRs from the records\' own PRs (本 PR included), keeps mentions apart and orders a stop before its close', () => {
    const e = byId(join(scenario()));
    const t = e.get(T1) as Task;
    expect(t.batches.map(b => [b.n, b.kind, b.prs])).toEqual([[1, 'batch', ['casxi-build#111']], [2, 'stop', []], [2, 'close', ['krepi#5']]]);
    expect((e.get(`${T1}#D1`) as Criterion).checked).toMatchObject({ batch: 1, prs: ['casxi-build#111'] });
    expect((e.get(`${T1}#D2`) as Criterion).checked).toMatchObject({ batch: 2, prs: ['krepi#5'] });
    // A component PR still lists the records that only mention it.
    expect((e.get('krepi#3') as PullRequest).records).toEqual([START]);
  });

  it('credits a task with the ADRs its records give and those that deliver one of its criteria; not citations, nor ADRs of the same PR', () => {
    const out = join(scenario());
    const e = byId(out);
    const t = e.get(T1) as Task;
    expect(t.adrs).toEqual(['ADR-0036', 'ADR-0038', 'ADR-0040']);
    expect(t.adrLinks).toEqual([
      { adr: 'ADR-0036', via: ['record'], record: STOP },
      // Added with batch 1 but naming no task: credited by its 交付 only.
      { adr: 'ADR-0038', via: ['delivers'] },
      { adr: 'ADR-0040', via: ['record'], record: START },
    ]);
    // ADR-0040 is cited by the start record and added by the same PR: introduced there. ADR-0036 stays a citation.
    expect(e.get(START)).toMatchObject({ adrs: ['ADR-0040'], citedAdrs: ['ADR-0036'] });
    expect(e.get(PLANNING)).toMatchObject({ adrs: ['ADR-0019'], tasks: [] });
    expect((e.get(T0) as Task).adrs).toEqual([]);
    // An in-page anchor of the 依据 is not a basis document.
    expect((e.get('ADR-0036') as Adr).basisDocs).toEqual(['docs/proposals/demo.md']);
    expect(out.core.diagnostics.some(d => d.code === 'join-adr-basis-anchor')).toBe(true);
  });

  it('puts counters on the criterion whose denominator they count, never sums, and rewrites the batch', () => {
    const e = byId(join(scenario()));
    const p = (k: string) => (e.get(`${T1}#${k}`) as Criterion).progress.map(x => [x.done, x.total, x.text, x.confidence]);
    // "9/93" written after D2 is D1's (93 is D1's total), the loose "9/9" is D2's, D3 keeps 7/28.
    expect(p('D1')).toEqual([[9, 93, undefined, undefined]]);
    expect(p('D2')).toEqual([[9, 9, undefined, undefined]]);
    expect(p('D3')).toEqual([[7, 28, '7/28、1/4', undefined]]);
    expect((e.get(T1) as Task).batches[0].progress).toEqual({ D1: '9/93', D2: '9/9', D3: '7/28、1/4' });
    expect(e.get(B1)).toMatchObject({ progress: { D1: '9/93', D2: '9/9', D3: '7/28、1/4' } });
    expect((e.get(B1) as HistoryRecord).looseProgress).toBeUndefined();
  });

  it('flags a counter that fits no figure of its denominator as low confidence', () => {
    const den = new Map([['D1', { total: 28, counts: [28], record: 's' }]]);
    const b: Batch = { n: 1, record: 'r', kind: 'batch', checked: [], progress: { D1: '3/4、1/2' }, prs: [], merges: [], closes: false, findings: [] };
    expect(assignCounters(['D1'], [b], [], den).get('D1')).toEqual([{ record: 'r', batch: 1, done: 3, total: 4, text: '3/4、1/2', confidence: 'low' }]);
  });

  it('reads the budget scope and keeps the records\' own figure', () => {
    const t = byId(join(scenario())).get(T1) as Task;
    expect(t.budgetUse).toEqual({ scope: 'with-build', used: 2, prs: ['casxi-build#111', 'krepi#5'], stated: { used: 2, limit: 2, text: '这是预算 2 个 PR 中的第 2 个', record: CLOSE } });
    const b = (raw: string) => budgetUse({ budget: { raw } }, [{ n: 1, record: 'r', kind: 'batch', checked: [], progress: {}, prs: ['casxi-build#1', 'krepi#2'], merges: [], closes: false, findings: [] }], [], () => ({ mergedAt: 'x' }) as PullRequest);
    expect(b('S；1 批（只改 casxi-build）')).toMatchObject({ scope: 'build', used: 1 });
    expect(b('M；≤2 PR（casxi-build 1 个、krepi 1 个）')).toMatchObject({ scope: 'with-build', used: 2 });
    expect(b('M；≤4 PR')).toMatchObject({ scope: 'components', used: 1 });
  });

  it('finds the record that registered a finding: never one added after the row, the adding PR\'s first', () => {
    const out = join(scenario());
    const e = byId(out);
    // KD-25: the later batch of T0 resolved it; the record added with the row (#110) names it.
    expect(e.get('KD-25')).toMatchObject({ sourceTask: T1, sourceRecord: `${H}/2026-11-01-security-page.md`, sourceFrom: 'record' });
    expect((e.get(LATER) as HistoryRecord).findings).toEqual([]);
    expect((e.get(T0) as Task).findings).toEqual([]);
    expect(out.core.diagnostics.some(d => d.code === 'join-finding-late-claim')).toBe(true);
    // KD-71: the close record (added by #112, with the row) wins over the 来源 cell's first link.
    expect(e.get('KD-71')).toMatchObject({ sourceTask: T1, sourceRecord: CLOSE });
    // The rule on its own.
    const rec = (id: string, addedBy: string, addedAt: string) => ({ ...record(id, { addedBy, addedAt }) });
    const f = { id: 'KD-9', addedIn: when('2026-11-02T00:00:00Z', 'c', 'casxi-build#2') };
    expect(addedAfter(rec('a', 'casxi-build#3', '2026-11-03T00:00:00Z'), f)).toBe(true);
    expect(addedAfter(rec('a', 'casxi-build#2', '2026-11-03T00:00:00Z'), f)).toBe(false);
    expect(registrar(f, [rec('x', 'casxi-build#1', '2026-11-01T00:00:00Z'), rec('y', 'casxi-build#2', '2026-11-02T00:00:00Z')], [], [])?.record.id).toBe('y');
  });

  it('a batch lists the merges of its own PRs (git); a record registers the findings whose source it is (verify regressions)', () => {
    const T = 'krepi/0.1/F00/T01';
    const B1 = 'progress/history/krepi/2026-11-02-f00-t01-batch1.md';
    const B2 = 'progress/history/krepi/2026-11-03-f00-t01-close.md';
    const PLAN_REC = 'progress/history/kyto/2026-11-01-long-term-plan.md';
    const START = 'progress/history/kalyx/2026-11-01-f01-t02-start.md';
    const out = join(input({
      plans: [project(), version(), milestone({ tasks: [T] }), task(1), criterion(T, 'D1'), criterion(T, 'D2')],
      status: { [T]: status(T, { work: 'COMPLETE', result: 'PASS' }) },
      statusEntities: [finding('KD-01'), finding('KD-02'), finding('CD-15', { project: 'kalyx' })],
      records: [
        // Names no merge; git knows krepi#5's.
        record(B1, { task: T, tasks: [T], day: '2026-11-02', batch: 1, prs: ['krepi#5'], addedBy: 'casxi-build#11', addedAt: '2026-11-02T12:00:00-08:00' }),
        // Names batch 1's merge in a summary besides its own.
        record(B2, { recordKind: 'close', task: T, tasks: [T], day: '2026-11-03', batch: 2, closes: true, prs: ['krepi#6'], merges: ['krepi@aaaaaaa', 'krepi@bbbbbbb'], addedBy: 'casxi-build#12', addedAt: '2026-11-03T12:00:00-08:00', findings: ['KD-01'] }),
        // An earlier record whose later amendment narrates "随后在 #12 登记 KD-02".
        record(PLAN_REC, { recordKind: 'plan-change', project: 'kyto', dir: 'kyto', day: '2026-11-01', addedBy: 'casxi-build#10', addedAt: '2026-11-01T12:00:00-07:00', findings: ['KD-02'] }),
        // "已有两入口登记 CD-15": added with the row, lists nothing.
        record(START, { recordKind: 'start', project: 'kalyx', dir: 'kalyx', day: '2026-11-01', addedBy: 'casxi-build#9', addedAt: '2026-11-01T11:00:00-07:00' }),
      ],
      components: [
        pr('krepi#5', { mergedAt: '2026-11-02T10:00:00-08:00', mergeCommit: 'a'.repeat(40) }),
        pr('krepi#6', { mergedAt: '2026-11-03T10:00:00-08:00', mergeCommit: 'b'.repeat(40) }),
      ],
      registerTimes: {
        'KD-01': { kind: 'finding', addedIn: when('2026-11-03T12:00:00-08:00', SHA, 'casxi-build#12'), states: [] },
        'KD-02': { kind: 'finding', addedIn: when('2026-11-03T12:00:00-08:00', SHA, 'casxi-build#12'), states: [] },
        'CD-15': { kind: 'finding', addedIn: when('2026-11-01T11:00:00-07:00', SHA, 'casxi-build#9'), states: [] },
      },
      backlinks: { 'KD-02': [{ from: B2, line: 9 }, { from: PLAN_REC, line: 4 }], 'CD-15': [{ from: START, line: 14 }] },
    }));
    const e = byId(out);
    const t = e.get(T) as Task;
    expect(t.batches.map(b => [b.n, b.merges])).toEqual([[1, ['krepi@aaaaaaa']], [2, ['krepi@bbbbbbb']]]);
    expect(out.core.diagnostics.map(d => d.code)).toEqual(expect.arrayContaining(['join-batch-merge-foreign', 'join-batch-merge-added', 'join-finding-source-record']));
    // KD-02: the record added with the row wins over the earlier one that lists it; the lists follow.
    expect(e.get('KD-02')).toMatchObject({ sourceRecord: B2 });
    expect((e.get(B2) as HistoryRecord).findings).toEqual(['KD-01', 'KD-02']);
    expect((e.get(PLAN_REC) as HistoryRecord).findings).toEqual([]);
    expect(t.batches[1].findings).toEqual(['KD-01', 'KD-02']);
    expect(e.get('CD-15')).toMatchObject({ sourceRecord: START });
    expect((e.get(START) as HistoryRecord).findings).toEqual(['CD-15']);
    // The rule on its own: a same-PR record that names the finding before the earliest listing.
    const f = { id: 'KD-9', addedIn: when('2026-11-02T00:00:00Z', 'c', 'casxi-build#2') };
    const r = (id: string, addedBy: string, addedAt: string) => record(id, { addedBy, addedAt });
    expect(registrar(f, [r('x', 'casxi-build#1', '2026-11-01T00:00:00Z')], [r('x', 'casxi-build#1', '2026-11-01T00:00:00Z'), r('y', 'casxi-build#2', '2026-11-02T00:00:00Z')], [{ from: 'y' }])).toMatchObject({ record: { id: 'y' }, samePr: true });
    expect(registrar(f, [r('x', 'casxi-build#1', '2026-11-01T00:00:00Z')], [], [])).toMatchObject({ record: { id: 'x' }, samePr: false });
  });

  it('a batch of a record whose own PRs include another casxi-build PR leaves out the PR that added the record (DD-97)', () => {
    const T = 'krepi/0.1/F00/T01';
    const path = 'progress/history/krepi/2026-11-02-f00-t01-stop.md';
    const { record: r } = parseRecord(path, [
      '---', 'kind: stop', 'date: 2026-11-02', `task: ${T}`, 'batch: 1', 'criteria_checked: [D1]', 'prs: [koine#448]', '---', '',
      `# 停止记录：${T} 批 1`, '', '- 检查：本 PR 的 `scripts/check-docs.py` 通过。',
    ].join('\n'), parseCtx(SHA), { prs: { buildFloor: 160, maxMerged: { 'casxi-build': 620, krepi: 44 } } });
    attachRecordGit([r!], [{
      sha: 'f'.repeat(40), parents: [], t: '2026-11-02T12:00:00-08:00', ct: 1, author: '', authorEmail: '', subject: 'Merge pull request #449 from casxi-lab/x',
      body: '', pr: { number: 449 }, changes: [{ status: 'A', path, blob: 'b'.repeat(40), oldBlob: '0'.repeat(40), mode: '100644', oldMode: '000000' }],
    }]);
    const out = join(input({
      plans: [project(), version(), milestone({ tasks: [T] }), task(1), criterion(T, 'D1'), criterion(T, 'D2')],
      status: { [T]: status(T, { work: 'BLOCKED' }) },
      records: [r!],
      timelineEntities: [pr('casxi-build#448', { mergedAt: '2026-11-02T10:00:00-08:00' }), pr('casxi-build#449', { mergedAt: '2026-11-02T12:00:00-08:00' })],
    }));
    const e = byId(out);
    expect(e.get(path)).toMatchObject({ prs: ['casxi-build#448'], addedBy: 'casxi-build#449' });
    expect((e.get(T) as Task).batches.map(b => [b.n, b.prs])).toEqual([[1, ['casxi-build#448']]]);
  });

  it('drops an unpinned artifact where a record gives the same file its commit', () => {
    expect(dedupeArtifacts([{ repo: 'krepi', path: 'a.md' }, { repo: 'krepi', path: 'a.md', sha: '1234567' }, { repo: 'krepi', path: 'b.md' }]))
      .toEqual([{ repo: 'krepi', path: 'a.md', sha: '1234567' }, { repo: 'krepi', path: 'b.md' }]);
  });
});

describe('archived records (extractor/lib/archive.ts)', () => {
  it('take the git times of a record from its real path, not its id', () => {
    const id = 'progress/history/system/2026-10-10-capability-transfers.md', real = `archive/${id}`;
    const i = input({ records: [record(id, { project: 'system', dir: 'system', src: at(real, 1) })], docs: [doc(id, 'record', { path: real, src: at(real) })] });
    i.timeline.pathTimes = {
      [real]: { created: when('2026-10-10T10:00:00-07:00', SHA, 'casxi-build#5'), lastChanged: when('2026-10-11T10:00:00-07:00', SHA, 'casxi-build#6'), changes: 2, prs: ['casxi-build#5', 'casxi-build#6'] },
    };
    const r = byId(join(i)).get(id) as HistoryRecord;
    expect(r).toMatchObject({ addedAt: '2026-10-10T10:00:00-07:00', addedBy: 'casxi-build#5', amendedBy: ['casxi-build#6'], path: real });
    expect(r.lastChanged).toMatchObject({ pr: 'casxi-build#6' });
  });

  it('carry the category and lifecycle of their file (docs/governance/documents.md)', () => {
    const id = 'progress/history/system/2026-10-10-capability-transfers.md', real = `archive/${id}`;
    const i = input({ records: [record(id, { project: 'system', dir: 'system', src: at(real, 1) })], docs: [doc(id, 'record', { path: real, src: at(real), category: 'record', lifecycle: 'archived' })] });
    expect(byId(join(i)).get(id)).toMatchObject({ category: 'record', lifecycle: 'archived' });
  });
});

describe('backlinks', () => {
  // A link to an ADR's file is a mention of its path and of its id (sources/docs.ts docRefs); text
  // names only the id. Both keys re-key to the ADR id. The documents give the id key first.
  const PATH = 'docs/decisions/0042-demo.md';
  // Another ADR's file is listed as ADR-0041 but ordered by its path: after AGENTS.md, which the
  // id would precede.
  const OTHER = 'docs/decisions/0041-demo.md';
  const adrs = [adr(41), adr(42)];
  const docs = [doc('AGENTS.md'), doc(OTHER, 'adr'), doc(PATH, 'adr'), doc('plans/a.md'), doc('plans/b.md'), doc('plans/c.md')];
  const byIdKey = [
    { from: 'plans/a.md', line: 2 }, { from: PATH, line: 3 }, { from: 'plans/b.md', line: 5 }, { from: 'plans/b.md', line: 7 },
    { from: OTHER, line: 4 }, { from: 'AGENTS.md', line: 9 },
  ];
  const byPathKey = [{ from: 'plans/b.md', line: 7 }, { from: 'plans/c.md', line: 1 }];
  const keyOrders: [string, JoinInput['docs']['backlinks']][] = [
    ['id key first', { 'ADR-0042': byIdKey, [PATH]: byPathKey }],
    ['path key first', { [PATH]: byPathKey, 'ADR-0042': byIdKey }],
  ];

  for (const [order, backlinks] of keyOrders) {
    it(`merges the mentions of an ADR by file and by id, once each, in reading order (${order})`, () => {
      const out = join(input({ adrs, docs, backlinks }));
      // The ADR's own mention of itself (line 3) is not a backlink.
      expect(out.backlinks['ADR-0042']).toEqual([
        { from: 'AGENTS.md', line: 9 }, { from: 'ADR-0041', line: 4 },
        { from: 'plans/a.md', line: 2 }, { from: 'plans/b.md', line: 5 }, { from: 'plans/b.md', line: 7 }, { from: 'plans/c.md', line: 1 },
      ]);
      expect(Object.keys(out.backlinks)).toEqual(['ADR-0042']);
    });
  }

  it('keeps a single list as the documents gave it', () => {
    const out = join(input({ adrs, docs, backlinks: { [PATH]: byPathKey, 'plans/a.md': [{ from: 'plans/c.md', line: 4 }, { from: 'plans/b.md', line: 1 }] } }));
    expect(out.backlinks['ADR-0042']).toEqual(byPathKey);
    expect(out.backlinks['plans/a.md']).toEqual([{ from: 'plans/c.md', line: 4 }, { from: 'plans/b.md', line: 1 }]);
  });
});

// Owner-decision ids take 2–4 digits (docs/governance/metadata.md#引用的写法; OD-D108, koine/0.4/A00/T00 D5).
describe('owner-decision ids of three and four digits (OD-D108, koine/0.4/A00/T00 D5)', () => {
  const odX = (id: string): OwnerDecisionX => ({
    id, kind: 'owner-decision', title: id, project: 'koine', number: id, question: `Q ${id}`, concerns: '', tasks: [],
    state: 'open', present: true, stateSource: 'table', src: at(PAGE, 50),
  });

  it('keeps a deleted owner decision of three or four digits from the history and does not count it as archived (liveIds)', () => {
    const out = join(input({
      history: { findings: [], ownerDecisions: [odX('OD-D104'), odX('OD-D1000'), odX('OD-D10000')] },
      registerTimes: { 'OD-D105': { kind: 'owner-decision', page: PAGE, states: [] }, 'OD-D1001': { kind: 'owner-decision', page: PAGE, states: [] } },
    }));
    const e = byId(out);
    for (const id of ['OD-D104', 'OD-D1000']) expect(e.get(id), id).toMatchObject({ kind: 'owner-decision', state: 'decided', present: false, stateSource: 'history' });
    expect(e.has('OD-D10000')).toBe(false);
    expect(out.core.diagnostics.find(d => d.code === 'join-archived-register')).toBeUndefined();
  });

  it('marks the state of a deleted decision derived, the cells of its last row column, what that row words old (koine/0.3/A02/T01 D4)', () => {
    const old = new OldReading(), origins = new OriginMarks();
    const permit = old.permit({ kind: 'page', file: PAGE, project: 'koine', stage: '0.1' })!;
    const out = join({ ...input({ history: { findings: [], ownerDecisions: [odX('OD-D104')], permits: new Map([['OD-D104', permit]]) } }), origins });
    const marked = origins.origins(out.core, old).origins.except.find(x => x.ids.includes('OD-D104'));
    expect(marked?.fields).toEqual({ answeredBy: 'old', concerns: 'column', decidedBy: 'old', question: 'column', state: 'derived', tasks: 'old' });
  });

  it('takes a letterless owner decision of two to four digits as an archived System id, not a five-digit one (missingReason)', () => {
    // A number without a letter is the frozen System's (lib/legacy.ts), archived while System is.
    expect(['OD-01', 'OD-100', 'OD-1000', 'OD-10000', 'OD-D104'].map(id => missingReason(id, () => false, new Set(['system'])))).toEqual(['archived', 'archived', 'archived', 'unknown', 'unknown']);
    expect(missingReason('OD-01', () => false)).toBe('unknown');
  });
});

// ADR-0081 decisions 7 and 8 (koine/0.3/A02/T00 D1): the denominators a record states after the start
// record (0.3's DD-211) and the criteria a start record ticks (batch 0).
describe('denominators of later records and ticks of the start record (ADR-0081 decisions 7, 8)', () => {
  const T0 = 'krepi/0.1/F00/T00', T1 = 'krepi/0.1/F00/T01';
  const H = 'progress/history/krepi';
  const fm = { denominators: 'front-matter' as const };
  const world = () => {
    const tasks = [task(0), task(1)];
    const crit = tasks.flatMap(t => t.criteria.map(c => criterion(t.id, c.split('#')[1])));
    const rec = (path: string, day: string, over: Partial<ParsedRecord>) => record(`${H}/${path}`, { day, addedAt: `${day}T12:00:00-08:00`, ...over });
    return input({
      plans: [project({ versions: ['krepi@0.1'] }), version(), milestone({ tasks: tasks.map(t => t.id) }), ...tasks, ...crit],
      status: { [T0]: status(T0, { work: 'IN PROGRESS' }), [T1]: status(T1, { work: 'IN PROGRESS' }) },
      records: [
        // T1 starts with D1 10 and D2 7 and ticks D2 at the start (its front matter).
        rec('2026-11-01-f00-t01-start.md', '2026-11-01', {
          recordKind: 'start', task: T1, tasks: [T1], checked: ['D2'], fromFrontMatter: true,
          fieldConfidence: { criteria: 'front-matter', denominators: 'front-matter' }, denominators: { D1: { total: 10 }, D2: { total: 7 } },
        }),
        // A plan change of T1 raises D1 to 12; batch 1 counts 5 of the 12.
        rec('2026-11-02-f00-t01-plan-change.md', '2026-11-02', { recordKind: 'plan-change', task: T1, tasks: [T1], fieldConfidence: fm, denominators: { D1: { total: 12 } } }),
        rec('2026-11-03-f00-t01-batch1.md', '2026-11-03', { task: T1, tasks: [T1], batch: 1, progress: { D1: '5/12' } }),
        // T0's start: D1 4; T1's later plan change sets T0's D1 to 6 under the criterion reference.
        rec('2026-11-01-f00-t00-start.md', '2026-11-01', { recordKind: 'start', task: T0, tasks: [T0], fieldConfidence: fm, denominators: { D1: { total: 4 } } }),
        rec('2026-11-04-f00-t01-plan-change.md', '2026-11-04', { recordKind: 'plan-change', task: T1, tasks: [T1], fieldConfidence: fm, denominators: { [`${T0}#D1`]: { total: 6 } } }),
        rec('2026-11-05-f00-t00-batch1.md', '2026-11-05', { task: T0, tasks: [T0], batch: 1, progress: { D1: '6/6' } }),
      ],
    });
  };

  it('takes a criterion\'s denominator from the latest record that states it, under its key or reference (0.3\'s DD-211)', () => {
    const e = byId(join(world()));
    const c = (id: string) => e.get(id) as Criterion;
    expect(c(`${T1}#D1`).denominator).toEqual({ total: 12, record: `${H}/2026-11-02-f00-t01-plan-change.md` });
    expect(c(`${T1}#D1`).progress).toEqual([{ record: `${H}/2026-11-03-f00-t01-batch1.md`, batch: 1, done: 5, total: 12, day: '2026-11-03' }]);
    expect(c(`${T1}#D2`).denominator).toEqual({ total: 7, record: `${H}/2026-11-01-f00-t01-start.md` });
    expect(c(`${T0}#D1`).denominator).toEqual({ total: 6, record: `${H}/2026-11-04-f00-t01-plan-change.md` });
    expect(c(`${T0}#D1`).progress.map(p => p.confidence)).toEqual([undefined]);
  });

  it('reads a start record\'s criteria_checked as ticked at batch 0', () => {
    const e = byId(join(world()));
    expect((e.get(`${T1}#D2`) as Criterion).checked).toEqual({ batch: 0, record: `${H}/2026-11-01-f00-t01-start.md`, day: '2026-11-01', prs: [] });
  });

  // Review 1 M1 of batch 2: a batch's counts are judged by the denominators as they stood when its record
  // was written, not by the latest (ADR-0081 decision 7: a claim's denominator is the latest stated by then).
  const counted = (records: ParsedRecord[]) => {
    const tasks = [task(1)];
    const crit = tasks.flatMap(t => t.criteria.map(c => criterion(t.id, c.split('#')[1])));
    const e = byId(join(input({
      plans: [project({ versions: ['krepi@0.1'] }), version(), milestone({ tasks: tasks.map(t => t.id) }), ...tasks, ...crit],
      status: { [T1]: status(T1, { work: 'IN PROGRESS' }) },
      records,
    })));
    return e.get(`${T1}#D1`) as Criterion;
  };
  const rec = (path: string, day: string, over: Partial<ParsedRecord>) => record(`${H}/${path}`, { day, addedAt: `${day}T12:00:00-08:00`, task: T1, tasks: [T1], ...over });
  const start = rec('2026-11-01-f00-t01-start.md', '2026-11-01', { recordKind: 'start', fieldConfidence: fm, denominators: { D1: { total: 10 } } });

  it('judges a batch\'s count by the denominator stated by then, when a later plan change raises it (review 1 M1)', () => {
    const c = counted([
      start,
      rec('2026-11-02-f00-t01-batch1.md', '2026-11-02', { batch: 1, progress: { D1: '10/10' } }),
      rec('2026-11-03-f00-t01-plan-change.md', '2026-11-03', { recordKind: 'plan-change', fieldConfidence: fm, denominators: { D1: { total: 12 } } }),
      rec('2026-11-04-f00-t01-batch2.md', '2026-11-04', { batch: 2, progress: { D1: '12/12' } }),
    ]);
    expect(c.denominator).toEqual({ total: 12, record: `${H}/2026-11-03-f00-t01-plan-change.md` });
    expect(c.progress.map(p => [p.batch, `${p.done}/${p.total}`, p.confidence])).toEqual([[1, '10/10', undefined], [2, '12/12', undefined]]);
  });

  it('judges the count of a record that also states the denominator by its own, and a later count by the later one (review 1 M1)', () => {
    const c = counted([
      start,
      rec('2026-11-02-f00-t01-batch1.md', '2026-11-02', { batch: 1, fieldConfidence: fm, denominators: { D1: { total: 11 } }, progress: { D1: '11/11' } }),
      rec('2026-11-03-f00-t01-plan-change.md', '2026-11-03', { recordKind: 'plan-change', fieldConfidence: fm, denominators: { D1: { total: 9 } } }),
      rec('2026-11-04-f00-t01-batch2.md', '2026-11-04', { batch: 2, progress: { D1: '9/9' } }),
      rec('2026-11-05-f00-t01-batch3.md', '2026-11-05', { batch: 3, progress: { D1: '11/11' } }),
    ]);
    expect(c.denominator).toEqual({ total: 9, record: `${H}/2026-11-03-f00-t01-plan-change.md` });
    // Batch 3 counts against 9, stated before it: low.
    expect(c.progress.map(p => [p.batch, `${p.done}/${p.total}`, p.confidence])).toEqual([[1, '11/11', undefined], [2, '9/9', undefined], [3, '11/11', 'low']]);
  });

  // Verification 1 M1 of batch 2: a plan change added in the batch's PR (same day and time added; the
  // batch's path sorts before it) is not later than the batch, in a merged PR and in the working tree.
  it('judges a batch\'s count by the denominator a plan change added with it states (verification 1 M1)', () => {
    for (const addedAt of ['2026-11-04T12:00:00-08:00', undefined]) {
      const c = counted([
        start,
        rec('2026-11-04-f00-t01-plan-change.md', '2026-11-04', { addedAt, recordKind: 'plan-change', fieldConfidence: fm, denominators: { D1: { total: 12 } } }),
        rec('2026-11-04-f00-t01-batch1.md', '2026-11-04', { addedAt, batch: 1, progress: { D1: '12/12' } }),
      ]);
      expect(c.denominator).toEqual({ total: 12, record: `${H}/2026-11-04-f00-t01-plan-change.md` });
      expect(c.progress.map(p => [p.batch, `${p.done}/${p.total}`, p.confidence])).toEqual([[1, '12/12', undefined]]);
    }
  });
});
