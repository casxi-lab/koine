# 进度总览

[当前断点](WORKSPACE.md) · [记录规则](CONTRIBUTING.md) · [阶段计划](../docs/roadmap.md)

长期能力目录见 [最终产品目标 CAP-01–22](../docs/product-goals.md)。该目录已完成本轮官方功能域核对，表示规划范围，不表示应用已实现；R00–R06 是首版整机路径，完成后仍需按各组件计划交付剩余能力。

## 各 Project 的里程碑

Milestone 在各自 Project 内独立编号；Initiative 汇总项目，不承载全局 Milestone。当前只建立了 [casxi · System 的里程碑记录](projects/system.md)：system/M00 启动基线 COMPLETE / PASS，system/M01 协作运行时 COMPLETE / QUALIFIED，system/M02–M03 COMPLETE / PASS（限定主机/QEMU），system/M05 IN PROGRESS（M05-0/A/B/C COMPLETE / PASS，限各自已验证的主机与单核 QEMU 范围；E IN PROGRESS，Thread/Endpoint capability、标量 ABI 与有界 call/reply 子项 PASS；D/F/G NOT RUN），system/M04/M06/M07 PLANNED / NOT RUN。其他 Project 在实际启动后分别规划。

2026-10-08 已采纳 [Rust 微内核架构](../docs/microkernel-architecture.md)，其后 M05-0/A/C 已完成内部对象/持久资源、诊断、EL0 隔离与完整上下文的限定验收；M05-B 的调度、join、周期预算与四域父子额度联合门已通过。M05-E 已通过逐进程 Thread capability 和标量 ABI v0 子项：真实 EL0 调用验证身份、权限衰减、关闭/派生链撤销、强引用回收门、故障与进程复用、自我终止。端点消息/一次性回复子项也已通过，覆盖双字传递、立即/阻塞接收、超时/取消/死亡/关闭和完整回收。完整回归 Rust399/Python229/QEMU43 PASS。E 整体 IN PROGRESS，下一切片为notification与等待集成；共享缓冲、消息 capability 转授、预算转借、一般装载、服务恢复和性能门仍未验收。当前仍是单核固定链接负载，M04 硬件前提待确认。[Embassy 参考](../docs/research/embassy-runtime.md) 已归档，CAS 候选集成仍 NOT RUN。

## 整体路线图阶段

下列 R00–R06 对应早期文档的 M00–M06，仅表示跨项目阶段；历史证据路径保留原名。

| 阶段 | 工作状态 | 验证结果 | 实际记录 |
| --- | --- | --- | --- |
| R00 规划基线 | COMPLETE | PASS（文档、钩子与本地基线） | [R00](milestones/M00-planning.md) |
| R01 裸机基础 | IN PROGRESS | QUALIFIED（固定 icount 模拟及主机逻辑 PASS；原时间模式 FAILED；真机 NOT RUN） | [R01](milestones/M01-system.md) |
| R02 CAS 基础 | PLANNED | NOT RUN | 开始执行后建立记录 |
| R03 串口计算器 | PLANNED | NOT RUN | 开始执行后建立记录 |
| R04 输入显示与交互 | PLANNED | NOT RUN | 开始执行后建立记录 |
| R05 供电与结构样机 | PLANNED | NOT RUN | 开始执行后建立记录 |
| R06 可持续使用 | PLANNED | NOT RUN | 开始执行后建立记录 |

R00 规划基线已完成。R01 已通过交叉构建、主机时间/队列逻辑与固定 icount QEMU 的启动、串口、计时/周期任务、IRQ/返回帧、FDT/分配/MMU 权限和受控异常模拟；原宿主时间派生模式发现计数倒退，根因待查。Raspberry Pi 5 真机、CAS、实体输入输出、PCB 和装配尚未验证。
