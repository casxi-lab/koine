# Option mutable unwrap 修复与原生产模块证明

- 日期：2026-10-11（America/Los_Angeles；原始收据 UTC 日期为 2026-10-12）。
- 关联：system/V05/T00；V05/T01–T02 和 V00/T03–T05 的后续交付分别保留。
- 位置：system 独立 `verify/lean-wait-refinement@cd84fa9b4304c9e1e13afef2c754921678ae86eb` 加未提交验证工程；build 为 `docs/kernel-formal-roadmap@8f1a61d42a5ba10e8eba29dd575efa958aee5b2a` 加未提交规划。本轮未修改生产 Rust、旧固定工具或 wait required 注册项，不提交、合并、推送或同步 Linear。
- 延续：[原失败诊断](2026-10-11-aeneas-failure-diagnosis.md) 的 full-MIR 配置修复，进一步完成窄 unwrap 工具适配和原生产模块的实际 Lean 契约；原 UNSUPPORTED 收据保留原配置及当时结果。

## 已完成的工具与证明证据

隔离构建工具以 Aeneas `d119a474f852781f8ae88a85424f2f8ba8407b82` 为 base，应用 `OptionUnwrapMut` 补丁；最终 patch SHA-256 为 `6db19bea36561c0130b4a5f5fc4fc05d290c897e0b3b7bb9247bc9b569d72329`。Charon 仍为 `798016509139eb51f0d764645f76d068d34ba5f6`，实际 compiler 为固定 `nightly-2026-09-17` 的 `rustc 1.100.0-nightly`；Lean 为 4.31.0。安装清单记录源码、依赖、实际二进制、backend 及 sysroot 身份，不替换旧 wait 工具。

selector 只特化 Lean 后端、实际标准 `Option::unwrap`、直接 `&mut T` 且 referent 在 TypesAnalysis 当前表示中无可见借用的形状；自由类型参数仍抽象，不能由此宣称任意实例无借用，实际生产 Thread 为具体无借用类型。模型在 None 返回 panic，在 Some 返回值和把最终新值写回 Some 的函数。generic/value-only/multiple-writes/reborrow 四个工具样例生成并类型检查通过；nested borrow 仍明确拒绝。生成 helper 的 all-inputs 等价覆盖 None，冻结规格的旧值/None 坏回写模型被拒绝。上述证据不等于固定标准库已经形式化精化，也不能扩大为任意嵌套借用均受支持。

实际 `ObjectPool::retain_thread_ref/release_thread_ref`、完整生产类型和身份查找没有重写；以显式 full-MIR sysroot 提取，生成代码未手改。Lean baseline 对 REF-01–07 全部通过：全部类型合法的池与句柄、泛型 P/T、64 位配置、精确权限/池/槽/代次错误顺序、终态与计数边界、全池错误/成功 frame、retain 成功后 release 成功且恢复原池，以及所有输入无外层执行失败。没有加入全局良构、不溢出、有效句柄或非终态前提。

第一份统一 baseline 收据为 system `artifacts/formal/comparison/20261012T041727.488755Z/lean/baseline/receipt.json`，状态 VERIFIED；其 25 个定理闭包仅有 `propext`、`Classical.choice`、`Quot.sound`。独立审阅时六份证明源与实际编译副本哈希一致，开发阶段证明输入与真实工具生成物逐字节一致；最终验收的生成物身份以各次新收据为准，源路径注释差异不能用开发副本哈希替代。辅助定理的数量不扩大七项契约范围。

## 统一比较与拒绝边界

首轮统一运行 `artifacts/formal/comparison/20261012T041727.488755Z/comparison.json` 最终为 FAILED：两边 baseline 均 VERIFIED，Lean 的其余三类与 Verus 的四类源码变异都得到 EXPECTED_PROOF_REJECTION，只有 Lean 代次变异为 INCONCLUSIVE。该变异移除了一个可选生成 helper，证明同时出现未知符号与实际未解身份目标，因此没有计为有效语义拒绝。随后仅调整证明依赖组织，移除单独引用可选生成 helper 的辅助定理，并在存在该定义时才展开它；公开精化命题、独立规格和生产源码均未改变。冻结后完整重新生成和重跑，最终结果见下节；旧尝试不回写。

每个有效负例均须先由其变异生产源完成提取、生成与类型检查，再被未修改契约的目标证明拒绝；工具崩溃、未知定义、类型错误、资源耗尽及混合错误不能代替。冻结的四类变异分别破坏代次检查、终态拒绝、精确加一及成功 frame；仅四类都满足判定才计完整敏感性证据。跨冷热运行时间不用于后端速度优劣排名。

## 冻结后的完整重验

最终统一收据为 system `artifacts/formal/comparison/20261012T042448.277703Z/comparison.json`，SHA-256 `3a1c4507e73c111e1594c8af2322d1ab2ebe7cfa599005e534095084242f4b89`，状态 **VERIFIED_COMPARISON**。同一冻结生产快照的 Lean 与 Verus 各完成 REF-01–07，四类变异各在两条路径取得 EXPECTED_PROOF_REJECTION，共八次有效源码证明拒绝。Lean 最终闭包为24个定理、10个公开义务定理；相对首轮25个仅删除依赖可选生成函数名的辅助等式，七项契约和全输入量词不变。闭包仅含标准三个逻辑公理，生成物未手改。

| 同一冻结契约 | Lean + Charon/Aeneas | Verus |
| --- | --- | --- |
| 实际范围 | 泛型 P/T、64 位、全部类型合法池/句柄、操作期间独占 | 相同 |
| REF 与源码负例 | 七项 REF、四类有效证明拒绝 | 七项 REF、四类有效证明拒绝 |
| 证明检查 | 24 条定理的 Lean kernel/公理闭包审计 | 33 项验证检查、注释/擦除对应 |
| 工程收益 | 可复用已有 wait 规范与 Lean 组合基础，实际状态连接仍待证 | 保留同契约独立实现复核 |
| 维护与可信边界 | 窄 Aeneas 补丁、full-MIR/std/builtin 与翻译维护；kernel 检查不证明翻译器 | 机械注释/擦除、编码与 vstd/SMT/Z3；不自动形成 Lean 可检查证据 |

Lean 的实际失败定理为 NEG-01 的 `RefProof.thread_index_refines`，以及 NEG-02–04 的 `RefProof.retain_refines`。收据中的依赖 REF 标签说明受影响义务，不能说下游每个性质都分别执行并被反例推翻。源码行数、定理数量或可信公理数量不作为证明强度排名；运行时间只说明本机该轮阶段成本。

Lean 最终 baseline `RefCompare.lean` SHA-256 为 `d1ea253b94ee1a9474b780bf9ad5299b99f0c5bc5c25b3449d3bf74430a20bf1`；共同 contract SHA-256 为 `633c8742a9bf7050ef92a28eda85851b3b728e46f281f055ce243d043715473c`。真实对象模块的23文件快照、两后端规格/证明/runner、安装清单和执行前后身份均绑定收据。新工具清单包含1,387个源码文件、35,247个运行期文件（含 auxiliary/private/server/IR），补丁身份不变；这是工具来源与稳定性检查，不是工具语义已经证明。

最终 comparison 下 `lean/baseline/receipt.json` 的 SHA-256 为 `67e949db2784215fe68661345964f44139b274120a5816e8eacc81f7ec0ee0b7`，`verus/baseline/receipt.json` 为 `486c1fbc239c0a4368ee61918b013c0c33ce442d6c8bc29ddff740faed013788`。

修复工件导出 `artifacts/formal/aeneas-repair/20261012T041600Z/manifest.json` SHA-256 为 `c9c276b6eb81712df43a33a4ba12ae9706b6c78138bdb8640190440d3f41012a`；补充工具运行期身份清单的 `20261012T042400Z/manifest.json` 为 `626bed204f113ce5f00fb2c10e925a7f60b9a9bee6beaf1a3e1e8b76517b678d`。大型工具与缓存不作为版本化源码复制；实际 argv 和运行路径保留在原始收据。

收据判定测试为18项统一比较测试、20项 Lean 判定测试，均通过；既有 required 门23项测试另计，共61个不同单元用例。它们与24条引用定理、36条等待定理、四类源码变异及工具模型回归分别计数。大量工具文件哈希和并行 wait 重验影响 wall time，不据此比较一般证明速度。

## 可信边界及计划影响

full-MIR 构建使用 cfg(miri)、MIR 优化级别 0 等提取配置；固定 option.rs 与 compiler/source 身份已核对，但整个 sysroot 与生产二进制语义对应未证明。Rust/Charon/Aeneas 翻译、窄 builtin 编码、Lean 环境及有效 Rust 值/整个操作的独占访问仍为明确边界。panic 消息、track-caller、展开/abort 机器路径、unsafe、弱内存及硬件行为不由这里覆盖。Verus 的机械注释/擦除对应、vstd/编码及 Z3 可信边界独立保留；两侧文字相同的契约不是机器可检查的状态桥。

V05/T00 原 COMPLETE/PASS 来自允许另一后端 UNSUPPORTED 的历史局部比较；新证据只增强该范围，不新关闭任何任务。V05/T01 仍需新引用目标 required 接入、维护补丁和严格收据门；V05/T02 仍需实际 Thread/wait/池状态和逐操作连接。等待/对象顺序组合优先复用 Lean 规范与精化，Verus 保留独立复核；修复后的统一正负证据闭合后，采用 Lean 优先的顺序组合工程路线；这不意味着 T01/T02 已完成。V00/T03 的 ctor/snapshot 往返不同于本次引用往返；V00/T04–T05 的 wrappers/衰减/完整生命周期、V00/T02 干净 bootstrap/真实 CI 均未完成。

仍为 V00–V05 六个独立里程碑、31 项形式化任务；不重编号，不复用历史 V00/T06–T26，不改变 M 功能或应用目标。七项共同义务不能因两个后端各证一次而称为14种性质，四类源码变异与模型/runner 测试分别计数。没有固件、QEMU 或 Pi 5 新验收。

最终 system 源冻结后，既有 wait required 门重跑为 `REQUIRED_TARGETS_VERIFIED`，单目标为 `VERIFIED_SCOPED_REFINEMENT`：13 项关键义务、36 个定理通过。新收据 `artifacts/formal/runs/20261012T042511Z-8a41a15b/receipt.json` 的 SHA-256 为 `b7531535b807edd0f05e94ca07d9a38cc1de679447c164021cd98a4f3709fecb`。旧 `20261012T034218Z-586179b9` 收据保留原输入范围；新引用实验、工具修复或比较负例不计入 wait required 覆盖。最终状态统一维护在 [项目页](../../archive/system.md)，规划/后端维护门见 [System 计划](../../../plans/archive/system.md)。
