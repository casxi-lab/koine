// The parse layer over a working tree (parse/workspace.ts) and its command (parse/main.ts), on an
// invented repository (tests/lib/temp-repo.ts): which files a working tree has (0.2 DD-169: untracked
// files are in, as far as the tree's .gitignore files say), the changed files between two commits,
// and that nothing is written to the working tree, its index or the repository.

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { blobId, parseFile } from '../../parse/file.ts';
import { MEASURE_RECORD, parseCommand } from '../../parse/main.ts';
import { changedFiles, listWorkspace, parseWorkspace } from '../../parse/workspace.ts';
import type { ChangedFiles, ParsedWorkspace } from '../../shared/parse.ts';
import { commitFiles, git, initRepo, tempDir, writeFiles } from '../lib/temp-repo.ts';

const tmp = tempDir('parse-ws');
const repo = join(tmp.dir, 'koine');
let c1 = '', c2 = '';
const saved = process.env.ATLAS_CACHE;

/** SHA-256 of every file under .git (the index included), to show that nothing changed there. */
function gitState(): string {
  const h = createHash('sha256');
  const walk = (d: string) => {
    for (const name of readdirSync(d).sort()) {
      const p = join(d, name);
      const st = statSync(p);
      if (st.isDirectory()) walk(p);
      else h.update(`${p}\0${st.mtimeMs}\0`).update(readFileSync(p));
    }
  };
  walk(join(repo, '.git'));
  return h.digest('hex');
}

beforeAll(() => {
  process.env.ATLAS_CACHE = join(tmp.dir, 'cache');
  initRepo(repo, 'https://github.com/casxi-lab/koine.git');
  c1 = commitFiles(repo, {
    '.gitignore': '*.log\nbuild/\n',
    'README.md': '# Readme\n',
    'gone.md': '# Gone\n',
    'progress/data/x.tsv': 'a\tb\n1\t2\n',
    'sub/y.tsv': 'a\tb\n',
    'c.md': '# C\n',
  }, 'first');
  writeFiles(repo, { 'kept.log': 'tracked although ignored\n' });
  git(repo, 'add', '--force', 'kept.log');
  symlinkSync('README.md', join(repo, 'link.md'));
  git(repo, 'add', 'link.md');
  git(repo, 'mv', 'c.md', 'd.md');
  writeFiles(repo, { 'README.md': '# Readme\n\nchanged\n', 'e.md': '# E\n' });
  git(repo, 'rm', '--quiet', 'gone.md');
  git(repo, 'add', '--all');
  git(repo, 'commit', '--quiet', '--no-verify', '-m', 'second');
  c2 = git(repo, 'rev-parse', 'HEAD').trim();
  // Working tree: a staged new file, an untracked file, ignored ones, a deleted tracked file, and one
  // that only .git/info/exclude ignores.
  writeFiles(repo, {
    'staged.md': '# Staged\n',
    'untracked.md': '# Untracked\n',
    'build.log': 'ignored\n',
    'build/out.md': '# ignored directory\n',
    'info-only.md': '# only info/exclude ignores me\n',
  });
  git(repo, 'add', 'staged.md');
  writeFileSync(join(repo, '.git', 'info', 'exclude'), 'info-only.md\n');
  rmSync(join(repo, 'e.md'));
});

afterAll(() => {
  if (saved === undefined) delete process.env.ATLAS_CACHE;
  else process.env.ATLAS_CACHE = saved;
  tmp.remove();
});

describe('the files of a working tree (0.2 DD-169)', () => {
  it('lists the index and the untracked files no .gitignore ignores, present on disk, in git order', async () => {
    expect((await listWorkspace(repo)).map(f => [f.path, f.tracked, f.link])).toEqual([
      ['.gitignore', true, false],
      ['README.md', true, false],
      ['d.md', true, false],
      ['info-only.md', false, false],
      ['kept.log', true, false],
      ['link.md', true, true],
      ['progress/data/x.tsv', true, false],
      ['staged.md', true, false],
      ['sub/y.tsv', true, false],
      ['untracked.md', false, false],
    ]);
  });

  it('parses each file from the working tree; a link is its target text, never parsed', async () => {
    const ws = await parseWorkspace(repo);
    expect(ws.version).toBe(2);
    expect(ws.head).toBe(c2);
    const by = new Map(ws.files.map(f => [f.path, f]));
    expect(by.get('README.md')).toEqual(parseFile('README.md', '# Readme\n\nchanged\n'));
    expect(by.get('untracked.md')).toEqual(parseFile('untracked.md', '# Untracked\n', false));
    expect(by.get('link.md')).toEqual({ path: 'link.md', blob: blobId(new TextEncoder().encode('README.md')), bytes: 9, tracked: true, kind: 'other' });
    expect(by.get('progress/data/x.tsv')).toMatchObject({ kind: 'tsv', header: ['a', 'b'], rows: [{ line: 2, cells: ['1', '2'] }] });
    expect(by.get('sub/y.tsv')).toMatchObject({ kind: 'other' });
    // The blobs are git's: the tracked files that did not change since the commit have the committed blob.
    expect(by.get('d.md')!.blob).toBe(git(repo, 'rev-parse', `${c2}:d.md`).trim());
  });

  it('takes paths, and content held in memory instead of the working tree', async () => {
    expect((await parseWorkspace(repo, { paths: ['progress/', 'd.md'] })).files.map(f => f.path)).toEqual(['d.md', 'progress/data/x.tsv']);
    const parsed: string[] = [];
    const ws = await parseWorkspace(repo, {
      paths: ['d.md', 'new.md', 'untracked.md'],
      overrides: new Map([['d.md', '# D2\n'], ['new.md', '# New\n'], ['untracked.md', null]]),
      onParse: p => parsed.push(p),
    });
    expect(ws.files.map(f => [f.path, f.tracked, f.kind === 'markdown' ? f.headings[0].text : ''])).toEqual([['d.md', true, 'D2'], ['new.md', false, 'New']]);
    expect(parsed.sort()).toEqual(['d.md', 'new.md']);
  });
});

describe('changed files between two commits', () => {
  it('lists added, modified and deleted paths; a rename is a deletion and an addition', async () => {
    const out: ChangedFiles = await changedFiles(repo, c1, c2);
    expect(out).toEqual({
      from: c1, to: c2,
      files: [
        { path: 'README.md', status: 'modified' },
        { path: 'c.md', status: 'deleted' },
        { path: 'd.md', status: 'added' },
        { path: 'e.md', status: 'added' },
        { path: 'gone.md', status: 'deleted' },
        { path: 'kept.log', status: 'added' },
        { path: 'link.md', status: 'added' },
      ],
    });
    expect((await changedFiles(repo, c2, c2)).files).toEqual([]);
    await expect(changedFiles(repo, 'no-such-commit', c2)).rejects.toThrow(/not a commit: no-such-commit/);
  });
});

describe('npm run parse', () => {
  it('prints the working tree as JSON and writes nothing to the working tree, its index or the repository', async () => {
    // git status may refresh the index itself: take it before the snapshot and after the comparison.
    const status = git(repo, 'status', '--porcelain', '--ignored');
    const before = gitState();
    const run = await parseCommand(['--worktree', repo]);
    expect(run.code).toBe(0);
    const ws = JSON.parse(run.stdout) as ParsedWorkspace;
    expect(ws.files.map(f => f.path)).toContain('untracked.md');
    const out = join(tmp.dir, 'out', 'ws.json');
    mkdirSync(join(tmp.dir, 'out'));
    expect(await parseCommand(['--worktree', repo, '--out', out, 'd.md'])).toEqual({ code: 0, stdout: '', stderr: '' });
    expect((JSON.parse(readFileSync(out, 'utf8')) as ParsedWorkspace).files.map(f => f.path)).toEqual(['d.md']);
    expect(gitState()).toBe(before);
    expect(git(repo, 'status', '--porcelain', '--ignored')).toBe(status);
  });

  it('prints the changed files', async () => {
    const run = await parseCommand(['--worktree', repo, '--changed', c1, c2]);
    expect(run.code).toBe(0);
    expect((JSON.parse(run.stdout) as ChangedFiles).files).toHaveLength(7);
    expect((await parseCommand(['--worktree', repo, '--changed', 'nope', c2])).code).toBe(1);
  });

  it('measures a cold and a warm run, with the two changes in memory', async () => {
    const run = await parseCommand(['--worktree', repo, '--measure', '--cache', join(tmp.dir, 'measure-cache'), '--edit', 'README.md', '--add', 'progress/new.md']);
    expect(run.code).toBe(0);
    const m = JSON.parse(run.stdout);
    expect(m).toMatchObject({ head: c2, files: 10, markdown: 5, tsv: 1, cold: { parsed: 6 }, warm: { parsed: 2, edited: 'README.md', added: 'progress/new.md' } });
    expect(MEASURE_RECORD.startsWith('---\nkind: batch\n')).toBe(true);
    expect(readFileSync(join(repo, 'README.md'), 'utf8')).toBe('# Readme\n\nchanged\n');
  });

  it('measures one change alone: an edit, or an added file (koine/0.3/A02/T00 D2)', async () => {
    const edit = await parseCommand(['--worktree', repo, '--measure', '--cache', join(tmp.dir, 'measure-edit'), '--edit', 'README.md']);
    expect(edit.code).toBe(0);
    expect(JSON.parse(edit.stdout).warm).toMatchObject({ parsed: 1, edited: 'README.md' });
    expect(JSON.parse(edit.stdout).warm).not.toHaveProperty('added');
    const add = await parseCommand(['--worktree', repo, '--measure', '--cache', join(tmp.dir, 'measure-add'), '--add', 'progress/new.md']);
    expect(add.code).toBe(0);
    expect(JSON.parse(add.stdout).warm).toMatchObject({ parsed: 1, added: 'progress/new.md' });
    expect(JSON.parse(add.stdout).warm).not.toHaveProperty('edited');
    expect((await parseCommand(['--worktree', repo, '--measure', '--cache', join(tmp.dir, 'measure-none')])).code).toBe(2);
  });

  it('rejects usage errors and directories that are not a working tree', async () => {
    const code = async (...args: string[]) => (await parseCommand(args)).code;
    expect(await code('--worktree', repo, '--out', join(repo, 'x.json'))).toBe(2);
    // The working tree reached through a symbolic link is still the working tree.
    symlinkSync(repo, join(tmp.dir, 'alias'));
    expect(await code('--worktree', repo, '--out', join(tmp.dir, 'alias', 'x.json'))).toBe(2);
    expect(await code('--worktree', join(tmp.dir, 'alias'), '--out', join(repo, 'no-such-dir', 'x.json'))).toBe(2);
    expect(existsSync(join(repo, 'x.json'))).toBe(false);
    // A dangling link (absolute or relative) to a file still to be written in the working tree.
    symlinkSync(join(repo, 'y.json'), join(tmp.dir, 'dangling.json'));
    symlinkSync(join('koine', 'z.json'), join(tmp.dir, 'dangling-relative.json'));
    expect(await code('--worktree', repo, '--out', join(tmp.dir, 'dangling.json'))).toBe(2);
    expect(await code('--worktree', repo, '--out', join(tmp.dir, 'dangling-relative.json'))).toBe(2);
    expect(existsSync(join(repo, 'y.json'))).toBe(false);
    expect(existsSync(join(repo, 'z.json'))).toBe(false);
    expect(await code('--worktree', repo, '--bogus')).toBe(2);
    expect(await code('--worktree', repo, '--changed', c1)).toBe(2);
    expect(await code('--worktree', repo, '--measure', '--cache', join(tmp.dir, 'cache'), '--edit', 'README.md', '--add', 'n.md')).toBe(2);
    expect(await code('--worktree', repo, '--edit', 'README.md')).toBe(2);
    expect(await code('--worktree', join(repo, 'progress'))).toBe(1);
    expect(await code('--worktree', tmp.dir)).toBe(1);
  });

  it('rejects an --out under a file or through a loop of symbolic links as a usage error that says why', async () => {
    writeFileSync(join(tmp.dir, 'plain.txt'), 'x\n');
    symlinkSync('loop-b', join(tmp.dir, 'loop-a'));
    symlinkSync('loop-a', join(tmp.dir, 'loop-b'));
    const cases: [string, string][] = [
      [join(tmp.dir, 'plain.txt', 'x.json'), 'a component of its path is not a directory'],
      [join(tmp.dir, 'loop-a'), 'its symbolic links lead round in a loop'],
      [join(tmp.dir, 'loop-a', 'x.json'), 'its symbolic links lead round in a loop'],
    ];
    for (const [out, why] of cases) {
      const run = await parseCommand(['--worktree', repo, '--out', out]);
      expect(run, out).toEqual({ code: 2, stdout: '', stderr: expect.stringMatching(new RegExp(`^parse: --out \\S+ cannot be written: ${why}\\nusage: `)) });
    }
  });
});
