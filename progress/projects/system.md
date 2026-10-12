# casxi · System：当前状态

- 更新时间：2026-10-12（America/Los_Angeles）；新增 [审计清单与并发协议](../history/system/2026-10-11-audit-protocols.md)，仍为未接入目标的部分范围；既有 [Go/依赖参考与启动数据](../history/system/2026-10-11-go-startup.md)；既有运行时主机参考、并发准入契约与 E03 测量基础，六次同镜像 Pi 5 冷启动通过，见 [运行时与通道记录](../history/system/2026-10-11-runtime-foundations.md)。`system/M06/T00–T05` 已按既定顺序完成当前单核基础服务门，八次新候选 Pi 5 冷启动、十六轮回归及更新/关机恢复 PASS；M06 为 COMPLETE / QUALIFIED，限定栈最坏界 NOT_PROVEN，见 [恢复验收](../history/system/2026-10-11-service-recovery.md)。
- 内核形式化已列为持续主目标，以独立编号的形式化里程碑序列 system/V00–V06 与 M00–M14 功能路线并行；采用 Lean 4 + Charon/Aeneas 的实现证明主线，V06 将提案、独立规格、依赖追踪与功能准入纳入开发；Verus 比较仅保留历史，真实等待状态已通过同包源码精化与组合验收，见 [架构契约](../../docs/architecture/kernel-formal-verification.md)、[ADR-0008](../../docs/decisions/0008-kernel-formal-verification.md) 和 [首阶段记录](../history/system/2026-10-11-kernel-formal-baseline.md)。M14 的设备端 Lean/Lake 能力保持独立。
- 项目键：`system`；实现仓库：`casxi-system`；工作状态：IN PROGRESS。
- 里程碑/任务定义的唯一来源：[System 计划](../../plans/system.md)；外部 ID 与同步边界：[Linear 登记](../linear.md)。
- 已验收轮询基线：本地 `feat/platform-services@1a9d45ddf118391e1e4596c6b7bae9fe18dd633c`；747 Rust/5 固件/493 Python、九种构建和五次 QEMU PASS，限定栈 QUALIFIED、最坏界 NOT_PROVEN。精确 RP1 EL0 候选三次独立网络冷启动、六轮既有回归、正常交接及故障隔离 PASS，见 [RP1 网络实机验收](../history/system/2026-10-11-rp1-netboot.md)。当前远端 main 已经用户批准，通过 [system PR #1](https://github.com/erthoaers/casxi-system/pull/1) 合入至 `2d64c78516779885d8200a4d5fe02430372b5b2f`；合并树与撤销 CI 后的候选 dbfe3c8 一致。该合并不关闭尚未完成的新工具资格、完整 required/feature 或 `system/V00/T02`、`system/V00/T04`、`system/V00/T05`，精确记录见 [停止点与合并](../history/system/2026-10-12-formal-validation-stop-point.md#用户批准后的-main-合并)。

- 已验收中断基线：本地 `c8a091f63be6227c43aa78ac1636ed6591158aa2`；767 Rust/5 固件/496 Python 及完整软件门 PASS，同一镜像三次独立网络冷启动、27 次捕获/24 次消费/3 次故障丢弃 PASS。M04/T06 与 M06/T03 的既定单核范围结案，限定栈仍 QUALIFIED / 最坏界 NOT_PROVEN，见 [RP1 中断验收](../history/system/2026-10-11-rp1-interrupts.md)。T04 的后续文件/块服务验收见下文。

## 功能里程碑状态

| ID | 工作状态 | 验证结果 | 当前范围与缺口 |
| --- | --- | --- | --- |
| system/M00 | COMPLETE | PASS | QEMU 启动/回显/BRK，限定模拟范围 |
| system/M01 | COMPLETE | QUALIFIED | 固定 icount/主机通过；原宿主时间派生模式 FAILED，根因待查，不代表硬件时序 |
| system/M02 | COMPLETE | PASS | QEMU 返回型 IRQ/GPR/栈/FP 禁用；不含 EL0/抢占/完整 FP 切换 |
| system/M03 | COMPLETE | PASS | 限定主机/QEMU FDT/页堆/权限，高 PA；cache-off 与低 128MiB 池 |
| system/M04 | IN PROGRESS | QUALIFIED | 有限探针、完整内核/RAM/cache、内部 PCIe 与 RP1 BAR/SYSINFO、GPIO17/27 临时回环均有三次冷启动通过；RAM 限边界采样，UART/RP1 EL0 交接及设备 IRQ 已通过；T07 板级诊断未完成 |
| system/M05 | COMPLETE | QUALIFIED | T00–T11 既定单核范围完成，软件门及新候选三次实机冷启动/六轮完整回归 PASS；追踪/溢出与真实计数器入口通过。限定栈审查 QUALIFIED、最坏界 NOT_PROVEN；PERF-01 完整物理比较及 SMP 另验 |
| system/M06 | COMPLETE | QUALIFIED | T00–T05 既定单核范围完成；EL0 服务/驱动/持久文件与有界更新恢复通过软件及实机门。八次新冷启动、五处断电、两次正常关机 PASS；栈最坏界 NOT_PROVEN，通用包分发、SMP/完整运行时另验，见 [恢复验收](../history/system/2026-10-11-service-recovery.md) |
| system/M07 | IN PROGRESS | QUALIFIED | T00 新增 19 源包/索引及原始接口/测试/依赖输入清单，Go 上游 API 检查通过；初始线程 CRT/C 程序与静态 TLS 已通过 QEMU/Pi 5；完整审计、授权堆/sysroot/std 与通用应用入口仍开放 |
| system/M08 | IN PROGRESS | QUALIFIED | T00 补充 123 文件/603 处 unsafe、汇编与布局义务，执行/预算/确认回收协议通过主机测试；尚未迁移真实共享状态或启动次核 |
| system/M09 | PLANNED | NOT RUN | 文档、作业与 GUI 桥接；实现/运行验收未开始 |
| system/M10 | PLANNED | NOT RUN | POSIX/GNU、shell 与 Linux 兼容；实现/运行验收未开始 |
| system/M11 | PLANNED | NOT RUN | 动态装载与插件；实现/运行验收未开始 |
| system/M12 | PLANNED | NOT RUN | 网络与 TLS；实现/运行验收未开始 |
| system/M13 | PLANNED | NOT RUN | 桌面应用框架；实现/运行验收未开始 |
| system/M14 | IN PROGRESS | QUALIFIED | T00/T01 的固定 Python、Lean/Lake 主机参考通过实际构建、运行和错误证明拒绝；完整库集/目标依赖与设备链路未完成 |

## 形式化验证里程碑状态

| ID | 工作状态 | 验证结果 | 当前范围与缺口 |
| --- | --- | --- | --- |
| system/V00 | IN PROGRESS | QUALIFIED | wait core、实际 Thread 初始化/写回、CONTROL 查找与真实等待 wrappers 已通过 Lean 源码精化和本地 required 门；通用权限/衰减、完整生命周期、干净 bootstrap 与真实 CI 仍开放 |
| system/V01 | PLANNED | NOT RUN | 权限、共享等待、IPC 与预算的实际顺序精化及组合安全 |
| system/V02 | PLANNED | NOT RUN | 内存、架构/用户边界、设备撤权与顺序系统安全 |
| system/V03 | IN PROGRESS | QUALIFIED | T06 已实际探测 IRQ、guard 与原子发布：工具/ISA 缺口明确，7 条寄存器块定理及源码负例通过；仍无共享或 IRQ 原语的完整对应，SMP/弱内存/跨核回收与联合门开放 |
| system/V04 | IN PROGRESS | QUALIFIED | T00 生产编译/ABI/链接/unsafe/工具来源契约与真实方法探测已验收；T01 源码/二进制对应、T02 发布证明包及 T03 声明闭包仍开放 |
| system/V05 | COMPLETE | PASS | T00 历史同源选型、T01 REF required 与 T02 实际状态连接分别验收；Lean+Aeneas 三目标完整门及真实等待组合通过，活动比较工程已归档，见 [最终收据](../history/system/2026-10-11-proof-development.md)；不外推其它 Rust/unsafe/SMP 范围 |
| system/V06 | COMPLETE | PASS | [开发规范](../../docs/governance/proof-development.md)、[提案模板](../../templates/feature-proposal.md)、需求/依赖登记、未证明变化拒绝与 [SYS-WAIT-001](../../docs/proposals/object-wait.md) 本地端到端门均通过；仅验收既定本地流程；本轮 CI/远端保护已撤销，后续统一配置与完整验收按 V00/T02 另列 |

## 已执行任务

未列出的计划任务一律 PLANNED / NOT RUN。状态只覆盖下列任务定义，原 M05-E 的剩余工作迁入 T05–T08，原 E 不再另维护一份活动状态。

| Task ID | 工作状态 | 验证结果 | 证据与边界 |
| --- | --- | --- | --- |
| system/M04/T00 | COMPLETE | PASS | 最小 EL2/UART 三轮冷启动及新鲜回显，见 [Pi 5](../history/system/pi5.md) |
| system/M04/T01 | COMPLETE | PASS | EL1/FDT 独立有限探针三轮，见 [Pi 5](../history/system/pi5.md) |
| system/M04/T02 | COMPLETE | PASS | GIC/物理 IRQ/异常返回独立有限探针三轮，见 [Pi 5](../history/system/pi5.md) |
| system/M04/T03 | COMPLETE | PASS | MMU/有界分配旧探针三轮；cache-off、32KiB 页池/8KiB 堆及高 RAM 一页，见 [Pi 5](../history/system/pi5.md) |
| system/M04/T04 | COMPLETE | PASS | 第四候选三次独立冷启动、每次两轮完整固定负载 PASS；单 CPU/cache-off/低 128MiB 池，限定栈审查 QUALIFIED、不证明最坏情况上界，见 [实机记录](../history/system/2026-10-09-kernel-hardware.md) |
| system/M04/T05 | COMPLETE | PASS | 全 bank/cache-on 精确候选三次 Pi 5 冷启动、六轮完整负载通过；高地址页表/数据/栈及完整 free 基线核对 PASS；数据限 bank 边界采样，栈仍 QUALIFIED/最坏界未证明，见 [完整 RAM 记录](../history/system/2026-10-09-full-ram.md) |
| system/M04/T06 | COMPLETE | PASS | 实际 PCIe/ranges/复位/时钟、BAR/SYSINFO、GPIO17/27 与 legacy INTA 261 三次冷启动；[设备 IRQ 与故障排空](../history/system/2026-10-11-rp1-interrupts.md) 27 次 capture/24 次 consume/3 次 discard 通过。SoC UART 与 RP1 分开，普通协议已交接 EL0；首次 DMA 另验 |
| system/M05/T00 | COMPLETE | PASS | 持久对象/诊断，见 [用户态历史](../history/system/userspace.md) |
| system/M05/T01 | COMPLETE | PASS | 动态资源/EL0 隔离限定范围，四个固定链接域、每域 88 页、每进程单线程；见 [用户态历史](../history/system/userspace.md) |
| system/M05/T02 | COMPLETE | PASS | 完整整数/TLS/FP/SIMD 上下文，限定单核，见 [用户态历史](../history/system/userspace.md) |
| system/M05/T03 | COMPLETE | PASS | 单核调度/join/四域父子总额度；受信控制器显式创建/清理，见 [调度历史](../history/system/scheduling.md) |
| system/M05/T04 | COMPLETE | PASS | Thread/Endpoint 权限、标量 ABI v0 与双字 call/receive/reply 子范围；见 [IPC 历史](../history/system/ipc.md) |
| system/M05/T05 | COMPLETE | PASS | 单核通知、时间/截止、跨通知/call/receive/join 的身份、进程额度/控制预留、受权取消与结算后唤醒；主机和实际 EL0 混合场景、代次/退出/容量回收通过，见 [共享等待验收](../history/system/2026-10-09-shared-waits.md)。限定栈审查 QUALIFIED；集成候选的 Pi 5 混合回归 PASS；SMP、一般多对象等待及 IRQ 生产者不在本门 |
| system/M05/T06 | COMPLETE | PASS | 单核 copy/move 接收事务、衰减/回滚/撤权排空、主体节点预约与控制容量；651 Rust、5 固件夹具、423 Python、五次 QEMU/50 个新增场景通过。栈 QUALIFIED；集成候选 Pi 5 六轮回归 PASS，见 [权限消息验收](../history/system/2026-10-10-capability-transfers.md) |
| system/M05/T07 | COMPLETE | PASS | 有界 Frame 权限、全部可写别名（含直接映射）封存、描述符/背压/控制取消与撤权/退出回收；668 Rust、5 固件夹具、432 Python、五次 QEMU/90 次预期用户故障通过。栈 QUALIFIED；集成候选 Pi 5 六轮回归 PASS，见 [共享缓冲验收](../history/system/2026-10-10-shared-buffers.md) |
| system/M05/T08 | COMPLETE | PASS | 单核已送达同步 call 的唯一预算源、八条边的深度上限与环拒绝、有界优先级传播、原作用域/类别计费及回复/取消/超时/死亡归还；主机与九类实际 EL0 场景通过，见 [同步预算验收](../history/system/2026-10-10-synchronous-budgets.md)。栈 QUALIFIED；集成候选 Pi 5 六轮回归 PASS；SMP、每核额度包和异步 Job 仍未验 |
| system/M05/T09 | COMPLETE | PASS | 实际 EL0 Rust root 解析只读包中的静态 ELF，受权标量装载、代码缓存发布、三个子进程及精确 W^X 故障和回收；674 Rust/5 固件夹具/444 Python、五次 QEMU 通过，见 [静态引导验收](../history/system/2026-10-10-static-bootstrap.md)。栈 QUALIFIED、集成候选 Pi 5 六轮 root 装载回归 PASS |
| system/M05/T10 | COMPLETE | PASS | QEMU virt 真实 EL0 PL031 驱动、白名单 Device 页、IRQ/原生等待/屏蔽重启、pending 强杀/旧 epoch/洪泛与撤权；三次 virt/六轮设备负载通过，physical-entry/Pi 5 catalog 不可用。见 [设备授权验收](../history/system/2026-10-10-device-authority.md)，栈 QUALIFIED；Pi 5 实机确认 catalog UNAVAILABLE，用户态板级驱动由 M06/T03 验收 |
| system/M05/T11 | COMPLETE | PASS | 实际 EL0 客户/服务的队列→阻塞→借预算→抢占强杀→撤权→同命名空间重启→资源恢复；518 源文件、685 Rust/5 固件夹具/467 Python、五次 QEMU 加两次 pseudo-TTY 完整回归通过。追踪及溢出/原始计数器入口通过，见 [联合生命周期与上板准备](../history/system/2026-10-10-channel-lifecycle.md)。栈 QUALIFIED；[Pi 5 三次冷启动/六轮联合回归](../history/system/2026-10-10-channel-hardware.md) PASS，完整性能比较另验 |
| system/M06/T00 | COMPLETE | PASS | 实际 EL0 拓扑/epoch/权限、App/Session/Job 范围、结果未知、同一账本异步 CPU 计费、就绪退避及 supervisor 故障清理通过。699 Rust/5 固件夹具/471 Python、五次 QEMU/十轮新服务门；栈 QUALIFIED、[Pi 5 六轮回归 PASS](../history/system/2026-10-10-gpio-uart-hardware.md)，见 [服务监督验收](../history/system/2026-10-10-platform-supervision.md) |
| system/M06/T01 | COMPLETE | PASS | 独立 EL0 文件服务与真实 IPC、授权目录/只读包/tmpfs、短 I/O/配额/替换/取消/重启回收通过；717 Rust/5 固件/475 Python、五次 QEMU 十轮文件服务；栈 QUALIFIED，[Pi 5 六轮回归 PASS](../history/system/2026-10-10-gpio-uart-hardware.md)，见 [文件服务验收](../history/system/2026-10-10-file-services.md) |
| system/M06/T02 | COMPLETE | PASS | 实际 EL0 会话流、原生等待/背压/取消/EOF、单调时间及不可用挂钟/熵，监督者故障引用排空；726 Rust/5 固件/479 Python、五次 QEMU 与两次完整 pseudo-TTY 通过；栈 QUALIFIED，[Pi 5 六轮回归 PASS](../history/system/2026-10-10-gpio-uart-hardware.md)，见 [标准流验收](../history/system/2026-10-10-session-streams.md) |
| system/M06/T03 | COMPLETE | PASS | 已支持单核 UART/RP1 普通驱动在 EL0，唯一 owner/正常交接、通知权限、设备 IRQ、故障停机/排空/永久隔离及回收通过；[三次网络冷启动](../history/system/2026-10-11-rp1-interrupts.md)。栈 QUALIFIED、未启用 DMA，首次 DMA 的隔离/一致性/引用排空仍为前置门 |
| system/M06/T04 | COMPLETE | PASS | [持久文件与块服务验收](../history/system/2026-10-11-persistent-files.md)：独立 EL0 文件/SD/VirtIO、15 次真实 QEMU 块启动、10 次 Pi 5 冷启动与 20 轮既有回归；六处断电、在途故障/取消/损坏及有界容量门通过。栈 QUALIFIED；不外推 Pi 5 DMA、缓存开启卡、SMP 或通用文件系统 |
| system/M06/T05 | COMPLETE | PASS | [服务恢复验收](../history/system/2026-10-11-service-recovery.md)：版本化包/文档及权限分离，实际 ELF 健康确认/失败回退，五处断电后的字节恢复，保存→停算→排空→power-ready；26 次恢复模拟、八次新 Pi 5 冷启动。栈 QUALIFIED，不外推任意包安装或整机升级 |
| system/M07/T00 | IN PROGRESS | QUALIFIED | 19 组固定源/索引、原始接口/测试清单、Go TestCheck 及 Rust 49 包/113 边离线依赖视图通过；语义关系、配置后的传递依赖与 target/CRT/sysroot 仍开放，见 [审计与协议](../history/system/2026-10-11-audit-protocols.md) |
| system/M07/T01 | IN PROGRESS | QUALIFIED | [原生 CRT 初始线程验证](../history/system/2026-10-11-native-crt.md)：实际 EL0 C、参数快照、静态 TLS、构造/析构、两个 main 的定时抢占与回收，通过三配置九次 QEMU 和三次 Pi 5 冷启动；授权堆、sysroot、服务 I/O 与一般入口仍开放 |
| system/M08/T00 | IN PROGRESS | QUALIFIED | 111 项静态与 123 文件/603 处 unsafe/汇编清单、所有权/锁序/发布/预算契约、8 项协议测试通过；语义迁移/同步适配/弱内存及多核未验，见 [审计与协议](../history/system/2026-10-11-audit-protocols.md) |
| system/M14/T00 | IN PROGRESS | QUALIFIED | Python/Lean 固定源码、10 个外部库和 leantar 71 包/128 边锁闭包及三平台依赖视图通过；实际目标配置、完整许可/测试关系和 PAL 语义审查开放，见 [审计与协议](../history/system/2026-10-11-audit-protocols.md) |
| system/M14/T01 | IN PROGRESS | QUALIFIED | 真实 Python 同源样例、Lake 原生构建/运行/任务/子进程、证明公理检查与错误证明拒绝通过；不含完整应用库集/资源压力，目标机 NOT RUN |
| system/V00/T00 | COMPLETE | PASS | [形式化契约](../../docs/architecture/kernel-formal-verification.md)、独立 wait 规范/投影及实际源码边界已核对；安全/活性/硬件/二进制义务分别登记，证明外层仍开放 |
| system/V00/T01 | COMPLETE | PASS | 原 wait core required 门已在最终三目标门中按自身工具身份重跑，13 项关键义务/36 个定理审计通过；新增 REF/OW 分别由 V05/V06 验收，CI/整核未验，见 [最终收据](../history/system/2026-10-11-proof-development.md)；历史门控/源变异证据保留 |
| system/V00/T03 | COMPLETE | PASS | 实际私有 Thread 构造、snapshot/apply 与 wait core 在同一 ObjectWait 提取工程中证明初始投影、不变式、双向 roundtrip 和无关字段 frame；OW-02 正向及写回破坏负例通过，见 [最终收据](../history/system/2026-10-11-proof-development.md) |
| system/V00/T02 | IN PROGRESS | QUALIFIED | 两条 hosted attempt 2 已因费用取消，冷构建/资格/seal 及叶子证据保留，完整 required/feature 未验收；dc00047 本地门因 OW 目标预算超时而 REJECTED，详见 [停止点](../history/system/2026-10-12-formal-validation-stop-point.md)。本轮 workflow 已禁用、保护恢复部署前无保护状态；CI/runner 后续统一且只考虑自托管，不作为当前合并前置。e28c2c1 编辑器修复及后继候选尚无新资格或完整门验收 |
| system/V00/T04 | IN PROGRESS | QUALIFIED | 原等待切片验收保留；通用 requested-rights、查找和权限衰减定理及审查已完成。hosted 保存 14 个 OW 负例记录但完整门取消；dc 本地仅严格接受 13/14 后超时，扩展范围尚未正式验收，见 [停止点](../history/system/2026-10-12-formal-validation-stop-point.md) |
| system/V00/T05 | IN PROGRESS | QUALIFIED | REF 局部契约历史验收保留；空池初始化、四类资源计数与 activate 定理已有叶子证据，扩展全门因取消/超时未验收。全池不变量、创建/停止/quiesce/回收、引用账本及有限轨迹仍开放；下一次扩展所需迁移检查器仅有本地 metadata 验证，见 [停止点](../history/system/2026-10-12-formal-validation-stop-point.md) |
| system/V03/T06 | IN PROGRESS | QUALIFIED | 真实 IRQ/guard/publication 提取、13 个不支持指令实例与 LNSym 寄存器块证明已完成探测；仍缺共享或 IRQ 原语完整对应，不能关闭任务，见 [低层证据](../history/system/2026-10-12-formal-continuation.md) |
| system/V04/T00 | COMPLETE | PASS | 已固定生产/探测配置差异、ABI/链接/unsafe/外部依赖和工具来源，并将未闭合对应逐项分配；实际探测与独立审查通过，仅关闭设计契约，见 [低层证据](../history/system/2026-10-12-formal-continuation.md) |
| system/V05/T00 | COMPLETE | PASS | 同一生产源与 REF-01–07，两后端均 VERIFIED，各四种源码变异均在生成/类型检查后被目标证明拒绝；修复后的统一比较为 VERIFIED_COMPARISON。旧 UNSUPPORTED/首轮 INCONCLUSIVE 保留历史，不关闭 required 集成或状态连接，见 [修复与重验](../history/system/2026-10-11-aeneas-unwrap-repair.md) |
| system/V05/T01 | COMPLETE | PASS | REF-01–07 正式接入 required，固定 10 个公共定理/24 个自有定理与 4 个有效 Rust 负例通过；三目标完整门重新提取/类型检查/证明并核验工具、公理和输入稳定性；本地范围见 [最终收据](../history/system/2026-10-11-proof-development.md) |
| system/V05/T02 | COMPLETE | PASS | 同一 ObjectWait 工程连接真实 Thread、lookup、wait core 与三个 wrappers；OW-01–08、88 个自有定理/35 个 required 及 5 个实际 Rust 负例通过，含状态/机器整数/frame/前提保持与有限组合，见 [最终收据](../history/system/2026-10-11-proof-development.md) |
| system/V06/T00 | COMPLETE | PASS | 开发规范、模板和 SYS-WAIT-001 已通过文档/编号/链接/空白检查及独立需求与范围审查；本项只验收规范交付，不是执行证明，见 [流程落地记录](../history/system/2026-10-11-proof-development.md) |
| system/V06/T01 | COMPLETE | PASS | SYS-WAIT-001 的 WAIT-R01–08 到真实入口、OW 义务、required 定理及依赖已登记并审查；悬空/循环/遗漏/重复/目标降级拒绝样例与最终门通过，见 [流程验收](../history/system/2026-10-11-proof-development.md) |
| system/V06/T02 | COMPLETE | PASS | 历史等待试点冻结遗留代码及 3 个部分证明 helper，仅允许 14 个全域入口重验，拒绝样例与完整正常路径通过。后继 ae7048a 的范围迁移协议通过 103 项针对性测试与 METADATA_ONLY，真实 adapter 为空、无新增证明覆盖，见 [停止点](../history/system/2026-10-12-formal-validation-stop-point.md)；不扩大原关闭范围，完整 CI 仍按 V00/T02 单列 |
| system/V06/T03 | COMPLETE | PASS | SYS-WAIT-001 完整 feature 收据 VERIFIED_SCOPED_FEATURE；三目标、REF 4/4 与 OW 5/5 负例、851 项 Rust 测试、目标/ELF 与 QEMU 1 boot/2 cycles 通过；另 6 项 fixture 测试 ignored/NOT RUN，完整边界见 [最终收据](../history/system/2026-10-11-proof-development.md) |

## 协同实验状态

这里的 E01–E08 指 [内核候选实验](../../docs/research/kernel-experiments-2026-10.md)，不与已迁移到 T05–T08 的旧 M05-E 编号混用。下表不改变实验的完整验收要求。

| 实验 | 已有结果与尚缺范围 |
| --- | --- |
| E01 | 有界串行模型、单核共享等待与生命周期门通过；双核交错、弱内存与 SMP 集成未完成 |
| E02 | 单核同步预算门通过；新增严格跨核预留/结算/转借/债务协议主机测试，尚未接入并发调度；严格总账与每核额度包实测对照未完成 |
| E03 | schema 3 分解计费/空闲/控制器时间；固定 16 字节同镜像 8 次 A/A 与 8 次新 A/B 冷启动 PASS，比较均 INCONCLUSIVE，未采用优化；50 ms 周期主导，完整载荷/批量/负载和环境观测仍开放，见 [计时与实机结果](../history/system/2026-10-11-audit-protocols.md) |
| E04 | 停止/失效/排空协议通过 576 对四核确认顺序与失败/陈旧确认测试；未执行真实 shootdown 或并发页表回收，方案对照未运行 |
| E05 | 本次真实 CAS 四 worker 只作为 std 依赖消费者；不代表 Job arena/worker 缓存或目标分配器性能验收，独立 CAS 性能状态见 CAS 项目页 |
| E06 | Pi 5 1/2/4 核与真实 CAS/UI 满载交互尚未运行；用户确认已有 HDMI 显示器和键盘/鼠标，后续再接线验收 |
| E07 | 真实 Rust/C/C++/Go/Python/Lean/Lake/CAS 主机参考及固定原始接口清单通过；Go 上游 API 检查通过，完整语义/传递依赖审计、Linux 程序与设备本地编译/运行/检查仍开放 |
| E08 | 仍为独立密钥边界研究提案；本轮未开展、不并入 TLS 验收 |

## 当前检查点

两条固定候选 `verify/lean-wait-refinement@dc00047`、`verify/formal-main-integration@e1d424c` 的 hosted attempt 2 均已费用取消，完整 required/feature 未验收；dc 本地 full feature 也已因 OW 10,800 秒目标预算超时而 REJECTED。两条远端保留全部叶子及负例记录，本地最后 OW-NEG-14 被中断，不能拼接跨次证据补齐验收，详见 [停止点与归档](../history/system/2026-10-12-formal-validation-stop-point.md)。按最新指令，本轮 workflow 已禁用、远端保护恢复原先无保护状态，候选的 CI 配置和事件入口已撤销；103 项本地回归与实际 main 元数据检查通过。CI/runner 后续统一且只考虑自托管，不以未配置 CI 单独阻塞合并。本地证明要求保留；build PR #4 规范发布及历史保护部署/撤销不能替代 system 精确候选验收。

本地 `fix/formal-wait-editor@e28c2c1` 已保存隔离与工具复核修复，但新 qualification、seal 和完整门未验收；后继 `feat/formal-scope-migration@ae7048a` 的 103 项针对性测试与 METADATA_ONLY 通过，真实 adapter 全空，没有新增证明覆盖或正式范围释放。两者已随 CI 撤销提交 `dbfe3c8cb777c190b50806ed8fb11641a8e09618` 同步现有 system PR #1；PR 为 draft/CLEAN、检查列表为空，未合并，不能继承旧候选的资格与验收。ae7048a 的独立普通回归已通过 851 项 Rust、84 项协议/ELF 测试和 QEMU 1 boot/2 cycles（另 6 项 fixture ignored），仅为普通回归，formal_acceptance=false。

[Lean 主线与流程落地](../history/system/2026-10-11-proof-development.md) 已完成真实等待提案到本地证明验收：最终 feature 收据 VERIFIED_SCOPED_FEATURE，V05/V06 与 V00/T03 按既定范围关闭。三目标必跑、REF 4/4 与 OW 5/5 实际 Rust 负例、103 项工具单测通过；Rust 主机为 851 passed、6 ignored（既有 Pi 5 固定 DTB/overlay fixture 测试，本轮 NOT RUN），目标/ELF、fmt、host/target clippy 与单 CPU QEMU 1 boot/2 cycles 分别通过。历史对照证据保留原范围，活动双后端工程已可恢复归档。

2026-10-12 续作补齐两个正式证明目录的 Lake 编辑器工程、隔离准备器与 17 项回归，最终三目标 required 重跑及 9 个 Rust 负例通过；最终后端 Lake 烟测通过，后续 GUI 因锁屏未重复。上述完整 feature/Rust/QEMU 成绩保留为前一轮历史输入验收，本次未重跑完整 feature runtime 门；编辑器修复与最新 required 收据见同一流程记录，V00/T02 仍开放。

历史证明基线为 `verify/lean-wait-refinement@cb2a8d7`、build 规范 `2d8a929`；当时的批准、后续提交与 CI 经过见 [批准后推进](../history/system/2026-10-12-formal-continuation.md)，当前执行授权以本页最新停止点为准。system 形式化实现尚未合入 main 或更新功能开发工作树。三目标 required 与真实等待 feature 只绑定本轮候选输入；引用函数体与前次核对主库 `4b3642b` 一致，整个仓库/固件不相同，合并后的集成验收仍开放。新 [unwrap 修复与证明记录](../history/system/2026-10-11-aeneas-unwrap-repair.md) 已确认统一比较 VERIFIED_COMPARISON：两后端分别完成七项契约与四个有效源码负例；这仍是串行独占、64 位、泛型容量的局部引用操作。最终 system 冻结输入由 wait-core、thread-references、object-waits 三目标完整 required 门复验，831 项输入在 feature 执行前后一致；旧收据保留当时输入范围。原 [失败根因复核](../history/system/2026-10-11-aeneas-failure-diagnosis.md)、[双工具对照](../history/system/2026-10-11-formal-backend-comparison.md) 和 [首阶段记录](../history/system/2026-10-11-kernel-formal-baseline.md) 不改写。

system `23714d0` 已完成 [原生 CRT 初始线程子范围](../history/system/2026-10-11-native-crt.md)：真实 C 消费者的 QEMU 与 Pi 5 验证通过，完整 M07/T01 尚未完成。以下保留其他已验范围的定位，不由 CRT 结果替代。

`feat/runtime-foundations@662b65a7ece59c79587505b0560fc85dc7842f2c` 完成固定来源清单和安全 Rust 协议切片；844 Rust、550 Python、三次 QEMU 通过，756 文件提交后与验证输入一致。完整审计和实际 SMP/CRT 尚未闭合，见 [本轮证据及边界](../history/system/2026-10-11-audit-protocols.md)。后续采用 [当前推进顺序](../../plans/system.md#当前推进顺序)。

`feat/runtime-foundations@55be56b6e2fc1d34dd6346a574855e89f952b4e5` 新增真实 Rust/C/C++/Python/Lean/Lake/CAS 主机消费者、109 项静态定义及并发所有权契约、通道全生命周期计时和 UART 终止诊断。修正后的同一镜像完成六次 Pi 5 网络冷启动。最终软件门绑定 726 源文件：829 Rust、532 Python、五次固定计时模拟和 26 次宿主块恢复启动通过；随后主机采集/profile 变更未改原生镜像。十九项检查有成功记录，整体 QUALIFIED；宿主时钟/结算失败保留开放、栈最坏界未证明。当前仅本地提交；M07/T00、M08/T00、M14/T00 的完整审计/目标实现仍开放，完整 E03/E07 与目标 std/SMP 不由本批次关闭，详见 [运行时与测量记录](../history/system/2026-10-11-runtime-foundations.md)。

system `70a042a11a8f069cadd44d5a3f1135c78e53c98e` 完成 T05 的版本化输入、受权服务激活/回退及关机恢复。最终软件门绑定 700 个已提交源文件；同一内核候选八次 Pi 5 网络冷启动、十六轮既有回归、五处真实断电与两次正常关机通过，M06 的 T00–T05 既定范围闭合。限定栈仍 QUALIFIED、最坏界 NOT_PROVEN。该阶段结束时测试卡保留程序修订 2 和文档修订 4，OFF 已发送；当时的 TFTP 候选及收据边界见 [服务恢复验收](../history/system/2026-10-11-service-recovery.md)。仅本地提交，尚未合并、推送或同步 Linear。

`1a9d45d` 完成当前网络固件的关闭地址基线：原生层有界关闭继承入站使能；普通 PCIe、BAR、SYSINFO 和 GPIO 协议仍由 EL0 执行。精确候选 build-id `d6eebcd49d2248c14ed268429e4e22f04bb87a18` 三次独立网络冷启动 PASS，正常 owner 交接、两次回环与第三实例故障隔离均通过。聚合收据 `artifacts/pi5-netboot-hardware-validation/20261011T083842Z/acceptance.json`，软件、逐轮源/制品/日志和恢复基线一起核对，详见 [RP1 网络实机验收](../history/system/2026-10-11-rp1-netboot.md)。旧候选的准入、BAR 和窗口恢复失败各保留原结论。

`321bf55` 的缓存开启 BAR/SYSINFO 集成候选已完成三次独立 Pi 5 冷启动、每次两轮完整回归，48 次新鲜回显和跨启动身份/资源核对 PASS。新 16MiB DTB 布局、可靠等待、预算转借、转授/共享、EL0 root 与服务强杀/撤权/重启均得到这份精确候选的实机证据。M05 的既定单核范围闭合；栈最坏界 NOT_PROVEN、完整性能与 SMP 保持独立。精确收据见 [实机验收](../history/system/2026-10-10-channel-hardware.md)，软件与安装见 [联合生命周期验收](../history/system/2026-10-10-channel-lifecycle.md)。

`2af2309` 完成 T10 的真实 EL0 PL031/MMIO、IRQ 原生等待、屏蔽/重启代次、强杀和撤权。507 个已提交源文件绑定收据，679 Rust/5 固件夹具/453 Python、三次 virt 的六轮设备负载通过；另两次 physical-entry 正确报告 catalog UNAVAILABLE。栈 QUALIFIED、新实机 NOT RUN。详见 [设备授权验收](../history/system/2026-10-10-device-authority.md)。其后的 T11 联合门与上板候选见本页新检查点。

`40608b5` 完成 T09 的 EL0 Rust root、只读 bundle、受权静态装载和实际 W^X 故障验证。499 个已提交源文件绑定收据，674 Rust/5 固件夹具/444 Python、五次 QEMU/十轮 root 通过，栈 QUALIFIED。详见 [静态引导验收](../history/system/2026-10-10-static-bootstrap.md)。后续 QEMU 设备授权见 T10 收据。

`f548289` 关闭 T07 的有界单核共享缓冲软件门；480 个已提交源文件绑定收据，别名/描述符/控制取消/撤权与资源恢复通过。非阻塞队列的通知义务已由 T11 联合控制器耦合，旧独立探针继续保留。详见 [共享缓冲记录](../history/system/2026-10-10-shared-buffers.md)。此后的静态装载见 T09 收据。

`e96f206` 关闭 T06 的适用单核软件门；466 个已提交源文件绑定收据，权限传递和控制容量回归通过。完整 Pi 5 内核 DTB 地址为 16MiB，后续 `321bf55` 集成候选已完成该布局的独立实机验收。详情见 [权限消息记录](../history/system/2026-10-10-capability-transfers.md)。其后共享缓冲和静态装载见 T07/T09 收据。

`78952a2` 完成执行切片 2 的单核同步预算门；已送达调用借用同一原始记账上下文，逐跳传播受限优先级，在唤醒/回收前撤回下游链，保留原祖先作用域和类别债务。639 Rust 主机测试加 5 项显式固件夹具、414 Python、四种构建及主机/目标 lint PASS；五次 QEMU 启动、十轮共 90 个场景，170 次借用全部撤回，290 对进程/线程归还，执行与计费总量一致。最终收据绑定 452 个已提交源文件；启动直接链 53,984/58,480 字节，限定栈复核 QUALIFIED、最坏界未证明。T08 不关闭 E02 的跨核/额度包对照或异步 Job、新实机门；详情见 [同步预算记录](../history/system/2026-10-10-synchronous-budgets.md)。

`4d9ac9f` 完成执行切片 1b，并关闭 T05 的适用单核软件范围。通知、call、receive、join 共用等待身份/准入/受权取消和生命周期所有者，保留各自原生完成语义；执行适配器在旧 dispatch 结清后才 block/wake，结果保留期间仍占额度。620 Rust 主机测试加 5 项显式固件夹具、405 Python、四种构建及主机/目标 lint PASS；最终五次 QEMU 启动、十轮负载共 140 个混合场景，310 对进程/线程全部归还，另交错执行既有完整回归。收据 `artifacts/shared-wait-validation/20261010T064333Z/acceptance.json` 绑定 438 个已提交源文件。直接栈链为启动 53,904/58,336 字节、异常 6,128/9,936，限定复核 QUALIFIED、最坏界未证明。单核原生模型仍为独立验证，不构成共用控制器 refinement 或 E01 全部实验关闭；新实机 NOT RUN。详情与首次检查中修正的边界见 [共享等待记录](../history/system/2026-10-09-shared-waits.md)。

`cda7563` 完成执行切片 1a：三类等待、两种八动作集合共枚举 241,920 个排列，对满足所有者前提的 24,300 条轨迹执行 194,400 次原生状态比对；完成结果、调度/计费、引用及终态回收通过。602 Rust 主机加 5 项显式固件夹具、8 项新增 Python 收据测试、主机/两目标 lint 与两种固件构建通过；模型收据绑定 420 个源文件及 48 条原生样本事件。实现仅为主机测试，两个 ELF 与前置逐字节相同；模型从已登记等待开始，不覆盖一般准入、生产控制器、真实 EL0、容量竞争或 SMP，不关闭 T05/E01。其后的 1b 集成由本页新检查点覆盖；原范围详见 [等待模型记录](../history/system/2026-10-09-wait-lifecycle-model.md)。

`8c145c7` 增加按 Process 身份登记的通知等待上限，普通/控制记录及登记槽互相隔离，控制上限不超卖。完成结果在消费/放弃前仍计费，登记的 Wait 引用阻止提前回收进程和域；用户参数不能选择类别。596 Rust 主机加 5 项显式固件夹具、386 Python、四种构建与主机/目标 lint PASS。最终 QEMU 5 次启动共 10 轮、120 个通知场景、260 对进程/线程回收；四进程场景每轮验证普通池满时普通等待被拒绝、控制等待仍登记并唤醒，用户取消后普通容量恢复。启动直接链仍为 53,888/58,320 字节，异常入口 6,128/9,936；四进程控制器为 22,400/26,896 字节，在启动栈运行。栈清单 REVIEW_REQUIRED、最坏界 NOT_PROVEN，新硬件 NOT RUN。当前仅覆盖通知等待，不关闭 T05，见 [等待容量记录](../history/system/2026-10-09-wait-capacity.md)；前置接口见 [用户时间](../history/system/2026-10-09-user-time.md) 与 [用户取消](../history/system/2026-10-09-user-cancellation.md)。

独立 GPIO 候选 `55dbb7f` 增加独立 GPIO17/GPIO27 临时轮询回环，覆盖输入输出、限时等待、原状态恢复和掉链收束。532 Rust 主机测试加五项固件夹具、371 Python、13 种构建和 26 次 QEMU 启动检查 PASS；22 次完整启动共 44 轮负载，另四次负例拒绝。寄存器模型验证 GPIO 逻辑，QEMU 验证共用内核；精确栈复核 QUALIFIED、最坏界未证明。GPIO 包 build-id `777ff03318c144d682be512c642e3b3a400be9ba` 已在 Mac 冻结，未写卡、该独立旧包未运行；后续联合候选的 GPIO 实机 PASS 见 [联合验收](../history/system/2026-10-10-gpio-uart-hardware.md)。见 [GPIO 软件记录](../history/system/2026-10-09-rp1-gpio.md)。

`2272924` 的 BAR/SYSINFO 冻结包 build-id `e123fb158a10d6205a633c2c67cd36de3aa72a43` 本轮再次通过八项只读回读，无文件重写；完成三次独立冷启动、六轮完整负载和六个新鲜挑战。每轮 BAR 尺寸探测、临时分配/恢复、两次 SYSINFO 读取及最终窗口关闭均通过；空闲量恢复至 8,583,892,992 字节。会话 `artifacts/pi5-kernel-hardware-validation/20261010T000305Z-rp1-mmio/session.json` 为 PASS，详见 [BAR/SYSINFO 实机记录](../history/system/2026-10-09-rp1-mmio.md#实机验证)。

已验收的 `bf5d1e6` 包 build-id `9706c41c6179e30bcf113a9930f3fbb4fbde4781` 完成三次独立冷启动、六轮完整负载和六个新鲜挑战；Gen2 x4 与 RP1 `1de4:0001` 配置识别 PASS，BAR 仅读、memory/inbound/outbound/MSI 均关闭，端点 command=0x400。空闲页各阶段恢复至 8,583,901,184 字节。汇总为 system `artifacts/pi5-kernel-hardware-validation/20261009T220134Z-rp1-link-fix/session.json`；首版 Host 读回失败仍保留 FAIL，详见 [链路记录](../history/system/2026-10-09-rp1-link.md)。

已验收的 `7a9df51` 使用十次根控制器只读观测和与 ELF 绑定的 v2 协议，明确 `bridge_reset=unobserved`。499 Rust（含五项固件夹具）、353 Python、四种构建及一次 QEMU 启动/两轮负载通过；精确候选栈复核 QUALIFIED、最坏上界未证明。该镜像已写卡/只读回读，并完成三次 Pi 5 独立冷启动、六轮完整负载和六次新鲜回显；拓扑与全部根观测一致，`rc=1 phy=0 dl=0 up=0 perst=1 iddq=0`。汇总为 system `artifacts/pi5-kernel-hardware-validation/20261009T211217Z-rp1-v2/session.json`。只读观察没有初始化 PCIe，也未访问 RP1 端点或 GPIO；旧 v1 的 `SW_INIT=0xdeaddead` 不构成桥复位证据，见 [RP1 记录](../history/system/2026-10-09-rp1-probe.md)。

新代码 `a363953` 接管 FDT 全部可用 RAM bank，保留空洞、相邻 bank 边界和保留页；使用共享 TTBR1 直接映射，并按高地址优先分配页表、数据及栈。486 Rust（含四项显式固件夹具）、344 Python、五个构建和 36 次 QEMU 启动检查通过。22 次完整负载启动各两轮，其中四次为 8GiB 连续/多 bank、缓存 on/off 配置。多 bank 数据测试同时保留六个边界页，共 24KiB，另验证高地址实际域运行；不是逐字节全 RAM 压测。启动临时数据与常驻控制器帧已分开，限定栈审查 QUALIFIED。该精确镜像已写卡并通过三次独立 Pi 5 冷启动、六轮完整负载；每阶段恢复至 8,583,925,760 字节空闲量，实际域页表/数据/栈均位于 4GiB 以上，详见 [完整 RAM 记录](../history/system/2026-10-09-full-ram.md)。

缓存开启候选 `9f981c5` 已通过三次独立 Pi 5 冷启动，共六轮 IPC、capability、quota、join、budget、scheduler、context、isolation 和共享对象终检。精确身份、实际缓存控制、代码同步/权限、六个独立新鲜串口回显和 IRQ 进展均通过；每阶段空闲页恢复至 132,751,360 字节，域/ASID/分配量归零，仅保留根进程和线程。会话汇总为 system `artifacts/pi5-kernel-hardware-validation/20261009T190720Z-cached/session.json`；各轮哈希、限定范围与此前失败见 [缓存记录](../history/system/2026-10-09-cached-kernel.md)。该旧缓存子范围仍只覆盖低池；完整 RAM 的独立验收由新镜像及其三轮会话提供，不改写旧结果。

既有 cache-off 第四候选也保留三次独立冷启动、每次两轮完整固定负载的通过记录。会话汇总为 system `artifacts/pi5-kernel-hardware-validation/20261009T094849Z/session.json`。前三个候选的失败保留在历史记录，不继承或改写其结论。默认模拟使用 Cortex-A76、单 CPU 和固定 icount；历史 Cortex-A53 记录保留原配置。模拟不是 Pi 5 板级模型，也不构成硬件性能证据。

| 用途 | 精确身份 | 结果入口 |
| --- | --- | --- |
| 同步预算单核软件验收 | system `78952a2`；唯一原始计费源、嵌套优先级与 EL0 生命周期集成 | `artifacts/synchronous-budget-validation/20261010T072812Z/acceptance.json`；软件 PASS、栈 QUALIFIED/最坏界 NOT_PROVEN；未写卡、新实机 NOT RUN |
| 共享等待单核软件验收 | system `4d9ac9f`；通知/call/receive/join 共用所有者、标量接口与 EL0 混合负载 | `artifacts/shared-wait-validation/20261010T064333Z/acceptance.json`；软件 PASS、栈 QUALIFIED/最坏界 NOT_PROVEN；未写卡、新实机 NOT RUN |
| 有界串行等待模型 | system `cda7563`；host-only，无固件行为变化 | `artifacts/wait-lifecycle-validation/20261010T055635Z/acceptance.json`；1a 主机模型 PASS，生产控制器/EL0/并发集成未验，本轮 QEMU/实机 NOT RUN |
| 通知等待配额/控制容量软件候选 | system `8c145c7`；Pi 5 build-id `8defae4c3245439ac8d3a0312e26f8b6cca6e83b` | `artifacts/wait-capacity-validation/20261010T043652Z/acceptance.json`；软件 PASS，栈 REVIEW_REQUIRED/最坏界 NOT_PROVEN，新实机 NOT RUN、未写卡 |
| 受权通知等待取消软件候选 | system `0fbb20c`；Pi 5 build-id `31ac061a7d9fb15150806576257296fcb43c140c` | `artifacts/user-cancellation-validation/20261010T041319Z/acceptance.json`；软件 PASS，栈 REVIEW_REQUIRED/最坏界 NOT_PROVEN；新实机 NOT RUN、未写卡 |
| RP1 GPIO 软件候选 | system `55dbb7f`；build-id `777ff03318c144d682be512c642e3b3a400be9ba` | `artifacts/pi5-rp1-gpio-software-validation/20261009T233109Z/acceptance.json`；软件 PASS、栈 QUALIFIED；冻结包 `artifacts/pi5-kernel-boot/20261009T233345Z-db542b64/`，未写卡、硬件 NOT RUN |
| RP1 BAR/SYSINFO 实机验收 | system `2272924`；build-id `e123fb158a10d6205a633c2c67cd36de3aa72a43` | 软件 PASS、栈 QUALIFIED；再次回读 PASS；`artifacts/pi5-kernel-hardware-validation/20261010T000305Z-rp1-mmio/session.json` 三次冷启动、六轮负载 PASS |
| PCIe/RP1 v2 只读探针 | system `7a9df51`；build-id `7f61b7a1ef6e12c857249282977377cdebd4e9cf` | `artifacts/pi5-rp1-v2-software-validation/20261009T210520Z/acceptance.json`；软件 PASS、栈 QUALIFIED；包 `artifacts/pi5-kernel-boot/20261009T210639Z-d7a917cc/` 写卡/回读 PASS；三次冷启动、六轮负载 PASS |
| PCIe/RP1 v2 实机汇总 | 同一 build-id `7f61b7a1ef6e12c857249282977377cdebd4e9cf` | `artifacts/pi5-kernel-hardware-validation/20261009T211217Z-rp1-v2/session.json`；3 次冷启动 × 2 轮；仅单 CPU/cache-on 根只读观测及固定内核负载，不含链路初始化/端点/GPIO |
| PCIe/RP1 v1 首次实机 | system `f2eedc8`；build-id `ce15f65d08e099f1c32dbc518b222d263891e9c6` | `artifacts/pi5-kernel-hardware/20261009T205843Z-b37314a5/`；一次冷启动/两轮内核负载 PASS；`probe-review.json` 将旧桥复位字段标为不可用，其余根观测 QUALIFIED |
| 完整 RAM 内核 | system `a363953`；Pi 5 build-id `1cc872d9a0f6f13d7f4223a633aaa467690e3ce2` | `artifacts/pi5-full-ram-validation/20261009T201510Z/summary.json`；软件 PASS、栈 QUALIFIED；冻结包 `artifacts/pi5-kernel-boot/20261009T201059Z-2414ee15/` 已完成写卡及三次冷启动，硬件会话见下一行 |
| 完整 RAM 实机验收 | 同一 build-id `1cc872d9a0f6f13d7f4223a633aaa467690e3ce2` | `artifacts/pi5-kernel-hardware-validation/20261009T202410Z-full-ram/session.json`；3 次冷启动 × 2 轮 PASS，单 CPU/cache-on/全 bank 管理与边界采样 |
| 独立 TTBR1 映射软件候选 | system `643675c`；Pi 5 build-id `02d77ae4c90a778854b6a1bedd12ff94a05996b4` | `artifacts/pi5-direct-map-validation/20261009T193418Z/summary.json`；软件 PASS、栈 QUALIFIED、实机 NOT RUN；未写卡 |
| 已验收的缓存内核 | system `9f981c5`；Pi 5 build-id `63cd88cf5afbd15a2a9fcd2b2668b7cc31c9a339` | system `artifacts/pi5-timing-validation/20261009T184515.064227Z/summary.json`；462 Rust/338 Python/27 次 QEMU 检查 PASS、栈 QUALIFIED；包 `artifacts/pi5-kernel-boot/20261009T184232Z-20dc6882/`；三次冷启动、六轮固定负载 PASS，见下面会话汇总 |
| 缓存完整内核实机验收 | 同一 build-id `63cd88cf5afbd15a2a9fcd2b2668b7cc31c9a339` | `artifacts/pi5-kernel-hardware-validation/20261009T190720Z-cached/session.json`；3 次冷启动 × 2 轮 PASS，单 CPU/cache-on/低 128MiB 池 |
| 串口修正候选实机 | system `246c192`；build-id `9b81595a5b44e3cbcffe582aab0510adfab34ae0` | `artifacts/pi5-kernel-hardware/20261009T182944Z-a58d148c/summary.json`；quota/join 通过后 budget 诊断 panic，FAIL、0 完整循环 |
| 首次缓存实机 | system `2db2afd`；build-id `7e293ae7c1e1146177feb2803f7ec574d77db0d1` | `artifacts/pi5-kernel-hardware/20261009T180637Z-39c4dd4b/summary.json`；quota 输出截断，FAIL、0 完整循环；后续存活复测不改变结果 |
| 已通过实机的 cache-off 内核 | system `6748a27`；Pi 5 build-id `8bce5e9b46ff0c72957746c27e1e41b39a1ad53d` | system `artifacts/pi5-isolation-profile-validation/20261009T094050.440561Z/summary.json`；软件 PASS，限定栈审查 QUALIFIED，详见 [实机记录](../history/system/2026-10-09-kernel-hardware.md) |
| cache-off 完整内核实机验收 | build-id `8bce5e9b46ff0c72957746c27e1e41b39a1ad53d`；三次冷启动、每次两轮固定负载 PASS | system `artifacts/pi5-kernel-hardware-validation/20261009T094849Z/session.json`；精确日志身份与限定范围见 [实机记录](../history/system/2026-10-09-kernel-hardware.md) |
| 完整内核上板准备 | system `ddf8b41`；软件准备 PASS，栈审查 QUALIFIED | system `artifacts/kernel-preparation-validation/20261009T082810.047808Z/summary.json`；详情见 [准备记录](../history/system/2026-10-09-kernel-preparation.md) |
| 最近通过真机的 MMU 探针 | system `8f6939e99f0ca8d53eccdb80845f7ca88b60ede6`；build-id `9f798944be9a790e4df21325bb6739a922ddde87` | system `artifacts/pi5-mmu-hardware/20261009T050701Z/summary.json`；仅有限探针范围 |
| 已验收 GPIO/UART 联合制品 | system `01ce459`；包 `artifacts/pi5-kernel-boot/20261010T123141Z-a284fe5c`；build-id `7f26465306882fb7e8af9f8a8ed285737cb271ae` | 三次独立冷启动/六轮回归 PASS；`artifacts/pi5-kernel-hardware-validation/20261011T054950Z-gpio-uart-v2/session.json`，见 [联合实机](../history/system/2026-10-10-gpio-uart-hardware.md) |
| 已验收的轮询 RP1 EL0 制品 | system `1a9d45d`；包 `artifacts/pi5-kernel-boot/20261011T083259Z-a144627c`；build-id `d6eebcd49d2248c14ed268429e4e22f04bb87a18` | 三次网络冷启动、六轮既有完整回归及 RP1 交接/故障隔离 PASS；汇总 `artifacts/pi5-netboot-hardware-validation/20261011T083842Z/acceptance.json`，见 [实机记录](../history/system/2026-10-11-rp1-netboot.md) |
| 最近已验收 M05 制品 | system `321bf55`；`artifacts/pi5-kernel-boot/20261010T101052Z-48c52ee9/`；build-id `5756b1ee9926197af62e9b11cd782b7394741321` | 八文件只读回读 PASS；`artifacts/pi5-kernel-hardware-validation/20261010T102511Z-channel/session.json`：三次独立冷启动、六轮完整回归 PASS，见 [实机验收](../history/system/2026-10-10-channel-hardware.md) |

有限探针、物理配置正反例及重建探针身份见 [Pi 5 历史证据](../history/system/pi5.md)；完整内核各候选、软件回归和实机收据见 [实机记录](../history/system/2026-10-09-kernel-hardware.md)。重建探针或修改后的内核不继承旧制品的实机通过。现有测试包含固定链接负载和 EL0 root 加载的受限静态 ELF；尚无一般文件装载或完整服务平台，ABI 为可修改实验 v0。

通知、IPC call/receive 与 join 已在固定链接负载中接入同一个单核等待所有者，具备共享身份、进程额度、控制预留和受权用户取消；独立原生注册表仍保留自己的完成语义，旧控制器继续作为回归探针。独立同步配置已提供送达 call 的有界预算转借/优先级传播，仍需受信控制器显式绑定与结算。copy/move 转授、共享页封存、映射撤权排空、每主体节点预约和权限表/IPC 控制预留已通过 T06/T07；QEMU 固定 Device IRQ 已接入原生等待与排空，Pi 5 已支持的 UART/RP1 交接及 GPIO IRQ 投递/排空通过；DMA 排空、一般多对象等待和 reply-receive 组合仍未完成；普通服务不能仅凭原生 call/receive 独立表假定取得共享等待容量。撤权行为按接口契约：显式配置的转授等待/共享映射跟踪原权限，其余已准入操作不因后续 capability close/revoke 自动撤回。固定控制器集成不等同于一般应用生命周期。

SMP、目标机 Rust/C/C++/Go 标准库及 Python/Lean、完整兼容环境与真实 CAS 性能仍无目标运行验收；新增真实主机消费者参考见 [运行时记录](../history/system/2026-10-11-runtime-foundations.md)。线程 TLS 寄存器保存不等于用户态 TLS runtime；单核预算/上下文通过不等于并行与整机性能通过。

## 硬件基线

已确认 Pi 5 8GB、27W 电源、主动散热，Waveshare USB TO TTL (D) / FT232RNL，SH1.0 接专用三针 UART、3.3V TTL 档。历史“官方 Debug Probe”已被实际型号澄清取代。网络启动配置已将 EEPROM 更新为 `2026-09-25 / 1accd6659983613cd104973ce2432da14f1a7682`，新日志的 BL31 为 `v2.6-241-g36761b276`；原已验收负载仍绑定旧固件，不由无卡启动测试推定跨版本重验完成。

Mac `10.0.0.3` 的 TFTP 与 Pi `10.0.0.4/8` 的 EEPROM 网络优先启动已完成无卡验证，Raspberry Pi OS Lite 卡保留作维护用途。备用 microSD 已经主机准备、装到 Pi 5，并通过 SDIO 身份及缓存关闭 SD 快照实机验收；64 MiB 授权测试区已初始化为 CASXIS01，原 exFAT 暂存格式不再可用。固定介质身份见 [只读验收](../history/system/2026-10-11-sdio-readonly.md)，卡内最近一次验收的程序/文档状态见 [服务恢复](../history/system/2026-10-11-service-recovery.md)，后续不访问卡的通道矩阵、当前 TFTP 候选与结束 OFF 见 [运行时与测量](../history/system/2026-10-11-runtime-foundations.md)；续作仍核对实时状态。操作方法见 [网络启动](../../docs/architecture/pi5-network-boot.md) 和 [LCUS-1 控制](../../docs/architecture/pi5-relay-control.md)，精确记录见 [RP1 实机与介质登记](../history/system/2026-10-11-rp1-netboot.md)。

实机 FDT 的三个 RAM bank 合计 8GiB 减 4MiB 空洞，不推断空洞用途。`system/M04/T05` 完整 RAM 验收制品的可分配/直接映射量为 8,583,925,760 字节；已验 PCIe 链路包为 8,583,901,184 字节；BAR/SYSINFO 包为 8,583,892,992 字节；最新 M05 集成包为 8,583,307,264 字节，各自按精确 ELF/保留区计算。各自的三次启动均验证六个边界页和高地址实际域负载；不是全 DRAM 压测。GPIO/UART 联合候选可分配量为 8,583,159,808 字节且三轮恢复；旧低 128MiB/cache-off/on 结果保留原范围。RP1 EL0 新候选每轮可分配量恢复至 8,583,122,944 字节；一般应用负载、DMA、四核与完整性能仍待各自硬件门。

## 下一步

形式化随 System 功能进展同步推进；每次变更检查对应 V 任务，需要新的独立证明范围时按后续 V 编号登记，遵循 [滚动扩展规则](../../plans/system.md#随-system-进展滚动扩展)。

1. 沿用 [SYS-WAIT-001](../../docs/proposals/object-wait.md) 和 [证明驱动开发规范](../../docs/governance/proof-development.md)，已保全取消/超时证据并撤销本轮 CI 改动与阻断；CI/runner 统一留后续且只考虑自托管，不作为当前合并前置。本地 required/feature 验收要求保留，CI 配置与实际运行另行安排。V00/T02 的精确候选 CI/main 与 V00/T04 扩展全门仍需实际验收，不能用已有叶子记录关闭。V06 范围迁移检查器已有本地 metadata 实现，真实 adapter、新增覆盖与完整门尚未验收；既有 V06 COMPLETE 仅指历史等待试点。后续按 [SYS-AUTH-001](../../docs/proposals/object-authority-lifecycle.md) 推进 V00/T05 生命周期，V01/T02 共享等待及 V03/T06 真实共享/IRQ 对应保持各自门；硬件、SMP 与二进制分别验收。

2. 按 [既定依赖与实施顺序](../../plans/system.md#依赖与实施顺序) 继续 M07/T00、M14/T00：沿用已通过的真实消费者及固定参考，补齐 POSIX/GNU/UAPI/Go 的逐项 API/测试映射、传递构建/许可证闭包与目标配置；在已通过的初始线程 CRT/参数/TLS/退出子范围上，继续 M07/T01 的授权堆增长/收缩、errno/服务 I/O、一般入口及可重复构建的 target/CRT/sysroot，再接真实标准库切片。主机参考不关闭目标标准库或完整 E07。
3. 依照 M08/T00 的事务锁/所有权契约，先补齐 unsafe/汇编迁移审查并落实每核上下文、guard 和一致性发布，随后开展固定映射的次核准入；共享分配/动态映射、迁移/预算转借和回收必须依次通过停止与失效确认门。E01/E02/E04 的跨核验证及 Pi 5 1/2/4 核收益、满载交互仍单独验收。
4. E03 先明确执行、传输与预算等待的分段及测量窗口，再基于同镜像基线预先冻结效应量/方差门，再按总字节、权限与消费逻辑相等的条件开展不同 payload、首次/复用、批量、背压和缓存状态的 A/B。固定 16 字节样本、QEMU icount 和生命周期内的预算等待均不作为 IPC 加速比。
5. `system/M04/T07` 板级诊断、首次 Pi 5 DMA、通用包分发与整机 R05/R06 继续保持各自前置门。备用卡保持装在 Pi 5，后续存储操作仍限已登记 CID/GPT 的 64 MiB；沿用 [网络启动](../../docs/architecture/pi5-network-boot.md) 和 [专用继电器流程](../../docs/architecture/pi5-relay-control.md)。CAS 独立主机画像不被本次 system 消费者参考替代。

6. M01 宿主计时与结算诊断继续开放：本轮记录运行时时钟保护及结算断言失败，具体错误值未输出。后续须保留原 TCG 配置并记录错误枚举/计数器，分别定位根因；固定单线程配置的通过不关闭该问题，也不放宽块 I/O 截止。

## 证据索引

- [形式化验证停止点与本地准入迁移](../history/system/2026-10-12-formal-validation-stop-point.md)：费用取消、本地目标超时、部分证据、scope metadata 实现与当前执行边界。

- [Lean 主线与功能证明流程落地](../history/system/2026-10-11-proof-development.md)：V06、真实等待提案、REF required 接入、状态组合和本地准入的证据与未验边界。
- [Option unwrap 工具修复与原生产模块证明](../history/system/2026-10-11-aeneas-unwrap-repair.md)：窄补丁/回归、实际七项契约、统一负例复核与后续工程边界。

- [Lean/Aeneas 失败根因复核](../history/system/2026-10-11-aeneas-failure-diagnosis.md)：原源码 as_mut 配置修复、unwrap 实现缺口、局部定理与选型范围修正。
- [实际模块双工具对照与后端选型](../history/system/2026-10-11-formal-backend-comparison.md)：实际泛型线程引用操作、Verus 完整契约/四类源码负例、Aeneas 提取阻碍、V05 及分层可信边界。

- [内核形式化主线与首阶段门](../history/system/2026-10-11-kernel-formal-baseline.md)：system/V00–V04、实际 wait core、工具/硬件可信边界、本地证明门及真实对象提取探测。

- [原生 CRT、静态 TLS 与 C 程序实机验证](../history/system/2026-10-11-native-crt.md)：M07/T01 初始线程子范围、固定抢占覆盖、保留失败及后续堆/sysroot 边界。

- [接口清单与并发协议](../history/system/2026-10-11-audit-protocols.md)：来源/测试/依赖输入、unsafe 义务和未接入目标的跨核协议。

- [Go 标准库目标、依赖参考与原生启动数据](../history/system/2026-10-11-go-startup.md)：固定上游输入、Go 主机消费者及未接入的 CRT 数据契约。

- [运行时依赖、并发契约与通道测量](../history/system/2026-10-11-runtime-foundations.md)：E07 真实主机消费者、M08/T00 契约与 E03 测量入口。

- [服务更新与关机恢复联合验收](../history/system/2026-10-11-service-recovery.md)：T05 与 M06 既定范围结案、五处实机断电及正常关机。
- [持久文件与块服务联合验收](../history/system/2026-10-11-persistent-files.md)：T04 有界范围结案及 T05 入口。

| 主题 | 保留记录 |
| --- | --- |
| SD 快照、EL0 写入与缓存启动边界 | [实现与验证](../history/system/2026-10-11-storage-snapshots.md) |
| SDIO 只读识别与驱动隔离 | [只读验收](../history/system/2026-10-11-sdio-readonly.md) |
| 持久存储专用卡、身份与主机校验 | [介质准备](../history/system/2026-10-11-storage-media.md) |
| 早期启动/协作时钟与原失败 | [R01 基础历史](../history/roadmap/R01-system-foundation.md) |
| Pi 5 各有限探针、平台资源与完整内核构建 | [板级历史](../history/system/pi5.md) |
| EEPROM/TFTP、LCUS-1 与拔卡后的冷启动 | [无卡网络启动记录](../history/system/2026-10-11-network-boot.md) |
| capability、标量 ABI、有界 call/reply | [IPC 历史](../history/system/ipc.md) |
| 调度/预算/join/四域额度 | [调度历史](../history/system/scheduling.md) |
| M02/M03、诊断、EL0 资源与完整上下文 | [用户态历史](../history/system/userspace.md) |
| 标准库、完整环境、多核、协同/汇编等需求修订 | [规划历史](../history/system/planning.md) |
| 新约束影响、完整内核串口工具、限定栈审查与写卡 | [上板准备](../history/system/2026-10-09-kernel-preparation.md) |
| 完整内核 IPC 实机失败、固定脚本修正与新候选 | [实机与修正](../history/system/2026-10-09-kernel-hardware.md) |
| BAR 探测、临时分配、受限 SYSINFO 与恢复 | [BAR/SYSINFO 验证](../history/system/2026-10-09-rp1-mmio.md) |
| 单核通知、受权信号、等待与回收 | [通知软件实现](../history/system/2026-10-09-notifications.md) |
| 用户单调时钟与 EL0 生成的等待截止时间 | [用户时间软件实现](../history/system/2026-10-09-user-time.md) |
| 受权通知等待取消、精确编号与竞争 | [用户取消软件实现](../history/system/2026-10-09-user-cancellation.md) |
| 通知等待按进程计费、控制预留及回收 | [等待容量软件实现](../history/system/2026-10-09-wait-capacity.md) |
| T05 合并与远端回读 | [发布基线记录](../history/system/2026-10-10-wait-integration.md) |
| 真实客户/服务联合恢复、追踪/测量与新上板候选 | [联合生命周期与上板准备](../history/system/2026-10-10-channel-lifecycle.md) |
| M05 集成候选三次冷启动、六轮回归与结案边界 | [单核集成实机验收](../history/system/2026-10-10-channel-hardware.md) |
| 同步预算转借、优先级传播、唯一计费与生命周期归还 | [同步预算软件验收](../history/system/2026-10-10-synchronous-budgets.md) |
| 跨类型等待所有者、标量取消/join、控制容量与 EL0 集成 | [共享等待软件验收](../history/system/2026-10-09-shared-waits.md) |
| 串行等待契约、原生模型比对及收据 | [等待模型验证](../history/system/2026-10-09-wait-lifecycle-model.md) |
| RP1 EL0 网络冷启动、交接及故障隔离 | [三次实机验收](../history/system/2026-10-11-rp1-netboot.md) |
| RP1 EL0 权限、换代、停机/隔离与软件边界 | [RP1 EL0 软件验收](../history/system/2026-10-10-rp1-el0.md) |
| GPIO17/GPIO27 回环、恢复与软件验证 | [GPIO 软件实现](../history/system/2026-10-09-rp1-gpio.md) |
| GPIO/EL0 UART 与平台服务三次继电器冷启动 | [联合实机验收](../history/system/2026-10-10-gpio-uart-hardware.md) |
| 内部 PCIe 初始化与 RP1 配置识别候选 | [链路验证准备](../history/system/2026-10-09-rp1-link.md) |
| PCIe/RP1 拓扑、根控制器只读探针与候选 | [RP1 准备](../history/system/2026-10-09-rp1-probe.md) |
| 全 bank 分配、高地址完整负载与边界采样 | [完整 RAM 验证](../history/system/2026-10-09-full-ram.md) |
| 独立 TTBR1 映射、块映射与完整 RAM 前置 | [映射验证](../history/system/2026-10-09-direct-map.md) |
| 缓存物理入口、代码发布、模拟与新候选 | [缓存验证](../history/system/2026-10-09-cached-kernel.md) |

原始日志、源码、测试与收据归 system；本仓历史正文中的旧编号/“当前”只代表当时。编号重排与管理同步没有重跑实现测试；外部同步范围和回读见 [Linear 登记](../linear.md)。
