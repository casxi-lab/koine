// The join on records read from their front matter only (koine/0.3/A02/T01 D2): the budget a task used in each of the
// three units (0.1's DD-18), a criterion reopened (0.3's DD-251), the ticks of another task's record (criteria_others),
// and which PRs are a task's. The record files are invented, in the shape of docs/governance/metadata.md's key tables.

import { describe, expect, it } from 'vitest';
import type { Criterion, PullRequest, Task } from '../../shared/model.ts';
import { parseCtx } from '../../extractor/lib/context.ts';
import { parseStagePlan } from '../../extractor/sources/plans.ts';
import { entitiesOf, type JoinCase, type RecordFile } from '../lib/join-input.ts';

const T = 'koine/0.3/A02/T01', K = 'krepi/0.1/F00/T01';
const file = (task: string, n: number, kind: string, front: string, pr: number, body = ''): RecordFile => {
  const [project, , milestone, t] = task.split('/');
  return {
    path: `progress/history/${project}/2026-12-${String(7 + n).padStart(2, '0')}-${milestone.toLowerCase()}-${t.toLowerCase()}-${kind}${n}.md`, pr,
    text: `---\nkind: ${kind}\ndate: 2026-12-${String(7 + n).padStart(2, '0')}\n${/plan-change/.test(kind) ? '' : `task: ${task}\n`}${front}---\n\n# 记录 ${n}\n\n${body}`,
  };
};
const batch = (task: string, n: number, front: string, pr: number, body?: string) => file(task, n, 'batch', `batch: ${n}\n${/criteria_/.test(front) ? '' : `criteria_unchecked: ${n}\n`}${front}`, pr, body);
const use = (c: JoinCase, id: string) => (entitiesOf(c).get(id) as Task).budgetUse;
const checked = (c: JoinCase, id: string) => (entitiesOf(c).get(id) as Criterion).checked;

describe('DD-18: the budget a task used, in the unit of its cell', () => {
  it('批: the koine PRs that added its batch and close records, and the last budget_used', () => {
    const c: JoinCase = {
      tasks: [{ id: T, budget: { raw: 'M，≤3 批', size: 'M', batchLimit: 3, head: { size: 'M', limit: 3, atMost: true, unit: '批' } } as Task['budget'] }],
      records: [
        file(T, 0, 'start', 'baseline: [koine@05c5689d]\nbatches: {1: [D1], 2: [D2]}\n', 100),
        batch(T, 1, 'criteria_checked: [D1]\nbudget_used: 1\n', 101),
        file(T, 2, 'close', 'batch: 2\ncriteria_checked: [D2]\ncloses: true\nbudget_used: 2\n', 102, '- 预算：用 9 个 PR。\n'),
      ],
    };
    expect(use(c, T)).toEqual({ scope: 'build', used: 2, prs: ['casxi-build#101', 'casxi-build#102'], stated: { used: 2, limit: 3, text: 'budget_used: 2', record: expect.stringContaining('close2') } });
  });

  it('`atlas/` 的 PR: the koine PRs its batches name, not the ones that added the records', () => {
    const c: JoinCase = {
      tasks: [{ id: T, budget: { raw: 'M，≤2 个 `atlas/` 的 PR', size: 'M', prLimit: 2, prLimitText: '≤2 个 `atlas/` 的 PR', head: { size: 'M', limit: 2, atMost: true, unit: 'atlas/ 的 PR' } } as Task['budget'] }],
      records: [batch(T, 1, 'prs: [koine#90]\nbudget_used: 1\n', 101), batch(T, 2, 'prs: [koine#91]\nbudget_used: 2\n', 102)],
      prs: ['casxi-build#90', 'casxi-build#91'],
    };
    expect(use(c, T)).toMatchObject({ scope: 'build', used: 2, prs: ['casxi-build#90', 'casxi-build#91'], stated: { used: 2, limit: 2 } });
  });

  it('`atlas/` 的 PR: a PR that changes atlas/ and adds its own record, which does not write it, is one of them', () => {
    const c: JoinCase = {
      tasks: [{ id: T, budget: { raw: 'M，≤2 个 `atlas/` 的 PR', size: 'M', prLimit: 2, prLimitText: '≤2 个 `atlas/` 的 PR', head: { size: 'M', limit: 2, atMost: true, unit: 'atlas/ 的 PR' } } as Task['budget'] }],
      records: [batch(T, 1, '', 101), file(T, 2, 'close', 'batch: 2\ncriteria_checked: [D1, D2]\ncloses: true\n', 102)],
      files: { 'casxi-build#101': ['atlas/extractor/join.ts', 'progress/history/koine/x.md'], 'casxi-build#102': ['progress/history/koine/y.md'] },
    };
    expect(use(c, T)).toEqual({ scope: 'build', used: 1, prs: ['casxi-build#101'] });
  });

  it('PR: the implementation repository\'s PRs its batches name; budget_prs says which of them count', () => {
    const c: JoinCase = {
      tasks: [{ id: K, budget: { raw: 'M，≤2 PR', size: 'M', prLimit: 2, head: { size: 'M', limit: 2, atMost: true, unit: 'PR' } } as Task['budget'] }],
      records: [batch(K, 1, 'prs: [krepi#5, krepi#6]\nbudget_prs: [krepi#5]\nbudget_used: 1\n', 101), batch(K, 2, 'prs: [krepi#7]\nbudget_used: 2\n', 102)],
      prs: ['krepi#5', 'krepi#6', 'krepi#7'],
    };
    expect(use(c, K)).toMatchObject({ scope: 'components', used: 2, prs: ['krepi#5', 'krepi#7'], stated: { used: 2, limit: 2 } });
  });

  it('a task whose records write no budget_used has no stated usage, whatever their text says', () => {
    const c: JoinCase = { tasks: [{ id: K }], records: [batch(K, 1, 'prs: [krepi#5]\n', 101, '- 预算：M（≤4 PR），用 3 个。\n')], prs: ['krepi#5'] };
    expect(use(c, K)).toEqual({ scope: 'components', used: 1, prs: ['krepi#5'] });
  });
});

describe('whose PRs a budget in PR counts: what the composition of its cell names (0.3 A02/T01 item 12)', () => {
  /** The budget of a task whose 预算 cell is `cell`, as the plan's reader gives it; `closed`: the plan of a closed stage. */
  const budget = (task: string, cell: string, closed = false): Task['budget'] => {
    const [project, stage] = task.split('/'), milestone = task.slice(0, task.lastIndexOf('/'));
    return parseStagePlan([`# ${project} ${stage}`, '', '| ID | 成果 | 关闭条件 |', '| --- | --- | --- |', `| ${milestone} | 成果 | 本节任务全部 COMPLETE |`, '',
      `### ${milestone} 名称`, '', '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |', '| --- | --- | --- | --- | --- | --- |', `| ${task} | 交付 | — | D1：甲。 | — | ${cell} |`, ''].join('\n'),
      `plans/${project}-${stage}.md`, parseCtx('0'.repeat(40)), [], closed)!.tasks[0].budget;
  };
  // Batch 1 names a PR of koine and one of the project; batch 2 one of koine, and its record is added with the task's ADR.
  const of = (task: string, cell: string, closed?: boolean) => {
    const project = task.split('/')[0];
    return use({
      tasks: [{ id: task, budget: budget(task, cell, closed) }],
      records: [batch(task, 1, `prs: [koine#90, ${project}#5]\n`, 101), batch(task, 2, 'prs: [koine#91]\nadrs: [ADR-0900]\n', 102)],
      prs: ['casxi-build#90', 'casxi-build#91', `${project}#5`], adrs: [{ id: 'ADR-0900', pr: 'casxi-build#102' }],
    }, task);
  };
  const KOINE = ['casxi-build#90', 'casxi-build#91'];

  it.each<[why: string, task: string, cell: string, scope: 'components' | 'build' | 'with-build', prs: string[]]>([
    ['the cell names koine alone', 'kalyx/0.2/V00/T01', 'S，1 PR（koine）；完整门 0 次（只做本机核对）；评审按级 0；用尽按 TS-07 停止', 'build', KOINE],
    ['koine and the project', 'krepi/0.1/F01/T00', 'M，≤2 PR（koine 1 个、krepi 1 个）', 'with-build', ['casxi-build#90', 'krepi#5', 'casxi-build#102', 'casxi-build#91']],
    ['本仓库; the ADR\'s PR is said not to count', 'kyto/0.1/M00/T00', 'M，≤4 PR（本仓库：提案、补充各 1 个；kyto 1 个；备用 1 个），ADR 与计划变更的 PR 不计（TS-03），试跑分支不开 PR、不计（ADR-0047）；超限按 TS-07 停止',
      'with-build', ['casxi-build#90', 'kyto#5', 'casxi-build#91']],
    ['本仓库, without what it is for', 'kyto/0.1/M00/T01', 'M，≤6 PR（本仓库 5 个、kyto 1 个），ADR 与计划变更的 PR 不计；超限按 TS-07 停止', 'with-build', ['casxi-build#90', 'kyto#5', 'casxi-build#91']],
    ['an ADR, which is a PR of koine', 'kalyx/0.3/F00/T04', 'M，≤3 PR（ADR 1，kalyx 文档 1，命令入口契约的级 2 一批 1）；评审按级 0（ADR 草稿）', 'with-build', ['casxi-build#90', 'kalyx#5', 'casxi-build#102', 'casxi-build#91']],
    ['koine, whose PRs it says do not count', 'krepi/0.1/F01/T03', 'S，1 PR（krepi；koine 的提案与 ADR 不计）', 'components', ['krepi#5']],
    ['the number of an ADR in the composition', 'krepi/0.1/V03/T01', 'M，≤4 PR（陈述 PR 1 个，ADR-0022 通道 (b) 的改写 PR ≤1 个），完整门 ≤2 次', 'components', ['krepi#5']],
    ['no composition; koine in a later clause', 'krepi/0.1/V00/T14', 'S，1 PR（krepi），不跑完整门；koine 的记录 PR 不计（TS-03）', 'components', ['krepi#5']],
  ])('%s: %s', (_why, task, cell, scope, prs) => {
    expect(of(task, cell)).toEqual({ scope, used: prs.length, prs });
  });

  it('a closed stage\'s “<规模>；” cell the same', () => {
    expect(of('kosmo/0.1/F00/T01', 'M；≤2 PR（ADR 与 kosmo 文档各 1 个，沿用立项计划与 kalyx 0.2 的口径）；用尽按 TS-07 停止', true)?.scope).toBe('with-build');
    expect(of('kosmo/0.1/F04/T01', 'S；1 PR（kosmo 文档；koine 的登记随记录 PR，不另计）；评审按级 0；用尽按 TS-07 停止', true)?.scope).toBe('components');
  });
});

describe('DD-251: a criterion a plan change reopened', () => {
  const change = (n: number, after: number, criteria: string) =>
    file(T, n, 'plan-change', `tasks: [${T}]\ncriteria_reopened:\n  - {task: ${T}, after_batch: ${after}, criteria: [${criteria}]}\n`, 100 + n);
  const tick = (n: number, keys: string) => batch(T, n, `criteria_checked: [${keys}]\n`, 200 + n);
  const case_ = (...records: RecordFile[]): JoinCase => ({ tasks: [{ id: T }], records });

  it('is ticked by the batch after the reopening, not the one before it; the others keep theirs', () => {
    const c = case_(tick(1, 'D1, D2'), change(2, 1, 'D1'), tick(2, 'D1'));
    expect(checked(c, `${T}#D1`)).toMatchObject({ batch: 2, record: expect.stringContaining('batch2') });
    expect(checked(c, `${T}#D2`)).toMatchObject({ batch: 1 });
  });

  it('reopened twice: by the batch after the last reopening', () => {
    expect(checked(case_(tick(1, 'D1'), change(2, 1, 'D1'), tick(2, 'D1'), change(3, 2, 'D1'), tick(3, 'D1')), `${T}#D1`)).toMatchObject({ batch: 3 });
  });

  it('reopened and not ticked since: not checked', () => {
    expect(checked(case_(tick(1, 'D1, D2'), change(2, 1, 'D1')), `${T}#D1`)).toBeUndefined();
    expect(checked(case_(tick(1, 'D1'), change(2, 1, 'D1'), tick(2, 'D1'), change(3, 2, 'D1')), `${T}#D1`)).toBeUndefined();
  });

  // Another task's record (`criteria_others`) and a record outside a numbered batch, as the ledger's projection counts them:
  // after the reopening only, and the last tick of all.
  const O = 'koine/0.3/A02/T00';
  const elsewhere = (n: number) => batch(O, n, `criteria_checked: [D1]\ncriteria_others: [${T}#D1]\n`, 300 + n);
  const two = (...records: RecordFile[]): JoinCase => ({ tasks: [{ id: T }, { id: O }], records });

  it('ticked by another task\'s record after the reopening: by it; by one before the reopening: not checked', () => {
    expect(checked(two(tick(1, 'D1'), change(2, 1, 'D1'), elsewhere(3)), `${T}#D1`)).toMatchObject({ via: 'criteria-others', record: expect.stringContaining('a02-t00-batch3'), prs: ['casxi-build#303'] });
    expect(checked(two(tick(1, 'D1'), elsewhere(2), change(3, 1, 'D1')), `${T}#D1`)).toBeUndefined();
  });

  it('ticked by a batch and by another task\'s record after the reopening: by the later of the two', () => {
    expect(checked(two(tick(1, 'D1'), change(2, 1, 'D1'), elsewhere(3), tick(4, 'D1')), `${T}#D1`)).toMatchObject({ batch: 4 });
    expect(checked(two(tick(1, 'D1'), change(2, 1, 'D1'), tick(3, 'D1'), elsewhere(4)), `${T}#D1`)).toMatchObject({ via: 'criteria-others', record: expect.stringContaining('a02-t00-batch4') });
  });

  it('ticked after the reopening by a record of the task that is no numbered batch: by it', () => {
    const directive = file(T, 3, 'directive', 'criteria_checked: [D1]\n', 203);
    expect(checked(case_(tick(1, 'D1'), change(2, 1, 'D1'), directive), `${T}#D1`)).toMatchObject({ via: 'record-line', record: expect.stringContaining('directive3') });
  });
});

describe('criteria_others and the PRs of a task', () => {
  it('a criterion ticked in another task\'s record is checked by it, from the key and not from the text', () => {
    const other = (front: string): JoinCase => ({
      tasks: [{ id: T }, { id: 'koine/0.3/A02/T00' }],
      records: [batch('koine/0.3/A02/T00', 3, `criteria_checked: [D1]\n${front}`, 120, `- 同时勾选 \`${T}\` 的 D2。\n`)],
    });
    expect(checked(other(`criteria_others: [${T}#D2]\n`), `${T}#D2`)).toMatchObject({ via: 'criteria-others', record: expect.stringContaining('a02-t00-batch3'), prs: ['casxi-build#120'] });
    expect(checked(other(''), `${T}#D2`)).toBeUndefined();
  });

  it('a koine PR its batches name is the task\'s, and so is one that added its record; one only named in the text is not', () => {
    const e = entitiesOf({ tasks: [{ id: T }], records: [batch(T, 1, 'prs: [koine#90]\n', 101, '- 见 koine#91 的讨论。\n')], prs: ['casxi-build#90', 'casxi-build#91'] });
    expect(['casxi-build#90', 'casxi-build#91'].map(id => (e.get(id) as PullRequest).tasks)).toEqual([[T], []]);
    expect((e.get(T) as Task).prs).toEqual(['casxi-build#90', 'casxi-build#101']);
  });
});
