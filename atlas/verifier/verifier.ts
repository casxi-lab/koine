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
//
// No answer from the ledger does not say that nothing was written, nor does homelab's refusal. So nothing becomes of a command
// here, be it by a second try, a withdrawal or its passkey revoked, before the ledger has said what it holds: it is asked for
// all of the owner's commands each time, and what became of them there is what counts (`follow`). A command that is not among
// those here, or one that is void there while its passkey counts here, says that these files are old: then one that was refused
// since, or a passkey revoked since, could be good again, and none is taken.
//
// Without a ledger in the config, and until there was one, nothing can be written: a trial. What holds up is `tried`, and
// goes no further. From the moment there is one, all that was tried is void, for good, and so is what was signed before.

import type { HeldCommand } from '../ledger/agent/agent.ts';
import { type Command, CommandError, formOf, LIMITS, readCommand } from '../shared/command/command.ts';
import { briefDigest, identify, questionDigest, type Question } from '../shared/command/digest.ts';
import { HERE, type Reason } from '../shared/command/reasons.ts';
import { signedAnswerNumber } from '../shared/command/numbers.ts';
import { checkSigned, readAssertion, Refused } from './assertion.ts';
import type { Config } from './config.ts';
import { type Key, readKeys } from './keys.ts';
import { type Append, type Decision, type Entry, Halt, Locked, pending, sha256, State, takesBack } from './state.ts';

/** The oldest and the earliest a command may be when it arrives (OD-D701). */
const OLDEST = 5 * 60_000, EARLIEST = 30_000;
/** How old the audit's last line gets (`noteTime`). */
const NOTED = 3_600_000;
/** The kinds with no oldest: an answer's question is open or not, and a withdrawal must be able to overtake an answer after days (OD-D702); late, it only undoes. */
const LATE = new Set(['answer', 'withdraw']);
/** How long the ledger is asked in one round of the loop: the site is to hear of the verifier every 90 seconds, whatever each question takes. */
const ASKING = 40_000;

/** The ledger could not be asked, or not now: the command waits, and all that need the ledger with it. */
export class Unavailable extends Error {}
/** The ledger can be asked, and what becomes of this one command cannot be told now: it waits, and the others go on. */
export class Unsettled extends Error {}

/** A question as the ledger holds it, its signature checked by who gives it: its project, and the id of the event that answered it. */
export interface AskedQuestion extends Question {
  project: string;
  answeredBy?: string;
}

/** The ledger as the verifier uses it. All throw Unavailable, also when no answer comes in time: nothing else is judged meanwhile. */
export interface Ledger {
  /** What it holds of the owner's commands. */
  held(): Promise<HeldCommand[]>;
  /** Throws Refused where the question is not as it was asked, Unsettled where that is so of the event that answered it. */
  question(decision: string): Promise<AskedQuestion | { project: string; answeredBy: string } | undefined>;
  /** Write the owner's event; its id is the command's number, so writing it again changes nothing. Gives why the guards refuse it, or undefined; throws Unsettled where homelab does. */
  write(e: { number: string; digest: string; key: string; command: Command; answer?: string }): Promise<string | undefined>;
  /** Write that an advance is void, its passkey revoked, where nothing else became of it. Gives what the ledger holds of the command then, if anything, or why the guards refuse it; throws as `write`. */
  void(e: { number: string; digest: string; key: string }): Promise<HeldCommand | string | undefined>;
}

/** What the page says of a refusal by the ledger's guards; `ledger` of any other. */
const REFUSALS: Readonly<Record<string, Reason>> = {
  'question-changed': 'object-mismatch', 'decision-not-open': 'question-answered', 'not-an-option': 'not-an-option', 'answer-number-taken': 'answer-number-taken',
  'command-used': 'already-started', 'not-withdrawable': 'not-withdrawable',
};

/** What the server hands on, as it was sent to it. */
export interface Delivery {
  command: string;
  assertion?: unknown;
  brief?: unknown;
}

/** What a judgement looked at, for the audit log: the question as the ledger gave it, a refusal in words. */
interface Seen extends Record<string, unknown> {
  question?: AskedQuestion | { project: string; answeredBy: string };
  detail?: string;
}

/** What the site shows of a command. `number` is missing where the text is no command. */
export interface Report extends Decision {
  digest: string;
  number?: string;
}

export interface VerifierOptions {
  config: Pick<Config, 'state' | 'rpId' | 'origins'>;
  /** Left out, nothing can be written yet. */
  ledger?: Ledger;
  now?: () => number;
  append?: Append;
  log?: (line: string) => void;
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
  /** The lines of the log, each written once: what they are of is asked again in every round. */
  private readonly told = new Set<string>();
  /** Until when the ledger is asked, by a clock that is never set; once it gave no answer, not before the next round. */
  private askUntil = Infinity;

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
      // Not while no passkey is registered: there is nothing to void, and `nonces.jsonl` tells by being empty that no command was signed.
      if (this.o.ledger && !this.state.writes && this.keys().length > 0) this.state.allowWrites();
      this.halt = undefined;
      return this.state;
    } catch (e) {
      if (e instanceof Halt) this.stop(e);
      else if (!this.halt) throw e;
      else if (!(e instanceof Locked)) this.stop(new Halt('files-damaged', (e as Error).message));
      return undefined;
    }
  }

  /** Whether what is signed now is a trial: nothing can be written to the ledger, and never could be. Undefined while no command is taken. */
  get trial(): boolean | undefined {
    return this.state && !this.o.ledger && this.state.writes === undefined;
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
      await this.voidRevoked(s);
      return this.judge(s, d);
    });
  }

  /** Go on with the commands that wait, and void those of a key revoked since. */
  tick(): Promise<void | { halt: Halt }> {
    return this.inTurn(async s => {
      this.askUntil = performance.now() + ASKING;
      if (this.o.ledger) await this.follow(s).catch(ifNoAnswer);
      await this.voidRevoked(s);
      for (const e of [...s.entries.values()]) {
        if (e.status !== 'waiting') continue;
        const { decision, seen } = await this.settle(s, e);
        if (decision.status !== e.status) this.decide(s, e, decision, seen);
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

  /** The names of the passkeys that count no more. */
  private revoked(): Set<string> {
    return new Set(this.keys().filter(k => k.revoked !== undefined).map(k => k.name));
  }

  private async voidRevoked(s: State): Promise<void> {
    const revoked = this.revoked(), left = [...s.entries.values()].filter(e => pending(e) && revoked.has(e.key));
    if (left.length > 0 && s.writes) await this.follow(s).catch(ifNoAnswer);
    for (const e of left) {
      const d = pending(e) ? await this.voided(s, e).catch(ifNoAnswer) : undefined;
      if (d) this.decide(s, e, d);
    }
  }

  /**
   * What becomes of a command whose passkey is revoked: it is void, in the ledger too, unless something else came of it there.
   * What was done already is no more to be done; where the guards do not take that it is void, it is so here alone.
   */
  private async voided(s: State, e: Entry): Promise<Decision> {
    const h = s.writes ? await this.asked(l => l.void({ number: e.number, digest: e.digest, key: e.key })) : undefined;
    if (h === 'command-done') return { status: 'handed' };
    if (typeof h !== 'string') return h ? became(e, h) : { status: 'voided', reason: 'key-revoked' };
    this.tell(`${e.number} is void here alone, its passkey revoked: the ledger does not take that (${h})`);
    return { status: 'voided', reason: HERE };
  }

  private async asked<T>(f: (l: Ledger) => Promise<T>): Promise<T> {
    const { ledger } = this.o;
    if (!ledger || performance.now() >= this.askUntil) throw new Unavailable();
    try {
      return await f(ledger);
    } catch (e) {
      if (e instanceof Unavailable) this.askUntil = 0;
      throw e;
    }
  }

  /**
   * Go by what the ledger holds: each command becomes here what it is there. Halts where these files are older than it. A
   * withdrawal is a command itself, so that one is taken back there by none that is here is one of those that are missing.
   */
  private async follow(s: State): Promise<void> {
    const held = await this.asked(l => l.held()), there = new Set(held.map(h => h.digest)), revoked = this.revoked();
    for (const { number, digest, state } of held) {
      const e = s.entries.get(digest);
      if (!e) throw new Halt('files-old', `the ledger holds ${number}, and the state directory does not: it is an old one, or another`);
      if (state === 'voided' && !revoked.has(e.key)) throw new Halt('files-old', `in the ledger ${number} is void, its passkey revoked, and here ${e.key} is not: the state directory is an old one, or another`);
    }
    for (const h of held) {
      const e = s.entries.get(h.digest)!;
      // Void here, for the ledger did not give it then: now it is to be void there, too.
      const d = h.state === 'stands' && e.reason === 'key-revoked' ? await this.voided(s, e).catch(ifNoAnswer) : became(e, h);
      if (!d || (d.status === e.status && d.reason === e.reason) || (h.state === 'stands' && this.over(s, e, there))) continue;
      if (e.status !== 'waiting' && d.status !== e.status) this.tell(`${e.number} was ${e.status}${e.reason ? ` (${e.reason})` : ''} here, and is ${d.status}, as the ledger has it`);
      this.decide(s, e, d);
    }
  }

  /** Whether a command that stands in the ledger is over here all the same: done, void with its passkey, or taken back by a withdrawal that the ledger had and does not give. */
  private over(s: State, e: Entry, there: Set<string>): boolean {
    return e.status === 'handed' || (e.status === 'voided' && e.reason === HERE)
      || (e.status === 'withdrawn' && [...s.entries.values()].some(w => takesBack(w, w) && w.object === e.digest && !there.has(w.digest)));
  }

  private tell(line: string): void {
    if (!this.told.has(line)) this.o.log?.(line);
    this.told.add(line);
  }

  /** What became of a command, at its arrival or later: in the audit first, with a line for the command it takes back, and then its status. */
  private decide(s: State, e: Entry, d: Decision, line: Record<string, unknown> = {}): void {
    s.audit({ what: 'later', digest: e.digest, number: e.number, ...line, key: e.key, ...d });
    const back = takesBack(e, d) ? s.takenBackBy(e) : undefined;
    if (back) s.audit({ what: 'later', digest: back.digest, number: back.number, key: back.key, status: 'withdrawn', by: e.number });
    if (d.status !== e.status || d.reason !== e.reason) s.decide(e.digest, d);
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
      const untimely = s.writes !== undefined && Date.parse(command.at) < s.writes + EARLIEST ? 'trial' : age > OLDEST && !LATE.has(command.kind) ? 'expired' : age < -EARLIEST ? 'early' : undefined;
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
      if (x instanceof Unsettled && x.message) this.tell(`${e.number} waits: ${x.message}`);
      if (x instanceof Unavailable || x instanceof Unsettled) return { decision: { status: 'waiting' }, seen };
      if (!(x instanceof Refused)) throw x;
      if (x.message) seen.detail = x.message;
      return { decision: { status: 'refused', reason: x.reason as Decision['reason'] }, seen };
    }
  }

  private async carryOut(s: State, e: Entry, seen: Seen): Promise<Decision> {
    if (s.writes) {
      // It may have been written with the answer lost: then that is what became of it.
      await this.follow(s);
      if (e.status !== 'waiting') return reportOf(e);
    }
    let command: Command;
    try {
      command = readCommand(e.command);
    } catch {
      throw new Refused('malformed', 'the format has changed since it came');
    }
    // Whichever of a command and its withdrawal came first counts (OD-D702): the command waits while that is not judged.
    if (s.isWithdrawn(e.digest)) throw new Refused('withdrawn');
    if (s.withdrawalWaits(e.digest)) throw new Unsettled();
    let answer: string | undefined;
    if (command.kind === 'withdraw') this.checkWithdrawal(s, e, command);
    else if (command.kind === 'advance' && (e.brief === undefined || (await digestOf(e.brief)) !== command.object)) throw new Refused('object-mismatch');
    // A trial ends here: a question is in the ledger, which is not asked.
    if (!s.writes) return { status: 'tried' };
    if (command.kind === 'answer') {
      const q = await this.asked(l => l.question(command.target.decision!));
      if (!q) throw new Refused('question-unknown');
      seen.question = q;
      if (!('question' in q) || q.answeredBy !== undefined) throw new Refused('question-answered');
      answer = signedAnswerNumber(q.project, command.at);
      await this.checkAnswer(s, e, command, q, answer);
    }
    if (this.keys().find(k => k.name === e.key)?.revoked !== undefined) return this.voided(s, e);
    const refusal = await this.asked(l => l.write({ number: e.number, digest: e.digest, key: e.key, command, ...(answer ? { answer } : {}) }));
    if (refusal === 'command-withdrawn') throw new Refused(command.kind === 'withdraw' ? 'already-withdrawn' : 'withdrawn', refusal);
    if (refusal !== undefined) throw new Refused(REFUSALS[refusal] ?? 'ledger', refusal);
    return { status: 'accepted', ...(answer ? { answer } : {}) };
  }

  private async checkAnswer(s: State, e: Entry, command: Command, q: AskedQuestion, answer: string): Promise<void> {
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
    if (target.kind === 'answer' && (target.status === 'waiting' || target.status === 'accepted' || target.status === 'tried')) throw new Refused('answer-stands');
    if (target.kind !== 'advance' || !pending(target)) throw new Refused('not-withdrawable');
  }
}

/** What became of a command that is in the ledger. */
function became(e: Entry, h: HeldCommand): Decision {
  if (h.state === 'used') return { status: 'handed' };
  if (h.state === 'withdrawn') return { status: 'withdrawn' };
  if (h.state === 'voided') return { status: 'voided', reason: 'key-revoked' };
  return { status: 'accepted', ...(e.kind === 'answer' ? { answer: signedAnswerNumber(h.project, readCommand(e.command).at) } : {}) };
}

function ifNoAnswer(e: unknown): undefined {
  if (!(e instanceof Unavailable || e instanceof Unsettled)) throw e;
}

/** A brief's digest; one with an unpaired surrogate has none, and so matches no command. */
const digestOf = (brief: string): Promise<string | undefined> => briefDigest(brief).catch(() => undefined);
