// The comparison of two readings over main's last merges (ci/incremental.ts, `npm run -s incremental`;
// koine/0.4/A00/T02):
// - the command line;
// - the steps, shards, rows, differences and exit codes on an invented repository (tests/lib/temp-repo.ts), the two
//   extractors replaced by functions that write small bundles;
// - one step read by the extractor itself, twice, in child processes as the command runs it: no difference;
// - a session as one side: it reads every step up to the last of its shard, the shard's are compared with the extractor's;
// - the structure of .github/workflows/incremental.yml, which runs it.

import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { bundleHashes, COLUMNS, incremental, mostNames, parseIncrementalArgs, readerOf, UsageError, type Reader } from '../../ci/incremental.ts';
import { applyPatches } from '../../ci/patches.ts';
import { githubCloneUrl } from '../../ci/main.ts';
import { PUBLIC_REPOS } from '../../extractor/lib/repos.ts';
import { Session } from '../../extractor/session.ts';
import { readYaml } from '../../parse/yaml.ts';
import { SPEC_PAGE_TEXT } from '../lib/spec-setup.ts';
import { commitFiles, git, GIT_ENV, initRepo, tempDir, writeFiles } from '../lib/temp-repo.ts';

const ATLAS = fileURLToPath(new URL('../..', import.meta.url));
const tmp = tempDir('incremental');
const root = join(tmp.dir, 'repos'), build = join(root, 'casxi-build');
const env: NodeJS.ProcessEnv = { ...GIT_ENV, CASXI_REPOS: root, ATLAS_CACHE: 'off', ATLAS_LEDGER_REF: undefined };
/** The merges on main, oldest first; a commit made on main itself stands between the second and the third. */
const merges: string[] = [];
const cacheBefore = process.env.ATLAS_CACHE;

beforeAll(() => {
  // A session reads in this process: keep the invented repository out of the shared parse cache.
  process.env.ATLAS_CACHE = 'off';
  initRepo(build, 'https://github.com/casxi-lab/koine.git');
  commitFiles(build, { 'README.md': '# koine\n', 'docs/governance/metadata.md': SPEC_PAGE_TEXT }, 'first');
  for (const n of [1, 2, 3]) {
    if (n === 3) commitFiles(build, { 'docs/direct.md': '# direct\n' }, 'on main itself');
    git(build, 'checkout', '--quiet', '-b', `p${n}`);
    commitFiles(build, { [`docs/p${n}.md`]: `# p${n}\n` }, `change of #${n}`);
    git(build, 'checkout', '--quiet', 'main');
    git(build, 'merge', '--quiet', '--no-ff', '-m', `Merge pull request #${n} from casxi-lab/p${n}`, `p${n}`);
    merges.push(git(build, 'rev-parse', 'HEAD').trim());
  }
});
afterAll(() => {
  if (cacheBefore === undefined) delete process.env.ATLAS_CACHE;
  else process.env.ATLAS_CACHE = cacheBefore;
  tmp.remove();
});

/** Writes a small bundle of `commit` made at the minute `minute`, the entity docs/a.md at `line`. */
function writeSmallBundle(out: string, commit: string, minute: number, line = 1): void {
  const generatedAt = `2026-12-24T00:0${minute}:00-08:00`;
  const head = { key: 'casxi-build', ref: commit, head: commit };
  const core = JSON.stringify({
    schema: 1, generatedAt, repos: [{ ...head, owner: 'casxi-lab', name: 'koine', url: 'https://github.com/casxi-lab/koine' }],
    entities: [{ id: 'docs/a.md', kind: 'doc', title: 'a', src: { repo: 'casxi-build', path: 'docs/a.md', sha: commit, line } }], edges: [], diagnostics: [],
  });
  const files = [
    { file: 'core.json', bytes: core.length, sha256: String(minute).repeat(64) }, { file: 'docs/a.json', bytes: 10, sha256: String(line).repeat(64) },
    { file: 'docs/board.json', bytes: 60, sha256: String(minute).repeat(64) },
  ];
  writeFiles(out, {
    'core.json': core, 'docs/a.json': `{"line":${line}}`, 'docs/board.json': JSON.stringify({ schema: 1, generatedAt, entities: [{ id: 'docs/a.md', line }] }),
    'manifest.json': `${JSON.stringify({ schema: 1, generatedAt, buildHead: commit, repos: [head], files }, null, 2)}\n`,
  });
}
/** A reading that writes the small bundle, made at `minute`; at the commit `other`, the entity stands a line lower. */
const reader = (minute: number, other?: string): Reader => (commit, out, log) => {
  writeSmallBundle(out, commit, minute, commit === other ? 2 : 1);
  writeFileSync(log, `read ${commit}\n`);
  return Promise.resolve({ code: 0 });
};

/** The command's exit code and what it printed; `readers` in place of the extractors. */
async function run(args: string[], readers?: { from: Reader; to: Reader }): Promise<{ code: number; out: string[]; err: string }> {
  const out: string[] = [], err: string[] = [];
  const said = [
    vi.spyOn(console, 'log').mockImplementation((...x: unknown[]) => void out.push(x.join(' '))),
    vi.spyOn(console, 'error').mockImplementation((...x: unknown[]) => void err.push(x.join(' '))),
  ];
  try {
    return { code: await incremental(args, env, readers), out, err: err.join('\n') };
  } finally {
    for (const s of said) s.mockRestore();
  }
}
/** The rows of the steps, without the heading and the differences (which are indented), each without its seconds, names and patches. */
const rows = (out: string[]) => out.slice(1).filter(l => !l.startsWith(' ')).map(l => l.split('\t').filter((_, i) => !['from_s', 'to_s', 'names', 'patches'].includes(COLUMNS[i])).join(' '));
let works = 0;
const newWork = () => join(tmp.dir, `work-${++works}`);
const args = (work: string, ...more: string[]) => ['--rev', 'main', '--from-atlas', ATLAS, '--work', work, ...more];

describe('the command line', () => {
  it('needs --rev, --from-atlas and --work; 30 steps in one shard unless given', () => {
    expect(parseIncrementalArgs(['--rev', 'main', '--from-atlas', '/a', '--work', '/w'])).toEqual({ rev: 'main', fromAtlas: '/a', session: false, cases: false, work: '/w', steps: 30, shard: { index: 1, count: 1 } });
    expect(parseIncrementalArgs(['--rev', 'main', '--from-atlas', '/a', '--work', '/w', '--steps', '5', '--shard', '8/8'])).toMatchObject({ steps: 5, shard: { index: 8, count: 8 } });
    const bad = (argv: string[], why: RegExp) => {
      expect(() => parseIncrementalArgs(argv)).toThrow(UsageError);
      expect(() => parseIncrementalArgs(argv)).toThrow(why);
    };
    bad(['--from-atlas', '/a', '--work', '/w'], /--rev is missing/);
    bad(['--rev', 'main', '--work', '/w'], /--from-atlas is missing/);
    bad(['--rev', 'main', '--from-atlas', '/a'], /--work is missing/);
    for (const steps of ['0', '-1', 'x', '']) bad(['--rev', 'main', '--from-atlas', '/a', '--work', '/w', `--steps=${steps}`], /expected a number from 1 on/);
    for (const shard of ['0/8', '9/8', '1', '1/0']) bad(['--rev', 'main', '--from-atlas', '/a', '--work', '/w', '--shard', shard], /expected <i>\/<n>, i from 1 to n/);
    bad(['--rev', 'main', '--from-atlas', '/a', '--work', '/w', '--case', 'x'], /--case/);
    bad(['--rev', 'main', '--from-atlas', '/a', '--work', '/w', '--cases'], /--cases needs --session/);
  });

  it('takes this checkout for the other side of a session unless one is given', () => {
    const at = (...more: string[]) => parseIncrementalArgs(['--rev', 'main', '--work', '/w', '--session', ...more]);
    expect(at()).toMatchObject({ session: true, cases: false, fromAtlas: ATLAS });
    expect(at('--cases')).toMatchObject({ session: true, cases: true });
    expect(at('--from-atlas', '/a')).toMatchObject({ session: true, fromAtlas: '/a' });
  });
});

describe('the steps', () => {
  it('are the last merges, oldest first; bundles that differ in the time only do not differ, and are removed', async () => {
    const work = newWork();
    const r = await run(args(work, '--steps', '2'), { from: reader(1), to: reader(2) });
    expect(r.err).toBe('');
    expect(r.code).toBe(0);
    expect(r.out[0]).toBe(COLUMNS.join('\t'));
    expect(rows(r.out)).toEqual([`1 ${merges[1]} - - 0 0 0 0`, `2 ${merges[2]} - - 0 0 0 0`]);
    const step = join(work, `1-${merges[1].slice(0, 7)}`);
    expect(['from', 'to', 'from.log', 'to.log'].map(f => existsSync(join(step, f)))).toEqual([false, false, true, true]);
  });

  it('are divided among the shards, each step in one', async () => {
    const shard = async (i: number) => rows((await run(args(newWork(), '--steps', '3', '--shard', `${i}/2`), { from: reader(1), to: reader(1) })).out).map(l => l.split(' ')[1]);
    expect(await shard(1)).toEqual([merges[0], merges[2]]);
    expect(await shard(2)).toEqual([merges[1]]);
  });

  it('that differ count and show what differs, keep the bundles and end in 1; the steps after them are still read', async () => {
    const work = newWork();
    const r = await run(args(work, '--steps', '3'), { from: reader(1), to: reader(2, merges[1]) });
    expect(r.code).toBe(1);
    expect(rows(r.out)).toEqual([`1 ${merges[0]} - - 0 0 0 0`, `2 ${merges[1]} - - 1 0 0 4`, `3 ${merges[2]} - - 0 0 0 0`]);
    const shown = r.out.filter(l => l.startsWith(' ')).join('\n');
    expect(shown).toContain('moved entities (1)');
    expect(shown).toContain('  docs/a.json: differs from character 8 on\n    from "{\\"line\\":1}"\n    to   "{\\"line\\":2}"');
    expect(shown).toContain('  core.json: differs from character ');
    expect(['from', 'to'].map(side => existsSync(join(work, `2-${merges[1].slice(0, 7)}`, side, 'data', 'core.json')))).toEqual([true, true]);
  });

  it('that ask git for more names than what is new in them accounts for end in 1, with the same bundles too', async () => {
    /** What a reading of six repositories asked for with 40 commands, `read` front matters being new to it. */
    const names = (asked: number, read: number) => ({ asked, most: mostNames({ git: { repositories: 6, names: asked, commands: 40 }, leaves: { 'front-matter': { read, reused: 1900, unkept: 0, ms: 0 } } }) });
    // Everything is read; then a merge brings twelve records of 23 artifacts; then one brings one, and all the old names are asked for again.
    const steps = [{ asked: 8407 }, names(3 + 12 * 23, 12), names(8440, 1)];
    const to: Reader = async (commit, ...rest) => ({ ...await reader(2)(commit, ...rest), names: steps[merges.indexOf(commit)] });
    const work = newWork();
    const r = await run(args(work, '--steps', '3'), { from: reader(1), to });
    expect(r.code).toBe(1);
    expect(rows(r.out)).toEqual(merges.map((m, i) => `${i + 1} ${m} - - 0 0 0 0`));
    expect(r.out.slice(1).map(l => l.split('\t').at(l.startsWith(' ') ? -1 : -2))).toEqual(['8407', '279/560', '8440/230', '  the session asked git for 8440 names, more than the 230 of a reading that asks for no name again']);
    expect(existsSync(join(work, `3-${merges[2].slice(0, 7)}`, 'from', 'data'))).toBe(false);
    expect((await run(args(newWork(), '--steps', '3', '--shard', '2/3'), { from: reader(1), to })).code).toBe(0);
  });

  it('end in 2 on a reading without a bundle, a work directory that is not empty, an unknown revision or too few merges', async () => {
    const none = await run(args(newWork()).concat('--steps', '1'), { from: reader(1), to: () => Promise.resolve({ code: 2 }) });
    expect([none.code, none.err]).toEqual([2, expect.stringMatching(/^step 1, to: [0-9a-f]{40} gave no bundle \(exit 2\); see .*to\.log$/)]);
    const readers = { from: reader(1), to: reader(1) };
    const full = newWork();
    mkdirSync(full);
    writeFileSync(join(full, 'x'), '');
    const usage: [string[], string][] = [
      [args(full), 'not a new or empty directory'],
      [['--rev', 'none', '--from-atlas', ATLAS, '--work', newWork()], 'does not resolve to a commit'],
      [args(newWork(), '--steps', '4'), 'has 3 merges on its first-parent chain'],
    ];
    for (const [argv, why] of usage) {
      const r = await run(argv, readers);
      expect([r.code, r.out]).toEqual([2, []]);
      expect(r.err).toContain(why);
      expect(r.err).toContain('usage: npm run -s incremental');
    }
  });

  it('are read by the extractors: this one against itself gives no difference', async () => {
    const r = await run(args(newWork(), '--steps', '1'));
    expect(r.err).toBe('');
    expect(rows(r.out)).toEqual([`1 ${merges[2]} - - 0 0 0 0`]);
    expect(r.code).toBe(0);
  });
});

describe('a session as one side', () => {
  it('reads the steps before the last of its shard too, and is compared with the extractor at its own', async () => {
    const work = newWork();
    const r = await run(['--rev', 'main', '--session', '--work', work, '--steps', '3', '--shard', '2/2']);
    expect(rows(r.out)).toEqual([`2 ${merges[1]} - incremental 0 0 0 0`]);
    expect(r.out[1].split('\t')[COLUMNS.indexOf('names')]).toMatch(/^\d+\/\d+$/);
    // Made of the bundle of step 1 by the patches too.
    expect(r.out[1].split('\t')[COLUMNS.indexOf('patches')]).toMatch(/^\d+\/[1-9]\d*$/);
    expect(r.code).toBe(0);
    // Step 1 is another shard's: read by the session only, no row. Step 3 comes after the shard's last: not read.
    expect(readdirSync(work).sort()).toEqual([`1-${merges[0].slice(0, 7)}`, `2-${merges[1].slice(0, 7)}`]);
    expect(readdirSync(join(work, `1-${merges[0].slice(0, 7)}`))).toEqual(['to.log']);
    expect(readdirSync(join(work, `2-${merges[1].slice(0, 7)}`)).sort()).toEqual(['from.log', 'to.log']);
    // Each step's report: its first lines on standard error too, what git was asked with them.
    const log = (step: string) => readFileSync(join(work, step, 'to.log'), 'utf8').split('\n');
    const [first, second] = [log(`1-${merges[0].slice(0, 7)}`), log(`2-${merges[1].slice(0, 7)}`)];
    expect(first[0]).toMatch(/^full \(start\) in \d+ ms; /);
    expect(second[0]).toMatch(/^incremental in \d+ ms; /);
    // After it, what writing took and what the session holds when it is done.
    const rest = second.slice(second.findIndex(l => /^ {2}write \d+ ms$/.test(l)) + 1);
    expect(rest[0]).toMatch(/^ {2}at rest: \d+ MB /);
    expect(rest.some(l => /^ {2}holds results +\d+, about \d+\.\d MB$/.test(l))).toBe(true);
    expect(r.err.split('\n').map(l => l.split('; ').at(-1))).toEqual([first[2].trim(), second[2].trim()]);
    expect(second[2]).toMatch(/^ {2}git: \d+ names, \d+ commands, 1 repositories$/);
    expect(r.err.split('\n').map(l => l.split(';')[0])).toEqual([`${merges[0].slice(0, 7)}: ${first[0].split(';')[0]}`, `${merges[1].slice(0, 7)}: ${second[0].split(';')[0]}`]);
  });

  it('that cannot read gives no bundle, and its log says why', async () => {
    const none = { ...env, CASXI_REPOS: join(tmp.dir, 'none') }, log = join(tmp.dir, 'none.log');
    const session = new Session();
    expect(await readerOf(session)(merges[0], join(tmp.dir, 'none-data'), log, none)).toEqual({ code: 2 });
    expect(readFileSync(log, 'utf8')).toContain('casxi-build cannot be read; nothing extracted');
    session.close();
  });
});

describe('the patches between two bundles (koine/0.4/A00/T03, case 26)', () => {
  it('give the files of the second; one that a page would write otherwise is found', () => {
    const [A, B] = ['a', 'b'].map(c => c.repeat(40));
    const bundle = (name: string, commit: string, escaped = false) => {
      const entities = Array.from({ length: 500 }, (_, n) => ({ id: `e${n}`, sha: commit, text: 'x'.repeat(80) })), dir = join(tmp.dir, name);
      const core = JSON.stringify({ schema: 1, entities, ledger: { sha: commit } }), small = JSON.stringify({ of: commit });
      const files = { 'core.json': escaped ? core.replace('"e7"', '"\\u00657"') : core, 'docs/a.json': small, 'docs/b.json': '{}' };
      const listed = Object.entries(files).map(([file, text]) => ({ file, sha256: createHash('sha256').update(text).digest('hex') }));
      writeFiles(dir, { ...files, 'manifest.json': JSON.stringify({ files: listed, repos: [{ key: 'casxi-build', head: commit }] }) });
      return dir;
    };
    const first = bundle('patches-1', A);
    // docs/a.json is so small that it is sent whole.
    expect(applyPatches(first, bundle('patches-2', B))).toEqual({ changed: 2, patched: 1, wrong: [] });
    expect(applyPatches(first, bundle('patches-3', B, true)).wrong).toEqual(['core.json: the patch gives another file']);
  });
});

describe('the bytes of a bundle', () => {
  it('are compared without the time it was made at, and with everything else', async () => {
    const at = (name: string, minute: number, line: number) => {
      const dir = join(tmp.dir, 'bytes', name);
      writeSmallBundle(dir, 'a'.repeat(40), minute, line);
      return bundleHashes(dir);
    };
    const one = await at('one', 1, 1);
    expect([...one.keys()].sort()).toEqual(['core.json', 'docs/a.json', 'docs/board.json', 'manifest.json']);
    expect(await at('later', 2, 1)).toEqual(one);
    const other = await at('other', 1, 2);
    expect([...one].filter(([f, sha]) => other.get(f) !== sha).map(([f]) => f).sort()).toEqual(['core.json', 'docs/a.json', 'docs/board.json', 'manifest.json']);
  });
});

describe('the workflow incremental', () => {
  interface Step { name?: string; uses?: string; run?: string; with?: Record<string, unknown> }
  interface Job { permissions: unknown; strategy: { 'fail-fast': unknown; matrix: { shard: number[] } }; steps: Step[] }
  const text = readFileSync(new URL('../../../.github/workflows/incremental.yml', import.meta.url), 'utf8');
  const workflow = readYaml(text, 'incremental.yml') as { on: Record<string, unknown>; jobs: Record<string, Job> };
  const { compare } = workflow.jobs;
  const runs = compare.steps.flatMap(s => (s.run !== undefined ? [s.run] : []));

  it('runs by hand only, reads only, and pins its actions; no input is put into a script', () => {
    expect(Object.keys(workflow.on)).toEqual(['workflow_dispatch']);
    expect(Object.keys(workflow.jobs)).toEqual(['compare']);
    expect(compare.permissions).toEqual({ contents: 'read' });
    const uses = compare.steps.flatMap(s => (s.uses !== undefined ? [s.uses] : []));
    expect(uses.filter(u => !/^actions\/[a-z-]+@[0-9a-f]{40}$/.test(u))).toEqual([]);
    expect(compare.steps[0].with).toEqual({ 'fetch-depth': 0, 'persist-credentials': false });
    expect(runs.filter(r => r.includes('${{'))).toEqual([]);
  });

  it('gives each shard its part, one failing or not', () => {
    const { 'fail-fast': failFast, matrix } = compare.strategy;
    expect(failFast).toBe(false);
    expect(matrix.shard).toEqual(matrix.shard.map((_, i) => i + 1));
    expect(runs.join('\n')).toContain(`--shard "$SHARD/${matrix.shard.length}"`);
  });

  it('clones the public repositories, as ci-extract does, by the list of its own commit, and fails without it', async () => {
    const script = compare.steps.find(s => s.name === '备好要读的仓库')!.run!;
    // The step as GitHub runs it, in a workspace whose atlas/ is this one, with a git that writes down what it is given;
    // `npx` replaces the command of that name.
    let n = 0;
    const run = async (npx?: string) => {
      const dir = join(tmp.dir, `step-${++n}`), bin = join(dir, 'bin'), calls = join(dir, 'git-calls.txt'), temp = join(dir, 'temp');
      for (const d of [bin, temp]) mkdirSync(d, { recursive: true });
      symlinkSync(ATLAS, join(dir, 'atlas'), 'dir');
      writeFileSync(calls, '');
      writeFileSync(join(bin, 'git'), `#!/bin/sh\nprintf '%s\\n' "$*" >> '${calls}'\n`, { mode: 0o755 });
      if (npx !== undefined) writeFileSync(join(bin, 'npx'), `#!/bin/sh\n${npx}\n`, { mode: 0o755 });
      const code = await new Promise<number>(done => {
        execFile('bash', ['--noprofile', '--norc', '-eo', 'pipefail', '-c', script], { cwd: dir, env: { ...GIT_ENV, PATH: `${bin}:${process.env.PATH}`, RUNNER_TEMP: temp, GITHUB_WORKSPACE: dir } },
          err => done(err ? (typeof err.code === 'number' ? err.code : -1) : 0));
      });
      return { code, calls: readFileSync(calls, 'utf8').split('\n').filter(Boolean), repos: join(temp, 'repos') };
    };
    const { code, calls, repos } = await run();
    expect(code).toBe(0);
    expect(calls).toEqual(PUBLIC_REPOS.map(key => `-c credential.helper= clone --quiet --no-checkout ${githubCloneUrl(key)} ${join(repos, key)}`));
    expect(readdirSync(repos)).toEqual(['casxi-build']);
    for (const npx of ['exit 0', 'echo krepi; exit 1']) {
      const failed = await run(npx);
      expect(failed.code, npx).not.toBe(0);
      expect(failed.calls, npx).toEqual([]);
    }
  });

  it('gives --session when the input says so, by default', () => {
    expect((workflow.on.workflow_dispatch as { inputs: Record<string, unknown> }).inputs.session).toMatchObject({ type: 'boolean', default: true });
    expect(runs.join('\n')).toContain('if [ "$SESSION" = true ]; then session=(--session); fi');
    expect(runs.join('\n')).toContain('"${session[@]}"');
  });

  it('gives --cases beside it when the input says so, by default', () => {
    // The cases and the step after them (tests/ci/cases.test.ts).
    expect((workflow.on.workflow_dispatch as { inputs: Record<string, unknown> }).inputs.cases).toMatchObject({ type: 'boolean', default: true, description: expect.stringMatching(/八种单文件改动、台账前进一次与镜像原处重建一次/) });
    expect(runs.join('\n')).toContain('if [ "$SESSION" = true ] && [ "$CASES" = true ]; then session+=(--cases); fi');
  });
});
