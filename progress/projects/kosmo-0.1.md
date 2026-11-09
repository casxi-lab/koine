# kosmo 0.1 阶段：当前状态

- 更新时间：2026-11-09（America/Los_Angeles）。
- 范围、依赖、完成判据与 [推进队列](../../plans/kosmo-0.1.md#推进队列) 见 [0.1 阶段计划](../../plans/kosmo-0.1.md)；项目总则、护栏子集与评审分级见 [kosmo 交付计划](../../plans/kosmo.md)；0.1 之后的范围见 [目标全集](../../plans/kosmo-target-scope.md)。
- 规则：状态值的含义见 [跟踪约定](../../docs/governance/tracking.md#工作状态与验证结果)，开工、停止与记录规则见 [任务边界与防扩张规则](../../docs/governance/task-scoping.md)。状态行第 4 列不超过 300 个字符，只写判据勾选、批次、阻塞与链接，叙述放在历史记录。里程碑行的 IN PROGRESS 表示已有任务开工或结案、尚未全部完成。kosmo 至多开 1 条线，kalyx 至多 2 条、krepi 至少 1 条不变（见推进队列）。

负责人于 2026-11-08 决定在现有公开仓库 `casxi-lab/kosmo` 中为 kosmo 立项（[ADR-0030](../../docs/decisions/0030-kosmo-project.md)，过程见 [立项记录](../history/kosmo/2026-11-08-founding.md)）：kosmo 开第四条工作线；0.1 只在主机上，交付一行输入、精确结果显示、Scratchpad、带版本的主机作业层与只用 `std` 的行模式终端前端，跑通 R04 例 1 的主机部分，并会签 IF-03 约定、登记 IF-12 需求；阶段门是托管 CI 通过与可锁定的标签 `v0.1.0`（ADR-0030 不预先授权，阶段门第 1–6 项满足之后由负责人授权）。kosmo 的 `main` 为 `deecfee`，还没有程序代码；依赖的 kalyx 为 crates.io 上的 `kalyx 0.1.0`（标签 `v0.1.0` → `f9ca441`）。0.1 的任务都未开工。显示栈提案（[立场清单](../../docs/proposals/kosmo-display-stack.md)）以只记录负责人决定的计划变更在 kosmo 的新 ADR（重新实例化 0.1，尚未入库）之前合入（[记录](../history/kosmo/2026-11-09-display-stack-proposal.md)）。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kosmo/0.1/F00 | PLANNED | NOT RUN | 基座与设计规则；2 个任务 |
| kosmo/0.1/F01 | PLANNED | NOT RUN | 一行输入与公式转换；2 个任务 |
| kosmo/0.1/F02 | PLANNED | NOT RUN | 精确显示与主机作业层；2 个任务 |
| kosmo/0.1/F03 | PLANNED | NOT RUN | Scratchpad、R04 例 1 的主机部分与终端前端；3 个任务 |
| kosmo/0.1/F04 | PLANNED | NOT RUN | 跨项目接口：IF-03 约定与 IF-12 需求；2 个任务 |
| kosmo/0.1/F05 | PLANNED | NOT RUN | 0.1 收尾；1 个任务 |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kosmo/0.1/F00/T00 | PLANNED | NOT RUN | 队列第 1 位；含 krepi [发现登记](krepi-0.1.md#发现登记) KD-27 的 kosmo 一半（D5） |
| kosmo/0.1/F00/T01 | PLANNED | NOT RUN | 队列第 2 位；决策任务；D4 写定无头前端与行模式终端前端（OD-U01 已定） |
| kosmo/0.1/F01/T00 | PLANNED | NOT RUN | 队列第 4 位 |
| kosmo/0.1/F01/T01 | PLANNED | NOT RUN | 队列第 5 位 |
| kosmo/0.1/F02/T00 | PLANNED | NOT RUN | 队列第 6 位 |
| kosmo/0.1/F02/T01 | PLANNED | NOT RUN | 队列第 7 位 |
| kosmo/0.1/F03/T00 | PLANNED | NOT RUN | 队列第 8 位 |
| kosmo/0.1/F03/T01 | PLANNED | NOT RUN | 队列第 9 位 |
| kosmo/0.1/F03/T02 | PLANNED | NOT RUN | 队列第 11 位；只用 `std` 的行模式终端前端（OD-U01 的决定） |
| kosmo/0.1/F04/T00 | PLANNED | NOT RUN | 队列第 3 位；约定草案在负责人批准之前发 kalyx 会话会签，没有在线的 kalyx 会话时由负责人代审（D3，OD-U05） |
| kosmo/0.1/F04/T01 | PLANNED | NOT RUN | 队列第 10 位 |
| kosmo/0.1/F05/T00 | PLANNED | NOT RUN | 队列第 12 位；关闭后核对阶段门，经负责人授权打 `v0.1.0` |

## 版本检查点

0.1 只有一个检查点，即阶段门 `v0.1.0`，条件见 [0.1 阶段计划](../../plans/kosmo-0.1.md#阶段门)；各任务的进度只看上文的状态行。阶段门满足并打标签后，标签列写标签与它指向的提交，收据列链接 casxi-build 的检查点记录。

| 版本（标签） | 标签 | 收据 |
| --- | --- | --- |
| `v0.1.0` | 未打 | — |

## 下一步

按 [推进队列](../../plans/kosmo-0.1.md#推进队列) 投影（TS-17）；活动位是队列中前 3 个可执行条目，kosmo 至多开 1 条线。各项开工前先写开工记录。

1. `kosmo/0.1/F00/T00`（活动，未开工）：首批建议 D2–D4，即根包、依赖 kalyx 0.1.0 与检查扩展；预算 M，≤3 PR，用 0 个。
2. `kosmo/0.1/F00/T01`（活动，未开工）：决策任务，由同一条线在 `kosmo/0.1/F00/T00` 的批次之间另持有；开工记录冻结候选表的各项，首批为附候选表的负责人 ADR（D1–D4），D4 写定无头前端与行模式终端前端；预算 M，≤2 PR，用 0 个。
3. `kosmo/0.1/F04/T00`（第 3 位，依赖 `kosmo/0.1/F00/T01` 未完成，不在活动位）：IF-03 约定，草案发 kalyx 会话会签，没有在线的 kalyx 会话时由负责人代审；预算 M，≤2 PR，用 0 个。

## 待负责人决定

下列事项需要负责人决定；涉及的任务在决定前停在对应判据（TS-07 第 8 项），agent 不调查替代方案。每项附推荐默认值与受影响的判据（[精简规则](../../plans/kosmo.md#精简规则)）；决定记入 ADR 或计划变更后，从本表删除该行并在历史记录中注明。编号从 OD-U01 起。OD-U02（`krepi/0.1/F01/T04` 是否前移）登记时即由负责人决定：前移，属于负责人 2026-11-08 选定的硬件线方案 B，位置在 dev.1 的 `krepi/0.1/V00/T06`、`krepi/0.1/V00/T07`、`krepi/0.1/V00/T05` 之后；不进本表。它已由 [ADR-0031](../../docs/decisions/0031-kyma-kyto-hardware-line.md) 随附的 krepi 计划变更执行：`krepi/0.1/F01/T04` 在 krepi 推进队列中紧接 `krepi/0.1/V00/T05`（[计划变更](../../plans/krepi-id-migration.md#随硬件线启动的计划变更2026-11-08)）。OD-U01、OD-U04、OD-U05 由负责人 2026-11-08 审阅 ADR-0030 草案时决定（ADR-0030 决定 5，见 [立项记录](../history/kosmo/2026-11-08-founding.md)），已从本表删除：OD-U01 取 (b)，0.1 另加只用 `std` 的行模式终端前端 `kosmo/0.1/F03/T02`，GUI 工具包仍在 `krepi/0.1/F01/T04` 的 ADR 之后以 ≤3 个候选的决策任务决定；OD-U04 不预先授权 `v0.1.0`，阶段门第 1–6 项满足之后由负责人授权；OD-U05：本机没有在线的 kalyx 会话会签 IF-03 时由负责人代审，答复写入历史记录。表中只余按设计推迟的 OD-U03。

| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |
| --- | --- | --- | --- |
| OD-U03 | kosmo 0.2 起的版本划分 | 目标全集各条目的版本；kosmo 交付计划“版本”一节 | 推荐在 0.1 阶段门满足之后、与 krepi 0.2 的实例化一起定；在此之前目标全集只写前提与承接时点 |

## 发现登记

执行中发现、不在当前任务冻结清单内的问题登记在此（TS-08），当前任务不处理；归属任务开工时把相关条目纳入开工记录或拒绝。编号从 UD-01 起。下表三项是立项时发现的。

| 编号 | 日期 | 发现 | 建议归属 |
| --- | --- | --- | --- |
| UD-01 | 2026-11-08 | 路线图复核 4.9 第 1、2 项原定随 ADR-0028 的 PR 审阅：kalyx 0.2 计划 F00 的“关闭的需求”加“部分关闭 IF-03：P0 的输出与显示规则”，kalyx 目标全集“决定与边界”写一句 IF-03 的 CAS 侧落点（BC-PARSE 0.1、P0 0.2、A0 的 `approx` 0.3、P1 与 P2 0.7；编辑结构、光标与未完成输入归 kosmo）。ADR-0028 合入时这两处都没有写；第 3 项（接口清单 IF-03 的参与方为 ui / cas）已在 main 上。 | kalyx 会话以 kalyx 的计划变更补写（kalyx 的文字，负责人批准），不晚于 `kosmo/0.1/F04/T00` 送会签；kosmo 的任务不改 kalyx 的计划 |
| UD-02 | 2026-11-08 | kosmo `docs/scope.md`@`deecfee` 的能力表没有设备管理一行（CAP-18：文件组织、容量、电量与充电、背光与自动休眠），路线图复核 6.1 要求立项时写进 kosmo 的范围；CAP-19 已有 Usage restrictions 一行。 | 下一个改动 kosmo `docs/scope.md` 的任务开工时纳入（只加一行 `planned`，不实现）或拒绝；范围的落点已在目标全集「设备管理界面」 |
| UD-03 | 2026-11-08 | kosmo 经 crates.io 锁 `kalyx 0.1.0`，krepi 以 submodule 锁 kalyx 的标签提交，R04 的 CAS 不早于 `v0.3.0`（路线图 R04 一行）。krepi 集成 kosmo 时，kosmo 的注册表依赖与 krepi 锁定的 kalyx 若不是同一版本，镜像里就有两份 kalyx；[submodule 规则](../../docs/governance/submodules.md) 只写了 Cargo Git 引用，没有写注册表依赖。 | 目标全集「设备平台适配」与「kalyx 升级与文法扩展」实例化时、与 krepi 0.2「R04 交互闭环」的实例化一起定（负责人） |
