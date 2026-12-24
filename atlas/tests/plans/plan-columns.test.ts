// The new columns of S02 (ADR-0079) that koine/0.3/A02/T00 batch 2 reads into the data model: the 推进队列's 预留
// column and the P<n>： list before it (T04), the four columns of the prerequisite table (T06), the head of a budget
// cell's first clause (T02), the progress overview's project table (T16) and a status page's 活动位数 (T54); inventory
// no 18–33 and 104 of progress/data/koine-0.3/a02-t00-inventory.tsv, one case each, named by it. A page writes them
// once its migration (koine/0.3/C00) has. The reserved rows and a budget's scale and limits are the columns' alone
// (koine/0.3/A02/T01 items 12, 20): what the SR line and a budget's later clauses say is text for people.
// The status page's row of 活动位数 on its version is the join's (tests/join/lines.test.ts).

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Edge } from '../../shared/model.ts';
import { parseCtx, sourceRef } from '../../extractor/lib/context.ts';
import { parseProjects, parseStagePlan } from '../../extractor/sources/plans.ts';
import { budgetHead } from '../../extractor/sources/plans-util.ts';
import { parseStatusPage } from '../../extractor/sources/status.ts';

const SHA = 'e'.repeat(40);
const ctx = parseCtx(SHA);
const PATH = 'plans/koine-0.3.md';
const K = (s: string) => `koine/0.3/${s}`;
const TABLE = ['| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |', '| --- | --- | --- | --- | --- | --- |'];

/** The queue after the migration: the P<n>： list before the table, and the 预留 column. */
const QUEUE_NEW = [
  '本表是唯一的排序来源。', '',
  '- P0：0.3 实例化 PR；不是任务，不占活动位', '- P1：台账的计划变更 PR', '',
  '| 位次 | Task ID | 预留 | 目标 |', '| --- | --- | --- | --- |',
  `| 1 | \`${K('A00/T00')}\` | — | 甲 |`, `| 2 | \`${K('A00/T01')}\` | — | 乙 |`, `| 3 | \`${K('A04/T00')}\` | 是 | 预留 |`, '',
  '- P2：表后的一项不是表前的列表',
];
/** koine 0.3's queue before the migration: the 线 column and a P row in the table. */
const QUEUE_OLD = [
  '| 位次 | Task ID | 线 | 目标 |', '| --- | --- | --- | --- |', '| P0 | — | — | 0.3 实例化 PR；不是任务 |',
  `| 1 | \`${K('A00/T00')}\` | A1 | 甲 |`, `| 2 | \`${K('A00/T01')}\` | A1 | 乙 |`, `| 3 | \`${K('A04/T00')}\` | A1 | 预留 |`,
];
/** A queue of neither: no 预留 column and no plan change. */
const QUEUE_PLAIN = [
  '| 位次 | Task ID | 目标 |', '| --- | --- | --- |',
  `| 1 | \`${K('A00/T00')}\` | 甲 |`, `| 2 | \`${K('A00/T01')}\` | 乙 |`, `| 3 | \`${K('A04/T00')}\` | 预留 |`,
];

/** A koine 0.3 plan of three tasks in two milestones: the budget cells `budgets`, `extra` before the queue, the queue's body. */
function plan(opts: { budgets?: Record<string, string>; queue?: string[]; extra?: string[] } = {}): string {
  const row = (id: string) => `| ${K(id)} | 交付 | — | D1：甲<br>D2：乙 | — | ${opts.budgets?.[id] ?? 'M，≤3 个 `atlas/` 的 PR'} |`;
  return [
    '# koine 0.3', '',
    '| ID | 成果 | 关闭条件 |', '| --- | --- | --- |', `| ${K('A00')} | 解析 | 本节任务全部 COMPLETE |`, `| ${K('A04')} | 预留 | 本节任务全部 COMPLETE |`, '',
    '## 任务', '',
    `### ${K('A00')} 解析`, '', ...TABLE, row('A00/T00'), row('A00/T01'), '',
    `### ${K('A04')} 预留`, '', ...TABLE, row('A04/T00'), '',
    ...(opts.extra ?? []),
    '## 推进队列', '', ...(opts.queue ?? QUEUE_NEW), '',
  ].join('\n');
}
const parse = (text: string) => parseStagePlan(text, PATH, ctx)!;
const lineOf = (text: string, line: string) => text.split('\n').indexOf(line) + 1;
const warnings = (s: ReturnType<typeof parse>) => s.diagnostics.filter(d => d.level !== 'info').map(d => d.message);

describe('the 推进队列 (T04)', () => {
  it('no 18: reads the 预留 column, 是 and —, where the queue has it, and nothing without it; the reserved rows are the column\'s, whatever the SR line names', () => {
    const s = parse(plan());
    expect(warnings(s)).toEqual([]);
    expect(s.tasks.map(t => [t.id, t.queue, t.queueReserved, t.reserved ?? null])).toEqual([
      [K('A00/T00'), 1, false, null], [K('A00/T01'), 2, false, null], [K('A04/T00'), 3, true, { runnable: false }],
    ]);
    for (const queue of [QUEUE_OLD, QUEUE_PLAIN]) expect(parse(plan({ queue })).tasks.map(t => [t.queue, t.queueReserved])).toEqual([[1, undefined], [2, undefined], [3, undefined]]);
    const SR = ['**SR：预留任务的规则**（适用 `koine/0.3/A00/T01`）', ''];
    expect(parse(plan({ extra: SR })).tasks.map(t => t.reserved ?? null)).toEqual([null, null, { runnable: false }]);
    expect(parse(plan({ queue: QUEUE_PLAIN, extra: SR })).tasks.map(t => t.reserved ?? null)).toEqual([null, null, null]);
  });

  it('no 19: reads the P<n>： items of the list before the queue table, and the P rows of a table before the migration', () => {
    const text = plan();
    expect(parse(text).queueChanges).toEqual([
      { key: 'P0', text: '0.3 实例化 PR；不是任务，不占活动位', src: ctx.src(PATH, lineOf(text, '- P0：0.3 实例化 PR；不是任务，不占活动位')) },
      { key: 'P1', text: '台账的计划变更 PR', src: ctx.src(PATH, lineOf(text, '- P1：台账的计划变更 PR')) },
    ]);
    const old = plan({ queue: QUEUE_OLD });
    const s = parse(old);
    expect(s.queueChanges).toEqual([{ key: 'P0', text: '0.3 实例化 PR；不是任务', src: ctx.src(PATH, lineOf(old, QUEUE_OLD[2])) }]);
    expect(s.tasks.map(t => [t.queue, t.queueLine])).toEqual([[1, 'A1'], [2, 'A1'], [3, 'A1']]);
    expect(parse(plan({ queue: QUEUE_PLAIN })).queueChanges).toEqual([]);
  });
});

/** The prerequisite table of the migration's header (T06): the edges of each row, and the readers' warnings. */
const PREREQS = [
  '## 依赖', '',
  '| 等待的判据 | 前提 | 关系 | 未满足时 |', '| --- | --- | --- | --- |',
  '| `koine/0.3/A00/T00#D1`、`koine/0.3/A00/T01#D2` | `krepi/0.1/F01/T04`、`krepi/0.1/F01/T04#D4`、`kalyx@v0.1.0`、krepi「存储栈」「文件系统」 | 前提 | 记 BLOCKED，等前提满足 |',
  '| `koine/0.3/A00/T01#D1` | `kalyx@v0.2.0` | 锁定 | 照旧锁定上一个标签 |',
  '| `koine/0.3/A04/T00#D1` | `koine/0.3/A00/T00#D2`、`koine/0.3/A00` | 前提 | — |',
  '| `koine/0.3/A04/T00#D2` | 同上 | 前提 | 同上 |',
  '',
];
const tableEdges = (s: ReturnType<typeof parse>) => s.edges.filter(e => e.kind === 'criterion-prereq' || e.kind === 'locks')
  .map(e => [e.from, e.to, e.kind, e.label, e.unmet ?? null] as const);

describe('the prerequisite table (T06)', () => {
  const text = plan({ extra: PREREQS });
  const s = parse(text);
  const row = (n: number) => lineOf(text, PREREQS[4 + n]);

  it('no 20: 等待的判据 is a list of criterion references, each waiting on each prerequisite of its row; "同上" is not read', () => {
    const from = (e: readonly unknown[]) => e[0];
    expect([...new Set(tableEdges(s).map(from))]).toEqual([K('A00/T00#D1'), K('A00/T01#D2'), K('A00/T01#D1'), K('A04/T00#D1')]);
    expect(s.edges.filter(e => e.kind === 'criterion-prereq' || e.kind === 'locks').every(e => e.structured && e.src?.path === PATH)).toBe(true);
    expect(s.diagnostics.filter(d => d.level !== 'info').map(d => [d.level, d.code, d.src?.line, d.message])).toEqual([
      ['warning', 'plan-prereq-row', row(3), `${PATH}: 前提 "同上" is not a reference`],
    ]);
  });

  it('no 21: 前提 is a list of work IDs, criterion references, tags and entry references, another project\'s marked 跨项目', () => {
    expect(tableEdges(s).filter(e => e[0] === K('A00/T00#D1'))).toEqual([
      [K('A00/T00#D1'), 'krepi/0.1/F01/T04', 'criterion-prereq', 'krepi/0.1/F01/T04（跨项目）', '记 BLOCKED，等前提满足'],
      [K('A00/T00#D1'), 'krepi/0.1/F01/T04#D4', 'criterion-prereq', 'krepi/0.1/F01/T04#D4（跨项目）', '记 BLOCKED，等前提满足'],
      [K('A00/T00#D1'), 'kalyx@v0.1.0', 'criterion-prereq', 'kalyx@v0.1.0（跨项目）', '记 BLOCKED，等前提满足'],
      [K('A00/T00#D1'), 'scope:krepi:存储栈', 'criterion-prereq', 'krepi「存储栈」「文件系统」（跨项目）', '记 BLOCKED，等前提满足'],
      [K('A00/T00#D1'), 'scope:krepi:文件系统', 'criterion-prereq', 'krepi「存储栈」「文件系统」（跨项目）', '记 BLOCKED，等前提满足'],
    ]);
    // The project's own criterion and milestone (a criterion-level prerequisite within the project, as kyto writes them).
    expect(tableEdges(s).filter(e => e[0] === K('A04/T00#D1'))).toEqual([
      [K('A04/T00#D1'), K('A00/T00#D2'), 'criterion-prereq', K('A00/T00#D2'), null],
      [K('A04/T00#D1'), K('A00'), 'criterion-prereq', K('A00'), null],
    ]);
  });

  it('no 22: 关系 前提 is a criterion prerequisite, 锁定 a locked tag', () => {
    expect(tableEdges(s).filter(e => e[0] === K('A00/T01#D1'))).toEqual([[K('A00/T01#D1'), 'kalyx@v0.2.0', 'locks', 'kalyx@v0.2.0', '照旧锁定上一个标签']]);
    expect(tableEdges(s).filter(e => e[2] === 'locks')).toHaveLength(1);
    const odd = parse(plan({ extra: ['| 等待的判据 | 前提 | 关系 | 未满足时 |', '| --- | --- | --- | --- |', '| `koine/0.3/A00/T00#D1` | `kalyx@v0.1.0` | 依赖 | — |', ''] }));
    expect([tableEdges(odd), warnings(odd)]).toEqual([[], [`${PATH}: 关系 "依赖" is not 前提 or 锁定`]]);
  });

  it('no 104: 未满足时 is read as written, a note, for the header of kyto 0.1 before its migration too ("同上" the row above\'s)', () => {
    expect([...new Set(tableEdges(s).map(e => e[4]))]).toEqual(['记 BLOCKED，等前提满足', '照旧锁定上一个标签', null]);
    const kyto = parseStagePlan(readFileSync(new URL('../fixtures/plans/kyto-0.1.md', import.meta.url), 'utf8'), 'plans/kyto-0.1.md', ctx, [], true)!;
    const unmet = (e: Edge) => e.unmet;
    const table = kyto.edges.filter(e => e.kind === 'criterion-prereq');
    expect(table).toHaveLength(16);
    expect([...new Set(table.map(unmet))]).toEqual([
      '交付 D1–D4 后记 BLOCKED，离开活动位，解除条件写所等的 ADR 合入', '交付 D1 中已能写的部分后记 BLOCKED，离开活动位，解除条件写所等的提案合入',
    ]);
    // The row of E00/T01 writes 同上: the row above's (E00/T00's).
    const of = (from: string) => [...new Set(table.filter(e => e.from === from).map(unmet))];
    expect(of('kyto/0.1/E00/T01#D5')).toEqual(of('kyto/0.1/E00/T00#D5'));
  });
});

describe('the head of a budget cell\'s first clause (T02)', () => {
  const budgets = {
    'A00/T00': 'S，1 批；≤9 PR',
    'A00/T01': 'M，≤3 PR（krepi 与 ktema 合计：只提交收据的提交不计）；评审按级 1；用尽按 TS-07 停止',
    'A04/T00': 'L，≤5 个 `atlas/` 的 PR；用尽按 TS-07 停止',
  };
  const s = parse(plan({ budgets }));
  const head = (i: number) => s.tasks[i].budget.head;

  it('no 23: the scale, one of the spec\'s (S, M and L)', () => {
    expect(s.tasks.map(t => t.budget.head?.size)).toEqual(['S', 'M', 'L']);
  });

  it('no 24: the limit, ≤N or N, of the first clause only', () => {
    expect([0, 1, 2].map(i => [head(i)?.limit, head(i)?.atMost])).toEqual([[1, false], [3, true], [5, true]]);
  });

  it('no 25: the unit, a value of 预算单位 (PR, 批, atlas/ 的 PR)', () => {
    expect([0, 1, 2].map(i => head(i)?.unit)).toEqual(['批', 'PR', 'atlas/ 的 PR']);
  });

  it('no 26: the composition in the brackets right after the unit', () => {
    expect([0, 1, 2].map(i => head(i)?.composition ?? null)).toEqual([null, 'krepi 与 ktema 合计：只提交收据的提交不计', null]);
  });

  it('the text of the first clause after the composition is not kept in the head, and the scale and the limit are read all the same (DD-514)', () => {
    const read = parse(plan({ budgets: { 'A00/T00': 'M，≤3 PR（krepi），ADR 与计划变更的 PR 不计；用尽按 TS-07 停止', 'A00/T01': 'S，1 批，不计入实例化预算' } })).tasks.map(t => t.budget);
    expect(read.slice(0, 2)).toEqual([
      {
        raw: 'M，≤3 PR（krepi），ADR 与计划变更的 PR 不计；用尽按 TS-07 停止', size: 'M', prLimit: 3, prLimitText: '≤3 PR（krepi）',
        head: { size: 'M', limit: 3, atMost: true, unit: 'PR', composition: 'krepi' },
      },
      { raw: 'S，1 批，不计入实例化预算', size: 'S', batchLimit: 1, head: { size: 'S', limit: 1, atMost: false, unit: '批' } },
    ]);
  });

  it('a cell whose first clause is not written so has no head, no scale and no limit, and is reported', () => {
    expect(s.tasks.map(t => t.budget.size)).toEqual(['S', 'M', 'L']);
    expect(warnings(s).filter(m => m.includes('预算 does not start'))).toHaveLength(0);
    const units = ['PR', '批', 'atlas/ 的 PR'];
    for (const cell of ['M；≤4 PR', 'M，≤3 PR（未闭合', 'M，≤3 PR 另', 'XL，≤3 PR', 'M，3 次', 'M，不计入实例化预算']) {
      const h = budgetHead(cell, ['S', 'M', 'L'], units);
      expect([cell, h === undefined || h.rest === undefined || (h.rest !== '' && !h.rest.startsWith('，'))]).toEqual([cell, true]);
    }
    expect(budgetHead('M，≤3 PR，另一子句', ['S', 'M', 'L'], units)).toEqual({ size: 'M', limit: 3, atMost: true, unit: 'PR', rest: '，另一子句' });
  });
});

describe('a budget is its first clause (koine/0.3/A02/T01 item 12, 0.3\'s DD-293)', () => {
  const budgets = { 'A00/T00': 'M；≤3 PR', 'A00/T01': 'L，≤5 个 `atlas/` 的 PR（不计记录 PR）；用尽按 TS-07 停止，≤2 PR', 'A04/T00': 'S，1 批；不计 PR 预算，≤9 PR' };
  const read = (s: ReturnType<typeof parse>) => s.tasks.map(t => [t.budget.size, t.budget.prLimit, t.budget.prLimitText, t.budget.batchLimit]);
  const unparsed = (s: ReturnType<typeof parse>) => s.diagnostics.filter(d => d.code === 'plan-budget-unparsed').map(d => d.message);

  it('the scale, the limit and its text come from the first clause, no limit from a later one', () => {
    const s = parse(plan({ budgets }));
    expect(read(s)).toEqual([[undefined, undefined, undefined, undefined], ['L', 5, '≤5 个 `atlas/` 的 PR（不计记录 PR）', undefined], ['S', undefined, undefined, 1]]);
    expect(unparsed(s)).toEqual([`${PATH}: ${K('A00/T00')}: 预算 does not start with “<规模>，<上限> <单位>”`]);
    expect(unparsed(parse(plan({ budgets: { 'A04/T00': 'M，3 次' } })))).toEqual([`${PATH}: ${K('A04/T00')}: 预算 does not start with “<规模>，<上限> <单位>”`]);
  });

  it('a first clause within a code span or a link is read as its plain text, without the text of its limit', () => {
    for (const cell of ['`M，≤3 PR`', '[M，≤3 PR](koine.md)', '`M，≤3 PR`；含开工', '`M，≤3 PR`，另一子句']) {
      const text = plan({ budgets: { 'A00/T00': cell } });
      expect(() => parse(text), cell).not.toThrow();
      const s = parse(text);
      expect([cell, ...read(s)[0]]).toEqual([cell, 'M', 3, undefined, undefined]);
      expect(unparsed(s)).toEqual([]);
    }
    expect(read(parse(plan({ budgets: { 'A00/T00': '`M`，`≤3 PR`' } })))[0]).toEqual(['M', 3, '`≤3 PR`', undefined]);
  });

  it('the plan of a closed stage writes “<规模>；”, read by lib/legacy.ts', () => {
    const s = parseStagePlan(plan({ budgets }), PATH, ctx, [], true)!;
    expect(read(s)[0]).toEqual(['M', 3, '≤3 PR', undefined]);
    expect(unparsed(s)).toEqual([]);
  });
});

// The overview's project table after the migration (as tests/status/dd239.test.ts builds it from the fixture overview).
const fixture = (name: string) => readFileSync(new URL(`../fixtures/plans/${name}`, import.meta.url), 'utf8');
const BEFORE = fixture('progress-README.md');
const OLD = '| Project | 工作状态 | 当前权威记录 |\n| --- | --- | --- |\n';
const NEW = '| Project | 状态 | 工作状态 | 日期 | 继任 | 仓库 | 当前权威记录 |\n| --- | --- | --- | --- | --- | --- | --- |\n';
const ROWS = [
  '| casξ · krepi | 进行 | IN PROGRESS | 2026-11-03 | — | krepi | [krepi 0.1 状态](projects/krepi-0.1.md) |',
  '| casξ · kalyx | 进行 | IN PROGRESS | 2026-11-06 | — | kalyx、casxi-build | [kalyx 0.2 状态](projects/kalyx-0.2.md) |',
  '| casξ · kosmo | 进行 | PLANNED | 2026-11-08 | — | kosmo | [kosmo 0.1 状态](projects/kosmo-0.1.md) |',
  '| casξ · kyto | 进行 | PLANNED | 2026-11-08 | — | kyto | [kyto 0.1 状态](projects/kyto-0.1.md) |',
  '| casxi · System | 冻结 | — | 2026-11-03 | krepi | casxi-system | [System 状态归档](archive/system.md)；[ADR-0017](../docs/decisions/0017-krepi-refoundation.md) |',
  '| casxi · CAS | 冻结 | — | 2026-11-05 | kalyx | casxi-cas | [CAS 状态归档](archive/cas.md)；[ADR-0024](../docs/decisions/0024-kalyx-refoundation.md) |',
  '| casξ · kyma | 归档 | — | 2026-11-10 | kyto | kyma | [kyma 0.1 状态归档](archive/kyma-0.1.md)；[ADR-0036](../docs/decisions/0036-kyma-into-kyto-and-hil.md) |',
  '| casξ · kamp | 只建仓 | — | 2026-11-08 | — | kamp | [仓库地图](../docs/governance/repositories.md) |',
];
function migrated(rows: readonly string[]): string {
  const start = BEFORE.indexOf(OLD);
  const out = `${BEFORE.slice(0, start)}${NEW}${rows.map(r => `${r}\n`).join('')}\nbuild 是协调仓库。\n\n${BEFORE.slice(BEFORE.indexOf('## 跨项目阶段'))}`;
  expect(out).not.toBe(BEFORE);
  return out;
}
const projects = (readme: string) => parseProjects(readme, fixture('repositories-excerpt.md'), [], ctx, []).projects;

describe('the project table (T16)', () => {
  const after = projects(migrated(ROWS));
  const before = projects(BEFORE);
  const of = (ps: typeof after, id: string) => ps.find(p => p.id === id)!;
  const IDS = ['krepi', 'kalyx', 'kosmo', 'kyto', 'system', 'cas', 'kyma', 'kamp'];

  it('no 27: 状态, read since 0.3\'s DD-225 (tests/status/dd225.test.ts): the state of each row', () => {
    expect(IDS.map(id => of(after, id).state)).toEqual(['active', 'active', 'planned', 'planned', 'frozen', 'frozen', 'archived', 'repo-only']);
  });

  it('no 28: 日期 of every row, 进行 and 只建仓 too; none under the header before the migration', () => {
    expect(IDS.map(id => of(after, id).stateDay)).toEqual(['2026-11-03', '2026-11-06', '2026-11-08', '2026-11-08', '2026-11-03', '2026-11-05', '2026-11-10', '2026-11-08']);
    expect(of(after, 'kyma').frozenAt?.day).toBe('2026-11-10');
    expect(IDS.map(id => of(before, id).stateDay)).toEqual(IDS.map(() => undefined));
  });

  it('no 29: 继任, read since 0.3\'s DD-239 (tests/status/dd239.test.ts)', () => {
    expect(IDS.map(id => of(after, id).successor ?? null)).toEqual([null, null, null, null, 'krepi', 'kalyx', 'kyto', null]);
  });

  it('no 30: 仓库, the repository keys of the row; none under the header before the migration', () => {
    expect(IDS.map(id => of(after, id).repos)).toEqual([['krepi'], ['kalyx', 'casxi-build'], ['kosmo'], ['kyto'], ['casxi-system'], ['casxi-cas'], ['kyma'], ['kamp']]);
    expect(IDS.map(id => of(before, id).repos)).toEqual(IDS.map(() => undefined));
  });
});

describe('活动位数 of a status page (T54)', () => {
  const page = (row: string) => parseStatusPage(
    ['# koine 0.3', '', '## 任务', '', '| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |', `| ${K('A00/T00')} | PLANNED | NOT RUN | 说明 |`, '',
      '## 活动位数', '', '| 活动位数 | 决定 | 日期 |', '| --- | --- | --- |', row, '', '## 下一步', '', '按推进队列投影。', ''].join('\n'),
    sourceRef('casxi-build', SHA, 'progress/projects/koine-0.3.md'),
  ).page;

  it('no 31: the number, read since DD-190', () => {
    expect([page('| 6 | OD-D274 | 2026-12-05 |').slots, page('| 4 | — | 2026-12-03 |').slots]).toEqual([6, 4]);
  });

  it('no 32: the decision that set it, none for "—"', () => {
    expect([page('| 6 | OD-D274 | 2026-12-05 |').slotsSet?.decision, page('| 4 | — | 2026-12-03 |').slotsSet?.decision]).toEqual(['OD-D274', undefined]);
  });

  it('no 33: the day it took effect', () => {
    expect([page('| 6 | OD-D274 | 2026-12-05 |').slotsSet, page('| 4 | — | 2026-12-03 |').slotsSet, page('| 4 | — | 未定 |').slotsSet]).toEqual([
      { decision: 'OD-D274', day: '2026-12-05' }, { day: '2026-12-03' }, undefined,
    ]);
  });
});
