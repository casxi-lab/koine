// Parse command (`npm run parse -- …`, run in atlas/): the parse layer's output for a koine working
// tree, as JSON on standard output (or in the file --out names). Read-only: it writes nothing to the
// working tree, its index or the repository; parse results are kept in the blob cache (ATLAS_CACHE,
// default atlas/.cache, which git ignores).
//
//   npm run -s parse -- [--worktree <dir>] [--out <file>] [<path>...]
//       every file of the working tree (or those at or under the paths given): ParsedWorkspace
//   npm run -s parse -- --changed <from> <to> [--worktree <dir>]
//       the files whose content differs between two commits: ChangedFiles
//   npm run -s parse -- --measure --cache <dir> [--edit <path>] [--add <path>] [--worktree <dir>]
//       timings: the whole working tree with an empty cache (cold), then again with the cache filled
//       and, in memory only, a line appended to --edit and a new file at --add (warm); at least one
//       of the two (one alone: the single-file changes of koine/0.3/A02/T00 D2)
//
// The working tree defaults to the one this atlas/ is in. The types are in shared/parse.ts. Exit
// code 0 on success, 1 when the directory is not a git working tree or a commit does not resolve,
// 2 on a usage error (an unknown option, a missing value, --out inside the working tree or not a
// path a file can be written at: under a file, or through a loop of symbolic links; a --cache
// directory that is not empty).

import { existsSync, lstatSync, readdirSync, readlinkSync, realpathSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { isEntryPoint } from '../extractor/lib/entry.ts';
import { GitRepo } from '../extractor/lib/git.ts';
import type { ParsedWorkspace } from '../shared/parse.ts';
import { changedFiles, parseWorkspace } from './workspace.ts';

const DEFAULT_WORKTREE = fileURLToPath(new URL('../..', import.meta.url));

export interface Run {
  code: number;
  stdout: string;
  stderr: string;
}

/** Text of the file --add stands for in --measure: a short record with front matter and a table. */
export const MEASURE_RECORD = '---\nkind: batch\ndate: 2026-12-03\n---\n\n本批未勾选（第 1 次）\n\n# measure\n\n| a | b |\n| --- | --- |\n| 1 | 2 |\n';

const usage = (msg: string): Run => ({
  code: 2,
  stdout: '',
  stderr: `parse: ${msg}\nusage: npm run -s parse -- [--worktree <dir>] [--out <file>] [<path>...]\n`
    + '       npm run -s parse -- --changed <from> <to> [--worktree <dir>]\n'
    + '       npm run -s parse -- --measure --cache <dir> [--edit <path>] [--add <path>] [--worktree <dir>]\n',
});

/**
 * `p` with symbolic links resolved, as far as it exists (a file still to be written keeps its name).
 * A dangling link is followed to where it points, so that a file written through it is judged there.
 */
function real(p: string, hops = 0): string {
  try {
    return realpathSync(p);
  } catch {
    if (hops < 40 && lstatSync(p, { throwIfNoEntry: false })?.isSymbolicLink()) {
      return real(resolve(dirname(p), readlinkSync(p)), hops + 1);
    }
    const up = dirname(p);
    return up === p ? p : join(real(up, hops), basename(p));
  }
}

/**
 * Why `file` cannot be written, as far as its path says before anything is read: a component of it
 * is not a directory (ENOTDIR, `file.txt/out.json`), or a symbolic link on it leads round in a loop
 * (ELOOP). Undefined when neither; a path that does not exist yet is fine.
 */
export function outPathProblem(file: string): string | undefined {
  for (const look of [() => lstatSync(file, { throwIfNoEntry: false }), () => realpathSync(file)]) {
    try {
      look();
    } catch (e) {
      const code = (e as NodeJS.ErrnoException).code;
      if (code === 'ENOTDIR') return 'a component of its path is not a directory';
      if (code === 'ELOOP') return 'its symbolic links lead round in a loop';
      if (code !== 'ENOENT') throw e;
    }
  }
  return undefined;
}

/** Whether `file` is `dir` or under it, also when one of them is reached through a symbolic link. */
function inside(file: string, dir: string): boolean {
  const rel = relative(real(dir), real(file));
  return !isAbsolute(rel) && rel !== '..' && !rel.startsWith(`..${sep}`);
}

async function isWorktree(dir: string): Promise<boolean> {
  const repo = new GitRepo(dir);
  try {
    const top = (await repo.tryRun(['rev-parse', '--show-toplevel']))?.trim();
    // git prints the real path; `dir` may go through a symbolic link.
    return top !== undefined && realpathSync(top) === realpathSync(dir);
  } finally {
    repo.close();
  }
}

/** Run the command with `argv` (without node and the script). */
export async function parseCommand(argv: string[]): Promise<Run> {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        worktree: { type: 'string' },
        out: { type: 'string' },
        changed: { type: 'boolean' },
        measure: { type: 'boolean' },
        cache: { type: 'string' },
        edit: { type: 'string' },
        add: { type: 'string' },
      },
    });
  } catch (e) {
    return usage((e as Error).message);
  }
  const { values: o, positionals } = parsed;
  const dir = resolve(o.worktree ?? DEFAULT_WORKTREE);
  if (o.changed && o.measure) return usage('--changed and --measure cannot be combined');
  const outProblem = o.out === undefined ? undefined : outPathProblem(resolve(o.out));
  if (outProblem) return usage(`--out ${o.out} cannot be written: ${outProblem}`);
  if (o.out !== undefined && inside(resolve(o.out), dir)) return usage(`--out ${o.out} is inside the working tree; the command writes nothing there`);
  if (!o.measure && (o.cache !== undefined || o.edit !== undefined || o.add !== undefined)) return usage('--cache, --edit and --add go with --measure');
  if (!(await isWorktree(dir))) return { code: 1, stdout: '', stderr: `parse: not the top of a git working tree: ${dir}\n` };

  const emit = (value: unknown): Run => {
    const text = `${JSON.stringify(value)}\n`;
    if (o.out === undefined) return { code: 0, stdout: text, stderr: '' };
    writeFileSync(resolve(o.out), text);
    return { code: 0, stdout: '', stderr: '' };
  };

  if (o.changed) {
    if (positionals.length !== 2) return usage('--changed takes two commits');
    try {
      return emit(await changedFiles(dir, positionals[0], positionals[1]));
    } catch (e) {
      return { code: 1, stdout: '', stderr: `parse: ${(e as Error).message}\n` };
    }
  }

  if (o.measure) {
    if (positionals.length > 0) return usage('--measure reads the whole working tree');
    if (o.cache === undefined || (o.edit === undefined && o.add === undefined)) return usage('--measure needs --cache and --edit, --add or both');
    const cache = resolve(o.cache);
    if (existsSync(cache) && readdirSync(cache).length > 0) return usage(`--cache ${o.cache} is not empty`);
    return emit(await measure(dir, cache, o.edit, o.add));
  }

  return emit(await parseWorkspace(dir, positionals.length > 0 ? { paths: positionals } : {}));
}

export interface Measurement {
  head?: string;
  files: number;
  markdown: number;
  tsv: number;
  cold: { ms: number; parsed: number };
  warm: { ms: number; parsed: number; edited?: string; added?: string };
}

/** The --measure readings (the cache directory is set for this process). */
async function measure(dir: string, cache: string, edit: string | undefined, add: string | undefined): Promise<Measurement> {
  const saved = process.env.ATLAS_CACHE;
  process.env.ATLAS_CACHE = cache;
  try {
    let parsed = 0;
    const count = () => { parsed++; };
    let t = performance.now();
    const cold: ParsedWorkspace = await parseWorkspace(dir, { onParse: count });
    const coldMs = performance.now() - t;
    const coldParsed = parsed;

    const overrides = new Map<string, string | null>();
    if (edit !== undefined) {
      const original = await readFile(join(dir, edit), 'utf8');
      overrides.set(edit, `${original.endsWith('\n') ? original : `${original}\n`}- measure: one more line\n`);
    }
    if (add !== undefined) overrides.set(add, MEASURE_RECORD);
    parsed = 0;
    t = performance.now();
    await parseWorkspace(dir, { overrides, onParse: count });
    const warmMs = performance.now() - t;
    const kinds = (k: string) => cold.files.filter(f => f.kind === k).length;
    return {
      ...(cold.head ? { head: cold.head } : {}),
      files: cold.files.length,
      markdown: kinds('markdown'),
      tsv: kinds('tsv'),
      cold: { ms: Math.round(coldMs), parsed: coldParsed },
      warm: { ms: Math.round(warmMs), parsed, ...(edit !== undefined ? { edited: edit } : {}), ...(add !== undefined ? { added: add } : {}) },
    };
  } finally {
    if (saved === undefined) delete process.env.ATLAS_CACHE;
    else process.env.ATLAS_CACHE = saved;
  }
}

if (isEntryPoint(import.meta.url)) {
  const run = await parseCommand(process.argv.slice(2));
  process.stdout.write(run.stdout);
  process.stderr.write(run.stderr);
  process.exitCode = run.code;
}
