# Lean/Aeneas 提取失败的根因复核

- 日期：2026-10-11（America/Los_Angeles）。
- 范围：复核[同源后端对照](2026-10-11-formal-backend-comparison.md)中的 Lean/Aeneas 失败，区分配置、实现缺口与方法限制。
- 位置：system 的 `verify/lean-wait-refinement@cd84fa9` 加既有未提交工程；生产 Rust、原固定工具和旧比较收据未改。本轮不提交、合并、推送或同步 Linear。
- 结论：**已证实是可定位的提取配置与工具实现问题，不能据此判定 Lean/Aeneas 不适合可变 Rust。第一处障碍已由原工具和原源码解决；原对象池完整 Lean 证明仍未完成。**

## 分层诊断

| 层次 | 实验与根因 | 当前结论 |
| --- | --- | --- |
| 原比较复现 | 原 runner、原源与固定工具重跑，仍拒绝未知 `as_mut` 公理并报 mutable borrow copy | 原 UNSUPPORTED 是真实观测；其适用范围必须收窄到当时配置 |
| 外部标准库 MIR | `--sysroot=default` 使用发行标准库；Charon 对外部函数取 optimized MIR，实际 `as_mut` 含 `Some(copy mutable_borrow)`，Aeneas 拒绝 | 不表示 Rust 源码违反借用规则，也不是 Lean 逻辑能力限制 |
| 可保持源不变的第一项修复 | 原 Charon/Aeneas + 固定 Rust/Miri 的 full-MIR sysroot，真实标准 `as_mut` 提取、生成、Lean 编译均通过，无新未知公理 | 配置修复已实测 PASS；缺 Miri 时默认模式会 fallback，须显式检查实际 sysroot |
| 独立泛型 builtin 缺口 | 原对象池改用 full-MIR 后可生成 Lean，但 `Option<&mut T>::unwrap` 期望“值＋回写函数”，普通 Option 模型只返回值 | Lean 拒绝类型；`--monomorphize-mut` 未修复。值类型 Option<usize> 对照成功，local match unwrap 成功 |
| 透明 unwrap 的替代路径 | 透明提取 unwrap、再透明 unwrap_failed，含/不含 mono，仍报 `Unexpected result: Cps.Unit` | 非返回辅助调用处理是当前源码分析的根因推断，仍待修复回归确认；不能把第一项修复说成整个模块已打通 |
| 最小源码适配 | 仅隔离副本的两个 `.as_mut().unwrap()` 换成直接 match；完整原类型、身份判断、状态、计数逻辑保留 | 任意 P/T 提取、生成、Lean 编译通过；没有宣称改写等价或 REF 合同证明 |

补充的外部 helper 对照中，仅把依赖的 MIR 优化设为 `-Zmir-opt-level=0` 就从失败转为全链编译通过；仅设置 `-Copt-level=0` 不够。本地 match、if-let、显式 reborrow 与 const match 的八项对照均通过。三个针对实际提取 local Option helper 的 forward/write-back 定理通过 Lean 检查，依赖仅 `propext` 和 `Quot.sound`；它们不是对象池 REF-01–07。

已保存窄范围的 `OptionUnwrapMut` 工具源码候选补丁，状态明确为 `UNCOMPILED_CANDIDATE`，没有安装完整 OCaml 构建环境或替换原工具。候选 Lean 模型另有三个局部等价/错误/回写定理及一个错误回写负例：正向通过、负例被拒绝，仍不等于候选翻译器通过回归或原始生产模块已证明。

## 对选型和 V 系列的修正

上一轮“复杂可变 Rust 顺序实现优先 Verus”的推广超出了比较证据。现收窄为：**Verus 已完成当前线程引用切片的合同证明，可以继续保留和接入；Lean/Aeneas 同样保留为实际 Rust 实现后端候选，在修复提取支持后按同一合同重新对照。** 不把提取配置失败当成方法淘汰条件，也不把生成成功当成证明完成。

- V05/T00 的历史比较与局部 Verus PASS 保留；新增诊断不追溯改写旧收据。
- V05/T01 接入 required 前记录明确 sysroot、禁止不知情 fallback、审查 builtin 特化与全部源变换；试验 runner 不等于 required 后端。
- 后续修复优先保留生产源；如果选择直接 match 的小重构，需验证实际生产版本及普通回归。生成物手改、替身公理、盲目 Copy→Move 均不能关闭原义务。
- 修复后仍须完成 REF-01–07、四项真实源码变异和同等范围成本对照，再扩大选型结论。V05/T02 跨环境连接以及生命周期、SMP、机器层义务保持 OPEN。
- 本轮不新增空里程碑、不重编号；现有任务的关闭条件不降低。

## 工具与可信边界

实际 compiler 为 `rustc 1.100.0-nightly (923c95cdf 2026-09-16)`，固定 toolchain 名为 `nightly-2026-09-17`；Aeneas `d119a474…` 的官方 Charon pin 与本机 `79801650…` 匹配，没有版本混用证据。上游 [issue 1215](https://github.com/AeneasVerif/aeneas/issues/1215) 仍记录含引用的泛型支持限制，[PR 1218](https://github.com/AeneasVerif/aeneas/pull/1218) 是文档改动，不能当作已发布修复。

full-MIR sysroot 在隔离目录安装和构建；全局及旧固定工具不变。原安装、隔离安装和官方固定 Rust commit 的 `option.rs` 哈希相同；重新构建的 core.rlib/rmeta 相同，但并非所有 sysroot 文件均逐位一致。Miri 使用 `cfg(miri)`、MIR 优化级别 0、部分检查 pass 关闭、debug assertions off、overflow checks on 和 dummy codegen；`option.rs` 没有 miri 条件分支。以上只是源码提取配置证据；整个重建 sysroot 与生产运行环境的语义对应以及生产二进制语义等价均未证明。编译器、Charon/Aeneas 翻译与 builtin、Lean 环境、独占有效 Rust 输入等边界仍需明示；不新增硬件或并发结论。

## 证据与复现

system 工件根：`artifacts/formal/aeneas-investigation/20261012T033406Z/`。`manifest.json` 绑定导出的实验文件，不复制大型工具与依赖缓存。收据保留真实执行时的绝对路径；转存不改写历史 argv。

| 工件 | 内容 |
| --- | --- |
| `original-production-replay/receipt.json` | 原生产比较 runner 的本轮复现 |
| `full-mir-probe/receipt.json` | 原标准 as_mut 的 full-MIR 正向结果 |
| `production-full-mir/receipt.json` | 原对象池 full-MIR 与 transparent unwrap 三项对照 |
| `production-full-mir-panic/receipt.json`、`production-full-mir-panic-mono/receipt.json` | 展开 unwrap_failed 的失败对照与源稳定性 |
| `sysroot-provenance/receipt.json` | compiler/Miri、源码、构建参数和 std 产物身份 |
| `standalone-replay/suite.json` | 22 个基础诊断 case 和三个 helper 定理的独立完整重跑；source_unchanged=true |
| `run-investigation.py` | 诊断工件脚本；`--project CHECKOUT --output NEW_DIR`，使用已有固定工具，不隐式安装或修改生产源 |

基础诊断套件完成不表示每个 case 成功：保留预期失败用于定位。原对象池的 Lean REF-01–07 和有效合同负例仍为 NOT_RUN；生产重构未落地。本轮没有固件、QEMU 或 Pi 5 验收。

## 收尾校验

导出工件共 545 个文件、17,836,728 字节，逐文件复制后哈希核验通过；manifest SHA-256 为 `c9192def9aea41cbf36d7440b69e68846603eceffc5e7b2b6cab5bec76e6b6fa`。原 LLBC 提取根审计确认两实际入口、任意 P/T、透明函数体，以及六个内嵌生产文件与实际输入逐字一致。

system 文档冻结后，重新执行既有 `.venv/bin/python -B scripts/check-formal.py run --base HEAD`，结果 `REQUIRED_TARGETS_VERIFIED`；wait-core 为 `VERIFIED_SCOPED_REFINEMENT`，36 个定理通过。新收据为 `artifacts/formal/runs/20261012T034218Z-586179b9/receipt.json`，SHA-256 `7906fca0005277413816705de7891d78b74909a185beec980d5bdf0f2a1888c7`。这仍只证明已登记的 wait core，不把新配置、候选工具补丁或对象池合同计入覆盖。

build 文档检查及两仓空白检查通过；计划仍为 21 个里程碑、92 项任务。没有修改生产 Rust、原固定工具或 required 目标，也没有执行固件/QEMU/实机验收。
