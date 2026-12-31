// What the ledger agent keeps on its own disk (inventory rows 59, 62, 63 and 65):
// - the local mirror: every stored event, in seq order, and so the head (seq and hash) — the guards
//   and (batch 3) the export compare against it; an event joins only if it continues the chain;
// - per project, not per session (a session that takes over goes on with what is left): the queue of
//   events waiting to be sent, or sent and not read back yet (signed, with their `expect`; or unsigned,
//   declared for the project, while the session wrote from outside any worktree), the numbers taken
//   from the leases and not yet used, and the refusals the session has not yet been told about (and
//   those of an internal writer's queued events, until that writer is told: DD-404);
// - the reconciler's state (koine/0.3/A05/T01: how far it reconciled main, and what it carries), and
//   the import's and the mirror's (koine/0.3/A05/T02: what was imported where, how far it mirrored).
// Files are replaced whole through a temporary file, fsync'd, then renamed, so a crash leaves the old
// or the new content; the mirror is a JSONL file appended to and fsync'd; at load a torn last line
// is cut off, and any other bad line stops the agent.

import { closeSync, existsSync, fsyncSync, mkdirSync, openSync, readFileSync, readdirSync, renameSync, truncateSync, writeFileSync, writeSync } from 'node:fs';
import path from 'node:path';
import { ZERO_HASH } from '../../shared/ledger/kinds.ts';
import type { LedgerEvent } from '../../shared/ledger/projection.ts';
import { eventHash } from '../hash.ts';

/** The writers that run in the agent's process and write through `Agent.runInternal`: the import and mirror, the reconciler. */
export type InternalWriter = 'importer' | 'reconciler';

/**
 * One waiting event: `signed` with the event as it will be posted (and, an internal writer's, that writer: DD-404), or
 * unsigned, the writer's draft and context. `seq`: where homelab says that it stored it, while it is not read back.
 */
export type QueueEntry =
  | { signed: true; event: Record<string, unknown>; writer?: InternalWriter; seq?: number }
  | { signed: false; draft: Record<string, unknown>; actor: Record<string, unknown>; at: string };

/** Whose a refused event was (DD-435): a session's or an internal writer's; `not-recorded` is what the writing tool writes for one with no `source`. */
export type RejectionSource = 'session' | InternalWriter | 'not-recorded';

/** A queued event refused when it was posted: when (`at`), and whose it was (`source`; none in one kept before the agent recorded it). */
export interface Rejection { id: string; type: string; subject: string; code: string; reason: string; at: string; source?: RejectionSource }

export interface ProjectState {
  queue: QueueEntry[];
  /** Numbers taken from the leases (by prefix) and not yet the subject of an event. */
  taken: Record<string, number[]>;
  rejections: Rejection[];
  /** An internal writer's queued events refused when they were posted, not yet told to that writer (DD-404); absent: none. */
  internal?: (Rejection & { writer: InternalWriter })[];
}

const emptyProject = (): ProjectState => ({ queue: [], taken: {}, rejections: [] });

/** What the agent reads and writes of its state (agent.ts): the Store, or a MemoryStore for a preview. */
export type AgentStore = Pick<Store, 'mirror' | 'head' | 'append' | 'project' | 'saveProject' | 'projects'>;

/**
 * The agent's state in memory, from given events (koine/0.3/A03/T01: the writing tool's preview when
 * the ledger agent is unreachable judges on the exported events with the agent's own code, and
 * keeps nothing; OD-D290 question 3). The chain is not checked: the events were checked on export.
 */
export class MemoryStore implements AgentStore {
  private readonly events: LedgerEvent[];
  private readonly states = new Map<string, ProjectState>();

  constructor(events: readonly LedgerEvent[]) {
    this.events = [...events];
  }

  mirror(): readonly LedgerEvent[] {
    return this.events;
  }

  head(): { seq: number; hash: string } {
    const last = this.events[this.events.length - 1];
    return last ? { seq: last.seq, hash: last.hash as string } : { seq: 0, hash: ZERO_HASH };
  }

  append(events: readonly LedgerEvent[]): void {
    this.events.push(...events);
  }

  project(project: string): ProjectState {
    return structuredClone(this.states.get(project) ?? emptyProject());
  }

  saveProject(project: string, state: ProjectState): void {
    this.states.set(project, structuredClone(state));
  }

  projects(): string[] {
    return [...this.states.keys()].sort();
  }
}

/** Replace a file whole, durably (0600): the old or the new content after a crash, never a part. */
export function writeWhole(file: string, text: string): void {
  const tmp = `${file}.tmp`;
  const fd = openSync(tmp, 'w', 0o600);
  try {
    writeFileSync(fd, text); // writes on until all is written, which writeSync does not on a disk almost full
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
  renameSync(tmp, file);
  syncDir(path.dirname(file));
}

/** Make durable which files a directory holds, by which names. */
export function syncDir(dir: string): void {
  const fd = openSync(dir, 'r');
  try {
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
}

export class Store {
  readonly dir: string;
  private events: LedgerEvent[] = [];

  constructor(dir: string) {
    this.dir = dir;
    mkdirSync(path.join(dir, 'projects'), { recursive: true, mode: 0o700 });
    const file = this.mirrorFile();
    if (!existsSync(file)) return;
    const text = readFileSync(file, 'utf8');
    // Every append ends with a newline; text after the last one is a torn append, cut off so the next
    // append starts a line of its own. A bad line before it is damage, and the agent does not start.
    const end = text.lastIndexOf('\n') + 1;
    if (end < text.length) truncateSync(file, Buffer.byteLength(text.slice(0, end), 'utf8'));
    const lines = text.slice(0, end).split('\n').slice(0, -1);
    lines.forEach((line, i) => {
      let ev: LedgerEvent;
      try {
        ev = JSON.parse(line) as LedgerEvent;
      } catch {
        throw new Error(`the mirror's line ${i + 1} is not JSON: the mirror is damaged`);
      }
      this.check(ev);
      this.events.push(ev);
    });
  }

  private mirrorFile(): string {
    return path.join(this.dir, 'mirror.jsonl');
  }

  /** The stored events, in seq order. */
  mirror(): readonly LedgerEvent[] {
    return this.events;
  }

  /** The head of the mirror: the last seq (0 when empty) and its hash. */
  head(): { seq: number; hash: string } {
    const last = this.events[this.events.length - 1];
    return last ? { seq: last.seq, hash: last.hash as string } : { seq: 0, hash: ZERO_HASH };
  }

  private check(ev: LedgerEvent): void {
    const head = this.head();
    if (ev.seq !== head.seq + 1) throw new Error(`the mirror holds seq ${head.seq}; event ${ev.seq} does not follow it`);
    if (ev.prev !== head.hash) throw new Error(`event ${ev.seq}: prev is not the mirror's head`);
    if (ev.hash !== eventHash(ev)) throw new Error(`event ${ev.seq}: hash does not match`);
  }

  /** Add stored events (they must continue the mirror's chain). */
  append(events: readonly LedgerEvent[]): void {
    if (events.length === 0) return;
    const fd = openSync(this.mirrorFile(), 'a', 0o600);
    try {
      for (const ev of events) {
        this.check(ev);
        writeSync(fd, `${JSON.stringify(ev)}\n`);
        this.events.push(ev);
      }
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
  }

  private projectFile(project: string): string {
    if (!/^[a-z][a-z0-9-]*$/.test(project)) throw new Error(`not a project key: ${project}`);
    return path.join(this.dir, 'projects', `${project}.json`);
  }

  project(project: string): ProjectState {
    const file = this.projectFile(project);
    return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as ProjectState) : emptyProject();
  }

  saveProject(project: string, state: ProjectState): void {
    writeWhole(this.projectFile(project), `${JSON.stringify(state)}\n`);
  }

  /** What the export wrote under snapshot/ on the ledger branch (path → blob id); undefined before its first batch. */
  exportWritten(): Record<string, string> | undefined {
    const file = path.join(this.dir, 'export-written.json');
    return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Record<string, string>) : undefined;
  }

  saveExportWritten(written: Record<string, string>): void {
    writeWhole(path.join(this.dir, 'export-written.json'), `${JSON.stringify(written)}\n`);
  }

  /** The reconciler's state (ledger/reconcile/reconcile.ts); undefined before it starts. */
  reconcileState(): unknown {
    const file = path.join(this.dir, 'reconcile.json');
    return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : undefined;
  }

  saveReconcileState(state: unknown): void {
    writeWhole(path.join(this.dir, 'reconcile.json'), `${JSON.stringify(state)}\n`);
  }

  /** The import's and the mirror's state (ledger/import/mirror.ts); undefined before the import is written. */
  importState(): unknown {
    const file = path.join(this.dir, 'import.json');
    return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : undefined;
  }

  saveImportState(state: unknown): void {
    writeWhole(path.join(this.dir, 'import.json'), `${JSON.stringify(state)}\n`);
  }

  /** The projects that have a state file. */
  projects(): string[] {
    return readdirSync(path.join(this.dir, 'projects')).filter(f => f.endsWith('.json')).map(f => f.slice(0, -'.json'.length)).sort();
  }
}
