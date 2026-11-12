# SYS-WAIT-001：实际对象等待功能的证明准入

- 提案 ID：`SYS-WAIT-001`；规格版本：1。
- 需求依据：已实现的单所有者等待接口及原 system/M05/T05 功能语义；关联 CAP-22。将历史功能纳入源码证明，不扩大旧运行证据。
- 实现仓库：casxi-system；证明主线：Lean 4 + Charon/Aeneas。
- 执行责任：system/V00/T03、system/V05/T02 和 system/V06/T03；身份/等待切片为 system/V00/T04 提供证据，但不代替其完整权限衰减义务。
- 支持范围：64 位提取配置，任意可表示 P/T 容量（含零），合法 Rust 独占访问下的串行事务；固定工具与实际输入身份记录在 system 收据。
- 流程依据：[功能证明开发规范](../governance/proof-development.md)。实际状态只读 [System 项目页](../../progress/archive/system.md)，任务关闭标准只读 [System 计划](../../plans/archive/system.md)。

## 用户可观察的需求

本切片从对象层公开 begin/complete/take 入口到真实 Thread 字段写回闭合。完成是内部 ticket 操作，句柄操作要求 CONTROL；不把 ticket 描述为可转移的用户权限。
