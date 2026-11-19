---
kind: proposal
id: SYS-ACT-001
status: superseded
decided_by: [ADR-0017]
---

# SYS-ACT-001：激活准入修复与独立规格采纳

- 稳定提案 ID / 版本：`SYS-ACT-001` / 1。
- 责任仓库与配置：casxi-system；64 位 `usize`、泛型 P/T、独占串行对象池访问；实际入口为 `src/objects/activation.rs` 的 `ObjectPool::activate` 与 `ObjectPool::activate_on`。
- 功能责任：CAP-23、[system/M08/T02](../../plans/archive/system.md#systemm08-多核系统与并行作业)；不改变 system/M07/T00、system/M14/T00 的关闭条件。
- 证明责任：[system/V00/T05](../../plans/archive/system.md#systemv00-形式化工程与对象生命周期)（激活调用闭包）、[system/V07/T01](../../plans/archive/system.md#systemv07-主线证明门恢复与工具再资格)（每核激活与 SYS-ACT-001 兼容定理）、`system/V00/T28`（`quiesce_on` 总性）；准入经 `system/V07/T02` 通道登记（原 [system/V06/T01–T02](../../plans/archive/system.md#systemv06-功能证明准入与开发流程) 已结案）；调用组合及架构连接分别由 `system/V03/T04`、`system/V02/T02` 承担。
- 本提案规定修复及证明责任；当前实施及验收状态只维护在 [System 项目页](../../progress/archive/system.md)，遵循 [证明驱动开发规范](../../../docs/governance/proof-development.md)。

## 需求与采纳范围

本提案采纳既有独立规格 `SYS-ACTIVATION-MIGRATION-001` version 1 作为生产修复与后续证明的语义依据。冻结来源为 casxi-system `bfabae935232c0f29aaf786a5653b6ddb294d782` 的 `verification/group-stop/activation-migration.md`，SHA-256 为 `c5a0c9955e6669044e17327580ab2c097b1f0411ee3546223865301b5a7c0ace`。接收分支须保留该规格身份并逐项核对适用实现；本文不复制其完整错误顺序、状态投影或技术定义。

采纳修复意图不等于接受形式化结论，也不将另一分支的运行收据转移到接收分支。该规格是旧 OW-13 激活部分的显式语义继任者：owner 无效统一返回 `InvalidState`，原始 CPU 越界在索引前按规定顺序返回 `InvalidState`。旧线程句柄的 `PermissionDenied`、`WrongPool`、`StaleHandle` 及两入口不同的错误优先级保留；不另定 owner 错误策略。

下列需求是本提案的追踪项，所列证明义务均为 OPEN；不是已经登记或完成的 required target。

| 需求 | 可观察行为与正反例 | 实际入口及依赖 | 待独立登记和验证的义务 |
| --- | --- | --- | --- |
| ACT-R01 | 两入口对全输入域返回普通 `Result`，不存在 panic 或提取语义的外层失败。owner 缺失、越界、完整身份不匹配、非 Alive 按序拒绝；`activate_on` 覆盖全部 256 个原始 CPU 值 | `activate`、`activate_on` → `activate_inner`；`thread_index`、`process_index` | 两个真实入口的全域精化、查找连接与无外层失败；不能只证明 helper |
| ACT-R02 | 复合错误遵循独立规格的首次适用规则：legacy `activate` 的身份错误先于 Busy；`activate_on` 的 legacy Busy 先于身份错误，CPU 越界先于非 legacy 重复 claim；owner 无效先于 serial 耗尽 | 两个入口的 wrapper 与 `activate_inner` | 精确返回值和错误优先级；拒绝因添加全池良构检查而改变既定顺序 |
| ACT-R03 | 有效 Ready 线程、完整匹配的 Alive owner、允许的空 CPU 槽及非零 serial 是成功见证。仅写目标线程状态、选中 activation 槽和下一 serial；`u64::MAX` 可用一次后变零，匹配的零 key generation 仍可成功 | `activate` 返回 `Ok(())`；`activate_on` 返回精确 nonlegacy receipt | 成功后置条件、精确 receipt、允许写集与非空见证；耗尽不得回绕 |
| ACT-R04 | 每次拒绝保持整个池不变；成功也保留所有非目标字段，包括其他对象表、配置、引用、等待及诊断计数 | 两入口及其全部实际被调用操作 | 全池错误帧与成功帧；宿主夹具快照不能替代任意池证明 |
| ACT-R05 | 旧 OW-13 原件不变；继任规格的全域证明与旧／新兼容分别交付，不将旧 theorem 添 owner 或 serial 前提后冒充同一结论 | 两入口；旧 scalar 激活与新 receipt 数组表示 | 按冻结规格的 `alpha` 证明 legacy 返回值及投影后态兼容；parallel 入口独立证明；兼容范围含全部旧拒绝分支，只有旧成功分支附加 owner 有效和 serial 非零，并给出非空见证 |

输入域为所有可表示且已初始化的有效 Rust 池值与句柄，包含零容量、任意权限位、计数器、不一致元数据及 `Cpu(u8)` 的全部值；不添加公开 API 可达、构造成功、owner 存在、非零 key generation 或 CPU 已准入前提。有效 Rust 值不包括未初始化内存、非法枚举判别值或并发写入。完整字段定义和量词以冻结独立规格为准。

安全要求是精确身份、无越界／panic、错误原子性及允许写集。元数据操作应对每个输入完成，但不承诺调度公平性、实际执行进展、WCET 或性能改善；这些要求不能由无 panic、有限测试或证明数量推出。

## 设计、依赖与影响闭包

本次最小修复复用既有受检 owner 查找和原始 CPU 范围检查，保留查找顺序与成功写入；不暴露生产私有构造器，也不把内部临时查找句柄变为对外 authority。全域输入下的 owner 有效性由操作本身检查，不借用调用方不变量消除拒绝路径。

实际调用连接包括 `src/execution/lifecycle.rs::Manager::begin` 和 `src/execution/parallel.rs::Manager::dispatch_fixed`：对象激活只产生元数据 claim，不执行用户指令，也不证明 CPU 已上线、预算已准入、root/栈准备完成或硬件已停止。调用方的 CPU 引用／Owner reserve 回滚、事务独占、实际停止及后续结算继续保留为组合义务，不能改列为可信软件假设。

旧 `verification/object-waits/contract.json`、`proofs.json`、`ObjectWaitProof/Activation.lean` 及冻结提取范围保持原身份；历史 scalar 激活基线为 `f64f308dc44fe9c86a1af56ba95913fb3df65d88`。本提案补充 [SYS-AUTH-001](object-authority-lifecycle.md) 的 AUTH-R06 历史范围，不覆盖或追认其旧语义。接收分支的新需求—两个实际入口—全域义务—依赖—源码负例映射须经独立策略迁移纳入 system 的 `verification/development/features.json` 与 `verification/targets.json`；未完成登记和证明时继续 OPEN，不通过刷新旧 legacy hash、删除旧义务或缩域准入。

`quiesce_on` 对任意 receipt／原始 CPU 的总性、quiesce／终止／退出／reap 对耗尽状态的生命周期保持、旧／新兼容定理、初始化与全部调用方闭包均不由本次两入口修复关闭。SMP guard／内存序、实际上下文、共享停止／回收及机器码对应仍由既有 M/V 任务分别验收。

## 验收与实施记录

先绑定独立规格与修复前反例，再在接收分支运行实际入口回归：两入口的 owner 缺失／越界／完整 key／异池／非 Alive、匹配零 generation、serial 最大值与耗尽、复合错误顺序、全部 256 个 CPU 值以及完整夹具帧。人工构造的有效 Rust 状态不声称可经公开生命周期到达；测试通过不替代全域精化。

实际 Rust 提取、独立 Lean 规格精化、全池帧、无外层失败、兼容及调用组合分别留证。真实源码负例必须先成功提取并通过生成代码类型检查，再由对应的未削弱定理拒绝；工具、导入、类型、超时或资源失败不能算语义反例成功。源码、配置、工具和证明变化后重验影响闭包，旧 required 目标及负例不移除。

适用 Rust 回归、目标构建、QEMU 与 required／feature 门按最终输入分别记录；未执行项保持 NOT RUN，未证明项保持 OPEN。发现生产错误按采纳语义修复，提取问题在工具边界处理。有限运行、局部提取或本提案落盘均不授予正式功能、完整生命周期、全内核或 T00 验收。

后续实施与证据仅链接至 [System 项目页](../../progress/archive/system.md) 和实际发生的历史记录；不在本提案维护第二份状态台账。
