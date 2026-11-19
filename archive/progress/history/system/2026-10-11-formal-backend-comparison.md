# 实际线程引用模块的 Verus 与 Lean/Aeneas 对照

- 日期：2026-10-11（America/Los_Angeles）；统一运行时间为 2026-10-12 02:55 UTC。
- 目标：参考 [Atmosphere](https://mars-research.github.io/doc/2025-sosp-atmo.pdf)，用同一个实际模块、同一契约确认实现验证路线，并调整独立 V 系列。采用其结构/身份与业务规范分离的方法；当前安全 Rust 数组池无需移植 PPtr/PointsTo 或假设其全局锁已解决 Casxi 的 SMP。
- 位置：system 的 `verify/lean-wait-refinement@cd84fa9b4304c9e1e13afef2c754921678ae86eb` 加未提交证明工程；build 的 `docs/kernel-formal-roadmap`。本轮没有修改生产 Rust、提交、合并、推送或同步 Linear。
- 结论：在该真实模块及固定工具范围内，优先选择 Verus 推进带可变状态的顺序实现验证；保留已通过的 Lean/Aeneas 等待核心和 Lean 规范/组合能力，跨环境连接另设验收。不是整核、任意 Rust、并发或机器码的工具胜负结论。

## 共同对象与契约

实际入口为 `src/objects/resources.rs` 的 `ObjectPool::retain_thread_ref/release_thread_ref`，依赖生产 `thread_index/thread_key_index`、`Rights::contains`、完整 Key 以及完整对象池类型。共同源快照包括 23 个 `src/objects` Rust 文件。二者都尝试任意 P/T、64 位 usize；任意句柄、代次、生命周期和计数值均包含，没有预先排除无权、过期、终态、零或最大计数。

契约 `verification/tool-comparison/contract.json` 的 SHA-256 为 `633c8742a9bf7050ef92a28eda85851b3b728e46f281f055ce243d043715473c`。REF-01–07 分别要求身份及错误优先级、精确保留、精确释放、失败整池保持、成功仅改目标引用数、连续保留/释放恢复原池，以及无建模 panic/索引或算术陷阱。释放终态线程是允许行为；保留时先拒绝 Dying/Dead，再判断溢出。

真实内核 `src/resources.rs` 使用 `ObjectPool<8,16>`，通用容量结论包含这个实例。独立核对时功能主库为 `feat/runtime-foundations@4b3642b2aaea948835c97f62bf5d5b2f5adf0751`，目标 `resources.rs` 与候选字节一致，SHA-256 为 `6e729b5c7b6a16d8efa7956b2af4993139a837ed51992de0995e111e6dc77c82`；lookup 函数体也一致。整个 `objects/mod.rs`、lib/main 和仓库快照并不相同，不能据此宣称功能主线或其固件已完成集成证明。

## 实际结果

| 路线 | 固定工具 | 共同契约结果 | 实际证据与限制 |
| --- | --- | --- | --- |
| Verus | `0.2026.10.04.426d8b0`、Rust `1.98.1` | REF-01–07 全部 VERIFIED | 原始两个执行体无改写；32 个声明来自六个生产文件，完整类型保留。注解逆擦除逐项字节一致，普通 Rust 类型检查通过；Verus 为 33 verified、0 errors，33 是验证器检查项统计，不是 33 项共同合同。 |
| Lean 4 + Aeneas | Lean `4.31.0`；Aeneas `d119a474f852781f8ae88a85424f2f8ba8407b82`；Charon `798016509139eb51f0d764645f76d068d34ba5f6`；Rust `nightly-2026-09-17` | UNSUPPORTED；REF-01–07 全部 NOT_RUN | 两个实际泛型入口及局部依赖由 Charon 透明提取；默认 Aeneas 产生未知 `Option::as_mut` 公理，明确拒绝。再提取固定标准库真实实现，Aeneas 在 `option.rs:768` 报 `Can't copy a mutable borrow`，退出 2；没有加入替身公理或宣称证明完成。 |

统一收据的顶层状态是 `UNSUPPORTED`，准确表达一条路线遇到支持限制；它不表示 Verus 失败，也不表示两条证明都通过。现有 wait core 不使用本次受阻路径，既有 Lean 证明的有效范围不受这个提取诊断反向推翻。

## 冻结规格下的真实源码负例

| 负例 | 隔离源码修改 | 结果 |
| --- | --- | --- |
| NEG-01 | lookup 比较忽略 generation | 生成和 Rust 类型检查通过；REF-01 后置条件被拒绝 |
| NEG-02 | 保留引用时允许 Dead 状态 | 生成和 Rust 类型检查通过；REF-02 后置条件被拒绝 |
| NEG-03 | 保留增量由 1 改为 2 | 生成和 Rust 类型检查通过；精确结果/状态后置条件被拒绝 |
| NEG-04 | 保留成功后额外清空 exit 字段 | 生成和 Rust 类型检查通过；全状态 frame 后置条件被拒绝 |

四项均为 `EXPECTED_PROOF_REJECTION`。每项重新读入实际 Rust 变异、重新生成并验证，规格与证明不改；编译错误、提取失败、超时和进程崩溃不能代替语义反例。Lean 没有完整正向基线，因此负例保持 NOT_RUN。对照前后生产快照和证明输入均一致。

## 可信边界、代价与选型

Verus 增加的结构相等/ext_equal 注解和 vstd 数组、切片、Option、Result、checked 算术及 equality 模型已显式列入工具边界。32 项源片段的对应/注解逆擦除是工程检查，仍信任选择与模块重组脚本、Rust/Verus 前端及 derive 扩展、逻辑编码、vstd 与 Z3；没有证明适配器或 Rust 编译器的元理论正确性，也没有生成由 Lean kernel 检查的证书。

Lean 路径继续保留 rustc/Charon/Aeneas、builtin 模型、sysroot/工具二进制和目标差异的信任边界；本次拒绝未知公理，不能把受阻模块算成附条件通过。两条路线都以独占且有效的 Rust 输入为前提，未证明全局 unsafe owner 如何兑现该前提、IRQ/SMP、弱内存、CPU/TLB/DMA 实际排空或二进制对应。

此次共同运行总耗时 28.724 秒；Verus 子运行 16.664 秒（含约 15.179 秒版本预检与 0.731 秒证明阶段），Lean 子运行 4.517 秒后在翻译阶段停止。缓存与初始化状态不同，且 Lean 没有执行同等证明工作，不能计算工具速度比。当前维护代价主要是 Verus 的机械选项/注解和独立 frame 规格，以及 Lean 的提取支持缺口；扩大范围仍需逐模块确认。

## V 系列调整

采用 [更新后的计划](../../../plans/archive/system.md#形式化验证里程碑序列) 与 [ADR-0008](../../../../docs/decisions/0008-kernel-formal-verification.md)：

- 新增独立 `system/V05`：T00 为本次同源对照与局部选型；T01 将所选后端接入 required 门；T02 为可检查的跨环境状态/操作连接，或在同一后端重证组合切片。T00 达到关闭条件；T01/T02 未开始，V05 整体保持 IN PROGRESS / QUALIFIED。
- 现有 V00–V04 不重编号，不复用临时合并方案曾使用的 V00/T06–T26。现有 21 个 System 里程碑、92 项任务，其中六个 V 里程碑、31 项形式化任务；旧迁移记录的 20/88/27 是当时事实，不重写。
- V00/T03 按模块选型推进真实 Thread；V05/T02 依赖其 adapter 证明，V00/T04 再依赖连接结果。V00/T05 的引用计数叶范围已有证明，完整生命周期仍 OPEN；现有 Lean required 不降级。
- V03/T06 提前验证实际低层原语和内存模型；V04/T00 的方法探测不再等到干净 CI 完成。不能由该顺序对象池的成功推定 unsafe/SMP/机器码后端已选定。

新比较仍是独立实验，未加入 `verification/targets.json` 的 required 目标。跨环境同名定理、相同文字、哈希或测试不能替代语义连接；桥未闭合时各侧定理独立成立，系统组合保持 OPEN。

## 复现与证据

system 执行 `.venv/bin/python -B scripts/compare-formal-backends.py`，每次创建新目录，工具安装不由 runner 隐式进行。

| 证据 | system 相对路径 |
| --- | --- |
| 对照总收据 | `artifacts/formal/comparison/20261012T025505.852041Z/comparison.json` |
| Lean 基线及两种提取诊断 | `artifacts/formal/comparison/20261012T025505.852041Z/lean/baseline/receipt.json` |
| Verus 基线、source-map、annotation-ledger、编译/证明日志 | `artifacts/formal/comparison/20261012T025505.852041Z/verus/baseline/receipt.json` |
| 四项变异与证明失败日志 | `artifacts/formal/comparison/20261012T025505.852041Z/verus/NEG-01` 至 `NEG-04` |
| 独立审查 | `artifacts/formal/comparison/20261012T025505.852041Z/independent-review.json` |
| 共享契约与复跑说明 | `verification/tool-comparison/contract.json`、`README.md` |
| 双后端源码 | `verification/tool-comparison/lean/runner.py`；`verus/runner.py`、`spec.rs`、`toolchain.json` |
| 对照判定测试 | `tests/test_formal_comparison.py`：18 项通过 |

总收据 SHA-256：`2894f05d536b2e83c9f1953a563cd63e2a11055ba5886122f4c8bc32082932a5`。既有 required 门的 23 项行为测试和 build 编号检查器的 10 项测试通过；完整 required proof 的新收据及最终文档校验另列下方。本轮没有重新构建固件、运行 QEMU 或操作 Pi 5；这些不由源码级比较继承 PASS。

## 既有 required 证明门复跑

在 system 证明、runner 与文档文件冻结后，执行 `.venv/bin/python -B scripts/check-formal.py run --base HEAD`，返回 `REQUIRED_TARGETS_VERIFIED`。实际重新提取 wait core、重新构建自有 Lean 证明并完成公理审计；13 项关键义务、36 个定理，绑定 793 个源快照文件，源稳定检查通过。它仍只关闭已登记的 wait-core 目标，不能冒充 Verus 比较已进入 required 门。

新收据 `artifacts/formal/runs/20261012T025515Z-73e73ac2/receipt.json`，SHA-256 为 `3d87708c48ffe8c9e6050d83f04c73e2be673516a8a78d537995a09fe9979fed`。本轮没有修改生产 Rust 或旧 wait proof；对照实验和后续 V05 的新增要求不追溯扩大该结果。

最终 build 文档检查通过：121 个 Markdown、703 个链接、21 个里程碑、92 项任务；两仓空白检查通过。编号检查器 10 项、现有 formal gate 23 项与对照判定 18 项行为测试均通过；普通固件/QEMU/实机门未在本轮重跑。
