// Artifacts checked against git (extractor/artifacts.ts) with an invented repository: `files` lists
// the tree of each commit, `changes` the paths each commit changed against its first parent. The
// cases are the ones the verifier found (casxi-atlas-scratch/verify/data.md, data-adrs-records-4
// and regressions); the real-data counterparts are in tests/join/real.test.ts. The last two blocks read
// invented repositories (tests/lib/temp-repo.ts): one whose history was rewritten, and one read again and
// again as a session does, whose main goes forward.

import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Artifact, HistoryRecord, Task } from '../../shared/model.ts';
import { checkRecordArtifacts, checkTaskArtifacts, gitArtifacts, type ArtifactGit } from '../../extractor/artifacts.ts';
import { confirmCandidates } from '../../extractor/old-reading/artifacts.ts';
import { GitRepo } from '../../extractor/lib/git.ts';
import { isRepo, repoDir } from '../../extractor/lib/repos.ts';
import { commitFiles, git, initRepo, tempDir } from '../lib/temp-repo.ts';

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
      // In krepi #2's tree, so in the history whatever comes later; `false` is tested on invented repositories.
      expect(await git.ever('krepi', 'kernel/Cargo.lock')).toBe(true);
      expect(await git.lastAt('krepi', 'README.md')).toMatch(/^[0-9a-f]{40}$/);
    } finally {
      krepi.close();
    }
  });
});

// krepi's history rewritten: main restarts from a new root, and the commit the old root was stays in
// the object store on no ref, as in a clone made before the rewrite (a fresh clone does not have it).
// A pin to it must read as a pin to a commit the repository does not have, whatever the clone holds.
describe('pins to commits the head cannot reach', () => {
  const tmp = tempDir('unreachable');
  const dir = join(tmp.dir, 'krepi');
  const MISSING = 'deadbee';
  let old = '', root = '', head = '';
  let repo: GitRepo;
  let git_: ArtifactGit;

  beforeAll(() => {
    initRepo(dir, 'https://github.com/casxi-lab/krepi.git');
    old = commitFiles(dir, { 'AGENTS.md': '# old\n', 'docs/scope.md': '# old\n' }, 'initial');
    git(dir, 'checkout', '--quiet', '--orphan', 'rewritten');
    root = commitFiles(dir, { 'AGENTS.md': '# new\n', 'docs/scope.md': '# new\n', 'NOTES.md': '# notes\n' }, 'initial');
    head = commitFiles(dir, { 'README.md': '# krepi\n' }, 'second');
    git(dir, 'branch', '--quiet', '-f', 'main', 'rewritten');
    git(dir, 'checkout', '--quiet', 'main');
    git(dir, 'branch', '--quiet', '-D', 'rewritten');
    git(dir, 'update-ref', 'refs/remotes/origin/main', head);
    repo = new GitRepo(dir, 'krepi');
    git_ = gitArtifacts({ build: repo, buildHead: head, repos: { krepi: repo }, infos: [{ key: 'krepi', head } as never] });
  });
  afterAll(() => {
    repo.close();
    tmp.remove();
  });

  it('the old root is an object on no ref, and no object has the missing abbreviation', () => {
    expect(git(dir, 'cat-file', '-t', old).trim()).toBe('commit');
    expect(git(dir, 'for-each-ref', '--contains', old)).toBe('');
    expect(() => git(dir, 'rev-parse', '--verify', '--quiet', `${MISSING}^{commit}`)).toThrow();
  });

  it('answers "unknown" for both, and as before for a commit the head reaches', async () => {
    for (const sha of [old, old.slice(0, 7), MISSING]) {
      expect(await git_.exists('krepi', sha, 'AGENTS.md')).toBeUndefined();
      expect(await git_.changed('krepi', sha)).toBeUndefined();
    }
    expect(await git_.exists('krepi', root.slice(0, 7), 'AGENTS.md')).toBe(true);
    expect(await git_.exists('krepi', root, 'README.md')).toBe(false);
    expect([...(await git_.changed('krepi', root))!].sort()).toEqual(['AGENTS.md', 'NOTES.md', 'docs/scope.md']);
  });

  it('drops the pin of a record artifact the same way, and reads the file at the head', async () => {
    const pins = (sha: string): Artifact[] => [{ repo: 'krepi', path: 'AGENTS.md', sha }, { repo: 'krepi', path: 'docs/scope.md', sha }];
    const unreachable = rec('2026-11-03-f00-t00-start', [], pins(old.slice(0, 7)));
    const missing = rec('2026-11-03-f00-t00-copy', [], pins(MISSING));
    const reachable = rec('2026-11-03-f00-t00-reachable', [], pins(root.slice(0, 7)));
    const diags = await checkRecordArtifacts([unreachable, missing, reachable], git_);
    const show = (r: HistoryRecord) => r.artifacts.map(a => `${a.repo}${a.sha ? `@${a.sha}` : ''}:${a.path}`);
    expect(show(unreachable)).toEqual(['krepi:AGENTS.md', 'krepi:docs/scope.md']);
    expect(show(missing)).toEqual(show(unreachable));
    expect(show(reachable)).toEqual([`krepi@${root.slice(0, 7)}:AGENTS.md`, `krepi@${root.slice(0, 7)}:docs/scope.md`]);
    expect(diags.map(d => [d.level, d.code, d.message])).toEqual([
      ...['AGENTS.md', 'docs/scope.md'].map(p => ['info', 'artifact-pin-dropped',
        `progress/history/krepi/2026-11-03-f00-t00-start.md: krepi:${p}: ${old.slice(0, 7)} is not a commit reachable from the krepi head; the pin is dropped`]),
      ...['AGENTS.md', 'docs/scope.md'].map(p => ['info', 'artifact-pin-dropped',
        `progress/history/krepi/2026-11-03-f00-t00-copy.md: krepi:${p}: ${MISSING} is not a commit reachable from the krepi head; the pin is dropped`]),
    ]);
  });

  it('does not confirm a candidate at, or pin a task artifact to, a merge the head cannot reach', async () => {
    const candidate = { path: 'AGENTS.md', repos: ['krepi'], line: 5 };
    const byOld = rec('2026-11-04-f00-t01-close', [`krepi@${old.slice(0, 7)}`], []);
    const byMissing = rec('2026-11-04-f00-t01-copy', [`krepi@${MISSING}`], []);
    const byRoot = rec('2026-11-04-f00-t01-root', [`krepi@${root.slice(0, 7)}`], []);
    const added = await confirmCandidates([byOld, byMissing, byRoot], new Map([byOld, byMissing, byRoot].map(r => [r.id, [candidate]])), git_);
    expect(added).toBe(1);
    expect([byOld.artifacts, byMissing.artifacts]).toEqual([[], []]);
    expect(byRoot.artifacts.map(a => `${a.repo}@${a.sha}:${a.path}`)).toEqual([`krepi@${root.slice(0, 7)}:AGENTS.md`]);
    // NOTES.md is at the first merge only; the last merge is the old root (or a missing commit).
    const task = (last: string) => ({
      id: 'krepi/0.1/F00/T01', kind: 'task', artifacts: [{ repo: 'krepi', path: 'NOTES.md' }],
      batches: [{ n: 1, merges: [`krepi@${root.slice(0, 7)}`] }, { n: 2, merges: [`krepi@${last}`] }],
    } as unknown as Task);
    const tOld = task(old.slice(0, 7)), tMissing = task(MISSING);
    expect(await checkTaskArtifacts([tOld], git_)).toEqual([]);
    expect(await checkTaskArtifacts([tMissing], git_)).toEqual([]);
    expect(tOld.artifacts).toEqual([{ repo: 'krepi', path: 'NOTES.md' }]);
    expect(tMissing.artifacts).toEqual(tOld.artifacts);
  });
});

/**
 * What `ask` gives of `repo` at its commit `head`, as in a run of a session, which makes the checks anew on a reader it keeps
 * (extractor/lib/git.ts `GitRepo.keep`), and the names git was asked for; the reading ends.
 */
async function reading<T>(repo: GitRepo, head: string, ask: (g: ArtifactGit) => Promise<T>): Promise<{ got: T; names: string[] }> {
  const lookup = vi.spyOn(repo, 'lookup');
  try {
    const got = await ask(gitArtifacts({ build: repo, buildHead: head, repos: { krepi: repo }, infos: [{ key: 'krepi', head } as never] }));
    return { got, names: lookup.mock.calls.map(([name]) => name) };
  } finally {
    lookup.mockRestore();
    repo.turn();
  }
}

describe('artifacts checked again as main goes forward', () => {
  const tmp = tempDir('artifacts-again');
  const dir = join(tmp.dir, 'krepi');
  let first = '';
  let repo: GitRepo;

  beforeAll(() => {
    initRepo(dir, 'https://github.com/casxi-lab/krepi.git');
    first = commitFiles(dir, { 'a.md': '1\n', 'docs/b.md': '# b\n' }, 'first');
    commitFiles(dir, { 'c.md': '1\n' }, 'second');
    repo = new GitRepo(dir, 'krepi').keep();
  });
  afterAll(() => {
    repo.close();
    tmp.remove();
  });
  /** A reading of main where it is now. */
  const atMain = <T>(ask: (g: ArtifactGit, head: string) => Promise<T>) => {
    const head = git(dir, 'rev-parse', 'main').trim();
    return reading(repo, head, g => ask(g, head));
  };

  it('asks for the paths of an old commit once, whatever main does', async () => {
    const old = (g: ArtifactGit) => Promise.all(['a.md', 'none.md', 'docs/'].map(p => g.exists('krepi', first, p)));
    const paths = (names: readonly string[]) => names.filter(n => n.includes(':'));
    const one = await atMain(old);
    expect([one.got, paths(one.names)]).toEqual([[true, false, true], ['a.md', 'none.md', 'docs'].map(p => `${first}:${p}`)]);
    commitFiles(dir, { 'a.md': '2\n' }, 'third');
    const two = await atMain(old);
    expect([two.got, paths(two.names)]).toEqual([one.got, []]);
  });
});
