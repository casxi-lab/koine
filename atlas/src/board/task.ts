// One task as the ledger has it now, for its page (koine/0.4/A01/T01 D1, D2): how far its batch is, whom it waits for,
// what each criterion's state is, and what can be done next. Pure functions of the bundle and the live channel. The step and
// its conditions come from shared/ledger (next.ts, advance.ts), and the batch, the phase, the pull requests and whom
// it waits for from the task's row on the overview (./board.ts): nothing of these is worked out a second time. Every
// block names its source, and what no source gives is said to be missing, never shown as done.

import type { EntityId, Md, Result, Task, Work } from '../../shared/model.ts';
import { normRepo } from '../../shared/ids.ts';
import {
  actionText, advanceBrief, advanceOf, crewText, defaultCrew, stopText, type Action, type Advance, type Condition, type ConditionKey, type Crew,
} from '../../shared/ledger/advance.ts';
import { PHASES } from '../../shared/ledger/kinds.ts';
import { batchPlan, currentBatch, keyText, readBudget, recordMerged, reviewLimit, type Step } from '../../shared/ledger/next.ts';
import type { LedgerEvent, Projection, TaskState } from '../../shared/ledger/projection.ts';
import type { Atlas } from '../data/atlas.ts';
import { board, type Row, type Source } from './board.ts';
import type { PullLine } from './github.ts';
import { liveAtlas } from './live-atlas.ts';
import { eventsOf, inProgress, lastEvent, stagesOf, type BoardLive, type StageSteps } from './steps.ts';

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
  /** `本批判据` of the batch in flight, else of the next one. */
  criteria: { title: string; list: BatchCriterion[]; note?: string; source: Source };
  /** The task's pull requests, and why there is none; undefined for a task without a row. */
  pulls?: { list: PullLine[]; none: string };
  /** The shared-page notices of this batch that not everyone has answered. */
  notices: { about: string; acked: number; of: number; source: Source }[];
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
  /** The button's word. */
  button: string;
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
}

// --- reading ------------------------------------------------------------------------------------

const boards = new WeakMap<Projection, { atlas: Atlas; live: BoardLive; tasks: Map<EntityId, TaskBoard | undefined> }>();

/**
 * The task `id` as the ledger has it now; undefined where the page is to stay as the bundle has it: without a projection, for
 * a project that is not switched to the ledger, and for a task its stage's plan does not have. Kept for the last reading of a
 * projection.
 */
export function taskBoard(atlas: Atlas, live: BoardLive, id: EntityId): TaskBoard | undefined {
  if (!live.projection) return undefined;
  let held = boards.get(live.projection);
  if (!held || held.atlas !== atlas || held.live.recent !== live.recent || held.live.topics.github !== live.topics.github) {
    boards.set(live.projection, (held = { atlas, live, tasks: new Map() }));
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
  states: Record<string, CriterionLive>;
  /** The batch whose record is not merged; null: none is in flight. */
  flying: number | null;
  /** `koine/0.4/`, left out of the numbers that begin with it. */
  near: string;
}

function build(atlas: Atlas, live: BoardLive, projection: Projection, id: EntityId): TaskBoard | undefined {
  const s = stagesOf(atlas, live).find(x => x.next.tasks.has(id));
  const task = atlas.getAs(id, 'task');
  const advance = s && advanceOf(s.plan, s.facts, s.next, id, live.spec ?? undefined);
  if (!s || !task || !advance) return undefined;
  const x = Object.hasOwn(projection.groups.main.tasks, id) ? projection.groups.main.tasks[id] : undefined;
  const r: Reading = {
    atlas, live, head: projection.seq, s, task, x, advance, near: `${s.project}/${s.stage}/`,
    row: board(atlas, live).projects.get(s.project)?.rows?.find(w => w.task === id),
    states: criterionStates(live, id, keysOf(task), x),
    flying: x && inProgress(x) && x.batch !== null && !recordMerged(s.plan, id, x.batch) ? x.batch : null,
  };
  const over = advance.step.kind === 'complete' || advance.step.kind === 'cancelled';
  const { work, result } = liveAtlas(atlas, live).getAs(id, 'task') ?? task;
  return {
    work, result, active: s.next.tasks.get(id)!.slot.active, states: r.states, seq: x?.seq,
    ...(x && x.start !== 'none' ? { start: x.start } : {}),
    ...(over ? {} : { progress: progressOf(r) }), next: nextCard(r),
  };
}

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
  const { atlas, s, task, x, states, flying } = r;
  const keys = keysOf(task), left = keys.filter(k => states[k].state !== 'checked');
  if (keys.length === 0) return { title: '判据', list: [], note: '这一行没有可读的判据', source: lineOf(r) };
  if (left.length === 0) return { title: '判据', list: [], note: `${keys.length} 条判据都已生效`, source: at(x?.seq ?? r.head) };
  const k = flying ?? (currentBatch(s.plan, task.id, x?.batch) ?? 0) + 1;
  const title = flying !== null ? '本批判据' : `第 ${k} 批的判据`;
  const plan = batchPlan(s.plan, task.id, s.facts);
  if (!plan && x?.start !== 'effective') return { title: '判据', list: [], note: `${keys.length} 条判据分到哪几批，由开工记录写`, source: lineOf(r) };
  const planned = plan?.batches[String(k)];
  const list = (planned ?? left).map((key): BatchCriterion => {
    const id = `${task.id}#${key}`, text = atlas.getAs(id, 'criterion')?.text ?? '';
    return {
      key, id, first: firstSentence(text) || '数据包里没有这条的原文', text, state: states[key]?.state ?? 'open',
      ...(states[key]?.reason ? { reason: states[key].reason } : {}),
      ...(plan?.joined.includes(k - 1) && plan.batches[String(k - 1)]?.includes(key) ? { carried: 'joined' as const }
        : planned && plan?.moved.some(n => n < k) ? { carried: 'moved' as const } : {}),
    };
  });
  const written = s.plan.records.findLast(p => p.task === task.id && p.batches);
  return {
    title, list, source: lineOf(r, written?.path),
    ...(!planned ? { note: '记录没有写这一批勾哪几条，下面是还没勾的' } : list.length === 0 ? { note: '这一批不勾判据' } : {}),
  };
}

// --- the batch in flight ------------------------------------------------------------------------

const PHASE_NAME: Readonly<Record<string, string>> = {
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

/** `第 2 轮 / 至多 3 轮`, and whether the reviewers are at it. */
function reviewText({ live, s, task, x }: Reading, batch: number): string {
  const limit = reviewLimit(s.plan, task.id, batch, s.facts);
  const most = limit === undefined ? '没有写上限' : `至多 ${limit} 轮`;
  if (!x?.round) return `还没有审查 / ${most}`;
  const edge = x.phase === 'review' && lastEvent(live.recent, task.id, e => e.type === 'batch.phase')?.payload.edge;
  return `第 ${x.round} 轮 / ${most}${edge === 'out' ? '，审查在跑' : edge === 'back' ? '，审查已交回' : ''}`;
}

function progressOf(r: Reading): Progress {
  const { live, s, task, x, row, flying } = r;
  const batch = currentBatch(s.plan, task.id, x?.batch);
  const planned = Object.keys(batchPlan(s.plan, task.id, s.facts)?.batches ?? {}).map(Number);
  const halted = x?.paused ? '已暂停' : x?.stopped ? '停下了' : undefined;
  const without = documentsOnly(s.project, task.budget.raw) ? CODE_ONLY : [];
  const nodes = flying !== null && !halted ? phaseNodes(eventsOf(live.recent).filter(e => e.subject === task.id), flying, x!.phase, without) : [];
  const none = nodes.filter(n => n.state === 'absent');
  const begun = x?.start === 'effective' ? '已经开工，还没有开批' : x?.start === 'pending' ? '开工记录等合并' : '还没有开工';
  const idle = batch === null ? begun : `第 ${batch} 批的记录已合并`;
  const state = halted ? `${halted}${flying === null ? `，${idle}` : `，停在第 ${flying} 批的“${PHASE_NAME[x!.phase ?? ''] ?? '开批'}”`}` : flying !== null ? row?.phase ?? '' : idle;
  const moved = lastEvent(live.recent, task.id, halted ? e => e.type === 'task.stop' || e.type === 'task.pause' : e => e.type.startsWith('batch.'));
  return {
    title: batch === null ? '还没有开批' : `第 ${batch} 批${planned.length > 0 ? `，共 ${Math.max(...planned)} 批` : ''}`,
    state, nodes, source: x ? at(moved?.seq ?? x.seq) : lineOf(r),
    ...(none.length > 0 ? { absent: `这个任务只改文档，没有${none.map(n => `“${n.name}”`).join('、')}这${none.length > 1 ? '两' : '一'}步` } : {}),
    ...(nodes.length > 0 ? { review: reviewText(r, flying!) } : {}),
    ...(row ? { whom: { you: row.you, waits: row.waits, on: row.on }, pulls: { list: row.pulls, none: row.noPulls } } : {}),
    criteria: criteriaOfBatch(r), notices: noticesOf(r),
  };
}

/**
 * The shared-page notices not yet answered by all: those next.ts finds, and those sent under the task's number since the batch
 * in flight was opened (their `about` is a pull request, which next.ts does not look for).
 */
function noticesOf({ live, head, s, task, flying }: Reading): Progress['notices'] {
  const held = live.projection!.groups.main.notices;
  const out: Progress['notices'] = s.next.tasks.get(task.id)!.notices.map(n => ({ ...n, source: at(head) }));
  if (flying !== null) {
    const since = lastEvent(live.recent, task.id, e => e.type === 'batch.open' && e.payload.batch === flying)?.seq ?? 0;
    for (const e of eventsOf(live.recent)) {
      const n = e.type === 'notice.send' && e.subject === task.id && e.payload.kind === 'shared-page' && e.seq > since ? held[String(e.seq)] : undefined;
      if (n && n.acked.length < n.to.length) out.push({ about: n.about, acked: n.acked.length, of: n.to.length, source: at(e.seq) });
    }
  }
  return out;
}

// --- the next step ------------------------------------------------------------------------------

/** What a wait is for, by its reason. */
const WAIT: Readonly<Record<string, string>> = {
  'owner-decision': '你的决定', 'after-decision': '决定后的收尾', counterpart: '对方答复', 'not-in-slot': '活动位', 'not-run': '实机或授权', prerequisite: '前提', merge: '合并', ci: 'CI',
};
/** Claims, as a sentence has them. */
const CLAIM: Readonly<Record<string, string>> = { start: '开工', checked: '勾选', unchecked: '未勾选次数', progress: '进度', close: '关闭', merged: '合并' };
const claimed = (all: readonly string[] | undefined): string => (all ?? []).map(c => CLAIM[c] ?? c).join('、');
/** A space before a word that is not Chinese: `在等审查代理`, `在等 CI`. */
const spaced = (word: string): string => (/^[!-~]/.test(word) ? ` ${word}` : word);
export const waitsFor = (whom: string): string => `在等${spaced(whom)}`;
const until = (when: string | null | undefined): string => (when ? `，直到${spaced(when)}` : '');
const waitText = (reason: string | undefined, on: string | null | undefined, when: string | null | undefined): string =>
  `${waitsFor(WAIT[reason ?? ''] ?? '前提')}${on ? `（${on}）` : ''}${until(when)}`;

/** `前置 A00/T03 还没有关闭`, `排第 9`: why a task cannot go on yet. */
function notRunnable(r: Reading, step: Step): string {
  const missing = step.missing ?? [];
  const deps = missing.filter(m => m !== 'finding' && m !== 'slot');
  const place = step.rank ?? step.queue;
  return [
    missing.includes('finding') ? '还没有发现交给它' : place ? `排第 ${place}` : '没有排进队列',
    ...(deps.length > 0 ? [`前置 ${short(r, deps)} 还没有关闭`] : missing.includes('slot') ? [`活动位 ${r.s.next.slots.slots} 个都占着`] : []),
  ].join('，');
}
const short = (r: Pick<Reading, 'near'>, ids: readonly string[]): string => ids.map(d => (d.startsWith(r.near) ? d.slice(r.near.length) : d)).join('、');

/** The next step in one sentence. */
function sentence(r: Reading): string {
  const { advance: { step, action }, s, x, task, row, flying } = r;
  switch (step.kind) {
    case 'complete': return action === 'gate' ? '本版任务都已关闭，可以核对阶段门' : '已关闭，没有下一步';
    case 'cancelled': return '已取消，没有下一步';
    case 'close-pending': return '等关闭记录生效';
    case 'answer': return `等你回答 ${step.decisions!.join('、')}`;
    case 'authorize': return `等你授权：${step.decisions!.join('、')}`;
    case 'resume': return '已暂停，等你恢复';
    case 'unblock': return step.reason === 'stopped' ? stopped(r) : waitText(step.reason, step.on, step.until);
    case 'in-flight': return flying !== null ? `等第 ${flying} 批做完${row ? `：${row.phase}${row.phase.startsWith('等') ? '' : `，${waitsFor(row.waits)}`}` : ''}` : `等台账确认：${claimed(step.pending)}`;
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

const UNREAD = ({ live }: Reading): string => (live.recent ? '等数据更新：最近一份记录已合并，这里的数据还没有它' : '还没有读到最近的事件，不知道关闭提出了没有');
const conditionOf = (r: Reading, key: ConditionKey): Condition | undefined => r.advance.conditions.find(c => c.key === key);
const spent = (r: Reading): [number | undefined, number | undefined] => [conditionOf(r, 'budget')?.used, conditionOf(r, 'budget')?.limit];
/** A stop, and until when it holds, which the projection does not keep and its event has. */
function stopped({ live, task }: Reading): string {
  const when = lastEvent(live.recent, task.id, e => e.type === 'task.stop')?.payload.until;
  return `停下了，等你处置${until(typeof when === 'string' ? when : null)}`;
}

/** A condition in words, and where that is from. */
function conditionLine(r: Reading, c: Condition): ConditionLine {
  const { live, task, x, s } = r;
  const { tasks, decisions } = live.projection!.groups.main;
  const line = (text: string, source: Source): ConditionLine => ({ key: c.key, holds: c.holds, text, source });
  const own = at(x?.seq ?? r.head), read = at(r.head);
  const last = (...types: string[]) => at(lastEvent(live.recent, task.id, e => types.includes(e.type))?.seq ?? x?.seq ?? r.head);
  const most = c.limit === undefined ? '没有写上限' : `至多 ${c.limit} 轮`;
  switch (c.key) {
    case 'decisions':
      return c.holds ? line('没有等你回答的决定', read) : line(`等你回答 ${c.on.join('、')}`, at(Math.max(...c.on.map(d => decisions[d]?.seq ?? 0))));
    case 'free':
      if (c.reason === 'paused') return line('已暂停，等你恢复', last('task.pause'));
      if (c.reason === 'stopped') return line(stopped(r), last('task.stop'));
      if (c.reason) return line(`${waitText(c.reason, c.on[0], c.until)}${c.holds ? '；不挡这一步' : ''}`, last('wait.set'));
      return line('没有停下，也不在等什么', own);
    case 'rounds':
      if (c.round === null || c.round === undefined) return line(`第 ${c.batch} 批的审查${c.limit === undefined ? '' : ' '}${most}`, lineOf(r, c.on[0]));
      return line(c.holds ? `审查第 ${c.round} 轮，${most}` : `审查到了第 ${c.round} 轮，超过上限 ${c.limit} 轮`, last('batch.phase'));
    case 'record':
      if (c.holds) return line(c.batch ? `第 ${c.batch} 批的记录已合并` : '开工记录已合并', c.on[0] ? lineOf(r, c.on[0]) : own);
      return line(r.flying !== null ? `第 ${r.flying} 批还没有做完` : `台账还没有确认：${claimed(c.pending)}`, last('batch.phase', 'batch.open', 'claim.propose'));
    case 'budget': {
      const cell = readBudget(task.budget.raw)?.first.replace(/^(?:XL|[SML])，\s*/, '').replaceAll('`', '');
      const used = c.used === undefined ? '记录没有写用了多少' : `用了 ${c.used}`;
      return line(c.limit === undefined ? `预算没有写上限，${used}` : `${c.holds ? '预算有余' : '预算用完了'}：${cell}，${used}`, lineOf(r, c.on[0]));
    }
    case 'checks':
      return line(!c.holds ? '连续两批没有勾判据' : c.misses ? '上一批没有勾判据，再有一批就要停' : '没有连续两批不勾判据', lineOf(r, c.on[0]));
    case 'deps':
      if (c.on.length === 0) return line('没有前置任务', lineOf(r));
      return line(c.holds ? `前置都已关闭：${short(r, c.on)}` : `前置 ${short(r, c.on)} 还没有关闭`, at(Math.max(...c.on.map(d => tasks[d]?.seq ?? 0)) || r.head));
    case 'slot':
      if (c.holds) return line('在活动位上', read);
      return line(c.idle ? '预留行，还没有发现交给它' : c.queue === null ? '没有排进队列' : `不在活动位上：${c.rank ? `排第 ${c.rank}` : `队列第 ${c.queue} 个`}，活动位 ${s.next.slots.slots} 个`, read);
    case 'effective': return line(`${c.on.length} 条判据都已生效`, own);
    case 'read': return line(UNREAD(r), read);
  }
}

function nextCard(r: Reading): NextCard {
  const { atlas, live, advance, s, task, x, head } = r;
  const { step, action } = advance;
  const conditions = advance.conditions.map(c => conditionLine(r, c));
  const failing = conditions.find(c => !c.holds);
  const opened = lastEvent(live.recent, task.id, e => e.type === 'batch.open');
  // `null`: the task had batches, but the last events do not reach back to the opening of one.
  const last = opened?.payload ?? (currentBatch(s.plan, task.id, x?.batch) === null ? undefined : null);
  const crew = defaultCrew(s.project, last);
  const stagePlan = atlas.getAs(task.version, 'version')?.plan ?? `plans/${s.project}-${s.stage}.md`;
  return {
    kind: step.kind, action, text: sentence(r), source: failing?.source ?? (action === 'start' ? lineOf(r) : at(x?.seq ?? head)),
    over: !action && advance.conditions.length === 0, ...(action === 'gate' ? { version: task.version } : {}),
    button: actionText(advance), ...(!action && failing ? { why: failing.text } : {}),
    ...(action === 'start' || action === 'open-batch' ? { crew: { text: crewText(crew), basis: crew.basis } } : {}),
    conditions,
    brief: advanceBrief(advance, {
      plan: s.plan, facts: s.facts, task: task.id, title: task.title, last, seq: head,
      texts: Object.fromEntries(keysOf(task).map(k => [k, atlas.getAs(`${task.id}#${k}`, 'criterion')?.text ?? ''])),
      row: task.src?.path ?? stagePlan, stagePlan,
      commit: (atlas.core.repos.find(p => p.key === normRepo('koine'))?.head ?? '').slice(0, 9),
    }),
  };
}
