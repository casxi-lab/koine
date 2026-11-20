---
kind: adr
date: 2026-10-08
status: accepted
projects: [system]
relations:
  - {type: supplements, adr: ADR-0005}
  - {type: supplements, adr: ADR-0003, part: "第 3 项"}
---

# ADR-0006：多核支持与并行计算为必需目标

- 日期：2026-10-08（America/Los_Angeles）。
- 状态：已采纳；定义最终交付要求，功能验收另行记录。
- 后续变更：2026-11-19 [ADR-0058](0058-koine-architecture-split.md) 改变“实施与验收”一节首句的读法：共享状态、启动、同步、迁移和回收的实现约束以 krepi 的 `docs/architecture.md`（Multicore by design 一节）与 `docs/conventions/smp.md` 为准，1/2/4 核的验收规则以 [krepi 目标全集](../../plans/krepi-target-scope.md) 的 CAP-23 一行与 0.4–0.6 的对应各行为准；[多核设计](../../archive/docs/architecture/multicore.md) 为 legacy，krepi 确认覆盖之后冻结（ADR-0058 决策 10）。原文保留决策历史，正文不改。
- 依据：用户明确要求 Casxi 最终充分利用 Raspberry Pi 的 CPU，多核支持和并行为必要目标。
- 关系：补充 [ADR-0005](0005-rust-microkernel.md)；单核作为阶段实现和回归基线，最终平台必须交付 SMP 与应用并行。

## 决策

1. **多核系统是必需能力。**Pi 5 的四个 Cortex-A76 核心都应能参与受控调度。实现次核启动、每核状态/栈/定时器、跨核同步与通知、任务分派和迁移、跨核地址空间失效及安全回收；仅启动多核不构成完成。
2. **应用必须实际利用并行。**先让独立 CAS、绘图、Python 和证明作业在不同核心同时运行，再拆分可分解的计算，例如曲线采样、矩阵分块、批量求值或独立编译单元。适用算法与正确性由组件验收；异步接口、协作轮转与多核同时执行分别验证。
3. **按可用资源分配工作。**作业服务提供有界 worker 池或等价执行机制，控制任务粒度、并行度、背压、取消和结果合并。核心归属不按应用永久写死；亲和性作为可测量的策略。单线程引擎可先用独立进程承载多个作业，但不能据此声称一个作业内已实现并行。
4. **并行遵守隔离与总预算。**同一线程同时最多运行在一个核心。并行 worker 的 CPU 时间、内存和队列消耗合并计入父 Job/作用域；两个核心各运行一段时间需累计两份 CPU 时间。预算分片总额受父额度限制，同步 IPC 的借用预算保持唯一执行持有者。跨核取消、超时、退出和回复只有一个终态，清理完成前不复用页、对象或栈。
5. **吞吐与交互共同验收。**计算满载时 GUI、输入和停止通道仍有受保护的执行预算；空闲核心可以休眠。充分利用 CPU 以有效工作、耗时和响应性衡量，不要求无工作时占满核心，也不承诺所有算法达到四倍加速。缓存、内存访问与适用 FP/SIMD 优化按实测瓶颈推进。

## 实施与验收

共享状态、启动、同步、迁移和回收约束以及 1/2/4 核验收方法集中在 [多核设计](../../archive/docs/architecture/multicore.md)。当前任务统一归 [System 计划](../../archive/plans/archive/system.md) 的 system/M08；原分散于 M04/M05-H/M06/M07 的责任全部迁入，见 [迁移对照](../../archive/plans/id-migration.md)。已完成单核证据保留原范围，当前状态见 [System 项目](../../archive/progress/archive/system.md)。
