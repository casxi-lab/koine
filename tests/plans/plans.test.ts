// Fixtures (tests/fixtures/plans/) are copied from casxi-build at c7bdb98:
// - kalyx-0.1.md, kyto-0.1.md, progress-README.md, roadmap.md, capabilities.md: whole files
//   (plans/kalyx-0.1.md, plans/kyto-0.1.md, progress/README.md, plans/roadmap.md, docs/product/capabilities.md)
// - krepi-0.1-excerpt.md: plans/krepi-0.1.md lines 1–4, 81–89, 366–387 and 534–545 (V00 and 取消的任务)
// - kosmo-0.1-consumers.md: plans/kosmo-0.1.md lines 1–2 and 122–137 (跨项目时点与排序原则)
// - krepi.md, kalyx.md, kosmo.md, kyto.md: plans/<p>.md lines 1–4 plus the 阶段/版本 section
//   (krepi 59–69, kalyx 34–48, kosmo 115–131, kyto 36–43)
// - repositories-excerpt.md: docs/governance/repositories.md lines 1–38
// - interfaces-excerpt.md: docs/architecture/interfaces.md lines 1–47
// - kyto-target-scope-excerpt.md: plans/kyto-target-scope.md lines 1–38
// - krepi-target-scope-excerpt.md: plans/krepi-target-scope.md lines 1–4 and 276–304 (### 0.2)
// - kalyx-target-scope-excerpt.md: plans/kalyx-target-scope.md lines 1–4, 49–99 and 319–359
// - cas-target-scope-excerpt.md: plans/archive/cas-target-scope.md lines 1–2, 75–89 and 142–173
// - kosmo-target-scope-excerpt.md: plans/kosmo-target-scope.md lines 1–4, 74–119 and 687–700
// - kyma-0.1-archived.md: plans/archive/kyma-0.1.md (whole file)

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Checkpoint, Criterion, Diagnostic, Edge, Entity, Milestone, Project, Stage, Task } from '../../shared/model.ts';
import { parseCtx } from '../../extractor/lib/context.ts';
import { parseMd } from '../../extractor/lib/md.ts';
import {
  parseCapabilities, parseInterfaces, parseKalyxScope, parseKosmoScope, parseKrepiScope, parseKytoScope,
  parsePlans, parseProjectPlan, parseProjects, parseRelations, parseRoadmap, parseStagePlan, planPaths, versionLabel,
  type PlanVersion,
} from '../../extractor/sources/plans.ts';
import { consumerTable } from '../../extractor/sources/plans-stage.ts';
import { landingVersions } from '../../extractor/sources/plans-scope.ts';
import { labelAround, parseBudget, parsePositions, splitCriteria, splitTop } from '../../extractor/sources/plans-util.ts';

const SHA = 'c7bdb985e364e31b0faf4fe334e566c271d4307e';
const ctx = parseCtx(SHA);
const fixture = (name: string) => readFileSync(new URL(`../fixtures/plans/${name}`, import.meta.url), 'utf8');
const kinds = (es: Edge[]) => es.reduce<Record<string, number>>((a, e) => ((a[`${e.kind}${e.structured ? '' : '~'}`] = (a[`${e.kind}${e.structured ? '' : '~'}`] ?? 0) + 1), a), {});
const has = (es: Edge[], from: string, to: string, kind: string) => es.some(e => e.from === from && e.to === to && e.kind === kind);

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
    expect(parseBudget('S；krepi 1 个 PR（casxi-build 的提案与 ADR 不计）')).toMatchObject({ size: 'S', prLimit: 1, prLimitText: 'krepi 1 个 PR（casxi-build 的提案与 ADR 不计）' });
    expect(parseBudget('M；≤3 批（casxi-build，每批 1 个 PR，不计 PR 预算）')).toMatchObject({ prLimit: 3, prLimitText: '≤3 批（casxi-build，每批 1 个 PR，不计 PR 预算）' });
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
    expect(has(s.edges, 'kalyx/0.1/F00/T00#D5', 'krepi/0.1/F05/T01#D1', 'criterion-prereq')).toBe(true);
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
    const table = s.edges.filter(e => e.kind === 'criterion-prereq' && e.structured);
    expect(table).toHaveLength(16);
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
    expect(has(s.edges, 'kyto/0.1/E00/T02#D2', 'krepi/0.1/F01/T05#D1', 'criterion-prereq')).toBe(true);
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

  it('turns consumers into criterion-level prerequisites on kosmo tasks', () => {
    expect(has(edges, 'krepi/0.1/F01/T03', 'kosmo/0.1/F04/T02', 'criterion-prereq')).toBe(true);
    expect(has(edges, 'krepi/0.1/F01/T05', 'kosmo/0.1/F04/T02#D1', 'criterion-prereq')).toBe(true);
    expect(has(edges, 'kyto/0.1/E00/T04', 'kosmo/0.1/F04/T02#D3', 'criterion-prereq')).toBe(true);
    expect(has(edges, 'kalyx/0.2/F00/T01', 'kosmo/0.1/F04/T00#D3', 'criterion-prereq')).toBe(true);
    expect(has(edges, 'krepi@0.1', 'kosmo@0.1', 'version-prereq')).toBe(true);
    expect(has(edges, 'krepi@0.2', 'kosmo/0.1/F04/T03', 'version-prereq')).toBe(true);
    expect(edges.every(e => e.structured)).toBe(true);
    expect(edges.find(e => e.from === 'krepi/0.1/F06/T00')!.label).toBe('作业竞态规则（B38）；最迟：开工之前');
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
  });

  it('kyto: the open-ended 0.2 起 row', () => {
    const k = plan('kyto');
    expect(k.versions.map(v => [v.id, v.version, v.instantiated])).toEqual([['kyto@0.1', '0.1', true], ['kyto@0.2+', '0.2 起', false]]);
  });

  it('reads the relation grammar of docs/metadata-schema.md §6', () => {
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

  it('lists every project with state, role and repository', () => {
    expect(facts.projects.map(x => [x.id, x.state])).toEqual([
      ['krepi', 'active'], ['kalyx', 'active'], ['kosmo', 'planned'], ['kyto', 'planned'],
      ['system', 'frozen'], ['cas', 'frozen'], ['kyma', 'archived'],
      ['kamp', 'repo-only'], ['krino', 'repo-only'], ['kyklo', 'repo-only'], ['build', 'active'],
    ]);
    expect(p('krepi')).toMatchObject({ displayName: 'casξ · krepi', role: 'casξ 的操作系统', currentVersion: 'krepi@0.1', repo: { owner: 'casxi-lab', name: 'krepi', visibility: 'public' } });
    expect(p('kalyx').currentVersion).toBe('kalyx@0.2');
    expect(p('kyto').versions).toEqual(['kyto@0.1', 'kyto@0.2+']);
    expect(p('kamp').repo).toEqual({ owner: 'casxi-lab', name: 'kamp', visibility: 'private' });
    expect(p('build')).toMatchObject({ displayName: 'casxi-build', role: '协调仓库', repo: { owner: 'erthoaers', name: 'casxi-build' } });
    expect(facts.diagnostics).toEqual([]);
  });

  it('dates frozen predecessors and names their successors', () => {
    expect(p('system')).toMatchObject({ frozenAt: { day: '2026-11-03', ref: 'ec8305c', adr: 'ADR-0017' }, successor: 'krepi', role: '冻结的 System 原型树' });
    expect(p('cas')).toMatchObject({ frozenAt: { day: '2026-11-05', ref: 'f2d2fba', adr: 'ADR-0024' }, successor: 'kalyx' });
    expect(p('kyma')).toMatchObject({ frozenAt: { day: '2026-11-10', ref: '3dd6dd9', adr: 'ADR-0036' }, successor: 'kyto', repo: { archived: true } });
    expect(facts.successors.map(s => `${s.from}→${s.to}`)).toEqual(['system→krepi', 'cas→kalyx', 'kyma→kyto']);
  });
});

describe('target scopes', () => {
  it('krepi: items keyed by name under ### 0.x', () => {
    const r = parseKrepiScope(fixture('krepi-target-scope-excerpt.md'), 'plans/krepi-target-scope.md', ctx);
    expect(r.items).toHaveLength(19);
    const cm5 = r.items.find(i => i.name === 'CM5 板级支持')!;
    expect(cm5).toMatchObject({ id: 'scope:krepi:CM5 板级支持', kind: 'scope-item', project: 'krepi', version: 'krepi@0.2', versions: ['krepi@0.2'], status: '未实例化' });
    expect(cm5.prerequisites.length).toBeGreaterThan(0);
    expect(r.diagnostics).toEqual([]);
  });

  it('kyto: no versions; instantiated items map to 0.1, the rest to 0.2 起', () => {
    const r = parseKytoScope(fixture('kyto-target-scope-excerpt.md'), 'plans/kyto-target-scope.md', ctx, 'kyto@0.2+');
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
    const r = parseKosmoScope(fixture('kosmo-target-scope-excerpt.md'), 'plans/kosmo-target-scope.md', ctx);
    const s01 = r.items.find(i => i.code === 'S01')!;
    expect(s01).toMatchObject({ id: 'scope:kosmo:S01', title: 'S01 显示协议 v0 与 Wayland 对照表', versions: ['kosmo@0.1', 'kosmo@0.4', 'kosmo@0.8', 'kosmo@1.0'], domain: 'S 显示协议与显示服务器' });
    expect(s01.version).toBeUndefined();
    expect(s01.text).toMatch(/^0\.1：路线与对象模型的决定/);
    expect(r.items.find(i => i.code === 'S02')).toMatchObject({ version: 'kosmo@0.1' });
    expect(r.items.every(i => /^[SK]\d{2}$/.test(i.code!))).toBe(true);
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
  const part = parsePlans(files, ctx);
  const get = <T extends Entity>(id: string) => part.entities.find(e => e.id === id) as T;

  it('joins stage plans into versions and stages into versions', () => {
    expect(get<PlanVersion>('kalyx@0.1')).toMatchObject({ milestones: ['kalyx/0.1/F00', 'kalyx/0.1/F01', 'kalyx/0.1/F02'], checkpoints: ['kalyx@v0.1.0'] });
    expect(get<PlanVersion>('kyto@0.2+').scopeItems).toContain('scope:kyto:HIL 的 CM5 板型');
    expect(get<Stage>('R03').versions).toEqual(['krepi@0.1', 'kalyx@0.3']);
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
    const agg = part.edges.find(e => e.from === 'kyto@0.1' && e.to === 'krepi@0.1' && e.kind === 'criterion-prereq')!;
    expect(agg).toMatchObject({ structured: true });
    expect(agg.label).toMatch(/^判据级前提 ×\d+（表格 4）$/);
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
      'plans/archive/cas-target-scope.md', 'plans/kyto-target-scope.md', 'progress/README.md', 'docs/x.md'])).toEqual([
      'plans/archive/cas-0.5.md', 'plans/archive/cas-target-scope.md', 'plans/archive/kyma-0.1.md', 'plans/krepi-0.1.md', 'plans/krepi.md',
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
    // Task-level edges to the retired kyto/0.1/F00/… ids stay (the join drops them); no aggregates from them.
    expect(part.edges.some(e => e.from.startsWith('kyma/0.1/') && e.to.startsWith('kyto/0.1/F00/'))).toBe(true);
    expect(part.edges.some(e => e.aggregate && e.from === 'kyma@0.1')).toBe(false);
    expect(part.diagnostics.filter(d => d.code === 'plan-ref-unresolved' && d.src?.path === PATH).every(d => d.level === 'info')).toBe(true);
    expect(part.diagnostics.some(d => d.code === 'plan-version-row-missing')).toBe(false);
  });
});
