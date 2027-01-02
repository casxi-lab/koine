// The owner's answers on their way to the sessions that have asked (koine/0.4/A02/T03, design rows 24 to 28, 36 and 37), from when the ledger has them. What becomes of one in
// the ledger is not touched by any of this: it is accepted there, and how far it is then is told beside that.
//
// `answers.jsonl`, beside the verifier's other files and read by no version before this one: for each answer first the question that it was judged by, written down before the ledger
// is asked to write it, and by which a session may see later what was answered (answers.ts); then a line each time that the launcher says something else of it, and one when the site has
// taken how it ended. Only an answer that has the first of these is sent. So none is that was accepted before there was this file, while an older version was there, or is known from
// the ledger alone; and `recover` leaves the file as it is.
//
// An answer has no time limit, and no withdrawal takes it back. It is given to the launcher again and again, whole, until that says how it ended (launcher/protocol.ts, `answers`): there it
// is known by its digest, and not sent twice for that. Whether its passkey still counts is said each time.

import { appendFileSync, closeSync, constants, existsSync, fstatSync, fsyncSync, ftruncateSync, openSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { checkOwnFile } from '../ledger/agent/secrets.ts';
import { ANSWERS as AT_ONCE, type Became, type Given, type State as Sent } from '../launcher/protocol.ts';
import { type Stage, type StageName, STAGES } from '../shared/command/stages.ts';
import { isObj } from '../shared/ledger/validate.ts';
import { commandOf } from './carry.ts';
import type { Launcher } from './launcher.ts';
import { type Append, type Entry, Halt, stageSaid } from './state.ts';
import { Unavailable } from './verifier.ts';

export const ANSWERS = 'answers.jsonl';

/** A question as the owner was shown it. */
export interface Shown { question: string; options: string[] }
interface Out extends Shown {
  decision: string;
  /** What the launcher said last; and whether the site has taken that, where it is the end. */
  stage?: Stage;
  isTold?: boolean;
}

/** How far it is, by the launcher's word: what is received with a reason waits for that, also where it came into other turns before. */
const STAGE: Partial<Record<Sent, StageName>> = { received: 'given', sending: 'given', delivered: 'delivered', done: 'done', 'no-report': 'no-report', merged: 'merged', 'not-done': 'not-done' };
const isOver = (s: Stage | undefined): boolean => s !== undefined && STAGES[s.at].over;
const isSame = (a: Stage | undefined, b: Stage | undefined): boolean => a?.at === b?.at && a?.reason === b?.reason && a?.detail === b?.detail;
const append: Append = (fd, text) => {
  appendFileSync(fd, text);
  fsyncSync(fd);
};

export interface AnswersOutOptions {
  dir: string;
  now: () => number;
  append?: Append;
  log?: (line: string) => void;
}

export class AnswersOut {
  private readonly o: AnswersOutOptions;
  private readonly file: string;
  /** None before there is the first line. */
  private fd?: number;
  /** By the digest of the command. */
  private readonly all = new Map<string, Out>();
  /** Why one is not with the launcher, as this process sees it; and what the site has taken of each. */
  private readonly waits = new Map<string, Stage>();
  /** In which round the launcher was asked after each last, and how many there were. */
  private readonly asked = new Map<string, number>();
  private rounds = 0;
  private readonly told = new Map<string, Stage>();

  constructor(o: AnswersOutOptions) {
    this.o = o;
    this.file = path.join(o.dir, ANSWERS);
    if (!existsSync(this.file)) return;
    const fd = this.open(0), bytes = readFileSync(fd), end = bytes.lastIndexOf(0x0a) + 1;
    // Nothing was done on a line that was not finished.
    if (end < bytes.length) ftruncateSync(fd, end);
    let damaged = 0;
    for (const line of bytes.subarray(0, end).toString('utf8').split('\n').slice(0, -1)) if (!this.read(line)) damaged += 1;
    // No command waits for this file. An answer without its question is not sent, and one of which a later line is missing the launcher knows.
    if (damaged > 0) o.log?.(`${ANSWERS}: ${damaged} damaged lines are passed over`);
  }
  private open(more: number): number {
    this.fd = openSync(this.file, constants.O_RDWR | constants.O_APPEND | constants.O_NOFOLLOW | more, 0o600);
    checkOwnFile(this.file, fstatSync(this.fd));
    return this.fd;
  }
  private read(line: string): boolean {
    try {
      const l = JSON.parse(line) as unknown;
      if (!isObj(l) || typeof l.digest !== 'string') return false;
      if (typeof l.question === 'string' && typeof l.decision === 'string' && Array.isArray(l.options)) {
        this.all.set(l.digest, { decision: l.decision, question: l.question, options: l.options as string[] });
        return true;
      }
      const out = this.all.get(l.digest);
      if (!out || !(l.told === true || (isObj(l.stage) && Object.hasOwn(STAGES, String(l.stage.at))))) return false;
      if (l.told === true) out.isTold = true;
      else out.stage = l.stage as unknown as Stage;
      return true;
    } catch {
      return false;
    }
  }
  private write(digest: string, body: object): void {
    try {
      (this.o.append ?? append)(this.fd ?? this.open(constants.O_CREAT), `${JSON.stringify({ at: new Date(this.o.now()).toISOString(), digest, ...body })}\n`);
    } catch (e) {
      throw new Halt('write-failed', `${ANSWERS}: ${(e as Error).message}`);
    }
  }
  close(): void {
    if (this.fd !== undefined) closeSync(this.fd);
  }

  /** Write down the question that an answer was judged by, before the ledger has the answer. */
  keep(digest: string, { decision, question, options }: Out): void {
    if (this.all.has(digest)) return;
    this.write(digest, { decision, question, options });
    this.all.set(digest, { decision, question, options });
  }
  /** The question that an answer was given to. */
  shown(digest: string): Shown | undefined {
    const out = this.all.get(digest);
    return out && { question: out.question, options: out.options };
  }

  // What the site is told.

  /** How far an accepted answer is; none of one that is not sent. */
  stageOf(e: Entry): Stage | undefined {
    const out = this.outOf(e);
    return out && stageSaid(this.waits.get(e.digest) ?? out.stage ?? { at: 'given' });
  }
  isNews(e: Entry): boolean {
    const out = this.outOf(e);
    return out !== undefined && !out.isTold && !isSame(this.told.get(e.digest), this.stageOf(e));
  }
  /** The site has this of it. */
  taken(e: Entry, stage: Stage | undefined): void {
    const out = this.outOf(e);
    if (!out || !stage) return;
    this.told.set(e.digest, stage);
    if (out.isTold || !isOver(out.stage) || !isSame(out.stage, stage)) return;
    this.write(e.digest, { told: true });
    out.isTold = true;
  }
  private outOf = (e: Entry): Out | undefined => (e.kind === 'answer' && e.status === 'accepted' ? this.all.get(e.digest) : undefined);

  // What the launcher is asked.

  private left = (entries: Iterable<Entry>): Entry[] => [...entries].filter(e => this.outOf(e) && !isOver(this.outOf(e)!.stage));
  /** Whether one is on its way to its session at this moment: one that waits for that may do so for days. */
  isBusy = (entries: Iterable<Entry>): boolean => this.left(entries).some(e => this.stageOf(e)!.at === 'given');

  /**
   * Give the launcher those that are not over, and take in how far each is: where there are more than it takes at once, those that it was asked after the longest ago, so that they take
   * turns. `launcher`: none where it has not answered just now.
   */
  async round(entries: Iterable<Entry>, launcher: Launcher | undefined, isRevoked: (e: Entry) => boolean): Promise<void> {
    const left = this.left(entries), last = (e: Entry) => this.asked.get(e.digest) ?? 0;
    if (left.length === 0) return;
    const now = [...left].sort((a, b) => last(a) - last(b)).slice(0, AT_ONCE);
    this.rounds += 1;
    for (const e of now) this.asked.set(e.digest, this.rounds);
    let said: Record<string, Became> | undefined, why = 'launcher';
    try {
      said = await launcher?.answers?.(now.flatMap(e => this.given(e, isRevoked(e)) ?? []));
      if (launcher) why = 'launcher-old';
    } catch (x) {
      if (!(x instanceof Unavailable)) throw x;
    }
    if (said) for (const e of now) this.hear(e, said[e.digest]);
    // What is in the session is there, whether the launcher is or not; but not what is to be said again.
    else for (const e of left) {
      const { stage } = this.all.get(e.digest)!;
      if (stage?.at !== 'delivered' || stage.detail === 'merged') this.wait(e, { at: 'queued', reason: why });
    }
  }
  private given(e: Entry, isRevoked: boolean): Given | undefined {
    const c = commandOf(e), { decision, question, options, stage } = this.all.get(e.digest)!;
    if (!c) return undefined;
    const { chosen, own, note } = c.body as Pick<Given, 'chosen' | 'own' | 'note'>;
    return {
      digest: e.digest, number: e.answer!, decision, at: c.at, question, options, chosen, ...(own !== undefined && { own }), ...(note !== undefined && { note }), ...(isRevoked && { revoked: true }), ...(stage && { had: true }),
    };
  }
  private hear({ digest, answer }: Entry, b: Became | undefined): void {
    if (!b) return;
    const { state, reason, detail, since } = b, out = this.all.get(digest)!, at = STAGE[state] ?? 'unknown', why = { ...(reason && { reason }), ...(detail !== undefined && { detail }) };
    const stage: Stage = state === 'received' && reason ? { at: 'queued', ...why, since: this.time() } : { at, ...why, ...(since && { since }) };
    this.waits.delete(digest);
    if (isSame(out.stage, stage)) return;
    this.write(digest, { stage });
    out.stage = stage;
    this.say(answer!, stage);
  }
  private wait({ digest, answer }: Entry, stage: Stage): void {
    if (isSame(this.waits.get(digest), stage)) return;
    this.waits.set(digest, { ...stage, since: this.time() });
    this.say(answer!, stage);
  }
  private say = (number: string, { at, reason, detail }: Stage): void => this.o.log?.(`${number} answer: ${[at, reason, detail].filter(Boolean).join(' ')}`);
  private time = (): string => new Date(this.o.now()).toISOString().replace(/\.\d+Z$/, 'Z');
}
