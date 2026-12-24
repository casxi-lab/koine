// The replay command's `--active <project>` (replay/main.ts) end to end, against an invented koine
// (tests/lib/temp-repo.ts) as CASXI_REPOS (its stages kosmo's: a koine with krepi stages keeps the retired krepi ID
// ledger, whose lock an invented repository cannot satisfy, koine/0.3/A01/T01 batch 3): a kosmo 0.1 stage whose 推进队列 holds a COMPLETE task,
// an IN PROGRESS one, one whose dependency is not COMPLETE, one BLOCKED by a stop condition (TS-07),
// an idle reserved row (the SR line names it and no finding is open), and three PLANNED ones, of
// which the slots (3 by TS-17) take the first two; and a kosmo 0.2 stage, instantiated but not
// current, whose first task the extractor also puts in a slot. It checks the entries (those of the
// current stage the extractor puts in a slot, by queue), each one's must-read against the real slice
// command on the bundle of C and the routine documents' bytes, the text output, the reuse of the
// bundle, a project with no stage, and the exit codes; and, without repositories, which entries of
// a bundle's entities are taken.

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Entity, Project, Task } from '../../shared/model.ts';
import type { ReplayActive } from '../../shared/replay.ts';
import type { Slice } from '../../shared/slice.ts';
import { activeEntries, replay, type ReplayRun } from '../../replay/main.ts';
import { slice } from '../../slice/main.ts';
import { documentsPageInRepos, FROZEN_LOCK_ENV_IN_REPOS, FROZEN_PAGE_RULES, frozenPagesInRepos, readmeLinking, SPEC_PAGE_IN_REPOS } from '../lib/spec-setup.ts';
import { commitFiles, git, initRepo, tempDir } from '../lib/temp-repo.ts';

const T = (n: number) => `kosmo/0.1/F00/T0${n}`;
const text = (lines: string[]) => `${lines.join('\n')}\n`;

const PROJECT_PLAN = text([
  '# kosmo 交付计划', '', '## 版本', '',
  '| 版本 | 主题 | 内容 | 配对与外部前提 | 计划与状态 |', '| --- | --- | --- | --- | --- |',
  '| 0.1 | 一 | 二 | — | [0.1 阶段计划](kosmo-0.1.md)、[0.1 阶段状态](../progress/projects/kosmo-0.1.md) |',
  '| 0.2 | 三 | 四 | — | [0.2 阶段计划](kosmo-0.2.md)、[0.2 阶段状态](../progress/projects/kosmo-0.2.md) |',
  // Guardrail 9, which the stage checks read (extractor/sources/stages.ts).
  '', '链深只计未完成任务、含自身，链深上限见下面的 [小表](#链深上限)。', '', '#### 链深上限', '', '| 链深上限 | 说明 |', '| --- | --- |', '| 13 | — |',
]);
/** A stage plan of milestone F00 with `rows` (Task ID, deps) in queue order, and `lead` before the tables. */
const stagePlan = (version: string, rows: [string, string][], lead: string[] = []) => text([
  `# kosmo ${version} 阶段里程碑`, '', '## 共用判据', '', '**AT：** 测试。', ...lead, '',
  '## 功能里程碑', '', '| ID | 成果 | 关闭条件 |', '| --- | --- | --- |', `| kosmo/${version}/F00 | 基座 | 全部 COMPLETE |`, '',
  '## 功能任务', '', `### kosmo/${version}/F00 基座`, '',
  '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |', '| --- | --- | --- | --- | --- | --- |',
  ...rows.map(([id, deps]) => `| ${id} | 交付 | ${deps} | D1：写。 | — | S；1 PR |`), '',
  '## 推进队列', '', '| 位次 | Task ID | 预留 | 目标 |', '| --- | --- | --- | --- |', ...rows.map(([id], i) => `| ${i + 1} | \`${id}\` | ${id === T(4) ? '是' : '—'} | 第 ${i + 1} |`),
]);
/** A status page: the milestone's status row (the stage checks want one), then the tasks' `rows` (ID, work state, note). */
const statusPage = (version: string, rows: [string, string, string][]) => text([
  `# kosmo ${version} 阶段状态`, '', '## 里程碑', '', '| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |',
  `| kosmo/${version}/F00 | ${rows.every(([, work]) => work === 'PLANNED') ? 'PLANNED' : 'IN PROGRESS'} | NOT RUN | 基座 |`, '',
  '## 任务', '', '| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |',
  ...rows.map(([id, work, note]) => `| ${id} | ${work} | ${work === 'COMPLETE' ? 'PASS' : 'NOT RUN'} | ${note} |`),
]);

/** The files of the one commit, C (with the page of the document checks and a README.md that links every file). */
const FILES: Record<string, string> = {
  // The table spec (docs/governance/metadata.md#表类型): the extractor reads the plan and status tables by it.
  'docs/governance/metadata.md': SPEC_PAGE_IN_REPOS,
  'docs/governance/documents.md': documentsPageInRepos({ governance: ['docs/governance/metadata.md'], frozen: FROZEN_PAGE_RULES }),
  ...frozenPagesInRepos(),
  'AGENTS.md': '# AGENTS\n', 'CONTRIBUTING.md': '# Contributing\n', 'plans/kosmo.md': PROJECT_PLAN,
  'plans/kosmo-0.1.md': stagePlan('0.1', [
    [T(0), '—'], [T(1), `\`${T(0)}\``], [T(2), `\`${T(1)}\``], [T(3), '—'], [T(4), '—'], [T(5), '—'], [T(6), '—'], [T(7), '—'],
  ], ['', `**SR：预留任务**：\`${T(4)}\` 是预留行（推进队列的“预留”列），有归属它、尚未处置的发现时才可执行。`]),
  'progress/projects/kosmo-0.1.md': statusPage('0.1', [
    [T(0), 'COMPLETE', '—'], [T(1), 'IN PROGRESS', '批 1'], [T(2), 'PLANNED', '—'], [T(3), 'BLOCKED', '按 TS-07 第 1 项停止，预算用尽'],
    [T(4), 'PLANNED', '预留'], [T(5), 'PLANNED', '—'], [T(6), 'PLANNED', '—'], [T(7), 'PLANNED', '—'],
  ]),
  'plans/kosmo-0.2.md': stagePlan('0.2', [['kosmo/0.2/F00/T00', '—']]),
  'progress/projects/kosmo-0.2.md': statusPage('0.2', [['kosmo/0.2/F00/T00', 'PLANNED', '—']]),
  'docs/governance/g.md': '# G\n\nThe rules.\n', 'templates/task-start.md': '---\nkind: start\ndate: "待填写"\ntask: "待填写"\nbaseline: ["待填写"]\ndenominators: {Dk: "待填写"}\ncontext: []\n---\n\n# 开工记录\n',
  'docs/other.md': '# Other\n',
};
FILES['README.md'] = readmeLinking(Object.keys(FILES));
/** The routine documents of a kosmo 0.1 task at C. */
const ROUTINE = ['AGENTS.md', 'CONTRIBUTING.md', 'README.md', 'docs/governance/documents.md', 'docs/governance/g.md', 'docs/governance/metadata.md', 'plans/kosmo-0.1.md', 'plans/kosmo.md', 'progress/projects/kosmo-0.1.md', 'templates/task-start.md'];

const tmp = tempDir('replay-active');
const root = join(tmp.dir, 'repos');
const koine = join(root, 'casxi-build');
// The pin of the invented koine's own lock of the frozen CAS files (frozenPagesInRepos).
const ENV = () => ({ ...process.env, ...FROZEN_LOCK_ENV_IN_REPOS, CASXI_REPOS: root });
let C = '';

beforeAll(() => {
  initRepo(koine, 'https://github.com/casxi-lab/koine.git');
  C = commitFiles(koine, FILES, 'base');
  git(koine, 'update-ref', 'refs/remotes/origin/main', C);
});
afterAll(() => tmp.remove());

async function run(argv: string[], env: NodeJS.ProcessEnv = ENV()): Promise<ReplayRun & { progress: string[] }> {
  const progress: string[] = [];
  const r = await replay(argv, env, line => progress.push(line));
  return { ...r, progress };
}

describe('--active kosmo on an invented stage', () => {
  const work = () => join(tmp.dir, 'work');
  let first: ReplayRun & { progress: string[] };
  let r: ReplayActive;

  beforeAll(async () => {
    first = await run(['--active', 'kosmo', '--work', work(), '--json']);
    r = JSON.parse(first.stdout) as ReplayActive;
  }, 120_000);

  it('exits 0 with one bundle, of C, and reads koine at origin/main', () => {
    expect([first.code, first.stderr]).toEqual([0, '']);
    expect(first.progress).toEqual([expect.stringMatching(new RegExp(`^bundle 1/1 ${C.slice(0, 8)} made in `))]);
    expect(readdirSync(join(work(), 'bundles'))).toEqual([expect.stringMatching(new RegExp(`^${C}-[0-9a-f]{12}$`))]);
    expect(r.repos).toEqual([{ key: 'casxi-build', head: C }]);
    expect(r.project).toBe('kosmo');
    expect(r.version).toBe('kosmo@0.1');
  });

  it('takes the entries in an active slot of the current stage, by queue, and no other task', () => {
    // Not taken: T00 (COMPLETE), T02 (its dependency T03 is not COMPLETE), T03 (BLOCKED by TS-07),
    // T04 (an idle reserved row), T07 (after the three slots), kosmo/0.2/F00/T00 (not the current stage).
    expect(r.tasks.map(t => [t.task, t.queue, t.work])).toEqual([[T(1), 2, 'IN PROGRESS'], [T(5), 6, 'PLANNED'], [T(6), 7, 'PLANNED']]);
    const core = JSON.parse(readFileSync(join(work(), 'bundles', readdirSync(join(work(), 'bundles'))[0], 'data', 'core.json'), 'utf8')) as { entities: Entity[] };
    const tasks = core.entities.filter((e): e is Task => e.kind === 'task');
    expect(tasks.map(t => [t.id, t.work, t.reserved !== undefined, t.activeComputed ?? false])).toEqual([
      [T(0), 'COMPLETE', false, false], [T(1), 'IN PROGRESS', false, true], [T(2), 'PLANNED', false, false], [T(3), 'BLOCKED', false, false],
      [T(4), 'PLANNED', true, false], [T(5), 'PLANNED', false, true], [T(6), 'PLANNED', false, true], [T(7), 'PLANNED', false, false],
      ['kosmo/0.2/F00/T00', 'PLANNED', false, true],
    ]);
  });

  it('gives each entry the bytes kept of its slice at C plus its routine documents\' bytes as its must-read', async () => {
    const routineBytes = ROUTINE.reduce((n, p) => n + Buffer.byteLength(FILES[p]), 0);
    const data = join(work(), 'bundles', readdirSync(join(work(), 'bundles'))[0], 'data');
    for (const t of r.tasks) {
      const s = JSON.parse((await slice([t.task, '--json', '--data', data], ENV())).stdout) as Slice;
      expect(t, t.task).toEqual({ ...t, bytes: s.bytes, keptBytes: s.keptBytes, truncated: s.truncated, routineBytes, mustRead: s.keptBytes + routineBytes });
      expect(s.keptBytes).toBeGreaterThan(0);
    }
    const top = [...r.tasks].sort((a, b) => b.mustRead - a.mustRead)[0];
    expect(r.mustRead).toEqual(expect.objectContaining({ max: top.mustRead, task: top.task }));
  });

  it('writes the same figures as text, and the same JSON byte for byte when it reuses the bundle', async () => {
    const t = await run(['--active', 'kosmo', '--work', work()]);
    expect(t.progress).toEqual([`bundle 1/1 ${C.slice(0, 8)} reused`]);
    const lines = t.stdout.split('\n');
    expect(lines[0]).toBe(`replay  casxi-build@${C}  pinned -  not read krepi kalyx kosmo kyto kamp krino kyklo casxi-cas casxi-system`);
    expect(lines[1]).toBe(`active  kosmo  version kosmo@0.1  entries 3  must-read median ${r.mustRead.median}, max ${r.mustRead.max} (${r.mustRead.task})`);
    expect(lines.slice(2)).toEqual([
      ...r.tasks.map(x => `task  ${x.task}  queue ${x.queue}  ${x.work}  bytes ${x.bytes}, kept ${x.keptBytes}, routine ${x.routineBytes}, must-read ${x.mustRead}`), '',
    ]);
    expect((await run(['--active', 'kosmo', '--work', work(), '--json'])).stdout).toBe(first.stdout);
  }, 120_000);

  it('writes no entry, and exits 0, for a project without a current stage', async () => {
    const k = await run(['--active', 'kalyx', '--work', work(), '--json']);
    expect(k.code).toBe(0);
    expect(JSON.parse(k.stdout)).toEqual({ repos: r.repos, unread: r.unread, project: 'kalyx', tasks: [], mustRead: { median: null, max: null } });
    expect((await run(['--active', 'kalyx', '--work', work()])).stdout.split('\n')[1]).toBe('active  kalyx  version -  entries 0  must-read median -, max -');
  }, 120_000);
});

describe('--active exit codes', () => {
  it('is 2 for an unknown project, a project given twice or none', async () => {
    const unknown = await run(['--active', 'kyma', '--work', join(tmp.dir, 'w')]);
    expect(unknown.code).toBe(2);
    expect(unknown.stderr).toMatch(/^--active kyma: unknown project \(known: krepi, kalyx, kosmo, kyto, koine\)\nusage: npm run replay -- \[--active <project>\] /);
    expect((await run(['--active', 'kosmo', '--active', 'kalyx', '--work', join(tmp.dir, 'w')])).code).toBe(2);
    expect((await run(['--active', '--work', join(tmp.dir, 'w')])).code).toBe(2);
  });

  it('is 1 when koine is missing', async () => {
    const none = await run(['--active', 'kosmo', '--work', join(tmp.dir, 'w-none')], { ...process.env, CASXI_REPOS: join(tmp.dir, 'no-repos') });
    expect([none.code, none.stdout]).toEqual([1, '']);
    expect(none.stderr).toMatch(/^koine cannot be read: there is no git checkout at /);
  });
});

describe('the entries taken from a bundle', () => {
  const project = (currentVersion?: string) => ({ id: 'kosmo', kind: 'project', ...(currentVersion ? { currentVersion } : {}) }) as unknown as Project;
  const task = (id: string, version: string, queue: number | undefined, activeComputed?: boolean) =>
    ({ id, kind: 'task', version, ...(queue !== undefined ? { queue } : {}), ...(activeComputed !== undefined ? { activeComputed } : {}) }) as unknown as Task;
  const entities: Entity[] = [
    project('kosmo@0.1'), task('kosmo/0.1/F00/T03', 'kosmo@0.1', 3, true), task('kosmo/0.1/F00/T01', 'kosmo@0.1', 1, true),
    task('kosmo/0.1/F00/T02', 'kosmo@0.1', 2, false), task('kosmo/0.1/F00/T04', 'kosmo@0.1', 4), task('kosmo/0.2/F00/T00', 'kosmo@0.2', 1, true),
    task('kalyx/0.2/F00/T00', 'kalyx@0.2', 1, true),
  ];

  it('are the current stage\'s tasks the extractor puts in a slot, by queue', () => {
    expect(activeEntries(entities, 'kosmo')).toEqual({ version: 'kosmo@0.1', tasks: [entities[2], entities[1]] });
  });

  it('are none without a current stage or a project', () => {
    expect(activeEntries([project(), ...entities.slice(1)], 'kosmo')).toEqual({ tasks: [] });
    expect(activeEntries(entities, 'kalyx')).toEqual({ tasks: [] });
  });
});
