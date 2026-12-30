// The launcher's roster (koine/0.4/A02/T01, design rows 4 and 59): `roster.json` in its state directory, written whole each
// time. The sessions it has opened, which are the only ones it touches, and the tasks that are told to pause.

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { writeWhole } from '../ledger/agent/store.ts';
import type { Tuned } from './config.ts';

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
  /** When the last 停止 of it was signed: nothing signed by then is sent to it or opens it. */
  stopped?: string;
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
  private readonly file: string;
  private readonly write: typeof writeWhole;

  constructor(dir: string, write: typeof writeWhole = writeWhole) {
    this.file = path.join(dir, 'roster.json');
    this.write = write;
    const kept = existsSync(this.file) ? (JSON.parse(readFileSync(this.file, 'utf8')) as Pick<Roster, 'sessions' | 'marks'>) : { sessions: [], marks: {} };
    this.sessions = kept.sessions;
    this.marks = kept.marks;
  }

  save(): void {
    this.write(this.file, `${JSON.stringify({ sessions: this.sessions, marks: this.marks }, null, 1)}\n`);
  }

  byId = (id: string | undefined): Session | undefined => this.sessions.find(s => s.id === id);

  remove(s: Session): void {
    this.sessions.splice(this.sessions.indexOf(s), 1);
    this.save();
  }
}
