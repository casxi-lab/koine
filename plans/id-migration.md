# 编号与范围迁移

CAS 的 F/P 编号与全部旧版本迁移另见 [CAS 迁移表](cas-id-migration.md)；本文件保留 System 的历史重排。

本表解释旧记录如何定位当前 [System 计划](system.md)，不再维护任务状态。旧提交、证据正文、产物路径和原编号保留，当前状态迁移到 [System 项目](../progress/projects/system.md)。

## 项目与里程碑

Project 键仍为 `system`，显示名仍为 `casxi · System`，仓库仍为 `casxi-system`。M00–M03 的范围/编号保持；M04 收敛单核 BSP，M05 收敛微内核机制，M06 收敛基础服务，M07 收敛标准库。原先塞在 M04–M07 的其他必需交付分别迁入 M08–M14。

M04–M07 继续对应原 Linear UUID；名称/描述按新范围更新，M08–M14 使用新建 UUID，具体登记与回读见 [Linear 对应记录](../progress/linear.md)。原 M07 的运行时责任迁入 M14，不再同时在 M07 维护。已分出的 SMP、兼容环境和运行时均为平台最终关闭条件，没有因拆分变为可选。

## 逐项对照

| 原引用/范围 | 当前归属 | 保留或调整说明 |
| --- | --- | --- |
| 整体 M00–M06 | R00–R06 | 延续此前已采用的 R 编号，旧整体 M 不与 Project Milestone 混用。 |
| 早期 M01-01 / M01-02 | system/M00 / system/M01 | 历史 QEMU 启动与协作运行时，不改变原证据。 |
| system/M00–M03；M02-A–D | 原 Milestone 保留 | 已结案范围与原子项保留，不追造新 Task 或扩大成绩。 |
| M04 最小 UART、EL1/FDT、IRQ、MMU 探针 | system/M04/T00–T03 | 四项有限硬件结果各自保留；不折算为完整内核/缓存/全部 RAM。 |
| M04 完整内核/完整 RAM/缓存/RP1/诊断 | system/M04/T04–T07 | 未完成的单核 BSP 范围显式拆分。 |
| M04 SMP 板级门 | system/M08/T04 | 四核/共享缓存/内存/IPI/每核计时责任完整迁移，仍必需。 |
| M05-0 | system/M05/T00 | 诊断、契约与持久资源。 |
| M05-A | system/M05/T01 | 地址空间、EL0 与动态资源生命周期。 |
| M05-C | system/M05/T02 | 完整上下文；顺序早于调度但原证据编号不变。 |
| M05-B | system/M05/T03 | 单核调度、预算、join 与父子额度。 |
| M05-E 已通过 Thread/Endpoint/scalar/call-reply 子项 | system/M05/T04 | 仅这一有界子范围结案，不能把整个旧 E 标为完成。 |
| M05-E 通知/等待/用户取消与时钟 | system/M05/T05 | 未完成责任单列。 |
| M05-E copy/move 转授/撤权/失败回滚/控制预留 | system/M05/T06 | 未完成责任单列。 |
| M05-E shared buffer/队列 | system/M05/T07 | 未完成责任单列。 |
| M05-E 同步预算转借/优先级传播 | system/M05/T08 | 未完成责任单列。 |
| M05-D | system/M05/T09 | EL0 root、进程管理与通用静态装载。 |
| M05-F | system/M05/T10 | QEMU 用户态设备授权样例。 |
| M05-G | system/M05/T11 | 联合隔离回归、SDK 与性能测量入口。 |
| M05-H0 / H1 / H2 / H3 | system/M08/T00–T03 | 状态与同步、多核启动、并行分派/预算、跨核失效/回收；不是可选延期。 |
| M06-A / M06-B | system/M06/T00–T01，设备迁移 system/M06/T03 | 基础服务/恢复与文件；共同 PAL 基础明确为 system/M06/T02。 |
| M06-C | system/M09/T00 | 文档、变量、依赖快照与纯计算缓存。 |
| M06-D | system/M09/T01 与 system/M08/T05 | Job/PAL 与跨核 worker 分开；父总预算、取消/合并、嵌套并行要求保留。 |
| M06-E / M06-F | system/M09/T02–T03 | 图形输入和真实服务/GUI 闭环。 |
| M06 文件持久化/升级恢复；R06 系统责任 | system/M06/T04–T05 | 明确 Task；真实介质/掉电/电源流程仍需 R05/R06 跨组件证据。 |
| SL-00 | system/M07/T00 | 全量标准/ABI/环境依赖审计提前做；不只审计原生最小库。 |
| SL-01 / SL-02 / SL-03 / SL-04 | system/M07/T01–T04 | CRT、标准库切片、完整常用语义与源码移植、真实 std UI/CAS。 |
| SL-05 | system/M10/T00–T01、system/M10/T03 | POSIX/GNU、shell 与包含网络接口的完整矩阵。 |
| SL-06 | system/M11/T00–T01 | 动态 ELF/共享库与插件寿命。 |
| SL-07 | system/M10/T02 | Linux syscall 和未修改静态/动态二进制兼容。 |
| SL-08 | system/M12/T00–T02 | 设备/协议栈、TLS/信任、实际联网与恢复。 |
| SL-09 | system/M13/T00–T01 与 system/M14/T05 | 桌面框架与 Lean/Lake 分开验收，原生与 Linux 路径保留。 |
| RT-00 / RT-01 / RT-02 | system/M14/T00–T02 | 真实引擎审计、主机基准、目标平台样例。 |
| RT-03 | system/M14/T06 | 真实运行时和适用 std 应用链路通过后的稳定兼容门。 |
| PY；PF-C/PF-R/PF-K | system/M14/T03；system/M14/T04 | 技术验收门名称保留，Task 承担状态；编译/运行/检查仍分别记录。 |
| M07 实际并行与 1/2/4 核收益 | system/M08/T06 | 真实多作业与作业内并行、满载 GUI/取消联合验收。 |
| M07 完整平台/CAS/绘图/设备联合验收 | system/M14/T07 | 收敛所有必需平台门，组件自身功能不由 System 替代。 |
| 热点汇编与协同优化 | R02 参考/负载；system/M05/T02、M07/T03、M08、M14/T07 | 归入既有责任；差分、ABI、抢占/迁移、微基准和完整负载全部保留。 |

## 依赖与证据处理

上述 2026-10-09 功能任务迁移采用 `project/Mnn/Tnn`；独立验证任务采用 `project/Vnn/Tnn`，见下节。计划表定义依赖，旧 A/B/C、H0、SL、RT 仅在本迁移表和历史记录出现；PY/PF/MK/PERF 继续作为技术验收准则。旧范围拆成多个任务时，每个未完成部分继续开放；已经通过的范围只在精确对应的 Task 中结案。

较窄的 M05/M07 可以独立结案，不等于完整平台结案。system/M14/T07 明确依赖多核、完整兼容环境、网络、桌面与基础服务，CAP-22/23 也各自保留完整要求。R00–R06 不承担所有后期能力的最终关闭。

本地重排先提交为 `70e97c0`；随后按用户授权完成 Linear 管理摘要同步，沿用原 ID 更新范围并补齐缺失里程碑。远程实体和完整回读见 [Linear 登记](../progress/linear.md)；61 个 Task 的依赖/验收定义保留在本计划，远程只登记编号范围，未创建为 Issue。


## 内核形式化独立里程碑

2026-10-11（America/Los_Angeles）：形式化采用独立编号序列 V，与功能路线 M 并行。首批五个里程碑保留原范围，原 system/M15–M19 分别改为 system/V00–V04，每个里程碑的任务从 T00 编号。此前本地曾把独立编号误解成合并一个 V00；用户澄清后已纠正，该临时编号仅用于解释历史记录，不再作为活动任务。27 项任务的技术范围、具体依赖、已完成状态与证据保持，未同步 Linear。

| 初始规划 | 临时误合并编号 | 当前编号 | 里程碑 |
| --- | --- | --- | --- |
| system/M15/T00–T05 | system/V00/T00–T05 | system/V00/T00–T05 | 形式化工程与对象生命周期 |
| system/M16/T00–T05 | system/V00/T06–T11 | system/V01/T00–T05 | 权限、IPC 与预算顺序精化 |
| system/M17/T00–T04 | system/V00/T12–T16 | system/V02/T00–T04 | 内存、架构与系统安全 |
| system/M18/T00–T05 | system/V00/T17–T22 | system/V03/T00–T05 | SMP 并发与跨核回收 |
| system/M19/T00–T03 | system/V00/T23–T26 | system/V04/T00–T03 | 二进制对应与发布证明边界 |

原 M15/T00、T01 的 COMPLETE / PASS 保留在 V00/T00、T01；原 T03、T04 的提取探测保留在 V00/T03、T04，不能因编号调整升级为证明完成。迁移时 V00 为 IN PROGRESS / QUALIFIED，V01–V04 为 PLANNED / NOT RUN。每个里程碑独立验收，某项通过不自动关闭其他验证范围。

V00–V04 是首批范围，后续随着 System 的进展继续推进并增加 V05、V06……；按 [滚动扩展规则](system.md#随-system-进展滚动扩展) 登记具体成果与依赖，不预建空里程碑。权威计划与状态见 [V 系列](system.md#形式化验证里程碑序列)、[项目页](../progress/projects/system.md#形式化验证里程碑状态)。本次仅调整规划管理，没有重跑或改写实现/证明收据。

本次编号核对通过：与初始五范围逐项比较，88 项 System 任务的名称、具体依赖和验收正文只改变编号，状态/证据列保持；27 项形式化任务按 6/6/5/6/4 分布到 V00–V04。文档检查通过 20 个里程碑（15 个功能与 5 个形式化）、88 项任务，编号检查器 10 项行为测试与空白检查通过。

## 2026-10-31 计划缺口补充

2026-10-31（America/Los_Angeles）：按 [ADR-0015](../docs/decisions/0015-system-plan-gap-closure.md)，原 system/M15–M19 重新分配给五个功能里程碑：M15 通用内核机制与常驻系统、M16 Pi 5 设备平台与 DMA、M17 工程质量门与验证基建、M18 持久化、包与更新安全、M19 主机集成、交换与采集。2026-10-31 之前的记录（包括 ADR-0013 与 2026-10-26 的 Rust 改写方案）中的 system/M15–M19 一律按上节指已改为 V00–V04 的旧范围；阅读历史记录时以记录日期区分。形式化新增 V07–V09。审阅依据见 [计划缺口审阅](../progress/history/system/2026-10-31-plan-gap-review.md)。

下列范围或责任从原位置移出。原任务已有的状态与证据留在原任务，不随范围迁移；新建任务从 PLANNED / NOT RUN 开始，承接范围的既有任务保持原状态。

| 原位置 | 移出的范围或责任 | 承接任务 |
| --- | --- | --- |
| system/M04/T07 | 原写“完整 USB/显示/网络另验”的设备驱动 | system/M16/T02–T04、system/M12/T00 |
| system/M07/T00 | 首个入口与初始 sysroot 配置的有界冻结（结论计入 T00，不关闭 T00；同受 ADR-0013 决策 6 暂停） | system/M07/T05 |
| system/M07/T02 | Go 原生目标与 goroutine 切片 | system/M07/T06 |
| system/M07/T03 | 同地址空间多线程、每线程栈/静态 TLS/errno/析构与同步、原子后端 | system/M07/T07 |
| system/M07/T03 | glibc Casxi sysdeps、NPTL、rtld 与动态 TLS 模型 | system/M07/T08 |
| system/M07/T03 | C++ 异常/RTTI/展开/I/O 与 Go G/M/P、GC、栈增长、抢占、netpoll、cgo | system/M07/T09 |
| system/M07/T03 | 需要进程、信号、网络或 shell 的上游测试 | system/M10/T03 |
| system/M09/T02 | 真实显示与输入设备接入 | system/M09/T06 |
| system/M13/T01 | 未修改 Linux 桌面程序路径 | system/M13/T02 |
| system/M14/T00 | 首个垂直样例引擎配置的有界冻结（结论计入 T00，不关闭 T00；同受 ADR-0013 决策 6 暂停） | system/M14/T08 |
| system/M14/T05 | 未修改 Linux 版 Lean/Lake 路径 | system/M14/T09 |
| system/M20/T02 | 仍被 Pi 5 运行器导入闭包使用的 Python 模块的删除 | system/M20/T04 |
| system/V00/T02 | CI、runner 与远端 required 保护 | system/V07/T05 |
| system/V02/T02 | 原生线程与 FFI 的扩展上下文义务（超出 system/M07/T05 冻结范围的部分） | system/V02/T10 |
| system/M01 记录的宿主时间派生模式失败（COMPLETE / QUALIFIED 保留） | 根因定位与回归 | system/M17/T06 |
| system/M06/T03 记下的首次 DMA 停止、一致性与引用排空门 | 由开放任务执行 | system/M16/T00 |
| system/V05 写下的工具升级再资格规则 | 由开放任务执行 | system/V07/T00 |
| system/V06/T01–T02 写下的 T05 扩展前准入迁移 | 由开放任务执行 | system/V07/T02 |

已结案任务正文（如 system/V05、system/V06/T02）中“CI/远端保护由 V00/T02 验收”的表述，自本日起由 system/V07/T05 承接；已结案任务的文字与结论不改写。依赖改接（例如 M07/T01 改依赖 M07/T05 与 M15/T00，M10/T02 不再依赖 M10/T03，V03/T05 改依赖 M08/T07）只改变验收顺序，以 [System 计划](system.md) 任务表为准。
