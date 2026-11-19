# 2026-10-22 CAS 区间算术的提取目标、注册表条目的内容事实与素域首一化、GCD 和求幂的精化（cas/0.5/V04/T01、cas/0.5/V03/T02、cas/0.5/V02/T02）

本批接手另一会话的交接。开始前用五名只读侦查代理在 `main@882e1c9` 上梳理了下一批候选：V02/T01 的扩充提取、V02/T02 的下一步、V04/T01 收尾、V03/T02 的内容事实，以及功能侧的 F03/T02 与 F02/T03。侦查报告保存在 `artifacts/casxi-cas/handoff/2026-10-21-wave5/`。

选出的三项都没有阻塞：

- cas/0.5/V04/T01：改写剩余的区间写法，登记 `interval-arithmetic` 目标；
- cas/0.5/V03/T02：提取注册表的条目表 `ITEMS`，逐槽证明规格事实；
- cas/0.5/V02/T02：素域首一化、Euclid GCD 与求幂的精化。

其余候选或者等负责人的决定，或者排在后面，见文末的“待决定事项”。本记录是执行记录；代码、证明、测试与文档改动在 casxi-cas。

## 范围

三项任务从 `main@882e1c9` 分别建立工作树并行实现，完成后叠成一条分支，经一个 PR 合并。下表是变基到 `main@f2450a6` 之后的提交（变基原因见“结果”）：

| 内容 | 工作树与分支 | 叠放后的提交 |
| --- | --- | --- |
| 区间算术的提取目标 | `worktrees/casxi-cas/verify-interval`、`verify/interval-arithmetic` | `3908ee5` |
| 注册表条目的内容事实 | `worktrees/casxi-cas/verify-registry-items`、`verify/registry-items` | `a34f02a` |
| 素域首一化、GCD 与求幂 | `worktrees/casxi-cas/verify-prime-gcd`、`verify/prime-gcd` | `a0a22b7` |
| `series-summation` 条目中过时的切断说明 | 顶端分支 | `11dda9e` |
| 可信边界审查要求的措辞修改 | 顶端分支 | `9efa36a`、`aa0defb` |

其余说明：

- 合并：顶端分支 `verify/prime-gcd` 经 [PR #55](https://github.com/erthoaers/casxi-cas/pull/55) 合并（`395baf2`），由代理在检查通过后按用户授权自行合并，只在顶端分支上跑完整检查。
- 本仓库：工作树 `worktrees/casxi-build/cas-foundation-groundwork`，分支 `docs/cas-foundation-wave-five`（自 `main@566c568`），改动为本记录、状态页与两份提案的注记。
- 方式：每项任务由一个实现代理完成，再由一个独立审查代理反驳（含注入变异与自行重跑门），最后由实现代理修订。会话额度两次耗尽，被中断的代理由新代理在原工作树的未提交改动上接着完成；注册表一项因此另经第二轮审查与修订。新目标的可信边界另做独立审查，见下文。重任务都经 `heavy.sh` 运行，每次运行后删除 `cargo-target` 与运行目录中的中间产物，只保留收据与日志。

## 区间算术的提取目标（cas/0.5/V04/T01）

### 改写

区间与舍入代码中剩余不能翻译的写法都改成了可翻译的写法，结果、错误、检查次序与计费不变：

- 实数与复数的 `pow`：循环移入 `real_power`、`complex_power` 两个辅助函数，新增取绝对值的 `magnitude`；
- `from_bounds` 与 `contains`：对 `Ordering` 用 `match`，`contains` 仍然短路；
- `round`：去掉闭包，整数转换写成显式的检查；
- 两个 `pair`：去掉闭包。

迁移测试把每个被改写的函数及其公开调用者与 `882e1c9` 的逐字副本对照，指数覆盖 $\pm 4096$、 $\pm 4097$ 与 `i64` 的极值。审查在副本中注入 11 个变异：10 个非等价变异都被检出，剩下 1 个是等价变异。

### 目标

`interval-arithmetic` 的登记内容：

- 提取根 44 个：23 个 `RealBall` 方法、20 个 `ComplexBall` 方法与 `round_rational`。
- 切断：`Context` 的计费、位数与限额方法，以及 `number` 的 `binary`、`dyadic_cmp`、`validate`、`dyadic`、`canonical`。
- 其他：65 个外部项登记为 `unconstrained`，9 个字符串字面量长度的受信公理，派生实现 `RealBall::clone`。
- `proves` 只有 5 个新函数：`magnitude`、`real_power`、`complex_power`、`stored`、`storage_of_pair`；区间方法、`round`、`compare` 等 66 个遗留函数为 `unclosed`。

`verification/Casxi/Proofs/IntervalArithmetic.lean` 登记 80 个定理，分 8 项义务。全部是结构性陈述：各方法的分支次序与所做的检查、存储与限额错误的传播、舍入调用的方向、四个端点积、求幂循环的每个分支。

审查指出两处不足，修订时已补上：

- 倒数的存储检查失败时没有定理陈述它以该错误结束，修订时补了 `reciprocal_storage_fails`；
- CAS-NUM-001 要求的“倒数对含零区间返回区间”这一变异类原来没有真正覆盖，修订时换成了真正返回区间的变异。

31 个变异全部在所列定理中被拒绝；`series-summation` 照常通过（32 个变异）。

### 可信边界的独立审查

`formal impact` 对新目标的 65 个外部项与 9 个受信公理报 `REVIEW_REQUIRED`，因此另做了一次独立审查：

- 两名审查者从不同角度独立审查：一个从目标的陈述出发，一个从生成的外部声明与公理审计出发；
- 第三名代理逐条核对两份结论并合并；
- 结论：修改后接受，没有阻塞项，74 项都与目标声称的内容相容。

两处应修都只涉及措辞：

- 方向舍入的两个定理比较同一上下文的两次运行，而真实的 `Context::charge` 读取取消标志与时钟。陈述改为“除符号测试本身外，调用与参数相同，所以在上下文计费的回答相同时结果相同”。
- `round_exponent_overflow` 的前提要求分母超过 $2^{63} - 2^{32}$ 位，任何受支持的主机都放不下，因此注明这是真实输入到达不了的防御性分支；`round_shift_exceeds` 同样注明在 64 位主机上不可达。

若干措辞小问题也一并修改：外部调用的结果写成调用而不是值，以及限定“每个运算先检查存储”一句的适用范围等。修改由一名独立代理复核接受，复核另提出的三处措辞也已改正。两项可选的仓库级建议没有做：按模式记录受信公理的字面量个数，以及把 `stored` 的字节数改为不经外部的运算。

### 状态

V04/T01 计划行要求的三部分（有理端点区间、通用级数求和器、改写后的内核）都已提取，记为 COMPLETE / QUALIFIED。未覆盖的部分：

- `from_f64` 不提取；
- 上下文与 `number` 的精确算术被切断；
- 区间方法与舍入为遗留函数，保持 `unclosed`；
- 定理是结构性的，区间的包含性、舍入满足 `RoundsDown`/`RoundsUp` 属于 cas/0.5/V04/T02；
- CAS-NUM-001 列出的 `elementary-kernels` 目标没有单独登记，五个内核随 `series-summation` 提取。

## 注册表条目的内容事实（cas/0.5/V03/T02）

`items` 作为 `function-registry` 目标的第五个提取根，列入 `proves`，没有新的外部项。新模块 `Casxi.Proofs.FunctionRegistry.Items` 直接读提取出的 `ITEMS` 常量（不另抄表），把每种标签的含义写成 CAS-FUNC-001 版本 2 的事实形式，再逐条记录证明。涵盖：

- 定义域；
- 割线，含分支点与实轴上的连续性；
- 特殊点的值与四分之一周角的值表；
- 根族；
- 周期、奇偶与符号规则；
- 导数模板在复路径与实路径上的成立区域。

第二轮审查发现两处含义写得偏弱，第二轮修订改正，`symmetry_slots_rewrite_only_the_identities_their_tags_denote` 等测试在真实库上核对：

- “没有四分之一周值”在值族内被解释为恒真，现改为不允许；
- 表示“没有周期”“没有奇偶性”的标签原先不陈述任何事实，现在陈述相应的否定，此前存活的“`abs` 的奇偶改为无”变异因此被拒绝。

目标的定理由 20 个增至 48 个，义务由 5 项增至 12 项，变异由 14 个增至 33 个。原有的 14 个记录表变异不变，新增的 19 个内容变异都在所列定理中被拒绝。

证明只保证可靠性，不保证完备性：删去一个登记值或缩小区域，含义定理仍然成立，这一点在约定、功能文档与目标说明中写明。以下内容列为未验证：

- 没有规格形式的槽：实值支撑、展开方式、奇点、无穷远处的极限、内核、实包络要求、Taylor 资格与性质推断；
- 标记 `NotImplemented` 与 `NotApplicable`；
- 没有槽的事实：割线上的值、主值范围、恒等式清单与连接规则；
- 解释器是否按这些含义读取标签：目前只有测试，没有证明。

范围变化：CAS-FUNC-001 要求的四个内容变异中，两个在条目表上能原样表达，即“`log` 在 0 处登记为 0”和 `asin` 的导数区域取闭区间，都已登记并被拒绝。另两个不能原样表达，改用替代变异：

- “ $0^{-1}$ 登记为 0”：没有任何槽保存幂；
- “更大的 `log` 割线”：割线标签只表示空集或非正实轴，新增变体会使 `calculus.rs`、`limits.rs` 中的穷尽匹配无法编译。

独立审查者确认这两个原样变异写不出来，并指出替代变异检验的是另外的条款，不能说是“代替”。修订后文档如实说明了这一区别。

割线上的值（CAS-FUNC-001 的对照项 `ValueOnCut`）要等新增一个登记它的槽，现在列为阻塞项。V03/T02 仍为 IN PROGRESS / QUALIFIED：恒等式清单要等 cas/0.5/F02/T05 成为注册表数据，解释器的精化属于 cas/0.5/V03/T03。

## 素域首一化、GCD 与求幂（cas/0.5/V02/T02）

新模块 `Casxi.Proofs.UnivariateArithmetic.DenseGcd` 在 `univariate-arithmetic` 目标内证明，提取出的素域运算在 $(\mathbb{Z}/p)[X]$ 的稠密规范形上分别算出以下结果：

| 运算 | 结果 |
| --- | --- |
| 数乘 | 乘以常数 |
| 首一化（`monic`、`to_monic`） | Mathlib 的 `normalize`，即规格的 `monicGcd` 取零 |
| Euclid GCD | 规格的 `monicGcd` |
| 二分求幂 | 幂 |

这些都是对被切断的计费与限额的任意行为成立的部分正确性陈述；CAS-FIELD-001 版本 2 对这些运算没有请求上下文的义务。空形式的首一化不计费，由 `prime_monic_empty` 单独陈述。

前提如下：

- 首一化与 GCD：规范输入、素数模数、各不超过 $2^{32}$ 个系数；
- 求幂：模数大于 1，且 $n (\ell - 1) + 1 \le 2^{32}$（ $\ell$ 为底数的系数个数）。

见证走过一个 Euclid 步与一个求幂轮次，Rust 测试在真实库上按陈述的上限核对，并检查少一个单元或少一个工作量时报 `ResourceLimit`。

数乘与求幂的四个钩子移入 `proves`；`cells`、`zeros`、`trim` 是遗留函数，仍为 `unclosed`。目标的定理由 167 个增至 186 个，变异由 37 个增至 40 个；向量模型的 `used_by` 按常量可达重新计算。

审查的两处应修已改正：功能文档的旧说法；首一化义务原先说得比它所列定理更多，现已收窄。有一处偏离计划：`prime_gcd_refines` 没有加入已有变异 `gcd-not-monic` 的 `fails`。原因是门在上游定理失败后不再构建导入它的模块，收据中永远观察不到它失败。

另，侦查核对后指出：已合并的稠密精化在 CAS-FIELD-001 版本 2 下含义未变，已在 `8d1941a` 与 `5d17630` 上复核为 TARGET_VERIFIED，状态页中“须按新陈述复核”一句已过时，本次删去。

## 结果

各目标在各自分支上的单目标运行都为 `TARGET_VERIFIED`，收据覆盖修订后的源码：

| 目标 | 运行 | 定理 | 变异 |
| --- | --- | --- | --- |
| `interval-arithmetic` | `20261022T113307Z` | 80 | 31 |
| `series-summation` | `20261022T121003Z` | 87 | 32 |
| `function-registry` | `20261022T110041Z` | 48 | 33 |
| `univariate-arithmetic` | `20261022T122129Z` | 186 | 40 |

第一次完整检查在 `main@882e1c9` 之上的顶端提交 `d262289` 的干净工作树上进行：`cargo xtask check --slow` 九步通过，收据为 `artifacts/validation/20261022T150808Z`；门运行 `20261022T151730Z` 为 `REQUIRED_TARGETS_VERIFIED`，八个目标都通过，198 个变异全部被拒绝。

检查期间，另一会话的 casxi-cas PR #54（功能域文档第一批）合并到 `main@f2450a6`。它改动了六个规格模块、`xtask` 与三份和本分支相交的文档，因此叠放分支变基到 `f2450a6`（没有冲突），并在新的顶端提交 `aa0defb` 上重跑：`cargo xtask check --slow` 九步通过，收据为 `artifacts/validation/20261022T172518Z`；门运行 `20261022T173435Z` 为 `REQUIRED_TARGETS_VERIFIED`，八个目标都通过。只有这一次检查绑定合并的源码。

## 待决定事项

以下事项需要负责人决定，均不阻塞本批：

- cas/0.5/V02/T02 的请求上下文义务（`Fields.Implements` 形式）：
  - D1：提取出的代码怎样对应规格中以状态与观测序列为输入的运行。侦查建议采用正向模拟：代码的每次返回都是按文档次序写的 Lean 运行在其实际观测下的结果。
  - D2：计费定律由 `context-budget` 证明后作为其他目标的共享前提，还是在每个目标重证。前者是信任步骤的变更，须独立复核。
  - D3：`Polynomials.PrimeDivRemImplements` 对所有输入量化，代码在超过 $2^{32}$ 个系数时截断次数，也不检查除式长度。可以作为范围变更加前提，也可以修订规格并在代码中加守卫。
- cas/0.5/V02/T01 的扩充提取：是否改写 `src/number.rs` 的 `preflight`。它把 `u64::saturating_add` 当作函数值传递，不能提取；不改写，有理数与数域运算内部的位数检查就一直被切断。
- cas/0.5/F02/T03 多参数调用节点：
  - 次数改为普通参数会改变公开行为（计费、限额阈值、错误种类、位置与报错次序），需要接受为 ADR-0010“既有行为不变”的例外并写入 `docs/api-changes.md`；
  - 非数字次数的错误种类，侦查建议：无法判定是否为整数时报 `UnsupportedSymbolic`，判定不是正整数时报 `OutsideDomain`；
  - `function-registry` 目标的调用头定理随之改写，属于范围变更，须独立复核。
- cas/0.5/F03/T02–T05 各求值器：目前没有生产调用者，而没有调用者的 crate 私有代码不能通过 `clippy -D warnings`。可选：
  - (A) 在接入前显式容许该模块的死代码（侦查推荐）；
  - (B) 做成公开的区间求值原语，作为 ADR-0010 的例外；
  - (C) 把这些任务移到特殊函数阶段。

  此外，计划行要求的“精度不足”与“不收敛”状态与求值器契约不同：契约规定精度不足只由评估给出，不收敛是适用区域的判定。计划行需要改写，或者由负责人确认按契约理解。

## 协调事项

- 转告维护 `verification/legacy.json` 的会话：
  - 区间方法、`round`、`compare` 等现在都有结构定理，移出遗留清单后可在 V04/T02 中列入 `proves`；
  - 此前转告的 `Monomial::cmp`、`partial_cmp`，以及 `small` 的过时键，仍待处理；
  - `used_by` 的口径仍待统一。
- 已有变异 `named-skips-last-byte` 的 `fails` 列了 `named_eq`，实际只有 `named_loop_eq` 失败，门仍判为拒绝。审查建议另行收紧，本批按任务要求未改。
- 另一会话的 `docs/domains` 分支会迁移 `docs/conventions/function-registry.md` 等文件，与本批改动的文件相交，后合并的一方需要变基。
- 没有同步 Linear。
