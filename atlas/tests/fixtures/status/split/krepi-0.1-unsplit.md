# krepi 0.1 阶段：当前状态

- 更新时间：2026-12-02（America/Los_Angeles）。
- 样例（SYNTHETIC）：拆分之前的状态页。同一目录的 krepi-0.1.md、krepi-0.1-f00.md 与 krepi-0.1-v00.md 是它按 ADR-0066 决策 3 拆开的索引页与两个里程碑页，状态行与本页相同。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| krepi/0.1/F00 | IN PROGRESS | NOT RUN | 基座；2 个任务；T00 COMPLETE；T01 IN PROGRESS |
| krepi/0.1/V00 | PLANNED | NOT RUN | 证明工程；2 个任务 |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| krepi/0.1/F00/T00 | COMPLETE | PASS | D1、D2 均已勾选 |
| krepi/0.1/F00/T01 | IN PROGRESS | NOT RUN | 开工 |
| krepi/0.1/V00/T00 | PLANNED | NOT RUN | 未开工 |
| krepi/0.1/V00/T02 | PLANNED | NOT RUN | 未开工 |

## 下一步

按 [推进队列](../../plans/krepi-0.1.md#推进队列) 投影；活动位是队列中前 3 个可执行条目（TS-17）。

1. `krepi/0.1/F00/T01`（活动，已开工）：批 1，D1；剩余预算 M，≤2 PR，用 0。
2. `krepi/0.1/V00/T00`（活动，未开工）：本批判据待开工记录；剩余预算 M，≤2 PR，用 0。

## 发现登记

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
| KD-01 | 2026-11-18 | OPEN | `krepi/0.1/F00/T00` | 甲 | 乙 | `krepi/0.1/F00/T01` |
