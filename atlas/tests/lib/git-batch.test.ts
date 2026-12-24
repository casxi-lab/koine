// What a run asks git of a thousand commits, answered without a process for each, against the command that answers
// for one commit, on an invented repository (temp-repo.ts):
// - GitRepo.lookup (`cat-file --batch-check`) against `rev-parse` (resolveRef) and readObject;
// - GitRepo.ancestors (`rev-list`) against `merge-base --is-ancestor`;
// - filesAlong (lib/history.ts), the files at each commit from the log's changes, against `ls-tree`.

import { rmSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GitRepo } from '../../extractor/lib/git.ts';
import { filesAlong } from '../../extractor/lib/history.ts';
import { commitFiles, git, initRepo, tempDir } from './temp-repo.ts';

const tmp = tempDir('git-batch');
const dir = join(tmp.dir, 'repo');
const repo = new GitRepo(dir);
/** A commit of a branch never merged into main. */
let unmerged = '';

beforeAll(() => {
  initRepo(dir, 'https://github.com/casxi-lab/koine.git');
  const long = Array.from({ length: 20 }, (_, i) => `line ${i}\n`).join('');
  const drop = (...paths: string[]) => { for (const p of paths) rmSync(join(dir, p), { recursive: true }); };
  const gitlink = (path: string) => {
    git(dir, 'update-index', '--add', '--cacheinfo', `160000,${'1'.repeat(40)},${path}`);
    git(dir, 'commit', '--quiet', '--no-verify', '-m', `gitlink ${path}`);
  };
  symlinkSync('a.md', join(dir, 'link'));
  const root = commitFiles(dir, { 'a.md': long, 'dir/b.md': '# b\n', 'dir/文 1.md': '# c\n' }, 'root, with a symbolic link');
  drop('a.md');
  commitFiles(dir, { 'c.md': long }, 'a renamed to c');
  drop('dir');
  commitFiles(dir, { dir: 'a file where a directory was\n', 'a.md': 'another a\n' }, 'dir a file, a back');
  gitlink('sub');
  gitlink('a.md');
  commitFiles(dir, { sub: 'a file where a gitlink was\n' }, 'both gitlinks files');
  git(dir, 'checkout', '--quiet', '-b', 'side');
  drop('dir');
  commitFiles(dir, { 'dir/b.md': '# b again\n' }, 'dir a directory again');
  commitFiles(dir, { 'side.md': '# side\n' }, 'side');
  git(dir, 'checkout', '--quiet', 'main');
  commitFiles(dir, { 'main.md': '# main\n', 'c.md': `${long}one more\n` }, 'main');
  git(dir, 'merge', '--quiet', '--no-ff', '-m', 'merge side', 'side');
  drop('link', 'side.md');
  commitFiles(dir, {}, 'link and side deleted');
  git(dir, 'checkout', '--quiet', '-b', 'unmerged', root);
  unmerged = commitFiles(dir, { 'x.md': '# x\n' }, 'unmerged');
  git(dir, 'checkout', '--quiet', 'main');
});

afterAll(() => {
  repo.close();
  tmp.remove();
});

describe('GitRepo.lookup', () => {
  it('names the commit rev-parse names, or none', async () => {
    const head = git(dir, 'rev-parse', 'main').trim();
    const object = (spec: string) => git(dir, 'rev-parse', spec).trim();
    const revs = ['main', 'side', 'main~2', head, head.slice(0, 7), unmerged, 'none', 'f'.repeat(7), 'f'.repeat(40), object('main^{tree}'), object('main:a.md')];
    const [looked, parsed] = await Promise.all([Promise.all(revs.map(r => repo.lookup(`${r}^{commit}`))), Promise.all(revs.map(r => repo.resolveRef(r)))]);
    expect(looked.map(o => o?.sha)).toEqual(parsed);
    expect(parsed.map(sha => sha !== undefined)).toEqual([true, true, true, true, true, true, false, false, false, false, false]);
    expect(looked[0]).toEqual({ sha: head, type: 'commit' });
  });

  it('gives the type readObject gives of a path of a commit, and of a text held in memory', async () => {
    const specs = ['main:a.md', 'main:dir', 'main:dir/b.md', 'main:dir/none.md', 'main~1:link', 'main:link', 'none:a.md'];
    const types = await Promise.all(specs.map(async s => (await repo.lookup(s))?.type));
    expect(types).toEqual(await Promise.all(specs.map(async s => (await repo.readObject(s))?.type)));
    expect(types).toEqual(['blob', 'tree', 'blob', undefined, 'blob', undefined, undefined]);
    const held = await repo.remember('held in memory\n');
    expect(await repo.lookup(held)).toEqual({ sha: held, type: 'blob' });
  });
});

describe('GitRepo.ancestors', () => {
  it('holds the commits merge-base --is-ancestor says the head contains, merged ones and the head included', async () => {
    const head = git(dir, 'rev-parse', 'main').trim();
    const all = git(dir, 'rev-list', '--all').trim().split('\n');
    const reached = await repo.ancestors(head);
    const contained = await Promise.all(all.map(async c => (await repo.tryRun(['merge-base', '--is-ancestor', c, head])) !== undefined));
    expect(all.map(c => reached.has(c))).toEqual(contained);
    expect([reached.has(head), reached.has(unmerged), reached.size]).toEqual([true, false, all.length - 1]);
  });
});

describe('filesAlong', () => {
  it('gives the files ls-tree lists at every commit: renames, a path back, a file for a directory, gitlinks, a merge', async () => {
    const log = await repo.firstParentLog('main');
    const along = filesAlong(log);
    const trees = await Promise.all(log.map(async c => (await repo.lsTree(c.sha)).map(e => e.path).sort()));
    const paths = [...new Set([...trees.flat(), 'sub', 'none.md'])];
    expect(log.map((_, i) => paths.filter(p => along(i).has(p)).sort())).toEqual(trees);
    // The history has what the test is about.
    expect(new Set(log.flatMap(c => c.changes.map(x => x.status)))).toEqual(new Set(['A', 'D', 'M', 'R', 'T']));
    expect(trees[0]).toEqual(['a.md', 'dir/b.md', 'dir/文 1.md', 'link']);
    expect(log.flatMap(c => c.changes.filter(x => x.mode === '160000').map(x => x.path))).toEqual(['sub', 'a.md']);
  });
});
