# 初始化证明脚本与工具边界复核

本批接续 [初始化兼容性与正控边界](2026-10-17-initializer-compatibility-boundaries.md)。system 的单行证明修正已提交并推送至 `feat/shared-group-stop@cf64f520a2ad88f8e19dce459d279cb07e366065`，远端同名分支回读一致。生产 `src`、独立规格和全部 14 条定理陈述不变；本条不授予 required、功能或整核验收。

## 初始化正控与证明修正

字面量正控运行 `20261017-negative-literal-execution` 已真实退出 1，保留 `STOPPED_INCONCLUSIVE`。Charon、Aeneas 和生成 Lean 编译通过；冻结证明最后的 `rfl` 面对两个等式的合取失败，四项实际源码负控未启动。该失败不同于前次 helper 的 monadic bind 障碍。安装、私有 backend 及复用基线的终态校验通过，原收据和 705 文件清单保留。

修正仅将 `new_refines` 的 `all_goals rfl` 改成 `all_goals (try constructor) <;> rfl`。结构分解仍由 Lean 内核检查，每个剩余等式仍须自反性证明；没有增加公理、前提或输入限制。根复核确认其余文件字节完全一致。旧证明 SHA `14718e3ad51716516e4ea7f9aa5daf4f8167b783fee62e6fe878f7a35620ed83` 保留，新证明 SHA `0c7295b2b7d18ede9355664c17350c0ca590879bc3e2639ed110c0d7e974b4d5`。

独立诊断分别导入历史生产基线与刚完成字面量正控的实际生成模型，在新目录编译这份新证明，再逐项审计同组 14 个定理。四个真实 Lean 命令均退出 0，每条限定 60 秒、两个线程；两组公理清单均只包含既有 `propext`、`Classical.choice`、`Quot.sound`。全部绑定输入和两个新编译证明回读通过。生产基线留下两条 unused/unreachable `rfl` linter warning，字面量正控没有 warning；不能表述为全部无警告。

这是相同 14 条定理在两个模型上的证明脚本诊断，不是 28 条新增定理，也不是把原失败改为通过。新的两个正控和四个真实 Rust 变异须在新证明身份下冻结后执行；四项语义负控在本批仍为 `NOT_RUN`。原严格负控分类与独立生成模型反例要求保留。

## 实例命名修复的小型检查

私有候选只将 Aeneas discriminant 实例名绑定至完整类型名，未编辑生成模型或封存安装。实际库编译退出 0；进程观察与 Lake 构建记录均只涉及 `Aeneas.Data.Discriminant`、`Aeneas.Data`、`Aeneas` 三个库模块。包外 `AeneasExtract`、`ExtractLeanKeywords` 可执行依赖未运行，不能将此称为完整包重构建。

`20261017-compatibility-discriminant-qualification-01` 的 13 条公共用例均符合预期：两个独立同名枚举模型在候选后端联合导入通过，显式实例名和取值检查通过，错误数量及占名反例在指定边界拒绝。但原始与候选后端的私有枚举样例都出现 `invalid scope`、后续歧义和错误恢复产生的 `sorryAx`；两项均保留失败，私有证明不被接受。按原驱动守卫，17 项公理审计未运行，聚合状态为 `FAILED_OR_INCONCLUSIVE_DIAGNOSTIC`，真实退出 1。

完整安装、seed、输入和两个 runtime 的后置核对通过；原始 runtime 无变化，候选 runtime 只有该轮允许的 42 个构建 facet，源码另有精确一文件差异。后继检查须将私有枚举明确保留为既有不支持边界，重新执行公共用例与全部 17 项公理审计，不能把该次失败改成资格通过。根逐项检查实际历史模型的 10 个和当前模型的 8 个标注枚举，均没有 `private inductive`；这只说明后续实际模型所用类型的范围，不证明兼容桥。

## 翻译器候选与未完成范围

函数项适配器前三轮私有编译均保留诊断失败：先发现实际 ABI 构造器命名错误，再发现 `Types.fn_ptr` 的类型推断歧义，第三轮已越过五个候选源码文件的编译，但在私有夹具 `LocalId` 名称及 GMP 链接路径失败。每轮记录真实退出和完整输入稳定性；复用只限独立复制的已终态私有诊断缓存，明确标为未取得资格的构建输入。实际 Rust 翻译、语义负控、新工具资格与新 seal 尚未完成。

81 条初始化兼容桥与 99 项联合公理审计仍未检查；当前完整 required 未重跑，feature 元数据仍为既有 `REJECTED`，15 项共享组父义务和六个激活子依赖全部 `OPEN`。本批没有新增 Rust/QEMU 运行数、main 合并、Linear 同步或硬件验收。M07/T00、M14/T00 完整生态审计继续并行且未完成。

## 固定原始证据

以下路径相对 system 的 `shared-group-stop` 工作树，失败与后续诊断分开保留。

| 产物 | SHA-256 |
| --- | --- |
| `artifacts/formal/pool-initialization/20261017-negative-literal-execution/receipt.json` | `0fa392d2ddb587bf1de2d7d5b646cc010377c8a6101c208129dba189d91a656f` |
| `artifacts/formal/pool-initialization/20261017-initializer-proof-diagnosis/receipt.json` | `d55c5304d74bf743380f540efeda63e2b747799acc1a716b44b2816dc2f87995` |
| `artifacts/formal/pool-initialization/20261017-initializer-proof-diagnosis/summary.json` | `1cc380a64811e3535ea21a004740c173863413654123ec10109a8aef9a7dda0e` |
| `artifacts/formal/pool-initialization/20261017-compatibility-discriminant-qualification-01/receipt.json` | `eb028d07e9f6a238c62c520d97ead02d68a53c3f958ed067912166425dc2ada2` |
| `work/function-item-adapter-build-20261017-01/receipt.json` | `1a03d851bcb20a1bf955181e3868bd0487fe733d4ee592f9c061fd54481332b3` |
| `work/function-item-adapter-build-20261017-02/receipt.json` | `7b26dd6c574843d60fa21b2d857edf1501f48f9d71daee1be255f88e891e98a4` |
| `work/function-item-adapter-build-20261017-03/receipt.json` | `67b2a1c9ce783240165390163a3c0641fe187bb7dfe69ba65ee704ebb82b8273` |
