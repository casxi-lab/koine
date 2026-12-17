# krepi 0.1 阶段：当前状态

- 更新时间：2026-12-15（America/Los_Angeles）。
- 每周运行：最新一份记录是 [2026-12-14 至 2026-12-20 的每周运行记录](../history/krepi/2026-12-15-weekly-runs.md)（查看规则见 [证明驱动开发规范](../../docs/governance/proof-development.md#常设重验豁免与金丝雀) 的“金丝雀与校准”一条）；每份新的每周运行记录在写它的 PR 中改这一行（负责人 2026-12-02 定，第 286 项，项目组工件目录 `artifacts/krepi/v01-t01/owner-answers.md`，不入库；koine 0.2 的 DD-173）。
- 范围、依赖、完成判据与 [推进队列](../../plans/krepi-0.1.md#推进队列) 见 [0.1 阶段计划](../../plans/krepi-0.1.md)；编号规则、护栏与收据规则见 [krepi 交付计划](../../plans/krepi.md)；后续阶段的范围见 [目标全集](../../plans/krepi-target-scope.md)；旧编号见 [旧编号对照](../../plans/krepi-id-migration.md)，作废编号见阶段计划的 [取消的任务](../../plans/krepi-0.1.md#取消的任务)；冻结的 System 状态见 [状态页归档](../../archive/progress/archive/system.md)；开工记录冻结的长清单见 [数据文件](../data/krepi-0.1/README.md)。
- 规则：状态值的含义见 [跟踪约定](../../docs/governance/tracking.md#工作状态与验证结果)，开工、停止与记录规则见 [任务边界与防扩张规则](../../docs/governance/task-scoping.md)。状态行第 4 列不超过 300 个字符，只写判据勾选、批次、阻塞与链接，叙述放在历史记录。里程碑行的 IN PROGRESS 表示已有任务开工或结案、尚未全部完成。预留行 `krepi/0.1/F03/T10`、`krepi/0.1/F03/T11`、`krepi/0.1/V00/T08` 在发现登记中有归属条目时才可执行，空闲时为 PLANNED，不占活动位（[ADR-0018](../../docs/decisions/0018-krepi-0.1-plan-change.md) 决策 6）。

负责人于 2026-11-03 决定重新立项（[ADR-0017](../../docs/decisions/0017-krepi-refoundation.md)，过程见 [重新立项记录](../history/krepi/2026-11-03-refoundation.md)），0.1 阶段从本日开始；同日决定 0.1 计划变更（[ADR-0018](../../docs/decisions/0018-krepi-0.1-plan-change.md)，过程见 [计划变更记录](../history/krepi/2026-11-03-plan-change.md)）：规格先行，形式化验证扩为证明工程 `krepi/0.1/V00` 与按组件的 `krepi/0.1/V01` 至 `krepi/0.1/V11`；三个仓库经 `krepi/0.1/F00/T07` 公开（MIT，版权人 “The casξ Authors”）；CI 只用 GitHub 托管 runner，Pi 5 HIL 收据存私有库 `casxi-lab/krepi-hil`。同日的 [ADR-0019](../../docs/decisions/0019-krepi-layout-tiers-checkpoints.md)（过程见 [布局、分级与检查点记录](../history/krepi/2026-11-03-layout-tiers-checkpoints.md)）确定 0.1 期间单仓可拆的内部布局、按角色的验证分级与 0.1 内的五个版本检查点，`krepi/0.1/F00/T01` 在它合并之后开工。krepi、kosmo、kalyx 已在 `casxi-lab` 下建立（`krepi/0.1/F00/T00`），2026-11-04 转为 public（`krepi/0.1/F00/T07`），`main` 是负责人决定改写历史后的单个根提交；三仓的 CI 与 main 规则集自 `krepi/0.1/F00/T02` 起建立，尚无实机收据。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| krepi/0.1/F04 | IN PROGRESS | NOT RUN | 常驻 root 与 ABI v1；11 个任务；T08 COMPLETE |

## 任务

- [krepi/0.1/F00 仓库与工程基座](krepi-0.1-f00.md)
- [krepi/0.1/F01 架构与安全基线（决策）](krepi-0.1-f01.md)
- [krepi/0.1/F02 启动与平台搬运（QEMU virt 与 Pi 5）](krepi-0.1-f02.md)
- [krepi/0.1/F03 内核对象核心（新存储与事务模型，按多核设计）](krepi-0.1-f03.md)
- [krepi/0.1/F04 常驻 root 与 ABI v1](krepi-0.1-f04.md)
- [krepi/0.1/F05 原生 SDK 与静态运行时](krepi-0.1-f05.md)
- [krepi/0.1/F06 作业服务与 R03](krepi-0.1-f06.md)
- [krepi/0.1/V00 证明工程、CI 门与声明](krepi-0.1-v00.md)
- [krepi/0.1/V01 FDT 有界解析与页表逻辑的规格与精化](krepi-0.1-v01.md)
- [krepi/0.1/V02 对象表的规格与精化](krepi-0.1-v02.md)
- [krepi/0.1/V03 上下文校验的规格与精化](krepi-0.1-v03.md)
- [krepi/0.1/V04 调度预算账本的规格与精化](krepi-0.1-v04.md)
- [krepi/0.1/V05 capability 的规格与精化](krepi-0.1-v05.md)
- [krepi/0.1/V06 IPC 的规格与精化](krepi-0.1-v06.md)
- [krepi/0.1/V07 等待与通知的规格与精化](krepi-0.1-v07.md)
- [krepi/0.1/V08 SVC 分派与装载复验的规格与精化](krepi-0.1-v08.md)
- [krepi/0.1/V09 创建语义的规格与精化](krepi-0.1-v09.md)
- [krepi/0.1/V10 单线程 VM 的规格与精化](krepi-0.1-v10.md)
- [krepi/0.1/V11 进程生命周期状态机的规格与精化](krepi-0.1-v11.md)

## 版本检查点

任务集、检查点门与标签规则见 [0.1 阶段计划](../../plans/krepi-0.1.md#版本检查点)；各任务的进度只看上文的任务状态行。检查点门满足并打标签后，标签列写标签与它指向的提交，收据列链接 koine 的检查点记录。

| 版本（标签） | 标签 | 收据 |
| --- | --- | --- |
| `v0.1.0-dev.1` | `v0.1.0-dev.1`（标签对象 `ec38e760`）→ `ff01f41` | [检查点记录](../history/krepi/2026-12-02-checkpoint-v0.1.0-dev.1.md) |
| `v0.1.0-dev.2` | 未打 | — |
| `v0.1.0-dev.3` | 未打 | — |
| `v0.1.0-dev.4` | 未打 | — |
| `v0.1.0` | 未打 | — |

## 下一步

按 [推进队列](../../plans/krepi-0.1.md#推进队列) 投影；活动位是队列中前 3 个可执行条目（TS-17）。

1. `krepi/0.1/V03/T01`（活动，未开工）：本批判据待开工记录；剩余预算 M，≤4 PR，完整门 ≤2 次，用 0。
2. `krepi/0.1/F03/T04`（活动，未开工）：本批判据待开工记录；剩余预算 M，≤4 PR，用 0。
3. `krepi/0.1/V05/T00`（活动，已开工）：批 1，D1、D4；剩余预算 M，≤3 PR，完整门 ≤2 次，用 0。

## 待负责人决定

下列事项需要负责人决定；涉及的任务在决定前停在对应判据（TS-07 第 8 项；决策任务在 ADR 判据上等负责人决定时仍为 IN PROGRESS、占住活动位，不记 BLOCKED，见 [krepi 交付计划](../../plans/krepi.md#任务行与执行)“条文对应”），agent 不调查替代方案。决定记入 ADR 或计划变更后，从本表删去该行，在下面的“已决定”子表加一行，不在导言中写一句话（[文档元数据](../../docs/governance/metadata.md#计划与状态页的表)）；登记表改写之前作出的决定照原样留在导言中。OD-K01（CI runner 与分支保护）与 OD-K07（许可证）已由 [ADR-0018](../../docs/decisions/0018-krepi-0.1-plan-change.md) 作出结论，删除情况见 [计划变更记录](../history/krepi/2026-11-03-plan-change.md)；OD-K12、OD-K13、OD-K14 分别已由 [ADR-0020](../../docs/decisions/0020-krepi-threat-model-integrity.md)、[ADR-0021](../../docs/decisions/0021-krepi-object-abi-vm-execution.md)、[ADR-0022](../../docs/decisions/0022-krepi-extraction-blockers.md) 作出结论，删除情况见 [F01 决策记录](../history/krepi/2026-11-05-f01-decisions.md)；OD-K15 已由 [ADR-0023](../../docs/decisions/0023-krepi-proof-gate.md) 作出结论，删除情况见 [计划变更记录](../history/krepi/2026-11-05-proof-gate-plan-change.md)；OD-K16 由负责人 2026-11-06 决定取 (b)，删除情况见 `krepi/0.1/V00/T00` [开工记录](../history/krepi/2026-11-05-v00-t00-start.md#开工后的决定2026-11-06)；OD-K06、OD-K09、OD-K10 已由 [ADR-0024](../../docs/decisions/0024-kalyx-refoundation.md) 作出结论，删除情况见 [随附变更](../../plans/krepi-id-migration.md#2026-11-06-随-kalyx-立项的随附变更)；OD-K03（R04、R05 器件选型的时间与硬件仓库的建立）已由 [ADR-0031](../../docs/decisions/0031-kyma-kyto-hardware-line.md) 作出结论：硬件线现在启动，电气 kyma 与结构 kyto 立项，两仓在 ADR-0031 合入之后于 `casxi-lab` 建立（private），不设排期目标；R04 收据仍用开发显示与登记型号的 USB 键盘，产品屏与键盘驱动只在 0.2 实例化时样件已在实验台上才进 0.2，否则进 0.3「产品屏与键盘驱动」；`krepi/0.1/F01/T04` 前移到 `krepi/0.1/V00/T05` 之后，删除情况见 [随附的计划变更](../../plans/krepi-id-migration.md#随硬件线启动的计划变更2026-11-08)；OD-K17–OD-K20 由负责人 2026-11-08 登记时即作出决定（comparator 的回退、`bv_tac` 与原生判定公理、`krepi/0.1/F00/T04` 的建库与采购授权、决策任务等待 ADR 时的状态），不进本表，内容与落点见 [计划变更记录](../history/krepi/2026-11-08-plan-change.md#待负责人决定的变化)；OD-K04、OD-K21、OD-K22 已由 [ADR-0034](../../docs/decisions/0034-krepi-process-posix-linux-baseline.md) 作出结论（`krepi/0.1/F01/T02` 的 D3），删除情况见 [F01/T02 决策记录](../history/krepi/2026-11-09-f01-t02-decisions.md)；OD-K23、OD-K24 已由 [ADR-0035](../../docs/decisions/0035-krepi-storage-boot-device-trust.md) 作出结论（`krepi/0.1/F01/T03` 的 D3），删除情况见 [F01/T03 决策记录](../history/krepi/2026-11-09-f01-t03-decisions.md)；OD-K26（`krepi/0.1/F00/T04` 在 ADR-0036 与拆分它的 krepi 计划变更合入之前不开工）由 [该计划变更](../../plans/krepi-id-migration.md#拆分-krepi01f00t04-的计划变更2026-11-10) 办完，负责人 2026-11-10 同时决定本任务在「HIL 首版」关闭前暂停（见其状态行），删除情况见 [拆分记录](../history/krepi/2026-11-10-f00-t04-split.md)。

| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |
| --- | --- | --- | --- |

### 已决定

| 编号 | 决定日期 | 结论 | 记入 |
| --- | --- | --- | --- |

## 发现登记

执行中发现、不在当前任务冻结清单内的问题登记在此（TS-08），当前任务不处理；归属任务开工时把相关条目纳入开工记录或拒绝。状态、来源与“已处置”子表按 [文档元数据](../../docs/governance/metadata.md#计划与状态页的表) 写：处置过的行移到该子表，不删。

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
| KD-374 | 2026-12-14 | OPEN | Kalyx 0.3 实例化会话（koine#1267 的开 PR 告知；[计划变更记录](../history/krepi/2026-12-14-sync-sentence-plan-change.md#发现)） | （中）kalyx 0.3 的 A3 目标 series summer（`kalyx/0.3/V03/T01`）边界上有 num-* 的调用，要用 num-rational 的库模型差分；目标全集 0.2「证明门的预算、复用与进展登记」写的库模型差分只有 Vec、Box、num-bigint（`koine@6d86f459:plans/krepi-target-v0.2.md:53`、`koine@6d86f459:plans/krepi-target-scope.md:745`）。kalyx 0.3 不等它，受影响的部分经 kalyx 负责人登号的决定确认后记 OPEN、承接 kalyx 0.4（`koine@6d86f459:plans/kalyx-0.3.md:205`） | krepi 0.2 实例化时与该条目的库模型差分一起定是否加 num-rational；0.1 不改 | — |

### 已处置

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
