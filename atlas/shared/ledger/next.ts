// The active slots and the next step (koine/0.3/A03/T01 D2; ADR-0076 decision 17; koine's
// docs/governance/task-scoping.md, 读法表, the TS-17 and TS-18 cells of each project; metadata.md,
// 等待原因 and the T10 item of 计划与状态页的表): pure functions, without I/O, of the plan entities (from
// git: a stage plan's tasks, its queue and the tasks' merged records) and the ledger's facts (the
// projection's tasks, slots, decisions, notices and findings). One copy (ADR-0076
// decision 4), called by:
// - the ledger agent's guards and the writing tool through it (planView: active slot, dependencies,
//   the last record, the stage's close), the reconciler and the continuous mirror at each commit
//   (planView's criteria and cancellations, ledger/plan.ts reads the plan at the commit);
// - the export's T56 (slot, wait and work state);
// - the extractor's active-slot check, for every project (OD-D289 question 4): a project not switched
//   gives the facts of its status page (extractor/old-reading/slots.ts converts them, the old reading of
//   the status note included), a switched one the export;
// - the shadow comparison of koine/0.3/A05/T02 D4, injected as a NextStepsFn.
//
// Active slots (activeSlots): the first N runnable items of the queue (TS-17), N from `slots.set`, else
// the project's initial value. Runnable: not COMPLETE, not stopped or paused, no blocking wait (等待原因:
// the reasons that do not hold a slot), every acceptance dependency effective COMPLETE, and not an
// idle reserved row. Only the ledger's wait reasons and the owner's designations are read, never a
// status note (0.2's DD-167). Each project's cell on top of that:
// - koine: a runnable reserved row takes a slot ahead of the queue; the first decision task to arrive at
//   an `owner-decision` or `after-decision` wait is listed and takes no slot;
// - krepi: a reserved row runs only with an OPEN finding that names it in 承接任务, by place;
// - kalyx, kyto: by place, waiting tasks hold their slots (kyto's prerequisite waits do not: they block);
// - kosmo, krino and every project not named above (kamp, a project founded later): by place; a decision,
//   countersign or participation task waiting (`owner-decision`, `counterpart`) has no batch in flight, so
//   outside the first N it yields at once.
// A started task outside the first N whose batch is in flight (opened, its record not merged) stays
// listed until that batch merges (TS-18 of every project: a reduced N, or a reserved row taking a slot;
// 0.3's DD-197). A reserved row is idle while no OPEN finding of its stage names it and no batch of it is
// in flight, and that is neither stopped nor paused: it reads PLANNED, takes no slot and is not
// BLOCKED, whatever its effective start says (共用判据 SR; 0.3's DD-227). A task the owner designated
// (`slot.assign`) holds a slot ahead of the queue (TS-17: every task IN PROGRESS is in a slot); a
// release (`slot.release`) only undoes the designation, the slots then follow TS-17 over the queue,
// and it cannot take away a slot the queue gives (负责人 2026-12-06 定，OD-D293 第 1 题). The wait
// shown is wait.ts's (shownWait, `not-in-slot` for a started task left out), and so is the work
// state, except that a started task left out reads BLOCKED whatever reason is shown first (TS-18).
//
// The next step (nextSteps): for each task the first of decision 17's rules that holds, of the 12 that
// 0.3 has the inputs for (OD-D290 question 1; the run marker of 先停一下 is 0.4's); each gives a kind and
// what it needs, the cards and their full text are 0.4's L12. Rule 5's review rounds are judged before rule 4:
// a batch in flight past its last round is to stop (reviewLimit, the records' `review_limits`; 0.3's DD-232);
// where no record gives a limit nothing is judged. A pending claim is only shown (rule 58):
// a pending close is not COMPLETE, a pending start not started, a pending criterion not effective. The
// 下一步 items (T10) are the listed tasks, at most N + 2, each with its tags, the batch's criteria (from
// the latest merged record that writes `batches`, the start record or a later one: 0.3's DD-207; with what
// the batches since left unchecked, batchPlan: OD-D637, 0.3's DD-411 and DD-459; an
// empty batch reads 批 n，不勾判据: 0.3's DD-183) and the remaining budget (budget_used and
// gate_runs_used of the latest record that writes them, then the budget cell's other clauses as
// written; ADR-0081 decision 30). "Latest" is the order the records merged: by the ledger's
// `record.merged` when it holds every record of the task, else the order the plan gives (ledger/plan.ts:
// the first-parent commit that added each file, the file name's date last).

import { WAIT_REASONS } from './kinds.ts';
import type { TaskState } from './projection.ts';
import { shownWait, shownWork, type ShownWait } from './wait.ts';

/** A task of a stage plan: its row, its place in the queue, and whether it is a reserved row. */
export interface PlanTask {
  id: string;
  /** Position in the stage plan's 推进队列; undefined: not in the queue. */
  queue?: number;
  /** The acceptance dependencies (task IDs). */
  deps: readonly string[];
  /** The criterion keys in order (D1…Dn). */
  criteria: readonly string[];
  /** Listed under 取消的任务. */
  cancelled?: boolean;
  /** A reserved row (共用判据 SR, or the queue's 预留 column). */
  reserved?: boolean;
  /** The 预算 cell as written. */
  budget?: string;
}

/** A merged record of a stage's task, as its YAML head gives it. */
export interface PlanRecord {
  path: string;
  kind: string;
  task?: string;
  batch?: number;
  /** `batches`: batch number → the criterion keys it is to check. */
  batches?: Readonly<Record<string, readonly string[]>>;
  /** `review_limits`: batch number → the review rounds it may have. */
  reviewLimits?: Readonly<Record<string, number>>;
  budgetUsed?: number;
  gateRunsUsed?: number;
  /** `criteria_checked`: the criterion keys the record checks. */
  checked?: readonly string[];
  /** `criteria_unchecked`: the n of 本批未勾选（第 n 次）. */
  unchecked?: number;
  /** The record carries `criteria_progress` (a counted criterion moved). */
  progress?: boolean;
}

/** A stage plan as the functions read it. */
export interface PlanStage {
  project: string;
  stage: string;
  tasks: readonly PlanTask[];
  /** The merged records of the stage's tasks, oldest first (the order they were merged, as far as git tells it). */
  records: readonly PlanRecord[];
  /** The stage gate's close record is merged (the checkpoint record of the stage's tag v<stage>.0, or its gate record, closesStage). */
  closed?: boolean;
}

/**
 * Whether a record of a project closes its stage (metadata.md 编号与租约, 作废): the checkpoint record of the stage's tag
 * v<stage>.0, or, of a project that sets no checkpoint, its gate record: a `review` without `task`, the file
 * `<date>-stage-gate-<stage>-review.md` (koine/0.4/A05/T01, DD-532). The ledger's tools (ledger/plan.ts) and the site
 * (src/board/plan.ts) ask it of the same records.
 */
export const closesStage = (r: { kind: unknown; task?: unknown; tag?: unknown; path: string }, stage: string): boolean =>
  (r.kind === 'checkpoint' && typeof r.tag === 'string' && r.tag.endsWith(`@v${stage}.0`))
  || (r.kind === 'review' && r.task === undefined
    && /^progress\/history\/[^/]+\/[0-9]{4}-[0-9]{2}-[0-9]{2}-stage-gate-([0-9]+\.[0-9]+)-review\.md$/.exec(r.path)?.[1] === stage);

/** What the ledger holds of a task: the projection's state (TaskState) and a few values it does not keep. */
export interface TaskFacts extends Pick<TaskState, 'start' | 'batch' | 'phase' | 'round' | 'wait' | 'slot' | 'stopped' | 'paused' | 'closed' | 'work'> {
  checked: readonly string[];
  pending: readonly string[];
  /** The `until` of the stop in force (wait.ts's stopUntils). */
  stopUntil?: string | null;
  /** The seq of the wait in force: koine passes over the decision task that arrived first. */
  waitSeq?: number;
  /** Claims pending for the task by kind (start, checked, close, …): shown only (rule 58). */
  claims?: readonly string[];
  /** Its start is pending on a single record (a start claim on a `-single.md` path; facts.ts): batch.open's exemption (ADR-0083 decision 4). */
  singleStart?: boolean;
  /** Whether a batch of the task is in flight; from the records when undefined (opened, its record not merged). */
  inFlight?: boolean;
}

export interface FindingFacts { id: string; open: boolean; stage?: string; assignees: readonly string[] }
/** An open decision and the tasks it names; `authorization`: a session's question asking for an authorization (0.4). */
export interface DecisionFacts { id: string; open: boolean; tasks: readonly string[]; authorization?: boolean }
export interface NoticeFacts { kind: string; about: string; to: readonly string[]; acked: readonly string[] }

export interface LedgerFacts {
  task(id: string): TaskFacts | undefined;
  /** N, from the project's `slots.set` (or its imported value); undefined: the initial value. */
  slots?: number;
  /** The findings and their 承接任务 (for the reserved rows). */
  findings: readonly FindingFacts[];
  decisions?: readonly DecisionFacts[];
  notices?: readonly NoticeFacts[];
  /** The seq of the ledger's `record.merged` of a record path (the order records merged; 0.3's DD-207). */
  merged?(path: string): number | undefined;
}

/** The wait reasons' rows of 等待原因 and the work states' names (the ledger spec, or this default). */
export interface Reading {
  waitReasons: Readonly<Record<string, { written: boolean; blocked: boolean }>>;
  work: { planned: string; active: string; blocked: string; complete: string };
}
export const READING: Reading = { waitReasons: WAIT_REASONS, work: { planned: 'PLANNED', active: 'IN PROGRESS', blocked: 'BLOCKED', complete: 'COMPLETE' } };

/** The waits koine passes over (TS-17, koine's cell: only these two reasons, no status words). */
export const PASS_OVER_WAITS: readonly string[] = ['owner-decision', 'after-decision'];

interface Cell { reservedFirst?: boolean; passOver?: boolean; yieldAtOnce?: readonly string[] }
/**
 * Each project's cell of TS-17 and TS-18 on top of the first N runnable items where it is not DEFAULT_CELL: koine's own,
 * and TS-17 as written for krepi, kalyx and kyto.
 */
const CELL: Readonly<Record<string, Cell>> = { koine: { reservedFirst: true, passOver: true }, krepi: {}, kalyx: {}, kyto: {} };
/** The cell of every other project (kosmo, krino, kamp and one founded later): kosmo's reading of a waiting task. */
const DEFAULT_CELL: Cell = { yieldAtOnce: ['owner-decision', 'counterpart'] };

/** N when no `slots.set` gives it: koine 0.3 starts with 4, every other stage with 3 (TS-17 of each project). */
export function initialSlots(project: string, stage: string): number {
  return project === 'koine' && stage === '0.3' ? 4 : 3;
}

export const BATCH_KINDS = new Set(['batch', 'close', 'stop', 'decision', 'single']);
/** The phases in which a round of review is under way: out or back, its fixes, or their check (批内阶段). */
export const REVIEW_PHASES: readonly string[] = ['review', 'fixing', 'verifying'];

/** One task's reading of the active slots. */
export interface TaskSlot {
  /** Listed among the active slots (T56's slot, 下一步's items): in a slot, passed over, or finishing its batch. */
  active: boolean;
  /** Holds one of the N slots. */
  inSlot: boolean;
  /** koine's decision task listed without a slot. */
  passedOver: boolean;
  /** Started, outside the first N, its batch in flight: yields once the batch merges (TS-18; DD-197). */
  finishing: boolean;
  /** An idle reserved row: PLANNED, no slot, not BLOCKED (SR; DD-227). */
  idle: boolean;
  /** Runnable in the sense of TS-17 (the slot aside). */
  runnable: boolean;
  wait: ShownWait | null;
  work: string;
}

export interface Slots {
  project: string;
  stage: string;
  /** N. */
  slots: number;
  /** The listed tasks, in the order 下一步 lists them: designated and (koine) reserved rows first, then the queue. */
  active: string[];
  passedOver?: string;
  tasks: Map<string, TaskSlot>;
}

const own = <T>(m: Readonly<Record<string, T>>, k: string): T | undefined => (Object.hasOwn(m, k) ? m[k] : undefined);

/**
 * The records of `task` in merge order: by the seq of their `record.merged` when the ledger holds one
 * for each, else in the plan's order (git's).
 */
export function recordsOf(plan: PlanStage, task: string, facts?: Pick<LedgerFacts, 'merged'>): PlanRecord[] {
  const rs = plan.records.filter(r => r.task === task);
  const seqs = rs.map(r => facts?.merged?.(r.path));
  if (rs.length < 2 || seqs.some(x => x === undefined)) return rs;
  return rs.map((r, i) => ({ r, s: seqs[i]! })).sort((a, b) => a.s - b.s).map(x => x.r);
}

/** Whether the record of batch `k` of `task` (or its start record, for no batch) is merged. */
export function recordMerged(plan: PlanStage, task: string, k: number | null): boolean {
  return recordsOf(plan, task).some(r => (k === null ? r.kind === 'start' || r.kind === 'single' : BATCH_KINDS.has(r.kind) && r.batch === k));
}

/** The largest `batch` of the task's merged batch records (batch, close, stop, decision, single); null without one. */
export function lastRecordedBatch(plan: PlanStage, task: string): number | null {
  let k: number | null = null;
  for (const r of recordsOf(plan, task)) if (BATCH_KINDS.has(r.kind) && typeof r.batch === 'number' && (k === null || r.batch > k)) k = r.batch;
  return k;
}

/**
 * The batch a task is at: the larger of the one the ledger opened (`batch.open`, `batch.phase`) and the
 * last its merged records give; null without either. A task that ran batches before its project's
 * import holds no batch event for them, so its next batch follows its records (批号连续; found in
 * koine/0.3/A03/T01's D5 trial: the import gives no batch).
 */
export function currentBatch(plan: PlanStage, task: string, batch: number | null | undefined): number | null {
  const recorded = lastRecordedBatch(plan, task);
  return batch === null || batch === undefined ? recorded : recorded === null ? batch : Math.max(batch, recorded);
}

export function inFlightOf(plan: PlanStage, id: string, x: TaskFacts | undefined): boolean {
  if (!x || x.closed || x.start !== 'effective') return false;
  if (x.inFlight !== undefined) return x.inFlight;
  return x.batch !== null && !recordMerged(plan, id, x.batch);
}

export const blocks = (reading: Pick<Reading, 'waitReasons'>, reason: string | undefined): boolean => reason !== undefined && (own(reading.waitReasons, reason)?.blocked ?? false);
/** Whether a task stands still in the ledger: stopped, paused, or waiting for what blocks it. */
export const isHalted = (reading: Pick<Reading, 'waitReasons'>, x: Pick<TaskFacts, 'stopped' | 'paused' | 'wait'> | undefined): boolean =>
  x !== undefined && (x.stopped || x.paused || blocks(reading, x.wait?.reason));

/** The active slots of a stage (TS-17 and TS-18, each project's cell). */
export function activeSlots(plan: PlanStage, facts: LedgerFacts, reading: Reading = READING): Slots {
  const cell = own(CELL, plan.project) ?? DEFAULT_CELL;
  const n = facts.slots ?? initialSlots(plan.project, plan.stage);
  const tasks = plan.tasks.filter(t => !t.cancelled);
  const queued = tasks.filter(t => t.queue !== undefined).sort((a, b) => a.queue! - b.queue!);
  const f = (id: string) => facts.task(id);
  const complete = (id: string) => f(id)?.closed === true;
  const started = (id: string) => f(id)?.start === 'effective';
  const openFinding = (id: string) => facts.findings.some(x => x.open && x.assignees.includes(id) && (x.stage === undefined || x.stage === plan.stage));
  const flight = new Map(tasks.map(t => [t.id, inFlightOf(plan, t.id, f(t.id))]));
  // Idle only while neither stopped nor paused: a stopped reserved row is BLOCKED like any other task.
  const idle = (t: PlanTask) => t.reserved === true && !complete(t.id) && !f(t.id)?.stopped && !f(t.id)?.paused && !openFinding(t.id) && !flight.get(t.id);
  const runnable = (t: PlanTask): boolean => {
    const x = f(t.id);
    if (complete(t.id) || x?.stopped || x?.paused || blocks(reading, x?.wait?.reason)) return false;
    if (!t.deps.every(complete)) return false;
    return !idle(t);
  };
  const held: PlanTask[] = [];
  const hold = (t: PlanTask) => {
    if (held.length < n && !held.includes(t)) held.push(t);
  };
  // The owner's designations first, then koine's reserved rows, then the queue. A release is no
  // designation: the task is taken by the queue like any other (OD-D293 question 1).
  for (const t of queued) if (f(t.id)?.slot === 'assign' && runnable(t)) hold(t);
  if (cell.reservedFirst) for (const t of queued) if (t.reserved && runnable(t)) hold(t);
  const passed = cell.passOver
    ? queued
      .filter(t => !t.reserved && runnable(t) && started(t.id) && PASS_OVER_WAITS.includes(f(t.id)?.wait?.reason ?? '') && !held.includes(t))
      .map((t, i) => ({ t, i, seq: f(t.id)?.waitSeq ?? Number.MAX_SAFE_INTEGER }))
      .sort((a, b) => a.seq - b.seq || a.i - b.i)[0]?.t
    : undefined;
  for (const t of queued) {
    if (held.length >= n) break;
    if (t !== passed && runnable(t)) hold(t);
  }
  const finishing = queued.filter(t => !held.includes(t) && t !== passed && started(t.id) && runnable(t) && flight.get(t.id)
    && !(cell.yieldAtOnce ?? []).includes(f(t.id)?.wait?.reason ?? ''));
  const first = held.filter(t => f(t.id)?.slot === 'assign' || (cell.reservedFirst && t.reserved));
  const listed = new Set([...held, ...(passed ? [passed] : []), ...finishing]);
  const active = [...first, ...queued.filter(t => listed.has(t) && !first.includes(t))].map(t => t.id);
  const out = new Map<string, TaskSlot>();
  for (const t of tasks) {
    const x = f(t.id);
    const isIdle = idle(t);
    const isActive = listed.has(t);
    const wait = !x || isIdle ? null : shownWait(x, { inSlot: isActive, stopUntil: x.stopUntil ?? null });
    // A started task left out of the slots is BLOCKED (TS-18 of every project) even where another
    // reason is shown first (a kosmo or krino task waiting on its counterpart; wait.ts shows one reason).
    const leftOut = x !== undefined && x.start === 'effective' && !x.closed && !isActive && !isIdle;
    const work = !x || isIdle ? reading.work.planned : leftOut ? reading.work.blocked : shownWork(reading, x, wait);
    out.set(t.id, { active: isActive, inSlot: held.includes(t), passedOver: t === passed, finishing: finishing.includes(t), idle: isIdle, runnable: runnable(t), wait, work });
  }
  return { project: plan.project, stage: plan.stage, slots: n, active, ...(passed ? { passedOver: passed.id } : {}), tasks: out };
}

// --- the next step ------------------------------------------------------------------------------

/** What a task's next step is, by the rule of decision 17 that gave it. */
export type StepKind =
  | 'complete' | 'cancelled' | 'close-pending'   // rule 1 (no 46): nothing, or 关闭待证
  | 'answer' | 'authorize'                       // rule 2 (no 47): an open decision names the task
  | 'resume' | 'unblock'                         // rule 3 (no 48): paused, stopped or a blocking wait
  | 'in-flight'                                  // rule 4 (no 49): a batch in flight or a pending claim
  | 'write-stop'                                 // rule 5 (no 50): TS-07 items 1 and 2; its review rounds before rule 4
  | 'not-runnable'                               // rule 6 (no 51): not in a slot, or dependencies missing
  | 'start'                                      // rule 7 (no 52)
  | 'open-batch'                                 // rule 8 (no 53)
  | 'close'                                      // rule 9 (no 54); its NOT RUN case is rule 3's (a not-run wait blocks)
  | 'start-reserved'                             // rule 11 (no 56); rule 10 (no 55) is the stage's (NextResult.gate)
  | 'none';                                      // no rule holds (not reached by a consistent ledger)

export interface Step {
  kind: StepKind;
  /** answer, authorize: the open decisions that name the task. */
  decisions?: string[];
  /** unblock: the reason (stopped, not-run, prerequisite) and what it waits on and until. */
  reason?: string;
  on?: string | null;
  until?: string | null;
  /** in-flight: the batch, its phase and round, the wait set and the pending claims; open-batch: the batch to open. */
  batch?: number | null;
  phase?: string | null;
  round?: number | null;
  pending?: string[];
  /** write-stop: which item of TS-07 (1: budget used up; 2: two batches without a check; rounds: `batch` is in review round `round`, past its `limit`). */
  ts07?: 1 | 2 | 'rounds';
  /** in-flight, write-stop (rounds): the review rounds the batch may have, where a record gives them (reviewLimit); `round` equal to it is the last. */
  limit?: number;
  /** not-runnable: the place in the queue, the place among the runnable items (N + 1 is next) and what is missing. */
  queue?: number | null;
  rank?: number | null;
  missing?: string[];
  /** open-batch: the batch's criteria from `batches` (null when no merged record gives them). */
  criteria?: string[] | null;
  /** start, start-reserved, open-batch: ask the owner the number of agents first (ADR-0076 decision 30). */
  askAgents?: boolean;
}

/** An item of 下一步 (T10). */
export interface NextLine {
  task: string;
  tags: string[];
  /** 本批判据: 本批判据待开工记录, 批 n，<keys>, 批 n，不勾判据 or <keys>. */
  criteria: string;
  /** 剩余预算 without the words. */
  budget: string;
  /** The item as T10 writes it, without its number: `<ID>`（<tags>）：<criteria>；剩余预算 <budget>。 */
  text: string;
}

export interface TaskNext {
  slot: TaskSlot;
  step: Step;
  /** Shared-page notices about the task not yet acknowledged by all: shown only (rule 12, no 57: 已告知 n/m). */
  notices: { about: string; acked: number; of: number }[];
}

export interface NextResult {
  slots: Slots;
  tasks: Map<string, TaskNext>;
  items: NextLine[];
  /** Every task of the stage is effective COMPLETE (or cancelled) and the gate is not closed: check the stage gate (rule 10, no 55). */
  gate: boolean;
}

/** The function the shadow comparison of koine/0.3/A05/T02 D4 is given. */
export type NextStepsFn = (plan: PlanStage, facts: LedgerFacts, reading?: Reading) => NextResult;

/** Split at a separator outside parentheses and code spans. */
function splitTop(s: string, sep: string): string[] {
  const out: string[] = [];
  let depth = 0, code = false, cur = '';
  for (const ch of s) {
    if (ch === '`') code = !code;
    else if (!code && (ch === '（' || ch === '(')) depth++;
    else if (!code && (ch === '）' || ch === ')')) depth = Math.max(0, depth - 1);
    if (ch === sep && depth === 0 && !code) {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  out.push(cur);
  return out.map(x => x.trim()).filter(x => x !== '');
}

const SIZE = /^(XL|[SML])(?=[，；]|$)/;

/** A budget cell read for 下一步: the size, the first figure (the limit), the first clause and the other clauses as written. */
export function readBudget(cell: string | undefined): { size: string; limit?: number; first: string; rest: string[] } | undefined {
  const raw = (cell ?? '').trim();
  const m = SIZE.exec(raw);
  if (!m) return undefined;
  const clauses = splitTop(raw, '；');
  let first: string, rest: string[];
  if (clauses[0] === m[1] && clauses.length > 1) {
    // Before the plan's migration (`M；≤4 PR（…），完整门 ≤2 次；…`): the cap is the next clause up to its first `，`.
    const parts = splitTop(clauses[1], '，');
    first = `${m[1]}，${parts[0]}`;
    rest = [...(parts.length > 1 ? [parts.slice(1).join('，')] : []), ...clauses.slice(2)];
  } else {
    // The first clause of ADR-0079 decision 10 (`M，≤4 PR；…`), or a size alone.
    first = clauses[0];
    rest = clauses.slice(1);
  }
  const limit = /^(?:XL|[SML])，\s*≤?\s*([0-9]+)/.exec(first)?.[1];
  return { size: m[1], ...(limit !== undefined ? { limit: Number(limit) } : {}), first, rest };
}

/** Criterion keys as a criterion line writes them: runs of three or more as `Da–Db`, the rest with `、`. */
export function keyText(keys: readonly string[]): string {
  const ns = [...new Set(keys.map(k => Number(/^D([0-9]+)$/.exec(k)?.[1] ?? NaN)))].filter(Number.isFinite).sort((a, b) => a - b);
  const out: string[] = [];
  for (let i = 0; i < ns.length;) {
    let j = i;
    while (j + 1 < ns.length && ns[j + 1] === ns[j] + 1) j++;
    if (j - i >= 2) out.push(`D${ns[i]}–D${ns[j]}`);
    else for (let k = i; k <= j; k++) out.push(`D${ns[k]}`);
    i = j + 1;
  }
  return [...out, ...keys.filter(k => !/^D[0-9]+$/.test(k))].join('、');
}

/** The criteria planned for each batch of a task, as batchPlan reads them. */
export interface BatchPlan {
  /** Batch number → the criterion keys it is to check. */
  batches: Readonly<Record<string, readonly string[]>>;
  /** The stopped batches whose criteria left moved the batches after them, ascending. */
  moved: readonly number[];
  /** The ordinary batches whose criteria left joined the next batch's, ascending; with `moved` empty too, `batches` is as the record writes it. */
  joined: readonly number[];
}

/** Batch n stopped: every batch after it moves one on, and batch n + 1 takes `left`, what n leaves it. */
function moveOn<V>(batches: Readonly<Record<string, V>>, n: number, left: V): Readonly<Record<string, V>> {
  return { ...Object.fromEntries(Object.entries(batches).map(([k, v]) => [Number(k) > n ? String(Number(k) + 1) : k, v])), [String(n + 1)]: left };
}

/**
 * The criteria each batch of `task` is to check: `batches` of the latest merged record that writes it (the start
 * record or a later one; DD-207), with what the batches since left unchecked (OD-D637, 0.3's DD-411 and DD-459);
 * undefined when no merged record writes it. The one reading of open-batch, the 下一步 item and the writing tool's
 * DD-207 warning.
 *
 * Only records merged after that one count (a record that writes `batches` itself has planned what follows it). The
 * batches up to the last with a record among them are taken in turn; a number up to the largest used by then that has no
 * record after it is done with. What batch n leaves is the criteria planned for it that no record merged before a later
 * batch's first one checks. A decision record counts so whatever its number, but is no batch's first record: one merged
 * after the next batch's record does not change the batches after n.
 * - Stopped (its last record, decision records aside, is a stop record): what it leaves goes to batch n + 1, and every
 *   batch after n moves one on.
 * - Ordinary, one that went on under its own number after a stop (krepi/0.1/V06/T00) included: what it leaves and no
 *   later batch is planned to check joins the next batch, ahead of that batch's own; the others stay. A number that only
 *   decision records have (lastRecordedBatch counts it), or that no record has, is one too.
 * With nothing left (all checked, `[]`, or n not planned) nothing changes. Whether the budget holds the batches is not
 * judged here (TS-07 is rule 5's, and people's).
 */
export function batchPlan(plan: PlanStage, task: string, facts?: Pick<LedgerFacts, 'merged'>): BatchPlan | undefined {
  return planAfter(recordsOf(plan, task, facts));
}

/** The batch a record is the record of: a decision record, which comes at any time, is none's. */
const batchOf = (r: PlanRecord): number | undefined => (BATCH_KINDS.has(r.kind) && r.kind !== 'decision' ? r.batch : undefined);

/** batchPlan of a task's records in the order they merged. */
function planAfter(rs: readonly PlanRecord[]): BatchPlan | undefined {
  const at = rs.findLastIndex(r => r.batches !== undefined);
  if (at === -1) return undefined;
  const since = rs.slice(at + 1);
  const numbers = (records: readonly PlanRecord[]) => records.flatMap(r => (BATCH_KINDS.has(r.kind) && r.batch !== undefined ? [r.batch] : []));
  const before = Math.max(0, ...numbers(rs.slice(0, at + 1))), recorded = numbers(since), last = Math.max(0, ...recorded);
  /** Batch → the place in `since` of its last record. */
  const ends = new Map<number, number>();
  for (const [i, r] of since.entries()) if (batchOf(r) !== undefined) ends.set(r.batch!, i);
  let batches = rs[at].batches!;
  const moved: number[] = [], joined: number[] = [];
  /** The next batch planned or with a record: a number mistyped in a record costs no more than another. */
  const after = (n: number) => Math.min(...[...Object.keys(batches).map(Number), ...recorded].filter(k => k > n));
  for (let n = after(0); n <= last; n = after(n)) {
    if (n <= before && !ends.has(n)) continue;
    const end = ends.get(n) ?? -1;
    const next = since.findIndex((r, j) => j > end && (batchOf(r) ?? 0) > n);
    const checked = new Set(since.slice(0, next === -1 ? undefined : next).flatMap(r => r.checked ?? []));
    const left = (own(batches, String(n)) ?? []).filter(c => !checked.has(c));
    if (since[end]?.kind === 'stop') {
      if (left.length === 0) continue;
      batches = moveOn(batches, n, left);
      moved.push(n);
    } else {
      const later = new Set(Object.entries(batches).flatMap(([k, keys]) => (Number(k) > n ? keys : [])));
      const join = left.filter(c => !later.has(c));
      if (join.length === 0) continue;
      const to = String(n === last ? n + 1 : after(n));
      batches = { ...batches, [to]: [...join, ...(own(batches, to) ?? [])] };
      joined.push(n);
    }
  }
  return { batches, moved, joined };
}

/**
 * The review rounds batch `batch` of `task` may have (TS-07; 0.3's DD-232): `review_limits` of the latest merged record
 * that writes it, moved on with the batches by the stops merged after that record (batchPlan's `moved`: batch n + 1
 * takes the limit of the stopped batch n), a stop record that writes `batches` itself included, but not by the stop of a
 * batch that went on under its number; undefined where no record gives the batch one, and nothing is judged.
 */
export function reviewLimit(plan: PlanStage, task: string, batch: number, facts?: Pick<LedgerFacts, 'merged'>): number | undefined {
  const rs = recordsOf(plan, task, facts);
  const at = rs.findLastIndex(r => r.reviewLimits !== undefined);
  if (at === -1) return undefined;
  /** Stopped batch → whether the batches after it moved on, by the last plan that has it and under which it stopped. */
  const moves = new Map<number, boolean>();
  for (let end = at + 1, from = end; end <= rs.length; end++) {
    if (end < rs.length && rs[end].batches === undefined) continue;
    // The records under one plan, up to and with the one that writes the next: its numbers are those the stops had led to.
    const held = [...rs.slice(0, end), ...rs.slice(end, end + 1).map(r => ({ ...r, batches: undefined }))];
    const p = planAfter(held);
    for (const { kind, batch: n } of held.slice(from)) {
      if (kind === 'stop' && n !== undefined && p && own(p.batches, String(n))) moves.set(n, p.moved.includes(n));
    }
    from = end + 1;
  }
  let limits: Readonly<Record<string, number | undefined>> = rs[at].reviewLimits!;
  for (const [n, moved] of [...moves].sort((a, b) => a[0] - b[0])) {
    // Written after a stop of the batch and without it, the limits have the numbers it led to.
    if (own(rs[at].reviewLimits!, String(n)) === undefined && rs.slice(0, at + 1).some(r => r.kind === 'stop' && r.batch === n)) continue;
    // One whose last record is no stop went on under its number.
    if (moved && rs.findLast(r => batchOf(r) === n)?.kind === 'stop') limits = moveOn(limits, n, own(limits, String(n)));
  }
  return own(limits, String(batch));
}

/** The budget used and the full gate runs used, from the latest record that writes each (ADR-0081 decisions 10, 12); 0 before any batch record. */
export function budgetUsed(plan: PlanStage, task: string, facts?: Pick<LedgerFacts, 'merged'>): { used?: number; gate?: number } {
  const rs = [...recordsOf(plan, task, facts)].reverse();
  const used = rs.find(r => r.budgetUsed !== undefined)?.budgetUsed ?? (rs.some(r => BATCH_KINDS.has(r.kind)) ? undefined : 0);
  const gate = rs.find(r => r.gateRunsUsed !== undefined)?.gateRunsUsed;
  return { ...(used !== undefined ? { used } : {}), ...(gate !== undefined ? { gate } : {}) };
}

/** 剩余预算 of T10: the first clause, the other clauses of the cell as written, then `用 <used>` (and `、<gate runs>`). */
export function budgetText(cell: string | undefined, use: { used?: number; gate?: number }): string {
  const b = readBudget(cell);
  const head = b ? [b.first, ...b.rest].join('，') : (cell ?? '').trim();
  const used = use.used === undefined ? '用量未声明' : `用 ${use.used}${use.gate !== undefined ? `、${use.gate}` : ''}`;
  return head ? `${head}，${used}` : used;
}

/** The next step of every task of a stage, the stage's gate and the items of 下一步. */
export function nextSteps(plan: PlanStage, facts: LedgerFacts, reading: Reading = READING): NextResult {
  const slots = activeSlots(plan, facts, reading);
  const tasks = new Map<string, TaskNext>();
  const f = (id: string) => facts.task(id);
  const complete = (id: string) => f(id)?.closed === true;
  const queued = plan.tasks.filter(t => !t.cancelled && t.queue !== undefined).sort((a, b) => a.queue! - b.queue!);
  const runnableOrder = queued.filter(t => slots.tasks.get(t.id)?.runnable).map(t => t.id);
  for (const t of plan.tasks) {
    const x = f(t.id);
    const s = slots.tasks.get(t.id) ?? { active: false, inSlot: false, passedOver: false, finishing: false, idle: false, runnable: false, wait: null, work: reading.work.planned };
    const notices = (facts.notices ?? [])
      .filter(n => n.kind === 'shared-page' && n.about === t.id && n.acked.length < n.to.length)
      .map(n => ({ about: n.about, acked: n.acked.length, of: n.to.length }));
    tasks.set(t.id, { slot: s, step: stepOf(plan, t, x, s, facts, reading, complete, runnableOrder), notices });
  }
  const live = plan.tasks.filter(t => !t.cancelled);
  const gate = live.length > 0 && live.every(t => complete(t.id)) && !plan.closed;
  const items = slots.active.slice(0, slots.slots + 2).map(id => nextLine(plan, plan.tasks.find(t => t.id === id)!, f(id), slots.tasks.get(id)!, facts));
  return { slots, tasks, items, gate };
}

function stepOf(
  plan: PlanStage, t: PlanTask, x: TaskFacts | undefined, s: TaskSlot, facts: LedgerFacts, reading: Reading,
  complete: (id: string) => boolean, runnableOrder: readonly string[],
): Step {
  const started = x?.start === 'effective';
  const effective = (c: string) => (x?.checked ?? []).includes(c);
  const allEffective = t.criteria.length > 0 && t.criteria.every(effective);
  const pending = [...new Set([...(x?.start === 'pending' ? ['start'] : []), ...((x?.pending ?? []).length > 0 ? ['checked'] : []), ...(x?.claims ?? [])])].sort();
  // 1. COMPLETE effective or cancelled: nothing; a pending close is shown (关闭待证).
  if (t.cancelled) return { kind: 'cancelled' };
  if (x?.closed) return { kind: 'complete' };
  if (pending.includes('close')) return { kind: 'close-pending', pending };
  // 2. An open decision names the task (TS-07 item 8): the answer card, the authorization card for an authorization.
  const open = (facts.decisions ?? []).filter(d => d.open && d.tasks.includes(t.id));
  if (open.length > 0) return { kind: open.some(d => d.authorization) ? 'authorize' : 'answer', decisions: open.map(d => d.id) };
  // 3. Paused, stopped, or a wait that blocks (TS-07, TS-11, TS-18): resume, or the card that unblocks.
  if (x?.paused) return { kind: 'resume' };
  if (x?.stopped) return { kind: 'unblock', reason: 'stopped', on: null, until: x.stopUntil ?? null };
  if (x?.wait && blocks(reading, x.wait.reason)) return { kind: 'unblock', reason: x.wait.reason, on: x.wait.on, until: x.wait.until };
  // 5, its review rounds, before 4: the batch in flight started a round past its limit. The last round and its fixes and
  // check are within it, and a batch whose review has passed (awaiting-owner, ready, recording) is not stopped.
  const flying = inFlightOf(plan, t.id, x);
  const batch = x?.batch ?? null, round = x?.round ?? null;
  const limit = flying && batch !== null ? reviewLimit(plan, t.id, batch, facts) : undefined;
  if (limit !== undefined && round !== null && round > limit && !allEffective && REVIEW_PHASES.includes(x?.phase ?? '')) {
    return { kind: 'write-stop', ts07: 'rounds', batch, round, limit };
  }
  // 4. A batch in flight, or a pending claim (a record not merged): its phase, its review round (and the limit) and whom it waits on.
  if (flying || pending.length > 0) {
    return { kind: 'in-flight', batch, phase: x?.phase ?? null, round, ...(limit !== undefined ? { limit } : {}), reason: x?.wait?.reason, on: x?.wait?.on ?? null, until: x?.wait?.until ?? null, pending };
  }
  // 5. Budget used up with criteria left, or two batches without a check (TS-07 items 1, 2).
  const b = readBudget(t.budget);
  const use = budgetUsed(plan, t.id, facts);
  const spent = b?.limit !== undefined && use.used !== undefined && use.used >= b.limit;
  if (started && !allEffective) {
    if (spent) return { kind: 'write-stop', ts07: 1 };
    const last = [...recordsOf(plan, t.id, facts)].reverse().find(r => BATCH_KINDS.has(r.kind));
    if (last && (last.unchecked ?? 0) >= 2 && !last.progress) return { kind: 'write-stop', ts07: 2 };
  }
  // 6. Not in an active slot, or dependencies not all effective COMPLETE (TS-17, TS-06, TS-18): its place and what is missing.
  const missing = t.deps.filter(d => !complete(d));
  if (!s.active || missing.length > 0) {
    const why = [...missing, ...(s.idle ? ['finding'] : []), ...(!s.active && s.runnable ? ['slot'] : [])];
    const rank = runnableOrder.indexOf(t.id);
    return { kind: 'not-runnable', queue: t.queue ?? null, rank: rank === -1 ? null : rank + 1, missing: why };
  }
  // 7. In a slot, dependencies effective, not started: start (ask the number of agents). A reserved row is rule 11's.
  if (!started && !t.reserved) return { kind: 'start', askAgents: true };
  // 8. Started, its last record effective, budget left, criteria left, no batch open: open batch k with its criteria.
  const at = currentBatch(plan, t.id, x?.batch);
  if (started && !allEffective && !spent && recordMerged(plan, t.id, at)) {
    const k = (at ?? 0) + 1;
    const planned = own(batchPlan(plan, t.id, facts)?.batches ?? {}, String(k));
    const crit = planned ? [...planned] : null;
    return { kind: 'open-batch', batch: k, criteria: crit, askAgents: true };
  }
  // 9. Every criterion effective and no close claim: close. Criteria left NOT RUN (TS-11) are a `not-run`
  // wait, which blocks: rule 3 gave its card (the stop the decision's 转停止 means) before this one.
  if (started && allEffective) return { kind: 'close' };
  // 11. A reserved row with an OPEN finding that names it, in its slot: start, ahead of the queue.
  if (!started && t.reserved) return { kind: 'start-reserved', askAgents: true };
  return { kind: 'none' };
}

function nextLine(plan: PlanStage, t: PlanTask, x: TaskFacts | undefined, s: TaskSlot, facts: LedgerFacts): NextLine {
  const started = x?.start === 'effective';
  const tags = s.passedOver
    ? [x?.wait?.reason === 'after-decision' ? '决定后收尾' : '纯等待负责人决定']
    : ['活动', started ? '已开工' : '未开工'];
  let criteria: string;
  if (!started) criteria = '本批判据待开工记录';
  else {
    const k = inFlightOf(plan, t.id, x) ? x!.batch! : (currentBatch(plan, t.id, x?.batch) ?? 0) + 1;
    const keys = own(batchPlan(plan, t.id, facts)?.batches ?? {}, String(k));
    if (keys) {
      criteria = keys.length === 0 ? `批 ${k}，不勾判据` : `批 ${k}，${keyText(keys)}`;
    } else {
      const left = t.criteria.filter(c => !(x?.checked ?? []).includes(c));
      criteria = left.length > 0 ? keyText(left) : `批 ${k}，不勾判据`;
    }
  }
  const budget = budgetText(t.budget, budgetUsed(plan, t.id, facts));
  return { task: t.id, tags, criteria, budget, text: `\`${t.id}\`（${tags.join('，')}）：${criteria}；剩余预算 ${budget}。` };
}

// --- the plan view the guards, the reconciler and the export read -------------------------------

/**
 * The plan view of guards.ts (PlanView) and the reconciler's (decide.ts, ReconcilePlan) over the stages
 * of a plan and the ledger's facts of each project; undefined only where the plan has no stage for the
 * task's project and stage (a task the plan does not define is in no slot, has no dependency met and
 * no record). `current` names each project's stage for stageClosed.
 */
export interface PlanViewAll {
  inActiveSlot(task: string): boolean | undefined;
  dependenciesComplete(task: string): boolean | undefined;
  previousRecordMerged(task: string): boolean | undefined;
  /** The largest batch of the task's merged batch records (null: none), for batch.open's next batch. */
  lastRecordedBatch(task: string): number | null | undefined;
  /** Whether the task's start is pending on a single record (TaskFacts.singleStart), for batch.open's exemption. */
  singleStart(task: string): boolean | undefined;
  stageClosed(project: string): boolean | undefined;
  criteria(task: string): readonly string[] | undefined;
  cancelled(task: string): boolean | undefined;
  /** Whether the task is defined in its stage's plan (a finding's assignees, guards.ts). */
  taskDefined(task: string): boolean | undefined;
  /** Whether the view read the plan of a stage (`<project>/<version>`): the guards name a stage it lacks (review 1, M-4). */
  stageRead(stage: string): boolean;
  /** The stage's active slots (memoised), for T56. */
  slots(project: string, stage: string): Slots | undefined;
}

export function planView(stages: readonly PlanStage[], factsOf: (project: string, stage: string) => LedgerFacts, current: ReadonlyMap<string, string>, reading: Reading = READING): PlanViewAll {
  const byKey = new Map(stages.map(s => [`${s.project}/${s.stage}`, s]));
  const factsMemo = new Map<string, LedgerFacts>();
  const factsOfStage = (project: string, stage: string): LedgerFacts => {
    const k = `${project}/${stage}`;
    if (!factsMemo.has(k)) factsMemo.set(k, factsOf(project, stage));
    return factsMemo.get(k)!;
  };
  const stageOf = (task: string) => byKey.get(task.split('/').slice(0, 2).join('/'));
  const memo = new Map<string, Slots>();
  const slotsOf = (s: PlanStage) => {
    const k = `${s.project}/${s.stage}`;
    if (!memo.has(k)) memo.set(k, activeSlots(s, factsOfStage(s.project, s.stage), reading));
    return memo.get(k)!;
  };
  const taskOf = (s: PlanStage, id: string) => s.tasks.find(t => t.id === id);
  return {
    inActiveSlot: task => {
      const s = stageOf(task);
      return s ? slotsOf(s).tasks.get(task)?.active ?? false : undefined;
    },
    dependenciesComplete: task => {
      const s = stageOf(task);
      if (!s) return undefined;
      const t = taskOf(s, task);
      const facts = factsOfStage(s.project, s.stage);
      return t !== undefined && t.deps.every(d => facts.task(d)?.closed === true);
    },
    previousRecordMerged: task => {
      const s = stageOf(task);
      if (!s) return undefined;
      return recordMerged(s, task, currentBatch(s, task, factsOfStage(s.project, s.stage).task(task)?.batch));
    },
    lastRecordedBatch: task => {
      const s = stageOf(task);
      return s ? lastRecordedBatch(s, task) : undefined;
    },
    singleStart: task => {
      const s = stageOf(task);
      return s ? factsOfStage(s.project, s.stage).task(task)?.singleStart === true : undefined;
    },
    stageClosed: project => {
      const stage = current.get(project);
      const s = stage === undefined ? undefined : byKey.get(`${project}/${stage}`);
      return s ? s.closed === true : undefined;
    },
    criteria: task => {
      const s = stageOf(task);
      return s ? taskOf(s, task)?.criteria : undefined;
    },
    cancelled: task => {
      const s = stageOf(task);
      const t = s ? taskOf(s, task) : undefined;
      return t ? t.cancelled === true : undefined;
    },
    taskDefined: task => {
      const s = stageOf(task);
      return s ? taskOf(s, task) !== undefined : undefined;
    },
    stageRead: stage => byKey.has(stage),
    slots: (project, stage) => {
      const s = byKey.get(`${project}/${stage}`);
      return s ? slotsOf(s) : undefined;
    },
  };
}
