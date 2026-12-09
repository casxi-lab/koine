# 进度总览

[工作区](WORKSPACE.md) · [记录规则](../docs/governance/tracking.md) · [路线图定义](../plans/roadmap.md) · [最终能力](../docs/product/capabilities.md)

## 已启动项目

| Project | 工作状态 | 当前权威记录 |
| --- | --- | --- |
| casξ · krepi | IN PROGRESS | [krepi 0.1 状态](projects/krepi-0.1.md)；[0.1 阶段计划](../plans/krepi-0.1.md)、[krepi 交付计划](../plans/krepi.md)、[目标全集](../plans/krepi-target-scope.md)；立项见 [ADR-0017](../docs/decisions/0017-krepi-refoundation.md) 与 [重新立项记录](history/krepi/2026-11-03-refoundation.md) |
| casξ · kalyx | IN PROGRESS | [kalyx 0.2 状态](projects/kalyx-0.2.md)；[0.2 阶段计划](../plans/kalyx-0.2.md)、[kalyx 交付计划](../plans/kalyx.md)、[目标全集](../plans/kalyx-target-scope.md)；立项见 [ADR-0024](../docs/decisions/0024-kalyx-refoundation.md) 与 [立项记录](history/kalyx/2026-11-06-refoundation.md) |
| casξ · kosmo | IN PROGRESS | [kosmo 0.1 状态](projects/kosmo-0.1.md)；[0.1 阶段计划](../plans/kosmo-0.1.md)、[kosmo 交付计划](../plans/kosmo.md)、[目标全集](../plans/kosmo-target-scope.md)；立项见 [ADR-0030](../docs/decisions/0030-kosmo-project.md) 与 [立项记录](history/kosmo/2026-11-08-founding.md) |
| casξ · kyto | IN PROGRESS | [kyto 0.1 状态](projects/kyto-0.1.md)；[0.1 阶段计划](../plans/kyto-0.1.md)、[kyto 交付计划](../plans/kyto.md)、[目标全集](../plans/kyto-target-scope.md)；立项见 [ADR-0031](../docs/decisions/0031-kyma-kyto-hardware-line.md) 与 [立项记录](history/kyma/2026-11-08-founding.md) |
| casξ · krino | PLANNED | [krino 0.1 状态](projects/krino-0.1.md)；[0.1 阶段计划](../plans/krino-0.1.md)、[krino 交付计划](../plans/krino.md)、[目标全集](../plans/krino-target-scope.md)；立项见 [ADR-0087](../docs/decisions/0087-krino-project.md) 与 [立项记录](history/krino/2026-12-08-founding.md) |
| casξ · koine | IN PROGRESS | [koine 0.3 状态](projects/koine-0.3.md)；[0.3 阶段计划](../plans/koine-0.3.md)、[koine 交付计划](../plans/koine.md)、[目标全集](../plans/koine-target-scope.md)；立项见 [ADR-0054](../docs/decisions/0054-koine-project.md) 与 [立项记录](history/koine/2026-11-17-founding.md) |

casxi · System 于 2026-11-03 冻结，重新立项为 krepi（[ADR-0017](../docs/decisions/0017-krepi-refoundation.md)）。冻结时的状态与证据入口见 [System 状态归档](../archive/progress/archive/system.md)，任务定义见 [System 计划归档](../archive/plans/archive/system.md)，旧编号的去向见 [krepi 旧编号对照](../plans/krepi-id-migration.md)。

casxi · CAS 于 2026-11-05 冻结，CAS 在 kalyx 从地基重建（[ADR-0024](../docs/decisions/0024-kalyx-refoundation.md)）。冻结时的状态与证据入口见 [CAS 状态归档](../archive/progress/archive/cas.md) 与 [0.5 阶段状态归档](../archive/progress/archive/cas-0.5.md)，任务定义见 [CAS 计划归档](../archive/plans/archive/cas.md)，cas/… 编号的去向见 [CAS 迁移表](../archive/plans/cas-id-migration.md#2026-11-05-冻结与-kalyx-重建)。

casξ · kyma 于 2026-11-10 并入 kyto 并归档（[ADR-0036](../docs/decisions/0036-kyma-into-kyto-and-hil.md)）。归档时的状态见 [kyma 0.1 状态归档](../archive/progress/archive/kyma-0.1.md)，任务定义见 [kyma 计划归档](../archive/plans/archive/kyma.md)，kyma/… 编号的去向见 [重新实例化记录](history/kyto/2026-11-10-reinstantiation.md)，仓库的归档见 [归档记录](history/maintenance/2026-11-10-kyma-archive.md)。

build 是协调仓库。kamp 与 kyklo 按 [ADR-0029](../docs/decisions/0029-kamp-krino-kyklo-repositories.md) 建仓，二者没有计划与进度页；krino 同按 ADR-0029 建仓，2026-12-08 立项（[ADR-0087](../docs/decisions/0087-krino-project.md)），计划与状态见上表。krepi 中使用 kosmo 的 R04 交互闭环见 [krepi 目标全集](../plans/krepi-target-scope.md) 的 0.2 与 [0.2 前复核的已定输入](../plans/krepi-target-scope.md#02-前复核的已定输入负责人-2026-11-08)。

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
