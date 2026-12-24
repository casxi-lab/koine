// What wakes the reconciler (koine/0.4/A00/T00 D2 and D6): the agent waits on the server's run table
// (atlas/deploy/README.md, GitHub's events; client.ts) and asks for a round at once instead of at the next minute.
// Two things of koine's do: main has a new head, and a pull request of its own closed without a merge. One from a
// fork is written by a stranger, and nothing done to it asks for a round. A table that is another one, or behind
// the cursor held, may have lost either, so it asks for one round too. The same call has the agent read main's plan and
// records again (agent/koine-main.ts `followMain`, which takes its wakes through `rounds` as well; DD-546).
//
// Nothing rests on it: the timer of the rounds (agent/main.ts) runs whatever happens here, and the reconciler reads
// main and the pull requests itself. A wait that ends in an error is asked again from the same cursor, so a
// connection lost or a server that restarts misses nothing; the time between two tries doubles, for a server
// without the path (an older image), one that refuses the token and one that is not there alike.

import { setTimeout as delay } from 'node:timers/promises';
import type { InboundServer, TableAt, TableRow } from './client.ts';

const KINDS = ['push', 'pull_request'];
/** The server holds a wait for 60 seconds at most; under it, so that nothing in between that cuts at a minute does. */
const HELD_SECONDS = 50;
/** After an answer with nothing in it: a server that is stopping answers at once, and would be asked without a pause. */
const PAUSE_SECONDS = 1;
const FIRST_RETRY_SECONDS = 5;
const LAST_RETRY_SECONDS = 300;

/** `YYYY-MM-DDTHH:MM:SSZ`, `seconds` after `at`. */
export const later = (at: string, seconds: number) => `${new Date(Date.parse(at) + seconds * 1000).toISOString().slice(0, 19)}Z`;

/** What does not work: why, since when, after how many tries in a row, and when it is tried again. */
export interface Trouble { reason: string; since: string; tries: number; again: string }

/** The next `Trouble` after `was`: the wait doubles from `first` to `last` seconds. */
export function troubled(was: Trouble | undefined, reason: string, now: string, first: number, last: number): Trouble {
  const tries = (was?.tries ?? 0) + 1;
  return { reason, since: was?.since ?? now, tries, again: later(now, Math.min(first * 2 ** (tries - 1), last)) };
}

export interface WakerDeps {
  server: Pick<InboundServer, 'wait'>;
  /** koine, `owner/name`. */
  repo: string;
  /** Ask the reconciler, and the reading of main, for a round (`rounds`). */
  wake(): void;
  /** The table's name in each answer, and whether it lost rows under the same name, its volume an older copy: the backfill fills either from the start. */
  table(at: { name: string; lost: boolean }): void;
  now(): string;
  /** Resolves after `seconds`, or when `signal` aborts (tests: at once). */
  sleep?(seconds: number, signal: AbortSignal): Promise<unknown>;
  log?(m: string): void;
}

export class Waker {
  private at: TableAt | undefined;
  private woken: string | undefined;
  private trouble: Trouble | undefined;
  private readonly stopping = new AbortController();

  constructor(private readonly d: WakerDeps) {}

  /** For the agent's `status`. */
  status(): { table?: string; cursor?: number; woken?: string; trouble?: Trouble } {
    return { ...this.at, ...(this.woken === undefined ? {} : { woken: this.woken }), ...(this.trouble === undefined ? {} : { trouble: { ...this.trouble } }) };
  }

  /** End the wait that is held, and `run`. */
  stop(): void {
    this.stopping.abort();
  }

  /** Wait again and again until `stop`; never rejects. */
  async run(): Promise<void> {
    const { signal } = this.stopping;
    const sleep = this.d.sleep ?? ((seconds, s) => delay(seconds * 1000, undefined, { signal: s, ref: false }).catch(() => undefined));
    while (!signal.aborted) {
      let pause = 0;
      try {
        const from = this.at;
        const a = await this.d.server.wait(from, KINDS, HELD_SECONDS, signal);
        this.at = { table: a.table, cursor: a.cursor };
        this.trouble = undefined;
        this.d.table({ name: a.table, lost: a.reset === true && a.table === from?.table });
        if (a.reset === true || (a.rows ?? []).some(r => this.matters(r))) {
          this.woken = this.d.now();
          this.d.wake();
        } else if (from !== undefined && (a.rows ?? []).length === 0) pause = PAUSE_SECONDS;
      } catch (e) {
        if (signal.aborted) return;
        const reason = (e as Error).message;
        if (reason !== this.trouble?.reason) this.d.log?.(`ledger inbound: waiting for GitHub's events: ${JSON.stringify(reason)}; the rounds go on by their timer`);
        this.trouble = troubled(this.trouble, reason, this.d.now(), FIRST_RETRY_SECONDS, LAST_RETRY_SECONDS);
        pause = (Date.parse(this.trouble.again) - Date.parse(this.d.now())) / 1000;
      }
      if (pause > 0) await sleep(pause, signal);
    }
  }

  private matters(r: TableRow): boolean {
    if (r.repo.toLowerCase() !== this.d.repo.toLowerCase()) return false;
    return r.kind === 'push' || (r.kind === 'pull_request' && r.fork === false && r.state === 'closed');
  }
}

/**
 * The reconciler's rounds, or the readings of main, one at a time. `poll`, the timer's, starts one unless one is under way. `wake` does too, and
 * one that comes during a round is not lost, for that round may have read main already: another follows it at once, a
 * single one for all that came. `run` handles its own errors.
 */
export function rounds(run: () => Promise<unknown>): { poll(): void; wake(): void } {
  let running = false;
  let asked = false;
  const start = async () => {
    running = true;
    try {
      do {
        asked = false;
        await run();
      } while (asked);
    } finally {
      running = false;
    }
  };
  return {
    poll: () => {
      if (!running) void start();
    },
    wake: () => {
      if (running) asked = true;
      else void start();
    },
  };
}
