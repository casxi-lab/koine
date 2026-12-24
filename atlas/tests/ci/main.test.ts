// The CI entry of the extractor (ci/main.ts, `npm run ci-extract`), against invented repositories
// and without network access. The koine checkout has a commit A without a warning register (with
// the pages of the table spec and of the document checks, and a README.md that each commit makes
// link every file, so that a run gives no error of the document checks); a
// commit C that adds two samples of tests/fixtures/ci/: the copy of the register (six rows) and a
// status page with the copy of a findings register; a commit D whose register is that of the
// warnings the extractor gives on this invented koine (the sample, and a repo-missing row for each
// repository the entry does not clone); on a branch from D, a commit K that adds a checkpoint record
// of krino; a commit B that adds an ADR whose title the extractor rejects (an error diagnostic); and
// a commit E whose register cannot be read. The public repositories are cloned from local
// directories, the source the tests give in place of GitHub, or through GitHub's URLs rewritten to
// them, so that their origins are GitHub's. Where the extractor is replaced, it writes a bundle of
// the samples' diagnostics and findings, with the run's work directory in the messages.

import { execFile } from 'node:child_process';
import { chmodSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { checkoutTop, ciExtract, cloneArgs, diagnosticLine, githubCloneUrl, parseCiArgs, registerAt, UsageError } from '../../ci/main.ts';
import { keyText, parseRegister, REGISTER, REGISTER_TYPE } from '../../ci/warnings.ts';
import { BUILD } from '../../extractor/lib/context.ts';
import { PUBLIC_REPOS, REPO_KEYS } from '../../extractor/lib/repos.ts';
import { tableSpec } from '../../extractor/lib/spec.ts';
import { SPEC_GATE_FROM } from '../../extractor/spec-gate.ts';
import { laDay } from '../../extractor/timeline.ts';
import { documentsPageInRepos, FROZEN_LOCK_PIN_IN_REPOS, FROZEN_PAGE_RULES, frozenPagesInRepos, readmeLinking, SPEC_PAGE_IN_REPOS, withoutLinksOut, withoutStageIds } from '../lib/spec-setup.ts';
import type { Core, Diagnostic, Entity } from '../../shared/model.ts';
import { commitFiles, git, GIT_ENV, initRepo, tempDir } from '../lib/temp-repo.ts';

const ATLAS = fileURLToPath(new URL('../..', import.meta.url));
const TSX = join(ATLAS, 'node_modules', '.bin', 'tsx');
const PRIVATE = REPO_KEYS.filter(key => key !== BUILD && !(PUBLIC_REPOS as readonly string[]).includes(key));

const tmp = tempDir('ci');
const koine = join(tmp.dir, 'koine');
const sources = join(tmp.dir, 'sources');
const source = (key: string) => join(sources, `${key}.git`);
const heads: Record<string, string> = {};
let A = '', B = '', C = '', D = '', E = '', K = '';
let runs = 0;
/** A new work directory for each run (the entry wants a new or empty one). */
const newWork = () => join(tmp.dir, 'work', String(++runs));
const cacheBefore = process.env.ATLAS_CACHE;
const literal = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const fixture = (name: string) => readFileSync(new URL(`../fixtures/ci/${name}`, import.meta.url), 'utf8');
/** The work directory of the CI job, as in the samples' messages. */
const RUNNER = '/home/runner/work/_temp/atlas-ci';
/** The register's columns, as the table spec gives them (T41). */
const COLUMNS = tableSpec()!.names(REGISTER_TYPE);
const sampleRows = parseRegister(fixture(REGISTER), COLUMNS).rows;
/** The warnings of the invented koine itself, and its register at D: they and the repositories that are not cloned. */
const ownRows = parseRegister(fixture('register-invented.tsv'), COLUMNS).rows;
const REGISTER_D = fixture('register-invented.tsv')
  + PRIVATE.map(key => `repo-missing\t-\trepository ${key} not found at <work>/repos/${key}\tDD-116\t2026-11-25\n`).join('');
/**
 * The clocks of step 6 the runs are given (CiDeps.now, so no test reads the wall clock): the first
 * second of SPEC_GATE_FROM in Los Angeles (a December day: 08:00:00Z) and the second before it.
 */
const FIRST = new Date(`${SPEC_GATE_FROM}T08:00:00Z`);
const BEFORE = new Date(FIRST.getTime() - 1000);
/** Step 6's line before the day, and from it on (the invented checkouts have no origin/ledger). */
const NOT_JUDGED = `ci-extract: ledger snapshots: not judged before ${SPEC_GATE_FROM} (today ${laDay(BEFORE.getTime() / 1000)})`;
const NO_LEDGER = 'ci-extract: info: the ledger branch origin/ledger does not exist; its snapshots are not judged';
/** Step 8's line in a run that is no merge (the tests' environment has no GITHUB_EVENT_NAME; tests/lib/temp-repo.ts GIT_ENV). */
const SINGLE_NOT_JUDGED = "ci-extract: single records: their draft stage is judged at the merge (merge_group, push); this run's event is none";

/**
 * An extractor that writes a bundle of the samples `diagnostics` and `findings` (file names in
 * tests/fixtures/ci/), the runner's work directory in the messages replaced by the run's, and
 * returns `code`.
 */
function sampleExtract(diagnostics: string, findings: string, code = 0) {
  return vi.fn(async (argv: readonly string[], _env: NodeJS.ProcessEnv) => {
    const out = argv[argv.indexOf('--out') + 1];
    const work = dirname(out);
    const diags = (JSON.parse(fixture(diagnostics)) as Diagnostic[]).map(d => ({ ...d, message: d.message.split(RUNNER).join(work) }));
    const core = { schema: 1, generatedAt: '2026-11-01T12:00:00Z', repos: [], entities: JSON.parse(fixture(findings)) as Entity[], edges: [], diagnostics: diags };
    mkdirSync(out, { recursive: true });
    writeFileSync(join(out, 'core.json'), JSON.stringify(core));
    return code;
  });
}

beforeAll(() => {
  // Keep the invented repositories' parses out of the shared parse cache.
  process.env.ATLAS_CACHE = 'off';
  // Every repository has a source, the ones the entry must not clone too.
  for (const key of [...PUBLIC_REPOS, ...PRIVATE]) {
    initRepo(source(key), `https://github.com/casxi-lab/${key}.git`);
    commitFiles(source(key), { 'README.md': `# ${key}\n` }, `${key} one`);
    heads[key] = commitFiles(source(key), { 'docs/notes.md': 'notes\n' }, `${key} two`);
  }
  initRepo(koine, 'https://github.com/casxi-lab/koine.git');
  const files = new Set<string>();
  /** Commit `added` with a README.md that links every file of the commit. */
  const commit = (added: Record<string, string>, message: string) => {
    for (const p of Object.keys(added)) files.add(p);
    return commitFiles(koine, { ...added, 'README.md': readmeLinking(files) }, message);
  };
  // The page of the table spec: the register's header and the tables the extractor reads; and the pages of the frozen IDs.
  A = commit({
    'docs/governance/metadata.md': SPEC_PAGE_IN_REPOS,
    'docs/governance/documents.md': documentsPageInRepos({ governance: ['docs/governance/metadata.md'], frozen: FROZEN_PAGE_RULES }),
    ...frozenPagesInRepos(),
  }, 'first');
  // The findings register with its koine IDs and its links to other files written as SPEC_PAGE_IN_REPOS writes them: no
  // stage plan of the invented koine defines the IDs and none of the pages and records the links name is there, and an
  // undefined ID is an error of the stage checks (extractor/sources/stages.ts), a missing link target one of the link
  // checks (sources/links.ts). Without the stage plan the stage checks do not read the register (sources/stage-pages.ts),
  // as the checker did not.
  C = commit({ [REGISTER]: fixture(REGISTER), 'progress/projects/koine-0.2.md': withoutStageIds(withoutLinksOut(fixture('koine-0.2-findings.md'))) }, 'a register and a findings register');
  D = commit({ [REGISTER]: REGISTER_D }, 'the warnings of the invented koine');
  // On a branch from D, so that the commits after it hold neither the record nor krino as a founded project: its row of
  // the project key table with stream letters, and its column of the reading table (T30).
  const record = 'progress/history/krino/2026-11-01-checkpoint-v0.1.0-dev.1.md', tagged = `krino@${heads.krino.slice(0, 7)}`;
  const page = SPEC_PAGE_IN_REPOS
    .replace('| `krino` | krino | `FD` | `F` | — | — |', '| `krino` | krino | `FD` | `F` | `E`、`C`、`H` | `[A-Z]{1}[0-9]{2}` |')
    .replace('| kyto | 文字 | 是 | 不空 |\n', '$&| krino | 文字 | 是 | 不空 |\n');
  git(source('krino'), 'tag', '-a', '-m', 'krino v0.1.0-dev.1', 'v0.1.0-dev.1');
  git(koine, 'checkout', '--quiet', '-b', 'checkpoint');
  K = commitFiles(koine, {
    'docs/governance/metadata.md': page,
    [record]: ['---', 'kind: checkpoint', 'date: 2026-11-01', 'tag: krino@v0.1.0-dev.1', `commit: ${tagged}`, '---', '', '# 检查点记录：krino v0.1.0-dev.1', '', `- 标签在 \`${tagged}\`。`, ''].join('\n'),
    'README.md': readmeLinking([...files, record]),
  }, 'a checkpoint record of krino');
  git(koine, 'checkout', '--quiet', 'main');
  B = commit({ 'docs/decisions/0001-sample.md': '# Not an ADR title\n' }, 'an ADR the extractor cannot read');
  E = commit({ [REGISTER]: fixture('register-bad-rows.tsv') }, 'a register that cannot be read');
});

/**
 * An environment in which git clones https://github.com/casxi-lab/<key>.git from the local
 * sources: only the file protocol is allowed, so nothing reaches the network, and the clones'
 * origin is GitHub's URL as in CI.
 */
const viaGithub = (): NodeJS.ProcessEnv => ({
  ...GIT_ENV,
  GIT_CONFIG_COUNT: '1',
  GIT_CONFIG_KEY_0: `url.file://${sources}/.insteadOf`,
  GIT_CONFIG_VALUE_0: 'https://github.com/casxi-lab/',
  GIT_ALLOW_PROTOCOL: 'file',
});

afterAll(() => {
  if (cacheBefore === undefined) delete process.env.ATLAS_CACHE;
  else process.env.ATLAS_CACHE = cacheBefore;
  tmp.remove();
});

/** Lines written to the console while `fn` runs (log, warn and error apart), the console kept quiet. */
async function captured<T>(fn: () => Promise<T>): Promise<{ result: T; log: string[]; warn: string[]; error: string[] }> {
  const log: string[] = [], warn: string[] = [], error: string[] = [];
  const spies = [
    vi.spyOn(console, 'log').mockImplementation((...a: unknown[]) => { log.push(a.join(' ')); }),
    vi.spyOn(console, 'warn').mockImplementation((...a: unknown[]) => { warn.push(a.join(' ')); }),
    vi.spyOn(console, 'error').mockImplementation((...a: unknown[]) => { error.push(a.join(' ')); }),
  ];
  try {
    return { result: await fn(), log, warn, error };
  } finally {
    for (const s of spies) s.mockRestore();
  }
}

afterEach(() => {
  vi.restoreAllMocks();
});

/** The warning diagnostics of the bundle written into `work`. */
const bundleWarnings = (work: string) =>
  (JSON.parse(readFileSync(join(work, 'data', 'core.json'), 'utf8')) as Core).diagnostics.filter(d => d.level === 'warning');

describe('npm run ci-extract options', () => {
  it('takes one --rev and one --work, the work directory resolved from the cwd', () => {
    expect(parseCiArgs(['--rev', 'abc123', '--work', 'w'])).toEqual({ rev: 'abc123', work: resolve('w') });
    expect(parseCiArgs(['--work=/abs/w', '--rev=origin/main~1'])).toEqual({ rev: 'origin/main~1', work: '/abs/w' });
  });

  it('rejects missing, empty and repeated values, unknown options and arguments', () => {
    const bad: [string[], RegExp][] = [
      [[], /--rev is missing/],
      [['--rev', 'a'], /--work is missing/],
      [['--work', 'w'], /--rev is missing/],
      [['--rev', '', '--work', 'w'], /--rev is empty/],
      [['--rev', 'a', '--rev', 'b', '--work', 'w'], /--rev is given more than once/],
      [['--rev', 'a', '--work', 'w', '--work', 'v'], /--work is given more than once/],
      [['--rev', 'a', '--work', 'w', '--ref', 'krepi=main'], /Unknown option '--ref'/],
      [['--rev', 'a', '--work', 'w', 'extra'], /Unexpected argument 'extra'/],
      [['--rev'], /argument missing/],
    ];
    for (const [argv, why] of bad) {
      expect(() => parseCiArgs(argv), argv.join(' ')).toThrow(UsageError);
      expect(() => parseCiArgs(argv), argv.join(' ')).toThrow(why);
    }
  });
});

describe('the warning lines', () => {
  it('write the level, code, message and source of a diagnostic', () => {
    const src = { repo: 'casxi-build', path: 'plans/roadmap.md', sha: A };
    expect(diagnosticLine({ level: 'warning', code: 'table-header-drift', message: 'no table', src: { ...src, line: 12 } }))
      .toBe('warning: table-header-drift: no table (casxi-build:plans/roadmap.md:12)');
    expect(diagnosticLine({ level: 'warning', code: 'scope-code', message: 'not a code', src: { ...src, repo: 'kalyx' } }))
      .toBe('warning: scope-code: not a code (kalyx:plans/roadmap.md)');
    expect(diagnosticLine({ level: 'warning', code: 'search-budget', message: 'over' })).toBe('warning: search-budget: over');
  });
});

describe('npm run ci-extract', () => {
  it('exits 2 on a usage error before it creates, clones or extracts anything', async () => {
    const extract = vi.fn(async () => 0);
    const cloneUrl = vi.fn((key: string) => source(key));
    const busy = newWork();
    mkdirSync(busy, { recursive: true });
    writeFileSync(join(busy, 'left-over'), '');
    const file = join(tmp.dir, 'a-file');
    writeFileSync(file, '');
    const fresh = newWork();
    const cases: [string[], RegExp][] = [
      [['--work', fresh], /--rev is missing/],
      [['--rev', A, '--work', fresh, '--bogus'], /Unknown option '--bogus'/],
      [['--rev', A, '--work', busy], /exists and is not an empty directory/],
      [['--rev', A, '--work', file], /exists and is not an empty directory/],
    ];
    for (const [argv, why] of cases) {
      const run = await captured(() => ciExtract(argv, GIT_ENV, { checkout: koine, cloneUrl, extract, now: BEFORE }));
      expect(run.result, argv.join(' ')).toBe(2);
      expect(run.error.join('\n'), argv.join(' ')).toMatch(why);
      expect(run.error.join('\n'), argv.join(' ')).toContain('usage: npm run -s ci-extract -- --rev <commit> --work <new or empty directory>');
      expect(run.log, argv.join(' ')).toEqual([]);
    }
    expect(existsSync(fresh)).toBe(false);
    expect(readdirSync(busy)).toEqual(['left-over']);
    expect(cloneUrl).not.toHaveBeenCalled();
    expect(extract).not.toHaveBeenCalled();
  });

  it('exits 2 on a usage error as a program too', async () => {
    const run = await new Promise<{ code: number; stderr: string }>(done => {
      execFile(TSX, [join(ATLAS, 'ci', 'main.ts'), '--work', newWork()], { cwd: ATLAS, encoding: 'utf8', env: { ...GIT_ENV, CASXI_REPOS: join(tmp.dir, 'no-repos') } }, (err, _stdout, stderr) => {
        done({ code: err ? (typeof err.code === 'number' ? err.code : -1) : 0, stderr });
      });
    });
    expect(run.code).toBe(2);
    expect(run.stderr).toContain('--rev is missing\nusage: npm run -s ci-extract');
  });

  it('links koine as the top level of the checkout that holds atlas/', () => {
    const top = checkoutTop();
    expect(top).toBeDefined();
    expect(realpathSync(top!)).toBe(realpathSync(resolve(ATLAS, '..')));
    expect(checkoutTop(tmp.dir)).toBeUndefined();
  });

  it('links casxi-build to the checkout, clones the public repositories and passes --ref casxi-build=<rev>', async () => {
    const work = newWork();
    const extract = vi.fn(async (_argv: readonly string[], _env: NodeJS.ProcessEnv) => 0);
    // The environment's pin of the lock of the frozen CAS files is not passed on (extractor/sources/cas.ts).
    const given = { ...GIT_ENV, KEEP: 'kept', ATLAS_FROZEN_LOCK_SHA256: FROZEN_LOCK_PIN_IN_REPOS };
    const run = await captured(() => ciExtract(['--rev', A, '--work', work], given, { checkout: koine, cloneUrl: source, extract, now: BEFORE }));
    // The extractor writes no bundle here, so there are no warnings to compare: 1.
    expect(run.result).toBe(1);

    const repos = join(work, 'repos');
    expect(readdirSync(repos).sort()).toEqual(['casxi-build', ...PUBLIC_REPOS].sort());
    expect(lstatSync(join(repos, 'casxi-build')).isSymbolicLink()).toBe(true);
    expect(realpathSync(join(repos, 'casxi-build'))).toBe(realpathSync(koine));
    for (const key of PUBLIC_REPOS) {
      const dir = join(repos, key);
      // A clone with the full history, origin/main at the source's head and no files checked out.
      expect(git(dir, 'rev-parse', 'origin/main').trim(), key).toBe(heads[key]);
      expect(git(dir, 'rev-list', '--count', 'origin/main').trim(), key).toBe('2');
      expect(git(dir, 'config', '--get', 'remote.origin.url').trim(), key).toBe(source(key));
      expect(readdirSync(dir), key).toEqual(['.git']);
    }

    expect(extract).toHaveBeenCalledTimes(1);
    const [argv, env] = extract.mock.calls[0];
    expect(argv).toEqual(['--ref', `casxi-build=${A}`, '--out', join(work, 'data')]);
    expect(env.CASXI_REPOS).toBe(repos);
    expect(env.KEEP).toBe('kept');
    expect('ATLAS_FROZEN_LOCK_SHA256' in env).toBe(false);

    expect(run.log).toEqual([
      `ci-extract: casxi-build is the checkout ${koine} (${join(repos, 'casxi-build')}), read at ${A}`,
      ...PUBLIC_REPOS.map(key => expect.stringMatching(new RegExp(`^ci-extract: cloned ${key} from ${literal(source(key))} \\(\\d+\\.\\d s\\)$`))),
      `ci-extract: not cloned (private): ${PRIVATE.join(', ')}`,
      // Step 7's ADR numbers, read whatever the effectivity table says (DD-266): the invented koine has no ledger branch.
      'ci-extract: ADR numbers of the ledger: not read (the ledger branch origin/ledger does not exist)',
      `ci-extract: CASXI_REPOS=${repos} npm run sync -- --ref casxi-build=${A} --out ${join(work, 'data')}`,
      'ci-extract: no bundle was written, so there is no warning list',
      'ci-extract: the extractor exited 0',
      'ci-extract: the warnings cannot be compared with extractor-warnings.tsv without a bundle; exit 1',
    ]);
  });

  it("passes the pin of an invented repository's lock from its dependencies, not from the environment", async () => {
    const extract = vi.fn(async (_argv: readonly string[], _env: NodeJS.ProcessEnv) => 0);
    const other = 'f'.repeat(64);
    await captured(() => ciExtract(['--rev', A, '--work', newWork()], { ...GIT_ENV, ATLAS_FROZEN_LOCK_SHA256: other },
      { checkout: koine, cloneUrl: source, extract, now: BEFORE, frozenLockSha256: FROZEN_LOCK_PIN_IN_REPOS }));
    expect(extract).toHaveBeenCalledTimes(1);
    expect(extract.mock.calls[0][1].ATLAS_FROZEN_LOCK_SHA256).toBe(FROZEN_LOCK_PIN_IN_REPOS);
  });

  it('clones from https://github.com/casxi-lab/<key>.git by default, without credentials or a prompt', async () => {
    expect(githubCloneUrl('krepi')).toBe('https://github.com/casxi-lab/krepi.git');
    expect(cloneArgs('https://github.com/casxi-lab/krepi.git', '/w/repos/krepi'))
      .toEqual(['-c', 'credential.helper=', 'clone', '--quiet', '--no-checkout', 'https://github.com/casxi-lab/krepi.git', '/w/repos/krepi']);

    // git on PATH records each command line and GIT_TERMINAL_PROMPT (given as 1, so the entry must
    // set it), then runs the real git; GitHub's URLs are rewritten to the local sources, and only
    // the file protocol is allowed, so nothing reaches the network.
    const bin = join(tmp.dir, 'bin');
    const calls = join(tmp.dir, 'git-calls.txt');
    mkdirSync(bin, { recursive: true });
    writeFileSync(join(bin, 'git'), `#!/bin/sh\nprintf '%s\\n' "GIT_TERMINAL_PROMPT=$GIT_TERMINAL_PROMPT $*" >> '${calls}'\nPATH='${process.env.PATH}' exec git "$@"\n`);
    chmodSync(join(bin, 'git'), 0o755);
    const env: NodeJS.ProcessEnv = { ...viaGithub(), GIT_TERMINAL_PROMPT: '1', PATH: `${bin}:${process.env.PATH}` };
    // Before SPEC_GATE_FROM and on it: from that day on, step 6 also looks for the ledger branch.
    for (const [now, ledger, last] of [[BEFORE, [], NOT_JUDGED], [FIRST, [`GIT_TERMINAL_PROMPT=1 -C ${koine} rev-parse --verify --quiet origin/ledger^{commit}`], NO_LEDGER]] as const) {
      writeFileSync(calls, '');
      const work = newWork();
      const run = await captured(() => ciExtract(['--rev', C, '--work', work], env, { checkout: koine, extract: sampleExtract('diagnostics.json', 'findings.json'), now }));
      expect(run.result, last).toBe(0);
      const repos = join(work, 'repos');
      expect(readFileSync(calls, 'utf8').trim().split('\n'), last).toEqual([
        ...PUBLIC_REPOS.map(key => `GIT_TERMINAL_PROMPT=0 -c credential.helper= clone --quiet --no-checkout https://github.com/casxi-lab/${key}.git ${join(repos, key)}`),
        // Then the register at the revision, and the table spec there (its header, T41).
        `GIT_TERMINAL_PROMPT=1 show --no-textconv ${C}:${REGISTER}`,
        `GIT_TERMINAL_PROMPT=1 show --no-textconv ${C}:docs/governance/metadata.md`,
        ...ledger,
      ]);
      // Step 7 (台账引用) logs after the snapshots: no project of the invented koine reads 台账.
      expect(run.log.slice(-3), last).toEqual([last, expect.stringMatching(/^ci-extract: ledger references: no project reads 台账 .*; nothing to judge$/), SINGLE_NOT_JUDGED]);
      for (const key of PUBLIC_REPOS) {
        expect(run.log, key).toContainEqual(expect.stringMatching(new RegExp(`^ci-extract: cloned ${key} from ${literal(githubCloneUrl(key))} `)));
        expect(git(join(repos, key), 'config', '--get', 'remote.origin.url').trim(), key).toBe(`https://github.com/casxi-lab/${key}.git`);
        expect(git(join(repos, key), 'rev-parse', 'origin/main').trim(), key).toBe(heads[key]);
      }
    }
  });

  it('logs every warning diagnostic one per line and exits 0 when they match the register', async () => {
    const work = newWork();
    const run = await captured(() => ciExtract(['--rev', D, '--work', work], viaGithub(), { checkout: koine, now: BEFORE, frozenLockSha256: FROZEN_LOCK_PIN_IN_REPOS }));
    expect(run.result).toBe(0);
    const core = JSON.parse(readFileSync(join(work, 'data', 'core.json'), 'utf8')) as Core;
    expect(core.repos.map(r => [r.key, r.ref, r.head])).toEqual([
      ['casxi-build', D, D], ...PUBLIC_REPOS.map(key => [key, 'origin/main', heads[key]]),
    ]);
    expect(core.diagnostics.filter(d => d.level === 'error')).toEqual([]);

    const warnings = bundleWarnings(work);
    expect(warnings.filter(d => d.code === 'repo-missing').map(d => d.message)).toEqual(PRIVATE.map(key => `repository ${key} not found at ${join(work, 'repos', key)}`));
    const rows = parseRegister(REGISTER_D, COLUMNS).rows;
    const at = run.log.indexOf(`ci-extract: warning diagnostics: ${rows.length}`);
    expect(at).toBeGreaterThan(0);
    expect(run.log.slice(at + 1)).toEqual([
      ...warnings.map(diagnosticLine),
      'ci-extract: the extractor exited 0',
      `ci-extract: extractor-warnings.tsv at ${D}: ${rows.length} row(s); warning diagnostics: ${rows.length}`,
      'ci-extract: unregistered warnings: 0',
      'ci-extract: stale rows: 0',
      'ci-extract: rows with an undefined finding: 0',
      'ci-extract: the warnings match extractor-warnings.tsv',
      NOT_JUDGED,
      `ci-extract: ledger references: no project reads 台账 in the effectivity table at the first parent ${git(koine, 'rev-parse', `${D}^1`).trim().slice(0, 8)}; nothing to judge`,
      SINGLE_NOT_JUDGED,
    ]);
    expect(run.log).toContain(`warning: repo-missing: repository kamp not found at ${join(work, 'repos', 'kamp')}`);
  });

  it('reads a checkpoint record whose commit is of a public repository, krino, as cloned: no dangling reference', async () => {
    const work = newWork();
    const run = await captured(() => ciExtract(['--rev', K, '--work', work], viaGithub(), { checkout: koine, now: BEFORE, frozenLockSha256: FROZEN_LOCK_PIN_IN_REPOS }));
    expect(run.log.filter(l => l.startsWith('unregistered: '))).toEqual([]);
    expect(run.result).toBe(0);
    const { entities } = JSON.parse(readFileSync(join(work, 'data', 'core.json'), 'utf8')) as Core;
    const record = entities.find(e => e.kind === 'record');
    expect(record).toMatchObject({ recordKind: 'checkpoint', commit: `krino@${heads.krino.slice(0, 7)}` });
    expect(entities.find(e => e.id === `krino@${heads.krino.slice(0, 7)}`)).toMatchObject({ kind: 'commit', repo: 'krino', sha: heads.krino });
  });

  it('fails on the warnings of another register, each listed: unregistered and stale', async () => {
    // At C the register is the copy of koine's from before krino was public: the invented koine gives the repo-missing
    // warnings it registers but krino's, not its search-budget warning, and the warnings of its own.
    const work = newWork();
    const run = await captured(() => ciExtract(['--rev', C, '--work', work], viaGithub(), { checkout: koine, now: BEFORE, frozenLockSha256: FROZEN_LOCK_PIN_IN_REPOS }));
    expect(run.result).toBe(1);
    const cloned = PUBLIC_REPOS.map(key => `repository ${key} not found at <work>/repos/${key}`);
    const stale = sampleRows.filter(r => r.code !== 'repo-missing' || cloned.includes(r.message));
    expect(stale.map(r => r.line)).toEqual(expect.arrayContaining([3, 7]));
    const at = run.log.indexOf('ci-extract: the extractor exited 0');
    expect(run.log.slice(at + 1)).toEqual([
      `ci-extract: extractor-warnings.tsv at ${C}: 6 row(s); warning diagnostics: ${ownRows.length + PRIVATE.length}`,
      `ci-extract: unregistered warnings: ${ownRows.length}`,
      ...ownRows.map(r => `unregistered: ${keyText(r)}`),
      `ci-extract: stale rows: ${stale.length}`,
      ...stale.map(r => `stale: extractor-warnings.tsv:${r.line}: ${keyText(r)}`),
      'ci-extract: rows with an undefined finding: 0',
      expect.stringMatching(/^ci-extract: the warnings do not match extractor-warnings\.tsv; /),
      NOT_JUDGED,
      expect.stringMatching(/^ci-extract: ledger references: no project reads 台账 .*; nothing to judge$/),
      SINGLE_NOT_JUDGED,
    ]);
  });

  it('reads a clone that fails as an absence: logged, repo-missing, and an unregistered warning', async () => {
    const work = newWork();
    const nowhere = join(tmp.dir, 'nowhere', 'kalyx');
    const cloneUrl = (key: string) => (key === 'kalyx' ? nowhere : githubCloneUrl(key));
    const run = await captured(() => ciExtract(['--rev', D, '--work', work], viaGithub(), { checkout: koine, cloneUrl, now: BEFORE, frozenLockSha256: FROZEN_LOCK_PIN_IN_REPOS }));
    expect(run.result).toBe(1);
    expect(run.log).toContainEqual(expect.stringMatching(new RegExp(`^ci-extract: could not clone kalyx from ${literal(nowhere)} \\(exit 128: .+, \\d+\\.\\d s\\); kalyx is absent$`)));
    expect(existsSync(join(work, 'repos', 'kalyx'))).toBe(false);
    const missing = bundleWarnings(work).filter(d => d.code === 'repo-missing').map(d => d.message);
    expect(missing).toEqual(['kalyx', ...PRIVATE].map(key => `repository ${key} not found at ${join(work, 'repos', key)}`));
    expect(run.log).toContain(`warning: repo-missing: repository kalyx not found at ${join(work, 'repos', 'kalyx')}`);
    const at = run.log.indexOf('ci-extract: unregistered warnings: 1');
    expect(at).toBeGreaterThan(0);
    expect(run.log.slice(at, at + 3)).toEqual([
      'ci-extract: unregistered warnings: 1',
      'unregistered: repo-missing\t-\trepository kalyx not found at <work>/repos/kalyx',
      'ci-extract: stale rows: 0',
    ]);
  });

  it('exits 1 without comparing when an error diagnostic remains, and when koine cannot be read at the revision', async () => {
    const work = newWork();
    const run = await captured(() => ciExtract(['--rev', B, '--work', work], GIT_ENV, { checkout: koine, cloneUrl: source, now: BEFORE, frozenLockSha256: FROZEN_LOCK_PIN_IN_REPOS }));
    expect(run.result).toBe(1);
    expect(run.error).toContainEqual(expect.stringMatching(/^error: adr-title: docs\/decisions\/0001-sample\.md: /));
    expect(run.log.slice(-2)).toEqual(['ci-extract: the extractor exited 1', 'ci-extract: the warnings are not compared with extractor-warnings.tsv, since the extractor failed']);
    expect(run.log).toContain(`ci-extract: warning diagnostics: ${bundleWarnings(work).length}`);
    expect(run.log.some(l => l.startsWith('ci-extract: unregistered'))).toBe(false);

    const gone = newWork();
    const unread = await captured(() => ciExtract(['--rev', 'no-such-rev', '--work', gone], GIT_ENV, { checkout: koine, cloneUrl: source, now: BEFORE, frozenLockSha256: FROZEN_LOCK_PIN_IN_REPOS }));
    expect(unread.result).toBe(1);
    expect(unread.warn).toContainEqual(expect.stringMatching(/^error: repo-ref-missing: casxi-build: "no-such-rev" does not resolve/));
    expect(unread.log.slice(-3)).toEqual([
      'ci-extract: no bundle was written, so there is no warning list',
      'ci-extract: the extractor exited 1',
      'ci-extract: the warnings are not compared with extractor-warnings.tsv, since the extractor failed',
    ]);
  });
});

describe('the warning register in npm run ci-extract', () => {
  /** A run at `rev` whose extractor writes the samples `diagnostics` and `findings` and returns `code`. */
  const sampleRun = (rev: string, diagnostics: string, findings: string, code = 0) => {
    const work = newWork();
    return captured(() => ciExtract(['--rev', rev, '--work', work], GIT_ENV, { checkout: koine, cloneUrl: source, extract: sampleExtract(diagnostics, findings, code), now: BEFORE }));
  };
  const tail = (log: string[]) => log.slice(log.indexOf('ci-extract: the extractor exited 0') + 1);

  it('reads the register at the revision with git show, not from the working tree', () => {
    expect(registerAt(koine, C, GIT_ENV)).toBe(fixture(REGISTER));
    expect(readFileSync(join(koine, REGISTER), 'utf8')).toBe(fixture('register-bad-rows.tsv'));
    expect(registerAt(koine, A, GIT_ENV)).toEqual({ problem: `git show cannot read it (fatal: path '${REGISTER}' exists on disk, but not in '${A}')` });
    // git's wording of this message has changed between versions.
    expect(registerAt(koine, 'no-such-rev', GIT_ENV)).toEqual({ problem: expect.stringMatching(/^git show cannot read it \(fatal: .*'no-such-rev'.*\)$/) });
  });

  it('exits 0 when each warning pairs with a row and each row\'s finding is defined', async () => {
    const run = await sampleRun(C, 'diagnostics.json', 'findings.json');
    expect(run.result).toBe(0);
    expect(tail(run.log)).toEqual([
      `ci-extract: extractor-warnings.tsv at ${C}: 6 row(s); warning diagnostics: 6`,
      'ci-extract: unregistered warnings: 0',
      'ci-extract: stale rows: 0',
      'ci-extract: rows with an undefined finding: 0',
      'ci-extract: the warnings match extractor-warnings.tsv',
      NOT_JUDGED,
      expect.stringMatching(/^ci-extract: ledger references: no project reads 台账 .*; nothing to judge$/),
      SINGLE_NOT_JUDGED,
    ]);
  });

  it('exits 1 on an unregistered warning', async () => {
    const run = await sampleRun(C, 'diagnostics-new-warning.json', 'findings.json');
    expect(run.result).toBe(1);
    expect(tail(run.log).slice(1, 3)).toEqual([
      'ci-extract: unregistered warnings: 1',
      'unregistered: doc-frozen-basis\tcasxi-build:progress/projects/koine-0.2.md\tprogress/projects/koine-#.#.md:#: links to plans/archive/system.md (frozen) without a pinned commit; pin it (koine@<commit>:<path>) or say on the line that it points to history',
    ]);
  });

  it('exits 1 on a stale row', async () => {
    const run = await sampleRun(C, 'diagnostics-budget-fixed.json', 'findings.json');
    expect(run.result).toBe(1);
    expect(tail(run.log).slice(2, 4)).toEqual(['ci-extract: stale rows: 1', `stale: extractor-warnings.tsv:7: ${keyText(sampleRows[5])}`]);
  });

  it('exits 1 on a row whose finding is not on a status page', async () => {
    const run = await sampleRun(C, 'diagnostics.json', 'findings-before-registration.json');
    expect(run.result).toBe(1);
    const lines = tail(run.log);
    expect(lines.slice(1, 4)).toEqual(['ci-extract: unregistered warnings: 0', 'ci-extract: stale rows: 0', 'ci-extract: rows with an undefined finding: 6']);
    expect(lines.slice(4, 10)).toEqual(sampleRows.map(r => `undefined finding: extractor-warnings.tsv:${r.line}: ${r.finding} is not a finding on a status page`));
  });

  it('exits 1 when the register is not at the revision or cannot be read, before comparing', async () => {
    const missing = await sampleRun(A, 'diagnostics.json', 'findings.json');
    expect(missing.result).toBe(1);
    expect(tail(missing.log)).toEqual([
      `ci-extract: extractor-warnings.tsv at ${A}: git show cannot read it (fatal: path 'extractor-warnings.tsv' exists on disk, but not in '${A}')`,
      'ci-extract: extractor-warnings.tsv cannot be read, so the warnings are not compared; exit 1',
    ]);
    const bad = await sampleRun(E, 'diagnostics.json', 'findings.json');
    expect(bad.result).toBe(1);
    expect(tail(bad.log)).toEqual([
      `ci-extract: extractor-warnings.tsv at ${E}: line 3 has 4 field(s), not 5`,
      `ci-extract: extractor-warnings.tsv at ${E}: line 5: date "2026-11-31" is not a day written YYYY-MM-DD`,
      `ci-extract: extractor-warnings.tsv at ${E}: line 7: date "25.11.2026" is not a day written YYYY-MM-DD`,
      'ci-extract: extractor-warnings.tsv cannot be read, so the warnings are not compared; exit 1',
    ]);
  });

  it('passes on the extractor\'s exit code other than 0 without comparing', async () => {
    const run = await sampleRun(C, 'diagnostics-new-warning.json', 'findings.json', 1);
    expect(run.result).toBe(1);
    expect(run.log.slice(-2)).toEqual(['ci-extract: the extractor exited 1', 'ci-extract: the warnings are not compared with extractor-warnings.tsv, since the extractor failed']);
  });
});
