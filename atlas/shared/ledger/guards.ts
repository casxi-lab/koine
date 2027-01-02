// The guards of the ledger's state transitions (ADR-0076 decision 4: one copy, here, which the
// writing tool, the ledger agent and the review workflow all call): whether an event that is right
// in form may happen now. The rules are koine's docs/governance/metadata.md, `## 台账`: the 守卫的要点
// column of the kinds table (事件), 编号与租约, 写入者 and 告知与回执; koine/0.3/A05/T00 batch 2 writes
// them (its inventory, rows 15–30, 56, 67 and 68), and koine/0.3/A03/T01 the six finding kinds' (发现,
// the 守卫 column; its inventory no 25–31). The server judges none of this (it checks form, chain,
// expect and idempotency only).
//
// A guard reads the state the event would act on: the projection of the stored events, with the
// events still waiting in the agent's queue applied after them (`state`), and what the ledger does not
// hold, through injected functions: the plan view and active slots (koine/0.3/A03/T01; tests use
// sample functions) and the effectivity table (T55, read from main). A function that does not know
// (`undefined`, e.g. before koine/0.3/A03/T01 wires the real one) refuses rather than guesses.
//
// No rule the pages do not write is added here (the start record's stop condition): task.resume,
// task.pause, task.unpause, wait.clear and notice.send have no guard. A kind this file does not name is refused.
//
// The events of the owner's commands (koine/0.4/A02/T00; ADR-0072 decision 10) are of the source `signed`, and nothing else
// is: a signed `decision.answer` and `owner.command`. `signed` says that the verifier wrote it: only the verifier hands them
// over, by its own socket (ledger/agent/). What the passkey signed is the verifier's to check; here the event must be what
// the command makes it (owner.ts), and the question, the command taken back and the state must still be what they were when
// it was signed. The event that an advance is void (`void`) is of no signature and has no command: it may only make void one
// that stands, by the key that signed that, and only where the ledger shows that it was not done.

import { A_DAY, type Asked, FEWEST, MOST, OPEN, OPTION, problemOf, QUESTION, type Wrong } from '../ask.ts';
import { commandProblem, type Command } from '../command/command.ts';
import { questionText } from '../command/digest.ts';
import { readSessionName, sessionNameOf } from '../session-names.ts';
import type { Registration } from './facts.ts';
import { jcs } from './jcs.ts';
import { citedAnswer, ROLES, SHARED_PREFIX_PROJECTS } from './kinds.ts';
import { isHalted } from './next.ts';
import { isOwnerId, ownerEvent, questionOf, voidEvent } from './owner.ts';
import { groupOfEvent, ownerOf, type Decision, type Finding, type Group, type LedgerEvent, type Projection } from './projection.ts';
import { isSharedPrefix, sharedInGit, type LedgerSpec } from './spec.ts';

/** What the plan and the active slots say (koine/0.3/A03/T01); `undefined` when not known. */
export interface PlanView {
  /** The task holds an active slot (TS-17, or a slot.assign). */
  inActiveSlot(task: string): boolean | undefined;
  /** Every acceptance dependency of the task is effective COMPLETE. */
  dependenciesComplete(task: string): boolean | undefined;
  /** The task's last record (the start record or the last batch's) is merged. */
  previousRecordMerged(task: string): boolean | undefined;
  /**
   * The largest batch of the task's merged batch records (null: none; absent or undefined: not read). A
   * task's batches before its project's import have records and no batch event: batch.open's next
   * batch follows the larger of the two (批号连续; koine/0.3/A03/T01's D5 trial).
   */
  lastRecordedBatch?(task: string): number | null | undefined;
  /**
   * The task's start is pending on a single record (ADR-0083 decision 4): a start claim pending on a path whose file
   * name ends `-single.md` (shared/single.ts; the ledger holds the claim's path, not the record's kind). Absent: no task
   * is read as a single record's (a view before koine/0.3/A03/T00 batch 2).
   */
  singleStart?(task: string): boolean | undefined;
  /** The project's stage is closed (the stage gate's close record is merged). */
  stageClosed(project: string): boolean | undefined;
  /** The task is defined in the plan (a finding's assignees: 发现, `finding.open`, `finding.assign`); absent or undefined: not known. */
  taskDefined?(task: string): boolean | undefined;
  /**
   * Whether the view read the plan of a stage (`<project>/<version>`), so that a refusal for an answer
   * not known names the stage it lacks; absent: a view that reads no plan (review 1, M-4).
   */
  stageRead?(stage: string): boolean;
}

/** A row's state in the effectivity table (T55, 台账状态); undefined: the project has no row. */
export type LedgerState = '影子' | '台账' | '已回退';

/** An event as the guards read it: what the agent has filled in, before signing. */
export interface GuardEvent {
  id?: string;
  type: string;
  project: string;
  subject: string;
  mode: string;
  source: string;
  actor: { session: string; label: string; role?: string };
  payload: Record<string, unknown>;
  /** When it was written (UTC). */
  at?: string;
  note?: string;
  /** The seq of the event a correction corrects (事件的键, `corrects`). */
  corrects?: number;
}

export interface GuardContext {
  spec: LedgerSpec;
  /** The stored events' projection, with the queued events applied after them. */
  state: Projection;
  plan: PlanView;
  effectivity(project: string): LedgerState | undefined;
  /** The project the agent recognised for the writer; undefined for the agent's own sources (importer, reconciler, exporter). */
  writer?: string;
  /** Subjects of the events waiting in the queue (not the one judged, nor signed ones written after it). */
  queuedSubjects?: readonly string[];
  /** Numbers taken from the leases and handed to sessions, not yet named by an event (as subjects, `DD-12`). */
  taken?: readonly string[];
  /**
   * The imported fact in force (shared/ledger/genesis.ts) of a project, by fact and key, from the
   * same events as `state`; the agent supplies it (koine/0.3/A05/T02, OD-D285 question 4).
   */
  genesis?(project: string, fact: string, key: string): Record<string, unknown> | undefined;
  /**
   * Whether the continuous mirror has imported the project again at the commit (koine/0.3/A05/T02
   * D2: the cutover pull request's merge commit is imported once more before the `cutover`);
   * undefined when the agent runs no mirror.
   */
  mirrored?(project: string, commit: string): boolean | undefined;
  /**
   * The event at a seq of `state` that the ledger agent answers for: it finds its own signature on the stored one, or has
   * the event in its queue. The server gave the stored events and could have changed them. Undefined: there is none, or
   * it cannot answer for it.
   */
  vouched?(seq: number): LedgerEvent | undefined;
  /** Whether a claim of this kind of the task is pending in the ledger (facts.ts, `claims`); absent: not known. */
  claimed?(task: string, claim: string): boolean;
  /** The SHA-256, in hexadecimal, of a text's UTF-8 bytes. */
  sha256?(text: string): string;
  /** Of each decision its first registration, from the same events as `state` (facts.ts). Without this and `isInner` no session of a task registers one. */
  registrations?(): ReadonlyMap<string, Registration>;
  /** Whether an address is of a network of somebody's own (ledger/inner.ts). */
  isInner?(address: string): boolean;
}

/** A refusal: a code a program can tell apart, and the reason for people. */
export interface GuardRefusal {
  code: string;
  reason: string;
}

const refuse = (code: string, reason: string): GuardRefusal => ({ code, reason });
const own = <T>(m: Record<string, T>, k: string): T | undefined => (Object.hasOwn(m, k) ? m[k] : undefined);

/**
 * The number subject of a prefix: `DD-12` for a finding prefix, `OD-D12` for a decision prefix, `ADR-0090` for ADR.
 * Finding and decision numbers have at least two digits (引用的写法): `FD-06`, `OD-D01` (DD-494).
 */
export const numberSubject = (prefix: string, n: number): string => {
  const digits = String(n).padStart(prefix === 'ADR' ? 4 : 2, '0');
  return prefix.startsWith('OD-') ? `${prefix}${digits}` : `${prefix}-${digits}`;
};

/** The prefix and number of a finding or decision subject. */
export function splitNumber(subject: string): { prefix: string; n: number } | undefined {
  const m = /^(OD-[A-Z])([0-9]+)$/.exec(subject) ?? /^([A-Z]+)-([0-9]+)$/.exec(subject);
  return m ? { prefix: m[1], n: Number(m[2]) } : undefined;
}

/**
 * A number written by hand has the form `numberSubject` gives: `FD-6` for `FD-06` is refused, because
 * the gate refuses it once it is stored and exported, and the ledger only grows (DD-494).
 */
function numberForm(subject: string): GuardRefusal | null {
  const num = splitNumber(subject);
  const form = num && numberSubject(num.prefix, num.n);
  return form === undefined || subject === form ? null : refuse('number-form', `${subject} is written ${form}`);
}

/** A new finding or decision number: in the project's lease, and written as `numberSubject` writes it. */
function newNumberGuard(g: Group, ev: GuardEvent): GuardRefusal | null {
  const num = splitNumber(ev.subject);
  if (!num || !leased(g, num.prefix, num.n)) return refuse('number-not-leased', `${ev.subject} is not in ${ev.project}'s lease`);
  return numberForm(ev.subject);
}

/** The events that take a new number (写入者: a finding's or a decision's registration, not its correction; id.lease). */
export function takesNewNumber(_spec: LedgerSpec, _g: Group, ev: GuardEvent): boolean {
  if (ev.type === 'id.lease') return true;
  return (ev.type === 'finding.open' || ev.type === 'decision.open') && ev.corrects === undefined;
}

/** The stage a task belongs to (`koine/0.3/A03/T01` → `koine/0.3`). */
const stageOfTask = (task: string): string => task.split('/').slice(0, 2).join('/');

/** Why an answer of the plan view is not known: the view did not read the task's stage, or it reads no plan (review 1, M-4). */
function unknownWhy(plan: PlanView, what: string, task?: string): GuardRefusal {
  const stage = task === undefined ? undefined : stageOfTask(task);
  if (stage !== undefined && plan.stageRead && !plan.stageRead(stage)) return refuse('plan-unknown', `${what} is not known: stage ${stage} is not in the plan view`);
  return refuse('plan-unknown', `${what} is not known (the plan view is not wired)`);
}

const tri = (v: boolean | undefined, plan: PlanView, what: string, task?: string): GuardRefusal | undefined =>
  v === undefined ? unknownWhy(plan, what, task) : undefined;

function taskGuards(ctx: GuardContext, g: Group, ev: GuardEvent): GuardRefusal | null {
  const t = own(g.tasks, ev.subject);
  const pl = ev.payload;
  switch (ev.type) {
    case 'batch.open': {
      // A single record's task opens its batch 1 on a pending start, its record not merged (ADR-0083 decision 4;
      // metadata.md 单份记录, 宣称): only that batch, and only while no batch was opened; the batch number and the
      // active slot are judged as for any task. A second batch means the record was converted into a start record
      // (decision 9), whose merge makes the start effective: then the guard is the usual one.
      const first = t?.start === 'pending' && t.batch === null && pl.batch === 1;
      const single = first && ctx.plan.singleStart ? ctx.plan.singleStart(ev.subject) : false;
      const unknownSingle = tri(single, ctx.plan, `whether ${ev.subject}'s start is pending on a single record`, ev.subject);
      if (unknownSingle) return unknownSingle;
      if (!single) {
        if (t?.start !== 'effective') return refuse('start-not-effective', `${ev.subject} has no effective start`);
        const merged = ctx.plan.previousRecordMerged(ev.subject);
        const unknown = tri(merged, ctx.plan, `whether ${ev.subject}'s last record is merged`, ev.subject);
        if (unknown) return unknown;
        if (!merged) return refuse('record-unmerged', `${ev.subject}'s last record is not merged`);
      }
      const next = Math.max(t!.batch ?? 0, ctx.plan.lastRecordedBatch?.(ev.subject) ?? 0) + 1;
      if (pl.batch !== next) return refuse('batch-not-next', `${ev.subject}'s next batch is ${next}, not ${String(pl.batch)}`);
      const slot = ctx.plan.inActiveSlot(ev.subject);
      const none = tri(slot, ctx.plan, `whether ${ev.subject} holds an active slot`, ev.subject) ?? (slot ? null : refuse('not-in-slot', `${ev.subject} holds no active slot`));
      return none ?? tiersGuard(pl) ?? openedBy(ctx, g, ev);
    }
    case 'batch.phase':
      return t && t.batch === pl.batch ? null : refuse('batch-not-open', `batch ${String(pl.batch)} of ${ev.subject} is not open`);
    case 'task.stop':
      if (t?.start !== 'effective') return refuse('start-not-effective', `${ev.subject} has no effective start`);
      return t.closed ? refuse('task-complete', `${ev.subject} is COMPLETE`) : null;
    case 'wait.set':
      // One wait reason at a time; a stop and a pause bring theirs (stopped, owner-pause).
      if (t?.stopped) return refuse('task-stopped', `${ev.subject} is stopped (its wait reason is stopped)`);
      if (t?.paused) return refuse('task-paused', `${ev.subject} is paused (its wait reason is owner-pause)`);
      return t?.wait ? refuse('wait-set', `${ev.subject} already waits (${t.wait.reason}); clear it first`) : null;
    case 'slot.assign':
    case 'slot.release':
      return answered(g, pl.decision);
    default:
      return null;
  }
}

/** The tiers of a batch.open: at least one, and none for a role that gets no agent. */
function tiersGuard({ agents, tiers }: Record<string, unknown>): GuardRefusal | null {
  if (tiers === undefined) return null;
  const roles = ROLES.filter(r => Object.hasOwn(tiers as object, r));
  if (roles.length === 0) return refuse('no-tier', 'tiers names the tier of at least one role; leave it out when none is known');
  const idle = roles.find(r => (agents as Record<string, number> | undefined)?.[r] === 0);
  return idle ? refuse('tier-without-agent', `tiers gives ${idle} a tier, and agents gives it no agent`) : null;
}

/** The signed command a batch.open names: it asks for this very batch, and nothing took it back or used it. */
function openedBy(ctx: GuardContext, g: Group, ev: GuardEvent): GuardRefusal | null {
  const { command: number, batch, agents, tiers } = ev.payload;
  if (number === undefined) return null;
  const held = own(g.commands ?? {}, String(number));
  if (!held || held.kind !== 'advance') return refuse('no-such-command', `${String(number)} is not an advance the ledger holds`);
  if (held.state !== 'stands') return refuse(`command-${held.state}`, `${String(number)} is ${held.state} (seq ${held.by})`);
  const c = ctx.vouched?.(held.seq!)?.payload.command as Command | undefined;
  if (!c) return refuse('not-vouched', `${String(number)}: the ledger agent does not find its own signature on seq ${held.seq}`);
  const asked = { action: c.body.action, task: c.target.task, batch: c.body.batch, agents: c.body.agents, tiers: c.body.tiers ?? {} };
  const opened = { action: 'open-batch', task: ev.subject, batch, agents, tiers: tiers ?? {} };
  const other = (Object.keys(opened) as (keyof typeof opened)[]).filter(k => jcs(asked[k] ?? null) !== jcs(opened[k] ?? null));
  if (other.length === 0) return null;
  return refuse('not-as-signed', `${String(number)} asks for ${other.map(k => `${k} ${jcs(asked[k] ?? null)}`).join(', ')}; the event has ${other.map(k => jcs(opened[k] ?? null)).join(', ')}`);
}

/** A decision as decision.open reads it: in the event's group, else in main (a shadow trial on a decision main holds; as findingOf). */
const decisionOf = (ctx: GuardContext, g: Group, id: string): Decision | undefined => own(g.decisions, id) ?? own(ctx.state.groups.main.decisions, id);

function answered(g: Group, decision: unknown): GuardRefusal | null {
  const d = typeof decision === 'string' ? own(g.decisions, decision) : undefined;
  return d?.state === 'answered' ? null : refuse('decision-unanswered', `${String(decision)} is not answered`);
}

/** Whether `n` lies in a leased segment of the prefix in group `g`. */
function leased(g: Group, prefix: string, n: number): boolean {
  return (own(g.leases, prefix)?.segments ?? []).some(s => s.state === 'leased' && s.from <= n && n <= s.to);
}

/** Whether `n` is taken for a new lease in group `g`: leased or void in main, or in `g` itself (as the server's quote counts). */
function allocated(ctx: GuardContext, g: Group, prefix: string, n: number): boolean {
  const groups = g === ctx.state.groups.main ? [g] : [ctx.state.groups.main, g];
  return groups.some(x => (own(x.leases, prefix)?.segments ?? []).some(s => s.state !== 'returned' && s.from <= n && n <= s.to));
}

function numberGuards(ctx: GuardContext, g: Group, ev: GuardEvent): GuardRefusal | null {
  const pl = ev.payload;
  const from = pl.from as number, to = pl.to as number;
  switch (ev.type) {
    case 'id.lease': {
      // A shared prefix (ADR) is leased only while its five projects all read 台账 (ADR-0076 decision 7;
      // OD-D301 question 2; sharedInGit); before that, and after one of them rolled back, ADRs take their
      // numbers in git. A project that joined later is not asked (OD-D661).
      if (isSharedPrefix(ctx.spec, ev.subject)) {
        const outside = sharedInGit(p => ctx.effectivity(p));
        if (outside.length > 0) return refuse('shared-before-all-ledger', `${ev.subject} numbers are taken in git unless ${SHARED_PREFIX_PROJECTS.join(', ')} all read 台账 (not now: ${outside.join(', ')})`);
      }
      // As many numbers as the table gives; fewer only where the free run ends (returned numbers go
      // first, and a returned tail may be shorter than a lease).
      const size = own(ctx.spec.leaseSizes, ev.subject);
      if (size === undefined) return refuse('no-lease-size', `${ev.subject} has no lease size`);
      const n = to - from + 1;
      if (n === size || (n < size && allocated(ctx, g, ev.subject, to + 1))) return null;
      return refuse('lease-size', `a lease of ${ev.subject} takes ${size} numbers, or fewer up to the end of a free run; not ${n}`);
    }
    case 'id.return': {
      if (isSharedPrefix(ctx.spec, ev.subject)) return refuse('shared-no-return', `${ev.subject} numbers are not returned (OD-D301 question 2)`);
      // Only the unused tail of the holder's current lease, with nothing of the prefix waiting (inventory row 68).
      const seg = (own(g.leases, ev.subject)?.segments ?? []).find(s => s.state === 'leased' && s.from <= from && to === s.to);
      if (!seg) return refuse('not-a-leased-tail', `${from}–${to} is not the tail of a leased segment of ${ev.subject}`);
      const queued = new Set(ctx.queuedSubjects ?? []);
      if ([...queued].some(s => s === ev.subject || splitNumber(s)?.prefix === ev.subject)) {
        return refuse('prefix-queued', `events of ${ev.subject} are waiting in the queue`);
      }
      const taken = new Set(ctx.taken ?? []);
      for (let n = from; n <= to; n++) {
        const s = numberSubject(ev.subject, n);
        if (Object.hasOwn(g.subjects, s) || queued.has(s) || taken.has(s)) return refuse('number-used', `${s} is used or handed out`);
      }
      return null;
    }
    case 'id.void': {
      const closed = ctx.plan.stageClosed(ev.project);
      const rolledBack = own(ctx.state.groups.main.cutovers, ev.project)?.state === 'rollback';
      if (rolledBack || closed) return null;
      return tri(closed, ctx.plan, `whether ${ev.project}'s stage is closed`) ?? refuse('void-too-early', `numbers are void only after ${ev.project}'s stage closes or rolls back`);
    }
    case 'decision.open': {
      const d = decisionOf(ctx, g, ev.subject);
      if (ev.corrects !== undefined) {
        // A registration corrected (its tasks and criteria added; koine/0.3/A05/T10 D3) takes no number: it
        // names the registration in force, the decision.open, its last correction or the imported row, whose
        // number may be older than any lease; and only while the decision is open, so that no answer is lost.
        if (!d) return refuse('no-such-decision', `${ev.subject} is not in the ledger`);
        if (d.state !== 'open') return refuse('decision-not-open', `${ev.subject} is answered: its registration is not corrected`);
        return d.seq === ev.corrects ? null : refuse('not-the-registration', `${ev.subject}'s registration in force is seq ${d.seq}, not ${ev.corrects}`);
      }
      // Registered again, an answered decision would read open, its answer lost (DD-476); as finding-exists.
      if (d) return refuse('decision-exists', `${ev.subject} is registered; a correction carries corrects`);
      return newNumberGuard(g, ev);
    }
    case 'decision.answer': {
      const d = own(g.decisions, ev.subject);
      if (ev.corrects !== undefined) {
        // A transcription corrected after the owner corrects an answer (负责人的回答文件, 更正): a new
        // decision.answer with the corrected SHA-256 that names the answer in force (koine/0.3/A03/T01 no 15).
        if (d?.state !== 'answered' || d.seq !== ev.corrects) return refuse('not-the-answer', `${ev.subject}'s answer in force is not seq ${ev.corrects}`);
        if (d.signed !== undefined) return refuse('answer-signed', `${ev.subject} was answered with a signature (${d.signed}): no transcription corrects that`);
      } else if (d?.state !== 'open') return refuse('decision-not-open', `${ev.subject} was not asked, or is answered`);
      return ev.source === 'transcribed' ? null : refuse('source-not-transcribed', 'an answer is transcribed, or signed');
    }
    case 'slots.set':
      return answered(g, pl.decision);
    default:
      return null;
  }
}

/**
 * Whether what an advance or a dispatch asks for was done, by the state of its task now: its start claimed or in force, this batch or a
 * later one opened (by whatever command), the stop record written, the close claimed or in force. Undefined of the other steps, and
 * of a task that is not stopped: it may have been, and have gone on since.
 */
function done(ctx: Pick<GuardContext, 'claimed'>, g: Group, { kind, target: { task }, body }: Command): boolean | undefined {
  const t = task === undefined ? undefined : own(g.tasks, task);
  switch (kind === 'dispatch' ? 'start' : body.action) {
    case 'start': return t !== undefined && t.start !== 'none';
    case 'open-batch': return (t?.batch ?? 0) >= (body.batch as number);
    case 'write-stop': return t?.stopped || undefined;
    case 'close': return t?.closed || ctx.claimed?.(task!, 'close');
    default: return undefined;
  }
}

/** Whether the ledger shows that a command which was handed on has been carried out. As `done`, and of 解除阻塞 that the task stands still no more. */
export function carriedOut(ctx: Pick<GuardContext, 'claimed' | 'spec'>, g: Group, c: Command): boolean {
  return c.body.action === 'unblock' ? !isHalted(ctx.spec, own(g.tasks, c.target.task!)) : done(ctx, g, c) ?? false;
}

/** The kinds that ask for a step of a task: they stand until they are used, taken back or void. */
export const ASKS: ReadonlySet<string | null> = new Set(['advance', 'dispatch']);

/**
 * The owner's events and no other are `signed` (both ways round), and such an event is what its command makes it, down to
 * the id. Null: it is no owner's event, or a good one.
 */
function ownerGuards(ctx: GuardContext, g: Group, ev: GuardEvent): GuardRefusal | null {
  const pl = ev.payload;
  if (ev.source !== 'signed') {
    if (ev.type === 'owner.command' || (ev.type === 'decision.answer' && pl.command !== undefined)) return refuse('source-not-signed', 'the owner\'s signed events come from the verifier alone');
    return ev.id !== undefined && isOwnerId(ev.id) ? refuse('id-reserved', `${ev.id}: ids beginning cmd- are those of the owner's signed commands`) : null;
  }
  if (ev.type !== 'owner.command' && ev.type !== 'decision.answer') return refuse('not-signable', `${ev.type} is not an event of the owner's signature`);
  if (ctx.writer !== undefined) return refuse('source-not-signed', 'the owner\'s signed events come from the verifier alone');
  if (ev.mode !== 'ledger') return refuse('not-in-ledger', `${ev.project} does not read 台账: the owner's commands are not written for a trial`);
  if (ev.corrects !== undefined) return refuse('signed-corrects', 'a signed event corrects none');
  if (!ctx.sha256) return refuse('not-vouched', 'no SHA-256 is wired');
  const commands = g.commands ?? {};
  const same = (made: { id: string; type: string; project: string; subject: string; payload: Record<string, unknown> }) =>
    (['id', 'type', 'project', 'subject', 'payload'] as const).every(k => jcs(made[k]) === jcs(ev[k] ?? null)) ? null : refuse('not-as-signed', `the event is not the one ${made.id} makes`);
  if (pl.command === undefined) {
    // An advance or a dispatch is void, its passkey revoked: only one that nothing was done on, and the key that signed it.
    const held = own(commands, ev.subject), was = held?.seq ? ctx.vouched?.(held.seq)?.payload : undefined;
    if (ev.type !== 'owner.command' || !held || !ASKS.has(held.kind) || !was) return refuse('no-such-command', `${ev.subject} is not an advance or a dispatch the ledger holds`);
    if (held.state !== 'stands') return refuse(`command-${held.state}`, `${ev.subject} is ${held.state} (seq ${held.by})`);
    const did = done(ctx, g, was.command as Command);
    if (did !== false) return did ? refuse('command-done', `what ${ev.subject} asks for was done`) : refuse('command-unsure', `nothing in the ledger shows whether what ${ev.subject} asks for was done`);
    return same(voidEvent({ number: ev.subject, digest: held.digest, key: String(was.key), project: held.project }));
  }
  const problem = commandProblem(pl.command);
  if (problem) return refuse('not-a-command', problem);
  const command = pl.command as unknown as Command, { kind, target, body, object } = command;
  const digest = ctx.sha256(jcs(command)), key = String(pl.key);
  if (!ASKS.has(kind) && kind !== 'answer' && kind !== 'withdraw') return refuse('not-signable', `${kind} is not a command the ledger takes`);
  const mine = own(commands, String(ev.id));
  if (mine) return refuse(mine.state === 'withdrawn' ? 'command-withdrawn' : 'command-exists', `${ev.id} is ${mine.state === 'withdrawn' ? `withdrawn (seq ${mine.by})` : `in the ledger (seq ${mine.seq})`}`);
  if (ASKS.has(kind)) {
    const about = target.task ?? target.stage!;
    const known = new RegExp(ctx.spec.shapes[target.task ? 'task' : 'projectStage']).test(about);
    return known ? same(ownerEvent(command, { digest, key })) : refuse('not-in-plan', `${about} is of no project of the key table`);
  }
  if (kind === 'withdraw') {
    const id = target.command!, taken = own(commands, id);
    if (taken && taken.digest !== object) return refuse('not-as-signed', `the withdrawal names another command than ${id}`);
    if (taken && (taken.kind === 'answer' || taken.kind === 'withdraw')) return refuse('not-withdrawable', `${id} is ${taken.kind === 'answer' ? 'an answer, which stands' : 'itself a withdrawal'}`);
    if (taken && taken.state !== 'stands') return refuse(`command-${taken.state}`, `${id} is ${taken.state} (seq ${taken.by})`);
    return same(ownerEvent(command, { digest, key, ...(taken ? { project: taken.project } : {}) }));
  }
  // An answer: the question is judged once more here, for it may have been corrected or answered since it was signed.
  const decision = target.decision!, d = own(g.decisions, decision);
  if (d?.state !== 'open') return refuse('decision-not-open', `${decision} was not asked, or is answered`);
  const q = questionOf(ctx.vouched?.(d.seq));
  if (!q) return refuse('not-vouched', `${decision}: the ledger agent does not find its own signature on a question at seq ${d.seq}`);
  if (ctx.sha256(questionText(q)) !== object) return refuse('question-changed', `${decision} is not the question that was signed (seq ${d.seq})`);
  const chosen = body.chosen as string[];
  if (new Set(chosen).size !== chosen.length || !chosen.every(c => q.options.includes(c))) return refuse('not-an-option', `${decision} has no such option`);
  const made = ownerEvent(command, { digest, key, earlier: q.earlier, project: ownerOf(ctx.spec, decision) });
  const twin = Object.entries(g.decisions).find(([, x]) => x.signed === made.payload.number);
  if (twin) return refuse('answer-number-taken', `${String(made.payload.number)} is the answer to ${twin[0]}`);
  return same(made);
}

function noticeAck(ctx: GuardContext, g: Group, ev: GuardEvent): GuardRefusal | null {
  const pl = ev.payload;
  // The notice by its seq: in main first, then in the acknowledgement's own group (as the projection reads it).
  const n = own(ctx.state.groups.main.notices, String(pl.notice)) ?? own(g.notices, String(pl.notice));
  if (!n) return refuse('no-such-notice', `no notice ${String(pl.notice)}`);
  if (!n.to.includes(pl.from as string)) return refuse('not-a-recipient', `${String(pl.from)} is not among the notice's recipients`);
  if (ev.subject !== pl.from) return refuse('ack-subject', 'an acknowledgement is about the recipient\'s project key (its `from`)');
  if (ctx.writer === undefined) return null;
  // The recipient writes it itself; in 0.3 the sender may transcribe it (inventory row 67); no one else.
  if (ev.source === 'transcribed') return ctx.writer === n.project ? null : refuse('not-the-sender', `${ctx.writer} did not send notice ${String(pl.notice)}`);
  return ctx.writer === pl.from ? null : refuse('third-party-ack', `${ctx.writer} is neither the recipient nor, transcribing, the sender`);
}

const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

/** A finding as the guards read it: in the event's group, else in main (a shadow trial on an imported finding, as the projection copies it). */
const findingOf = (ctx: GuardContext, g: Group, id: string): Finding | undefined => own(g.findings, id) ?? own(ctx.state.groups.main.findings, id);

/** A finding's assignees (finding.open, finding.assign, finding.reopen): tasks of its project, defined in the plan. */
function assigneesGuard(ctx: GuardContext, ev: GuardEvent, assignees: unknown): GuardRefusal | null {
  for (const t of strList(assignees)) {
    if (ownerOf(ctx.spec, t) !== ev.project) return refuse('other-project-task', `${t} is not ${ev.project}'s: a finding's assignees are its project's tasks`);
    const defined = ctx.plan.taskDefined?.(t);
    if (defined === undefined) return unknownWhy(ctx.plan, `whether ${t} is defined in the plan`, t);
    if (!defined) return refuse('task-undefined', `${t} is not defined in the plan`);
  }
  return null;
}

/**
 * The six finding kinds' guards (发现, the 守卫 column; ADR-0082 decisions 5, 8, 10, 14; koine/0.3/A03/T01
 * no 25–31). The writer and its number go first (writerRules: the project session, its own prefix).
 */
function findingGuards(ctx: GuardContext, g: Group, ev: GuardEvent): GuardRefusal | null {
  const S = ctx.spec.finding;
  const pl = ev.payload;
  const f = findingOf(ctx, g, ev.subject);
  const exists = () => (f ? null : refuse('no-such-finding', `${ev.subject} is not in the ledger`));
  switch (ev.type) {
    case 'finding.open': {
      if (pl.severity === S.unclassified) return refuse('unclassified', `a session does not register ${S.unclassified} (only the importer writes it)`);
      // A correction names the registration in force (the finding.open, the last correction or the imported row; review 1, M-1).
      if (ev.corrects !== undefined) {
        if (!f) return exists();
        return f.registered === ev.corrects ? null : refuse('not-the-registration', `${ev.subject}'s registration in force is seq ${f.registered}, not ${ev.corrects}`);
      }
      if (f) return refuse('finding-exists', `${ev.subject} is registered; a correction carries corrects`);
      const number = newNumberGuard(g, ev);
      if (number) return number;
      const a = assigneesGuard(ctx, ev, pl.assignees);
      if (a) return a;
      if (typeof pl.from !== 'string') return null;
      // Receiving (ADR-0082 decision 5): from a switched project, a finding it transferred to this one and
      // this one has not received; from a project not switched, an OPEN finding the import brought.
      const source = ownerOf(ctx.spec, pl.from);
      if (source === ev.project) return refuse('from-own-project', `${pl.from} is ${ev.project}'s own`);
      const sf = findingOf(ctx, g, pl.from);
      if (!sf) return refuse('from-unknown', `${pl.from} is not in the ledger`);
      if (source !== undefined && ctx.effectivity(source) === '台账') {
        const i = sf.to_project.indexOf(ev.project);
        return sf.state === S.open && i !== -1 && (sf.to_id[i] ?? '-') === '-' ? null : refuse('from-not-pending', `${pl.from} is not transferred to ${ev.project} awaiting receipt`);
      }
      return sf.state === S.open ? null : refuse('from-not-open', `${pl.from} is not an OPEN finding of ${source ?? 'its project'}`);
    }
    case 'finding.grade':
      if (!f) return exists();
      if (pl.severity === S.unclassified) return refuse('unclassified', `a grade is never ${S.unclassified}`);
      return f.state === S.open ? null : refuse('finding-disposed', `${ev.subject} is ${f.state}: only a finding not disposed of is graded`);
    case 'finding.assign':
      if (!f) return exists();
      return f.state === S.open ? assigneesGuard(ctx, ev, pl.assignees) : refuse('finding-not-open', `${ev.subject} is ${f.state}, not ${S.open}`);
    case 'finding.transfer': {
      if (!f) return exists();
      if (f.state !== S.open) return refuse('finding-not-open', `${ev.subject} is ${f.state}, not ${S.open}`);
      const to = typeof pl.to === 'string' ? [pl.to] : strList(pl.to);
      if (to.length === 0 && ev.corrects === undefined) return refuse('no-recipient', 'a transfer names the project it goes to (only its correction withdraws it)');
      if (to.includes(ev.project)) return refuse('transfer-to-self', `a finding is not transferred to its own project ${ev.project}`);
      if (pl.to_id === undefined) return null;
      const ids: unknown[] = typeof pl.to_id === 'string' ? [pl.to_id] : Array.isArray(pl.to_id) ? pl.to_id : [];
      if (ids.length !== to.length) return refuse('to-id-mismatch', `to_id names ${ids.length} number(s) for ${to.length} project(s)`);
      for (let i = 0; i < to.length; i++) {
        if (ids[i] === '-') continue;
        if (ownerOf(ctx.spec, String(ids[i])) !== to[i]) return refuse('to-id-project', `${String(ids[i])} is not a finding of ${to[i]}`);
        const form = numberForm(String(ids[i]));
        if (form) return form;
      }
      return null;
    }
    case 'finding.reopen':
      if (!f) return exists();
      if (f.state !== S.deferred) return refuse('finding-not-deferred', `${ev.subject} is ${f.state}, not ${S.deferred}`);
      return answered(g, pl.decision) ?? assigneesGuard(ctx, ev, pl.assignees);
    case 'finding.note':
      if (!f) return exists();
      return f.state === S.open || f.state === S.deferred ? null : refuse('finding-disposed', `${ev.subject} is ${f.state}: a note is only for an ${S.open} or ${S.deferred} finding`);
    default:
      return null;
  }
}

/** What is wrong with a question, and what its session is to do. */
const ASK_WRONG: Record<Wrong, string> = {
  long: `is too long (a question has at most ${QUESTION} characters, an option ${OPTION}): shorten it`, newline: 'has a line break: write it in one line', control: 'has a control character: take it out',
  unseen: 'has a character that is not seen, or one that turns the order of the others round: take it out', broken: 'has an unpaired surrogate: take it out', empty: 'says nothing',
  secret: 'has what looks like a key or a token: take it out, the ledger is public', mail: 'has an e-mail address: take it out, the ledger is public', path: 'has a path of this Mac: take it out, the ledger is public',
  host: 'has the name of a host that is known only inside: take it out, the ledger is public', address: 'has a private or shared IP address: take it out, the ledger is public',
  count: `has too few or too many options: give ${FEWEST} to ${MOST}`, twice: 'is there twice', recommended: 'is marked as recommended, and is not the first: put it first',
};
const DAY_MS = 24 * 3_600_000;
/**
 * The session of a task registers a question of its own task, and nothing else of what takes a number (写入者, 任务会话的提问; koine/0.4/A02/T03,
 * design rows 11 and 15; OD-D732). Null: this is one; undefined: here no session of a task does.
 */
function taskAsks(ctx: GuardContext, g: Group, ev: GuardEvent): GuardRefusal | null | undefined {
  const asked = ev.payload as unknown as Asked, [task] = asked.tasks;
  if (!ctx.registrations || !ctx.isInner || ev.mode !== 'ledger' || ev.at === undefined) return undefined;
  if (asked.tasks.length !== 1) return refuse('ask-one-task', 'the session of a task asks about that task: tasks names it, and no other');
  if (ownerOf(ctx.spec, task) !== ev.project) return refuse('ask-other-project', `${task} is not ${ev.project}'s`);
  const name = sessionNameOf(task);
  if (ev.actor.label !== name) return refuse('ask-other-task', `${ev.actor.label} is not the session of ${task}, which is ${name}: a session asks about its own task`);
  if (asked.asked_by !== name) return refuse('ask-asked-by', `asked_by is the session's own name, ${name}`);
  if (ev.note !== undefined) return refuse('ask-note', 'a question has no note: leave it out, and write what the owner has to know into the question');
  if (asked.criteria.some(c => !c.startsWith(`${task}#`))) return refuse('ask-criteria', `criteria names those of ${task} alone: leave the others out`);
  const problem = problemOf(asked, ctx.isInner);
  if (problem) return refuse(`ask-${problem.wrong}`, `${problem.option === undefined ? 'the question' : `option ${problem.option + 1}`} ${ASK_WRONG[problem.wrong]}`);
  const own = [...ctx.registrations()].filter(([, r]) => r.session === 'task' && r.tasks[0] === task), since = Date.parse(ev.at) - DAY_MS;
  const open = own.filter(([id]) => g.decisions[id]?.state === 'open').length;
  if (own.filter(([, r]) => Date.parse(r.at) > since).length >= A_DAY) return refuse('ask-too-many', `${task} has asked ${A_DAY} questions in 24 hours, and no more are taken: go on with what needs no answer, and ask later`);
  if (open >= OPEN) return refuse('ask-too-many-open', `${open} questions of ${task} have no answer yet, and no more are taken: wait for the answers, and have the project session settle in the ledger those that need none any more`);
  return null;
}

/** The rules on who writes (写入者, inventory rows 55 and 56), before the kind's guard. */
function writerRules(ctx: GuardContext, g: Group, ev: GuardEvent): GuardRefusal | null {
  if (ev.actor.role === 'proof' && ev.actor.session !== 'project') return refuse('proof-not-by-project', 'a proof session\'s events are written by the project session');
  // 发现: every finding event is written by the project session, which holds the lease; task sessions and agents draft them (review 1, H-1).
  if (new RegExp(ctx.spec.findingKind).test(ev.type) && ev.actor.session !== 'project') return refuse('not-project-session', `${ev.type} is written by the project session (task sessions and agents draft it)`);
  if (takesNewNumber(ctx.spec, g, ev)) {
    if (ev.actor.role === 'proof') return refuse('proof-takes-no-number', 'a proof session takes no number');
    if (ev.actor.session !== 'project') {
      const why = ev.type === 'decision.open' ? taskAsks(ctx, g, ev) : undefined;
      if (why !== null) return why ?? refuse('not-project-session', `${ev.type} takes a new number: only the project session writes it`);
    }
  } else if (ev.type === 'decision.open') {
    // A registration's correction takes no number, but stays the project session's (写入者; koine/0.3/A05/T10 D3).
    if (ev.actor.role === 'proof') return refuse('proof-takes-no-number', 'a proof session registers no decision, nor corrects one');
    if (ev.actor.session !== 'project') return refuse('not-project-session', `${ev.type} is written by the project session, a correction too`);
  }
  // By the first registration: that the project session has corrected it since does not make it its question.
  if (ev.type === 'decision.answer' && ev.actor.session !== 'project' && ctx.registrations?.().get(ev.subject)?.session === 'task') return refuse('ask-answer', `${ev.subject} was asked by a task's session: the owner signs its answer on the site, or the project session transcribes it from the answer file`);
  if (ctx.writer === undefined) return null;
  if (ev.project !== ctx.writer) return refuse('other-project', `the event is ${ev.project}'s, the writer is ${ctx.writer}'s`);
  // A shared prefix is the writer's own: its numbers go under the project that leases them (OD-D301 question 2).
  const owner = isSharedPrefix(ctx.spec, ev.subject) ? ev.project : ownerOf(ctx.spec, ev.subject);
  if (ev.type !== 'notice.ack' && owner !== ctx.writer) return refuse('other-project-subject', `${ev.subject} is not ${ctx.writer}'s`);
  return null;
}

/**
 * Whether a session may take a number of `prefix` from the lease (编号与租约, 写入者): only the project
 * session, which holds the project's lease, never a proof session, and only of the project's prefixes; and the session
 * of a task of the project, by its name, a decision number for what it asks (写入者, 任务会话的提问).
 */
export function mayTake(spec: LedgerSpec, project: string, actor: { session: string; label?: string; role?: string }, prefix: unknown): GuardRefusal | null {
  const shared = isSharedPrefix(spec, prefix);
  if (typeof prefix !== 'string' || (!shared && !Object.hasOwn(spec.prefixes, prefix))) return refuse('not-a-prefix', `${String(prefix)} is not a lease prefix`);
  if (actor.role === 'proof') return refuse('proof-takes-no-number', 'a proof session takes no number');
  const task = readSessionName(actor.label ?? '', [project])?.task, asks = task !== undefined && sessionNameOf(task) === actor.label && prefix.startsWith('OD-');
  if (actor.session !== 'project' && !asks) return refuse('not-project-session', 'numbers are taken by the project session, which holds the lease; the session of a task takes only the numbers of the questions it asks');
  // A shared prefix (ADR): any project's session, for the ADR its project writes (OD-D301 question 2).
  if (!shared && spec.prefixes[prefix] !== project) return refuse('other-project-subject', `${prefix} is not ${project}'s`);
  return null;
}

/**
 * The start's guard (宣称与证据键, 开工; TS-06, TS-17): every acceptance dependency of the task is
 * effective COMPLETE and the task holds an active slot. Checked when the start is proposed and again,
 * by the reconciler, when its record merges (ADR-0080 decision 2; koine/0.3/A05/T01 inventory no 13).
 * `dependenciesOnly`: when a single record, or a start record converted from one, merges, only the
 * acceptance dependencies are checked again, not the slot (ADR-0083 decision 5: the slot was checked when
 * the start was proposed and when batch 1 opened; a task pushed out of its slot meanwhile still merges).
 */
export function startGuard(plan: PlanView, task: string, opts: { dependenciesOnly?: boolean } = {}): GuardRefusal | null {
  const deps = plan.dependenciesComplete(task);
  const unknown = tri(deps, plan, `whether ${task}'s dependencies are COMPLETE`, task);
  if (unknown) return unknown;
  if (!deps) return refuse('dependencies-incomplete', `an acceptance dependency of ${task} is not effective COMPLETE`);
  if (opts.dependenciesOnly) return null;
  const slot = plan.inActiveSlot(task);
  return tri(slot, plan, `whether ${task} holds an active slot`, task) ?? (slot ? null : refuse('not-in-slot', `${task} holds no active slot`));
}

/**
 * What the ledger knows of findings (the findings projection; findingView in shared/ledger/findings.ts):
 * null, a finding the ledger does not hold; undefined, not known (the view is not wired).
 */
export interface FindingView {
  /** The finding's assignees (承接任务). */
  assignees(id: string): readonly string[] | null | undefined;
}

/** A merged record's disposition of a finding, as the guard reads it. */
export interface Disposition {
  /** The record's `kind` and `task`. */
  kind?: string;
  task?: string;
  /**
   * The record's project: its history directory's (`progress/history/<project>/`); for a maintenance
   * record, the project of the numbers it lists (ADR-0082 decision 6).
   */
  dir: string;
  /** A maintenance record's: the projects of the numbers it lists (one, or the record is refused). */
  owners?: readonly string[];
  /** The numbers the record registers (`findings`). */
  findings: readonly string[];
  /** The record's body names a decision of its project as the basis (an OD number or an answer number; 决定编号的写法). */
  basis: boolean;
  /** The finding disposed of. */
  finding: string;
}

const NO_TASK_REGISTERED = new Set(['review', 'reply', 'maintenance', 'checkpoint']);

/** Why a disposition of a finding the ledger does not hold is refused, when its record merges and when it is proposed. */
const NOT_IN_LEDGER = (id: string) => `${id} is not in the ledger: a record disposes only of a finding the ledger holds (imported or registered)`;

/**
 * The guard of a finding's disposition when its record merges (发现, 处置; ADR-0082 decisions 6 and 7;
 * koine/0.3/A05/T01 inventory no 27). Only for records merged after their project's cutover: records
 * merged before it are replayed without it (no 34). null, a refusal (`no-such-finding` for a finding
 * the ledger does not hold, with or without a task; koine/0.3/A05/T04 D3), or `plan-unknown` when the
 * findings view is not wired.
 */
export function dispositionGuard(spec: LedgerSpec, view: FindingView, d: Disposition): GuardRefusal | null {
  // A maintenance record disposes of one project's findings: its project is the prefixes' (ADR-0082 decision 6).
  if (d.owners !== undefined && d.owners.length > 1) {
    return refuse('mixed-projects', `a maintenance record disposes of one project's findings; its numbers are ${d.owners.join(', ')}'s`);
  }
  if (ownerOf(spec, d.finding) !== d.dir) return refuse('cross-project', `${d.finding} is not ${d.dir}'s: no project disposes of another's findings`);
  if (d.kind === 'step') return refuse('step-disposes', 'a step record disposes of no finding');
  const assignees = view.assignees(d.finding);
  // After a cutover every finding of the project is in the ledger, imported or registered (OD-D554).
  if (assignees === null) return refuse('no-such-finding', NOT_IN_LEDGER(d.finding));
  if (d.task !== undefined) {
    if (assignees === undefined) return refuse('plan-unknown', `the assignees of ${d.finding} are not known (the findings view is not wired)`);
    return assignees.includes(d.task) ? null : refuse('not-assigned', `${d.finding} is not assigned to ${d.task}`);
  }
  if (d.kind === 'plan-change' || d.kind === 'instantiation') {
    return d.basis ? null : refuse('no-basis', `a ${d.kind} record without a task names the owner's decision it disposes of ${d.finding} on`);
  }
  if (d.kind !== undefined && NO_TASK_REGISTERED.has(d.kind)) {
    if (d.findings.includes(d.finding)) return null;
    if (assignees === undefined) return refuse('plan-unknown', `the assignees of ${d.finding} are not known (the findings view is not wired)`);
    return assignees.length === 0 ? null : refuse('has-assignees', `${d.finding} has assignees: it is reassigned before a ${d.kind} record disposes of it`);
  }
  return refuse('kind-cannot-dispose', `a ${d.kind ?? 'record without kind'} without a task disposes of no finding`);
}

/**
 * Whether a body names a decision of the project as a basis (决定编号的写法): an OD number with the
 * project's decision letter, or the number of an answer of the project (citedAnswer;
 * ADR-0082 decision 7). Only the writing is checked, never the answer file.
 */
export function hasDecisionBasis(spec: LedgerSpec, project: string, body: string): boolean {
  const letters = Object.entries(spec.prefixes).filter(([p, k]) => k === project && p.startsWith('OD-')).map(([p]) => p.slice(3));
  const od = letters.length > 0 && new RegExp(`(?<![A-Za-z0-9-])OD-(?:${letters.join('|')})[0-9]+(?![0-9])`).test(body);
  const answer = new RegExp(`(?<![A-Za-z0-9-])${citedAnswer(project)}(?![A-Za-z0-9.-])`).test(body);
  return od || answer;
}

/**
 * The importer's `close` (OD-D285 question 4): the ledger holds the task's imported status row, and it
 * reads COMPLETE with the result the claim carries. Without the genesis lookup, it refuses.
 */
function importedClose(ctx: GuardContext, ev: GuardEvent): GuardRefusal | null {
  if (!ctx.genesis) return refuse('genesis-unknown', 'the imported facts are not known (no genesis lookup)');
  const row = ctx.genesis(ev.project, 'task.row', ev.subject);
  if (!row) return refuse('no-genesis', `the ledger holds no imported status row of ${ev.subject}`);
  if (row.work !== ctx.spec.work.complete) return refuse('genesis-not-complete', `${ev.subject}'s imported status row reads ${String(row.work)}, not ${ctx.spec.work.complete}`);
  const values = ev.payload.values !== null && typeof ev.payload.values === 'object' ? (ev.payload.values as Record<string, unknown>) : {};
  if (row.result !== values.result) return refuse('genesis-result', `${ev.subject}'s imported status row reads ${String(row.result)}, the claim ${String(values.result)}`);
  return null;
}

/** Whether `ev` may happen now: null, or why not. */
export function guard(ctx: GuardContext, ev: GuardEvent): GuardRefusal | null {
  const g = ctx.state.groups[groupOfEvent(ctx.spec, ev, ctx.state.groups.main)];
  const o = ownerGuards(ctx, g, ev);
  if (o || ev.source === 'signed') return o;
  const w = writerRules(ctx, g, ev);
  if (w) return w;
  const pl = ev.payload;
  switch (ev.type) {
    case 'batch.open':
    case 'batch.phase':
    case 'task.stop':
    case 'wait.set':
    case 'slot.assign':
    case 'slot.release':
      return taskGuards(ctx, g, ev);
    case 'id.lease':
    case 'id.return':
    case 'id.void':
    case 'decision.open':
    case 'decision.answer':
    case 'slots.set':
      return numberGuards(ctx, g, ev);
    case 'notice.ack':
      return noticeAck(ctx, g, ev);
    case 'finding.open':
    case 'finding.grade':
    case 'finding.assign':
    case 'finding.transfer':
    case 'finding.reopen':
    case 'finding.note':
      return findingGuards(ctx, g, ev);
    case 'cutover':
    case 'rollback': {
      const want: LedgerState = ev.type === 'cutover' ? '台账' : '已回退';
      const row = ctx.effectivity(ev.subject);
      if (row !== want) return refuse('effectivity', `${ev.type} needs ${ev.subject}'s row in the effectivity table to read ${want}, it reads ${row ?? 'nothing'}`);
      // The cutover pull request's merge commit is imported again before the cutover (koine/0.3/A05/T02
      // D2; ledger-review-notes.tsv row 6), so the numbers it registers in git reach the ledger.
      if (ev.type === 'cutover' && ctx.mirrored !== undefined) {
        const done = ctx.mirrored(ev.subject, String(pl.commit));
        if (done === undefined) return refuse('mirror-unknown', `whether ${ev.subject} was imported again at ${String(pl.commit).slice(0, 8)} is not known (no mirror runs)`);
        if (!done) return refuse('not-mirrored', `${ev.subject} is not yet imported again at the cutover commit ${String(pl.commit).slice(0, 8)}`);
      }
      return null;
    }
    case 'genesis':
      return ev.source === 'importer' ? null : refuse('importer-only', 'only the importer writes genesis');
    case 'claim.propose':
      if (pl.claim === 'start') return startGuard(ctx.plan, ev.subject);
      // A finding's disposition: the ledger holds the finding (koine/0.3/A05/T04 D3; its other guards are judged when the record merges).
      if (pl.claim === 'finding') return findingOf(ctx, g, ev.subject) ? null : refuse('no-such-finding', NOT_IN_LEDGER(ev.subject));
      return null;
    case 'claim.confirm':
      // Before a project's cutover the importer writes, as effective ones read from the pinned status
      // page, only the claims no evidence key carries: the verification result (`close`) and a
      // finding's disposition (ABSORBED, DEFERRED, refused at the start; `finding`). Starts, checks and
      // COMPLETE are replayed from the records (宣称与证据键, 切换之前的记录; ADR-0080 decision 4,
      // ADR-0076 decision 11). A `close` confirm also closes the task, so the importer writes it only
      // for tasks COMPLETE on the pinned status page; the guard reads that from the ledger: the task's
      // imported status row (genesis `task.row`) must read COMPLETE with the same verification result
      // (koine/0.3/A05/T02, OD-D285 question 4).
      if (ev.source === 'importer' && ev.mode === 'derived' && ev.payload.claim === 'finding') return null;
      if (ev.source === 'importer' && ev.mode === 'derived' && ev.payload.claim === 'close') return importedClose(ctx, ev);
      return ev.source === 'reconciler' ? null : refuse('reconciler-only', `only the reconciler writes ${ev.type}`);
    case 'claim.reject':
    case 'record.merged':
      return ev.source === 'reconciler' ? null : refuse('reconciler-only', `only the reconciler writes ${ev.type}`);
    case 'task.resume':
    case 'task.pause':
    case 'task.unpause':
    case 'wait.clear':
    case 'notice.send':
      return null;
    default:
      return refuse('unknown-kind', `${ev.type} has no guard`);
  }
}
