// Fixtures (tests/fixtures/plans/) are copied from casxi-build at c7bdb98:
// - kalyx-0.1.md, kyto-0.1.md, progress-README.md, roadmap.md, capabilities.md: whole files
//   (plans/kalyx-0.1.md, plans/kyto-0.1.md, progress/README.md, plans/roadmap.md, docs/product/capabilities.md)
// - krepi-0.1-excerpt.md: plans/krepi-0.1.md lines 1–4, 81–89, 366–387 and 534–545 (V00 and 取消的任务)
// - kosmo-0.1-consumers.md: plans/kosmo-0.1.md lines 1–2 and 122–137 (跨项目时点与排序原则)
// - krepi.md, kalyx.md, kosmo.md, kyto.md: plans/<p>.md lines 1–4 plus the 阶段/版本 section
//   (krepi 59–69, kalyx 34–48, kosmo 115–131, kyto 36–43); the version tables of krepi.md, kalyx.md
//   and kyto.md have the 配对与外部前提 column added (cells "—"), so that their headers are the table
//   spec's (T18, docs/governance/metadata.md#表类型), which the reader takes a version table by
// - krepi-target-scope-relations.md: plans/krepi-target-scope.md lines 1–4, 276–324 (### 0.2, ### 0.3)
//   and 506–537 (## 跨项目条目)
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
  parsePlans, parseProjectPlan, parseProjects, parseRelations, parseRoadmap, parseStagePlan, planPaths, reconcilePrereqs,
  scopeRelations, scopeRefs, versionLabel, type PlanVersion,
} from '../../extractor/sources/plans.ts';
import { consumerTable, dedupeEdges } from '../../extractor/sources/plans-stage.ts';
import { landingVersions, rangeVersions } from '../../extractor/sources/plans-scope.ts';
import { labelAround, mentionRole, parseBudget, parsePositions, splitCriteria, splitTop } from '../../extractor/sources/plans-util.ts';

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

  it('parses budgets (size, first PR cap, its text)', () => {
    expect(parseBudget('M；≤4 PR（kyto）；超限按 TS-07 停止')).toEqual({ raw: 'M；≤4 PR（kyto）；超限按 TS-07 停止', size: 'M', prLimit: 4, prLimitText: '≤4 PR（kyto）' });
    expect(parseBudget('S；每仓 1 次初始推送，合计按 1 个 PR 计')).toMatchObject({ size: 'S', prLimit: 1, prLimitText: '合计按 1 个 PR 计' });
    // koine (ADR-0054 decision 8): casxi-build-only tasks count batches, casxi-atlas tasks count casxi-atlas PRs.
    expect(parseBudget('M；≤2 批；用尽按 TS-07 停止')).toMatchObject({ size: 'M', batchLimit: 2 });
    expect(parseBudget('M；≤2 批；用尽按 TS-07 停止').prLimit).toBeUndefined();
    expect(parseBudget('M；≤3 个 casxi-atlas PR；用尽按 TS-07 停止')).toMatchObject({ size: 'M', prLimit: 3 });
    expect(parseBudget('M；≤2 批与≤1 个 casxi-atlas PR；用尽按 TS-07 停止')).toMatchObject({ size: 'M', batchLimit: 2, prLimit: 1 });
    // Since the import into koine (casxi-build ADR-0054) tool tasks count PRs of atlas/.
    expect(parseBudget('L；≤6 个 `atlas/` 的 PR（每个条目 1 个）；用尽按 TS-07 停止')).toMatchObject({ size: 'L', prLimit: 6 });
    expect(parseBudget('S；krepi 1 个 PR（casxi-build 的提案与 ADR 不计）')).toMatchObject({ size: 'S', prLimit: 1, prLimitText: 'krepi 1 个 PR（casxi-build 的提案与 ADR 不计）' });
    // A batch budget counts casxi-build record PRs ("不计 PR 预算"), not implementation PRs: no PR cap (data-plans-7).
    expect(parseBudget('M；≤3 批（casxi-build，每批 1 个 PR，不计 PR 预算）')).toEqual({ raw: 'M；≤3 批（casxi-build，每批 1 个 PR，不计 PR 预算）', size: 'M', batchLimit: 3 });
    expect(parseBudget('S；1 批（只改 casxi-build）；评审按级 0；用尽按 TS-07 停止')).toEqual({ raw: 'S；1 批（只改 casxi-build）；评审按级 0；用尽按 TS-07 停止', size: 'S', batchLimit: 1 });
    expect(parseBudget('L；≤9 PR（负责人 2026-11-07 例外，超出 TS-03 的 L 上限一个 PR），完整门 ≤2 次')).toMatchObject({ size: 'L', prLimit: 9, prLimitText: '≤9 PR（负责人 2026-11-07 例外，超出 TS-03 的 L 上限一个 PR）' });
    expect(parseBudget('未定')).toEqual({ raw: '未定' });
  });

  it('expands queue positions and splits top-level clauses', () => {
    expect(parsePositions('#1–#16、#21–#24、#26–#29、#33')).toHaveLength(25);
    expect(parsePositions('#8–#9、#25–#36')).toEqual([8, 9, ...Array.from({ length: 12 }, (_, i) => 25 + i)]);
    expect(splitTop('krepi 0.1 期间；kalyx `v0.1.0`', '；')).toEqual(['krepi 0.1 期间', 'kalyx `v0.1.0`']);
    expect(splitTop('锁定 kalyx 的标签提交（公开、MIT；R02 锁定为 `v0.1.0`）；开工时', '；')).toEqual(['锁定 kalyx 的标签提交（公开、MIT；R02 锁定为 `v0.1.0`）', '开工时']);
  });

  it('labels a mention by its sentence, without dangling brackets', () => {
    const raw = 'D1：开工时按规则锁定 kalyx 的标签提交（公开、MIT；R02 锁定为 `v0.1.0`）；开工时 kalyx 尚无标签。';
    const at = raw.indexOf('v0.1.0');
    expect(labelAround(raw, at, at + 6, 'v0.1.0')).toBe('R02 锁定为 v0.1.0');
  });

  it('reads version labels and landing lists', () => {
    expect(versionLabel('kosmo', '编程与证明版（暂记 0.6，次序浮动）')).toEqual({ id: 'kosmo@0.6', version: '编程与证明版', floating: true });
    expect(versionLabel('kyto', '0.2 起')).toEqual({ id: 'kyto@0.2+', version: '0.2 起', floating: false });
    expect(versionLabel('kalyx', '1.0 之后')).toEqual({ id: 'kalyx@1.0+', version: '1.0 之后', floating: false });
    expect(versionLabel('krepi', '0.3')).toEqual({ id: 'krepi@0.3', version: '0.3', floating: false });
    expect(versionLabel('krepi', '未定')).toBeUndefined();
    expect(landingVersions('kosmo', '0.1、0.4、0.8、1.0')).toEqual(['kosmo@0.1', 'kosmo@0.4', 'kosmo@0.8', 'kosmo@1.0']);
    expect(landingVersions('kosmo', '0.7、1.0 之后')).toEqual(['kosmo@0.7', 'kosmo@1.0+']);
  });
});

describe('prose relations in 完成判据 (data-plans-1)', () => {
  const role = (raw: string, id: string) => {
    const at = raw.indexOf(id);
    return mentionRole(raw, at, at + id.length);
  };

  it('needs an explicit prerequisite marker in the mention\'s own clause', () => {
    const K = 'kyto/0.1/H00';
    expect(role('D4：前提与冷启动。<br>• 前提（判据级的跨项目前提，ADR-0036 决策 7）：kyto「HIL 首版」的固定提交可用，即 `kyto/0.1/H00` 的关闭记录已合入本仓库；', K)).toBe('declared');
    expect(role('D5：负责人选型 ADR 已记录。前提：`kyto/0.1/H00` 的 ADR 与形态 ADR 都已合入。', K)).toBe('declared');
    expect(role('D2：以 `kyto/0.1/H00` 的固定提交为判据级前提。', K)).toBe('marked');
    expect(role('D2：等 `kyto/0.1/H00` 的关闭记录合入。', K)).toBe('marked');
    expect(role('D5：`kyto/0.1/H00` 的 ADR（其 D4）已合入（跨项目）。', K)).toBe('marked');
    expect(role('D5：不等 `kyto/0.1/H00`。', K)).toBe('negated');
    expect(role('D1：本条作为 `kyto/0.1/H00` 的判据级前提。', K)).toBe('reverse');
  });

  it('reads conditional inputs, record-only mentions, sources and boundaries as references', () => {
    const K = 'krepi/0.1/F01/T04';
    expect(role('D5：暂定与复核：开工记录冻结时 `krepi/0.1/F01/T04` 的 ADR 已合入的，以其结论为输入，所用提交写入开工记录。', K)).toBe('mention');
    expect(role('D4：历史记录写明登记时 `krepi/0.1/F01/T04` 的 ADR 是否已合入。', K)).toBe('mention');
    expect(role('D2：采购已由负责人授权（TS-11，ADR-0036 决策 7 转自 `krepi/0.1/F01/T04`），不按 TS-07 停止。', K)).toBe('mention');
    expect(role('D3：依赖具体器件的参数取自 kyto 的电源选型 ADR（`krepi/0.1/F01/T04`）；开工记录冻结时该 ADR 尚未合入的，参数标为待选型。', K)).toBe('mention');
    // A prerequisite marker in another clause of the same criterion does not reach this mention.
    expect(role('D5：写明所用的显示接口假设（取自 `krepi/0.1/F01/T04` 的 ADR）。前提：横握形态 ADR 已合入。', K)).toBe('mention');
  });

  const src = { repo: 'casxi-build', path: 'plans/x.md', sha: SHA, line: 1 };
  const cp = (from: string, to: string, extra: Partial<Edge> = {}): Edge => ({ from, to, kind: 'criterion-prereq', structured: false, src, ...extra });

  it('reconciles prose and declared prerequisites with the tables', () => {
    const diags: Diagnostic[] = [];
    const out = reconcilePrereqs([
      // a table row and the same relation declared in the criterion: the table edge stays alone
      cp('kyto/0.1/E00/T00#D5', 'krepi/0.1/F01/T04#D4', { structured: true }),
      cp('kyto/0.1/E00/T00#D5', 'krepi/0.1/F01/T04', { structured: true, declared: true }),
      // a prose mention contradicted by a table edge the other way becomes a reference
      cp('krepi/0.1/F01/T04#D3', 'kyto/0.1/E00/T00'),
      // a declared prerequisite and its part: the part is dropped; a reference into it as well
      cp('krepi/0.1/F00/T04#D4', 'kyto/0.1/H00', { structured: true, declared: true }),
      cp('krepi/0.1/F00/T04#D4', 'kyto/0.1/H00/T03', { structured: true, declared: true }),
      { from: 'krepi/0.1/F00/T04', to: 'kyto/0.1/H00/T02', kind: 'cross-ref', structured: false, src },
    ], diags);
    expect(out.map(e => `${e.kind} ${e.from}→${e.to}`)).toEqual([
      'criterion-prereq kyto/0.1/E00/T00#D5→krepi/0.1/F01/T04#D4',
      'cross-ref krepi/0.1/F01/T04→kyto/0.1/E00/T00',
      'criterion-prereq krepi/0.1/F00/T04#D4→kyto/0.1/H00',
    ]);
    expect(diags).toEqual([]);
  });

  it('keeps a declared prerequisite a table contradicts, and reports it', () => {
    const diags: Diagnostic[] = [];
    const out = reconcilePrereqs([
      cp('kyto/0.1/E00/T00#D5', 'krepi/0.1/F01/T04#D4', { structured: true }),
      cp('krepi/0.1/F01/T04#D3', 'kyto/0.1/E00/T00', { structured: true, declared: true }),
    ], diags);
    expect(out).toHaveLength(2);
    expect(diags.map(d => [d.level, d.code])).toEqual([['warning', 'plan-prereq-two-way']]);
  });
});

describe('stage plan: kalyx 0.1 (whole file)', () => {
  const s = parseStagePlan(fixture('kalyx-0.1.md'), 'plans/kalyx-0.1.md', ctx)!;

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
      expect(e.structured).toBe(false);
      expect(e.label!.length).toBeLessThanOrEqual(160);
    }
  });
});

describe('stage plan: kyto 0.1 (whole file)', () => {
  const s = parseStagePlan(fixture('kyto-0.1.md'), 'plans/kyto-0.1.md', ctx)!;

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
    const table = s.edges.filter(e => e.kind === 'criterion-prereq' && e.structured && !e.declared);
    expect(table).toHaveLength(16);
    // The two D5 clauses labelled "前提：…" are declared prerequisites (parsePlans drops them as covered by the table).
    expect(s.edges.filter(e => e.declared).map(e => `${e.from}→${e.to}`)).toEqual([
      'kyto/0.1/E00/T00#D5→krepi/0.1/F01/T04', 'kyto/0.1/E00/T03#D5→krepi/0.1/F01/T04',
    ]);
    expect(has(table, 'kyto/0.1/E00/T01#D5', 'krepi/0.1/F01/T04#D4', 'criterion-prereq')).toBe(true);   // 同上
    expect(has(table, 'kyto/0.1/E00/T01#D5', 'kyto/0.1/M00/T01#D4', 'criterion-prereq')).toBe(true);
    expect(has(table, 'kyto/0.1/E00/T02#D5', 'kyto/0.1/M00/T02#D4', 'criterion-prereq')).toBe(true);
    expect(has(table, 'kyto/0.1/M00/T02#D1', 'kyto/0.1/E00/T02#D4', 'criterion-prereq')).toBe(true);
    const cross = table.find(e => e.to === 'krepi/0.1/F01/T04#D4')!;
    expect(cross.label).toBe('krepi/0.1/F01/T04 的 ADR（其 D4）已合入（跨项目）');
  });

  it('takes over from milestone 成果 and skips negated prerequisites', () => {
    expect(has(s.edges, 'kyto/0.1/H00', 'krepi/0.1/F00/T04', 'takes-over')).toBe(true);
    expect(has(s.edges, 'kyto/0.1/E00/T02', 'krepi/0.1/F01/T05', 'cross-ref')).toBe(true);    // "不等 krepi/0.1/F01/T05"
    expect(s.edges.some(e => e.from === 'kyto/0.1/E00/T02#D5' && e.to === 'krepi/0.1/F01/T05')).toBe(false);
    // D2's "与 krepi/0.1/F01/T05 D1 六项…的对应" is a correspondence, and the row says 不等 that task (data-plans-1 b).
    expect(s.edges.some(e => e.from.startsWith('kyto/0.1/E00/T02') && e.to.startsWith('krepi/') && e.kind === 'criterion-prereq')).toBe(false);
  });

  it('reads prose mentions as prerequisites only with an explicit marker', () => {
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
  const s = parseStagePlan(fixture('krepi-0.1-excerpt.md'), 'plans/krepi-0.1.md', ctx)!;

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
    // The excerpt has no queue and only V00: references to other milestones are reported, nothing else.
    expect(new Set(s.diagnostics.map(d => `${d.level}:${d.code}`))).toEqual(new Set(['info:plan-criteria-lead', 'error:plan-dep-undefined', 'error:plan-no-queue']));
    for (const d of s.diagnostics.filter(x => x.code === 'plan-dep-undefined')) expect(d.message).toMatch(/depends on undefined krepi\/0\.1\/(F\d\d|V(0[1-9]|1\d))\//);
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
    expect(k.displayName).toBe('casξ · krepi');
    expect(k.repo).toEqual({ owner: 'casxi-lab', name: 'krepi' });
    expect(k.versions.map(v => [v.id, v.stages, v.instantiated, v.phase])).toEqual([
      ['krepi@0.1', ['R01', 'R03'], true, 'planned'], ['krepi@0.2', ['R04'], false, 'future'],
      ['krepi@0.3', ['R05', 'R06'], false, 'future'], ['krepi@0.4', [], false, 'future'], ['krepi@0.5', [], false, 'future'],
    ]);
    expect(ver(k.versions, 'krepi@0.1')).toMatchObject({ plan: 'plans/krepi-0.1.md', statusPage: 'progress/projects/krepi-0.1.md', theme: '地基、常驻系统与首个应用' });
    expect(ver(k.versions, 'krepi@0.1').gate).toMatch(/^R03 System 侧收据/);
    expect(k.edges).toEqual([]);
    expect(k.diagnostics).toEqual([]);
  });

  it('kalyx: 同上 rows, 1.0 之后, R stages from the contents', () => {
    const k = plan('kalyx');
    expect(k.versions.map(v => v.id)).toEqual(['kalyx@0.1', 'kalyx@0.2', 'kalyx@0.3', 'kalyx@0.4', 'kalyx@0.5', 'kalyx@0.6', 'kalyx@0.7', 'kalyx@1.0', 'kalyx@1.0+']);
    expect(ver(k.versions, 'kalyx@1.0+')).toMatchObject({ version: '1.0 之后', instantiated: false, phase: 'future' });
    expect(ver(k.versions, 'kalyx@0.2')).toMatchObject({ instantiated: true, plan: 'plans/kalyx-0.2.md' });
    expect(ver(k.versions, 'kalyx@0.4').instantiated).toBe(false);
    // "同上" in 计划与状态 reads as the cell of the row above.
    expect(ver(k.versions, 'kalyx@0.3').planCell).toBe('[目标全集](kalyx-target-scope.md)，未实例化');
    expect(ver(k.versions, 'kalyx@0.6').planCell).toBe('[目标全集](kalyx-target-scope.md)，未实例化');
    expect(ver(k.versions, 'kalyx@1.0+').planCell).toBe('[目标全集](kalyx-target-scope.md)，未实例化');
    expect(ver(k.versions, 'kalyx@0.1').stages).toEqual(['R02']);
    expect(ver(k.versions, 'kalyx@0.3').stages).toEqual(['R03']);
  });

  it('kosmo: floating versions and the 配对与外部前提 column', () => {
    const k = plan('kosmo');
    expect(ver(k.versions, 'kosmo@0.6')).toMatchObject({ version: '编程与证明版', floating: true, title: 'kosmo 编程与证明版' });
    expect(ver(k.versions, 'kosmo@0.7')).toMatchObject({ version: '结构化数学版', floating: true });
    expect(ver(k.versions, 'kosmo@0.1').relationsCell).toBe('krepi 0.1 期间；kalyx `v0.1.0`');
    expect(kinds(k.edges)).toEqual({ 'version-prereq': 6, pairs: 5 });
    expect(has(k.edges, 'kosmo@0.1', 'krepi@0.1', 'version-prereq')).toBe(true);
    expect(has(k.edges, 'kosmo@0.1', 'kalyx@v0.1.0', 'version-prereq')).toBe(true);
    expect(has(k.edges, 'kosmo@0.3', 'kalyx@v0.3.0', 'version-prereq')).toBe(true);
    expect(has(k.edges, 'kosmo@0.7', 'kalyx@0.7', 'pairs')).toBe(true);
    expect(k.edges.some(e => e.from === 'kosmo@0.2' && e.to.startsWith('krepi/'))).toBe(false);   // "不以 … 为实例化前提"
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
    expect(p('krepi')).toMatchObject({ displayName: 'casξ · krepi', role: 'casξ 的操作系统', currentVersion: 'krepi@0.1', repo: { owner: 'casxi-lab', name: 'krepi', visibility: 'public' } });
    expect(p('kalyx').currentVersion).toBe('kalyx@0.2');
    expect(p('kyto').versions).toEqual(['kyto@0.1', 'kyto@0.2+']);
    expect(p('kamp').repo).toEqual({ owner: 'casxi-lab', name: 'kamp', visibility: 'private' });
    expect(p('build')).toMatchObject({ displayName: 'casxi-build', role: '协调仓库', repo: { owner: 'erthoaers', name: 'casxi-build' } });
    expect(facts.diagnostics).toEqual([]);
  });

  it('reads the project build from the repository table\'s row of casxi-lab/koine (原 casxi-build)', () => {
    // The table since the transfer (koine's docs/governance/repositories.md): the coordination
    // repository's row names koine and its former name; build keeps it, koine does not take it.
    const repositories = fixture('repositories-excerpt.md').replace(
      '| `casxi-build` | 整体施工图、接口协调、阶段计划、进度与版本引用 | 文档链接、状态一致性、提交钩子 | 规划初始化 | 已建立，本地 |',
      '| `casxi-lab/koine`（原 `casxi-build`） | 整体施工图、接口协调、阶段计划、进度与版本引用 | 文档链接、状态一致性、提交钩子 | 规划初始化 | 已建立，私有；2026-11-17 由 `erthoaers/casxi-build` 转移并改名 |',
    );
    expect(repositories).not.toBe(fixture('repositories-excerpt.md'));
    const moved = parseProjects(fixture('progress-README.md'), repositories, plans, ctx, []);
    const build = moved.projects.find(x => x.id === 'build')!;
    expect(build).toMatchObject({ displayName: 'casxi-build', state: 'active', repo: { owner: 'casxi-lab', name: 'koine', visibility: 'private' } });
    expect(build.src).toEqual(p('build').src);
    expect(moved.projects.find(x => x.id === 'koine')).toBeUndefined();
    expect(moved.diagnostics).toEqual([]);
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
    const r = parseKrepiScope('# krepi 目标全集\n', 'plans/krepi-target-scope.md', ctx, pages, fixture('krepi-target-codes-excerpt.md'));
    const by = (n: string) => r.items.find(i => i.name === n)!;
    const threads = by('线程、等待、上调与用户拷贝');
    expect(threads).toMatchObject({ id: 'scope:krepi:线程、等待、上调与用户拷贝', versions: ['krepi@0.2', 'krepi@0.3', 'krepi@0.5', 'krepi@0.7'], status: '未实例化' });
    expect(threads.version).toBeUndefined();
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
    const r = parseKrepiCodes(fixture('krepi-target-codes-excerpt.md'), 'plans/krepi-target-codes.md', ctx);
    expect(r.diagnostics).toEqual([]);
    const off = parseKrepiCodes(fixture('krepi-target-codes-excerpt.md').replace('| 0.6 | BP15 | 1 |', '| 0.6 | BP15、KO02 | 2 |'), 'plans/krepi-target-codes.md', ctx);
    expect(off.diagnostics.map(d => d.message)).toEqual(['plans/krepi-target-codes.md: 代码清单 0.6 states 2 and lists 2 codes, 1 land there by 落点; listed only: KO02']);
  });

  it('krepi: an item outside the numbered versions; the stated total of codes', () => {
    const r = parseKrepiScope(fixture('krepi-target-scope-flip-excerpt.md'), 'plans/krepi-target-scope.md', ctx);
    expect(r.items).toHaveLength(1);
    expect(r.items[0]).toMatchObject({ name: '翻盖整机的接入与验收', landing: '翻盖接入 HIL 之后的第一次实例化', versions: ['krepi@1.1'] });
    expect(r.items[0].codeParts!.map(p => p.label)).toEqual(['浮动', '余部']);
    expect(r.diagnostics).toEqual([]);
    const counted = parseKrepiScope(fixture('krepi-target-scope-flip-excerpt.md').replace('共 5 个代码', '共 6 个代码'), 'plans/krepi-target-scope.md', ctx, {}, fixture('krepi-target-codes-excerpt.md'));
    expect(counted.diagnostics.filter(d => d.code === 'scope-count-mismatch').map(d => d.message)).toEqual(['plans/krepi-target-scope.md: states 6 codes, the catalogue lists 5']);
  });

  it('kyto: no versions; instantiated items map to 0.1, the rest to 0.2 起', () => {
    const r = parseKytoScope(fixture('kyto-target-scope-excerpt.md'), 'plans/kyto-target-scope.md', ctx, 'kyto@0.2+', [], true);
    expect(r.items).toHaveLength(16);
    const by = (n: string) => r.items.find(i => i.name === n)!;
    expect(by('器件比较与选型')).toMatchObject({ version: 'kyto@0.1', instantiatedAs: ['kyto/0.1/E00'] });
    expect(by('HIL 输入注入与显示采集').versions).toEqual(['kyto@0.1', 'kyto@0.2+']);
    expect(by('HIL 输入注入与显示采集').version).toBeUndefined();
    expect(by('HIL 的 CM5 板型').version).toBe('kyto@0.2+');
    expect(by('样件验收').prerequisites).toHaveLength(1);
    expect(by('器件比较与选型').prerequisites).toEqual([]);
  });

  it('kalyx: codes placed by 整体落点 and 拆分的代码, named from the catalogue and the archive', () => {
    const r = parseKalyxScope(fixture('kalyx-target-scope-excerpt.md'), 'plans/kalyx-target-scope.md', ctx, fixture('cas-target-scope-excerpt.md'));
    expect(r.items).toHaveLength(172);
    const by = (c: string) => r.items.find(i => i.code === c)!;
    expect(by('BC-CONV')).toMatchObject({ title: 'BC-CONV 接口约定', version: 'kalyx@0.1' });
    expect(by('A1')).toMatchObject({ title: 'A1 初等函数补全', version: 'kalyx@0.5' });
    expect(by('X8').title).toBe('X8 渐近快速算术');
    expect(by('ENG-VEC').versions).toEqual(['kalyx@0.1', 'kalyx@0.2', 'kalyx@0.3']);
    expect(by('X7-SNAP').version).toBe('kalyx@1.0');
    expect(by('BC-TERMX').instantiatedAs).toEqual(['kalyx/0.2/F00', 'kalyx/0.2/F01', 'kalyx/0.2/F06', 'kalyx/0.2/V01']);
    expect(r.items.filter(i => i.versions.includes('kalyx@1.0+')).length).toBeGreaterThan(0);
    // Codes of domains outside the excerpted archive tables have no name: reported, not dropped.
    expect(r.diagnostics.every(d => d.code === 'scope-code-unnamed' && d.level === 'info')).toBe(true);
  });

  it('kosmo: code tables with landing lists and split parts', () => {
    const r = parseCodeScope('kosmo', fixture('kosmo-target-scope-excerpt.md'), 'plans/kosmo-target-scope.md', ctx);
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

describe('target-scope relations (coverage-3)', () => {
  // Versions in history: the old 条目 headers (lib/legacy.ts).
  const krepi = parseKrepiScope(fixture('krepi-target-scope-relations.md'), 'plans/krepi-target-scope.md', ctx, {}, undefined, true);
  const kyto = parseKytoScope(fixture('kyto-target-scope-excerpt.md'), 'plans/kyto-target-scope.md', ctx, 'kyto@0.2+', [], true);
  const items = [...krepi.items, ...kyto.items];
  const ids = new Set(items.map(i => i.id));
  const rel = scopeRelations(items, id => ids.has(id));
  const cross = krepiCrossProject(fixture('krepi-target-scope-relations.md'), 'plans/krepi-target-scope.md', ctx, id => ids.has(id));
  const S = (p: string, n: string) => `scope:${p}:${n}`;

  it('finds 「name」 references with their project and version prefixes', () => {
    expect(scopeRefs('kyto 目标全集「HIL 的 CM5 板型」（kyto 0.2）').map(r => [r.project, r.name])).toEqual([['kyto', 'HIL 的 CM5 板型']]);
    expect(scopeRefs('0.3「电源、热与生命周期设备」「整机验收」').map(r => [r.project, r.name])).toEqual([[undefined, '电源、热与生命周期设备'], [undefined, '整机验收']]);
    expect(rangeVersions('kyto', '横握 0.2–0.4；翻盖 0.3（`kyto/0.1/E00/T02`）', ['kyto@0.1', 'kyto@0.2', 'kyto@0.3', 'kyto@0.4'])).toEqual(['kyto@0.2', 'kyto@0.3', 'kyto@0.4']);
  });

  it('reads 前提 clauses: first-phrase references and explicit markers are prerequisites', () => {
    const pre = (from: string, to: string) => rel.some(e => e.from === from && e.to === to && e.kind === 'version-prereq' && e.targetScope && e.structured);
    const ref = (from: string, to: string) => rel.some(e => e.from === from && e.to === to && e.kind === 'cross-ref' && !e.structured);
    // the hardware the old roadmap drew as kyto → krepi 0.2 / 0.3 (edges 14–17)
    expect(pre(S('krepi', 'CM5 板级支持'), S('kyto', 'HIL 的 CM5 板型'))).toBe(true);
    expect(pre(S('krepi', 'CM5 板级支持'), S('kyto', 'CM5 载板首版'))).toBe(true);
    expect(pre(S('krepi', '电源、热与生命周期设备'), 'kyto/0.1/E00/T02')).toBe(true);
    expect(pre(S('krepi', '存储栈'), S('krepi', 'CM5 板级支持'))).toBe(true);          // "另以 0.2「CM5 板级支持」为前提"
    expect(pre(S('krepi', '安全生命周期'), S('krepi', '存储栈'))).toBe(true);          // "依赖「存储栈」的 …"
    // turned round: "…以本条目为前提" (kyto), "作为 0.3「整机验收」的前提" (krepi)
    expect(pre(S('krepi', '设备权限、输入与显示'), S('kyto', 'HIL 输入注入与显示采集'))).toBe(true);
    expect(pre(S('krepi', '整机验收'), S('kyto', 'HIL 的 CM5 板型'))).toBe(true);
    expect(pre(S('krepi', '整机验收'), S('krepi', 'CM5 板级支持'))).toBe(true);
    // placed or consulted, not waited on
    expect(ref(S('krepi', '多核收益与满载交互'), S('krepi', '整机验收'))).toBe(true);   // "在「整机验收」另测"
    expect(ref(S('krepi', '多核收益与满载交互'), S('krepi', '设备权限、输入与显示'))).toBe(true);
    expect(ref(S('krepi', '设备权限、输入与显示'), S('krepi', '产品屏与键盘驱动'))).toBe(true);
    expect(rel.some(e => e.from === S('krepi', '多核收益与满载交互') && e.to === S('krepi', '整机验收') && e.kind === 'version-prereq')).toBe(false);
    for (const e of rel) {
      expect(e.label!.length).toBeLessThanOrEqual(160);
      expect(e.src?.path).toMatch(/^plans\/(krepi|kyto)-target-scope\.md$/);
    }
  });

  it('reads the krepi 跨项目条目 table: krepi items of 落点 wait on what the row names', () => {
    const pre = (from: string, to: string) => cross.edges.some(e => e.from === from && e.to === to && e.kind === 'version-prereq' && e.targetScope);
    expect(pre(S('krepi', '设备权限、输入与显示'), S('kyto', 'HIL 输入注入与显示采集'))).toBe(true);
    expect(pre(S('krepi', 'CM5 板级支持'), S('kyto', 'HIL 的 CM5 板型'))).toBe(true);
    expect(pre(S('krepi', '整机验收'), S('kyto', '装配与散热'))).toBe(true);
    expect(pre(S('krepi', '整机验收'), 'kyto/0.1/M00/T01')).toBe(true);
    expect(pre(S('krepi', '设备权限、输入与显示'), 'kyto/0.1/E00/T03')).toBe(true);
    expect(pre(S('krepi', '产品屏与键盘驱动'), 'kyto/0.1/E00/T04')).toBe(true);
    // rows whose 落点 names only tasks ("`krepi/0.1/F00/T04` 起的 Pi 5 判据") are left to the stage plans
    expect(cross.edges.some(e => e.label?.startsWith('HIL 工具与实验台'))).toBe(false);
    expect(cross.edges.find(e => e.to === S('kyto', '装配与散热'))!.label).toMatch(/^装配与散热：CM5 与 kyto 载板的固定孔/);
    expect(cross.diagnostics.map(d => [d.level, d.code])).toEqual([['info', 'scope-cross-project-unresolved']]);
  });

  it('summarises them by version in parsePlans, apart from the task-level summaries', () => {
    const part = parsePlans({
      'plans/krepi.md': fixture('krepi.md'), 'plans/kyto.md': fixture('kyto.md'),
      'plans/krepi-target-scope.md': fixture('krepi-target-scope-relations.md'), 'plans/kyto-target-scope.md': fixture('kyto-target-scope-excerpt.md'),
      'progress/README.md': fixture('progress-README.md'), 'docs/governance/repositories.md': fixture('repositories-excerpt.md'),
    }, ctx, { legacy: true });
    const agg = (from: string, to: string) => part.edges.find(e => e.aggregate && e.targetScope && e.from === from && e.to === to && e.kind === 'version-prereq');
    // waiting side: the item's last version; prerequisite side: its first
    expect(agg('krepi@0.2', 'kyto@0.2+')).toMatchObject({ structured: true, label: expect.stringMatching(/^目标全集前提 ×\d+$/) });
    expect(agg('krepi@0.3', 'kyto@0.2+')).toBeDefined();
    expect(agg('krepi@0.3', 'kyto@0.1')).toBeDefined();
    expect(part.edges.filter(e => e.aggregate && !e.targetScope && e.from === 'krepi@0.2')).toEqual([]);
    // one edge per pair and kind; no reference where a prerequisite joins the same pair
    const keys = part.edges.filter(e => e.targetScope && !e.aggregate).map(e => `${e.from}→${e.to}→${e.kind}`);
    expect(new Set(keys).size).toBe(keys.length);
    const joined = new Set(part.edges.filter(e => e.targetScope && e.kind === 'version-prereq').map(e => `${e.from}→${e.to}`));
    expect(part.edges.filter(e => e.targetScope && e.kind === 'cross-ref' && joined.has(`${e.from}→${e.to}`))).toEqual([]);
  });

  it('keeps a target-scope version summary apart from a task-level one between the same versions', () => {
    const agg = (targetScope: boolean): Edge => ({
      from: 'krepi@0.2', to: 'kyto@0.1', kind: 'version-prereq', structured: true, label: 'x', aggregate: { count: 1, structured: 1 }, ...(targetScope ? { targetScope: true as const } : {}),
    });
    expect(dedupeEdges([agg(false), agg(true), agg(true)])).toHaveLength(2);
  });

  it('reports prerequisites stated both ways', () => {
    const krepiDoc = [
      '# krepi 目标全集', '', '### 0.5 开放平台 II', '',
      '| 条目 | 内容 | 覆盖需求 | 承接的旧任务 | 前提与待决定 | 状态 |', '| --- | --- | --- | --- | --- | --- |',
      '| 采集、外设控制与小组件 | 采集 | IF-15 | — | 真实器件判据以 kyto 目标全集「外置采集盒」的原型为前提；采集器件选型随采集盒原型（kyto 目标全集「采集与扩展器件」）；合盖事件见 0.5「桌面框架」 | 未实例化 |',
      '| 桌面框架 | 框架 | — | — | — | 未实例化 |',
    ].join('\n');
    const kytoDoc = [
      '# kyto 目标全集', '',
      '| 条目 | 内容 | 需求编号 | 前提与最早承接时点 | 状态 |', '| --- | --- | --- | --- | --- |',
      '| 采集与扩展器件 | 选型 | IF-15 | krepi 0.5「采集、外设控制与小组件」的 IF-15 规格 ADR | 未实例化 |',
      '| 外置采集盒 | 盒 | — | 「采集与扩展器件」 | 未实例化 |',
    ].join('\n');
    const part = parsePlans({
      'plans/krepi.md': fixture('krepi.md'), 'plans/kyto.md': fixture('kyto.md'),
      'plans/krepi-target-scope.md': krepiDoc, 'plans/kyto-target-scope.md': kytoDoc,
    }, ctx, { legacy: true });
    const kinds2 = part.edges.filter(e => e.targetScope && !e.aggregate).map(e => `${e.kind} ${e.from}→${e.to}`);
    expect(kinds2).toEqual(expect.arrayContaining([
      'version-prereq scope:krepi:采集、外设控制与小组件→scope:kyto:外置采集盒',
      'version-prereq scope:krepi:采集、外设控制与小组件→scope:kyto:采集与扩展器件',
      'cross-ref scope:krepi:采集、外设控制与小组件→scope:krepi:桌面框架',
      'version-prereq scope:kyto:采集与扩展器件→scope:krepi:采集、外设控制与小组件',
      'version-prereq scope:kyto:外置采集盒→scope:kyto:采集与扩展器件',
    ]));
    expect(kinds2).toHaveLength(5);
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
    'plans/kyto-0.1.md': fixture('kyto-0.1.md'),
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
    expect(get<PlanVersion>('kyto@0.2+').scopeItems).toContain('scope:kyto:HIL 的 CM5 板型');
    expect(get<Stage>('R03').versions).toEqual(['krepi@0.1', 'kalyx@0.3']);
    // The roadmap places R04/R05 work in kyto 0.1 ("产品屏与键盘的比较与选型在 kyto 0.1", "电源选型、CAD 工具与形态草模在
    // kyto 0.1"); R04's lock clause names kalyx 0.3 as a dependency, which does not carry R04 (data-plans-8).
    expect(get<Stage>('R04').versions).toEqual(['krepi@0.2', 'kosmo@0.1', 'kosmo@0.4', 'kyto@0.1']);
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
    expect(part.edges.some(e => e.declared)).toBe(false);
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
    expect(s.archived).toMatchObject({ day: '2026-11-10', statusPage: 'progress/archive/kyma-0.1.md' });
    expect(s.archived!.banner).toMatch(/^\*\*已冻结（2026-11-10）。\*\* 本页随 \[ADR-0036\]/);
    expect(s.archived!.goal).toMatch(/^0\.1 只做比较与选型/);
    expect(s.diagnostics.every(d => d.level === 'info')).toBe(true);
    // The same text at a live path is an ordinary stage plan.
    expect(parseStagePlan(fixture('kyma-0.1-archived.md'), 'plans/kyma-0.1.md', ctx)!.archived).toBeUndefined();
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
