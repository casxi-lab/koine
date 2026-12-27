// The verifier's judgement (koine/0.4/A02/T00 D2; ADR-0072 decisions 9 to 13, ADR-0076 decision 22): it is given what
// the site's server was sent and says what became of it. The server is not trusted: it may change, repeat, hold back
// and reorder. How a command gets here, and what the ledger is, are the caller's (`Ledger`).
//
// The order (design row 12): format, kind, passkey, the assertion's items and its signature, time, nonce, object,
// ledger; what fails a step goes no further, and every arrival is in the audit log. From the signature on:
// - a command the owner signed is used up by its first arrival, whatever comes of it: also when its time is wrong,
//   so that one refused as late or early does not become good again when the clock moves. Only one whose nonce or
//   number is another command's is not noted; it is refused each time, for the other's are kept for good;
// - the same command again is known by its whole digest, before its time is judged. Its first result stands and is
//   what is reported: until the site has taken that result it is only sent again, afterwards it is a replay.
// - what needs the ledger waits (`waiting`) while the ledger cannot be asked; `tick` asks again. The object is then
//   judged as it is at that moment, and the key once more just before the event is written.

import { type Command, CommandError, formOf, LIMITS, readCommand } from '../shared/command/command.ts';
import { briefDigest, identify, questionDigest, type Question } from '../shared/command/digest.ts';
import { signedAnswerNumber } from '../shared/command/numbers.ts';
import { checkSigned, readAssertion, Refused } from './assertion.ts';
import type { Config } from './config.ts';
import { type Key, readKeys } from './keys.ts';
import { type Append, type Decision, type Entry, Halt, Locked, pending, sha256, State } from './state.ts';

/** The oldest and the earliest a command may be when it arrives (OD-D701). */
const OLDEST = 5 * 60_000, EARLIEST = 30_000;
/** How old the audit's last line gets (`noteTime`). */
const NOTED = 3_600_000;
/** The kinds with no oldest: an answer's question is open or not, and a withdrawal must be able to overtake an answer after days (OD-D702); late, it only undoes. */
const LATE = new Set(['answer', 'withdraw']);

/** The ledger could not be asked, or not now: the command waits. */
export class Unavailable extends Error {}

/** A question as the ledger holds it, its signature checked by who gives it: its project, and what answered it (an event's id, a signed answer's being its command's number). */
export interface AskedQuestion extends Question {
  project: string;
  answeredBy?: string;
}

/** The ledger as the verifier uses it. Both throw Unavailable, also when no answer comes in time: nothing else is judged meanwhile. */
export interface Ledger {
  question(decision: string): Promise<AskedQuestion | undefined>;
  /** Write the owner's event; its id is the command's number, so writing it again changes nothing. Gives why the guards refuse it, or undefined. */
  write(e: { number: string; digest: string; key: string; command: Command; answer?: string }): Promise<string | undefined>;
}

/** What the server hands on, as it was sent to it. */
export interface Delivery {
  command: string;
  assertion?: unknown;
  brief?: unknown;
}

/** What a judgement looked at, for the audit log: the question as the ledger gave it, a refusal in words. */
interface Seen extends Record<string, unknown> {
  question?: AskedQuestion;
  detail?: string;
}

/** What the site shows of a command. `number` is missing where the text is no command. */
export interface Report extends Decision {
  digest: string;
  number?: string;
}

export interface VerifierOptions {
  config: Pick<Config, 'state' | 'rpId' | 'origins'>;
  ledger: Ledger;
  now?: () => number;
  append?: Append;
}

const reportOf = (e: Entry): Report => ({ digest: e.digest, number: e.number, status: e.status, ...(e.reason ? { reason: e.reason } : {}), ...(e.answer ? { answer: e.answer } : {}) });

const active = (keys: Key[]): string[] => keys.filter(k => k.revoked === undefined).map(k => k.id);

export class Verifier {
  /** Why no command is taken, while none is. */
  halt?: Halt;
  private state?: State;
  private readonly o: VerifierOptions;
  private readonly now: () => number;
  private queue: Promise<unknown> = Promise.resolve();
  private closed = false;

  /** Throws when another process holds the state, or a file or the directory is not the verifier's alone. */
  constructor(o: VerifierOptions) {
    this.o = o;
    this.now = o.now ?? Date.now;
    this.ready();
  }

  /** One call at a time: between a look at the state and the line it leads to, nothing else is judged. */
  private inTurn<T>(f: (s: State) => Promise<T>): Promise<T | { halt: Halt }> {
    const turn = this.queue.then(async () => {
      const state = this.ready();
      if (!state) return { halt: this.halt! };
      try {
        return await f(state);
      } catch (e) {
        if (!(e instanceof Halt)) throw e;
        this.stop(e);
        return { halt: e };
      }
    });
    this.queue = turn.catch(() => undefined);
    return turn;
  }

  /**
   * The state, unless commands are not taken. A halt lasts until a person has looked and started the verifier again,
   * but for the clock's: then the state was let go, for `resume-clock` to take, and is read again from its files here.
   */
  private ready(): State | undefined {
    if (this.closed) throw new Error('the verifier is closed');
    if (this.halt && this.halt.code !== 'clock') return undefined;
    try {
      this.state ??= new State({ dir: this.o.config.state, now: this.now, append: this.o.append });
      this.state.check();
      this.halt = undefined;
      return this.state;
    } catch (e) {
      if (e instanceof Halt) this.stop(e);
      else if (!this.halt) throw e;
      else if (!(e instanceof Locked)) this.stop(new Halt('files-damaged', (e as Error).message));
      return undefined;
    }
  }

  private stop(halt: Halt): void {
    this.state?.close();
    this.state = undefined;
    this.halt = halt;
  }

  /** Let the state go, for good: every call after this throws. */
  close(): void {
    this.closed = true;
    this.state?.close();
    this.state = undefined;
  }

  /** Judge what arrived: what the site shall show of that command, or why none is judged. */
  receive(d: Delivery): Promise<Report | { halt: Halt }> {
    return this.inTurn(async s => {
      this.voidRevoked(s);
      return this.judge(s, d);
    });
  }

  /** Go on with the commands that wait, and void those of a key revoked since. */
  tick(): Promise<void | { halt: Halt }> {
    return this.inTurn(async s => {
      this.voidRevoked(s);
      for (const e of [...s.entries.values()]) {
        if (e.status !== 'waiting') continue;
        const { decision, seen } = await this.settle(s, e);
        if (decision.status !== 'waiting') this.decide(s, e, decision, seen);
      }
    });
  }

  /** The results the site has not taken yet. */
  reports(): Promise<Report[] | { halt: Halt }> {
    return this.inTurn(async s => [...s.entries.values()].filter(e => !e.delivered).map(reportOf));
  }

  /** The passkeys that count, by their credential ids, and the commands still to be carried out: what the site shows of the verifier itself. */
  holds(): Promise<{ keys: string[]; held: Report[] } | { halt: Halt }> {
    return this.inTurn(async s => ({ keys: active(this.keys()), held: [...s.entries.values()].filter(pending).map(reportOf) }));
  }

  /** The same passkeys while no command is taken: a site that started anew takes a withdrawal only once it knows them. None when they cannot be read. */
  stillCounts(): string[] {
    try {
      return active(readKeys(this.o.config.state) ?? []);
    } catch {
      return [];
    }
  }

  /**
   * Put the time in the audit when its last line is an hour old: the clock is measured against that line, and in days
   * without a command nothing else would tell that it was set back.
   */
  noteTime(): Promise<void | { halt: Halt }> {
    return this.inTurn(async s => {
      if (s.latest === undefined || this.now() - s.latest >= NOTED) s.audit({ what: 'time' });
    });
  }

  /** How many commands of the owner's have come. One that is refused before its signature held, or comes again, is no more. */
  get taken(): number {
    return this.state?.entries.size ?? 0;
  }

  /** The site has taken this report. */
  delivered(r: Report): Promise<void | { halt: Halt }> {
    return this.inTurn(async s => s.delivered(r.digest, r.status));
  }

  private keys(): Key[] {
    try {
      return readKeys(this.o.config.state) ?? [];
    } catch (e) {
      throw new Halt('files-damaged', (e as Error).message);
    }
  }

  private voidRevoked(s: State): void {
    const revoked = new Set(this.keys().filter(k => k.revoked !== undefined).map(k => k.name));
    for (const e of s.entries.values()) if (pending(e) && revoked.has(e.key)) this.decide(s, e, { status: 'voided', reason: 'key-revoked' });
  }

  /** What became of a command, at its arrival or later: in the audit first, with a line for the command it takes back, and then its status. */
  private decide(s: State, e: Entry, d: Decision, line: Record<string, unknown> = {}): void {
    s.audit({ what: 'later', digest: e.digest, number: e.number, ...line, key: e.key, ...d });
    const back = e.kind === 'withdraw' && d.status === 'accepted' ? s.takenBackBy(e) : undefined;
    if (back) s.audit({ what: 'later', digest: back.digest, number: back.number, key: back.key, status: 'withdrawn', by: e.number });
    if (d.status !== e.status) s.decide(e.digest, d);
  }

  private async judge(s: State, d: Delivery): Promise<Report> {
    const digest = sha256(d.command);
    const known = s.entries.get(digest);
    // What came, whatever it is; of a text too long for one, its length.
    const came: Record<string, unknown> = {
      what: 'arrival', digest, command: Buffer.byteLength(d.command) > LIMITS.command ? Buffer.byteLength(d.command) : d.command,
      assertion: Buffer.byteLength(JSON.stringify(d.assertion ?? null)) > LIMITS.assertion ? 'too large' : d.assertion ?? null,
      ...(typeof d.brief === 'string' ? { brief: sha256(d.brief) } : {}),
    };
    let entry: Entry;
    try {
      const { command, key } = await this.check(d, came);
      if (known) {
        if (known.delivered) throw new Refused('replayed');
        s.audit({ ...came, repeated: true, ...reportOf(known) });
        return reportOf(known);
      }
      const age = this.now() - Date.parse(command.at);
      const untimely = age > OLDEST && !LATE.has(command.kind) ? 'expired' : age < -EARLIEST ? 'early' : undefined;
      const number = String(came.number);
      const clash = s.clash(command.nonce, number);
      if (clash) throw new Refused(untimely ?? clash);
      const brief = formOf(command)!.object === 'brief' && typeof d.brief === 'string' ? { brief: d.brief } : {};
      entry = s.use(
        { digest, number, kind: command.kind, nonce: command.nonce, ...(command.object ? { object: command.object } : {}), key: key.name, command: d.command, ...brief },
        untimely ? { status: 'refused', reason: untimely } : { status: 'waiting' },
      );
    } catch (e) {
      if (!(e instanceof Refused)) throw e;
      s.audit({ ...came, status: 'refused', reason: e.reason, ...(e.message ? { detail: e.message } : {}) });
      return known ? reportOf(known) : { digest, ...(came.number ? { number: String(came.number) } : {}), status: 'refused', reason: e.reason as Report['reason'] };
    }
    const { decision, seen } = entry.status === 'waiting' ? await this.settle(s, entry) : { decision: reportOf(entry), seen: {} };
    this.decide(s, entry, decision, { ...came, ...seen });
    return reportOf(entry);
  }

  /** The steps up to the signature; notes the command's number in `came`. Throws Refused. */
  private async check(d: Delivery, came: Record<string, unknown>): Promise<{ command: Command; key: Key }> {
    if (Buffer.byteLength(d.command) > LIMITS.command) throw new Refused('too-large');
    let command: Command;
    try {
      command = readCommand(d.command);
    } catch (e) {
      if (!(e instanceof CommandError)) throw e;
      throw new Refused('malformed', e.message.slice(0, 200));
    }
    const { number, challenge } = await identify(command);
    came.number = number;
    if (d.brief !== undefined && (typeof d.brief !== 'string' || Buffer.byteLength(d.brief) > LIMITS.brief)) throw new Refused('too-large', `the brief is not a text of at most ${LIMITS.brief} bytes`);
    if (!formOf(command)!.taken) throw new Refused('not-enabled');
    const assertion = readAssertion(d.assertion);
    const key = this.keys().find(k => k.id === assertion.id);
    if (!key) throw new Refused('key-unknown');
    if (key.revoked !== undefined) throw new Refused('key-revoked');
    await checkSigned(assertion, key, challenge, this.o.config, this.o.config.origins);
    return { command, key };
  }

  /** The object and the ledger of a command that waits; `waiting` again when the ledger cannot be asked. */
  private async settle(s: State, e: Entry): Promise<{ decision: Decision; seen: Seen }> {
    const seen: Seen = {};
    try {
      return { decision: await this.carryOut(s, e, seen), seen };
    } catch (x) {
      if (x instanceof Unavailable) return { decision: { status: 'waiting' }, seen };
      if (!(x instanceof Refused)) throw x;
      if (x.message) seen.detail = x.message;
      return { decision: { status: 'refused', reason: x.reason as Decision['reason'] }, seen };
    }
  }

  private async carryOut(s: State, e: Entry, seen: Seen): Promise<Decision> {
    let command: Command;
    try {
      command = readCommand(e.command);
    } catch {
      throw new Refused('malformed', 'the format has changed since it came');
    }
    // Whichever of a command and its withdrawal came first counts (OD-D702): the command waits while that is not judged.
    if (s.isWithdrawn(e.digest)) throw new Refused('withdrawn');
    if (s.withdrawalWaits(e.digest)) throw new Unavailable();
    let answer: string | undefined;
    if (command.kind === 'answer') {
      const q = await this.o.ledger.question(command.target.decision!);
      if (!q) throw new Refused('question-unknown');
      seen.question = q;
      answer = signedAnswerNumber(q.project, command.at);
      // This very answer: it was written, and the verifier stopped before it noted so.
      if (q.answeredBy === e.number) return { status: 'accepted', answer };
      await this.checkAnswer(s, e, command, q, answer);
    } else if (command.kind === 'withdraw') this.checkWithdrawal(s, e, command);
    else if (e.brief === undefined || (await digestOf(e.brief)) !== command.object) throw new Refused('object-mismatch');
    if (this.keys().find(k => k.name === e.key)?.revoked !== undefined) return { status: 'voided', reason: 'key-revoked' };
    const refusal = await this.o.ledger.write({ number: e.number, digest: e.digest, key: e.key, command, ...(answer ? { answer } : {}) });
    if (refusal !== undefined) throw new Refused('ledger', refusal);
    return { status: 'accepted', ...(answer ? { answer } : {}) };
  }

  private async checkAnswer(s: State, e: Entry, command: Command, q: AskedQuestion, answer: string): Promise<void> {
    if (q.answeredBy !== undefined) throw new Refused('question-answered');
    if ((await questionDigest(q)) !== command.object) throw new Refused('object-mismatch');
    const chosen = command.body.chosen as string[];
    if (new Set(chosen).size !== chosen.length || !chosen.every(c => q.options.includes(c))) throw new Refused('not-an-option');
    if (!s.takeAnswer(answer, e.digest)) throw new Refused('answer-number-taken');
  }

  /**
   * A withdrawal takes back an advance not begun, or a command that had not come when it did, which is then refused
   * (OD-D701 and, for an answer, OD-D702). An answer that came before it stands, also while it waits for the ledger.
   */
  private checkWithdrawal(s: State, e: Entry, command: Command): void {
    const digest = command.object!, number = command.target.command!;
    const target = s.entries.get(digest);
    if (!number.endsWith(digest.slice(0, 8)) || (target && target.number !== number)) throw new Refused('object-mismatch');
    if (s.isWithdrawn(digest)) throw new Refused('already-withdrawn');
    if (!target || s.cameBefore(e.digest, digest)) return;
    if (target.status === 'handed') throw new Refused('already-started');
    if (target.kind === 'answer' && (target.status === 'waiting' || target.status === 'accepted')) throw new Refused('answer-stands');
    if (target.kind !== 'advance' || !pending(target)) throw new Refused('not-withdrawable');
  }
}

/** A brief's digest; one with an unpaired surrogate has none, and so matches no command. */
const digestOf = (brief: string): Promise<string | undefined> => briefDigest(brief).catch(() => undefined);
