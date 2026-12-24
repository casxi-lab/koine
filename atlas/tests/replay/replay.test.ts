// The replay command end to end (replay/main.ts, `npm run replay`), against invented repositories
// (tests/lib/temp-repo.ts) as CASXI_REPOS (kosmo's stage and repository: a koine with krepi stages keeps the retired
// krepi ID ledger, whose lock an invented repository cannot satisfy, koine/0.3/A01/T01 batch 3): koine with five kosmo tasks (two closed ones citing in
// every form, one depending on the other, whose start record came on a side branch merged after
// main moved on and was later removed and added again; one with a start record only; one whose
// start record came with its plan row; one with two start records added in the opposite order of
// their paths) and a later commit that archives a cited document, every commit with the page of the document checks
// and a README.md that links its files (a run at S gives no error); kosmo with a commit on main, the
// head, and one only on a side branch. It checks the tasks, A and S, the excluded task, every
// pair's status and coverage against the real extractor and slice command at S, the must-read, the
// figures and the text output; that a second run reuses the bundles and a run in a new work
// directory makes them again, both giving the same JSON byte for byte (the latter with the same
// commits written otherwise); that the work directory holds only the bundles and the parse cache
// and the repositories are unchanged; and the exit codes (a bundle the extractor cannot make, koine
// missing, a revision that does not resolve, a usage error).

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Replay, ReplayPair } from '../../shared/replay.ts';
import type { Slice } from '../../shared/slice.ts';
import { replay, type ReplayRun } from '../../replay/main.ts';
import { slice } from '../../slice/main.ts';
import { documentsPageInRepos, FROZEN_LOCK_ENV_IN_REPOS, FROZEN_PAGE_RULES, frozenPagesInRepos, readmeLinking, SPEC_PAGE_IN_REPOS } from '../lib/spec-setup.ts';
import { commitFiles, git, GIT_ENV, initRepo, tempDir } from '../lib/temp-repo.ts';

const T = (n: number) => `kosmo/0.1/F00/T0${n}`;
const H = 'progress/history/kosmo';
const text = (lines: string[]) => `${lines.join('\n')}\n`;

const PROJECT_PLAN = text([
  '# kosmo 交付计划', '', '## 版本', '',
  '| 版本 | 主题 | 内容 | 配对与外部前提 | 计划与状态 |', '| --- | --- | --- | --- | --- |',
  '| 0.1 | 一 | 二 | — | [0.1 阶段计划](kosmo-0.1.md)、[0.1 阶段状态](../progress/projects/kosmo-0.1.md) |',
  // Guardrail 9, which the stage checks read (extractor/sources/stages.ts).
  '', '链深只计未完成任务、含自身，链深上限见下面的 [小表](#链深上限)。', '', '#### 链深上限', '', '| 链深上限 | 说明 |', '| --- | --- |', '| 13 | — |',
]);
const ROWS: Record<number, string> = {
  0: `| ${T(0)} | 基座 | — | D1：照 ADR-0001，见 [提案](../docs/proposals/p.md)。 | — | S；1 PR |`,
  1: `| ${T(1)} | 第二 | \`${T(0)}\` | D1：见 [架构](../docs/architecture/a.md)；按共用判据 AT。 | — | S；1 PR |`,
  2: `| ${T(2)} | 第三 | — | D1：写。 | — | S；1 PR |`,
  3: `| ${T(3)} | 第四 | — | D1：写。 | — | S；1 PR |`,
  4: `| ${T(4)} | 第五 | — | D1：写。 | — | S；1 PR |`,
};
/** The stage plan with the rows of `tasks`; its 共用判据 block AT cites ADR-0002 in a code block only. */
const plan = (tasks: number[]) => text([
  '# kosmo 0.1 阶段里程碑', '', '## 共用判据', '', '**AT：** 测试。', '', '```text', 'ADR-0002', '```', '',
  '## 功能里程碑', '', '| ID | 成果 | 关闭条件 |', '| --- | --- | --- |', '| kosmo/0.1/F00 | 基座 | 全部 COMPLETE |', '',
  '## 功能任务', '', '### kosmo/0.1/F00 基座', '',
  '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |', '| --- | --- | --- | --- | --- | --- |', ...tasks.map(n => ROWS[n]), '',
  '## 推进队列', '', '| 位次 | Task ID | 目标 |', '| --- | --- | --- |', ...tasks.map((n, i) => `| ${i + 1} | \`${T(n)}\` | 第 ${n} |`),
]);
/**
 * The status page: the milestone's status row (the stage checks want one), and a task table the readers do not read,
 * of the tasks of the first plan (the stage checks find every ID a page names in the plans).
 */
const STATUS = text(['# kosmo 0.1 阶段状态', '', '## 里程碑', '', '| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |',
  '| kosmo/0.1/F00 | PLANNED | NOT RUN | 基座 |', '', '| Task ID | 状态 | 结果 | 说明 |', '| --- | --- | --- | --- |',
  ...[0, 1, 2, 4].map(n => `| ${T(n)} | PLANNED | NOT RUN | — |`)]);
/**
 * A record dated `date` (its file name's date) whose front matter passes the checks of
 * sources/front-matter.ts: a close or decision record has a batch, a criterion and the criteria line.
 */
const record = (kind: string, task: string, body: string[], fm: string[] = [], date = '2026-11-02') => {
  const batch = kind === 'close' || kind === 'decision';
  return text(['---', `kind: ${kind}`, `date: ${date}`, `task: ${task}`, ...(batch ? ['batch: 1', 'criteria_checked: [D1]'] : []),
    ...(kind === 'close' ? ['closes: true'] : []), ...fm, '---', '', ...(batch ? ['本批勾选：D1', ''] : []), `# ${kind} record of ${task}`, '', ...body]);
};
/** An ADR with the front matter and 日期 bullet the checks need. */
const adr = (n: number, title: string) =>
  `---\nkind: adr\ndate: 2026-11-01\nstatus: accepted\nprojects: [kosmo]\n---\n\n# ADR-000${n}：${title}\n\n- 日期：2026-11-01。\n`;

/** The start template, with the placeholders of every key of its kind (the gate's template-keys, koine/0.3/A03/T00 D4). */
const START_TEMPLATE = '---\nkind: start\ndate: "待填写"\ntask: "待填写"\nbaseline: ["待填写"]\ndenominators: {Dk: "待填写"}\ncontext: []\n---\n\n# 开工记录\n';
/** A start record needs a baseline; one that names no kosmo commit (the koine commit is not read). */
const NO_BASELINE = 'baseline: [koine@0000000]';

/** The files of the first commit. */
const BASE: Record<string, string> = {
  // The table spec (docs/governance/metadata.md#表类型): the extractor reads the plan and status tables by it.
  'docs/governance/metadata.md': SPEC_PAGE_IN_REPOS,
  'docs/governance/documents.md': documentsPageInRepos({ governance: ['docs/governance/metadata.md'], frozen: FROZEN_PAGE_RULES }),
  // The pages of the frozen IDs, with ADR-0003 to ADR-0007 after the two of this test.
  ...frozenPagesInRepos({ adrs: [3, 4, 5, 6, 7] }),
  'AGENTS.md': '# AGENTS\n', 'plans/kosmo.md': PROJECT_PLAN, 'plans/kosmo-0.1.md': plan([0, 1, 2, 4]),
  'progress/projects/kosmo-0.1.md': STATUS, 'docs/decisions/0001-a.md': adr(1, 'a'),
  'docs/decisions/0002-b.md': adr(2, 'b'), 'docs/architecture/a.md': '# A\n\nArch.\n',
  // A proposal carries front matter (sources/front-matter.ts).
  'docs/proposals/p.md': '---\nkind: proposal\nstatus: open\n---\n\n# P\n', 'docs/other.md': '# Other\n', 'docs/governance/g.md': '# G\n',
  'templates/task-start.md': START_TEMPLATE,
};
BASE['README.md'] = readmeLinking(Object.keys(BASE));
const T00_START = `${H}/2026-11-02-f00-t00-start.md`;
const t00Start = (k1: string, k2: string, ks: string, other: string) => record('start', T(0), [
  `- 照 ADR-0001，见 [提案](../../../docs/proposals/p.md)、[其他](../../../${other})、\`docs/new.md\`。`,
  '- 常读：[AGENTS](../../../AGENTS.md)、`plans/kosmo-0.1.md`。',
  `- 实现仓库：kosmo@${k1.slice(0, 7)}:docs/x.md、kosmo@${k1.slice(0, 7)}:docs/gone.md、kosmo@${ks.slice(0, 7)}:docs/side.md、kosmo@abcdef0:docs/x2.md、`
    + `https://github.com/casxi-lab/kosmo/blob/${k2}/docs/z.md，以及 \`docs/y.md\`。`,
], [`baseline: [kosmo@${k1.slice(0, 7)}]`]);
const T01_START = `${H}/2026-11-04-f00-t01-start.md`;
const T01_START_TEXT = record('start', T(1), [
  `- 依赖：\`${T00_START}\`；决定：[决定](2026-11-03-f00-t01-decision.md)。`, '- 见 [架构](../../../docs/architecture/a.md) 与 ADR-0002。',
  '- kosmo 中的 `docs/w.md`（这份记录的 `baseline` 没有 kosmo 的提交）。',
], ['baseline: [koine@0000000]'], '2026-11-04');

const tmp = tempDir('replay');
const root = join(tmp.dir, 'repos');
const koine = join(root, 'casxi-build');
const kosmoDir = join(root, 'kosmo');
// The pin of the invented koine's own lock of the frozen CAS files (frozenPagesInRepos).
const ENV = () => ({ ...process.env, ...FROZEN_LOCK_ENV_IN_REPOS, CASXI_REPOS: root });
let C = '', K1 = '', K2 = '', KS = '';
const commits: Record<string, string> = {};

beforeAll(() => {
  initRepo(kosmoDir, 'https://github.com/casxi-lab/kosmo.git');
  K1 = commitFiles(kosmoDir, { 'docs/x.md': '# x\n', 'docs/y.md': '# y\n' }, 'one');
  git(kosmoDir, 'checkout', '--quiet', '-b', 'side');
  KS = commitFiles(kosmoDir, { 'docs/side.md': '# side\n' }, 'side');
  git(kosmoDir, 'checkout', '--quiet', 'main');
  K2 = commitFiles(kosmoDir, { 'docs/z.md': '# z\n' }, 'two');
  git(kosmoDir, 'update-ref', 'refs/remotes/origin/main', K2);

  initRepo(koine, 'https://github.com/casxi-lab/koine.git');
  /** Commit `files` with a README.md that links every file of the commit (those of the index, and `files`). */
  const step = (name: string, files: Record<string, string>) => {
    const paths = [...git(koine, 'ls-files').split('\n').filter(Boolean), ...Object.keys(files)];
    commits[name] = commitFiles(koine, { ...files, 'README.md': readmeLinking(paths) }, name);
  };
  step('base', BASE);
  step('t00-start', { [T00_START]: t00Start(K1, K2, KS, 'docs/other.md'), 'docs/new.md': '# new\n' });
  step('t00-close', { [`${H}/2026-11-03-f00-t00-close.md`]: record('close', T(0), ['Closed.'], [], '2026-11-03') });
  step('t01-decision', { [`${H}/2026-11-03-f00-t01-decision.md`]: record('decision', T(1), ['Decided.'], [], '2026-11-03') });
  // T01's start record comes on a side branch, merged after main has moved on: A is off the
  // first-parent chain, and S is A's parent, not the merge's first parent.
  git(koine, 'checkout', '--quiet', '-b', 't01');
  step('t01-start', { [T01_START]: T01_START_TEXT });
  git(koine, 'checkout', '--quiet', 'main');
  step('main-moves', { 'docs/unrelated.md': '# Unrelated\n' });
  git(koine, 'merge', '--quiet', '--no-ff', '-m', 'merge t01', 't01');
  step('t01-close', { [`${H}/2026-11-05-f00-t01-close.md`]: record('close', T(1), ['Closed.'], [], '2026-11-05') });
  step('t02-start', { [`${H}/2026-11-05-f00-t02-start.md`]: record('start', T(2), ['ADR-0001.'], [NO_BASELINE], '2026-11-05') });
  step('t03-start', { 'plans/kosmo-0.1.md': plan([0, 1, 2, 3, 4]), [`${H}/2026-11-06-f00-t03-start.md`]: record('start', T(3), ['ADR-0001.'], [NO_BASELINE], '2026-11-06') });
  step('t03-close', { [`${H}/2026-11-06-f00-t03-close.md`]: record('close', T(3), ['Closed.'], [], '2026-11-06') });
  // T04: the start record later by path is added first.
  step('t04-start-b', { [`${H}/2026-11-08-f00-t04-start.md`]: record('start', T(4), ['Second.'], [NO_BASELINE], '2026-11-08') });
  step('t04-start-a', { [`${H}/2026-11-07-f00-t04-start.md`]: record('start', T(4), [`见 [另一份](2026-11-08-f00-t04-start.md) 与 ADR-0001。`], [NO_BASELINE], '2026-11-07') });
  step('t04-close', { [`${H}/2026-11-09-f00-t04-close.md`]: record('close', T(4), ['Closed.'], [], '2026-11-09') });
  // T01's start record is removed and added again: A is still the oldest commit that adds it.
  git(koine, 'rm', '--quiet', T01_START);
  step('t01-start-removed', {});
  step('t01-start-again', { [T01_START]: T01_START_TEXT });
  // The other document is archived; the record's link follows it.
  git(koine, 'rm', '--quiet', 'docs/other.md');
  step('archive', { 'archive/docs/other.md': '# Other\n', [T00_START]: t00Start(K1, K2, KS, 'archive/docs/other.md') });
  C = commits.archive;
  git(koine, 'update-ref', 'refs/remotes/origin/main', C);
});
afterAll(() => tmp.remove());

/** What git shows of a repository (read with GIT_OPTIONAL_LOCKS=0). */
function gitState(dir: string): string[] {
  const run = (...args: string[]) => execFileSync('git', ['-c', 'core.fsmonitor=false', ...args], { cwd: dir, env: { ...GIT_ENV, GIT_OPTIONAL_LOCKS: '0' } }).toString();
  const index = readFileSync(run('rev-parse', '--path-format=absolute', '--git-path', 'index').trim());
  return [run('status', '--porcelain=v2', '--branch', '--untracked-files=all'), run('for-each-ref', '--format=%(refname) %(objectname)'), run('rev-parse', 'HEAD'),
    createHash('sha256').update(index).digest('hex'), run('count-objects', '-v')];
}

async function run(argv: string[], env: NodeJS.ProcessEnv = ENV()): Promise<ReplayRun & { progress: string[] }> {
  const progress: string[] = [];
  const r = await replay(argv, env, line => progress.push(line));
  return { ...r, progress };
}

describe('a replay of invented repositories', () => {
  let first: ReplayRun & { progress: string[] };
  let r: Replay;
  let before: string[][];
  const work = () => join(tmp.dir, 'work');
  const pairsOf = (task: string) => r.pairs.filter(p => p.task === task).map(p => {
    const { task: _t, ...rest } = p;
    return rest;
  });

  beforeAll(async () => {
    before = [gitState(koine), gitState(kosmoDir)];
    first = await run(['--work', work(), '--json']);
    r = JSON.parse(first.stdout) as Replay;
  }, 120_000);

  it('exits 0 and reads koine at origin/main and kosmo at its origin/main', () => {
    expect(first.stderr).toBe('');
    expect(first.code).toBe(0);
    expect(r.repos).toEqual([{ key: 'casxi-build', head: C }, { key: 'kosmo', head: K2 }]);
    expect(r.unread).toEqual(['krepi', 'kalyx', 'kyto', 'kamp', 'krino', 'kyklo', 'casxi-cas', 'casxi-system']);
    expect(first.progress).toEqual([
      expect.stringMatching(/^bundle 1\/4 [0-9a-f]{8} made in /), expect.stringMatching(/^bundle 2\/4 /), expect.stringMatching(/^bundle 3\/4 /), expect.stringMatching(/^bundle 4\/4 /),
    ]);
  });

  it('replays the tasks with a start and a close record, the first start record by path, and A and S', () => {
    expect(r.tasks.map(t => [t.task, t.start, t.records, t.added, t.s])).toEqual([
      [T(0), T00_START, 2, commits['t00-start'], commits.base],
      [T(1), `${H}/2026-11-04-f00-t01-start.md`, 3, commits['t01-start'], commits['t01-decision']],
      [T(4), `${H}/2026-11-07-f00-t04-start.md`, 3, commits['t04-start-a'], commits['t04-start-b']],
    ]);
    // T02 has no close record; T03's row came with its start record, so S has no such task.
    expect(r.excluded).toEqual([{
      task: T(3), project: 'kosmo', start: `${H}/2026-11-06-f00-t03-start.md`, added: commits['t03-start'], s: commits['t02-start'], reason: `unknown task: ${T(3)}`,
    }]);
  });

  it('gives every pair its status and coverage', () => {
    const c = (path: string, fields: Partial<ReplayPair>): Partial<ReplayPair> => ({ repo: 'casxi-build', path, form: 'text', ...fields });
    const k = (path: string, commit: string, fields: Partial<ReplayPair>, form: ReplayPair['form'] = 'commit'): Partial<ReplayPair> => ({ repo: 'kosmo', path, form, commit, ...fields });
    const uncovered = { status: 'counted' as const, coverage: 'uncovered' as const, coveredB: false };
    expect(pairsOf(T(0))).toEqual([
      c('AGENTS.md', { status: 'routine' }),
      c('docs/decisions/0001-a.md', { status: 'counted', coverage: 'pointer', kind: 'adr', coveredB: true, namedBy: ['task-row'] }),
      c('docs/new.md', { status: 'own' }),                                        // added with the start record: not before it
      c('docs/other.md', { ...uncovered, namedBy: [] }),                           // archived at C, cited by its archive path
      c('docs/proposals/p.md', { status: 'counted', coverage: 'named', coveredB: false, namedBy: ['task-row'] }),
      c('plans/kosmo-0.1.md', { status: 'routine' }),
      k('docs/gone.md', K1.slice(0, 7), { status: 'own' }),                        // not at the commit named
      k('docs/side.md', KS.slice(0, 7), { status: 'unreadable' }),                 // a commit the head does not reach
      k('docs/x.md', K1.slice(0, 7), uncovered),
      k('docs/x2.md', 'abcdef0', { status: 'unreadable' }),                        // no such commit
      k('docs/y.md', K1.slice(0, 7), uncovered, 'backtick'),                       // at the baseline's commit
      k('docs/z.md', K2, uncovered),                                               // a blob link
    ]);
    expect(pairsOf(T(1))).toEqual([
      c('docs/architecture/a.md', { status: 'counted', coverage: 'pointer', kind: 'architecture', coveredB: true, namedBy: ['task-row'] }),
      // Cited only in the shared-criteria block's code: a pointer in reading A, not in reading B.
      c('docs/decisions/0002-b.md', { status: 'counted', coverage: 'pointer', kind: 'adr', coveredB: false, namedBy: ['shared-criteria'] }),
      c(T00_START, { status: 'counted', coverage: 'segment', kind: 'dependency', coveredB: true, namedBy: [] }),
      c(`${H}/2026-11-03-f00-t01-decision.md`, { status: 'own' }),               // the task's own record, before the start
      { repo: 'kosmo', path: 'docs/w.md', form: 'backtick', status: 'unreadable' },  // no commit: the record has no baseline
    ]);
    expect(pairsOf(T(4))).toEqual([
      c('docs/decisions/0001-a.md', { ...uncovered, namedBy: [] }),
      c(`${H}/2026-11-08-f00-t04-start.md`, { status: 'own' }),
    ]);
  });

  it('gives each task its slice bytes, routine bytes and must-read', async () => {
    const routine = ['AGENTS.md', 'README.md', 'docs/governance/documents.md', 'docs/governance/g.md', 'docs/governance/metadata.md', 'plans/kosmo-0.1.md', 'plans/kosmo.md', 'progress/projects/kosmo-0.1.md', 'templates/task-start.md'];
    const bytes = routine.reduce((n, p) => n + Buffer.byteLength(BASE[p]), 0);
    const t0 = r.tasks[0];
    const bundles = readdirSync(join(work(), 'bundles'));
    const data = join(work(), 'bundles', bundles.find(b => b.startsWith(commits.base))!, 'data');
    const s = JSON.parse((await slice([T(0), '--json', '--data', data], ENV())).stdout) as Slice;
    expect(t0).toEqual(expect.objectContaining({
      bytes: s.bytes, keptBytes: s.keptBytes, truncated: false, routineBytes: bytes, mustRead: s.keptBytes + bytes,
      pairs: { counted: 6, own: 2, routine: 2, unreadable: 2 }, coverage: { segment: 0, pointer: 1, named: 1, uncovered: 4 }, coveredB: 1,
    }));
    expect(s.bytes).toBeGreaterThan(0);
  });

  it('sums the figures per project and for the five', () => {
    const kosmo = r.projects[2];
    expect(r.projects.map(p => [p.project, p.tasks, p.excluded])).toEqual([['krepi', 0, 0], ['kalyx', 0, 0], ['kosmo', 3, 1], ['kyto', 0, 0], ['koine', 0, 0]]);
    expect(kosmo).toEqual(expect.objectContaining({
      pairs: { counted: 10, own: 4, routine: 2, unreadable: 3 }, coverage: { segment: 1, pointer: 3, named: 1, uncovered: 5 },
      recall: { covered: 4, counted: 10, percent: 40 }, recallB: { covered: 3, counted: 10, percent: 30 },
      koine: { covered: 4, counted: 7, percent: 57.14 }, repos: { covered: 0, counted: 3, percent: 0 }, truncated: 0,
    }));
    expect({ ...r.total, project: 'kosmo' }).toEqual(kosmo);
    expect(r.projects[1].recall).toEqual({ covered: 0, counted: 0, percent: null });
    // The summary's must-read is krepi's, which has no task here (the header says why).
    expect(r.summary).toEqual({ recall: kosmo.recall, krepiMustRead: { max: null } });
  });

  it('writes the same figures as text', async () => {
    const t = await run(['--work', work()]);
    expect(t.code).toBe(0);
    const lines = t.stdout.split('\n');
    expect(lines[0]).toBe(`replay  casxi-build@${C}  pinned kosmo@${K2}  not read krepi kalyx kyto kamp krino kyklo casxi-cas casxi-system`);
    expect(lines[3]).toMatch(/^project  kosmo  tasks 3, excluded 1  pairs counted 10, own 4, routine 2, unreadable 3  coverage segment 1, pointer 3, named 1, uncovered 5  recall A 40\.00% \(4\/10\), B 30\.00% \(3\/10\); koine 57\.14% \(4\/7\), repositories 0\.00% \(0\/3\)  bytes median \d+, max \d+, truncated 0  kept median \d+, max \d+  must-read median \d+, max \d+ \(kosmo\/0\.1\/F00\/T0\d\)$/);
    for (const [i, p] of [[1, 'krepi'], [2, 'kalyx']] as const) expect(lines[i]).toMatch(new RegExp(`^project  ${p}  tasks 0, excluded 0  .* recall A - \\(0\\/0\\), B - \\(0\\/0\\); .* must-read median -, max -$`));
    expect(lines[6]).toMatch(/^total  tasks 3, excluded 1  /);
    expect(lines[7]).toBe('summary  recall 40.00% (4/10), the five projects, reading A');
    expect(lines[8]).toBe('summary  krepi must-read max - bytes');
    expect(lines[9]).toMatch(new RegExp(`^task  ${T(0)}  ${T00_START}  added ${commits['t00-start'].slice(0, 8)}  s ${commits.base.slice(0, 8)}  bytes \\d+, kept \\d+, routine \\d+, must-read \\d+  pairs counted 6, own 2, routine 2, unreadable 2  covered A 1, B 1$`));
    expect(lines.slice(10)).toEqual([
      expect.stringMatching(new RegExp(`^task  ${T(1)}  .*covered A 3, B 2$`)), expect.stringMatching(new RegExp(`^task  ${T(4)}  .*covered A 0, B 0$`)),
      `excluded  ${T(3)}  ${H}/2026-11-06-f00-t03-start.md  added ${commits['t03-start'].slice(0, 8)}  s ${commits['t02-start'].slice(0, 8)}  unknown task: ${T(3)}`, '',
    ]);
  });

  it('reuses the bundles, or makes them again in a new work directory, with the same JSON byte for byte', async () => {
    const again = await run(['--work', work(), '--json']);
    expect(again.progress.every(l => / reused$/.test(l))).toBe(true);
    expect(again.stdout).toBe(first.stdout);
    const fresh = await run(['--work', join(tmp.dir, 'work-2'), '--json', '--ref', `kosmo=${K2}`, '--ref', 'casxi-build=origin/main']);
    expect(fresh.progress.every(l => / made in /.test(l))).toBe(true);
    // The same commits written otherwise: the same JSON.
    expect(fresh.stdout).toBe(first.stdout);
  }, 120_000);

  it('writes only the bundles and the parse cache, and changes nothing in the repositories', () => {
    expect(readdirSync(work()).sort()).toEqual(['bundles', 'cache']);
    expect(readdirSync(join(work(), 'bundles')).every(b => /^[0-9a-f]{40}-[0-9a-f]{12}$/.test(b))).toBe(true);
    expect(readdirSync(join(work(), 'bundles', readdirSync(join(work(), 'bundles'))[0])).sort()).toEqual(['data', 'sync.json', 'sync.log']);
    expect([gitState(koine), gitState(kosmoDir)]).toEqual(before);
  });

  it('pins a repository at a revision for every bundle', async () => {
    const k1 = await run(['--work', join(tmp.dir, 'work-3'), '--json', '--ref', `kosmo=${K1.slice(0, 8)}`]);
    const out = JSON.parse(k1.stdout) as Replay;
    expect(out.repos[1]).toEqual({ key: 'kosmo', head: K1 });
    // At K1 the blob link's commit K2 is not reachable from the head.
    expect(out.pairs.find(p => p.path === 'docs/z.md')?.status).toBe('unreadable');
    // Other pins are other bundles, also in a work directory that has bundles of the same S.
    const other = await run(['--work', work(), '--json', '--ref', `kosmo=${K1}`]);
    expect(other.progress.every(l => / made in /.test(l))).toBe(true);
    expect(JSON.parse(other.stdout).pairs).toEqual(out.pairs);
    expect((await run(['--work', work(), '--json'])).progress.every(l => / reused$/.test(l))).toBe(true);
  }, 180_000);
});

describe('exit codes', () => {
  it('is 2 on a usage error', async () => {
    const r = await run(['--json']);
    expect(r.code).toBe(2);
    expect(r.stderr).toMatch(/^missing --work <dir>\nusage: npm run replay -- /);
    expect((await run(['--work', 'w', '--ref', 'kyma=main'])).code).toBe(2);
  });

  it('is 1 when koine is missing or a revision does not resolve', async () => {
    const none = await run(['--work', join(tmp.dir, 'w-none')], { ...process.env, CASXI_REPOS: join(tmp.dir, 'no-repos') });
    expect([none.code, none.stdout]).toEqual([1, '']);
    expect(none.stderr).toMatch(/^koine cannot be read: there is no git checkout at /);
    const c = await run(['--work', join(tmp.dir, 'w-c'), '--ref', 'casxi-build=no-such-rev']);
    expect([c.code, c.stderr]).toEqual([1, 'koine cannot be read: casxi-build: "no-such-rev" does not resolve to a commit\n']);
    const k = await run(['--work', join(tmp.dir, 'w-k'), '--ref', 'kosmo=no-such-rev']);
    expect([k.code, k.stderr]).toEqual([1, 'kosmo: "no-such-rev" does not resolve to a commit\n']);
    const gone = await run(['--work', join(tmp.dir, 'w-g'), '--ref', 'kalyx=main']);
    expect(gone.code).toBe(1);
    expect(gone.stderr).toMatch(/^kalyx: there is no git checkout at /);
  });

  it('is 1 when the extractor cannot make a bundle at S', async () => {
    const other = join(tmp.dir, 'bad');
    const k = join(other, 'casxi-build');
    initRepo(k, 'https://github.com/casxi-lab/koine.git');
    // A stage plan without a milestone table or a queue is an error of the extractor. The table spec names the projects
    // replayed (replayProjects: kosmo is founded in its project key table).
    commitFiles(k, {
      'docs/governance/metadata.md': SPEC_PAGE_IN_REPOS,
      'plans/kosmo-0.1.md': `# kosmo 0.1\n\n| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |\n| --- | --- | --- | --- | --- | --- |\n${ROWS[0]}\n`,
    }, 'base');
    commitFiles(k, { [T00_START]: record('start', T(0), ['x']) }, 'start');
    const head = commitFiles(k, { [`${H}/2026-11-03-f00-t00-close.md`]: record('close', T(0), ['x']) }, 'close');
    const r = await run(['--work', join(tmp.dir, 'w-bad'), '--ref', `casxi-build=${head}`], { ...process.env, CASXI_REPOS: other });
    expect([r.code, r.stdout]).toEqual([1, '']);
    expect(r.stderr).toMatch(/^the extractor exited 1 at casxi-build@[0-9a-f]{40} \(log: .*sync\.log\)\n$/);
  }, 60_000);
});
