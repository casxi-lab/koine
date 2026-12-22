// The diff list (extractor/diff-list.ts; koine/0.3/A02/T00 D3, inventory no 82–100): the rows of records,
// proposals, plans and the target scope, their classes, and the TSV. Records are read by parseRecord twice, as
// readRecords reads them: with their front matter and from their text only (RecordOptions.prose).

import { mkdirSync, readFileSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { readTsv } from '../../extractor/lib/tsv.ts';
import { BUILD, parseCtx } from '../../extractor/lib/context.ts';
import { parseMetadataRules } from '../../extractor/lib/metadata.ts';
import { sync } from '../../extractor/main.ts';
import { sampleRepo } from '../lib/sample-tree.ts';
import { tempDir } from '../lib/temp-repo.ts';
import {
  absorbRows, DIFF_LIST_COLUMNS, diffListCounts, diffListTsv, mentionCounts, planRows, proposalRows, recordClass, recordRows, relation, scopeRows,
  type DiffRow,
} from '../../extractor/diff-list.ts';
import { parseRecord } from '../../extractor/sources/records.ts';
import type { ParsedRecord } from '../../extractor/lib/records.ts';
import { UNMIGRATED_PAGES } from '../../extractor/spec-gate.ts';
import type { Doc, Edge, Entity, Finding, Project, ScopeItem, Task, Version } from '../../shared/model.ts';

const SHA = '0'.repeat(40);
const ctx = parseCtx(SHA);
const H = 'progress/history';
/** The keys of each record kind as this repository's rules page gives them (docs/governance/metadata.md#历史记录). */
const SCHEMAS = parseMetadataRules(readFileSync(new URL('../../../docs/governance/metadata.md', import.meta.url), 'utf8'), ctx).rules!.recordSchemas!;

/** One record read both ways, with its text, as recordRows takes them. */
function both(path: string, text: string, amendedBy: string[] = []): { withBlock: ParsedRecord; fromText: ParsedRecord; texts: Map<string, string> } {
  const withBlock = parseRecord(path, text, ctx).record!, fromText = parseRecord(path, text, ctx, { prose: true }).record!;
  withBlock.amendedBy = amendedBy;
  return { withBlock, fromText, texts: new Map([[path, text]]) };
}
const rowsOf = (path: string, text: string, opts: { amendedBy?: string[]; registered?: Map<string, string[]>; closed?: Set<string>; schemas?: typeof SCHEMAS } = {}) => {
  const r = both(path, text, opts.amendedBy);
  return recordRows([r.withBlock], [r.fromText], r.texts, opts.registered, opts.closed, opts.schemas);
};
const pick = (rows: DiffRow[], key: string) => rows.filter(r => r.field === key).map(r => [r.inferred, r.value, r.class]);

describe('relation and the record classes', () => {
  it('compares two readings as sets', () => {
    expect([relation(['a'], ['a']), relation(['a', 'b'], ['a']), relation(['a'], ['a', 'b']), relation(['a'], ['b']), relation(['a'], undefined), relation([], undefined)])
      .toEqual(['equal', 'field-lacks', 'text-lacks', 'conflict', 'field-lacks', 'equal']);
  });

  it('classes by ADR-0081 decisions 1, 2, 19, 26 and 27', () => {
    const rec = (recordKind: string, fileDay = '2026-12-01', amendedBy: string[] = []) => ({ recordKind, amendedBy, extra: { fileDay } }) as unknown as ParsedRecord;
    // The block writes the key: nothing more in the text is no row; more is c; the kind is the block's.
    expect(recordClass('prs', 'text-lacks', true, rec('batch'))).toBeUndefined();
    expect(recordClass('prs', 'field-lacks', true, rec('batch'))?.class).toBe('c');
    expect(recordClass('kind', 'conflict', true, rec('decision'))?.class).toBe('b');
    // The block does not write it: decision 1 (an old key) b, decision 26 (new for the kind, before the day) a.
    expect(recordClass('resolves', 'field-lacks', false, rec('plan-change'))?.class).toBe('b');
    expect(recordClass('baseline', 'field-lacks', false, rec('batch'))?.class).toBe('a');
    expect(recordClass('baseline', 'field-lacks', false, rec('start'))?.class).toBe('b');
    expect(recordClass('task', 'field-lacks', false, rec('plan-change'))?.class).toBe('a');
    expect(recordClass('budget_used', 'field-lacks', false, rec('batch'))?.class).toBe('a');
    expect(recordClass('budget_used', 'field-lacks', false, rec('batch'), true)?.class).toBe('b');
    expect(recordClass('budget_used', 'field-lacks', false, rec('batch', '2026-12-08'))?.class).toBe('b');
    // Decision 27: ticks only in the text, written or not; decision 19: an appended section of a review record.
    expect(recordClass('criteria_checked', 'field-lacks', true, rec('batch'))?.class).toBe('a');
    expect(recordClass('criteria_others', 'field-lacks', false, rec('close'))?.class).toBe('a');
    expect(recordClass('findings', 'field-lacks', false, rec('review', '2026-11-17', ['casxi-build#585']))?.class).toBe('a');
    expect(recordClass('findings', 'field-lacks', false, rec('review'))?.class).toBe('b');
  });

  it('a key the kind does not have is b, whatever the rules after it say (the page\'s keys by kind)', () => {
    const rec = (recordKind: string) => ({ recordKind, amendedBy: [], extra: { fileDay: '2026-12-01' } }) as unknown as ParsedRecord;
    const schema = (kind: string) => ({ kind, keys: SCHEMAS.get(kind)! });
    // baseline: new for every kind but start, and only start, batch, close, stop, decision, plan-change, review and single have it.
    expect(recordClass('baseline', 'field-lacks', false, rec('batch'), false, schema('batch'))?.class).toBe('a');
    for (const kind of ['founding', 'instantiation', 'owner-pause']) {
      expect(recordClass('baseline', 'field-lacks', false, rec(kind))?.class, kind).toBe('a');
      expect(recordClass('baseline', 'field-lacks', false, rec(kind), false, schema(kind)), kind).toEqual({ class: 'b', why: expect.stringMatching(/^not a key of the kind: /) });
    }
    // The gate's new keys likewise; a tick only in the text (decision 27) of a kind without the key; written or not.
    expect(recordClass('budget_used', 'field-lacks', false, rec('start'), false, schema('start'))?.class).toBe('b');
    expect(recordClass('budget_used', 'field-lacks', false, rec('batch'), false, schema('batch'))?.class).toBe('a');
    expect(recordClass('criteria_checked', 'field-lacks', false, rec('plan-change'), false, schema('plan-change'))?.class).toBe('b');
    expect(recordClass('criteria_others', 'field-lacks', false, rec('plan-change'), false, schema('plan-change'))?.class).toBe('a');
    expect(recordClass('budget_used', 'field-lacks', true, rec('review'), false, schema('review'))?.class).toBe('b');
    // A key every kind has keeps its rules.
    expect(recordClass('resolves', 'field-lacks', false, rec('instantiation'), false, schema('instantiation'))?.why).toContain('decision 1');
  });
});

describe('records (no 82; 0.2\'s DD-166, no 89–93; no 96–99)', () => {
  // The five misreadings of 0.2's DD-166, each a line of the record it names, in a block without the key: b.
  it('no 89: "不写 `resolves`" read as resolving DD-138', () => {
    const rows = rowsOf(`${H}/koine/2026-12-01-g01-t00-dd138-plan-change.md`, '---\nkind: plan-change\ndate: 2026-12-01\ntasks: [koine/0.2/G01/T00]\n---\n\n# 计划变更记录：DD-138\n\n- 本变更不处置 DD-138（行仍 OPEN），不写 `resolves`。\n');
    expect(pick(rows, 'resolves')).toEqual([[['DD-138'], undefined, 'b']]);
  });

  it('no 90, 91: a start record and its batch 1 read as resolving DD-14', () => {
    const start = rowsOf(`${H}/koine/2026-11-18-c00-t00-start.md`, '---\nkind: start\ndate: 2026-11-18\ntask: koine/0.1/C00/T00\nbaseline: [koine@4d5d455]\n---\n\n# 开工记录：koine/0.1/C00/T00\n\n- 判据：\n  - **上线**：处置 DD-14 的 `atlas/` 合并提交是服务器报告的提交。\n');
    expect(pick(start, 'resolves')).toEqual([[['DD-14'], undefined, 'b']]);
    const batch = rowsOf(`${H}/koine/2026-11-18-c00-t00-batch1.md`, '---\nkind: batch\ndate: 2026-11-18\ntask: koine/0.1/C00/T00\nbatch: 1\ncriteria_unchecked: 1\n---\n\n本批未勾选（第 1 次）\n\n# 批次记录：koine/0.1/C00/T00 批 1\n\n- 处置 DD-14 的合并提交：koine@`d7374bb6`（koine#499）。\n');
    expect(pick(batch, 'resolves')).toEqual([[['DD-14'], undefined, 'b']]);
  });

  it('no 92: a start record read as resolving DD-32 and DD-33', () => {
    const rows = rowsOf(`${H}/koine/2026-11-20-a01-t04-start.md`, '---\nkind: start\ndate: 2026-11-20\ntask: koine/0.1/A01/T04\nbaseline: [koine@334849c1]\n---\n\n# 开工记录：koine/0.1/A01/T04\n\n- 依赖核对：预留行 `koine/0.1/A02/T01` 处置 DD-32、DD-33 之后回到 PLANNED。\n');
    expect(pick(rows, 'resolves')).toEqual([[['DD-32', 'DD-33'], undefined, 'b']]);
  });

  it('no 93: a record that does not register DD-114 read as registering it (the quoted option "登记 DD-114"): b', () => {
    const rows = rowsOf(`${H}/koine/2026-11-24-a00-t01-plan-change.md`, '---\nkind: plan-change\ndate: 2026-11-24\ntasks: [koine/0.1/A00/T01]\n---\n\n# 计划变更记录：DD-114 并入 koine/0.1/A00/T01\n\n- 依据：OD-D64 第 2 题。负责人选“计划变更并入批 1”；另一项为推荐的“登记 DD-114，留给以后 (Recommended)”。\n- 出处：DD-114 由本任务的开工记录登记（复核之前的草稿），本记录不另登记发现。\n');
    expect(pick(rows, 'findings')).toEqual([[['DD-114'], undefined, 'b']]);
  });

  it('no 96: a krepi decision record that is also a plan change, by its kind: b', () => {
    const rows = rowsOf(`${H}/krepi/2026-11-03-layout-tiers-checkpoints.md`, '---\nkind: plan-change\ndate: 2026-11-03\n---\n\n# krepi 仓库内部布局、验证分级与版本检查点（2026-11-03）\n\n- 依据：负责人 2026-11-03 的七项决定。\n');
    expect(pick(rows, 'kind')).toEqual([[['decision'], ['plan-change'], 'b']]);
    expect(rows[0]).toMatchObject({ source: 'record', project: 'krepi', location: `${H}/krepi/2026-11-03-layout-tiers-checkpoints.md:2`, task: 'koine/0.3/C00/T04' });
  });

  it('no 97: a finding registered in a section appended to a review record without the key: a', () => {
    const text = '---\nkind: review\ndate: 2026-11-17\n---\n\n# krepi 每周运行记录\n\n| 运行 | 结论 | 处理 |\n| --- | --- | --- |\n| 金丝雀 44926326363 | `BROKEN` at `gate` | 登记 KD-238；不重跑 |\n';
    expect(pick(rowsOf(`${H}/krepi/2026-11-17-weekly-runs.md`, text, { amendedBy: ['casxi-build#585'] }), 'findings')).toEqual([[['KD-238'], undefined, 'a']]);
    // Not changed after it was added: decision 1 (none).
    expect(pick(rowsOf(`${H}/krepi/2026-11-17-weekly-runs.md`, text), 'findings')).toEqual([[['KD-238'], undefined, 'b']]);
  });

  it('no 98: a finding the register attributes to a record that the text does not read registering ("登为"): a', () => {
    const path = `${H}/krepi/2026-12-01-weekly-runs.md`;
    const text = '---\nkind: review\ndate: 2026-12-01\n---\n\n# krepi 每周运行记录\n\n- `usage.yml` 失败。登为 KD-335；交负责人决定。\n';
    const rows = rowsOf(path, text, { amendedBy: ['casxi-build#848'], registered: new Map([[path, ['KD-335']]]) });
    expect(pick(rows, 'findings')).toEqual([[['KD-335'], undefined, 'a']]);
    expect(rows.find(r => r.field === 'findings')!.note).toContain('from the register');
    expect(rowsOf(path, text, { amendedBy: ['casxi-build#848'] }).filter(r => r.field === 'findings')).toEqual([]);
  });

  it('no 99: absorbed findings written in resolves of a start record: absorbs, a before the effective day', () => {
    const path = `${H}/kyto/2026-11-20-h00-t03-start.md`;
    const text = '---\nkind: start\ndate: 2026-11-20\ntask: kyto/0.1/H00/T03\nbaseline: [koine@0123abc]\nresolves: [MD-07, MD-08]\n---\n\n# 开工记录：kyto/0.1/H00/T03\n';
    const r = both(path, text);
    const finding = (id: string, state: Finding['state']) => [id, { id, kind: 'finding', state } as Finding] as const;
    const rows = absorbRows([r.withBlock], new Map([finding('MD-07', 'absorbed'), finding('MD-08', 'resolved')]), r.texts);
    expect(rows.map(x => [x.field, x.inferred, x.value, x.class, x.task, x.location])).toEqual([['absorbs', ['MD-07'], undefined, 'a', 'koine/0.3/C00/T02', `${path}:6`]]);
    // With the page's keys by kind: start has absorbs; a kind without it would be b.
    const states = new Map([finding('MD-07', 'absorbed'), finding('MD-08', 'resolved')]);
    expect(absorbRows([r.withBlock], states, r.texts, SCHEMAS).map(x => x.class)).toEqual(['a']);
    const without = new Map(SCHEMAS).set('start', new Set([...SCHEMAS.get('start')!].filter(k => k !== 'absorbs')));
    expect(absorbRows([r.withBlock], states, r.texts, without).map(x => [x.class, x.note.split('; ').at(-1)?.split(' (')[0]]))
      .toEqual([['b', 'not a key of the kind: start records have no absorbs']]);
  });

  it('keys the block writes as the text reads them give no row; a key new for the kind is a; the text\'s other tasks only', () => {
    const path = `${H}/koine/2026-11-30-a01-t00-plan-change.md`;
    // (a block without tasks: one that writes tasks and no task before the effective day is DD-347's, below)
    const rows = rowsOf(path, '---\nkind: plan-change\ndate: 2026-11-30\n---\n\n# 计划变更记录：koine/0.2/A01/T00 的 D2\n\n- 基线：koine@`0a7c2ef`。\n');
    expect(rows.map(r => [r.field, r.class])).toEqual([['task', 'a'], ['baseline', 'a']]);
    expect(rows.find(r => r.field === 'task')!.note).toContain('decision 26');
  });

  it('DD-347: a plan change before the effective day that writes tasks and no task has no task; the text\'s is b, not a', () => {
    // krepi's findings register cleanup (C00/T04's no 281): its H1 names the two tasks it adds, its block 3 of the tasks
    const path = `${H}/krepi/2026-12-02-findings-cleanup-plan-change.md`;
    const text = '---\nkind: plan-change\ndate: 2026-12-02\ntasks: [krepi/0.1/V00/T17, krepi/0.1/V00/T18, krepi/0.1/F02/T03]\n---\n\n# krepi 0.1 计划变更（2026-12-02）：发现登记清理，新增 krepi/0.1/V00/T17 与 krepi/0.1/V00/T18\n';
    const r = both(path, text);
    // the text alone reads the first task its H1 names; with the block, none (the cross-task kind; ADR-0081 decision 5)
    expect([r.fromText.task, r.withBlock.task, r.withBlock.tasks]).toEqual(['krepi/0.1/V00/T17', undefined, ['krepi/0.1/V00/T17', 'krepi/0.1/V00/T18', 'krepi/0.1/F02/T03']]);
    const rows = rowsOf(path, text);
    expect(pick(rows, 'task')).toEqual([[['krepi/0.1/V00/T17'], undefined, 'b']]);
    expect(rows.find(x => x.field === 'task')!.note).toContain('DD-347');
    // krepi's F01 change (no 11): the milestone its H1 names, not an item of tasks
    const f01 = both(`${H}/krepi/2026-11-04-f01-architecture-rules.md`, '---\nkind: plan-change\ndate: 2026-11-04\ntasks: [krepi/0.1/F01/T00, krepi/0.1/F01/T01]\n---\n\n# F01 决策结论在 krepi 中的落点（2026-11-04）\n\n- 性质：计划变更记录，改动 krepi/0.1/F01/T00–krepi/0.1/F01/T06 的任务行。\n');
    expect([f01.fromText.task, f01.withBlock.task]).toEqual(['krepi/0.1/F01', undefined]);
    // From the effective day on the extractor still takes the text's reading, which goes with the switch
    // (koine/0.3/A02/T01): b for a key the block does not write, as before
    const laterPath = `${H}/koine/2026-12-14-a05-t04-plan-change.md`;
    const laterText = '---\nkind: plan-change\ndate: 2026-12-14\ntasks: [koine/0.3/A05/T04]\n---\n\n# 计划变更：加 koine/0.3/A05/T04\n';
    expect(both(laterPath, laterText).withBlock.task).toBe('koine/0.3/A05/T04');
    const later = rowsOf(laterPath, laterText).filter(x => x.field === 'task');
    expect(later.map(x => [x.inferred, x.value, x.class])).toEqual([[['koine/0.3/A05/T04'], undefined, 'b']]);
    expect(later[0].note).toContain('decision 1');
    // A plan change that writes task keeps it
    expect(both(path, text.replace('tasks: [', 'task: krepi/0.1/V00/T17\ntasks: [')).withBlock.task).toBe('krepi/0.1/V00/T17');
    // and recordClass: writesTasks before the effective day is b, after it, or without tasks, as before
    const rec = (fileDay: string) => ({ recordKind: 'plan-change', amendedBy: [], extra: { fileDay } }) as unknown as ParsedRecord;
    expect([recordClass('task', 'field-lacks', false, rec('2026-12-02'), false, undefined, true)?.class, recordClass('task', 'field-lacks', false, rec('2026-12-02'))?.class,
      recordClass('task', 'field-lacks', false, rec('2026-12-14'), false, undefined, true)?.class]).toEqual(['b', 'a', 'b']);
  });

  it('an instantiation record\'s "基线：": b, not a key of the kind (founding, instantiation and owner-pause have no baseline)', () => {
    const path = `${H}/koine/2026-12-03-0.3-instantiation.md`;
    const text = '---\nkind: instantiation\ndate: 2026-12-03\nprojects: [koine]\n---\n\n# koine 0.3 实例化（2026-12-03）\n\n- 基线：分支 `koine/0.3-instantiation`，起点 `koine@12a9d344`（koine#843 的合并）。\n';
    const rows = rowsOf(path, text, { schemas: SCHEMAS });
    expect(pick(rows, 'baseline')).toEqual([[['casxi-build@12a9d34'], undefined, 'b']]);
    expect(rows.find(r => r.field === 'baseline')).toMatchObject({ location: `${path}:5`, task: 'koine/0.3/C00/T00', note: expect.stringContaining('not a key of the kind: instantiation records have no baseline') });
    // A batch record has the key: a before the effective day, as before.
    const batch = `${H}/koine/2026-11-30-a01-t00-batch1.md`;
    expect(pick(rowsOf(batch, '---\nkind: batch\ndate: 2026-11-30\ntask: koine/0.2/A01/T00\nbatch: 1\ncriteria_unchecked: 1\n---\n\n本批未勾选（第 1 次）\n\n# 批次记录\n\n- 基线：koine@`0a7c2ef`。\n', { schemas: SCHEMAS }), 'baseline'))
      .toEqual([[['casxi-build@0a7c2ef'], undefined, 'a']]);
  });

  it('a budget statement of a batch: a, b when its task is closed', () => {
    const path = `${H}/kalyx/2026-11-20-f01-t02-batch2.md`;
    const text = '---\nkind: batch\ndate: 2026-11-20\ntask: kalyx/0.2/F01/T02\nbatch: 2\ncriteria_checked: [D1]\n---\n\n本批勾选：D1\n\n# 批次记录\n\n- 预算：M（≤4 PR），用 2 个。\n';
    expect(pick(rowsOf(path, text), 'budget_used')).toEqual([[['2'], undefined, 'a']]);
    expect(pick(rowsOf(path, text, { closed: new Set(['kalyx/0.2/F01/T02']) }), 'budget_used')).toEqual([[['2'], undefined, 'b']]);
  });

  it('a record without a block gives no row', () => {
    expect(rowsOf(`${H}/koine/2026-11-01-a00-t00-batch1.md`, '# 批次记录：koine/0.1/A00/T00 批 1\n\n- 处置 DD-14。\n')).toEqual([]);
  });
});

describe('proposals (0.2\'s DD-168, no 94, 95)', () => {
  const doc = (path: string, proposal: Doc['proposal']) => ({ id: path, kind: 'doc', src: { repo: 'casxi-build', path, line: 1 }, proposal }) as unknown as Doc;
  it('lists each difference of task, batch, criteria and decided_by as c, the join naming more or fewer ADRs', () => {
    const a = 'docs/proposals/kyto-cad-tools.md', b = 'docs/proposals/object-wait.md', c = 'docs/proposals/kosmo-display-stack.md';
    const texts = new Map([
      [a, '---\nstatus: decided\ndecided_by: [ADR-0048]\n---\n\n# 比较提案\n'],
      [b, '---\nstatus: superseded\ndecided_by: [ADR-0017]\n---\n\n# 提案\n'],
      [c, '---\nstatus: open\nbatch: 1\ncriteria: [D1, D2]\n---\n\n# 比较提案\n'],
    ]);
    const rows = proposalRows([
      doc(a, { family: 'comparison', tasks: [], criteria: [], decidedBy: ['ADR-0047', 'ADR-0048'], head: { decidedBy: ['ADR-0048'] } }),
      doc(b, { family: 'other', task: 'system/V00/T03', tasks: [], criteria: [], decidedBy: [], head: { decidedBy: ['ADR-0017'] } }),
      doc(c, { family: 'comparison', tasks: [], criteria: ['D1'], decidedBy: ['ADR-0051'], head: { batch: 1, criteria: ['D1', 'D2'] } }),
    ], texts, ['krepi', 'kalyx', 'kosmo', 'kyto', 'koine']);
    expect(rows.map(r => [r.subject, r.field, r.inferred, r.value, r.class, r.project, r.task ?? '-'])).toEqual([
      [a, 'decided_by', ['ADR-0047', 'ADR-0048'], ['ADR-0048'], 'c', 'kyto', 'koine/0.3/C00/T02'],
      [b, 'task', ['system/V00/T03'], undefined, 'c', 'system', '-'],
      [b, 'decided_by', [], ['ADR-0017'], 'c', 'system', '-'],
      [c, 'batch', [], ['1'], 'c', 'kosmo', 'koine/0.3/C00/T03'],
      [c, 'criteria', ['D1'], ['D1', 'D2'], 'c', 'kosmo', 'koine/0.3/C00/T03'],
      [c, 'decided_by', ['ADR-0051'], undefined, 'c', 'kosmo', 'koine/0.3/C00/T03'],
    ]);
    expect(rows.map(r => r.note.split('; ').at(-2)?.replace(" (0.2's DD-168)", ''))).toEqual(['the join names more ADRs than the head', 'the inference from the H1 and 性质 and the head differ', 'the join names fewer ADRs than the head',
      'the inference from the H1 and 性质 and the head differ', 'the inference from the H1 and 性质 and the head differ', 'the join names more ADRs than the head']);
    expect(rows[0].note).toMatch(/^the text only: ADR-0047; /);
  });
});

describe('plans (no 82: S02\'s columns of the current stages\' plans and the project table)', () => {
  const version = { id: 'krepi@0.1', kind: 'version', project: 'krepi', instantiated: true, phase: 'active',
    queueChanges: [{ key: 'P0', text: '拆页', src: { repo: 'casxi-build', path: 'plans/krepi-0.1.md', line: 3 } }, { key: 'P1', text: '加列', src: { repo: 'casxi-build', path: 'plans/krepi-0.1.md', line: 1 } }] } as unknown as Version;
  const task = (id: string, line: number, more: Partial<Task>) => ({ id, kind: 'task', project: 'krepi', version: 'krepi@0.1', budget: { raw: '' }, src: { repo: 'casxi-build', path: 'plans/krepi-0.1.md', line }, ...more }) as unknown as Task;
  const done = { id: 'krepi@0.0', kind: 'version', project: 'krepi', instantiated: true, phase: 'done' } as unknown as Version;
  const entities: Entity[] = [version, done,
    task('krepi/0.1/V00/T08', 10, { reserved: { runnable: false }, budget: { raw: 'M；≤3 PR', size: 'M', prLimit: 3 } }),
    task('krepi/0.1/V00/T09', 11, { queueReserved: false, budget: { raw: 'L，≤5 PR', size: 'L', prLimit: 5, head: { size: 'L', limit: 5, atMost: true, unit: 'PR' } } }),
    task('krepi/0.1/V00/T10', 12, { budget: { raw: 'S，3 批', size: 'S', batchLimit: 2, head: { size: 'S', limit: 3, atMost: false, unit: '批' } } }),
    { ...task('krepi/0.0/V00/T00', 13, { reserved: { runnable: false } }), version: 'krepi@0.0' } as Task,
    { id: 'kyma', kind: 'project', displayName: 'casξ · kyma', frozenAt: { day: '2026-11-10' }, repo: { owner: 'casxi-lab', name: 'kyma' }, src: { repo: 'casxi-build', path: 'docs/governance/repositories.md', line: 25 } } as unknown as Project,
    { id: 'krepi', kind: 'project', displayName: 'casξ · krepi', repo: { owner: 'casxi-lab', name: 'krepi' }, repos: ['krepi'] } as unknown as Project,
  ];
  const src = (line: number) => ({ repo: 'casxi-build', path: 'plans/krepi-0.1.md', sha: SHA, line });
  const edges: Edge[] = [
    { from: 'krepi/0.1/V00/T08#D2', to: 'kyto/0.1/H00/T02#D1', kind: 'criterion-prereq', structured: true, src: src(10) },
    { from: 'krepi/0.1/V00/T09#D1', to: 'kalyx/0.2/F00/T00', kind: 'criterion-prereq', structured: true, src: src(30) },
    { from: 'krepi/0.1/V00/T10#D1', to: 'koine/0.3/A02/T00#D1', kind: 'criterion-prereq', structured: true, src: src(12) },
    { from: 'krepi/0.1/V00/T10#D1', to: 'koine/0.3/A02/T00#D1', kind: 'criterion-prereq', structured: true, src: src(31) },
  ];
  const lines = new Map([['plans/krepi-0.1.md', ['- P1：加列', '', '| P0 | — | — | — | — | 拆页 |']], ['progress/README.md', ['| Project |', '| casξ · krepi | IN PROGRESS |']]]);

  it('预留, 预算, P items and 前提 of the current stages, 日期 and 仓库 of the project table', () => {
    const rows = planRows(entities, edges, lines);
    expect(rows.map(r => [r.subject, r.field, r.inferred, r.value, r.class, r.location])).toEqual([
      ['krepi/0.1/V00/T08', '预留', ['是'], undefined, 'a', 'plans/krepi-0.1.md:10'],
      ['krepi/0.1/V00/T08', '预算', ['上限=≤3', '规模=M'], undefined, 'a', 'plans/krepi-0.1.md:10'],
      ['krepi/0.1/V00/T10', '预算', ['上限=≤2', '规模=S'], ['上限=3', '单位=批', '规模=S'], 'c', 'plans/krepi-0.1.md:12'],
      ['krepi@0.1 P0', 'P 项', ['P0'], undefined, 'a', 'plans/krepi-0.1.md:3'],
      ['krepi/0.1/V00/T08#D2', '前提', ['前提 kyto/0.1/H00/T02#D1'], undefined, 'a', 'plans/krepi-0.1.md:10'],
      ['krepi/0.1/V00/T09#D1', '前提', [], ['前提 kalyx/0.2/F00/T00'], 'b', 'plans/krepi-0.1.md:30'],
      ['project:kyma', '日期', ['2026-11-10'], undefined, 'a', 'docs/governance/repositories.md:25'],
      ['project:kyma', '仓库', ['kyma'], undefined, 'a', 'docs/governance/repositories.md:25'],
    ]);
    // The project table is koine's whatever the row's project; the rest by the project's migration task.
    expect(rows.map(r => r.task)).toEqual([...Array(6).fill('koine/0.3/C00/T04'), 'koine/0.3/C00/T00', 'koine/0.3/C00/T00']);
  });
});

describe('the target scope (no 82: the three cells; part names once every page is migrated)', () => {
  // No page is left in UNMIGRATED_PAGES since koine/0.3/C00/T04 batch 4 (the code's page here, plans/krepi-target-v0.2.md,
  // left it then, as plans/krepi-target-codes.md did in batch 3): a part name holding 「名称」 of an entry is the part's
  // name on every page and gives no row 拆分（部分名）; the branch for a page not migrated is no longer reached.
  const item = (id: string, more: Partial<ScopeItem>) => ({ id, kind: 'scope-item', name: id.split(':')[2], prerequisites: [], src: { repo: 'casxi-build', path: 'plans/krepi-target-v0.2.md', line: 22 }, ...more }) as unknown as ScopeItem;
  const v = (n: string) => ({ kind: 'version' as const, text: n, versions: [`krepi@${n}`] });

  it('old fields against cells; a part name holding 「名称」 of an entry gives no row now that no page is left unmigrated', () => {
    const entry = item('scope:krepi:线程、等待、上调与用户拷贝', { project: 'krepi', src: { repo: 'casxi-build', path: 'plans/krepi-target-v0.2.md', sha: SHA, line: 30 } });
    const code = item('scope:krepi:KO08', {
      project: 'krepi', level: 'code', items: [entry.id], versions: ['krepi@0.2', 'krepi@0.7'],
      cells: {
        landing: [{ items: [v('0.2'), v('0.7')], versions: ['krepi@0.2', 'krepi@0.7'] }],
        split: [{ items: [v('0.2')], name: '转授两种情形的复核（「线程、等待、上调与用户拷贝」本版）', versions: ['krepi@0.2'] }, { items: [v('0.7')], name: '其余', versions: ['krepi@0.7'] }],
        versions: ['krepi@0.2', 'krepi@0.7'],
      },
    });
    const kyto = item('scope:kyto:S01', { project: 'kyto', level: undefined, code: 'S01', src: { repo: 'casxi-build', path: 'plans/kyto-target-scope.md', sha: SHA, line: 136 },
      cells: { landing: [{ items: [{ kind: 'version', text: '0.1', versions: ['kyto@0.1'] }], versions: ['kyto@0.1'], instantiatedAs: ['kyto/0.1/E00/T00'] }], versions: ['kyto@0.1'] } });
    const rows = scopeRows([entry, code, kyto]);
    expect(UNMIGRATED_PAGES.size).toBe(0);
    expect(rows.map(r => [r.subject, r.field, r.inferred, r.value, r.class, r.task])).toEqual([
      ['scope:krepi:KO08', '所挂条目', [entry.id], undefined, 'a', 'koine/0.3/C00/T04'],
      ['scope:kyto:S01', '版本', [], ['kyto@0.1'], 'b', 'koine/0.3/C00/T02'],
      ['scope:kyto:S01', '实例化编号', [], ['kyto/0.1/E00/T00'], 'b', 'koine/0.3/C00/T02'],
    ]);
    expect(rows.filter(r => (r.note ?? '').includes('UNMIGRATED_PAGES'))).toEqual([]);
    // The same on the code catalogue page (migrated in koine/0.3/C00/T04 batch 3).
    expect(scopeRows([entry, { ...code, src: { repo: 'casxi-build', path: 'plans/krepi-target-codes.md', sha: SHA, line: 22 } }]).map(r => r.field)).toEqual(['所挂条目']);
  });
});

describe('mentions by project (no 100) and the TSV (no 82, 84)', () => {
  it('counts the mentions of each project\'s entries, with the project\'s name and without', () => {
    const items = [{ id: 'scope:krepi:内存对象 v2', name: '内存对象 v2', project: 'krepi' }, { id: 'scope:kyto:外壳首版', name: '外壳首版', project: 'kyto' }] as ScopeItem[];
    const shards = { a: { 'docs/x.md': 'krepi「内存对象 v2」与「内存对象 v2」；kyto 目标全集「外壳首版」\n「外壳首版」' } };
    expect(mentionCounts(shards, items)).toEqual([
      'krepi  mentions 2 (with the project\'s name 1, without 1) of 1 entries',
      'kyto   mentions 2 (with the project\'s name 1, without 1) of 1 entries',
    ]);
  });

  it('writes the columns of the start record in the data files\' dialect, and counts by source and project', () => {
    const rows: DiffRow[] = [
      { source: 'record', project: 'koine', location: 'p.md:3', subject: 'p.md', field: 'resolves', inferred: ['DD-1', 'a;b'], class: 'b', task: 'koine/0.3/C00/T00', note: 'x\ty' },
      { source: 'scope', project: 'krepi', location: 'q.md:1', subject: '-', field: '状态', inferred: [], value: ['已实例化'], class: 'a', note: '' },
    ];
    const tsv = diffListTsv(rows);
    expect(tsv.split('\n')[0]).toBe(DIFF_LIST_COLUMNS.join('\t'));
    expect(tsv.split('\n')[1]).toBe('record\tkoine\tp.md:3\tp.md\tresolves\tDD-1;a\\;b\t-\tb\tkoine/0.3/C00/T00\tx\\ty');
    const { table, problems } = readTsv(tsv, undefined, new Set(['inferred', 'value']));
    expect(problems).toEqual([]);
    expect(table.rows).toHaveLength(2);
    expect(tsv.split('\n')[2]).toBe('scope\tkrepi\tq.md:1\t\\-\t状态\t-\t已实例化\ta\t-\t-');
    expect(diffListCounts(rows)).toEqual(['rows 2: a 1, b 1, c 0', 'by source:', '  record     a 0, b 1, c 0, total 1', '  scope      a 1, b 0, c 0, total 1',
      'by project:', '  koine      a 0, b 1, c 0, total 1', '  krepi      a 1, b 0, c 0, total 1']);
  });
});

describe('npm run sync -- --diff-list (no 82, 84)', () => {
  it('writes the list of the commit read and leaves the bundle as it is; a file in no directory is a usage error', { timeout: 120_000 }, async () => {
    const tmp = tempDir('diff-list');
    const path = `${H}/kalyx/2026-11-20-f00-t00-batch1.md`;
    const record = '---\nkind: batch\ndate: 2026-11-20\ntask: kalyx/0.2/F00/T00\nbatch: 1\n---\n\n本批勾选：D1\n\n# 批次记录：kalyx/0.2/F00/T00 批 1\n';
    const spies = (['log', 'warn', 'error'] as const).map(m => vi.spyOn(console, m).mockImplementation(() => undefined));
    try {
      const repo = join(tmp.dir, 'koine'), repos = join(tmp.dir, 'repos');
      const rev = sampleRepo(repo, { [path]: record });
      mkdirSync(repos);
      symlinkSync(repo, join(repos, BUILD), 'dir');
      const env = { ...process.env, CASXI_REPOS: repos, ATLAS_CACHE: 'off' };
      const run = (out: string, more: string[] = []) => sync(['--ref', `${BUILD}=${rev}`, '--out', join(tmp.dir, out, 'data'), ...more], env);
      const plain = await run('a');
      const list = join(tmp.dir, 'list.tsv');
      expect(await run('b', ['--diff-list', list])).toBe(plain);
      const core = (x: string) => {
        const c = JSON.parse(readFileSync(join(tmp.dir, x, 'data', 'core.json'), 'utf8')) as Record<string, unknown>;
        return [c.entities, c.edges, c.diagnostics];
      };
      expect(core('b')).toEqual(core('a'));
      const { table, problems } = readTsv(readFileSync(list, 'utf8'), undefined, new Set(['inferred', 'value']));
      expect(problems).toEqual([]);
      expect(table.header).toEqual([...DIFF_LIST_COLUMNS]);
      const row = table.rows.map(r => r.fields).find(f => f[3] === path && f[4] === 'criteria_checked');
      expect(row?.slice(0, 9)).toEqual(['record', 'kalyx', `${path}:6`, path, 'criteria_checked', 'D1', '-', 'a', 'koine/0.3/C00/T01']);
      expect(spies[0].mock.calls.map(c => String(c[0])).some(l => l.includes(`diff list (koine/0.3/A02/T00 D3) of casxi-build ${rev.slice(0, 7)} → ${list}:`))).toBe(true);
      expect(await run('c', ['--diff-list', join(tmp.dir, 'none', 'list.tsv')])).toBe(2);
      expect(String(spies[2].mock.calls.at(-1)?.[0])).toMatch(/--diff-list .*: not a file in a directory that exists/);
    } finally {
      for (const s of spies) s.mockRestore();
      tmp.remove();
    }
  });
});
