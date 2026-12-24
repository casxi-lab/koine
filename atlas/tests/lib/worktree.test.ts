// casxi-build read from a working tree (ReadOptions.worktree, `npm run sync -- --worktree <dir>`),
// against an invented repository and a linked working tree of it that has a modified, a staged new,
// an untracked, an ignored and a deleted file, a symbolic link, a tracked file under a directory
// replaced by a symbolic link, and names git has to quote. The repository has a file system monitor
// configured. The working tree and the repository must look the same before and after a full run.

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, readlinkSync, rmSync, symlinkSync, utimesSync } from 'node:fs';
import { join, relative } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Core } from '../../shared/model.ts';
import { gitArtifacts } from '../../extractor/artifacts.ts';
import { createContext, Snapshot, WorktreeSnapshot } from '../../extractor/lib/context.ts';
import { GitRepo, stdinPathLine } from '../../extractor/lib/git.ts';
import { sync } from '../../extractor/main.ts';
import { gitSync } from './ledger-branch.ts';
import { commitFiles, git, GIT_ENV, initRepo, tempDir, writeFiles } from './temp-repo.ts';

const tmp = tempDir('worktree');
const root = join(tmp.dir, 'repos');
const build = join(root, 'casxi-build');
const wt = join(tmp.dir, 'wt');
const env = { CASXI_REPOS: root };
const QUOTED = '"quoted.txt', BROKEN = 'line\nbreak.txt';
let head = '';
/** gitState() before any test reads the working tree; the last test compares with it. */
let initial: Record<string, unknown> = {};
const cacheBefore = process.env.ATLAS_CACHE;

beforeAll(() => {
  // Keep the invented repository's parses out of the shared parse cache.
  process.env.ATLAS_CACHE = 'off';
  initRepo(build, 'https://github.com/casxi-lab/koine.git');
  commitFiles(build, {
    'README.md': '# koine\n',
    '.gitignore': 'ignored.md\n',
    'plans/a.md': '# a\n\ncommitted\n',
    'docs/b.md': '# b\n',
    'sub/c.md': '# c\n',
    [QUOTED]: 'quoted\n',
    [BROKEN]: 'broken\n',
  }, 'first');
  symlinkSync('README.md', join(build, 'link.md'));
  commitFiles(build, {}, 'link');
  git(build, 'worktree', 'add', '--quiet', '-b', 'work', wt);
  head = git(wt, 'rev-parse', 'HEAD').trim();
  writeFiles(wt, { 'plans/a.md': '# a\n\nin the working tree\n', 'docs/new.md': '# new\n', [QUOTED]: 'changed\n' });
  git(wt, 'add', 'docs/new.md');
  writeFiles(wt, { 'untracked.md': '# untracked\n', 'ignored.md': '# ignored\n' });
  rmSync(join(wt, 'docs/b.md'));
  // sub/c.md reached through a link to a directory outside the working tree: deleted for git.
  rmSync(join(wt, 'sub'), { recursive: true });
  writeFiles(join(tmp.dir, 'outside'), { 'c.md': '# outside\n' });
  symlinkSync(join(tmp.dir, 'outside'), join(wt, 'sub'));
  // Reading the index would start the monitor's daemon (where git has one) unless it is turned off.
  git(build, 'config', 'core.fsmonitor', 'true');
  // A file whose stat no longer matches the index: a command that refreshes the index would write it.
  utimesSync(join(wt, 'README.md'), new Date('2026-11-02T00:00:00Z'), new Date('2026-11-02T00:00:00Z'));
  initial = gitState();
});

afterAll(() => {
  try {
    execFileSync('git', ['fsmonitor--daemon', 'stop'], { cwd: wt, env: GIT_ENV, stdio: 'ignore' });
  } catch {
    // not running, or not supported on this platform
  }
  if (cacheBefore === undefined) delete process.env.ATLAS_CACHE;
  else process.env.ATLAS_CACHE = cacheBefore;
  tmp.remove();
});

const sha256 = (b: Buffer | string) => createHash('sha256').update(b).digest('hex');

/** Every entry under `dir`: a file's SHA-256, a link's target, else its kind (a socket is `other`). */
function files(dir: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const e of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    const full = join(e.parentPath, e.name);
    out[relative(dir, full)] = e.isFile() ? sha256(readFileSync(full)) : e.isSymbolicLink() ? `link ${readlinkSync(full)}` : e.isDirectory() ? 'directory' : 'other';
  }
  return out;
}

/** What git shows of the working tree and the repository (read with GIT_OPTIONAL_LOCKS=0). */
function gitState(): Record<string, unknown> {
  const run = (dir: string, ...args: string[]) => execFileSync('git', ['-c', 'core.fsmonitor=false', ...args], { cwd: dir, env: { ...GIT_ENV, GIT_OPTIONAL_LOCKS: '0' } });
  const index = (dir: string) => readFileSync(run(dir, 'rev-parse', '--path-format=absolute', '--git-path', 'index').toString().trim());
  return {
    status: run(wt, 'status', '--porcelain=v2', '--branch', '-z', '--untracked-files=all').toString(),
    refs: run(build, 'for-each-ref', '--format=%(refname) %(objectname)').toString(),
    heads: [run(wt, 'rev-parse', 'HEAD').toString(), run(build, 'rev-parse', 'HEAD').toString()],
    index: [sha256(index(wt)), sha256(index(build))],
    objects: run(build, 'count-objects', '-v').toString(),
    worktreeFiles: files(wt),
    repositoryFiles: files(build),
  };
}

const hashOf = (text: string) => gitSync(['hash-object', '--stdin'], { env: GIT_ENV, input: text }).trim();

describe('casxi-build read from a working tree', () => {
  it('quotes the paths git hash-object would misread', () => {
    expect(stdinPathLine('plans/a.md')).toBe('plans/a.md');
    expect(stdinPathLine('a "b" \\c')).toBe('a "b" \\c');
    expect(stdinPathLine(QUOTED)).toBe('"\\"quoted.txt"');
    expect(stdinPathLine('a\\b\nc\r')).toBe('"a\\\\b\\nc\\r"');
  });

  it('lists the tracked files at their working-tree versions', async () => {
    const snap = new WorktreeSnapshot(new GitRepo(wt, 'casxi-build'), head);
    try {
      expect(snap.worktree).toBe(true);
      expect(await snap.list()).toEqual([QUOTED, '.gitignore', 'README.md', 'docs/new.md', BROKEN, 'link.md', 'plans/a.md']);
      expect(await snap.listMarkdown()).toEqual(['README.md', 'docs/new.md', 'link.md', 'plans/a.md']);
      expect(await snap.readText('plans/a.md')).toBe('# a\n\nin the working tree\n');
      expect(await snap.readText('docs/new.md')).toBe('# new\n');
      expect(await snap.readText(QUOTED)).toBe('changed\n');
      expect(await snap.readText('link.md')).toBe('README.md');
      for (const gone of ['untracked.md', 'ignored.md', 'docs/b.md', 'sub/c.md']) expect(await snap.readText(gone), gone).toBeUndefined();
      // Blobs name the working-tree contents; unchanged files keep the commit's blob.
      const blob = async (p: string) => (await snap.entry(p))?.blob;
      expect(await blob('plans/a.md')).toBe(hashOf('# a\n\nin the working tree\n'));
      expect(await blob(QUOTED)).toBe(hashOf('changed\n'));
      expect(await blob('docs/new.md')).toBe(hashOf('# new\n'));
      for (const p of ['README.md', 'link.md', BROKEN]) expect(await blob(p), p).toBe(git(build, 'rev-parse', `HEAD:${p}`).trim());
      expect((await snap.entry('link.md'))?.mode).toBe('120000');
      expect(snap.src('plans/a.md', 3)).toEqual({ repo: 'casxi-build', path: 'plans/a.md', sha: head, line: 3 });
    } finally {
      snap.repo.close();
    }
    // The commit itself is read as before.
    const committed = new Snapshot(new GitRepo(build, 'casxi-build'), head);
    expect(committed.worktree).toBe(false);
    expect(await committed.readText('plans/a.md')).toBe('# a\n\ncommitted\n');
    expect(await committed.list()).toContain('docs/b.md');
    committed.repo.close();
  });

  it('opens the context at HEAD with the ref "worktree" and counts the working tree in the artifact checks', async () => {
    const opened = await createContext({ keys: ['casxi-build'], env, worktree: wt });
    const plain = await createContext({ keys: ['casxi-build'], env });
    try {
      expect(opened.diagnostics).toEqual([]);
      const ctx = opened.ctx!;
      expect(ctx.snap).toBeInstanceOf(WorktreeSnapshot);
      expect(ctx.buildHead).toBe(head);
      expect(ctx.infos).toEqual([expect.objectContaining({ key: 'casxi-build', ref: 'worktree', head, owner: 'casxi-lab', name: 'koine' })]);
      const g = gitArtifacts(ctx), p = gitArtifacts(plain.ctx!);
      expect(await g.exists('casxi-build', head, 'docs/new.md')).toBe(true);
      expect(await g.ever('casxi-build', 'docs/new.md')).toBe(true);
      expect(await g.exists('casxi-build', head, 'docs/')).toBe(true);
      expect(await p.exists('casxi-build', head, 'docs/new.md')).toBe(false);
      expect(await p.ever('casxi-build', 'docs/new.md')).toBe(false);
      for (const x of [g, p]) {
        expect(await x.exists('casxi-build', head, 'untracked.md')).toBe(false);
        expect(await x.ever('casxi-build', 'untracked.md')).toBe(false);
        expect(await x.exists('casxi-build', head, 'docs/b.md')).toBe(true);
      }
    } finally {
      opened.close();
      plain.close();
    }
    await expect(createContext({ env, worktree: wt, revs: { 'casxi-build': 'main' } })).rejects.toThrow(/cannot both be read/);
    const missing = await createContext({ keys: ['casxi-build'], env, worktree: join(tmp.dir, 'nowhere') });
    expect(missing.ctx).toBeUndefined();
    expect(missing.diagnostics).toEqual([expect.objectContaining({ level: 'error', code: 'repo-missing' })]);
  });

  it('runs the whole extractor without changing the working tree or the repository', async () => {
    const out = join(tmp.dir, 'out', 'data');
    const spies = [vi.spyOn(console, 'log').mockImplementation(() => {}), vi.spyOn(console, 'warn').mockImplementation(() => {}), vi.spyOn(console, 'error').mockImplementation(() => {})];
    try {
      expect(await sync(['--worktree', wt, '--out', out], env)).toBe(0);
    } finally {
      for (const s of spies) s.mockRestore();
    }
    // Compared with the state before every read of this file (the tests run in order, this one last).
    expect(gitState()).toEqual(initial);
    const manifest = JSON.parse(readFileSync(join(out, 'manifest.json'), 'utf8')) as { buildHead: string; repos: { key: string; ref: string; head: string }[] };
    expect(manifest.buildHead).toBe(head);
    expect(manifest.repos).toEqual([{ key: 'casxi-build', ref: 'worktree', head }]);
    const core = JSON.parse(readFileSync(join(out, 'core.json'), 'utf8')) as Core;
    const docs = core.entities.filter(e => e.kind === 'doc').map(e => e.id);
    expect(docs).toEqual(expect.arrayContaining(['docs/new.md', 'plans/a.md']));
    expect(docs).not.toContain('docs/b.md');
    expect(docs).not.toContain('sub/c.md');
    expect(docs).not.toContain('untracked.md');
    // A file only in the working tree has no history.
    expect(core.diagnostics).toContainEqual(expect.objectContaining({ code: 'timeline-path-unknown', src: expect.objectContaining({ path: 'docs/new.md', sha: head }) }));
  });
});
