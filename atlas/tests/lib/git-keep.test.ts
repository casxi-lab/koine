// What a reader of a repository keeps between two readings (extractor/lib/git.ts `GitRepo.keep`, lib/kept.ts), on an
// invented repository whose main goes forward by merges, commits of its own, deletions and renames, and is then rewritten:
// a kept reader answers what a new one answers at every head, reads only what a newer head adds, and drops what a reading
// did not use.

import { rmSync } from 'node:fs';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { GitRepo } from '../../extractor/lib/git.ts';
import { Kept } from '../../extractor/lib/kept.ts';
import { commitFiles, git, gitWith, initRepo, tempDir, twinCommits } from './temp-repo.ts';

describe('Kept', () => {
  it('gives what the last reading used, and drops the rest', () => {
    const k = new Kept<number>();
    k.set('a', 1);
    k.set('b', 2);
    k.turn();
    expect([k.get('a'), k.size]).toEqual([1, 2]);
    k.turn();
    expect([k.get('a'), k.get('b'), k.values()]).toEqual([1, undefined, [1]]);
    k.delete('a');
    expect([k.get('a'), k.size]).toEqual([undefined, 0]);
  });

  it('is copied: neither sees what the other sets', () => {
    const k = new Kept<number>();
    k.set('a', 1);
    k.turn();
    k.set('b', 2);
    const copy = k.copy();
    copy.set('a', 3);
    k.set('c', 4);
    expect([k.get('a'), copy.get('a'), copy.get('b'), copy.get('c')]).toEqual([1, 3, 2, undefined]);
    k.clear();
    expect([k.values(), copy.values()]).toEqual([[], [3, 2]]);
  });

  it('holds no more of a reading than it may, and gives what it held before all the same', () => {
    const k = new Kept<number>(2);
    for (const [i, key] of ['a', 'b', 'c'].entries()) k.set(key, i);
    k.set('a', 5);
    expect([k.get('a'), k.get('b'), k.get('c'), k.size]).toEqual([5, 1, undefined, 2]);
    k.turn();
    k.set('c', 2);
    k.set('d', 3);
    expect([k.get('a'), k.size]).toEqual([5, 4]);
    k.set('b', 4);   // not held any more, so not given as it was either
    expect(k.get('b')).toBeUndefined();
    k.turn();
    expect([k.values(), k.copy().values()]).toEqual([[2, 3], [2, 3]]);
  });
});

describe('GitRepo.keep', () => {
  const tmp = tempDir('git-keep');
  const dir = `${tmp.dir}/repo`;
  const head = () => git(dir, 'rev-parse', 'HEAD').trim();
  let n = 0;
  /** A pull request with `files` and the git command `more`, merged into main. */
  const merge = (files: Record<string, string>, ...more: string[]): void => {
    git(dir, 'checkout', '--quiet', '-b', `p${++n}`);
    if (more.length > 0) git(dir, ...more);
    commitFiles(dir, files, `change of #${n}`);
    git(dir, 'checkout', '--quiet', 'main');
    git(dir, 'merge', '--quiet', '--no-ff', '-m', `Merge pull request #${n} from casxi-lab/p${n}`, '-m', `title ${n}`, `p${n}`);
  };
  const PATHS = ['docs/a.md', 'docs/b.md', 'docs/c.md', 'docs', 'plans', 'plans/p.md', 'none.md'];

  /** All the kept readings of `at`, by `repo`. */
  async function read(repo: GitRepo, at: string) {
    return {
      log: await repo.firstParentLog(at), docs: await repo.firstParentLog(at, { paths: ['docs'], fullDiff: true }), bare: await repo.firstParentLog(at, { changes: false }),
      ancestors: [...await repo.ancestors(at)].sort(), lines: (await repo.commitLines(at)).split('\n').sort(),
      last: await Promise.all(PATHS.map(p => repo.lastChange(at, p))), commit: await repo.commit(at), tree: await repo.lsTree(at), text: await repo.readFile(at, 'docs/a.md'),
    };
  }
  /** The kept reader's answers at `at`, which a new reader's equal, with the git commands it ran. */
  async function ran(repo: GitRepo, at: string): Promise<string[][]> {
    const spy = vi.spyOn(repo, 'run');
    const got = await read(repo, at);
    const commands = spy.mock.calls.map(([args]) => args);
    spy.mockRestore();
    repo.turn();
    const plain = new GitRepo(dir, 'casxi-build');
    try {
      expect(got).toEqual(await read(plain, at));
    } finally {
      plain.close();
    }
    return commands;
  }

  const kept = new GitRepo(dir, 'casxi-build').keep();
  beforeAll(() => {
    initRepo(dir, 'https://github.com/casxi-lab/koine.git');
    commitFiles(dir, { 'docs/a.md': '# a\n', 'docs/b.md': '# b\n', 'plans/p.md': '# p\n' }, 'first');
    merge({ 'docs/a.md': '# a\n\n1\n' });
  });
  afterEach(() => vi.restoreAllMocks());
  afterAll(() => {
    kept.close();
    tmp.remove();
  });

  it('answers as a new reader does while main goes forward', async () => {
    await ran(kept, head());
    expect(await ran(kept, head())).toEqual([]);
    const steps: (() => unknown)[] = [
      () => merge({ 'docs/c.md': '# c\n' }),
      () => commitFiles(dir, { 'plans/p.md': '# p\n\non main itself\n' }, 'direct'),
      () => merge({}, 'mv', 'docs/b.md', 'docs/d.md'),
      () => merge({}, 'rm', '--quiet', 'docs/c.md'),
      () => {
        merge({ 'docs/a.md': '# a\n\n2\n' });
        merge({ 'docs/a.md': '# a\n\n1\n' });
      },
      // A pull request that merged main into its branch: the commits of main it holds are main's already.
      () => {
        git(dir, 'checkout', '--quiet', '-b', 'long');
        commitFiles(dir, { 'docs/long.md': '# long\n' }, 'on long');
        git(dir, 'checkout', '--quiet', 'main');
        merge({ 'docs/b.md': '# b again\n' });
        git(dir, 'checkout', '--quiet', 'long');
        git(dir, 'merge', '--quiet', '--no-ff', '-m', "Merge branch 'main' into long", 'main');
        git(dir, 'checkout', '--quiet', 'main');
        git(dir, 'merge', '--quiet', '--no-ff', '-m', 'Merge pull request #90 from casxi-lab/long', 'long');
      },
    ];
    for (const step of steps) {
      const was = head();
      step();
      const commands = await ran(kept, head());
      // What reads the history reads from the last head on, but for the paths changed since (lastChange).
      const whole = commands.filter(c => (c[0] === 'log' || c[0] === 'rev-list') && !c.some(a => a.includes(was)) && !c.includes('--no-walk') && !c.includes('-1'));
      expect(whole).toEqual([]);
    }
  });

  it('tells whether a commit is on the first-parent chain of another', async () => {
    const at = head(), [first, side] = git(dir, 'rev-parse', 'HEAD^1', 'HEAD^2').trim().split('\n');
    expect(await kept.onChain(at, at)).toBe(true);
    expect(await kept.onChain(first, at)).toBe(true);
    expect(await kept.onChain(git(dir, 'rev-list', '--max-parents=0', 'HEAD').trim(), at)).toBe(true);
    // Behind, and reachable only through a merge's second parent.
    expect(await kept.onChain(at, first)).toBe(false);
    expect(await kept.onChain(side, at)).toBe(false);
    expect(await kept.onChain('f'.repeat(40), at)).toBe(false);
  });

  it('reads everything of a head that is not ahead of the last one; a fork goes on apart', async () => {
    const was = head();
    await ran(kept, was);
    const fork = kept.fork();
    git(dir, 'reset', '--quiet', '--hard', 'HEAD~2');
    merge({ 'docs/other.md': '# other\n' });
    const commands = await ran(kept, head());
    expect(commands).toContainEqual(['rev-list', '--end-of-options', head()]);
    expect(await ran(fork, was)).toEqual([]);
    fork.close();
  });

  it('looks at the repository anew after a turn: one cloned again at its path, a short SHA two commits have since', async () => {
    const from = `${tmp.dir}/from`, clone = `${tmp.dir}/clone`;
    const cloned = () => git(tmp.dir, 'clone', '--quiet', '--no-checkout', from, clone);
    initRepo(from, 'https://github.com/casxi-lab/krepi.git');
    commitFiles(from, { 'a.md': '1\n' }, 'one');
    cloned();
    const repo = new GitRepo(clone, 'krepi').keep();
    /** What the two children give at the head: the type of the commit by its short SHA, and the text of its file. */
    const at = async () => {
      const sha = (await repo.resolveHead())!.sha;
      return [(await repo.lookup(`${sha.slice(0, 12)}^{commit}`))?.type, await repo.readFile(sha, 'a.md')];
    };
    try {
      expect(await at()).toEqual(['commit', '1\n']);
      repo.turn();
      commitFiles(from, { 'a.md': '2\n' }, 'two');
      rmSync(clone, { recursive: true });
      cloned();
      expect(await at()).toEqual(['commit', '2\n']);

      const { short, texts: [one, two] } = twinCommits(git(clone, 'rev-parse', 'origin/main^{tree}').trim());
      const write = (text: string) => gitWith(text, clone, 'hash-object', '-w', '-t', 'commit', '--stdin');
      const first = write(one);
      expect((await repo.lookup(`${short}^{commit}`))?.sha).toBe(first);
      repo.turn();
      write(two);
      expect(await repo.lookup(`${short}^{commit}`)).toBeUndefined();
    } finally {
      repo.close();
    }
  });

  it('keeps no text read once, and drops what a reading did not use', async () => {
    const repo = new GitRepo(dir, 'casxi-build').keep();
    const objects = vi.spyOn(repo, 'readObject');
    const blob = git(dir, 'rev-parse', 'HEAD:docs/a.md').trim();
    try {
      for (const once of [true, true, false, false]) expect(await repo.readBlob(blob, once)).toBe('# a\n\n1\n');
      expect(objects).toHaveBeenCalledTimes(3);
      repo.turn();
      await repo.readBlob(blob);
      expect(objects).toHaveBeenCalledTimes(3);
      repo.turn();
      repo.turn();
      await repo.readBlob(blob);
      expect(objects).toHaveBeenCalledTimes(4);
      // A name that can come to mean something else is asked again.
      await repo.readBlob('HEAD:docs/a.md');
      await repo.readBlob('HEAD:docs/a.md');
      expect(objects).toHaveBeenCalledTimes(6);
    } finally {
      repo.close();
    }
  });

  it('runs a command once for all who ask for its answer while it runs', async () => {
    const repo = new GitRepo(dir, 'casxi-build').keep(), paths = ['docs/a.md', 'docs/b.md', 'plans/p.md', 'none.md'];
    try {
      const last = await Promise.all(paths.map(p => repo.lastChange(head(), p)));
      repo.turn();
      merge({ 'docs/new.md': 'x\n' });
      const at = head(), run = vi.spyOn(repo, 'run');
      expect(await Promise.all(paths.map(p => repo.lastChange(at, p)))).toEqual(last);
      expect(run.mock.calls.map(([args]) => args[0])).toEqual(['rev-list', 'log']);
      // One that failed is asked again.
      for (const _ of [1, 2]) expect(await Promise.all([1, 2].map(() => repo.fixed(['cat-file', '-p', '0'.repeat(40)])))).toEqual([undefined, undefined]);
      expect(run).toHaveBeenCalledTimes(4);
    } finally {
      repo.close();
    }
  });
});

describe('GitRepo.typeAt', () => {
  const tmp = tempDir('git-places'), from = `${tmp.dir}/from`, clone = `${tmp.dir}/clone`;
  const PATHS = ['a.md', 'docs', 'docs/b.md', 'none.md', 'docs/none'], TYPES = ['blob', 'tree', 'blob', undefined, undefined];
  let one = '';
  beforeAll(() => {
    initRepo(from, 'https://github.com/casxi-lab/krepi.git');
    one = commitFiles(from, { 'a.md': '1\n', 'docs/b.md': '# b\n' }, 'one');
    git(tmp.dir, 'clone', '--quiet', '--no-checkout', from, clone);
  });
  afterEach(() => vi.restoreAllMocks());
  afterAll(() => tmp.remove());

  /** What is at `paths` of `commit`, in a reading of the history of `head`, and the paths git was asked for; the reading ends. */
  async function reading(repo: GitRepo, commit: string, head: string, paths = PATHS) {
    const lookup = vi.spyOn(repo, 'lookup');
    await repo.ancestors(head);
    const types = await Promise.all(paths.map(p => repo.typeAt(commit, p)));
    const asked = lookup.mock.calls.map(([name]) => name.slice(name.indexOf(':') + 1));
    lookup.mockRestore();
    repo.turn();
    return { types, asked };
  }

  it('asks for a path of a commit once, one that is not there too, and drops what a reading does not use', async () => {
    const repo = new GitRepo(clone, 'krepi').keep(), plain = new GitRepo(clone, 'krepi');
    try {
      expect(await reading(repo, one, one)).toEqual({ types: TYPES, asked: PATHS });
      expect(await reading(repo, one, one)).toEqual({ types: TYPES, asked: [] });
      expect((await repo.stores(new Set())).places).toEqual({ count: PATHS.length, bytes: expect.any(Number) });
      const fork = repo.fork();
      expect(await reading(fork, one, one)).toEqual({ types: TYPES, asked: [] });
      fork.close();
      repo.turn();
      expect(await reading(repo, one, one)).toEqual({ types: TYPES, asked: PATHS });
      // A reader that keeps nothing asks each time.
      for (const _ of [1, 2]) expect(await reading(plain, one, one)).toEqual({ types: TYPES, asked: PATHS });
    } finally {
      repo.close();
      plain.close();
    }
  });

  it('keeps nothing of a commit that is not here: it may be fetched later', async () => {
    const two = commitFiles(from, { 'b.md': '2\n' }, 'two');
    const repo = new GitRepo(clone, 'krepi').keep(), paths = ['b.md', 'none.md'];
    try {
      for (const _ of [1, 2]) expect(await reading(repo, two, one, paths)).toEqual({ types: [undefined, undefined], asked: paths });
      git(clone, 'fetch', '--quiet', 'origin');
      // Here now, but in no history that was read: what is there is kept, what is not there is asked again.
      expect(await reading(repo, two, one, paths)).toEqual({ types: ['blob', undefined], asked: paths });
      expect(await reading(repo, two, two, paths)).toEqual({ types: ['blob', undefined], asked: ['none.md'] });
      expect(await reading(repo, two, two, paths)).toEqual({ types: ['blob', undefined], asked: [] });
    } finally {
      repo.close();
    }
  });

  it('answers right past the most it keeps, asking for the rest each time', async () => {
    const repo = new GitRepo(clone, 'krepi').keep(2);
    try {
      expect(await reading(repo, one, one)).toEqual({ types: TYPES, asked: PATHS });
      for (const _ of [1, 2]) expect(await reading(repo, one, one)).toEqual({ types: TYPES, asked: PATHS.slice(2) });
      expect((await repo.stores(new Set())).places.count).toBe(2);
    } finally {
      repo.close();
    }
  });

  it('asks each time for a path git reads in a way of its own', async () => {
    const repo = new GitRepo(clone, 'krepi').keep(), paths = ['', 'docs/', 'docs//', 'a.md/', 'docs/../a.md', 'a.md\u0001', 'x-g1a2b3c4'];
    try {
      for (const _ of [1, 2]) expect(await reading(repo, one, one, paths)).toEqual({ types: ['tree', 'tree', ...paths.slice(2).map(() => undefined)], asked: paths });
    } finally {
      repo.close();
    }
  });
});
