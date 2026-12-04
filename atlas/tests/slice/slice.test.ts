// The slice command (slice/main.ts, `npm run slice`): the mandatory layer of one task's context,
// read from an existing bundle. Each kind of segment, in each way it is written, with a task that
// has it and one that does not; the order of the segments; the cap (exactly at it, one byte over,
// cut at a whole line, a multi-byte line, a one-line segment that does not fit); text and --json
// output (the types of shared/slice.ts); exit codes 0, 1 (unknown id, not a task), 2 (usage
// errors, no bundle) and 3 (any other failure). Inputs: small bundles built here (core.json and text shards); CASXI_REPOS is
// an empty directory, so no repository is read. Context entries and pointers: context.test.ts.

import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Entity } from '../../shared/model.ts';
import type { Slice, SliceSegment } from '../../shared/slice.ts';
import { applyCap, CAP, sharedRefs, slice, type Draft, type SliceRun } from '../../slice/main.ts';
import { at, doc, record, SHA, writeBundle, type DocSpec } from './bundle.ts';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const TSX = join(ROOT, 'node_modules', '.bin', 'tsx');

/** Run a program; resolves with its exit code and output (never rejects on a non-zero exit). */
function exec(file: string, args: string[]): Promise<SliceRun> {
  return new Promise(done => {
    execFile(file, args, { cwd: ROOT, encoding: 'utf8' }, (error, stdout, stderr) => {
      done({ code: error ? (typeof error.code === 'number' ? error.code : -1) : 0, stdout, stderr });
    });
  });
}

/** SHA-256 of every file under `dir`, by relative path. */
async function hashes(dir: string): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const name of await readdir(dir, { recursive: true, withFileTypes: true })) {
    if (!name.isFile()) continue;
    const path = join(name.parentPath, name.name);
    out[relative(dir, path)] = createHash('sha256').update(await readFile(path)).digest('hex');
  }
  return out;
}

let tmp: string;
/** The environment of every run: no repository to read. */
let ENV: Record<string, string>;
beforeAll(async () => {
  tmp = await mkdtemp(join(tmpdir(), 'atlas-slice-'));
  await mkdir(join(tmp, 'no-repos'));
  ENV = { CASXI_REPOS: join(tmp, 'no-repos') };
});
afterAll(async () => {
  await rm(tmp, { recursive: true, force: true });
});

// ------------------------------------------------------------------------------------------------
// A small bundle

const T00 = 'krepi/0.1/F00/T00', T01 = 'krepi/0.1/F00/T01', T02 = 'krepi/0.1/F00/T02';

const PLAN = [
  '# krepi 0.1',                                                                                   // 1
  '',
  '## 共用判据',                                                                                    // 3
  '',
  '任务行写“按共用判据 CT”时，指本节对应的内容。',                                                // 5: not a block
  '',
  '**CT：契约任务的共用内容**（适用 `krepi/0.1/F00/T01`）',                                       // 7
  '',
  '- 契约 a：入口表',                                                                              // 9
  '- 契约 b：错误码',                                                                              // 10
  '',
  '**XG：可提取性判据**',                                                                          // 12
  '',
  '- 提取 1',                                                                                      // 14
  '',
  '',
  '## 任务',                                                                                       // 17
  '',
  '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |',
  '| --- | --- | --- | --- | --- | --- |',
  `| ${T00} | 构建缓存 | — | D1：缓存命中。 | — | S；≤1 PR |`,                                      // 21
  `| ${T01} | 契约与提取 | \`${T00}\` | D1：按共用判据 XG 检查。<br>D2：按共用判据 CT；再按共用判据 XG。 | — | M；≤2 PR |`, // 22
  `| ${T02} | 文档 | — | D1：写完。 | — | S；≤1 PR |`,                                           // 23
];
const STATUS = [
  '# krepi 0.1 阶段：当前状态',                                                                   // 1
  '',
  '## 任务',                                                                                       // 3
  '',
  '| ID | 工作状态 | 验证结果 | 说明 |',
  '| --- | --- | --- | --- |',
  `| ${T00} | COMPLETE | PASS | D1 勾选 |`,                                                         // 7
  `| \`${T01}\` | IN PROGRESS | NOT RUN | 批 2 |`,                                                    // 8: backticked id
  '',
  '## 待负责人决定',                                                                               // 10
  '',
  '| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值 |',
  '| --- | --- | --- | --- |',
  `| OD-K01 | 缓存放在哪里 | \`${T01}\` D1 | 放在仓库内 |`,                                       // 14
  `| OD-K04 | 构建机 | \`${T00}\` | 本机 |`,                                                         // 15
  '',
  '### 已决定',                                                                                    // 17
  '',
  '| 编号 | 决定日期 | 结论 | 记入 |',
  '| --- | --- | --- | --- |',
  '| OD-K02 | 2026-11-01 | 采用 A | ADR-0001 |',                                                   // 21
  '',
  '## 发现登记',                                                                                   // 23
  '',
  '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 |',
  '| --- | --- | --- | --- | --- | --- |',
  `| KD-01 | 2026-11-01 | OPEN | 批 1 | 缓存键不稳定 | \`${T01}\` |`,                              // 27
  `| KD-02 | 2026-11-01 | OPEN | 批 1 | 日志太长 | \`${T00}\` |`,                                  // 28
];
const KOINE_STATUS = [
  '# koine 0.1 阶段：当前状态',                                                                   // 1
  '',
  '## 发现登记',                                                                                   // 3
  '',
  '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |',
  '| --- | --- | --- | --- | --- | --- | --- |',
  `| DD-01 | 2026-11-02 | OPEN | 开工 | 读法不同 | 原建议 \`${T00}\` | \`${T01}\` |`,             // 7: column wins
  `| DD-02 | 2026-11-02 | OPEN | 开工 | 无承接 | 交 \`${T01}\` | — |`,                             // 8
  '',
  '### 已处置',                                                                                    // 10
  '',
  '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |',
  '| --- | --- | --- | --- | --- | --- | --- |',
  `| DD-03 | 2026-11-03 | RESOLVED | 批 1 | 已修 | 已处置 | \`${T00}\`、\`${T01}\` |`,              // 14
];

const RECORDS = {
  t00start: record('progress/history/krepi/2026-10-28-f00-t00-start.md', 'start', '2026-10-28', T00),
  t00b1: record('progress/history/krepi/2026-10-29-f00-t00-batch1.md', 'batch', '2026-10-29', T00, '本批勾选：无（第 1 次）'),
  t00b2: record('progress/history/krepi/2026-10-30-f00-t00-batch2.md', 'batch', '2026-10-30', T00, '本批勾选：无（第 2 次）'),
  t00close: record('progress/history/krepi/2026-11-01-f00-t00-close.md', 'close', '2026-11-01', T00, '本批勾选：D1'),
  start: record('progress/history/krepi/2026-11-02-f00-t01-start.md', 'start', '2026-11-02', T01),
  b1: record('progress/history/krepi/2026-11-03-f00-t01-batch1.md', 'batch', '2026-11-03', T01, '本批勾选：D1'),
  b2: record('progress/history/krepi/2026-11-04-f00-t01-batch2.md', 'batch', '2026-11-04', T01, '本批勾选：无（第 1 次）'),
  b3: record('progress/history/krepi/2026-11-05-f00-t01-batch3.md', 'batch', '2026-11-05', T01, '本批勾选：D2 —— 最后一批'),
};

/** A version: `plan` and `statusPage` (both optional) in `fields`. */
const version = (id: string, fields: Record<string, unknown> = {}) =>
  ({ id, kind: 'version', title: id, project: id.split('@')[0], milestones: [], checkpoints: [], scopeItems: [], stages: [], ...fields }) as unknown as Entity;

function task(id: string, line: number, fields: Record<string, unknown> = {}): Entity {
  return {
    id, kind: 'task', title: `task ${id.slice(-3)}`, project: 'krepi', version: 'krepi@0.1', milestone: 'krepi/0.1/F00', stream: 'F',
    deliverable: '', deps: [], depsRaw: '—', criteria: [], excludes: '', budget: { raw: '' }, work: 'PLANNED', result: 'NOT RUN',
    statusHistory: [], records: [], batches: [], prs: [], adrs: [], findings: [], artifacts: [], src: at('plans/krepi-0.1.md', line), ...fields,
  } as unknown as Entity;
}
/** A finding; `assignees` (its 承接任务 cell, in a table with the column) is then also `ownerTasks`, as the extractor reads it. */
const finding = (id: string, page: string, line: number, ownerTasks: string[], present = true, assignees?: string[]) => ({
  id, kind: 'finding', title: id, project: 'krepi', number: id, text: '', owner: '', state: 'open', stateSource: 'column',
  ownerTasks: assignees ?? ownerTasks, ...(assignees ? { assignees } : {}), present, src: at(page, line),
}) as unknown as Entity;
const od = (id: string, line: number, tasks: string[], present = true) => ({
  id, kind: 'owner-decision', title: id, project: 'krepi', number: id, question: '', concerns: '', tasks, state: 'open', present,
  src: at('progress/projects/krepi-0.1.md', line),
}) as unknown as Entity;

const DOCS: DocSpec[] = [
  doc('plans/krepi-0.1.md', PLAN), doc('progress/projects/krepi-0.1.md', STATUS), doc('progress/projects/koine-0.1.md', KOINE_STATUS),
  ...Object.values(RECORDS),
];
const ENTITIES: Entity[] = [
  version('krepi@0.1', { plan: 'plans/krepi-0.1.md', statusPage: 'progress/projects/krepi-0.1.md' }),
  { id: 'krepi/0.1/F00', kind: 'milestone', title: 'F00', project: 'krepi', tasks: [T00, T01, T02] } as unknown as Entity,
  task(T00, 21, { records: [RECORDS.t00start, RECORDS.t00b1, RECORDS.t00b2, RECORDS.t00close].map(r => r.entity.id) }),
  task(T01, 22, { deps: [T00, 'system/M17/T03'], records: [RECORDS.start, RECORDS.b1, RECORDS.b2, RECORDS.b3].map(r => r.entity.id) }),
  task(T02, 23),
  od('OD-K01', 14, [T01]), od('OD-K04', 15, [T00]), od('OD-K02', 21, [T01]), od('OD-K03', 30, [T01], false),
  finding('KD-01', 'progress/projects/krepi-0.1.md', 27, [T01]), finding('KD-02', 'progress/projects/krepi-0.1.md', 28, [T00]),
  finding('KD-03', 'progress/projects/krepi-0.1.md', 40, [T01], false),
  finding('DD-01', 'progress/projects/koine-0.1.md', 7, [T00], true, [T01]), finding('DD-02', 'progress/projects/koine-0.1.md', 8, [T01], true, []),
  finding('DD-03', 'progress/projects/koine-0.1.md', 14, [], true, [T00, T01]),
  ...DOCS.map(d => d.entity),
];

/** Write core.json and the text shards of `docs` into a new directory under the temporary one. */
const bundle = (name: string, entities: Entity[], docs: DocSpec[]) => writeBundle(join(tmp, name, 'data'), entities, docs);

/** The expected source fields and size of lines `line`–`endLine` of a document. */
function lines(path: string, all: string[], line: number, endLine = line) {
  const text = all.slice(line - 1, endLine).map(l => `${l}\n`).join('');
  const bytes = Buffer.byteLength(text);
  return { repo: 'casxi-build', path, sha: SHA, line, endLine, bytes, keptBytes: bytes, text };
}
const plan = (line: number, endLine?: number) => lines('plans/krepi-0.1.md', PLAN, line, endLine);
const status = (line: number) => lines('progress/projects/krepi-0.1.md', STATUS, line);
const koine = (line: number) => lines('progress/projects/koine-0.1.md', KOINE_STATUS, line);
function recLine(r: DocSpec, kind: string, day: string): Partial<SliceSegment> {
  const e = r.entity as unknown as { id: string; criteriaLine?: number; bytes: number };
  const n = e.criteriaLine ?? 7;
  return { id: e.id, record: { kind: kind as never, day, bytes: e.bytes }, ...lines(e.id, r.text.split('\n'), n) };
}

/** Expect an exit code 1 or 2 with nothing on standard output. */
function expectFail(r: SliceRun, code: number, why: RegExp) {
  expect(r.code).toBe(code);
  expect(r.stdout).toBe('');
  expect(r.stderr).toMatch(why);
}

// ------------------------------------------------------------------------------------------------

describe('npm run slice on a small bundle', () => {
  let data: string;
  let before: Record<string, string>;
  const run = (...argv: string[]) => slice([...argv, '--data', data], ENV);
  async function json(id: string): Promise<Slice> {
    const r = await run(id, '--json');
    expect(r.stderr).toBe('');
    expect(r.code).toBe(0);
    return JSON.parse(r.stdout) as Slice;
  }

  beforeAll(async () => {
    data = await bundle('small', ENTITIES, DOCS);
    before = await hashes(data);
  });

  it('gives every kind of segment, in order, with its source and bytes', async () => {
    const s = await json(T01);
    expect(s).toMatchObject({ task: T01, title: 'task T01', cap: CAP, truncated: false });
    expect(s.segments).toEqual([
      { kind: 'task-row', id: T01, ...plan(22) },
      // In the order the row names them, each once.
      { kind: 'shared-criteria', id: 'XG', ...plan(12, 14) },
      { kind: 'shared-criteria', id: 'CT', ...plan(7, 10) },
      { kind: 'status-row', id: T01, ...status(8) },
      // The last three records: the criteria line, the H1 without one.
      { kind: 'record', ...recLine(RECORDS.b1, 'batch', '2026-11-03') },
      { kind: 'record', ...recLine(RECORDS.b2, 'batch', '2026-11-04') },
      { kind: 'record', ...recLine(RECORDS.b3, 'batch', '2026-11-05') },
      // Open and decided tables; not OD-K03 (no longer on the page) or OD-K04 (another task's).
      { kind: 'owner-decision', id: 'OD-K01', ...status(14) },
      { kind: 'owner-decision', id: 'OD-K02', ...status(21) },
      // ownerTasks on the page without the column; the column where the table has it, both tables.
      { kind: 'finding', id: 'KD-01', via: 'owner-tasks', ...status(27) },
      { kind: 'finding', id: 'DD-01', via: 'column', ...koine(7) },
      { kind: 'finding', id: 'DD-03', via: 'column', ...koine(14) },
      // The dependency's plan row, status row and every record; the id that is not an entity is skipped.
      { kind: 'dependency', id: T00, dependency: T00, part: 'row', ...plan(21) },
      { kind: 'dependency', id: T00, dependency: T00, part: 'status', ...status(7) },
      { kind: 'dependency', dependency: T00, part: 'record', ...recLine(RECORDS.t00start, 'start', '2026-10-28') },
      { kind: 'dependency', dependency: T00, part: 'record', ...recLine(RECORDS.t00b1, 'batch', '2026-10-29') },
      { kind: 'dependency', dependency: T00, part: 'record', ...recLine(RECORDS.t00b2, 'batch', '2026-10-30') },
      { kind: 'dependency', dependency: T00, part: 'record', ...recLine(RECORDS.t00close, 'close', '2026-11-01') },
    ]);
    expect(s.bytes).toBe(s.segments.reduce((n, x) => n + x.bytes, 0));
    expect(s.keptBytes).toBe(s.bytes);
  });

  it('quotes a record without a criteria line by its first H1', async () => {
    // The start record is the fourth from the end, so not in the slice above.
    expect((await json(T01)).segments.some(x => x.id === RECORDS.start.entity.id)).toBe(false);
    const only = await bundle('first-h1', ENTITIES.map(e => (e.id === T01 ? { ...e, records: [RECORDS.start.entity.id] } as unknown as Entity : e)), DOCS);
    const r = JSON.parse((await slice([T01, '--data', only, '--json'], ENV)).stdout) as Slice;
    expect(r.segments.filter(x => x.kind === 'record')).toEqual([{ kind: 'record', ...recLine(RECORDS.start, 'start', '2026-11-02') }]);
    expect(r.segments.find(x => x.kind === 'record')!.text).toBe('# start record of krepi/0.1/F00/T01\n');
    // A record with neither has no line to quote.
    const bare = { ...RECORDS.start.entity, headings: [] } as unknown as Entity;
    const none = await bundle('no-line', ENTITIES.map(e => (e.id === T01 ? { ...e, records: [bare.id] } as unknown as Entity : e.id === bare.id ? bare : e)), DOCS);
    expect((JSON.parse((await slice([T01, '--data', none, '--json'], ENV)).stdout) as Slice).segments.filter(x => x.kind === 'record')).toEqual([]);
  });

  it('gives a task without these only its row', async () => {
    const s = await json(T02);
    expect(s.segments).toEqual([{ kind: 'task-row', id: T02, ...plan(23) }]);
    expect(s.bytes).toBe(plan(23).bytes);
  });

  it('names an archived file by its path in the archive', async () => {
    // A file moved to the archive keeps its id (its path before the move); the task's source and
    // the finding's name the path where the file is now, as the extractor writes them.
    const K00 = 'kyma/0.1/F00/T00';
    const PLAN_A = [
      '# kyma 0.1', '', '## 任务', '',
      '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |', '| --- | --- | --- | --- | --- | --- |',
      `| ${K00} | 选型 | — | D1：写完。 | — | S |`,                                                   // 7
    ];
    const STATUS_A = [
      '# kyma 0.1 阶段：当前状态', '',
      '| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |',
      `| ${K00} | COMPLETE | PASS | 已归档 |`,                                                         // 5
      '',
      '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 |', '| --- | --- | --- | --- | --- | --- |',
      `| MD-01 | 2026-11-08 | OPEN | 开工 | 归档之前登记 | \`${K00}\` |`,                               // 9
    ];
    const planPath = 'archive/plans/archive/kyma-0.1.md', statusPath = 'archive/progress/archive/kyma-0.1.md';
    const docs = [doc('plans/archive/kyma-0.1.md', PLAN_A, {}, planPath), doc('progress/archive/kyma-0.1.md', STATUS_A, {}, statusPath)];
    const data = await bundle('archived', [
      version('kyma@0.1', { plan: 'plans/archive/kyma-0.1.md', statusPage: 'progress/archive/kyma-0.1.md' }),
      task(K00, 7, { project: 'kyma', version: 'kyma@0.1', milestone: 'kyma/0.1/F00', src: at(planPath, 7) }),
      finding('MD-01', statusPath, 9, [K00]), ...docs.map(d => d.entity),
    ], docs);
    const s = JSON.parse((await slice([K00, '--data', data, '--json'], ENV)).stdout) as Slice;
    expect(s.segments).toEqual([
      { kind: 'task-row', id: K00, ...lines(planPath, PLAN_A, 7) },
      { kind: 'status-row', id: K00, ...lines(statusPath, STATUS_A, 5) },
      { kind: 'finding', id: 'MD-01', via: 'owner-tasks', ...lines(statusPath, STATUS_A, 9) },
    ]);
  });

  it('takes the status row from the milestone page of a status page split by milestone', async () => {
    // ADR-0066 (DD-176 of koine/0.2/A01/T02): the version's status page is the index page; the task rows are on
    // <page>-<milestone>.md, the plan's task row on plans/<p>-<x.y>-<milestone>.md.
    const S00 = 'krepi/0.1/V00/T00', S01 = 'krepi/0.1/V00/T01';
    const PLAN_V = ['# krepi/0.1/V00 证明', '', '[krepi 0.1](krepi-0.1.md) 的里程碑页。', '',
      '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |', '| --- | --- | --- | --- | --- | --- |',
      `| ${S00} | 布局 | — | D1：写完。 | — | S |`];                                               // 7
    const INDEX = ['# krepi 0.1 阶段：当前状态', '', '## 任务', '', '- [krepi/0.1/V00 证明](krepi-0.1-v00.md)', '',
      '| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |',
      `| ${S01} | PLANNED | NOT RUN | 仍在索引页 |`];                                              // 9
    const STATUS_V = ['# krepi/0.1/V00 证明', '', '[krepi 0.1 阶段：当前状态](krepi-0.1.md) 的里程碑页。', '',
      '| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |',
      `| ${S00} | IN PROGRESS | NOT RUN | 开工 |`];                                                 // 7
    const docs = [doc('plans/krepi-0.1-v00.md', PLAN_V), doc('progress/projects/krepi-0.1.md', INDEX),
      doc('progress/projects/krepi-0.1-v00.md', STATUS_V)];
    const data = await bundle('split', [
      version('krepi@0.1', { plan: 'plans/krepi-0.1.md', statusPage: 'progress/projects/krepi-0.1.md' }),
      task(S00, 7, { milestone: 'krepi/0.1/V00', stream: 'V', src: at('plans/krepi-0.1-v00.md', 7) }),
      task(S01, 8, { milestone: 'krepi/0.1/V00', stream: 'V', src: at('plans/krepi-0.1-v00.md', 7) }),
      ...docs.map(d => d.entity),
    ], docs);
    const segments = async (id: string) => (JSON.parse((await slice([id, '--data', data, '--json'], ENV)).stdout) as Slice).segments;
    expect(await segments(S00)).toEqual([
      { kind: 'task-row', id: S00, ...lines('plans/krepi-0.1-v00.md', PLAN_V, 7) },
      { kind: 'status-row', id: S00, ...lines('progress/projects/krepi-0.1-v00.md', STATUS_V, 7) },
    ]);
    // A row the milestone page does not have is still looked for on the index page.
    expect((await segments(S01)).find(s => s.kind === 'status-row')).toEqual(
      { kind: 'status-row', id: S01, ...lines('progress/projects/krepi-0.1.md', INDEX, 9) });
  });

  it('takes the shared-criteria blocks a milestone page\'s row names from the index plan', async () => {
    // ADR-0066 (DD-176 of koine/0.2/A01/T02): the 共用判据 section stays on the index page
    // plans/<p>-<x.y>.md, the task row is on plans/<p>-<x.y>-<milestone>.md.
    const S00 = 'krepi/0.1/V00/T00';
    const INDEX_PLAN = ['# krepi 0.1', '', '## 共用判据', '', '**XG：可提取性判据**', '', '- 提取 1', '', // 5–7
      '## 形式化验证任务', '', '### krepi/0.1/V00 证明', '', '导言、退出条件与任务表见 [里程碑页](krepi-0.1-v00.md)。'];
    const PLAN_V = ['# krepi/0.1/V00 证明', '', '[krepi 0.1](krepi-0.1.md) 的里程碑页。', '',
      '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |', '| --- | --- | --- | --- | --- | --- |',
      `| ${S00} | 布局 | — | D1：按共用判据 XG 检查。 | — | S |`];                                  // 7
    const docs = [doc('plans/krepi-0.1.md', INDEX_PLAN), doc('plans/krepi-0.1-v00.md', PLAN_V)];
    const data = await bundle('split-criteria', [
      version('krepi@0.1', { plan: 'plans/krepi-0.1.md' }),
      task(S00, 7, { milestone: 'krepi/0.1/V00', stream: 'V', src: at('plans/krepi-0.1-v00.md', 7) }),
      ...docs.map(d => d.entity),
    ], docs);
    const r = await slice([S00, '--data', data, '--json'], ENV);
    expect(r.code, r.stderr).toBe(0);
    expect((JSON.parse(r.stdout) as Slice).segments).toEqual([
      { kind: 'task-row', id: S00, ...lines('plans/krepi-0.1-v00.md', PLAN_V, 7) },
      { kind: 'shared-criteria', id: 'XG', ...lines('plans/krepi-0.1.md', INDEX_PLAN, 5, 7) },
    ]);
  });

  it('writes the text output: the task, the bytes, each segment under its source line', async () => {
    const r = await run(T01);
    expect(r.code).toBe(0);
    expect(r.stderr).toBe('');
    const out = r.stdout.split('\n');
    const s = await json(T01);
    expect(out[0]).toBe(`${T01}  task T01`);
    // The bytes kept are written whether or not the layer is over the cap.
    expect(out[1]).toBe(`bytes  ${s.bytes} in 18 segments, kept ${s.bytes}, cap 65536`);
    expect(out[2]).toBe('context  skipped: the front matter of templates/task-start.md in the bundle has no context key');
    expect(out[3]).toBe(`=== task-row  casxi-build plans/krepi-0.1.md:22 @0123456  ${plan(22).bytes} bytes`);
    expect(out[4]).toBe(PLAN[21]);
    expect(out[5]).toBe(`=== shared-criteria XG  casxi-build plans/krepi-0.1.md:12-14 @0123456  ${plan(12, 14).bytes} bytes`);
    expect(out.slice(6, 9)).toEqual(PLAN.slice(11, 14));
    expect(out).toContain(`=== record  casxi-build ${RECORDS.b1.entity.id}:9 @0123456  ${recLine(RECORDS.b1, 'batch', '2026-11-03').bytes} bytes; batch record 2026-11-03, file ${(RECORDS.b1.entity as unknown as { bytes: number }).bytes} bytes`);
    expect(out).toContain(`=== finding DD-01  casxi-build progress/projects/koine-0.1.md:7 @0123456  ${koine(7).bytes} bytes`);
    expect(out).toContain(`=== dependency ${T00} status  casxi-build progress/projects/krepi-0.1.md:7 @0123456  ${status(7).bytes} bytes`);
    // Every quoted line as written, once, after its source line; then the pointers (none here).
    const quoted = s.segments.flatMap(x => x.text.split('\n').slice(0, -1));
    expect(out.slice(3, -2).filter(l => !l.startsWith('=== '))).toEqual(quoted);
    expect(out.slice(-2)).toEqual(['pointers  0', '']);
  });

  it('exits 1 for an unknown id and for an id that is not a task', async () => {
    expectFail(await run('krepi/0.1/F00/T09'), 1, /^unknown task: krepi\/0\.1\/F00\/T09\n$/);
    expectFail(await run('krepi/0.1/F00/T09', '--json'), 1, /^unknown task: /);
    expectFail(await run('krepi/0.1/F00'), 1, /^not a task: krepi\/0\.1\/F00 is a milestone\n$/);
    expectFail(await run('KD-01', '--json'), 1, /^not a task: KD-01 is a finding\n$/);
  });

  it('reads the bundle without changing it', async () => {
    for (const id of [T00, T01, T02]) expect((await run(id)).code).toBe(0);
    expect(await hashes(data)).toEqual(before);
  });
});

describe('shared-criteria blocks', () => {
  const KYTO = [
    '# kyto 0.1', '',
    '## 共用判据', '',
    '比较提案的共用内容：', '',
    '- **CP-1 候选。** ≤3 个候选。',                     // 7
    '- **CP-2 交期。** 标称交期。',                        // 8
    '- **CP-3 配合项。** 结构配合。',                      // 9
    '',
    '工具链的变体：', '',
    '- **CP-T1 候选（工具链）。** 组合。',                 // 13
    '- **CP-W 写法。** 只比较。',                          // 14
    '',
    '## 任务', '',
    '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |',
    '| --- | --- | --- | --- | --- | --- |',
    '| kyto/0.1/E00/T00 | 提案 | — | D1：按共用判据 CP-W 写；按共用判据 CP-1–CP-3。<br>D2：CP-T1、CP-9。 | — | S |', // 20
    '| kyto/0.1/E00/T01 | 提案 | — | D1：写完。 | — | S |',                                                         // 21
  ];
  const KALYX = [
    '# kalyx 0.2', '',
    '## 共用判据', '',
    '- **共用判据 CS（能力切片）**：命令登记。',           // 5
    '- **共用判据 RB（资源边界）**：代表输入。',           // 6
    '',
    '其余写法见各任务行。',                                // 8: not part of RB
    '',
    '## 任务', '',
    '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |',
    '| --- | --- | --- | --- | --- | --- |',
    '| kalyx/0.2/F01/T00 | 命令 | — | D1：按共用判据 RB。<br>D2：按共用判据 CS。 | — | S |',                       // 14
  ];
  const t = (id: string, version: string, path: string, line: number) => ({
    ...task(id, line), version, milestone: id.slice(0, -4), project: id.split('/')[0], src: at(path, line),
  }) as unknown as Entity;

  it('reads list items of both forms, in the order the row names them, ranges expanded', async () => {
    const docs = [doc('plans/kyto-0.1.md', KYTO), doc('plans/kalyx-0.2.md', KALYX)];
    const data = await bundle('blocks', [
      version('kyto@0.1', { plan: 'plans/kyto-0.1.md' }), version('kalyx@0.2', { plan: 'plans/kalyx-0.2.md' }),
      t('kyto/0.1/E00/T00', 'kyto@0.1', 'plans/kyto-0.1.md', 20), t('kyto/0.1/E00/T01', 'kyto@0.1', 'plans/kyto-0.1.md', 21),
      t('kalyx/0.2/F01/T00', 'kalyx@0.2', 'plans/kalyx-0.2.md', 14), ...docs.map(d => d.entity),
    ], docs);
    const shared = async (id: string) => (JSON.parse((await slice([id, '--data', data, '--json'], ENV)).stdout) as Slice)
      .segments.filter(s => s.kind === 'shared-criteria').map(s => [s.id, s.line, s.endLine, s.text]);
    // CP-9 names no block; one line per list item; no status page, so no status row.
    expect(await shared('kyto/0.1/E00/T00')).toEqual([
      ['CP-W', 14, 14, `${KYTO[13]}\n`], ['CP-1', 7, 7, `${KYTO[6]}\n`], ['CP-2', 8, 8, `${KYTO[7]}\n`], ['CP-3', 9, 9, `${KYTO[8]}\n`],
      ['CP-T1', 13, 13, `${KYTO[12]}\n`],
    ]);
    expect(await shared('kyto/0.1/E00/T01')).toEqual([]);
    expect(await shared('kalyx/0.2/F01/T00')).toEqual([['RB', 6, 6, `${KALYX[5]}\n`], ['CS', 5, 5, `${KALYX[4]}\n`]]);
  });

  it('names codes by 共用判据 XX and by CP codes, ranges of one prefix expanded', () => {
    expect(sharedRefs('按共用判据 AT；按共用判据 SR 关闭；再按共用判据 AT')).toEqual(['AT', 'SR']);
    expect(sharedRefs('按共用判据 CP-1–CP-4；CP-T1、CP-T2；CP-W')).toEqual(['CP-1', 'CP-2', 'CP-3', 'CP-4', 'CP-T1', 'CP-T2', 'CP-W']);
    expect(sharedRefs('CP-F1–CP-F2，ABCP-1，CP-1x，SCP-W')).toEqual(['CP-F1', 'CP-F2']);
    expect(sharedRefs('共用判据 ABC、共用判据')).toEqual([]);
  });
});

describe('the cap', () => {
  const draft = (n: number, ...lines: string[]): Draft =>
    ({ kind: 'finding', id: `KD-${n}`, repo: 'casxi-build', path: 'progress/projects/krepi-0.1.md', sha: SHA, line: n, endLine: n + lines.length - 1, lines });
  const a = (bytes: number) => 'a'.repeat(bytes - 1);   // a line of `bytes` bytes with its newline
  const sums = (segs: SliceSegment[]) => ({
    bytes: segs.reduce((s, x) => s + x.bytes, 0),
    kept: segs.reduce((s, x) => s + x.keptBytes, 0),
    cut: segs.reduce((s, x) => s + (x.bytes - x.keptBytes), 0),
  });

  it('keeps a layer of exactly the cap whole', () => {
    const segs = applyCap([draft(1, a(CAP - 100)), draft(10, a(50), a(50))]);
    expect(segs.map(s => [s.cut, s.keptBytes])).toEqual([[undefined, CAP - 100], [undefined, 100]]);
    expect(sums(segs)).toEqual({ bytes: CAP, kept: CAP, cut: 0 });
  });

  it('cuts a layer one byte over the cap after its last whole line within the cap', () => {
    const segs = applyCap([draft(1, a(CAP - 100)), draft(10, a(50), a(51))]);
    expect(segs[1]).toMatchObject({ cut: 'truncated', line: 10, endLine: 11, keptEndLine: 10, bytes: 101, keptBytes: 50, text: `${a(50)}\n` });
    const s = sums(segs);
    expect(s).toEqual({ bytes: CAP + 1, kept: CAP - 50, cut: 51 });
    expect(s.kept + s.cut).toBe(s.bytes);
  });

  it('drops every segment after the cut one, even one that would fit', () => {
    const segs = applyCap([draft(1, a(CAP - 100)), draft(10, a(50), a(51)), draft(20, a(1)), draft(21, a(2))]);
    expect(segs.map(s => s.cut)).toEqual([undefined, 'truncated', 'dropped', 'dropped']);
    expect(segs[2]).toMatchObject({ bytes: 1, keptBytes: 0, text: '' });
    expect(sums(segs)).toEqual({ bytes: CAP + 4, kept: CAP - 50, cut: 54 });
  });

  it('never cuts inside a line, so never inside a multi-byte character', () => {
    // 7 bytes are left after "ab"; the next line (3 characters of 3 bytes and a newline) does not fit.
    const segs = applyCap([draft(1, a(CAP - 10)), draft(10, 'ab', '中文字', 'x')]);
    expect(segs[1]).toMatchObject({ cut: 'truncated', keptEndLine: 10, keptBytes: 3, text: 'ab\n' });
    const kept = applyCap([draft(1, a(CAP - 11)), draft(10, '中文字', 'xyz')]);
    expect(kept[1]).toMatchObject({ cut: 'truncated', keptEndLine: 10, keptBytes: 10, text: '中文字\n' });
    for (const s of [...segs, ...kept]) expect(Buffer.byteLength(s.text)).toBe(s.keptBytes);
  });

  it('drops a one-line segment that does not fit, and one whose first line does not', () => {
    const one = applyCap([draft(1, a(CAP - 10)), draft(10, a(20)), draft(11, a(2))]);
    expect(one.map(s => s.cut)).toEqual([undefined, 'dropped', 'dropped']);
    const first = applyCap([draft(1, a(CAP + 1), a(1))]);
    expect(first[0]).toMatchObject({ cut: 'dropped', keptBytes: 0, text: '' });
    expect(sums(first)).toEqual({ bytes: CAP + 2, kept: 0, cut: CAP + 2 });
  });

  it('cuts and drops through the command, and lists what it dropped', async () => {
    // A line of `bytes` bytes with its newline: `head`, ASCII filler, `tail`.
    const pad = (head: string, bytes: number, tail = '') => `${head}${'x'.repeat(bytes - 1 - Buffer.byteLength(head + tail))}${tail}`;
    const BIG_PLAN = [
      '# plan', '', '## 共用判据', '',
      pad('**BG：大块** 甲乙', 20001), pad('', 20001), pad('', 20001), '',               // 5-7
      '## 任务', '',
      pad('| krepi/0.1/F01/T00 | 大 | — | D1：按共用判据 BG。', 30001, ' | — | S |'),     // 11
    ];
    const ROW = '| krepi/0.1/F01/T00 | PLANNED | NOT RUN | — |';
    const rowBytes = Buffer.byteLength(ROW) + 1;
    // The status page's table: the slice finds a task's row only inside a table (parse/md.ts).
    const docs = [doc('plans/krepi-0.1.md', BIG_PLAN), doc('progress/projects/krepi-0.1.md', ['| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |', ROW])];
    const data = await bundle('big', [
      version('krepi@0.1', { statusPage: 'progress/projects/krepi-0.1.md' }),
      task('krepi/0.1/F01/T00', 11), ...docs.map(d => d.entity),
    ], docs);
    const r = await slice(['krepi/0.1/F01/T00', '--data', data, '--json'], ENV);
    expect(r.code).toBe(0);
    const s = JSON.parse(r.stdout) as Slice;
    expect(s.segments.map(x => [x.kind, x.cut, x.bytes, x.keptBytes])).toEqual([
      ['task-row', undefined, 30001, 30001], ['shared-criteria', 'truncated', 60003, 20001], ['status-row', 'dropped', rowBytes, 0],
    ]);
    expect(s).toMatchObject({ bytes: 90004 + rowBytes, keptBytes: 50002, truncated: true });
    const text = (await slice(['krepi/0.1/F01/T00', '--data', data], ENV)).stdout.split('\n');
    expect(text[1]).toBe(`bytes  ${90004 + rowBytes} in 3 segments, kept 50002, cap 65536: over the cap; 1 truncated, 1 dropped (listed after the segments)`);
    expect(text[5]).toBe('=== shared-criteria BG  casxi-build plans/krepi-0.1.md:5-7 @0123456  truncated: lines 5 kept, 20001 of 60003 bytes');
    expect(text[6]).toBe(BIG_PLAN[4]);
    expect(text.slice(7)).toEqual([`dropped  status-row  casxi-build progress/projects/krepi-0.1.md:3 @0123456  ${rowBytes} bytes`, 'pointers  0', '']);
  });
});

describe('npm run slice usage and bundle errors', () => {
  const usage = (r: SliceRun, why: RegExp) => {
    expectFail(r, 2, why);
    expect(r.stderr).toContain('usage: npm run slice -- <task-id> [--data <dir>] [--json]');
  };

  it('exits 2 on a usage error', async () => {
    usage(await slice([], ENV), /missing task id/);
    usage(await slice([T01, T02], ENV), /unexpected argument krepi\/0\.1\/F00\/T02/);
    usage(await slice([T01, '--format', 'json'], ENV), /Unknown option '--format'/);
    usage(await slice([T01, '--data'], ENV), /argument missing/);
  });

  it('exits 2 without a bundle or with a broken one', async () => {
    const empty = join(tmp, 'empty', 'data');
    await mkdir(empty, { recursive: true });
    expect(await slice([T01, '--data', empty], ENV)).toEqual({ code: 2, stdout: '', stderr: `no bundle in ${empty}: core.json is missing; run npm run sync\n` });

    const notJson = join(tmp, 'not-json', 'data');
    await mkdir(notJson, { recursive: true });
    await writeFile(join(notJson, 'core.json'), '{"schema":');
    expectFail(await slice([T01, '--data', notJson], ENV), 2, /core\.json is not JSON/);

    // A shard missing, a shard without the document, a line past the end of the document.
    const noShard = await bundle('no-shard', ENTITIES, []);
    expectFail(await slice([T02, '--data', noShard], ENV), 2, /docs\/docs-0\.json is missing/);
    const noText = await bundle('no-text', ENTITIES, DOCS.filter(d => d.entity.id !== 'plans/krepi-0.1.md'));
    expectFail(await slice([T02, '--data', noText], ENV), 2, /docs\/docs-0\.json has no text for plans\/krepi-0\.1\.md/);
    const short = await bundle('short', ENTITIES, DOCS.map(d => (d.entity.id === 'plans/krepi-0.1.md' ? { ...d, text: 'one line\n' } : d)));
    expectFail(await slice([T02, '--data', short], ENV), 2, /plans\/krepi-0\.1\.md has no line 23/);
    // An unknown id is still exit code 1 when the shards are missing.
    expectFail(await slice(['krepi/0.1/F00/T09', '--data', noShard], ENV), 1, /unknown task/);
  });

  it('reads ATLAS_DATA_OUT when --data is not given', async () => {
    const dir = await bundle('env', ENTITIES, DOCS);
    const r = await slice([T02, '--json'], { ...ENV, ATLAS_DATA_OUT: dir });
    expect(r.code).toBe(0);
    expect((JSON.parse(r.stdout) as Slice).segments.map(s => s.kind)).toEqual(['task-row']);
    expect((await slice([T02, '--data', join(tmp, 'empty', 'data')], { ...ENV, ATLAS_DATA_OUT: dir })).code).toBe(2);
  });
});

describe('the slice entry point', () => {
  let data: string;
  beforeAll(async () => {
    data = await bundle('cli', ENTITIES, DOCS);
  });

  it('writes the slice and exits with the code of the run', async () => {
    const ok = await exec(TSX, ['slice/main.ts', T02, '--data', data, '--json']);
    expect(ok.code).toBe(0);
    expect(ok.stderr).toBe('');
    expect(JSON.parse(ok.stdout)).toMatchObject({ task: T02, segments: [{ kind: 'task-row' }] });
    expect(await exec(TSX, ['slice/main.ts', 'krepi/0.1/F00', '--data', data])).toEqual({ code: 1, stdout: '', stderr: 'not a task: krepi/0.1/F00 is a milestone\n' });
    const usage = await exec(TSX, ['slice/main.ts', T02, '--bogus', '--data', data]);
    expect(usage.code).toBe(2);
    expect(usage.stdout).toBe('');
  });

  it('exits 3 on any other failure, with the message and the stack trace (DD-96)', async () => {
    // A task entity without the records it lists.
    const broken = await bundle('no-records', ENTITIES.map(e => {
      if (e.id !== T01) return e;
      const { records: _, ...rest } = e as unknown as Record<string, unknown>;
      return rest as unknown as Entity;
    }), DOCS);
    const r = await slice([T01, '--data', broken], ENV);
    expect(r.code).toBe(3);
    expect(r.stdout).toBe('');
    const [message, first, ...rest] = r.stderr.split('\n');
    expect(message).toMatch(/undefined/);
    expect(first).toBe(`TypeError: ${message}`);
    expect(rest[0]).toMatch(/^\s+at /);
    const e = await exec(TSX, ['slice/main.ts', T01, '--data', broken]);
    expect([e.code, e.stdout, e.stderr.split('\n')[0]]).toEqual([3, '', message]);
  });

  it('runs when the script is named through a symbolic link', async () => {
    const link = join(tmp, 'atlas-link');
    await symlink(ROOT, link, 'dir');
    const r = await exec(TSX, [join(link, 'slice', 'main.ts'), T02, '--data', data, '--json']);
    expect(r.code).toBe(0);
    expect(JSON.parse(r.stdout)).toMatchObject({ task: T02 });
  });
});
