// How one session hands a project's stage over to another (koine/0.4/A03/T01, design rows 31 to 50): one signed command, and five steps. The old session is told to write its note; once it has
// said that it is done, and the note is there, and it is at rest, it is stopped; once its process is gone the new one is opened in the account that the owner has chosen; and that is told to
// take over. Of one that has stopped already there is only its note to look for. One of the app is asked and closed by the owner, and its command waits for that in the verifier's queue.
//
// Two things hold whatever happens. The old session is not stopped before it has handed over: what it said, and the note with this command's number, are both wanted. And there is never more
// than one process of a stage: the new session is not opened while the old one has one, or any other session of the stage in any account, or one that cannot be read. What cannot be told
// ends the handing over, or is waited for, and the site is told why.
//
// Each step is written down before it is taken (leads.ts), so that the next launcher goes on from there. How a text gets into a session, when it is said again and what may come of it is the
// launcher's own, the same as of a message (launcher.ts, again.ts): here is only what follows from that (`came`). The handing over is of the one session first, and then of the other
// (`Command.session`), so that it is in one line with the messages of whichever has it.

import path from 'node:path';
import { recordsOf, type SessionFile } from './claude.ts';
import type { Config } from './config.ts';
import { findNote, type Kept, type Lengths, lengthsOf, type Note, notesOf, numberLine, numbersFor } from './handoff-notes.ts';
import { type Command, isOpen, type Journal } from './journal.ts';
import type { Handover, Lead, Leads } from './leads.ts';
import type { Other } from './others.ts';
import { handOverSaid, standsSaid, takeOverSaid } from './prompts.ts';
import { type Became, DAY_MS, type LeadReport, LEADS, type Reason, type SessionReport, type Tuning, type Why } from './protocol.ts';

/** How long the old session is at rest before it is stopped; and how long an account that cannot be read is waited for, once it has. */
const REST_MS = 10_000, UNREAD_MS = 120_000;

/** What the steps may do to a session, and see of it: the launcher does all of it, as for any other command. */
export interface HandoffSight {
  /** Say the command in this session, or see what came of it: what does is told to `came`. */
  say(c: Command, s: Lead): void;
  /** Have it run, one step further each time; or why it cannot. */
  rouse(s: Lead, by: string): 'ready' | 'going' | { became: Became };
  /** Stop its process, a little further each time. `anew`: also where that was given up before. */
  quit(s: Lead, anew: boolean): 'gone' | 'going' | 'stuck';
  fileOf(s: Lead): SessionFile | undefined;
  /** The commands under way for it. */
  openOf(s: Lead): Command[];
  /** An earlier launcher had begun to open it, and it is being stopped for that. */
  isHalfOpen(s: Lead): boolean;
  /** The account that has another session of its stage now; or `unread-3`. */
  beside(s: Lead): string | undefined;
  /** Write down what came of it, which is its end. */
  conclude(c: Command, b: Became): void;
  /** What is to be said of it from now on; none, nothing. How it was said before is forgotten. */
  brief(c: Command, text?: string): void;
  newId(): string;
  /** What the config does not have of what the new session is to be opened with, or one of the two was. */
  missing(h: Handover): 'account' | 'workspace' | undefined;
}

export interface HandoffsOptions {
  config: Config;
  journal: Journal;
  leads: Leads;
  sight: HandoffSight;
  now: () => number;
  /** The machine's clock, in milliseconds. */
  clock: () => number;
  log?: (line: string) => void;
}

/** What is to be done with one that has just come. */
export type Judged = { handover: Handover } | { reason: Reason; detail?: string } | { why: Why; detail?: string };
/** What was looked at before one is taken: what keeps any session from being opened, and who else has the stage, but for the old session. */
export interface Before {
  cannot?: 'volume' | 'files';
  elsewhere?: string;
  /** The old session, where it is one of the app and is open, with the stages and tasks that its names are of. */
  app?: Other & { stages: string[]; tasks: string[] };
  /** It was so, and its process is still there: Claude Code takes its file away first. */
  isClosing?: boolean;
}

const utc = (ms: number): string => new Date(ms).toISOString().replace(/\.\d+Z$/, 'Z');
const nameOf = (id: string) => id.slice(0, 8);
const isUnreadAt = (where: string) => where.startsWith('unread-');

export class Handoffs {
  private readonly o: HandoffsOptions;
  private readonly leads: Leads;
  /** Of each old session that is to be stopped once it is at rest: since when this process has seen it so, and since when its file says it. */
  private readonly resting = new Map<string, { at: number; since: number }>();
  /** Since when an account cannot be read that has to be. */
  private readonly unread = new Map<string, number>();
  private left = 0;

  constructor(o: HandoffsOptions) {
    this.o = o;
    this.leads = o.leads;
  }

  /** What is left of an earlier launcher: each goes on from its last step, or has its end written down. */
  resume(): void {
    // One without a session was not to be begun, and the launcher was stopped before it had written down why: it is looked at anew.
    for (const c of this.leads.lost) this.o.sight.conclude(c, { state: c.session === undefined ? 'not-sent' : 'unknown' });
    for (const h of [...this.leads.handovers]) {
      const c = this.commandOf(h);
      // By the roster the journal is an older copy of the one that it went with.
      if (!isOpen(c)) {
        this.leads.end(h, { state: 'unknown' });
        this.leads.over(h);
        continue;
      }
      if (h.end) {
        this.conclude(c, h, h.end);
        continue;
      }
      // The config was changed meanwhile: there is no place for its note any more, or nothing to open one of the two with.
      const gone = !this.o.config.handoffs ? 'handoffs' : this.o.sight.missing(h);
      if (gone) {
        this.end(c, h, { state: 'not-followed', reason: 'not-allowed', detail: gone });
        continue;
      }
      if (h.step === 'asked') this.o.sight.brief(c, this.textOf(h));
      else this.turnTo(c, h);
      this.show(c, h);
    }
  }
  private commandOf = (h: Handover): Command => this.o.journal.commands.get(h.digest)!;

  // When one comes.

  /** Whether it is taken, with what; or why it is not, or not now (progress/data/koine-0.4/a03-t01-states.tsv, 1 to 4 and 22 to 27). `look`: at the accounts, once all else is as it has to be. */
  judge(c: { number: string; at: string; digest: string; stage: string; session: string; account: number }, isOfTask: boolean, stoppedAt: string, look: (old: Lead | undefined, workspace: string) => Before): Judged {
    const { handoffs, accounts } = this.o.config, no = (detail: string): Judged => ({ reason: 'not-allowed', detail });
    if (this.o.now() - Date.parse(c.at) > DAY_MS) return { reason: 'too-old' };
    if (!handoffs) return no('handoffs');
    if (!Object.hasOwn(accounts, c.account)) return no('account');
    if (isOfTask) return no('task');
    const old = this.leads.sessions.find(s => nameOf(s.id) === c.session);
    if (old && old.stage !== c.stage) return no('stage');
    if (old && (old.handed || this.leads.lastOf(c.stage) !== old)) return no('last');
    if (c.at <= stoppedAt) return { reason: 'session-stopped' };
    if (this.leads.handovers.some(h => h.stage === c.stage)) return { why: 'handing' };
    const workspace = old?.workspace ?? handoffs.workspace;
    if (!Object.hasOwn(this.o.config.workspaces, workspace)) return no('workspace');
    const { cannot, elsewhere, app, isClosing } = look(old, workspace);
    if (app && !app.stages.includes(c.stage)) return no(app.tasks.length > 0 ? 'task' : 'stage');
    if (cannot) return { reason: 'not-opened', detail: cannot };
    if (elsewhere) return { reason: 'elsewhere', detail: elsewhere };
    const handover = { digest: c.digest, number: c.number, stage: c.stage, account: c.account };
    if (old?.run) {
      const file = this.o.sight.fileOf(old);
      if (file && file.id !== old.id) return { why: 'other' };
      return { handover: { ...handover, old: { id: old.id, account: old.account }, step: 'asked' } };
    }
    if (app || isClosing) return { why: 'old-open' };
    const apart = this.leads.apps.find(a => nameOf(a.id) === c.session && a.stage === c.stage), kept = old?.kept ?? apart?.kept, { id, account, record } = this.recordOf(old?.id ?? apart?.id ?? c.session);
    const found = this.find(c.stage, c.number, kept, record);
    if ('count' in found) {
      const detail = found.count > 1 ? { detail: String(found.count) } : {};
      return old ? { reason: 'no-note', ...detail } : { why: 'no-note', ...detail };
    }
    // One of the app was closed by the owner when it had written all. One of the launcher's that has not said that it is done may have been stopped in the middle of it.
    const isPartial = old !== undefined && (found.number === kept?.number ? kept.partial === true : true);
    return { handover: { ...handover, old: old ? { id: old.id, account: old.account } : { id, ...(account !== undefined && { account }), app: true }, step: 'opening', note: { ...found, ...(isPartial && { partial: true as const }) }, ...(record && { record }) } };
  }
  private find = (stage: string, number: string, kept?: Kept, record?: Lengths) => findNote(notesOf(this.o.config.handoffs!.dir, stage), numbersFor(number, kept, record));

  /**
   * How long the records of a session are now in all the accounts, by its id or the first eight characters of it; and its id and account, where there is one alone.
   * `isKept`: to be compared with later, when all have to be read; until then an account that cannot be read now is left out.
   */
  private recordOf(name: string, isKept = false): { id: string; account?: number; record?: Lengths } {
    const { accounts } = this.o.config, all = Object.fromEntries(Object.entries(accounts).map(([n, dir]) => [n, recordsOf(dir, name)])), ids = [...new Set(Object.values(all).flatMap(of => (of ?? []).map(r => r.id)))];
    const record = ids.length === 1 ? lengthsOf(Object.keys(accounts).filter(n => !isKept || all[n] !== undefined), n => all[n]?.map(r => r.size)) : undefined, has = Object.keys(accounts).filter(n => (all[n] ?? []).length > 0);
    return { id: ids.length === 1 ? ids[0] : name, ...(has.length === 1 && ids.length === 1 && { account: Number(has[0]) }), ...(record && { record }) };
  }

  /** It is written down here before the journal has it. */
  begin = (h: Handover): void => this.leads.begin(h);
  /** The journal has it, and it is the launcher's now. */
  begun(c: Command): void {
    const h = this.leads.of(c.digest)!;
    this.o.sight.brief(c, this.textOf(h));
    if (h.step === 'opening') c.since = utc(this.o.now());
    this.show(c, h);
  }

  /** Whether the stage is between its two sessions: nothing else is to open one of them then. */
  isBetween = (stage: string): boolean => this.leads.handovers.some(h => h.stage === stage && (h.step === 'stopping' || h.step === 'opening'));
  isUnderWay = (stage: string): boolean => this.leads.handovers.some(h => h.stage === stage);

  // How one goes on.

  step(c: Command): void {
    const h = this.leads.of(c.digest);
    if (h?.step === 'asked') this.ask(c, h);
    if (h?.step === 'handed') this.rest(c, h);
    if (h?.step === 'stopping') this.stop(c, h);
    if (h?.step === 'opening') this.open(c, h);
    if (h?.step === 'told') this.tell(c, h);
    if (h) this.show(c, h);
  }

  /** What the site is told is how far it is; that it came into another turn, and is said again after that, the launcher has put there itself. */
  private show(c: Command, h: Handover): void {
    if (!isOpen(c) || (h.step === 'asked' && c.state !== 'delivered')) return;
    c.state = 'delivered';
    // Until the new session has what it is told it is still being opened, as far as anybody can see.
    const is = h.step === 'stopping' ? 'handed' : h.step === 'told' && c.since === undefined ? 'opening' : h.step;
    c.detail = h.step === 'asked' || h.step === 'told' ? (c.detail ?? is) : is;
  }

  private ask(c: Command, h: Handover): void {
    const old = this.leads.byId(h.old.id);
    if (c.seq === 0) {
      // An earlier launcher had begun to open it, and it is being stopped for that, as for any other command.
      if (old && this.o.sight.isHalfOpen(old)) return;
      // It is not opened for this. So the verifier has it again, and it is judged as of one that has stopped.
      if (!old?.run) return this.conclude(c, h, { state: 'not-sent' });
      if (this.o.now() - Date.parse(c.at) > DAY_MS) return this.conclude(c, h, { state: 'not-done', reason: 'too-old' });
    }
    if (!old) return this.end(c, h, { state: 'not-followed', reason: 'session-stopped', detail: 'asked' });
    this.o.sight.say(c, old);
  }

  /** It has handed over, and is stopped once it has been at rest for ten seconds: with an agent or a command in the background it is not. */
  private rest(c: Command, h: Handover): void {
    const { sight, clock } = this.o, old = this.leads.byId(h.old.id), isStopped = this.isStopped(h.old.id, c);
    if (!old?.run) return this.end(c, h, { state: 'not-followed', reason: 'session-stopped', detail: 'handed' });
    const open = sight.openOf(old).filter(o => o !== c);
    if (isStopped) return open.some(o => o.kind === 'stop') ? undefined : this.end(c, h, { state: 'not-followed', reason: 'still-running', detail: 'handed' });
    const file = sight.fileOf(old), was = this.resting.get(h.digest);
    // What goes on in it since then is not in the note.
    if (file && file.id !== old.id) return this.end(c, h, { state: 'not-followed', reason: 'cleared', detail: 'asked' });
    // A message that was just sent, for the first time or once more, is not in its turn yet; nor one that came into another turn, and is to be said again.
    if (!file || file.status !== 'idle' || open.some(o => o.state === 'received' || o.state === 'sending' || o.detail === 'merged')) return void this.resting.delete(h.digest);
    if (was?.since !== file.since) return void this.resting.set(h.digest, { at: clock(), since: file.since });
    if (clock() - was.at < REST_MS) return;
    this.resting.delete(h.digest);
    // It may have been hours since it said so, and the note may be another by now, or have another name.
    const found = this.find(h.stage, h.number);
    if ('count' in found) return this.noNote(c, h, found.count);
    Object.assign(h, { step: 'stopping', note: found satisfies Note });
    this.leads.save();
    sight.quit(old, true);
  }

  private stop(c: Command, h: Handover): void {
    const old = this.leads.byId(h.old.id), now = old ? this.o.sight.quit(old, false) : 'gone';
    if (now === 'going') return;
    if (now === 'stuck') return this.end(c, h, { state: 'not-followed', reason: 'still-running', detail: 'handed' });
    if (this.isStopped(h.old.id, c)) return this.end(c, h, { state: 'not-followed', reason: 'session-stopped', detail: 'handed' });
    const { record } = this.recordOf(h.old.id, true);
    Object.assign(h, { step: 'opening', ...(record && { record }) });
    c.since = utc(this.o.now());
    this.leads.save();
  }

  private open(c: Command, h: Handover): void {
    const { sight, config } = this.o, ended = (reason: Reason, detail: string) => this.end(c, h, { state: 'not-followed', reason, detail });
    let next = this.leads.byId(h.next);
    if (next && sight.isHalfOpen(next)) return;
    if (this.isStopped(h.next, c)) return next && sight.openOf(next).some(o => o.kind === 'stop') ? undefined : ended(next?.run ? 'not-taken-over' : 'session-stopped', next?.run ? 'elsewhere' : 'opening');
    // The owner has stopped the old one meanwhile, or somebody has opened another: then this one is not to be there either. It was told nothing yet.
    if (h.beside !== undefined || this.isStopped(h.old.id, c)) {
      if (next?.run && sight.quit(next, false) === 'going') return;
      return next?.run ? ended('not-taken-over', 'elsewhere') : h.beside !== undefined ? ended('not-taken-over', h.beside) : ended('session-stopped', 'opening');
    }
    if (!next) {
      const old = this.leads.byId(h.old.id), { model, effort, ultracode } = old ?? config.defaults;
      next = { id: sight.newId(), stage: h.stage, account: h.account, workspace: old?.workspace ?? config.handoffs!.workspace, model, effort, ultracode, from: { id: h.old.id, ...(h.old.account !== undefined && { account: h.old.account }) } };
      this.leads.toBeOpened(h, next);
      this.turnTo(c, h);
    }
    // It was ready, and has ended before this was written down.
    if (next.version !== undefined && !next.run) return ended('session-stopped', 'opening');
    const now = sight.rouse(next, c.digest);
    if (now === 'going') return void this.unread.delete(h.digest);
    if (now !== 'ready') {
      const { reason, detail = '' } = now.became, isUnread = reason === 'elsewhere' && isUnreadAt(detail);
      if (isUnread && this.isWaitedFor(h)) return;
      return ended('not-taken-over', (reason === 'elsewhere' && !isUnread) || detail === '' ? 'elsewhere' : detail);
    }
    // One that was opened in the same moment was in no list yet when that was looked at.
    const beside = sight.beside(next);
    if (beside !== undefined) {
      if (isUnreadAt(beside) && this.isWaitedFor(h)) return;
      h.beside = isUnreadAt(beside) ? beside : 'elsewhere';
      this.leads.save();
      return void sight.quit(next, false);
    }
    this.leads.opened(h);
    this.turnTo(c, h);
  }

  /** Whether an account that cannot be read has still time to be. */
  private isWaitedFor(h: Handover): boolean {
    if (!this.unread.has(h.digest)) this.unread.set(h.digest, this.o.clock());
    return this.o.clock() - this.unread.get(h.digest)! < UNREAD_MS;
  }

  private tell(c: Command, h: Handover): void {
    const next = this.leads.byId(h.next);
    if (!next || (c.seq === 0 && !next.run)) return this.end(c, h, { state: 'not-followed', reason: 'session-stopped', detail: 'told' });
    this.o.sight.say(c, next);
  }

  /** From here on it is the new session's. To that one it is said for the first time. */
  private turnTo(c: Command, h: Handover): void {
    c.session = h.next ?? h.old.id;
    c.seq = this.leads.saidTo(h, 'new');
    if (h.step === 'told') c.since = undefined;
    this.o.sight.brief(c, this.textOf(h));
  }

  /** Whether a stop of the owner's has come for this session since the handing over did; also where it has outlived that. What he had signed after it before, `judge` has looked at. */
  private isStopped(id: string | undefined, c: Command): boolean {
    const all = [...this.o.journal.commands.values()];
    return id !== undefined && all.slice(all.indexOf(c) + 1).some(o => o.kind === 'stop' && o.session === id && o.state !== 'not-done');
  }

  // What came of a saying.

  /** That it is said now: before the journal has that. */
  toBeSent(c: Command): void {
    const h = this.leads.of(c.digest)!;
    this.leads.toBeSent(h, h.step === 'told' ? 'new' : 'old');
  }

  /**
   * Whether 做了 of the old session counts, where it was said of a turn that the text came into, or of the time before: by what Claude Code puts around it there it is not to do it, and
   * yet it may have. So it does where the note is there. Of the new session it counts as of any other.
   */
  isDone(c: Command, isItsTurn: boolean): boolean {
    const h = this.leads.of(c.digest);
    return h?.step !== 'asked' || isItsTurn || !('count' in this.find(h.stage, h.number));
  }

  /** What came of it in the one of the two that has it: it goes on, or that is its end. */
  came(c: Command, b: Became): void {
    const h = this.leads.of(c.digest), { state, reason } = b;
    if (!h) return this.o.sight.conclude(c, b);
    if (h.step === 'told') return this.end(c, h, state === 'done' ? { state, ...(!h.replied && { reason: 'no-list' }) } : state === 'not-sent' ? { state: 'not-followed', reason: 'cleared', detail: 'told' } : { state, ...(reason && { reason }), detail: 'told' });
    if (c.seq === 0) return this.conclude(c, h, b);
    if (state !== 'done') return this.end(c, h, { state, ...(reason && { reason }), detail: 'asked' });
    const found = this.find(h.stage, h.number);
    if ('count' in found) return this.noNote(c, h, found.count);
    Object.assign(h, { step: 'handed', note: found satisfies Note });
    c.since = utc(this.o.now());
    this.leads.save();
    this.o.sight.brief(c);
    this.o.log?.(`${c.number} handoff: handed`);
  }

  private noNote = (c: Command, h: Handover, count: number): void => this.end(c, h, { state: 'not-followed', reason: 'no-note', detail: count > 1 ? `asked-${count}` : 'asked' });

  /** Whether the session answers what it was told to: that is the new one alone, once. What it says goes to the site, and ends nothing. */
  takesReply = (c: Command, s: { id: string }): boolean => c.seq > 0 && c.session === s.id && this.leads.of(c.digest)?.step === 'told';
  hasReplied = (c: Command): boolean => this.leads.of(c.digest)?.replied === true;
  replied(c: Command): void {
    const h = this.leads.of(c.digest);
    if (!h || h.replied) return;
    h.replied = true;
    this.leads.save();
  }

  /** What came of it is here before the journal has it; and what the old session's record is, where that has stopped: its note may count for the next one. */
  private end(c: Command, h: Handover, b: Became): void {
    const old = this.leads.byId(h.old.id);
    if (h.step !== 'told' && !h.record && old && !old.run) {
      const { record } = this.recordOf(old.id, true);
      if (record) h.record = record;
    }
    this.leads.end(h, b);
    this.conclude(c, h, b);
  }
  private conclude(c: Command, h: Handover, b: Became): void {
    for (const m of [this.resting, this.unread]) m.delete(h.digest);
    this.o.sight.conclude(c, b);
    this.leads.over(h);
  }

  // What is said.

  private textOf(h: Handover): string {
    const dir = notesOf(this.o.config.handoffs!.dir, h.stage);
    return h.step === 'asked' ? handOverSaid({ stage: h.stage, account: h.account, line: numberLine(h.number), dir }) : takeOverSaid({ stage: h.stage, from: h.old.account, file: path.join(dir, h.note?.file ?? ''), partial: h.note?.partial });
  }

  /** What a session that leads a stage is to know when it is opened again; none, it goes on as it was. */
  standsOf(s: Lead): string | undefined {
    const last = this.leads.lastOf(s.stage);
    return last && last !== s ? standsSaid({ now: last.account }) : s.failed ? standsSaid('failed') : undefined;
  }

  // What the site has of them.

  report(statusOf: (s: Lead) => SessionReport['status'], actual: (s: Lead) => Tuning & { context: number | null }): LeadReport[] {
    const rank = (s: Lead) => (s.run ? 0 : this.leads.lastOf(s.stage) === s ? 1 : 2), { sessions } = this.leads;
    const all = sessions.map((s, i) => ({ s, i, rank: rank(s) })).sort((a, b) => a.rank - b.rank || b.i - a.i), left = Math.max(0, all.length - LEADS);
    if (left !== this.left && left > 0) this.o.log?.(`${left} of the sessions that lead a stage are not told to the site, for it takes ${LEADS}`);
    this.left = left;
    return all.slice(0, LEADS).map(({ s }) => {
      const { context, ...is } = actual(s), status = statusOf(s);
      return {
        session: nameOf(s.id), stage: s.stage, account: s.account, status, ...(context !== null && status !== 'other' && { context }), asked: { model: s.model, effort: s.effort, ultracode: s.ultracode }, actual: is, from: nameOf(s.from.id),
        ...(s.handed && { handed: { session: nameOf(s.handed.id), account: s.handed.account, at: s.handed.at } }), ...(!s.run && s.kept && { note: s.kept.partial ? ('partial' as const) : ('whole' as const) }),
      };
    });
  }
}
