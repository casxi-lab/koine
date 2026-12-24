// The stage checks of kalyx, kosmo and kyto (extractor/sources/stages.ts; koine/0.3/A01/T01 batch 2): the checker's
// KalyxStages, KosmoStages and KytoStages of scripts/test_krepi_stages.py, by name, on the same fixtures
// (tests/stages/fixture.ts); each case checks one project, as validate_<p>_stages did. One difference, the port map's:
// a table row that starts with a kyto ID in a table of no type the spec reads as definitions (T01, T02, T05) is not a
// definition (`task rows in other tables are definitions`, the checker read every row that starts with an ID).

import { describe, expect, it } from 'vitest';
import {
  FIXTURE_MIGRATION, FIXTURE_OVERVIEW, FIXTURE_PLAN, FIXTURE_STATE, HANDOFF_LIMIT, KALYX_DEPTH_LIMIT, KALYX_FIXTURE_OVERVIEW, KALYX_FIXTURE_PLAN,
  KALYX_FIXTURE_STATE, KALYX_OVERVIEW, KALYX_PLAN, KALYX_STATE, KOSMO_DEPTH_LIMIT, KOSMO_FIXTURE_OVERVIEW, KOSMO_FIXTURE_PLAN, KOSMO_FIXTURE_STATE,
  KOSMO_OVERVIEW, KOSMO_PLAN, KOSMO_STATE, KYTO_DEPTH_LIMIT, KYTO_FIXTURE_OVERVIEW, KYTO_FIXTURE_PLAN, KYTO_FIXTURE_STATE, KYTO_OVERVIEW, KYTO_PLAN,
  KYTO_STATE, MIGRATION, OVERVIEW, PLAN, STATE, depthTable,
} from './fixture.ts';
import { counts, Tree } from './tree.ts';

const two = (n: number) => String(n).padStart(2, '0');

/** Insert `added` after the first `line` of the file. */
function after(t: Tree, path: string, line: string, added: string): void {
  t.replace(path, line, line + added);
}

function addKrepi(t: Tree): void {
  for (const [path, text] of [[PLAN, FIXTURE_PLAN], [STATE, FIXTURE_STATE], [OVERVIEW, FIXTURE_OVERVIEW], [MIGRATION, FIXTURE_MIGRATION]]) t.write(path, text);
}

describe('KalyxStages', () => {
  // kalyx stages follow the same rules under their own prefix, files, depth limit and counters.
  const kalyx = () => new Tree([[KALYX_PLAN, KALYX_FIXTURE_PLAN], [KALYX_STATE, KALYX_FIXTURE_STATE], [KALYX_OVERVIEW, KALYX_FIXTURE_OVERVIEW]], 'kalyx');

  /** Add kalyx/0.1/F02 whose tasks are [dependencies, exclusions] cells, queued after the fixture tasks. */
  function addMilestone(t: Tree, tasks: [string, string][]): void {
    after(t, KALYX_PLAN, '| kalyx/0.1/F01 | 底层概念 | 本节任务全部 COMPLETE |\n', '| kalyx/0.1/F02 | 切片 | 本节任务全部 COMPLETE |\n');
    after(t, KALYX_PLAN, '| D1：约定 | `kalyx/0.1/F00/T01` | M |\n', tasks.map(([deps, excluded], n) => `| kalyx/0.1/F02/T${two(n)} | 切片 | ${deps} | D1：交付 | ${excluded} | S |\n`).join(''));
    after(t, KALYX_PLAN, '| 3 | `kalyx/0.1/F00/T01` | 答案向量 |\n', tasks.map((_, n) => `| ${4 + n} | \`kalyx/0.1/F02/T${two(n)}\` | 切片 |\n`).join(''));
    after(t, KALYX_STATE, '| kalyx/0.1/F01 | PLANNED | NOT RUN | 底层概念 |\n', '| kalyx/0.1/F02 | PLANNED | NOT RUN | 切片 |\n');
  }

  /** Add `length` tasks, each depending on the previous one, after kalyx/0.1/F00/T01 (depth 2). */
  function addChain(t: Tree, length: number): void {
    const previous = ['`kalyx/0.1/F00/T01`', ...Array.from({ length: length - 1 }, (_, n) => `\`kalyx/0.1/F02/T${two(n)}\``)];
    addMilestone(t, previous.map(dep => [dep, '—']));
  }

  it('fixture is valid', () => {
    const r = kalyx().result();
    expect(r.errors).toEqual([]);
    expect(r.counts).toEqual(counts({ stages: 1, milestones: 2, tasks: 3, depth: 2, handoffs: 1, cancelled: 1 }));
  });

  it('projects are checked independently', () => {
    // Without krepi files the krepi run defines nothing and reports the krepi task the kalyx plan names.
    const t = kalyx();
    const krepi = t.result('krepi');
    expect(krepi.counts.tasks).toBe(0);
    t.assertError('plans/kalyx-0.1.md: undefined krepi stage reference krepi/0.1/F00/T00', 'krepi');
    addKrepi(t);
    expect(t.errors('krepi')).toEqual([]);
    const r = t.result();
    expect(r.errors).toEqual([]);
    expect(r.counts.tasks).toBe(3);
    // A kalyx ID named in a krepi page is checked by the kalyx run.
    t.replace(OVERVIEW, '首个任务为 `krepi/0.1/F00/T00`', '首个任务为 `kalyx/0.1/F00/T07`');
    t.assertError('plans/krepi.md: undefined kalyx stage reference kalyx/0.1/F00/T07');
  });

  it('dependency depth at the limit', () => {
    const t = kalyx();
    addChain(t, KALYX_DEPTH_LIMIT - 2);
    const r = t.result();
    expect(r.errors).toEqual([]);
    expect(r.counts.depth).toBe(12);
  });

  it('dependency depth over the limit', () => {
    const t = kalyx();
    addChain(t, KALYX_DEPTH_LIMIT - 1);
    const chain = ['kalyx/0.1/F00/T00', 'kalyx/0.1/F00/T01', ...Array.from({ length: KALYX_DEPTH_LIMIT - 1 }, (_, n) => `kalyx/0.1/F02/T${two(n)}`)];
    t.assertError(`kalyx stage dependency depth 13 exceeds the limit 12: ${chain.join(' -> ')}`);
  });

  it('depth limit is read from the small table of the overview', () => {
    const t = kalyx();
    addChain(t, KALYX_DEPTH_LIMIT - 1);
    t.replace(KALYX_OVERVIEW, depthTable(KALYX_DEPTH_LIMIT), depthTable(KALYX_DEPTH_LIMIT + 1));
    expect(t.errors()).toEqual([]);
    t.replace(KALYX_OVERVIEW, depthTable(KALYX_DEPTH_LIMIT + 1), '');
    t.assertError('plans/kalyx.md: no table | 链深上限 | 说明 | (T63) gives the depth limit of guardrail 9');
  });

  it('no depth limit without the overview, nor another project\'s', () => {
    const t = kalyx();
    addKrepi(t);
    // The krepi overview gives a higher limit; it does not apply to kalyx.
    addChain(t, KALYX_DEPTH_LIMIT - 1);
    t.assertError('kalyx stage dependency depth 13 exceeds the limit 12');
    // The code holds no limit of its own: without the page the depth is not judged (the run reports the page itself missing).
    t.remove(KALYX_OVERVIEW);
    expect(t.errors()).toEqual([]);
  });

  it('task rows have six columns', () => {
    const t = kalyx();
    t.replace(KALYX_PLAN, '| D1：向量 | — | S |', '| D1：向量 |');
    t.assertError('plans/kalyx-0.1.md:13: invalid kalyx stage definition row');
  });

  it('streams are f p and v', () => {
    // The E, M and H streams are kyto's, not kalyx's.
    const t = kalyx();
    t.replace(KALYX_PLAN, '| kalyx/0.1/F01 | 底层概念', '| kalyx/0.1/E01 | 底层概念');
    t.replace(KALYX_PLAN, '| kalyx/0.1/F00/T01 | 答案向量', '| kalyx/0.1/M00/T01 | 答案向量');
    t.replace(KALYX_PLAN, '| kalyx/0.1/F01/T00 | 接口约定', '| kalyx/0.1/H01/T00 | 接口约定');
    for (const [line, id] of [[6, 'kalyx/0.1/E01'], [13, 'kalyx/0.1/M00/T01'], [19, 'kalyx/0.1/H01/T00']] as const) {
      t.assertError(`plans/kalyx-0.1.md:${line}: invalid kalyx stage ID ${id}`);
    }
  });

  it('status note limit', () => {
    const t = kalyx();
    t.replace(KALYX_STATE, '| 队列第 1 位 |', `| ${'记'.repeat(301)} |`);
    t.assertError('status note for kalyx/0.1/F00/T00 has 301 characters, limit 300');
  });

  it('cancellation is not a work state', () => {
    const t = kalyx();
    t.replace(KALYX_STATE, '| kalyx/0.1/F01 | PLANNED |', '| kalyx/0.1/F01 | CANCELLED |');
    t.assertError('invalid kalyx stage status row');
  });

  it('queue lists every task', () => {
    const t = kalyx();
    t.replace(KALYX_PLAN, '| 3 | `kalyx/0.1/F00/T01` | 答案向量 |\n', '');
    t.assertError('kalyx/0.1/F00/T01: missing from the stage 0.1 progress queue');
  });

  it('queue order follows dependencies', () => {
    const t = kalyx();
    t.replace(KALYX_PLAN, '| 1 | `kalyx/0.1/F00/T00` | 仓库规则 |\n| 2 | `kalyx/0.1/F01/T00` |', '| 1 | `kalyx/0.1/F01/T00` | 仓库规则 |\n| 2 | `kalyx/0.1/F00/T00` |');
    t.assertError('kalyx/0.1/F01/T00: queued before its dependency kalyx/0.1/F00/T00');
  });

  it('too many cross milestone handoffs', () => {
    const t = kalyx();
    addMilestone(t, Array.from({ length: HANDOFF_LIMIT }, (): [string, string] => ['—', '`kalyx/0.1/F00/T01`']));
    t.assertError(`kalyx/0.1/F00/T01: receives ${HANDOFF_LIMIT + 1} cross-milestone handoffs, limit ${HANDOFF_LIMIT}`);
  });

  it('cancelled id is named only in its section', () => {
    const t = kalyx();
    t.replace(KALYX_OVERVIEW, '首个任务为 `kalyx/0.1/F00/T00`', '首个任务为kalyx/0.1/F01/T01作废');
    t.assertError('plans/kalyx.md: cancelled kalyx stage ID kalyx/0.1/F01/T01 is named outside the cancelled-task tables');
  });

  it('krepi cancelled tables do not admit kalyx ids', () => {
    const t = kalyx();
    addKrepi(t);
    const row = '| krepi/0.1/V00/T01 | 2026-11-03 | 旧证明目标 | krepi/0.1/V00/T00 |\n';
    t.replace(MIGRATION, row, `${row}| kalyx/0.1/F01/T01 | 2026-11-06 | 旧接口 | kalyx/0.1/F01/T00 |\n`);
    t.assertError('plans/krepi-id-migration.md: cancelled kalyx stage ID kalyx/0.1/F01/T01 is named outside');
  });

  it('cancelled id is not queued or given a status row', () => {
    const t = kalyx();
    t.replace(KALYX_PLAN, '| 3 | `kalyx/0.1/F00/T01` | 答案向量 |\n', '| 3 | `kalyx/0.1/F00/T01` | 答案向量 |\n| 4 | `kalyx/0.1/F01/T01` | 旧接口 |\n');
    t.replace(KALYX_STATE, '| 队列第 1 位 |\n', '| 队列第 1 位 |\n| kalyx/0.1/F01/T01 | BLOCKED | NOT RUN | 旧接口 |\n');
    t.assertError('queue entry kalyx/0.1/F01/T01 is cancelled');
    t.assertError('kalyx/0.1/F01/T01: cancelled kalyx stage ID has a status row');
  });

  it('later stages have no identifiers yet', () => {
    // 0.2 and later are written into the target scope without milestone or task IDs.
    const t = kalyx();
    t.write('plans/kalyx-target-scope.md', '# 目标全集\n\n| kalyx/0.1/F00/T00 | 承接 |\n\n0.2 的地基为kalyx/0.2/F00。\n');
    t.assertError('plans/kalyx-target-scope.md: undefined kalyx stage reference kalyx/0.2/F00');
  });

  it('missing state file', () => {
    const t = kalyx();
    t.remove(KALYX_STATE);
    t.assertError('missing kalyx stage state: progress/projects/kalyx-0.1.md');
  });
});

describe('KosmoStages', () => {
  // kosmo stages follow the same rules under their own prefix, files, depth limit and counters.
  const kosmo = () => new Tree([[KOSMO_PLAN, KOSMO_FIXTURE_PLAN], [KOSMO_STATE, KOSMO_FIXTURE_STATE], [KOSMO_OVERVIEW, KOSMO_FIXTURE_OVERVIEW]], 'kosmo');

  /** Add kosmo/0.1/F02 whose tasks are [dependencies, exclusions] cells, queued after the fixture tasks. */
  function addMilestone(t: Tree, tasks: [string, string][]): void {
    after(t, KOSMO_PLAN, '| kosmo/0.1/F01 | 一行输入 | 本节任务全部 COMPLETE |\n', '| kosmo/0.1/F02 | 显示 | 本节任务全部 COMPLETE |\n');
    after(t, KOSMO_PLAN, '| D1：结构 | `kalyx/0.1/F00/T00` | M |\n', tasks.map(([deps, excluded], n) => `| kosmo/0.1/F02/T${two(n)} | 显示 | ${deps} | D1：交付 | ${excluded} | S |\n`).join(''));
    after(t, KOSMO_PLAN, '| 3 | `kosmo/0.1/F01/T00` | 编辑结构 |\n', tasks.map((_, n) => `| ${4 + n} | \`kosmo/0.1/F02/T${two(n)}\` | 显示 |\n`).join(''));
    t.replace(KOSMO_PLAN, '`kosmo/0.1/F00`–`kosmo/0.1/F01`（3 项） | #1–#3 |', `\`kosmo/0.1/F00\`–\`kosmo/0.1/F02\`（${3 + tasks.length} 项） | #1–#${3 + tasks.length} |`);
    after(t, KOSMO_STATE, '| kosmo/0.1/F01 | PLANNED | NOT RUN | 一行输入 |\n', '| kosmo/0.1/F02 | PLANNED | NOT RUN | 显示 |\n');
  }

  /** Add `length` tasks, each depending on the previous one, after kosmo/0.1/F01/T00 (depth 2). */
  function addChain(t: Tree, length: number): void {
    const previous = ['`kosmo/0.1/F01/T00`', ...Array.from({ length: length - 1 }, (_, n) => `\`kosmo/0.1/F02/T${two(n)}\``)];
    addMilestone(t, previous.map(dep => [dep, '—']));
  }

  it('fixture is valid', () => {
    const r = kosmo().result();
    expect(r.errors).toEqual([]);
    expect(r.counts).toEqual(counts({ stages: 1, milestones: 2, tasks: 3, depth: 2, handoffs: 1, checkpoints: 1 }));
  });

  it('projects are checked independently', () => {
    // The kalyx and krepi runs report the IDs of their projects that the kosmo plan names.
    const t = kosmo();
    t.assertError('plans/kosmo-0.1.md: undefined kalyx stage reference kalyx/0.1/F00/T00', 'kalyx');
    t.assertError('plans/kosmo-0.1.md: undefined krepi stage reference krepi/0.1/F00/T00', 'krepi');
    expect(t.errors()).toEqual([]);
    // A kosmo ID named in a kalyx page is checked by the kosmo run.
    t.write(KALYX_OVERVIEW, '# kalyx\n\nIF-03 的约定由kosmo/0.1/F04/T00起草。\n');
    t.assertError('plans/kalyx.md: undefined kosmo stage reference kosmo/0.1/F04/T00');
  });

  it('dependency depth at the limit', () => {
    const t = kosmo();
    addChain(t, KOSMO_DEPTH_LIMIT - 2);
    const r = t.result();
    expect(r.errors).toEqual([]);
    expect(r.counts.depth).toBe(12);
  });

  it('dependency depth over the limit', () => {
    const t = kosmo();
    addChain(t, KOSMO_DEPTH_LIMIT - 1);
    t.assertError('kosmo stage dependency depth 13 exceeds the limit 12: kosmo/0.1/F00/T00 -> kosmo/0.1/F01/T00 -> kosmo/0.1/F02/T00');
  });

  it('depth limit is read from the small table of the overview', () => {
    const t = kosmo();
    addChain(t, KOSMO_DEPTH_LIMIT - 1);
    t.replace(KOSMO_OVERVIEW, depthTable(KOSMO_DEPTH_LIMIT), depthTable(KOSMO_DEPTH_LIMIT + 1));
    expect(t.errors()).toEqual([]);
    t.replace(KOSMO_OVERVIEW, depthTable(KOSMO_DEPTH_LIMIT + 1), '');
    t.assertError('plans/kosmo.md: no table | 链深上限 | 说明 | (T63) gives the depth limit of guardrail 9');
  });

  it('queue order follows dependencies', () => {
    const t = kosmo();
    t.replace(KOSMO_PLAN, '| 1 | `kosmo/0.1/F00/T00` | 仓库规则 |\n', '| 1 | `kosmo/0.1/F01/T00` | 仓库规则 |\n');
    t.replace(KOSMO_PLAN, '| 3 | `kosmo/0.1/F01/T00` | 编辑结构 |\n', '| 3 | `kosmo/0.1/F00/T00` | 编辑结构 |\n');
    t.assertError('kosmo/0.1/F01/T00: queued before its dependency kosmo/0.1/F00/T00');
  });

  it('queue lists every task', () => {
    const t = kosmo();
    t.replace(KOSMO_PLAN, '| 3 | `kosmo/0.1/F01/T00` | 编辑结构 |\n', '');
    t.assertError('kosmo/0.1/F01/T00: missing from the stage 0.1 progress queue');
  });

  it('checkpoint covers the stage', () => {
    const t = kosmo();
    addChain(t, 1);
    t.replace(KOSMO_PLAN, '`kosmo/0.1/F00`–`kosmo/0.1/F02`（4 项） | #1–#4 |', '`kosmo/0.1/F00`–`kosmo/0.1/F01`（3 项） | #1–#3 |');
    t.assertError('kosmo/0.1/F02/T00: missing from the stage 0.1 version checkpoints');
  });

  it('too many cross milestone handoffs', () => {
    // The fixture's kosmo/0.1/F00/T00 already hands kosmo/0.1/F01/T00 one item.
    const t = kosmo();
    addMilestone(t, Array.from({ length: HANDOFF_LIMIT }, (): [string, string] => ['—', '`kosmo/0.1/F01/T00`']));
    t.assertError(`kosmo/0.1/F01/T00: receives ${HANDOFF_LIMIT + 1} cross-milestone handoffs, limit ${HANDOFF_LIMIT}`);
  });

  it('status note limit', () => {
    const t = kosmo();
    t.replace(KOSMO_STATE, '| 队列第 1 位 |', `| ${'记'.repeat(301)} |`);
    t.assertError('status note for kosmo/0.1/F00/T00 has 301 characters, limit 300');
  });

  it('target scope is not a stage', () => {
    // Later versions are written into the target scope without milestone or task IDs.
    const t = kosmo();
    t.write('plans/kosmo-target-scope.md', '# kosmo 目标全集\n\n| kosmo/0.1/F01/T00 | 已实例化 |\n\n设备适配为kosmo/0.2/F00。\n');
    t.assertError('plans/kosmo-target-scope.md: undefined kosmo stage reference kosmo/0.2/F00');
  });

  it('missing state file', () => {
    const t = kosmo();
    t.remove(KOSMO_STATE);
    t.assertError('missing kosmo stage state: progress/projects/kosmo-0.1.md');
  });
});

describe('KytoStages', () => {
  // kyto stages follow the same rules under their own prefix, streams, files, depth limit and counters.
  const kyto = () => new Tree([[KYTO_PLAN, KYTO_FIXTURE_PLAN], [KYTO_STATE, KYTO_FIXTURE_STATE], [KYTO_OVERVIEW, KYTO_FIXTURE_OVERVIEW]], 'kyto');
  // Retired IDs next to Chinese text and in a range.
  const RETIRED_TEXT = '# 说明\n\n产品屏原为kyma/0.1/F00/T00–T02之一，形态原为 `kyto/0.1/F00/T01`。\n';
  const KYMA = 'kyma IDs are void since kyma was merged into kyto (ADR-0036); new IDs: progress/history/kyto/2026-11-10-reinstantiation.md';
  const STREAMS = 'kyto uses only the E, M and H streams (plans/kyto.md)';

  /** Add `length` tasks to kyto/0.1/H00, each depending on the previous one, after kyto/0.1/H00/T03 (depth 4). */
  function addChain(t: Tree, length: number): void {
    const previous = ['`kyto/0.1/H00/T03`', ...Array.from({ length: length - 1 }, (_, n) => `\`kyto/0.1/H00/T${two(n + 4)}\``)];
    t.replace(KYTO_PLAN, '| — | M |\n\n## 推进队列', `| — | M |\n${previous.map((dep, n) => `| kyto/0.1/H00/T${two(n + 4)} | 试运行 | ${dep} | D1：交付 | — | S |\n`).join('')}\n## 推进队列`);
    after(t, KYTO_PLAN, '| 9 | `kyto/0.1/M00/T01` | 形态 |\n', Array.from({ length }, (_, n) => `| ${10 + n} | \`kyto/0.1/H00/T${two(n + 4)}\` | 试运行 |\n`).join(''));
  }

  it('fixture is valid', () => {
    const r = kyto().result();
    expect(r.errors).toEqual([]);
    expect(r.counts).toEqual(counts({ stages: 1, milestones: 3, tasks: 9, depth: 4 }));
  });

  it('projects are checked independently', () => {
    // The krepi run reports the krepi task that a kyto criterion names.
    const t = kyto();
    t.assertError('plans/kyto-0.1.md: undefined krepi stage reference krepi/0.1/F01/T04', 'krepi');
    expect(t.errors()).toEqual([]);
    // A kyto ID named in a krepi page is checked by the kyto run.
    t.write(OVERVIEW, '# krepi\n\nPi 5 的实验台工具由kyto/0.1/H00/T07交付。\n');
    t.assertError('plans/krepi.md: undefined kyto stage reference kyto/0.1/H00/T07');
  });

  it('cross project prerequisites are not dependencies', () => {
    // Cross-project prerequisites belong in the criteria (ADR-0031, ADR-0036): another project's ID in the dependency
    // cell is reported and not counted as a dependency.
    const t = kyto();
    t.replace(KYTO_PLAN, '| kyto/0.1/E00/T01 | 键盘 | — |', '| kyto/0.1/E00/T01 | 键盘 | `krepi/0.1/F01/T04` |');
    const r = t.result();
    expect(r.errors).toEqual(['plans/kyto-0.1.md:23: kyto/0.1/E00/T01 names krepi/0.1/F01/T04 in its dependency cell; cross-project prerequisites belong in the criteria']);
    expect(r.counts.depth).toBe(4);
  });

  it('cross project range in the dependency cell', () => {
    // A range of another project's tasks in the dependency cell is reported once per named ID.
    const t = kyto();
    t.replace(KYTO_PLAN, '| kyto/0.1/M00/T01 | 形态 | — |', '| kyto/0.1/M00/T01 | 形态 | `krepi/0.1/F01/T04`–`krepi/0.1/F01/T05` |');
    t.assertError('plans/kyto-0.1.md:31: kyto/0.1/M00/T01 names krepi/0.1/F01/T04 in its dependency cell; cross-project prerequisites belong in the criteria');
    t.assertError('kyto/0.1/M00/T01 names krepi/0.1/F01/T05 in its dependency cell');
  });

  it('prerequisites that wait on each other belong in the criteria', () => {
    // Electrical selection and the form wait on each other (ADR-0036): in the criteria they do not order the queue;
    // written into the dependency cells they form a cycle.
    const t = kyto();
    t.replace(KYTO_PLAN, '| 7 | `kyto/0.1/E00/T02` | 电源 |\n| 8 | `kyto/0.1/M00/T00` | 工具链 |\n| 9 | `kyto/0.1/M00/T01` | 形态 |\n',
      '| 7 | `kyto/0.1/M00/T01` | 形态 |\n| 8 | `kyto/0.1/M00/T00` | 工具链 |\n| 9 | `kyto/0.1/E00/T02` | 电源 |\n');
    expect(t.errors()).toEqual([]);
    t.replace(KYTO_PLAN, '| kyto/0.1/E00/T02 | 电源 | — |', '| kyto/0.1/E00/T02 | 电源 | `kyto/0.1/M00/T01` |');
    t.replace(KYTO_PLAN, '| kyto/0.1/M00/T01 | 形态 | — |', '| kyto/0.1/M00/T01 | 形态 | `kyto/0.1/E00/T02` |');
    t.assertError('kyto stage dependency cycle: kyto/0.1/E00/T02 -> kyto/0.1/M00/T01 -> kyto/0.1/E00/T02');
  });

  it('dependency depth at the limit', () => {
    // The four HIL tasks form one chain.
    const r = kyto().result();
    expect(r.errors).toEqual([]);
    expect(r.counts.depth).toBe(KYTO_DEPTH_LIMIT);
  });

  it('dependency depth over the limit', () => {
    const t = kyto();
    addChain(t, 1);
    t.assertError('kyto stage dependency depth 5 exceeds the limit 4: kyto/0.1/H00/T00 -> kyto/0.1/H00/T01 -> kyto/0.1/H00/T02 -> kyto/0.1/H00/T03 -> kyto/0.1/H00/T04');
  });

  it('depth limit is read from the small table of the overview', () => {
    const t = kyto();
    addChain(t, 1);
    t.replace(KYTO_OVERVIEW, depthTable(KYTO_DEPTH_LIMIT), depthTable(KYTO_DEPTH_LIMIT + 1));
    expect(t.errors()).toEqual([]);
    t.replace(KYTO_OVERVIEW, depthTable(KYTO_DEPTH_LIMIT + 1), '');
    t.assertError('plans/kyto.md: no table | 链深上限 | 说明 | (T63) gives the depth limit of guardrail 9');
  });

  it('no depth limit without the overview', () => {
    const t = kyto();
    t.remove(KYTO_OVERVIEW);
    addChain(t, 1);
    const r = t.result();
    expect(r.errors).toEqual([]);
    expect(r.counts.depth).toBe(KYTO_DEPTH_LIMIT + 1);
  });

  it('queue order follows dependencies', () => {
    const t = kyto();
    t.replace(KYTO_PLAN, '| 1 | `kyto/0.1/H00/T00` | 工具基座 |\n| 2 | `kyto/0.1/H00/T01` | 判定规则 |\n', '| 1 | `kyto/0.1/H00/T01` | 判定规则 |\n| 2 | `kyto/0.1/H00/T00` | 工具基座 |\n');
    t.assertError('kyto/0.1/H00/T01: queued before its dependency kyto/0.1/H00/T00');
  });

  it('queue lists every task', () => {
    const t = kyto();
    t.replace(KYTO_PLAN, '| 9 | `kyto/0.1/M00/T01` | 形态 |\n', '');
    t.assertError('kyto/0.1/M00/T01: missing from the stage 0.1 progress queue');
  });

  it('task rows in other tables are definitions', () => {
    // The checker read a table row that starts with a kyto ID anywhere on a stage plan as a definition, so
    // prerequisite tables start their rows with text. The spec reads definitions in the tables of T01, T02 and T05
    // only: a row of no such table (here a lone row, no table at all) is not read (the port map's difference).
    const t = kyto();
    t.replace(KYTO_PLAN, '## 推进队列', '| `kyto/0.1/M00/T01` | D1 | 前提 |\n\n## 推进队列');
    expect(t.errors()).toEqual([]);
  });

  it('milestone needs a status row', () => {
    const t = kyto();
    t.replace(KYTO_STATE, '| kyto/0.1/E00 | PLANNED | NOT RUN | 选型 |\n', '');
    t.assertError('kyto/0.1/E00: kyto stage milestone missing from current status');
  });

  it('missing state file', () => {
    const t = kyto();
    t.remove(KYTO_STATE);
    t.assertError('missing kyto stage state: progress/projects/kyto-0.1.md');
  });

  it('streams are e m and h', () => {
    // An F, P or V ID in a dependency cell is no kyto dependency; it is reported as retired.
    const t = kyto();
    t.replace(KYTO_PLAN, '| kyto/0.1/E00/T01 | 键盘 | — |', '| kyto/0.1/E00/T01 | 键盘 | `kyto/0.1/F00/T01` |');
    expect(t.errors()).toEqual([`plans/kyto-0.1.md:23: retired ID kyto/0.1/F00/T01; ${STREAMS}`]);
    // An F, P or V ID is no kyto stage ID.
    t.replace(KYTO_PLAN, '| kyto/0.1/M00/T00 | 工具链', '| kyto/0.1/F00/T00 | 工具链');
    t.assertError('plans/kyto-0.1.md:30: invalid kyto stage ID kyto/0.1/F00/T00');
    t.assertError('plans/kyto-0.1.md:30: retired ID kyto/0.1/F00/T00; kyto uses only the E, M and H streams');
  });

  it('other stream letters are retired', () => {
    // A letter outside E, M and H, such as the S of the stream set the owner did not choose, is no kyto stream
    // either: the dependency is not counted and the ID is reported.
    const t = kyto();
    t.replace(KYTO_PLAN, '| kyto/0.1/E00/T01 | 键盘 | — |', '| kyto/0.1/E00/T01 | 键盘 | `kyto/0.1/S00/T00` |');
    const r = t.result();
    expect(r.errors).toEqual([`plans/kyto-0.1.md:23: retired ID kyto/0.1/S00/T00; ${STREAMS}`]);
    expect(r.counts.depth).toBe(4);
  });

  it('retired ids outside the kept plans and records', () => {
    // kyma IDs are void (ADR-0036) and kyto has no F, P or V streams. A file named history is not a history directory.
    const t = kyto();
    t.write('docs/governance/tracking.md', RETIRED_TEXT);
    t.write('docs/history.md', RETIRED_TEXT);
    expect(t.errors()).toEqual(['docs/governance/tracking.md', 'docs/history.md'].flatMap(name => [
      `${name}:3: retired ID kyma/0.1/F00/T00; ${KYMA}`, `${name}:3: retired ID kyto/0.1/F00/T01; ${STREAMS}`,
    ]));
  });

  it('retired ids of each stream and level', () => {
    // Milestone and task IDs of the P, V and F streams, and kyma IDs of any stream, each reported once.
    const t = kyto();
    t.write('docs/governance/tracking.md', '# 说明\n\n性能原为kyto/0.1/P00。\n验证原为 `kyto/0.1/V01/T02`、`kyto/0.1/V01/T02`。\n基座原为kyto/0.1/F00。\n键盘误写为 kyma/0.1/E00/T01。\n');
    expect(t.errors()).toEqual([
      `docs/governance/tracking.md:3: retired ID kyto/0.1/P00; ${STREAMS}`,
      `docs/governance/tracking.md:4: retired ID kyto/0.1/V01/T02; ${STREAMS}`,
      `docs/governance/tracking.md:5: retired ID kyto/0.1/F00; ${STREAMS}`,
      `docs/governance/tracking.md:6: retired ID kyma/0.1/E00/T01; ${KYMA}`,
    ]);
  });

  it('retired ids in the kept plans and records', () => {
    // Archived plans, history, decisions, dated research and proposals, and the ID migration ledgers keep the old IDs.
    const t = kyto();
    for (const name of ['plans/archive/kyma-0.1.md', 'progress/archive/kyma-0.1.md', 'progress/history/kyto/2026-11-10-reinstantiation.md',
      'docs/decisions/0036-kyma-into-kyto.md', 'docs/research/kosmo-target/display.md', 'docs/proposals/kosmo-display-stack.md', 'plans/krepi-id-migration.md']) {
      t.write(name, RETIRED_TEXT);
    }
    expect(t.errors()).toEqual([]);
  });

  it('current kyto proposals name no retired ids', () => {
    // kyto 0.1 writes its current proposals as docs/proposals/kyto-<topic>.md (plans/kyto.md).
    const t = kyto();
    t.write('docs/proposals/kyto-keyboard.md', RETIRED_TEXT);
    expect(t.errors()).toEqual([
      `docs/proposals/kyto-keyboard.md:3: retired ID kyma/0.1/F00/T00; ${KYMA}`,
      `docs/proposals/kyto-keyboard.md:3: retired ID kyto/0.1/F00/T01; ${STREAMS}`,
    ]);
  });

  it('retired kyma id in the dependency cell', () => {
    // The successor of a kyma task is a kyto task, written in the dependency cell: the ID is reported as retired, not
    // as a cross-project prerequisite.
    const t = kyto();
    t.replace(KYTO_PLAN, '| kyto/0.1/E00/T01 | 键盘 | — |', '| kyto/0.1/E00/T01 | 键盘 | `kyma/0.1/F00/T01` |');
    expect(t.errors()).toEqual([`plans/kyto-0.1.md:23: retired ID kyma/0.1/F00/T01; ${KYMA}`]);
  });
});
