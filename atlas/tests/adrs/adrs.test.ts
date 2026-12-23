// Fixtures (tests/fixtures/adrs/) are copied from casxi-build docs/decisions/ at c7bdb98:
// - whole files: 0001, 0003, 0004, 0008-native-runtime-providers (the redirect stub), 0009, 0010,
//   0022, 0030, 0036, 0040 (same file names)
// - 0025-excerpt.md: 0025-kalyx-foundation-interfaces.md lines 1–20, 77–80, 135–138, 327–330, 367–369
// - 0037-excerpt.md: 0037-kalyx-term-core-extension-and-algebraic-numbers.md lines 1–29, 86–109,
//   182–200, 321–330, 467–470, 491–493
// - synthetic-front-matter.md: SYNTHETIC ADR with the front matter of docs/governance/metadata.md#adr
//   (no casxi-build ADR has front matter yet)
// Oracle for the real-repository tests: casxi-atlas-survey/adrs.md tables A and B and §5.

import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { parseCtx, Snapshot, type ExtractCtx } from '../../extractor/lib/context.ts';
import { GitRepo } from '../../extractor/lib/git.ts';
import { parseMetadataRules } from '../../extractor/lib/metadata.ts';
import { isRepo, repoDir } from '../../extractor/lib/repos.ts';
import { expandNumberList, parseConcludes, parseDelivers, partOf, proseRelations, titleProjects } from '../../extractor/old-reading/adrs.ts';
import {
  adrHistory, decisionAnchor, extractAdrs, linkAdrs, parseAdr, parseAdrDate, parseAdrStatus, parseBaselines, resolveAdrLink,
  type AdrsPart, type AdrX, type DecisionX, type ParsedAdr,
} from '../../extractor/sources/adrs.ts';

const SHA = 'c7bdb985e364e31b0faf4fe334e566c271d4307e';
const ctx = parseCtx(SHA);
const fixture = (name: string) => readFileSync(new URL(`../fixtures/adrs/${name}`, import.meta.url), 'utf8');
const parse = (name: string, file = name): ParsedAdr => parseAdr(fixture(name), `docs/decisions/${file}`, ctx);
/** The rules of a copy of koine's docs/governance/metadata.md (tests/fixtures/lib/metadata.md): the front matter's `status` values. */
const RULES = parseMetadataRules(readFileSync(new URL('../fixtures/lib/metadata.md', import.meta.url), 'utf8'), ctx).rules;
const rels = (a: AdrX) => a.relations.map(r => [r.type, r.to, r.part ?? '']);
const notInfo = (p: { diagnostics: { level: string }[] }) => p.diagnostics.filter(d => d.level !== 'info');
const rel = (raw: string) => proseRelations(raw, { self: 'ADR-0099', label: '关系', source: 'relations', line: 1 }).map(r => [r.type, r.to, r.part]);

describe('helpers', () => {
  it('reads three-digit owner-decision ids in conclusions, not four-digit ones (OD-D108)', () => {
    // OD_RE: owner-decision ids take 2–3 digits (docs/governance/metadata.md#引用的写法).
    expect(parseConcludes('对 OD-D104 作出结论；OD-D99、OD-D105 由本 ADR 结案。')).toEqual(['OD-D104', 'OD-D99', 'OD-D105']);
    expect(parseConcludes('结案 OD-D106、OD-D107。')).toEqual(['OD-D106', 'OD-D107']);
    expect(parseConcludes('对 OD-D1000 作出结论；结案 OD-D1001。')).toEqual([]);
  });

  it('reads three-digit owner-decision ids in a decision title\'s note "（OD-… 的结论）", not four-digit ones (OD-D108)', () => {
    const text = [
      '# ADR-0099：演示', '', '- 日期：2026-11-28（America/Los_Angeles）。', '- 状态：已采纳。', '', '## 决策', '',
      '1. **甲（OD-D104、OD-D105 的结论）。** 甲的正文。', '2. **乙（OD-D1000 的结论）。** 乙的正文。', '',
    ].join('\n');
    expect(parseAdr(text, 'docs/decisions/0099-demo.md', ctx).adr.concludes).toEqual(['OD-D104', 'OD-D105']);
  });

  it('parses every 日期 variant', () => {
    expect(parseAdrDate('2026-10-07（America/Los_Angeles）')).toEqual({ day: '2026-10-07', exact: true });
    expect(parseAdrDate('2026-10-08。')).toEqual({ day: '2026-10-08', exact: true });
    expect(parseAdrDate('2026-10-13')).toEqual({ day: '2026-10-13', exact: true });
    expect(parseAdrDate('2026-11-06（America/Los_Angeles）；负责人的决定作于 2026-11-05 至 11-06。'))
      .toEqual({ day: '2026-11-06', decidedDays: { from: '2026-11-05', to: '2026-11-06' }, exact: true });
    expect(parseAdrDate('2026-11-08（America/Los_Angeles）；负责人的决定作于 2026-11-08。'))
      .toEqual({ day: '2026-11-08', decidedDays: { from: '2026-11-08', to: '2026-11-08' }, exact: true });
    expect(parseAdrDate('2026-11-10（America/Los_Angeles）；负责人的决定作于同日。').decidedDays).toEqual({ from: '2026-11-10', to: '2026-11-10' });
    expect(parseAdrDate('2026-11-11（America/Los_Angeles）；负责人的决定与 krepi 的会签都作于同日。').decidedDays).toEqual({ from: '2026-11-11', to: '2026-11-11' });
    expect(parseAdrDate('约 2026-11-12 前后')).toEqual({ day: '2026-11-12', exact: false });
  });

  it('reads the 日期 forms of ADR-0041 and ADR-0042 and keeps drift for the rest', () => {
    // ADR-0042 (casxi-build 6ee2e93): the owner's requests and decisions.
    expect(parseAdrDate('2026-11-12（America/Los_Angeles）；负责人的要求与决定作于 2026-11-11。'))
      .toEqual({ day: '2026-11-12', decidedDays: { from: '2026-11-11', to: '2026-11-11' }, exact: true });
    // ADR-0041: further groups of answers, 同日 meaning the day stated last.
    expect(parseAdrDate('2026-11-12（America/Los_Angeles）；负责人的决定作于 2026-11-11，起草前另问的五题、打印机一问与 krepi 评审意见中待负责人定的四项同日回答；krepi、kosmo 第二轮评审中交负责人的六项 2026-11-12 回答。'))
      .toEqual({ day: '2026-11-12', decidedDays: { from: '2026-11-11', to: '2026-11-12' }, exact: true });
    expect(parseAdrDate('2026-11-12；负责人的决定作于同日，评审中的两项同日回答。'))
      .toEqual({ day: '2026-11-12', decidedDays: { from: '2026-11-12', to: '2026-11-12' }, exact: true });
    // Drift: other wording, a decision after the ADR's day, a range that ends before it starts,
    // an answer clause without a day or without a subject.
    expect(parseAdrDate('2026-11-12（America/Los_Angeles）；负责人在会话中决定。')).toEqual({ day: '2026-11-12', exact: false });
    expect(parseAdrDate('2026-11-10；负责人的决定作于 2026-11-11。'))
      .toEqual({ day: '2026-11-10', decidedDays: { from: '2026-11-11', to: '2026-11-11' }, exact: false });
    expect(parseAdrDate('2026-11-10；负责人的决定作于 2026-11-09 至 11-08。')).toEqual({ day: '2026-11-10', exact: false });
    expect(parseAdrDate('2026-11-12；负责人的决定作于 2026-11-11，其余各题随后回答。').exact).toBe(false);
    expect(parseAdrDate('2026-11-12；负责人的决定作于 2026-11-11，2026-11-12 回答。').exact).toBe(false);
    expect(parseAdrDate('2026-11-12；负责人的决定作于 2026-11-11。另见记录。').exact).toBe(false);
  });

  it('resolves links against the decision file; an in-page link names no other document', () => {
    const file = 'docs/decisions/0036-kyma-into-kyto-and-hil.md';
    expect(resolveAdrLink('#不采纳的方案')).toBeUndefined();
    expect(resolveAdrLink('#不采纳的方案', file)).toEqual({ path: file, anchor: '不采纳的方案' });
    expect(resolveAdrLink('../../plans/kyto-0.1.md#推进队列', file)).toEqual({ path: 'plans/kyto-0.1.md', anchor: '推进队列' });
    expect(resolveAdrLink('0031-kyma-kyto-hardware-line.md')).toEqual({ path: 'docs/decisions/0031-kyma-kyto-hardware-line.md' });
    // ADR-0036's 依据 links "[不采纳的方案](#不采纳的方案)" (data-adrs-records-12): not a basis document.
    const { adr } = parse('0036-kyma-into-kyto-and-hil.md');
    expect(adr.basisDocs).toEqual([]);
  });

  it('maps status heads', () => {
    expect(parseAdrStatus('ACCEPTED，依据用户本次明确选择。')).toEqual({ status: 'accepted', head: 'ACCEPTED', known: true });
    expect(parseAdrStatus('架构方向已采纳；执行状态在项目记录维护。').head).toBe('架构方向已采纳');
    expect(parseAdrStatus('采纳设计；依赖审计与移植验收独立').status).toBe('accepted');
    expect(parseAdrStatus('已采纳（经负责人批准后合并）。').head).toBe('已采纳');
    expect(parseAdrStatus('部分取代：决策 3 由 ADR-0050 取代。').status).toBe('partially-superseded');
    expect(parseAdrStatus('已被 ADR-0050 取代。').status).toBe('superseded');
    expect(parseAdrStatus('提议，待负责人批准。').status).toBe('proposed');
    expect(parseAdrStatus('讨论中').known).toBe(false);
  });

  it('reads part phrases', () => {
    expect(partOf(' 决策 3 的 P2。')).toBe('决策 3 的 P2');
    expect(partOf(' 的 OM-2、OM-3      、OM-7     与 ')).toBe('OM-2、OM-3、OM-7');
    expect(partOf(' ① 的 R-T5、R-T6 与“随选定一并确认”第 (1) 项')).toBe('① 的 R-T5、R-T6');
    expect(partOf(' 第 5 节风险 10 中')).toBe('第 5 节风险 10');
    expect(partOf(' 复核条件第 1、2、6 条在 0.2 的读法')).toBe('复核条件第 1、2、6 条');
    expect(partOf('“默认”第 3 项的线数')).toBe('“默认”第 3 项');
    expect(partOf(' 决策 13 第 3 小点与')).toBe('决策 13 第 3 小点');
    expect(partOf(' 决策 5(b) 的做法')).toBe('决策 5(b)');
    expect(partOf(' 决策 10 中 0.1 的阶段门')).toBe('决策 10');
    expect(partOf(' 决策 5–9 之内选择')).toBe('决策 5–9');
    expect(partOf(' 的 0.5 地基工作')).toBe('');
    expect(partOf(' 的开放应用平台')).toBe('');
  });

  it('expands numbers, anchors decisions and reads delivers, concludes and baselines', () => {
    expect(expandNumberList('5–7、9')).toEqual(['5', '6', '7', '9']);
    expect(expandNumberList('4、7')).toEqual(['4', '7']);
    expect(['15', 'D1-a', 'G5-G6', 'O2-O5', '①', '④'].map(decisionAnchor)).toEqual(['d15', 'd1-a', 'g5-g6', 'o2-o5', 'q1', 'q4']);
    expect(parseDelivers('交付 `krepi/0.1/F01/T00` D3–D5（D6 是 1 个 krepi PR）。')).toEqual(['krepi/0.1/F01/T00#D3', 'krepi/0.1/F01/T00#D4', 'krepi/0.1/F01/T00#D5']);
    expect(parseDelivers('交付 `kalyx/0.2/F00/T02` 的 D1–D4（批 1）')).toHaveLength(4);
    expect(parseDelivers('交付 `krepi/0.1/F01/T03` D3、D4、D5')).toEqual(['krepi/0.1/F01/T03#D3', 'krepi/0.1/F01/T03#D4', 'krepi/0.1/F01/T03#D5']);
    expect(parseConcludes('对 OD-K14（原 OD-02）作出结论。')).toEqual(['OD-K14']);
    expect(parseConcludes('对 OD-K23、OD-K24 作出结论，含原 OD-24 的文件系统后端选型。')).toEqual(['OD-K23', 'OD-K24']);
    expect(parseConcludes('对 [ADR-0024](0024-kalyx-refoundation.md) 决策 13 登记的 OD-C01 作出结论：取 (a)')).toEqual(['OD-C01']);
    expect(parseConcludes('结案 OD-K03（[krepi 0.1 状态](x.md)）。')).toEqual(['OD-K03']);
    expect(parseConcludes('OD-U03（0.2 起的版本划分）由本 ADR 结案（决策 6）。')).toEqual(['OD-U03']);
    expect(parseConcludes('决策 9 的待决定事项（OD-K01、OD-K07 由本 ADR 作出结论，另登记 OD-K08–OD-K10）')).toEqual(['OD-K01', 'OD-K07']);
    expect(parseConcludes('登记 OD-K26（决策 7）')).toEqual([]);
    // Verdicts that follow the ODs (ADR-0024 决策 14, ADR-0030 状态, ADR-0031 决策 7).
    expect(parseConcludes('- OD-K06 结案：不迁移，按本 ADR 重建。\n- OD-K10 随冻结结案：casxi-cas 不再升级。')).toEqual(['OD-K06', 'OD-K10']);
    expect(parseConcludes('结案与改写：OD-K06、OD-K09、OD-K10 按决策 14 结案；拆仓触发第 5 条与 OD-K11 按决策 14 改写。')).toEqual(['OD-K06', 'OD-K09', 'OD-K10']);
    expect(parseConcludes('OD-U02 登记时即已决定，OD-U01、OD-U04、OD-U05 由决定 5 回答，本 ADR 合入之前没有待回答的问题。')).toEqual(['OD-U01', 'OD-U04', 'OD-U05']);
    expect(parseConcludes('7. OD-K03 由此结案，取复核方案 B。')).toEqual(['OD-K03']);
    // Not verdicts: before or after a conclusion, not yet, an earlier ADR's, quoted, or a rewrite.
    expect(parseConcludes('待 OD-K05 结案后再写；OD-C01 结案前不实例化；OD-K09 未结案。')).toEqual([]);
    expect(parseConcludes('OD-K06 已由 ADR-0024 结案；OD-K11 相应改写；改为“OD-C01 决定拆出共享形式化工具仓时”。')).toEqual([]);
    expect(parseConcludes('OD-C01 须在 0.2 实例化之前决定；终端前端由负责人对 OD-U01 的回答加入。')).toEqual([]);
    expect(parseBaselines('casxi-build main@`498c8ad`；krepi main@`80b53df`；casxi-cas@`f2d2fba`（冻结点）；`casxi-lab/kyma` main@`3dd6dd9`；kalyx@`2e3b859`（main 已到 `fcda051`）；krepi@`e823ddc`', 1)
      .map(b => [b.repo, b.ref ?? '', b.sha, b.primary])).toEqual([
      ['casxi-build', 'main', '498c8ad', true], ['krepi', 'main', '80b53df', true], ['casxi-cas', '', 'f2d2fba', true],
      ['kyma', 'main', '3dd6dd9', true], ['kalyx', '', '2e3b859', true], ['krepi', '', 'e823ddc', false],
    ]);
    expect(titleProjects('CAS 在 kalyx 从地基重建')).toEqual(['kalyx', 'cas']);
    expect(titleProjects('kyma 并入 kyto，HIL 归入 kyto')).toEqual(['kyto', 'kyma']);
    expect(titleProjects('System 重新立项为 krepi')).toEqual(['krepi', 'system']);
    expect(titleProjects('kamp、krino、kyklo 建仓')).toEqual(['kamp', 'krino', 'kyklo']);
  });

  it('derives relations from 关系 prose (verbs, brackets, negations, boilerplate)', () => {
    expect(rel('修订 [ADR-0017](0017-krepi-refoundation.md) 决策 3 中 CAS 迁入 kalyx 的安排（决策 14）；kosmo 与 kalyx 的建立和命名不变。'))
      .toEqual([['revises', 'ADR-0017', '决策 3']]);
    expect(rel('细化 [ADR-0005](0005-a.md) 的微内核正确性目标，与 [ADR-0006](0006-a.md) 和 [ADR-0007](0007-a.md) 并行；不替代应用侧的 Lean/Lake 集成。'))
      .toEqual([['refines', 'ADR-0005', ''], ['consistent-with', 'ADR-0006', ''], ['consistent-with', 'ADR-0007', '']]);
    expect(rel('在 [ADR-0017](a.md) 决策 11 与 [ADR-0018](b.md) 决策 3 之内选择。与 [ADR-0020](c.md) 一致：其 P19 …'))
      .toEqual([['within', 'ADR-0017', '决策 11'], ['within', 'ADR-0018', '决策 3'], ['consistent-with', 'ADR-0020', '']]);
    expect(rel('把 [ADR-0008](a.md) 在 System 中采用的路线推广到 CAS；修改 [版本计划](b.md) 中的规则。')).toEqual([['generalizes', 'ADR-0008', '']]);
    expect(rel('不修订 ADR-0019、[ADR-0023](a.md) 与 [ADR-0028](b.md)（决策 18）；上列 ADR 的正文不改。'))
      .toEqual([['keeps', 'ADR-0019', ''], ['keeps', 'ADR-0023', ''], ['keeps', 'ADR-0028', '']]);
    expect(rel('ADR-0017 正文不改。本决策是证明门工具的变化，与 ADR-0010 决策 4 无关。')).toEqual([]);
    expect(rel('[ADR-0003](a.md) 决策 5 的读法。')).toEqual([['reinterprets', 'ADR-0003', '决策 5']]);
    expect(rel('补充 [ADR-0018](a.md) 决策 5(b) 的做法（决策 4、7）与决策 15 中 [ADR-0008](b.md) 决策 1、3 的读法（决策 8）'))
      .toEqual([['supplements', 'ADR-0018', '决策 5(b)'], ['reinterprets', 'ADR-0008', '决策 1、3']]);
    expect(rel('取代 [ADR-0013](a.md) 决策 7 中“system/M15–M19 不得复用”的部分。')).toEqual([['partially-supersedes', 'ADR-0013', '决策 7']]);
    // Refs inside quotes are quoted text; refs inside parentheses are not governed by the outer verb.
    expect(rel('修订 [ADR-0036](a.md)：第 1 条“ADR-0004 不变：…”失效。')).toEqual([['revises', 'ADR-0036', '第 1 条']]);
    expect(rel('补充 [ADR-0016](a.md)：TS 适用于 kosmo（同 [ADR-0024](b.md) 决策 7 对 kalyx 的做法）。')).toEqual([['supplements', 'ADR-0016', '']]);
    // Sub-bullets: continuation clauses add parts; an implicit verb targets the bullet's subject.
    expect(rel('- 修订 [ADR-0017](a.md)：决策 9 的待决定事项；决策 10 中 0.1 的阶段门；复核条件中“…”一条由本 ADR 的复核条件取代。补充决策 6 的形式化组织。ADR-0017 正文不改。'))
      .toEqual([['revises', 'ADR-0017', '决策 9；决策 10；复核条件'], ['supplements', 'ADR-0017', '决策 6']]);
  });
});

describe('ADR files', () => {
  it('reads era-0 ADR-0001: prose decision and a dated free paragraph as later change', () => {
    const { adr, decisions, diagnostics } = parse('0001-multi-repository.md');
    expect(adr).toEqual(expect.objectContaining({
      id: 'ADR-0001', number: 1, title: '独立仓库与施工协调仓库', day: '2026-10-07', status: 'accepted', statusHead: 'ACCEPTED',
      projects: ['build'], projectsFrom: 'curated', scheme: 'prose', decisionCount: 1, fromFrontMatter: false,
      header: [{ label: '日期', value: '2026-10-07（America/Los_Angeles）' }, { label: '状态', value: 'ACCEPTED，依据用户本次明确选择。' }],
    }));
    expect(adr.laterChanges).toMatch(/^2026-10-08 命名补充/);
    expect(decisions).toEqual([expect.objectContaining({ id: 'ADR-0001#1', key: '1', anchor: 'd1', scheme: 'prose', title: adr.title })]);
    expect(decisions[0].src).toEqual({ repo: 'casxi-build', path: 'docs/decisions/0001-multi-repository.md', sha: SHA, line: 8, endLine: 12, anchor: '决策' });
    expect(decisions[0].text).toMatch(/^Calculator 采用多个独立 Git 项目/);
    expect(notInfo({ diagnostics })).toEqual([]);
  });

  it('reads ADR-0003: plain numbered decisions, undated later changes, the 后续细化 note', () => {
    const p = parse('0003-extensible-application-platform.md');
    expect(p.adr).toEqual(expect.objectContaining({ day: '2026-10-08', statusHead: '架构方向已采纳', scheme: 'numbered', decisionCount: 7 }));
    expect(p.decisions.map(d => d.key)).toEqual(['1', '2', '3', '4', '5', '6', '7']);
    expect(p.decisions[1].title).toBe('内核提供任务、内存、句柄、通信、事件等待和时间等机制');
    expect(p.adr.relations).toEqual([]);
    expect(p.adr.header.map(h => h.label)).toEqual(['日期', '状态', '后续变更', '后续细化', '背景']);
    expect(p.adr.laterChanges!.match(/ADR-\d{4}/g)).toEqual(expect.arrayContaining(['ADR-0004', 'ADR-0006']));
  });

  it('reads ADR-0004: 替代范围 as a partial supersession and the ADR-0039 note', () => {
    const { adr } = parse('0004-raspberry-pi-5-platform.md');
    expect(adr).toEqual(expect.objectContaining({ scheme: 'prose', decisionCount: 1, projects: ['system', 'krepi', 'kyto'] }));
    expect(rels(adr)).toEqual([['partially-supersedes', 'ADR-0003', '第 1 项']]);
    expect(adr.relations[0]).toEqual(expect.objectContaining({ verb: '替代范围', source: 'header', structured: false, line: 5 }));
    expect(adr.laterChanges).toMatch(/^2026-11-11 .*ADR-0039/);
  });

  it('reads the redirect stub and ADR-0009', () => {
    const alias = parse('0008-native-runtime-providers.md');
    expect(alias.adr).toEqual(expect.objectContaining({
      id: 'docs/decisions/0008-native-runtime-providers.md', number: 8, status: 'redirect', scheme: 'redirect',
      redirectTo: 'ADR-0009', title: '原生运行时提供者决策的历史入口', decisions: [],
    }));
    expect(alias.diagnostics).toEqual([]);
    const nine = parse('0009-native-runtime-providers.md');
    expect(nine.adr).toEqual(expect.objectContaining({ id: 'ADR-0009', day: '2026-10-13', statusHead: '采纳设计', scheme: 'prose', decisionCount: 1 }));
    expect(rels(nine.adr)).toEqual([['related', 'ADR-0007', '']]);
  });

  it('reads ADR-0010: bold decisions, the `## 后续变更` section, a generalisation', () => {
    const { adr, decisions } = parse('0010-cas-foundations-and-formal-verification.md');
    expect(adr).toEqual(expect.objectContaining({ scheme: 'bold', decisionCount: 5, projects: ['cas'], projectsFrom: 'title' }));
    expect(decisions.map(d => d.title)).toEqual(['0.5.0 只做地基', 'CAS 引入形式化证明', '大整数后端保留并列入可信边界', '性能节奏暂停', '功能验收与形式化验收分开记录']);
    expect(rels(adr)).toEqual([['generalizes', 'ADR-0008', '']]);
    expect(adr.laterChanges).toMatch(/^同日（2026-10-13），用户决定/);
    expect(adr.authorities.map(a => a.path)).toEqual(['progress/archive/cas-features.md', 'progress/archive/cas-0.5.md']);
  });

  it('reads ADR-0022: delivers, concludes, a reading of another ADR, proposal and records in 依据', () => {
    const { adr, decisions } = parse('0022-krepi-extraction-blockers.md');
    expect(adr).toEqual(expect.objectContaining({ scheme: 'bold', decisionCount: 10, projects: ['krepi'] }));
    expect(adr.delivers).toEqual(['krepi/0.1/F01/T06#D3']);
    expect(adr.concludes).toEqual(['OD-K14']);
    expect(rels(adr)).toEqual([['supplements', 'ADR-0018', '决策 5(b)；决策 15'], ['reinterprets', 'ADR-0008', '决策 1、3']]);
    expect(adr.relations[0].decisions).toEqual(['4', '7', '8']);
    expect(adr.basis).toEqual([
      'docs/proposals/krepi-extraction-blockers.md',
      'progress/history/krepi/2026-11-04-f01-t06-start.md',
      'progress/history/krepi/2026-11-05-f01-decisions.md',
    ]);
    expect(decisions[7]).toEqual(expect.objectContaining({ key: '8', title: 'ADR-0008 决策 1、3 在 krepi 中的读法', note: '补充 ADR-0018 决策 15' }));
  });

  it('reads ADR-0025 (excerpt): circled decisions', () => {
    const { adr, decisions } = parse('0025-excerpt.md', '0025-kalyx-foundation-interfaces.md');
    expect(adr).toEqual(expect.objectContaining({ scheme: 'circled', decisionCount: 4, projects: ['kalyx'] }));
    expect(decisions.map(d => [d.id, d.title, d.anchor, d.src?.line, d.src?.anchor])).toEqual([
      ['ADR-0025#①', '项表示', 'q1', 17, '-项表示'],
      ['ADR-0025#②', '系数域 trait', 'q2', 21, '-系数域-trait'],
      ['ADR-0025#③', '上下文 API', 'q3', 25, '-上下文-api'],
      ['ADR-0025#④', '错误种类', 'q4', 29, '-错误种类'],
    ]);
    expect(adr.delivers).toEqual(['kalyx/0.1/F01/T00#D2', 'kalyx/0.1/F01/T00#D3']);
    expect(rels(adr)).toEqual([['within', 'ADR-0024', '决策 5–9；决策 6'], ['related', 'ADR-0019', '决策 2 的 A0–A4']]);
    expect(adr.basisAdrs).toEqual(['ADR-0024']);
    expect(adr.baselines.map(b => `${b.repo}@${b.sha}`)).toEqual(['kalyx@182fa26', 'casxi-build@6031596', 'casxi-cas@f2d2fba26cbf09474e6df8e59650014ae58dec78']);
  });

  it('reads ADR-0030: grouped decisions with tags, owner decisions, kept ADRs', () => {
    const { adr, decisions } = parse('0030-kosmo-project.md');
    expect(adr).toEqual(expect.objectContaining({
      scheme: 'grouped', decisionCount: 14, day: '2026-11-08', decidedDays: { from: '2026-11-08', to: '2026-11-08' },
      projects: ['kosmo', 'krepi'], projectsFrom: 'title+body', publicWording: true,
    }));
    expect(decisions.map(d => d.tag)).toEqual([
      '负责人已定', '负责人已定', '负责人已定', '负责人已定', '负责人已定', '负责人已定', '负责人已定', '负责人已定', '负责人已定',
      '规则推出', '负责人已定', '负责人已定', '推荐默认', '规则推出',
    ]);
    expect(decisions[3]).toEqual(expect.objectContaining({ key: '4', group: '线数（负责人已定，决定 2）', title: 'kosmo 开第四条工作线，至多 1 条' }));
    expect(decisions[11].title).toBe('设备管理界面（CAP-18：文件组织、容量、电量与充电、背光与自动休眠）与受限模式界面（CAP-19：可见的标示，进入与…');
    expect(decisions[12]).toEqual(expect.objectContaining({ title: '其余按规则或先例定的事项', note: '推荐默认，负责人 2026-11-08 照写接受，决定 5' }));
    expect(adr.ownerDecisions.map(o => o.n)).toEqual([1, 2, 3, 4, 5]);
    expect(rels(adr)).toEqual([
      ['supplements', 'ADR-0016', ''], ['keeps', 'ADR-0017', '决策 3'], ['keeps', 'ADR-0024', '“默认”第 3 项'],
      ['related', 'ADR-0028', ''], ['keeps', 'ADR-0029', ''],
    ]);
    expect(adr.baselines.filter(b => b.primary).map(b => b.repo)).toEqual(['casxi-build', 'kosmo', 'kalyx']);
  });

  it('reads ADR-0036: steps of decision 15, owner-only later changes, revisions with parts', () => {
    const { adr, decisions } = parse('0036-kyma-into-kyto-and-hil.md');
    expect(adr).toEqual(expect.objectContaining({ scheme: 'grouped', decisionCount: 15, projects: ['kyto', 'kyma', 'krepi'] }));
    expect(decisions[14].steps?.map(s => s.anchor)).toEqual(['d15-s1', 'd15-s2', 'd15-s3', 'd15-s4', 'd15-s5']);
    expect(rels(adr)).toEqual([
      ['revises', 'ADR-0031', '决策 1；决策 6；决策 7；决策 8；决策 9；决策 11；决策 12；决策 13；决策 15'],
      ['revises', 'ADR-0018', '决策 9'], ['revises', 'ADR-0002', ''], ['supplements', 'ADR-0016', ''],
    ]);
    expect(adr.ownerDecisions).toHaveLength(6);
  });

  it('reads ADR-0037 (excerpt): D items and their lettered sub-decisions', () => {
    const { adr, decisions } = parse('0037-excerpt.md', '0037-kalyx-term-core-extension-and-algebraic-numbers.md');
    expect(adr).toEqual(expect.objectContaining({ scheme: 'd-items', decisionCount: 4, decidedDays: { from: '2026-11-10', to: '2026-11-10' } }));
    expect(decisions.map(d => [d.key, d.parent ?? '', d.anchor])).toEqual([
      ['D1', '', 'd1'], ['D1-a', 'D1', 'd1-a'], ['D1-b', 'D1', 'd1-b'], ['D2', '', 'd2'], ['D2-a', 'D2', 'd2-a'],
      ['D3', '', 'd3'], ['D3-a', 'D3', 'd3-a'], ['D4', '', 'd4'],
    ]);
    expect(decisions[1]).toEqual(expect.objectContaining({ title: '常量作底时的负指数', group: 'D1 调用构造器的规则边界', tag: '负责人已定' }));
    expect(adr.delivers).toEqual(['kalyx/0.2/F00/T02#D1', 'kalyx/0.2/F00/T02#D2', 'kalyx/0.2/F00/T02#D3', 'kalyx/0.2/F00/T02#D4']);
    expect(rels(adr)).toEqual([['within', 'ADR-0025', '①'], ['related', 'ADR-0028', '决策 19']]);
  });

  it('reads ADR-0040: title relation merged with 关系', () => {
    const p = parse('0040-krepi-child-initial-capabilities.md');
    expect(rels(p.adr)).toEqual([
      ['revises', 'ADR-0020', '决策 3 的 P2'], ['within', 'ADR-0021', 'OM-2、OM-3、OM-7'], ['within', 'ADR-0034', '决策 1'],
    ]);
    expect(p.adr.decisions).toEqual(['ADR-0040#1', 'ADR-0040#2']);
    expect(p.decisions.map(d => d.tag)).toEqual(['负责人已定', '规则推出']);
    expect(p.adr.laterChanges).toBe('暂无。');
  });

  it('prefers front matter (synthetic ADR)', () => {
    const p = parseAdr(fixture('synthetic-front-matter.md'), 'docs/decisions/0041-synthetic.md', ctx, RULES);
    expect(p.adr).toEqual(expect.objectContaining({
      id: 'ADR-0041', fromFrontMatter: true, day: '2026-11-12', status: 'accepted', projects: ['kyto', 'krepi'], projectsFrom: 'front-matter',
      delivers: ['kyto/0.1/H00/T00#D2'], concludes: ['OD-M01'], basis: ['progress/history/kyto/2026-11-11-cm5-arrival.md'],
      scheme: 'grouped', decisionCount: 3, decidedDays: { from: '2026-11-11', to: '2026-11-12' },
    }));
    expect(p.adr.relations.map(r => [r.type, r.to, r.part, r.structured, r.source])).toEqual([
      ['revises', 'ADR-0039', '决策 3', true, 'front-matter'], ['within', 'ADR-0036', '决策 4', true, 'front-matter'],
    ]);
    expect(p.adr.src?.line).toBe(14);
    expect(p.decisions.map(d => [d.key, d.tag, d.project])).toEqual([['1', '负责人已定', 'kyto'], ['2', '负责人已定', 'kyto'], ['3', '推荐默认', 'kyto']]);
    expect(p.decisions[1].steps?.map(s => [s.line, s.anchor])).toEqual([[28, 'd2-s1'], [29, 'd2-s2']]);
    // The prose names another relation: not used, and not reported.
    expect(p.diagnostics).toEqual([]);
  });

  it('reports drift instead of throwing', () => {
    const p = parseAdr('# ADR-0007：x\n\n- 日期：明天\n- 意见：无\n\n## 决策\n\n1. a\n3. b\n', 'docs/decisions/0008-x.md', ctx);
    expect(p.diagnostics.map(d => [d.level, d.code])).toEqual([
      ['error', 'adr-number-mismatch'], ['info', 'adr-header-label'], ['warning', 'adr-date-drift'], ['warning', 'adr-status-missing'],
      ['warning', 'adr-decision-numbering'],
    ]);
    expect(parseAdr('# 标题\n', 'docs/decisions/0009-x.md', ctx).diagnostics.map(d => d.code)).toEqual(['adr-title']);
    expect(parseAdr('---\nkind: adr\nstatus: maybe\n---\n\n# ADR-0001：x\n\n- 日期：2026-10-07\n- 状态：已采纳。\n', 'docs/decisions/0001-x.md', ctx, RULES)
      .diagnostics.map(d => d.code)).toEqual(['adr-front-matter-field', 'adr-front-matter-field', 'adr-front-matter-field']);
  });

  it('links the fixture set: inbound, notes, missing targets, edges', () => {
    const names = ['0001-multi-repository.md', '0003-extensible-application-platform.md', '0004-raspberry-pi-5-platform.md',
      '0008-native-runtime-providers.md', '0009-native-runtime-providers.md'];
    const part = linkAdrs(names.map(n => parse(n)));
    const adrs = part.entities.filter(e => e.kind === 'adr') as AdrX[];
    const three = adrs.find(a => a.id === 'ADR-0003')!;
    expect(three.inbound.map(r => [r.from, r.type, r.noted])).toEqual([['ADR-0004', 'partially-supersedes', true]]);
    // ADR-0009's relation to ADR-0007 (not in the set) is reported and gets no edge.
    expect(part.edges).toEqual([
      { from: 'ADR-0004', to: 'ADR-0003', kind: 'adr', label: 'partially-supersedes', structured: false, src: expect.objectContaining({ line: 5 }) },
    ]);
    expect(part.diagnostics.map(d => d.code)).toEqual(['adr-numbering', 'adr-relation-target-missing']);
    expect(part.entities.filter(e => e.kind === 'decision')).toHaveLength(1 + 7 + 1 + 1);
  });

  it('takes ADR numbers voided in the ledger as gaps of the numbering (koine/0.3/A05/T01 D3, row 43)', () => {
    const set = () => ['0001-multi-repository.md', '0003-extensible-application-platform.md', '0004-raspberry-pi-5-platform.md'].map(n => parse(n));
    expect(linkAdrs(set()).diagnostics.filter(d => d.code === 'adr-numbering').map(d => d.message)).toEqual(['ADR numbers must be unique and contiguous from 0001 (gap at 0002)']);
    expect(linkAdrs(set(), { voidAdrs: new Set([2]) }).diagnostics.map(d => d.code)).not.toContain('adr-numbering');
    // A voided number does not stand for another one.
    expect(linkAdrs(set(), { voidAdrs: new Set([5]) }).diagnostics.filter(d => d.code === 'adr-numbering').map(d => d.message))
      .toEqual(['ADR numbers must be unique and contiguous from 0001 (gap at 0002; voided in the ledger: 0005)']);
  });

  it('takes ADR numbers the ledger still leases as held, as the voided ones (DD-265, OD-D338)', () => {
    const set = () => ['0001-multi-repository.md', '0003-extensible-application-platform.md', '0004-raspberry-pi-5-platform.md'].map(n => parse(n));
    const numbering = (ctx: Parameters<typeof linkAdrs>[1]) => linkAdrs(set(), ctx).diagnostics.filter(d => d.code === 'adr-numbering').map(d => d.message);
    // ADR-0002 leased and not merged yet, merged after ADR-0003 and ADR-0004, or leased and not used until it is voided
    expect(numbering({ leasedAdrs: new Set([2]) })).toEqual([]);
    // with voided ones; leased numbers since merged count once
    expect(numbering({ voidAdrs: new Set([6]), leasedAdrs: new Set([2, 3, 4, 5]) })).toEqual([]);
    // a leased number does not stand for another one
    expect(numbering({ leasedAdrs: new Set([3, 5]) })).toEqual(['ADR numbers must be unique and contiguous from 0001 (gap at 0002; leased in the ledger, not merged: 0005)']);
  });

  it('reports an ADR on a number the ledger voided, naming the number (DD-272, OD-D345)', () => {
    const set = () => ['0001-multi-repository.md', '0003-extensible-application-platform.md', '0004-raspberry-pi-5-platform.md'].map(n => parse(n));
    const numbering = (ctx: Parameters<typeof linkAdrs>[1]) => linkAdrs(set(), ctx).diagnostics.filter(d => d.code === 'adr-numbering').map(d => [d.message, d.src?.path]);
    // ADR-0003 took 0003 after the ledger voided it: the run from 0001 holds (0002 voided too), the ADR is reported
    expect(numbering({ voidAdrs: new Set([2, 3]) })).toEqual([
      ['ADR-0003: 0003 is voided in the ledger, and a voided ADR number is never given again (ADR-0076 decision 7)', 'docs/decisions/0003-extensible-application-platform.md'],
    ]);
    // each such ADR, beside a gap
    expect(numbering({ voidAdrs: new Set([3, 4]) }).map(([m]) => m)).toEqual([
      'ADR numbers must be unique and contiguous from 0001 (gap at 0002; voided in the ledger: 0003, 0004)',
      'ADR-0003: 0003 is voided in the ledger, and a voided ADR number is never given again (ADR-0076 decision 7)',
      'ADR-0004: 0004 is voided in the ledger, and a voided ADR number is never given again (ADR-0076 decision 7)',
    ]);
    // a number leased and merged is not voided: nothing to report
    expect(numbering({ voidAdrs: new Set([2]), leasedAdrs: new Set([3]) })).toEqual([]);
  });

  it('reads creation and amendments from the first-parent log', () => {
    const c = (sha: string, pr: number | undefined, changes: [string, string, string?][]) => ({
      sha, parents: [], t: '2026-11-01T00:00:00-07:00', ct: 0, author: '', authorEmail: '', subject: '', body: '',
      ...(pr ? { pr: { number: pr } } : {}),
      changes: changes.map(([status, path, oldPath]) => ({ status, path, ...(oldPath ? { oldPath } : {}), blob: '', oldBlob: '', mode: '', oldMode: '' })),
    }) as never;
    const h = adrHistory([
      c('a'.repeat(40), undefined, [['A', 'docs/decisions/0001-x.md']]),
      c('b'.repeat(40), 4, [['M', 'docs/decisions/0001-x.md'], ['A', 'docs/decisions/0038-y.md'], ['M', 'plans/a.md']]),
      c('c'.repeat(40), 5, [['R', 'docs/decisions/0037-y.md', 'docs/decisions/0038-y.md']]),
    ]);
    expect(h.get('docs/decisions/0001-x.md')).toEqual({ added: { commit: 'a'.repeat(40), t: '2026-11-01T00:00:00-07:00' }, amended: [expect.objectContaining({ pr: 'casxi-build#4' })] });
    expect(h.get('docs/decisions/0037-y.md')?.added?.pr).toBe('casxi-build#4');
    expect(h.has('docs/decisions/0038-y.md')).toBe(false);
  });
});

// ---------------------------------------------------------------------------------------------
// casxi-build at c7bdb98, against the survey's per-ADR tables

const BUILD_DIR = repoDir('casxi-build');

/** Survey table A: 日期 (day, decided range) and the merging PR (undefined = direct commit on main). */
const TABLE_A: Record<number, [string, string | undefined, number | undefined]> = {
  1: ['2026-10-07', undefined, undefined], 2: ['2026-10-08', undefined, undefined], 3: ['2026-10-08', undefined, undefined],
  4: ['2026-10-08', undefined, undefined], 5: ['2026-10-08', undefined, undefined], 6: ['2026-10-08', undefined, undefined],
  7: ['2026-10-08', undefined, undefined], 8: ['2026-10-11', undefined, 4], 9: ['2026-10-13', undefined, 11],
  10: ['2026-10-13', undefined, 12], 11: ['2026-10-14', undefined, 16], 12: ['2026-10-19', undefined, 47],
  13: ['2026-10-26', undefined, 58], 14: ['2026-10-27', undefined, 100], 15: ['2026-10-31', undefined, 120],
  16: ['2026-11-01', undefined, 123], 17: ['2026-11-03', undefined, 162], 18: ['2026-11-03', undefined, 167],
  19: ['2026-11-03', undefined, 168], 20: ['2026-11-05', undefined, 179], 21: ['2026-11-05', undefined, 179],
  22: ['2026-11-05', undefined, 179], 23: ['2026-11-05', undefined, 185], 24: ['2026-11-06', '2026-11-05..2026-11-06', 191],
  25: ['2026-11-06', undefined, 198], 26: ['2026-11-06', undefined, 214], 27: ['2026-11-07', undefined, 220],
  28: ['2026-11-08', '2026-11-07..2026-11-08', 243], 29: ['2026-11-08', '2026-11-07..2026-11-08', 245],
  30: ['2026-11-08', '2026-11-08..2026-11-08', 250], 31: ['2026-11-08', '2026-11-08..2026-11-08', 256],
  32: ['2026-11-08', '2026-11-08..2026-11-08', 262], 33: ['2026-11-09', '2026-11-08..2026-11-09', 267],
  34: ['2026-11-09', undefined, 273], 35: ['2026-11-09', undefined, 284], 36: ['2026-11-10', '2026-11-10..2026-11-10', 295],
  37: ['2026-11-10', '2026-11-10..2026-11-10', 311], 38: ['2026-11-11', '2026-11-11..2026-11-11', 319],
  39: ['2026-11-11', '2026-11-11..2026-11-11', 323], 40: ['2026-11-11', '2026-11-11..2026-11-11', 326],
};

/** Survey §5: top-level decisions per ADR (prose ADRs count 1). */
const DECISION_COUNTS: Record<number, number> = {
  1: 1, 2: 1, 3: 7, 4: 1, 5: 6, 6: 5, 7: 6, 8: 5, 9: 1, 10: 5, 11: 5, 12: 8, 13: 7, 14: 13, 15: 7, 16: 6, 17: 13, 18: 15,
  19: 7, 20: 13, 21: 10, 22: 10, 23: 8, 24: 20, 25: 4, 26: 6, 27: 5, 28: 21, 29: 5, 30: 14, 31: 15, 32: 18, 33: 35, 34: 17,
  35: 19, 36: 15, 37: 4, 38: 4, 39: 20, 40: 2,
};

/** Survey §5 scheme table (P/N/B/G/C/D). */
const SCHEMES: Record<string, number[]> = {
  prose: [1, 2, 4, 9], numbered: [3, 8, 11], circled: [25], 'd-items': [37, 38],
  grouped: [28, 30, 31, 32, 33, 34, 35, 36, 39],
  bold: [5, 6, 7, 10, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 26, 27, 29, 40],
};

/** Survey table B: outgoing relation targets for a sample of ADRs (type and target; parts where stable). */
const RELATIONS: Record<number, [string, string][]> = {
  4: [['partially-supersedes', 'ADR-0003']],
  7: [['refines', 'ADR-0003'], ['consistent-with', 'ADR-0005'], ['consistent-with', 'ADR-0006']],
  10: [['generalizes', 'ADR-0008']],
  15: [['partially-supersedes', 'ADR-0013'], ['consistent-with', 'ADR-0005']],
  17: [['revises', 'ADR-0002'], ['partially-supersedes', 'ADR-0013'], ['supplements', 'ADR-0015'], ['supplements', 'ADR-0016'], ['extends', 'ADR-0001']],
  21: [['within', 'ADR-0017'], ['within', 'ADR-0018'], ['consistent-with', 'ADR-0020']],
  24: [['revises', 'ADR-0017'], ['revises', 'ADR-0018'], ['revises', 'ADR-0019'], ['applies', 'ADR-0010'], ['applies', 'ADR-0011'],
    ['applies', 'ADR-0012'], ['applies', 'ADR-0014'], ['supplements', 'ADR-0016'], ['overlaps', 'ADR-0023']],
  32: [['supplements', 'ADR-0019'], ['keeps', 'ADR-0023'], ['keeps', 'ADR-0028']],
  34: [['within', 'ADR-0005'], ['within', 'ADR-0007'], ['within', 'ADR-0009'], ['within', 'ADR-0020'], ['within', 'ADR-0021'],
    ['within', 'ADR-0022'], ['reinterprets', 'ADR-0021'], ['reinterprets', 'ADR-0020']],
  // ADR-0036's 后续变更 also notes partially-supersedes by ADR-0039; a note adds no relation (koine/0.3/A01/T00 D4).
  39: [['revises', 'ADR-0004'], ['revises', 'ADR-0031'], ['revises', 'ADR-0036'], ['supplements', 'ADR-0036']],
};

/** Survey "derived inbound edges" table (sources only). */
const INBOUND: Record<number, number[]> = {
  2: [17, 31, 36], 3: [4, 5, 7, 33], 4: [5, 39], 13: [15, 16, 17], 25: [26, 27, 28, 37, 38], 30: [31, 33], 31: [33, 36, 39],
  36: [39], 37: [38], 18: [19, 21, 22, 23, 24, 29, 31, 36],
};

const DELIVERS: Record<number, string> = {
  20: 'krepi/0.1/F01/T00#D3–D5', 21: 'krepi/0.1/F01/T01#D4–D5', 22: 'krepi/0.1/F01/T06#D3', 25: 'kalyx/0.1/F01/T00#D2–D3',
  34: 'krepi/0.1/F01/T02#D3–D4', 35: 'krepi/0.1/F01/T03#D3–D5', 37: 'kalyx/0.2/F00/T02#D1–D4', 38: 'kalyx/0.2/F00/T01#D1–D4',
};

// Table B, plus the verdicts that follow the ODs in a decision or the 状态 bullet (not in the survey):
// ADR-0024 决策 14 "OD-K06 结案", "OD-K10 随冻结结案", "OD-K06、OD-K09、OD-K10 按决策 14 结案"; ADR-0030
// 状态 "OD-U01、OD-U04、OD-U05 由决定 5 回答" (OD-U02 "登记时即已决定" is not one).
const CONCLUDES: Record<number, string[]> = {
  18: ['OD-K01', 'OD-K07'], 22: ['OD-K14'], 23: ['OD-K15'], 24: ['OD-K06', 'OD-K09', 'OD-K10'], 28: ['OD-C01'],
  30: ['OD-U01', 'OD-U04', 'OD-U05'], 31: ['OD-K03'], 33: ['OD-U03'], 34: ['OD-K04', 'OD-K21', 'OD-K22'], 35: ['OD-K23', 'OD-K24'],
};

const expandDelivers = (s: string) => {
  const [task, ds] = s.split('#');
  const [a, b] = ds.replace(/D/g, '').split('–').map(Number);
  return Array.from({ length: (b ?? a) - a + 1 }, (_, i) => `${task}#D${a + i}`);
};
const pad = (n: number) => `ADR-${String(n).padStart(4, '0')}`;

describe.skipIf(!isRepo(BUILD_DIR))('extractAdrs on casxi-build at c7bdb98', () => {
  const build = new GitRepo(BUILD_DIR, 'casxi-build');
  let r: AdrsPart;
  let byN: Map<number, AdrX>;
  let decisions: DecisionX[];
  beforeAll(async () => {
    const snap = new Snapshot(build, SHA);
    const ectx: ExtractCtx = {
      build, buildHead: SHA, repos: { 'casxi-build': build }, infos: [], snap,
      src: (path, line, endLine, anchor) => snap.src(path, line, endLine, anchor),
    };
    r = await extractAdrs(ectx);
    byN = new Map(r.adrs.filter(a => a.status !== 'redirect').map(a => [a.number, a]));
    decisions = r.entities.filter(e => e.kind === 'decision') as DecisionX[];
  });
  afterAll(() => build.close());

  it('finds 40 numbered ADRs and the redirect stub, with no errors or warnings', () => {
    expect(r.adrs).toHaveLength(41);
    expect([...byN.keys()].sort((a, b) => a - b)).toEqual(Array.from({ length: 40 }, (_, i) => i + 1));
    const alias = r.adrs.find(a => a.status === 'redirect')!;
    expect(alias).toEqual(expect.objectContaining({ id: 'docs/decisions/0008-native-runtime-providers.md', redirectTo: 'ADR-0009', pr: 'casxi-build#11' }));
    expect(notInfo(r)).toEqual([]);
    expect(r.adrs.every(a => a.status === 'accepted' || a.status === 'redirect')).toBe(true);
    expect(r.adrs.filter(a => a.status !== 'redirect').every(a => a.statusHead !== undefined && a.fromFrontMatter === false)).toBe(true);
  });

  it('matches table A: dates, decided days and merge PRs', () => {
    for (const [n, [day, decided, pr]] of Object.entries(TABLE_A)) {
      const a = byN.get(Number(n))!;
      expect([a.id, a.day, a.decidedDays ? `${a.decidedDays.from}..${a.decidedDays.to}` : undefined, a.pr]).toEqual([
        pad(Number(n)), day, decided, pr ? `casxi-build#${pr}` : undefined,
      ]);
    }
    expect(byN.get(20)!.amendedBy).toEqual(['casxi-build#180', 'casxi-build#326']);
    expect(byN.get(36)!.amendedBy).toEqual(['casxi-build#304', 'casxi-build#314', 'casxi-build#323']);
    expect(byN.get(1)!.amendedBy[0]).toBe('casxi-build@cdeec76');
  });

  it('matches §5: decision counts and schemes (384 top-level decisions)', () => {
    for (const [n, count] of Object.entries(DECISION_COUNTS)) {
      const a = byN.get(Number(n))!;
      expect([a.id, a.decisionCount, decisions.filter(d => d.adr === a.id && !d.parent).length]).toEqual([a.id, count, count]);
      expect(a.decisions).toEqual(decisions.filter(d => d.adr === a.id).map(d => d.id));
    }
    for (const [scheme, ns] of Object.entries(SCHEMES)) expect(ns.map(n => byN.get(n)!.scheme)).toEqual(ns.map(() => scheme));
    expect(decisions.filter(d => !d.parent)).toHaveLength(384);
    // 0037: D1-a…D1-g, D2-a…D2-i, D3-a…D3-g; 0038: G1–G9 (G5、G6 one heading), R1–R2, O1, O2–O5, O6.
    expect(decisions.filter(d => d.adr === 'ADR-0037' && d.parent).length).toBe(23);
    expect(decisions.filter(d => d.adr === 'ADR-0038' && d.parent).map(d => d.key)).toEqual(['G1', 'G2', 'G3', 'G4', 'G5-G6', 'G7', 'G8', 'G9', 'R1', 'R2', 'O1', 'O2-O5', 'O6']);
    expect(new Set(decisions.map(d => d.id)).size).toBe(decisions.length);
    const tags = (n: number) => decisions.filter(d => d.adr === pad(n)).reduce<Record<string, number>>((m, d) => ({ ...m, [d.tag ?? '-']: (m[d.tag ?? '-'] ?? 0) + 1 }), {});
    expect(tags(28)).toEqual({ '负责人已定': 11, '推荐默认': 8, '规则推出': 2 });
    expect(tags(39)).toEqual({ '负责人已定': 17, '规则推出': 3 });
    expect(decisions.find(d => d.id === 'ADR-0036#15')!.steps).toHaveLength(5);
  });

  it('matches table B: relations of a sample of ADRs, inbound edges, delivers and concludes', () => {
    for (const [n, want] of Object.entries(RELATIONS)) {
      const a = byN.get(Number(n))!;
      expect([a.id, a.relations.map(x => [x.type, x.to])]).toEqual([a.id, want]);
    }
    expect(byN.get(40)!.relations.map(x => [x.type, x.to, x.part])).toEqual([
      ['revises', 'ADR-0020', '决策 3 的 P2'], ['within', 'ADR-0021', 'OM-2、OM-3、OM-7'], ['within', 'ADR-0034', '决策 1'],
    ]);
    expect(byN.get(26)!.relations.map(x => [x.type, x.to, x.part])).toEqual([['revises', 'ADR-0025', '① 的 R-T5、R-T6']]);
    for (const [n, from] of Object.entries(INBOUND)) {
      const a = byN.get(Number(n))!;
      expect([a.id, [...new Set(a.inbound.map(x => x.from))]]).toEqual([a.id, from.map(pad)]);
    }
    for (const [n, d] of Object.entries(DELIVERS)) expect(byN.get(Number(n))!.delivers).toEqual(expandDelivers(d));
    expect([...byN.values()].filter(a => a.delivers.length > 0).map(a => a.number)).toEqual(Object.keys(DELIVERS).map(Number));
    for (const [n, ods] of Object.entries(CONCLUDES)) expect(byN.get(Number(n))!.concludes).toEqual(ods);
    expect([...byN.values()].filter(a => a.concludes.length > 0).map(a => a.number)).toEqual(Object.keys(CONCLUDES).map(Number));
    // A later-change note adds no relation (koine/0.3/A01/T00 D4): ADR-0001's names ADR-0002, which states none.
    expect(byN.get(2)!.relations).toEqual([]);
    expect(r.edges.some(e => e.from === 'ADR-0002')).toBe(false);
    expect(byN.get(6)!.relations.map(x => [x.type, x.to, x.part ?? ''])).toEqual([['supplements', 'ADR-0005', '']]);
    // Every edge is one relation; edges carry the relation type.
    expect(r.edges).toHaveLength([...byN.values()].reduce((n, a) => n + a.relations.length, 0));
    expect(r.edges.every(e => e.kind === 'adr' && e.label && e.structured === false && e.src?.line)).toBe(true);
  });

  it('reports the revised ADRs whose 后续变更 does not say so (survey §3)', () => {
    const missing = [...new Set(r.diagnostics.filter(d => d.code === 'adr-later-change-missing').map(d => d.message.slice(0, 8)))].sort();
    for (const n of [2, 13, 15, 17, 19, 23, 24, 25]) expect(missing).toContain(pad(n));
    for (const n of [4, 7, 18, 20, 30, 31, 36]) {
      const noted = r.adrs.flatMap(a => a.relations).filter(x => x.to === pad(n) && ['revises', 'supersedes'].includes(x.type));
      expect(noted.length === 0 || noted.some(x => x.noted)).toBe(true);
    }
  });
});

// casxi-build 6ee2e93 (#345): ADR-0041 and ADR-0042 are on main.
const SHA_6EE = '6ee2e93ff58a3e497b1eea1ffb6c13b6ca7b2412';

describe.skipIf(!isRepo(BUILD_DIR))('extractAdrs on casxi-build at 6ee2e93', () => {
  it('reads every 日期 bullet, no in-page basis links, verdicts in decisions', async () => {
    const build = new GitRepo(BUILD_DIR, 'casxi-build');
    try {
      const snap = new Snapshot(build, SHA_6EE);
      const r = await extractAdrs({
        build, buildHead: SHA_6EE, repos: { 'casxi-build': build }, infos: [], snap,
        src: (path, line, endLine, anchor) => snap.src(path, line, endLine, anchor),
      });
      expect(r.diagnostics.filter(d => d.code === 'adr-date-drift')).toEqual([]);
      const byN = new Map(r.adrs.filter(a => a.status !== 'redirect').map(a => [a.number, a]));
      expect(byN.get(41)).toMatchObject({ day: '2026-11-12', decidedDays: { from: '2026-11-11', to: '2026-11-12' } });
      expect(byN.get(42)).toMatchObject({ day: '2026-11-12', decidedDays: { from: '2026-11-11', to: '2026-11-11' } });
      expect(r.adrs.flatMap(a => a.basisDocs ?? []).filter(p => !p.endsWith('.md') && !p.endsWith('.tsv'))).toEqual([]);
      expect(byN.get(36)!.basisDocs).toEqual([]);
      expect(byN.get(24)!.concludes).toEqual(['OD-K06', 'OD-K09', 'OD-K10']);
      expect(byN.get(30)!.concludes).toEqual(['OD-U01', 'OD-U04', 'OD-U05']);
      expect(byN.get(20)!.concludes).toEqual([]);
    } finally {
      build.close();
    }
  });
});

// casxi-build db5c805c (#855), a fixed commit: later ADRs cannot change what is asserted.
const PIN = 'db5c805c9af6a4e30ed04622316d90ed42270e4b';
const pinned = isRepo(BUILD_DIR) && (await new GitRepo(BUILD_DIR, 'casxi-build').resolveRef(PIN)) === PIN;

describe.skipIf(!pinned)('extractAdrs on casxi-build at db5c805c', () => {
  it('extracts without errors', async () => {
    const build = new GitRepo(BUILD_DIR, 'casxi-build');
    try {
      const snap = new Snapshot(build, PIN);
      const r = await extractAdrs({
        build, buildHead: PIN, repos: { 'casxi-build': build }, infos: [], snap,
        src: (path, line, endLine, anchor) => snap.src(path, line, endLine, anchor),
      });
      expect(r.diagnostics.filter(d => d.level === 'error')).toEqual([]);
      const numbered = r.adrs.filter(a => a.status !== 'redirect');
      expect(numbered.length).toBeGreaterThanOrEqual(40);
      expect(numbered.map(a => a.number).sort((x, y) => x - y)).toEqual(numbered.map((_, i) => i + 1));
      expect(numbered.every(a => a.day && a.decisionCount > 0 && a.projects.length > 0)).toBe(true);
    } finally {
      build.close();
    }
  });
});

describe('an ADR with front matter: its facts are the block\'s and its links\' (koine/0.3/A02/T01, inference 21)', () => {
  const PLAN = '../../plans/koine-0.3.md#推进队列', RECORD = '../../progress/history/koine/2026-12-08-a02-t01-start.md', BASIS = '../../progress/history/koine/2026-12-07-x.md';
  const block = 'projects: [koine]\nrelations:\n  - {type: revises, adr: ADR-0098, part: 决策 1}\nbasis: [progress/history/koine/2026-12-07-x.md]\n';
  const adr = ({ front = block, status = `见 [计划](${PLAN})，[记录](${RECORD}) 与 [依据](${BASIS})，[ADR-0098](0098-a.md)`, relation = '修订 [ADR-0098](0098-a.md) 决策 1', title = '测试' }) =>
    `---\nkind: adr\ndate: 2026-12-08\nstatus: accepted\n${front}---\n\n# ADR-0099：${title}\n\n- 日期：2026-12-08\n- 状态：已采纳；${status}。\n- 依据：[记录](${BASIS})。\n- 关系：${relation}。\n\n## 决策\n\n1. **甲。** 正文。\n`;
  const parsed = (over: Parameters<typeof adr>[0] = {}) => parseAdr(adr(over), 'docs/decisions/0099-test.md', ctx, RULES);
  const target = (note: string) => parseAdr(`---\nkind: adr\ndate: 2026-12-07\nstatus: accepted\nprojects: [koine]\n---\n\n# ADR-0098：甲\n\n- 日期：2026-12-07\n- 状态：已采纳。\n- 后续变更：${note}\n\n## 决策\n\n1. **甲。** 正文。\n`, 'docs/decisions/0098-a.md', ctx, RULES);

  it('the pages and records its 状态 bullet links are its authorities and process records, whatever the sentence says', () => {
    const read = (status: string) => { const { authorities, processRecords } = parsed({ status }).adr; return { authorities, processRecords }; };
    const want = { authorities: [{ path: 'plans/koine-0.3.md', anchor: '推进队列', line: 14 }], processRecords: ['progress/history/koine/2026-12-08-a02-t01-start.md'] };
    for (const [a, b] of [['见', ''], ['以', ' 为准'], ['不以', ' 为准'], ['过程不在', '']]) {
      expect(read(`${a} [计划](${PLAN})、[记录](${RECORD}) 与 [依据](${BASIS})、[ADR-0098](0098-a.md)${b}`), `${a}…${b}`).toEqual(want);
    }
  });

  it('its relations, projects, delivers and concludes are the block\'s: the prose adds none and is not compared', () => {
    for (const relation of ['修订 [ADR-0098](0098-a.md) 决策 1', '取代 [ADR-0097](0097-a.md)；交付 `koine/0.3/A02/T01` D1；对 OD-D643 作出结论', '不修订 [ADR-0098](0098-a.md)']) {
      const { adr: a, diagnostics } = parsed({ relation, title: 'krepi 的测试' });
      expect([rels(a), a.projects, a.delivers, a.concludes, a.basis], relation).toEqual([[['revises', 'ADR-0098', '决策 1']], ['koine'], [], [], ['progress/history/koine/2026-12-07-x.md']]);
      expect(diagnostics, relation).toEqual([]);
    }
    // A block without the keys, or one that is no ADR's, gives none of them; the title and the prose do not stand in.
    for (const front of ['', 'projects: krepi\n']) {
      const a = parsed({ front, relation: '修订 [ADR-0098](0098-a.md)；交付 `koine/0.3/A02/T01` D1', title: 'krepi 的测试' }).adr;
      expect([a.relations, a.projects, a.delivers, a.basis, a.projectsFrom], front).toEqual([[], [], [], [], 'front-matter']);
    }
    const other = parseAdr(adr({}).replace('kind: adr', 'kind: record'), 'docs/decisions/0099-test.md', ctx, RULES);
    expect([other.adr.relations, other.adr.projects, other.diagnostics.map(d => d.code)]).toEqual([[], [], ['adr-front-matter-field']]);
  });

  it('the related ADR has the relation from the relating one; its 后续变更 marks it by the number alone and is not taken apart', () => {
    for (const note of ['2026-12-08 [ADR-0099](0099-test.md) 修订决策 1。', 'ADR-0099。', '2026-12-08 ADR-0099 补充决策 2，不修订决策 1；ADR-0097 取代本 ADR。']) {
      const [a, b] = [parsed(), target(note)];
      const { diagnostics } = linkAdrs([a, b], { leasedAdrs: new Set(Array.from({ length: 97 }, (_, i) => i + 1)) });
      expect(b.adr.inbound.map(r => [r.from, r.type, r.noted, r.source]), note).toEqual([['ADR-0099', 'revises', true, 'front-matter']]);
      expect(diagnostics, note).toEqual([]);
      expect(b.adr.laterChanges).toBe(note);
    }
    const [a, b] = [parsed(), target('暂无。')];
    linkAdrs([a, b]);
    expect(b.adr.inbound.map(r => r.noted)).toEqual([undefined]);
  });
});

describe('front matter is authoritative over the header prose', () => {
  const text = (fm: boolean) => `${fm ? '---\nkind: adr\ndate: 2026-11-12\nstatus: accepted\nprojects: [kosmo]\n---\n\n' : ''}# ADR-0099：测试

- 日期：2026-11-12（America/Los_Angeles）；负责人的决定于 2026-11-12 经提问工具作出。
- 状态：经负责人以提问工具逐项确认后采纳。

## 决策

1. **一条。** 正文。
`;
  it('notes unusual 日期 and 状态 wording as info when the block gives date and status', () => {
    const p = parseAdr(text(true), 'docs/decisions/0099-test.md', ctx, RULES);
    expect(p.adr.status).toBe('accepted');
    for (const code of ['adr-date-drift', 'adr-status-unknown']) {
      expect(p.diagnostics.filter(d => d.code === code).map(d => d.level)).toEqual(['info']);
    }
  });
  it('keeps them as warnings without front matter', () => {
    const p = parseAdr(text(false), 'docs/decisions/0099-test.md', ctx);
    for (const code of ['adr-date-drift', 'adr-status-unknown']) {
      expect(p.diagnostics.filter(d => d.code === code).map(d => d.level)).toEqual(['warning']);
    }
  });
});

describe('the baseline written as the spec writes a commit (0.3\'s DD-200)', () => {
  const read = (raw: string) => parseBaselines(raw, 1).map(b => [b.repo, b.sha, b.primary]);
  it('reads 仓库键@提交 without backticks and the whole reference in a code span', () => {
    // As the gate's suggested rewrite of main@ writes it (koine@913bf36c:atlas/extractor/gate.ts:99).
    expect(read('koine@abc12345（开工）；krepi@def5678')).toEqual([['koine', 'abc12345', true], ['krepi', 'def5678', true]]);
    expect(read('`koine@abc12345`；写作时 `koine@0123abcd`')).toEqual([['koine', 'abc12345', true], ['koine', '0123abcd', false]]);
    // The SHA in backticks, as before, and the forms mixed, in the order written.
    expect(read('kyto@def5678；koine@`abc12345`')).toEqual([['kyto', 'def5678', true], ['koine', 'abc12345', true]]);
  });
  it('reads no citation, no commit after the first sentence and no main@ without a repository', () => {
    expect(read('koine@abc12345。例子中的 `krepi@e099b40` 取自其开工记录；引文写作 `koine@abc12345:plans/x.md:3`')).toEqual([['koine', 'abc12345', true]]);
    expect(read('引文写作 `koine@abc12345:plans/x.md:3`；main@abc12345；`main@0123abcd`')).toEqual([]);
    // In the first sentence's brackets: the 。 there does not end it.
    expect(read('koine@abc12345（写作时 koine@0123abcd。）')).toEqual([['koine', 'abc12345', true], ['koine', '0123abcd', false]]);
  });
});
