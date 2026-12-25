// The replay of koine's history (extractor/timeline.ts replayHistory), gone on with: a run of a session
// (extractor/session.ts) replays only the commits that came since the last one.
//
// A commit is read against what the commits before it left, so that is what is kept: as it is when the last commit of the
// log is read, before anything is made of it, and as v8 writes it, so that no later code can change it. It holds for the
// next run when
// - the log begins with the same commits: it has the last commit read at the same place;
// - the memory's fingerprint is the same (lib/memory.ts `open`, which forgets it else): the table spec, the document
//   rules and the keys the pages are read by;
// - the export gives the commits read the rendered pages it gave them. A page is asked for as it was at a commit's time,
//   and an export with a time before the last commit read may come after it: every question is asked again.
// Else the whole history is replayed.
//
// The memory's comparison with a new reading (lib/memory.ts `CHECK_MS`) does not look at it: a state that is wrong stays so
// until the history is replayed whole. What watches over it is the comparison with new processes (`npm run -s incremental
// -- --session --cases`), tests/timeline/resume.test.ts, and the new process the pusher that stays starts once a day, or
// within three days while memory is short (deploy/atlas_pusher/resident.py, `renew`).

import { deserialize, serialize } from 'node:v8';
import type { GitCommit } from './git.ts';
import { EFFECTIVITY_PAGE } from './ledger-view.ts';
import { countAgain, leafMemory } from './memory.ts';
import { Permit, type OldReading, type OldReadingCount, type OldReason } from '../old-reading/index.ts';
import type { PageSnapshot, Replay, ReplayIO, ReplayOptions } from '../timeline.ts';

/** All that the reading of one commit leaves to the next, beside `switched` and `old`. */
export interface ReplayState {
  /** Of which the replay reads nothing back but what it adds to. */
  out: Replay;
  /** The tracked pages as they were read last. */
  union: { readonly pages: ReadonlyMap<string, { snap: PageSnapshot }>; set(path: string, snap: PageSnapshot): void };
  /** Its other maps, sets and lists, by name; they are filled in place. */
  held: Record<string, Map<unknown, unknown> | Set<unknown> | unknown[]>;
}

/** A replay that goes on, or that the next one may go on from. */
export interface Resumed {
  /** How many commits of the log are read already. */
  from: number;
  /** The reader to go on with, which notes what it asks of the export. */
  io: ReplayIO;
  /** The old reading after the last commit read. */
  old: OldReading;
  switched: Map<string, string>;
  /** The whole log is read, nothing is made of it yet: keep what it left. */
  save(switched: ReadonlyMap<string, string>): void;
}

/** What is kept of a replay (`LeafMemory.replay`). */
export interface KeptReplay {
  /** The options it was made with. */
  key: string;
  commits: number;
  last: string;
  stored: Buffer;
}

type KeptPermit = [id: string, reason: OldReason, file: string, project: string | undefined];
type Asked = [project: string, stage: string, ct: number, blob: string | undefined, commit: string | undefined];

/**
 * An entry of `Replay.prs` or `Replay.plain` with the SHA of its commit in the commit's place, where `fill` puts the log's:
 * so its keys keep their order.
 */
type BySha<T> = Omit<T, 'commit'> & { commit: string };

/** What `KeptReplay.stored` is written from. */
interface Stored {
  out: Omit<Replay, 'rowPermits' | 'prPermits' | 'statePermits' | 'prs' | 'plain'> & { prs: BySha<Replay['prs'][number]>[]; plain: BySha<Replay['plain'][number]>[] };
  permits: Record<'rowPermits' | 'prPermits' | 'statePermits', KeptPermit[]>;
  pages: [path: string, snap: PageSnapshot][];
  held: ReplayState['held'];
  switched: Map<string, string>;
  /** The calls of the old reading in it. */
  counts: OldReadingCount[];
  /** What it asked of the export, with the answers. */
  asked: Asked[];
}

/** Go on from the last replay of the session with `state`, as replayHistory begins with it; undefined without a session. */
export async function resumeReplay(log: readonly GitCommit[], io: ReplayIO, opts: ReplayOptions, state: ReplayState): Promise<Resumed | undefined> {
  const memory = leafMemory(), run = memory?.opened;
  if (!memory || !run || opts.old !== run.old || log.length === 0) return undefined;
  const key = JSON.stringify([opts.repo, opts.burnupProjects, io.ledger !== undefined]);
  const last = await usable(memory.replay, key, log, io);
  const from = last ? memory.replay!.commits : 0;
  const counts = last?.counts ?? [], asked = last?.asked ?? [];
  if (last) fill(state, last, log);
  // The table of the last commit that changed it: what the old reading may read, counted apart until the end.
  const table = log.slice(0, from).findLast(c => c.changes.some(ch => ch.path === EFFECTIVITY_PAGE))?.changes.find(ch => ch.path === EFFECTIVITY_PAGE);
  const rows = !table || table.status === 'D' || !io.ledger ? [] : await io.ledger.rows(table.blob);
  memory.noted('replay', from, log.length - from);
  return {
    from,
    io: io.ledger ? { ...io, ledger: noting(io.ledger, asked) } : io,
    old: run.oldWith(counts).at(rows),
    switched: last?.switched ?? new Map(),
    save(switched) {
      const { rowPermits, prPermits, statePermits, prs, plain, ...rest } = state.out;
      const stored: Stored = {
        out: { ...rest, prs: prs.map(p => ({ ...p, commit: p.commit.sha })), plain: plain.map(p => ({ ...p, commit: p.commit.sha })) },
        permits: { rowPermits: permitsOf(rowPermits), prPermits: permitsOf(prPermits), statePermits: permitsOf(statePermits) },
        pages: [...state.union.pages].map(([path, { snap }]) => [path, snap]),
        held: state.held, switched: new Map(switched), counts, asked,
      };
      const bytes = serialize(stored);
      // v8 gives a buffer larger than what it wrote.
      memory.replay = { key, commits: log.length, last: log[log.length - 1].sha, stored: Buffer.from(bytes) };
      // The run counts what the replay read, that of the runs before included, and what is read later with its leaves.
      countAgain(run.counter, counts);
      for (const permits of [rowPermits, prPermits, statePermits]) for (const [id, p] of permits) permits.set(id, new Permit(p.reason, p.file, p.project, run.counter));
    },
  };
}

/** What `kept` holds, when it is what the commits of `log` it was made of leave now. */
async function usable(kept: KeptReplay | undefined, key: string, log: readonly GitCommit[], io: ReplayIO): Promise<Stored | undefined> {
  if (!kept || kept.key !== key || log[kept.commits - 1]?.sha !== kept.last) return undefined;
  const stored = deserialize(kept.stored) as Stored;
  for (const [project, stage, ct, blob, commit] of stored.asked) {
    const at = await io.ledger!.page(project, stage, ct);
    if (at?.blob !== blob || at?.commit !== commit) return undefined;
  }
  return stored;
}

/** Put what was `stored` into `state`, which is empty. */
function fill(state: ReplayState, stored: Stored, log: readonly GitCommit[]): void {
  const commitOf = new Map(log.map(c => [c.sha, c]));
  const { prs, plain, ...rest } = stored.out;
  // The leaves are given anew by `save`; until then they are only kept.
  const permits = (of: KeptPermit[]) => new Map(of.map(([id, reason, file, project]) => [id, new Permit(reason, file, project, [])]));
  Object.assign(state.out, rest, {
    prs: prs.map(p => ({ ...p, commit: commitOf.get(p.commit)! })),
    plain: plain.map(p => ({ ...p, commit: commitOf.get(p.commit)! })),
    rowPermits: permits(stored.permits.rowPermits), prPermits: permits(stored.permits.prPermits), statePermits: permits(stored.permits.statePermits),
  } satisfies Partial<Replay>);
  for (const [path, snap] of stored.pages) state.union.set(path, snap);
  for (const [name, from] of Object.entries(stored.held)) {
    const into = state.held[name];
    if (into instanceof Map) for (const [k, v] of from as Map<unknown, unknown>) into.set(k, v);
    else if (into instanceof Set) for (const v of from as Set<unknown>) into.add(v);
    else for (const v of from as unknown[]) into.push(v);
  }
}

const permitsOf = (permits: ReadonlyMap<string, Permit>): KeptPermit[] => [...permits].map(([id, p]) => [id, p.reason, p.file, p.project]);

/** `ledger`, with what it is asked for a time noted in `asked`. */
function noting(ledger: NonNullable<ReplayIO['ledger']>, asked: Asked[]): NonNullable<ReplayIO['ledger']> {
  return {
    rows: blob => ledger.rows(blob),
    async page(project, stage, ct) {
      const at = await ledger.page(project, stage, ct);
      asked.push([project, stage, ct, at?.blob, at?.commit]);
      return at;
    },
  };
}
