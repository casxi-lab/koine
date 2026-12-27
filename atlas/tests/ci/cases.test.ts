// The changes `npm run incremental -- --session --cases` reads after the merges (ci/cases.ts, ci/incremental.ts;
// koine/0.4/A00/T02), on invented repositories: what each commit changes, that no branch, index or file of the
// repositories does, what cannot be made, and the steps with functions in place of the extractors, the last of them with
// a repository cloned again at its path (ci/rebuild.ts); and the same changes one after another (ci/wake-cases.ts), and
// those whose upload is measured (ci/page-cases.ts).

import { existsSync, mkdirSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { CASES_TABLE, makeCases, type Case } from '../../ci/cases.ts';
import { COLUMNS, incremental, type Reader } from '../../ci/incremental.ts';
import { pageCases } from '../../ci/page-cases.ts';
import { wakeCases } from '../../ci/wake-cases.ts';
import { GitRepo } from '../../extractor/lib/git.ts';
import { commitFiles, git, GIT_ENV, initRepo, tempDir, writeFiles } from '../lib/temp-repo.ts';

const RECORD = 'progress/history/koine/2026-12-23-x.md', ADDED = 'progress/history/koine/2026-12-24-added.md', CONTRACT = 'docs/domains/a/b/contract.md';
const ROWS = [
  ['plan', '是', 'koine', 'plans/koine-0.4.md'], ['record', '是', 'koine', ADDED], ['spec', '是', 'koine', 'docs/governance/metadata.md'], ['delete', '是', 'koine', RECORD],
  ['adr', '是', 'koine', 'docs/decisions/0098-x.md'], ['overview', '是', 'koine', 'progress/README.md'], ['data', '是', 'koine', 'progress/data/koine-0.4/x.tsv'],
  ['contract', '是', 'krepi', CONTRACT], ['ledger', '否', 'koine', '-'],
];
/** How `git diff` marks the change of a case, where it is no edit. */
const STATUS: Record<string, string> = { record: 'A', delete: 'D' };
const table = (rows: string[][]) => ['case\tcounted\trepository\tpath\tchange', ...rows.map(r => `${r.join('\t')}\tx`), ''].join('\n');
const FILES = {
  'plans/koine-0.4.md': '# koine 0.4\n\n- 一项。\n\n一句话。\n\n第二句。\n', 'docs/governance/metadata.md': '# 元数据\n\n## 表类型\n\n表。\n', [RECORD]: '---\nkind: close\n---\n\n# 关闭记录\n\n正文。\n',
  'docs/decisions/0098-x.md': '# ADR-0098\n', 'progress/README.md': '# 进度\n', 'progress/data/koine-0.4/x.tsv': 'a\tb\n1\t2\n3\t4\n', [CASES_TABLE]: table(ROWS),
};

const tmp = tempDir('cases');
const root = join(tmp.dir, 'repos'), koineDir = join(root, 'casxi-build'), krepiDir = join(root, 'krepi');
const env: NodeJS.ProcessEnv = { ...GIT_ENV, CASXI_REPOS: root, ATLAS_LEDGER_REF: undefined };
let base = '', krepiHead = '', exported: string[] = [];
const HOUR = 3600;

beforeAll(() => {
  initRepo(koineDir, 'https://github.com/casxi-lab/koine.git');
  commitFiles(koineDir, FILES, 'first');
  git(koineDir, 'checkout', '--quiet', '-b', 'p1');
  commitFiles(koineDir, { 'docs/a.md': '# a\n' }, 'change');
  git(koineDir, 'checkout', '--quiet', 'main');
  git(koineDir, 'merge', '--quiet', '--no-ff', '-m', 'Merge pull request #1 from casxi-lab/p1', 'p1');
  base = git(koineDir, 'rev-parse', 'HEAD').trim();
  initRepo(krepiDir, 'https://github.com/casxi-lab/krepi.git');
  krepiHead = commitFiles(krepiDir, { [CONTRACT]: '# Contract\n' }, 'first');
  // Two exports before the merge, and one an hour after it.
  const at = Number(git(koineDir, 'show', '-s', '--format=%ct', base));
  git(koineDir, 'checkout', '--quiet', '--orphan', 'ledger');
  git(koineDir, 'rm', '-r', '--quiet', '--force', '.');
  exported = [at - 2 * HOUR, at - HOUR, at + HOUR].map((t, i) => commitFiles(koineDir, { 'HEAD.json': `{"seq":${i}}\n` }, `export ${i}`, new Date(t * 1000).toISOString()));
  git(koineDir, 'checkout', '--quiet', 'main');
});
afterAll(() => tmp.remove());

/** What a repository says of its branches, its index and its files. */
const state = (dir: string) => [git(dir, 'for-each-ref'), git(dir, 'rev-parse', 'HEAD'), git(dir, 'status', '--short'), git(dir, 'ls-files', '--stage')];

describe('the cases', () => {
  const koine = new GitRepo(koineDir, 'casxi-build'), krepi = new GitRepo(krepiDir, 'krepi');
  afterAll(() => {
    koine.close();
    krepi.close();
  });
  let work = 0;
  const make = (at: string, other = true): Promise<Case[]> => {
    const dir = join(tmp.dir, `index-${++work}`);
    mkdirSync(dir);
    return makeCases(koine, at, key => Promise.resolve(other && key === 'krepi' ? { repo: krepi, head: krepiHead } : undefined), dir);
  };

  it('are merges of one pull request each on the base, which change one file each; the repositories stay as they are', async () => {
    const before = [state(koineDir), state(krepiDir)];
    const cases = await make(base);
    expect(cases.map(c => [c.name, c.repository, c.commit === undefined])).toEqual(ROWS.map(([name, , key]) => [name, name === 'ledger' ? 'koine' : key === 'koine' ? 'casxi-build' : key, name === 'ledger']));
    const changed: Record<string, string> = {};
    for (const { name, repository, commit } of cases) {
      if (commit === undefined) continue;
      const [dir, on] = repository === 'krepi' ? [krepiDir, krepiHead] : [koineDir, base];
      changed[name] = git(dir, 'diff', '--name-status', on, commit).trim();
      const [parents, subject, late] = git(dir, 'show', '-s', '--format=%P%n%s%n%ct', commit).split('\n');
      const [parent, side] = parents.split(' ');
      expect([parent, git(dir, 'rev-parse', `${side}^{tree}`)]).toEqual([on, git(dir, 'rev-parse', `${commit}^{tree}`)]);
      // The next number: koine's last merge is of #1, krepi has none.
      expect(subject).toBe(`Merge pull request #${repository === 'krepi' ? 1 : 2} from casxi-lab/docs/case-${name}`);
      expect(Number(late) - Number(git(dir, 'show', '-s', '--format=%ct', on))).toBe(60);
    }
    expect(changed).toEqual(Object.fromEntries(ROWS.slice(0, -1).map(([name, , , path]) => [name, `${STATUS[name] ?? 'M'}\t${path}`])));
    expect([state(koineDir), state(krepiDir)]).toEqual(before);
    const text = (name: string, path: string) => git(koineDir, 'show', `${cases.find(c => c.name === name)!.commit}:${path}`);
    expect(text('plan', 'plans/koine-0.4.md')).toBe('# koine 0.4\n\n- 一项。\n\n一句话（此处改了一句）。\n\n第二句。\n');
    expect(text('record', ADDED)).toBe('---\nkind: close\n---\n\n# 对照用的记录\n\n正文。\n');
    expect(text('spec', 'docs/governance/metadata.md')).toBe('# 元数据\n\n本段只为对照而加，不改别的内容。\n\n## 表类型\n\n表。\n');
    expect(text('data', 'progress/data/koine-0.4/x.tsv')).toBe('a\tb\n1\t2\n');
  });

  it('are refused when the table, a repository, a file or what a change looks for is not there', async () => {
    const at = (files: Record<string, string>) => {
      git(koineDir, 'checkout', '--quiet', '--detach', base);
      const commit = commitFiles(koineDir, files, 'other');
      git(koineDir, 'checkout', '--quiet', 'main');
      return commit;
    };
    await expect(make(git(koineDir, 'rev-parse', 'ledger').trim())).rejects.toThrow(/^[0-9a-f]{7} has no progress\/data\/koine-0\.4\/a00-t02-cases\.tsv$/);
    await expect(make(base, false)).rejects.toThrow('the case contract is of krepi, which is not read');
    await expect(make(at({ [CASES_TABLE]: table([['other', '是', 'koine', 'x.md']]) }))).rejects.toThrow(/^the case other of .* is not one of plan, record, spec, /);
    await expect(make(at({ [CASES_TABLE]: table([['adr', '是', 'koine', 'none.md']]) }))).rejects.toThrow('the case adr: none.md of koine is not there, or has nothing to change');
    await expect(make(at({ 'docs/governance/metadata.md': '# 元数据\n' }))).rejects.toThrow('the case spec: docs/governance/metadata.md of koine is not there, or has nothing to change');
  });
});

describe('the cases one after another (ci/wake-cases.ts)', () => {
  const at = (key: string) => (key === 'krepi' ? krepiDir : koineDir);
  const show = (dir: string, format: string, commit: string) => git(dir, 'show', '-s', `--format=${format}`, commit).trim();

  it('are each made on the merge that takes the last one back, in each repository', async () => {
    const before = [state(koineDir), state(krepiDir)];
    const index = join(tmp.dir, 'wake'), names = ['plan', 'contract', 'delete', 'plan', 'contract'];
    const steps = (await wakeCases([index, ...names], env)).map(l => l.split('\t'));
    expect(steps.map(([name, key]) => [name, key])).toEqual(names.map(n => [n, n === 'contract' ? 'krepi' : 'casxi-build']));
    const ends: Record<string, string> = { 'casxi-build': base, krepi: krepiHead }, pr: Record<string, number> = { 'casxi-build': 2, krepi: 1 };
    for (const [name, key, commit, undo] of steps) {
      const dir = at(key), from = ends[key];
      expect(show(dir, '%P', commit).split(' ')[0]).toBe(from);
      expect(show(dir, '%P', undo).split(' ')[0]).toBe(commit);
      expect(git(dir, 'diff', '--name-only', from, commit).trim().split('\n')).toHaveLength(1);
      expect(git(dir, 'diff', '--name-only', from, undo)).toBe('');
      expect([show(dir, '%s', commit), show(dir, '%s', undo)]).toEqual([`Merge pull request #${pr[key]} from casxi-lab/docs/case-${name}`, `Merge pull request #${pr[key] + 1} from casxi-lab/docs/case-${name}-back`]);
      expect(Number(show(dir, '%ct', undo)) - Number(show(dir, '%ct', from))).toBe(2);
      ends[key] = undo;
      pr[key] += 2;
    }
    expect([state(koineDir), state(krepiDir)]).toEqual(before);
    expect(existsSync(index)).toBe(false);
  });

  it('are refused without a directory and a case, and for a case that is not there or is no commit', async () => {
    await expect(wakeCases([], env)).rejects.toThrow('usage: ');
    await expect(wakeCases([join(tmp.dir, 'wake-1')], env)).rejects.toThrow('usage: ');
    await expect(wakeCases([join(tmp.dir, 'wake-2'), 'other'], env)).rejects.toThrow(`${CASES_TABLE} has no case other`);
    await expect(wakeCases([join(tmp.dir, 'wake-3'), 'ledger'], env)).rejects.toThrow('the case ledger is no commit');
  });
});

describe('the changes of a page whose upload is measured (ci/page-cases.ts)', () => {
  it('are each made on the one before: the change `plan`, and a line at the start of the two largest plans', async () => {
    const before = state(koineDir), index = join(tmp.dir, 'page');
    const [plan, page, ...more] = (await pageCases(index, env)).map(l => l.split('\t'));
    expect([plan[0], page[0], more]).toEqual(['plan', 'plans/koine-0.4.md', []]); // the only plan here
    expect(git(koineDir, 'rev-parse', `${plan[1]}^1`, `${page[1]}^1`).trim().split('\n')).toEqual([base, plan[1]]);
    expect(git(koineDir, 'diff', '--stat', '--format=', plan[1], page[1])).toMatch(/1 file changed, 1 insertion\(\+\)\n$/);
    expect(git(koineDir, 'show', `${page[1]}:${page[0]}`).split('\n')[1]).toBe('# koine 0.4');
    expect([state(koineDir), existsSync(index)]).toEqual([before, false]);
    await expect(pageCases(undefined, env)).rejects.toThrow('usage: ');
  });
});

describe('the steps of the cases', () => {
  /** Who read what: the side, the commit, the export and the commits of the other repositories. */
  let read: string[][] = [], forks = 0, closed = 0, works = 0;
  /** What each reading of the step `rebuild` found: the side, krepi's contract and origin, whether a reading before it was in the same clone, and koine. */
  let rebuilt: { side: string; contract: string; url: string; again: boolean; koine: string }[] = [];
  const reader = (side: string): Reader => (commit, out, log, at, revs) => {
    read.push([side, commit, at.ATLAS_LEDGER_REF ?? '-', ...Object.entries(revs ?? {}).flat()]);
    if (at.CASXI_REPOS !== root) {
      const clone = join(at.CASXI_REPOS!, 'krepi'), mark = join(clone, '.git', 'read');
      rebuilt.push({
        side, contract: git(clone, 'show', `origin/main:${CONTRACT}`), url: git(clone, 'config', '--get', 'remote.origin.url').trim(),
        again: existsSync(mark), koine: realpathSync(join(at.CASXI_REPOS!, 'casxi-build')),
      });
      writeFileSync(mark, '');
    }
    const core = JSON.stringify({ schema: 1, generatedAt: '2026-12-24T00:00:00-08:00', repos: [], entities: [], edges: [], diagnostics: [] });
    writeFiles(out, { 'core.json': core, 'manifest.json': '{"repos":[],"files":[]}\n' });
    writeFileSync(log, '');
    return Promise.resolve({ code: 0, ...(side === 'from' ? {} : { mode: 'incremental', ms: 1500 }) });
  };
  const run = async (...more: string[]) => {
    [read, rebuilt, forks, closed] = [[], [], 0, 0];
    const out: string[] = [], err: string[] = [];
    const said = [
      vi.spyOn(console, 'log').mockImplementation((...x: unknown[]) => void out.push(x.join(' '))),
      vi.spyOn(console, 'error').mockImplementation((...x: unknown[]) => void err.push(x.join(' '))),
    ];
    const fork = () => {
      forks++;
      return { to: reader(`fork ${forks}`), close: () => void closed++ };
    };
    try {
      const code = await incremental(['--rev', 'main', '--session', '--cases', '--steps', '1', '--work', join(tmp.dir, `work-${++works}`), ...more], env, { from: reader('from'), to: reader('to'), fork });
      return { code, rows: out.slice(1).map(l => l.split('\t')), err: err.join('\n') };
    } finally {
      for (const s of said) s.mockRestore();
    }
  };

  it('come after the merges, each read by a fork from the last merge on; the ledger goes one export forward', async () => {
    const { code, rows, err } = await run();
    expect([code, err]).toEqual([0, '']);
    expect(rows.map(r => r[COLUMNS.indexOf('step')])).toEqual(['1', ...ROWS.map(r => r[0]), 'rebuild']);
    expect(new Set(rows.map(r => r[COLUMNS.indexOf('to_s')]))).toEqual(new Set(['1.5']));
    expect([forks, closed]).toEqual([10, 10]);
    const commits = Object.fromEntries(rows.map(r => [r[0], r[1]]));
    expect(read.slice(0, 2)).toEqual([['from', base, exported[1]], ['to', base, exported[1]]]);
    expect(read.slice(2, 4)).toEqual([['from', commits.plan, exported[1]], ['fork 1', commits.plan, exported[1]]]);
    expect(read.slice(-7, -3)).toEqual([
      ['from', base, exported[1], 'krepi', commits.contract], ['fork 8', base, exported[1], 'krepi', commits.contract], ['from', base, exported[2]], ['fork 9', base, exported[2]],
    ]);
  });

  it('without a later export, the ledger goes from the one before to that of the base', async () => {
    git(koineDir, 'update-ref', 'refs/heads/ledger', exported[1]);
    try {
      const { code } = await run();
      expect(code).toBe(0);
      expect(read.slice(-6, -3)).toEqual([['fork 9', base, `${exported[1]}^`], ['from', base, exported[1]], ['fork 9', base, exported[1]]]);
    } finally {
      git(koineDir, 'update-ref', 'refs/heads/ledger', exported[2]);
    }
  });

  it('end with krepi cloned again at its path, one change ahead, in the work directory; nothing else is touched', async () => {
    const before = [state(koineDir), state(krepiDir)];
    const { code, rows } = await run();
    expect([code, rows.at(-1)!.slice(0, 2)]).toEqual([0, ['rebuild', base]]);
    expect(read.slice(-3)).toEqual([['fork 10', base, exported[1]], ['from', base, exported[1]], ['fork 10', base, exported[1]]]);
    const more = '\nOne more paragraph, for a comparison only.\n', url = 'https://github.com/casxi-lab/krepi.git', koine = realpathSync(koineDir);
    // The session reads the first clone; it and the new process then read the second.
    expect(rebuilt).toEqual([
      { side: 'fork 10', contract: `# Contract\n${more}`, url, again: false, koine },
      { side: 'from', contract: `# Contract\n${more}${more}`, url, again: false, koine },
      { side: 'fork 10', contract: `# Contract\n${more}${more}`, url, again: true, koine },
    ]);
    expect(existsSync(join(tmp.dir, `work-${works}`, 'rebuild'))).toBe(false);
    expect([state(koineDir), state(krepiDir)]).toEqual(before);
  });

  it('are divided among the shards with the merges; the merges are read before them in each', async () => {
    const steps = [];
    for (const i of [1, 2, 3]) {
      const { rows } = await run('--shard', `${i}/3`);
      expect(read.find(r => r[0] === 'to')?.slice(1)).toEqual([base, exported[1]]);
      steps.push(rows.map(r => r[0]));
    }
    expect(steps).toEqual([['1', 'spec', 'overview', 'ledger'], ['plan', 'delete', 'data', 'rebuild'], ['record', 'adr', 'contract']]);
  });

  it('are a usage error when they cannot be made, before anything is read', async () => {
    const { code, err } = await run('--rev', 'ledger', '--steps', '1');
    expect(code).toBe(2);
    expect(err).toContain('has 0 merges on its first-parent chain');
    expect(read).toEqual([]);
    git(krepiDir, 'branch', '--quiet', '-m', 'main', 'away');
    try {
      const none = await run();
      expect([none.code, none.err.split('\n')[0], read]).toEqual([2, '--cases: the case contract is of krepi, which is not read', []]);
    } finally {
      git(krepiDir, 'branch', '--quiet', '-m', 'away', 'main');
    }
  });
});
