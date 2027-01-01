// The ledger agent (ADR-0076 decisions 5 and 6; koine's docs/governance/metadata.md, `## 台账`, 写入者
// and 编号与租约; koine/0.3/A05/T00 D3): the only writer of the ledger. Sessions reach it through the
// writing tool on the local socket (socket.ts checks that the peer is the owner's user, and reads the
// peer process's working directory: koine/0.3/A05/T03 D3, DD-278); it recognises the project from that
// directory, never from the request, fills in `project`, `mode`, `source`,
// `at`, `id` and `expect`, judges the event with the guards of atlas/shared (the one copy, which it
// only calls; inventory row 66), signs it and posts it, or queues it while homelab is unreachable. A
// session's draft has its cell texts checked beside the guards, on each way it takes (ledger/cells.ts;
// koine/0.3/A05/T06 D4, koine/0.4/A05/T01 D1).
//
// Requests (one JSON object each; the writing tool of koine/0.3/A03/T01 sends them; the working
// directory comes beside the request, from the socket, and a `cwd` in the request is not read):
//   { op: 'submit', actor, events: [draft, …] }   drafts: type, subject, payload, and optionally
//                                                 project (declared), source, expect, note,
//                                                 corrects, id
//   { op: 'preview', actor, events: [draft, …] }  the drafts completed and judged as `submit`
//                                                 would, each after the ones before it, neither
//                                                 signed nor sent (koine/0.3/A03/T01: the writing
//                                                 tool's preview; outside a worktree: not judged by
//                                                 the guards, the cell texts checked all the same)
//   { op: 'take', actor, prefix }                 the next number of the project's lease; with `events`, drafts
//                                                 that have none yet, one for each, or none where one of
//                                                 them would be refused (koine/0.4/A02/T03)
//   { op: 'flush', actor }                        post what waits, now
//   { op: 'status', actor }                       what waits, refusals not yet told, the koine
//                                                      main commit the agent read, the export's
//                                                      state and alarm (batch 3), the reconciler's
//                                                      (koine/0.3/A05/T01) and the import's and
//                                                      mirror's (koine/0.3/A05/T02)
// Every answer carries `rejected`: queued events of the project refused when they were posted later
// (inventory row 60), each told once, with when (`at`) and whose event it was (`source`; DD-435).
//
// The agent keeps one projection of the stored events, and the index of shared/ledger/facts.ts beside
// it, as the mirror grows (DD-217): the guards, the numbers and the preview read it, with the queued
// events applied to a copy; nothing replays the whole ledger per request.
//
// The source follows the channel (inventory row 90): on the socket a session gets `session`, or
// `transcribed` for a `decision.answer` and for a `notice.ack` the sender transcribes; never
// `importer`, `reconciler` or `exporter`, whose writers run inside the agent's process
// (`submitInternal`; koine/0.3/A05/T01, T02 and batch 3), out of the owner's reach. `signed`, what the verifier
// writes, is for it alone, and it has a socket of its own that only the agent's user can reach (`owner`; koine/0.4/A02/T00):
//   { op: 'question', decision }          a decision as it was asked last, the agent's own signature found on it; or by
//                                         which event it was answered
//   { op: 'write', command, key, until }  the event of a signed command (shared/ledger/owner.ts), from its text and its
//                                         passkey's name; nothing where it is there already
//   { op: 'void', number, digest, key, until }  the event that a stored advance or dispatch is void, its passkey revoked, where
//                                         nothing else became of it yet
//   { op: 'held' }                        the owner's commands that the ledger holds; `done` of one that stands says that the
//                                         ledger shows that what it asks for was done (guards.ts `carriedOut`)
//   { op: 'commands', from }              the same commands with what each was: its text, its passkey's name and the number of the
//                                         answer it gave (`TakenCommand`), for the verifier's `recover` (koine/0.4/A02/T01). They are
//                                         in the order they were stored, from the `from`th on, as many as one answer holds; `of` is the
//                                         SHA-256 of all of them, by which whoever asks sees that he has them all, and as they were
//                                         when he began. Nothing is written
//   { op: 'tasks', tasks, commit?, fresh? }  what the ledger and the plan of koine's main say of these tasks now (../plan.ts
//                                         `tasksNow`; koine/0.4/A02/T01), answered with `tasks`. Nothing is written. A task is
//                                         `complete` only by an event that the agent finds its own signature on (`by`, its seq),
//                                         and `open` else: a session is stopped for that word alone. Main is fetched and read
//                                         again first where `fresh` is set, and where what was read is older than `commit`; one
//                                         that is older still is `main-old`
// The second to the fourth are answered with `held`: those commands, or the one it was about, and what became of each, all by
// events that the agent has read back and found its own signature on. `busy` is no answer: ask again. What of a request may
// have been done by then (an event that was posted waits in the queue until it is read back) `held` says the next time.
// `server-…`: homelab refuses the event, which is no answer to the command either, for it may have kept it; the event is not
// kept here, so it holds up nothing else. Any other code is a guard's, and final. `until` is a moment of the machine's own clock
// (clock.ts): when it has passed, whoever asked no longer listens, and nothing is begun that nobody would hear of.

import { createPublicKey, randomUUID, type KeyObject } from 'node:crypto';
import { CommandError, readCommand, type Command } from '../../shared/command/command.ts';
import type { Question } from '../../shared/command/digest.ts';
import { commandNumber } from '../../shared/command/numbers.ts';
import { FactsIndexer, type FactsIndex, type IndexSource } from '../../shared/ledger/facts.ts';
import { ASKS, carriedOut, guard, mayTake, numberSubject, type GuardContext, type GuardEvent, type GuardRefusal, type LedgerState, type PlanView } from '../../shared/ledger/guards.ts';
import { jcs } from '../../shared/ledger/jcs.ts';
import { applyEvent, cloneProjection, emptyProjection, groupOf, groupOfEvent, lastSeq, ownerOf, type LedgerEvent, type OwnerCommand, type Projection } from '../../shared/ledger/projection.ts';
import { ownerEvent, questionOf, voidEvent, type OwnerEvent } from '../../shared/ledger/owner.ts';
import { isSharedPrefix, type LedgerSpec } from '../../shared/ledger/spec.ts';
import { validateEvent } from '../../shared/ledger/validate.ts';
import type { KeyDirectory } from '../export/keys.ts';
import { eventHash, sha256 } from '../hash.ts';
import { cellReason, checkCells, type CellRewrite } from '../cells.ts';
import { isInner } from '../inner.ts';
import type { TaskNow } from '../plan.ts';
import { machineMs, TASKS } from './clock.ts';
import { modeFor } from './effectivity.ts';
import { Unreachable, type LedgerServer } from './server.ts';
import { signEvent, verifyEvent } from './sign.ts';
import type { AgentStore, InternalWriter, ProjectState, QueueEntry, Rejection } from './store.ts';
import { recognise } from './worktree.ts';

export interface AgentDeps {
  spec: LedgerSpec;
  store: AgentStore;
  server: LedgerServer;
  key: KeyObject;
  /** The real path of the worktrees' root (`…/projects/calculator/worktrees`). */
  worktrees: string;
  /**
   * The plan view (guards.ts): fixed, or on the projection a guard judges and its events
   * (koine/0.3/A03/T01: ledger/plan.ts's viewOn over koine main's plan).
   */
  plan: PlanView | ((state: Projection, events: IndexSource) => PlanView);
  effectivity(project: string): LedgerState | undefined;
  /** The time, `YYYY-MM-DDTHH:MM:SSZ` (injected, 护栏 8). */
  now(): string;
  newId?(): string;
  log?(message: string): void;
  /** The export's state, for `status` (ledger/export/exporter.ts). */
  exportStatus?(): unknown;
  /** The koine main commit whose spec, effectivity table and keys the agent uses, for `status`. */
  koineMain?(): string;
  /** The key directory of koine's main (batch 3); the agent signs only with the key it names for the next seq (batch 4, R3-L4). */
  keys?(): KeyDirectory | Error;
  /** The reconciler's state, for `status` (koine/0.3/A05/T01, ledger/reconcile/). */
  reconcileStatus?(): unknown;
  /** Whether the continuous mirror imported the project again at the commit (koine/0.3/A05/T02, ledger/import/mirror.ts); undefined without a mirror. */
  mirrored?(project: string, commit: string): boolean | undefined;
  /** The import's and the mirror's state, for `status` (koine/0.3/A05/T02). */
  importStatus?(): unknown;
  /** The backfill's and the waker's state, for `status` (koine/0.4/A00/T00, ledger/inbound/). */
  inboundStatus?(): unknown;
  /**
   * The files of the koine main commit the agent read (koine-main.ts), for the check of the cell texts
   * (ledger/cells.ts; koine/0.3/A05/T06 D4): the files a line citation or a link names; `koineMain` names that commit in
   * a link's refusal. Undefined (a test's agent that reads no koine checkout): neither is checked.
   */
  files?(): ReadonlySet<string>;
  /**
   * Fetches koine's main and reads it again; answers why it could not (koine-main.ts `followMain`; DD-546). Asked once for
   * a request one of whose cell texts is refused for what main holds. Undefined (the local preview): judged on what is read.
   */
  reread?(): Promise<string | undefined>;
  /** How long that is waited for, in ms (default REREAD_MS). */
  rereadMs?: number;
  /** For tests: how much of the commands one answer holds. */
  pageChars?: number;
  /** What the plan of the main that was read and the projection say of tasks now (../plan.ts); and whether that main has a commit. Undefined (a test's agent without a plan): the verifier is told so. */
  tasksNow?(state: Projection, events: IndexSource, tasks: readonly string[]): Record<string, TaskNow>;
  mainHas?(commit: string): Promise<boolean>;
  /** For tests: the machine's clock (default `machineMs`). */
  machine?(): number;
}

/** Well under the time the writing tool gives an answer (write/client.ts), with the turns before it still to come. */
const REREAD_MS = 20_000;
/** The same for the verifier, which waits 20 seconds for an answer and asks again. */
const REREAD_OWNER_MS = 10_000;
/** How much of the commands one answer to the verifier holds: well under what that reads of one (verifier/ledger.ts `MAX_ANSWER`). */
const PAGE_CHARS = 2 << 20;

export interface Actor { session: string; label: string; role?: string }
/** The projection the agent keeps of its stored events, and their index, as an internal writer's compute reads them (DD-217). */
export interface Kept { spec: LedgerSpec; state: Projection; index(): FactsIndex }
export interface Draft { type: string; subject: string; payload: Record<string, unknown>; project?: string; source?: string; expect?: number; note?: string; corrects?: number; id?: string }
/**
 * `code` and `reason` of a `queued` event: `may-be-stored`, when it was posted and no answer, or not the whole of one, came
 * (koine/0.3/A05/T10 D2); one that waits without having been sent has neither. `rewrites`: of a preview, the cells the
 * table writes otherwise than the draft's text (its pipes escaped; ledger/cells.ts).
 */
export interface Outcome { index: number; id?: string; status: 'stored' | 'queued' | 'refused' | 'skipped' | 'preview' | 'outside'; seq?: number; code?: string; reason?: string; event?: Record<string, unknown>; rewrites?: CellRewrite[] }
export interface Answer { ok: boolean; code?: string; reason?: string; project?: string; outcomes?: Outcome[]; number?: string; numbers?: string[]; mode?: string; waiting?: number; rejected: Rejection[]; koine?: string; export?: unknown; reconcile?: unknown; import?: unknown; inbound?: unknown; altered?: string[] }

/** The project of a decision and how it stands: as it was asked last, or the id of the event that answered it (of a signed answer, its command's number). */
export type OwnerQuestion = { project: string } & (Question | { answeredBy: string });
/** A command that the ledger holds: `stands`, or what became of it; `done`: what it asks for is, by the ledger. */
export interface HeldCommand { number: string; digest: string; project: string; state: OwnerCommand['state']; done?: true }
/** The same with the command itself (its one text, `commandText`), the name of the passkey that signed it and, of an answer, its number. */
export interface TakenCommand extends HeldCommand { key: string; command: string; answer?: string }
export type { TaskNow };
/** The answer to the verifier. `busy`: neither yes nor no, ask again; `altered`: the server gave back an event that is not as it was signed. */
export type OwnerAnswer =
  | { ok: true; question?: OwnerQuestion | null; held?: HeldCommand[]; commands?: { page: TakenCommand[]; of: string }; tasks?: Record<string, TaskNow> }
  | { ok: false; code: string; reason: string };

type Signed = Record<string, unknown> & { id: string; type: string; project: string; subject: string; mode: string; source: string; payload: Record<string, unknown> };
type Entry = QueueEntry & { order: number };

const SESSION_SOURCES = new Set(['session', 'transcribed']);
const VERIFIER_ACTOR: Actor = { session: 'project', label: 'verifier' };
/** What the agent leases itself, for the questions of a task's session (`lease`; koine/0.4/A02/T03, design row 12). */
const OWN_ACTOR: Actor = { session: 'project', label: 'ledger-agent' };
/** Above every number that there is: under these the questions are judged that have none yet (`takeFor`). */
const UNNUMBERED = 1e9;
/**
 * The guards' refusals that rest on the plan or the records of koine's main (guards.ts: every answer of `PlanView` that a
 * session's event is judged on). The others rest on the ledger, the effectivity table, the mirror or the event itself.
 */
const ON_MAIN = new Set(['plan-unknown', 'record-unmerged', 'batch-not-next', 'not-in-slot', 'dependencies-incomplete', 'task-undefined', 'void-too-early']);
const isObj = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v);
const fail = (code: string, reason: string): Answer => ({ ok: false, code, reason, rejected: [] });
const refused = (x: Signed | GuardRefusal): x is GuardRefusal => !('payload' in x);
const SIG_PLACEHOLDER = `${'A'.repeat(86)}==`;

/** Whether homelab said that it stored this event of the queue, which is then no longer waiting to be sent. */
const atHomelab = (e: QueueEntry): boolean => e.signed && e.seq !== undefined;

/** Whether a stored event is this signed one: the same JCS text once the server's keys are taken away. */
function sameSigned(stored: LedgerEvent, ev: Record<string, unknown>): boolean {
  const { seq: _s, prev: _p, hash: _h, ...body } = stored;
  return jcs(body) === jcs(ev);
}

/** What of an event is the fact: the rest (`at`, `expect`, `actor`, the signature) differs when it is sent again. The writing tool compares the same (write/main.ts). */
export const FACT = ['type', 'project', 'subject', 'mode', 'payload', 'note', 'corrects'] as const;

/** Whether a stored event comes from this unsigned draft: the same type, subject and payload. */
function sameDraft(stored: LedgerEvent, draft: Record<string, unknown>): boolean {
  return stored.type === draft.type && stored.subject === draft.subject && jcs(stored.payload) === jcs(draft.payload);
}

export class Agent {
  private readonly d: AgentDeps;
  private tail: Promise<unknown> = Promise.resolve();
  /** Of the request whose turn it is: why main was not read again before it, for the reason of a text refused on it (`readAgain`). */
  private stale?: string;
  /** What holds the turn or waits for it (`turn`). */
  private turns = 0;
  /** The stored events' projection and index, as far as `seq` (DD-217); rebuilt when the mirror is not the one it followed or the spec changed. */
  private live?: { seq: number; last: LedgerEvent | undefined; p: Projection; ix: FactsIndexer };
  /** The stored events on which the agent has found its own signature (`vouched`). */
  private readonly sound = new WeakSet<LedgerEvent>();
  /** What homelab gave or said that cannot be so, each told once in the log (`alarm`). */
  private readonly altered = new Set<string>();
  /** The event homelab gave that is not where it was signed for (`append`): no more is read, and so nothing written, until a person has looked and started the agent again. */
  private broken?: string;

  constructor(deps: AgentDeps) {
    this.d = deps;
  }

  /** `f` once all that came before it is done; what it throws holds nothing after it. */
  private turn<T>(f: () => T | Promise<T>): Promise<T> {
    this.turns++;
    const run = this.tail.then(f).finally(() => this.turns--);
    this.tail = run.catch(() => undefined);
    return run;
  }

  /**
   * One request at a time, in arrival order. `cwd` is the working directory of the process that sent it,
   * as the socket read it (socket.ts; the local preview passes the writing tool's own): the project is
   * recognised from it (worktree.ts), not from the request.
   *
   * A `status` alone does not wait for a turn that is taken (koine/0.4/A00/T00 D6): it reads what is in memory, and
   * one that waited for the few hundred events of an import took over ten seconds (koine#991). What waits in the queue
   * is then left to the turns, and the answer says how much it is. So are the refusals to tell: they are told once, and
   * the request whose turn it is may be the one they are for. With no turn taken it takes one, which posts what waits first.
   *
   * A cell text that main as read refuses (a link or a line citation: a record merged a moment ago) has main fetched and
   * read again first, once for the request and outside its turn, so that no other waits for the fetch (DD-546).
   */
  async handle(request: unknown, cwd: string): Promise<Answer> {
    if (this.turns > 0 && isObj(request) && request.op === 'status') return this.dispatch(request, cwd, true);
    if (!this.d.reread || !this.refusedOnMain(request, cwd)) return this.turn(() => this.dispatch(request, cwd));
    return this.readAgain(this.d.reread).then(stale => this.turn(async () => {
      this.stale = stale;
      try {
        return await this.dispatch(request, cwd);
      } finally {
        this.stale = undefined;
      }
    }));
  }

  /**
   * Whether main as read refuses a cell text of the request's drafts, or of those that wait unsigned for its worktree. A
   * draft over an event's size is not read, nor are more drafts than a request takes in a worktree: the turn or the signing
   * refuses them by that, and a text of 500 KB takes seconds here.
   */
  private refusedOnMain(request: unknown, cwd: string): boolean {
    if (!isObj(request)) return false;
    const where = recognise(cwd, this.d.worktrees, this.d.spec.projects);
    const waiting = where.kind === 'project' ? (this.d.store.project(where.project).queue as Entry[]).flatMap(e => (e.signed ? [] : [e.draft])) : [];
    const { batchEvents, eventBytes } = this.d.spec.limits;
    const events = (request.op === 'preview' || request.op === 'submit') && Array.isArray(request.events) ? request.events as unknown[] : [];
    const sent = where.kind === 'project' && events.length > batchEvents ? [] : events;
    return [...sent, ...waiting].some(d => isObj(d) && typeof d.type === 'string' && isObj(d.payload) && JSON.stringify(d.payload).length <= eventBytes
      && this.cells({ type: d.type, payload: d.payload }).problems.some(p => p.code !== 'cell-newline'));
  }

  /** Main fetched and read again (`reread`); why not, when it failed or took longer than it is waited for. */
  private async readAgain(reread: () => Promise<string | undefined>, ms = this.d.rereadMs ?? REREAD_MS): Promise<string | undefined> {
    let timer: NodeJS.Timeout | undefined;
    const late = new Promise<string>(resolve => { timer = setTimeout(() => resolve(`it took more than ${ms / 1000} s`), ms); });
    try {
      return (await Promise.race([reread(), late]))?.replace(/\s+/g, ' ').trim();
    } finally {
      clearTimeout(timer);
    }
  }

  /** `beside`: a `status` answered beside the turn under way: nothing is awaited, posted, signed or told. */
  private async dispatch(req: unknown, cwd: string, beside = false): Promise<Answer> {
    if (!isObj(req)) return fail('bad-request', 'a request is a JSON object');
    const actor = req.actor;
    if (!isObj(actor) || typeof actor.session !== 'string' || typeof actor.label !== 'string') return fail('bad-request', 'the request has no actor');
    const where = recognise(cwd, this.d.worktrees, this.d.spec.projects);
    if (where.kind === 'refused') return fail(where.code, where.reason);
    const a = actor as unknown as Actor;
    if (where.kind === 'outside') {
      if (req.op === 'preview') return this.previewOutside(req.events);
      if (req.op !== 'submit') return fail('not-in-worktree', 'the writer is in no worktree');
      return this.queueOutside(a, req.events);
    }
    const project = where.project;
    if (!beside) {
      await this.flushSigned();
      await this.signDeclared(project);
    }
    let answer: Answer;
    switch (req.op) {
      case 'submit':
        answer = await this.submit(project, a, req.events);
        break;
      case 'preview':
        answer = this.preview(project, a, req.events);
        break;
      case 'take':
        if (req.events !== undefined) answer = await this.takeFor(project, a, req.prefix, req.events);
        // How many questions a task asks is limited, and numbers without any would not be.
        else if (a.session !== 'project' && !mayTake(this.d.spec, project, a, req.prefix)) answer = fail('ask-without-questions', 'a task\'s session gets numbers only for its questions: bring them, as `ask` does');
        else answer = await this.take(project, a, req.prefix);
        break;
      case 'flush':
        answer = { ok: true, project, rejected: [] };
        break;
      case 'status':
        answer = {
          ok: true, project, rejected: [], ...(this.d.koineMain ? { koine: this.d.koineMain() } : {}), ...(this.d.exportStatus ? { export: this.d.exportStatus() } : {}),
          ...(this.d.reconcileStatus ? { reconcile: this.d.reconcileStatus() } : {}),
          ...(this.d.importStatus ? { import: this.d.importStatus() } : {}),
          ...(this.d.inboundStatus ? { inbound: this.d.inboundStatus() } : {}),
          ...(this.altered.size > 0 ? { altered: [...this.altered] } : {}),
        };
        break;
      default:
        return fail('bad-request', `no operation ${String(req.op)}`);
    }
    answer.waiting = this.d.store.project(project).queue.filter(e => !atHomelab(e)).length;
    if (!beside) answer.rejected = this.tell(project);
    return answer;
  }

  // --- state ---------------------------------------------------------------------------------

  private signedEntries(): (Entry & { signed: true; project: string })[] {
    return this.d.store.projects()
      .flatMap(p => (this.d.store.project(p).queue as Entry[]).filter((e): e is Entry & { signed: true } => e.signed).map(e => ({ ...e, project: p })))
      .sort((x, y) => x.order - y.order);
  }

  private nextOrder(): number {
    const all = this.d.store.projects().flatMap(p => (this.d.store.project(p).queue as Entry[]).map(e => e.order));
    return all.length ? Math.max(...all) + 1 : 1;
  }

  /** The signed queued events, each at the seq it will take after the stored ones (the agent is the only writer), but one that homelab says it stored at another (`behind`). */
  private queuedEvents(): LedgerEvent[] {
    const next = this.d.store.head().seq + 1;
    return this.signedEntries().flatMap((e, i) => (e.seq !== undefined && e.seq !== next + i ? [] : [{ ...e.event, seq: next + i } as LedgerEvent]));
  }

  /** The stored events' projection and index, brought up to the mirror's head event by event (DD-217). */
  private stored(): { p: Projection; ix: FactsIndexer; seq: number; last: LedgerEvent | undefined } {
    const mirror = this.d.store.mirror();
    let l = this.live;
    if (!l || l.seq > mirror.length || (l.seq > 0 && mirror[l.seq - 1] !== l.last)) {
      l = this.live = { seq: 0, last: undefined, p: emptyProjection(), ix: new FactsIndexer(this.d.spec) };
    }
    for (; l.seq < mirror.length; l.seq++) {
      l.last = mirror[l.seq];
      applyEvent(this.d.spec, l.p, l.last);
      l.ix.add(l.last);
    }
    return l;
  }

  /**
   * The working state: the stored events' projection and index, with the signed queued events and
   * then `after` applied to copies (the stored ones are shared, never changed here).
   */
  private workingState(after: readonly LedgerEvent[] = []): { p: Projection; ix: FactsIndexer } {
    const base = this.stored();
    const more = [...this.queuedEvents(), ...after];
    if (more.length === 0) return base;
    const p = cloneProjection(base.p);
    const ix = base.ix.clone();
    for (const ev of more) {
      applyEvent(this.d.spec, p, ev);
      ix.add(ev);
    }
    return { p, ix };
  }

  private working(): Projection {
    return this.workingState().p;
  }

  /**
   * Subjects of what waits to be sent, without the entry being judged (`self`) and, when that one is
   * signed, without the signed entries written after it: those are judged in their turn (review M1).
   */
  private queuedSubjects(self?: Entry): string[] {
    return this.d.store.projects().flatMap(p => (this.d.store.project(p).queue as Entry[])
      .filter(e => !atHomelab(e) && (!self || (e.order !== self.order && !(self.signed && e.signed && e.order > self.order))))
      .map(e => String(e.signed ? e.event.subject : e.draft.subject)));
  }

  /** Numbers taken from the leases and handed to sessions, not yet named by an event (review L2). */
  private takenSubjects(): string[] {
    return this.d.store.projects().flatMap(p => Object.entries(this.d.store.project(p).taken).flatMap(([prefix, ns]) => ns.map(n => numberSubject(prefix, n))));
  }

  /** The guards' context on `state` and the index of the same events (the imported facts are read from it). */
  private context(state: Projection, ix: FactsIndexer, writer: string | undefined, self?: Entry): GuardContext {
    return {
      spec: this.d.spec, state, plan: typeof this.d.plan === 'function' ? this.d.plan(state, () => ix.index()) : this.d.plan, effectivity: p => this.d.effectivity(p), writer,
      queuedSubjects: this.queuedSubjects(self), taken: this.takenSubjects(),
      registrations: () => ix.registrations(), isInner,
      genesis: (p, f, k) => ix.genesis().get(p)?.get(`${f}\u0000${k}`)?.value,
      mirrored: (p, c) => this.d.mirrored?.(p, c), vouched: seq => this.vouched(seq), claimed: (task, claim) => ix.index().claims.get(task)?.has(claim) ?? false, sha256,
    };
  }

  /**
   * The event at a seq, where the agent finds its own signature on it (guards.ts, `vouched`): one that waits in its queue, or one
   * the server gave back as it was. The signature is not of the seq; what is there a second time is out of its place (`append`).
   */
  private vouched(seq: number): LedgerEvent | undefined {
    const mirror = this.d.store.mirror(), ev = mirror[seq - 1];
    if (!ev) return this.queuedEvents().find(e => e.seq === seq);
    if (this.sound.has(ev)) return ev;
    const dir = this.d.keys?.();
    if (dir instanceof Error) return undefined;
    const key = dir && dir.ranges.length > 0 ? dir.keyFor(seq)?.public : createPublicKey(this.d.key);
    let mine = false;
    try {
      mine = key !== undefined && verifyEvent(key, ev);
    } catch {
      // a signature of no such form
    }
    if (mine) this.sound.add(ev);
    else this.alarm(`seq ${seq}, ${ev.type} ${ev.subject}`, 'does not bear the agent\'s signature as the server gave it: nothing of the owner\'s rests on it');
    return mine ? ev : undefined;
  }

  /** Something homelab gave or said that cannot be so: in the log once, as a JSON string, and in every `status`. */
  private alarm(what: string, why: string): void {
    if (!this.altered.has(what)) this.d.log?.(`ledger agent: ALARM: ${JSON.stringify(what)} ${why}`);
    this.altered.add(what);
  }

  /**
   * The guards' answer. A session's event refused on main's plan or records (ON_MAIN) names the commit of main the agent
   * read: with a merge after it, the agent has yet to read that one, and the same event may pass then (DD-546). An
   * internal writer's reason stays as it is: it is the text of an alarm, which is raised again when it changes.
   */
  private judge(at: { p: Projection; ix: FactsIndexer }, writer: string | undefined, ev: GuardEvent, self?: Entry): GuardRefusal | null {
    const why = guard(this.context(at.p, at.ix, writer, self), ev);
    const main = this.d.koineMain?.();
    if (!why || writer === undefined || main === undefined || !ON_MAIN.has(why.code)) return why;
    return { ...why, reason: `${why.reason} (judged on koine main ${main.slice(0, 8)})` };
  }

  private edit(project: string, f: (s: ProjectState) => void): void {
    const s = this.d.store.project(project);
    f(s);
    this.d.store.saveProject(project, s);
  }

  private tell(project: string): Rejection[] {
    const s = this.d.store.project(project);
    if (s.rejections.length === 0) return [];
    this.edit(project, x => (x.rejections = []));
    return s.rejections;
  }

  private reject(project: string, ev: Record<string, unknown>, code: string, reason: string, writer?: InternalWriter): void {
    // What a session wrote goes to the log as JSON strings, so it cannot forge a line (verification L-d).
    this.d.log?.(`ledger agent: refused ${JSON.stringify(String(ev.id))} (${JSON.stringify(String(ev.type))} ${JSON.stringify(String(ev.subject))}): ${JSON.stringify(code)}`);
    if (ev.source === 'signed') return; // no session's: the verifier asks again, and it is judged anew then
    const r: Rejection = { id: String(ev.id), type: String(ev.type), subject: String(ev.subject), code, reason, at: this.d.now(), source: writer ?? 'session' };
    this.edit(project, s => s.rejections.push(r));
    if (writer === undefined) return;
    // An internal writer's queued event (DD-404): the alarm, and the writer told at its next write, so that it computes
    // the commit again instead of having gone on without the event.
    this.d.log?.(`ledger agent: the ${writer}'s queued event ${JSON.stringify(r.id)} was refused when posted; the ${writer} is told at its next write`);
    this.edit(project, s => (s.internal = [...(s.internal ?? []), { ...r, writer }]));
  }

  /** The refusals of `writer`'s queued events not yet told to it (DD-404), taken from the store: told once. */
  private tellWriter(writer: InternalWriter): Rejection[] {
    const out: Rejection[] = [];
    for (const p of this.d.store.projects()) {
      const mine = (this.d.store.project(p).internal ?? []).filter(r => r.writer === writer);
      if (mine.length === 0) continue;
      out.push(...mine.map(({ writer: _w, ...r }) => r));
      this.edit(p, s => {
        const left = (s.internal ?? []).filter(r => r.writer !== writer);
        if (left.length > 0) s.internal = left;
        else delete s.internal;
      });
    }
    return out;
  }

  /**
   * Whether the mirror is known to lack an event before one that homelab says it stored (DD-431), or to be followed by one out
   * of its place: nothing is prepared or judged again on it. An event read back would have left the queue.
   */
  private behind(): boolean {
    return this.broken !== undefined || this.queuedEvents().length < this.signedEntries().length;
  }

  /** `behind`, as an answer says it, with what to do again then. */
  private lacking(what: string): string {
    const head = this.d.store.head().seq;
    if (this.broken !== undefined) return `the agent's mirror ends at seq ${head} and homelab gave after it ${this.broken}, which is not where it was signed for: ${what} once the ledger is repaired (atlas/deploy/README.md)`;
    return `the agent's mirror ends at seq ${head} and homelab holds seq ${Math.max(...this.signedEntries().map(e => e.seq ?? 0))}, not read back (homelab did not answer): ${what} when homelab answers`;
  }

  /**
   * Read the events the mirror lacks; false when homelab is unreachable, or gave one that is not in its place. What the
   * mirror holds by then leaves the queue, also when a later page failed (`settle`).
   */
  private async sync(): Promise<boolean> {
    try {
      while (this.broken === undefined) {
        const r = await this.d.server.after(this.d.store.head().seq);
        if (r.events.length === 0) return true;
        this.append(r.events);
      }
      return false;
    } catch (e) {
      if (e instanceof Unreachable) return false;
      throw e;
    } finally {
      this.settle();
    }
  }

  /**
   * Add what homelab gave to the mirror, up to the first event that is not where it was signed for: its `expect` is the last
   * event of its subject in its group as the agent knew it, and homelab takes no other. One that is not hid events, or gave
   * them in another order: a question corrected, say, before the answer to its first form (koine/0.4/A02/T00). The mirror
   * then ends there, as it does where the chain breaks (`Store.append`, which throws), and so does what is exported.
   */
  private append(events: readonly LedgerEvent[]): void {
    const { spec, store } = this.d, l = this.stored();
    this.live = undefined; // it is ahead of the mirror until that has the events
    let n = 0;
    for (; n < events.length && events[n].expect === lastSeq(spec, l.p, events[n]); n++) {
      applyEvent(spec, l.p, events[n]);
      l.ix.add(events[n]);
    }
    store.append(events.slice(0, n));
    this.live = { ...l, seq: l.seq + n, last: events[n - 1] ?? l.last };
    const ev = events[n];
    if (!ev) return;
    this.broken = `seq ${ev.seq}, ${ev.type} ${ev.subject}`;
    this.alarm(this.broken, `is not where it was signed for: its expect is ${JSON.stringify(ev.expect)}, and the event before it is seq ${lastSeq(spec, l.p, ev)}. The mirror ends before it, and with it the export; nothing more is written`);
  }

  /**
   * The signed queued events the mirror holds leave the queue as stored (DD-462): the server kept them and the answer was
   * lost, so they are in the stored projection, and counted again as waiting they would give the drafts after them an
   * `expect` one too high. Only the same event: another one under its id waits on, for the server's 409.
   */
  private settle(): void {
    const waiting = this.signedEntries();
    if (waiting.length === 0) return;
    const ids = new Set(waiting.map(e => String(e.event.id)));
    const held = new Map(this.d.store.mirror().filter(ev => ids.has(String(ev.id))).map(ev => [String(ev.id), ev]));
    for (const e of waiting) {
      const ev = held.get(String(e.event.id));
      if (ev && sameSigned(ev, e.event)) this.drop(e.project, e.order);
    }
  }

  // --- posting -------------------------------------------------------------------------------

  /**
   * Post one signed event. `stored`: the mirror has it (`read`), or homelab said so and could not be read since; then, and
   * when it is `unreachable`, it waits in the queue (the caller's) until the mirror has it. That it is stored, and yet not
   * given back or by another hash, is no answer: homelab may have lost it, or lies.
   */
  private async post(ev: Signed): Promise<{ status: 'stored'; seq: number; read: boolean } | { status: 'refused'; code: string; reason: string } | { status: 'unreachable'; sent: boolean; reason: string }> {
    let ans;
    try {
      ans = await this.d.server.post([ev]);
    } catch (e) {
      if (e instanceof Unreachable) return { status: 'unreachable', sent: e.sent, reason: e.message };
      throw e;
    }
    const r = ans.results[0];
    if (!r || (r.status !== 201 && r.status !== 200)) {
      // A stale `expect` (409): the mirror reads what the server holds now, so the writer's next
      // preview is judged on it (koine/0.3/A03/T01 inventory no 2: re-read, judge again, then send).
      if ((r?.status ?? ans.status) === 409) await this.sync();
      return { status: 'refused', code: `server-${r?.status ?? ans.status}`, reason: r?.error ?? ans.error ?? 'refused' };
    }
    let read = false;
    try {
      read = await this.sync();
    } catch (e) {
      // Such as a gateway's page for an answer. The event is stored all the same, by homelab's word, and waits to be read back.
      this.d.log?.(`ledger agent: ${JSON.stringify(ev.id)} could not be read back: ${(e as Error).name}`);
    }
    const mine = this.d.store.mirror().findLast(e => e.id === ev.id), head = this.d.store.head();
    const seq = r.seq!, there = mine && sameSigned(mine, ev) ? mine : undefined;
    const forged = there ? there.hash !== r.hash : seq === head.seq + 1 && eventHash({ ...ev, seq, prev: head.hash }) !== r.hash;
    if (forged) this.alarm(ev.id, 'has another hash as homelab says that it stored it');
    if (there) return { status: 'stored', seq: there.seq, read: true };
    if (!read && !forged && seq > head.seq) return { status: 'stored', seq, read: false };
    this.alarm(ev.id, 'is not given back by homelab, which says that it stored it');
    return { status: 'unreachable', sent: true, reason: 'homelab says that it stored the event and does not give it back' };
  }

  /** Post an event of the queue. Read back (`settle`) or refused, it has left it then; else it waits on there. */
  private async postQueued(project: string, order: number, ev: Signed) {
    const r = await this.post(ev);
    if (r.status === 'refused') this.drop(project, order);
    if (r.status === 'stored' && !r.read) this.edit(project, s => void (s.queue = (s.queue as Entry[]).map(x => (x.order === order ? { ...x, seq: r.seq } : x))));
    return r;
  }

  private enqueue(project: string, entry: QueueEntry): number {
    const order = this.nextOrder();
    this.edit(project, s => s.queue.push({ ...entry, order } as Entry));
    return order;
  }

  /**
   * Post what waits signed, in the order it was written (inventory rows 59 and 60): first read what
   * the server holds, then judge each event again on that state; one the guards now refuse, or the
   * server refuses (a stale `expect`), is dropped and its project's session told — never rewritten.
   * An internal writer's (`writer`, DD-404) is told to that writer too, which computes its commit again.
   * At the first that is not read back the posting stops, and it and the rest wait: the next is judged on what the server holds.
   */
  private async flushSigned(): Promise<void> {
    if (this.signedEntries().length === 0 || !(await this.sync())) return;
    // Those the reading back found stored have left the queue (`settle`).
    for (const e of this.signedEntries()) {
      const ev = e.event as Signed;
      const writer = e.writer;
      // Read back stored since (after a post of this loop): it leaves the queue as stored, not judged
      // again on a state that holds it (verification L-b). Only the same event, though: another event
      // under a reused id is posted, and the server's 409 is told (verification r2, L1).
      const same = this.storedById().get(ev.id);
      if (same && sameSigned(same, ev)) {
        this.drop(e.project, e.order);
        continue;
      }
      const session = SESSION_SOURCES.has(ev.source) ? ev.project : undefined;
      const why = this.judge(this.stored(), session, ev as unknown as GuardEvent, e);
      if (why) {
        this.drop(e.project, e.order);
        this.reject(e.project, ev, why.code, why.reason, writer);
        continue;
      }
      const r = await this.postQueued(e.project, e.order, ev);
      if (r.status === 'refused') this.reject(e.project, ev, r.code, r.reason, writer);
      else if (r.status === 'unreachable' || !r.read) return;
    }
  }

  /** The mirror's events by id. */
  private storedById(): Map<string, LedgerEvent> {
    return new Map(this.d.store.mirror().map(ev => [String(ev.id), ev]));
  }

  private drop(project: string, order: number): void {
    this.edit(project, s => (s.queue = (s.queue as Entry[]).filter(x => x.order !== order)));
  }

  // --- completing, judging and signing -----------------------------------------------------

  private source(project: string, d: Draft): string | GuardRefusal {
    if (d.source !== undefined && !SESSION_SOURCES.has(d.source)) return { code: 'source-not-allowed', reason: `a session cannot write as ${d.source}` };
    if (d.type === 'decision.answer') return 'transcribed';
    if (d.type === 'notice.ack') return isObj(d.payload) && d.payload.from === project ? 'session' : 'transcribed';
    if (d.source === 'transcribed') return { code: 'source-not-allowed', reason: `${d.type} is not transcribed` };
    return 'session';
  }

  /**
   * The draft completed, checked for form, judged and signed; or why not. `o.source` and `o.mode`: the
   * agent's own sources'; `o.self`: the queue entry it comes from; `o.after`: events judged as if
   * stored after the working ones (a preview's earlier drafts); `o.sign: false`: not signed (preview).
   * A session's draft (`writer`) has its cell texts checked once the guards pass, before it is signed (DD-414):
   * here for the preview, a submit and a draft that waited unsigned, each of which tells it as a guard's refusal.
   */
  private prepare(project: string, actor: Actor, d: Draft, at: string, writer: string | undefined, o: { source?: string; self?: Entry; mode?: string; after?: readonly LedgerEvent[]; sign?: boolean } = {}): Signed | GuardRefusal {
    const { source: forcedSource, self, mode: forcedMode } = o;
    if (!isObj(d) || typeof d.type !== 'string' || typeof d.subject !== 'string' || !isObj(d.payload)) return { code: 'bad-draft', reason: 'a draft has type, subject and payload' };
    if (d.project !== undefined && d.project !== project) return { code: 'other-project', reason: `the draft is declared for ${String(d.project)}, the worktree is ${project}'s` };
    const source = forcedSource ?? this.source(project, d);
    if (typeof source !== 'string') return source;
    if (source === 'signed' && actor !== VERIFIER_ACTOR) return { code: 'source-not-allowed', reason: 'the owner\'s signed events come from the verifier alone' };
    // The reconciler gives the mode of the commit it reconciles (shadow or ledger), and the import's
    // replay `derived`; the importer's own events are `derived` (koine/0.3/A05/T02, from the table on
    // the commit's first parent); everyone else's follows the table on main.
    const allowed = source === 'reconciler' ? ['shadow', 'ledger', 'derived'] : source === 'importer' ? ['derived'] : [];
    if (forcedMode !== undefined && !allowed.includes(forcedMode)) return { code: 'bad-draft', reason: `${source} cannot give the mode ${forcedMode}` };
    const mode = forcedMode ?? modeFor(this.d.effectivity(project), source);
    if (!mode) return { code: 'not-effective', reason: `${project} is not in the effectivity table as a project that takes ${source} events` };
    const { p: state, ix } = this.workingState(o.after);
    const draft: Record<string, unknown> = {
      id: d.id ?? (this.d.newId ?? randomUUID)(), type: d.type, project, subject: d.subject, expect: 0, mode, source,
      actor: { session: actor.session, label: actor.label, ...(actor.role === undefined ? {} : { role: actor.role }) }, at, payload: d.payload,
      ...(d.note === undefined ? {} : { note: d.note }), ...(d.corrects === undefined ? {} : { corrects: d.corrects }),
    };
    draft.expect = d.expect ?? lastSeq(this.d.spec, state, draft as unknown as GuardEvent);
    // The form first (with a placeholder signature), so the guards read a payload of the right form (review L3).
    const form = validateEvent(this.d.spec, { ...draft, sig: SIG_PLACEHOLDER });
    if (form) return { code: `form-${form.status}`, reason: form.error };
    const why = this.judge({ p: state, ix }, writer, draft as unknown as GuardEvent, self);
    if (why) return writer === undefined ? why : this.held(project, d, why);
    const cell = writer === undefined ? undefined : this.cellRefusal(draft as unknown as Signed);
    if (cell) return cell;
    if (o.sign === false) return draft as unknown as Signed;
    const keyed = this.keyInUse();
    if (keyed) return keyed;
    return { ...draft, sig: signEvent(this.d.key, draft) } as unknown as Signed;
  }

  /**
   * A guard's refusal of a session's draft, told by what the ledger holds (koine/0.4/A05/T01 D1, DD-476). Held under the
   * draft's own id, the same fact: it was sent before and its answer lost, so it is written, no second one (`id-stored`).
   * Else a second registration of a decision is told with the seq of the one in force and whether the two say the same.
   * Only once a guard refuses: a draft that passes is judged by its id at the server, as before.
   */
  private held(project: string, d: Draft, why: GuardRefusal): GuardRefusal {
    const draft = d as unknown as Record<string, unknown>;
    const mirror = this.d.store.mirror();
    const sent = d.id === undefined ? undefined : mirror.find(e => e.id === d.id);
    if (sent && sent.source !== 'signed' && sameDraft(sent, draft) && this.differing(project, sent, draft).length === 0) {
      return { code: 'id-stored', reason: `the ledger holds this draft already, under its id ${String(d.id)}, seq ${sent.seq}: it is written, do not send it again` };
    }
    if (why.code !== 'decision-exists') return why;
    // A trial's registration (shadow) is not what refuses one in the ledger's main group.
    const trial = modeFor(this.d.effectivity(project), 'session') === 'shadow';
    const was = mirror.findLast(e => e.type === d.type && e.subject === d.subject && (trial || e.mode !== 'shadow'));
    const row = was ? undefined : mirror.findLast(e => e.type === 'genesis' && isObj(e.payload.value) && e.payload.fact === 'decision.row' && e.payload.value.id === d.subject);
    const how = was ? `at seq ${was.seq}, with ${jcs(was.payload) === jcs(d.payload) ? 'the same' : 'another'} content`
      : row ? `by the import, seq ${row.seq}` : 'by an event not stored yet: one that waits in the agent\'s queue, or a draft before this one';
    return { ...why, reason: `${why.reason}; it was registered ${how}` };
  }

  /**
   * Refuse to sign unless the key main's key directory names for the next seq (the one after the
   * mirror's head) is this agent's key (verification R3-L4 of batch 3): after a change of key, an
   * agent still on the old key, or restarted on the new one before its clone read the merged
   * directory, would sign events the export then verifies with another key and pauses on. A directory
   * with no key yet, or one that does not load, does not stop the writes: the export only holds then.
   * Events already signed and queued are not signed again; the next seq is the mirror's, a lower
   * bound while events wait.
   */
  private keyInUse(): GuardRefusal | undefined {
    const dir = this.d.keys?.();
    if (!dir || dir instanceof Error || dir.ranges.length === 0) return undefined;
    const next = this.d.store.mirror().length + 1;
    const range = dir.keyFor(next);
    if (!range) return { code: 'key-not-in-use', reason: `main's key directory names no key for seq ${next}` };
    const mine = createPublicKey(this.d.key).export({ type: 'spki', format: 'der' });
    if (Buffer.compare(mine, range.public.export({ type: 'spki', format: 'der' })) === 0) return undefined;
    return { code: 'key-not-in-use', reason: `the agent's signing key is not ${range.key}, the key main's key directory names for seq ${next}` };
  }

  /**
   * Post a signed event, or queue it when homelab is unreachable or events already wait (an internal writer's marked with it, DD-404).
   * Stored and not read back, for homelab answered no more, it waits in the queue too, with the seq homelab gave it: the drafts
   * after it are prepared on it there (`queuedEvents`), as when it is read back (DD-413, DD-431). Posted without a whole answer,
   * or one that cannot be so, the server may hold it: it waits as the others do, and leaves the queue when it is read back or
   * is posted again then; the outcome says so (`may-be-stored`).
   */
  private async send(project: string, ev: Signed, writer?: InternalWriter): Promise<Outcome> {
    const entry: QueueEntry = { signed: true, event: ev, ...(writer ? { writer } : {}) };
    if (this.signedEntries().length > 0) {
      this.enqueue(project, entry);
      return { index: 0, id: ev.id, status: 'queued' };
    }
    const r = await this.post(ev);
    if (r.status === 'unreachable') {
      this.enqueue(project, entry);
      return { index: 0, id: ev.id, status: 'queued', ...(r.sent ? { code: 'may-be-stored', reason: r.reason } : {}) };
    }
    if (r.status === 'refused') return { index: 0, id: ev.id, status: 'refused', code: r.code, reason: r.reason };
    if (!r.read) this.enqueue(project, { ...entry, seq: r.seq });
    return { index: 0, id: ev.id, status: 'stored', seq: r.seq };
  }

  /**
   * The drafts as `submit` would complete and judge them, each on the working state with the drafts
   * before it applied, neither signed nor sent (koine/0.3/A03/T01 D1: the writing tool's preview,
   * inventory no 1–4). Stops at the first refusal, as `submit` does. The cells the table writes otherwise
   * than the draft are shown (`rewrites`; ledger/cells.ts, koine/0.3/A05/T06 D4). `leases`: judged as if these were stored.
   */
  private preview(project: string, actor: Actor, events: unknown, leases: readonly Record<string, unknown>[] = []): Answer {
    if (!Array.isArray(events) || events.length === 0 || events.length > this.d.spec.limits.batchEvents) return fail('bad-request', `events is a list of 1 to ${this.d.spec.limits.batchEvents} drafts`);
    const head = this.d.store.head().seq + this.signedEntries().length;
    const after = leases.map((ev, i) => ({ ...ev, seq: head + i + 1 }) as unknown as LedgerEvent);
    const outcomes: Outcome[] = [];
    for (let i = 0; i < events.length; i++) {
      const ev = this.prepare(project, actor, events[i] as Draft, this.d.now(), project, { after, sign: false });
      if (refused(ev)) {
        outcomes.push({ index: i, status: 'refused', code: ev.code, reason: ev.reason });
        return { ok: false, project, outcomes, rejected: [] };
      }
      const { rewrites } = this.cells(ev);
      outcomes.push({ index: i, id: ev.id, status: 'preview', event: ev, ...(rewrites.length > 0 ? { rewrites } : {}) });
      after.push({ ...ev, seq: head + after.length + 1 } as unknown as LedgerEvent);
    }
    return { ok: true, project, outcomes, rejected: [] };
  }

  /** The check of a draft's cell texts against the files of the koine main the agent read, naming that commit (ledger/cells.ts). */
  private cells(ev: Pick<Signed, 'type' | 'payload'>) {
    return checkCells(ev, { files: this.d.files?.(), commit: this.d.koineMain?.() });
  }

  /**
   * Why a draft's cell texts are refused: the first problem's code, and every problem with its cell, and when one rests on
   * main and that could not be read again just before, on which commit it is judged and why; undefined when they pass.
   */
  private cellRefusal(ev: Pick<Signed, 'type' | 'payload'>, problems = this.cells(ev).problems): GuardRefusal | undefined {
    if (problems.length === 0) return undefined;
    const old = this.stale !== undefined && problems.some(p => p.code !== 'cell-newline');
    return { code: problems[0].code, reason: `${cellReason(problems)}${old ? ` (judged on koine main ${String(this.d.koineMain?.()).slice(0, 8)}, which could not be read again just now: ${this.stale})` : ''}` };
  }

  /**
   * Outside any worktree the guards judge nothing: the drafts would wait, unjudged, until sent from their project's
   * worktree (inventory no 82). Their cell texts are checked as in a worktree (koine/0.3/A05/T06 D4, batch 2 review 1 R1-1; metadata.md 写入者: a project session between two batches writes
   * its decisions and findings so): a problem refuses the draft and stops there, and the cells the table writes
   * otherwise are shown (`rewrites`).
   */
  private previewOutside(events: unknown): Answer {
    if (!Array.isArray(events) || events.length === 0) return fail('bad-request', 'events is a list of drafts');
    const task = new RegExp(this.d.spec.shapes.task);
    const outcomes: Outcome[] = [];
    for (const [i, d] of (events as Draft[]).entries()) {
      if (!isObj(d) || typeof d.subject !== 'string' || typeof d.type !== 'string' || !isObj(d.payload)) return fail('bad-draft', 'a draft has type, subject and payload');
      if (task.test(d.subject) || d.type.startsWith('claim.') || d.type === 'record.merged') return fail('not-in-worktree', `${d.type} ${d.subject} is written from the task's worktree`);
      if (typeof d.project !== 'string' || !this.d.spec.projects.includes(d.project)) return fail('no-declared-project', 'outside a worktree a draft declares its project');
      const cells = this.cells({ type: d.type, payload: d.payload });
      const why = this.cellRefusal(d, cells.problems);
      if (why) {
        outcomes.push({ index: i, status: 'refused', ...why });
        return { ok: false, outcomes, rejected: [] };
      }
      outcomes.push({ index: i, status: 'outside', reason: `waits unjudged and unsigned until the writing tool runs in a worktree of ${d.project}`, ...(cells.rewrites.length > 0 ? { rewrites: cells.rewrites } : {}) });
    }
    return { ok: true, outcomes, rejected: [] };
  }

  /**
   * Each draft completed, judged and signed on the working state, then sent, in order; the drafts after a refusal are
   * skipped. A draft stored and not read back waits in the queue, where the next is prepared on it (DD-413). Where homelab
   * stored it further on (the mirror lacks an event before it), the drafts after it are skipped too, with the reason
   * (`not-read-back`), and the session sends them again: none is prepared on a mirror that lacks it (a stale `expect`,
   * queued and later refused and dropped). With no draft after it, none is skipped and the answer is as before.
   * A mirror known to lack an event before the first draft (`behind`: an earlier write's, an internal writer's too, and
   * homelab did not answer when the request read it back) skips every draft the same way (DD-431), and so does one that an
   * event out of its place follows, whoever wrote that: what is written after it would not be exported, and is lost when
   * the ledger is made anew from the export.
   */
  private async submit(project: string, actor: Actor, events: unknown): Promise<Answer> {
    if (!Array.isArray(events) || events.length === 0 || events.length > this.d.spec.limits.batchEvents) return fail('bad-request', `events is a list of 1 to ${this.d.spec.limits.batchEvents} drafts`);
    const outcomes: Outcome[] = [];
    let skip: Omit<Outcome, 'index'> | undefined = this.behind()
      ? { status: 'skipped', code: 'not-read-back', reason: this.lacking('no draft is prepared on it; send the drafts again') }
      : undefined;
    for (let i = 0; i < events.length; i++) {
      if (skip) {
        outcomes.push({ index: i, ...skip });
        continue;
      }
      const ev = this.prepare(project, actor, events[i] as Draft, this.d.now(), project);
      if (refused(ev)) {
        outcomes.push({ index: i, status: 'refused', code: ev.code, reason: ev.reason });
        skip = { status: 'skipped' };
        continue;
      }
      const o = await this.send(project, ev);
      outcomes.push({ ...o, index: i });
      if (o.status === 'refused') skip = { status: 'skipped' };
      else if (o.status === 'stored' && i + 1 < events.length && this.behind()) {
        skip = {
          status: 'skipped', code: 'not-read-back',
          reason: `draft ${i} was stored as seq ${o.seq} and not read back (homelab did not answer), and the agent could not keep it in its mirror (an event before it is missing there, or the server's answer does not continue the mirror): this draft is not prepared on a mirror without draft ${i}; send it again when homelab answers`,
        };
      }
    }
    return { ok: skip === undefined, project, outcomes, rejected: [] };
  }

  /**
   * Outside any worktree (inventory row 62): events of no task wait unsigned, unjudged by the guards, under the
   * project they declare; task events are refused. One whose cell texts do not pass, and none waits (DD-414): the
   * writing tool previewed them, so the draft came otherwise; it is named by its place among them.
   */
  private queueOutside(actor: Actor, events: unknown): Answer {
    if (!Array.isArray(events) || events.length === 0) return fail('bad-request', 'events is a list of drafts');
    const task = new RegExp(this.d.spec.shapes.task);
    for (const [i, d] of (events as Draft[]).entries()) {
      if (!isObj(d) || typeof d.subject !== 'string' || typeof d.type !== 'string' || !isObj(d.payload)) return fail('bad-draft', 'a draft has type, subject and payload');
      if (task.test(d.subject) || d.type.startsWith('claim.') || d.type === 'record.merged') return fail('not-in-worktree', `${d.type} ${d.subject} is written from the task's worktree`);
      if (typeof d.project !== 'string' || !this.d.spec.projects.includes(d.project)) return fail('no-declared-project', 'outside a worktree a draft declares its project');
      const cell = this.cellRefusal({ type: d.type, payload: d.payload });
      if (cell) return fail(cell.code, `draft ${i}: ${cell.reason}`);
    }
    const outcomes: Outcome[] = (events as Draft[]).map((d, i) => {
      // The id is given now, so a draft sent once is known again after a crash (verification L-a).
      const draft = { ...d, id: d.id ?? (this.d.newId ?? randomUUID)() };
      this.enqueue(d.project!, { signed: false, draft: draft as unknown as Record<string, unknown>, actor: { ...actor }, at: this.d.now() });
      return { index: i, status: 'queued' };
    });
    return { ok: true, outcomes, rejected: [] };
  }

  /**
   * In a worktree of `project`: the unsigned drafts declared for it are now recognised, judged, signed and sent, as a
   * submit's are (DD-431). On a mirror known to lack an event none is
   * prepared: they wait on, unsigned. A draft whose id the ledger holds with the same type, subject and payload was sent
   * before: it leaves the queue with nothing said, unless its note, `corrects`, project or mode is another's
   * (`differing`; DD-468): it was not stored, which is told (`id-conflict`). One of another type, subject or payload is
   * judged and posted as any other, and refused by a guard or by the server's 409.
   */
  private async signDeclared(project: string): Promise<void> {
    const waiting = (this.d.store.project(project).queue as Entry[]).filter((e): e is Entry & { signed: false } => !e.signed);
    if (waiting.length > 0) await this.sync();
    for (const e of waiting) {
      if (this.behind()) return;
      const same = typeof e.draft.id === 'string' ? this.storedById().get(e.draft.id) : undefined;
      if (same && sameDraft(same, e.draft)) {
        this.drop(project, e.order); // sent before a crash took the agent down before it was dequeued
        const other = this.differing(project, same, e.draft);
        if (other.length > 0) {
          this.reject(project, e.draft, 'id-conflict', `the ledger holds the id ${String(e.draft.id)} already, seq ${same.seq}, as another event (${other.join('; ')}): this draft was not stored; write it again without the id if it is to be`);
        }
        continue;
      }
      // The entry leaves the queue only with a result: sent, queued signed, or refused and told (review L1).
      const ev = this.prepare(project, e.actor as unknown as Actor, e.draft as unknown as Draft, e.at, project, { self: e });
      if (refused(ev) && ev.code === 'key-not-in-use') return; // drafts wait, unsigned, until the key is the one in use
      if (refused(ev)) {
        this.drop(project, e.order);
        this.reject(project, { id: e.draft.id ?? '-', type: e.draft.type, subject: e.draft.subject }, ev.code, ev.reason);
        continue;
      }
      const o = await this.send(project, ev);
      this.drop(project, e.order);
      if (o.status === 'refused') this.reject(project, ev, o.code!, o.reason!);
    }
  }

  /**
   * Where a stored event and an unsigned draft of `project` with its type, subject and payload differ in the rest of the
   * fact (FACT), each named with both values: `project`, the mode the draft would be signed in now, `note`, `corrects`.
   */
  private differing(project: string, was: LedgerEvent, draft: Record<string, unknown>): string[] {
    const now: Record<string, unknown> = { ...draft, project, mode: modeFor(this.d.effectivity(project), 'session') };
    const say = (v: unknown) => (v === undefined || v === null ? 'none' : JSON.stringify(v));
    return FACT.filter(k => k !== 'type' && k !== 'subject' && k !== 'payload' && (was[k] ?? null) !== (now[k] ?? null))
      .map(k => `${k}: stored ${say(was[k])}, this draft's ${say(now[k])}`);
  }

  // --- numbers ---------------------------------------------------------------------------------

  /**
   * The next number of the project's lease of `prefix` (编号与租约; inventory rows 61, 63, 64): taken
   * offline as online; when none is left the agent leases a segment, which needs homelab — offline it
   * refuses with `lease-exhausted`. With one left after taking, it leases the next segment if it can.
   * A shared prefix (ADR; OD-D301 question 2) is leased one number at a time when one is wanted, never
   * ahead: no top-up, and only the segments leased by the project count as its own.
   */
  private async take(project: string, actor: Actor, prefix: unknown): Promise<Answer> {
    const may = mayTake(this.d.spec, project, actor, prefix);
    if (may) return fail(may.code, may.reason);
    if (typeof prefix !== 'string') return fail('bad-request', 'prefix is not a lease prefix');
    const mode = modeFor(this.d.effectivity(project), 'session');
    if (!mode) return fail('not-effective', `${project} is not in the effectivity table`);
    this.prune(project, prefix, mode);
    let free = this.free(project, prefix, mode);
    if (free.length === 0) {
      const leased = await this.lease(project, actor, prefix, mode);
      if (leased !== true) return { ...leased, rejected: [] };
      free = this.free(project, prefix, mode);
      if (free.length === 0) return fail('lease-exhausted', `no number of ${prefix} is left`);
    }
    const n = free[0];
    this.edit(project, s => (s.taken[prefix] = [...(s.taken[prefix] ?? []), n].sort((x, y) => x - y)));
    if (free.length - 1 <= 1 && !isSharedPrefix(this.d.spec, prefix)) await this.lease(project, actor, prefix, mode);
    return { ok: true, project, number: numberSubject(prefix, n), mode, rejected: [] };
  }

  /**
   * A number for each of these drafts, which have none yet (koine/0.4/A02/T03, design row 10): none unless all of them would be
   * taken, one after the other, and there is one for each. They are judged under numbers of their own, as if those were leased.
   */
  private async takeFor(project: string, actor: Actor, prefix: unknown, events: unknown): Promise<Answer> {
    const may = mayTake(this.d.spec, project, actor, prefix), mode = modeFor(this.d.effectivity(project), 'session');
    if (may) return fail(may.code, may.reason);
    if (!Array.isArray(events) || !events.every(isObj)) return fail('bad-request', 'events is a list of drafts');
    const lease = { id: 'unnumbered', type: 'id.lease', project, subject: prefix, mode, source: 'session', actor, at: this.d.now(), payload: { from: UNNUMBERED, to: UNNUMBERED + events.length } };
    const seen = this.preview(project, actor, events.map((d, i) => ({ ...d, subject: numberSubject(String(prefix), UNNUMBERED + i) })), [lease]);
    if (!seen.ok) return { ...seen, outcomes: seen.outcomes?.slice(-1) };
    const numbers: string[] = [];
    for (let i = 0; i < events.length; i++) {
      const one = await this.take(project, actor, prefix);
      if (!one.ok) {
        this.edit(project, s => (s.taken[String(prefix)] = s.taken[String(prefix)]?.filter(n => !numbers.includes(numberSubject(String(prefix), n))) ?? []));
        return one;
      }
      numbers.push(one.number!);
    }
    return { ok: true, project, numbers, rejected: [] };
  }

  /** Forget taken numbers that events now name. */
  private prune(project: string, prefix: string, mode: string): void {
    const g = this.working().groups[groupOf(mode)];
    const taken = this.d.store.project(project).taken[prefix] ?? [];
    const left = taken.filter(n => !Object.hasOwn(g.subjects, numberSubject(prefix, n)));
    if (left.length !== taken.length) this.edit(project, s => (s.taken[prefix] = left));
  }

  /** The leased numbers of `prefix` no event names and no one has taken, ascending. */
  private free(project: string, prefix: string, mode: string): number[] {
    const g = this.working().groups[groupOf(mode)];
    const taken = new Set(this.d.store.project(project).taken[prefix] ?? []);
    const queued = new Set(this.queuedSubjects());
    const out: number[] = [];
    const segs = Object.hasOwn(g.leases, prefix) ? g.leases[prefix].segments : [];
    // A shared prefix's segment is the project whose lease painted it last: the event at its seq,
    // stored or queued (read by seq, not by going through the events; DD-217).
    const mirror = this.d.store.mirror();
    const queuedEvs = this.queuedEvents();
    const eventAt = (seq: number) => (seq <= mirror.length ? mirror[seq - 1] : queuedEvs.find(e => e.seq === seq));
    const shared = isSharedPrefix(this.d.spec, prefix);
    const mine = (seq: number) => {
      const ev = eventAt(seq);
      return ev?.type === 'id.lease' && ev.subject === prefix && ev.project === project;
    };
    for (const s of segs) {
      if (s.state !== 'leased' || (shared && !mine(s.seq))) continue;
      for (let n = s.from; n <= s.to; n++) {
        const subj = numberSubject(prefix, n);
        if (!taken.has(n) && !Object.hasOwn(g.subjects, subj) && !queued.has(subj)) out.push(n);
      }
    }
    return out;
  }

  /**
   * Lease the next segment of `prefix` (a quote, then a signed `id.lease`); true, or why not. A lease stored and not read
   * back waits in the queue, and its numbers are handed out at once; when homelab stored it further on, or the mirror is known
   * to lack an event before it is prepared, the answer is `not-read-back`, not `lease-exhausted` (DD-431). What a task's session is
   * short of, for it may take numbers and lease none (`mayTake`), the agent leases in its own name.
   */
  private async lease(project: string, actor: Actor, prefix: string, mode: string): Promise<true | { ok: false; code: string; reason: string }> {
    if (this.behind()) return { ok: false, code: 'not-read-back', reason: this.lacking(`no lease of ${prefix} is prepared on it; take the number again`) };
    let q;
    try {
      if (this.signedEntries().length > 0) throw new Unreachable('events wait');
      q = await this.d.server.quote(prefix, mode);
    } catch (e) {
      if (e instanceof Unreachable) return { ok: false, code: 'lease-exhausted', reason: `no number of ${prefix} is left and the ledger server is unreachable` };
      throw e;
    }
    const size = this.d.spec.leaseSizes[prefix];
    const to = q.until === null ? q.from + size - 1 : Math.min(q.from + size - 1, q.until);
    const [by, writer] = actor.session === 'project' ? [actor, project] : [OWN_ACTOR, undefined];
    const ev = this.prepare(project, by, { type: 'id.lease', subject: prefix, payload: { from: q.from, to }, expect: q.expect }, this.d.now(), writer);
    if (refused(ev)) return { ok: false, code: ev.code, reason: ev.reason };
    const o = await this.send(project, ev);
    if (o.status === 'refused') return { ok: false, code: o.code!, reason: o.reason! };
    if (o.status === 'queued') return { ok: false, code: 'lease-exhausted', reason: `the lease of ${prefix} waits to be posted` };
    if (this.behind()) return { ok: false, code: 'not-read-back', reason: `the lease of ${prefix} ${q.from}–${to} is stored as seq ${o.seq}, and ${this.lacking('take the number again')}` };
    return true;
  }

  // --- the agent's own sources ---------------------------------------------------------------

  /** The verifier's requests (the head of this file), in turn with the sessions'. Only its own socket leads here (main.ts). */
  async owner(request: unknown): Promise<OwnerAnswer> {
    const no = (code: string, reason: string): OwnerAnswer => ({ ok: false, code, reason });
    // Main is fetched outside the turn, so that no session waits for that.
    const behind = isObj(request) && request.op === 'tasks' ? await this.mainBehind(request) : undefined;
    if (behind) return no(...behind);
    return this.turn(async (): Promise<OwnerAnswer> => {
      if (!isObj(request)) return no('bad-request', 'a request is a JSON object');
      if (this.d.keys?.() instanceof Error) return no('busy', 'the keys on koine\'s main cannot be read');
      // Nothing is said of a ledger that may hold more than is seen here, or be about to: what waits goes first.
      if (!(await this.sync())) return no('busy', this.broken === undefined ? 'homelab does not answer' : `${this.broken} is not where it was signed for`);
      await this.flushSigned();
      if (this.signedEntries().length > 0) return no('busy', 'events wait for homelab');
      const { decisions } = this.stored().p.groups.main;
      const commands = () => this.stored().p.groups.main.commands ?? {};
      const held = (number: string) => (Object.hasOwn(commands(), number) ? commands()[number] : undefined);
      const altered = (number: string, seq: number) => no('altered', `${number} (seq ${seq}) is not as the agent signed it`);
      /** What the ledger holds of these, each found signed, and the event that something else became of it by. One that only a withdrawal names is not in it. */
      const say = (numbers: string[]): OwnerAnswer => {
        const out: HeldCommand[] = [];
        for (const number of numbers) {
          const { seq = null, by = null, digest, project, state } = held(number) ?? {};
          if (seq === null) continue;
          for (const at of [seq, by]) if (at !== null && !this.vouched(at)) return altered(number, at);
          const { command } = this.vouched(seq)!.payload as { command: Command }, { p, ix } = this.stored();
          const done = state === 'stands' && ASKS.has(command.kind) && carriedOut({ spec: this.d.spec, claimed: (task, claim) => ix.index().claims.get(task)?.has(claim) ?? false }, p.groups.main, command);
          out.push({ number, digest: digest!, project: project!, state: state!, ...(done && { done }) });
        }
        return { ok: true, held: out };
      };

      /**
       * Sign and post it, unless whoever asked has gone by now. It is on the disk before it is sent: an agent that is stopped
       * in between says nothing of the command before it knows whether homelab has it.
       */
      const write = async (e: OwnerEvent): Promise<OwnerAnswer | undefined> => {
        if (typeof request.until !== 'number' || (this.d.machine ?? machineMs)() >= request.until) return no('busy', 'the time of the request is over');
        const ev = this.prepare(e.project, VERIFIER_ACTOR, e, this.d.now(), undefined, { source: 'signed' });
        if (refused(ev)) return no(ev.code === 'key-not-in-use' ? 'busy' : ev.code, ev.reason);
        const r = await this.postQueued(e.project, this.enqueue(e.project, { signed: true, event: ev }), ev);
        if (r.status === 'stored') return r.read ? undefined : no('busy', 'homelab has not given back what it stored');
        return no(r.status === 'refused' ? r.code : 'busy', r.reason);
      };

      switch (request.op) {
        case 'question': {
          const id = String(request.decision), project = ownerOf(this.d.spec, id);
          const d = Object.hasOwn(decisions, id) ? decisions[id] : undefined, last = d && this.d.store.mirror()[d.seq - 1];
          if (!d || !project || (d.state === 'open' && last!.type !== 'decision.open')) return { ok: true, question: null };
          if (d.state !== 'open') return this.vouched(d.seq) ? { ok: true, question: { project, answeredBy: String(last!.id) } } : altered(id, d.seq);
          const q = questionOf(this.vouched(d.seq));
          return q ? { ok: true, question: { ...q, project } } : no('question-altered', `${id} (seq ${d.seq}) is not as the agent signed it`);
        }
        case 'write': {
          let command: Command;
          try {
            command = readCommand(String(request.command));
          } catch (e) {
            if (e instanceof CommandError) return no('not-a-command', e.message);
            throw e;
          }
          const digest = sha256(String(request.command)), number = commandNumber(command.at, digest), was = held(number);
          if (was?.seq && was.digest === digest) return say([number]);
          const { decision, command: taken } = command.target, d = decision !== undefined && Object.hasOwn(decisions, decision) ? decisions[decision] : undefined;
          const project = decision !== undefined ? ownerOf(this.d.spec, decision) : taken !== undefined ? held(taken)?.project : undefined;
          const earlier = d?.state === 'open' ? questionOf(this.vouched(d.seq))?.earlier : undefined;
          return (await write(ownerEvent(command, { digest, key: String(request.key), project, earlier }))) ?? say([number]);
        }
        case 'void': {
          const number = String(request.number), was = held(number);
          if (!was?.seq || was.digest !== request.digest || !ASKS.has(was.kind) || was.state !== 'stands' || !this.vouched(was.seq)) return say([number]);
          return (await write(voidEvent({ number, digest: was.digest, key: String(request.key), project: was.project }))) ?? say([number]);
        }
        case 'held':
          return say(Object.keys(commands()));
        case 'commands': {
          const { from } = request, all = Object.entries(commands()).filter(([, c]) => c.seq !== null).sort(([, a], [, b]) => a.seq! - b.seq!);
          if (!Number.isInteger(from) || Number(from) < 0) return no('bad-request', 'from is not a place in the list');
          const said = say(all.map(([number]) => number));
          if (!said.ok) return said;
          const taken = said.held!.map((h, i): TakenCommand => {
            const { command, key, number } = this.vouched(all[i][1].seq!)!.payload;
            return { ...h, key: String(key), command: jcs(command), ...(number !== undefined && { answer: String(number) }) };
          });
          const page: TakenCommand[] = [];
          for (let size = 0, i = Number(from); i < taken.length; i++) {
            size += JSON.stringify(taken[i]).length;
            if (page.length > 0 && size > (this.d.pageChars ?? PAGE_CHARS)) break;
            page.push(taken[i]);
          }
          return { ok: true, commands: { page, of: sha256(JSON.stringify(taken)) } };
        }
        case 'tasks': {
          const { p, ix } = this.stored(), now = this.d.tasksNow!(p, () => ix.index(), request.tasks as string[]);
          const closed = this.closedBy(p, new Set(Object.keys(now).filter(id => now[id].state === 'complete')));
          return { ok: true, tasks: Object.fromEntries(Object.entries(now).map(([id, t]) => [id, t.state !== 'complete' ? t : closed.has(id) ? { ...t, by: closed.get(id)! } : { ...t, state: 'open' }])) };
        }
        default:
          return no('bad-request', `no operation ${String(request.op)}`);
      }
    });
  }

  /** The seq of the event that closed each of `tasks`, where the agent vouches for it. */
  private closedBy(p: Projection, tasks: ReadonlySet<string>): Map<string, number> {
    const out = new Map<string, number>();
    if (tasks.size === 0) return out;
    for (const e of this.d.store.mirror()) {
      if (e.type !== 'claim.confirm' || e.payload.claim !== 'close' || !tasks.has(e.subject) || out.has(e.subject) || groupOfEvent(this.d.spec, e, p.groups.main) !== 'main') continue;
      if (this.vouched(e.seq)) out.set(e.subject, e.seq);
    }
    return out;
  }

  /** Why a request for `tasks` cannot be answered from the main that was read, after it was read again where that is asked for. */
  private async mainBehind({ tasks, commit, fresh }: Record<string, unknown>): Promise<[code: string, reason: string] | undefined> {
    const { reread, mainHas } = this.d;
    if (!this.d.tasksNow || !mainHas || !reread) return ['bad-request', 'this agent reads no plan'];
    if (!Array.isArray(tasks) || tasks.length > TASKS || !tasks.every(t => typeof t === 'string')) return ['bad-request', `tasks is not a list of at most ${TASKS} ids`];
    const has = async () => commit === undefined || (/^[0-9a-f]{40}$/.test(String(commit)) && (await mainHas(String(commit))));
    if (fresh !== true && (await has())) return undefined;
    const why = await this.readAgain(reread, this.d.rereadMs ?? REREAD_OWNER_MS);
    if (why !== undefined) return ['busy', `koine's main cannot be read again: ${why}`];
    return (await has()) ? undefined : ['main-old', `koine's main as it was read has no ${String(commit).slice(0, 8)}`];
  }

  /** Events of the importer, reconciler or exporter, which run in the agent's process (no socket, no project recognition). */
  submitInternal(source: 'importer' | 'reconciler' | 'exporter', actor: Actor, drafts: (Draft & { project: string })[]): Promise<Outcome[]> {
    return this.turn(async () => {
      const out: Outcome[] = [];
      for (let i = 0; i < drafts.length; i++) {
        const ev = this.prepare(drafts[i].project, actor, drafts[i], this.d.now(), undefined, { source });
        if (refused(ev)) {
          out.push({ index: i, status: 'refused', code: ev.code, reason: ev.reason });
          break;
        }
        out.push({ ...(await this.send(drafts[i].project, ev)), index: i });
      }
      return out;
    });
  }

  /**
   * The reconciler's write (koine/0.3/A05/T01 D1): in turn with the requests, read what the mirror
   * lacks, compute the drafts from the mirror, and sign and post them with the given source and the
   * mode each draft gives (the reconciler's, from the effectivity table on the commit's first parent;
   * review 1, H1). `busy` while signed events wait to be posted or homelab is unreachable, so drafts
   * are never computed on a state the server does not hold; `held` when `compute` answers undefined
   * (it does not know). A draft whose id is stored already with the same content is skipped (written
   * before a restart); under the same id with other content it is refused (`id-conflict`), and the
   * drafts after it are not written (review 1, M1). The importer writes the same way (koine/0.3/A05/T02):
   * its genesis and effective claims with `source: importer`, and the import's replay of the records
   * with `source: reconciler`, each draft naming its own source and mode (`derived`).
   *
   * The outcomes come back only when every draft is stored and read back, or skipped, or one is refused
   * (DD-404): a draft stored whose reading back failed, or one that waits in the queue (homelab unreachable),
   * ends the run with `busy` and nothing after it is prepared, so the writer stays at its commit and
   * computes it again at a later round, skipping what is stored by then. A queued event the server or
   * the guards refuse when it is posted later is told to its writer (`source`, the caller, not the
   * event's own source) as a `refused` outcome at its next call that has drafts to write, in place of
   * writing them (a call whose `compute` only reads the events, answering no drafts, gets its empty
   * outcome and leaves it told at the next): the writer's alarm, then the same commit computed again at
   * its next round. The sessions' queue is as before.
   */
  runInternal(
    source: InternalWriter, actor: Actor,
    compute: (events: readonly LedgerEvent[], kept: Kept) => (Draft & { project: string; id: string; mode?: string; source?: 'reconciler' | 'importer' })[] | undefined,
  ): Promise<'busy' | 'held' | Outcome[]> {
    return this.turn(async (): Promise<'busy' | 'held' | Outcome[]> => {
      if (!(await this.sync()) || this.signedEntries().length > 0) return 'busy';
      const kept = this.stored();
      const drafts = compute(this.d.store.mirror(), { spec: this.d.spec, state: kept.p, index: () => kept.ix.index() });
      if (drafts === undefined) return 'held';
      // The writer's queued events refused when posted (DD-404), told to a call that has drafts to write, in place of
      // writing them; a call that only reads the events (no drafts) leaves them for the next write.
      if (drafts.length > 0) {
        const told = this.tellWriter(source);
        if (told.length > 0) {
          return told.map((r, index) => ({ index, id: r.id, status: 'refused' as const, code: r.code, reason: `${r.id} waited in the queue and was refused when posted: ${r.reason}` }));
        }
      }
      const stored = this.storedById();
      const out: Outcome[] = [];
      for (let i = 0; i < drafts.length; i++) {
        const src = drafts[i].source ?? source;
        const same = stored.get(drafts[i].id);
        if (same) {
          const d = drafts[i];
          if (sameDraft(same, d as unknown as Record<string, unknown>) && same.project === d.project && same.source === src && (d.mode === undefined || same.mode === d.mode)) {
            out.push({ index: i, id: d.id, status: 'skipped', seq: same.seq });
            continue;
          }
          out.push({ index: i, id: d.id, status: 'refused', code: 'id-conflict', reason: `${d.id} is stored with other content (seq ${same.seq})` });
          break;
        }
        const ev = this.prepare(drafts[i].project, actor, { ...drafts[i], source: undefined }, this.d.now(), undefined, { source: src, mode: drafts[i].mode });
        if (refused(ev)) {
          out.push({ index: i, id: drafts[i].id, status: 'refused', code: ev.code, reason: ev.reason });
          break;
        }
        const o = { ...(await this.send(drafts[i].project, ev, source)), index: i };
        // Not read back: the writer computes the commit again (`busy`) once the mirror holds what the server does (DD-404).
        if (this.signedEntries().length > 0) return 'busy';
        out.push(o);
        if (o.status === 'refused') break;
      }
      return out;
    });
  }

  /** Take the ledger spec of a newer main (after a fetch of the agent's koine clone), between requests; the projection is made again with it. */
  setSpec(spec: LedgerSpec): void {
    this.tail = this.tail.then(() => {
      this.d.spec = spec;
      this.live = undefined;
    });
  }

  /**
   * The stored events' projection the agent keeps (DD-217), for the export when it writes up to `seq`
   * under `spec`; undefined at another seq or spec. The caller reads it and changes nothing in it, and
   * reads all it needs before its next `await`: the agent moves this same projection on in place at its
   * next request (review 1, M-1).
   */
  projectionAt(seq: number, spec: LedgerSpec): Projection | undefined {
    if (spec !== this.d.spec) return undefined;
    const s = this.stored();
    return this.live?.seq === seq && this.d.store.head().seq === seq ? s.p : undefined;
  }

  /** Read what the mirror lacks (at start, and on a timer); false when homelab is unreachable. */
  refresh(): Promise<boolean> {
    return this.turn(async () => {
      const ok = await this.sync();
      if (ok) await this.flushSigned();
      return ok;
    });
  }
}
