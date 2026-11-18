# koine 0.1 阶段：当前状态

- 更新时间：2026-11-17（America/Los_Angeles）。
- 范围、依赖、完成判据、阶段门与 [推进队列](../../plans/koine-0.1.md#推进队列) 见 [0.1 阶段计划](../../plans/koine-0.1.md)；项目总则、线数、TS 规则的读法与护栏见 [koine 交付计划](../../plans/koine.md)；0.2 及以后的版本与代码见 [目标全集](../../plans/koine-target-scope.md)。
- 规则：状态值的含义见 [跟踪约定](../../docs/governance/tracking.md#工作状态与验证结果)，开工、停止与记录规则见 [任务边界与防扩张规则](../../docs/governance/task-scoping.md)。状态行第 4 列不超过 300 个字符，只写判据勾选、批次、阻塞与链接，不写队列位次（以推进队列为准），叙述放在历史记录。里程碑行的 IN PROGRESS 表示已有任务开工或结案、尚未全部完成。

立项见 [ADR-0054](../../docs/decisions/0054-koine-project.md) 与 [立项记录](../history/koine/2026-11-17-founding.md)；里程碑、任务、预算与链深见 [0.1 阶段计划](../../plans/koine-0.1.md)。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| koine/0.1/G00 | PLANNED | NOT RUN | — |
| koine/0.1/G01 | PLANNED | NOT RUN | — |
| koine/0.1/A00 | PLANNED | NOT RUN | — |
| koine/0.1/A01 | PLANNED | NOT RUN | — |
| koine/0.1/A02 | PLANNED | NOT RUN | — |
| koine/0.1/C00 | PLANNED | NOT RUN | — |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| koine/0.1/G00/T00 | PLANNED | NOT RUN | — |
| koine/0.1/G00/T01 | PLANNED | NOT RUN | — |
| koine/0.1/G00/T02 | PLANNED | NOT RUN | — |
| koine/0.1/G00/T03 | PLANNED | NOT RUN | — |
| koine/0.1/G01/T00 | PLANNED | NOT RUN | — |
| koine/0.1/G01/T01 | PLANNED | NOT RUN | — |
| koine/0.1/A00/T00 | PLANNED | NOT RUN | — |
| koine/0.1/A00/T01 | PLANNED | NOT RUN | — |
| koine/0.1/A01/T00 | PLANNED | NOT RUN | — |
| koine/0.1/A01/T01 | PLANNED | NOT RUN | — |
| koine/0.1/A01/T02 | PLANNED | NOT RUN | — |
| koine/0.1/A01/T03 | PLANNED | NOT RUN | — |
| koine/0.1/A01/T04 | PLANNED | NOT RUN | — |
| koine/0.1/A02/T00 | PLANNED | NOT RUN | — |
| koine/0.1/A02/T01 | PLANNED | NOT RUN | 预留，已处置 0 项 |
| koine/0.1/C00/T00 | PLANNED | NOT RUN | — |
| koine/0.1/C00/T01 | PLANNED | NOT RUN | — |
| koine/0.1/C00/T02 | PLANNED | NOT RUN | — |
| koine/0.1/C00/T03 | PLANNED | NOT RUN | — |

## 下一步

P0：立项与单仓迁移，进行中（见 [立项记录](../history/koine/2026-11-17-founding.md) 的“合并之后的步骤”与“迁移结果”）；下列任务在迁移完成之后开工。

按 [推进队列](../../plans/koine-0.1.md#推进队列) 与 koine 交付计划 [TS 规则的读法](../../plans/koine.md#ts-规则的读法) 的 TS-17 一行投影，按线列出。

1. `koine/0.1/A00/T00`（A 线）：本批判据待开工记录；剩余预算 1 批。
2. `koine/0.1/G00/T00`（G/C 线）：本批判据待开工记录；剩余预算 2 批。

## 待负责人决定

下列事项需要负责人决定；涉及的任务在决定前停在对应判据（TS-07 第 8 项），agent 不调查替代方案。每项附推荐默认值与受影响的判据；决定记入 ADR 或计划变更后，从本表删去该行，在下面的“已决定”子表加一行，不在导言中写一句话（[文档元数据](../../docs/governance/metadata.md#计划与状态页的表)）。编号从 OD-D01 起。

| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |
| --- | --- | --- | --- |

### 已决定

| 编号 | 决定日期 | 结论 | 记入 |
| --- | --- | --- | --- |

## 发现登记

执行中发现、不在当前任务冻结清单内的问题登记在此（TS-08），当前任务不处理；归属任务开工时把相关条目纳入开工记录或拒绝。状态、来源与“已处置”子表按 [文档元数据](../../docs/governance/metadata.md#计划与状态页的表) 写：处置过的行移到该子表，不删。编号从 DD-01 起。

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 |
| --- | --- | --- | --- | --- | --- |

### 已处置

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 |
| --- | --- | --- | --- | --- | --- |
