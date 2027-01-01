// The launcher's roster (koine/0.4/A02/T01, design rows 4, 59 and 81): `roster.json` in its state directory, written whole each
// time. The sessions it has opened, those too that are put away, which are the only ones it touches, the tasks that are told to pause, and how far the
// journal is written: it is written again after every line there, so that an older copy of the journal is known from it.

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { writeWhole } from '../ledger/agent/store.ts';
import type { Tuned } from './config.ts';
import type { Place } from './journal.ts';
import type { Unwritten } from './unwritten.ts';

/** The process a session runs in. Before it is started, and until its pid is written down, there is none in it. */
export interface Run {
  pid?: number;
  /** When it started, as the system says it: the same pid with another start is another process. */
  start?: string;
  /** The digest of the command it was started for. */
  by: string;
  /** It could be spoken to (design row 23). */
  ready: boolean;
  /** What the screen said last of ultracode, which it says only now and then. */
  ultracode?: boolean;
}

export interface Session extends Tuned {
  /** Claude Code's id of the session: a UUID the launcher made. */
  id: string;
  task: string;
  account: number;
  workspace: string;
  run?: Run;
  /** The version of Claude Code when it was ready last; none, it never was. */
  version?: string;
  /** Since when it is put away, or being stopped for it (UTC, to the second). */
  archived?: string;
  /** It was put away, and the owner has opened it again: it runs on, and has no seat. Once it has stopped it is `archived` again. */
  reopened?: true;
  /** What it reported and the ledger does not have. */
  unwritten?: Unwritten;
}

/** The last word of the owner's on a task: `number`, the command that was it, and when he signed it. */
export interface Mark {
  paused: boolean;
  number: string;
  at: string;
}

export class Roster {
  readonly sessions: Session[];
  readonly marks: Record<string, Mark>;
  /** The journal's place when the file was written last; none before the first time. */
  readonly journal?: Place;
  private readonly file: string;
  private readonly place: () => Place;
  private readonly write: typeof writeWhole;

  constructor(dir: string, place: () => Place, write: typeof writeWhole = writeWhole) {
    this.file = path.join(dir, 'roster.json');
    this.place = place;
    this.write = write;
    const kept = existsSync(this.file) ? (JSON.parse(readFileSync(this.file, 'utf8')) as Pick<Roster, 'sessions' | 'marks' | 'journal'>) : { sessions: [], marks: {} };
    this.sessions = kept.sessions;
    this.marks = kept.marks;
    this.journal = kept.journal;
  }

  save(): void {
    this.write(this.file, `${JSON.stringify({ sessions: this.sessions, marks: this.marks, journal: this.place() }, null, 1)}\n`);
  }

  byId = (id: string | undefined): Session | undefined => this.sessions.find(s => s.id === id);

  /** Forget a session that never was ready, or whose record is gone. What its task was told, to pause, stands. */
  remove(s: Session): void {
    this.sessions.splice(this.sessions.indexOf(s), 1);
    this.save();
  }
}
