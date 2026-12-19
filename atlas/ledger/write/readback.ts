// The readback of `record new` (koine/0.3/A03/T00 D2, inventory no 23; ADR-0074 decision 8: before writing, read back
// with the checks CI runs). Before a record is written, the extractor runs on the koine worktree as `npm run sync --
// --worktree` runs it, the same run CI's job `extractor` makes of a commit (extractor/main.ts buildBundle: the gates,
// the front matter, record and data-file checks, links, citations, the join), with the record held in memory as a file
// of the working tree (GitRepo.useOverlay: nothing is written, the index is not touched). What blocks the write is an
// error diagnostic whose source is the file to be written and that is new: a file the working tree already lists (a
// single record being completed, or `--replace`) is read once more without the overlay, and its errors there are not
// new (compared by code and message, not by line, which a rewrite moves). Errors elsewhere are the worktree's, not the
// record's. The file's warnings are listed and do not block (CI compares them with its warning register), but for
// `timeline-path-unknown`, which a file no commit adds yet always has (the branch's commit adds it). The run's
// time is reported: CI's job runs within its timeout (9 minutes), a run here takes about as long as `npm run sync`.

import type { Diagnostic } from '../../shared/model.ts';
import { BUILD, createContext } from '../../extractor/lib/context.ts';
import { GitRepo } from '../../extractor/lib/git.ts';
import { buildBundle, readLedgerAdrs } from '../../extractor/main.ts';
import { laTime } from '../../extractor/timeline.ts';

export type Readback =
  | { ran: true; errors: Diagnostic[]; warnings: Diagnostic[]; ms: number; baseline: boolean }
  | { ran: false; why: string; ms: number };

/** The readback, injected in tests (default: `readback`). */
export type ReadbackRun = (koine: string, files: ReadonlyMap<string, string>) => Promise<Readback>;

const at = (files: ReadonlyMap<string, string>) => (d: Diagnostic) => d.src?.repo === BUILD && files.has(d.src.path);
/** What a file not yet committed always has: the branch's commit adds it (extractor/timeline.ts). */
const UNCOMMITTED = new Set(['timeline-path-unknown']);
const key = (d: Diagnostic) => `${d.src?.path ?? ''}\u0000${d.level}\u0000${d.code}\u0000${d.message}`;

/** The diagnostics of one run of the extractor on the worktree `koine`, with `overlay` read from memory (none: the disk's). */
async function run(koine: string, env: NodeJS.ProcessEnv, overlay?: ReadonlyMap<string, string>): Promise<Diagnostic[] | string> {
  const opened = await createContext({ env, revs: {}, worktree: koine, ...(overlay ? { overlay } : {}) });
  try {
    if (!opened.ctx) return `casxi-build cannot be read from ${koine}: ${opened.diagnostics.map(d => `${d.code}: ${d.message}`).join('; ') || 'no reason given'}`;
    await readLedgerAdrs(opened.ctx, { revs: {} });
    const out = await buildBundle(opened.ctx, { generatedAt: laTime(Math.floor(Date.now() / 1000)), diagnostics: opened.diagnostics, env });
    return out.core.diagnostics;
  } finally {
    opened.close();
  }
}

/** The new errors and the warnings of `files` (path → text, paths relative to the worktree's top level) as CI would read them. */
export async function readback(koine: string, files: ReadonlyMap<string, string>, env: NodeJS.ProcessEnv = process.env): Promise<Readback> {
  const started = performance.now();
  const ms = () => Math.round(performance.now() - started);
  const mine = at(files);
  const with_ = await run(koine, env, files);
  if (typeof with_ === 'string') return { ran: false, why: with_, ms: ms() };
  let errors = with_.filter(d => d.level === 'error' && mine(d));
  const warnings = with_.filter(d => d.level === 'warning' && mine(d) && !UNCOMMITTED.has(d.code));
  // A file the worktree lists already: its errors without the overlay are not new.
  const git = new GitRepo(koine, BUILD);
  let listed: boolean;
  try {
    const paths = new Set((await git.worktreePaths()).map(p => p.path));
    listed = [...files.keys()].some(p => paths.has(p));
  } finally {
    git.close();
  }
  if (listed && errors.length > 0) {
    const before = await run(koine, env);
    if (typeof before === 'string') return { ran: false, why: `the run without the record: ${before}`, ms: ms() };
    const had = new Map<string, number>();
    for (const d of before.filter(x => x.level === 'error' && mine(x))) had.set(key(d), (had.get(key(d)) ?? 0) + 1);
    errors = errors.filter(d => {
      const n = had.get(key(d)) ?? 0;
      if (n === 0) return true;
      had.set(key(d), n - 1);
      return false;
    });
  }
  return { ran: true, errors, warnings, ms: ms(), baseline: listed };
}
