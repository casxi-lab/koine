# koine 0.3 阶段：当前状态

- 更新时间：2026-12-03（America/Los_Angeles）。
- 范围、依赖、完成判据、阶段门与 [推进队列](../../plans/koine-0.3.md#推进队列) 见 [0.3 阶段计划](../../plans/koine-0.3.md)；项目总则、线数、TS 规则的读法与护栏见 [koine 交付计划](../../plans/koine.md)；0.4 及以后的版本与代码见 [目标全集](../../plans/koine-target-scope.md)；0.1、0.2 的状态与发现见 [0.1 阶段状态](koine-0.1.md)、[0.2 阶段状态](koine-0.2.md)。
- 规则：状态值的含义见 [跟踪约定](../../docs/governance/tracking.md#工作状态与验证结果)，开工、停止与记录规则见 [任务边界与防扩张规则](../../docs/governance/task-scoping.md)。状态行第 4 列不超过 300 个字符，只写判据勾选、批次、阻塞与链接，不写队列位次（以推进队列为准），叙述放在历史记录。里程碑行的工作状态、验证结果与说明由任务行推出，“下一步”每项只写 Task ID、本批判据与剩余预算，写法见 [文档元数据](../../docs/governance/metadata.md#计划与状态页的表)。

0.3 于 2026-12-03 实例化（[实例化记录](../history/koine/2026-12-03-0.3-instantiation.md)；负责人定设计小组、不写实例化 ADR，OD-D167）；里程碑、任务、预算与链深见 [0.3 阶段计划](../../plans/koine-0.3.md)；任务尚未开工。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| koine/0.3/G00 | PLANNED | NOT RUN | 规格与字段（决策）；5 个任务 |
| koine/0.3/G01 | PLANNED | NOT RUN | 组织级的 Actions 设置；1 个任务 |
| koine/0.3/A00 | PLANNED | NOT RUN | 解析层与门；3 个任务 |
| koine/0.3/A01 | PLANNED | NOT RUN | 单一解析器；4 个任务 |
| koine/0.3/A02 | PLANNED | NOT RUN | 抽取器按字段读；2 个任务 |
| koine/0.3/A03 | PLANNED | NOT RUN | 写入工具与 skill；2 个任务 |
| koine/0.3/A04 | PLANNED | NOT RUN | 预留；1 个任务 |
| koine/0.3/C00 | PLANNED | NOT RUN | 存量的机械迁移；5 个任务 |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| koine/0.3/G00/T00 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-148、DD-149、DD-158、DD-159](koine-0.2.md#发现登记) |
| koine/0.3/G00/T01 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-166、DD-170、DD-172](koine-0.2.md#发现登记) 与 0.1 的 [DD-18](koine-0.1.md#发现登记) |
| koine/0.3/G00/T02 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-167](koine-0.2.md#发现登记) |
| koine/0.3/G00/T03 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-151](koine-0.2.md#发现登记) |
| koine/0.3/G00/T04 | PLANNED | NOT RUN | 未开工 |
| koine/0.3/G01/T00 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-178–DD-181](koine-0.2.md#发现登记) |
| koine/0.3/A00/T00 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-147、DD-150、DD-157、DD-169、DD-171](koine-0.2.md#发现登记) |
| koine/0.3/A00/T01 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-163](koine-0.2.md#发现登记) |
| koine/0.3/A00/T02 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-170](koine-0.2.md#发现登记) |
| koine/0.3/A01/T00 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-149、DD-158、DD-169](koine-0.2.md#发现登记) |
| koine/0.3/A01/T01 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-148、DD-150、DD-151、DD-159、DD-160、DD-169](koine-0.2.md#发现登记) |
| koine/0.3/A01/T02 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-147、DD-156、DD-169](koine-0.2.md#发现登记) |
| koine/0.3/A01/T03 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-153、DD-169、DD-182](koine-0.2.md#发现登记) |
| koine/0.3/A02/T00 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-121、DD-166、DD-168](koine-0.2.md#发现登记) 与 0.1 的 [DD-112](koine-0.1.md#发现登记) |
| koine/0.3/A02/T01 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-163、DD-166、DD-167、DD-168](koine-0.2.md#发现登记) 与 0.1 的 [DD-18、DD-112](koine-0.1.md#发现登记) |
| koine/0.3/A03/T00 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-162](koine-0.2.md#发现登记) |
| koine/0.3/A03/T01 | PLANNED | NOT RUN | 未开工 |
| koine/0.3/A04/T00 | PLANNED | NOT RUN | 预留，已处置 0 项 |
| koine/0.3/C00/T00 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-168](koine-0.2.md#发现登记) 中 koine 的提案头 |
| koine/0.3/C00/T01 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-168](koine-0.2.md#发现登记) 中 kalyx 的提案头 |
| koine/0.3/C00/T02 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-168](koine-0.2.md#发现登记) 中 kyto 的提案头 |
| koine/0.3/C00/T03 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-168](koine-0.2.md#发现登记) 中 kosmo 的提案头 |
| koine/0.3/C00/T04 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-168](koine-0.2.md#发现登记) 中 krepi 的提案头 |

## 下一步

按 [推进队列](../../plans/koine-0.3.md#推进队列) 与任务边界规则 [读法表](../../docs/governance/task-scoping.md#读法表) koine 一列的 TS-17 一格投影，按线列出；P0（实例化 PR）不是任务，不占活动位。

1. `koine/0.3/G00/T00`（G/C 线，活动，未开工）：本批判据待开工记录；剩余预算 M，≤3 批，用 0。
2. `koine/0.3/A00/T00`（A 线，活动，未开工）：本批判据待开工记录；剩余预算 M，≤3 个 `atlas/` 的 PR，用 0。

## 待负责人决定

下列事项需要负责人决定；涉及的任务在决定前停在对应判据（TS-07 第 8 项），agent 不调查替代方案。每项附推荐默认值与受影响的判据；决定记入 ADR 或计划变更后，从本表删去该行，在下面的“已决定”子表加一行，不在导言中写一句话（[文档元数据](../../docs/governance/metadata.md#计划与状态页的表)）。编号跨版本接续 0.1、0.2（OD-D01 起），0.3 自 OD-D167 起。

| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |
| --- | --- | --- | --- |

### 已决定

| 编号 | 决定日期 | 结论 | 记入 |
| --- | --- | --- | --- |
| OD-D167 | 2026-12-02 | 0.3 实例化的做法，问题工具三题，都选推荐项：设计小组，同 0.2（两份独立骨架、1 名评委，写作者 1 名、复核 1 名，复核提交改正时加核对 1；另两项为“研究 1 → 问你 → 写作 1 → 复核 1”“会话自己写 + 复核 1”）；ADR-0074 决策 14 的时长以一个探测 PR 量、量完关闭（koine#840；另一项为“只在本机量”）；不写实例化 ADR，只写实例化记录（另一项为“写 ADR”） | [实例化记录](../history/koine/2026-12-03-0.3-instantiation.md#负责人的决定) |
| OD-D168 | 2026-12-03 | 写 PR 之前问四题：第 1 题 31 行发现照处置表批（推荐项；另两项为“只纳入决策 13 一类与 DD-172、DD-18”“照表批，另改几行”）；第 2 题 DD-178–DD-181 写范围 ADR、加代码与任务（不是推荐项；推荐项为“记 DEFERRED，写触发条件”，另一项为“线外收紧设置，不设任务”）；第 3 题本版纳入落点格的文法（不是推荐项；推荐项为“三格作结构列读，格内文法列为例外”，另一项为“四种读法都删去”）；第 4 题 kamp、krino、kyklo 的提交钩子交 kosmo 线一并修（不是推荐项；推荐项为“暂不修，立线时再修”，另一项为“由你另定”） | [实例化记录](../history/koine/2026-12-03-0.3-instantiation.md#负责人的决定)；第 2、3 题另见 [ADR-0075](../../docs/decisions/0075-koine-org-actions-landing-grammar.md) |
| OD-D169 | 2026-12-03 | OD-D168 第 2、3 题的范围改动写一份 ADR、先于实例化合并，实例化 PR 由写作者 1 名写、复核 1 名（改正时加核对 1），选推荐项（另两项为“两份 ADR，先于实例化合并”“实例化先合并，ADR 与计划变更在后”） | [ADR-0075](../../docs/decisions/0075-koine-org-actions-landing-grammar.md) 的依据 3；[实例化记录](../history/koine/2026-12-03-0.3-instantiation.md#负责人的决定) |
| OD-D170 | 2026-12-03 | 两题，都选推荐项：批准合并 koine#843（ADR-0075，head `9c9cc413`；另两项为“先不合并，我先读一遍”“要改某几处”）；ADR-0075 决策 8 中 krepi、kosmo、koine、kyto 的拆分的代码 343 行一并纳入（另一项为“不纳入这 343 行”） | [计划变更记录](../history/koine/2026-12-03-org-actions-landing-grammar.md)；[实例化记录](../history/koine/2026-12-03-0.3-instantiation.md#负责人的决定) |
| OD-D171 | 2026-12-03 | 实例化 PR（koine#845，head `bc89e4b0`）检查通过、CLEAN 之后以问题工具问，选推荐项：批准合并，预算（仓库根 32 批、`atlas/` 的 PR 36 个）、`koine/0.3/G01/T00` 可能早于 S05 取得 G/C 线活动位与阶段门第 9 项的门时回读都照现稿（另两项为“批准，但去掉门第 9 项的门时回读”“先不合并，我先读一遍”） | [实例化记录](../history/koine/2026-12-03-0.3-instantiation.md#负责人的决定) |
| OD-D172 | 2026-12-03 | kyto 线提出 0.1 的 DD-112（站点按落点给 kyto 的代码条目取版本）之后以问题工具问两次，都选推荐项：由 `koine/0.3/A02/T00`（照 kyto 目标全集现行写法读出版本，读法征询 kyto）与 `koine/0.3/A02/T01`（切换后站点取版本、关闭）同承，照改归 (ii) 移回 0.1 上表，并进本 PR，不加判据（第一次只写 A02/T00，协调会话核对判据后更正为两任务同承） | [实例化记录](../history/koine/2026-12-03-0.3-instantiation.md#负责人的决定) |

## 发现登记

执行中发现、不在当前任务冻结清单内的问题登记在此（TS-08），当前任务不处理；归属任务开工时把相关条目纳入开工记录或拒绝。状态、来源、承接任务与“已处置”子表按 [文档元数据](../../docs/governance/metadata.md#计划与状态页的表) 写：处置过的行移到该子表，不删；预留行 `koine/0.3/A04/T00` 只在本页有一行 OPEN、承接任务列含它时可执行（共用判据 SR），0.1、0.2 状态页上的发现不使它可执行。编号跨版本接续 0.1、0.2（DD-01 起），0.3 自 DD-183 起；实例化时由 0.3 的任务承接的 0.1、0.2 的发现留在 [0.1 阶段状态](koine-0.1.md#发现登记)、[0.2 阶段状态](koine-0.2.md#发现登记)，由承接任务开工时纳入。`koine/0.3/C00/T00` 照 `koine/0.3/G00/T03` 的 ADR 把本节迁进发现数据文件，此前照现行写法。

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
| DD-183 | 2026-12-03 | OPEN | 0.3 [实例化](../history/koine/2026-12-03-0.3-instantiation.md#审查)（krepi 线的告知，koine#844） | （中）[文档元数据](../../docs/governance/metadata.md#计划与状态页的表)“下一步”一项的“本批判据”只有“本批判据待开工记录”“批 n，<判据键>”“<判据键>”三种写法，没有本批不勾判据的形状，而批次记录允许“本批未勾选”（TS-09）；krepi 线 koine#844（`krepi/0.1/F03/T00` 批 2）照旧写“批 2，D1、D6”，勾选另写在状态行 | 补一种形状（如“批 n，不勾判据”），`scripts/check_krepi_stages.py` 的“下一步”检查与测试同改；属状态页的结构列，`koine/0.3/G00/T02`（S02）开工时决定是否纳入 | — |

### 已处置

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
