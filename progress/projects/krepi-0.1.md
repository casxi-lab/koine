# krepi 0.1 阶段：当前状态

- 更新时间：2026-11-09（America/Los_Angeles）。
- 范围、依赖、完成判据与 [推进队列](../../plans/krepi-0.1.md#推进队列) 见 [0.1 阶段计划](../../plans/krepi-0.1.md)；编号规则、护栏与收据规则见 [krepi 交付计划](../../plans/krepi.md)；后续阶段的范围见 [目标全集](../../plans/krepi-target-scope.md)；旧编号与作废编号见 [旧编号对照](../../plans/krepi-id-migration.md)；冻结的 System 状态见 [状态页归档](../archive/system.md)。
- 规则：状态值的含义见 [跟踪约定](../../docs/governance/tracking.md#工作状态与验证结果)，开工、停止与记录规则见 [任务边界与防扩张规则](../../docs/governance/task-scoping.md)。状态行第 4 列不超过 300 个字符，只写判据勾选、批次、阻塞与链接，叙述放在历史记录。里程碑行的 IN PROGRESS 表示已有任务开工或结案、尚未全部完成。预留行 `krepi/0.1/F03/T10`、`krepi/0.1/F03/T11`、`krepi/0.1/V00/T08` 在发现登记中有归属条目时才可执行，空闲时为 PLANNED，不占活动位（[ADR-0018](../../docs/decisions/0018-krepi-0.1-plan-change.md) 决策 6）。

负责人于 2026-11-03 决定重新立项（[ADR-0017](../../docs/decisions/0017-krepi-refoundation.md)，过程见 [重新立项记录](../history/krepi/2026-11-03-refoundation.md)），0.1 阶段从本日开始；同日决定 0.1 计划变更（[ADR-0018](../../docs/decisions/0018-krepi-0.1-plan-change.md)，过程见 [计划变更记录](../history/krepi/2026-11-03-plan-change.md)）：规格先行，形式化验证扩为证明工程 `krepi/0.1/V00` 与按组件的 `krepi/0.1/V01` 至 `krepi/0.1/V11`；三个仓库经 `krepi/0.1/F00/T07` 公开（MIT，版权人 “The casξ Authors”）；CI 只用 GitHub 托管 runner，Pi 5 HIL 收据存私有库 `casxi-lab/krepi-hil`。同日的 [ADR-0019](../../docs/decisions/0019-krepi-layout-tiers-checkpoints.md)（过程见 [布局、分级与检查点记录](../history/krepi/2026-11-03-layout-tiers-checkpoints.md)）确定 0.1 期间单仓可拆的内部布局、按角色的验证分级与 0.1 内的五个版本检查点，`krepi/0.1/F00/T01` 在它合并之后开工。krepi、kosmo、kalyx 已在 `casxi-lab` 下建立（`krepi/0.1/F00/T00`），2026-11-04 转为 public（`krepi/0.1/F00/T07`），`main` 是负责人决定改写历史后的单个根提交；三仓的 CI 与 main 规则集自 `krepi/0.1/F00/T02` 起建立，尚无实机收据。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| krepi/0.1/F00 | IN PROGRESS | NOT RUN | 仓库与工程基座；T00–T03、T07 已关闭，T06 已开工，T04、T05、T08 未开工 |
| krepi/0.1/F01 | IN PROGRESS | NOT RUN | 架构与安全基线（决策）；T00、T01、T06 已关闭（ADR-0020–ADR-0022），T02 已开工，T03–T05、T07 未开工 |
| krepi/0.1/F02 | IN PROGRESS | NOT RUN | 启动与平台搬运（QEMU virt 与 Pi 5）；T00 已开工，T01–T04 未开工 |
| krepi/0.1/F03 | PLANNED | NOT RUN | 内核对象核心（新存储与事务模型，按多核设计） |
| krepi/0.1/F04 | PLANNED | NOT RUN | 常驻 root 与 ABI v1 |
| krepi/0.1/F05 | PLANNED | NOT RUN | 原生 SDK 与静态运行时 |
| krepi/0.1/F06 | PLANNED | NOT RUN | 作业服务与 R03 |
| krepi/0.1/V00 | IN PROGRESS | NOT RUN | 证明工程、CI 门与声明；T00、T09 已关闭，T04–T08、T10、T11 未开工 |
| krepi/0.1/V01 | PLANNED | NOT RUN | FDT 有界解析与页表逻辑的规格与精化 |
| krepi/0.1/V02 | PLANNED | NOT RUN | 对象表的规格与精化；差分随机测试试点；工作量校准与计划复核 |
| krepi/0.1/V03 | PLANNED | NOT RUN | 上下文校验的规格与精化 |
| krepi/0.1/V04 | PLANNED | NOT RUN | 调度预算账本的规格与精化 |
| krepi/0.1/V05 | PLANNED | NOT RUN | capability 的规格与精化 |
| krepi/0.1/V06 | PLANNED | NOT RUN | IPC 的规格与精化，以及预算转借与单一赢家的组合 |
| krepi/0.1/V07 | PLANNED | NOT RUN | 等待与通知的规格与精化 |
| krepi/0.1/V08 | PLANNED | NOT RUN | SVC 分派与装载复验的规格与精化 |
| krepi/0.1/V09 | PLANNED | NOT RUN | 创建语义的规格与精化 |
| krepi/0.1/V10 | PLANNED | NOT RUN | 单线程 VM 的规格与精化 |
| krepi/0.1/V11 | PLANNED | NOT RUN | 进程生命周期状态机的规格与精化 |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| krepi/0.1/F00/T00 | COMPLETE | PASS | D1–D6 均已勾选；`casxi-lab` 三仓 `main`：krepi `ac5b5f0`、kosmo `f123dcd`、kalyx `772b04f`；D1、D6 见 [关闭记录](../history/krepi/2026-11-03-f00-t00-close.md)，D2–D5 见 [开工记录](../history/krepi/2026-11-03-f00-t00-start.md) |
| krepi/0.1/F00/T01 | COMPLETE | PASS | D1–D6 均已勾选；三仓 PR #2 已合并，main：krepi `786f3f4`、kosmo `d69db12`、kalyx `4bdc6db`；含 2026-11-04 计划变更；见 [关闭记录](../history/krepi/2026-11-04-f00-t01-close.md)、[开工记录](../history/krepi/2026-11-04-f00-t01-start.md) |
| krepi/0.1/F00/T02 | COMPLETE | PASS | D1–D6 均已勾选；krepi #6 `80b53df`、kosmo #3 `e603a8b`、kalyx #3 `28b6f50`；三仓规则集已建，探测 PR 被拒；见 [关闭记录](../history/krepi/2026-11-05-f00-t02-close.md)、[开工记录](../history/krepi/2026-11-05-f00-t02-start.md) |
| krepi/0.1/F00/T03 | COMPLETE | PASS | D1–D6 均已勾选；krepi #8 `02d9ef4`、#9 `30ef0be`、#11 `93473d1`；QEMU 运行器在 CI 的 QEMU 8.2.2 上通过；见 [关闭记录](../history/krepi/2026-11-06-f00-t03-close.md)、[开工记录](../history/krepi/2026-11-05-f00-t03-start.md) |
| krepi/0.1/F00/T04 | PLANNED | NOT RUN | 队列第 23 位；需要 Pi 5、继电器与 TFTP 主机（TS-11）；私有库 `casxi-lab/krepi-hil` 在开工时建立，建库与 D4 所需测量硬件的采购已由负责人 2026-11-08 授权（[计划变更](../../plans/krepi-id-migration.md#01-计划变更2026-11-08)）；夜间 HIL 的固定维护人是负责人，夜间变红时登记发现，在下一个工作会话内分派 |
| krepi/0.1/F00/T05 | PLANNED | NOT RUN | 队列第 26 位 |
| krepi/0.1/F00/T06 | IN PROGRESS | NOT RUN | D1 已勾选（批 2：krepi #23 → `558a730`）；D2–D6 未勾选，批 3 为 D4 第 2–5 点、D5 第 2、3 点与完整线验收；KD-69–KD-71 归批 3（后两条经计划变更）；见 [开工记录](../history/krepi/2026-11-08-f00-t06-start.md)、[批 1 记录](../history/krepi/2026-11-08-f00-t06-batch1.md)、[批 2 记录](../history/krepi/2026-11-09-f00-t06-batch2.md) |
| krepi/0.1/F00/T07 | COMPLETE | PASS | D1–D6 均已勾选；三仓已转 public，`main` 改写为根提交：krepi `4eff5f6`、kosmo `d3eb41c`、kalyx `af403dd`（负责人决定，不开 PR）；见 [关闭记录](../history/krepi/2026-11-04-f00-t07-close.md)、[开工记录](../history/krepi/2026-11-04-f00-t07-start.md) |
| krepi/0.1/F00/T08 | PLANNED | NOT RUN | 队列第 12 位；负责人 2026-11-08 的临时指令，同日补登（[计划变更](../../plans/krepi-id-migration.md#补登-krepi01f00t08actions-设置收紧2026-11-08)）；处置 KD-26 的设置部分；依赖 `krepi/0.1/F00/T06`，未满足，不占活动位 |
| krepi/0.1/F01/T00 | COMPLETE | PASS | D1–D6 均已勾选；ADR-0020；krepi PR #4 合并为 `2c8928a`（`docs/security.md`）；见 [关闭记录](../history/krepi/2026-11-05-f01-t00-close.md)、[开工记录](../history/krepi/2026-11-04-f01-t00-start.md) |
| krepi/0.1/F01/T01 | COMPLETE | PASS | D1–D6 均已勾选；ADR-0021，执行模型 (a) 在 `krepi/0.1/F03` 的实现行开工前生效；krepi PR #5 合并为 `a598edd`；见 [关闭记录](../history/krepi/2026-11-05-f01-t01-close.md)、[开工记录](../history/krepi/2026-11-04-f01-t01-start.md) |
| krepi/0.1/F01/T02 | IN PROGRESS | NOT RUN | D1–D4 已勾选（D3、D4 为 ADR-0034）；批 4 为 D5（krepi 1 个 PR，用 0 个）；KD-NEW-1–KD-NEW-6 新登记；见 [开工记录](../history/krepi/2026-11-08-f01-t02-start.md)、[批 1](../history/krepi/2026-11-08-f01-t02-batch1.md)、[批 2](../history/krepi/2026-11-09-f01-t02-batch2.md)、[决策记录](../history/krepi/2026-11-09-f01-t02-decisions.md) |
| krepi/0.1/F01/T03 | PLANNED | NOT RUN | 队列第 15 位；无依赖，不在活动位；D2 的显示设备服务按负责人 2026-11-09 的已定输入（[计划变更](../../plans/krepi-id-migration.md#随-kosmo-显示栈定位的计划变更2026-11-09)） |
| krepi/0.1/F01/T04 | PLANNED | NOT RUN | 队列第 25 位；无依赖，可执行；D1 只比较 krepi 一侧，分界与停止键按已定输入（[计划变更](../../plans/krepi-id-migration.md#随-kosmo-显示栈定位的计划变更2026-11-09)）；D3 只写产品屏与键盘的接口假设，供 kyma 选型（[ADR-0031](../../docs/decisions/0031-kyma-kyto-hardware-line.md)）；kosmo 显示栈提案已合入（[提案](../../docs/proposals/kosmo-display-stack.md)） |
| krepi/0.1/F01/T05 | PLANNED | NOT RUN | 队列第 84 位；器件参数取自 kyma 的电源选型 ADR（`kyma/0.1/F00/T02`，ADR-0031） |
| krepi/0.1/F01/T06 | COMPLETE | PASS | D1–D6 均已勾选；ADR-0022；krepi PR #3 合并为 `032ccbd`（`docs/conventions/smp.md`、`provable-subset.md`）；见 [关闭记录](../history/krepi/2026-11-05-f01-t06-close.md)、[开工记录](../history/krepi/2026-11-04-f01-t06-start.md) |
| krepi/0.1/F01/T07 | PLANNED | NOT RUN | 队列第 83 位 |
| krepi/0.1/F02/T00 | IN PROGRESS | NOT RUN | D2、D3 已勾选（批 1：krepi #22；批 2：krepi #25 → `ae3debf`）；批 3 为 cache/TLB 原语与关闭（D1、D4–D6）；KD-73、KD-74 新登记；见 [开工记录](../history/krepi/2026-11-08-f02-t00-start.md)、[批 1 记录](../history/krepi/2026-11-08-f02-t00-batch1.md)、[批 2 记录](../history/krepi/2026-11-09-f02-t00-batch2.md) |
| krepi/0.1/F02/T01 | PLANNED | NOT RUN | 队列第 28 位 |
| krepi/0.1/F02/T02 | PLANNED | NOT RUN | 队列第 33 位；Pi 5 判据经 HIL |
| krepi/0.1/F02/T03 | PLANNED | NOT RUN | 队列第 73 位；Pi 5 判据经 HIL |
| krepi/0.1/F02/T04 | PLANNED | NOT RUN | 队列第 16 位 |
| krepi/0.1/F03/T00 | PLANNED | NOT RUN | 队列第 35 位 |
| krepi/0.1/F03/T01 | PLANNED | NOT RUN | 队列第 47 位 |
| krepi/0.1/F03/T02 | PLANNED | NOT RUN | 队列第 49 位 |
| krepi/0.1/F03/T03 | PLANNED | NOT RUN | 队列第 51 位 |
| krepi/0.1/F03/T04 | PLANNED | NOT RUN | 队列第 44 位 |
| krepi/0.1/F03/T05 | PLANNED | NOT RUN | 队列第 38 位 |
| krepi/0.1/F03/T06 | PLANNED | NOT RUN | 队列第 41 位 |
| krepi/0.1/F03/T07 | PLANNED | NOT RUN | 队列第 17 位 |
| krepi/0.1/F03/T08 | PLANNED | NOT RUN | 队列第 18 位 |
| krepi/0.1/F03/T09 | PLANNED | NOT RUN | 队列第 19 位 |
| krepi/0.1/F03/T10 | PLANNED | NOT RUN | 队列第 30 位；预留行，已处置 0 项；空闲时不占活动位、不记 BLOCKED（ADR-0018） |
| krepi/0.1/F03/T11 | PLANNED | NOT RUN | 队列第 31 位；预留行，已处置 0 项；空闲时不占活动位、不记 BLOCKED（ADR-0018） |
| krepi/0.1/F04/T00 | PLANNED | NOT RUN | 队列第 58 位 |
| krepi/0.1/F04/T01 | PLANNED | NOT RUN | 队列第 69 位 |
| krepi/0.1/F04/T02 | PLANNED | NOT RUN | 队列第 60 位 |
| krepi/0.1/F04/T03 | PLANNED | NOT RUN | 队列第 63 位 |
| krepi/0.1/F04/T04 | PLANNED | NOT RUN | 队列第 74 位 |
| krepi/0.1/F04/T05 | PLANNED | NOT RUN | 队列第 66 位 |
| krepi/0.1/F04/T06 | PLANNED | NOT RUN | 队列第 68 位 |
| krepi/0.1/F04/T07 | PLANNED | NOT RUN | 队列第 75 位；锁定 kalyx 的标签提交（[ADR-0024](../../docs/decisions/0024-kalyx-refoundation.md)） |
| krepi/0.1/F04/T08 | PLANNED | NOT RUN | 队列第 20 位 |
| krepi/0.1/F04/T09 | PLANNED | NOT RUN | 队列第 78 位；调用图与栈上界工具待 OD-K08 |
| krepi/0.1/F04/T10 | PLANNED | NOT RUN | 队列第 71 位 |
| krepi/0.1/F05/T00 | PLANNED | NOT RUN | 队列第 72 位；OD-K04 已由 [ADR-0034](../../docs/decisions/0034-krepi-process-posix-linux-baseline.md) 决策 13 决定（0.2 的线程运行时建在 newlib 上），本任务不变 |
| krepi/0.1/F05/T01 | PLANNED | NOT RUN | 队列第 77 位；Pi 5 判据经 HIL |
| krepi/0.1/F05/T02 | PLANNED | NOT RUN | 队列第 76 位；Pi 5 判据经 HIL |
| krepi/0.1/F06/T00 | PLANNED | NOT RUN | 队列第 79 位 |
| krepi/0.1/F06/T01 | PLANNED | NOT RUN | 队列第 80 位；锁定 kalyx `v0.3.0`（KD-33 取 (b)），开工时尚无该标签即停在 D1 |
| krepi/0.1/V00/T00 | COMPLETE | PASS | D1–D6 均已勾选；krepi #10、#12–#17，main `b7c2b5d`；PR 与 main 的 formal 运行均为 VERIFIED；见 [关闭记录](../history/krepi/2026-11-07-v00-t00-close.md)、[开工记录](../history/krepi/2026-11-05-v00-t00-start.md) |
| krepi/0.1/V00/T04 | PLANNED | NOT RUN | 队列第 82 位 |
| krepi/0.1/V00/T05 | PLANNED | NOT RUN | 队列第 24 位；D6 承接 KD-41（[计划变更](../../plans/krepi-id-migration.md#金丝雀每周结果交-krepi01v00t052026-11-08)） |
| krepi/0.1/V00/T06 | PLANNED | NOT RUN | 队列第 21 位 |
| krepi/0.1/V00/T07 | PLANNED | NOT RUN | 队列第 22 位 |
| krepi/0.1/V00/T08 | PLANNED | NOT RUN | 队列第 32 位；预留行，已处置 0 项；空闲时不占活动位、不记 BLOCKED（ADR-0018） |
| krepi/0.1/V00/T09 | COMPLETE | PASS | D1–D6 均已勾选；krepi #18–#20，main `73b8aaa`；金丝雀第一次运行 42503814963 为 PASSED；见 [关闭记录](../history/krepi/2026-11-08-v00-t09-close.md)、[开工记录](../history/krepi/2026-11-07-v00-t09-start.md) |
| krepi/0.1/V00/T10 | PLANNED | NOT RUN | 队列第 81 位 |
| krepi/0.1/V00/T11 | PLANNED | NOT RUN | 队列第 55 位 |
| krepi/0.1/V01/T00 | PLANNED | NOT RUN | 队列第 27 位 |
| krepi/0.1/V01/T01 | PLANNED | NOT RUN | 队列第 29 位 |
| krepi/0.1/V02/T00 | PLANNED | NOT RUN | 队列第 34 位 |
| krepi/0.1/V02/T01 | PLANNED | NOT RUN | 队列第 36 位 |
| krepi/0.1/V02/T02 | PLANNED | NOT RUN | 队列第 39 位；差分随机测试试点，是否推广由 0.2 决定 |
| krepi/0.1/V02/T03 | PLANNED | NOT RUN | 队列第 37 位；须在 `krepi/0.1/V03/T01`、`krepi/0.1/V05/T00`、`krepi/0.1/V06/T00`、`krepi/0.1/V07/T00` 开工之前完成计划复核 |
| krepi/0.1/V03/T00 | PLANNED | NOT RUN | 队列第 40 位 |
| krepi/0.1/V03/T01 | PLANNED | NOT RUN | 队列第 42 位 |
| krepi/0.1/V04/T00 | PLANNED | NOT RUN | 队列第 43 位 |
| krepi/0.1/V04/T01 | PLANNED | NOT RUN | 队列第 45 位 |
| krepi/0.1/V05/T00 | PLANNED | NOT RUN | 队列第 46 位 |
| krepi/0.1/V05/T01 | PLANNED | NOT RUN | 队列第 52 位 |
| krepi/0.1/V06/T00 | PLANNED | NOT RUN | 队列第 48 位 |
| krepi/0.1/V06/T01 | PLANNED | NOT RUN | 队列第 53 位 |
| krepi/0.1/V06/T02 | PLANNED | NOT RUN | 队列第 56 位 |
| krepi/0.1/V07/T00 | PLANNED | NOT RUN | 队列第 50 位 |
| krepi/0.1/V07/T01 | PLANNED | NOT RUN | 队列第 54 位 |
| krepi/0.1/V08/T00 | PLANNED | NOT RUN | 队列第 57 位 |
| krepi/0.1/V08/T01 | PLANNED | NOT RUN | 队列第 70 位 |
| krepi/0.1/V09/T00 | PLANNED | NOT RUN | 队列第 59 位 |
| krepi/0.1/V09/T01 | PLANNED | NOT RUN | 队列第 61 位 |
| krepi/0.1/V10/T00 | PLANNED | NOT RUN | 队列第 62 位 |
| krepi/0.1/V10/T01 | PLANNED | NOT RUN | 队列第 64 位 |
| krepi/0.1/V11/T00 | PLANNED | NOT RUN | 队列第 65 位 |
| krepi/0.1/V11/T01 | PLANNED | NOT RUN | 队列第 67 位 |

## 版本检查点

任务集、检查点门与标签规则见 [0.1 阶段计划](../../plans/krepi-0.1.md#版本检查点)；各任务的进度只看上文的任务状态行。检查点门满足并打标签后，标签列写标签与它指向的提交，收据列链接 casxi-build 的检查点记录。

| 版本（标签） | 标签 | 收据 |
| --- | --- | --- |
| `v0.1.0-dev.1` | 未打 | — |
| `v0.1.0-dev.2` | 未打 | — |
| `v0.1.0-dev.3` | 未打 | — |
| `v0.1.0-dev.4` | 未打 | — |
| `v0.1.0` | 未打 | — |

## 下一步

按 [推进队列](../../plans/krepi-0.1.md#推进队列) 投影；活动位是队列中前 3 个可执行条目（TS-17）。

1. `krepi/0.1/F00/T06`（活动，进行中）：批 2 已合并（krepi #23 → `558a730`），勾选 D1；批 3 为 D4 第 2–5 点、D5 第 2、3 点，按 KD-69 定稿 TIMEOUT 判别，并含经计划变更并入的 KD-70、KD-71，完整线在已批准 head 上验收；预算 M，≤4 PR，用 2 个；探测 PR 不计。
2. `krepi/0.1/F00/T08`（第 12 位，依赖 `krepi/0.1/F00/T06`，未满足，不占活动位）：负责人临时指令，同日补登；三仓与组织的 Actions 设置收紧（KD-26 的设置部分）；预算 S。
3. `krepi/0.1/F02/T00`（活动，进行中）：D2、D3 已勾选（批 2：krepi #25 → `ae3debf`）；批 3 为 cache/TLB 原语 P1–P4 与 C7–C10、`cache_range`、其余移植记录与关闭（D1、D4–D6）；预算 M，≤4 PR，用 2 个。
4. `krepi/0.1/F01/T02`（活动，进行中）：D1–D4 已勾选，[ADR-0034](../../docs/decisions/0034-krepi-process-posix-linux-baseline.md) 已合入，OD-K04、OD-K21、OD-K22 由它作出结论；批 4 为 D5：1 个 krepi PR，把 `docs/architecture.md` Open design questions 的第一条移出，在 17 处写入 ADR 定下的规则；预算 S，krepi 1 个 PR，用 0 个（casxi-build 的 PR 不计）。
5. `krepi/0.1/F01/T03`（第 15 位，可执行，不在活动位）：先写开工记录；存储架构与设备信任模型 ADR；预算 S，krepi 1 个 PR（casxi-build 的 PR 不计）。

## 待负责人决定

下列事项需要负责人决定；涉及的任务在决定前停在对应判据（TS-07 第 8 项；决策任务在 ADR 判据上等负责人决定时仍为 IN PROGRESS、占住活动位，不记 BLOCKED，见 [krepi 交付计划](../../plans/krepi.md#任务行与执行)“条文对应”），agent 不调查替代方案。决定记入 ADR 或计划变更后，从本表删除该行并在历史记录中注明。OD-K01（CI runner 与分支保护）与 OD-K07（许可证）已由 [ADR-0018](../../docs/decisions/0018-krepi-0.1-plan-change.md) 作出结论，删除情况见 [计划变更记录](../history/krepi/2026-11-03-plan-change.md)；OD-K12、OD-K13、OD-K14 分别已由 [ADR-0020](../../docs/decisions/0020-krepi-threat-model-integrity.md)、[ADR-0021](../../docs/decisions/0021-krepi-object-abi-vm-execution.md)、[ADR-0022](../../docs/decisions/0022-krepi-extraction-blockers.md) 作出结论，删除情况见 [F01 决策记录](../history/krepi/2026-11-05-f01-decisions.md)；OD-K15 已由 [ADR-0023](../../docs/decisions/0023-krepi-proof-gate.md) 作出结论，删除情况见 [计划变更记录](../history/krepi/2026-11-05-proof-gate-plan-change.md)；OD-K16 由负责人 2026-11-06 决定取 (b)，删除情况见 `krepi/0.1/V00/T00` [开工记录](../history/krepi/2026-11-05-v00-t00-start.md#开工后的决定2026-11-06)；OD-K06、OD-K09、OD-K10 已由 [ADR-0024](../../docs/decisions/0024-kalyx-refoundation.md) 作出结论，删除情况见 [随附变更](../../plans/krepi-id-migration.md#2026-11-06-随-kalyx-立项的随附变更)；OD-K03（R04、R05 器件选型的时间与硬件仓库的建立）已由 [ADR-0031](../../docs/decisions/0031-kyma-kyto-hardware-line.md) 作出结论：硬件线现在启动，电气 kyma 与结构 kyto 立项，两仓在 ADR-0031 合入之后于 `casxi-lab` 建立（private），不设排期目标；R04 收据仍用开发显示与登记型号的 USB 键盘，产品屏与键盘驱动只在 0.2 实例化时样件已在实验台上才进 0.2，否则进 0.3「产品屏与键盘驱动」；`krepi/0.1/F01/T04` 前移到 `krepi/0.1/V00/T05` 之后，删除情况见 [随附的计划变更](../../plans/krepi-id-migration.md#随硬件线启动的计划变更2026-11-08)；OD-K17–OD-K20 由负责人 2026-11-08 登记时即作出决定（comparator 的回退、`bv_tac` 与原生判定公理、`krepi/0.1/F00/T04` 的建库与采购授权、决策任务等待 ADR 时的状态），不进本表，内容与落点见 [计划变更记录](../history/krepi/2026-11-08-plan-change.md#待负责人决定的变化)；OD-K04、OD-K21、OD-K22 已由 [ADR-0034](../../docs/decisions/0034-krepi-process-posix-linux-baseline.md) 作出结论（`krepi/0.1/F01/T02` 的 D3），删除情况见 [F01/T02 决策记录](../history/krepi/2026-11-09-f01-t02-decisions.md)。

| 编号 | 待决定事项 | 涉及任务 | 决定前的处理 |
| --- | --- | --- | --- |
| OD-K02 | 构建系统与固定工具链版本（原 OD-06）：是否引入 Nix、Docker 等新构建系统；rustc、Clang、lld 与 QEMU 固定的版本 | `krepi/0.1/F00/T01` | 用开工时使用的版本固定，沿用 Cargo 与 `cargo xtask`，不引入新构建系统；清单按宿主分列（CI 为 linux-aarch64，本地为 darwin-arm64）；负责人决定的版本与之不同时以计划变更调整。形式化工具的版本不在本项，见 `krepi/0.1/V00/T00` |
| OD-K05 | Linear：恢复同步，还是在跟踪约定里明确停用 | — | 不向 Linear 写入 krepi 编号，状态只以本页为准 |
| OD-K08 | EL1 调用图与栈上界工具的选型与固定方式；最迟在 `krepi/0.1/F04/T04`（队列第 74 位）开工之前决定 | `krepi/0.1/F04/T09` | `krepi/0.1/F04/T09` 先做 D4、D5（QEMU 与 Pi 5 的应急栈探针），在 D1 停止，D2、D3 不开工；栈最坏界仍为 0.2「证明门的预算、复用与进展登记」的 OPEN |
| OD-K11 | 拆仓复核：krepi 是否、何时、按什么边界拆成多个仓库。触发条件见 [仓库内部布局与拆仓触发](../../plans/krepi.md#仓库内部布局与拆仓触发)：交付目标全集 0.4「平台 ABI/SDK v1 稳定契约」；第三方移植准备入库；用户态快速线超过 20 min，或 Actions 缓存逼近 10 GB；出现外部的 SDK 消费者或独立的贡献者。第 5 条“OD-C01 决定拆出共享形式化工具仓”不再触发（OD-C01 取照抄，[ADR-0028](../../docs/decisions/0028-kalyx-0.2-instantiation.md)） | — | 保持单仓（ADR-0019）：内核工作区、`verification/` 与用户态工作区三块，两个工作区各有 `Cargo.lock`，依赖方向由 `cargo xtask check` 检查；任一触发条件成立时登记发现，在最近的阶段边界复核，结论写成新的 ADR；内核与它的规格、证明不拆 |

## 发现登记

执行中发现、不在当前任务冻结清单内的问题登记在此（TS-08），当前任务不处理；归属任务开工时把相关条目纳入开工记录或拒绝。

| 编号 | 日期 | 发现 | 建议归属 |
| --- | --- | --- | --- |
| KD-01 | 2026-11-04 | krepi `docs/formal-verification.md`@`786f3f4` :191–204 的 trusted boundary 表没有侧信道一行，与 ADR-0018 的 12 类可信基（含“侧信道（明确排除）”）不一致；`krepi/0.1/F01/T00` 开工时发现 | `krepi/0.1/V00/T10` |
| KD-02 | 2026-11-04 | krepi `docs/conventions/porting.md:27` 把 legacy `src/services`（含 A/B 恢复 `src/services/recovery`）整体列为 Ported，目标全集 0.3「安全生命周期」（`plans/krepi-target-scope.md:315`）写旧树的 A/B 恢复只作参考 | 首次从 legacy `src/services` 搬运的任务（`krepi/0.1/F04/T01`） |
| KD-03 | 2026-11-04 | F01 节导言（`plans/krepi-0.1.md:239`）把 DR23 归给 `krepi/0.1/F01/T00` 与 `krepi/0.1/F01/T03`，`krepi/0.1/F01/T03` 的任务行（:247）没有点名 DR23 | `krepi/0.1/F01/T03` 开工记录 |
| KD-04 | 2026-11-04 | krepi `docs/architecture.md:65–66` 写固件把设备树放在 `0x200000`，与 DR08 的更正（`plans/krepi-target-scope.md:151`：DTB 地址由固件经寄存器传入）矛盾 | `krepi/0.1/F02/T02` |
| KD-07 | 2026-11-04 | `krepi/0.1/F03/T09` D1（`plans/krepi-0.1.md:280`）把“内核栈与阻塞调用的表示”放进 memory 域的 address-space 契约，krepi `docs/domains/README.md:22–23` 的 memory 域范围不含内核栈与执行模型 | `krepi/0.1/F03/T09` 开工记录 |
| KD-10 | 2026-11-04 | 共用判据 CT（`plans/krepi-0.1.md:131`）把 legacy 向量来源写作“文件 @ `legacy/2026-11-03`”；写进公开 krepi `contract.md` 时须改写为 `prototype@<完整 SHA>` 加路径（[krepi 交付计划](../../plans/krepi.md) “文档语言与角度”） | 各契约任务，首个为 `krepi/0.1/F02/T04` |
| KD-11 | 2026-11-04 | legacy 记录了 DR34 之外的提取障碍：循环内提前返回、stop 邮箱的原始指针操作（Aeneas 拒绝），以及 `Option::and_then`、`filter`、`PartialEq::eq` 与 slice `Iter::position` 留下的未知公理（[记录](../history/system/2026-10-17-qualified-group-stop-tools.md)）；它们不在 `krepi/0.1/F01/T06` 冻结清单的来源内 | 引入未覆盖写法的实现行按共用判据 XG 的“新代码形状”新增用例（`krepi/0.1/V00/T00` 开工记录已对照：循环内提前返回与 `Option::filter` 覆盖，`PartialEq::eq` 部分覆盖，其余未覆盖）；需要列入规范时走计划变更 |
| KD-13 | 2026-11-04 | `smp.md` 的“内核自身映射只写空项”、krepi `docs/architecture.md:160` 的“W^X 覆盖每个别名”与覆盖全部 RAM 的内核直接映射（`krepi/0.1/F02/T01` D4，`plans/krepi-0.1.md:264`）之间有张力：直接映射中的代码页别名怎样满足前两条没有写定 | `krepi/0.1/F02/T04`（页表契约），需要时交负责人决定 |
| KD-18 | 2026-11-05 | `docs/architecture/kernel-formal-verification.md:90` 仍写执行模型“由 `krepi/0.1/F01/T01` 的 ADR 决定”，`:160` 的顺序证明环境前提写“按 `krepi/0.1/F01/T01` 选定的执行模型”，都没有写出 ADR-0021 选定的 (a) | 下一次改动该页的 casxi-build 变更 |
| KD-21 | 2026-11-05 | 内核形式化契约（`docs/architecture/kernel-formal-verification.md:118`）要求锁序在开通共享访问之前固定，开通跨核共享的是 0.2「SMP 内核与合并镜像」（`plans/krepi-target-scope.md:287`），而 0.2「证明：SMP 原语与并发后端」（`:295`）只比较锁的数目与粒度；目标全集与计划都没有条目承接锁序（ADR-0021 决策 5） | 负责人决定：实例化 0.2 时归入其中一个条目 |
| KD-22 | 2026-11-05 | `docs/architecture/multicore.md:10` 写“初期可用短持锁共享就绪队列建立正确性”，目标全集 0.2「共享结构的主机有界交错检查」（`plans/krepi-target-scope.md:302`）把运行队列列为共享结构；按 ADR-0021 的 SC-2 与 `krepi/0.1/F03/T04` D1，运行队列每 CPU，跨核唤醒经所属 CPU 的共享待处理队列 | multicore 一页：下一次改动该页的 casxi-build 变更；`:302`：实例化 0.2 时复核 |
| KD-26 | 2026-11-05 | `krepi/0.1/F00/T02` 回读发现：三仓 `allowed_actions` 为 `all`、`sha_pinning_required` 为 false，组织的自托管 runner 策略对所有仓库开放（没有注册 runner）；krepi 的 CodeQL 默认设置是 `.github/workflows/` 之外的动态 workflow，不在 workflows 检查的覆盖范围内 | 设置部分（三仓的 `allowed_actions`、`sha_pinning_required` 与组织的自托管 runner 策略）：`krepi/0.1/F00/T08`（负责人 2026-11-08 的临时指令，同日补登）；自托管 runner 用量的检测与 CodeQL 动态 workflow 的例外：`krepi/0.1/F00/T06` 已纳入，关闭时处置（[开工记录](../history/krepi/2026-11-08-f00-t06-start.md)） |
| KD-27 | 2026-11-05 | kosmo 与 kalyx 的 `xtask/src/receipt.rs`（`krepi/0.1/F00/T02` 建立）手写 JSON 写出；按 2026-11-05 的决定（宿主工具用成熟 crate），宜改用 `serde_json`，与 krepi 一致 | kalyx：由 `kalyx/0.2/V00/T00` D5 处置（`receipt.rs` 改用照抄带入的 `serde_json`）；kosmo：由 `kosmo/0.1/F00/T04` D5 处置（`receipt.rs` 改用 `serde_json`，[随附变更](../../plans/krepi-id-migration.md#随-kosmo-长期规划的随附变更2026-11-09)） |
| KD-28 | 2026-11-05 | `krepi/0.1/V00/T00` 开工前的布局实验（Lean v4.35.0）：ADR-0023 决策 3 对布局 (a) 的“陈述文件就是 comparator 的挑战模块”与 G-25 的“布局 (a) 为陈述侧文件”不成立，comparator 要求 `theorem_names` 在挑战导出中是定理常量（lean4@v4.35.0 `src/lake/Lake/Check/Compare.lean:71–82`），陈述文件只有命题定义；可行的做法是门按 `statements.json` 生成挑战模块，每个已证陈述一行（[开工记录](../history/krepi/2026-11-05-v00-t00-start.md)）。另：G-08 中 comparator 退出码 1 的两条约定在 `krepi/0.1/V00/T00` 只经共用分类函数测，调用点要到 comparator 接入时才有，G-25 的测试列不含它们 | `krepi/0.1/V00/T05` 开工记录：G-25 按此读，comparator 调用点接入 G-08 的分类 |
| KD-29 | 2026-11-05 | Lean v4.35.0 的 Lake 在 Lean 以 1 退出且已报告 error 时不再打印 `Lean exited with code 1`（lean4@v4.35.0 `src/lake/Lake/Build/Actions.lean:84–93`）；ADR-0023 G-37 的日志限定规则写“Lean 以 1 退出”，在 v4.35.0 的日志上要换读法；计划态的 `sorry` 警告原文用反引号（``declaration uses `sorry` ``） | `krepi/0.1/V00/T06` 开工记录 |
| KD-31 | 2026-11-06 | ADR-0023 第 2.2 节 `lean.rs` 一行写照抄 `cas:lean.rs:262–350`（`check_file`、`parse_axioms`），第 2.3 节的照抄表只列 `:315–350`（`parse_axioms`）；`krepi/0.1/V00/T00` D1 引用第 2.3 节，开工记录按它冻结，`check_file` 与 `audit` 参照 CAS 重写（TS-01） | 下一次改写 ADR-0023 第 2 节的计划变更统一措辞；任务行与开工记录不变 |
| KD-32 | 2026-11-06 | KD-12 要求为 `provable-subset.md` 的拒绝写法 R1–R7 “及其替代写法”建资格用例；ADR-0023 决策 2 与 G-19 只采纳 R1–R7 中保留用例没有覆盖的写法，`krepi/0.1/V00/T00` 不建替代写法的用例（[开工记录](../history/krepi/2026-11-05-v00-t00-start.md)），没有任务行承接；共用判据 XG 只为 `krepi/0.1/F01/T06` 清单里没有的代码形状新增用例 | 负责人决定是否经计划变更排入 |
| KD-33 | 2026-11-06 | 随 kalyx 立项（[ADR-0024](../../docs/decisions/0024-kalyx-refoundation.md)），`krepi/0.1/F04/T07` 锁定 kalyx `v0.1.0`；kalyx 0.1 的 R02 切片只走精确计算、禁用 libm，没有 f64 路径，`krepi/0.1/F06/T01` D5 的 FMADD 与 FSQRT 确认（目标全集 IF-21 第 5 项）在该提交上无从执行。负责人 2026-11-06 选 (b)：`krepi/0.1/F06/T01` 改锁 kalyx `v0.3.0`，D1、D4、D5 按此改写，见 [随附变更](../../plans/krepi-id-migration.md#2026-11-06-随-kalyx-立项的随附变更) | 负责人（随 ADR-0024 审阅），在 `krepi/0.1/F06/T01` 开工之前；已决定，取 (b) |
| KD-34 | 2026-11-06 | krepi `docs/conventions/provable-subset.md:115–118`（@`c880c4c`）写 R1 的提取“generates no Lean”；资格用例 `r1-function-item-value` 在固定工具链与 CAS 的旧工具链（Charon 0.1.281、Aeneas `d119a47`）上都是 Aeneas 以 1 退出、仍写出部分 `Funs.lean`，其中 `any_active` 的函数体为 `sorry`（[批 3 记录](../history/krepi/2026-11-06-v00-t00-batch3.md)） | 负责人决定是否经计划变更改写该项（ADR-0022 决策 1；`krepi/0.1/F01/T06` 已结案，TS-05） |
| KD-35 | 2026-11-06 | krepi `docs/conventions/provable-subset.md:243–264`（@`c880c4c`）把 `Result::map_err` 列为 R4 中接收闭包的组合子（:245–246）并以它为示例（:258–264），Outcome 写 R4“Translated with unproved external declarations”（:249）；Aeneas 库在 `d119a47` 与 `4acbb6d` 都已定义 `map_err`（`backends/lean/Aeneas/Std/Core/CoreResult.lean`），资格用例 `r4-closure-callback` 完整翻译、没有外部项；Outcome 所举的 `Option::filter` 仍是外部声明（[批 3 记录](../history/krepi/2026-11-06-v00-t00-batch3.md)） | 同 KD-34 |
| KD-36 | 2026-11-06 | krepi `docs/conventions/provable-subset.md:297–304`（@`c880c4c`）写 R5“Rejected by Aeneas”，而资格用例 `r5-stop-path-borrow-join` 的缩减形状在固定工具链上完整翻译并通过类型检查，在旧工具链（Charon 0.1.281、Aeneas `d119a47`）上同样完整翻译（只做了提取）；该文自己注明缩减形状不一定单独失败，这个用例不能复现停止路径上的拒绝（[批 3 记录](../history/krepi/2026-11-06-v00-t00-batch3.md)）。另：该文 R5 一节（:366–368，@`b7c2b5d`）把 CAS 资格用例 `moving-if-join` 写作被拒，它在固定工具链上已完整翻译并通过构建（[关闭记录](../history/krepi/2026-11-07-v00-t00-close.md)） | 同 KD-34；能复现拒绝的用例按共用判据 XG 在引入该形状的实现行新增 |
| KD-37 | 2026-11-07 | krepi `verification/toolchain.json` 与 `verification/tooling/`（移植的 Aeneas 补丁）不在开工记录 D4 定义的陈述侧，guard 也没有针对它们的规则：只改这两处、不动 `verification/` 的 Lake 工程文件的 PR（例如换 Aeneas 提交或补丁而 Lean 与 Mathlib 不变）不需要 `spec` 标签与审查编号，而这类改动会改变生成代码与审计结果（[批 4 记录](../history/krepi/2026-11-07-v00-t00-batch4.md)） | 负责人决定是否经计划变更把它们并入陈述侧或加 guard 规则（现状与审查要求已由 `krepi/0.1/V00/T09` 写入 krepi `docs/formal-upgrade.md`，见 [关闭记录](../history/krepi/2026-11-08-v00-t09-close.md)） |
| KD-38 | 2026-11-07 | Aeneas@`4acbb6d` 的 Lean 库声明 15 条公理，其中 6 条是原生判定公理：5 个 `bv_mod_size` 引理各 1 条（`bv_tac` 经化简集合用到这些引理），库内 1 个测试（`StepArraySpec` 的 `const_array_spec`）1 条；目标证明用到 `bv_tac` 或这些引理时，基础轮的审计拒绝，直到 `tcb.json` 决定怎样分类库中的原生判定（[批 4 记录](../history/krepi/2026-11-07-v00-t00-batch4.md)） | 负责人 2026-11-08 决定（OD-K18）：0.1 的目标证明可以用 `bv_tac` 与这些引理；第一个用到它们的目标在登记 PR 中把这 6 条写进 `tcb.json`（带 `spec` 标签，按 [ADR-0023](../../docs/decisions/0023-krepi-proof-gate.md) G-47 审查），`krepi/0.1/V00/T10` D1 只冻结它们的分类（[计划变更](../../plans/krepi-id-migration.md#01-计划变更2026-11-08)） |
| KD-39 | 2026-11-07 | `lake comparator`（Lean v4.35.0）在托管 `ubuntu-24.04-arm` runner 上的镜像中不能运行：它用 `bwrap` 沙箱，参数为 `--ro-bind / /` 后再 `--tmpfs /run/user` 等（lean4@v4.35.0 `src/lake/Lake/CLI/Check.lean:170–177`）。Docker 默认设置下不能建用户命名空间；放开 seccomp 与 AppArmor 后写 uid 映射被拒；runner 上把 `kernel.apparmor_restrict_unprivileged_userns` 设为 0 后，命名空间建成，但镜像没有 `/run/user` 这个挂载点，`--ro-bind / /` 之后的根只读，建不出来；门的容器设置（默认 seccomp 与 AppArmor）在 sysctl 改为 0 后仍建不成命名空间。推断：在 runner 的 sysctl 为 0、comparator 的容器放开 seccomp 与 AppArmor 的前提下，给它加 `--tmpfs /run/user`（Docker 会建出挂载点，不必改镜像）可过这一步，`--proc /proc` 可能还需要 `--security-opt systempaths=unconfined`，都只放开 comparator 的容器（[批 6 记录](../history/krepi/2026-11-07-v00-t00-batch6.md)） | 负责人 2026-11-07 决定（D5）：交 `krepi/0.1/V00/T05` D1 验证并接入（与 KD-28 一并）；回退由负责人 2026-11-08 决定（OD-K17）：自 `krepi/0.1/V00/T05` 起先按上述推断接入（只对 comparator 的容器放开 seccomp 与 AppArmor，加 `--tmpfs /run/user`，runner 的 `kernel.apparmor_restrict_unprivileged_userns` 设为 0），仍不成时用 `--solution-from-export` 把构建与判定分开（[计划变更](../../plans/krepi-id-migration.md#01-计划变更2026-11-08)） |
| KD-40 | 2026-11-07 | krepi 没有 `spec`、`proof`、`ai-proof` 标签（`gh label list -R casxi-lab/krepi`：默认标签、`accessibility` 与 `formal-measure`）；guard 已有的规则（krepi `xtask/src/formal/guard.rs`@`b7c2b5d` :77–111）与 `krepi/0.1/V00/T09` D6 的两条新规则按这些标签判定，建立标签是远端操作（TS-11），没有任务行承接（[开工记录](../history/krepi/2026-11-07-v00-t09-start.md)） | 首个使用者 `krepi/0.1/V01/T00`（ADR-0023 G-33）开工时由负责人授权建立 |
| KD-41 | 2026-11-07 | `krepi/0.1/V00/T09` D5 的金丝雀在该任务关闭后每周运行；[证明驱动开发规范](../../docs/governance/proof-development.md#常设重验豁免与金丝雀) 的“金丝雀”一条只写破坏时登记发现，没有任务行或规则写明由谁查看每周结果（[开工记录](../history/krepi/2026-11-07-v00-t09-start.md)） | 负责人 2026-11-08 决定：交 `krepi/0.1/V00/T05` D6（[计划变更](../../plans/krepi-id-migration.md#金丝雀每周结果交-krepi01v00t052026-11-08)），由该任务的开工记录纳入 |
| KD-42 | 2026-11-08 | 各仓库的 `.githooks/commit-msg`（本仓库与 krepi、kosmo、kalyx，照抄 kosmo 的 kamp、krino、kyklo，以及将照抄 kamp 的 kyma、kyto）用 `${#header}` 计标题长度：在 dash（Ubuntu 的 `/bin/sh`）或 C locale 下这是字节数，而 krepi、kosmo、kalyx、kamp、krino、kyklo 的 `cargo xtask check` 的 commits 步骤按 Unicode 字符计。含非 ASCII 字符、恰为 72 个字符的标题（`docs: ` 加 66 个 `ξ`，138 字节）在 C locale 下被钩子以“138 characters”拒绝，检查却放行（[建仓记录](../history/maintenance/2026-11-08-kamp-krino-kyklo-repositories.md#未决事项)） | 下一个改动提交钩子的任务，九个仓库的钩子一起改（kyma、kyto 照抄 kamp 的钩子，建仓时不单独修，[ADR-0031](../../docs/decisions/0031-kyma-kyto-hardware-line.md) 决策 4） |
| KD-43 | 2026-11-08 | krepi 的金丝雀 workflow（`.github/workflows/formal-canary.yml`）与镜像构建、发布 workflow 把上游文本（镜像构建日志中 Aeneas、Charon 与编译器的输出，下载的 `lean --version`，git 与 curl 的输出）原样写入作业日志；其中以 `::` 开头的行会被 runner 当作 workflow 命令，可伪造注解或以 `::stop-commands::` 停止命令解析。金丝雀作业与 PR 的镜像构建作业只读、没有密钥；发布作业有 `packages: write`，并在打印构建日志之后的一步以 `github.token` 登录 ghcr.io 推送镜像，影响主要是注解与日志的可信度（推断）；只在 xtask 的记录中转义不能堵住，需要在打印上游文本的每一步外加 `::stop-commands::<令牌>` 或过滤日志（[关闭记录](../history/krepi/2026-11-08-v00-t09-close.md)） | 负责人决定：经计划变更交给下一个改动镜像配方的任务（届时本来就要发布新镜像），或另立 S 级任务行；`krepi/0.1/F00/T06` 开工时拒绝（TS-08，[开工记录](../history/krepi/2026-11-08-f00-t06-start.md)） |
| KD-44 | 2026-11-08 | krepi `docs/formal-verification.md`@`73b8aaa` :1552–1555（CI job 一节）仍写 “While the qualification rejects the cases kept from the CAS project, every run of the job fails, and the summary shows whether exactly those units are rejected.”；krepi #17（`b979c3b`）修订 27 例期望时只改了 Status 与 Qualification 两节，而 #17 的 PR 运行 42431316436（head `b979c3b`）与合并后的 main 运行 42433016374（`b7c2b5d`）的收据都为 `VERIFIED`（[V00/T00 关闭记录](../history/krepi/2026-11-07-v00-t00-close.md)），此后 #18–#20 的 formal 作业也都通过，这句不再成立；`krepi/0.1/V00/T00` 已结案（TS-05），#18–#20（`krepi/0.1/V00/T09`，已结案）也未改这句，其中 #20 改过 CI job 一节。由 kalyx 0.2 实例化会话的送审稿指出 | 下一个改动该页 CI job 一节的 krepi 任务，至迟 `krepi/0.1/V00/T05`：其 D6 写“改写 CI 一节（:98–100）”，行号取自 krepi 早期版本，指 Commands 一节的 CI 段（@`73b8aaa` :622–626），开工记录须写明把 CI job 一节的这一句纳入 D6；改法为删去这一句，保留其前一句 |
| KD-46 | 2026-11-08 | `plans/krepi.md:168`（封存运行镜像一行）与已结案的 `krepi/0.1/V00/T00` D5（`plans/krepi-0.1.md:378`，TS-05 不改）写镜像“自带 `leanchecker`、`lake comparator` 与外部 checker”；krepi@`73b8aaa` 镜像中的 Lean 工具链只有 lean、lake 与 `leanchecker`（`verification/image/Dockerfile:79`；`lake comparator` 是 lake 的子命令，随 lake 在镜像中），没有外部 checker，`krepi/0.1/V00/T00` 的记录也没有处置这一项；外部 checker 由 `krepi/0.1/V00/T04` 的开工记录在 nanoda、lean4lean 等中选定（任务行 `plans/krepi-0.1.md:386` D6；`plans/krepi.md:229`），任务行没有要求它进镜像；`lake comparator` 在托管 runner 的镜像容器中不能运行，见 KD-39。由 kalyx 0.2 实例化会话的送审稿指出 | `krepi/0.1/V00/T04` 开工记录（选定外部 checker 时写定运行位置，并改写 `plans/krepi.md:168`）；comparator 部分随 KD-39 |
| KD-47 | 2026-11-08 | `krepi/0.1/F00/T06` D3（`plans/krepi-0.1.md:228`）要求墙钟超过上限的 80% 时“摘要标出触发检查第 9 行”；[触发检查](../../docs/governance/proof-development.md#触发检查) 第 9 行只写完整门的合成墙钟超过 3,600 s 的 80% 或分片超出 `krepi/0.1/V00/T07` 冻结的界限，快速线的阻塞作业（20 min）与完整线的非形式化作业（3,600 s）超过 80% 时没有对应的行；OD-K11 触发条件 3（`plans/krepi.md:35`）关于时长只写“用户态快速线超过 20 min”。`krepi/0.1/F00/T06` 按负责人 2026-11-08 确认的读法以中性措辞标出，与第 9 行的对应只写在 casxi-build（[开工记录](../history/krepi/2026-11-08-f00-t06-start.md)） | 下一次计划变更：负责人决定在触发检查末尾追加一行承接非形式化作业的 80%，或改写 D3 的这一句 |
| KD-48 | 2026-11-08 | krepi、kosmo、kalyx 的 CodeQL 默认设置在 x64 的 `ubuntu-latest` 上运行（`code-scanning/default-setup`：`runner_type: standard`，`runner_label` 为空），除每周定时外还在每次 PR 推送与 main 推送上运行；11 月 1–8 日的账单中 krepi 的 Linux x64 194 min、kalyx 150 min、kosmo 13 min 都来自它，而计划写 krepi 用标准 arm64 runner `ubuntu-24.04-arm`（`plans/krepi.md:10`、`plans/krepi-0.1.md:105`）；它是 `.github/workflows/` 之外的动态 workflow，不受 workflows 检查约束，改到 arm64 是否被支持未核实（[开工记录](../history/krepi/2026-11-08-f00-t06-start.md)） | 负责人决定：改 CodeQL 默认设置的 runner，或在计划中写明例外；`krepi/0.1/F00/T08` 不改 CodeQL 的配置 |
| KD-49 | 2026-11-08 | 公开仓库在标准托管 runner 上的分钟与公开包的存储不计费（推断；账单中三个公开仓库的 net 为 0 与之一致，但额度内的私有仓库同样为 0）。组织为 GHEC，50 GB 的计费存储额度由私有仓库（kamp、krino、kyklo，以后的 `casxi-lab/krepi-hil`）消耗，而 `krepi/0.1/F00/T06` D5 按任务行只汇总三个公开仓库，“制品加 Packages 相对 50 GB”对它们只是规模参照；私有仓库的用量没有任务汇总，公开的汇总制品也不能写它们（`plans/krepi.md:13`）（[开工记录](../history/krepi/2026-11-08-f00-t06-start.md)） | 负责人决定：是否另行汇总私有仓库（需要能读组织账单的凭据，结果只写进 casxi-build），或在计划中写明口径 |
| KD-50 | 2026-11-08 | `krepi/0.1/F02/T01` D1（`plans/krepi-0.1.md:264`）写 legacy “`src/arch/aarch64/paging.rs`（334 行）”，而 legacy 的 paging 模块有 4 个文件共 1,055 行：`paging.rs`（334 行）以 `mod block;`、`mod protection;`、`mod tests;` 声明 `paging/block.rs`（55 行）、`paging/protection.rs`（95 行）与 `paging/tests.rs`（571 行）；`krepi/0.1/F02/T04` D3（:261）所说 “`paging.rs` 的 21 项”测试全在 `paging/tests.rs`，`paging.rs` 本身没有测试（[F02/T00 开工记录](../history/krepi/2026-11-08-f02-t00-start.md)） | `krepi/0.1/F02/T04` 开工记录把向量来源写作 `paging/tests.rs`；`krepi/0.1/F02/T01` 开工记录按 4 个文件列搬运清单；读法不允许时走计划变更 |
| KD-51 | 2026-11-08 | legacy 中 `krepi/0.1/F02/T00` 不搬、后续任务需要而其任务行没有点名的文件：(1) `src/board/qemu/memory.rs`（178 行，经 FDT 发现内存）与 `src/board/cached.rs`（59 行，开启 MMU 与缓存）依赖 `krepi/0.1/F02/T01` 的区域，`cached.rs` 与 `src/mmu/code.rs` 分别用 `src/arch/aarch64/cache.rs` 的 `invalidate_at_reset`（:91–157）与 `line_sizes`（:13–16），而 `krepi/0.1/F02/T01` D1（`plans/krepi-0.1.md:264`）只列 `src/fdt`、`src/memory`、`src/mmu`、`src/boot_memory` 与 `paging.rs`；(2) Pi 5 入口与 QEMU 夹具用的 `src/arch/aarch64/boot_el1.S`（89 行），GIC-400 的 `gic.rs` 与 `gic/`（696 行）、`physical_timer.rs`（141 行），以及 `pi5-kernel` 与通用 virt 物理入口共用的 `src/board/physical_irq.rs`（346 行）、`src/board/uncached.rs`（31 行），而 `krepi/0.1/F02/T02` D1（:264）只写 “legacy `src/board/pi5` 等 Pi 5 代码”（[F02/T00 开工记录](../history/krepi/2026-11-08-f02-t00-start.md)） | `krepi/0.1/F02/T01` 与 `krepi/0.1/F02/T02` 的开工记录把这些文件列入各自的搬运清单；读法不允许时走计划变更 |
| KD-52 | 2026-11-08 | legacy `src/arch/aarch64` 中没有任务行点名的模块：`local.rs`（98 行，以 `TPIDR_EL1` 绑定的 CPU 局部记录）与 `transaction.rs`（54 行，屏蔽 IRQ 的前台事务适配，依赖重设计区域 `src/smp` 的事务类型），以及区域外的 `src/cpu_local.rs`（106 行）；`krepi/0.1/F02/T00` 不搬（[开工记录](../history/krepi/2026-11-08-f02-t00-start.md)） | 首个需要 CPU 局部记录的任务（`krepi/0.1/F03/T04` 的 per-CPU 取址与 IRQ 屏蔽适配层，`plans/krepi-target-scope.md:295`；或 `krepi/0.1/F03/T06`）的开工记录按 krepi `docs/conventions/porting.md:49–51` 分类 |
| KD-53 | 2026-11-08 | krepi 约定要求 krepi 提供的每个机制由恰好一份功能文档描述、功能文档随首个提供该功能的变更写出、`src/` 下的源文件带 `//! Feature:` 行，搬运在同一变更中补上标注（krepi `docs/conventions/documentation.md:3–5`、:21–24、:101–105，`porting.md:123–124`，@`73b8aaa`）；2026-11-08 的计划变更只给 `krepi/0.1/F02/T00` 加了一份功能文档（[对照](../../plans/krepi-id-migration.md#krepi01f02t00-开工时的计划变更2026-11-08)），0.1 其后提供功能的实现行（按队列首个为第 28 位的 `krepi/0.1/F02/T01`，其后如 `krepi/0.1/F02/T02`、`krepi/0.1/F03/T00`、`krepi/0.1/F04/T01`）的任务行仍没有功能文档，所搬 legacy 代码也带 legacy 的功能标注 | 负责人在 `krepi/0.1/F02/T01` 开工之前以计划变更写明 0.1 中由哪些任务写哪些功能文档（例如加一条共用判据），或改写 krepi 约定中功能文档的起点 |
| KD-54 | 2026-11-08 | krepi `docs/conventions/documentation.md:265–285`（@`73b8aaa`）规定 OPEN 表的 Obligation 为函数键或 `kernel/` 下的路径，又要求异常入口、返回与上下文切换的每条保存、恢复与清理规则各占一行；同一汇编文件的多条规则需要互不相同的条目（生成器拒绝重复，`xtask/src/formal/inventory.rs:346–348`），约定没有写这种条目的形式。`krepi/0.1/F02/T00` 写作 `<汇编文件>#<规则标签>`（生成器只核对 `#` 之前的文件部分，:300–302），不改该定义（[开工记录](../history/krepi/2026-11-08-f02-t00-start.md)） | 下一个逐条登记这类规则的任务 `krepi/0.1/F03/T09`（第 19 位）的开工记录纳入，在该条写明条目形式；`krepi/0.1/F03/T05`、`krepi/0.1/F03/T06` 沿用 |
| KD-55 | 2026-11-08 | 清点要求内核工作区的每个生产函数都在某个目标或 `open.json` 中（krepi `xtask/src/formal/inventory.rs:379–384`），而目标全集「证明：启动、板级汇编与 unsafe 站点」（`plans/krepi-target-scope.md:298`）只写“内核启动与初始化代码”，0.1 计划的 OPEN 登记（`plans/krepi-0.1.md:116`、共用判据 OP、:565）只列汇编、`unsafe`、MMIO 与保存恢复规则，字面上都不含 `boot` 组件中不属汇编、不含 `unsafe` 的运行期代码（异常派发、故障记录、控制台、GICv2 与计时器）。负责人 2026-11-08 决定 `krepi/0.1/F02/T00` 把 :298 读作覆盖该组件中 cache/TLB 之外的全部 Rust 代码，以路径行登记（[开工记录](../history/krepi/2026-11-08-f02-t00-start.md#开工时的决定2026-11-08)第 5 项） | 0.2 实例化时改写 :298 的范围与来源列；其后的实现行（首个为 `krepi/0.1/F02/T02`）遇到同类代码时在开工记录中对照本条 |
| KD-56 | 2026-11-08 | krepi `docs/architecture.md`@`73b8aaa` :392–394 写 “Which processes may add the right, and how it is withdrawn, belong to the integrity policy for `exec`, an [open design question]”；这项已由 ADR-0020 决策 7 决定，规则在 krepi `docs/security.md`@`73b8aaa` :355–374，krepi `docs/architecture.md` 的 Open design questions（:516–524）中已没有这一条；`krepi/0.1/F01/T02` 开工时发现（[开工记录](../history/krepi/2026-11-08-f01-t02-start.md)） | `krepi/0.1/F01/T02` 之外、下一个改动该页 Address spaces and VM objects 一节的 krepi 任务（`krepi/0.1/F01/T02` D5 只移出它的一条并写它的 ADR 的规则，TS-08） |
| KD-58 | 2026-11-08 | 2026-10-15 的决定记录（`progress/history/system/2026-10-15-glibc-linux-layer-decisions.md:7`）共九项选择，目标全集只承接五个接口（`plans/krepi-target-scope.md:333`、`:350`）；其余四项（robust 互斥沿用 glibc 库级回退；每线程核集的 CPU 亲和性设置、查询，计两项；提供原生实时调度策略）只由 DR30（`:188`）笼统覆盖；2026-10-13 的决定“初始原生 profile 暂不提供优先级继承互斥，`PTHREAD_PRIO_INHERIT` 显式返回 `ENOTSUP`”（`progress/history/system/2026-10-13-glibc-native-configuration.md:32`）同样没有承接（`:285` 只写“私有与共享 futex 与 PI 策略”）；没有写明这些选择在重新立项后是否仍然有效 | 负责人决定：实例化 0.2「线程、等待、上调与用户拷贝」「线程化运行时、熵与挂钟」或 0.4「glibc 与动态装载」时写进条目，或明确作废；`krepi/0.1/F01/T02` 的 D1、D2 只把它们列为输入 |
| KD-59 | 2026-11-08 | F01 节导言（`plans/krepi-0.1.md:235`）与退出条件（`:237`）要求每份决策 ADR 在同一提交更新目标全集与覆盖矩阵；`krepi/0.1/F01/T02` 的任务行（`:245`）没有这一判据，同节 `krepi/0.1/F01/T00`、`krepi/0.1/F01/T01`、`krepi/0.1/F01/T03`、`krepi/0.1/F01/T04`、`krepi/0.1/F01/T05` 的行都有（`krepi/0.1/F01/T06` 的行同样没有，已结案，TS-05）；按 TS-01 以任务行为准，护栏 1 对改变范围的 ADR 另行适用 | 下一次计划变更；`krepi/0.1/F01/T02` 以 ADR PR 的随附改动办理（其[开工记录](../history/krepi/2026-11-08-f01-t02-start.md)“ADR 提交”） |
| KD-60 | 2026-11-08 | [旧编号对照](../../plans/krepi-id-migration.md)“旧待决定事项对照”中 `:319`（OD-08 一行）写“基线选型与冻结清单由 krepi/0.1/F01/T02 交付”，`:330`（OD-19 一行）写“基线选型由该任务 D3 的 ADR 记录，清单由 D5 经负责人批准”；拆分后清单由 `krepi/0.1/F01/T07` 交付并经其 D2 由负责人批准，`krepi/0.1/F01/T02` 的 D5 是 krepi 架构页的改写；“里程碑对照”的 `:40` 与“任务对照”的 `:146` 已在拆分时（`341ef44`）改写，这两行（`a61bdbe`）没有改 | 下一次改动旧编号对照的计划变更 |
| KD-61 | 2026-11-08 | krepi `docs/domains/README.md`@`73b8aaa` 的域表（:22–34）中，futex 式等待归 ipc-waits（:25），用户 fault handler、异步上调与线程中断没有归属：boot-platform（:22）只有异常向量与故障符号化，objects-capabilities（:24）只有进程与线程的生存期，runtime-sdk（:30）只有线程、TLS 与浮点环境；`krepi/0.1/F01/T02` D5 不改该页 | 此后第一个开工时改动该页的 krepi 任务（`krepi/0.1/F02/T00` 的开工记录已冻结，不承接），至迟实例化 0.2「线程、等待、上调与用户拷贝」时 |
| KD-62 | 2026-11-08 | `docs/architecture/cas-system-codesign.md:45` 写“是否采用 futex 风格的地址等待或受权等待对象，在实现契约时决定”；`krepi/0.1/F01/T02` 的 ADR 合并时复核：futex 身份已由 [ADR-0034](../../docs/decisions/0034-krepi-process-posix-linux-baseline.md) 决策 4 写定，原生等待取 futex 式的地址等待，私有键为地址空间、VM 区域的槽与代次及区内偏移，共享键为 VM 对象及对象内偏移，区域 release 完成时以固定错误完成其上的等待；同段“超时、虚假唤醒、取消、地址解除映射/复用和进程死亡均有明确语义”与之一致，只有这一句要改 | 下一次改动该页的 casxi-build 变更：这一句改为按 ADR-0034 决策 4 |
| KD-63 | 2026-11-08 | krepi `cargo xtask check` 的 `test` 步骤被杀掉时（release 线失败或收到停止信号），只结束该步骤的进程组，测试在自建进程组中启动的进程留下：check 自身测试的 `sleep` 至多 600 s（`xtask/src/check/lanes.rs:373`@`e88909c`），`cargo xtask formal run` 的测试至多 86,400 s（`xtask/src/formal/process.rs:471`、`:481`，`run.rs:927`、`:1262`，`outcome.rs:393`、`:402`），`formal vectors` 的至多 100 s（`vectors.rs:729`）；CI 的 runner 用后即弃，不受影响，本机经 `heavy.sh` 运行时这些进程占住槽位直到结束。krepi #21 只在 `docs/conventions/testing.md` 的 Determinism and time 写明，缩短这些 `sleep` 不在 `krepi/0.1/F00/T06` 的冻结清单内（[批 1 记录](../history/krepi/2026-11-08-f00-t06-batch1.md)） | 负责人决定：下一个改动 `xtask/src/check/` 或 `xtask/src/formal/` 测试的 krepi 任务缩短其 `sleep`，或另立 S 级任务行 |
| KD-64 | 2026-11-08 | Charon 在被提取包中运行 `cargo build` 而不带 `--release`（Charon 6cc2b5f `charon/src/bin/charon/main.rs:251–256`），提取用的是 dev profile；krepi `verification/extraction.toml:20–22`@`e88909c` 却写提取取 “the features and `cfg` settings of its release profile”，而 `kernel/Cargo.toml` 的 release profile 只设 `overflow-checks = true`。提取与镜像的 `debug_assertions` 因此不同：`debug_assert!` 只在提取所见的构建中检查，`cfg!(debug_assertions)` 在两者中取值不同；子集步骤拒绝所列文件中的 `#[cfg(debug_assertions)]`（krepi `docs/conventions/provable-subset.md:979–985`@`e88909c`），看不到 `debug_assert!`，`cfg!` 只由审查把关（:1021–1023）。与 crate 布局无关，在 [ADR-0032](../../docs/decisions/0032-krepi-kernel-crate-layout.md) 的调研中发现（`artifacts/krepi/crate-layout/candidate-ar/wf-impact.md` 第 10 节、`wf-critique.md` 第 3 节） | `krepi/0.1/V00/T06`（实现内核目标的提取）：开工记录写定提取所用的 profile 与该段文字的读法；要改门的参数时按 TS-07 交负责人决定 |
| KD-65 | 2026-11-08 | krepi 的 docs 步骤只核对相对链接与 `cargo xtask` 命令的提及（`xtask/src/docs.rs:24–31`@`e88909c`），功能文档 front matter、移植记录与代码片段中过时的 crate 路径都能通过；`formal check` 也不直接报过时的 OPEN 行（`xtask/src/formal/inventory.rs:300–302` 只查路径是否在 `kernel/` 之内），只在被移动的函数失去覆盖时间接报出；`formal check` 不属于 `cargo xtask check`（`CONTRIBUTING.md:121–124`），现行 CI 也不运行它，`krepi/0.1/V00/T05` D2 起在 PR 的快速作业中运行。实测：A-r 探针在 53 行过时路径下 `cargo xtask check` 通过（`artifacts/krepi/crate-layout/candidate-ar/logs/3d-run2.log`，[ADR-0032](../../docs/decisions/0032-krepi-kernel-crate-layout.md) 背景第 4 条） | 负责人 2026-11-08 决定暂时接受现状，不另立任务行：移动 crate 或模块的 PR（如 `krepi/0.1/F02/T02` 把控制台移入 arch）在本机经 `heavy.sh` 运行 `cargo xtask formal check` 与 `cargo xtask qemu-boot`，并以 `git grep` 核对旧路径为 0 行（ADR-0032 决策 14） |
| KD-67 | 2026-11-09 | `krepi/0.1/F01/T02` 的主机链接面探测（[批 2 记录](../history/krepi/2026-11-09-f01-t02-batch2.md)）中，Lean 4.34.1 的 `libleanrt.a` 引用 libuv 的 65 个符号；发布包随带的 `libuv.a` 是 Linux 构建，引用 `epoll_*`、`eventfd` 与 `inotify_*`，前两者原生层按 2026-10-15 的决定不提供。目标全集没有交付 libuv 的条目，0.2「并行作业，Python 与 Lean 首样例」（`plans/krepi-target-scope.md:292`）只写 Lean 版本的负责人 ADR | 实例化目标全集 0.2「并行作业，Python 与 Lean 首样例」（`:292`）时写进条目，或在该条目 Lean 版本的负责人 ADR 中写明 libuv 的来源、构建方式与平台后端 |
| KD-68 | 2026-11-09 | 同一探测中，`libleanrt.a` 引用 GMP 的 39 个符号（`__gmpz_*`，发布包随带 `libgmp.a`）；目标全集没有交付 GMP 的条目（`plans/krepi-target-scope.md:292` 同 KD-67） | 同 KD-67：实例化 0.2「并行作业，Python 与 Lean 首样例」时写进条目，或在 Lean 版本的负责人 ADR 中写明 GMP 的来源与许可 |
| KD-69 | 2026-11-09 | krepi 的 `check.yml`、`full.yml`、`nightly.yml` 与 `weekly.yml` 以 `timeout --kill-after` 给主命令设比作业 `timeout-minutes` 早约 2 min 的期限；作业卡在主命令中时，命令以 124 退出，作业结论为 failure，按 `krepi/0.1/F00/T06` 开工记录的初始规则（作业时长达到 `timeout-minutes` 且结论不是 success）判不出 TIMEOUT。探测 PR #24 只取到作业级的超时（[批 2 记录](../history/krepi/2026-11-09-f00-t06-batch2.md)） | `krepi/0.1/F00/T06` 批 3（D3 第 1 点的判别写定） |
| KD-72 | 2026-11-09 | kosmo 的长期规划（[ADR-0033](../../docs/decisions/0033-kosmo-long-term-plan.md)）之后，krepi 仓库的公开文字仍把 GUI、显示与输入栈写在 krepi，把 kosmo 写成 UI 与外壳：`docs/domains/README.md:34`@`e88909c` 的 application-services 域含 “GUI, display and input stacks, networking and TLS, CPython, Lean and Lake, desktop frameworks”，`:67` 写 “reusable UI components and the graphical shell, which belong to kosmo”；`docs/architecture.md:18` 的 EL0 服务清单写 “job service, display and input services, device drivers”，`:520` 的待决问题写 “the GUI, display and input stack with its rendering path, and the”；`README.md:134` 写 “The user interface and graphical shell”，`AGENTS.md:4` 写 “reusable UI and the graphical shell to kosmo”；kosmo 一侧登记为 [kosmo 发现登记](kosmo-0.1.md#发现登记) 的 UD-25 | `docs/architecture.md:520` 一条：`krepi/0.1/F01/T04` D6（按其 ADR 改写，D6 的范围不变）；其余由下一个开工时改动这几页的 krepi 任务在开工记录中纳入或拒绝（进行中的 `krepi/0.1/F02/T00` 的批 2 改动 `README.md`、`AGENTS.md` 与 `docs/architecture.md`，不纳入本条，TS-06）：application-services 域不再含 GUI、显示与输入栈与桌面框架，EL0 服务清单写显示与输入设备服务，kosmo 的称呼改为 desktop environment and GUI framework |
| KD-73 | 2026-11-09 | krepi `kernel/arch/src/gic.rs`@`ae3debf` 的 `Gic::init` 按没有安全扩展的 GICv2 写：把 INTID 0–31（SGI 与 PPI）放在 group 0 并打开 group 0，只经 `GICD_ICENABLER0` 关闭 SGI 与 PPI，SPI 的使能与各中断的 active 状态保留复位时的值。QEMU virt（`secure=off`）满足这一假设；Pi 5 的 GIC-400 上 EL1 是非安全态，`GICD_IGROUPR0` 为 RAZ/WI，非安全的 `GICD_CTLR`、`GICC_CTLR` 第 0 位打开的是 group 1（[批 2 记录](../history/krepi/2026-11-09-f02-t00-batch2.md)） | `krepi/0.1/F02/T02`（D1 的 GIC-400 一项，开工记录纳入或拒绝：核对固件把所用中断放在 group 1，或改写 `init`，并决定是否清除 SPI 与 active 状态） |
| KD-74 | 2026-11-09 | `krepi/0.1/F02/T00` 开工记录附录 D 的 X4 写“异常不嵌套”，而派发中的同步异常（BRK、abort、未定义指令、FP 陷入）不受 DAIF 屏蔽，经向量 4 嵌套；krepi 契约（`docs/domains/boot-platform/boot/contract.md`@`ae3debf` 的 `mask` 规则）已收窄为 SError、IRQ、FIQ 与由 D 屏蔽的调试异常，并写明派发返回后重新屏蔽 | 负责人决定：0.2「证明：上下文、用户拷贝与私有 VM」的规格任务按契约的 `mask` 规则取读法；开工记录是快照，不改 |
| KD-NEW-1 | 2026-11-09 | `docs/architecture/standard-library-support.md:73`（Linux syscall 与二进制兼容一行：“真实实现 syscall 编号、参数布局、返回/错误、进程/线程/信号、内存映射、文件、futex/事件等待及基线所需系统接口”）与 `:99`（未修改的 Linux Go 程序“需要真实 mmap、线程/信号、futex、事件轮询、socket 等 Linux 语义”）没有写明这些 Linux 语义由谁实现；按 [ADR-0034](../../docs/decisions/0034-krepi-process-posix-linux-baseline.md) 决策 3，它们由 Linux 进程内的兼容运行时在原生调用与服务之上实现，内核只承载同步上调，措辞要与之对应；`:73` 的验证落点仍写 `system/M10/T05` 清单与 `system/M10/T02`、`system/M10/T07`、`system/M10/T08`（同 KD-NEW-2、KD-NEW-3）（`krepi/0.1/F01/T02` 的 ADR 合并时登记，[决策记录](../history/krepi/2026-11-09-f01-t02-decisions.md)） | 下一次改动该页的 casxi-build 变更，至迟实例化目标全集 0.5「Linux 兼容」时 |
| KD-NEW-2 | 2026-11-09 | `docs/architecture/interfaces.md:32`（IF-22 一行的验证落点“system/M10/T05 基线与冻结清单”）与 `:63`（“完整兼容环境选型”一行：“标准版本、实现及 ABI 组合待冻结”，验证落点“IF-22 / system/M10/T05 冻结清单上的矩阵”）仍把基线与冻结清单归 `system/M10/T05`；基线选型已由 [ADR-0034](../../docs/decisions/0034-krepi-process-posix-linux-baseline.md) 决策 8–12 记录，进程模型、POSIX 层与 Linux 兼容方式由决策 1–3 写定，冻结清单在 `krepi/0.1/F01/T07`（`krepi/0.1/F01/T02` 的 ADR 合并时登记，[决策记录](../history/krepi/2026-11-09-f01-t02-decisions.md)） | 下一次改动该页的 casxi-build 变更；`krepi/0.1/F01/T07` 开工时在开工记录中纳入或拒绝 |
| KD-NEW-3 | 2026-11-09 | `docs/architecture/interfaces.md:72`（“syscall 数字/装载格式/调度量子”一行）写“后续 Linux ABI 与动态 ELF 契约分别维护”，验证落点为 `system/M10/T02` 的契约；Linux 调用的识别与分派已由 [ADR-0034](../../docs/decisions/0034-krepi-process-posix-linux-baseline.md) 决策 3、6 写定（Linux 进程中登记区间外的 SVC 作为同步上调交给兼容运行时，区间内按原生规则分派，`svc #0` 进原生表），落点要指向 ADR-0034 与目标全集 0.5「Linux 兼容」（`krepi/0.1/F01/T02` 的 ADR 合并时登记，[决策记录](../history/krepi/2026-11-09-f01-t02-decisions.md)） | 下一次改动该页的 casxi-build 变更，至迟实例化 0.5「Linux 兼容」时 |
| KD-NEW-4 | 2026-11-09 | `docs/architecture/microkernel.md:95` 写“Linux 兼容服务将预期的进程/文件/网络命名空间映射到授权资源，内核只承载必要的 ABI 入口、进程/信号等机制”；按 [ADR-0034](../../docs/decisions/0034-krepi-process-posix-linux-baseline.md) 决策 3、14，Linux 兼容是每个 Linux 进程内的兼容运行时，不是一个兼容服务，命名空间经文件服务映射，内核只承载同步上调，0.5 不为 Linux 调用新增内核入口（`krepi/0.1/F01/T02` 的 ADR 合并时登记，[决策记录](../history/krepi/2026-11-09-f01-t02-decisions.md)） | 下一次改动该页的 casxi-build 变更 |
| KD-NEW-5 | 2026-11-09 | `docs/architecture/microkernel.md:121` 写“用户异常终止所属工作进程并发故障通知”；按 [ADR-0034](../../docs/decisions/0034-krepi-process-posix-linux-baseline.md) 决策 5，0.2 起登记了上调区的线程先收到用户 fault handler 的上调，没有登记、没有空槽或入口无效时才终止进程并写故障记录（0.1 没有处理函数，这一句对 0.1 成立）（`krepi/0.1/F01/T02` 的 ADR 合并时登记，[决策记录](../history/krepi/2026-11-09-f01-t02-decisions.md)） | 下一次改动该页的 casxi-build 变更，至迟实例化 0.2「线程、等待、上调与用户拷贝」时 |
| KD-NEW-6 | 2026-11-09 | 目标全集 IF-21 第 2 项（`plans/krepi-target-scope.md:122`）与 krepi `docs/architecture.md`@`ae3debf` :478–479 写“每个新进程和线程以默认 FPCR 启动”，而 POSIX.1-2024 要求 `pthread_create` 的新线程继承创建线程的浮点环境、`fork` 的子进程是调用进程的副本；[ADR-0034](../../docs/decisions/0034-krepi-process-posix-linux-baseline.md) 决策 1 把这一项读作内核建立时的初始状态，继承由 EL0 在创建时设置，exec 后的新映像取默认；krepi 一侧由 `krepi/0.1/F01/T02` D5 的第 9 处按此写入（`krepi/0.1/F01/T02` 的 ADR 合并时登记，[决策记录](../history/krepi/2026-11-09-f01-t02-decisions.md)） | 负责人确认这一读法（目标全集不改）；不同意时交下一次计划变更改写 IF-21 第 2 项，`krepi/0.1/F01/T02` D5 第 9 处随之改写 |
