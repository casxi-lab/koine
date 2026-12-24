import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { createContext, diag, emptyPart, mergeParts, parseCtx, Snapshot, sourceRef } from '../../extractor/lib/context.ts';
import { GitRepo } from '../../extractor/lib/git.ts';
import { blobUrl, isRepo, parseRemoteUrl, readRepoInfo, repoDir, reposRoot } from '../../extractor/lib/repos.ts';

describe('repository locations', () => {
  it('follows CASXI_REPOS, then REPOSITORY_ROOT, then HOME', () => {
    expect(reposRoot({ CASXI_REPOS: '/x/repos', REPOSITORY_ROOT: '/r', HOME: '/h' })).toBe('/x/repos');
    expect(reposRoot({ REPOSITORY_ROOT: '/r', HOME: '/h' })).toBe(join('/r', 'projects', 'calculator', 'repos'));
    expect(reposRoot({ HOME: '/h' })).toBe(join('/h', 'Documents', 'Repository', 'projects', 'calculator', 'repos'));
    expect(repoDir('krepi', { CASXI_REPOS: '/x' })).toBe(join('/x', 'krepi'));
  });

  it('parses GitHub remotes', () => {
    expect(parseRemoteUrl('https://github.com/erthoaers/casxi-build.git')).toEqual({ owner: 'erthoaers', name: 'casxi-build' });
    expect(parseRemoteUrl('https://github.com/casxi-lab/krepi')).toEqual({ owner: 'casxi-lab', name: 'krepi' });
    expect(parseRemoteUrl('git@github.com:casxi-lab/kyto.git')).toEqual({ owner: 'casxi-lab', name: 'kyto' });
    expect(parseRemoteUrl('ssh://git@github.com/casxi-lab/kalyx.git')).toEqual({ owner: 'casxi-lab', name: 'kalyx' });
    expect(parseRemoteUrl('/local/path/repo')).toBeUndefined();
  });

  it('builds GitHub URLs', () => {
    const info = { url: 'https://github.com/erthoaers/casxi-build' };
    expect(blobUrl(info, 'abc', 'plans/kyto.md', 3, 5)).toBe('https://github.com/erthoaers/casxi-build/blob/abc/plans/kyto.md?plain=1#L3-L5');
    expect(blobUrl(info, 'abc', 'scripts/x.py', 3)).toBe('https://github.com/erthoaers/casxi-build/blob/abc/scripts/x.py#L3');
    expect(blobUrl(info, 'abc', 'plans/kyto.md')).toBe('https://github.com/erthoaers/casxi-build/blob/abc/plans/kyto.md');
  });

  it('turns a missing repository into a diagnostic', async () => {
    const env = { CASXI_REPOS: join(repoDir('casxi-build'), 'no-such-dir-for-atlas') };
    const build = await readRepoInfo('casxi-build', env);
    expect(build.info).toBeUndefined();
    expect(build.diagnostics).toEqual([expect.objectContaining({ level: 'error', code: 'repo-missing' })]);
    const kyto = await readRepoInfo('kyto', env);
    expect(kyto.diagnostics[0]).toEqual(expect.objectContaining({ level: 'warning', code: 'repo-missing' }));
    const opened = await createContext({ keys: ['kyto'], env });
    expect(opened.ctx).toBeUndefined();
    expect(opened.diagnostics.map(d => d.code)).toEqual(['repo-missing', 'repo-missing']);
    opened.close();
  });
});

describe('parser context helpers', () => {
  it('builds SourceRefs, parts and diagnostics', () => {
    const ctx = parseCtx('f'.repeat(40));
    expect(ctx.src('plans/kyto-0.1.md', 25, 30, '里程碑')).toEqual({ repo: 'casxi-build', path: 'plans/kyto-0.1.md', sha: 'f'.repeat(40), line: 25, endLine: 30, anchor: '里程碑' });
    expect(ctx.src('plans/kyto-0.1.md')).toEqual({ repo: 'casxi-build', path: 'plans/kyto-0.1.md', sha: 'f'.repeat(40) });
    expect(sourceRef('krepi', 'a', 'README.md', 4, 4)).toEqual({ repo: 'krepi', path: 'README.md', sha: 'a', line: 4 });
    const d = diag('warning', 'table-header-drift', 'x', ctx.src('a.md', 1));
    expect(d).toEqual({ level: 'warning', code: 'table-header-drift', message: 'x', src: { repo: 'casxi-build', path: 'a.md', sha: 'f'.repeat(40), line: 1 } });
    const merged = mergeParts(
      { entities: [], edges: [{ from: 'a', to: 'b', kind: 'depends', structured: true }], diagnostics: [d] },
      emptyPart(),
      { entities: [], edges: [], diagnostics: [diag('info', 'c', 'm')] },
    );
    expect(merged.edges).toHaveLength(1);
    expect(merged.diagnostics.map(x => x.code)).toEqual(['table-header-drift', 'c']);
  });
});

const BUILD_DIR = repoDir('casxi-build');

describe.skipIf(!isRepo(BUILD_DIR))('real repositories', () => {
  it('reads RepoInfo of casxi-build at origin/main', async () => {
    const { info, diagnostics, repo } = await readRepoInfo('casxi-build');
    expect(diagnostics).toEqual([]);
    expect(info).toEqual(expect.objectContaining({ key: 'casxi-build', owner: 'casxi-lab', name: 'koine', ref: 'origin/main', url: 'https://github.com/casxi-lab/koine' }));
    expect(info?.head).toMatch(/^[0-9a-f]{40}$/);
    // git writes UTC as Z (a merge commit GitHub makes) or as +00:00, by its version
    expect(info?.headTime).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})$/);
    repo?.close();
  });

  it('lists Markdown at a commit like check-docs.py', async () => {
    const repo = new GitRepo(BUILD_DIR, 'casxi-build');
    const snap = new Snapshot(repo, 'c7bdb985e364e31b0faf4fe334e566c271d4307e');
    const md = await snap.listMarkdown();
    expect(md).toHaveLength(699);
    expect(md).toContain('plans/kyto-0.1.md');
    expect(await snap.listMarkdown('docs/decisions/')).toContain('docs/decisions/0036-kyma-into-kyto-and-hil.md');
    expect((await snap.readText('plans/kyto-0.1.md'))?.startsWith('# kyto 0.1 阶段里程碑')).toBe(true);
    expect(await snap.readText('plans/none.md')).toBeUndefined();
    expect((await snap.entry('plans/kyto-0.1.md'))?.blob).toMatch(/^[0-9a-f]{40}$/);
    expect(snap.src('plans/kyto-0.1.md', 3)).toEqual({ repo: 'casxi-build', path: 'plans/kyto-0.1.md', sha: 'c7bdb985e364e31b0faf4fe334e566c271d4307e', line: 3 });
    repo.close();
  });

  it('creates the extract context', async () => {
    const { ctx, diagnostics, close } = await createContext({ keys: ['casxi-build', 'kyto'] });
    try {
      expect(diagnostics.filter(d => d.level === 'error')).toEqual([]);
      expect(ctx?.buildHead).toMatch(/^[0-9a-f]{40}$/);
      expect(ctx?.infos.map(i => i.key)).toEqual(isRepo(repoDir('kyto')) ? ['casxi-build', 'kyto'] : ['casxi-build']);
      expect(ctx?.src('README.md')).toEqual({ repo: 'casxi-build', path: 'README.md', sha: ctx?.buildHead });
      expect(await ctx?.snap.readText('README.md')).toBeTruthy();
    } finally {
      close();
    }
  });
});
