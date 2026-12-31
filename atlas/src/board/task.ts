// One task as the ledger has it now, for its page (koine/0.4/A01/T01 D1, D2): how far its batch is, whom it waits for,
// what each criterion's state is, and what can be done next. Pure functions of the bundle and the live channel. The step and
// its conditions come from shared/ledger (next.ts, advance.ts), and the batch, the phase, the pull requests and whom
// it waits for from the task's row on the overview (./board.ts): nothing of these is worked out a second time. Every
// block names its source, and what no source gives is said to be missing, never shown as done.

import type { EntityId, Md, Result, Task, Work } from '../../shared/model.ts';
import { normRepo } from '../../shared/ids.ts';
import {
  actionText, advanceBrief, advanceOf, crewText, defaultCrew, stopText, type Action, type Advance, type Along, type BriefInput, type Condition, type ConditionKey, type Crew,
} from '../../shared/ledger/advance.ts';
import { PHASES } from '../../shared/ledger/kinds.ts';
import { batchPlan, currentBatch, isHalted, keyText, lastRecordedBatch, readBudget, READING, recordMerged, reviewLimit, type Step } from '../../shared/ledger/next.ts';
import type { Halt, Other, OtherInput } from '../../shared/ledger/other.ts';
import type { LedgerEvent, Projection, TaskState } from '../../shared/ledger/projection.ts';
import type { Atlas } from '../data/atlas.ts';
import { board, edgeOf, until, waitsFor, waitText, waitWord, whomNow, whomPending, type Row, type Source } from './board.ts';
import type { PullLine } from './github.ts';
import { carries, launcherKey, launcherOf, pausedOn } from './launcher.ts';
import { liveAtlas } from './live-atlas.ts';
import { promptsOn } from './prompts.ts';
import { decisionsNaming, eventsOf, inProgress, lastEvent, stagesOf, type BoardLive, type StageSteps } from './steps.ts';

// --- what the page gets -------------------------------------------------------------------------

/** `open`: no claim on it. */
export type CriterionState = 'checked' | 'pending' | 'rejected' | 'open';
export const CRITERION_STATE: Readonly<Record<CriterionState, string>> = { checked: '生效', pending: '待证', rejected: '驳回', open: '未勾' };
/** A criterion's state in the ledger; the event, the record and the reason only where the last events have the claim. */
export interface CriterionLive { state: CriterionState; seq?: number; at?: string; record?: string; reason?: string }

/**
 * A node of the batch's strip: where the batch is (`now`), what it went through (`done`) and what is ahead. Of an earlier
 * node nothing tells: `skipped` when the events reach back to the batch's opening, else `unknown`. `absent`: the task's
 * batches have no such node.
 */
export type NodeState = 'now' | 'done' | 'ahead' | 'skipped' | 'unknown' | 'absent';
export interface PhaseNode {
  phase: string;
  name: string;
  state: NodeState;
  /** When the batch last came to it, where the last events say. */
  at?: string;
  /** Of a node ahead that the batch was at before: the review round of that time. */
  round?: number;
}

export interface BatchCriterion {
  key: string;
  id: EntityId;
  /** The first sentence of its text, and the whole. */
  first: Md;
  text: Md;
  state: CriterionState;
  reason?: string;
  /** Why it is not the batch's own: `joined` from a batch before that left it, `moved` on by a stop. */
  carried?: 'joined' | 'moved';
}

export interface Progress {
  /** `第 2 批，共 4 批` */
  title: string;
  /** Where the batch is, in words; with no batch in flight, where the last one ended. */
  state: string;
  /** The 8 nodes of the batch in flight; none while the task is stopped or paused, which would read as going on. */
  nodes: PhaseNode[];
  /** Which nodes the task's batches do not have, and why. */
  absent?: string;
  /** The rounds of review and their limit. */
  review?: string;
  /** Whom it waits for, as on the overview. */
  whom?: Pick<Row, 'you' | 'waits' | 'on'>;
  source: Source;
  /** `本批判据` of the batch in flight, else of the next one: which ones is from `source`, their states from `states`. */
  criteria: { title: string; list: BatchCriterion[]; note?: string; source: Source; states?: Source };
  /**
   * The task's pull requests, and why there is none; undefined for a task without a row. `loose`: where none was found, the
   * open ones of its project that belong to no task, of which one may be its.
   */
  pulls?: { list: PullLine[]; none: string; loose?: PullLine[] };
  /** The shared-page notices of this batch that not everyone has answered. */
  notices: { about: string; acked: number; of: number; source: Source }[];
  /** The last events do not reach back to the batch's opening, so that a notice on none of these pull requests may be missing. */
  noticesCut?: boolean;
}

export interface ConditionLine { key: ConditionKey; holds: boolean; text: string; source: Source }

export interface NextCard {
  kind: Step['kind'];
  action: Action | null;
  /** The next step in one sentence. */
  text: string;
  source: Source;
  /** Of a task that is over, or whose close is claimed: there is nothing to do, and no button. */
  over: boolean;
  /** Of a stage gate: the version to go to. */
  version?: EntityId;
  /** He told it to pause, and a launcher has the mark: nothing goes there before he signs 继续. */
  paused?: boolean;
  /** The button's word. */
  button: string;
  /** Of a new batch, its number. */
  batch?: number;
  /** Why nothing can be done: the first condition that does not hold. */
  why?: string;
  /** The agents to suggest, for a start and a new batch. */
  crew?: { text: string; basis: Crew['basis'] };
  conditions: ConditionLine[];
  /** The full text for the session; '' while nothing can be done. */
  brief: string;
}

export interface TaskBoard {
  /** Its state as liveAtlas has it, whether its start is effective, and the seq of its last event. */
  work: Work;
  result: Result;
  start?: 'pending' | 'effective';
  seq?: number;
  /** Whether it is listed among the active slots. */
  active: boolean;
  /** The state of every criterion, by key. */
  states: Record<string, CriterionLive>;
  /** undefined: the task is over. */
  progress?: Progress;
  next: NextCard;
  /** What he can have done of it besides that, where a launcher carries it out. */
  others: Other[];
}

// --- reading ------------------------------------------------------------------------------------

const boards = new WeakMap<Projection, { atlas: Atlas; live: BoardLive; launcher: string; tasks: Map<EntityId, TaskBoard | undefined> }>();

/**
 * The task `id` as the ledger has it now; undefined where the page is to stay as the bundle has it: without a projection, for
 * a project that is not switched to the ledger, and for a task its stage's plan does not have. Kept for the last reading of a
 * projection.
 */
export function taskBoard(atlas: Atlas, live: BoardLive, id: EntityId): TaskBoard | undefined {
  if (!live.projection) return undefined;
  const launcher = launcherKey(live);
  let held = boards.get(live.projection);
  if (!held || held.launcher !== launcher || held.atlas !== atlas || held.live.recent !== live.recent || held.live.topics.github !== live.topics.github || held.live.topics.sessions !== live.topics.sessions) {
    boards.set(live.projection, (held = { atlas, live, launcher, tasks: new Map() }));
  }
  if (!held.tasks.has(id)) held.tasks.set(id, build(atlas, live, live.projection, id));
  return held.tasks.get(id);
}

/** What the parts below read of one task. */
interface Reading {
  atlas: Atlas;
  live: BoardLive;
  /** The ledger's last event. */
  head: number;
  s: StageSteps;
  task: Task;
  x: TaskState | undefined;
  advance: Advance;
  row: Row | undefined;
  /** The open pull requests of its project that belong to no task. */
  loose: PullLine[];
  states: Record<string, CriterionLive>;
  /** The batch whose record the bundle does not have; null: none is in flight. */
  flying: number | null;
  lag: Lag;
  /** Whether the start is claimed by a single record, which has one batch and merges when it closes the task: until then the start stays claimed (ADR-0083). */
  single: boolean;
  /** `koine/0.4/`, left out of the numbers that begin with it. */
  near: string;
}

/**
 * What of the task's records is merged and not in the bundle yet, for that is older than the ledger: what such a record
 * writes is not known, which is not the same as not written. `start`: the start record, for the ledger has the start as
 * effective. `before`: the batches before the one in flight without a record here, for it could not have been opened without
 * theirs. `own`: the batch in flight itself, which only the last events tell, by a claim of its record that was confirmed.
 */
interface Lag { start: boolean; before: number[]; own?: number }

function lagOf(live: BoardLive, s: StageSteps, id: EntityId, x: TaskState | undefined, flying: number | null): Lag {
  const start = x?.start === 'effective' && !recordMerged(s.plan, id, null);
  if (flying === null) return { start, before: [] };
  const read = lastRecordedBatch(s.plan, id) ?? 0;
  const since = openingOf(live, id, flying)?.seq ?? 0;
  const ended = lastEvent(live.recent, id, e => {
    if (e.type !== 'claim.confirm' || e.seq <= since || (e.payload.claim !== 'checked' && e.payload.claim !== 'unchecked')) return false;
    // A batch is opened once the record before it is merged, which may be some minutes before that one is confirmed.
    const name = /-(?:batch(\d+)|close|stop)\.md$/.exec(String(e.payload.record));
    return name !== null && (name[1] === undefined || Number(name[1]) === flying);
  });
  return {
    start, before: Array.from({ length: Math.max(0, flying - 1 - read) }, (_, i) => read + 1 + i),
    ...(ended && !s.plan.records.some(p => p.path === ended.payload.record) ? { own: flying } : {}),
  };
}
/** The event that opened a batch, where the last ones have it. */
const openingOf = (live: BoardLive, id: EntityId, batch: number): LedgerEvent | undefined =>
  lastEvent(live.recent, id, e => e.type === 'batch.open' && e.payload.batch === batch);
/** `第 1、2 批的记录`. */
const recordsOfBatches = (all: readonly number[]): string => `第 ${all.join('、')} 批的记录`;
/** Those whose budget and ticks are not counted. */
const uncounted = ({ lag }: Reading): string | undefined => {
  const all = [...lag.before, ...(lag.own === undefined ? [] : [lag.own])];
  return all.length > 0 ? recordsOfBatches(all) : undefined;
};
/** Whether what is planned for the batch in flight may be written in a record the bundle does not have. */
const planLags = ({ lag }: Reading): boolean => lag.start || lag.before.length > 0;
const LATE = '已合并，这里的数据里还没有';

function readingOf(atlas: Atlas, live: BoardLive, projection: Projection, id: EntityId): Reading | undefined {
  const s = stagesOf(atlas, live).find(x => x.next.tasks.has(id));
  const task = atlas.getAs(id, 'task');
  const advance = s && advanceOf(s.plan, s.facts, s.next, id, live.spec ?? undefined);
  if (!s || !task || !advance) return undefined;
  const x = Object.hasOwn(projection.groups.main.tasks, id) ? projection.groups.main.tasks[id] : undefined;
  const flying = x && inProgress(x) && x.batch !== null && !recordMerged(s.plan, id, x.batch) ? x.batch : null;
  const of = board(atlas, live).projects.get(s.project);
  return {
    atlas, live, head: projection.seq, s, task, x, advance, near: `${s.project}/${s.stage}/`,
    row: of?.rows?.find(w => w.task === id), loose: of?.loose ?? [],
    states: criterionStates(live, id, keysOf(task), x), flying, lag: lagOf(live, s, id, x, flying), single: isSingle(live, id, x),
  };
}

/** What can be done of the task `id` now, and what its full text is written from: for a command that has the owner sign that text (./command.ts). */
export function advanceInput(atlas: Atlas, live: BoardLive, id: EntityId): { advance: Advance; input: BriefInput } | undefined {
  const r = live.projection ? readingOf(atlas, live, live.projection, id) : undefined;
  return r && { advance: r.advance, input: inputOf(r) };
}

function build(atlas: Atlas, live: BoardLive, projection: Projection, id: EntityId): TaskBoard | undefined {
  const r = readingOf(atlas, live, projection, id);
  if (!r) return undefined;
  const { s, task, x, advance } = r;
  const over = advance.step.kind === 'complete' || advance.step.kind === 'cancelled';
  const { work, result } = liveAtlas(atlas, live).getAs(id, 'task') ?? task;
  return {
    work, result, active: s.next.tasks.get(id)!.slot.active, states: r.states, seq: x?.seq,
    ...(x && x.start !== 'none' ? { start: x.start } : {}),
    ...(over ? {} : { progress: progressOf(r) }), next: nextCard(r), others: launcherOf(live).is === 'on' ? othersOf(r) : [],
  };
}

/** A batch is opened beside a claimed start only with a single record; before that the claim names it, where the last events have that. */
const isSingle = (live: BoardLive, id: EntityId, x: TaskState | undefined): boolean => x?.start === 'pending'
  && (x.batch !== null || /-single\.md$/.test(String(lastEvent(live.recent, id, e => e.type === 'claim.propose' && e.payload.claim === 'start')?.payload.record)));

/** Whether the next thing is to open the one batch of a single record. */
const unopened = ({ single, x }: Reading): boolean => single && x!.batch === null;

const keysOf = (t: Task): string[] => t.criteria.map(c => c.slice(c.lastIndexOf('#') + 1));
const at = (seq: number): Source => ({ ledger: { seq } });
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((s): s is string => typeof s === 'string') : []);

/** A line of the bundle: of the record at `path`, else of the task's row in its plan. */
function lineOf({ atlas, task }: Reading, path?: string): Source {
  const src = (path === undefined ? undefined : (atlas.entityByPath.get(path) ?? atlas.get(path))?.src) ?? task.src;
  return src ? { src } : {};
}

// --- the criteria -------------------------------------------------------------------------------

/**
 * The state of each criterion. One that is effective stays so whatever is claimed of it later, for the next step reads
 * `checked` alone; of the others the projection holds each as pending or rejected, whichever its last claim says, not both.
 */
export function criterionStates(live: BoardLive, id: EntityId, keys: readonly string[], x: TaskState | undefined): Record<string, CriterionLive> {
  const claims = eventsOf(live.recent).filter(e => e.payload.claim === 'checked');
  const last = (type: string, key: string): LedgerEvent | undefined => claims.findLast(e => {
    const v = (e.payload.values ?? {}) as Record<string, unknown>;
    return e.type === type && ((e.subject === id && strings(v.criteria_checked).includes(key)) || strings(v.criteria_others).includes(`${id}#${key}`));
  });
  const of = (state: CriterionState, type: string, key: string): CriterionLive => {
    const e = last(type, key);
    const { record, reason }: Record<string, unknown> = e?.payload ?? {};
    return {
      state, seq: e?.seq ?? (state === 'checked' ? undefined : x?.seq), ...(typeof e?.at === 'string' ? { at: e.at } : {}),
      ...(typeof record === 'string' ? { record } : {}), ...(state === 'rejected' && typeof reason === 'string' ? { reason } : {}),
    };
  };
  return Object.fromEntries(keys.map((key): [string, CriterionLive] => [
    key,
    x?.checked.includes(key) ? of('checked', 'claim.confirm', key)
      : x?.pending.includes(key) ? of('pending', 'claim.propose', key)
      : x?.rejected.includes(key) ? of('rejected', 'claim.reject', key)
      : { state: 'open' },
  ]));
}

/** The first sentence of a text: up to its first full stop, semicolon or line break outside parentheses and code. */
export function firstSentence(text: Md): Md {
  let depth = 0, code = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '`') code = !code;
    else if (code) continue;
    else if ('（(「“'.includes(c)) depth++;
    else if ('）)」”'.includes(c)) depth = Math.max(0, depth - 1);
    else if (depth === 0 && (c === '。' || c === '；' || c === '\n' || text.startsWith('<br', i))) return text.slice(0, i).trim();
  }
  return text.trim();
}

function criteriaOfBatch(r: Reading): Progress['criteria'] {
  const { atlas, live, s, task, x, states, flying, lag, single } = r;
  const keys = keysOf(task), left = keys.filter(k => states[k].state !== 'checked');
  if (keys.length === 0) return { title: '判据', list: [], note: '这一行没有可读的判据', source: lineOf(r) };
  if (left.length === 0) return { title: '判据', list: [], note: `${keys.length} 条判据都已生效`, source: at(x?.seq ?? r.head) };
  const k = flying ?? (single ? 1 : (currentBatch(s.plan, task.id, x?.batch) ?? 0) + 1);
  const title = flying !== null ? '本批判据' : `第 ${k} 批的判据`;
  const plan = batchPlan(s.plan, task.id, s.facts);
  if (!plan && x?.start !== 'effective' && !single) return { title: '判据', list: [], note: `${keys.length} 条判据分到哪几批，由开工记录写`, source: lineOf(r) };
  const late = planLags(r) ? `${[lag.start && '开工记录', lag.before.length > 0 && recordsOfBatches(lag.before)].filter(Boolean).join('、')}${LATE}` : undefined;
  const opening = single || flying === null ? undefined : openingOf(live, task.id, flying);
  const opened = opening && strings(opening.payload.criteria).filter(c => keys.includes(c));
  // What the batch was opened with, while a record that may plan it is not here. The one batch of a single record has every criterion.
  const asOpened = late === undefined ? undefined : opened;
  const planned = single ? keys : asOpened ?? plan?.batches[String(k)];
  const listed = planned ?? (late === undefined ? left : []);
  const list = listed.map((key): BatchCriterion => {
    const id = `${task.id}#${key}`, text = atlas.getAs(id, 'criterion')?.text ?? '';
    return {
      key, id, first: firstSentence(text) || '数据包里没有这条的原文', text, state: states[key]?.state ?? 'open',
      ...(states[key]?.reason ? { reason: states[key].reason } : {}),
      ...(late !== undefined || single ? {} : plan?.joined.includes(k - 1) && plan.batches[String(k - 1)]?.includes(key) ? { carried: 'joined' as const }
        : planned && plan?.moved.some(n => n < k) ? { carried: 'moved' as const } : {}),
    };
  });
  const written = s.plan.records.findLast(p => p.task === task.id && p.batches);
  const read = !planned ? '记录没有写这一批勾哪几条，下面是还没勾的' : list.length === 0 ? '这一批不勾判据' : undefined;
  // The plan may have changed in a record that is not here, or the batch may work at what it does not tick.
  const differs = opened && (opened.length !== listed.length || opened.some(c => !listed.includes(c))) ? `开批时写的是${opened.length > 0 ? ` ${keyText(opened)}` : '不勾判据'}` : undefined;
  const note = late !== undefined ? (asOpened ? `照开批时写的：${late}` : planned ? `${late}，勾哪几条可能有变` : late) : [read, differs].filter(Boolean).join('；') || undefined;
  return {
    title, list, source: asOpened ? at(opening!.seq) : lineOf(r, written?.path), ...(note === undefined ? {} : { note }),
    ...(x && list.length > 0 ? { states: at(Math.max(...list.map(c => states[c.key]?.seq ?? 0)) || x.seq) } : {}),
  };
}

// --- the batch in flight ------------------------------------------------------------------------

export const PHASE_NAME: Readonly<Record<string, string>> = {
  opened: '开批', implementing: '实现', review: '审查', fixing: '改正', verifying: '核对', 'awaiting-owner': '等你批准', ready: '可以合并', recording: '写记录',
};
/** The phases a batch without a pull request of its own code does not have (metadata.md, 批内阶段). */
const CODE_ONLY: readonly string[] = ['implementing', 'recording'];

/** A task of koine whose budget counts batches changes koine's documents alone. */
const documentsOnly = (project: string, budget: string | undefined): boolean => project === 'koine' && /^(?:XL|[SML])，\s*≤?\s*\d+\s*批/.test(readBudget(budget)?.first ?? '');

/** The nodes of batch `batch`, which is in `phase`, from the task's recent events. */
export function phaseNodes(events: readonly LedgerEvent[], batch: number, phase: string | null, without: readonly string[] = []): PhaseNode[] {
  const seen = new Map<string, { at?: string; round?: number }>();
  let opened = false, round: number | undefined;
  for (const e of events) {
    if (e.payload.batch !== batch || (e.type !== 'batch.open' && e.type !== 'batch.phase')) continue;
    if (e.type === 'batch.open') opened = true;
    // Only a review names its round; what follows it is of the same one.
    if (typeof e.payload.round === 'number') round = e.payload.round;
    seen.set(e.type === 'batch.open' ? 'opened' : String(e.payload.phase), { at: typeof e.at === 'string' ? e.at : undefined, round });
  }
  const now = PHASES.findIndex(p => p === phase);
  return PHASES.map((p, i): PhaseNode => {
    const was = seen.get(p);
    const node = { phase: p, name: PHASE_NAME[p], ...(was?.at ? { at: was.at } : {}) };
    if (i === now) return { ...node, state: 'now' };
    if (!was && without.includes(p)) return { ...node, state: 'absent' };
    if (i > now && now !== -1) return { ...node, state: 'ahead', ...(was?.round !== undefined ? { round: was.round } : {}) };
    return { ...node, state: was ? 'done' : opened ? 'skipped' : 'unknown' };
  });
}

const mostRounds = (r: Reading, limit: number | undefined): string => (limit !== undefined ? `至多 ${limit} 轮` : planLags(r) ? '上限还没有读到' : '没有写上限');

/** `第 2 轮 / 至多 3 轮`, and whether the reviewers are at it. */
function reviewText(r: Reading, batch: number): string {
  const { live, s, task, x } = r;
  const most = mostRounds(r, reviewLimit(s.plan, task.id, batch, s.facts));
  if (!x?.round) return `还没有审查 / ${most}`;
  const edge = edgeOf(live.recent, task.id, x), what = x.phase === 'review' ? '审查' : '核对';
  return `第 ${x.round} 轮 / ${most}${edge === 'out' ? `，${what}在跑` : edge === 'back' ? `，${what}已交回` : ''}`;
}

/** Whom it waits for, as on the overview, a session that asks in the app included; nobody once the batch is over. */
function whomOf({ atlas, live, task, x, row, lag }: Reading): Progress['whom'] {
  if (lag.own !== undefined) return undefined;
  if (row) return whomNow(row);
  // One whose start waits for the merge of its record has no row: it says what the board says of it.
  return x?.start === 'pending' ? whomPending(x, decisionsNaming(atlas, live.projection!.groups.main).get(task.id), promptsOn(live).get(task.id)?.whom) : undefined;
}

function progressOf(r: Reading): Progress {
  const { live, s, task, x, row, loose, lag, single } = r;
  // One whose record is merged is over, also while the bundle does not have the record.
  const flying = lag.own === undefined ? r.flying : null;
  const batch = currentBatch(s.plan, task.id, x?.batch);
  const planned = Object.keys(batchPlan(s.plan, task.id, s.facts)?.batches ?? {}).map(Number);
  const halted = x?.paused ? '已暂停' : x?.stopped ? '停下了' : undefined;
  const without = documentsOnly(s.project, task.budget.raw) ? CODE_ONLY : [];
  const nodes = flying !== null && !halted ? phaseNodes(eventsOf(live.recent).filter(e => e.subject === task.id), flying, x!.phase, without) : [];
  const none = nodes.filter(n => n.state === 'absent');
  const begun = x?.start === 'effective' ? '已经开工，还没有开批' : single ? '单份记录已提出' : x?.start === 'pending' ? '开工记录等合并' : '还没有开工';
  // A start that is rejected after the batch was opened, which happens with a single record alone, leaves the batch behind.
  const idle = x?.start === 'none' && x.batch !== null ? '开工被驳回' : batch === null ? begun : `第 ${batch} 批的记录已合并${lag.own === undefined ? '' : '，等数据更新'}`;
  const state = halted ? `${halted}${flying === null ? `，${idle}` : `，停在第 ${flying} 批的“${PHASE_NAME[x!.phase ?? ''] ?? '开批'}”`}` : flying !== null ? row?.phase ?? '' : idle;
  const moved = lastEvent(live.recent, task.id, halted ? e => e.type === 'task.stop' || e.type === 'task.pause' : e => e.type.startsWith('batch.'));
  return {
    title: batch === null ? '还没有开批' : `第 ${batch} 批${planned.length > 0 ? `，共 ${Math.max(...planned)} 批` : ''}`,
    state, nodes, source: x ? at(moved?.seq ?? x.seq) : lineOf(r),
    ...(none.length > 0 ? { absent: `这个任务只改文档，没有${none.map(n => `“${n.name}”`).join('、')}这${none.length > 1 ? '两' : '一'}步` } : {}),
    ...(nodes.length > 0 ? { review: reviewText(r, flying!) } : {}),
    whom: whomOf(r), ...(row ? { pulls: { list: row.pulls, none: row.noPulls, ...(row.pulls.length === 0 && loose.length > 0 ? { loose } : {}) } } : {}),
    criteria: criteriaOfBatch(r), ...noticesOf(r),
  };
}

/**
 * The shared-page notices not yet answered by all: those next.ts finds, and those of the batch in flight, whose `about` is a
 * pull request, which next.ts does not look for. The projection does not keep the task a notice was sent under: they are
 * those on an open pull request of the task, and those the last events have under its number since the batch was opened.
 */
function noticesOf({ live, head, s, task, row, flying, lag }: Reading): Pick<Progress, 'notices' | 'noticesCut'> {
  const notices: Progress['notices'] = s.next.tasks.get(task.id)!.notices.map(n => ({ ...n, source: at(head) }));
  if (flying === null || lag.own !== undefined) return { notices };
  const opening = openingOf(live, task.id, flying);
  const sent = new Set(eventsOf(live.recent).filter(e => e.type === 'notice.send' && e.subject === task.id && e.seq > (opening?.seq ?? 0)).map(e => e.seq));
  const mine = new Set(row?.pulls.map(p => p.label));
  for (const n of Object.values(live.projection!.groups.main.notices)) {
    if (n.kind !== 'shared-page' || n.project !== s.project || n.acked.length >= n.to.length || !(sent.has(n.seq) || mine.has(n.about))) continue;
    notices.push({ about: n.about, acked: n.acked.length, of: n.to.length, source: at(n.seq) });
  }
  return { notices, ...(opening ? {} : { noticesCut: true }) };
}

// --- the next step ------------------------------------------------------------------------------

/** Claims, as a sentence has them. */
const CLAIM: Readonly<Record<string, string>> = { start: '开工', checked: '勾选', unchecked: '未勾选次数', progress: '进度', close: '关闭', merged: '合并' };
const claimed = (all: readonly string[] | undefined): string => (all ?? []).map(c => CLAIM[c] ?? c).join('、');

/** `能做的任务里排第 9`, or its place in the whole queue for a task that cannot be done yet. */
const placeOf = (rank: number | null | undefined, queue: number | null | undefined): string => (rank ? `能做的任务里排第 ${rank}` : queue ? `队列第 ${queue} 个` : '没有排进队列');

/** `前置 A00/T03 还没有关闭`: why a task cannot go on yet. */
function notRunnable(r: Reading, step: Step): string {
  const missing = step.missing ?? [];
  const deps = missing.filter(m => m !== 'finding' && m !== 'slot');
  return [
    missing.includes('finding') ? '还没有发现交给它' : placeOf(step.rank, step.queue),
    ...(deps.length > 0 ? [`前置 ${short(r, deps)} 还没有关闭`] : missing.includes('slot') ? [`活动位 ${r.s.next.slots.slots} 个都占着`] : []),
  ].join('，');
}
const short = (r: Pick<Reading, 'near'>, ids: readonly string[]): string => ids.map(d => (d.startsWith(r.near) ? d.slice(r.near.length) : d)).join('、');

/** The next step in one sentence. */
function sentence(r: Reading): string {
  const { advance: { step, action }, s, x, task, row, flying, lag, single } = r;
  const whom = whomOf(r);
  switch (step.kind) {
    case 'complete': return action === 'gate' ? '本版任务都已关闭，可以核对阶段门' : '已关闭，没有下一步';
    case 'cancelled': return '已取消，没有下一步';
    case 'close-pending': return '等关闭记录生效';
    case 'answer': return `等你回答 ${step.decisions!.join('、')}`;
    case 'authorize': return `等你授权：${step.decisions!.join('、')}`;
    case 'resume': return '已暂停，等你恢复';
    case 'unblock': return step.reason === 'stopped' ? stopped(r) : waitText(step.reason, step.on, step.until);
    case 'in-flight':
      if (lag.own !== undefined) return `等数据更新：第 ${lag.own} 批的记录${LATE}`;
      if (flying !== null) return `等第 ${flying} 批做完${row ? `：${row.phase}${row.phase.startsWith('等') || !whom ? '' : `，${waitsFor(whom.waits)}`}` : ''}`;
      if (unopened(r)) return '等会话开第 1 批：单份记录到关闭才合并';
      return startOnly(step.pending) && !single ? '等开工记录合并' : `等台账确认：${claimed(step.pending)}`;
    case 'write-stop': return `写停止记录：${stopText(step, ...spent(r))}`;
    case 'not-runnable': return `还不能${x?.start === 'effective' ? '往下做' : '开工'}：${notRunnable(r, step)}`;
    case 'start': return '可以开工：在活动位上，前置都已关闭';
    case 'start-reserved': return '可以开工（预留行）：有发现交给它';
    case 'open-batch': {
      const left = keysOf(task).filter(k => r.states[k].state !== 'checked');
      return `开第 ${step.batch} 批：${!step.criteria ? `记录没有写批次划分，还剩 ${keyText(left)}` : step.criteria.length > 0 ? keyText(step.criteria) : '不勾判据'}`;
    }
    case 'close': return `可以关闭：${s.plan.tasks.find(t => t.id === task.id)!.criteria.length} 条判据都已生效`;
    case 'none': return UNREAD(r);
  }
}

/** A start is claimed when its pull request is opened, so that it waits for the merge. */
const startOnly = (pending: readonly string[] | undefined): boolean => pending?.length === 1 && pending[0] === 'start';
const UNREAD = ({ live }: Reading): string => (live.recent ? `等数据更新：最近一份记录${LATE}` : '还没有读到最近的事件，不知道关闭提出了没有');
const conditionOf = (r: Reading, key: ConditionKey): Condition | undefined => r.advance.conditions.find(c => c.key === key);
const spent = (r: Reading): [number | undefined, number | undefined] => [conditionOf(r, 'budget')?.used, conditionOf(r, 'budget')?.limit];
/** A stop, and until when it holds, which the projection does not keep and its event has. */
function stopped({ live, task }: Reading): string {
  const when = lastEvent(live.recent, task.id, e => e.type === 'task.stop')?.payload.until;
  return `停下了，等你处置${until(typeof when === 'string' ? when : null)}`;
}

/** A condition in words, and where that is from. */
function conditionLine(r: Reading, c: Condition): ConditionLine {
  const { live, task, x, s, lag } = r;
  const { tasks, decisions } = live.projection!.groups.main;
  const line = (text: string, source: Source): ConditionLine => ({ key: c.key, holds: c.holds, text, source });
  const own = at(x?.seq ?? r.head), read = at(r.head);
  const last = (...types: string[]) => at(lastEvent(live.recent, task.id, e => types.includes(e.type))?.seq ?? x?.seq ?? r.head);
  const most = mostRounds(r, c.limit), missed = uncounted(r);
  switch (c.key) {
    case 'decisions':
      return c.holds ? line('没有等你回答的决定', read) : line(`等你回答 ${c.on.join('、')}`, at(Math.max(...c.on.map(d => decisions[d]?.seq ?? 0))));
    case 'free':
      if (c.reason === 'paused') return line('已暂停，等你恢复', last('task.pause'));
      if (c.reason === 'stopped') return line(stopped(r), last('task.stop'));
      if (c.reason) return line(`${waitText(c.reason, c.on[0], c.until)}${c.holds ? '；不挡这一步' : ''}`, last('wait.set'));
      return line('没有停下，也不在等什么', own);
    case 'rounds':
      if (c.round === null || c.round === undefined) return line(`第 ${c.batch} 批的审查，${most}`, lineOf(r, c.on[0]));
      return line(c.holds ? `审查第 ${c.round} 轮，${most}` : `审查到了第 ${c.round} 轮，超过上限 ${c.limit} 轮`, last('batch.phase'));
    case 'record':
      if (c.holds) return line(c.batch ? `第 ${c.batch} 批的记录已合并` : '开工记录已合并', c.on[0] ? lineOf(r, c.on[0]) : own);
      if (lag.own !== undefined) return line(`第 ${lag.own} 批的记录${LATE}`, last('claim.confirm'));
      return line(r.flying !== null ? `第 ${r.flying} 批还没有做完` : unopened(r) ? '单份记录已提出，还没有开第 1 批' : startOnly(c.pending) && !r.single ? '开工记录还没有合并' : `台账还没有确认：${claimed(c.pending)}`, last('batch.phase', 'batch.open', 'claim.propose'));
    case 'budget': {
      // The cap alone: what stands in parentheses after it is long and has links.
      const cell = readBudget(task.budget.raw)?.first.replace(/^(?:XL|[SML])，\s*/, '').replaceAll('`', '').split(/[（(]/)[0].trim();
      const used = `${c.used === undefined ? '记录没有写用了多少' : `用了 ${c.used}`}${missed ? `（没有算${missed}，这里的数据里还没有）` : ''}`;
      return line(c.limit === undefined ? `预算没有写上限，${used}` : `${c.holds ? '预算有余' : '预算用完了'}：${cell}，${used}`, lineOf(r, c.on[0]));
    }
    case 'checks':
      return line(`${!c.holds ? '连续两批没有勾判据' : c.misses ? '上一批没有勾判据，再有一批就要停' : '没有连续两批不勾判据'}${missed ? `（没有算${missed}）` : ''}`, lineOf(r, c.on[0]));
    case 'deps':
      if (c.on.length === 0) return line('没有前置任务', lineOf(r));
      return line(c.holds ? `前置都已关闭：${short(r, c.on)}` : `前置 ${short(r, c.on)} 还没有关闭`, at(Math.max(...c.on.map(d => tasks[d]?.seq ?? 0)) || r.head));
    case 'slot':
      if (c.holds) return line('在活动位上', read);
      return line(c.idle ? '预留行，还没有发现交给它' : c.queue === null ? '没有排进队列' : `不在活动位上：${placeOf(c.rank, c.queue)}，活动位 ${s.next.slots.slots} 个`, read);
    case 'effective': return line(`${c.on.length} 条判据都已生效`, own);
    case 'read': return line(UNREAD(r), read);
  }
}

function inputOf(r: Reading): BriefInput {
  const { atlas, live, s, task, x, head } = r;
  const opened = lastEvent(live.recent, task.id, e => e.type === 'batch.open');
  const stagePlan = atlas.getAs(task.version, 'version')?.plan ?? `plans/${s.project}-${s.stage}.md`;
  return {
    plan: s.plan, facts: s.facts, task: task.id, title: task.title, seq: head, unread: uncounted(r),
    // `null`: the task had batches, but the last events do not reach back to the opening of one.
    last: opened?.payload ?? (currentBatch(s.plan, task.id, x?.batch) === null ? undefined : null),
    texts: Object.fromEntries(keysOf(task).map(k => [k, atlas.getAs(`${task.id}#${k}`, 'criterion')?.text ?? ''])),
    row: task.src?.path ?? stagePlan, stagePlan,
    commit: (atlas.core.repos.find(p => p.key === normRepo('koine'))?.head ?? '').slice(0, 9),
    ...(carries(launcherOf(live)) ? { along: alongOf(r) } : {}),
  };
}

/** What a session that is opened with the text alone has to know of the others: the project's tasks in progress, of every stage. */
function alongOf({ atlas, live, s, task }: Reading): Along {
  const { tasks } = live.projection!.groups.main, of = (id: EntityId) => atlas.getAs(id, 'task');
  const others = Object.keys(tasks).filter(id => id.startsWith(`${s.project}/`) && id !== task.id && inProgress(tasks[id])).sort();
  return { deliverable: task.deliverable ?? '', tasks: others.map(id => ({ task: id, title: of(id)?.title ?? '', deliverable: of(id)?.deliverable ?? '' })) };
}

// --- what can be done besides it ----------------------------------------------------------------

/** The rows 7 to 9 of progress/data/koine-0.4/a02-t01-actions.tsv: when each is given. */
function othersOf(r: Reading): Other[] {
  const { advance: { step }, flying, live, s, task } = r;
  if (step.kind === 'complete' || step.kind === 'cancelled') return [];
  return ['plan-change', ...(flying !== null || noticesOf(r).notices.length > 0 ? ['notify' as const] : []), ...(isHalted(live.spec ?? READING, s.facts.task(task.id)) ? ['unblock' as const] : [])];
}

/** The same, and what the full text of each is written from. */
export function otherInput(atlas: Atlas, live: BoardLive, id: EntityId): { can: Other[]; input: OtherInput } | undefined {
  const r = live.projection ? readingOf(atlas, live, live.projection, id) : undefined;
  if (!r) return undefined;
  const { along: _, ...input } = inputOf(r);
  const notices = noticesOf(r).notices.map(({ about, of }) => {
    const n = r.s.facts.notices?.find(x => x.kind === 'shared-page' && x.about === about && x.acked.length < x.to.length);
    return { about, of, waits: n?.to.filter(p => !n.acked.includes(p)) ?? [] };
  });
  return { can: othersOf(r), input: { ...input, notices, halts: haltsOf(r) } };
}

/** All that the ledger has standing in its way; a pause and a stop leave a wait that was set before in its place. */
function haltsOf({ live, s, task, x }: Reading): Halt[] {
  const last = (type: string) => lastEvent(live.recent, task.id, e => e.type === type)?.payload, text = (v: unknown) => (typeof v === 'string' ? v : undefined);
  const wait = x && isHalted(live.spec ?? READING, { wait: x.wait, stopped: false, paused: false }) ? x.wait : undefined, stop = last('task.stop');
  return [
    ...(x?.paused ? [{ kind: 'paused' as const, what: '负责人暂停着它', record: text(last('task.pause')?.record) }] : []),
    ...(x?.stopped ? [{ kind: 'stopped' as const, what: '它停下了', until: text(stop?.until), record: text(stop?.record) ?? s.plan.records.findLast(p => p.task === task.id && p.kind === 'stop')?.path }] : []),
    ...(wait ? [{ kind: 'wait' as const, what: waitsFor(waitWord(wait.reason)), on: wait.on, until: wait.until }] : []),
  ];
}

function nextCard(r: Reading): NextCard {
  const { live, advance, s, task, x, head } = r;
  const { step, action } = advance;
  const conditions = advance.conditions.map(c => conditionLine(r, c));
  const failing = conditions.find(c => !c.holds);
  const input = inputOf(r);
  const crew = defaultCrew(s.project, input.last), paused = pausedOn(live).includes(task.id);
  const free = conditions.find(c => c.key === 'free');
  // The ledger knows nothing of that mark, and so no event of it is named.
  if (paused && free?.holds) Object.assign(free, { holds: false, text: '你叫它先停一下', source: {} });
  return {
    kind: step.kind, action, text: paused ? `等你让它继续；之后${sentence(r)}` : sentence(r), ...(paused ? { paused } : {}), source: failing?.source ?? (action === 'start' ? lineOf(r) : at(x?.seq ?? head)),
    over: !action && advance.conditions.length === 0, ...(action === 'gate' ? { version: task.version } : {}),
    button: actionText(advance), ...(action === 'open-batch' ? { batch: step.batch! } : {}), ...(!action && failing ? { why: failing.text } : {}),
    ...(action === 'start' || action === 'open-batch' ? { crew: { text: crewText(crew), basis: crew.basis } } : {}),
    conditions,
    brief: advanceBrief(advance, input),
  };
}
