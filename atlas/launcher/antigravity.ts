// The sessions of the owner's commands in the Antigravity App (koine/0.4/A02/T04): this file opens one for a signed start, says the next steps and a restart
// in it, stops it and puts it away, looks at how each is, and refuses what cannot be done there. The journal and how a command is done once are the launcher's own
// (launcher.ts); app.ts is how the App is asked. Without an App in the config its sessions stand as they were, and nothing that comes for one is said to be done.
//
// The launcher waits for nothing, so what takes several answers of the App's is a generator: each tick goes on with it as far as the answers are there. A
// session has one at a time, and that one call at a time. What goes before the call that matters is looked at again after the last answer, within the
// same tick: that the command still stands (a stop ends one that was not sent, and its generator with it), and who is signed in.
//
// The App opens another conversation each time it is asked, so that it is asked once rests on this: `sending` is in the journal first, and who finds it there without
// an id looks for the conversation by its tag, which is of the command's digest, and never asks again. Not to be able to look is not that there is none.
//
// What is said in a session that is there is said once as well, and looked for in its steps by its number. Words that come while it is at work wait in the App, where nobody
// sees them and no stop takes them away: they come in with the next words, whosever. So nothing is said but to a session at rest, and what was said and is not seen to have come
// in is not said again; the next words say that it does not count any more (`ended`), as they do of what came in and was stopped. Nothing waits here to be said: what is in its
// way sends it back to the verifier's queue, where it can be taken back. In that order a stop goes before all, then a restart, then a step.
//
// What cannot be read is never taken for at rest, and never for gone. A conversation is gone when its own account is signed in and the App knows none by its id (`stateOf`); and one that
// was never read in its own account may then be in another, for who is signed in can change at any moment.

import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { writeWhole } from '../ledger/agent/store.ts';
import type { Command as Signed } from '../shared/command/command.ts';
import { ANTIGRAVITY, APP_STEPS } from '../shared/command/stages.ts';
import { quoted } from '../shared/session-text.ts';
import type { AppCalls, Asked, No, Said, Step } from './app.ts';
import { type AppConfig, isMounted } from './config.ts';
import { type Command, isOpen, type Journal } from './journal.ts';
import { goesOn, isNoLonger, numberIn, restartSaid, type SAID, signedSaid } from './prompts.ts';
import { type AppReport, type AppSession, type Away, type Became, FRESH_MS, getsOld, type Reason, type TaskFact, type Why } from './protocol.ts';

/** A session of the launcher's in the App. */
export interface Conversation {
  /** A UUID the launcher made: the site has its first eight characters. */
  id: string;
  task: string;
  /** Of Antigravity. */
  account: number;
  model: string;
  /** The digest of the command that opens it. */
  by: string;
  /** The App's own id, which goes no further than this file. None: it is not open yet, or nobody can tell. */
  app?: string;
  /** It may have been opened, and the App was looked through for it in vain, or has two. */
  unsure?: true;
  /** The numbers of the commands that are in its steps; and which step, counted from 0, has the last of those words: a launcher that is started again reads on from there. */
  had: string[];
  at?: number;
  /**
   * Those that ended without being done, which the next words that are sent there have to say (prompts.ts, `noLonger`), until they are seen to have been said, or the ledger has them
   * all the same: whether each was in the steps when it ended, or came in only since then (`late`). With a restart that has the session go on (`goes`) those that were in them
   * count again, and are not named, unless that is cut short, too.
   */
  ended: { number: string; seen: boolean; late?: true; goes?: true }[];
  /** When it was put away (UTC, to the second): it is asked for no more. And that it was taken out again since, and is not put away any more. */
  archived?: string;
  reopened?: true;
}

/** What is known of one in this process alone. */
interface Now {
  status: AppSession['status'];
  /** It is not asked before, but for a stop. */
  next: number;
  /** How many of its steps were read, and the last of them. */
  read: number;
  last?: Step;
  /** The turn of the last of the launcher's commands: what its last step was, none so far if undefined; and whether other words have come since, so that it is over. */
  turn?: { is?: Step['is']; isOver?: true };
  /** The command that is being said there at this moment: whether the App has it nobody knows. */
  out?: string;
  /** The command after which its own account was seen to be signed in; and since when that has none of its id, while the words are awaited. */
  own?: string;
  gone?: number;
  /** Since when it is seen to be at rest; and whether the turn of the last words is over. */
  rests?: number;
  over?: boolean;
  /** Whether something of it runs in the background. At work nobody can tell, for the table then says the same of the turn. */
  behind?: boolean;
  /** Since when it is at rest with nothing in the background, and how many steps it had then. */
  calm?: { at: number; read: number };
  /** How often it was looked for, and was not there. */
  missing: number;
  /** What it runs with, and when to ask that again. */
  model?: string;
  modelNext: number;
}

export interface AntigravityOptions {
  /** The launcher's state directory. */
  state: string;
  config?: AppConfig;
  app?: AppCalls;
  journal: Journal;
  now: () => number;
  /** The machine's clock, in milliseconds. */
  clock: () => number;
  write?: typeof writeWhole;
  /** The texts of the commands under way, by digest. */
  briefs: ReadonlyMap<string, string>;
  result(c: Command, b: Became): void;
  titleOf(task: string): string;
  /** The account of Claude Code that has a session of the task, the launcher's or not; `unread-3`, where nobody can tell. */
  claudeOf(task: string): string | undefined;
  /** When the last stop of the task's was signed; whether it is told to pause; what the ledger says of it; and whether a session of the launcher's has this name. */
  stoppedAt(task: string): string;
  isPaused(task: string): boolean;
  known(task: string): TaskFact | undefined;
  isTaken(name: string): boolean;
  /** Which words a session is restarted with. */
  restartOf(s: Conversation): keyof typeof SAID;
  log?: (line: string) => void;
}

/** How often is asked who is signed in, which is also how often one that is gone is looked at, and the App's table; and a session, while something is under way there and while not. */
const WHO_MS = 30_000, TABLE_MS = 30_000, BUSY_MS = 2000, IDLE_MS = 5000;
/** And the table while a session is being stopped: at most so much later where it answers slowly, for it is to be read more than once in the time that a stop has. */
const TABLE_AGAIN_MS = 4000, TABLE_AGAIN_MOST = 8000;
/** One that answers slowly is left alone for so many times as long as it took, and for so long at most (deploy/atlas_sessions/tasks.py does the same). */
const SHARE = 10, REST_MOST = 60_000, TABLE_REST_MOST = 5 * 60_000;
/** How long what should be there is not before it is taken as not coming: a conversation of this tag, words in its steps, and something that begins after a stop. */
const REST_MS = 10_000;
/** How long a stop has to come to rest, and how often it looks. */
const STOP_MS = 20_000, LOOK_MS = 1000;
/** How long one whose task is closed was at rest when it is put away, as in Claude Code. */
const PUT_AWAY_MS = 10 * 60_000;
/** So many numbers of the commands that may still wait in the App the site has of a session, and so many sessions. */
const SHOWN = 5, TOLD = 50;

type Work<T = void> = Generator<undefined, T, void>;
/** What a stop has come to: at rest, for all that can be read; not so in its time; gone; not stopped at all, for the App could not be told (`away`); nobody can tell (`unknown`); or nobody asks for it any more (`off`). */
type Quiet = { is: 'quiet' | 'quiet-unread' | 'runs' | 'gone' | 'unknown' | 'off' } | ({ is: 'away' } & Held);
interface Held { reason: Away; detail?: string }

const ACCOUNT = (n: number): string => `${ANTIGRAVITY}-${n}`;
const TAG = (digest: string): string => `atlas-${digest.slice(0, 32)}`;
const nameOf = (s: Conversation): string => s.id.slice(0, 8);
const UNREAD = { no: 'unreadable' } as const;
const NOBODY_KNOWS = { state: 'unknown', reason: 'app-open' } as const satisfies Became;
const STOPPED = { state: 'not-followed', reason: 'session-stopped' } as const satisfies Became, LEFT = { state: 'no-report', reason: 'app-ledger' } as const satisfies Became;
/** Of one that the App has no more: there is nothing to go on with. */
const GONE = { state: 'not-done', reason: 'not-opened', detail: 'record' } as const satisfies Became;

export class Antigravity {
  readonly sessions: Conversation[];
  private readonly o: AntigravityOptions;
  private readonly file: string;
  private readonly now = new Map<string, Now>();
  /** What goes on, by the session's id; and of the App as a whole. */
  private readonly work = new Map<string, Work>();
  private readonly watches: { next: number; every(): Work; work?: Work }[] = [];
  /** The commands that were there when this process began. */
  private readonly inherited: ReadonlySet<string>;
  /** Who was signed in when that was asked last; and when the table can be asked again, for how long it took. */
  private signedIn?: Said<number | 'other'>;
  private tableAt = 0;
  /** How long the App took for its last answer. */
  private slow = 0;

  constructor(o: AntigravityOptions) {
    this.o = o;
    this.file = path.join(o.state, 'antigravity.json');
    this.sessions = this.kept();
    this.inherited = new Set(o.journal.open().map(c => c.digest));
    for (const s of [...this.sessions]) {
      // The launcher was stopped between its two files: of one that was not sent nothing is there. Any other is looked for.
      const state = s.app || s.unsure ? undefined : o.journal.commands.get(s.by)?.state;
      if (state === 'not-sent' || state === 'not-done') this.drop(s);
      for (const c of this.openOf(s)) if (s.had.includes(c.number)) this.arrived(c);
    }
    this.watches.push({ next: 0, every: () => this.watchWho() }, { next: 0, every: () => this.watchTable() });
  }

  private kept(): Conversation[] {
    if (!existsSync(this.file)) return [];
    try {
      const { sessions } = JSON.parse(readFileSync(this.file, 'utf8')) as { sessions: Conversation[] };
      if (Array.isArray(sessions)) return sessions;
    } catch {
      // What stands there is not said, for it may be an id of the App's.
    }
    throw new Error(`${this.file} is damaged`);
  }
  private save(): void {
    (this.o.write ?? writeWhole)(this.file, `${JSON.stringify({ sessions: this.sessions }, null, 1)}\n`);
  }
  /** Only once all its commands are over: of an open stop without a session the launcher says that it is done. */
  private remove(s: Conversation): void {
    this.sessions.splice(this.sessions.indexOf(s), 1);
    this.work.delete(s.id);
    this.now.delete(s.id);
    this.save();
  }

  // What the launcher asks.

  /** Whether a command is for a session of these. */
  has = (c: Command): boolean => this.sessions.some(s => s.id === c.session);
  hasTask = (task: string): boolean => this.sessions.some(s => s.task === task);
  isOver = (c: Command): boolean => c.state === 'delivered' && this.now.get(c.session!)?.over === true;

  /** What is to become of a command that is for the App or a session of these, or came too late for one; undefined: it is not. */
  judge(c: Signed): { conversation: Conversation } | { became: Became } | { reason: Reason; detail?: string } | { why: Why } | undefined {
    const { config, journal } = this.o, { task, session } = c.target;
    if (c.kind === 'dispatch') {
      if (c.body.workspace === ANTIGRAVITY && config) return this.judgeStart(c, config);
      const own = this.sessions.find(s => s.task === task);
      return own && { reason: 'elsewhere', detail: ACCOUNT(own.account) };
    }
    const s = this.sessions.find(s => (session === undefined ? s.task === task : nameOf(s) === session));
    if (!s) {
      // One that nobody could tell of was taken away by a stop. Another stop of it knows no more.
      const isGone = c.kind === 'stop' && [...journal.commands.values()].some(o => o.session?.slice(0, 8) === session && o.reason === 'app-open');
      return isGone ? { became: { state: 'unknown', reason: 'app-open' } } : undefined;
    }
    if (getsOld(c.kind) && this.o.now() - Date.parse(c.at) > FRESH_MS) return { reason: 'too-late' };
    if (!config && ['stop', 'restart', 'advance'].includes(c.kind)) return { reason: 'app-unset' };
    if (c.kind === 'stop') return { conversation: s };
    if (c.kind !== 'restart' && !(c.kind === 'advance' && APP_STEPS.includes(c.body.action))) return { reason: 'app-cannot' };
    if (c.at <= this.o.stoppedAt(s.task)) return { reason: 'session-stopped' };
    if (s.unsure) return { became: NOBODY_KNOWS };
    if (!s.app) return { why: 'opening' };
    if (c.kind === 'restart') return { conversation: s };
    if (this.o.isPaused(s.task)) return { why: 'paused' };
    if (this.openOf(s).some(o => !this.isOver(o))) return { why: 'in-hand' };
    const { status } = this.of(s);
    return status === 'busy' || status === 'waiting' || status === 'stopping' ? { why: 'busy' } : { conversation: s }; // what else may be in its way is looked at before it is said
  }

  private judgeStart(c: Signed, config: AppConfig): ReturnType<Antigravity['judge']> {
    const { model = config.model, effort } = c.body as { model?: string; effort?: string }, task = c.target.task!, account = c.account!;
    const other = !Object.hasOwn(config.accounts, account) ? 'account' : !config.models.includes(model) ? 'model' : effort !== undefined ? 'effort' : undefined; // the App's models have it in their names
    if (other) return { reason: 'not-allowed', detail: other };
    // Of one that may have been opened in this account the App is asked before this one is; in another nobody can look.
    const own = this.sessions.find(s => s.task === task && !(s.unsure && s.account === account));
    if (own) return { reason: 'elsewhere', detail: ACCOUNT(own.account) };
    if (c.at <= this.o.stoppedAt(task)) return { reason: 'session-stopped' };
    const claude = this.o.claudeOf(task);
    if (claude) return { reason: 'elsewhere', detail: claude };
    if (this.o.isPaused(task)) return { why: 'paused' };
    let id = randomUUID();
    while (this.o.isTaken(id.slice(0, 8)) || this.sessions.some(s => nameOf(s) === id.slice(0, 8))) id = randomUUID();
    return { conversation: { id, task, account, model, by: '', had: [], ended: [] } };
  }

  /** A command for it was received, and is in the journal. */
  take(s: Conversation, c: Command): void {
    if (this.sessions.includes(s)) return;
    s.by = c.digest;
    this.sessions.push(s);
    this.save();
  }

  /** The ledger has what these asked for, whatever was said of them when they ended: they count. */
  done(numbers: readonly string[]): void {
    for (const s of this.sessions) {
      const left = s.ended.filter(e => !numbers.includes(e.number));
      if (left.length === s.ended.length) continue;
      s.ended = left;
      this.save();
    }
  }

  /** Those that are not put away first, and of each kind the one that had a command last. */
  report(): AppReport {
    const who = this.signedIn, last = new Map([...this.o.journal.commands.values()].map((c, i) => [c.session, i])), rank = (s: Conversation) => (s.archived ? -1e9 : 0) + (last.get(s.id) ?? -1);
    return {
      app: who === undefined ? 'app-unread' : 'ok' in who ? 'on' : awayOf(who.no), account: who && 'ok' in who ? who.ok : null, accounts: Object.keys(this.o.config!.accounts).map(Number),
      sessions: [...this.sessions].sort((a, b) => rank(b) - rank(a)).slice(0, TOLD).map(s => {
        const queued = s.ended.filter(e => !e.seen).map(e => e.number).slice(-SHOWN), late = s.ended.filter(e => e.late && !e.goes).map(e => e.number).slice(-SHOWN);
        return { session: nameOf(s), task: s.task, account: s.account, status: this.statusOf(s), asked: s.model, actual: this.of(s).model ?? null, ...(s.archived && { archived: s.archived }), ...(queued.length > 0 && { queued }), ...(late.length > 0 && { late }) };
      }),
    };
  }
  private statusOf(s: Conversation): AppSession['status'] {
    if (!s.app) return s.unsure ? 'unsure' : 'opening';
    const { status, behind } = this.of(s);
    if (this.openOf(s).some(c => c.kind === 'stop' || (c.kind === 'restart' && c.state === 'received'))) return 'stopping';
    // That it was at rest when it was put away is the last that is known of it.
    return this.isPut(s) ? 'idle' : status === 'idle' && behind ? 'shell' : status;
  }

  // What goes on by itself.

  /** Take everything as far as it can go now. */
  tick(): void {
    const { app } = this.o;
    if (!app) return this.unset();
    app.tick();
    for (const w of this.watches) {
      if (!w.work && this.o.clock() >= w.next) w.work = w.every();
      if (w.work?.next().done) w.work = undefined;
    }
    for (const s of [...this.sessions]) this.turn(s);
  }

  /** The config has no App any more: nothing is asked of it, and no stop is said to be done. What was sent is the ledger's to end. */
  private unset(): void {
    for (const s of [...this.sessions]) {
      const start = this.startOf(s);
      for (const c of this.stopsOf(s)) this.o.result(c, c.state === 'received' ? { state: 'not-done', reason: 'app-unset' } : { state: 'not-followed', reason: 'app-unread' });
      if (start?.state === 'received') this.refuse(start, s, { state: 'not-sent' });
      for (const c of this.openOf(s)) {
        if (c.state === 'received') this.settle(c, c.kind === 'restart' ? { state: 'not-done', reason: 'app-unset' } : { state: 'not-sent' });
        else if (c.kind === 'restart') this.end(c, s, { state: 'unknown', reason: 'app-queued' });
      }
    }
  }

  private turn(s: Conversation): void {
    const was = s.unsure && this.startOf(s);
    if (was) this.settle(was, NOBODY_KNOWS); // the launcher was stopped between its two files (`stray`)
    const start = this.startOf(s), stops = this.stopsOf(s);
    if (stops.length > 0 && !s.app) {
      // Nothing of it was sent, and nothing will be.
      if (start?.state === 'received') return this.refuse(start, s, { state: 'not-done', reason: 'session-stopped' });
      if (s.unsure) {
        for (const c of stops) this.settle(c, NOBODY_KNOWS);
        return this.remove(s);
      }
      for (const c of stops) c.reason = 'app-opening';
    }
    if (s.app) this.giveWay(s);
    if (!this.work.has(s.id)) {
      if (!(s.app && this.isAwaited(s)) && (this.isPut(s) || this.o.clock() < this.of(s).next)) return;
      const next = this.next(s, start);
      if (!next) return;
      this.work.set(s.id, next);
    }
    if (this.work.get(s.id)!.next().done) this.work.delete(s.id);
  }

  /** What waits to be said there, and is not being said already, ends with a stop, as in Claude Code; of two restarts the later counts; and with one a step goes back into the verifier's queue. */
  private giveWay(s: Conversation): void {
    const open = this.openOf(s), after = (kind: string, c: Command) => open.find(o => o.kind === kind && open.indexOf(o) > open.indexOf(c));
    for (const c of open) {
      if (c.kind === 'stop' || c.state !== 'received' || c.digest === this.of(s).out) continue;
      if (after('stop', c) || open.some(o => o.kind === 'stop' && o.at >= c.at)) this.settle(c, { state: 'not-done', reason: 'session-stopped' });
      else if (c.kind === 'restart' ? after('restart', c) : open.some(o => o.kind === 'restart')) this.settle(c, c.kind === 'restart' ? { state: 'not-done', reason: 'superseded' } : { state: 'not-sent' });
    }
  }

  /** What is to be done next in a session, by how far it is and not by what was done before: so another process goes on with it. */
  private next(s: Conversation, start: Command | undefined): Work | undefined {
    if (start?.state === 'received') return this.open(start, s);
    if (!s.app) return s.unsure ? undefined : this.find(start, s);
    const open = this.openOf(s), restart = open.find(c => c.kind === 'restart' && c.state === 'received'), sent = open.find(c => c.state === 'sending'), step = open.find(c => c.state === 'received');
    if (this.isToStop(s)) return this.stop(s);
    if (restart) return this.restart(restart, s);
    if (sent) return this.arrive(sent, s);
    if (step) return this.step(step, s);
    const fact = this.isDue(s);
    return fact ? this.putAway(s, fact) : this.look(s);
  }

  // A start.

  /** Look at all that a start needs, in the order of design row 20, and open the conversation, once. */
  private *open(c: Command, s: Conversation): Work {
    const { briefs, config, titleOf, claudeOf, journal } = this.o, app = this.o.app!, title = titleOf(s.task), brief = briefs.get(c.digest);
    if (brief === undefined) return this.refuse(c, s, { state: 'not-sent' });
    const end = (reason: Reason, detail?: string) => this.refuse(c, s, { state: 'not-done', reason, detail });
    let table = yield* this.hear(app.table([], title));
    if ('no' in table && table.no === 'unreadable') table = yield* this.hear(app.table([], title));
    const models = 'no' in table ? undefined : yield* this.hear(app.models()), who = yield* this.who();
    // Nothing else comes between from here on.
    const signedIn = 'ok' in who ? who.ok : undefined, held = this.held(who, s), claude = claudeOf(s.task);
    if (claude) return end('elsewhere', claude);
    if ('ok' in table && table.ok.titled && typeof signedIn === 'number') return end('elsewhere', ACCOUNT(signedIn));
    if (held) return end(held.reason, held.detail);
    if ('no' in table) return end(awayOf(table.no));
    if (!isMounted(config!.folder)) return end('not-opened', 'volume');
    const project = app.project();
    if (project === undefined) return end('not-allowed', 'workspace');
    if (!models || 'no' in models) return end(awayOf(models?.no));
    if (!models.ok.includes(s.model)) return end('not-allowed', 'model');
    // The account that is signed in has none of this title, so one that nobody could tell of is none there. One that `stray` left may be in another, of which the table says nothing.
    const was = this.sessions.find(o => o !== s && o.task === s.task);
    if (was) this.remove(was);
    const seq = c.seq + 1;
    journal.write({ what: 'sending', digest: c.digest, seq, from: 0 });
    const said = yield* this.hear(app.create({ project, title, model: s.model, tag: TAG(c.digest), text: signedSaid(c.number, seq) + quoted(brief) }));
    if ('ok' in said) return this.adopt(s, said.ok);
    // It was not opened: the App says so, or was not there. Of anything else nobody knows, and it is looked for.
    if (said.no === 'refused') return end('not-allowed', 'model');
    if (said.no === 'none') return end('not-allowed', 'workspace');
    if (said.no !== 'unreadable') return end(awayOf(said.no));
  }

  /** Nothing was opened for it: it is over, or goes back, and so are the stops that came for it meanwhile. */
  private refuse(c: Command, s: Conversation, became: Became): void {
    this.settle(c, became);
    this.drop(s);
  }
  private drop(s: Conversation): void {
    for (const o of this.stopsOf(s)) this.settle(o, { state: 'done' });
    this.remove(s);
  }
  /** It is there. What of it runs in the background is asked at once: until then it would be said to be at rest. */
  private adopt(s: Conversation, app: string): void {
    s.app = app;
    this.askTable();
    this.save();
  }

  /** It was asked for, and no answer was heard: look for it by its tag. */
  private *find(c: Command | undefined, s: Conversation): Work {
    const n = this.of(s), said = yield* this.hear(this.o.app!.find(TAG(s.by)));
    if ('ok' in said && said.ok.length === 1) return this.adopt(s, said.ok[0]);
    let isThere = 'ok' in said && said.ok.length > 1;
    // That it is not among those of another account says nothing.
    const isRead = isThere || ('ok' in said && this.isOwn(yield* this.who(), s));
    if (isRead && !isThere) isThere = ++n.missing > 1;
    if (isThere) {
      // A stop first: a start that is over and left one would have that say that it is done.
      for (const o of [...this.stopsOf(s), ...(c ? [c] : [])]) this.settle(o, NOBODY_KNOWS);
      s.unsure = true;
      return this.save();
    }
    if (c) this.waits(c, isRead ? undefined : 'app-away');
    n.next = isRead ? this.o.clock() + REST_MS : this.after(BUSY_MS);
  }

  /** It was sent: whether it still is the same account that is signed in, which is asked at once, and after that is what `watchWho` heard last; and whether the words are in the steps. */
  private *arrive(c: Command, s: Conversation): Work {
    const n = this.of(s), last = this.signedIn, isSeen = n.own === c.digest, who = isSeen && last && 'ok' in last ? last : yield* this.who();
    // A conversation that was there when it was said in it is its own account's: then another one may be signed in, once that was asked right after.
    if ('ok' in who && who.ok !== s.account && !(isSeen && c.digest !== s.by)) return yield* this.leave(c, s);
    if ('ok' in who) n.own = c.digest;
    const isRead = 'ok' in who && !this.isAwaited(s) && (yield* this.read(s)), state = 'no' in who || this.isAwaited(s) ? undefined : yield* this.stateOf(s);
    n.next = this.after(BUSY_MS);
    if (this.isAwaited(s)) return;
    n.status = state && 'ok' in state ? state.ok : 'unread';
    if (state && 'ok' in state && state.ok !== 'idle') this.works(s);
    if (s.had.includes(c.number)) {
      n.rests = undefined; // that was from before they came
      return this.arrived(c);
    }
    n.gone = state && 'no' in state && state.no === 'none' ? n.gone ?? this.o.clock() : undefined;
    if (n.gone !== undefined && this.o.clock() - n.gone >= REST_MS) return this.isAstray(s) ? this.stray(s, c, NOBODY_KNOWS) : this.end(c, s, this.unseen(c));
    if (!isRead || !state || 'no' in state) {
      this.waits(c, 'app-away');
      n.rests = undefined;
      return;
    }
    this.waits(c, state.ok === 'busy' ? 'app-queued' : undefined);
    n.rests = state.ok === 'idle' ? n.rests ?? this.o.clock() : undefined;
    if (n.rests === undefined || this.o.clock() - n.rests < REST_MS || !(yield* this.read(s)) || s.had.includes(c.number)) return;
    this.end(c, s, { state: 'unknown', reason: 'app-queued' });
  }
  private arrived(c: Command): void {
    if (c.kind === 'restart') this.settle(c, { state: 'done' });
    else if (isOpen(c)) Object.assign(c, { state: 'delivered', reason: 'app-ledger' });
  }
  /** What is said of one that was sent and did not come in, for all that can be read. */
  private unseen = (c: Command, isGone = true): Became => (isGone && c.kind === 'dispatch' ? NOBODY_KNOWS : { state: 'unknown', reason: 'app-queued' });
  /** What one that is under way waits for. */
  private waits(c: Command, reason?: Reason): void {
    if (isOpen(c)) c.reason = reason;
  }
  /** It is over; but for one that the ledger has shown to be done meanwhile. */
  private settle(c: Command, b: Became): void {
    if (isOpen(c)) this.o.result(c, b);
  }

  /** Another account was signed in while it was sent: in which it is, nobody knows, so it is stopped. */
  private *leave(c: Command, s: Conversation): Work {
    this.waits(c, 'app-away');
    const { is } = yield* this.quiet(s, { unseen: true, until: this.o.now() + FRESH_MS, heard: true });
    yield* this.read(s);
    const became: Became = { state: 'not-followed', reason: 'app-account', ...(!is.startsWith('quiet') && { detail: 'running' }) };
    if (is === 'gone' && (c.digest === s.by || this.isAstray(s))) this.stray(s, c, became);
    else this.end(c, s, became);
  }

  /**
   * Whether, when its own account has none of its id, it may be in another and run there: nothing of it was ever read in its own, or another was signed in when it was sent. That it was
   * stopped then is not that it was not gone on with by hand. Of one whose command is not in the journal nobody knows.
   */
  private isAstray(s: Conversation): boolean {
    const by = this.o.journal.commands.get(s.by);
    return !by || by.reason === 'app-account' || (s.had.length === 0 && by.reason !== 'app-queued');
  }
  /** So it is one of those of which nobody can tell, which a start in the same account looks for first, and a stop of it is not done. */
  private stray(s: Conversation, c: Command | undefined, became: Became): void {
    delete s.app;
    s.unsure = true;
    if (c && isOpen(c)) this.end(c, s, became);
    else this.save();
    for (const o of this.openOf(s)) o.kind === 'stop' || o.kind === 'restart' ? this.settle(o, NOBODY_KNOWS) : this.end(o, s, this.unseen(o));
  }

  /** It ends here, and was not done, for all that is known: the next words in the session are to say so. */
  private end(c: Command, s: Conversation, became: Became): void {
    if (!isOpen(c)) return;
    if (!s.ended.some(e => e.number === c.number)) s.ended.push({ number: c.number, seen: s.had.includes(c.number) });
    this.save();
    this.o.result(c, became);
  }

  // A step.

  /** Say a step, once. What is in its way, by what was asked right before, sends it back. */
  private *step(c: Command, s: Conversation): Work {
    const n = this.of(s), brief = this.o.briefs.get(c.digest), back = (why?: Held) => this.settle(c, { state: 'not-sent', ...why });
    if (brief === undefined) return back();
    const isRead = yield* this.read(s), who = yield* this.who(), state = yield* this.stateOf(s);
    // Nothing else comes between from here on. A stop or a restart that came meanwhile has ended it (`giveWay`).
    if (c.state !== 'received') return;
    n.status = 'ok' in state ? state.ok : state.no === 'none' ? 'lost' : 'unread';
    const held = this.held(who, s);
    if (held) return back(held);
    if ('no' in state) return state.no === 'none' ? this.settle(c, GONE) : back({ reason: awayOf(state.no) });
    if (state.ok !== 'idle') this.works(s);
    if (state.ok !== 'idle' || this.openOf(s).some(o => o !== c && !this.isOver(o))) return back();
    if (!isRead) return back({ reason: 'app-unread' });
    // What was there before ends now: of one whose turn is over the ledger has nothing; and one that the owner has stopped there himself is not to be gone on with.
    const isCut = this.isCut(s);
    for (const o of this.openOf(s)) if (this.isOver(o)) isCut ? this.end(o, s, STOPPED) : this.settle(o, LEFT);
    if (s.ended.some(e => e.goes)) {
      s.ended = isCut ? s.ended.map(stands) : s.ended.filter(e => !e.goes);
      this.save();
    }
    const no = yield* this.say(c, s, seq => signedSaid(c.number, seq, s.ended.map(e => e.number)) + quoted(brief));
    if (no !== undefined) back(this.held(no === 'none' ? yield* this.who() : { no }, s));
  }

  /** Say words of a command, once: why the App says that it has not taken them, if so. Nobody knows where they are until they are seen. */
  private *say(c: Command, s: Conversation, textOf: (seq: number) => string): Work<No | undefined> {
    const n = this.of(s), seq = c.seq + 1;
    this.o.journal.write({ what: 'sending', digest: c.digest, seq, from: 0 });
    // Until the App may have heard it, it can go back into the verifier's queue.
    c.state = 'received';
    [n.out, n.rests, n.over, n.calm] = [c.digest, undefined, undefined, undefined];
    const said = yield* this.hear(this.o.app!.say({ id: s.app!, of: c.number, text: textOf(seq) }));
    n.out = undefined;
    if ('no' in said && said.no !== 'unreadable') {
      this.giveWay(s);
      return said.no;
    }
    Object.assign(c, { state: 'sending', reason: undefined });
    n.next = 0;
    return undefined;
  }

  // A restart, and a stop.

  /** Stop a session, and have it look where it stands: whatever it was at, it is said there that this is the program's word, and no new task. */
  private *restart(c: Command, s: Conversation): Work {
    const until = Date.parse(c.at) + FRESH_MS, isOff = () => c.state !== 'received', not = (reason: Reason) => this.settle(c, { state: 'not-followed', reason });
    for (let i = 0, heard = this.inherited.has(c.digest); ; i++, heard = true) {
      const how = yield* this.quiet(s, { unseen: this.isUnseen(s), until, heard, isOff });
      if (how.is === 'off' || isOff()) return;
      if (how.is === 'away') return this.settle(c, { state: 'not-sent', reason: how.reason, detail: how.detail });
      if (how.is === 'unknown') return not('app-unread');
      if (how.is === 'runs') return not('still-running');
      if (how.is === 'gone' && this.isAstray(s)) return this.stray(s, undefined, NOBODY_KNOWS);
      yield* this.cut(s, how.is === 'gone');
      if (isOff()) return;
      if (how.is === 'gone') return this.settle(c, GONE);
      // As in Claude Code: one that a launcher before this one has begun, and that is too old by now, is only stopped.
      if (this.inherited.has(c.digest) && this.o.now() > until) return not('not-resumed');
      const isOut = yield* this.takeOut(s), who = yield* this.who(), state = yield* this.stateOf(s);
      if (isOff()) return;
      if (!isOut || this.held(who, s) || 'no' in state) return not('not-resumed');
      if (state.ok === 'idle') break;
      // It was told something meanwhile.
      if (i === 2) return not('still-running');
    }
    if ((yield* this.say(c, s, seq => restartSaid(c.number, seq, s.ended.filter(e => !e.seen).map(e => e.number), this.o.restartOf(s)))) !== undefined) not('not-resumed');
  }

  /** Take one out again that was put away; whether that is done. It is not put away by itself any more. */
  private *takeOut(s: Conversation): Work<boolean> {
    if (!s.archived) return true;
    if ('no' in (yield* this.hear(this.o.app!.archive(s.app!, false)))) return false;
    delete s.archived;
    s.reopened = true;
    this.save();
    return true;
  }

  /** Stop a session, for all the stops that have come for it, and say what became of them and of what it was at. */
  private *stop(s: Conversation): Work {
    const { journal, result } = this.o, [first] = this.stopsOf(s);
    // Of one that was sent by the launcher before this one the App may have heard.
    const isSent = first.state === 'sending';
    if (!isSent) {
      journal.write({ what: 'sending', digest: first.digest, seq: first.seq + 1, from: 0 });
      // Until the App may have heard it, it can go back into the verifier's queue.
      first.state = 'received';
    }
    first.reason = undefined;
    const how = yield* this.quiet(s, { unseen: this.isUnseen(s), until: Date.parse(first.at) + FRESH_MS, heard: isSent, hears: () => (first.state = 'sending') });
    const all = (b: Became) => this.stopsOf(s).forEach(c => result(c, b));
    if (how.is === 'away') return all({ state: 'not-sent', reason: how.reason, detail: how.detail });
    if (how.is === 'unknown') return all({ state: 'not-followed', reason: 'app-unread' });
    if (how.is === 'runs') return all({ state: 'not-followed', reason: 'still-running' });
    if (how.is === 'gone' && this.isAstray(s)) return this.stray(s, this.startOf(s), NOBODY_KNOWS);
    yield* this.cut(s, how.is === 'gone');
    all({ state: 'done', ...(how.is === 'quiet-unread' && { reason: 'background-unread' }) });
    if (how.is !== 'gone') return;
    for (const c of this.openOf(s)) this.settle(c, GONE); // a restart that was signed since
    this.remove(s);
  }

  /** It was stopped: what becomes of all that was said in it, and what the next words have to name. */
  private *cut(s: Conversation, isGone: boolean): Work {
    const n = this.of(s), sent = () => this.openOf(s).filter(c => c.kind !== 'stop' && c.state !== 'received'), goes = () => s.ended.some(e => e.goes);
    let isRead = false;
    for (let i = 0; i < 3 && !isGone && !isRead && (goes() || sent().some(c => !s.had.includes(c.number) || this.isOver(c))); i++) {
      isRead = yield* this.read(s);
      if (!isRead) yield* this.rest(LOOK_MS);
    }
    // A turn that was over, with nothing begun since that was stopped, for all that can be read, has nothing that could be gone on with.
    const isOver = isRead && !this.isCut(s) && n.last?.is !== 'stopped' && n.last?.user === undefined;
    for (const c of sent()) {
      if (this.isOver(c) && (isGone || isOver)) this.settle(c, LEFT);
      else if (!s.had.includes(c.number)) this.end(c, s, this.unseen(c, isGone));
      else if (c.kind === 'restart') this.arrived(c);
      else this.end(c, s, STOPPED);
    }
    if (!goes() || (n.over && isOver)) return;
    s.ended = s.ended.map(stands);
    this.save();
  }
  /**
   * Whether the turn of the last command was cut short, by what its steps say, and whatever was said there since: the last of them was stopped, or there is none, for a turn that is
   * stopped before its first step leaves the words alone. Of words that came in together with the owner's own, and were done, this says the same: then they are named for nothing.
   */
  private isCut(s: Conversation): boolean {
    const { turn } = this.of(s);
    return turn !== undefined && (turn.is === undefined || turn.is === 'stopped');
  }

  /**
   * Have a conversation stop, until it is at rest and nothing of it runs in the background. `unseen`: words were sent and are not in its steps, and may begin a turn only now: so it
   * is looked at for a while more, and stopped again. Who is signed in is looked at only where it does not stop. It is gone when it is found to be twice, ten seconds apart. `until`: when
   * to give up where nobody can tell; `heard`, the App may have had it before; `hears`, it may have now; `isOff`, nobody asks for it any more.
   */
  private *quiet(s: Conversation, { unseen, until, heard, hears, isOff }: { unseen: boolean; until: number; heard: boolean; hears?: () => void; isOff?: () => boolean }): Work<Quiet> {
    const app = this.o.app!, id = s.app!, { clock } = this.o;
    let isUnread = false, runs: boolean | undefined; // in the background, when that was read last
    for (let began = clock(), again = 0, rests: number | undefined, missing: number | undefined, asks = true; ;) {
      if (isOff?.()) return { is: 'off' };
      const said: Said<true> | undefined = asks ? yield* this.hear(app.stop(id)) : undefined, isDeaf: boolean = said !== undefined && 'no' in said && (said.no === 'closed' || said.no === 'signed-out');
      const state: Said<'idle' | 'busy' | 'stopping'> = isDeaf ? (said as { no: No }) : yield* this.stateOf(s), isNone = 'no' in state && state.no === 'none';
      missing = isNone ? missing ?? clock() : undefined;
      if (missing !== undefined && clock() - missing >= REST_MS) return { is: 'gone' };
      if (said && ('ok' in said || said.no === 'unreadable')) {
        heard = true;
        hears?.();
      }
      if ('no' in state) {
        if (!isNone && !heard) return { is: 'away', ...(this.held(state.no === 'closed' ? state : yield* this.who(), s) ?? { reason: 'app-unread' }) };
        if (!isNone && this.o.now() >= until) return { is: 'unknown' };
        yield* this.rest(IDLE_MS);
        [began, rests, asks] = [clock(), undefined, true];
        continue;
      } else if (state.ok !== 'idle') {
        this.works(s);
        // It was at rest, and has begun something since.
        if (rests !== undefined) [began, rests] = [clock(), undefined];
        if (clock() - began >= STOP_MS) return { is: 'runs' };
        asks = state.ok === 'busy';
      } else if (rests === undefined) {
        let is: boolean | undefined;
        if (clock() >= again && clock() - began < STOP_MS) {
          const table = yield* this.hear(app.table([id]), began + STOP_MS);
          is = 'ok' in table ? table.ok.behind[id] : undefined;
          again = this.after(TABLE_AGAIN_MS, TABLE_AGAIN_MOST);
        }
        const isLate = clock() - began >= STOP_MS;
        if (is !== undefined) this.of(s).behind = runs = is;
        if (runs && isLate) return { is: 'runs' };
        asks = is === true;
        if (is === false || isLate) [rests, isUnread] = [clock(), is === undefined];
      }
      if (rests !== undefined && (!unseen || clock() - rests >= REST_MS)) return { is: isUnread ? 'quiet-unread' : 'quiet' };
      yield* this.rest(LOOK_MS);
    }
  }

  // How each is.

  /** One look at a session: what it does, whether the turn of its command is over, and what came into it. */
  private *look(s: Conversation): Work {
    const app = this.o.app!, n = this.of(s), id = s.app!, c = this.openOf(s).find(o => o.state === 'delivered' && !this.isOver(o)), state = yield* this.stateOf(s, false);
    if (this.isAwaited(s)) return;
    if ('no' in state) {
      n.status = state.no === 'none' ? 'lost' : 'unread';
      n.rests = n.calm = undefined;
    } else {
      if (state.ok !== 'idle') this.works(s);
      const isRead = (((c || s.ended.some(e => e.goes)) && !n.over) || state.ok === 'busy' || s.ended.some(e => !e.seen)) && (yield* this.read(s));
      n.status = state.ok === 'busy' && isRead && n.last?.is === 'waiting' ? 'waiting' : state.ok;
      if (state.ok === 'idle' && n.rests === undefined) {
        n.rests = this.o.clock();
        if (n.behind === undefined) this.askTable();
      }
      // At rest right after the words came its turn has not begun: there is no step after them then.
      if (isRead && n.rests !== undefined && ((n.turn && (n.turn.is !== undefined || n.turn.isOver)) || this.o.clock() - n.rests >= REST_MS)) n.over = true;
      if (state.ok !== 'idle' || n.behind !== false || (c && !n.over)) n.calm = undefined;
      else if (!n.calm && (isRead || (yield* this.read(s)))) n.calm = { at: this.o.clock(), read: n.read };
      if (n.model === undefined && this.o.clock() >= n.modelNext && !this.isAwaited(s)) {
        const model = yield* this.hear(app.model(id));
        if ('ok' in model) n.model = model.ok.names.includes(s.model) ? s.model : model.ok.names[0] ?? model.ok.is;
        n.modelNext = this.after(WHO_MS);
      }
    }
    n.next = this.after(n.status === 'lost' ? WHO_MS : c && !this.isOver(c) ? BUSY_MS : IDLE_MS);
  }

  /** It is at work: the turn of its last words is not over, or is not any more, and how all else stood at rest is forgotten. */
  private works(s: Conversation): void {
    const n = this.of(s);
    [n.over, n.rests, n.behind, n.calm] = [false, undefined, undefined, undefined];
  }

  /**
   * What the ledger says of the task of one that is to be put away: that it is closed, by an event that its agent vouches for. Nobody signs for this, so all else holds as in Claude Code
   * (`putAway` of launcher.ts): it was at rest for ten minutes, with nothing in the background, and nothing of it is open.
   */
  private isDue(s: Conversation): TaskFact | undefined {
    const { calm } = this.of(s), fact = s.archived || s.reopened || !calm || this.o.clock() - calm.at < PUT_AWAY_MS ? undefined : this.o.known(s.task);
    return fact?.state === 'complete' && this.openOf(s).every(this.isOver) ? fact : undefined;
  }

  /** Put one away in the App, which keeps it, unless it was told something meanwhile. What cannot be read has the ten minutes begin anew. */
  private *putAway(s: Conversation, { by, at }: TaskFact): Work {
    const app = this.o.app!, n = this.of(s), id = s.app!, { read } = n.calm!;
    n.calm = undefined;
    if (!(yield* this.read(s)) || n.read !== read) return;
    const table = yield* this.hear(app.table([id])), who = yield* this.who(), state = yield* this.stateOf(s);
    if (this.isAwaited(s) || 'no' in table || table.ok.behind[id] !== false || !this.isOwn(who, s) || 'no' in state || state.ok !== 'idle') return;
    if ('no' in (yield* this.hear(app.archive(id, true)))) return;
    const now = yield* this.stateOf(s);
    if ('ok' in now && now.ok !== 'idle') {
      yield* this.hear(app.archive(id, false));
      return this.o.log?.(`${nameOf(s)} is at work again, and is not put away`);
    }
    for (const c of this.openOf(s)) if (this.isOver(c)) this.settle(c, LEFT);
    this.o.journal.write({ what: 'archived', session: s.id, task: s.task, account: s.account, by: by!, read: at });
    s.archived = new Date(this.o.now()).toISOString().replace(/\.\d+Z$/, 'Z');
    this.save();
    this.o.log?.(`${nameOf(s)} is put away in the Antigravity App: ${s.task} is closed by seq ${by}, read at ${at}`);
  }

  private *watchWho(): Work {
    yield* this.who();
    this.watches[0].next = this.after(WHO_MS);
  }
  private *watchTable(): Work {
    const were = this.sessions.filter(s => s.app && !s.archived).map(s => ({ n: this.of(s), id: s.app!, rests: this.of(s).rests }));
    if (were.length === 0) return;
    const table = yield* this.hear(this.o.app!.table(were.map(w => w.id)));
    let isOpen = false;
    for (const { n, id, rests } of were) {
      const is = 'ok' in table ? table.ok.behind[id] : undefined;
      if (is === undefined) continue; // what was read last stands
      // Of one at work the table says the same as of one with something in the background: that it has counts only of one that was at rest all the while.
      if (!is || (rests !== undefined && rests === n.rests)) n.behind = is;
      isOpen ||= n.rests !== undefined && n.behind === undefined;
    }
    this.tableAt = this.after('ok' in table ? TABLE_AGAIN_MS : TABLE_MS, TABLE_REST_MOST);
    this.watches[1].next = isOpen ? this.tableAt : this.after(TABLE_MS, TABLE_REST_MOST);
  }
  /** Of one that has come to rest it is to be known soon: as soon as the table may be asked again, for how long it took. */
  private askTable(): void {
    this.watches[1].next = Math.min(this.watches[1].next, this.tableAt);
  }

  // What is asked.

  /** Wait for an answer, until then at most. */
  private *hear<T>(asked: Asked<T>, until = Infinity): Work<Said<T>> {
    while (asked.said === undefined) {
      if (this.o.clock() >= until) asked.end();
      else yield;
    }
    const { said } = asked;
    this.slow = asked.took!;
    // Who is signed in is asked anew where the App says that nobody is, or is not there.
    if ('no' in said && (said.no === 'closed' || said.no === 'signed-out') && this.signedIn && 'ok' in this.signedIn) this.watches[0].next = 0;
    return said;
  }
  private *rest(ms: number): Work {
    for (const until = this.o.clock() + ms; this.o.clock() < until;) yield;
  }
  private *who(): Work<Said<number | 'other'>> {
    return (this.signedIn = yield* this.hear(this.o.app!.who()));
  }

  /**
   * What a conversation does. That there is none (`none`) is said only where its own account was signed in before that was asked and after: the App knows those of the account that is, and
   * this can change between two answers. `isAsked` false: where another was signed in when that was asked last, that will do.
   */
  private *stateOf(s: Conversation, isAsked = true): Work<Said<'idle' | 'busy' | 'stopping'>> {
    const app = this.o.app!, isNone = (x: Said<unknown>): boolean => 'no' in x && x.no === 'none';
    let state = yield* this.hear(app.state(s.app!));
    if (!isNone(state)) return state;
    if (!isAsked && this.signedIn && 'ok' in this.signedIn && !this.isOwn(this.signedIn, s)) return UNREAD;
    if (!this.isOwn(yield* this.who(), s)) return UNREAD;
    state = yield* this.hear(app.state(s.app!));
    return isNone(state) && !this.isOwn(yield* this.who(), s) ? UNREAD : state;
  }

  /** Read on in the steps of a session, and note what of the commands has come. Whether they could be read. */
  private *read(s: Conversation): Work<boolean> {
    const n = this.of(s), from = Math.max(0, n.read - 1), said = yield* this.hear(this.o.app!.steps(s.app!, from)); // the last one may have changed
    if ('no' in said) {
      // It may be that there is no such step as was written down: the next time from the first on, and from there again after that.
      if (n.last === undefined) n.read = n.read === 0 ? kept(s) : 0;
      return false;
    }
    // By the words above what was signed, and by the name that the launcher has given it: the words alone anybody can say there. Those that it was opened with have none.
    const { commands } = this.o.journal, first = commands.get(s.by)?.number, words = said.ok.map(({ user, of }) => {
      const number = user === undefined ? undefined : numberIn(user);
      return number !== undefined && (of === number || number === first) ? { number, text: user! } : undefined;
    });
    // Somebody has taken some of them back.
    if (from > 0 && (said.ok.length === 0 || (n.last === undefined && !words[0]))) {
      [n.read, n.turn] = [0, undefined];
      return yield* this.read(s);
    }
    n.read = from + said.ok.length;
    n.last = said.ok.at(-1);
    for (const [i, { is, user }] of said.ok.entries()) {
      if (words[i]) n.turn = {};
      else if (n.turn && user !== undefined) n.turn.isOver = true;
      else if (n.turn && !n.turn.isOver) n.turn.is = is;
    }
    const came = words.filter(w => w !== undefined), last = words.findLastIndex(w => w !== undefined), at = last < 0 ? s.at : from + last, isHere = (number: string) => came.some(w => w.number === number);
    const left = s.ended.filter(e => !came.some(w => isNoLonger(w.text, e.number))), late = left.filter(e => !e.seen && isHere(e.number));
    const had = this.openOf(s).filter(c => isHere(c.number) && !s.had.includes(c.number)), again = had.some(c => c.kind === 'restart' && came.some(w => w.number === c.number && goesOn(w.text)));
    if (left.length === s.ended.length && late.length + had.length === 0 && at === s.at) return true;
    for (const e of late) [e.seen, e.late] = [true, true];
    if (again) for (const e of left) if (e.seen) e.goes = true;
    [s.ended, s.at] = [left, at];
    s.had.push(...had.map(c => c.number));
    this.save();
    return true;
  }

  // What is there to see of one.

  private of(s: Conversation): Now {
    if (!this.now.has(s.id)) this.now.set(s.id, { status: 'unread', next: 0, read: kept(s), missing: 0, modelNext: 0 });
    return this.now.get(s.id)!;
  }
  private openOf = (s: Conversation): Command[] => this.o.journal.open().filter(c => c.session === s.id);
  private startOf = (s: Conversation): Command | undefined => this.openOf(s).find(c => c.kind === 'dispatch');
  private stopsOf = (s: Conversation): Command[] => this.openOf(s).filter(c => c.kind === 'stop');
  /** Put away, with nothing under way: it is asked for no more. */
  private isPut = (s: Conversation): boolean => s.archived !== undefined && this.openOf(s).length === 0;
  private isToStop = (s: Conversation): boolean => this.stopsOf(s).length > 0;
  /** A stop, or what is to be said there, waits for what goes on to let it in. */
  private isAwaited = (s: Conversation): boolean => this.openOf(s).some(c => c.kind === 'stop' || (c.state === 'received' && c.digest !== this.of(s).out));
  /** Words were sent, and are not seen to be there. */
  private isUnseen = (s: Conversation): boolean => s.ended.some(e => !e.seen) || this.openOf(s).some(c => c.kind !== 'stop' && c.state === 'sending');
  private isOwn = (who: Said<number | 'other'>, s: Conversation): boolean => 'ok' in who && who.ok === s.account;
  /** Why nothing can be sent to a session's account now. */
  private held(who: Said<number | 'other'>, s: Conversation): Held | undefined {
    if ('no' in who) return { reason: awayOf(who.no) };
    return who.ok === s.account ? undefined : { reason: 'app-account', detail: String(who.ok) };
  }
  /** When to ask the next time, after an answer. */
  private after = (ms: number, most = REST_MOST): number => this.o.clock() + Math.max(ms, Math.min(most, this.slow * SHARE));
}

/** How many of its steps need not be read again, but for the last of these. */
const kept = ({ at }: Conversation): number => (at === undefined ? 0 : at + 1);
/** One that a restart had go on, and does not any more. */
const stands = ({ goes: _, ...e }: Conversation['ended'][number]): Conversation['ended'][number] => e;
const awayOf = (no: 'closed' | 'signed-out' | 'none' | 'refused' | 'unreadable' | undefined): Exclude<Away, 'app-account'> => (no === 'closed' ? 'app-closed' : no === 'signed-out' ? 'app-signed-out' : 'app-unread');
