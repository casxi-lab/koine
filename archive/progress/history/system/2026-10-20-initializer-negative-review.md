# 初始化负控与工具候选续验

本批从 [初始化证明与工具边界复核](2026-10-17-initializer-proof-controls.md) 续作。2026-10-20 回读 system `feat/shared-group-stop@cf64f520a2ad88f8e19dce459d279cb07e366065` 和 build `docs/shared-group-stop@b463e7dae397c6b569183d09071fc8267ff0e214`，两个工作树均干净。以下记录分别区分已完成执行、独立复核和未完成门，不授予 M08 或整核验收。

## 当前构造器的六案验证

六案实际于 `2026-10-18T01:57:28Z` 完成，控制器退出 0；这是 2026-10-17 Pacific 时间的既有执行，2026-10-20 恢复时没有重新运行证明。所有案例均重新提取其各自 683 文件源码快照，使用同一份新证明 `0c7295b2b7d18ede9355664c17350c0ca590879bc3e2639ed110c0d7e974b4d5`，没有复用旧正控作为验收。

生产基线与字面量空数组正控均通过生成模型编译、相同 14 条初始化定理及公理审计。四项真实 Rust 负控均先通过 Charon、Aeneas 和生成 Lean 编译，再由冻结的 `PoolInitialization.new_refines` 拒绝；每项另编译只导入该案实际生成模型的反例，证明具体字段值与契约要求不同。四组反例的两个根均只依赖既有 `propext`、`Classical.choice`、`Quot.sound`。

| 实际源码变异 | 正控 | 实际拒绝与独立反例 |
| --- | --- | --- |
| 对象 `next_generation: 1 → 2` | 生产基线 | 成功分支目标归约为 `False`；`P=T=1, pool=1, rp=rt=0` 实际返回对象代次 2，异于契约 1 |
| 激活 `next_activation: 1 → 0` | 生产基线 | 同一构造器定理拒绝；实际激活代次 0，异于契约 1 |
| 激活 `next_activation: 1 → 2` | 生产基线 | 同一构造器定理拒绝；实际激活代次 2，说明检查的是精确初值而非仅非零 |
| 第 0 个激活槽由 `None` 变为合法 `Some(receipt)` | 字面量空数组 | 实际数组与全空数组不等；反例显示槽 0 确为该 receipt，另三槽保持空 |

根复核逐项读取实际错误、生成构造器、反例与 Rust 差异，确认它们不是提取、导入或类型错误。字面量正控和槽位负控共同使用私有复制树中的字段可见性改动；两者之间仅有槽 0 的值差异，没有新增 helper 或改动生产可见性。三个代次反例各保留两条 unused/unreachable tactic linter warning，生产正控也保留此前的两条 warning；不能表述为全部无警告。

原始聚合收据的 `SIX_FRESH_CASES_COMPLETE_REVIEW_OPEN` 状态保持不变。2026-10-20 独立只读复核的 20 个顶层检查全部通过：4,239 文件执行清单、4,125 文件计划、六案各 683 源文件、30 个编译产物，以及六份私有 backend 和封存安装均重新核对；没有再执行 prover。独立复核另存新产物。此结果支持当前构造器叶子的四项语义负控；不关闭完整构造链、激活入口兼容、生命周期代次保持或任何共享组父义务。

## 枚举实例命名候选

后继 `20261017-compatibility-discriminant-qualification-02` 实际退出 0，15 个用例均精确匹配预期，17 项实际公理根全部通过；21 个编译产物、96 个绑定输入和全部命令日志已重新核对。原始与候选后端各自明确拒绝最小私有枚举声明，错误均只有约定的 `invalid scope`；原失败的私有证明没有被接受。

两份公开同名枚举在候选后端联合导入通过。错误取值数与既有私有枚举限制保持拒绝；公共语义与显式实例名检查通过。占名案例在原后端通过，在候选后端因完整实例名已经存在而拒绝，明确禁止覆盖该声明。库重建仍只覆盖三个受影响模块，同一包内、库目标外的两个可执行依赖未运行。五项终态核对通过，原后端无变化，候选后端仅有允许的 42 个构建 facet，源码差异仍限于一文件的实例命名。

限定结果为 `PUBLIC_DISCRIMINANT_QUALIFICATION_PASSED_PRIVATE_UNSUPPORTED_NO_SEAL_NO_FEATURE_ACCEPTANCE`。它没有产生新封存安装，不能直接替代正式工具。实际旧、新初始化模型的兼容桥已使用全新私有后端执行。前五个模型／规格／证明模块编译通过，第六个桥接模块越过联合导入后出现四处证明脚本错误：两处 `Array.ext` 解析为 Lean 自身数组的定理，另两处归纳中的 `simp_all` 没有推进。该轮真实退出 1，保持 `FAILED_OR_INCONCLUSIVE_CANDIDATE_BACKEND_DIAGNOSTIC`；81 条桥接声明不计通过，99 项联合公理审计未执行。1,404 个绑定输入、11 个已编译产物、实际日志及六项终态核对通过。后继只修正证明脚本，冻结规格、陈述和参数域，另行运行；此次失败与缓存保留。

## 函数项适配器与剩余范围

第四轮私有翻译器构建 `function-item-adapter-build-20261017-04` 已实际成功，两个可执行文件完成链接依赖检查。此前三轮失败保留；源码、原生库与 opam 输入前后稳定。该结果仍为 `UNQUALIFIED_CANDIDATE_BUILD_SUCCEEDED`，仅证明候选可以构建，不证明 Rust 翻译、FnMut 状态保持或溢出语义。

函数项适配器的独立数学规格、实际 Rust 根矩阵和语义反例已冻结。严格 AST 日志分类经 34 个协议夹具检查后实际执行：16 个控制中 9 项匹配、6 项出现非预期结果、1 项因正控失败未运行，另外两个基线正控均失败，聚合为 `AST_CONTROLS_FAILED`、真实退出 1。首个问题是完整 trait／method 签名比较拒绝合法基线；一项伪造 binder 夹具还出现 LLBC 解析错误，不能算守卫通过。17 个命令的 34 份输出和输入稳定性已复核。AST 守卫结果不计为真实 Rust 语义负例；当前先诊断实际签名差异，不放宽支持域或改动数学规格。实际 Rust 翻译、Lean 语义证明及新工具封存仍未完成。

当前完整 required 未重跑，feature 元数据保留既有 `REJECTED`；15 项共享组父义务与六个激活子依赖全部 `OPEN`。没有新增 Rust/QEMU 运行数、main 合并、Linear 同步或硬件验收。M07/T00、M14/T00 完整生态审计继续并行且未完成。

## 固定原始证据

路径相对 system 的 `shared-group-stop` 工作树。原收据和缓存不改写，候选与正式工具分别保留。

| 产物 | SHA-256 |
| --- | --- |
| `artifacts/formal/pool-initialization/20261017-negative-v2-execution/receipt.json` | `7c40007d354cad8d331a74f9752fb4e8f229ff13352b45d2a5337383923a8a4c` |
| `artifacts/formal/pool-initialization/20261017-compatibility-discriminant-qualification-02/receipt.json` | `3a6b1e16348a40b64a8586e96ebab91e0968ce0837f01fd581b429141b05c729` |
| `work/function-item-adapter-build-20261017-04/receipt.json` | `f7ad9a9926674607a634f4f0b592a8061ce54d8acefa7d217067cc08a00497ff` |
| `artifacts/formal/tool-candidates/20261017-function-item-qualification-plan-01/Spec.lean` | `9aeb52248d48147f5b80b93d1b6cbcc585ce369b36cd739b0fb52339c61f60f5` |
| `artifacts/formal/pool-initialization/20261020-negative-v2-integrity-review/summary.json` | `b74ba2c016c1bdcd23fdef547c5d69fc894254c839023b8e5c70ea25eb13d343` |
| `artifacts/formal/pool-initialization/20261017-compatibility-candidate-backend-check-01/receipt.json` | `44be2a694fcd7545d67b9964df08ddebb5374f7085fa7dbdee1074ca2651e799` |
| `artifacts/formal/tool-candidates/20261020-function-item-qualification-plan-02/summary.json` | `7c83613079cb0c02a512cff495e697f2e3ab3898fd6db2f54a47ae6a1ef58cf8` |
| `work/function-item-adapter-ast-20261020-01/receipt.json` | `b5a05a26773027ef990e63881efa4208d8a36bb1e1394c5e8ac23b7cb807b53c` |
