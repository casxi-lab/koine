# 进度总览

[工作区](WORKSPACE.md) · [记录规则](../docs/governance/tracking.md) · [路线图定义](../plans/roadmap.md) · [最终能力](../docs/product/capabilities.md)

## 已启动项目

| Project | 工作状态 | 当前权威记录 |
| --- | --- | --- |
| casξ · krepi | IN PROGRESS | [krepi 0.1 状态](projects/krepi-0.1.md)；任务定义见 [0.1 阶段计划](../plans/krepi-0.1.md)，总则见 [krepi 交付计划](../plans/krepi.md)；本地记录，Linear 尚未登记（OD-K05） |
| casξ · kalyx | IN PROGRESS | [kalyx 0.2 状态](projects/kalyx-0.2.md)；任务定义见 [0.2 阶段计划](../plans/kalyx-0.2.md)，总则见 [kalyx 交付计划](../plans/kalyx.md)；0.1 已以标签 `v0.1.0` 关闭，见 [kalyx 0.1 状态](projects/kalyx-0.1.md)；本地记录，Linear 尚未登记 |
| casξ · kosmo | IN PROGRESS | [kosmo 0.1 状态](projects/kosmo-0.1.md)；任务定义见 [0.1 阶段计划](../plans/kosmo-0.1.md)，总则见 [kosmo 交付计划](../plans/kosmo.md)，0.2–1.0 见 [目标全集](../plans/kosmo-target-scope.md)；2026-11-08 立项（[ADR-0030](../docs/decisions/0030-kosmo-project.md)），2026-11-08 定为 krepi 的桌面环境与桌面应用 GUI 开发框架，2026-11-09 由 [ADR-0033](../docs/decisions/0033-kosmo-long-term-plan.md) 记录并定下版本结构、重新实例化 0.1（0.1 共 36 个任务，检查点 `v0.1.0-dev.1` 与 `v0.1.0`）；本地记录，Linear 尚未登记 |
| casξ · kyto | IN PROGRESS | [kyto 0.1 状态](projects/kyto-0.1.md)；任务定义见 [0.1 阶段计划](../plans/kyto-0.1.md)，总则见 [kyto 交付计划](../plans/kyto.md)，0.2–1.1 见 [目标全集](../plans/kyto-target-scope.md)；2026-11-08 立项（[ADR-0031](../docs/decisions/0031-kyma-kyto-hardware-line.md)），2026-11-10 并入 kyma 的电气设计并加入 HIL（[ADR-0036](../docs/decisions/0036-kyma-into-kyto-and-hil.md)），0.1 已重新实例化（3 个里程碑、9 个任务，「HIL 首版」排在推进队列最前，见 [重新实例化记录](history/kyto/2026-11-10-reinstantiation.md)），2026-11-11 随 [ADR-0039](../docs/decisions/0039-kyto-form-families-and-cm5-platform.md)（横握与翻盖两个形态族，整机为 CM5 加 kyto 自研载板）增为 12 个任务（[计划变更记录](history/kyto/2026-11-11-form-platform-plan-change.md)），同日插入「HIL 输入注入与显示采集」的第一段后为 4 个里程碑、14 个任务（[H01 的计划变更记录](history/kyto/2026-11-11-h01-first-segment-plan-change.md)）；同日由 [ADR-0041](../docs/decisions/0041-kyto-long-term-plan.md) 定下 0.2–1.1 的版本结构（横握领先一版，翻盖的发布修订在 1.1）与 1.0 之后的登记，目标全集按条目与子功能代码改写，0.1 的任务、队列与判据不变（[长期规划记录](history/kyto/2026-11-11-long-term-plan.md)）；仓库 2026-11-08 建立，2026-11-10 转公开；本地记录，Linear 尚未登记 |
| casξ · koine | IN PROGRESS | [koine 0.1 状态](projects/koine-0.1.md)；任务定义见 [0.1 阶段计划](../plans/koine-0.1.md)，总则见 [koine 交付计划](../plans/koine.md)，0.2 起见 [目标全集](../plans/koine-target-scope.md)；2026-11-17 立项（[ADR-0054](../docs/decisions/0054-koine-project.md)），仓库 `casxi-lab/koine`（原 casxi-build，casxi-atlas 在其 `atlas/`）；本地记录，Linear 尚未登记 |

casxi · System 于 2026-11-03 冻结，重新立项为 krepi（[ADR-0017](../docs/decisions/0017-krepi-refoundation.md)）。冻结时的状态与证据入口见 [System 状态归档](../archive/progress/archive/system.md)，任务定义见 [System 计划归档](../archive/plans/archive/system.md)，旧编号的去向见 [krepi 旧编号对照](../plans/krepi-id-migration.md)；归档中的结论只说明旧树，不计为 krepi 的验收。

casxi · CAS 于 2026-11-05 冻结，CAS 在 kalyx 从地基重建（[ADR-0024](../docs/decisions/0024-kalyx-refoundation.md)）。冻结时的状态与证据入口见 [CAS 状态归档](../archive/progress/archive/cas.md) 与 [0.5 阶段状态归档](../archive/progress/archive/cas-0.5.md)，任务定义见 [CAS 计划归档](../archive/plans/archive/cas.md)，cas/… 编号的去向见 [CAS 迁移表](../archive/plans/cas-id-migration.md#2026-11-05-冻结与-kalyx-重建)；归档中的结论只说明冻结树，不计为 kalyx 的验收。

casξ · kyma 于 2026-11-10 并入 kyto 并归档（[ADR-0036](../docs/decisions/0036-kyma-into-kyto-and-hil.md)）。归档时的状态见 [kyma 0.1 状态归档](../archive/progress/archive/kyma-0.1.md)，任务定义见 [kyma 计划归档](../archive/plans/archive/kyma.md)；kyma/… 编号作废，三个决策任务在 kyto 0.1 重新实例化，对照见 [重新实例化记录](history/kyto/2026-11-10-reinstantiation.md)；`casxi-lab/kyma` 在 GitHub 上只读，见 [归档记录](history/maintenance/2026-11-10-kyma-archive.md)。

build 是协调仓库，没有为本次整理新建独立 Linear Project。其他组件在实际工作开始时建项目；计划出现名称不表示已经创建。kosmo 与 kalyx 按 ADR-0017 初始化仓库，kamp、krino 与 kyklo 按 [ADR-0029](../docs/decisions/0029-kamp-krino-kyklo-repositories.md) 建仓，三者没有计划与进度页。kalyx 自 ADR-0024 起、kosmo 自 ADR-0030 起有自己的计划与状态页（见上表）；硬件 kyto（电气、结构与 HIL）按 ADR-0031 立项、按 ADR-0036 并入 kyma，计划与状态页见上表；kosmo 0.1 只在主机上，交付 R04 例 1 的主机部分与 kosmo 显示服务器的主机骨架，kosmo 一侧的设备部分在 kosmo 目标全集的 0.4；krepi 中使用 kosmo 的 R04 交互闭环仍写在 [krepi 目标全集](../plans/krepi-target-scope.md) 的 0.2，R04 例 2 已移出 R04、例 3 只验机制（[0.2 前复核的已定输入](../plans/krepi-target-scope.md#02-前复核的已定输入负责人-2026-11-08)）。最终 CAP 的已交付范围需按组件验收，本文不将规划完成记为产品完成。

## 跨项目阶段

| 阶段 | 工作状态 | 验证结果 | 范围与证据入口 |
| --- | --- | --- | --- |
| R00 规划基线 | COMPLETE | PASS | 原文档/钩子/本地基线见 [历史](history/roadmap/R00-planning.md)；持续整理另记维护收据 |
| R01 裸机基础 | IN PROGRESS | QUALIFIED | 旧树结果：Pi 5 单核完整 RAM/cache-on 固定负载三次冷启动通过；数据限 bank 边界采样，PCIe/RP1/GPIO 和设备 IRQ 已通过，完整板级诊断未完成，原宿主时钟失败保留，见 [System 状态归档](../archive/progress/archive/system.md)。收尾在 krepi 0.1，须在 krepi 镜像上重新取得，见 [krepi 0.1 状态](projects/krepi-0.1.md) |
| R02 CAS 基础 | COMPLETE | PASS | 旧树结果：[CAS 主机数学基础与资源画像](../archive/progress/archive/cas.md) 已通过；范围为普通 Rust std 主机基础及合成规模负载，不含设备接入或完整 CAS。ADR-0024 起由 kalyx 0.1 在新地基上重新交付，R02 锁定标签 `v0.1.0`（→ `f9ca441`）已打；旧树结果不计为 kalyx 的证据，见 [kalyx 0.1 状态](projects/kalyx-0.1.md) |
| R03 串口计算器 | PLANNED | NOT RUN | System 侧收据由 krepi 0.1 取得；开始实际工作后登记联合证据 |
| R04 输入显示与交互 | PLANNED | NOT RUN | 例 2 已移出 R04，例 3 只验机制（[krepi 目标全集](../plans/krepi-target-scope.md#02-前复核的已定输入负责人-2026-11-08)）；kosmo 0.1 只在主机上交付例 1 的主机部分，设备部分在 kosmo 0.4，见 [kosmo 0.1 状态](projects/kosmo-0.1.md)；硬件侧：产品屏与键盘的比较与选型见 [kyto 0.1 状态](projects/kyto-0.1.md)，屏幕与键盘模块原型（横握在 kyto 0.2、翻盖在 kyto 0.3）另行记录、不是 R04 的关闭条件；System 侧收据在 krepi 0.2，开始实际工作后登记联合证据 |
| R05 供电与结构样机 | PLANNED | NOT RUN | 电气、PCB、试装与电源流程分别验收；电源选型、CAD 工具与形态草模见 [kyto 0.1 状态](projects/kyto-0.1.md)；电源原型与起步载板在 kyto 0.2，首版整机样机横握在 kyto 0.3、翻盖在 kyto 0.4（[kyto 目标全集](../plans/kyto-target-scope.md#各版本的目标内容)） |
| R06 可持续使用 | PLANNED | NOT RUN | 保存/更新/恢复、长期使用与整机联合验收；kyto 一侧在横握的设计验证（kyto 0.4） |

R00–R06 是首版整机路径，不能替代完整 CAP-01–23。历史整体 M 编号已经归 R；项目 Milestone 保持独立编号，见 [编号对照](../archive/plans/id-migration.md)。R 阶段与 krepi、kalyx、kosmo、kyto 版本阶段的对应见 [路线图](../plans/roadmap.md)。
