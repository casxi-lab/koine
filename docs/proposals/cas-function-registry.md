# CAS-FUNC-001：函数注册表的规格

- 稳定提案 ID / 规格版本：`CAS-FUNC-001` / 1；修改语义时递增版本并描述差异。
- 责任仓库 / 支持配置：casxi-cas；64 位主机。
- 对应 CAP / 功能任务 / 证明任务：功能 `cas.symbolic.functions`（不单独对应 CAP）；功能任务 cas/0.5/F02/T00–T07；证明任务 cas/0.5/V03/T00–T03。
- 提案工作状态：IN PROGRESS（规格已交付并由门构建与审计；注册表本身属于 cas/0.5/F02，逐条事实的证明属于 cas/0.5/V03/T02）；证明与功能验收状态只维护在 [0.5 阶段状态](../../progress/projects/cas-0.5.md)。
- 需求依据 / 相关接口 / 既有行为：casxi-cas 功能文档 `docs/features/symbolic/functions.md` 的“Semantics”（特殊值、分支、微分规则）；casxi-cas 约定 `docs/conventions/function-registry.md`（cas/0.5/F02/T00 的记录模式与判定标准：标识字段、六项内容的槽位、注册表之外的恒等式清单、判定标准、以 DLMF Release 1.2.8（2026-09-15）为规范来源及其偏离、与本规格的逐项对应、现有函数的填充基线），需求与其章节的对应见下文；现有十个函数（`src/symbolic/functions.rs` 的 `Function` 枚举与 `parser.rs` 的十一个名称）；[0.5 阶段计划](../../plans/cas-0.5.md#cas05f02-函数注册表) 对 cas/0.5/F02 的六项记录内容；[ADR-0010](../decisions/0010-cas-foundations-and-formal-verification.md)。
- 流程依据：[CAS 证明驱动开发规范](../governance/cas-proof-development.md) 与 [CAS 形式化验证契约](../architecture/cas-formal-verification.md)。

## 用户可观察的需求

| 需求 ID | 可观察行为和判断标准 | 正例 / 反例 | 真实执行入口 | 证明义务 / required target | 运行验证 |
| --- | --- | --- | --- | --- | --- |
| FUN-R01 | 按名称查找是全函数且名称唯一：每个登记名称恰好找到一条记录，未登记的名称找不到记录 | 正例：`sin`、`sqrt`、`rootn` 各找到自己的记录；反例：`sinh` 找不到 | 解析器的名称查表（现为 `parser.rs` 的匹配） | 规格 `Functions.lookup_name`、`lookup_some_iff`、`lookup_none_iff`、`lookup_sinh`、`Key.name_injective`、`Key.mem_all` | `tests/symbolic/functions.rs` 的解析用例 |
| FUN-R02 | 调用错误：先检查参数个数，个数不等于记录的元数是语法错误（`Syntax`），并且优先于定义域检查；个数正确而参数在定义域外是 `OutsideDomain`；其余调用得到语义值；`rootn` 的次数是普通参数 | 正例：`rootn(x, 3)` 得到主值立方根；反例：`sin(x, y)` 与 `log(0, 0)` 是语法错误，`log(0)` 是定义域错误 | 调用节点的构造 | 规格 `Functions.call`、`CallError`、`call_eq_syntaxError_iff`、`call_eq_outsideDomain_iff`、`call_eq_ok_iff`、`call_arity_first`、`call_witness`、`semantics_arity`、`Key.arity` | 解析用例 |
| FUN-R03 | 特殊值：登记的特殊值是“记录在该点有定义且取该值”的命题（`semantics` 返回 `some v`），Mathlib 在定义域外的约定值不能登记；现有的特殊值逐条成立： $\sin 0 = 0$、 $\cos 0 = 1$、 $\tan 0 = 0$、 $\exp 0 = 1$、 $\log 1 = 0$，`asin`、`acos`、`atan` 在 $-1$、 $0$、 $1$ 的九个值， $\sqrt{0} = 0$、 $\sqrt{1} = 1$、 $\sqrt[n]{0} = 0$、 $\sqrt[n]{1} = 1$、 $\sqrt[1]{u} = u$、 $\lvert i \rvert = 1$、 $\sin(k\pi) = 0$、 $\tan(k\pi) = 0$；`sqrt` 即 `rootn(_, 2)`；`tan` 在 $\pi/2$ 的奇数倍、`log` 在 $0$、次数 $0$ 的根没有定义； $\log(-1) = \pi i$ 与 $\exp(\pi i) = -1$ 只记录 Mathlib 的值，库不求值 | 正例：上述各值；反例： $\tan(\pi/2)$、 $\log(0)$ 是定义域错误， $\log 0 = 0$ 不能登记为特殊值 | 构造器的特殊值表（现为 `builder.rs`） | 规格 `Functions.SpecialValue` 及定理 `sin_zero` … `atan_one`、`sqrt_zero` … `rootn_zero_degree`、`sin_int_mul_pi`、`cos_int_mul_pi_ne_zero`、`tan_int_mul_pi`、`tan_odd_half_pi`、`log_zero_undefined`、`log_neg_one_value`、`exp_pi_I_value`、`sqrt_eq_rootn` | `tests/symbolic/functions.rs` ex4 |
| FUN-R04 | 导数公式：登记的导数是“在开区域上记录有定义、取值为 $F$，且 $F$ 有导数 $f'$”的命题， $F$ 因而在区域内每点附近就是注册表的函数；全纯路径上 `sin`、`cos`、`exp` 处处可导，`tan` 在 $\cos \ne 0$ 处，`log`、`sqrt` 与正次数的根在割线之外；实路径（ $\mathbb{R} \to \mathbb{C}$）上 `log` 与正次数的根在 $x \ne 0$ 处（负半轴上 `log x = Real.log x + πi`，导数仍为 $1/x$），`asin`、`acos` 在 $(-1, 1)$，`atan` 处处，`abs` 在 $x \ne 0$ 处导数为符号；根的 Mathlib 导数在非零点等于库的公式 `rootn(x,n)^(1-n)/n` | 正例： $(d/dx) \log(x) = 1/x$（ $x$ 在割线之外，或在实路径上 $x \ne 0$）；反例：`abs` 在 $0$ 处只有形式导数，`asin` 的导数区间不能是闭区间 | 微分规则（现为 `calculus.rs`） | 规格 `Functions.Derivative`、`RealDerivative` 及定理 `derivative_sin`、`derivative_cos`、`derivative_exp`、`derivative_tan`、`derivative_log`、`derivative_root`、`derivative_sqrt`、`root_derivative_formula`、`real_derivative_log`、`real_derivative_root`、`real_derivative_arcsin`、`real_derivative_arccos`、`real_derivative_arctan`、`real_derivative_abs` | ex5、ex6 |
| FUN-R05 | 定义域与割线：每条记录的定义域是“语义有定义当且仅当条件成立”的命题：`sin`、`cos`、`exp`、`sqrt`、`abs` 只要求一个参数，`tan` 要求 $\cos u \ne 0$，`log` 要求 $u \ne 0$，`asin`、`acos` 要求 $[-1, 1]$ 中的实参数，`atan` 要求实参数，`rootn` 要求次数为正整数；`log` 是主值对数，值的虚部在 $(-\pi, \pi]$；`log`、`sqrt` 与次数至少为 2 的根的割线是非正实轴：割线外有定义且连续，每个负实数处跳跃（附近与语义一致的函数都不连续），割线位于跳跃点集与其闭包之间，不能登记为任意更大的集合；根在零处有定义且连续；`asin`、`acos`、`atan` 取主值范围；`offcut(u)` 即 $u$ 不在非正实轴上，是 Mathlib 的 `slitPlane` | 正例：`log` 与根在割线之外连续；反例： $\arcsin(2)$、 $\arcsin(i)$ 在定义域外，`log` 在 $-1$ 处不连续 | `offcut` 判定、分支规则 | 规格 `Functions.DomainFact` 及定理 `domain_sin` … `domain_abs`、`asin_two_undefined`、`asin_I_undefined`；`negativeAxis`、`strictNegativeAxis`、`ContinuousNear`、`ContinuousOff`、`BranchCut` 及定理 `notMem_negativeAxis_iff`、`strictNegativeAxis_subset`、`negativeAxis_subset_closure`、`continuousNear_iff`、`BranchCut.pinned`、`log_not_continuousAt`、`exp_two_pi_I_div_ne_one`、`root_not_continuousAt`、`log_continuousOff`、`root_continuousOff`、`root_continuousNear_zero`、`log_branchCut`、`rootn_branchCut`、`sqrt_branchCut`、`principal_ranges`、`principal_values` | ex3 |
| FUN-R06 | 恒等式：两端是由 `semantics` 与幂的语义构造的 `ℂ → Option ℂ`；精确恒等式要求两端在给定定义域上定义域相同且值相等，保留定义域的规范化只要求左端有定义时右端有定义且值相等；幂按功能文档的三种情形取语义：整数指数（负指数要求底数非零， $u^0 = 1$ 含 $0^0 = 1$）、有理字面量指数（ $0^q = 0$ 只对正有理数 $q$，负的 $q$ 要求底数非零）、非常数指数 $u^v = \exp(v \log u)$（要求 $u \ne 0$）；现有的恒等式逐条成立：精确的有奇偶性（`tan` 两端定义域相同）、周期、 $\exp(\log u) = u$（ $u \ne 0$）、 $\log(\exp u) = u$（实 $u$）、 $\sqrt{u^2} = \lvert u \rvert$（实 $u$）、 $(\sqrt[n]{u})^n = u$（ $n \ne 0$）、 $\lvert \lvert u \rvert \rvert = \lvert u \rvert$、 $\lvert u \rvert = u$（实 $u \ge 0$）与 $\lvert u \rvert = -u$（实 $u \le 0$）、 $u^0 = 1$、 $1^v = 1$、 $0^q = 0$（正有理数 $q$）、 $i^n = i^{n \bmod 4}$；保留定义域的有 $\sin(\arcsin u) = u$、 $\cos(\arccos u) = u$、 $\tan(\arctan u) = u$ 与 $(u^a)^b = u^{ab}$（整数 $a$、 $b$） | 正例：上述各式；反例： $0^{-1}$ 没有定义； $(u^a)^b = u^{ab}$ 不是精确恒等式， $u = 0$、 $a = b = -1$ 时右端有定义而左端没有 | 规范化规则（现为 `normalize.rs`、`builder.rs`） | 规格 `Functions.Identity`、`IdentityOnDomain`、`zpowSemantics`、`ratPowSemantics`、`powSemantics` 及定理 `Identity.identityOnDomain`、`zpowSemantics_isSome` … `I_zpow_emod`（其中 `zero_pow_neg_one_undefined` 见证 $0^{-1}$ 没有定义）、`sin_neg` … `abs_of_real_nonpos` | ex2、`properties` |
| FUN-R07 | 新增函数的登记必须附带对应证明才进入已验证集合；无法证明的条目列明并排除 | — | 注册表的准入检查（cas/0.5/V03/T03） | 规格给出五类事实（特殊值、定义域、导数、恒等式、割线）的命题形式，全部以 `semantics` 为语义；登记数据到命题的生成若经脚本，脚本列入可信边界 | 完备性与一致性测试（F02/T04） |

活性与性能要求不适用。数值分派槽位的误差界属于 cas/0.5/V04。

各需求在 casxi-cas 记录模式（`docs/conventions/function-registry.md`）中的章节如下。记录模式的“Specification correspondence”一节给出条款到 Lean 名称的完整对照；规格未覆盖的条款以该节的“Not covered by the specification”为准，本提案不另列。其中可测试的由记录模式的完备性与一致性测试检查，其余由评审与回归测试保证；它们不构成本提案的需求，也不改变本规格。

| 需求 ID | 记录模式中的章节 | 说明 |
| --- | --- | --- |
| FUN-R01 | “Principles”（静态注册表、一名一标识、未登记名称是 `Syntax`、查找不计费）；“Identity fields”的 Identifier 与 Canonical name；“Decision criteria”第 6 条（记录的次序与名称等于 `Key.all`） | 登记名称与保留名称（“Principles”所列的特殊形式、常量、条件关键字、`is_PROPERTY` 谓词与只在显示中出现的头部）互不相同，以及查找不计费，是记录模式补充的约束，规格不覆盖 |
| FUN-R02 | “Identity fields”的 Arity、Argument roles 与“Calls”（调用层与解析层） | 规格陈述调用层：次数是普通参数，不是正整数的次数是 `OutsideDomain`。解析层现在只接受 32 位无符号整数字面量作次数，其他次数是 `Syntax`，记录模式把它列入“Current deviations”；次数改为普通参数时在 casxi-cas 的 `docs/api-changes.md` 登记错误类型的变化。构造调用时的次数上限 `max_exponent` 与数值根核的上限 `max_degree` 是现行行为，规格不覆盖，统一二者属于行为变化 |
| FUN-R03 | 六项之二“Special values and symmetries”的值表与未定义点；“Decision criteria”第 3 条（按部分函数登记，约定值不可登记）；“Baseline” | 规格只给出 $\sin(k\pi) = 0$、 $\tan(k\pi) = 0$ 与 `tan` 的未定义点，其余四分之一周的值与有理平方数的平方根不在规格中 |
| FUN-R04 | 六项之三“Derivatives”（公式、全纯区域、实路径区域、形式导数） | 库发出的公式与规格公式的一致，只有根由 `root_derivative_formula` 对接 |
| FUN-R05 | 六项之一“Node, domain and branch cuts”；“Normative source”中割线取值的偏离 | 库在割线上取上侧极限（绕分支点逆时针连续），即 DLMF 所述的单值主辐角。规格中割线上的值只由 `semantics` 给出，`log` 由 `principal_values` 与 `exp_log` 得到负实轴上 $\mathop{\mathrm{Im}} \log u = \pi$；没有定理说明它等于上侧极限。实路径上的连续性也没有规格形式 |
| FUN-R06 | “Identity list”；六项之二的奇偶性、周期与符号规则 | 指数乘积的合并没有规格事实 |
| FUN-R07 | “Decision criteria”第 1、4、7 条（带理由的标记与评审的豁免清单、已验证集合、新增函数的准入） | 级数与渐近展开（含奇点处的展开）和连接规则目前没有规格形式，只测试；规格给出命题形式之前不进入已验证集合 |

## 独立规格与设计

规格位于 casxi-cas 的 `verification/Casxi/Spec/Functions.lean`，登记在 `verification/targets.json` 的 `specifications` 中，由每次门运行构建并审计。

- 注册表形状：`Key` 列举现有的十一条记录（`sqrt` 与 `rootn` 分别登记）；`name`、`arity`、`all` 与 `lookup`（按名称在登记列表中查找）；名称单射与查找全函数性以 `decide` 与逐条化简证明，`lookup_sinh` 见证未登记的名称找不到记录。
- 语义：`semantics : Key → List ℂ → Option ℂ`。复数路径取 Mathlib 的 `Complex.sin`、`cos`、`tan`、`exp`、`log`（主值，辐角 $(-\pi, \pi]$）与 `cpow`（主值根 `root n u = u ^ (1/n)`）；`asin`、`acos`、`atan` 对实参数取 `Real.arcsin`、`arccos`、`arctan`，非实参数无定义；`abs` 为模。定义域显式写出：`tan` 要求 $\cos u \ne 0$，`log` 要求 $u \ne 0$，`asin`、`acos` 要求实参数在 $[-1, 1]$，`rootn` 的次数必须是正整数；不采用 Mathlib 在定义域外的约定值。元数不符返回 `none`；`sqrt_eq_rootn` 说明 `sqrt` 即 `rootn(_, 2)`。
- 调用：`call k args : Except CallError ℂ` 先比较参数个数与元数，不等是 `syntaxError`（功能的 `Syntax`）；相等时 `semantics` 为 `none` 是 `outsideDomain`，为 `some v` 是成功。`semantics` 本身不变，元数错误与定义域错误由 `call` 区分，`call_arity_first` 给出两者的优先级。
- 事实的命题形式：全部约束到 `semantics`，所以 Mathlib 全函数在定义域外的约定值（`Complex.log 0 = 0`、`x/0 = 0`、`0⁻¹ = 0`、`tan` 在极点取 `0`、`root 0 u = 1` 等）不能作为登记事实成立。
  - `SpecialValue k args v := semantics k args = some v`；`DomainFact k D := ∀ args, (semantics k args).isSome ↔ D args`。
  - `Derivative k place F f' dom := IsOpen dom ∧ (∀ y ∈ dom, semantics k (place y) = some (F y)) ∧ ∀ x ∈ dom, HasDerivAt F (f' x) x`：一元记录取 `place y = [y]`，`rootn` 取 `[y, n]`；区域是开集，所以 $F$ 在区域内每点附近就是注册表的函数。实路径的 `RealDerivative` 形式相同，`F f' : ℝ → ℂ`，`place y = [(y : ℂ)]`。
  - `Identity dom lhs rhs := ∀ x ∈ dom, lhs x = rhs x`（`lhs rhs : ℂ → Option ℂ`，两端的定义域必须相同）；`IdentityOnDomain dom lhs rhs := ∀ x ∈ dom, ∀ y, lhs x = some y → rhs x = some y`，表示库改写后另行保留左端的定义域；`Identity.identityOnDomain` 说明精确恒等式也保留定义域。
  - 割线：`ContinuousNear k place z` 指存在在 $z$ 附近与语义一致且在 $z$ 连续的函数；`ContinuousOff k place cut` 指割线外每点如此；`BranchCut k place cut sharp := sharp ⊆ cut ∧ cut ⊆ closure sharp ∧ ContinuousOff k place cut ∧ ∀ z ∈ sharp, ¬ContinuousNear k place z`。`BranchCut.pinned` 证明割线夹在不连续点集与其闭包之间，所以任意更大的集合不能满足该形式。 $\mathit{negativeAxis} = \lbrace z \mid \mathop{\mathrm{Re}} z \le 0 \land \mathop{\mathrm{Im}} z = 0 \rbrace$ 是割线，其补集即 `slitPlane`；跳跃部分 `strictNegativeAxis` 是去掉零的负实轴。
- 幂的语义：`zpowSemantics`（整数指数，`zpow`）、`ratPowSemantics`（有理字面量指数，主值幂）与 `powSemantics`（非常数指数， $\exp(v \log u)$）按功能文档的三种情形给出定义域；`*_isSome` 刻画各自的定义域，`ratPowSemantics_intCast` 说明整数值的有理字面量与整数指数一致，`powSemantics_eq_cpow` 说明非零底数上它就是 Mathlib 的主值幂。
- 已证明的事实：上表 FUN-R02–R06 列出的全部条目，均由 Mathlib 的对应引理得到（例如 `Complex.hasDerivAt_log`、`Complex.cpow_nat_inv_pow`、`Real.sin_arcsin`、`Complex.sin_add_int_mul_two_pi`、`Complex.tendsto_log_nhdsWithin_im_neg_of_re_neg_of_im_zero`）。实路径的 `log` 在负半轴上由 `Complex.arg_ofReal_of_neg` 与 `Real.log_abs` 化为 `Real.log x + πi`；实路径的根在负半轴上由 `Complex.ofReal_cpow_of_nonpos` 化为 $(-x)^{1/n} \exp(\pi i/n)$。`log` 与根在负实数处的跳跃由下半平面的单侧极限与 `tendsto_nhds_unique` 得到，根的跳跃还用到 $\exp(2\pi i/n) \ne 1$（ $n \ge 2$）。 $\log(-1) = \pi i$ 与 $\exp(\pi i) = -1$ 以 Mathlib 的值记录，库不把它们作为特殊值求值。
- 未覆盖（均在 cas/0.5/V03/T02 或 cas/0.5/V05/T00（表达式语义）补齐）：
  - `sin`、`cos` 在 $\pi/2$ 整数倍的完整值表：只证明了 $\sin(k\pi) = 0$、 $\tan(k\pi) = 0$ 与 `tan` 的未定义点；其余按 $k \bmod 4$ 分情形，随逐条登记补齐。
  - 周期规则中“ $k/2$ 被证明为整数”的推理：它依赖假设推理（`assumptions.rs`），不是函数的事实。
  - $\sqrt{u^2} = \lvert u \rvert$ 以外的平方根求值（ $\sqrt{9/4} = 3/2$、 $\sqrt{-4} = 2i$）：需要有理数精确开方，属于构造器规范化。
  - 一般幂 $u^v$ 在 `offcut(u)` 下的求导规则与 `piecewise`、条件的语义：它们不是注册表记录，属于表达式语义。
  - 恒等式两端的类型是任意的 `ℂ → Option ℂ`，“由 `semantics` 与幂的语义构造”是登记约定，类型不强制；它们与表达式解释（`Casxi.Spec.Rewriting` 的 `interp`）的对应，以及导数事实中的公式与库实际发出的公式逐字一致（根的公式已由 `root_derivative_formula` 对接），由精化证明建立。

## 依赖、变更和证明方案

- 影响闭包：`src/symbolic/functions.rs`、`src/symbolic/functions/parser.rs`、`builder.rs`、`calculus.rs`、`series.rs`；F02/T01 之后以注册表结构为提取根。
- 证明目标：cas/0.5/V03/T01 新增目标 `function-registry`（查找、调用、元数与现有记录的事实）；义务按 FUN-R01–R07 登记；变异负例至少包括：改动一条名称、交换两条记录、把 $\log 0$ 登记为 $0$、把 $0^{-1}$ 登记为 $0$、把 `asin` 的导数区间扩到闭区间、把 `log` 的割线登记为更大的集合。
- 遗留依赖：构造器规范化（`builder.rs`）与假设推理（`assumptions.rs`）在被证明前列为未闭合依赖。
- 规格或定理陈述的改变按规范做语义审查。

## 验收与修复规则

- 规格审查与实现审查分开记录；规格先于 cas/0.5/F02/T01 的实现评审。
- 功能验收沿用 cas/0.5/F02/T07；形式化验收要求 `function-registry` 进入 required 门并取得收据，变异负例全部被拒绝。
- 证明揭示实现违反本提案时修复生产代码并保留回归；工具问题修工具，不弱化规格。

## 实施结果引用

本提案不是预先填写的 PASS。实际结果只在 [0.5 阶段状态](../../progress/projects/cas-0.5.md) 及其执行记录中维护。
