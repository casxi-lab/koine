# 2026-10-09 编号与范围迁移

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

任务统一采用 `project/Mnn/Tnn`。计划表定义依赖，旧 A/B/C、H0、SL、RT 仅在本迁移表和历史记录出现；PY/PF/MK/PERF 继续作为技术验收准则。旧范围拆成多个任务时，每个未完成部分继续开放；已经通过的范围只在精确对应的 Task 中结案。

较窄的 M05/M07 可以独立结案，不等于完整平台结案。system/M14/T07 明确依赖多核、完整兼容环境、网络、桌面与基础服务，CAP-22/23 也各自保留完整要求。R00–R06 不承担所有后期能力的最终关闭。

本地重排先提交为 `70e97c0`；随后按用户授权完成 Linear 管理摘要同步，沿用原 ID 更新范围并补齐缺失里程碑。远程实体和完整回读见 [Linear 登记](../progress/linear.md)；61 个 Task 的依赖/验收定义保留在本计划，远程只登记编号范围，未创建为 Issue。
