# krepi 交付计划

项目键 `krepi`，显示名 `casξ · krepi`，实现仓库 `casxi-lab/krepi`。krepi（κρηπίς，神庙台基）是 casξ 的操作系统：AArch64 上用 Rust 编写的微内核、QEMU virt 与 Raspberry Pi 5 的板级支持（Raspberry Pi Compute Module 5（CM5）从 0.2 起，见目标全集 0.2「CM5 板级支持」，[ADR-0039](../docs/decisions/0039-kyto-form-families-and-cm5-platform.md)）、EL0 驱动与服务、用户态库与 SDK，以及内核的形式化验证。负责人于 2026-11-03 决定重新立项（[ADR-0017](../docs/decisions/0017-krepi-refoundation.md)，过程见 [重新立项记录](../progress/history/krepi/2026-11-03-refoundation.md)）：原 System 计划整体冻结归档，代码在新仓库重建。同日的 0.1 计划变更（[ADR-0018](../docs/decisions/0018-krepi-0.1-plan-change.md)，过程见 [计划变更记录](../progress/history/krepi/2026-11-03-plan-change.md)）改为规格先行，扩大 0.1 的证明覆盖，把三个实现仓库公开，并把 CI 改到 GitHub 托管 runner。同日的 [ADR-0019](../docs/decisions/0019-krepi-layout-tiers-checkpoints.md)（过程见 [布局、分级与检查点记录](../progress/history/krepi/2026-11-03-layout-tiers-checkpoints.md)）确定 0.1 期间单仓可拆的内部布局、按角色的验证分级，以及 0.1 内的五个版本检查点。里程碑按版本阶段编号，每个阶段有自己的计划页与状态页；当前状态从 [0.1 阶段状态](../progress/projects/krepi-0.1.md) 进入。

## 阶段

| 阶段 | 主题 | 对应跨项目阶段 | 阶段门 | 配对与外部前提 | 计划与状态 |
| --- | --- | --- | --- | --- | --- |
| 0.1 | 地基、常驻系统与首个应用 | R01 收尾、R03 | R03 System 侧收据在发布 profile 镜像上取得，镜像按摘要绑定（冷启动不读串口进入常驻 root，主机/QEMU/Pi 5 逐字节一致）；main 上 CI 与 required 证明门为绿，阶段关闭的形式化运行为 fresh，校验阶梯与外部 checker 复查通过；Pi 5 夜间 HIL 回归为绿；声明逐项标注 v1 清单的操作号与异常入口，每个 OPEN 的承接阶段不晚于 0.2；全部里程碑的退出条件满足 | — | [0.1 阶段计划](krepi-0.1.md)、[0.1 阶段状态](../progress/projects/krepi-0.1.md) |
| 0.2 | 通用机制、多核与交互设备 | R04 | R04 System 侧收据；QEMU 4 vCPU 与 Pi 5 四核合并镜像冻结回归；Python 与 Lean 首个样例在 Pi 5 运行 | — | [目标全集](krepi-target-scope.md)，未实例化 |
| 0.3 | 可持续整机 | R05、R06 | R05/R06 System 侧收据，其中「整机验收」的整机收据，在 kyto 横握手持直板（简称横握）的整机样机（首版起为 CM5 加 kyto 自研载板，[ADR-0039](../docs/decisions/0039-kyto-form-families-and-cm5-platform.md)）上经登记的实验台取得，存储栈、更新与恢复等条目自己的收据可以先在 CM5 IO Board 上取得；首个发布声明（写明 SMP 与设备合并镜像，以及横握样机的镜像是否在范围内）；CAP-18、CAP-19、CAP-23 验收 | — | [目标全集](krepi-target-scope.md)，未实例化 |
| 0.4 | 开放平台 I：原生生态 | — | 原生 POSIX 矩阵全 PASS（在合并镜像上）；CAP-13、CAP-21 完整验收；整机流程 4（编程与证明） | — | [目标全集](krepi-target-scope.md)，未实例化 |
| 0.5 | 开放平台 II 与 1.0 门 | — | Linux 矩阵全 PASS；CAP-14–17、CAP-20 的 System 侧验收；1.0 联合验收与四条整机流程 | — | [目标全集](krepi-target-scope.md)，未实例化 |

0.2–0.5 只写进目标全集，内容取自 2026-11-03 计划复核报告第 4 节的里程碑明细，报告的阶段号整体减 0.1（报告的 0.3 即此处 0.2，依此类推）；0.1 计划变更另在 0.2 新增了 6 个条目，承接 0.1 登记的 OPEN 与调研规则。这些阶段不分配编号，阶段开始时按 [目标全集与里程碑实例化](#目标全集与里程碑实例化) 建立里程碑。
