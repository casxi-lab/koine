// The launcher's journal (koine/0.4/A02/T01, design rows 11 and 14): `journal.jsonl` in its state directory. The first line
// has a random id; then a line that a command was received, one before anything of it is sent, and one of what became of it.
// Each is on the disk before the next step is taken, so that whatever stops the launcher, the next one knows from here how
// far each command was. No text of a command is in it. Two lines more are of a session, for people alone: that it is put away, which
// is the one stop that nobody signs, and by which event of the ledger; and that it is taken from the roster, for its record is gone.
//
// A line that cannot be written ends the launcher: launchd starts another, which cuts off what is torn and goes by the rest.

import { appendFileSync, closeSync, constants, fstatSync, fsyncSync, ftruncateSync, openSync, readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { checkOwnFile } from '../ledger/agent/secrets.ts';
import { sha256 } from '../ledger/hash.ts';
import type { Became, State } from './protocol.ts';

/** What is known of a command: from its lines, and `delivered` from the session's record. */
export interface Command extends Became {
  digest: string;
  number: string;
  kind: string;
  /** When it was signed (UTC, to the second). */
  at: string;
  /** The id of the session it is for, and that one's task, unless it ended before there was one. */
  session?: string;
  task?: string;
  /** How often it was sent, and where the session's record ended before the first time. */
  seq: number;
  from: number;
  /** The session had said 停住了 of it in another turn, before it was sent again. */
  stuck?: boolean;
}

export type Line =
  | { what: 'received'; digest: string; number: string; kind: string; signed: string; session?: string; task?: string }
  | { what: 'sending'; digest: string; seq: number; from: number; stuck?: true }
  | ({ what: 'result'; digest: string } & Became)
  /** `by`: the seq of the event that closed the task; `read`: when the ledger was asked for that. */
  | { what: 'archived'; session: string; task: string; account: number; by: number; read: string }
  | { what: 'dropped'; session: string; task: string; account: number };

export interface Place {
  id: string;
  lines: number;
  last: string;
}

/** Append `text` to `fd` and make it durable (tests give one that fails). */
export type Append = (fd: number, text: string) => void;
const append: Append = (fd, text) => {
  appendFileSync(fd, text);
  fsyncSync(fd);
};

const UNDER_WAY: readonly State[] = ['received', 'sending', 'delivered'];
export const isOpen = (c: Command): boolean => UNDER_WAY.includes(c.state);

export class Journal {
  id!: string;
  /** The SHA-256 of each line, in order. */
  readonly digests: string[] = [];
  /** By digest, in the order they came. */
  readonly commands = new Map<string, Command>();
  private readonly fd: number;
  private readonly now: () => number;
  private readonly append: Append;

  constructor(dir: string, now: () => number, doAppend: Append = append) {
    this.now = now;
    this.append = doAppend;
    const file = path.join(dir, 'journal.jsonl');
    this.fd = openSync(file, constants.O_RDWR | constants.O_CREAT | constants.O_APPEND | constants.O_NOFOLLOW, 0o600);
    checkOwnFile(file, fstatSync(this.fd));
    const bytes = readFileSync(this.fd), end = bytes.lastIndexOf(0x0a) + 1;
    if (end < bytes.length) ftruncateSync(this.fd, end);
    bytes.subarray(0, end).toString('utf8').split('\n').slice(0, -1).forEach((text, i) => {
      try {
        this.apply(text, i === 0);
      } catch (e) {
        throw new Error(`${file}, line ${i + 1}, is damaged: ${(e as Error).message}`);
      }
    });
    if (this.digests.length === 0) this.put({ journal: randomUUID() }, true);
  }

  private apply(text: string, first: boolean): void {
    const l = JSON.parse(text) as { at: string; journal?: string } & Line;
    if (first) {
      if (typeof l.journal !== 'string') throw new Error('it has no id');
      this.id = l.journal;
    } else if (l.what === 'received') {
      // The same command again only after a `not-sent`; it then counts as come anew.
      this.commands.delete(l.digest);
      this.commands.set(l.digest, { digest: l.digest, number: l.number, kind: l.kind, at: l.signed, session: l.session, task: l.task, state: 'received', seq: 0, from: 0 });
    } else if (l.what !== 'archived' && l.what !== 'dropped') {
      const c = this.commands.get(l.digest);
      if (!c) throw new Error('of a command that was not received');
      if (l.what === 'sending') Object.assign(c, { state: 'sending', detail: undefined, seq: l.seq, from: l.seq === 1 ? l.from : c.from, stuck: c.stuck || l.stuck });
      else if (l.what === 'result') Object.assign(c, { state: l.state, reason: l.reason, detail: l.detail, since: l.since });
      else throw new Error('of no kind it knows');
    }
    this.digests.push(sha256(text));
  }

  private put(body: object, first: boolean): void {
    const text = JSON.stringify({ at: new Date(this.now()).toISOString(), ...body });
    this.append(this.fd, `${text}\n`);
    this.apply(text, first);
  }

  /** What has to keep up with each line, whoever writes it (leads.ts). */
  onLine?: () => void;

  write(line: Line): void {
    this.put(line, false);
    this.onLine?.();
  }

  /** How far it is written: for the roster to say what it goes with. */
  get place(): Place {
    return { id: this.id, lines: this.digests.length, last: this.digests.at(-1)! };
  }
  /** Whether it was at this place once: an older copy of it was not. */
  has = (p: Place): boolean => p.id === this.id && this.digests[p.lines - 1] === p.last;

  /** The commands that are under way, in the order they came. */
  open(): Command[] {
    return [...this.commands.values()].filter(isOpen);
  }

  close(): void {
    closeSync(this.fd);
  }
}
