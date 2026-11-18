# koine 0.1 阶段：当前状态

- 更新时间：2026-11-17（America/Los_Angeles）。
- 范围、依赖、完成判据、阶段门与 [推进队列](../../plans/koine-0.1.md#推进队列) 见 [0.1 阶段计划](../../plans/koine-0.1.md)；项目总则、线数、TS 规则的读法与护栏见 [koine 交付计划](../../plans/koine.md)；0.2 及以后的版本与代码见 [目标全集](../../plans/koine-target-scope.md)。
- 规则：状态值的含义见 [跟踪约定](../../docs/governance/tracking.md#工作状态与验证结果)，开工、停止与记录规则见 [任务边界与防扩张规则](../../docs/governance/task-scoping.md)。状态行第 4 列不超过 300 个字符，只写队列位次、判据勾选、批次、阻塞与链接，叙述放在历史记录。里程碑行的 IN PROGRESS 表示已有任务开工或结案、尚未全部完成。

负责人于 2026-11-17 决定为 casxi-build 的文档治理立项 koine，casxi-atlas 整仓合入（[ADR-0054](../../docs/decisions/0054-koine-project.md)，过程见 [立项记录](../history/koine/2026-11-17-founding.md)）。0.1 有 6 个里程碑、19 个任务（S 3、M 16），实例化预算为 casxi-build 32 批、casxi-atlas 12 个 PR，预留行另有 6 个 PR，链深 4；任务尚未开工。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| koine/0.1/G00 | PLANNED | NOT RUN | 文档模型（决策）；4 个任务 |
| koine/0.1/G01 | PLANNED | NOT RUN | 去重规则（首批）；2 个任务 |
| koine/0.1/A00 | PLANNED | NOT RUN | CI 与门；2 个任务 |
| koine/0.1/A01 | PLANNED | NOT RUN | 查询与切片；5 个任务 |
| koine/0.1/A02 | PLANNED | NOT RUN | 模型对齐；2 个任务（T01 为预留行） |
| koine/0.1/C00 | PLANNED | NOT RUN | 回填与归档；4 个任务 |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| koine/0.1/G00/T00 | PLANNED | NOT RUN | 队列第 2 位 |
| koine/0.1/G00/T01 | PLANNED | NOT RUN | 队列第 6 位 |
| koine/0.1/G00/T02 | PLANNED | NOT RUN | 队列第 4 位 |
| koine/0.1/G00/T03 | PLANNED | NOT RUN | 队列第 12 位 |
| koine/0.1/G01/T00 | PLANNED | NOT RUN | 队列第 17 位 |
| koine/0.1/G01/T01 | PLANNED | NOT RUN | 队列第 18 位 |
| koine/0.1/A00/T00 | PLANNED | NOT RUN | 队列第 1 位 |
| koine/0.1/A00/T01 | PLANNED | NOT RUN | 队列第 15 位 |
| koine/0.1/A01/T00 | PLANNED | NOT RUN | 队列第 3 位 |
| koine/0.1/A01/T01 | PLANNED | NOT RUN | 队列第 5 位 |
| koine/0.1/A01/T02 | PLANNED | NOT RUN | 队列第 11 位 |
| koine/0.1/A01/T03 | PLANNED | NOT RUN | 队列第 13 位 |
| koine/0.1/A01/T04 | PLANNED | NOT RUN | 队列第 7 位 |
| koine/0.1/A02/T00 | PLANNED | NOT RUN | 队列第 9 位 |
| koine/0.1/A02/T01 | PLANNED | NOT RUN | 队列第 19 位；预留，已处置 0 项 |
| koine/0.1/C00/T00 | PLANNED | NOT RUN | 队列第 8 位 |
| koine/0.1/C00/T01 | PLANNED | NOT RUN | 队列第 14 位 |
| koine/0.1/C00/T02 | PLANNED | NOT RUN | 队列第 10 位 |
| koine/0.1/C00/T03 | PLANNED | NOT RUN | 队列第 16 位 |

## 下一步

按 [推进队列](../../plans/koine-0.1.md#推进队列) 投影（TS-17）；活动位按线各取最靠前的可执行条目，线数见 [koine 交付计划](../../plans/koine.md#任务行与执行)。P0（立项）不是任务，不占活动位。各项开工前先写开工记录。

1. `koine/0.1/A00/T00`（A 线活动位，未开工）：依赖为“—”；casxi-build 的 CI 与 main 的规则集；预算 S，≤2 批，用 0。
2. `koine/0.1/G00/T00`（G/C 线活动位，未开工）：依赖为“—”；文档类别与生命周期 ADR；预算 M，≤2 批，用 0。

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
