// How a session's channel server has its events written into the ledger (koine/0.4/A02/T02, design rows 59 to 72): for each event it starts
// the program of writer-main.ts anew, by absolute paths, with an empty environment, in a worktree that is found right before
// (worktree.ts). So what goes wrong with one event is that one's alone. An event is known by its id: asked for twice it is written once.
//
// One that waits in the ledger agent's queue is asked after later, for as long as this server lives, until the agent says what became of it.

import { spawn } from 'node:child_process';
import type { Written } from './protocol.ts';
import type { Draft, Task, Wrote } from './wire.ts';
import { type Worktree, worktreeFor } from './worktree.ts';
import type { Given } from './writer.ts';

/** Longer than the program takes at most, and less than the minute that the launcher waits. */
const LIMIT_MS = 55_000;
/** When one in the queue is asked after: after a minute, and then after twice as long each time, to half an hour. */
const LATER_MS = 60_000, LATEST_MS = 30 * 60_000;
/** Of others' refused events, as many as stay with one of its own: the launcher is given all that is in `wrote` in one line, and that has an end. */
const KEPT = 50;

export interface LedgerWriterOptions {
  node: string;
  program: string;
  /** Something in `wrote` is new. */
  changed: () => void;
  /** For tests. */
  laterMs?: number;
}
/** What the session is still to be told: what became of an event that waited, and that one of somebody else's was refused. */
export type News = { draft: Draft; written: Written } | { refused: Wrote['rejected'][number] };

export class LedgerWriter {
  /** Whose the session is, as the launcher says; none before it has. */
  task?: Task;
  /** What came of each event, by its id. */
  readonly wrote: Record<string, Wrote> = {};
  private readonly o: LedgerWriterOptions;
  private readonly running = new Map<string, Promise<Wrote>>();
  private unsaid: News[] = [];

  constructor(o: LedgerWriterOptions) {
    this.o = o;
  }

  /** `waits`: it is in the agent's queue already. */
  write(draft: Draft, waits = false): Promise<Wrote> {
    const was = this.running.get(draft.id);
    if (was) return was;
    const going = this.run(draft, waits).then(w => this.came(draft, w));
    this.running.set(draft.id, going);
    return going;
  }

  /** What the session was not told yet; it is now. */
  news(): News[] {
    return this.unsaid.splice(0);
  }

  /** `later`: after how long it is asked after, if it waits. */
  private came(draft: Draft, w: Wrote, later = this.o.laterMs ?? LATER_MS): Wrote {
    this.wrote[draft.id] = { ...w, rejected: [...(this.wrote[draft.id]?.rejected ?? []), ...w.rejected].slice(-KEPT) };
    this.unsaid.push(...w.rejected.map(refused => ({ refused })));
    this.o.changed();
    if (w.written.is === 'queued') this.later(draft, later);
    return w;
  }
  private later(draft: Draft, ms: number): void {
    setTimeout(() => void this.run(draft, true).then(w => {
      const isOver = w.written.is === 'stored' || w.written.is === 'refused';
      if (isOver) this.unsaid.push({ draft, written: w.written });
      // Otherwise it is where it was, as far as anyone can tell.
      this.came(draft, isOver ? w : { ...w, written: { is: 'queued' } }, Math.min(2 * ms, LATEST_MS));
    }), ms).unref();
  }

  private async run(draft: Draft, waits: boolean): Promise<Wrote> {
    const over = (written: Written, at?: Worktree): Wrote => ({ written, rejected: [], ...(at && { from: at }) });
    if (!this.task?.ledger) return over({ is: 'failed', code: 'no-ledger' });
    const { task, ledger: { socket, agent, worktrees, projects } } = this.task, at = worktreeFor(task, worktrees, projects);
    if (!at) return over({ is: 'failed', code: 'no-worktree' });
    return new Promise(resolve => {
      const child = spawn(this.o.node, [this.o.program], { cwd: at.dir, env: {}, stdio: ['pipe', 'pipe', 'ignore'], timeout: LIMIT_MS, killSignal: 'SIGKILL' });
      let said = '';
      child.stdout.setEncoding('utf8').on('data', (x: string) => (said += x));
      child.stdin.on('error', () => undefined).end(JSON.stringify({ task, ledger: { socket, agent, projects }, draft, ...(waits && { waits }) } satisfies Given));
      // It was not started: the directory is gone by now.
      child.on('error', () => child.pid === undefined && resolve(over({ is: 'failed', code: 'no-worktree' }, at)));
      child.on('close', () => {
        try {
          resolve({ ...(JSON.parse(said) as Pick<Wrote, 'written' | 'rejected'>), from: at });
        } catch {
          resolve(over({ is: 'unknown' }, at));
        }
      });
    });
  }
}
