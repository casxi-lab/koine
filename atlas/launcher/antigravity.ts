// The sessions of the owner's commands in the Antigravity App (koine/0.4/A02/T04): this file opens one for a signed start and stops it, looks at how
// each is, and refuses what cannot be done there. The journal and how a command is done once are the launcher's own (launcher.ts); app.ts is how the App
// is asked. Without an App in the config its sessions stand as they were, and nothing that comes for one is said to be done.
//
// The launcher waits for nothing, so what takes several answers of the App's is a generator: each tick goes on with it as far as the answers are there. A
// session has one at a time, and that one call at a time. What goes before the call that matters is looked at again after the last answer, within the
// same tick: that the command still stands (a stop ends one that was not sent, and its generator with it), and who is signed in.
//
// The App opens another conversation each time it is asked, so that it is asked once rests on this: `sending` is in the journal first, and who finds it there without
// an id looks for the conversation by its tag, which is of the command's digest, and never asks again. Not to be able to look is not that there is none.
//
// What cannot be read is never taken for at rest, and never for gone. A conversation is gone when its own account is signed in and the App knows none by its id (`stateOf`); and one that
// was never read in its own account may then be in another, for who is signed in can change at any moment.

import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { writeWhole } from '../ledger/agent/store.ts';
import type { Command as Signed } from '../shared/command/command.ts';
import { ANTIGRAVITY } from '../shared/command/stages.ts';
import { quoted } from '../shared/session-text.ts';
import type { AppCalls, Asked, No, Said, Step } from './app.ts';
import { type AppConfig, isMounted } from './config.ts';
import { type Command, isOpen, type Journal } from './journal.ts';
import { numberIn, signedSaid } from './prompts.ts';
import { type AppReport, type AppSession, type Away, type Became, FRESH_MS, type Reason, WHEN, type Why } from './protocol.ts';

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
  /** The numbers of the commands that are in its steps. */
  had: string[];
  /**
   * Those that ended without being done, which the next words that are sent there have to say (prompts.ts, `noLonger`), until they are seen to have been said, or a restart goes on with
   * them: whether each was in the steps when it ended, or came in only since then (`late`).
   */
  ended: { number: string; seen: boolean; late?: true }[];
}

/** What is known of one in this process alone. */
interface Now {
  status: AppSession['status'];
  /** It is not asked before, but for a stop. */
  next: number;
  /** How many of its steps were read, the last of them, and which has the last of the launcher's commands. */
  read: number;
  last?: Step;
  came?: number;
  /** Its own account was seen to be signed in after it was opened; and since when that has none of its id, while its words are awaited. */
  isOwn?: true;
  gone?: number;
  /** Since when it is seen to be at rest. */
  rests?: number;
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
  /** When the last stop of the task's was signed; whether it is told to pause; and whether a session of the launcher's has this name. */
  stoppedAt(task: string): string;
  isPaused(task: string): boolean;
  isTaken(name: string): boolean;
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
/** After this the site has a number of the commands that may still wait in the App. */
const SHOWN = 5;

type Work<T = void> = Generator<undefined, T, void>;
/** What a stop has come to: at rest, for all that can be read; not so in its time; gone; not stopped at all, for the App could not be told (`away`); or nobody can tell (`unknown`). */
type Quiet = { is: 'quiet' | 'quiet-unread' | 'runs' | 'gone' | 'unknown' } | ({ is: 'away' } & Held);
interface Held { reason: Away; detail?: string }

const ACCOUNT = (n: number): string => `${ANTIGRAVITY}-${n}`;
const TAG = (digest: string): string => `atlas-${digest.slice(0, 32)}`;
const nameOf = (s: Conversation): string => s.id.slice(0, 8);
const UNREAD = { no: 'unreadable' } as const;
const NOBODY_KNOWS = { state: 'unknown', reason: 'app-open' } as const satisfies Became;

export class Antigravity {
  readonly sessions: Conversation[];
  private readonly o: AntigravityOptions;
  private readonly file: string;
  private readonly now = new Map<string, Now>();
  /** What goes on, by the session's id; and of the App as a whole. */
  private readonly work = new Map<string, Work>();
  private readonly watches: { next: number; every(): Work; work?: Work }[] = [];
  /** The commands whose turn is over, by digest. */
  private readonly over = new Set<string>();
  /** Who was signed in when that was asked last; and of each session whether something of it ran when the table was read last. */
  private signedIn?: Said<number | 'other'>;
  private behind: Record<string, boolean> = {};
  /** How long the App took for its last answer. */
  private slow = 0;

  constructor(o: AntigravityOptions) {
    this.o = o;
    this.file = path.join(o.state, 'antigravity.json');
    this.sessions = this.kept();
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
  isOver = (c: Command): boolean => isOpen(c) && this.over.has(c.digest);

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
    if (WHEN[c.kind] !== 'idle' && this.o.now() - Date.parse(c.at) > FRESH_MS) return { reason: 'too-late' };
    if (!config && ['stop', 'restart', 'advance'].includes(c.kind)) return { reason: 'app-unset' };
    return c.kind === 'stop' ? { conversation: s } : { reason: 'app-cannot' };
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

  report(): AppReport {
    const who = this.signedIn;
    return {
      app: who === undefined ? 'app-unread' : 'ok' in who ? 'on' : awayOf(who.no), account: who && 'ok' in who ? who.ok : null, accounts: Object.keys(this.o.config!.accounts).map(Number),
      sessions: this.sessions.map(s => {
        const queued = s.ended.filter(e => !e.seen).map(e => e.number).slice(-SHOWN), late = s.ended.filter(e => e.late).map(e => e.number).slice(-SHOWN);
        return { session: nameOf(s), task: s.task, account: s.account, status: this.statusOf(s), asked: s.model, actual: this.of(s).model ?? null, ...(queued.length > 0 && { queued }), ...(late.length > 0 && { late }) };
      }),
    };
  }
  private statusOf(s: Conversation): AppSession['status'] {
    if (!s.app) return s.unsure ? 'unsure' : 'opening';
    const { status } = this.of(s);
    return this.stopsOf(s).length > 0 ? 'stopping' : status === 'idle' && this.behind[s.app] ? 'shell' : status;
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
    if (!this.work.has(s.id)) {
      if (this.o.clock() < this.of(s).next && !(stops.length > 0 && s.app)) return;
      const next = this.next(s, start, stops);
      if (!next) return;
      this.work.set(s.id, next);
    }
    if (this.work.get(s.id)!.next().done) this.work.delete(s.id);
  }

  /** What is to be done next in a session, by how far it is and not by what was done before: so another process goes on with it. */
  private next(s: Conversation, start: Command | undefined, stops: readonly Command[]): Work | undefined {
    if (start?.state === 'received') return this.open(start, s);
    if (!s.app) return s.unsure ? undefined : this.find(start, s);
    if (stops.length > 0) return this.stop(s);
    return start?.state === 'sending' ? this.arrive(start, s) : this.look(start, s);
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
    this.watches[1].next = 0;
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
    const n = this.of(s), last = this.signedIn, who = n.isOwn && last && 'ok' in last ? last : yield* this.who();
    if ('ok' in who && who.ok !== s.account) return yield* this.leave(c, s);
    if ('ok' in who) n.isOwn = true;
    const isRead = 'ok' in who && !this.isToStop(s) && (yield* this.read(s)), state = 'no' in who || this.isToStop(s) ? undefined : yield* this.stateOf(s);
    n.next = this.after(BUSY_MS);
    if (this.isToStop(s)) return;
    n.status = state && 'ok' in state ? state.ok : 'unread';
    if (s.had.includes(c.number)) return this.arrived(c);
    n.gone = state && 'no' in state && state.no === 'none' ? n.gone ?? this.o.clock() : undefined;
    if (n.gone !== undefined && this.o.clock() - n.gone >= REST_MS) return this.isAstray(s) ? this.stray(s, c, NOBODY_KNOWS) : this.end(c, s, NOBODY_KNOWS);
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
    if (isOpen(c)) Object.assign(c, { state: 'delivered', reason: 'app-ledger' });
  }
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
    const { is } = yield* this.quiet(s, true, this.o.now() + FRESH_MS, true);
    yield* this.read(s);
    const became: Became = { state: 'not-followed', reason: 'app-account', ...(!is.startsWith('quiet') && { detail: 'running' }) };
    if (is === 'gone') this.stray(s, c, became);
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
    for (const o of this.stopsOf(s)) this.settle(o, NOBODY_KNOWS);
  }

  /** It ends here, and was not done, for all that is known: the next words in the session are to say so. */
  private end(c: Command, s: Conversation, became: Became): void {
    if (!isOpen(c)) return;
    if (!s.ended.some(e => e.number === c.number)) s.ended.push({ number: c.number, seen: s.had.includes(c.number) });
    this.save();
    this.o.result(c, became);
  }

  // A stop.

  /** Stop a session, for all the stops that have come for it, and say what became of them and of what it was at. */
  private *stop(s: Conversation): Work {
    const { journal, result } = this.o, [first] = this.stopsOf(s), start = this.startOf(s);
    // Of one that was sent by the launcher before this one the App may have heard.
    const isSent = first.state === 'sending';
    if (!isSent) {
      journal.write({ what: 'sending', digest: first.digest, seq: first.seq + 1, from: 0 });
      // Until the App may have heard it, it can go back into the verifier's queue.
      first.state = 'received';
    }
    first.reason = undefined;
    const how = yield* this.quiet(s, start?.state === 'sending' || s.ended.some(e => !e.seen), Date.parse(first.at) + FRESH_MS, isSent, () => (first.state = 'sending'));
    const all = (b: Became) => this.stopsOf(s).forEach(c => result(c, b));
    if (how.is === 'away') return all({ state: 'not-sent', reason: how.reason, detail: how.detail });
    if (how.is === 'unknown') return all({ state: 'not-followed', reason: 'app-unread' });
    if (how.is === 'runs') return all({ state: 'not-followed', reason: 'still-running' });
    const c = this.startOf(s), n = this.of(s);
    if (how.is === 'gone' && this.isAstray(s)) return this.stray(s, c, NOBODY_KNOWS);
    if (c) {
      let isRead = false;
      for (let i = 0; i < 3 && how.is !== 'gone' && !isRead && (!s.had.includes(c.number) || this.isOver(c)); i++) {
        isRead = yield* this.read(s);
        if (!isRead) yield* this.rest(LOOK_MS);
      }
      // Its turn was over, and nothing was begun since, for all that can be read: there is nothing of it that could be gone on with. Of a turn that was stopped before its first step there
      // are the words alone, which are not those of the command.
      const { is, user } = n.last ?? {}, isBegun = is === 'stopped' || (user !== undefined && numberIn(user) !== c.number);
      if (this.isOver(c) && (how.is === 'gone' || (isRead && !isBegun))) this.settle(c, { state: 'no-report', reason: 'app-ledger' });
      else this.end(c, s, s.had.includes(c.number) ? { state: 'not-followed', reason: 'session-stopped' } : { state: 'unknown', reason: how.is === 'gone' ? 'app-open' : 'app-queued' });
    }
    all({ state: 'done', ...(how.is === 'quiet-unread' && { reason: 'background-unread' }) });
    if (how.is === 'gone') this.remove(s);
  }

  /**
   * Have a conversation stop, until it is at rest and nothing of it runs in the background. `unseen`: words were sent and are not in its steps, and may begin a turn only now: so it
   * is looked at for a while more, and stopped again. Who is signed in is looked at only where it does not stop. It is gone when it is found to be twice, ten seconds apart. `until`: when
   * to give up where nobody can tell; `heard`, the App may have had it before; `hears`, it may have now.
   */
  private *quiet(s: Conversation, unseen: boolean, until: number, heard = false, hears: () => void = () => undefined): Work<Quiet> {
    const app = this.o.app!, id = s.app!, { clock } = this.o;
    let isUnread = false, runs: boolean | undefined; // in the background, when that was read last
    for (let began = clock(), again = 0, rests: number | undefined, missing: number | undefined, asks = true; ;) {
      const said: Said<true> | undefined = asks ? yield* this.hear(app.stop(id)) : undefined, isDeaf: boolean = said !== undefined && 'no' in said && (said.no === 'closed' || said.no === 'signed-out');
      const state: Said<'idle' | 'busy' | 'stopping'> = isDeaf ? (said as { no: No }) : yield* this.stateOf(s), isNone = 'no' in state && state.no === 'none';
      missing = isNone ? missing ?? clock() : undefined;
      if (missing !== undefined && clock() - missing >= REST_MS) return { is: 'gone' };
      if (said && ('ok' in said || said.no === 'unreadable')) {
        heard = true;
        hears();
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
        if (is !== undefined) this.behind[id] = runs = is;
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
  private *look(c: Command | undefined, s: Conversation): Work {
    const app = this.o.app!, n = this.of(s), id = s.app!, state = yield* this.stateOf(s, false);
    if (this.isToStop(s)) return;
    if ('no' in state) {
      n.status = state.no === 'none' ? 'lost' : 'unread';
      n.rests = undefined;
    } else {
      if (state.ok !== 'idle') this.works(s);
      const isRead = ((c && !this.isOver(c)) || state.ok === 'busy' || s.ended.some(e => !e.seen)) && (yield* this.read(s));
      n.status = state.ok === 'busy' && isRead && n.last?.is === 'waiting' ? 'waiting' : state.ok;
      n.rests = state.ok === 'idle' ? n.rests ?? this.o.clock() : undefined;
      // At rest right after the words came its turn has not begun: there is no step after them then.
      if (c && isRead && n.rests !== undefined && ((n.came !== undefined && n.read > n.came + 1) || this.o.clock() - n.rests >= REST_MS)) this.over.add(c.digest);
      if (n.model === undefined && this.o.clock() >= n.modelNext && !this.isToStop(s)) {
        const model = yield* this.hear(app.model(id));
        if ('ok' in model) n.model = model.ok.names.includes(s.model) ? s.model : model.ok.names[0] ?? model.ok.is;
        n.modelNext = this.after(WHO_MS);
      }
    }
    n.next = this.after(n.status === 'lost' ? WHO_MS : c && !this.isOver(c) ? BUSY_MS : IDLE_MS);
  }

  /** It is at work: no turn of its commands is over, or none is any more. */
  private works(s: Conversation): void {
    for (const c of this.openOf(s)) this.over.delete(c.digest);
  }

  private *watchWho(): Work {
    yield* this.who();
    this.watches[0].next = this.after(WHO_MS);
  }
  private *watchTable(): Work {
    const ids = this.sessions.flatMap(s => s.app ?? []);
    if (ids.length === 0) return;
    const table = yield* this.hear(this.o.app!.table(ids));
    if ('ok' in table) this.behind = table.ok.behind; // else what was read last stands
    this.watches[1].next = this.after(TABLE_MS, TABLE_REST_MOST);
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
    if ('no' in said) return false;
    // Somebody has taken some of them back.
    if (said.ok.length === 0 && from > 0) {
      n.read = 0;
      return yield* this.read(s);
    }
    n.read = from + said.ok.length;
    n.last = said.ok.at(-1);
    const numbers = said.ok.map(step => (step.user === undefined ? undefined : numberIn(step.user))), came = numbers.filter(x => x !== undefined), at = numbers.findLastIndex(x => x !== undefined);
    if (at >= 0) n.came = from + at;
    const late = s.ended.filter(e => !e.seen && came.includes(e.number)), had = this.openOf(s).map(c => c.number).filter(x => came.includes(x) && !s.had.includes(x));
    for (const e of late) [e.seen, e.late] = [true, true];
    s.had.push(...had);
    if (late.length + had.length > 0) this.save();
    return true;
  }

  // What is there to see of one.

  private of(s: Conversation): Now {
    if (!this.now.has(s.id)) this.now.set(s.id, { status: 'unread', next: 0, read: 0, missing: 0, modelNext: 0 });
    return this.now.get(s.id)!;
  }
  private openOf = (s: Conversation): Command[] => this.o.journal.open().filter(c => c.session === s.id);
  private startOf = (s: Conversation): Command | undefined => this.openOf(s).find(c => c.kind === 'dispatch');
  private stopsOf = (s: Conversation): Command[] => this.openOf(s).filter(c => c.kind === 'stop');
  /** A stop waits for what goes on there to let it in. */
  private isToStop = (s: Conversation): boolean => this.stopsOf(s).length > 0;
  private isOwn = (who: Said<number | 'other'>, s: Conversation): boolean => 'ok' in who && who.ok === s.account;
  /** Why nothing can be sent to a session's account now. */
  private held(who: Said<number | 'other'>, s: Conversation): Held | undefined {
    if ('no' in who) return { reason: awayOf(who.no) };
    return who.ok === s.account ? undefined : { reason: 'app-account', detail: String(who.ok) };
  }
  /** When to ask the next time, after an answer. */
  private after = (ms: number, most = REST_MOST): number => this.o.clock() + Math.max(ms, Math.min(most, this.slow * SHARE));
}

const awayOf = (no: 'closed' | 'signed-out' | 'none' | 'refused' | 'unreadable' | undefined): Exclude<Away, 'app-account'> => (no === 'closed' ? 'app-closed' : no === 'signed-out' ? 'app-signed-out' : 'app-unread');
