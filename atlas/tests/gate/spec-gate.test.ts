// The gate on tables and cells (extractor/spec-gate.ts, koine/0.3/A00/T02 D1) and its parts: the
// TSV dialect (extractor/lib/tsv.ts), the three cells (extractor/lib/three-cells.ts) and the ledger
// snapshots of the CI entry (ci/main.ts ledgerGate). The spec is tests/fixtures/spec-gate/metadata.md
// (koine's docs/governance/metadata.md as koine@593e2a72 has it, with T55–T61) and documents.md the
// same commit's; pages are written here, snapshots also by the export's own writer
// (ledger/export/tsv.ts). The mechanism runs on invented repositories with injected commit dates;
// the ledger on a repository whose origin/ledger is set by update-ref.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Entity } from '../../shared/model.ts';
import { ledgerGate } from '../../ci/main.ts';
import { createContext, parseCtx } from '../../extractor/lib/context.ts';
import {
  entryCodeProblems, isEntryRef, isPrerequisiteRef, landingProblems, landingVersions, prerequisiteProblems, readPrerequisites, readThreeCellWords,
  type Relation,
} from '../../extractor/lib/three-cells.ts';
import { badEscape, readTsv, tsvItems, tsvList, tsvValue } from '../../extractor/lib/tsv.ts';
import { tsvTable } from '../../ledger/export/tsv.ts';
import {
  budgetProblem, closedStage, columnLists, LEDGER_TABLES, pointerPage, rootTsvProblems, rulesFromTexts, snapshotProblems, snapshotTargets, SPEC_GATE_FROM, specGate,
  structureOnly, tableProblems, trackingEnumeration, typesOn, UNMIGRATED_PAGES, type GateRules,
} from '../../extractor/spec-gate.ts';
import { laDay } from '../../extractor/timeline.ts';
import { parseMd } from '../../parse/md.ts';
import { commitFiles, git, initRepo, tempDir } from '../lib/temp-repo.ts';

const FIX = fileURLToPath(new URL('../fixtures/spec-gate/', import.meta.url));
const SPEC = readFileSync(join(FIX, 'metadata.md'), 'utf8');
const DOCS = readFileSync(join(FIX, 'documents.md'), 'utf8');
const README = [
  '# 进度总览', '', '## 已启动项目', '',
  '| Project | 工作状态 | 当前权威记录 |', '| --- | --- | --- |',
  '| casξ · koine | IN PROGRESS | [koine 0.3 状态](projects/koine-0.3.md) |',
  '| casξ · krepi | IN PROGRESS | [krepi 0.1 状态](projects/krepi-0.1.md) |', '',
].join('\n');
const ENTITIES = [
  { kind: 'task', id: 'koine/0.3/A00/T02', work: 'IN PROGRESS', project: 'koine' },
  { kind: 'task', id: 'koine/0.3/A00/T01', work: 'COMPLETE', project: 'koine' },
  { kind: 'task', id: 'koine/0.3/A00/T09', work: 'CANCELLED', project: 'koine' },
  { kind: 'milestone', id: 'koine/0.3/A00', project: 'koine' },
  { kind: 'version', id: 'koine/0.3', project: 'koine', version: '0.3' },
  { kind: 'version', id: 'koine/0.4', project: 'koine', version: '0.4' },
] as unknown as Entity[];
const pctx = parseCtx('0'.repeat(40));
const rules = (): GateRules => rulesFromTexts({ spec: SPEC, documents: DOCS, readme: README }, ENTITIES, pctx)!;
const show = (ps: { code: string; line: number; message: string }[]) => ps.map(p => `${p.line} ${p.code} ${p.message}`);
const page = (...lines: string[]) => [...lines, ''].join('\n');

describe('where the spec places its types', () => {
  const r = rules();

  it('reads the summary: path patterns, document categories, ledger files and the pre-migration headers', () => {
    expect(r.places.get('T02')!.patterns.map(p => p.source)).toEqual(['^plans\\/[a-z]+-\\d+\\.\\d+\\.md$', '^plans\\/[a-z]+-\\d+\\.\\d+-[a-z]\\d{2}\\.md$']);
    expect(r.places.get('T01')).toMatchObject({ patterns: [], category: 'stage-plan' });
    expect(r.places.get('T13')).toMatchObject({ patterns: [], category: 'status' });
    // T06's pattern is in a parenthetical (before the migration only kyto): the category places it.
    expect(r.places.get('T06')).toMatchObject({ patterns: [], category: 'stage-plan' });
    expect(r.places.get('T56')).toMatchObject({ patterns: [], ledgerFile: 'tasks.tsv' });
    expect(r.places.get('T61')?.ledgerFile).toBe('findings.tsv');
    expect(r.places.get('T04')!.preMigration).toEqual([['位次', 'Task ID', '线', '目标']]);
    expect(r.places.get('T16')!.preMigration).toEqual([['Project', '工作状态', '当前权威记录']]);
  });

  it('places types on pages, and not on records, ADRs or archived material', () => {
    expect(typesOn('plans/koine-0.3.md', r)).toEqual(expect.arrayContaining(['T01', 'T02', 'T04', 'T06']));
    expect(typesOn('progress/projects/koine-0.3.md', r)).toEqual(expect.arrayContaining(['T08', 'T09', 'T12', 'T13', 'T14', 'T54']));
    expect(typesOn('plans/kyto.md', r)).toContain('T18');
    expect(typesOn('docs/governance/metadata.md', r)).toEqual(expect.arrayContaining(['T19', 'T22', 'T27']));
    expect(typesOn('progress/history/koine/2026-12-05-x.md', r)).toEqual([]);
    expect(typesOn('docs/decisions/0081-koine-record-fields.md', r)).toEqual([]);
    expect(typesOn('archive/plans/archive/kyma-0.1.md', r)).toEqual([]);
  });

  it('knows the pages of closed stages from the overview, and that no page is left not yet migrated', () => {
    expect(closedStage('progress/projects/koine-0.2.md', r.currentStatus)).toBe(true);
    expect(closedStage('plans/koine-0.2.md', r.currentStatus)).toBe(true);
    expect(closedStage('plans/koine-0.3.md', r.currentStatus)).toBe(false);
    expect(closedStage('plans/krepi-0.1-f00.md', r.currentStatus)).toBe(false);
    expect(closedStage('plans/kalyx-0.1.md', r.currentStatus)).toBe(false); // no current page named for kalyx here
    expect(UNMIGRATED_PAGES.size).toBe(0);
    // koine/0.3/C00/T04 batch 2 migrated krepi's 0.1 plan page with its 19 milestone pages: no krepi 0.1 page is left.
    expect([...UNMIGRATED_PAGES.keys()].filter(p => p.startsWith('plans/krepi-0.1'))).toHaveLength(0);
    // koine/0.3/C00/T00 batch 2 migrated koine's plan page and the overview, batch 3 its target scope;
    // koine/0.3/C00/T01 batch 2 kalyx's 0.2 plan page, batch 3 its target scope; koine/0.3/C00/T02 batch 2
    // kyto's 0.1 plan page, batch 3 its target scope; koine/0.3/C00/T03 batch 2 removed kosmo's 0.1 plan page, not migrated (a closed stage),
    // batch 3 its target scope; koine/0.3/C00/T04 batch 2 krepi's 0.1 plan page and its 19 milestone pages, batch 3
    // its code catalogue page, batch 4 the target scope page and the 10 version pages: no page is left.
    expect(UNMIGRATED_PAGES.has('progress/README.md')).toBe(false);
    expect(UNMIGRATED_PAGES.has('plans/koine-0.3.md')).toBe(false);
    expect(UNMIGRATED_PAGES.has('plans/koine-target-scope.md')).toBe(false);
    expect(UNMIGRATED_PAGES.has('plans/kalyx-0.2.md')).toBe(false);
    expect(UNMIGRATED_PAGES.has('plans/kalyx-target-scope.md')).toBe(false);
    expect(UNMIGRATED_PAGES.has('plans/kyto-0.1.md')).toBe(false);
    expect(UNMIGRATED_PAGES.has('plans/kyto-target-scope.md')).toBe(false);
    expect(UNMIGRATED_PAGES.has('plans/kosmo-0.1.md')).toBe(false);
    expect(UNMIGRATED_PAGES.has('plans/kosmo-target-scope.md')).toBe(false);
    expect(UNMIGRATED_PAGES.has('plans/krepi-0.1.md')).toBe(false);
    expect(UNMIGRATED_PAGES.has('plans/krepi-target-codes.md')).toBe(false);
    expect(UNMIGRATED_PAGES.has('plans/krepi-target-scope.md')).toBe(false);
    for (const v of ['0.2', '0.3', '0.4', '0.5', '0.6', '0.7', '0.8', '0.9', '1.0', '1.1']) expect(UNMIGRATED_PAGES.has(`plans/krepi-target-v${v}.md`)).toBe(false);
    expect(UNMIGRATED_PAGES.has('progress/projects/koine-0.3.md')).toBe(false);
    // By page and type: migrated pages are judged in full, a listed page's other types too, closed stages by structure.
    expect(structureOnly('progress/README.md', 'T16', r.currentStatus)).toBe(false);
    expect(structureOnly('progress/README.md', 'T17', r.currentStatus)).toBe(false);
    expect(structureOnly('plans/koine-0.3.md', 'T04', r.currentStatus)).toBe(false);
    expect(structureOnly('plans/koine-target-scope.md', 'L03', r.currentStatus)).toBe(false);
    expect(structureOnly('plans/kalyx-0.2.md', 'T02', r.currentStatus)).toBe(false);
    for (const id of ['L05', 'L06', 'L08', 'L09']) expect(structureOnly('plans/kalyx-target-scope.md', id, r.currentStatus)).toBe(false);
    for (const id of ['L02', 'L07']) expect(structureOnly('plans/kosmo-target-scope.md', id, r.currentStatus)).toBe(false);
    expect(structureOnly('plans/kyto-0.1.md', 'T04', r.currentStatus)).toBe(false);
    expect(structureOnly('plans/kyto-0.1.md', 'T06', r.currentStatus)).toBe(false);
    for (const id of ['L04', 'L07', 'L11']) expect(structureOnly('plans/kyto-target-scope.md', id, r.currentStatus)).toBe(false);
    expect(structureOnly('plans/kosmo-0.1.md', 'T05', r.currentStatus)).toBe(false);
    expect(structureOnly('plans/krepi-0.1.md', 'T04', r.currentStatus)).toBe(false);
    expect(structureOnly('plans/krepi-0.1-f00.md', 'T02', r.currentStatus)).toBe(false);
    for (const id of ['T37', 'L01', 'L07']) expect(structureOnly('plans/krepi-target-codes.md', id, r.currentStatus)).toBe(false);
    for (const id of ['T36', 'L10']) expect(structureOnly('plans/krepi-target-scope.md', id, r.currentStatus)).toBe(false);
    for (const v of ['0.2', '0.3', '0.4', '0.5', '0.6', '0.7', '0.8', '0.9', '1.0', '1.1']) expect(structureOnly(`plans/krepi-target-v${v}.md`, 'L10', r.currentStatus)).toBe(false);
    // kosmo 0.1 is judged by header only as a closed stage, once the overview names kosmo 0.2 (it names no kosmo here).
    expect(structureOnly('plans/kosmo-0.1.md', 'T02', r.currentStatus)).toBe(false);
    expect(structureOnly('plans/kosmo-0.1.md', 'T02', new Set([...r.currentStatus, 'progress/projects/kosmo-0.2.md']))).toBe(true);
    expect(structureOnly('plans/koine-0.2.md', 'T05', r.currentStatus)).toBe(true);
  });

  it('splits a type whose row key names two columns into two tables (T27)', () => {
    expect(columnLists(r.spec.type('T27')!)).toEqual([['仓库键', '仓库', '用于'], ['项目键', '项目', '发现编号的前缀', '决定编号的字母', '主线字母', '代码的形状', '依赖可跨项目']]);
    expect(columnLists(r.spec.type('T26')!)).toEqual([['目录', '项目', '代码表']]);
  });

  it('is judged from its effective day, the day after batch 2 of koine/0.3/A00/T02 is expected to merge', () => {
    expect(SPEC_GATE_FROM).toBe('2026-12-08');
  });
});

const QUEUE = ['# p', '', '## 推进队列', '', '| 位次 | Task ID | 线 | 目标 |', '| --- | --- | --- | --- |', '| P0 | — | — | 实例化 |', '| 1 | `koine/0.3/A00/T01` | A1 | x |', '| 2 | `koine/0.3/A00/T02` | A1 | y | z |', ''].join('\n');

describe('tables: structure only (pages not yet migrated, closed stages)', () => {
  const r = rules();

  it('takes the variants written before the migration and judges no row: the cells per row are doc-table-width\'s', () => {
    // A row whose number of cells is not the header's is the error doc-table-width of extractor/sources/pages.ts on every
    // run (koine/0.3/A01/T02 batch 3; tests/pages/pages.test.ts), not reported by the gate again.
    expect(show(tableProblems('plans/koine-0.3.md', parseMd(QUEUE), r, true))).toEqual([]);
  });

  it('does not take a pre-migration header on a migrated page: a table in the section with its first column is reported', () => {
    expect(show(tableProblems('plans/koine-0.3.md', parseMd(QUEUE), r, false))).toEqual([
      "5 spec-table-header the table in 推进队列 is no T04 (阶段计划：推进队列): its header is not the type's columns or a variant",
    ]);
  });

  it('takes old headers of lib/legacy.ts on closed pages', () => {
    const page = ['# s', '', '## 发现登记', '', '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 |', '| --- | --- | --- | --- | --- | --- |', '| CD-01 | 2026-11-01 | OPEN | x | y | z |', ''].join('\n');
    expect(tableProblems('progress/projects/koine-0.2.md', parseMd(page), r, true)).toEqual([]);
  });
});

const STATUS = [
  '# koine 0.3', '', '## 任务', '',
  '| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |',
  '| koine/0.3/A00/T01 | COMPLETE | NOT RUN | x |',
  '| koine/0.3/A00/T02 | DONE | NOT RUN | x |',
  '| koine/0.3/A00/T07 | PLANNED | NOT RUN | x |', '',
  '## 活动位数', '', '| 活动位数 | 决定 | 日期 | ', '| --- | --- | --- |', '| 0 | — | 2026-12-32 |', '',
  '## 待负责人决定', '', '| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |', '| --- | --- | --- | --- |', '| OD-Q01 | a | b | c |', '',
  '### 已决定', '', '| 编号 | 决定日期 | 结论 | 记入 |', '| --- | --- | --- | --- |', '| OD-D257 | 2026-12-05 | x | [记录](../history/x.md) |', '| OD-D258 | 2026-12-05 | x | 同上 |', '| OD-D259 | 2026-12-05 |  | 自存 |', '',
  '## 发现登记', '', '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |', '| --- | --- | --- | --- | --- | --- | --- |',
  '| DD-212 | 2026-12-05 | OPEN | x | （中）y | z | `koine/0.3/A00/T02` |', '| DD-213 | 2026-12-05 | RESOLVED | x | （中）y | z | koine/0.3/A00 |', '',
  '### 已处置', '', '| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |', '| --- | --- | --- | --- | --- | --- | --- |', '| DD-206 | 2026-12-05 | OPEN | x | y | z | — |', '',
].join('\n');

describe('tables: full', () => {
  const r = rules();

  it('judges required cells, value types and the type-specific readings on a current status page', () => {
    expect(show(tableProblems('progress/projects/koine-0.3.md', parseMd(STATUS), r, false))).toEqual([
      '7 spec-cell-constraint T09: koine/0.3/A00/T01 is COMPLETE with NOT RUN',
      '8 spec-cell-value T09: column 工作状态 (工作状态): "DONE" is not one of PLANNED, IN PROGRESS, BLOCKED, COMPLETE',
      '9 spec-cell-value T09: column ID (任务编号): koine/0.3/A00/T07 is not defined in a stage plan',
      '15 spec-cell-value T54: column 日期 (日期): "2026-12-32" is not a calendar day YYYY-MM-DD',
      '15 spec-cell-constraint T54: 活动位数 is 0',
      '21 spec-cell-value T12: column 编号 (决定编号): "OD-Q01" is not a decision number',
      '28 spec-cell-value T13: column 记入 (链接): “同上” is not read: write the value',
      '29 spec-cell-required T13: column 结论 is required and empty',
      '29 spec-cell-value T13: column 记入 (链接): no Markdown link',
      '36 spec-cell-value T14: column 承接任务 (编号列表): "koine/0.3/A00" is not backticked',
      '36 spec-cell-constraint T14: state RESOLVED outside the sub-table 已处置',
      '42 spec-cell-constraint T14: state OPEN in the sub-table 已处置',
    ]);
  });

  it('judges only the rows of the lines given, the whole table when its header line is given', () => {
    const doc = parseMd(STATUS);
    expect(show(tableProblems('progress/projects/koine-0.3.md', doc, r, false, new Set([8, 28]))).map(s => s.split(' ')[0])).toEqual(['8', '28']);
    expect(tableProblems('progress/projects/koine-0.3.md', doc, r, false, new Set([5])).map(p => p.line)).toEqual([7, 8, 9]);
  });

  it('reads “—” as none only where the spec writes it, the version table as the versions’ definition, key names as written', () => {
    const docs = ['# d', '', '## 类别表', '', '| 类别 | 名称 | 路径规则 | 不含 | 默认生命周期 |', '| --- | --- | --- | --- | --- |', '| `entry` | 入口页 | `README.md` | — | `active` |', '| `x` | x | — | — | `nope` |', ''].join('\n');
    expect(show(tableProblems('docs/governance/documents.md', parseMd(docs), r, false))).toEqual([
      '8 spec-cell-value T28: column 类别 (类别键): "x" is not a category key',
      '8 spec-cell-value T28: column 路径规则 (路径规则): “—” is not a value of 路径规则 in a required column',
      '8 spec-cell-value T28: column 默认生命周期 (生命周期): "nope" is not one of active, reference, legacy',
    ]);
    const versions = ['# k', '', '## 版本', '', '| 版本 | 主题 | 要点 | 配对与外部前提 | 计划与状态 |', '| --- | --- | --- | --- | --- |',
      '| 0.3 | a | b | — | [0.3](koine-0.3.md) |', '| 1.0 之后 | a | b | — | [x](x.md) |', '| 0.3 | a | b | — | [0.3](koine-0.3.md) |', ''].join('\n');
    expect(show(tableProblems('plans/koine.md', parseMd(versions), r, false))).toEqual(['7 spec-cell-constraint T18: version 0.3 is in the table twice', '9 spec-cell-constraint T18: version 0.3 is in the table twice']);
    // A changed row is judged against the rows that did not change.
    expect(show(tableProblems('plans/koine.md', parseMd(versions), r, false, new Set([9])))).toEqual(['9 spec-cell-constraint T18: version 0.3 is in the table twice']);
    const kinds = ['# m', '', '## 历史记录', '', '| `kind` | 记录 | 必填的键（`kind`、`date` 之外） | 另可用的键 | 模板 |', '| --- | --- | --- | --- | --- |',
      '| `plan-change` | x | — | — | — |', '| `Bad` | x | — | — | — |', ''].join('\n');
    expect(show(tableProblems('docs/governance/metadata.md', parseMd(kinds), r, false))).toEqual(['8 spec-cell-value T22: column kind (键名): "`Bad`" is not a backticked key name']);
  });

  it('reports a table with a type’s header outside the type’s section', () => {
    const page = ['# m', '', '## 别处', '', '| 键 | 值 |', '| --- | --- |', '| `a` | b |', ''].join('\n');
    expect(show(tableProblems('docs/governance/metadata.md', parseMd(page), r, false)).map(s => s.split(' ').slice(0, 2).join(' '))).toEqual(['5 spec-table-section']);
  });

  it('reads T27 as its two key tables, each key name once per table', () => {
    const keys = page('# m', '', '## 引用的写法', '', '### 仓库键表', '',
      '| 仓库键 | 仓库 | 用于 |', '| --- | --- | --- |', '| `koine` | `casxi-lab/koine` | — |', '| `casxi-build` | `erthoaers/casxi-build` | x |', '| `Bad` | x | — |', '| `koine` | y | — |', '',
      '### 项目键表', '', '| 项目键 | 项目 | 发现编号的前缀 | 决定编号的字母 | 主线字母 | 代码的形状 | 依赖可跨项目 |', '| --- | --- | --- | --- | --- | --- | --- |',
      '| `koine` | koine | `DD` | `D` | `G`、`C` | `[A-Z]{1}[0-9]{2}` | 否 |', '| `build` | 规则 | — | — | — | — | — |');
    expect(show(tableProblems('docs/governance/metadata.md', parseMd(keys), r, false))).toEqual([
      '9 spec-cell-constraint T27: key koine of column 仓库键 is in the table twice',
      '11 spec-cell-value T27: column 仓库键 (键名): "`Bad`" is not a backticked key name',
      '12 spec-cell-constraint T27: key koine of column 仓库键 is in the table twice',
    ]);
    // A changed row is judged against the rows that did not change.
    expect(show(tableProblems('docs/governance/metadata.md', parseMd(keys), r, false, new Set([12])))).toEqual(['12 spec-cell-constraint T27: key koine of column 仓库键 is in the table twice']);
  });

  it('judges the overview’s T17 in full, and its T16 since the migration left the constant: the old header is reported', () => {
    const overview = page('# 进度总览', '', '## 已启动项目', '', '| Project | 工作状态 | 当前权威记录 |', '| --- | --- | --- |', '| casξ · koine | DONE | x |', '',
      '## 跨项目阶段', '', '| 阶段 | 工作状态 | 验证结果 | 范围与证据入口 |', '| --- | --- | --- | --- |', '| R00 x | DONE | NOT RUN | x |');
    // koine/0.3/C00/T00 batch 2 removed progress/README.md from UNMIGRATED_PAGES: the variant written 迁移之前 is no longer taken.
    expect(show(tableProblems('progress/README.md', parseMd(overview), r))).toEqual([
      "5 spec-table-header the table in 已启动项目 is no T16 (进度总览：项目表): its header is not the type's columns or a variant",
      '13 spec-cell-value T17: column 工作状态 (工作状态): "DONE" is not one of PLANNED, IN PROGRESS, BLOCKED, COMPLETE',
    ]);
  });

  it('judges T16 after its migration: 见台账, PLANNED or IN PROGRESS in 进行, “—” elsewhere', () => {
    const overview = page('# 进度总览', '', '## 已启动项目', '', '| Project | 状态 | 工作状态 | 日期 | 继任 | 仓库 | 当前权威记录 |', '| --- | --- | --- | --- | --- | --- | --- |',
      '| casξ · koine | 进行 | 见台账 | 2026-11-17 | — | koine | [koine 0.3](projects/koine-0.3.md) |',
      '| casξ · krepi | 进行 | IN PROGRESS | 2026-11-03 | — | krepi | [krepi 0.1](projects/krepi-0.1.md) |',
      '| casξ · kyma | 归档 | — | 2026-11-08 | kyto | kyma | [x](x.md) |',
      '| casξ · kosmo | 进行 | COMPLETE | 2026-11-08 | — | kosmo | [x](x.md) |',
      '| casξ · kamp | 只建仓 | PLANNED | 2026-11-08 | — | kamp | [x](x.md) |',
      '| casξ · kalyx | 进行 | — | 2026-11-08 | — | kalyx | [x](x.md) |');
    // koine reads 台账 in the effectivity table, so its 见台账 is taken (koine/0.3/A05/T01, row 55: before it, any project's was).
    const tracking = page('# 跟踪约定', '', '## 台账生效表', '', '| 项目 | 阶段 | 状态 |', '| --- | --- | --- |', '| koine | 0.3 | 台账 |');
    const inLedger = rulesFromTexts({ spec: SPEC, documents: DOCS, readme: README, tracking }, ENTITIES, pctx)!;
    expect(show(tableProblems('progress/README.md', parseMd(overview), inLedger, false))).toEqual([
      '10 spec-cell-constraint T16: a project in 进行 has work state COMPLETE',
      '11 spec-cell-constraint T16: a project in 只建仓 has work state PLANNED, not —',
      '12 spec-cell-constraint T16: a project in 进行 has work state —',
    ]);
  });

  it('judges T02 after its migration: dependencies of the task’s project and the budget’s first clause', () => {
    const plan = page('# koine 0.3', '', '### koine/0.3/A00 门', '', '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |', '| --- | --- | --- | --- | --- | --- |',
      '| `koine/0.3/A00/T02` | x | `koine/0.3/A00/T01` | D1：x | — | M，≤2 个 `atlas/` 的 PR；用尽按 TS-07 停止 |',
      '| `koine/0.3/A00/T02` | x | `koine/0.3/A00/T01` | D1：x | — | S，1 PR（krepi；koine 的提案与 ADR 不计）；评审按级 1 |',
      '| `koine/0.3/A00/T02` | x | `koine/0.3/A00` | D1：x | — | S，1 批（只改 koine） |',
      '| `koine/0.3/A00/T02` | x | `koine/0.3/A00/T01` | D1：x | — | M；≤4 PR；评审按级 1 |',
      '| `koine/0.3/A00/T02` | x | `koine/0.3/A00/T01` | D1：x | — | L，≤5 个 `atlas/` 的 PR；用尽按 TS-07 停止 |',
      '| `koine/0.3/A00/T02` | x | `kyto/0.1/E00/T00` | D1：x | — | XL，1 PR |',
      '| `koine/0.3/A00/T02` | x | `koine/0.3/A00/T01` | D1：x | — | M，≤2 PR 与 1 批 |');
    expect(show(tableProblems('plans/koine-0.3.md', parseMd(plan), r, false))).toEqual([
      '10 spec-cell-constraint T02: 预算 "M" is not written <规模>，<上限> <单位> (规模 S、M、L; 单位 PR、批、atlas/ 的 PR)',
      '12 spec-cell-value T02: column 验收依赖 (编号列表): kyto/0.1/E00/T00 is not defined in a stage plan',
      '12 spec-cell-constraint T02: 验收依赖 kyto/0.1/E00/T00 is not of koine',
      '12 spec-cell-constraint T02: 预算 "XL，1 PR" is not written <规模>，<上限> <单位> (规模 S、M、L; 单位 PR、批、atlas/ 的 PR)',
      '13 spec-cell-constraint T02: 预算 "M，≤2 PR 与 1 批" is not written <规模>，<上限> <单位> (规模 S、M、L; 单位 PR、批、atlas/ 的 PR)',
    ]);
    expect(budgetProblem('S，1 PR（krepi；koine 的提案与 ADR 不计）；完整门', r.places.get('T02')!.rawNotes[5], r)).toBeUndefined();
  });

  it('takes the 15 budget cells of koine 0.3 written “≤N 个 `atlas/` 的 PR”, migrated as ADR-0079 decision 10 says', () => {
    // koine@35a993db:plans/koine-0.3.md:267–269, 279–282, 292, 293, 303, 304, 314, 324–326, the ； after the scale made ，.
    const cells = [
      'M；≤3 个 `atlas/` 的 PR（探测 PR 不计入）；用尽按 TS-07 停止', 'S；1 个 `atlas/` 的 PR（探测 PR 不计入）；用尽按 TS-07 停止',
      'M；≤2 个 `atlas/` 的 PR（探测 PR 不计入）；用尽按 TS-07 停止', 'M；≤3 个 `atlas/` 的 PR；用尽按 TS-07 停止', 'M；≤3 个 `atlas/` 的 PR；用尽按 TS-07 停止',
      'M；≤3 个 `atlas/` 的 PR；用尽按 TS-07 停止', 'M；≤3 个 `atlas/` 的 PR（探测 PR 与规则集的写入不计入）；用尽按 TS-07 停止', 'L；≤5 个 `atlas/` 的 PR；用尽按 TS-07 停止',
      'M；≤4 个 `atlas/` 的 PR；用尽按 TS-07 停止', 'M；≤3 个 `atlas/` 的 PR（探测 PR 不计入）；用尽按 TS-07 停止', 'M；≤4 个 `atlas/` 的 PR（探测 PR 不计入）；用尽按 TS-07 停止',
      'L；≤8 个 `atlas/` 的 PR（每个条目 1 个），不计入实例化预算；用尽按 TS-07 停止', 'L；≤5 个 `atlas/` 的 PR；用尽按 TS-07 停止',
      'M；≤3 个 `atlas/` 的 PR（探测 PR 不计入）；用尽按 TS-07 停止', 'M；≤3 个 `atlas/` 的 PR；用尽按 TS-07 停止',
    ];
    const plan = page('# koine 0.3', '', '### koine/0.3/A00 门', '', '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |', '| --- | --- | --- | --- | --- | --- |',
      ...cells.map(c => `| \`koine/0.3/A00/T02\` | x | \`koine/0.3/A00/T01\` | D1：x | — | ${c.replace('；', '，')} |`));
    expect(tableProblems('plans/koine-0.3.md', parseMd(plan), r, false)).toEqual([]);
    // As written before the migration, each is reported.
    const before = plan.replace(/\| ([SML])，/g, '| $1；');
    expect(tableProblems('plans/koine-0.3.md', parseMd(before), r, false)).toHaveLength(15);
  });

  it('judges T04’s ranks over every row, T05’s cancelled ids by shape and project', () => {
    const plan = page('# koine 0.3', '', '## 推进队列', '', '| 位次 | Task ID | 目标 |', '| --- | --- | --- |',
      '| 1 | `koine/0.3/A00/T01` | x |', '| 2 | `koine/0.3/A00/T02` | y | z |', '| 4 | `koine/0.3/A00/T02` | y |', '',
      '## 取消的任务', '', '| 取消的 ID | 取消日期 | 原范围 | 继任 |', '| --- | --- | --- | --- |',
      '| `koine/0.3/A00/T09` | 2026-12-01 | x | `koine/0.3/A00/T02` |', '| `koine/0.3/A00/T99` | 2026-12-01 | x | — |',
      '| `krepi/0.1/F00/T09` | 2026-12-01 | x | — |', '| `koine/0.3/A00` | 2026-12-01 | x | — |');
    // Row 8 has one cell too many: doc-table-width's (extractor/sources/pages.ts), its cells not judged here.
    expect(show(tableProblems('plans/koine-0.3.md', parseMd(plan), r, false))).toEqual([
      '9 spec-cell-constraint T04: rank 4 is not 3 (ranks run from 1 without gaps)',
      '17 spec-cell-value T05: column 取消的 ID (任务编号): krepi/0.1/F00/T09 is not a task of koine',
      '18 spec-cell-value T05: column 取消的 ID (任务编号): "koine/0.3/A00" is not a task id',
    ]);
  });

  it('takes “无逐个代码的表” in T26, the four special values of L01’s 所挂条目, and judges T37 and L09 counts', () => {
    const groups = page('# m', '', '## 研究、架构、治理与产品', '', '| 目录 | 项目 | 代码表 |', '| --- | --- | --- |',
      '| `docs/research/x/` | `krepi` | 无逐个代码的表 |', '| `docs/research/y/` | `kyto` | 无 |');
    expect(show(tableProblems('docs/governance/metadata.md', parseMd(groups), r, false))).toEqual(['8 spec-cell-value T26: column 代码表 (链接): no Markdown link']);
    const codes = page('# krepi 目标全集', '', '## 代码目录', '', '### KO 内核对象', '', '| 代码 | 名称 | 所挂条目 | 验证等级 | 落点 |', '| --- | --- | --- | --- | --- |',
      '| KO01 | n | 每版例行（x） | A3 | 0.2 |', '| KO02 | n | 不挂条目（x） | A3 | 0.2 |', '| KO03 | n | 写进 ADR-0052 决策 3 | A3 | 0.2 |', '| KO04 | n | 并入 KO01 | A3 | — |',
      '| KO05 | n | krepi「内存对象 v2」 | A3 | 0.2 |', '| KO06 | n | 某个条目 | A3 | 0.2 |', '',
      '## 代码清单', '', '| 版本 | 代码 | 个数 |', '| --- | --- | --- |', '| 0.2 | KO01、KO02、KO03 | 3 |', '| 0.3 | KO05 | 2 |');
    expect(show(tableProblems('plans/krepi-target-codes.md', parseMd(codes), r, false))).toEqual([
      '14 spec-cell-value L01: column 所挂条目 (条目引用): "某个条目" is not an entry reference',
      '21 spec-cell-constraint T37: 个数 2, 1 codes listed',
    ]);
    const whole = page('# kalyx', '', '### 整体落点', '', '| 版本 | 代码 | 个数 |', '| --- | --- | --- |', '| 0.3 | A01、A02（`kalyx/0.3/F01`） | 2 |', '| 0.4 | A03 | 3 |');
    expect(show(tableProblems('plans/kalyx-target-scope.md', parseMd(whole), r, false))).toEqual(['8 spec-cell-constraint L09: 个数 3, 1 codes listed']);
  });

  it('takes ADRs, decisions and, after 见, paths, links and pinned citations in a prerequisite cell', () => {
    const row = (pre: string) => `| 条目 | x | 本版：KO01。 | x | — | ${pre} | 未实例化 |`;
    const items = page('# krepi 0.2', '', '| 条目 | 内容 | 代码 | 覆盖需求 | 承接的旧任务 | 前提与待决定 | 状态 |', '| --- | --- | --- | --- | --- | --- | --- |',
      row('前提：ADR-0080 决策 3、OD-K18；见 [跟踪约定](tracking.md#工作状态与验证结果)'),
      row('见 `koine@60e34d26:docs/governance/metadata.md:633`、docs/governance/metadata.md#值类型、`plans/krepi.md:12–14`'),
      row('前提：krepi「见闻」；参见 别处，另见 别处'),
      row('前提：[跟踪约定](tracking.md)'),
      row('前提：决策 3；见 某处、../x.md'));
    expect(show(tableProblems('plans/krepi-target-v0.2.md', parseMd(items), r, false))).toEqual([
      '8 spec-cell-value L10: column 前提与待决定 (前提): "[跟踪约定](tracking.md)" after 前提： is no reference',
      '9 spec-cell-value L10: column 前提与待决定 (前提): "决策 3" after 前提： is no reference; "某处" after 见 is no reference; "../x.md" after 见 is no reference',
    ]);
    // DD-366: L10's pending clauses (krepi only), not kyto's 前提 (L07)
    const pending = page('# krepi 0.2', '', '| 条目 | 内容 | 代码 | 覆盖需求 | 承接的旧任务 | 前提与待决定 | 状态 |', '| --- | --- | --- | --- | --- | --- | --- |',
      row('前提：krepi「见闻」。0.2 实例化时问：首个中断配置'), row('前提：krepi「见闻」；0.2 实例化时问：首个中断配置'));
    expect(show(tableProblems('plans/krepi-target-v0.2.md', parseMd(pending), r, false))).toEqual([
      '5 spec-cell-value L10: column 前提与待决定 (前提): the pending clause "前提：krepi「见闻」。0.2 实例化时问：首个中断配置" writes 前提：: a pending clause names no relation (write the prerequisite in a clause of its own, separated by ；)',
    ]);
  });

  it('judges the bracket after a code of krepi’s entry table that starts as an id as instantiation ids (0.3’s DD-274)', () => {
    const row = (code: string) => `| 条目 | x | ${code} | x | — | — | 部分实例化 |`;
    const items = page('# krepi 0.2', '', '| 条目 | 内容 | 代码 | 覆盖需求 | 承接的旧任务 | 前提与待决定 | 状态 |', '| --- | --- | --- | --- | --- | --- | --- |',
      row('本版：KO01（`krepi/0.2/F01/T01–T03`、`krepi/0.3/F02`）、KO02（格式）〔表外〕。余部：0.3（KO03（`krepi/0.3/F02`）〔表外〕）'),
      row('本版：KO02（含 `krepi/0.2/F01` 的说明）'),
      row('本版：KO01（`krepi/0.2/F01`、格式）'),
      row('本版：KO01（`krepi/0.2/F1`）'),
      row('余部：0.3（KO03（`krepl/0.3/F02`））'));
    const note = (x: string) => `"${x}" in a code's parenthetical is no instantiation id (a bracket after a code that starts as an id holds instantiation ids only, separated by 、)`;
    expect(show(tableProblems('plans/krepi-target-v0.2.md', parseMd(items), r, false))).toEqual([
      `7 spec-cell-value L10: column 代码 (落点): ${note('格式')}`,
      `8 spec-cell-value L10: column 代码 (落点): ${note('krepi/0.2/F1')}`,
      `9 spec-cell-value L10: column 代码 (落点): ${note('krepl/0.3/F02')}`,
    ]);
  });

  it('takes ranges of milestones and a code’s part name before its ids, and reports ranges with both ends in full and ids in a part name (OD-D362, OD-D363)', () => {
    const row = (code: string) => `| 条目 | x | ${code} | x | — | — | 部分实例化 |`;
    const items = page('# krepi 0.2', '', '| 条目 | 内容 | 代码 | 覆盖需求 | 承接的旧任务 | 前提与待决定 | 状态 |', '| --- | --- | --- | --- | --- | --- | --- |',
      row('本版：KO01（转授两种情形的复核）（`krepi/0.2/F01/T02`、`krepi/0.3/F00–F02`）〔表外〕、KO02（格式）'),
      row('本版：KO01（`krepi/0.2/F01`–`krepi/0.2/F03`）'),
      row('本版：KO01（格式、`krepi/0.2/F01`）'));
    expect(show(tableProblems('plans/krepi-target-v0.2.md', parseMd(items), r, false))).toEqual([
      '6 spec-cell-value L10: column 代码 (落点): "krepi/0.2/F01–krepi/0.2/F03" in a code\'s parenthetical is no instantiation id (a bracket after a code that starts as an id holds instantiation ids only, separated by 、)',
      '7 spec-cell-value L10: column 代码 (落点): "krepi/0.2/F01" in a code\'s part name starts as an instantiation id (a code\'s ids go in a bracket of their own after its part name: 代码（部分名）（编号）)',
    ]);
    // A landing cell: kalyx's split codes (L08), ENG-FORMAL's writing after and before its migration
    // (koine@2ceafd6e:plans/kalyx-target-scope.md:341).
    const split = page('# kalyx 目标全集', '', '### 拆分的代码', '', '| 代码 | 各部分的落点 |', '| --- | --- |',
      '| X1 | 0.2：照抄的门（`kalyx/0.2/V00–V03`）；0.3：A3 承接部分 |', '| X2 | 0.2：照抄的门（`kalyx/0.2/V00`–`kalyx/0.2/V03`） |');
    expect(show(tableProblems('plans/kalyx-target-scope.md', parseMd(split), r, false))).toEqual([
      '8 spec-cell-value L08: column 各部分的落点 (落点): "kalyx/0.2/V00–kalyx/0.2/V03" in a part\'s parenthetical is neither an instantiation id nor 前提： with a code or entry reference',
    ]);
  });

  it('reads the code catalogue’s landing as a subset of its split parts’ versions (krepi: without 〔表外〕 parts)', () => {
    const codes = page('# krepi 目标全集', '', '## 代码目录', '', '### KO 内核对象', '', '| 代码 | 名称 | 所挂条目 | 验证等级 | 落点 |', '| --- | --- | --- | --- | --- |',
      '| KO08 | n | krepi「线程」 | A3 | 0.2、0.7 |', '| KO25 | n | krepi「证明」 | A3 | 0.5、0.8 |', '| KO26 | n | krepi「证明」 | A3 | 0.3 |', '',
      '## 拆分的代码', '', '| 代码 | 名称 | 各部分的落点 |', '| --- | --- | --- |',
      '| KO08 | n | 0.2：a（krepi「线程」本版）；0.7：b（krepi「线程」余部） |',
      '| KO25 | n | 0.5：a（krepi「证明」先行；krepi「证明二」本版）；0.8：b（krepi「证明」余部）〔表外〕 |',
      '| KO26 | n | 0.2：a；0.4：b |');
    expect(show(tableProblems('plans/krepi-target-codes.md', parseMd(codes), r, false))).toEqual([
      '10 spec-cell-constraint L01: KO25 lands in 0.8 in the code catalogue (line 10), which no part not marked 〔表外〕 of its split row (line 18) lands in',
      '11 spec-cell-constraint L01: KO26 lands in 0.3 in the code catalogue (line 11), which no part not marked 〔表外〕 of its split row (line 19) lands in',
    ]);
    // Judged when the split row alone changes, at that row; not when neither row does.
    expect(show(tableProblems('plans/krepi-target-codes.md', parseMd(codes), r, false, new Set([19]))).map(s => s.split(' ').slice(0, 3).join(' '))).toEqual(['19 spec-cell-constraint L01:']);
    expect(tableProblems('plans/krepi-target-codes.md', parseMd(codes), r, false, new Set([17]))).toEqual([]);
    // Ranges and 起 are expanded; outside krepi a 〔表外〕 part counts.
    const kosmo = page('# kosmo 目标全集', '', '## 代码目录', '', '### S 显示', '', '| 代码 | 名称 | 落点 |', '| --- | --- | --- |', '| S01 | n | 0.3、0.5 |', '',
      '## 拆分的代码', '', '| 代码 | 名称 | 各部分的落点 |', '| --- | --- | --- |', '| S01 | n | 0.2–0.4：a；0.5 起：b |');
    expect(tableProblems('plans/kosmo-target-scope.md', parseMd(kosmo), r, false)).toEqual([]);
  });
});

describe('the three cells', () => {
  const projects = rules().spec.projectKeys.map(p => p.key);
  const w = readThreeCellWords(SPEC, projects)!;
  const code = (s: string) => /^[A-Z]\d{2}$/.test(s);
  const krepiCode = (s: string) => /^[A-Z]{2}\d{2}$/.test(s);

  it('reads the word lists of the section, and takes the project keys it is given', () => {
    expect(w.landingWords).toEqual(['浮动', '待定', '不排', '每版门', '规则', '不承接']);
    expect(w.lines).toEqual(['横握', '翻盖', '共用', '采集盒']);
    expect(w.positions).toEqual(['队首', '首个里程碑', '门冻结']);
    expect(w.relative).toEqual(['本版', '先行', '余部']);
    expect(w.segmentHeads).toEqual(['本版', '先行部分', '余部']);
    // The project keys are the spec's (lib/spec.ts), not a list of this module.
    expect(projects).toContain('kamp');
    expect(isEntryRef('kamp「仓库」', projects)).toBe(true);
    expect(isEntryRef('kamp「仓库」', ['krepi'])).toBe(false);
    expect(landingProblems('0.3：x（kamp/0.1/F00）', { ...w, projects: ['krepi'] }, code)[0]).toMatch(/parenthetical/);
    expect(landingProblems('0.3：x（kamp/0.1/F00）', w, code)).toEqual([]);
  });

  it('splits parts at ； outside brackets: krepi’s attached entries with their relative positions', () => {
    // koine@24c2e7c2:plans/krepi-target-codes.md:550 (KO25), with the project names the migration adds.
    const ko25 = '0.5：创建通路改写的证明（krepi「证明：内存、页表、设备与 DMA」先行；krepi「证明：二进制对应与发布声明」先行；krepi「证明：创建通路、调度调整与关机复位入口」本版）；0.7：解释器装载与推后余项的证明（krepi「证明：新内核入口」本版）';
    expect(landingProblems(ko25, w, krepiCode, { entryNotes: true })).toEqual([]);
    expect(landingProblems('0.3：x（krepi「A」本版；krepi「B」余部）〔表外〕；0.4：y（krepi/0.4/F00/T01）（krepi「A」先行）', w, krepiCode, { entryNotes: true })).toEqual([]);
    expect(landingProblems('0.2：x（krepi「A」）', w, krepiCode, { entryNotes: true })).toEqual([
      '"krepi「A」" in a part\'s attached entries is not an entry reference with a relative position (本版、先行、余部)',
    ]);
    // Outside krepi's split codes such a bracket is part of the part name.
    expect(landingProblems('0.2：x（krepi「A」）', w, krepiCode)).toEqual([]);
  });

  it('reads krepi’s entry table code cells by segments', () => {
    for (const ok of ['本版：KO02、KO03（部分名）。余部：0.3（KI05、KI15、KM03）；0.5（KS07）。', '本版：BP07、DV23（授权状态机与授权表的证明）、FV05。余部：0.3（DV23（寄存器与中断控制器站点的证明）〔表外〕）。',
      '浮动：BP12（翻盖载板的 overlay）、BP14。余部：1.1（BP14、QE24）。', '本版：PW11〔表外〕、PW12。先行部分：0.2（KO17）；0.3。', '待定：SL11、SL16', '—']) {
      expect(entryCodeProblems(ok, w, krepiCode)).toEqual([]);
    }
    expect(entryCodeProblems('后续：KO01。', w, krepiCode)[0]).toMatch(/does not start with a segment head/);
    expect(entryCodeProblems('本版 KO01', w, krepiCode)[0]).toMatch(/does not start with a segment head/);
    expect(entryCodeProblems('本版：KO1。', w, krepiCode)).toEqual(['"KO1" is not a code (maybe followed by its part name in brackets and 〔表外〕)']);
    expect(entryCodeProblems('余部：0.3 版（KO01）。', w, krepiCode)[0]).toMatch(/is no landing item/);
    expect(entryCodeProblems('本版：。', w, krepiCode)).toEqual(['segment "本版：" is empty']);
  });

  it('gives the versions a landing cell lands in', () => {
    const u = ['0.1', '0.2', '0.3', '0.4', '0.5'];
    expect([...landingVersions('0.2–0.4、0.5 队首', w, code, u)]).toEqual(['0.2', '0.3', '0.4', '0.5']);
    expect([...landingVersions('0.3 起', w, code, u)]).toEqual(['0.3', '0.4', '0.5']);
    expect([...landingVersions('0.2：a；0.4：b〔表外〕；浮动：c；1.0 之后：d', w, code, u, true)]).toEqual(['0.2', '1.0 之后']);
  });

  it('takes the landing items, parts and parentheticals the grammar writes', () => {
    for (const ok of ['0.3', '0.2–0.4', '1.0 之后', '0.3 起', '浮动', '0.3 队首', '并入 S09、A13', '0.3、0.4', '0.3、并入 S09', '—',
      '0.3：服务端（koine/0.3/A05/T00）；0.4：看板（前提：K01）', '横握 0.3：首版；翻盖 0.4：次版', '0.2：载板〔表外〕']) {
      expect(landingProblems(ok, w, code)).toEqual([]);
    }
    expect(landingProblems('0.3 版', w, code)).toHaveLength(1);
    expect(landingProblems('0.3：服务端（koine/0.3）', w, code)[0]).toMatch(/parenthetical/);
    expect(landingProblems('', w, code)).toEqual(['the landing cell is empty']);
  });

  it('DD-360: a part with a part name has a head of one item; a head of more is a problem, a range or several items without a name are not', () => {
    // koine/0.3/C00/T02 batch 3's cell before its review 1 (M1): kyto's line 共用 with two versions before the colon
    expect(landingProblems('共用 0.2、0.3：N11', w, code)).toEqual(['part "共用 0.2、0.3：N11" has a head of 2 items (0.2、0.3): a part\'s head is one item']);
    expect(landingProblems('0.2：甲；0.3、0.4：乙', w, code)).toEqual(['part "0.3、0.4：乙" has a head of 2 items (0.3、0.4): a part\'s head is one item']);
    // as merged: a range is one item; a head without a part name may be items; 并入 with its codes is one item
    for (const ok of ['共用 0.2–0.3：N11', '0.3、0.4', '横握 0.3：首版；翻盖 0.4：次版', '并入 S09、A13']) expect(landingProblems(ok, w, code)).toEqual([]);
  });

  it('reports a milestone or task id written in a part\'s name, and takes one that a bracket of the name only mentions (DD-322)', () => {
    const ids = (cell: string) => landingProblems(cell, w, code).map(p => /^"([^"]+)" is in the part name "/.exec(p)?.[1] ?? p);
    // koine's target scope as it was written before its migration: the ids after a word of the name, not at its start
    expect(landingProblems('0.1：规则 `koine/0.1/G00/T00`，执行 `koine/0.1/C00/T00`', w, code)).toEqual(['koine/0.1/G00/T00', 'koine/0.1/C00/T00'].map(x =>
      `"${x}" is in the part name "规则 koine/0.1/G00/T00，执行 koine/0.1/C00/T00": instantiation ids go in the bracket after the part name, separated by 、 (部分名（编号）); a bracket that only mentions ids joins them by 与`));
    expect(ids('0.1：koine/0.1/G00/T00 的规则')).toEqual(['koine/0.1/G00/T00']);
    expect(ids('0.2：看板；0.3：台账中的执行 koine/0.3/C01/T00–T04')).toEqual(['koine/0.3/C01/T00–T04']);
    // A bracket of ids that is not at the end of the part, or that starts with something else, is no note: its ids are lost too.
    for (const x of ['服务端（koine/0.1/G00）与代理', '服务端（koine/0.1/G00）（说明）', '服务端（格式、koine/0.1/G00）', '服务端（koine/0.1/G00（说明））与代理']) {
      expect(ids(`0.1：${x}`), x).toEqual(['koine/0.1/G00']);
    }
    // Two ids that a bracket mentions: after 、 the second reads as one of a list, and the message says to join them by 与.
    expect(ids('0.6：屏的格式（UD-66：kyto/0.1/E00/T03、kyto/0.1/E00/T04 选定时提前复核）')).toEqual(['kyto/0.1/E00/T04']);
    expect(ids('0.6：屏的格式（UD-66：kyto/0.1/E00/T03 与 kyto/0.1/E00/T04 选定时提前复核）')).toEqual([]);
    // The notes of a part and of a head; a bracket that mentions an id in its text (as kosmo's S07 does); a stage; a name 「…」.
    for (const ok of ['0.1：服务端（koine/0.1/G00/T00、koine/0.1/C00）', '0.1（koine/0.1/G00）：规则', '0.4：看板（前提：K01）', '0.1：服务端（说明）（koine/0.1/G00/T00–T02）',
      '0.6：翻盖产品屏的格式（UD-66：kyto/0.1/E00/T03 选定时提前复核）', '0.1：读 koine/0.3 的样例', '0.1：「koine/0.1/G00」一节']) {
      expect(ids(ok), ok).toEqual([]);
    }
  });

  it('takes the references of a prerequisite cell after 前提： and 见', () => {
    const isRef = (s: string) => /^koine\/0\.3\/[A-Z]\d{2}(?:\/T\d{2})?$/.test(s);
    expect(prerequisiteProblems('—', isRef, projects)).toEqual([]);
    expect(prerequisiteProblems('前提：koine/0.3/A00/T02、kyto「CM5 载板首版」；见 koine/0.3/A05', isRef, projects)).toEqual([]);
    // An entry name with 、 is one reference.
    expect(prerequisiteProblems('第一段：前提：krepi「线程、等待、上调与用户拷贝」、koine/0.3/A00/T02，其余照旧', isRef, projects)).toEqual([]);
    expect(prerequisiteProblems('前提：某件事', isRef, projects)).toEqual(['"某件事" after 前提： is no reference']);
    // 见 inside a word (可见, 意见) is no relation word.
    expect(prerequisiteProblems('前提：koine/0.3/A00/T02；收到调用时可见，靠次序保证；征询意见之后（见 koine/0.3/A05）再定', isRef, projects)).toEqual([]);
    // A relation word in a bracket reads up to the bracket's end.
    expect(prerequisiteProblems('两项（见 kyto「HIL 输入注入与显示采集」一栏）', isRef, projects)).toEqual([]);
    // Relation words are read outside names and code spans.
    expect(prerequisiteProblems('前提：krepi「见闻」', isRef, projects)).toEqual([]);
    expect(prerequisiteProblems('前提：koine/0.3/A00/T02；`见` 一字、`前提：` 二字不是关系词', isRef, projects)).toEqual([]);
    // The relation word goes with each reference.
    const seen: string[] = [];
    prerequisiteProblems('前提：a；见 b', (s, relation) => (seen.push(`${relation} ${s}`), true), projects);
    expect(seen).toEqual(['前提 a', '见 b']);
  });

  it('DD-366: a pending clause of krepi\'s 前提与待决定 writes no relation word; one that does is a problem, a clause of its own is not', () => {
    const isRef = (s: string) => /^koine\/0\.3\/[A-Z]\d{2}(?:\/T\d{2})?$/.test(s) || /^krepi「[^」]+」$/.test(s);
    // koine/0.3/C00/T04 batch 3's probe: the candidate of krepi-target-v0.2.md:54 with the pending clause joined to the prerequisite by 。
    const joined = '前提：krepi「设备权限、输入与显示」的 DMA 授权对象（同版）。0.2 实例化时问：首个中断配置（Q-061）';
    expect(prerequisiteProblems(joined, isRef, projects, { pending: true })).toEqual([
      `the pending clause "${joined}" writes 前提：: a pending clause names no relation (write the prerequisite in a clause of its own, separated by ；)`,
    ]);
    expect(prerequisiteProblems('0.2 实例化时问：首个中断配置（见 koine/0.3/A05）', isRef, projects, { pending: true })[0]).toMatch(/writes 见: a pending clause names no relation/);
    // The prerequisite in a clause of its own; a pending clause naming a reference without a relation word; other cells as before.
    for (const ok of [joined.replace('。', '；'), '前提：koine/0.3/A00/T02；0.2 实例化时问：krepi「文件系统」拆不拆', '要不要提问由 koine/0.3/A05 决定']) {
      expect(prerequisiteProblems(ok, isRef, projects, { pending: true })).toEqual([]);
    }
    expect(prerequisiteProblems(joined, isRef, projects)).toEqual([]);
  });

  describe('the examples of a prerequisite cell in koine\'s own docs/governance/metadata.md (DD-359)', () => {
    const live = readFileSync(new URL('../../../docs/governance/metadata.md', import.meta.url), 'utf8');
    const { spec } = rulesFromTexts({ spec: live, documents: DOCS, readme: README }, ENTITIES, pctx)!;
    const keys = spec.projectKeys.map(p => p.key);
    // pending: krepi's 前提与待决定 (L10); without it kyto's 前提 (L11).
    const problems = (cell: string, pending: boolean) => prerequisiteProblems(cell, (s: string, relation: Relation) => isPrerequisiteRef(s, relation, spec), keys, { pending });
    const relations = (cell: string, pending = false) =>
      readPrerequisites(cell, { words: spec.threeCells!, keys: spec, project: 'krepi', versions: [] }, { pending })?.map(c => c.refs.map(r => `${r.relation} ${r.ids.join('+')}`));

    it('pass the gate as they are written, in L10 and in L11', () => {
      const doc = parseMd(live);
      const rows = doc.tables(doc.section('三格的文法')).find(t => t.headers[0]?.trim() === '情形')?.rows ?? [];
      expect(rows.length).toBeGreaterThanOrEqual(6);
      for (const row of rows) {
        const [situation, cell] = row.cells;
        for (const pending of [false, true]) expect(problems(cell, pending), `${situation}, pending ${pending}`).toEqual([]);
        // Each is read, too: a reference with its relation, or a mention where the row says 参见.
        expect(relations(cell, true)?.flat().some(x => /^(?:前提|见|反向) \S/.test(x)), situation).toBe(!cell.includes('参见'));
      }
    });

    it('stand for writings the gate reports, or takes and reads as less than they say', () => {
      for (const bad of ['两族的形态 ADR（前提：横握 `kyto/0.1/M00/T01`，翻盖 `kyto/0.1/M00/T02`）', '两族的形态 ADR（横握 前提：`kyto/0.1/M00/T01`、翻盖 前提：`kyto/0.1/M00/T02`）',
        '前提：`krepi/0.1/F01/T04` 的连接方式 ADR', '首次启动之前写一次（见本行内容格）', '规格测试的记录（前提：`krepi/0.1/V01–V03`）']) {
        expect(problems(bad, false), bad).not.toEqual([]);
      }
      const joined = '前提：krepi「甲条目」的授权对象，0.2 实例化时问：首个中断配置';
      expect([problems(joined, false).length, problems(joined, true).length]).toEqual([0, 1]);
      expect(relations('前提：krepi 0.4「甲条目」与 krepi 0.6「丙条目」')).toEqual([['前提 scope:krepi:甲条目']]);
      expect(relations('是 krepi「甲条目」的前提；以 krepi「乙条目」为前提；依赖 krepi「丙条目」')).toEqual([
        ['提及 scope:krepi:甲条目'], ['提及 scope:krepi:乙条目'], ['提及 scope:krepi:丙条目'],
      ]);
    });
  });
});

describe('the TSV dialect', () => {
  it('takes \\\\, \\t, \\n, \\r and \\; after pairing \\\\, and \\- only as a whole field or list item', () => {
    expect([badEscape('a\\\\.b'), badEscape('a\\tb'), badEscape('\\-'), badEscape('a\\-b'), badEscape('\\d+'), badEscape('end\\')]).toEqual([undefined, undefined, undefined, '\\-', '\\d', '\\ at the end']);
    expect([badEscape('KD-07;\\-'), badEscape('KD-07;\\-', true), badEscape('a\\-;b', true)]).toEqual(['\\-', undefined, '\\-']);
    expect([tsvValue('-'), tsvValue('\\-'), tsvValue('a\\tb')]).toEqual([undefined, '-', 'a\tb']);
    expect(tsvList('a;b\\;c')).toEqual(['a', 'b;c']);
    // The items are split after the \\ pairs: `a\\;b` is `a\` and `b`, `a\\\;b` one item `a\;b`.
    expect(tsvItems('a\\\\;b')).toEqual(['a\\\\', 'b']);
    expect(tsvList('a\\\\;b')).toEqual(['a\\', 'b']);
    expect(tsvList('a\\\\\\;b')).toEqual(['a\\;b']);
    expect(tsvList('-')).toEqual([]);
  });

  it('reports the header, blank lines, field counts, empty fields and the ends of lines', () => {
    const { problems } = readTsv('﻿a\tB\n1\t2\n\n3\n4\t\n5\t6', undefined);
    expect(problems.map(p => `${p.line} ${p.problem}`)).toEqual([
      '1 the file starts with a byte order mark', '0 the file does not end with LF', '1 header "B" is not ASCII snake_case',
      '3 blank line', '4 1 fields, the header has 2', '5 field B is empty (an empty value is written -)',
    ]);
    expect(readTsv('a\tb\n1\t\\x\n2\t\\y\n', new Set([3])).problems.map(p => p.line)).toEqual([3]);
    // A CR is a problem of its line: of the header always, of a data row when the row is judged.
    const cr = 'a\tb\r\n1\t2\r\n3\t4\n';
    expect(readTsv(cr, undefined).problems.filter(p => /CR/.test(p.problem)).map(p => `${p.line} ${p.problem}`)).toEqual([
      '1 the line has a CR (lines end with LF only)', '2 the line has a CR (lines end with LF only)',
    ]);
    expect(readTsv('a\tb\n1\t2\r\n3\t4\n', new Set([3])).problems).toEqual([]);
  });

  it('judges the root TSVs by the type’s columns and value types', () => {
    const r = rules();
    const ok = 'code\tsource\tmessage\tfinding\tdate\nrepo-missing\t-\tm\tDD-01\t2026-12-01\n';
    expect(rootTsvProblems('T41', ok, r)).toEqual([]);
    const bad = 'code\tsource\tmessage\tfinding\tdate\nrepo-missing\t-\tm\tXX-1\t2026-13-01\n';
    expect(show(rootTsvProblems('T41', bad, r))).toEqual([
      '2 spec-cell-value T41: column finding (发现编号): "XX-1" is not a finding number',
      '2 spec-cell-value T41: column date (日期): "2026-13-01" is not a calendar day YYYY-MM-DD',
    ]);
    expect(show(rootTsvProblems('T41', 'code\tsource\n', r))[0]).toMatch(/spec-table-header T41: the header is not code source message finding date/);
    expect(show(rootTsvProblems('T41', 'code\tsource\tmessage\tfinding\tdate\nrepo-missing\t\\q\tm\tDD-01\t2026-12-01\n', r))).toEqual([
      '2 spec-tsv-dialect T41: field source has the escape \\q, which the dialect does not know',
    ]);
  });

  it('leaves to the citation check what it reports of the known list on every run (T40)', () => {
    // extractor/sources/citations.ts reads citations-known.tsv on every run and reports its header, its fields and a byte
    // order mark (koine/0.3/A01/T02 batch 3; tests/citations/citations.test.ts); the gate keeps the end of the file and
    // the value types.
    const r = rules();
    const header = 'file\tcited\ttarget\tgroup\tdd\torigin\n';
    expect(rootTsvProblems('T40', `${header}README.md\tREADME.md:3\tREADME.md\tcurrent\t-\tg00-t02-d2\n`, r)).toEqual([]);
    expect(show(rootTsvProblems('T40', 'file\tcited\n\ufeffa\t\t\r\n\nb\\q\n', r))).toEqual([]);
    expect(show(rootTsvProblems('T40', `${header}README.md\tREADME.md:3\tREADME.md\tcurrent\t-\tg00-t02-d2`, r))).toEqual([
      '0 spec-tsv-dialect T40: the file does not end with LF',
    ]);
  });
});

// koine/0.3/A05/T01 batch 2 (D3, inventory rows 52–56): the gate by the effectivity table at the head read.
describe('projects in the ledger', () => {
  const TRACKING = (rows: string[]) => page('# 跟踪约定', '', '## 台账生效表', '', '| 项目 | 阶段 | 状态 |', '| --- | --- | --- |', ...rows);
  const withLedger = (rows: string[]) => rulesFromTexts({ spec: SPEC, documents: DOCS, readme: README, tracking: TRACKING(rows) }, ENTITIES, pctx)!;
  const ledger = withLedger(['| koine | 0.3 | 台账 |', '| krepi | 0.1 | 台账 |', '| kalyx | 0.2 | 影子 |']);

  it('reads the projects in 台账 with the stage of their row; none without the table or when it does not read', () => {
    expect([...ledger.ledger]).toEqual([['koine', '0.3'], ['krepi', '0.1']]);
    expect(rules().ledger.size).toBe(0);
    expect(withLedger(['| koine | 0.3 | 切换中 |']).ledger.size).toBe(0);
    expect(pointerPage('progress/projects/koine-0.3.md', ledger.ledger)).toBe(true);
    expect(pointerPage('progress/projects/krepi-0.1-f00.md', ledger.ledger)).toBe(true);
    expect(pointerPage('progress/projects/koine-0.2.md', ledger.ledger)).toBe(false);
    expect(pointerPage('progress/projects/kalyx-0.2.md', ledger.ledger)).toBe(false);
    expect(pointerPage('plans/koine-0.3.md', ledger.ledger)).toBe(false);
  });

  it('does not judge the status-row, decision and finding tables of a pointer page; T54 is judged as before (rows 52–54, 56)', () => {
    const shown = show(tableProblems('progress/projects/koine-0.3.md', parseMd(STATUS), ledger, false));
    expect(shown).toEqual(['15 spec-cell-value T54: column 日期 (日期): "2026-12-32" is not a calendar day YYYY-MM-DD', '15 spec-cell-constraint T54: 活动位数 is 0']);
    expect(LEDGER_TABLES).toEqual(['T08', 'T09', 'T12', 'T13', 'T14']);
    // A milestone table (T08) too (review 1 M1).
    const milestones = page('# koine 0.3', '', '## 里程碑', '', '| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |', '| koine/0.3/A00 | DONE | NOT RUN | x |');
    expect(tableProblems('progress/projects/koine-0.3.md', parseMd(milestones), ledger, false)).toEqual([]);
    expect(show(tableProblems('progress/projects/koine-0.3.md', parseMd(milestones), rules(), false))).toContain('7 spec-cell-value T08: column 工作状态 (工作状态): "DONE" is not one of PLANNED, IN PROGRESS, BLOCKED, COMPLETE');
    // Without the project in the ledger the same page is judged in full (the first test of “tables: full”).
    expect(tableProblems('progress/projects/koine-0.3.md', parseMd(STATUS), rules(), false)).toHaveLength(12);
  });

  it('skips krepi’s milestone pages too, and judges the pages of other stages and projects', () => {
    const milestone = page('# krepi 0.1 F00', '', '| ID | 工作状态 | 验证结果 | 说明 |', '| --- | --- | --- | --- |', '| krepi/0.1/F00/T01 | DONE | NOT RUN | x |');
    expect(tableProblems('progress/projects/krepi-0.1-f00.md', parseMd(milestone), ledger, false)).toEqual([]);
    expect(show(tableProblems('progress/projects/krepi-0.1-f00.md', parseMd(milestone), rules(), false))).toContain('5 spec-cell-value T09: column 工作状态 (工作状态): "DONE" is not one of PLANNED, IN PROGRESS, BLOCKED, COMPLETE');
    const other = STATUS.replace('# koine 0.3', '# kalyx 0.2');
    expect(tableProblems('progress/projects/kalyx-0.2.md', parseMd(other), ledger, false).some(p => p.message.startsWith('T09'))).toBe(true);
  });

  it('judges the exception sections’ tables on a pointer page (T11; row 56)', () => {
    const pointer = page('# krepi 0.1', '', '## 任务', '', '本节的内容在 atlas 台账。', '', '## 版本检查点', '', '| 版本（标签） | 标签 | 收据 |', '| --- | --- | --- |', '| v0.1 | 未打 | — |');
    expect(show(tableProblems('progress/projects/krepi-0.1.md', parseMd(pointer), ledger, false))).toEqual(['11 spec-cell-value T11: column 版本（标签） (标签): "v0.1" is not a tag v<x.y>.0 or v<x.y>.0-dev.<n>']);
  });

  it('takes 见台账 in T16 only on the row of a project in 台账 at the head (row 55)', () => {
    const overview = (koine: string, krepi: string) => page('# 进度总览', '', '## 已启动项目', '', '| Project | 状态 | 工作状态 | 日期 | 继任 | 仓库 | 当前权威记录 |', '| --- | --- | --- | --- | --- | --- | --- |',
      `| casξ · koine | 进行 | ${koine} | 2026-11-17 | — | koine | [koine 0.3](projects/koine-0.3.md) |`,
      `| casξ · krepi | 进行 | ${krepi} | 2026-11-03 | — | krepi | [krepi 0.1](projects/krepi-0.1.md) |`);
    const kalyxOnly = withLedger(['| kalyx | 0.2 | 台账 |']);
    expect(show(tableProblems('progress/README.md', parseMd(overview('见台账', 'IN PROGRESS')), kalyxOnly, false))).toEqual([
      `7 spec-cell-value T16: column 工作状态 (工作状态): "见台账" is written only for a project whose row of the effectivity table (T55) reads 台账; koine's does not`,
    ]);
    // A cutover writes 见台账 with the row 台账, a rollback IN PROGRESS with the row 已回退: both pass at their head.
    expect(tableProblems('progress/README.md', parseMd(overview('见台账', '见台账')), ledger, false)).toEqual([]);
    expect(tableProblems('progress/README.md', parseMd(overview('IN PROGRESS', 'IN PROGRESS')), withLedger(['| koine | 0.3 | 已回退 |']), false)).toEqual([]);
  });
});

describe('the two enumerations', () => {
  it('reads tracking.md’s values of a dimension', () => {
    const t = '| 维度 | 值 | 含义 |\n| --- | --- | --- |\n| 工作状态 | PLANNED / IN PROGRESS / BLOCKED / COMPLETE | x |\n';
    expect(trackingEnumeration(t, '工作状态')).toEqual(['PLANNED', 'IN PROGRESS', 'BLOCKED', 'COMPLETE']);
    expect(trackingEnumeration(t, '验证结果')).toBeUndefined();
  });
});

describe('ledger snapshots', () => {
  const r = rules();
  const TASKS = '`task`\t`work_state`\t`verdict`\t`start`\t`batch`\t`phase`\t`round`\t`wait`\t`wait_on`\t`until`\t`slot`\t`criteria_checked`\t`criteria_pending`\t`seq`\n'.replace(/`/g, '');
  const goodTasks = `${TASKS}koine/0.3/A00/T02\tIN PROGRESS\tNOT RUN\t生效\t1\t-\t-\t-\t-\t-\t是\tD1;D2\t-\t12\n`;
  const goodSlots = 'slots\tdecision\tdate\tseq\n4\t-\t2026-12-04\t-\n';
  const badSlots = 'slots\tdecision\tdate\tseq\nfour\tOD-X\t2026-12-04\t-\n';

  it('reads only the files of current stage directories', () => {
    const paths = ['snapshot/koine-0.3/tasks.tsv', 'snapshot/koine-0.3/slots.tsv', 'snapshot/koine-0.2/tasks.tsv', 'snapshot/koine-0.3/status.md', 'HEAD.json'];
    expect(snapshotTargets(paths, r.currentStatus, r.places)).toEqual([{ path: 'snapshot/koine-0.3/tasks.tsv', type: 'T56' }, { path: 'snapshot/koine-0.3/slots.tsv', type: 'T60' }]);
  });

  it('judges a snapshot by the dialect, the header and the value types, list items one by one', () => {
    expect(snapshotProblems('T56', goodTasks, r)).toEqual([]);
    expect(show(snapshotProblems('T60', badSlots, r))).toEqual([
      '2 ledger-snapshot-value T60: column slots (整数): "four" is not a non-negative integer',
      '2 ledger-snapshot-value T60: column decision (决定编号): "OD-X" is not a decision number',
    ]);
    expect(show(snapshotProblems('T60', 'slots\tdate\n4\t2026-12-04\n', r))[0]).toMatch(/ledger-snapshot-header/);
    expect(show(snapshotProblems('T60', 'slots\tdecision\tdate\tseq\n4\t\\x\t2026-12-04\t-\n', r))).toEqual([
      '2 ledger-snapshot-dialect T60: field decision has the escape \\x, which the dialect does not know',
      '2 ledger-snapshot-value T60: column decision (决定编号): "\\x" is not a decision number',
    ]);
  });

  // The columns of T56 and T61 as the export writes them (ledger/export/tsv.ts).
  const T56 = ['task', 'work_state', 'verdict', 'start', 'batch', 'phase', 'round', 'wait', 'wait_on', 'until', 'slot', 'criteria_checked', 'criteria_pending', 'seq'];
  const T61 = ['id', 'stage', 'date', 'severity', 'state', 'origin', 'assignees', 'to_project', 'to_id', 'from_id', 'pending', 'text', 'suggestion', 'seq'];
  const planned = (task: string) => [task, 'PLANNED', 'NOT RUN', '', null, null, null, null, null, null, '否', [], [], 0];

  it('takes a planned task without events as the export writes it: start is -, which T56 enumerates', () => {
    const text = tsvTable(T56, [['koine/0.3/A00/T02', 'IN PROGRESS', 'NOT RUN', '生效', 1, null, null, null, null, null, '是', ['D1'], [], 12], planned('koine/0.3/A00/T01')]);
    expect(text.split('\n')[2]).toBe('koine/0.3/A00/T01\tPLANNED\tNOT RUN\t-\t-\t-\t-\t-\t-\t-\t否\t-\t-\t0');
    expect(snapshotProblems('T56', text, r)).toEqual([]);
    // Another required column written - is still reported.
    expect(show(snapshotProblems('T56', text.replace('\tPLANNED\t', '\t-\t'), r))).toEqual(['3 ledger-snapshot-value T56: column work_state is required and empty']);
  });

  it('judges the ids of a snapshot by shape and project only, so a cancelled or renumbered task does not stop a pull request', () => {
    const text = tsvTable(T56, [planned('koine/0.3/A00/T09'), planned('koine/0.3/A00/T99'), planned('koine/0.3/A00'), planned('nope/0.3/A00/T01')]);
    expect(show(snapshotProblems('T56', text, r))).toEqual([
      '4 ledger-snapshot-value T56: column task (任务编号): "koine/0.3/A00" is not a task id',
      '5 ledger-snapshot-value T56: column task (任务编号): "nope/0.3/A00/T01" is not a task id',
    ]);
  });

  it('reads T61’s to_id as the export writes it: an item \\- is a finding not yet received', () => {
    const row = (toId: string[]) => ['DD-212', 'koine/0.3', '2026-12-05', '中', 'OPEN', 'x', ['koine/0.3/A00/T99'], ['kalyx', 'kosmo'], toId, null, null, 'y', null, 3];
    const text = tsvTable(T61, [row(['KD-07', '-']), row(['-', 'UD-74']), row(['KD-07', 'K-1'])]);
    expect(text.split('\n')[1]).toContain('\tKD-07;\\-\t');
    expect(show(snapshotProblems('T61', text, r))).toEqual(['4 ledger-snapshot-value T61: column to_id (发现编号): "K-1" is not a finding number']);
    // The bare - of the spec's 说明 cell is taken too.
    expect(snapshotProblems('T61', text.replace('KD-07;\\-', 'KD-07;-'), r)).toEqual(snapshotProblems('T61', text, r));
  });

  describe('in the CI entry, on a repository', () => {
    const tmp = tempDir('spec-gate-ledger');
    const repo = join(tmp.dir, 'koine');
    let rev = '';
    beforeAll(() => {
      initRepo(repo, 'https://github.com/casxi-lab/koine.git');
      rev = commitFiles(repo, { 'docs/governance/metadata.md': SPEC, 'docs/governance/documents.md': DOCS, 'progress/README.md': README }, 'main', '2026-12-10T12:00:00Z');
    });
    afterAll(() => tmp.remove());
    const now = new Date('2026-12-10T20:00:00Z');
    const setLedger = (files: Record<string, string>) => {
      git(repo, 'checkout', '--quiet', '--orphan', `ledger-${Object.keys(files).length}-${Math.random().toString(36).slice(2, 6)}`);
      git(repo, 'rm', '-rq', '--cached', '--ignore-unmatch', '.');
      const sha = commitFiles(repo, files, 'export', '2026-12-10T12:00:00Z');
      git(repo, 'update-ref', 'refs/remotes/origin/ledger', sha);
      git(repo, 'checkout', '--quiet', '-f', 'main');
    };

    it('is not judged before the day (SPEC_GATE_FROM by default), and without the branch says so in one info line', () => {
      const none = { lines: ['info: the ledger branch origin/ledger does not exist; its snapshots are not judged'], failed: false };
      // SPEC_GATE_FROM is a December day: its first second in Los Angeles (PST) is 08:00:00Z.
      const first = new Date(`${SPEC_GATE_FROM}T08:00:00Z`), before = new Date(first.getTime() - 1000);
      expect(ledgerGate(repo, rev, ENTITIES, process.env, { now: before })).toEqual({ lines: [`ledger snapshots: not judged before ${SPEC_GATE_FROM} (today ${laDay(before.getTime() / 1000)})`], failed: false });
      expect(ledgerGate(repo, rev, ENTITIES, process.env, { now: first })).toEqual(none);
      expect(ledgerGate(repo, rev, ENTITIES, process.env, { now, from: '2026-12-11' })).toEqual({ lines: ['ledger snapshots: not judged before 2026-12-11 (today 2026-12-10)'], failed: false });
      expect(ledgerGate(repo, rev, ENTITIES, process.env, { now, from: '2026-12-10' })).toEqual(none);
    });

    it('passes snapshots that follow the spec, with files missing and an old stage’s directory not read', () => {
      setLedger({ 'snapshot/koine-0.3/tasks.tsv': goodTasks, 'snapshot/koine-0.3/slots.tsv': goodSlots, 'snapshot/koine-0.2/slots.tsv': badSlots });
      const res = ledgerGate(repo, rev, ENTITIES, process.env, { now, from: '2026-12-10' });
      expect(res.failed).toBe(false);
      expect(res.lines[0]).toMatch(/: 2 file\(s\) of the current stages$/);
    });

    it('fails on a snapshot that does not', () => {
      setLedger({ 'snapshot/koine-0.3/slots.tsv': badSlots });
      const res = ledgerGate(repo, rev, ENTITIES, process.env, { now, from: '2026-12-10' });
      expect(res.failed).toBe(true);
      expect(res.lines.slice(1)).toEqual([
        'error: ledger-snapshot-value: T60: column slots (整数): "four" is not a non-negative integer (ledger:snapshot/koine-0.3/slots.tsv:2)',
        'error: ledger-snapshot-value: T60: column decision (决定编号): "OD-X" is not a decision number (ledger:snapshot/koine-0.3/slots.tsv:2)',
      ]);
    });
  });
});

describe('the mechanism, on an invented repository', () => {
  const tmp = tempDir('spec-gate');
  const root = join(tmp.dir, 'repos');
  const build = join(root, 'casxi-build');
  const FROM = '2026-12-10';
  let after = '', early = '', dayBefore = '', dayOf = '', enumSame = '', enumOther = '', inLedger = '';
  const cacheBefore = process.env.ATLAS_CACHE;
  const tracking = (work: string) => page('# 跟踪约定', '', '## 工作状态与验证结果', '', '| 维度 | 值 | 含义 |', '| --- | --- | --- |', `| 工作状态 | ${work} | x |`, '| 验证结果 | NOT RUN / PASS / FAILED / QUALIFIED | x |');
  const base = {
    'docs/governance/metadata.md': SPEC, 'docs/governance/documents.md': DOCS, 'progress/README.md': README, 'progress/projects/koine-0.3.md': STATUS.replace('| OD-D258 | 2026-12-05 | x | 同上 |\n', ''),
    'docs/governance/tracking.md': tracking('PLANNED / IN PROGRESS / BLOCKED / COMPLETE'),
  };

  beforeAll(() => {
    process.env.ATLAS_CACHE = 'off';
    initRepo(build, 'https://github.com/casxi-lab/koine.git');
    const first = commitFiles(build, base, 'before', '2026-12-10T08:00:00Z');
    const changed = { 'progress/projects/koine-0.3.md': base['progress/projects/koine-0.3.md'].replace('| OD-D257 | 2026-12-05 | x | [记录](../history/x.md) |', '| OD-D257 | 2026-12-05 | x | [记录](../history/x.md) |\n| OD-D260 | 2026-12-05 | y | 自存 |') };
    after = commitFiles(build, changed, 'after', '2026-12-10T08:00:00Z');
    git(build, 'checkout', '--quiet', '-b', 'early', first);
    early = commitFiles(build, changed, 'early', '2026-12-10T07:59:59Z');
    // SPEC_GATE_FROM is a December day: its first second in Los Angeles (PST) is 08:00:00Z.
    git(build, 'checkout', '--quiet', '-b', 'day-before', first);
    dayBefore = commitFiles(build, changed, 'day before', `${SPEC_GATE_FROM}T07:59:59Z`);
    git(build, 'checkout', '--quiet', '-b', 'day-of', first);
    dayOf = commitFiles(build, changed, 'day of', `${SPEC_GATE_FROM}T08:00:00Z`);
    git(build, 'checkout', '--quiet', '-b', 'enum-same', first);
    enumSame = commitFiles(build, { 'docs/governance/tracking.md': `${tracking('PLANNED / IN PROGRESS / BLOCKED / COMPLETE')}\n另一段。\n` }, 'enum same', '2026-12-10T08:00:00Z');
    git(build, 'checkout', '--quiet', '-b', 'enum-other', first);
    enumOther = commitFiles(build, { 'docs/governance/tracking.md': tracking('PLANNED / IN PROGRESS / COMPLETE') }, 'enum other', '2026-12-10T08:00:00Z');
    // The same change of the status page, with koine in 台账 in the effectivity table at the head (koine/0.3/A05/T01, row 52).
    git(build, 'checkout', '--quiet', '-b', 'in-ledger', first);
    inLedger = commitFiles(build, { ...changed, 'docs/governance/tracking.md': `${tracking('PLANNED / IN PROGRESS / BLOCKED / COMPLETE')}\n## 台账生效表\n\n| 项目 | 阶段 | 状态 |\n| --- | --- | --- |\n| koine | 0.3 | 台账 |\n` }, 'in the ledger', '2026-12-10T08:00:00Z');
    git(build, 'checkout', '--quiet', 'main');
  });

  afterAll(() => {
    if (cacheBefore === undefined) delete process.env.ATLAS_CACHE;
    else process.env.ATLAS_CACHE = cacheBefore;
    tmp.remove();
  });

  async function gate(rev: string, from?: string) {
    const opened = await createContext({ keys: ['casxi-build'], env: { CASXI_REPOS: root }, revs: { 'casxi-build': rev } });
    try {
      return await specGate(opened.ctx!, ENTITIES, from === undefined ? {} : { from });
    } finally {
      opened.close();
    }
  }

  it('judges the rows a commit adds or changes, not the rest of the page', async () => {
    const ds = await gate(after, FROM);
    expect(ds.map(d => `${d.src?.path}:${d.src?.line} ${d.code}`)).toEqual(['progress/projects/koine-0.3.md:28 spec-cell-value']);
    expect(ds[0].level).toBe('error');
  });

  it('reads the effectivity table at the head: a pointer page’s decision table is not judged', async () => {
    expect(await gate(inLedger, FROM)).toEqual([]);
  });

  it('judges nothing before the day; without one given, from SPEC_GATE_FROM', async () => {
    expect(await gate(early, FROM)).toEqual([]);
    expect(await gate(dayBefore)).toEqual([]);
    expect((await gate(dayOf)).map(d => `${d.src?.path}:${d.src?.line} ${d.code}`)).toEqual(['progress/projects/koine-0.3.md:28 spec-cell-value']);
  });

  it('compares the two enumerations when tracking.md changes: the same values pass, others are spec-enum-mismatch', async () => {
    expect(await gate(enumSame, FROM)).toEqual([]);
    const ds = await gate(enumOther, FROM);
    expect(ds.map(d => `${d.code} ${d.message}`)).toEqual([
      'spec-enum-mismatch 工作状态: docs/governance/metadata.md gives PLANNED, IN PROGRESS, BLOCKED, COMPLETE, docs/governance/tracking.md PLANNED, IN PROGRESS, COMPLETE',
    ]);
  });
});
