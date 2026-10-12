# System 交付计划

本文是 System 里程碑、任务、依赖与关闭条件的唯一来源；[项目页](../progress/projects/system.md) 只维护执行状态与证据入口。
编号、状态规则见 [跟踪约定](../docs/governance/tracking.md)，2026-10-09 的旧新映射见 [编号迁移](id-migration.md)。

## 项目边界

`system` 是项目键，显示名为 `casxi · System`，实现仓库为 `casxi-system`。EL1 机制、BSP、EL0 服务、用户态库/工具链与系统集成由 System 交付；CAS 数学、UI 交互、语言引擎源码及组件测试归各自仓库。尚未启动的组件不预建 Project。

CAP-22 的完整标准库、POSIX/GNU/Linux 兼容、shell、动态库/插件、网络/TLS、桌面框架与 Lean，以及 CAP-13/21 的 Python/本地形式化和 CAP-23 的多核并行均为必需目标。最小静态/单核闭环可以先交付，但不关闭这些后续门。M00–M03 已结案的限定范围保留，不因新目标追溯扩大。

内核形式化是未来构建与发布的主要工程目标，由独立编号序列 system/V00–V06 管理并随项目进展扩展，与 M00–M14 功能路线并行。技术范围与可信边界见 [内核形式化契约](../docs/architecture/kernel-formal-verification.md) 和 [ADR-0008](../docs/decisions/0008-kernel-formal-verification.md)。M14 在设备上运行形式化工具的产品能力分别验收；已有功能定义和历史结论不追溯扩大为证明成果。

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

## 形式化验证里程碑序列

V 是形式化验证专用的独立编号，与功能路线 M00–M14 并行管理；每个 V 里程碑都有自己的范围、T00 起始任务、状态和关闭条件。当前包括首批五个里程碑、工具资格与状态连接的 V05，以及功能证明准入与开发流程的 V06；验证路线继续随独立验收范围扩展。编号不表示等待全部功能完成，跨线前提由具体任务依赖表达。

| ID | 成果名称 | 范围与关闭边界 |
| --- | --- | --- |
| system/V00 | 形式化工程与对象生命周期 | 必需证明构建门、可复现工具链、真实 Thread/身份/等待外层和完整对象池生命周期精化。 |
| system/V01 | 权限、IPC 与预算顺序精化 | 权限图/转授、共享等待和 IPC、预算借贷及跨模块串行事务安全。 |
| system/V02 | 内存、架构与系统安全 | 分配/ASID/页表、用户边界/上下文、设备撤权与系统级顺序安全；架构义务显式分层。 |
| system/V03 | SMP 并发与跨核回收 | 唯一执行、聚合预算、确认回收协议及真实共享实现、弱内存/架构适配和多核验收。 |
| system/V04 | 二进制对应与发布证明边界 | 机器语义/可信计算基、源码到二进制对应、可复现发布及声明范围的义务闭包。 |
| system/V05 | Rust 验证后端资格与状态连接 | 保留同源比较选型成果，采用 Lean+Aeneas 的 required 门与源码对应、可检查的实际状态连接；不再持续维护活动 Verus 对照。 |
| system/V06 | 功能证明准入与开发流程 | 提案/独立契约、需求到义务的追踪、依赖变化与未证明行为的拒绝门，以及真实对象等待功能的端到端验收。 |

### 随 System 进展滚动扩展

- 每次推进功能任务或修改内核机制，同时检查实际调用路径、规范、所有权、不变量、集成边界与证明覆盖；更新相关 V 任务并重验受影响证明。功能和证明可以并行，进度分别维护。
- 工作属于已有未完成里程碑的验收范围时，在该 V 里程碑下补充任务与依赖；新增机制、架构/并发模型、平台或安全性质形成可独立验收的新范围时，新增下一个 V 编号，并明确生产入口、证明目标、可信边界、前置依赖和关闭条件。
- 已新增 V05、V06；后续按 V07、V08……继续编号；有具体 System 范围和验收目标时才登记，不提前建立空里程碑。新增条目在计划和项目状态页同步维护，并给出对应功能任务；需要功能前提时引用具体任务，避免把整条路线互设为前置。
- 已关闭的 V 里程碑保留原版本/配置和证据；后续扩大范围建立新任务或新里程碑，不能把旧 PASS 扩大到新实现。V04 的发布论证也只覆盖当时声明范围，System 新进展必须继续补齐相应证明与制品验收。

功能成绩不自动成为形式化成绩；旧编号与临时合并编号的映射见 [迁移记录](id-migration.md#内核形式化独立里程碑)。

## 依赖与实施顺序

任务表“依赖”表示完成验收所需前置成果；契约讨论、审计与主机原型可以提前进行。编号用于稳定定位，不表示串行日期。引用整个 Milestone 表示其全部任务完成；引用具体任务只需要该切片，避免让首次服务/标准库闭环等待整个后期平台。

- 首要证明路径：`system/V00/T00` → 本地必需证明门与可复现提取 → Thread/身份/对象池 → 权限/共享等待/IPC/预算 → 内存/架构 → SMP 组合 → 二进制与发布声明。任务级依赖见 V00–V06；各次构建只对登记的实际证明目标作声明，覆盖区域变更必须重验受影响证明。
- 既有机制路径：诊断/地址空间 → 上下文/调度 → 有界 IPC → 等待组合验证与集成 → 同步预算转借、转授/撤权 → 共享缓冲、root/设备授权 → 隔离回归。具体实施顺序见下表，任务验收依赖保持有效。
- 板级工作与通用 QEMU 工作分别推进。新硬件范围先完成适用模拟/制品审核，再独立验证精确 Pi 5 制品。
- `system/M07/T00`、`system/M14/T00` 和 `system/M08/T00` 可从现有基线开始；真实依赖审计应在实现库、装载和等待接口前提供约束。
- 最小原生应用路径：root → 基础文件/流 → CRT/标准库切片 → 文档/Job/GUI → std UI/CAS。R02 的普通 Rust std CAS 主机开发独立推进。
- SMP 独立形成通用并发回收和 Pi 5 四核门，再联合服务与真实负载关闭 `system/M08`；固定映射探针或四条上线日志不能关闭它。
- 完整兼容环境按任务依赖并行建设。稳定 ABI 可先声明经过真实运行时验证的子范围；完整 CAP-22 仍须全部要求/测试矩阵通过。

### 研究吸收后的执行切片

根据 [内核研究](../docs/research/kernel-research-2026-10.md) 和 [实验矩阵](../docs/research/kernel-experiments-2026-10.md)，采用以下执行顺序。E 编号仍是实验索引，不新增正式任务，也不将研究结论记作实现通过。

| 顺序 | 对应任务/实验 | 本步交付与边界 | 后续入口 |
| --- | --- | --- | --- |
| 1a | `system/M05/T05`，E01 串行基线 | 等待生命周期契约；有界状态模型与实际 Rust 机制逐步比对；记录状态/转移覆盖、失配轨迹、模型界限及负例敏感性。保留 notification、IPC、join 的截止/完成语义；仅主机模型不关闭 T05 或 E01。 | 1b；反例先成为代码回归 |
| 1b | `system/M05/T05`，E01 集成 | 跨类型等待身份、准入、受权取消和共用控制器；旧 dispatch 结清后才应用唤醒。实际 EL0 混合等待、迟到取消、退出/容量耗尽和资源基线验证；各注册表保留自己的结果与容量语义。 | T05 适用门通过后进入 2 |
| 提前开展 | `system/M08/T00`；`system/M07/T00`、`system/M14/T00`，E07 主机审计 | 与 1a/1b 配套明确每核/线程/进程/共享所有权、锁序与发布条件；固定真实 std 多线程、C/C++、Go 和 Lean/Lake 消费者，提取 TLS、等待、映射、文件与子进程语义。两类审计分别记录，不把候选锁或主机样例当目标运行验收。 | 约束等待、装载与预算接口；SMP 开放共享访问前完成同步门 |
| 2 | `system/M05/T08`，E02 | 优先建立同步短服务预算转借、唯一持有者、嵌套/超时/死亡/取消结算；以严格总账为基线，父作用域限制和已消费债务不因迁移/重建消失。T06 可依其前置独立推进，不要求先完成共享缓冲。 | T08 通过后解锁跨核调度/Job 依赖；每核额度包另作对照实验 |
| 3 | `system/M05/T06–T07`、`system/M08/T00–T03`，E03/E04 | 转授/回滚和控制 IPC 容量先于共享缓冲；明确撤权、失效确认、引用排空、可复用的阶段与有界清理。跨核总账、shootdown 和确认失败另验；比较复制/共享完整生命周期成本。 | 按原依赖进入 root、EL0 服务、通用 SMP 和 Pi 5 多核 |
| 4 | `system/M07/T04`、`system/M08/T05–T06`，E05/E06 | 真实 CAS/UI 负载可用后比较 Job arena、有界 worker 缓存、批量与 1/2/4 核收益，冻结正确性、尾延迟、内存与取消回收门。 | 完整兼容与真实应用联合验收 |

小模型先覆盖现有串行所有者；双核交错、弱内存、IRQ handoff 和目标轨迹关联分别扩大边界。统一生命周期不自动合并所有注册表，不静默改变同刻完成优先级；未来 futex 需单独定义私有/共享对象身份及解除映射后的复用语义。完成保留结果与控制容量应贯穿调度和回收，不只统计登记成功。

简单锁、现有有界表和现用 allocator 保持可比较基线。V 系列将内核证明设为持续主线；整核证明尚未闭合不阻断所有功能探索，但已覆盖机制的变更必须重验，新增机制在设计时登记规范和待证明义务。大规模无锁重写、运行时热调参不作为首次完整应用链路前置；E08 密钥功能另行形成产品与威胁模型契约，不由网络/TLS 任务附带关闭。

### 当前推进顺序

1. 以 Lean+Aeneas 的 V05 required/状态连接和 V06 提案到验收流程作为新功能开发起点，实际通过范围以 [项目状态](../progress/projects/system.md) 和 [流程验收记录](../progress/history/system/2026-10-11-proof-development.md) 为准；原 V00/T00–T01 的契约与门、历史后端比较证据保留，活动 Verus 工程不再维护。下一阶段由 `system/V00/T02` 独立交付固定工具的干净 bootstrap、真实 CI 与远端准入部署；本机缓存与本地完整门成功不替代该验收。
2. 在 `system/V00/T03` 与 `system/V05/T02` 的实际 Thread/等待组合基础上，按 [SYS-AUTH-001](../docs/proposals/object-authority-lifecycle.md) 优先补齐 `system/V00/T04` 通用 requested-rights 参数与权限衰减，再以空池初始化、资源引用和 activate 元数据切入 `system/V00/T05`；分配/完整对象池生命周期保持完整关闭条件。仅在 CONTROL 调用下证明的辅助函数及尚无独立契约的共享计数 helper 保持冻结，扩大输入域后才能开放变更；已有等待 wrappers 通过不关闭上述剩余范围。权限/共享等待/预算按 V01 推进；提前开展 `system/V03/T06` 的真实低层原语可行性与 `system/V04/T00` 的机器语义探测，不能等顺序覆盖完成后才发现弱内存/架构方法缺口。
3. 同时维持 `system/M07/T00`、`system/M14/T00` 的真实运行时约束和 `system/M08/T00` 的并发所有权契约。`system/M07/T01–T03` 可继续 CRT/TLS、授权堆、固定 sysroot 和标准库探索；修改已覆盖内核路径时补齐证明与回归，不等待V04 全部验收才运行首个应用。完整 std、POSIX/GNU/Linux、动态库、网络/TLS、桌面及本地 Python/Lean 的最终范围不缩减。
4. `system/M08/T01–T04` 的真实多核实现与V03 的对应协议/适配任务交叉验收：先每核状态与共享发布，再唯一分派和累计总账，再停止/失效/排空回收及 Pi 5 四核。顺序协议证明不能替代弱内存、真实 stop acknowledgment 或硬件缓存门；固定映射探针不准入一般共享调度/回收。
5. 真实应用和服务可用后，继续 `system/M07/T04`、`system/M08/T05–T06`、M09 的集成和 E03/E05/E06 测量。独立启动方差、完整生命周期成本、1/2/4 核收益、满载 GUI/取消与资源守恒共同验收。V04 最终绑定精确制品的证明覆盖、可信假设和未闭合义务，功能成绩不能扩大形式化声明。

Pi 5 测试可按软件门和精确制品自行安排；需要人工接线时先给出具体步骤。自动电源控制、模拟通过、物理运行与真实界面成绩分别记录。以上顺序不把完整运行时、应用或四核要求降为可选项，也不改变已有任务的关闭条件。

## 已结案范围

system/M00–M03 不为此次文档整理补造新 Task 或测试成绩。原 M02-A–D 的返回帧、平台 IRQ 契约、有界 IRQ 工作和模拟反向验收仍属于 M02；GPR/栈/NZCV 恢复与 FP 禁用不代表完整用户 FP 切换。原 M03 的应用配额准备在 M05/M07 实现，cache-off 页/堆基线不等于应用隔离。

历史记录见 [R01 基础](../progress/history/roadmap/R01-system-foundation.md) 与 [用户态/内存记录](../progress/history/system/userspace.md)。原宿主时间派生模式的计数倒退 FAILED、根因待查保持开放；固定 icount 不构成硬件时序承诺。

## 功能任务定义

每个任务在实现前冻结支持范围、版本、样例及验收阈值；通过记录列出实际验证层次。下面均为交付要求，不是成绩。

### system/M04 Pi 5 单核内核与基础 BSP

有限探针 → 完整内核 → 完整 RAM/缓存 → PCIe/RP1 GPIO；SMP 独立归 M08。

| Task ID | 成果 | 验收依赖 | 必须验证的行为 |
| --- | --- | --- | --- |
| system/M04/T00 | 最小启动与 UART | — | 固定板卡/固件/DTB/镜像，次核停驻，EL2 入口、三次冷启动及独立新鲜回显；不能外推 EL1 内核。 |
| system/M04/T01 | EL1 入口与 FDT | `system/M04/T00` | EL2→EL1、有界 FDT/RAM/保留区和完整位宽地址；三轮冷启动/回显，解析图不等于全 RAM 读写。 |
| system/M04/T02 | GIC、物理定时 IRQ 与异常返回 | `system/M04/T01` | 核对实际 DTB/控制器，计时来源、IRQ/返回寄存器与故意故障；三轮真机重复，不由 CPU 名推断 GIC 版本。 |
| system/M04/T03 | MMU 与有界分配探针 | `system/M04/T02` | 页权限/精确故障/TLBI、32KiB 页池、8KiB 临时堆与 4GiB 地址处一页；cache-off、三轮真机，保持有限范围。 |
| system/M04/T04 | 完整内核物理目标 | `system/M04/T03` | 独立完整内核启动包/串口协议、实际启动/EL0/异常调用链栈审查；共享入口/物理计时模拟后，精确新制品的完整内核和适用 EL0 负载真机验收。 |
| system/M04/T05 | 完整 RAM 与缓存契约 | `system/M04/T04` | 核对实际可用/保留 RAM，扩展分配窗口并读写测试；开启缓存、内存属性/屏障/代码同步及单核回归。不得继承 cache-off 或一页高 RAM 结论。 |
| system/M04/T06 | PCIe/RP1 与最小 GPIO | `system/M04/T04` | 实际固件交接、PCIe 窗口/ranges、时钟/复位/中断与 GPIO 输入输出；SoC UART 与 RP1 UART 分开，临时 EL1 驱动标明退出条件。 |
| system/M04/T07 | 板级诊断与可重复启动 | `system/M04/T05`、`system/M04/T06` | 匹配 ELF 的 build-id/离线符号化与故意故障定位、CPU 修订/errata 核对、固件/电源/散热/恢复说明和重复上电；完整 USB/显示/网络另验。 |

### system/M05 用户态与微内核机制

单核地址空间、完整上下文、调度、capability/IPC、root/装载、设备授权与隔离回归。

| Task ID | 成果 | 验收依赖 | 必须验证的行为 |
| --- | --- | --- | --- |
| system/M05/T00 | 契约、诊断与持久资源 | `system/M02`、`system/M03` | 对象/权限/等待状态机、持久内核池/堆、构建标识/符号化/有界帧回溯；创建回滚、OOM 保留量、栈损坏退化、无分配日志。 |
| system/M05/T01 | 地址空间与用户入口 | `system/M05/T00` | EL0/SVC、安全 usercopy、私有页/栈/guard、cache-on、ASID/TTBR/TLBI、动态 Process/Thread 与页归还；失效引用、创建回滚/同伴存活/终态回收。 |
| system/M05/T02 | 完整上下文 | `system/M05/T01` | GPR/SP/ELR/SPSR/TLS/地址空间、v0–v31/FPCR/FPSR；交错恢复和非法状态终止声明域，内核 softfloat 与用户 ABI 分开。 |
| system/M05/T03 | 调度与生命周期 | `system/M05/T02` | 单核抢占/周期额度/优先级/轮转/等待/退出/join，进程身份绑定父子总额度；忙循环、syscall 洪泛、控制与后台进展、重建不清债。 |
| system/M05/T04 | Thread/Endpoint 权限与有界 IPC | `system/M05/T03` | 逐进程 Thread/Endpoint capability、标量 ABI v0、双字 call/receive/reply 与一次性 reply token；关闭/撤销/超时/死亡单赢家、引用排空。只关闭已定义的有界子范围。 |
| system/M05/T05 | 通知与可靠等待 | `system/M05/T04` | notification、等待集成、受权用户取消/时间接口；比较/登记/睡眠不丢唤醒，超时/取消/死亡与代次竞争、保留控制容量。 |
| system/M05/T06 | 消息转授与撤权回滚 | `system/M05/T05` | copy/move 权限转授、衰减、失败原子回滚和撤权排空；每主体节点预约、控制表/IPC 预留，祖先关闭不导致无限共享池耗尽。 |
| system/M05/T07 | 共享缓冲与有界队列 | `system/M05/T06` | 全部可写别名封存、描述符/代次、复制与共享生命周期、背压/篡改/重映射/退出回收；设备/DMA 在途引用另受设备门约束。 |
| system/M05/T08 | 同步预算转借与优先级传播 | `system/M05/T05` | 唯一执行预算持有者、有界优先级传播/等待环检测，调用超时/死亡/取消后的归还；不复制额度、不遗失债务，区分同步服务和异步 Job。 |
| system/M05/T09 | EL0 root 与静态装载 | `system/M05/T06` | 固定段引导 root/BootInfo；EL0 从只读 bundle 解析受限静态 ELF并受权 spawn，不依赖尚未启动的文件服务；截断/溢出/重叠/入口、W^X 别名/代码同步/越权拒绝。 |
| system/M05/T10 | 首个 EL0 设备授权样例 | `system/M05/T09` | QEMU 真实驱动的白名单 MMIO、IRQ 投递/屏蔽/重新使能；pending IRQ 死亡、旧 epoch、洪泛/越界和受限撤权，普通逻辑不留 EL1。 |
| system/M05/T11 | 隔离回归与测量入口 | `system/M05/T07`、`system/M05/T08`、`system/M05/T10`、`system/M04/T05` | 真实客户/服务的创建→阻塞→强杀→撤权→重启回到基线；MK-01–03 适用项、版本化实验 SDK/ABI、有界每核追踪及溢出计数；QEMU 功能与 Pi 5 PERF-01 分列。 |

### system/M06 EL0 基础服务与恢复

服务拓扑/恢复、文件/标准流/时间/随机、普通驱动交接、持久存储与更新恢复。

| Task ID | 成果 | 验收依赖 | 必须验证的行为 |
| --- | --- | --- | --- |
| system/M06/T00 | 服务拓扑与恢复 | `system/M05/T09` | 服务依赖/epoch/权限、App/Session/Job/服务句柄与异步归账；死亡/重连、结果未知、退避和终止回收，supervisor 失败边界明确。 |
| system/M06/T01 | EL0 文件服务 | `system/M06/T00` | VFS/只读 bundle/有界 tmpfs；授权目录 open/create/stat/readdir/read/write/seek/truncate/rename/close，路径逃逸、短 I/O、配额/损坏/重启清理；查询存储等级。 |
| system/M06/T02 | 标准流、时间与随机 | `system/M06/T00`、`system/M05/T05` | 会话 stdin/out/err、EOF/背压/输入取消，单调时间/截止及挂钟不可用状态；真实熵依赖或明确失败，无假成功桩，等待不占 GUI。 |
| system/M06/T03 | Pi 5 普通驱动交接 | `system/M06/T00`、`system/M05/T10`、`system/M04/T06` | 已支持 UART/RP1 等普通驱动迁入 EL0，证明旧驱动停止、新实例唯一拥有；MMIO/IRQ/复位/时钟权限，首次 DMA 前核实隔离/一致性/停止与排空。 |
| system/M06/T04 | 持久存储与掉电恢复 | `system/M06/T01`、`system/M06/T03` | QEMU VirtIO 块与 Pi 5 存储分别实现，固定格式；写完成/原子可见/耐久、真实 flush/断电恢复、满盘/损坏/取消在途 I/O，服务/设备引用未排空不复用缓冲；关联 R06。 |
| system/M06/T05 | 更新与系统恢复 | `system/M06/T04` | 按 [恢复契约](../docs/architecture/system-recovery.md) 校验版本化包/文档，更新权限与普通运行分开；更新中断/失败恢复、保存→停算→关机的服务协议，真实电源切断由 R05/R06 联合验收。 |

T03 的 RP1 中断子范围使用 GPIO17→1kΩ→GPIO27 固定夹具，经内部 PCIe legacy INTA（GIC INTID 261）交付原生通知。MSI/MSI-X、所有入站窗口及 bus mastering 保持禁用。软件门包含 GIC 字段/写失败、外来源拒绝、序列/代次、通知权限、停止读回失败与日志变异测试；QEMU 验证通用机制及 RP1 明确不可用，不能代替板级中断验收。实机门预先固定为同一精确镜像三次独立冷启动：每次两个正常 owner 各消费四个 GPIO 边沿，第三 owner 在已捕获未消费时故障；确认屏蔽/排空/通知回收/永久隔离、定时器与既有等待继续进展。新 owner 不继承旧序列，设备 IRQ 通过后才结案 T03 并进入 T04；首次 DMA 仍另设停止、一致性及引用排空门。

### system/M07 用户态标准库与原生应用

工具链/CRT/sysroot、完整 Rust/C/C++/Go 标准库及线程/TLS/异常语义、源码移植和真实 std UI/CAS。

| Task ID | 成果 | 验收依赖 | 必须验证的行为 |
| --- | --- | --- | --- |
| system/M07/T00 | 工具链与完整依赖审计 | — | 固定 Rust/C/C++/Go 标准/编译器及 Go runtime、target/CRT/sysroot/builtins/原子/unwind、许可证与上游测试；同时建立完整 POSIX/GNU/Linux ABI、shell、动态库、网络/TLS、框架和 Lean/Lake 的版本/要求/测试/缺口矩阵。 |
| system/M07/T01 | 用户态 CRT 与 SDK | `system/M07/T00`、`system/M05/T09` | 静态 ELF、入口/参数/环境/栈、TLS 模板/初始化、Go 入口/栈/runtime 依赖契约、堆映射与授权 I/O、正常退出/析构；固定版本重建 sysroot，宿主工具/目标产物分开，不依赖内核测试入口。 |
| system/M07/T02 | 标准库可运行切片 | `system/M07/T01`、`system/M06/T01`、`system/M06/T02` | 真实 Rust std 集合/输出/文件/时间、C 分配/数学/格式化/文件、C++ 容器/析构、Go 分配/集合/文件/时间与 goroutine 可运行切片；真实服务往返，切片限制不关闭完整目标。 |
| system/M07/T03 | 完整常用语义与源码移植 | `system/M07/T02`、`system/M05/T05` | 同地址空间多线程、每线程栈/TLS/errno/析构/join/同步、原子后端，C++ 异常/RTTI/展开/I/O，Go G/M/P、GC/栈增长/抢占/netpoll/cgo；Rust/C/C++/Go 上游测试及实际第三方源码移植，FFI/OOM/权限/故障/重复回收。 |
| system/M07/T04 | 真实 std UI/CAS 集成 | `system/M07/T03`、`system/M09/T03`、`system/M04/T05` | 同一普通 Rust std CAS/UI 在 QEMU 和 Pi 5 运行、版本化服务/取消/隔离/回收；数学组件自验，真实界面联合验收，主机预览不替代设备。 |

### system/M08 多核系统与并行作业

通用 SMP、Pi 5 四核、有界并行 Job、多作业与作业内并行、实际 1/2/4 核收益和满载交互。

| Task ID | 成果 | 验收依赖 | 必须验证的行为 |
| --- | --- | --- | --- |
| system/M08/T00 | 状态与同步契约 | — | 现有与新增状态逐项标注 per-CPU/线程/进程/共享、所有权/锁序/原子发布/内存属性/在线拓扑及预算；审计单核 unsafe 假设，本核关 IRQ 不代替跨核同步。 |
| system/M08/T01 | 通用多核启动 | `system/M08/T00`、`system/M05/T02` | QEMU 1/2/4 vCPU，独立入口/启动栈、共享初始化仅一次、每核 IRQ/计时/当前任务/idle 与有界启动失败；开放共享访问前核实缓存契约。 |
| system/M08/T02 | 跨核调度与总预算 | `system/M08/T01`、`system/M05/T08` | 线程唯一运行归属、分派/迁移/IPI/跨核唤醒、整数/TLS/FP/SIMD/地址空间、IPC/取消竞争与累计总账；控制/后台有进展。 |
| system/M08/T03 | 跨核失效与安全回收 | `system/M08/T02`、`system/M05/T07` | TLB shootdown/ASID 复用、撤权/退出及页/对象/栈回收等全部相关核确认和引用排空；失败/超时不冒充成功，此门前仅允许固定映射探针。 |
| system/M08/T04 | Pi 5 四核平台 | `system/M08/T03`、`system/M04/T05` | 实际固件四核启动、共享缓存/内存属性、IPI/每核计时及负载回归；板级启动协议独立核对，不继承单核探针或 QEMU 结果。 |
| system/M08/T05 | 有界并行 Job 服务 | `system/M08/T03`、`system/M09/T01`、`system/M07/T03` | 输入快照、worker/队列/粒度/背压、父 Job 累计预算、嵌套库并行额度、跨核取消/超时/死亡/唯一合并提交与安全回收；主机/单核契约不代替真实并行。 |
| system/M08/T06 | 应用收益与满载交互 | `system/M08/T04`、`system/M08/T05`、`system/M07/T04` | 多独立 CPU 密集 Job 同时进展且至少一个真实计算作业内跨核拆分；Pi 5 固定工作量 1/2/4 核、正确性/吞吐/累计 CPU/内存/同步和真实 GUI/取消 p50/p95/p99/max，收益超出波动；基线后优化前冻结阈值。 |

### system/M09 文档、作业与 GUI 桥接

版本化文档/缓存、Job/PAL、图形/输入、真实客户与服务闭环。

| Task ID | 成果 | 验收依赖 | 必须验证的行为 |
| --- | --- | --- | --- |
| system/M09/T00 | 文档、变量与依赖 | `system/M06/T01` | Problem/Page/Region/Cell、独立 Scratchpad、源/依赖/设置版本、事务与有界序列化；纯计算缓存键/上限/失效、旧作业不可提交、未知版本诊断与同次启动保存重开；掉电另依赖持久存储。 |
| system/M09/T01 | Job 与运行时 PAL | `system/M06/T01`、`system/M06/T02`、`system/M05/T08` | 源码/依赖快照、会话标准流、诊断/产物、唯一终态、停止与总预算；输出洪泛有界、确认/停算/回收分测，非协作 FFI/OOM 以进程故障域恢复，流式设备数据与普通结果分开。 |
| system/M09/T02 | 图形与输入桥接 | `system/M09/T00`、`system/M09/T01`、`system/M07/T02` | 受限 surface/裁剪/提交/销毁、图片/字体、焦点代次/语义命令、分屏/撤销/剪贴板；版本化交互合并/批量结果/有界排版，视图关闭与 Job 生命周期解耦；真实输入显示另需设备驱动。 |
| system/M09/T03 | 真实服务与界面闭环 | `system/M09/T02` | EL0 客户经 SVC/IPC 文件→文档→Job→结果/视图→保存；主机契约、QEMU 边界、真实 UI/设备分列，长计算输入/呈现/取消时延共同验收。 |

### system/M10 POSIX/GNU、shell 与 Linux 兼容

完整标准/扩展矩阵、进程/信号/PTY/shell、未经修改的静态与动态 Linux 程序。

| Task ID | 成果 | 验收依赖 | 必须验证的行为 |
| --- | --- | --- | --- |
| system/M10/T00 | POSIX/GNU 进程与文件语义 | `system/M07/T03`、`system/M06/T01` | 按已冻结全量矩阵实现路径/链接/权限、创建/exec/wait/信号、mmap、线程/同步、locale/时间等；机制在 EL1、语义在受权 EL0 服务，标准/上游正反向测试。 |
| system/M10/T01 | 终端、shell 与基础工具 | `system/M10/T00`、`system/M06/T02` | 真实终端/PTY、交互 shell、管道/重定向/环境/路径、退出码/信号/作业控制、脚本与构建命令，GNU 扩展按基线验证。 |
| system/M10/T02 | Linux syscall 与二进制兼容 | `system/M10/T03`、`system/M11/T01` | AArch64 Linux UAPI/syscall 编号/参数/错误、ELF/libc/符号版本、futex/事件/内存/进程/信号/文件/网络；未经修改或重新编译的静态和动态程序、故障/权限/回收，原生移植另记。 |
| system/M10/T03 | 完整 POSIX/GNU 兼容矩阵 | `system/M10/T01`、`system/M12/T02` | 包括网络接口的全部固定标准/扩展清单与上游测试逐项通过；差异和缺口公开，不以一个可运行程序代表完整兼容。 |

### system/M11 动态装载与插件

动态 ELF/共享库/符号版本/TLS、dlopen/dlsym/dlclose 与并发卸载寿命。

| Task ID | 成果 | 验收依赖 | 必须验证的行为 |
| --- | --- | --- | --- |
| system/M11/T00 | 动态 ELF 与共享库 | `system/M07/T03`、`system/M05/T09` | ELF 解释器启动、依赖搜索/符号解析/版本/重定位、TLS/构造析构、W^X 和代码缓存同步；动态装载策略仍在 EL0。 |
| system/M11/T01 | 插件及卸载生命周期 | `system/M11/T00` | 真实 dlopen/dlsym/dlclose，缺库/冲突/并发/重复装卸、仍在运行代码/回调/线程的引用寿命、失败回滚与回收，静态替代不算通过。 |

### system/M12 网络与 TLS

真实网络驱动、IPv4/IPv6/TCP/UDP/socket/DNS、TLS/熵/时间/证书与故障恢复。

| Task ID | 成果 | 验收依赖 | 必须验证的行为 |
| --- | --- | --- | --- |
| system/M12/T00 | 网络设备与协议栈 | `system/M06/T00`、`system/M05/T10`、`system/M07/T02` | QEMU 与 Pi 5 网络驱动、DMA 隔离/停止前置门、IPv4/IPv6/TCP/UDP/socket、DNS/超时/异步等待、权限/资源限额；真实设备链路另需对应 BSP。 |
| system/M12/T01 | TLS、熵与证书 | `system/M12/T00`、`system/M06/T02` | 固定完整 TLS/密码库与协议版本，可信熵/时间/证书/主机名验证、客户端/服务端、错误/超时/断连重试，线程 TLS 与传输层 TLS 不混淆。 |
| system/M12/T02 | 联网与恢复联合验收 | `system/M12/T01`、`system/M06/T03` | 实际 Pi 5 联网、双端通信、DNS/TLS 失败/断连/服务重启与回收；模拟网络和实际设备分别验收，完整矩阵归档。 |

### system/M13 桌面应用框架

所选框架完整平台后端/SDK、多窗口与实际应用开发/移植及设备集成。

| Task ID | 成果 | 验收依赖 | 必须验证的行为 |
| --- | --- | --- | --- |
| system/M13/T00 | 框架后端与 SDK | `system/M09/T03`、`system/M11/T01`、`system/M10/T00` | 固定成熟桌面框架/显示协议/渲染后端，完整窗口/surface/事件循环/输入/文字/字体/剪贴板/文件/系统服务适配及开发 SDK。 |
| system/M13/T01 | 真实桌面应用与设备集成 | `system/M13/T00`、`system/M12/T02`、`system/M10/T02` | 真实程序开发/移植，多窗口/文件往返/网络/后台任务/隔离/回收，原生与 Linux 路径分别验收；QEMU 与 Pi 5 分列，离屏或主机预览不替代。 |

### system/M14 Python、Lean 与运行时联合验收

真实 Python、形式化本地编译/运行/检查、Lean/Lake 工具链、稳定契约及完整平台联合验收。

| Task ID | 成果 | 验收依赖 | 必须验证的行为 |
| --- | --- | --- | --- |
| system/M14/T00 | 引擎审计与选型 | — | 固定 Python/证明候选与 Lean/Lake 版本/库集、许可证/构建工具/未解析符号，GC/栈/异常/文件/线程/TLS/时间/随机/动态依赖；输出 PAL 缺口和真实源样例。 |
| system/M14/T01 | 真实主机基准 | `system/M14/T00` | 同样例正确输出、错误证明/诊断、编译产物格式与资源参考；主机结果不计设备验收。 |
| system/M14/T02 | 目标平台真实垂直样例 | `system/M14/T01`、`system/M07/T02`、`system/M09/T01` | 实验 v0 下真实源码链路与 EL0/SVC/PAL，峰值堆/栈/存储、耗时/停止/重复回收；可信同域探针单独标记，不能替代最终 EL0 工作者。 |
| system/M14/T03 | Python 完整链路 | `system/M14/T02`、`system/M09/T03`、`system/M04/T05` | PY 门：源码/用户模块、I/O、源位置异常、无限循环停止、堆耗尽与重复回收、GUI 联动/保存重开；QEMU 与 Pi 5 分列。 |
| system/M14/T04 | 形式化编译、运行与检查 | `system/M14/T02`、`system/M09/T03`、`system/M04/T05` | PF-C/PF-R/PF-K 三门分别通过；本地源码/固定依赖→真实产物→装载运行，独立受限 checker/认证结果，错误/损坏证明拒绝，逻辑/公理/假设/未完成项和版本显示。C 中间代码必须完成所需本地编译/链接。 |
| system/M14/T05 | Lean/Lake 完整工程 | `system/M14/T04`、`system/M10/T02`、`system/M11/T01`、`system/M12/T02` | 固定本地工程构建、C 编译/链接、运行/检查、库导入/共享库/动态插件、shell/子进程、网络依赖/缓存/离线重建；原生与未修改 Linux 路径分别验证。 |
| system/M14/T06 | 稳定 ABI 与服务基线 | `system/M14/T03`、`system/M14/T04`、`system/M07/T04` | 真实 Python 和 PF-C→PF-R 加 PF-K 至少各一组走 EL0/SVC/PAL，适用 std/源码移植/UI/CAS 路径通过且必需缺依赖落实；发布精确 ABI/协议/支持范围，窄声明不覆盖未验环境或 Pi 5。 |
| system/M14/T07 | 完整平台联合验收 | `system/M14/T05`、`system/M14/T06`、`system/M08`、`system/M10`、`system/M11`、`system/M12`、`system/M13`、`system/M06` | 真实 CAS/绘图/所选 FFI、完整兼容矩阵、Python/证明/Lean/桌面、故障恢复、持久化与版本组合全部适用门通过；热点优化按 Rust/内建函数/汇编差分+ABI+抢占/迁移+Pi 5 微基准及完整负载准入；整机热/电源/能耗与 R05/R06 联验。 |

## 形式化验证任务定义

V00–V06 分别验收，每个里程碑的任务从 T00 编号；现有 35 项形式化任务。首批 27 项保留原编号，新增 V03/T06、V05/T00–T02 及 V06/T00–T03；依赖保留具体源码与功能前提。临时合并历史中的 V00/T06–T26 不重新分配。

### system/V00 形式化工程与对象生命周期

先固定实际 Rust → 提取语义 → 抽象规范的关系，再证明持久对象表的初始化和闭包。源码提取通过、独立模型证明、生产源码精化和本地/CI 复现分别验收，不以文件数量或只读清单关闭任务。

| Task ID | 成果 | 验收依赖 | 必须验证的行为 |
| --- | --- | --- | --- |
| system/V00/T00 | 范围、规范与可信边界 | — | 固定保护对象、身份、操作/错误语义、初始状态、可达不变量、抽象关系和支持配置；列出 Rust/提取器/Lean/库/硬件后端等可信项和未覆盖义务，明确安全、活性、时间界及各层完成条件；以实际源码入口核对规范。 |
| system/V00/T01 | 本地 required 目标与可信收据 | `system/V00/T00` | 在 system 中版本化 `targets.json` 与 `check-formal.py`：required 目标不可漏跑、空选或降级；绑定生产源/提取输入/生成物/证明/工具身份，实际重新提取与检查所有登记定理及公理依赖；旧收据、篡改、缺工具、仅提取及证明失败必须拒绝，门控负向测试和实际语义变异分别成立。该任务仅关闭本地门。 |
| system/V00/T02 | 验证工具 bootstrap 与 CI 复现 | `system/V00/T01`、`system/V05/T01` | 固定实际采用后端的工具源码/二进制/依赖来源和校验，干净目录从版本化输入准备工具、生成并检查 required 目标；实现仓库 CI 使用同一入口，缓存失效/污染、离线依赖缺失、错误平台/版本均明确失败。提供真实干净环境和 CI 收据；本机已有缓存成功不算 CI 验收。最终合入候选重验，并在目标分支部署及回读 required 检查保护；主题分支 CI 通过、合入候选通过和远端拒绝门分别记录，全部交付后才关闭本任务。 |
| system/V00/T03 | 真实 Thread 初始化与状态写回 | `system/V00/T01`、`system/V05/T00` | 按所选后端同源验证 `objects/mod.rs` 的实际 Thread 初始化、wait snapshot/apply 及 `wait_state.rs`，证明初始投影、快照/写回往返一致及只写规定字段的 frame property；实际错误原子性由 T04 的 wrappers 证明，核心定理接到生产数据表示，保留私有构造器。独立重写的同形结构或 fixture 自证不能关闭。 |
| system/V00/T04 | 身份、权限查找与等待外层 | `system/V00/T03`、`system/V05/T02` | 实际 `thread_index/thread_key_index`、rights 衰减和三个 wait wrappers：pool/slot/generation/rights 精确验证，ticket 绑定原线程；错误保持全表，成功只改目标槽/core 字段及规定计数；证明与 core 结果精化及旧 ticket 拒绝，身份/权限比较变异击穿目标定理。 |
| system/V00/T05 | 完整对象池生命周期闭包 | `system/V00/T04` | 覆盖 `objects/allocation.rs`、`lifecycle.rs`、`resources.rs` 和有关表：创建/activate/quiesce/terminate/finish/reap 保持 owner、live/allocated、active 唯一与引用义务；代次耗尽不复用，保留控制容量，失败仅改允许的审计字段；将所有生命周期转移纳入 trace，证明未停止/引用未空不能回收。prepare/硬件 quiescence 的外部契约单列。 |

`system/V00/T05` 按下表在同一任务内分段验收，承接 [SYS-AUTH-001](../docs/proposals/object-authority-lifecycle.md) 的基础切片，不新增任务编号，也不改变完整关闭条件。结构不变量由实际初始化建立并由全部适用操作保持，不能仅假设测试构造的池有效；既有全输入域叶操作定理保留，不因新增可达性证明而缩域。

| 实施段 | 必须交付的证明与验收条件 |
| --- | --- |
| 池不变量与基础操作 | 规定各表槽位、pool/完整 key、父对象存在性和精确计数关系；`allocated_threads` 等于所有占用的子线程，`live_threads` 等于非 `Dead` 子线程，包含仍 active 的 `Dying`，并保持 `live ≤ allocated ≤ limit ≤ T`。区分该集合与决定进程继续准入的非 `Dying/Dead` 子线程集合。由 `new` 建立不变量，补齐 `vacant`、`validate_class`、饱和审计计数和线程引用叶操作的实际契约，以此解释后续索引、unwrap 和加减法的安全前提。诊断快照会累加端点和通知的外部引用，须从可达状态或调用方额度证明其各自总和不超过 `usize::MAX`；不能由每个单独计数器有界推定总和有界。 |
| 创建与代次事务 | 精化 `bootstrap_kernel/create_pair/create_process_with_thread/create_thread` 的完整错误顺序、回调调用次数、父子同步发布与失败审计；失败不发布槽位、消耗对象代次或收费。普通分配不得占用预留后缀，控制分配按实际搜索顺序选择槽位，不扩大为始终有空位的保证。全池非复用覆盖 process、thread、endpoint、notification、authority 的所有 `next_generation` 写入，包含成对分配与单次分配的耗尽边界；线程等待的局部代次另与既有等待不变量连接。 |
| 终止、静止与等待连接 | 精化 `exit_thread/terminate_thread/terminate_process/fault_process` 及实际 `stop_thread/stop_process/finish_thread/quiesce`；证明首次退出原因保持、关闭准入、终止先结清待完成等待、active 线程延迟到 quiesce 才死亡，以及 live 只递减一次。池不变量约束 active 指向存在的 `Running/Dying` 线程；循环内部使用明确的阶段不变量，不把操作结束时的状态关系强加给中间步骤。错误和成功均证明完整池 frame。 |
| 关联表与回收 | 精化端点、通知、authority 的创建、关闭、保留/释放及 reap，建立它们持有的内部线程 pin 与外部引用的关系；证明 `reap_thread/reap_process` 的 owner、计数和排空前提来自初始化与保持定理。非终态、仍 active 或仍有引用/资源义务时不得回收；回收后的旧身份必须失效。 |
| 有限轨迹闭包 | 将创建、停止、静止、回收、关联表和既有等待操作全部纳入实际实现的有限 trace，证明每一步保持声明的不变量、代次历史和允许写集，保留针对关键转移与引用归属的源码负例。泛型容量、单池身份范围、协议前提及未覆盖组合分别列出；有限安全轨迹不推出公平性、最终排空、时间界或 SMP 安全。 |

引用证明采用独立的 ghost ledger（只存在于规格中的义务账本）：按真实拥有者区分内部 pin、capability、登记项、共享映射/队列及执行资源，使计数对应尚未解除的义务。合法 release 必须消耗调用方自己持有且已满足排空条件的义务，不能仅凭总计数非零推定可释放；尤其不能把端点等内部 pin 当作外部调用方的引用消费。账本的取得、转移和释放必须连接实际 Rust 操作，不是给缺失实现证明增加一个假定。T05 的模块级轨迹结论明确量化合法调用协议；`capabilities`、`waits`、IPC、通知、join、`shared` 和 `execution` 等软件调用方仍须在既有 V01/V02 的相应任务中证明建立该协议。未完成的调用方义务保持开放，不能以“受信调用方”为名列为 TCB，也不能据模块定理宣称无前提的系统回收安全。

外部责任按真实接合点验收：泛型 prepare 的终止、无 panic 与外部失败回滚由其调用实现建立，不能从对象表失败原子性推出；quiesce 必须发生在实际恢复内核根页表和栈之后，`execution::finish/suspend` 的元数据顺序与硬件事实分别证明。Mapping 对接撤销、失效和清理，Cpu 对接切换结清，Dma 对接设备停止/屏障；Wait 计数按实际登记责任解释，不能等同于所有待完成等待的数量。原生 join 不保留对象引用，目标回收前 publish 或显式 release、等待方 teardown 时 abandon 的责任须独立证明；共享 waits 控制器另外持有的线程引用不能与之混同。上述软件义务及 V02/V03 的硬件接合完成前，只发布各自已闭合的条件结论。

V00 实施切片保持 T00–T05 的独立关闭条件。T01 以已有生产 wait core 为第一个 required 目标，覆盖扩大后同步更新目标声明；T03/T04 优先同源验证实际方法；提取阻碍先保存诊断并按 V05 评估后端，必要的最小私有生产重构须保持实际调用和原契约。仅证明 helper 时 wrapper 义务仍开放；固定容量实例不能冒充任意 const generic 容量，单 pool 非复用也不能冒充跨重建实例身份唯一。T02 可与 T03–T05 并行，但 V00 验收前工具复现和语义证明必须分别完成。引用计数叶操作的通过只为完整生命周期提供切片，不关闭 T04/T05。

### system/V01 权限、IPC 与预算顺序精化

以V00 的对象身份和引用不变量为前提，证明独占所有者下的实际跨模块事务；随后为 SMP 提供可线性化的操作规范。

| Task ID | 成果 | 验收依赖 | 必须验证的行为 |
| --- | --- | --- | --- |
| system/V01/T00 | capability 解析与衰减 | `system/V00/T05` | `capabilities/mod.rs`、`types.rs`、`grants.rs`、`reservation.rs`：caller/namespace/类型/权限正确，权限只能衰减，非活跃/closed/transfer/moving 节点不可解析；非复用 token、主体配额和控制预留成立。 |
| system/V01/T01 | 撤销与转授引用事务 | `system/V01/T00` | `cleanup.rs`、`transfer.rs`、target 引用后端：祖先保留、无环、revoke 恰好移除后代并保留源；预检→释放→发布无中途失败；copy/move commit/abort 原子，关闭祖先/跨空间/复用/失败回滚不泄漏引用或恢复已撤权来源。mapping/IRQ/DMA 撤销另验。 |
| system/V01/T02 | 共享等待身份与容量精化 | `system/V00/T05`、`system/V01/T00` | `waits/admission.rs`、`completion.rs` 与各登记源：一线程一身份、精确取消、完成保留到消费/放弃、引用/容量守恒、准入回滚及控制容量隔离；身份复用和同刻完成规则与原生实现相符。 |
| system/V01/T03 | IPC、通知与 join 组合 | `system/V01/T02`、`system/V01/T01` | `ipc/`、`notifications/`、`objects/joins/`、`waits/transfers.rs`：call/receive/reply、超时/取消/死亡单赢家、一次消费/回复、先前代次拒绝及实际登记的 call/join 依赖图无环；消息/转授结果共同提交，服务死亡及迟到完成不复活对象。 |
| system/V01/T04 | 预算、作用域与借贷精化 | `system/V00/T05`、`system/V01/T02` | `scheduler/budget/credit.rs`、`scopes/`、`loans.rs`、`waits/budgets.rs`：祖先额度、周期/债务、唯一原始预算来源、嵌套借贷和撤回守恒；实际 overshoot 全额记债，不能假设消费永不超过上限；删除/重建/死亡不清债，运行中不可提前结算。 |
| system/V01/T05 | 顺序组合事务安全 | `system/V01/T03`、`system/V01/T04` | 对共享等待、调度和 execution 的实际组合入口证明 frame/失败原子性、引用与总账保持；validate→wake→consume 后续不可失败的前提成立，旧 dispatch 和下游借贷结清后才能唤醒。给出任意有限组合 trace 安全和单独的活性/时间前提，逐模块孤立成功不足以关闭。 |

### system/V02 内存、架构与系统安全

将地址/所有权逻辑与硬件操作契约连接。不能预设提取工具支持任意 unsafe、裸指针或 asm；每个不能提取的后端需给出独立证明义务和对应方法，不能用不透明成功桩替代。

| Task ID | 成果 | 验收依赖 | 必须验证的行为 |
| --- | --- | --- | --- |
| system/V02/T00 | 分配器与资源区间精化 | `system/V00/T04` | `memory/types.rs`、`extents.rs`、`page.rs`、`heap.rs`：区间有效/不重叠、bank/对齐/容量保持，arena/owner/generation 精确释放，分裂合并守恒，零化失败不发布且重试仍需全零化；数组 bounds、算术溢出及错误状态变化均证明。 |
| system/V02/T01 | ASID 与页表逻辑/后端义务 | `system/V02/T00`、`system/V00/T05` | `arch/aarch64/asid.rs`、`paging/`、`address.rs`、`cache_range.rs`：代次/lease、descriptor/权限/W^X、页表容量和地址算术；失效失败保留资源。针对实际后端证明或独立验证其既定架构契约，明确 DSB/TLBI/ISB、代码发布和先停止后释放的假设；描述符证明不扩大为缓存/硬件隔离。 |
| system/V02/T02 | 用户边界与上下文对应 | `system/V02/T01`、`system/V00/T05`、`system/M07/T00` | `execution/`、usercopy、SVC/异常与 `arch/aarch64/context/`：用户地址/长度/权限、返回状态验证、GPR/TLS/FP/SIMD 布局对应、异常域与完整保存恢复；证明 Rust 前后条件与汇编/布局契约接合，支持原生线程/FFI 的实际要求；不以寄存器模型代替真实汇编执行。 |
| system/V02/T03 | 设备撤权与外部引用义务 | `system/V02/T01`、`system/V01/T01`、`system/M05/T10` | 实际设备 lease、IRQ epoch、共享 frame/queue 引用与撤权路径：停止读回失败即隔离，在途 IRQ/回调/设备/DMA 未排空不释放；CPU 访问控制与 DMA 隔离分别声明，所选设备后端契约必须落实，未支持 DMA 不宣称已证明任意 DMA。 |
| system/V02/T04 | 顺序系统安全组合 | `system/V01/T05`、`system/V02/T02`、`system/V02/T03` | 把对象、权限、映射、执行和设备生命周期精化到统一系统规范；证明声明范围的权限完整性、空间隔离、资源守恒及回收安全；功能正确性、信息流/机密性和终止/时间界分别列义务，不以单组件定理或测试覆盖率代替系统定理。 |

### system/V03 SMP 并发与跨核回收

先证明实际 `src/smp/` 的串行协议，再证明真实共享实现精化这些协议。协议组件存在或所有交错样例通过，不等于第二 CPU 已启动，也不证明弱内存。

| Task ID | 成果 | 验收依赖 | 必须验证的行为 |
| --- | --- | --- | --- |
| system/V03/T00 | 唯一执行 Owner 协议 | `system/V00/T04`、`system/M08/T00` | 提取 `smp/ownership.rs`，证明非复用 thread/dispatch/CPU claim、reserve/start/stop/settle、取消后不可启动、未确认停止不可复用；硬件保存完整 context 的 observation 前提显式化。 |
| system/V03/T01 | 聚合 Ledger 与一次结算 | `system/V03/T00`、`system/V01/T04` | 提取 `smp/budget.rs`，证明所有 CPU 共享父账本、预留后执行、一次结算/转借、原始上下文不复制、未确认 grant 不退还、overshoot/debt 不清除；全祖先预留与失败回滚有组合证明。 |
| system/V03/T02 | 冻结确认集与退休协议 | `system/V03/T00`、`system/V02/T01` | 提取 `smp/retirement.rs`：在 `Retirement::new` 接受的初始 CPU/设备/引用集合完整包含全部真实持有者的前提下，证明初始确认义务不得无有效确认而消失（固定 CPU 成员/epoch 不变，pending 设备/引用仅按有效观察清除），旧 epoch/外部/缺失确认不能满足义务；stop→invalidate→drain→reclaim 有序，超时隔离不复用。该协议不证明集合采集完整性或观察真实性，由 T04 连接真实持有者；对任意有限 trace 证明，不只枚举四核顺序。 |
| system/V03/T03 | 共享 guard、发布与每核适配 | `system/V03/T00`、`system/V03/T06`、`system/V02/T02`、`system/M08/T01` | 迁移实际共享 `KernelResources` 和每核 SP/current/fixup/IRQ/栈；唯一事务 guard、线性化点、Release/Acquire 和 coherent Normal/shareable backing，IRQ 不获取事务锁，重试失败不冒充完成。逐个实际原子/屏障/汇编操作连接内存模型和架构契约，顺序 `&mut` 证明不足以准入。 |
| system/V03/T04 | 跨核调度与回收组合精化 | `system/V03/T01`、`system/V03/T02`、`system/V03/T03`、`system/V02/T04`、`system/M08/T02`、`system/M08/T03` | 真实 adapter 在同一事务内协调 Owner、Ledger、等待/转借和映射；证明初始确认集合覆盖全部实际翻译/执行/设备/引用持有者，把 T02 的集合完整性和观察前提连接到真实采集与操作；旧 CPU 停止且结清后迁移/唤醒，所有冻结核 TLBI 确认与设备/引用排空后回收，丢失/重复/迟到 IPI、拓扑变化、取消与死亡保持安全；不存在 boot-lifetime 共享可变别名。 |
| system/V03/T05 | 多核安全、进展与平台联合门 | `system/V03/T04`、`system/M08/T04`、`system/M08/T06` | 同一声明范围在 QEMU/Pi 5 1/2/4 核验证实际并行、共享可见性、TLS/FP/SIMD/页权限、饱和控制响应及失败隔离；与公平性、时钟/抢占假设下的进展结论对应，实际收益/延迟由 M08 的精确负载验收，不由证明推定速度或硬件正确。 |
| system/V03/T06 | 实际低层原语与内存模型可行性 | `system/V00/T00`、`system/M08/T00` | 在实际共享 guard/原子发布/IRQ 或页表后端中选代表原语，固定源码与 AArch64 配置、unsafe/别名/内存序假设，验证所选后端能表达并连接真实操作；给出可复现支持或失败结果、语义缺口及继续采用条件。必须至少有一个真实原语的可检查对应证明，单纯工具安装或顺序模型不关闭；该任务不声称整个 SMP 已证明。 |

低层首次探测依照 [SYS-LOW-001](../docs/proposals/low-level-proof-pilot.md) 固定实际原语、工具支持与语义缺口；阳性寄存器块证明不替代共享 guard/IRQ 对应条件。

### system/V04 二进制对应与发布证明边界

源码级精化保留编译器、提取器和架构契约边界；最终必须将可发布声明连接到实际执行制品。方法在义务与技术探测后确定，不预先假定现有提取器能够证明 LLVM、链接器或任意汇编。

| Task ID | 成果 | 验收依赖 | 必须验证的行为 |
| --- | --- | --- | --- |
| system/V04/T00 | 机器语义与可信计算基契约 | `system/V00/T00` | 列出 Rust/各验证后端与 AArch64/ABI/链接布局的语义差距，固定编译器/优化/目标特性、unsafe/asm/外部代码和工具供应来源；为每项分配证明、翻译验证或明确可信假设，实际探测所选方法。清单本身不关闭后续对应义务。 |
| system/V04/T01 | 源码到二进制对应 | `system/V04/T00`、`system/V02/T04`、`system/V03/T04` | 对声明范围交付可检查的源码/中间表示/机器码对应证据，涵盖编译优化、布局、链接、上下文汇编、异常和架构操作；固定工具和硬件语义可保留明确假设，未证明的普通内核实现路径或二进制对应义务必须保持 OPEN，不得改列 TCB 后关闭；排除精确有限配置须显式说明且不得宣称完整内核。ELF 哈希、反汇编 diff 或测试一致不能单独代替语义对应。 |
| system/V04/T02 | 可复现发布证明包 | `system/V00/T02`、`system/V04/T01` | 从固定版本/配置重建精确镜像与 required 证明包，绑定源码、工具、依赖、公理、生成语义、二进制和平台配置；独立环境验证、防止旧收据/缺目标/被替换产物准入，覆盖变更导致相应证明失效。不得在无证据时标记已发布或已上板。 |
| system/V04/T03 | 发布声明与义务闭包 | `system/V04/T02`、`system/V03/T05` | 审核产品声明的全部内核入口/配置/故障/并发路径是否映射到定理；允许明确的输入/环境/公平性前提以及逻辑/工具/硬件可信边界，未证明的实现或二进制对应义务保持 OPEN，不得转列 TCB 以关闭任务。精确有限配置排除必须显式且不得宣称完整内核，未闭合义务阻止超范围“整核已证明”声明；验证独立复核和适用软件/硬件验收一致，准确公布功能、安全、活性、时间/侧信道及硬件边界。任务关闭不替代 M07–M14 的完整应用能力验收。 |

### system/V05 Rust 验证后端资格与状态连接

这是具有独立关闭条件的新增范围，先于更深的对象池扩展执行；编号不表示等待 V04。保留 V00–V04 的既有成果和任务编号，现有 Lean required 证明不得因新工具试验降级。

| Task ID | 成果 | 验收依赖 | 必须验证的行为 |
| --- | --- | --- | --- |
| system/V05/T00 | 同源实际模块对照与选型 | `system/V00/T00`、`system/V00/T01` | 参考 Atmosphere 的规格与权限方法，对实际 `ObjectPool::retain_thread_ref/release_thread_ref` 固定 REF-01–07：身份/错误顺序、精确增减、全池错误/成功 frame、往返恢复与执行安全；覆盖任意句柄/计数，64 位且通用容量或共同真实 8/16 配置。两后端记录源码/工具/规格、全部执行变换、TCB、成本及失败诊断；局部工具补丁绑定上游 base、精确 diff、实际构建与依赖身份，验证支持/拒绝形状及错误/回写语义；对完整通过后端验证冻结规格下的真实源码变异拒绝。允许另一后端 UNSUPPORTED，但不可记成证明成功；只有获得可复现结论、至少一条完整合约路径及负例敏感性，才关闭选型，结果仅适用于该代表范围。 |
| system/V05/T01 | Lean+Aeneas 实现精化 required 门 | `system/V05/T00` | 将 Lean+Aeneas 的 REF-01–07 接入 `targets.json/check-formal.py`，保留旧目标及各自工具身份；实际提取必须对应生产函数与完整类型，拒绝执行体漂移、旧收据、缺工具、sysroot fallback、遗漏义务、sorry/admit/未知公理或前置条件缩域。固定补丁、stdlib/MIR、工具源码/二进制和 backend；分阶段校验生成、类型检查、全部证明/公理及前后输入稳定性。完成正向重建、门控负例和冻结规格的源码变异；独立比较 runner 不关闭本门。 |
| system/V05/T02 | Lean 状态与实际操作组合 | `system/V05/T00`、`system/V05/T01`、`system/V00/T03` | 对实际 wait core、Thread adapter 与对象查找的组合固定共享状态关系、机器整数、错误/失败、frame 与前置条件；在一致的 Lean+Aeneas 提取工程中重证所需实际切片，并提供可检查的逐操作连接及组合定理。即使同用 Lean，不同生成 namespace/类型副本和原工具/修补工具的配置差异也必须连接；文字一致、同名定理、测试/哈希或可信假设不代替连接。证明真实 wrapper 调用的状态关系、frame 与前提保持，跨层结论所依赖的实际执行体保持一致。桥接未闭合时明确保持组合 OPEN。 |

T00 的局部选型不预判其它可变 Rust 模块或 unsafe、SMP、架构、二进制后端。提取配置或工具支持缺口先诊断，再以原契约和源码负例重验；工具升级或 std/MIR/builtin 变化后重复资格检查，不将一次适配推广为所有借用形状都受支持。V03/T06 和 V04/T00 提前提供低层范围的实际证据。V05 关闭要求三项分别完成，不由单模块证明关闭工程集成与状态连接。

T01 的工具维护验收另含：窄 Option mutable unwrap 的直接引用与 TypesAnalysis 当前表示中无可见借用的 referent 边界（自由类型参数仍抽象，不推定所有未来实例）、None panic、Some 回写、generic/value-only/multiple-write/reborrow 正向与 nested 拒绝、冻结规格下的坏回写模型负例。旧 wait required 工具不得随试验原地替换；采用新配置须重新验收该目标。真实源码变异必须先生成和类型检查通过，再由对应冻结定理拒绝；工具/类型错误只记未完成。

T02 优先将实际 Thread ctor/snapshot/apply、wait core 和对象查找置于一致配置的同后端组合工程，或明确证明跨环境关系。引用 retain/release 的往返不能代替 Thread 快照往返，叶操作证明不能代替完整池生命周期。干净 bootstrap 与真实 CI 仍由 V00/T02 单独关闭。

### system/V06 功能证明准入与开发流程

本里程碑把提案、设计、实现和验证的约束落实为可复用交付流程，不替代各技术 V 范围。采用 [开发规范](../docs/governance/proof-development.md) 与 [提案模板](../templates/feature-proposal.md)，首个实例为 [SYS-WAIT-001](../docs/proposals/object-wait.md)。M/V 编号和历史状态保持独立，新功能正式验收要求适用的两侧条件同时满足。

| Task ID | 成果 | 验收依赖 | 必须验证的行为 |
| --- | --- | --- | --- |
| system/V06/T00 | 提案与独立契约规范 | `system/V00/T00` | build 交付版本化开发规范、提案模板与真实等待提案：需求/正反例、配置/量词、错误/frame、所有权/安全/活性/时间、TCB 与排除项、真实入口和语义变更审查。定义实现缺陷修复闭环，禁止契约弱化；文件可导航且计划/状态一致。文档通过不关闭执行门。 |
| system/V06/T01 | 功能义务与依赖追踪 | `system/V06/T00`、`system/V05/T01` | system 建立机器可读需求—真实入口—公开义务—required target—依赖映射，首个完整实例为实际等待；涵盖初始化、lookup、adapter、wrapper、成功与失败、输入配置及外部边界。检查未映射需求、遗漏/重复义务、悬空或循环依赖与目标降级；独立审查实际调用关系，清单本身不是调用闭包证明。 |
| system/V06/T02 | 变化失效与功能准入拒绝 | `system/V06/T01` | 将提交基线、实际变化和依赖影响闭包纳入本地准入，拒绝缺契约/未证明行为、缺目标、旧收据、规格/工具/配置漂移和未闭合依赖。明确遗留未覆盖范围与实验状态，不能靠声明 TCB 或只选已绿目标通过。正常完整功能、未登记变化、依赖漂移、删除/降级义务和污染收据均有正负例；本地检查不冒充真实 CI/远端保护，后者仍由 V00/T02 验收。 |
| system/V06/T03 | 真实等待端到端证明验收 | `system/V06/T02`、`system/V00/T03`、`system/V05/T02` | 对 SYS-WAIT-001 从提案/独立规格到实际 Thread 初始化/适配、身份、ObjectPool begin/complete/take 完成同源精化与组合；WAIT-R01–08 全部映射，真实源码负例和本地准入通过，Rust 回归与适用目标/QEMU 分列。严格声明串行独占、64 位及实际容量范围，共享等待注册表/全生命周期/SMP/机器层保持外部责任；真实实现缺陷修复后重证原契约，不能以工具错误、数量或文档通过替代验收。 |

T03 仅关闭该有限对象等待功能的本地开发/证明验收流程，不重开或扩大历史 system/M05/T05，也不提前关闭 V00/T04 的完整权限衰减与 V00/T05 的生命周期。V06 的准入不能证明所有提案都表达正确需求；规格充分性、依赖完整性与 TCB 增量必须持续独立审查。主库合并后的候选、干净 bootstrap、真实 CI 和发布仍按其各自任务和精确输入验收。

### 形式化主线与功能主线的交叉门

交叉门使用具体任务和支持切片，不修改既有 M00–M14 的历史关闭条件，也不把整个 M07/M08 设为V00 的前置。功能探索可以先行；采纳新流程后，新增或变化行为的正式验收必须满足适用功能门和证明义务，历史成绩不追认已证明。下表约束对应证明边界，功能准入还遵循 V06。

| 功能入口 | 对应证明门 | 联合关闭的边界 |
| --- | --- | --- |
| 功能 `system/M07/T01`、`system/M07/T02` | 证明 `system/V00/T03`、`system/V00/T04`；涉及映射/上下文时补 `system/V02/T01`、`system/V02/T02` | 可先探索和验证原生功能；正式验收新增或变化行为时，实际 CRT/TLS、装载和系统调用消费的内核前提必须与证明一致，用户 std 源码不因内核定理自动被证明。 |
| 功能 `system/M07/T03` | 证明 `system/V01/T05`、`system/V02/T02` | 多线程/同步/FFI 的新等待、线程创建和 TLS 语义先登记义务，再按真实内核实现扩大证明；不得以旧单线程证明覆盖。 |
| 功能 `system/M08/T00`、`system/M08/T01` | 证明 `system/V03/T00`、`system/V03/T03` | 协议可先证明；实际共享访问需每核状态、guard 与 coherent publication 门。固定映射启动探针不要求等待整个V03，却不能代表共享应用准入。 |
| 功能 `system/M08/T02`、`system/M08/T03` | 证明 `system/V03/T01`、`system/V03/T02`、`system/V03/T04` | 功能任务交付真实适配器，证明任务检查其并发精化；证据分别关闭，不把“证明等待适配器、适配器等待整个 V03 里程碑”写成循环依赖。 |
| 功能 `system/M08/T04`、`system/M08/T06` | 证明 `system/V03/T05` | 精确 Pi 5 四核安全/收益/交互证据与证明假设共同审核；四条 CPU 上线日志或顺序状态测试不能关闭。 |
| 功能 `system/M14/T04`、`system/M14/T05` | 证明 `system/V04/T03` 的声明边界 | 前者交付在 Casxi 上实际编译/运行/检查形式化工程，后者约束内核发布证明；两类能力互不冒充完成，也不建立整里程碑相互前置。 |


## 共同验收契约

- [内核形式化](../docs/architecture/kernel-formal-verification.md)：实际源码精化、可信计算基、required 目标、负向敏感性、顺序/并发/架构/二进制及发布声明边界；采纳方向见 [ADR-0008](../docs/decisions/0008-kernel-formal-verification.md)。
- [微内核](../docs/architecture/microkernel.md)：MK-01–04、PERF-01–03、授权/撤权、恢复和 Rust 可信边界。
- [平台硬件](../docs/architecture/hardware-platform.md) 与 [多核](../docs/architecture/multicore.md)：缓存、地址/设备/DMA、1/2/4 vCPU 功能与无 icount 多线程 TCG 竞争、Pi 5 独立验收。
- [应用服务](../docs/architecture/application-platform.md)、[标准库](../docs/architecture/standard-library-support.md) 与 [运行时](../docs/architecture/runtime-integration.md)：Job/文档/PAL、完整兼容矩阵、PY/PF-C/PF-R/PF-K 以及可信检查结果。
- [CAS 协同设计](../docs/architecture/cas-system-codesign.md)：普通 Rust std、总预算、嵌套并行、数据/缓存/所有权、热点汇编、真实负载和持续能耗。数学语义不进入 EL1。

证据固定平台/固件/工具链/引擎与 ABI/协议版本、源码/依赖/制品身份、RAM 限额及峰值堆/栈/存储、计时来源、退出/取消/回收。主机、交叉链接、QEMU、Pi 5、真实 GUI 和整机热/电源结果分别记录；固定 icount 不换算为真机速度。

任务全部完成才能关闭对应 Milestone；受限切片按精确范围记 PASS，未覆盖最终范围仍保持开放。性能优化在基线后、优化前冻结阈值；硬件性能没有结果时保持 NOT RUN。某个 Milestone 结案不自动关闭 CAP、R 阶段或整个 Project。

## 项目交付物

完成后提供可复现的 QEMU/Pi 5 镜像及配方、BSP/诊断工具、版本化 syscall/SDK/权限资源契约与隔离测试、服务/应用登记与文档/Job/GUI 适配、真实后端样例/资源和兼容矩阵、各组件精确版本组合，以及构建/模拟/部署恢复/应用开发说明。形式化 V 系列另交付版本化抽象规范、实际源码提取与精化定理、必需证明构建门、工具 bootstrap/CI、二进制对应证据和绑定精确制品的证明包；声明明确未覆盖项及可信假设。

System 集成验收不替代 CAS 算法、UI 产品交互、语言引擎移植或电气/机械各自验收。Lean/Lake 属明确必需目标；其他引擎、CPython 全生态或 Rocq 等具体兼容范围按选型和真实准入结果声明。
