import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createContext, type ExtractCtx } from '../../extractor/lib/context.ts';
import { GitRepo, type GitCommit, type GitTag } from '../../extractor/lib/git.ts';
import { isRepo, repoDir } from '../../extractor/lib/repos.ts';
import { componentPrs, componentTags, extractComponents, type ComponentPr, type ComponentsResult, type ComponentTag } from '../../extractor/sources/components.ts';
import { commitFiles, git, initRepo, tempDir } from '../lib/temp-repo.ts';

const sha = (c: string) => c.repeat(40);

function merge(s: string, ct: number, n: number, branch: string, title?: string): GitCommit {
  return {
    sha: s, parents: [sha('0'), sha('9')], t: '', ct, author: 'A', authorEmail: 'a@example.org',
    subject: `Merge pull request #${n} from casxi-lab/${branch}`, body: title ?? '',
    pr: { number: n, owner: 'casxi-lab', branch, ...(title ? { title } : {}) }, changes: [],
  };
}

describe('componentPrs (pure)', () => {
  const info = { key: 'krepi', url: 'https://github.com/casxi-lab/krepi', head: sha('b') };
  it('builds PR entities and events; an empty body falls back to the oldest branch commit', () => {
    const log: GitCommit[] = [
      { sha: sha('1'), parents: [], t: '', ct: 1793728800, author: 'A', authorEmail: 'a', subject: 'docs: initialize the krepi repository', body: '', changes: [] },
      merge(sha('a'), 1793746800, 42, 'docs/ipc-waits-contracts'),
      merge(sha('b'), 1793898000, 43, 'docs/vm-contract', 'docs: specify the vm component'),
      { ...merge(sha('c'), 1793898001, 0, 'x'), pr: undefined, subject: 'feat: integrate runtime audits' },
    ];
    const out = componentPrs(info, log, new Map([[sha('a'), { sha: sha('e'), subject: 'docs(ipc-waits): add the ipc and waits contracts and domain page' }]]));
    expect(out.prs.map(p => [p.id, p.title, p.titleFrom, p.mergedAt])).toEqual([
      ['krepi#42', 'docs(ipc-waits): add the ipc and waits contracts and domain page', 'branch-commit', '2026-11-03T15:00:00-08:00'],
      ['krepi#43', 'docs: specify the vm component', 'body', '2026-11-05T09:00:00-08:00'],
    ]);
    expect(out.prs[1]).toMatchObject({
      kind: 'pr', repo: 'krepi', number: 43, branch: 'docs/vm-contract', mergeCommit: sha('b'), tasks: [], records: [],
      url: 'https://github.com/casxi-lab/krepi/pull/43', project: 'krepi',
    });
    expect(out.events.map(e => [e.kind, e.entity, e.day, e.pr, e.title])).toEqual([
      ['component-pr', 'krepi#42', '2026-11-03', 'krepi#42', 'krepi#42：docs(ipc-waits): add the ipc and waits contracts and domain page'],
      ['component-pr', 'krepi#43', '2026-11-05', 'krepi#43', 'krepi#43：docs: specify the vm component'],
    ]);
    expect(out.diagnostics.map(d => d.code)).toEqual(['component-merge-without-pr']);
  });
});

describe('componentTags (pure)', () => {
  it('builds tag entities and events', () => {
    const tags: GitTag[] = [{ name: 'v0.1.0', sha: 'f9ca44142399372822d0e9193a47b87bdd9db8ee', object: 'f86d5016a62fea318b1aff31af32b2ac805f0e98', annotated: true, t: '2026-11-07T19:11:44-08:00', subject: 'kalyx 0.1.0' }];
    const out = componentTags({ key: 'kalyx', url: 'https://github.com/casxi-lab/kalyx' }, tags, new Set(['v0.1.0']));
    expect(out.tags).toEqual([{
      id: 'tag:kalyx/v0.1.0', kind: 'tag', title: 'kalyx v0.1.0', repo: 'kalyx', name: 'v0.1.0', sha: 'f9ca44142399372822d0e9193a47b87bdd9db8ee',
      t: '2026-11-07T19:11:44-08:00', url: 'https://github.com/casxi-lab/kalyx/releases/tag/v0.1.0', project: 'kalyx', summary: 'kalyx 0.1.0',
      annotated: true, object: 'f86d5016a62fea318b1aff31af32b2ac805f0e98', onMain: true,
    }]);
    expect(out.events).toEqual([{
      id: 'tag:kalyx/v0.1.0:tag', t: '2026-11-07T19:11:44-08:00', day: '2026-11-07', commit: 'f9ca44142399372822d0e9193a47b87bdd9db8ee',
      project: 'kalyx', kind: 'tag', entity: 'tag:kalyx/v0.1.0', title: 'kalyx 标签 v0.1.0', to: 'f9ca441',
    }]);
  });
});

// Which tags are on main is told from the commits its head reaches (GitRepo.ancestors), in each run of a session anew: on an
// invented repository, by one reader that keeps what it reads, against `git for-each-ref --merged`.
describe('the tags on main', () => {
  const tmp = tempDir('component-tags');
  const dir = join(tmp.dir, 'krepi');
  const repo = new GitRepo(dir, 'krepi').keep();
  /** The first commit of main, and one of a branch that is not merged. */
  let first = '', side = '';

  beforeAll(() => {
    initRepo(dir, 'https://github.com/casxi-lab/krepi.git');
    first = commitFiles(dir, { 'a.md': 'a\n' }, 'first');
    git(dir, 'checkout', '--quiet', '-b', 'side');
    side = commitFiles(dir, { 'side.md': 's\n' }, 'side');
    git(dir, 'checkout', '--quiet', 'main');
    commitFiles(dir, { 'b.md': 'b\n' }, 'second');
  });
  afterAll(() => {
    repo.close();
    tmp.remove();
  });

  /** Whether each tag is on main, by its name, in a run; as git lists the merged ones. */
  async function onMain(): Promise<Record<string, boolean>> {
    const head = git(dir, 'rev-parse', 'main').trim();
    const ctx = { repos: { krepi: repo }, infos: [{ key: 'krepi', url: '', head, ref: 'main' }] } as unknown as ExtractCtx;
    const { part } = await extractComponents(ctx, ['krepi']);
    repo.turn();
    const tags = part.entities.filter((e): e is ComponentTag => e.kind === 'tag');
    const merged = git(dir, 'for-each-ref', `--merged=${head}`, '--format=%(refname:strip=2)', 'refs/tags').split('\n').filter(Boolean);
    expect(tags.filter(t => t.onMain).map(t => t.name).sort()).toEqual(merged.filter(name => tags.some(t => t.name === name)).sort());
    // What is not on main is said, and nothing else goes wrong.
    expect(part.diagnostics.map(d => d.code)).toEqual(tags.filter(t => !t.onMain).map(() => 'component-tag-off-main'));
    return Object.fromEntries(tags.map(t => [t.name, t.onMain]));
  }

  it('are those of a commit the head reaches, annotated or not; one of a tree or a file is none', async () => {
    git(dir, 'tag', 'light', first);
    git(dir, 'tag', '-a', '-m', 'one', 'annotated', first);
    git(dir, 'tag', 'head', 'main');
    git(dir, 'tag', 'away', side);
    git(dir, 'tag', '-a', '-m', 'two', 'annotated-away', side);
    git(dir, 'tag', 'tree', `${first}^{tree}`);
    git(dir, 'tag', '-a', '-m', 'three', 'file', `${first}:a.md`);
    expect(await onMain()).toEqual({ light: true, annotated: true, head: true, away: false, 'annotated-away': false });
    // A tag of a tag: a git before 2.45 gives no commit for it, and then it is left out.
    git(dir, 'tag', '-a', '-m', 'four', 'nested', 'annotated');
    git(dir, 'tag', '-a', '-m', 'five', 'nested-away', 'annotated-away');
    const { nested = true, 'nested-away': away = false } = await onMain();
    expect([nested, away]).toEqual([true, false]);
    git(dir, 'tag', '-d', 'nested', 'nested-away');
  });

  it('follow a tag that is moved off main, back on it, and deleted', async () => {
    for (const [name, ...how] of [['light'], ['annotated', '-a', '-m', 'moved']]) {
      for (const [to, on] of [[side, false], [first, true], [side, false], ['main', true]] as const) {
        git(dir, 'tag', '-f', ...how, name, to);
        expect((await onMain())[name], `${name} at ${to}`).toBe(on);
      }
      git(dir, 'tag', '-d', name);
      expect(Object.keys(await onMain())).not.toContain(name);
      git(dir, 'tag', ...how, name, side);
      expect((await onMain())[name]).toBe(false);
    }
  });

  it('and one that stays while main comes to reach it', async () => {
    expect(await onMain()).toEqual({ light: false, annotated: false, head: true, away: false, 'annotated-away': false });
    git(dir, 'merge', '--quiet', '--no-ff', '-m', 'Merge pull request #1 from casxi-lab/side', 'side');
    expect(await onMain()).toEqual({ light: true, annotated: true, head: true, away: true, 'annotated-away': true });
  });
});

/** The merge of krepi#94: the krepi merges it descends from end a fixed segment of krepi's history. */
const KREPI_94 = '661a67abd5674ec8ce402b650093254d963866b1';

describe.skipIf(!isRepo(repoDir('kalyx')) || !isRepo(repoDir('krepi')))('extractComponents on the real repositories', () => {
  let r: ComponentsResult;
  let close = () => {};
  beforeAll(async () => {
    const opened = await createContext();
    close = opened.close;
    r = await extractComponents(opened.ctx!);
  }, 60_000);
  afterAll(() => close());

  it('reads kalyx tag v0.1.0 → f9ca441 and its event', () => {
    const tag = r.part.entities.find(e => e.id === 'tag:kalyx/v0.1.0') as ComponentTag;
    expect(tag).toMatchObject({ kind: 'tag', repo: 'kalyx', name: 'v0.1.0', sha: 'f9ca44142399372822d0e9193a47b87bdd9db8ee', t: '2026-11-07T19:11:44-08:00', annotated: true, object: 'f86d5016a62fea318b1aff31af32b2ac805f0e98', onMain: true });
    expect(r.events.find(e => e.entity === 'tag:kalyx/v0.1.0')).toMatchObject({ kind: 'tag', day: '2026-11-07', project: 'kalyx' });
    // The tagged commit is the merge of kalyx #20.
    expect(r.part.entities.find(e => e.id === 'kalyx#20')).toMatchObject({ mergeCommit: 'f9ca44142399372822d0e9193a47b87bdd9db8ee', titleFrom: 'body' });
  });

  it('reads PR merges of every present repository, with GitHub URLs', async () => {
    const prs = r.part.entities.filter(e => e.kind === 'pr') as ComponentPr[];
    const by = (repo: string) => prs.filter(p => p.repo === repo);
    expect(by('krepi').length).toBeGreaterThanOrEqual(40);
    expect(by('kalyx').length).toBeGreaterThanOrEqual(31);
    // krepi's merges after #2, up to the merge of #94, carry no body: their titles come from the
    // oldest branch commit. A fixed segment of the history, by ancestry rather than by PR number (a
    // PR opened early can be merged late); later merges may carry a body (krepi#95 does).
    expect(prs.find(p => p.id === 'krepi#2')).toMatchObject({ titleFrom: 'body', title: 'build: pin the toolchain and add cargo xtask check' });
    expect(prs.find(p => p.id === 'krepi#94')?.mergeCommit).toBe(KREPI_94);
    const krepi = new GitRepo(repoDir('krepi'), 'krepi');
    const upTo94 = new Set((await krepi.run(['rev-list', KREPI_94])).split('\n').filter(Boolean));
    krepi.close();
    const segment = by('krepi').filter(p => p.number !== 2 && p.mergeCommit !== undefined && upTo94.has(p.mergeCommit));
    expect(segment.length).toBeGreaterThanOrEqual(40);
    expect(segment.every(p => p.titleFrom === 'branch-commit')).toBe(true);
    expect(prs.find(p => p.id === 'krepi#43')).toMatchObject({ branch: 'docs/vm-contract', mergeCommit: expect.stringMatching(/^540baf6/), url: 'https://github.com/casxi-lab/krepi/pull/43' });
    for (const p of prs) expect(p.url).toBe(`${r.repos.find(i => i.key === p.repo)!.url}/pull/${p.number}`);
    expect(r.events.filter(e => e.kind === 'component-pr').length).toBe(prs.length);
    for (let i = 1; i < r.events.length; i++) expect(Date.parse(r.events[i].t)).toBeGreaterThanOrEqual(Date.parse(r.events[i - 1].t));
    expect(r.repos.map(i => i.key)).toEqual(expect.arrayContaining(['krepi', 'kalyx']));
    expect(r.repos.some(i => i.key === 'casxi-build')).toBe(false);
    expect(r.part.diagnostics.filter(d => d.level === 'error')).toEqual([]);
  });
});
