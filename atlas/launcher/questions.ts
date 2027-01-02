// What the sessions have asked the owner with `ask`, and his signed answers on their way back (koine/0.4/A02/T03, design rows 9 to 16 and 24 to 37).
// An answer goes to the session that has asked, and to no other; and nothing but what is here sends a message of the kind `owner-answer`. Neither is a command
// of his: nothing of this is in the journal, and no mark of 先停一下 is set or lifted by it.
//
// `asked.json` in the launcher's state directory, 0600, written whole each time, is the account of both: who asked what and by which numbers, and how far
// each answer came. A launcher from before this does not read it, so that one can take the place of this one. Where it is there and cannot be read,
// no question is taken and no answer sent, and it is left as it is for a person.
//
// Each step is on the disk before the next is taken. So of a launcher that was stopped anywhere the next one goes on from there:
// - the numbers are asked for once. Where nobody knows whether they were given, there is no question with them, and the account says that they may be lost;
// - a question is written by an id of its own, which the ledger has once at most, however often it is asked;
// - an answer that was to be sent is looked for in the session's record. Where it is not when the session is at rest, nobody knows, and it is not sent again.
// And the account may be an old copy that was put back, which says of an answer that it waits while the session has acted on it. So that record is looked at before each sending, too.
//
// A session does what an answer says only in a turn of its own (claude.ts, `Arrival`), and not in one that broke off before it had said or done anything. So one is read when it had such
// a turn and the session has said that it has read it, in whichever order; it is said again by the rules of again.ts, and where it came into other turns alone it is brought as one that
// was not sent yet: its session is opened for it, or waited for. How it came each time the session's record says, and not the account.
//
// What the owner wrote besides is not kept here. The verifier gives an answer whole each time that it asks after it (launcher/protocol.ts), until it has come to its end.

import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { writeWhole } from '../ledger/agent/store.ts';
import { sha256 } from '../ledger/hash.ts';
import { type Ask, AT_ONCE, type Asked, askedOf } from '../shared/ask.ts';
import { questionText } from '../shared/command/digest.ts';
import { isObj, validDateTime } from '../shared/ledger/validate.ts';
import { ANSWER_MS, hasItsTurn, isLeft, isMerged, isOwn, type Sent } from './again.ts';
import { atRest, nextHasBegun, readOn } from './claude.ts';
import type { Channel } from './link.ts';
import { becameOf, isOfNotice, type Sight } from './notices.ts';
import { answerSaid } from './prompts.ts';
import type { Became, Given, Reason, State, Written } from './protocol.ts';
import type { Session } from './roster.ts';
import { type Draft, TAKES, type Told } from './wire.ts';

/** What the questions may see of the sessions, and the one thing that they have done to one: that it is opened. */
export interface AnswerSight extends Pick<Sight, 'sessions' | 'channelOf' | 'fileOf' | 'recordOf' | 'written'> {
  /** What is in the way of an answer to this session: `received`, it waits for that; `not-done`, it is not given to it. A session that has stopped by itself is opened, for `by`. */
  hinders(s: Session, by: string): Became | undefined;
  /** Whether the owner has signed that it is to stop, and nothing was said in it since; also where it has outlived that. */
  isStopped(s: Session): boolean;
  /** Whether its channel server is not the one that is installed: from before that knew of answers, perhaps. */
  hasOldChannel(s: Session): boolean;
  /** Have what was signed `at` a time said in it again, when it is next of all that is. */
  again(at: string, s: Session, say: () => void): void;
  /** Whether a command of the owner's is on its way into it. */
  isAwaited(s: Session): boolean;
  isPaused(s: Session): boolean;
}

interface Answer {
  /** Of the command that it was signed with. */
  digest: string;
  number: string;
  state: State;
  reason?: Reason;
  detail?: string;
  /** How often it was sent, and how long the session's record was before the first time. */
  seq: number;
  from?: number;
  /** The process of the session's that it was sent to last, and how often it had been sent before that one: it is said so often to each. */
  process?: string;
  before?: number;
  /** When the record had it first, in milliseconds. */
  arrived?: number;
  /** The call by which the session said that it has read it. */
  ack?: string;
  /** Since when nothing more comes of it. */
  over?: string;
}
interface Question {
  /** The id of its event. */
  id: string;
  asked: Asked;
  /** The decision's, once it has one. */
  number?: string;
  /** None: it was not written, and will not be. So its number is an empty one, where it has one. */
  ledger?: Written | { is: 'writing' };
  answer?: Answer;
}
interface Asking {
  /** The call of the session's that it came with, and the id by which its numbers are asked for. */
  call: string;
  take: string;
  task: string;
  session: string;
  at: string;
  state: 'numbering' | 'writing' | 'over';
  /** Why there are no numbers, `unknown`: they may have been given; and which of the questions that is about. */
  none?: Written;
  index?: number;
  questions: Question[];
}

const DAY_MS = 24 * 3_600_000, KEPT_MS = 7 * DAY_MS, UNANSWERED_MS = 90 * DAY_MS;
/** How long a session is at rest before what is not in its record is taken as not coming; and how long the writing of an event may take. */
const REST_MS = 10_000, WRITE_MS = 60_000;
/** How long after its file says that a session is at rest the last lines of its turn may still come into its record. Measured: up to a tenth of a second. */
const LATE_MS = 1000;
/** How long an answer counts as the verifier gave it: its passkey may be revoked while that is away. The verifier, which gives so many at a time, comes round to each of some hundreds within this. */
const GIVEN_MS = 60_000;
const OVER: readonly State[] = ['done', 'no-report', 'merged', 'not-done', 'unknown'];
const READ = { state: 'done', reason: undefined, detail: undefined } as const;
const utc = (ms: number): string => new Date(ms).toISOString().replace(/\.\d+Z$/, 'Z');
const processOf = ({ run }: Session): string => `${run?.pid} ${run?.start}`;
/** Whether the record has it more often than this account says that it was sent: then the account is an older one, and does not have its receipt either. */
const isBehind = (a: Answer, { arrivals }: Sent): boolean => arrivals.some(({ seq }) => seq > a.seq);
const isUnsettled = (l: Question['ledger']): boolean => l?.is === 'writing' || l?.is === 'queued' || l?.is === 'unknown';
const isAsking = (v: unknown): v is Asking => isObj(v) && ['call', 'take', 'task', 'session', 'state'].every(k => typeof v[k] === 'string') && typeof v.at === 'string' && validDateTime(v.at)
  && Array.isArray(v.questions) && v.questions.every(q => isObj(q) && typeof q.id === 'string' && isObj(q.asked) && (q.answer === undefined || (isObj(q.answer) && typeof q.answer.digest === 'string' && Number.isSafeInteger(q.answer.seq))));

export interface QuestionsOptions {
  /** The launcher's state directory. */
  state: string;
  sight: AnswerSight;
  now: () => number;
  /** The machine's clock, in milliseconds. */
  clock: () => number;
  write?: typeof writeWhole;
  log?: (line: string) => void;
}

export class Questions {
  private readonly o: QuestionsOptions;
  private readonly file: string;
  private kept: Asking[] = [];
  /** The account is there and cannot be read. */
  private unread = false;
  /** The answers as the verifier gave them last, and when, by digest; and what each waits for. */
  private readonly given = new Map<string, { g: Given; at: number }>();
  private readonly waits = new Map<string, Became>();
  /** Of each that was sent, or is about to be; `isRead`: whether the record of its session could be read just now. */
  private readonly tracks = new Map<Answer, Sent & { isRead: boolean }>();
  /** Since when an event is waited for, by its id. */
  private readonly since = new Map<string, number>();
  /** What each connection was told and asked already, by the id. */
  private readonly said = new WeakMap<Channel, Map<string, Told['is'] | 'write'>>();

  constructor(o: QuestionsOptions) {
    this.o = o;
    this.file = path.join(o.state, 'asked.json');
    try {
      const v = JSON.parse(readFileSync(this.file, 'utf8')) as unknown;
      if (!isObj(v) || !Array.isArray(v.asked) || !v.asked.every(isAsking)) throw new Error('not as it was written');
      this.kept = v.asked;
    } catch (e) {
      this.unread = (e as NodeJS.ErrnoException).code !== 'ENOENT';
      if (this.unread) o.log?.('the account of the questions cannot be read: none is taken, and no answer sent, until a person has looked (atlas/deploy/README.md, asked.json)');
    }
  }

  tick(): void {
    for (const s of this.o.sight.sessions()) this.hear(s);
    for (const r of this.kept) {
      this.enter(r);
      for (const { answer, asked } of r.questions) if (answer && !OVER.includes(answer.state)) this.wait(answer, this.carry(r, asked, answer));
    }
  }

  /**
   * Whether an answer is on its way into the session, or its turn there is not over: the next command of the owner's would come into that turn. So is one that came into another turn and is
   * said again as soon as that is over; but not where something else is waited for.
   */
  holds = (s: Session): boolean => this.sentTo(s).some(({ a, track }) => {
    if (a.state === 'sending' || !track) return true;
    const last = track.arrivals.at(-1);
    return track.isRead && last !== undefined && (last.ended === undefined || this.isNext(a, s));
  });
  /** Whether one came into a turn there whose end was not seen yet when it was looked for, and is said again after that. */
  isInAnother = (s: Session): boolean => this.sentTo(s).some(({ a, track }) => this.isNext(a, s) && track!.arrivals.at(-1)!.ended === undefined);
  /** Whether it came into another turn and is said again as soon as it can be, with nothing else to wait for. */
  private isNext(a: Answer, s: Session): boolean {
    const track = this.tracks.get(a), g = this.givenNow(a), { sight } = this.o;
    return track?.isRead === true && isMerged(track) && g !== undefined && !g.revoked && this.isLeft(a, s) && !sight.isStopped(s) && !sight.hasOldChannel(s);
  }
  /** Whether one that was said again is in its turn there, or may be about to. */
  hasItsTurn = (s: Session): boolean => this.sentTo(s).some(({ a, track }) => track?.isRead === true && hasItsTurn(track, a.seq, this.o.clock()));
  private sentTo = (s: Session) => this.kept.flatMap(r => (r.session === s.id ? r.questions.flatMap(({ answer: a }) => (a?.state === 'sending' || a?.state === 'delivered' ? { a, track: this.tracks.get(a) } : [])) : []));
  /** Whether it may be said once more to the process that the session has now. */
  private isLeft = (a: Answer, s: Session): boolean => isLeft(this.tracks.get(a)!, a.process === processOf(s) ? a.seq - a.before! : 0);

  // What the sessions ask.

  private hear(s: Session): void {
    const channel = this.o.sight.channelOf(s), calls = channel?.state?.calls;
    if (!channel || !calls) return;
    const said = this.saidTo(channel);
    for (const [call, c] of Object.entries(calls)) {
      if (c.tool === 'notify' || (c.tool === 'ack' && isOfNotice(c.number)) || (said.has(call) && said.get(call) !== 'taken')) continue;
      const told = this.unread ? { is: 'refused' as const, why: 'unread' as const } : c.tool === 'ack' ? this.ack(s, call, c.number) : this.take(s, call, c.questions);
      if (told.is === said.get(call)) continue;
      said.set(call, told.is);
      channel.tell({ op: 'told', call, ...told });
    }
  }
  private saidTo(channel: Channel): Map<string, Told['is'] | 'write'> {
    if (!this.said.has(channel)) this.said.set(channel, new Map());
    return this.said.get(channel)!;
  }

  /** Take what a session asks, unless it was; how it stands. What a question may say its channel server has looked at, and the program that writes it does so again. */
  private take(s: Session, call: string, questions: readonly Ask[]): Omit<Told, 'op' | 'call'> {
    let r = this.kept.find(r => r.call === call && r.session === s.id);
    if (!r) {
      // After /clear the answer could not get to it: what the launcher opens again is the conversation from before.
      const file = this.o.sight.fileOf(s);
      if (file && file.id !== s.id) return { is: 'refused', why: 'cleared' };
      r = { call, take: randomUUID(), task: s.task, session: s.id, at: utc(this.o.now()), state: 'numbering', questions: questions.slice(0, AT_ONCE).map(q => ({ id: randomUUID(), asked: askedOf(q, s.task) })) };
      this.kept.push(r);
      this.save();
    }
    if (r.state !== 'over') return { is: 'taken' };
    const { none, index } = r;
    return { is: 'asked', asked: r.questions.map(({ number, ledger }, i) => (none ? { ledger: none, ...(i === index && { no: true as const }) } : { number, ...(ledger && ledger.is !== 'writing' && { ledger }) })) };
  }

  /** That a session has read an answer: one that it was given, however late. It counts as read once that was in a turn of its own, or has been: of what came into another one it says the same. */
  private ack(s: Session, call: string, number: string): Omit<Told, 'op' | 'call'> {
    const a = this.kept.filter(r => r.session === s.id).flatMap(r => r.questions).find(q => q.answer?.number === number)?.answer;
    if (!a || a.seq === 0) return { is: 'refused', why: 'not-yours' };
    if (a.ack === call) return { is: 'acked', number };
    if (a.state === 'done') return { is: 'refused', why: 'again' };
    // Where the record cannot be read just now, what it had last may not be the turn that this was said in: the next time that it can be tells.
    const { arrivals, isRead } = this.look(a, s), last = arrivals.at(-1);
    if (arrivals.some(e => e.begun) || (isRead && last && isOwn(last))) this.change(a, { ack: call, ...READ, arrived: a.arrived ?? arrivals[0].at });
    else if (a.ack === undefined) this.change(a, { ack: call });
    return { is: 'acked', number };
  }

  // What is written into the ledger: first a number for each question, or for none, and then one after the other.

  private enter(r: Asking): void {
    if (r.state === 'over' && !r.questions.some(q => isUnsettled(q.ledger))) return;
    const s = this.sessionOf(r), channel = s && this.o.sight.channelOf(s), state = channel?.state;
    if (s?.run && !state) return; // what it says is not heard just now
    // Nobody waits for it any more: what is not begun is not begun.
    const isOpen = state?.calls?.[r.call] !== undefined;
    if (r.state === 'numbering') {
      const wrote = state?.wrote?.[r.take];
      if (!wrote && isOpen && this.waited(r.take) < WRITE_MS) return this.have(channel!, { id: r.take, type: TAKES, subject: r.task, payload: { questions: r.questions.map(q => q.asked) } });
      const { written: none, numbers, index } = wrote ?? { written: { is: 'unknown' as const } };
      if (none.is !== 'stored' || numbers?.length !== r.questions.length) Object.assign(r, { state: 'over', none: none.is === 'stored' ? { is: 'unknown' } : none, index });
      else {
        r.state = 'writing';
        r.questions.forEach((q, i) => (q.number = numbers[i]));
      }
      this.save();
      this.o.log?.(`${r.task} asks ${r.questions.length}: ${wrote ? becameOf(wrote) : 'unknown'}${numbers ? `, ${numbers.join(' ')}` : ''}`);
    }
    for (const q of r.questions) {
      if (r.state === 'writing' && !q.ledger && isOpen) {
        q.ledger = { is: 'writing' };
        this.save();
      }
      this.write(r, q, channel);
      if (r.state !== 'writing') continue;
      if (q.ledger?.is === 'writing') return;
      if (q.ledger?.is !== 'stored' && q.ledger?.is !== 'queued') break;
    }
    if (r.state === 'over') return;
    r.state = 'over';
    this.save();
  }

  /** Have the event of a question written by the channel server of its session, and take in what came of it; also later, where it waits in the ledger agent's queue, or may. */
  private write(r: Asking, q: Question, channel: Channel | undefined): void {
    const { id, ledger } = q;
    if (!isUnsettled(ledger)) return;
    const wrote = channel?.state?.wrote?.[id], isLate = ledger!.is === 'writing' && this.waited(id) >= WRITE_MS;
    if ((wrote && wrote.written.is !== ledger!.is) || isLate) {
      q.ledger = wrote?.written ?? { is: 'unknown' };
      this.save();
      this.o.log?.(`${r.task} asks ${q.number}: ${wrote ? becameOf(wrote) : 'unknown'}`);
    } else if (!wrote && channel?.state) this.have(channel, { id, type: 'decision.open', subject: q.number!, payload: { ...q.asked } }, ledger!.is !== 'writing');
  }
  private have(channel: Channel, draft: Draft, waits = false): void {
    const said = this.saidTo(channel);
    if (said.has(draft.id)) return;
    said.set(draft.id, 'write');
    channel.tell({ op: 'write', draft, ...(waits && { waits }) });
  }

  // The answers.

  /** Take the answers that the verifier has; how far each is. */
  give(answers: readonly Given[]): Record<string, Became> {
    return Object.fromEntries(answers.map(g => [g.digest, this.stands(g)]));
  }
  private stands(g: Given): Became {
    if (this.unread) return { state: 'received', reason: 'asked-unread' };
    const q = this.kept.flatMap(r => r.questions).find(q => q.number === g.decision);
    // It was told something of this one before: this account is not the one it was.
    if (!q) return g.had ? { state: 'unknown' } : { state: 'not-done', reason: 'not-asked' };
    if (!q.answer) this.change((q.answer = { digest: g.digest, number: g.number, state: 'received', seq: 0 }), g.had ? { state: 'unknown' } : {});
    const a = q.answer, isOver = OVER.includes(a.state);
    if (a.digest !== g.digest) return { state: 'unknown' };
    if (isOver) this.given.delete(g.digest);
    else this.given.set(g.digest, { g, at: this.o.clock() });
    const { state, reason, detail, arrived } = a, since = arrived !== undefined && { since: utc(arrived) }, wait = this.waits.get(g.digest);
    // The second time it is there already, for all that the first has told.
    return wait ? { ...wait, ...since } : { state: state === 'sending' && arrived !== undefined ? 'delivered' : state, ...(reason && { reason }), ...(detail !== undefined && { detail }), ...since };
  }

  private givenNow(a: Answer): Given | undefined {
    const { g, at } = this.given.get(a.digest) ?? { at: -Infinity };
    return this.o.clock() - at < GIVEN_MS ? g : undefined;
  }

  /** What the session's record has of it by now. */
  private look(a: Answer, s: Session | undefined): Sent & { isRead: boolean } {
    const { sight, clock, now } = this.o;
    if (!this.tracks.has(a)) this.tracks.set(a, { read: a.from ?? 0, arrivals: [], since: clock(), isRead: false });
    const track = this.tracks.get(a)!, file = s && sight.fileOf(s);
    try {
      const record = s && sight.recordOf(s);
      if (record !== undefined) {
        readOn(record, a.number, track, clock());
        // A turn of its own without a line of the session's yet: whether that did it, its last lines say. To the others nothing is said meanwhile, as while a turn goes on.
        const last = track.arrivals.at(-1), isLate = last && isOwn(last) && last.begun === undefined && file && Math.abs(now() - file.since) < LATE_MS;
        if (file?.id === s!.id && !isLate) readOn(record, a.number, track, clock(), file);
      }
      track.isRead = record !== undefined;
    } catch {
      track.isRead = false;
    }
    return track;
  }

  /** Take an answer as far as it can go now; what it waits for, if that is not the session's turn. */
  private carry(r: Asking, asked: Asked, a: Answer): Became | undefined {
    const { sight, clock } = this.o, s = this.sessionOf(r);
    if (a.seq === 0) return this.bring(asked, a, s);
    const track = this.look(a, s), { arrivals } = track, last = arrivals.at(-1), hadOwn = arrivals.some(isOwn), file = s && sight.fileOf(s);
    // Stopped, or with another conversation in its place.
    const isAway = !s?.run || (file !== undefined && file.id !== s.id), isHeard = file !== undefined && sight.channelOf(s!)?.state !== undefined;
    if (a.state === 'sending') {
      // What was not there by then, or is not when the session is at rest, nobody knows of.
      const isLost = isAway || (isHeard && atRest(file) && this.o.now() - file.since >= REST_MS && clock() - track.since >= REST_MS);
      if (!arrivals.some(({ seq }) => seq === a.seq)) return isLost ? this.change(a, { state: 'unknown', detail: undefined }) : undefined;
      this.change(a, { state: 'delivered', arrived: a.arrived ?? arrivals[0].at, detail: hadOwn ? undefined : 'merged' });
    }
    // The record is not what it was: how often it was said, and how, nobody knows any more.
    if (track.isRead && !last) return this.change(a, { state: 'unknown', detail: undefined });
    if (a.ack !== undefined && arrivals.some(e => e.begun && (isAway || e.ended !== undefined))) return this.change(a, READ);
    if (!hadOwn && a.detail === 'merged') return this.bring(asked, a, s);
    // From here on it had a turn of its own, and only a receipt is missing. It was put away with its task: none comes any more, and nothing is sent to it.
    if (!s || s.archived) return this.change(a, { state: 'no-report', reason: 'closed', detail: undefined });
    // For that none is opened, and while it is stopped it has its time still.
    if (isAway || sight.isStopped(s)) return void arrivals.forEach(e => e.ended !== undefined && (e.ended = clock()));
    if (!isHeard || !last || last.ended === undefined) return undefined;
    if (isOwn(last)) {
      // It is at rest with nothing on its way into it, or has had its time.
      if (!(atRest(file) && !sight.isAwaited(s)) && clock() - last.ended < ANSWER_MS) return undefined;
      if (!this.isLeft(a, s) && !isBehind(a, track)) return this.change(a, { state: 'no-report', detail: arrivals.filter(isOwn).length === 1 ? 'once' : undefined });
    }
    const g = this.givenNow(a);
    // What was there stays there. But with a passkey that counts no more nothing is said once more.
    return g && !g.revoked && track.isRead ? this.say(asked, a, g, s) : undefined;
  }

  /** Put it into its session, where no turn has done it yet; or why that cannot be, now or at all. */
  private bring(asked: Asked, a: Answer, s: Session | undefined): Became | undefined {
    const g = this.givenNow(a), end = (b: Omit<Became, 'state'>) => this.change(a, { reason: b.reason, detail: b.detail, state: a.seq === 0 ? 'not-done' : 'merged' });
    if (!g) return this.waits.get(a.digest);
    if (g.revoked) return end({ reason: 'key-revoked' });
    const why: Became | undefined = s ? this.o.sight.hinders(s, a.digest) : { state: 'not-done', reason: 'not-opened', detail: 'record' };
    if (why) return why.state === 'not-done' ? end(why) : why;
    return this.look(a, s).isRead ? this.say(asked, a, g, s!) : { state: 'received', reason: 'unread' };
  }

  /** Say it, or have it said again as soon as no turn is in the way. */
  private say(asked: Asked, a: Answer, g: Given, s: Session): Became | undefined {
    const track = this.tracks.get(a)!, last = track.arrivals.at(-1), file = this.o.sight.fileOf(s)!;
    if (isBehind(a, track)) return this.change(a, { state: 'unknown', detail: undefined });
    if (!this.isLeft(a, s)) return { state: 'received', reason: 'no-turn' };
    if (this.o.sight.hasOldChannel(s)) return { state: 'received', reason: 'old-channel' };
    if (a.seq === 0) this.send(asked, a, g, s);
    else if (last?.ended !== undefined && !nextHasBegun(track, this.o.clock(), file)) this.o.sight.again(g.at, s, () => this.send(asked, a, g, s));
    return undefined;
  }
  private send(asked: Asked, a: Answer, g: Given, s: Session): void {
    const { sight, clock } = this.o, seq = a.seq + 1, process = processOf(s), digestOf = ({ question, options }: Pick<Asked, 'question' | 'options'>) => sha256(questionText({ decision: g.decision, question, options, earlier: [] }));
    this.change(a, { state: 'sending', seq, from: a.from ?? sight.written(s), ...(a.process !== process && { process, before: a.seq }) });
    this.tracks.get(a)!.since = clock();
    sight.channelOf(s)!.send({ op: 'send', kind: 'owner-answer', number: a.number, seq, text: answerSaid(g, { isChanged: digestOf(asked) !== digestOf(g), isPaused: sight.isPaused(s) }) });
  }
  private wait(a: Answer, why: Became | undefined): void {
    const was = this.waits.get(a.digest);
    if (why && (was?.reason !== why.reason || was?.detail !== why.detail)) this.o.log?.(`${a.number}: waits, ${[why.reason, why.detail].filter(Boolean).join(' ')}`);
    if (why) this.waits.set(a.digest, why);
    else this.waits.delete(a.digest);
  }

  // What is kept.

  private sessionOf = (r: Asking): Session | undefined => this.o.sight.sessions().find(s => s.id === r.session);
  private waited(what: string): number {
    if (!this.since.has(what)) this.since.set(what, this.o.clock());
    return this.o.clock() - this.since.get(what)!;
  }
  private change(a: Answer, more: Partial<Answer>): undefined {
    Object.assign(a, more);
    if (OVER.includes(a.state)) {
      a.over ??= utc(this.o.now());
      for (const m of [this.given, this.waits]) m.delete(a.digest);
      this.tracks.delete(a);
    }
    this.save();
    this.o.log?.(`${a.number}: ${[a.state, a.state === 'sending' && a.seq, a.reason, a.detail].filter(Boolean).join(' ')}`);
  }
  private save(): void {
    const isOpen = ({ ledger, answer }: Question) => ledger !== undefined && ledger.is !== 'refused' && ledger.is !== 'failed' && answer?.over === undefined;
    const isKept = (r: Asking) => this.o.now() - Math.max(...[r.at, ...r.questions.flatMap(q => q.answer?.over ?? [])].map(at => Date.parse(at))) < (r.questions.some(isOpen) ? UNANSWERED_MS : KEPT_MS);
    this.kept = this.kept.filter(isKept);
    (this.o.write ?? writeWhole)(this.file, `${JSON.stringify({ asked: this.kept }, null, 1)}\n`);
  }
}
