# kalyx 0.2 阶段：当前状态

- 更新时间：2026-11-14（America/Los_Angeles）。
- 范围、依赖、完成判据与 [推进队列](../../plans/kalyx-0.2.md#推进队列) 见 [0.2 阶段计划](../../plans/kalyx-0.2.md)；项目总则、等级表与护栏子集见 [kalyx 交付计划](../../plans/kalyx.md)；0.3 起的范围见 [目标全集](../../plans/kalyx-target-scope.md)；cas/… 编号的去向见 [CAS 迁移表](../../plans/cas-id-migration.md#2026-11-05-冻结与-kalyx-重建)；0.1 的状态见 [0.1 阶段状态](kalyx-0.1.md)。
- 规则：状态值的含义见 [跟踪约定](../../docs/governance/tracking.md#工作状态与验证结果)，开工、停止与记录规则见 [任务边界与防扩张规则](../../docs/governance/task-scoping.md)。状态行第 4 列不超过 300 个字符，只写判据勾选、批次、阻塞与链接，叙述放在历史记录。里程碑行的 IN PROGRESS 表示已有任务开工或结案、尚未全部完成。kalyx 至多开 2 条线，krepi 至少保留 1 条（见推进队列）。

负责人于 2026-11-07 至 11-08 决定实例化 0.2，并对 OD-C01 作出结论（[ADR-0028](../../docs/decisions/0028-kalyx-0.2-instantiation.md)，过程见 [实例化记录](../history/kalyx/2026-11-08-0.2-instantiation.md)）：形式化工具在照抄基线上照抄进 kalyx（基线是 `kalyx/0.2/V00/T00` 开工记录冻结的 krepi main 提交，不早于 `0abb7e3`，负责人决定 12；由该任务交付），0.2 内不再同步；0.2 关闭第一批共用地基并交付它们的用户面，只设检查点 `v0.2.0`。负责人 2026-11-08 指定同时推进 `kalyx/0.2/F00/T00` 与 `kalyx/0.2/V00/T00`，两者已开工，照抄基线冻结为 `krepi@73b8aaa`；标签 `v0.1.0`（`f9ca441`）之后 kalyx 的第一个合并 `76c8aeb` 把包版本改为 `0.2.0-dev.1`（`kalyx/0.2/F00/T00` D1）。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kalyx/0.2/F00 | COMPLETE | PASS | 基座：全量向量、两项决策与输出规则；4 个任务；T00–T03 COMPLETE |
| kalyx/0.2/F01 | IN PROGRESS | NOT RUN | 项核心扩展、函数注册表与证据类型；5 个任务；T00、T01、T02 COMPLETE |
| kalyx/0.2/F02 | PLANNED | NOT RUN | 函数表达式；6 个任务 |
| kalyx/0.2/F03 | IN PROGRESS | NOT RUN | 系数域：整数、素域与多项式环；7 个任务；T00、T01、T02 COMPLETE |
| kalyx/0.2/F04 | PLANNED | NOT RUN | 有理数域上的精确代数；3 个任务 |
| kalyx/0.2/F05 | PLANNED | NOT RUN | 数域与 Completeness 类型；2 个任务 |
| kalyx/0.2/F06 | PLANNED | NOT RUN | 实根与代数数；4 个任务 |
| kalyx/0.2/F07 | PLANNED | NOT RUN | 不等式；1 个任务 |
| kalyx/0.2/F08 | PLANNED | NOT RUN | 0.2 收尾：差异接受、冻结清单与版本号；1 个任务 |
| kalyx/0.2/V00 | IN PROGRESS | NOT RUN | 证明工程：照抄的门、校准与 A3 结论；3 个任务；T00、T01 COMPLETE |
| kalyx/0.2/V01 | IN PROGRESS | NOT RUN | 项核心规范形的规格；1 个任务；T00 批 1–3 已合并 |
| kalyx/0.2/V02 | IN PROGRESS | NOT RUN | 系数域与单变量多项式的规格；2 个任务；T00 COMPLETE |
| kalyx/0.2/V03 | PLANNED | NOT RUN | 多元多项式与单项式序的规格；1 个任务 |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kalyx/0.2/F00/T00 | COMPLETE | PASS | D1–D6 勾选；kalyx #22、#25、#28（main `2e3b859`），CI 42977286607；PR 用 3/4；切片已启用 2、待启用 13；[开工](../history/kalyx/2026-11-08-f00-t00-start.md)、[结案](../history/kalyx/2026-11-10-f00-t00-close.md) |
| kalyx/0.2/F00/T01 | COMPLETE | PASS | D1–D5 勾选；[ADR-0038](../../docs/decisions/0038-kalyx-grammar-requests-and-output-lines.md)（krepi 会签成立）、kalyx #30（main `0cd7971`）；PR 用 2/2；[开工](../history/kalyx/2026-11-10-f00-t01-start.md)、[批 1](../history/kalyx/2026-11-11-f00-t01-batch1.md)、[结案](../history/kalyx/2026-11-11-f00-t01-close.md) |
| kalyx/0.2/F00/T02 | COMPLETE | PASS | D1–D5 勾选；[ADR-0037](../../docs/decisions/0037-kalyx-term-core-extension-and-algebraic-numbers.md)、kalyx #27（main `0e54a1b`）；PR 用 2/2；[开工](../history/kalyx/2026-11-10-f00-t02-start.md)、[结案](../history/kalyx/2026-11-10-f00-t02-close.md) |
| kalyx/0.2/F00/T03 | COMPLETE | PASS | D1–D6 勾选；kalyx #39、#40（main `40eeafa`），CI 43515774602；PR 用 2/3；登记 CD-17；[开工](../history/kalyx/2026-11-13-f00-t03-start.md)、[批 1](../history/kalyx/2026-11-13-f00-t03-batch1.md)、[结案](../history/kalyx/2026-11-13-f00-t03-close.md) |
| kalyx/0.2/F01/T00 | COMPLETE | PASS | D1–D4 勾选；kalyx #29（main `fcda051`），CI 42993859154；PR 用 1/1；[开工](../history/kalyx/2026-11-10-f01-t00-start.md)、[结案](../history/kalyx/2026-11-11-f01-t00-close.md) |
| kalyx/0.2/F01/T01 | COMPLETE | PASS | D1–D6 勾选；kalyx #35（main `40e8716`），CI 43355763926；PR 用 1/3；[开工](../history/kalyx/2026-11-12-f01-t01-start.md)、[结案](../history/kalyx/2026-11-12-f01-t01-close.md) |
| kalyx/0.2/F01/T02 | COMPLETE | PASS | D1–D4 勾选；kalyx #36（main `414dfaf`），CI 43362745103；PR 用 1/1；CD-15 扩为 28 项、CD-16；[开工](../history/kalyx/2026-11-12-f01-t02-start.md)、[结案](../history/kalyx/2026-11-12-f01-t02-close.md) |
| kalyx/0.2/F01/T03 | PLANNED | NOT RUN | 队列第 19 位；含 0.1 的 [CD-01](kalyx-0.1.md#发现登记)（D4） |
| kalyx/0.2/F01/T04 | PLANNED | NOT RUN | 队列第 21 位 |
| kalyx/0.2/F02/T00 | PLANNED | NOT RUN | 队列第 24 位 |
| kalyx/0.2/F02/T01 | PLANNED | NOT RUN | 队列第 28 位 |
| kalyx/0.2/F02/T02 | PLANNED | NOT RUN | 队列第 35 位 |
| kalyx/0.2/F02/T03 | PLANNED | NOT RUN | 队列第 31 位 |
| kalyx/0.2/F02/T04 | PLANNED | NOT RUN | 队列第 32 位 |
| kalyx/0.2/F02/T05 | PLANNED | NOT RUN | 队列第 34 位 |
| kalyx/0.2/F03/T00 | COMPLETE | PASS | D1–D6 勾选；kalyx #32、#33、#34（main `28738af`），CI 43152223605；PR 用 3/3；含 0.1 的 [CD-03](kalyx-0.1.md#发现登记)；[开工](../history/kalyx/2026-11-11-f03-t00-start.md)、[批 1](../history/kalyx/2026-11-11-f03-t00-batch1.md)、[结案](../history/kalyx/2026-11-11-f03-t00-close.md) |
| kalyx/0.2/F03/T01 | COMPLETE | PASS | D1–D4 勾选；kalyx #31（main `142397d`），CI 43133742494；PR 用 1/2；[开工](../history/kalyx/2026-11-11-f03-t01-start.md)、[结案](../history/kalyx/2026-11-11-f03-t01-close.md) |
| kalyx/0.2/F03/T02 | COMPLETE | PASS | D1–D4 勾选；kalyx #37、#38（main `f715039`），CI 43411128343；PR 用 2/2；[开工](../history/kalyx/2026-11-12-f03-t02-start.md)、[计划变更](../history/kalyx/2026-11-12-f03-t02-plan-change.md)、[批 1](../history/kalyx/2026-11-13-f03-t02-batch1.md)、[结案](../history/kalyx/2026-11-13-f03-t02-close.md) |
| kalyx/0.2/F03/T03 | PLANNED | NOT RUN | 队列第 15 位 |
| kalyx/0.2/F03/T04 | PLANNED | NOT RUN | 队列第 18 位；D3 含 0.1 存活变异 N38（[计划变更](../history/kalyx/2026-11-12-f03-t02-plan-change.md)） |
| kalyx/0.2/F03/T05 | PLANNED | NOT RUN | 队列第 20 位 |
| kalyx/0.2/F03/T06 | PLANNED | NOT RUN | 队列第 23 位 |
| kalyx/0.2/F04/T00 | PLANNED | NOT RUN | 队列第 22 位 |
| kalyx/0.2/F04/T01 | PLANNED | NOT RUN | 队列第 25 位 |
| kalyx/0.2/F04/T02 | PLANNED | NOT RUN | 队列第 30 位 |
| kalyx/0.2/F05/T00 | PLANNED | NOT RUN | 队列第 29 位 |
| kalyx/0.2/F05/T01 | PLANNED | NOT RUN | 队列第 26 位 |
| kalyx/0.2/F06/T00 | PLANNED | NOT RUN | 队列第 27 位 |
| kalyx/0.2/F06/T01 | PLANNED | NOT RUN | 队列第 33 位 |
| kalyx/0.2/F06/T02 | PLANNED | NOT RUN | 队列第 36 位 |
| kalyx/0.2/F06/T03 | PLANNED | NOT RUN | 队列第 37 位 |
| kalyx/0.2/F07/T00 | PLANNED | NOT RUN | 队列第 38 位 |
| kalyx/0.2/F08/T00 | PLANNED | NOT RUN | 队列第 40 位；关闭后核对阶段门、打 `v0.2.0` |
| kalyx/0.2/V00/T00 | COMPLETE | PASS | D1–D6 勾选；kalyx #23、#24、#26（main `a9e8382`），形式化收口运行 42959307789 `VERIFIED`；PR 用 3/6，完整门 1/2；[开工](../history/kalyx/2026-11-08-v00-t00-start.md)、[结案](../history/kalyx/2026-11-10-v00-t00-close.md) |
| kalyx/0.2/V00/T01 | COMPLETE | PASS | D1–D4 勾选（本机核对，D3 经负责人认可）；完整门 0；PR 用 1/1（casxi-build）；发现 CD-10、CD-11；[开工](../history/kalyx/2026-11-10-v00-t01-start.md)、[结案](../history/kalyx/2026-11-11-v00-t01-close.md) |
| kalyx/0.2/V00/T02 | PLANNED | NOT RUN | 队列第 39 位 |
| kalyx/0.2/V01/T00 | IN PROGRESS | NOT RUN | D1、D3 勾选，D2 3/9；kalyx #45–#47（main `f4d2956`），审查 5 轮（含特许 2 轮）；PR 用 3/4；登记 CD-24–CD-27；[开工](../history/kalyx/2026-11-14-v01-t00-start.md)、[批 1](../history/kalyx/2026-11-14-v01-t00-batch1.md)、[批 2](../history/kalyx/2026-11-14-v01-t00-batch2.md)、[批 3](../history/kalyx/2026-11-14-v01-t00-batch3.md) |
| kalyx/0.2/V02/T00 | COMPLETE | PASS | D1–D6 勾选；kalyx #42–#44（main `a7f9b4e`），收口运行 43575829404；PR 用 3/3，完整门 1/2；登记 CD-18–CD-22；[开工](../history/kalyx/2026-11-13-v02-t00-start.md)、[批 1](../history/kalyx/2026-11-13-v02-t00-batch1.md)、[批 2](../history/kalyx/2026-11-14-v02-t00-batch2.md)、[结案](../history/kalyx/2026-11-14-v02-t00-close.md) |
| kalyx/0.2/V02/T01 | PLANNED | NOT RUN | 队列第 16 位；A2 规格行，按共用判据 SP |
| kalyx/0.2/V03/T00 | PLANNED | NOT RUN | 队列第 17 位；A2 规格行，按共用判据 SP |

## 版本检查点

0.2 只有一个检查点，即阶段门 `v0.2.0`，条件见 [0.2 阶段计划](../../plans/kalyx-0.2.md#阶段门)；各任务的进度只看上文的状态行。阶段门满足并打标签后，标签列写标签与它指向的提交，收据列链接 casxi-build 的检查点记录。

| 版本（标签） | 标签 | 收据 |
| --- | --- | --- |
| `v0.2.0` | 未打 | — |

krepi 到达预警的条件见 [推进队列](../../plans/kalyx-0.2.md#推进队列)。截至本页更新时都未触发：kalyx 0.2 已开工 `kalyx/0.2/F00/T00`、`kalyx/0.2/V00/T00`、`kalyx/0.2/F00/T02`、`kalyx/0.2/F00/T01`、`kalyx/0.2/V00/T01`、`kalyx/0.2/F01/T00`、`kalyx/0.2/F03/T00`、`kalyx/0.2/F03/T01`、`kalyx/0.2/F01/T01`、`kalyx/0.2/F01/T02`、`kalyx/0.2/F03/T02`、`kalyx/0.2/F00/T03`、`kalyx/0.2/V02/T00` 与 `kalyx/0.2/V01/T00`，开工时各核对一次；`krepi/0.1/F04/T07`（krepi 推进队列第 75 位）与 `krepi/0.1/F06/T00`（第 79 位）未开工，锁定 `v0.3.0` 的 `krepi/0.1/F06/T01` 在第 80 位。

## 下一步

按 [推进队列](../../plans/kalyx-0.2.md#推进队列) 投影（TS-17）；活动位是队列中前 3 个可执行条目，kalyx 至多开 2 条线。负责人 2026-11-08 指定同一会话并行推进 `kalyx/0.2/F00/T00` 与 `kalyx/0.2/V00/T00`，2026-11-10 同意同一会话持有 `kalyx/0.2/F00/T02`，三者都已 COMPLETE；2026-11-10 又指定同一会话同时开工 `kalyx/0.2/F00/T01`、`kalyx/0.2/V00/T01` 与 `kalyx/0.2/F01/T00`（TS-17 中负责人另行指定的例外，F00/T01 是一条线另持有的决策任务），三者也都已 COMPLETE；2026-11-11 又指定同一会话同时开工 `kalyx/0.2/F03/T00` 与 `kalyx/0.2/F03/T01`（同一例外，两条线），两者都已 COMPLETE；2026-11-11 又指定同一会话同时开工 `kalyx/0.2/F01/T01` 与 `kalyx/0.2/F01/T02`（同一例外，两条线），两者都已 COMPLETE；2026-11-12 负责人指示推进 `kalyx/0.2/F03/T02`（活动位第 1 位），已 COMPLETE；2026-11-13 负责人指示推进 `kalyx/0.2/F00/T03`（活动位第 1 位），已 COMPLETE；同日又指示推进 `kalyx/0.2/V02/T00`（活动位第 1 位），并允许同一会话在其证明阶段并行开工 `kalyx/0.2/V01/T00`（TS-17 中负责人另行指定的例外，两行的规格 PR 串行合并），`kalyx/0.2/V02/T00` 已于 2026-11-14 COMPLETE；`kalyx/0.2/V01/T00` 现为活动位第 1 位，负责人 2026-11-13 指示同一会话开工，2026-11-14 开工（D4 先经 [计划变更](../history/kalyx/2026-11-14-v01-t00-plan-change.md)）；负责人 2026-11-14 决定 A2 规格行的规格 PR 串行合并，每行在前一行的收口运行 VERIFIED 之后合并（`kalyx/0.2/V02/T01`、`kalyx/0.2/V03/T00` 在 `kalyx/0.2/V01/T00` 之后，CD-23）；其余各项开工前先写开工记录。

1. `kalyx/0.2/V01/T00`（活动，批 1–3 已合并）：项核心规范形的 A2 规格（含常量与调用）；批 4 → 证明 PR 2（P01、P02、P04、P05、P06、P09）与收口运行（D2、D4–D6）；预算 M，≤4 PR 用 3 个，完整门 ≤2 次，用 0 个；证明上限 9,000 行，用 1,259 行。
2. `kalyx/0.2/F03/T03`（活动，未开工）：消元骨架（搬运）；预算 S，1 PR，用 0 个。
3. `kalyx/0.2/V02/T01`（活动，未开工）：单变量多项式的 A2 规格，开工时纳入或拒绝 CD-18，纳入 CD-23（规格 PR 在 `kalyx/0.2/V01/T00` 的收口运行 VERIFIED 之后合并）；预算 M，≤3 PR，完整门 ≤2 次，用 0 个。
4. `kalyx/0.2/V03/T00`（第 17 位，可执行，不在活动位）：多元多项式与单项式序的 A2 规格，开工时纳入 CD-23；预算 M，≤3 PR，完整门 ≤2 次，用 0 个。
5. `kalyx/0.2/F03/T04`（第 18 位，可执行，不在活动位）： $\mathbb{Z}$、 $\mathbb{Z}/n$ 的父结构与约化映射，开工时处置 CD-12、CD-21；预算 M，≤3 PR，用 0 个。

## 待负责人决定

下列事项需要负责人决定；涉及的任务在决定前停在对应判据（TS-07 第 8 项），agent 不调查替代方案。每项附推荐默认值与受影响的判据（[精简规则](../../plans/kalyx.md#精简规则)）；决定记入 ADR 或计划变更后，从本表删去该行，在下面的“已决定”子表加一行，不在导言中写一句话（[文档元数据](../../docs/governance/metadata.md#计划与状态页的表)）；登记表改写之前作出的决定照原样留在导言中。编号接续 0.1，从 OD-C02 起；0.1 的 OD-C01 已由 ADR-0028 作出结论。暂无条目。

| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |
| --- | --- | --- | --- |

### 已决定

| 编号 | 决定日期 | 结论 | 记入 |
| --- | --- | --- | --- |
| OD-C02 | 2026-11-14 | `kalyx/0.2/V01/T00` 的性质 P06 对含 `piecewise` 的输入按选项 1′ 陈述（偏离冻结的 P06 与任务行 D2 的一句）；特许第 4 轮 A2 审查（第 3 轮为流程失误）。第 2 次 REJECT 后处置选项没有先写入上表（`sp` S05 漏做的一步），负责人在会话中被直接问到后作出决定 | [P06 计划变更](../history/kalyx/2026-11-14-v01-t00-p06-plan-change.md) |

## 发现登记

执行中发现、不在当前任务冻结清单内的问题登记在此（TS-08），当前任务不处理；归属任务开工时把相关条目纳入开工记录或拒绝。状态、来源与“已处置”子表按 [文档元数据](../../docs/governance/metadata.md#计划与状态页的表) 写：处置过的行移到该子表，不删。编号接续 0.1，从 CD-05 起；0.1 登记的 CD-01–CD-03 留在 [0.1 发现登记](kalyx-0.1.md#发现登记)，已纳入 0.2 的任务行。

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 |
| --- | --- | --- | --- | --- | --- |
| CD-05 | 2026-11-08 | OPEN | `casxi-build#243` | 照抄基线上的 `formal guard`（krepi `xtask/src/formal/guard.rs` 的规则 spec-approval，`b7c2b5d`、`0abb7e3` 与 `73b8aaa` 上相同）对带 `spec` 标签的 PR 一律要求描述写 `Review`、`Approval` 与 `Approved-Statement-Hash`，缺一项即失败；krepi 的 `docs/formal-verification.md` 与 `0abb7e3` 起的 PR 模板（`.github/pull_request_template.md`，guard 的测试经 `include_str!` 读它）把 `Approval` 写作负责人对改动的批准编号，而 [krepi 交付计划](../../plans/krepi.md#验证分级) 的 A2 只写 A2 审查记录的编号、负责人抽查。guard、krepi 的工具文档与 PR 模板都没有区分只做到 A2 的组件；按 ADR-0028 副本不修补，PR 模板逐字照抄。实例化时的设计评审发现。 | 按负责人决定 9、12（ADR-0028）：不改副本；`kalyx/0.2/V01/T00`、`kalyx/0.2/V02/T00`、`kalyx/0.2/V02/T01`、`kalyx/0.2/V03/T00` 的规格 PR 按 [共用判据 SP](../../plans/kalyx-0.2.md#共用判据) 写齐照抄的 guard 要求的字段，`Approval` 填同一份 A2 审查记录的编号，负责人只抽查；`kalyx/0.2/V00/T00` D6 引用本条；告知 krepi 会话，由 krepi 决定是否登记与修改，kalyx 在下一次同步时核对；krepi 会话 2026-11-08 答复不登记（krepi 0.1 没有 A2 组件；规则 phase-and-author 与 A2 不冲突，A2 不免 `Phase`、`Author`），并提醒 krepi 到 0.3 改 guard 的 A2 规则后，同步带回的规则可能与本条的读法不同（ADR-0028 复核条件） |
| CD-06 | 2026-11-10 | OPEN | `kalyx/0.2/V00/T00` 批 3 | 照抄的 `toolchain::check_targets`（krepi `xtask/src/formal/toolchain.rs` @ `73b8aaa`）要求工具清单的 Rust 目标含 `Layout` 的提取三元组，假定提取用交叉目标；kalyx 的根包按镜像宿主三元组 `aarch64-unknown-linux-gnu` 提取，而 `verification/toolchain.json` 与 krepi 逐字节相同、只列 `aarch64-unknown-none`，照抄后 `formal::toolchain` 有 14 个测试失败。`kalyx/0.2/V00/T00` 批 3 的停止项 S1。 | 按负责人 2026-11-10 的决定以 R32 在 kalyx 中处理（[计划变更](../history/kalyx/2026-11-10-v00-t00-plan-change.md)）；告知 krepi 会话，krepi 2026-11-10 答复不适用（krepi 的提取一律用交叉目标）；0.3 实例化同步时核对 R32 是否仍需要 |
| CD-07 | 2026-11-10 | OPEN | `kalyx/0.2/V00/T00` 批 3 | 照抄的 `inventory::resolve`（krepi `xtask/src/formal/inventory.rs` @ `73b8aaa`）把子模块路径拼成 `目录/名字`，文件在仓库根目录时目录为空串，得到 `/name.rs`，根目录的 `.rs`（如根包的 `build.rs`）声明的模块找不到；kalyx 目前没有根目录的 `.rs`，现状不受影响。`kalyx/0.2/V00/T00` 批 3 实现中的发现。 | 副本不修补；告知 krepi 会话，krepi 2026-11-10 登记为 KD-139；kalyx 加入根目录的 `.rs` 之前或 0.3 实例化同步时核对 |
| CD-08 | 2026-11-10 | OPEN | `kalyx/0.2/V00/T00` 批 3 | 照抄文件的注释引用 krepi 的 `docs/conventions/provable-subset.md`（`xtask/src/subset.rs` 的模块说明、`verification/qualification/src/lib.rs`），kalyx 没有这份文档；kalyx 的 `docs/formal-verification.md` 以带提交的链接指向 krepi 的这份文档。`kalyx/0.2/V00/T00` 批 3 实现中的发现。 | 照抄文件不改；0.3 实例化同步时一并处理（目标全集 0.3 的 ENG-FORMAL A3 承接部分） |
| CD-10 | 2026-11-11 | OPEN | `kalyx/0.2/V00/T01` 批 1 | 项核心的 4 个函数 `power::power_of_product`、`product::collect`、`sort::unique_sorted`、`sum::collect`（kalyx@`2e3b859`）在试提取中被 Aeneas 拒绝，诊断与被拒的资格用例 `owned-before-loop`（`verification/qualification/cases.json`）相同（“Early returns inside of loops are not supported yet”），形状也相同：循环前有 `?`，跨循环持有需要 drop 的值（`scaled` 与 `parts`，`positions` 与 `entries`、`unique`、`monomials`），循环里有两个以上的 `?`。原因不是循环中有多个 `?`：资格用例 `series-summer`（`verification/qualification/src/lib.rs:1607-1631`）的索引循环含 4 个 `?` 与循环内的 `return`，不持有需要 drop 的值，被翻译。kalyx `docs/components/terms/contract.md:926-930` 的循环形状规则（“owns no value that needs dropping at such a `?` when its loop holds two or more”）中的 such a `?` 读作循环中的 `?` 时，这 4 个函数违反它；读作循环前的 `?` 时，规则没有覆盖这一被拒的形状。两种读法下，契约称项核心按可证明子集写成、Current deviations 为 None，都与试提取不符；`src/term` 在该契约的模块清单中（`:1006-1008`），`subset` 步骤只做机械检查，不查循环形状。改法是资格用例 `owned-then-helper` 的形状：循环前的 `?` 留在无循环的函数中，循环移入辅助函数。`kalyx/0.2/V00/T01` 试提取中的发现（[批 1](../history/kalyx/2026-11-11-v00-t01-close.md)）。 | 实现偏差与契约漂移，本任务不改 kalyx。建议归属 `kalyx/0.2/F01/T03`：它的 D5 要求项核心契约 Current deviations 0 处，D6 要求项核心模块按可证明子集写成，已覆盖这一条件，开工时纳入开工记录（含循环形状规则的措辞）；因此不按 TS-13 另建 S 级 F 侧任务行（TS-16 先查已有的未关闭任务行，kalyx 计划“不设预留行”）。负责人要求在该任务之前修正时，按 TS-16 新建 S 级行，由负责人排入推进队列 |
| CD-12 | 2026-11-11 | OPEN | `kalyx/0.2/F03/T00` | CAS-FIELD-001 版本 4 问题 3 所列的见证中，冻结规格 `verification/Casxi/Spec/IntegerRings.lean`（冻结树）的 8 项要由 $\mathbb{Z}$ 与 $\mathbb{Z}/n$ 的父结构运行：`intRationals_must_return` 与剩余类环的 `residueModulus_must_return`、`residueOp_must_return`、`residueNeg_must_return`、`residueDiv_must_return`、`residueInverse_zero_witness` 的 $\mathbb{Z}/9$ 部分、`residueTagged_witness`、`residueTagged_mismatch_must_report`（[见证表](../data/kalyx-0.2/f03-t00-witnesses.tsv) 的 W20、H01–H07）；`kalyx/0.2/F03/T04` 的任务行没有写运行它们。上限已按 kalyx 的存储公式重算，写在该表。`kalyx/0.2/F03/T00` 开工时的发现。 | `kalyx/0.2/F03/T04` 开工时纳入（超出任务行，须经计划变更）或拒绝；`kalyx/0.2/F03/T00` 只运行归它的 22 项 |
| CD-13 | 2026-11-11 | OPEN | `kalyx/0.2/F03/T01` | 冻结树性质测试工具（`src/algebra/field_properties.rs` 及子模块）中有 4 组检查在 0.2 没有接收判据：素数特征的 $p \cdot 1 = 0$、 $-1 = p - 1$、 $a^p = a$、 $(f+g)^p = f^p + g^p$、 $(x^p)' = 0$、 $(x^{p+1})' = x^p$（`kalyx/0.2/F03/T02` D3 只写 $(a+b)^p$）；remainder、monic、扩展 GCD 与求值的计费；求值与逐系数模型一致；首一化、GCD 约定、GCD 的对称与整除、 $\gcd(ac, bc)$ 与只求余式（`kalyx/0.2/F03/T05` D1 的性质清单没有这些项）。见 [搬运清单](../data/kalyx-0.2/f03-t01-porting.tsv) 中标“发现”的 4 项。`kalyx/0.2/F03/T01` 开工时的发现。 | 素数特征一组由 `kalyx/0.2/F03/T02` 开工记录处置（负责人 2026-11-12 认可）： $p \cdot 1 = 0$、 $-1 = p - 1$ 纳入其 D3（[检查清单](../data/kalyx-0.2/f03-t02-checks.tsv) K2）， $a^p = a$、 $(f+g)^p = f^p + g^p$、 $(x^p)' = 0$、 $(x^{p+1})' = x^p$ 拒绝，去向目标全集 0.4 的 X1-EXT（[搬运清单](../data/kalyx-0.2/f03-t02-porting.tsv) P16–P19）；其余 3 组由 `kalyx/0.2/F03/T05` 开工时纳入或拒绝 |
| CD-15 | 2026-11-12 | OPEN | `kalyx/0.2/F01/T02` | 按 `kalyx/0.2/F01/T02` D3 新写的接口约定第 17 条“无隐含约定”（负责人 2026-11-12 认可照字面读：只写在入口文档中的定义不算显式选择），kalyx 已有的公开入口中有 34 项不合规：多义的量只写在文档中、结果不回显，如 `Integer::divide_with_remainder` 的欧几里得余数、`extended_gcd` 的 Bézout 系数、模运算取最小非负代表元、各处的 $0^0 = 1$、`Integer::bits`、`gcd`/`lcm` 的符号、限额位数的计量、`Span` 与时钟读数的单位、项的全序与 `equals`、语法的优先级，以及本任务新增的 `Evidence::and`、`Truth::and`；逐项见 [CD-15 清单](../data/kalyx-0.2/f01-t02-cd15.tsv) @ 本 PR 的提交，共 34 项（E29、E30 是 `kalyx/0.2/F03/T02` 开工时加入的素域入口；E31–E34 是 `kalyx/0.2/F00/T03` 开工时加入的命令入口与输出行的量，E14、E28 保留）。负责人 2026-11-12 决定“严格到底，全部登记”：kalyx 第 17 条按组件列出这些入口，八个契约在各自规则处写明不遵循，不改代码。`kalyx/0.2/F01/T02` 开工与执行中的发现。 | 各入口首次有用户面或被改写的任务开工时纳入：以显式参数选择或在结果中回显所用的定义（如目标全集 0.4 的 F5 整数命令对 E01–E11），或在开工记录中说明保留；0.2 内以后交付的同型入口（如 `kalyx/0.2/F03/T05` 的 GCD 首一、`kalyx/0.2/F04/T00` 的 `gcd`、`gcdex`）在各自开工时回显，或在清单中加行 |
| CD-16 | 2026-11-12 | OPEN | `kalyx/0.2/F01/T02` 批 1 | kalyx context 契约 CTX-R07 的首句（“An integer of $b$ bits is admitted when $b$ is at most `max_integer_bits`”，@ `414dfaf`）与实现不符：各入口比较的是由操作数算出的结果位数上界，不是所建整数的实际位数，实际位数在限额内而上界超出时请求被拒；同一契约的 Current deviations 仍为 None。`kalyx/0.2/F01/T02` 的普查（CD-15 清单 E12）与结案核对中的发现，本任务不改规则。 | `kalyx/0.2/F03/T05`（改 context 契约的 `mark`/`restore`）开工时纳入：把 CTX-R07 首句改为“入口的结果位数上界不超过 `max_integer_bits` 时通过”，或在 Current deviations 登记 |
| CD-17 | 2026-11-13 | OPEN | `kalyx/0.2/F00/T03` | 会签稿第 7 项第 5 条要写进命令入口契约的证据中，有 12 项要等所属操作或条件文法交付，`kalyx/0.2/F00/T03` 交付不了：最深的链恰为 $d$ 个嵌套帧；嵌套类别 N1–N4 各 1 个经请求的例子；随机请求测试的生成器加 `rel-and`、`rel-or`、`rel-not`、`alg-at`、`field-value`、`contains`；1,000 层条件（[测试表](../data/kalyx-0.2/f00-t03-tests.tsv) T37–T48）。该任务已把它们列入命令入口契约的 Current deviations（`kalyx@40eeafa:docs/components/command/contract.md:1571–1605`，共 12 项）。`kalyx/0.2/F00/T03` 开工时的发现。 | 各项由测试表 `delivery` 所写的任务补上，并删去契约中的对应偏差：`kalyx/0.2/F06/T01`（T37、T39、T45）、`kalyx/0.2/F06/T03`（T40、T46）、`kalyx/0.2/F07/T00`（T38、T41–T44、T47）、`kalyx/0.2/F02/T00`（T48）；`v0.3.0` 打出之前清空，打出时仍未清空的在通知中告知 krepi 会话（会签稿第 7 项第 5 条） |
| CD-18 | 2026-11-13 | OPEN | `kalyx/0.2/V02/T00` | 冻结 FLD-R11 中多项式的逐系数映射（冻结树 `docs/domains/cross-cutting/coefficient-fields/requirements.md`:630–636）在 0.2 没有规格行承接：`kalyx/0.2/V02/T00` 只取元素层的映射，`kalyx/0.2/V02/T01` D1 只写 FLD-R08 与 FLD-R09 的单变量部分（[计划](../../plans/kalyx-0.2.md) :321），实现在 `kalyx/0.2/F03/T05`（:212 的“不含”）。`kalyx/0.2/V02/T00` 开工时的发现。 | `kalyx/0.2/V02/T01` 开工时纳入其 D1 或拒绝；拒绝时交负责人定去向 |
| CD-19 | 2026-11-13 | OPEN | `kalyx/0.2/V02/T00` 批 1 | 照抄的门工具测试 `formal::guard::tests::the_committed_registries_parse`（krepi `xtask/src/formal/guard.rs` @ `73b8aaa`，krepi main `ab35317` 上相同；kalyx 照抄后在 `kalyx@40eeafa:xtask/src/formal/guard.rs:853`）断言已提交的 `verification/statements.json` 不含陈述，任何登记陈述的规格 PR 都使 required 检查 `cargo xtask check` 在 test 步失败；`kalyx/0.2/V02/T00` 的规格 PR（28 条计划态陈述）首先遇到，按停止条件“guard 或门的缺陷阻断 A2 登记”停下交负责人。`kalyx/0.2/V02/T00` 批 1 中的发现。 | 负责人 2026-11-13 选单独小 PR 修这条测试，作为“副本中的工具缺陷不修补”的例外，不计入该行的 PR 预算：kalyx#41（main `4e4f993`）删去这句断言，`PORTING.md` 的 guard.rs 一行写明（[批 1](../history/kalyx/2026-11-13-v02-t00-batch1.md)）；krepi 有同一测试，通知（工件 `artifacts/kalyx/0.2-v02-t00/krepi-notice-registry-test.md`）交负责人转交接手 krepi 线的会话。kalyx 的副本从此与照抄基线不同：krepi 确认（登记或修改）后，或 0.3 实例化同步时核对同步带回的测试不再断言登记为空，移入“已处置” |
| CD-20 | 2026-11-14 | OPEN | `kalyx/0.2/V02/T00` 批 3 | 系数域 A2 规格（`kalyx@a7f9b4e:verification/Kalyx/` 下的 `Spec/Fields/`、`Statements/Fields.lean` 与 `SpecTests/Fields.lean`）的已知缺口，门都不检查（结案审计 A10、A12–A15、A17、A18）：① [文件表](../data/kalyx-0.2/v02-t00-files.tsv) M03、M05 借用段中的界定理没有移植，也没有登记为陈述：估计不小于结果位数（冻结 `Fields.lean` 的 `size_mul_le`、`size_add_le`、`size_pow_le`、`RatOp.ratBits_le_estimate`、`ratBits_pow_le`，:2213–2375、:2653；ℤ 与 $\mathbb F_p$ 的同类界），素域乘积小于 $2^{64}$（:346 的 `wordModulus_mul_lt`，规格只写在 `PrimeField.lean` 的注释中）；契约 FLD-R12 一段与规格的注释依赖前者，kalyx 中只有 T13 证了一个实例。② 有定义、没有陈述或 `#guard` 用到：`ResidueRing.new 0` 只陈述为 rejected，OutsideDomain 只在注释中（T18）；ℤ 与 $\mathbb F_p$ 的位界、 $\mathbb{Z}/n$ 的除与负幂、各域的 `measure`；模数不同报 VariableMismatch 只陈述在 `ResidueTagged` 层，没有陈述在系数环的 `paired` 层（数域的 T10 走后者）；V06 的期望值由规格自己的 `negate` 算出，不是字面量。③ T20 不陈述 $\mathbb{Z}/7$ 与 $\mathbb F_7$ 是不同父结构（批 1 的读法，负责人 2026-11-14 认可），规格中没有能区分“按模数认同两者”的实现的陈述。`kalyx/0.2/V02/T00` 结案审计中的发现。 | 负责人 2026-11-14 决定：文件表 M11 的 note 读作“移植登记陈述所需的证明”，上列各项作为一条发现登记给系数域规格的下一个版本（0.2 每个组件只出一个规格版本，见 [计划](../../plans/kalyx-0.2.md) 的组织原则“规格先行，形式化单列”），该版开工时纳入或拒绝；尚无任务行，0.3 阶段计划实例化时排入，素域乘积界一项可随目标全集 0.3 的 ENG-FORMAL A3 承接部分（prime-field 的 A3 精化）核对。审计建议的做法：界定理登记为陈述；构造器返回规格的结果类型并陈述错误种类；上列每项定义至少 1 条 `#guard`；加 `paired` 层的负例或两层一致的定理；V06 与字面量 `[0, -1]` 比较；父结构的和类型配统一的成对检查，陈述 $\mathbb{Z}/7$ 与 $\mathbb F_7$ 的元素相加报 VariableMismatch |
| CD-21 | 2026-11-14 | OPEN | `kalyx/0.2/V02/T00` 批 3 | `kalyx/0.2/F03/T04` 的任务行要求 ℤ 有 `ExactDivision` 与 `UnitInverse` 两个子 trait，D1 要求单位求逆得 Inverse 或 NonUnit(d)，D4 写“A2 规格见 `kalyx/0.2/V02/T00`”；但系数域规格中的 ℤ 只实现 `ExactDivisionRing`（`kalyx@a7f9b4e:verification/Kalyx/Spec/Fields/Integers.lean:98`），`UnitInverseRing` 只有 $\mathbb{Z}/n$ 实现，ℤ 的单位只经精确除与 T15（单位为 ±1）表达；[文件表](../data/kalyx-0.2/v02-t00-files.tsv) M02 的 note 写了“Z 与 Z/n 的精确除与单位逆”，作者笔记提出过这一点，两轮审查都没有回答（结案审计 A16）。`kalyx/0.2/V02/T00` 结案审计中的发现。 | 负责人 2026-11-14 决定登记为承接项：`kalyx/0.2/F03/T04` 开工时在开工记录中写明 ℤ 的 `UnitInverse` 实现照 T15 与 numbers 契约，A2 规格随系数域规格的下一个版本（同 CD-20，尚无任务行，0.3 实例化时排入），不在该任务内补写规格 |
| CD-22 | 2026-11-14 | OPEN | `kalyx/0.2/V02/T00` 批 3 | kalyx 文档中两处等级措辞与 0.2 计划不符或易误读，本行不改（等级归 `kalyx/0.2/V00/T02`，本行 PR 预算已用尽；结案审计 A6–A8）：① `kalyx@a7f9b4e:docs/architecture.md:130` 组件表系数域一行的等级格写 “A3 upgrades in 0.2 for prime fields and monomial orders”（本行之前已有），而 prime-field 与 monomial-orders 的 A3 记 OPEN、承接 0.3（[计划](../../plans/kalyx-0.2.md) 中 `kalyx/0.2/V02/T00` D6、`kalyx/0.2/V03/T00` D6、`kalyx/0.2/V00/T02` D3）；② `kalyx@a7f9b4e:CONTRIBUTING.md:227–228`（Proof fields）的 “For a component at tier A2, whose specification is checked and not proved, …” 不假（尚无组件登记为 A2），但与 `README.md` 和 `docs/formal-verification.md` 所说的“系数域规格的陈述已证”并读时易误解；kalyx#44 曾改写这句，级 1 审查以该文件不在 files 表内、等级措辞归 `kalyx/0.2/V00/T02` D3 为由撤回。`kalyx/0.2/V02/T00` 结案审计中的发现。 | `kalyx/0.2/V00/T02` 开工时纳入或拒绝：① 在其 D3 改写组件表时，该格的 A3 一段改为“0.3（OPEN：工具未就位）”，该行等级写 A2；② `CONTRIBUTING.md` 不在其 D3 的清单内，纳入时改为说代码未证明（如 “whose specification is checked and whose code is not proved”）；拒绝时交负责人定去向 |
| CD-23 | 2026-11-14 | OPEN | `kalyx/0.2/V01/T00` | A2 规格行之间有依赖列之外的先后：① 本行复用 `kalyx/0.2/V02/T00` 已合入的有理数与数域规格（[文件表](../data/kalyx-0.2/v01-t00-files.tsv) M01、M10 import `kalyx@a7f9b4e:verification/Kalyx/Spec/Fields/` 的 `Rationals`、`NumberField`，数的位界由其 FLD-R03、FLD-R12 陈述），但 [计划](../../plans/kalyx-0.2.md) 中本行的验收依赖与依赖图都没有这条边；② 共用判据 SP 要求每行收口运行的计划态为 0，而收据的计划态清单是全库的（`kalyx@a7f9b4e:xtask/src/formal/base.rs:235–237`、`:393`），一行的规格 PR 先进 main 就会使另一行的收口运行失败，所以各 A2 规格行只能串行合并，这一次序也不在依赖列中。`kalyx/0.2/V01/T00` 开工时的发现。 | 按负责人 2026-11-14 的决定（[计划变更](../history/kalyx/2026-11-14-v01-t00-plan-change.md) 第 2 题）：每行的规格 PR 在前一行的收口运行 VERIFIED 之后合并，本行在 `kalyx/0.2/V02/T00` 之后（已满足），`kalyx/0.2/V02/T01` 与 `kalyx/0.2/V03/T00` 在本行之后，两行开工时纳入各自的 sp 表；依赖边已由负责人 2026-11-14 批准补上（[证明预算变更](../history/kalyx/2026-11-14-v01-t00-proof-budget-plan-change.md) 决定 5：依赖列与依赖图加 `kalyx/0.2/V02/T00` → `kalyx/0.2/V01/T00`） |
| CD-24 | 2026-11-14 | OPEN | `kalyx/0.2/V01/T00` 批 1 | kalyx 的设计文字对 0.2 说得过头：architecture “Negative-exponent invariant”（`kalyx@edf0c95:docs/architecture.md:313–314`）与 terms 契约（`kalyx@edf0c95:docs/components/terms/contract.md:432–433`，0.1 文字）称规范形从不隐藏输入无定义的点，architecture “A known limit”（:753–756）与 [ADR-0037](../../docs/decisions/0037-kalyx-term-core-extension-and-algebraic-numbers.md) 附问 Q10 的依据称只会报错、不会给错值；对含 `piecewise` 的输入，见证规则会约去 `piecewise` 因条件或参数个数无定义的点，以及只经 `piecewise` 的条件或分支保留的底为 0 的点（A2 审查 kxrv4 F1 的反例 A、B；kxrv6 观察 1：底只在已有真值的条件中，如 `piecewise(defined(x⁻¹), 1, 2)`）。函数值一层：审查者只对反例 A（builder 记下的条件含 x ≠ 0）与反例 B（调用构造器 C2 报 Syntax）说明不受影响，条件的 $D_c$ 与只在条件中的底未在这一层核对；失去的是项层的保证，规格的 P06 按负责人选定的选项 1′ 陈述（[P06 计划变更](../history/kalyx/2026-11-14-v01-t00-p06-plan-change.md)，OD-C02）。规格 PR 不改 architecture（files 表之外）。`kalyx/0.2/V01/T00` 批 1 中的发现。 | `kalyx/0.2/F01/T03` 开工时纳入：按选项 1′ 改写这几处（含上述三种方式；未核对的两种不写成函数值一层不受影响），或拒绝 |
| CD-25 | 2026-11-14 | OPEN | `kalyx/0.2/V01/T00` 批 1 | 常量底的幂的幂：按幂规则 7 的合并条件与 `N` 的字面定义，`mkPower (π⁻¹) (−1)` 与 `1/(1/π)` 都得 `(π⁻¹)⁻¹`，其 `N = [π⁻¹]`，值处处为 π 而形状不是 `π`；architecture “Constants”（`kalyx@edf0c95:docs/architecture.md:350–355`）只写常量本身不进 `N`、同底因子两号合并，没有写常量的幂作底时幂的幂是否总合并。规格（`kalyx@edf0c95:verification/Kalyx/Spec/Terms/`）取字面读法，P01–P09 不受影响；A2 审查 kxrv3 观察 1 建议登记，交负责人或在 `kalyx/0.2/F01/T03` 改写契约时一并定，kxrv4–kxrv6 重申。`kalyx/0.2/V01/T00` 批 1 中的发现。 | `kalyx/0.2/F01/T03` 开工时纳入：定是否让常量底的幂的幂总合并（同时 `N` 不收常量的幂），改则 terms 契约、architecture 与本行规格同改；或拒绝，保持字面读法；属设计取向，定不下时交负责人 |
| CD-26 | 2026-11-14 | OPEN | `kalyx/0.2/V01/T00` 批 1 | `substitute` 的自由符号：规格的 `Term.freeSymbols`（`kalyx@edf0c95:verification/Kalyx/Spec/Terms/Eval.lean:44`）只跳过特殊形式表的变量位与绑定位（需求表 R12 与 `kalyx@edf0c95:docs/architecture.md:404–407` 的字面），所以 `substitute(x^2, x = 2)` 的 u 中 `x` 计为自由，`eval` 报 UnknownSymbol；[ADR-0038](../../docs/decisions/0038-kalyx-grammar-requests-and-output-lines.md) O6 却把这个例子称为闭的形式节点（原样返回）。绑定在项中的写法未定，本规格无法在 u 中识别被绑定的名字，没有陈述或向量依赖它；A2 审查 kxrv3 观察 2 建议在 `Eval.lean` 的模块文档写明这一差别与承接，规格 PR 没有加，kxrv4–kxrv6 重申。`kalyx/0.2/V01/T00` 批 1 中的发现。 | `kalyx/0.2/F02/T00` 开工时纳入：与 O6 交给它的“闭的形式节点是否改为 Unevaluated”一并，定 u 中被绑定的名字是否计为自由，规格与契约随之修订或补写说明；或拒绝 |
| CD-27 | 2026-11-14 | OPEN | `kalyx/0.2/V01/T00` 批 3 | 重建规范项的文字没有随 P02 的修正改：`kalyx@f4d2956:verification/Kalyx/Spec/Terms/Canonical.lean:32–35` 的模块文档说规范项在限额接纳其指数（`Term.exponentsWithin`）时重建得自身，terms 契约 TRM-R02 的 Idempotence（`kalyx@f4d2956:docs/components/terms/contract.md:772–778`）说重建规范项得结构相等的项，两处都没有写重建要正的指数上限；修正后的 P02 第 10 合取另要 `0 < maxExponent`（限额 0 下 $8x$、 $x + y$ 重建得 `ResourceLimit(exponent)`，见 [批 3](../history/kalyx/2026-11-14-v01-t00-batch3.md)），两处与之不一致。契约一句修正前就没有写 `exponentsWithin`（默认限额下形状规范的 $x^{5000}$ 不能重建）。两处都不是陈述，不约束定理；改模块文档会改变陈述哈希，要再经 A2 审查。A2 审查 kxrv7 观察 1 与作者提请定夺的第 1 点。`kalyx/0.2/V01/T00` 批 3 中的发现。 | `kalyx/0.2/F01/T03` 开工时纳入（改写 terms 契约时 TRM-R02 写明正的指数上限与指数接纳），或本行下一次改动陈述侧时把模块文档改为 “where the limit is positive and admits its exponents” 一类写法；或拒绝 |

### 已处置

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 |
| --- | --- | --- | --- | --- | --- |
| CD-09 | 2026-11-10 | RESOLVED | `kalyx/0.2/V00/T00` 批 3 | kalyx PR #26 的 CodeQL 代码扫描报 1 条新告警 `rust/cleartext-logging`（high），位置是照抄的 `xtask/src/formal/base.rs:758` 的测试断言（打印收据单元），由函数名 `account` 触发，是误报；krepi 同一处（`base.rs:806`）有同一条未处理的告警。它不是 required 检查。`kalyx/0.2/V00/T00` 批 3 中的发现。 | 副本不改；负责人 2026-11-10 决定标为误报，告警 #1 已于 05:54Z（UTC）以 false positive 关闭 |
| CD-11 | 2026-11-11 | DEFERRED | `kalyx/0.2/V00/T01` 批 1 | 项核心试提取（`kalyx/0.2/V00/T01` D3）中要截断、但不属于契约偏差的项：`term/display.rs:194` 的 `str::strip_prefix(char)` 经 `Pattern` 使 Aeneas 致命退出，`Debug for Term` 的 `fmt`（`term.rs:603`）报 Unimplemented；项核心契约的 Extractability 节写明 display 与 `Debug` 不属于规范形，但没有写提取时要把它们切为不透明。另有库模型缺口：num-bigint `U64Digits` 的 `Iterator` 实现生成 `rev` 字段，安装的 Aeneas Lean 库的 `Iterator` 结构没有该字段（由 `number::power::leading_word` 引入），生成的 `Funs.lean` 因此有 1 个错误。8 个切点见 [批 1](../history/kalyx/2026-11-11-v00-t01-close.md)。 | 本版不处理：以后提取项核心的任务按批 1 记录的切点取用；`rev` 的库模型缺口归目标全集 0.3 的 ENG-FORMAL A3 承接部分的库模型差分（`kalyx/0.2/V00/T01` 的“不含”列） |
| CD-14 | 2026-11-11 | DEFERRED | `kalyx/0.2/F03/T00` | 有理数的加、减、比较的交叉乘积与 num-rational 内部的约分在 0.2 仍各计 1（kalyx numbers 契约 `docs/components/numbers/contract.md:153–154`、`:244–247` @ `0cd7971`），不随字数增长；同时调大 `max_integer_bits` 时，`max_work` 约束不住这些运算的 CPU 时间，与 0.1 的 CD-03 同类。`kalyx/0.2/F03/T00` D3 只列乘法、除法、GCD 步与幂的平方（乘除含 `Rational`，负责人 2026-11-11 认可这一读法）。`kalyx/0.2/F03/T00` 开工时的发现。 | 0.2 不处理：默认限额下由位数上界约束规模。建议归目标全集 0.4 的 X8（渐近快速算术重写这些运算时一并改为按字计费） |
