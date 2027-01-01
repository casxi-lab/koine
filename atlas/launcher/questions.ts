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
// What the owner wrote besides is not kept here. The verifier gives an answer whole each time that it asks after it (launcher/protocol.ts), until it has come to its end.

import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { writeWhole } from '../ledger/agent/store.ts';
import { sha256 } from '../ledger/hash.ts';
import { type Ask, AT_ONCE, type Asked, askedOf } from '../shared/ask.ts';
import { questionText } from '../shared/command/digest.ts';
import { isObj, validDateTime } from '../shared/ledger/validate.ts';
import { atRest, readOn, type Seen } from './claude.ts';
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
  /** How often it was sent, and how long the session's record was before the last time. */
  seq: number;
  from?: number;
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
/** How long a session is at rest before what is not in its record is taken as not coming; how long it has for a receipt while it is at work; and how long the writing of an event may take. */
const REST_MS = 10_000, RECEIPT_MS = 10 * 60_000, WRITE_MS = 60_000;
/** How long an answer counts as the verifier gave it: its passkey may be revoked while that is away. The verifier, which gives so many at a time, comes round to each of some hundreds within this. */
const GIVEN_MS = 60_000;
const OVER: readonly State[] = ['done', 'no-report', 'not-done', 'unknown'];
const utc = (ms: number): string => new Date(ms).toISOString().replace(/\.\d+Z$/, 'Z');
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
  /** Of each that was sent: how far the record of its session was read for it, and since when it is waited for, which begins anew while the session does not run. */
  private readonly tracks = new Map<Answer, Seen & { since: number }>();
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
      for (const { answer, asked } of r.questions) if (answer) this.carry(r, asked, answer);
    }
  }

  /** Whether an answer is on its way into the session, or its turn there is not over: the next command of the owner's would come into that turn. */
  holds = (s: Session): boolean => this.kept.some(r => r.session === s.id && r.questions.some(({ answer: a }) => a && (a.state === 'sending' || (a.state === 'delivered' && this.o.sight.fileOf(s) !== undefined && !this.isTurnOver(a, s)))));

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

  /** That a session has read an answer: the one it was given, and once. However late, it counts. */
  private ack(s: Session, call: string, number: string): Omit<Told, 'op' | 'call'> {
    const a = this.kept.filter(r => r.session === s.id).flatMap(r => r.questions).find(q => q.answer?.number === number)?.answer;
    if (!a || a.seq === 0) return { is: 'refused', why: 'not-yours' };
    if (a.ack !== undefined && a.ack !== call) return { is: 'refused', why: 'again' };
    if (a.ack === undefined) this.change(a, { ack: call, state: 'done', reason: undefined, detail: undefined });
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
    const { state, reason, detail, arrived } = a, wait = state === 'received' ? this.waits.get(g.digest) : undefined;
    // The second time it is there already, for all that the first has told.
    return { state: state === 'sending' && arrived !== undefined ? 'delivered' : state, ...(reason && { reason }), ...(detail !== undefined && { detail }), ...wait, ...(arrived !== undefined && { since: utc(arrived) }) };
  }

  private givenNow(a: Answer): Given | undefined {
    const { g, at } = this.given.get(a.digest) ?? { at: -Infinity };
    return this.o.clock() - at < GIVEN_MS ? g : undefined;
  }

  /** Take an answer as far as it can go now. */
  private carry(r: Asking, asked: Asked, a: Answer): void {
    if (a.state === 'received') return this.bring(r, asked, a);
    if (a.state !== 'sending' && a.state !== 'delivered') return;
    const { sight, clock } = this.o, s = this.sessionOf(r), file = s && sight.fileOf(s), record = s && sight.recordOf(s);
    if (!this.tracks.has(a)) this.tracks.set(a, { read: a.from!, arrivals: [], since: clock() });
    const track = this.tracks.get(a)!;
    if (a.state === 'sending' && record !== undefined) {
      readOn(record, a.number, track, clock());
      const arrival = track.arrivals.find(({ seq }) => seq === a.seq);
      if (arrival) {
        track.since = clock();
        this.change(a, { state: 'delivered', arrived: arrival.at });
      }
    }
    // It was put away with its task: no receipt comes any more, and nothing is sent to it.
    if (a.state === 'delivered' && (!s || s.archived)) return this.change(a, { state: 'no-report', reason: 'closed' });
    // Stopped, or with another conversation in its place: what was not there by then nobody knows of, and for a receipt it has its time when it is open again.
    if (!s?.run || (file && file.id !== s.id)) {
      track.since = clock();
      return a.state === 'sending' ? this.change(a, { state: 'unknown' }) : undefined;
    }
    if (!file || !sight.channelOf(s)?.state) return;
    if (a.state === 'sending') return atRest(file) && this.isRested(a, file.since) ? this.change(a, { state: 'unknown' }) : undefined;
    if (!this.isDue(a, s)) return;
    if (a.seq > 1) return this.change(a, { state: 'no-report' });
    const g = this.givenNow(a);
    // What was there stays there. But with a passkey that counts no more nothing is said once more.
    if (g && !g.revoked) this.send(asked, a, g, s);
  }

  /** Whether a receipt is waited for no longer: the session is at rest with nothing on its way into it, or has had its time. */
  private isDue = (a: Answer, s: Session): boolean => (this.isTurnOver(a, s) && !this.o.sight.isAwaited(s)) || this.o.clock() - this.tracks.get(a)!.since >= RECEIPT_MS;
  private isTurnOver(a: Answer, s: Session): boolean {
    const file = this.o.sight.fileOf(s);
    return file !== undefined && atRest(file) && (file.since > a.arrived! || this.isRested(a, file.since));
  }
  private isRested = (a: Answer, since: number): boolean => this.o.now() - since >= REST_MS && this.o.clock() - (this.tracks.get(a)?.since ?? Infinity) >= REST_MS;

  private bring(r: Asking, asked: Asked, a: Answer): void {
    const g = this.givenNow(a), s = this.sessionOf(r);
    if (!g) return;
    if (g.revoked) return this.change(a, { state: 'not-done', reason: 'key-revoked' });
    const why: Became | undefined = s ? this.o.sight.hinders(s, a.digest) : { state: 'not-done', reason: 'not-opened', detail: 'record' };
    if (why?.state === 'not-done') return this.change(a, { state: why.state, reason: why.reason, detail: why.detail });
    if (!why) return this.send(asked, a, g, s!);
    this.wait(a, why);
  }
  private wait(a: Answer, why: Became): void {
    const was = this.waits.get(a.digest);
    if (was?.reason !== why.reason || was?.detail !== why.detail) this.o.log?.(`${a.number}: waits, ${[why.reason, why.detail].filter(Boolean).join(' ')}`);
    this.waits.set(a.digest, why);
  }

  /** Whether the session's record has this answer more often than this account says that it was sent; undefined: it cannot be read. */
  private isThere(a: Answer, s: Session): boolean | undefined {
    try {
      const record = this.o.sight.recordOf(s);
      if (record === undefined) return undefined;
      const seen: Seen = { read: a.from ?? 0, arrivals: [] };
      readOn(record, a.number, seen, this.o.clock());
      return seen.arrivals.some(({ seq }) => seq > a.seq);
    } catch {
      return undefined;
    }
  }
  private send(asked: Asked, a: Answer, g: Given, s: Session): void {
    const isThere = this.isThere(a, s);
    if (isThere === undefined) return this.wait(a, { state: 'received', reason: 'unread' });
    if (isThere) return this.change(a, { state: 'unknown' });
    const { sight, clock } = this.o, from = sight.written(s), seq = a.seq + 1, digestOf = ({ question, options }: Pick<Asked, 'question' | 'options'>) => sha256(questionText({ decision: g.decision, question, options, earlier: [] }));
    this.change(a, { state: 'sending', seq, from });
    this.tracks.set(a, { read: from, arrivals: [], since: clock() });
    sight.channelOf(s)!.send({ op: 'send', kind: 'owner-answer', number: a.number, seq, text: answerSaid(g, { isChanged: digestOf(asked) !== digestOf(g), isPaused: sight.isPaused(s) }) });
  }

  // What is kept.

  private sessionOf = (r: Asking): Session | undefined => this.o.sight.sessions().find(s => s.id === r.session);
  private waited(what: string): number {
    if (!this.since.has(what)) this.since.set(what, this.o.clock());
    return this.o.clock() - this.since.get(what)!;
  }
  private change(a: Answer, more: Partial<Answer>): void {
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
