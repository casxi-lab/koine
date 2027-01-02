// Carrying out what the owner signed (koine/0.4/A02/T01, design rows 36 to 57): from the verifier's queue to the launcher (launcher.ts),
// and what became of each command back. One round after another (loop.ts), each within one turn of the verifier's, so that nothing else
// is judged in between. Without a launcher in the config nothing of this file is run.
//
// A command is done at most once. For that it is on the disk that it is handed over before it is, and from then on it goes back
// to the queue only when the launcher cannot take it any more. It says that it has not received it (`none`), or that nothing of it was
// sent (`not-sent`); that counts when the time in which it may take it was over before it was asked, or it is another process, or when it had
// said this time that it has it, and gives it back. Any other `not-sent` may be of the time before, with the command still on its way there:
// it could be sent after it was taken back. Whatever cannot be told is `unknown` and ends there: the launcher forgot what it had
// said, or its journal is not the one it was. In the queue everything is looked
// at from the start each time, the last of it right before it is handed over: that it was not taken back and no withdrawal of it waits,
// that its passkey counts, that the ledger still has it, that what it was signed for still holds, and that its session can take it.
//
// A message (koine/0.4/A02/T02, design rows 7 to 27) is for a session, and not for a task: of the ledger nothing is asked for it, and a
// task that is told to pause, or is closed, does not keep it back. What a session answers comes with the launcher's word, and goes to the
// site with the next report; once that has it the launcher is told so, and forgets it. In between it is on the launcher's disk alone.
// Nor does it wait for the session to be at rest, or for another command (OD-D731): it goes after a stop and a pause, and before all that waits. A
// launcher from before that says once that it does, and from then on a message waits here as a step does.
// The notices between the sessions (rows 23 and 24) take the same way to the site, each again whenever it has changed. Nothing here acts on one.
//
// A session in the Antigravity App (koine/0.4/A02/T04) is one of the launcher's like the others, but for this: it says more often why, of a command
// that is under way too. A stop that the App could not be told comes back, waits for that, and is tried again until it is five minutes old. A step waits here for all
// that is in its way there, for in the App it could not be taken back. What ended without being done is named in the words of the next step as not counting any more: so the
// launcher is told of each that the ledger has all the same before it gets one.
//
// A handing over (koine/0.4/A03/T01) names a stage and the session that leads it. The launcher carries that out, unlike all else that is signed about a whole stage, and the ledger has no
// part in it. It goes as a message does, and until it is a day old; where the stage is being handed over already, or its session is one of the app that is still open, or has left no note, the
// launcher says so, and is asked again every half a minute.

import type { TaskNow } from '../ledger/agent/agent.ts';
import { TASKS } from '../ledger/agent/clock.ts';
import type { Place } from '../launcher/journal.ts';
import { type AppSession, type Away, type Became, DAY_MS, FRESH_MS, getsOld, type NoticeReport, type Reply, type SessionReport, TASK_STATES, type TaskFact, WHEN } from '../launcher/protocol.ts';
import { type Command, CommandError, readCommand } from '../shared/command/command.ts';
import { ANTIGRAVITY, APP_STEPS, isAway, isHanding, type Ended, type Stage, STAGES, type Waits } from '../shared/command/stages.ts';
import { actionOf } from '../shared/ledger/advance.ts';
import { type Heard, type Launcher, TAKE_MS, TAKEN } from './launcher.ts';
import { CARRIED, type Entry, IN_LEDGER, type Kept, type State } from './state.ts';
import { type Ledger, Unavailable } from './verifier.ts';

/** How old what the ledger says of the sessions' tasks may be; and of what a command that waits was signed for, or that it cannot say it. */
const FACTS_MS = 15_000, LOOK_MS = 30_000;
/** How long after the App could not be told of a stop that is tried again; a step is after twice as long each time, and after so long at most. */
const AGAIN_MS = 10_000, AGAIN_MOST = 5 * 60_000;
/** What two clocks may be apart (OD-D701). */
const SLACK_MS = 30_000;
/** Commands named to the launcher at once, and of them those that ended in the App. */
const LISTED = 200, ENDED = 100;
/**
 * How long what the sessions said may be in one report, and those that lead a stage, in bytes, so that the report is none that the site refuses (MAX_REPORT of
 * deploy/atlas_server/commands.py) when all else in it is as long as it may be. What there is no room for goes with the next.
 */
export const ROOM = 120 << 10;

/** What a round may do of the verifier's. All but `voidRevoked` throw Unavailable. */
export interface Turn {
  s: State;
  /** Go by what the ledger holds; the digests of the commands that it shows to be done. */
  follow(): Promise<ReadonlySet<string>>;
  tasks: Ledger['tasks'];
  isRevoked(e: Entry): boolean;
  voidRevoked(): Promise<void>;
}

export interface CarrierOptions {
  launcher: Launcher;
  now: () => number;
  /** The machine's clock, in milliseconds. */
  clock: () => number;
  log: (line: string) => void;
}

/** The launcher as the site is told of it: whether it answers, since when not, and what it said last. */
export interface LauncherReport extends Pick<Heard, 'seats' | 'memory' | 'talk' | 'notices' | 'antigravity' | 'leads'> {
  answers: boolean;
  since?: string;
  sessions: SessionReport[];
  paused: string[];
}
/** A session without what it reported and the ledger does not have. */
const mute = ({ unwritten: _, refused: __, ...s }: SessionReport): SessionReport => s;
// For a server that is older, which refuses a whole report for one key or word that it does not know: each of these without what the one before it leaves out, too.
/** Older than that a session in the App says when it was put away (koine/0.4/A02/T04, batch 3): without that, and all else of it stays. */
export const withoutPutAway = ({ antigravity: app, ...r }: LauncherReport): LauncherReport => ({ ...r, ...(app && { antigravity: { ...app, sessions: app.sessions.map(({ archived: _, ...s }) => s) } }) });
/** Whether there is any such in it: else it is the same report once more; and so below. */
export const hasPutAway = ({ antigravity: app }: LauncherReport): boolean => app?.sessions.some(s => s.archived !== undefined) ?? false;
/** Older than the handing over (koine/0.4/A03/T01): without the sessions that lead a stage, and how much of its context each has used. */
export const withoutLeads = (r: LauncherReport): LauncherReport => {
  const { leads: _, sessions, ...rest } = withoutPutAway(r);
  return { ...rest, sessions: sessions.map(({ context: _, ...s }) => s) };
};
/** Whether there is anything of that in it. */
export const hasLeads = ({ leads, sessions }: LauncherReport): boolean => leads !== undefined || sessions.some(s => s.context !== undefined);
/** Older than the sessions in the App. */
export const withoutApp = (r: LauncherReport): LauncherReport => {
  const { antigravity: _, ...rest } = withoutLeads(r);
  return rest;
};
/** Older than messages, notices and reports. */
export const withoutTalk = (r: LauncherReport): LauncherReport => {
  const { talk: _, notices: __, sessions, ...rest } = withoutApp(r);
  return { ...rest, sessions: sessions.map(mute) };
};
/** And older than seats and memory. */
export const asBefore = (r: LauncherReport): LauncherReport => {
  const { seats: _, memory: __, sessions, ...rest } = withoutTalk(r);
  return { ...rest, sessions: sessions.map(({ archived: _, record: __, ...s }) => ({ ...s, status: s.status === 'lost' ? 'stopped' : s.status })) };
};

const saysMore = (s: SessionReport): boolean => s.unwritten !== undefined || s.refused !== undefined;
/** Under way: the launcher has it, or may have it. */
const isOpen = ({ stage }: Entry): boolean => stage?.at === 'given' || stage?.at === 'delivered';
const isQueued = (e: Entry): boolean => e.status === 'accepted' && CARRIED.has(e.kind) && (e.stage?.at ?? 'queued') === 'queued';
const placeOf = ({ id, lines, last }: Place): Place => ({ id, lines, last });
/** None where the format has changed since it came. */
export function commandOf(e: Entry): Command | undefined {
  try {
    return readCommand(e.command);
  } catch (x) {
    if (!(x instanceof CommandError)) throw x;
    return undefined;
  }
}

/** What a command in the queue waits for, since when and since when by the machine's clock that was seen last; and whether the site has taken it. */
interface Wait extends Held { since: string; at: number; taken: boolean }
interface Held { reason: Waits; detail?: string }
const BUSY: Held = { reason: 'busy' }, PAUSED: Held = { reason: 'paused' };

/** Whether what the owner signed for still holds (progress/data/koine-0.4/a02-t01-actions.tsv, `premise`); undefined where the plan is not read. */
function holds(c: Command, t: TaskNow): boolean | undefined {
  const { action, batch } = c.body, isOver = t.state === 'complete' || t.state === 'cancelled';
  if (c.kind === 'pause' || action === 'plan-change' || action === 'notify') return !isOver;
  if (action === 'unblock') return !isOver && t.halted;
  if (t.step === undefined) return undefined;
  return actionOf(t.step.kind) === (c.kind === 'dispatch' ? 'start' : action) && (action !== 'open-batch' || t.step.batch === batch);
}

export class Carrier {
  private readonly o: CarrierOptions;
  /** What the launcher said last, and what it said in this round. */
  private last?: Heard;
  private sync?: Heard;
  /** When it was asked for that, by the machine's clock. */
  private syncedAt = 0;
  /** Since when it does not answer. */
  private away?: string;
  /** What the ledger said last of the tasks that the launcher named, and which it was asked of; and which commands it shows to be done. */
  private facts: Record<string, TaskFact> = {};
  private told: ReadonlySet<string> = new Set();
  private done: ReadonlySet<string> = new Set();
  private asked = -Infinity;
  /** Of the commands of the sessions in the App those which the launcher was told that the ledger has. */
  private counted: string[] = [];
  /** The numbers of the messages whose replies the site has, until the launcher was told so. */
  private has: string[] = [];
  /** The same of the notices, each with the last change of it that the site has. */
  private hasNotices: [number: string, rev: number][] = [];
  private readonly waits = new Map<string, Wait>();
  /** The last wait of each for the App, or for a handing over, which goes on while that is tried again. */
  private readonly tried = new Map<string, Wait>();
  /** Of a step that the launcher has given back for the App: why, when that was last, and how often without that it told of the App itself what was in the way. */
  private readonly returned = new Map<string, Held & { at: number; times: number }>();
  /** When it was looked at last whether what a command was signed for still holds, and why that could not be told, if so. */
  private readonly looked = new Map<string, { at: number; why?: Waits }>();
  /** The commands that the launcher does not understand, by the process that said so. */
  private readonly misfits = new Map<string, string>();
  /** The process of a launcher from before OD-D731: a message waits with it. */
  private waiter?: string;

  constructor(o: CarrierOptions) {
    this.o = o;
    this.away = this.time();
  }

  private time = (): string => new Date(this.o.now()).toISOString().replace(/\.\d+Z$/, 'Z');

  async round(t: Turn): Promise<void> {
    const queue = (...when: string[]) => [...t.s.entries.values()].filter(e => isQueued(e) && when.includes(WHEN[e.kind]));
    await this.listen(t);
    await t.voidRevoked();
    // What does not wait for the session waits for nothing that the ledger is asked here.
    for (const e of [...queue('process', 'now'), ...queue('soon')]) await this.step(t, e);
    // The launcher counts a task as open that it was told nothing of: before it gets a start it knows what the ledger says of each. One that
    // was looked at already waits for the next time that is asked.
    if (this.sync && !this.isTold() && queue('idle').some(e => e.kind === 'dispatch' && !this.looked.has(e.digest)) && (await this.learn(t))) await this.listen(t);
    for (const e of queue('idle')) await this.step(t, e);
    if (this.o.clock() - this.asked >= FACTS_MS) await this.learn(t);
  }

  /** Ask the launcher, and take in what it says of the commands that it has, or may have. */
  private async listen(t: Turn): Promise<void> {
    const open = [...t.s.entries.values()].filter(isOpen).slice(0, LISTED);
    this.sync = await this.ask(t.s, open);
    if (this.sync) for (const e of open) await this.hear(t, e, this.sync.commands[e.digest]);
  }

  /** Whether the launcher has answered in this round. */
  get isAnswered(): boolean {
    return this.sync !== undefined;
  }
  /** Whether the launcher was told of every task that it has named in this round. */
  private isTold = (): boolean => this.sync!.tasks.every(n => this.told.has(n));

  /** Whether a command is under way or waits to be. */
  isBusy = (s: State): boolean => [...s.entries.values()].some(e => isOpen(e) || isQueued(e));

  // What the site is told.

  /** Of a command in the queue: what it waits for. */
  waiting(e: Entry): Stage | undefined {
    if (!isQueued(e)) return undefined;
    const w = this.waits.get(e.digest);
    return { at: 'queued', ...(w && { reason: w.reason, ...(w.detail !== undefined && { detail: w.detail }), since: w.since }) };
  }
  /** Whether it waits for something that the site has not been told. */
  isNews = (e: Entry): boolean => isQueued(e) && this.waits.get(e.digest)?.taken === false;
  taken(digest: string, { reason, detail }: Stage): void {
    const w = this.waits.get(digest);
    if (w && w.reason === reason && w.detail === detail) w.taken = true;
  }
  /**
   * Of more than the site takes, those that are open, then the stopped ones, each with the one first that had a command last, as the launcher names
   * them, and then those that are put away, the last first.
   */
  get report(): LauncherReport {
    const { sessions = [], paused = [], seats, memory, talk, notices, antigravity, leads } = this.last ?? {};
    let room = ROOM;
    const fits = (said: object) => (room -= Buffer.byteLength(JSON.stringify(said)) + 1) >= 0;
    // First those that lead: they are few, and are there in each report.
    const leading = leads?.filter(fits);
    const rank = (s: SessionReport) => (s.archived ? 2 : s.status === 'stopped' || s.status === 'lost' ? 1 : 0), when = (s: SessionReport) => s.archived ?? '';
    const first = [...sessions].sort((a, b) => rank(a) - rank(b) || (when(a) < when(b) ? 1 : when(a) > when(b) ? -1 : 0)).slice(0, TAKEN.SESSIONS);
    return {
      answers: this.away === undefined, ...(this.away && { since: this.away }),
      sessions: first.map(s => (!saysMore(s) || fits([s.unwritten, s.refused]) ? s : mute(s))), paused: paused.slice(0, TAKEN.SESSIONS),
      ...(seats && { seats }), ...(memory && { memory }), ...(talk && { talk: this.untold(talk).filter(fits) }),
      ...(notices && { notices: { ...notices, list: this.changed(notices.list).filter(fits) } }), ...(antigravity && { antigravity }), ...(leading && { leads: leading }),
    };
  }
  private untold = (talk: Reply[] = []): Reply[] => talk.filter(r => !this.has.includes(r.number));
  private changed = (list: NoticeReport[] = []): NoticeReport[] => list.filter(n => !this.hasNotices.some(([number, rev]) => number === n.number && rev >= n.rev));
  /** Of what the sessions said, to the owner and to one another, the numbers of that which the site does not have, and what they reported that the ledger has not: there is news when they are others. */
  get replies(): string[] {
    return [...(this.last?.sessions ?? []).filter(saysMore).map(s => JSON.stringify([s.session, s.unwritten, s.refused])), ...this.untold(this.last?.talk).map(r => r.number), ...this.changed(this.last?.notices?.list).map(n => `${n.number} ${n.rev}`)];
  }
  /** The site has the replies with these numbers, and these notices. */
  replied(numbers: string[], notices: NoticeReport[] = []): void {
    this.has.push(...numbers);
    this.hasNotices.push(...notices.map((n): [string, number] => [n.number, n.rev]));
  }

  // What the launcher says.

  /** Of the commands of the sessions in the App those that are over, or under way, and that the ledger has, the last of them. */
  private ended(s: State): string[] {
    const tasks = (this.last?.antigravity?.sessions ?? []).map(x => `"task":"${x.task}"`);
    if (tasks.length === 0) return [];
    return [...s.entries.values()].filter(e => IN_LEDGER.has(e.kind) && this.done.has(e.digest) && e.stage && (STAGES[e.stage.at].over || isOpen(e)) && tasks.some(t => e.command.includes(t))).map(e => e.digest).slice(-ENDED);
  }

  private async ask(s: State, open: Entry[]): Promise<Heard | undefined> {
    // How far the journal was that has these commands: as this process knows it, or as they were written down with.
    const known = this.last?.journal ?? open.flatMap(e => e.stage!.journal ?? []).sort((a, b) => b.lines - a.lines)[0];
    let a: Heard;
    const has = [...this.has], hasNotices = this.hasNotices.slice(0, LISTED), ended = this.ended(s);
    this.syncedAt = this.o.clock();
    try {
      a = await this.o.launcher.sync({ talk: has, notices: hasNotices, antigravity: true, leads: true, tasks: this.facts, done: [...new Set([...ended, ...open.map(e => e.digest).filter(d => this.done.has(d))])].slice(0, LISTED), commands: open.map(e => e.digest), ...(known && { line: known.lines }) });
    } catch (e) {
      if (!(e instanceof Unavailable)) throw e;
      this.away ??= this.time();
      return undefined;
    }
    // With another journal, or an older copy of it, what it says of a command is worth nothing.
    if (known && (a.journal.id !== known.id || a.journal.line !== known.last)) a.commands = Object.fromEntries(open.map(e => [e.digest, { state: 'unknown' }]));
    this.has = this.has.filter(n => !has.includes(n));
    this.hasNotices = this.hasNotices.filter(n => !hasNotices.includes(n));
    this.counted = ended;
    if (this.away !== undefined) this.o.log('the launcher answers');
    this.away = undefined;
    return (this.last = a);
  }

  /** What the launcher says of a command that it has, or may have; `now`: in its answer to this very handing over. */
  private async hear(t: Turn, e: Entry, b: Became | { state: 'none' }, now = false): Promise<void> {
    const was = e.stage!, sent = was.at === 'delivered' || was.had === 'sending', journal = placeOf(this.sync!.journal);
    const { reason, detail } = b.state === 'none' ? {} as Became : b, why = { reason, detail }, isSame = was.reason === reason && was.detail === detail;
    const back = b.state !== 'received' && (now || was.had !== undefined || this.sync!.process !== was.process || this.syncedAt > was.until!);
    switch (b.state) {
      case 'none':
      case 'not-sent':
      case 'received':
        // It had said more of it than that.
        if (sent || (b.state === 'none' && was.had)) return this.set(t, e, { at: 'unknown' });
        if (back) {
          this.set(t, e, { at: 'queued' });
          // It was not there to take it in time.
          if (b.state !== 'not-sent') return this.wait(e, 'launcher');
          if (!isAway(reason)) return;
          if (e.kind === 'advance') this.returned.set(e.digest, { reason, detail, at: this.o.clock(), times: (this.returned.get(e.digest)?.times ?? 0) + 1 });
          return this.wait(e, reason, detail);
        }
        if (b.state === 'received' && !(was.had && isSame)) this.set(t, e, { ...was, ...why, had: 'received', journal });
        return;
      case 'sending':
        return was.at === 'delivered' || (sent && isSame) ? undefined : this.set(t, e, { ...was, ...why, had: 'sending', journal });
      case 'delivered':
        return was.at === 'delivered' && was.over === b.over && isSame ? undefined : this.set(t, e, { at: 'delivered', ...why, ...(b.over && { over: true }), since: b.since ?? was.since, journal });
    }
    // Its session did not say that it was done; the ledger may.
    if (['no-report', 'merged', 'not-followed'].includes(b.state) && IN_LEDGER.has(e.kind)) {
      if (!(await this.follow(t))) return;
      if (this.done.has(e.digest)) return this.set(t, e, { at: 'done' });
    }
    this.set(t, e, { at: b.state, reason: b.reason, detail: b.detail, since: b.since ?? was.since });
  }

  // What waits.

  private async step(t: Turn, e: Entry): Promise<void> {
    const { s } = t;
    const c = commandOf(e);
    if (!c) return this.end(t, e, 'malformed');
    const signed = Date.parse(c.at);
    if (c.target.stage !== undefined && c.kind !== 'handoff') return this.set(t, e, { at: 'relayed' });
    // Before the first launcher, or the config named none meanwhile: the owner was shown then that it is his to hand on.
    if (!e.carried || (c.kind === 'advance' && signed < s.launcher! + SLACK_MS)) return this.end(t, e, 'before-launcher', e.carried === false ? 'removed' : undefined);
    if (c.kind === 'advance' && c.body.action === 'start') return this.end(t, e, 'no-account');
    if (c.kind === 'handoff' && this.o.now() - signed > DAY_MS) return this.end(t, e, 'too-old');
    const waits = this.waits.get(e.digest), again = c.kind !== 'advance' && isAway(waits?.reason) ? AGAIN_MS : isHanding(waits?.reason) ? LOOK_MS : 0;
    if (getsOld(c.kind) && this.o.now() - signed > FRESH_MS) {
      const why = !this.sync || waits?.reason === 'launcher' ? 'no-launcher' : isAway(waits?.reason) ? waits.reason : 'too-late';
      return this.end(t, e, why, isAway(why) ? waits!.detail : undefined);
    }
    if (s.withdrawalWaits(e.digest)) return;
    if (!this.sync) return this.wait(e, 'launcher');
    if (waits && this.o.clock() - waits.at < again) return;
    if (this.misfits.get(e.digest) === this.sync.process) return this.wait(e, 'launcher-old');

    const held = this.heldUp(s, e, c) ?? (c.kind === 'dispatch' && !this.isTold() ? { reason: 'ledger' } satisfies Held : undefined);
    // What the launcher tells of the App itself is not waited for any longer than it is so.
    if (isAway(held?.reason)) this.returned.delete(e.digest);
    const back = this.returned.get(e.digest), why = held ?? (back && this.o.clock() - back.at < Math.min(AGAIN_MS * 2 ** (back.times - 1), AGAIN_MOST) ? back : undefined);
    if (IN_LEDGER.has(c.kind) || c.kind === 'pause') {
      const last = this.looked.get(e.digest), first = last?.why ? { reason: last.why } : why;
      if (first && last && this.o.clock() - last.at < LOOK_MS) return this.wait(e, first.reason, first.detail);
      const still = await this.premise(t, e, c);
      if (!isQueued(e)) return; // something else became of it in the ledger
      if (still === false) return this.end(t, e, 'premise');
      // A pause does not wait for the ledger: it is only not said to a task that is over.
      const cannot = still !== true && c.kind !== 'pause' ? still : undefined;
      this.looked.set(e.digest, { at: this.o.clock(), why: cannot });
      if (cannot) return this.wait(e, cannot);
    }
    if (why) return this.wait(e, why.reason, why.detail);
    if (c.kind === 'advance' && this.inApp(c) && this.ended(s).some(d => !this.counted.includes(d))) return; // the next round tells it
    return t.isRevoked(e) ? t.voidRevoked() : this.handOver(t, e);
  }

  /** Why its session cannot take it now, by what the launcher said in this round: so nothing is handed over only to come back. */
  private heldUp(s: State, e: Entry, c: Command): Held | undefined {
    const { sessions, paused, antigravity, leads = [] } = this.sync!, when = WHEN[c.kind], { task } = c.target;
    if (when === 'process') return undefined;
    const inApp = this.inApp(c);
    if (inApp && c.kind === 'advance') {
      // What is not done there, and what nobody can do in it, is the launcher's to refuse: it waits for nothing.
      if (!APP_STEPS.includes(c.body.action)) return undefined;
      if (paused.includes(inApp.task)) return PAUSED;
      if (antigravity!.app !== 'on' || antigravity!.account === null) return { reason: antigravity!.app === 'on' ? 'app-unread' : antigravity!.app };
      if (antigravity!.account !== inApp.account) return { reason: 'app-account', detail: String(antigravity!.account) };
      if (inApp.status === 'unread') return { reason: 'app-unread' };
      return !['unsure', 'lost', 'idle', 'shell'].includes(inApp.status) || this.othersFor(s, e, inApp) ? BUSY : undefined;
    }
    const session = task === undefined ? [...sessions, ...leads].find(x => x.session === c.target.session) : sessions.find(x => x.task === task);
    // The numbers of its accounts are not those of Claude Code: what is in its way there only the launcher can say.
    if (c.kind === 'dispatch' && c.body.workspace === ANTIGRAVITY && antigravity) return paused.includes(task!) ? PAUSED : undefined;
    if (when === 'now' || (when === 'soon' && this.waiter !== this.sync!.process)) return session?.status === 'other' ? BUSY : undefined;
    if (c.kind === 'dispatch' && session && session.account !== c.account) return undefined; // that is what the launcher will say
    if (task !== undefined && paused.includes(task)) return PAUSED;
    if (!session) return undefined;
    return !['stopped', 'lost', 'idle', 'shell'].includes(session.status) || this.othersFor(s, e, session) ? BUSY : undefined;
  }
  private inApp = (c: Command): AppSession | undefined => this.sync!.antigravity?.sessions.find(x => x.task === c.target.task);
  /** Whether another command is under way for a session, and its turn is not over. */
  private othersFor(s: State, e: Entry, { task, session }: { task?: string; session: string }): boolean {
    // Two that name no task are not of the same one for that.
    return [...s.entries.values()].filter(o => o !== e && isOpen(o) && !o.stage!.over).map(o => commandOf(o)?.target).some(o => (task !== undefined && o?.task === task) || o?.session === session);
  }

  private async premise(t: Turn, e: Entry, c: Command): Promise<boolean | Waits> {
    if (IN_LEDGER.has(c.kind) && !(await this.follow(t))) return 'ledger';
    if (!isQueued(e)) return false;
    const task = c.target.task!, { commit } = (c.body.basis ?? {}) as { commit?: string };
    try {
      const said = await t.tasks([task], c.kind === 'dispatch' ? { fresh: true } : commit === undefined ? {} : { commit });
      return typeof said === 'string' ? said : holds(c, said[task]) ?? 'plan-unread';
    } catch (x) {
      if (!(x instanceof Unavailable)) throw x;
      return 'ledger';
    }
  }

  private async handOver(t: Turn, e: Entry): Promise<void> {
    const { process, journal } = this.sync!, until = this.o.clock() + TAKE_MS;
    this.set(t, e, { at: 'given', until, process, journal: placeOf(journal) });
    let a;
    try {
      a = await this.o.launcher.do({ command: e.command, ...(e.brief === undefined ? {} : { brief: e.brief }), until, process });
    } catch (x) {
      if (!(x instanceof Unavailable)) throw x;
      // It may have it: the next round asks. Nothing else goes to one that does not answer.
      this.away ??= this.time();
      this.sync = undefined;
      return;
    }
    if (a.ok) return this.hear(t, e, a, true);
    if (a.code === 'bad-request') this.misfits.set(e.digest, process);
    const why = a.code === 'wait' ? a.why : undefined;
    if (why !== undefined && why !== 'other' && !isHanding(why) && WHEN[e.kind] === 'soon') this.waiter = process;
    this.set(t, e, { at: 'queued' });
    if (a.code === 'wait' && isHanding(why)) return this.wait(e, why, a.detail);
    this.wait(e, a.code === 'late' ? 'launcher' : a.code === 'bad-request' ? 'launcher-old' : a.why === 'paused' ? 'paused' : 'busy');
  }

  // What the ledger says.

  /** Go by what the ledger holds; false when it cannot be asked. */
  private async follow(t: Turn): Promise<boolean> {
    try {
      this.done = await t.follow();
      return true;
    } catch (x) {
      if (!(x instanceof Unavailable)) throw x;
      return false;
    }
  }

  /** Ask what the launcher is to know with the next `sync`, of all tasks that it named; while the ledger cannot be asked, what it said last stands, with the time it is of. Whether there is something to tell. */
  private async learn(t: Turn): Promise<boolean> {
    const names = this.last?.tasks ?? [], facts: Record<string, TaskFact> = {};
    if (names.length === 0) {
      [this.facts, this.told] = [facts, new Set()];
      return false;
    }
    this.asked = this.o.clock();
    if (!(await this.follow(t))) return false;
    try {
      for (let i = 0; i < names.length; i += TASKS) {
        const of = names.slice(i, i + TASKS), at = this.time(), read = this.o.clock(), said = await t.tasks(of);
        if (typeof said === 'string') return false;
        // The launcher refuses the whole request for one state that it does not know.
        for (const n of of) if (TASK_STATES.includes(said[n]?.state)) facts[n] = { state: said[n].state, at, read, ...(said[n].by !== undefined && { by: said[n].by }) };
      }
      this.facts = facts;
      this.told = new Set(names);
      return true;
    } catch (x) {
      if (!(x instanceof Unavailable)) throw x;
      return false;
    }
  }

  // What is kept.

  private end = (t: Turn, e: Entry, reason: Ended | Away | 'malformed', detail?: string): void => this.set(t, e, { at: 'not-done', reason, detail });

  private set(t: Turn, e: Entry, { reason, detail, ...stage }: Kept): void {
    const was = e.stage;
    t.s.setStage(e, { ...stage, ...(reason && { reason }), ...(detail !== undefined && { detail }) });
    for (const m of [this.waits, this.looked]) m.delete(e.digest);
    if (stage.at !== 'queued' && stage.at !== 'given') [this.tried, this.returned].forEach(m => m.delete(e.digest));
    if (was?.at !== stage.at || stage.over) this.o.log(`${e.number} ${e.kind}: ${[stage.at, reason, detail].filter(Boolean).join(' ')}`);
  }

  private wait(e: Entry, reason: Waits, detail?: string): void {
    const isIt = (w: Wait | undefined) => w?.reason === reason && w.detail === detail, tried = this.tried.get(e.digest);
    if (isIt(this.waits.get(e.digest))) return;
    const w = { reason, ...(detail !== undefined && { detail }), since: isIt(tried) ? tried!.since : this.time(), at: this.o.clock(), taken: false };
    this.waits.set(e.digest, w);
    if (isAway(reason) || isHanding(reason)) this.tried.set(e.digest, w);
    this.o.log(`${e.number} ${e.kind}: queued ${[reason, detail].filter(Boolean).join(' ')}`);
  }
}
