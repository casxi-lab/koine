// The fixtures of the stage checks (tests/stages/stages.test.ts), as scripts/test_krepi_stages.py had them at
// koine@60e34d26 (the start commit of koine/0.3/A01/T01), written out by line: a krepi stage of two milestones and
// four tasks with its status page, delivery plan and the retired ID ledger; a koine stage; the krepi stage split by
// milestone (ADR-0066). The depth limit of the krepi delivery plan is the checker's DEPTH_LIMIT (19), koine's 6: each
// delivery plan gives its own in the small table 链深上限 (T63), to which the sentence of guardrail 9 points.

/** The small table of a delivery plan that gives the depth limit (T63), as the last lines of the page. */
export const depthTable = (limit: number | string): string => `\n#### 链深上限\n\n| 链深上限 | 说明 |\n| --- | --- |\n| ${limit} | — |\n`;

/** The text of a plan above whose queue (`| 位次 | Task ID | 目标 |`) marks `ids` reserved: the 预留 column of T04 added. */
export function withReserved(plan: string, ...ids: string[]): string {
  const out = plan.replace('| 位次 | Task ID | 目标 |\n| --- | --- | --- |\n', '| 位次 | Task ID | 预留 | 目标 |\n| --- | --- | --- | --- |\n')
    .replace(/^\| (\d+) \| `([^`]+)` \| ([^|]*) \|$/gm, (_, n: string, id: string, goal: string) => `| ${n} | \`${id}\` | ${ids.includes(id) ? '是' : '—'} | ${goal} |`)
    .replace(/^\| (P\d+) \| — \| ([^|]*) \|$/gm, '| $1 | — | — | $2 |');
  if (ids.some(id => !out.includes(`\`${id}\` | 是 |`))) throw new Error(`the queue lists not all of ${ids.join('、')}`);
  return out;
}

export const PLAN = 'plans/krepi-0.1.md';

export const STATE = 'progress/projects/krepi-0.1.md';

export const OVERVIEW = 'plans/krepi.md';

export const FIXTURE_PLAN = [
  '# krepi 0.1',
  '',
  '| ID | 成果 | 关闭条件 |',
  '| --- | --- | --- |',
  '| krepi/0.1/F00 | 基座 | 本节任务全部 COMPLETE |',
  '| krepi/0.1/V00 | 证明 | 本节任务全部 COMPLETE |',
  '',
  '### krepi/0.1/F00 基座',
  '',
  '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |',
  '| --- | --- | --- | --- | --- | --- |',
  '| krepi/0.1/F00/T00 | 仓库 | — | D1：初始提交 | — | S |',
  '| krepi/0.1/F00/T01 | 工具链 | `krepi/0.1/F00/T00` | D1：固定版本 | — | M |',
  '| krepi/0.1/F00/T02 | CI | `krepi/0.1/F00/T01` | D1：required 检查 | — | M |',
  '',
  '### krepi/0.1/V00 证明',
  '',
  '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |',
  '| --- | --- | --- | --- | --- | --- |',
  '| krepi/0.1/V00/T00 | 证明工程 | `krepi/0.1/F00/T01` | D1：布局 | — | M |',
  '',
  '## 推进队列',
  '',
  '| 位次 | Task ID | 目标 |',
  '| --- | --- | --- |',
  '| 1 | `krepi/0.1/F00/T00` | 仓库 |',
  '| 2 | `krepi/0.1/F00/T01` | 工具链 |',
  '| 3 | `krepi/0.1/V00/T00` | 证明工程 |',
  '| 4 | `krepi/0.1/F00/T02` | CI |',
  '',
  '## 取消的任务',
  '',
  '| 取消的 ID | 取消日期 | 原范围 | 继任 |',
  '| --- | --- | --- | --- |',
  '| krepi/0.1/V00/T01 | 2026-11-03 | 旧证明目标 | `krepi/0.1/V00/T00` |',
  '',
].join('\n');

export const FIXTURE_STATE = [
  '# krepi 0.1 状态',
  '',
  '| ID | 工作状态 | 验证结果 | 说明 |',
  '| --- | --- | --- | --- |',
  '| krepi/0.1/F00 | IN PROGRESS | NOT RUN | 基座 |',
  '| krepi/0.1/V00 | PLANNED | NOT RUN | 证明 |',
  '| krepi/0.1/F00/T00 | IN PROGRESS | NOT RUN | 队列第 1 位 |',
  '',
].join('\n');

export const FIXTURE_OVERVIEW = [
  '# krepi',
  '',
  '首个任务为 `krepi/0.1/F00/T00`，基座为 krepi/0.1/F00/T00–T02。',
  '',
  '9. 链深只计未完成任务、含自身，链深上限见下面的 [小表](#链深上限)。',
  '',
].join('\n') + depthTable(19);

export const MIGRATION = 'plans/krepi-id-migration.md';

export const FIXTURE_MIGRATION = [
  '# 旧编号对照',
  '',
  '本页已退役，见 [迁移的例外](../docs/governance/documents.md#迁移的例外) 与 [编号规则](krepi.md#里程碑编号)；',
  '目标全集 `plans/krepi-target-scope.md`，所引的行 `plans/krepi-0.1.md:3` 与 plans/krepi.md:5。',
  '',
  '## 0.1 计划变更',
  '',
  '### 作废编号',
  '',
  '| 取消的 ID | 取消日期 | 原范围 | 继任 |',
  '| --- | --- | --- | --- |',
  '| krepi/0.1/V00/T01 | 2026-11-03 | 旧证明目标 | krepi/0.1/V00/T00 |',
  '',
  '### 新增编号',
  '',
  '无。',
  '',
].join('\n');

export const KOINE_PLAN = 'plans/koine-0.1.md';

export const KOINE_STATE = 'progress/projects/koine-0.1.md';

export const KOINE_OVERVIEW = 'plans/koine.md';

export const KOINE_FIXTURE_PLAN = [
  '# koine 0.1',
  '',
  '| ID | 成果 | 关闭条件 |',
  '| --- | --- | --- |',
  '| koine/0.1/G00 | 文档模型 | 本节任务全部 COMPLETE |',
  '| koine/0.1/A00 | CI | 本节任务全部 COMPLETE |',
  '| koine/0.1/C00 | 回填与归档 | 本节任务全部 COMPLETE |',
  '',
  '### koine/0.1/G00 文档模型',
  '',
  '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |',
  '| --- | --- | --- | --- | --- | --- |',
  '| koine/0.1/G00/T00 | 类别与生命周期 ADR | — | D1：类别表 | 迁移（`koine/0.1/C00/T00`） | S |',
  '',
  '### koine/0.1/A00 CI',
  '',
  '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |',
  '| --- | --- | --- | --- | --- | --- |',
  '| koine/0.1/A00/T00 | CI | — | D1：工作流；D2：告知 `krepi/0.1/F00/T02` 的会话 | — | S |',
  '',
  '### koine/0.1/C00 回填与归档',
  '',
  '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |',
  '| --- | --- | --- | --- | --- | --- |',
  '| koine/0.1/C00/T00 | 归档迁移 | `koine/0.1/G00/T00` | D1：迁移 | — | M |',
  '',
  '## 推进队列',
  '',
  '| 位次 | Task ID | 目标 |',
  '| --- | --- | --- |',
  '| P0 | — | 立项 |',
  '| 1 | `koine/0.1/A00/T00` | CI |',
  '| 2 | `koine/0.1/G00/T00` | 类别与生命周期 |',
  '| 3 | `koine/0.1/C00/T00` | 归档迁移 |',
  '',
].join('\n');

export const KOINE_FIXTURE_STATE = [
  '# koine 0.1 状态',
  '',
  '| ID | 工作状态 | 验证结果 | 说明 |',
  '| --- | --- | --- | --- |',
  '| koine/0.1/G00 | PLANNED | NOT RUN | 文档模型 |',
  '| koine/0.1/A00 | PLANNED | NOT RUN | CI |',
  '| koine/0.1/C00 | PLANNED | NOT RUN | 回填与归档 |',
  '| koine/0.1/A00/T00 | PLANNED | NOT RUN | 队列第 1 位 |',
  '',
].join('\n');

export const KOINE_FIXTURE_OVERVIEW = [
  '# koine',
  '',
  '链深只计未完成任务、含自身，链深上限见下面的 [小表](#链深上限)。',
  '',
].join('\n') + depthTable(6);

export const SPLIT_PLAN_F00 = 'plans/krepi-0.1-f00.md';

export const SPLIT_PLAN_V00 = 'plans/krepi-0.1-v00.md';

export const SPLIT_STATE_F00 = 'progress/projects/krepi-0.1-f00.md';

export const SPLIT_STATE_V00 = 'progress/projects/krepi-0.1-v00.md';

export const SPLIT_FIXTURE_PLAN = [
  '# krepi 0.1',
  '',
  '| ID | 成果 | 关闭条件 |',
  '| --- | --- | --- |',
  '| krepi/0.1/F00 | 基座 | 本节任务全部 COMPLETE |',
  '| krepi/0.1/V00 | 证明 | 本节任务全部 COMPLETE |',
  '',
  '### krepi/0.1/F00 基座',
  '',
  '导言、退出条件与任务表见 [里程碑页](krepi-0.1-f00.md)。',
  '',
  '### krepi/0.1/V00 证明',
  '',
  '导言、退出条件与任务表见 [里程碑页](krepi-0.1-v00.md)。',
  '',
  '## 推进队列',
  '',
  '| 位次 | Task ID | 目标 |',
  '| --- | --- | --- |',
  '| 1 | `krepi/0.1/F00/T00` | 仓库 |',
  '| 2 | `krepi/0.1/F00/T01` | 工具链 |',
  '| 3 | `krepi/0.1/V00/T00` | 证明工程 |',
  '| 4 | `krepi/0.1/F00/T02` | CI |',
  '',
  '## 取消的任务',
  '',
  '| 取消的 ID | 取消日期 | 原范围 | 继任 |',
  '| --- | --- | --- | --- |',
  '| krepi/0.1/V00/T01 | 2026-11-03 | 旧证明目标 | `krepi/0.1/V00/T00` |',
  '',
].join('\n');

export const SPLIT_FIXTURE_PLAN_F00 = [
  '# krepi/0.1/F00 基座',
  '',
  '[krepi 0.1](krepi-0.1.md) 的里程碑页。',
  '',
  '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |',
  '| --- | --- | --- | --- | --- | --- |',
  '| krepi/0.1/F00/T00 | 仓库 | — | D1：初始提交 | — | S |',
  '| krepi/0.1/F00/T01 | 工具链 | `krepi/0.1/F00/T00` | D1：固定版本 | — | M |',
  '| krepi/0.1/F00/T02 | CI | `krepi/0.1/F00/T01` | D1：required 检查 | — | M |',
  '',
].join('\n');

export const SPLIT_FIXTURE_PLAN_V00 = [
  '# krepi/0.1/V00 证明',
  '',
  '[krepi 0.1](krepi-0.1.md) 的里程碑页。',
  '',
  '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |',
  '| --- | --- | --- | --- | --- | --- |',
  '| krepi/0.1/V00/T00 | 证明工程 | `krepi/0.1/F00/T01` | D1：布局 | — | M |',
  '',
].join('\n');

export const SPLIT_FIXTURE_STATE = [
  '# krepi 0.1 状态',
  '',
  '| ID | 工作状态 | 验证结果 | 说明 |',
  '| --- | --- | --- | --- |',
  '| krepi/0.1/F00 | IN PROGRESS | NOT RUN | 基座；3 个任务；T00 IN PROGRESS |',
  '| krepi/0.1/V00 | PLANNED | NOT RUN | 证明；1 个任务 |',
  '',
  '## 任务',
  '',
  '- [krepi/0.1/F00 基座](krepi-0.1-f00.md)',
  '- [krepi/0.1/V00 证明](krepi-0.1-v00.md)',
  '',
  '## 下一步',
  '',
  '按 [推进队列](../../plans/krepi-0.1.md#推进队列) 投影。',
  '',
  '1. `krepi/0.1/F00/T00`（活动，已开工）：批 1，D1；剩余预算 S，≤1 PR，用 0。',
  '',
].join('\n');

export const SPLIT_FIXTURE_STATE_F00 = [
  '# krepi/0.1/F00 基座',
  '',
  '[krepi 0.1 状态](krepi-0.1.md) 的里程碑页。',
  '',
  '| ID | 工作状态 | 验证结果 | 说明 |',
  '| --- | --- | --- | --- |',
  '| krepi/0.1/F00/T00 | IN PROGRESS | NOT RUN | 开工 |',
  '',
].join('\n');

export const SPLIT_FIXTURE_STATE_V00 = [
  '# krepi/0.1/V00 证明',
  '',
  '[krepi 0.1 状态](krepi-0.1.md) 的里程碑页。',
  '',
  '| ID | 工作状态 | 验证结果 | 说明 |',
  '| --- | --- | --- | --- |',
  '| krepi/0.1/V00/T00 | PLANNED | NOT RUN | 未开工 |',
  '',
].join('\n');

export const README = 'progress/README.md';

export const SPLIT_README = [
  '# 进度总览',
  '',
  '| Project | 工作状态 | 当前权威记录 |',
  '| --- | --- | --- |',
  '| casξ · krepi | IN PROGRESS | [krepi 0.1 状态](projects/krepi-0.1.md)；[0.1 阶段计划](../plans/krepi-0.1.md) |',
  '',
].join('\n');

export const DEPTH_LIMIT = 19;
export const HANDOFF_LIMIT = 3;

// The kalyx, kosmo and kyto stages of the checker's KalyxStages, KosmoStages and KytoStages (koine/0.3/A01/T01 batch
// 2). The kalyx plan names a krepi task as a dependency, the kosmo plan kalyx and krepi tasks in its exclusions, the
// kyto plan a krepi task and prerequisites that wait on each other in its criteria: the other projects' runs check those.

export const KALYX_PLAN = 'plans/kalyx-0.1.md';

export const KALYX_STATE = 'progress/projects/kalyx-0.1.md';

export const KALYX_OVERVIEW = 'plans/kalyx.md';

export const KALYX_DEPTH_LIMIT = 12;

export const KALYX_FIXTURE_PLAN = [
  '# kalyx 0.1',
  '',
  '| ID | 成果 | 关闭条件 |',
  '| --- | --- | --- |',
  '| kalyx/0.1/F00 | 工程基座 | 本节任务全部 COMPLETE |',
  '| kalyx/0.1/F01 | 底层概念 | 本节任务全部 COMPLETE |',
  '',
  '### kalyx/0.1/F00 工程基座',
  '',
  '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |',
  '| --- | --- | --- | --- | --- | --- |',
  '| kalyx/0.1/F00/T00 | 仓库规则 | `krepi/0.1/F00/T00` | D1：规则 | — | M |',
  '| kalyx/0.1/F00/T01 | 答案向量 | `kalyx/0.1/F00/T00` | D1：向量 | — | S |',
  '',
  '### kalyx/0.1/F01 底层概念',
  '',
  '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |',
  '| --- | --- | --- | --- | --- | --- |',
  '| kalyx/0.1/F01/T00 | 接口约定 | `kalyx/0.1/F00/T00` | D1：约定 | `kalyx/0.1/F00/T01` | M |',
  '',
  '## 推进队列',
  '',
  '| 位次 | Task ID | 目标 |',
  '| --- | --- | --- |',
  '| 1 | `kalyx/0.1/F00/T00` | 仓库规则 |',
  '| 2 | `kalyx/0.1/F01/T00` | 接口约定 |',
  '| 3 | `kalyx/0.1/F00/T01` | 答案向量 |',
  '',
  '## 取消的任务',
  '',
  '| 取消的 ID | 取消日期 | 原范围 | 继任 |',
  '| --- | --- | --- | --- |',
  '| kalyx/0.1/F01/T01 | 2026-11-06 | 旧接口 | `kalyx/0.1/F01/T00` |',
  '',
].join('\n');

export const KALYX_FIXTURE_STATE = [
  '# kalyx 0.1 状态',
  '',
  '| ID | 工作状态 | 验证结果 | 说明 |',
  '| --- | --- | --- | --- |',
  '| kalyx/0.1/F00 | IN PROGRESS | NOT RUN | 工程基座 |',
  '| kalyx/0.1/F01 | PLANNED | NOT RUN | 底层概念 |',
  '| kalyx/0.1/F00/T00 | IN PROGRESS | NOT RUN | 队列第 1 位 |',
  '',
].join('\n');

export const KALYX_FIXTURE_OVERVIEW = `# kalyx\n\n首个任务为 \`kalyx/0.1/F00/T00\`，基座为 kalyx/0.1/F00/T00–T01。\n\n链深只计未完成任务、含自身，链深上限见下面的 [小表](#链深上限)。\n${depthTable(KALYX_DEPTH_LIMIT)}`;

export const KOSMO_PLAN = 'plans/kosmo-0.1.md';

export const KOSMO_STATE = 'progress/projects/kosmo-0.1.md';

export const KOSMO_OVERVIEW = 'plans/kosmo.md';

export const KOSMO_DEPTH_LIMIT = 12;

export const KOSMO_FIXTURE_PLAN = [
  '# kosmo 0.1',
  '',
  '| ID | 成果 | 关闭条件 |',
  '| --- | --- | --- |',
  '| kosmo/0.1/F00 | 基座与设计规则 | 本节任务全部 COMPLETE |',
  '| kosmo/0.1/F01 | 一行输入 | 本节任务全部 COMPLETE |',
  '',
  '### kosmo/0.1/F00 基座与设计规则',
  '',
  '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |',
  '| --- | --- | --- | --- | --- | --- |',
  '| kosmo/0.1/F00/T00 | 仓库规则 | — | D1：规则 | `kosmo/0.1/F01/T00` | M |',
  '| kosmo/0.1/F00/T01 | 设计规则 | — | D1：ADR | `krepi/0.1/F00/T00` | M |',
  '',
  '### kosmo/0.1/F01 一行输入',
  '',
  '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |',
  '| --- | --- | --- | --- | --- | --- |',
  '| kosmo/0.1/F01/T00 | 编辑结构 | `kosmo/0.1/F00/T00`、`kosmo/0.1/F00/T01` | D1：结构 | `kalyx/0.1/F00/T00` | M |',
  '',
  '## 版本检查点',
  '',
  '| 版本（标签） | 标题 | 任务 | 队列位次 | 检查点门之外的要求 |',
  '| --- | --- | --- | --- | --- |',
  '| `v0.1.0` | 主机上的一行输入 | `kosmo/0.1/F00`–`kosmo/0.1/F01`（3 项） | #1–#3 | 阶段门 |',
  '',
  '## 推进队列',
  '',
  '| 位次 | Task ID | 目标 |',
  '| --- | --- | --- |',
  '| 1 | `kosmo/0.1/F00/T00` | 仓库规则 |',
  '| 2 | `kosmo/0.1/F00/T01` | 设计规则 |',
  '| 3 | `kosmo/0.1/F01/T00` | 编辑结构 |',
  '',
].join('\n');

export const KOSMO_FIXTURE_STATE = [
  '# kosmo 0.1 状态',
  '',
  '| ID | 工作状态 | 验证结果 | 说明 |',
  '| --- | --- | --- | --- |',
  '| kosmo/0.1/F00 | PLANNED | NOT RUN | 基座与设计规则 |',
  '| kosmo/0.1/F01 | PLANNED | NOT RUN | 一行输入 |',
  '| kosmo/0.1/F00/T00 | PLANNED | NOT RUN | 队列第 1 位 |',
  '',
].join('\n');

export const KOSMO_FIXTURE_OVERVIEW = `# kosmo\n\n首个任务为 \`kosmo/0.1/F00/T00\`，基座为 kosmo/0.1/F00/T00–T01。\n\n链深只计未完成任务、含自身，链深上限见下面的 [小表](#链深上限)。\n${depthTable(KOSMO_DEPTH_LIMIT)}`;

export const KYTO_PLAN = 'plans/kyto-0.1.md';

export const KYTO_STATE = 'progress/projects/kyto-0.1.md';

export const KYTO_OVERVIEW = 'plans/kyto.md';

export const KYTO_DEPTH_LIMIT = 4;

export const KYTO_FIXTURE_PLAN = [
  '# kyto 0.1',
  '',
  '| ID | 成果 | 关闭条件 |',
  '| --- | --- | --- |',
  '| kyto/0.1/H00 | HIL 首版 | 本节任务全部 COMPLETE |',
  '| kyto/0.1/E00 | 选型 | 本节任务全部 COMPLETE |',
  '| kyto/0.1/M00 | 工具与草模 | 本节任务全部 COMPLETE |',
  '',
  '### kyto/0.1/H00 HIL 首版',
  '',
  '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |',
  '| --- | --- | --- | --- | --- | --- |',
  '| kyto/0.1/H00/T00 | 工具基座 | — | D1：工作区 | `kyto/0.1/H00/T01`–`kyto/0.1/H00/T03` | M |',
  '| kyto/0.1/H00/T01 | 判定规则 | `kyto/0.1/H00/T00` | D1：契约 | — | M |',
  '| kyto/0.1/H00/T02 | 实物驱动 | `kyto/0.1/H00/T01` | D1：驱动 | — | M |',
  '| kyto/0.1/H00/T03 | 自检 | `kyto/0.1/H00/T02` | D1：自检 | — | M |',
  '',
  '### kyto/0.1/E00 选型',
  '',
  '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |',
  '| --- | --- | --- | --- | --- | --- |',
  '| kyto/0.1/E00/T00 | 产品屏 | — | D1：提案 | — | M |',
  '| kyto/0.1/E00/T01 | 键盘 | — | D1：提案 | — | M |',
  '| kyto/0.1/E00/T02 | 电源 | — | D1：提案；D5：等 `kyto/0.1/M00/T01` 的形态 ADR | — | M |',
  '',
  '### kyto/0.1/M00 工具与草模',
  '',
  '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |',
  '| --- | --- | --- | --- | --- | --- |',
  '| kyto/0.1/M00/T00 | 工具链 | — | D1：提案 | — | M |',
  '| kyto/0.1/M00/T01 | 形态 | — | D1：尺寸取自 `kyto/0.1/E00/T00`–`kyto/0.1/E00/T02`；D3：对照 `krepi/0.1/F01/T04` | — | M |',
  '',
  '## 推进队列',
  '',
  '| 位次 | Task ID | 目标 |',
  '| --- | --- | --- |',
  '| P0 | — | 本计划变更 |',
  '| 1 | `kyto/0.1/H00/T00` | 工具基座 |',
  '| 2 | `kyto/0.1/H00/T01` | 判定规则 |',
  '| 3 | `kyto/0.1/H00/T02` | 实物驱动 |',
  '| 4 | `kyto/0.1/H00/T03` | 自检 |',
  '| 5 | `kyto/0.1/E00/T00` | 产品屏 |',
  '| 6 | `kyto/0.1/E00/T01` | 键盘 |',
  '| 7 | `kyto/0.1/E00/T02` | 电源 |',
  '| 8 | `kyto/0.1/M00/T00` | 工具链 |',
  '| 9 | `kyto/0.1/M00/T01` | 形态 |',
  '',
].join('\n');

export const KYTO_FIXTURE_STATE = [
  '# kyto 0.1 状态',
  '',
  '| ID | 工作状态 | 验证结果 | 说明 |',
  '| --- | --- | --- | --- |',
  '| kyto/0.1/H00 | PLANNED | NOT RUN | HIL 首版 |',
  '| kyto/0.1/E00 | PLANNED | NOT RUN | 选型 |',
  '| kyto/0.1/M00 | PLANNED | NOT RUN | 工具与草模 |',
  '| kyto/0.1/H00/T00 | PLANNED | NOT RUN | 队列第 1 位 |',
  '',
].join('\n');

export const KYTO_FIXTURE_OVERVIEW = `# kyto\n\n主线 E 为电气设计、M 为结构设计、H 为 HIL。\n\n链深只计未完成任务、含自身，链深上限见下面的 [小表](#链深上限)。\n${depthTable(KYTO_DEPTH_LIMIT)}`;

// The status rows and 下一步 of a current stage status page (the checker's StatusRows, PerformanceMilestone, NextSteps and
// ActiveSlotCount): a koine 0.2 stage of three milestones whose status page the overview names.

export const README_TABLE = '| Project | 工作状态 | 当前权威记录 |\n| --- | --- | --- |\n';

export const STATUS_HEADER = '| ID | 工作状态 | 验证结果 | 说明 |\n| --- | --- | --- | --- |\n';

export const ROWS_PLAN = 'plans/koine-0.2.md';

export const ROWS_STATE = 'progress/projects/koine-0.2.md';

export const ROWS_FIXTURE_PLAN = [
  '# koine 0.2',
  '',
  '| ID | 成果 | 关闭条件 |',
  '| --- | --- | --- |',
  '| koine/0.2/G00 | 复核与写法（决策）：三份 ADR | 本节任务全部 COMPLETE |',
  '| koine/0.2/A00 | 门 | 本节任务全部 COMPLETE |',
  '| koine/0.2/C00 | 大页面的拆分 | 本节任务全部 COMPLETE |',
  '',
  '### koine/0.2/G00 复核与写法（决策）',
  '',
  '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |',
  '| --- | --- | --- | --- | --- | --- |',
  '| koine/0.2/G00/T00 | 拆分 ADR | — | D1：ADR | — | M |',
  '| koine/0.2/G00/T01 | 编号 ADR | — | D1：ADR | — | M |',
  '| koine/0.2/G00/T02 | 引文 ADR | — | D1：ADR | — | M |',
  '',
  '### koine/0.2/A00 门',
  '',
  '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |',
  '| --- | --- | --- | --- | --- | --- |',
  '| koine/0.2/A00/T00 | 抽取器 | — | D1：读法 | — | M |',
  '| koine/0.2/A00/T01 | 比较 | `koine/0.2/A00/T00` | D1：比较 | — | M |',
  '',
  '### koine/0.2/C00 大页面的拆分',
  '',
  '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |',
  '| --- | --- | --- | --- | --- | --- |',
  '| koine/0.2/C00/T00 | 拆分 | `koine/0.2/G00/T00` | D1：拆分 | — | M |',
  '',
  '## 推进队列',
  '',
  '| 位次 | Task ID | 目标 |',
  '| --- | --- | --- |',
  '| 1 | `koine/0.2/G00/T00` | 拆分 ADR |',
  '| 2 | `koine/0.2/A00/T00` | 抽取器 |',
  '| 3 | `koine/0.2/G00/T01` | 编号 ADR |',
  '| 4 | `koine/0.2/G00/T02` | 引文 ADR |',
  '| 5 | `koine/0.2/A00/T01` | 比较 |',
  '| 6 | `koine/0.2/C00/T00` | 拆分 |',
  '',
].join('\n');

export const ROWS_FIXTURE_STATE = [
  '# koine 0.2 状态',
  '',
  '| ID | 工作状态 | 验证结果 | 说明 |',
  '| --- | --- | --- | --- |',
  '| koine/0.2/G00 | COMPLETE | PASS | 复核与写法（决策）；3 个任务；T00–T02 COMPLETE |',
  '| koine/0.2/A00 | IN PROGRESS | NOT RUN | 门；2 个任务；T00 COMPLETE；T01 IN PROGRESS |',
  '| koine/0.2/C00 | PLANNED | NOT RUN | 大页面的拆分；1 个任务 |',
  '',
  '| ID | 工作状态 | 验证结果 | 说明 |',
  '| --- | --- | --- | --- |',
  '| koine/0.2/G00/T00 | COMPLETE | PASS | D1 勾选 |',
  '| koine/0.2/G00/T01 | COMPLETE | PASS | D1 勾选 |',
  '| koine/0.2/G00/T02 | COMPLETE | PASS | D1 勾选 |',
  '| koine/0.2/A00/T00 | COMPLETE | PASS | D1 勾选 |',
  '| koine/0.2/A00/T01 | IN PROGRESS | NOT RUN | 开工；判据未勾选；预算 M，≤2 批，用 0 |',
  '',
  '## 下一步',
  '',
  '按 [推进队列](../../plans/koine-0.2.md#推进队列) 与 TS-17 投影，活动位是前 3 个可执行条目；P0 不是任务。',
  '',
  '1. `koine/0.2/A00/T01`（活动，已开工）：批 1，D1；剩余预算 M，≤2 批，用 0。',
  '2. `koine/0.2/C00/T00`（活动，未开工）：本批判据待开工记录；剩余预算 M，≤2 个 `atlas/` 的 PR，用 0。',
  '',
].join('\n');

export const ROWS_README = `# 进度总览\n\n${README_TABLE}| casξ · koine | IN PROGRESS | [koine 0.2 状态](projects/koine-0.2.md)；[0.2 阶段计划](../plans/koine-0.2.md) |\n`;

export const ROWS_RULE = '(docs/governance/metadata.md#计划与状态页的表)';

export const KOSMO_ROW = '| casξ · kosmo | IN PROGRESS | [kosmo 0.2 状态](projects/kosmo-0.2.md) |\n';
