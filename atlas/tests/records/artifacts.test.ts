// Artifacts checked against git (extractor/artifacts.ts) with an invented repository: `files` lists
// the tree of each commit, `changes` the paths each commit changed against its first parent. The
// cases are the ones the verifier found (casxi-atlas-scratch/verify/data.md, data-adrs-records-4
// and regressions); the real-data counterparts are in tests/join/real.test.ts. The last blocks read
// invented repositories (tests/lib/temp-repo.ts): one whose history was rewritten, one read again and
// again as a session does, whose main goes forward, and one with all the ways to write a path and a commit.

import { execFileSync } from 'node:child_process';
import { symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Artifact, HistoryRecord, Task } from '../../shared/model.ts';
import { mostNames } from '../../ci/incremental.ts';
import { checkRecordArtifacts, checkTaskArtifacts, gitArtifacts, type ArtifactGit } from '../../extractor/artifacts.ts';
import { confirmCandidates } from '../../extractor/old-reading/artifacts.ts';
import { GitRepo } from '../../extractor/lib/git.ts';
import { isRepo, repoDir } from '../../extractor/lib/repos.ts';
import { commitFiles, git, GIT_ENV, gitWith, initRepo, tempDir, twinCommits } from '../lib/temp-repo.ts';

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
async function reading<T>(repo: GitRepo, head: string, ask: (g: ArtifactGit) => Promise<T>): Promise<{ got: T; names: string[]; within: (records: number) => boolean }> {
  const lookup = vi.spyOn(repo, 'lookup');
  try {
    const got = await ask(gitArtifacts({ build: repo, buildHead: head, repos: { krepi: repo }, infos: [{ key: 'krepi', head } as never] }));
    const names = lookup.mock.calls.map(([name]) => name), asked = { repositories: 1, ...repo.asked };
    // Whether a step that brings so many records may ask for that many names (ci/incremental.ts).
    return { got, names, within: read => asked.names <= mostNames({ git: asked, leaves: { 'front-matter': { read, reused: 0, unkept: 0, ms: 0 } } }) };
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
    expect(await atMain(old)).toMatchObject({ got: [true, false, true], names: ['a.md', 'none.md', 'docs'].map(p => `${first}:${p}`) });
    commitFiles(dir, { 'a.md': '2\n' }, 'third');
    expect(await atMain(old)).toMatchObject({ got: [true, false, true], names: [] });
  });

  /** A record that lists `paths` at `commit`, or without one. */
  const listing = (id: string, paths: readonly string[], commit?: string) => rec(id, [], paths.map(path => ({ repo: 'krepi', path, ...(commit !== undefined ? { sha: commit.slice(0, 8) } : {}) })));

  it('asks for no name again, and of a new record only for what it brings', async () => {
    const check = (...records: HistoryRecord[]) => atMain(async g => {
      await checkRecordArtifacts(records, g);
      return records.map(r => r.artifacts.length);
    });
    const old = () => [listing('2026-12-01-old', ['a.md', 'docs/b.md'], first), listing('2026-12-01-head', ['c.md'])];
    expect((await check(...old())).got).toEqual([2, 1]);
    expect(await check(...old())).toMatchObject({ got: [2, 1], names: [] });
    expect(await check(...old(), listing('2026-12-02-new', ['a.md', 'docs/'], first))).toMatchObject({ got: [2, 1, 2], names: [`${first}:docs`] });
  });

  it('sees a path go from the head and come back, without asking', async () => {
    const there = () => atMain((g, head) => Promise.all(['c.md', 'docs', 'docs/'].map(p => g.exists('krepi', head, p))));
    expect(await there()).toMatchObject({ got: [true, true, true], names: [] });
    git(dir, 'rm', '-r', '--quiet', 'c.md', 'docs');
    commitFiles(dir, {}, 'gone');
    expect(await there()).toMatchObject({ got: [false, false, false], names: [] });
    commitFiles(dir, { 'c.md': '1\n', 'docs/b.md': '# b\n' }, 'back');
    expect(await there()).toMatchObject({ got: [true, true, true], names: [] });
  });

  it('asks for a commit that is not there until the head reaches it', async () => {
    const other = join(tmp.dir, 'other');
    git(tmp.dir, 'clone', '--quiet', dir, other);
    const late = commitFiles(other, { 'late.md': '1\n' }, 'late');
    commitFiles(other, { 'late.md': '2\n' }, 'later');
    const at = () => atMain(g => Promise.all(['late.md', 'none.md'].map(p => g.exists('krepi', late, p))));
    const missing = { got: [undefined, undefined], names: [`${late}^{commit}`] };
    for (const _ of [1, 2]) expect(await at()).toMatchObject(missing);
    git(dir, 'fetch', '--quiet', other, 'main');
    expect(await at()).toMatchObject(missing);
    git(dir, 'merge', '--quiet', '--ff-only', 'FETCH_HEAD');
    expect(await at()).toMatchObject({ got: [true, false], names: [`${late}:late.md`, `${late}:none.md`] });
    expect(await at()).toMatchObject({ got: [true, false], names: [] });
  });

  it('stays within what a step may ask when it brings many records, and does not when it asks for the old names again', async () => {
    const files = (name: string, n: number) => Array.from({ length: n }, (_, i) => `${name}/${i}.md`);
    const old = files('old', 200), added = [1, 2, 3, 4, 5].map(n => files(`new${n}`, 20));
    const at = commitFiles(dir, Object.fromEntries([...old, ...added.flat()].map(p => [p, `${p}\n`])), 'many files');
    commitFiles(dir, { 'a.md': '3\n' }, 'after them');
    const was = () => [listing('2026-12-03-old', old, at)], now = () => [...was(), ...added.map((paths, i) => listing(`2026-12-04-new${i}`, paths, at))];
    await atMain(g => checkRecordArtifacts(was(), g));
    const step = await atMain(g => checkRecordArtifacts(now(), g));
    expect([step.names.length, step.within(5)]).toEqual([100, true]);
    // The same step by a reader that has kept nothing.
    repo.close();
    repo = new GitRepo(dir, 'krepi').keep();
    const again = await atMain(g => checkRecordArtifacts(now(), g));
    expect([again.names.length, again.within(5)]).toEqual([300, false]);
  });
});

// What is answered from the lists of a head (extractor/lib/git.ts `commitNamed`, `typeAtHead`) or was kept (`typeAt`), against
// what git says of the same names.
describe('the answers of git for every way to write a name', () => {
  const tmp = tempDir('as-git');
  const dir = join(tmp.dir, 'krepi');
  let repo: GitRepo;
  /** `head` reaches `first`, `old` and one of the twins, whose SHAs begin with `short`; `both` is ahead of it and reaches the other too; `side` is of a branch. */
  let first = '', old = '', head = '', both = '', side = '', twin = '', short = '';

  beforeAll(() => {
    initRepo(dir, 'https://github.com/casxi-lab/krepi.git');
    symlinkSync('a.md', join(dir, 'link'));
    symlinkSync('dir', join(dir, 'dlink'));
    first = commitFiles(dir, { 'a.md': 'a\n', 'dir/b.md': 'b\n', 'dir/sub/c.md': 'c\n', '文 1.md': 'd\n', 'a:b': 'e\n', 'q{0}': 'f\n', 'x-g1a2b3c4': 'g\n' }, 'first');
    for (const path of ['subs/one', 'gone']) git(dir, 'update-index', '--add', '--cacheinfo', `160000,${'1'.repeat(40)},${path}`);
    git(dir, 'commit', '--quiet', '--no-verify', '-m', 'submodules, one alone in its folder');
    const commit = (tree: string, message: string, ...parents: string[]) => git(dir, 'commit-tree', tree, '-m', message, ...parents.flatMap(p => ['-p', p])).trim();
    // A folder with nothing in it, which git makes only of a tree written by hand.
    const lines = `${git(dir, 'ls-tree', 'HEAD')}040000 tree ${gitWith('', dir, 'hash-object', '-t', 'tree', '-w', '--stdin')}\tempty\n`;
    const tree = gitWith(lines, dir, 'mktree'), without = gitWith(lines.replace(/^.*\ta\.md\n/m, ''), dir, 'mktree');
    old = commit(tree, 'an empty folder', 'HEAD');
    const twins = twinCommits(tree);
    const [one, two] = twins.texts.map(text => gitWith(text, dir, 'hash-object', '-w', '-t', 'commit', '--stdin'));
    [short, twin] = [twins.short, one];
    head = commit(without, 'a.md deleted', old, one);
    both = commit(without, 'the other twin', head, two);
    side = commit(tree, 'side', first);
    git(dir, 'branch', 'side', side);
    git(dir, 'tag', 'light', first);
    git(dir, 'tag', '-a', '-m', 'one', 'annotated', first);
    repo = new GitRepo(dir, 'krepi').keep();
  });
  afterAll(() => {
    repo.close();
    tmp.remove();
  });

  /** What git says of each name. */
  const says = (names: readonly string[]) => execFileSync('git', ['cat-file', '--batch-check'], { cwd: dir, env: GIT_ENV, input: names.map(n => `${n}\n`).join(''), encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] })
    .split('\n').slice(0, -1).map(line => {
      const m = /^([0-9a-f]{40}) (\S+) \d+$/.exec(line);
      return m ? { sha: m[1], type: m[2] } : undefined;
    });

  it('for a path at an old commit and at the head, asking only for what no list has under that name', async () => {
    const plain = [
      'a.md', 'a.md/', 'dir', 'dir/', 'dir/b.md', 'dir/b.md/', 'dir/sub', 'dir/sub/', 'dir/none.md', 'dir/b.md/x', '文 1.md', 'a:b', 'q{0}', 'link', 'link/', 'link/x', 'dlink', 'dlink/', 'dlink/b.md',
      'subs', 'subs/', 'subs/one', 'subs/one/', 'subs/one/x', 'gone', 'gone/', 'empty', 'empty/', 'empty/x', 'none.md', 'none/', 'A.MD', 'a.md ', ' a.md', 'a.md^', 'a.md~1', 'a.md@{0}', 'a.md^{tree}',
    ];
    const odd = ['', '/', '.', './', './dir/b.md', './dir/', 'dir//', 'dir//b.md', 'dir/./b.md', 'dir/../dir', '/dir', 'dir/b.md\r', 'dir/b.md\u0001', 'x-g1a2b3c4', `x-g${first.slice(0, 8)}`];
    const paths = [...plain, ...odd], bare = (p: string) => p.replace(/\/$/, '');
    for (const commit of [old, head]) {
      const types = says(paths.map(p => `${commit}:${bare(p)}`)).map(o => o?.type);
      const expected = paths.map((p, i) => (p.endsWith('/') ? types[i] === 'tree' : types[i] === 'blob' || types[i] === 'tree'));
      const there = () => reading(repo, head, g => Promise.all(paths.map(p => g.exists('krepi', commit, p))));
      const one = await there(), two = await there();
      expect(paths.filter((_, i) => one.got[i] !== expected[i])).toEqual([]);
      expect(two.got).toEqual(one.got);
      expect(two.names.map(n => n.slice(commit.length + 1)).sort()).toEqual(odd.map(bare).sort());
      if (commit === head) expect(one.names.length).toBe(odd.length);
      // The names have all that the test is about: files, folders, and neither.
      expect(new Set(types)).toEqual(new Set(['blob', 'tree', undefined]));
    }
  });

  it('for a commit by its SHA, the beginning of one, or another name, asking only for what the head does not reach or two have', async () => {
    const object = (name: string) => git(dir, 'rev-parse', name).trim();
    for (const at of [head, both]) {
      const reached = new Set(git(dir, 'rev-list', at).trim().split('\n'));
      const listed = [at, old, first, first.slice(0, 7), first.slice(0, 12), old.slice(0, 9), twin, twin.slice(0, 20)];
      const asked = [
        first.slice(0, 6), first.toUpperCase(), side, side.slice(0, 8), object('annotated'), object('annotated').slice(0, 9), object(`${first}^{tree}`), object(`${first}:a.md`),
        'light', 'annotated', 'side', 'main', `${at}~1`, `${first.slice(0, 8)}~0`, 'none', 'deadbee', 'f'.repeat(40), 'f'.repeat(64), '', ...(at === both ? [short] : []),
      ];
      const names = [...listed, ...asked];
      const expected = says(names.map(n => `${n}^{commit}`)).map(o => (o && reached.has(o.sha) ? o.sha : undefined));
      const { got, names: of } = await reading(repo, at, g => Promise.all(names.map(n => g.commit!('krepi', n))));
      expect(got).toEqual(expected);
      expect(of.sort()).toEqual(asked.map(n => `${n}^{commit}`).sort());
      expect(expected.slice(0, listed.length)).toEqual([at, old, first, first, first, old, twin, twin]);
    }
  });

  // The two cases `gitArtifacts` names: what else the clone holds does not change the answer.
  it('but for a short name that something else has too, which the head does not reach', async () => {
    const commit = (name: string) => reading(repo, head, g => g.commit!('krepi', name));
    expect(says([`${short}^{commit}`])).toEqual([undefined]);
    expect(await commit(short)).toMatchObject({ got: twin, names: [] });
    git(dir, 'tag', first.slice(0, 8), old);
    expect(says([`${first.slice(0, 8)}^{commit}`])).toEqual([{ sha: old, type: 'commit' }]);
    expect(await commit(first.slice(0, 8))).toMatchObject({ got: first, names: [] });
  });
});
