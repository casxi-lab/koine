# casxi · System：当前状态

- 更新时间：2026-11-03（America/Los_Angeles）。
- 规则：任务定义、完成判据与 [推进队列](../../plans/system.md#推进队列) 见 [System 计划](../../plans/system.md)；开工、停止与记录规则见 [任务边界与防扩张规则](../../docs/governance/task-scoping.md)（[ADR-0016](../../docs/decisions/0016-system-task-scoping.md)）。状态行第 4 列不超过 300 个字符，只写判据勾选、批次、阻塞与链接，叙述放在历史记录。
- 2026-11-01 之前的状态叙述、检查点、续作约束与完整证据索引原文见 [状态页归档](../history/system/2026-11-01-status-archive.md)；本次改写见 [任务边界改写记录](../history/system/2026-11-01-task-scoping.md)。
- 未列入下表的计划任务为 PLANNED / NOT RUN。已开工任务中，依赖未全部 COMPLETE 或不在推进队列活动位的记为 BLOCKED（TS-18），已有证据保留。里程碑行的 IN PROGRESS 表示已有任务开工或结案、尚未全部完成，不表示其任务位于活动位。

## 功能里程碑状态

| ID | 工作状态 | 验证结果 | 当前范围与缺口 |
| --- | --- | --- | --- |
| system/M00 | COMPLETE | PASS | QEMU 启动/回显/BRK，限定模拟范围 |
| system/M01 | COMPLETE | QUALIFIED | 固定 icount/主机通过；原宿主时间派生模式 FAILED，根因待查，不代表硬件时序 |
| system/M02 | COMPLETE | PASS | QEMU 返回型 IRQ/GPR/栈/FP 禁用；不含 EL0/抢占/完整 FP 切换 |
| system/M03 | COMPLETE | PASS | 限定主机/QEMU FDT/页堆/权限，高 PA；cache-off 与低 128MiB 池 |
| system/M04 | IN PROGRESS | QUALIFIED | T00–T06 COMPLETE：有限探针、完整内核/RAM/cache、内部 PCIe 与 RP1 BAR/SYSINFO、GPIO17/27 回环及设备 IRQ 均三次冷启动通过，RAM 限边界采样，UART/RP1 已交接 EL0；剩余 T07 板级诊断（PLANNED） |
| system/M05 | COMPLETE | QUALIFIED | T00–T11 既定单核范围完成，软件门及新候选三次实机冷启动/六轮完整回归 PASS；追踪/溢出与真实计数器入口通过。限定栈审查 QUALIFIED、最坏界 NOT_PROVEN；PERF-01 完整物理比较及 SMP 另验 |
| system/M06 | COMPLETE | QUALIFIED | T00–T05 既定单核范围完成；EL0 服务/驱动/持久文件与有界更新恢复通过软件及实机门。八次新冷启动、五处断电、两次正常关机 PASS；栈最坏界 NOT_PROVEN，通用包分发、SMP/完整运行时另验，见 [恢复验收](../history/system/2026-10-11-service-recovery.md) |
| system/M07 | IN PROGRESS | QUALIFIED | 按新任务行 T00–T15（新增 T10–T15）。已有：初始 CRT/TLS、授权堆、newlib 分配/所选数学/格式化/文件/标准流及退出通过模拟与 Pi 5；初始线程 Rust std、C++ 容器/析构通过；C 与 C++ sysroot 重建一致。T00、T05 暂停；一般入口、SDK 与 Go 切片未完成 |
| system/M08 | IN PROGRESS | QUALIFIED | 阶段 A：T00 COMPLETE；T01–T04 有固定域调度/预算/停止/ASID 复用/共享组回收的 QEMU 收据及 Pi 5 固定映射四核三次冷启动，矩阵未冻结；T07、T08 未开工。阶段 B 为纲要。见 [共享组 fault/cancel](../history/system/2026-10-16-shared-group-stop.md) |
| system/M09 | PLANNED | NOT RUN | 文档、作业与 GUI 桥接；T00、T01、T04 已细化，T02、T03、T05–T09 为纲要（T07–T09 为本次拆分新增）；T00、T01 前置已 COMPLETE，T04 待 system/M07/T01；实现/运行验收未开始 |
| system/M10 | PLANNED | NOT RUN | POSIX/GNU、shell 与 Linux 兼容；T05 基线选型与冻结清单已细化（随 ADR-0013 决策 6 暂停，BLOCKED），其余任务为纲要，按各自启动条件展开；实现/运行验收未开始 |
| system/M11 | PLANNED | NOT RUN | 动态装载与插件；T00、T01 为纲要，采用 system/M07/T08 的 glibc ld.so 与引用计数卸载语义；实现/运行验收未开始 |
| system/M12 | PLANNED | NOT RUN | 网络与 TLS；T06 协议栈与 TLS 库选型提案已细化，T00–T05 为纲要（T03–T05 为本次拆分新增）；实现/运行验收未开始 |
| system/M13 | PLANNED | NOT RUN | 桌面应用框架；T03 框架与显示协议选型提案已细化，T00–T02、T04 为纲要；实现/运行验收未开始 |
| system/M14 | IN PROGRESS | QUALIFIED | 按新任务行 T00–T15（新增 T10–T15）。已有：固定 Python、Lean/Lake 主机参考经实际构建、运行与错误证明拒绝通过（T01 D2）。T00、T08 暂停；引擎决策、目标依赖与设备链路未完成 |
| system/M15 | PLANNED | NOT RUN | 通用内核机制与常驻系统；现有 EL0 能力仍由串口诊断控制器以固定容量运行，常驻拓扑与通用机制未开始。2026-11 改写：T00 拆出 T08–T09，T01–T03 拆出 T10–T12，T06 拆出 T13；T04–T07、T10、T13 为纲要 |
| system/M16 | PLANNED | NOT RUN | Pi 5 设备平台与 DMA；Pi 5 DMA、USB、显示、温控、熵与 RTC 均未实现。2026-11 改写：新增 T09 PCIe 授权、T10 SDHCI ADMA2、T11 PSCI 复位关机、T12 看门狗；T03–T06、T08、T09 为纲要 |
| system/M17 | PLANNED | NOT RUN | 工程质量门与验证基建；三仓无 CI 与远端保护，Pi 5 上电与发布为手工流程；T00、T03 为完整行，其余为纲要（T01、T04、T06 拆出 T08–T11），T07 待负责人决策 |
| system/M18 | PLANNED | NOT RUN | 持久化、包与更新安全；现有持久化为 M06 的有界快照与 A/B 映像选择；本节均为纲要，启动前由规格 ADR 冻结数值、测试矩阵与 Pi 5 授权区 |
| system/M19 | PLANNED | NOT RUN | 主机集成、交换与采集；后期范围，未启动；本节均为纲要，T00 随 R04 启动时细化，其余待对应规格 ADR 获批 |
| system/M20 | IN PROGRESS | QUALIFIED | 测试体系 Rust 化（ADR-0013）：T00–T04 完成（T02、T03 分别以 `tests/` 移交清单与 `scripts/` 归属清单关闭，T04 经 casxi-system PR #53、#54、#55 关闭）；剩余改写拆为 T06–T08，T05 收口，剩余预算 ≤15 PR；阶段 2–4 期间 M07/T00、M14/T00、M07/T05、M14/T08、M10/T05 暂停 |

## 形式化验证里程碑状态

| ID | 工作状态 | 验证结果 | 当前范围与缺口 |
| --- | --- | --- | --- |
| system/V00 | IN PROGRESS | QUALIFIED | T00/T01/T03 COMPLETE；T02、T04、T05 按有界判据收尾（合计 ≤8 PR、≤6 次完整门）；其余生命周期为纲要 T27–T30。当前 main 门状态见 system/V07 行；CI 复现在 system/V07/T05 |
| system/V01 | PLANNED | NOT RUN | 纲要：capability 解析/撤销、共享等待、IPC/通知/join、预算借贷的顺序精化与组合安全；system/V00/T02、T04、T05 与 system/V07/T02 COMPLETE 后逐行细化 |
| system/V02 | PLANNED | NOT RUN | T00 分配器、T06 FDT、T08 EL1 守卫待 system/V07/T02 恢复门后开工；页表、上下文、用户边界、设备/DMA、VM、ABI/装载与顺序系统组合为纲要 |
| system/V03 | IN PROGRESS | QUALIFIED | T00 有 20 条 Owner 辅助定理（候选后端，未登记 required）；T06 探测已完成，待缺口交接后关闭；T01、T02 待 system/V07/T01；T03–T05、T07 为纲要。SMP、弱内存与跨核回收未证明 |
| system/V04 | IN PROGRESS | QUALIFIED | T00 设计契约与方法探测已验收；T04 依赖已满足、待排入推进队列，T05、T06 待 T04；T01–T03 为纲要。二进制对应、证明包与发布声明未开始；OPEN 义务公开列出，不要求清零 |
| system/V05 | COMPLETE | PASS | T00 历史同源选型、T01 REF required 与 T02 实际状态连接分别验收；Lean+Aeneas 三目标完整门及真实等待组合通过，活动比较工程已归档，见 [最终收据](../history/system/2026-10-11-proof-development.md)；不外推其它 Rust/unsafe/SMP 范围。PASS 只对历史候选成立，当前门状态与工具再资格见 system/V07 行 |
| system/V06 | COMPLETE | PASS | 已结案，范围见计划任务行；证据 [开发规范](../../docs/governance/proof-development.md)；原状态说明见 [状态页归档](../history/system/2026-11-01-status-archive.md) |
| system/V07 | PLANNED | NOT RUN | T00–T03 为门恢复阶段，T04、T05 为纲要。main 上 required 与 feature 为 REJECTED：OW 在 Aeneas 提取失败，激活登记未更新，见 [main 集成](../history/system/2026-10-25-runtime-checkpoint-integration.md) |
| system/V08 | PLANNED | NOT RUN | 候选 3 项（2 实做、1 文献）与 3 个原语已冻结；现有低层后端不能表达 DAIF、acquire/release 与独占对指令；后端由负责人以 ADR 选定；未开始 |
| system/V09 | PLANNED | NOT RUN | T00 义务登记依赖已满足、待排入推进队列；T01 有界等待、T02 最终排空为纲要；栈最坏界、WCET、公平性与最终排空尚无证明 |

## 已执行任务

判据编号指计划任务行的 D1–D6；“✓”只标记已有记录明确通过的判据。

| ID | 工作状态 | 验证结果 | 判据与证据 |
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
| system/M07/T00 | BLOCKED | QUALIFIED | ADR-0013 决策 6 暂停中；按新行改为登记与分派，D1–D6 未勾选。既有 70 批成果（Rust/glibc/Go/libffi 等配置与处置记录）作为登记簿输入保留，不再新增审计批次。[剩余审计收敛](../history/system/2026-10-15-audit-convergence.md)；BLOCKED：依 ADR-0013 决策 6 暂停；解除：M20/T02–T04、T06–T08 COMPLETE 或新 ADR |
| system/M07/T01 | BLOCKED | QUALIFIED | D1–D5 未勾选。证据保留：初始 CRT/TLS、授权堆、C stdio 与退出（模拟与 Pi 5）、初始 C 与 C++ sysroot 重建一致；线程证据转作 system/M15/T02、system/M07/T07 输入。[C stdio](../history/system/2026-10-12-native-stdio.md)；BLOCKED：依赖 M07/T05、M15/T00、M15/T09 未 COMPLETE；解除：依赖关闭且进入活动位 |
| system/M07/T02 | BLOCKED | QUALIFIED | D1–D4 未勾选。证据保留：newlib 分配、所选数学/浮点环境、C 格式化/文件/流、Rust std 初始线程、C++ 容器/析构已经诊断入口在 EL0 运行并回收。待 system/M07/T01 入口。[C++ 切片](../history/system/2026-10-12-native-cpp.md)；BLOCKED：依赖 M07/T01 未 COMPLETE；解除：依赖关闭且进入活动位 |
| system/M07/T05 | BLOCKED | NOT RUN | 未开工，范围见计划任务行；BLOCKED：依 ADR-0013 决策 6 暂停；解除：M20/T02–T04、T06–T08 COMPLETE 或新 ADR |
| system/M08/T00 | COMPLETE | PASS | 已结案，范围见计划任务行；证据 [当前本地并发审计关闭](../history/system/2026-10-13-concurrency-scope-closure.md)；原状态说明见 [状态页归档](../history/system/2026-11-01-status-archive.md) |
| system/M08/T01 | BLOCKED | QUALIFIED | D1–D5 未勾选：待在当前 main 精确候选重跑 kernel/smp（含 --el2）出关闭收据；2026-10-12 收据已覆盖 1/2/4 核、两种 TCG、启动失败与持续进展，见 [Pi 5 固定映射四核](../history/system/2026-10-12-pi5-smp.md)；BLOCKED：不在推进队列活动位（ADR-0016）；解除：进入活动位 |
| system/M08/T02 | BLOCKED | QUALIFIED | D1–D6 未勾选；12 种 kernel/parallel 模式（迁移/IPC/转借/停止/饱和/共享组 fault 与 cancel）均有历史 QEMU PASS 收据，矩阵文件未提交；正式证明归 V03，见 [真实故障实验](../history/system/2026-10-22-shared-thread-fault.md)；BLOCKED：依赖 M08/T01 未 COMPLETE；解除：依赖关闭且进入活动位 |
| system/M08/T03 | BLOCKED | QUALIFIED | D1–D6 未勾选；逐核退休、换绑再回收、共享组整组回收及捕获未结算禁止退休有历史 QEMU 收据，原生 held-reference 场景未做、矩阵未提交，见 [真实故障实验](../history/system/2026-10-22-shared-thread-fault.md)；BLOCKED：依赖 M08/T02 未 COMPLETE；解除：依赖关闭且进入活动位 |
| system/M08/T04 | BLOCKED | QUALIFIED | D1 ✓（固定映射四核三次网络冷启动、192 次 SGI、9 次长回显）；D2–D6 待 system/M08/T03、system/M16/T02 COMPLETE 后进行，见 [Pi 5 固定映射四核](../history/system/2026-10-12-pi5-smp.md)；BLOCKED：依赖 M08/T03、M16/T02 未 COMPLETE，四核温控运行方式待负责人决定（OD-09）；解除：依赖关闭、决定已记录且进入活动位 |
| system/M10/T05 | BLOCKED | NOT RUN | 未开工，范围见计划任务行；BLOCKED：承接 M07/T00 的矩阵选择，依 ADR-0013 决策 6 暂停；解除：M20/T02–T04、T06–T08 COMPLETE 或新 ADR |
| system/M14/T00 | BLOCKED | QUALIFIED | ADR-0013 决策 6 暂停中；按新行改为登记与分派，D1–D6 未勾选。既有成果（CPython 配置交接、wheel tag/pip 准入、标准库 249 行分区、ctypes/mmap 对应、Lean 1,246 来源记录）作为登记簿输入保留。[标准库分区](../history/system/2026-10-13-python-stdlib-partition.md)；BLOCKED：依 ADR-0013 决策 6 暂停；解除：M20/T02–T04、T06–T08 COMPLETE 或新 ADR |
| system/M14/T01 | BLOCKED | QUALIFIED | D2 ✓（2026-10-11 主机收据：Python 同源样例、Lake 构建/运行/子进程、公理检查与错误证明拒绝）；D1、D3–D5 待 system/M14/T08 冻结后核对，一致时复用收据。[运行时基础](../history/system/2026-10-11-runtime-foundations.md)；BLOCKED：依赖 M14/T08 未 COMPLETE；解除：依赖关闭且进入活动位 |
| system/M14/T08 | BLOCKED | NOT RUN | 未开工，范围见计划任务行；BLOCKED：依 ADR-0013 决策 6 暂停；解除：M20/T02–T04、T06–T08 COMPLETE 或新 ADR |
| system/M20/T00 | COMPLETE | PASS | 已结案，范围见计划任务行；原状态说明见 [状态页归档](../history/system/2026-11-01-status-archive.md) |
| system/M20/T01 | COMPLETE | PASS | 已结案，范围见计划任务行；证据 [工具 crate 骨架与 QEMU 核心试点](../history/system/2026-10-26-m20-t01-qemu-core.md)；原状态说明见 [状态页归档](../history/system/2026-11-01-status-archive.md) |
| system/M20/T02 | COMPLETE | PASS | D1–D5 ✓；`tests/` 269 项移交清单（main@bcdc1ac），13 项待负责人裁定（OD-01）；[开工记录](../history/system/2026-11-01-m20-t02-start.md)，[关闭记录](../history/system/2026-11-01-m20-t02-close.md) |
| system/M20/T03 | COMPLETE | PASS | D1–D6 ✓；`scripts/` 133 个文件归属清单 111 项（main@bcdc1ac），T06 记录 29、T07 记录 17，10 项待负责人裁定（OD-01）；[开工记录](../history/system/2026-11-01-m20-t03-start.md)，[关闭记录](../history/system/2026-11-01-m20-t03-close.md) |
| system/M20/T04 | COMPLETE | QUALIFIED | D1–D6 ✓；批 3 删 45 项、删减 2 项，抓取一对移交 T05，DS-25 关闭；限定：RP1 板级流程未运行。[开工](../history/system/2026-11-01-m20-t04-start.md)，[批 1](../history/system/2026-11-01-m20-t04-board-transport.md)，[批 2](../history/system/2026-11-01-m20-t04-pi5-suites.md)，[批 3](../history/system/2026-11-03-m20-t04-pi5-delete.md) |
| system/V00/T00 | COMPLETE | PASS | [形式化契约](../../docs/architecture/kernel-formal-verification.md)、独立 wait 规范/投影及实际源码边界已核对；安全/活性/硬件/二进制义务分别登记，证明外层仍开放 |
| system/V00/T01 | COMPLETE | PASS | 原 wait core required 门已在最终三目标门中按自身工具身份重跑，13 项关键义务/36 个定理审计通过；新增 REF/OW 分别由 V05/V06 验收，CI/整核未验，见 [最终收据](../history/system/2026-10-11-proof-development.md)；历史门控/源变异证据保留 |
| system/V00/T02 | BLOCKED | QUALIFIED | D1–D6 未勾选。hosted 冷构建/资格/seal 与叶子证据保留，但 e28c2c1 进入资格闭包后不能直接引用；2026-10-25 b71 安装待按 D2 核对。CI 已移至 V07/T05，见 [停止点](../history/system/2026-10-12-formal-validation-stop-point.md)；BLOCKED：不在推进队列活动位（ADR-0016）；解除：进入活动位 |
| system/V00/T03 | COMPLETE | PASS | 实际私有 Thread 构造、snapshot/apply 与 wait core 在同一 ObjectWait 提取工程中证明初始投影、不变式、双向 roundtrip 和无关字段 frame；OW-02 正向及写回破坏负例通过，见 [最终收据](../history/system/2026-10-11-proof-development.md) |
| system/V00/T04 | BLOCKED | QUALIFIED | D1–D5 未勾选。OW-09/OW-10 定理与审查已完成并保留；hosted 14 个 OW 负例记录随完整门取消，dc 本地 13/14 后超时，均未构成验收。剩余：拆分目标并单次运行，见 [停止点](../history/system/2026-10-12-formal-validation-stop-point.md)；BLOCKED：不在推进队列活动位（ADR-0016）；解除：进入活动位 |
| system/V00/T05 | BLOCKED | QUALIFIED | D1–D5 未勾选。空池初始化、四类资源计数与 activate 叶子证据保留，扩展全门未验收；迁移检查器仅有 metadata 验证，见 [停止点](../history/system/2026-10-12-formal-validation-stop-point.md)；BLOCKED：依赖 V00/T04、V07/T01、V07/T02 未 COMPLETE；解除：依赖关闭且进入活动位 |
| system/V03/T00 | BLOCKED | QUALIFIED | D1–D6 未勾选。已有 20 条 Owner 辅助定理与 4 项真实源码负控（候选后端，未登记 required），可在 D1、D5 复用；required 登记待 system/V07/T01，见 [Owner 停止回执](../history/system/2026-10-22-owner-receipt-proofs.md)；BLOCKED：依赖 V07/T01 未 COMPLETE；解除：依赖关闭且进入活动位 |
| system/V03/T06 | BLOCKED | QUALIFIED | D1 ✓（2026-10-12 探测收据、7 条寄存器块定理与源码负例）；剩 D2 缺口清单入库、D3 移交 system/V08/T01、D4 定义变更登记，1 PR，见 [低层证据](../history/system/2026-10-12-formal-continuation.md)；BLOCKED：不在推进队列活动位（ADR-0016）；解除：进入活动位 |
| system/V04/T00 | COMPLETE | PASS | 已固定生产/探测配置差异、ABI/链接/unsafe/外部依赖和工具来源，并将未闭合对应逐项分配；实际探测与独立审查通过，仅关闭设计契约，见 [低层证据](../history/system/2026-10-12-formal-continuation.md) |
| system/V05/T00 | COMPLETE | PASS | 同一生产源与 REF-01–07，两后端均 VERIFIED，各四种源码变异均在生成/类型检查后被目标证明拒绝；修复后的统一比较为 VERIFIED_COMPARISON。旧 UNSUPPORTED/首轮 INCONCLUSIVE 保留历史，不关闭 required 集成或状态连接，见 [修复与重验](../history/system/2026-10-11-aeneas-unwrap-repair.md) |
| system/V05/T01 | COMPLETE | PASS | REF-01–07 正式接入 required，固定 10 个公共定理/24 个自有定理与 4 个有效 Rust 负例通过；三目标完整门重新提取/类型检查/证明并核验工具、公理和输入稳定性；本地范围见 [最终收据](../history/system/2026-10-11-proof-development.md) |
| system/V05/T02 | COMPLETE | PASS | 同一 ObjectWait 工程连接真实 Thread、lookup、wait core 与三个 wrappers；OW-01–08、88 个自有定理/35 个 required 及 5 个实际 Rust 负例通过，含状态/机器整数/frame/前提保持与有限组合，见 [最终收据](../history/system/2026-10-11-proof-development.md) |
| system/V06/T00 | COMPLETE | PASS | 开发规范、模板和 SYS-WAIT-001 已通过文档/编号/链接/空白检查及独立需求与范围审查；本项只验收规范交付，不是执行证明，见 [流程落地记录](../history/system/2026-10-11-proof-development.md) |
| system/V06/T01 | COMPLETE | PASS | SYS-WAIT-001 的 WAIT-R01–08 到真实入口、OW 义务、required 定理及依赖已登记并审查；悬空/循环/遗漏/重复/目标降级拒绝样例与最终门通过，见 [流程验收](../history/system/2026-10-11-proof-development.md) |
| system/V06/T02 | COMPLETE | PASS | 历史等待试点冻结遗留代码及 3 个部分证明 helper，仅允许 14 个全域入口重验，拒绝样例与完整正常路径通过。后继 ae7048a 的范围迁移协议通过 103 项针对性测试与 METADATA_ONLY，真实 adapter 为空、无新增证明覆盖，见 [停止点](../history/system/2026-10-12-formal-validation-stop-point.md)；不扩大原关闭范围，完整 CI 仍按 V00/T02 单列 |
| system/V06/T03 | COMPLETE | PASS | SYS-WAIT-001 完整 feature 收据 VERIFIED_SCOPED_FEATURE；三目标、REF 4/4 与 OW 5/5 负例、851 项 Rust 测试、目标/ELF 与 QEMU 1 boot/2 cycles 通过；另 6 项 fixture 测试 ignored/NOT RUN，完整边界见 [最终收据](../history/system/2026-10-11-proof-development.md) |

## 下一步

按 [推进队列](../../plans/system.md#推进队列) 投影；活动位是队列中前 3 个可执行条目（TS-17）。

1. system/V07/T00（活动，未开工）：先写开工记录，本批 D1 冻结提取阻断清单；D2 等负责人决定（OD-02）；预算 ≤4 PR、完整门 ≤2 次。
2. system/M04/T07（活动，未开工）：先写开工记录，D1–D6；预算 ≤3 PR；需要 Pi 5 实机与继电器（TS-11）。
3. system/M20/T06（活动，未开工）：先写开工记录，D1 从 T03 清单列出本任务项；预算 ≤7 PR。
4. system/V00/T04（活动任务之一关闭或停止后进入活动位）：D1–D5；预算 ≤2 PR、完整门 ≤2 次。

## 待负责人决定

下列事项需要负责人决定；涉及的任务在决定前停在对应判据（TS-07 第 8 项），agent 不调查替代方案。决定记入 ADR 或计划变更后，从本表删除该行并在历史记录中注明。

| 编号 | 待决定事项 | 涉及任务 | 决定前的处理 |
| --- | --- | --- | --- |
| OD-01 | system/M20 白名单候选与预算：两次修复仍不一致的校验器、无实机且无串口转录的 Pi 5 套件、移交与归属清单中“待负责人裁定”项、找不到符合 ADR-0013 决策 3 的纯 Rust 解析依赖时，保留 Python 或继续改写；剩余 ≤15 PR 用尽后的后续 | `system/M20/T02`、`system/M20/T03`、`system/M20/T04`、`system/M20/T06`、`system/M20/T07`、`system/M20/T05` | 各项登记为白名单候选并附差异，计为已处置，任务继续其余清单项；预算用尽即停止并记 BLOCKED，等待按 ADR-0013 复核条件的新 ADR |
| OD-02 | system/V07/T00 D2 阻断修复路线：A 按 TS-14 修工具（每项 ≤2 PR）；B 最小私有源码改写（契约不变、Rust 回归、一次独立复核）。同一 ADR 消除与 proof-development.md“修工具不改业务语义”的冲突；决定同样适用于 system/V00 任务遇到的提取阻断 | `system/V07/T00`、`system/V00/T04`、`system/V00/T05` | system/V07/T00 交付 D1 冻结阻断清单（≤8 项）后停在 D2；system/V00/T04 D2 提取失败时不做源码改写，按 TS-07 停止 |
| OD-03 | 形式化目标时间预算：system/V07/T01 的 object-waits、pool-lifecycle 超出现有 10,800 秒时是否调整；system/V07/T04 各目标预算数值；第二宿主平台资格是否立项 | `system/V07/T01`、`system/V07/T04` | system/V07/T01 超时即按 D5 停止并记 BLOCKED，不提高上限；system/V07/T04 保持纲要；第二宿主平台资格不立项 |
| OD-04 | system/V07/T02 D1：1,254 处基线差异（1,066 新增、188 修改）与 14 个过期语义审阅输入按类别处置，是否满足原“逐项绑定”要求 | `system/V07/T02`、`system/V00/T05`、`system/V02/T00`、`system/V02/T06`、`system/V02/T08` | system/V07/T02 停在 D1，不做基线重建与 adapter；不采纳时按 TS-07 第 3 项停止并改计划；依赖它的 V00、V02 任务不开工 |
| OD-05 | CI 与实机授权：system/M17/T00 自托管 runner 的主机、授权与启动时间及 main 分支保护设置；system/M17/T02 继电器与网络启动环境是否可用；casxi-cas、casxi-build 的 CI 是否立项 | `system/M17/T00`、`system/M17/T02`、`system/V07/T05` | system/M17/T00 缺授权的判据记 NOT RUN（TS-11）并停止该判据；system/M17/T02、system/V07/T05 保持纲要；另两仓库的 CI 不在 System 计划内 |
| OD-06 | system/M17/T03：是否引入 Nix、Docker 等新构建系统或改变固定工具链版本；D5 固定版本与 system/V04/T00 记录的编译器与目标特性不一致时以哪方为准 | `system/M17/T03`、`system/V04/T02` | 沿用现有构建方式，不引入新构建系统；D5 不一致即停止并记 BLOCKED，已结案的 system/V04/T00 记录不改（TS-05） |
| OD-07 | ADR-0013 决策 6 暂停的解除点：维持计划写法（system/M20/T02–T04 与 T06–T08 全部 COMPLETE）；T02–T04 关闭即解除；或只提前解除 system/M07/T05、system/M14/T08（R03 路径与 system/V02/T02 前置） | `system/M07/T05`、`system/M14/T08`、`system/M07/T00`、`system/M14/T00`、`system/M07/T01`、`system/M09/T04` | 四个暂停任务保持 BLOCKED、不入队列；依赖它们的 system/M07/T01、system/M07/T02、system/M09/T04（R03）、system/M14/T01 与 system/V02/T02 不开工 |
| OD-08 | system/M10/T05 只做基线选型与冻结清单、不做来源/许可/接口审计，是否仍属 ADR-0013 决策 6 暂停范围（计划现按暂停写），或以新 ADR 单独解除 | `system/M10/T05`、`system/M10/T00`、`system/M14/T03`、`system/M14/T04`、`system/M13/T00` | system/M10/T05 记 BLOCKED 不开工；system/M10 各任务及经其依赖的 system/M14/T03、system/M14/T04、system/M13/T00 保持纲要 |
| OD-09 | 四核温控：system/M08/T04 依赖 system/M16/T02，但 SMP 与 RP1 设备编译期互斥，解除者 system/M15/T13 又依赖它。选项：①先建 S 任务开放 SMP×RP1 PWM 窄切片（IRQ 归 CPU0、驱动绑核）；②四核负载按温度门限停止；③调整对 M16/T02 的依赖 | `system/M08/T04`、`system/M16/T02`、`system/M15/T13` | system/M08/T04 不开工；连带阻断 system/M08/T06、system/M08/T09、system/M15/T13、system/M16/T08、system/M14/T15、system/V03/T05、system/V04/T03、system/M14/T07 |
| OD-10 | system/M16/T02 D2：温控采样周期与过热阈值动作表（风扇满速、通知降级、停机三级），依据该任务提交的 1 页提案 | `system/M16/T02` | system/M16/T02 交付 D1 与 1 页提案后停在 D2，记 BLOCKED；agent 不自行选定周期或阈值 |
| OD-11 | system/M08/T03 D5：生产回收路径是否接入 smp::Retirement（现于 src/smp 外无生产调用者），不接入时 ADR 写明理由；结论供 system/V03/T07 引用 | `system/M08/T03`、`system/V03/T07` | system/M08/T03 完成 D1–D4 后停在 D5，不提交接入 PR；system/V03/T07 保持纲要 |
| OD-12 | 排期与评估：system/M17/T04、T05（需先恢复 E03 性能基线）、T08、T09、T11 与 system/M18/T00 的启动条件含负责人排期；system/M17/T07 构建链 Rust 化是否评估（ADR-0013 决策 1） | `system/M17/T04`、`system/M17/T05`、`system/M17/T07`、`system/M17/T08`、`system/M17/T09`、`system/M17/T11`、`system/M18/T00` | 这些任务不入推进队列、不开工；归 system/M17/T08 的清单检查器暂留 Python，构建链由 system/M20/T05 列入白名单 |
| OD-13 | Pi 5 设备路线：system/M16/T09 首个中断配置（INTA 或 MSI-X）；system/M16/T04 开发显示路线（固件帧缓冲或原生 HDMI/HVS，提案建议固件帧缓冲） | `system/M16/T09`、`system/M16/T04`、`system/M16/T03`、`system/M12/T04` | 两行保持纲要，细化后停在 ADR 判据；依赖 system/M16/T09 的 system/M16/T03、system/M12/T04 不开工 |
| OD-14 | system/V08/T01 D1 并发与 AArch64 系统语义后端 ADR（A 扩展 LNSym；B Sail/Isla 加 Armv8 公理化内存模型；C Islaris 只作文献对比）；可在 system/V08/T00 开工前修改候选名单 | `system/V08/T00`、`system/V08/T01`、`system/V02/T02`、`system/V03/T03` | system/V08/T00 按冻结名单交付比较提案；system/V08/T01 停在 D1；system/V02/T02、system/V03/T03 不另行选型，保持纲要 |
| OD-15 | 调用图工具：system/V04/T04 D2 需引入新外部工具时由负责人选定；确认 system/M15/T05、system/M15/T06 依赖 system/V04/T04 不违反交叉门“功能任务不等待证明任务”；M15/T05 注解站点超 50 个时的处置 | `system/V04/T04`、`system/M15/T05`、`system/M15/T06` | system/V04/T04 只用仓库现有工具链产物，需新工具即停在 D2；system/M15/T05、system/M15/T06 保持纲要、依赖列不改；注解站点超 50 个即停止 |
| OD-16 | system/V04/T06 D5 二进制对应方法 ADR（逐函数翻译验证，或信任编译器并登记 OPEN）；system/V04/T03 首个发布声明是否覆盖 system/M15/T13 的 SMP 与设备合并镜像 | `system/V04/T06`、`system/V04/T01`、`system/V04/T03`、`system/M15/T13` | system/V04/T06 交付试点收据与比较提案后停在 D5；system/V04/T01 不细化；system/V04/T03 只按 system/M15/T06 发布 profile 声明，不加依赖 |
| OD-17 | system/M14/T08 D1：首个样例的 Python 引擎与版本（CPython 3.14.8 最小静态配置或 MicroPython v1.27.0）及 Lean 版本（记录为 4.34.1）；MicroPython 是否保留为可选轻量环境 | `system/M14/T08`、`system/M14/T01`、`system/M14/T02`、`system/M14/T10` | 暂停解除后 system/M14/T08 只提交一页比较提案并停在 D1；system/M14/T01、system/M14/T02、system/M14/T10 不开工 |
| OD-18 | 生态选型：Pygments 产品范围（pip 第 34 测试根，已裁剪 Terminal256Formatter）；truststore 自定义 CA 测试的隔离信任 backend；packaging AUDIT_OPEN 需选型行；Lean 库集（是否含 Mathlib）与 system/M14/T04 形式化系统 | `system/M14/T00`、`system/M14/T11`、`system/M14/T04`、`system/M14/T05` | system/M14/T00 的 D4 只把这些行列入决策清单（≤15 项），不比较候选；system/M14/T04、system/M14/T05、system/M14/T11 保持纲要 |
| OD-19 | Linux 兼容基线：system/M10/T05 选型 ADR 与清单批准（POSIX 版本与选项组、GNU 扩展、AArch64 UAPI 与 glibc 版本、shell 与工具名单、上游套件、Linux 程序集）；system/M10/T04 本机工具链与 Rust/Go 板上工具链 | `system/M10/T05`、`system/M10/T04` | system/M10/T05 交付提案后停在 D2、D5；其余 system/M10 任务只按批准后的清单细化；system/M10/T04 停在工具链 ADR 判据 |
| OD-20 | system/M12/T06 网络协议栈与 TLS/密码库选型（含是否允许自研协议栈）；system/M12/T05 网络校时是否需要认证协议（如 NTS） | `system/M12/T06`、`system/M12/T00`、`system/M12/T01`、`system/M12/T05` | system/M12/T06 交付比较提案后停在 D4；system/M12/T00、system/M12/T01 保持纲要；system/M12/T05 只做 SNTP，认证校时不立项 |
| OD-21 | 桌面：system/M13/T03 框架、显示协议与渲染后端及延后项（GPU 加速、无障碍、复杂输入法、多显示器）归属；system/M13/T01 两个应用及版本；system/M13/T02 Linux 程序集（≤3）及 X11、dbus 是否纳入 | `system/M13/T03`、`system/M13/T00`、`system/M13/T01`、`system/M13/T02` | system/M13/T03 交付比较提案后停在 D4；system/M13 其余任务保持纲要，名单经负责人确认后才冻结 |
| OD-22 | 真实 UI 与设备：system/M09/T07 的 casxi-ui 建仓与可锁定固定提交、输入与取消时延阈值；产品屏与键盘（IF-04/IF-05）选型；USB 外部 hub、SuperSpeed、批量/等时传输与其他设备类是否立任务 | `system/M09/T07`、`system/M07/T04`、`system/M16/T03` | system/M09/T07 保持纲要不开工，system/M07/T04 随之等待；system/M16/T03 只做根端口直连与 HID 启动协议键盘；产品设备不立任务 |
| OD-23 | system/M16/T05 熵输出方式（直通或写定算法的 DRBG）与健康测试参数；system/M16/T08 热与功耗策略（过热阈值、拒绝新 Job 或降低并行度二选一、WFI 或 PSCI CPU_SUSPEND、≤3 个频率档） | `system/M16/T05`、`system/M16/T08`、`system/M07/T12`、`system/M12/T01` | 两行保持纲要，细化后停在 ADR 判据；依赖 system/M16/T05 的 system/M07/T12、system/M12/T01、system/M14/T03 不开工 |
| OD-24 | 持久化与装载：system/M18/T00 文件系统后端与盘上格式（附比较提案）及 Pi 5 授权存储区大小；system/M15/T07 大映像上限（建议 256 MiB）；system/M18/T01 威胁模型与密钥契约批准 | `system/M18/T00`、`system/M15/T07`、`system/M18/T01` | 三行保持纲要；system/M15/T07 待 system/M18/T00 后端 ADR 记录后才细化；Pi 5 写入限于已登记的 64 MiB 测试区 |
| OD-25 | 通过线与性能阈值：system/M07/T03、system/M07/T14、system/M14/T03 的上游测试通过线；system/M08/T06 收益与 system/M08/T09 时延阈值；system/M14/T14 热点优化与 system/M14/T15 热/电/能耗阈值 | `system/M07/T03`、`system/M07/T14`、`system/M14/T03`、`system/M08/T06`、`system/M08/T09`、`system/M14/T14`、`system/M14/T15` | 各行保持纲要；通过线确认前不开工；阈值在基线测量后、优化前预注册并经批准，agent 不选阈值 |
| OD-26 | 质量门参数：system/M17/T04 覆盖率下限余量；system/M17/T05 PERF-01 采样次数与阈值规则；system/M17/T09 每个模糊目标的时间预算；system/M17/T10 每档压力时长 | `system/M17/T04`、`system/M17/T05`、`system/M17/T09`、`system/M17/T10` | 各行保持纲要；细化时只写首次测量值与参数提案，停在参数确认判据 |
| OD-27 | 名单与归属：system/M07/T15 第三方移植项目（≤3 个及版本）；system/M14/T12 生态样例包（起点 NumPy、SymPy）；system/M14/T05 Lake 工程；system/M08/T05 其他库嵌套并行额度的归属 | `system/M07/T15`、`system/M14/T12`、`system/M14/T05`、`system/M08/T05` | 各行保持纲要；名单确认前不冻结、不开工；system/M08/T05 只覆盖一个声明的库内并行接口 |
| OD-28 | 外部规格与器件：R04/R05 器件选型（system/M16/T06、system/M19/T02）；system/M14/T07 是否列入 system/M16/T06；system/M19/T00 主机 OS；IF-16、IF-15、CAP-20 规格 ADR 与电脑端组件立项 | `system/M16/T06`、`system/M14/T07`、`system/M19/T00`、`system/M19/T01`、`system/M19/T02`、`system/M19/T03` | system/M16/T06 与 system/M19 各行保持纲要不开工；system/M14/T07 依赖列暂不含 system/M16/T06 |
| OD-29 | 远期证明范围：system/V02/T10 FFI ABI 集合（提案 AAPCS64 C ABI）；system/M08/T08 去屏障对照 NOT OBSERVED 能否作 system/V03/T05 的敏感性证据；多核进展/公平性证明是否另建 V09 任务 | `system/V02/T10`、`system/V03/T05`、`system/M08/T08`、`system/V09/T00` | system/V02/T10、system/V03/T05 保持纲要；system/M08/T08 按 D4 至多以备选布局重跑一次、不再调参；多核进展在 system/V09/T00 登记为 OPEN |
| OD-30 | 里程碑调整：是否把 system/V00/T27–T30、system/V07/T04–T05、M08 阶段 B（T05、T06、T09）、system/M14/T07、system/M15/T13、system/M16/T06 移入新里程碑，并拆分 M16、按启动条件重组 V02、移出 system/V01/T06 | `system/V00/T27`–`system/V00/T30`、`system/V07/T04`、`system/V07/T05`、`system/M08/T05`、`system/M08/T06`、`system/M08/T09`、`system/M14/T07`、`system/M15/T13` | 不新建里程碑，任务留在原里程碑；V00、V07、M08、M14、M15、M16 按现行退出条件等待这些任务（如 V07 退出等 system/V07/T05） |
| OD-31 | system/M15/T00 是否保留“现有 M05/M06 诊断套件经常驻路径回归”：原计划要求，改写稿改为只写冻结的常驻路径 Rust 套件，诊断套件留在 diag profile | `system/M15/T00`、`system/M15/T13` | system/M15/T00 按任务行开工；回归项不做，到关闭批前未决定则记入关闭记录的未覆盖范围 |
| OD-32 | system/M08/T06 或 system/M08/T09 以 FAILED 关闭时的后续：立哪个优化任务、预算与重测方式（system/M08 退出条件要求两者 PASS） | `system/M08/T06`、`system/M08/T09` | 两个任务照常以 FAILED 结案；system/M08 保持 IN PROGRESS，不在任何现有任务内做优化 |

## 发现登记

执行中发现、不在当前任务冻结清单内的问题登记在此（TS-08），当前任务不处理；归属任务开工时把相关条目纳入开工记录或拒绝。

| 编号 | 日期 | 发现 | 建议归属 |
| --- | --- | --- | --- |
| DS-02 | 2026-11-01 | 若 OW-01–OW-10 的根也触及 lifecycle.rs 的提取阻断，system/V00/T04 将按 TS-07 停止并需要 system/V07/T00 的新封存安装；依赖列未列出这一潜在前置（非循环） | `system/V00/T04` |
| DS-04 | 2026-11-01 | system/V07/T01 D6 以 4 个 required 目标（wait-core、thread-references、object-waits、pool-lifecycle）代替“完整”；main 上经其他途径新增的 required 目标须先提交计划变更 | `system/V07/T01` |
| DS-06 | 2026-11-01 | casxi-system docs/conventions/migration.md 正文的状态枚举只有 pending、moved、removed、kept，映射表已有 100 行 rewritten（main@bcdc1ac：140 moved、584 pending） | `system/M20/T05` |
| DS-07 | 2026-11-01 | R03 容量风险：现有镜像窗口 512 KiB、bundle ≤1 MiB（2026-10-31 计划缺口审阅）；R02 资源画像若需改装载结构，system/M09/T04 按 D4 停止上报，由负责人以计划变更决定增加判据或另立任务 | `system/M09/T04` |
| DS-08 | 2026-11-01 | 标准库计数单位不一致：历史记录写 56/289 模块与“233 行”或“233 个必需模块”未映射，system/M14/T00 引用的分区记录为 249 行；登记簿须写明行单位 | `system/M14/T00` |
| DS-09 | 2026-11-01 | capabilities/authorities.rs、notifications.rs、publication.rs 与 memory/reservation.rs 不在任何 V 任务行内；system/V01/T00、system/V02/T00 的不含列要求细化时登记为发现 | `system/V01/T00`、`system/V02/T00` |
| DS-10 | 2026-11-01 | casxi-system src/board/mod.rs 的 compile_error! 禁止 smp-kernel 与 virtio-block、pi5-rp1-probe 同时启用，RP1 PWM 温控驱动进不了四核镜像；与 system/M08/T04 依赖的冲突见 OD-09 | `system/M15/T13` |
| DS-13 | 2026-11-01 | 已结案 system/V06/T02 行仍写 CI 与远端保护“后者仍由 V00/T02 验收”，2026-10-31 起归 system/V07/T05；按 TS-05 原文不改，只记漂移 | `system/V07/T05` |
| DS-14 | 2026-11-01 | casxi-system docs/engine-pal.md 的“PAL”指引擎 OS 适配层，与改写前 system/M09/T01 的“运行时 PAL”同名；改写后 T01 交付 worker 接口表，引擎 PAL 归 system/M14/T02 起 | `system/M14/T02` |
| DS-15 | 2026-11-01 | system/M20/T03 第二十二批记录的待用户决定项：系统临时目录中 107 个空的 casxi-foundations-tests-* 遗留目录，及 worktrees/casxi-system/concurrency-port 工作树是否删除 | 负责人 |
| DS-16 | 2026-11-01 | main@bcdc1ac 的 `services/persistent` 一次启动中内核 panic：`src/user/services/lifecycle.rs:11` 的 `settle_budgets(..).unwrap()`（ELF `d616e0d8…`，同镜像另 4 次通过）；发现于 T04 开工前的 QEMU 对照，日志与身份见 [T02 关闭记录](../history/system/2026-11-01-m20-t02-close.md#发现) | 负责人 |
| DS-19 | 2026-11-01 | T02 清单中归 system/M20/T05 删除的共享 QEMU 库含 required 目标 wait-core 的输入 `tests/qemu_waits.py`（`verification/targets.json:49`）与 feature 门命令（`scripts/check-feature.py:395`），删除前须先迁移该门 | `system/M20/T05` |
| DS-20 | 2026-11-01 | T02 清单把 `tests/test_engine_notices.py`、`tests/test_runtime_dependencies.py` 归 T05 白名单，而它们所测的 `scripts/runtime_dependencies/notices.py`、`rust.py` 在 T03 清单中是 T06 校验器的辅助模块，见 [T03 关闭记录](../history/system/2026-11-01-m20-t03-close.md#发现) | `system/M20/T06` |
| DS-21 | 2026-11-01 | T06、T07 之间的删除顺序：T07 cpython-provider-audit exec 载入 T06 的 `native_ca_bundle.py`；qualify 保留的 python-stdlib-audit 绑定并导入 T07 ctypes-native-module；白名单 Rust sysroot 所读的 registry crate 与 backtrace 源在脚本中只由 T06 校验器的 `--fetch` 取得，见 [T03 关闭记录](../history/system/2026-11-01-m20-t03-close.md#发现) | `system/M20/T06` |
| DS-22 | 2026-11-01 | T03 清单中的待负责人裁定项与 T06、T07 校验器互相引用（`python_source_bootstrap.py`、`rust_libc_native_target.py`、`engine_audit` 两个探针，及 rust-libc-abi 绑定的四个 rust_libc 运行器），OD-01 的裁定决定后者能否删除，见 [T03 关闭记录](../history/system/2026-11-01-m20-t03-close.md#发现) | 负责人 |
| DS-24 | 2026-11-01 | system/M20/T04 批 3 删除的 Python 模块仍被 casxi-system 未入库的 `work/` 下私有脚本引用，导入被删模块的脚本因此失效。原登记 22 个引用 `tests/rp1_service_protocol.py`、`rp1_irq_protocol.py`、`rp1_service_workload.py` 的板级运行器、工作负载与审计脚本（如 `audit-*`、`*-hardware-workload.py`、`hardware-rp1-el0.py`、`local-irq-stage/hardware-rp1.py`，main@154566a）；2026-11-03 按字符串匹配扩大：88 个私有 `work/*.py` 含批 3 删除的 45 个文件之一的模块名（清单 `artifacts/casxi-cas/scratch/t04-parity/pr3/tools/private-work-refs.txt` 列 89 个，`work/pi5-echo.py` 只引用保留的 `serial_capture`）。字符串匹配只会多算，88 是上界：其中 `work/validate-services.py`、`validate-streams.py`、`validate-files.py`、`validate-channel.py` 只匹配 bootstrap、channel、files、streams 这类通用词（Rust 模块路径如 `user::channel::`、二进制名、输出目录名与 `git ls-files`），只导入标准库。channel 与 SMP 板级运行可改用 `platform/pi5-kernel`、`platform/pi5-smp`；RP1 板级运行按负责人 2026-11-01 的决定没有 Rust 对应，重跑须另立任务，见 [批 2 记录](../history/system/2026-11-01-m20-t04-pi5-suites.md#范围变更)、[批 3 记录](../history/system/2026-11-03-m20-t04-pi5-delete.md) | 负责人 |
| DS-26 | 2026-11-03 | casxi-system `cargo xtask serial-capture` 不处理 SIGXFSZ：`raw.bin` 写过 `RLIMIT_FSIZE` 时默认动作结束进程，不写收据，端口留在 raw；Python 解释器忽略该信号，以 `UART capture failed: [Errno 27] File too large` 结束。负责人 2026-11-02 决定只写明并以测试固定，不改代码。`platform/pi5-kernel`、`platform/pi5-smp` 的 `raw.bin` 日志同样不处理该信号（读代码所得，未测，无测试），而 `physical-entry.md` 称日志写失败以 OSError 文本结束会话，见 [T04 批 3 记录](../history/system/2026-11-03-m20-t04-pi5-delete.md#固定差异时的文档更正只改注释与文档) | 负责人 |
| DS-27 | 2026-11-03 | `FORCE_COLOR=1` 或 `PYTHON_COLORS=1` 使 `scripts/serial_capture.py`（CPython 3.14.8 的 argparse）的帮助与用法在管道上也着色；`tools/src/serial_capture.rs` 模块文档说帮助与用法总按 80 列、不着色，如 argparse 输出到非终端时那样，未提这一情形。Rust 命令从不着色，只作登记，见 [T04 批 3 记录](../history/system/2026-11-03-m20-t04-pi5-delete.md) | `system/M20/T05` |
| DS-28 | 2026-11-03 | `cargo xtask serial-capture` 的 `raw.bin` 写入中途失败时，文件长于收据的 `bytes`（实测 `bytes` 3,166、文件 4,096 字节，`sha256` 只覆盖计数的部分）；没有文档承诺二者相等，只作登记，见 [T04 批 3 记录](../history/system/2026-11-03-m20-t04-pi5-delete.md) | 负责人 |
| DS-29 | 2026-11-03 | T02 时期的过时文档行仍指已删除的 Python 文件，T04 批 3 未改：casxi-system@a39ad75 `README.md:154`、`docs/testing.md:128`、`:271`（`tests/test_qemu_profile.py`）、`:461`（`qemu_full_ram.py`）、`:652`、`:670`（`tests/host/services/` 下的存储与服务恢复测试，该目录已随批 3 删除）、`:701`（`tests/test_crt_protocol.py`）、`:740`（`tests/test_thread_api_protocol.py`）、`docs/pi5-kernel.md:143`（`qemu_kernel_serial.py`）。另：`docs/testing.md:618` 称 “The serial Pi 5 runner” 经同一链做冷启动校验并关闭仅 virt 的设备目录，原指已删的 `tests/pi5_kernel_hardware.py`，批 3 的 `7facf59` 只改写了该行开头；读代码核实，`platform/pi5-kernel` 在 `check_boot` 后以 `available: false` 运行 `channel::exercise`（casxi-system@a39ad75 `tools/src/suites/platform/pi5_kernel.rs:361-371`、`:538`），所述仍成立，只是没有写出 Rust 套件名 | 负责人 |
| DS-30 | 2026-11-03 | 过渡规则仍把 `tests/simulation/<area>/` 与 `tests/board/` 写作 Python 套件的位置：casxi-system@a39ad75 `docs/conventions/testing.md:328-331`、`docs/conventions/documentation.md:60`、`:160-164`，`xtask/src/docs.rs:595-599`、`:897-899` 仍接受这两处。T04 批 3 后两处都没有文件；剩下的 18 个 Python QEMU 套件（`tests/qemu_*.py`）直接在 `tests/` 下，位置清单未列，基线已如此。替换 Python QEMU 库时一并修正 | `system/M20/T05` |
| DS-31 | 2026-11-03 | 并发审阅记录只绑定薄的 Rust 入口：serial-ipc、supervisor 与 fdt 的部分引用指向 `exercise`、`RecordSpec` 静态量与 `run_case`，其描述的逻辑在不受任何记录绑定的 `tools/src/cycles.rs`、`tools/src/smp.rs` 与测试辅助 `tools/tests/support/cycles.rs` 中，改动这些文件不会使记录失效。沿用此前 Rust 移植的绑定做法，作为限定登记，见 [T04 批 3 记录](../history/system/2026-11-03-m20-t04-pi5-delete.md) | 负责人 |
| DS-32 | 2026-11-03 | 既有抓取测试 `the_command_prints_the_preview_status_and_receipt`、`no_data_is_neither_boot_failure_nor_success`（`tools/tests/platform/physical_entry.rs`，`--seconds 0.05`）在后台优先级（`taskpolicy -c background`）下失败：板卡模拟每 5 ms 查一次端口是否进入 raw，而抓取只 raw 约 50 ms。基线 `154566a` 已如此，正常优先级下通过 | 负责人 |
| DS-33 | 2026-11-03 | `xtask/tests/serial_capture.rs` 的非 UTF-8 参数测试每次中止 xtask 三次（SIGABRT），每次 `cargo test -p xtask`（含合并门）都会运行；macOS 可能在仓库外的 `~/Library/Logs/DiagnosticReports` 留下崩溃报告（按进程限流）。测试注释与 `docs/conventions/testing.md` 已写明 | 负责人 |
| DS-34 | 2026-11-03 | 更正 [批 2 记录](../history/system/2026-11-01-m20-t04-pi5-suites.md#范围变更) 与 [开工记录](../history/system/2026-11-01-m20-t04-start.md#变更) 变更一节的“main 已无法构建私有接收器所需的 bundle”：casxi-system main@`ec8305c` 按 `scripts/build-pi5-kernel.sh --el0-drivers` 的特性编出的 RP1 EL0 内核通过 `check-physical-kernel.py` 与 `check-pi5-kernel.py`（`rp1_el0` 1，link、mmio、gpio 0），准备出的 bundle `5895d1ad` 通过 Rust `platform/pi5-kernel` 的 bundle 复检（在不存在的端口上止于 open，未上板；构建在 scratch 目标目录，main checkout 未改，产物在 `artifacts/casxi-cas/scratch/t04-parity/rp1-board/`）。仍缺的是板级入口：Rust 的 RP1 硬件路径 `rp1_service::exercise_with(.., true)` 没有调用方，`platform/pi5-kernel` 只跑 channel 负载。负责人 2026-11-03 决定暂不做；夹具未变、GPIO17–1 kΩ–GPIO27 回环仍在；以后做时只跑 Rust 一侧。原记录不改 | 负责人 |

## 协同实验状态

这里的 E01–E08 指 [内核候选实验](../../docs/research/kernel-experiments-2026-10.md)，不与已迁移到 T05–T08 的旧 M05-E 编号混用。下表不改变实验的完整验收要求。

| 实验 | 已有结果与尚缺范围 |
| --- | --- |
| E01 | 有界串行模型、单核等待/页面门，以及固定映射 1/2/4 核发布与执行观察通过；[停止邮箱](../history/system/2026-10-12-reusable-stops.md) 补充并发发布/复用主机测试及原生重复停止。新增 [Pi 5 固定映射四核](../history/system/2026-10-12-pi5-smp.md) 三次物理启动/持续进展；[共享线程执行及主机故障/取消组合](../history/system/2026-10-12-parallel-threads.md) 已补；[所选发布／停止／唤醒审查与 GIC 顺序反例](../history/system/2026-10-12-concurrency-review.md) 已补，[本轮整组取消与基本故障](../history/system/2026-10-22-shared-thread-fault.md) 已有有限原生证据；另保留 main [原生整组强制终止](../history/system/2026-10-16-shared-group-stop.md) 的模拟证据；正式证明、一般运行时终止、完整交错和弱内存仍开放；[启动／每核／回收语义审查](../history/system/2026-10-13-audit-coverage.md) 仅补源码论证，无新硬件成绩 |
| E02 | 单核同步预算、跨核统一父账本及原类别预留已验；[固定域饱和进展](../history/system/2026-10-12-parallel-saturation.md) 57 个周期通过。[固定嵌套并行转借](../history/system/2026-10-12-parallel-lending.md) 已验；[远端借用者停止](../history/system/2026-10-12-remote-borrower-stop.md) 已验有限标量循环；[捕获后 SVC 竞争](../history/system/2026-10-12-scalar-stop-races.md) 已验；[共享线程组](../history/system/2026-10-12-parallel-threads.md) 保留整组退出后的父/类别消耗；一般作用域、更多终态交错与每核额度包性能对照仍开放 |
| E03 | 本阶段暂缓；schema 3 分解计费/空闲/控制器时间；固定 16 字节同镜像 8 次 A/A 与 8 次新 A/B 冷启动 PASS，比较均 INCONCLUSIVE，未采用优化；50 ms 周期主导，完整载荷/批量/负载和环境观测仍开放，见 [计时与实机结果](../history/system/2026-10-11-audit-protocols.md) |
| E04 | [实际 ASID 换绑](../history/system/2026-10-12-parallel-reuse.md) 已验：18 次模拟、72 个替换域遍历全部接纳核并再次回收；同一最终源码另有首代回收与既有回归；[共享进程回收](../history/system/2026-10-12-parallel-threads.md) 18 次启动、42 次逐核确认及 420 次失效访问通过。任意共享撤权、完整终态并发及板级并行失效/回收仍开放，方案性能对照未运行 |
| E05 | 本阶段暂缓；本次真实 CAS 四 worker 只作为 std 依赖消费者；不代表 Job arena/worker 缓存或目标分配器性能验收，独立 CAS 性能状态见 CAS 项目页 |
| E06 | 本阶段暂缓；Pi 5 1/2/4 核与真实 CAS/UI 满载交互尚未运行；用户确认已有 HDMI 显示器和键盘/鼠标，后续再接线验收 |
| E07 | 真实 Rust/C/C++/Go/Python/Lean/Lake/CAS 主机参考及固定原始接口清单通过；Go 上游 API 检查及七包许可材料来源核验通过，完整语义/传递依赖审计、Linux 程序与设备本地编译/运行/检查仍开放；新增 [Go 配置和所选语义](../history/system/2026-10-12-go-configuration.md)，不计原生 Go 运行或完整语义审计；[Rust 配置与原生切片](../history/system/2026-10-12-native-rust.md) 和 [C++ 配置／切片／独立重建](../history/system/2026-10-12-native-cpp.md) 已验，完整许可／语义闭包仍开放；[引擎配置／熵接口探针](../history/system/2026-10-13-engine-configuration.md) 仅补源审计，未开放目标引擎能力；新增 [Unicode 许可修正与 Lean 实测映射](../history/system/2026-10-13-audit-coverage.md)，完整依赖／语义审计仍未关闭；[Cargo／CPython／Lean 源码契约](../history/system/2026-10-13-upstream-source-contracts.md)新增固定输入和实际测试对应，不授予原生执行或整体审计关闭；[构建链、命令和 I/O 契约](../history/system/2026-10-13-command-io-audits.md)补充精确来源、实际测试选择及独立复核，M07/M14 完整审计与原生执行仍开放 |
| E08 | 仍为独立密钥边界研究提案；本轮未开展、不并入 TLS 验收 |

## 硬件基线

已确认 Pi 5 8GB、27W 电源、主动散热，Waveshare USB TO TTL (D) / FT232RNL，SH1.0 接专用三针 UART、3.3V TTL 档。历史“官方 Debug Probe”已被实际型号澄清取代。网络启动配置已将 EEPROM 更新为 `2026-09-25 / 1accd6659983613cd104973ce2432da14f1a7682`，新日志的 BL31 为 `v2.6-241-g36761b276`；原已验收负载仍绑定旧固件，不由无卡启动测试推定跨版本重验完成。

Mac `10.0.0.3` 的 TFTP 与 Pi `10.0.0.4/8` 的 EEPROM 网络优先启动已完成无卡验证，Raspberry Pi OS Lite 卡保留作维护用途。备用 microSD 已经主机准备、装到 Pi 5，并通过 SDIO 身份及缓存关闭 SD 快照实机验收；64 MiB 授权测试区已初始化为 CASXIS01，原 exFAT 暂存格式不再可用。固定介质身份见 [只读验收](../history/system/2026-10-11-sdio-readonly.md)，卡内最近一次验收的程序/文档状态见 [服务恢复](../history/system/2026-10-11-service-recovery.md)，当前 TFTP 固定映射四核候选及结束 OFF 见 [Pi 5 四核验证](../history/system/2026-10-12-pi5-smp.md)，旧单核候选见 [跨核等待改动回归](../history/system/2026-10-12-parallel-ipc.md)，此前不访问卡的通道矩阵见 [运行时与测量](../history/system/2026-10-11-runtime-foundations.md)；续作仍核对实时状态。操作方法见 [网络启动](../../docs/architecture/pi5-network-boot.md) 和 [LCUS-1 控制](../../docs/architecture/pi5-relay-control.md)，精确记录见 [RP1 实机与介质登记](../history/system/2026-10-11-rp1-netboot.md)。

实机 FDT 的三个 RAM bank 合计 8GiB 减 4MiB 空洞，不推断空洞用途。`system/M04/T05` 完整 RAM 验收制品的可分配/直接映射量为 8,583,925,760 字节；已验 PCIe 链路包为 8,583,901,184 字节；BAR/SYSINFO 包为 8,583,892,992 字节；最新 M05 集成包为 8,583,307,264 字节，各自按精确 ELF/保留区计算。各自的三次启动均验证六个边界页和高地址实际域负载；不是全 DRAM 压测。GPIO/UART 联合候选可分配量为 8,583,159,808 字节且三轮恢复；旧低 128MiB/cache-off/on 结果保留原范围。RP1 EL0 新候选每轮可分配量恢复至 8,583,122,944 字节；固定映射四核已另验；一般并行应用、跨核回收、DMA 与完整性能仍待各自硬件门。

## 证据索引

- [2026-11-01：System 任务边界改写](../history/system/2026-11-01-task-scoping.md)：防扩张规则、六列任务表、纲要与拆分、单一推进队列、状态页与计划原文归档，以及负责人决策项。
- [2026-10-31：casxi-system 实现审计与计划缺口补充](../history/system/2026-10-31-plan-gap-review.md)：17 个代理的只读审计与对抗核查结论、新增 M15–M19 与 V07–V09、任务拆分与依赖修订，以及留给实现仓库的文档漂移清单。
- [2026-10-26：main 既有清单漂移复核修复与 feature-gate 测试错误根因](../history/system/2026-10-26-main-drift-review.md)：kernel-state／unsafe／两份并发复核三项漂移的来历、逐项复核与修复，以及 `test_feature_gate` 错误的根因、背后阻断与三类修复条件（本批不修）。
- [2026-10-26：测试全部改写为 Rust 的取舍与分阶段方案](../history/system/2026-10-26-rust-test-rewrite-plan.md)：103,194 行 Python 工具清点、范围界定、工具 crate 架构、第三方依赖三方案、五个阶段与待决事项；规划记录，未改动 casxi-system。
- [2026-10-26：services 大类的文档与测试迁移（第一批）](../history/system/2026-10-26-services-documentation-batch.md)：九份功能文档、测试类别拆分、套件迁移、源码标注、复核与清单绑定的级联重固定、迁移映射，宿主检查 PASS，PR #7 合入 `841663a`。
- [2026-10-25：Python 运行时批次与文档测试约定的 main 集成](../history/system/2026-10-25-python-runtime-and-conventions-integration.md)：合入前核对、PR #5 与 PR #6 的宿主检查与 Python 全量结果、合并提交回读、冻结检查工作树状态。
- [2026-10-25：casxi-system 文档与测试约定及试点](../history/system/2026-10-25-docs-test-conventions.md)：现状诊断、四项用户决定、英文约定与 `xtask` 检查／文档校验工具、UART 功能文档与 runtime-audit-closure 记录试点、级联重固定与迁移映射，宿主检查 PASS，main 既有漂移列明。
- [2026-10-25：运行时审计与共享线程 main 集成](../history/system/2026-10-25-runtime-checkpoint-integration.md)：双控制器合并、工具资格与封存、实际集成矩阵、未通过门和精确 main 回读。

- [2026-10-23：pip 自签名 TLS 选定测试](../history/system/2026-10-23-pip-self-signed-tls.md)：隔离宿主正反执行、v1 失败与 v2 证书寿命修复、来源归档及尚未验收范围。

- [2026-10-23：对象等待编译闭包与来源身份修复](../history/system/2026-10-23-object-wait-compilation-closure.md)：完整编译输入、冻结证明清单与实际工具／formal 执行边界。

- [2026-10-23：激活 owner 与原始 CPU 准入修复](../history/system/2026-10-23-activation-admission.md)：实际修复前后反例、接收分支验证及仍开放的精化／兼容边界。

- [2026-10-23：线程引用编译闭包修复](../history/system/2026-10-23-reference-compilation-closure.md)：限定 REF 实际重验、保留 OW／feature 拒绝及激活主机诊断边界。

- [2026-10-22：共享线程真实故障实验](../history/system/2026-10-22-shared-thread-fault.md)。

- [共享组激活依赖修复与规格迁移](../history/system/2026-10-17-activation-migration.md)：40 项聚焦、1,064 项 Rust、新候选 52 次 QEMU；旧证明保留，正式精化与工具资格继续开放。

- [GNU libc Linux 层头文件与线程库系统调用处置](../history/system/2026-10-13-glibc-linux-layer-dispositions.md)：128 个 Linux 层头文件五类处置、七个占位文件替换、31 处线程库系统调用站点映射与 9 项待决，759 项测试及归档重算。
- [GNU libc 桩处置](../history/system/2026-10-13-glibc-stub-dispositions.md)：规划 sysdeps 搜索路径、358 桩（355 公开接口）五类处置与族服务对应、复用文件桩依赖、Rust／CPython／POSIX 消费者交叉，独立复核 14 项修正，750／780 项测试及归档重算。
- [Rust 标准库 unix 条件处置](../history/system/2026-10-13-rust-unix-conditions.md)：整 crate 模块树内 69 文件 938 处 cfg 站点与 42 处 `cfg_select!` 的 Casxi 评估、26 处被引用排除与 1 处排空模块的移植映射、12 处默认臂处置、323 个 libc 符号面，独立复核 10 项修正，740／780 项测试及归档重算。
- [CPython 标准库分层分区](../history/system/2026-10-13-python-stdlib-partition.md)：257 行按机械规则绑定来源与套件、五层六 cluster、不动点平台相关列表，两轮独立复核修正，660／662 项测试及归档重算。
- [Go bootstrap 工具链选型](../history/system/2026-10-13-go-bootstrap-selection.md)：go1.24.13 两宿主归档作外部信任根，静态工具与跨归档一致性，723 项测试。
- [GNU libc 原生配置交接](../history/system/2026-10-13-glibc-native-configuration.md)：三元组识别、Hurd 式端口目录、ABI 身份、启动向量、加载器与 NPTL 67 处裸系统调用，359 桩与内核 ABI 头库存，独立复核 14 条修正，729 项测试。
- [Rust 原生目标与标准库配置交接](../history/system/2026-10-13-rust-native-configuration.md)：14 项目标选项、15 处必需移植修改、unwinder 子句与七个测试入口，独立复核修正，722 项测试及四份归档核验。
- [Go 构建模式、原生提供者与 wheel tag 交接](../history/system/2026-10-13-go-provider-tag-handoff.md)：七种模式／cgo 选择、单一 unwind／atomic 域、原生 tag 顺序与 `abi3t` 排除，152 项测试及真实来源核验。
- [LLVM、CPython 与 CApath 配置交接](../history/system/2026-10-13-runtime-configuration-handoff.md)：所选构建／ABI／生成与生命周期责任、119 项测试及真实来源核验。
- [Texinfo 测试提供库与审阅边界](../history/system/2026-10-13-texinfo-audit-scope.md)：六个提供库、平台范围校准、372 项测试与真实离线解析刷新。
- [宿主 DBM 提供库与原生 C 参数](../history/system/2026-10-13-host-dbm-compiler-flags.md)：有限审计范围、提供库／编译接口交接、617 项测试及尚余依赖。
- [宿主配置、Lean 编译器选择与平台 CA 数据](../history/system/2026-10-13-tool-selection-ca-data.md)：三项集成边界、607 项测试、可重复 CA 数据及完整未运行范围。

- [启动工具来源、提供库选择与扩展验收契约](../history/system/2026-10-13-provider-selection-fixture.md)：GCC seed 消费绑定、Lean bundled 配置和 SQLite 原生夹具，569 项专项检查与明确的未运行范围。

- [审计粒度与后续验收边界](../history/system/2026-10-13-audit-convergence.md)：有限交付、平台边界审阅、提供者责任拆分与七处重复残余修正。

- [随机数、函数工具与编译目标审计](../history/system/2026-10-13-entropy-callables-target-audits.md)：getrandom、functools 和 cc 的局部对应、完整回归及 T00／后续实现责任校准。

- [形式化验证停止点与本地准入迁移](../history/system/2026-10-12-formal-validation-stop-point.md)：费用取消、本地目标超时、部分证据、scope metadata 实现与当前执行边界。

- [Lean 主线与功能证明流程落地](../history/system/2026-10-11-proof-development.md)：V06、真实等待提案、REF required 接入、状态组合和本地准入的证据与未验边界。
- [Option unwrap 工具修复与原生产模块证明](../history/system/2026-10-11-aeneas-unwrap-repair.md)：窄补丁/回归、实际七项契约、统一负例复核与后续工程边界。

- [Lean/Aeneas 失败根因复核](../history/system/2026-10-11-aeneas-failure-diagnosis.md)：原源码 as_mut 配置修复、unwrap 实现缺口、局部定理与选型范围修正。
- [实际模块双工具对照与后端选型](../history/system/2026-10-11-formal-backend-comparison.md)：实际泛型线程引用操作、Verus 完整契约/四类源码负例、Aeneas 提取阻碍、V05 及分层可信边界。

- [内核形式化主线与首阶段门](../history/system/2026-10-11-kernel-formal-baseline.md)：system/V00–V04、实际 wait core、工具/硬件可信边界、本地证明门及真实对象提取探测。

- [信号、构建钩子与测试提供库审计](../history/system/2026-10-13-signal-hook-provider-audits.md)：独立测试图、信号语义、完整 hook 提供者、pkg-config 与已加载审计工具绑定。

- [复制协议与原生提供库审计](../history/system/2026-10-13-copy-native-provider-audits.md)：临时文件、复制／类型协议、zstd-sys 稳定绑定和 extras 来源对应。

- [依赖配置、所有权与测试来源审计](../history/system/2026-10-13-provider-ownership-audits.md)：构建辅助测试图、弱引用、zstd-safe 和复制语料的精确对应与开放边界。

- [构建令牌、基础模块与压缩封装审计](../history/system/2026-10-13-foundation-provider-audits.md)：jobserver、CPython 五基础模块、Flit 来源及 zstd wrapper 的固定语义／测试绑定，保留完整审计缺口。

- [生产依赖图、构建前端与提供库审计](../history/system/2026-10-13-provider-frontend-audits.md)：完整所选 Cargo 图、Python build 前端、CaDiCaL 与 codec，对应剩余门和最终提交绑定。

- [上游源码与测试契约](../history/system/2026-10-13-upstream-source-contracts.md)：正式 Cargo 工具、完整 CPython 首组模块及 Lean cache／FFI／共享状态审查，保留剩余门和合并顺序。

- [线程、策略与归档语义审计](../history/system/2026-10-13-thread-policy-archive-audits.md)：完整串行消费者、安全元数据与全部库存站点归属、Lake 六组语义及 stage0 激活配置边界。
- [启动资源、串行控制器与引擎审计](../history/system/2026-10-13-boot-serial-engine-audits.md)：FDT／服务／等待／IPC 完整核心、URI／工具链语义、stage0 六归档及剩余审计边界。
- [运行时许可、引擎测试与并发语义审查](../history/system/2026-10-13-audit-coverage.md)：Unicode notice 修正、实际 Lean 测试及十项有条件并发论证，三项审计与合并门保持开放。
- [有条件并发审查与 GIC 顺序反例](../history/system/2026-10-12-concurrency-review.md)：所选发布、事务、停止和唤醒论证；主机验证与未覆盖前提。
- [Pi 5 固定映射四核启动](../history/system/2026-10-12-pi5-smp.md)：EL1/EL2 平台绑定、61 次模拟、三次实际四核冷启动及串口轮询修正。
- [原生线程创建与退出等待](../history/system/2026-10-12-thread-api.md)：单核标量三线程、存活进程权限与创建计费，最终 17 次模拟；清理超时及同条件重跑保留。
- [共享页表双线程与整组回收](../history/system/2026-10-12-thread-groups.md)：实际 EL0、独立栈／TLS／FP、保留父预算、失效重试及最终 16 次模拟。

- [同进程新增线程的原子准入](../history/system/2026-10-12-thread-admission.md)：拒绝回滚、准确身份／预算绑定、进程资源保留及五次既有模拟回归。

- [Python／Lean 系统接口与测试对应](../history/system/2026-10-12-engine-contracts.md)：17 项固定源码要求、测试前置／禁用／缺口及运行时所有权。

- [ASID 换绑与替换域执行](../history/system/2026-10-12-parallel-reuse.md)：新租约／物理页、全部接纳核实际运行、累计预算与再次回收。

- [普通额度饱和后的预留任务进展](../history/system/2026-10-12-parallel-saturation.md)：19 次饱和启动、57 个有效周期及回归，共 36 次模拟。
- [跨核类别与线程 CPU 预留](../history/system/2026-10-12-parallel-reservations.md)：共同周期、原类别计费、超支保留与最终 25 次模拟。
- [可复用跨核停止邮箱](../history/system/2026-10-12-reusable-stops.md)：同线程反复暂停／恢复／取消、迟到确认拒绝及最终 25 次模拟。

- [固定域跨核标量 IPC 与等待](../history/system/2026-10-12-parallel-ipc.md)：真实完成交接、取消／旧回复、33 次模拟与三次 CPU0 冷启动。

- [原生 C++ 初始线程标准库](../history/system/2026-10-12-native-cpp.md)：容器／析构、独立 sysroot 重建、失败诊断和五次 Pi 5 冷启动。

- [共用原生启动与内存授权](../history/system/2026-10-12-native-admission.md)：参数页失败回滚、授权堆、真实文件客户端和四次 Pi 5 冷启动。

- [授权文件描述符与 RPC 完成状态](../history/system/2026-10-12-file-adapter.md)：独立 EL0 文件消费者、丢包边界、恢复回归及 Pi 5 六轮文件验收。

- [运行中跨核取消](../history/system/2026-10-12-remote-cancellation.md)：实际 SGI 停止、CPU/预算保留与后续线程拒绝旧请求。

- [跨核工作通知](../history/system/2026-10-12-work-notifications.md)：持久标记、空闲唤醒、真实定时与工作通知区分。

- [固定域跨核分派](../history/system/2026-10-12-parallel-dispatch.md)：拥有型执行包、迁移、父预算结算与六次 CPU0 回归。

- [GIC 本核接口与共享路由权限](../history/system/2026-10-11-gic-authorities.md)：本核关闭、不可跨核传递权限及六次 CPU0 回归。

- [完整内核固定映射多核启动](../history/system/2026-10-12-integrated-smp.md)：持续入口、独立本核计时、失败保留与 CPU0 硬件回归。

- [字节级堆、初始 C 标准库与可复现 sysroot](../history/system/2026-10-11-native-libc.md)：上游分配器、TLS errno、ELF 边界、142 文件重建一致和三次 Pi 5 冷启动；完整标准库/SMP 边界保留。

- [持续内核每核执行与故障状态](../history/system/2026-10-11-local-execution-state.md)：本核固定记录、精确异常恢复和三次 Pi 5 单核回归。
- [每核 EL0 返回与实机回归](../history/system/2026-10-11-cpu-continuations.md)：共用 Header、固定多核完整上下文和三次 Pi 5 单核回归。
- [有界共享元数据事务验证](../history/system/2026-10-11-metadata-transactions.md)：单次事务、IRQ 恢复、独占 Controller 与后续每核状态边界。
- [固定映射多核启动验证](../history/system/2026-10-11-smp-startup.md)：M08/T01 独立探针、36 次 QEMU 与持续内核/实机边界。
- [原生 CRT、静态 TLS 与 C 程序实机验证](../history/system/2026-10-11-native-crt.md)：M07/T01 初始线程子范围、固定抢占覆盖、保留失败及后续堆/sysroot 边界。

- [接口清单与并发协议](../history/system/2026-10-11-audit-protocols.md)：来源/测试/依赖输入、unsafe 义务和未接入目标的跨核协议。

- [Go 标准库目标、依赖参考与原生启动数据](../history/system/2026-10-11-go-startup.md)：固定上游输入、Go 主机消费者及未接入的 CRT 数据契约。

- [运行时依赖、并发契约与通道测量](../history/system/2026-10-11-runtime-foundations.md)：E07 真实主机消费者、M08/T00 契约与 E03 测量入口。

- [服务更新与关机恢复联合验收](../history/system/2026-10-11-service-recovery.md)：T05 与 M06 既定范围结案、五处实机断电及正常关机。
- [持久文件与块服务联合验收](../history/system/2026-10-11-persistent-files.md)：T04 有界范围结案及 T05 入口。

| 主题 | 保留记录 |
| --- | --- |
| 固定 Go 配置闭包、系统语义与测试来源绑定 | [Go 配置审计](../history/system/2026-10-12-go-configuration.md) |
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

- [授权私有页面与 C 程序堆验证](../history/system/2026-10-11-private-pages.md)：Memory 权限、保留记账、九次模拟/三次实机及上游分配器边界。
