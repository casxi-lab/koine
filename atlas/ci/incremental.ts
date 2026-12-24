// The comparison of two readings of koine over main's last merges (`npm run -s incremental -- --rev <commit>
// --from-atlas <dir> --work <dir> [--steps <n>] [--shard <i>/<n>]`; koine/0.4/A00/T02), run by the workflow
// .github/workflows/incremental.yml and by hand:
//
// 1. The steps are the last `--steps` merges (default 30) on the first-parent chain of `--rev`, oldest first, of
//    the koine repository `npm run sync` reads (CASXI_REPOS or REPOSITORY_ROOT; the others at the heads it reads
//    them at). `--shard <i>/<n>` takes every n-th step, from the i-th on.
// 2. At each step koine is read twice (Reader), from: by the extractor of the atlas/ directory `--from-atlas`
//    (another checkout with its node_modules, as `npm run diff -- --from-atlas`), to: by this one's, each a new
//    process (diff/main.ts extractInChild). Both read the ledger at one export (diff/ledger.ts).
// 3. The two bundles are compared (`compareBundles`): the entities, edges and diagnostics as `npm run diff` compares
//    them, and every file byte for byte, only the time the bundle was made at (`generatedAt`) left out.
// 4. One row (COLUMNS, tab-separated) per step on standard output: the seconds each reading took and the numbers of
//    items and files that differ; after a step that differs, the first of the differences. The two bundles of such a
//    step stay in `<work>/<step>-<commit>/{from,to}/data`, those of the others are removed; the logs stay beside them.
//
// Exit code 0 when no step differs, 1 when one does, 2 on a usage error or when a reading gives no bundle, 3 on any
// other failure (query/main.ts `otherFailure`).

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { diffBundles, formatDiff, type BundleDiff, type DiffSection } from '../diff/compare.ts';
import { ledgerPin } from '../diff/ledger.ts';
import { extractInChild, syncArgs, type Side } from '../diff/main.ts';
import { BUILD } from '../extractor/lib/context.ts';
import { isEntryPoint } from '../extractor/lib/entry.ts';
import { GitRepo } from '../extractor/lib/git.ts';
import { repoDir } from '../extractor/lib/repos.ts';
import { isCore, NoBundleError, otherFailure, readBundleFile } from '../query/main.ts';

const ATLAS = fileURLToPath(new URL('..', import.meta.url));

const USAGE = 'usage: npm run -s incremental -- --rev <commit> --from-atlas <atlas directory of another checkout> --work <new or empty directory> [--steps <n>] [--shard <i>/<n>]';

/** The columns of a step's row. */
export const COLUMNS = ['step', 'commit', 'ledger', 'from_s', 'to_s', 'entities', 'edges', 'diagnostics', 'files'] as const;
/** How many lines of a step's differences, and how many of its differing files, are printed. */
const SHOWN_LINES = 60, SHOWN_FILES = 5;

/** The options of `npm run incremental`. */
export interface IncrementalOptions {
  /** `--rev <commit>`: the koine commit whose last merges are read, any name git resolves. */
  rev: string;
  /** `--from-atlas <dir>`, resolved from the cwd. */
  fromAtlas: string;
  /** `--work <dir>`, resolved from the cwd. */
  work: string;
  steps: number;
  shard: { index: number; count: number };
}

/** A command line `parseIncrementalArgs` rejects; the message says why. */
export class UsageError extends Error {}

/** Parse the command line of `npm run incremental`; throws UsageError. */
export function parseIncrementalArgs(argv: readonly string[]): IncrementalOptions {
  let values: { rev?: string; 'from-atlas'?: string; work?: string; steps?: string; shard?: string };
  try {
    ({ values } = parseArgs({
      args: [...argv],
      options: { rev: { type: 'string' }, 'from-atlas': { type: 'string' }, work: { type: 'string' }, steps: { type: 'string' }, shard: { type: 'string' } },
      strict: true,
      allowPositionals: false,
    }));
  } catch (e) {
    throw new UsageError((e as Error).message);
  }
  const given = (name: 'rev' | 'from-atlas' | 'work'): string => {
    const v = values[name];
    if (!v) throw new UsageError(`--${name} is missing`);
    return v;
  };
  const rev = given('rev'), fromAtlas = resolve(given('from-atlas')), work = resolve(given('work'));
  const steps = values.steps ?? '30', shard = /^([1-9]\d{0,3})\/([1-9]\d{0,3})$/.exec(values.shard ?? '1/1');
  if (!/^[1-9]\d{0,3}$/.test(steps)) throw new UsageError(`--steps ${steps}: expected a number from 1 on`);
  if (!shard || Number(shard[1]) > Number(shard[2])) throw new UsageError(`--shard ${values.shard}: expected <i>/<n>, i from 1 to n`);
  return { rev, fromAtlas, work, steps: Number(steps), shard: { index: Number(shard[1]), count: Number(shard[2]) } };
}

/** The last `n` merges on the first-parent chain of `head`, oldest first. */
export async function lastMerges(repo: GitRepo, head: string, n: number): Promise<string[]> {
  return (await repo.run(['rev-list', '--first-parent', '--min-parents=2', `--max-count=${n}`, '--reverse', '--end-of-options', head])).split('\n').filter(l => l !== '');
}

/**
 * A reading of koine at `commit`: writes the bundle into `out` (a directory named data) and what it prints to the
 * file `log`; resolves to the extractor's exit code (1: error diagnostics, with a bundle).
 */
export type Reader = (commit: string, out: string, log: string, env: NodeJS.ProcessEnv) => Promise<number>;

const sideAt = (commit: string): Side => ({ kind: 'rev', rev: commit, label: `rev=${commit}` });

/** The extractor of the atlas/ directory `atlas`, in a new process. */
const extractorOf = (atlas: string): Reader => (commit, out, log, env) => extractInChild(syncArgs(sideAt(commit), out), env, log, atlas);

/**
 * A file of the bundle in `dir` without the time the bundle was made at: the `generatedAt` of core.json (its own is
 * the first there) and of manifest.json, and the SHA-256 of core.json the manifest gives.
 */
async function timelessText(dir: string, file: string): Promise<string> {
  const text = await readFile(join(dir, file), 'utf8');
  if (file !== 'core.json' && file !== 'manifest.json') return text;
  return text.replace(/("generatedAt": ?)"[^"]*"/, '$1""').replace(/("file": "core\.json",\s*"bytes": \d+,\s*"sha256": )"[0-9a-f]{64}"/, '$1""');
}

/** The SHA-256 of every file of the bundle in `dir` (`timelessText`), by its path there. */
export async function bundleHashes(dir: string): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  for (const e of await readdir(dir, { recursive: true, withFileTypes: true })) {
    if (!e.isFile()) continue;
    const file = relative(dir, join(e.parentPath, e.name));
    out.set(file, createHash('sha256').update(await timelessText(dir, file)).digest('hex'));
  }
  return out;
}

/** What the bundles of two readings of one input differ in: the items of core.json, and the files (`bundleHashes`). */
export async function compareBundles(from: string, to: string): Promise<{ diff: BundleDiff; files: string[] }> {
  const core = (dir: string) => readBundleFile(dir, 'core.json', isCore, 'an object with the lists repos, entities, edges and diagnostics');
  const [a, b, x, y] = [await core(from), await core(to), await bundleHashes(from), await bundleHashes(to)];
  return {
    diff: diffBundles({ label: 'from', core: a }, { label: 'to', core: b }),
    files: [...new Set([...x.keys(), ...y.keys()])].filter(f => x.get(f) !== y.get(f)).sort(),
  };
}

/** The items of a list that differ. A moved one counts: both sides read one input. */
const differing = (s: DiffSection) => s.added.length + s.removed.length + s.changed.length + s.moved.length;

/** Where the file `file` of two bundles first differs, with what stands there on each side. */
async function firstDifference(from: string, to: string, file: string): Promise<string[]> {
  const [a, b] = await Promise.all([from, to].map(dir => timelessText(dir, file).catch(() => undefined)));
  if (a === undefined || b === undefined) return [`${file}: only in ${a === undefined ? 'to' : 'from'}`];
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const at = (s: string) => JSON.stringify(s.slice(Math.max(0, i - 80), i + 80));
  return [`${file}: differs from character ${i} on`, `  from ${at(a)}`, `  to   ${at(b)}`];
}

/** `npm run incremental` with `argv` (the arguments after the script) and `env`; `readers` replace the two extractors (tests). */
export async function incremental(argv: readonly string[], env: NodeJS.ProcessEnv = process.env, readers?: { from: Reader; to: Reader }): Promise<number> {
  try {
    return await walk(parseIncrementalArgs(argv), env, readers);
  } catch (e) {
    if (e instanceof UsageError || e instanceof NoBundleError) {
      console.error(e instanceof UsageError ? `${e.message}\n${USAGE}` : e.message);
      return 2;
    }
    const failure = otherFailure(e);
    console.error(failure.stderr.trimEnd());
    return failure.code;
  }
}

async function walk(opts: IncrementalOptions, env: NodeJS.ProcessEnv, readers = { from: extractorOf(opts.fromAtlas), to: extractorOf(ATLAS) }): Promise<number> {
  if (existsSync(opts.work) && (!statSync(opts.work).isDirectory() || readdirSync(opts.work).length > 0)) throw new UsageError(`--work ${opts.work}: not a new or empty directory`);
  const koine = new GitRepo(repoDir(BUILD, env), BUILD);
  const head = await koine.resolveRef(opts.rev);
  if (!head) throw new UsageError(`--rev ${opts.rev}: does not resolve to a commit in ${koine.dir}`);
  const merges = await lastMerges(koine, head, opts.steps);
  if (merges.length < opts.steps) throw new UsageError(`--steps ${opts.steps}: ${head.slice(0, 7)} has ${merges.length} merges on its first-parent chain`);

  let same = true;
  console.log(COLUMNS.join('\t'));
  for (const [i, commit] of merges.entries()) {
    if (i % opts.shard.count !== opts.shard.index - 1) continue;
    const dir = join(opts.work, `${i + 1}-${commit.slice(0, 7)}`);
    const pin = await ledgerPin(sideAt(commit), sideAt(commit), env);
    const stepEnv = pin?.sha ? { ...env, ATLAS_LEDGER_REF: pin.sha } : env;
    const read = async (name: 'from' | 'to') => {
      const data = join(dir, name, 'data'), log = join(dir, `${name}.log`);
      mkdirSync(data, { recursive: true });
      const started = performance.now();
      const code = await readers[name](commit, data, log, stepEnv);
      const seconds = ((performance.now() - started) / 1000).toFixed(1);
      // The manifest is the last file a bundle gets.
      if ((code !== 0 && code !== 1) || !existsSync(join(data, 'manifest.json'))) throw new NoBundleError(`step ${i + 1}, ${name}: ${commit} gave no bundle (exit ${code}); see ${log}`);
      return { data, seconds };
    };
    const from = await read('from'), to = await read('to');
    const { diff, files } = await compareBundles(from.data, to.data);
    const counts = [differing(diff.entities), differing(diff.edges), differing(diff.diagnostics), files.length];
    console.log([i + 1, commit, pin?.sha?.slice(0, 8) ?? '-', from.seconds, to.seconds, ...counts].join('\t'));
    if (counts.every(n => n === 0)) {
      for (const name of ['from', 'to']) rmSync(join(dir, name), { recursive: true });
      continue;
    }
    same = false;
    for (const line of formatDiff(diff).split('\n').slice(0, SHOWN_LINES)) console.log(`  ${line}`);
    for (const file of files.slice(0, SHOWN_FILES)) for (const line of await firstDifference(from.data, to.data, file)) console.log(`  ${line}`);
  }
  return same ? 0 : 1;
}

// Run only as the entry point (tests import incremental and its helpers).
if (isEntryPoint(import.meta.url)) {
  process.exitCode = await incremental(process.argv.slice(2));
}
