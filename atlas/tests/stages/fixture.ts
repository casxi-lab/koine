// The fixtures of the stage checks (tests/stages/stages.test.ts), as scripts/test_krepi_stages.py had them at
// koine@60e34d26 (the start commit of koine/0.3/A01/T01), written out by line: a krepi stage of two milestones and
// four tasks with its status page, delivery plan and the retired ID ledger; a koine stage; the krepi stage split by
// milestone (ADR-0066). The depth limit of the krepi delivery plan is the checker's DEPTH_LIMIT (19), koine's 6.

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
  '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |',
  '| --- | --- | --- | --- | --- | --- |',
  '| krepi/0.1/F00/T00 | 仓库 | — | D1：初始提交 | — | S |',
  '| krepi/0.1/F00/T01 | 工具链 | `krepi/0.1/F00/T00` | D1：固定版本 | — | M |',
  '| krepi/0.1/F00/T02 | CI | `krepi/0.1/F00/T01` | D1：required 检查 | — | M |',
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
  '9. 链深只计未完成任务、含自身，链深上限为 19。',
  '',
].join('\n');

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
  '| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |',
  '| --- | --- | --- | --- | --- | --- |',
  '| koine/0.1/G00/T00 | 类别与生命周期 ADR | — | D1：类别表 | 迁移（`koine/0.1/C00/T00`） | S |',
  '| koine/0.1/A00/T00 | CI | — | D1：工作流；D2：告知 `krepi/0.1/F00/T02` 的会话 | — | S |',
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
  '链深只计未完成任务、含自身，链深上限为 6。',
  '',
].join('\n');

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
