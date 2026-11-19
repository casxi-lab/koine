---
kind: proposal
id: SYS-WAIT-001
task: system/V06/T00
status: superseded
decided_by: [ADR-0017]
---

# SYS-WAIT-001：实际对象等待功能的证明准入

- 提案 ID：`SYS-WAIT-001`；规格版本：1。
- 需求依据：已实现的单所有者等待接口及原 system/M05/T05 功能语义；关联 CAP-22。将历史功能纳入源码证明，不扩大旧运行证据。
- 实现仓库：casxi-system；证明主线：Lean 4 + Charon/Aeneas。
- 执行责任：system/V00/T03、system/V05/T02 和 system/V06/T03；身份/等待切片为 system/V00/T04 提供证据，但不代替其完整权限衰减义务。
- 支持范围：64 位提取配置，任意可表示 P/T 容量（含零），合法 Rust 独占访问下的串行事务；固定工具与实际输入身份记录在 system 收据。
- 流程依据：[功能证明开发规范](../../../docs/governance/proof-development.md)。实际状态只读 [System 项目页](../../progress/archive/system.md)，任务关闭标准只读 [System 计划](../../plans/archive/system.md)。

## 用户可观察的需求

本切片从对象层公开 begin/complete/take 入口到真实 Thread 字段写回闭合。完成是内部 ticket 操作，句柄操作要求 CONTROL；不把 ticket 描述为可转移的用户权限。

| 需求 ID | 行为、正例和拒绝条件 | 实际执行路径 | 证明验收要求 |
| --- | --- | --- | --- |
| WAIT-R01 | 新 Thread 为 Ready、无等待、next generation 为 1；投影/写回往返一致，key/process/refs/exit 不变 | `Thread::new/wait_state/apply_wait_state` | 原始私有构造和字段适配精化，非同形替身 |
| WAIT-R02 | 句柄先检查 CONTROL，再 pool，再占用槽的完整 key；ticket 查找检查 pool/slot/generation。错误不改变池 | `thread_index/thread_key_index` 与三个 wrapper | 精确错误优先级、坏槽/空槽/旧代次/异池；无有效句柄前提掩盖错误分支 |
| WAIT-R03 | Ready 且无等待且 generation 非零时 begin 生成绑定实际线程 key 的 ticket，并置 Blocked/pending；已有等待优先报 WaitInProgress，其次状态错误，再代次耗尽 | `ObjectPool::begin_wait` → core begin → apply | `u64::MAX` 允许最后一次使用并将 next 置零；之后不复用。成功只写目标 wait 字段 |
| WAIT-R04 | 匹配 pending ticket 的第一次 complete 保存 outcome、置 Ready 并饱和递增 wait_completions；无等待/错误代次为 StaleWait，匹配但已完成为 AlreadyCompleted | `ObjectPool::complete_wait` → core complete → apply/bump | 任意 outcome、计数器溢出边界、完整写回和单次计数；不把饱和计数称为数学无界计数 |
| WAIT-R05 | 匹配 CONTROL 句柄的 take 返回已保存结果并清除 wait；pending 为 WaitInProgress、无记录为 StaleWait；不改线程状态 | `ObjectPool::take_wait_result` → core take → apply | 结果原样返回、一次消费、错误不写回；包括 terminal 且保留结果的状态 |
| WAIT-R06 | 所有错误保持整个池；成功只改变目标 wait 字段及 complete 的规定计数器 | lookup、core、adapter 和实际 pool 写回 | 比较全部池字段和非目标槽，不仅比较抽象投影 |
| WAIT-R07 | 已建立真实线程与合法控制句柄时，begin→complete→take 返回给定结果；第二次完成/消费按契约拒绝，消费后可在未耗尽时再次 begin | 三个实际 wrapper 的串行组合 | 逐步建立调用前提和状态关系，明确组合所需见证；不得用 REF retain/release 往返代替 |
| WAIT-R08 | 以上实际操作在所有类型可表示输入上返回业务结果，无提取语义的外层 panic、索引或算术失败 | 整个提取调用闭包 | Aeneas outer Result.ok；不加入 valid handle、无溢出、非终态或全局 WF 前提来缩小逐操作输入域 |

正式义务映射为 WAIT-R01→OW-02、WAIT-R02→OW-01、WAIT-R03–08→OW-03–08；精确陈述以 system 的 `verification/object-waits/contract.json` 为准，逐需求执行入口与定理对应由 `verification/development/features.json` 检查。

## 独立规格与可达性边界

规范以 Thread 的状态、next generation、可选等待及结果表达等待行为，以完整池状态表达 frame、身份和计数。逐操作规格先对全部类型可表示输入给出结果，再单独证明可达执行场景；成功见证必须给出真实池/线程/句柄关系。假定独占 Rust 访问不等于已证明调度器或 SMP 锁提供独占。

当前 core 的 complete 在匹配 pending 时设为 Ready。对人为构造的 terminal+pending 状态，本切片精确描述实际结果，不声称“任意池状态下终态永不复活”；生产生命周期必须保证进入 terminal 前先完成 pending，真实 terminate/quiesce/finish/reap 的完整不变量由 system/V00/T28、system/V00/T29 证明。不能把该前提默默加入逐操作精化以掩盖实际语义。

有限 wrapper 组合的结果保持、首次完成及一次消费属于本切片；外部事件最终到达、线程最终获调度、响应时间上界不在本提案。后续系统活性需明确公平性/设备假设，不由串行功能精化推出。

## 实现关系与验证策略

直接提取 `src/objects/mod.rs`、`wait_state.rs`、`waits.rs` 的实际私有类型与执行体。采用同一生成环境构成 Thread→core→wrapper 关系；若复用旧工具环境定理，必须检查类型/整数/错误/库模型和操作连接，不能凭同用 Lean 推定关系。生成代码不手改，生产结构不为适配而预先重写。

REF-01–07 引用操作以 `thread-references` 目标进入 required 门，定义与固定工具位于 `verification/references/`，入口为 `scripts/verify-reference-refinement.py`。该接入作为工程资格；等待目标为 `object-waits`，既有核心目标为 `wait-core`；正式义务与定理映射读取 `verification/object-waits/` 和 `verification/targets.json`。需求与变化准入登记位于 `verification/development/`，本地入口为 `scripts/check-feature.py` 的 metadata 检查与实际 `run`。其遗留基线显式保持未证明，仅允许已登记且具有完整证明的函数体变化；同文件新函数、类型、汇编、配置与其他未覆盖变化应拒绝，不能通过刷新遗留 hash 绕过。等待义务、公开定理、target 和依赖的权威登记保存在 system。本提案的 WAIT-R01–08 逐项映射到该登记，并由验收记录给出固定文件身份。完成记录须包含正常重建、冻结规格的实际源码变异及变异先生成/类型检查后由预期定理拒绝；工具/类型错误仅为未完成诊断。

普通 Rust 回归至少覆盖正常 begin→complete→take、旧 ticket、重复完成/消费、错误权限/池/槽、代次耗尽、完成计数饱和和非目标字段保持。若证明揭示真实实现违反以上既定意图，修复生产实现并重跑 affected required 与普通回归；工具缺口按固定 base/diff/构建身份修复工具。

## 准入、依赖与外部任务

- 本提案要求实际等待目标加入 required、全部相关义务通过、需求映射完整、源码变化使收据失效，以及本地功能准入的正/负例。独立本地验收不冒充远端 CI 或分支保护。
- 真实 Thread 初态/适配、身份与 wrappers 在此连接；池分配、全局 key 非复用、rights 衰减与生命周期按 system/V00/T04、system/V00/T05 与 system/V00/T27–system/V00/T30 验收。
- 共用等待注册表、IPC/通知/join 的唤醒和容量/引用守恒由 system/V01；实际共享访问、原子/IRQ、弱内存和跨核调度由 system/V03；二进制与硬件边界由 system/V04 及相应功能门负责。
- 不修改生产行为的证明接入不自动要求新板级验收；生产行为改变时按影响补齐 Rust/目标/QEMU/硬件门，并如实列出 NOT RUN。

## 结果与后续维护

本提案不是预先填写的 PASS。证明、门控、审查及普通回归的实际结果由 [System 项目页](../../progress/archive/system.md) 及其证据索引维护。之后修改这些入口、契约、生成配置或库模型时，需求—义务—依赖记录和新证明收据共同更新；未完成范围不能通过删除需求或放大 TCB 关闭。
