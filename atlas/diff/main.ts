// Entity difference command (`npm run -s diff -- --from <side> --to <side> [--work <dir>]`): the
// entities, edges and diagnostics that two extractions differ in (diff/compare.ts), each with its
// source (repository, path, line and the commit read). A side is
//
//   data=<dir>       a bundle already written (`npm run sync -- … --out <dir>`): the directory that
//                    holds core.json; only core.json is read
//   rev=<revision>   koine at a revision, extracted by this command as `npm run sync -- --ref
//                    casxi-build=<revision>` (the other repositories as sync reads them)
//   worktree=<dir>   koine's working tree at <dir>, extracted as `npm run sync -- --worktree <dir>`
//
// A side to extract needs `--work <dir>`, a new or empty directory: the extractor runs as a child
// process (`tsx extractor/main.ts`, cwd atlas/, this process's environment, so CASXI_REPOS and
// REPOSITORY_ROOT apply to both sides) and writes `<work>/from/data` or `<work>/to/data`, its output
// going to `<work>/from.log` or `<work>/to.log`; the bundles stay for `npm run query -- … --data`.
// `--from-atlas <dir>` or `--to-atlas <dir>` names the atlas/ directory of another checkout (with its
// node_modules) whose extractor extracts that side instead of this one's: the same koine read by the
// extractor of main and of a branch is the before and after of a change to the extractor.
// Both sides read the ledger at one export, not later than the base of the two commits (diff/ledger.ts;
// 0.3's DD-412), so that what the ledger recorded since is not taken for the branch's; the first line on
// standard error says which.
// The extractor's exit code 1 (error diagnostics) still gives a bundle and is compared; no bundle
// (casxi-build not read, a usage error) ends the command. One line per extraction on standard error.
//
// Output: text (the two sides and the other repositories' heads when they differ, a count table,
// then the added, removed and changed items of each list with their sources and changed fields), or
// with `--json` one BundleDiff object (diff/compare.ts) with the items as the bundles write them.
// Items that only moved (other lines) are counted; the text lists moved diagnostics, every moved
// item when both bundles read the same input (the same heads: two extractors on one koine), and
// with `--moved` every moved item.
//
// Exit code 0 when the bundles differ in nothing, or, read from other input, only in positions; 1
// when they differ (on the same input, a moved item is a difference); 2 on a usage error (an
// unknown option or side, `--from` or `--to` missing or given twice, `--work` missing for a side to
// extract or not a new or empty directory, `--from-atlas` or `--to-atlas` for a data= side) or when
// a side gives no bundle, 3 on any other failure (query/main.ts `otherFailure`).

import { spawn } from 'node:child_process';
import { createWriteStream, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { isEntryPoint } from '../extractor/lib/entry.ts';
import { isCore, NoBundleError, otherFailure, readBundleFile, type QueryRun } from '../query/main.ts';
import { differs, diffBundles, formatDiff } from './compare.ts';
import { ledgerPin } from './ledger.ts';

const ATLAS = fileURLToPath(new URL('..', import.meta.url));

const USAGE = [
  'usage: npm run -s diff -- --from <side> --to <side> [--work <new or empty directory>] [--from-atlas <dir>] [--to-atlas <dir>] [--json] [--moved]',
  '  <side>: data=<bundle directory> | rev=<koine revision> | worktree=<koine working tree>',
].join('\n');

/** One side of the comparison, as given. */
export type Side =
  | { kind: 'data'; dir: string; label: string }
  | { kind: 'rev'; rev: string; label: string }
  | { kind: 'worktree'; dir: string; label: string };

export interface DiffOptions {
  from: Side;
  to: Side;
  /** `--from-atlas`, `--to-atlas`: the atlas/ directory whose extractor extracts that side, resolved; absent for this one's. */
  fromAtlas?: string;
  toAtlas?: string;
  /** `--work <dir>`, resolved from the cwd. */
  work?: string;
  json: boolean;
  moved: boolean;
}

/** A command line `parseDiffArgs` rejects; the message says why. */
export class UsageError extends Error {}

/** One `--from` or `--to` value. */
export function parseSide(name: string, spec: string): Side {
  const eq = spec.indexOf('=');
  const kind = eq < 0 ? '' : spec.slice(0, eq), value = eq < 0 ? '' : spec.slice(eq + 1);
  if (value === '') throw new UsageError(`--${name} ${spec}: expected data=<dir>, rev=<revision> or worktree=<dir>`);
  switch (kind) {
    case 'data':
      return { kind, dir: resolve(value), label: spec };
    case 'rev':
      return { kind, rev: value, label: spec };
    case 'worktree':
      return { kind, dir: resolve(value), label: spec };
    default:
      throw new UsageError(`--${name} ${spec}: unknown side ${kind || spec} (data=, rev= or worktree=)`);
  }
}

/** Parse the command line of `npm run diff`; throws UsageError. */
export function parseDiffArgs(argv: readonly string[]): DiffOptions {
  let values: { from?: string[]; to?: string[]; work?: string[]; 'from-atlas'?: string[]; 'to-atlas'?: string[]; json?: boolean; moved?: boolean };
  try {
    ({ values } = parseArgs({
      args: [...argv],
      options: {
        from: { type: 'string', multiple: true }, to: { type: 'string', multiple: true }, work: { type: 'string', multiple: true },
        'from-atlas': { type: 'string', multiple: true }, 'to-atlas': { type: 'string', multiple: true },
        json: { type: 'boolean' }, moved: { type: 'boolean' },
      },
      strict: true,
      allowPositionals: false,
    }));
  } catch (e) {
    throw new UsageError((e as Error).message);
  }
  const one = (name: 'from' | 'to' | 'work' | 'from-atlas' | 'to-atlas', required: boolean): string | undefined => {
    const given = values[name] ?? [];
    if (given.length === 0) {
      if (required) throw new UsageError(`--${name} is missing`);
      return undefined;
    }
    if (given.length > 1) throw new UsageError(`--${name} is given more than once`);
    if (given[0] === '') throw new UsageError(`--${name} is empty`);
    return given[0];
  };
  const from = parseSide('from', one('from', true)!), to = parseSide('to', one('to', true)!);
  const work = one('work', false), fromAtlas = one('from-atlas', false), toAtlas = one('to-atlas', false);
  if (work === undefined && (from.kind !== 'data' || to.kind !== 'data')) throw new UsageError('--work is missing: a side rev= or worktree= is extracted into it');
  if (fromAtlas !== undefined && from.kind === 'data') throw new UsageError('--from-atlas: the side data= is not extracted');
  if (toAtlas !== undefined && to.kind === 'data') throw new UsageError('--to-atlas: the side data= is not extracted');
  return {
    from, to, ...(work !== undefined ? { work: resolve(work) } : {}),
    ...(fromAtlas !== undefined ? { fromAtlas: resolve(fromAtlas) } : {}), ...(toAtlas !== undefined ? { toAtlas: resolve(toAtlas) } : {}),
    json: values.json ?? false, moved: values.moved ?? false,
  };
}

/** The extractor's arguments (after `npm run sync --`) for a side to extract into `out` (a directory named data). */
export function syncArgs(side: Side, out: string): string[] {
  switch (side.kind) {
    case 'rev':
      return ['--ref', `casxi-build=${side.rev}`, '--out', out];
    case 'worktree':
      return ['--worktree', side.dir, '--out', out];
    case 'data':
      throw new Error('a data side is not extracted');
  }
}

/**
 * The extractor of the atlas/ directory `atlas` as a child process, `tsx extractor/main.ts <argv>`
 * there (as `npm run sync -- <argv>`) with `env`, standard output and error to the file `log`;
 * resolves to its exit code.
 */
export function extractInChild(argv: readonly string[], env: NodeJS.ProcessEnv, log: string, atlas: string): Promise<number> {
  return new Promise((done, fail) => {
    const out = createWriteStream(log);
    out.on('open', () => {
      const child = spawn(join(atlas, 'node_modules', '.bin', 'tsx'), ['extractor/main.ts', ...argv], { cwd: atlas, env, stdio: ['ignore', out, out] });
      child.on('error', e => out.end(() => fail(e)));
      child.on('close', (code, signal) => out.end(() => done(code ?? (signal ? 128 : 1))));
    });
    out.on('error', fail);
  });
}

/** `npm run diff` with `argv` (the arguments after the script) and `env`; any other failure is exit code 3. */
export async function diff(argv: readonly string[], env: NodeJS.ProcessEnv = process.env): Promise<QueryRun> {
  try {
    return await runDiff(argv, env);
  } catch (e) {
    return otherFailure(e);
  }
}

async function runDiff(argv: readonly string[], env: NodeJS.ProcessEnv): Promise<QueryRun> {
  let opts: DiffOptions;
  try {
    opts = parseDiffArgs(argv);
    if (opts.work !== undefined && (opts.from.kind !== 'data' || opts.to.kind !== 'data') && existsSync(opts.work)) {
      if (!statSync(opts.work).isDirectory() || readdirSync(opts.work).length > 0) throw new UsageError(`--work ${opts.work}: not a new or empty directory`);
    }
  } catch (e) {
    if (!(e instanceof UsageError)) throw e;
    return { code: 2, stdout: '', stderr: `${e.message}\n${USAGE}\n` };
  }
  const stderr: string[] = [];
  const pin = await ledgerPin(opts.from, opts.to, env);
  if (pin) stderr.push(pin.line);
  const sideEnv = pin?.sha ? { ...env, ATLAS_LEDGER_REF: pin.sha } : env;
  const bundleDir = async (name: 'from' | 'to', side: Side, atlas: string | undefined): Promise<string | QueryRun> => {
    if (side.kind === 'data') return side.dir;
    const out = join(opts.work!, name, 'data'), log = join(opts.work!, `${name}.log`);
    mkdirSync(out, { recursive: true });
    const code = await extractInChild(syncArgs(side, out), sideEnv, log, atlas ?? ATLAS);
    stderr.push(`${name}: ${side.label} extracted${atlas ? ` by the extractor of ${atlas}` : ''} into ${out} (exit ${code}; log ${log})`);
    if ((code !== 0 && code !== 1) || !existsSync(join(out, 'core.json'))) {
      return { code: 2, stdout: '', stderr: `${stderr.join('\n')}\n${name}: ${side.label} gave no bundle; see ${log}\n` };
    }
    return out;
  };
  const from = await bundleDir('from', opts.from, opts.fromAtlas);
  if (typeof from !== 'string') return from;
  const to = await bundleDir('to', opts.to, opts.toAtlas);
  if (typeof to !== 'string') return to;
  const shape = 'an object with the lists repos, entities, edges and diagnostics';
  try {
    const [a, b] = await Promise.all([readBundleFile(from, 'core.json', isCore, shape), readBundleFile(to, 'core.json', isCore, shape)]);
    const label = (side: Side, atlas: string | undefined) => (atlas ? `${side.label} (extractor of ${atlas})` : side.label);
    const d = diffBundles({ label: label(opts.from, opts.fromAtlas), core: a }, { label: label(opts.to, opts.toAtlas), core: b });
    const stdout = opts.json ? `${JSON.stringify(d, null, 2)}\n` : formatDiff(d, { moved: opts.moved });
    return { code: differs(d) ? 1 : 0, stdout, stderr: stderr.length > 0 ? `${stderr.join('\n')}\n` : '' };
  } catch (e) {
    if (!(e instanceof NoBundleError)) throw e;
    return { code: 2, stdout: '', stderr: `${[...stderr, e.message].join('\n')}\n` };
  }
}

// Run only as the entry point (tests import diff and its helpers).
if (isEntryPoint(import.meta.url)) {
  const run = await diff(process.argv.slice(2));
  process.stdout.write(run.stdout);
  process.stderr.write(run.stderr);
  process.exitCode = run.code;
}
