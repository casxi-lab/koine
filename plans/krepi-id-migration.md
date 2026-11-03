# krepi 旧编号对照

2026-11-03（America/Los_Angeles），负责人决定把 System 重新立项为 krepi（[ADR-0017](../docs/decisions/0017-krepi-refoundation.md)，过程见 [重新立项记录](../progress/history/krepi/2026-11-03-refoundation.md)）。本页列出冻结的 System 编号在 krepi 中的去向：每个旧里程碑（已结案的 system/M00–M03 合为一行）、每个旧任务行和每项旧待决定事项各占一行。编号规则见 [krepi 交付计划](krepi.md)，0.1 阶段的任务见 [0.1 阶段计划](krepi-0.1.md)，后续阶段的条目见 [目标全集](krepi-target-scope.md)。

本页只维护对应关系，不维护状态。krepi 任务的状态只看 [0.1 阶段状态](../progress/projects/krepi-0.1.md)；旧任务的状态、判据勾选与证据只看 [System 状态归档](../progress/archive/system.md)。

## 说明

- **冻结的内容。** System 计划的 31 个里程碑（已结案的 system/M00–M03，以及 system/M04–M20、system/V00–V09 共 27 个）和 226 个任务行整体冻结。计划与状态页已移到 [System 计划归档](archive/system.md) 与 [System 状态归档](../progress/archive/system.md)，不再新增或修改任务定义。旧仓库 `erthoaers/casxi-system` 按 ADR-0017 决策 2 冻结在 main@ec8305c（注释标签 `legacy/2026-11-03`，执行情况见 [krepi/0.1/F00/T00 关闭记录](../progress/history/krepi/2026-11-03-f00-t00-close.md)）；krepi 只从这一提交搬运代码，每次搬运附移植记录。
- **旧编号继续有效，不再分配。** 旧编号只用于引用历史。历史记录、提交、制品路径与原有的 PASS、QUALIFIED、FAILED、NOT RUN 结论原样保留；重新立项不撤销旧结论，也不产生新成绩。旧编号冻结为历史别名，不分配给任何新工作；krepi 的编号同样不复用。
- **旧证据不转入 krepi。** 旧树的收据与证明只说明旧树。承接旧任务的 krepi 任务按自身判据重新取得结果，旧任务已勾选的判据与 QUALIFIED 证据不计入 krepi 任务。
- **按日期读旧记录。** 2026-10-31 之前的记录中，system/M15–M19 指后来改为 system/V00–V04 的形式化范围，先按 [编号与范围迁移](id-migration.md#2026-10-31-计划缺口补充) 换算，再查本页。2026-11-03 之前的记录中的 system/… 编号，一律按本页对应到 krepi 编号或目标全集条目。
- **CAS 不在本页。** CAS 的编号（cas/0.5/…）与 [CAS 迁移表](cas-id-migration.md) 不受影响；CAS 迁入 kalyx 之前，编号与计划不变。

去向有四种写法：

| 去向 | 含义 |
| --- | --- |
| 结案，证据保留 | 冻结时已 COMPLETE。结论与证据链接留在归档；相关代码与测试可以作为搬运来源 |
| 并入 krepi/0.1/… | 范围由该 0.1 任务承接，以 krepi 任务行为准；只承接一部分时，说明列写明承接的部分与其余部分的去向。0.1 任务行没有写明承接的，依据见目标全集的 [0.1 承接的旧任务](krepi-target-scope.md#01-承接的旧任务) |
| 目标全集 0.x「条目」 | 属于 0.2–0.5 阶段的工作，登记在目标全集该阶段的同名条目；阶段开始时按 [实例化规则](krepi.md#目标全集与里程碑实例化) 建立里程碑与任务。名称以“证明：”开头的是形式化验证条目 |
| 取消 | 随重新立项取消，原因写在说明列 |

旧状态取自冻结时的 System 状态归档；未列入状态页的任务按归档页的规则为 PLANNED / NOT RUN。

## 里程碑对照

每行给出冻结时的状态与该里程碑任务的去向，任务逐项见 [任务对照](#任务对照)。

| 旧 ID | 名称 | 旧状态 | 去向 |
| --- | --- | --- | --- |
| system/M00–M03 | QEMU 启动基线；单调时钟与协作循环；中断与异常返回；内存与分配基础 | COMPLETE / PASS（system/M01 为 COMPLETE / QUALIFIED） | 结案，证据保留；没有任务行；system/M01 原宿主时间派生模式的 FAILED 记录保留 |
| system/M04 | Pi 5 单核内核与基础 BSP | IN PROGRESS / QUALIFIED | T00–T06 结案；T07 并入 krepi/0.1/F02/T02 |
| system/M05 | 用户态与微内核机制 | COMPLETE / QUALIFIED | 全部任务（T00–T11）结案，证据保留；legacy 主机测试作为 krepi/0.1/F03 的测试向量 |
| system/M06 | EL0 基础服务与恢复 | COMPLETE / QUALIFIED | 全部任务（T00–T05）结案，证据保留；服务逻辑是 krepi/0.1/F04/T01 的搬运来源 |
| system/M07 | 用户态标准库与原生应用 | IN PROGRESS / QUALIFIED | T01、T05 并入 krepi/0.1/F05/T00；T02 并入 krepi/0.1/F05/T01；T04 进目标全集 0.2「R04 交互闭环」；T07 进目标全集 0.2「线程化运行时、熵与挂钟」；T03、T06、T09、T12–T15 进目标全集 0.4「完整 C++、Go 与上游门」；T08、T10、T11 进目标全集 0.4「glibc 与动态装载」；T00 取消 |
| system/M08 | 多核系统与并行作业 | IN PROGRESS / QUALIFIED | T00 结案；T01–T04、T07、T08 进目标全集 0.2「SMP 内核与合并镜像」；T05 进目标全集 0.2「并行作业，Python 与 Lean 首样例」；T06、T09 进目标全集 0.3「多核收益与满载交互」 |
| system/M09 | 文档、作业与 GUI 桥接 | PLANNED / NOT RUN | T01 并入 krepi/0.1/F06/T00；T04 并入 krepi/0.1/F06/T01；T00、T02、T03、T05、T06、T08、T09 进目标全集 0.2「文档与 GUI 桥接」；T07 进目标全集 0.2「R04 交互闭环」 |
| system/M10 | POSIX/GNU、shell 与 Linux 兼容 | PLANNED / NOT RUN | T05 并入 krepi/0.1/F01/T02；T00、T03、T06 进目标全集 0.4「原生 POSIX/GNU」；T01、T04 进目标全集 0.4「终端、shell 与本机工具链」；T02、T07、T08 进目标全集 0.5「Linux 兼容」 |
| system/M11 | 动态装载与插件 | PLANNED / NOT RUN | T00、T01 进目标全集 0.4「glibc 与动态装载」 |
| system/M12 | 网络与 TLS | PLANNED / NOT RUN | T00–T06 进目标全集 0.4「网络与 TLS」 |
| system/M13 | 桌面应用框架 | PLANNED / NOT RUN | T00–T04 进目标全集 0.5「桌面框架」 |
| system/M14 | Python、Lean 与运行时联合验收 | IN PROGRESS / QUALIFIED | T01、T02、T08、T10 进目标全集 0.2「并行作业，Python 与 Lean 首样例」；T14 进目标全集 0.3「质量与性能」；T15 进目标全集 0.3「整机验收」；T03、T11–T13 进目标全集 0.4「完整 CPython 生态」；T04、T05 进目标全集 0.4「Lean 与形式化工作台」；T06 进目标全集 0.4「平台 ABI/SDK v1 稳定契约」；T07 进目标全集 0.5「1.0 联合验收与整机流程」；T09 进目标全集 0.5「Linux 兼容」；T00 取消 |
| system/M15 | 通用内核机制与常驻系统 | PLANNED / NOT RUN | T00 并入 krepi/0.1/F04/T01；T01 并入 krepi/0.1/F03/T00；T03 并入 krepi/0.1/F04/T03；T05、T06 并入 krepi/0.1/F04/T04；T08 并入 krepi/0.1/F04/T00；T09 并入 krepi/0.1/F04/T02；T10 并入 krepi/0.1/F03/T01；T02、T04、T11、T12 进目标全集 0.2「线程、等待、上调与用户拷贝」；T13 进目标全集 0.2「SMP 内核与合并镜像」；T07 进目标全集 0.3「存储栈」 |
| system/M16 | Pi 5 设备平台与 DMA | PLANNED / NOT RUN | T00、T01、T03、T04、T07、T09 进目标全集 0.2「设备权限、输入与显示」；T02 进目标全集 0.2「SMP 内核与合并镜像」；T05 进目标全集 0.2「线程化运行时、熵与挂钟」；T06、T08、T11、T12 进目标全集 0.3「电源、热与生命周期设备」；T10 进目标全集 0.3「存储栈」 |
| system/M17 | 工程质量门与验证基建 | PLANNED / NOT RUN | T00 并入 krepi/0.1/F00/T02；T02 并入 krepi/0.1/F00/T04；T03、T07 并入 krepi/0.1/F00/T01；T06 并入 krepi/0.1/F00/T05；T08 并入 krepi/0.1/F04/T04；T01 进目标全集 0.2「SMP 内核与合并镜像」；T04、T09–T11 进目标全集 0.3「质量与性能」；T05 进目标全集 0.3「多核收益与满载交互」 |
| system/M18 | 持久化、包与更新安全 | PLANNED / NOT RUN | T01 并入 krepi/0.1/F01/T00；T00 进目标全集 0.3「存储栈」；T02–T04 进目标全集 0.3「安全生命周期」 |
| system/M19 | 主机集成、交换与采集 | PLANNED / NOT RUN | T00 进目标全集 0.2「R04 交互闭环」；T01 进目标全集 0.5「电脑伴侣与交换」；T02 进目标全集 0.5「采集、外设控制与小组件」；T03 进目标全集 0.5「学习活动」 |
| system/M20 | 测试体系 Rust 化 | IN PROGRESS / QUALIFIED | T00–T04 结案；T05–T08 取消；T04 于 2026-11-03 关闭 |
| system/V00 | 形式化工程与对象生命周期 | IN PROGRESS / QUALIFIED | T00、T01、T03 结案；T02 并入 krepi/0.1/V00/T00；T04 并入 krepi/0.1/V00/T02；T05、T27 并入 krepi/0.1/V00/T01；T28–T30 进目标全集 0.2「证明：对象生命周期、等待与顺序组合」 |
| system/V01 | 权限、IPC 与预算顺序精化 | PLANNED / NOT RUN | T00–T03 并入 krepi/0.1/V00/T02；T04–T08 进目标全集 0.2「证明：对象生命周期、等待与顺序组合」 |
| system/V02 | 内存、架构与系统安全 | PLANNED / NOT RUN | T05、T13 并入 krepi/0.1/V00/T03；T02、T07、T10–T12 进目标全集 0.2「证明：上下文、用户拷贝与私有 VM」；T00、T01、T03、T04、T06、T08、T09、T14、T15 进目标全集 0.3「证明：内存、页表、设备与 DMA」 |
| system/V03 | SMP 并发与跨核回收 | IN PROGRESS / QUALIFIED | T00–T03、T06 进目标全集 0.2「证明：SMP 原语与并发后端」；T04、T05、T07 进目标全集 0.3「证明：SMP 组合与进展」 |
| system/V04 | 二进制对应与发布证明边界 | IN PROGRESS / QUALIFIED | T00 结案；T04 并入 krepi/0.1/V00/T04；T01–T03、T05、T06 进目标全集 0.3「证明：二进制对应与发布声明」 |
| system/V05 | Rust 验证后端资格与状态连接 | COMPLETE / PASS | 全部任务（T00–T02）结案，证据保留；PASS 只对历史候选成立 |
| system/V06 | 功能证明准入与开发流程 | COMPLETE / PASS | 全部任务（T00–T03）结案，证据保留 |
| system/V07 | 主线证明门恢复与工具再资格 | PLANNED / NOT RUN | T00、T02 并入 krepi/0.1/V00/T00；T01 并入 krepi/0.1/V00/T01；T03、T05 并入 krepi/0.1/V00/T05；T04 进目标全集 0.2「证明门的预算、复用与进展登记」 |
| system/V08 | 并发与 AArch64 系统语义后端资格 | PLANNED / NOT RUN | T00、T01 进目标全集 0.2「证明：SMP 原语与并发后端」 |
| system/V09 | 时间界与进展 | PLANNED / NOT RUN | T00 进目标全集 0.2「证明门的预算、复用与进展登记」；T01、T02 进目标全集 0.3「证明：SMP 组合与进展」 |

## 任务对照

下表由脚本从 System 计划归档的任务表生成，共 226 行，每个任务 ID 恰好出现一次。说明列先写原任务的交付物；有处置说明时写在交付物之后的句子里。

| 去向 | 任务数 |
| --- | --- |
| 结案，证据保留 | 42 |
| 并入 krepi/0.1 | 38 |
| 目标全集 0.2 | 58 |
| 目标全集 0.3 | 38 |
| 目标全集 0.4 | 31 |
| 目标全集 0.5 | 13 |
| 取消 | 6 |
| 合计 | 226 |

| Task ID | 旧状态 | 去向 | 说明 |
| --- | --- | --- | --- |
| system/M04/T00 | COMPLETE / PASS | 结案，证据保留 | 最小启动与 UART |
| system/M04/T01 | COMPLETE / PASS | 结案，证据保留 | EL1 入口与 FDT |
| system/M04/T02 | COMPLETE / PASS | 结案，证据保留 | GIC、物理定时 IRQ 与异常返回 |
| system/M04/T03 | COMPLETE / PASS | 结案，证据保留 | MMU 与有界分配探针 |
| system/M04/T04 | COMPLETE / PASS | 结案，证据保留 | 完整内核物理目标 |
| system/M04/T05 | COMPLETE / PASS | 结案，证据保留 | 完整 RAM 与缓存契约 |
| system/M04/T06 | COMPLETE / PASS | 结案，证据保留 | PCIe/RP1 与最小 GPIO |
| system/M04/T07 | PLANNED / NOT RUN | 并入 krepi/0.1/F02/T02 | Pi 5 板级诊断收据（故障符号化、勘误表、10 次冷启动）与板级说明（`hardware-platform.md` 一节）。在 krepi 镜像上经 HIL 重新取得 |
| system/M05/T00 | COMPLETE / PASS | 结案，证据保留 | 契约、诊断与持久资源 |
| system/M05/T01 | COMPLETE / PASS | 结案，证据保留 | 地址空间与用户入口 |
| system/M05/T02 | COMPLETE / PASS | 结案，证据保留 | 完整上下文 |
| system/M05/T03 | COMPLETE / PASS | 结案，证据保留 | 调度与生命周期 |
| system/M05/T04 | COMPLETE / PASS | 结案，证据保留 | Thread/Endpoint 权限与有界 IPC |
| system/M05/T05 | COMPLETE / PASS | 结案，证据保留 | 通知与可靠等待 |
| system/M05/T06 | COMPLETE / PASS | 结案，证据保留 | 消息转授与撤权回滚 |
| system/M05/T07 | COMPLETE / PASS | 结案，证据保留 | 共享缓冲与有界队列 |
| system/M05/T08 | COMPLETE / PASS | 结案，证据保留 | 同步预算转借与优先级传播 |
| system/M05/T09 | COMPLETE / PASS | 结案，证据保留 | EL0 root 与静态装载 |
| system/M05/T10 | COMPLETE / PASS | 结案，证据保留 | 首个 EL0 设备授权样例 |
| system/M05/T11 | COMPLETE / PASS | 结案，证据保留 | 隔离回归与测量入口 |
| system/M06/T00 | COMPLETE / PASS | 结案，证据保留 | 服务拓扑与恢复 |
| system/M06/T01 | COMPLETE / PASS | 结案，证据保留 | EL0 文件服务 |
| system/M06/T02 | COMPLETE / PASS | 结案，证据保留 | 标准流、时间与随机 |
| system/M06/T03 | COMPLETE / PASS | 结案，证据保留 | Pi 5 普通驱动交接 |
| system/M06/T04 | COMPLETE / PASS | 结案，证据保留 | 持久存储与掉电恢复 |
| system/M06/T05 | COMPLETE / PASS | 结案，证据保留 | 更新与系统恢复 |
| system/M07/T00 | BLOCKED / QUALIFIED | 取消 | M07 工具链审计登记簿 v1（单一机器可读文件）及分派表，由既有审计记录机械汇总。审计登记任务随重新立项取消（ADR-0017 决策 7）；既有审计记录留在旧树，实现任务开工时按需查阅，只产出 KNOWN、HANDOFF、UNKNOWN 记录 |
| system/M07/T01 | BLOCKED / QUALIFIED | 并入 krepi/0.1/F05/T00 | 经 system/M15/T00 常驻 root 装载普通静态 ELF 的应用入口，及按固定版本可重建的 SDK 包。旧树证据保留在归档，不作为 krepi 的证据 |
| system/M07/T02 | BLOCKED / QUALIFIED | 并入 krepi/0.1/F05/T01 | 既有 Rust/C/C++ 标准库切片程序经 system/M07/T01 入口在 QEMU 与 Pi 5 的运行记录。旧树证据保留在归档，不作为 krepi 的证据 |
| system/M07/T03 | PLANNED / NOT RUN | 目标全集 0.4「完整 C++、Go 与上游门」 | Rust/C/C++ 冻结上游测试清单及 FFI/OOM/权限/故障/重复回收用例的汇总通过报告，不含新实现 |
| system/M07/T04 | PLANNED / NOT RUN | 目标全集 0.2「R04 交互闭环」 | 固定提交的普通 Rust std CAS/UI 在 QEMU 与 Pi 5 的冻结场景运行记录 |
| system/M07/T05 | BLOCKED / NOT RUN | 并入 krepi/0.1/F05/T00 | 初始 sysroot 配置清单（单文件）：CRT、静态入口、初始 newlib、aarch64-casxi-initial 与 C/C++/Rust 构建链。由 krepi/0.1/F05/T00 D1 的 SDK 清单冻结承接；暂停随 ADR-0017 决策 7 取消 |
| system/M07/T06 | PLANNED / NOT RUN | 目标全集 0.4「完整 C++、Go 与上游门」 | GOOS=casxi/GOARCH=arm64 首个配置（CGO_ENABLED=0）的 Go 端口，及冻结样例在 QEMU 与 Pi 5 的运行记录 |
| system/M07/T07 | PLANNED / NOT RUN | 目标全集 0.2「线程化运行时、熵与挂钟」 | 初始 newlib sysroot 上的 pthread 库与 Rust/C++ 线程后端，及冻结测试清单的运行记录。建在 newlib 上还是直接做静态 glibc 待 OD-K04 |
| system/M07/T08 | PLANNED / NOT RUN | 目标全集 0.4「glibc 与动态装载」 | 按冻结配置构建的静态 glibc sysroot：Casxi sysdeps、NPTL 与静态 TLS |
| system/M07/T09 | PLANNED / NOT RUN | 目标全集 0.4「完整 C++、Go 与上游门」 | 含 libunwind/libc++abi 异常、RTTI 与 iostream/文件流 I/O 的 C++ sysroot 及冻结测试子集记录 |
| system/M07/T10 | PLANNED / NOT RUN | 目标全集 0.4「glibc 与动态装载」 | glibc rtld 的静态与动态 TLS 基础：新线程上 general/local-dynamic 与 TLSDESC 的分配与回收 |
| system/M07/T11 | PLANNED / NOT RUN | 目标全集 0.4「glibc 与动态装载」 | newlib 与 glibc 并存与选择规则（一页文档）及构建选择开关 |
| system/M07/T12 | PLANNED / NOT RUN | 目标全集 0.4「完整 C++、Go 与上游门」 | Go 运行时扩展：G/M/P、GC、栈增长与异步抢占，经统一熵与挂钟接口接入 |
| system/M07/T13 | PLANNED / NOT RUN | 目标全集 0.4「完整 C++、Go 与上游门」 | Go netpoll 与 cgo：net 包与 cgo 可用的 Go 端口 |
| system/M07/T14 | PLANNED / NOT RUN | 目标全集 0.4「完整 C++、Go 与上游门」 | Go 标准库冻结包测试清单的汇总通过报告，不含新实现 |
| system/M07/T15 | PLANNED / NOT RUN | 目标全集 0.4「完整 C++、Go 与上游门」 | 冻结名单第三方源码项目的 Casxi 移植与选定自带测试记录 |
| system/M08/T00 | COMPLETE / PASS | 结案，证据保留 | 状态与同步契约 |
| system/M08/T01 | BLOCKED / QUALIFIED | 目标全集 0.2「SMP 内核与合并镜像」 | 固定映射 SMP profile 在 QEMU 1/2/4 vCPU 上的次核启动关闭收据（当前 main 精确候选）。固定映射与固定 profile 的历史收据保留在归档，不作为 krepi 的证据 |
| system/M08/T02 | BLOCKED / QUALIFIED | 目标全集 0.2「SMP 内核与合并镜像」 | 固定共享地址空间 SMP profile 的跨核分派/迁移/IPI/唤醒与累计总账：冻结矩阵文件与关闭收据。固定映射与固定 profile 的历史收据保留在归档，不作为 krepi 的证据 |
| system/M08/T03 | BLOCKED / QUALIFIED | 目标全集 0.2「SMP 内核与合并镜像」 | 固定 profile 下跨核失效确认与安全回收：冻结回收矩阵文件与关闭收据。固定映射与固定 profile 的历史收据保留在归档，不作为 krepi 的证据 |
| system/M08/T04 | BLOCKED / QUALIFIED | 目标全集 0.2「SMP 内核与合并镜像」 | Pi 5 四核精确镜像上 T02/T03 矩阵标注行与固定映射检查的三次冷启动收据。固定映射与固定 profile 的历史收据保留在归档，不作为 krepi 的证据 |
| system/M08/T05 | PLANNED / NOT RUN | 目标全集 0.2「并行作业，Python 与 Lean 首样例」 | 一个具名可拆分作业类型在 1/2/4 个 worker 下的有界并行 Job 服务 |
| system/M08/T06 | PLANNED / NOT RUN | 目标全集 0.3「多核收益与满载交互」 | Pi 5 固定工作量 1/2/4 核的无界面收益测量报告，按预注册阈值判 PASS 或 FAILED |
| system/M08/T07 | PLANNED / NOT RUN | 目标全集 0.2「SMP 内核与合并镜像」 | 不依赖 UI/CAS 的合成 EL0 多核负载，QEMU 1/2/4 核与 Pi 5 四核收据。跨核行为按机制分别验收 |
| system/M08/T08 | PLANNED / NOT RUN | 目标全集 0.2「SMP 内核与合并镜像」 | Transaction、Publication、停止邮箱 3 个 litmus 在 Pi 5 四核上的结果计数表 |
| system/M08/T09 | PLANNED / NOT RUN | 目标全集 0.3「多核收益与满载交互」 | Pi 5 四核满载下真实 GUI 输入→呈现与取消→终态的 p50/p95/p99/max 时延报告 |
| system/M09/T00 | PLANNED / NOT RUN | 目标全集 0.2「文档与 GUI 桥接」 | 文档服务 v0：主机与设备共用源码、不做 I/O 的 Rust 文档模型库，EL0 文档服务与 doc-format v0 规格 |
| system/M09/T01 | PLANNED / NOT RUN | 并入 krepi/0.1/F06/T00 | Job 服务 v0：EL0 Job 服务、Rust SDK 与 worker 接口表（Rust 与 C 头文件） |
| system/M09/T02 | PLANNED / NOT RUN | 目标全集 0.2「文档与 GUI 桥接」 | 离屏 surface 服务与位图/字形资源上传接口及 SDK（EL0） |
| system/M09/T03 | PLANNED / NOT RUN | 目标全集 0.2「文档与 GUI 桥接」 | QEMU 协议闭环：EL0 离屏或串口客户完成文件→文档→Job→结果→离屏视图→保存→重开 |
| system/M09/T04 | PLANNED / NOT RUN | 并入 krepi/0.1/F06/T01 | R03 System 侧收据：锁定 casxi-cas 提交的 EL0 串口 CAS 程序经 Job 服务在主机、QEMU、Pi 5 逐项比对。kalyx 迁移前 CAS 提交取自 `erthoaers/casxi-cas`（OD-K06） |
| system/M09/T05 | PLANNED / NOT RUN | 目标全集 0.2「文档与 GUI 桥接」 | 静态应用登记 v0：描述格式与解析器、服务名册与 epoch、生命周期处置表与默认放行的统一策略检查点 |
| system/M09/T06 | PLANNED / NOT RUN | 目标全集 0.2「文档与 GUI 桥接」 | 设备接入适配层：把 system/M16/T03、system/M16/T04 的驱动接到 surface、焦点与输入流 |
| system/M09/T07 | PLANNED / NOT RUN | 目标全集 0.2「R04 交互闭环」 | 真实 UI 与设备闭环（R04 System 侧）：casxi-ui 固定提交在 Pi 5 开发显示与登记型号 USB 键盘上的收据。UI 仓库以 kosmo 建立（ADR-0017 决策 3） |
| system/M09/T08 | PLANNED / NOT RUN | 目标全集 0.2「文档与 GUI 桥接」 | 焦点代次、固定语义命令集、系统剪贴板与视图生命周期协议及 SDK（EL0） |
| system/M09/T09 | PLANNED / NOT RUN | 目标全集 0.2「文档与 GUI 桥接」 | IF-12 类型化共享值模式与受控重算：版本化值编码、循环依赖诊断与供撤销使用的提交历史 |
| system/M10/T00 | PLANNED / NOT RUN | 目标全集 0.4「原生 POSIX/GNU」 | 进程、线程与信号语义：T05 清单 process 与 signal 族经 glibc Casxi sysdeps 与受权 EL0 进程服务实现。其中 COW 与 fork 的内核前提在 0.2「内存对象 v2」，共享与 PI futex 在 0.2「线程、等待、上调与用户拷贝」 |
| system/M10/T01 | PLANNED / NOT RUN | 目标全集 0.4「终端、shell 与本机工具链」 | PTY/termios 服务、T05 选定的 shell 与基础工具名单在 Casxi 上交互运行 |
| system/M10/T02 | PLANNED / NOT RUN | 目标全集 0.5「Linux 兼容」 | Linux ABI 入口与 T05 清单 linux-abi 族 syscall，用清单列出的未修改静态 AArch64 程序集验证 |
| system/M10/T03 | PLANNED / NOT RUN | 目标全集 0.4「原生 POSIX/GNU」 | POSIX/GNU/Linux 兼容矩阵汇总门：在 T05 冻结清单上复跑选定测试并产出矩阵报告，不做实现。Linux 部分在 0.5「Linux 兼容」 |
| system/M10/T04 | PLANNED / NOT RUN | 目标全集 0.4「终端、shell 与本机工具链」 | 设备本机编译工具链：单一选定工具链的交叉构建产物装在持久卷上，在 Casxi 上编译、链接并运行固定样例 |
| system/M10/T05 | BLOCKED / NOT RUN | 并入 krepi/0.1/F01/T02 | POSIX/GNU/Linux 基线选型提案与机器可读冻结清单（casxi-build），清单经负责人批准。暂停随 ADR-0017 决策 7 取消 |
| system/M10/T06 | PLANNED / NOT RUN | 目标全集 0.4「原生 POSIX/GNU」 | 文件、内存映射、locale 与时间语义：T05 清单 fs 与 locale-time 族映射到 system/M06/T01 文件服务与 glibc。MAP_SHARED 与文件映射的内核机制在 0.2「内存对象 v2」 |
| system/M10/T07 | PLANNED / NOT RUN | 目标全集 0.5「Linux 兼容」 | 未修改的动态链接 AArch64 Linux 程序：经 glibc ld.so 运行 T05 清单列出的动态程序集 |
| system/M10/T08 | PLANNED / NOT RUN | 目标全集 0.5「Linux 兼容」 | Linux 网络 syscall：T05 清单 linux-net 族与清单列出的网络程序 |
| system/M11/T00 | PLANNED / NOT RUN | 目标全集 0.4「glibc 与动态装载」 | PT_INTERP 支持：EL0 进程管理器启动 glibc ld.so，装载动态程序及其 DT_NEEDED 共享库 |
| system/M11/T01 | PLANNED / NOT RUN | 目标全集 0.4「glibc 与动态装载」 | dlopen/dlsym/dlclose 插件生命周期：按 glibc 引用计数卸载语义的固定插件夹具集与回收收据 |
| system/M12/T00 | PLANNED / NOT RUN | 目标全集 0.4「网络与 TLS」 | QEMU 网络 v0：EL0 virtio-net 驱动、选定协议栈的网络服务与 libc socket 适配（IPv4/TCP/UDP） |
| system/M12/T01 | PLANNED / NOT RUN | 目标全集 0.4「网络与 TLS」 | TLS 库与证书：T06 选定的 TLS/密码库在 Casxi 上构建运行，接熵源、socket 与系统 CA bundle |
| system/M12/T02 | PLANNED / NOT RUN | 目标全集 0.4「网络与 TLS」 | 联网与恢复联合验收：冻结场景矩阵在 QEMU 与 Pi 5 上各跑一次的联合收据 |
| system/M12/T03 | PLANNED / NOT RUN | 目标全集 0.4「网络与 TLS」 | IPv6 与 DNS：选定协议栈上的 IPv6 TCP/UDP 与 getaddrinfo 存根解析器 |
| system/M12/T04 | PLANNED / NOT RUN | 目标全集 0.4「网络与 TLS」 | Pi 5 RP1 以太网 EL0 驱动：DMA 经 system/M16/T00、system/M16/T09 授权，接入 T00 的网络服务 |
| system/M12/T05 | PLANNED / NOT RUN | 目标全集 0.4「网络与 TLS」 | 网络校时：SNTP 客户端经受信服务写入 system/M16/T05 挂钟 |
| system/M12/T06 | PLANNED / NOT RUN | 目标全集 0.4「网络与 TLS」 | 网络协议栈与 TLS/密码库选型比较提案（casxi-build 提案文档），结果为负责人决策。选型提案随该条目实例化（krepi/0.1/F01/T02 的“不含”） |
| system/M13/T00 | PLANNED / NOT RUN | 目标全集 0.5「桌面框架」 | 框架平台后端：按 T03 冻结的后端接口清单实现，框架自带固定示例在 QEMU 运行 |
| system/M13/T01 | PLANNED / NOT RUN | 目标全集 0.5「桌面框架」 | 真实桌面应用：2 个冻结应用（新写参考应用与固定版本开源应用移植）在 QEMU 与 Pi 5 上的场景收据 |
| system/M13/T02 | PLANNED / NOT RUN | 目标全集 0.5「桌面框架」 | 桌面 Linux 二进制路径：冻结的未修改 Linux 桌面程序集经兼容层与选定显示协议子集运行 |
| system/M13/T03 | PLANNED / NOT RUN | 目标全集 0.5「桌面框架」 | 桌面框架、显示协议与渲染后端选型比较提案（casxi-build 提案文档），结果为负责人决策。开发显示、输入栈与渲染路径的架构决定在 krepi/0.1/F01/T04 |
| system/M13/T04 | PLANNED / NOT RUN | 目标全集 0.5「桌面框架」 | SDK 打包：框架 sysroot、模板工程与开发文档，模板工程交叉构建并在 QEMU 运行 |
| system/M14/T00 | BLOCKED / QUALIFIED | 取消 | M14 引擎审计登记簿 v1（单一机器可读文件）及分派表，由既有审计记录机械汇总。审计登记任务随重新立项取消（ADR-0017 决策 7）；既有审计记录留在旧树，实现任务开工时按需查阅，只产出 KNOWN、HANDOFF、UNKNOWN 记录 |
| system/M14/T01 | BLOCKED / QUALIFIED | 目标全集 0.2「并行作业，Python 与 Lean 首样例」 | system/M14/T08 冻结样例的主机参考记录：输出、诊断、产物格式与资源参考。2026-10-11 的主机收据保留在归档 |
| system/M14/T02 | PLANNED / NOT RUN | 目标全集 0.2「并行作业，Python 与 Lean 首样例」 | 按 system/M14/T08 冻结引擎与最小配置在 QEMU 与 Pi 5 运行冻结 Python 脚本的垂直样例记录 |
| system/M14/T03 | PLANNED / NOT RUN | 目标全集 0.4「完整 CPython 生态」 | 原生 CPython 构建配方及按冻结标准库分区与测试清单的运行报告 |
| system/M14/T04 | PLANNED / NOT RUN | 目标全集 0.4「Lean 与形式化工作台」 | 冻结样例集在 QEMU 与 Pi 5 的 PF-C、PF-R、PF-K 三门记录 |
| system/M14/T05 | PLANNED / NOT RUN | 目标全集 0.4「Lean 与形式化工作台」 | 冻结 Lake 工程在设备上的原生构建、运行、检查与离线重建记录 |
| system/M14/T06 | PLANNED / NOT RUN | 目标全集 0.4「平台 ABI/SDK v1 稳定契约」 | 版本化 ABI/协议与支持范围说明 v1、合规测试，及发布配置上的真实运行时样例记录 |
| system/M14/T07 | PLANNED / NOT RUN | 目标全集 0.5「1.0 联合验收与整机流程」 | 引用各依赖验收记录的平台联合验收清单与重跑报告，不含新实现 |
| system/M14/T08 | BLOCKED / NOT RUN | 目标全集 0.2「并行作业，Python 与 Lean 首样例」 | 首个 Python 与 Lean 垂直样例的引擎配置冻结清单（单文件）。引擎与版本见 OD-17 行；暂停随 ADR-0017 决策 7 取消 |
| system/M14/T09 | PLANNED / NOT RUN | 目标全集 0.5「Linux 兼容」 | 官方 Linux aarch64 Lean/Lake 发行包经兼容层构建、运行与检查 system/M14/T05 冻结工程的记录 |
| system/M14/T10 | PLANNED / NOT RUN | 目标全集 0.2「并行作业，Python 与 Lean 首样例」 | 主机 Lean→C 交叉编译的静态 ELF 在 QEMU 与 Pi 5 运行的 Lean 垂直样例记录 |
| system/M14/T11 | PLANNED / NOT RUN | 目标全集 0.4「完整 CPython 生态」 | 目标上 venv、ensurepip 与 pip 的安装、卸载与隔离构建记录（离线 wheelhouse 与 TLS 索引） |
| system/M14/T12 | PLANNED / NOT RUN | 目标全集 0.4「完整 CPython 生态」 | C/C++ 原生扩展的设备上构建与导入，及冻结生态样例包的安装、导入与运行记录 |
| system/M14/T13 | PLANNED / NOT RUN | 目标全集 0.4「完整 CPython 生态」 | 完整配置 CPython 的 I/O、异常、停止、堆耗尽、重复回收与 GUI 联动、保存重开场景记录 |
| system/M14/T14 | PLANNED / NOT RUN | 目标全集 0.3「质量与性能」 | 热点优化准入记录：Rust/内建函数/汇编差分、ABI、抢占与迁移检查及 Pi 5 微基准 |
| system/M14/T15 | PLANNED / NOT RUN | 目标全集 0.3「整机验收」 | 整机热、电源与能耗联合验收记录（与 R05/R06 联验） |
| system/M15/T00 | PLANNED / NOT RUN | 并入 krepi/0.1/F04/T01 | 默认 profile 镜像冷启动不读串口即进入常驻 EL0 root，常驻文件、块、流、UART 四服务，附 Rust 常驻套件。现有诊断套件经常驻路径回归（OD-31）不承接，诊断控制器不搬运 |
| system/M15/T01 | PLANNED / NOT RUN | 并入 krepi/0.1/F03/T00 | 集中的编译期容量配置（默认 64 进程、256 线程）、ASID 代次翻转与按调用域收取的元数据配额。承接容量与配额部分，容量改为启动时配置；ASID 代次翻转在 0.2「线程、等待、上调与用户拷贝」 |
| system/M15/T02 | PLANNED / NOT RUN | 目标全集 0.2「线程、等待、上调与用户拷贝」 | 单核常驻路径上的线程 create、start、exit、join、exit_group syscall 与栈槽复用，附 Rust QEMU 套件 |
| system/M15/T03 | PLANNED / NOT RUN | 并入 krepi/0.1/F04/T03 | 单核受权 VM 对象 syscall（reserve、commit、decommit、mprotect、release）与撤权两阶段报告。承接单线程部分；两个线程交错操作同一区域与多线程 VM 在 0.2「内存对象 v2」 |
| system/M15/T04 | PLANNED / NOT RUN | 目标全集 0.2「线程、等待、上调与用户拷贝」 | 单核用户 fault handler 注册、异步上调与线程中断 syscall，投递与返回逐位保存上下文 |
| system/M15/T05 | PLANNED / NOT RUN | 并入 krepi/0.1/F04/T04 | 默认 profile ELF 的 5 类 EL1 入口栈上界报告、链接期断言与每 CPU 应急栈 |
| system/M15/T06 | PLANNED / NOT RUN | 并入 krepi/0.1/F04/T04 | release profile（剔除串口自测与故意故障探针）与 xtask ELF 符号检查，作为 system/V04/T03 的发布声明配置 |
| system/M15/T07 | PLANNED / NOT RUN | 目标全集 0.3「存储栈」 | root 从持久卷读取不超过写定上限的静态 ELF，按调用方给定的 SHA-256 校验后装载运行 |
| system/M15/T08 | PLANNED / NOT RUN | 并入 krepi/0.1/F04/T00 | src/abi 单一 SVC 分派表与入库的 v1 操作号清单（op、版本、参数、错误码），常驻路径只经此表分派 |
| system/M15/T09 | PLANNED / NOT RUN | 并入 krepi/0.1/F04/T02 | root 凭受权 capability 创建 endpoint、notification 与子进程的 3 组 syscall，登记于 v1 分派表 |
| system/M15/T10 | PLANNED / NOT RUN | 并入 krepi/0.1/F03/T01 | 每进程一张 capability 句柄表，覆盖开工记录列出的对象类型，取代逐控制器句柄表。krepi/0.1/F03/T01 按新对象模型交付每进程 capability 表；旧树的逐控制器句柄表不搬运 |
| system/M15/T11 | PLANNED / NOT RUN | 目标全集 0.2「线程、等待、上调与用户拷贝」 | 单核私有 futex wait、wake、timeout 与容量 K 的 wait set syscall，附 Rust QEMU 套件。wait set 基础在 krepi/0.1/F03/T03 |
| system/M15/T12 | PLANNED / NOT RUN | 目标全集 0.2「线程、等待、上调与用户拷贝」 | 分块 copyin/copyout、有上限的 NUL 结尾字符串与 iovec 拷贝，并在 EL1 启用 PAN |
| system/M15/T13 | PLANNED / NOT RUN | 目标全集 0.2「SMP 内核与合并镜像」 | 单一 cache-on 镜像同时启用 SMP 与 UART、SD、RP1、VirtIO 设备路径，移除编译期互斥。单镜像原则（护栏 5）不允许产品 profile 编译期互斥 |
| system/M16/T00 | PLANNED / NOT RUN | 目标全集 0.2「设备权限、输入与显示」 | 内核 DMA 授权对象（锁页、封存、总线地址类型、缓存维护调用、停止读回排空与隔离）及 QEMU VirtIO 块改接 |
| system/M16/T01 | PLANNED / NOT RUN | 目标全集 0.2「设备权限、输入与显示」 | 受信 EL0 固件 mailbox 服务：独占 mailbox，按消费任务冻结标签白名单，缓冲由内核分配并锁定 |
| system/M16/T02 | PLANNED / NOT RUN | 目标全集 0.2「SMP 内核与合并镜像」 | EL0 温控服务：SoC 片上温度源采样、RP1 PWM 风扇与转速驱动、负责人确认的阈值动作表。承接 Pi 5 四核所需的最小温控切片；其余热策略在 0.3「电源、热与生命周期设备」 |
| system/M16/T03 | PLANNED / NOT RUN | 目标全集 0.2「设备权限、输入与显示」 | QEMU qemu-xhci 与 Pi 5 RP1 xHCI 共用的 EL0 xHCI 驱动及 HID 启动协议键盘驱动，只支持根端口直连 |
| system/M16/T04 | PLANNED / NOT RUN | 目标全集 0.2「设备权限、输入与显示」 | EL0 开发显示驱动：QEMU virtio-gpu 2D 与 virtio-input 键盘，Pi 5 开发显示，单 scanout surface |
| system/M16/T05 | PLANNED / NOT RUN | 目标全集 0.2「线程化运行时、熵与挂钟」 | EL0 熵服务与挂钟服务（Pi 5 SoC RNG 与固件 RTC，QEMU virtio-rng 与 PL031），接入 Rust std 与 libc |
| system/M16/T06 | PLANNED / NOT RUN | 目标全集 0.3「电源、热与生命周期设备」 | 按 R04/R05 器件选型冻结的 RP1 控制器实例各一个 EL0 驱动，并以 pinmux/GPIO 服务替换固定回环。器件随 R04、R05 选型（OD-K03） |
| system/M16/T07 | PLANNED / NOT RUN | 目标全集 0.2「设备权限、输入与显示」 | 在 system/M06/T03 驱动上扩展的受信 EL0 RP1 总线管理域：共享 INTA 解复用、时钟与复位请求、寄存器页分发。RP1 INTA 解复用的交接基线在 krepi/0.1/F02/T03 |
| system/M16/T08 | PLANNED / NOT RUN | 目标全集 0.3「电源、热与生命周期设备」 | 热策略、EL1 CPU idle 进入与经 mailbox 的固定档位频率策略，附四核连续负载记录 |
| system/M16/T09 | PLANNED / NOT RUN | 目标全集 0.2「设备权限、输入与显示」 | RP1 子设备的 PCIe 入站窗口与 bus master 按设备授权，并确定首个中断配置 |
| system/M16/T10 | PLANNED / NOT RUN | 目标全集 0.3「存储栈」 | Pi 5 EL0 SDHCI ADMA2 驱动，经 system/M16/T00 的 DMA 授权在已登记的 64 MiB 区间读写 |
| system/M16/T11 | PLANNED / NOT RUN | 目标全集 0.3「电源、热与生命周期设备」 | PSCI SYSTEM_RESET 与 SYSTEM_OFF 作为受权 EL1 调用，只在 power-ready 回执后执行 |
| system/M16/T12 | PLANNED / NOT RUN | 目标全集 0.3「电源、热与生命周期设备」 | EL0 硬件看门狗驱动：supervisor 按写定周期喂狗，挂死时硬件复位 |
| system/M17/T00 | PLANNED / NOT RUN | 并入 krepi/0.1/F00/T02 | casxi-system 的自托管 runner、CI workflow 与 main 分支保护。范围扩到 krepi、kosmo、kalyx；runner 待 OD-K01 |
| system/M17/T01 | PLANNED / NOT RUN | 目标全集 0.2「SMP 内核与合并镜像」 | `cargo xtask suite` 的 QEMU 回归矩阵入口（冻结的套件、profile 与 feature 组合），接入 CI。单镜像下不再有 feature 组合矩阵（护栏 5），冻结回归清单的 QEMU 入口在该条目接入 CI；QEMU 运行器由 krepi/0.1/F00/T03 交付 |
| system/M17/T02 | PLANNED / NOT RUN | 并入 krepi/0.1/F00/T04 | Pi 5 无人值守 HIL 命令：继电器上电、TFTP 发布、串口采集、断电与收据 |
| system/M17/T03 | PLANNED / NOT RUN | 并入 krepi/0.1/F00/T01 | 固定版本的工具链与两个可复现内核镜像（QEMU 与 Pi 5）。承接 D1、D2、D4；D3 的两个可复现内核镜像与 D5 的版本核对在 0.3「证明：二进制对应与发布声明」 |
| system/M17/T04 | PLANNED / NOT RUN | 目标全集 0.3「质量与性能」 | 主机测试的行与分支覆盖报告，以及按首次测量冻结的模块下限回退门 |
| system/M17/T05 | PLANNED / NOT RUN | 目标全集 0.3「多核收益与满载交互」 | PERF-01 Pi 5 基线（同核 call／reply／往返，复制与共享两条路径）与版本化预算 |
| system/M17/T06 | PLANNED / NOT RUN | 并入 krepi/0.1/F00/T05 | 版本化已知失败台账与主机测试基线恢复。`test_feature_gate` 部分属于 legacy feature 门，不承接 |
| system/M17/T07 | PLANNED / NOT RUN | 并入 krepi/0.1/F00/T01 | 构建链（`bootbundle.py`、镜像构建脚本与 `build.rs` 的 Python 调用）Rust 化的负责人决策。krepi 的构建用 Cargo 与 `cargo xtask`（OD-K02 决定前的做法），旧树的 Python 构建链按 ADR-0017 决策 13 退役，这项决策不再需要 |
| system/M17/T08 | PLANNED / NOT RUN | 并入 krepi/0.1/F04/T04 | unsafe、kernel-state、ELF 与内核栈四个清单检查器的 Rust 版本，作为 `cargo xtask check` 必经步骤。承接 ELF 与内核栈两个检查；unsafe 与 kernel-state 清单检查在 0.2「SMP 内核与合并镜像」；旧树的 Python 检查器不搬运 |
| system/M17/T09 | PLANNED / NOT RUN | 目标全集 0.3「质量与性能」 | EL1 不可信输入入口的模糊或属性测试与入库语料 |
| system/M17/T10 | PLANNED / NOT RUN | 目标全集 0.3「质量与性能」 | 以 system/M08/T07 的合成负载在 QEMU 1/2/4 核按固定时长运行的长时压力与资源归零门 |
| system/M17/T11 | PLANNED / NOT RUN | 目标全集 0.3「质量与性能」 | system/M01 宿主时间派生模式计数倒退失败的诊断构建、复现收据与根因记录。在 krepi 的计时代码上复现或排除；旧树不再改动，system/M01 的 FAILED 记录保留 |
| system/M18/T00 | PLANNED / NOT RUN | 目标全集 0.3「存储栈」 | 正式持久文件系统 EL0 服务：层级目录、同卷原子 rename、增量写与 fsync、断电恢复与配额，QEMU 与 Pi 5 分列。后端与盘上格式的架构决定在 krepi/0.1/F01/T03 |
| system/M18/T01 | PLANNED / NOT RUN | 并入 krepi/0.1/F01/T00 | 威胁模型与密钥能力契约（研究实验 E08 转正式），及按契约实现的受信 EL0 密钥服务。承接威胁模型与契约的规格部分；受信 EL0 密钥服务的实现在 0.3「安全生命周期」 |
| system/M18/T02 | PLANNED / NOT RUN | 目标全集 0.3「安全生命周期」 | 签名包格式与验证、防回滚、manifest 权限上限与授权分离、应用／库／小组件的安装卸载事务 |
| system/M18/T03 | PLANNED / NOT RUN | 目标全集 0.3「安全生命周期」 | 签名的引导内核与固件更新、回退与恢复介质 |
| system/M18/T04 | PLANNED / NOT RUN | 目标全集 0.3「安全生命周期」 | CAP-19 与 IF-17 的会话使用策略与受限模式：supervisor 持有的策略对象与统一检查点拒绝 |
| system/M19/T00 | PLANNED / NOT RUN | 目标全集 0.2「R04 交互闭环」 | 文档、Job、命令与焦点协议在一种主机 OS 上的平台后端，与设备实现共享源码 |
| system/M19/T01 | PLANNED / NOT RUN | 目标全集 0.5「电脑伴侣与交换」 | IF-16 文档与资源交换，首个传输为网络 |
| system/M19/T02 | PLANNED / NOT RUN | 目标全集 0.5「采集、外设控制与小组件」 | IF-15 采集与设备流服务，模拟源与真实器件分列 |
| system/M19/T03 | PLANNED / NOT RUN | 目标全集 0.5「学习活动」 | CAP-20 活动文档权限：作者、参考答案、评分规则与作答数据隔离，课堂分发与回收 |
| system/M20/T00 | COMPLETE / PASS | 结案，证据保留 | 决定与约定 |
| system/M20/T01 | COMPLETE / PASS | 结案，证据保留 | 工具 crate 与 QEMU 核心试点 |
| system/M20/T02 | COMPLETE / PASS | 结案，证据保留 | 已合入的套件与主机测试替换（PR #17–#29），及 `tests/` 剩余 Python 的移交清单 |
| system/M20/T03 | COMPLETE / PASS | 结案，证据保留 | 已合入的归档模块与首批校验器（PR #30–#52），及 `scripts/` 剩余 Python 的归属清单 |
| system/M20/T04 | COMPLETE / QUALIFIED | 结案，证据保留 | Pi 5 与 RP1 套件的 Rust 版本（按需扩展已有 serial 模块），删除清单中归本任务的 Python。2026-11-03 关闭 |
| system/M20/T05 | PLANNED / NOT RUN | 取消 | 剩余 Python 的删除、标签归档与白名单，`cargo xtask check` 的 Python 调用收口。随重新立项取消（ADR-0017 决策 7）；krepi 不搬运 Python 工具，测试与工具只用 Rust |
| system/M20/T06 | PLANNED / NOT RUN | 取消 | system/M20/T03 清单中不需 pyscan 的记录校验器的 Rust 版本。随重新立项取消（ADR-0017 决策 7）；krepi 不搬运 Python 工具，测试与工具只用 Rust |
| system/M20/T07 | PLANNED / NOT RUN | 取消 | pyscan 模块与 system/M20/T03 清单中需 pyscan 的校验器的 Rust 版本。随重新立项取消（ADR-0017 决策 7）；krepi 不搬运 Python 工具，测试与工具只用 Rust |
| system/M20/T08 | PLANNED / NOT RUN | 取消 | `tests/runtime` 下 qualify.py 宿主驱动的 Rust 版本，解释器内夹具保留并由 Rust 启动。随重新立项取消（ADR-0017 决策 7）；krepi 不搬运 Python 工具，测试与工具只用 Rust |
| system/V00/T00 | COMPLETE / PASS | 结案，证据保留 | 范围、规范与可信边界 |
| system/V00/T01 | COMPLETE / PASS | 结案，证据保留 | 本地 required 目标与可信收据 |
| system/V00/T02 | BLOCKED / QUALIFIED | 并入 krepi/0.1/V00/T00 | 干净目录 bootstrap 收据：空前缀冷构建、资格与封存，并用该安装运行 wait-core 与 thread-references。bootstrap、资格与封存由 `cargo xtask formal` 的 setup 与 qualify 承接；wait-core 与 thread-references 是 legacy 目标，不迁移 |
| system/V00/T03 | COMPLETE / PASS | 结案，证据保留 | 真实 Thread 初始化与状态写回 |
| system/V00/T04 | BLOCKED / QUALIFIED | 并入 krepi/0.1/V00/T02 | 独立 object-waits 目标（OW-01–OW-10）在 main 冻结提交上的 VERIFIED 收据。等待语义的证明归 krepi 的等待目标；legacy 定理不迁移，按 krepi 组件契约重新证明 |
| system/V00/T05 | BLOCKED / QUALIFIED | 并入 krepi/0.1/V00/T01 | pool-lifecycle 目标收据：池不变量 POOL-INV-01–06 与 activate/activate_on 调用闭包义务。对象池生命周期的证明对象改为 krepi 的对象表；DR06 的四类缺陷作为源码变异（krepi/0.1/V00/T01 D4）；legacy 定理不迁移，按 krepi 组件契约重新证明 |
| system/V00/T27 | PLANNED / NOT RUN | 并入 krepi/0.1/V00/T01 | 创建与代次精化目标：bootstrap_kernel、create_pair、create_process_with_thread、create_thread。创建与代次在重写后的对象表上证明；进程与线程创建入口在 0.1 没有证明目标（krepi/0.1/F04/T02 D5）；legacy 定理不迁移，按 krepi 组件契约重新证明 |
| system/V00/T28 | PLANNED / NOT RUN | 目标全集 0.2「证明：对象生命周期、等待与顺序组合」 | 终止、静止与等待连接的精化目标：exit/terminate/fault/stop/finish/quiesce 入口 |
| system/V00/T29 | PLANNED / NOT RUN | 目标全集 0.2「证明：对象生命周期、等待与顺序组合」 | 关联表、回收与引用账本的精化目标，以及调用方与外部义务表 |
| system/V00/T30 | PLANNED / NOT RUN | 目标全集 0.2「证明：对象生命周期、等待与顺序组合」 | 对象池有限轨迹定理：步关系为 V00 已证生命周期转移与既有等待操作的并集 |
| system/V01/T00 | PLANNED / NOT RUN | 并入 krepi/0.1/V00/T02 | capability-resolution 目标：capabilities/ 下 mod、types、grants、reservation 的解析与衰减。对应 krepi 的 capability 目标；legacy 定理不迁移，按 krepi 组件契约重新证明 |
| system/V01/T01 | PLANNED / NOT RUN | 并入 krepi/0.1/V00/T02 | capability-revocation 目标：cleanup.rs、transfer.rs 与 target 引用后端的撤销/转授事务。对应 krepi 的 capability 目标中的撤权；legacy 定理不迁移，按 krepi 组件契约重新证明 |
| system/V01/T02 | PLANNED / NOT RUN | 并入 krepi/0.1/V00/T02 | shared-waits 目标：waits/admission.rs、completion.rs 与冻结登记源的身份与容量精化。对应 krepi 的等待目标；legacy 定理不迁移，按 krepi 组件契约重新证明 |
| system/V01/T03 | PLANNED / NOT RUN | 并入 krepi/0.1/V00/T02 | ipc-calls 目标：ipc/ 的 call/receive/reply 与 waits/transfers.rs 的转授结果。对应 krepi 的 IPC 目标；legacy 定理不迁移，按 krepi 组件契约重新证明 |
| system/V01/T04 | PLANNED / NOT RUN | 目标全集 0.2「证明：对象生命周期、等待与顺序组合」 | budget-ledger 目标：credit.rs、scopes、loans.rs、waits/budgets.rs 的预算、作用域与借贷精化。0.1 中预算转借总额不变由 krepi/0.1/V00/T02 D3 的组合定理证明；调度预算在 0.1 没有证明目标（krepi/0.1/F03/T04 D5） |
| system/V01/T05 | PLANNED / NOT RUN | 目标全集 0.2「证明：对象生命周期、等待与顺序组合」 | 顺序组合定理：冻结的共享等待、调度与 execution 组合入口的 frame、失败原子性与有限 trace 安全 |
| system/V01/T06 | PLANNED / NOT RUN | 目标全集 0.2「证明：对象生命周期、等待与顺序组合」 | native-waits 目标：futex 式比较后登记、wait set 与用户上调的投递和返回 |
| system/V01/T07 | PLANNED / NOT RUN | 目标全集 0.2「证明：对象生命周期、等待与顺序组合」 | notification-join 目标：notifications/ 与 objects/joins/ 的一次消费与引用责任。通知的语义在 0.1 写进 krepi/0.1/V00/T02 D1 的规格；join 随线程在 0.2 |
| system/V01/T08 | PLANNED / NOT RUN | 目标全集 0.2「证明：对象生命周期、等待与顺序组合」 | call/join 依赖图无环定理：以 system/V01/T03、system/V01/T07 的转移为步关系 |
| system/V02/T00 | PLANNED / NOT RUN | 目标全集 0.3「证明：内存、页表、设备与 DMA」 | memory-extents 目标：memory 的 types.rs、extents.rs、page.rs、heap.rs 分配器与区间精化收据 |
| system/V02/T01 | PLANNED / NOT RUN | 目标全集 0.3「证明：内存、页表、设备与 DMA」 | 页表逻辑目标：arch/aarch64 的 asid.rs、paging/、address.rs、cache_range.rs 纯 Rust 逻辑精化 |
| system/V02/T02 | PLANNED / NOT RUN | 目标全集 0.2「证明：上下文、用户拷贝与私有 VM」 | 上下文对应：arch/aarch64/context/ 的 GPR/TLS/FP/SIMD 布局与保存恢复汇编契约 |
| system/V02/T03 | PLANNED / NOT RUN | 目标全集 0.3「证明：内存、页表、设备与 DMA」 | device-revocation 目标：设备 lease、IRQ epoch、共享 frame/queue 引用与撤权路径 |
| system/V02/T04 | PLANNED / NOT RUN | 目标全集 0.3「证明：内存、页表、设备与 DMA」 | 顺序系统安全组合定理：冻结的系统不变量在前置任务已证转移下保持 |
| system/V02/T05 | PLANNED / NOT RUN | 并入 krepi/0.1/V00/T03 | abi-dispatch 目标：src/abi/ 与 system/M15/T08 单一分派表的 SVC 解码与分派 |
| system/V02/T06 | PLANNED / NOT RUN | 目标全集 0.3「证明：内存、页表、设备与 DMA」 | fdt-parse 目标：src/fdt/ 对不可信 DTB 的有界解析与拒绝语义收据 |
| system/V02/T07 | PLANNED / NOT RUN | 目标全集 0.2「证明：上下文、用户拷贝与私有 VM」 | private-vm 目标：src/vm/ 与 system/M15/T03 的 reserve/commit/decommit/mprotect 与撤权状态机 |
| system/V02/T08 | PLANNED / NOT RUN | 目标全集 0.3「证明：内存、页表、设备与 DMA」 | el1-device-guards 目标：VirtIO/SDHCI/RP1 访问守卫与单槽 IRQ 路由状态机收据 |
| system/V02/T09 | PLANNED / NOT RUN | 目标全集 0.3「证明：内存、页表、设备与 DMA」 | dma-authority 目标：DMA 锁页、封存、停止读回、排空后回收与无法确认时隔离 |
| system/V02/T10 | PLANNED / NOT RUN | 目标全集 0.2「证明：上下文、用户拷贝与私有 VM」 | native-thread-context 目标：多线程进程的每线程上下文、TLS、FP/SIMD 与 FFI 边界 |
| system/V02/T11 | PLANNED / NOT RUN | 目标全集 0.2「证明：上下文、用户拷贝与私有 VM」 | usercopy 目标：src/user/ 的用户地址、长度与权限校验 |
| system/V02/T12 | PLANNED / NOT RUN | 目标全集 0.2「证明：上下文、用户拷贝与私有 VM」 | 返回状态目标：SVC/异常入口的返回状态验证与异常域 |
| system/V02/T13 | PLANNED / NOT RUN | 并入 krepi/0.1/V00/T03 | loader-validate 目标：loader::validate、段校验与 EL1 对 EL0 装载请求的复验 |
| system/V02/T14 | PLANNED / NOT RUN | 目标全集 0.3「证明：内存、页表、设备与 DMA」 | 封存目标：mmu/direct.rs 的 2MiB 块拆分/合并与共享帧映射封存 |
| system/V02/T15 | PLANNED / NOT RUN | 目标全集 0.3「证明：内存、页表、设备与 DMA」 | execution 接合目标：创建 prepare、finish/suspend、quiesce 顺序与 CPU 切换结清 |
| system/V03/T00 | BLOCKED / QUALIFIED | 目标全集 0.2「证明：SMP 原语与并发后端」 | required 目标 smp-ownership：`src/smp/ownership.rs` 10 个入口的精化与有限 trace 不变量。20 条 Owner 辅助定理保留在归档，不迁移 |
| system/V03/T01 | PLANNED / NOT RUN | 目标全集 0.2「证明：SMP 原语与并发后端」 | required 目标 smp-budget：`src/smp/budget.rs` 中 Ledger 7 个入口的精化与守恒不变量 |
| system/V03/T02 | PLANNED / NOT RUN | 目标全集 0.2「证明：SMP 原语与并发后端」 | required 目标 smp-retirement：`src/smp/retirement.rs` 7 个入口的精化与确认义务不变量 |
| system/V03/T03 | PLANNED / NOT RUN | 目标全集 0.2「证明：SMP 原语与并发后端」 | 按冻结原语清单交付 Transaction、Publication、CPU-local/IRQ 与所选后端连接的 required 对应证明 |
| system/V03/T04 | PLANNED / NOT RUN | 目标全集 0.3「证明：SMP 组合与进展」 | 跨核调度与预算组合精化：Owner、Ledger、reservations 与等待/转借在同一事务内的组合定理 |
| system/V03/T05 | PLANNED / NOT RUN | 目标全集 0.3「证明：SMP 组合与进展」 | 多核联合审核记录：`system/V03/T04`、`system/V03/T07` 的定理与前提对照 `system/M08/T07`、`system/M08/T08` 收据 |
| system/V03/T06 | BLOCKED / QUALIFIED | 目标全集 0.2「证明：SMP 原语与并发后端」 | 低层可行性探测与缺口交接记录，以 2026-10-12 探测收据关闭。D1 的 2026-10-12 探测收据保留在归档；旧树低层探测的缺口清单作为后端比较的输入 |
| system/V03/T07 | PLANNED / NOT RUN | 目标全集 0.3「证明：SMP 组合与进展」 | 跨核回收组合精化：Retirement、TLBI 确认与设备/引用排空连接真实持有者与 `execution/retirement` |
| system/V04/T00 | COMPLETE / PASS | 结案，证据保留 | 机器语义与可信计算基契约 |
| system/V04/T01 | PLANNED / NOT RUN | 目标全集 0.3「证明：二进制对应与发布声明」 | 按 `system/V04/T06` 所选方法，为首个声明 profile 内已有源码级 required 定理的函数交付二进制对应证据或 OPEN 登记 |
| system/V04/T02 | PLANNED / NOT RUN | 目标全集 0.3「证明：二进制对应与发布声明」 | 首个声明 profile 的可复现发布证明包（manifest 与归档）及独立环境复验命令 |
| system/V04/T03 | PLANNED / NOT RUN | 目标全集 0.3「证明：二进制对应与发布声明」 | 首个发布 profile 的发布声明文档与义务闭包表，经一次独立复核 |
| system/V04/T04 | PLANNED / NOT RUN | 并入 krepi/0.1/V00/T04 | 首个声明 profile 文件、特权可达函数清单（JSON）与拒绝未归属函数的元数据检查。承接声明 profile 部分；由调用图生成的特权可达函数清单与拒绝未归属函数的检查在 0.3「证明：二进制对应与发布声明」 |
| system/V04/T05 | PLANNED / NOT RUN | 目标全集 0.3「证明：二进制对应与发布声明」 | `docs/kernel-unsafe-inventory.json` 的文件级义务字段与拒绝未登记站点的检查。该清单文件不迁移；krepi 新增的 `unsafe` 站点由 F 任务写进组件 `contract.md` 并标 OPEN（如 krepi/0.1/F02/T00 D6） |
| system/V04/T06 | PLANNED / NOT RUN | 目标全集 0.3「证明：二进制对应与发布声明」 | 二进制对应方法比较提案与三函数试点收据，结论由负责人以 ADR 决定 |
| system/V05/T00 | COMPLETE / PASS | 结案，证据保留 | 同源实际模块对照与选型 |
| system/V05/T01 | COMPLETE / PASS | 结案，证据保留 | Lean+Aeneas 实现精化 required 门 |
| system/V05/T02 | COMPLETE / PASS | 结案，证据保留 | Lean 状态与实际操作组合 |
| system/V06/T00 | COMPLETE / PASS | 结案，证据保留 | 提案与独立契约规范 |
| system/V06/T01 | COMPLETE / PASS | 结案，证据保留 | 功能义务与依赖追踪 |
| system/V06/T02 | COMPLETE / PASS | 结案，证据保留 | 变化失效与功能准入拒绝 |
| system/V06/T03 | COMPLETE / PASS | 结案，证据保留 | 真实等待端到端证明验收 |
| system/V07/T00 | PLANNED / NOT RUN | 并入 krepi/0.1/V00/T00 | 封存的工具安装（ID 写入 targets.json），其上含 activation.rs、lifecycle.rs 根的已登记目标在 main 固定 SHA 完成提取与类型检查。承接工具部分；D1 阻断清单的结论进入 krepi/0.1/F01/T06 的可证明 Rust 子集规范；legacy 目标的提取不承接 |
| system/V07/T01 | PLANNED / NOT RUN | 并入 krepi/0.1/V00/T01 | pool-lifecycle 上的 OW-11/OW-13 v2、每核激活两入口与 SYS-ACT-001 兼容定理，main 上 required 门 VERIFIED。SYS-ACT-001 的四类缺陷（DR06）作为源码变异（krepi/0.1/V00/T01 D4）；恢复 legacy main 的 required 门不承接，krepi 的注册表从空开始 |
| system/V07/T02 | PLANNED / NOT RUN | 并入 krepi/0.1/V00/T00 | 经独立审阅的准入策略迁移：可重建基线、类别处置表与激活范围 adapter，main 上 feature 门 VERIFIED。`legacy.json` 的采纳基线（krepi/0.1/V00/T00 D4）取代旧树的准入基线迁移；legacy 基线差异（DR37）不承接 |
| system/V07/T03 | PLANNED / NOT RUN | 并入 krepi/0.1/V00/T05 | `cargo xtask check` 的 formal-merge 步骤、豁免记录格式与无影响通道规则 |
| system/V07/T04 | PLANNED / NOT RUN | 目标全集 0.2「证明门的预算、复用与进展登记」 | targets.json 的目标时间预算、以输入摘要为键的目标级复用与发布候选全量重跑规则。krepi/0.1/V00/T00、krepi/0.1/V00/T05 把结论复用列为目标全集的形式化条目 |
| system/V07/T05 | PLANNED / NOT RUN | 并入 krepi/0.1/V00/T05 | 在 `system/M17/T00` 的 runner 上复现 required 与 feature 门的 CI 收据与远端准入 |
| system/V08/T00 | PLANNED / NOT RUN | 目标全集 0.2「证明：SMP 原语与并发后端」 | 2 个实做候选 × 3 个原语的可行性矩阵、1 份文献对比与比较提案。并发与 AArch64 系统语义后端选型（krepi/0.1/F01/T06 的“不含”） |
| system/V08/T01 | PLANNED / NOT RUN | 目标全集 0.2「证明：SMP 原语与并发后端」 | 负责人 ADR 选定的后端，及一个真实共享原语的 required 对应证明与缺口清单 |
| system/V09/T00 | PLANNED / NOT RUN | 目标全集 0.2「证明门的预算、复用与进展登记」 | system 中版本化的进展与时间义务登记文件，及拒绝缺前提条目的元数据检查。0.1 中公平性、时间界与 WCET 没有证明目标（krepi/0.1/F03/T04、krepi/0.1/F04/T04 的“不含”） |
| system/V09/T01 | PLANNED / NOT RUN | 目标全集 0.3「证明：SMP 组合与进展」 | required 定理：单核调度在声明周期额度下控制线程的有界等待 |
| system/V09/T02 | PLANNED / NOT RUN | 目标全集 0.3「证明：SMP 组合与进展」 | required 定理：取消后等待记录与引用在有限步内排空，reap 可执行 |

## 旧待决定事项对照

OD-01–OD-32 登记在 [System 状态归档](../progress/archive/system.md#待负责人决定)。下表给出每项的去向：转为 OD-K 事项（登记在 [0.1 阶段状态](../progress/projects/krepi-0.1.md#待负责人决定)），由 0.1 的决策任务处理，随目标全集条目在其阶段处理，或失效。OD-K04–OD-K07 是重新立项时新登记的事项，没有对应的旧编号。

| 旧编号 | 原待决定事项 | 去向 | 说明 |
| --- | --- | --- | --- |
| OD-01 | system/M20 白名单候选与预算：保留 Python 还是继续改写，剩余 ≤15 PR 用尽后的后续 | 失效 | system/M20/T05–T08 随重新立项取消（ADR-0017 决策 7）；krepi 不搬运 Python 工具 |
| OD-02 | system/V07/T00 D2 提取阻断的修复路线：按 TS-14 修工具，或做最小私有源码改写 | krepi/0.1/F01/T06 | 该任务 D3 的 ADR 决定证明目标内遇到工具不支持的写法时按规范改写源码还是按 TS-14 修工具，并消除与“修工具、不为工具改生产 Rust”的冲突；阻断清单的来源是 system/V07/T00 D1 |
| OD-03 | 形式化目标时间预算：system/V07/T01 是否放宽 10,800 秒上限，system/V07/T04 各目标预算，第二宿主平台资格是否立项 | 目标全集 0.2「证明门的预算、复用与进展登记」 | 目标时间预算与第二宿主平台资格在该条目，数值由负责人决定；system/V07/T01 中恢复 legacy main 门的部分不承接 |
| OD-04 | system/V07/T02 D1：1,254 处基线差异与 14 个过期审阅输入按类别处置是否满足“逐项绑定” | 失效 | 旧树的基线差异不迁移；DR37 由 krepi/0.1/V00/T00 关闭，注册表从空开始，`legacy.json` 按该任务 D4 的采纳基线写定 |
| OD-05 | CI 与实机授权：system/M17/T00 runner 的主机、授权、启动时间与分支保护；继电器与网络启动环境；casxi-cas、casxi-build 的 CI 是否立项 | OD-K01 | runner 与分支保护的范围改为 krepi、kosmo、kalyx 三个仓库；继电器与网络启动环境不可用时，krepi/0.1/F00/T04 的相应判据按 TS-11 记 NOT RUN；casxi-cas、casxi-build 是否立 CI 这一问没有转入 OD-K01 |
| OD-06 | system/M17/T03：是否引入 Nix、Docker 等新构建系统或改变固定工具链版本；D5 与 system/V04/T00 记录不一致时以哪方为准 | OD-K02 | D5 的版本核对随 system/M17/T03 的余下部分进 0.3「证明：二进制对应与发布声明」 |
| OD-07 | ADR-0013 决策 6 暂停的解除点 | 失效 | 暂停随重新立项取消（ADR-0017 决策 7） |
| OD-08 | system/M10/T05 是否属于 ADR-0013 决策 6 的暂停范围 | 失效 | 暂停已取消；基线选型与冻结清单由 krepi/0.1/F01/T02 交付 |
| OD-09 | 四核温控：system/M08/T04、system/M16/T02 与 system/M15/T13 之间的依赖环 | 目标全集 0.2「SMP 内核与合并镜像」 | 环来自 SMP 与设备 profile 的编译期互斥，单镜像原则（护栏 5）不允许产品 profile 编译期互斥；Pi 5 四核所需的最小温控切片在该条目（krepi/0.1/F01/T05、krepi/0.1/F02/T02 的“不含”） |
| OD-10 | system/M16/T02 D2：温控采样周期与过热阈值动作表 | 目标全集 0.2「SMP 内核与合并镜像」 | 该条目的待决定项；其余热策略与降级动作在 0.3「电源、热与生命周期设备」 |
| OD-11 | system/M08/T03 D5：生产回收路径是否接入 smp::Retirement | 目标全集 0.2「SMP 内核与合并镜像」 | 该条目写明生产回收路径接入跨核退休；legacy `src/smp` 按 ADR-0017 决策 13 重新设计，“跨核回收只在确认后进行”写进 krepi/0.1/F01/T06 D1 的 SMP 设计规则 |
| OD-12 | 排期与评估：system/M17/T04、T05、T08、T09、T11 与 system/M18/T00 的启动条件，system/M17/T07 是否评估 | 失效 | 排期改由阶段计划与推进队列决定：system/M17/T07 并入 krepi/0.1/F00/T01，system/M17/T08 并入 krepi/0.1/F04/T04；system/M17/T04、system/M17/T09、system/M17/T11 进 0.3「质量与性能」，system/M17/T05 进 0.3「多核收益与满载交互」，system/M18/T00 进 0.3「存储栈」 |
| OD-13 | Pi 5 设备路线：system/M16/T09 首个中断配置（INTA 或 MSI-X），system/M16/T04 开发显示路线 | 目标全集 0.2「设备权限、输入与显示」 | 该条目的待决定项；开发显示路径也是 krepi/0.1/F01/T04 D1 GUI 提案的一项 |
| OD-14 | system/V08/T01 D1 并发与 AArch64 系统语义后端 ADR | 目标全集 0.2「证明：SMP 原语与并发后端」 | 该条目的待决定项；krepi/0.1/F01/T06 的“不含”把后端选型列为目标全集 0.2 的形式化条目 |
| OD-15 | 调用图工具：system/V04/T04 D2 的新外部工具，system/M15/T05、T06 对 system/V04/T04 的依赖，注解站点超过 50 个时的处置 | 失效 | 依赖问题随旧任务行冻结；krepi/0.1/F04/T04 D2 固定并登记调用图工具，需要新外部工具时按 TS-07 第 8 项停止，注解站点超过 50 个时停止并交负责人决定 |
| OD-16 | system/V04/T06 D5 二进制对应方法 ADR；system/V04/T03 首个发布声明是否覆盖 SMP 与设备合并镜像 | 目标全集 0.3「证明：二进制对应与发布声明」 | 两项都是该条目的待决定项；0.3 的阶段门要求首个发布声明写明 SMP 与设备合并镜像是否在范围内 |
| OD-17 | system/M14/T08 D1：首个样例的 Python 引擎与版本、Lean 版本，MicroPython 是否保留 | 目标全集 0.2「并行作业，Python 与 Lean 首样例」 | 随 system/M14/T08 |
| OD-18 | 生态选型：Pygments 产品范围、truststore 的隔离信任 backend、packaging 选型行、Lean 库集与 system/M14/T04 的形式化系统 | 目标全集 0.4「完整 CPython 生态」 | system/M14/T00 取消；Lean 库集与 PF 门的形式化系统随 0.4「Lean 与形式化工作台」 |
| OD-19 | Linux 兼容基线：system/M10/T05 选型 ADR 与清单批准；system/M10/T04 本机工具链 | krepi/0.1/F01/T02 | 基线选型由该任务 D3 的 ADR 记录，清单由 D5 经负责人批准；本机工具链选型在 0.4「终端、shell 与本机工具链」（该任务的“不含”） |
| OD-20 | system/M12/T06 网络协议栈与 TLS/密码库选型；system/M12/T05 是否需要认证校时 | 目标全集 0.4「网络与 TLS」 | 随 system/M12/T05、system/M12/T06 |
| OD-21 | 桌面：system/M13/T03 框架、显示协议与渲染后端及延后项归属，system/M13/T01 两个应用，system/M13/T02 Linux 程序集 | 目标全集 0.5「桌面框架」 | 开发显示、输入栈与渲染路径的架构决定在 krepi/0.1/F01/T04 |
| OD-22 | 真实 UI 与设备：casxi-ui 建仓与固定提交、时延阈值；产品屏与键盘选型；USB hub 与其他设备类是否立任务 | OD-K03 | 产品屏与键盘的器件选型时间并入 OD-K03；UI 仓库以 kosmo 建立（ADR-0017 决策 3）；时延阈值随 0.2「R04 交互闭环」，USB 范围随 0.2「设备权限、输入与显示」 |
| OD-23 | system/M16/T05 熵输出方式与健康测试参数；system/M16/T08 热与功耗策略 | 目标全集 0.2「线程化运行时、熵与挂钟」 | 熵输出方式是该条目的待决定项；热与功耗策略随 system/M16/T08 进 0.3「电源、热与生命周期设备」 |
| OD-24 | 持久化与装载：system/M18/T00 文件系统后端、盘上格式与 Pi 5 授权存储区，system/M15/T07 大映像上限，system/M18/T01 威胁模型与密钥契约批准 | krepi/0.1/F01/T03 | 存储架构与文件系统后端由该任务的提案与 ADR 决定；威胁模型在 krepi/0.1/F01/T00；大映像上限随 system/M15/T07 进 0.3「存储栈」 |
| OD-25 | 通过线与性能阈值：上游测试通过线，1/2/4 核收益与满载时延阈值，热点优化与热、电、能耗阈值 | 目标全集 0.3「多核收益与满载交互」「质量与性能」「整机验收」；0.4「完整 C++、Go 与上游门」「完整 CPython 生态」 | 各阈值随所属任务：system/M08/T06、system/M08/T09 在 0.3「多核收益与满载交互」，system/M14/T14 在 0.3「质量与性能」，system/M14/T15 在 0.3「整机验收」，system/M07/T03、system/M07/T14 在 0.4「完整 C++、Go 与上游门」，system/M14/T03 在 0.4「完整 CPython 生态」 |
| OD-26 | 质量门参数：覆盖率下限余量、PERF-01 采样与阈值规则、模糊测试时间预算、压力时长 | 目标全集 0.3「质量与性能」「多核收益与满载交互」 | system/M17/T04、system/M17/T09、system/M17/T10 在 0.3「质量与性能」；system/M17/T05 在 0.3「多核收益与满载交互」 |
| OD-27 | 名单与归属：第三方移植项目、生态样例包、Lake 工程、其他库嵌套并行额度 | 目标全集 0.2「并行作业，Python 与 Lean 首样例」；0.4「完整 C++、Go 与上游门」「完整 CPython 生态」「Lean 与形式化工作台」 | system/M08/T05 在 0.2；system/M07/T15、system/M14/T12、system/M14/T05 分别在 0.4 的对应条目 |
| OD-28 | 外部规格与器件：R04/R05 器件选型，system/M14/T07 是否列入 system/M16/T06，system/M19/T00 主机 OS，IF-16、IF-15、CAP-20 规格 ADR | OD-K03 | 器件选型时间并入 OD-K03；主机 OS 随 system/M19/T00 进 0.2「R04 交互闭环」；IF-16、IF-15、CAP-20 随 system/M19/T01–T03 进 0.5 的对应条目；system/M14/T07 在 0.5「1.0 联合验收与整机流程」 |
| OD-29 | 远期证明范围：system/V02/T10 的 FFI ABI 集合，system/M08/T08 NOT OBSERVED 能否作 system/V03/T05 的证据，多核进展与公平性证明 | 目标全集 0.2「证明：上下文、用户拷贝与私有 VM」；0.3「证明：SMP 组合与进展」 | FFI 边界 ABI 集合是 0.2 条目的待决定项；system/V03/T05 在 0.3「证明：SMP 组合与进展」；进展义务登记随 system/V09/T00 在 0.2「证明门的预算、复用与进展登记」；system/M08/T08 在 0.2「SMP 内核与合并镜像」 |
| OD-30 | 里程碑调整：是否把 system/V00/T27–T30 等任务移入新里程碑，拆分 system/M16，重组 system/V02 | 失效 | 旧计划冻结，krepi 按阶段编号；这些任务的去向见任务对照 |
| OD-31 | system/M15/T00 是否保留现有 M05/M06 诊断套件经常驻路径的回归 | 失效 | 串口触发的诊断控制器与 Cargo feature profile 不搬运（ADR-0017 决策 13）；krepi/0.1/F04/T01 D2 在移植记录中列出不搬运的诊断控制器 |
| OD-32 | system/M08/T06 或 system/M08/T09 以 FAILED 关闭时的后续 | 目标全集 0.3「多核收益与满载交互」 | 随 system/M08/T06、system/M08/T09 |
