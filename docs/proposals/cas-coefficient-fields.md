# CAS-FIELD-001：系数域、单项式序与同态的规格

- 稳定提案 ID / 规格版本：`CAS-FIELD-001` / 1；修改语义时递增版本并描述差异。
- 责任仓库 / 支持配置：casxi-cas；64 位主机；机器字素域的模数小于 $2^{32}$。
- 对应 CAP / 功能任务 / 证明任务：功能 `cas.core.exact-arithmetic`、`cas.algebra.polynomials`、`cas.algebra.rational-functions`、`cas.algebra.number-fields`、`cas.algebra.multivariate` 与 `cas.algebra.factorization` 的机器字素域（不单独对应 CAP）；功能任务 cas/0.5/F01/T00–T09；证明任务 cas/0.5/V02/T00–T03。
- 提案工作状态：IN PROGRESS（规格已交付并由门构建与审计；私有域接口、同态框架与分式域的实现属于 cas/0.5/F01，精化证明属于 cas/0.5/V02/T01–T03）；证明与功能验收状态只维护在 [0.5 阶段状态](../../progress/projects/cas-0.5.md)。
- 需求依据 / 相关接口 / 既有行为：casxi-cas 的系数域契约 `docs/conventions/coefficient-fields.md`（cas/0.5/F01/T00 的契约正文，各需求对应的契约章节见 [契约对应](#契约对应)）；casxi-cas 功能文档 `docs/features/core/exact-arithmetic.md`、`docs/features/algebra/polynomials.md`、`docs/features/algebra/rational-functions.md`、`docs/features/algebra/number-fields.md`、`docs/features/algebra/multivariate.md` 记录的既有语义；现有三份单变量实现（有理数、数域、机器字素域）与多元环 `src/algebra/multivariate.rs` 的 `Monomial` 比较；[0.5 阶段计划](../../plans/cas-0.5.md#cas05f01-系数域抽象) 对 cas/0.5/F01 的要求；[ADR-0010](../decisions/0010-cas-foundations-and-formal-verification.md)。
- 流程依据：[CAS 证明驱动开发规范](../governance/cas-proof-development.md) 与 [CAS 形式化验证契约](../architecture/cas-formal-verification.md)；证明工程与固定工具见 casxi-cas 的 `docs/formal-verification.md`。

## 用户可观察的需求

| 需求 ID | 可观察行为和判断标准 | 正例 / 反例 | 真实执行入口 | 证明义务 / required target | 运行验证 |
| --- | --- | --- | --- | --- | --- |
| FLD-R01 | 每个系数域的值有唯一的规范表示：有理数是整数分子与正分母的既约分数（零为 $0/1$）；机器字素域元素是小于模数的最小非负代表；数域元素是次数低于最小多项式次数的多项式。两个规范表示相等当且仅当它们表示同一个数学对象。多项式的存储表示同样规范：单变量的稀疏系数表、多元的 `BTreeMap<Monomial, Rational>` 与机器字素域的稠密系数表（各项小于模数、末项非零，零多项式为空表）各自唯一地表示一个多项式，且每个多项式都有这样的表示 | 正例： $2/4$ 存为分子 $1$、分母 $2$，与 $1/2$ 是同一分数；反例：同一数域中两个不同的既约多项式表示不同元素 | `Rational`（`num-rational` 的规范构造）、`finite::Field` 的 `u32` 值、`FieldElement`；`Polynomial` 的 `BTreeMap<u32, Rational>`、`MultiPolynomial` 的项表、`finite.rs` 的 `Vec<u32>` | 规格 `Fraction.interpret_injective`（`rationals`）、`primeField_unique`（`primeField`）、`NumberField.Element.interpret_injective`（`NumberField.canonical`），解释分别进入 $\mathbb{Q}$、`ZMod p`、`AdjoinRoot m`；多项式表示 `Polynomials.sparsePoly`、`sparseMvPoly`、`densePrime`（`denseInterpret_coeff`、`dense_ext`）；见证 `fraction_witness`、`fraction_reduction_witness`；精化定理由 cas/0.5/V02/T02 登记在目标 `coefficient-fields` | `tests/core/exact_arithmetic.rs`、`tests/algebra/number_fields.rs` |
| FLD-R02 | 除法与求逆：除数或被求逆的元素为零是定义域错误，否则结果是域中的商或逆，与原值相乘得 $1$。操作层以 `FieldError` 给出错误种类：有理数的除法、求逆与零的负幂，数域的除法与求逆，以及单变量 `div_rem` 除以零多项式报告 `DivisionByZero`；素域的求逆与除以零是内部不变量错误（`invariant`）。优先级：数域运算先判相容性（`VariableMismatch`），再判零除数；定义域错误先于结果大小检查（`ResourceLimit`） | 正例： $\mathbb{F}_7$ 中 $3$ 的逆是 $5$、 $1/3 = 5$， $\mathbb{Q}(\sqrt{2})$ 中 $1/a = (1/2) a$；反例： $0$ 的逆是错误，素域中 $3/0$ 是不变量错误 | 各域的 `divide`、`inverse`；单变量 `div_rem` | 规格 `ratDiv_zero`、`ratDivOp_eq_error_iff`、`ratDivOp_eq_ok_iff`、`ratInvOp_eq_error_iff`、`ratInvOp_mul`、`primeInverse_zero`、`primeInverse_mul`、`primeInverseOp_eq_error_iff`、`primeDiv_mul`、`primeDivOp_eq_error_iff`、`NumberField.inverse_zero`、`NumberField.inverse_of_ne_zero`、`NumberField.div_mul`、`NumberField.inverseOp_eq_error_iff`、`NumberField.divOp_eq_error_iff`、`NumberField.Tagged.div_mismatch_first`、`SizeChecked.domain_first`、`Polynomials.divRemOp_eq_error_iff`；见证 `primeInverse_witness`、`primeDivOp_witness`、`sqrtTwo_inverse_generator` | 各功能的 `examples` 与 `boundaries` |
| FLD-R03 | 整数幂： $a^0 = 1$ 对所有 $a$ 成立，包括 $0^0 = 1$；零的任何负幂是定义域错误 `DivisionByZero` | 正例： $(2/3)^{-5} = 243/32$、 $0^0 = 1$；反例： $0^{-1}$、 $0^{-5}$ 错误 | `evaluate` 的幂运算 | 规格 `ratPow_zero_zero`、`ratPow_zero_neg`、`ratPow_zero_of_neg`、`ratPow_of_ne_zero`、`ratPowOp_eq_error_iff`、`ratPowOp_eq_ok_iff`；见证 `fraction_witness` | `tests/core/exact_arithmetic.rs` ex2 |
| FLD-R04 | 判零返回三值：`yes` 可靠地表示零，`no` 可靠地表示非零，`unknown` 不携带信息；主元选取只使用答案为 `no` 的元素。精确域的判零不返回 `unknown` | 正例：有理数、素域与数域的判零总是 `yes` 或 `no` | 各域的 `is_zero`，消元骨架的主元选取 | 规格 `Tri.Sound`、`Tri.ofDecide_sound`、`Tri.ofDecide_ne_unknown`、`Tri.pivot_ne_zero`、`ratIsZero_sound`、`primeIsZero_sound`、`NumberField.isZero_sound`、`NumberField.Element.interpret_eq_zero_iff` | 消元功能的 `properties` |
| FLD-R05 | 数域的相容性：两个值只在最小多项式相同且嵌入数学相等时可以运算，否则加、减、乘、除都报告 `VariableMismatch`，且只在不相容时报告；不相容先于除数为零。域的其余数据都是证明，所以相容等价于两个域相等。同构但多项式不同或根不同的域不被等同。实现可先比较共享句柄，比较为真时跳过多项式与嵌入的比较，结果不依赖这次比较 | 正例：同一句柄的两个值相容；反例： $x^2 - 2$ 取根 $\sqrt{2}$ 与 $-\sqrt{2}$ 的两个域不相容，两者的生成元相乘报告 `VariableMismatch` | `NumberField::compatible`（`Arc::ptr_eq` 快路径） | 规格 `NumberField.Compatible`（等价关系 `Compatible.refl`、`Compatible.symm`、`Compatible.trans`）、`compatible_iff_eq`、`compatibleUnder_eq`、`Tagged.add_eq_error_iff`、`Tagged.sub_eq_error_iff`、`Tagged.mul_eq_error_iff`、`Tagged.div_eq_error_iff`、`Tagged.div_eq_mismatch_iff`、`Tagged.div_mismatch_first`；见证 `sqrtTwo_not_compatible`、`sqrtTwo_mismatch`；计费差异由精化定理容许 | `tests/algebra/number_fields.rs` 的相容性用例 |
| FLD-R06 | 单项式序：`lex` 从第一个变量比较；`grlex` 与 `grevlex` 先比总次数，`grlex` 以 `lex` 决胜，`grevlex` 在最后一个不同的指数处以较小者为大；块消元序先比第一块变量，第一块相同时由第二块决定，环的变量 `Fin (k + l)` 上的块序以前 $k$ 个变量为第一块。消元性质：含第一块变量的单项式大于只含第二块变量的任何单项式。每个序是全序、与乘法相容、良基，常数单项式最小 | 正例： $\mathbb{Q}[x,y,z]$ 中 $x^2 + x z^2 + y^2 z$ 的首项在 `lex`、`grlex`、`grevlex` 下分别是 $x^2$、 $x z^2$、 $y^2 z$ | `Monomial` 的 `Ord`、`PolynomialRing` 的序标签 | 规格 `Monomials.lex`、`grlex`（Mathlib 的 `lex`、`degLex`）、`grevlex`、`block`、`blockFin`（经 `transport` 沿 `finSumFinEquiv` 与 `Finsupp.domCongr` 搬到 `Fin (k + l)`；均为 Mathlib `MonomialOrder`）；性质 `total`、`antisymm`、`add_right_mono`、`constant_le`、`constant_lt`、`lt_wellFounded`、`block_first_decides`、`block_lt_iff`、`blockFin_lt_iff`、`block_eliminates`、`blockFin_eliminates`；见证 `grevlex_witness`、`lex_leading_witness`、`grlex_leading_witness`、`grevlex_leading_witness`（多项式由 `leadingExample_eq` 确认） | `tests/algebra/multivariate.rs` ex1 |
| FLD-R07 | 有序除法：任一除子为零时报告 `DivisionByZero`，即使它不会被用到；否则结果是每个除子一个商与一个余式， $f = \sum q_i g_i + r$， $q_i g_i$ 的首单项式不超过 $f$ 的首单项式， $r$ 的任何项不被任何除子的首单项式整除；除子列表为空时没有商，余式就是被除式。结果依赖除子顺序与单项式序，不是模理想的标准形 | 正例：`mdiv 'Q[x,y]:lex' 'x*y^2' 'x*y-1' 'y^2-1'` 得商 `[y; 0]`、余 $y$，因为 $x y^2 = y (x y - 1) + y$；反例：除子列表 $x$、 $0$ 报告 `DivisionByZero` | `MultiPolynomial::divide` | 规格 `Monomials.IsOrderedDivision`（三个条件）、`DivideContract`、`divideContract_exists`（对每个输入可满足，经 `division_exists` 取自 Mathlib 的 `MonomialOrder.div`）、`divideContract_zero_divisor`、`divideContract_empty`（空列表时结果被唯一确定）；见证 `division_witness`；实现满足契约由精化定理陈述 | `tests/algebra/multivariate.rs` 的 `mdiv` 用例 |
| FLD-R08 | 单变量带余除法：除以零多项式是定义域错误 `DivisionByZero`；否则 $a = q b + r$ 且 $\deg r \lt \deg b$，这两个条件唯一确定商与余式 | 正例： $(x^2) \div (x - 1)$ 得 $q = x + 1$、 $r = 1$；反例：除以零多项式报告 `DivisionByZero` | 各域单变量实现的 `div_rem`，F01/T02 收敛后的接口 | 规格 `Polynomials.divRem_spec`、`divRem_unique`、`divRem_zero`、`divRemOp_eq_error_iff`、`divRemOp_eq_ok_iff`；见证 `divRem_witness` | `tests/algebra/polynomials.rs` |
| FLD-R09 | 最大公因式是首一的； $\gcd(0, 0) = 0$、 $\gcd(p, 0)$ 是 $p$ 的首一形式；它整除两个输入且被每个公因式整除，这些条件唯一确定它 | 正例： $\gcd(x^2 - 1, x - 1) = x - 1$ | 各域的 `gcd` | 规格 `Polynomials.monicGcd_dvd_left`、`monicGcd_dvd_right`、`dvd_monicGcd`、`monicGcd_monic`、`monicGcd_zero_zero`、`monicGcd_zero_right`、`monicGcd_unique`、`isRelPrime_iff_monicGcd_eq_one`（整除、首一、零约定、唯一性、互素等价于 gcd 为 $1$）；见证 `monicGcd_witness` | `tests/algebra/polynomials.rs` 的 `gcd` 用例 |
| FLD-R10 | 有理函数的既约形式唯一：分子分母互素且分母规范化（单变量为首一，多元为环序下首项系数为 $1$）时，同一个分式只有一种表示；这些既约分式经 `IsLocalization.mk'` 解释，是分式域唯一且完备的规范表示 | 正例： $(x^2 - y^2)/(x - y)$ 约为 $x + y$；以 $x$ 为第一个变量， $x^2 + 2 y^3$ 在 `lex` 下已首一，在 `grlex` 下的首一形式是 $(1/2) x^2 + y^3$ | `RationalFunction`、多元受限有理函数 | 规格 `Polynomials.reduced_fraction_unique`（任意带规范化 GCD 的整环）、`reduced_rational_function_unique`（单变量）、`reduced_fraction_unique_of_norm`（显式规范化谓词）、`leadingCoeff_one_associated_eq`、`reduced_mv_fraction_unique`（多元）；分式域的规范表示 `ReducedFraction`、`reducedFractions`、`rationalFunctions`（`FractionRing K[X]`）、`mvRationalFunctions`（`FractionRing (MvPolynomial σ K)`，库的 $n$ 元环取 `σ = Fin n`） | `tests/algebra/rational_functions.rs`、`mcancel` 用例 |
| FLD-R11 | 同态：沿同态逐系数映射多项式；部分同态在定义域外的映射失败是结果状态 `notInDomain` 而不是错误，操作层的 `applyOp` 与 `mapPolyOp` 从不报告错误；在定义处保持零、一、加法与乘法，映射多项式保持加法与乘法；全同态映射每个多项式 | 正例：限制在整数上的模 $7$ 约化把 $-2$ 映为 $5$； $1/7$ 不在它的定义域内，映射 $x + 1/7$ 得结果状态 `notInDomain`。这个见证只是整数上的限制，不是对分母与 $7$ 互素的全部分数都有定义的完整约化 | F01/T05 的同态对象（待建） | 规格 `Polynomials.PartialHom.apply_none_iff`、`apply_zero`、`apply_one`、`apply_add`、`apply_mul`、`mapPoly_none_iff`、`mapPoly_eq_some_iff`、`mapPoly_add`、`mapPoly_mul`、`ofRingHom_mapPoly`、`applyOp_ne_error`、`applyOp_eq_notInDomain_iff`、`applyOp_eq_mapped_iff`、`mapPolyOp_ne_error`、`mapPolyOp_eq_notInDomain_iff`、`mapPolyOp_eq_mapped_iff`；见证 `intReductionSeven_inside`、`intReductionSeven_outside`、`intReductionSeven_mapPolyOp` | F01/T01 的性质测试 |
| FLD-R12 | 每个域运算对请求上下文的影响是一串计费，在第一次失败处停止；累计工作量不超过上限。成功时最终工作量是起始工作量加全部计费量；失败时是起始工作量加失败之前各次计费量：失败的那次计费不增加工作量，此前成功的计费不退还。具体计费量不在规格内。有理数结果的位数（分子绝对值与分母的 `Nat.size` 中的较大者）超过 `maxIntegerBits` 时报告 `ResourceLimit`，每个成功结果都在上限内；定义域错误先于大小检查；实现的保守增长预检可以对本可容纳的结果提前报告 `ResourceLimit` | 正例：`maxIntegerBits = 2` 时结果 $2$（2 位）可以返回；反例：`maxIntegerBits = 1` 时结果 $2$ 报告 `ResourceLimit`， $a/0$ 在任何上限下都报告 `DivisionByZero` | 全部入口 | 规格 `Fields.chargeMany_valid`、`chargeMany_limits`、`chargeMany_work_bounded`、`chargeMany_work`（继承 `Casxi.Spec.Context`）；大小界 `ratBits`、`checkBits`（使用 `Context.bits`）、`SizeChecked`、`SizeChecked.ok_within`、`SizeChecked.domain_first`、`SizeChecked.oversized`、`sizeChecked_bind`；见证 `sizeChecked_witness`、`sizeChecked_ratDivOp_zero` | 各功能的 `resources` 用例 |

活性与性能要求不适用：运算是有限的纯函数，时间上界不在证明范围内。

## 契约对应

casxi-cas 的 `docs/conventions/coefficient-fields.md` 是上述需求的英文契约正文，按需求列出对应章节如下（章节名为契约中的英文标题）。契约另有 Specification correspondence 一节，逐条列出契约条款对应的 Lean 定义与定理名，以及规格未覆盖的条款。本节建立对应关系，并对 FLD-R12 的措辞作一处澄清（见表后）；澄清与规格 `SizeChecked` 的陈述一致，不改变任何需求的含义，规格版本保持 1。

| 需求 ID | 契约章节 | 说明 |
| --- | --- | --- |
| FLD-R01 | Domains 及其 Rationals、Machine-word prime fields、Number fields、Univariate polynomials、Multivariate polynomials 小节；Specification correspondence | 各域的 Rust 类型、规范形、存储表示与 Lean 解释 |
| FLD-R02 | Errors（Error kinds、Error priorities）；各域小节的 Inverse and division；Shared univariate interface 的 Error kinds、Behaviour preservation 与 Differential tests；Current deviations | `FieldError` 与 `ErrorKind` 的对应及优先级。素域单变量多项式除以零多项式按本需求报告 `DivisionByZero`；现有 `finite::Field` 在这一 crate 私有、公开入口不可达的分支报告 `FactorizationFailure`，列为现状偏离，由私有域接口作为唯一预定的行为变化对齐：检查仍在任何计费之前，不计工作量，差分测试对这一输入要求新代码报告 `DivisionByZero`；因公开行为不变，API changes 不列此项。素域元素求逆仍是 `invariant` |
| FLD-R03 | Zero and unit conventions 的 Integer powers；Rationals 的 Powers | 零的负幂、 $0^0 = 1$ 与指数上限 |
| FLD-R04 | Zero tests and pivots | 三值判零、只在答案为 no 时选主元；主元次序、各域的计费与 unknown 的结果状态是契约的补充规则，不属于本需求 |
| FLD-R05 | Parent structures and equality；Error priorities 第 2、4 条 | 按定义数据判等；`Arc::ptr_eq` 快路径只改变计费，不改变结果与错误种类（工作量上限在较长路径上先耗尽的情形除外） |
| FLD-R06 | Multivariate polynomials 的 Orders；Parent structures and equality | 环的身份含变量表与单项式序；块消元序在契约中列为计划 |
| FLD-R07 | Multivariate polynomials 的 Ordered division；Error priorities 第 2 条 | 除子按列表顺序逐个先判环、再判零 |
| FLD-R08 | Univariate polynomials；Shared univariate interface；Current deviations | 三种存储表示共用的带余除法规则；素域除以零多项式的对齐见 FLD-R02 |
| FLD-R09 | Zero and unit conventions 的 GCD 与 Monic forms | 首一、零的约定与唯一性条件 |
| FLD-R10 | Rational functions；Zero and unit conventions 的 Fractions | 排除条件不属于分式域元素；排除条件的错误（单变量一律 `DivisionByZero`，多元除分母外为 `OutsideDomain`）是契约的补充规则 |
| FLD-R11 | Homomorphism graph（含 Function expressions 与 Parallel paths） | 契约另给出现有边与入口、交换义务、函数表达式作为终端目标时的值相等，以及部分映射的结果状态 |
| FLD-R12 | Accounting；Error priorities 第 1、3 条 | 计费序列与有理数结果的位数上限；“上限”的含义见下文澄清 |

**FLD-R12 的澄清**：反例“ $a/0$ 在任何上限下都报告 `DivisionByZero`”与设计说明中“不允许以资源错误代替定义域错误”针对的是结果大小检查：无论上下文状态与 `maxIntegerBits` 取何值，定义域错误都不会被结果大小检查产生的 `ResourceLimit` 取代。这正是 `SizeChecked.domain_first` 与 `sizeChecked_ratDivOp_zero` 的陈述；两者的文档注释写得更宽（“any resource error”“whatever the limits”），契约的 Specification correspondence 已记下这一差异。运算的计费（`chargeMany` 描述的计费序列）与输入复核可以排在定义域检查之前，所以工作量耗尽、取消、截止时间以及输入超出上限都可以先于定义域错误报告。例如有理数除法在判断除数之前计费 1，剩余工作量为零时 $a/0$ 报告 `ResourceLimit`。契约 Error priorities 第 1 条写明了这一次序及素域的例外（素域元素求逆与多项式除法在任何计费之前判零）。

契约中没有对应需求的部分如下；它们都不在 Lean 规格的范围内，作为 cas/0.5/F01 后续任务的约束，不进入本提案的义务：

- Algebraic numbers（实、复代数数作为矩阵标量，证书不唯一）与 Planned domains；
- 多项式的父结构身份：单变量的变量名、`PolynomialRing` 的变量表与单项式序及其构造检查；
- `FieldError` 到 `ErrorKind` 的对应表中规格未命名的部分、规格外的错误种类、错误消息与位置；
- 有理函数排除条件的错误（FLD-R10 说明所列）；
- Characteristic 规则（整数取 $n \cdot 1$、不除以整数、非常数多项式的导数可以为零）与有理数以外的整数幂；
- Accounting 中工作量与位数以外的规则：其他上限、计费先于增长及其单步超出界、输入复核、失败后输入不变、确定性与计费不依赖上限；
- 主元次序与计费、unknown 的结果状态、非域环中以单位为主元（FLD-R04 说明所列）；
- 同态图的具体边、无环与交换要求，以及函数表达式作为终端目标；
- Shared univariate interface 中带余除法规则以外的部分：接口、钩子、行为保持与差分测试、扩展 GCD 等共享算法；
- Property-testing obligations：这是测试义务，不是规格条款。

除 Property-testing obligations 外，这些部分都逐条列在契约的 Clauses the specification does not cover 中。

## 独立规格与设计

规格位于 casxi-cas 的 `verification/Casxi/Spec/Fields.lean`、`Monomials.lean` 与 `Polynomials.lean`，登记在 `verification/targets.json` 的 `specifications` 中，由每次门运行构建并审计（只允许 Lean 标准公理）。它们从功能文档与上表写出，不由实现反推。

- 数学语义：有理数是 Mathlib 的 $\mathbb{Q}$，机器字素域是 `ZMod p`（ $p$ 为素数的前提由构造方 `finite::Field::new` 的调用者保证，规格以 `Fact p.Prime` 陈述），数域是 `AdjoinRoot m`（ $m$ 首一不可约），多元环是 `MvPolynomial (Fin n) K`，单项式序是 Mathlib 的 `MonomialOrder`。规范表示以 `Canonical` 结构给出：表示类型、解释函数、规范谓词、唯一性与完备性。运算分两层：`Option` 层只说明运算在何处有定义；操作层返回 `Except FieldError`，给出库报告的错误种类（`divisionByZero`、`invariant`、`variableMismatch`、`resourceLimit`）及其优先级。
- 规范表示：`Fraction`（既约、正分母）经 `Rat.div_int_inj` 唯一；素域的最小代表经 `ZMod.val` 单射唯一（`primeField_unique`）；数域元素是 `%ₘ m` 的余式，经 `AdjoinRoot.mk_eq_mk` 与次数论证唯一。数域的嵌入是一个复数根，作为域数据的一部分参与相容性；带域标记的值（`NumberField.Tagged`）的二元运算先判相容性。多项式的存储表示就是 Mathlib 自身的表示：单变量稀疏系数表是 `ℕ →₀ K`（`sparsePoly`，经 `Polynomial.ofFinsupp`），多元的 `BTreeMap<Monomial, Rational>` 是 `MvPolynomial` 的 `(σ →₀ ℕ) →₀ K`（`sparseMvPoly`）；机器字素域的稠密系数表解释为 $\sum C(l[i]) X^i$，各项小于 $p$ 且末项非零时唯一（`densePrime`）。见证域 `sqrtTwo` 是文档中的 `field(x^2-2,1)`： $X^2 - 2$ 没有有理根，因而不可约（`irreducible_X_sq_sub_two`）， $a \cdot a$ 约为常数 $2$， $a$ 的逆约为 $(1/2) a$；`sqrtTwoNeg` 取另一个根。
- 单项式序：`lex` 与 `grlex` 直接取 Mathlib 的 `MonomialOrder.lex` 与 `degLex`；`grevlex` 由本规格构造（先比总次数，再在最后一个不同指数处以较小者为大），并证明它是严格全序、良基（同总次数的单项式只有有限个）、与加法相容；块消元序由两个单项式序的字典积构造，为此补了 `α ×ₗ β` 的有序可消加法幺半群实例（限定在 `Casxi.Spec.Monomials` 作用域内）；`blockFin` 经 `transport` 沿 `finSumFinEquiv` 把块序搬到环的变量 `Fin (k + l)` 上，`blockFin_lt_iff` 与 `blockFin_eliminates` 给出比较规则与消元性质。这些序都是 `MonomialOrder`，因而继承 Mathlib 的首项、首系数与除法定理。有序除法的契约 `DivideContract` 用命名谓词 `IsOrderedDivision` 表达三个条件，并分别规定零除子与空除子列表的结果。
- 单变量运算以 `K[X]` 的欧几里得结构为语义：`divRem` 返回 `a / b` 与 `a % b`，并证明满足 $a = q b + r$、 $\deg r \lt \deg b$ 的任何结果都等于它，操作层 `divRemOp` 对零除数报告 `DivisionByZero`；`monicGcd` 是 Mathlib 的规范化 `gcd`，证明整除性、首一性与唯一性。
- 分式域：既约分式的唯一性先在任意带规范化 GCD 的整环上证明（`reduced_fraction_unique`）。多元环在固定的 Mathlib 中没有 `NormalizedGCDMonoid` 实例，而且类型类的规范化也表达不了“在环序下首一”： $x^2 + 2 y^3$ 在 `lex` 下首一，在 `grlex` 下的首一形式却是 $(1/2) x^2 + y^3$。因此另证以显式规范化谓词为参数的 `reduced_fraction_unique_of_norm`，并以 `m.leadingCoeff d = 1` 实例化（单位是非零常数，`leadingCoeff_one_associated_eq`）。分式域 `FractionRing R` 的规范表示 `reducedFractions` 是（分子，非零且规范化的分母，互素），经 `IsLocalization.mk'` 解释：存在性取自 `IsFractionRing.exists_reduced_fraction`（需要唯一分解；`MvPolynomial σ K` 的实例对任意 `σ` 存在），再乘以单位 `C (lc d)⁻¹`；唯一性经 `IsLocalization.mk'_eq_iff_eq` 与单射性归结到显式规范化定理。`rationalFunctions`（首一）与 `mvRationalFunctions`（环序下首项系数为 $1$）是两个实例；多元受限有理函数保留的排除点不属于分式域元素。
- 同态：`PartialHom` 是从 $K$ 的子环出发的环同态；`apply` 在定义域外为 `none`；`mapPoly` 当且仅当每个系数在定义域内时有定义，并保持加法与乘法；全同态是定义域为整个域的特例。操作层把映射失败表示为成功结果中的 `MapResult.notInDomain`，`applyOp` 与 `mapPolyOp` 从不报告错误。见证 `intReductionSeven` 是模 $7$ 约化在整数上的限制（定义域为 $\mathbb{Z}$ 在 $\mathbb{Q}$ 中的像）；完整的约化定义在分母与 $7$ 互素的分数上，不在本规格的见证范围内。
- 记账：`chargeMany` 把一次运算的上下文影响表示为一串计费，继承 `Casxi.Spec.Context` 的不变量与上限性质；`chargeMany_work` 精确给出最终工作量。有理数结果的大小由 `ratBits`（`Nat.size`）与 `Context.bits` 检查；`SizeChecked` 允许实现的保守预检提前报告 `ResourceLimit`，但不允许返回超限结果，也不允许以资源错误代替定义域错误。
- 可证明设计与提取风险：泛型域接口在生成定义中的形态由 cas/0.5/V02/T01 的提取试验确定，优先对"满足域公理的任意接口实例"证明一次；`BTreeMap<Monomial, _>` 的模型以 `Monomials.total` 与 `antisymm` 为前提，这两条已在规格中证明而不是假设；`Arc::ptr_eq` 快路径按 `compatibleUnder_eq` 处理；`u64` 中间量与 `as u32` 截断已由试点目标 prime-field 的精化定理覆盖，规格中的 `wordModulus_mul_lt` 说明两个小于字模数的代表之积小于 $2^{64}$。

## 依赖、变更和证明方案

- 影响闭包：`src/number.rs`（有理数路径）、`src/algebra/polynomial.rs` 及其子模块、`src/algebra/rational_function.rs`、`src/algebra/number_field.rs` 及其子模块、`src/algebra/factorization/finite.rs`、`src/algebra/multivariate.rs` 及其子模块；F01/T02 之后以私有域接口为提取根。
- 证明目标：cas/0.5/V02/T01 按 F01/T02 的接口新增目标 `coefficient-fields`（域运算与判零的精化）、`monomial-orders`（`Monomial::cmp` 实现 `lex`、`grlex`、`grevlex` 与块序）、`univariate-arithmetic`（带余除法与 GCD 骨架）；义务按 FLD-R01–R12 登记；变异负例至少包括：`grevlex` 决胜方向反转、`grlex` 不比总次数、带余除法不检查除数为零、GCD 不首一化、数域相容性去掉嵌入比较、数域除法先判零除数再判相容性、部分同态在定义域外返回零或报告错误、有序除法忽略未使用的零除子、返回超出 `maxIntegerBits` 的有理数结果。
- 遗留依赖：`num-bigint` 与 `num-rational` 的模型（已登记）；`Polynomial::factor` 与 `ComplexAlgebraic::mathematically_equals`（数域构造与相容性调用的遗留代码）在被证明前列为未闭合依赖。
- 规格或定理陈述的改变按规范做语义审查；删除义务、缩小输入域、新增前提或扩大可信边界作为范围变更独立评审。

## 验收与修复规则

- 规格审查与实现审查分开记录；规格先于 cas/0.5/F01/T02 的实现评审。
- 功能验收沿用 cas/0.5/F01/T09；形式化验收要求上述目标进入 required 门并取得收据，变异负例全部被拒绝，公理审计只含标准公理、登记的无约束声明与经审查的可信项。
- 证明揭示实现违反本提案时修复生产代码并保留回归；工具问题修工具，不弱化规格。本地门、干净主机与 CI 分别记录。

## 实施结果引用

本提案不是预先填写的 PASS。规格、实现、证明与门控的实际结果只在 [0.5 阶段状态](../../progress/projects/cas-0.5.md) 及其执行记录中维护。
