# 初始化公共视图兼容桥

本批接续 [初始化负控与工具候选续验](2026-10-20-initializer-negative-review.md)。实际旧模型、新模型和两套独立初始化规格保持各自身份；新增公共视图证明及契约保存到 system 的 `verification/group-stop/`，提交为 `b3b0713a807d43ea4a5a5f9afc5b0c0614e6acdf`。该提交已推送至 `feat/shared-group-stop`，远端回读同一完整 SHA。本批只推进初始化叶子，不授予 M08、required 或完整功能验收。

## 实际编译与公理审计

`20261017-compatibility-candidate-backend-check-02` 实际运行于 `2026-10-20T07:49:32Z` 至 `07:57:21Z`，控制器退出 0。相对上一失败轮仅修正四处证明脚本：两处明确使用 Aeneas 数组外延定理，两处使用显式归纳简化；81 项桥接定理的陈述、定义和参数域未变。

新私有后端只应用已独立核验的公开 discriminant 实例命名修复，实际重建模块恰为 `Aeneas`、`Aeneas.Data`、`Aeneas.Data.Discriminant`。六个模型／规格／证明模块均重新编译，联合公理审计实际核对 99 个根：旧初始化 4 项、当前初始化 14 项、公共视图桥 81 项。各根只使用既有 `propext`、`Classical.choice`、`Quot.sound` 的子集。九条命令全部退出 0，六项终态核验通过，构建后至结束的后端库存没有变化。

根独立回读重新核对 1,407 个绑定输入、12 个编译产物、所有命令日志和进程采样，以及实际输出中的 99 个定理名和公理集合。当前初始化证明仍有两条 unused/unreachable tactic warning，桥证明有 26 条 `unnecessarySeqFocus` warning；这些警告完整保留，没有将本轮表述为无警告验证。

提交检查另发现桥文件末尾多余一个换行。版本化文件仅删除这个换行，原候选与收据均保留。最终文件另在新目录直接调用固定 Lean，桥编译及同一组 99 项公理审计均退出 0，五项终态核对通过。复用的五份模型／规格源码和 11 个编译依赖独立复制并核对，不将其算为再次提取或重编；实际新增编译产物只有桥的 `.olean`。根另核对本轮 1,447 个输入、12 个编译产物和实际公理输出，桥原有 26 条 warning 保留，原后端库存完全未变。

## 已证明的关系与保留边界

公共视图包含 11 个字段，嵌套记录使用实际当前生成类型。`oldView` 对任意历史池为单射，保留原对象记录、表项顺序、可选占用、完整键和计数；`newView` 保留全部共享字段，将激活数组观察为第一个占用槽的完整键。它明确隐藏激活 receipt 的 CPU、serial、legacy、后续槽，以及 `next_activation`；完整当前初始化方程另行约束四槽全空和激活代次精确为 1。

`constructors_compatible` 对全部可表示的 `P`、`T`、池标识和预留数比较两次实际提取的执行结果，没有加入成功、owner、可达性或 serial 前提。两套独立规格和精确实际入口方程保持不变；拒绝条件、错误值、普通外层返回、满额预留及成功／拒绝见证均已检查。

原迁移提案要求的 total direct-to-old `alpha` 仍未满足。旧 `AuthorityKind` 只有 `Frame`、`Spawner`、`Device`，当前类型还含 `Memory` 和 `Threads`；对任意当前池保留这些已占用权限项时，无法返回一个保持其标签值的旧类型池。不能用构造器恰好返回空表、折叠新标签或丢弃表项来关闭原条款。公共视图合同单独保留为 proposed，不静默重释原提案。

本轮最终状态为 `ACTUAL_INITIALIZERS_COMMON_VIEW_CHECKED_ON_CANDIDATE_BACKEND_PRIVATE_UNSUPPORTED_NO_QUALIFIED_INSTALLATION`。公开枚举候选仍保留私有枚举不支持的限制，没有产生新封存工具；required 注册、激活兼容、完整构造与发布、调用组合和功能验收仍未完成。此前四项真实 Rust 初始化负控的限定结论保留，完整 required 未重跑，15 项共享组父义务及六个激活子依赖仍 `OPEN`。没有新增 Rust/QEMU 或硬件运行数；M07/T00、M14/T00 完整生态审计仍并行且未完成。

## 函数项签名的实际诊断

前两轮签名诊断分别因新构建目录缺少临时目录、诊断夹具遗漏 API 命名空间而失败，均保留原件。第三轮在独立 COW 副本中重放三个已观察的 OCaml 编译／链接命令，完整参数逐项与原始 Dune trace 核对；仅修正诊断夹具中的 API 前缀，没有改动适配器或签名守卫。六条命令全部退出 0，原缓存、源码、opam 和原生依赖前后保持一致，最终状态为 `SIGNATURE_OBSERVATION_COMPLETE_NO_ACCEPTANCE`。

实际输出显示 `FnMut` 23 的 trait 实例化结果只在输入类型上与真实 shim 不同：函数项内部的生命周期 `Bound(0,0)` 被错误提升为 `Bound(1,0)`，随后方法替换将其捕获为接收者 `Free 1`。ABI 的既定转换、unsafe、variadic 和输出类型均一致。`FnOnce` 24 的同一错误提升则在应用空方法参数时实际抛出 `Not_found`。这确认了绑定替换层的问题，不能通过忽略完整签名比较来修复。

下一候选需要显式纳入 Charon `Substitute.ml`：保留新绑定器内的局部变量，仅提升外层变量，并同样处理 trait-self 替换。独立回归应覆盖普通／区域／空绑定器、嵌套函数项、类型／区域／常量／trait clause 变量和 trait-self。该修复尚未构建或验收；真实 Rust 翻译与 Lean 语义证明继续未完成，冻结数学规格和原拒绝边界不变。

## 固定原始证据

以下路径相对 system 的 `shared-group-stop` 工作树；旧失败轮和所有既有缓存保留。

| 产物 | SHA-256 |
| --- | --- |
| `artifacts/formal/pool-initialization/20261017-compatibility-candidate-backend-check-02/receipt.json` | `84eadfadc042565f3d677e7fd53069168a101208ea4dc77f4b22b3d033496bc3` |
| `artifacts/formal/pool-initialization/20261020-compatibility-root-review/summary.json` | `1569b616717f05e281feb9ee97f9674a0a8a7f0ecf7d4d0740b462ed442ce335` |
| `artifacts/formal/pool-initialization/20261020-compatibility-root-review/manifest.json` | `e889860ae91d2bf2495334791f678f0c81c0a188ef31c7ddc9bbb6476817b067` |
| `artifacts/formal/pool-initialization/20261017-compatibility-candidate-04/PoolInitializationCompatibility.lean` | `5e95c7616b09098be6942e12f9b79cbd15c6dc594f92631b81a72f8391a5bbb7` |
| `artifacts/formal/pool-initialization/20261020-compatibility-eof-check-01/receipt.json` | `d373f28c9317e5725ba94a81667ba27a9d025378db8ea52517085156e5060dfd` |
| `verification/group-stop/PoolInitializationCompatibility.lean`（末尾换行规范化） | `6c0558e4e9c334c64a9a466c4515f9389883d0e6e68171658278c2a7e2cb6e49` |
| `verification/group-stop/pool-initialization-compatibility.md` | `ba1e7355293beb5c83e456ec9dc41e1f6d4d7392dea17258cc350a1e5183d8b4` |
| `work/function-item-adapter-signature-diagnostic-20261020-03/receipt.json` | `40cc33327e892c6405c5d95cd76703543529ea30514fb884867026336e60916c` |
| `work/function-item-adapter-signature-diagnostic-20261020-03/signature-values.json` | `8898eeebd80fee0267ac8c84d519200ba752a22d821bf53d04e27c37d856da22` |
