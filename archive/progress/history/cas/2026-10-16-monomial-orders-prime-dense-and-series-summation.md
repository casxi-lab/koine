# 2026-10-16 CAS 单项式序、素域稠密表示的精化与级数求和目标（cas/0.5/V02/T02、cas/0.5/V04/T01）

[第三批](2026-10-15-series-summer-dispatch-and-elimination.md) 合并之后，按 [0.5 阶段计划](../../../plans/archive/cas-0.5.md#形式化验证任务与验收依赖) 推进两项证明任务：

- cas/0.5/V02/T02（精化证明），依赖 cas/0.5/V02/T01。本批完成其中两部分：`Monomial` 自定义的 `Ord` 在次数等于指数和的单项式上是全序（在任意键上是全预序），并精化规格的四种单项式序；机器字素域上的乘积、带余除法与求余精化到 $(\mathbb{Z}/p)[X]$。
- cas/0.5/V04/T01（提取资格），依赖 cas/0.5/V04/T00、cas/0.5/F03/T01 与 cas/0.5/V00/T01。本批提取通用级数求和器、三个级数实例与 `exp`、`log`、`atan` 的内核，并把区间代码中的 `extrema` 与存储检查改写为固定工具能够翻译的写法（`pow`、`round` 等余下写法列为待办）；区间方法本身仍切断。

工作于 2026-10-15 晚开始（21:05 建立三条分支），2026-10-18 合并（America/Los_Angeles）。本记录是执行记录；代码、证明、测试与文档改动在 casxi-cas。

## 范围

三条分支自 `main@164b544` 建立。随另一会话的 [PR #44](https://github.com/erthoaers/casxi-cas/pull/44)–[PR #48](https://github.com/erthoaers/casxi-cas/pull/48) 陆续合并，三条分支先后变基到 `main@7a27259`（PR #45 之后）、`main@f946630`（PR #47 之后）与 `main@b3cb469`（PR #48 之后）。

- 前两次没有文本冲突，但须随 `main` 更正：`Error::new` 已由 `context-budget` 证明，两个目标说明随之改写；`src/context.rs` 的行号变化使审查过的 `FunsExternal.lean` 中三处 `Source` 注释过时，已按新模板更正；`main` 新增的 `used_by` 字段要求登记依赖向量模型的定理（见下）。
- 第三次只在 `verification/targets.json` 中冲突，按目标条目合并。另因 `result-states` 目标也证明 `Halt::from`，`series-summation` 把它改为 `unclosed`，并相应改写提交说明、目标说明与 `elementary-enclosures.md`。

三条分支依次叠放，经一个 PR 合并：

| 内容 | 工作树与分支 | 叠放后的提交 |
| --- | --- | --- |
| 单项式序目标 `monomial-orders` | `worktrees/casxi-cas/verify-monomial-orders`、`verify/monomial-orders` | `a001fbd` |
| 素域稠密表示的精化（`univariate-arithmetic` 目标内） | `worktrees/casxi-cas/verify-prime-dense`、`verify/prime-dense` | `99e4aed` |
| 级数求和目标 `series-summation` | `worktrees/casxi-cas/verify-series`、`verify/series-summation` | `78e044f` |

- 合并：顶端分支 `verify/series-summation` 经 [PR #49](https://github.com/erthoaers/casxi-cas/pull/49) 合并（`52a28d0`），由代理在检查通过后按用户授权自行合并。只在顶端分支上跑完整检查。
- 本仓库：工作树 `worktrees/casxi-build/cas-foundation-groundwork`，分支 `docs/cas-foundation-wave-four`（自 `main@71e9c0d`），改动为本记录与状态页。
- 避开另一会话维护的文件（在 [第二批记录](2026-10-15-univariate-target-maps-and-derivatives.md#范围) 所列之外，又加上规格与接口文档）：`src/context.rs`、`verification/legacy.json`、`Casxi.Spec.Context`、`Casxi.Spec.ResultStates`、`Context*` 证明、`docs/api-changes.md`、公开接口约定、`context.md` 与 `README.md`。`docs/formal-verification.md` 只做局部修改。
- 方式：
  - `monomial-orders` 由一个实现代理完成，再由一名独立审查代理反驳（含 8 个自加变异与自行重跑），最后由实现代理修订。
  - 素域部分由一个实现代理完成。原定的独立审查被中断，本批补做对抗式审查：三名审查代理分别从陈述含义、变异和登记与文档三个角度反驳，之后经两轮“修订—独立核验”。
  - 级数部分的第一次实现经独立审查拒绝，修订中途停止。本批把修订拆成两个并行部分：Rust 写法与资格用例、Lean 陈述。两部分合并后，由三名审查代理从陈述、变异与 Rust 改写三个角度反驳，再经两轮“修订—独立核验”。
  - 变基到 `main@f946630` 后，再由一个代理登记向量模型的依赖定理，并由另一名代理换一种方法独立核对；同时补上级数部分最后一条定理与核验中被拒绝的变异。合并前另由一名代理独立审查新增的可信边界，并由一名代理逐条核对本记录。

## 单项式序（`monomial-orders`）

新目标以 `Monomial` 的 `Ord` 实现为根提取，没有切断点、外部项与受信公理。证明分两层：

- 纯 Lean 模块 `Casxi.Proofs.MonomialKeys` 只导入规格，在（序标签、指数表、次数）上定义比较器，并证明它对任意键是全预序，在次数等于指数和的键上是全序。
- 目标模块 `Casxi.Proofs.MonomialOrders` 证明：块和不溢出 `u64` 时（例如两者都满足次数等于指数和，或长度不超过 $2^{32}$），生成的 `Monomial::cmp` 返回这个比较器的结果。对同序、同长度的单项式，它精化规格 `Casxi.Spec.Monomials` 的 `lex`、`grlex`、`grevlex` 与块序 `blockFin (grevlex k) (grevlex l)`：`grlex` 与 `grevlex` 另要求次数等于指数和，块序要求 $k + l \le 2^{32}$，结论为生成的比较等于 `ok (compare (m.toSyn (exponents n a)) (m.toSyn (exponents n b)))`。

六个比较辅助函数列入 `proves`；`Monomial::cmp` 与 `partial_cmp` 的每个分支都有定理，但它们在遗留清单中，因此仍为 `unclosed`。审查提出两项应修：`compare_blocks` 的失败没有定理；结论的前提没有见证。修订后，`BlockFits` 改为精确的成功条件，新增 `compare_blocks_fails`；两个次数为 3 的分次反字典序单项式给出 `valid_witness` 与 `cmp_witness`，并与规格的 `grevlex_witness` 一致；新增 `blockFits_of_valid` 与不带长度上界的 `cmp_eq_of_valid`，`cmp_eq_iff` 去掉了长度上界。目标共 46 个定理、9 项义务、9 个变异（含审查后补的 2 个），全部只依赖标准公理。

## 素域稠密表示的精化（`univariate-arithmetic` 目标内）

新模块 `Casxi.Proofs.UnivariateArithmetic.Dense` 证明素域实例下的共享乘积、带余除法与求余精化 `Casxi.Spec.Polynomials` 在 $\mathbb{Z}/p$ 上的稠密规范表示 `densePrime`：

- 模数非零、第一个因子不超过 $2^{32}$ 个系数时，乘积若返回，结果是规范形，其解释等于两因子解释之积（因子不必是规范形）；
- 模数为素数、被除式与除式为规范形且各不超过 $2^{32}$ 个系数时，带余除法与求余若返回，商与余式都是规范形，且恰为 `divRemOp` 的结果；
- 除式为空时两者都报 `DivisionByZero`，没有位置，上下文不变（另假设没有模型的 `From<&str> for String` 返回）；
- 乘积与除法经过的其余钩子（乘积开始、乘积行、逐行相减、移位相减、次数、首项与逐项遍历）的每个分支各有定理，包括溢出与越界。

不依赖生成代码的引理放在 `Casxi.Proofs.WordArithmetic`（`prime-field` 与 `univariate-arithmetic` 共同导入）与 `Casxi.Proofs.DenseLists`（目前只由 `Dense` 导入），两者都不登记为证明模块。七个钩子从 `unclosed` 移入 `proves`；遗留的 `trim`、`zeros`、`cells` 与域运算仍为 `unclosed`。

补做的审查与修订：

- **阻断项。** 乘积开始时溢出分支的唯一定理假设 `Context::limit` 对每个资源名都返回同一个错误。真实的 `limit` 把资源名写进消息，没有真实行为满足这个前提，定理对真实代码是空真的。现改为 `begin_product` 等于以资源名 `factor scratch cells` 调用 `limit` 后返回其错误，资源名由不经原生求值的长度证明固定，并加了改名变异。
- **向量假设。** 原实现把 `Vec::is_empty` 与 `Vec::pop` 的行为写成假设 `VecLaws`。`main` 已能按目标接入审查过的外部模型（`context-budget` 的做法），本批为 `univariate-arithmetic` 新增 `verification/externals/UnivariateArithmetic`：这两个操作由 `Casxi.Models.Vector` 定义，其余声明保持生成的原样。`VecLaws` 因此成为定理，19 个登记定理去掉了这个前提。新增的模型目录扩大了可信边界，`formal impact` 为此报 `REVIEW_REQUIRED`，已由核验代理逐行审查接受。
- **素性只在需要处假设。** 乘积只要求模数非零（在 $p = 4$ 上可实例化）；零除数定理的代码部分对任意模数成立，只有 `divRemOp` 的合取项要求素数。
- **见证。** 新增 `prime_product_empty_returns` 与 `prime_div_rem_returns`。后者第一次修订时假设每次 `cells` 都成功且不改变上下文，真实的计费会改变工作量，第二轮改为逐次传递上下文，真实代码在默认限额的新上下文中满足它（单元测试断言工作量依次为 1 与 2）。
- **文档。** 写明零除数定理另假设的外部函数；写明除法的素数与规范输入前提，以及操作数超过 $2^{32}$ 个系数时次数按 `u32` 回绕、`max_factor_cells` 并不强制这一界限。
- **变异。** 由 12 个增至 37 个：原实现 5 个；审查代理设计的 15 个变异中被拒绝的 13 个（其中 1 个只去掉乘积行的计费）都已登记；资源名改名 1 个；第一轮核验代理另加的 6 个也已登记，第二轮核验另试的 6 个均被拒绝，未登记。另 2 个只改计费的变异按预期存活：一个在本目标未闭合、由 `prime-field` 证明的 `Field::inverse` 中，另一个在遗留的 `cells` 中，定理只取其结果。

变基到 `main@f946630` 后，`main` 要求在 `verification/models.json` 的 `used_by` 中按目标列出依赖模型定义的登记定理。按 `main` 的文档与 `context-budget` 列表所用的方法，即沿证明项的常量追踪，列出 36 个定理。独立核对把两个模型定义换回生成的公理后重建：只有 21 个定理失败；另外 15 个只在陈述中提到 `is_empty` 或 `pop`（以其结果为前提，或所述生成函数调用它们），对它们的任意行为都成立。核对结论为不接受，认为只应登记这 21 个。登记仍保留按文档方法得到的 36 个，理由是文档写明“未列出的定理不需要模型也成立”，多列只是保守；含义留待与另一会话统一（见协调事项）。精确失败的 21 个作为证据保存在 `artifacts/casxi-cas/handoff/2026-10-17/vector-used-by.json`。目标共 167 个定理（原 124 个）、14 项义务（原 11 项）、37 个变异。

## 级数求和目标（`series-summation`）

新目标以求和器 `sum_series`、三个 `Series` 实例、`exp_point`、`log_point`、`log_series`、`atan_series`、`atan_point` 与 `RealBall` 的 `exp_run`、`log_run`、`atan_run`、`pi_run` 为根提取。区间方法、`number::` 辅助函数与上下文方法切断。共 87 个定理、8 项义务、32 个变异，54 个外部项与 7 个受信公理模式（都是 Aeneas 以 `decide +native` 界定字符串字面量长度）。21 个函数列入 `proves`：求和器、12 个实例钩子、`above`、`enclose`、`halve`、`square_repeatedly` 与四个 `_run` 方法。停止判定 `small` 是从 `elementary.rs` 移来的遗留函数，因此为 `unclosed`；五个内核同样为 `unclosed`；`Halt::from` 的定理在本目标中陈述，但该函数由 `result-states` 证明，这里为 `unclosed`。定理是结构性的：钩子与 `power_two`、`compare` 的结果是前提，不陈述包络或内核结果的数学正确性。

审查拒绝时的六项问题都已解决：

- **区间改写不能提取（阻断）。** 改写后的 `extrema` 与 `storage` 遍历引用切片，固定的 Charon 与 Aeneas 报内部错误或不支持的嵌套借用，函数体生成为 `sorry`。现改为遍历值切片 `&[Rational]`（元素不是引用）的索引循环，调用者以 `storage_of`/`storage_of_pair` 串起逐值检查；以固定工具的临时目标试提取，Aeneas 无错误、生成代码无 `sorry` 并在警告即错误下通过构建。逐字副本与 `164b544` 的函数体逐词元一致，迁移测试覆盖新的写法（含慢测试）。三处不实的文档陈述已更正，余下妨碍区间证明的写法（`pow` 的提前返回、`Ordering` 的外部相等比较、`round` 中的闭包与 `i64::from` 等）在评估器契约中列为明确的待办。
- **`log_run` 的错误消息。** 两条消息字面量写进定理陈述，交换两者的变异被拒绝。
- **空真前提。** `exp_point_magnitude` 去掉了对每个名字返回同一错误的前提，改为以资源名 `numeric exponential magnitude` 调用 `limit`；`log_domain_kinds` 对所有消息量化的前提也改为只针对该定理的消息参数。
- **停止判定与尾界。** `Trace.Runs` 取尾界的赋值，经 `power_two` 的阈值与 `compare` 推出 `small` 的结果（`small_spec`）。审查后改用 `valuation_iff` 与 `runs_of_observed`，精确刻画赋值能实现哪些比较结果，替代原先只关于规格的见证。
- **`while helper(..)? {` 的资格。** 资格用例 `series-summer-owned` 加入以函数调用加 `?` 为条件的约化循环，并记录 Aeneas 给循环指定的源文件；为此 `xtask` 的资格检查新增可选的 `loop_sources` 比对（`extract.rs` 读取 Aeneas 的循环记录，附负例单元测试）。另增 `reference-slice`（引用切片被拒绝，复现审查发现）与 `integer-conversions`（只有 `u32` 上的 `i64::from` 是外部项）。资格用例由 75 个增至 77 个。
- **每步计费。** 审查拒绝时，“每步至少计费一次”只对 `small` 证明，没有与求和器的一步组合。中途的修订补了 `loop_charges`，但其“先计费、再做其余部分”的形式只要计费返回就对任何程序都成立，后续审查中一个忽略计费错误的变异存活。现改为计费错误以 `Halt::Error` 结束这一步与整个求和，并在计费返回的上下文中结束；对应变异被拒绝。

此外补了 `exp_point` 幅值比较出错、`log_point` 与 `atan_point` 各分支的定理，以及 `Halt::from` 的定理。修订中还发现中途停止的修订留下的检查点 `595b89a`（已推送；变基后为 `d4f68ca`）在 `src/numerical/summer.rs` 中留着一个已应用的变异：尾界恰等于 $2^{-\mathit{bits}-4}$ 时不停止。这一行为变化已恢复，该变异的模式重新出现并被拒绝。迁移测试另对 `small` 与 `above` 在阈值处、略低与略高处直接对照改写前的表达式。

合并前另由一名代理独立审查新增的可信边界，即 `formal impact` 在 `main@b3cb469` 上列出的 62 项范围变化：`series-summation` 的 54 个外部项与 7 个受信模式，以及 `univariate-arithmetic` 的新模型目录。54 个外部项都是类型或返回 `Result` 的函数，没有命题公理；对外部函数的前提都只取其返回值，真实库在任何输入上都满足；7 个受信模式只匹配 `toStr` 的字符串长度证明，每个都被审计的定理用到，理由中的字节数正确；模型目录与生成模板只差头注释、模型导入和两个定义。审查接受，另提 7 处措辞问题（受信理由列出的定理不全、契约中把结构定理称为精化定理、两处文档字符串写了定理未陈述的包含性、外部调用前提未在功能文档中说明等），已在顶端提交中改正。

未覆盖：区间方法与舍入仍切断，区间的包含性证明（cas/0.5/V04/T02）未开始；五个内核为遗留函数；内核的结果只陈述到代码层面，尚未与规格的误差界相连。

## 结果

第一次完整检查在 `main@f946630` 之上的顶端提交 `aea6cc8` 的干净工作树上进行：`cargo xtask check --slow` 九步通过，收据为 `artifacts/validation/20261018T105813Z`；门运行 `20261018T110842Z` 的状态为 `REQUIRED_TARGETS_VERIFIED`，六个目标与 12 个规格模块都通过，116 个变异全部被拒绝，`formal receipt` 报 `CURRENT`。检查前 `cargo xtask formal tools --full` 重新散列安装的每个文件，摘要 `a54fcab1…` 与封存一致。

推送后发现 `main` 已前进到 `b3cb469`。三条分支再次变基，并在新的顶端提交 `78e044f` 的干净工作树上重跑：`cargo xtask check --slow` 九步通过，收据为 `artifacts/validation/20261018T130200Z`；门运行 `20261018T130916Z` 的状态为 `REQUIRED_TARGETS_VERIFIED`，七个目标（含新合并的 `result-states`）与 12 个规格模块都通过，145 个变异全部被拒绝，`formal receipt` 报 `CURRENT`。只有这一次检查绑定合并的源码。

各分支单独的目标运行（均为 `TARGET_VERIFIED`，所有登记变异被拒绝）：

| 目标 | 运行 | 定理 | 变异 |
| --- | --- | --- | --- |
| `monomial-orders` | `20261016T055856Z`（变基前，`main@164b544` 之上） | 46 | 9 |
| `univariate-arithmetic` | `20261018T095510Z`（`476fb85`，`main@f946630` 之上） | 167 | 37 |
| `prime-field` | `20261018T060328Z`（`6cce356`，变基前） | 14 | 4 |
| `series-summation` | `20261018T091210Z`（`2256dd4`，与第一次完整检查的顶端 `aea6cc8` 只差下层分支的 `models.json` 与 `FunsExternal.lean` 的注释） | 87 | 32 |

## 决定与协调事项

- 偏离计划：素域的精化放在 `univariate-arithmetic` 目标内，而不是 CAS-FIELD-001 列出的单独 `coefficient-fields` 目标。两个目标的生成代码不能导入同一 Lean 模块，元素运算若在另一提取中就无法引用。
- 偏离提案：CAS-NUM-001 列出 `interval-arithmetic`、`series-summation` 与 `elementary-kernels` 三个目标；本批只登记 `series-summation`，五个内核随之提取并列为 `unclosed`，`interval-arithmetic` 待区间写法改完后登记，内核的包含性留给 cas/0.5/V04/T02。
- 单项式序的精化陈述为与规格序的 `compare` 相等，而不是逐一陈述 `<`。
- 本批精化的 cas/0.5/V02/T00 规格在合并当天经 [独立再审](2026-10-18-component-spec-rereview.md) 仍不接受。负责人决定由推进 V02 精化的会话修订规格（CAS-FIELD-001 版本 2，含代数数），使规格与建在其上的证明一起变化；本批的素域与单项式序精化须在修订后按新陈述复核。
- 状态：两项任务都只完成了部分范围，且依赖未结案（V02/T02 的 cas/0.5/V02/T01；V04/T01 的 cas/0.5/V04/T00 与 cas/0.5/F03/T01），记为 IN PROGRESS / QUALIFIED。
- 过程中的事故，均已处理：
  - Repository 盘两次写满：一次门运行因 `ENOSPC` 中断；第一次完整检查后又只剩不到 1 GB，重跑因此推迟。占用来自各工作树 `artifacts/formal/cargo-target` 中的 Charon 编译缓存（一次完整检查后单个工作树达 94 GB）与运行目录中的 `stage`、`mutants`、`backend` 中间目录。已删除本批工作树的这些缓存与中间目录，收据、日志与生成代码保留；另一会话的工作树未动。
  - 2026-10-18T06:25:56Z 前后，封存的工具目录中出现了 `cargo/.package-cache` 与 `cargo/registry/CACHEDIR.TAG`，所有形式化运行因此报 `TOOL_FAILURE`。约 07:39Z 文件被移除，来源未查明；本批的代理在权限拒绝后没有改动安装。
  - 两名审查代理同时以同一名称 `series-review-mutants` 创建临时工作树，后者创建失败后误在前者的工作树中逐个应用 Rust 变异（03:09–03:24Z），与前者 03:08Z 起的形式化运行重叠，该次运行的结论因此不可靠。登记的变异在之后的运行与完整检查中重新判定。
- 转告另一会话（`verification/legacy.json` 由其维护）：
  - `Monomial::cmp` 与 `partial_cmp` 的每个分支都已有定理，移出遗留清单后可以列入 `monomial-orders` 的 `proves`；
  - `src/numerical/elementary.rs#small` 在遗留清单中的键已过时，函数现为 `src/numerical/summer.rs#small`，在 `series-summation` 中为 `unclosed`；
  - `src/error.rs#Halt::from` 由 `result-states` 证明，`series-summation` 中为 `unclosed`，其定理 `halt_from` 陈述本目标提取的副本；
  - `used_by` 的含义需要统一：按常量可达（`context-budget` 与本批的做法）还是按去掉模型后失败；
  - 项目组 `artifacts/casxi-cas/locks/heavy.sh` 限制本机同时运行的重任务数，两个会话已共用。
- 没有同步 Linear。
