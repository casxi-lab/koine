// The CI entry of the extractor (ci/main.ts, `npm run ci-extract`), against invented repositories
// and without network access: a koine checkout with a clean commit A and a commit B that adds an
// ADR whose title the extractor rejects (an error diagnostic), and four component repositories
// cloned from local directories, the source the tests give in place of GitHub.

import { execFile } from 'node:child_process';
import { chmodSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { checkoutTop, ciExtract, CLONED, cloneArgs, diagnosticLine, githubCloneUrl, parseCiArgs, UsageError } from '../../ci/main.ts';
import type { Core } from '../../shared/model.ts';
import { commitFiles, git, GIT_ENV, initRepo, tempDir } from '../lib/temp-repo.ts';

const ATLAS = fileURLToPath(new URL('../..', import.meta.url));
const TSX = join(ATLAS, 'node_modules', '.bin', 'tsx');
const PRIVATE = ['kamp', 'krino', 'kyklo', 'casxi-cas', 'casxi-system'];

const tmp = tempDir('ci');
const koine = join(tmp.dir, 'koine');
const sources = join(tmp.dir, 'sources');
const source = (key: string) => join(sources, `${key}.git`);
const heads: Record<string, string> = {};
let A = '', B = '';
let runs = 0;
/** A new work directory for each run (the entry wants a new or empty one). */
const newWork = () => join(tmp.dir, 'work', String(++runs));
const cacheBefore = process.env.ATLAS_CACHE;
const literal = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

beforeAll(() => {
  // Keep the invented repositories' parses out of the shared parse cache.
  process.env.ATLAS_CACHE = 'off';
  initRepo(koine, 'https://github.com/casxi-lab/koine.git');
  A = commitFiles(koine, { 'README.md': '# koine\n' }, 'first');
  B = commitFiles(koine, { 'docs/decisions/0001-sample.md': '# Not an ADR title\n' }, 'an ADR the extractor cannot read');
  for (const key of CLONED) {
    initRepo(source(key), `https://github.com/casxi-lab/${key}.git`);
    commitFiles(source(key), { 'README.md': `# ${key}\n` }, `${key} one`);
    heads[key] = commitFiles(source(key), { 'docs/notes.md': 'notes\n' }, `${key} two`);
  }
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
      const run = await captured(() => ciExtract(argv, GIT_ENV, { checkout: koine, cloneUrl, extract }));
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

  it('links casxi-build to the checkout, clones the four public repositories and passes --ref casxi-build=<rev>', async () => {
    const work = newWork();
    const extract = vi.fn(async (_argv: readonly string[], _env: NodeJS.ProcessEnv) => 0);
    const run = await captured(() => ciExtract(['--rev', A, '--work', work], { ...GIT_ENV, KEEP: 'kept' }, { checkout: koine, cloneUrl: source, extract }));
    expect(run.result).toBe(0);

    const repos = join(work, 'repos');
    expect(readdirSync(repos).sort()).toEqual(['casxi-build', 'kalyx', 'kosmo', 'krepi', 'kyto']);
    expect(lstatSync(join(repos, 'casxi-build')).isSymbolicLink()).toBe(true);
    expect(realpathSync(join(repos, 'casxi-build'))).toBe(realpathSync(koine));
    for (const key of CLONED) {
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

    expect(run.log).toEqual([
      `ci-extract: casxi-build is the checkout ${koine} (${join(repos, 'casxi-build')}), read at ${A}`,
      ...CLONED.map(key => expect.stringMatching(new RegExp(`^ci-extract: cloned ${key} from ${literal(source(key))} \\(\\d+\\.\\d s\\)$`))),
      'ci-extract: not cloned (private): kamp, krino, kyklo, casxi-cas, casxi-system',
      `ci-extract: CASXI_REPOS=${repos} npm run sync -- --ref casxi-build=${A} --out ${join(work, 'data')}`,
      'ci-extract: no bundle was written, so there is no warning list',
      'ci-extract: the extractor exited 0',
    ]);
  });

  it('clones from https://github.com/casxi-lab/<key>.git by default, without credentials or a prompt', async () => {
    expect(CLONED).toEqual(['krepi', 'kalyx', 'kosmo', 'kyto']);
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
    const env: NodeJS.ProcessEnv = {
      ...GIT_ENV,
      GIT_TERMINAL_PROMPT: '1',
      PATH: `${bin}:${process.env.PATH}`,
      GIT_CONFIG_COUNT: '1',
      GIT_CONFIG_KEY_0: `url.file://${sources}/.insteadOf`,
      GIT_CONFIG_VALUE_0: 'https://github.com/casxi-lab/',
      GIT_ALLOW_PROTOCOL: 'file',
    };
    const work = newWork();
    const run = await captured(() => ciExtract(['--rev', A, '--work', work], env, { checkout: koine, extract: async () => 0 }));
    expect(run.result).toBe(0);
    const repos = join(work, 'repos');
    expect(readFileSync(calls, 'utf8').trim().split('\n')).toEqual(
      CLONED.map(key => `GIT_TERMINAL_PROMPT=0 -c credential.helper= clone --quiet --no-checkout https://github.com/casxi-lab/${key}.git ${join(repos, key)}`));
    for (const key of CLONED) {
      expect(run.log, key).toContainEqual(expect.stringMatching(new RegExp(`^ci-extract: cloned ${key} from ${literal(githubCloneUrl(key))} `)));
      expect(git(join(repos, key), 'config', '--get', 'remote.origin.url').trim(), key).toBe(`https://github.com/casxi-lab/${key}.git`);
      expect(git(join(repos, key), 'rev-parse', 'origin/main').trim(), key).toBe(heads[key]);
    }
  });

  it('logs every warning diagnostic one per line and exits 0 without error diagnostics', async () => {
    const work = newWork();
    const run = await captured(() => ciExtract(['--rev', A, '--work', work], GIT_ENV, { checkout: koine, cloneUrl: source }));
    expect(run.result).toBe(0);
    const core = JSON.parse(readFileSync(join(work, 'data', 'core.json'), 'utf8')) as Core;
    expect(core.repos.map(r => [r.key, r.ref, r.head])).toEqual([
      ['casxi-build', A, A], ...CLONED.map(key => [key, 'origin/main', heads[key]]),
    ]);
    expect(core.diagnostics.filter(d => d.level === 'error')).toEqual([]);

    const warnings = bundleWarnings(work);
    const missing = warnings.filter(d => d.code === 'repo-missing');
    expect(missing.map(d => d.message)).toEqual(PRIVATE.map(key => `repository ${key} not found at ${join(work, 'repos', key)}`));
    const at = run.log.indexOf(`ci-extract: warning diagnostics: ${warnings.length}`);
    expect(at).toBeGreaterThan(0);
    expect(run.log.slice(at + 1)).toEqual([...warnings.map(diagnosticLine), 'ci-extract: the extractor exited 0']);
    expect(run.log).toContain(`warning: repo-missing: repository kamp not found at ${join(work, 'repos', 'kamp')}`);
  });

  it('reads a clone that fails as an absence: logged, repo-missing, and the run goes on', async () => {
    const work = newWork();
    const nowhere = join(tmp.dir, 'nowhere', 'kalyx');
    const cloneUrl = (key: string) => (key === 'kalyx' ? nowhere : source(key));
    const run = await captured(() => ciExtract(['--rev', A, '--work', work], GIT_ENV, { checkout: koine, cloneUrl }));
    expect(run.result).toBe(0);
    expect(run.log).toContainEqual(expect.stringMatching(new RegExp(`^ci-extract: could not clone kalyx from ${literal(nowhere)} \\(exit 128: .+, \\d+\\.\\d s\\); kalyx is absent$`)));
    expect(existsSync(join(work, 'repos', 'kalyx'))).toBe(false);
    const missing = bundleWarnings(work).filter(d => d.code === 'repo-missing').map(d => d.message);
    expect(missing).toEqual(['kalyx', ...PRIVATE].map(key => `repository ${key} not found at ${join(work, 'repos', key)}`));
    expect(run.log).toContain(`warning: repo-missing: repository kalyx not found at ${join(work, 'repos', 'kalyx')}`);
  });

  it('exits 1 when an error diagnostic remains, and when koine cannot be read at the revision', async () => {
    const work = newWork();
    const run = await captured(() => ciExtract(['--rev', B, '--work', work], GIT_ENV, { checkout: koine, cloneUrl: source }));
    expect(run.result).toBe(1);
    expect(run.error).toContainEqual(expect.stringMatching(/^error: adr-title: docs\/decisions\/0001-sample\.md: /));
    expect(run.log.at(-1)).toBe('ci-extract: the extractor exited 1');
    expect(run.log).toContain(`ci-extract: warning diagnostics: ${bundleWarnings(work).length}`);

    const gone = newWork();
    const unread = await captured(() => ciExtract(['--rev', 'no-such-rev', '--work', gone], GIT_ENV, { checkout: koine, cloneUrl: source }));
    expect(unread.result).toBe(1);
    expect(unread.warn).toContainEqual(expect.stringMatching(/^error: repo-ref-missing: casxi-build: "no-such-rev" does not resolve/));
    expect(unread.log.slice(-2)).toEqual(['ci-extract: no bundle was written, so there is no warning list', 'ci-extract: the extractor exited 1']);
  });
});
