# System 交付计划

本文是 System 里程碑、任务、依赖与关闭条件的唯一来源；[项目页](../progress/projects/system.md) 只维护执行状态与证据入口。
编号、状态规则见 [跟踪约定](../docs/governance/tracking.md)，2026-10-09 的旧新映射见 [编号迁移](id-migration.md)。

## 项目边界

`system` 是项目键，显示名为 `casxi · System`，实现仓库为 `casxi-system`。EL1 机制、BSP、EL0 服务、用户态库/工具链与系统集成由 System 交付；CAS 数学、UI 交互、语言引擎源码及组件测试归各自仓库。尚未启动的组件不预建 Project。

CAP-22 的完整标准库、POSIX/GNU/Linux 兼容、shell、动态库/插件、网络/TLS、桌面框架与 Lean，以及 CAP-13/21 的 Python/本地形式化和 CAP-23 的多核并行均为必需目标。最小静态/单核闭环可以先交付，但不关闭这些后续门。M00–M03 已结案的限定范围保留，不因新目标追溯扩大。

## 里程碑目录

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

## 依赖与实施顺序

任务表“依赖”表示完成验收所需前置成果；契约讨论、审计与主机原型可以提前进行。编号用于稳定定位，不表示串行日期。引用整个 Milestone 表示其全部任务完成；引用具体任务只需要该切片，避免让首次服务/标准库闭环等待整个后期平台。

- 当前机制路径：诊断/地址空间 → 上下文/调度 → 有界 IPC → 等待组合验证与集成 → 同步预算转借、转授/撤权 → 共享缓冲、root/设备授权 → 隔离回归。具体实施顺序见下表，任务验收依赖保持有效。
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

简单锁、现有有界表和现用 allocator 保持可比较基线。大规模无锁重写、整核证明、运行时热调参不作为首次完整应用链路前置；E08 密钥功能另行形成产品与威胁模型契约，不由网络/TLS 任务附带关闭。

### 当前推进顺序

本阶段按 2026-10-12 的范围调整，只以以下两项作为完成目标：

1. **审计与并发契约**：完成 `system/M07/T00`、`system/M14/T00` 的 E07 依赖、接口、许可、测试和缺口审计，补齐 `system/M08/T00` 的所有权、锁序、原子发布、内存属性、在线拓扑与跨核预算规则。未核实的接口或传递依赖保留明确缺口；清单生成不代替语义审查。
2. **运行时与多核实现**：按审计约束推进 `system/M07/T01–T02` 的 CRT/TLS、授权堆、固定 sysroot 和真实标准库切片，以及 `system/M08/T01–T04` 的通用次核、跨核调度、停止/失效/排空回收和 Pi 5 四核。各自遵守任务验收依赖，同时补 E01/E02/E04 的原生竞争、预算守恒与失败回收证据；Go 的最小机制前置见下节。

E03 性能基线和 E05/E06 真实应用实验暂时移出本阶段，不阻塞上述两项的实现或阶段结案。已有测试结果、失败记录与未覆盖范围保留；正确性、权限、预算和回收的回归检查，以及适用的 Pi 5 实机验证继续执行。实际 std 消费者仍用于接口/依赖审计和标准库切片验收。

后续恢复 E03 时，仍先测同一实现的自然波动，再冻结效应量/方差门，以固定输入、等价权限检查、消费和回收语义比较复制/共享。E05/E06 仍在真实应用及所需服务/显示输入接入后，依 `system/M07/T04`、`system/M08/T05–T06` 和 `system/M09` 比较分配策略、1/2/4 核收益与满载交互。此次调整不删除最终产品要求，不将未运行实验标为完成，也不以阶段结案代替完整 M07/M08/M14 的验收。

#### Go 切片的最小机制前置

[Go 固定配置审计](../progress/history/system/2026-10-12-go-configuration.md) 已确认，关闭 cgo 或限制 GOMAXPROCS 都不能消除 OS 线程、原子等待与虚拟内存语义。M07/T02 的 goroutine 切片因此需要提前实现 M07/T03 所依赖的最小机制；不能等到 T02 结束才开始所有同进程线程工作。采用以下子顺序，不改变任务的完整关闭条件：

1. M07/T01 的一般 ELF／SDK 入口与线程组契约：分开进程地址空间、线程上下文和资源寿命；线程共享受权映射及父账本，各自保留栈、TLS、完整上下文和退出身份。
2. 在同一契约下实现最小线程创建／启动／退出／join、原子比较后登记等待及唤醒、截止／取消和代次保护；保留控制容量。先验证单核，再依 M08/T00–T03 开放跨核与回收，不以不同私有进程代替同地址空间线程。
3. 增加保留、提交、停用／清零和释放区分的受权虚拟内存接口及确定的时间／熵失败契约；解除映射与复用须经过适用停止、失效确认和引用排空。C break 不代替这一后端，GC 安全点也不由内核抢占自动提供。
4. 固定原生 Go 目标／入口／sysroot，再完成 M07/T02 的真实分配、集合、文件、时间与 goroutine 切片。Linux/AArch64 仍是兼容参考；CGO_ENABLED=0 是首个配置，不关闭 cgo 目标。
5. M07/T03 保留完整 G/M/P、GC／栈增长／异步抢占／netpoll／cgo、多语言线程和上游套件验收。最小机制或首次 Go 程序通过均不关闭 T03、完整标准库或 E07。

SMP 路径仍依次推进固定映射下的 IPC／取消／唤醒与总预算、跨核失效和安全回收、Pi 5 四核。实际 CAS/UI 接入及 E05/E06 保留为后续阶段，恢复后仍遵循原有依赖。

Pi 5 测试可按软件门和精确制品自行安排；需要人工接线时先给出具体步骤。自动电源控制、模拟通过、物理运行与真实界面成绩分别记录。以上顺序不把完整运行时、应用或四核要求降为可选项，也不改变已有任务的关闭条件。

## 已结案范围

system/M00–M03 不为此次文档整理补造新 Task 或测试成绩。原 M02-A–D 的返回帧、平台 IRQ 契约、有界 IRQ 工作和模拟反向验收仍属于 M02；GPR/栈/NZCV 恢复与 FP 禁用不代表完整用户 FP 切换。原 M03 的应用配额准备在 M05/M07 实现，cache-off 页/堆基线不等于应用隔离。

历史记录见 [R01 基础](../progress/history/roadmap/R01-system-foundation.md) 与 [用户态/内存记录](../progress/history/system/userspace.md)。原宿主时间派生模式的计数倒退 FAILED、根因待查保持开放；固定 icount 不构成硬件时序承诺。

## 任务定义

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

## 共同验收契约

- [微内核](../docs/architecture/microkernel.md)：MK-01–04、PERF-01–03、授权/撤权、恢复和 Rust 可信边界。
- [平台硬件](../docs/architecture/hardware-platform.md) 与 [多核](../docs/architecture/multicore.md)：缓存、地址/设备/DMA、1/2/4 vCPU 功能与无 icount 多线程 TCG 竞争、Pi 5 独立验收。
- [应用服务](../docs/architecture/application-platform.md)、[标准库](../docs/architecture/standard-library-support.md) 与 [运行时](../docs/architecture/runtime-integration.md)：Job/文档/PAL、完整兼容矩阵、PY/PF-C/PF-R/PF-K 以及可信检查结果。
- [CAS 协同设计](../docs/architecture/cas-system-codesign.md)：普通 Rust std、总预算、嵌套并行、数据/缓存/所有权、热点汇编、真实负载和持续能耗。数学语义不进入 EL1。

证据固定平台/固件/工具链/引擎与 ABI/协议版本、源码/依赖/制品身份、RAM 限额及峰值堆/栈/存储、计时来源、退出/取消/回收。主机、交叉链接、QEMU、Pi 5、真实 GUI 和整机热/电源结果分别记录；固定 icount 不换算为真机速度。

任务全部完成才能关闭对应 Milestone；受限切片按精确范围记 PASS，未覆盖最终范围仍保持开放。性能优化在基线后、优化前冻结阈值；硬件性能没有结果时保持 NOT RUN。某个 Milestone 结案不自动关闭 CAP、R 阶段或整个 Project。

## 项目交付物

完成后提供可复现的 QEMU/Pi 5 镜像及配方、BSP/诊断工具、版本化 syscall/SDK/权限资源契约与隔离测试、服务/应用登记与文档/Job/GUI 适配、真实后端样例/资源和兼容矩阵、各组件精确版本组合，以及构建/模拟/部署恢复/应用开发说明。

System 集成验收不替代 CAS 算法、UI 产品交互、语言引擎移植或电气/机械各自验收。Lean/Lake 属明确必需目标；其他引擎、CPython 全生态或 Rocq 等具体兼容范围按选型和真实准入结果声明。
