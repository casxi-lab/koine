// The stage checks moved from scripts/check_krepi_stages.py (extractor/sources/stages.ts; koine/0.3/A01/T01 batch 1):
// the cases of scripts/test_krepi_stages.py that batch 1 ports, by class and name (FixtureStages, KoineStages,
// SplitStages, RepositoryStages; progress/data/koine-0.3/a01-t01-port-map.tsv), on the same fixtures
// (tests/stages/fixture.ts). Each case checks one project, as the checker's validate_<p>_stages did. Differences:
// the version checkpoint tables of the cases have the header of T03 (the checker's fixture wrote `要求` for its last
// column, which the spec does not read as a checkpoint table); RepositoryStages reads this checkout's pages. Besides
// the ported cases: the queue (DD-160, DD-169), the diagnostics' level, code and place, and one case for each
// judgment no case of the checker asserted (judgments no checker case reaches).

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { isMarkdownDocument } from '../../extractor/lib/context.ts';
import { compareStages } from '../../extractor/lib/ledger-view.ts';
import { foundedProjects } from '../../extractor/lib/projects.ts';
import { parseTableSpec, withTableSpec } from '../../extractor/lib/spec.ts';
import { parseStagePlan } from '../../extractor/sources/plans-stage.ts';
import { checkStages, rangeMembers, retiredExempt, stageDocuments, type SwitchedStage } from '../../extractor/sources/stages.ts';
import { currentStatusPages } from '../../extractor/sources/stage-pages.ts';
import { ledgerOf } from '../../extractor/spec-gate.ts';
import type { Diagnostic, ProjectId } from '../../shared/model.ts';
import {
  DEPTH_LIMIT, FIXTURE_MIGRATION, FIXTURE_OVERVIEW, FIXTURE_PLAN, FIXTURE_STATE, HANDOFF_LIMIT, KALYX_DEPTH_LIMIT, KALYX_FIXTURE_OVERVIEW,
  KALYX_FIXTURE_PLAN, KALYX_FIXTURE_STATE, KALYX_OVERVIEW, KALYX_PLAN, KALYX_STATE, KOINE_FIXTURE_OVERVIEW, KOINE_FIXTURE_PLAN,
  KOINE_FIXTURE_STATE, KOINE_OVERVIEW, KOINE_PLAN, KOINE_STATE, MIGRATION, OVERVIEW, PLAN, README, SPLIT_FIXTURE_PLAN, SPLIT_FIXTURE_PLAN_F00,
  SPLIT_FIXTURE_PLAN_V00, SPLIT_FIXTURE_STATE, SPLIT_FIXTURE_STATE_F00, SPLIT_FIXTURE_STATE_V00, SPLIT_PLAN_F00, SPLIT_PLAN_V00, SPLIT_README,
  SPLIT_STATE_F00, SPLIT_STATE_V00, STATE, depthTable, withReserved,
} from './fixture.ts';
import { counts, ctx, LEDGER_DIGEST, Tree } from './tree.ts';

/** The krepi stage of the checker's FixtureStages. */
function fixture(): Tree {
  return new Tree([[PLAN, FIXTURE_PLAN], [STATE, FIXTURE_STATE], [OVERVIEW, FIXTURE_OVERVIEW], [MIGRATION, FIXTURE_MIGRATION]], 'krepi');
}

/** Add a milestone whose tasks are [dependencies, exclusions] cells, queued after the fixture tasks. */
function addMilestone(t: Tree, milestone: string, tasks: [string, string][]): void {
  t.replace(PLAN, '| krepi/0.1/V00 | 证明 | 本节任务全部 COMPLETE |\n', `| krepi/0.1/V00 | 证明 | 本节任务全部 COMPLETE |\n| ${milestone} | 补充 | 本节任务全部 COMPLETE |\n`);
  const rows = tasks.map(([deps, excluded], n) => `| ${milestone}/T${String(n).padStart(2, '0')} | 补充 | ${deps} | D1：交付 | ${excluded} | S |\n`).join('');
  t.replace(PLAN, '| D1：布局 | — | M |\n', `| D1：布局 | — | M |\n${rows}`);
  const queue = tasks.map((_, n) => `| ${5 + n} | \`${milestone}/T${String(n).padStart(2, '0')}\` | 补充 |\n`).join('');
  t.replace(PLAN, '| 4 | `krepi/0.1/F00/T02` | CI |\n', `| 4 | \`krepi/0.1/F00/T02\` | CI |\n${queue}`);
  t.replace(STATE, '| krepi/0.1/V00 | PLANNED | NOT RUN | 证明 |\n', `| krepi/0.1/V00 | PLANNED | NOT RUN | 证明 |\n| ${milestone} | PLANNED | NOT RUN | 补充 |\n`);
}

/** Add `length` tasks, each depending on the previous one, after krepi/0.1/F00/T02 (depth 3). */
function addChain(t: Tree, length: number): void {
  const previous = ['`krepi/0.1/F00/T02`', ...Array.from({ length: length - 1 }, (_, n) => `\`krepi/0.1/V01/T${String(n).padStart(2, '0')}\``)];
  addMilestone(t, 'krepi/0.1/V01', previous.map(dep => [dep, '—']));
}

function block(t: Tree, id: string): void {
  t.replace(STATE, '| 队列第 1 位 |\n', `| 队列第 1 位 |\n| ${id} | BLOCKED | NOT RUN | 等待授权 |\n`);
}

/** Let krepi/0.1/V00/T00 depend on the whole krepi/0.1/F00 milestone, queued after its tasks. */
function expandVerificationDependency(t: Tree): void {
  t.replace(PLAN, '| 证明工程 | `krepi/0.1/F00/T01` |', '| 证明工程 | `krepi/0.1/F00` |');
  t.replace(PLAN, '| 3 | `krepi/0.1/V00/T00` | 证明工程 |\n| 4 | `krepi/0.1/F00/T02` | CI |', '| 3 | `krepi/0.1/F00/T02` | CI |\n| 4 | `krepi/0.1/V00/T00` | 证明工程 |');
}

/** Add a version checkpoint table of [tag, tasks, positions] rows (the header of T03) and mark krepi/0.1/F00/T02 as reserved (the queue's 预留 column). */
function addCheckpoints(t: Tree, rows: [string, string, string][]): void {
  const table = rows.map(([tag, tasks, places]) => `| \`${tag}\` | 版本 | ${tasks} | ${places} | — |\n`).join('');
  t.replace(PLAN, '## 推进队列\n', `## 版本检查点\n\n| 版本（标签） | 标题 | 任务 | 队列位次 | 检查点门之外的要求 |\n| --- | --- | --- | --- | --- |\n${table}\n## 推进队列\n`);
  t.write(PLAN, withReserved(t.text(PLAN), 'krepi/0.1/F00/T02'));
}

const CHECKPOINTS: [string, string, string][] = [
  ['v0.1.0-dev.1', '`krepi/0.1/F00/T00`–`krepi/0.1/F00/T01`', '#1–#2'],
  ['v0.1.0', '`krepi/0.1/V00`、`krepi/0.1/F00/T02`', '#3–#4'],
];

describe('a defect of a stage plan is one diagnostic (0.3\'s DD-220)', () => {
  // These checks judge it; the reader of the plan (sources/plans-stage.ts), which reported it too under a `plan-*` code,
  // does not any more. A row per code taken out: the code, the change that brought it about, the code of the checks.
  const dep = (to: string) => (t: Tree) => t.replace(PLAN, '| 证明工程 | `krepi/0.1/F00/T01` |', `| 证明工程 | \`${to}\` |`);
  const checkpoints = (...rows: [string, string, string][]) => (t: Tree) => addCheckpoints(t, rows);
  const cases: [was: string, change: (t: Tree) => void, now: string][] = [
    ['plan-duplicate-milestone', t => t.replace(PLAN, '| krepi/0.1/V00 | 证明 |', '| krepi/0.1/F00 | 证明 |'), 'stage-definition-duplicate'],
    ['plan-duplicate-task', t => t.replace(PLAN, '| krepi/0.1/F00/T02 | CI', '| krepi/0.1/F00/T01 | CI'), 'stage-definition-duplicate'],
    ['plan-task-stage', t => t.replace(PLAN, '| krepi/0.1/F00/T02 | CI', '| krepi/0.2/F00/T02 | CI'), 'stage-id-stage'],
    ['plan-cancelled-defined', t => t.replace(PLAN, '| krepi/0.1/F00/T02 | CI', '| krepi/0.1/V00/T01 | CI'), 'stage-cancelled-defined'],
    ['plan-dep-cancelled', dep('krepi/0.1/V00/T01'), 'stage-dep-cancelled'],
    ['plan-dep-undefined', dep('krepi/0.1/V99/T00'), 'stage-dep-undefined'],
    ['plan-dep-cycle', t => t.replace(PLAN, '| 仓库 | — |', '| 仓库 | `krepi/0.1/V00/T00` |'), 'stage-dep-cycle'],
    ['plan-no-queue', t => t.replace(PLAN, '## 推进队列', '## 顺序'), 'stage-queue-missing'],
    ['plan-no-queue', t => t.replace(PLAN, '| 位次 | Task ID | 目标 |', '| 位次 | 任务 | 目标 |'), 'stage-queue-unqueued'],
    ['plan-checkpoint-tags', checkpoints(['v0.1.0-dev.2', CHECKPOINTS[0][1], '#1–#2'], CHECKPOINTS[1]), 'stage-checkpoint-tags'],
    ['plan-checkpoint-cancelled', checkpoints(CHECKPOINTS[0], ['v0.1.0', '`krepi/0.1/V00`、`krepi/0.1/F00/T02`、`krepi/0.1/V00/T01`', '#3–#4']), 'stage-cancelled-named'],
    ['plan-checkpoint-undefined', checkpoints(CHECKPOINTS[0], ['v0.1.0', '`krepi/0.1/V00`、`krepi/0.1/F00/T02`、`krepi/0.1/F00/T07`', '#3–#4']), 'stage-reference-undefined'],
    ['plan-checkpoint-overlap', checkpoints(CHECKPOINTS[0], ['v0.1.0', '`krepi/0.1/V00`、`krepi/0.1/F00/T01`–`krepi/0.1/F00/T02`', '#2–#4']), 'stage-checkpoint-overlap'],
    ['plan-checkpoint-positions', checkpoints(CHECKPOINTS[0], ['v0.1.0', CHECKPOINTS[1][1], '#3']), 'stage-checkpoint-positions'],
    ['plan-checkpoint-missing', checkpoints(CHECKPOINTS[0], ['v0.1.0', '`krepi/0.1/F00/T02`', '#4']), 'stage-checkpoint-missing'],
    ['plan-checkpoint-order', checkpoints(['v0.1.0-dev.1', '`krepi/0.1/F00/T00`、`krepi/0.1/V00/T00`', '#1、#3'], ['v0.1.0', '`krepi/0.1/F00/T01`–`krepi/0.1/F00/T02`', '#2、#4']), 'stage-checkpoint-order'],
  ];
  it.each(cases)('%s', (was, change, now) => {
    const t = fixture();
    change(t);
    expect(t.result().codes).toContain(now);
    expect(parseStagePlan(t.text(PLAN), PLAN, ctx)!.diagnostics.map(d => d.code)).not.toContain(was);
  });

  it('plan-dep-foreign stays a warning where the rule lets the dependency cell name another project, and is no second error where it does not', () => {
    const cell = (project: string) => FIXTURE_PLAN.replaceAll('krepi/', `${project}/`).replace(`| 证明工程 | \`${project}/0.1/F00/T01\` |`, `| 证明工程 | \`kosmo/0.1/F00/T00\` |`);
    const reader = (project: string) => parseStagePlan(cell(project), `plans/${project}-0.1.md`, ctx)!.diagnostics.filter(d => d.code === 'plan-dep-foreign').map(d => d.level);
    expect([reader('krepi'), reader('kyto')]).toEqual([['warning'], []]);
  });
});

describe('FixtureStages', () => {
  it('fixture is valid', () => {
    const r = fixture().result();
    expect(r.errors).toEqual([]);
    expect(r.counts).toEqual(counts({ stages: 1, milestones: 2, tasks: 4, depth: 3, cancelled: 1 }));
  });

  it('completed tasks leave the dependency chain', () => {
    const t = fixture();
    t.replace(STATE, '| krepi/0.1/F00/T00 | IN PROGRESS | NOT RUN |', '| krepi/0.1/F00/T00 | COMPLETE | PASS |');
    expect(t.result().counts.depth).toBe(2);
  });

  it('milestone dependency counts all its tasks in depth', () => {
    const t = fixture();
    expandVerificationDependency(t);
    const r = t.result();
    expect(r.errors).toEqual([]);
    expect(r.counts.depth).toBe(4);
  });

  it('dependency depth at the limit', () => {
    const t = fixture();
    addChain(t, DEPTH_LIMIT - 3);
    const r = t.result();
    expect(r.errors).toEqual([]);
    expect(r.counts.depth).toBe(DEPTH_LIMIT);
  });

  it('dependency depth over the limit', () => {
    const t = fixture();
    addChain(t, DEPTH_LIMIT - 2);
    const chain = ['krepi/0.1/F00/T00', 'krepi/0.1/F00/T01', 'krepi/0.1/F00/T02', ...Array.from({ length: DEPTH_LIMIT - 2 }, (_, n) => `krepi/0.1/V01/T${String(n).padStart(2, '0')}`)];
    t.assertError(`krepi stage dependency depth ${DEPTH_LIMIT + 1} exceeds the limit ${DEPTH_LIMIT}: ${chain.join(' -> ')}`);
    // Finished tasks leave the chain.
    t.replace(STATE, '| krepi/0.1/F00/T00 | IN PROGRESS | NOT RUN |', '| krepi/0.1/F00/T00 | COMPLETE | PASS |');
    const r = t.result();
    expect(r.errors).toEqual([]);
    expect(r.counts.depth).toBe(DEPTH_LIMIT);
  });

  it('depth limit is read from the small table of the delivery plan', () => {
    const t = fixture();
    addChain(t, DEPTH_LIMIT - 2);
    t.replace(OVERVIEW, depthTable(DEPTH_LIMIT), depthTable(DEPTH_LIMIT + 1));
    const r = t.result();
    expect(r.errors).toEqual([]);
    expect(r.counts.depth).toBe(DEPTH_LIMIT + 1);
    t.replace(OVERVIEW, depthTable(DEPTH_LIMIT + 1), '');
    t.assertError('plans/krepi.md: no table | 链深上限 | 说明 | (T63) gives the depth limit of guardrail 9');
  });

  it('cross milestone handoffs within limit', () => {
    const t = fixture();
    const target = '`krepi/0.1/F00/T02`';
    // A row naming the task twice counts once.
    addMilestone(t, 'krepi/0.1/V01', [...Array.from({ length: HANDOFF_LIMIT - 1 }, (): [string, string] => ['—', target]), ['—', `${target}；${target}`]]);
    // Exclusions within the task's own milestone are not handoffs.
    t.replace(PLAN, '| D1：初始提交 | — |', `| D1：初始提交 | ${target} |`);
    const r = t.result();
    expect(r.errors).toEqual([]);
    expect(r.counts.handoffs).toBe(HANDOFF_LIMIT);
  });

  it('too many cross milestone handoffs', () => {
    const t = fixture();
    const target = '`krepi/0.1/F00/T02`';
    addMilestone(t, 'krepi/0.1/V01', Array.from({ length: HANDOFF_LIMIT }, (): [string, string] => ['—', target]));
    t.replace(PLAN, '| D1：布局 | — |', `| D1：布局 | ${target} |`);
    t.assertError(`krepi/0.1/F00/T02: receives ${HANDOFF_LIMIT + 1} cross-milestone handoffs, limit ${HANDOFF_LIMIT}`);
  });

  it('blocked tasks report their downstream tasks', () => {
    const t = fixture();
    t.replace(STATE, '| krepi/0.1/F00/T00 | IN PROGRESS |', '| krepi/0.1/F00/T00 | BLOCKED |');
    block(t, 'krepi/0.1/F00/T01');
    const r = t.result();
    expect(r.errors).toEqual([]);
    expect(r.counts.blocked).toBe(2);
    expect(r.counts.downstream).toEqual({ 'krepi/0.1/F00/T00': 3, 'krepi/0.1/F00/T01': 2 });
  });

  it('blocked downstream expands milestone references', () => {
    const t = fixture();
    expandVerificationDependency(t);
    block(t, 'krepi/0.1/F00/T02');
    const r = t.result();
    expect(r.errors).toEqual([]);
    expect(r.counts.downstream['krepi/0.1/F00/T02']).toBe(1);
  });

  it('blocked milestones and other states are not reported', () => {
    const t = fixture();
    t.replace(STATE, '| krepi/0.1/V00 | PLANNED |', '| krepi/0.1/V00 | BLOCKED |');
    const r = t.result();
    expect(r.errors).toEqual([]);
    expect(r.counts.blocked).toBe(0);
    expect(r.counts.downstream).toEqual({});
  });

  it('cancelled rows are not definitions', () => {
    const r = fixture().result();
    expect(r.errors).toEqual([]);
    expect(r.counts.tasks).toBe(4);
    expect(r.counts.cancelled).toBe(1);
  });

  it('cancelled row has four columns', () => {
    const t = fixture();
    // A row of three cells in a table of four: the table stays a cancelled-task table.
    t.replace(PLAN, '| krepi/0.1/V00/T01 | 2026-11-03 | 旧证明目标 | `krepi/0.1/V00/T00` |', '| krepi/0.1/V00/T01 | 2026-11-03 | 旧证明目标 |');
    t.assertError('invalid krepi stage cancellation row');
  });

  it('cancelled id is not defined again', () => {
    const t = fixture();
    t.replace(PLAN, '| krepi/0.1/F00/T02 | CI', '| krepi/0.1/V00/T01 | CI');
    t.assertError('krepi/0.1/V00/T01: cancelled krepi stage ID is defined again');
  });

  it('cancelled id is not a dependency', () => {
    const t = fixture();
    t.replace(PLAN, '| 证明工程 | `krepi/0.1/F00/T01` |', '| 证明工程 | `krepi/0.1/V00/T01` |');
    t.assertError('krepi/0.1/V00/T00: depends on cancelled krepi stage ID krepi/0.1/V00/T01');
  });

  it('cancelled id is not queued', () => {
    const t = fixture();
    t.replace(PLAN, '| 4 | `krepi/0.1/F00/T02` | CI |\n', '| 4 | `krepi/0.1/F00/T02` | CI |\n| 5 | `krepi/0.1/V00/T01` | 旧证明目标 |\n');
    t.assertError('queue entry krepi/0.1/V00/T01 is cancelled');
  });

  it('cancelled id has no status row', () => {
    const t = fixture();
    block(t, 'krepi/0.1/V00/T01');
    t.assertError('krepi/0.1/V00/T01: cancelled krepi stage ID has a status row');
  });

  it('cancelled id is named only in the cancelled tables', () => {
    const t = fixture();
    t.replace(OVERVIEW, '首个任务为 `krepi/0.1/F00/T00`', '首个任务为 `krepi/0.1/V00/T01`');
    t.assertError('plans/krepi.md: cancelled krepi stage ID krepi/0.1/V00/T01 is named outside the cancelled-task tables');
  });

  it('cancelled id outside the migration table', () => {
    const t = fixture();
    t.replace(MIGRATION, '### 新增编号\n\n无。', '### 新增编号\n\n继任 krepi/0.1/V00/T01 的任务。');
    t.assertError('plans/krepi-id-migration.md: cancelled krepi stage ID krepi/0.1/V00/T01 is named outside the cancelled-task tables');
  });

  it('cancellation after the retirement is only in the stage plan', () => {
    // Since the ledger retired (ADR-0071) a cancellation is registered only in the stage plan; the ledger's table
    // keeps the IDs registered before.
    const t = fixture();
    t.replace(PLAN, '| krepi/0.1/V00/T01 | 2026-11-03 | 旧证明目标 | `krepi/0.1/V00/T00` |\n',
      '| krepi/0.1/V00/T01 | 2026-11-03 | 旧证明目标 | `krepi/0.1/V00/T00` |\n| krepi/0.1/F00/T03 | 2026-11-30 | 旧 CI | `krepi/0.1/F00/T02` |\n');
    const r = t.result();
    expect(r.errors).toEqual([]);
    expect(r.counts.cancelled).toBe(2);
    t.replace(OVERVIEW, '首个任务为 `krepi/0.1/F00/T00`', '首个任务为 `krepi/0.1/F00/T03`');
    t.assertError('plans/krepi.md: cancelled krepi stage ID krepi/0.1/F00/T03 is named outside');
  });

  it('range must not contain cancelled ids', () => {
    const t = fixture();
    t.replace(OVERVIEW, 'krepi/0.1/F00/T00–T02', 'krepi/0.1/V00/T00–T01');
    t.assertError('plans/krepi.md: range contains cancelled krepi stage ID krepi/0.1/V00/T01');
  });

  it('cancelled id next to chinese text', () => {
    // IDs are delimited by ASCII only.
    const t = fixture();
    t.replace(OVERVIEW, '首个任务为 `krepi/0.1/F00/T00`', '首个任务为krepi/0.1/V00/T01作废');
    t.assertError('plans/krepi.md: cancelled krepi stage ID krepi/0.1/V00/T01 is named outside the cancelled-task tables');
  });

  it('undefined reference next to chinese text', () => {
    const t = fixture();
    t.replace(OVERVIEW, '首个任务为 `krepi/0.1/F00/T00`', '首个任务为 krepi/0.1/F00/T07的');
    t.assertError('undefined krepi stage reference krepi/0.1/F00/T07');
  });

  it('range next to chinese text', () => {
    const t = fixture();
    t.replace(OVERVIEW, '基座为 krepi/0.1/F00/T00–T02。', '基座为krepi/0.1/V00/T00–T01三行。');
    t.assertError('plans/krepi.md: range contains cancelled krepi stage ID krepi/0.1/V00/T01');
  });

  it('full form range members are checked', () => {
    const t = fixture();
    t.replace(OVERVIEW, 'krepi/0.1/F00/T00–T02', '`krepi/0.1/V00/T00`–`krepi/0.1/V00/T01`');
    t.assertError('plans/krepi.md: range contains cancelled krepi stage ID krepi/0.1/V00/T01');
  });

  it('full form range shares its parent', () => {
    const t = fixture();
    t.replace(OVERVIEW, 'krepi/0.1/F00/T00–T02', 'krepi/0.1/F00/T00–krepi/0.1/V00/T02');
    t.assertError('invalid krepi stage ID range krepi/0.1/F00/T00–krepi/0.1/V00/T02');
    expect(rangeMembers('krepi/0.1/F00/T00', 'krepi/0.1/V00/T02')).toBeUndefined();
    expect(rangeMembers('krepi/0.1/F00/T08', 'T10')).toEqual(['krepi/0.1/F00/T08', 'krepi/0.1/F00/T09', 'krepi/0.1/F00/T10']);
  });

  it('cancelled section without blank line before next heading', () => {
    const t = fixture();
    const row = '| krepi/0.1/V00/T01 | 2026-11-03 | 旧证明目标 | `krepi/0.1/V00/T00` |\n';
    t.replace(PLAN, row, `${row}## 附注\n\n无。\n`);
    expect(t.errors()).toEqual([]);
  });

  it('handoffs count range members', () => {
    const t = fixture();
    addMilestone(t, 'krepi/0.1/V01', Array.from({ length: HANDOFF_LIMIT + 1 }, (): [string, string] => ['—', 'krepi/0.1/F00/T00–T02']));
    t.assertError(`krepi/0.1/F00/T01: receives ${HANDOFF_LIMIT + 1} cross-milestone handoffs, limit ${HANDOFF_LIMIT}`);
  });

  it('history may name cancelled ids', () => {
    const t = fixture();
    t.write('progress/history/krepi/2026-11-03-note.md', '# 记录\n\n取消 krepi/0.1/V00/T01。\n');
    expect(t.errors()).toEqual([]);
  });

  it('identifier must match its stage', () => {
    const t = fixture();
    t.replace(PLAN, '| krepi/0.1/F00 | 基座', '| krepi/0.2/F00 | 基座');
    t.assertError('does not belong to stage 0.1');
  });

  it('invalid identifier', () => {
    // krepi, kalyx and kosmo use the F, P and V streams; E, M and H are kyto's.
    const t = fixture();
    t.replace(PLAN, '| krepi/0.1/F00/T02 | CI', '| krepi/0.1/M00/T02 | CI');
    t.replace(PLAN, '| krepi/0.1/V00/T00 | 证明工程', '| krepi/0.1/E00/T00 | 证明工程');
    t.assertError('plans/krepi-0.1.md:14: invalid krepi stage ID krepi/0.1/M00/T02');
    t.assertError('plans/krepi-0.1.md:20: invalid krepi stage ID krepi/0.1/E00/T00');
  });

  it('duplicate definition', () => {
    const t = fixture();
    t.replace(PLAN, '| krepi/0.1/F00/T02 | CI', '| krepi/0.1/F00/T01 | CI');
    t.assertError('duplicate krepi stage definition krepi/0.1/F00/T01');
  });

  it('task rows have six columns', () => {
    const t = fixture();
    t.replace(PLAN, '| D1：required 检查 | — | M |', '| D1：required 检查 |');
    t.assertError('invalid krepi stage definition row');
  });

  it('unknown dependency', () => {
    const t = fixture();
    t.replace(PLAN, '| 证明工程 | `krepi/0.1/F00/T01` |', '| 证明工程 | `krepi/0.1/V99/T00` |');
    t.assertError('undefined krepi stage dependency krepi/0.1/V99/T00');
  });

  it('later stage dependency is rejected', () => {
    const t = fixture();
    t.write('plans/krepi-0.2.md', '# 0.2\n\n| ID | 成果 | 关闭条件 |\n| --- | --- | --- |\n| krepi/0.2/F00 | 后续 | — |\n\n## 推进队列\n');
    t.write('progress/projects/krepi-0.2.md', '# 0.2 状态\n\n| ID | 工作状态 | 验证结果 | 说明 |\n| --- | --- | --- | --- |\n| krepi/0.2/F00 | PLANNED | NOT RUN | — |\n');
    t.replace(PLAN, '| 证明工程 | `krepi/0.1/F00/T01` |', '| 证明工程 | `krepi/0.2/F00` |');
    t.assertError('krepi/0.1/V00/T00: depends on later stage krepi/0.2/F00');
  });

  it('verification must not wait for performance', () => {
    const t = fixture();
    t.replace(PLAN, '| krepi/0.1/V00 | 证明 | 本节任务全部 COMPLETE |', '| krepi/0.1/V00 | 证明 | 本节任务全部 COMPLETE |\n| krepi/0.1/P00 | 性能 | — |');
    t.replace(STATE, '| krepi/0.1/V00 | PLANNED | NOT RUN | 证明 |', '| krepi/0.1/V00 | PLANNED | NOT RUN | 证明 |\n| krepi/0.1/P00 | PLANNED | NOT RUN | 性能 |');
    t.replace(PLAN, '| 证明工程 | `krepi/0.1/F00/T01` |', '| 证明工程 | `krepi/0.1/P00` |');
    t.assertError('verification work depends on a performance task');
  });

  it('cycle', () => {
    const t = fixture();
    t.replace(PLAN, '| 仓库 | — |', '| 仓库 | `krepi/0.1/F00/T02` |');
    t.assertError('krepi stage dependency cycle');
  });

  it('missing state file', () => {
    const t = fixture();
    t.remove(STATE);
    t.assertError('missing krepi stage state: progress/projects/krepi-0.1.md');
  });

  it('missing milestone state', () => {
    const t = fixture();
    t.replace(STATE, '| krepi/0.1/V00 | PLANNED | NOT RUN | 证明 |\n', '');
    t.assertError('krepi/0.1/V00: krepi stage milestone missing from current status');
  });

  it('undefined state', () => {
    const t = fixture();
    t.replace(STATE, '| krepi/0.1/F00/T00 | IN PROGRESS |', '| krepi/0.1/F00/T09 | IN PROGRESS |');
    t.assertError('undefined krepi stage state ID krepi/0.1/F00/T09');
  });

  it('invalid status', () => {
    const t = fixture();
    t.replace(STATE, '| krepi/0.1/F00 | IN PROGRESS | NOT RUN |', '| krepi/0.1/F00 | STARTED | NOT RUN |');
    t.assertError('invalid krepi stage status row');
  });

  it('status note limit', () => {
    const t = fixture();
    t.replace(STATE, '| 队列第 1 位 |', `| ${'记'.repeat(301)} |`);
    t.assertError('status note for krepi/0.1/F00/T00 has 301 characters, limit 300');
  });

  it('complete requires passing result', () => {
    const t = fixture();
    t.replace(STATE, '| krepi/0.1/F00/T00 | IN PROGRESS | NOT RUN |', '| krepi/0.1/F00/T00 | COMPLETE | NOT RUN |');
    t.assertError('krepi/0.1/F00/T00: COMPLETE without a scoped passing result');
  });

  it('milestone completion requires all tasks', () => {
    const t = fixture();
    t.replace(STATE, '| krepi/0.1/F00 | IN PROGRESS | NOT RUN |', '| krepi/0.1/F00 | COMPLETE | PASS |');
    t.assertError('COMPLETE but krepi stage dependency krepi/0.1/F00/T00 is not COMPLETE');
  });

  it('missing queue', () => {
    const t = fixture();
    t.replace(PLAN, '## 推进队列', '## 顺序');
    t.assertError('missing krepi stage progress queue');
  });

  it('queue lists every task', () => {
    const t = fixture();
    t.replace(PLAN, '| 4 | `krepi/0.1/F00/T02` | CI |\n', '');
    t.assertError('krepi/0.1/F00/T02: missing from the stage 0.1 progress queue');
  });

  it('queue rejects duplicates and gaps', () => {
    const t = fixture();
    t.replace(PLAN, '| 4 | `krepi/0.1/F00/T02` |', '| 5 | `krepi/0.1/F00/T01` |');
    t.assertError('queue position 5, expected 4');
    t.assertError('duplicate queue entry krepi/0.1/F00/T01');
  });

  it('queue rejects milestones and foreign ids', () => {
    const t = fixture();
    t.replace(PLAN, '| 4 | `krepi/0.1/F00/T02` |', '| 4 | `krepi/0.1/F00` |');
    t.assertError('queue entry krepi/0.1/F00 is not a stage 0.1 task');
  });

  it('queue order follows dependencies', () => {
    const t = fixture();
    t.replace(PLAN, '| 2 | `krepi/0.1/F00/T01` | 工具链 |\n| 3 | `krepi/0.1/V00/T00` |', '| 2 | `krepi/0.1/V00/T00` | 工具链 |\n| 3 | `krepi/0.1/F00/T01` |');
    t.assertError('krepi/0.1/V00/T00: queued before its dependency krepi/0.1/F00/T01');
  });

  it('completed dependency may follow', () => {
    const t = fixture();
    t.replace(PLAN, '| 1 | `krepi/0.1/F00/T00` | 仓库 |\n| 2 | `krepi/0.1/F00/T01` |', '| 1 | `krepi/0.1/F00/T01` | 仓库 |\n| 2 | `krepi/0.1/F00/T00` |');
    t.assertError('krepi/0.1/F00/T01: queued before its dependency krepi/0.1/F00/T00');
    t.replace(STATE, '| krepi/0.1/F00/T00 | IN PROGRESS | NOT RUN |', '| krepi/0.1/F00/T00 | COMPLETE | PASS |');
    expect(t.errors()).toEqual([]);
  });

  it('milestone dependency expands to its tasks', () => {
    const t = fixture();
    t.replace(PLAN, '| 证明工程 | `krepi/0.1/F00/T01` |', '| 证明工程 | `krepi/0.1/F00` |');
    t.assertError('krepi/0.1/V00/T00: queued before its dependency krepi/0.1/F00/T02');
  });

  it('undefined reference', () => {
    const t = fixture();
    t.replace(OVERVIEW, '`krepi/0.1/F00/T00`', '`krepi/0.1/F07/T00`');
    t.assertError('undefined krepi stage reference krepi/0.1/F07/T00');
  });

  it('history may name retired ids', () => {
    const t = fixture();
    t.write('progress/history/krepi/2026-11-03-note.md', '# 记录\n\nkrepi/0.1/F07/T00\n');
    expect(t.errors()).toEqual([]);
  });

  it('invalid range', () => {
    const t = fixture();
    t.replace(OVERVIEW, 'krepi/0.1/F00/T00–T02', 'krepi/0.1/F00/T02–T00');
    t.assertError('invalid krepi stage ID range krepi/0.1/F00/T02–T00');
  });

  it('range members must exist', () => {
    const t = fixture();
    t.replace(OVERVIEW, 'krepi/0.1/F00/T00–T02', 'krepi/0.1/F00/T00–T03');
    t.assertError('range contains undefined krepi stage ID krepi/0.1/F00/T03');
  });

  it('version checkpoints', () => {
    const t = fixture();
    addCheckpoints(t, CHECKPOINTS);
    const r = t.result();
    expect(r.errors).toEqual([]);
    expect(r.counts.checkpoints).toBe(2);
  });

  it('checkpoints partition the tasks', () => {
    const t = fixture();
    addCheckpoints(t, [['v0.1.0-dev.1', '`krepi/0.1/F00/T00`–`krepi/0.1/F00/T01`', '#1–#2'], ['v0.1.0', '`krepi/0.1/F00/T01`–`krepi/0.1/F00/T02`', '#2、#4']]);
    t.assertError('krepi/0.1/F00/T01 belongs to checkpoints v0.1.0-dev.1 and v0.1.0');
    t.assertError('krepi/0.1/V00/T00: missing from the stage 0.1 version checkpoints');
  });

  it('checkpoint depends only on earlier checkpoints', () => {
    const t = fixture();
    addCheckpoints(t, [['v0.1.0-dev.1', '`krepi/0.1/F00/T00`、`krepi/0.1/V00/T00`', '#1、#3'], ['v0.1.0', '`krepi/0.1/F00/T01`–`krepi/0.1/F00/T02`', '#2、#4']]);
    t.assertError('krepi/0.1/V00/T00: checkpoint v0.1.0-dev.1 depends on krepi/0.1/F00/T01 of the later checkpoint v0.1.0');
  });

  it('checkpoint positions match the queue', () => {
    const t = fixture();
    addCheckpoints(t, [CHECKPOINTS[0], ['v0.1.0', '`krepi/0.1/V00/T00`、`krepi/0.1/F00/T02`', '#3']]);
    t.assertError('queue positions of checkpoint v0.1.0 do not match its tasks');
  });

  it('checkpoint tags follow the stage version', () => {
    const t = fixture();
    addCheckpoints(t, [['v0.1.0-dev.2', CHECKPOINTS[0][1], CHECKPOINTS[0][2]], ['v0.2.0', CHECKPOINTS[1][1], CHECKPOINTS[1][2]]]);
    t.assertError('version checkpoint tags are not v0.1.0-dev.1, v0.1.0 in this order');
  });

  it('reserved tasks are in the last checkpoint', () => {
    const t = fixture();
    addCheckpoints(t, [['v0.1.0-dev.1', '`krepi/0.1/F00/T00`–`krepi/0.1/F00/T02`', '#1–#2、#4'], ['v0.1.0', '`krepi/0.1/V00/T00`', '#3']]);
    t.assertError('krepi/0.1/F00/T02: reserved task is not in the last version checkpoint');
  });

  it('other plan files are not stages', () => {
    const t = fixture();
    t.write('plans/krepi-target-scope.md', '# 目标全集\n\n| krepi/0.1/F00/T00 | 承接 |\n');
    expect(t.errors()).toEqual([]);
  });
});

describe('KoineStages', () => {
  const koine = () => new Tree([[KOINE_PLAN, KOINE_FIXTURE_PLAN], [KOINE_STATE, KOINE_FIXTURE_STATE], [KOINE_OVERVIEW, KOINE_FIXTURE_OVERVIEW]], 'koine');

  it('fixture is valid', () => {
    const r = koine().result();
    expect(r.errors).toEqual([]);
    // G00/T00 hands the move to C00/T00 in its 不含 cell.
    expect(r.counts).toEqual(counts({ stages: 1, milestones: 3, tasks: 3, depth: 2, handoffs: 1 }));
  });

  it('streams are g c a and x', () => {
    // A row with another stream letter is not a koine ID; an X milestone is.
    const t = koine();
    t.replace(KOINE_PLAN, '| koine/0.1/C00 | 回填与归档 |', '| koine/0.1/F00 | 回填与归档 |');
    t.assertError('plans/koine-0.1.md:7: invalid koine stage ID koine/0.1/F00');
    t.replace(KOINE_PLAN, '| koine/0.1/F00 | 回填与归档 |', '| koine/0.1/C00 | 回填与归档 |');
    t.replace(KOINE_PLAN, '| koine/0.1/C00 | 回填与归档 | 本节任务全部 COMPLETE |\n', '| koine/0.1/C00 | 回填与归档 | 本节任务全部 COMPLETE |\n| koine/0.1/X00 | 外部文档 | 本节任务全部 COMPLETE |\n');
    t.replace(KOINE_STATE, '| koine/0.1/C00 | PLANNED | NOT RUN | 回填与归档 |\n', '| koine/0.1/C00 | PLANNED | NOT RUN | 回填与归档 |\n| koine/0.1/X00 | PLANNED | NOT RUN | 外部文档 |\n');
    const r = t.result();
    expect(r.errors).toEqual([]);
    expect(r.counts.milestones).toBe(4);
  });

  it('cross project prerequisites are not dependencies', () => {
    const t = koine();
    t.replace(KOINE_PLAN, '| koine/0.1/A00/T00 | CI | — |', '| koine/0.1/A00/T00 | CI | `krepi/0.1/F00/T02` |');
    t.assertError('koine/0.1/A00/T00 names krepi/0.1/F00/T02 in its dependency cell; cross-project prerequisites belong in the criteria');
  });

  it('queue follows dependencies', () => {
    const t = koine();
    t.replace(KOINE_PLAN, '| 2 | `koine/0.1/G00/T00` | 类别与生命周期 |\n| 3 | `koine/0.1/C00/T00` | 归档迁移 |\n', '| 2 | `koine/0.1/C00/T00` | 归档迁移 |\n| 3 | `koine/0.1/G00/T00` | 类别与生命周期 |\n');
    t.assertError('koine/0.1/C00/T00: queued before its dependency koine/0.1/G00/T00');
  });

  it('projects are checked independently', () => {
    // The krepi checks report the krepi task that a koine criterion names; a koine ID in a krepi page is checked by
    // the koine checks.
    const t = koine();
    t.assertError('plans/koine-0.1.md: undefined krepi stage reference krepi/0.1/F00/T02', 'krepi');
    expect(t.errors()).toEqual([]);
    t.write(OVERVIEW, '# krepi\n\n文档的切片由koine/0.1/A01/T01交付。\n');
    t.assertError('plans/krepi.md: undefined koine stage reference koine/0.1/A01/T01');
  });
});

describe('SplitStages', () => {
  // ADR-0066 decisions 2–5 (DD-176 of koine/0.2/A01/T02): a stage split by milestone reads as its index pages and its
  // milestone pages, with the counts of the same stage unsplit (FixtureStages).
  const split = () => new Tree([
    [PLAN, SPLIT_FIXTURE_PLAN], [SPLIT_PLAN_F00, SPLIT_FIXTURE_PLAN_F00], [SPLIT_PLAN_V00, SPLIT_FIXTURE_PLAN_V00], [STATE, SPLIT_FIXTURE_STATE],
    [SPLIT_STATE_F00, SPLIT_FIXTURE_STATE_F00], [SPLIT_STATE_V00, SPLIT_FIXTURE_STATE_V00], [OVERVIEW, FIXTURE_OVERVIEW], [MIGRATION, FIXTURE_MIGRATION],
    [README, SPLIT_README],
  ], 'krepi');

  it('split stage reads as the unsplit one', () => {
    const r = split().result();
    expect(r.errors).toEqual([]);
    expect(r.counts).toEqual(counts({ stages: 1, milestones: 2, tasks: 4, depth: 3, cancelled: 1 }));
  });

  it('stage documents follow the milestone rows', () => {
    const t = split();
    expect(stageDocuments(t.files, PLAN)).toEqual({
      plan: [[undefined, PLAN], ['F00', SPLIT_PLAN_F00], ['V00', SPLIT_PLAN_V00]],
      state: [[undefined, STATE], ['F00', SPLIT_STATE_F00], ['V00', SPLIT_STATE_V00]],
    });
    // The milestone rows of the index plan give the order, not the file names.
    const rows = '| krepi/0.1/F00 | 基座 | 本节任务全部 COMPLETE |\n| krepi/0.1/V00 | 证明 | 本节任务全部 COMPLETE |\n';
    t.replace(PLAN, rows, rows.split('\n').slice(0, 2).reverse().map(l => `${l}\n`).join(''));
    expect(stageDocuments(t.files, PLAN).plan.map(([m]) => m)).toEqual([undefined, 'V00', 'F00']);
  });

  it('a task on a milestone page is defined', () => {
    const t = split();
    t.remove(SPLIT_PLAN_V00);
    t.assertError('queue entry krepi/0.1/V00/T00 is not a stage 0.1 task');
  });

  it('a milestone page holds the task rows of its milestone', () => {
    const t = split();
    const row = '| krepi/0.1/F00/T02 | CI | `krepi/0.1/F00/T01` | D1：required 检查 | — | M |\n';
    t.replace(SPLIT_PLAN_F00, row, '');
    t.replace(SPLIT_PLAN_V00, '| krepi/0.1/V00/T00 |', `${row}| krepi/0.1/V00/T00 |`);
    t.assertError(`${SPLIT_PLAN_V00}:7: krepi/0.1/F00/T02 is not a task of krepi/0.1/V00; a milestone page holds the task rows of its milestone (ADR-0066)`);
    // A milestone row belongs to the index page.
    t.replace(SPLIT_STATE_V00, '| krepi/0.1/V00/T00 |', '| krepi/0.1/V00 | PLANNED | NOT RUN | 证明 |\n| krepi/0.1/V00/T00 |');
    t.assertError(`${SPLIT_STATE_V00}:7: krepi/0.1/V00 is not a task of krepi/0.1/V00`);
  });

  it('milestone pages come in pairs', () => {
    const t = split();
    t.remove(SPLIT_STATE_V00);
    t.assertError(`${SPLIT_PLAN_V00}: the milestone page of krepi/0.1/V00 has no state page beside the status page (ADR-0066)`);
    t.write(SPLIT_STATE_V00, SPLIT_FIXTURE_STATE_V00);
    t.remove(SPLIT_PLAN_F00);
    t.assertError(`${SPLIT_STATE_F00}: the milestone page of krepi/0.1/F00 has no plan page beside the stage plan (ADR-0066)`);
  });

  it('a milestone page names a defined milestone', () => {
    const t = split();
    t.write('plans/krepi-0.1-f01.md', '# krepi/0.1/F01 补充\n');
    t.write('progress/projects/krepi-0.1-f01.md', '# krepi/0.1/F01 补充\n');
    t.assertError('plans/krepi-0.1-f01.md: milestone page of krepi/0.1/F01, which no milestone row of the stage plan defines (ADR-0066)');
    t.assertError('progress/projects/krepi-0.1-f01.md: milestone page of krepi/0.1/F01');
    // The pages of another stage are not this stage's.
    t.remove('plans/krepi-0.1-f01.md');
    t.remove('progress/projects/krepi-0.1-f01.md');
    t.write('plans/krepi-0.2-f00.md', '# 另一阶段的里程碑页\n');
    expect(t.errors()).toEqual([]);
  });

  it('sections are read on the index page', () => {
    const t = split();
    const queue = SPLIT_FIXTURE_PLAN.slice(SPLIT_FIXTURE_PLAN.indexOf('## 推进队列'), SPLIT_FIXTURE_PLAN.indexOf('## 取消的任务'));
    t.replace(PLAN, queue, '');
    t.write(SPLIT_PLAN_F00, `${t.files.get(SPLIT_PLAN_F00)}\n${queue}`);
    t.assertError(`${PLAN}: missing krepi stage progress queue`);
  });
});

describe('the queue (DD-160, DD-169)', () => {
  it('reads positions of two digits', () => {
    // Positions 5–12: a reader that misses two-digit positions reports V01/T05–T07 unqueued.
    const t = fixture();
    addMilestone(t, 'krepi/0.1/V01', Array.from({ length: 8 }, (): [string, string] => ['—', '—']));
    expect(t.errors()).toEqual([]);
    t.replace(PLAN, '| 11 | `krepi/0.1/V01/T06` |', '| 13 | `krepi/0.1/V01/T06` |');
    t.replace(PLAN, '| 12 | `krepi/0.1/V01/T07` | 补充 |\n', '');
    expect(t.errors()).toEqual(['plans/krepi-0.1.md:45: queue position 13, expected 11', 'krepi/0.1/V01/T07: missing from the stage 0.1 progress queue']);
  });

  it('reads the queue as the first table of type T04 in its section, and judges it at error level', () => {
    const t = fixture();
    // A table of another header in the section is not the queue: its rows are neither entries nor gaps.
    t.replace(PLAN, '## 推进队列\n\n', '## 推进队列\n\n| 序 | 说明 |\n| --- | --- |\n| 1 | 计划变更 |\n\n');
    expect(t.errors()).toEqual([]);
    t.replace(PLAN, '| 2 | `krepi/0.1/F00/T01` | 工具链 |\n| 3 | `krepi/0.1/V00/T00` |', '| 2 | `krepi/0.1/V00/T00` | 工具链 |\n| 3 | `krepi/0.1/F00/T01` |');
    t.replace(PLAN, '| 4 | `krepi/0.1/F00/T02` |', '| 5 | `krepi/0.1/F00/T02` |');
    const r = t.result();
    expect(r.errors).toEqual(['plans/krepi-0.1.md:33: queue position 5, expected 4', 'krepi/0.1/V00/T00: queued before its dependency krepi/0.1/F00/T01']);
    expect(r.levels).toEqual(['error', 'error']);
  });
});

describe('every judgment', () => {
  it('is an error with a code of its own and the checker\'s message', () => {
    const t = fixture();
    t.replace(PLAN, '| 4 | `krepi/0.1/F00/T02` |', '| 5 | `krepi/0.1/F00/T01` |');
    t.replace(STATE, '| krepi/0.1/V00 | PLANNED | NOT RUN | 证明 |\n', '');
    const r = checkStages({ files: t.files, projects: ['krepi'], ledgerDigest: LEDGER_DIGEST }, ctx).diagnostics;
    expect(r.map(d => [d.level, d.code, d.src?.path, d.src?.line])).toEqual([
      ['error', 'stage-status-missing', PLAN, 6],
      ['error', 'stage-queue-position', PLAN, 29],
      ['error', 'stage-queue-duplicate', PLAN, 29],
      ['error', 'stage-queue-unqueued', PLAN, 14],
    ]);
  });

  it('keeps retired IDs where history is kept', () => {
    expect(['progress/history/kyto/x.md', 'docs/decisions/0036-x.md', 'plans/archive/kyma-0.1.md', 'docs/research/kosmo-target/x.md',
      'docs/proposals/kosmo-x.md', 'plans/krepi-id-migration.md'].map(retiredExempt)).toEqual([true, true, true, true, true, true]);
    expect(['docs/proposals/kyto-keyboard.md', 'docs/history.md', 'docs/governance/tracking.md'].map(retiredExempt)).toEqual([false, false, false]);
  });
});

describe('judgments no checker case reaches', () => {
  // Five judgments of the checker that no case of test_krepi_stages.py asserted: each is reported, and the correct
  // writing next to it is not (review 1 of batch 1, M2).
  const judged = (t: Tree) => checkStages({ files: t.files, projects: [t.project], ledgerDigest: LEDGER_DIGEST }, ctx).diagnostics.map(d => [d.code, d.message]);

  it('cancels a task once', () => {
    const t = fixture();
    const row = '| krepi/0.1/V00/T01 | 2026-11-03 | 旧证明目标 | `krepi/0.1/V00/T00` |\n';
    // Another task cancelled in the same table is not a duplicate.
    t.replace(PLAN, row, `${row}| krepi/0.1/F00/T03 | 2026-11-30 | 旧 CI | \`krepi/0.1/F00/T02\` |\n`);
    expect(judged(t)).toEqual([]);
    t.replace(PLAN, row, `${row}${row}`);
    expect(judged(t)).toEqual([['stage-cancellation-duplicate', 'plans/krepi-0.1.md:36: duplicate krepi stage cancellation krepi/0.1/V00/T01']]);
  });

  it('gives an ID one status row', () => {
    const t = fixture();
    // A row of another task is not a duplicate.
    t.replace(STATE, '| 队列第 1 位 |\n', '| 队列第 1 位 |\n| krepi/0.1/F00/T01 | PLANNED | NOT RUN | 未开工 |\n');
    expect(judged(t)).toEqual([]);
    t.replace(STATE, '| krepi/0.1/F00/T01 | PLANNED |', '| krepi/0.1/F00/T00 | PLANNED |');
    expect(judged(t)).toEqual([['stage-status-duplicate', 'progress/projects/krepi-0.1.md:8: duplicate krepi stage state krepi/0.1/F00/T00']]);
  });

  it('defines the milestone of a task', () => {
    const t = fixture();
    addMilestone(t, 'krepi/0.1/F01', [['—', '—']]);
    expect(judged(t)).toEqual([]);
    // The same task without the row of its milestone (and that milestone's status row).
    t.replace(PLAN, '| krepi/0.1/F01 | 补充 | 本节任务全部 COMPLETE |\n', '');
    t.replace(STATE, '| krepi/0.1/F01 | PLANNED | NOT RUN | 补充 |\n', '');
    expect(judged(t)).toEqual([['stage-parent-missing', 'krepi/0.1/F01/T00: missing krepi stage parent milestone']]);
  });

  it('lets a task wait only on a task of an earlier stage that is COMPLETE', () => {
    // The task of another stage is in no queue of this stage, so it is not waited on unless COMPLETE.
    const t = fixture();
    t.write('plans/krepi-0.2.md', ['# krepi 0.2', '', '| ID | 成果 | 关闭条件 |', '| --- | --- | --- |', '| krepi/0.2/F00 | 后续 | — |', '',
      '### krepi/0.2/F00 后续', '',
      '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |', '| --- | --- | --- | --- | --- | --- |', '| krepi/0.2/F00/T00 | 后续 | `krepi/0.1/F00/T00` | D1：甲 | — | S |', '',
      '## 推进队列', '', '| 位次 | Task ID | 目标 |', '| --- | --- | --- |', '| 1 | `krepi/0.2/F00/T00` | 后续 |', ''].join('\n'));
    t.write('progress/projects/krepi-0.2.md', '# 0.2 状态\n\n| ID | 工作状态 | 验证结果 | 说明 |\n| --- | --- | --- | --- |\n| krepi/0.2/F00 | PLANNED | NOT RUN | — |\n');
    expect(judged(t)).toEqual([['stage-queue-dependency', 'krepi/0.2/F00/T00: depends on krepi/0.1/F00/T00, which is neither COMPLETE nor queued']]);
    t.replace(STATE, '| krepi/0.1/F00/T00 | IN PROGRESS | NOT RUN |', '| krepi/0.1/F00/T00 | COMPLETE | PASS |');
    expect(judged(t)).toEqual([]);
  });

  it('reads a version checkpoint row of five cells', () => {
    const t = fixture();
    addCheckpoints(t, CHECKPOINTS);
    expect(judged(t)).toEqual([]);
    // A cell short (its tasks are then in no checkpoint) and a cell extra.
    t.replace(PLAN, '| #1–#2 | — |\n', '| #1–#2 |\n');
    t.replace(PLAN, '| #3–#4 | — |\n', '| #3–#4 | — | 多 |\n');
    expect(judged(t)).toEqual([
      ['stage-checkpoint-row', 'plans/krepi-0.1.md:26: invalid version checkpoint row'],
      ['stage-checkpoint-row', 'plans/krepi-0.1.md:27: invalid version checkpoint row'],
      ['stage-checkpoint-missing', 'krepi/0.1/F00/T00: missing from the stage 0.1 version checkpoints'],
      ['stage-checkpoint-missing', 'krepi/0.1/F00/T01: missing from the stage 0.1 version checkpoints'],
      ['stage-checkpoint-missing', 'krepi/0.1/F00/T02: missing from the stage 0.1 version checkpoints'],
      ['stage-checkpoint-missing', 'krepi/0.1/V00/T00: missing from the stage 0.1 version checkpoints'],
    ]);
  });
});

describe('the task tables (0.3\'s DD-221)', () => {
  // The task rows of a stage plan are read one way, for the task entities (parseStagePlan) and the definitions the
  // checks judge alike: the task tables (T02) of the milestone sections (taskTables of sources/plans-stage.ts), where
  // the spec places T02. A task table outside them defines no task for either reader.
  const judged = (t: Tree) => checkStages({ files: t.files, projects: [t.project], ledgerDigest: LEDGER_DIGEST }, ctx).diagnostics.map(d => [d.code, d.message]);

  it('defines no task by a task table outside the milestone sections, as the entities read none', () => {
    const t = fixture();
    expect(parseStagePlan(t.files.get(PLAN)!, PLAN, ctx)!.tasks.map(x => x.id)).toEqual(['krepi/0.1/F00/T00', 'krepi/0.1/F00/T01', 'krepi/0.1/F00/T02', 'krepi/0.1/V00/T00']);
    expect(judged(t)).toEqual([]);
    // The table of V00 moves into a section that is no milestone's.
    t.replace(PLAN, '### krepi/0.1/V00 证明', '### 证明的任务');
    expect(parseStagePlan(t.files.get(PLAN)!, PLAN, ctx)!.tasks.map(x => x.id)).toEqual(['krepi/0.1/F00/T00', 'krepi/0.1/F00/T01', 'krepi/0.1/F00/T02']);
    expect(judged(t)).toEqual([
      ['stage-queue-foreign', 'plans/krepi-0.1.md:28: queue entry krepi/0.1/V00/T00 is not a stage 0.1 task'],
      ['stage-reference-undefined', 'plans/krepi-0.1.md: undefined krepi stage reference krepi/0.1/V00/T00'],
      ['stage-reference-undefined', 'plans/krepi-id-migration.md: undefined krepi stage reference krepi/0.1/V00/T00'],
    ]);
  });
});

describe('RepositoryStages', () => {
  // This checkout's stage plans and status pages (plans/*.md, progress/projects/*.md and the overview, as the checker's
  // test read them) satisfy the checks, each project with tasks: every founded project of this checkout's project key
  // table, read with this checkout's spec (koine/0.3/A02/T02 no 147). A project in 台账 in this checkout's effectivity
  // table is read as the extractor reads it while the export has not written its stage (koine/0.3/A04/T03 D4, 0.3's
  // DD-371): the stage of its row from the one reader of the table (spec-gate.ts ledgerOf), no rendered page (the test
  // reads no export), so its pointer pages are not judged as status pages; and the stage it switched at (`since`), which
  // the extractor takes from the export's cutover event (lib/ledger-view.ts) and the tree holds only as its pointer
  // pages (sinceIn), so that a stage closed after the switch is not judged on its pointer page either (0.3's DD-398).
  // Its tasks thus all read PLANNED, so the judgments that turn on their work states are left to the extractor, which
  // reads them in the export (STATE_CHECKS; 0.3's DD-458).
  const KOINE = fileURLToPath(new URL('../../../', import.meta.url));
  const files = new Map<string, string>();
  for (const dir of ['plans', 'progress/projects']) {
    for (const name of readdirSync(join(KOINE, dir)).sort()) {
      const path = `${dir}/${name}`;
      if (isMarkdownDocument(path)) files.set(path, readFileSync(join(KOINE, path), 'utf8'));
    }
  }
  files.set('progress/README.md', readFileSync(join(KOINE, 'progress/README.md'), 'utf8'));
  const spec = parseTableSpec(readFileSync(join(KOINE, 'docs/governance/metadata.md'), 'utf8'), ctx).spec!;
  const tracking = readFileSync(join(KOINE, 'docs/governance/tracking.md'), 'utf8');
  /** Whether a status page is a pointer page: its sections each the one sentence (docs/governance/metadata.md#指向页). */
  const isPointer = (text: string | undefined) => text !== undefined && /^本节的内容在 atlas 台账/m.test(text);
  /** The stages of `project` up to `stage` that have an index status page in `fs`, latest first, `stage` first of all. */
  const stagesUpTo = (fs: ReadonlyMap<string, string>, project: string, stage: string) => [...new Set([stage, ...[...fs.keys()]
    .flatMap(path => new RegExp(`^progress/projects/${project}-(\\d+\\.\\d+)\\.md$`).exec(path)?.[1] ?? [])
    .filter(s => compareStages(s, stage) < 0).sort(compareStages).reverse()])];
  /**
   * The stage `project` switched at, as StagesInput.ledger's `since`. The extractor reads it from the export's cutover
   * event (lib/ledger-view.ts LedgerStage.since); the tables do not hold it (tracking.md's effectivity table names the
   * current stage only, the version table none; OD-D198 第 8 题), the pointer pages do: the earliest stage of the run of
   * pointer pages that ends at `stage`, the stage of its row; `stage` itself when its page is none (0.3's DD-398).
   */
  const sinceIn = (fs: ReadonlyMap<string, string>, project: string, stage: string): string => {
    let since = stage;
    for (const s of stagesUpTo(fs, project, stage)) {
      if (!isPointer(fs.get(`progress/projects/${project}-${s}.md`))) break;
      since = s;
    }
    return since;
  };
  /** The projects in 台账 of a tracking.md as checkStages takes them, without a rendered page, `since` from `fs`. */
  const ledgerIn = (text: string, fs: ReadonlyMap<string, string>): Map<string, SwitchedStage> | undefined => {
    const inLedger = ledgerOf(text, spec);
    return inLedger.size === 0 ? undefined : new Map([...inLedger].map(([p, stage]) => [p, { stage, since: sinceIn(fs, p, stage), src: (path: string, line?: number) => ctx.src(path, line) }]));
  };
  /**
   * What the old reading (no ledger) gives the pointer pages of `project` from `since` to `stage`: each milestone of each
   * such stage missing from its status page.
   */
  const missingOnPointers = (fs: ReadonlyMap<string, string>, project: string, since: string, stage: string): string[] =>
    stagesUpTo(fs, project, stage).filter(s => compareStages(s, since) >= 0).flatMap(s => {
      const plan = `plans/${project}-${s}.md`;
      return Array<string>(parseStagePlan(fs.get(plan)!, plan, ctx)!.milestones.length).fill('stage-status-missing');
    });
  /** What the checks give `project`: a project in `ledger` without its export, so each of its tasks as PLANNED. */
  const read = (fs: ReadonlyMap<string, string>, project: string, ledger?: Map<string, SwitchedStage>) =>
    withTableSpec(spec, () => checkStages({ files: fs, projects: [project as ProjectId], ...(ledger ? { ledger } : {}) }, ctx));
  /**
   * The judgments that a task read PLANNED for want of a status row can make wrong: the queue and the depth, which leave
   * out the COMPLETE tasks (extractor/sources/stages.ts). Of a project in 台账 they are the extractor's alone, on the
   * export's work states: CI's job `extractor` runs it on every pull request, merge group and push (ledger-read.test.ts,
   * no 81–83, has the reading with a rendered page).
   */
  const STATE_CHECKS = new Set(['stage-queue-order', 'stage-queue-dependency', 'stage-depth']);
  const stateless = (diagnostics: readonly Diagnostic[]) => diagnostics.filter(d => !STATE_CHECKS.has(d.code));
  /** What `read` gives, for a project in `ledger` without the judgments of STATE_CHECKS (0.3's DD-458). */
  const check = (fs: ReadonlyMap<string, string>, project: string, ledger?: Map<string, SwitchedStage>) => {
    const r = read(fs, project, ledger);
    return ledger?.has(project) ? { ...r, diagnostics: stateless(r.diagnostics) } : r;
  };

  it('has founded projects', () => {
    expect(foundedProjects(spec).length).toBeGreaterThan(0);
  });

  for (const project of foundedProjects(spec)) {
    it(`current ${project} stage files are valid`, () => {
      const r = check(files, project, ledgerIn(tracking, files));
      expect(r.diagnostics.map(d => d.message)).toEqual([]);
      expect(r.counts.get(project)!.tasks).toBeGreaterThan(0);
    });
  }

  it('the cutover\'s variant: koine in 台账 and its current status page the pointer page, judged as a status page by the old reading only (koine/0.3/A04/T03 D4)', () => {
    // koine's cutover pull request (koine/0.3/C01/T00 batch 2's rehearsal): its row of the effectivity table reads 台账,
    // the overview's 工作状态 见台账, and its current status page is the pointer page (tests/fixtures/cutover/)
    const page = [...currentStatusPages(files)].find(p => p.startsWith('progress/projects/koine-'))!;
    const pointer = readFileSync(new URL('../fixtures/cutover/pointer-koine-0.3.md', import.meta.url), 'utf8');
    const switched = new Map([...files, [page, pointer], ['progress/README.md', files.get('progress/README.md')!.replace(/^(\| casξ · koine \| [^|]+ \| )[^|]+( \|)/m, '$1见台账$2')]]);
    const cut = tracking.replace(/^\| koine \| ([0-9]+\.[0-9]+) \| [^|]+ \|$/m, '| koine | $1 | 台账 |');
    const stage = page.slice('progress/projects/koine-'.length, -'.md'.length);
    expect(ledgerOf(cut, spec).get('koine')).toBe(stage);
    expect(switched.get('progress/README.md')).toMatch(/^\| casξ · koine \| [^|]+ \| 见台账 \|/m);
    // the old reading: each milestone missing from its status page, of the stage and of each stage closed after the
    // switch (their pages pointer pages too, from `since` on; 0.3's DD-398), and the current page's slots unparsed; what
    // the tasks without a row there give the queue and the depth turns on the plan of the day (STATE_CHECKS)
    const codes = stateless(check(switched, 'koine').diagnostics).map(d => d.code).sort();
    expect(codes).toEqual([...missingOnPointers(switched, 'koine', sinceIn(switched, 'koine', stage), stage), 'slot-count-unparsed'].sort());
    // the effectivity table's reading, as the extractor's: nothing
    expect(check(switched, 'koine', ledgerIn(cut, switched)).diagnostics.map(d => d.message)).toEqual([]);
  });

  it('a new stage of koine in 台账, the stage before it a pointer page: nothing, that stage read as closed after the switch (0.3\'s DD-398; the cutover rehearsal\'s r10)', () => {
    // koine's instantiation of its next stage once in 台账 (metadata.md#切换、回退与演练, 演练: the new status page is a
    // pointer page): the effectivity table's row and the overview's link name the new stage, and the current stage's
    // status page is the pointer page (as after the cutover; tests/fixtures/cutover/)
    const page = [...currentStatusPages(files)].find(p => p.startsWith('progress/projects/koine-'))!;
    const stage = page.slice('progress/projects/koine-'.length, -'.md'.length);
    const [major, minor] = stage.split('.').map(Number);
    const next = `${major}.${minor + 1}`;
    const pointer = readFileSync(new URL('../fixtures/cutover/pointer-koine-0.3.md', import.meta.url), 'utf8');
    const head = '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |\n| --- | --- | --- | --- | --- | --- |';
    const plan = `# koine ${next} 阶段里程碑\n\n本页定义 koine ${next} 的里程碑与任务（测试用的实例化）。\n\n## 里程碑\n\n| ID | 成果 | 关闭条件 |\n| --- | --- | --- |\n`
      + `| koine/${next}/G00 | 决策 | 本节任务全部 COMPLETE |\n\n## 治理规则任务\n\n### koine/${next}/G00 决策\n\n${head}\n`
      + `| koine/${next}/G00/T00 | 决策任务 | — | D1：判据。 | 其他任务的改动 | S，1 批；用尽按 TS-07 停止 |\n\n`
      + `## 推进队列\n\n| 位次 | Task ID | 预留 | 目标 |\n| --- | --- | --- | --- |\n| 1 | \`koine/${next}/G00/T00\` | — | 决策 |\n\n## 取消的任务\n\n无。\n`;
    const sections = ['## 里程碑', '## 任务', '## 活动位数', '## 下一步', '## 待负责人决定', '### 已决定', '## 发现登记', '### 已处置'];
    const nextPointer = `# koine ${next} 阶段：当前状态\n\n本页是指向页，工作态在 atlas 台账。\n\n${sections.map(h => `${h}\n\n本节的内容在 atlas 台账。\n`).join('\n')}`;
    const readme = files.get('progress/README.md')!.replace(/^(\| casξ · koine \| [^|]+ \| )[^|]+( \|.*)$/m, (_, a: string, b: string) =>
      `${a}见台账${b.replace(`[koine ${stage} 状态](projects/koine-${stage}.md)；[${stage} 阶段计划](../plans/koine-${stage}.md)`, `[koine ${next} 状态](projects/koine-${next}.md)；[${next} 阶段计划](../plans/koine-${next}.md)`)}`);
    const tree = new Map([...files, [page, isPointer(files.get(page)) ? files.get(page)! : pointer], [`plans/koine-${next}.md`, plan],
      [`progress/projects/koine-${next}.md`, nextPointer], ['progress/README.md', readme]]);
    expect([...currentStatusPages(tree)]).toContain(`progress/projects/koine-${next}.md`);
    const cut = tracking.replace(/^\| koine \| [0-9]+\.[0-9]+ \| [^|]+ \|$/m, `| koine | ${next} | 台账 |`);
    const ledger = ledgerIn(cut, tree)!;
    expect(ledger.get('koine')!.stage).toBe(next);
    expect(check(tree, 'koine', ledger).diagnostics.map(d => d.message)).toEqual([]);
    // `since`: the earliest stage of the pointer pages' run, at most the stage before the new one
    const since = sinceIn(tree, 'koine', next);
    expect(ledger.get('koine')!.since).toBe(since);
    expect(compareStages(since, stage)).toBeLessThanOrEqual(0);
    // without `since` (the test's reading before DD-398) the stages before the new one are read as stages in git: their
    // pointer pages judged as status pages, each milestone missing
    const without = new Map([...ledger].map(([p, sw]): [string, SwitchedStage] => [p, { stage: sw.stage, src: sw.src }]));
    const missing = missingOnPointers(tree, 'koine', since, stage);
    expect(missing.length).toBeGreaterThan(0);
    expect(check(tree, 'koine', without).diagnostics.map(d => d.code)).toEqual(missing);
  });

  it('a queue and a depth that hold only as a task is COMPLETE: judged on the status page in git, left to the extractor for a project in 台账 (0.3\'s DD-458, krepi\'s cutover)', () => {
    // kalyx's fixture, its first task queued last and the depth limit 1: right with that task COMPLETE, else two tasks
    // queued before it and a chain of two
    const plan = KALYX_FIXTURE_PLAN.replace('| 1 | `kalyx/0.1/F00/T00` | 仓库规则 |', '| 1 | `kalyx/0.1/F00/T01` | 答案向量 |')
      .replace('| 3 | `kalyx/0.1/F00/T01` | 答案向量 |', '| 3 | `kalyx/0.1/F00/T00` | 仓库规则 |');
    const tree = (state: string) => new Map([[KALYX_PLAN, plan], [KALYX_STATE, state],
      [KALYX_OVERVIEW, KALYX_FIXTURE_OVERVIEW.replace(depthTable(KALYX_DEPTH_LIMIT), depthTable(1))]]);
    const inGit = (t00: string) => tree(KALYX_FIXTURE_STATE.replace('| kalyx/0.1/F00/T00 | IN PROGRESS | NOT RUN |', `| kalyx/0.1/F00/T00 | ${t00} |`));
    const codes = (r: { diagnostics: readonly Diagnostic[] }) => r.diagnostics.map(d => d.code);
    const broken = ['stage-queue-order', 'stage-queue-order', 'stage-depth'];
    const table = (stage: string, project = 'kalyx') => `## 台账生效表\n\n| 项目 | 阶段 | 状态 |\n| --- | --- | --- |\n| ${project} | ${stage} | 台账 |\n`;
    // not in 台账: the status page in git has the states, and both judgments stand, with no project in 台账 and with
    // another one there (the effectivity table given, without this project)
    const others = ledgerIn(table('0.3', 'koine'), inGit('COMPLETE | PASS'))!;
    expect([...others.keys()]).toEqual(['koine']);
    for (const ledger of [undefined, others]) {
      expect(codes(check(inGit('COMPLETE | PASS'), 'kalyx', ledger))).toEqual([]);
      expect(codes(check(inGit('IN PROGRESS | NOT RUN'), 'kalyx', ledger))).toEqual(broken);
    }
    // in 台账, the page a pointer page: every task reads PLANNED, whatever the ledger has; the other judgments stand
    const pointer = '# kalyx：当前状态\n\n## 任务\n\n本节的内容在 atlas 台账。\n';
    const switched = tree(pointer);
    const ledger = ledgerIn(table('0.1'), switched)!;
    expect(ledger.get('kalyx')).toMatchObject({ stage: '0.1', since: '0.1' });
    expect(codes(read(switched, 'kalyx', ledger))).toEqual(broken);
    expect(codes(check(switched, 'kalyx', ledger))).toEqual([]);
    const gap = new Map([...switched, [KALYX_PLAN, plan.replace('| 3 | `kalyx/0.1/F00/T00` |', '| 4 | `kalyx/0.1/F00/T00` |')]]);
    expect(codes(check(gap, 'kalyx', ledger))).toEqual(['stage-queue-position']);
    // its next stage, a task of which waits on one of the stage closed after the switch: the same of the queue across stages
    const next = new Map([...switched, ['progress/projects/kalyx-0.2.md', pointer],
      ['plans/kalyx-0.2.md', '# kalyx 0.2\n\n| ID | 成果 | 关闭条件 |\n| --- | --- | --- |\n| kalyx/0.2/F00 | 后续 | 本节任务全部 COMPLETE |\n\n### kalyx/0.2/F00 后续\n\n'
        + '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |\n| --- | --- | --- | --- | --- | --- |\n| kalyx/0.2/F00/T00 | 后续 | `kalyx/0.1/F00/T00` | D1：判据 | — | S |\n\n'
        + '## 推进队列\n\n| 位次 | Task ID | 目标 |\n| --- | --- | --- |\n| 1 | `kalyx/0.2/F00/T00` | 后续 |\n']]);
    const after = ledgerIn(table('0.2'), next)!;
    expect(after.get('kalyx')).toMatchObject({ stage: '0.2', since: '0.1' });
    expect(codes(read(next, 'kalyx', after))).toEqual(['stage-queue-order', 'stage-queue-order', 'stage-queue-dependency', 'stage-depth']);
    expect(codes(check(next, 'kalyx', after))).toEqual([]);
  });
});
