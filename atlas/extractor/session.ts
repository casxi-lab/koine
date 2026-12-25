// A session: one process that reads koine again and again as its main, an implementation repository or the `ledger`
// branch goes forward (koine/0.4/A00/T02). `run` gives the bundle a new process would give (`npm run sync`, main.ts:
// the same buildBundle), only `generatedAt` apart, and a report of how it got it.
//
// The first run reads everything; a later one reads again what has changed since. Kept between two runs are
// - the readers of the repositories (lib/git.ts `GitRepo.keep`: texts, trees, answers and the history read so far);
// - what was read from each file (lib/memory.ts), and the results of the disk cache (lib/cache.ts `withHeld`);
// - where the timeline's replay ended (lib/replay-state.ts), and the shards of the last bundle (lib/bundle-files.ts).
// Nothing else is: the context, its histories and tables, the checks across files and the join are made anew.
//
// A run is `full` when it has nothing to go by (RunReport.cause):
// - `start`: the first run of the session, or the first after one that failed;
// - `history`: the head of a repository is no longer ahead of the last one read on its first-parent chain (main was
//   rewritten): the session starts over, readers included;
// - `spec`: a table every reader goes by has changed (main.ts `openReading`: the table spec, the metadata rules, the
//   document rules or the effectivity table): everything read from a file is read again;
// - `cache`: a result compared with a new reading was not the same (lib/memory.ts `CHECK_MS`), or a run that used
//   results failed: the session starts over and reads everything in the same call.

import type { Diagnostic, RepoInfo, Time } from '../shared/model.ts';
import type { JoinOutput } from './join.ts';
import { withHeld, type Held } from './lib/cache.ts';
import { createContext, type OpenedContext } from './lib/context.ts';
import { GitRepo } from './lib/git.ts';
import { giveBack } from './lib/heap.ts';
import { Kept, sizeOf, type Store } from './lib/kept.ts';
import { CHECK_MS, LeafMemory, withMemory, type LeafCount } from './lib/memory.ts';
import { addReview, buildBundle, readLedgerAdrs, readReview, timed, type ReviewRead, type SyncOptions, type Timing } from './main.ts';
import { searchStore } from './search.ts';
import { writeBundle, type Manifest } from './write.ts';

/** Why a run read everything. */
export type FullCause = 'start' | 'spec' | 'cache' | 'history';

/** What a run reads: the options of `npm run sync` of these names. */
export interface RunOptions extends Partial<Pick<SyncOptions, 'revs' | 'voidAdrs' | 'leasedAdrs' | 'ledgerReview'>> {
  env?: NodeJS.ProcessEnv;
  generatedAt: Time;
}

export interface RunReport {
  mode: 'full' | 'incremental';
  /** Of a full run, why it was one, and what shows it. */
  cause?: FullCause;
  why?: string;
  /** What was read and what was given again, by reader (lib/memory.ts). */
  leaves: Record<string, LeafCount>;
  /** How many of the results given again were compared with a new reading. */
  compared: number;
  /** How many repositories were read, and what git was asked for them (`GitRepo.asked`), not counting a first try that was given up. */
  git: { repositories: number; names: number; commands: number };
  /** The parts of the run, those of a first try that was given up included. */
  timings: Timing[];
  ms: number;
  /** The memory at the end of the run. */
  memory: MemoryUse;
}

/** Megabytes: the process, the most it ever took, its heap, and what it holds outside the heap. */
export interface MemoryUse { rss: number; peak: number; heap: number; external: number }

function memoryUse(): MemoryUse {
  const { rss, heapUsed, external } = process.memoryUsage();
  return { rss: rss / MB, peak: process.resourceUsage().maxRSS / 1024, heap: heapUsed / MB, external: external / MB };
}

interface ReadDone {
  out: JoinOutput;
  /** The repositories read, for the manifest (write.ts). */
  repos: RepoInfo[];
  /** The errors `npm run sync` exits 1 for: those of the repositories, not the review's. */
  errors: Diagnostic[];
}

export interface RunResult extends ReadDone {
  report: RunReport;
}

/** What a session holds between two runs. */
export interface Rest {
  memory: MemoryUse;
  /** The stores, of which a text or an object in several is counted in the first. */
  stores: Record<string, Store>;
}

/** casxi-build could not be read; `diagnostics` say why. */
export class UnreadableError extends Error {
  constructor(readonly diagnostics: Diagnostic[]) {
    super(`casxi-build cannot be read; nothing extracted: ${diagnostics.map(d => d.message).join('; ')}`);
  }
}

const MB = 1024 * 1024;

const memoryLine = ({ rss, peak, heap, external }: MemoryUse) => `${rss.toFixed(0)} MB (peak ${peak.toFixed(0)} MB), heap ${heap.toFixed(0)} MB, outside ${external.toFixed(0)} MB`;

/** What a session holds between two runs (`Session.rest`) as lines, the largest first. */
export function restLines(r: Rest): string[] {
  return [
    `  at rest: ${memoryLine(r.memory)}`,
    ...Object.entries(r.stores).sort(([, a], [, b]) => b.bytes - a.bytes).map(([name, s]) => `  holds ${name.padEnd(20)} ${s.count}, about ${(s.bytes / MB).toFixed(1)} MB`),
  ];
}

/** A report as lines: how the run went, what each reader read and gave again, the longest first, and the parts of the run as they ended. */
export function reportLines(r: RunReport): string[] {
  const ms = (n: number) => `${n.toFixed(0)} ms`;
  const count = (k: 'reused' | 'read') => Object.values(r.leaves).reduce((n, c) => n + c[k], 0);
  return [
    `${r.mode}${r.cause !== undefined ? ` (${r.cause}${r.why !== undefined ? `: ${r.why}` : ''})` : ''} in ${ms(r.ms)}; ${count('read')} read, ${count('reused')} reused, ${r.compared} compared`,
    `  memory: ${memoryLine(r.memory)}`,
    `  git: ${r.git.names} names, ${r.git.commands} commands, ${r.git.repositories} repositories`,
    ...Object.entries(r.leaves).sort(([, a], [, b]) => b.ms - a.ms).map(([name, c]) => `  ${name.padEnd(14)} ${c.read} read, ${c.reused} reused${c.unkept > 0 ? `, ${c.unkept} not kept` : ''}, ${ms(c.ms)}`),
    ...r.timings.map(([label, t]) => `  ${label.padEnd(26)} ${ms(t)}`),
  ];
}

export class Session {
  private readers = new Map<string, GitRepo>();
  private memory = new LeafMemory();
  private held: Held = { files: new Kept() };
  /** The children of the readers of runs that failed: parts of such a run may have started them again. */
  private left: { close(): void }[] = [];
  /** The head of each repository in the last run; undefined when there is none to go by. */
  private heads?: Map<string, string>;
  private busy = false;

  /** `checkMs`: the time a run may spend on comparing results with a new reading (lib/memory.ts). */
  constructor(private readonly opts: { checkMs?: number } = {}) {}

  /** What the readers gave, for the tests, which spoil a result to see it found. */
  get results(): LeafMemory {
    return this.memory;
  }

  /** Read the repositories as they are now, or as `opts` says; one run at a time. */
  async run(opts: RunOptions): Promise<RunResult> {
    if (this.busy) throw new Error('the session is reading');
    const started = performance.now();
    const timings: Timing[] = [];
    // A file that does not read is the caller's fault: nothing is lost.
    const review = opts.ledgerReview !== undefined ? readReview(opts.ledgerReview) : undefined;
    const open = () => timed(timings, 'open repositories', () => this.open(opts));
    const read = (opened: OpenedContext) => this.read(opts, opened, review, timings);
    let cause: FullCause | undefined, why: string | undefined;
    const over = (c: FullCause, w: string) => {
      this.startOver();
      cause = c;
      why = w;
    };
    this.busy = true;
    try {
      if (!this.heads) cause = 'start';
      let opened = await open();
      const moved = await this.rewritten(opened);
      if (moved !== undefined) {
        over('history', moved);
        opened = await open();
      }
      let done: ReadDone;
      try {
        done = await read(opened);
      } catch (e) {
        if (cause !== undefined || e instanceof UnreadableError) throw e;
        over('cache', `the run failed: ${(e as Error).message}`);
        done = await read(await open());
      }
      if (this.memory.wrong !== undefined) {
        over('cache', `not what the file gives now: ${this.memory.wrong}`);
        done = await read(await open());
      }
      if (this.memory.forgot) {
        cause = 'spec';
        why = 'a table every reader goes by has changed';
      }
      const { leaves, compared } = this.memory.report();
      this.memory.end();
      this.held.files.turn();
      const git = { repositories: done.repos.length, names: 0, commands: 0 };
      for (const r of this.readers.values()) {
        git.names += r.asked.names;
        git.commands += r.asked.commands;
        r.turn();
      }
      for (const r of this.left.splice(0)) r.close();
      this.heads = new Map(done.repos.map(r => [r.key, r.head]));
      return {
        ...done,
        report: {
          mode: cause === undefined ? 'incremental' : 'full', ...(cause !== undefined ? { cause } : {}), ...(why !== undefined ? { why } : {}),
          leaves, compared, git, timings, ms: performance.now() - started, memory: memoryUse(),
        },
      };
    } catch (e) {
      this.startOver();
      throw e;
    } finally {
      this.busy = false;
    }
  }

  /** Write the bundle of a run into `dir` (write.ts writeBundle): a shard that holds what it held in the bundle written last is a link to its file. */
  write(dir: string, { out, repos }: ReadDone, generatedAt: Time): Promise<Manifest> {
    return writeBundle(dir, out, { generatedAt, repos }, this.memory.files);
  }

  /** The directory of the bundle written last was moved to `dir`: the next one links to the files there. */
  moved(dir: string): void {
    this.memory.files.moved(dir);
  }

  /**
   * For when nobody waits for the session, after a bundle is written: give the memory the run took back to the system
   * (lib/heap.ts), and say what is held for the next one.
   */
  async rest(): Promise<Rest> {
    if (this.busy) throw new Error('the session is reading');
    giveBack();
    const memory = memoryUse(), seen = new Set<unknown>(), stores: Record<string, Store> = {};
    for (const [key, r] of this.readers) for (const [kind, store] of Object.entries(await r.stores(seen))) stores[`${key} ${kind}`] = store;
    const files = this.held.files.values();
    stores['parse cache'] = { count: files.length, bytes: sizeOf(files, seen) };
    Object.assign(stores, this.memory.stores(seen));
    const { choices, bytes, terms } = searchStore(this.memory.valuesOf('search'));
    stores['search choices'] = { count: choices, bytes };
    stores['search terms'] = { count: terms, bytes: terms * 64 };
    return { memory, stores };
  }

  /**
   * Another session that goes on from the state of this one, with readers of its own (the cases of ci/incremental.ts, each
   * made on one commit). No two sessions of a process may run at a time, a fork and its session neither: `busy` is of one,
   * and the identifiers a run reads by are the process's (shared/ids.ts configureIds), so each would read by the other's.
   */
  fork(): Session {
    if (this.busy) throw new Error('the session is reading');
    const out = new Session(this.opts);
    out.readers = new Map([...this.readers].map(([key, r]) => [key, r.fork()]));
    out.memory = this.memory.fork();
    out.held = { files: this.held.files.copy() };
    if (this.heads) out.heads = new Map(this.heads);
    return out;
  }

  /** Stop the children of the readers; a run after it starts them again. */
  close(): void {
    for (const r of [...this.readers.values(), ...this.left]) r.close();
  }

  /** Forget everything. What still runs of a failed run keeps the old readers and memory, not these, and stores nothing. */
  private startOver(): void {
    this.close();
    this.left.push(...[...this.readers.values()].map(r => r.children));
    this.held.givenUp = true;
    this.readers = new Map();
    this.memory = new LeafMemory();
    this.held = { files: new Kept() };
    this.heads = undefined;
  }

  private open(opts: RunOptions) {
    return createContext({
      env: opts.env ?? process.env, revs: opts.revs ?? {},
      ...(opts.voidAdrs ? { voidAdrs: opts.voidAdrs } : {}), ...(opts.leasedAdrs ? { leasedAdrs: opts.leasedAdrs } : {}),
      reader: (dir, key) => {
        const had = this.readers.get(key);
        if (had && had.dir === dir) return had;
        had?.close();
        const reader = new GitRepo(dir, key).keep();
        this.readers.set(key, reader);
        return reader;
      },
    });
  }

  /** The first repository whose head is not ahead of the last one read, as a message; undefined when there is none. */
  private async rewritten({ ctx }: OpenedContext): Promise<string | undefined> {
    const last = this.heads;
    if (!last || !ctx) return undefined;
    const found = await Promise.all(ctx.infos.map(async i => {
      const from = last.get(i.key);
      return from === undefined || await ctx.repos[i.key]!.onChain(from, i.head) ? undefined : `${i.key}: ${i.head.slice(0, 8)} is not ahead of ${from.slice(0, 8)} on its first-parent chain`;
    }));
    return found.find(m => m !== undefined);
  }

  private async read(opts: RunOptions, { ctx, diagnostics }: OpenedContext, review: ReviewRead | undefined, timings: Timing[]): Promise<ReadDone> {
    const env = opts.env ?? process.env;
    if (!ctx) throw new UnreadableError(diagnostics);
    this.memory.start(this.opts.checkMs ?? CHECK_MS);
    await timed(timings, 'ADR numbers of the ledger', () => withMemory(this.memory, () => readLedgerAdrs(ctx, { revs: opts.revs ?? {}, voidAdrs: opts.voidAdrs, leasedAdrs: opts.leasedAdrs }, env)));
    const out = await withHeld(this.held, () => withMemory(this.memory, () => buildBundle(ctx, { generatedAt: opts.generatedAt, diagnostics, timings, env })));
    const errors = out.core.diagnostics.filter(d => d.level === 'error');
    if (review) await addReview(out.core, review, ctx.build);
    return { out, repos: ctx.infos, errors };
  }
}
