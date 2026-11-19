# kyma 0.1 阶段：当前状态

> **已冻结（2026-11-10）。** 本页保留 kyma 0.1 归档时的状态值，不再更新；下文的“当前”“下一步”、活动位与硬件线的共用只描述冻结时的情况。冻结时三个任务都是 PLANNED、没有开工，样件登记、待负责人决定与发现登记都是“暂无”。归档依据见 [ADR-0036](../../../docs/decisions/0036-kyma-into-kyto-and-hil.md)；kyto 的当前状态（含样件登记）见 [kyto 0.1 状态](../../../progress/projects/kyto-0.1.md)，任务与推进队列见 [kyto 0.1 阶段计划](../../../plans/kyto-0.1.md)，规则见 [kyto 交付计划](../../../plans/kyto.md)，范围见 [kyto 目标全集](../../../plans/kyto-target-scope.md)，旧编号与新编号的对照见 [重新实例化记录](../../../progress/history/kyto/2026-11-10-reinstantiation.md)。`kyma/…` 编号作废，不复用，下文引用的 kyto 旧编号（`kyto/0.1/F00/…`）同样作废；ED 与 OD-E 编号没有使用过，停用；下文提到的 kyto 0.1 状态的 OD-M01 随重新实例化删除。

- 更新时间：2026-11-10（America/Los_Angeles）。
- 范围、依赖、完成判据与 [推进队列](../../plans/archive/kyma-0.1.md#推进队列) 见 [0.1 阶段计划](../../plans/archive/kyma-0.1.md)；项目总则、护栏子集与评审分级见 [kyma 交付计划](../../plans/archive/kyma.md)；0.1 之后的范围见 [目标全集](../../plans/archive/kyma-target-scope.md)。
- 规则：状态值的含义见 [跟踪约定](../../../docs/governance/tracking.md#工作状态与验证结果)，开工、停止与记录规则见 [任务边界与防扩张规则](../../../docs/governance/task-scoping.md)。状态行第 4 列不超过 300 个字符，只写判据勾选、批次、阻塞与链接，叙述放在历史记录。里程碑行的 IN PROGRESS 表示已有任务开工或结案、尚未全部完成。硬件线 1 条，kyma 与 kyto 共用，先 kyma 后 kyto；在 ADR 判据上等负责人决定的任务占活动位、不占线（见推进队列）。

负责人于 2026-11-08 决定启动硬件线，为电气 kyma 与结构 kyto 各立一个项目（[ADR-0031](../../../docs/decisions/0031-kyma-kyto-hardware-line.md)，过程见 [立项记录](../../../progress/history/kyma/2026-11-08-founding.md)）：两仓在 ADR-0031 合入之后于 `casxi-lab` 建立，先为 private，设计文件 CERN-OHL-P-2.0，脚本与工具 MIT；不设排期目标。kyma 0.1 只做产品屏与显示接口、键盘、电池充电与电源管理的比较与选型，不设计电路，不采购。`casxi-lab/kyma` 已于 2026-11-08 建立，初始提交 `43d1d4b`（[建仓记录](../../../progress/history/maintenance/2026-11-08-kyma-kyto-repositories.md)）；0.1 的任务都未开工。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kyma/0.1/F00 | PLANNED | NOT RUN | 产品屏、键盘与电源的比较与选型；3 个任务 |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kyma/0.1/F00/T00 | PLANNED | NOT RUN | 队列第 1 位；D5 等 `krepi/0.1/F01/T04` 的 ADR 与形态 ADR（`kyto/0.1/F00/T01` D4）合入 |
| kyma/0.1/F00/T01 | PLANNED | NOT RUN | 队列第 2 位；D5 等 `krepi/0.1/F01/T04` 的 ADR 与形态 ADR 合入 |
| kyma/0.1/F00/T02 | PLANNED | NOT RUN | 队列第 3 位；D5 等形态 ADR 合入，不等 `krepi/0.1/F01/T05` |

## 下一步

按 [推进队列](../../plans/archive/kyma-0.1.md#推进队列) 投影（TS-17）；活动位是队列中前 3 个可执行条目，硬件线先取 kyma 的。各项开工前先写开工记录；开工以 `casxi-lab/kyma` 建立、建仓记录合入为前提（推进队列 P1）。

1. `kyma/0.1/F00/T00`（活动，未开工）：首批为比较提案（D1–D4）；预算 M，≤2 PR，用 0 个。
2. `kyma/0.1/F00/T01`（活动，未开工）：首批为比较提案（D1–D4）；预算 M，≤2 PR，用 0 个。
3. `kyma/0.1/F00/T02`（活动，未开工）：首批为比较提案（D1–D4）；预算 M，≤2 PR，用 0 个。

## 样件登记

负责人授权的样件登记在此（[kyma 交付计划](../../plans/archive/kyma.md#任务行与执行)“样件”）：每行只写样件（型号）、依据的选型 ADR、数量、状态（已授权未下单、已下单、已到货、已开箱）与记录链接；每次下单、到货与开箱各写一份 `progress/history/kyma/` 记录，到货日期与核对结果只写在记录里。“样件已在实验台上”指该样件有到货与开箱的记录链接（ADR-0031 决策 9）。

暂无。

## 待负责人决定

下列事项需要负责人决定；涉及的任务在决定前停在对应判据（TS-07 第 8 项），agent 不调查替代方案。每项附推荐默认值与受影响的判据（[精简规则](../../plans/archive/kyma.md#精简规则)）；决定记入 ADR 或计划变更后，从本表删除该行并在历史记录中注明。编号从 OD-E01 起。立项时的问题都在 ADR-0031 合入之前由负责人回答（[立项记录](../../../progress/history/kyma/2026-11-08-founding.md#负责人的决定)），没有登记。

暂无。kyma 并入 kyto 的 ADR 草案登记在 [kyto 0.1 状态](../../../progress/projects/kyto-0.1.md#待负责人决定) 的 OD-M01。

## 发现登记

执行中发现、不在当前任务冻结清单内的问题登记在此（TS-08），当前任务不处理；归属任务开工时把相关条目纳入开工记录或拒绝。编号从 ED-01 起。

暂无。
