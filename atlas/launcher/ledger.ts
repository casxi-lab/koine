// How a session's channel server has its events written into the ledger (koine/0.4/A02/T02, design rows 59 to 72): for each event it starts
// the program of writer-main.ts anew, by absolute paths, with an empty environment, in a worktree that is found right before
// (worktree.ts). So what goes wrong with one event is that one's alone. An event is known by its id: asked for twice it is written once.
//
// One that waits in the ledger agent's queue, or may, for its answer was lost, is asked after later, for as long as this server lives, until the agent
// says what became of it.
//
// What a session may have written has an end to each thing that is kept of it, for it may ask without one: all that is in `wrote` goes to the launcher in
// one line, and a line that is too long ends the connection (wire.ts).

import { spawn } from 'node:child_process';
import type { Written } from './protocol.ts';
import { isStage } from './stage.ts';
import { type Draft, refusalOf, TAKES, type Task, type Wrote } from './wire.ts';
import { type Worktree, worktreeFor } from './worktree.ts';
import type { Given } from './writer.ts';

/** Longer than the program takes at most, and less than the minute that the launcher waits. */
const LIMIT_MS = 55_000;
/** When one in the queue is asked after: after a minute, and then after twice as long each time, to half an hour. */
const LATER_MS = 60_000, LATEST_MS = 30 * 60_000;
/** Of others' refused events, as many as stay with one of its own, and how much of the reason; the session is told the whole. How many that wait are asked after. And how long `wrote` may be, as JSON. */
const KEPT = 50, REASON = 300, WAITING = 50, ROOM = 64 << 10;
/** How many phases of its batches a session may have written in an hour: a batch has about ten. What the ledger has is public, and stays. */
export const AN_HOUR = 60;
const HOUR_MS = 3_600_000;

export interface LedgerWriterOptions {
  node: string;
  program: string;
  /** Something in `wrote` is new. */
  changed: () => void;
  /** For tests. */
  laterMs?: number;
  clock?: () => number;
}
/** What the session is still to be told: what became of an event that waited, or may have, and that one of somebody else's was refused. */
export type News = { draft: Draft; written: Written } | { refused: Wrote['rejected'][number] };

export class LedgerWriter {
  /** Whose the session is, as the launcher says; none before it has. */
  task?: Task;
  /** What came of each event, by its id. */
  readonly wrote: Record<string, Wrote> = {};
  private readonly o: LedgerWriterOptions;
  private readonly running = new Map<string, Promise<Wrote>>();
  /** Those that wait, or may, and when they are asked after. */
  private readonly waiting = new Map<string, Draft>();
  private readonly later: number;
  private next?: { at: number; timer: NodeJS.Timeout };
  private unsaid: News[] = [];
  /** When the phases of the last hour were to be written, and whether one was too many since. */
  private phases: number[] = [];
  private isOver = false;

  constructor(o: LedgerWriterOptions) {
    this.o = o;
    this.later = o.laterMs ?? LATER_MS;
  }

  write(draft: Draft): Promise<Wrote> {
    const was = this.running.get(draft.id);
    if (was) return was;
    if (isStage(draft.type) && this.isTooOften()) {
      const w: Wrote = { written: { is: 'failed', code: 'too-often' }, rejected: [] };
      // The first is on the card of the session, and those after it change nothing there.
      if (!this.isOver) this.came(draft, w);
      this.isOver = true;
      return Promise.resolve(w);
    }
    const going = this.run(draft, false).then(w => this.came(draft, w));
    this.running.set(draft.id, going);
    return going;
  }
  private isTooOften(): boolean {
    const now = (this.o.clock ?? (() => performance.now()))();
    this.phases = this.phases.filter(at => now - at < HOUR_MS);
    if (this.phases.length >= AN_HOUR) return true;
    this.phases.push(now);
    this.isOver = false;
    return false;
  }
  /** It is in the agent's queue already, or may be, where a server before this one has put it. */
  follow(draft: Draft): void {
    if (this.wrote[draft.id] || this.waiting.has(draft.id)) return;
    this.waiting.set(draft.id, draft);
    this.askIn(0);
  }

  /** What the session was not told yet; it is now. */
  news(): News[] {
    return this.unsaid.splice(0);
  }

  private came(draft: Draft, w: Wrote): Wrote {
    // That the ledger has an event already is no refusal of it, and of one of its own of which all is known nothing is new.
    const own = w.rejected.filter(r => this.waiting.has(r.id)), others = w.rejected.filter(r => !this.waiting.has(r.id) && !this.wrote[r.id] && refusalOf(r).is === 'refused'), was = this.wrote[draft.id];
    this.unsaid.push(...others.map(refused => ({ refused })));
    // What changed last stands last.
    delete this.wrote[draft.id];
    this.wrote[draft.id] = {
      ...w, rejected: [...(was?.rejected ?? []), ...others.map(r => ({ ...r, reason: r.reason.slice(0, REASON) }))].slice(-KEPT), ...(isStage(draft.type) && { draft, at: was?.at ?? Date.now() }),
    };
    // Numbers that nobody knows of are not asked for again.
    if (draft.type !== TAKES && (w.written.is === 'queued' || w.written.is === 'unknown')) {
      this.waiting.set(draft.id, draft);
      if (this.waiting.size > WAITING) this.waiting.delete(this.waiting.keys().next().value!);
      this.askIn(this.later);
    }
    // One that had waited was refused, and told with the answer to another of its own. A notice that came too late is written anew when it is asked after.
    for (const r of own) {
      const waited = this.waiting.get(r.id)!, written = refusalOf(r);
      if (isStage(waited.type) || written.is === 'stored' || r.code !== 'server-409') this.over(waited, { ...this.wrote[r.id], written, rejected: [] });
    }
    this.trim();
    this.o.changed();
    return w;
  }
  /** It waited, and it is known what became of it. */
  private over(draft: Draft, w: Wrote): void {
    this.waiting.delete(draft.id);
    this.unsaid.push({ draft, written: w.written });
    this.came(draft, w);
  }

  /** Ask after those that wait, in `ms` at the latest. */
  private askIn(ms: number): void {
    const at = performance.now() + ms;
    if (this.next && this.next.at <= at) return;
    clearTimeout(this.next?.timer);
    this.next = { at, timer: setTimeout(() => void this.askAfter(ms), ms).unref() };
  }
  private async askAfter(ms: number): Promise<void> {
    this.next = undefined;
    for (const draft of [...this.waiting.values()]) {
      const w = await this.run(draft, true), { written } = w, isOver = written.is === 'stored' || written.is === 'refused' || (written.is === 'failed' && written.code === 'not-there');
      if (!this.waiting.has(draft.id)) continue;
      if (isOver) {
        this.over(draft, w);
        continue;
      }
      // It is where it was, as far as anyone can tell, and so are those behind it.
      if (w.rejected.length > 0) this.came(draft, { ...w, written: this.wrote[draft.id]?.written ?? { is: 'queued' } });
      break;
    }
    if (this.waiting.size > 0) this.askIn(Math.min(Math.max(2 * ms, this.later), LATEST_MS));
  }

  /** Let go of the oldest when it is too much, those first of which nothing more is to come; not of the one that has just changed. */
  private trim(): void {
    const all = Object.entries(this.wrote).map(([id, w]) => ({ id, waits: this.waiting.has(id), size: JSON.stringify(w).length })), before = all.slice(0, -1);
    let over = all.reduce((n, { size }) => n + size, -ROOM);
    for (const { id, size } of [...before.filter(x => !x.waits), ...before.filter(x => x.waits)]) {
      if (over <= 0) return;
      over -= size;
      delete this.wrote[id];
      this.running.delete(id);
    }
  }

  private async run(draft: Draft, waits: boolean): Promise<Wrote> {
    const over = (written: Written, at?: Worktree): Wrote => ({ written, rejected: [], ...(at && { from: at }) });
    if (!this.task?.ledger) return over({ is: 'failed', code: 'no-ledger' });
    const { task, ledger: { socket, agent, worktrees, projects, koine } } = this.task, at = worktreeFor(task, worktrees, projects);
    if (!at) return over({ is: 'failed', code: 'no-worktree' });
    return new Promise(resolve => {
      const child = spawn(this.o.node, [this.o.program], { cwd: at.dir, env: {}, stdio: ['pipe', 'pipe', 'ignore'], timeout: LIMIT_MS, killSignal: 'SIGKILL' });
      let said = '';
      child.stdout.setEncoding('utf8').on('data', (x: string) => (said += x));
      child.stdin.on('error', () => undefined).end(JSON.stringify({ task, ledger: { socket, agent, projects, ...(koine !== undefined && { koine }) }, draft, ...(waits && { waits }) } satisfies Given));
      // It was not started: the directory is gone by now.
      child.on('error', () => child.pid === undefined && resolve(over({ is: 'failed', code: 'no-worktree' }, at)));
      child.on('close', () => {
        try {
          resolve({ ...(JSON.parse(said) as Omit<Wrote, 'from'>), from: at });
        } catch {
          resolve(over({ is: 'unknown' }, at));
        }
      });
    });
  }
}
