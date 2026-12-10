// A working tree whose branch merged main in (`npm run sync -- --worktree <dir>`, lib/history.ts),
// against four invented repositories built with fixed identities and dates (tests/lib/temp-repo.ts).
// In each, main merges pull requests after the branch left it, the branch merges main in, and the
// branch is then merged as a pull request; the working tree of the branch is read and compared with
// that merge commit read as `--ref casxi-build=<merge>`.
// - First repository: a commit of the branch that is not a merge changes the status page that main
//   changed after the branch left it (other rows), and adds a batch record that names main's PRs.
// - Second repository: the branch merges main in twice; the first merge resolves a conflict on the
//   status page, and main changes that page again before the second.
// - Third repository: the branch and main add rows to the same table at the same place, and the
//   merge of main orders them otherwise than the branch's commit merged with main does.
// - Fourth repository (0.2's DD-121): among the rows the branch and main add at the same place, one
//   row of the status page and one row of a data file of progress/data/ are the same on both sides.
// - Fifth repository (0.3's DD-263): a commit of the branch removes a row of the status page and a
//   line of a data file, and main, after the branch left it, adds a row and a line right after them.

import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { ChangeEvent, Core, Diagnostic } from '../../shared/model.ts';
import { gitArtifacts } from '../../extractor/artifacts.ts';
import { createContext, firstParentHistory } from '../../extractor/lib/context.ts';
import { GitRepo } from '../../extractor/lib/git.ts';
import { branchBase, commonLines, mergeLines } from '../../extractor/lib/history.ts';
import { buildBundle } from '../../extractor/main.ts';
import { SPEC_PAGE_TEXT } from '../lib/spec-setup.ts';
import { commitFiles, git, initRepo, tempDir, writeFiles } from '../lib/temp-repo.ts';

/** The table spec's page (docs/governance/metadata.md#表类型): the extractor reads the status tables by it. */
const SPEC = 'docs/governance/metadata.md';

const PAGE = 'progress/projects/koine-0.1.md';
const TASK = (n: number) => `koine/0.1/A00/T0${n}`;

/** The task table of a koine status page: one row per task, in order. */
function page(states: string[]): string {
  return [
    '# koine 0.1 阶段状态', '', '## 任务', '',
    '| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |',
    ...states.map((s, i) => `| ${TASK(i)} | ${s} | NOT RUN | — |`), '',
  ].join('\n');
}

/** A koine status page with one task row and the 已决定 table of the decisions OD-D<n> of `ods`, in order. */
function odPage(state: string, ods: number[]): string {
  return [
    '# koine 0.1 阶段状态', '', '## 任务', '',
    '| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |',
    `| ${TASK(0)} | ${state} | NOT RUN | — |`, '',
    '## 待负责人决定', '', '### 已决定', '',
    '| 编号 | 决定日期 | 结论 | 记入 |', '| --- | --- | --- | --- |',
    ...ods.map(n => `| OD-D${n} | 2026-11-01 | decision ${n} | — |`), '',
  ].join('\n');
}

/** Merge `branch` into the checked-out branch of `dir` as GitHub merges pull request `n`; returns the merge. */
function mergePr(dir: string, n: number, branch: string): string {
  git(dir, 'merge', '--quiet', '--no-ff', '-m', `Merge pull request #${n} from casxi-lab/${branch}`, '-m', `pull request ${n}`, branch);
  return git(dir, 'rev-parse', 'HEAD').trim();
}

/** A pull request branched from main in `dir` (main checked out), with one commit, merged back. */
function pr(dir: string, n: number, files: Record<string, string>): string {
  git(dir, 'checkout', '--quiet', '-b', `p${n}`);
  commitFiles(dir, files, `change of #${n}`);
  git(dir, 'checkout', '--quiet', 'main');
  return mergePr(dir, n, `p${n}`);
}

/** Merge main into the branch checked out in `wt`; a conflict is resolved with `resolved`. */
function mergeMain(wt: string, resolved?: Record<string, string>): string {
  try {
    git(wt, 'merge', '--quiet', '--no-ff', '-m', "Merge branch 'main' into work", 'main');
  } catch {
    if (!resolved) throw new Error('unexpected merge conflict');
    writeFiles(wt, resolved);
    git(wt, 'add', '--all');
    git(wt, 'commit', '--quiet', '--no-verify', '--no-edit');
  }
  return git(wt, 'rev-parse', 'HEAD').trim();
}

interface Sample {
  tmp: ReturnType<typeof tempDir>;
  build: string;
  wt: string;
  env: NodeJS.ProcessEnv;
  /** Merge commits of main by PR number, and the branch's own commits in order. */
  merges: Record<number, string>;
  own: string[];
}

function sample(name: string): Sample {
  const tmp = tempDir(`branch-${name}`);
  const root = join(tmp.dir, 'repos');
  const build = join(root, 'casxi-build');
  return { tmp, build, wt: join(tmp.dir, 'wt'), env: { CASXI_REPOS: root }, merges: {}, own: [] };
}

/** Bundle of `s` read from the branch's working tree and from the merge of PR `n`. */
async function readBoth(s: Sample, n: number): Promise<{ wt: Awaited<ReturnType<typeof buildBundle>>; merged: Awaited<ReturnType<typeof buildBundle>> }> {
  const read = async (opts: Parameters<typeof createContext>[0]) => {
    const opened = await createContext({ keys: ['casxi-build'], env: s.env, ...opts });
    try {
      expect(opened.diagnostics).toEqual([]);
      return await buildBundle(opened.ctx!, { generatedAt: '2026-11-01T12:00:00-08:00' });
    } finally {
      opened.close();
    }
  };
  return { wt: await read({ worktree: s.wt }), merged: await read({ revs: { 'casxi-build': s.merges[n] } }) };
}

const prIds = (core: Core) => core.entities.filter(e => e.kind === 'pr').map(e => e.id).sort();
const commitIds = (core: Core) => core.entities.filter(e => e.kind === 'commit').map(e => e.id).sort();
/** Task status events: [task, from → to (work states), the PR or commit it is attributed to]. */
const statusEvents = (events: readonly ChangeEvent[]) => events.filter(e => e.kind === 'task-status')
  .map(e => [e.entity, `${e.from} → ${e.to}`.replace(/ \/ NOT RUN/g, ''), e.pr ?? e.commit.slice(0, 7)]);
/** The three diagnostics DD-78 names, by code: their number and messages. */
const dd78 = (ds: readonly Diagnostic[]) => Object.fromEntries(['join-backlink-unresolved', 'join-dangling-ref', 'record-pr-implausible'].map(code => {
  const hits = ds.filter(d => d.code === code);
  return [code, { n: hits.length, messages: hits.map(d => d.message).sort() }];
}));

const cacheBefore = process.env.ATLAS_CACHE;
beforeAll(() => { process.env.ATLAS_CACHE = 'off'; });
afterAll(() => {
  if (cacheBefore === undefined) delete process.env.ATLAS_CACHE;
  else process.env.ATLAS_CACHE = cacheBefore;
});

describe('mergeLines', () => {
  const t = (...rows: string[]) => rows.map(r => `${r}\n`).join('');
  it('takes the side that changed a run; in a run both changed, line by line, else ours', () => {
    expect(mergeLines(t('a', 'b', 'c'), t('a', 'B', 'c'), t('a', 'b', 'C'))).toBe(t('a', 'B', 'C'));
    // Adjacent rows changed on different sides: neither is changed back.
    expect(mergeLines(t('a', 'P', 'P', 'z'), t('a', 'X', 'P', 'z'), t('a', 'Y', 'C', 'z'))).toBe(t('a', 'X', 'C', 'z'));
    // Rows both sides added at the same place are both kept, ours first.
    expect(mergeLines(t('a', 'z'), t('a', 'x', 'z'), t('a', 'y', 'z'))).toBe(t('a', 'x', 'y', 'z'));
    // A table body row both sides added there is kept once (0.2's DD-121); one side's own repeat stays, blank lines all stay.
    expect(mergeLines(t('a', 'z'), t('a', '| x |', '| y |', 'z'), t('a', '| x |', '| w |', 'z'))).toBe(t('a', '| x |', '| y |', '| w |', 'z'));
    expect(mergeLines(t('a', 'z'), t('a', '| x |', 'z'), t('a', '| w |', '| x |', '| x |', 'z'))).toBe(t('a', '| x |', '| w |', '| x |', 'z'));
    expect(mergeLines(t('a', 'z'), t('a', '| x |', '', 'z'), t('a', '| y |', '', 'z'))).toBe(t('a', '| x |', '', '| y |', '', 'z'));
    // A line of a data file is a row; in a page, a line that is not a table row is kept on both sides.
    expect(mergeLines(t('h', '1\ta'), t('h', '1\ta', '2\tb', '3\tc'), t('h', '1\ta', '2\tb', '4\td'), 'tsv')).toBe(t('h', '1\ta', '2\tb', '3\tc', '4\td'));
    expect(mergeLines(t('a', 'z'), t('a', 'x', 'y', 'z'), t('a', 'x', 'w', 'z'))).toBe(t('a', 'x', 'y', 'x', 'w', 'z'));
    // A run both changed that does not line up, of lines that are no rows, takes ours.
    expect(mergeLines(t('a', 'b', 'z'), t('a', 'B1', 'B2', 'z'), t('a', 'c', 'z'))).toBe(t('a', 'B1', 'B2', 'z'));
    expect(mergeLines('a\nb', 'a\nB', 'A\nb')).toBe('A\nB');
  });

  // 0.3's DD-263: a run both sides changed that does not line up is merged by row (the first cell of a
  // table body row, a data file's whole line); before, it took ours, and theirs's row was lost, changed back or revived.
  describe('a run both changed that does not line up, merged by row (0.3\'s DD-263)', () => {
    const h = ['# x', '', '| 编号 | 状态 |', '| --- | --- |'];
    const reg = (...rows: string[]) => t(...h, ...rows, '', 'z');
    it('keeps a row theirs added next to a row ours removed', () => {
      expect(mergeLines(t('| a |', '| b |', ''), t('| a |', ''), t('| a |', '| b |', '| c |', ''))).toBe(t('| a |', '| c |', ''));
      expect(mergeLines(reg('| DD-1 | OPEN |', '| DD-2 | OPEN |'), reg('| DD-1 | OPEN |'), reg('| DD-1 | OPEN |', '| DD-2 | OPEN |', '| DD-3 | OPEN |')))
        .toBe(reg('| DD-1 | OPEN |', '| DD-3 | OPEN |'));
      // The row ours removed is not revived; the one theirs added goes where theirs has it.
      expect(mergeLines(reg('| DD-1 | OPEN |'), reg(), reg('| DD-1 | OPEN |', '| DD-2 | OPEN |'))).toBe(reg('| DD-2 | OPEN |'));
    });
    it('takes theirs for a row only theirs changed next to a row ours removed', () => {
      expect(mergeLines(
        reg('| DD-1 | OPEN |', '| DD-2 | OPEN |', '| DD-3 | OPEN |'),
        reg('| DD-1 | OPEN |', '| DD-3 | OPEN |'),
        reg('| DD-1 | OPEN |', '| DD-2 | OPEN |', '| DD-3 | RESOLVED |'),
      )).toBe(reg('| DD-1 | OPEN |', '| DD-3 | RESOLVED |'));
      // A row both changed keeps ours.
      expect(mergeLines(
        reg('| DD-1 | OPEN |', '| DD-2 | OPEN |', '| DD-3 | OPEN |'),
        reg('| DD-1 | OPEN |', '| DD-3 | ABSORBED |'),
        reg('| DD-1 | OPEN |', '| DD-2 | OPEN |', '| DD-3 | RESOLVED |'),
      )).toBe(reg('| DD-1 | OPEN |', '| DD-3 | ABSORBED |'));
    });
    it('removes a row theirs removed next to a row ours removed', () => {
      expect(mergeLines(
        reg('| DD-1 | OPEN |', '| DD-2 | OPEN |', '| DD-3 | OPEN |'),
        reg('| DD-1 | OPEN |', '| DD-3 | OPEN |'),
        reg('| DD-1 | OPEN |', '| DD-2 | OPEN |'),
      )).toBe(reg('| DD-1 | OPEN |'));
    });
    it('keeps rows both added as bothAdded does, ours\'s other lines, and the lines of a data file as rows', () => {
      // Both added DD-4: the same line once.
      expect(mergeLines(
        reg('| DD-1 | OPEN |', '| DD-2 | OPEN |'),
        reg('| DD-1 | OPEN |', '| DD-4 | OPEN |'),
        reg('| DD-1 | OPEN |', '| DD-2 | OPEN |', '| DD-3 | OPEN |', '| DD-4 | OPEN |'),
      )).toBe(reg('| DD-1 | OPEN |', '| DD-3 | OPEN |', '| DD-4 | OPEN |'));
      // Text that is no row stays ours's.
      expect(mergeLines(t('a', '| x |', 'z'), t('a', 'note', 'z'), t('a', '| x |', '| y |', 'other', 'z'))).toBe(t('a', 'note', '| y |', 'z'));
      // A data file: a line ours removed stays removed, theirs's new line next to it is kept.
      expect(mergeLines(t('no\titem', '1\ta', '2\tb'), t('no\titem', '1\ta'), t('no\titem', '1\ta', '2\tb', '3\tc'), 'tsv')).toBe(t('no\titem', '1\ta', '3\tc'));
      // Two rows of one key on a side: the run is ours's, as before.
      expect(mergeLines(t('| a |', '| b |', ''), t('| a |', ''), t('| a |', '| b |', '| c |', '| c |', ''))).toBe(t('| a |', ''));
    });
    // Review 1 M2 of koine/0.3/A02/T00 batch 2: a side that changed the layout in the run (a table's
    // header or delimiter row, a data file's header) leaves it to ours, so rows of two layouts do not meet.
    it('takes ours for a run where theirs changed a table\'s header and delimiter rows (review 1 M2, cases 4 and 4b)', () => {
      const h3 = ['# x', '', '| 编号 | 日期 | 状态 |', '| --- | --- | --- |'];
      const wider = t(...h3, '| DD-1 | 12-01 | OPEN |', '| DD-2 | 12-01 | OPEN |', '| DD-3 | 12-01 | OPEN |', '', 'z');
      const base = reg('| DD-1 | OPEN |', '| DD-2 | OPEN |', '| DD-3 | OPEN |');
      expect(mergeLines(base, reg('| DD-1 | OPEN |', '| DD-3 | OPEN |'), wider)).toBe(reg('| DD-1 | OPEN |', '| DD-3 | OPEN |'));
      const ours = reg('| DD-1 | OPEN |', '| DD-2 | RESOLVED |', '| DD-4 | OPEN |', '| DD-3 | OPEN |');
      expect(mergeLines(base, ours, wider)).toBe(ours);
      // Ours changed the layout, theirs added a row of the old one: ours's too.
      const oursWider = t(...h3, '| DD-1 | 12-01 | OPEN |', '| DD-3 | 12-01 | OPEN |', '', 'z');
      expect(mergeLines(base, oursWider, reg('| DD-1 | OPEN |', '| DD-2 | OPEN |', '| DD-3 | OPEN |', '| DD-4 | OPEN |'))).toBe(oursWider);
    });
    it('takes ours for a data file\'s run that starts at its header theirs changed (review 1 M2, case 8)', () => {
      const ours = t('no\titem', '1\ta', '3\tc');
      expect(mergeLines(t('no\titem', '1\ta', '2\tb', '3\tc'), ours, t('no\titem\tsha256', '1\ta\tx', '2\tb\ty', '3\tc\tz'), 'tsv')).toBe(ours);
    });
  });

  const header = ['| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |'];
  it('keeps the header and delimiter rows of the tables both sides add with their own sections', () => {
    const base = t('# p', '', '## M00', '', ...header, '| T00 | PLANNED | NOT RUN | - |', '', '## 发现登记');
    const section = (name: string, row: string) => ['', `## ${name}`, '', ...header, row];
    const ours = t('# p', '', '## M00', '', ...header, '| T00 | PLANNED | NOT RUN | - |', ...section('M01', '| T10 | PLANNED | NOT RUN | - |'), '', '## 发现登记');
    const theirs = t('# p', '', '## M00', '', ...header, '| T00 | PLANNED | NOT RUN | - |', ...section('M02', '| T20 | IN PROGRESS | NOT RUN | - |'), '', '## 发现登记');
    expect(mergeLines(base, ours, theirs)).toBe(t(
      '# p', '', '## M00', '', ...header, '| T00 | PLANNED | NOT RUN | - |',
      ...section('M01', '| T10 | PLANNED | NOT RUN | - |'), ...section('M02', '| T20 | IN PROGRESS | NOT RUN | - |'), '', '## 发现登记',
    ));
  });

  it('keeps a line of text both sides add under their own new headings', () => {
    const base = t('## 下一步', '', '- x', '', '## 附');
    const ours = t('## 下一步', '', '- x', '', '### A', '- 无。', '', '## 附');
    const theirs = t('## 下一步', '', '- x', '', '### B', '- 无。', '', '## 附');
    expect(mergeLines(base, ours, theirs)).toBe(t('## 下一步', '', '- x', '', '### A', '- 无。', '', '### B', '- 无。', '', '## 附'));
  });

  // M3 of the review: the longest data file on main (progress/data/kalyx-0.2/annotations.tsv) has
  // 16,232 lines; the table of the dynamic programme took seconds and 1 GiB for one merge of it.
  it('merges a data file of 16,232 lines that both sides changed near its ends in well under a second', () => {
    const n = 16232;
    const row = (i: number, note = '-') => `vectors/cli_cases.tsv\talgebra/case-${i}\tcas.algebra.real-algebraic\talg-at\tF0\t${note}`;
    const base = Array.from({ length: n }, (_, i) => row(i));
    const ours = [...base], theirs = [...base];
    ours[10] = row(10, 'ours');
    ours[n - 30] = row(n - 30, 'ours');
    theirs[20] = row(20, 'theirs');
    theirs.splice(n - 60, 1);
    theirs.push(row(n));
    const joined = (ls: string[]) => ls.map(l => `${l}\n`).join('');
    const start = performance.now();
    const merged = mergeLines(joined(base), joined(ours), joined(theirs), 'tsv');
    const ms = performance.now() - start;
    const want = [...base];
    want[10] = ours[10];
    want[20] = theirs[20];
    want[n - 30] = ours[n - 30];
    want.splice(n - 60, 1);
    want.push(row(n));
    expect(merged).toBe(joined(want));
    expect(ms, `${Math.round(ms)} ms`).toBeLessThan(1000);
  });
});

describe('commonLines', () => {
  /** A small random generator with a seed, so a failure repeats (mulberry32). */
  const random = (seed: number) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let r = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 2 ** 32;
  };
  /** Length of a longest common subsequence by the dynamic programme. */
  const lcs = (a: string[], b: string[]) => {
    const len = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
    for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) len[i][j] = a[i] === b[j] ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1]);
    return len[0][0];
  };

  it('pairs equal lines in order, as many as a longest common subsequence has', () => {
    const next = random(20261208);
    for (let round = 0; round < 500; round++) {
      const line = () => 'abcde'[Math.floor(next() * (round % 2 === 0 ? 3 : 5))];
      const a = Array.from({ length: Math.floor(next() * 30) }, line);
      // The second side: the first with lines removed, changed and added at random.
      const b = a.flatMap(l => (next() < 0.2 ? [] : next() < 0.2 ? [line()] : next() < 0.2 ? [l, line()] : [l]));
      const pairs = [...commonLines(a, b)].sort((p, q) => p[0] - q[0]);
      for (let k = 0; k < pairs.length; k++) {
        const [i, j] = pairs[k];
        expect(a[i]).toBe(b[j]);
        if (k > 0) expect(i > pairs[k - 1][0] && j > pairs[k - 1][1]).toBe(true);
      }
      expect(pairs.length).toBe(lcs(a, b));
    }
  });
});

describe('a branch commit changes the status page main changed after the branch left it', () => {
  const s = sample('one');
  const RECORD = 'progress/history/koine/2026-11-03-a00-t00-batch1.md';
  const DATA = 'progress/data/koine-0.1/a00-t00-batch1.tsv';
  beforeAll(() => {
    initRepo(s.build, 'https://github.com/casxi-lab/koine.git');
    commitFiles(s.build, { 'README.md': '# koine\n', [SPEC]: SPEC_PAGE_TEXT, [PAGE]: page(['PLANNED', 'PLANNED', 'PLANNED']) }, 'first');
    s.merges[5] = pr(s.build, 5, { 'docs/five.md': '# five\n' });
    git(s.build, 'worktree', 'add', '--quiet', '-b', 'work', s.wt, 'main');
    s.merges[20] = pr(s.build, 20, { [PAGE]: page(['PLANNED', 'PLANNED', 'COMPLETE']) });
    s.merges[21] = pr(s.build, 21, { 'docs/twenty-one.md': '# twenty-one\n' });
    s.own.push(commitFiles(s.wt, {
      [PAGE]: page(['IN PROGRESS', 'PLANNED', 'PLANNED']),
      [RECORD]: ['# 批次记录：koine/0.1/A00/T00 批 1', '', '本批勾选：D1。', '', '- 交付：koine#20、koine#21。', ''].join('\n'),
      [DATA]: 'id\tvalue\n',
    }, 'start koine/0.1/A00/T00'));
    s.own.push(mergeMain(s.wt));
    git(s.build, 'update-ref', 'refs/remotes/origin/main', s.merges[21]);
    s.merges[22] = mergePr(s.build, 22, 'work');
  });
  afterAll(() => s.tmp.remove());

  it('finds K, the newest commit of origin/main the branch contains, and the merge of main', async () => {
    const repo = new GitRepo(s.wt, 'casxi-build');
    try {
      const head = git(s.wt, 'rev-parse', 'HEAD').trim();
      const b = await branchBase(repo, head);
      expect(b).toMatchObject({ base: s.merges[21], mergesMain: true });
      expect(await branchBase(repo, s.merges[21])).toMatchObject({ base: s.merges[21], mergesMain: false });
    } finally {
      repo.close();
    }
  });

  it('replays main up to K, then the branch: main\'s PRs are PRs, the merge of main replays only what it resolved', async () => {
    const opened = await createContext({ keys: ['casxi-build'], env: s.env, worktree: s.wt });
    try {
      const log = await firstParentHistory(opened.ctx!);
      expect(log.map(c => c.pr?.number ?? c.subject)).toEqual(['first', 5, 20, 21, 'start koine/0.1/A00/T00', "Merge branch 'main' into work"]);
      // The branch's page change is merged line by line onto the replayed page: row T02 stays COMPLETE.
      const own = log[4].changes.find(c => c.path === PAGE)!;
      expect(await opened.ctx!.build.readBlob(own.blob)).toBe(page(['IN PROGRESS', 'PLANNED', 'COMPLETE']));
      // The merge of main: docs/twenty-one.md is main's (as at its second parent) and is not replayed;
      // the page differs from both parents (git merged it) and is replayed as it is, which changes nothing.
      expect(log.at(-1)!.changes.map(c => [c.path, c.blob])).toEqual([[PAGE, own.blob]]);
      // The records history (path-limited) leaves out the merge of main, which changed none of them.
      expect((await firstParentHistory(opened.ctx!, { paths: ['progress/history'] })).map(c => c.sha)).toEqual([s.own[0]]);
    } finally {
      opened.close();
    }
  });

  it('says which files the branch changed for a record that is still on it (artifacts)', async () => {
    const opened = await createContext({ keys: ['casxi-build'], env: s.env, worktree: s.wt });
    const plain = await createContext({ keys: ['casxi-build'], env: s.env, revs: { 'casxi-build': s.merges[22] } });
    try {
      const g = gitArtifacts(opened.ctx!);
      expect(await g.branchChanged!('casxi-build', RECORD, DATA)).toBe(true);
      expect(await g.branchChanged!('casxi-build', RECORD, 'progress/data/')).toBe(true);
      // main's file, unchanged since K.
      expect(await g.branchChanged!('casxi-build', RECORD, 'docs/twenty-one.md')).toBe(false);
      // A record already at K is not on the branch; a commit read with --ref has no branch.
      expect(await g.branchChanged!('casxi-build', 'docs/five.md', DATA)).toBe(false);
      expect(await gitArtifacts(plain.ctx!).branchChanged!('casxi-build', RECORD, DATA)).toBe(false);
    } finally {
      opened.close();
      plain.close();
    }
  });

  it('reads the branch as the merge of its PR reads it, but for the branch\'s own attribution', async () => {
    const { wt, merged } = await readBoth(s, 22);
    expect(prIds(merged.core)).toEqual(['casxi-build#20', 'casxi-build#21', 'casxi-build#22', 'casxi-build#5']);
    expect(prIds(wt.core)).toEqual(['casxi-build#20', 'casxi-build#21', 'casxi-build#5']);
    // The branch's commits are commits; main's first commit is one in both.
    const first = git(s.build, 'rev-list', '--max-parents=0', 'main').trim().slice(0, 7);
    expect(commitIds(merged.core)).toEqual([`casxi-build@${first}`]);
    expect(commitIds(wt.core)).toEqual([first, ...s.own.map(c => c.slice(0, 7))].map(c => `casxi-build@${c}`).sort());
    expect(statusEvents(merged.timeline.events)).toEqual([
      [TASK(2), 'PLANNED → COMPLETE', 'casxi-build#20'],
      [TASK(0), 'PLANNED → IN PROGRESS', 'casxi-build#22'],
    ]);
    expect(statusEvents(wt.timeline.events)).toEqual([
      [TASK(2), 'PLANNED → COMPLETE', 'casxi-build#20'],
      [TASK(0), 'PLANNED → IN PROGRESS', s.own[0].slice(0, 7)],
    ]);
    const record = (core: Core) => core.entities.find(e => e.id === RECORD) as { prs: string[]; addedBy?: string } | undefined;
    expect(record(merged.core)).toMatchObject({ prs: ['casxi-build#20', 'casxi-build#21'], addedBy: 'casxi-build#22' });
    expect(record(wt.core)?.prs).toEqual(['casxi-build#20', 'casxi-build#21']);
    // Regression of DD-78: the three diagnostics of the branch's reading, and the merge's. The only
    // difference is the merge's own PR #22 (its tasks); main's PRs #20 and #21 add none.
    const archived = (where: string, n: number, ids: string) => `${where}: ${n} ids of archived namespaces (system/…, cas/… before 0.5, DS-, OD-NN), e.g. ${ids}`;
    const common = [
      archived('event.task-added', 3, `${TASK(0)}, ${TASK(1)}, ${TASK(2)}`),
      archived('event.task-status', 2, `${TASK(2)}, ${TASK(0)}`),
      archived('record.task', 1, TASK(0)),
      archived('record.tasks', 1, TASK(0)),
      'timeline.burnup: 1 ids that are not entities, e.g. koine@0.1',
    ];
    // Of the 92 unresolved mentions, 89 are the ids the table spec's page (tests/fixtures/lib/metadata.md, a copy of
    // docs/governance/metadata.md) mentions; refreshing the copy changes the count.
    expect(dd78(wt.core.diagnostics)).toEqual({
      'join-backlink-unresolved': { n: 1, messages: ['92 mentioned ids are not entities (backlinks dropped)'] },
      'join-dangling-ref': { n: 5, messages: common },
      'record-pr-implausible': { n: 0, messages: [] },
    });
    expect(dd78(merged.core.diagnostics)).toEqual({
      'join-backlink-unresolved': { n: 1, messages: ['92 mentioned ids are not entities (backlinks dropped)'] },
      'join-dangling-ref': { n: 6, messages: [...common, archived('pr.tasks', 1, TASK(0))].sort() },
      'record-pr-implausible': { n: 0, messages: [] },
    });
  });
});

describe('a branch merges main in twice; the first merge resolved a conflict on the status page', () => {
  const s = sample('two');
  beforeAll(() => {
    initRepo(s.build, 'https://github.com/casxi-lab/koine.git');
    commitFiles(s.build, { 'README.md': '# koine\n', [SPEC]: SPEC_PAGE_TEXT, [PAGE]: page(['PLANNED', 'PLANNED', 'PLANNED', 'PLANNED']) }, 'first');
    s.merges[5] = pr(s.build, 5, { 'docs/five.md': '# five\n' });
    git(s.build, 'worktree', 'add', '--quiet', '-b', 'work', s.wt, 'main');
    s.own.push(commitFiles(s.wt, { [PAGE]: page(['IN PROGRESS', 'PLANNED', 'PLANNED', 'PLANNED']) }, 'start T00'));
    s.merges[20] = pr(s.build, 20, { [PAGE]: page(['BLOCKED', 'PLANNED', 'COMPLETE', 'PLANNED']) });
    // T00 conflicts: the branch keeps its own row and takes main's T02.
    s.own.push(mergeMain(s.wt, { [PAGE]: page(['IN PROGRESS', 'PLANNED', 'COMPLETE', 'PLANNED']) }));
    s.merges[21] = pr(s.build, 21, { [PAGE]: page(['BLOCKED', 'COMPLETE', 'COMPLETE', 'PLANNED']) });
    // T00 and T01 are adjacent rows changed on the two sides: git reports a conflict.
    s.own.push(mergeMain(s.wt, { [PAGE]: page(['IN PROGRESS', 'COMPLETE', 'COMPLETE', 'PLANNED']) }));
    git(s.build, 'update-ref', 'refs/remotes/origin/main', s.merges[21]);
    s.merges[22] = mergePr(s.build, 22, 'work');
  });
  afterAll(() => s.tmp.remove());

  it('changes no row of main back: T01 is COMPLETE from #21 on, T02 from #20 on', async () => {
    const { wt, merged } = await readBoth(s, 22);
    expect(prIds(wt.core)).toEqual(['casxi-build#20', 'casxi-build#21', 'casxi-build#5']);
    expect(statusEvents(merged.timeline.events)).toEqual([
      [TASK(0), 'PLANNED → BLOCKED', 'casxi-build#20'],
      [TASK(2), 'PLANNED → COMPLETE', 'casxi-build#20'],
      [TASK(1), 'PLANNED → COMPLETE', 'casxi-build#21'],
      [TASK(0), 'BLOCKED → IN PROGRESS', 'casxi-build#22'],
    ]);
    // The branch's own commit changes only its own row; the two merges of main change nothing.
    expect(statusEvents(wt.timeline.events)).toEqual([
      [TASK(0), 'PLANNED → BLOCKED', 'casxi-build#20'],
      [TASK(2), 'PLANNED → COMPLETE', 'casxi-build#20'],
      [TASK(1), 'PLANNED → COMPLETE', 'casxi-build#21'],
      [TASK(0), 'BLOCKED → IN PROGRESS', s.own[0].slice(0, 7)],
    ]);
    // Regression of DD-78: the three diagnostics by exact number, and the same as the merge's.
    expect(Object.values(dd78(wt.core.diagnostics)).map(d => d.n)).toEqual([1, 3, 0]);
    expect(dd78(wt.core.diagnostics)).toEqual(dd78(merged.core.diagnostics));
  });
});

describe('the branch and main add rows to the same table; the merge of main orders them otherwise', () => {
  const s = sample('three');
  /** The od-duplicate diagnostics of a bundle's core, by message. */
  const duplicates = (core: Core) => core.diagnostics.filter(d => d.code === 'od-duplicate').map(d => d.message).sort();
  beforeAll(() => {
    initRepo(s.build, 'https://github.com/casxi-lab/koine.git');
    commitFiles(s.build, { 'README.md': '# koine\n', [SPEC]: SPEC_PAGE_TEXT, [PAGE]: odPage('PLANNED', [10]) }, 'first');
    s.merges[5] = pr(s.build, 5, { 'docs/five.md': '# five\n' });
    git(s.build, 'worktree', 'add', '--quiet', '-b', 'work', s.wt, 'main');
    s.own.push(commitFiles(s.wt, { [PAGE]: odPage('PLANNED', [10, 12, 14]) }, 'register OD-D12 and OD-D14'));
    s.merges[20] = pr(s.build, 20, { [PAGE]: odPage('PLANNED', [10, 11, 13]) });
    // Both sides added rows after OD-D10: git reports a conflict, resolved in number order.
    s.own.push(mergeMain(s.wt, { [PAGE]: odPage('PLANNED', [10, 11, 12, 13, 14]) }));
    s.own.push(commitFiles(s.wt, { [PAGE]: odPage('IN PROGRESS', [10, 11, 12, 13, 14]) }, 'start T00'));
    git(s.build, 'update-ref', 'refs/remotes/origin/main', s.merges[20]);
    s.merges[22] = mergePr(s.build, 22, 'work');
  });
  afterAll(() => s.tmp.remove());

  it('replays each commit as its merge with K: the merge of main and the commits after it keep their own page', async () => {
    const opened = await createContext({ keys: ['casxi-build'], env: s.env, worktree: s.wt });
    try {
      const log = await firstParentHistory(opened.ctx!);
      expect(log.map(c => c.pr?.number ?? c.subject)).toEqual(['first', 5, 20, 'register OD-D12 and OD-D14', "Merge branch 'main' into work", 'start T00']);
      const pageOf = (k: number) => log[k].changes.find(c => c.path === PAGE)!.blob;
      // The branch's commit merged with K (#20) against their merge base (#5): rows both sides added
      // at one place are both kept, the commit's first.
      expect(await opened.ctx!.build.readBlob(pageOf(3))).toBe(odPage('PLANNED', [10, 12, 14, 11, 13]));
      // The merge of main (second parent K) is git's merge: its own page, each row once.
      expect(pageOf(4)).toBe(git(s.wt, 'rev-parse', `${s.own[1]}:${PAGE}`).trim());
      expect(pageOf(5)).toBe(git(s.wt, 'rev-parse', `${s.own[2]}:${PAGE}`).trim());
    } finally {
      opened.close();
    }
  });

  it('has no row twice, as the merge of its PR', async () => {
    const { wt, merged } = await readBoth(s, 22);
    expect(duplicates(wt.core)).toEqual([]);
    expect(duplicates(merged.core)).toEqual([]);
    // The task row changes once, in the branch's last commit (the merge's PR #22 when read at the merge).
    expect(statusEvents(wt.timeline.events)).toEqual([[TASK(0), 'PLANNED → IN PROGRESS', s.own[2].slice(0, 7)]]);
    expect(statusEvents(merged.timeline.events)).toEqual([[TASK(0), 'PLANNED → IN PROGRESS', 'casxi-build#22']]);
  });
});

describe('the branch and main add the same rows at the same place (0.2\'s DD-121)', () => {
  const s = sample('four');
  const DATA = 'progress/data/koine-0.1/a00-t00-rows.tsv';
  const rows = (...ns: number[]) => ['no\titem', ...ns.map(n => `${n}\titem ${n}`), ''].join('\n');
  /** The od-duplicate diagnostics of a bundle's core (a historical version's as info), by message. */
  const duplicates = (core: Core) => core.diagnostics.filter(d => d.code === 'od-duplicate').map(d => d.message).sort();
  beforeAll(() => {
    initRepo(s.build, 'https://github.com/casxi-lab/koine.git');
    commitFiles(s.build, { 'README.md': '# koine\n', [SPEC]: SPEC_PAGE_TEXT, [PAGE]: odPage('PLANNED', [10]), [DATA]: rows(1) }, 'first');
    s.merges[5] = pr(s.build, 5, { 'docs/five.md': '# five\n' });
    git(s.build, 'worktree', 'add', '--quiet', '-b', 'work', s.wt, 'main');
    s.own.push(commitFiles(s.wt, { [PAGE]: odPage('PLANNED', [10, 12, 14]), [DATA]: rows(1, 2, 3) }, 'register OD-D12 and OD-D14'));
    // Main gets the same OD-D12 row and data row 2 (as when another pull request took them in first), and others.
    s.merges[20] = pr(s.build, 20, { [PAGE]: odPage('PLANNED', [10, 12, 13]), [DATA]: rows(1, 2, 4) });
    s.own.push(mergeMain(s.wt, { [PAGE]: odPage('PLANNED', [10, 12, 13, 14]), [DATA]: rows(1, 2, 3, 4) }));
    s.own.push(commitFiles(s.wt, { [PAGE]: odPage('IN PROGRESS', [10, 12, 13, 14]) }, 'start T00'));
    git(s.build, 'update-ref', 'refs/remotes/origin/main', s.merges[20]);
    s.merges[22] = mergePr(s.build, 22, 'work');
  });
  afterAll(() => s.tmp.remove());

  /** The text of `path` as the replay holds it after the `k`-th commit of the replayed history. */
  async function replayed(k: number, path: string): Promise<string | undefined> {
    const opened = await createContext({ keys: ['casxi-build'], env: s.env, worktree: s.wt });
    try {
      const log = await firstParentHistory(opened.ctx!);
      expect(log.map(c => c.pr?.number ?? c.subject)).toEqual(['first', 5, 20, 'register OD-D12 and OD-D14', "Merge branch 'main' into work", 'start T00']);
      return await opened.ctx!.build.readBlob(log[k].changes.find(c => c.path === path)!.blob);
    } finally {
      opened.close();
    }
  }

  it('replays the branch\'s commit on the status page as its merge with K: the row both sides added is there once', async () => {
    expect(await replayed(3, PAGE)).toBe(odPage('PLANNED', [10, 12, 14, 13]));
    // The merge of main (second parent K) keeps its own page.
    expect(await replayed(4, PAGE)).toBe(odPage('PLANNED', [10, 12, 13, 14]));
  });

  it('replays the branch\'s commit on the data file as its merge with K: main\'s row is there, the row both sides added once', async () => {
    expect(await replayed(3, DATA)).toBe(rows(1, 2, 3, 4));
    expect(await replayed(4, DATA)).toBe(rows(1, 2, 3, 4));
  });

  it('has no row twice in any replayed version, as the merge of its PR', async () => {
    const { wt, merged } = await readBoth(s, 22);
    expect(duplicates(wt.core)).toEqual([]);
    expect(duplicates(merged.core)).toEqual([]);
    expect(statusEvents(wt.timeline.events)).toEqual([[TASK(0), 'PLANNED → IN PROGRESS', s.own[2].slice(0, 7)]]);
  });
});

describe('a branch commit removes a row next to which main then adds one (0.3\'s DD-263)', () => {
  const s = sample('five');
  const DATA = 'progress/data/koine-0.1/a00-t00-rows.tsv';
  const rows = (...ns: number[]) => ['no\titem', ...ns.map(n => `${n}\titem ${n}`), ''].join('\n');
  beforeAll(() => {
    initRepo(s.build, 'https://github.com/casxi-lab/koine.git');
    commitFiles(s.build, { 'README.md': '# koine\n', [SPEC]: SPEC_PAGE_TEXT, [PAGE]: odPage('PLANNED', [10]), [DATA]: rows(1, 2) }, 'first');
    s.merges[5] = pr(s.build, 5, { 'docs/five.md': '# five\n' });
    git(s.build, 'worktree', 'add', '--quiet', '-b', 'work', s.wt, 'main');
    // The branch removes OD-D10 and data row 2 an hour before main adds OD-D11 and data row 3 right after them.
    s.own.push(commitFiles(s.wt, { [PAGE]: odPage('PLANNED', []), [DATA]: rows(1) }, 'drop OD-D10', '2026-11-01T11:00:00Z'));
    s.merges[20] = pr(s.build, 20, { [PAGE]: odPage('PLANNED', [10, 11]), [DATA]: rows(1, 2, 3) });
    s.own.push(mergeMain(s.wt, { [PAGE]: odPage('PLANNED', [11]), [DATA]: rows(1, 3) }));
    git(s.build, 'update-ref', 'refs/remotes/origin/main', s.merges[20]);
  });
  afterAll(() => s.tmp.remove());

  it('keeps main\'s row and line in the replayed page and data file of the branch\'s commit', async () => {
    const opened = await createContext({ keys: ['casxi-build'], env: s.env, worktree: s.wt });
    try {
      const log = await firstParentHistory(opened.ctx!);
      expect(log.map(c => c.pr?.number ?? c.subject)).toEqual(['first', 5, 20, 'drop OD-D10', "Merge branch 'main' into work"]);
      const read = (path: string) => opened.ctx!.build.readBlob(log[3].changes.find(c => c.path === path)!.blob);
      expect(await read(PAGE)).toBe(odPage('PLANNED', [11]));
      expect(await read(DATA)).toBe(rows(1, 3));
    } finally {
      opened.close();
    }
  });

  it('records no removal of OD-D11 and no state of it dated before it was decided', async () => {
    const opened = await createContext({ keys: ['casxi-build'], env: s.env, worktree: s.wt });
    try {
      const b = await buildBundle(opened.ctx!, { generatedAt: '2026-11-01T12:00:00-08:00' });
      const od = b.core.entities.find(e => e.id === 'OD-D11') as { stateHistory?: { t: string; state: string }[] } | undefined;
      // Before the fix: decided at #20, deleted at the branch's commit (dated an hour earlier), decided again at the merge of main.
      expect(od?.stateHistory?.map(x => x.state)).toEqual(['decided']);
    } finally {
      opened.close();
    }
  });
});
