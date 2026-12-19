// CI entry of the extractor (`npm run -s ci-extract -- --rev <commit> --work <dir>`), run by the job
// `check` of the repository's .github/workflows/check.yml. It reads koine at one commit of the
// checkout that holds this atlas/, with the public component repositories cloned next to it, and
// compares the bundle's warnings with koine's warning register at that commit:
//
// 1. Create `<work>/repos/`, with `casxi-build` a symbolic link to the top level of that checkout.
// 2. Clone krepi, kalyx, kosmo and kyto anonymously into `<work>/repos/<key>`:
//    `git -c credential.helper= clone --quiet --no-checkout https://github.com/casxi-lab/<key>.git`
//    with GIT_TERMINAL_PROMPT=0 and full history; they are read at their origin/main as cloned. A
//    clone that fails is logged and that repository is absent, like the private ones (kamp, krino,
//    kyklo, casxi-cas, casxi-system), which are never cloned: the extractor reports each as the
//    warning `repo-missing`.
// 3. Run the extractor in this process as `npm run sync -- --ref casxi-build=<rev> --out
//    <work>/data` with CASXI_REPOS=<work>/repos, and without ATLAS_FROZEN_LOCK_SHA256 (the pin of
//    the lock of the frozen CAS files is the extractor's own; extractor/sources/cas.ts).
// 4. Log every warning diagnostic of the bundle, one per line, and the extractor's exit code: 0
//    without error diagnostics, 1 when koine cannot be read or an error diagnostic remains. When
//    it is not 0, exit with it and compare nothing.
// 5. Read the register `extractor-warnings.tsv` at `<rev>` from the checkout (`git show`, not the
//    working tree) and compare it with the warning diagnostics (ci/warnings.ts); log the counts
//    and each unregistered warning, stale row and row with an undefined finding. Exit 0 when they
//    match, else 1; 1 also when there is no bundle or the register cannot be read.
// 6. The ledger snapshots (`ledgerGate`, koine/0.3/A00/T02 D1): from SPEC_GATE_FROM on (the day the
//    run starts, America/Los_Angeles), when the checkout has `origin/ledger`, the snapshot files of
//    each project's current stage directory at its head against the table spec at `<rev>` (T56–T61:
//    dialect, header, value types); a problem is an error line and exit 1. Without the branch, one
//    info line. `npm run sync` reads the branch only for the projects in 台账 (extractor/lib/ledger-view.ts).
// 7. 台账引用 (ci/ledger-refs.ts, koine/0.3/A05/T01 D3): for the projects in 台账 at `<rev>`'s first
//    parent (main's head under a pull request's test merge commit; main's head, or the entry ahead
//    of it in the queue, under a merge queue's merge commit, OD-D461), the numbers the change adds
//    to their records against the leases and floors of `origin/ledger` (signatures with the key
//    directory of the first parent), and their pointer pages against the exception sections; a
//    problem is an error line and exit 1, an info line when the branch or a key is missing. What it
//    reads is read before step 3, which gets the ADR numbers the ledger voided and still leases
//    (`--void-adr`, `--leased-adr`; DD-265), read whenever the branch reads, whatever the
//    effectivity table says (DD-266).
// 8. Single records merge complete (`singleDraftGate`; ADR-0083 decision 8, koine/0.3/A03/T00 inventory no 34): in
//    the merge queue and on main (GITHUB_EVENT_NAME merge_group or push, which GitHub sets in every run; a pull
//    request, a local run: not judged), each record of progress/history/ that `<rev>` adds or changes against its
//    first parent and whose head is a single record's in its draft stage (shared/single.ts draftStage) is an error
//    line and exit 1; so is such a record git cannot read. A root commit is not judged; git failing otherwise ends
//    the process as below. The extractor reads the stage from the head alone, the same in every run (a draft pull request's
//    single record holds the start side only); a pull request in the queue is no draft, so its single record is
//    complete there, judged whole by the extractor and compared with `frozen`.
//
// An exception (git failing) ends the process with Node's status 1 and a stack trace. Exit code 2
// on a usage error (an unknown option, `--rev` or `--work` missing, empty or given twice, or a
// work directory that exists and is not an empty directory), before anything is created. The
// work directory must be new or empty so that the bundle and the clones are this run's. The clone
// source, the extractor, the clock of step 6 and the pin of an invented repository's lock can be
// replaced (CiDeps) so that tests run without network access, on given days and on invented
// repositories.

import { execFile, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, symlinkSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import type { Core, Diagnostic, Entity } from '../shared/model.ts';
import { BUILD, parseCtx } from '../extractor/lib/context.ts';
import { isEntryPoint } from '../extractor/lib/entry.ts';
import { REPO_KEYS } from '../extractor/lib/repos.ts';
import { sync } from '../extractor/main.ts';
import { FROZEN_LOCK_PIN_ENV } from '../extractor/sources/cas.ts';
import { compareWarnings, comparisonLines, definedFindings, matches, parseRegister, REGISTER, REGISTER_TYPE } from './warnings.ts';
import { adrsRead, judgeLedgerRefs, ledgerAdrArgs, readLedgerRefs } from './ledger-refs.ts';
import { parseTableSpec, SPEC_PAGE } from '../extractor/lib/spec.ts';
import { rulesFromTexts, snapshotProblems, snapshotTargets, SPEC_GATE_FROM } from '../extractor/spec-gate.ts';
import { laDay } from '../extractor/timeline.ts';
import type { Day } from '../shared/model.ts';
import { splitFrontMatter } from '../parse/frontmatter.ts';
import { CLOSE_SIDE_REQUIRED, draftStage } from '../shared/single.ts';

const ATLAS = fileURLToPath(new URL('..', import.meta.url));

/** The component repositories the entry clones: the public ones, read without credentials. */
export const CLONED = ['krepi', 'kalyx', 'kosmo', 'kyto'] as const;

/** Where a repository is cloned from by default. */
export const githubCloneUrl = (key: string) => `https://github.com/casxi-lab/${key}.git`;

/** The git command line (after `git`) that clones `url` into `dir`: no credentials, no checkout, full history. */
export function cloneArgs(url: string, dir: string): string[] {
  return ['-c', 'credential.helper=', 'clone', '--quiet', '--no-checkout', url, dir];
}

const USAGE = 'usage: npm run -s ci-extract -- --rev <commit> --work <new or empty directory>';

/** The options of `npm run ci-extract`. */
export interface CiOptions {
  /** `--rev <commit>`: the koine commit read, as given (any name git resolves in the checkout). */
  rev: string;
  /** `--work <dir>`, resolved from the cwd. */
  work: string;
}

/** A command line `parseCiArgs` rejects; the message says why. */
export class UsageError extends Error {}

/** Parse the command line of `npm run ci-extract`; throws UsageError. */
export function parseCiArgs(argv: readonly string[]): CiOptions {
  let values: { rev?: string[]; work?: string[] };
  try {
    ({ values } = parseArgs({
      args: [...argv],
      options: { rev: { type: 'string', multiple: true }, work: { type: 'string', multiple: true } },
      strict: true,
      allowPositionals: false,
    }));
  } catch (e) {
    throw new UsageError((e as Error).message);
  }
  const one = (name: 'rev' | 'work'): string => {
    const given = values[name] ?? [];
    if (given.length === 0) throw new UsageError(`--${name} is missing`);
    if (given.length > 1) throw new UsageError(`--${name} is given more than once`);
    if (given[0] === '') throw new UsageError(`--${name} is empty`);
    return given[0];
  };
  return { rev: one('rev'), work: resolve(one('work')) };
}

/** What `ciExtract` uses besides its arguments; tests replace these. */
export interface CiDeps {
  /** The koine checkout linked as casxi-build; default the top level of the checkout that holds atlas/. */
  checkout?: string;
  /** Where each repository of CLONED is cloned from; default githubCloneUrl. */
  cloneUrl?: (key: string) => string;
  /** The extractor, called as `npm run sync -- <argv>` with `env`; default extractor/main.ts sync. */
  extract?: (argv: readonly string[], env: NodeJS.ProcessEnv) => Promise<number>;
  /** The clock of step 6 (the day against SPEC_GATE_FROM); default the time the step runs. */
  now?: Date;
  /**
   * The SHA-256 of an invented repository's lock of the frozen CAS files, passed to the extractor as
   * FROZEN_LOCK_PIN_ENV; default none, and the environment's value is not passed on either (step 3).
   */
  frozenLockSha256?: string;
}

/** Top level of the git checkout that holds `dir`, or undefined when it is in none. */
export function checkoutTop(dir: string = ATLAS): string | undefined {
  try {
    return execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: dir, env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim() || undefined;
  } catch {
    return undefined;
  }
}

/** Clone `url` into `dir`; resolves to undefined on success, else to why it failed. */
function clone(url: string, dir: string, env: NodeJS.ProcessEnv): Promise<string | undefined> {
  return new Promise(done => {
    execFile('git', cloneArgs(url, dir), { env: { ...env, GIT_TERMINAL_PROMPT: '0' }, encoding: 'utf8', maxBuffer: 1 << 20 }, (err, _stdout, stderr) => {
      if (!err) return done(undefined);
      const last = stderr.split('\n').map(l => l.trim()).filter(Boolean).at(-1);
      const code = typeof err.code === 'number' ? `exit ${err.code}` : String(err.code ?? err.message);
      done(`${code}${last ? `: ${last}` : ''}`);
    });
  });
}

/** One diagnostic as a log line: `<level>: <code>: <message> (<repository>:<path>:<line>)`. */
export function diagnosticLine(d: Diagnostic): string {
  const at = d.src ? ` (${d.src.repo}:${d.src.path}${d.src.line ? `:${d.src.line}` : ''})` : '';
  return `${d.level}: ${d.code}: ${d.message}${at}`;
}

const say = (line: string) => console.log(`ci-extract: ${line}`);

/** `npm run ci-extract` with `argv` (the arguments after the script) and `env`; returns the exit code. */
export async function ciExtract(argv: readonly string[], env: NodeJS.ProcessEnv = process.env, deps: CiDeps = {}): Promise<number> {
  let opts: CiOptions;
  try {
    opts = parseCiArgs(argv);
    if (existsSync(opts.work) && (!statSync(opts.work).isDirectory() || readdirSync(opts.work).length > 0)) {
      throw new UsageError(`--work ${opts.work}: exists and is not an empty directory; give a new one`);
    }
  } catch (e) {
    if (!(e instanceof UsageError)) throw e;
    console.error(`${e.message}\n${USAGE}`);
    return 2;
  }
  const checkout = deps.checkout ?? checkoutTop();
  if (checkout === undefined) {
    console.error(`ci-extract: ${ATLAS} is not in a git checkout; koine cannot be read`);
    return 1;
  }
  const repos = join(opts.work, 'repos');
  const data = join(opts.work, 'data');
  mkdirSync(repos, { recursive: true });

  symlinkSync(checkout, join(repos, BUILD), 'dir');
  say(`${BUILD} is the checkout ${checkout} (${join(repos, BUILD)}), read at ${opts.rev}`);

  const cloneUrl = deps.cloneUrl ?? githubCloneUrl;
  for (const key of CLONED) {
    const url = cloneUrl(key);
    const started = performance.now();
    const failed = await clone(url, join(repos, key), env);
    const took = `${((performance.now() - started) / 1000).toFixed(1)} s`;
    if (failed === undefined) say(`cloned ${key} from ${url} (${took})`);
    else say(`could not clone ${key} from ${url} (${failed}, ${took}); ${key} is absent`);
  }
  const other = REPO_KEYS.filter(k => k !== BUILD && !(CLONED as readonly string[]).includes(k));
  say(`not cloned (private): ${other.join(', ')}`);

  // Step 7 reads what it needs first: the extractor gets the ADR numbers the ledger voided and leases.
  const refs = await readLedgerRefs(checkout, opts.rev);
  say(`ADR numbers of the ledger: ${adrsRead(refs)}`);
  const syncArgs = ['--ref', `${BUILD}=${opts.rev}`, '--out', data, ...ledgerAdrArgs(refs)];
  say(`CASXI_REPOS=${repos} npm run sync -- ${syncArgs.join(' ')}`);
  const extractEnv: NodeJS.ProcessEnv = { ...env, CASXI_REPOS: repos };
  delete extractEnv[FROZEN_LOCK_PIN_ENV];
  if (deps.frozenLockSha256 !== undefined) extractEnv[FROZEN_LOCK_PIN_ENV] = deps.frozenLockSha256;
  const code = await (deps.extract ?? sync)(syncArgs, extractEnv);

  let bundle: { diagnostics: Diagnostic[]; entities: Entity[] } | undefined;
  try {
    const core = JSON.parse(readFileSync(join(data, 'core.json'), 'utf8')) as Core;
    bundle = { diagnostics: core.diagnostics, entities: core.entities };
  } catch {
    bundle = undefined;
  }
  if (bundle === undefined) {
    say('no bundle was written, so there is no warning list');
  } else {
    const warnings = bundle.diagnostics.filter(d => d.level === 'warning');
    say(`warning diagnostics: ${warnings.length}`);
    for (const d of warnings) console.log(diagnosticLine(d));
  }
  say(`the extractor exited ${code}`);
  if (code !== 0) {
    say(`the warnings are not compared with ${REGISTER}, since the extractor failed`);
    return code;
  }
  if (bundle === undefined) {
    say(`the warnings cannot be compared with ${REGISTER} without a bundle; exit 1`);
    return 1;
  }

  const text = registerAt(checkout, opts.rev, env);
  // The register's columns are the table spec's at the same revision (docs/governance/metadata.md, T41).
  const page = fileAt(checkout, opts.rev, SPEC_PAGE, env);
  const columns = typeof page === 'string' ? parseTableSpec(page, parseCtx(opts.rev)).spec?.names(REGISTER_TYPE) ?? [] : [];
  const register = typeof text === 'string' ? parseRegister(text, columns) : { rows: [], problems: [text.problem] };
  if (register.problems.length > 0) {
    for (const p of register.problems) say(`${REGISTER} at ${opts.rev}: ${p}`);
    say(`${REGISTER} cannot be read, so the warnings are not compared; exit 1`);
    return 1;
  }
  const comparison = compareWarnings(register.rows, bundle.diagnostics, definedFindings(bundle.entities), opts.work);
  for (const line of comparisonLines(comparison, opts.rev)) console.log(line);
  const ledger = ledgerGate(checkout, opts.rev, bundle.entities, env, deps.now ? { now: deps.now } : {});
  for (const line of ledger.lines) say(line);
  const references = await judgeLedgerRefs(checkout, refs);
  for (const line of references.lines) say(line);
  const single = singleDraftGate(checkout, opts.rev, env);
  for (const line of single.lines) say(line);
  return matches(comparison) && !ledger.failed && !references.failed && !single.failed ? 0 : 1;
}

/**
 * Step 8: in the merge queue and on main (`GITHUB_EVENT_NAME` merge_group or push), the single records `rev` adds or
 * changes against its first parent that are still in their draft stage (shared/single.ts draftStage), as error lines.
 */
export function singleDraftGate(checkout: string, rev: string, env: NodeJS.ProcessEnv = process.env): { lines: string[]; failed: boolean } {
  const event = env.GITHUB_EVENT_NAME;
  if (event !== 'merge_group' && event !== 'push') return { lines: [`single records: their draft stage is judged at the merge (merge_group, push); this run's event is ${event ?? 'none'}`], failed: false };
  const git = (...args: string[]) => execFileSync('git', ['-C', checkout, ...args], { encoding: 'utf8', env: { ...env, GIT_OPTIONAL_LOCKS: '0' }, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 24 });
  // A root commit has no first parent: not judged. Any other failure of git is thrown (review 1 R1-2): `rev` itself is
  // verified first, and `rev-parse --verify --quiet` exits 1, saying nothing, only when the name does not resolve.
  git('rev-parse', '--verify', '--quiet', `${rev}^{commit}`);
  try {
    git('rev-parse', '--verify', '--quiet', `${rev}^1^{commit}`);
  } catch (e) {
    if ((e as { status?: unknown }).status !== 1) throw e;
    return { lines: [`single records: ${rev} has no first parent to compare with; not judged`], failed: false };
  }
  const paths = git('diff', '--name-only', '--no-renames', '--diff-filter=AM', `${rev}^1`, rev, '--', 'progress/history').split('\n').filter(p => p.endsWith('.md'));
  const errors: string[] = [];
  let drafts = 0;
  for (const path of paths) {
    const text = fileAt(checkout, rev, path, env);
    // A record the commit adds or changes that git cannot read is an error, not passed (review 1 R1-2).
    if (typeof text !== 'string') {
      errors.push(`error: single-record-unread: ${path}: its head cannot be read at ${rev}, so whether it is a single record in its draft stage cannot be told: ${text.problem}`);
      continue;
    }
    if (!draftStage(splitFrontMatter(text).data)) continue;
    drafts++;
    errors.push(`error: single-record-draft: ${path}: a single record merges complete, its head with ${CLOSE_SIDE_REQUIRED.join(', ')} (ADR-0083 decision 8: the draft stage, the start side only, is a draft pull request's; complete it with record new single --complete --frozen <commit>)`);
  }
  return { lines: [`single records at the merge (${event}): ${paths.length} record(s) added or changed, ${drafts} in the draft stage`, ...errors], failed: errors.length > 0 };
}

/**
 * The ledger snapshots of step 6: at `origin/ledger` of `checkout` as the run finds it, the files of
 * each project's current stage directory (`snapshot/<project>-<stage>/`, the stages of
 * progress/README.md at `rev`) that are there, against the table spec at `rev`. `now` and `from`
 * replace the clock and SPEC_GATE_FROM (tests).
 */
export function ledgerGate(checkout: string, rev: string, entities: readonly Entity[], env: NodeJS.ProcessEnv = process.env, opts: { now?: Date; from?: Day } = {}): { lines: string[]; failed: boolean } {
  const from = opts.from ?? SPEC_GATE_FROM;
  const today = laDay(Math.floor((opts.now ?? new Date()).getTime() / 1000));
  if (today < from) return { lines: [`ledger snapshots: not judged before ${from} (today ${today})`], failed: false };
  const git = (...args: string[]) => execFileSync('git', ['-C', checkout, ...args], { encoding: 'utf8', env, stdio: ['ignore', 'pipe', 'ignore'] });
  let head: string;
  try {
    head = git('rev-parse', '--verify', '--quiet', 'origin/ledger^{commit}').trim();
  } catch {
    return { lines: ['info: the ledger branch origin/ledger does not exist; its snapshots are not judged'], failed: false };
  }
  const text = (path: string) => {
    const t = fileAt(checkout, rev, path, env);
    return typeof t === 'string' ? t : undefined;
  };
  const rules = rulesFromTexts({ spec: text(SPEC_PAGE), documents: text('docs/governance/documents.md'), readme: text('progress/README.md') }, entities, parseCtx(rev));
  if (!rules) return { lines: [`ledger snapshots: ${SPEC_PAGE} at ${rev} gives no table spec; not judged`], failed: false };
  const paths = git('ls-tree', '-r', '--name-only', head, '--', 'snapshot').split('\n').filter(Boolean);
  const targets = snapshotTargets(paths, rules.currentStatus, rules.places);
  const lines = [`ledger snapshots at origin/ledger ${head.slice(0, 8)}: ${targets.length} file(s) of the current stages`];
  let failed = false;
  for (const t of targets) {
    for (const p of snapshotProblems(t.type, git('show', `${head}:${t.path}`), rules)) {
      failed = true;
      lines.push(`error: ${p.code}: ${p.message} (ledger:${t.path}:${p.line})`);
    }
  }
  return { lines, failed };
}

/** The register's text at `rev` of `checkout` (`git show`, not the working tree), or why it cannot be read. */
export function registerAt(checkout: string, rev: string, env: NodeJS.ProcessEnv = process.env): string | { problem: string } {
  return fileAt(checkout, rev, REGISTER, env);
}

/** The text of `path` at `rev` of `checkout` (`git show`, not the working tree), or why it cannot be read. */
function fileAt(checkout: string, rev: string, path: string, env: NodeJS.ProcessEnv): string | { problem: string } {
  try {
    return execFileSync('git', ['show', '--no-textconv', `${rev}:${path}`], { cwd: checkout, env: { ...env, GIT_OPTIONAL_LOCKS: '0' }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 24 });
  } catch (e) {
    const stderr = String((e as { stderr?: unknown }).stderr ?? '');
    const last = stderr.split('\n').map(l => l.trim()).filter(Boolean).at(-1);
    return { problem: `git show cannot read it${last ? ` (${last})` : ''}` };
  }
}

// Run only as the entry point (tests import ciExtract).
if (isEntryPoint(import.meta.url)) {
  process.exitCode = await ciExtract(process.argv.slice(2));
}
