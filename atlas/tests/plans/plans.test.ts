// Fixtures (tests/fixtures/plans/) are copied from casxi-build at c7bdb98:
// - kalyx-0.1.md, kyto-0.1.md, progress-README.md, roadmap.md, capabilities.md: whole files
//   (plans/kalyx-0.1.md, plans/kyto-0.1.md, progress/README.md, plans/roadmap.md, docs/product/capabilities.md)
// - krepi-0.1-excerpt.md: plans/krepi-0.1.md lines 1–4, 81–89, 366–387 and 534–545 (V00 and 取消的任务)
// - kosmo-0.1-consumers.md: plans/kosmo-0.1.md lines 1–2 and 122–137 (跨项目时点与排序原则)
// - krepi.md, kalyx.md, kosmo.md, kyto.md: plans/<p>.md lines 1–4 plus the 阶段/版本 section
//   (krepi 59–69, kalyx 34–48, kosmo 115–131, kyto 36–43); the version tables of krepi.md, kalyx.md
//   and kyto.md have the 配对与外部前提 column added (cells "—"), so that their headers are the table
//   spec's (T18, docs/governance/metadata.md#表类型), which the reader takes a version table by
// - repositories-excerpt.md: docs/governance/repositories.md lines 1–38
// - interfaces-excerpt.md: docs/architecture/interfaces.md lines 1–47
// - kyto-target-scope-excerpt.md: plans/kyto-target-scope.md lines 1–38
// - krepi-target-scope-excerpt.md: plans/krepi-target-scope.md lines 1–4 and 276–304 (### 0.2)
// - kalyx-target-scope-excerpt.md: plans/kalyx-target-scope.md lines 1–4, 49–99 and 319–359
// - cas-target-scope-excerpt.md: plans/archive/cas-target-scope.md lines 1–2, 75–89 and 142–173
// - kosmo-target-scope-excerpt.md: plans/kosmo-target-scope.md lines 1–4, 74–119 and 687–700
// - kyma-0.1-archived.md: plans/archive/kyma-0.1.md (whole file)
// From casxi-build PR #460 at c528e89 (krepi's per-version pages and code catalogue, ADR-0052):
// - krepi-target-v0.2-excerpt.md: plans/krepi-target-v0.2.md line 1, the 条目 table header (44–45)
//   and its rows 线程、等待、上调与用户拷贝 and 文档服务与应用平台
// - krepi-target-codes-excerpt.md: plans/krepi-target-codes.md line 1, the KO, BP and QE domain
//   headings with the rows KO02, KO08, KO10, BP15 and QE21, the same rows of 拆分的代码, and a
//   代码清单 reduced to those codes
// - krepi-target-scope-flip-excerpt.md: plans/krepi-target-scope.md lines 322–323 and 326–328 (the
//   翻盖接入 HIL 之后的第一次实例化 table) under a written title and total

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Checkpoint, Criterion, Diagnostic, Edge, Entity, Milestone, Project, Stage, Task } from '../../shared/model.ts';
import { parseCtx } from '../../extractor/lib/context.ts';
import { parseMd } from '../../parse/md.ts';
import {
  krepiCodeParts, krepiCrossProject, parseCapabilities, parseCodeScope, parseInterfaces, parseKalyxScope, parseKrepiCodes, parseKrepiScope, parseKytoScope,
  parsePlans, parseProjectPlan, parseProjects, parseRelations, parseRoadmap, parseStagePlan, planPaths,
  scopeRelations, versionLabel, type PlanVersion,
} from '../../extractor/sources/plans.ts';
import { consumerTable, dedupeEdges } from '../../extractor/sources/plans-stage.ts';
import { cellReading } from '../../extractor/sources/plans-scope.ts';
import { labelAround, readBudget, splitCriteria, splitTop } from '../../extractor/sources/plans-util.ts';
import { SPEC_PAGE, tableSpec, withTableSpec } from '../../extractor/lib/spec.ts';
import { OldReading } from '../../extractor/old-reading/index.ts';
import { SPEC_PAGE_TEXT } from '../lib/spec-setup.ts';

const SHA = 'c7bdb985e364e31b0faf4fe334e566c271d4307e';
const ctx = parseCtx(SHA);
const fixture = (name: string) => readFileSync(new URL(`../fixtures/plans/${name}`, import.meta.url), 'utf8');
const kinds = (es: Edge[]) => es.reduce<Record<string, number>>((a, e) => ((a[`${e.kind}${e.structured ? '' : '~'}`] = (a[`${e.kind}${e.structured ? '' : '~'}`] ?? 0) + 1), a), {});
const has = (es: Edge[], from: string, to: string, kind: string) => es.some(e => e.from === from && e.to === to && e.kind === kind);
const uniqCodes = (ds: Diagnostic[]) => [...new Set(ds.map(d => d.code))].sort();

describe('cell helpers', () => {
  it('splits criteria at cell start, <br> and 。, in sequence only', () => {
    const raw = 'D1：三个仓库在 `casxi-lab` 下建立。D2：每个 README 用英文。<br>D3：引用“D2：”不算新判据。<br>• 子项<br>D4：V：无（不新增内核入口）。';
    const { parts, contiguous, lead } = splitCriteria(raw);
    expect(parts.map(p => p.key)).toEqual(['D1', 'D2', 'D3', 'D4']);
    expect(parts[0].text).toBe('三个仓库在 `casxi-lab` 下建立。');
    expect(parts[2].text).toBe('引用“D2：”不算新判据。<br>• 子项');
    expect(parts[3].text).toBe('V：无（不新增内核入口）。');
    expect(contiguous).toBe(true);
    expect(lead).toBe('');
    const pre = splitCriteria('按预留行规则执行。<br>D1：冻结触发提交。<br>D2：分类。');
    expect(pre.lead).toBe('按预留行规则执行。');
    expect(pre.parts.map(p => p.key)).toEqual(['D1', 'D2']);
  });

  it('reads a budget by its first clause: the scale, the limit and its unit, the text after the scale', () => {
    const [scales, units] = [['S', 'M', 'L'], ['PR', '批', 'atlas/ 的 PR']];
    const read = (raw: string, legacy = false) => {
      const { head, ...b } = readBudget(raw, scales, units, legacy);
      return b;
    };
    expect(read('M，≤4 PR（kyto）；超限按 TS-07 停止')).toEqual({ raw: 'M，≤4 PR（kyto）；超限按 TS-07 停止', size: 'M', prLimit: 4, prLimitText: '≤4 PR（kyto）' });
    // The number written without "≤", and another clause of the first clause after the composition.
    expect(read('S，1 PR（krepi；koine 的提案与 ADR 不计），ADR 与计划变更的 PR 不计')).toMatchObject({ size: 'S', prLimit: 1, prLimitText: '1 PR（krepi；koine 的提案与 ADR 不计）' });
    expect(read('L，≤6 `atlas/` 的 PR；用尽按 TS-07 停止')).toMatchObject({ size: 'L', prLimit: 6 });
    // 批 is a limit of its own: no PR cap (data-plans-7).
    expect(read('M，≤3 批（koine，每批 1 个 PR）')).toEqual({ raw: 'M，≤3 批（koine，每批 1 个 PR）', size: 'M', batchLimit: 3 });
    // Nothing is read from a cell not written so: another separator, a unit in words, a later clause, no scale.
    for (const raw of ['M；≤4 PR；用尽按 TS-07 停止', 'S，每仓 1 次初始推送，合计按 1 个 PR 计', 'M，≤2 批与≤1 个 casxi-atlas PR', '未定；≤3 PR', '未定']) expect(read(raw)).toEqual({ raw });
    // The plan of a closed stage or in history: "；" after the scale (lib/legacy.ts), and nothing else of the old wordings.
    expect(read('M；≤4 PR（kyto）；超限按 TS-07 停止', true)).toMatchObject({ size: 'M', prLimit: 4, prLimitText: '≤4 PR（kyto）' });
    expect(read('S；krepi 1 个 PR（casxi-build 的提案与 ADR 不计）', true)).toEqual({ raw: 'S；krepi 1 个 PR（casxi-build 的提案与 ADR 不计）' });
  });

  it('splits top-level clauses', () => {
    expect(splitTop('krepi 0.1 期间；kalyx `v0.1.0`', '；')).toEqual(['krepi 0.1 期间', 'kalyx `v0.1.0`']);
    expect(splitTop('锁定 kalyx 的标签提交（公开、MIT；R02 锁定为 `v0.1.0`）；开工时', '；')).toEqual(['锁定 kalyx 的标签提交（公开、MIT；R02 锁定为 `v0.1.0`）', '开工时']);
  });

  it('labels a mention by its sentence, without dangling brackets', () => {
    const raw = 'D1：开工时按规则锁定 kalyx 的标签提交（公开、MIT；R02 锁定为 `v0.1.0`）；开工时 kalyx 尚无标签。';
    const at = raw.indexOf('v0.1.0');
    expect(labelAround(raw, at, at + 6, 'v0.1.0')).toBe('R02 锁定为 v0.1.0');
  });

  it('reads version labels', () => {
    expect(versionLabel('kosmo', '编程与证明版（暂记 0.6，次序浮动）')).toEqual({ id: 'kosmo@0.6', version: '编程与证明版', floating: true });
    expect(versionLabel('kyto', '0.2 起')).toEqual({ id: 'kyto@0.2+', version: '0.2 起', floating: false });
    expect(versionLabel('kalyx', '1.0 之后')).toEqual({ id: 'kalyx@1.0+', version: '1.0 之后', floating: false });
    expect(versionLabel('krepi', '0.3')).toEqual({ id: 'krepi@0.3', version: '0.3', floating: false });
    expect(versionLabel('krepi', '未定')).toBeUndefined();
    // the words the rules write, not any that hold 浮动
    expect(versionLabel('kosmo', '编程与证明版（暂记 0.6）')).toEqual({ id: 'kosmo@0.6', version: '编程与证明版', floating: false });
    expect(versionLabel('kosmo', '编程与证明版（暂记 0.6，次序不再浮动）')).toBeUndefined();
  });
});

describe('what the text of a task row says of other tasks (0.3 A02/T01 item 20)', () => {
  const TASK = 'kyto/0.1/E00/T02';
  /** A plan of one task whose cells are `cells`, the ones not given "—" (and "D1：甲。" for 完成判据). */
  const read = (cells: { 交付物?: string; 验收依赖?: string; 完成判据?: string; 不含?: string; 成果?: string }) => parseStagePlan([
    '# kyto 0.1', '', '| ID | 成果 | 关闭条件 |', '| --- | --- | --- |', `| kyto/0.1/E00 | ${cells.成果 ?? '选型'} | 本节任务全部 COMPLETE |`, '',
    '### kyto/0.1/E00 选型', '', '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |', '| --- | --- | --- | --- | --- | --- |',
    `| ${TASK} | ${cells.交付物 ?? '交付'} | ${cells.验收依赖 ?? '—'} | ${cells.完成判据 ?? 'D1：甲。'} | ${cells.不含 ?? '—'} | M，≤3 PR |`, '',
  ].join('\n'), 'plans/kyto-0.1.md', ctx)!.edges.map(e => `${e.kind}${e.structured ? '' : '~'} ${e.from}→${e.to}`);

  it('is a reference by its column, whatever the words around it say: no prerequisite, no lock, no 承接', () => {
    for (const text of [
      '前提：`krepi/0.1/F01/T04` 的 ADR 已合入。', '以 `krepi/0.1/F01/T04` 的固定提交为判据级前提。', '等 `krepi/0.1/F01/T04` 的关闭记录合入。',
      '不等 `krepi/0.1/F01/T04`。', '本条作为 `krepi/0.1/F01/T04` 的判据级前提。', '采购授权转自 `krepi/0.1/F01/T04`，不按 TS-07 停止。',
    ]) {
      expect(read({ 完成判据: `D1：${text}` })).toEqual([`cross-ref~ ${TASK}→krepi/0.1/F01/T04`]);
      expect(read({ 交付物: text })).toEqual([`cross-ref~ ${TASK}→krepi/0.1/F01/T04`]);
    }
    expect(read({ 交付物: '承接 `krepi/0.1/F00/T04` 的 HIL 工具' })).toEqual([`cross-ref~ ${TASK}→krepi/0.1/F00/T04`]);
    expect(read({ 成果: '承接 `krepi/0.1/F00/T04` 的 HIL 工具' })).toEqual(['cross-ref~ kyto/0.1/E00→krepi/0.1/F00/T04']);
  });

  it('0.3\'s DD-396: a lock is a row of the prerequisite table (关系 锁定, T06), not a sentence of the row', () => {
    for (const text of ['开工时锁定 kalyx `v0.3.0`。', '锁定 kalyx 的标签提交（公开、MIT；R02 锁定为 `v0.1.0`）。']) expect(read({ 完成判据: `D1：${text}` })).toEqual([]);
  });

  it('不含 hands over what it names, of this project too', () => {
    expect(read({ 不含: '采购（`krepi/0.1/F01/T04`）；装配（`kyto/0.1/E00/T03`）' })).toEqual([
      `handoff ${TASK}→krepi/0.1/F01/T04`, `handoff ${TASK}→kyto/0.1/E00/T03`,
    ]);
  });
});

describe('stage plan: kalyx 0.1 (whole file)', () => {
  // The plan of a closed stage: the old writings of lib/legacy.ts too.
  const s = parseStagePlan(fixture('kalyx-0.1.md'), 'plans/kalyx-0.1.md', ctx, [], true)!;

  it('has the checker counts and no diagnostics', () => {
    expect(s.version).toBe('kalyx@0.1');
    expect(s.milestones.map(m => [m.id, m.title, m.tasks.length])).toEqual([
      ['kalyx/0.1/F00', '工程基座与 R02 向量', 4], ['kalyx/0.1/F01', '底层概念', 6], ['kalyx/0.1/F02', 'R02 切片', 5],
    ]);
    expect(s.tasks).toHaveLength(15);
    expect(s.cancelled).toHaveLength(0);
    expect(s.checkpoints.map(c => [c.id, c.tag, c.tasks.length, c.queueRange])).toEqual([['kalyx@v0.1.0', 'v0.1.0', 15, '#1–#15']]);
    expect(s.diagnostics).toEqual([]);
  });

  it('reads tasks: deps, note, criteria, budget, queue and checkpoint', () => {
    const t = s.tasks.find(x => x.id === 'kalyx/0.1/F00/T00')!;
    expect(t.deps).toEqual([]);
    expect(t.depsNote).toBe('ADR-0024 与本计划变更合入后开工');
    expect(t.budget).toMatchObject({ size: 'M', prLimit: 3 });
    expect(t.queue).toBe(1);
    expect(t.checkpoint).toBe('kalyx@v0.1.0');
    expect(t.title).toBe(t.queueLabel ? t.title : t.id);
    expect(t.criteria[0]).toBe('kalyx/0.1/F00/T00#D1');
    expect(s.tasks.reduce((a, x) => a + (x.budget.prLimit ?? 0), 0)).toBe(25);
    expect(s.edges.filter(e => e.kind === 'depends')).toHaveLength(17);
    expect(s.tasks.map(x => x.queue).sort((a, b) => a! - b!)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
    const crit = s.criteria.find(c => c.id === 'kalyx/0.1/F00/T00#D1')!;
    expect(crit).toMatchObject({ kind: 'criterion', task: 'kalyx/0.1/F00/T00', key: 'D1' });
    expect(crit.src).toEqual({ repo: 'casxi-build', path: 'plans/kalyx-0.1.md', sha: SHA, line: t.src!.line });
  });

  it('reads the milestone section parts', () => {
    const m = s.milestones[0];
    expect(m.outcome.length).toBeGreaterThan(0);
    expect(m.closeCondition).toMatch(/4 个任务/);
    expect(m.exitCondition).toBeDefined();
    expect(m.closesRequirements).toBeDefined();
    expect(m.intro).toBeDefined();
    expect(m.src).toMatchObject({ path: 'plans/kalyx-0.1.md', anchor: 'kalyx01f00-工程基座与-r02-向量' });
  });

  it('classifies cross-project mentions in task rows', () => {
    // D5 only cites krepi/0.1/F05/T01 D1 as the allow-list's source (data-plans-1 d): a reference, not a prerequisite.
    expect(has(s.edges, 'kalyx/0.1/F00/T00', 'krepi/0.1/F05/T01', 'cross-ref')).toBe(true);
    expect(s.edges.filter(e => e.kind === 'criterion-prereq')).toEqual([]);
    expect(has(s.edges, 'kalyx/0.1/F00/T00', 'krepi/0.1/F06/T01', 'handoff')).toBe(true);
    expect(has(s.edges, 'kalyx/0.1/F00/T00', 'krepi/0.1/F00/T02', 'cross-ref')).toBe(true);
    for (const e of s.edges.filter(x => !x.from.startsWith('kalyx/') || x.to.startsWith('krepi/'))) {
      expect(e.structured).toBe(e.kind === 'handoff');   // 不含 is a column of its own; the other cells mention
      expect(e.label!.length).toBeLessThanOrEqual(160);
    }
  });
});

describe('stage plan: kyto 0.1 (whole file)', () => {
  const s = parseStagePlan(fixture('kyto-0.1.md'), 'plans/kyto-0.1.md', ctx, [], true)!;

  it('has the checker counts, queue without P rows, and no diagnostics', () => {
    expect(s.milestones.map(m => m.id)).toEqual(['kyto/0.1/H00', 'kyto/0.1/H01', 'kyto/0.1/E00', 'kyto/0.1/M00']);
    expect(s.milestones.map(m => m.tasks.length)).toEqual([4, 2, 5, 3]);
    expect(s.tasks).toHaveLength(14);
    expect(s.checkpoints).toEqual([]);
    expect(s.tasks.find(t => t.id === 'kyto/0.1/H00/T00')).toMatchObject({ queue: 1, title: 'HIL 工具的工作区与基座（A0）' });
    expect(s.tasks.find(t => t.id === 'kyto/0.1/M00/T02')!.queue).toBe(14);
    expect(s.tasks.reduce((a, x) => a + (x.budget.prLimit ?? 0), 0)).toBe(36);
    expect(s.diagnostics).toEqual([]);
  });

  it('reads dependency notes and the H00 chain', () => {
    expect(s.tasks.find(t => t.id === 'kyto/0.1/E00/T00')!.depsNote).toBe('前提见 D5');
    expect(s.tasks.find(t => t.id === 'kyto/0.1/H00/T03')!.deps).toEqual(['kyto/0.1/H00/T02']);
    expect(s.edges.filter(e => e.kind === 'depends')).toHaveLength(5);
  });

  it('reads the criterion prerequisite table, inheriting 同上', () => {
    const table = s.edges.filter(e => e.kind === 'criterion-prereq');
    // The table only: the "前提：…" clauses of E00/T00 and T03 D5 are references of their rows.
    expect(table).toHaveLength(16);
    expect(table.every(e => e.structured)).toBe(true);
    for (const t of ['T00', 'T03']) expect(has(s.edges, `kyto/0.1/E00/${t}`, 'krepi/0.1/F01/T04', 'cross-ref')).toBe(true);
    expect(has(table, 'kyto/0.1/E00/T01#D5', 'krepi/0.1/F01/T04#D4', 'criterion-prereq')).toBe(true);   // 同上
    expect(has(table, 'kyto/0.1/E00/T01#D5', 'kyto/0.1/M00/T01#D4', 'criterion-prereq')).toBe(true);
    expect(has(table, 'kyto/0.1/E00/T02#D5', 'kyto/0.1/M00/T02#D4', 'criterion-prereq')).toBe(true);
    expect(has(table, 'kyto/0.1/M00/T02#D1', 'kyto/0.1/E00/T02#D4', 'criterion-prereq')).toBe(true);
    const cross = table.find(e => e.to === 'krepi/0.1/F01/T04#D4')!;
    expect(cross.label).toBe('krepi/0.1/F01/T04 的 ADR（其 D4）已合入（跨项目）');
  });

  it('reads what milestone 成果 and the cells of a row name as references', () => {
    expect(has(s.edges, 'kyto/0.1/H00', 'krepi/0.1/F00/T04', 'cross-ref')).toBe(true);
    expect(has(s.edges, 'kyto/0.1/E00/T02', 'krepi/0.1/F01/T05', 'cross-ref')).toBe(true);    // "不等 krepi/0.1/F01/T05"
    expect(s.edges.some(e => e.from === 'kyto/0.1/E00/T02#D5' && e.to === 'krepi/0.1/F01/T05')).toBe(false);
    // D2's "与 krepi/0.1/F01/T05 D1 六项…的对应" is a correspondence, and the row says 不等 that task (data-plans-1 b).
    expect(s.edges.some(e => e.from.startsWith('kyto/0.1/E00/T02') && e.to.startsWith('krepi/') && e.kind === 'criterion-prereq')).toBe(false);
  });

  it('reads no prerequisite from the text of a row', () => {
    // H00/T02 D2 says the purchase authorization was "转自 krepi/0.1/F00/T04" and D4 draws the boundary:
    // references, while krepi/0.1/F00/T04 is the one waiting on kyto/0.1/H00 (data-plans-1 a, coverage-8).
    expect(has(s.edges, 'kyto/0.1/H00/T02', 'krepi/0.1/F00/T04', 'cross-ref')).toBe(true);
    // E00 D2 "开工记录冻结时该任务的提案已合入的，按其候选核对" is a conditional input.
    expect(has(s.edges, 'kyto/0.1/E00/T00', 'krepi/0.1/F01/T04', 'cross-ref')).toBe(true);
    const prose = s.edges.filter(e => e.kind === 'criterion-prereq' && !e.structured);
    expect(prose).toEqual([]);
    for (const e of s.edges.filter(x => x.kind === 'cross-ref')) expect(e.label!.length).toBeGreaterThan(10);   // the sentence
  });
});

describe('stage plan: krepi 0.1 excerpt (V00 and cancelled tasks)', () => {
  const s = parseStagePlan(fixture('krepi-0.1-excerpt.md'), 'plans/krepi-0.1.md', ctx, [], true)!;

  it('reads cancelled tasks as CANCELLED tasks with their successors', () => {
    expect(s.cancelled.map(t => t.id)).toEqual(['krepi/0.1/V00/T01', 'krepi/0.1/V00/T02', 'krepi/0.1/V00/T03']);
    const c = s.cancelled[0];
    expect(c).toMatchObject({ work: 'CANCELLED', milestone: 'krepi/0.1/V00', title: '对象核心证明目标', cancelled: { day: '2026-11-03' } });
    expect(c.cancelled!.successor).toContain('`krepi/0.1/V02/T00`');
    expect(s.milestones[0].tasks).toHaveLength(9);
    expect(s.milestones[0].tasks).not.toContain('krepi/0.1/V00/T01');
  });

  it('keeps the text before D1 as criteriaLead (data-plans-4)', () => {
    const t = s.tasks.find(x => x.id === 'krepi/0.1/V00/T08')!;
    expect(t.criteriaLead).toMatch(/^按 krepi\.md 的预留行规则执行：发现登记中有归属本行、尚未处置的条目时，本行才可执行；/);
    expect(t.criteriaLead).toMatch(/以下各条都对每个已追加的条目计数。$/);
    expect(s.criteria.find(c => c.id === 'krepi/0.1/V00/T08#D1')!.text).toMatch(/^冻结触发提交/);
    expect(s.tasks.filter(x => x.criteriaLead).map(x => x.id)).toEqual(['krepi/0.1/V00/T08']);
  });

  it('reports drift instead of throwing', () => {
    // The excerpt has no queue and only V00: what the checks of sources/stages.ts judge (dependencies, the queue).
    expect(new Set(s.diagnostics.map(d => `${d.level}:${d.code}`))).toEqual(new Set(['info:plan-criteria-lead']));
    expect(s.diagnostics.find(d => d.code === 'plan-criteria-lead')!.src).toMatchObject({ path: 'plans/krepi-0.1.md' });
    expect(s.tasks.find(t => t.id === 'krepi/0.1/V00/T00')!.budget).toMatchObject({ size: 'L', prLimit: 9 });
  });
});

describe('kosmo consumer table', () => {
  const doc = parseMd(fixture('kosmo-0.1-consumers.md'));
  const t = doc.findTable({ headers: ['消费方', '0.1 的落点'] })!;
  const edges = consumerTable(t, 'kosmo', 'kosmo@0.1', 'plans/kosmo-0.1.md', ctx, []);

  // The table lists what kosmo owes each consumer and by when ("只复述", "不作 kyto 的判据", "非判据意见"),
  // not the consumers' prerequisites (data-plans-2): kosmo's landing task supplies the consumer.
  it('reads deliveries to consumers as supplies references, not as their prerequisites', () => {
    expect(has(edges, 'kosmo/0.1/F04/T02', 'krepi/0.1/F01/T03', 'cross-ref')).toBe(true);
    expect(has(edges, 'kosmo/0.1/F04/T02#D1', 'krepi/0.1/F01/T05', 'cross-ref')).toBe(true);
    expect(has(edges, 'kosmo/0.1/F04/T02#D3', 'kyto/0.1/E00/T04', 'cross-ref')).toBe(true);
    expect(has(edges, 'kosmo/0.1/F04/T00#D3', 'kalyx/0.2/F00/T01', 'cross-ref')).toBe(true);
    expect(has(edges, 'kosmo@0.1', 'krepi@0.1', 'cross-ref')).toBe(true);
    expect(has(edges, 'kosmo/0.1/F04/T03', 'krepi@0.2', 'cross-ref')).toBe(true);
    expect(edges).toHaveLength(14);
    expect(edges.every(e => e.structured && e.supplies && e.kind === 'cross-ref')).toBe(true);
    expect(edges.find(e => e.to === 'krepi/0.1/F06/T00')!.label).toBe('作业竞态规则（B38）；最迟：开工之前');
  });
});

describe('project plans: version tables', () => {
  const plan = (p: string) => parseProjectPlan(fixture(`${p}.md`), `plans/${p}.md`, ctx)!;
  const ver = (vs: PlanVersion[], id: string) => vs.find(v => v.id === id)!;

  it('krepi: 阶段 table with the R-stage column and gates', () => {
    const k = plan('krepi');
    expect(k.versions.map(v => [v.id, v.stages, v.instantiated, v.phase])).toEqual([
      ['krepi@0.1', ['R01', 'R03'], true, 'planned'], ['krepi@0.2', ['R04'], false, 'future'],
      ['krepi@0.3', ['R05', 'R06'], false, 'future'], ['krepi@0.4', [], false, 'future'], ['krepi@0.5', [], false, 'future'],
    ]);
    expect(ver(k.versions, 'krepi@0.1')).toMatchObject({ plan: 'plans/krepi-0.1.md', statusPage: 'progress/projects/krepi-0.1.md', theme: '地基、常驻系统与首个应用' });
    expect(ver(k.versions, 'krepi@0.1').gate).toMatch(/^R03 System 侧收据/);
    expect(k.edges).toEqual([]);
    expect(k.diagnostics).toEqual([]);
  });

  it('kalyx: the cells of 计划与状态 as written, 1.0 之后, R stages from the contents', () => {
    const k = plan('kalyx');
    expect(k.versions.map(v => v.id)).toEqual(['kalyx@0.1', 'kalyx@0.2', 'kalyx@0.3', 'kalyx@0.4', 'kalyx@0.5', 'kalyx@0.6', 'kalyx@0.7', 'kalyx@1.0', 'kalyx@1.0+']);
    expect(ver(k.versions, 'kalyx@1.0+')).toMatchObject({ version: '1.0 之后', instantiated: false, phase: 'future' });
    expect(ver(k.versions, 'kalyx@0.2')).toMatchObject({ instantiated: true, plan: 'plans/kalyx-0.2.md' });
    expect(ver(k.versions, 'kalyx@0.4').instantiated).toBe(false);
    expect(ver(k.versions, 'kalyx@0.3').planCell).toBe('[目标全集](kalyx-target-scope.md)，未实例化');
    expect(ver(k.versions, 'kalyx@0.6').planCell).toBe('同上');   // the page of the time; the gate asks for the link
    expect(ver(k.versions, 'kalyx@0.1').stages).toEqual(['R02']);
    expect(ver(k.versions, 'kalyx@0.3').stages).toEqual(['R03']);
  });

  // koine/0.3/A02/T01 batch 4: what a row links and names, whatever the words of its cells say (x16, x25, x26).
  const rows = (...cells: [version: string, relations: string, plan: string][]) => parseProjectPlan(['# koine', '', '## 版本', '',
    '| 版本 | 主题 | 要点 | 配对与外部前提 | 计划与状态 |', '| --- | --- | --- | --- | --- |', ...cells.map(([v, rel, p]) => `| ${v} | 主题 | 要点 | ${rel} | ${p} |`), ''].join('\n'), 'plans/koine.md', ctx)!;

  it('同上 in 计划与状态 takes nothing from the row above (x25)', () => {
    const k = rows(['0.1', '—', '[计划](koine-0.1.md)、[状态](../progress/projects/koine-0.1.md)'], ['0.2', '—', '同上']);
    expect(k.versions.map(v => [v.plan, v.statusPage, v.planCell])).toEqual([
      ['plans/koine-0.1.md', 'progress/projects/koine-0.1.md', '[计划](koine-0.1.md)、[状态](../progress/projects/koine-0.1.md)'], [undefined, undefined, '同上'],
    ]);
    expect(k.versions.map(v => v.instantiated)).toEqual([true, false]);
  });

  it('a version is instantiated when its row links a stage plan, whatever the cell says (x16)', () => {
    const k = rows(['0.1', '—', '[计划](koine-0.1.md)，未实例化'], ['0.2', '—', '已实例化']);
    expect(k.versions.map(v => [v.instantiated, v.phase, v.plan])).toEqual([[true, 'planned', 'plans/koine-0.1.md'], [false, 'future', undefined]]);
    expect(k.diagnostics.filter(d => d.level !== 'info')).toEqual([]);
  });

  it('a stage plan the version table does not link is reported (x16)', () => {
    const table = '# koine\n\n## 版本\n\n| 版本 | 主题 | 要点 | 配对与外部前提 | 计划与状态 |\n| --- | --- | --- | --- | --- |\n| 0.1 | 主题 | 要点 | — | 未实例化 |\n';
    const part = parsePlans({ 'plans/koine.md': table, 'plans/koine-0.1.md': '# koine 0.1\n' }, ctx);
    expect(part.diagnostics.filter(d => d.code === 'plan-version-state').map(d => d.message)).toEqual([
      'koine@0.1: plans/koine-0.1.md exists, and the version table of plans/koine.md does not link it',
    ]);
  });

  it('a clause of 配对与外部前提 that names a version is a relation, whatever the words around it say (x26)', () => {
    const k = rows(['0.1', '不依赖 krepi 0.1；不以 kosmo 0.2 的验收为前提；不等 kyto 0.1；与 kalyx 0.3 配对', '—']);
    expect(k.edges.map(e => [e.kind, e.to])).toEqual([['version-prereq', 'krepi@0.1'], ['version-prereq', 'kosmo@0.2'], ['version-prereq', 'kyto@0.1'], ['pairs', 'kalyx@0.3']]);
    expect(k.diagnostics.filter(d => d.level !== 'info')).toEqual([]);
  });

  it('kosmo: floating versions and the 配对与外部前提 column', () => {
    const k = plan('kosmo');
    expect(ver(k.versions, 'kosmo@0.6')).toMatchObject({ version: '编程与证明版', floating: true, title: 'kosmo 编程与证明版' });
    expect(ver(k.versions, 'kosmo@0.7')).toMatchObject({ version: '结构化数学版', floating: true });
    expect(ver(k.versions, 'kosmo@0.1').relationsCell).toBe('krepi 0.1 期间；kalyx `v0.1.0`');
    expect(kinds(k.edges)).toEqual({ 'version-prereq': 7, pairs: 5 });
    expect(has(k.edges, 'kosmo@0.1', 'krepi@0.1', 'version-prereq')).toBe(true);
    expect(has(k.edges, 'kosmo@0.1', 'kalyx@v0.1.0', 'version-prereq')).toBe(true);
    expect(has(k.edges, 'kosmo@0.3', 'kalyx@v0.3.0', 'version-prereq')).toBe(true);
    expect(has(k.edges, 'kosmo@0.7', 'kalyx@0.7', 'pairs')).toBe(true);
    // "不以 `krepi/0.1/F01/T04` 的 ADR 为实例化前提": the id counts; the page of today does not write such a clause.
    expect(has(k.edges, 'kosmo@0.2', 'krepi/0.1/F01/T04', 'version-prereq')).toBe(true);
    // Timing clauses place the version against another one; they are not prerequisites (data-plans-5).
    const timing = (from: string, to: string) => k.edges.find(e => e.from === from && e.to === to && e.kind === 'version-prereq')?.timing;
    expect(timing('kosmo@0.1', 'krepi@0.1')).toBe('during');    // krepi 0.1 期间
    expect(timing('kosmo@0.2', 'krepi@0.1')).toBe('late');      // krepi 0.1 后段
    expect(timing('kosmo@0.3', 'krepi@0.1')).toBe('late');
    expect(timing('kosmo@1.0', 'krepi@0.5')).toBe('around');    // krepi 0.5 门前后
    expect(timing('kosmo@0.1', 'kalyx@v0.1.0')).toBeUndefined();
    expect(timing('kosmo@0.3', 'kalyx@v0.3.0')).toBeUndefined(); // 门在 … 之后: a prerequisite
    expect(k.edges.filter(e => e.timing)).toHaveLength(4);
  });

  it('kyto: the open-ended 0.2 起 row', () => {
    const k = plan('kyto');
    expect(k.versions.map(v => [v.id, v.version, v.instantiated])).toEqual([['kyto@0.1', '0.1', true], ['kyto@0.2+', '0.2 起', false]]);
  });

  it('reads the relation grammar of docs/governance/metadata.md#计划与状态页的表', () => {
    const diags: Diagnostic[] = [];
    const edges = parseRelations('锁定 kalyx `v0.3.0`；与 kosmo 0.4 配对；前提：kyto「HIL 的 CM5 板型」；门在 kalyx `v0.3.0` 发布到 crates.io 之后；krepi 0.1 期间', 'krepi@0.2', 'krepi', 'plans/krepi.md', 64, ctx, diags);
    expect(edges.map(e => [e.kind, e.to, e.label])).toEqual([
      ['locks', 'kalyx@v0.3.0', '锁定 kalyx v0.3.0'],
      ['pairs', 'kosmo@0.4', '与 kosmo 0.4 配对'],
      ['version-prereq', 'scope:kyto:HIL 的 CM5 板型', '前提：kyto「HIL 的 CM5 板型」'],
      ['version-prereq', 'kalyx@v0.3.0', '门在 kalyx v0.3.0 发布到 crates.io 之后'],
    ]);
    expect(edges.every(e => e.structured && e.from === 'krepi@0.2' && e.src?.line === 64)).toBe(true);
    expect(diags.map(d => d.code)).toEqual(['plan-relation-unparsed']);   // own-project clause
  });
});

describe('projects', () => {
  const plans = ['krepi', 'kalyx', 'kosmo', 'kyto'].map(p => parseProjectPlan(fixture(`${p}.md`), `plans/${p}.md`, ctx)!);
  const facts = parseProjects(fixture('progress-README.md'), fixture('repositories-excerpt.md'), plans, ctx, [
    { key: 'casxi-build', owner: 'erthoaers', name: 'casxi-build', head: SHA, ref: 'origin/main', url: 'https://github.com/erthoaers/casxi-build' },
  ]);
  const p = (id: string) => facts.projects.find(x => x.id === id)!;

  it('lists every project with state, role and repository, in the order of the project key table', () => {
    expect(facts.projects.map(x => [x.id, x.state])).toEqual([
      ['build', 'active'], ['krepi', 'active'], ['kalyx', 'active'], ['kosmo', 'planned'], ['kyto', 'planned'],
      ['kamp', 'repo-only'], ['krino', 'repo-only'], ['kyklo', 'repo-only'], ['kyma', 'archived'],
      ['system', 'frozen'], ['cas', 'frozen'],
    ]);
    expect(p('krepi')).toMatchObject({ displayName: 'casξ · krepi', role: 'casξ 的操作系统', currentVersion: 'krepi@0.1', repo: { owner: 'casxi-lab', name: 'krepi' } });
    expect(facts.projects.filter(x => x.repo && 'visibility' in x.repo)).toEqual([]);   // 公开 and 私有 of 创建状态 are text
    expect(p('kalyx').currentVersion).toBe('kalyx@0.2');
    expect(p('kyto').versions).toEqual(['kyto@0.1', 'kyto@0.2+']);
    expect(p('kamp').repo).toEqual({ owner: 'casxi-lab', name: 'kamp' });
    expect(p('build')).toMatchObject({ displayName: 'casxi-build', role: '协调仓库', repo: { owner: 'erthoaers', name: 'casxi-build' } });
    expect(facts.diagnostics).toEqual([]);
  });

  it('the row of casxi-lab/koine (原 casxi-build) is koine\'s; build takes koine\'s row of the repository key table (x6, x11)', () => {
    // The table since the transfer (koine's docs/governance/repositories.md): the coordination
    // repository's row names koine and its former name, which is text.
    const repositories = fixture('repositories-excerpt.md').replace(
      '| `casxi-build` | 整体施工图、接口协调、阶段计划、进度与版本引用 | 文档链接、状态一致性、提交钩子 | 规划初始化 | 已建立，本地 |',
      '| `casxi-lab/koine`（原 `casxi-build`） | 整体施工图、接口协调、阶段计划、进度与版本引用 | 文档链接、状态一致性、提交钩子 | 规划初始化 | 已建立，私有；2026-11-17 由 `erthoaers/casxi-build` 转移并改名 |',
    );
    expect(repositories).not.toBe(fixture('repositories-excerpt.md'));
    const moved = parseProjects(fixture('progress-README.md'), repositories, plans, ctx, []);
    const build = moved.projects.find(x => x.id === 'build')!;
    expect(build).toMatchObject({ displayName: 'casxi-build', role: '协调仓库', state: 'active' });
    expect(build.repo).toEqual({ owner: 'casxi-lab', name: 'koine' });
    expect(build.src).toEqual(ctx.src(SPEC_PAGE, tableSpec()!.repoKeyLines.get('koine')));
    expect(SPEC_PAGE_TEXT.split('\n')[build.src!.line! - 1]).toMatch(/^\| `koine` \| `casxi-lab\/koine` \|/);
    const koine = moved.projects.find(x => x.id === 'koine')!;
    expect(koine).toMatchObject({ repo: { owner: 'casxi-lab', name: 'koine' }, src: { path: 'docs/governance/repositories.md' } });
    expect(moved.diagnostics).toEqual([]);
    // What the overview says of build is text, and a run of history reads the key table of another commit: no line of it.
    const silent = parseProjects(fixture('progress-README.md').replace('build 是协调仓库', 'build 另列'), repositories, plans, ctx, []);
    expect(silent.projects.find(x => x.id === 'build')).toEqual(build);
    const past = withTableSpec(tableSpec(), () => parseProjects(fixture('progress-README.md'), repositories, plans, ctx, []), true);
    expect(past.projects.find(x => x.id === 'build')).toEqual({ ...build, src: undefined });
  });

  it('a repository without a row takes its first key\'s of the overview\'s 仓库, whatever its delivery plan says (x12)', () => {
    const row = '| casξ · koine | 进行 | 见台账 | 2026-11-17 | — | koine、krepi | [koine 0.3 状态](projects/koine-0.3.md) |';
    const readme = `# 进度总览\n\n## 已启动的项目\n\n| Project | 状态 | 工作状态 | 日期 | 继任 | 仓库 | 当前权威记录 |\n| --- | --- | --- | --- | --- | --- | --- |\n${row}\n`;
    const text = (head: string) => `# koine 交付计划\n\n${head}\n\n## 版本\n\n| 版本 | 主题 | 要点 | 配对与外部前提 | 计划与状态 |\n| --- | --- | --- | --- | --- |\n| 0.3 | 主题 | 要点 | — | [计划](koine-0.3.md) |\n`;
    const read = (head: string) => {
      const plan = parseProjectPlan(text(head), 'plans/koine.md', ctx)!;
      return { said: plan.diagnostics, ...parseProjects(readme, undefined, [plan], ctx, []) };
    };
    for (const head of ['说明。', '项目键 `krepi`，显示名 `别名`，实现仓库 `别处/别库`。']) {
      const r = read(head);
      expect(r.projects.find(x => x.id === 'koine')).toMatchObject({ displayName: 'casξ · koine', repo: { owner: 'casxi-lab', name: 'koine' }, repos: ['koine', 'krepi'], versions: ['koine@0.3'] });
      expect(r.said).toEqual([]);
    }
  });

  it('the role is the first clause of 是什么, up to its first ，, ： or ； (x21)', () => {
    const roles = ['已停用的产品名，原为电气设计；不再分配', '文档治理与工具，也是项目管理的专用仓库', '绘图，取自 καμπύλη', '桌面环境：显示协议', '几何；构造'].map(what =>
      parseProjects(undefined, `# 仓库\n\n| 产品名 | 是什么 | 仓库 | 登记方式 |\n| --- | --- | --- | --- |\n| krepi | ${what} | \`casxi-lab/krepi\` | 建仓 |\n`, [], ctx, []).projects.find(x => x.id === 'krepi')?.role);
    expect(roles).toEqual(['已停用的产品名', '文档治理与工具', '绘图', '桌面环境', '几何']);
  });

  it('a project is frozen or archived by the overview\'s 状态 only, and its repository row gives the commit, whatever its words (x4)', () => {
    const overview = (state: string) => `# 进度总览\n\n## 已启动的项目\n\n| Project | 状态 | 工作状态 | 日期 | 继任 | 仓库 | 当前权威记录 |\n| --- | --- | --- | --- | --- | --- | --- |\n| casξ · kyma | ${state} | — | 2026-11-10 | kyto | kyma | [仓库地图](../docs/governance/repositories.md) |\n`;
    const table = (state: string) => `# 仓库\n\n| 仓库 | 职责 | 本仓测试/验证 | 创建触发点 | 创建状态 |\n| --- | --- | --- | --- | --- |\n| \`casxi-lab/kyma\` | 电气设计 | 不再接受改动 | 立项 | ${state} |\n`;
    const kyma = (state: string, words: string) => parseProjects(overview(state), table(words), [], ctx, []).projects.find(x => x.id === 'kyma')!;
    // 冻结 with a cell that only names the commit; 归档 with one that says 已冻结; 只建仓 with one that says 已归档.
    expect(kyma('冻结', '`kyma@3dd6dd9`')).toMatchObject({ state: 'frozen', frozenAt: { day: '2026-11-10', ref: '3dd6dd9' }, repo: { owner: 'casxi-lab', name: 'kyma' } });
    expect(kyma('冻结', '`kyma@3dd6dd9`').repo).not.toHaveProperty('archived');
    expect(kyma('归档', '已冻结，公开；`kyma@3dd6dd9`')).toMatchObject({ state: 'archived', frozenAt: { ref: '3dd6dd9' }, repo: { archived: true } });
    expect(kyma('只建仓', '已归档（只读），私有；`kyma@3dd6dd9`')).toMatchObject({ state: 'repo-only', repo: { owner: 'casxi-lab', name: 'kyma' } });
    expect(kyma('只建仓', '已归档（只读），私有；`kyma@3dd6dd9`').frozenAt).toBeUndefined();
  });

  it('dates frozen predecessors and names their successors', () => {
    expect(p('system')).toMatchObject({ frozenAt: { day: '2026-11-03', ref: 'ec8305c', adr: 'ADR-0017' }, successor: 'krepi', role: '冻结的 System 原型树' });
    expect(p('cas')).toMatchObject({ frozenAt: { day: '2026-11-05', ref: 'f2d2fba', adr: 'ADR-0024' }, successor: 'kalyx' });
    expect(p('kyma')).toMatchObject({ frozenAt: { day: '2026-11-10', ref: '3dd6dd9', adr: 'ADR-0036' }, successor: 'kyto', repo: { archived: true } });
    expect(facts.successors.map(s => `${s.from}→${s.to}`)).toEqual(['system→krepi', 'cas→kalyx', 'kyma→kyto']);
  });

  it('reads the freeze commit written with the repository key, as with main@', () => {
    // metadata.md T32: the 创建状态 of a frozen repository writes `<repository key>@<commit>`.
    const keyed = fixture('repositories-excerpt.md').replace('（main@ec8305c）', '（`casxi-system@ec8305c`）').replace('main@`3dd6dd9`', 'kyma@`3dd6dd9`');
    expect([keyed.includes('main@ec8305c'), keyed.includes('main@`3dd6dd9`')]).toEqual([false, false]);
    const read = parseProjects(fixture('progress-README.md'), keyed, plans, ctx, []);
    const q = (id: string) => read.projects.find(x => x.id === id)!;
    expect([q('system').frozenAt, q('kyma').frozenAt]).toEqual([p('system').frozenAt, p('kyma').frozenAt]);
    expect([q('system').frozenAt?.ref, q('kyma').frozenAt?.ref]).toEqual(['ec8305c', '3dd6dd9']);
  });

  it('does not take a pinned citation <repository>@<commit>:<path> for the freeze commit', () => {
    // Citations before the freeze commit in 职责, and the only commit of kyma's 创建状态.
    const cited = fixture('repositories-excerpt.md')
      .replace('冻结的 System 原型树；', '冻结的 System 原型树（见 casxi-system@1234567:README.md 与 `krepi@abcdef0`:docs/x.md:3）；')
      .replace('main@`3dd6dd9`', '见 `kyma@3dd6dd9:README.md`');
    expect(cited).not.toBe(fixture('repositories-excerpt.md'));
    const read = parseProjects(fixture('progress-README.md'), cited, plans, ctx, []);
    const q = (id: string) => read.projects.find(x => x.id === id)!;
    expect(q('system').frozenAt).toEqual(p('system').frozenAt);
    expect(q('kyma').frozenAt).toEqual({ day: '2026-11-10', adr: 'ADR-0036' });
  });
});

describe('target scopes', () => {
  /** The catalogue excerpt with 所挂条目 written as entry references (条目引用: the project before the name). */
  const codes = fixture('krepi-target-codes-excerpt.md').replaceAll('| 「', '| krepi「');
  /** `p`'s version ids in its version table's order, which the landings are read against. */
  const order = (p: string, ...vs: string[]) => vs.map(v => `${p}@${v}`);
  const KREPI = order('krepi', '0.1', '0.2', '0.3', '0.4', '0.5', '0.6', '0.7', '0.8', '0.9', '1.0', '1.1');

  it('krepi: items keyed by name under ### 0.x', () => {
    // A version in history (c7bdb98): the 条目 tables have no 代码 column yet (lib/legacy.ts).
    const r = parseKrepiScope(fixture('krepi-target-scope-excerpt.md'), 'plans/krepi-target-scope.md', ctx, {}, undefined, true);
    expect(r.items).toHaveLength(19);
    const cm5 = r.items.find(i => i.name === 'CM5 板级支持')!;
    expect(cm5).toMatchObject({ id: 'scope:krepi:CM5 板级支持', kind: 'scope-item', project: 'krepi', version: 'krepi@0.2', versions: ['krepi@0.2'], status: '未实例化' });
    expect(cm5.prerequisites.length).toBeGreaterThan(0);
    expect(r.diagnostics).toEqual([]);
  });

  it('krepi: 代码 cells by part', () => {
    expect(krepiCodeParts('本版：KO02、KO08（转授两种情形的复核）、AP05。余部：0.3（KI05、KI15（同步上调的机制与往返实测）、KM03）；0.7（KO08（一次调用带多个 capability 的结论））。', 'krepi@0.2')).toEqual([
      { label: '本版', version: 'krepi@0.2', codes: ['KO02', 'KO08', 'AP05'] },
      { label: '余部', version: 'krepi@0.3', codes: ['KI05', 'KI15', 'KM03'] },
      { label: '余部', version: 'krepi@0.7', codes: ['KO08'] },
    ]);
    expect(krepiCodeParts('先行部分：0.2（KP01、BP03）。本版：KP02。', 'krepi@0.3').map(p => [p.label, p.version, p.codes.length])).toEqual([['先行部分', 'krepi@0.2', 2], ['本版', 'krepi@0.3', 1]]);
    expect(krepiCodeParts('浮动：BP12、BP14。余部：1.1（BP14（翻盖发布修订的复验））。')).toEqual([
      { label: '浮动', codes: ['BP12', 'BP14'] }, { label: '余部', version: 'krepi@1.1', codes: ['BP14'] },
    ]);
    // Not codes: IF-24, CAP-18, R04, CM5, D74.
    expect(krepiCodeParts('本版：IF-24 的子集、CAP-18、R04、CM5、D74 与 DV10。', 'krepi@0.2')[0].codes).toEqual(['DV10']);
  });

  it('krepi: items on the per-version pages, codes from the catalogue (ADR-0052)', () => {
    const pages = { 'plans/krepi-target-v0.2.md': fixture('krepi-target-v0.2-excerpt.md') };
    const r = parseKrepiScope('# krepi 目标全集\n', 'plans/krepi-target-scope.md', ctx, pages, codes, false, KREPI);
    const by = (n: string) => r.items.find(i => i.name === n)!;
    const threads = by('线程、等待、上调与用户拷贝');
    expect(threads).toMatchObject({ id: 'scope:krepi:线程、等待、上调与用户拷贝', version: 'krepi@0.2', versions: ['krepi@0.2', 'krepi@0.3', 'krepi@0.5', 'krepi@0.7'], status: '未实例化' });
    expect(threads.src).toMatchObject({ path: 'plans/krepi-target-v0.2.md' });
    // Codes outside the excerpted catalogue are reported and left out of the item.
    expect(threads.codes).toEqual(['scope:krepi:KO02', 'scope:krepi:KO08']);
    expect(threads.codeParts!.map(p => [p.label, p.version])).toEqual([['本版', 'krepi@0.2'], ['余部', 'krepi@0.3'], ['余部', 'krepi@0.5'], ['余部', 'krepi@0.7']]);
    // "（原名「文档与 GUI 桥接」）" is not part of the name; KO10 hangs on the item by that name.
    const docs = by('文档服务与应用平台');
    expect(docs.id).toBe('scope:krepi:文档服务与应用平台');
    expect(docs.text).toMatch(/^原名「文档与 GUI 桥接」。文档服务/);
    const code = (c: string) => r.items.find(i => i.code === c)!;
    expect(code('KO10')).toMatchObject({ level: 'code', items: ['scope:krepi:文档服务与应用平台'], versions: ['krepi@0.2'], version: 'krepi@0.2' });
    expect(code('KO08')).toMatchObject({
      title: 'KO08 转授通路的扩展与 P2 复核', domain: 'KO 内核对象、capability 与生命周期', versions: ['krepi@0.2', 'krepi@0.7'],
      research: { path: 'docs/research/krepi-target/ko-objects-capabilities.md', anchor: 'ko08-转授通路的扩展与-p2-复核' },
      items: ['scope:krepi:线程、等待、上调与用户拷贝'],
    });
    expect(code('KO08').text).toMatch(/^0\.2：转授两种情形的复核/);
    expect(code('KO02').text).toBe(code('KO02').summary);
    expect(code('QE21')).toMatchObject({ attachedText: '写进 ADR-0052 决策 1、7、17、18', versions: ['krepi@0.9'] });
    expect(code('QE21').items).toBeUndefined();
    expect(code('BP15').assurance).toBe('A0–A1');
    expect(r.items.filter(i => i.level === 'code')).toHaveLength(5);
    expect(uniqCodes(r.diagnostics)).toEqual(['scope-code-unknown', 'scope-item-unknown']);
    expect(r.diagnostics.find(d => d.code === 'scope-item-unknown')!.message).toMatch(/BP15 hangs on 「CM5 板级支持」「整机验收」/);
  });

  it('krepi: the code catalogue checks 代码清单 against the landings', () => {
    const reading = cellReading('krepi', KREPI);
    const r = parseKrepiCodes(codes, 'plans/krepi-target-codes.md', ctx, reading);
    expect(r.diagnostics).toEqual([]);
    const off = parseKrepiCodes(codes.replace('| 0.6 | BP15 | 1 |', '| 0.6 | BP15、KO02 | 2 |'), 'plans/krepi-target-codes.md', ctx, reading);
    expect(off.diagnostics.map(d => d.message)).toEqual(['plans/krepi-target-codes.md: 代码清单 0.6 states 2 and lists 2 codes, 1 land there by 落点; listed only: KO02']);
  });

  it('krepi: an item outside the numbered versions; the stated total of codes', () => {
    const r = parseKrepiScope(fixture('krepi-target-scope-flip-excerpt.md'), 'plans/krepi-target-scope.md', ctx, {}, undefined, false, KREPI);
    expect(r.items).toHaveLength(1);
    expect(r.items[0]).toMatchObject({ name: '翻盖整机的接入与验收', landing: '翻盖接入 HIL 之后的第一次实例化', versions: ['krepi@1.1'] });
    expect(r.items[0].codeParts!.map(p => p.label)).toEqual(['浮动', '余部']);
    expect(r.diagnostics).toEqual([]);
    const counted = parseKrepiScope(fixture('krepi-target-scope-flip-excerpt.md').replace('共 5 个代码', '共 6 个代码'), 'plans/krepi-target-scope.md', ctx, {}, codes, false, KREPI);
    expect(counted.diagnostics.filter(d => d.code === 'scope-count-mismatch').map(d => d.message)).toEqual(['plans/krepi-target-scope.md: states 6 codes, the catalogue lists 5']);
  });

  it('kyto: a version in history without the 落点 column gives its entries no version, and reads none from 状态 or 前提', () => {
    const r = parseKytoScope(fixture('kyto-target-scope-excerpt.md'), 'plans/kyto-target-scope.md', ctx, order('kyto', '0.1', '0.2+'), true);
    expect(r.items).toHaveLength(16);
    expect(r.items.every(i => i.versions.length === 0 && i.instantiatedAs === undefined)).toBe(true);
    expect(r.items.find(i => i.name === '器件比较与选型')).toMatchObject({ status: '已实例化：`kyto/0.1/E00`', prerequisites: [] });
  });

  it('kalyx: codes placed by 整体落点 and 拆分的代码, named from the catalogue and the archive', () => {
    const r = parseKalyxScope(fixture('kalyx-target-scope-excerpt.md'), 'plans/kalyx-target-scope.md', ctx, fixture('cas-target-scope-excerpt.md'), order('kalyx', '0.1', '0.2', '0.3', '0.4', '0.5', '0.6', '0.7', '1.0', '1.0+'));
    expect(r.items).toHaveLength(172);
    const by = (c: string) => r.items.find(i => i.code === c)!;
    expect(by('BC-CONV')).toMatchObject({ title: 'BC-CONV 接口约定', version: 'kalyx@0.1' });
    expect(by('A1')).toMatchObject({ title: 'A1 初等函数补全', version: 'kalyx@0.5' });
    expect(by('X8').title).toBe('X8 渐近快速算术');
    expect(by('ENG-VEC').versions).toEqual(['kalyx@0.1', 'kalyx@0.2', 'kalyx@0.3', 'kalyx@0.4', 'kalyx@0.5', 'kalyx@0.6', 'kalyx@0.7', 'kalyx@1.0']);   // 0.3 起
    expect(by('X7-SNAP').version).toBe('kalyx@1.0');
    // The ids after a code are 三格的文法's: this row's 整体落点 writes text among them, so none is read.
    expect(by('BC-TERMX')).not.toHaveProperty('instantiatedAs');
    expect(r.items.filter(i => i.versions.includes('kalyx@1.0+')).length).toBeGreaterThan(0);
    // Codes of domains outside the excerpted archive tables have no name: reported, not dropped.
    expect(r.diagnostics.every(d => d.code === 'scope-code-unnamed' && d.level === 'info')).toBe(true);
  });

  it('kosmo: code tables with landing lists and split parts', () => {
    const r = parseCodeScope('kosmo', fixture('kosmo-target-scope-excerpt.md'), 'plans/kosmo-target-scope.md', ctx, order('kosmo', '0.1', '0.2', '0.3', '0.4', '0.5', '0.6', '0.7', '0.8', '1.0', '1.0+'));
    const s01 = r.items.find(i => i.code === 'S01')!;
    expect(s01).toMatchObject({ id: 'scope:kosmo:S01', title: 'S01 显示协议 v0 与 Wayland 对照表', versions: ['kosmo@0.1', 'kosmo@0.4', 'kosmo@0.8', 'kosmo@1.0'], domain: 'S 显示协议与显示服务器' });
    expect(s01.version).toBeUndefined();
    expect(s01.text).toMatch(/^0\.1：路线与对象模型的决定/);
    expect(r.items.find(i => i.code === 'S02')).toMatchObject({ version: 'kosmo@0.1' });
    expect(r.items.every(i => /^[SK]\d{2}$/.test(i.code!))).toBe(true);
    // The code cell links the code's research section.
    expect(s01.research).toEqual({ path: 'docs/research/kosmo-target/s-display-server.md', anchor: 's01-显示协议-v0-与-wayland-对照表' });
  });

  it('kosmo: the code cell links the research section that defines the code', () => {
    // plans/kosmo-target-scope.md at koine ad2567b9, lines 74, 157 and 161–164 (the 代码目录 heading, the C heading, a table).
    const text = [
      '# kosmo 目标全集', '', '## 代码目录', '', '### C 通用控件与内容控件', '',
      '| 代码 | 名称 | 落点 |', '| --- | --- | --- |',
      '| [C01](../docs/research/kosmo-target/c-controls.md#c01-基础控件集) | 基础控件集 | 0.1、0.2 |',
      '| [C02](../docs/research/kosmo-target/c-controls.md#c02-文字框与多行文字区) | 文字框与多行文字区 | 0.2、0.5 |',
      '| C03 | 菜单、对话框、弹出层与命令面板 | 0.2 |',
      '| [C04](../README.md) | 滑杆与数值控件 | 0.5 |',
    ].join('\n');
    const r = parseCodeScope('kosmo', text, 'plans/kosmo-target-scope.md', ctx);
    expect(r.items.map(i => [i.code, i.research])).toEqual([
      ['C01', { path: 'docs/research/kosmo-target/c-controls.md', anchor: 'c01-基础控件集' }],
      ['C02', { path: 'docs/research/kosmo-target/c-controls.md', anchor: 'c02-文字框与多行文字区' }],
      ['C03', undefined],
      // A link outside docs/research/ is not a research section.
      ['C04', undefined],
    ]);
  });
});

describe('target-scope relations (coverage-3; the clauses of 三格的文法, 0.3\'s DD-186)', () => {
  const table = (header: string[], rows: string[][]) => [`| ${header.join(' | ')} |`, `| ${header.map(() => '---').join(' | ')} |`, ...rows.map(r => `| ${r.join(' | ')} |`), ''];
  const krepiTable = (...rows: [name: string, prerequisites: string][]) =>
    table(['条目', '内容', '代码', '覆盖需求', '承接的旧任务', '前提与待决定', '状态'], rows.map(([n, p]) => [n, '内容', '—', '—', '—', p, '未实例化']));
  const krepiDoc = [
    '# krepi 目标全集', '',
    '### 0.2 单核交互闭环', '', ...krepiTable(
      ['CM5 板级支持', '前提：kyto「HIL 的 CM5 板型」「CM5 载板首版」'],
      ['设备权限、输入与显示', '见 krepi「产品屏与键盘驱动」；真实器件判据以 kyto「CM5 载板首版」的样件为前提'],
    ),
    '### 0.3 供电、存储与多核', '', ...krepiTable(
      ['产品屏与键盘驱动', '前提：`kyto/0.1/E00/T04`、`kyto/0.1/E00/T03#D4`；kyto「装配与散热」以本条目为前提'],
      ['存储栈', '前提：krepi「CM5 板级支持」、ADR-0041 决策 3；见 krepi「CM5 板级支持」；0.3 实例化时问：kyto「装配与散热」拆不拆'],
      ['整机验收', '前提：「存储栈」'],
    ),
    '## 跨项目条目', '', ...table(['项目', '条目', 'krepi 需要的内容', 'krepi 落点', '时间与决定'], [
      ['kyto', 'HIL 输入注入与显示采集', '注入与采集', 'krepi 0.2「设备权限、输入与显示」', '与 `kyto/0.1/E00/T03` 同期；kyto「CM5 载板首版」之后'],
      ['kyto', '装配与散热', 'CM5 与 kyto 载板的固定孔', 'krepi 0.3「整机验收」', '—'],
      ['kyto', 'HIL 工具与实验台', '实验台', '`krepi/0.1/F00/T04` 起的 Pi 5 判据', '—'],
      ['kyto', '没有的条目', '内容', 'krepi 0.3「整机验收」', '—'],
    ]),
  ].join('\n');
  const kytoDoc = [
    '# kyto 目标全集', '', '## 条目', '', ...table(['条目', '内容', '代码', '需求编号', '前提', '落点（横握；翻盖；共用）', '状态'],
      [['HIL 的 CM5 板型', '—'], ['CM5 载板首版', '前提：kyto「HIL 的 CM5 板型」'], ['HIL 输入注入与显示采集', '—'], ['装配与散热', '—']].map(([n, p]) => [n, '内容', '—', '—', p, '横握 0.2；翻盖 0.2；共用 —', '未实例化'])),
  ].join('\n');
  const versions = (p: string, ...vs: string[]) => vs.map(v => `${p}@${v}`);
  const krepi = parseKrepiScope(krepiDoc, 'plans/krepi-target-scope.md', ctx, {}, undefined, false, versions('krepi', '0.1', '0.2', '0.3'));
  const kyto = parseKytoScope(kytoDoc, 'plans/kyto-target-scope.md', ctx, versions('kyto', '0.1', '0.2'));
  const items = [...krepi.items, ...kyto.items];
  const ids = new Set(items.map(i => i.id));
  const S = (p: string, n: string) => `scope:${p}:${n}`;
  const shown = (es: Edge[]) => es.map(e => `${e.kind}${e.structured ? '' : '~'} ${e.from.replace('scope:', '')}→${e.to.replace('scope:', '')}`);

  it('reads 前提 clauses: the relation word alone gives the direction and the kind', () => {
    const rel = scopeRelations(items, id => ids.has(id));
    expect(shown(rel)).toEqual([
      'version-prereq krepi:CM5 板级支持→kyto:HIL 的 CM5 板型', 'version-prereq krepi:CM5 板级支持→kyto:CM5 载板首版',
      // 见 is a reference, and so is what the text around says without a relation word ("以 … 为前提").
      'cross-ref~ krepi:设备权限、输入与显示→krepi:产品屏与键盘驱动', 'cross-ref~ krepi:设备权限、输入与显示→kyto:CM5 载板首版',
      'version-prereq krepi:产品屏与键盘驱动→kyto/0.1/E00/T04', 'version-prereq krepi:产品屏与键盘驱动→kyto/0.1/E00/T03#D4',
      // "…以本条目为前提" is turned round.
      'version-prereq kyto:装配与散热→krepi:产品屏与键盘驱动',
      // An ADR is no end; the 见 of a pair joined by a prerequisite is left out; a pending clause only refers.
      'version-prereq krepi:存储栈→krepi:CM5 板级支持', 'cross-ref~ krepi:存储栈→kyto:装配与散热',
      // 整机验收's cell names an entry without its project: not written as the grammar says, nothing is read.
      'version-prereq kyto:CM5 载板首版→kyto:HIL 的 CM5 板型',
    ]);
    for (const e of rel) {
      expect(e.targetScope).toBe(true);
      expect(e.label!.length).toBeLessThanOrEqual(160);
      expect(e.src?.path).toMatch(/^plans\/(krepi|kyto)-target-scope\.md$/);
    }
    // The prerequisites of an entry are its clauses as written.
    expect(items.find(i => i.id === S('krepi', 'CM5 板级支持'))!.prerequisites).toEqual(['前提：kyto「HIL 的 CM5 板型」「CM5 载板首版」']);
  });

  it('the project of a 跨项目条目 row is the key its 项目 cell writes: CAS names none (x27)', () => {
    const text = ['## 跨项目条目', '', ...table(['项目', '条目', 'krepi 需要的内容', 'krepi 落点', '时间与决定'], [
      ['CAS', '数值', '内容', 'krepi「甲」', '—'], ['CAS（kalyx）', '数值', '内容', 'krepi「乙」', '—'],
    ])].join('\n');
    const has = (id: string) => ['scope:krepi:甲', 'scope:krepi:乙', 'scope:kalyx:数值'].includes(id);
    const { edges } = krepiCrossProject(text, 'plans/krepi-target-scope.md', ctx, has, cellReading('krepi', versions('krepi', '0.1')));
    expect(edges.map(e => [e.from, e.to])).toEqual([['scope:krepi:乙', 'scope:kalyx:数值']]);
  });

  it('reads the krepi 跨项目条目 table: krepi items of 落点 wait on what the row names', () => {
    const cross = krepiCrossProject(krepiDoc, 'plans/krepi-target-scope.md', ctx, id => ids.has(id), cellReading('krepi', versions('krepi', '0.1', '0.2', '0.3')));
    // The row whose 落点 names only a task is left to the stage plans.
    expect(shown(cross.edges)).toEqual([
      'version-prereq krepi:设备权限、输入与显示→kyto:HIL 输入注入与显示采集', 'version-prereq krepi:设备权限、输入与显示→kyto:CM5 载板首版',
      'version-prereq krepi:设备权限、输入与显示→kyto/0.1/E00/T03', 'version-prereq krepi:整机验收→kyto:装配与散热',
    ]);
    expect(cross.edges.find(e => e.to === S('kyto', '装配与散热'))!.label).toBe('装配与散热：CM5 与 kyto 载板的固定孔');
    expect(cross.diagnostics.map(d => [d.level, d.code])).toEqual([['info', 'scope-cross-project-unresolved']]);
  });

  /** parsePlans on the two target scopes; kyto's version table with a row 0.2. */
  const plans = (krepiScope: string, kytoScope: string) => parsePlans({
    'plans/krepi.md': fixture('krepi.md'), 'plans/kyto.md': fixture('kyto.md').replace('| 0.2 起 |', '| 0.2 |'),
    'plans/krepi-target-scope.md': krepiScope, 'plans/kyto-target-scope.md': kytoScope,
    'progress/README.md': fixture('progress-README.md'), 'docs/governance/repositories.md': fixture('repositories-excerpt.md'),
  }, ctx);

  it('summarises them by version in parsePlans, apart from the task-level summaries', () => {
    const part = plans(krepiDoc, kytoDoc);
    const agg = (from: string, to: string) => part.edges.find(e => e.aggregate && e.targetScope && e.from === from && e.to === to && e.kind === 'version-prereq');
    // waiting side: the item's last version; prerequisite side: its first
    expect(agg('krepi@0.2', 'kyto@0.2')).toMatchObject({ structured: true, label: expect.stringMatching(/^目标全集前提 ×\d+$/) });
    expect(agg('krepi@0.3', 'kyto@0.2')).toBeDefined();
    expect(agg('krepi@0.3', 'kyto@0.1')).toBeDefined();
    expect(part.edges.filter(e => e.aggregate && !e.targetScope && e.from === 'krepi@0.2')).toEqual([]);
    // one edge per pair and kind; no reference where a prerequisite joins the same pair
    const keys = part.edges.filter(e => e.targetScope && !e.aggregate).map(e => `${e.from}→${e.to}→${e.kind}`);
    expect(new Set(keys).size).toBe(keys.length);
    const pairs = (kind: string) => part.edges.filter(e => e.targetScope && !e.aggregate && e.kind === kind).map(e => `${e.from}→${e.to}`);
    expect(pairs('cross-ref').filter(x => pairs('version-prereq').includes(x))).toEqual([]);
    expect((part.entities.find(e => e.id === 'kyto@0.2') as PlanVersion).scopeItems).toContain(S('kyto', 'HIL 的 CM5 板型'));
  });

  it('keeps a target-scope version summary apart from a task-level one between the same versions', () => {
    const agg = (targetScope: boolean): Edge => ({
      from: 'krepi@0.2', to: 'kyto@0.1', kind: 'version-prereq', structured: true, label: 'x', aggregate: { count: 1, structured: 1 }, ...(targetScope ? { targetScope: true as const } : {}),
    });
    expect(dedupeEdges([agg(false), agg(true), agg(true)])).toHaveLength(2);
  });

  it('reports prerequisites stated both ways', () => {
    const part = plans(['# krepi 目标全集', '', '### 0.5 开放平台 II', '', ...krepiTable(['采集、外设控制与小组件', '前提：kyto「外置采集盒」、kyto「采集与扩展器件」'], ['桌面框架', '见 krepi「采集、外设控制与小组件」'])].join('\n'),
      ['# kyto 目标全集', '', ...table(['条目', '内容', '代码', '需求编号', '前提', '落点（横握；翻盖；共用）', '状态'], [
        ['采集与扩展器件', '选型', '—', 'IF-15', '前提：krepi「采集、外设控制与小组件」', '横握 0.2；翻盖 0.2；共用 —', '未实例化'],
        ['外置采集盒', '盒', '—', '—', '前提：kyto「采集与扩展器件」', '横握 0.2；翻盖 0.2；共用 —', '未实例化'],
      ])].join('\n'));
    expect(shown(part.edges.filter(e => e.targetScope && !e.aggregate)).sort()).toEqual([
      'cross-ref~ krepi:桌面框架→krepi:采集、外设控制与小组件',
      'version-prereq krepi:采集、外设控制与小组件→kyto:外置采集盒',
      'version-prereq krepi:采集、外设控制与小组件→kyto:采集与扩展器件',
      'version-prereq kyto:外置采集盒→kyto:采集与扩展器件',
      'version-prereq kyto:采集与扩展器件→krepi:采集、外设控制与小组件',
    ]);
    expect(part.diagnostics.find(d => d.code === 'scope-prereq-two-way')).toMatchObject({
      level: 'info', message: expect.stringContaining('scope:krepi:采集、外设控制与小组件 ⇄ scope:kyto:采集与扩展器件'),
    });
  });
});

describe('catalogues', () => {
  it('roadmap stages', () => {
    const { stages, diagnostics } = parseRoadmap(fixture('roadmap.md'), 'plans/roadmap.md', ctx);
    expect(stages.map((s: Stage) => [s.id, s.title])).toEqual([
      ['R00', '规划基线'], ['R01', '裸机基础'], ['R02', 'CAS 基础'], ['R03', '串口计算器'], ['R04', '输入显示与交互'],
      ['R05', '供电与结构样机'], ['R06', '可持续使用'],
    ]);
    expect(stages[3].start).toContain('`krepi/0.1/F06/T01`');
    expect(diagnostics).toEqual([]);
  });

  it('capabilities CAP-01–23 (table rows and bullets)', () => {
    const { capabilities, diagnostics } = parseCapabilities(fixture('capabilities.md'), 'docs/product/capabilities.md', ctx);
    expect(capabilities.map(c => c.key)).toEqual(Array.from({ length: 23 }, (_, i) => `CAP-${String(i + 1).padStart(2, '0')}`));
    expect(capabilities[0]).toMatchObject({ kind: 'capability', title: '科学计算与 CAS', group: '数学与科学应用' });
    expect(capabilities[20]).toMatchObject({ title: '形式化工作台', group: 'casxi 自身的扩展目标' });
    expect(diagnostics).toEqual([]);
  });

  it('interfaces IF-01–26', () => {
    const { interfaces, diagnostics } = parseInterfaces(fixture('interfaces-excerpt.md'), 'docs/architecture/interfaces.md', ctx);
    expect(interfaces).toHaveLength(26);
    expect(interfaces[0]).toMatchObject({ id: 'IF-01', kind: 'interface', title: '启动/内存', group: 'system' });
    expect(diagnostics).toEqual([]);
  });
});

describe('parsePlans on fixtures', () => {
  const files: Record<string, string> = {
    'plans/kalyx-0.1.md': fixture('kalyx-0.1.md'),
    // The plan of the current stage: its budgets as T02 writes them now.
    'plans/kyto-0.1.md': fixture('kyto-0.1.md').replace(/\| ([SML])；/g, '| $1，'),
    'plans/krepi.md': fixture('krepi.md'), 'plans/kalyx.md': fixture('kalyx.md'),
    'plans/kosmo.md': fixture('kosmo.md'), 'plans/kyto.md': fixture('kyto.md'),
    'progress/README.md': fixture('progress-README.md'),
    'docs/governance/repositories.md': fixture('repositories-excerpt.md'),
    'plans/kyto-target-scope.md': fixture('kyto-target-scope-excerpt.md'),
    'plans/roadmap.md': fixture('roadmap.md'),
  };
  // The fixtures are versions at c7bdb98: the old target-scope headers too (lib/legacy.ts).
  const part = parsePlans(files, ctx, { legacy: true });
  const get = <T extends Entity>(id: string) => part.entities.find(e => e.id === id) as T;

  it('joins stage plans into versions and stages into versions', () => {
    expect(get<PlanVersion>('kalyx@0.1')).toMatchObject({ milestones: ['kalyx/0.1/F00', 'kalyx/0.1/F01', 'kalyx/0.1/F02'], checkpoints: ['kalyx@v0.1.0'] });
    expect(get<Stage>('R03').versions).toEqual(['krepi@0.1', 'kalyx@0.3']);
    // The roadmap names kyto 0.1 for R04 and R05 ("产品屏与键盘的比较与选型在 kyto 0.1", "电源选型、CAD 工具与形态草模在
    // kyto 0.1") and kalyx 0.3 in R04's lock clause: every version the cell writes has the stage, whatever the clause says (x5).
    expect(get<Stage>('R04').versions).toEqual(['krepi@0.2', 'kalyx@0.3', 'kosmo@0.1', 'kosmo@0.4', 'kyto@0.1']);
    expect(get<PlanVersion>('kalyx@0.3').stages).toEqual(['R03', 'R04']);
    expect(get<Stage>('R05').versions).toEqual(['krepi@0.3', 'kyto@0.1']);
    expect(get<PlanVersion>('kyto@0.1').stages).toEqual(['R04', 'R05']);
    expect(get<Project>('kyto').versions).toEqual(['kyto@0.1', 'kyto@0.2+']);
    expect(get<Task>('kalyx/0.1/F02/T00').kind).toBe('task');
    expect(get<Criterion>('kyto/0.1/E00/T00#D5').kind).toBe('criterion');
    expect(get<Milestone>('kyto/0.1/H00').version).toBe('kyto@0.1');
    expect(get<Checkpoint>('kalyx@v0.1.0').version).toBe('kalyx@0.1');
  });

  it('adds sequence edges, resolves tags and aggregates cross-project edges by version', () => {
    expect(has(part.edges, 'krepi@0.1', 'krepi@0.2', 'sequence')).toBe(true);
    expect(part.edges.find(e => e.from === 'kosmo@0.5' && e.kind === 'sequence')).toMatchObject({ to: 'kosmo@0.6', label: '次序浮动' });
    expect(has(part.edges, 'system', 'krepi@0.1', 'sequence')).toBe(true);
    expect(has(part.edges, 'cas', 'kalyx@0.1', 'sequence')).toBe(true);
    expect(has(part.edges, 'kyma', 'kyto@0.1', 'sequence')).toBe(true);
    expect(has(part.edges, 'kosmo@0.1', 'kalyx@v0.1.0', 'version-prereq')).toBe(true);   // checkpoint exists
    expect(has(part.edges, 'kosmo@0.3', 'kalyx@0.3', 'version-prereq')).toBe(true);      // no checkpoint: version
    // The four E00 D5 rows of the kyto table; the "前提：…" clauses of the same criteria are not counted again.
    const agg = part.edges.find(e => e.from === 'kyto@0.1' && e.to === 'krepi@0.1' && e.kind === 'criterion-prereq')!;
    expect(agg).toMatchObject({ structured: true, label: '判据级前提 ×4', aggregate: { count: 4, structured: 4 } });
    expect(part.edges.some(e => e.from === 'kosmo@0.1' && e.to === 'kalyx@0.1')).toBe(false);   // already version-level
  });

  it('reports what the excerpt lacks, and nothing else above info', () => {
    const notable = part.diagnostics.filter(d => d.level !== 'info');
    expect(new Set(notable.map(d => d.code))).toEqual(new Set(['plan-missing', 'plan-stage-missing', 'plan-ref-unresolved']));
    // Unresolved references point only into the stage plans the fixture set leaves out.
    for (const d of notable.filter(x => x.code === 'plan-ref-unresolved')) expect(d.message).toMatch(/(krepi|kosmo)\/0\.1\/|kalyx\/0\.2\//);
    expect(notable.filter(d => d.code === 'plan-stage-missing').map(d => d.message).sort()).toEqual([
      'kalyx@0.2 is instantiated but plans/kalyx-0.2.md was not parsed',
      'kosmo@0.1 is instantiated but plans/kosmo-0.1.md was not parsed',
      'krepi@0.1 is instantiated but plans/krepi-0.1.md was not parsed',
    ]);
  });

  it('chooses its source paths from a file list', () => {
    expect(planPaths(['plans/krepi.md', 'plans/krepi-0.1.md', 'plans/krepi-id-migration.md', 'plans/archive/kyma.md',
      'plans/archive/kyma-0.1.md', 'plans/archive/cas-0.5.md', 'plans/archive/cas-features.md',
      'plans/archive/cas-target-scope.md', 'plans/kyto-target-scope.md', 'progress/README.md', 'docs/x.md',
      'plans/krepi-target-v0.2.md', 'plans/krepi-target-v1.0.md', 'plans/krepi-target-codes.md', 'plans/kosmo-target-v0.2.md'])).toEqual([
      'plans/archive/cas-0.5.md', 'plans/archive/cas-target-scope.md', 'plans/archive/kyma-0.1.md', 'plans/krepi-0.1.md',
      'plans/krepi-target-codes.md', 'plans/krepi-target-v0.2.md', 'plans/krepi-target-v1.0.md', 'plans/krepi.md',
      'plans/kyto-target-scope.md', 'progress/README.md',
    ]);
  });
});

describe('stage plans archived with their project', () => {
  const PATH = 'plans/archive/kyma-0.1.md';

  it('parses as a frozen stage plan: banner, goal, archived status page, diagnostics summarised as info', () => {
    const s = parseStagePlan(fixture('kyma-0.1-archived.md'), PATH, ctx)!;
    expect(s).toMatchObject({ project: 'kyma', stage: '0.1', version: 'kyma@0.1', path: PATH });
    expect(s.milestones.map(m => m.id)).toEqual(['kyma/0.1/F00']);
    expect(s.tasks.map(t => t.id)).toEqual(['kyma/0.1/F00/T00', 'kyma/0.1/F00/T01', 'kyma/0.1/F00/T02']);
    expect(s.archived).toMatchObject({ statusPage: 'progress/archive/kyma-0.1.md' });
    expect(s.archived!.banner).toMatch(/^\*\*已冻结（2026-11-10）。\*\* 本页随 \[ADR-0036\]/);
    expect(s.archived!.goal).toMatch(/^0\.1 只做比较与选型/);
    expect(s.diagnostics.every(d => d.level === 'info')).toBe(true);
    // The same text at a live path is an ordinary stage plan.
    expect(parseStagePlan(fixture('kyma-0.1-archived.md'), 'plans/kyma-0.1.md', ctx)!.archived).toBeUndefined();
  });

  it('takes the first block quote for the banner, whatever it says (x24)', () => {
    const text = fixture('kyma-0.1-archived.md').replace('**已冻结（2026-11-10）。**', '**不再更新。**');
    expect(text).not.toBe(fixture('kyma-0.1-archived.md'));
    expect(parseStagePlan(text, PATH, ctx)!.archived!.banner).toMatch(/^\*\*不再更新。\*\* 本页随 \[ADR-0036\]/);
  });

  it('its prerequisite table without 关系 is read only at a commit before koine\'s switch, each table counted (x7)', () => {
    const read = (path: string, name: string, old: OldReading) => {
      const s = parseStagePlan(fixture(name), path, ctx, [], true, old)!;
      const waits = s.edges.filter(e => e.kind === 'criterion-prereq');
      return { leaves: () => waits.map(e => s.prereqPermits.get(`${e.src!.path}:${e.src!.line}`)?.file), edges: waits.length, others: s.edges.filter(e => e.kind !== 'criterion-prereq'), tasks: s.tasks, said: s.diagnostics.filter(d => d.code === 'plan-prereq-row').length };
    };
    const switched = [{ project: 'koine', stage: '0.3', state: '台账' as const }];
    for (const [path, name] of [[PATH, 'kyma-0.1-archived.md'], ['plans/kyto-0.1.md', 'kyto-0.1.md']] as const) {
      const [before, after] = [new OldReading(), new OldReading(switched)];
      const [was, now] = [read(path, name, before), read(path, name, after)];
      expect([was.edges > 0, now.edges, now.said], path).toEqual([true, 0, 0]);
      expect([now.others, now.tasks], path).toEqual([was.others, was.tasks]);
      expect(before.counts().map(c => [c.name, c.reason, [...c.files]])).toEqual([['criterionPrereqTable', 'before-switch', [[path, 1]]]]);
      expect(after.counts()).toEqual([]);
      // each row's leave is given to the join, which marks its edges old (D4)
      expect(was.leaves(), path).toEqual(Array.from({ length: was.edges }, () => path));
    }
  });

  it('becomes a frozen version without version summaries of its retired cross-project ids', () => {
    const part = parsePlans({
      [PATH]: fixture('kyma-0.1-archived.md'), 'plans/kyto.md': fixture('kyto.md'), 'plans/kyto-0.1.md': fixture('kyto-0.1.md'),
      'progress/README.md': fixture('progress-README.md'), 'docs/governance/repositories.md': fixture('repositories-excerpt.md'),
    }, ctx);
    const v = part.entities.find(e => e.id === 'kyma@0.1') as PlanVersion;
    expect(v).toMatchObject({ kind: 'version', project: 'kyma', version: '0.1', phase: 'frozen', instantiated: true, plan: PATH, statusPage: 'progress/archive/kyma-0.1.md', milestones: ['kyma/0.1/F00'] });
    expect(v.theme).toMatch(/^0\.1 只做比较与选型/);
    expect(part.entities.find(e => e.id === 'kyma/0.1/F00/T01')).toMatchObject({ kind: 'task', version: 'kyma@0.1' });
    // The archived ids are void (re-instantiated in kyto 0.1): their edges into live projects are left out,
    // so they do not show on live task pages (data-plans-6). (kyma 0.1's own tasks have no dependencies.)
    expect(part.edges.some(e => e.from.startsWith('kyma/') && !e.to.startsWith('kyma'))).toBe(false);
    expect(part.edges.some(e => e.to.startsWith('kyma/') && !e.from.startsWith('kyma'))).toBe(false);
    expect(part.edges.some(e => e.aggregate && e.from === 'kyma@0.1')).toBe(false);
    expect(part.diagnostics.find(d => d.code === 'plan-archived-relation')).toMatchObject({ level: 'info', src: { path: PATH } });
    expect(part.diagnostics.filter(d => d.code === 'plan-ref-unresolved' && d.src?.path === PATH).every(d => d.level === 'info')).toBe(true);
    expect(part.diagnostics.some(d => d.code === 'plan-version-row-missing')).toBe(false);
  });
});
