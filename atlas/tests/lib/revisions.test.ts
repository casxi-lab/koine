// Repositories read at a named revision (ReadOptions.revs, `npm run sync -- --ref <key>=<rev>`),
// against invented repositories: casxi-build with commits A and B (B adds late.md and is reachable
// only from origin/main), krepi with an origin/main, kalyx with only a local main.

import { cpSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { gitArtifacts } from '../../extractor/artifacts.ts';
import { createContext } from '../../extractor/lib/context.ts';
import { readRepoInfo } from '../../extractor/lib/repos.ts';
import { sync } from '../../extractor/main.ts';
import { commitFiles, git, initRepo, tempDir } from './temp-repo.ts';

const tmp = tempDir('revisions');
const root = join(tmp.dir, 'repos');
const build = join(root, 'casxi-build');
const env = { CASXI_REPOS: root };
let A = '', B = '', K = '';
const cacheBefore = process.env.ATLAS_CACHE;

beforeAll(() => {
  // Keep the invented repositories' parses out of the shared parse cache.
  process.env.ATLAS_CACHE = 'off';
  initRepo(build, 'https://github.com/casxi-lab/koine.git');
  A = commitFiles(build, { 'README.md': '# koine\n', 'plans/a.md': '# a\n' }, 'first');
  git(build, 'tag', '-a', '-m', 'one', 'v1', A);
  git(build, 'branch', 'topic', A);
  git(build, 'checkout', '--quiet', '--detach');
  B = commitFiles(build, { 'late.md': 'late\n' }, 'second');
  git(build, 'update-ref', 'refs/remotes/origin/main', B);
  git(build, 'symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/main');
  git(build, 'checkout', '--quiet', 'main');
  const krepi = join(root, 'krepi');
  initRepo(krepi, 'https://github.com/casxi-lab/krepi.git');
  K = commitFiles(krepi, { 'README.md': '# krepi\n' }, 'krepi');
  git(krepi, 'update-ref', 'refs/remotes/origin/main', K);
  const kalyx = join(root, 'kalyx');
  initRepo(kalyx, 'https://github.com/casxi-lab/kalyx.git');
  commitFiles(kalyx, { 'README.md': '# kalyx\n' }, 'kalyx');
});

afterAll(() => {
  if (cacheBefore === undefined) delete process.env.ATLAS_CACHE;
  else process.env.ATLAS_CACHE = cacheBefore;
  tmp.remove();
});

describe('a repository read at a named revision', () => {
  it('reads a commit, a branch or a tag, and records the name as the ref', async () => {
    for (const rev of [A.slice(0, 8), A, 'topic', 'v1', 'origin/main~1']) {
      const { info, diagnostics, repo } = await readRepoInfo('casxi-build', env, { rev });
      expect(diagnostics, rev).toEqual([]);
      expect(info, rev).toEqual(expect.objectContaining({ key: 'casxi-build', head: A, ref: rev, owner: 'casxi-lab', name: 'koine' }));
      repo?.close();
    }
    const { info } = await readRepoInfo('casxi-build', env);
    expect(info).toEqual(expect.objectContaining({ head: B, ref: 'origin/main' }));
  });

  it('gives no repo-local-main warning when the revision is named', async () => {
    expect((await readRepoInfo('kalyx', env)).diagnostics.map(d => d.code)).toEqual(['repo-local-main']);
    const named = await readRepoInfo('kalyx', env, { rev: 'main' });
    expect(named.diagnostics).toEqual([]);
    expect(named.info?.ref).toBe('main');
  });

  it('reports a revision that does not resolve as an error and leaves the repository out', async () => {
    const missing = await readRepoInfo('krepi', env, { rev: 'no-such-rev' });
    expect(missing.info).toBeUndefined();
    expect(missing.diagnostics).toEqual([expect.objectContaining({ level: 'error', code: 'repo-ref-missing' })]);
    // A tree is not a commit.
    expect((await readRepoInfo('casxi-build', env, { rev: `${A}^{tree}` })).diagnostics.map(d => d.code)).toEqual(['repo-ref-missing']);
    // A repository named by an option but missing is an error too.
    const gone = await readRepoInfo('kosmo', env, { rev: 'main' });
    expect(gone.diagnostics).toEqual([expect.objectContaining({ level: 'error', code: 'repo-missing' })]);
    expect((await readRepoInfo('kosmo', env)).diagnostics).toEqual([expect.objectContaining({ level: 'warning', code: 'repo-missing' })]);
  });

  it('reads the other repositories at origin/main', async () => {
    const { ctx, diagnostics, close } = await createContext({ keys: ['casxi-build', 'krepi'], env, revs: { 'casxi-build': 'topic' } });
    try {
      expect(diagnostics).toEqual([]);
      expect(ctx?.buildHead).toBe(A);
      expect(ctx?.snap.sha).toBe(A);
      expect(await ctx?.snap.list()).toEqual(['README.md', 'plans/a.md']);
      expect(ctx?.infos.map(i => [i.key, i.ref, i.head])).toEqual([['casxi-build', 'topic', A], ['krepi', 'origin/main', K]]);
      expect([...ctx!.pinned!]).toEqual(['casxi-build']);
    } finally {
      close();
    }
    const plain = await createContext({ keys: ['casxi-build'], env });
    expect(plain.ctx?.pinned).toBeUndefined();
    plain.close();
  });

  it('answers "ever in the repository" as if the revision were origin/main', async () => {
    const at = async (repos: string, revs?: Record<string, string>) => {
      const opened = await createContext({ keys: ['casxi-build'], env: { CASXI_REPOS: repos }, ...(revs ? { revs } : {}) });
      try {
        const g = gitArtifacts(opened.ctx!);
        return { late: await g.ever('casxi-build', 'late.md'), plans: await g.ever('casxi-build', 'plans/') };
      } finally {
        opened.close();
      }
    };
    // late.md is only in B, which only origin/main (and origin/HEAD through it) reaches.
    expect(await at(root)).toEqual({ late: true, plans: true });
    const pinnedA = await at(root, { 'casxi-build': A });
    expect(pinnedA).toEqual({ late: false, plans: true });
    // The revision read counts even when only origin/main reaches it.
    expect(await at(root, { 'casxi-build': 'origin/main' })).toEqual({ late: true, plans: true });
    // The same repository with origin/main set to A, read at its default head.
    const copy = join(tmp.dir, 'copy');
    cpSync(root, copy, { recursive: true });
    git(join(copy, 'casxi-build'), 'update-ref', 'refs/remotes/origin/main', A);
    expect(await at(copy)).toEqual(pinnedA);
    expect(await at(copy, { 'casxi-build': A })).toEqual(pinnedA);
  });
});

describe('npm run sync with --ref', () => {
  const quiet = () => [vi.spyOn(console, 'log').mockImplementation(() => {}), vi.spyOn(console, 'warn').mockImplementation(() => {}), vi.spyOn(console, 'error').mockImplementation(() => {})];

  it('writes the bundle of the named revision and records it in the manifest', async () => {
    const spies = quiet();
    const out = join(tmp.dir, 'out-a', 'data');
    try {
      expect(await sync(['--out', out, '--ref', 'casxi-build=v1'], env)).toBe(0);
    } finally {
      for (const s of spies) s.mockRestore();
    }
    const manifest = JSON.parse(readFileSync(join(out, 'manifest.json'), 'utf8')) as { buildHead: string; repos: { key: string; ref: string; head: string }[] };
    expect(manifest.buildHead).toBe(A);
    expect(manifest.repos.filter(r => r.key !== 'kalyx')).toEqual([
      { key: 'casxi-build', ref: 'v1', head: A },
      { key: 'krepi', ref: 'origin/main', head: K },
    ]);
  });

  it('exits 1 when a revision does not resolve, and 2 on a usage error', async () => {
    const spies = quiet();
    try {
      expect(await sync(['--out', join(tmp.dir, 'out-b', 'data'), '--ref', 'krepi=no-such-rev'], env)).toBe(1);
      expect(spies[2]).toHaveBeenCalledWith(expect.stringContaining('repo-ref-missing'));
      expect(await sync(['--out', join(tmp.dir, 'out-c', 'data'), '--ref', 'casxi-build=no-such-rev'], env)).toBe(1);
      expect(await sync(['--ref', 'kyma=main'], env)).toBe(2);
      expect(await sync(['--ref', 'krepi=a', '--ref', 'krepi=b'], env)).toBe(2);
      expect(spies[2]).toHaveBeenLastCalledWith(expect.stringMatching(/krepi is given more than once\nusage: /));
    } finally {
      for (const s of spies) s.mockRestore();
    }
  });
});
