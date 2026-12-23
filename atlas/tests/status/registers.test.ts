// Register rules of sources/status.ts and old-reading/status.ts: which tasks a 建议归属 cell assigns and which it says
// rejected the finding (data-registers-7, ux-desktop-3), prose states once the owner decided
// (data-registers-5, KD-33) and "同 KD-34" rows taking the state of the row they repeat.
//
// Fixtures:
// - fixtures/krepi-0.1-owners.md: progress/projects/krepi-0.1.md at casxi-build 91b6edd, lines 1–3,
//   155–160 (the 发现登记 heading, intro and table header) and the rows of KD-33, KD-34, KD-35,
//   KD-36, KD-43, KD-48, KD-61, KD-72, KD-84, KD-109, KD-114, KD-124, KD-127 and KD-168.
// - The cells below are 建议归属 cells copied from casxi-build 91b6edd (the page and line are named
//   at each), KD-04 from a669705 (its last version before the row was deleted).

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { sourceRef } from '../../extractor/lib/context.ts';
import { inheritSameAs, ownerTaskSplit, parseNextBudget, proseState, sameAsOf } from '../../extractor/old-reading/status.ts';
import { mergeProseDecision, parseProgressReadme, parseStatusPage, workIds, type FindingX, type OwnerDecisionX } from '../../extractor/sources/status.ts';

const SHA = '91b6edde01680defa47a3313b25907d6fdd2dc44';
const PAGE = 'progress/projects/krepi-0.1.md';
// A version of the page at an earlier commit: read with the old headers too (lib/legacy.ts).
const page = () => parseStatusPage(readFileSync(new URL('./fixtures/krepi-0.1-owners.md', import.meta.url), 'utf8'), sourceRef('casxi-build', SHA, PAGE), { legacy: true });
const short = (ids: string[]) => ids.map(id => id.replace(/^[a-z]+\/\d+\.\d+\//, ''));

// progress/projects/kalyx-0.2.md:112 (CD-12)
const CD12 = '`kalyx/0.2/F03/T04` 开工时纳入（超出任务行，须经计划变更）或拒绝；`kalyx/0.2/F03/T00` 只运行归它的 22 项';
// progress/projects/kyto-0.1.md:65 (MD-01)
const MD01 = '`kyto/0.1/H00/T02` 的开工记录：首个实验台的“设备与连接”接上 GPIO17/27 回环，纳入或拒绝；拒绝时按 [拆分的计划变更](../../plans/krepi-id-migration.md#拆分-krepi01f00t04-的计划变更2026-11-10) 中下游任务的读法，由 `krepi/0.1/F02/T03` 改 ktema 中的实例配置';
// progress/projects/kosmo-0.1.md:119 (UD-16) and :120 (UD-17)
const UD16 = '`krepi/0.1/F01/T05` 开工时把外壳与服务器的需求作为输入，不改其判据；用户活动信号的路径未定、由 krepi 定，`kosmo/0.1/F04/T02` D1 的立场清单把它列为未定项；kosmo 一侧在目标全集 0.5 的 H11 与 S10';
const UD17 = 'krepi 会话：krepi 0.2 实例化时定；kosmo 的作业层按 `kosmo/0.1/F00/T01` D3 写成换后端时不改，kosmo 一侧在目标全集 0.4 的 W14';
// progress/projects/kyto-0.1.md:69 (MD-05): an open choice for six tasks, shorthand chained.
const MD05 = '两族屏、键盘与形态任务（`kyto/0.1/E00/T00`、`T01`、`T03`、`T04`，`kyto/0.1/M00/T01`、`T02`）的开工记录：作为已有判据的细化纳入或拒绝（按键重复挂键盘 D2，停止键挂键盘 D1 的取消键位置，检查尺寸挂屏 D1），不加判据';
// progress/projects/krepi-0.1.md:163 at a669705 (KD-04, deleted later)
const KD04 = '`krepi/0.1/F01/T03` D6：已由其[开工记录](../history/krepi/2026-11-09-f01-t03-start.md)纳入（该任务的 D6 按 Pi 5 装载布局的 ADR 改写这一段，是第一个改动它的任务），D6 合并后删去本条；原建议 `krepi/0.1/F02/T02`，其 D1 只要求代码不写死 `0x200000`，不改这一句';

describe('ownerTaskSplit', () => {
  it('keeps the tasks that rejected a finding apart from its owners (KD-61, KD-72, KD-84, KD-114, KD-43)', () => {
    const p = page();
    const f = (id: string) => p.findings.find(x => x.id === id) as FindingX;
    // KD-61: F02/T00 "的开工记录已冻结，不承接" inside a parenthetical, five tasks "开工时拒绝".
    expect(f('KD-61').ownerTasks).toEqual([]);
    expect(short(f('KD-61').rejectedBy!)).toEqual(['F02/T00', 'F02/T04', 'F03/T07', 'F03/T09', 'F03/T08', 'F04/T08']);
    // KD-72: F01/T04 D6 owns one line; F01/T03 and V00/T06 "开工时（同样）不纳入".
    expect(short(f('KD-72').ownerTasks)).toEqual(['F01/T04']);
    expect(short(f('KD-72').rejectedBy!)).toEqual(['F01/T03', 'V00/T06']);
    expect(short(f('KD-84').ownerTasks)).toEqual(['V00/T05']);
    expect(short(f('KD-84').rejectedBy!)).toEqual(['V00/T06']);
    expect(short(f('KD-114').ownerTasks)).toEqual(['F03/T05', 'F03/T06']);
    expect(short(f('KD-114').rejectedBy!)).toEqual(['F04/T08']);
    expect(f('KD-43').ownerTasks).toEqual([]);
    expect(short(f('KD-43').rejectedBy!)).toEqual(['F00/T06']);
  });

  it('does not assign a finding to a task named only in an example (KD-189)', () => {
    // krepi 0.1 status page @a569d1b: the owner decision names the reserved row V00/T08 only as an example.
    const KD189 = '负责人决定：经负责人批准的 casxi-build 变更（计划变更或维护记录）修改证明驱动开发规范“金丝雀与校准”的处理一条，例如已由 `krepi/0.1/V00/T08` 条目承接的豁免目标在该条目下记运行 ID、不另登记；宜在 main 上写入第一条豁免之前合入。写入豁免的任务不承担这项改动，也不因它停止（TS-01；触发检查第 3 行“本任务按自身判据关闭”）';
    expect(ownerTaskSplit(KD189)).toEqual({ owners: [], rejected: [] });
    // The example ends at a comma: a task named after it in the same clause is an owner again.
    expect(ownerTaskSplit('例如 A 的做法，归 `krepi/0.1/F03/T10` 修复')).toEqual({ owners: ['krepi/0.1/F03/T10'], rejected: [] });
    // Inside a parenthetical example, the outer owner stays.
    expect(ownerTaskSplit('`krepi/0.1/F02/T01` 承接（例如 `krepi/0.1/V01/T01` 的注册表 PR）')).toEqual({ owners: ['krepi/0.1/F02/T01'], rejected: [] });
  });

  it('reads "不改" as a decline only as the task\'s own predicate (KD-48, KD-109, KD-124)', () => {
    const p = page();
    const f = (id: string) => p.findings.find(x => x.id === id) as FindingX;
    expect(short(f('KD-48').rejectedBy!)).toEqual(['F00/T08']);      // `krepi/0.1/F00/T08` 不改 CodeQL 的配置
    expect(short(f('KD-109').rejectedBy!)).toEqual(['F03/T07']);     // （`krepi/0.1/F03/T07` 的任务行不改架构页）
    expect(short(f('KD-124').ownerTasks)).toEqual(['F03/T00', 'F03/T01']);
    expect(short(f('KD-124').rejectedBy!)).toEqual(['F03/T07']);
    // "开工时把外壳与服务器的需求作为输入，不改其判据" takes the finding; "写成换后端时不改" is about the job layer.
    expect(ownerTaskSplit(UD16)).toEqual({ owners: ['krepi/0.1/F01/T05', 'kosmo/0.1/F04/T02'], rejected: [] });
    expect(ownerTaskSplit(UD17)).toEqual({ owners: ['kosmo/0.1/F00/T01'], rejected: [] });
  });

  it('does not read an open choice, a later clause or an aside as a rejection', () => {
    const p = page();
    const f = (id: string) => p.findings.find(x => x.id === id) as FindingX;
    // "开工记录（D2 … 写定单个目标的拒绝方式）": the aside is about the target, not the task.
    expect(short(f('KD-127').ownerTasks)).toEqual(['V00/T07']);
    expect(f('KD-127').rejectedBy).toBeUndefined();
    // "改写这一句（例如只拒绝改变对象的操作）；`krepi/0.1/F04/T00` 按 KD-152 改同节 :297 时对照".
    expect(short(f('KD-168').ownerTasks)).toEqual(['F04/T00']);
    expect(ownerTaskSplit(CD12)).toEqual({ owners: ['kalyx/0.2/F03/T04', 'kalyx/0.2/F03/T00'], rejected: [] });
    // "纳入或拒绝；拒绝时按 … 由 `krepi/0.1/F02/T03` 改 ktema 中的实例配置": the fallback owner stays.
    expect(ownerTaskSplit(MD01)).toEqual({ owners: ['kyto/0.1/H00/T02', 'krepi/0.1/F02/T03'], rejected: [] });
    const md05 = ownerTaskSplit(MD05);
    expect(short(md05.owners)).toEqual(['E00/T00', 'E00/T01', 'E00/T03', 'E00/T04', 'M00/T01', 'M00/T02']);
    expect(md05.rejected).toEqual([]);
    expect(workIds(MD05)).toEqual(md05.owners);
  });

  it('drops a superseded suggestion ("原建议 X", KD-04)', () => {
    expect(ownerTaskSplit(KD04)).toEqual({ owners: ['krepi/0.1/F01/T03'], rejected: ['krepi/0.1/F02/T02'] });
  });

  it('ends the predicate of a backticked task at the next clause (DD-28: MD-07, MD-16)', () => {
    // progress/projects/kyto-0.1.md at koine 05997f92, lines 94 (MD-07) and 100 (MD-16): the task
    // that took the finding in, and a later clause declining something else.
    const MD07 = '已处置：纳入 `kyto/0.1/M00/T00` 的 [开工记录](../history/kyto/2026-11-15-m00-t00-start.md)（读法 R07、R11、R12、R23）：外协制板与贴片所要的制造输出（制板数据、BOM、贴片坐标、装配图）作 D1 的细化，DRC、ERC 的无界面命令、报告格式与退出状态作 D3 的细化（结果按护栏 4 作入库记录另记，D5 不加项），结构模型 PR 的 CI 可重现检查作 D3 的读法；外协本身、选板厂、逐次授权与投板前的外部评审不纳入（负责人另定，TS-11）；判据不改';
    const MD16 = '已处置：部分纳入 `kyto/0.1/H00/T02` 的 [开工记录](../history/kyto/2026-11-13-h00-t02-start.md)（读法 R12）：POWER-R04 在标准错误输出上的说明与 POWER-R05 的消息作为 D1 的细化；构建出的程序的退出码 101 与 PROV-R08 跨构建不纳入，留在 `contract.md` 的开放义务（负责人 2026-11-13 选定）';
    expect(ownerTaskSplit(MD07)).toEqual({ owners: ['kyto/0.1/M00/T00'], rejected: [] });
    expect(ownerTaskSplit(MD16)).toEqual({ owners: ['kyto/0.1/H00/T02'], rejected: [] });
    // The task's own predicate after the closing backtick still declines.
    expect(ownerTaskSplit('`kyto/0.1/M00/T00` 开工时不纳入；外协另定')).toEqual({ owners: [], rejected: ['kyto/0.1/M00/T00'] });
  });

  it('rejects only a task every mention of which rejects, and shares a predicate across a list', () => {
    expect(ownerTaskSplit('`krepi/0.1/F00/T01`、`krepi/0.1/F00/T02` 开工时拒绝（TS-01）')).toEqual({ owners: [], rejected: ['krepi/0.1/F00/T01', 'krepi/0.1/F00/T02'] });
    expect(ownerTaskSplit('`krepi/0.1/F00/T01` 开工时拒绝；经计划变更交给 `krepi/0.1/F00/T01` D2')).toEqual({ owners: ['krepi/0.1/F00/T01'], rejected: [] });
  });
});

describe('finding states', () => {
  it('reads an owner cell that says the owner decided as open (KD-33), not awaiting the owner', () => {
    expect(proseState('负责人（随 ADR-0024 审阅），在 `krepi/0.1/F06/T01` 开工之前；已决定，取 (b)')).toBe('open');
    expect(proseState('负责人决定是否经计划变更改写该项（ADR-0022 决策 1；`krepi/0.1/F01/T06` 已结案，TS-05）')).toBe('awaiting-owner');
    expect(proseState('负责人决定：实例化 0.2 时归入其中一个条目')).toBe('awaiting-owner');
    const p = page();
    expect(p.findings.find(f => f.id === 'KD-33')).toMatchObject({ state: 'open', stateSource: 'prose' });
  });

  it('gives a "同 KD-34" row the state of the row it repeats (KD-35, KD-36)', () => {
    const p = page();
    const f = (id: string) => p.findings.find(x => x.id === id) as FindingX;
    expect(f('KD-34')).toMatchObject({ state: 'awaiting-owner', stateSource: 'prose' });
    expect(f('KD-35')).toMatchObject({ state: 'awaiting-owner', stateSource: 'prose', stateFrom: 'KD-34', sameAs: ['KD-34'] });
    expect(f('KD-36')).toMatchObject({ state: 'awaiting-owner', stateFrom: 'KD-34' });
    expect(sameAsOf('同 KD-34；能复现拒绝的用例按共用判据 XG 在引入该形状的实现行新增')).toEqual(['KD-34']);
  });

  it('follows a chain of "同" rows, and leaves a row whose reference has no state of its own', () => {
    type F = { id: string; state: FindingX['state']; stateSource: string; sameAs?: string[]; stateFrom?: string };
    const fs: F[] = [
      { id: 'KD-03', state: 'open', stateSource: 'none', sameAs: ['KD-02'] },
      { id: 'KD-02', state: 'open', stateSource: 'none', sameAs: ['KD-01'] },
      { id: 'KD-01', state: 'deferred', stateSource: 'prose' },
      { id: 'KD-05', state: 'open', stateSource: 'none', sameAs: ['KD-04'] },
      { id: 'KD-04', state: 'open', stateSource: 'none' },
      { id: 'KD-07', state: 'open', stateSource: 'none', sameAs: ['KD-08'] },
      { id: 'KD-08', state: 'open', stateSource: 'none', sameAs: ['KD-07'] },
    ];
    inheritSameAs(fs);
    expect(fs.map(f => [f.id, f.state, f.stateFrom ?? null])).toEqual([
      ['KD-03', 'deferred', 'KD-01'], ['KD-02', 'deferred', 'KD-01'], ['KD-01', 'deferred', null],
      ['KD-05', 'open', null], ['KD-04', 'open', null], ['KD-07', 'open', null], ['KD-08', 'open', null],
    ]);
  });

  it('reads a row of `### 已处置` without a 状态 column as resolved', () => {
    const text = [
      '# kyto 0.1 阶段：当前状态', '', '## 发现登记', '',
      '| 编号 | 日期 | 发现 | 建议归属 |', '| --- | --- | --- | --- |', '| MD-01 | 2026-11-10 | 一 | `kyto/0.1/H00/T00` |', '',
      '### 已处置', '', '| 编号 | 日期 | 发现 | 建议归属 |', '| --- | --- | --- | --- |', '| MD-02 | 2026-11-10 | 二 | `kyto/0.1/H00/T01` |', '',
    ].join('\n');
    const p = parseStatusPage(text, sourceRef('casxi-build', SHA, 'progress/projects/kyto-0.1.md'), { legacy: true });
    expect(p.findings.map(f => [f.id, f.state, f.stateSource, f.resolvedTable ?? false])).toEqual([
      ['MD-01', 'open', 'none', false], ['MD-02', 'resolved', 'prose', true],
    ]);
  });
});

describe('owner decisions decided in the intro prose', () => {
  const intro = (sentence: string) => parseStatusPage([
    '# krepi 0.1 阶段：当前状态', '', '## 待负责人决定', '', `下列事项需要负责人决定。${sentence}`, '',
    '| 编号 | 待决定事项 | 涉及 | 推荐与决定前的处理 |', '| --- | --- | --- | --- |', '',
  ].join('\n'), sourceRef('casxi-build', SHA, PAGE)).ownerDecisions;
  const A = (n: string) => `[ADR-00${n}](../../docs/decisions/00${n}-demo.md)`;

  it('marks ADRs named for several ODs without 分别 as listed; one ADR or a pairing is not', () => {
    const listed = intro(`OD-K30、OD-K31 已由 ${A('50')}、${A('51')} 作出结论，删除情况见 [记录](../history/krepi/2026-11-20-x.md)。`);
    expect(listed.map(o => [o.id, o.decidedBy, o.listedAdrs])).toEqual([
      ['OD-K30', ['ADR-0050', 'ADR-0051', 'progress/history/krepi/2026-11-20-x.md'], ['ADR-0050', 'ADR-0051']],
      ['OD-K31', ['ADR-0050', 'ADR-0051', 'progress/history/krepi/2026-11-20-x.md'], ['ADR-0050', 'ADR-0051']],
    ]);
    const paired = intro(`OD-K30、OD-K31 分别已由 ${A('50')}、${A('51')} 作出结论。`);
    expect(paired.map(o => [o.id, o.decidedBy, o.listedAdrs])).toEqual([['OD-K30', ['ADR-0050'], undefined], ['OD-K31', ['ADR-0051'], undefined]]);
    const single = intro(`OD-K04、OD-K21、OD-K22 已由 ${A('34')} 作出结论。`);
    expect(single.every(o => o.listedAdrs === undefined && o.decidedBy![0] === 'ADR-0034')).toBe(true);
    const oneOd = intro(`OD-K30 已由 ${A('50')} 与 ${A('51')} 作出结论。`);
    expect(oneOd[0].listedAdrs).toBeUndefined();
  });

  it('merges two mentions: an ADR one of them names unambiguously is no longer listed', () => {
    const od = (decidedBy: string[], listedAdrs?: string[]): OwnerDecisionX => ({
      id: 'OD-K30', kind: 'owner-decision', title: 'OD-K30', project: 'krepi', number: 'OD-K30', question: '', concerns: '', tasks: [],
      state: 'decided', present: false, stateSource: 'prose', decidedBy, ...(listedAdrs ? { listedAdrs } : {}),
    });
    const prev = od(['ADR-0050', 'ADR-0051'], ['ADR-0050', 'ADR-0051']);
    mergeProseDecision(prev, od(['ADR-0051']));
    expect([prev.decidedBy, prev.listedAdrs]).toEqual([['ADR-0050', 'ADR-0051'], ['ADR-0050']]);
    mergeProseDecision(prev, od(['ADR-0050', 'progress/history/krepi/x.md']));
    expect([prev.decidedBy, prev.listedAdrs]).toEqual([['ADR-0050', 'ADR-0051', 'progress/history/krepi/x.md'], undefined]);
  });
});

describe('下一步 budgets', () => {
  it('reads the PR cap of a 下一步 item; a batch budget has none', () => {
    // casxi-build 6ee2e93: progress/projects/kalyx-0.2.md:88, krepi-0.1.md:139 and :141.
    expect(parseNextBudget('P0 输出规则与公共部件；预算 M，≤3 PR，评审按级 2，用 0 个。')).toEqual({
      budget: { raw: 'M，≤3 PR，评审按级 2，用 0 个', size: 'M', prLimit: 3, prLimitText: '≤3 PR' }, used: 0,
    });
    expect(parseNextBudget('Pi 5 HIL；预算 M，≤4 PR（krepi 与 ktema 合计）。').budget).toMatchObject({ prLimit: 4, prLimitText: '≤4 PR（krepi 与 ktema 合计）' });
    expect(parseNextBudget('比较提案与 ADR；预算 S，krepi 1 个 PR。').budget).toMatchObject({ prLimit: 1, prLimitText: '1 个 PR' });
    // Batch budgets as the plans write them (plans/krepi-0.1.md F01/T07, V02/T03; kosmo F04/T02).
    for (const body of ['安全页；预算 S，≤3 批（casxi-build，每批 1 个 PR，不计 PR 预算）。', '立场清单；预算 S，1 批（只改 casxi-build），用 0 个。', '预算 S，≤3 批，每批 1 个 PR。']) {
      const { budget } = parseNextBudget(body);
      expect(budget?.size).toBe('S');
      expect(budget?.prLimit).toBeUndefined();
    }
    // A figure inside an aside is not the cap.
    expect(parseNextBudget('预算 M（kyto 1 个 PR、本仓库 1 个 PR）。').budget?.prLimit).toBeUndefined();
  });
});

// The sections the spec's summary table names for T12 (with its ### 已决定, T13), T11 and T15: a
// table there whose header is not the type's is not read and is the warning table-header-drift, as
// under ## 发现登记 (T14). A page that is not current reads the old headers of lib/legacy.ts too.
describe('register tables of another header (T12, T13, T11, T15)', () => {
  const KOINE = 'progress/projects/koine-0.3.md';
  const page = (section: string, header: string, row: string) => {
    const n = header.split('|').length - 2;
    return ['# koine 0.3 阶段：当前状态', '', section, '', header, `|${' --- |'.repeat(n)}`, row, ''].join('\n');
  };
  const read = (text: string, legacy = false) => parseStatusPage(text, sourceRef('casxi-build', SHA, KOINE), { legacy });
  const drift = (p: ReturnType<typeof read>) => p.diagnostics.filter(d => d.code === 'table-header-drift').map(d => [d.level, d.message]);
  const OD = '| OD-D901 | 问题 | `koine/0.3/A01/T00` | 默认 |';

  it('reads T12 as the spec writes it, and nothing is reported', () => {
    const p = read(page('## 待负责人决定', '| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |', OD));
    expect(p.ownerDecisions.map(o => o.id)).toEqual(['OD-D901']);
    expect(drift(p)).toEqual([]);
  });

  it('does not read an open decisions table with one more column, and says so', () => {
    const p = read(page('## 待负责人决定', '| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 | 备注 |', `${OD.slice(0, -1)}| x |`));
    expect(p.ownerDecisions).toEqual([]);
    expect(drift(p)).toEqual([['warning', 'a table under ## 待负责人决定 has the header "编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 | 备注", '
      + 'not T12\'s 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 or T13\'s 编号 | 决定日期 | 结论 | 记入; not read']]);
  });

  it('reads the old header 编号|待决定事项|涉及任务|决定前的处理 only on a page that is not current', () => {
    const text = page('## 待负责人决定', '| 编号 | 待决定事项 | 涉及任务 | 决定前的处理 |', OD);
    const current = read(text);
    expect(current.ownerDecisions).toEqual([]);
    expect(drift(current).map(([level]) => level)).toEqual(['warning']);
    const old = read(text, true);
    expect(old.ownerDecisions.map(o => o.id)).toEqual(['OD-D901']);
    expect(drift(old)).toEqual([]);
  });

  it('checks ### 已决定 as part of ## 待负责人决定: T13 is read, another header is reported', () => {
    const decided = (header: string, row: string) => ['# koine 0.3', '', '## 待负责人决定', '', '### 已决定', '', header, '| --- | --- | --- | --- |', row, ''].join('\n');
    const ok = read(decided('| 编号 | 决定日期 | 结论 | 记入 |', '| OD-D902 | 2026-12-04 | 甲 | — |'));
    expect([ok.ownerDecisions.map(o => o.id), drift(ok)]).toEqual([['OD-D902'], []]);
    const other = read(decided('| 编号 | 日期 | 结论 | 记入 |', '| OD-D902 | 2026-12-04 | 甲 | — |'));
    expect([other.ownerDecisions, drift(other).length]).toEqual([[], 1]);
  });

  it('does the same for the version checkpoints (T11) and the samples (T15)', () => {
    const cp = read(page('## 版本检查点', '| 版本（标签） | 标签 | 收据 | 说明 |', '| `v0.3.0` | 未打 | — | x |'));
    expect([cp.checkpoints, drift(cp).map(([level]) => level)]).toEqual([[], ['warning']]);
    expect(read(page('## 版本检查点', '| 版本（标签） | 标签 | 收据 |', '| `v0.3.0` | 未打 | — |')).checkpoints.map(c => c.tag)).toEqual(['v0.3.0']);
    const samples = read(page('## 样件登记', '| 样件（型号） | 依据 | 数量 | 状态 | 记录 | 单价 |', '| CM5 | 授权 | 1 | 已到货 | — | 9 |'));
    expect([samples.samples, drift(samples).map(([level]) => level)]).toEqual([[], ['warning']]);
    // The same table as T15 writes it is read, and nothing is reported (the batch 1 verification's item 4).
    const t15 = read(page('## 样件登记', '| 样件（型号） | 依据 | 数量 | 状态 | 记录 |', '| CM5 | 授权 | 1 | 已到货 | — |'));
    expect([t15.samples.map(x => x.title), drift(t15)]).toEqual([['CM5'], []]);
  });

  it('takes only the project keys the model has from the overview (ktema is no project of the site)', () => {
    const readme = ['# 进度', '', '## 已启动项目', '', '| Project | 工作状态 | 当前权威记录 |', '| --- | --- | --- |', '| casξ · ktema | PLANNED | — |', ''].join('\n');
    const r = parseProgressReadme(readme, sourceRef('casxi-build', SHA, 'progress/README.md'));
    expect(r.projects).toEqual([]);
    expect(r.diagnostics.map(d => d.code)).toEqual(['readme-unknown-project', 'readme-no-stage-table']);
  });
});
