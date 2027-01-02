// The launcher (koine/0.4/A02/T01; ADR-0072 decisions 4 to 7, 12 and 18): it opens, stops, resumes and restarts the sessions of the
// owner's commands, puts the commands into them, and tells the verifier what became of each (protocol.ts). It touches the
// sessions of its own roster and no others, types nothing into a terminal but the key of a dialog on the list, and that only
// before the session is ready, and has no secret.
//
// Everything is one step after another in one thread: `handle` writes down that a command has come, and `tick` takes every command that
// is under way as far as it can go now. A step looks at what is (the process, the session's files, its channel server) and
// not at what was done before, and what it is about to do is on the disk first: so a launcher that was stopped anywhere goes on
// from its files as another would. What that is, by how far a command was:
// - received, with a brief: the brief is gone. A process that was half opened for it is stopped, and it is `not-sent`;
//   a handing over has no brief of anybody's, and goes on by what leads.json has of it (handoffs.ts);
// - received, of the others: it is done from the start, each part of which may be done twice. A restart older than five minutes
//   only has its first half finished: the session is stopped, and stays so;
// - to be sent: whether the session's record has it says whether it was. When the session is at rest and has it not, nobody
//   can know, and it is not sent again.
// With a journal that is an older copy of the one the roster went with, nothing of all this is done: what is open there is `unknown`.
//
// What a session answers to a message of the owner's is on the disk before the session is told that it is taken (talk.ts), and then
// in the journal that it has answered. A launcher that was stopped between the two writes the second down when it starts.
//
// A stop goes before all else, and ends all that had come for the session and was not sent yet. Nothing that was signed up to its
// very second is sent there later, or opens it again. The owner's answers to what the session has asked are no commands (questions.ts):
// those wait until he has opened it again, or has something said in it where it has outlived the stop.
//
// Before a session is opened, a new one or one that was stopped, the sessions of all accounts are looked at, when the command comes and
// once more right before the process is started: a conversation must not go on in two processes, nor a task in two sessions (DD-614).
// One thing alone is done that nobody has signed: a session whose task is closed is stopped and put away (`putAway`).

import { randomUUID } from 'node:crypto';
import { existsSync, rmSync } from 'node:fs';
import path from 'node:path';
import { machineMs } from '../ledger/agent/clock.ts';
import type { writeWhole } from '../ledger/agent/store.ts';
import { type Command as Signed, CommandError, formOf, readCommand } from '../shared/command/command.ts';
import { briefDigest, identify } from '../shared/command/digest.ts';
import { sessionNameOf, stageIn } from '../shared/session-names.ts';
import { quoted, REPLY, unfit } from '../shared/session-text.ts';
import { ANSWER_MS, hasItsTurn, isLate, isLeft, isMerged, LOST_MS, type Sent } from './again.ts';
import { Antigravity } from './antigravity.ts';
import type { AppCalls } from './app.ts';
import { type Arrival, atRest, type Dialog, dialogOn, DIALOGS_OF, hasInput, nextHasBegun, readOn, recordIs, recordOf, type SessionFile, sessionFile, sizeOf, statusLine, type StatusLine, ultracodeOn } from './claude.ts';
import { type Config, isMounted } from './config.ts';
import { type Installed, notAsPackaged, versionOf } from './files.ts';
import { type Host, openingOf } from './host.ts';
import { type Before, Handoffs } from './handoffs.ts';
import { type Append, type Command, isOpen, Journal } from './journal.ts';
import { type Lead, Leads } from './leads.ts';
import type { Channel } from './link.ts';
import { memoryOf } from './memory.ts';
import { AT_ONCE as NOTICES_AT_ONCE, becameOf, Notices, type Sight } from './notices.ts';
import { type Others, othersIn, stagesOf, tasksOf } from './others.ts';
import { messageSaid, SAID } from './prompts.ts';
import { type AnswersAnswer, type Became, type DoAnswer, FRESH_MS, getsOld, type Left, type Memory, type Reason, readRequest, type Refusal, type Request, type SessionReport, type Step, type SyncAnswer, type TaskFact, type Tuning, WHEN, type Why } from './protocol.ts';
import { Questions } from './questions.ts';
import { Roster, type Session } from './roster.ts';
import { countSeats, whatIsFull } from './seats.ts';
import { stageOf } from './stage.ts';
import { AT_ONCE, Talk } from './talk.ts';
import { shownOf, unwrittenOf } from './unwritten.ts';
import type { LedgerOf, Result, Wrote } from './wire.ts';

/** How long a session has to become ready, a process to end after SIGTERM, and one to end after its terminal has. */
const READY_MS = 120_000, TERM_MS = 15_000, CLOSE_MS = 5_000;
/** How far the clocks of two devices that sign may be apart (OD-D701): a stop is for a session that a command signed so much later has opened, too. */
const SLACK_MS = 30_000;
/** How long a session is at rest before what is not there is taken as not coming. */
const REST_MS = 10_000;
/** How often what a session runs with is read back, and its channel server is tried again. */
const READ_MS = 10_000, RETRY_MS = 2_000;
/** How often the memory is looked at, and whether the records of the sessions that are stopped are there. */
const MEMORY_MS = 60_000, RECORD_MS = 60_000;
/** How long a session was idle when it is put away, and how old what the ledger said of a task may be, for anything to go by it. */
const PUT_AWAY_MS = 10 * 60_000, KNOWN_MS = 10 * 60_000;
/** When a session that could not be opened for an answer is tried again. */
const AGAIN_MS = 10 * 60_000;

export interface LauncherOptions {
  config: Config;
  installed: Installed;
  host: Host;
  /** Connect to the channel server on `socket` of the Claude Code with this pid. */
  connect: (socket: string, claude: number) => Channel;
  /** The Antigravity App, where the config has one. */
  app?: AppCalls;
  log?: (line: string) => void;
  /** For tests: the time, and the machine's clock, in milliseconds; and the writing of the three files. */
  now?: () => number;
  clock?: () => number;
  append?: Append;
  write?: typeof writeWhole;
}

/** What is known of a session's opening, or of its ending, in this process alone. */
interface Opening {
  since: number;
  /** The dialogs a key was pressed for: once each, for a key that comes late is the next dialog's. */
  pressed: Set<Dialog>;
  unknown: boolean;
  failed?: string;
}
interface Ending {
  since: number;
  closed?: number;
  stuck?: true;
}
/** Of a command that was sent. */
interface Track extends Sent {
  /** What the session had reported when it was sent again: that is no word of this time, until the channel server has put it away. */
  before?: Result;
  /** Its turn is over without a word, and a command in the background is still there. */
  over?: boolean;
  /** Something ran in the background of its session since it came. */
  behind?: boolean;
  /** A launcher before this one sent it, or was stopped as it was about to. */
  unsure?: true;
}

const AFTER: Record<Result, Became> = {
  做了: { state: 'done' },
  停住了: { state: 'not-followed', reason: 'stuck' },
  没有做: { state: 'not-followed', reason: 'declined' },
};
const KINDS = ['advance', 'dispatch', 'message', 'pause', 'resume', 'stop', 'restart', 'handoff'];
const REPLIED: Became = { state: 'done', reason: 'replied' };

/** What the launcher has opened: the session of a task, or one that leads a project's stage and has no task (koine/0.4/A03/T01). */
type Own = Session | Lead;
const isLead = (s: Own): s is Lead => 'stage' in s;
/** The task, or the stage, that a session is of. No stage is a task. */
const keyOf = (s: Own): string => (isLead(s) ? s.stage : s.task);

/** Whether one of this kind is said again, until it had a turn of its own in the session. */
const isSaidAgain = ({ kind }: Pick<Command, 'kind'>): boolean => WHEN[kind] === 'soon' || WHEN[kind] === 'now';

const nameOf = (s: Pick<Session, 'id'>) => s.id.slice(0, 8);
const became = ({ state, reason, detail, since }: Became): Became => ({ state, ...(reason && { reason }), ...(detail !== undefined && { detail }), ...(since && { since }) });
/** UTC, to the second. */
const utc = (ms: number): string => new Date(ms).toISOString().replace(/\.\d+Z$/, 'Z');
/** Of a task or a stage; `prefix`: see `titlePrefix` in ./config.ts. */
export const titleOf = (of: string, prefix = ''): string => prefix + sessionNameOf(of);

export class Launcher {
  readonly process = randomUUID();
  readonly journal: Journal;
  readonly roster: Roster;
  /** The sessions that lead a stage, and how one hands over to another. */
  readonly leads: Leads;
  readonly handoffs: Handoffs;
  readonly talk: Talk;
  readonly notices: Notices;
  readonly questions: Questions;
  /** The sessions in the Antigravity App, and all that is done for them. */
  readonly antigravity: Antigravity;
  private readonly o: LauncherOptions;
  private readonly now: () => number;
  private readonly clock: () => number;
  /** The briefs of the commands under way, and the texts of the messages, by digest: nowhere else, and gone with this process. */
  private readonly briefs = new Map<string, string>();
  private readonly tracks = new Map<string, Track>();
  /** What is to be said again, as far as this look at everything has come; `first`: before the others. */
  private due: { at: string; s: Own; say: () => void; first?: boolean }[] = [];
  /** The stops and restarts that have taken their first step. */
  private readonly begun = new Set<string>();
  /** What an earlier process of the launcher's had received and not finished. */
  private readonly inherited: Set<string>;
  // By the session's id.
  private readonly openings = new Map<string, Opening>();
  /** The process of each session of the app that was to hand over and was still open, by the first eight characters of its id. */
  private readonly ofApp = new Map<string, { pid: number; start?: string }>();
  private readonly endings = new Map<string, Ending>();
  private readonly links = new Map<string, { channel: Channel; at: number }>();
  /** Of each connection: what was heard on it of each event that the session has written itself, and which it was told to ask after. */
  private readonly heard = new WeakMap<Channel, Map<string, string>>();
  private readonly introduced = new WeakSet<Channel>();
  private readonly ledger?: LedgerOf;
  private readonly actual = new Map<string, StatusLine & Pick<Tuning, 'ultracode'> & { at: number }>();
  /** Sessions that an earlier process of the launcher's had begun to open: they are stopped, whatever comes next. */
  private readonly halfOpen: Set<string>;
  private facts: Record<string, TaskFact> = {};
  /** The sessions that are not the roster's, and the memory, as they were read last. */
  private others?: Others;
  private memory?: { at: number; is: Memory };
  /** Of each session that is stopped, whether its record is there. */
  private readonly records = new Map<string, { at: number; is: ReturnType<typeof recordIs> }>();
  /** Of each that is idle: since when this process has seen it so, since when its file says it, and how long its record was then. */
  private readonly resting = new Map<string, { at: number; since: number; size: number }>();
  /** Of each that could not be opened for an answer: when, and why. */
  private readonly unopened = new Map<string, { at: number; why: Became }>();

  constructor(o: LauncherOptions) {
    this.o = o;
    this.now = o.now ?? Date.now;
    this.clock = o.clock ?? machineMs;
    this.journal = new Journal(o.config.state, this.now, o.append);
    this.leads = new Leads(o.config.state, this.journal, this.now, o.write);
    this.journal.onLine = () => this.leads.save();
    this.roster = new Roster(o.config.state, () => this.journal.place, o.write);
    this.talk = new Talk(o.config.state, o.write);
    this.ledger = o.config.ledger && { ...o.config.ledger, agent: o.config.verifier };
    const files = { state: o.config.state, now: this.now, clock: this.clock, write: o.write, log: o.log }, sight: Omit<Sight, 'reach'> = {
      sessions: () => this.roster.sessions, channelOf: s => this.links.get(s.id)?.channel, fileOf: this.fileOf, recordOf: s => recordOf(this.accountOf(s), s.id), written: this.written,
    };
    this.notices = new Notices({
      ...files, talk: this.talk, limits: o.config.notices, ledger: this.ledger, sight: { ...sight, reach: this.reach },
    });
    this.questions = new Questions({
      ...files, sight: {
        ...sight, hinders: this.hinders, isStopped: this.isStopped, hasOldChannel: s => this.hasOldChannel(s), isAwaited: s => this.openOf(s).some(c => c.state !== 'delivered'), isPaused: s => this.roster.marks[s.task]?.paused ?? false,
        again: (at, s, say) => void this.due.push({ at, s, say }),
      },
    });
    this.handoffs = new Handoffs({
      config: o.config, journal: this.journal, leads: this.leads, now: this.now, clock: this.clock, log: o.log, sight: {
        say: (c, s) => (c.seq > 0 ? this.follow(c, s) : this.openOf(s).some(other => WHEN[other.kind] === 'process') ? undefined : this.speak(c, s)),
        rouse: (s, by) => this.rouse(s, by), beside: s => this.elsewhere(s.stage, s.id),
        quit: (s, anew) => {
          this.openings.delete(s.id);
          return this.quit(s, anew);
        },
        fileOf: this.fileOf, openOf: this.openOf, isHalfOpen: s => this.halfOpen.has(s.id), conclude: (c, b) => this.conclude(c, b),
        brief: (c, text) => {
          this.tracks.delete(c.digest);
          if (text === undefined) this.briefs.delete(c.digest);
          else this.briefs.set(c.digest, text);
        },
        newId: () => this.newId(),
        missing: h => (Object.hasOwn(o.config.accounts, h.account) ? [h.old.id, h.next].map(id => this.leads.byId(id)).map(s => s && this.missing(s)).find(Boolean) : 'account'),
      },
    });
    // It was to be stopped, and still runs: what it was put away for has to be so once more, as this process sees it.
    const running = this.roster.sessions.filter(s => s.archived && s.run?.ready && this.isAlive(s));
    for (const s of this.roster.sessions) {
      // One that is put away is only kept. It keeps no account and no workspace in the config.
      if (this.missing(s) && (!s.archived || running.includes(s))) throw new Error(`the roster has the session ${nameOf(s)} of account ${s.account} and workspace ${s.workspace}, and the config does not have both`);
    }
    for (const s of this.leads.sessions) {
      const missing = this.missing(s);
      if (!missing) continue;
      if (s.run && this.isAlive(s)) throw new Error(`the session ${nameOf(s)} leads ${s.stage} in account ${s.account} and workspace ${s.workspace}, and runs, and the config does not have that ${missing}`);
      // It has stopped, and is kept to be looked at: it cannot be opened, and keeps nothing else from going on.
      o.log?.(`the config does not have the ${missing} of ${nameOf(s)}, which has led ${s.stage}`);
    }
    if (this.roster.journal && !this.journal.has(this.roster.journal)) {
      for (const { digest } of this.journal.open()) this.journal.write({ what: 'result', digest, state: 'unknown' });
      this.roster.save();
    }
    for (const { number } of this.talk.replies) {
      const c = this.commandOf(number), s = this.own.find(s => s.id === c?.session);
      if (!c || c.reason === 'replied') continue;
      if (c.kind === 'handoff') {
        this.handoffs.replied(c);
        continue;
      }
      if (s && !this.missing(s)) this.arrived(c, s);
      this.result(c, REPLIED);
    }
    this.handoffs.resume();
    this.inherited = new Set(this.journal.open().map(c => c.digest));
    this.halfOpen = new Set(this.own.filter(s => s.run ? !s.run.ready : s.version === undefined).map(s => s.id));
    for (const s of running) s.archived = undefined;
    if (running.length > 0) this.roster.save();
    this.antigravity = new Antigravity({
      state: o.config.state, config: o.config.antigravity, app: o.app, journal: this.journal, now: this.now, clock: this.clock, write: o.write, briefs: this.briefs, result: (c, b) => this.result(c, b),
      titleOf: task => titleOf(task, o.config.titlePrefix), claudeOf: this.claudeOf, stoppedAt: this.stoppedAt, isPaused: task => this.roster.marks[task]?.paused ?? false, known: task => this.known(task), isTaken: this.isTaken,
      restartOf: s => this.restartOf(s), log: o.log,
    });
  }

  close(): void {
    for (const { channel } of this.links.values()) channel.close();
    this.journal.close();
  }

  // What the verifier asks.

  async handle(request: unknown): Promise<SyncAnswer | DoAnswer | AnswersAnswer | Refusal> {
    const r = readRequest(request);
    if (typeof r === 'string') return { ok: false, code: 'bad-request', reason: r };
    if (r.op === 'answers') return { ok: true, answers: this.questions.give(r.answers) };
    return r.op === 'sync' ? this.sync(r) : this.take(r);
  }

  /** All that it has opened. */
  private get own(): Own[] {
    return [...this.roster.sessions, ...this.leads.sessions];
  }
  private save = (s: Own): void => (isLead(s) ? this.leads : this.roster).save();

  private sync(r: Request & { op: 'sync' }): SyncAnswer {
    this.facts = r.tasks;
    for (const [task, m] of Object.entries(this.roster.marks)) {
      if (!m.paused || r.tasks[task]?.state !== 'complete') continue;
      m.paused = false;
      this.roster.save();
    }
    const { digests, commands } = this.journal, latest = new Map([...commands.values()].map((c, i) => [c.session, i])), rank = (s: Session) => latest.get(s.id) ?? -1;
    if (r.talk) this.talk.drop(r.talk);
    if (r.notices) this.notices.taken(r.notices);
    const talk = r.talk ? this.talk.replies.slice(0, AT_ONCE) : [];
    const done = r.done.flatMap(d => commands.get(d) ?? []);
    for (const c of done) if (isOpen(c) && c.state !== 'received') this.result(c, { state: 'done' });
    this.antigravity.done(done.map(c => c.number));
    this.survey();
    // Looked for each time: of those that it names here the verifier asks the ledger before it hands a start over.
    const others = this.lookAround(), paused = Object.keys(this.roster.marks).filter(t => this.roster.marks[t].paused);
    return {
      ok: true, process: this.process,
      journal: { ...this.journal.place, ...(r.line === undefined ? {} : { line: digests[r.line - 1] ?? null }) },
      sessions: [...this.roster.sessions].sort((a, b) => rank(b) - rank(a)).map(s => this.report(s)),
      paused, tasks: [...new Set([...this.roster.sessions.filter(s => !s.archived).map(s => s.task), ...paused, ...others.sessions.flatMap(tasksOf), ...this.antigravity.sessions.filter(s => !s.archived).map(s => s.task)])],
      seats: others.unread.length > 0 ? { unread: others.unread } : this.seats(others), memory: this.memory!.is,
      commands: Object.fromEntries(r.commands.map(d => [d, commands.has(d) ? { ...became(commands.get(d)!), ...((this.tracks.get(d)?.over || this.antigravity.isOver(commands.get(d)!)) && { over: true as const }) } : { state: 'none' as const }])),
      ...(r.talk && { talk }), ...(r.notices && { notices: this.notices.report(Math.min(AT_ONCE - talk.length, NOTICES_AT_ONCE)) }),
      ...(r.antigravity && this.o.config.antigravity && { antigravity: this.antigravity.report() }),
      ...(r.leads && this.o.config.handoffs && { leads: this.handoffs.report(this.statusOf, this.actualOf) }),
    };
  }
  private actualOf = (s: Own): Tuning & { context: number | null } => {
    const { model, effort, ultracode, context } = this.actual.get(s.id) ?? { model: null, effort: null, ultracode: null, context: null };
    return { model, effort, ultracode, context };
  };

  private report(s: Session): SessionReport {
    const { context, ...actual } = this.actualOf(s), status = this.statusOf(s);
    return {
      session: nameOf(s), task: s.task, account: s.account, status, ...(context !== null && status !== 'other' && { context }), dialog: this.openings.get(s.id)?.unknown ?? false,
      asked: { model: s.model, effort: s.effort, ultracode: s.ultracode }, actual,
      otherVersion: s.version !== undefined && s.version !== DIALOGS_OF,
      oldChannel: this.hasOldChannel(s), ...(s.unwritten && !s.archived && shownOf(s.unwritten, this.o.config.ledger?.projects ?? [], this.now())),
      ...(!s.run && { ...(s.archived && { archived: s.archived }), ...(this.records.get(s.id)?.is === 'unread' && { record: 'unread' as const }) }),
    };
  }

  private async take(r: Request & { op: 'do' }): Promise<DoAnswer | Refusal> {
    let c: Signed, digest: string, number: string;
    try {
      c = readCommand(r.command);
      ({ digest, number } = await identify(c));
      if (!KINDS.includes(c.kind)) throw new CommandError(`${c.kind} is carried out by nobody yet`);
      if ((formOf(c)!.object === 'brief') !== (r.brief !== undefined) || (r.brief !== undefined && (await briefDigest(r.brief)) !== c.object)) throw new CommandError('the brief is not the one that was signed');
    } catch (e) {
      return { ok: false, code: 'bad-request', reason: (e as Error).message };
    }
    // From here to the answer nothing else happens.
    const known = this.journal.commands.get(digest);
    if (known && known.state !== 'not-sent') return { ok: true, ...became(known) };
    if (r.process !== this.process || this.clock() > r.until) return { ok: false, code: 'late' };
    const j = c.kind === 'handoff' ? this.judgeHandoff(c, digest, number) : this.antigravity.judge(c) ?? this.judge(c);
    if ('why' in j) return { ok: false, code: 'wait', ...j };
    if ('handover' in j) this.handoffs.begin(j.handover);
    // A stage stands where the task of others does: what is signed to stop its session is found by that, and a launcher from before this can read it.
    const of = 'session' in j ? { id: j.session.id, task: keyOf(j.session) } : 'conversation' in j ? j.conversation : 'handover' in j ? { id: j.handover.old.id, task: j.handover.stage } : undefined;
    this.journal.write({ what: 'received', digest, number, kind: c.kind, signed: c.at, ...(of ? { session: of.id, task: of.task } : 'gone' in j && { session: j.gone.session, task: j.gone.task }) });
    const command = this.journal.commands.get(digest)!;
    if ('handover' in j) {
      this.handoffs.begun(command);
      this.roster.save();
      this.tick();
    } else if ('conversation' in j) {
      if (r.brief !== undefined) this.briefs.set(digest, r.brief);
      this.antigravity.take(j.conversation, command);
      this.roster.save();
      this.tick();
    } else if ('became' in j) this.result(command, j.became);
    else if ('session' in j) {
      const text = c.kind === 'message' ? (c.body.text as string) : r.brief;
      if (text !== undefined) this.briefs.set(digest, text);
      if (c.kind === 'dispatch' && !isLead(j.session)) {
        // One that is there already gets what was signed when it is opened next; until then the site shows both.
        const { model = j.session.model, effort = j.session.effort } = c.body as { model?: string; effort?: string };
        Object.assign(j.session, { model, effort });
        if (!this.roster.sessions.includes(j.session)) this.roster.sessions.push(j.session);
      }
      this.roster.save();
      this.tick();
    } else if ('reason' in j) this.result(command, { state: 'not-done', ...j });
    else {
      if ('lifts' in j) this.mark(command, j.lifts);
      this.result(command, { state: 'done' });
    }
    return { ok: true, ...became(command) };
  }

  /**
   * The session a command is for; or that there is nothing more to do than to note it, for its session is gone (`gone` is a
   * command it had) or it only `lifts` the mark of a task without one; or why it ends here; or why it stays in the verifier's queue.
   */
  private judge(c: Signed): { session: Own } | { gone: Command } | { lifts: string } | { reason: Reason; detail?: string } | { why: Why; detail?: string } {
    const { roster, o: { config } } = this, when = WHEN[c.kind];
    if (getsOld(c.kind) && this.now() - Date.parse(c.at) > FRESH_MS) return { reason: 'too-late' };
    if (c.kind === 'advance' && c.body.action === 'start') return { reason: 'no-account' };
    const found: Own[] = c.target.session === undefined ? roster.sessions.filter(s => s.task === c.target.task) : this.own.filter(s => nameOf(s) === c.target.session), s = found[0];
    const mark = c.target.task === undefined ? undefined : roster.marks[c.target.task];
    if (c.kind === 'dispatch') {
      const { workspace, model = config.defaults.model, effort = config.defaults.effort } = c.body as { workspace: string; model?: string; effort?: string };
      const other = !config.accounts[c.account!] || config.seats.closed.includes(c.account!) ? 'account' : !Object.hasOwn(config.workspaces, workspace) ? 'workspace' : !config.models.includes(model) ? 'model' : !config.efforts.includes(effort) ? 'effort' : undefined;
      if (other) return { reason: 'not-allowed', detail: other };
      if (s && s.account !== c.account) return { reason: 'elsewhere', detail: String(s.account) };
      if (s && s.workspace !== workspace) return { reason: 'not-allowed', detail: 'workspace' };
      if (!s) {
        if (c.at <= this.stoppedAt(c.target.task!)) return { reason: 'session-stopped' };
        const other = this.elsewhere(c.target.task!);
        if (other) return { reason: 'elsewhere', detail: other };
        if (mark?.paused) return { why: 'paused' };
        const full = whatIsFull(this.seats(this.others!), c.account!);
        if (full) return { reason: 'full', detail: full };
        return { session: { id: this.newId(), task: c.target.task!, account: c.account!, workspace, model, effort, ultracode: config.defaults.ultracode } };
      }
    }
    if (when === 'now') {
      if (mark && c.at < mark.at) return { reason: 'superseded' };
      if (c.kind === 'resume' ? !mark?.paused : this.facts[c.target.task!]?.state === 'complete') return { reason: 'premise' };
      if (!s && c.kind === 'resume') return { lifts: c.target.task! };
    }
    if (!s) {
      const gone = c.kind === 'stop' && [...this.journal.commands.values()].find(o => o.session?.slice(0, 8) === c.target.session);
      return gone ? { gone } : { reason: 'not-mine' };
    }
    if (found.length > 1) return { reason: 'not-mine', detail: 'ambiguous' };
    if (c.kind !== 'stop' && c.at <= this.stoppedAt(keyOf(s))) return { reason: 'session-stopped' };
    if (when === 'process' && !this.isMine(s)) return { reason: 'not-mine' };
    // A restart would be too old before the handing over is at its end, and a message would open one of the two sessions in the middle of it.
    if (isLead(s) && c.kind === 'restart' && this.handoffs.isUnderWay(s.stage)) return { reason: 'handing' };
    if (isLead(s) && c.kind === 'message' && this.handoffs.isBetween(s.stage)) return { why: 'handing' };
    if ((when === 'now' || when === 'soon') && this.statusOf(s) === 'other') return { why: 'other' };
    if (when === 'idle') {
      if (mark?.paused) return { why: 'paused' };
      if (this.openOf(s).some(o => !this.tracks.get(o.digest)?.over)) return { why: 'in-hand' };
      const status = this.statusOf(s);
      // A notice has no command of its own to wait for, nor has an answer: that would come into its turn.
      if (s.run && this.holds(s)) return { why: 'busy' };
      if (status !== 'stopped' && status !== 'lost' && status !== 'idle' && status !== 'shell') return { why: status };
    }
    const other = s.run || (when !== 'idle' && when !== 'soon') ? undefined : this.elsewhere(keyOf(s), s.id);
    return other ? { reason: 'elsewhere', detail: other } : { session: s };
  }

  private judgeHandoff({ at, target: { stage, session }, account }: Signed, digest: string, number: string): ReturnType<Handoffs['judge']> {
    const { config, installed } = this.o;
    // By its name alone its session is known in the accounts, so a stage that cannot be read back from one has no such session.
    if (stageIn(sessionNameOf(stage!)) !== stage) return { reason: 'not-allowed', detail: 'stage' };
    const isOfTask = this.roster.sessions.some(s => nameOf(s) === session) || this.antigravity.sessions.some(s => nameOf(s) === session);
    return this.handoffs.judge({ number, at, digest, stage: stage!, session: session!, account: account! }, isOfTask, this.stoppedAt(stage!), (old, workspace): Before => {
      const { sessions } = this.lookAround(), app = old ? undefined : sessions.find(o => o.id.startsWith(session!)), start = (pid: number) => this.o.host.start(pid);
      if (app) this.ofApp.set(session!, { pid: app.pid, start: start(app.pid) });
      // With another conversation in it by now it is no more that session's.
      const was = this.ofApp.get(session!), isClosing = !app && was?.start !== undefined && start(was.pid) === was.start && !sessions.some(o => o.pid === was.pid);
      const elsewhere = this.elsewhere(stage!, old?.id, false, app?.id);
      return {
        ...(app && { app: { ...app, stages: stagesOf(app, config.titlePrefix), tasks: tasksOf(app) } }), ...(elsewhere && { elsewhere }), isClosing,
        ...(!isMounted(config.workspaces[workspace]) ? { cannot: 'volume' as const } : notAsPackaged(installed) !== undefined && { cannot: 'files' as const }),
      };
    });
  }

  private holds = (s: Own): boolean => !isLead(s) && (this.notices.holds(s) || this.questions.holds(s));

  /** Whether a process is one of the roster's; what is in it may be another conversation since a /clear. */
  private isOurs = (pid: number, id: string): boolean => this.own.some(s => s.run && (s.run.pid === undefined ? s.id === id : s.run.pid === pid));

  /** Look at the sessions of all accounts now. */
  private lookAround = (): Others => (this.others = othersIn(this.o.config.accounts, pid => this.o.host.start(pid), this.isOurs));

  /**
   * The account where the task has a session that is not the roster's, or this conversation is in another process; or `unread-3`, one where
   * nobody can tell, but where only what is there counts (`there`). Of a stage, where any but this one that leads it is open, this launcher's too; `but`: not that one of the app.
   */
  private elsewhere(of: string, id?: string, there = false, but?: string): string | undefined {
    const { sessions, unread } = this.lookAround(), leads = (o: Others['sessions'][number]) => stagesOf(o, this.o.config.titlePrefix).includes(of);
    // What has led the stage is of it by whatever name it goes on; of one of the app only the first eight characters may be known.
    const all = this.leads.sessions.filter(s => s.stage === of), ids = all.flatMap(s => [s.id, s.from.id]);
    const other = all.find(s => s.run && s.id !== id) ?? sessions.find(o => o.id !== but && (o.id === id || ids.some(i => o.id.startsWith(i)) || tasksOf(o).includes(of) || leads(o)));
    return other ? String(other.account) : there || unread.length === 0 ? undefined : `unread-${unread[0]}`;
  }

  /** What the config does not have, of the two that a session was opened with. */
  private missing = ({ account, workspace }: Own): 'account' | 'workspace' | undefined =>
    !Object.hasOwn(this.o.config.accounts, account) ? 'account' : !Object.hasOwn(this.o.config.workspaces, workspace) ? 'workspace' : undefined;

  /** What the ledger says of a task, where it was asked within ten minutes; and that it is complete only by an event that its agent vouches for. */
  private known(task: string): TaskFact | undefined {
    const fact = this.facts[task];
    return fact?.read === undefined || this.clock() - fact.read > KNOWN_MS || (fact.state === 'complete' && fact.by === undefined) ? undefined : fact;
  }

  private seats = (others: Others) => countSeats(this.o.config, this.roster.sessions, others.sessions, this.facts);

  private newId(): string {
    for (;;) {
      const id = randomUUID();
      if (!this.isTaken(id.slice(0, 8)) && !this.antigravity.sessions.some(s => s.id.startsWith(id.slice(0, 8)))) return id;
    }
  }
  private isTaken = (name: string): boolean => this.own.some(s => nameOf(s) === name);

  /** The account of Claude Code that has a session of the task, whoever opened it; or `unread-3`. */
  private claudeOf = (task: string): string | undefined => {
    const own = this.roster.sessions.find(s => s.task === task);
    return own ? String(own.account) : this.elsewhere(task);
  };

  // What goes on by itself.

  /** Take everything as far as it can go now. What it throws ends the launcher (main.ts). */
  tick(): void {
    this.survey();
    for (const id of this.halfOpen) {
      const s = this.byId(id);
      // A stop of it goes first: what it was being opened for ends with that stop.
      if (s && (this.openOf(s).some(c => c.kind === 'stop') || this.quit(s) === 'going')) continue;
      this.halfOpen.delete(id);
      if (s && !s.run) this.forget(s);
    }
    for (const s of this.own) this.look(s);
    for (const s of this.own) this.hear(s);
    this.antigravity.tick();
    const open = this.journal.open().filter(c => !this.antigravity.has(c));
    for (const stops of [true, false]) for (const c of open) if ((c.kind === 'stop') === stops && isOpen(c)) this.step(c);
    // One that was begun to be opened for an answer, whatever became of that.
    for (const s of this.roster.sessions) {
      const now = this.openings.has(s.id) && this.openOf(s).length === 0 ? this.rouse(s, s.run?.by ?? '') : 'going';
      if (typeof now !== 'string') this.unopened.set(s.id, { at: this.clock(), why: now.became });
    }
    for (const s of this.own) this.introduce(s);
    // After the commands: what the owner has signed is first in its session.
    this.questions.tick();
    this.sayAgain();
    this.notices.tick();
    for (const s of this.roster.sessions) this.heed(s);
    for (const s of this.own) if (s.run?.ready) this.readBack(s);
    for (const s of this.roster.sessions) this.putAway(s);
  }

  /** Tell a channel server whose it is and where its events go, before it is given any to write. One from before its session could ask anything would end the connection for it. */
  private introduce(s: Own): void {
    const channel = this.links.get(s.id)?.channel;
    if (!channel?.state?.calls || this.introduced.has(channel)) return;
    this.introduced.add(channel);
    channel.tell(isLead(s) ? { op: 'leads', stage: s.stage } : { op: 'task', task: s.task, ...(this.ledger && { ledger: this.ledger }) });
  }

  /** Keep what the session reported and the ledger does not have; of that, what waits in the ledger agent's queue, or may, a server that came later is told to ask after. */
  private heed(s: Session): void {
    const channel = this.links.get(s.id)?.channel, wrote = channel?.state?.wrote;
    if (!channel || !wrote) return;
    if (!this.heard.has(channel)) this.heard.set(channel, new Map());
    const heard = this.heard.get(channel)!, projects = this.o.config.ledger?.projects ?? [], stands = (w: Wrote) => `${w.written.is} ${w.rejected.length}`;
    const reports = Object.entries(wrote).filter(([, w]) => w.draft && stageOf(w.draft, projects)), news = reports.filter(([id, w]) => heard.get(id) !== stands(w));
    for (const id of heard.keys()) if (!wrote[id] && heard.get(id) !== 'asked after') heard.delete(id);
    for (const [id, w] of news) {
      const { batch, phase, round, edge } = stageOf(w.draft!, projects)!;
      heard.set(id, stands(w));
      this.o.log?.(`${s.task} batch ${[batch, phase, round, edge].filter(x => x !== undefined).join(' ')}, event ${id}: ${becameOf(w)}`);
    }
    if (news.length > 0) {
      const now = unwrittenOf(s.unwritten, reports.map(([, w]) => w), this.now());
      if (JSON.stringify(now) !== JSON.stringify(s.unwritten)) {
        s.unwritten = now;
        this.roster.save();
      }
    }
    for (const { draft, written } of s.unwritten?.reports ?? []) {
      if ((written.is !== 'queued' && written.is !== 'unknown') || wrote[draft.id] || heard.has(draft.id)) continue;
      heard.set(draft.id, 'asked after');
      channel.tell({ op: 'write', draft, waits: true });
    }
  }

  /** Read again what is only told, each in its time. */
  private survey(): void {
    const at = this.clock(), isDue = (last: { at: number } | undefined, ms: number) => !last || at - last.at >= ms;
    for (const s of this.own) {
      if (!s.run && s.version !== undefined && isDue(this.records.get(s.id), RECORD_MS)) this.records.set(s.id, { at, is: this.missing(s) === 'account' ? 'unread' : recordIs(this.accountOf(s), s.id) });
    }
    if (isDue(this.memory, MEMORY_MS)) this.memory = { at, is: memoryOf(this.o.host) };
  }

  /**
   * Put a session away whose task is closed (design rows 80 and 81): stopped as by a signed stop, kept in the roster, and without a seat.
   * Nobody signs for this. So the ledger has to say that the task is complete, by an event that its agent vouches for, and have been asked within
   * ten minutes; and the session has to have been idle for ten, as this process has seen it, with nothing written to its record. What
   * else it is, a command in the background and a state that cannot be read too, begins that time anew. One that the owner has opened
   * again runs on. Where nothing runs there is nothing to stop, and so nothing to wait for.
   */
  private putAway(s: Session): void {
    if (s.archived && this.endings.has(s.id)) {
      if (this.quit(s) !== 'stuck') return;
      s.archived = undefined;
      this.roster.save();
      return this.o.log?.(`${nameOf(s)} does not stop, and is not put away`);
    }
    const isFree = this.openOf(s).length === 0, fact = this.known(s.task), isDue = isFree && !s.archived && fact?.state === 'complete';
    if (!s.run) {
      this.resting.delete(s.id);
      if (isDue) this.archive(s, fact);
      return;
    }
    const clock = this.clock(), was = this.resting.get(s.id), file = isFree && this.statusOf(s) === 'idle' ? this.fileOf(s) : undefined;
    if (s.reopened || !file) return void this.resting.delete(s.id);
    // At work and idle again between two looks: its file has another time then.
    if (was?.since !== file.since) return void this.resting.set(s.id, { at: clock, since: file.since, size: this.written(s) });
    if (clock - was.at < PUT_AWAY_MS || !isDue) return;
    const isAsItWas = () => this.statusOf(s) === 'idle' && this.fileOf(s)?.since === was.since && this.written(s) === was.size;
    this.resting.delete(s.id);
    if (!isAsItWas()) return;
    this.archive(s, fact);
    // Once more, now that nothing else comes before its end: it may have been told something meanwhile.
    if (isAsItWas()) return void this.quit(s);
    s.archived = undefined;
    this.roster.save();
    this.o.log?.(`${nameOf(s)} is at work again, and is not put away`);
  }

  private archive(s: Session, { by, at }: TaskFact): void {
    this.journal.write({ what: 'archived', session: s.id, task: s.task, account: s.account, by: by!, read: at });
    s.archived = utc(this.now());
    this.roster.save();
    this.o.log?.(`${nameOf(s)} is put away: ${s.task} is closed by seq ${by}, read at ${at}`);
  }

  /** Whether the session's process is still there; and the connection to its channel server. */
  private look(s: Own): void {
    if (s.run?.pid === undefined) return;
    if (!this.isAlive(s)) {
      const opening = this.openings.get(s.id);
      if (opening) opening.failed ??= 'exited';
      this.over(s);
      // It could not be ended when it did not become ready.
      if (!opening && !this.openOf(s).some(c => WHEN[c.kind] === 'process')) this.forget(s);
      return;
    }
    const link = this.links.get(s.id);
    if (link && (!link.channel.closed || this.clock() - link.at < RETRY_MS)) return;
    if (existsSync(this.socketOf(s))) this.links.set(s.id, { channel: this.o.connect(this.socketOf(s), s.run.pid), at: this.clock() });
  }

  private byId = (id: string | undefined): Own | undefined => this.roster.byId(id) ?? this.leads.byId(id);

  private step(c: Command): void {
    if (c.kind === 'handoff') return this.handoffs.step(c);
    const s = this.byId(c.session), when = WHEN[c.kind];
    if (c.state !== 'received') return this.follow(c, s);
    if ((when === 'idle' || when === 'soon') && !this.briefs.has(c.digest)) {
      if (!s || !this.halfOpen.has(s.id)) this.result(c, { state: 'not-sent' });
      return;
    }
    // The launcher was stopped between its two lines of a command that has no session, or none any more.
    if (!s) return this.result(c, { state: c.kind === 'stop' ? 'done' : 'unknown' });
    if (this.halfOpen.has(s.id) && c.kind !== 'stop') return;
    // So it is put away, and there is nothing to open it with.
    const missing = this.missing(s);
    if (missing && c.kind !== 'stop') return this.result(c, { state: 'not-done', reason: 'not-allowed', detail: missing });
    // Looked at when it came, and again by a launcher that goes on with it.
    if (when === 'process' && !this.begun.has(c.digest) && !this.isMine(s)) return this.result(c, { state: 'not-done', reason: 'not-mine' });
    if (c.kind === 'stop') return this.stop(c, s);
    // It opens the session only once no stop is under way: that one would stop it again.
    if (c.kind === 'restart') return this.openOf(s).some(o => o.kind === 'stop') ? undefined : this.restart(c, s);
    if (when === 'now') {
      if (!this.isLastWord(c, s)) return this.result(c, { state: 'not-done', reason: 'superseded' });
      this.mark(c, keyOf(s));
    }
    if (this.openOf(s).some(o => WHEN[o.kind] === 'process')) return;
    if (c.kind === 'pause' && !s.run) return this.result(c, { state: 'done' }); // nothing runs that could be told
    this.speak(c, s);
  }

  private stop(c: Command, s: Own): void {
    const stopped: Became = { state: 'not-done', reason: 'session-stopped' }, until = Date.parse(c.at) + SLACK_MS;
    // What was signed after it has opened the session again.
    if (!this.begun.has(c.digest) && s.run && Date.parse(this.journal.commands.get(s.run.by)?.at ?? c.at) > until) return this.result(c, { state: 'not-done', reason: 'superseded' });
    // Of one that the site shows as `lost`, and that is so still, this is the way to have its seat back.
    const lost = this.statusOf(s) === 'lost' && this.lostAt(s) === 'record';
    this.takeOver(c, s, (o, before) => (o.kind === 'stop' || !(before || o.at <= c.at) ? undefined : o.kind === 'pause' ? this.unsaid(o, s) : stopped));
    const now = this.quit(s);
    if (now === 'going') return;
    this.result(c, now === 'gone' ? { state: 'done' } : { state: 'not-followed', reason: 'still-running' });
    if (now === 'gone') this.forget(s, lost);
  }

  private restart(c: Command, s: Own): void {
    if (!this.begun.has(c.digest)) {
      // Before it is stopped: where it could not be opened again it stays as it is. If it does not run, the process before this one may have stopped it.
      const again = this.inherited.has(c.digest) && !s.run, other = this.elsewhere(keyOf(s), s.id, again), lost = s.version === undefined ? undefined : this.lostAt(s);
      if (other ?? lost) return this.result(c, { state: again ? 'not-followed' : 'not-done', reason: other ? 'elsewhere' : 'not-opened', detail: other ?? lost });
    }
    this.takeOver(c, s, (o, before) => (WHEN[o.kind] === 'idle' || WHEN[o.kind] === 'soon' ? { state: 'not-sent' } : o.kind === 'restart' && before ? { state: 'not-done', reason: 'superseded' } : undefined));
    if (s.run && s.run.by !== c.digest) {
      const now = this.quit(s);
      if (now === 'going') return;
      if (now === 'stuck') return this.result(c, { state: 'not-followed', reason: 'still-running' });
    }
    if (s.version === undefined || (!s.run && !this.openings.has(s.id) && this.inherited.has(c.digest) && this.now() - Date.parse(c.at) > FRESH_MS)) {
      this.result(c, { state: 'not-followed', reason: 'not-resumed' });
      return this.forget(s);
    }
    this.speak(c, s);
  }

  /** The first step of a stop or a restart: what the session was being opened for is over, and `ends` says what becomes of the commands that wait there to be sent, by whether they came before it. */
  private takeOver(c: Command, s: Own, ends: (o: Command, before: boolean) => Became | undefined): void {
    if (this.begun.has(c.digest)) return;
    this.begun.add(c.digest);
    this.openings.delete(s.id);
    if (this.endings.get(s.id)?.stuck) this.endings.delete(s.id);
    let before = true;
    for (const o of this.openOf(s)) {
      if (o === c) before = false;
      const end = o === c || o.state !== 'received' ? undefined : ends(o, before);
      if (end) this.result(o, end);
    }
  }

  /** Why it cannot be opened again: what was said in it is not there, or cannot be read. */
  private lostAt(s: Own): Step | undefined {
    const is = recordIs(this.accountOf(s), s.id);
    return is === 'there' ? undefined : is === 'gone' ? 'record' : 'record-unread';
  }

  /** The session is gone. If it never was ready, or its record is `lost`, nothing is left of it, and what was still to be said there ends so. */
  private forget(s: Own, lost = false): void {
    if (s.version !== undefined && !lost) return;
    for (const o of this.openOf(s)) {
      if (o.state !== 'received' || WHEN[o.kind] === 'idle') continue;
      this.result(o, o.kind === 'stop' ? { state: 'done' } : o.kind === 'restart' ? { state: 'not-followed', reason: 'not-resumed' } : WHEN[o.kind] === 'soon' ? { state: 'not-sent' } : this.unsaid(o, s));
    }
    // Should that have been wrong, a person can go on with it by these.
    if (lost) this.journal.write({ what: 'dropped', session: s.id, task: keyOf(s), account: s.account });
    if (isLead(s)) this.leads.remove(s);
    else this.roster.remove(s);
  }

  /** What becomes of 先停一下 or 继续 when nothing runs that could be told: the mark is all there is to do. */
  private unsaid(c: Command, s: Own): Became {
    if (!this.isLastWord(c, s)) return { state: 'not-done', reason: 'superseded' };
    this.mark(c, keyOf(s));
    return { state: 'done' };
  }

  /** When the last 停止 of a task's session was signed, or of one that leads this stage: nothing signed by then opens one or is sent there, whether that session is still in the roster or not. */
  private stoppedAt = (task: string, session?: string): string =>
    [...this.journal.commands.values()].filter(c => c.kind === 'stop' && c.task === task && (session === undefined || c.session === session) && c.reason !== 'not-mine').reduce((last, c) => (c.at > last ? c.at : last), '');

  /** Whether no 先停一下 or 继续 has come after this one. */
  private isLastWord = (c: Command, s: Own): boolean => this.openOf(s).findLast(o => WHEN[o.kind] === 'now') === c;

  private mark(c: Command, task: string): void {
    if (this.roster.marks[task]?.number === c.number) return;
    this.roster.marks[task] = { paused: c.kind === 'pause', number: c.number, at: c.at };
    this.roster.save();
  }

  /** Say the command in its session, which is opened first when it is stopped. */
  private speak(c: Command, s: Own): void {
    const now = this.rouse(s, c.digest, c.kind === 'restart');
    if (now === 'going') return;
    if (now !== 'ready') {
      this.result(c, now.became);
      return now.isGone ? this.forget(s) : undefined;
    }
    // A message is said all the same: he may be asking where it stopped.
    const when = WHEN[c.kind], file = this.fileOf(s);
    if (when === 'idle' && this.roster.marks[keyOf(s)]?.paused) return this.result(c, { state: 'not-sent' });
    if (!file) return;
    if (file.id !== s.id) return this.result(c, when === 'idle' || when === 'soon' ? { state: 'not-sent' } : { state: 'not-done', reason: 'cleared' });
    if (when !== 'now' && when !== 'soon' && !atRest(file)) return;
    if (when === 'idle' && this.holds(s)) return;
    if (c.kind === 'message' && this.hasOldChannel(s)) return this.result(c, { state: 'not-done', reason: 'old-channel' });
    // The next command ends one whose session has only a command in the background left. A message ends none, for he may be asking how that one
    // goes, and none ends a message.
    for (const o of this.openOf(s)) if (when === 'idle' && WHEN[o.kind] !== 'soon' && this.tracks.get(o.digest)?.over) this.result(o, { state: 'no-report' });
    this.send(c, s);
  }

  /**
   * Have a session run and be ready for a word, one step further each time; or why it cannot be, and whether nothing of it runs then. `by`: the digest of what it is
   * opened for; `isRestart`: it was stopped for that.
   */
  private rouse(s: Own, by: string, isRestart = false): 'ready' | 'going' | { became: Became; isGone: boolean } {
    const opening = this.openings.get(s.id);
    if (opening?.failed !== undefined) {
      const now = this.quit(s);
      if (now === 'going') return now;
      this.openings.delete(s.id);
      return { became: { state: 'not-done', reason: 'not-opened', detail: opening.failed }, isGone: now === 'gone' };
    }
    if (!s.run) return this.open(s, by, isRestart);
    if (s.run.ready) return 'ready';
    // It did not become ready and does not end; another stop may try again.
    if (!opening) return { became: { state: 'not-done', reason: 'still-running' }, isGone: false };
    const late = this.clock() - opening.since >= READY_MS, at = this.standsAt(s, opening, late);
    if (typeof at === 'string') {
      if (late) opening.failed = at;
      return 'going';
    }
    s.run.ready = true;
    s.version = at.version;
    if (!isLead(s) && s.archived) [s.archived, s.reopened] = [undefined, true];
    this.save(s);
    this.openings.delete(s.id);
    return 'ready';
  }

  private open(s: Own, by: string, isRestart: boolean): ReturnType<Launcher['rouse']> {
    // A restart has stopped it by now: only what is there keeps it from going on, not that something cannot be read. Of a stage that does too, for there is never to be a second one.
    const other = this.elsewhere(keyOf(s), s.id, isRestart && !isLead(s));
    if (other) return { became: { state: isRestart ? 'not-followed' : 'not-done', reason: 'elsewhere', detail: other }, isGone: true };
    const { config, installed, host } = this.o, cwd = config.workspaces[s.workspace], status = this.statusFile(s);
    const opening: Opening = { since: this.clock(), pressed: new Set(), unknown: false };
    this.openings.set(s.id, opening);
    opening.failed = !isMounted(cwd) ? ('volume' satisfies Step) : (s.version === undefined ? undefined : this.lostAt(s)) ?? notAsPackaged(installed);
    if (opening.failed !== undefined) return 'going';
    s.run = { by, ready: false };
    // What it does from now on the note that it has left does not have.
    if (isLead(s)) delete s.kept;
    this.save(s);
    try {
      s.run.pid = host.open(nameOf(s), cwd, openingOf({
        ...s, title: titleOf(keyOf(s), config.titlePrefix), resume: s.version !== undefined, cwd, account: config.accounts[s.account], channel: this.socketOf(s), status,
      }, config, installed.lib));
    } catch (e) {
      this.o.log?.(`tmux opens no session: ${String((e as { stderr?: unknown }).stderr ?? '').trim()}`);
      opening.failed = 'tmux' satisfies Step;
      return 'going';
    }
    s.run.start = host.start(s.run.pid);
    this.save(s);
    return 'going';
  }

  /** What an opening waits for; the session's file when all three signs of design row 23 are there. The key of a dialog on the list is pressed here, and nowhere else. */
  private standsAt(s: Own, opening: Opening, late: boolean): Step | SessionFile {
    const screen = this.o.host.screen(nameOf(s));
    // What still has no line to write in when the time is over stands at something that does not look like a dialog.
    const dialog = dialogOn(screen) ?? (late && screen.trim() !== '' && !hasInput(screen) ? 'unknown' : undefined);
    opening.unknown = dialog === 'unknown';
    if (dialog !== undefined) {
      if (dialog !== 'unknown' && !opening.pressed.has(dialog)) {
        opening.pressed.add(dialog);
        this.o.host.press(nameOf(s), dialog.key);
      }
      return 'dialog';
    }
    const channel = this.stateOf(s), file = this.fileOf(s);
    return !channel ? 'channel' : !channel.listed ? 'tools' : file?.id !== s.id || !atRest(file) ? 'status' : file;
  }

  private send(c: Command, s: Own): void {
    if (!this.stateOf(s)) return; // its channel server is not there just now
    const from = this.written(s), seq = c.seq + 1, before = this.stateOf(s)!.results[c.number], { read, arrivals } = this.tracks.get(c.digest) ?? { read: from, arrivals: [] };
    if (c.kind === 'handoff') this.handoffs.toBeSent(c);
    this.journal.write({ what: 'sending', digest: c.digest, seq, from, ...(WHEN[c.kind] === 'now' && before === '停住了' && { stuck: true }) });
    this.roster.save();
    this.tracks.set(c.digest, { read, arrivals, since: this.clock(), before });
    // That one is done is the last that is heard of it, and here it may not be: it is asked anew. A channel server from before that would hang up.
    if ((c.kind === 'handoff' || (c.kind === 'pause' && !this.hasOldChannel(s))) && seq > 1) this.links.get(s.id)!.channel.tell({ op: 'anew', number: c.number });
    this.links.get(s.id)!.channel.send({ op: 'send', kind: c.kind === 'restart' ? 'dispatcher' : 'owner-command', number: c.number, seq, text: this.textOf(c, s) });
  }

  private textOf(c: Command, s: Own): string {
    const given = this.briefs.get(c.digest);
    if (isLead(s)) {
      // One that runs on knows how it stands. One that was opened for this may have been asleep for days, and another one may have led its stage.
      const stands = s.run?.by === c.digest ? this.handoffs.standsOf(s) : undefined;
      return c.kind === 'message' ? `${messageSaid(c.at, undefined, stands)}\n\n${quoted(given!)}` : given ?? stands ?? SAID.restart;
    }
    if (c.kind === 'message') return `${messageSaid(c.at, this.standingOf(s))}\n\n${quoted(given!)}`;
    return given ?? SAID[c.kind === 'restart' ? this.restartOf(s) : (c.kind as 'pause' | 'resume')];
  }

  /** Which words a session is restarted with: it goes on by itself only where its task is known to be open. */
  private restartOf(s: Pick<Session, 'task' | 'reopened'>): keyof typeof SAID {
    const state = this.known(s.task)?.state;
    if (this.roster.marks[s.task]?.paused) return 'restartPaused';
    return state === 'open' ? 'restart' : state === 'complete' || s.reopened ? 'reopened' : 'restartUnknown';
  }

  /** What a session is to know of its task with a message. */
  private standingOf(s: Session): 'paused' | 'closed' | undefined {
    const state = this.facts[s.task]?.state;
    return this.roster.marks[s.task]?.paused ? 'paused' : state === 'complete' || state === 'cancelled' || s.reopened ? 'closed' : undefined;
  }

  /** Where a notice to the session of a task can go now (notices.ts, `Sight`). It opens none, and waits only for one that a command has opened. */
  private reach = (task: string): Session | 'coming' | 'unread' | Left => {
    if (this.antigravity.hasTask(task)) return 'app';
    const s = this.roster.sessions.find(s => s.task === task), state = this.facts[task]?.state;
    if (state === 'complete' || state === 'cancelled' || s?.archived || s?.reopened) return 'closed';
    if (this.roster.marks[task]?.paused) return 'paused';
    if (!s) return 'no-session';
    const opening = this.openings.get(s.id);
    if (opening?.failed !== undefined) return this.clock() - opening.since >= READY_MS ? 'not-ready' : 'stopped';
    const open = this.openOf(s), isStopped = !s.run || this.endings.has(s.id);
    if (isStopped) return open.some(c => c.kind === 'stop') || !open.some(c => c.kind === 'restart' || WHEN[c.kind] === 'idle' || WHEN[c.kind] === 'soon') ? 'stopped' : 'coming';
    const status = this.statusOf(s);
    if (status === 'opening') return 'coming';
    if (status === 'other') return 'other';
    if (this.hasOldChannel(s)) return 'old-channel';
    if (status === 'unread') return 'unread';
    return atRest(this.fileOf(s)) && open.some(c => c.state === 'received' || c.state === 'sending') ? 'coming' : s;
  };

  /**
   * What is in the way of the owner's answer to a question of this session (questions.ts, `AnswerSight`). That has no time limit, and goes to a session that is told to pause as to any
   * other. One that the owner has stopped stays so until he opens it again, and one that has outlived that is told nothing either until he has something said there; one that has ended by
   * itself, as when the Mac was started anew, is opened for it.
   */
  private hinders = (s: Session, by: string): Became | undefined => {
    const waits = ({ reason, detail }: Omit<Became, 'state'>): Became => ({ state: 'received', reason, ...(detail !== undefined && { detail }) });
    const state = this.facts[s.task]?.state, open = this.openOf(s), ending = this.endings.get(s.id);
    if (s.archived || (!s.reopened && (state === 'complete' || state === 'cancelled'))) return { state: 'not-done', reason: 'closed' };
    if (this.isStopped(s)) return waits({ reason: 'session-stopped', ...(s.run?.ready && !open.some(c => c.kind === 'stop') && { detail: 'still-running' }) });
    if (!s.run?.ready || (ending && !ending.stuck)) {
      if (open.length > 0 || this.openings.has(s.id) || this.halfOpen.has(s.id)) return waits({ reason: 'opening' });
      if (s.run) return waits({ reason: 'still-running' });
      if (this.lostAt(s) === 'record') return { state: 'not-done', reason: 'not-opened', detail: 'record' };
      const last = this.unopened.get(s.id);
      if (last && this.clock() - last.at < AGAIN_MS) return waits(last.why);
      const now = this.rouse(s, by);
      if (typeof now === 'string') return waits({ reason: 'opening' });
      this.unopened.set(s.id, { at: this.clock(), why: now.became });
      return waits(now.became);
    }
    const file = this.fileOf(s);
    if (!file || !this.stateOf(s)) return waits({ reason: 'unread' });
    return file.id === s.id ? undefined : { state: 'not-done', reason: 'cleared' };
  };
  /** Whether the last that the journal has of the session is a stop, one that it has outlived too, and it was not opened since: nothing was said in it then. */
  private isStopped = (s: Session): boolean => {
    const last = [...this.journal.commands.values()].findLast(c => c.session === s.id && (c.seq > 0 || (c.kind === 'stop' && c.state !== 'not-done')));
    return last?.kind === 'stop' && (last.state !== 'done' || !s.run);
  };

  /** Take what a session answers to the owner's messages, and say so once it is on the disk. */
  private hear(s: Own): void {
    for (const [number, text] of Object.entries(this.stateOf(s)?.replies ?? {})) {
      const c = this.commandOf(number), isHandoff = c?.kind === 'handoff', isItsOwn = isHandoff ? this.handoffs.takesReply(c, s) : c?.kind === 'message' && c.session === s.id && c.seq > 0;
      const why = !isItsOwn ? 'not-a-message' : (isHandoff ? this.handoffs.hasReplied(c) : c!.reason === 'replied') ? 'again' : unfit(text, REPLY);
      if (why === undefined) {
        if (!isHandoff) this.arrived(c!, s);
        this.talk.add({ number, text });
        // What a session says of each step of its taking over is no end of that.
        if (isHandoff) this.handoffs.replied(c);
        else this.result(c!, REPLIED);
      }
      this.links.get(s.id)!.channel.heard(number, why);
    }
  }

  /** When and how a command came into the session that was sent, the last time that it was, as far as its record says it now. */
  private arrived(c: Command, s: Own): Arrival | undefined {
    if (!this.tracks.has(c.digest)) this.tracks.set(c.digest, { read: c.from, arrivals: [], since: this.clock(), unsure: true });
    const track = this.tracks.get(c.digest)!, { arrivals } = track, when = WHEN[c.kind], file = this.fileOf(s), last = () => arrivals.find(a => a.seq === c.seq);
    const record = last() && !isSaidAgain(c) ? undefined : recordOf(this.accountOf(s), s.id);
    if (record !== undefined) readOn(record, c.number, track, this.clock(), when === 'soon' ? file : undefined); // that of another conversation ends the command (`follow`)
    // Whether the session did one of these is told by its last lines.
    if (record !== undefined && when === 'now' && file?.id === s.id && !isLate(track, file, this.now())) readOn(record, c.number, track, this.clock(), file);
    if (when === 'soon' && arrivals.length > 0) c.since ??= utc(arrivals[0].at);
    return last();
  }

  /** What became of a command that was sent. */
  private follow(c: Command, s: Own | undefined): void {
    // Nor is its record there to be read, where the config has the account of one that leads a stage no more.
    if (!s || this.missing(s)) return this.result(c, { state: 'unknown' });
    const arrival = this.arrived(c, s), track = this.tracks.get(c.digest)!, when = WHEN[c.kind], isAgain = isSaidAgain(c), channel = this.stateOf(s), reported = channel?.results[c.number];
    // What is said a second time was there the first time.
    const isThere = arrival !== undefined || (isAgain && c.seq > 1);
    if (isThere) c.state = 'delivered';
    const isMerged = this.isMerged(c), mayAgain = this.mayAgain(c);
    if (isAgain) c.detail = isMerged && mayAgain ? 'merged' : undefined;
    if (reported !== track.before) track.before = undefined;
    // 先停一下 is for the turns that come after: it is done once its own is over, whatever the session says of it there, unless that is that it did not do it.
    const isNoEnd = c.kind === 'pause' ? reported !== '没有做' : reported === '做了' && c.kind === 'handoff' && !this.handoffs.isDone(c, !isMerged && track.before === undefined);
    const said = isNoEnd ? undefined : reported;
    // That one was not done which came into another turn is as it has to be, and ends nothing.
    if (said !== undefined && (said === '做了' || (!isMerged && track.before === undefined))) return this.result(c, AFTER[said]);
    if (when === 'now' && !this.isLastWord(c, s)) return this.result(c, { state: 'no-report', reason: 'superseded' });
    // Each time that it came counts, and not the last alone: a launcher that was started again may have sent it once more into the turn that was its own. What was reported since is of that turn.
    if (when === 'now' && track.arrivals.some(a => a.begun && (c.kind === 'resume' || a.ended !== undefined))) return this.result(c, AFTER[track.before === undefined && said ? said : '做了']);
    if (arrival && c.kind === 'restart') return this.result(c, { state: 'done' });
    if (arrival?.how === 'merged' && when === 'idle') return this.result(c, { state: 'merged' });
    if (!s.run) return this.result(c, isThere ? { state: 'not-followed', reason: 'session-stopped' } : { state: 'unknown' });
    const file = this.fileOf(s), ending = this.endings.get(s.id);
    if (ending && !ending.stuck) return; // it is being stopped
    if (file && file.id !== s.id) return this.result(c, isThere ? { state: 'not-followed', reason: 'cleared' } : { state: 'unknown' });
    track.over = false;
    if (!file) return;
    const isAtRest = atRest(file), rested = isAtRest && this.now() - file.since >= REST_MS && this.clock() - track.since >= REST_MS;
    // Where the record is not there any more nobody reads that the turn has ended: then it has, once the session was at rest for ten seconds.
    if (isAgain && arrival && arrival.ended === undefined && rested && recordOf(this.accountOf(s), s.id) === undefined) arrival.ended = this.clock();
    // While the turn that it came into goes on it is not said again, however long that is: it would come into the same one.
    if (isAgain && arrival && arrival.ended === undefined) return isMerged && !mayAgain ? this.unanswered(c, s, file, rested) : undefined;
    // In another's nothing tells whether it was done. In its own it may have begun what goes on in the background, and has some time for its answer.
    if (isAgain && arrival && (isMerged || this.clock() - arrival.ended! >= ANSWER_MS)) return this.unanswered(c, s, file, rested);
    // An earlier launcher may have been stopped before it was sent. The words of these are in the program, and it is said again.
    if (!arrival && track.unsure && when === 'now' && c.seq > 1 && (rested || this.clock() - track.since >= LOST_MS)) return this.unanswered(c, s, file, rested);
    if (!isAtRest) return;
    if (!arrival) return rested ? this.result(c, isThere ? this.nothing(c) : { state: 'unknown' }) : undefined;
    // At rest since before it came: its turn has not begun. And what the session said is its channel server's to tell.
    if (file.since <= arrival.at || (!channel && !rested)) return;
    // With a command in the background it goes on by itself when that one ends, and may report then: until the next one is sent. That one may have
    // ended in the turn of a message or a notice: then the session is at rest for a moment before it goes on.
    if (file.status === 'shell') track.over = track.behind = true;
    else if (!track.behind || rested) this.unanswered(c, s, file, rested);
  }

  /**
   * Nothing came of a command. What is said `soon` or `now` is said again, with the same number, which a session does once; the text of a message is with this process alone. Where the
   * channel server of the session is gone, and it was at rest for ten seconds, that is not waited for any more. It waits for the next turn to end, where that has begun (claude.ts, `nextHasBegun`).
   */
  private unanswered(c: Command, s: Own, file: SessionFile, rested: boolean): void {
    // A handing over has no time to be answered in, for it may take hours with agents in the background: said as often as it may be, it is over once the session has stopped with all it does,
    // or has outlived a stop: that is how the owner ends it.
    if (c.kind === 'handoff' && !this.mayAgain(c) && !this.isStoppedSince(c) && !(file.status === 'idle' && rested)) return;
    if (!this.mayAgain(c) || (!this.stateOf(s) && rested)) return this.result(c, { ...this.nothing(c), ...(!atRest(file) && !this.isMerged(c) && { detail: 'busy' }) });
    if (!nextHasBegun(this.tracks.get(c.digest)!, this.clock(), file)) this.due.push({ at: c.at, s, say: () => this.send(c, s), first: WHEN[c.kind] === 'now' });
  }
  /**
   * One at a time in each session, 先停一下 and 继续 before the others, and messages and answers together, as they were signed: the first of several is its next turn, and the others would come into that. So each waits until
   * the turn of the one that was said again before is over, or nothing more is expected of that. What is said for the first time does not wait, and is not waited for.
   * Each was looked for in the record by itself. Where the end of the turn that several came into was written meanwhile, some have not seen it, and one of them may be the first: then all
   * wait for the next tick, when each has.
   */
  private sayAgain(): void {
    for (const { s, say } of this.due.splice(0).sort((a, b) => Number(b.first ?? false) - Number(a.first ?? false) || (a.at < b.at ? -1 : a.at > b.at ? 1 : 0))) {
      const isHeard = (c: Command) => isSaidAgain(c) && this.tracks.has(c.digest) && hasItsTurn(this.tracks.get(c.digest)!, c.seq, this.clock());
      const isInAnother = (c: Command) => this.tracks.has(c.digest) && this.isMerged(c) && this.tracks.get(c.digest)!.arrivals.at(-1)!.ended === undefined;
      if (this.canHear(s) && !this.openOf(s).some(c => isHeard(c) || isInAnother(c)) && (isLead(s) || (!this.questions.hasItsTurn(s) && !this.questions.isInAnother(s)))) say();
    }
  }
  /** Whether something can be said once more in it: not in a session that is not ready, nor in one that is about to be stopped or opened anew. */
  private canHear = (s: Own): boolean => s.run?.ready === true && !this.openOf(s).some(o => WHEN[o.kind] === 'process');
  /** Whether one can be said once more. One that was signed before a stop cannot, where the session has outlived that. */
  private mayAgain = (c: Command): boolean => (WHEN[c.kind] === 'now' ? this.isMarked(c) : WHEN[c.kind] === 'soon' && this.briefs.has(c.digest)) && isLeft(this.tracks.get(c.digest)!, c.seq) && !this.isStoppedSince(c);
  /** Whether a stop of the session that it was said in was signed after it. Of a stage that is not any other one's, for what has handed over may be stopped while the next one is at work. */
  private isStoppedSince = (c: Command): boolean => c.at <= this.stoppedAt(c.task!, this.leads.byId(c.session)?.id);
  /** Whether the mark of its task is what this 先停一下 or 继续 has made it, and the task is not closed. */
  private isMarked = (c: Command): boolean => {
    const mark = this.roster.marks[c.task!];
    return mark?.number === c.number && mark.paused === (c.kind === 'pause') && this.facts[c.task!]?.state !== 'complete';
  };
  /** Whether one that is said again came into another turn, the last time that it came. */
  private isMerged = (c: Command): boolean => isSaidAgain(c) && isMerged(this.tracks.get(c.digest)!);
  private nothing = (c: Command): Became => (this.isMerged(c) ? { state: 'merged', ...(c.stuck && { reason: 'stuck' }) } : { state: 'no-report' });

  private result(c: Command, b: Became): void {
    // Of a handing over it is what came of the saying of it, in the one session or the other.
    if (c.kind === 'handoff') return this.handoffs.came(c, b);
    const s = this.leads.byId(c.session);
    // That its handing over came to nothing it was told with what it was opened for.
    if (s?.failed && c.seq > 0 && s.run?.by === c.digest) {
      delete s.failed;
      this.leads.save();
    }
    this.conclude(c, b);
  }
  private conclude(c: Command, b: Became): void {
    this.journal.write({ what: 'result', digest: c.digest, ...b, ...(c.since && { since: c.since }) });
    this.roster.save();
    this.briefs.delete(c.digest);
    this.tracks.delete(c.digest);
    this.o.log?.(`${c.number} ${c.kind}: ${[b.state, b.reason, b.detail].filter(Boolean).join(' ')}`);
  }

  // The process of a session.

  private isAlive = ({ run }: Own): boolean => run?.pid !== undefined && run.start !== undefined && this.o.host.start(run.pid) === run.start;

  /**
   * Whether what has the session's pid now is the process that was started for it, or nothing is (design row 26). That is
   * asked of the system alone: the conversation in it may be another since a /clear, and it is to be stopped all the same.
   */
  private isMine(s: Own): boolean {
    const start = s.run?.pid === undefined ? undefined : this.o.host.start(s.run.pid);
    return start === undefined || start === s.run!.start;
  }

  /** Stop the session's process, a little further each time: SIGTERM, then the end of its terminal, and then no more, until it is begun `anew`. */
  private quit(s: Own, anew = false): 'gone' | 'going' | 'stuck' {
    const { host } = this.o, name = nameOf(s);
    if (anew && this.endings.get(s.id)?.stuck) this.endings.delete(s.id);
    if (s.run && s.run.start === undefined) {
      // It was started, and the launcher stopped before it had written down what.
      s.run.pid = host.pane(name);
      s.run.start = s.run.pid === undefined ? undefined : host.start(s.run.pid);
      if (s.run.start !== undefined) this.save(s);
    }
    if (!this.isAlive(s)) {
      this.over(s);
      return 'gone';
    }
    const ending = this.endings.get(s.id);
    if (!ending) {
      this.endings.set(s.id, { since: this.clock() });
      host.terminate(s.run!.pid!);
    } else if (ending.closed === undefined) {
      if (this.clock() - ending.since >= TERM_MS) {
        ending.closed = this.clock();
        host.close(name);
      }
    } else if (ending.stuck || this.clock() - ending.closed >= CLOSE_MS) {
      ending.stuck = true;
      return 'stuck';
    }
    return 'going';
  }

  /** The session's process is gone. */
  private over(s: Own): void {
    if (s.run) {
      s.run = undefined;
      this.save(s);
    }
    this.links.get(s.id)?.channel.close();
    for (const file of [this.statusFile(s), this.socketOf(s)]) rmSync(file, { force: true });
    for (const m of [this.links, this.endings, this.actual, this.records]) m.delete(s.id);
  }

  // What is there to see of a session.

  private accountOf = (s: Own): string => this.o.config.accounts[s.account];
  private written = (s: Own): number => sizeOf(recordOf(this.accountOf(s), s.id));
  private socketOf = (s: Own): string => path.join(this.o.config.state, `${nameOf(s)}.sock`);
  private statusFile = (s: Own): string => path.join(this.o.config.state, `${nameOf(s)}.json`);
  /** None, too, of one that was put away and whose account the config has no more. */
  private fileOf = (s: Own): SessionFile | undefined => (s.run?.pid === undefined || this.missing(s) === 'account' ? undefined : sessionFile(this.accountOf(s), s.run.pid));
  private stateOf = (s: Own) => this.links.get(s.id)?.channel.state;
  private hasOldChannel(s: Own): boolean {
    const channel = this.stateOf(s);
    return channel !== undefined && channel.version !== versionOf(this.o.installed.channel);
  }
  private commandOf = (number: string): Command | undefined => [...this.journal.commands.values()].find(c => c.number === number);
  private openOf = (s: Own): Command[] => this.journal.open().filter(c => c.session === s.id);

  private statusOf = (s: Own): SessionReport['status'] => {
    if (!s.run) return this.records.get(s.id)?.is === 'gone' ? 'lost' : 'stopped';
    if (this.endings.has(s.id)) return 'unread';
    if (!s.run.ready) return 'opening';
    const file = this.fileOf(s);
    if (file && file.id !== s.id) return 'other';
    return (this.stateOf(s) && file?.status) || 'unread';
  };

  /** What the session runs with. Where the screen does not say it now, what it said last stands, for the next launcher too. */
  private readBack(s: Own): void {
    const last = this.actual.get(s.id), run = s.run!;
    if (last && this.clock() - last.at < READ_MS) return;
    const said = ultracodeOn(this.o.host.screen(nameOf(s)));
    if (said !== null && said !== run.ultracode) {
      run.ultracode = said;
      this.save(s);
    }
    // When a process was started is said in seconds (others.ts goes by it too).
    this.actual.set(s.id, { ...statusLine(this.statusFile(s), Number(run.start) * 1000), ultracode: run.ultracode ?? null, at: this.clock() });
  }
}
