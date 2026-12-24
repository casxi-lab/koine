// The readback of `record new` (koine/0.3/A03/T00 D2, inventory no 23; ADR-0074 decision 8: before writing, read back
// with the checks CI runs). Before a record is written, the extractor runs on the koine worktree as `npm run sync --
// --worktree` runs it, the same run CI's job `extractor` makes of a commit (extractor/main.ts buildBundle: the gates,
// the front matter, record and data-file checks, links, citations, the join), with the record held in memory as a file
// of the working tree (GitRepo.useOverlay: nothing is written, the index is not touched). What blocks the write is an
// error the record brings, wherever it is reported: one of the record itself, or one of another file that the record
// causes (a plan change's `criteria_reopened` that a close leaves unchecked is reported at the plan change). When that
// run has errors of other files, or the file is in the working tree already (a single record being completed,
// `--replace`), the extractor runs once more without the record, and the errors of the two runs are compared as
// multisets by source (repository and path), code and message (not by line, which a rewrite moves; the front matter
// checks write their file's `<path>:<line>: ` at the head of the message, which is left out of the comparison too:
// batch 1's verification V1-1): what the run with the record has more is new; an error the branch had before (of
// any file) is not. A worktree without errors
// runs once. The file's warnings are listed and do not block (CI compares them with its warning register), but for
// `timeline-path-unknown`, which a file no commit adds yet always has (the branch's commit adds it). The time of each
// run is reported: CI's job runs within its `timeout-minutes` (.github/workflows/check.yml); a run here takes about
// as long as `npm run sync`.

import type { Diagnostic } from '../../shared/model.ts';
import { BUILD, createContext } from '../../extractor/lib/context.ts';
import { GitRepo } from '../../extractor/lib/git.ts';
import { buildBundle, readLedgerAdrs } from '../../extractor/main.ts';
import { laTime } from '../../extractor/timeline.ts';

export type Readback =
  /** `runs`: each run's milliseconds, the one with the record first; `baseline`: whether the run without it ran. */
  | { ran: true; errors: Diagnostic[]; warnings: Diagnostic[]; ms: number; runs: number[]; baseline: boolean }
  | { ran: false; why: string; ms: number };

/** The readback, injected in tests (default: `readback`). */
export type ReadbackRun = (koine: string, files: ReadonlyMap<string, string>) => Promise<Readback>;

/** One run of the extractor on the worktree `koine`, `overlay` read from memory (none: the disk's): its diagnostics, or why it did not run. */
export type Extract = (koine: string, env: NodeJS.ProcessEnv, overlay?: ReadonlyMap<string, string>) => Promise<Diagnostic[] | string>;

const at = (files: ReadonlyMap<string, string>) => (d: Diagnostic) => d.src?.repo === BUILD && files.has(d.src.path);
/** What a file not yet committed always has: the branch's commit adds it (extractor/timeline.ts). */
const UNCOMMITTED = new Set(['timeline-path-unknown']);
/** A message without its own file's `<path>:<line>: ` at the head (sources/front-matter.ts writes it so; V1-1). */
const unlined = (d: Diagnostic) => {
  const path = d.src?.path;
  const m = path !== undefined && d.message.startsWith(path) ? /^:[0-9]+: /.exec(d.message.slice(path.length)) : null;
  return m && path !== undefined ? d.message.slice(path.length + m[0].length) : d.message;
};
const key = (d: Diagnostic) => `${d.src?.repo ?? ''}\u0000${d.src?.path ?? ''}\u0000${d.code}\u0000${unlined(d)}`;

/** The run of the extractor as `npm run sync -- --worktree` makes it. */
export const extract: Extract = async (koine, env, overlay) => {
  const opened = await createContext({ env, revs: {}, worktree: koine, ...(overlay ? { overlay } : {}) });
  try {
    if (!opened.ctx) return `casxi-build cannot be read from ${koine}: ${opened.diagnostics.map(d => `${d.code}: ${d.message}`).join('; ') || 'no reason given'}`;
    await readLedgerAdrs(opened.ctx, { revs: {} }, env);
    const out = await buildBundle(opened.ctx, { generatedAt: laTime(Math.floor(Date.now() / 1000)), diagnostics: opened.diagnostics, env });
    return out.core.diagnostics;
  } finally {
    opened.close();
  }
};

/** The errors of `after` that `before` does not have, as multisets by source, code and message. */
export function newErrors(after: readonly Diagnostic[], before: readonly Diagnostic[]): Diagnostic[] {
  const had = new Map<string, number>();
  for (const d of before) if (d.level === 'error') had.set(key(d), (had.get(key(d)) ?? 0) + 1);
  return after.filter(d => {
    if (d.level !== 'error') return false;
    const n = had.get(key(d)) ?? 0;
    if (n === 0) return true;
    had.set(key(d), n - 1);
    return false;
  });
}

/** Whether a path of `files` is in the working tree's index (its tracked files, as the extractor lists them). */
async function listed(koine: string, files: ReadonlyMap<string, string>): Promise<boolean> {
  const git = new GitRepo(koine, BUILD);
  try {
    const paths = new Set((await git.worktreePaths()).map(p => p.path));
    return [...files.keys()].some(p => paths.has(p));
  } finally {
    git.close();
  }
}

/**
 * The new errors that writing `files` (path → text, paths relative to the worktree's top level) brings, of any file, and
 * the warnings of `files`, as CI would read them.
 */
export async function readback(koine: string, files: ReadonlyMap<string, string>, env: NodeJS.ProcessEnv = process.env, run: Extract = extract): Promise<Readback> {
  const started = performance.now();
  const ms = () => Math.round(performance.now() - started);
  const mine = at(files);
  const with_ = await run(koine, env, files);
  const runs = [ms()];
  if (typeof with_ === 'string') return { ran: false, why: with_, ms: ms() };
  const errors = with_.filter(d => d.level === 'error');
  const warnings = with_.filter(d => d.level === 'warning' && mine(d) && !UNCOMMITTED.has(d.code));
  // Errors of other files, or a file there already: what the run without the record has is not new.
  if (errors.length === 0 || (errors.every(mine) && !(await listed(koine, files)))) return { ran: true, errors, warnings, ms: ms(), runs, baseline: false };
  const second = ms();
  const before = await run(koine, env);
  runs.push(ms() - second);
  if (typeof before === 'string') return { ran: false, why: `the run without the record: ${before}`, ms: ms() };
  return { ran: true, errors: newErrors(errors, before), warnings, ms: ms(), runs, baseline: true };
}
