---
kind: proposal
id: SYS-AUTH-001
status: superseded
decided_by: [ADR-0017]
---

# SYS-AUTH-001：对象权限、观察与生命周期基础切片

- 提案 ID：`SYS-AUTH-001`；规格版本：1。
- 需求依据：对象句柄只能衰减权限，观察接口不得授予进程控制；资源记账和执行占用必须保持精确错误与完整状态边界。沿用现有对象接口的既定语义，不修改生产行为以迁就提取器。
- 实现仓库：casxi-system；证明主线：Lean 4 + Charon/Aeneas；支持 64 位、泛型 P/T 和独占串行访问。
- 任务：system/V00/T04 的通用身份与权限范围，以及 system/V00/T05 的初始化、资源引用、activate 第一切片；V05/V06 的既有等待义务全部保留。
- 状态只维护在 [System 项目页](../../progress/archive/system.md)，关闭标准见 [System 计划](../../plans/archive/system.md)，遵循 [开发规范](../../../docs/governance/proof-development.md)。

## 需求与成功见证

| 需求 ID | 独立可观察契约 | 正例与反例 | 实际入口 | 义务 / 目标 |
| --- | --- | --- | --- | --- |
| AUTH-R01 | 权限包含关系覆盖任意两个 u8 位集；线程先查权限再查池，进程先查池再查权限；随后要求槽存在且完整 key 匹配 | ALL 可请求 OBSERVE；空权限可请求零位；异池且缺权限时，两类接口按各自既定优先级拒绝 | `Rights::contains`、`thread_index/thread_key_index/process_index` | OW-09 / object-waits |
| AUTH-R02 | Thread/Process restrict 仅在请求为原权限子集时成功，保留 pool/slot/generation；连续衰减等价于合法的直接衰减，任何成功结果不放大原权限 | ALL→OBSERVE→零位；OBSERVE→CONTROL 拒绝；任意未知位同样按位集处理，不静默截断为 ALL | `ThreadHandle::restrict`、`ProcessHandle::restrict` | OW-09 / object-waits |
| AUTH-R03 | 观察操作返回目标记录的精确信息；thread_process 返回所存 owner key 且仅给 OBSERVE；整个池只读 | OBSERVE 句柄可观察、CONTROL-only 不能观察；thread_process 不授予 CONTROL，也不额外断言 owner 在池中有效 | `process_info/thread_info/thread_process` | OW-10 / object-waits |
| AUTH-R04 | pool 非零、P/T 非零且保留量不超容量时初始化成功：所有表为空、active=None、next_generation=1、计数为零且配置原样保存；否则 InvalidConfiguration | P=T=1、保留量为零可成功；零池、零容量、超限保留量拒绝 | `ObjectPool::new` | OW-11 / object-waits |
| AUTH-R05 | 四种资源各自独立记账。retain 在通过身份/CONTROL 后要求 Alive，再检查精确 +1 溢出；release 不要求 Alive，精确 -1 并检查下溢。错误保持完整池，成功仅写指定计数，合法 retain→release 恢复原池 | 四种资源均覆盖零与最大值；Dying+最大计数的 retain 应先报 InvalidState；Dying 的非零 release 允许排空 | `ResourceRefs::counter/clear`、`retain_resource/release_resource` | OW-12 / object-waits |
| AUTH-R06 | activate 先校验线程身份/CONTROL，再拒绝已有 active，最后要求 Ready；成功只将目标置 Running 并将 active 设为该完整 key | 有效 Ready 且 active=None 成功；Busy 优先于目标状态错误；无效句柄不能被 Busy 掩盖 | `ObjectPool::activate` | OW-13 / object-waits |

## 独立规格与设计边界

位集包含用集合包含/按位关系表达，不限定只有公开常量 1、2、3；输入量词不因当前调用者只请求 CONTROL 而缩小。两个查找接口现有错误优先级不同，规格分别描述。精化覆盖业务错误和 Aeneas 外层执行失败，逐操作不要求有效句柄、无溢出或全池良构性来隐藏错误分支。

初始化建立空表与配置关系。资源操作的 frame 比较整个 ObjectPool，包括非目标进程、线程、端点、通知、authority、代次、active 和审计计数。可变 counter helper 还需证明返回值与写回仅对应所选字段；不能只证明读取结果。clear 当且仅当四个计数均为零。

activate 仅记录执行/栈占用元数据，不执行上下文切换，不证明硬件已开始或停止运行。release_resource 的数学计数正确不证明 CPU/DMA/映射/等待实际已排空；调用者必须建立真实排空条件，后续 V02/V03 连接该责任。thread_process 反映实际所存 owner，owner 存在性和代次一致性需完整池不变量支持。

本切片保留 [SYS-WAIT-001](object-wait.md) 的 Thread 初始化、adapter、core、等待外层及组合定理。T04 的新增通用权限结论成为等待依赖的更广输入域证据，不改变原 WAIT-R01–08。T05 建立并保持跨表 owner/live/allocated/active/refs 与容量不变量（POOL-INV-01–06）；create 与代次不复用归 system/V00/T27，stop/quiesce/finish 归 system/V00/T28，reap 归 system/V00/T29，有限生命周期轨迹归 system/V00/T30；这些未证明实现保持 OPEN，不能列为 TCB 关闭。

## 提取、追踪与拒绝验证

保持生产 Rust 不变，扩展同一个 ObjectWait 提取工程中的实际 roots。独立 Lean 规格、公开定理、源码负例和输入域登记由 system 的 `verification/object-waits/contract.json`、`proofs.json` 与 `verification/development/features.json` 承载。所有旧 required 目标与负例继续执行。

新增真实源码负例至少涉及权限包含/衰减、错误优先级、观察授权、资源字段/算术和 activate 的允许写集合。变异必须先通过实际提取和生成代码类型检查，再由冻结的对应定理拒绝；工具失败、类型错误、超时和资源不足不算负例通过。生产缺陷按既定意图修复并重验影响闭包，不能削弱规格。

准入策略扩大前，独立审查新规格的量词、实际调用、frame 与 TCB；保留原遗留快照的身份和未覆盖代码。只有实际全域证明完成的函数体才可以从冻结范围迁入已证明范围。相同方法名须精确定位到所属 impl，重复或歧义定位必须拒绝。新增证明或 CI 工具文件属于明确的受审策略迁移，不允许使用自动刷新遗留基线的入口。

## 验收与结果引用

按提案/语义审查、实际提取、Lean 核心检查及公理审计、组合与实际源码负例、required 和功能门分别给出精确输入收据。Rust、目标构建、QEMU 与真实 CI 独立记录；本轮没有生产行为修改时不继承或新造硬件验收。运行使用 system/V00/T04 D3 的封存安装，干净目录 bootstrap 由 system/V00/T02 另行验收；生成文件存在或安装成功不代表功能证明完成。

安全要求为权限不放大、身份精确和状态更新原子性；本切片是有界串行操作，不承诺外部事件活性、公平性、实时上界、性能或 SMP。机器语义和编译对应由 system/V08/T01、system/V03/T03 及 system/V04 的后续任务承担。实施状态和新证据只维护在 [System 项目页](../../progress/archive/system.md)。
