# koine 0.3 阶段：当前状态

- 更新时间：2026-12-06（America/Los_Angeles）。
- 范围、依赖与 [推进队列](../../plans/koine-0.3.md#推进队列) 见 [0.3 阶段计划](../../plans/koine-0.3.md)。

0.3 的样例页：页首与各节导言不导入、不渲染（OD-D285 第 2 题）。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| koine/0.3/G00 | IN PROGRESS | NOT RUN | 决策；2 个任务；T03 COMPLETE；T04 IN PROGRESS |
| koine/0.3/A05 | IN PROGRESS | NOT RUN | 台账；3 个任务；T00 COMPLETE；T01 IN PROGRESS |
| koine/0.3/C00 | IN PROGRESS | NOT RUN | 迁移；1 个任务；T05 BLOCKED |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| koine/0.3/G00/T03 | COMPLETE | PASS | D1、D2 勾选；[开工](../history/koine/2026-12-04-g00-t03-start.md)、[关闭](../history/koine/2026-12-05-g00-t03-close.md)；预算 M，≤3 批，用 2 |
| koine/0.3/G00/T04 | IN PROGRESS | NOT RUN | 批 1 勾选 D1，纯等待负责人决定；[开工](../history/koine/2026-12-05-g00-t04-start.md) |
| koine/0.3/A05/T00 | COMPLETE | PASS | D1 勾选；[开工](../history/koine/2026-12-04-a05-t00-start.md)、[关闭](../history/koine/2026-12-05-a05-t00-close.md)；预算 L，≤5 个 `atlas/` 的 PR，用 4 |
| koine/0.3/A05/T01 | IN PROGRESS | NOT RUN | 已开工，未勾选；[开工](../history/koine/2026-12-06-a05-t01-start.md) |
|  koine/0.3/A05/T02  | PLANNED | NOT RUN | 未开工 |
| koine/0.3/C00/T05 | BLOCKED | NOT RUN | 停止（TS-07 第 6 项）；[开工](../history/koine/2026-12-04-c00-t05-start.md)、[停止](../history/koine/2026-12-05-c00-t05-stop.md) |

## 活动位数

| 活动位数 | 决定 | 日期 |
| --- | --- | --- |
| 6 | OD-D274 | 2026-12-05 |

## 下一步

按推进队列投影（样例）。

1. `koine/0.3/A05/T01`（活动，已开工）：批 1，D1；剩余预算 M，≤3 个 `atlas/` 的 PR，用 0。
2. `koine/0.3/A05/T02`（活动，未开工）：本批判据待开工记录；剩余预算 M，≤3 个 `atlas/` 的 PR，用 0。
3. `koine/0.3/G00/T04`（纯等待负责人决定）：批 2，D2；剩余预算 M，≤2 批，用 1。

## 待负责人决定

下列事项需要负责人决定（样例）。

| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |
| --- | --- | --- | --- |
| OD-D290 | `koine/0.3/G00/T04` 的 ADR 是否批准 | `koine/0.3/G00/T04` D2 | 批准；决定前停在 D2 |

### 已决定

| 编号 | 决定日期 | 结论 | 记入 |
| --- | --- | --- | --- |
| OD-D274 | 2026-12-05 | 活动位数改为 6 | [`koine/0.3/A05/T00` 关闭记录](../history/koine/2026-12-05-a05-t00-close.md#负责人的决定) |
| OD-D285 | 2026-12-06 | 开工时四题都选推荐项 | [开工记录](../history/koine/2026-12-04-g00-t03-start.md) |

## 发现登记

执行中发现的问题登记在此（TS-08；样例）。

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
| DD-200 | 2026-11-30 | OPEN | `koine/0.3/A05/T00` 批 1 | 导出的快照没有写阶段目录的去留 | 由 `koine/0.3/A05/T02` 开工时纳入或拒绝（中） | — |
| DD-224 | 2026-12-06 | OPEN | `koine/0.3/A05/T01` [批 1](../history/koine/2026-12-04-a05-t00-start.md#发现) | （中）对账器首次启动的补读不带“待判的关闭” | 由 `koine/0.3/A05/T02` 批 1 以计划变更纳入 | `koine/0.3/A05/T02` |

### 已处置

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
| DD-214 | 2026-12-05 | ABSORBED | `koine/0.3/A05/T00` 批 3 | （中）旧阶段的快照留不留 | 已纳入开工记录 | `koine/0.3/A05/T01` |
| DD-210 | 2026-12-04 | RESOLVED | `koine/0.3/G00/T03` 批 1 | （中）发现的读数漏了已处置一表 | 已由批 2 处置 | `koine/0.3/G00/T03` |
| DD-205 | 2026-12-04 | DEFERRED | `koine/0.3/A05/T00` 批 2 | （中）判据引用作键 | 延后到 `koine/0.3/A05/T01` 之后 | `koine/0.3/A05/T01` |
| DD-201 | 2026-12-03 | RESOLVED | `koine/0.3/A05/T00` 开工 | （中）没有记录列出它的处置 | 已改 | — |
