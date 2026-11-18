// Artifacts checked against git (extractor/artifacts.ts) with an invented repository: `files` lists
// the tree of each commit, `changes` the paths each commit changed against its first parent. The
// cases are the ones the verifier found (casxi-atlas-scratch/verify/data.md, data-adrs-records-4
// and regressions); the real-data counterparts are in tests/join/real.test.ts.

import { describe, expect, it } from 'vitest';
import type { Artifact, HistoryRecord, Task } from '../../shared/model.ts';
import { checkRecordArtifacts, checkTaskArtifacts, confirmCandidates, gitArtifacts, type ArtifactGit } from '../../extractor/artifacts.ts';
import { GitRepo } from '../../extractor/lib/git.ts';
import { isRepo, repoDir } from '../../extractor/lib/repos.ts';

function fakeGit(files: Record<string, Record<string, string[]>>, changes: Record<string, string[]> = {}, heads: Record<string, string> = { krepi: 'head' }): ArtifactGit {
  const has = (tree: string[], path: string) => (path.endsWith('/') ? tree.some(f => f.startsWith(path)) : tree.includes(path) || tree.some(f => f.startsWith(`${path}/`)));
  return {
    head: repo => heads[repo],
    changed: async (repo, sha) => (changes[`${repo}@${sha}`] ? new Set(changes[`${repo}@${sha}`]) : undefined),
    exists: async (repo, rev, path) => { const tree = files[repo]?.[rev]; return tree ? has(tree, path) : undefined; },
    ever: async (repo, path) => Object.values(files[repo] ?? {}).some(tree => has(tree, path)) || Object.keys(changes).some(k => k.startsWith(`${repo}@`) && changes[k].includes(path)),
    lastAt: async (repo, path) => Object.entries(files[repo] ?? {}).filter(([rev]) => rev !== 'head').reverse().find(([, tree]) => has(tree, path))?.[0],
  };
}

const rec = (id: string, merges: string[], artifacts: Artifact[]): HistoryRecord => ({
  id: `progress/history/krepi/${id}.md`, kind: 'record', title: id, project: 'krepi', dir: 'krepi', recordKind: 'close', tasks: [], checked: [], progress: {},
  closes: true, prs: [], merges, baseline: [], artifacts, adrs: [], findings: [], resolves: [], amendedBy: [], fromFrontMatter: false, confidence: 'high',
});

describe('artifacts against git', () => {
  it('confirms the candidates a record\'s own merges changed, in every repository for "三仓"', async () => {
    const r = rec('2026-11-05-f00-t02-close', ['krepi@80b53df', 'kosmo@e603a8b'], []);
    const git = fakeGit({}, {
      'krepi@80b53df': ['xtask/src/workflows.rs', 'kernel/Cargo.toml', 'docs/domains/boot-platform/boot/requirements.md'],
      'kosmo@e603a8b': ['xtask/src/workflows.rs', 'xtask/src/main.rs'],
    }, { krepi: 'head', kosmo: 'head' });
    const added = await confirmCandidates([r], new Map([[r.id, [
      { path: 'xtask/src/workflows.rs', repos: ['krepi'], everyRepo: true as const, line: 5 },
      { path: 'kernel/', repos: ['krepi'], line: 6 },
      { path: 'xtask/', repos: ['kosmo'], line: 7 },
      // Relative to a directory the text does not state: the one changed path that ends with it.
      { path: 'boot/requirements.md', repos: ['krepi'], line: 8 },
      // Named in the criterion text, but the merge did not change it: not an artifact.
      { path: 'toolchains.toml', repos: ['krepi'], line: 9 },
    ]]]), git);
    expect(added).toBe(5);
    expect(r.artifacts.map(a => `${a.repo}@${a.sha}:${a.path}${a.role ? ` (${a.role})` : ''}`)).toEqual([
      'krepi@80b53df:xtask/src/workflows.rs', 'kosmo@e603a8b:xtask/src/workflows.rs', 'krepi@80b53df:kernel/', 'kosmo@e603a8b:xtask/',
      'krepi@80b53df:docs/domains/boot-platform/boot/requirements.md (requirements)',
    ]);
  });

  it('checks every record artifact at its commit: pins dropped or moved, relative paths resolved, missing files dropped', async () => {
    const git = fakeGit({
      krepi: {
        a655ec6: ['docs/domains/boot-platform/README.md', 'docs/domains/boot-platform/boot/requirements.md'],
        '71af8f7': ['docs/domains/README.md'],
        '0f2fc85': ['docs/objects/contract.md'],
        '5e3c8d8': ['docs/capabilities/contract.md'],
        old1234: ['tests/kernel_serial.py'],
        head: ['docs/domains/README.md', 'docs/domains/boot-platform/README.md', 'docs/capabilities/contract.md', 'docs/objects/contract.md'],
      },
    }, { 'krepi@a655ec6': ['docs/domains/boot-platform/boot/requirements.md'], 'krepi@5e3c8d8': ['docs/capabilities/contract.md'] });
    const batch = rec('2026-11-08-f02-t00-batch1', ['krepi@a655ec6'], [
      { repo: 'krepi', path: 'docs/domains/boot-platform/README.md', sha: 'a655ec6' },
      // A pin to a commit that does not have the file (a start record's context merge).
      { repo: 'krepi', path: 'docs/domains/boot-platform/README.md', sha: '71af8f7' },
      // Written relative to the domain directory: the merge changed the full path.
      { repo: 'krepi', path: 'boot/requirements.md', sha: 'a655ec6' },
      // Never in the repository ("`src/number/migration.rs` 的 2 例不在分母内").
      { repo: 'krepi', path: 'src/number/migration.rs', sha: 'a655ec6' },
      { repo: 'casxi-cas', path: 'unread/repo.md' },
    ]);
    const close = rec('2026-11-10-f03-t07-close', ['krepi@0f2fc85', 'krepi@5e3c8d8'], [
      { repo: 'krepi', path: 'docs/capabilities/contract.md' },
      // Only at an earlier merge of the record: pinned there.
      { repo: 'krepi', path: 'docs/objects/contract.md' },
      { repo: 'krepi', path: 'capabilities/contract.md' },
    ]);
    const handoff = rec('2026-11-01-m20-t02-tests-handoff', [], [
      { repo: 'krepi', path: 'docs/domains/README.md' },
      // Deleted since: pinned to the last commit that has it.
      { repo: 'krepi', path: 'tests/kernel_serial.py' },
      { repo: 'krepi', path: 'foundation-after-2166/receipt.json' },
    ]);
    const diags = await checkRecordArtifacts([batch, close, handoff], git);
    const show = (r: HistoryRecord) => r.artifacts.map(a => `${a.repo}${a.sha ? `@${a.sha}` : ''}:${a.path}`);
    expect(show(batch)).toEqual(['krepi@a655ec6:docs/domains/boot-platform/README.md', 'krepi@a655ec6:docs/domains/boot-platform/boot/requirements.md', 'casxi-cas:unread/repo.md']);
    // Unpinned files take the record's latest merge that has them; `capabilities/contract.md`
    // resolves to a file the record already lists: one entry.
    expect(show(close)).toEqual(['krepi@5e3c8d8:docs/capabilities/contract.md', 'krepi@0f2fc85:docs/objects/contract.md']);
    expect(show(handoff)).toEqual(['krepi:docs/domains/README.md', 'krepi@old1234:tests/kernel_serial.py']);
    expect(diags.map(d => d.code).sort()).toEqual([
      'artifact-dropped', 'artifact-dropped', 'artifact-path-resolved', 'artifact-path-resolved', 'artifact-pin-dropped', 'artifact-pin-dropped', 'artifact-pinned-last',
      'artifact-repinned',
    ]);
    expect(diags.every(d => d.level === 'info')).toBe(true);
  });

  it('pins an unpinned task artifact to the latest of its merges that has it, else drops it from the task', async () => {
    const git = fakeGit({ krepi: { m1: ['a.md', 'c.md'], m2: ['c.md'], head: ['a.md', 'b.md', 'c.md'] } });
    const t = {
      id: 'krepi/0.1/F03/T07', kind: 'task', artifacts: [
        { repo: 'krepi', path: 'a.md' }, { repo: 'krepi', path: 'b.md' }, { repo: 'krepi', path: 'c.md' }, { repo: 'krepi', path: 'd.md', sha: 'm1' }, { repo: 'kosmo', path: 'e.md' },
      ],
      // The site links by batch number: the last merge is m2.
      batches: [{ n: 2, merges: ['krepi@m2'] }, { n: 1, merges: ['krepi@m1'] }],
    } as unknown as Task;
    const diags = await checkTaskArtifacts([t], git);
    expect(t.artifacts).toEqual([{ repo: 'krepi', path: 'a.md', sha: 'm1' }, { repo: 'krepi', path: 'c.md' }, { repo: 'krepi', path: 'd.md', sha: 'm1' }, { repo: 'kosmo', path: 'e.md' }]);
    expect(diags.map(d => d.code)).toEqual(['task-artifact-repinned', 'task-artifact-dropped']);
  });

  const KREPI = repoDir('krepi');
  it.skipIf(!isRepo(KREPI))('reads git: the files a merge changed, existence at a commit, the last commit with a file', async () => {
    const krepi = new GitRepo(KREPI, 'krepi');
    const head = (await krepi.resolveHead())!.sha;
    const git = gitArtifacts({ build: krepi, buildHead: head, repos: { krepi }, infos: [{ key: 'krepi', head } as never] });
    try {
      // krepi #2 (krepi/0.1/F00/T01) added the workspaces and the cargo alias.
      const changed = await git.changed('krepi', '786f3f4');
      expect(changed).toBeDefined();
      expect([...changed!]).toEqual(expect.arrayContaining(['.cargo/config.toml', 'kernel/Cargo.lock', 'user/Cargo.lock']));
      expect(await git.exists('krepi', '786f3f4', 'kernel/')).toBe(true);
      expect(await git.exists('krepi', '786f3f4', 'kernel/Cargo.lock')).toBe(true);
      expect(await git.exists('krepi', '786f3f4', 'Cargo.lock')).toBe(false);
      expect(await git.exists('krepi', '0000000', 'README.md')).toBeUndefined();
      expect(await git.ever('krepi', 'src/number/migration.rs')).toBe(false);
      expect(await git.lastAt('krepi', 'README.md')).toMatch(/^[0-9a-f]{40}$/);
    } finally {
      krepi.close();
    }
  });
});
