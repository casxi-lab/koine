// The notices between the sessions (koine/0.4/A02/T02, design rows 1, 4 and 35 to 52): one session sends with `notify` what another is to know,
// and that one may say with `ack` that it has read it. Nobody signs them. So they are kept apart from the commands: this file has no journal,
// no mark and no way to open, stop or command a session, but only what `Sight` shows it, and the one thing it does to a session is to put the notice in.
//
// `notices.json` in the launcher's state directory, 0600, written whole each time, is the account of them: who sent each to whom and when, and
// how far it came, for seven days, and not a word of what it says (that is in talk.ts until the site has it). By it the limits are kept, also
// over a restart. Where it is there and cannot be read, all counts as over the limits, and the file is left as it is for a person.
//
// Each step is on the disk before the next is taken: that the notice is taken, that its event is to be written and by which id, that it is to
// be sent. So a launcher that was stopped anywhere goes on from there: the event is asked for again by the same id, which the ledger has once at
// most, and a notice that was to be sent is looked for in the session's record, and not sent again.

import { randomBytes, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { writeWhole } from '../ledger/agent/store.ts';
import { isObj, validDateTime } from '../shared/ledger/validate.ts';
import { quoted } from '../shared/session-text.ts';
import { type Arrival, arrivalOf, type SessionFile } from './claude.ts';
import type { Limits } from './config.ts';
import type { Channel } from './link.ts';
import { ACKED, IN_APP, noticeSaid } from './prompts.ts';
import type { Left, NoticeReport, NoticesReport, Written } from './protocol.ts';
import type { Session } from './roster.ts';
import type { Talk } from './talk.ts';
import { type Call, type Draft, isNoted, type LedgerOf, misfit, type Told, type Wrote } from './wire.ts';

/** What the notices may see of the sessions. */
export interface Sight {
  sessions(): readonly Session[];
  /**
   * The session of a task, where a notice can be put into it now. Else why not; or `coming`, it is being opened, or was given a command just now,
   * which is to be first there; or `unread`, nobody can tell at the moment.
   */
  reach(task: string): Session | 'coming' | 'unread' | Left;
  channelOf(s: Session): Channel | undefined;
  fileOf(s: Session): SessionFile | undefined;
  recordOf(s: Session): string | undefined;
  /** How long its record is. */
  written(s: Session): number;
}

/** In one answer: with what the agent says of each they are as long as the answers (talk.ts), and a report to the site has an end. */
export const AT_ONCE = 5;

interface Party { task: string; account: number; session: string }
/** What is to be written into the ledger, by which id, and what came of it. */
interface Entered {
  id?: string;
  ledger?: Written | { is: 'writing' };
  rejected?: Wrote['rejected'];
}
interface Notice extends Entered {
  number: string;
  /** The call of the session's that it came with: the same one again is no second notice. */
  call: string;
  at: string;
  from: Party;
  to: Partial<Party> & { task: string };
  kind?: string;
  about?: string;
  state: 'waiting' | 'sending' | 'delivered' | 'unknown' | 'left';
  why?: Left;
  /** When the session's record had it, and how long that was before it was sent. */
  since?: string;
  offset?: number;
  ack?: Entered & { at: string; call: string };
  /** How often it has changed, and the last such change that the site has. */
  rev: number;
  had: number;
}
/** How many of a source's were not even kept, and when the last was. */
interface Missed { n: number; at: string }

const HOUR_MS = 3_600_000, KEPT_MS = 7 * 24 * HOUR_MS;
/** How long a session that is being opened has, one of which nobody can tell, and the writing of an event, which takes a minute at most. */
const READY_MS = 120_000, REST_MS = 10_000, WRITE_MS = 60_000;
/** One that waits longer than both of these was left by a launcher that was stopped. */
const STALE_MS = READY_MS + WRITE_MS;
const utc = (ms: number): string => new Date(ms).toISOString().replace(/\.\d+Z$/, 'Z');
const atRest = (f: SessionFile) => f.status === 'idle' || f.status === 'shell';
const isParty = (v: unknown, all: boolean) => isObj(v) && typeof v.task === 'string' && (!all || (typeof v.account === 'number' && typeof v.session === 'string'));
const isNotice = (v: unknown): v is Notice => isObj(v) && ['number', 'call', 'state'].every(k => typeof v[k] === 'string') && typeof v.at === 'string' && validDateTime(v.at)
  && isParty(v.from, true) && isParty(v.to, false) && Number.isSafeInteger(v.rev) && Number.isSafeInteger(v.had);

export interface NoticesOptions {
  /** The launcher's state directory. */
  state: string;
  sight: Sight;
  talk: Talk;
  limits: Limits;
  ledger?: LedgerOf;
  now: () => number;
  /** The machine's clock, in milliseconds. */
  clock: () => number;
  write?: typeof writeWhole;
  log?: (line: string) => void;
}

export class Notices {
  private readonly o: NoticesOptions;
  private readonly file: string;
  private kept: Notice[] = [];
  private missed: Record<string, Missed> = {};
  /** The account is there and cannot be read. */
  private unread = false;
  /** Of each that was sent: how far the record of its session was read for it, since when, and whether this very process has handed it over. It is here until the turn that it came into is over. */
  private readonly tracks = new Map<Notice, { read: number; since: number; arrival?: Arrival; isHanded?: true }>();
  /** Since when one waits for its session to be there, and to be read, each by its number, and for its event to be written, by the id of that. */
  private readonly waits = new Map<string, number>();
  /** What each connection was told and asked already, by the id: that a call is taken or over, and to write an event. */
  private readonly said = new WeakMap<Channel, Map<string, Told['is'] | 'write'>>();

  constructor(o: NoticesOptions) {
    this.o = o;
    this.file = path.join(o.state, 'notices.json');
    try {
      const v = JSON.parse(readFileSync(this.file, 'utf8')) as unknown;
      if (!isObj(v) || !Array.isArray(v.notices) || !v.notices.every(isNotice) || !isObj(v.missed)) throw new Error('not as it was written');
      this.kept = v.notices;
      this.missed = v.missed as Record<string, Missed>;
    } catch (e) {
      this.unread = (e as NodeJS.ErrnoException).code !== 'ENOENT';
      if (this.unread) o.log?.('the account of the notices cannot be read: none is sent until a person has looked (atlas/deploy/README.md, item 33)');
    }
    const age = (n: Notice, since = n.at) => o.now() - Date.parse(since);
    for (const n of this.kept) {
      // It was not sent, for that is written down before it is; and now it is too late for it.
      if (n.state === 'waiting' && age(n) > STALE_MS) this.change(n, { state: 'left', why: 'launcher-stopped' });
      if (n.state === 'sending' || (n.state === 'delivered' && age(n, n.since) < STALE_MS)) this.tracks.set(n, { read: n.offset!, since: o.clock() });
    }
    this.tidy();
  }

  /** Whether one is on its way into the session, or its turn there is not over: the next command of the owner's would come into that turn. */
  holds = (s: Session): boolean => [...this.tracks.keys()].some(n => n.to.session === s.id);

  tick(): void {
    for (const s of this.o.sight.sessions()) this.hear(s);
    for (const n of this.kept) {
      this.enter(n, n, n.from.session, () => ({ type: 'notice.send', subject: n.from.task, payload: { to: [projectOf(n.to.task)], about: n.about, kind: n.kind } }));
      if (n.ack) this.enter(n, n.ack, n.to.session!, () => ({ type: 'notice.ack', subject: projectOf(n.to.task), payload: { notice: (n.ledger as { seq?: number }).seq, from: projectOf(n.to.task), summary: ACKED } }));
      if (n.state === 'waiting') this.bring(n);
      if (this.tracks.has(n)) this.follow(n);
    }
  }

  // What the sessions ask.

  private hear(s: Session): void {
    const channel = this.o.sight.channelOf(s), calls = channel?.state?.calls;
    if (!channel || !calls) return;
    if (!this.said.has(channel)) this.said.set(channel, new Map());
    const said = this.said.get(channel)!;
    for (const [call, c] of Object.entries(calls)) {
      // A state that was on its way still has the calls that are over.
      if (c.tool === 'ask' || (c.tool === 'ack' && !isOfNotice(c.number)) || (said.has(call) && said.get(call) !== 'taken')) continue;
      const told = c.tool === 'ack' ? this.ack(s, call, c.number) : this.take(s, call, c);
      if (told.is === said.get(call)) continue;
      said.set(call, told.is);
      channel.tell({ op: 'told', call, ...told });
    }
  }

  /** Take a notice that a session sends, unless it was; how it stands. */
  private take(s: Session, call: string, c: Call & { tool: 'notify' }): Omit<Told, 'op' | 'call'> {
    const was = this.kept.find(n => n.call === call && n.from.session === s.id);
    // The launcher before this one may have been stopped right before it handed it over.
    if (was) return was.state === 'sending' && !this.tracks.get(was)?.isHanded ? { is: 'taken', number: was.number } : standing(was);
    const wrong = misfit(c, this.o.ledger?.projects) ?? (c.to === s.task ? 'to' : undefined);
    if (wrong) return { is: 'refused', why: wrong };
    const { limits, now } = this.o, own = this.kept.filter(n => n.from.task === s.task), last = (ms: number) => own.filter(n => now() - Date.parse(n.at) < ms), hour = last(HOUR_MS);
    const isOver = this.unread || hour.length >= limits.hour || last(24 * HOUR_MS).length >= limits.day || hour.filter(n => n.to.task === c.to).length >= limits.task;
    const at = utc(now());
    if (isOver && hour.filter(n => n.why === 'limit').length >= limits.kept) {
      this.missed[s.task] = { n: (this.missed[s.task]?.n ?? 0) + 1, at };
      this.save();
      return { is: 'refused', why: 'too-many' };
    }
    const number = `notice-${at.replace(/[-:]/g, '')}-${randomBytes(4).toString('hex')}`;
    const n: Notice = { number, call, at, from: partyOf(s), to: { task: c.to }, ...(c.kind !== undefined && { kind: c.kind, about: c.about }), state: 'waiting', rev: 0, had: 0 };
    this.o.talk.note(number, c.text);
    this.kept.push(n);
    this.change(n, isOver ? { state: 'left', why: 'limit' } : {});
    return standing(n);
  }

  /** That a session has read a notice: the one it was given, and once. */
  private ack(s: Session, call: string, number: string): Omit<Told, 'op' | 'call'> {
    const n = this.kept.find(n => n.number === number);
    if (!n || n.to.session !== s.id || n.state === 'waiting' || n.state === 'left') return { is: 'refused', why: 'not-yours' };
    if (n.ack && n.ack.call !== call) return { is: 'refused', why: 'again' };
    if (!n.ack) {
      // Of one that the ledger does not have, or of a kind that is the project session's to answer, it is on the site alone.
      const isEntered = isNoted(n.kind) && n.ledger?.is === 'stored' && n.ledger.seq !== undefined, none: Entered = { ledger: { is: 'failed', code: 'notice-not-stored' } };
      this.change(n, { ack: { at: utc(this.o.now()), call, ...(n.kind !== undefined && (isEntered ? this.entry() : none)) } });
    }
    const { ledger } = n.ack!;
    return ledger?.is === 'writing' ? { is: 'taken', number } : { is: 'acked', number, ...(ledger && { ledger }) };
  }

  // What is written into the ledger.

  private entry = (): Entered => (this.o.ledger ? { id: randomUUID(), ledger: { is: 'writing' } } : { ledger: { is: 'failed', code: 'no-ledger' } });

  /** Have an event written by the channel server of the session whose it is, and take in what came of it; `e` is the notice, or its receipt. */
  private enter(n: Notice, e: Entered, session: string, draft: () => Omit<Draft, 'id'>): void {
    const { id, ledger } = e;
    if (!id || (ledger?.is !== 'writing' && ledger?.is !== 'queued' && ledger?.is !== 'unknown')) return;
    const s = this.o.sight.sessions().find(s => s.id === session), channel = s && this.o.sight.channelOf(s), wrote = channel?.state?.wrote?.[id];
    // While it waits in the agent's queue there may be more of these each time that it is asked after.
    const others = (wrote?.rejected ?? []).filter(r => !e.rejected?.some(({ id }) => id === r.id));
    if (wrote && (wrote.written.is !== ledger.is || others.length > 0)) {
      e.ledger = wrote.written;
      if (others.length > 0) e.rejected = [...(e.rejected ?? []), ...others];
      this.o.log?.(`${n.number} ${e === n ? 'notice.send' : 'notice.ack'}: ${becameOf(wrote)}`);
      this.waits.delete(`${n.number} coming`); // the session of the other task has its time from now on
      return this.change(n, {});
    }
    const said = channel && this.said.get(channel);
    // One that was left is not written down anew: what is known of it may still come from the server that was told to write it.
    if (said && !said.has(id) && (e !== n || n.state !== 'left' || ledger.is === 'queued')) {
      said.set(id, 'write');
      channel.tell({ op: 'write', draft: { id, ...draft() }, ...(ledger.is !== 'writing' && { waits: true }) });
    }
    if (ledger.is === 'writing' && this.waited(id) >= WRITE_MS) {
      e.ledger = { is: 'unknown' };
      this.change(n, {});
    }
  }

  // What is put into a session.

  private bring(n: Notice): void {
    const { sight, talk } = this.o, s = sight.reach(n.to.task);
    if (s !== 'unread') this.waits.delete(`${n.number} unread`);
    if (s === 'coming') return this.waited(`${n.number} coming`) < READY_MS ? undefined : this.leave(n, 'not-ready');
    if (s === 'unread') return this.waited(`${n.number} unread`) < REST_MS ? undefined : this.leave(n, 'channel');
    if (typeof s === 'string') return this.leave(n, s);
    if (n.kind !== undefined && !n.ledger) return this.change(n, this.entry());
    if (n.ledger?.is === 'writing') return;
    if (n.ledger?.is === 'refused') return this.leave(n, 'refused');
    const text = talk.texts[n.number];
    if (text === undefined) return this.change(n, { state: 'unknown' });
    this.change(n, { state: 'sending', to: partyOf(s), offset: sight.written(s) });
    this.tracks.set(n, { read: n.offset!, since: this.o.clock(), isHanded: true });
    sight.channelOf(s)!.send({ op: 'send', kind: 'line-notice', number: n.number, seq: 1, from: n.from.task, session: n.from.session.slice(0, 8), text: `${noticeSaid(n.from.task)}\n\n${quoted(text)}` });
  }

  private leave(n: Notice, why: Left): void {
    const s = this.o.sight.sessions().find(s => s.task === n.to.task);
    this.change(n, { state: 'left', why, ...(s && { to: partyOf(s) }) });
  }

  /** Whether one that was sent is in the session's record, and whether the turn it came into is over (launcher.ts `follow` asks the same of a command). */
  private follow(n: Notice): void {
    const { sight } = this.o, track = this.tracks.get(n)!, s = sight.sessions().find(s => s.id === n.to.session), record = s && sight.recordOf(s);
    if (!track.arrival && record !== undefined) {
      const { arrival, read } = arrivalOf(record, track.read, n.number, 1);
      Object.assign(track, { arrival, read });
      if (arrival && n.state !== 'delivered') this.change(n, { state: 'delivered', since: utc(arrival.at) });
    }
    const lost = () => (n.state === 'sending' ? this.change(n, { state: 'unknown' }) : undefined), file = s?.run && sight.fileOf(s);
    if (!s?.run || (file && file.id !== s.id)) return void (this.tracks.delete(n), lost());
    if (!file || (!atRest(file) && file.status !== 'waiting')) return;
    const rested = this.o.now() - file.since >= REST_MS && this.o.clock() - track.since >= REST_MS;
    if (!track.arrival && rested) lost();
    // At a dialog it may still come in, and then not without a turn.
    if (atRest(file) && (track.arrival ? file.since > track.arrival.at || rested : rested)) this.tracks.delete(n);
  }

  // What the site is told.

  /** `room`: how many at once. */
  report(room: number): NoticesReport {
    const shown = ({ number, rev, at, from, to, kind, about, state, why, since, ack, ...e }: Notice): NoticeReport => ({
      number, rev, at, from: shownParty(from), to: shownParty(to), state, ...(why && { why }), ...(since && { since }), ...(kind !== undefined && { kind, about }), ...shownEntry(e),
      ...(ack && { ack: { at: ack.at, ...shownEntry(ack) } }), ...(this.o.talk.texts[number] !== undefined && { text: this.o.talk.texts[number] }),
    });
    return {
      list: this.kept.filter(n => n.rev > n.had).slice(0, room).map(shown), missed: Object.entries(this.missed).map(([task, { n }]) => ({ task, n })).slice(0, MISSED), ...(this.unread && { unread: true as const }),
    };
  }
  /** The site has these, each up to that change of it. */
  taken(has: readonly (readonly [number: string, rev: number])[]): void {
    for (const [number, rev] of has) {
      const n = this.kept.find(n => n.number === number);
      if (n && rev > n.had) n.had = rev;
    }
    if (has.length > 0) this.save();
    this.tidy();
  }

  // What is kept.

  private waited(what: string): number {
    if (!this.waits.has(what)) this.waits.set(what, this.o.clock());
    return this.o.clock() - this.waits.get(what)!;
  }
  private change(n: Notice, more: Partial<Notice>): void {
    const was = n.state;
    Object.assign(n, more, { rev: n.rev + 1 });
    this.save();
    if (n.rev === 1 || n.state !== was || more.ack) this.o.log?.(`${n.number} ${n.from.task} to ${n.to.task}: ${more.ack ? 'acked' : [n.state, n.why].filter(Boolean).join(' ')}`);
  }
  private save(): void {
    const isKept = ({ at }: { at: string }) => this.o.now() - Date.parse(at) < KEPT_MS;
    this.kept = this.kept.filter(isKept);
    this.missed = Object.fromEntries(Object.entries(this.missed).filter(([, m]) => isKept(m)));
    if (!this.unread) (this.o.write ?? writeWhole)(this.file, `${JSON.stringify({ notices: this.kept, missed: this.missed }, null, 1)}\n`);
  }
  /** Forget the texts that are needed no more. */
  private tidy = (): void => (this.unread ? undefined : this.o.talk.keep(new Set(this.kept.filter(n => n.state === 'waiting' || n.had === 0).map(n => n.number))));
}

/** Of an answer of the owner's it is not (questions.ts). */
export const isOfNotice = (number: string): boolean => number.startsWith('notice-');
/** Sources of which it is told how many were not kept (deploy/atlas_server/commands.py, SESSIONS). */
const MISSED = 50;
const projectOf = (task: string): string => task.slice(0, task.indexOf('/'));
const partyOf = (s: Session): Party => ({ task: s.task, account: s.account, session: s.id });
const shownParty = <P extends Partial<Party> & { task: string }>({ session, ...p }: P) => ({ ...p, ...(session !== undefined && { session: session.slice(0, 8) }) }) as P;
const shownEntry = ({ ledger, rejected }: Entered) => ({ ...(ledger && { ledger }), ...(rejected && { rejected: rejected.map(({ type, subject, code, reason }) => ({ type, subject, code, reason })) }) });
/** What became of an event, for the log: from which worktree, and by which commit of the plan, stands nowhere else (design rows 63 and 66). */
export const becameOf = ({ written: w, from, plan }: Wrote): string =>
  `${[w.is, 'seq' in w && w.seq, 'code' in w && w.code].filter(Boolean).join(' ')}${from ? `, from ${from.dir} (${from.own ? 'the task\'s' : 'another of the project\'s'})` : ''}${plan ? `, by the plan at ${plan}` : ''}`;
/** What the session that has sent it is told. */
function standing({ number, state, why, ledger }: Notice): Omit<Told, 'op' | 'call'> {
  const more = { number, ...(ledger && ledger.is !== 'writing' && { ledger }) };
  return state === 'waiting' ? { is: 'taken', number } : state === 'left' ? { is: 'left', why: why === 'app' ? IN_APP : why, ...more } : { is: state === 'unknown' ? 'unknown' : 'sent', ...more };
}
