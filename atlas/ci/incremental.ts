// The comparison of two readings of koine over main's last merges (`npm run -s incremental -- --rev <commit>
// [--from-atlas <dir>] [--session [--cases]] --work <dir> [--steps <n>] [--shard <i>/<n>]`; koine/0.4/A00/T02), run by the
// workflow .github/workflows/incremental.yml and by hand:
//
// 1. The steps are the last `--steps` merges (default 30) on the first-parent chain of `--rev`, oldest first, of
//    the koine repository `npm run sync` reads (CASXI_REPOS or REPOSITORY_ROOT; the others at the heads it reads
//    them at). `--shard <i>/<n>` takes every n-th step, from the i-th on.
// 2. At each step koine is read twice (Reader), from: by the extractor of the atlas/ directory `--from-atlas`
//    (another checkout with its node_modules, as `npm run diff -- --from-atlas`), to: by this one's, each a new
//    process (diff/main.ts extractInChild). Both read the ledger at one export (diff/ledger.ts).
//    With `--session`, to is one session of this checkout (extractor/session.ts) in the process of the command, which
//    reads every step up to the last of the shard, one after the other: what changed since the step before, and
//    everything at the first. from is a new process still, by default of this checkout, at the steps of the shard.
//    With `--cases` there is one more step for each change of cases.ts, after the merges and divided among the shards
//    with them: each is made on the last merge and read by a session of its own that goes on from there (`fork`). The
//    last step, `rebuild`, reads a repository removed and cloned again at the same path (rebuild.ts).
// 3. The two bundles are compared (`compareBundles`): the entities, edges and diagnostics as `npm run diff` compares
//    them, and every file byte for byte, only the time the bundle was made at (`generatedAt`) left out.
//    With `--session` the step's bundle is also made of the one the session wrote before it, by the patches an open page takes
//    (patches.ts): a merge's of that of the merge before, a case's of that of the last merge.
// 4. One row (COLUMNS, tab-separated) per step on standard output: how the session read it (`full:<cause>` or
//    `incremental`; `-` without one), the seconds each reading took, writing included, the numbers of items and files that differ,
//    and how many names the session asked git for, of an incremental reading with the most it may (`mostNames`), past which the
//    step fails as one that differs does, and of how many of the files that changed since the bundle before there was a patch
//    (`-` without such a bundle), a wrong one of which fails the step too; after a step that differs, the first of the
//    differences. The two bundles of such a step stay in `<work>/<step>-<commit>/{from,to}/data`, those of the others are
//    removed; the logs stay beside them. The session's is its report (`reportLines`), whose first lines are on standard error
//    too, for each step it reads, with what it holds after it (`restLines`): between two steps it gives its memory back, which
//    the seconds do not count.
//
// Exit code 0 when no step differs, asks for too many names or has a wrong patch, 1 when one does, 2 on a usage error or when
// a reading gives no bundle, 3 on any other failure (query/main.ts `otherFailure`).

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { diffBundles, formatDiff, type BundleDiff, type DiffSection } from '../diff/compare.ts';
import { ledgerPin } from '../diff/ledger.ts';
import { extractInChild, syncArgs, type Side } from '../diff/main.ts';
import { BOARD_FILE } from '../extractor/board-file.ts';
import { BUILD } from '../extractor/lib/context.ts';
import { isEntryPoint } from '../extractor/lib/entry.ts';
import { GitRepo } from '../extractor/lib/git.ts';
import { LEDGER_REFS } from '../extractor/lib/ledger-view.ts';
import { repoDir } from '../extractor/lib/repos.ts';
import { reportLines, restLines, Session, type RunOptions, type RunReport } from '../extractor/session.ts';
import { laTime } from '../extractor/timeline.ts';
import { isCore, NoBundleError, otherFailure, readBundleFile } from '../query/main.ts';
import { makeCases } from './cases.ts';
import { applyPatches } from './patches.ts';
import { Rebuild } from './rebuild.ts';

const ATLAS = fileURLToPath(new URL('..', import.meta.url));

const USAGE = 'usage: npm run -s incremental -- --rev <commit> [--from-atlas <atlas directory of another checkout>] [--session [--cases]] --work <new or empty directory> [--steps <n>] [--shard <i>/<n>]';

/** The columns of a step's row. */
export const COLUMNS = ['step', 'commit', 'ledger', 'mode', 'from_s', 'to_s', 'entities', 'edges', 'diagnostics', 'files', 'names', 'patches'] as const;
/** How many lines of a step's differences, and how many of its differing files, are printed. */
const SHOWN_LINES = 60, SHOWN_FILES = 5;

/** Of the names an incremental reading may ask git for (`mostNames`): for each repository, each new front matter and each command. */
const PER_REPOSITORY = 20, PER_FRONT_MATTER = 30, PER_COMMAND = 2;

/**
 * The most names an incremental reading may ask git for (`RunReport.git.names`). A session that asks again for what it has
 * asked before, some 8,440 names on 2026-12-25 (5,150 of them paths of old commits, 1,750 at the head and 1,550 commits), still
 * gives the right bundle, so only this count shows it. No fixed number would do, as a merge brings one record or sixty:
 * - PER_REPOSITORY for each repository read: the names that nothing in memory answers and every reading asks for, a commit its
 *   head does not reach (three in all now) or a path written in a way of git's own (none now); and once, when a head moves,
 *   the paths records name at the commit that was the head until then, whose list answered them (48 at most at one commit now).
 * - PER_FRONT_MATTER for each front matter not read before (the reader `front-matter`): the artifacts it lists, each asked for
 *   at its commit. That is 3 for the average of koine's 1,708 records with one and at most 23 for 99 of 100. The one with 48, and
 *   the 50 artifacts without a commit of one task, asked for again at each new merge of the task, fit into what the rest leaves.
 * - PER_COMMAND for each command: for a path the new head no longer has, `git log -1` names the last commit that changed it and
 *   that one's parent, and the path is asked for at both. The report counts no such paths, but each is one command.
 * How many heads moved is no term of its own: were it all six, the commits most paths are named at would take 165 names, fewer
 * than a step without a record may ask for. Six repositories, one new record and the 36 commands of a usual step may ask for 222
 * names; asking for the commits alone again, or for the paths at the head, fails unless the step brings some 45 records, and
 * for everything unless it brings 270.
 */
export function mostNames({ git, leaves }: Pick<RunReport, 'git' | 'leaves'>): number {
  return PER_REPOSITORY * git.repositories + PER_FRONT_MATTER * (leaves['front-matter']?.read ?? 0) + PER_COMMAND * git.commands;
}

/** The options of `npm run incremental`. */
export interface IncrementalOptions {
  /** `--rev <commit>`: the koine commit whose last merges are read, any name git resolves. */
  rev: string;
  /** `--from-atlas <dir>`, resolved from the cwd; this checkout's with `--session` alone. */
  fromAtlas: string;
  /** `--session`: `to` is a session, not a new process per step. */
  session: boolean;
  /** `--cases`: after the merges, the changes of cases.ts, each made on the last of them, and the step of rebuild.ts. */
  cases: boolean;
  /** `--work <dir>`, resolved from the cwd. */
  work: string;
  steps: number;
  shard: { index: number; count: number };
}

/** A command line `parseIncrementalArgs` rejects; the message says why. */
export class UsageError extends Error {}

/** Parse the command line of `npm run incremental`; throws UsageError. */
export function parseIncrementalArgs(argv: readonly string[]): IncrementalOptions {
  let values: { rev?: string; 'from-atlas'?: string; session?: boolean; cases?: boolean; work?: string; steps?: string; shard?: string };
  try {
    ({ values } = parseArgs({
      args: [...argv],
      options: { rev: { type: 'string' }, 'from-atlas': { type: 'string' }, session: { type: 'boolean' }, cases: { type: 'boolean' }, work: { type: 'string' }, steps: { type: 'string' }, shard: { type: 'string' } },
      strict: true,
      allowPositionals: false,
    }));
  } catch (e) {
    throw new UsageError((e as Error).message);
  }
  const given = (name: 'rev' | 'work'): string => {
    const v = values[name];
    if (!v) throw new UsageError(`--${name} is missing`);
    return v;
  };
  const rev = given('rev'), session = values.session ?? false, cases = values.cases ?? false;
  if (!session && !values['from-atlas']) throw new UsageError('--from-atlas is missing: only with --session is it this checkout');
  if (cases && !session) throw new UsageError('--cases needs --session: each is read from where the session stands');
  const fromAtlas = values['from-atlas'] ? resolve(values['from-atlas']) : ATLAS, work = resolve(given('work'));
  const steps = values.steps ?? '30', shard = /^([1-9]\d{0,3})\/([1-9]\d{0,3})$/.exec(values.shard ?? '1/1');
  if (!/^[1-9]\d{0,3}$/.test(steps)) throw new UsageError(`--steps ${steps}: expected a number from 1 on`);
  if (!shard || Number(shard[1]) > Number(shard[2])) throw new UsageError(`--shard ${values.shard}: expected <i>/<n>, i from 1 to n`);
  return { rev, fromAtlas, session, cases, work, steps: Number(steps), shard: { index: Number(shard[1]), count: Number(shard[2]) } };
}

/** The last `n` merges on the first-parent chain of `head`, oldest first. */
export async function lastMerges(repo: GitRepo, head: string, n: number): Promise<string[]> {
  return (await repo.run(['rev-list', '--first-parent', '--min-parents=2', `--max-count=${n}`, '--reverse', '--end-of-options', head])).split('\n').filter(l => l !== '');
}

/**
 * A reading of koine at `commit`, and of the repositories of `revs` at theirs: writes the bundle into `out` (a directory
 * named data) and what it prints to the file `log`; resolves to the extractor's exit code (1: error diagnostics, with a
 * bundle) and, of a session, how it read, the milliseconds that took, writing included, and the names it asked git for, with
 * the most it may when there is one (`mostNames`).
 */
export type Reader = (commit: string, out: string, log: string, env: NodeJS.ProcessEnv, revs?: Readonly<Record<string, string>>) => Promise<{ code: number; mode?: string; ms?: number; names?: { asked: number; most?: number } }>;

const sideAt = (commit: string): Side => ({ kind: 'rev', rev: commit, label: `rev=${commit}` });

/** The extractor of the atlas/ directory `atlas`, in a new process. */
const extractorOf = (atlas: string): Reader => async (commit, out, log, env, revs = {}) => {
  const others = Object.entries(revs).flatMap(([key, rev]) => ['--ref', `${key}=${rev}`]);
  return { code: await extractInChild([...syncArgs(sideAt(commit), out), ...others], env, log, atlas) };
};

/** The session `session`, which goes on from the commit it read last; a run that fails gives no bundle. */
export const readerOf = (session: Session): Reader => async (commit, out, log, env, revs = {}) => {
  const generatedAt = laTime(Math.floor(Date.now() / 1000));
  try {
    const { report, code, write } = await bundleOf(session, { revs: { ...revs, [BUILD]: commit }, env, generatedAt }, out);
    const lines = reportLines(report);
    writeFileSync(log, [...lines, `  write ${write.toFixed(0)} ms`, ...restLines(await session.rest()), ''].join('\n'));
    console.error(`${commit.slice(0, 7)}: ${lines.slice(0, 3).map(l => l.trim()).join('; ')}`);
    const names = { asked: report.git.names, ...(report.mode === 'incremental' ? { most: mostNames(report) } : {}) };
    return { code, mode: report.cause !== undefined ? `${report.mode}:${report.cause}` : report.mode, ms: report.ms + write, names };
  } catch (e) {
    writeFileSync(log, `${(e as Error).stack ?? String(e)}\n`);
    return { code: 2 };
  }
};

/** One run of the session and its bundle in `out`, which nothing holds when it is done: the memory is given back after it. */
async function bundleOf(session: Session, opts: RunOptions, out: string): Promise<{ report: RunReport; code: number; write: number }> {
  const result = await session.run(opts);
  const started = performance.now();
  await session.write(out, result, opts.generatedAt);
  return { report: result.report, code: result.out.core.diagnostics.some(d => d.level === 'error') ? 1 : 0, write: performance.now() - started };
}

/**
 * A file of the bundle in `dir` without the time the bundle was made at: the `generatedAt` of core.json and of
 * docs/board.json (their own is the first there) and of manifest.json, and the SHA-256 of these two the manifest gives.
 */
async function timelessText(dir: string, file: string): Promise<string> {
  const text = await readFile(join(dir, file), 'utf8');
  if (!['core.json', BOARD_FILE, 'manifest.json'].includes(file)) return text;
  return text.replace(/("generatedAt": ?)"[^"]*"/, '$1""').replace(/("file": "(?:core|docs\/board)\.json",\s*"bytes": \d+,\s*"sha256": )"[0-9a-f]{64}"/g, '$1""');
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

/** The two sides of the comparison; `fork`: one that goes on from what `to` has read. */
export interface Readers {
  from: Reader;
  to: Reader;
  fork?(): { to: Reader; close(): void };
}

/** Its forks read, and are done with, one after the other. */
const forkOf = (session: Session) => () => {
  const fork = session.fork();
  return { to: readerOf(fork), close: () => fork.close() };
};

/** `npm run incremental` with `argv` (the arguments after the script) and `env`; `readers` replace the two extractors (tests). */
export async function incremental(argv: readonly string[], env: NodeJS.ProcessEnv = process.env, readers?: Readers): Promise<number> {
  const session = new Session();
  try {
    const opts = parseIncrementalArgs(argv);
    return await walk(opts, env, readers ?? { from: extractorOf(opts.fromAtlas), to: opts.session ? readerOf(session) : extractorOf(ATLAS), fork: forkOf(session) });
  } catch (e) {
    if (e instanceof UsageError || e instanceof NoBundleError) {
      console.error(e instanceof UsageError ? `${e.message}\n${USAGE}` : e.message);
      return 2;
    }
    const failure = otherFailure(e);
    console.error(failure.stderr.trimEnd());
    return failure.code;
  } finally {
    session.close();
  }
}

/** What both sides read at a step. */
interface Step {
  /** Its number, or the name of its case. */
  name: string;
  commit: string;
  /** The commits of other repositories; a row gives the first of them for the step's. */
  revs?: Record<string, string>;
  /** The export both sides read the ledger at. */
  ledger?: string;
  /** The directory of repositories both sides read, when it is not that of the environment. */
  repos?: string;
  before?: Before;
}

/** What the session reads first, for a step that takes it from there: the step at another export, or as the first `next` makes `repos`; the second makes them for the step. */
interface Before { ledger?: string; next?(): Promise<void>; done?(): void }

async function walk(opts: IncrementalOptions, env: NodeJS.ProcessEnv, readers: Readers): Promise<number> {
  if (existsSync(opts.work) && (!statSync(opts.work).isDirectory() || readdirSync(opts.work).length > 0)) throw new UsageError(`--work ${opts.work}: not a new or empty directory`);
  const koine = new GitRepo(repoDir(BUILD, env), BUILD);
  const others = new Map<string, GitRepo>();
  // What the session wrote last stays until its next bundle is there, whose files are links to those that say the same.
  let written: string | undefined;
  const drop = (dir: string | undefined) => dir !== undefined && rmSync(dir, { recursive: true, force: true });
  try {
    const head = await koine.resolveRef(opts.rev);
    if (!head) throw new UsageError(`--rev ${opts.rev}: does not resolve to a commit in ${koine.dir}`);
    const merges = await lastMerges(koine, head, opts.steps);
    if (merges.length < opts.steps) throw new UsageError(`--steps ${opts.steps}: ${head.slice(0, 7)} has ${merges.length} merges on its first-parent chain`);
    const pinAt = async (commit: string) => (await ledgerPin(sideAt(commit), sideAt(commit), env))?.sha;
    const steps: Step[] = await Promise.all(merges.map(async (commit, i) => ({ name: `${i + 1}`, commit, ledger: await pinAt(commit) })));
    const cases = opts.cases ? await caseSteps(koine, steps[steps.length - 1], others, opts.work, env) : [];

    let same = true;
    const own = [...steps, ...cases].map((_, i) => i % opts.shard.count === opts.shard.index - 1);
    const read = async (side: 'from' | 'to', reader: Reader, step: Step, dir: string) => {
      const data = join(dir, side, 'data'), log = join(dir, `${side}.log`);
      mkdirSync(data, { recursive: true });
      const started = performance.now();
      const { code, mode, ms, names } = await reader(step.commit, data, log, { ...env, ...(step.ledger ? { ATLAS_LEDGER_REF: step.ledger } : {}), ...(step.repos ? { CASXI_REPOS: step.repos } : {}) }, step.revs);
      const seconds = ((ms ?? performance.now() - started) / 1000).toFixed(1);
      // The manifest is the last file a bundle gets.
      if ((code !== 0 && code !== 1) || !existsSync(join(data, 'manifest.json'))) throw new NoBundleError(`step ${step.name}, ${side}: ${step.commit} gave no bundle (exit ${code}); see ${log}`);
      return { data, seconds, mode, names };
    };
    /**
     * Compare the two bundles of a step and print its row; whether they are the same, and then only that of the session is still
     * there. The names of a step count here only: what comes before a case may be read from other clones, all of it new. `old`:
     * the directory of the bundle the session wrote before.
     */
    const compared = async (step: Step, to: Reader, dir: string, old: string | undefined): Promise<boolean> => {
      const a = await read('from', readers.from, step, dir), b = await read('to', to, step, dir);
      const { diff, files } = await compareBundles(a.data, b.data);
      const counts = [differing(diff.entities), differing(diff.edges), differing(diff.diagnostics), files.length];
      const patches = opts.session && old !== undefined ? applyPatches(join(old, 'data'), b.data) : undefined;
      const asked = b.names?.asked, most = b.names?.most, names = asked === undefined ? '-' : most === undefined ? `${asked}` : `${asked}/${most}`;
      console.log([step.name, Object.values(step.revs ?? {})[0] ?? step.commit, step.ledger?.slice(0, 8) ?? '-', b.mode ?? '-', a.seconds, b.seconds, ...counts, names, patches ? `${patches.patched}/${patches.changed}` : '-'].join('\t'));
      if (asked !== undefined && most !== undefined && asked > most) {
        same = false;
        console.log(`  the session asked git for ${asked} names, more than the ${most} of a reading that asks for no name again`);
      }
      if (patches?.wrong.length) {
        same = false;
        for (const line of patches.wrong) console.log(`  ${line}`);
      }
      if (counts.every(n => n === 0)) {
        drop(join(dir, 'from'));
        return true;
      }
      same = false;
      for (const line of formatDiff(diff).split('\n').slice(0, SHOWN_LINES)) console.log(`  ${line}`);
      for (const file of files.slice(0, SHOWN_FILES)) for (const line of await firstDifference(a.data, b.data, file)) console.log(`  ${line}`);
      return false;
    };
    const dirOf = (step: Step) => join(opts.work, `${step.name}-${step.commit.slice(0, 7)}`);

    console.log(COLUMNS.join('\t'));
    // A session reads the steps of the other shards too: the last commit it read is the step before, and the last merge that before a case.
    const last = own.lastIndexOf(true) + 1;
    for (const [i, step] of steps.slice(0, last).entries()) {
      if (!own[i] && !opts.session) continue;
      const dir = dirOf(step);
      let done = true;
      if (own[i]) done = await compared(step, readers.to, dir, written);
      else await read('to', readers.to, step, dir);
      drop(written);
      written = done ? join(dir, 'to') : undefined;
    }
    for (const [i, step] of cases.entries()) {
      if (!own[steps.length + i]) continue;
      const dir = dirOf(step), fork = readers.fork!(), { before } = step;
      try {
        if (before) {
          await before.next?.();
          await read('to', fork.to, { ...step, ledger: before.ledger ?? step.ledger }, join(dir, 'before'));
          await before.next?.();
        }
        if (await compared(step, fork.to, dir, before ? join(dir, 'before', 'to') : written)) drop(join(dir, 'to'));
        drop(join(dir, 'before', 'to'));
      } finally {
        fork.close();
        before?.done?.();
      }
    }
    return same ? 0 : 1;
  } finally {
    drop(written);
    for (const r of [koine, ...others.values()]) r.close();
  }
}

/** The changes of cases.ts as steps on the step `base`, and the step of rebuild.ts. */
async function caseSteps(koine: GitRepo, base: Step, others: Map<string, GitRepo>, work: string, env: NodeJS.ProcessEnv): Promise<Step[]> {
  const other = async (key: string) => {
    const repo = others.get(key) ?? others.set(key, new GitRepo(repoDir(key, env), key)).get(key)!;
    const head = await repo.resolveHead();
    return head && { repo, head: head.sha };
  };
  const index = join(work, 'index');
  mkdirSync(index, { recursive: true });
  const made = await makeCases(koine, base.commit, other, index).catch((e: Error) => { throw new UsageError(`--cases: ${e.message}`); });
  rmSync(index, { recursive: true });
  const { commit, ledger } = base, out: Step[] = [];
  for (const { name, repository, commit: changed } of made) {
    if (changed !== undefined) out.push({ name, ledger, ...(repository === BUILD ? { commit: changed } : { commit, revs: { [repository]: changed } }) });
    else if (ledger !== undefined) {
      // One export forward from that of the base; when there is none yet, to that of the base from the one before.
      const tip = await koine.resolveHead(LEDGER_REFS);
      const next = tip && (await koine.run(['rev-list', '--first-parent', '--reverse', '--end-of-options', `${ledger}..${tip.sha}`])).split('\n')[0];
      out.push(next ? { name, commit, ledger: next } : { name, commit, ledger, before: { ledger: `${ledger}^` } });
    }
  }
  const contract = made.find(c => c.name === 'contract');
  if (contract) {
    const rebuild = new Rebuild(join(work, 'rebuild'), env, contract.repository, contract.path);
    out.push({ name: 'rebuild', commit, ledger, repos: rebuild.repos, before: rebuild });
  }
  return out;
}

// Run only as the entry point (tests import incremental and its helpers).
if (isEntryPoint(import.meta.url)) {
  process.exitCode = await incremental(process.argv.slice(2));
}
