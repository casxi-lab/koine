// What the verifier keeps on disk (koine/0.4/A02/T00; design rows 14 and 16; ADR-0072 decisions 9, 12 and 13), in
// its own 0700 directory on the system disk, beside `keys.json` (keys.ts):
// - `nonces.jsonl`: each command the owner did sign, with its text, its brief and its nonce, for good; then a line
//   for each change of its status, one when it takes the number of its answer, and one when the site has taken a
//   result; and one of the moment from which commands are written to the ledger, which voids all before it (a trial).
//   What this file says is what holds.
// - `audit.jsonl`: every arrival, judged how and why, and every later change; for people, and for the clock. A
//   line with a `key` is of a command that is used up.
// Each line is written and fsync'd before anything is done on it, a change's audit line before its status: a
// crash in between leaves a command that waits, never one that was acted on without a trace. What waits is judged
// again after a start, unless the audit says it was refused: then it stays refused, whatever was put right since.
//
// The verifier stops taking commands rather than go on without this record (`Halt`): a line that cannot be
// written, a file damaged before its last line (a torn last line is cut off: nothing was done on it), a file gone
// while passkeys are registered, and a clock behind the audit's last moment, by which a command held back could
// become young again. It never makes a missing file anew. Only the clock heals: by itself when it is right again,
// or by the owner's word (`resumeClock`), when it was the audit's moment that was wrong. Files that are whole and older than
// what the ledger holds stop it too (verifier.ts).

import { appendFileSync, closeSync, constants, existsSync, fstatSync, fsyncSync, ftruncateSync, openSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { checkOwnFile, checkPrivateDir, SecretError } from '../ledger/agent/secrets.ts';
import { sha256 } from '../ledger/hash.ts';
import type { HERE, Reason } from '../shared/command/reasons.ts';
import { isObj } from '../shared/ledger/validate.ts';
import { KEYS, readKeys } from './keys.ts';

const NONCES = 'nonces.jsonl', AUDIT = 'audit.jsonl';

/** How far the clock may be behind the audit's last moment (design row 13). */
export const CLOCK_SLACK = 30_000;

export type HaltCode = 'write-failed' | 'files-damaged' | 'files-missing' | 'files-old' | 'clock';

/** Why no command is taken. */
export class Halt extends Error {
  readonly code: HaltCode;
  constructor(code: HaltCode, message: string) {
    super(message);
    this.code = code;
  }
}

/** Another process holds the state. */
export class Locked extends Error {}

/**
 * Of a signed command: `waiting` (its passkey and time hold; its object or the ledger is still to be asked),
 * `tried` (signed as it should be while nothing is written to the ledger: it goes no further), `accepted` (an advance: queued),
 * `handed` (to the executor; koine/0.4/A02/T01), `withdrawn`, `voided` (its key was revoked before it was carried out, or it
 * was only tried), `refused`.
 */
export type Status = 'waiting' | 'tried' | 'accepted' | 'handed' | 'withdrawn' | 'voided' | 'refused';

/** The first line of a command, less its status. */
export interface Signed {
  digest: string;
  number: string;
  kind: string;
  nonce: string;
  object?: string;
  /** The name of the key that signed it. */
  key: string;
  command: string;
  brief?: string;
}
export interface Decision {
  status: Status;
  reason?: Reason | typeof HERE;
  /** The number of the answer it gives, of an accepted answer. */
  answer?: string;
}
export interface Entry extends Signed, Decision {
  /** Whether the site has taken this very status: until then the same command again is only sent again. */
  delivered: boolean;
}

/** Whether a command of the owner's is still to be carried out: an answer is, once accepted, in the ledger. */
export const pending = (e: Entry): boolean => e.status === 'waiting' || ((e.status === 'accepted' || e.status === 'tried') && e.kind === 'advance');

/** Whether a withdrawal, with this result, takes back the command it names. */
export const takesBack = (e: Entry, d: Decision): boolean => e.kind === 'withdraw' && (d.status === 'accepted' || d.status === 'tried');

export { sha256 };

/** Hold `file` until the process ends or `close()`: SQLite's lock, which the system lets go with the process, so none is left behind by a crash. */
export function holdLock(file: string): { close(): void } {
  const db = new DatabaseSync(file);
  try {
    db.exec('BEGIN EXCLUSIVE');
  } catch (e) {
    db.close();
    if ((e as { errcode?: number }).errcode === 5) throw new Locked(`another process holds ${file}`);
    throw e;
  }
  return db;
}

/** Make the two logs that are not there yet: called while no passkey is registered. Halts when one was, and signed: `keys.json` is then gone. */
export function createLogs(dir: string): void {
  if (statSync(path.join(dir, NONCES), { throwIfNoEntry: false })?.size) throw new Halt('files-missing', `commands were signed and ${KEYS} is not there`);
  for (const f of [NONCES, AUDIT]) closeSync(openSync(path.join(dir, f), constants.O_WRONLY | constants.O_CREAT | constants.O_APPEND | constants.O_NOFOLLOW, 0o600));
}

type Line = Record<string, unknown> & { at: string };

/** Append `text` to `fd` and make it durable (tests give one that fails). */
export type Append = (fd: number, text: string) => void;
const append: Append = (fd, text) => {
  appendFileSync(fd, text);
  fsyncSync(fd);
};

export interface StateOptions {
  dir: string;
  /** The time in milliseconds. */
  now: () => number;
  append?: Append;
}

/** The whole lines of a log, each handed on; what follows the last of them was never finished. Its length without that. */
function eachLine(name: string, bytes: Buffer, take: (l: Line) => void): number {
  const end = bytes.lastIndexOf(0x0a) + 1;
  bytes.subarray(0, end).toString('utf8').split('\n').slice(0, -1).forEach((text, i) => {
    try {
      const l = JSON.parse(text) as unknown;
      if (!isObj(l) || typeof l.at !== 'string' || Number.isNaN(Date.parse(l.at))) throw new Error('no line of ours');
      take(l as Line);
    } catch (e) {
      throw new Halt('files-damaged', `${name}, line ${i + 1}: ${(e as Error).message}`);
    }
  });
  return end;
}

/** What `nonces.jsonl` holds. */
class Commands {
  /** The signed commands by their digest, in the order they came. */
  readonly entries = new Map<string, Entry>();
  protected readonly nonces = new Set<string>();
  protected readonly numbers = new Set<string>();
  /** The digests a withdrawal names, also of commands that have not come. */
  protected readonly withdrawals = new Set<string>();
  /** The numbers of answers the ledger was or is being asked to write, each with the digest of its command. */
  protected readonly answers = new Map<string, string>();
  /** Since when commands are written to the ledger; before that they are only tried. */
  writes?: number;

  /** What a line of `nonces.jsonl` says, read back or just written. */
  apply(l: Line): void {
    if (l.writes === true) {
      this.writes = Date.parse(l.at);
      for (const e of this.entries.values()) if (e.status === 'waiting' || e.status === 'tried') Object.assign(e, { status: 'voided', reason: 'trial', delivered: false });
      return;
    }
    const digest = String(l.digest);
    if (l.command !== undefined) {
      if (sha256(String(l.command)) !== digest || this.entries.has(digest)) throw new Error('not the first line of the command it holds');
      const { at: _, ...entry } = l;
      this.entries.set(digest, { ...entry, delivered: false } as Entry);
      this.nonces.add(String(l.nonce));
      this.numbers.add(String(l.number));
      return;
    }
    const e = this.entries.get(digest);
    if (!e) throw new Error('a line of a command that is not there');
    if (l.delivered === true) {
      e.delivered = true;
      return;
    }
    if (l.takes !== undefined) {
      this.answers.set(String(l.takes), digest);
      return;
    }
    Object.assign(e, { status: l.status, reason: l.reason, answer: l.answer, delivered: false });
    if (!takesBack(e, e)) return;
    const target = this.takenBackBy(e);
    this.withdrawals.add(e.object!);
    if (target) Object.assign(target, { status: 'withdrawn', delivered: false });
  }

  /** The command that this withdrawal, once accepted, takes back, if it is here: an answer it came before is refused when it is judged. */
  takenBackBy(withdrawal: Entry): Entry | undefined {
    const target = this.entries.get(withdrawal.object!);
    return target && target.kind === 'advance' && pending(target) ? target : undefined;
  }
}

/**
 * What the log holds now, for a person to look at (commands.ts `status`): without the lock, for the verifier may be running,
 * and nothing is changed. Nothing where no passkey was ever registered.
 */
export function lookAt(dir: string): Pick<Commands, 'entries' | 'writes'> {
  const c = new Commands(), file = path.join(dir, NONCES);
  if (!existsSync(file) && readKeys(dir) === undefined) return c;
  const fd = openSync(file, constants.O_RDONLY | constants.O_NOFOLLOW);
  try {
    checkOwnFile(file, fstatSync(fd));
    eachLine(NONCES, readFileSync(fd), l => c.apply(l));
    return c;
  } finally {
    closeSync(fd);
  }
}

export class State extends Commands {
  /** The audit's latest moment, since the owner last set it right. */
  latest?: number;
  private readonly o: StateOptions;
  private readonly fds: number[] = [];
  private readonly lock: { close(): void };

  /** Throws Locked, Halt, or a SecretError when a file or the directory is not the verifier's alone. */
  constructor(o: StateOptions) {
    super();
    this.o = o;
    checkPrivateDir(o.dir, 'the state directory');
    this.lock = holdLock(path.join(o.dir, 'lock'));
    try {
      this.load();
    } catch (e) {
      this.close();
      throw e;
    }
  }

  private load(): void {
    const { dir } = this.o;
    let keys;
    try {
      keys = readKeys(dir);
    } catch (e) {
      if (e instanceof SecretError) throw e;
      throw new Halt('files-damaged', (e as Error).message);
    }
    if (keys) {
      for (const f of [NONCES, AUDIT]) if (!existsSync(path.join(dir, f))) throw new Halt('files-missing', `passkeys are registered and ${f} is not there`);
    } else createLogs(dir);
    this.read(NONCES, l => this.apply(l));
    const refused = new Map<string, Decision>();
    this.read(AUDIT, l => {
      const digest = String(l.digest);
      // A command's own line is written first, so one the audit saw used up and `nonces.jsonl` does not hold was lost there.
      if (l.digest !== undefined && (l.key !== undefined || l.status !== 'refused') && !this.entries.has(digest)) throw new Error(`${NONCES} does not hold the command`);
      if (l.key !== undefined && l.status === 'refused') refused.set(digest, { status: 'refused', reason: l.reason as Reason });
      this.seen(l);
    });
    for (const [digest, d] of refused) if (this.entries.get(digest)!.status === 'waiting') this.decide(digest, d);
  }

  /** Open a log, cut off a torn last line, and hand on each line. */
  private read(name: string, take: (l: Line) => void): void {
    const file = path.join(this.o.dir, name);
    const fd = openSync(file, constants.O_RDWR | constants.O_APPEND | constants.O_NOFOLLOW);
    this.fds.push(fd);
    checkOwnFile(file, fstatSync(fd));
    const bytes = readFileSync(fd), end = eachLine(name, bytes, take);
    if (end < bytes.length) ftruncateSync(fd, end);
  }

  private write(log: 0 | 1, body: Record<string, unknown>): Line {
    const line: Line = { at: new Date(this.o.now()).toISOString(), ...body };
    try {
      (this.o.append ?? append)(this.fds[log], `${JSON.stringify(line)}\n`);
    } catch (e) {
      throw new Halt('write-failed', `${[NONCES, AUDIT][log]}: ${(e as Error).message}`);
    }
    return line;
  }

  private seen(l: Line): void {
    const at = Date.parse(l.at);
    this.latest = this.latest === undefined || l.what === 'clock-resumed' ? at : Math.max(this.latest, at);
  }

  /** Halts when a file is gone or another one in its place, and when the clock is behind the audit by more than the slack. */
  check(): void {
    for (const [i, f] of [NONCES, AUDIT].entries()) {
      if (statSync(path.join(this.o.dir, f), { throwIfNoEntry: false })?.ino !== fstatSync(this.fds[i]).ino) throw new Halt('files-missing', `${f} is not the file that was opened`);
    }
    if (this.entries.size > 0 && !existsSync(path.join(this.o.dir, KEYS))) throw new Halt('files-missing', `commands were signed and ${KEYS} is not there`);
    const now = this.o.now();
    if (this.latest !== undefined && now < this.latest - CLOCK_SLACK) {
      throw new Halt('clock', `the clock reads ${new Date(now).toISOString()} and the audit's last moment is ${new Date(this.latest).toISOString()}`);
    }
  }

  /** The owner's word that the clock is right and the audit's last moment was not: from here on it is measured from now. */
  resumeClock(): void {
    this.audit({ what: 'clock-resumed', was: new Date(this.latest!).toISOString() });
  }

  /** From now on commands are written to the ledger: all before it is void, by this one line. */
  allowWrites(): void {
    this.audit({ what: 'writes', void: [...this.entries.values()].filter(e => e.status === 'waiting' || e.status === 'tried').map(e => e.number) });
    this.apply(this.write(0, { writes: true }));
  }

  audit(body: Record<string, unknown>): void {
    this.seen(this.write(1, body));
  }

  /** Why no other command may have this nonce or this number. */
  clash(nonce: string, number: string): 'nonce-used' | 'number-taken' | undefined {
    return this.nonces.has(nonce) ? 'nonce-used' : this.numbers.has(number) ? 'number-taken' : undefined;
  }

  isWithdrawn = (digest: string): boolean => this.withdrawals.has(digest);
  /** Whether a withdrawal of this command has come and is not judged yet. */
  withdrawalWaits = (digest: string): boolean => [...this.entries.values()].some(e => e.kind === 'withdraw' && e.status === 'waiting' && e.object === digest);
  /** Whether the first of two commands that came was there before the second. */
  cameBefore(first: string, second: string): boolean {
    const order = [...this.entries.keys()];
    return order.indexOf(first) < order.indexOf(second);
  }
  /** Take `answer` for the command, before the ledger is asked to write it: false when another command's took it, whatever became of that one. */
  takeAnswer(answer: string, digest: string): boolean {
    if (!this.answers.has(answer)) this.apply(this.write(0, { digest, takes: answer }));
    return this.answers.get(answer) === digest;
  }

  /** Use up a signed command's nonce, before anything else is judged of it. */
  use(command: Signed, d: Decision): Entry {
    this.apply(this.write(0, { ...command, ...d }));
    return this.entries.get(command.digest)!;
  }

  decide(digest: string, d: Decision): void {
    this.apply(this.write(0, { digest, ...d }));
  }

  /** The site has taken `status` of the command: of an older status nothing is noted. */
  delivered(digest: string, status: Status): void {
    const e = this.entries.get(digest);
    if (e && e.status === status && !e.delivered) this.apply(this.write(0, { digest, delivered: true }));
  }

  close(): void {
    for (const fd of this.fds.splice(0)) closeSync(fd);
    this.lock.close();
  }
}
