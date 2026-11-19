# System 交付计划

> **已冻结（2026-11-03）。** 本计划随 [ADR-0017](../../../docs/decisions/0017-krepi-refoundation.md) 整体冻结，不再新增或修改任务定义，下文的推进队列也不再执行；“唯一来源”等说法只描述冻结前的情况。System 重新立项为 krepi，现行规则见 [krepi 交付计划](../../../plans/krepi.md)，当前任务与推进队列见 [krepi 0.1 计划](../../../plans/krepi-0.1.md)，旧编号的去向见 [krepi 旧编号对照](../../../plans/krepi-id-migration.md)。随重新立项取消的有 system/M20/T05–T08、ADR-0013 决策 6 的生态审计暂停，以及 system/M07/T00 与 system/M14/T00 的审计登记；system/M20/T04 已于 2026-11-03 关闭。

本文是 System 里程碑、任务、依赖、关闭条件与推进顺序的唯一来源；[项目页](../../progress/archive/system.md) 只维护执行状态与证据入口。
编号、状态规则见 [跟踪约定](../../../docs/governance/tracking.md)，任务怎样定义、开工与停止见 [任务边界与防扩张规则](../../../docs/governance/task-scoping.md)；2026-10-09 的旧新映射见 [编号迁移](../id-migration.md)，2026-11-01 改写前的原文见 [计划归档](../../progress/history/system/2026-11-01-plan-archive.md)。

## 项目边界

`system` 是项目键，显示名为 `casxi · System`，实现仓库为 `casxi-system`。EL1 机制、BSP、EL0 服务、用户态库/工具链与系统集成由 System 交付；CAS 数学、UI 交互、语言引擎源码及组件测试归各自仓库。尚未启动的组件不预建 Project。

CAP-22 的完整标准库、POSIX/GNU/Linux 兼容、shell、动态库/插件、网络/TLS、桌面框架与 Lean，以及 CAP-13/21 的 Python/本地形式化和 CAP-23 的多核并行均为必需目标。最小静态/单核闭环可以先交付，但不关闭这些后续门。M00–M03 已结案的限定范围保留，不因新目标追溯扩大。

system/M15–M19 承接 2026-10-31 [计划缺口审阅](../../progress/history/system/2026-10-31-plan-gap-review.md) 发现的平台责任：通用内核机制与常驻系统、Pi 5 设备平台与 DMA、工程质量门、持久化与更新安全，以及 CAP-15–17、CAP-19、CAP-20 的 System 侧后期责任。这些编号的复用依据见 [ADR-0015](../../../docs/decisions/0015-system-plan-gap-closure.md)；后期范围在计划中可见，按各自启动条件展开，不表示可选。

内核形式化是未来构建与发布的主要工程目标，由独立编号序列 system/V00–V09 管理并随项目进展扩展，与 M00–M20 功能路线并行。技术范围与可信边界见 [内核形式化契约](../../../docs/architecture/kernel-formal-verification.md) 和 [ADR-0008](../../../docs/decisions/0008-kernel-formal-verification.md)。M14 在设备上运行形式化工具的产品能力分别验收；已有功能定义和历史结论不追溯扩大为证明成果。

## 任务规则

任务表统一为六列：Task ID、交付物、验收依赖、完成判据、不含、预算，写法见 [任务行规则](../../../docs/governance/task-scoping.md#任务行)。任务行就是该任务的全部范围；本页其他段落、状态页、提案与历史记录都不给任务增加交付物或判据（TS-01）。

- **判据**：按 D1–D6 编号，每条有限、可判定；需要集合时写冻结清单。开工记录冻结后分母只减不增，减少的每一项写明去向（HANDOFF 到具名任务或登记为发现）；判据不删、不放宽（TS-02、TS-06）。
- **纲要**：预算列为“纲要”的任务只写粗略判据与启动条件，不得开工；启动条件满足后先提交一次计划变更，把该行细化为完整任务行（TS-04）。
- **预算**：S 为 1 个 PR，M 不超过 4 个，L 不超过 8 个；形式化任务另限完整门运行次数。预算用尽、连续 2 批既未勾选判据也未推进计数型判据（TS-09），或出现其他 [停止条件](../../../docs/governance/task-scoping.md#开工与执行) 时，停止、记 BLOCKED 并上报（TS-03、TS-07）。
- **功能与证明**：M 任务按自身判据关闭，只登记新入口义务并运行影响检查；改动已登记义务覆盖的源码时，重验或豁免按 [触发检查](../../../docs/governance/proof-development.md#触发检查) 处理；证明、门恢复与工具修补归 V 任务；正式功能准入只由 [交叉门](#形式化主线与功能主线的交叉门) 指定的 V 任务给出（TS-13）。
- **已结案任务**：保留原文，预算列记“已结案”，不重开、不承担后续义务；后续复核写进发起变更的任务（TS-05）。

## 功能里程碑目录

| ID | 成果名称 | 范围与关闭边界 |
| --- | --- | --- |
| system/M00 | QEMU 启动基线 | 固定工具链、ELF/EL1、UART 回显及致命异常诊断；保留原模拟范围。 |
| system/M01 | 单调时钟与协作循环 | 主机时钟/队列与固定 icount 模拟；保留原 QUALIFIED 结案及失败条件。 |
| system/M02 | 中断与异常返回 | 返回帧、GIC/定时 IRQ、有界 IRQ 工作及反向测试；FP 禁用，非 EL0/抢占验收。 |
| system/M03 | 内存与分配基础 | FDT/保留区、页/堆所有权、RO/NX/guard/Device/TLBI 与高 PA；保留 cache-off、受限池基线。 |
| system/M04 | Pi 5 单核内核与基础 BSP | 有限探针 → 完整内核 → 完整 RAM/缓存 → PCIe/RP1 GPIO；SMP 独立归 M08。 |
| system/M05 | 用户态与微内核机制 | 单核地址空间、完整上下文、调度、capability/IPC、root/装载、设备授权与隔离回归。 |
| system/M06 | EL0 基础服务与恢复 | 服务拓扑/恢复、文件/标准流/时间/随机、普通驱动交接、持久存储与更新恢复。 |
| system/M07 | 用户态标准库与原生应用 | 工具链/CRT/sysroot、完整 Rust/C/C++/Go 标准库及线程/TLS/异常语义、源码移植和真实 std UI/CAS。 |
| system/M08 | 多核系统与并行作业 | 通用 SMP、Pi 5 四核、有界并行 Job、多作业与作业内并行、实际 1/2/4 核收益和满载交互。 |
| system/M09 | 文档、作业与 GUI 桥接 | 版本化文档/缓存、Job/PAL、图形/输入、真实客户与服务闭环。 |
| system/M10 | POSIX/GNU、shell 与 Linux 兼容 | 完整标准/扩展矩阵、进程/信号/PTY/shell、未经修改的静态与动态 Linux 程序。 |
| system/M11 | 动态装载与插件 | 动态 ELF/共享库/符号版本/TLS、dlopen/dlsym/dlclose 与并发卸载寿命。 |
| system/M12 | 网络与 TLS | 真实网络驱动、IPv4/IPv6/TCP/UDP/socket/DNS、TLS/熵/时间/证书与故障恢复。 |
| system/M13 | 桌面应用框架 | 所选框架完整平台后端/SDK、多窗口与实际应用开发/移植及设备集成。 |
| system/M14 | Python、Lean 与运行时联合验收 | 真实 Python、形式化本地编译/运行/检查、Lean/Lake 工具链、稳定契约及完整平台联合验收。 |
| system/M15 | 通用内核机制与常驻系统 | 常驻 root/进程管理与统一 SVC 分派、可配置容量与元数据配额、动态线程与原生等待、受权 VM、用户异常上调、应急栈、集成产品镜像与大映像装载。 |
| system/M16 | Pi 5 设备平台与 DMA | DMA 授权与在途排空、RP1/PCIe 总线管理域、固件 mailbox、温控/复位/看门狗、USB HID、开发显示、熵与 RTC、RP1 外设总线、热与功耗策略；除 DMA 授权与排空机制、PSCI 复位/关机调用与 CPU idle 进入外均为 EL0 驱动域。 |
| system/M17 | 工程质量门与验证基建 | CI 与远端保护、QEMU 全量回归与 feature 矩阵、Pi 5 HIL 自动化、固定工具链与可复现镜像、覆盖率/模糊/长时压力、PERF-01 基线、已知失败基线恢复。 |
| system/M18 | 持久化、包与更新安全 | 正式持久文件系统、威胁模型与密钥、签名包与应用安装、引导/固件更新与恢复介质、会话使用策略与受限模式。 |
| system/M19 | 主机集成、交换与采集 | 电脑端集成入口、文档/资源交换、采集与设备流、活动文档权限；T00 随 R04，其余为后期范围，按启动条件展开。 |
| system/M20 | 测试体系 Rust 化 | 主机测试、模拟／实机套件与记录校验器改写为 Rust，解释器内夹具保留并由 Rust 驱动，旧 Python 工具归档；不改变内核与审计结论。编号说明见 [ADR-0013](../../../docs/decisions/0013-system-rust-test-tooling.md)（其中 M15–M19 不得复用的部分已由 [ADR-0015](../../../docs/decisions/0015-system-plan-gap-closure.md) 取代）。 |

## 形式化验证里程碑序列

V 是形式化验证专用的独立编号，与功能路线 M00–M20 并行管理；每个 V 里程碑都有自己的范围、T00 起始任务、状态和关闭条件。当前包括首批五个里程碑、工具资格与状态连接的 V05、功能证明准入与开发流程的 V06，以及 2026-10-31 新增的主线证明门恢复与工具再资格 V07、并发与系统语义后端资格 V08、时间界与进展 V09；验证路线继续随独立验收范围扩展。编号不表示等待全部功能完成，跨线前提由具体任务依赖表达。

| ID | 成果名称 | 范围与关闭边界 |
| --- | --- | --- |
| system/V00 | 形式化工程与对象生命周期 | 必需证明构建门、可复现工具链、真实 Thread/身份/等待外层和完整对象池生命周期精化。 |
| system/V01 | 权限、IPC 与预算顺序精化 | 权限图/转授、共享等待和 IPC、预算借贷及跨模块串行事务安全。 |
| system/V02 | 内存、架构与系统安全 | 分配/ASID/页表、用户边界/上下文、设备撤权与系统级顺序安全；架构义务显式分层。 |
| system/V03 | SMP 并发与跨核回收 | 唯一执行、聚合预算、确认回收协议及真实共享实现、弱内存/架构适配和多核验收。 |
| system/V04 | 二进制对应与发布证明边界 | 机器语义/可信计算基、源码到二进制对应、可复现发布及声明范围的义务闭包。 |
| system/V05 | Rust 验证后端资格与状态连接 | 保留同源比较选型成果，采用 Lean+Aeneas 的 required 门与源码对应、可检查的实际状态连接；不再持续维护活动 Verus 对照。 |
| system/V06 | 功能证明准入与开发流程 | 提案/独立契约、需求到义务的追踪、依赖变化与未证明行为的拒绝门，以及真实对象等待功能的端到端验收。 |
| system/V07 | 主线证明门恢复与工具再资格 | 当前 main 上 required 与 feature 门恢复、已关闭 V05/V06 之后的工具再资格与准入迁移、合并门纪律、证明门增量化与预算，以及证明门的 CI 复现与远端准入。 |
| system/V08 | 并发与 AArch64 系统语义后端资格 | 能表达 DAIF、acquire/release 与独占对指令的语义框架比较、选型与 required 接入，为 V03 的共享 guard 与弱内存对应提供后端。 |
| system/V09 | 时间界与进展 | 调度公平性、最终排空、WCET/响应上界的具名义务与首批进展证明。 |

### 随 System 进展滚动扩展

- 功能任务修改内核机制时，按 [触发检查](../../../docs/governance/proof-development.md#触发检查) 登记义务并运行影响检查；功能与证明的进度分别维护、分别关闭。
- 工作属于已有未完成 V 里程碑的验收范围时，在该里程碑下新增六列任务行；形成可独立验收的新范围时，新增下一个 V 编号（V10、V11……），写明生产入口、证明目标、可信边界、前置依赖和关闭条件。没有具体 System 范围和验收目标时不登记，不提前建立空里程碑。新增条目在计划和项目状态页同步维护，由负责人排入推进队列，排入前不开工（TS-16、TS-17）；需要功能前提时引用具体任务，不把整条路线互设为前置。
- 已关闭的 V 里程碑保留原版本/配置和证据；后续扩大范围建立新任务或新里程碑，不能把旧 PASS 扩大到新实现。V04 的发布论证也只覆盖当时声明范围。
- 已关闭里程碑写下的持续性规则（工具升级后的再资格、扩展前的准入策略迁移、并发契约复核）改为触发检查：条件出现时先查是否已有同一触发的未关闭任务行，没有才新建 S 级任务行并登记发现，由负责人排入推进队列（TS-16），不挂在已关闭或进行中的任务名下。

功能成绩不自动成为形式化成绩；旧编号与临时合并编号的映射见 [迁移记录](../id-migration.md#内核形式化独立里程碑)。

## 依赖与实施顺序

任务表“验收依赖”是关闭该任务所需的前置成果；开工前这些依赖必须全部 COMPLETE（[TS-06](../../../docs/governance/task-scoping.md#开工与执行)）。开工前不做调查；需要的调查写成任务行（TS-12、TS-17）。编号用于稳定定位，不表示串行日期；引用整个 Milestone 表示其全部任务完成，引用具体任务只需要该切片。板级工作与通用 QEMU 工作分别推进，新硬件范围先完成适用模拟与制品审核，再独立验证精确 Pi 5 制品。

<a id="研究吸收后的执行切片"></a><a id="当前推进顺序"></a><a id="本阶段收敛与关闭检查"></a><a id="审计交叉范围与成果复用"></a><a id="t00-审阅粒度与有限交付"></a><a id="go-切片的最小机制前置"></a><a id="形式化并行约束"></a><a id="2026-10-31-审阅补充的推进顺序"></a>2026-11-01 之前的排序与收敛说明（研究吸收后的执行切片、当前推进顺序、本阶段收敛与关闭检查、审计交叉范围与成果复用、T00 审阅粒度与有限交付、Go 切片的最小机制前置、形式化并行约束、2026-10-31 审阅补充的推进顺序）已原文移入 [计划归档](../../progress/history/system/2026-11-01-plan-archive.md#依赖与实施顺序)，不再约束执行；其中仍有效的约束已写进对应任务行。

### 推进队列

本表是唯一的排序来源（[TS-17](../../../docs/governance/task-scoping.md#排序与记录)）。活动位是自上而下前 3 个可执行条目：未 COMPLETE、未因停止条件（TS-07、TS-11）或负责人暂停记为 BLOCKED，且验收依赖已全部 COMPLETE（仅因不在活动位而记 BLOCKED 的已开工任务同样计入）；依赖未满足的条目不占活动位，依赖关闭后按位次进入。同时处于 IN PROGRESS 的任务只能在活动位上；每项的验收依赖都已 COMPLETE 或排在它前面。一次工作只处理一个活动任务，负责人另行指定的除外。表外任务不开工；调整顺序、插入或删除条目是计划变更，在同一 PR 中更新项目页的“下一步”。

| 位次 | Task ID | 目标 |
| --- | --- | --- |
| 1 | system/M20/T02 | 交付 `tests/` 移交清单并关闭（ADR-0013 改写优先） |
| 2 | system/M20/T03 | 交付 `scripts/` 归属清单并关闭 |
| 3 | system/M20/T04 | Pi 5 与 RP1 套件 |
| 4 | system/V07/T00 | 冻结提取阻断清单，D2 待负责人决定 |
| 5 | system/M04/T07 | 板级诊断收据，结束 R01 的 System 侧 |
| 6 | system/M20/T06 | 不需 pyscan 的记录校验器 |
| 7 | system/V00/T04 | 拆分 object-waits，并在 main 冻结提交上验证 |
| 8 | system/V03/T06 | 以既有探测收据结案，缺口移交 system/V08/T01 |
| 9 | system/M20/T07 | pyscan 与需要它的校验器 |
| 10 | system/V07/T01 | 每核激活迁移，main 上 required 门恢复 |
| 11 | system/M15/T00 | 常驻 root 启动与服务拓扑 |
| 12 | system/V07/T02 | 准入 adapter 与迁移基线，feature 门恢复 |
| 13 | system/V07/T03 | 合并门纪律接入日常检查 |
| 14 | system/M20/T08 | `tests/runtime` 宿主驱动 |
| 15 | system/M15/T08 | 统一系统调用分派表 v1 |
| 16 | system/M15/T09 | EL0 创建授权 |
| 17 | system/M20/T05 | 剩余 Python 归档与白名单，结束 M20 |
| 18 | system/M09/T00 | 文档服务 v0 |
| 19 | system/M09/T01 | Job 服务 v0 |
| 20 | system/M08/T01 | 固定映射 SMP 次核启动的关闭收据 |
| 21 | system/V00/T02 | 干净目录 bootstrap 收据 |
| 22 | system/M15/T01 | 容量配置、ASID 代次与元数据配额 |
| 23 | system/M15/T02 | 单核动态线程生命周期 |
| 24 | system/M15/T03 | 单核受权 VM 对象与撤权报告 |
| 25 | system/M16/T07 | RP1/PCIe 总线管理域 |
| 26 | system/M16/T00 | DMA 授权与在途排空 |
| 27 | system/M17/T00 | casxi-system CI 与远端保护 |
| 28 | system/M17/T03 | 固定工具链与可复现镜像 |

ADR-0013 决策 6 的暂停解除后，`system/M07/T05`、`system/M14/T08`、`system/M14/T01`、`system/M07/T00`、`system/M14/T00`、`system/M10/T05` 按此顺序插入队列最前（插入时逐项核对验收依赖已 COMPLETE 或排在它前面，不满足的项按依赖后移）；`system/M07/T01`、`system/M07/T02` 依次排在 `system/M15/T09` 之后，R03 的 `system/M09/T04` 排在 `system/M15/T03` 与 `system/M07/T02` 之后。第 28 位之后的任务由负责人按依赖排入队列，排入前不开工。

## 已结案范围

system/M00–M03 不为此次文档整理补造新 Task 或测试成绩。原 M02-A–D 的返回帧、平台 IRQ 契约、有界 IRQ 工作和模拟反向验收仍属于 M02；GPR/栈/NZCV 恢复与 FP 禁用不代表完整用户 FP 切换。原 M03 的应用配额准备在 M05/M07 实现，cache-off 页/堆基线不等于应用隔离。

历史记录见 [R01 基础](../../progress/history/roadmap/R01-system-foundation.md) 与 [用户态/内存记录](../../progress/history/system/userspace.md)。原宿主时间派生模式的计数倒退 FAILED、根因待查保持开放；固定 icount 不构成硬件时序承诺。

## 功能任务定义

每个任务开工前按 [开工记录模板](../../../templates/task-start.md) 冻结判据细化、分母清单与预算；通过记录列出实际验证层次。下面均为交付要求，不是成绩。

### system/M04 Pi 5 单核内核与基础 BSP

Pi 5 单核板级基础：有限探针、内核物理目标、RAM/缓存契约与 PCIe/RP1 GPIO；SMP 归 `system/M08`。T00–T06 已结案，T07 交付板级诊断收据与板级说明，并结束 R01 的 System 侧。M04 关闭后不承接后续义务：勘误规避与此后 EEPROM 升级的复验在需要时新建任务，温控与 HIL 自动化分别归 `system/M16/T02`、`system/M17/T02`。

**退出条件：** 本节任务全部 COMPLETE（剩余 `system/M04/T07`）。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| system/M04/T00 | 最小启动与 UART | — | 固定板卡/固件/DTB/镜像，次核停驻，EL2 入口、三次冷启动及独立新鲜回显；不能外推 EL1 内核。 | — | 已结案 |
| system/M04/T01 | EL1 入口与 FDT | `system/M04/T00` | EL2→EL1、有界 FDT/RAM/保留区和完整位宽地址；三轮冷启动/回显，解析图不等于全 RAM 读写。 | — | 已结案 |
| system/M04/T02 | GIC、物理定时 IRQ 与异常返回 | `system/M04/T01` | 核对实际 DTB/控制器，计时来源、IRQ/返回寄存器与故意故障；三轮真机重复，不由 CPU 名推断 GIC 版本。 | — | 已结案 |
| system/M04/T03 | MMU 与有界分配探针 | `system/M04/T02` | 页权限/精确故障/TLBI、32KiB 页池、8KiB 临时堆与 4GiB 地址处一页；cache-off、三轮真机，保持有限范围。 | — | 已结案 |
| system/M04/T04 | 完整内核物理目标 | `system/M04/T03` | 独立完整内核启动包/串口协议、实际启动/EL0/异常调用链栈审查；共享入口/物理计时模拟后，精确新制品的完整内核和适用 EL0 负载真机验收。 | — | 已结案 |
| system/M04/T05 | 完整 RAM 与缓存契约 | `system/M04/T04` | 核对实际可用/保留 RAM，扩展分配窗口并读写测试；开启缓存、内存属性/屏障/代码同步及单核回归。不得继承 cache-off 或一页高 RAM 结论。 | — | 已结案 |
| system/M04/T06 | PCIe/RP1 与最小 GPIO | `system/M04/T04` | 实际固件交接、PCIe 窗口/ranges、时钟/复位/中断与 GPIO 输入输出；SoC UART 与 RP1 UART 分开，临时 EL1 驱动标明退出条件。 | — | 已结案 |
| system/M04/T07 | Pi 5 板级诊断收据（故障符号化、勘误表、10 次冷启动）与板级说明（`hardware-platform.md` 一节） | `system/M04/T05`、`system/M04/T06` | D1：当前 main 的 `pi5-kernel` 精确 ELF 触发两个固定故障（EL1 BRK、EL0 空指针），PC/LR/帧经 `cargo xtask symbolize` 解析到“文件:行”，build-id 一致，3 次冷启动各复现。D2：记录 CPU0 的 MIDR_EL1/REVIDR_EL1；Cortex-A76 勘误文档（版本写入表头）中涉及 MMU/TLBI/缓存维护/原子/异常/计时器的条目冻结为清单（开工记录列出，≤40 项），逐项标不适用/已缓解/未缓解，未缓解项登记发现。D3：板级说明含 EEPROM/固件版本、config.txt 摘要、电源与散热配置及断电、TFTP 回滚、SD 恢复命令。D4：同一精确镜像 10 次继电器冷启动均回显并完成一轮 `system/M04/T04` 固定负载。D5：板级说明对照当前 EEPROM/固件（2026-09-25 / 1accd66）与 `system/M04/T04`–`system/M04/T06` 验收所用版本，版本不同的项写明 D4 覆盖的复验与不复验范围；本任务不写 EEPROM 或固件，此后升级按触发检查新建 S 级任务。D6：V：无（不新增内核入口）。 | 勘误规避（未缓解项登记为发现，由负责人决定是否立任务）；风扇/温度（`system/M16/T02`）；复位/看门狗（`system/M16/T11`、`system/M16/T12`）；USB/显示（`system/M16/T03`、`system/M16/T04`）；网络（`system/M12`）；HIL 自动化（`system/M17/T02`）；EEPROM/固件写入与此后升级的复验（触发检查）；次核与 SMP 板级启动（`system/M08/T04`） | M；≤3 PR |

### system/M05 用户态与微内核机制

单核地址空间、寄存器与 FP/SIMD 上下文、调度、capability/IPC、root/装载、设备授权与隔离回归。本里程碑已结案，不承接后续义务；需要重跑 M05 回归的任务在自己的完成判据中冻结套件名单。

**退出条件：** 本节任务全部 COMPLETE（已满足）。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| system/M05/T00 | 契约、诊断与持久资源 | `system/M02`、`system/M03` | 对象/权限/等待状态机、持久内核池/堆、构建标识/符号化/有界帧回溯；创建回滚、OOM 保留量、栈损坏退化、无分配日志。 | — | 已结案 |
| system/M05/T01 | 地址空间与用户入口 | `system/M05/T00` | EL0/SVC、安全 usercopy、私有页/栈/guard、cache-on、ASID/TTBR/TLBI、动态 Process/Thread 与页归还；失效引用、创建回滚/同伴存活/终态回收。 | — | 已结案 |
| system/M05/T02 | 完整上下文 | `system/M05/T01` | GPR/SP/ELR/SPSR/TLS/地址空间、v0–v31/FPCR/FPSR；交错恢复和非法状态终止声明域，内核 softfloat 与用户 ABI 分开。 | — | 已结案 |
| system/M05/T03 | 调度与生命周期 | `system/M05/T02` | 单核抢占/周期额度/优先级/轮转/等待/退出/join，进程身份绑定父子总额度；忙循环、syscall 洪泛、控制与后台进展、重建不清债。 | — | 已结案 |
| system/M05/T04 | Thread/Endpoint 权限与有界 IPC | `system/M05/T03` | 逐进程 Thread/Endpoint capability、标量 ABI v0、双字 call/receive/reply 与一次性 reply token；关闭/撤销/超时/死亡单赢家、引用排空。只关闭已定义的有界子范围。 | — | 已结案 |
| system/M05/T05 | 通知与可靠等待 | `system/M05/T04` | notification、等待集成、受权用户取消/时间接口；比较/登记/睡眠不丢唤醒，超时/取消/死亡与代次竞争、保留控制容量。 | — | 已结案 |
| system/M05/T06 | 消息转授与撤权回滚 | `system/M05/T05` | copy/move 权限转授、衰减、失败原子回滚和撤权排空；每主体节点预约、控制表/IPC 预留，祖先关闭不导致无限共享池耗尽。 | — | 已结案 |
| system/M05/T07 | 共享缓冲与有界队列 | `system/M05/T06` | 全部可写别名封存、描述符/代次、复制与共享生命周期、背压/篡改/重映射/退出回收；设备/DMA 在途引用另受设备门约束。 | — | 已结案 |
| system/M05/T08 | 同步预算转借与优先级传播 | `system/M05/T05` | 唯一执行预算持有者、有界优先级传播/等待环检测，调用超时/死亡/取消后的归还；不复制额度、不遗失债务，区分同步服务和异步 Job。 | — | 已结案 |
| system/M05/T09 | EL0 root 与静态装载 | `system/M05/T06` | 固定段引导 root/BootInfo；EL0 从只读 bundle 解析受限静态 ELF并受权 spawn，不依赖尚未启动的文件服务；截断/溢出/重叠/入口、W^X 别名/代码同步/越权拒绝。 | — | 已结案 |
| system/M05/T10 | 首个 EL0 设备授权样例 | `system/M05/T09` | QEMU 真实驱动的白名单 MMIO、IRQ 投递/屏蔽/重新使能；pending IRQ 死亡、旧 epoch、洪泛/越界和受限撤权，普通逻辑不留 EL1。 | — | 已结案 |
| system/M05/T11 | 隔离回归与测量入口 | `system/M05/T07`、`system/M05/T08`、`system/M05/T10`、`system/M04/T05` | 真实客户/服务的创建→阻塞→强杀→撤权→重启回到基线；MK-01–03 适用项、版本化实验 SDK/ABI、有界每核追踪及溢出计数；QEMU 功能与 Pi 5 PERF-01 分列。 | — | 已结案 |

### system/M06 EL0 基础服务与恢复

服务拓扑/恢复、文件/标准流/时间/随机、普通驱动交接、持久存储与更新恢复。本里程碑已结案，不承接后续义务；需要重跑 M06 回归的任务在自己的完成判据中冻结套件名单。T04、T05 引用的 R05/R06 整机验收按路线图由 `system/M16`、`system/M18` 承担，不构成本节剩余义务。

**退出条件：** 本节任务全部 COMPLETE（已满足）。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| system/M06/T00 | 服务拓扑与恢复 | `system/M05/T09` | 服务依赖/epoch/权限、App/Session/Job/服务句柄与异步归账；死亡/重连、结果未知、退避和终止回收，supervisor 失败边界明确。 | — | 已结案 |
| system/M06/T01 | EL0 文件服务 | `system/M06/T00` | VFS/只读 bundle/有界 tmpfs；授权目录 open/create/stat/readdir/read/write/seek/truncate/rename/close，路径逃逸、短 I/O、配额/损坏/重启清理；查询存储等级。 | — | 已结案 |
| system/M06/T02 | 标准流、时间与随机 | `system/M06/T00`、`system/M05/T05` | 会话 stdin/out/err、EOF/背压/输入取消，单调时间/截止及挂钟不可用状态；真实熵依赖或明确失败，无假成功桩，等待不占 GUI。 | — | 已结案 |
| system/M06/T03 | Pi 5 普通驱动交接 | `system/M06/T00`、`system/M05/T10`、`system/M04/T06` | 已支持 UART/RP1 等普通驱动迁入 EL0，证明旧驱动停止、新实例唯一拥有；MMIO/IRQ/复位/时钟权限，首次 DMA 前核实隔离/一致性/停止与排空。 | — | 已结案 |
| system/M06/T04 | 持久存储与掉电恢复 | `system/M06/T01`、`system/M06/T03` | QEMU VirtIO 块与 Pi 5 存储分别实现，固定格式；写完成/原子可见/耐久、真实 flush/断电恢复、满盘/损坏/取消在途 I/O，服务/设备引用未排空不复用缓冲；关联 R06。 | — | 已结案 |
| system/M06/T05 | 更新与系统恢复 | `system/M06/T04` | 按 [恢复契约](../../../docs/architecture/system-recovery.md) 校验版本化包/文档，更新权限与普通运行分开；更新中断/失败恢复、保存→停算→关机的服务协议，真实电源切断由 R05/R06 联合验收。 | — | 已结案 |

T03 的 RP1 中断子范围使用 GPIO17→1kΩ→GPIO27 固定夹具，经内部 PCIe legacy INTA（GIC INTID 261）交付原生通知。MSI/MSI-X、所有入站窗口及 bus mastering 保持禁用。软件门包含 GIC 字段/写失败、外来源拒绝、序列/代次、通知权限、停止读回失败与日志变异测试；QEMU 验证通用机制及 RP1 明确不可用，不能代替板级中断验收。实机门预先固定为同一精确镜像三次独立冷启动：每次两个正常 owner 各消费四个 GPIO 边沿，第三 owner 在已捕获未消费时故障；确认屏蔽/排空/通知回收/永久隔离、定时器与既有等待继续进展。新 owner 不继承旧序列，设备 IRQ 通过后才结案 T03 并进入 T04；首次 DMA 仍另设停止、一致性及引用排空门。

### system/M07 用户态标准库与原生应用

交付 Casxi 原生应用的用户态工具链、CRT 与 SDK，Rust/C/C++/Go 标准库及其线程、TLS、异常与运行时语义，glibc 原生配置，按冻结清单的上游套件汇总与第三方源码移植，以及普通 Rust std 的 CAS/UI 集成。各任务只交付行内冻结范围；CAP-22 要求的 POSIX/GNU/Linux、动态库、网络与桌面兼容分别由 system/M10–system/M13 的任务承接。

**退出条件：** 本节任务全部 COMPLETE；Rust、C、C++、Go 各有程序经 system/M07/T01 入口在 QEMU 与 Pi 5 运行的关闭记录（由 system/M07/T02、system/M07/T06 给出）。

**本节约束：**

- system/M07/T00、system/M07/T05 按 ADR-0013 决策 6 暂停，保持 BLOCKED；解除条件：ADR-0013 阶段 2–4 结束（system/M20/T02–system/M20/T04、system/M20/T06–system/M20/T08 COMPLETE），或负责人以新 ADR 提前解除；暂停期间其他任务不承接二者的审计范围（system/M10/T05 承接的矩阵选择同受暂停，见 system/M10 本节约束）。
- 实现任务的配置冻结写在该任务 D1，行数写入开工记录；新增记录的校验器用 Rust 编写（ADR-0013 决策 6）。
- 运行结果按 QEMU 与 Pi 5 分列；Pi 5 不可用时对应判据记 NOT RUN（TS-11）。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| system/M07/T00 | M07 工具链审计登记簿 v1（单一机器可读文件）及分派表，由既有审计记录机械汇总 | — | D1：冻结输入清单（开工记录列出 casxi-system/docs 下既有审计 JSON、2026-10-11 至 2026-10-26 的历史记录，及开工时已 COMPLETE 的 system/M07/T05 配置清单（ADR-0015 决策 6），≤61 个文件），机械汇总为登记簿：每行聚合一个组件、版本或配置，≤300 行，行数 N 写入开工记录；行分五组（运行时配置与依赖图、构建与 bootstrap 边界、来源与许可、标准库及 POSIX/GNU/Linux 接口与测试、系统环境与平台数据），分组只用于排列。D2：每行处置为 KNOWN、HANDOFF 或 UNKNOWN（TS-12）；HANDOFF 写明未关闭接收任务的 ID，接收任务已细化时另写判据号、为纲要行时写“纲要”，可按接收任务整组 HANDOFF；UNKNOWN 登记为发现。D3：POSIX/GNU/Linux、shell、动态库、网络/TLS、桌面与 Lean/Lake 行只登记并 HANDOFF 到 system/M10–system/M14 的任务。D4：需负责人选型的行列为决策清单（≤15 项）提交，不调查替代方案。D5：Rust 校验器检查行数等于 N 且每行有处置，`cargo xtask check` 通过。D6：V：无（不新增内核入口）。 | 新审计批次、上游测试执行、宿主/guest 构建、补丁与宿主资格（由接收任务承担，如 system/M07/T07、system/M07/T08）；消解 UNKNOWN（发现登记）；产品选型（负责人） | M；≤2 PR |
| system/M07/T01 | 经 system/M15/T00 常驻 root 装载普通静态 ELF 的应用入口，及按固定版本可重建的 SDK 包 | `system/M07/T05`、`system/M05/T09`、`system/M15/T00`、`system/M15/T09` | D1：SDK 清单冻结（target、链接脚本、CRT、三种 sysroot 的文件与摘要，宿主工具与目标产物分列），版本与 system/M07/T05 清单一致；三个 sysroot 从固定源码两次重建逐字节一致。D2：C stdio、Rust std 初始线程、C++ 容器三个既有消费者经 root 装载、不经串口诊断在 QEMU 运行，覆盖参数/环境/栈、TLS、授权堆与 I/O，正常与立即退出后资源回到基线。D3：同一精确镜像 Pi 5 三次冷启动运行 D2。D4：各一条可执行检查：硬浮点与硬件 FMA（IF-21 第 1 项）；新进程默认 FPCR、无加载时开 FTZ 的对象（IF-21 第 2、4 项）；无改变浮点代码生成的选项、sysroot 不为 CAS 供 fma/sqrt（IF-21 第 5、6 项的工具链与库部分）；目标契约记录浮点特性、初始 FPCR 与工具链版本（IF-21 第 7 项）。D5：V：内核前提登记为 OPEN 义务；对应证明 system/V00/T04、system/V02/T02 分别关闭。 | 受限静态 ELF 以外的格式与动态链接（system/M11/T00）；Go 入口与 runtime 契约（system/M07/T06）；运行中线程创建/join 与线程组契约（system/M15/T02、system/M07/T07）；跨核（system/M08/T02）；glibc（system/M07/T08）；大映像装载（system/M15/T07） | M；≤4 PR |
| system/M07/T02 | 既有 Rust/C/C++ 标准库切片程序经 system/M07/T01 入口在 QEMU 与 Pi 5 的运行记录 | `system/M07/T01`、`system/M06/T01`、`system/M06/T02` | D1：冻结切片清单（开工记录列出 3 个程序、≤40 个 API 名，含所选 libm 函数名：Rust std 集合/输出/文件/时间，C 分配/数学/格式化/文件，C++ 容器/析构），每项引用既有 EL0 运行记录。D2：三个程序经 system/M07/T01 入口在 QEMU 运行，完成真实文件/流服务往返，退出后服务端资源计数回到基线。D3：同一精确镜像在 Pi 5 运行 D2，结果与 QEMU 分列。D4：V：无（不新增内核入口；对应证明 system/V00/T04 分别关闭）。 | 线程（system/M07/T07）；C++ 异常与 iostream（system/M07/T09）；Go（system/M07/T06）；清单外 libm 与 glibc（system/M07/T08）；上游套件（system/M07/T03） | M；≤2 PR |
| system/M07/T03 | Rust/C/C++ 冻结上游测试清单及 FFI/OOM/权限/故障/重复回收用例的汇总通过报告，不含新实现 | `system/M07/T00`、`system/M07/T07`、`system/M07/T08`、`system/M07/T09`、`system/M05/T05` | 纲要。粗略判据：开工时冻结三种语言的测试选择清单（上游版本、文件、测试 ID 与预期失败理由），纳入 system/M07/T00 登记簿 HANDOFF 到本任务的行；QEMU 达到负责人确认的通过线，Pi 5 运行冻结子集；FFI、OOM、权限拒绝、故障、重复回收各有正反用例；失败登记到所属实现任务；V：对应证明 system/V02/T10，分别关闭；启动条件：依赖 COMPLETE 且通过线已确认。 | Go 上游（system/M07/T14）；第三方源码移植（system/M07/T15）；需进程、信号、网络或 shell 的测试（system/M10/T03，按 system/M10/T05 清单的套件与目录规则界定）；失败修复（所属实现任务） | 纲要 |
| system/M07/T04 | 固定提交的普通 Rust std CAS/UI 在 QEMU 与 Pi 5 的冻结场景运行记录 | `system/M07/T07`、`system/M09/T07`、`system/M09/T04`、`system/M04/T05` | 纲要。粗略判据：固定 casxi-cas 与 casxi-ui 提交及构建配方；冻结场景（≤6 项：启动求值显示、长计算取消、服务崩溃隔离重启、版本不匹配拒绝、重复运行资源回到基线）在 QEMU 与 Pi 5 分列通过，主机预览不替代设备；数学组件自验；CAS binary64 逐位夹具（IF-21 第 8 项）在 QEMU 与 Pi 5 分别运行并分列记录；界面按 casxi-ui 检查清单勾选；启动条件：四项依赖 COMPLETE。 | CAS 算法与新功能（casxi-cas）；UI 交互（casxi-ui）；Job 并行（system/M08/T05）；E05/E06 与 1/2/4 核收益（system/M08/T06） | 纲要 |
| system/M07/T05 | 初始 sysroot 配置清单（单文件）：CRT、静态入口、初始 newlib、aarch64-casxi-initial 与 C/C++/Rust 构建链 | `system/M05/T09` | D1：行集合冻结，以 2026-10-13 审计覆盖记录的 16 个库、39 个上游与 18 个本地输入及 8 项接口/测试关系为起点，行数写入开工记录（≤100 行）。D2：所用 clang 与 rustc 各按官方二进制及固定摘要记一行信任根，不递归其构建依赖。D3：每行记版本、来源与许可，并与既有 sysroot 制品（开工记录写明摘要，不重新构建）随附的通知文件逐行核对；不对应的行处置为 UNKNOWN 并登记发现，本任务不补通知文件。D4：每行处置为 KNOWN（附一条正反测试名，状态 PASS 或 SPECIFIED_NOT_RUN）、HANDOFF（写明 system/M07/T01 的判据号）或 UNKNOWN（登记发现）。D5：宿主工具与目标产物分列；Rust 校验器检查行数与处置，`cargo xtask check` 通过。D6：V：无（不新增内核入口）。 | glibc（system/M07/T08）；线程与完整 Rust 目标（system/M07/T07）；Go（system/M07/T06）；C++ 异常与 iostream（system/M07/T09）；编译器自举链（不审）；POSIX 矩阵选择（system/M10/T05）；上游测试执行（system/M07/T03） | M；≤3 PR |
| system/M07/T06 | GOOS=casxi/GOARCH=arm64 首个配置（CGO_ENABLED=0）的 Go 端口，及冻结样例在 QEMU 与 Pi 5 的运行记录 | `system/M07/T01`、`system/M15/T02`、`system/M15/T03`、`system/M15/T11`、`system/M06/T01`、`system/M06/T02` | D1：配置冻结写入开工记录：Go 版本沿用 Go 固定配置审计记录（Go 1.27.1），入口/栈/sysroot 与 runtime 依赖契约，必须编译通过的标准库包清单（≤12 个）。D2：冻结样例入库（make/map/slice、os 文件读写、time.Now/Sleep、≥4 个 goroutine 经 channel 汇合、一次服务往返），在 QEMU 运行通过。D3：样例中 GC 至少完成 1 个周期（以 runtime.ReadMemStats 为证），异步抢占关闭并记录。D4：熵与挂钟按确定的可用或失败契约运行，契约成文（≤1 页），不依赖 system/M16/T05。D5：同一精确镜像在 Pi 5 运行 D2，结果与 QEMU 分列。D6：V：无（不新增内核入口）。 | cgo 与 netpoll（system/M07/T13）；栈增长压力、并发 GC 与异步抢占（system/M07/T12）；Go 上游套件（system/M07/T14）；GOMAXPROCS>1 跨核（system/M08/T02）；os/exec（system/M10/T00） | L；≤8 PR |
| system/M07/T07 | 初始 newlib sysroot 上的 pthread 库与 Rust/C++ 线程后端，及冻结测试清单的运行记录 | `system/M07/T02`、`system/M15/T02`、`system/M15/T11` | D1：开工记录冻结：pthread API（≤20 个，含 create/join/detach、normal/recursive mutex、cond timedwait、once、key）与 C11 线程映射、原子后端与 outline-atomics 开关、Rust 原生目标配置（引用 2026-10-13 记录）、上游线程与原子测试 ID（≤60 项）。D2：C pthread、Rust 与 C++ std::thread 的创建/join/互斥/条件变量测试 QEMU 通过。D3：原子 1/2/4/8/16 字节与 outline-atomics 开、关各一测试。D4：每线程栈、local-exec/initial-exec TLS 隔离、errno、TLS 析构顺序各一测试；新线程与 C11 线程默认浮点环境、FFI 与运行时返回前恢复浮点环境各一测试（IF-21 第 2、4 项）。D5：D1 上游清单 QEMU 通过或列明已知失败，Pi 5 结果分列。D6：V：新等待、线程创建与 TLS 语义的义务登记为 OPEN；对应证明 system/V02/T10 分别关闭。 | pthread_cancel、robust/PI mutex、清单外 rwlock/barrier、调度与亲和性（system/M10/T00）；动态 TLS（system/M07/T10）；glibc NPTL（system/M07/T08）；内核等待修改（system/M15/T02、system/M15/T11） | L；≤6 PR |
| system/M07/T08 | 按冻结配置构建的静态 glibc sysroot：Casxi sysdeps、NPTL 与静态 TLS | `system/M07/T07`、`system/M15/T03` | 纲要。粗略判据：按 ADR-0009 与既有 16 项配置选择构建静态 glibc；从 173 个消费者要求原生实现的桩中冻结首批子集，其余桩保持确定失败行为并有测试；NPTL 映射到原生原语，覆盖 system/M07/T07 冻结的 API；冻结的 glibc 测试子集 QEMU 通过、Pi 5 分列；不改动已验 newlib 切片范围；启动条件：依赖 COMPLETE。 | rtld 与动态 TLS（system/M07/T10）；与 newlib 并存规则（system/M07/T11）；首批外的 POSIX 语义（system/M10/T00）；Linux syscall 兼容（system/M10/T02） | 纲要 |
| system/M07/T09 | 含 libunwind/libc++abi 异常、RTTI 与 iostream/文件流 I/O 的 C++ sysroot 及冻结测试子集记录 | `system/M07/T07` | 纲要。粗略判据：throw/catch 跨多帧、析构期间展开、RTTI dynamic_cast 与展开表测试通过；iostream 与 fstream 读写真实文件服务；冻结的 libc++ 异常与 iostream 测试子集 QEMU 通过、Pi 5 分列；启动条件：system/M07/T07 COMPLETE。 | Go 完整运行时（system/M07/T12、system/M07/T13）；C++ 上游汇总（system/M07/T03）；动态装载（system/M11/T00） | 纲要 |
| system/M07/T10 | glibc rtld 的静态与动态 TLS 基础：新线程上 general/local-dynamic 与 TLSDESC 的分配与回收 | `system/M07/T08` | 纲要。粗略判据：rtld 启动最小动态链接测试程序；新线程访问 general-dynamic、local-dynamic、TLSDESC 三种模型结果正确，线程退出后 TLS 块回收；与 system/M11/T00 的边界写成一段说明；冻结的 glibc TLS 测试子集通过；启动条件：system/M07/T08 COMPLETE。 | 依赖搜索、符号版本、W^X 与代码缓存同步等动态装载（system/M11/T00）；dlopen 插件生命周期（system/M11/T01） | 纲要 |
| system/M07/T11 | newlib 与 glibc 并存与选择规则（一页文档）及构建选择开关 | `system/M07/T08` | 纲要。粗略判据：文档写明两种 libc 的选择规则；构建按开关选择 libc；混合链接被拒绝的负例 2 条；启动条件：system/M07/T08 COMPLETE。 | glibc 实现（system/M07/T08）；动态装载（system/M11/T00） | 纲要 |
| system/M07/T12 | Go 运行时扩展：G/M/P、GC、栈增长与异步抢占，经统一熵与挂钟接口接入 | `system/M07/T06`、`system/M07/T07`、`system/M15/T04`、`system/M16/T05` | 纲要。粗略判据：经 system/M15/T04 开启异步抢占；多个 M 的 G/M/P 调度；栈增长压力与并发 GC 测试；Go 运行时经 system/M16/T05 的统一熵与挂钟接口接入；冻结的 runtime 测试子集 QEMU 通过、Pi 5 分列；启动条件：依赖 COMPLETE。 | netpoll 与 cgo（system/M07/T13）；Go 上游汇总（system/M07/T14）；未修改 Linux Go 二进制（system/M10/T02） | 纲要 |
| system/M07/T13 | Go netpoll 与 cgo：net 包与 cgo 可用的 Go 端口 | `system/M07/T12`、`system/M12/T00` | 纲要。粗略判据：TCP 回环 echo 经 netpoll 通过；cgo 调用 C 并回调 Go，外来线程登记通过；cgo 所用 libc 在细化时确定，选 glibc 时增加 system/M07/T11 依赖；冻结测试子集 QEMU 通过、Pi 5 分列；启动条件：依赖 COMPLETE。 | 网络协议栈（system/M12/T00）；Go 上游汇总（system/M07/T14） | 纲要 |
| system/M07/T14 | Go 标准库冻结包测试清单的汇总通过报告，不含新实现 | `system/M07/T12` | 纲要。粗略判据：开工时冻结 Go 包测试清单（不含 net、os/exec、cgo）及预期失败理由；QEMU 达到负责人确认的通过线，Pi 5 运行冻结子集；失败登记到所属任务；启动条件：system/M07/T12 COMPLETE 且通过线已确认。 | 需进程、信号、网络的测试（system/M10/T03，按 system/M10/T05 清单的套件与目录规则界定）；cgo 测试（system/M07/T13）；失败修复（所属实现任务） | 纲要 |
| system/M07/T15 | 冻结名单第三方源码项目的 Casxi 移植与选定自带测试记录 | `system/M07/T07`、`system/M07/T09` | 纲要。粗略判据：开工时冻结 ≤3 个具名项目及版本（名单经负责人确认）；每个项目构建并运行选定自带测试，QEMU 与 Pi 5 分列；移植补丁规模与差异记录；启动条件：依赖 COMPLETE 且名单已确认，名单含 Go 项目时增加 system/M07/T12 依赖。 | 上游套件（system/M07/T03、system/M07/T14）；需进程、信号、网络或 shell 的项目（不选入本名单） | 纲要 |

### system/M08 多核系统与并行作业

通用 SMP 与 Pi 5 四核、有界并行 Job、1/2/4 核收益与满载交互，分两个阶段交付：阶段 A 为内核 SMP 门（T00–T04、T07、T08），阶段 B 为应用并行（T05、T06、T09）。阶段 B 的任务在其依赖（含 `system/M09/T01`、`system/M07/T07`、`system/M07/T04`）COMPLETE 前只保留纲要。固定映射探针或四条 CPU 上线日志不能关闭本里程碑。阶段 A 的七个任务 COMPLETE 时在项目页登记一次里程碑检查点（状态记录，不是退出条件）。

**退出条件：** 本节任务全部 COMPLETE；`system/M08/T06`、`system/M08/T09` 的结论为 PASS。两者按各自判据可以 FAILED 结案；任一为 FAILED 时 M08 保持未关闭，后续优化任务由负责人决定（项目页决策表）。

**本节约束：**

- 本节 M 任务只登记新增入口义务（OPEN）并运行影响检查；证明、required/feature 门恢复与工具修复只在 `system/V03`、`system/V07`、`system/V08` 的任务中进行，不以本节任务名义开批次。
- `system/M08/T02`、`system/M08/T03` 的矩阵文件合入即冻结；增加行或演示模式须经负责人批准的计划变更。
- 新增跨核共享状态、锁、原子发布或 unsafe 在引入它的 PR 内按触发检查登记，不以 `system/M08/T00` 名义开批次。
- `system/M08/T03` COMPLETE 前，SMP 镜像只使用固定映射 profile。
- system/M08/T04 的温控前置（system/M16/T02）与 SMP×设备编译期互斥冲突，运行方式由负责人决定（选项见项目页 OD-09）；决定前 system/M08/T04 不开工。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| system/M08/T00 | 状态与同步契约 | — | 现有与新增状态逐项标注 per-CPU/线程/进程/共享、所有权/锁序/原子发布/内存属性/在线拓扑及预算；审计单核 unsafe 假设，本核关 IRQ 不代替跨核同步。 | — | 已结案 |
| system/M08/T01 | 固定映射 SMP profile 在 QEMU 1/2/4 vCPU 上的次核启动关闭收据（当前 main 精确候选） | `system/M08/T00`、`system/M05/T02` | D1：当前 main 精确候选上 `cargo xtask suite kernel/smp` 与其 `--el2` 变体各 PASS（1/2/4 核与三种拒绝场景 × 两种 TCG × 3 轮）。D2：收据含共享初始化仅一次、每核 guard 故障、跨 IRQ 寄存器检查、每核计时/idle 前进与 CPU0 新鲜回显。D3：收据含“次核读取共享状态前已安装同属性缓存页表”检查项，作为缓存契约的唯一判据；三种拒绝场景的 backing 保留，不计为停止确认。D4：关闭记录写明范围为“固定映射、CPU0 独占资源管理器”。D5：V：无（不新增内核入口；对应证明 `system/V03/T03` 独立关闭）。 | 次核修改共享资源与跨核分派（`system/M08/T02`）；跨核失效与回收（`system/M08/T03`）；Pi 5 次核（`system/M08/T04`）；SMP 与设备 profile 合并（`system/M15/T13`）；`system/V03/T00`、`system/V03/T03` 证明 | M；≤2 PR（含 ≤1 个修复 PR） |
| system/M08/T02 | 固定共享地址空间 SMP profile 的跨核分派/迁移/IPI/唤醒与累计总账：冻结矩阵文件与关闭收据 | `system/M08/T01`、`system/M05/T08` | D1：首个 PR 只提交矩阵文件（≤12 行；每行写场景、`kernel/parallel` 模式、核数、TCG、启动数、预期终态与总账、既有收据、是否在 Pi 5 运行），行取自除 `--reclaim`、`--reuse` 外的 12 种现有模式（含默认），合入即冻结。D2：同一 main 精确候选上各行（适用核数 × 两种 TCG × 3 轮）PASS，每轮父/类别总账前后一致、无 grant 残留；关闭记录以文件 @ 提交列出共享 KernelResources 与每核 SP/current/fixup/IRQ/栈的实现。D3：迁移行逐项比对 GPR/NZCV/TLS/FP/SIMD/FPCR/FPSR（IF-21 第 3 项）。D4：两种 capture-before-fault 交错：原生实现并 PASS（≤1 PR），或在矩阵标“仅主机”并写原因。D5：关闭候选在 QEMU 运行一次 CAS binary64 逐位夹具（IF-21 第 8 项；夹具未交付记 NOT RUN）。D6：V：新入口义务登记为 OPEN 并运行影响检查（证明归 `system/V03/T01`、`system/V03/T04`）。 | 运行中动态创建与栈槽（`system/M15/T02`、`system/M08/T07`）；任意共享撤权（`system/M15/T03`）；SMP 下服务 teardown（`system/M15/T13`）；回收（`system/M08/T03`）；Pi 5 运行（`system/M08/T04`）；证明、门恢复与工具修复（`system/V03`、`system/V07`）；矩阵外新模式 | M；≤3 PR |
| system/M08/T03 | 固定 profile 下跨核失效确认与安全回收：冻结回收矩阵文件与关闭收据 | `system/M08/T02`、`system/M05/T07` | D1：首个 PR 只提交矩阵文件（≤10 行，格式同 `system/M08/T02`）：私有域退休、ASID 换绑再回收、共享进程整组回收（正常退出、取消、故障各一行）、捕获未结算时禁止退休、延迟最后一个 ack、缺失或超时 ack 时隔离不复用、退休后旧映射每核 fault、持有 sibling 引用时阻止清零；合入即冻结。D2：同一 main 精确候选上各行（适用核数 × 两种 TCG × 3 轮）PASS，每轮页/ASID/对象计数回到基线。D3：新增代码只有原生 held-reference 场景与 D5 的接入（各 ≤1 PR）。D4：失败/超时行的收据显示未报告成功、资源已隔离且未复用。D5：负责人决策已记录（ADR）：生产回收路径接入 `smp::Retirement`，或不接入并写明理由；接入时重跑 D2 中受影响的行；结论供 `system/V03/T07` 引用。D6：V：新入口义务登记为 OPEN 并运行影响检查（证明归 `system/V03/T02`、`system/V03/T07`）。 | 受权 VM 撤权与运行中任意撤权（`system/M15/T03`、`system/M08/T07`）；动态栈槽回收（`system/M08/T07`）；DMA 在途撤销（`system/M16/T00`）；弱内存（`system/M08/T08`、`system/V03`）；Pi 5（`system/M08/T04`）；CPU 热插拔 | M；≤4 PR |
| system/M08/T04 | Pi 5 四核精确镜像上 T02/T03 矩阵标注行与固定映射检查的三次冷启动收据 | `system/M08/T03`、`system/M04/T05`、`system/M16/T02` | D1：固定映射四核前置三次网络冷启动 PASS（实际 FDT/SMC/EL2、每核计时、缓存/栈、192 次 SGI、9 次长回显；2026-10-12 收据）。D2：共享调度 profile 与 Pi 5 BSP 构建出精确镜像，构建与包校验通过。D3：该镜像 3 次独立冷启动，每次运行 `system/M08/T02`、`system/M08/T03` 矩阵中标 Pi 5 的行（合计 ≤8 行）及固定映射检查，PASS。D4：每次启动前后记录 SoC 温度（不可读时写“不可读”），继电器 OFF 收据与 build-id 绑定。D5：在 Pi 5 运行一次 CAS binary64 逐位夹具，与 QEMU 结果分列（IF-21 第 8 项；夹具未交付记 NOT RUN）。D6：V：联合审核见 `system/V03/T05`。 | SMP 与 RP1/存储/DMA profile 合并（`system/M15/T13`）；动态线程/VM 负载（`system/M08/T07`）；硬件 litmus（`system/M08/T08`）；收益与性能（`system/M08/T06`）；复位与看门狗（`system/M16/T11`、`system/M16/T12`）；降频策略（`system/M16/T08`） | M；≤3 PR |
| system/M08/T05 | 一个具名可拆分作业类型在 1/2/4 个 worker 下的有界并行 Job 服务 | `system/M08/T03`、`system/M09/T01`、`system/M07/T07` | 纲要。粗略判据：首个 PR 冻结规格（作业类型、输入快照、worker 数 1/2/4、队列上限与背压、粒度、父 Job 预算语义、一个声明的库内并行接口的嵌套额度、≤8 个跨核取消/超时/worker 死亡场景）；QEMU 4 vCPU 下结果与单 worker 逐位一致，父 Job 累计预算等于各 worker 消耗之和，各场景唯一合并提交或终态并回到资源基线；不改变 worker 线程的浮点环境（IF-21 第 9 项）；V：新入口义务登记为 OPEN 并运行影响检查；启动条件：依赖列任务 COMPLETE。 | 收益测量（`system/M08/T06`）；满载交互时延（`system/M08/T09`）；工作窃取等优化；过热降并行度（`system/M16/T08`）；其他库的嵌套并行（负责人决定归属） | 纲要 |
| system/M08/T06 | Pi 5 固定工作量 1/2/4 核的无界面收益测量报告，按预注册阈值判 PASS 或 FAILED | `system/M08/T04`、`system/M08/T05`、`system/M09/T04`、`system/M17/T05`、`system/M16/T08` | 纲要。粗略判据：基线测量后、任何优化前合入预注册文件（工作量、输入、构建、频率/散热条件、重复次数、统计方法与负责人批准的阈值）；多个独立 CPU 密集 Job 同时进展，且一个真实计算作业内跨核拆分；1/2/4 核结果与单核逐位一致，记录墙钟、吞吐、累计 CPU、峰值内存与同步开销；按阈值判 PASS 或 FAILED，两者均结案；V：无（不新增内核入口）；启动条件：依赖列任务 COMPLETE。 | 性能优化（FAILED 时由负责人决定另立任务）；事后改阈值；满载 GUI/取消时延（`system/M08/T09`）；E03 复制/共享对照 | 纲要 |
| system/M08/T07 | 不依赖 UI/CAS 的合成 EL0 多核负载，QEMU 1/2/4 核与 Pi 5 四核收据 | `system/M08/T03`、`system/M08/T04`、`system/M15/T02`、`system/M15/T03` | 纲要。粗略判据：冻结矩阵 ≤6 行（跨核动态线程创建/退出/join、栈槽复用、shootdown 下 VM 撤权 completed 语义、饱和控制通道进展）；负载运行中统计迁移、取消、TLB shootdown 与 ASID 复用次数，对应专项场景引用 `system/M08/T02`、`system/M08/T03` 的矩阵行，不另建；QEMU 1/2/4 核 × 两种 TCG × 3 轮与 Pi 5 四核 3 次冷启动 PASS、资源回到基线；V：联合审核见 `system/V03/T05`（本任务为其功能侧前提）；启动条件：依赖列任务 COMPLETE。 | 硬件 litmus（`system/M08/T08`）；`system/V03/T05` 证明；性能（`system/M08/T06`）；固定时长的长时压力与资源归零门（`system/M17/T10`） | 纲要 |
| system/M08/T08 | Transaction、Publication、停止邮箱 3 个 litmus 在 Pi 5 四核上的结果计数表 | `system/M08/T01` | D1：开工记录冻结 3 个 litmus × 2 个版本（规定屏障/去屏障对照）的源码位置、禁止结果定义、迭代数、单次会话时长及一个备选布局。D2：同一精确镜像 3 次独立冷启动，每次 6 个变体各跑冻结迭代数，结果计数表与 build-id 入库。D3：带规定屏障的 3 个版本禁止结果计数为 0。D4：去屏障版本记录计数；为 0 时记 NOT OBSERVED（不是 FAILED），最多以备选布局重跑一次，不再调参。D5：每次会话前后记录 SoC 温度（不可读时写“不可读”），继电器 OFF 收据与 build-id 绑定。D6：V：联合审核见 `system/V03/T05`。 | 3 个 litmus 以外的内存模型穷举与弱内存证明（`system/V03`、`system/V08`）；内核级负载（`system/M08/T07`）；板级调度/回收矩阵（`system/M08/T04`） | M；≤3 PR |
| system/M08/T09 | Pi 5 四核满载下真实 GUI 输入→呈现与取消→终态的 p50/p95/p99/max 时延报告 | `system/M08/T06`、`system/M07/T04`、`system/M16/T08` | 纲要。粗略判据：预注册样本数与负责人批准的时延阈值；以 `system/M08/T06` 冻结的满载工作量测量，同时记录温度与降频状态；按阈值判 PASS 或 FAILED，两者均结案；V：无（不新增内核入口）；启动条件：依赖列任务 COMPLETE。 | 性能优化（FAILED 时由负责人决定另立任务）；事后改阈值；以串口代替真实 GUI；收益测量（`system/M08/T06`） | 纲要 |

### system/M09 文档、作业与 GUI 桥接

本里程碑交付 System 侧的文档服务、Job 服务、应用登记和图形/输入服务协议及 SDK，并完成 R03 串口 CAS 闭环（T04）、QEMU 协议闭环（T03）与真实 UI 和设备闭环（T07）。编辑、排版、布局、撤销命令与值的数学语义不在本里程碑，分别归 casxi-ui 与 casxi-cas。纯 EL0 服务不新增内核入口时，V 义务为无。

**退出条件：** 本节任务全部 COMPLETE；T04 的 R03 System 侧收据与 T07 的 R04 System 侧收据已在项目页登记。

**本节约束：**

- 真实显示/输入设备与真实 UI 的结论只出现在 T06、T07；T04 的 Pi 5 收据只覆盖串口路径；其余任务的关闭层次为主机与 QEMU。
- 时延在 T03、T05 只记录 p50、p95、max，不设门；阈值门只在 T07，阈值由负责人在测量前写入计划。
- 需要新 syscall 或新等待类型时停止并按 TS-07 上报，不在本节任务内实现内核机制。
- 需要解码、光栅化、排版或编辑模型代码时判定越界，转 casxi-ui 或登记发现。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| system/M09/T00 | 文档服务 v0：主机与设备共用源码、不做 I/O 的 Rust 文档模型库，EL0 文档服务与 doc-format v0 规格 | `system/M06/T01` | D1 doc-format v0 规格（内部存储格式，由本任务写定，不属 TS-07 第 8 项的负责人选型；对外交换格式归 system/M19/T01）入库，魔数、主/次版本、对象数与单对象字节上限写成数值；未知主版本拒绝、未知次版本可选字段跳过、截断或损坏拒绝，各有测试。D2 Document→Problem→Page→Region→Cell 与独立 Scratchpad 的增删改 API；同名变量跨 Problem 隔离、Scratchpad 复制入文档时同名冲突报错，各有测试。D3 变量值为（类型标签，不透明字节 ≤上限）并带 source/env/settings 三个版本号；提交在版本不符、Job 失败、已取消、已过期时拒绝；Cell 登记读集合，提交后直接与传递依赖标记过期，成环拒绝。D4 纯计算缓存键为（Cell，源版本，依赖版本向量，引擎版本），有条目数与字节上限及淘汰，版本变化后不命中。D5 QEMU 收据：EL0 客户经 IPC 建档→提交→保存到 tmpfs→重启文档服务→重开，逐字节一致。D6 V：无（不新增内核入口）。 | 类型化值模式与受控重算（system/M09/T09）；值的数学语义（casxi-cas）；撤销命令（casxi-ui）；持久介质与掉电恢复（system/M18/T00）；文档交换（system/M19/T01）；主机平台后端（system/M19/T00）；Pi 5（system/M09/T07） | M；≤3 PR |
| system/M09/T01 | Job 服务 v0：EL0 Job 服务、Rust SDK 与 worker 接口表（Rust 与 C 头文件） | `system/M06/T00`、`system/M06/T01`、`system/M06/T02`、`system/M05/T08` | D1 状态机 queued→running→completed/failed/cancelled/resource_exhausted 加 cancel_requested，终态唯一；完成与取消竞争、排队中取消各有确定性测试（主机、QEMU）。D2 请求字段固定（JobId、调用者、作用域、三个版本、输入、预算），源与依赖以 system/M06/T01 只读快照句柄传入。D3 stdout、诊断、产物三条有界队列，上限写进规格；洪泛时截断并报告丢弃字节数，终态不丢。D4 预算归账到 system/M06/T00 作用域：超限为 resource_exhausted，协作取消为 cancelled，超宽限期由 supervisor 强杀；取消确认、停算、回收分别上报；死循环（含 C FFI）、OOM、故障夹具各 20 次后内存、句柄、线程回到基线。D5 worker 接口表（≤10 个调用）发布 Rust 与 C 头文件，有 ABI 布局测试。D6 V：无（不新增内核入口）。 | 语言引擎 PAL 与移植（system/M14/T02 起）；跨核 worker 池与嵌套并行额度（system/M08/T05）；流式设备数据（system/M19/T02）；视图订阅（system/M09/T08）；Pi 5（system/M09/T04）；产物持久化（system/M18/T00） | M；≤4 PR |
| system/M09/T02 | 离屏 surface 服务与位图/字形资源上传接口及 SDK（EL0） | `system/M09/T00`、`system/M09/T01`、`system/M07/T02` | 纲要。粗略判据：surface create/map/damage 提交/destroy（≤2 种像素格式）有尺寸与字节配额，撤权或 destroy 后旧映射不可访问；裁剪矩形与离屏帧摘要比对；图片与字体只以已解码位图或字形图集上传，有单资源与总字节上限，服务不解码、不光栅化；QEMU EL0 客户收据；V：无（不新增内核入口）。启动条件：system/M09/T00、system/M09/T01、system/M07/T02 COMPLETE。 | 焦点、语义命令、剪贴板与视图生命周期（system/M09/T08）；排版、编辑、撤销与分屏布局（casxi-ui）；真实显示（system/M09/T06）；窗口管理与多窗口（system/M13/T00） | 纲要 |
| system/M09/T03 | QEMU 协议闭环：EL0 离屏或串口客户完成文件→文档→Job→结果→离屏视图→保存→重开 | `system/M09/T02`、`system/M09/T05`、`system/M09/T08` | 纲要。粗略判据：主机契约测试与 QEMU 收据分列；application-platform.md 例 1（改源后旧结果被拒）与例 3（长时输出时仍可编辑、可取消，超限强杀）在离屏客户上通过；保存→重启服务→重开后源、作用域与结果版本一致；长计算期间输入与取消时延只记录 p50、p95、max；闭环重复 20 次后内存与句柄回到基线；V：无（不新增内核入口）。启动条件：依赖 COMPLETE。 | 真实 UI、物理显示与输入设备（system/M09/T06、system/M09/T07）；例 2 绘图、时延阈值门与 Pi 5（system/M09/T07） | 纲要 |
| system/M09/T04 | R03 System 侧收据：锁定 casxi-cas 提交的 EL0 串口 CAS 程序经 Job 服务在主机、QEMU、Pi 5 逐项比对 | `system/M09/T01`、`system/M07/T01`、`system/M07/T02`、`system/M06/T02`、`system/M15/T00`、`system/M15/T09`、`system/M15/T03`、`system/M04/T05` | D1 按 submodule 规则锁定 casxi-cas 精确提交，R02 算例冻结清单（文件 @ 提交与条数）入库。D2 同一清单在主机、QEMU、Pi 5（精确镜像）输出逐字节一致，三份收据分列；有差异即判失败，不在本任务修 CAS。D3 串口经 EL0 会话流路由，发布镜像 ELF 符号检查确认不含内核诊断命令路径；总预算超限、协作取消、超限强杀各 1 个夹具，求值重复 100 次后内存与句柄回到基线。D4 按 R02 资源画像记录堆、镜像、bundle 所需大小；只调整容量常量并回归既有装载校验；需改装载结构时按 TS-07 第 3 项停止上报，由负责人以计划变更决定为本任务增加判据或另立任务。D5 IF-21 第 5、6 项：反汇编 CAS 可执行文件，确认 f64::mul_add 降为融合乘加、f64::sqrt 降为 FSQRT、无 fma/sqrt 库符号引用且可复现路径无 libm 调用，脚本与结果入库。D6 V：无（不新增内核入口）。 | GUI（system/M09/T07）；R02 之外的算例；CAS 正确性（casxi-cas 自验）；持久卷装载（system/M15/T07）；装载结构改动（按 D4 上报负责人）；CAS binary64 逐位夹具（system/M07/T04）；多核 Job（system/M08/T05） | M；≤3 PR |
| system/M09/T05 | 静态应用登记 v0：描述格式与解析器、服务名册与 epoch、生命周期处置表与默认放行的统一策略检查点 | `system/M09/T01`、`system/M09/T02`、`system/M06/T00`、`system/M15/T00` | 纲要。粗略判据：IF-11 描述字段固定（AppId、版本、最低 ABI、文档类型、语义命令、所需能力、资源配置），未知主版本、能力超限、字段超长拒绝；服务名册与 epoch，重启后旧 epoch 句柄被拒；激活/失焦/暂停/恢复/关闭对 Job 与视图的处置表逐条测试；GUI 只能停止本会话的 Job，supervisor 控制端点预留容量，队列满或服务失效时停止仍成功、终态明确，停止时延只记录；文件、Job、运行时、设备四类入口调用同一 IF-17 检查点，默认放行，注入拒绝策略时四类均拒绝；V：无（不新增内核入口）。启动条件：依赖 COMPLETE。 | 动态安装、卸载与签名包（system/M18/T02）；策略对象与受限模式（system/M18/T04）；网络入口接入检查点（system/M12/T02）；时延阈值门（system/M09/T07） | 纲要 |
| system/M09/T06 | 设备接入适配层：把 system/M16/T03、system/M16/T04 的驱动接到 surface、焦点与输入流 | `system/M09/T02`、`system/M09/T08`、`system/M16/T03`、`system/M16/T04` | 纲要。粗略判据：QEMU 用 system/M16/T04 已采用的显示/输入设备型号显示 surface，键盘事件进入焦点对象；Pi 5 开发显示与一把登记型号的 USB 键盘完成同样接入，三次冷启动；强杀显示或 HID 驱动后 surface 重建、焦点代次加一、旧事件被拒；撤权后访问旧映射触发故障；V：无（不新增内核入口）。启动条件：依赖 COMPLETE。 | 驱动实现与缺陷修复（system/M16/T03、system/M16/T04）；产品屏与产品键盘（IF-04/IF-05 选型后另立任务）；真实 UI 闭环（system/M09/T07） | 纲要 |
| system/M09/T07 | 真实 UI 与设备闭环（R04 System 侧）：casxi-ui 固定提交在 Pi 5 开发显示与登记型号 USB 键盘上的收据 | `system/M09/T03`、`system/M09/T04`、`system/M09/T06` | 纲要。粗略判据：application-platform.md 三个端到端例子在 Pi 5 上通过，三次冷启动；输入与取消时延阈值负责人决策已记录（测量前写入计划），测量结果对照阈值；主机预览与离屏客户不计入；V：无（不新增内核入口）。启动条件：依赖 COMPLETE，且 casxi-ui 有可锁定的固定提交。 | UI 组件实现（casxi-ui）；驱动修改（system/M16/T03、system/M16/T04）；std CAS/UI 与逐位夹具联合验收（system/M07/T04）；产品屏与键盘（IF-04/IF-05 选型后另立任务） | 纲要 |
| system/M09/T08 | 焦点代次、固定语义命令集、系统剪贴板与视图生命周期协议及 SDK（EL0） | `system/M09/T01`、`system/M09/T02` | 纲要。粗略判据：焦点有代次，投递到已销毁或已失焦对象的旧事件被拒；每页多个独立焦点的视图区域；语义命令固定为 EvaluateSelection、CancelJob、ZoomViewport、RunProgram、CheckProof 与系统外壳的全局停止/切换，全局停止在应用无响应时有效；单一系统剪贴板（类型标签与字节上限）有跨 Problem 复制测试；关闭视图不取消 Job，结果按版本批量投递，旧版本结果丢弃；QEMU EL0 客户收据；V：无（不新增内核入口）。启动条件：依赖 COMPLETE。 | 撤销命令、分屏布局策略与编辑模型（casxi-ui）；真实输入设备（system/M09/T06）；主机平台后端（system/M19/T00）；窗口管理（system/M13/T00） | 纲要 |
| system/M09/T09 | IF-12 类型化共享值模式与受控重算：版本化值编码、循环依赖诊断与供撤销使用的提交历史 | `system/M09/T00` | 纲要。粗略判据：值类型冻结清单（≤8 类：标量/符号、复数、向量/矩阵、带单位量、表格列、几何对象、采样序列、证明对象）各有版本化编码、大小上限与未知类型处理测试；计算设置参与结果版本；表格、几何与滑杆联动的循环依赖诊断与受控重算；提交历史可供 UI 撤销；V：无（不新增内核入口）。启动条件：system/M09/T00 COMPLETE，且 casxi-cas 与 casxi-ui 的值表示需求以固定提交登记。 | 值的数学语义、精确值与假设（casxi-cas）；撤销命令与编辑交互（casxi-ui）；跨文档库导入（system/M19/T01） | 纲要 |

### system/M10 POSIX/GNU、shell 与 Linux 兼容

本里程碑交付 CAP-22 要求的 POSIX/GNU 进程、信号、文件、locale 与时间语义，PTY、shell 与基础工具，未修改的静态与动态 Linux 程序兼容，以及设备本机编译工具链。基线由 T05 一次选定并经负责人批准，后续任务只对该冻结清单负责，T03 在清单上复跑汇总。除 T05 外，各任务在其验收依赖 COMPLETE 前保持纲要（共同前置为 system/M07/T08、system/M15/T03；T00 及依赖它的任务另需 system/M15/T04）。

**退出条件：** 本节任务全部 COMPLETE；T03 在 T05 冻结清单（引用哈希）上的 QEMU 与 Pi 5 复跑收据中每行为 PASS。

**本节约束：**

- 清单外接口、程序或测试的需求：停止，先经负责人批准修改 T05 清单并在迁移对照登记，不在任务内直接实现。
- system/M07/T00 只汇总其冻结输入；T05 选定组件（shell、基础工具、glibc 以外的库与测试套件）的版本、来源与许可，由首个使用该组件的本节任务细化时写入 D1 配置冻结（处置按 TS-12）；上游内部审计不做。
- 上游测试只跑清单选定的 ID；清单外失败登记为发现，不阻塞关闭。
- system/M10/T05 承接原 system/M07/T00 的 POSIX/GNU/Linux 矩阵选择，与其同受 ADR-0013 决策 6 暂停（暂停范围的这一延伸待负责人确认，见项目页 OD-08），暂停解除前不开工；解除条件同 system/M07 本节约束：ADR-0013 阶段 2–4 结束（system/M20/T02–system/M20/T04、system/M20/T06–system/M20/T08 COMPLETE），或负责人以新 ADR 提前解除。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| system/M10/T00 | 进程、线程与信号语义：T05 清单 process 与 signal 族经 glibc Casxi sysdeps 与受权 EL0 进程服务实现 | `system/M10/T05`、`system/M07/T08`、`system/M06/T01`、`system/M15/T03`、`system/M15/T04`、`system/M15/T12` | 纲要。粗略判据：清单 process 与 signal 族各行的选定测试在 QEMU 与 Pi 5 通过，含正例与错误码负例；fork/posix_spawn→exec→wait 重复 100 次后回到基线，子进程配额归父作用域；线程与同步经 glibc API 回归；信号投递与返回保存 FP 状态（IF-21 第 3 项）；变更合入后在 QEMU 与 Pi 5 重跑 CAS binary64 逐位夹具（IF-21 第 8 项，夹具未交付时记 NOT RUN）；机制在 EL1、语义在受权 EL0 服务；V：新入口义务登记为 OPEN 并运行影响检查。启动条件：依赖 COMPLETE。 | 文件、mmap、locale 与时间（system/M10/T06）；system/M07/T07 冻结 API 内的线程与同步机制（system/M07/T07、system/M07/T08）；用户异常上调机制（system/M15/T04）；Linux 二进制（system/M10/T02）；上游内部审计（不做） | 纲要 |
| system/M10/T01 | PTY/termios 服务、T05 选定的 shell 与基础工具名单在 Casxi 上交互运行 | `system/M10/T00`、`system/M10/T06`、`system/M06/T02` | 纲要。粗略判据：PTY 主从端、termios 规范与原始模式，^C、^Z 产生 SIGINT、SIGTSTP；shell 交互的管道、重定向、环境、PATH 搜索、退出码与作业控制（fg、bg、jobs、wait）；名单内工具与固定脚本集（≤20 个，含一个调用 make 的构建脚本，编译器用交叉产物）通过；GNU 扩展与上游测试按清单选定 ID，QEMU 与 Pi 5 各一份收据；V：无（不新增内核入口）。启动条件：依赖 COMPLETE。 | 名单外工具（改 system/M10/T05 清单）；本机编译（system/M10/T04）；信号机制（system/M10/T00） | 纲要 |
| system/M10/T02 | Linux ABI 入口与 T05 清单 linux-abi 族 syscall，用清单列出的未修改静态 AArch64 程序集验证 | `system/M10/T00`、`system/M10/T06` | 纲要。粗略判据：Linux ABI 与原生 ABI 分开识别；清单 linux-abi 族每个 syscall 有参数布局与错误码测试，清单外 syscall 返回 -ENOSYS 并记录；越权调用被拒；清单中静态程序集（名称、版本、SHA-256）未经修改在 QEMU 与 Pi 5 运行通过，故障或强杀后资源回到基线；原生移植另记；V：新入口义务登记为 OPEN 并运行影响检查。启动条件：依赖 COMPLETE。 | 动态链接程序（system/M10/T07）；socket 族 syscall（system/M10/T08）；Linux 显示协议（system/M13/T02）；清单外 syscall 与伪文件（改 system/M10/T05 清单） | 纲要 |
| system/M10/T03 | POSIX/GNU/Linux 兼容矩阵汇总门：在 T05 冻结清单上复跑选定测试并产出矩阵报告，不做实现 | `system/M10/T01`、`system/M10/T04`、`system/M10/T07`、`system/M10/T08`、`system/M11/T01`、`system/M12/T02`、`system/M07/T09`、`system/M07/T13` | 纲要。粗略判据：引用 system/M10/T05 冻结清单哈希，含网络与 dlfcn 接口行及 system/M07/T03、system/M07/T14 按清单规则转入的上游测试；QEMU 与 Pi 5 各一次脚本化复跑，收据入库；每行 PASS 或链接到开放的族任务或缺陷任务，非 PASS 行为 0 时关闭；差异与缺口公开，不以单个程序代表兼容；本任务不实现、不修复；V：无（不新增内核入口）。启动条件：依赖 COMPLETE。 | 实现与修复（各族任务及缺陷任务）；清单扩充（改 system/M10/T05，需负责人批准） | 纲要 |
| system/M10/T04 | 设备本机编译工具链：单一选定工具链的交叉构建产物装在持久卷上，在 Casxi 上编译、链接并运行固定样例 | `system/M10/T01`、`system/M11/T00`、`system/M07/T08`、`system/M15/T07` | 纲要。粗略判据：工具链选型（clang/lld 或 GCC/binutils，单一选择，含版本）负责人决策已记录（ADR）；工具链经 system/M15/T07 从持久卷装载；在设备上编译、链接并运行 C 程序、C++ 程序、共享库及其消费者、多文件 make 工程 4 个固定样例；设备与交叉产物比对一致或逐项解释；编译中 OOM 或强杀后回收，重复 10 次回到基线，QEMU 与 Pi 5 分列；V：无（不新增内核入口）。启动条件：依赖 COMPLETE。 | pip 原生扩展、PF-C 与 Lake 的消费验收（system/M14/T03、system/M14/T04、system/M14/T05）；Rust/Go 板上工具链（负责人另行决定） | 纲要 |
| system/M10/T05 | POSIX/GNU/Linux 基线选型提案与机器可读冻结清单（casxi-build），清单经负责人批准 | — | D1 选型提案入库：POSIX 版本与选项组、GNU 扩展范围、AArch64 Linux UAPI 与 glibc 版本、shell 与基础工具名单、上游测试套件，每项 ≤3 个候选并比较。D2 负责人决策已记录（ADR）。D3 D2 记录后，清单由选定标准与 glibc 版本的接口索引机械生成，生成脚本入库，行数 N 此时补记入开工记录（只补记一次，之后只减不增）；每行有接口族与归属任务 ID（本节任务或 system/M11/T00、system/M11/T01、system/M12/T00、system/M12/T03）。D4 每行的选定测试 ID 由生成脚本按 D1 选定测试套件的目录与命名规则机械匹配，无匹配的行标“无上游测试，需自写”，不逐行人工检索；静态、动态与网络 Linux 程序集（各 ≤5 个，名称、版本、SHA-256）列入；system/M07/T03、system/M07/T14 转入的测试以套件与目录规则列入。D5 负责人批准清单，清单文件 @ 提交与哈希写入计划。D6 V：无（不新增内核入口）。 | 选定组件的来源与许可登记（使用该组件的本节任务 D1）；接口语义审计（不做）；测试运行与实现（本节其余任务）；网络与 TLS 库选型（system/M12/T06）；本机工具链选型（system/M10/T04） | M；≤2 PR |
| system/M10/T06 | 文件、内存映射、locale 与时间语义：T05 清单 fs 与 locale-time 族映射到 system/M06/T01 文件服务与 glibc | `system/M10/T05`、`system/M07/T08`、`system/M06/T01`、`system/M15/T03`、`system/M15/T12` | 纲要。粗略判据：清单 fs 与 locale-time 族各行的选定测试在 QEMU 与 Pi 5 通过，含错误码负例；越权访问被拒，文件服务重启后旧描述符返回明确错误；mmap 经 glibc API 回归；locale 列表与时区数据按固定配方可复现生成；V：新入口义务登记为 OPEN 并运行影响检查。启动条件：依赖 COMPLETE。 | 进程、线程与信号（system/M10/T00）；受权 VM 机制（system/M15/T03）；正式持久文件系统（system/M18/T00）；上游内部审计（不做） | 纲要 |
| system/M10/T07 | 未修改的动态链接 AArch64 Linux 程序：经 glibc ld.so 运行 T05 清单列出的动态程序集 | `system/M10/T02`、`system/M11/T01` | 纲要。粗略判据：清单 linux-dyn 族各行通过；清单中动态程序集（名称、版本、SHA-256）未经修改在 QEMU 与 Pi 5 运行，含 dlopen 路径；syscall 增量经 T05 清单变更流程；故障或强杀后回收到基线；V：新入口义务登记为 OPEN 并运行影响检查。启动条件：依赖 COMPLETE。 | 装载器与插件机制（system/M11/T00、system/M11/T01）；socket 族（system/M10/T08）；桌面 Linux 程序（system/M13/T02）；Lean/Lake Linux 路径（system/M14/T09） | 纲要 |
| system/M10/T08 | Linux 网络 syscall：T05 清单 linux-net 族与清单列出的网络程序 | `system/M10/T02`、`system/M12/T00`、`system/M12/T04` | 纲要。粗略判据：清单 linux-net 族每个 syscall 有错误码测试；清单中网络程序未经修改在 QEMU 与 Pi 5 完成 TCP 与 UDP 通信；网络服务重启后返回明确错误；V：新入口义务登记为 OPEN 并运行影响检查。启动条件：依赖 COMPLETE。 | 协议栈与驱动（system/M12/T00、system/M12/T04）；IPv6 与 DNS（system/M12/T03）；TLS（system/M12/T01） | 纲要 |

### system/M11 动态装载与插件

本里程碑让 EL0 进程管理器经 PT_INTERP 启动 system/M07/T08、system/M07/T10 交付的 glibc ld.so，支持动态 ELF、共享库与 dlopen/dlsym/dlclose 插件。采用 glibc 的引用计数卸载语义，不自研装载器，不提供超越 glibc 的安全卸载。两项任务在 system/M07/T08、system/M07/T10、system/M15/T03 COMPLETE 前保持纲要。

**退出条件：** 本节任务全部 COMPLETE；T00 的 auxv、搜索与重定位类型清单和 T01 的固定插件夹具集在 QEMU 与 Pi 5 通过。

**本节约束：**

- 需要修改 rtld 时停止，在 system/M07/T10 登记缺陷，不在本节修改。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| system/M11/T00 | PT_INTERP 支持：EL0 进程管理器启动 glibc ld.so，装载动态程序及其 DT_NEEDED 共享库 | `system/M07/T08`、`system/M07/T10`、`system/M05/T09`、`system/M15/T03` | 纲要。粗略判据：auxv 固定 8 项（AT_PHDR、AT_PHENT、AT_PHNUM、AT_ENTRY、AT_BASE、AT_PAGESZ、AT_RANDOM、AT_HWCAP，HWCAP 如实）；DT_NEEDED 搜索 `RUNPATH`、`$ORIGIN`、`LD_LIBRARY_PATH` 与默认目录四种，各有正反测试；重定位类型冻结清单（≤10 项）各有测试，未知类型拒绝装载；符号版本冲突或缺失拒绝，构造析构顺序有测试；静态与动态 TLS 经 system/M07/T08、system/M07/T10 集成回归；重定位后无页同时可写可执行，代码缓存同步后执行正确；QEMU 与 Pi 5 通过；V：新入口义务登记为 OPEN 并运行影响检查。启动条件：依赖 COMPLETE。 | dlopen/dlclose（system/M11/T01）；动态 TLS 分配（system/M07/T10）；LD_PRELOAD、LD_AUDIT 等 ld.so 扩展（按 system/M10/T05 清单归属）；未修改的 Linux 动态程序（system/M10/T07） | 纲要 |
| system/M11/T01 | dlopen/dlsym/dlclose 插件生命周期：按 glibc 引用计数卸载语义的固定插件夹具集与回收收据 | `system/M11/T00` | 纲要。粗略判据：语义声明为最终 dlclose 后执行该库代码属未定义行为，系统只保证故障限于本进程（测试其他进程与内核不受影响）；dlopen/dlsym/dlclose 正例，缺库、版本冲突、缺符号经 dlerror 报告；4 线程×1000 次并发装卸与单线程 1000 次装卸后映射与句柄回到基线；__cxa_atexit 回调与析构在 dlclose 时执行，装载失败回滚；拒绝或显式标记加载时开启 flush-to-zero 的对象，插件回调返回后浮点环境与调用前一致（IF-21 第 4 项）；静态替代不算通过；V：无（不新增内核入口）。启动条件：system/M11/T00 COMPLETE。 | 超越 glibc 语义的安全卸载（负责人决策）；Python 与 Lean 插件验收（system/M14/T03、system/M14/T05）；Linux 二进制的 dlopen（system/M10/T07）；dlmopen 与链接命名空间（按 system/M10/T05 清单归属） | 纲要 |

### system/M12 网络与 TLS

本里程碑交付 EL0 网络驱动（QEMU virtio-net 与 Pi 5 RP1 以太网）、选定协议栈上的 IPv4/IPv6/TCP/UDP/socket/DNS、选定 TLS 库与证书验证、网络校时，以及 QEMU 与 Pi 5 的联网恢复联合验收。协议栈与 TLS 库由负责人按 T06 提案决定，熵与挂钟复用 system/M16/T05，网络入口接入 system/M09/T05 的统一检查点。除 T06 外，各任务在依赖 COMPLETE 前保持纲要。

**退出条件：** 本节任务全部 COMPLETE；T02 冻结场景矩阵每格有 PASS 收据。

**本节约束：**

- 驱动与网络服务在 EL0 驱动域（ADR-0015 决策 5）；不自研协议栈，除非 T06 的负责人决策另定。
- 联合验收中失败的格只开缺陷任务给 T00、T01、T03、T04、T05，不在 T02 内修。
- Pi 5 链路与 DMA 问题归 T04 或 system/M16 的任务，不在 T00、T01、T03 中排查。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| system/M12/T00 | QEMU 网络 v0：EL0 virtio-net 驱动、选定协议栈的网络服务与 libc socket 适配（IPv4/TCP/UDP） | `system/M12/T06`、`system/M06/T00`、`system/M05/T10`、`system/M07/T02`、`system/M15/T00` | 纲要。粗略判据：virtio-net 驱动沿用 system/M06/T04 的 EL0 VirtIO 模式；静态 IPv4 与 DHCPv4 客户端；TCP 往返 100 MiB 校验一致、UDP 回显、连接建立/关闭 1000 次后资源回到基线；libc socket 阻塞、非阻塞与 poll 超时，每进程 socket 数与缓冲配额，超限拒绝；网络服务强杀重启后旧句柄失效并返回明确错误；V：无（不新增内核入口）。启动条件：依赖 COMPLETE。 | IPv6 与 DNS（system/M12/T03）；Pi 5 RP1 以太网（system/M12/T04）；TLS（system/M12/T01）；选型（system/M12/T06）；Linux socket ABI（system/M10/T08） | 纲要 |
| system/M12/T01 | TLS 库与证书：T06 选定的 TLS/密码库在 Casxi 上构建运行，接熵源、socket 与系统 CA bundle | `system/M12/T00`、`system/M12/T06`、`system/M06/T02`、`system/M16/T05` | 纲要。粗略判据：按 T06 决策固定库、版本、协议版本与密码套件；上游测试只跑选定 ID 子集（QEMU）；客户端有效证书成功，过期、主机名不符、CA 不受信三种拒绝；服务端接受主机客户端，握手超时与断连返回明确错误，重试由应用发起；熵源不可用或挂钟未知时按 system/M16/T05 契约明确失败；CA bundle 路径与更新归属写入文档；线程 TLS 与传输层 TLS 不混淆；V：无（不新增内核入口）。启动条件：依赖 COMPLETE。 | 网络校时（system/M12/T05）；密钥能力与信任存储边界（system/M18/T01）；Go 标准库 TLS 栈（system/M07/T13） | 纲要 |
| system/M12/T02 | 联网与恢复联合验收：冻结场景矩阵在 QEMU 与 Pi 5 上各跑一次的联合收据 | `system/M12/T01`、`system/M12/T03`、`system/M12/T04`、`system/M12/T05`、`system/M06/T03`、`system/M09/T05` | 纲要。粗略判据：冻结矩阵（≤50 格）入库：{QEMU, Pi 5}×{TCP, UDP, DNS, TLS 客户端, TLS 服务端}×{正常, 链路断开 10 s 后恢复, DNS 不可达, 证书无效, 网络服务强杀重启}，去掉不适用格；每格 PASS 收据且结束后资源回到基线；另加 1 格：注入拒绝策略时网络入口经 system/M09/T05 检查点被拒（IF-17）；模拟网络与实际设备分列；V：无（不新增内核入口）。启动条件：依赖 COMPLETE。 | 缺陷修复（system/M12/T00、system/M12/T01、system/M12/T03、system/M12/T04、system/M12/T05）；策略对象与受限模式（system/M18/T04）；资源交换（system/M19/T01）；长时压力（system/M17/T10） | 纲要 |
| system/M12/T03 | IPv6 与 DNS：选定协议栈上的 IPv6 TCP/UDP 与 getaddrinfo 存根解析器 | `system/M12/T00` | 纲要。粗略判据：IPv6 静态地址与 SLAAC 上 TCP、UDP 与主机对端互通；向固定 DNS 服务器解析 A/AAAA 记录；超时与 NXDOMAIN 返回明确错误；异步等待经 poll；QEMU 收据；V：无（不新增内核入口）。启动条件：依赖 COMPLETE。 | Pi 5 链路（system/M12/T04）；TLS（system/M12/T01）；Linux socket ABI（system/M10/T08） | 纲要 |
| system/M12/T04 | Pi 5 RP1 以太网 EL0 驱动：DMA 经 system/M16/T00、system/M16/T09 授权，接入 T00 的网络服务 | `system/M12/T00`、`system/M16/T00`、`system/M16/T07`、`system/M16/T09` | 纲要。粗略判据：RP1 以太网驱动在 EL0 驱动域，按 ADR-0015 决策 5 列入可信基；链路建立；T00 与 T03 的测试集在 Pi 5 通过；驱动强杀后先停止 DMA 并确认排空再重启；Pi 5 三次冷启动；V：无（不新增内核入口）。启动条件：依赖 COMPLETE。 | DMA 授权与排空机制（system/M16/T00）；PCIe 入站窗口与 bus master 授权（system/M16/T09）；RP1 总线管理（system/M16/T07）；QEMU 网络（system/M12/T00） | 纲要 |
| system/M12/T05 | 网络校时：SNTP 客户端经受信服务写入 system/M16/T05 挂钟 | `system/M12/T00`、`system/M16/T05` | 纲要。粗略判据：对固定服务器校时并记录偏差；服务器不可达时挂钟状态明确；只有受信服务持有写挂钟的权限；QEMU 与 Pi 5 收据；V：无（不新增内核入口）。启动条件：依赖 COMPLETE。 | 认证校时协议（负责人决策）；RTC 与熵源（system/M16/T05）；TLS（system/M12/T01） | 纲要 |
| system/M12/T06 | 网络协议栈与 TLS/密码库选型比较提案（casxi-build 提案文档），结果为负责人决策 | — | D1 协议栈与 TLS/密码库各 ≤3 个候选（含版本），按固定准则比较：许可、C ABI 与消费方需求（CPython ssl、Go、Rust）、依赖闭包规模、EL0 移植面、IPv6/DNS 支持、维护状态。D2 写明不自研协议栈的前提与例外条件。D3 列出 system/M12/T00、system/M12/T01 细化所需的固定参数（版本、启用协议版本与密码套件）。D4 负责人决策已记录（ADR）。D5 V：无（不新增内核入口）。 | 移植、实现与测试运行（system/M12/T00、system/M12/T01）；选定库的来源与许可登记（system/M12/T00、system/M12/T01 细化时写入 D1 配置冻结） | S；1 PR |

### system/M13 桌面应用框架

本里程碑为所选桌面框架交付 Casxi 平台后端与 SDK，并以原生路径的真实应用和未修改的 Linux 桌面程序分别验收。框架、显示协议与渲染后端由负责人按 T03 提案决定。除 T03 外，各任务在依赖 COMPLETE 前保持纲要。

**退出条件：** 本节任务全部 COMPLETE；T00、T01、T02、T04 的收据使用 T03 决策中的同一框架版本。

**本节约束：**

- 框架后端或兼容层的缺口登记到 T00 或 system/M10 的对应任务，不在 T01、T02 内补。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| system/M13/T00 | 框架平台后端：按 T03 冻结的后端接口清单实现，框架自带固定示例在 QEMU 运行 | `system/M13/T03`、`system/M09/T03`、`system/M11/T01`、`system/M10/T00`、`system/M10/T06`、`system/M07/T09` | 纲要。粗略判据：T03 后端接口清单中标为 T00 的各项实现，含窗口创建/缩放/关闭、事件循环接入 Casxi 等待、键盘与文本输入、文字与固定目录字体、剪贴板接 system/M09/T08、文件对话框接文件服务；框架自带 3 个固定示例在 QEMU 运行，至少一个同时打开 2 个窗口；示例进程强杀后 surface 与句柄回收；V：无（不新增内核入口）。启动条件：依赖 COMPLETE。 | SDK 打包（system/M13/T04）；真实应用与 Pi 5（system/M13/T01）；Linux 二进制路径（system/M13/T02）；清单中经负责人批准延后的项（按 T03 决策归属） | 纲要 |
| system/M13/T01 | 真实桌面应用：2 个冻结应用（新写参考应用与固定版本开源应用移植）在 QEMU 与 Pi 5 上的场景收据 | `system/M13/T00`、`system/M13/T04`、`system/M12/T02`、`system/M09/T06` | 纲要。粗略判据：应用名单与版本冻结入计划，共 2 个；场景：两个窗口互相复制、文件打开与保存往返一致、一次 HTTPS 请求、后台任务运行时界面可交互可取消；应用崩溃不影响其他应用与服务，关闭后资源回到基线；QEMU 与 Pi 5 开发显示各一份收据，离屏或主机预览不替代；V：无（不新增内核入口）。启动条件：依赖 COMPLETE。 | 第三个应用；Linux 二进制（system/M13/T02）；产品屏（IF-05 选型后另立任务）；后端缺口（system/M13/T00） | 纲要 |
| system/M13/T02 | 桌面 Linux 二进制路径：冻结的未修改 Linux 桌面程序集经兼容层与选定显示协议子集运行 | `system/M13/T01`、`system/M10/T07` | 纲要。粗略判据：程序集（≤3 个，固定构建与 SHA-256）与所需显示协议子集（按 T03 决策）冻结；程序在 QEMU 与 Pi 5 启动、接受输入、保存文件，关闭后资源被回收；窗口、输入、文件、网络与回收行为按 T01 的场景验收，与原生路径分别记录；新增 syscall 走 system/M10/T05 清单变更流程；V：无（不新增内核入口）。启动条件：依赖 COMPLETE。 | 显示协议子集外的协议与 dbus 等接口（负责人决策）；syscall 实现（system/M10/T02、system/M10/T07） | 纲要 |
| system/M13/T03 | 桌面框架、显示协议与渲染后端选型比较提案（casxi-build 提案文档），结果为负责人决策 | — | D1 候选 ≤3 个（含版本），按固定准则比较：许可、所需 C++/Rust 运行时、依赖闭包规模、平台后端移植面、与 system/M09 surface/焦点协议的对接方式、Linux 路径所需显示协议子集。D2 每个候选列出后端接口冻结清单（≤40 项），每项标为 T00 实现或延后，延后项写明理由。D3 写明 SDK 内容（sysroot、模板工程、文档）。D4 负责人决策已记录（ADR），含延后项的归属。D5 V：无（不新增内核入口）。 | 后端实现与 SDK（system/M13/T00、system/M13/T04）；选定框架的来源与许可登记（system/M13/T00 细化时写入 D1 配置冻结） | S；1 PR |
| system/M13/T04 | SDK 打包：框架 sysroot、模板工程与开发文档，模板工程交叉构建并在 QEMU 运行 | `system/M13/T00` | 纲要。粗略判据：SDK 内容与版本清单入库；模板工程交叉构建并在 QEMU 运行；SDK 只引用 T00 已实现的后端接口；V：无（不新增内核入口）。启动条件：system/M13/T00 COMPLETE。 | 后端实现（system/M13/T00）；应用开发与移植（system/M13/T01）；本机编译（system/M10/T04） | 纲要 |

### system/M14 Python、Lean 与运行时联合验收

交付目标平台上的真实 Python（CPython 标准库、包安装、原生扩展与交互门分任务按冻结清单验收）、形式化工具的本地编译/运行/检查（PF-C/PF-R/PF-K）、Lean/Lake 原生与未修改 Linux 路径工程，以及稳定 ABI 基线和平台联合验收。CAP-13 的 CPython 生态目标由 system/M14/T03、system/M14/T11–system/M14/T13 分段承接，引擎、版本与库集由负责人以 ADR 决定。

**退出条件：** 本节任务全部 COMPLETE；核对 2 项已有关闭记录：（1）system/M14/T03、system/M14/T11、system/M14/T12、system/M14/T13 的关闭记录合起来覆盖运行时契约 PY 门各行的 QEMU 与 Pi 5 结论；（2）system/M14/T04 的关闭记录给出 PF-C/PF-R/PF-K 三门结论。

**本节约束：**

- system/M14/T00、system/M14/T08 按 ADR-0013 决策 6 暂停，保持 BLOCKED；解除条件：ADR-0013 阶段 2–4 结束（system/M20/T02–system/M20/T04、system/M20/T06–system/M20/T08 COMPLETE），或负责人以新 ADR 提前解除；暂停期间其他任务不承接二者的审计范围。
- Python 引擎、Lean 版本与库集、形式化系统和生态样例包名单由负责人以 ADR 决定；任务内不比较新候选。
- 生态样例包、Lean 库集与原生提供者中不在 system/M14/T00 冻结输入内的组件，其版本、来源与许可由 system/M14/T03、system/M14/T05、system/M14/T12 细化时写入 D1 配置冻结（处置按 TS-12）。
- 审计与配置冻结任务不执行上游测试、不做宿主或 guest 构建、不写补丁。
- 主机结果不计设备验收；QEMU 与 Pi 5 结果分列。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| system/M14/T00 | M14 引擎审计登记簿 v1（单一机器可读文件）及分派表，由既有审计记录机械汇总 | — | D1：冻结输入清单（开工记录列出既有 Python/Lean 审计 JSON、2026-10-11 至 2026-10-26 历史记录，及开工时已 COMPLETE 的 system/M14/T08 配置冻结清单（ADR-0015 决策 6），≤61 个文件），机械汇总为登记簿：每行聚合一个组件、版本或配置，≤300 行，行数 N 写入开工记录；既有明细（标准库 249 行分区、packaging、provider、backend、ctypes/mmap 与 Lean 150 家族记录）只作行的引用。D2：每行处置为 KNOWN、HANDOFF 或 UNKNOWN（TS-12）；HANDOFF 写明未关闭接收任务的 ID，接收任务已细化时另写判据号、为纲要行时写“纲要”，可按接收任务整组 HANDOFF；UNKNOWN 登记为发现。D3：既有 CPython overlay、libffi/ctypes 补丁与宿主资格记录登记为接收任务输入。D4：需负责人决定的行（含 Python 引擎、Pygments 范围、truststore 信任 backend、Lean 库集）列为决策清单（≤15 项）提交。D5：Rust 校验器检查行数等于 N 且每行有处置，`cargo xtask check` 通过。D6：V：无（不新增内核入口）。 | 新审计批次与模块深映射、上游测试执行与源码自举、补丁（由接收任务承担，如 system/M14/T03、system/M14/T11）；pip 测试根选择（system/M14/T11）；引擎比较（负责人） | M；≤2 PR |
| system/M14/T01 | system/M14/T08 冻结样例的主机参考记录：输出、诊断、产物格式与资源参考 | `system/M14/T08` | D1：样例集与版本与 system/M14/T08 冻结清单一致（文件摘要对应）；一致时复用 2026-10-11 主机收据，不重跑。D2：主机上 Python 同源样例正确输出、Lake 原生构建/运行/任务/子进程、证明公理检查与错误证明拒绝诊断有收据。D3：每个样例的编译产物格式（字节码或 Lean→C→本机程序）有记录。D4：每个样例峰值 RSS 与耗时各测 3 次，记录中位数。D5：V：无（不新增内核入口）。 | 完整应用库集与资源压力（system/M14/T03、system/M14/T05）；目标机运行（system/M14/T02、system/M14/T10）；包安装（system/M14/T11）；性能阈值（负责人） | S；1 PR |
| system/M14/T02 | 按 system/M14/T08 冻结引擎与最小配置在 QEMU 与 Pi 5 运行冻结 Python 脚本的垂直样例记录 | `system/M14/T01`、`system/M07/T02`、`system/M09/T01`、`system/M15/T03` | 纲要。粗略判据：实验 v0 下真实源码经 EL0/SVC/PAL 运行，输出与 system/M14/T01 一致；异常带源位置；无限循环可外部停止；堆上限触发 MemoryError 后进程回收；重复运行资源回到基线；峰值堆/栈/存储与耗时有记录；可信同域探针单独标记，不替代最终 EL0 工作者；启动条件：依赖 COMPLETE。 | Lean 样例（system/M14/T10）；标准库矩阵（system/M14/T03）；pip 与原生扩展（system/M14/T11、system/M14/T12）；稳定 ABI（system/M14/T06） | 纲要 |
| system/M14/T03 | 原生 CPython 构建配方及按冻结标准库分区与测试清单的运行报告 | `system/M14/T00`、`system/M14/T02`、`system/M07/T07`、`system/M10/T00`、`system/M10/T06`、`system/M15/T07`、`system/M04/T05`、`system/M16/T05` | 纲要。粗略判据：configure 与构建配方固定；以 system/M14/T00 登记簿 HANDOFF 行冻结模块分区与测试清单；每行状态为 PASS、上游明确不适用或列明的已知失败；源码与用户模块导入；CPython 经 system/M16/T05 的统一熵与挂钟接口接入；QEMU 与 Pi 5 分列；启动条件：依赖 COMPLETE 且通过线经负责人确认。 | venv、pip 与隔离构建（system/M14/T11）；原生扩展与生态包（system/M14/T12）；GUI 联动与交互门（system/M14/T13）；Linux 路径 CPython（system/M10/T02） | 纲要 |
| system/M14/T04 | 冻结样例集在 QEMU 与 Pi 5 的 PF-C、PF-R、PF-K 三门记录 | `system/M14/T10`、`system/M09/T03`、`system/M04/T05`、`system/M07/T07`、`system/M10/T00`、`system/M10/T06`、`system/M10/T04`、`system/M15/T07` | 纲要。粗略判据：形式化系统与版本的负责人决策已记录（ADR）；冻结样例集（正确定理、错误证明、含未完成项、额外公理、损坏产物、语法与类型错误，≤12 个）；PF-C 在设备上从本地源码与固定依赖编译，C 中间代码完成本地编译/链接；PF-R 运行产物并检查输出、退出、停止与预算；PF-K 由独立受限 checker 逐个接受或拒绝，结果绑定 checker/逻辑版本、公理与未完成项；三门分列 QEMU 与 Pi 5；V：对应 system/V04/T03 的声明边界，分别关闭；启动条件：依赖 COMPLETE 且 ADR 已记录。 | Lake 工程（system/M14/T05）；Linux 路径（system/M14/T09）；文档服务展示（system/M09/T03）；内核发布证明（system/V04/T03） | 纲要 |
| system/M14/T05 | 冻结 Lake 工程在设备上的原生构建、运行、检查与离线重建记录 | `system/M14/T04`、`system/M10/T01`、`system/M10/T04`、`system/M11/T01`、`system/M12/T02`、`system/M15/T07` | 纲要。粗略判据：工程（名称与提交）经负责人确认后冻结，含外部 git 依赖、extern C 库、共享库目标、动态插件、调用子进程/shell 的 Lake 脚本各 1 个；库导入、本地 C 编译/链接、运行与 PF-K 检查；在线获取依赖一次、离线重建一次，产物摘要一致；网络与 TLS 错误给出诊断；V：对应 system/V04/T03 的声明边界，分别关闭；启动条件：依赖 COMPLETE。 | Lean 库集扩展（负责人决策）；Linux 路径（system/M14/T09）；PF 三门样例（system/M14/T04）；性能 | 纲要 |
| system/M14/T06 | 版本化 ABI/协议与支持范围说明 v1、合规测试，及发布配置上的真实运行时样例记录 | `system/M14/T03`、`system/M14/T04`、`system/M07/T04`、`system/M07/T03`、`system/M07/T14`、`system/M07/T15` | 纲要。粗略判据：冻结 syscall 号、寄存器约定、错误码与 PAL 接口版本；合规测试对每个 syscall 与 PAL 接口各有正反用例；真实 Python 与 PF-C→PF-R 加 PF-K 各至少一组在发布配置上走 EL0/SVC/PAL；std、源码移植与 UI/CAS 路径引用依赖任务关闭记录；支持范围分列 QEMU 与 Pi 5，不覆盖未验环境；ABI 差异检查接入 `cargo xtask check`；启动条件：依赖 COMPLETE。 | 新机制与缺失依赖的实现（登记发现，归所属任务）；兼容矩阵（system/M10/T03）；性能 | 纲要 |
| system/M14/T07 | 引用各依赖验收记录的平台联合验收清单与重跑报告，不含新实现 | `system/M14/T00`、`system/M14/T05`、`system/M14/T06`、`system/M14/T09`、`system/M14/T12`、`system/M14/T13`、`system/M07`、`system/M08`、`system/M09`、`system/M10`、`system/M11`、`system/M12`、`system/M13`、`system/M06`、`system/M15`、`system/M16/T00`、`system/M16/T01`、`system/M16/T02`、`system/M16/T03`、`system/M16/T04`、`system/M16/T05`、`system/M16/T07`、`system/M16/T08`、`system/M16/T09`、`system/M16/T10`、`system/M16/T11`、`system/M16/T12`、`system/M18` | 纲要。粗略判据：开工时冻结联合验收清单（每行引用一个依赖任务的关闭记录，覆盖 CAS/绘图/所选 FFI、兼容矩阵、Python/证明/Lean/桌面、故障恢复、持久化与版本组合）；只按清单重跑，不做实现或修复；清单行均 PASS 时关闭；出现失败行时登记发现并按 TS-07 停止，由负责人以计划变更为失败行另立任务；以 QUALIFIED 关闭须负责人决策已记录（ADR）；system/M16/T06 是否列入由负责人决定（列入时加依赖）；启动条件：依赖 COMPLETE。 | 修复与实现（所属任务）；热点优化准入（system/M14/T14）；整机热/电源/能耗与 R05/R06 联验（system/M14/T15） | 纲要 |
| system/M14/T08 | 首个 Python 与 Lean 垂直样例的引擎配置冻结清单（单文件） | `system/M07/T05` | D1：负责人决策已记录（ADR）：首个样例的 Python 引擎与版本及 Lean 版本；本任务只提交一页比较提案（候选取自既有记录：CPython 3.14.8 最小静态配置、MicroPython v1.27.0、Lean 4.34.1），不新做调查。D2：样例即 system/M14/T01 现有样例，清单列出路径与摘要。D3：Python 模块闭包与 Lean 链接闭包从 system/M14/T01 复用的 2026-10-11 主机构建产物机械导出，行数冻结写入清单；该产物不足以导出时停止上报（TS-07 第 4 项），不新做宿主构建。D4：每行记版本、来源、许可与 PAL 需求，处置为 KNOWN、HANDOFF 或 UNKNOWN；原生提供者各一行，记链接移植或确定失败契约，需换库的行并入 D1 决策。D5：Rust 校验器检查行数与处置，`cargo xtask check` 通过。D6：V：无（不新增内核入口）。 | 闭包外模块（system/M14/T03）；pip（system/M14/T11）；原生扩展（system/M14/T12）；Lake 与 Lean 库集（system/M14/T05）；上游测试执行（system/M14/T03） | M；≤2 PR |
| system/M14/T09 | 官方 Linux aarch64 Lean/Lake 发行包经兼容层构建、运行与检查 system/M14/T05 冻结工程的记录 | `system/M14/T05`、`system/M10/T07` | 纲要。粗略判据：使用固定摘要的官方发行包，不重新编译；冻结工程构建、运行与检查通过；与原生路径的产物差异有记录，两条路径分别验收；兼容层缺陷登记到 system/M10/T02 或 system/M10/T07；Lake 需经 Linux 网络 syscall 获取依赖时，细化时加依赖 system/M10/T08；启动条件：依赖 COMPLETE。 | 修改 Lean；修复兼容层（system/M10/T02、system/M10/T07）；性能 | 纲要 |
| system/M14/T10 | 主机 Lean→C 交叉编译的静态 ELF 在 QEMU 与 Pi 5 运行的 Lean 垂直样例记录 | `system/M14/T01`、`system/M07/T02`、`system/M09/T01`、`system/M15/T03` | 纲要。粗略判据：主机侧编译明确标注，不计 PF-C；GMP、libuv 等提供者按 system/M14/T08 处置链接或确定失败；输出与 system/M14/T01 一致；停止与重复运行回收；峰值堆/栈/存储与耗时有记录；目标上的证明检查留给 system/M14/T04；启动条件：依赖 COMPLETE。 | 设备上编译与 PF 三门（system/M14/T04）；Lake（system/M14/T05）；Python 样例（system/M14/T02） | 纲要 |
| system/M14/T11 | 目标上 venv、ensurepip 与 pip 的安装、卸载与隔离构建记录（离线 wheelhouse 与 TLS 索引） | `system/M14/T03`、`system/M12/T01` | 纲要。粗略判据：venv 创建与隔离；sdist 与 wheel 安装、卸载，隔离构建及其构建后端；冻结的 pip 测试根清单（取自 system/M14/T00 登记簿，Pygments 根按负责人决策处置）在目标上通过；TLS 证书错误给出诊断；QEMU 与 Pi 5 分列；启动条件：依赖 COMPLETE。 | 原生扩展（system/M14/T12）；TLS 库实现（system/M12/T01）；引擎修改（system/M14/T03） | 纲要 |
| system/M14/T12 | C/C++ 原生扩展的设备上构建与导入，及冻结生态样例包的安装、导入与运行记录 | `system/M14/T11`、`system/M11/T01`、`system/M10/T04` | 纲要。粗略判据：样例包名单与版本在细化时冻结（起点为运行时契约点名的 NumPy、SymPy，增减经负责人）；样例包安装、导入并运行冻结脚本；设备上构建一个 C 扩展并导入，C API/稳定 ABI 扩展动态装载；扩展崩溃时隔离并回收；兼容声明绑定包版本与 ABI；QEMU 与 Pi 5 分列；启动条件：依赖 COMPLETE。 | 名单外第三方包兼容声明（不做）；设备编译器（system/M10/T04）；插件装卸语义（system/M11/T01） | 纲要 |
| system/M14/T13 | 完整配置 CPython 的 I/O、异常、停止、堆耗尽、重复回收与 GUI 联动、保存重开场景记录 | `system/M14/T03`、`system/M09/T07` | 纲要。粗略判据：冻结场景清单（≤8 项：标准流 I/O、源位置异常、无限循环停止、堆耗尽、重复运行回收、GUI 联动、保存重开），每项有正反用例；按运行时契约 PY 门行判定；QEMU 与 Pi 5 分列；启动条件：依赖 COMPLETE。 | GUI 实现（casxi-ui）与真实 UI 闭环（system/M09/T07）；最小配置样例（system/M14/T02） | 纲要 |
| system/M14/T14 | 热点优化准入记录：Rust/内建函数/汇编差分、ABI、抢占与迁移检查及 Pi 5 微基准 | `system/M17/T05` | 纲要。粗略判据：基线后、优化前冻结阈值（负责人确认）；Rust 参考、内建函数与汇编实现差分一致；ABI 与抢占/迁移下寄存器及浮点状态检查；Pi 5 微基准与真实负载达到冻结阈值；启动条件：出现首个热点优化候选且依赖 COMPLETE。 | CAS 算法（casxi-cas）；PERF-01 基线（system/M17/T05）；应用多核收益（system/M08/T06） | 纲要 |
| system/M14/T15 | 整机热、电源与能耗联合验收记录（与 R05/R06 联验） | `system/M16/T08`、`system/M08/T06` | 纲要。粗略判据：冻结场景（空闲、交互、四核满载）下的整机温度、供电与能耗记录；与 R05 供电样机、R06 实际续航的测量口径对齐并分列；阈值由负责人确认；启动条件：依赖 COMPLETE 且 R05 样机可用。 | 温控与降频策略实现（system/M16/T02、system/M16/T08）；电源硬件设计（casxi-hardware） | 纲要 |

### system/M15 通用内核机制与常驻系统

本里程碑把固定诊断剧本中的机制推广为常驻、可配置的通用系统机制：常驻 root 与服务拓扑、统一 SVC 分派、EL0 创建授权、容量与配额、动态线程与原生等待、受权 VM 与用户拷贝、用户上调、栈界、发布 profile、SMP 与设备合并镜像以及大映像装载。现有 M05/M06 的 PASS 是串口诊断命令触发的 EL1 控制器剧本在固定容量下取得的，本里程碑不追认它们为通用能力，也不改写其历史范围。新增 syscall 与权限种类同批登记 OPEN 义务（入口与错误码以各任务行入库的表为准，见 [交叉门](#形式化主线与功能主线的交叉门)）；改动已登记义务覆盖的源码时，受影响既有证明按 [触发检查](../../../docs/governance/proof-development.md#触发检查) 重验，或按触发检查写豁免记录（门恢复期之外另登记 `system/V07` 重验任务行），不在本节任务内修复证明、门或工具。

**退出条件：** 本节任务全部 COMPLETE；核对 3 项已有任务结果，不另行运行：（1）`system/M15/T00` D1 收据显示 QEMU 与 Pi 5 默认 profile 镜像冷启动不读串口字节即进入常驻 root；（2）`system/M15/T08` D1 的分派表一致性检查在 `cargo xtask check` 中；（3）`system/M15/T00` D4 与 `system/M15/T06` 的诊断符号检查通过（合并镜像上的重跑由 `system/M15/T13` 承担）。

**本节约束：**

- 原有串口诊断套件在 diag profile 下原样保留；是否另经常驻路径回归待负责人决定（项目页 OD-31），决定前不迁移。常驻路径只写各任务冻结场景的 Rust 套件；诊断套件的 Rust 改写按 `system/M20/T02` 移交清单归 `system/M20/T04`–`system/M20/T08`。
- 除 `system/M15/T13` 外，本节任务只验收单核；跨核行为在 `system/M08/T07` 验收。
- 本节任务按验收依赖列开工，不以共享线程组停止、激活准入或 owner 定理的证明闭包为前置，也不新增诊断 profile。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| system/M15/T00 | 默认 profile 镜像冷启动不读串口即进入常驻 EL0 root，常驻文件、块、流、UART 四服务，附 Rust 常驻套件 | `system/M05`、`system/M06`、`system/M04/T05`、`system/M20/T01` | D1 开工记录冻结服务拓扑（4 个服务、启动顺序、就绪握手、退避表与重启上限）；QEMU 与 Pi 5 默认镜像冷启动全程无串口输入进入 root，四服务按拓扑顺序完成就绪握手，收据记录顺序与 epoch；Pi 5 用同一精确镜像三次冷启动。D2 每个服务各注入 1 次崩溃：按退避表重启，超过上限进入降级态；持旧 epoch 句柄的调用返回固定错误码。D3 casxi-tools 中的 Rust 常驻套件场景为冻结清单（开工记录列出，≤12 项），QEMU PASS。D4 src/user/*/controller.rs 的诊断控制器（当前 15 个）与串口命令分派只在 diag feature 下编译；默认 profile ELF 经符号检查不含开工记录冻结的诊断符号模式；关闭批在 diag profile 下运行开工记录冻结的现有诊断套件（≤30 个记录，按 T03 清单的记录 id 计）并 PASS，main 已知失败按编号引用。D5 V：新入口义务登记为 OPEN 并运行影响检查。 | SVC 分派表与单一等待 owner（system/M15/T08）；EL0 创建授权（system/M15/T09）；容量与配额（system/M15/T01）；release ELF 检查（system/M15/T06）；M05/M06 诊断套件经常驻路径回归（待负责人决定，见项目页 OD-31）；诊断剧本不迁移，套件改写按 system/M20/T02 移交清单归 system/M20/T04–system/M20/T08 | M；≤4 PR |
| system/M15/T01 | 集中的编译期容量配置（默认 64 进程、256 线程）、ASID 代次翻转与按调用域收取的元数据配额 | `system/M15/T09` | D1 容量常量集中一处，开工记录写定各项默认值（进程 ≥64、线程 ≥256，endpoint、notification、capability 槽数写定）；满容量创建再销毁 3 轮，计数归零。D2 ASID 代次翻转：测试构建缩小 ASID 宽度触发 ≥2 次翻转，旧代次进程恢复运行前重新分配并全局 TLBI。D3 每类对象创建扣调用域的元数据、页与队列配额，超配额返回固定错误且状态不变，每类 1 个负例。D4 开工记录列出的 OOM 保留量与失败原子性测试（冻结清单，≤20 项）在新容量下 PASS。D5 QEMU PASS，Pi 5 三次冷启动。D6 V：新入口义务登记为 OPEN 并运行影响检查。 | 统一 capability 命名空间（system/M15/T10）；运行时调参（不在计划）；ObjectPool 与分配器重写（需负责人另立任务）；跨核容量与 ASID（system/M08/T07） | M；≤4 PR |
| system/M15/T02 | 单核常驻路径上的线程 create、start、exit、join、exit_group syscall 与栈槽复用，附 Rust QEMU 套件 | `system/M15/T01`、`system/M05/T05` | D1 create 接受用户提供栈与受权分配栈两种参数，各 1 个正例；栈槽复用 1 例；单线程退出后资源计数回到基线；join 与 exit_group 的错误码表入库。D2 4 个负例：容量耗尽回滚、join 已回收线程、join 自身、exit_group 时仍有阻塞线程。D3 新线程以默认浮点环境启动（FPCR 舍入最近偶、FZ=0、陷阱位为 0，FPSR=0），父线程改动 FPCR 后创建的线程仍为默认值（IF-21 第 2、4 项）。D4 join 与 notification 混合等待 1 例（与 system/M05/T05 组合）；冻结套件（开工记录列出，≤12 项）QEMU 单核 PASS，Pi 5 三次冷启动。D5 V：新入口义务登记为 OPEN 并运行影响检查。 | 私有 futex 与 wait set（system/M15/T11）；跨核创建、退出、join 与栈槽回收（system/M08/T07）；pthread、std::thread 与 Go 适配（system/M07/T07、system/M07/T06） | M；≤3 PR |
| system/M15/T03 | 单核受权 VM 对象 syscall（reserve、commit、decommit、mprotect、release）与撤权两阶段报告 | `system/M15/T01`、`system/M15/T02`、`system/M05/T07` | D1 用户 VA 窗口与每进程提交上限写成常量（提交上限不低于 1 MiB，数值写入开工记录）；五种操作各 1 个正例，另有重叠、越界、超配额、W+X 四个负例。D2 两个 system/M15/T02 线程在同一地址空间对同一区域交错 commit、mprotect、decommit 的单核用例 1 个；按提交上限一半 commit 并读写的用例 1 个。D3 pending 后新访问立即被拒绝，completed 只在 unmap、TLBI 与引用排空后报告；1 个在途引用推迟 completed 的确定性用例。D4 commit 中途配额不足时回滚且状态不变，释放配额后重试成功，各 1 例。D5 开工记录列出的现有 2MiB 直接映射拆块测试（≤6 项）回归 PASS；QEMU 单核 PASS，Pi 5 三次冷启动。D6 V：新入口义务登记为 OPEN 并运行影响检查（证明归 system/V02/T07）。 | 用户拷贝与 PAN（system/M15/T12）；文件映射与 MAP_SHARED（system/M10/T06）；COW/fork（system/M10/T00）；跨核 shootdown 下的 completed（system/M08/T07）；新增拆块功能（不在计划） | M；≤4 PR |
| system/M15/T04 | 单核用户 fault handler 注册、异步上调与线程中断 syscall，投递与返回逐位保存上下文 | `system/M15/T02`、`system/M15/T11` | 纲要。粗略判据：同步 fault 投递到已注册 handler 并可恢复重试；每线程待投递队列上限、超限策略与嵌套深度写定；阻塞在 system/M15/T11 等待中的线程被中断后返回固定错误码；投递前后 x0–x30、SP、PC、PSTATE、q0–q31、FPCR、FPSR 逐位一致（IF-21 第 3 项），QEMU 与 Pi 5 均跑；变更合入后在 QEMU 与 Pi 5 重跑 CAS binary64 逐位夹具（IF-21 第 8 项，夹具未交付时记 NOT RUN）；洪泛下内核内存不增长，故障进程仍可强杀；V：新入口义务登记为 OPEN 并运行影响检查。启动条件：system/M15/T02、system/M15/T11 COMPLETE。 | POSIX 信号语义（system/M10/T00）；Go 异步抢占接入（system/M07/T12）；跨核投递（system/M08/T07）；证明（system/V01/T06） | 纲要 |
| system/M15/T05 | 默认 profile ELF 的 5 类 EL1 入口栈上界报告、链接期断言与每 CPU 应急栈 | `system/M15/T00`、`system/V04/T04` | 纲要。粗略判据：调用图复用 system/V04/T04 D2 固定的工具与版本，不另造；每个可达 blr/br 站点出现在入库注解表中，未注解站点或未注解深度的递归使检查失败；boot、SVC、IRQ、FIQ、SError 各输出上界，链接脚本断言栈尺寸不小于上界加余量；diag profile 故意溢出探针进入应急栈并报告、隔离（QEMU 3 次、Pi 5 1 次）；检查接入 `cargo xtask check`，人为加入超大帧时失败；注解站点超过 50 个时停止并交负责人决定；V：新入口义务登记为 OPEN 并运行影响检查。启动条件：system/M15/T00、system/V04/T04 COMPLETE。 | WCET 与栈界证明（system/V09/T00）；现有内核栈清单检查器的 Rust 化（system/M17/T08）；合并镜像上重跑（system/M15/T13）；重写 core::fmt（不在计划） | 纲要 |
| system/M15/T06 | release profile（剔除串口自测与故意故障探针）与 xtask ELF 符号检查，作为 system/V04/T03 的发布声明配置 | `system/M15/T00`、`system/V04/T04` | 纲要。粗略判据：release feature 集合与禁止符号模式清单入库；ELF 检查确认不含诊断控制器、故意故障探针与串口自测符号；在 release profile 上重跑 system/V04/T04 的特权可达清单检查，保留入口逐项归属 V 任务或标为 OPEN；开工记录冻结的单核默认负载清单（≤10 项）在 release profile 下 QEMU 与 Pi 5 各 PASS 1 次；V：联合审核见 system/V04/T03。启动条件：system/M15/T00、system/V04/T04 COMPLETE。 | SMP 与设备合并镜像（system/M15/T13）；发布声明闭包（system/V04/T03）；诊断 feature 门控（system/M15/T00） | 纲要 |
| system/M15/T07 | root 从持久卷读取不超过写定上限的静态 ELF，按调用方给定的 SHA-256 校验后装载运行 | `system/M15/T00`、`system/M15/T03`、`system/M18/T00` | 纲要。粗略判据：映像上限负责人决策已记录（ADR）；不小于上限一半的静态 ELF 装载并运行到写定退出码；摘要不符、单字节损坏、截断、段重叠或 W+X 四类负例被拒绝且不残留映射；装载后 I-cache 同步与 W^X 检查通过；QEMU 与 Pi 5 各 PASS；V：新入口义务登记为 OPEN 并运行影响检查（装载校验证明归 system/V02/T13）。启动条件：system/M18/T00 的后端选型 ADR 已记录（据此细化本行），开工时 system/M18/T00 COMPLETE。 | 签名、防回滚与 manifest 权限（system/M18/T02）；动态 ELF 与共享库（system/M11/T00）；按需分页与压缩映像（不在计划）；文件系统（system/M18/T00） | 纲要 |
| system/M15/T08 | src/abi 单一 SVC 分派表与入库的 v1 操作号清单（op、版本、参数、错误码），常驻路径只经此表分派 | `system/M15/T00` | D1 v1 操作号清单为冻结清单（开工记录列出常驻路径现用调用，≤40 项）并入库；`cargo xtask check` 校验清单与代码一致，人为漂移时失败。D2 常驻路径不调用控制器私有路由，符号或调用图检查接入 `cargo xtask check`。D3 常驻路径的阻塞等待只由统一等待 owner 登记与唤醒，控制器私有等待路由只在 diag profile 保留。D4 清单内每个操作号 1 个非法参数拒绝用例，另有未知操作号、未知版本拒绝用例各 1 个；连同 system/M15/T00 常驻套件在 QEMU PASS。D5 V：新入口义务登记为 OPEN 并运行影响检查（分派精化归 system/V02/T05）。 | EL0 创建调用（system/M15/T09）；消费者新增操作号（各消费任务）；Linux syscall 编号兼容（system/M10/T02）；分派证明（system/V02/T05） | M；≤3 PR |
| system/M15/T09 | root 凭受权 capability 创建 endpoint、notification 与子进程的 3 组 syscall，登记于 v1 分派表 | `system/M15/T08` | D1 3 组调用的参数、所需权限与错误码表入库并加入 v1 清单，容量沿用当前常量。D2 三类创建各 4 个用例：正例、权限不足、资源耗尽、中途失败回滚且状态不变，QEMU PASS。D3 子进程退出后其 endpoint、notification 与页计数回到创建前基线，连续 3 轮。D4 Pi 5 同一精确镜像三次冷启动运行 D2 用例。D5 V：新入口义务登记为 OPEN 并运行影响检查。 | 容量与配额（system/M15/T01）；统一 capability 命名空间（system/M15/T10）；线程创建（system/M15/T02）；exec、wait 等进程语义（system/M10/T00） | M；≤3 PR |
| system/M15/T10 | 每进程一张 capability 句柄表，覆盖开工记录列出的对象类型，取代逐控制器句柄表 | `system/M15/T01` | 纲要。粗略判据：常驻路径移除逐控制器句柄表；转授、撤权与代次防重用回归通过；每种对象类型 1 个错误类型句柄拒绝用例；V：新入口义务登记为 OPEN 并运行影响检查。启动条件：system/M15/T01 COMPLETE。 | 诊断控制器句柄表（diag profile 保留）；POSIX 文件描述符表（system/M10/T06） | 纲要 |
| system/M15/T11 | 单核私有 futex wait、wake、timeout 与容量 K 的 wait set syscall，附 Rust QEMU 套件 | `system/M15/T02`、`system/M05/T05` | D1 futex 身份按（地址空间、用户 VA）写入契约，并写明解除映射后同一 VA 复用时的语义（供 system/V01/T06 细化）；值不等立即返回、3 个等待者上 wake(2) 只唤醒 2 个、超时各 1 个用例。D2 wait set 容量 K 写入开工记录，可等待 notification、futex、endpoint 三类对象，超容量返回固定错误。D3 竞争冻结为 4 个确定性用例：wake 先于 wait 不丢失、迟到取消、代次复用、控制容量耗尽。D4 与 system/M05/T05 统一等待的组合回归（开工记录列出，≤6 项）PASS；QEMU 单核 PASS，Pi 5 三次冷启动。D5 V：新入口义务登记为 OPEN 并运行影响检查（证明归 system/V01/T06）。 | 共享与 PI futex（原生 ABI 归 system/M10/T00，Linux ABI 归 system/M10/T02）、requeue 与事件接口（system/M10/T02）；跨核等待（system/M08/T07）；线程生命周期（system/M15/T02）；上调中断等待（system/M15/T04） | M；≤3 PR |
| system/M15/T12 | 分块 copyin/copyout、有上限的 NUL 结尾字符串与 iovec 拷贝，并在 EL1 启用 PAN | `system/M15/T08` | D1 开工记录冻结现有 usercopy 调用点清单（文件 @ 提交，≤40 项），清单内每项改走 PAN 安全路径。D2 copyin/copyout 按页分块；单次长度上限、字符串长度上限与 iovec 段数上限写入开工记录，超限返回固定错误。D3 越界、未映射、权限不足各 1 例返回错误而不 panic；跨页边界拷贝 1 例。D4 启用 PAN 后 system/M15/T00 常驻套件与 system/M15/T08 拒绝用例在 QEMU PASS，Pi 5 三次冷启动。D5 V：新入口义务登记为 OPEN 并运行影响检查（证明归 system/V02/T07）。 | VM 对象（system/M15/T03）；消费者新增 syscall（各消费任务）；POSIX readv/writev 语义（system/M10/T06） | M；≤2 PR |
| system/M15/T13 | 单一 cache-on 镜像同时启用 SMP 与 UART、SD、RP1、VirtIO 设备路径，移除编译期互斥 | `system/M15/T05`、`system/M15/T06`、`system/M08/T04`、`system/M16/T00`、`system/M16/T10` | 纲要。粗略判据：移除 src/board/mod.rs 中 SMP 与设备/DMA profile 的 compile_error；首个配置为设备 IRQ 只路由到 CPU0、驱动线程绑核不迁移；每个设备路径一份 system/M08/T00 格式的增量并发复核；冻结回归清单（system/M15/T00、system/M15/T08、system/M15/T09 的套件与开工记录选定的 M05/M06 诊断套件，≤30 项）在 QEMU 4 vCPU 与 Pi 5 四核 PASS；在合并镜像上重跑 system/M15/T05 栈界与 system/M15/T06 ELF 检查；V：新入口义务登记为 OPEN 并运行影响检查。启动条件：验收依赖列中的 5 项均 COMPLETE。 | 设备 IRQ 负载均衡与驱动迁移（不在计划）；DMA 授权模型变更（system/M16/T00）；Pi 5 四核平台（system/M08/T04） | 纲要 |

### system/M16 Pi 5 设备平台与 DMA

本里程碑交付 Pi 5 产品外设与 DMA：DMA 授权与排空、RP1 总线管理域与 PCIe 授权、固件 mailbox、温控、复位/关机与看门狗、USB HID、开发显示、熵与挂钟、RP1 外设总线以及热与功耗策略。按 [微内核契约](../../../docs/architecture/microkernel.md) 与 [ADR-0015](../../../docs/decisions/0015-system-plan-gap-closure.md) 决策 5，只有 DMA 授权与排空机制、PSCI 复位/关机调用和 CPU idle 进入属于 EL1，其余驱动与服务都在 EL0 驱动域，未经验证 IOMMU 约束的可编程 DMA 驱动与能构造固件 mailbox 请求的服务属于可信基。QEMU 对应设备固定为：块用 VirtIO 块，显示用 virtio-gpu 2D，输入用 virtio-input，USB 用 qemu-xhci，RNG 用 virtio-rng，RTC 用 PL031；固件 mailbox、温控与看门狗在 QEMU 上不适用，RP1 相关路径只在 Pi 5 验收。

**退出条件：** 本节任务全部 COMPLETE；`system/M16/T00`、`system/M16/T01`、`system/M16/T03`、`system/M16/T10` 的收据按 ADR-0015 决策 5 标出本节的可编程 DMA 驱动与 mailbox 服务属于可信基。

**本节约束：**

- 一致性、地址转换与 IOMMU 只按实际 DTB 核实任务行列出的设备路径；DTB 中其他 DMA master 登记为发现，不在本节处理。
- 固件 mailbox 白名单只在 `system/M16/T01` 行增加标签，并写明消费任务。
- 同页寄存器控制多个设备时不声称页级隔离，授权粒度与影响范围写入所属任务收据。
- QEMU 侧只用前言所列设备；标为不适用的设备不另选 QEMU 设备。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| system/M16/T00 | 内核 DMA 授权对象（锁页、封存、总线地址类型、缓存维护调用、停止读回排空与隔离）及 QEMU VirtIO 块改接 | `system/M06/T03`、`system/M05/T07`、`system/M05/T10`、`system/M04/T05` | D1 DMA 授权调用清单（冻结，≤8 项）入库；总线地址与 CPU 物理地址在类型上分开；EL0 可调用按范围的 clean/invalidate，失效指令由内核执行。D2 DMA 缓冲锁页、封存与归还各 1 例；驱动死亡时按停止、读回、排空、回收顺序执行，读回失败注入时隔离页并禁用设备（1 例）。D3 MK-04 的 DMA 在途撤销反例 1 例：撤权时设备仍在传输，回收推迟到排空之后。D4 QEMU VirtIO 块驱动改接新授权调用后，开工记录列出的现有块套件（≤6 项）PASS；收据把该驱动标为可信基（ADR-0015 决策 5）。D5 V：新入口义务登记为 OPEN 并运行影响检查（证明归 system/V02/T09、system/V02/T08）。 | Pi 5 SDHCI ADMA2（system/M16/T10）；PCIe 入站窗口、bus master 与 MSI-X（system/M16/T09）；IOMMU 编程与 DMA 吞吐优化（不在计划） | M；≤4 PR |
| system/M16/T01 | 受信 EL0 固件 mailbox 服务：独占 mailbox，按消费任务冻结标签白名单，缓冲由内核分配并锁定 | `system/M04/T06`、`system/M16/T00` | D1 白名单为冻结清单（≤12 个标签，每项注明消费任务：固件版本归本任务，帧缓冲归 system/M16/T04，RTC 归 system/M16/T05，时钟频率归 system/M16/T08）并入库；白名单外标签被拒绝（1 个负例）。D2 请求与响应长度上限、超时时限与固件错误码映射表入库，超时与错误码各 1 例。D3 消息缓冲经 system/M16/T00 授权锁定；服务死亡时在途请求的缓冲在固件响应前保持隔离，无响应时永久隔离（1 例）。D4 服务重启后 epoch 递增，旧客户端句柄返回固定错误（1 例）；Pi 5 三次冷启动，固件版本标签往返成功。D5 V：无（不新增内核入口）；收据把本服务标为可信基（ADR-0015 决策 5）。 | 白名单外标签；vchiq 等其他 VideoCore 接口（不在计划）；帧缓冲、RTC 与频率驱动（system/M16/T04、system/M16/T05、system/M16/T08）；QEMU 路径（不适用） | M；≤3 PR |
| system/M16/T02 | EL0 温控服务：SoC 片上温度源采样、RP1 PWM 风扇与转速驱动、负责人确认的阈值动作表 | `system/M04/T07`、`system/M16/T07` | D1 按实际 DTB 核实温度源为不经 mailbox 的 SoC 片上传感器，记录寄存器页与授权粒度；DTB 不提供时停止并上报（TS-07 第 8 项）。D2 负责人决策已记录（ADR）：采样周期与过热阈值动作表（风扇满速、通知降级、停机），输入为本任务提交的 1 页提案。D3 写明占用的 RP1 PWM 通道；接管前与驱动死亡后风扇处于安全转速，转速读数入收据，驱动死亡注入 1 例。D4 Pi 5 单核镜像 busy 负载 10 分钟的温度与转速记录；Pi 5 三次冷启动。D5 V：无（不新增内核入口）。 | 复位、关机与看门狗（system/M16/T11、system/M16/T12）；mailbox 温度源；四核镜像中的温控运行方式（负责人决策，见 system/M08 本节约束）；频率与 Job 策略（system/M16/T08）；其余 PWM 通道（system/M16/T06） | M；≤3 PR |
| system/M16/T03 | QEMU qemu-xhci 与 Pi 5 RP1 xHCI 共用的 EL0 xHCI 驱动及 HID 启动协议键盘驱动，只支持根端口直连 | `system/M16/T00`、`system/M16/T07`、`system/M16/T09` | 纲要。粗略判据：根端口枚举（描述符、地址、控制传输）在 QEMU 与 Pi 5 PASS；启动协议键盘报告转为按下、释放、重复、修饰键事件（IF-04 的 USB 子集）；拔插 10 次资源计数归零；报告洪泛下内核内存不增长，驱动死亡时在途传输撤销并重新枚举；Pi 5 三次冷启动；收据把 xHCI 驱动标为可信基（ADR-0015 决策 5）；细化时拆为主控与枚举、键盘、热插拔与故障三项；V：无（不新增内核入口）。启动条件：system/M16/T09 COMPLETE。 | 外部 hub、SuperSpeed、批量与等时传输及其他设备类（不在计划）；去抖与矩阵键盘（IF-04 选型后另立）；surface 与焦点接入（system/M09/T06） | 纲要 |
| system/M16/T04 | EL0 开发显示驱动：QEMU virtio-gpu 2D 与 virtio-input 键盘，Pi 5 开发显示，单 scanout surface | `system/M16/T00`、`system/M16/T01` | 纲要。粗略判据：QEMU 分辨率与像素格式写定，surface 分配、全帧或脏矩形提交，fence 完成后才复用缓冲，virtio-input 键盘事件流；Pi 5 开发显示路线负责人决策已记录（ADR，提案建议固件帧缓冲），测试图案经 HDMI 采集或人工确认记录；每个平台各 1 例驱动死亡后重建、撤权后访问旧映射触发故障；Pi 5 三次冷启动；V：无（不新增内核入口）。启动条件：system/M16/T00、system/M16/T01 COMPLETE。 | 多 scanout、硬件加速、3D 与 vsync 精确时序（不在计划）；合成与窗口（system/M09/T02）；设备接入 surface（system/M09/T06）；产品显示（IF-05 选型后另立） | 纲要 |
| system/M16/T05 | EL0 熵服务与挂钟服务（Pi 5 SoC RNG 与固件 RTC，QEMU virtio-rng 与 PL031），接入 Rust std 与 libc | `system/M06/T02`、`system/M16/T01` | 纲要。粗略判据：设备源按实际 DTB 写定；输出方式（直通或写定算法的 DRBG）与健康测试参数负责人决策已记录（ADR）；重复计数与自适应比例两项健康测试，注入故障时 getrandom/getentropy 返回固定错误；Rust std 随机数与 SystemTime、libc getentropy 与 clock_gettime(CLOCK_REALTIME) 替换现有失败补丁，最小程序在 QEMU 与 Pi 5 通过；未授权的挂钟写入被拒绝，无备用电源时返回“未知”；V：无（不新增内核入口）。启动条件：system/M16/T01 COMPLETE。 | CPython 与 Go 接入（system/M14/T03、system/M07/T12）；网络校时（system/M12/T05）；密钥管理（system/M18/T01）；时区数据与 FIPS 认证（不在计划） | 纲要 |
| system/M16/T06 | 按 R04/R05 器件选型冻结的 RP1 控制器实例各一个 EL0 驱动，并以 pinmux/GPIO 服务替换固定回环 | `system/M16/T07`、`system/M16/T02` | 纲要。粗略判据：选型 ADR 列出控制器实例与外部器件清单，清单外不做；每个清单项授权与撤权、停止后引脚安全态、与真实器件往返各 1 例；I²C 时钟线被拉低时的总线恢复 1 例；PWM 复用 system/M16/T02 的驱动扩展到清单内通道；Pi 5 三次冷启动；V：无（不新增内核入口）。启动条件：R04/R05 器件选型 ADR 已记录。 | 清单外实例与器件；风扇 PWM 通道（system/M16/T02）；采集与设备流（system/M19/T02） | 纲要 |
| system/M16/T07 | 在 system/M06/T03 驱动上扩展的受信 EL0 RP1 总线管理域：共享 INTA 解复用、时钟与复位请求、寄存器页分发 | `system/M06/T03`、`system/M05/T10` | D1 子设备冻结清单（GPIO、UART、PWM、xHCI、以太网，≤5 项）与寄存器页范围表入库，标出同页共享与影响范围；xHCI 与以太网的寄存器页直接映射给子驱动，不经管理域代理。D2 共享 INTA 解复用到子驱动通知；1 个子驱动死亡后其他子设备中断照常投递（1 例）。D3 时钟、复位与 PCIe 父节点只由管理域持有，时钟与复位请求只覆盖清单内子设备所需项；越权请求与子驱动访问父节点配置均被拒绝（各 1 个负例）。D4 管理域重启后子驱动收到 epoch 失效并重新绑定（1 例）；开工记录列出的现有 RP1 回归（≤6 项）PASS，Pi 5 三次冷启动。D5 V：无（不新增内核入口）。 | MSI-X、bus master 与入站窗口（system/M16/T09）；PCIe 链路训练、AER、热插拔与通用 clock framework（不在计划）；子设备驱动（system/M16/T02、system/M16/T03、system/M16/T06、system/M12/T04） | M；≤4 PR |
| system/M16/T08 | 热策略、EL1 CPU idle 进入与经 mailbox 的固定档位频率策略，附四核连续负载记录 | `system/M16/T01`、`system/M16/T02`、`system/M08/T04`、`system/M08/T05`、`system/M09/T01` | 纲要。粗略判据：负责人决策已记录（ADR：过热阈值、拒绝新 Job 与降低并行度二选一、idle 方式、≤3 个频率档）；只实现所选动作，空闲计数证明进入 idle；频率经 system/M16/T01 设置并回读；四核连续 30 分钟负载的温度、频率与降频事件记录；空闲功耗用写定仪器测 3 次，无仪器时记 NOT RUN；V：新入口义务登记为 OPEN 并运行影响检查。启动条件：依赖 COMPLETE。 | DVFS 调速器、能耗优化与电池（不在计划）；ADR 未选的 idle 方式；整机热、电源与能耗联合验收（system/M14/T15） | 纲要 |
| system/M16/T09 | RP1 子设备的 PCIe 入站窗口与 bus master 按设备授权，并确定首个中断配置 | `system/M16/T00`、`system/M16/T07` | 纲要。粗略判据：入站窗口与 BAR 授权表入库；越权 DMA 地址被拒绝；驱动死亡时 bus master 关闭并读回确认；首个中断配置（INTA 或 MSI-X）负责人决策已记录（ADR），所选配置 1 例；V：新入口义务登记为 OPEN 并运行影响检查（DMA 义务归 system/V02/T09）。启动条件：system/M16/T00、system/M16/T07 COMPLETE。 | IOMMU 编程（不在计划）；xHCI 与以太网驱动（system/M16/T03、system/M12/T04）；SoC 侧 DMA（system/M16/T00） | 纲要 |
| system/M16/T10 | Pi 5 EL0 SDHCI ADMA2 驱动，经 system/M16/T00 的 DMA 授权在已登记的 64 MiB 区间读写 | `system/M16/T00`、`system/M06/T04` | D1 按实际 DTB 写定 SDHCI 路径的一致性结论（dma-coherent 或需缓存维护）与总线地址转换，写入收据。D2 ADMA2 读写只落在已登记 CID/GPT 的 64 MiB 测试区间，区间外地址的授权请求被拒绝（1 例）。D3 在途 DMA 时驱动死亡：停止、读回、排空后回收（1 例）；读回失败注入时隔离页并禁用设备（1 例）。D4 开工记录列出的现有 SD 块与持久文件回归（≤6 项）经 ADMA2 路径 PASS；Pi 5 同一精确镜像三次冷启动。D5 V：无（不新增内核入口）；收据把本驱动标为可信基（ADR-0015 决策 5）。 | 吞吐阈值与 PIO 路径删除（不在计划）；正式文件系统（system/M18/T00）；DTB 中其他 DMA master（登记为发现） | M；≤3 PR |
| system/M16/T11 | PSCI SYSTEM_RESET 与 SYSTEM_OFF 作为受权 EL1 调用，只在 power-ready 回执后执行 | `system/M04/T07`、`system/M06/T05` | D1 两个调用只接受 supervisor 持有的电源 capability，无该权限的调用被拒绝（1 个负例）。D2 未收到 power-ready 回执时请求返回固定错误（1 例）。D3 QEMU virt 复位与关机各 1 次 PASS；Pi 5 复位 3 次、关机 3 次，关机后按 system/M04/T07 的上电方法恢复。D4 V：新入口义务登记为 OPEN 并运行影响检查。 | 看门狗（system/M16/T12）；CPU idle 与 CPU_SUSPEND（system/M16/T08）；power-ready 协议（system/M06/T05 已结案） | M；≤2 PR |
| system/M16/T12 | EL0 硬件看门狗驱动：supervisor 按写定周期喂狗，挂死时硬件复位 | `system/M04/T07`、`system/M06/T00` | D1 按实际 DTB 写定看门狗寄存器页与同页其他电源控制寄存器，记录授权粒度与影响范围。D2 喂狗周期与超时写入开工记录；正常喂狗 10 分钟无复位。D3 故意挂死 supervisor 后在超时加 1 秒内复位，Pi 5 3 次。D4 驱动死亡后 supervisor 在超时内重启驱动且不误复位（1 例）。D5 V：无（不新增内核入口）。 | PSCI 复位与关机（system/M16/T11）；挂死原因定位（按 TS-11 另立任务）；QEMU 路径（不适用） | M；≤2 PR |

### system/M17 工程质量门与验证基建

System 的工程质量门与验证基础设施：CI 与远端保护、固定工具链与可复现镜像、QEMU 回归矩阵、清单检查器、Pi 5 HIL、覆盖率、模糊与长时压力、PERF-01 预算和已知失败台账。CI 只用自托管 runner，启动时间由负责人安排。本里程碑不改变 [ADR-0013](../../../docs/decisions/0013-system-rust-test-tooling.md) 对 M20 的决定，T07 只是按其决策 1 待负责人评估的候选。

**退出条件：** 本节任务全部 COMPLETE（system/M17/T07 经负责人决定不执行时，按其粗略判据从计划移除后不再计入）。

**本节约束：**
- 归属：栈界必经步骤归 system/M15/T05；长时压力的负载由 system/M08/T07 提供；PERF-01 的实测与预算归 system/M17/T05，测量入口已由 system/M05/T11 交付。
- 自托管 runner、远端保护设置与 Pi 5 继电器操作需负责人授权；不可用时相应判据记 NOT RUN（TS-11）。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| system/M17/T00 | casxi-system 的自托管 runner、CI workflow 与 main 分支保护 | — | D1：自托管 runner 已注册（主机与授权由负责人提供，不可用时记 NOT RUN），主机身份与标签写入文档；D2：workflow 在 PR 与 main 上对精确候选 SHA 运行 `cargo xtask check --skip-python` 并上传收据，收据中 head 与 dirty=false 可核对；D3：main 分支保护要求 D2 的检查通过并禁止强推，保护设置回读 JSON 入库；D4：一个故意使检查失败的 PR 被远端拒绝合并，记录入库；D5：形式化门 runner 以单独标签注册（可与 D1 同一主机）并登记 CPU、内存与磁盘；D6：V：无（不新增内核入口）。 | 形式化门的工具准备、CI 收据与远端准入（system/V00/T02、system/V07/T05）；QEMU 矩阵（system/M17/T01）；Pi 5 HIL（system/M17/T02）；含 Python 步骤的检查入 CI（system/M17/T06）；casxi-cas 与 casxi-build 的 CI；托管 runner 与缓存优化 | M；≤3 PR |
| system/M17/T01 | `cargo xtask suite` 的 QEMU 回归矩阵入口（冻结的套件、profile 与 feature 组合），接入 CI | `system/M20/T02`、`system/M17/T00` | 纲要。粗略判据：矩阵定义文件入库（具名套件、构建 profile 与 feature 组合，格数细化时冻结）；每格有收据，不支持的组合显式标出；按 profile 的编译与 lint 接入 system/M17/T00 的 CI，main 上运行一次矩阵并入库收据；删除套件或改动 profile 时入口检查失败；启动条件：system/M20/T02 与 system/M17/T00 COMPLETE。 | 清单检查器 Rust 化（system/M17/T08）；栈界必经步骤（system/M15/T05）；为不能构建的组合修改内核；新增或修改套件判据；Pi 5 HIL（system/M17/T02） | 纲要 |
| system/M17/T02 | Pi 5 无人值守 HIL 命令：继电器上电、TFTP 发布、串口采集、断电与收据 | `system/M20/T04` | 纲要。粗略判据：以按摘要指定的已验负载一次无人值守完成三次冷启动，收据含继电器日志、串口转录与镜像摘要并入库；注入超时或缺启动标记时流程报告失败并确认继电器 OFF；启动条件：system/M20/T04 COMPLETE，且负责人确认继电器与网络启动环境可用。 | 各任务自己的 Pi 5 验收负载；多板与排队调度；HIL 接入 CI（另立任务）；EEPROM、固件更新与写卡（负责人逐次授权）；实机问题排查（按 TS-11 另立任务） | 纲要 |
| system/M17/T03 | 固定版本的工具链与两个可复现内核镜像（QEMU 与 Pi 5） | — | D1：`rust-toolchain.toml` 固定开工时使用的 Rust 精确版本与组件，另一固定文件写明 CRT 所用 clang／lld 精确版本，检查读取并核对实际版本；D2：故意改动工具链版本时检查失败，负例入库；D3：两个干净目录（无 `work/`、`artifacts/`、`target/` 与 `.venv`）从同一提交构建默认 QEMU 内核 ELF 与开工记录指定 profile 的 Pi 5 内核镜像，各自 SHA-256 相同，收据入库；D4：构建实际读取的 Git 忽略路径冻结清单（开工记录列出，≤20 项）每项已消除或声明为带摘要的输入；D5：固定版本与 system/V04/T00 记录的编译器与目标特性条目一致，不一致时停止并交负责人；D6：V：无（不新增内核入口）。 | 用户态 sysroot、CPython 与 Lean 制品的可复现性（M07、M14 对应任务）；二进制对应与机器语义（system/V04/T02 复用本任务镜像）；形式化工具固定（system/V00/T02）；从源码 bootstrap 编译器；引入新构建系统（需负责人决策） | M；≤4 PR |
| system/M17/T04 | 主机测试的行与分支覆盖报告，以及按首次测量冻结的模块下限回退门 | `system/M20/T02` | 纲要。粗略判据：具名模块清单与下限文件入库，下限为首次测量值减负责人确认的余量；低于下限时检查失败（负例入库）；启动条件：system/M20/T02 COMPLETE 且负责人排期。 | 提高覆盖率本身；EL1 输入的模糊与属性测试（system/M17/T09）；长时压力（system/M17/T10） | 纲要 |
| system/M17/T05 | PERF-01 Pi 5 基线（同核 call／reply／往返，复制与共享两条路径）与版本化预算 | `system/M05/T11`、`system/M04/T05` | 纲要。粗略判据：测量字段与[微内核契约](../../../docs/architecture/microkernel.md)逐项对应；先测同一实现的自然波动（独立启动次数细化时写定），阈值规则经负责人决策（ADR）后写入版本化预算；故意变慢的变体被检出；启动条件：负责人恢复 E03 性能基线并排期（依赖已 COMPLETE）。 | 性能优化；PERF-02／03、跨核与 DMA 路径；QEMU 计时；测量入口（system/M05/T11 已交付） | 纲要 |
| system/M17/T06 | 版本化已知失败台账与主机测试基线恢复 | `system/V07/T02`、`system/M17/T00` | 纲要。粗略判据：`cargo xtask check` 读取版本化已知失败清单，清单内失败不使检查失败，清单外新失败使检查失败（负例）；清单项修复后检查要求删除该项；`test_feature_gate` 错误随 system/V07/T02 关闭后删除，或改为经负责人批准的精确 fail-closed 断言；清单为空时含 Python 步骤的检查通过，CI 改为运行该检查；启动条件：system/V07/T02 与 system/M17/T00 COMPLETE。 | feature-gate 修复本身（system/V07/T02）；system/M01 计时诊断（system/M17/T11）；放宽块 I/O 截止或改用单线程配置 | 纲要 |
| system/M17/T07 | 构建链（`bootbundle.py`、镜像构建脚本与 `build.rs` 的 Python 调用）Rust 化的负责人决策 | `system/M20/T01` | 纲要。粗略判据：负责人决策已记录（ADR，按 ADR-0013 决策 1）；决定执行时先提交计划变更，把本行细化为具名脚本清单与判据；决定不执行时从计划移除本任务并在迁移对照登记；启动条件：负责人决定评估（无前置）。 | 决策之前的任何改写；在 M20 任务中改写构建链（system/M20/T05 只列白名单） | 纲要 |
| system/M17/T08 | unsafe、kernel-state、ELF 与内核栈四个清单检查器的 Rust 版本，作为 `cargo xtask check` 必经步骤 | `system/M20/T01` | 纲要。粗略判据：四个检查器（`check-unsafe-inventory.py`、`check-kernel-state.py`、`check-elf.py`、`kernel_stack_inventory.py` 与 `review-kernel-stacks.py`）各在同一提交上与 Python 输出逐项一致；各有一个人为漂移样例被拒绝；`cargo xtask check` 包含这四步，对应 Python 删除并记 `rewritten`；启动条件：负责人排期（依赖已 COMPLETE），细化时冻结文件清单。 | 栈深度上界与栈界必经步骤（system/M15/T05）；扩展清单规则或修改清单内容；QEMU 矩阵（system/M17/T01） | 纲要 |
| system/M17/T09 | EL1 不可信输入入口的模糊或属性测试与入库语料 | `system/M20/T02` | 纲要。粗略判据：六个目标（ELF／段校验、bundle 目录、ABI 解码、FDT、VirtIO 守卫、SDHCI 守卫）各可在主机运行，只为这些目标抽取所需的 EL1 纯逻辑（抽取清单细化时冻结）；每个目标的固定时间预算（负责人确认）与语料入库；每个目标注入一个越界缺陷并被发现；启动条件：system/M20/T02 COMPLETE 且负责人排期。 | 清单外的模糊目标；目标所需之外的纯逻辑下沉（负责人另立任务）；超出缺陷修复的重构；EL1 守卫的证明义务（system/V02 对应任务） | 纲要 |
| system/M17/T10 | 以 system/M08/T07 的合成负载在 QEMU 1/2/4 核按固定时长运行的长时压力与资源归零门 | `system/M08/T07` | 纲要。粗略判据：每档时长经负责人确认后写定；运行结束时资源计数归零的检查入库；收据入库，失败转 system/M08 对应任务；启动条件：system/M08/T07 COMPLETE。 | 负载本身（system/M08/T07）；跨核缺陷的根因排查（system/M08 对应任务） | 纲要 |
| system/M17/T11 | system/M01 宿主时间派生模式计数倒退失败的诊断构建、复现收据与根因记录 | — | 纲要。粗略判据：原 TCG 配置下的诊断构建输出运行时时钟保护与结算断言的错误枚举与计数器；在原配置下复现并采集 3 次收据；给出根因并加回归，或在预算内未定位时登记“未定位”与已排除的假设，以 QUALIFIED 关闭，并在发现登记保留一条“M01 根因未定位”条目（system/M01 的 FAILED 保持开放，后续诊断由负责人决定）；启动条件：负责人排期（无前置）。 | 放宽块 I/O 截止或改用单线程配置；修改 system/M01 的历史结论；超过 1 个 PR 的根因修复（登记发现另立任务）；已知失败台账（system/M17/T06） | 纲要 |

### system/M18 持久化、包与更新安全

M06 已交付的有界快照与 A/B 映像选择之外的持久化与更新安全：正式文件系统、密钥能力、签名包与安装、引导与固件更新、会话使用策略；[恢复契约](../../../docs/architecture/system-recovery.md) 明确排除的签名、任意代码安装、引导与固件更新在此承接。本节任务均为纲要，启动前由对应规格 ADR 冻结数值目标、具名测试矩阵与 Pi 5 授权区。

**退出条件：** 本节任务全部 COMPLETE。

**本节约束：**
- Pi 5 存储写入限于负责人授权的区域（现为已登记 CID/GPT 的 64 MiB 测试区）；EEPROM 与固件写入每次需负责人授权，未授权时相应判据记 NOT RUN（TS-11）。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| system/M18/T00 | 正式持久文件系统 EL0 服务：层级目录、同卷原子 rename、增量写与 fsync、断电恢复与配额，QEMU 与 Pi 5 分列 | `system/M06/T04` | 纲要。粗略判据：后端与盘上格式经负责人决策（ADR，附比较提案）；ADR 冻结容量与文件数（MB 到 GB 级）、断电点清单、满盘与损坏处理、恢复扫描时间上界和字节／文件／句柄配额；按恢复契约的预置断电方法逐点注入；细化时拆为规格、QEMU 实现、断电注入、配额与 Pi 5 分列；启动条件：负责人排期（依赖已 COMPLETE）。 | POSIX 文件语义（system/M10/T06）；加密与压缩；DMA 吞吐（机制 system/M16/T00、Pi 5 SD 路径 system/M16/T10，细化时需要则加入依赖）；授权区外的 Pi 5 写入；从持久卷装载映像（system/M15/T07） | 纲要 |
| system/M18/T01 | 威胁模型与密钥能力契约（研究实验 E08 转正式），及按契约实现的受信 EL0 密钥服务 | `system/M06/T05`、`system/M16/T05` | 纲要。粗略判据：资产、对手与信任边界具名列出，契约经负责人批准；生成、使用、保存、撤销四种操作各有允许与拒绝的调用方；密钥字节不出受信 EL0 域（只返回句柄）；撤销后使用被拒绝；与 TLS 信任存储划界；细化时拆为契约文档与服务实现；启动条件：依赖 COMPLETE。 | TLS 信任存储（system/M12 对应任务）；签名流水线（system/M18/T02）；硬件安全元件与物理攻击；密钥备份与迁移 | 纲要 |
| system/M18/T02 | 签名包格式与验证、防回滚、manifest 权限上限与授权分离、应用／库／小组件的安装卸载事务 | `system/M18/T00`、`system/M18/T01`、`system/M15/T07`、`system/M09/T05` | 纲要。粗略判据：篡改、错签与回滚样例被拒绝，system/M15/T07 的装载路径走同一验证；超出 manifest 上限的申请被拒绝，未经 supervisor 授权不生效；安装与卸载事务在冻结的断电点清单上逐点原子，卸载回收到基线；细化时按包格式、权限、事务拆分（事务先做应用，库与小组件另列）；启动条件：依赖 COMPLETE。 | 包仓库与分发服务器；依赖解析与多版本共存；增量更新；引导与固件更新（system/M18/T03） | 纲要 |
| system/M18/T03 | 签名的引导内核与固件更新、回退与恢复介质 | `system/M18/T02` | 纲要。粗略判据：签名内核更新在 QEMU 中 A/B 切换并可回退，冻结的断电点逐个恢复；Pi 5 上预置断电注入并以只读方式核验固件版本；恢复介质具名并写明操作步骤；EEPROM 或固件写入每次需负责人授权，未授权时 Pi 5 部分记 NOT RUN（TS-11）；启动条件：system/M18/T02 COMPLETE。 | 未经授权的 EEPROM 或固件写入；网络 OTA 服务器；硬件信任根与安全启动链 | 纲要 |
| system/M18/T04 | CAP-19 与 IF-17 的会话使用策略与受限模式：supervisor 持有的策略对象与统一检查点拒绝 | `system/M09/T05`、`system/M18/T02` | 纲要。粗略判据：进入与退出可核对、可审计；文件、Job、运行时与设备入口经 system/M09/T05 的检查点各有拒绝测试；文档、脚本、小组件与交换输入的负例冻结清单不能解除限制；重启后保持，退出后恢复；启动条件：依赖 COMPLETE。 | 网络与交换入口接入同一检查点（system/M12/T02、system/M19/T01 各自验证）；考试政策与资格结论；UI 呈现 | 纲要 |

### system/M19 主机集成、交换与采集

CAP-15–17 与 CAP-20 的 System 侧责任：主机平台适配、文档与资源交换、采集与设备流、活动文档权限。T00 随 R04 推进，启动时作有界冻结；其余任务在对应产品规格 ADR 获批后细化，不预建组件仓库或 Project。

**退出条件：** 本节任务全部 COMPLETE。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| system/M19/T00 | 文档、Job、命令与焦点协议在一种主机 OS 上的平台后端，与设备实现共享源码 | `system/M09/T00`、`system/M09/T01`、`system/M09/T02`、`system/M09/T08` | 纲要。粗略判据：主机 OS 经负责人决策（ADR，建议只做一种）；四个协议各有主机后端；双端契约测试冻结清单在主机与 QEMU 两端一致；设备侧改动只限抽出共享接口（文件清单冻结）；作为 R04 的 System 侧电脑端入口，不替代设备验收；启动条件：R04 启动且依赖 COMPLETE。 | 第二种主机 OS；电脑端 GUI 伴侣应用；文档与资源交换（system/M19/T01） | 纲要 |
| system/M19/T01 | IF-16 文档与资源交换，首个传输为网络 | `system/M18/T00`、`system/M18/T02`、`system/M18/T04`、`system/M12/T02` | 纲要。粗略判据：版本、大小与类型校验；断连恢复与往返一致（资源类型与断连点由规格冻结）；更新与交换权限分层；受限模式下拒绝；启动条件：依赖 COMPLETE 且 IF-16 规格 ADR 获批。 | USB device 传输（选定后另立任务并加入依赖）；云同步；多设备并发冲突合并 | 纲要 |
| system/M19/T02 | IF-15 采集与设备流服务，模拟源与真实器件分列 | `system/M09/T01`、`system/M16/T05`、`system/M16/T06` | 纲要。粗略判据：设备／通道描述、采样时钟与时间戳、校准记录；丢样、断连与溢出各有显式质量标记；有界缓冲与背压；受控输出停止后的状态；模拟源先行，真实器件在选型后另列；启动条件：依赖 COMPLETE 且 IF-15 规格 ADR 获批。 | 器件选型（负责人，随 R04／R05）；I²C／SPI 驱动（system/M16/T06）；采集应用 UI | 纲要 |
| system/M19/T03 | CAP-20 活动文档权限：作者、参考答案、评分规则与作答数据隔离，课堂分发与回收 | `system/M09/T00`、`system/M18/T04`、`system/M19/T01`、`system/M12/T02` | 纲要。粗略判据：权限矩阵（角色×数据类别）细化时冻结，逐格有正反测试；课堂分发与回收经 system/M19/T01 与网络完成；启动条件：依赖 COMPLETE、CAP-20 产品规格 ADR 获批且电脑端组件已立项。 | 教师端应用；评分算法；课堂网络拓扑 | 纲要 |

### system/M20 测试体系 Rust 化

把 casxi-system 的主机测试、QEMU 与 Pi 5 套件及记录校验器改写为 Rust（[ADR-0013](../../../docs/decisions/0013-system-rust-test-tooling.md)）：每个替换先与 Python 版本双跑一致，再删除 Python 并在迁移映射记 `rewritten`；在被测 CPython 内运行的夹具保留 Python 并由 Rust 驱动。剩余 Python 由 system/M20/T02（`tests/`）与 system/M20/T03（`scripts/`）的归属清单冻结，每个文件只归一个任务。`verification/` 下的 9 个形式化门 .py 不入两份清单，由 system/M20/T05 D3 直接列入白名单。构建与 sysroot 脚本、`bootbundle.py` 与形式化门工具按决策 1 不属本改写范围（另行评估），由 system/M20/T05 列入白名单。

**退出条件：** 本节任务全部 COMPLETE；`cargo xtask check` 中调用 Python 的步骤只剩 system/M20/T05 记录的白名单与解释器内夹具。

**本节约束：**
- 自 2026-11-01 起剩余预算合计 ≤20 PR（T02、T03、T05 各 1，T04 3，T06 7，T07 4，T08 3）；用尽即停止，由负责人按 ADR-0013 的复核条件以新 ADR 决定后续。
- 本节任务进行期间不重构已移植的代码、测试支持层与 `main@bcdc1ac` 的测试约定，只修复移植所需的缺陷并在批记录写明；风格类改动须负责人另立任务，附具名文件清单与 PR 上限（TS-15）。
- 移植以双跑一致为必需证据；新增负例与随机、穷举对拍只针对双跑发现的差异，运行时间不作判据；计数型判据每批写明本批关闭的清单项与剩余数。
- ADR-0013 决策 6 对 system/M07/T00、system/M07/T05、system/M14/T00、system/M14/T08（及 system/M10 本节约束所述的 system/M10/T05）的审计暂停持续到阶段 2–4 结束，即本节 T02–T04 与承接其剩余范围的 T06–T08 全部 COMPLETE（system/M20/T02–system/M20/T04、system/M20/T06–system/M20/T08），或负责人以新 ADR 提前解除；本节任务本身不受暂停约束。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| system/M20/T00 | 决定与约定 | — | ADR 与编号落地；casxi-system 测试约定改为 Rust 布局、类别、依赖登记与 vendoring 规则；文档约定的 tests／suites／verifier 字段与 `xtask docs check` 接受 Rust 路径并标注过渡期 Python；迁移映射新增 `rewritten` 状态。 | — | 已结案 |
| system/M20/T01 | 工具 crate 与 QEMU 核心试点 | `system/M20/T00` | 开发用库 crate（qemu／receipt／report／digest）与首批入库依赖；`uart_service` 套件与主机测试的 Rust 版本在同一 ELF 上与 Python 版本收据逐字段一致；`cargo xtask check` 运行 Rust 集成测试。 | — | 已结案 |
| system/M20/T02 | 已合入的套件与主机测试替换（PR #17–#29），及 `tests/` 剩余 Python 的移交清单 | `system/M20/T01` | D1：PR #17–#29 已合入，所列套件与主机测试有 Rust 版本，第十三批删除 60 个 Python 文件并在迁移映射记 `rewritten`；D2：已移植套件的功能文档 tests／suites 指向 Rust，`cargo xtask docs check` PASS；D3：`tests/` 下剩余 .py 冻结为移交清单（文件 @ 提交，≤280 项），每项恰一个归属：system/M20/T04–T08 之一（归 T05 的注明删除或白名单）、system/M17/T08、“随被测脚本”（写明 `scripts/` 路径）、解释器内夹具（保留）或待负责人裁定；D4：关闭提交上 `cargo xtask check --skip-python` PASS，且 `.venv/bin/python -B -m unittest discover -s tests -t tests -p 'test_*.py'` 只余 main 既有的 `test_feature_gate` 错误（见 [2026-10-26 记录](../../progress/history/system/2026-10-26-main-drift-review.md)）；D5：V：无（不新增内核入口）。 | 清单中归其他任务的文件的改写与删除（各归属任务）；Pi 5 导入闭包（system/M20/T04）；形式化门与构建链工具的测试（system/M20/T05 白名单）；重构已移植套件 | S；剩余 1 PR（PR #17–#29 已用） |
| system/M20/T03 | 已合入的归档模块与首批校验器（PR #30–#52），及 `scripts/` 剩余 Python 的归属清单 | `system/M20/T01` | D1：archive（tar／gzip／xz／bzip2／zip）与 toml 已合入（PR #30、#34、#39、#40）；D2：批 1–11、16 改写的校验器与 22 份内核并发复核记录已迁入 `docs/records/`（PR #30–#32、#34–#41、#46）；D3：关闭记录登记批 12–15、17–22（PR #42–#45、#47–#52）为负责人 2026-10-28 指令下的计划外风格整理，设计 §7.6 后续项写明不排期；D4：`scripts/` 下剩余 .py 冻结为归属清单（文件 @ 提交，≤140 项），每项恰一个归属（system/M20/T04–T08 之一，归 T05 的注明删除或白名单；或 system/M17/T08；不属上列任一类的记“待负责人裁定”并附一句理由），校验器项另写记录 id、归档类型、是否需 pyscan、是否由 qualify.py 驱动；校验器项以记录计：同一记录的入口脚本与辅助模块合为一项并逐文件列出，归 T06、T07 的记录分别超过 30、20 个时超出部分记“待负责人裁定”；D5：关闭提交上 `cargo xtask check --skip-python` PASS；D6：V：无（不新增内核入口）。 | 不需 pyscan 的剩余校验器（system/M20/T06）；pyscan 与需 pyscan 的校验器（system/M20/T07）；qualify.py 驱动（system/M20/T08）；§7.6 后续项与已移植代码的重构（负责人另立任务） | S；剩余 1 PR（PR #30–#52 已用） |
| system/M20/T04 | Pi 5 与 RP1 套件的 Rust 版本（按需扩展已有 serial 模块），删除清单中归本任务的 Python | `system/M20/T02`、`system/M20/T03` | D1：开工记录从 system/M20/T02、system/M20/T03 清单取本任务项（≤60 项），并列出 Pi 5 与 RP1 套件；D2：每个套件在同一 ELF 上与 Python 版本双跑一致，实机可用时比对实机收据，不可用时以已入库收据中的串口转录重放，实机一栏记 NOT RUN（TS-11），实机结果分列；D3：既无实机也无转录的套件保留 Python，登记为白名单候选交负责人；D4：本任务项删除 Python 并记 `rewritten`，功能文档 tests／suites 指向 Rust，`cargo xtask docs check` PASS；D5：关闭批 `cargo xtask check --skip-python` PASS；D6：V：无（不新增内核入口）。 | `tests/runtime` 宿主驱动（system/M20/T08）；共享 QEMU 运行器库的删除（system/M20/T05）；HIL 自动化（system/M17/T02）；Pi 5 固件与硬件回归（按触发检查在 system/M16 新建 S 级任务）；新增 Pi 5 验收负载；重构已移植代码 | M；≤3 PR |
| system/M20/T05 | 剩余 Python 的删除、标签归档与白名单，`cargo xtask check` 的 Python 调用收口 | `system/M20/T02`、`system/M20/T03`、`system/M20/T04`、`system/M20/T06`、`system/M20/T07`、`system/M20/T08` | D1：两份清单中归本任务且注明删除的项已删除，或以注解标签固定后移出主线；D2：`docs/archived-tools.md` 记标签与清单；D3：白名单按清单列出 ADR-0013 决策 1 的构建与 sysroot 脚本、`bootbundle.py`、形式化门工具及其测试，以及尚未由 system/M17/T08 改写的清单检查器，每项写明去向（固定宿主继续运行；构建链候选见 system/M17/T07）；system/M20/T02、system/M20/T03 清单中待负责人裁定的项与 system/M20/T04 D3、system/M20/T06 D4、system/M20/T07 D5 登记的白名单候选，按负责人决策（项目页 OD-01）列入白名单或删除，决策未记录时停在本判据（TS-07 第 8 项）；D4：`cargo xtask check` 中调用 Python 的步骤只剩白名单与解释器内夹具，由一个 xtask 单元测试断言该集合；D5：`cargo xtask check`（含 Python 步骤）只余已登记的已知失败（按编号引用）；D6：V：无（不新增内核入口）。 | 改写白名单中的工具（构建链见 system/M17/T07，形式化门不在 M20）；修复白名单工具自身的缺陷；清单检查器改写（system/M17/T08） | S；1 PR |
| system/M20/T06 | system/M20/T03 清单中不需 pyscan 的记录校验器的 Rust 版本 | `system/M20/T02`、`system/M20/T03` | D1：开工记录从 T03 清单列出本任务项（≤30 项），按无归档→gz→xz／bz2 分批；D2：每项默认模式与清单所列重模式（`--sources` 等）在固定归档上与 Python 版本的摘要、分类、计数逐项一致，README 的 verifier 指向 Rust；D3：每项删除 Python 及随其的测试并记 `rewritten`；清单标为 qualify.py 驱动的项保留 Python，记为待 system/M20/T08 删除；D4：同一校验器两次修复后仍不一致的，登记为白名单候选并附差异，交负责人按 ADR-0013 复核条件决定，计为已处置；D5：绑定链重固定按 [T03 第一批](../../progress/history/system/2026-10-26-m20-t03-archive.md) 的方法沿链从叶到根逐个刷新（只用不入库的一次性脚本，不新增通用重固定工具），关闭批 `cargo xtask check --skip-python` PASS；D6：V：无（不新增内核入口）。 | pyscan 与需 pyscan 的校验器（system/M20/T07）；qualify.py 驱动（system/M20/T08）；重构已移植的校验器、注册表与测试支持层；设计 §7.6 后续项；性能优化；修改记录的审阅结论 | L；≤7 PR，每批至少关闭（剩余项数 ÷ 剩余 PR 数，向上取整）项，某批达不到时按 TS-07 第 1 项提前上报 |
| system/M20/T07 | pyscan 模块与 system/M20/T03 清单中需 pyscan 的校验器的 Rust 版本 | `system/M20/T02`、`system/M20/T03` | D1：开工记录从 T03 清单列出本任务项（≤20 个记录）与 pyscan 需解析的固定文件集合（文件 @ 提交）；D2：解析依赖按 ADR-0013 决策 3 入库并登记版本、用途与许可，不满足决策 3 时停止并交负责人；D3：pyscan 在固定文件集合上与 CPython `ast` 导出的导入、定义、调用表逐项一致；D4：每项双跑一致后删除 Python 并记 `rewritten`，qualify.py 驱动项保留 Python 待 system/M20/T08；D5：两次修复仍不一致的项登记为白名单候选交负责人，计为已处置；关闭批 `cargo xtask check --skip-python` PASS；D6：V：无（不新增内核入口）。 | 不需 pyscan 的校验器（system/M20/T06）；固定文件集合外的 Python 语法支持；qualify.py 驱动（system/M20/T08）；重构已移植代码；性能优化 | M；≤4 PR |
| system/M20/T08 | `tests/runtime` 下 qualify.py 宿主驱动的 Rust 版本，解释器内夹具保留并由 Rust 启动 | `system/M20/T02`、`system/M20/T06`、`system/M20/T07` | D1：开工记录从 T02 清单列出 `tests/runtime` 下本任务的驱动与保留夹具（≤90 项），夹具逐文件标为保留；D2：每个驱动替换后夹具文件 diff 为 0，同一镜像上的夹具收据确定性字段与 Python 驱动一致；D3：本任务驱动的 Python 删除，system/M20/T06、system/M20/T07 记为待本任务删除的校验器 Python 删除，迁移映射记 `rewritten`；D4：关闭批 `cargo xtask check --skip-python` PASS；D5：V：无（不新增内核入口）。 | 修改解释器内夹具与 worker（ADR-0013 决策 1 保留 Python）；CPython 引擎移植与目标执行（system/M14 对应任务）；Pi 5 套件（system/M20/T04）；重构已移植代码 | M；≤3 PR，每批至少关闭（剩余驱动数 ÷ 剩余 PR 数，向上取整）个驱动，达不到时按 TS-07 第 1 项提前上报 |

## 形式化验证任务定义

V00–V09 分别验收，每个里程碑的任务从 T00 编号，现有 68 项形式化任务；新增与拆分的编号见 [编号迁移](../id-migration.md#2026-11-01-任务边界改写)。依赖保留具体源码与功能前提。临时合并历史中的 V00/T06–T26 不重新分配，V00 的新任务从 T27 起编号。

### system/V00 形式化工程与对象生命周期

固定实际 Rust、提取语义与抽象规范的关系，并在其上证明对象表的身份、权限、初始化与生命周期。每个任务以自己登记的目标收据关闭；本地门、干净 bootstrap 与语义证明分别验收，CI 复现由 `system/V07/T05` 承担。

**退出条件：** 本节任务全部 COMPLETE。

**本节约束：**
- 提取阻碍按 `system/V07/T00` D2 记录的负责人决策（项目页 OD-02）处置；决策记录前，本节任务遇到提取阻碍即停止上报（TS-07），不做源码改写，也不修改工具。
- T02、T04、T05 合计不超过 8 个 PR、完整门运行不超过 6 次；单目标运行上限 10,800 秒，不提高。
- 收据只用同一次运行的证据，不拼接跨次结果；既有定理的输入域不缩小；固定容量实例不代表任意 const generic 容量，单池非复用不代表跨重建身份唯一。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| system/V00/T00 | 范围、规范与可信边界 | — | 固定保护对象、身份、操作/错误语义、初始状态、可达不变量、抽象关系和支持配置；列出 Rust/提取器/Lean/库/硬件后端等可信项和未覆盖义务，明确安全、活性、时间界及各层完成条件；以实际源码入口核对规范。 | — | 已结案 |
| system/V00/T01 | 本地 required 目标与可信收据 | `system/V00/T00` | 在 system 中版本化 `targets.json` 与 `check-formal.py`：required 目标不可漏跑、空选或降级；绑定生产源/提取输入/生成物/证明/工具身份，实际重新提取与检查所有登记定理及公理依赖；旧收据、篡改、缺工具、仅提取及证明失败必须拒绝，门控负向测试和实际语义变异分别成立。该任务仅关闭本地门。 | — | 已结案 |
| system/V00/T02 | 干净目录 bootstrap 收据：空前缀冷构建、资格与封存，并用该安装运行 wait-core 与 thread-references | `system/V00/T01`、`system/V05/T01` | D1 开工记录冻结 system 提交 C 的工具输入（`verification/tooling` 的 recipe、lock、patches 与资格用例），任务期间不改；D2 在新建空目录执行 bootstrap 入口 exit 0，`installation.json` 摘要写入收据（2026-10-25 b71 安装经核对为空前缀构建且输入与 C 一致时可直接引用）；D3 提交 C 的 `verification/tooling/recipe.json` 登记的资格用例（2026-11-01 为 9 个，数目 n 写入开工记录）×2 种配置共 2n 项结果符合预期，seal exit 0；D4 用该安装运行 wait-core 与 thread-references（含 REF 的 4 个源码负例），两份收据均为 VERIFIED_SCOPED_REFINEMENT；D5 篡改缓存文件、缺离线依赖、错误宿主平台、错误工具版本 4 个负例各对应 `tests/test_formal_bootstrap.py` 中一条测试并以指定错误拒绝，列入收据；D6 history 收据记录 | object-waits 与 pool-lifecycle 目标（system/V00/T04、system/V00/T05）；CI、runner 与远端保护（system/V07/T05）；第二宿主资格（system/V07/T04）；编辑器隔离、工具改进与版本升级（system/V07 触发检查任务） | M；≤2 PR，完整门 ≤2 次（冷构建、资格与两目标计 1 次）；需改 D1 冻结的输入即停止上报 |
| system/V00/T03 | 真实 Thread 初始化与状态写回 | `system/V00/T01`、`system/V05/T00` | 按所选后端同源验证 `objects/mod.rs` 的实际 Thread 初始化、wait snapshot/apply 及 `wait_state.rs`，证明初始投影、快照/写回往返一致及只写规定字段的 frame property；实际错误原子性由 T04 的 wrappers 证明，核心定理接到生产数据表示，保留私有构造器。独立重写的同形结构或 fixture 自证不能关闭。 | — | 已结案 |
| system/V00/T04 | 独立 object-waits 目标（OW-01–OW-10）在 main 冻结提交上的 VERIFIED 收据 | `system/V00/T03`、`system/V05/T02` | D1 拆分 object-waits：保留 OW-01–OW-10 与 OW-NEG-01–09、OW-NEG-14；新目标 pool-lifecycle 接收 OW-11–OW-13 的根与 OW-NEG-10–13；义务、定理陈述与遗留 baseline 不变，附审阅过的迁移记录；拆分所需的 `scripts/verify-object-waits.py`（现硬编码 OW-01–OW-13 与 14 个负例）义务与负例集合改写、pool-lifecycle 的 runner 与 contract 登记，以及 D4 单独运行 OW-09/OW-10 所需的同类改动属于本判据，不按 TS-07 第 5 项停止；不改 Charon/Aeneas、Lean 证明与资格用例；D2 缩小后的根集单独通过 Charon/Aeneas，不依赖 `activation.rs`（失败时按本节约束处置）；D3 在 main 冻结提交上用封存安装运行 object-waits：提取、类型检查与 OW-01–OW-10 的 required 定理通过，公理仅 propext、Quot.sound、Classical.choice；D4 同次运行 10 个源码负例均为 EXPECTED_PROOF_REJECTION，用时 ≤10,800 秒，超时则拆出 OW-09/OW-10 及其 5 个负例单独运行；D5 history 收据记录 | pool-lifecycle 上的 OW-11/OW-13 v2、每核激活两入口、OW-NEG-10/13 迁移与 main required 门恢复（system/V07/T01）；POOL-INV 与激活调用闭包（system/V00/T05）；Aeneas 修复（system/V07/T00）；通用迁移 adapter（system/V07/T02）；增量门与 CI（system/V07/T04、system/V07/T05） | M；≤2 PR，完整门 ≤2 次；`scripts/check-formal.py check --base <拆分前 main>` 报告 Removed/Downgraded target，或报告的移除项不能逐项对应到 pool-lifecycle 的同名追加时停止上报；main 上 required／feature 为 REJECTED 不对本任务触发 TS-07 第 7 项 |
| system/V00/T05 | pool-lifecycle 目标收据：池不变量 POOL-INV-01–06 与 activate/activate_on 调用闭包义务 | `system/V00/T04`、`system/V07/T01`、`system/V07/T02` | D1 冻结义务 POOL-INV-01–06（槽位、key、父对象存在；allocated 等于占用子线程；live 等于非 Dead 子线程；live≤allocated≤limit≤T；端点、通知引用 snapshot 总和各 ≤usize::MAX；active 只指 Running/Dying 线程）；输入为 system/V07/T01 的 OW-11/OW-13 v2 与既有 OW-12，直接引用；入口：new、retain/release_resource、activate、activate_on；D2 new 建立 POOL-INV，其余入口保持之，错误路径不改 ObjectPool；D3 两激活入口的调用闭包：调用点清单（文件 @ 提交，≤8 项）开工时冻结，每点一条前提定理；D4 负例为 OW-NEG-10–13（10、13 为 system/V07/T01 迁移版）与 ≤2 个 POOL-INV 变异，均为 EXPECTED_PROOF_REJECTION；D5 经 system/V07/T02 准入通道登记，main 冻结提交上单次运行 VERIFIED（≤10,800 秒）并记入 history | OW-11/OW-13 v2、OW-NEG-10/13 迁移与旧/新激活兼容定理（system/V07/T01）；quiesce_on 总性与终止、静止（system/V00/T28）；创建与代次（system/V00/T27）；关联表、回收与引用账本（system/V00/T29）；有限轨迹（system/V00/T30）；Aeneas 修复（system/V07/T00） | M；≤4 PR，完整门 ≤2 次 |
| system/V00/T27 | 创建与代次精化目标：bootstrap_kernel、create_pair、create_process_with_thread、create_thread | `system/V00/T05` | 纲要。粗略判据：冻结 ≤8 条义务与上述入口；vacant、validate_class 与饱和审计计数的实际契约；失败不发布槽位、不消耗代次、不收费、只改审计计数，错误顺序、回调次数与父子同步发布按实际实现；普通分配不占预留后缀，控制分配按实际搜索顺序选槽，不推出始终有空位；process、thread、endpoint、notification、authority 的 next_generation 写入不复用（含成对与单次分配的耗尽边界），线程等待局部代次与既有等待不变量连接；≤4 个源码负例；启动条件：system/V00/T05 COMPLETE | 终止与静止（system/V00/T28）；关联表与回收（system/V00/T29）；跨重建实例身份唯一（不声明） | 纲要 |
| system/V00/T28 | 终止、静止与等待连接的精化目标：exit/terminate/fault/stop/finish/quiesce 入口 | `system/V00/T05` | 纲要。粗略判据：冻结 ≤8 条义务与入口（exit_thread、terminate_thread、terminate_process、fault_process、stop_thread、stop_process、finish_thread、quiesce、quiesce_on）；quiesce_on 总性（承接 SYS-ACT-001）；首次退出原因保持、关闭准入（准入集合与 live 集合分开陈述）、终止前结清待完成等待、active 线程到 quiesce 才死亡、live 只递减一次；循环使用阶段不变量；错误与成功路径都证明池 frame 并保持 POOL-INV；≤4 个源码负例；启动条件：system/V00/T05 COMPLETE | 回收与引用账本（system/V00/T29）；quiesce 与内核根页表/栈恢复的顺序（system/V02/T15）；跨核停止确认（system/V03/T04） | 纲要 |
| system/V00/T29 | 关联表、回收与引用账本的精化目标，以及调用方与外部义务表 | `system/V00/T27`、`system/V00/T28` | 纲要。粗略判据：冻结 ≤8 条义务与入口（端点、通知、authority 的创建、关闭、保留、释放，reap_thread、reap_process）；非终态、仍 active 或仍有引用时不回收，回收后旧身份失效；ghost ledger 按拥有者区分内部 pin、capability、登记项、共享映射/队列与执行资源，合法 release 只消耗调用方自有义务；个体与聚合溢出检查、release 精确减一、两个 snapshot 的循环前缀和与最终计数精确，不假设调用方 quota；义务表（≤12 项，LEDGER/EXT 编号）每项指派给一个具名 V01/V02 任务行，跨核项中停止确认转 system/V03/T04、跨核失效与引用排空转 system/V03/T07，调用方义务保持 OPEN、不列为 TCB；≤4 个源码负例（删除聚合检查、错误求和、提前写回、释放/回收错误各 1）；启动条件：system/V00/T27、system/V00/T28 COMPLETE | 调用方协议与硬件排空的证明（义务表指派的任务）；有限轨迹（system/V00/T30） | 纲要 |
| system/V00/T30 | 对象池有限轨迹定理：步关系为 V00 已证生命周期转移与既有等待操作的并集 | `system/V00/T29` | 纲要。粗略判据：步关系只含前置任务已登记的转移 ID（清单列出）；每步保持 POOL-INV、代次历史与允许写集；关键转移与引用归属的源码负例 ≤2 个；排除项与前提逐条列出（公平性、最终排空、时间界、SMP、多池、泛型容量、调用协议前提）；启动条件：system/V00/T29 COMPLETE | 活性与时间界（system/V09/T00）；SMP 组合（system/V03/T04）；调用方协议（system/V00/T29 义务表指派的任务） | 纲要 |

### system/V01 权限、IPC 与预算顺序精化

以 V00 的对象身份、池不变量与生命周期结论为前提，证明独占所有者下的实际顺序事务：capability 解析与撤销、共享等待、IPC/通知/join、预算借贷及其组合。本节任务均为纲要，细化时按本节约束冻结义务与负例。

**退出条件：** 本节任务全部 COMPLETE。

**本节约束：**
- 本节任一行细化（TS-04）前，`system/V00/T02`、`system/V00/T04`、`system/V00/T05` 与 `system/V07/T02` 须为 COMPLETE，且该行依赖均为 COMPLETE。
- 细化时开工记录冻结 ≤8 条义务 ID、入口函数清单与 ≤6 个源码负例；单行预算不超过 L；≤6 PR，完整门 ≤2 次，超出先拆分。
- 提取阻碍按 system/V00 本节约束处理；SMP 归 system/V03，活性与时间界归 `system/V09/T00`。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| system/V01/T00 | capability-resolution 目标：capabilities/ 下 mod、types、grants、reservation 的解析与衰减 | `system/V00/T02`、`system/V00/T04`、`system/V00/T05` | 纲要。粗略判据：冻结 ≤8 条义务（caller/namespace/类型/权限检查顺序、权限只能衰减、非活跃/closed/transfer/moving 节点不可解析、非复用 token、主体配额、控制预留）与入口清单；错误保持整表、成功只写规定字段；≤6 个源码负例；目标 VERIFIED；启动条件：依赖 COMPLETE 且满足本节约束 | 撤销与转授（system/V01/T01）；capabilities 下 authorities.rs、notifications.rs、publication.rs（细化时登记为发现）；mapping/IRQ/DMA 撤权（system/V02/T03、system/V02/T09）；SMP（system/V03） | 纲要 |
| system/V01/T01 | capability-revocation 目标：cleanup.rs、transfer.rs 与 target 引用后端的撤销/转授事务 | `system/V01/T00`、`system/V00/T29` | 纲要。粗略判据：冻结 ≤8 条义务（祖先保留、无环、revoke 恰好移除后代并保留源、预检→释放→发布中途不失败、copy/move 的 commit 与 abort 原子、关闭祖先/跨空间/复用/回滚时不泄漏引用也不恢复已撤权来源）；target 对象种类冻结清单（≤5 种）；消费 system/V00/T29 指派给本任务的义务；≤6 个源码负例；启动条件：依赖 COMPLETE | mapping/IRQ/DMA 撤销（system/V02/T03、system/V02/T09）；跨核撤权与 shootdown（system/V03/T02、system/V03/T07）；清单外对象种类（另立任务） | 纲要 |
| system/V01/T02 | shared-waits 目标：waits/admission.rs、completion.rs 与冻结登记源的身份与容量精化 | `system/V00/T29`、`system/V01/T00` | 纲要。粗略判据：登记源冻结为 notification、call、receive、join 4 类；≤8 条义务（一线程一身份、精确取消、完成保留到消费或放弃、引用守恒、容量守恒、准入回滚、控制容量隔离、身份复用与同刻完成规则与原生实现一致）；Wait 资源计数与待完成等待数的关系按实际登记责任陈述；消费 system/V00/T29 指派给本任务的义务；≤6 个源码负例；启动条件：依赖 COMPLETE | waits/parallel 与跨核等待（system/V03）；transfers.rs（system/V01/T03）；budgets.rs（system/V01/T04）；唤醒组合（system/V01/T05）；原生 futex（system/V01/T06）；设备 IRQ 等待（system/V02/T08） | 纲要 |
| system/V01/T03 | ipc-calls 目标：ipc/ 的 call/receive/reply 与 waits/transfers.rs 的转授结果 | `system/V01/T02`、`system/V01/T01` | 纲要。粗略判据：冻结 ≤6 条义务（超时/取消/死亡只有一个赢家、只消费一次、只回复一次、拒绝先前代次、消息与转授结果共同提交、服务死亡与迟到完成不复活对象）；消费 system/V00/T29 指派给本任务的义务；≤4 个源码负例；启动条件：依赖 COMPLETE | 通知与 join（system/V01/T07）；call/join 依赖图无环（system/V01/T08）；跨核 IPC（system/V03）；预算转借（system/V01/T04） | 纲要 |
| system/V01/T04 | budget-ledger 目标：credit.rs、scopes、loans.rs、waits/budgets.rs 的预算、作用域与借贷精化 | `system/V00/T28`、`system/V01/T02` | 纲要。粗略判据：冻结入口清单（上述文件中的具名函数）与 ≤8 条义务（祖先额度、周期与债务、唯一原始预算来源、嵌套借贷与撤回守恒、实际 overshoot 全额记债且不假设消费不超上限、删除/重建/死亡不清债、运行中不可提前结算）；≤6 个源码负例；启动条件：依赖 COMPLETE | budget/admission.rs、run.rs 与调度入口（system/V01/T05）；跨核聚合账本（system/V03/T01）；smp::budget::reservations 的祖先预留、失败回滚与转借组合（system/V03/T04）；每核额度包候选（不做）；时间界（system/V09/T00） | 纲要 |
| system/V01/T05 | 顺序组合定理：冻结的共享等待、调度与 execution 组合入口的 frame、失败原子性与有限 trace 安全 | `system/V01/T03`、`system/V01/T04`、`system/V01/T07`、`system/V01/T08` | 纲要。粗略判据：组合入口冻结清单（≤10 个具名函数，含 budget/admission.rs、run.rs 的调度入口）；每个入口的 frame 与失败原子性、引用与总账保持；validate→wake→consume 后续不可失败的前提成立，旧 dispatch 与下游借贷结清后才唤醒；有限 trace 的步关系只引用本节已登记义务；活性与时间前提单列；≤4 个源码负例；启动条件：依赖 COMPLETE | 清单外入口（登记 OPEN）；活性与时间界（system/V09/T00）；SMP 线性化（system/V03/T03）；原生等待与上调（system/V01/T06） | 纲要 |
| system/V01/T06 | native-waits 目标：futex 式比较后登记、wait set 与用户上调的投递和返回 | `system/V01/T05`、`system/M15/T02`、`system/M15/T04`、`system/M15/T11` | 纲要。粗略判据：冻结 ≤6 条义务（比较后登记原子、wait set 身份与容量、上调只投递一次、返回状态验证）；新增转移保持 system/V01/T05 的不变量；≤4 个源码负例；启动条件：依赖 COMPLETE（入口以 system/M15/T02、system/M15/T04、system/M15/T11 关闭记录中的错误码表与契约为准） | 上下文寄存器保存恢复（system/V02/T02、system/V02/T10）；跨核 futex（system/V03）；私有 futex 身份与解除映射后复用语义（system/M15/T11 的契约）；共享 futex（system/M10/T02） | 纲要 |
| system/V01/T07 | notification-join 目标：notifications/ 与 objects/joins/ 的一次消费与引用责任 | `system/V01/T02` | 纲要。粗略判据：冻结 ≤6 条义务（只消费一次、迟到完成不复活对象、原生 join 不保留对象引用、目标回收前 publish 或显式 release、等待方 teardown 时 abandon、共享 waits 控制器持有的线程引用与 join 分开记账）；消费 system/V00/T29 指派给本任务的义务；≤4 个源码负例；启动条件：依赖 COMPLETE | IPC call/reply（system/V01/T03）；依赖图无环（system/V01/T08）；跨核通知（system/V03） | 纲要 |
| system/V01/T08 | call/join 依赖图无环定理：以 system/V01/T03、system/V01/T07 的转移为步关系 | `system/V01/T03`、`system/V01/T07` | 纲要。粗略判据：冻结图的节点与边定义（只含实际登记的 call 与 join 依赖）；证明每一步保持无环；≤2 个源码负例；启动条件：依赖 COMPLETE | 其他等待类型的依赖边（另立任务）；死锁自由与活性（system/V09/T00） | 纲要 |

### system/V02 内存、架构与系统安全

把内存、页表、执行上下文、用户边界、设备与 DMA 的实际逻辑精化到声明的规范，并以显式假设连接硬件操作契约。不能提取的 unsafe/asm 站点中，硬件指令与寄存器语义登记为显式假设（TCB 硬件类），其余实现义务登记为 OPEN，不得以显式假设关闭（见 system/V04 本节约束）；不在本节任务内研究新证明方法或修改工具。T00、T06、T08 在 main 门恢复后先行，其余为纲要。

**退出条件：** 本节任务全部 COMPLETE。

**本节约束：**
- 每行开工记录冻结 ≤8 条义务 ID、入口函数清单与 ≤6 个源码负例；新增文件、设备或入口另立任务。
- 硬件寄存器、缓存、屏障、TLBI 与 DMA 一致性语义只作显式假设，站点归属由 `system/V04/T05` D5 登记到提出假设的本节任务；提取阻碍按 system/V00 本节约束处理。
- 纲要行细化后单行预算不超过 L；≤6 PR，完整门 ≤2 次，超出先拆分。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| system/V02/T00 | memory-extents 目标：memory 的 types.rs、extents.rs、page.rs、heap.rs 分配器与区间精化收据 | `system/V00/T00`、`system/V05/T01`、`system/V07/T02` | D1 开工记录冻结 ≤8 条义务（区间有效且不重叠；bank、对齐、容量保持；按 arena/owner/generation 精确释放；分裂与合并守恒；零化失败不发布；重试仍需全零化；索引不越界；算术不溢出）与入口清单（≤20 个函数）；D2 冻结入口在 main 实际源码上提取并通过 Lean 类型检查，目标经 system/V07/T02 的准入通道登记；D3 每条义务有 required 定理，错误路径不改状态，公理仅 propext、Quot.sound、Classical.choice；D4 ≤6 个源码负例均为 EXPECTED_PROOF_REJECTION；D5 在 main 冻结提交上单次运行 VERIFIED（≤10,800 秒），history 收据记录 | memory/reservation.rs（登记为发现）；页表与 ASID（system/V02/T01）；缓存与零化硬件语义（显式假设，system/V04/T05）；SMP 分配（system/V03） | M；≤4 PR，完整门 ≤2 次 |
| system/V02/T01 | 页表逻辑目标：arch/aarch64 的 asid.rs、paging/、address.rs、cache_range.rs 纯 Rust 逻辑精化 | `system/V02/T00`、`system/V00/T05` | 纲要。粗略判据：冻结 ≤8 条义务（ASID 代次与 lease、descriptor 编解码、权限与 W^X、页表容量、地址算术、失效失败保留资源）；DSB/TLBI/ISB、代码发布与先停止后释放写为显式假设并对应调用点；描述符证明不扩大为缓存或硬件隔离结论；≤6 个源码负例；启动条件：依赖 COMPLETE | 屏障与 TLBI 指令级对应（system/V04/T01）；跨核 shootdown（system/V03/T02、system/V03/T07）；用户地址校验（system/V02/T11）；直接映射拆块（system/V02/T14） | 纲要 |
| system/V02/T02 | 上下文对应：arch/aarch64/context/ 的 GPR/TLS/FP/SIMD 布局与保存恢复汇编契约 | `system/M07/T05`、`system/V08/T01` | 纲要。粗略判据：冻结保存/恢复指令块清单（≤4 段）与布局常量；ExceptionFrame/UserContext 字段偏移静态检查接入门；每段一条机器级定理与一个源码负例；FPCR/FPSR 保存连接（IF-21 第 10 项）；支持 system/M07/T05 冻结范围内的 CRT/TLS/入口要求；后端不支持的指令记 OPEN，不改工具；启动条件：依赖 COMPLETE | 用户地址校验（system/V02/T11）；SVC/异常返回状态（system/V02/T12）；原生线程与 FFI（system/V02/T10）；二进制对应（system/V04/T01） | 纲要 |
| system/V02/T03 | device-revocation 目标：设备 lease、IRQ epoch、共享 frame/queue 引用与撤权路径 | `system/V02/T01`、`system/V01/T01`、`system/M05/T10` | 纲要。粗略判据：设备冻结清单（≤3 个，取自 system/M05/T10 已验收设备）；≤6 条义务（停止读回失败即隔离、在途 IRQ/回调/设备访问未排空不释放、epoch 不回绕、撤权后不再投递）；CPU 访问控制与 DMA 隔离分别声明；消费 system/V00/T29 指派给本任务的义务；≤4 个源码负例；启动条件：依赖 COMPLETE | DMA（system/V02/T09）；EL1 守卫与 GIC 读回（system/V02/T08）；共享帧封存（system/V02/T14）；清单外设备（另立任务）；硬件寄存器语义（显式假设） | 纲要 |
| system/V02/T04 | 顺序系统安全组合定理：冻结的系统不变量在前置任务已证转移下保持 | `system/V01/T05`、`system/V02/T03`、`system/V02/T11`、`system/V02/T12`、`system/V02/T15`、`system/V00/T30` | 纲要。粗略判据：冻结 ≤10 条系统不变量（权限不被伪造或放大、空间隔离、资源守恒、回收安全，按声明范围）与转移清单（只含依赖任务已证转移）；每条不变量有保持定理；功能正确性、信息流/机密性、终止/时间界各登记为 OPEN 义务；≤4 个源码负例；启动条件：依赖 COMPLETE | 信息流与机密性证明（不声明）；时间界（system/V09/T00）；SMP 组合（system/V03/T04）；清单外转移（另立任务） | 纲要 |
| system/V02/T05 | abi-dispatch 目标：src/abi/ 与 system/M15/T08 单一分派表的 SVC 解码与分派 | `system/V02/T02`、`system/M15/T08` | 纲要。粗略判据：操作号/版本表冻结为 system/M15/T08 结案版本；≤6 条义务（未知操作号拒绝、版本拒绝、参数校验顺序、失败不改状态）；≤4 个源码负例；启动条件：依赖 COMPLETE | 冻结版本后新增的操作号（按触发检查登记 OPEN）；各操作自身语义（各自 V 任务）；装载校验（system/V02/T13） | 纲要 |
| system/V02/T06 | fdt-parse 目标：src/fdt/ 对不可信 DTB 的有界解析与拒绝语义收据 | `system/V00/T00`、`system/V07/T02` | D1 开工记录冻结入口清单（header/struct/strings 遍历、reg 与 ranges 转换、memory 与 reserved 提取、QEMU virt 与 Pi 5 板级绑定校验，≤15 个函数）与 ≤8 条义务；D2 下游前提冻结为 5 条（RAM bank 不重叠、对齐、PA 上界、保留区包含关系、cell 数合法），证明接受的结果满足这 5 条；D3 越界、截断、溢出、不一致 4 类拒绝各 ≥1 个源码负例，总数 ≤6，均为 EXPECTED_PROOF_REJECTION；D4 提取、类型检查与 required 定理通过，公理仅 propext、Quot.sound、Classical.choice，目标经 system/V07/T02 的准入通道登记；D5 在 main 冻结提交上单次运行 VERIFIED（≤10,800 秒），history 收据记录 | overlay；QEMU virt 与 Pi 5 以外的板型（不在产品范围）；设备节点语义（system/M16 各驱动任务）；性能 | M；≤4 PR，完整门 ≤2 次 |
| system/V02/T07 | private-vm 目标：src/vm/ 与 system/M15/T03 的 reserve/commit/decommit/mprotect 与撤权状态机 | `system/V02/T01`、`system/M15/T03`、`system/M15/T12`、`system/V00/T29` | 纲要。粗略判据：冻结 ≤6 条义务与入口（区域代次、配额与重叠检查，撤权 pending/completed，失效完成前不复用，system/M15/T12 新增的 copyin/copyout/iovec 入口）；消费 system/V00/T29 指派给本任务的 Mapping 义务；≤4 个源码负例；启动条件：依赖 COMPLETE | 直接映射拆块与共享帧封存（system/V02/T14）；跨核失效（system/V03/T02、system/V03/T07）；页表描述符逻辑（system/V02/T01） | 纲要 |
| system/V02/T08 | el1-device-guards 目标：VirtIO/SDHCI/RP1 访问守卫与单槽 IRQ 路由状态机收据 | `system/V00/T00`、`system/V07/T02` | D1 开工记录冻结三个守卫与 IRQ 状态机的入口清单、白名单版本（文件 @ 提交）与 ≤6 条义务（白名单外访问拒绝、epoch 不回绕、序列不回绕、撤权后不再投递、读回不一致时拒绝）；D2 GIC/定时器驱动的读回契约写为 ≤6 条显式假设，各对应一个调用点；D3 提取、类型检查与 required 定理通过，公理仅 propext、Quot.sound、Classical.choice，目标经 system/V07/T02 的准入通道登记；D4 ≤4 个源码负例均为 EXPECTED_PROOF_REJECTION；D5 在 main 冻结提交上单次运行 VERIFIED（≤10,800 秒），history 收据记录 | 新设备与白名单扩展（system/M16 对应任务登记 OPEN）；硬件寄存器语义（显式假设，system/V04/T05）；DMA（system/V02/T09）；设备撤权路径（system/V02/T03） | M；≤3 PR，完整门 ≤2 次 |
| system/V02/T09 | dma-authority 目标：DMA 锁页、封存、停止读回、排空后回收与无法确认时隔离 | `system/V02/T03`、`system/M16/T00`、`system/M16/T09`、`system/M16/T10` | 纲要。粗略判据：驱动冻结清单为 system/M16/T00 的 VirtIO 块与 system/M16/T10 的 SDHCI ADMA2；≤7 条义务（锁页、封存、停止读回、排空后回收、无法确认时隔离、总线地址与 CPU 物理地址分离、system/M16/T09 的 PCIe 入站窗口与 bus master 按设备授权）；未经验证 IOMMU 约束的 DMA 驱动列入可信基；消费 system/V00/T29 指派给本任务的 Dma 义务；≤4 个源码负例；启动条件：依赖 COMPLETE | IOMMU（不声明）；冻结清单外的 DMA 驱动（另立任务）；CPU 侧撤权（system/V02/T03） | 纲要 |
| system/V02/T10 | native-thread-context 目标：多线程进程的每线程上下文、TLS、FP/SIMD 与 FFI 边界 | `system/V02/T02`、`system/V02/T11`、`system/V02/T12`、`system/M07/T07` | 纲要。粗略判据：FFI 边界的 ABI 集合按负责人决策记录（ADR）冻结，提案为 AAPCS64 C ABI；≤6 条义务（每线程上下文隔离、TLS 寄存器归属、FP/SIMD 按线程保存、FFI 返回状态与用户地址验证）；不以单线程证明覆盖；≤4 个源码负例；启动条件：依赖 COMPLETE | 决策外的语言特定 FFI（另立任务）；用户态运行时正确性（system/M07/T07）；二进制对应（system/V04/T01） | 纲要 |
| system/V02/T11 | usercopy 目标：src/user/ 的用户地址、长度与权限校验 | `system/V02/T01` | 纲要。粗略判据：冻结 ≤6 条义务与入口（地址在用户范围内、长度不溢出、权限与页表一致、fault fixup 返回错误且不改状态）；probe.S 的指令语义写为显式假设；≤4 个源码负例；启动条件：system/V02/T01 COMPLETE | system/M15/T12 新增的 copyin/copyout/iovec（system/V02/T07）；上下文布局（system/V02/T02）；FFI 边界（system/V02/T10） | 纲要 |
| system/V02/T12 | 返回状态目标：SVC/异常入口的返回状态验证与异常域 | `system/V02/T02` | 纲要。粗略判据：冻结 ≤6 条义务与入口（用户返回状态验证、异常级别与异常域、非法返回状态拒绝且不改状态）；硬件事实写为显式假设；≤4 个源码负例；启动条件：system/V02/T02 COMPLETE | 汇编保存恢复（system/V02/T02）；操作号分派（system/V02/T05）；execution 与对象生命周期接合（system/V02/T15） | 纲要 |
| system/V02/T13 | loader-validate 目标：loader::validate、段校验与 EL1 对 EL0 装载请求的复验 | `system/V02/T01`、`system/M15/T00` | 纲要。粗略判据：冻结 ≤6 条义务（映射计划不重叠、W^X、边界与对齐、失败不改状态、EL1 复验 EL0 请求）；≤4 个源码负例；启动条件：依赖 COMPLETE | 动态装载（system/M11/T00 登记 OPEN）；SVC 分派（system/V02/T05）；创建路径的 prepare 回滚（system/V02/T15） | 纲要 |
| system/V02/T14 | 封存目标：mmu/direct.rs 的 2MiB 块拆分/合并与共享帧映射封存 | `system/V02/T01`、`system/V00/T29` | 纲要。粗略判据：冻结 ≤6 条义务与入口（拆分与合并保持映射等价、封存后冻结别名清单中无可写映射、失效完成前不复用）；消费 system/V00/T29 指派给本任务的共享映射义务；≤4 个源码负例；启动条件：依赖 COMPLETE | 私有 VM（system/V02/T07）；跨核 shootdown（system/V03/T02、system/V03/T07）；设备在途引用（system/V02/T03） | 纲要 |
| system/V02/T15 | execution 接合目标：创建 prepare、finish/suspend、quiesce 顺序与 CPU 切换结清 | `system/V02/T01`、`system/V00/T29` | 纲要。粗略判据：冻结 ≤6 条义务与入口（execution 创建路径中 prepare 的终止、无 panic 与外部失败回滚；execution::finish/suspend 的元数据顺序；quiesce 发生在恢复内核根页表与栈之后；CPU 切换结清）；硬件事实写为显式假设；消费 system/V00/T29 指派给本任务的义务；≤4 个源码负例；启动条件：依赖 COMPLETE | 对象表内部转移（system/V00/T28）；汇编保存恢复（system/V02/T02）；跨核停止（system/V03/T04） | 纲要 |

### system/V03 SMP 并发与跨核回收

交付 `src/smp/` 中 Owner、Ledger 与 Retirement 三个串行协议的 required 目标，再按纲要推进真实共享原语、跨核调度与回收组合，以及多核联合审核。协议证明不表示第二 CPU 已启动，也不证明弱内存或硬件正确。

**退出条件：** 本节任务全部 COMPLETE；核对 2 项已有结果：（1）本节最后关闭的 required 目标任务在 main 固定 SHA 上的完整 required 收据中，smp-ownership、smp-budget、smp-retirement 与 `system/V03/T03` 拆出的原语目标均为 VERIFIED；（2）`system/V03/T05` 的联合审核记录已入库，进展列引用 `system/V09/T00` 的义务状态。

**本节约束：**

- 本节不修改生产 Rust 行为；提取或证明被工具阻断时按 TS-07 第 5 项停止，诊断交 `system/V07`（按触发检查新建 S 级任务）。
- 发现的实现缺陷登记为 `system/M08` 侧发现，不在本节修复（TS-13）。
- 源码负例须先生成并通过类型检查，再在冻结定理处被拒才计入；提取失败或类型错误不算负例。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| system/V03/T00 | required 目标 smp-ownership：`src/smp/ownership.rs` 10 个入口的精化与有限 trace 不变量 | `system/V00/T00`、`system/V05/T01`、`system/M08/T00`、`system/V07/T01` | D1：targets.json 登记 required 目标 smp-ownership（源码限 `src/smp/ownership.rs`、`src/smp/mod.rs`），已有 20 条 Owner 辅助定理迁入或重验。D2：冻结入口 new、reserve、block、wake、withdraw、start、cancel、request_stop、observe_stop、settle（10 项）各一条全域 refines，失败时 Owner 不变。D3：有限操作序列不变量：claim 代次不复用，cancel 后 start 被拒，未经 observe_stop 不能 settle 或再次 reserve。D4：“硬件已保存 context”登记为契约中的具名环境假设。D5：6 项真实源码负例（已有 4 项，加 reserve 复用旧代次、cancel 后 start 成功）被冻结定理拒绝。D6：main 固定 SHA 上本目标 VERIFIED。 | 与对象池/Thread 身份的连接与共享组停止父义务（`system/V03/T04`、`system/V03/T07`）；Ledger、Retirement（`system/V03/T01`、`system/V03/T02`）；硬件捕获与跨核交错（`system/V03/T03`）；工具修复（`system/V07`） | M；≤3 PR，完整门 ≤2 次 |
| system/V03/T01 | required 目标 smp-budget：`src/smp/budget.rs` 中 Ledger 7 个入口的精化与守恒不变量 | `system/V03/T00`、`system/V07/T01` | D1：targets.json 登记 required 目标 smp-budget（源码限 `src/smp/budget.rs`、`src/smp/mod.rs`）。D2：冻结入口 new、snapshot、issue、settle、handoff、close、next_period（7 项）各一条全域 refines，失败时 Ledger 不变，CPU 数 N 为泛型参数。D3：有限操作序列不变量：已发放、已结算与债务守恒，每个 Grant 至多结算一次，未确认 grant 不退还，overshoot 全额记债且 debt 不清除，原始上下文不复制。D4：3 项真实源码负例（重复 settle、debt 清零、handoff 复制原始上下文）被冻结定理拒绝。D5：main 固定 SHA 上本目标 VERIFIED。 | `smp::budget::reservations` 的祖先预留、失败回滚与转借组合（`system/V03/T04`）；跨核原子性（`system/V03/T03`）；调度公平（`system/V09/T01`） | M；≤3 PR，完整门 ≤2 次 |
| system/V03/T02 | required 目标 smp-retirement：`src/smp/retirement.rs` 7 个入口的精化与确认义务不变量 | `system/V03/T00`、`system/V07/T01` | D1：登记 required 目标 smp-retirement（源码限 `src/smp/retirement.rs`、`mod.rs`）。D2：new、observe_stop、publish_invalidation、observe_invalidation、observe_device_stop、release_reference、commit_reclaim（7 项）各一条全域 refines，失败时状态不变。D3：义务保持（有限操作序列）：以初始集合覆盖真实持有者为具名前提，CPU 成员与 epoch 固定，pending 项只被同 epoch 有效观察清除，旧 epoch、外部或缺失确认无效。D4：commit_reclaim 成功蕴含 stop→invalidate→drain 已完成，超时隔离后不复用。D5：3 项真实源码负例（接受旧 epoch、跳过 invalidate、隔离后复用）被拒。D6：main 固定 SHA 上本目标 VERIFIED。 | 初始集合完整性、观察真实性与 `execution/retirement` 精化（`system/V03/T07`）；生产路径是否接入 `smp::Retirement`（`system/M08/T03`）；TLBI 语义（`system/V02/T01`、`system/V08`） | M；≤3 PR，完整门 ≤2 次 |
| system/V03/T03 | 按冻结原语清单交付 Transaction、Publication、CPU-local/IRQ 与所选后端连接的 required 对应证明 | `system/V03/T00`、`system/V08/T01`、`system/V02/T02`、`system/M08/T01` | 纲要。粗略判据：启动时从 `system/M08/T00` 并发契约冻结原语清单（≤6 项，含 `Transaction::try_with`/Guard drop、`Publication::publish/get`、`cpu::irq_mask/irq_restore`），按原语拆为 required 目标，`system/V08/T01` 已证原语直接引用；覆盖唯一事务 guard、线性化点、Release/Acquire、IRQ 不获取事务锁、重试失败不冒充完成；coherent Normal/shareable 属性列为具名前提；每个原语 ≥1 个真实源码负例；后端 2 个 PR 内无法表达的原语记 UNSUPPORTED 并交回 `system/V08`。启动条件：依赖 COMPLETE。 | KernelResources 与每核 SP/current/fixup/IRQ/栈的生产迁移（`system/M08/T02`）；组合（`system/V03/T04`、`system/V03/T07`）；机器码对应（`system/V04/T01`） | 纲要 |
| system/V03/T04 | 跨核调度与预算组合精化：Owner、Ledger、reservations 与等待/转借在同一事务内的组合定理 | `system/V03/T01`、`system/V03/T03`、`system/V01/T04`、`system/V01/T05`、`system/V02/T04`、`system/M08/T02` | 纲要。粗略判据：启动时冻结组合入口清单与故障模式清单（丢失、重复、迟到 IPI，CPU 离线，取消，死亡，共 6 类）；旧 CPU 停止并结清后才迁移或唤醒；`smp::budget::reservations` 的祖先预留与失败回滚，并连接 `system/V01/T04` 的作用域；连接对象池/Thread 身份；跨核操作的线性化点以 `system/V01/T05` 的顺序规范为基础；消费 `system/V00/T29` 指派的跨核停止确认义务；共享组停止提案的 15 项父义务启动时按调度/回收分到本任务与 `system/V03/T07`；每类故障一条定理；无 boot-lifetime 共享可变别名；≥1 个真实源码负例。启动条件：依赖 COMPLETE。 | 跨核回收组合（`system/V03/T07`）；弱内存原语（`system/V03/T03`）；进展与公平（`system/V09`）；二进制对应（`system/V04/T01`） | 纲要 |
| system/V03/T05 | 多核联合审核记录：`system/V03/T04`、`system/V03/T07` 的定理与前提对照 `system/M08/T07`、`system/M08/T08` 收据 | `system/V03/T04`、`system/V03/T07`、`system/M08/T04`、`system/M08/T07`、`system/M08/T08`、`system/V09/T00` | 纲要。粗略判据：功能侧证据来自 `system/M08/T07` 的内核级负载与 `system/M08/T08` 的 Pi 5 litmus；固定矩阵为 QEMU 1/2/4 核与 Pi 5 四核共 4 种配置 × 两任务定理清单，每格 PASS、NOT RUN 或 FAILED 并引用收据；矩阵行含实际并行、共享可见性、TLS/FP/SIMD/页权限、饱和控制响应与失败隔离；时钟、抢占与公平前提逐条对应运行配置；进展列引用 `system/V09/T00` 义务 ID 与状态，未证明标 OPEN；一次独立复核；不产生新证明或新运行。启动条件：依赖 COMPLETE。 | 新运行（`system/M08/T07`）；多核进展证明（`system/V09/T00` 登记为 OPEN）；收益与满载交互（`system/M08/T06`、`system/M08/T09`，引用本门时以当时状态为准） | 纲要 |
| system/V03/T06 | 低层可行性探测与缺口交接记录，以 2026-10-12 探测收据关闭 | `system/V00/T00`、`system/M08/T00` | D1：探测收据 `artifacts/formal/low-level/20261012T081329.841898Z/receipt.json`（FEASIBILITY_SCOPED_WITH_GAPS）及其中 7 条寄存器块定理与 x29→x28 源码负例已登记，作为阳性对照，不关闭共享原语对应。D2：缺口清单入库：13 个不支持的 DAIF/acquire-release/exclusive 指令实例、5 项提取探测的阻断类别、所固定的源码与 AArch64 配置、unsafe/别名/内存序假设及继续采用条件，标为 `system/V08/T00` 输入（来源为 D1 收据，先核对其 SHA-256；入库位置写入开工记录）。D3：“至少一个真实共享 guard、原子发布或 IRQ 原语的可检查对应证明”改由 `system/V08/T01` D3 承担。D4：计划、项目页与迁移对照同步记录本定义变更。 | 新证明或新工具运行；后端比较与选型（`system/V08/T00`、`system/V08/T01`）；共享原语对应证明（`system/V08/T01`） | S；1 PR |
| system/V03/T07 | 跨核回收组合精化：Retirement、TLBI 确认与设备/引用排空连接真实持有者与 `execution/retirement` | `system/V03/T02`、`system/V03/T03`、`system/V02/T04`、`system/V04/T04`、`system/M08/T03` | 纲要。粗略判据：启动时冻结持有者清单（来源 `system/M08/T00` 契约与 `system/V04/T04` 清单，文件 @ 提交）；证明初始确认集合覆盖清单内持有者，把 `system/V03/T02` 的集合与观察前提连接到真实采集与操作；消费 `system/V00/T29` 指派的跨核失效与引用排空义务；冻结核 TLBI 确认与设备/引用排空后才回收；IPI 丢失/重复/迟到、拓扑变化、取消与死亡各一条定理；`execution/retirement` 精化 `smp::Retirement`，或按 `system/M08/T03` 的接入决定连接；≥1 个真实源码负例。启动条件：依赖 COMPLETE。 | 冻结后新增的持有者（另建任务）；跨核调度组合（`system/V03/T04`）；弱内存原语（`system/V03/T03`）；二进制对应（`system/V04/T01`） | 纲要 |

### system/V04 二进制对应与发布证明边界

先固定首个声明 profile、特权可达函数清单与 unsafe 站点义务，再以试点选定二进制对应方法，最后为该 profile 形成可复现证明包与发布声明。对应方法由负责人按试点结果决定，不预先假定现有提取器能证明 LLVM、链接器或手写汇编；未证明的实现与二进制对应义务保持 OPEN 并公开。

**退出条件：** 本节任务全部 COMPLETE；`system/V04/T03` 的独立复核记录覆盖首个声明 profile 的证明包（`system/V04/T02`）与发布声明及义务闭包表，OPEN 义务公开列出，不要求清零。

**本节约束：**

- 范围只限首个声明 profile；产品发布 profile 上的重跑由 `system/M15/T06` 与 `system/V04/T03` 承担。
- OPEN 义务不得改列 TCB 以关闭任务；TCB 只收逻辑、工具或硬件类条目。
- 记录校验器与清单检查器的改动落在现行实现上；`system/M17/T08`、`system/M20/T06`、`system/M20/T07` 双跑期间 Python 与 Rust 两份实现同改。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| system/V04/T00 | 机器语义与可信计算基契约 | `system/V00/T00` | 列出 Rust/各验证后端与 AArch64/ABI/链接布局的语义差距，固定编译器/优化/目标特性、unsafe/asm/外部代码和工具供应来源；为每项分配证明、翻译验证或明确可信假设，实际探测所选方法。清单本身不关闭后续对应义务。 | — | 已结案 |
| system/V04/T01 | 按 `system/V04/T06` 所选方法，为首个声明 profile 内已有源码级 required 定理的函数交付二进制对应证据或 OPEN 登记 | `system/V04/T06`、`system/V02/T04`、`system/V03/T04`、`system/V03/T07` | 纲要。粗略判据：范围为 `system/V04/T04` 清单中已有源码级 required 定理的函数与首个声明 profile 的交集，启动时冻结；启动时拆为编译对应、手写汇编（kernel_vectors.S、context/entry.S、boot_el1.S）契约、布局/链接（section、符号、W^X、ExceptionFrame/UserContext 偏移）三项；每个函数有对应收据或标 OPEN，不改列 TCB 关闭；ELF 哈希、反汇编 diff 或测试一致不代替语义对应。启动条件：依赖 COMPLETE 且方法 ADR 已合入。 | 无源码级证明的函数（保持 OPEN，源码证明归各 V 任务）；第二个及以后的 profile（`system/V04/T03`、`system/M15/T06`）；LLVM、链接器与 ISA/硬件正确性（显式假设） | 纲要 |
| system/V04/T02 | 首个声明 profile 的可复现发布证明包（manifest 与归档）及独立环境复验命令 | `system/V00/T02`、`system/V04/T01`、`system/M17/T03` | 纲要。粗略判据：manifest 字段固定（源码 SHA、工具安装 ID、依赖锁、公理清单、生成语义摘要、ELF build-id、profile）；复用 `system/M17/T03` 的两个具名镜像（默认 QEMU 内核 ELF 与开工记录指定 profile 的 Pi 5 内核镜像），从 tag 重建逐字一致，其余制品的可复现性不由 `system/M17/T03` 提供、证明包不声明；独立环境为 `system/M17/T03` 的第二个干净环境；3 个负例（旧收据、缺目标、产物被替换）与 1 例覆盖变更后证明失效；无证据时不标记已发布或已上板。启动条件：依赖 COMPLETE。 | 签名与更新（`system/M18/T03`）；上板验收；新增证明（各 V 任务）；CI（`system/V07/T05`） | 纲要 |
| system/V04/T03 | 首个发布 profile 的发布声明文档与义务闭包表，经一次独立复核 | `system/V04/T02`、`system/V03/T05`、`system/V04/T04`、`system/V04/T05`、`system/V07/T05`、`system/M15/T06` | 纲要。粗略判据：封闭全集为 `system/V04/T04` 函数清单与 `system/V04/T05` 站点表；每项标为定理、OPEN 或 TCB（仅逻辑、工具或硬件类），未证明的实现或二进制对应义务保持 OPEN；声明文本只用已 VERIFIED 的层级，公开 OPEN 列表及功能、安全、活性、时间/侧信道与硬件边界，超范围的“整核已证明”声明被拒；一次独立复核（覆盖本任务声明与 `system/V04/T02` 证明包）；关闭不要求 OPEN 清零。启动条件：依赖 COMPLETE。 | 关闭 OPEN 义务（各 V 任务）；侧信道与时间分析（只声明未覆盖，登记于 `system/V09/T00`）；M07–M14 应用能力验收（各 M 任务） | 纲要 |
| system/V04/T04 | 首个声明 profile 文件、特权可达函数清单（JSON）与拒绝未归属函数的元数据检查 | `system/V04/T00` | D1：首个声明 profile 文件入库（feature 集合、板型、目标三元组）。D2：由仓库现有工具链产物（LLVM IR 或机器码符号）生成调用图，从异常向量与 SVC 入口得出特权可达函数清单（JSON），工具与版本固定并登记，间接调用按签名过近似；需要引入新的外部工具时按 TS-07 第 8 项停下。D3：清单中每个函数按模块默认归属一个 V 任务或标 OPEN。D4：提取配置与该 profile 的差异逐项登记为义务条目（冻结清单，开工记录列出，≤20 项）。D5：形式化元数据检查拒绝未归属函数，一正一负样例（新增未归属函数被拒）。 | 证明任何函数（各 V 任务）；精确指针分析；发布 profile 上的重跑（`system/M15/T06`、`system/V04/T03`）；栈界求解（`system/M15/T05`） | M；≤3 PR |
| system/V04/T05 | `docs/kernel-unsafe-inventory.json` 的文件级义务字段与拒绝未登记站点的检查 | `system/V04/T04` | D1：以开工记录冻结的清单版本为分母（文件 @ 提交；2026-10-26 为 187 个文件、912 个站点），每个文件条目有 obligation 字段：V 任务 ID、义务 ID、TCB 条目或 OPEN。D2：unsafe 清单检查器拒绝缺 obligation 字段的条目与未登记的新增站点。D3：一正一负样例（有归属的新增站点通过，缺归属被拒）。D4：该检查经 `cargo xtask check` 运行。D5：V02 行写出显式假设的站点按 4 项冻结归属登记：DSB/TLBI/ISB 与代码发布→`system/V02/T01`，GIC/定时器读回→`system/V02/T08`，`probe.S`→`system/V02/T11`，缓存与零化→`system/V02/T00`。 | 逐站点语义审查或证明（各 V 任务）；清单格式重构；并行准入判定（`system/M08` 各任务） | M；≤2 PR |
| system/V04/T06 | 二进制对应方法比较提案与三函数试点收据，结论由负责人以 ADR 决定 | `system/V04/T04` | D1：开工记录冻结 3 个试点函数（均已有 VERIFIED 的源码级 required 定理，取自 wait-core、thread-references）与首个声明 profile 的编译配置。D2：冻结的 2 种对应方法（A 逐函数翻译验证；B 信任编译器并把对应义务登记为 OPEN；名单变更须先改计划，开工记录不另选）在 3 个函数上各得出可检查的对应收据，或 UNSUPPORTED 及诊断；每种 ≤1 PR，超限记 UNSUPPORTED。D3：1 个优化敏感负例（改变优化配置或注入机器码差异）被方法拒绝，或记为该方法的盲点。D4：比较提案入库：各方法的 TCB、工具、每函数成本与按函数数扩展的工作量估计。D5：负责人决策已记录（ADR）。 | 方法在声明范围内的推广、手写汇编与布局/链接检查（`system/V04/T01`）；LLVM/链接器整体正确性；第二个 profile（`system/V04/T03`） | M；≤3 PR，完整门 ≤1 次 |

### system/V05 Rust 验证后端资格与状态连接

在实际 `ObjectPool` 引用操作上完成 Lean+Aeneas 的同源选型（T00）、REF required 门（T01）与实际等待状态连接（T02），三项分别验收。已结案，PASS 只对历史候选成立，当前门状态与工具再资格见 `system/V07`；原正文的再资格规则改为 [触发检查](../../../docs/governance/proof-development.md#触发检查)，不形成开放义务。

**退出条件：** 本节任务全部 COMPLETE（已满足）。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| system/V05/T00 | 同源实际模块对照与选型 | `system/V00/T00`、`system/V00/T01` | 参考 Atmosphere 的规格与权限方法，对实际 `ObjectPool::retain_thread_ref/release_thread_ref` 固定 REF-01–07：身份/错误顺序、精确增减、全池错误/成功 frame、往返恢复与执行安全；覆盖任意句柄/计数，64 位且通用容量或共同真实 8/16 配置。两后端记录源码/工具/规格、全部执行变换、TCB、成本及失败诊断；局部工具补丁绑定上游 base、精确 diff、实际构建与依赖身份，验证支持/拒绝形状及错误/回写语义；对完整通过后端验证冻结规格下的真实源码变异拒绝。允许另一后端 UNSUPPORTED，但不可记成证明成功；只有获得可复现结论、至少一条完整合约路径及负例敏感性，才关闭选型，结果仅适用于该代表范围。 | — | 已结案 |
| system/V05/T01 | Lean+Aeneas 实现精化 required 门 | `system/V05/T00` | 将 Lean+Aeneas 的 REF-01–07 接入 `targets.json/check-formal.py`，保留旧目标及各自工具身份；实际提取必须对应生产函数与完整类型，拒绝执行体漂移、旧收据、缺工具、sysroot fallback、遗漏义务、sorry/admit/未知公理或前置条件缩域。固定补丁、stdlib/MIR、工具源码/二进制和 backend；分阶段校验生成、类型检查、全部证明/公理及前后输入稳定性。完成正向重建、门控负例和冻结规格的源码变异；独立比较 runner 不关闭本门。 | — | 已结案 |
| system/V05/T02 | Lean 状态与实际操作组合 | `system/V05/T00`、`system/V05/T01`、`system/V00/T03` | 对实际 wait core、Thread adapter 与对象查找的组合固定共享状态关系、机器整数、错误/失败、frame 与前置条件；在一致的 Lean+Aeneas 提取工程中重证所需实际切片，并提供可检查的逐操作连接及组合定理。即使同用 Lean，不同生成 namespace/类型副本和原工具/修补工具的配置差异也必须连接；文字一致、同名定理、测试/哈希或可信假设不代替连接。证明真实 wrapper 调用的状态关系、frame 与前提保持，跨层结论所依赖的实际执行体保持一致。桥接未闭合时明确保持组合 OPEN。 | — | 已结案 |

结案原文（[TS-05](../../../docs/governance/task-scoping.md#任务行)：只限定已结案范围，不形成开放义务；其中的再资格规则已改为触发检查，干净 bootstrap 与 CI 分别由 `system/V00/T02`、`system/V07/T05` 承接）：

T00 的局部选型不预判其它可变 Rust 模块或 unsafe、SMP、架构、二进制后端。提取配置或工具支持缺口先诊断，再以原契约和源码负例重验；工具升级或 std/MIR/builtin 变化后重复资格检查，不将一次适配推广为所有借用形状都受支持。V03/T06 和 V04/T00 提前提供低层范围的实际证据。V05 关闭要求三项分别完成，不由单模块证明关闭工程集成与状态连接。

T01 的工具维护验收另含：窄 Option mutable unwrap 的直接引用与 TypesAnalysis 当前表示中无可见借用的 referent 边界（自由类型参数仍抽象，不推定所有未来实例）、None panic、Some 回写、generic/value-only/multiple-write/reborrow 正向与 nested 拒绝、冻结规格下的坏回写模型负例。旧 wait required 工具不得随试验原地替换；采用新配置须重新验收该目标。真实源码变异必须先生成和类型检查通过，再由对应冻结定理拒绝；工具/类型错误只记未完成。

T02 优先将实际 Thread ctor/snapshot/apply、wait core 和对象查找置于一致配置的同后端组合工程，或明确证明跨环境关系。引用 retain/release 的往返不能代替 Thread 快照往返，叶操作证明不能代替完整池生命周期。干净 bootstrap 与真实 CI 仍由 V00/T02 单独关闭。

### system/V06 功能证明准入与开发流程

把提案、设计、实现和验证的约束落实为可复用的本地交付流程（[开发规范](../../../docs/governance/proof-development.md)、[提案模板](../../../templates/feature-proposal.md)），首个实例为 [SYS-WAIT-001](../../docs/proposals/object-wait.md)。已结案，只验收既定本地流程；规格充分性、依赖完整性与 TCB 增量由每份提案按模板审查清单各审一次，准入迁移按 [触发检查](../../../docs/governance/proof-development.md#触发检查) 在 `system/V07` 新建任务，均不形成开放义务。

**退出条件：** 本节任务全部 COMPLETE（已满足）。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| system/V06/T00 | 提案与独立契约规范 | `system/V00/T00` | build 交付版本化开发规范、提案模板与真实等待提案：需求/正反例、配置/量词、错误/frame、所有权/安全/活性/时间、TCB 与排除项、真实入口和语义变更审查。定义实现缺陷修复闭环，禁止契约弱化；文件可导航且计划/状态一致。文档通过不关闭执行门。 | — | 已结案 |
| system/V06/T01 | 功能义务与依赖追踪 | `system/V06/T00`、`system/V05/T01` | system 建立机器可读需求—真实入口—公开义务—required target—依赖映射，首个完整实例为实际等待；涵盖初始化、lookup、adapter、wrapper、成功与失败、输入配置及外部边界。检查未映射需求、遗漏/重复义务、悬空或循环依赖与目标降级；独立审查实际调用关系，清单本身不是调用闭包证明。 | — | 已结案 |
| system/V06/T02 | 变化失效与功能准入拒绝 | `system/V06/T01` | 将提交基线、实际变化和依赖影响闭包纳入本地准入，拒绝缺契约/未证明行为、缺目标、旧收据、规格/工具/配置漂移和未闭合依赖。明确遗留未覆盖范围与实验状态，不能靠声明 TCB 或只选已绿目标通过。正常完整功能、未登记变化、依赖漂移、删除/降级义务和污染收据均有正负例；本地检查不冒充真实 CI/远端保护，后者仍由 V00/T02 验收。 | — | 已结案 |
| system/V06/T03 | 真实等待端到端证明验收 | `system/V06/T02`、`system/V00/T03`、`system/V05/T02` | 对 SYS-WAIT-001 从提案/独立规格到实际 Thread 初始化/适配、身份、ObjectPool begin/complete/take 完成同源精化与组合；WAIT-R01–08 全部映射，真实源码负例和本地准入通过，Rust 回归与适用目标/QEMU 分列。严格声明串行独占、64 位及实际容量范围，共享等待注册表/全生命周期/SMP/机器层保持外部责任；真实实现缺陷修复后重证原契约，不能以工具错误、数量或文档通过替代验收。 | — | 已结案 |

结案原文（TS-05：只限定已结案范围，不形成开放义务；其中的持续审查已改为提案模板审查清单，CI 部分由 `system/V07/T05` 承接）：

T03 仅关闭该有限对象等待功能的本地开发/证明验收流程，不重开或扩大历史 system/M05/T05，也不提前关闭 V00/T04 的完整权限衰减与 V00/T05 的生命周期。V06 的准入不能证明所有提案都表达正确需求；规格充分性、依赖完整性与 TCB 增量必须持续独立审查。主库合并后的候选、干净 bootstrap、真实 CI 和发布仍按其各自任务和精确输入验收。

### system/V07 主线证明门恢复与工具再资格

在 main 固定 SHA 上恢复 required 与 feature 门并建立本地合并纪律（T00–T03），起点状态与失败原因见 [项目状态](../../progress/archive/system.md#形式化验证里程碑状态) 与 [main 集成记录](../../progress/history/system/2026-10-25-runtime-checkpoint-integration.md)；证明门执行预算与 CI 准入（T04、T05）为纲要。已有 PASS 只对原输入成立，不因本里程碑追认或扩大。[触发检查](../../../docs/governance/proof-development.md#触发检查) 要求的再资格与准入迁移，在本节以下一个未用编号新建 S 级任务行。

**退出条件：** 本节任务全部 COMPLETE；核对 2 项已有结果：（1）`system/V07/T02` D5 的同一 main 固定 SHA 上 required 与 feature 收据均为 VERIFIED；（2）`system/V07/T03` D1 的 formal-merge 步骤由 `cargo xtask check` 运行。

**本节约束：**

- 工具缺陷按 TS-14：单个缺陷修补 ≤2 PR，超限后的处置按 `system/V07/T00` D2 的负责人决策执行。
- 每份收据只做一次独立复核；不为审查器再设审查器，新增复核层须负责人批准。
- 形式化门工具的实现语言不在本节任务内改变；是否改写按 ADR-0013 决策 1 另行评估，由负责人决定。
- T00–T02 关闭即解除下游任务因 required 或 feature 为 REJECTED 而触发的 TS-07 第 7 项阻断，不等待 T03–T05；门恢复期间改动登记输入的 PR 按 `system/V07/T03` D2 的豁免类别通过 formal-merge。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| system/V07/T00 | 封存的工具安装（ID 写入 targets.json），其上含 activation.rs、lifecycle.rs 根的已登记目标在 main 固定 SHA 完成提取与类型检查 | `system/V05/T01` | D1：用封存安装 b71-20261025T070702Z 在 main 固定 SHA 提取含 activation.rs、lifecycle.rs 根的已登记目标（`system/V00/T04` D1 合入前为 object-waits，之后为 pool-lifecycle，开工记录写明；本任务不做也不等待拆分），阻断位置冻结为清单（≤8 项；已知 `activation.rs` 29/39/55 行、`lifecycle.rs` 54/95/98 行的函数项、flatten、any），之后不扩充。D2：负责人决策已记录（ADR，项目页 OD-02）：清单项按 TS-14 修工具（单个缺陷 ≤2 PR，同一缺陷涉及的多项合入同一 PR），或做语义保持的最小私有源码改写（同一文件的项合为 1 个 PR，显式循环替代 iterator/闭包，公开契约与调用方不变）；该决策也约束 system/V00 本节任务。D3：每项有处置记录：修工具附 1 正 1 负夹具；改写附 Rust 回归与一次独立复核；无法处置记 UNSUPPORTED 并登记显式假设。D4：如改工具，新安装通过既有 9 项资格用例与 D3 夹具后封存，ID 写入 targets.json。D5：该目标在该 SHA 上提取与 Lean 类型检查 SUCCESS；D3 有 UNSUPPORTED 项时本条记 FAILED 并按 TS-07 第 3 项停止上报。D6：wait-core、thread-references 在该安装上重新 VERIFIED。 | 清单外函数项/闭包/captures 形状的通用支持与来源审查器扩展（需要时按触发检查新建 `system/V07` 任务）；Iterator 通用模型；OW 证明与规格迁移（`system/V07/T01`） | M；≤4 PR，完整门 ≤2 次；D3 各项合计计入本任务预算 |
| system/V07/T01 | pool-lifecycle 上的 OW-11/OW-13 v2、每核激活两入口与 SYS-ACT-001 兼容定理，main 上 required 门 VERIFIED | `system/V07/T00`、`system/V00/T04` | D1：OW-11/OW-13 在 pool-lifecycle 目标上按每核 Activation 表示出 v2 规格，附语义差异说明与一次独立审阅；旧 OW-13 contract、proof 与冻结提取保持原字节。D2：pool-lifecycle 登记 src/objects/activation.rs 的 activate、activate_on，两入口各一条全域 refines（错误时池 frame 不变，成功 frame 精确）。D3：OW-NEG-10、OW-NEG-13 经显式语义迁移审阅更新，新变异先生成并通过类型检查，再被冻结定理拒绝。D4：SYS-ACT-001 的两入口旧/新兼容定理作为 pool-lifecycle 的 required 定理通过。D5：object-waits、pool-lifecycle 各在现有 10,800 秒预算内完成，超出即停（调整由负责人决定）。D6：当前 main 精确候选上 4 个 required 目标（wait-core、thread-references、object-waits、pool-lifecycle）均 VERIFIED；收据身份（SHA、目标、结论、摘要）写入入库的门状态文件（路径写入开工记录），并登记于项目页。 | features.json 登记、基线迁移与准入 adapter（`system/V07/T02`）；POOL-INV 与 activate/activate_on 调用闭包（`system/V00/T05`）；quiesce_on 总性（`system/V00/T28`）；SMP guard 与内存序（`system/V03/T03`） | M；≤4 PR，完整门 ≤2 次 |
| system/V07/T02 | 经独立审阅的准入策略迁移：可重建基线、类别处置表与激活范围 adapter，main 上 feature 门 VERIFIED | `system/V07/T01`、`system/V06/T02` | D1：负责人决策已记录（ADR）：1,254 处基线差异（1,066 新增、188 修改）与 14 个过期语义审阅输入按类别处置是否满足原“逐项绑定”；不采纳时按 TS-07 第 3 项停止并改计划。D2：基线重建脚本从 main 固定 SHA 重建，两次结果逐字一致；按 D1 输出类别处置表（每类计数与规则），只释放已闭合证明域的函数体，其余遗留字节与旧义务保留，以旧源码核对新旧遮蔽边界。D3：features.json 登记 activate、activate_on，adapter 只对这两个入口返回经审阅的非空映射；有调用前提而未建立初始化、保持与调用关系的操作继续冻结；功能门测试因登记与源码一致而通过。D4：样例 5 项：合法迁移后的普通 PR 通过；新增 required 目标的登记 PR 通过（供 system/V02/T00、system/V02/T06、system/V02/T08 与 system/V00/T05 使用）；错误基线、额外范围释放、自动刷新 baseline 被拒。D5：本任务关闭提交（main 固定 SHA）上的 feature 收据为 VERIFIED，同次运行的 required 部分中 `system/V07/T01` D6 的 4 个目标均为 VERIFIED，经一次独立复核；收据身份写入 `system/V07/T01` D6 的门状态文件。 | 遗留代码的证明（各 V 任务）；`system/V00/T05` 的覆盖扩展；逐文件语义审查；迁移检查器通用化重构；CI（`system/V07/T05`）；超出 D1 类别处置表的后续准入迁移（按触发检查新建 `system/V07` S 级任务） | M；≤4 PR，完整门 ≤2 次 |
| system/V07/T03 | `cargo xtask check` 的 formal-merge 步骤、豁免记录格式与无影响通道规则 | `system/V06/T02` | D1：formal-merge 步骤接入 `cargo xtask check`：登记输入有变化且 main 上最近的 required 或 feature 结论为 REJECTED 时，无有效豁免记录即失败；结论读自 `system/V07/T01` D6、`system/V07/T02` D5 入库的门状态文件（按触发检查记 REJECTED 的目标也写入；缺文件或缺条目按 REJECTED 处理），不读本地 `artifacts/`；影响判定复用 `system/V06/T02` 的影响闭包检查。D2：豁免记录格式入库（理由、范围、期限，PR 作者写入），过期豁免被拒；只收两类：触发检查豁免（期限为所登记的 `system/V07` S 级重验任务 COMPLETE）；门恢复期豁免（`system/V07/T02` COMPLETE 前改动登记输入时使用，理由写 `system/V07/T01` 或 `system/V07/T02`，期限至 `system/V07/T02` COMPLETE）。D3：无影响通道的判定规则入库，类别冻结为开工记录列出的清单（≤4 类，含文档与注释），判定结果可审阅。D4：5 个样例：无豁免被拒、两类有效豁免各通过 1 例、过期豁免被拒、无影响变化通过。 | 远端强制与 CI（`system/V07/T05`）；新的影响分析算法；形式化门工具改写（ADR-0013 决策 1 另行评估） | M；≤2 PR |
| system/V07/T04 | targets.json 的目标时间预算、以输入摘要为键的目标级复用与发布候选全量重跑规则 | `system/V07/T01` | 纲要。粗略判据：每个目标登记时间预算（数值由负责人决定），超预算即 REJECTED；目标级复用以输入清单摘要为键，篡改输入时复用路径被拒；发布候选强制全量重跑；复用语义单独审阅且不改写 KFV-03；负例切片重提取只在全量运行仍超预算时另行细化。启动条件：`system/V07/T01` COMPLETE。 | 第二宿主平台资格（负责人决定是否立项）；Lean 定理级细粒度复用；CI（`system/V07/T05`） | 纲要 |
| system/V07/T05 | 在 `system/M17/T00` 的 runner 上复现 required 与 feature 门的 CI 收据与远端准入 | `system/V00/T02`、`system/M17/T00` | 纲要。粗略判据：`system/M17/T00` 只交付已注册的形式化门 runner（单独标签与资源登记），在该 runner 上按 `system/V00/T02` 的 bootstrap 入口准备工具并运行门属本任务；与本地相同的入口与固定工具；主题分支 1 次、合入候选 1 次（SHA 一致）CI 收据；1 个远端拒绝样例（REJECTED 时合并被阻止）；保护设置回读记录；承接原 `system/V00/T02` 的 CI 部分。启动条件：依赖 COMPLETE。 | runner 搭建与普通检查 CI（`system/M17/T00`）；付费托管 CI；执行预算与复用（`system/V07/T04`）；证明内容（各 V 任务） | 纲要 |

### system/V08 并发与 AArch64 系统语义后端资格

选定能表达 DAIF 读写、acquire/release 与独占对指令的并发与 AArch64 系统语义后端，并以一个真实共享原语的 required 对应证明验证它，用于支撑 `system/V03/T03`，不声称 SMP 已证明。候选、原语与批次上限在本节冻结，后端由负责人以 ADR 选定。

**退出条件：** 本节任务全部 COMPLETE；核对 `system/V08/T01` 的 3 项结果：负责人批准的后端选型 ADR 已合入（D1）；一个真实共享原语的 required 对应证明（含源码负例）在 main 固定 SHA 上 VERIFIED（D3、D4、D6）；缺口清单入库（D5）。

**本节约束：**

- 候选冻结为 3 项：A 扩展 LNSym（DAIF、LDAXR/STLXR、LDXR/STXR）；B Sail/Isla 的 ASL 派生 AArch64 语义加 Armv8 公理化内存模型；C Islaris（Coq/Iris）只做文献对比。名单变更须先改计划。
- 原语冻结为 3 个：`Transaction::try_with`（含 Guard drop）、`Publication::publish/get`、`cpu::irq_mask/irq_restore`。
- 本节两个任务以后端为交付物，修改候选后端不触发 TS-07 第 5 项，以本条上限代替：每个实做候选 ≤2 个 PR；超限的格子记 UNSUPPORTED，不追加实验；为候选补 ISA 语义计入该候选的上限，不自建新语义框架。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| system/V08/T00 | 2 个实做候选 × 3 个原语的可行性矩阵、1 份文献对比与比较提案 | `system/V04/T00`、`system/V03/T06` | D1：候选 A、B 各在 3 个冻结原语上建模或提取，6 格各记 SUPPORTED、UNSUPPORTED 或 FAILED，附最小引理或拒绝诊断收据。D2：候选 C 的文献对比记录：可表达的指令与内存模型、TCB、与 Lean 证明的连接方式。D3：候选 A、B 各记录 TCB、工具版本、与现有 Lean+Aeneas 证明的连接方式及实际工时。D4：比较提案入库，给出推荐与理由，作为 `system/V08/T01` D1 的输入。 | 名单外候选；对应证明与 required 接入（`system/V08/T01`）；自建语义框架 | M；≤4 PR |
| system/V08/T01 | 负责人 ADR 选定的后端，及一个真实共享原语的 required 对应证明与缺口清单 | `system/V08/T00`、`system/V07/T01` | D1：负责人决策已记录（ADR），依据 `system/V08/T00` 比较提案。D2：所选后端的工具版本与安装固定，targets.json 新增一个 required 目标（从 3 个冻结原语中选 1 个，开工记录写明）。D3：一条对应定理把该原语的实际 Rust 原子/屏障操作连接到所选内存模型，承接原 `system/V03/T06` 的“至少一个真实共享 guard、原子发布或 IRQ 原语的可检查对应证明”。D4：≥1 个真实源码负例（去掉 Release/Acquire 或等价变异）先生成再被冻结定理拒绝。D5：未支持的指令类与内存模型缺口清单入库。D6：main 固定 SHA 的 required 收据中新目标为 VERIFIED。 | 其余原语（`system/V03/T03`）；所选后端的干净 bootstrap 与 CI（触发检查新建 `system/V07` 任务、`system/V07/T05`）；整核弱内存（`system/V03/T04`、`system/V03/T07`）；机器码对应（`system/V04/T01`） | M；≤4 PR，完整门 ≤2 次 |

### system/V09 时间界与进展

登记调度公平性、等待与回收的最终排空、WCET/响应上界等进展与时间义务及其时钟、抢占与输入前提，并证明两项单核活性：控制线程有界等待与取消后的最终排空。安全性定理不推出这些性质（[形式化契约](../../../docs/architecture/kernel-formal-verification.md)）；WCET、多核进展与时序侧信道只登记为 OPEN。

**退出条件：** 本节任务全部 COMPLETE；义务登记入库，`system/V09/T01`、`system/V09/T02` 各一个 required 定理 VERIFIED；WCET、多核进展与时序侧信道在登记中为 OPEN。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| system/V09/T00 | system 中版本化的进展与时间义务登记文件，及拒绝缺前提条目的元数据检查 | `system/V00/T00` | D1：登记文件入库（路径在开工记录写明），含调度公平性、等待与回收最终排空、WCET/响应上界三类，冻结清单 ≤12 条，其中包括 `system/V00/T30`、`system/V01/T05` 行内列名排除的公平性、最终排空与时间界条目。D2：每条写明具名前提（时钟、抢占、公平、输入）、建立者 Task ID 与状态 OPEN 或 VERIFIED。D3：栈最坏界条目引用 `system/M15/T05` 的结论，未交付时为 OPEN。D4：多核进展、WCET 与时序侧信道各登记为 OPEN 条目，并写明有无承接任务。D5：形式化元数据检查拒绝缺前提或缺建立者的条目，一正一负样例。 | 活性证明（`system/V09/T01`、`system/V09/T02`）；WCET 分析工具；栈界求解（`system/M15/T05`） | S；1 PR |
| system/V09/T01 | required 定理：单核调度在声明周期额度下控制线程的有界等待 | `system/V09/T00`、`system/V01/T05`、`system/M15/T00` | 纲要。粗略判据：周期额度 P、量子 Q 下处于 Ready 的控制线程在 ≤K 个调度点内被选中（K 的表达式开工时冻结）；公平性与时钟前提为具名假设，并对应 `system/V09/T00` 的条目；1 个真实源码负例被拒。启动条件：依赖 COMPLETE。 | 多核进展（`system/V09/T00` 登记为 OPEN）；WCET 证明；取消后排空（`system/V09/T02`） | 纲要 |
| system/V09/T02 | required 定理：取消后等待记录与引用在有限步内排空，reap 可执行 | `system/V09/T00`、`system/V01/T05`、`system/V00/T29` | 纲要。粗略判据：在统一等待 owner（`src/waits/`）中，取消后至多 M 步内等待记录被消费或放弃、引用归还，引用排空后 reap 可执行；范围只限 waits 与 objects；1 个真实源码负例被拒。启动条件：依赖 COMPLETE。 | 跨核回收排空（`system/V03/T07`）；其他注册表（另建任务）；有界等待（`system/V09/T01`） | 纲要 |

### 形式化主线与功能主线的交叉门

本表只配对功能入口与对应证明门，不修改既有 M00–M14 的历史关闭条件，也不建立整里程碑互为前置。功能侧与证明侧按各自任务行分别关闭：M 任务只把新入口义务登记为 OPEN 并运行影响检查（TS-13），证明任务可以把对应功能任务列为前提，功能任务不等待证明任务（例外：`system/M15/T05`、`system/M15/T06` 以 `system/V04/T04` 交付的调用图工具与特权可达清单为工具前提，不等待证明结论；待负责人确认，见项目页 OD-15）；联合审核只发生在第三列点名的 V 任务（`system/V03/T05`、`system/V04/T03`），其余行不设联合关闭。“正式功能准入”是 V06/V07 定义的独立标记，不是任何 M 任务的关闭条件。

| 功能入口 | 对应证明门 | 联合关闭的边界 |
| --- | --- | --- |
| 功能 `system/M07/T01`、`system/M07/T02` | 证明 `system/V00/T03`、`system/V00/T04`；涉及映射/上下文时 `system/V02/T01`、`system/V02/T02` | 分别关闭，无联合审核。M 侧把 CRT/TLS、装载与系统调用消费的内核前提登记为 OPEN 义务；用户 std 源码不因内核定理被证明。 |
| 功能 `system/M07/T03`、`system/M07/T07` | 证明 `system/V01/T05`、`system/V01/T06`、`system/V02/T10` | 分别关闭，无联合审核。新等待、线程创建与 TLS 语义先登记义务；旧单线程证明不覆盖它们。 |
| 功能 `system/M10/T00`、`system/M10/T02`、`system/M10/T06`、`system/M10/T07`、`system/M10/T08`、`system/M11/T00` 的新 syscall/ABI 入口 | 无既有 V 任务 | 分别关闭，无联合审核。新入口义务登记为 OPEN；证明范围确定时按滚动扩展规则新增 V 任务，功能任务不等待。 |
| 功能 `system/M15/T00`–`system/M15/T04`、`system/M15/T08`、`system/M15/T09`、`system/M15/T11`、`system/M15/T12` | 证明 `system/V01/T06`（T02、T04、T11）、`system/V02/T05`（T08）、`system/V02/T07`（T03、T12） | 分别关闭，无联合审核。M15 任务登记新入口义务并运行影响检查；受影响既有证明按 [触发检查](../../../docs/governance/proof-development.md#触发检查) 重验或写豁免记录，不在 M15 任务内修证明或门。T00、T01、T09 的新入口无既有 V 任务，义务保持 OPEN。证明任务以对应 M15 任务为功能前提，诊断控制器的历史验收不代表新入口已证明。 |
| 功能 `system/M15/T06` | 证明 `system/V04/T03` | 联合审核只在 `system/V04/T03`：发布 profile 即发布声明配置，剔除的诊断入口不进入声明范围，保留的入口归属 V 任务或标 OPEN；`system/V04/T04` 先以首个声明 profile 关闭，不等待 `system/M15/T06`。SMP 与设备合并镜像由 `system/M15/T13` 交付，不在本行声明范围；是否纳入发布声明由负责人决定（项目页 OD-16）。 |
| 功能 `system/M16/T00`、`system/M16/T09` | 证明 `system/V02/T09`、`system/V02/T08` | 分别关闭，无联合审核。DMA 授权与排空的软件义务与 CPU 侧撤权分别声明；PCIe 入站窗口与 bus master 授权（`system/M16/T09`）的义务归 `system/V02/T09`；未验证 IOMMU 约束的 DMA 驱动留在可信基内。 |
| 功能 `system/M08/T00`、`system/M08/T01` | 证明 `system/V03/T00`、`system/V03/T03` | 分别关闭，无联合审核。协议可先证明；固定映射启动探针不代表共享应用准入。 |
| 功能 `system/M08/T02`、`system/M08/T03` | 证明 `system/V03/T01`、`system/V03/T02`、`system/V03/T04`、`system/V03/T07` | 分别关闭，无联合审核。功能任务交付真实适配器，`system/V03/T04`、`system/V03/T07` 以其为前提检查并发精化；适配器不等待 V03 的证明任务。 |
| 功能 `system/M08/T04`、`system/M08/T07`、`system/M08/T08` | 证明 `system/V03/T05` | 联合审核只在 `system/V03/T05`：精确 Pi 5 四核、内核级负载与 Pi 5 litmus 证据和证明前提共同审核，四条 CPU 上线日志或顺序状态测试不能关闭；`system/M08/T06` 的收益与 `system/M08/T09` 的满载交互另行验收，引用本门时以 `system/V03/T05` 当时的状态为准。 |
| 功能 `system/M14/T04`、`system/M14/T05` | 证明 `system/V04/T03` 的声明边界 | 分别关闭，无联合审核。前者交付在 Casxi 上实际编译/运行/检查形式化工程，后者约束内核发布证明，两类能力互不冒充完成。 |

## 共同验收契约

本节列出任务行引用的技术契约；契约条目只在任务行判据点名时才是该任务的验收要求（TS-01）。

- [内核形式化](../../../docs/architecture/kernel-formal-verification.md)：实际源码精化、可信计算基、required 目标、负向敏感性、顺序/并发/架构/二进制及发布声明边界；采纳方向见 [ADR-0008](../../../docs/decisions/0008-kernel-formal-verification.md)。
- [微内核](../../../docs/architecture/microkernel.md)：MK-01–04、PERF-01–03、授权/撤权、恢复和 Rust 可信边界。
- [平台硬件](../../../docs/architecture/hardware-platform.md) 与 [多核](../../../docs/architecture/multicore.md)：缓存、地址/设备/DMA、1/2/4 vCPU 功能与无 icount 多线程 TCG 竞争、Pi 5 独立验收。
- [应用服务](../../../docs/architecture/application-platform.md)、[标准库](../../../docs/architecture/standard-library-support.md) 与 [运行时](../../../docs/architecture/runtime-integration.md)：Job/文档/PAL、完整兼容矩阵、PY/PF-C/PF-R/PF-K 以及可信检查结果。
- [CAS 协同设计](../../../docs/architecture/cas-system-codesign.md)：普通 Rust std、总预算、嵌套并行、数据/缓存/所有权、热点汇编、真实负载和持续能耗。数学语义不进入 EL1。

证据适用时记录与任务判据相关的字段：平台/固件/工具链/引擎与 ABI/协议版本、源码/依赖/制品身份、RAM 限额及峰值堆/栈/存储、计时来源、退出/取消/回收；这些字段不给任务增加判据（TS-01）。主机、交叉链接、QEMU、Pi 5、真实 GUI 和整机热/电源结果分别记录；固定 icount 不换算为真机速度。

任务全部完成才能关闭对应 Milestone；受限切片按精确范围记 PASS，未覆盖最终范围仍保持开放。性能优化在基线后、优化前冻结阈值；硬件性能没有结果时保持 NOT RUN。某个 Milestone 结案不自动关闭 CAP、R 阶段或整个 Project。

## 项目交付物

完成后提供可复现的 QEMU/Pi 5 镜像及配方、BSP/诊断工具、版本化 syscall/SDK/权限资源契约与隔离测试、服务/应用登记与文档/Job/GUI 适配、真实后端样例/资源和兼容矩阵、各组件精确版本组合，以及构建/模拟/部署恢复/应用开发说明。形式化 V 系列另交付版本化抽象规范、实际源码提取与精化定理、必需证明构建门、工具 bootstrap/CI、二进制对应证据和绑定精确制品的证明包；声明明确未覆盖项及可信假设。

System 集成验收不替代 CAS 算法、UI 产品交互、语言引擎移植或电气/机械各自验收。完整 CPython 生态与 Lean/Lake 属明确必需目标，按 [运行时契约](../../../docs/architecture/runtime-integration.md) 验收；其他可选引擎（如 Rocq）及具体包版本的已验证兼容范围单独声明，不削弱完整目标。
