# 编号与范围迁移

CAS 的 F/P 编号与全部旧版本迁移另见 [CAS 迁移表](cas-id-migration.md)；本文件保留 System 的历史重排。

本表解释旧记录如何定位当前 [System 计划](archive/system.md)，不再维护任务状态。旧提交、证据正文、产物路径和原编号保留，当前状态迁移到 [System 项目](../progress/archive/system.md)。

## 项目与里程碑

Project 键仍为 `system`，显示名仍为 `casxi · System`，仓库仍为 `casxi-system`。M00–M03 的范围/编号保持；M04 收敛单核 BSP，M05 收敛微内核机制，M06 收敛基础服务，M07 收敛标准库。原先塞在 M04–M07 的其他必需交付分别迁入 M08–M14。

M04–M07 继续对应原 Linear UUID；名称/描述按新范围更新，M08–M14 使用新建 UUID，具体登记与回读见 [Linear 对应记录](../../progress/linear.md)。原 M07 的运行时责任迁入 M14，不再同时在 M07 维护。已分出的 SMP、兼容环境和运行时均为平台最终关闭条件，没有因拆分变为可选。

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

本地重排先提交为 `70e97c0`；随后按用户授权完成 Linear 管理摘要同步，沿用原 ID 更新范围并补齐缺失里程碑。远程实体和完整回读见 [Linear 登记](../../progress/linear.md)；61 个 Task 的依赖/验收定义保留在本计划，远程只登记编号范围，未创建为 Issue。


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

V00–V04 是首批范围，后续随着 System 的进展继续推进并增加 V05、V06……；按 [滚动扩展规则](archive/system.md#随-system-进展滚动扩展) 登记具体成果与依赖，不预建空里程碑。权威计划与状态见 [V 系列](archive/system.md#形式化验证里程碑序列)、[项目页](../progress/archive/system.md#形式化验证里程碑状态)。本次仅调整规划管理，没有重跑或改写实现/证明收据。

本次编号核对通过：与初始五范围逐项比较，88 项 System 任务的名称、具体依赖和验收正文只改变编号，状态/证据列保持；27 项形式化任务按 6/6/5/6/4 分布到 V00–V04。文档检查通过 20 个里程碑（15 个功能与 5 个形式化）、88 项任务，编号检查器 10 项行为测试与空白检查通过。

## 2026-10-31 计划缺口补充

2026-10-31（America/Los_Angeles）：按 [ADR-0015](../../docs/decisions/0015-system-plan-gap-closure.md)，原 system/M15–M19 重新分配给五个功能里程碑：M15 通用内核机制与常驻系统、M16 Pi 5 设备平台与 DMA、M17 工程质量门与验证基建、M18 持久化、包与更新安全、M19 主机集成、交换与采集。2026-10-31 之前的记录（包括 ADR-0013 与 2026-10-26 的 Rust 改写方案）中的 system/M15–M19 一律按上节指已改为 V00–V04 的旧范围；阅读历史记录时以记录日期区分。形式化新增 V07–V09。审阅依据见 [计划缺口审阅](../progress/history/system/2026-10-31-plan-gap-review.md)。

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

已结案任务正文（如 system/V05、system/V06/T02）中“CI/远端保护由 V00/T02 验收”的表述，自本日起由 system/V07/T05 承接；已结案任务的文字与结论不改写。依赖改接（例如 M07/T01 改依赖 M07/T05 与 M15/T00，M10/T02 不再依赖 M10/T03，V03/T05 改依赖 M08/T07）只改变验收顺序，以 [System 计划](archive/system.md) 任务表为准。

## 2026-11-01 任务边界改写

2026-11-01（America/Los_Angeles）：按 [ADR-0016](../../docs/decisions/0016-system-task-scoping.md)，System 计划的任务表改为六列格式（交付物、验收依赖、完成判据、不含、预算），开放任务限定范围，启动条件尚远的任务改为纲要，捆绑多个无关交付的任务拆分。改写前的原文见 [计划归档](../progress/history/system/2026-11-01-plan-archive.md)。原任务已有的状态与证据留在原任务，新编号从 PLANNED / NOT RUN 开始；任务没有跨里程碑移动，也没有新增里程碑。

### 新增编号

| 新编号 | 来源 | 交付物 |
| --- | --- | --- |
| system/M07/T10 | system/M07/T08 | glibc rtld 的静态与动态 TLS 基础：新线程上 general/local-dynamic 与 TLSDESC 的分配与回收 |
| system/M07/T11 | system/M07/T08 | newlib 与 glibc 并存与选择规则（一页文档）及构建选择开关 |
| system/M07/T12 | system/M07/T09 | Go 运行时扩展：G/M/P、GC、栈增长与异步抢占，经统一熵与挂钟接口接入 |
| system/M07/T13 | system/M07/T09 | Go netpoll 与 cgo：net 包与 cgo 可用的 Go 端口 |
| system/M07/T14 | system/M07/T03 | Go 标准库冻结包测试清单的汇总通过报告，不含新实现 |
| system/M07/T15 | system/M07/T03 | 冻结名单第三方源码项目的 Casxi 移植与选定自带测试记录 |
| system/M08/T08 | system/M08/T07 | Transaction、Publication、停止邮箱 3 个 litmus 在 Pi 5 四核上的结果计数表 |
| system/M08/T09 | system/M08/T06 | Pi 5 四核满载下真实 GUI 输入→呈现与取消→终态的 p50/p95/p99/max 时延报告 |
| system/M09/T07 | 从 system/M09/T03 拆出 | 真实 UI 与设备闭环（R04 System 侧）：casxi-ui 固定提交在 Pi 5 开发显示与登记型号 USB 键盘上的收据 |
| system/M09/T08 | 从 system/M09/T02 拆出 | 焦点代次、固定语义命令集、系统剪贴板与视图生命周期协议及 SDK（EL0） |
| system/M09/T09 | 从 system/M09/T00 拆出（IF-12 中超出 v0 的部分） | IF-12 类型化共享值模式与受控重算：版本化值编码、循环依赖诊断与供撤销使用的提交历史 |
| system/M10/T05 | 新增（承接原 M10 隐含的“已冻结全量矩阵”产出） | POSIX/GNU/Linux 基线选型提案与机器可读冻结清单（casxi-build），清单经负责人批准 |
| system/M10/T06 | 从 system/M10/T00 拆出 | 文件、内存映射、locale 与时间语义：T05 清单 fs 与 locale-time 族映射到 system/M06/T01 文件服务与 glibc |
| system/M10/T07 | 从 system/M10/T02 拆出 | 未修改的动态链接 AArch64 Linux 程序：经 glibc ld.so 运行 T05 清单列出的动态程序集 |
| system/M10/T08 | 从 system/M10/T02 拆出 | Linux 网络 syscall：T05 清单 linux-net 族与清单列出的网络程序 |
| system/M12/T03 | 从 system/M12/T00 拆出 | IPv6 与 DNS：选定协议栈上的 IPv6 TCP/UDP 与 getaddrinfo 存根解析器 |
| system/M12/T04 | 从 system/M12/T00 拆出 | Pi 5 RP1 以太网 EL0 驱动：DMA 经 system/M16/T00、system/M16/T09 授权，接入 T00 的网络服务 |
| system/M12/T05 | 从 system/M12/T01 拆出 | 网络校时：SNTP 客户端经受信服务写入 system/M16/T05 挂钟 |
| system/M12/T06 | 新增（原 T00、T01 隐含的选型） | 网络协议栈与 TLS/密码库选型比较提案（casxi-build 提案文档），结果为负责人决策 |
| system/M13/T03 | 新增（原 T00 隐含的选型） | 桌面框架、显示协议与渲染后端选型比较提案（casxi-build 提案文档），结果为负责人决策 |
| system/M13/T04 | 从 system/M13/T00 拆出 | SDK 打包：框架 sysroot、模板工程与开发文档，模板工程交叉构建并在 QEMU 运行 |
| system/M14/T10 | system/M14/T02 | 主机 Lean→C 交叉编译的静态 ELF 在 QEMU 与 Pi 5 运行的 Lean 垂直样例记录 |
| system/M14/T11 | system/M14/T03 | 目标上 venv、ensurepip 与 pip 的安装、卸载与隔离构建记录（离线 wheelhouse 与 TLS 索引） |
| system/M14/T12 | system/M14/T03 | C/C++ 原生扩展的设备上构建与导入，及冻结生态样例包的安装、导入与运行记录 |
| system/M14/T13 | system/M14/T03 | 完整配置 CPython 的 I/O、异常、停止、堆耗尽、重复回收与 GUI 联动、保存重开场景记录 |
| system/M14/T14 | system/M14/T07 | 热点优化准入记录：Rust/内建函数/汇编差分、ABI、抢占与迁移检查及 Pi 5 微基准 |
| system/M14/T15 | system/M14/T07 | 整机热、电源与能耗联合验收记录（与 R05/R06 联验） |
| system/M15/T08 | system/M15/T00 | src/abi 单一 SVC 分派表与入库的 v1 操作号清单（op、版本、参数、错误码），常驻路径只经此表分派 |
| system/M15/T09 | system/M15/T00 | root 凭受权 capability 创建 endpoint、notification 与子进程的 3 组 syscall，登记于 v1 分派表 |
| system/M15/T10 | system/M15/T01 | 每进程一张 capability 句柄表，覆盖开工记录列出的对象类型，取代逐控制器句柄表 |
| system/M15/T11 | system/M15/T02 | 单核私有 futex wait、wake、timeout 与容量 K 的 wait set syscall，附 Rust QEMU 套件 |
| system/M15/T12 | system/M15/T03 | 分块 copyin/copyout、有上限的 NUL 结尾字符串与 iovec 拷贝，并在 EL1 启用 PAN |
| system/M15/T13 | system/M15/T06 | 单一 cache-on 镜像同时启用 SMP 与 UART、SD、RP1、VirtIO 设备路径，移除编译期互斥 |
| system/M16/T09 | system/M16/T00、system/M16/T07 | RP1 子设备的 PCIe 入站窗口与 bus master 按设备授权，并确定首个中断配置 |
| system/M16/T10 | system/M16/T00 | Pi 5 EL0 SDHCI ADMA2 驱动，经 system/M16/T00 的 DMA 授权在已登记的 64 MiB 区间读写 |
| system/M16/T11 | system/M16/T02 | PSCI SYSTEM_RESET 与 SYSTEM_OFF 作为受权 EL1 调用，只在 power-ready 回执后执行 |
| system/M16/T12 | system/M16/T02 | EL0 硬件看门狗驱动：supervisor 按写定周期喂狗，挂死时硬件复位 |
| system/M17/T08 | system/M17/T01 | unsafe、kernel-state、ELF 与内核栈四个清单检查器的 Rust 版本，作为 `cargo xtask check` 必经步骤 |
| system/M17/T09 | system/M17/T04 | EL1 不可信输入入口的模糊或属性测试与入库语料 |
| system/M17/T10 | system/M17/T04 | 以 system/M08/T07 的合成负载在 QEMU 1/2/4 核按固定时长运行的长时压力与资源归零门 |
| system/M17/T11 | system/M17/T06 | system/M01 宿主时间派生模式计数倒退失败的诊断构建、复现收据与根因记录 |
| system/M20/T06 | system/M20/T03 | system/M20/T03 清单中不需 pyscan 的记录校验器的 Rust 版本 |
| system/M20/T07 | system/M20/T03 | pyscan 模块与 system/M20/T03 清单中需 pyscan 的校验器的 Rust 版本 |
| system/M20/T08 | system/M20/T04 | `tests/runtime` 下 qualify.py 宿主驱动的 Rust 版本，解释器内夹具保留并由 Rust 启动 |
| system/V00/T27 | system/V00/T05 | 创建与代次精化目标：bootstrap_kernel、create_pair、create_process_with_thread、create_thread |
| system/V00/T28 | system/V00/T05 | 终止、静止与等待连接的精化目标：exit/terminate/fault/stop/finish/quiesce 入口 |
| system/V00/T29 | system/V00/T05 | 关联表、回收与引用账本的精化目标，以及调用方与外部义务表 |
| system/V00/T30 | system/V00/T05 | 对象池有限轨迹定理：步关系为 V00 已证生命周期转移与既有等待操作的并集 |
| system/V01/T07 | system/V01/T03 | notification-join 目标：notifications/ 与 objects/joins/ 的一次消费与引用责任 |
| system/V01/T08 | system/V01/T03 | call/join 依赖图无环定理：以 system/V01/T03、system/V01/T07 的转移为步关系 |
| system/V02/T11 | system/V02/T02 | usercopy 目标：src/user/ 的用户地址、长度与权限校验 |
| system/V02/T12 | system/V02/T02 | 返回状态目标：SVC/异常入口的返回状态验证与异常域 |
| system/V02/T13 | system/V02/T05 | loader-validate 目标：loader::validate、段校验与 EL1 对 EL0 装载请求的复验 |
| system/V02/T14 | system/V02/T07 | 封存目标：mmu/direct.rs 的 2MiB 块拆分/合并与共享帧映射封存 |
| system/V02/T15 | system/V00/T05 | execution 接合目标：创建 prepare、finish/suspend、quiesce 顺序与 CPU 切换结清 |
| system/V03/T07 | system/V03/T04 | 跨核回收组合精化：Retirement、TLBI 确认与设备/引用排空连接真实持有者与 `execution/retirement` |
| system/V04/T06 | system/V04/T01 | 二进制对应方法比较提案与三函数试点收据，结论由负责人以 ADR 决定 |
| system/V09/T01 | system/V09/T00 | required 定理：单核调度在声明周期额度下控制线程的有界等待 |
| system/V09/T02 | system/V09/T00 | required 定理：取消后等待记录与引用在有限步内排空，reap 可执行 |

### 范围与依赖变化

下列条目逐项记录原任务移出的范围及其承接任务、依赖改接和判据收窄；条目中的“原”指改写前的计划原文。承接任务以现行计划任务行为准；验收依赖的逐项改接见本节末的依赖改接表。

- system/M04/T07：改为有界板级诊断任务 D1–D6（固定两个故障的符号化、≤40 项勘误清单、板级说明、10 次冷启动、当前 EEPROM 与已验负载所用固件的对照及不复验范围）（勘误规避与此后 EEPROM 升级的复验改为按触发检查新建 S 级任务；温控归 system/M16/T02，复位/看门狗归 system/M16，HIL 自动化归 system/M17/T02，次核归 system/M08/T04）
- system/M08/T01：改为当前 main 候选上 kernel/smp 与 --el2 的关闭收据 D1–D5（跨核分派归 system/M08/T02，回收归 system/M08/T03，SMP 与设备 profile 合并归 system/M15/T13，system/V03/T00、system/V03/T03 证明独立关闭）
- system/M08/T02：改为 ≤12 行冻结矩阵与关闭收据 D1–D6（运行中动态创建与栈槽归 system/M15/T02、system/M08/T07；任意共享撤权归 system/M15/T03；SMP 下服务 teardown 归 system/M15/T13；CAS 夹具的 Pi 5 运行归 system/M08/T04；证明、门恢复与工具修复归 system/V03、system/V07；矩阵外竞争需负责人批准新增）
- system/M08/T03：改为 ≤10 行冻结回收矩阵与关闭收据 D1–D5（受权 VM 与任意撤权归 system/M15/T03、system/M08/T07；动态栈槽回收归 system/M08/T07；DMA 在途撤销归 system/M16/T00；弱内存归 system/M08/T08 与 system/V03；“此门前仅允许固定映射探针”改为本节约束）
- system/M08/T04：改为 Pi 5 四核上运行 T02/T03 矩阵标注行（≤8 行）的三次冷启动收据 D1–D6，D1 由既有固定映射四核收据勾选（SMP 与设备 profile 合并归 system/M15/T13；动态负载归 system/M08/T07；litmus 归 system/M08/T08；复位/看门狗/降频归 system/M16）
- system/M08/T05：改为纲要（收益归 system/M08/T06，时延归 system/M08/T09；其他库的嵌套并行额度列为负责人决策；过热降并行度归 system/M16/T08）
- system/M08/T06：改为纲要，只保留 Pi 5 无界面 1/2/4 核收益报告，PASS 或 FAILED 均结案，system/M08 退出要求 PASS（FAILED 时里程碑保持未关闭，后续优化由负责人决定）（满载 GUI/取消时延拆至 system/M08/T09；依赖 system/M07/T04 移至 system/M08/T09，新增依赖 system/M09/T04）
- system/M08/T07：改为纲要，只保留内核级多核负载，迁移/取消/ASID 复用专项引用 T02/T03 矩阵行（Pi 5 硬件 litmus 拆至 system/M08/T08）
- system/M08/T08：新增，自 system/M08/T07 拆出 Pi 5 Transaction/Publication/停止邮箱 litmus；“去屏障版本须观察到重排”改为计数，NOT OBSERVED 时最多换一次备选布局
- system/M08/T09：新增，自 system/M08/T06 拆出 Pi 5 四核满载下真实 GUI/取消 p50/p95/p99/max 时延测量（纲要；与 system/M08/T06 同为 PASS 才满足 system/M08 退出条件）
- system/M07/T00：改为“登记与分派”有界结案（单一登记簿 ≤300 行、逐行 KNOWN/HANDOFF/UNKNOWN、负责人决策清单；输入含开工时已 COMPLETE 的 system/M07/T05 清单；HANDOFF 到纲要行时写“纲要”），保持暂停（POSIX/GNU/Linux、shell、动态库、网络/TLS、桌面与 Lean/Lake 行 HANDOFF 到 system/M10–system/M14 接收任务；各运行时配置冻结进入 system/M07/T06、system/M07/T07 的 D1 及 system/M07/T08、system/M07/T09、system/M07/T12 纲要；补丁与宿主执行归接收任务；选型进入决策清单）
- system/M07/T01：改为 SDK 清单与三个 sysroot 重建、经 root 运行三个既有消费者、Pi 5 三次冷启动、IF-21 第 1、2、4–7 项检查五条判据（Go 入口/runtime 契约移至 system/M07/T06；线程组契约与运行中线程归 system/M15/T02、system/M07/T07；ELF 格式扩展与动态链接归 system/M11/T00）
- system/M07/T02：改为冻结 API 清单并经 system/M07/T01 入口在 QEMU 与 Pi 5 重跑既有三个切片（线程、C++ 异常/iostream、glibc、上游套件分别归 system/M07/T07、system/M07/T09、system/M07/T08、system/M07/T03）
- system/M07/T03：缩为 Rust/C/C++ 上游汇总纲要，移除依赖 system/M07/T06（Go 上游拆至 system/M07/T14；第三方源码移植拆至 system/M07/T15；进程/信号/网络/shell 测试仍归 system/M10/T03）
- system/M07/T04：改为纲要，冻结场景 ≤6 项，IF-21 第 8 项保留（Job 并行归 system/M08/T05；E05/E06 与多核收益归 system/M08/T06；CAS/UI 功能归 casxi-cas、casxi-ui）
- system/M07/T05：改为冻结行集合（≤100 行）逐行处置，“范围内无 AUDIT_OPEN”改为 KNOWN/HANDOFF/UNKNOWN，保持暂停（未知项登记发现；glibc、线程、Go、C++ 异常分别留在 system/M07/T08、system/M07/T07、system/M07/T06、system/M07/T09）
- system/M07/T06：加冻结配置、样例、包清单、GC 与异步抢占关闭等判据，接收原 system/M07/T01 的 Go 入口/栈/runtime 依赖契约（cgo/netpoll 归 system/M07/T13；并发 GC、栈增长、异步抢占归 system/M07/T12；上游归 system/M07/T14）
- system/M07/T07：冻结 pthread API（≤20）、原子后端与上游测试 ID（≤60），IF-21 第 2、4 项保留（cancel、robust/PI、调度与亲和性归 system/M10/T00；动态 TLS 归 system/M07/T10；NPTL 归 system/M07/T08）
- system/M07/T08：缩为静态 glibc（sysdeps、NPTL、静态 TLS）纲要（rtld 与动态 TLS 拆至 system/M07/T10；newlib 并存规则拆至 system/M07/T11）
- system/M07/T09：缩为 C++ 异常/RTTI/iostream 纲要，移除依赖 system/M07/T06、system/M15/T04、system/M16/T05（Go G/M/P、GC、栈增长、异步抢占与熵/挂钟接入拆至 system/M07/T12；netpoll 与 cgo 拆至 system/M07/T13）
- system/M07/T10：新增纲要，承接原 system/M07/T08 的 rtld 静态与动态 TLS 基础（通用动态装载仍归 system/M11/T00）
- system/M07/T11：新增纲要，承接原 system/M07/T08 的 newlib/glibc 并存与选择规则
- system/M07/T12：新增纲要，承接原 system/M07/T09 的 Go G/M/P、GC、栈增长、异步抢占与统一熵/挂钟接入
- system/M07/T13：新增纲要，承接原 system/M07/T09 的 Go netpoll 与 cgo，并显式依赖 system/M12/T00
- system/M07/T14：新增纲要，承接原 system/M07/T03 的 Go 上游套件汇总
- system/M07/T15：新增纲要，承接原 system/M07/T03 的实际第三方源码移植（名单 ≤3 个，经负责人确认）
- system/M14/T00：改为“登记与分派”有界结案（登记簿 ≤300 行；输入含开工时已 COMPLETE 的 system/M14/T08 清单；HANDOFF 到纲要行时写“纲要”；不在冻结输入内的生态组件，其来源与许可由 system/M14/T03、system/M14/T05、system/M14/T12 细化时写入 D1），保持暂停（模块深映射、补丁、宿主/guest 执行与源码自举归 system/M14/T03、system/M14/T11、system/M14/T12；引擎、Pygments、信任 backend、Lean 库集进入负责人决策清单）
- system/M14/T01：有界化为五条判据，可复用 2026-10-11 主机收据（完整库集与资源压力归 system/M14/T03、system/M14/T05；目标机运行归 system/M14/T02、system/M14/T10）
- system/M14/T02：缩为 Python 垂直样例纲要（Lean 垂直样例拆至 system/M14/T10）
- system/M14/T03：缩为 CPython 原生构建与标准库矩阵纲要，移除依赖 system/M09/T03、system/M11/T01、system/M12/T01、system/M10/T04，新增 system/M14/T00、system/M16/T05（venv/pip/隔离构建拆至 system/M14/T11；原生扩展与生态样例拆至 system/M14/T12；交互与 GUI 门拆至 system/M14/T13）
- system/M14/T04：改为纲要，依赖 system/M14/T02 改为 system/M14/T10，冻结样例 ≤12 个（形式化系统选择列为负责人决策）
- system/M14/T05：改为纲要，Lake 工程经负责人确认后冻结（库集扩展列为负责人决策）
- system/M14/T06：改为纲要，新增依赖 system/M07/T14、system/M07/T15（原经 system/M07/T03 覆盖的 Go 与源码移植路径；“必需缺依赖落实”改为登记发现）
- system/M14/T07：改为只重跑、不实现的纲要，出现失败行即停止上报，以 QUALIFIED 关闭须负责人 ADR，新增依赖 system/M14/T12、system/M14/T13（热点优化准入拆至 system/M14/T14；整机热/电源/能耗与 R05/R06 联验拆至 system/M14/T15）
- system/M14/T08：改为有界冻结（引擎由负责人 ADR 决定、闭包从 2026-10-11 主机构建产物机械导出而不新做宿主构建、逐行处置），保持暂停（闭包外模块归 system/M14/T03；pip 归 system/M14/T11；原生扩展归 system/M14/T12；Lake 与库集归 system/M14/T05）
- system/M14/T09：改为纲要（兼容层修复归 system/M10/T02、system/M10/T07）
- system/M14/T10：新增纲要，承接原 system/M14/T02 的 Lean 垂直样例
- system/M14/T11：新增纲要，承接原 system/M14/T03 的 venv、包安装与隔离构建
- system/M14/T12：新增纲要，承接原 system/M14/T03 的原生扩展与真实生态样例
- system/M14/T13：新增纲要，承接原 system/M14/T03 的 I/O、源位置异常、停止、堆耗尽、重复回收、GUI 联动与保存重开
- system/M14/T14：新增纲要，承接原 system/M14/T07 的热点优化准入
- system/M14/T15：新增纲要，承接原 system/M14/T07 的整机热/电源/能耗与 R05/R06 联验
- system/M09/T00：交付物定为文档服务 v0（主机与设备共用源码的文档模型库、EL0 文档服务、doc-format v0 规格），判据改为 D1–D6，预算 M；≤3 PR（类型化值模式、受控重算与撤销所需提交历史移至 system/M09/T09；掉电恢复归 system/M18/T00；撤销命令归 casxi-ui）
- system/M09/T01：改为 Job 服务 v0 与 worker 接口表（≤10 个调用），判据 D1–D6，依赖加 system/M06/T00，预算 M；≤4 PR（语言引擎 PAL 归 system/M14/T02 起；流式设备数据归 system/M19/T02；视图订阅归 system/M09/T08；跨核 worker 池归 system/M08/T05）
- system/M09/T02：收窄为离屏 surface 与位图/字形资源上传协议，改为纲要（焦点代次、语义命令、剪贴板、分屏区域、版本化交互合并与批量结果移至 system/M09/T08；排版、撤销与分屏布局归 casxi-ui）
- system/M09/T03：收窄为 QEMU 协议闭环并改为纲要，依赖去掉 system/M09/T06、加 system/M09/T08（真实 UI 与设备、例 2 绘图、Pi 5 与时延阈值门移至 system/M09/T07）
- system/M09/T04：判据改为 D1–D6，重复次数定为 100，容量放宽只限调整常量，预算 M；≤3 PR，保留 IF-21 第 5、6 项（装载结构改动按 TS-07 第 3 项上报负责人；持久卷装载归 system/M15/T07）
- system/M09/T05：改为纲要，IF-17 检查点写成四类入口同一钩子、默认放行、注入拒绝策略时拒绝的测试；停止时延只记录（阈值门在 system/M09/T07；网络入口接入归 system/M12/T02）
- system/M09/T06：改为纲要，依赖加 system/M09/T08（驱动缺陷归 system/M16/T03、system/M16/T04；产品屏与键盘在 IF-04/IF-05 选型后另立任务）
- system/M09/T07：新增，从 system/M09/T03 拆出真实 UI 与设备闭环（R04 System 侧）与时延阈值门，纲要
- system/M09/T08：新增，从 system/M09/T02 拆出焦点、语义命令、剪贴板与视图生命周期协议，纲要
- system/M09/T09：新增，承接原 system/M09/T00 “变量与依赖”中超出 v0 的 IF-12 类型化值、受控重算与撤销所需提交历史，纲要
- system/M10/T00：收窄为进程、线程与信号族并改为纲要，依赖加 system/M10/T05，保留 IF-21 第 3、8 项（文件、mmap、locale 与时间移至 system/M10/T06；“已冻结全量矩阵”的产出移至 system/M10/T05）
- system/M10/T01：改为纲要，shell 与工具名单由 system/M10/T05 冻结，依赖加 system/M10/T06（本机编译仍归 system/M10/T04）
- system/M10/T02：收窄为 Linux ABI 入口与静态程序集并改为纲要，依赖去掉 system/M11/T01、system/M12/T00，加 system/M10/T06（动态程序移至 system/M10/T07；网络 syscall 移至 system/M10/T08）
- system/M10/T03：改为只复跑的汇总门纲要，清单来源为 system/M10/T05，依赖加 system/M10/T04、system/M10/T07、system/M10/T08（实现与修复归各族任务；system/M07/T03 转入测试按 system/M10/T05 规则界定）
- system/M10/T04：改为纲要，工具链单一选型改为负责人决策（pip、PF-C、Lake 消费验收归 system/M14/T03–system/M14/T05；Rust/Go 板上工具链列为负责人决策）
- system/M10/T05：新增，POSIX/GNU/Linux 基线选型提案与冻结清单（选定组件的来源与许可登记归首个使用它的 system/M10 任务 D1；接口语义审计不做；暂停范围的这一延伸待负责人确认，见项目页 OD-08）
- system/M10/T06：新增，从 system/M10/T00 拆出文件、mmap、locale 与时间族
- system/M10/T07：新增，从 system/M10/T02 拆出未修改的动态 Linux 程序
- system/M10/T08：新增，从 system/M10/T02 拆出 Linux 网络 syscall
- system/M11/T00：改为纲要，采用 system/M07/T08 的 glibc ld.so，依赖显式加 system/M15/T03，auxv、搜索与重定位类型写成冻结清单（dlopen 归 system/M11/T01；动态 TLS 分配归 system/M07/T10；ld.so 扩展按 system/M10/T05 清单归属）
- system/M11/T01：改为纲要，卸载语义定为 glibc 引用计数，保留 IF-21 第 4 项（超越 glibc 的安全卸载列为负责人决策；Python/Lean 插件验收归 system/M14/T03、system/M14/T05）
- system/M12/T00：收窄为 QEMU 网络 v0 并改为纲要，依赖去掉 system/M16/T00、system/M16/T07，加 system/M12/T06、system/M15/T00（IPv6 与 DNS 移至 system/M12/T03；Pi 5 RP1 以太网移至 system/M12/T04；协议栈选型移至 system/M12/T06）
- system/M12/T01：改为纲要，依赖加 system/M12/T06（网络校时移至 system/M12/T05；TLS 库选型移至 system/M12/T06）
- system/M12/T02：改为纲要，“完整矩阵”改为冻结场景矩阵（≤50 格）并加 IF-17 网络入口拒绝格，依赖加 system/M12/T03、system/M12/T04、system/M12/T05、system/M09/T05（缺陷修复归 T00、T01、T03–T05）
- system/M12/T03：新增，从 system/M12/T00 拆出 IPv6 与 DNS
- system/M12/T04：新增，从 system/M12/T00 拆出 Pi 5 RP1 以太网 EL0 驱动
- system/M12/T05：新增，从 system/M12/T01 拆出网络校时
- system/M12/T06：新增，网络协议栈与 TLS/密码库选型比较提案（结果为负责人决策；选定库的来源与许可由 system/M12/T00、system/M12/T01 细化时写入 D1）
- system/M13/T00：收窄为按 system/M13/T03 冻结接口清单的平台后端并改为纲要，依赖加 system/M13/T03、system/M10/T06（SDK 移至 system/M13/T04；延后项按 system/M13/T03 决策归属）
- system/M13/T01：改为纲要，应用名单冻结为 2 个，依赖加 system/M13/T04、system/M09/T06（后端缺口归 system/M13/T00）
- system/M13/T02：改为纲要，冻结程序集（≤3 个）与显示协议子集，依赖 system/M10/T02 改为 system/M10/T07（子集外协议与 dbus 等接口列为负责人决策）
- system/M13/T03：新增，桌面框架、显示协议与渲染后端选型比较提案（结果为负责人决策；选定框架的来源与许可由 system/M13/T00 细化时写入 D1）
- system/M13/T04：新增，从 system/M13/T00 拆出 SDK 打包
- system/M15：退出条件的 3 项复核改为核对任务结果，不另行运行（合并镜像上的重跑由 system/M15/T13 承担）；新入口义务与受影响证明的重验按触发检查处理
- system/M15/T00：收窄为常驻启动与服务拓扑，依赖加 system/M20/T01（统一分派表与单一等待 owner 移至 system/M15/T08；EL0 endpoint/notification/进程创建授权移至 system/M15/T09；“现有 M05/M06 套件经常驻路径回归”改为冻结的 Rust 常驻套件，M05/M06 诊断套件经常驻路径回归待负责人决定（项目页 OD-31），原诊断套件在 diag profile 保留，改写按 system/M20/T02 移交清单归 system/M20/T04–system/M20/T08；release ELF 检查归 system/M15/T06）
- system/M15/T08：新增，统一 SVC 分派表 v1 与单一等待 owner（来自 system/M15/T00）
- system/M15/T09：新增，EL0 endpoint、notification 与进程创建授权（来自 system/M15/T00）
- system/M15/T01：收窄为编译期容量、ASID 代次翻转与元数据配额，依赖由 system/M15/T00 改为 system/M15/T09（统一 capability 命名空间移至 system/M15/T10；“或等效复用方案”定为代次翻转并交负责人确认；运行时调参不做）
- system/M15/T10：新增纲要，每进程统一 capability 命名空间（来自 system/M15/T01）
- system/M15/T02：收窄为动态线程生命周期，保留 IF-21 第 2、4 项（futex 式等待、多等待者与 wait set 及竞争负例移至 system/M15/T11；共享/PI futex 的原生 ABI 归 system/M10/T00、Linux ABI 归 system/M10/T02；跨核归 system/M08/T07）
- system/M15/T11：新增，单核私有 futex 与 wait set（来自 system/M15/T02）
- system/M15/T03：收窄为受权 VM 对象与撤权两阶段报告，依赖加 system/M15/T02（任意长度 copyin/copyout、字符串/iovec 与 PAN 移至 system/M15/T12；文件映射与 MAP_SHARED 归 system/M10/T06；跨核 completed 归 system/M08/T07）
- system/M15/T12：新增，用户拷贝与 PAN（来自 system/M15/T03）
- system/M15/T04：改为纲要，依赖加 system/M15/T11，保留 IF-21 第 3、8 项（POSIX 信号归 system/M10/T00；Go 异步抢占归 system/M07/T12）
- system/M15/T05：改为纲要，限默认 profile（栈清单检查 Rust 改写归 system/M17/T08；栈界与 WCET 证明归 system/V09/T00；合并镜像上重跑归 system/M15/T13）
- system/M15/T06：收窄为 release profile 与 ELF 符号检查并改为纲要，依赖去掉 system/M08/T04、system/M16/T00（SMP 与设备/DMA/存储 profile 合并及 4 核回归移至 system/M15/T13；合并镜像是否纳入 system/V04/T03 发布声明待负责人决定，见项目页 OD-16）
- system/M15/T13：新增纲要，SMP 与设备 profile 合并的单一 cache-on 镜像（来自 system/M15/T06）
- system/M15/T07：改为纲要，依赖加 system/M15/T03；映像上限交负责人决策（签名、防回滚与 manifest 仍归 system/M18/T02）
- system/M16：退出条件中的收据汇总表删除（逐任务收据见项目页）；可信基标注移入 system/M16/T00、system/M16/T01、system/M16/T03、system/M16/T10 的判据（ADR-0015 决策 5）
- system/M16/T00：收窄为 DMA 授权与回收内核机制及 QEMU VirtIO 块改接（首个用户 SDHCI ADMA 与 Pi 5 一致性结论移至 system/M16/T10；入站窗口与 bus master 授权移至 system/M16/T09）
- system/M16/T09：新增纲要，PCIe/RP1 入站窗口与 bus master 授权（来自 system/M16/T00 与 system/M16/T07 中无归属的 MSI-X“另验”）
- system/M16/T10：新增，Pi 5 SDHCI ADMA2 首个 DMA 用户（来自 system/M16/T00）
- system/M16/T01：白名单改为按消费任务冻结（≤12 个标签），QEMU 标为不适用（白名单外标签须先在本行登记消费任务）
- system/M16/T02：收窄为温控安全，删去“经 mailbox 读取时另依赖 system/M16/T01”的条件依赖（PSCI 复位/关机移至 system/M16/T11；硬件看门狗移至 system/M16/T12；mailbox 温度源不做；四核镜像中的温控运行方式待负责人决策，见 system/M08 本节约束与项目页 OD-09）
- system/M16/T11：新增，PSCI SYSTEM_RESET/SYSTEM_OFF 受权调用（来自 system/M16/T02）
- system/M16/T12：新增，硬件看门狗（来自 system/M16/T02）
- system/M16/T03：改为纲要，依赖加 system/M16/T09，限根端口直连与 HID 启动协议键盘（去抖与矩阵键盘待 IF-04 选型后另立；hub 与其他设备类不在计划，见负责人决策；surface 接入归 system/M09/T06）
- system/M16/T04：改为纲要，QEMU 固定为 virtio-gpu 2D 与 virtio-input，Pi 5 路线交负责人决策（合成与窗口归 system/M09/T02；产品显示归 IF-05 选型后另立）
- system/M16/T05：改为纲要，QEMU 固定为 virtio-rng 与 PL031，输出方式与健康测试参数交负责人决策（CPython 与 Go 接入归 system/M14/T03、system/M07/T12；网络校时归 system/M12/T05）
- system/M16/T06：改为纲要，启动条件为 R04/R05 器件选型 ADR，范围限选型冻结的控制器实例（风扇 PWM 仍归 system/M16/T02）
- system/M16/T07：明确在 system/M06/T03 驱动上扩展，子设备冻结清单 ≤5 项（MSI-X、bus master 与入站窗口移至 system/M16/T09）
- system/M16/T08：改为纲要，依赖加 system/M16/T01；阈值、过热动作二选一、idle 方式与频率档交负责人决策（CPU_SUSPEND 未选时不做；整机热、电源与能耗联验归 system/M14/T15）
- system/M17：新增本节约束（栈界必经步骤、长时压力负载与 PERF-01 的归属；runner、远端保护与继电器需负责人授权）；退出条件为本节任务全部 COMPLETE，system/M17/T07 经负责人决定不执行时按其粗略判据从计划移除后不再计入
- system/M17/T00：改为六列完整行，限定 casxi-system 一个仓库；形式化门 runner 只做注册与资源登记（工具准备与门运行归 system/V00/T02、system/V07/T05；含 Python 步骤的检查入 CI 归 system/M17/T06；casxi-cas、casxi-build 的 CI 列入负责人决策）
- system/M17/T01：拆分并改为纲要；本行保留 QEMU 回归矩阵入口与 profile／feature 矩阵接入 CI，删除对 system/M20/T03 的依赖（unsafe、kernel-state、栈与 ELF 清单检查器 Rust 化转 system/M17/T08；栈界必经步骤归 system/M15/T05）
- system/M17/T08：新增，自 system/M17/T01 拆出，四个清单检查器 Rust 化并成为必经步骤（纲要）
- system/M17/T02：改为纲要（多板与排队调度、HIL 接入 CI 与实机问题排查列入不含并另立任务；EEPROM、固件更新与写卡需负责人逐次授权）
- system/M17/T03：改为六列完整行，冻结两个具名镜像与 Git 忽略路径清单（≤20 项）；与 system/V04/T00 的对照改为一致性核对，不一致即停止交负责人（sysroot、CPython、Lean 制品的可复现性归 M07、M14 对应任务；二进制对应归 system/V04/T02）
- system/M17/T04：拆分并改为纲要；本行保留主机覆盖率报告与模块下限回退门（模糊与属性测试转 system/M17/T09；长时压力转 system/M17/T10；泛化的“EL1 纯逻辑下沉”收窄为 T09 目标所需模块，其余见负责人决策）
- system/M17/T09：新增，自 system/M17/T04 拆出，EL1 不可信输入模糊／属性测试与越界缺陷注入（纲要）
- system/M17/T10：新增，自 system/M17/T04 拆出，长时压力与资源归零门，依赖改为 system/M08/T07（纲要）
- system/M17/T05：改为纲要，阈值规则改由负责人决策（ADR），启动条件为负责人恢复 E03 并排期（测量入口为已结案的 system/M05/T11）
- system/M17/T06：拆分并改为纲要；本行保留已知失败台账与主机测试基线恢复，新增依赖 system/M17/T00 并把含 Python 步骤的检查接入 CI（M01 计时诊断转 system/M17/T11；feature-gate 修复仍归 system/V07/T02）
- system/M17/T11：新增，自 system/M17/T06 拆出，system/M01 宿主计时失败诊断，预算内未定位以 QUALIFIED 关闭并在发现登记保留“M01 根因未定位”条目（纲要）
- system/M17/T07：改为负责人决策纲要，删除执行时的行为清单（决定执行时由细化计划变更写入具名脚本清单与逐字节一致判据；原文见归档计划）
- system/M18：段落改为纲要说明，新增本节约束（Pi 5 存储授权区与 EEPROM／固件逐次授权，TS-11）
- system/M18/T00：改为纲要（后端与格式改为负责人 ADR；数值目标、断电点与配额在规格 ADR 冻结，细化时拆分；DMA 吞吐改为条件依赖 system/M16/T00，POSIX 文件语义归 system/M10/T06）
- system/M18/T01：改为纲要（契约经负责人批准；细化时拆为契约文档与服务实现；TLS 信任存储归 system/M12 对应任务）
- system/M18/T02：改为纲要（细化时按包格式、权限、事务拆分，事务先做应用；包仓库、依赖解析、增量更新列入不含）
- system/M18/T03：改为纲要，写明 EEPROM 或固件写入逐次授权、未授权时 Pi 5 部分 NOT RUN（网络 OTA 与硬件信任根列入不含）
- system/M18/T04：改为纲要，负例改为冻结清单（网络与交换入口仍由 system/M12/T02、system/M19/T01 各自验证）
- system/M19：段落改为纲要说明（T00 随 R04 启动时有界冻结，其余待产品规格 ADR）
- system/M19/T00：改为纲要，主机 OS 改为负责人 ADR，契约测试与设备侧改动文件清单冻结（第二种主机 OS 与 GUI 伴侣应用列入不含）
- system/M19/T01：改为纲要，启动条件增加 IF-16 规格 ADR（USB device 传输仍另立任务）
- system/M19/T02：改为纲要，启动条件增加 IF-15 规格 ADR（器件选型归负责人，I²C／SPI 驱动归 system/M16/T06）
- system/M19/T03：改为纲要，启动条件增加 CAP-20 产品规格 ADR 与电脑端组件立项（教师端应用、评分算法列入不含）
- system/M20：新增本节约束（自 2026-11-01 起剩余预算 ≤20 PR、不重构已移植代码与 main@bcdc1ac 约定、双跑为必需证据、审计暂停的解除条件扩展到 T06–T08 COMPLETE，本节任务本身不受暂停约束）；退出条件改为任务 COMPLETE 加 xtask check 的 Python 调用集合
- system/M20/T02：改为按 tests/ 移交清单关闭，“全部主机测试”与“其余全部删除”改为冻结清单（≤280 项）的逐项归属（剩余改写与删除转 system/M20/T04–T08 与 system/M17/T08）
- system/M20/T03：拆分；本行保留已合入的归档／toml 模块与批 1–22，以 scripts/ 归属清单（≤140 项，无归属类别的项记“待负责人裁定”）关闭，“全部记录校验器（以迁移映射为准）”改为该清单（pyscan 与需 pyscan 的校验器转 system/M20/T07；其余校验器转 system/M20/T06；qualify.py 驱动的删除转 system/M20/T08；§7.6 后续项不排期，重开须负责人另立任务）
- system/M20/T06：新增，自 system/M20/T03 拆出，不需 pyscan 的剩余校验器移植
- system/M20/T07：新增，自 system/M20/T03 拆出，pyscan 模块与需 pyscan 的校验器
- system/M20/T04：拆分并限定为 Pi 5 与 RP1 套件，新增依赖 system/M20/T02、system/M20/T03；实机不可用时转录重放并记 NOT RUN（tests/runtime 宿主驱动转 system/M20/T08；共享 QEMU 运行器库删除转 system/M20/T05；HIL 自动化归 system/M17/T02）
- system/M20/T08：新增，自 system/M20/T04 拆出，tests/runtime 下 qualify.py 宿主驱动
- system/M20/T05：依赖增加 system/M20/T06–system/M20/T08；白名单冻结提前到 system/M20/T02、system/M20/T03 的归属清单，本行只做删除／标签归档与 xtask check 收口，白名单候选与待裁定项按负责人决策（项目页 OD-01）处置（清单检查器改写归 system/M17/T08，构建链候选归 system/M17/T07）
- system/V00：引言改为按任务收据关闭；删除“同一任务内分段验收、不新增编号”及挂在已结案 T01 名下的“覆盖扩大后同步更新目标声明”（分段改为 system/V00/T27–system/V00/T30；目标声明同步转为 proof-development.md 触发检查）；提取阻碍按 system/V07/T00 D2 的负责人决策（项目页 OD-02）处置、决策前遇阻即停止，V00 剩余预算 ≤8 PR/≤6 次完整门与收据范围约束（原 T03/T04 后端评估与固定容量/单池说明并入本节约束）
- system/V00/T02：缩为空前缀干净目录 bootstrap 收据，目标限 wait-core 与 thread-references，负例固定 4 个（object-waits/pool-lifecycle 通过归 system/V00/T04、system/V00/T05；CI/runner/远端归 system/V07/T05；第二宿主归 system/V07/T04；编辑器隔离、工具改进与版本升级归 system/V07 触发检查任务）
- system/V00/T04：改为拆出独立 object-waits（OW-01–OW-10、10 个负例）并在 main 冻结提交上单次运行 VERIFIED，去掉 system/V07/T01 依赖（OW-11–OW-13 与 OW-NEG-10–13 移入新 pool-lifecycle 目标，归 system/V00/T05；每核激活与规格重写归 system/V07/T01；Aeneas 修复归 system/V07/T00）
- system/V00/T05：缩为 pool-lifecycle 切片 OW-11'、OW-12、OW-13' 与 POOL-INV-01–06，负例 ≤6（创建与代次段归 system/V00/T27；终止、静止与等待连接段归 system/V00/T28；关联表与回收段、算术界段、ghost ledger 段及外部责任段归 system/V00/T29 与其义务表；有限轨迹段归 system/V00/T30；下一次覆盖扩展前的准入迁移段归 system/V07/T02；prepare、quiesce 顺序与 execution 接合归 system/V02/T15；新旧类型空间兼容桥不再要求，既有记录保留）
- system/V00/T27：新增纲要，承接原 system/V00/T05“创建与代次事务”段及 vacant/validate_class/饱和审计计数契约（—）
- system/V00/T28：新增纲要，承接原 system/V00/T05“终止、静止与等待连接”段（—）
- system/V00/T29：新增纲要，承接原 system/V00/T05“关联表与回收”段、算术界段、ghost ledger 段与外部责任段；调用方协议的证明由其义务表指派给 V01/V02 任务（—）
- system/V00/T30：新增纲要，承接原 system/V00/T05“有限轨迹闭包”段（—）
- system/V01：引言删除“随后为 SMP 提供可线性化的操作规范”（由 system/V03/T03 的线性化点承接，见跨组请求）；本节改为纲要，细化前提为 system/V00/T02、system/V00/T04、system/V00/T05 与 system/V07/T02 COMPLETE
- system/V01/T00：改为纲要，依赖增加 system/V00/T02、system/V00/T04（capabilities 下 authorities.rs、notifications.rs、publication.rs 在细化时登记为发现）
- system/V01/T01：改为纲要，target 对象种类冻结 ≤5，依赖增加 system/V00/T29（mapping/IRQ/DMA 撤销仍归 system/V02/T03、system/V02/T09；跨核撤权与 shootdown 归 system/V03/T02、system/V03/T07）
- system/V01/T02：改为纲要，“各登记源”冻结为 4 类，依赖 system/V00/T05 改为 system/V00/T29（waits/parallel 归 system/V03；transfers.rs 归 system/V01/T03；budgets.rs 归 system/V01/T04；设备 IRQ 等待归 system/V02/T08）
- system/V01/T03：拆分，保留 IPC call/receive/reply 与 waits/transfers.rs（通知与 join 归 system/V01/T07；call/join 依赖图无环归 system/V01/T08）
- system/V01/T04：改为纲要，依赖 system/V00/T05 改为 system/V00/T28（budget/admission.rs、run.rs 与调度入口归 system/V01/T05；时间界归 system/V09/T00）
- system/V01/T05：改为纲要，组合入口冻结 ≤10 个，依赖增加 system/V01/T07、system/V01/T08（活性与时间界归 system/V09/T00；SMP 线性化归 system/V03/T03）
- system/V01/T06：改为纲要，启动条件为依赖 COMPLETE（含 system/M15/T11；入口以 system/M15/T02、system/M15/T04、system/M15/T11 关闭记录中的错误码表与契约为准；“完整上下文保持”归 system/V02/T02、system/V02/T10；futex 对象身份与解除映射后复用语义归 system/M15/T11 D1 的契约）
- system/V01/T07：新增纲要，承接原 system/V01/T03 的通知与 join 部分及原 system/V00/T05 外部责任段中 join 与共享 waits 控制器引用（—）
- system/V01/T08：新增纲要，承接原 system/V01/T03 的 call/join 依赖图无环（—）
- system/V02：引言删除“每个不能提取的后端需给出独立证明义务和对应方法”，改为硬件指令与寄存器语义登记显式假设、其余实现义务登记 OPEN（站点映射归 system/V04/T05）
- system/V02/T00：细化为完整行，依赖增加 system/V07/T02（memory/reservation.rs 登记为发现）
- system/V02/T01：改为纲要，“针对实际后端证明或独立验证其既定架构契约”改为显式假设并对应调用点（指令级对应归 system/V04/T01；跨核 shootdown 归 system/V03/T02、system/V03/T07）
- system/V02/T02：拆分，保留上下文布局与保存恢复汇编契约（含 IF-21 第 10 项），依赖改为 system/M07/T05、system/V08/T01（用户地址/长度/权限归 system/V02/T11；返回状态验证与异常域归 system/V02/T12；原生线程与 FFI 仍归 system/V02/T10）
- system/V02/T03：改为纲要，设备冻结 ≤3 个（取自 system/M05/T10），消费 system/V00/T29 指派的义务（DMA 归 system/V02/T09；EL1 守卫归 system/V02/T08；共享帧封存归 system/V02/T14）
- system/V02/T04：改为纲要，“统一系统规范”改为 ≤10 条冻结系统不变量，依赖改为 system/V01/T05、system/V02/T03、system/V02/T11、system/V02/T12、system/V02/T15、system/V00/T30（功能正确性、信息流/机密性、终止/时间界登记为 OPEN；时间界归 system/V09/T00；SMP 归 system/V03/T04）
- system/V02/T05：拆分，保留 SVC 解码与分派，操作号表冻结为 system/M15/T08 结案版本（loader::validate、段校验与 EL1 复验归 system/V02/T13；后续新增操作号按触发检查登记）
- system/V02/T06：细化为完整行，下游前提冻结为 5 条，依赖增加 system/V07/T02（overlay、其他板型不做；设备节点语义归 system/M16 各驱动任务）
- system/V02/T07：拆分，保留私有 VM 区域与撤权状态机，增加 system/M15/T12 新增的 copyin/copyout/iovec 入口，依赖增加 system/V00/T29（直接映射 2MiB 拆块/合并与共享帧映射封存归 system/V02/T14；跨核失效归 system/V03/T02、system/V03/T07）
- system/V02/T08：细化为完整行，依赖 system/V02/T03 改为 system/V00/T00、system/V07/T02（设备撤权路径仍归 system/V02/T03；新设备归 system/M16 对应任务）
- system/V02/T09：改为纲要，驱动冻结为 system/M16/T00 的 VirtIO 块与 system/M16/T10 的 SDHCI ADMA2（IOMMU 不声明；之后新增驱动另立任务）
- system/V02/T10：改为纲要，FFI ABI 集合改为负责人 ADR 决定，依赖增加 system/V02/T11、system/V02/T12（决策外语言 FFI 另立任务）
- system/V02/T11：新增纲要，承接原 system/V02/T02 的用户地址、长度与权限校验（—）
- system/V02/T12：新增纲要，承接原 system/V02/T02 的 SVC/异常返回状态验证与异常域（—）
- system/V02/T13：新增纲要，承接原 system/V02/T05 的 loader::validate、段校验与 EL1 复验（—）
- system/V02/T14：新增纲要，承接原 system/V02/T07 的直接映射 2MiB 拆块/合并与共享帧映射封存（—）
- system/V02/T15：新增纲要，承接原 system/V00/T05 外部责任段中 prepare、quiesce 顺序、execution::finish/suspend 与 CPU 切换结清（—）
- system/V03：退出条件的“同一 SHA 收据”改为本节最后关闭的 required 目标任务的完整 required 收据（同次运行全部已登记目标）
- system/V03/T00：交付物明确为 required 目标 smp-ownership（10 个冻结入口 refines、有限 trace 不变量、6 项源码负例）；依赖增 system/V07/T01（对象池/Thread 身份连接与共享组停止父义务留 system/V03/T04、system/V03/T07；工具修复归 system/V07）
- system/V03/T01：收窄为 src/smp/budget.rs 中 Ledger 7 个入口的局部 required 目标 smp-budget；依赖删 system/V01/T04、增 system/V07/T01（全祖先预留与失败回滚、smp::budget::reservations 与转借组合转 system/V03/T04）
- system/V03/T02：收窄为 src/smp/retirement.rs 7 个入口的协议本体 required 目标 smp-retirement，删除“生产路径若不调用 smp::Retirement”的条件分叉；依赖删 system/V02/T01、增 system/V07/T01（集合完整性、观察真实性与 execution/retirement 精化转 system/V03/T07；生产路径是否接入转 system/M08/T03，见跨组请求）
- system/V03/T03：改为纲要，启动时冻结原语清单（≤6 项）并按原语拆为 required 目标；依赖删 system/V03/T06（经 system/V08/T01 传递）（KernelResources 与每核 SP/current/fixup/IRQ/栈的生产迁移归 system/M08/T02）
- system/V03/T04：改为纲要并收窄为跨核调度与预算组合；依赖删 system/V03/T02、system/M08/T03，增 system/V01/T04（跨核回收组合拆至新 system/V03/T07；故障模式冻结为 6 类）
- system/V03/T05：改为纲要，限定为联合审核记录（4 种配置 × 定理清单矩阵，不产生新运行或新证明）；依赖增 system/V03/T07、system/V09/T00（新运行归 system/M08/T07；多核进展证明登记为 system/V09/T00 的 OPEN 条目）
- system/V03/T06：改为“低层可行性探测与缺口交接”，以 2026-10-12 探测收据关闭；依赖删 system/V08/T01（“至少一个真实共享 guard、原子发布或 IRQ 原语的可检查对应证明”转 system/V08/T01 D3；计划原注释段落并入本行 D1）
- system/V03/T07：新增，自 system/V03/T04 拆出跨核回收组合（纲要）
- system/V04/T01：改为纲要，范围限首个声明 profile 中已有源码级 required 定理的函数，启动时拆为编译对应、手写汇编契约、布局/链接三项；依赖删 system/V04/T00、增 system/V04/T06、system/V03/T07（方法选型与试点拆至新 system/V04/T06；第二个及以后 profile 归 system/V04/T03、system/M15/T06）
- system/V04/T02：改为纲要，manifest 字段与 3 个负例固定，独立环境复用 system/M17/T03 的第二干净环境（签名与更新归 system/M18/T03；CI 归 system/V07/T05）
- system/V04/T03：改为纲要，封闭全集为 system/V04/T04 函数清单与 system/V04/T05 站点表，关闭不要求 OPEN 清零，独立复核覆盖 system/V04/T02 证明包（原退出条件项）（关闭 OPEN 义务归各 V 任务；侧信道与时间登记于 system/V09/T00）
- system/V04/T04：改为有界行（M；≤3 PR），调用图工具固定、间接调用按签名过近似、按模块默认归属或标 OPEN（精确指针分析不做；发布 profile 重跑归 system/M15/T06、system/V04/T03）
- system/V04/T05：改为有界行（M；≤2 PR），obligation 字段为文件级粒度（逐站点语义审查与证明归各 V 任务）
- system/V04/T06：新增，自 system/V04/T01 拆出二进制对应方法比较提案与三函数试点，两种候选方法冻结在任务行（每种 ≤1 PR），方法由负责人 ADR 决定
- system/V05：已结案，三行原样保留；表后三段结案正文按 TS-05 原文保留并注明不形成开放义务；其中“工具升级或 std/MIR/builtin 变化后重复资格检查”与 T01 工具维护验收细则改由 proof-development.md 触发检查“固定工具版本变更或 required 目标提取失败”在 system/V07 新建 S 级任务承担
- system/V06：已结案，四行与表后结案正文原样保留；“规格充分性、依赖完整性与 TCB 增量必须持续独立审查”改为提案模板审查清单项（触发检查“新功能提案进入评审”）；准入迁移规则改为触发检查（system/V07 新建 S 级任务）；T02 结案文字中“后者仍由 V00/T02 验收”的 CI 部分已由 system/V07/T05 承接，原文不改
- system/V07/T00：从工具能力清单改为冻结阻断清单（≤8 项）、负责人 ADR 定处置路线、逐项处置、按需封存新安装、含 activation.rs 与 lifecycle.rs 根的已登记目标（拆分前 object-waits，拆分后 pool-lifecycle）提取与类型检查 SUCCESS（有 UNSUPPORTED 项时记 FAILED 并停止）、wait-core/REF 重验（清单外函数项/闭包/captures 通用支持、来源审查器扩展与 Iterator 通用模型移出，需要时按触发检查新建 system/V07 S 级任务；OW 证明归 system/V07/T01）
- system/V07/T01：只改 targets.json 与 OW 契约/证明，增加 10,800 秒预算判据（features.json 登记、基线迁移与 adapter 转 system/V07/T02；旧/新兼容定理留在本任务 D4，调用闭包归 system/V00/T05，quiesce_on 总性归 system/V00/T28；收据身份写入入库的门状态文件）
- system/V07/T02：吸收原 system/V00/T05 段落中的准入策略迁移要求，成为其唯一来源；基线差异按负责人 ADR 决定的类别规则处置；D5 改为本任务关闭 SHA 上 feature 与同次 required 均 VERIFIED（逐文件语义审查不做；遗留代码证明归各 V 任务；V00/T05 覆盖扩展本身仍归 system/V00/T05）
- system/V07/T03：依赖由 system/V07/T00 改为 system/V06/T02，可与 T00–T02 并行；限定为本地 cargo xtask check 步骤，门状态读自 system/V07/T01、system/V07/T02 入库的门状态文件，豁免只收触发检查与门恢复期两类（远端强制归 system/V07/T05）
- system/V07/T04：改为纲要，去掉“评估第二种宿主平台的资格”（转负责人决定是否立项）；负例切片重提取只在全量运行仍超预算时另行细化；预算数值由负责人决定
- system/V07/T05：改为纲要，范围不变（runner 与普通检查 CI 归 system/M17/T00）
- system/V08/T00：冻结候选 3 项（2 实做、1 文献对比）、3 个原语与每候选 ≤2 PR 的上限；依赖增 system/V03/T06（名单外候选与自建语义框架不做）
- system/V08/T01：后端选定改为负责人 ADR 判据，承接原 system/V03/T06 的真实原语对应要求；依赖增 system/V07/T01（其余原语归 system/V03/T03；所选后端的 bootstrap 与 CI 归触发检查新建的 system/V07 任务与 system/V07/T05）
- system/V09/T00：收窄为进展与时间义务登记（S；1 PR），依赖改为 system/V00/T00（单核有界等待转新 system/V09/T01；取消后最终排空转新 system/V09/T02；与栈最坏界的对接改为引用 system/M15/T05 的结论）
- system/V09/T01：新增纲要，自 system/V09/T00 拆出单核控制线程有界等待
- system/V09/T02：新增纲要，自 system/V09/T00 拆出取消后等待与回收的最终排空
- 形式化主线与功能主线的交叉门：改为功能侧与证明侧分别关闭、联合审核只在 system/V03/T05 与 system/V04/T03；M08/T02–T03 行加入 system/V03/T07；M15 行的受影响证明重验改按触发检查（原表其余边界保留）

**依赖改接**：下表由脚本逐项比较 [计划归档](../progress/history/system/2026-11-01-plan-archive.md) 与现行计划的“验收依赖”列生成，只列两版都有的任务；新增编号的依赖见现行计划任务行。

| 任务 | 移除的依赖 | 新增的依赖 |
| --- | --- | --- |
| system/M07/T01 | — | system/M15/T09 |
| system/M07/T03 | system/M07/T06 | — |
| system/M07/T04 | system/M09/T03 | system/M09/T07 |
| system/M07/T06 | — | system/M15/T11 |
| system/M07/T07 | — | system/M15/T11 |
| system/M07/T09 | system/M07/T06、system/M15/T04、system/M16/T05 | — |
| system/M08/T06 | system/M07/T04 | system/M09/T04 |
| system/M09/T01 | — | system/M06/T00 |
| system/M09/T03 | system/M09/T06 | system/M09/T08 |
| system/M09/T04 | — | system/M15/T09 |
| system/M09/T06 | — | system/M09/T08 |
| system/M10/T00 | — | system/M10/T05、system/M15/T12 |
| system/M10/T01 | — | system/M10/T06 |
| system/M10/T02 | system/M11/T01、system/M12/T00 | system/M10/T06 |
| system/M10/T03 | — | system/M10/T04、system/M10/T07、system/M10/T08、system/M07/T13 |
| system/M11/T00 | — | system/M07/T10、system/M15/T03 |
| system/M12/T00 | system/M16/T00、system/M16/T07 | system/M12/T06、system/M15/T00 |
| system/M12/T01 | — | system/M12/T06 |
| system/M12/T02 | — | system/M12/T03、system/M12/T04、system/M12/T05、system/M09/T05 |
| system/M13/T00 | — | system/M13/T03、system/M10/T06 |
| system/M13/T01 | — | system/M13/T04、system/M09/T06 |
| system/M13/T02 | system/M10/T02 | system/M10/T07 |
| system/M14/T03 | system/M09/T03、system/M11/T01、system/M12/T01、system/M10/T04 | system/M14/T00、system/M10/T06、system/M16/T05 |
| system/M14/T04 | system/M14/T02 | system/M14/T10、system/M10/T06 |
| system/M14/T06 | — | system/M07/T14、system/M07/T15 |
| system/M14/T07 | system/M16 | system/M14/T12、system/M14/T13、system/M16/T00、system/M16/T01、system/M16/T02、system/M16/T03、system/M16/T04、system/M16/T05、system/M16/T07、system/M16/T08、system/M16/T09、system/M16/T10、system/M16/T11、system/M16/T12 |
| system/M14/T09 | system/M10/T02 | system/M10/T07 |
| system/M15/T00 | — | system/M20/T01 |
| system/M15/T01 | system/M15/T00 | system/M15/T09 |
| system/M15/T03 | — | system/M15/T02 |
| system/M15/T04 | — | system/M15/T11 |
| system/M15/T05 | — | system/V04/T04 |
| system/M15/T06 | system/M08/T04、system/M16/T00 | — |
| system/M15/T07 | — | system/M15/T03 |
| system/M16/T03 | — | system/M16/T09 |
| system/M16/T08 | — | system/M16/T01 |
| system/M17/T01 | system/M20/T03 | — |
| system/M17/T06 | — | system/M17/T00 |
| system/M19/T00 | — | system/M09/T08 |
| system/M20/T04 | system/M20/T01 | system/M20/T02、system/M20/T03 |
| system/M20/T05 | — | system/M20/T06、system/M20/T07、system/M20/T08 |
| system/V00/T04 | system/V07/T01 | — |
| system/V00/T05 | — | system/V07/T01 |
| system/V01/T00 | — | system/V00/T02、system/V00/T04 |
| system/V01/T01 | — | system/V00/T29 |
| system/V01/T02 | system/V00/T05 | system/V00/T29 |
| system/V01/T04 | system/V00/T05 | system/V00/T28 |
| system/V01/T05 | — | system/V01/T07、system/V01/T08 |
| system/V01/T06 | — | system/M15/T11 |
| system/V02/T00 | — | system/V07/T02 |
| system/V02/T02 | system/V02/T01、system/V00/T05 | system/V08/T01 |
| system/V02/T04 | system/V02/T02 | system/V02/T11、system/V02/T12、system/V02/T15、system/V00/T30 |
| system/V02/T05 | system/M15/T00 | system/M15/T08 |
| system/V02/T06 | — | system/V07/T02 |
| system/V02/T07 | — | system/M15/T12、system/V00/T29 |
| system/V02/T08 | system/V02/T03 | system/V00/T00、system/V07/T02 |
| system/V02/T09 | — | system/M16/T09、system/M16/T10 |
| system/V02/T10 | — | system/V02/T11、system/V02/T12 |
| system/V03/T00 | — | system/V07/T01 |
| system/V03/T01 | system/V01/T04 | system/V07/T01 |
| system/V03/T02 | system/V02/T01 | system/V07/T01 |
| system/V03/T03 | system/V03/T06 | — |
| system/V03/T04 | system/V03/T02、system/M08/T03 | system/V01/T04、system/V01/T05 |
| system/V03/T05 | — | system/V03/T07、system/M08/T08、system/V09/T00 |
| system/V03/T06 | system/V08/T01 | — |
| system/V04/T01 | system/V04/T00 | system/V04/T06、system/V03/T07 |
| system/V07/T01 | — | system/V00/T04 |
| system/V07/T03 | system/V07/T00 | system/V06/T02 |
| system/V08/T00 | — | system/V03/T06 |
| system/V08/T01 | — | system/V07/T01 |
| system/V09/T00 | system/V01/T05、system/M15/T05 | system/V00/T00 |
