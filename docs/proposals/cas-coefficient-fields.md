# CAS-FIELD-001：系数域、单项式序与同态的规格

- 稳定提案 ID / 规格版本：`CAS-FIELD-001` / 4；修改语义时递增版本并描述差异。版本 4（2026-10-28 至 2026-10-29）由 cas/0.5/V02/T04 写出，在实现之前规定后续系数域：整数作为系数环、剩余类环、素域的有限扩域、系数域上的分式域、数域的公共扩域与微分域塔（FLD-R14–R20，FLD-R01–R13 的文字不变），规格是四个新的 Lean 模块，已登记的模块逐字节不变；七项决定按默认编写，待负责人回答；尚待独立规格审查，见 [版本 4 的差异](#版本-4-的差异)。版本 3（2026-10-22）只改素域上的带余除法：被除式或除式的系数超过 $2^{32}$ 个、次数不再是 `u32` 时，陈述的检查可以拒绝每个值（机器字区域 `Polynomials.PrimeDivWords`，与多元 GCD 和代数数的机器字区域写法相同），不给义务加缩小输入域的前提；库在这一区域还会 panic、返回错误的值或反复做步骤直到计费失败，须补上长度检查，见 [版本 3 的差异](#版本-3-的差异)；首轮独立审查（2026-10-23）的两种视角都附修改意见接受，没有阻塞意见；修订后的确定提交（casxi-cas `61fd8c9`）经修改复核（2026-10-25）接受，经变基与拣选进入合并分支 `verify/foundation-six`（基于 `main@ebb18df`，其中为 `e63715c`），经 [PR #60](https://github.com/erthoaers/casxi-cas/pull/60) 合并（`bac5410`），见 [版本 3 的审查](#版本-3-的审查)。版本 2（2026-10-18 至 2026-10-19，共四轮修订）回应版本 1 的独立再审（不接受，见 [规格再审](../../progress/history/cas/2026-10-18-component-spec-rereview.md)）：域运算在请求上下文下陈述并有成功义务；大小检查由陈述的度量构成（操作数、文档计算所形成的每个值的估计与结果，包括库检查的存储与变量名，对 `maxIntegerBits` 与尺寸上限的记录 `Fields.SizeLimits` 比较），只在其中之一超过上限、或计算的机器字界不成立时才可以报告 `ResourceLimit`，在不低于全部度量的上限下值必须返回；库所做的每个检查都有陈述的度量，没有操作数闭式的量以由操作数的度量算出的粗而可靠的界陈述，粗界与库的阈值见 [粗界与库阈值](#粗界与库阈值)；计费不依赖上限，计费量不受规格约束；有序除法改为文档算法的确定函数，并证明结果依赖除子次序；新增代数数（FLD-R13），运算的证书在任何状态与上限之前固定，`compare` 与 `mathematically_equals` 有成功义务；部分同态由域推广到交换环；补上多元首一 GCD、各 GCD 与数域上多项式的带余除法在请求上下文下的检查、各精确域判零的精确性、规范形的唯一与完备定理以及 FLD-R06、FLD-R10 的见证；删去 FLD-R01、FLD-R04、FLD-R11、FLD-R12 与设计说明中多于陈述的文字。版本 2 的首次独立再审（同日）不接受：有理数以外的大小检查是自由参数，代数数的证书在每个状态中另选；按其意见所做的第二轮修订见 [首次再审之后的修订](#首次再审之后的修订)。第二次独立再审（同日）也不接受：代数数与数域除法的义务强制了库不给出的结果；负责人决定按方案 (a) 为库检查的每个中间量陈述度量（容许粗而可靠的界，在差异表中列出），并且不作范围变更（`compare` 与 `mathematically_equals` 有请求上下文下的成功义务，消元次数精确）；第三轮修订见 [第二次再审之后的修订](#第二次再审之后的修订)。第三次独立再审（2026-10-19）附次要意见接受：负责人接受并记明高于默认上限的粗阈值（文档的例子与无理部分上的复运算），其余次要意见与细项由第四轮修订处理（分别构造的数域的义务 `Polynomials.SeparateImplements`、映射对象与 `from_rational` 的陈述检查、无理部分上的复运算的见证），见 [第三次再审之后的修订](#第三次再审之后的修订)。逐项的新旧含义、新增义务与删去的说法见 [版本 2 的差异](#版本-2-的差异)。版本 1 是首版及首次独立审查后的修订（[地基组件的规格](../../progress/history/cas/2026-10-14-component-specs.md)）。其他系数域上的多项式环与最小整数矩阵类型的运算仍是计划中的域，由本提案的后续版本规定。
- 责任仓库 / 支持配置：casxi-cas；64 位主机；机器字素域的模数小于 $2^{32}$。
- 对应 CAP / 功能任务 / 证明任务：功能 `cas.core.exact-arithmetic`、`cas.algebra.polynomials`、`cas.algebra.rational-functions`、`cas.algebra.number-fields`、`cas.algebra.multivariate`、`cas.algebra.real-algebraic`、`cas.algebra.complex-algebraic`、`cas.algebra.factorization` 的机器字素域与 `cas.linear-algebra.matrix-domains` 的映射对象 `Narrowing`、`RationalValues`，版本 4 另有 `cas.algebra.integers`（整数与剩余类环）（不单独对应 CAP）；功能任务 cas/0.5/F01/T00–T09；证明任务 cas/0.5/V02/T00–T03 与 cas/0.5/V02/T05（代数数的提取与精化）；版本 4 由 cas/0.5/V02/T04 写出，经独立规格审查后是 cas/0.5/F01/T06–T08 与 cas/0.5/V02/T03 的验收依赖。
- 提案工作状态：IN PROGRESS（版本 4 的规格已写出并登记（casxi-cas `verify/field-spec-v4` 的 `34b7644`，未推送、未合并），四个新模块以警告为错误构建，公理审计只含标准公理，`prime-field` 与 `monomial-orders` 的门运行为 TARGET_VERIFIED，类 (i) 见证已在库上按陈述上限运行；尚待需求视角与 Lean 严格性视角的独立规格审查及其复核，七项决定待负责人回答，见 [版本 4 的差异](#版本-4-的差异)；版本 3 的规格经首轮独立审查的两种视角附修改意见接受，范围变更的语义差异与理由由这两名审查者逐项核对；修订后的确定提交 casxi-cas `61fd8c9` 经修改复核接受，经变基与拣选进入合并分支 `verify/foundation-six`（基于 `main@ebb18df`，其中为 `e63715c`），经 [PR #60](https://github.com/erthoaers/casxi-cas/pull/60) 合并（`bac5410`），见 [版本 3 的审查](#版本-3-的审查) 与 [第六批记录](../../progress/history/cas/2026-10-25-hypergeometric-spec-charge-laws-field-extraction-and-call-arguments.md#素域除法的机器字区域)；`begin_division` 的长度守卫与 `PrimeDivRemImplements` 的精化由 cas/0.5/V02/T02 一同落地，随第七批的合并列车经 [PR #67](https://github.com/erthoaers/casxi-cas/pull/67) 合并（`c80f526`，[第七批记录](../../progress/history/cas/2026-10-27-wave-seven.md#线-1素域带余除法的请求上下文精化与长度守卫)）；版本 1 的规格经 2026-10-18 的独立再审不接受；版本 2 的首次与第二次独立再审都不接受，第三次独立再审附次要意见接受 casxi-cas `8d1941a` 与本提案当时的文本，第四轮修订（casxi-cas `5d17630`）处理了它的全部次要意见与细项，须经修改复核，见 [再审与复核](#再审与复核) 与 [版本 2 的修订记录](../../progress/history/cas/2026-10-18-field-spec-v2-revision.md)；私有域接口、同态框架与分式域的实现属于 cas/0.5/F01，精化证明属于 cas/0.5/V02/T01–T03 与 cas/0.5/V02/T05）；证明与功能验收状态只维护在 [0.5 阶段状态](../../progress/projects/cas-0.5.md)。
- 需求依据 / 相关接口 / 既有行为：casxi-cas 的系数域契约 `docs/conventions/coefficient-fields.md`（cas/0.5/F01/T00 的契约正文，各需求对应的契约章节见 [契约对应](#契约对应)）；casxi-cas 功能文档 `docs/features/core/exact-arithmetic.md`、`docs/features/algebra/polynomials.md`、`docs/features/algebra/rational-functions.md`、`docs/features/algebra/number-fields.md`、`docs/features/algebra/multivariate.md`、`docs/features/algebra/real-algebraic.md`、`docs/features/algebra/complex-algebraic.md` 记录的既有语义；现有三份单变量实现（有理数、数域、机器字素域）、多元环 `src/algebra/multivariate.rs` 的 `Monomial` 比较与有序除法、`src/algebra/real_algebraic.rs` 与 `src/algebra/complex_algebraic.rs` 的代数数；[0.5 阶段计划](../../plans/cas-0.5.md#cas05f01-系数域抽象) 对 cas/0.5/F01 的要求；[ADR-0010](../decisions/0010-cas-foundations-and-formal-verification.md)。
- 流程依据：[CAS 证明驱动开发规范](../governance/cas-proof-development.md) 与 [CAS 形式化验证契约](../architecture/cas-formal-verification.md)；证明工程与固定工具见 casxi-cas 的 `docs/formal-verification.md`。

## 用户可观察的需求

Lean 名称相对于 `Casxi.Spec` 书写：前缀 `Fields.`、`Monomials.`、`Polynomials.` 与 `AlgebraicNumbers.` 分别指四个规格模块；同一列举中紧随其后、属于同一模块的名称省略模块前缀，写作相对于该模块的名称（如 `Fields.ChargedOutcome.ok` 之后的 `ChargedOutcome.domain_first`）。

| 需求 ID | 可观察行为和判断标准 | 正例 / 反例 | 真实执行入口 | 证明义务 / required target | 运行验证 |
| --- | --- | --- | --- | --- | --- |
| FLD-R01 | 每个系数域的值有唯一的规范表示：有理数是整数分子与正分母的既约分数（零为 $0/1$）；机器字素域元素是小于模数的最小非负代表；数域元素是次数低于最小多项式次数的多项式。两个规范表示相等当且仅当它们表示同一个数学对象，且每个元素都有规范表示。多项式的存储表示同样规范：单变量的稀疏系数表、多元的 `BTreeMap<Monomial, Rational>` 与机器字素域的稠密系数表（各项小于模数、末项非零，零多项式为空表）各自唯一地表示一个多项式，且每个多项式都有这样的表示。`BTreeMap` 形式的唯一性依赖它的条目不变式：没有零值，零多项式为空表；键按次数（单变量）或环的单项式序（多元）排序，非零多项式的最后一个键是其解释的首单项式，值为首项系数；`Monomial` 键有 $n$ 个指数（ $n$ 为环的变量数），缓存的总次数等于指数之和，序标签为环的序 | 正例： $2/4$ 存为分子 $1$、分母 $2$，与 $1/2$ 是同一分数；反例：同一数域中两个不同的既约多项式表示不同元素 | `Rational`（`num-rational` 的规范构造）、`finite::Field` 的 `u32` 值、`FieldElement`；`Polynomial` 的 `BTreeMap<u32, Rational>`、`MultiPolynomial` 的项表、`finite.rs` 的 `Vec<u32>` | 规格 `Fields.Fraction.interpret_injective`、`rationals_unique`、`rationals_complete`（`Fields.rationals`）、`Fields.primeField_unique`、`primeField_complete`（`Fields.primeField`）、`Fields.NumberField.Element.interpret_injective`、`NumberField.canonical_unique`、`NumberField.canonical_complete`（`Fields.NumberField.canonical`），解释分别进入 $\mathbb{Q}$、`ZMod p`、`AdjoinRoot m`；稠密表示 `Polynomials.densePrime`（`denseInterpret_coeff`、`dense_ext`、`densePrime_unique`、`densePrime_complete`）；见证 `Fields.fraction_witness`、`fraction_reduction_witness`。`BTreeMap` 形式：`Polynomials.sparsePoly` 与 `sparseMvPoly` 把存储映射等同于 Mathlib 的有限支撑函数，每个映射都算规范，规格不陈述条目不变式；`Polynomials.sparseMvPoly_leading` 只给出 Mathlib 一侧（非零多项式的 $\deg_m$ 是一个键，其余键都不超过它，它的值是首项系数）。条目不变式是 cas/0.5/V02/T02 精化的表示不变式，由精化的抽象建立，列为规格未覆盖（见 [契约对应](#契约对应) 后的“存储条目”）；精化定理由 cas/0.5/V02/T02 登记，目标划分见 [依赖、变更和证明方案](#依赖变更和证明方案) | `tests/core/exact_arithmetic.rs`、`tests/algebra/number_fields.rs` |
| FLD-R02 | 除法与求逆：除数或被求逆的元素为零是定义域错误，否则结果是域中的商或逆，与原值相乘得 $1$。操作层以 `FieldError` 给出错误种类：有理数的除法、求逆与零的负幂，数域的除法与求逆，单变量 `div_rem` 除以零多项式，以及代数数的倒数、商与零的负幂报告 `DivisionByZero`；素域的求逆与除以零是内部不变量错误（`invariant`）。优先级：数域运算先判相容性（`VariableMismatch`），再判零除数；定义域错误先于结果大小检查（`ResourceLimit`）。在请求上下文下，运算的计费与输入复核可以先于定义域错误（见 FLD-R12）；复代数数的倒数与商在判零之前计算除数的范数，零除数的范数是与操作数一起复核的精确度量，它超过上限时可以先报告 `ResourceLimit`，非零除数的范数只作为估计中的界，不禁止返回值；素域例外，并且是实现的义务：元素求逆与多项式带余除法在任何计费与检查之前判零，零操作数与零除数不计费，所以零的逆在任何状态下都是 `invariant`，除以零多项式在任何状态下都是 `DivisionByZero`，包括没有剩余工作量、已观察到取消或已过截止时间的状态，且状态不变 | 正例： $\mathbb F_7$ 中 $3$ 的逆是 $5$、 $1/3 = 5$， $\mathbb{Q}(\sqrt{2})$ 中 $1/a = (1/2) a$，默认尺寸上限下 $1/(1 + a) = a - 1$ 自 $5$ 位起必须返回（库自 $4$ 位）； $\sqrt{2}/0$ 自 $2$ 位、 $9$ 个节点、 $39$ 字节与 $1$ 个输入字节（指数、次数与项数不低于操作数）起恰为 `DivisionByZero`， $1/(0 + 0i)$ 与 $i/(0 + 0i)$ 自 $2$ 位且重数上限为 $2$ 起恰为 `DivisionByZero`，在 $1$ 位或重数上限为 $1$ 时可以是 `ResourceLimit`，三者都与库相同；反例： $0$ 的逆是错误，素域中 $3/0$ 是不变量错误；没有剩余工作量时 $\mathbb F_7$ 中 $0$ 的逆仍是 `invariant`；先计费一单位再判零的实现这时报告计费失败，不满足义务 | 各域的 `divide`、`inverse`；单变量 `div_rem`；`RealAlgebraic` 与 `ComplexAlgebraic` 的 `reciprocal`、`divide` 与 `pow` | 规格 `Fields.ratDiv_zero`、`ratDivOp_eq_error_iff`、`ratDivOp_eq_ok_iff`、`ratInvOp_eq_error_iff`、`ratInvOp_mul`、`ratInvOp_eq_div`、`primeInverse_zero`、`primeInverse_mul`、`primeInverseOp_eq_error_iff`、`primeDiv_mul`、`primeDivOp_eq_error_iff`、`NumberField.inverse_zero`、`NumberField.inverse_of_ne_zero`、`NumberField.div_mul`、`NumberField.inverseOp_eq_error_iff`、`NumberField.divOp_eq_error_iff`、`NumberField.Tagged.div_mismatch_first`、`ChargedOutcome.domain_first`、`Polynomials.divRemOp_eq_error_iff`；素域例外的义务 `Fields.PrimeInverseImplements`（推论 `Fields.PrimeInverseImplements.zero`；可满足性 `Fields.primeInverseImplements_witness`；`Fields.primeInverseImplements_excludes_charge_first` 排除先计费一单位的实现）与 `Polynomials.PrimeDivRemImplements`（`Polynomials.primeDivRemCheck_zero`：零除数没有检查；推论 `Polynomials.PrimeDivRemImplements.zero_divisor`；可满足性 `Polynomials.primeDivRemImplements_witness`）；没有计费的路径的性质 `Fields.ChargedOutcome.uncharged`、`primeInverseOp_zero_uncharged`、`Polynomials.divRemOutcome_zero_uncharged`（前提是检查不以操作数超过上限拒绝）；见证 `Fields.primeInverse_witness`、`primeDivOp_witness`、`sqrtTwo_inverse_generator`、`primeInverse_zero_uncharged_witness`、`Polynomials.divRemOutcome_prime_zero_witness`；数域除法的陈述检查 `Polynomials.taggedDivCheck`（扩展 Euclid 求逆的每一步，见 FLD-R05），见证 `Polynomials.sqrtTwo_div_stated_witness`、`sqrtTwo_div_check_rejects`；代数数 `AlgebraicNumbers.invOp_eq_error_iff`、`divOp_eq_error_iff`、`powOp_eq_error_iff`，零除数的范数 `AlgebraicNumbers.ComplexCert.zeroPre`，见证 `AlgebraicNumbers.sqrtTwo_divide_zero_must_fail`、`complexZero_reciprocal_must_fail`、`iCert_divide_zero_must_fail` | 各功能的 `examples` 与 `boundaries` |
| FLD-R03 | 整数幂： $a^0 = 1$ 对所有 $a$ 成立，包括 $0^0 = 1$；零的任何负幂是定义域错误 `DivisionByZero`。在请求上下文下，指数的绝对值超过指数上限（`max_exponent`，由精化绑定到 `Fields.SizeLimits.maxExponent`）是输入复核：这时不返回值，可以在求逆之前报告 `ResourceLimit`；结果大小以陈述的估计 $\lvert n \rvert \cdot \mathit{bits}(a) + 1$ 检查，指数与估计都不超过上限且计费成功时，结果恰为操作层的结果，值必须返回；这一估计是上界：库按二进制乘方逐步预检，自 $9$ 位返回 $(2/3)^{-5}$，实代数数的有理底的幂用库预检的精确闭式，在 $9$ 位强制返回（FLD-R13） | 正例： $(2/3)^{-5} = 243/32$、 $0^0 = 1$；默认指数上限 $4096$ 下，`maxIntegerBits` 不小于 $11$（估计 $5 \cdot 2 + 1$）且计费成功时 $(2/3)^{-5}$ 只能返回 $243/32$；`maxIntegerBits = 10` 时估计超过上限，结果（ $8$ 位）与 `ResourceLimit` 都被接受；指数上限为 $5000$ 且计费成功时 $0^{-5000}$ 恰为 `DivisionByZero`；反例： $0^{-1}$、 $0^{-5}$ 错误；默认指数上限 $4096$ 下 $0^{-5000}$ 可以在任何计费之前报告输入复核的 `ResourceLimit`，库如此报告；同一上限下 $2^{5000}$ 在任何位数上限下都不返回值 | `evaluate` 的幂运算 | 规格 `Fields.ratPow_zero_zero`、`ratPow_zero_neg`、`ratPow_zero_of_neg`、`ratPow_of_ne_zero`、`ratPowOp_eq_error_iff`、`ratPowOp_eq_ok_iff`；请求上下文下 `Fields.ratPowEstimate`、`ratPowCheck`（指数上限是检查的参数，`Casxi.Spec.Context.Limits` 没有 `max_exponent`，精化把它绑定到 `SizeLimits.maxExponent`）、`ratBits_pow_le`、`ratPowCheck_not_rejects`、`ratPow_outcome_of_within`；平方步骤的检查只在该估计之上拒绝，是精化的义务；见证 `Fields.fraction_witness`、`ratPow_two_thirds`、`ratPow_returned_witness`、`ratPow_exponent_limit_witness`、`ratPow_estimate_witness`、`ratPow_large_exponent_not_returned`；实代数数的有理幂 `AlgebraicNumbers.ratPowSteps`、`ratPowPreflight` 与见证 `AlgebraicNumbers.ratPow_two_thirds_must_return`（ $9$ 位，与库相同）；估计的上界见 [粗界与库阈值](#粗界与库阈值) | `tests/core/exact_arithmetic.rs` ex2 |
| FLD-R04 | 判零返回三值：`yes` 表示零，`no` 表示非零，`unknown` 不携带信息。精确域（有理数、机器字素域、数域、实与复代数数）的判零是精确的：答案等于对“元素为零”的判定，从不是 `unknown`。答案为 `no` 的元素非零；主元的选取规则（只以答案为 `no` 的元素为主元、主元次序）不属于本需求 | 正例：有理数、素域、数域与代数数的判零总是 `yes` 或 `no`；有理数 $0$ 的判零为 `yes`， $\sqrt{2}$ 与 $1/2$ 为 `no`；复代数数 $0$ 为 `yes`， $i$ 为 `no` | 各域的 `is_zero`；`ZeroTests` 的 `zero_test`（有理数与复代数数） | 规格 `Fields.Tri.Sound`、`Tri.ofDecide_sound`、`Tri.ofDecide_ne_unknown`、`Tri.pivot_ne_zero`、`ratIsZero_sound`、`ratIsZero_exact`、`ratIsZero_ne_unknown`、`primeIsZero_sound`、`primeIsZero_exact`、`primeIsZero_ne_unknown`、`NumberField.isZero_sound`、`NumberField.isZero_exact`、`NumberField.isZero_ne_unknown`、`NumberField.Element.interpret_eq_zero_iff`；代数数 `AlgebraicNumbers.RealCert.isZero_iff`、`ComplexCert.isZero_iff`、`ComplexCert.zeroTest_eq_ofDecide`、`ComplexCert.zeroTest_sound`、`ComplexCert.zeroTest_ne_unknown`；见证 `AlgebraicNumbers.realIsZero_witness`、`complexZeroTest_witness`；代数数的判零在请求上下文下满足 `Fields.Implements`，检查只复核操作数（`AlgebraicNumbers.testCheck`、`testCheck_not_rejects`、`RealCert.isZero_of_implements`、`ComplexCert.zeroTest_of_implements`）：返回的答案精确，上限覆盖操作数且有工作量、没有截止时间与取消时必须回答。精化的义务是实现的判零等于这些精确判零，而不只是可靠 | 消元功能的 `properties` |
| FLD-R05 | 数域的相容性：两个值只在最小多项式相同且嵌入数学相等时可以运算，否则加、减、乘、除都报告 `VariableMismatch`，且只在不相容时报告；不相容先于除数为零。域的其余数据都是证明，所以相容等价于两个域相等。同构但多项式不同或根不同的域不被等同。实现可先比较共享句柄，比较为真时跳过多项式与嵌入的比较，结果不依赖这次比较。在请求上下文下仍先报不相容、再报零除数，只有计费失败或操作数的复核可以在其前；检查度量两个操作数及其连同所在域（最小多项式与所存嵌入证书）的存储、和的合并、按行计算的乘积及其模最小多项式的约化、库把乘积重绑定到生成元时检查的未约化乘积的存储、商所用的逆元（文档扩展 Euclid 算法的每一步及其存储、左余因子的约化与逆元的存储），以及结果及其存储；两个操作数属于分别构造的域时，另在定义域检验之前按 `ComplexAlgebraic::mathematically_equals` 度量两个嵌入的比较：两个所存嵌入证书一起的存储是与操作数一同复核的精确度量，比较的估计是界，可以拒绝每个结果但不禁止返回值；这一义务对两个域可能存储的每对有效嵌入证书成立，各运算的估计与定义域结果在 Lean 中固定 | 正例：同一句柄的两个值相容；默认尺寸上限下，`maxIntegerBits` 不小于 $5$（陈述估计的位数）、计费成功且没有截止时间与取消时，每个实现都把 $\mathbb{Q}(\sqrt{2})$ 生成元的平方返回为常数 $2$，`maxIntegerBits = 1` 时不返回值；同样的条件下 $1/(1 + a) = a - 1$ 自 $5$ 位起必须返回，不超过 $4$ 位时检查可以拒绝（库自 $4$ 位返回）； $(2^{40} + 2^{40} a)^2$ 在 `max_symbolic_bytes` 不小于 $296$（未约化平方的存储）且 `maxIntegerBits` 不小于 $165$ 时必须返回，不超过 $295$ 字节时检查可以拒绝每个结果，库在 $295$ 字节报告 `ResourceLimit`、自 $296$ 字节起返回（跳过这一检查的实现在 $277$ 至 $295$ 字节返回平方而仍满足义务，见 [规格不能检出的变异](#规格不能检出的变异)）；两个分别构造的 `field(x^2-2,1)` 中生成元之积与和在默认代数数上限下自 $993$ 位起必须返回常数 $2$ 与 $2a$（库都自 $5$ 位）；反例： $x^2 - 2$ 取根 $\sqrt{2}$ 与 $-\sqrt{2}$ 的两个域不相容，两者的生成元相乘报告 `VariableMismatch` | `NumberField::compatible`（`Arc::ptr_eq` 快路径）；`FieldElement` 的加减乘除（乘积与商经 `NumberField::element` 重绑定到生成元） | 规格 `Fields.NumberField.Compatible`（等价关系 `NumberField.Compatible.refl`、`NumberField.Compatible.symm`、`NumberField.Compatible.trans`）、`NumberField.compatible_iff_eq`、`NumberField.compatibleUnder_eq`、`NumberField.Tagged.add_eq_error_iff`、`NumberField.Tagged.sub_eq_error_iff`、`NumberField.Tagged.mul_eq_error_iff`、`NumberField.Tagged.div_eq_error_iff`、`NumberField.Tagged.div_eq_mismatch_iff`、`NumberField.Tagged.div_mismatch_first`；请求上下文下 `NumberField.Tagged.add_charged_error`、`NumberField.Tagged.sub_charged_error`、`NumberField.Tagged.mul_charged_error`、`NumberField.Tagged.div_charged_error`、`NumberField.Tagged.charged_mismatch_first`、`NumberField.Tagged.mul_charged_same`（这些定理对每个检查成立）；陈述的检查 `Polynomials.taggedSize`、`lowPart`、`productRows`、`ratProductEstimate`、`fieldMulEstimate`、`fieldInverse`、扩展 Euclid 算法 `EuclidStep`、`euclidSteps`、`euclidEnd`、`EuclidStep.after` 及其度量 `ratCofactorSize`、`ratEuclidStepSize`、`bezoutLeft`、`ratBezoutEstimate`、`fieldInverseEstimate`，存储 `fieldStorage`、`taggedStorage`，估计 `taggedSumEstimate`、`taggedMulEstimate`、`taggedDivEstimate`，检查 `taggedSumCheck`、`taggedMulCheck`、`taggedDivCheck`（`taggedSumCheck_add_not_rejects`、`taggedSumCheck_sub_not_rejects`、`taggedMulCheck_not_rejects`、`taggedDivCheck_not_rejects`；`euclidSteps_step`、`euclidSteps_stop`、`euclidEnd_step`、`euclidEnd_stop` 与 Bezout 不变量 `euclidEnd_bezout`），分别构造的域的检查 `taggedSeparateCheck`（`taggedSeparateCheck_inputsAbove`、`taggedSeparateCheck_not_rejects`，由 `Fields.SizeCheck.before` 构成）与义务 `SeparateImplements`（运算 `TaggedOp`，定义域结果 `TaggedOp.apply`，估计 `TaggedOp.estimate`：和与差为 `taggedSumEstimate`，积为 `taggedMulEstimate`，商为 `taggedDivEstimate`；对两个域满足 `AlgebraicNumbers.NumberFieldEmbedding.StoredEmbedding` 的每对所存证书成立；可满足性 `separateImplements_satisfiable`）；所存嵌入证书的度量 `emb` 是检查的参数，`AlgebraicNumbers.sqrtTwo_embedding_size` 给出库所存 `root(x^2 - 2, (1, 2))` 的度量，分别构造的域的两个所存证书不是参数，由 `SeparateImplements` 全称量化；见证 `Fields.sqrtTwo_not_compatible`、`sqrtTwo_mismatch`、`sqrtTwo_mismatch_charged`、`sqrtTwo_square_charged`、`Polynomials.productRows_X_witness`、`sqrtTwo_square_steps_witness`、`fieldMulEstimate_sqrtTwo_witness`、`sqrtTwo_square_stated_witness`、`sqrtTwo_bezout_steps_witness`、`sqrtTwo_bezout_end_witness`、`sqrtTwo_div_witness`、`sqrtTwo_div_estimate_witness`、`sqrtTwo_div_stated_witness`、`sqrtTwo_div_check_rejects`、`sqrtTwo_unreduced_storage_witness`、`sqrtTwo_separate_square_witness`、`sqrtTwo_separate_sum_witness`；计费差异由精化定理容许 | `tests/algebra/number_fields.rs` 的相容性用例 |
| FLD-R06 | 单项式序：`lex` 从第一个变量比较；`grlex` 与 `grevlex` 先比总次数，`grlex` 以 `lex` 决胜，`grevlex` 在最后一个不同的指数处以较小者为大；块消元序先比第一块变量，第一块相同时由第二块决定，环的变量 `Fin (k + l)` 上的块序以前 $k$ 个变量为第一块。消元性质：含第一块变量的单项式大于只含第二块变量的任何单项式。每个序是全序、与乘法相容、良基，常数单项式最小 | 正例： $\mathbb{Q}[x,y,z]$ 中 $x^2 + x z^2 + y^2 z$ 的首项在 `lex`、`grlex`、`grevlex` 下分别是 $x^2$、 $x z^2$、 $y^2 z$；`block(1)` 下 $x y + x z^2 + y^4$ 的首项为 $x z^2$ | `Monomial` 的 `Ord`、`PolynomialRing` 的序标签、`MonomialOrder::block(k)` | 规格 `Monomials.lex`、`grlex`（Mathlib 的 `lex`、`degLex`）、`grevlex`、`block`、`blockFin`（经 `transport` 沿 `finSumFinEquiv` 与 `Finsupp.domCongr` 搬到 `Fin (k + l)`；均为 Mathlib `MonomialOrder`）；性质 `total`、`antisymm`、`add_right_mono`、`constant_le`、`constant_lt`、`lt_wellFounded`、`block_first_decides`、`block_lt_iff`、`blockFin_lt_iff`、`block_eliminates`、`blockFin_eliminates`；见证 `grevlex_witness`、`lex_leading_witness`、`grlex_leading_witness`、`grevlex_leading_witness`（多项式由 `leadingExample_eq` 确认）、`block_leading_witness` | `tests/algebra/multivariate.rs` ex1、ex7 |
| FLD-R07 | 有序除法：任一除子为零时报告 `DivisionByZero`，即使它不会被用到；否则结果由文档算法确定：工作多项式 $w$（开始为 $f$）非零时取其首项，用列表中第一个首单项式整除该首项的除子 $g_i$ 消去，商项为两者首项之比，加到 $q_i$，并从 $w$ 中减去商项与 $g_i$ 之积；没有这样的除子时首项移入余式。结果满足 $f = \sum q_i g_i + r$， $q_i g_i$ 的首单项式不超过 $f$ 的首单项式， $r$ 的任何项不被任何除子的首单项式整除，但这三个条件不确定结果；结果由 $f$、按次序的除子与单项式序确定，依赖除子次序，不是模理想的标准形。除子列表为空时没有商，余式就是被除式。在请求上下文下，结果经 FLD-R12 的结果关系陈述；有理数上的检查度量被除式与除子、文档算法的每一步与结果，以及它们在给定形状的环中的存储（操作数与结果为库的存储成本的精确闭式，各步的部分状态为由所合并的值算出的存储界），在不低于这些度量的上限下且计费成功时必须返回文档算法的结果；义务只在尺寸上限覆盖陈述度量（操作数、估计与结果）时（如默认尺寸上限）排除总报 `ResourceLimit` 的实现：只覆盖操作数与结果的上限不够，各步的度量合并工作多项式与减去的倍式、项数相加，所以 `max_terms` 为 $2$ 时检查可以拒绝 ex2 的每个值，而库返回它 | 正例：`mdiv 'Q[x,y]:lex' 'x*y^2' 'x*y-1' 'y^2-1'` 必须得商 `[y; 0]`、余 $y$，因为 $x y^2 = y (x y - 1) + y$；默认尺寸上限下、在两个一字节变量名的环中，`maxIntegerBits` 不小于 $3$（陈述估计的位数）、有工作量且没有截止时间与取消时每个实现都返回它，`maxIntegerBits = 0` 时不返回值，`max_nodes` 不超过 $24$ 或 `max_symbolic_bytes` 不超过 $59$ 时检查可以拒绝（低于操作数的存储，库恰自 $25$ 个节点与 $60$ 字节起返回）；交换两个除子的次序得商 `[x; 0]`、余 $x$；反例：按原次序时，交换次序的答案（商 $0$ 与 $x$，余 $x$）虽满足三个条件，仍被拒绝；除子列表 $x$、 $0$ 报告 `DivisionByZero`，无剩余工作量时先计费的路径报告计费失败的 `ResourceLimit` | `MultiPolynomial::divide` | 规格 `Monomials.firstDivisor`、`quotientTerm`、`workSize`、`divisionLoop`、`orderedDivision`（文档算法：`firstDivisor_eq_some_iff_of_ne_zero`、`divisionLoop_zero`、`divisionLoop_reduce`、`divisionLoop_remainder`，终止性 `workSize_sub_quotientTerm`、`workSize_sub_leadingTerm`）、`orderedDivision_isOrderedDivision`、`divide`、`divideOp`、`divideOp_eq_error_iff`、`divideOp_eq_ok_iff`；契约 `IsOrderedDivision`（三个条件）、`DivideContract`（非零除子时恰为 `orderedDivision`）、`divideContract_iff`（契约等于 `divideOp`）、`divideContract_of_ne_zero`、`divideContract_isOrderedDivision`、`divideContract_exists`、`divideContract_zero_divisor`、`divideContract_empty`；请求上下文 `DivideOutcome`、`divideOutcome_iff_contract`、`divideOutcome_ok`、`divideOutcome_isOrderedDivision`、`divideOutcome_field_error`、`divideOutcome_zero_divisor`、`divideOutcome_of_within`、`divideOutcome_of_ne_zero`、`divideOutcome_of_failure`、`divide_charged_implements`（这些定理对每个检查成立）；陈述的检查 `mvSize`、`DivisionStep`、`divisionSteps`、`mvStepSize`、`divideEstimate`，存储 `RingShape`、`mvStorage`、`mvCost`、`mvStorageBound`、`mvStepStorage`、`divideStorage`，与 `divideCheck`（`mvSize_le`、`divisionSteps_zero`、`divisionSteps_reduce`、`divisionSteps_remainder`、`mvStorage_le_bound`、`mvStorageBound_mono`、`mvStorage_bytes_ge`、`divideCheck_not_rejects`、`divideCheck_implements`），运算的义务是 `divideCheck` 下的 `Fields.Implements`；见证 `Monomials.orderedDivision_ex2`、`divideContract_ex2`、`orderedDivision_ex2_swapped`、`divideContract_ex2_swapped`、`orderedDivision_depends_on_order`（余式 $y \ne x$）、`divideContract_rejects_swapped`、`divideContract_ex6`、`divideOutcome_ex2`、`divideOutcome_rejects_swapped`（任何状态、计费与检查下都不接受交换次序的答案）、`divideOutcome_ex6`（工作量充足时为 `DivisionByZero`，无剩余工作量时为计费失败）、`divisionSteps_ex2`、`divideEstimate_ex2`（不超过 $3$ 位、指数 $2$、次数 $3$、 $3$ 项）、`divide_ex2_witness`、`divide_ex2_storage_rejects`、`divide_ex2_terms_witness`（陈述的估计至少 $3$ 项）；`division_witness` 只说明 ex2 的结果满足三个条件；实现满足契约由精化定理陈述 | `tests/algebra/multivariate.rs` 的 ex2、ex6 与 `mdiv` 用例 |
| FLD-R08 | 单变量带余除法：除以零多项式是定义域错误 `DivisionByZero`；否则 $a = q b + r$ 且 $\deg r \lt \deg b$，这两个条件唯一确定商与余式。在请求上下文下，结果经 FLD-R12 的结果关系陈述；三种系数域上的检查都由陈述的度量构成：有理数上度量两个操作数及其变量名的字节（对 `max_input_bytes`）、文档长除法的每一步与结果；素域上把被除式的稠密长度与商预留的长度作为暂存单元对 `max_factor_cells` 检查，被除式或除式的系数超过 $2^{32}$ 个（次数不是 `u32`）时可以拒绝每个值；数域上的多项式（`FieldPolynomial`）度量两个操作数、除子首项系数的逆（按文档扩展 Euclid 算法的估计）、文档长除法每一步的系数积与系数差、所形成的每个多项式连同其域的存储以及结果。素域在任何计费与检查之前判零，零除数不计费，除以零多项式在任何状态下都是 `DivisionByZero`（义务见 FLD-R02） | 正例：有理数上 $(x^2) \div (x - 1)$ 得 $q = x + 1$、 $r = 1$，默认尺寸上限下 `maxIntegerBits` 不小于 $3$（陈述估计的位数）、变量名为一个字节、有工作量且没有截止时间与取消时每个实现都返回它；在 $\mathbb F_7$ 上，暂存单元上限不小于 $3$（ $x^2$ 的稠密长度）时同一除法必须返回， $1 \div x^{2^{32} - 1}$（除式有 $2^{32}$ 个系数）在上限不小于 $1$ 时必须返回 $q = 0$、 $r = 1$；在 $\mathbb{Q}(\sqrt{2})$ 上同一除法自 $5$ 位起必须返回（库自 $4$ 位）；反例：除以零多项式报告 `DivisionByZero`；有理数上 `maxIntegerBits = 0` 时、 $\mathbb F_7$ 上暂存单元上限为 $2$ 时、 $\mathbb{Q}(\sqrt{2})$ 上 `maxIntegerBits = 1` 时都不返回值；有理数上 `max_input_bytes = 0` 时变量名超过上限，检查可以拒绝，库亦然；在 $\mathbb F_7$ 上 $1 \div x^{2^{32}}$（除式有 $2^{32} + 1$ 个系数）在任何上限下检查都可以拒绝（不含区域的检查在暂存单元上限不小于 $1$ 时不拒绝它），库在默认上限下报告 `ResourceLimit`，实现若返回值，仍是 $q = 0$、 $r = 1$， $x^{2^{32}} \div x$ 返回的值仍是 $q = x^{2^{32} - 1}$、 $r = 0$；无剩余工作量时，有理数上先计费的 $x^2 \div (x - 1)$ 是计费失败，而 $\mathbb F_7$ 上 $x$ 除以零多项式仍是 `DivisionByZero` | 各域单变量实现的 `div_rem`，F01/T02 收敛后的接口 | 规格 `Polynomials.divRem_spec`、`divRem_unique`、`divRem_zero`、`divRemOp_eq_error_iff`、`divRemOp_eq_ok_iff`；请求上下文 `DivRemOutcome`、`divRemOutcome_ok`、`divRemOutcome_field_error`、`divRemOutcome_zero_divisor`、`divRemOutcome_of_within`、`divRemOutcome_of_failure`、`divRemOutcome_zero_uncharged`（这些定理对每个检查成立）；文档的长除法 `longTerm`、`LongStep`、`longSteps`、`longDivide`（`longTerm_mul`、`degree_sub_longTerm_lt`、`longSteps_step`、`longSteps_stop`，以及 `longDivide_eq`：它得到 `a / b` 与 `a % b`）；有理数的检查 `ratLongStepSize`、`ratDivRemEstimate`、`ratDivRemCheck`（变量名的字节是参数 `v`；`ratLongStepSize_le`、`ratDivRemCheck_not_rejects`、`ratDivRemCheck_names`）；素域的检查 `denseLength`、`PrimeDivWords`、`primeDivRemCheck`（`primeDivRemCheck_zero`、`primeDivRemCheck_not_rejects`、`primeDivRemCheck_words`）与义务 `PrimeDivRemImplements`（`PrimeDivRemImplements.zero_divisor`、`primeDivRemImplements_witness`，以及区域内在任何计费之前报告 `ResourceLimit` 的守卫 `primeDivRemImplements_guarded_witness`）；数域上多项式的检查 `coeffPoly`、`fieldPolySize`、`fieldPolyStorage`、`fieldLongStepSize`、`fieldDivRemEstimate`、`fieldDivRemCheck`（`coeffPoly_mk`、`coeffPoly_ratCast`、`fieldDivRemCheck_not_rejects`）；见证 `divRem_witness`、`divRemOutcome_witness`、`divRemOutcome_prime_zero_witness`、`ratDivRem_steps_witness`、`ratDivRemEstimate_witness`（不超过 $3$ 位、次数 $2$、 $6$ 项）、`ratDivRem_witness`、`primeDivRem_witness`、`primeDivRem_boundary_witness`、`primeDivRem_words_witness`、`fieldDivRem_stated_witness`，以及项数的粗界 `ratDivRemEstimate_terms_witness`（合并的步骤至少 $3$ 项，库自 `max_terms` 为 $2$ 起返回）；精化定理由 cas/0.5/V02/T02 登记，素域部分在目标 `univariate-arithmetic` 中 | `tests/algebra/polynomials.rs` |
| FLD-R09 | 最大公因式是首一的：单变量首项系数为 $1$，多元按环的单项式序首项系数为 $1$； $\gcd(0, 0) = 0$， $\gcd(p, 0)$ 是 $p$ 的首一形式，与非零常数的 GCD 为 $1$；它整除两个输入且被每个公因式整除，这些条件唯一确定它；两个输入互素当且仅当 GCD 为 $1$。在请求上下文下，有理数、数域上多项式与多元 GCD 都有陈述的检查：度量操作数（多元另有存储）、Euclid 算法的每一步与首一化（数域上另有每个多项式连同其域的存储）以及结果；多元 GCD 在分解第一个操作数的路径上另度量 Kronecker 代换的像、像的一元分解（按代数数的分解界）、像之积所解码的多项式的乘积、除法、首一形式与存储，只有陈述的（粗）素数界或代换进制之积不低于 $2^{32}$ 的区域可以拒绝每个值，那里在全部上限下只陈述返回值的部分正确性；这个素数界随像的次数与高度增长，默认尺寸上限内的操作数可以达到它：两个变量各为 $15$ 次、系数 $6$ 位的稠密第一操作数（ $256$ 项，像的次数为 $255$）的陈述素数界为 $4856697400$，不低于 $2^{32}$；`Polynomial::extended_gcd` 与只由分解使用的素域 GCD 没有请求上下文的陈述 | 正例： $\gcd(x^2 - 1, x - 1) = x - 1$；`lex` 下 $\gcd(x^2 - y^2, x - y) = x - y$；`grlex` 下 $\gcd(x^2 + 2 y^3, 0) = (1/2) x^2 + y^3$，而同一多项式在 `lex` 下已首一；有理数上 $\gcd(x^2 - 1, x - 1)$ 自 $3$ 位起必须返回，与库相同，在 $\mathbb{Q}(\sqrt{2})$ 上自 $5$ 位起必须返回（库自 $4$ 位）；`grlex` 下 $\gcd(x^2 + 2 y^3, 0)$ 自 $5$ 位起必须返回（库自 $3$ 位），不超过 $12$ 个节点或 $26$ 字节时检查可以拒绝（库恰自 $13$ 个节点与 $27$ 字节起返回）；`grlex` 下 $\gcd(x + 1, x) = 1$ 走分解路径，自 $1039$ 位起必须返回，低于 $1039$ 位时检查可以拒绝（库自 $3$ 位） | 各域的 `gcd`；`MultiPolynomial::gcd`（`mgcd`） | 规格 `Polynomials.monicGcd_dvd_left`、`monicGcd_dvd_right`、`dvd_monicGcd`、`monicGcd_monic`、`monicGcd_zero_zero`、`monicGcd_zero_right`、`monicGcd_unique`、`isRelPrime_iff_monicGcd_eq_one`；多元 `mvMonic`、`mvMonic_leadingCoeff`、`mvMonic_zero`、`mvMonic_associated`、`mvMonic_of_leadingCoeff`、`mvMonicGcd`、`mvMonicGcd_dvd_left`、`mvMonicGcd_dvd_right`、`dvd_mvMonicGcd`、`mvMonicGcd_zero_zero`、`mvMonicGcd_leadingCoeff`、`mvMonicGcd_unique`（经 `leadingCoeff_one_associated_eq`）、`mvMonicGcd_comm`、`mvMonicGcd_zero_right`、`mvMonicGcd_C`、`isRelPrime_iff_mvMonicGcd_eq_one`，契约 `MvGcdContract` 与 `mvGcdContract_iff`；见证 `monicGcd_witness`、`mvMonicGcd_witness`、`mvMonicGcd_order_witness`；请求上下文下有理数的 `gcdOp`、`ratGcdEstimate`、`ratGcdCheck`（`ratGcdCheck_not_rejects`、`ratGcd_stated_witness`），数域上多项式的 `fieldMonicEstimate`、`fieldGcdEstimate`、`fieldGcdCheck`（`fieldGcdCheck_not_rejects`、`fieldGcd_stated_witness`），多元的 `mvGcdOp`、`MvGcdFactors`、`mvMonicEstimate`、`mvGcdCheck`（环取 `Fin n`；`mvGcdCheck_not_rejects`、`mvGcd_stated_witness`、`mvGcd_storage_rejects`），分解路径的 `kronRadix`、`kronWeight`、`kronProduct`、`kronImage`、`kronDigits`、`kronDecode`、`kronFactors`、`mvFactorFamily`（库所试候选的有限超集）、`kronElimination`、`mvProductBound`、`mvDivisionSize`、`mvFactorEstimate` 与机器字区域 `MvGcdWords`（`mvGcdCheck_factors_words`、`mvGcdCheck_factors_not_rejects`、`mvGcdCheck_factors_not_alwaysRejects`、`mvGcd_factors_witness`，默认尺寸上限内达到它的例子 `mvGcdWords_dense_witness`）；GCD 尚无精化证明，由 cas/0.5/V02/T02 承担，契约的未覆盖部分记有这一点 | `tests/algebra/polynomials.rs` 的 `gcd` 用例、`tests/algebra/multivariate.rs` 的 ex3 与 GCD 用例 |
| FLD-R10 | 有理函数的既约形式唯一：分子分母互素且分母规范化（单变量为首一，多元为环序下首项系数为 $1$）时，同一个分式只有一种表示，零为 $0/1$；这些既约分式经 `IsLocalization.mk'` 解释，是分式域唯一且完备的规范表示；约分以首一 GCD 消去公因式并使分母规范化 | 正例：在每个单项式序下 $(x^2 - y^2)/(x - y)$ 都约为 $(x + y)/1$；以 $x$ 为第一个变量， $x^2 + 2 y^3$ 在 `lex` 下已首一，在 `grlex` 下的首一形式是 $(1/2) x^2 + y^3$，所以 $1/(x^2 + 2 y^3)$ 的既约形式依赖单项式序 | `RationalFunction`、多元受限有理函数 | 规格 `Polynomials.reduced_fraction_unique`（任意带规范化 GCD 的整环）、`reduced_rational_function_unique`（单变量）、`reduced_fraction_unique_of_norm`（显式规范化谓词）、`leadingCoeff_one_associated_eq`、`reduced_mv_fraction_unique`（多元）；分式域的规范表示 `ReducedFraction`、`ReducedFraction.interpret`（`ReducedFraction.interpret_eq_div`、`ReducedFraction.interpret_eq_iff`）、`reducedFractions`（`reducedFractions_unique`、`reducedFractions_complete`）、`rationalFunctions`（`FractionRing K[X]`；`rationalFunctions_unique`、`rationalFunctions_complete`、`rationalFunctions_zero`）、`mvRationalFunctions`（`FractionRing (MvPolynomial σ K)`，库的 $n$ 元环取 `σ = Fin n`；`mvRationalFunctions_unique`、`mvRationalFunctions_complete`、`mvRationalFunctions_zero`）；约分 `isRelPrime_cofactors`、`mvRationalFunctions_cancel`、`mvRationalFunctions_one_div`；见证 `mcancel_witness`（强制值）、`lex_leadingCoeff_witness`、`grlex_leadingCoeff_witness`、`grlex_mvMonic_witness`、`lex_fraction_witness`、`grlex_fraction_witness` | `tests/algebra/rational_functions.rs`、`mcancel` 用例 |
| FLD-R11 | 同态：部分同态是交换环之间、定义在源的子环上的环同态；沿同态逐系数映射多项式；在定义处保持零、一、加法与乘法，映射多项式当且仅当每个系数都在定义域内时有定义，并保持加法与乘法；全同态映射每个元素与多项式并给出确切的像。定义域之外的元素从不是错误，而是结果状态 `notInDomain`：操作层的 `PartialHom.applyOp` 与 `PartialHom.mapPolyOp` 对任何元素都不报告错误；在请求上下文下，只有计费失败与映射陈述的检查可以使映射失败：检查由输入与像的陈述度量构成（映射到多元环的常数另度量该环的存储），定义域之外的结果状态没有度量，不被大小检查拒绝 | 正例：限制在整数上的模 $7$ 约化把 $-2$ 映为 $5$；整数到 $\mathbb F_7$ 的约化把 $x^2 + 9$ 映为 $x^2 + 2$，暂存单元上限不小于 $3$（ $x^2 + 9$ 的稠密长度）、有工作量且没有截止时间与取消时每个实现都返回它，上限为 $2$ 时不返回值；常数映射在默认尺寸上限、两个一字节变量名的二元环与不小于 $2$ 的 `maxIntegerBits` 下把 $1/2$ 映为常数多项式，上限为 $1$ 时不返回值（库的阈值为 $2$ 位、 $6$ 个节点、 $13$ 字节与 $2$ 个输入字节，与陈述的度量相同）；有理数 $1/2$ 映入 $\mathbb{Q}(\sqrt{2})$ 在默认尺寸上限与不小于 $2$ 的 `maxIntegerBits` 下必须得常数 $1/2$，上限为 $1$ 时不返回值（库亦自 $2$ 位）；反例： $1/7$ 不在限制约化的定义域内，映射 $x + 1/7$ 得结果状态 `notInDomain`；在请求上下文下，输入没有度量且计费成功时，在任何上限与像的度量下 $1/7$ 都恰为 `notInDomain`，无剩余工作量时先计费的路径是计费失败。这个见证只是整数上的限制，不是对分母与 $7$ 互素的全部分数都有定义的完整约化 | `src/algebra/field/map.rs` 的映射对象（`CoefficientMap` 的 `apply`、`map_entries`、`map_terms`），其中 `IntegerResidues` 对应 `Polynomials.intResidues`，`RationalCoefficients` 对应 `Polynomials.ratCoefficients`（`Narrowing` 与 `RationalValues` 见 FLD-R13）；`MultiPolynomial::constant` | 规格 `Polynomials.PartialHom`（交换环之间）、`PartialHom.apply_none_iff`、`PartialHom.apply_zero`、`PartialHom.apply_one`、`PartialHom.apply_add`、`PartialHom.apply_mul`、`PartialHom.mapPoly_none_iff`、`PartialHom.mapPoly_eq_some_iff`、`PartialHom.mapPoly_add`、`PartialHom.mapPoly_mul`、`PartialHom.ofRingHom_mapPoly`、`PartialHom.ofRingHom_apply`、`PartialHom.ofRingHom_mapPoly_eq`、`PartialHom.ofRingHom_applyOp`、`PartialHom.ofRingHom_mapPolyOp`；运算层 `PartialHom.applyOp_ne_error`、`PartialHom.applyOp_eq_notInDomain_iff`、`PartialHom.applyOp_eq_mapped_iff`、`PartialHom.mapPolyOp_ne_error`、`PartialHom.mapPolyOp_eq_notInDomain_iff`、`PartialHom.mapPolyOp_eq_mapped_iff`（只涉及映射本身）；请求上下文 `mapCheck`（由输入与像的陈述度量构成：`MapResult.size`、`mapCheck_not_rejects`）、`PartialHom.applyOutcome_field_error`、`PartialHom.applyOutcome_notInDomain`、`PartialHom.applyOutcome_unbounded`、`PartialHom.applyOutcome_of_within`、`PartialHom.mapPolyOutcome_field_error`、`PartialHom.mapPolyOutcome_notInDomain`、`PartialHom.mapPolyOutcome_unbounded`、`PartialHom.mapPolyOutcome_of_within`；生产中的边 `intResidues`（`intResidues_apply`；检查 `intResiduesCheck` 与 `intResiduesCheck_not_rejects`）、`mvConstants`（`mvConstants_apply`；检查 `mvConstantsCheck`，以环形状为参数并度量常数多项式的存储，与 `mvConstantsCheck_not_rejects`）与 `ratCoefficients`（`toElement_of_rat`：像的约化多项式是常数；检查 `ratCoefficientsCheck`，度量有理数的位数与像的常数多项式，与 `ratCoefficientsCheck_not_rejects`）；见证 `intReductionSeven_inside`、`intReductionSeven_outside`、`intReductionSeven_mapPolyOp`、`intResidues_witness`、`intResidues_mapPolyOp_witness`、`mvConstants_witness`、`intReductionSeven_outside_charged`、`intResidues_mapPolyOp_charged`、`intResidues_stated_witness`、`mvConstants_stated_witness`、`ratCoefficients_stated_witness` | F01/T01 的性质测试、映射对象的单元测试 |
| FLD-R12 | 每个域运算对请求上下文的影响是一串计费，在第一次失败处停止，第一次失败的计费即为运算的结果；累计工作量不超过上限。成功时最终工作量是起始工作量加全部计费量；失败时是起始工作量加失败之前各次计费量：失败的那次计费不增加工作量，此前成功的计费不退还。具体计费量不在规格内，规格也不给它们上界，但计费量只取决于操作数：工作量 $w$ 成功的运算在每个不小于 $w$ 的预算下以同样的结果与工作量成功；成功只在预算覆盖实现自己的计费量时才有保证。计费都成功后，运算层的结果经运算陈述的大小检查。检查由陈述的度量构成：操作数的度量、文档计算所形成的每个值的估计与结果的度量，其中包括库检查的存储（节点与字节）与变量名的字节，与 `maxIntegerBits` 及尺寸上限 `max_exponent`、`max_degree`、`max_terms`、`max_nodes`、`max_symbolic_bytes`、`max_factor_cells`、`max_input_bytes`（代数数另有 Sturm 链单元的上限 `max_root_cells`）比较；请求上下文的状态不带这些尺寸上限，它们由精化绑定到上下文的限额。库所做的每个检查都有陈述的度量：可写成操作数闭式的量精确陈述，其余以由操作数的度量算出的粗而可靠的界陈述（见 [粗界与库阈值](#粗界与库阈值)）。只在其中之一超过上限，或计算的机器字界（模分解所试的素数、Kronecker 代换的进制与次数）的陈述界不低于 $2^{32}$ 时，才可以报告 `ResourceLimit`；操作数超过上限（输入复核）时不返回值，这时的 `ResourceLimit` 可以先于定义域错误；在定义域检验之前另行检查而操作数不携带的值（分别构造的数域的嵌入比较、复数除数的范数）中，精确的度量与操作数一同复核，界可以拒绝每个结果但不禁止返回值；结果大小检查从不取代定义域错误；返回的结果都在上限内；在不低于全部度量的上限下检查不拒绝，有工作量且没有截止时间与取消时值必须返回。有理数的预检估计由操作数分子绝对值与分母的位长 $n_1, d_1$ 与 $n_2, d_2$ 按闭式计算：和与差为 $\max(\max(n_1 + d_2, n_2 + d_1) + 1, d_1 + d_2)$，积为 $\max(n_1 + n_2, d_1 + d_2)$，商为 $\max(n_1 + d_2, d_1 + n_2)$；它不小于结果的位数（分子绝对值与分母的 `Nat.size` 中的较大者），所以估计不超过 `maxIntegerBits` 且计费成功时结果必须返回。多项式与数域运算的估计是文档计算的每一步（长除法、有序除法、按行计算的乘积与 Euclid 算法，包括数域求逆所用的扩展 Euclid 算法），位数不超过 $b$ 的有理系数运算按 $2b + 1$ 位估计；有 $t$ 项、变量名为 $v$ 字节的有理多项式存储为 $t + 1$ 个节点与 $v + \sum (n_i + d_i + 16)$ 字节（求和遍及系数， $n_i$ 与 $d_i$ 是分子绝对值与分母的位长），一起检查的值存储相加；数域元素的乘积与商另检查重绑定到生成元时未约化乘积的存储；代数数见 FLD-R13。固定尺寸上限的义务只在尺寸上限覆盖陈述度量（操作数、估计与结果）时（如默认尺寸上限）排除总报 `ResourceLimit` 的实现；精化把尺寸上限与检查的参数绑定到上下文的限额与操作数，或证明对全部尺寸上限的族形式 | 正例：`maxIntegerBits = 3` 时 $1/2$ 必须返回；`maxIntegerBits = 2` 时 $1/2$（2 位）可以返回，但它的预检估计为 3 位，库报告 `ResourceLimit`，规格接受两者；在陈述的检查与覆盖陈述度量（操作数、估计与结果）的尺寸上限（如默认尺寸上限）下，总报 `ResourceLimit` 的实现不满足义务；变量名为一个字节的有理多项式 $x^2 \div (x - 1)$ 在默认尺寸上限与 $3$ 位下必须返回；反例：`maxIntegerBits = 1` 时 $1/2$ 报告 `ResourceLimit`；工作量充足时 $a/0$ 在任何 `maxIntegerBits` 下都报告 `DivisionByZero`，剩余工作量为零时报告计费失败的 `ResourceLimit`；`max_input_bytes = 0` 时带变量名的多项式可以被拒绝，库亦然；计费量超过任何有效状态预算的实现满足义务而从不返回，只有工作量测试能检出；在库的阈值与粗界之间报告 `ResourceLimit` 的实现，以及跳过陈述为估计一部分的中间检查、在库报告 `ResourceLimit` 处返回值的实现也满足义务，规格不能检出，后者只有上限测试能检出 | 有陈述检查的全部入口：有理数运算与整数幂、各域的元素运算、单变量与数域上多项式的带余除法与 GCD、多元有序除法与 GCD、映射对象（`IntegerResidues`、`RationalCoefficients`、`Narrowing`、`RationalValues` 与多元环的常数），以及 FLD-R13 的代数数入口；没有请求上下文陈述的运算见 [契约对应](#契约对应) 后的未覆盖部分 | 规格 `Fields.chargeMany_valid`、`chargeMany_limits`、`chargeMany_work_bounded`、`chargeMany_work`（继承 `Casxi.Spec.Context`）、`chargeMany_one_calm`、`chargeMany_one_exhausted`；结果关系 `Fields.OpError`、`SizeCheck`、`SizeCheck.Rejects`、`SizeCheck.unbounded`、`ChargedOutcome` 与 `ChargedOutcome.ok`（另给出返回值时没有操作数超过上限）、`ChargedOutcome.context_iff`、`ChargedOutcome.field_error`、`ChargedOutcome.resourceLimit`、`ChargedOutcome.domain_first`、`ChargedOutcome.eq_of_within`、`ChargedOutcome.eq_of_failure`、`ChargedOutcome.unbounded`、`ChargedOutcome.uncharged`、`SizeCheck.unbounded_not_rejects`、`charged`、`charged_outcome`；尺寸上限与度量 `Fields.SizeLimits`（含 `maxInputBytes`）、`SizeLimits.default`、`SizeLimits.Le`、`Size`（含变量名的字节 `names`）、`Size.bound`、`Size.Within`、`Size.merge`、`Size.step`、`Size.listSup`、`Size.combine`、`Size.combineList`、`ratSize`、`ratPolySize`、`ratPolyStorage`（库的 `polynomial_cost`）（`Size.le_def`、`Size.sup_def`、`Size.within_iff`、`Size.within_sup`、`Size.within_bot`、`Size.within_finsetSup`、`Size.within_listSup`、`Size.Within.mono`、`Size.Within.of_le`、`Size.le_merge_left`、`Size.le_merge_right`、`Size.merge_le_merge`、`Size.le_step`、`Size.step_le_step`、`Size.listSup_le_iff`、`Size.le_listSup`、`Size.le_combine_left`、`Size.le_combine_right`、`Size.combine_le_combine`、`Size.combineList_cons`、`Size.combineList_le`、`ratPolySize_within_iff`、`ratPolySize_le`、`ratPolyStorage_le`、`ratPolyStorage_le_of_size`、`ratBits_small`）；由度量构成的检查 `Fields.SizeCheck.ofSizes`（`SizeCheck.ofSizes_rejects_iff`、`SizeCheck.ofSizes_not_rejects`、`SizeCheck.ofSizes_withBudget`），定义域检验之前另行检查的值 `SizeCheck.before`（`SizeCheck.before_inputsAbove`、`SizeCheck.before_not_rejects`、`SizeCheck.before_rejects`）与机器字区域 `SizeCheck.orAbove`（`SizeCheck.orAbove_not_rejects`、`SizeCheck.orAbove_rejects`）；实现的义务 `Fields.Implements`、`chargesOf`、`withBudget` 与 `chargeMany_chargesOf`、`chargesOf_amounts`、`poll_withBudget`、`charge_withBudget`、`chargeMany_budget`、`ChargedOutcome.budget`、`Implements.eq_of_within`、`Implements.eq_of_calm`、`charged_implements`，陈述的检查下 `Implements.eq_of_sizes`（在不低于全部度量的上限下返回操作层的结果）与 `Implements.not_alwaysRejects`（尺寸上限覆盖陈述的度量时，总报 `ResourceLimit` 不是实现）；有理数 `Fields.ratBits`、`checkBits`（使用 `Context.bits`）、`RatOp.exact`、`RatOp.estimate`、`RatOp.check`、`RatOp.Outcome`、`RatOp.run`、`RatOp.ratBits_le_estimate`、`RatOp.estimate_le_step`、`RatOp.not_rejects`、`RatOp.outcome_of_within`、`RatOp.outcome_ok`、`RatOp.outcome_oversized`、`RatOp.run_implements`；见证 `ratDiv_outcome_witness`、`ratDiv_zero_outcome_witness`、`ratDiv_run_witness`；各运算的陈述检查见 FLD-R03、FLD-R05、FLD-R07、FLD-R08、FLD-R09、FLD-R11 与 FLD-R13，粗界见 [粗界与库阈值](#粗界与库阈值)；精化定理由 cas/0.5/V02/T02 与 cas/0.5/V02/T05 登记，每个运算以 `Implements` 给出自己的计费量并实现陈述的检查 | 各功能的 `resources` 用例 |
| FLD-R13 | 代数数：实代数数的证书是规范有理数，或次数至少为 $2$ 的首一不可约有理多项式加上有理端点的开隔离区间，区间内恰有它的一个实根，重数为 $1$；复代数数的证书由实部与虚部的实证书组成，可以保留一个多项式，保留时它必须是值的最小多项式。有效证书恰好确定一个值，有效证书的值恰为 $\mathbb{Q}$ 上的代数数（实与复）。证书不唯一，值的相等由 `compare`（实）与 `mathematically_equals`（复）判定；判零精确（FLD-R04）；零的倒数、以零为除数的商与零的负幂报告 `DivisionByZero`， $0^0 = 1$；运算以结果的值规定，不固定结果的证书。最小多项式是值在 $\mathbb{Q}$ 上的首一最小多项式（实与复），保留的多项式原样返回；数域元素在嵌入处的求值（`evaluate_embedding`）返回其约化多项式在嵌入处取值的有效证书，没有定义域错误；细化到正宽度返回同一值、区间不宽于该宽度的有效证书。在请求上下文下，实现在任何状态与任何上限之前固定一个契约接受的结果（证书），并在每组代数数上限下对它满足 FLD-R12 的义务：返回的证书不随上限、预算、状态与观测改变，工作量 $w$ 的成功在每个不小于 $w$ 的预算下不变，总报 `ResourceLimit` 不是实现。只有一个结果的运算（最小多项式、`compare` 与 `mathematically_equals`）以同一形式对该结果在全部上限下满足义务；求值的义务对域可能存储的每个有效嵌入证书以该证书的检查成立。检查由陈述的度量构成：操作数证书的度量（端点与系数位数、重数、次数、项数、存储，以及多项式一个字节的变量名），二元运算另有两个操作数一起的存储；文档计算所形成的每个值：有理操作数的预检（含有理数的二进制幂）、零操作数、相等值与有理幂的捷径、重绑定到 $x$ 的最小多项式的存储与 `check_degree` 比较的消元次数（对 `max_degree` 与 `max_nodes`）精确陈述，采样与结式、Newton 插值、消元多项式的无平方分解与模分解（所试素数、Berlekamp 的单元、Hensel 提升与重组）、对 `max_root_cells` 的 Sturm 链、实根的隔离与排序、选择中的区间运算与二分、最小多项式之根的幂、比较循环与细化由运算对象的度量与消元次数算出的界陈述，界来自经典不等式（Vieta 公式、子结式定理与 Hadamard 不等式、Cauchy 根界与不同根的分离、二分格点、判别式的 Hadamard 界、Chebyshev 界 $\theta(p) \ge p/2$ 与 Bertrand 公设、Mignotte 界）；复运算的度量是其分量实运算的度量，加上所形成每个复数值的存储与每次乘积的成对检查，有理部分精确，无理部分为界；`reciprocal` 与 `divide` 在判零之前计算除数的范数，零除数的范数与操作数一起精确复核；以及结果证书的度量。在不低于这些度量的上限下、有工作量且没有截止时间与取消时固定的证书必须返回；只在其中之一超过上限，或模分解的陈述素数界不是机器字时，才可以报告 `ResourceLimit`。无理路径的界是粗的，见 [粗界与库阈值](#粗界与库阈值)。同态图中进入代数数的边：有理数到实与复代数数（`from_rational` 复核有理数，再检查所成证书的存储）、实到复代数数（从有理数出发的两条路径一致）以及数域的嵌入；代数矩阵的实数域与有理数域判定：映射对象 `Narrowing` 与 `RationalValues` 复核值（值的度量覆盖虚部的判零），不再检查像 | 正例：`root(x^2 - 2, (1, 2))` 与 `root(x^2 - 2, (1, 3/2))` 是不同证书而值相等； $1 \lt \sqrt{2} \lt 3/2$； $\sqrt{2}$ 的最小多项式是 $x^2 - 2$， $3 + 4i$ 的是 $x^2 - 6x + 25$， $i$ 的是 $x^2 + 1$， $\sqrt{2} + (1 + \sqrt{2}) i$ 的是 $x^4 + 2x^2 + 16x + 17$（其消元多项式的次数为 $8$，最小多项式的检验覆盖每个消元因子）； $\sqrt{2} - \sqrt{2} = 0$、 $\sqrt{2}/\sqrt{2} = 1$、 $(\sqrt{2})^2 = 2$， $i \cdot i = -1$、 $1/i = -i$、 $(1 + 2i)/(3 - 4i) = -1/5 + (2/5) i$、 $\lvert 3 + 4i \rvert^2 = 25$， $1 + 2i$ 的共轭是 $1 - 2i$；`root(x^2 - 2, (1, 2))` 的度量是 $2$ 位、重数 $1$、次数 $2$、 $2$ 项、 $6$ 节点、 $29$ 字节与一个字节的变量名。请求上下文下，在不低于各见证所列上限且覆盖固定证书度量的上限下、有工作量且没有截止时间与取消时每个实现都必须返回；有理路径、捷径与复数的有理部分与库的阈值相同： $(2/3)^{-5}$ 自 $9$ 位， $\sqrt{2}$ 的最小多项式自 $2$ 位与 $38$ 字节， $i \cdot i$、 $i + i$、 $i^2$ 与 $1/i$ 自 $3$ 位（ $i^2$ 与 $1/i$ 另需重数上限 $2$）， $(1 + 2i)/(3 - 4i)$ 自 $10$ 位，`mathematically_equals` 比较 $i$ 与保留多项式的根 $i$ 自 $3$ 位，后者的最小多项式自 $1$ 位， $\mathbb{Q}(i)$ 生成元在嵌入处的求值自 $3$ 位， $1/2$ 的 `from_rational` 作为实证书自 $2$ 位、重数 $1$、次数 $1$、 $3$ 节点与 $12$ 字节，作为复证书自 $7$ 节点与 $22$ 字节， $\sqrt{2}$ 收窄到实数域与 $1/2$ 的有理值自 $2$ 位；无理路径为粗界： $1/\sqrt{2}$ 自 $3065$ 位（库自 $9$ 位）， $-\sqrt{2}$ 自 $3005$ 位（ $7$）， $\sqrt{2} \cdot \sqrt{2}$ 自 $993$ 位（ $5$）， $(\sqrt{2})^2$ 自 $49$ 位（ $4$）， $\sqrt{2} + \sqrt{3}$ 自 $19591$ 位（ $18$），`compare` 比较 $\sqrt{2}$ 与 $\sqrt{3}$ 自 $1133$ 位（ $11$），细化 $\sqrt{2}$ 到宽度 $1/4$ 自 $89$ 位（ $7$），`field(x^2-2,1)` 生成元在嵌入处的求值自 $4021$ 位（ $7$）；无理部分上的复运算为粗界： $1/(\sqrt{2} + i)$ 自 $4649$ 位（ $14$）， $(\sqrt{2} + i) + (\sqrt{2} + i)$ 自 $19591$ 位（ $10$）；非实值的最小多项式（分解为粗界）： $i$ 与 $3 + 4i$ 的最小多项式自 $2497$ 位与 $5037$ 位（ $5$ 与 $7$）；其中 $\sqrt{2} + \sqrt{3}$、 $3 + 4i$ 的最小多项式、 $1/(\sqrt{2} + i)$ 与 $(\sqrt{2} + i) + (\sqrt{2} + i)$ 的阈值高于默认的 $4096$ 位，所以默认上限下义务不强制这些结果，而库在默认上限下返回它们，负责人接受这一点，收紧留给 cas/0.5/V02/T05；消元次数精确： $(\sqrt{2} + i) \cdot i$ 为 $2$， $(\sqrt{2} + i) + (\sqrt{2} + i)$ 为 $4$，库在 `max_degree` 为 $1$ 与 $3$ 时拒绝、为 $2$ 与 $4$ 时返回；固定 `root(x^2 - 1/2, (0, 1))` 并计费一单位的实现满足 $1/\sqrt{2}$ 的义务，在默认代数数上限与 $3065$ 位下返回它；反例： $\sqrt{2}/0$、 $i/0$、零的倒数与 $0^{-1}$ 报告 `DivisionByZero`，无剩余工作量时先计费的 $\sqrt{2}/0$ 是计费失败的 `ResourceLimit`； $1/(0 + 0i)$ 在 $1$ 位时可以是 `ResourceLimit`，因为范数先于判零； $i$ 不是实数， $\sqrt{2}$ 是实数但不是有理数；`maxIntegerBits = 1` 时 $\sqrt{2}$ 的倒数的操作数超过上限，检查拒绝每个结果；`max_input_bytes = 0` 时带多项式的证书的变量名超过上限，检查拒绝，库亦然；在不同预算、状态或上限下返回不同证书的实现不满足义务；固定一个过大有效证书的实现与在库阈值和粗界之间报告 `ResourceLimit` 的实现都满足义务，规格不能检出 | `RealAlgebraic` 与 `ComplexAlgebraic` 的 `add`、`subtract`、`multiply`、`negate`、`is_zero`、`minimal_polynomial`、`reciprocal`、`divide`、`pow`、`from_rational`，`ComplexAlgebraic::conjugate` 与 `norm_squared`，`RealAlgebraic::compare` 与 `refine`、`ComplexAlgebraic::mathematically_equals`、`ComplexAlgebraic::from_real`（只陈述值，构造检查没有请求上下文的陈述）；`AlgebraicNumbers` 的 `zero_test`；`FieldElement::evaluate_embedding`；映射对象 `Narrowing` 与 `RationalValues`（`AlgebraicMatrix::convert` 与 `to_rational` 经它们映射） | 规格 `Casxi.Spec.AlgebraicNumbers` 的 229 条登记定理，主要有：证书与值 `AlgebraicNumbers.RealCert`、`RealCert.Valid`、`RealCert.value`、`RealCert.isValue_iff`、`RealCert.isValue_value`、`RealCert.value_mem`、`RealCert.value_irrational`、`RealCert.endpoints_not_root`、`RealCert.isAlgebraic_value`、`RealCert.exists_valid_of_isAlgebraic`、`RealCert.polynomial_eq_of_value_eq`、`ComplexCert`、`ComplexCert.Valid`、`ComplexCert.value`、`ComplexCert.value_eq_iff`、`ComplexCert.isAlgebraic_value`、`ComplexCert.exists_valid_of_isAlgebraic`；值的相等 `RealCert.compare_eq_lt_iff`、`RealCert.compare_eq_eq_iff`、`RealCert.compare_eq_gt_iff`、`RealCert.compare_swap`、`ComplexCert.mathematicallyEquals_iff`，请求上下文下的检查 `RealCert.compareCheck`、`RealCert.compareEstimate`、`ComplexCert.equalsCheck`、`ComplexCert.equalsEstimate`（`RealCert.compareCheck_not_rejects`、`ComplexCert.equalsCheck_not_rejects`）与成功义务 `RealCert.compare_of_implements`、`ComplexCert.mathematicallyEquals_of_implements`，它们蕴含部分正确性 `PartialAnswer`（`RealCert.compare_partialAnswer_of_implements`、`ComplexCert.mathematicallyEquals_partialAnswer_of_implements`；`PartialAnswer.eq`、`partialAnswer_charged`、`RealCert.compare_of_partialAnswer`、`ComplexCert.mathematicallyEquals_of_partialAnswer`）；最小多项式 `RealCert.minimalPolynomial_eq_minpoly`、`ComplexCert.minimalPolynomial`（`ComplexCert.minimalPolynomial_eq_minpoly`、`ComplexCert.minimalPolynomial_ofReal`）、`ComplexCert.Valid.retain`、`ComplexCert.minpoly_conj`，else 分支的例子 `onePlusSqrtTwoCert`、`sqrtTwoMixedCert`（`onePlusSqrtTwoCert_valid`）；细化 `RealCert.RefineContract`（`RealCert.refineContract_satisfiable`）；判零见 FLD-R04；运算 `Certifies`、`certifies_exists`、`invOp_eq_error_iff`、`divOp_eq_error_iff`、`powOp_eq_error_iff`、`powOp_zero_zero`、`RealCert.divideContract_eq_error_iff`、`RealCert.divideContract_ok_iff`、`RealCert.contracts_satisfiable`、`ComplexCert.divideContract_eq_error_iff`、`ComplexCert.divideContract_ok_iff`、`ComplexCert.contracts_satisfiable`；请求上下文的义务 `ImplementsContract`（上限的索引可以是任意类型；`ImplementsContract.chargedContract`、`ImplementsContract.budget`、`ImplementsContract.ok_eq`、`ImplementsContract.eq_of_calm`、`ImplementsContract.eq_of_sizes`、`ImplementsContract.eq_of_algSizes`、`ImplementsContract.not_alwaysRejects`、`ImplementsContract.not_alwaysRejects_alg`，可满足性 `implementsContract_charged`，唯一结果的族形式 `implementsContract_eq_iff`）及其单个状态下的推论 `ChargedContract`（`chargedContract_exists`、`chargedContract_certifies_ok`、`chargedContract_certifies_field_error`、`chargedContract_certifies_domain_first`、`chargedContract_certifies_of_within`）；度量与检查：代数数上限 `AlgebraicLimits` 与度量 `AlgSize`（`AlgSize.le_def`、`AlgSize.sup_def`、`AlgSize.within_sup`、`AlgSize.within_bot`、`AlgSize.Within.mono`、`AlgSize.within_ofSize`），检查 `algCheck`（`algCheck_not_rejects`、`algCheck_rejects_iff`、`algCheck_withBudget`），素数界 `wordPrimes`，`ratBytes`、`storedPolySize`（`storedPolySize_eq`）、`RealCert.size`、`RealCert.degree`、`RealCert.ratEstimate`、`ratPowSteps`、`ratPowPreflight`，界的构件 `ceilLog2`、`ratBytesBound`、`hornerBits`、`hornerPre`、`euclidDet`、`euclidLead`、`euclidMonic`、`euclidValues`、`euclidPre`、`resultantPre`、`sturmPre`，实数据与消元 `RealData`（`RealData.ofIrrational`、`RealData.polyImageMeasure`、`RealData.evenData`）、`Elimination`（`Elimination.roots`、`Elimination.newton`、`Elimination.factorization`）、`Enclosure`，实运算的 `RealCert.data`、`RealCert.pairSize`、`RealCert.addDegree` 与 `RealCert.addEstimate` 及其同类，检查 `RealCert.addCheck`、`RealCert.subtractCheck`、`RealCert.multiplyCheck`、`RealCert.divideCheck`、`RealCert.negateCheck`、`RealCert.reciprocalCheck`、`RealCert.powCheck`、`RealCert.refineCheck`、`RealCert.minimalPolynomialCheck`、`testCheck`；复运算的项 `RealTerm` 与 `ComplexTerm`（`ComplexTerm.powLoop`、`ComplexTerm.parts`），`ComplexCert.size`、`ComplexCert.pairSize`、`ComplexCert.addDegree` 与 `ComplexCert.addEstimate` 及其同类、`ComplexCert.normPre`、`ComplexCert.zeroPre`、`ComplexCert.minimalElimination`、`ComplexCert.eliminationFactors`、`ComplexCert.factorTests`、`ComplexCert.minimalPolynomialEstimate`、`ComplexCert.minimalPolynomialSize`，检查 `ComplexCert.addCheck`、`ComplexCert.subtractCheck`、`ComplexCert.multiplyCheck`、`ComplexCert.negateCheck`、`ComplexCert.conjugateCheck`、`ComplexCert.normSquaredCheck`、`ComplexCert.reciprocalCheck`、`ComplexCert.divideCheck`、`ComplexCert.powCheck`、`ComplexCert.minimalPolynomialCheck`，求值的 `NumberFieldEmbedding.elementSize`、`NumberFieldEmbedding.evaluateDegree`、`NumberFieldEmbedding.evaluateEstimate`、`NumberFieldEmbedding.evaluateCheck`；每个检查都登记了不拒绝定理（`RealCert.addCheck_not_rejects`、`RealCert.subtractCheck_not_rejects`、`RealCert.multiplyCheck_not_rejects`、`RealCert.divideCheck_not_rejects`、`RealCert.negateCheck_not_rejects`、`RealCert.reciprocalCheck_not_rejects`、`RealCert.powCheck_not_rejects`、`RealCert.refineCheck_not_rejects`、`RealCert.minimalPolynomialCheck_not_rejects`、`testCheck_not_rejects`、`ComplexCert.addCheck_not_rejects`、`ComplexCert.subtractCheck_not_rejects`、`ComplexCert.multiplyCheck_not_rejects`、`ComplexCert.negateCheck_not_rejects`、`ComplexCert.conjugateCheck_not_rejects`、`ComplexCert.normSquaredCheck_not_rejects`、`ComplexCert.reciprocalCheck_not_rejects`、`ComplexCert.divideCheck_not_rejects`、`ComplexCert.powCheck_not_rejects`、`ComplexCert.minimalPolynomialCheck_not_rejects`、`NumberFieldEmbedding.evaluateCheck_not_rejects`），复运算的项与实证书的度量一致（`RealCert.data_ofRat` 与 `RealTerm` 的 20 条定理，如 `RealTerm.eq_ofRat`、`RealTerm.addEstimate_ofCert`）；边 `RealCert.ofRat_valid`、`ComplexCert.ofReal_valid`、`ComplexCert.value_ofRat`、`NumberFieldEmbedding.embed_interpret`、`NumberFieldEmbedding.embed_root`、`NumberFieldEmbedding.embedding_certified`，求值的契约 `NumberFieldEmbedding.EvaluateContract`（`NumberFieldEmbedding.evaluateContract_iff`、`NumberFieldEmbedding.evaluateContract_satisfiable`）与义务 `NumberFieldEmbedding.EvaluateImplements`（对每个满足 `NumberFieldEmbedding.StoredEmbedding` 的所存证书；`NumberFieldEmbedding.evaluateImplements_satisfiable`、`sqrtTwo_storedEmbedding`、`iField_storedEmbedding`），`from_rational` 的检查 `RealCert.fromRationalCheck` 与 `ComplexCert.fromRationalCheck`（`RealCert.fromRationalCheck_not_rejects`、`ComplexCert.fromRationalCheck_not_rejects`；`ComplexCert.ofRat_size_bounds`：结果的度量覆盖库所复核的 $q$ 与 $0$ 的实证书）；矩阵域 `ComplexCert.isReal_iff`、`ComplexCert.isRational_iff`，映射对象 `Polynomials.MatrixDomain`（`Polynomials.MatrixDomain.contains`）、`Polynomials.narrowingOp` 与 `Polynomials.rationalValuesOp`（`Polynomials.narrowingOp_real_iff`、`Polynomials.rationalValuesOp_mapped_iff`），检查 `Polynomials.narrowingCheck` 与 `Polynomials.rationalValuesCheck`（`Polynomials.narrowingCheck_not_rejects`、`Polynomials.rationalValuesCheck_not_rejects`；值的度量覆盖虚部的判零：`AlgebraicNumbers.ComplexCert.parts_size_le`），见证 `Polynomials.narrowing_stated_witness`、`Polynomials.rationalValues_stated_witness`；见证 `sqrtTwo_not_canonical`、`sqrtTwo_compare_witness`、`minimalPolynomial_witness`、`complexMinimalPolynomial_witness`、`sqrtTwo_arithmetic_witness`、`realDivisionByZero_witness`、`sqrtTwo_divide_charged`、`complex_arithmetic_witness`、`complexDivisionByZero_witness`、`conjugate_witness`、`mathematicallyEquals_witness`、`domainTest_witness`、`sqrtTwo_embedding_witness`、`sqrtTwo_evaluate_witness`，请求上下文下 `sqrtTwo_size_witness`、`sqrtTwo_data`、`sqrtThree_data`、`sqrtThreeCert_valid`、`sqrtTwo_reciprocal_estimate`、`sqrtTwo_reciprocal_implementsContract`、`sqrtTwo_reciprocal_must_return`、`sqrtTwo_reciprocal_charged_witness`、`sqrtTwo_reciprocal_not_alwaysRejects`、`sqrtTwo_negate_must_return`、`sqrtTwo_square_must_return`、`sqrtTwo_pow_two_must_return`、`sqrtTwo_add_sqrtThree_must_return`、`ratPow_two_thirds_must_return`、`sqrtTwo_divide_zero_must_fail`、`sqrtTwo_compare_sqrtThree_must_return`、`sqrtTwo_refine_must_return`、`sqrtTwo_minimalPolynomial_must_return`、`realEliminationDegree_witness`、`complex_estimate_witness`、`iCert_add_must_return`、`iCert_multiply_must_return`、`iCert_multiply_implementsContract`、`iCert_conjugate_must_return`、`iCert_normSquared_must_return`、`iCert_reciprocal_must_return`、`complexZero_reciprocal_must_fail`、`iCert_divide_zero_must_fail`、`iCert_pow_two_must_return`、`complexDivide_must_return`、`iCert_mathematicallyEquals_must_return`、`iRoot_minimalPolynomial_must_return`、`complexMinimalPolynomial_estimate`、`iCert_minimalPolynomial_must_return`、`complexMinimalPolynomial_must_return`、`minimalPolynomial_factorTests_witness`、`complexEliminationDegree_witness`、`evaluate_estimate_witness`、`sqrtTwo_evaluate_must_return`、`iField_evaluate_must_return`，无理部分上的复运算 `sqrtTwoPlusI_valid`、`sqrtTwoPlusI_size`、`sqrtTwoPlusI_reciprocal_estimate`、`sqrtTwoPlusI_reciprocal_must_return`、`sqrtTwoPlusI_add_estimate`、`sqrtTwoPlusI_add_must_return`，`from_rational` 的 `realFromRational_must_return`、`complexFromRational_must_return`。各入口的检查：`RealAlgebraic::add`、`subtract`、`multiply` 与 `divide` 用 `RealCert.addCheck`、`RealCert.subtractCheck`、`RealCert.multiplyCheck` 与 `RealCert.divideCheck`，`negate`、`reciprocal`、`pow` 与 `refine` 用 `RealCert.negateCheck`、`RealCert.reciprocalCheck`、`RealCert.powCheck` 与 `RealCert.refineCheck`；`ComplexAlgebraic::add`、`subtract`、`multiply`、`negate`、`conjugate`、`norm_squared`、`reciprocal`、`divide` 与 `pow` 用 `ComplexCert.addCheck` 及其同类；`evaluate_embedding` 用 `NumberFieldEmbedding.evaluateCheck`，取域所存的嵌入证书；以上都在 `ImplementsContract` 之下（求值经 `NumberFieldEmbedding.EvaluateImplements`），都是代数数上限下的 `algCheck`。最小多项式用 `RealCert.minimalPolynomialCheck` 与 `ComplexCert.minimalPolynomialCheck`，`compare` 与 `mathematically_equals` 用 `RealCert.compareCheck` 与 `ComplexCert.equalsCheck`，都在唯一结果的 `ImplementsContract` 之下；判零用 `testCheck`，`from_rational` 用 `RealCert.fromRationalCheck` 与 `ComplexCert.fromRationalCheck`（结果为 `ofRat q`），映射对象 `Narrowing` 与 `RationalValues` 用 `Polynomials.narrowingCheck` 与 `Polynomials.rationalValuesCheck`（结果为 `Polynomials.narrowingOp` 与 `Polynomials.rationalValuesOp` 的结果），都在 `Fields.Implements` 之下。其余定理名见契约 Specification correspondence 的代数数各行。精化由 cas/0.5/V02/T05 登记，须证明陈述的度量覆盖代码的检查；登记之前代数数的运算是未闭合的遗留依赖 | `tests/algebra/real_algebraic.rs`、`tests/algebra/complex_algebraic.rs`、代数矩阵消元的用例 |
| FLD-R14 | 整数作为系数环：元素是任意大小的整数，本身即规范表示，没有父结构值；加、减、乘与取负是环运算；精确除法 $a / b$ 在 $b = 0$ 时（包括 $0 / 0$）是定义域错误 `DivisionByZero`， $b \mid a$ 时返回商，否则是结果状态“不整除”（`inexact`），既不是错误也不舍入；GCD 非负，整除两个输入并被每个公因子整除， $\gcd(0, 0) = 0$；LCM 为 $\lvert a b \rvert / \gcd(a, b)$，有零操作数时为 $0$；单位只有 $\pm 1$；判零精确。到有理数、剩余类环、素域与有限扩域的典范映射都把 $n$ 映为 $n \cdot 1$；从 $\mathbb Z$ 出发的环同态唯一，所以从 $\mathbb Z$ 出发的每对平行路径交换；整数矩阵逐项映到有理矩阵与行列式交换，整数矩阵类型的运算不在本需求内。在请求上下文下，运算先计费并复核操作数，再判零除数，最后检查结果大小（Error priorities 第 1 条，没有素域那样的例外）；整数 $z$ 的度量是 $\lvert z \rvert$ 的位长 $b$ 对 `maxIntegerBits`（零为 0 位，而有理数的零为 1 位），存储为一个节点与 $\lceil b/8 \rceil + 8$ 字节（与 `integer::cost` 相同），一起检查的整数存储相加；和与差的估计为 $\max(b_1, b_2) + 2$ 位，积为 $\max(b_1 + b_2, 2)$ 位（限于整数的有理数预检），精确除法为 $\max(b_1 + 1, b_2 + 1)$ 位（同时覆盖整数商与有理数路径的粗界），GCD 只复核两个操作数，LCM 计算 $(a / g) \cdot b$ 并陈述这一乘积的估计；在不低于陈述度量的上限下、计费成功时必须返回定义域的结果 | 正例： $12 / (-4) = -3$； $\gcd(-12, 18) = 6$ 在 `maxIntegerBits` 不小于 5、2 个节点与 18 字节（操作数的度量）且计费成功时必须返回，库恰自这些上限返回； $\gcd(0, 0) = 0$；整数 $-3$ 映入 $\mathbb Z/5$ 为 $2$；反例： $7 / 2$ 不是错误，而是结果状态“不整除”； $5 / 0$ 与 $0 / 0$ 是 `DivisionByZero`，无剩余工作量时先计费的实现报告计费失败的 `ResourceLimit`；`maxIntegerBits` 为 4 时 $\gcd(-12, 18)$ 不返回值（ $18$ 有 5 位，属于输入复核） | 计划中：cas/0.5/F01/T07 实现的整数系数环（含精确除法及其结果状态）；现有对应：casxi-cas `src/algebra/integer.rs` 的 `gcd`、`lcm` 与 `extended_gcd`，到有理数的 `Rational::from_integer`，到剩余类环的 `Congruence::new`，到素域的映射对象 `IntegerResidues` | 规格 `Casxi.Spec.IntegerRings`（新模块，不导入 `Mathlib.Algebra.CharP.Algebra`）：规范形 `IntegerRings.integers`；判零 `intIsZero`（`intIsZero_sound`、`intIsZero_ne_unknown`）；单位 `isUnit_iff`；GCD 与 LCM `gcdOp`、`lcmOp`（Mathlib 的 `NormalizedGCDMonoid ℤ`；`gcdOp_nonneg`、`gcdOp_zero_zero`、`lcmOp_zero`）；精确除法 `Quotient`（`exact`、`inexact`）与 `exactDivOp`（`exactDivOp_eq_exact_iff`、`exactDivOp_eq_inexact_iff`、`exactDivOp_eq_error_iff`）；度量 `intBits`、`intSize`；请求上下文下的检查 `IntOp.check`、`exactDivCheck`、`gcdCheck`、`lcmCheck`（由 `Fields.SizeCheck.ofSizes` 构成，各有 `_not_rejects` 定理）与义务 `IntOpImplements`、`ExactDivImplements`、`GcdImplements`、`LcmImplements`（`Fields.Implements` 的形式，没有零优先的合取项）；映射 `intRationals`（`intRationals_apply`）、已登记的 `Polynomials.intResidues`（`intResidues_total`）与唯一性 `ringHom_eq_cast`；行列式的交换 `det_map`；见证覆盖每个错误与结果状态、必须返回（如 `gcd_must_return`）、资源上限与上下文失败 | 见证类别（默认，待负责人回答，见 [版本 4 的决定](#版本-4-的决定)）：GCD、LCM 与到剩余类环的映射为类 (i)，在现有对应函数上按陈述上限运行，结果见 [v4 的见证与库](#v4-的见证与库)（到有理数的转换 `Rational::from_integer` 不带上下文，不作检查）；精确除法与环运算为类 (ii)，由 cas/0.5/F01/T07 在陈述上限下作为验收测试运行 |
| FLD-R15 | 剩余类环 $\mathbb Z/n$：父结构由模数 $n \ge 1$ 确定，由整数模数构造时 $n \le 0$ 是 `OutsideDomain`（与整数函数相同）； $\mathbb Z/1$ 是零环， $0 = 1$ 是单位，逆为 $0$。元素是最小非负代表 $0 \le a \lt n$，规范且唯一，判零精确； $a$ 是单位当且仅当 $\gcd(a, n) = 1$。求逆对单位给出逆；非零的非单位给出结果状态 `nonUnit d`， $d = \gcd(a, n)$ 是 $n$ 的真因子， $1 \lt d \lt n$，既不是错误也不是零； $n \gt 1$ 时零的逆、以零为除数与零的负幂是 `DivisionByZero`（零的规则，默认，待负责人回答），在计费与输入复核之后、Euclid 算法之前判出；除法与负幂沿用除数与底数的逆的结果； $a^0 = 1$，包括 $0^0$。不同模数的元素运算报告 `VariableMismatch`，先于零除数。 $\mathbb Z/p$ 与机器字素域 $\mathbb F_p$ 是同一 `ZMod p` 上的不同父结构，之间没有同态图的边：两者的和、差、积与每个单位的逆相同，零的逆不同（素域为 `invariant`）。在请求上下文下先计费并复核代表与模数（作为一起检查的整数）；和、差与取负没有估计；积是整数乘积再取余的单一路径，估计 $b_1 + b_2$ 位；求逆是整数函数所用的扩展 Euclid 算法，作用于 $(a \bmod n, n)$，有六个活动值，估计为 $b + 2$ 位、6 个节点与 $6 (\lceil b/8 \rceil + 8)$ 字节（ $b$ 为 $n$ 的位数）：余因子符号交替、绝对值递增且都不超过 $n$，所以每次乘积的预检至多 $b + 1$ 位、差至多 $b + 2$ 位；幂按 $\lvert e \rvert$ 的二进制位乘方，每次乘积估计 $2 b$ 位，负指数先计入求逆的估计；指数以 $\lvert e \rvert$ 的位数对 `maxIntegerBits` 检查，`max_exponent` 不适用。计费不依赖上限：`integer::multiply_mod` 在两因子位数之和超过 `max_integer_bits` 时改走移位相加，计费随上限变化，不是文档算法 | 正例： $\mathbb Z/7$ 中 $3^{-1} = 5$，在 `maxIntegerBits` 不小于 5、6 个节点与 54 字节且计费成功时必须返回（库自 5 位、6 个节点与 53 字节返回）； $\mathbb Z/11$ 中 $3^{-2} = 5$ 自 8 位、6 个节点与 54 字节起必须返回（库自 6 位）； $\mathbb Z/9$ 中 $6$ 为 `nonUnit 3`、 $\mathbb Z/6$ 中 $4$ 为 `nonUnit 2`，分别自 6 位与 5 位、6 个节点与 54 字节起必须返回，库在这些上限下返回无逆元（`None`）； $\mathbb Z/1$ 中 $5^{-1} = 0$、 $5^3 = 0$， $\mathbb Z/9$ 中 $0^0 = 1$； $2^{100000} \bmod 1000003$ 在默认上限下返回（指数按位数检查，库亦然）；反例： $\mathbb Z/7$ 中 $3^{-1}$ 在 4 位时检查可以拒绝（估计 5 位，库报告 `ResourceLimit`）； $\mathbb Z/9$ 中 $0^{-1}$ 是 `DivisionByZero`，不是 `nonUnit 9`；模数不同的两个元素相除报告 `VariableMismatch`，即使除数为零；`integer::modular_power(6, -1, 9)` 报告 `OutsideDomain`，它是整数函数，不是剩余类环的负幂 | 计划中：cas/0.5 没有实现任务，属于 [目标范围](../../plans/cas-target-scope.md) F 域的 F2；现有对应：casxi-cas `src/algebra/integer.rs` 的 `modular_inverse`、`modular_power` 与 `Congruence::new`（整数函数，结果不同于剩余类环：零的逆为 `None`，非单位的负幂为 `OutsideDomain`；规格不声称它们满足剩余类环的义务，只以它们的检查核对陈述的度量） | 规格 `IntegerRings.residues`（即已登记的 `Fields.primeField n`）、构造 `residueModulus`（ $n \le 0$ 时为 `rejected`；`residueModulus_eq_rejected_iff`）、`isUnit_iff_gcd`；求逆 `ResidueInverse`（`unit`、`nonUnit`）与 `residueInverseOp`（`residueInverseOp_unit`、`residueInverseOp_nonUnit`、`residueInverseOp_proper`、`residueInverseOp_zero`、`residueInverseOp_one`），零的规则只在 `residueZeroInverse` 一处定义，Mathlib 对非单位给出的零值“逆”不出现在陈述中；除法 `residueDivOp` 与幂 `residuePowOp`；不同模数 `ResidueTagged`（`ResidueTagged.mismatch_first`）；与素域的一致 `residues_agree_primeField`；请求上下文下的检查 `residueMulCheck`、`residueInverseEstimate`、`residueInverseCheck`、`residuePowCheck` 与义务 `ResidueMulImplements`、`ResidueInverseImplements`、`ResiduePowImplements`；见证在 $\mathbb Z/6$、 $\mathbb Z/7$、 $\mathbb Z/9$、 $\mathbb Z/11$ 与 $\mathbb Z/1$ 上覆盖每个结果状态、错误、资源上限（如 4 位时的 $3^{-1}$）与不相容 | 类 (i)：单位的逆、幂与约化在 `modular_inverse`、`modular_power` 与 `Congruence::new` 上按陈述上限运行，非单位只核对“无逆元”；逆的估计另以扫描核对（ $2 \le n \le 400$ 的每个代表、300 对相邻 Fibonacci 数、640 个 33 至 512 位的伪随机模数：库所需的最少位数在 $b$ 与 $b + 2$ 之间，节点至多 6，字节不超过陈述的界）；类 (iii)：非单位所带的因子、零的规则与不相容没有实现与对应函数，留到目标范围的 F2 |
| FLD-R16 | 有限扩域 $\mathbb F_q$， $q = p^d$：父结构由特征 $p$（任意大小的素数）、 $\mathbb F_p$ 上的首一不可约模多项式 $f$（ $d = \deg f \ge 1$）与选取 $f$ 的规则及其版本的标签确定，三者都相等时才是同一父结构；构造时 $p$ 不是素数、 $f$ 不首一或可约为 `OutsideDomain`， $f$ 的次数对 `max_degree` 检查；每个素数都按同样的检查接受，对 $p$ 不设机器字区域（默认，待负责人回答）。元素是 $\mathbb F_p$ 上次数低于 $d$、系数为最小非负代表的多项式（任一代表模 $f$ 的余式），规范且唯一，判零精确；域有 $p^d$ 个元素；与 Mathlib 的 `GaloisField p d` 只有非规范的同构，只用于桥接定理。和与差逐系数取模 $p$；积是逐系数取模 $p$ 的乘积再以长除法模 $f$；非零元 $e$ 的逆由 $\mathbb F_p[x]$ 上对 $e$ 与 $f$ 的扩展 Euclid 算法给出；零的逆、以零为除数与零的负幂是 `DivisionByZero`，在计费与输入复核之后、Euclid 算法之前判出；幂按二进制乘方，指数按位数检查。不同扩域的元素运算报告 `VariableMismatch`，先于零除数，包括 $p$ 与 $f$ 相同而规则标签不同的情形；次数为 1 的扩域与机器字素域是不同的父结构；定义数据不同的扩域之间只经显式同构映射（给出生成元的像，即源模多项式在目标中的根，构建时检查）。度量：次数对 `max_degree`，稠密长度（元素至多 $d$ 个单元，未约化的积 $2d - 1$ 个）对 `max_factor_cells`，系数位数（至多 $p$ 的位数，约化前的系数积至多其两倍）对 `maxIntegerBits`，存储为每个系数一个节点与按整数计的字节；求逆以文档扩展 Euclid 算法的各步为估计。模多项式的选取规则、Frobenius、迹、范数、元素阶与不可约性检验不在本需求内；构造的素性与不可约检验没有陈述的度量 | 正例： $\mathbb F_4 = \mathbb F_2[x]/(x^2 + x + 1)$ 中 $x \cdot x = x + 1$、 $x^{-1} = x + 1$，有 4 个元素；反例： $0^{-1}$ 是 `DivisionByZero`； $\mathbb F_2[x]/(x^2 + x + 1)$ 与 $\mathbb F_3[x]/(x^2 + 1)$ 的元素相乘，以及 $p$ 与 $f$ 相同而规则标签不同的两个域的元素相乘，都报告 `VariableMismatch`；在 $\mathbb F_2$ 上以 $x^2 + 1 = (x + 1)^2$ 构造报告 `OutsideDomain`；次数为 1 的 $\mathbb F_5[x]/(x - 2)$ 不是机器字素域 $\mathbb F_5$ | 计划中：cas/0.5 没有实现任务，属于目标范围 F 域的 F1；现有对应：无（机器字素域 `finite::Field` 只有次数 1，且模数小于 $2^{32}$） | 规格 `Casxi.Spec.FiniteFields`：`FiniteExtension`（特征及其素性、模多项式、首一、不可约与规则标签）、`FiniteExtension.Carrier`（`AdjoinRoot f`）、`Element` 与规范形 `canonical`（`Element.interpret_injective`、`Element.interpret_surjective`）、判零 `isZero`（`isZero_sound`、`Element.interpret_eq_zero_iff`）、`card`、桥接 `toGaloisField`、素域的包含 `primeInclusion`、相容 `Compatible`（`compatible_iff_eq`）、带域标记的运算 `Tagged`（`Tagged.mismatch_first`）、构造 `build`（无效数据为 `rejected`）、显式同构 `isoOfRoot`；运算 `inverseOp`、`divOp`、`powOp` 的 `Option` 层与操作层（`inverseOp_eq_error_iff`、`inverseOp_mul`），请求上下文下的检查 `mulCheck`、`inverseCheck` 与 `Implements` 义务；见证在 $\mathbb F_4$ 上（`irreducible_F4`）覆盖每个结果与错误、两种不相容，以及次数为 1 的扩域 | 类 (iii)：没有实现与对应函数，全部见证留到目标范围的 F1 |
| FLD-R17 | 分式域作为系数域：每个判零精确的系数域 $K$（有理数、数域、素域、有限扩域与微分域塔的各层）上的单变量 $K(t)$，以及有理数上多项式环的 $\mathbb Q(t_1, \ldots, t_k)$（受限多元有理函数去掉排除条件后的元素）。元素是既约分式：分子分母互素、分母首一（多元按环序），零为 $0/1$，规范且唯一（FLD-R10）；判零看分子，在精确的 $K$ 上精确。加、减、乘、除、求逆与整数幂是分式域的运算，以共享算法的首一 GCD 约分；除数为零、零的逆与零的负幂是 `DivisionByZero`；系数域或变量不同的分式先报告 `VariableMismatch`，再判零除数。映射：常数 $K \to K(t)$ 与多项式 $K[t] \to K(t)$ 是全同态；沿 $K \to L$ 的逐系数映射在每个系数都在定义域内且分母的像非零时有定义，否则为结果状态 `notInDomain`。对齐： $\mathbb Z$ 的分式域是 $\mathbb Q$；一元的多元有理函数就是 $K(t)$；有理数上 `RationalFunction` 与 `MultiRationalFunction` 的域元素只是既约分式，排除条件另存（FLD-R10）。在请求上下文下，检查度量分子分母的次数、项数与存储，系数的度量是检查的参数，由精化绑定到系数域（如数域所存嵌入的度量）；约分按系数域的 GCD 估计：有理数与数域用已陈述的 GCD 检查，其余用文档 Euclid 算法的各步 | 正例：有理数上 $(x^2 - 1)/(x - 1) = x + 1$，条件 $x - 1 \ne 0$ 另存而不属于域元素，库的 `RationalFunction` 在 3 位、9 个节点与次数 2 下返回它； $\mathbb Q(\sqrt 2)(t)$ 中 $(t - a)^{-1} = 1/(t - a)$；反例： $1/0$ 是 `DivisionByZero`； $\mathbb Q(t)$ 与 $\mathbb Q(\sqrt 2)(t)$ 的元素相加，以及 $\mathbb Q(t)$ 与 $\mathbb Q(s)$ 的元素相除（即使除数为零），都报告 `VariableMismatch` | 现有：有理数上的 `RationalFunction`（ $\mathbb Q(t)$）与 `MultiRationalFunction`（ $\mathbb Q(t_1, \ldots, t_k)$）；计划中：其他系数域上的 $K(t)$ 由 cas/0.5/F01/T06 实现，微分域塔的各层由 cas/0.5/F01/T08 使用，父结构的身份由 cas/0.5/F07/T05 编码 | 规格 `Casxi.Spec.FieldExtensions` 的分式域部分：载体为已登记的 `Polynomials.rationalFunctions K`、`Polynomials.reducedFractions` 与 `Polynomials.mvRationalFunctions K m`（不改）；运算 `FracOp`（加、减、乘、除）、`fracInverseOp`、`fracPowOp`，判零 `fracIsZero`（`fraction_eq_zero_iff`、`fracIsZero_sound`）与不相容先于零除数的定理；映射 `fracConstants`、`fracPolynomials`、`mapFraction`；对齐 `intFraction_rationals`、`mvRationalFunctions_univariate`；以系数度量为参数的检查 `fracCheck` 与 `Implements` 义务；桥接 `ratAlgebra_eq`：导入 `FiniteFields` 或 `FieldExtensions` 后，`Algebra ℚ (FractionRing ℚ[X])` 解析为 `DivisionRing.toRatAlgebra`，与已登记模块所见的 `OreLocalization.instAlgebra` 相等，新陈述经 `algebraMap` 写有理常数 | 类 (i)： $\mathbb Q(t)$ 的必须返回见证在 `RationalFunction` 上按陈述上限运行（结果见 [v4 的见证与库](#v4-的见证与库)）；多元的 $\mathbb Q(t_1, \ldots, t_k)$ 只有对齐定理，没有在上限下的见证；类 (ii)：其他系数域上的 $K(t)$ 由 cas/0.5/F01/T06 作为验收测试运行 |
| FLD-R18 | 数域的公共扩域：对有限个数域 $F_1, \ldots, F_k$（各带最小多项式与嵌入），结果是库的一个数域 $K$ 及每个成员的像 $\alpha_i \in K$： $\alpha_i$ 是 $F_i$ 最小多项式的根， $K$ 的嵌入把 $\alpha_i$ 映为 $F_i$ 的嵌入，诸 $\alpha_i$ 在 $\mathbb Q$ 上生成 $K$。由此每个成员恰有一个与嵌入相容的包含 $F_i \to K$（把生成元映为 $\alpha_i$）； $K$ 的次数不超过各成员次数之积；空族给出次数 1 的域；每个有限族都有公共扩域。 $K$ 本身是数域，其元素、运算、检查与判零即 FLD-R01、FLD-R02、FLD-R04 与 FLD-R05 的规则；结果的身份是它自己的定义数据加上成员表与各像。成员只经嵌入相容：最小多项式相同而嵌入不同的成员不被等同。公共扩域不唯一：在请求上下文下，实现在任何状态与上限之前固定一个有效的公共扩域，在全部上限下对它满足义务（代数数的形式，默认，待负责人回答）；检查复核各成员，以次数之积对 `max_degree`，以代数数的检查度量本原元的最小多项式，次数之积不低于 $2^{32}$ 时可以拒绝每个值；必须返回的见证在不低于所固定结果的度量的上限下成立。契约记载的本原元构造（按固定次序取最小的 $c$ 使 $\theta_1 + c \theta_2$ 生成两者，逐个成员迭代）是文档算法，不是义务 | 正例： $x^2 - 2$ 取嵌入 $\sqrt 2$ 与取嵌入 $-\sqrt 2$ 的两个数域的公共扩域可以是 $\mathbb Q(\sqrt 2)$，像为 $a$ 与 $-a$； $\mathbb Q(\sqrt 2)$ 与 $\mathbb Q(\sqrt 3)$ 的公共扩域次数为 4，例如 $\mathbb Q(\theta)$， $\theta = \sqrt 2 + \sqrt 3$，最小多项式 $x^4 - 10 x^2 + 1$，像 $(\theta^3 - 9 \theta)/2$ 与 $(11 \theta - \theta^3)/2$：库的 `NumberField::new` 在默认上限下接受这一数据（自 18 位、15 个节点、105 字节与 16 个分解单元），两个像的平方分别为 $2$ 与 $3$、嵌入分别为 $\sqrt 2$ 与 $\sqrt 3$；空族给出 $\mathbb Q$；反例：像在 $K$ 的嵌入下不等于成员嵌入的结果无效，如在嵌入为 $\sqrt 2$ 的 $\mathbb Q(\sqrt 2)$ 中把嵌入为 $\sqrt 2$ 的成员的生成元映为 $-a$；与嵌入相容的包含只有一个 | 计划中：cas/0.5/F01/T06 实现的公共扩域构造；现有对应：`NumberField::new` 与 `FieldElement` 的运算和嵌入（核对结果的定义数据） | 规格 `FieldExtensions.CommonExtension`（域、各像、根、嵌入相容与生成）、`CommonExtension.inclusion`（`inclusion_root`、`embed_comp_inclusion`、`inclusion_unique`、`rat_comp_inclusion`）、`CommonExtension.degree_le`、`exists_commonExtension`（每个有限族）、`ofIntegral`（`embed_ofIntegral`）；构造的义务 `CommonImplements`（`AlgebraicNumbers.ImplementsContract` 的形式，估计由成员给出，次数之积处的机器字区域沿用 `AlgebraicNumbers.wordPrimes`）；见证 `sqrtTwoPair`、空族、 $\sqrt 2$ 与次数 1 的域，以及 $\mathbb Q(\sqrt 2)$ 与 $\mathbb Q(\sqrt 3)$ 的抽象必须返回见证（以结果的度量为条件，同 `AlgebraicNumbers.sqrtTwo_reciprocal_must_return`） | 类 (i)：定义数据（ $\mathbb Q(\sqrt 2)$ 的两个嵌入， $\mathbb Q(\theta)$ 及其两个像与嵌入）在 `NumberField::new` 与 `FieldElement` 上运行；类 (ii)：构造本身由 cas/0.5/F01/T06 作为验收测试运行 |
| FLD-R19 | 微分域塔 $C(x)(t_1) \cdots (t_n)$：第 0 层是常数域 $C$（cas/0.5 中为 $\mathbb Q$）上的 $C(x)$，导子 $d/dx$， $x' = 1$；每一步在下层 $K$ 上以表项加入生成元 $t$： $\log u$（ $u \in K$ 非零， $t' = u'/u$）或 $\exp u$（ $u \in K$， $t' = u' t$），新层是 $K[t]$ 的分式域，导子是下层导子在给定 $t'$ 下的唯一扩张；原始步 $t' = a$ 不是表项。元素是最高生成元的有理函数，系数在下层（单变量视图），每层的规范形是 $K(t)$ 的既约分式（FLD-R17），判零看分子，在 $\mathbb Q$ 上精确。构造一步的结果状态：`built`（新层没有下层以外的常数）；`dependent c`（新层中有不在下层的常数 $c$，状态带出 $c$）；`undecided`（总是可靠，处处容许，默认，待负责人回答）；对数的自变量为零时构造报告 `OutsideDomain`。全部为 `built` 的塔的常数恰为 $C$； $\mathbb Q(x)$ 上的塔与 $x, t_1, \ldots, t_n$ 的多元有理函数同构（把 $x$ 与各生成元映为变量）；导子与单变量视图是塔的结构，不属于共享接口。在请求上下文下，构造以“在任何状态与上限之前固定结果”的义务陈述，检查度量每层的次数、项数与存储，不增加上限 | 正例： $\mathbb Q(x)$ 为 `built`； $(1/x)' = -1/x^2$； $\mathbb Q(x)$ 上 $\log 2$ 为 `dependent`，常数为 $t$（ $t' = 0$）； $\log x$ 之后 $\log(x^2)$ 为 `dependent`，常数 $t_2 - 2 t_1$； $\exp x$ 之后 $\exp(2x)$ 为 `dependent`，常数 $t_2 / t_1^2$；反例： $\log 0$ 是 `OutsideDomain`；`undecided` 在任何一步都被接受，不是错误；对 $\log 2$ 报告 `built` 的实现不满足契约（ $t$ 是新的常数） | 计划中：cas/0.5/F01/T08 实现的微分域塔（导子表、单变量视图与构造时的检查）；现有对应：`RationalFunction::derivative`（第 0 层的导子） | 规格 `Casxi.Spec.DifferentialTowers`：`Level`（域与 `Derivation ℤ`）、`Level.step`、`Level.gen`、`Level.canonical`（`Polynomials.rationalFunctions`）、`Level.inclusion`，导子的扩张 `extend`（`extend_algebraMap`、`extend_unique`），表项 `Entry`（`log`、`exp`），`StepOutcome`（`built`、`dependent`、`undecided`）及其可靠性 `StepOutcome.Sound`，构造的义务 `StepContract`，`containConstants_trans`，全部为 `built` 时的常数 `built_constants`，`primitive_dependent`、`exp_dependent`，平面视图 `flatEquiv`；见证 `levelX_built` 与上述三个 `dependent` 步、 $\log 0$ 为 `rejected` 与 `undecided` 的可靠性 | 类 (i)：第 0 层的导子在 `RationalFunction::derivative` 上运行（ $(1/x)'$ 于 3 位、3 个节点与次数 2 返回）；类 (ii)：表项与构造由 cas/0.5/F01/T08 作为验收测试运行 |
| FLD-R20 | 新父结构的身份与同态图：父结构只按定义数据判等，不按同构。 $\mathbb Z$ 没有父结构值； $\mathbb Z/n$ 由 $n$ 确定； $\mathbb F_q$ 由 $p$、 $f$ 与规则标签确定，次数为 1 的扩域不是机器字素域； $K(t)$ 由系数域与变量确定；公共扩域是数域，另带成员表与各像；塔的层由下层与其生成元的表项确定。新边都是全同态： $\mathbb Z \to \mathbb Z/n$、素域到扩域、数域到公共扩域、系数域到其分式域、 $K[t] \to K(t)$ 与塔的层到上一层；每对新的平行路径有交换定理：从 $\mathbb Z$ 出发的路径由同态的唯一性交换， $\mathbb Q \to F_i \to K$ 等于 $\mathbb Q \to K$， $F_i \to K \to \mathbb C$ 等于 $F_i$ 的嵌入，塔的层经上一层与直接映入平面视图一致。 $\mathbb Z/p$ 与 $\mathbb F_p$ 之间没有边，以值一致的定理代替；没有边回到出发的域，图仍无环 | 正例：整数 $-2$ 经 $\mathbb Q$ 与 $\mathbb Q(\sqrt 2)$ 映入 $\mathbb Q(\theta)$，与经 $\mathbb Q$ 直接映入得同一元素；成员 $\mathbb Q(\sqrt 3)$ 的生成元经包含与 $K$ 的嵌入得 $\sqrt 3$；反例： $\mathbb Z/7$ 的 $3$ 与 $\mathbb F_7$ 的 $3$ 不能直接运算（不同父结构）；规则标签不同的两个 $\mathbb F_4$ 不被等同 | 现有边的入口见契约的 Homomorphism graph；新边的入口随各域由 cas/0.5/F01/T05–T08 实现；父结构的身份由 cas/0.5/F07/T05 编码 | 加边的模块各自给出：`IntegerRings.ringHom_eq_cast`（从 $\mathbb Z$ 出发的每个环同态都是 $n \cdot 1$）、`IntegerRings.residues_agree_primeField`、`FiniteFields.FiniteExtension.primeInclusion`、`FieldExtensions.CommonExtension.rat_comp_inclusion` 与 `embed_comp_inclusion`、`FieldExtensions.fracConstants` 与 `fracPolynomials`、`DifferentialTowers.Level.inclusion` 与 `flatEquiv` 的交换定理；父结构的比较 `FiniteFields.FiniteExtension.compatible_iff_eq` 与 `IntegerRings.ResidueTagged.mismatch_first` | 定理；交换测试由各域的实现任务按 cas/0.5/F01/T01 的性质测试义务运行 |

活性与性能要求不适用：运算是有限的纯函数，时间上界不在证明范围内。

## 契约对应

casxi-cas 的 `docs/conventions/coefficient-fields.md` 是上述需求的英文契约正文，按需求列出对应章节如下（章节名为契约中的英文标题）。契约另有 Specification correspondence 一节，逐条列出契约条款对应的 Lean 定义与定理名，以及规格未覆盖的条款。版本 1 在本节对 FLD-R12 所作的澄清已并入版本 2 的 FLD-R12 与 [版本 2 的差异](#版本-2-的差异)。

| 需求 ID | 契约章节 | 说明 |
| --- | --- | --- |
| FLD-R01 | Domains 及其 Rationals、Machine-word prime fields、Number fields、Univariate polynomials、Multivariate polynomials 小节；Specification correspondence 及其 Clauses the specification does not cover 的 Stored entries | 各域的 Rust 类型、规范形、存储表示与 Lean 解释；`BTreeMap` 形式的条目不变式是精化的表示不变式 |
| FLD-R02 | Errors（Error kinds、Error priorities）；各域小节的 Inverse and division；Shared univariate interface 的 Error kinds、Behaviour preservation 与 Differential tests；Current deviations；Specification correspondence 的素域例外一行；Algebraic numbers 的 Request context | `FieldError` 与 `ErrorKind` 的对应及优先级。素域单变量多项式除以零多项式按本需求报告 `DivisionByZero`，这是共享单变量接口唯一预定的行为变化：检查仍在任何计费之前，不计工作量，差分测试对这一输入要求新代码报告 `DivisionByZero`；因公开行为不变，API changes 不列此项。素域元素求逆仍是 `invariant`。素域实现对零操作数与零除数不计费是 Error priorities 第 1 条的规则，规格以义务 `Fields.PrimeInverseImplements` 与 `Polynomials.PrimeDivRemImplements` 陈述。Current deviations 列出有理函数除法在判零之前检查大小的现状；复代数数的倒数与商在判零之前计算除数的范数，零除数的范数与操作数一起复核，这是 Error priorities 第 1 条的另一个例外，第 3 条引用它 |
| FLD-R03 | Zero and unit conventions 的 Integer powers；Rationals 的 Powers；Error priorities 第 1 条；Accounting 的 Size limits | 零的负幂、 $0^0 = 1$、指数上限与幂的估计；指数上限是检查的参数，由精化绑定到 `Fields.SizeLimits.maxExponent` |
| FLD-R04 | Zero tests and pivots；Algebraic numbers 的 Zero test；Specification correspondence 的判零与主元两行 | 三值判零与精确性，答案为 no 的元素非零；代数数的判零在请求上下文下只复核操作数；主元规则（只以答案为 no 的元素为主元）、主元次序、各域的计费与 unknown 的结果状态是契约的补充规则，不属于本需求 |
| FLD-R05 | Parent structures and equality；Error priorities 第 2、4 条；Accounting 的 Size limits；Specification correspondence 的不相容先于零除数一行（含各运算陈述的检查） | 按定义数据判等；`Arc::ptr_eq` 快路径只改变计费，不改变结果与错误种类（工作量上限在较长路径上先耗尽的情形除外）；检查含未约化乘积的存储，分别构造而相容的域在定义域检验之前按 `mathematically_equals` 度量嵌入的比较，义务 `Polynomials.SeparateImplements` 对两个域可能存储的每对证书成立 |
| FLD-R06 | Multivariate polynomials 的 Orders；Parent structures and equality | 环的身份含变量表与单项式序；`MonomialOrder::block(k)` 对应 `Monomials.blockFin (Monomials.grevlex k) (Monomials.grevlex l)` |
| FLD-R07 | Multivariate polynomials 的 Ordered division；Error priorities 第 2 条 | 除子按列表顺序逐个先判环、再判零；结果由文档算法确定；有理数上的检查度量操作数、文档算法的每一步与结果 |
| FLD-R08 | Univariate polynomials；Shared univariate interface；Error priorities 第 1 条；Accounting 的 Size limits；Current deviations；Specification correspondence 的带余除法一行与数域上带余除法和 GCD 一行；Clauses the specification does not cover 的 Parameters of the checks 与 Coarse stated bounds | 三种存储表示共用的带余除法规则；素域除以零多项式见 FLD-R02；有理数上以长除法的每一步为估计并度量变量名，素域上检查暂存单元，被除式或除式超过 $2^{32}$ 个系数时可以拒绝每个值，数域上度量系数运算、首项系数的扩展 Euclid 求逆与每个多项式连同其域的存储 |
| FLD-R09 | Zero and unit conventions 的 GCD 与 Monic forms；Multivariate polynomials 的 Monic；Specification correspondence 的 GCD 一行；Clauses the specification does not cover 的 Integer powers outside the rationals、Parameters of the checks 与 Coarse stated bounds | 首一（多元按环序）、零的约定与唯一性条件；请求上下文下的检查，多元 GCD 的分解路径以粗界度量，只有机器字区域（陈述的素数界或进制之积不低于 $2^{32}$）可以拒绝每个值；`Polynomial::extended_gcd` 与素域 GCD 没有请求上下文的陈述 |
| FLD-R10 | Rational functions；Zero and unit conventions 的 Fractions | 排除条件不属于分式域元素；排除条件的错误（单变量一律 `DivisionByZero`，多元除分母外为 `OutsideDomain`）是契约的补充规则 |
| FLD-R11 | Homomorphism graph（含 Map objects、Function expressions 与 Parallel paths） | 契约另给出现有边与入口、交换义务、函数表达式作为终端目标时的值相等，以及部分映射的结果状态；映射对象只因请求上下文与陈述度量超过请求上限而失败 |
| FLD-R12 | Accounting（Charges、Size limits、Inputs、Determinism、Amounts）；Error priorities 第 1、3 条；Specification correspondence 的引言与请求上下文、确定性两行；Clauses the specification does not cover 的 Charges against domain checks、Parameters of the checks、Coarse stated bounds、Checks stated as estimates 与 Accounting beyond work and bits | 计费序列；由陈述度量构成的大小检查与尺寸上限的记录（含存储与变量名）；有理数、多项式与数域运算的预检估计；操作数超过上限时不返回值；定义域检验之前另行检查的值与机器字界；计费不依赖上限，计费量不受契约约束 |
| FLD-R13 | Domains 的两行代数数；Algebraic numbers（含 Not canonical、Zero test、Minimal polynomial、Evaluation、Refinement、Request context 与 Stored size）；Homomorphism graph 中进入代数数的边与 Map objects 的 `Narrowing`、`RationalValues`；Zero tests and pivots；Accounting 的 Size limits 与 Determinism；Specification correspondence 的代数数各行，含代数数的尺寸检查一行；Clauses the specification does not cover 的 Algebraic numbers beyond their values 与 Coarse stated bounds | 证书、值、判零、比较、相等、最小多项式、求值、细化与除以零的规则；结果的证书在任何状态与上限之前固定；陈述的度量与各入口的检查（有理路径精确，无理路径为粗界）；选择算法等见下文未覆盖部分 |
| FLD-R14 | Domains 的整数一行；Integers；Zero and unit conventions 的 Units 与 GCD；Errors（Error kinds 的 `DivisionByZero` 一行与结果状态一段，Error priorities 第 1 条）；Homomorphism graph 的 Parallel paths；Planned domains 的 Integer matrices；Specification correspondence 的整数四行 | 整数的度量与 `integer::cost` 相同；精确除法的估计是同时覆盖整数商与有理数路径的粗界；整数矩阵类型的运算仍是计划中的域 |
| FLD-R15 | Domains 的剩余类环一行；Residue rings；Zero and unit conventions 的 Integer powers 与 Units；Errors；Parent structures and equality；Accounting 的 Specified domains 与 Determinism；Specification correspondence 的剩余类环三行与 Witnesses and the library 一段 | 零的规则只写在 Residue rings 的 Inverse, division and negative powers 一条；整数函数 `modular_inverse` 与 `modular_power` 不是剩余类环的运算；积只有一条路径，计费不依赖上限 |
| FLD-R16 | Domains 的扩域一行；Extension fields of prime fields；Errors；Parent structures and equality；Homomorphism graph（素域到扩域的边与第 6 条 Explicit isomorphisms）；Specification correspondence 的扩域两行；Clauses the specification does not cover 的 Domains and operations not specified | 选取规则与有限域的其余运算没有规定；构造的素性与不可约检验没有陈述的度量 |
| FLD-R17 | Domains 的分式域一行；Fraction fields as coefficient fields；Rational functions；Homomorphism graph 的两条新边；Specification correspondence 的分式域一行与 Instances 一段 | 导入新模块后 `Algebra ℚ (FractionRing ℚ[X])` 的实例不同，以桥接定理相连 |
| FLD-R18 | Domains 的公共扩域一行；Common extension fields；Number fields；Homomorphism graph 与 Parallel paths；Accounting 的 Determinism；Specification correspondence 的公共扩域一行；Clauses the specification does not cover 的 Outcomes that the specification leaves open | 结果在任何状态与上限之前固定；本原元构造是文档算法，不是义务 |
| FLD-R19 | Domains 的微分域塔一行；Differential field towers；Errors（`OutsideDomain` 与结果状态）；Parent structures and equality；Homomorphism graph 与 Parallel paths；Specification correspondence 的微分域塔一行；Clauses the specification does not cover 的 Outcomes that the specification leaves open | `undecided` 处处容许；导子与单变量视图是塔的结构，不属于共享接口 |
| FLD-R20 | Parent structures and equality；Homomorphism graph（边表与 Parallel paths）；Specification correspondence 各行中的交换定理；Clauses the specification does not cover 的 The homomorphism graph | $\mathbb Z/p$ 与 $\mathbb F_p$ 之间没有边，以值一致的定理代替 |

代数数（FLD-R13）与后续系数域（FLD-R14–R20）都有对应的需求。契约中没有对应需求的部分如下。它们不在 Lean 规格的范围内，不进入本提案的义务；每项给出理由或承担的任务：

- **Planned domains**：其他系数域上的多项式环（系数域是环的定义数据的一部分，`PolynomialRing::new` 仍只建有理数上的环）与最小整数矩阵类型的运算，在实现之前由本提案的后续版本规定。整数矩阵的环层（精确除法与不整除的结果状态、非负 GCD、单位、整环上的非零主元）与逐项映射到有理矩阵和行列式的交换由 FLD-R14 规定；矩阵类型的运算在 cas/0.5/F01/T07 确定运算表之后、实现评审之前规定（默认，待负责人回答，见 [版本 4 的决定](#版本-4-的决定)）。理由：没有 cas/0.5 的 V 任务规定矩阵类型（cas/0.5/V02/T03 只组合它们），分数自由消元的度量所需的 Sylvester 恒等式不在固定版本的 Mathlib 中，接口也尚未设计。
- **有限扩域与其他未规定的部分**：有限扩域模多项式的选取规则、Frobenius、迹、范数、元素阶与不可约性检验；剩余类环、有限扩域与塔步的构造只陈述拒绝哪些定义数据，素性与不可约检验没有陈述的度量；剩余类环之间的约化 $\mathbb Z/n \to \mathbb Z/m$ 不是同态图的边；塔的一步可以总是 `undecided`；公共扩域可以是任一有效的结果，契约记载的本原元构造不陈述。理由：前三项属于目标范围 F 域的 F1，或在 cas/0.5 中没有使用者，以后可以作为新增内容加入；后两项是待负责人回答的问题 4 与 5 的默认（见 [版本 4 的决定](#版本-4-的决定)）。
- **代数数的其余部分**：结果的隔离区间及其宽度；选择算法（结式、插值、区间包含）及其 `RootIsolationFailure` 分支，契约视为不可达，精化须证明有效操作数下不可达，或在结果关系中显式容许；`nth_root` 与主根；`ComplexAlgebraic::refine`；根列表及其上限；解析与显示；宽度不为正的细化（`InvalidInterval`，规格的操作层没有这一错误种类，所以细化只对正宽度陈述）；`ComplexAlgebraic::new` 与 `from_real` 的构造检查以及带排除条件的代数点求值（`Polynomial::evaluate_complex`、`RationalFunction::evaluate_complex`、`Polynomial::evaluate_algebraic` 与 `RationalFunction::evaluate_algebraic`）没有请求上下文的陈述；`from_rational` 与映射对象 `Narrowing`、`RationalValues`、`RationalCoefficients` 有陈述的检查（FLD-R11、FLD-R13）。理由：运算以结果的值规定，不固定证书；细化、主根与根列表是实根与方程功能的规则，不是系数域的规则。计费量是实现的。规格不约束实现所固定的证书的大小：固定一个过大有效证书的实现满足义务，只在覆盖该证书度量的上限下返回，只有检查返回证书的测试能检出它。
- **存储条目**：`BTreeMap` 形式的条目不变式（FLD-R01 所列）是 cas/0.5/V02/T02 精化的表示不变式，由精化的抽象建立；目标 `monomial-orders` 在这些不变式下证明 `Monomial::cmp` 正确，但不证明存储的键满足它们；`FieldPolynomial` 的系数是约化的数域元素，规格没有把它与 `Fields.NumberField.Element` 组合。理由：规格把存储映射等同于 Mathlib 的有限支撑函数，这一建模由精化的抽象函数连接到 Rust 的映射。
- **多项式的父结构身份**：单变量的变量名、`PolynomialRing` 的变量表与单项式序及其构造检查；有序除法没有不相容（`VariableMismatch`）的情形，环检查与零检查的列表次序没有陈述；规格中的多项式不带变量名，变量名的长度与多元环的形状只作为检查的参数（见下文“检查的参数”）。理由：规格在一个固定的环内陈述运算，不同环的元素在规格中没有共同的类型。
- **父结构的构造**：`NumberField::new` 的不可约检查与素域模数的素性是规格的前提（不可约的最小多项式、`Fact p.Prime`），不是关于构造函数的陈述；`PolynomialRing::new` 的变量与分块检查没有陈述。理由：数域的构造调用遗留的 `Polynomial::factor`，它在被证明前是未闭合依赖（见 [依赖、变更和证明方案](#依赖变更和证明方案)）；素性由 `finite::Field::new` 的调用者建立。
- **错误报告**：`FieldError` 到 `ErrorKind` 的对应表中规格未命名的部分、规格外的错误种类、错误消息与位置。理由：规格只区分错误种类，消息与位置由功能文档的用例检验。
- **有理函数排除条件的错误**（FLD-R10 说明所列）。理由：排除条件不属于分式域元素。
- **整数幂与共享算法**：Characteristic 规则（整数取 $n \cdot 1$、不除以整数、非常数多项式的导数可以为零）、有理数以外的整数幂，以及共享单变量接口中带余除法与 GCD 以外的算法（扩展 GCD、乘积、求幂、导数、求值；数域乘积的逐行计算与数域求逆的扩展 Euclid 算法只作为检查的估计陈述，`Polynomials.productRows`、`Polynomials.euclidSteps`）、接口与钩子、行为保持与差分测试；`Polynomial::extended_gcd` 与只由分解使用的素域 GCD 没有请求上下文的陈述。有理数整数幂的指数上限是检查的参数，由精化绑定到 `max_exponent`（`Fields.SizeLimits.maxExponent`），其平方步骤的检查只在陈述的估计之上拒绝是精化的义务；GCD 已规定而尚无精化证明，由 cas/0.5/V02/T02 承担。理由：它们是共享实现的规则，由目标 `univariate-arithmetic` 的结构定理与差分测试检验；接口唯一预定的行为变化（素域零除数）已由义务 `Polynomials.PrimeDivRemImplements` 及其推论 `Polynomials.PrimeDivRemImplements.zero_divisor` 陈述。
- **Accounting 中工作量与位数以外的规则**：没有陈述检查度量的上限（如 `max_domain_conditions`）；一条路径上有哪些计费，它们属于实现的计费量，规格不给它们上界，计费过多的实现只由工作量测试检出；计费先于增长及其单步超出界；失败后输入不变。理由：请求上下文的规格不属于本修订，具体计费量按 [CAS 形式化验证契约](../architecture/cas-formal-verification.md) 不写入规格。
- **检查的参数**：规格中的多项式不带变量名，变量名的字节数 $v$、多元环的形状 `Monomials.RingShape`、数域所存嵌入证书的度量 `emb` 是检查的参数，由精化绑定到操作数，正如 `Fields.SizeLimits` 与 `AlgebraicNumbers.AlgebraicLimits` 由精化绑定到上下文的限额（`Casxi.Spec.Context.Limits` 只带其中的 `max_integer_bits`）。分别构造的两个数域所存的嵌入证书不是参数：`Polynomials.SeparateImplements` 对它们全称量化，并在 Lean 中固定各运算的估计与定义域结果，正如求值的义务对每个所存嵌入证书陈述（`AlgebraicNumbers.NumberFieldEmbedding.EvaluateImplements`）。库所做的每个检查都有陈述的度量；只由机器字限定的条件（模分解所试的素数、Kronecker 代换的进制与次数、素域带余除法中被除式与除式的次数）在陈述界不低于 $2^{32}$ 时可以拒绝每个值；陈述的素数界是粗的，默认尺寸上限内的操作数可以达到它（`Polynomials.mvGcdWords_dense_witness`：两个变量各为 $15$ 次、系数 $6$ 位的稠密第一操作数的陈述素数界为 $4856697400$），素域的除式长度不对任何上限检查，系数超过 $2^{32}$ 个的除式在任何上限下都在区域内（`Polynomials.primeDivRem_words_witness`），对这样的操作数在全部上限下只陈述返回值的部分正确性；机器字中的指数相加没有陈述，它只对每个低于 $2^{32}$ 的指数上限都已拒绝的指数失败。理由：Rust 的存储表示与机器字不是数学对象的度量，规格把它们作为参数与界陈述，由精化绑定。
- **粗界**：没有操作数闭式的量以由操作数的度量与消元次数算出的界陈述，比实现容许更多的 `ResourceLimit`；在库的阈值与粗界之间报告 `ResourceLimit` 的实现满足义务。各例与库的阈值见 [粗界与库阈值](#粗界与库阈值)。理由：负责人决定容许粗而可靠的界并在差异表中列出，第三次再审之后另接受粗阈值高于默认上限（文档的例子与无理部分上的复运算，默认上限下义务不强制它们），收紧留给 cas/0.5/V02/T05；更紧的界需要消元多项式、其 Sturm 链与分解的值层闭式。
- **陈述为估计的检查**：估计超过上限只容许 `ResourceLimit`，不禁止返回值，所以跳过陈述为估计一部分的中间检查（数域乘积未约化的存储、分解单元、Sturm 链等）的实现满足义务，在库报告 `ResourceLimit` 处返回值，例如 $(2^{40} + 2^{40} a)^2$ 在 $277$ 至 $295$ 字节（库需要 $296$ 字节）；只有上限测试能检出它。理由：负责人决定（第三次再审之后）列为规格不能检出的变异，结果关系不变；要检出它，须把有精确闭式的中间量与结果的度量一起陈述。
- **主元**：主元次序与计费、unknown 的结果状态、非域环中以单位为主元、消元骨架本身。理由：它们是消元骨架的规则；骨架接入后的组合义务属于 cas/0.5/V02/T03。
- **同态图的结构**：现有的其余边、无环与现有平行路径的交换要求（新边及其平行路径的交换定理由 FLD-R20 规定）、函数表达式作为终端目标及其值相等、映射对象给出的理由、向量与矩阵的逐项映射。理由：交换由 cas/0.5/F01/T01 的性质测试检验。
- **Property-testing obligations**：这是测试义务，不是规格条款。

除 Property-testing obligations 外，这些部分都逐条列在契约的 Clauses the specification does not cover 中（代数数的其余部分在 Algebraic numbers beyond their values，陈述为估计的检查在 Checks stated as estimates）；Planned domains 与有限扩域的部分在那里是 Domains and operations not specified，塔与公共扩域可以有的结果是 Outcomes that the specification leaves open。

## 独立规格与设计

规格位于 casxi-cas 的 `verification/Casxi/Spec/Fields.lean`、`Monomials.lean`、`Polynomials.lean` 与 `AlgebraicNumbers.lean`，版本 4 另有 `IntegerRings.lean`、`FiniteFields.lean`、`FieldExtensions.lean` 与 `DifferentialTowers.lean`（见 [版本 4 的差异](#版本-4-的差异)），登记在 `verification/targets.json` 的 `specifications` 中，由每次门运行构建并审计（只允许 Lean 标准公理）。它们从功能文档、契约与上表写出，不由实现反推。

- 数学语义：有理数是 Mathlib 的 $\mathbb{Q}$，机器字素域是 `ZMod p`（ $p$ 为素数的前提由构造方 `finite::Field::new` 的调用者保证，规格以 `Fact p.Prime` 陈述），数域是 `AdjoinRoot m`（ $m$ 首一不可约），多元环是 `MvPolynomial (Fin n) K`，单项式序是 Mathlib 的 `MonomialOrder`，实与复代数数经证书解释到 Mathlib 的 $\mathbb{R}$ 与 $\mathbb{C}$。规范表示以 `Canonical` 结构给出：表示类型、解释函数、规范谓词、唯一性与完备性。运算分三层：`Option` 层只说明运算在何处有定义；操作层返回 `Except FieldError`，给出库报告的错误种类（`divisionByZero`、`invariant`、`variableMismatch`、`resourceLimit`）及其优先级；结果关系 `Fields.ChargedOutcome` 把操作层的结果放到请求上下文下（见下文“记账”）。
- 规范表示：`Fraction`（既约、正分母）经 `Rat.div_int_inj` 唯一；素域的最小代表经 `ZMod.val` 单射唯一（`primeField_unique`）；数域元素是 `%ₘ m` 的余式，经 `AdjoinRoot.mk_eq_mk` 与次数论证唯一；三者与稠密素域多项式、分式域的唯一性与完备性都登记为定理，因而这些定义在公理审计之内。数域的嵌入是一个复数根，作为域数据的一部分参与相容性；带域标记的值（`NumberField.Tagged`）的二元运算先判相容性。多项式的存储表示：单变量稀疏系数表是 `ℕ →₀ K`（`sparsePoly`，经 `Polynomial.ofFinsupp`），多元的 `BTreeMap<Monomial, Rational>` 是 `MvPolynomial` 的 `(σ →₀ ℕ) →₀ K`（`sparseMvPoly`）；两者的规范谓词为 `True`，条目不变式（无零值、键的次序、`Monomial` 键的长度、缓存次数与序标签）是精化的表示不变式，不是规格的陈述；`sparseMvPoly_leading` 给出 Mathlib 一侧的首项。机器字素域的稠密系数表解释为 $\sum C(l[i]) X^i$，各项小于 $p$ 且末项非零时唯一且完备（`densePrime`）。见证域 `sqrtTwo` 是文档中的 `field(x^2-2,1)`： $X^2 - 2$ 没有有理根，因而不可约（`irreducible_X_sq_sub_two`）， $a \cdot a$ 约为常数 $2$， $a$ 的逆约为 $(1/2) a$；`sqrtTwoNeg` 取另一个根。
- 单项式序：`lex` 与 `grlex` 直接取 Mathlib 的 `MonomialOrder.lex` 与 `degLex`；`grevlex` 由本规格构造（先比总次数，再在最后一个不同指数处以较小者为大），并证明它是严格全序、良基（同总次数的单项式只有有限个）、与加法相容；块消元序由两个单项式序的字典积构造，为此补了 `α ×ₗ β` 的有序可消加法幺半群实例（限定在 `Casxi.Spec.Monomials` 作用域内）；`blockFin` 经 `transport` 沿 `finSumFinEquiv` 把块序搬到环的变量 `Fin (k + l)` 上，`blockFin_lt_iff` 与 `blockFin_eliminates` 给出比较规则与消元性质。这些序都是 `MonomialOrder`，因而继承 Mathlib 的首项、首系数与除法定理。
- 有序除法：`orderedDivision m f g` 是文档算法的 Lean 函数 `divisionLoop m g 0 0 f`。工作多项式非零时，`firstDivisor` 按 `Fin` 次序取第一个非零且首单项式整除首单项式 $d$ 的除子，商项 `quotientTerm` 是 $d - \deg g_i$ 处系数为首项系数之比的单项式；没有这样的除子时首项移入余式。终止性以 `workSize`（零为 $\bot$，否则为首单项式，在 `WithBot` 中由单项式序的良基性）度量，每一步严格下降。零除子从不被选用，所以函数是全的；操作层 `divideOp` 在任何一步之前对任一零除子报告 `DivisionByZero`。`DivideContract` 对非零除子要求结果恰为 `orderedDivision`，等价于结果等于 `divideOp`（`divideContract_iff`）；`IsOrderedDivision` 是证明的推论。请求上下文下的 `DivideOutcome` 是 `divideOp` 经 `ChargedOutcome` 的结果关系，它的定理对每个检查成立；有理数上的陈述检查 `divideCheck` 度量被除式与除子（`mvSize`：系数位数、最大指数、最大总次数与项数）、文档循环的每一步（`divisionSteps` 按 `divisionLoop` 的次序列出每步的工作多项式、所用除子、商项或移入余式的项、减去的倍式与此前的商或余式；`divideEstimate` 取各步度量的上界，工作多项式与减去的倍式合并计，有理系数运算按 `Fields.Size.step` 估计）与结果，并度量它们在给定形状的环中的存储（`RingShape` 记录变量数与变量名的字节数；`mvStorage` 与 `mvCost` 是库的 `storage_cost` 与一组多项式之 `cost` 的精确闭式，各步的部分状态以由项数与位数算出的界 `mvStorageBound`、`mvStepStorage` 与 `divideStorage` 估计），运算的义务是 `divideCheck` 下的 `Fields.Implements`。
- 单变量运算以 `K[X]` 的欧几里得结构为语义：`divRem` 返回 `a / b` 与 `a % b`，并证明满足 $a = q b + r$、 $\deg r \lt \deg b$ 的任何结果都等于它，操作层 `divRemOp` 对零除数报告 `DivisionByZero`，请求上下文下为 `DivRemOutcome`，它的定理对每个检查成立；有理数上的陈述检查 `ratDivRemCheck` 以文档长除法（`longTerm` 是首项之比，`longSteps` 列出各步，`longDivide_eq` 证明它得到 `a / b` 与 `a % b`）每一步的度量为估计，并以参数 `v` 度量变量名的字节；素域上的 `primeDivRemCheck` 在任何检查之前判定零除数（这时没有检查），否则把被除式的稠密长度与商预留的长度作为暂存单元对 `maxFactorCells` 检查，被除式或除式的系数超过 $2^{32}$ 个（机器字区域 `PrimeDivWords`）时可以拒绝每个值（`primeDivRemCheck_words`）；数域上的多项式以 `coeffPoly` 把系数解释为数域元素，`fieldDivRemCheck` 度量除子首项系数的逆、每步的系数积与系数差（`fieldLongStepSize`）与每个多项式连同其域的存储（`fieldPolyStorage`）。数域求逆的文档扩展 Euclid 算法是 `euclidSteps` 与 `euclidEnd`（`euclidEnd_bezout` 给出 Bezout 不变量）；`ratBezoutEstimate` 度量每一步：余式的长除法、商、两个余因子的积与差，以及库在每步之后检查的六个多项式（`EuclidStep.after`）的度量与存储，`fieldInverseEstimate` 另加左余因子的约化与逆元的存储。`monicGcd` 是 Mathlib 的规范化 `gcd`，证明整除性、首一性与唯一性；在请求上下文下，有理数的 GCD 以 `gcdOp` 与 `ratGcdCheck`（Euclid 的每一步与数乘）陈述，数域上多项式的 GCD 以 `fieldGcdCheck` 陈述。多元首一 GCD `mvMonicGcd m a b` 是唯一分解整环 `MvPolynomial σ K` 的 GCD 乘以其首项系数的逆（`mvMonic`），唯一性经 `leadingCoeff_one_associated_eq` 归结到“单位是非零常数”，契约 `MvGcdContract` 恰由它满足（`mvGcdContract_iff`）；请求上下文下的 `mvGcdCheck`（环取 `Fin n`）度量操作数及其存储、首一形式与结果，在分解第一个操作数的路径上（`MvGcdFactors`）另以 `mvFactorEstimate` 度量：Kronecker 代换的像 `kronImage`（进制 `kronRadix`、权 `kronWeight`）、像的一元分解（`kronElimination`，按代数数的分解界 `AlgebraicNumbers.Elimination.factorization`）、因子族 `mvFactorFamily`（库所试候选的有限超集）中每个子集之积经 `kronDecode` 的解码、存储与首一形式、族内的试除、带首项系数的重组，以及 GCD 循环的乘积与除法（`mvProductBound`、`mvDivisionSize`）；`MvGcdWords` 是进制之积或陈述的（粗）素数界不低于 $2^{32}$ 的区域，那里检查可以拒绝每个值；默认尺寸上限内的操作数可以达到它（`mvGcdWords_dense_witness`）。
- 分式域：既约分式的唯一性先在任意带规范化 GCD 的整环上证明（`reduced_fraction_unique`）。多元环在固定的 Mathlib 中没有 `NormalizedGCDMonoid` 实例，而且类型类的规范化也表达不了“在环序下首一”： $x^2 + 2 y^3$ 在 `lex` 下首一，在 `grlex` 下的首一形式却是 $(1/2) x^2 + y^3$。因此另证以显式规范化谓词为参数的 `reduced_fraction_unique_of_norm`，并以 `m.leadingCoeff d = 1` 实例化（单位是非零常数，`leadingCoeff_one_associated_eq`）。分式域 `FractionRing R` 的规范表示 `reducedFractions` 是（分子，非零且规范化的分母，互素），经 `IsLocalization.mk'` 解释：存在性取自 `IsFractionRing.exists_reduced_fraction`（需要唯一分解；`MvPolynomial σ K` 的实例对任意 `σ` 存在），再乘以单位 `C (lc d)⁻¹`；唯一性经 `IsLocalization.mk'_eq_iff_eq` 与单射性归结到显式规范化定理。`rationalFunctions`（首一）与 `mvRationalFunctions`（环序下首项系数为 $1$）是两个实例，零的规范形为 $0/1$；`mvRationalFunctions_cancel` 给出约分的形式： $a/b$ 的既约形式是 GCD 余因子经 $b$ 的余因子的首项系数规范化。多元受限有理函数保留的排除点不属于分式域元素。
- 同态：`Polynomials.PartialHom` 是从交换环 $K$ 的子环到交换环 $L$ 的环同态；`PartialHom.apply` 在定义域外为 `none`；`PartialHom.mapPoly` 当且仅当每个系数在定义域内时有定义，并保持加法与乘法；全同态是定义域为整个环的特例（`PartialHom.ofRingHom`），给出确切的像。操作层把映射失败表示为成功结果中的 `MapResult.notInDomain`，任何元素都不使 `PartialHom.applyOp` 与 `PartialHom.mapPolyOp` 成为错误；在请求上下文下，映射以 `mapCheck l sl input image`（由输入的度量与像的度量 `MapResult.size image` 构成，没有预检估计；`notInDomain` 没有度量，不被大小检查拒绝）经 `ChargedOutcome` 陈述；`intResiduesCheck` 把整数多项式的稠密长度作为暂存单元，像没有自己的检查，`mvConstantsCheck` 度量系数、常数多项式及其在给定形状的环中的存储，`ratCoefficientsCheck` 度量有理数的位数与像的常数多项式，`narrowingCheck` 与 `rationalValuesCheck` 只复核值的度量 `AlgebraicNumbers.ComplexCert.size`（它覆盖虚部的判零，`AlgebraicNumbers.ComplexCert.parts_size_le`），不再检查像。生产中的边 `intResidues`（整数到 `ZMod p`，对应映射对象 `IntegerResidues`）与 `mvConstants`（系数到多元多项式的常数）是推广到交换环之后才能表示的实例；`ratCoefficients`（有理数到数域的全同态，对应 `RationalCoefficients`）也是 `PartialHom.ofRingHom` 的实例，`narrowingOp`（按 `MatrixDomain` 收窄）与 `rationalValuesOp`（取有理值）对应 `Narrowing` 与 `RationalValues`，直接以操作层的结果状态给出。见证 `intReductionSeven` 是模 $7$ 约化在整数上的限制（定义域为 $\mathbb{Z}$ 在 $\mathbb{Q}$ 中的像）；完整的约化定义在分母与 $7$ 互素的分数上，不在本规格的见证范围内。
- 记账：`chargeMany` 把一次运算的上下文影响表示为一串计费，继承 `Casxi.Spec.Context` 的不变量与上限性质；`chargeMany_work` 精确给出最终工作量。结果关系 `ChargedOutcome s charges check domain` 有三种情形：返回值 $a$ 要求操作层的结果为 $a$、没有操作数超过检查的上限、 $a$ 不超过检查的上限且全部计费成功；运算自身的错误 $e$ 要求操作层的结果为 $e$ 且全部计费成功，或者 $e$ 为 `ResourceLimit`、检查拒绝操作层的结果（`SizeCheck.Rejects`），并在计费的某个前缀成功之后报告；上下文失败要求计费在该处失败。`SizeCheck` 有三项：操作数超过上限（`inputsAbove`，即输入复核：可以代替定义域错误，也排除返回值）、陈述的预检估计超过上限（`estimateAbove`）与结果超过上限（`above`）；后两项只能拒绝值，不能代替定义域错误；估计超过上限只容许 `ResourceLimit`，不禁止返回值，所以跳过陈述为估计的检查的实现不能检出（见 [规格不能检出的变异](#规格不能检出的变异)）。检查由陈述的度量构成：`Fields.SizeLimits` 记录请求上下文的状态没有的上限 `maxExponent`、`maxDegree`、`maxTerms`、`maxNodes`、`maxBytes`、`maxFactorCells` 与 `maxInputBytes`（对应 `max_exponent`、`max_degree`、`max_terms`、`max_nodes`、`max_symbolic_bytes`、`max_factor_cells` 与 `max_input_bytes`），由精化绑定到上下文的限额；`Fields.Size` 是位数（对 `maxIntegerBits`）、指数、次数、项数、节点、字节、暂存单元与变量名字节八个分量的度量，按分量比较，两个值一起（`⊔`）取各分量的较大者，由两个值的项构成的值（`Size.merge`）的项数、节点与字节取和，一起检查的值（`Size.combine`、`Size.combineList`）的存储相加；`ratPolyStorage v p` 是库的 `polynomial_cost`（变量名 $v$ 字节），精确；`SizeCheck.ofSizes l x inputs estimate result` 在操作数的度量、估计或结果的度量不在上限内时拒绝，只在这些情形拒绝（`SizeCheck.ofSizes_rejects_iff`），在不低于全部度量的上限下不拒绝（`SizeCheck.ofSizes_not_rejects`）。定义域检验之前另行检查而操作数不携带的值以 `SizeCheck.before c exact bound fails` 陈述：精确的度量 `exact` 与操作数一样复核，可以代替定义域错误；界 `bound` 计入估计，只在定义域结果是错误（`fails`）时才作为复核，所以它可以拒绝每个结果，但不禁止返回值；只由机器字限定的区域以 `SizeCheck.orAbove` 陈述，那里检查可以拒绝每个值。有理数的估计 `RatOp.estimate` 是 `src/number.rs` 预检的闭式，经 `RatOp.ratBits_le_estimate` 不小于结果的位数，所以上限不小于估计且计费成功时结果恰为操作层的结果（`RatOp.outcome_of_within`）；多项式与数域运算的估计取文档计算每一步的度量，有理系数运算按 `Size.step` 估计，`RatOp.estimate_le_step` 说明位数不超过 $b$ 的两个有理数的预检估计不超过 $2b + 1$ 位；变量名的长度、多元环的形状与所存嵌入证书的度量是检查的参数，由精化绑定到操作数；分别构造的数域所存的证书由 `Polynomials.SeparateImplements` 全称量化。实现的义务 `Implements amounts check domain run` 先给定计费量（在任何状态之前给出，因而只取决于操作数；规格不给它们上界，成功只在预算覆盖它们时才有保证），再要求每个状态与观测下的结果满足结果关系，且工作量 $w$ 的成功在每个不小于 $w$ 的预算下是同一成功；在由度量构成的检查下，`Implements.eq_of_sizes` 在不低于全部度量的上限下、有工作量且没有截止时间与取消时强制返回操作层的结果，`Implements.not_alwaysRejects` 在尺寸上限覆盖陈述度量（操作数、估计与结果）时（如默认尺寸上限）排除总报 `ResourceLimit` 的实现，精化把尺寸上限绑定到上下文的限额，或证明族形式 `∀ x, Implements amounts (check x) domain (run x)`；`charged_implements` 说明这一义务对任何计费量都可满足，`RatOp.run_implements` 给出按文档次序的有理数运算。`Monomials.DivideOutcome`、`Polynomials.DivRemOutcome`、映射与 `NumberField.Tagged` 的请求上下文定理对每个检查成立；运算的义务是各自陈述的检查（见上文各段与 FLD-R05），代数数见下段。
- 代数数：不给 `Canonical`，而用有效性谓词、值的解释与完备性。`RealCert` 存可选的定义多项式、有理端点与重数；`RealCert.Valid`：重数为 $1$，有理数的两端点相等，否则多项式首一、不可约、次数至少为 $2$，开区间内恰有它的一个实根。`ComplexCert` 是实部与虚部的实证书加可选的保留多项式，`ComplexCert.Valid` 要求保留时它等于值的 `minpoly ℚ`。有效证书恰好确定一个值（`RealCert.isValue_iff`），值都是代数数且每个代数数都有有效证书（`RealCert.isAlgebraic_value`、`RealCert.exists_valid_of_isAlgebraic` 与 `ComplexCert` 的同名定理）。运算先在值上以 `Except FieldError` 规定（通用的 `invOp`、`divOp`、`powOp`），再经 `Certifies` 提到证书：结果是规定的错误，或值为规定值的有效证书。证书不唯一，所以请求上下文下的义务 `ImplementsContract contract amounts check run` 在任何状态与任何上限 $x$ 之前固定一个契约接受的结果 $r$，并要求在每组上限下 `run x` 以检查 `check x` 对 $r$ 满足 `Fields.Implements`，即 `∃ r, contract r ∧ ∀ x, Implements amounts (check x) r (run x)`，上限的索引可以是任意类型（代数数运算取 `AlgebraicLimits`：`Fields.SizeLimits` 加 Sturm 链单元的上限 `maxRootCells`）；只有一个结果 $r$ 的运算以契约 `fun r' => r' = r` 陈述，由 `implementsContract_eq_iff` 等价于在全部上限下对 $r$ 的 `Fields.Implements` 族；`Fields` 的请求上下文一节以同一形式说明有多个结果的契约。`ChargedContract`（在单个状态中选取契约接受的结果，经 `ChargedOutcome` 传出）只是它在一个状态下的推论（`ImplementsContract.chargedContract`）：单独使用时证书可以随状态改变，在检查结果证书时对每个无理值都容许 `ResourceLimit`，因为这样的值有端点任意大的有效证书。没有采用“只在每个契约接受的结果都被拒绝时才报告 `ResourceLimit`”的写法：它要求只要值的某个有效证书在上限内实现就返回，而算法自己的证书不一定在上限内，义务可能不可满足。检查由陈述的度量构成，形式为 `algCheck l y inputs estimate result`：`RealCert.size` 与 `ComplexCert.size` 是证书复核时的度量（端点与系数的位数，重数对指数上限，次数、项数，节点与字节，带多项式时还有一个字节的变量名），二元运算另有两个操作数一起的存储（`RealCert.pairSize`、`ComplexCert.pairSize`），`storedPolySize` 是多项式的存储度量（`storedPolySize_eq`：它等于 `ratPolySize p ⊔ ratPolyStorage 1 p`）；估计是 `AlgSize`：`Fields.Size` 加一条 Sturm 链的系数单元（对 `maxRootCells`）与模分解所试素数的界（与固定的 `wordPrimes`，即 $2^{32}$ 比较）。估计陈述文档计算的每个中间量：有理操作数的预检（`RealCert.ratEstimate`，有理数二进制幂的 `ratPowPreflight`）、捷径、重绑定的最小多项式与精确的消元次数（`RealCert.addDegree` 及其同类、`ComplexCert.addDegree` 及其同类、`NumberFieldEmbedding.evaluateDegree`，对 `max_degree` 与 `max_nodes`）是精确闭式；无理操作数上的计算以实数据 `RealData`（`RealCert.data`；无理中间值取其值的最小多项式，`RealData.ofIrrational`）与消元 `Elimination`（采样、Newton 插值 `Elimination.newton`、实根 `Elimination.roots`、分解 `Elimination.factorization`）上的界陈述，界由经典不等式得出（`euclidDet`、`euclidLead`、`euclidMonic`、`resultantPre`、`sturmPre`、`hornerPre` 等）；复运算以分量的实运算计算，其项 `RealTerm` 与复数值 `ComplexTerm`（二进制乘方 `ComplexTerm.powLoop`、`polynomial_parts` 的 Horner 值 `ComplexTerm.parts`）在有理部分精确、在无理部分为界，`RealTerm` 的估计与实证书的估计一致（`RealTerm.addEstimate_ofCert` 等）；复数的倒数与商在判零之前计算除数的范数，零除数的范数 `ComplexCert.zeroPre` 与操作数一起复核，非零除数的范数 `ComplexCert.normPre` 计入估计；复数最小多项式陈述虚部平方的最小多项式 $m$ 与 $m(-x^2)$、与实部之和的消元（`ComplexCert.minimalElimination`）、分解与各因子的检验（`ComplexCert.eliminationFactors`、`ComplexCert.factorTests`）。判零在有效操作数上只有一个结果，满足 `Fields.Implements`（检查 `testCheck`）；最小多项式、`compare` 与 `mathematically_equals` 也只有一个结果，以唯一结果的 `ImplementsContract` 陈述（检查 `RealCert.minimalPolynomialCheck`、`ComplexCert.minimalPolynomialCheck`、`RealCert.compareCheck` 与 `ComplexCert.equalsCheck`），比较的义务蕴含部分正确性 `PartialAnswer`（`RealCert.compare_partialAnswer_of_implements`、`ComplexCert.mathematicallyEquals_partialAnswer_of_implements`）；细化以 `RealCert.RefineContract` 对正宽度陈述（检查 `RealCert.refineCheck`）。判零与比较本身以纯函数陈述（`Bool` 与 `Ordering`），代码返回 `Result`，两者经上述义务连接；消元骨架的三值判零是 `ComplexCert.zeroTest`，实代数数没有三值判零，因为只有复代数数实现 `ZeroTests`。复数最小多项式 `ComplexCert.minimalPolynomial` 是保留的多项式，否则是值的 `minpoly ℚ`。数域的嵌入经 `AdjoinRoot.liftAlgHom` 接到 $\mathbb{C}$，其值有证书（`NumberFieldEmbedding.embedding_certified`）；求值的契约 `NumberFieldEmbedding.EvaluateContract F e` 要求返回 `embed F e.interpret` 的有效证书，求值的义务 `NumberFieldEmbedding.EvaluateImplements` 对域可能存储的每个嵌入证书（`NumberFieldEmbedding.StoredEmbedding F z`：有效且值为域的嵌入）以该证书的检查成立。`Fields.NumberField.Compatible` 比较 $\mathbb{C}$ 中的嵌入值，与 `ComplexCert.mathematicallyEquals_iff` 一致，但两者之间没有定理相连；分别构造的数域的运算按 `mathematically_equals` 度量这一比较（`Polynomials.taggedSeparateCheck`），义务 `Polynomials.SeparateImplements` 对两个域可能存储的每对嵌入证书成立。
- 可证明设计与提取风险：泛型域接口在生成定义中的形态由 cas/0.5/V02/T01 的提取试验确定，优先对“满足域公理的任意接口实例”证明一次；`BTreeMap<Monomial, _>` 的模型：`Monomials.total` 与 `antisymm` 讲的是 Mathlib 在指数向量上的序，`Monomial::cmp` 只在键不变式（长度为变量数、缓存的总次数等于指数之和、序标签为环的序）成立时与之一致，目标 `monomial-orders` 以这些不变式为假设证明 `Monomial::cmp` 是规格的序，精化须对存储的键建立它们；`Arc::ptr_eq` 快路径按 `Fields.NumberField.compatibleUnder_eq` 处理；`u64` 中间量与 `as u32` 截断已由试点目标 prime-field 的精化定理覆盖，规格中的 `wordModulus_mul_lt` 说明两个小于字模数的代表之积小于 $2^{64}$；`Fields.SizeLimits`、`AlgebraicNumbers.AlgebraicLimits` 与 `ratPowCheck` 的指数上限由精化绑定到上下文 `Limits` 的字段，检查的参数（变量名的长度、`Monomials.RingShape`、所存嵌入证书的度量）由精化绑定到操作数；陈述的估计按文档算法写出（`Monomials.divisionSteps`、`Polynomials.longSteps`、`Polynomials.productRows`、`Polynomials.euclidSteps`、`Polynomials.mvFactorEstimate` 与代数数各运算的估计），精化须证明它们覆盖提取代码的检查；粗界依据的最深步骤是 Euclid 余式与余因子的子结式表示、消元多项式根的 Cauchy 分离、Hadamard 与 Mignotte 界、素数的 Chebyshev 界 $\theta(p) \ge p/2$（Mathlib 可能没有）以及 Kronecker 解码与重组的界。模块依赖：`Polynomials` 导入 `Monomials` 与 `AlgebraicNumbers`（分别构造的数域的检查用到 `ComplexCert` 与 `AlgebraicLimits`），`AlgebraicNumbers` 只导入 `Fields`，`Monomials` 不导入 `Polynomials`。

## 版本 2 的差异

版本 2 回应版本 1 的独立再审（[规格再审](../../progress/history/cas/2026-10-18-component-spec-rereview.md)）。下表列出相对版本 1 的语义变化、新增的义务与删去的说法；未列出的已登记定义与定理的陈述文字和含义都不变（部分文档注释的措辞另有修改，见表中“只改文档注释”一行与 [第三次再审之后的修订](#第三次再审之后的修订)），例如 `Fields.chargeMany` 及其定理、`Tri`、`Fraction`、`Canonical`、`rationals`、`primeField`、`NumberField` 及其运算、`ratDivOp`、`ratInvOp`、`ratPowOp`，单项式序及 `Casxi.Proofs.MonomialKeys` 与 `Casxi.Proofs.MonomialOrders` 用到的全部名称，`Monomials.IsOrderedDivision` 与 `division_exists`，`Polynomials.divRem`、`divRemOp`、`densePrime`、`denseInterpret`、`monicGcd`、`sparsePoly`、`sparseMvPoly`、`ReducedFraction` 与三个分式域、`MapResult` 与 `intReductionSeven`。新增前提、缩小输入域、减弱结论或删除义务的条目标为“范围变更”，与其理由一起由再审独立复核；第三轮为与库的检查一致而减弱的成功义务在 [第二次再审之后的修订](#第二次再审之后的修订) 中逐项标为“减弱成功义务”。表中“版本 2”一列是四轮修订之后的结果；第二、三、四轮相对此前所审文本的变化另见 [首次再审之后的修订](#首次再审之后的修订)、[第二次再审之后的修订](#第二次再审之后的修订) 与 [第三次再审之后的修订](#第三次再审之后的修订)。

已登记定理的数目：`Casxi.Spec.Fields` 由 90 条变为 190 条（删 6 条、增 106 条），`Casxi.Spec.Monomials` 由 41 条变为 98 条，`Casxi.Spec.Polynomials` 由 49 条变为 188 条，新模块 `Casxi.Spec.AlgebraicNumbers` 有 229 条；四个模块共 705 条（首次再审时为 435 条，第二次再审时为 547 条，第三次再审时为 679 条），casxi-cas `5d17630` 上全部 13 个规格模块共 1839 条，都只依赖 `propext`、`Classical.choice` 与 `Quot.sound`。版本 2 新增定理的文档注释都以 `Feature: <功能 ID>.` 开头。

| 项 | 版本 1 | 版本 2 | 理由 |
| --- | --- | --- | --- |
| 请求上下文下的运算（`Fields`） | `SizeChecked s r out`：定义域错误原样传出；值 $q$ 可以作为 `checkBits s q` 的结果返回，也可以一律报告 `ResourceLimit`；计费只由 `chargeMany` 单独陈述，与运算的结果无关 | 删去 `SizeChecked` 及其六条定理，代之以 `OpError`、`SizeCheck`、`SizeCheck.Rejects`、`ChargedOutcome`：先计费，第一次失败的计费即为结果；计费都成功后为操作层的结果，`ResourceLimit` 只在 `SizeCheck.Rejects` 成立时可以代替它（操作数超过上限、陈述的预检估计超过上限或结果超过上限），结果大小检查不取代定义域错误。有理数以 `RatOp.Outcome` 实例化，`RatOp.check` 使用 `src/number.rs` 预检的闭式估计 `RatOp.estimate`。返回值另要求没有操作数超过检查的上限。检查由陈述的度量构成：尺寸上限的记录 `SizeLimits`、度量 `Size` 与 `SizeCheck.ofSizes`，对 `maxIntegerBits` 与尺寸上限比较，只在操作数、陈述的估计或结果的度量超过上限时拒绝，在不低于全部度量的上限下不拒绝（`SizeCheck.ofSizes_rejects_iff`、`SizeCheck.ofSizes_not_rejects`）；各运算的检查见 FLD-R03、FLD-R05、FLD-R07、FLD-R08、FLD-R09、FLD-R11 与 FLD-R13；检查另度量库检查的存储与变量名（`SizeLimits.maxInputBytes`、`Size.names`、`ratPolyStorage`、`Size.combine`），定义域检验之前另行检查的值以 `SizeCheck.before` 陈述，只由机器字限定的区域以 `SizeCheck.orAbove` 陈述 | 再审裁定：版本 1 被一律报告 `ResourceLimit` 的实现满足，计费量不受约束，而 `DivideContract`、`divRemOp`、`applyOp`/`mapPolyOp` 与带标签的数域运算又排除了代码确有的上下文失败，精化没有既可证又非空真的关系。新关系对成功有义务（`ChargedOutcome.eq_of_within`、`RatOp.outcome_of_within`），并能表示计费失败。版本 2 的首次再审裁定：检查若为自由参数，一律报告 `ResourceLimit` 的实现仍满足义务，所以检查改为由陈述的度量构成，操作数超过上限时也不再容许返回值。第二次再审裁定：度量仍漏了库检查的中间量与存储，义务因而强制库会拒绝的结果；负责人决定为每个中间量陈述度量（容许粗界）并且不作范围变更 |
| 实现的义务 | 无；契约的“计费不依赖上限”列为未覆盖，没有理由 | `Implements amounts check domain run`：计费量在任何状态之前给出；每个状态与观测下的结果满足 `ChargedOutcome`；工作量 $w$ 的成功在每个不小于 $w$ 的预算下是同一成功（`chargeMany_budget`、`ChargedOutcome.budget`、`Implements.eq_of_within`、`Implements.eq_of_calm`、`charged_implements`；有理数 `RatOp.run_implements`）；在由度量构成的检查下，`Implements.eq_of_sizes` 强制返回，`Implements.not_alwaysRejects` 在覆盖陈述度量（操作数、估计与结果）的尺寸上限下（如默认尺寸上限）排除总报 `ResourceLimit` 的实现；计费量由实现给出，规格不给上界，成功只在预算覆盖它们时才有保证；有多个结果的契约（代数数）以 `AlgebraicNumbers.ImplementsContract` 在任何状态与上限之前固定结果；素域求逆与带余除法另有义务 `Fields.PrimeInverseImplements` 与 `Polynomials.PrimeDivRemImplements` | 新增义务；契约 Accounting 的 Determinism 规则由未覆盖改为陈述；计费量无界按首次再审的意见写明，计费过多的实现规格不能检出 |
| `SizeChecked.ok_within` | 返回值是精确结果且不超过 `maxIntegerBits` | 删去；`RatOp.outcome_ok` 给出同一结论，`ChargedOutcome.ok` 另给出全部计费成功与最终工作量 | 结论不减弱 |
| `SizeChecked.domain_first` | 在任何状态下，定义域错误原样传出 | 删去；`ChargedOutcome.domain_first`：定义域错误在计费之后原样传出，只有计费失败或操作数复核的 `ResourceLimit` 可以在其前，结果大小检查从不取代它 | 范围变更（减弱结论）。版本 1 与代码不符：有理数除法在判零之前计费 1 单位，`Polynomial::div_rem` 先复核输入；再审证明 `sizeChecked_ratDivOp_zero` 在 `maxWork = 0` 时也成立，而代码此时第一次计费就失败 |
| `SizeChecked.oversized` | 超过上限的结果恰为 `ResourceLimit` | 删去；`RatOp.outcome_oversized`：超过上限的结果是 `ResourceLimit` 或上下文失败 | 范围变更（减弱结论，加入计费失败），理由同上 |
| `sizeChecked_bind` | 只检查结果的实现满足契约 | 删去；可满足性由 `charged_outcome`（结果关系对每个状态、计费、检查与操作层结果可满足）、`charged_implements` 与 `RatOp.run_implements` 给出 | 可满足性保留，并扩到实现的义务 |
| `sizeChecked_ratDivOp_zero` | $a/0$ 在任何状态下恰为 `DivisionByZero`，包括 `maxWork = 0` | 删去；`ratDiv_zero_outcome_witness`：计费 1 单位、工作量上限 10 时恰为计费之后的 `DivisionByZero`，即使 `maxIntegerBits = 0`；工作量上限为 0 时恰为计费失败的 `ResourceLimit`，状态不变 | 范围变更（减弱结论）。版本 1 对代码为假，FLD-R12 的反例同样改写 |
| `sizeChecked_witness` | `maxIntegerBits = 1` 时结果 $2$ 只能是 `ResourceLimit`， $2$ 位时可以返回 | 删去；`ratDiv_outcome_witness`：商 $1/2$ 在 $3$ 位时必须返回； $2$ 位时返回与 `ResourceLimit` 都被接受，因为估计为 $3$ 位； $1$ 位时只能是 `ResourceLimit`。`ratDiv_run_witness`：按文档次序的实现在 $3$ 位时返回 $1/2$，在 $2$ 位时报告 `ResourceLimit` | 加强：成功路径有强制值的见证。再审简报建议的“ $2$ 位时恰为 $1/2$”与 `src/number.rs` 矛盾（ $1/2$ 的估计为 $3$ 位），登记的见证用 $3$ 位 |
| 整数幂的大小检查 | 无 | `ratPowEstimate`（ $\lvert n \rvert \cdot \mathit{bits}(a) + 1$）、`ratPowCheck`（指数上限为参数，在求逆之前复核）、`ratBits_pow_le`、`ratPowCheck_not_rejects`、`ratPow_outcome_of_within`；指数超过上限时不返回值（`ratPow_large_exponent_not_returned`），精化把指数上限绑定到 `SizeLimits.maxExponent`；见证 `ratPow_two_thirds`、`ratPow_returned_witness`、`ratPow_exponent_limit_witness`、`ratPow_estimate_witness` | 新增义务；平方步骤的检查只在该估计之上拒绝是精化的义务 |
| 带标签的数域运算 | `NumberField.Tagged.*_eq_error_iff` 只陈述操作层 | 这些陈述不变；新增请求上下文下的 `NumberField.Tagged.add_charged_error`、`NumberField.Tagged.sub_charged_error`、`NumberField.Tagged.mul_charged_error`、`NumberField.Tagged.div_charged_error`、`NumberField.Tagged.charged_mismatch_first`、`NumberField.Tagged.mul_charged_same` 与见证 `sqrtTwo_mismatch_charged`、`sqrtTwo_square_charged`，它们对每个检查成立；陈述的检查 `Polynomials.taggedSumCheck`、`taggedMulCheck`、`taggedDivCheck`（四条不拒绝定理）与见证 `Polynomials.sqrtTwo_square_stated_witness`；第三轮起检查另度量操作数连同其域的存储、扩展 Euclid 求逆的每一步与未约化乘积的存储，分别构造的域以 `Polynomials.taggedSeparateCheck` 度量嵌入的比较，见证另有 `Polynomials.sqrtTwo_div_stated_witness`、`sqrtTwo_unreduced_storage_witness` 与 `sqrtTwo_separate_square_witness`；第四轮起分别构造的域的义务是 `Polynomials.SeparateImplements`（`TaggedOp`、`TaggedOp.apply`、`TaggedOp.estimate`，可满足性 `separateImplements_satisfiable`），对每对所存嵌入证书成立，见证另有 `sqrtTwo_separate_sum_witness` | 新增，不改变旧陈述 |
| 素域的“判零先于计费” | 契约的规则，规格没有陈述 | `ChargedOutcome.uncharged`（没有计费的路径在任何状态下恰为操作层的结果）、`primeInverseOp_zero_uncharged`、`primeInverse_zero_uncharged_witness`、`Polynomials.divRemOutcome_zero_uncharged`、`Polynomials.divRemOutcome_prime_zero_witness`；实现的义务 `Fields.PrimeInverseImplements` 与 `Polynomials.PrimeDivRemImplements`：零操作数与零除数不计费（推论 `Fields.PrimeInverseImplements.zero` 与 `Polynomials.PrimeDivRemImplements.zero_divisor`，可满足性 `Fields.primeInverseImplements_witness` 与 `Polynomials.primeDivRemImplements_witness`，`Fields.primeInverseImplements_excludes_charge_first`） | 新增；规则成为义务是首次再审的意见 |
| 判零的精确性 | 只登记可靠性 `ratIsZero_sound`、`primeIsZero_sound`、`NumberField.isZero_sound`，一律答 `unknown` 的判零也满足 | 新增 `ratIsZero_exact`、`ratIsZero_ne_unknown`、`primeIsZero_exact`、`primeIsZero_ne_unknown`、`NumberField.isZero_exact`、`NumberField.isZero_ne_unknown`；精化的义务是等于这些精确判零 | 加强登记的义务；定义不变 |
| 规范形的定理形式 | `rationals`、`NumberField.canonical`、`densePrime`、`reducedFractions`、`rationalFunctions`、`mvRationalFunctions` 与 `ReducedFraction.interpret` 不被任何登记定理用到，因而不在门的公理审计之内 | 登记 `rationals_unique`、`rationals_complete`、`primeField_complete`、`NumberField.canonical_unique`、`NumberField.canonical_complete`、`Polynomials.densePrime_unique`、`densePrime_complete`、`reducedFractions_unique`、`reducedFractions_complete`、`rationalFunctions_unique`、`rationalFunctions_complete`、`mvRationalFunctions_unique`、`mvRationalFunctions_complete`、`ReducedFraction.interpret_eq_div`、`ReducedFraction.interpret_eq_iff` | 含义不变；这些定义进入公理审计 |
| `Monomials.DivideContract` | 非零除子时，结果是任一满足 `IsOrderedDivision` 的商与余式 | 非零除子时，结果恰为 `orderedDivision m f g`；`σ`、`m`、`K`、`[Field K]` 与 `s` 改为节变量，参数次序不变 | 加强。版本 1 接受置换或交换次序的答案、 $x \div [x, x]$ 的商 $[2, -1]$，以及 $0 \div [1, 1]$ 的 $([1, -1], 0)$；新契约是函数（`divideContract_iff`），它接受的结果版本 1 都接受（`divideContract_isOrderedDivision`） |
| `divideContract_exists`、`divideContract_zero_divisor`、`divideContract_empty` | 基于版本 1 的定义；`divideContract_exists` 的证明取 Mathlib 的 `MonomialOrder.div` | 文本不变，基于新定义：`divideContract_exists` 因而更强（唯一的结果是 `divideOp m f g`），证明不再用 `MonomialOrder.div`；后两条含义不变 | 加强或不变 |
| 有序除法的算法与请求上下文 | 无 | `firstDivisor`、`quotientTerm`、`workSize`、`divisionLoop`、`orderedDivision`、`divide`、`divideOp` 及其定理；`DivideOutcome` 及其定理；陈述的检查 `divideCheck`（`mvSize`、`divisionSteps`、`divideEstimate`）；见证（FLD-R07 所列，含 `divide_ex2_witness`） | 新增 |
| `DivideContract` 与 `division_witness` 的文档注释 | `DivideContract`：“结果不唯一：它依赖除子顺序，不是模理想的标准形”，对版本 1 的契约为假；`division_witness`：“给出商 $y$ 与 $0$ 及余式 $y$” | `DivideContract`：结果是文档算法 `orderedDivision` 的结果，它是有序除法（`divideContract_isOrderedDivision`）而不是模理想的标准形，依赖除子次序（`orderedDivision_depends_on_order`）；`division_witness`：文档的结果满足有序除法的条件，除法恰好返回它由 `orderedDivision_ex2` 陈述 | 再审裁定：文档注释与陈述一致；只改文档注释 |
| 块消元序的见证 | 无 | `Monomials.block_leading_witness` | 新增 |
| `Polynomials.PartialHom` 与命名空间 `PartialHom` 的节变量 | `[Field K] [Field L]` | `[CommRing K] [CommRing L]`；受影响的定义为 `PartialHom.apply`、`PartialHom.ι`、`PartialHom.mapPoly`、`PartialHom.ofRingHom`、`PartialHom.applyOp`、`PartialHom.mapPolyOp`，17 条登记定理的结论文字不变而前提更弱 | 推广：包含生产中的 `IntegerResidues`（ $\mathbb{Z} \to \mathbb F_p$）与 `MultiPolynomial::constant`；每条新陈述蕴含旧陈述 |
| `PartialHom.applyOp`、`PartialHom.mapPolyOp`、`PartialHom.applyOp_ne_error`、`PartialHom.mapPolyOp_ne_error` 的文档注释 | “应用部分同态从不是错误”“映射多项式从不是错误” | 任何元素或多项式都不使映射成为错误，定义域外是结果状态；陈述只涉及映射本身的结果，不涉及请求上下文的失败 | 陈述不变；请求上下文下由 `mapCheck`、`PartialHom.applyOutcome_*` 与 `PartialHom.mapPolyOutcome_*` 陈述 |
| 全同态的像与生产中的边 | 无 | `PartialHom.ofRingHom_apply`、`PartialHom.ofRingHom_mapPoly_eq`、`PartialHom.ofRingHom_applyOp`、`PartialHom.ofRingHom_mapPolyOp`；`intResidues`、`mvConstants` 及其见证；第四轮另有 `ratCoefficients`（`RationalCoefficients`）、`narrowingOp` 与 `rationalValuesOp`（`Narrowing`、`RationalValues`）、它们的检查 `ratCoefficientsCheck`、`narrowingCheck` 与 `rationalValuesCheck`（各有不拒绝定理）与必须返回的见证 | 新增 |
| 单变量带余除法在请求上下文下 | `divRemOp` 只陈述操作层 | `divRemOp` 不变；新增 `DivRemOutcome` 及其定理与见证；文档长除法 `longDivide` 与陈述的检查 `ratDivRemCheck`、`primeDivRemCheck`、`fieldDivRemCheck`（数域上的多项式），见证 `ratDivRem_witness`、`primeDivRem_witness`、`fieldDivRem_stated_witness` | 新增 |
| 多元首一 GCD 与请求上下文下的 GCD | 无，也没有列为未覆盖 | `mvMonic`、`mvMonicGcd`、`MvGcdContract` 及其定理与见证；请求上下文下有理数、数域上多项式与多元 GCD 的检查 `ratGcdCheck`、`fieldGcdCheck`、`mvGcdCheck`（分解路径以 `mvFactorEstimate` 度量，`MvGcdWords` 的机器字区域可以拒绝每个值）及其见证 | 新增 |
| 分式域 | 没有见证 | 零为 $0/1$（`rationalFunctions_zero`、`mvRationalFunctions_zero`）、约分的形式（`isRelPrime_cofactors`、`mvRationalFunctions_cancel`、`mvRationalFunctions_one_div`）与 FLD-R10 的见证 | 新增 |
| 多元存储形式的首项 | 无 | `sparseMvPoly_leading` | 新增；存储形式的含义不变 |
| 模块依赖 | `Polynomials` 不导入 `Monomials` | `Polynomials` 导入 `Monomials`（见证用到 `Monomials.lex` 与 `Monomials.grlex`）与 `AlgebraicNumbers`（分别构造的数域的检查用到 `ComplexCert` 与 `AlgebraicLimits`），`Monomials` 不得导入 `Polynomials`，`AlgebraicNumbers` 只导入 `Fields` | 依赖变化 |
| 代数数 | 没有规格；提案以“证书不唯一”把它列为未覆盖 | 新模块 `Casxi.Spec.AlgebraicNumbers` 与新需求 FLD-R13：运算的义务 `AlgebraicNumbers.ImplementsContract` 在任何状态与上限之前固定证书，`AlgebraicNumbers.ChargedContract` 是它在单个状态下的推论；尺寸检查 `AlgebraicNumbers.algCheck` 由陈述的度量构成，库检查的每个中间量都有度量（有理路径精确，无理路径为粗界）；`compare` 与 `mathematically_equals` 有请求上下文下的成功义务（蕴含部分正确性），最小多项式以族形式陈述，求值对每个所存嵌入证书陈述，判零满足 `Fields.Implements`，`from_rational` 在 `RealCert.fromRationalCheck` 与 `ComplexCert.fromRationalCheck` 下满足 `Fields.Implements`（第四轮）；复数最小多项式、数域元素的求值与细化有契约 | 负责人决定在本版本规定；“证书不唯一”只排除 `Canonical`，不妨碍以 $\mathbb{R}$ 与 $\mathbb{C}$ 中的值解释；义务的形式按首次再审的意见确定，度量按第二次再审之后负责人的决定写出 |
| 其余计划中的系数域 | 无理由地列为 cas/0.5/F01 后续任务的约束 | 由 cas/0.5/V02/T04（本提案的后续版本）规定，是 cas/0.5/F01/T06–T08 与 cas/0.5/V02/T03 的验收依赖 | 负责人决定；计划已登记 |
| 只改文档注释 | — | `Fields`：模块文档注释（三层运算，不含提案编号）、`FieldError`、“Errors of the operation layer”与“Accounting”两节、`NumberField.Tagged.*_eq_error_iff` 与 `NumberField.Tagged.div_mismatch_first`（写明“在操作层”）、请求上下文一节的引言，以及原先把有序除法称为有多种结果的契约的一节说明（改为代数数）；`Monomials`：模块文档注释；`Polynomials`：`PartialHom.ofRingHom`（“整个域”改为“整个环”）、部分同态一节的说明（交换环，请求上下文经 `Fields.ChargedOutcome` 进入）、`mvRationalFunctions`（引用见证）、存储表示一节的说明（条目不变式是精化的表示不变式）与模块文档注释；`Fields` 另新增导入 `Mathlib.Data.Nat.Size` | 陈述不变 |
| FLD-R01 的存储表示 | 以 `sparsePoly`、`sparseMvPoly` 为 `BTreeMap` 形式唯一性的规格 | `BTreeMap` 形式的条目不变式写入需求，是精化的表示不变式，列为规格未覆盖 | 范围变更（删去规格未陈述的覆盖）。两者的规范谓词为 `True`，不陈述条目不变式 |
| FLD-R04 的主元句 | “主元选取只使用答案为 no 的元素”，引 `Tri.pivot_ne_zero` | 只说答案为 no 的元素非零，主元的选取规则不属于本需求；新增判零的精确性 | 范围变更（删去未陈述的声明）。`Tri.pivot_ne_zero` 不约束主元的选取；主元规则留在契约，骨架的组合由 cas/0.5/V02/T03 承担 |
| FLD-R11 | “操作层的 `applyOp` 与 `mapPolyOp` 从不报告错误”；部分同态要求域 | 定义域外的元素从不是错误；请求上下文下只有计费失败与映射陈述的检查可以失败；部分同态在交换环之间 | 范围变更（需求文字减弱）：与代码一致，映射对象返回 `Result<MapResult>`，计费与容器的检查可以失败 |
| FLD-R12 | 保守预检“可以对本可容纳的结果提前报告 `ResourceLimit`”，没有限制；反例“ $a/0$ 在任何上限下都报告 `DivisionByZero`”；表后的“FLD-R12 的澄清”一段 | 只在陈述的估计超过上限时可以提前报告，给出有理数的估计；反例分为工作量充足与无剩余工作量两种情形；计费不依赖上限写入需求；澄清一段删去，内容并入本表 `SizeChecked.domain_first` 与 `sizeChecked_ratDivOp_zero` 两行；检查由陈述的度量构成，操作数超过上限时不返回值；计费量不受规格约束，成功只在预算覆盖它们时才有保证；检查另度量库检查的存储与变量名，库所做的每个检查都有陈述的度量（没有闭式的以粗界陈述），只在度量超过上限或机器字界不成立时可以拒绝；第二轮写入的“度量没有覆盖的存储不容许 `ResourceLimit`，精化以前提陈述它们在上限内”在第三轮删去 | 预检的限制与计费不依赖上限是加强；反例的改写是范围变更（需求文字减弱）：版本 1 的反例在工作量耗尽时为假，`src/number.rs` 在判零之前计费 |
| FLD-R06、FLD-R07、FLD-R09、FLD-R10 | FLD-R07 以 `division_witness` 为结果依赖次序的见证；FLD-R06、FLD-R10 的例子没有登记的见证；FLD-R09 只有单变量 | 引用新的见证与多元 GCD；FLD-R07 由等式见证两个除子次序 | 再审裁定 |
| 设计说明中 `BTreeMap` 模型的前提 | “以 `Monomials.total` 与 `antisymm` 为前提，这两条已在规格中证明而不是假设” | 两者讲的是 Mathlib 的序；`Monomial::cmp` 只在键不变式成立时与之一致；`monomial-orders` 以不变式为假设，精化须对存储的键建立它们 | 删去多于陈述的说法 |
| 未覆盖部分 | 含 Algebraic numbers、“确定性与计费不依赖上限”与“输入复核”，各项没有理由 | 删去这三项（已陈述）；新增“存储条目”“检查的参数”“粗界”与代数数的其余部分；第二轮曾新增的“陈述度量之外的存储”与代数数中间对象没有度量的缺口在第三轮删去（都已陈述）；保留以外的复最小多项式不再列为未覆盖；每项给出理由或承担的任务 | 再审裁定 |
| 变异负例 | 没有除子次序的变异 | 增加反转除子次序、在估计不超过上限时报告 `ResourceLimit`、陈述检查下总报 `ResourceLimit`（包括数域除法、分别构造的数域的积与和、各 GCD、`FieldPolynomial` 的带余除法、映射对象、`from_rational`、求值与无理部分上的复运算）、返回指数超过上限的幂、素域先计费再判零、按状态或预算选取代数数证书、总是失败的比较与代数数的其余变异；规格不能检出的变异（固定过大证书、计费过多、粗界区域内的过度拒绝、跳过陈述为估计的检查、机器字区域、退化的上限与参数、没有陈述的运算）列明，见 [规格不能检出的变异](#规格不能检出的变异) | 再审裁定；跳过未约化乘积的存储检查在第三次再审之后改列为不能检出 |
| 第二次再审列为范围变更的五项 | — | 陈述度量之外的存储、`FieldPolynomial` 带余除法没有检查、GCD 没有请求上下文的陈述、`compare` 与 `mathematically_equals` 只有部分正确性、复数消元次数为上界：都已陈述，不作范围变更 | 负责人决定（第二次再审之后） |
| 粗界 | — | 没有操作数闭式的量以由操作数的度量算出的界陈述，比库容许更多的 `ResourceLimit`（[粗界与库阈值](#粗界与库阈值)，含有序除法与长除法的步骤合并项数的过度近似）；其中 $\sqrt{2} + \sqrt{3}$（ $19591$ 位，库自 $18$ 位）与 $3 + 4i$ 的最小多项式（ $5037$ 位，库自 $7$ 位）这两个文档的例子，以及无理部分上的复运算 $1/(\sqrt{2} + i)$（ $4649$ 位，库自 $14$ 位）与 $(\sqrt{2} + i) + (\sqrt{2} + i)$（ $19591$ 位，库自 $10$ 位）的阈值高于默认的 `max_integer_bits`（ $4096$ 位），默认上限下义务不强制这些结果 | 范围说明：负责人决定容许粗而可靠的界并在本表列出；第三次再审之后负责人另接受粗阈值高于默认上限，包括文档的例子与无理部分上的复运算，收紧留给 cas/0.5/V02/T05；在库阈值与粗界之间报告 `ResourceLimit` 的实现满足义务，规格不能检出 |
| 陈述为估计的检查 | — | 估计超过上限只容许 `ResourceLimit`，不禁止返回值，跳过陈述为估计一部分的中间检查（数域乘积未约化的存储、分解单元、Sturm 链）的实现满足义务，在库报告 `ResourceLimit` 处返回值 | 范围说明：负责人决定（第三次再审之后）列为规格不能检出的变异，结果关系不变 |

casxi-cas 的契约 `docs/conventions/coefficient-fields.md` 随版本 2 改了这些规则：Ordered division 写出文档算法；Error priorities 第 3 条与 Accounting 的 Size limits 写明保守预检只在陈述的估计超过上限时可以拒绝放得下的结果，给出有理数与整数幂的估计以及多项式、数域与代数数运算的估计，并写明操作数超过上限时不返回值；Error priorities 第 1 条写明素域实现对零操作数与零除数不计费；Accounting 的 Determinism 写明代数数在所有上限、预算与观测下返回同一证书，Amounts 写明契约不给计费量上界；Algebraic numbers 写出证书的有效性，并新增 Minimal polynomial、Evaluation、Request context 与 Stored size。Domains 表给出 `AlgebraicNumbers.RealCert` 与 `AlgebraicNumbers.ComplexCert`（不是规范形）；Specification correspondence 的引言写出由度量构成的检查与 `AlgebraicNumbers.ImplementsContract`，各行覆盖四个模块与三层运算，新增请求上下文下的运算、确定性、有理数结果大小、素域例外、代数数各行与代数数的尺寸检查一行；未覆盖部分新增 Stored entries、Storage that the measures leave out 与代数数的其余部分（含中间对象的缺口），删去确定性、输入复核、关于 `SizeChecked` 文档注释的说明与保留之外的复最小多项式。第三轮另改了这些规则：Accounting 的 Size limits 写出存储（节点、字节与变量名）、扩展 Euclid 的步骤、未约化乘积的存储、代数数与分别构造的域的度量以及机器字界；Algebraic numbers 新增 Refinement，改写 Not canonical、Evaluation、Request context 与 Stored size（每个中间量的度量与粗界的例子）；Specification correspondence 的引言写出 `Fields.SizeCheck.before` 与唯一结果的族形式，数域、带余除法、数域上的带余除法与 GCD、GCD、有序除法、映射与代数数各行补上新的定义与定理；未覆盖部分以 Parameters of the checks 与 Coarse stated bounds 取代 Storage that the measures leave out，Algebraic numbers beyond their values 删去中间对象的缺口，新增固定过大证书的说明。第四轮另改了这些规则：Algebraic numbers 的 Minimal polynomial 写明 $3 + 4i$ 的例子在默认上限下不被强制，Request context 标出高于默认上限的阈值并写出 `from_rational` 的检查；Error priorities 第 1 条写出复数倒数与商的例外，第 3 条引用它；Accounting 的 Size limits 给出默认尺寸上限内达到机器字区域的例子；Map objects 点名 `Narrowing`、`RationalValues` 与 `RationalCoefficients` 的规格名与检查；Specification correspondence 的引言写出 `Polynomials.SeparateImplements` 与“估计不禁止返回值”，映射与代数数各行补上新的定义与定理；未覆盖部分的 Algebraic numbers beyond their values 点名 `ComplexAlgebraic::new`、`from_real` 与 `evaluate_complex`、`evaluate_algebraic` 各入口，The homomorphism graph 点名新的映射见证，Parameters of the checks 说明分别构造的域所存的证书不是参数并给出机器字区域的例子，Coarse stated bounds 标出高于默认上限的阈值、补上 $\sqrt{2} + i$ 的两个运算与除法步骤合并项数的过度近似、把 `FieldPolynomial` 的数改为证明中的上界并删去集成者样本的比值，新增 Checks stated as estimates。

### 已登记定义的新旧文字

`Casxi.Spec.Fields`，版本 1 的大小契约（删去）：

```lean
def SizeChecked (s : State) (r out : Except FieldError ℚ) : Prop :=
  match r with
  | .error e => out = .error e
  | .ok q => out = checkBits s q ∨ out = .error .resourceLimit
```

版本 2 的结果关系与实现的义务：

```lean
inductive OpError where
  | context (failure : Failure)
  | field (error : FieldError)
  deriving DecidableEq, Repr

structure SizeCheck (α : Type*) where
  inputsAbove : Prop
  estimateAbove : Prop
  above : α → Prop

def SizeCheck.Rejects {α : Type*} (c : SizeCheck α) : Except FieldError α → Prop
  | .error _ => c.inputsAbove
  | .ok a => c.inputsAbove ∨ c.estimateAbove ∨ c.above a

def ChargedOutcome {α : Type*} (s : State) (charges : List (ℕ × Observations))
    (check : SizeCheck α) (domain : Except FieldError α) : Except OpError α × State → Prop
  | (.ok a, t) =>
    domain = .ok a ∧ ¬check.inputsAbove ∧ ¬check.above a ∧ chargeMany s charges = (none, t)
  | (.error (.field e), t) =>
    (domain = .error e ∧ chargeMany s charges = (none, t)) ∨
      (e = .resourceLimit ∧ check.Rejects domain ∧
        ∃ pre, pre <+: charges ∧ chargeMany s pre = (none, t))
  | (.error (.context f), t) => chargeMany s charges = (some f, t)

def Implements (amounts : List ℕ) (check : Limits → SizeCheck α) (domain : Except FieldError α)
    (run : State → (ℕ → Observations) → Except OpError α × State) : Prop :=
  (∀ s obs, ChargedOutcome s (chargesOf obs amounts 0) (check s.limits) domain (run s obs)) ∧
    ∀ s obs a t W, run s obs = (.ok a, t) → t.work ≤ W →
      run (withBudget s W) obs = (.ok a, withBudget t W)
```

有理数的检查是 `RatOp.check op l a b := ⟨False, l.maxIntegerBits < op.estimate a b, fun q => l.maxIntegerBits < ratBits q⟩`，`RatOp.Outcome op s charges a b := ChargedOutcome s charges (op.check s.limits a b) (op.exact a b)`。删去的六条定理与替代如下：

```lean
-- 版本 1
theorem SizeChecked.ok_within {s : State} {r : Except FieldError ℚ} {q : ℚ}
    (h : SizeChecked s r (.ok q)) : r = .ok q ∧ ratBits q ≤ s.limits.maxIntegerBits
theorem SizeChecked.domain_first (s : State) (e : FieldError) (out : Except FieldError ℚ) :
    SizeChecked s (.error e) out ↔ out = .error e
theorem SizeChecked.oversized (s : State) (q : ℚ) (out : Except FieldError ℚ)
    (h : s.limits.maxIntegerBits < ratBits q) :
    SizeChecked s (.ok q) out ↔ out = .error .resourceLimit
theorem sizeChecked_bind (s : State) (r : Except FieldError ℚ) :
    SizeChecked s r (r.bind (checkBits s))
theorem sizeChecked_ratDivOp_zero (s : State) (a : ℚ) (out : Except FieldError ℚ) :
    SizeChecked s (ratDivOp a 0) out ↔ out = .error .divisionByZero
theorem sizeChecked_witness :
    (∀ out, SizeChecked (initial ⟨10, 1, 0, 0, 0, 0⟩ false) (.ok 2) out ↔
      out = .error .resourceLimit) ∧
      SizeChecked (initial ⟨10, 2, 0, 0, 0, 0⟩ false) (.ok 2) (.ok 2)

-- 版本 2
theorem RatOp.outcome_ok {op : RatOp} {s t : State} {charges : List (ℕ × Observations)}
    {a b c : ℚ} (h : op.Outcome s charges a b (.ok c, t)) :
    op.exact a b = .ok c ∧ ratBits c ≤ s.limits.maxIntegerBits
theorem ChargedOutcome.domain_first {e : FieldError} {out : Except OpError α}
    (he : domain = .error e) (h : ChargedOutcome s charges check domain (out, t)) :
    (out = .error (.field e) ∧ chargeMany s charges = (none, t)) ∨
      (∃ f, out = .error (.context f)) ∨
      (check.inputsAbove ∧ out = .error (.field .resourceLimit))
theorem RatOp.outcome_oversized {op : RatOp} {s t : State} {charges : List (ℕ × Observations)}
    {a b c : ℚ} {out : Except OpError ℚ} (he : op.exact a b = .ok c)
    (hb : s.limits.maxIntegerBits < ratBits c) (h : op.Outcome s charges a b (out, t)) :
    out = .error (.field .resourceLimit) ∨ ∃ f, out = .error (.context f)
theorem charged_outcome (s : State) (charges : List (ℕ × Observations)) (check : SizeCheck α)
    (domain : Except FieldError α) :
    ChargedOutcome s charges check domain (charged s charges check domain)
-- 以及 charged_implements、RatOp.run_implements；
-- ratDiv_zero_outcome_witness 与 ratDiv_outcome_witness、ratDiv_run_witness 的陈述见上表
```

`Casxi.Spec.Monomials`，有序除法的契约：

```lean
-- 版本 1
def DivideContract {K : Type*} [Field K] {s : ℕ} (f : MvPolynomial σ K)
    (g : Fin s → MvPolynomial σ K)
    (result : Except Fields.FieldError ((Fin s → MvPolynomial σ K) × MvPolynomial σ K)) :
    Prop :=
  ((∃ i, g i = 0) → result = .error .divisionByZero) ∧
    ((∀ i, g i ≠ 0) → ∃ q r, result = .ok (q, r) ∧ IsOrderedDivision m f g q r)

-- 版本 2（σ、m、K、[Field K] 与 s 为节变量）
def DivideContract (f : MvPolynomial σ K) (g : Fin s → MvPolynomial σ K)
    (result : Except Fields.FieldError ((Fin s → MvPolynomial σ K) × MvPolynomial σ K)) :
    Prop :=
  ((∃ i, g i = 0) → result = .error .divisionByZero) ∧
    ((∀ i, g i ≠ 0) → result = .ok (orderedDivision m f g))

noncomputable def divisionLoop (g : Fin s → MvPolynomial σ K) (q : Fin s → MvPolynomial σ K)
    (r w : MvPolynomial σ K) : (Fin s → MvPolynomial σ K) × MvPolynomial σ K :=
  open Classical in
  if w = 0 then (q, r)
  else
    match hi : firstDivisor m g (m.degree w) with
    | .some i =>
      divisionLoop g (q + Pi.single i (quotientTerm m w (g i))) r
        (w - quotientTerm m w (g i) * g i)
    | .none => divisionLoop g q (r + m.leadingTerm w) (w - m.leadingTerm w)
termination_by WellFounded.wrap (wellFounded_lt (α := WithBot m.syn)) (workSize m w)

noncomputable def orderedDivision (f : MvPolynomial σ K) (g : Fin s → MvPolynomial σ K) :
    (Fin s → MvPolynomial σ K) × MvPolynomial σ K :=
  divisionLoop m g 0 0 f
```

其中 `firstDivisor m g d` 是 `Fin.find?` 找到的第一个满足 `g i ≠ 0 ∧ m.degree (g i) ≤ d` 的下标，`quotientTerm m w b := monomial (m.degree w - m.degree b) (m.leadingCoeff w / m.leadingCoeff b)`。

`Casxi.Spec.Polynomials`，部分同态：

```lean
-- 版本 1
structure PartialHom (K L : Type*) [Field K] [Field L] where
  domain : Subring K
  map : domain →+* L
variable {K L : Type*} [Field K] [Field L] (φ : PartialHom K L)

-- 版本 2
structure PartialHom (K L : Type*) [CommRing K] [CommRing L] where
  domain : Subring K
  map : domain →+* L
variable {K L : Type*} [CommRing K] [CommRing L] (φ : PartialHom K L)
```

前提变弱而结论文字不变的 17 条登记定理是 `Polynomials.PartialHom.apply_none_iff`、`PartialHom.apply_zero`、`PartialHom.apply_one`、`PartialHom.apply_add`、`PartialHom.apply_mul`、`PartialHom.mem_rangeS_iff`、`PartialHom.mapPoly_none_iff`、`PartialHom.mapPoly_eq_some_iff`、`PartialHom.mapPoly_add`、`PartialHom.mapPoly_mul`、`PartialHom.ofRingHom_mapPoly`、`PartialHom.applyOp_ne_error`、`PartialHom.applyOp_eq_notInDomain_iff`、`PartialHom.applyOp_eq_mapped_iff`、`PartialHom.mapPolyOp_ne_error`、`PartialHom.mapPolyOp_eq_notInDomain_iff` 与 `PartialHom.mapPolyOp_eq_mapped_iff`。请求上下文下的包装都是新定义，不改变旧陈述：

```lean
-- Casxi.Spec.Monomials
def DivideOutcome (f : MvPolynomial σ K) (g : Fin s → MvPolynomial σ K) (st : State)
    (charges : List (ℕ × Observations))
    (check : SizeCheck ((Fin s → MvPolynomial σ K) × MvPolynomial σ K)) :
    Except OpError ((Fin s → MvPolynomial σ K) × MvPolynomial σ K) × State → Prop :=
  ChargedOutcome st charges check (divideOp m f g)

-- Casxi.Spec.Polynomials
def DivRemOutcome (a b : K[X]) (s : State) (charges : List (ℕ × Observations))
    (check : SizeCheck (K[X] × K[X])) : Except OpError (K[X] × K[X]) × State → Prop :=
  ChargedOutcome s charges check (divRemOp a b)

def mapCheck {α : Type*} (l : Casxi.Spec.Context.Limits) (sl : Fields.SizeLimits)
    (input : Fields.Size) (image : α → Fields.Size) : Fields.SizeCheck (MapResult α) :=
  Fields.SizeCheck.ofSizes l sl input ⊥ (MapResult.size image)

-- Casxi.Spec.AlgebraicNumbers
def ChargedContract {C : Type*} (contract : Except FieldError C → Prop) (s : State)
    (charges : List (ℕ × Observations)) (check : SizeCheck C) (out : Except OpError C × State) :
    Prop :=
  ∃ r, contract r ∧ ChargedOutcome s charges check r out

def ImplementsContract {C ι : Type*} (contract : Except FieldError C → Prop) (amounts : List ℕ)
    (check : ι → Limits → SizeCheck C)
    (run : ι → State → (ℕ → Observations) → Except OpError C × State) : Prop :=
  ∃ r, contract r ∧ ∀ x, Implements amounts (check x) r (run x)
```

本节中 `ChargedOutcome` 的返回值分支与 `mapCheck` 是第二轮修订的文字，`ImplementsContract` 是第三轮把上限的索引推广到任意类型之后的文字；此前的文字见下两节。

### 首次再审之后的修订

本节记录第二轮修订（casxi-cas `abc7d44`，本提案 `12d893b`）。其中“度量没有覆盖的存储与代数数的中间对象是记明的例外”等说法与当时的代数数检查已由第三轮修订取代，见 [第二次再审之后的修订](#第二次再审之后的修订)。

版本 2 的首次独立再审（2026-10-18，需求视角与 Lean 严格性视角各一名审查者，复核者交叉核对）审查 casxi-cas `verify/field-spec-v2` 的 `1a07f20` 与本提案当时的文本，结论为不接受。两项主要意见：有理数与有理数整数幂以外，每个请求上下文关系的大小检查都是精化选定的自由参数，有序除法、带余除法、映射、带标签的数域运算与代数数因而都被总报 `ResourceLimit` 的实现满足；`AlgebraicNumbers.ChargedContract` 在每个状态中另选证书，在检查结果证书时对每个无理值都容许 `ResourceLimit`，代数数也没有确定性的义务。次要意见：素域判零先于计费不是义务；`inputsAbove` 容许返回值；请求上下文下没有整数幂的见证；复数最小多项式与 `evaluate_embedding` 没有契约；计费量无界而 `Implements` 的文档注释说得更多；计划行与状态页过时；细项是判零与比较在 Rust 中计费而在规格中是纯函数。修订采用复核者给出的方案：检查由陈述的度量构成，而不是把自由的检查记为范围变更；代数数的义务在任何状态之前固定结果，而不是只在每个被证明的结果都被拒绝时才容许 `ResourceLimit`。

修订后的已登记定理：`Casxi.Spec.Fields` 由 145 条变为 176 条，`Casxi.Spec.Monomials` 由 84 条变为 93 条，`Casxi.Spec.Polynomials` 由 116 条变为 144 条，`Casxi.Spec.AlgebraicNumbers` 由 90 条变为 134 条；四个模块由 435 条变为 547 条（新增 112 条：`Fields` 31 条、`Monomials` 9 条、`Polynomials` 28 条、`AlgebraicNumbers` 44 条，其中 16 条是代数数各检查的不拒绝定理），全部 13 个规格模块由 1491 条变为 1603 条。没有删去声明，也没有删去或减弱登记定理；新增定理的文档注释都以 `Feature: <功能 ID>.` 开头，只依赖 `propext`、`Classical.choice` 与 `Quot.sound`。其他规格与证明用到的名称（`Fields.chargeMany`、`chargeMany_valid`、`chargeMany_limits`、`chargeMany_work_bounded`、`Tri` 与 `Tri.Sound`、`Fraction`、`Polynomials.divRemOp`、`densePrime` 与 `Monomials` 的各个序）的文字与含义不变。

| 项 | 首次再审时 | 修订后 | 性质 |
| --- | --- | --- | --- |
| `Fields.ChargedOutcome` 的返回值分支 | `domain = .ok a ∧ ¬check.above a ∧ chargeMany s charges = (none, t)` | 另要求 `¬check.inputsAbove`：操作数超过检查的上限时不返回值；错误分支不变 | 含义改变，容许的结果更少。建立在它之上的关系文字不变而容许的结果随之更少：`Fields.Implements`、`Fields.RatOp.Outcome`、`Monomials.DivideOutcome`、`Polynomials.DivRemOutcome`、映射的结果关系、`Fields.NumberField.Tagged` 的 `*_charged` 关系与 `AlgebraicNumbers.ChargedContract`。`RatOp.check` 的 `inputsAbove` 为 `False`，有理数的登记陈述不变；以这些关系为前提的登记定理文字不变而仍成立，对实现的约束因此不减弱 |
| `Fields.charged` | 返回值在 `check.above a` 时改报 `ResourceLimit` | 在 `check.inputsAbove ∨ check.above a` 时改报 | 随结果关系改变，`charged_outcome` 仍成立 |
| `Polynomials.mapCheck` | 参数是任意命题 `inputsAbove` 与 `above`，没有估计 | 参数是上限 `l`、尺寸上限 `sl`、输入的度量 `input` 与像的度量 `image`，定义为 `Fields.SizeCheck.ofSizes l sl input ⊥ (MapResult.size image)` | 含义改变：自由的命题改为陈述的度量 |
| `Fields.ChargedOutcome.ok` | 结论为操作层的结果、不超过上限、计费成功与最终工作量 | 结论末尾另加 `¬check.inputsAbove` | 加强 |
| `Polynomials.PartialHom.applyOutcome_notInDomain`、`PartialHom.mapPolyOutcome_notInDomain` | 对 `mapCheck inputsAbove above` 陈述，第三种情形为 `inputsAbove` 且结果是 `ResourceLimit` | 对 `mapCheck l sl input image` 陈述，第三种情形为 `¬input.Within l sl` 且结果是 `ResourceLimit` | 随 `mapCheck` 改写，其余情形不变 |
| `Polynomials.intReductionSeven_outside_charged` | 对任意 `above : ZMod 7 → Prop` 以 `mapCheck False above` 陈述 | 对任意 `l`、`sl` 与 `image : ZMod 7 → Size` 以 `mapCheck l sl ⊥ image` 陈述，两个等价不变 | 随 `mapCheck` 改写 |
| `AlgebraicNumbers.chargedContract_certifies_ok` | 结论为证书有效、值为期望值、不超过上限与计费成功 | 结论末尾另加 `¬check.inputsAbove` | 加强 |
| 代数数运算的义务 | 单个状态下的关系 `ChargedContract`，即 `∃ r, contract r ∧ ChargedOutcome s charges check r out`，结果在每个状态中另选 | `AlgebraicNumbers.ImplementsContract`：结果在任何状态与任何尺寸上限之前固定，在每组尺寸上限下满足 `Fields.Implements`；`ChargedContract` 只是推论（`ImplementsContract.chargedContract`），它与 `chargedContract_certifies_of_within` 的文档注释如此说明，陈述不变；登记 `ImplementsContract.budget`、`ImplementsContract.ok_eq`、`ImplementsContract.eq_of_calm`、`ImplementsContract.eq_of_sizes`、`ImplementsContract.not_alwaysRejects`、可满足性 `implementsContract_charged`，以及无理结果在证书度量的检查下必须返回的见证 `sqrtTwo_reciprocal_must_return` | 义务加强（Lean 文字没有改变旧陈述） |
| 有理数以外的大小检查 | 每个运算的检查是精化选定的自由参数 | 由 `Fields.SizeCheck.ofSizes` 从陈述的度量构成：`Monomials.divideCheck`；`Polynomials.ratDivRemCheck`、`primeDivRemCheck`、`intResiduesCheck`、`mvConstantsCheck`、`taggedSumCheck`、`taggedMulCheck`、`taggedDivCheck` 与新的 `mapCheck`；代数数各入口的检查（FLD-R13 所列）；每个检查有不拒绝定理，每类运算有非平凡检查下必须返回的见证 | 义务加强。通用关系 `DivideOutcome`、`DivRemOutcome` 与 `NumberField.Tagged` 的 `*_charged` 关系保留检查参数，它们的定理对每个检查成立；运算的义务是陈述的检查。度量没有覆盖的存储与代数数的中间对象是记明的例外 |
| 素域判零先于计费 | 只有关于没有计费的路径（`charges = []`）的定理 | 义务 `Fields.PrimeInverseImplements` 与 `Polynomials.PrimeDivRemImplements`：零操作数与零除数不计费，`primeDivRemCheck x l a 0` 为 `Fields.SizeCheck.unbounded`；推论在任何状态下都是 `invariant` 或 `DivisionByZero` | 义务加强 |
| 整数幂在请求上下文下的见证 | 只有操作层的 `fraction_witness` | `Fields.ratPow_two_thirds`、`ratPow_returned_witness`、`ratPow_exponent_limit_witness`、`ratPow_estimate_witness`、`ratPow_large_exponent_not_returned`；精化把 `ratPowCheck` 的指数上限绑定到 `SizeLimits.maxExponent` | 新增 |
| 复数最小多项式与求值 | 保留之外的复最小多项式列为未覆盖；`evaluate_embedding` 只有存在性定理 | `AlgebraicNumbers.ComplexCert.minimalPolynomial`（保留的多项式，否则为值的 `minpoly ℚ`）与 `NumberFieldEmbedding.EvaluateContract`，及其定理与见证 | 新增 |
| 判零与比较在请求上下文下 | 纯函数，没有精化义务 | 判零满足 `Fields.Implements`，检查为 `AlgebraicNumbers.testCheck`；`compare` 与 `mathematically_equals` 满足部分正确性 `AlgebraicNumbers.PartialAnswer` | 新增义务；比较只陈述部分正确性，因为细化区间的检查没有陈述度量 |
| 计费量的说明 | `Implements` 的文档注释说总是失败的运算不满足它 | 删去这句；`Implements` 与 `ImplementsContract` 的文档注释和契约写明计费量由实现给出、规格不给上界，成功只在预算覆盖它们时才有保证，计费过多的实现满足义务而从不返回 | 只改文档注释，删去多于陈述的说法 |
| 只改文档注释 | — | `Fields`：模块文档注释、请求上下文一节（有多个结果的契约写成 `∃ r, contract r ∧ ∀ x, Implements amounts (check x) r (run x)` 并引用 `AlgebraicNumbers.ImplementsContract`）、`SizeCheck`、`ChargedOutcome.ok`、`charged`、`Implements`，以及有理数、素域与数域各节的引言；`Monomials` 与 `Polynomials`：模块文档注释、各节引言与 `intReductionSeven_outside_charged` 的文档注释（陈述的改变见上）；`AlgebraicNumbers`：模块文档注释、请求上下文一节、`ChargedContract`、`chargedContract_certifies_ok`、`chargedContract_certifies_of_within`，以及引用各检查定理的尺寸一节 | 陈述不变 |

改变的已登记文字，首次再审时与修订后：

```lean
-- Casxi.Spec.Fields，ChargedOutcome 的返回值分支（错误分支不变）
  | (.ok a, t) => domain = .ok a ∧ ¬check.above a ∧ chargeMany s charges = (none, t)
-- 修订后
  | (.ok a, t) =>
    domain = .ok a ∧ ¬check.inputsAbove ∧ ¬check.above a ∧ chargeMany s charges = (none, t)

-- Casxi.Spec.Fields，charged 的返回值情形
    | .ok a => if check.above a then (.error (.field .resourceLimit), t) else (.ok a, t)
-- 修订后
    | .ok a =>
      if check.inputsAbove ∨ check.above a then (.error (.field .resourceLimit), t) else (.ok a, t)

-- Casxi.Spec.Fields
theorem ChargedOutcome.ok {a : α} (h : ChargedOutcome s charges check domain (.ok a, t)) :
    domain = .ok a ∧ ¬check.above a ∧ chargeMany s charges = (none, t) ∧
      t.work = s.work + (charges.map Prod.fst).sum
-- 修订后
theorem ChargedOutcome.ok {a : α} (h : ChargedOutcome s charges check domain (.ok a, t)) :
    domain = .ok a ∧ ¬check.above a ∧ chargeMany s charges = (none, t) ∧
      t.work = s.work + (charges.map Prod.fst).sum ∧ ¬check.inputsAbove

-- Casxi.Spec.Polynomials
def mapCheck {α : Type*} (inputsAbove : Prop) (above : α → Prop) :
    Fields.SizeCheck (MapResult α) where
  inputsAbove := inputsAbove
  estimateAbove := False
  above
    | .mapped a => above a
    | .notInDomain => False
-- 修订后
def mapCheck {α : Type*} (l : Casxi.Spec.Context.Limits) (sl : Fields.SizeLimits)
    (input : Fields.Size) (image : α → Fields.Size) : Fields.SizeCheck (MapResult α) :=
  Fields.SizeCheck.ofSizes l sl input ⊥ (MapResult.size image)

-- Casxi.Spec.Polynomials（PartialHom.mapPolyOutcome_notInDomain 同样改写，
-- 以 image : L[X] → Size 与前提 hp : ∃ n, p.coeff n ∉ φ.domain 陈述 φ.mapPolyOp p）
theorem applyOutcome_notInDomain {inputsAbove : Prop} {above : L → Prop} {x : K}
    (hx : x ∉ φ.domain) {out : Except OpError (MapResult L)}
    (h : ChargedOutcome s charges (mapCheck inputsAbove above) (φ.applyOp x) (out, t)) :
    (out = .ok .notInDomain ∧ chargeMany s charges = (none, t)) ∨
      (∃ f, out = .error (.context f) ∧ chargeMany s charges = (some f, t)) ∨
      (inputsAbove ∧ out = .error (.field .resourceLimit))
-- 修订后
theorem applyOutcome_notInDomain {l : Limits} {sl : SizeLimits} {input : Size}
    {image : L → Size} {x : K} (hx : x ∉ φ.domain) {out : Except OpError (MapResult L)}
    (h : ChargedOutcome s charges (mapCheck l sl input image) (φ.applyOp x) (out, t)) :
    (out = .ok .notInDomain ∧ chargeMany s charges = (none, t)) ∨
      (∃ f, out = .error (.context f) ∧ chargeMany s charges = (some f, t)) ∨
      (¬input.Within l sl ∧ out = .error (.field .resourceLimit))

-- Casxi.Spec.Polynomials
theorem intReductionSeven_outside_charged (above : ZMod 7 → Prop) :
    (∀ out, ChargedOutcome (initial ⟨10, 0, 0, 0, 0, 0⟩ false) [(1, ⟨false, false, false⟩)]
        (mapCheck False above) (intReductionSeven.applyOp (1 / 7)) out ↔
      out = (.ok .notInDomain, { initial ⟨10, 0, 0, 0, 0, 0⟩ false with work := 1 })) ∧
      ∀ out, ChargedOutcome (initial ⟨0, 0, 0, 0, 0, 0⟩ false) [(1, ⟨false, false, false⟩)]
        (mapCheck False above) (intReductionSeven.applyOp (1 / 7)) out ↔
      out = (.error (.context .resourceLimit), initial ⟨0, 0, 0, 0, 0, 0⟩ false)
-- 修订后：参数为 (l : Limits) (sl : SizeLimits) (image : ZMod 7 → Size)，
-- 两处 mapCheck False above 改为 mapCheck l sl ⊥ image，其余不变

-- Casxi.Spec.AlgebraicNumbers
theorem chargedContract_certifies_ok {c : C}
    (h : ChargedContract (Certifies valid value expected) s charges check (.ok c, t)) :
    valid c ∧ expected = .ok (value c) ∧ ¬check.above c ∧ chargeMany s charges = (none, t)
-- 修订后
theorem chargedContract_certifies_ok {c : C}
    (h : ChargedContract (Certifies valid value expected) s charges check (.ok c, t)) :
    valid c ∧ expected = .ok (value c) ∧ ¬check.above c ∧
      chargeMany s charges = (none, t) ∧ ¬check.inputsAbove
```

新增的主要定义（文档注释从略；命名空间内的定义按全名书写）：

```lean
-- Casxi.Spec.Fields
structure SizeLimits where
  maxExponent : ℕ
  maxDegree : ℕ
  maxTerms : ℕ
  maxNodes : ℕ
  maxBytes : ℕ
  maxFactorCells : ℕ
  deriving DecidableEq, Repr

@[ext] structure Size where
  bits : ℕ := 0
  exponent : ℕ := 0
  degree : ℕ := 0
  terms : ℕ := 0
  nodes : ℕ := 0
  bytes : ℕ := 0
  cells : ℕ := 0
  deriving DecidableEq, Repr

def Size.bound (l : Limits) (x : SizeLimits) : Size :=
  ⟨l.maxIntegerBits, x.maxExponent, x.maxDegree, x.maxTerms, x.maxNodes, x.maxBytes,
    x.maxFactorCells⟩

def Size.Within (l : Limits) (x : SizeLimits) (z : Size) : Prop := z ≤ bound l x

def SizeCheck.ofSizes (l : Limits) (x : SizeLimits) (inputs estimate : Size)
    (result : α → Size) : SizeCheck α where
  inputsAbove := ¬inputs.Within l x
  estimateAbove := ¬estimate.Within l x
  above a := ¬(result a).Within l x

def PrimeInverseImplements (p : ℕ) [Fact p.Prime] (amounts : ZMod p → List ℕ)
    (run : ZMod p → State → (ℕ → Observations) → Except OpError (ZMod p) × State) : Prop :=
  (∀ a, Implements (amounts a) (fun _ => SizeCheck.unbounded) (primeInverseOp p a) (run a)) ∧
    amounts 0 = []

-- Casxi.Spec.Polynomials
def PrimeDivRemImplements (p : ℕ) [Fact p.Prime] (x : SizeLimits)
    (amounts : (ZMod p)[X] → (ZMod p)[X] → List ℕ)
    (run : (ZMod p)[X] → (ZMod p)[X] → State → (ℕ → Observations) →
      Except OpError ((ZMod p)[X] × (ZMod p)[X]) × State) : Prop :=
  (∀ a b, Implements (amounts a b) (fun l => primeDivRemCheck x l a b) (divRemOp a b) (run a b)) ∧
    ∀ a, amounts a 0 = []

-- Casxi.Spec.AlgebraicNumbers
def PartialAnswer {α : Type*} (answer : α)
    (run : State → (ℕ → Observations) → Except OpError α × State) : Prop :=
  ∀ s obs, match (run s obs).1 with
    | .ok a => a = answer
    | .error (.field e) => e = .resourceLimit
    | .error (.context _) => True

noncomputable def ComplexCert.minimalPolynomial (z : ComplexCert) : ℚ[X] :=
  match z.minimal with
  | some p => p
  | none => minpoly ℚ z.value

def NumberFieldEmbedding.EvaluateContract (F : NumberField) (e : F.Element)
    (out : Except FieldError ComplexCert) : Prop :=
  ComplexCert.Certifies (.ok (embed F e.interpret)) out
```

各运算的陈述检查（`Monomials.divideCheck`、`Polynomials.ratDivRemCheck`、`primeDivRemCheck`、`intResiduesCheck`、`mvConstantsCheck`、`taggedSumCheck`、`taggedMulCheck`、`taggedDivCheck`，以及 `AlgebraicNumbers` 的十五个入口检查与通用的 `ComplexCert.check`）都是 `Fields.SizeCheck.ofSizes` 的实例，度量与估计见 FLD-R05、FLD-R07、FLD-R08、FLD-R11 与 FLD-R13 及 casxi-cas 的契约。

### 第二次再审之后的修订

本节记录第三轮修订。版本 2 的第二次独立再审（2026-10-18，需求视角与 Lean 严格性视角各一名审查者，复核者交叉核对）审查 casxi-cas `verify/field-spec-v2` 的 `abc7d44` 与本提案当时的文本 `12d893b`，结论为不接受：需求视角不接受，Lean 严格性视角附次要修改接受，复核者确认并扩大了需求视角的主要意见。主要意见：前两轮去掉了空真，义务却偏到另一面，对代数数与数域除法强制了库不给出的结果与错误种类，而契约与功能文档容许库拒绝它们。在陈述度量附近，库对每个被测的无理运算与复数有理部分的运算都拒绝，包括 FLD-R13 自己登记的必须返回见证： $i \cdot i$ 在 $1$ 位被强制而库自 $3$ 位返回， $3 + 4i$ 的最小多项式在 $5$ 位被强制而库自 $7$ 位， $1/\sqrt{2}$ 的库证书在 $4$ 位被强制而库自 $9$ 位， $\sqrt{2} \cdot \sqrt{2}$ 与 $-\sqrt{2}$ 在 $2$ 位被强制而库自 $5$ 与 $7$ 位； $1/(0 + 0i)$ 在 $1$ 位被强制为 `DivisionByZero`，而库先计算范数并报告 `ResourceLimit`；数域中 $1/(1 + a)$ 在 $3$ 位被强制而库自 $4$ 位，原因是扩展 Euclid 的步骤没有度量。次要意见：陈述度量之外的存储、`FieldPolynomial` 带余除法没有陈述的检查、GCD 没有请求上下文的陈述、`compare` 与 `mathematically_equals` 只有部分正确性、复数消元次数为上界，这些是真正的范围变更，却没有标为范围变更，也没有负责人的接受；规格不能检出的若干变异没有列出（固定过大有效证书、总是失败的比较、总报 `ResourceLimit` 的数域多项式除法与存储检查）。细项：固定尺寸上限的义务只在上限覆盖操作数时排除总报 `ResourceLimit` 的实现；求值检查的嵌入证书是无约束的参数；契约称消元次数对 `max_terms` 检查，而代码只检查 `max_degree` 与 `max_nodes`；状态页的 V02/T00 行仍描述版本 1。

负责人的决定（2026-10-18）：

- **主要意见按方案 (a) 完整处理**：为库检查的每个中间量陈述度量；没有操作数闭式的量可以用由运算对象的度量算出的粗而可靠的界陈述，粗界须在差异表中列出（见 [粗界与库阈值](#粗界与库阈值)）；然后重新推导每个必须返回的见证，并在库上恰以所述上限运行核对。
- **次要意见不作范围变更**：存储、`FieldPolynomial` 的带余除法与各 GCD 都陈述检查；`compare` 与 `mathematically_equals` 得到请求上下文下的成功义务；复数运算的消元次数改为精确。
- **粗阈值可以高于默认上限**（2026-10-19，第三次再审之后补充）：负责人接受文档的例子 $\sqrt{2} + \sqrt{3}$（ $19591$ 位，库自 $18$ 位）与 $3 + 4i$ 的最小多项式（ $5037$ 位，库自 $7$ 位），以及无理部分上的复运算 $1/(\sqrt{2} + i)$（ $4649$ 位，库自 $14$ 位）与 $(\sqrt{2} + i) + (\sqrt{2} + i)$（ $19591$ 位，库自 $10$ 位）的粗阈值高于默认的 `max_integer_bits`（ $4096$ 位）：默认上限下义务不强制这些结果，收紧留给 cas/0.5/V02/T05。

第三轮修订在 casxi-cas `verify/field-spec-v2` 上分三部分完成，集成时连同前两轮的 13 个提交一起变基到 `main@a45d9bc`（CAS-FUNC-001 版本 2 合并之后；括号中为变基后的提交）：

1. **与决定无关的修正**（`2e74e4f`、`445dfbc`，即 `0141757`、`d793df8`）：数域除法的扩展 Euclid 步骤；以节点与字节计的存储与变量名（`Fields.Size.names`、`Fields.SizeLimits.maxInputBytes`、`Fields.ratPolyStorage`、`Monomials.mvStorage`），数域检查另度量操作数所在的域与结果的存储；`FieldPolynomial` 的带余除法与 GCD、有理数与多元 GCD 的检查；细项（排除总报 `ResourceLimit` 的说法限于覆盖操作数的尺寸上限，`AlgebraicNumbers.NumberFieldEmbedding.StoredEmbedding`，契约的消元次数检查）。它的独立核查不接受。阻塞意见：数域乘法与除法的陈述检查漏了库对未约化乘积的存储检查（`FieldElement` 的二元运算经 `NumberField::element` 重绑定乘积），规格在 `max_symbolic_bytes = 277` 时强制 $(2^{40} + 2^{40} a)^2$ 返回，而库自 $296$ 字节起才返回。应改意见：代数数的度量把变量名记为 $0$，而库对证书多项式的变量名检查 `max_input_bytes`，例如 $1/\sqrt{2}$ 在 `max_input_bytes = 0` 时被强制而库拒绝。细项：分别构造的域的条件义务没有陈述的前提，`AlgebraicNumbers.NumberFieldEmbedding.StoredEmbedding` 不是求值义务的前提，粗界须列为范围说明，多元 GCD 的分解路径可以拒绝每个值。
2. **代数数的度量**（实部 `c3c44b3`、复部 `f6df407`，即 `e08205e`、`4e596d2`，建立在 `abc7d44` 之上）：按负责人的决定为实与复代数数的运算和数域元素在嵌入处的求值陈述库检查的每个中间量，给出 `compare` 与 `mathematically_equals` 的成功义务、精确的消元次数、在判零之前检查的复数除数范数与细化的契约。每个必须返回的见证都在库上恰以所述上限运行过；实部另扫描 $1676$ 个案例，复部的有理部分扫描 $1088$ 个案例，都没有违例。
3. **集成**（`19fd41a`、`dc767b8`、`8d1941a`）：合入两部分并去掉重复的定义（`AlgebraicNumbers.storagePair` 改用 `Fields.Size.combine`，删去与 `sqrtTwo_embedding_size` 重复的 `ofReal_sqrtTwo_size`），处理核查的全部意见：数域乘积与商检查未约化乘积的存储；代数数的每个多项式有一个字节的变量名，必须返回的见证假设 `max_input_bytes` 至少为 $1$；求值的义务对每个所存嵌入证书成立；最小多项式的义务改为族形式；消元因子 else 分支有见证；多元 GCD 的分解路径以粗界度量，只留机器字区域；分别构造的数域以 `Fields.SizeCheck.before` 陈述嵌入的比较，删去第三轮中途引入的 `Fields.ImplementsWhere`。对库的扫描另发现一处不可靠的输入：复数倒数与商把非零除数的粗范数界也当作操作数度量，禁止了库返回的值（如 $1/(\sqrt{2} + i)$ 自 $14$ 位），由 `AlgebraicNumbers.ComplexCert.zeroPre` 改正，只有零除数的范数是精确的操作数度量。集成的独立核查接受 `8d1941a`，只有三个细项（见 [再审与复核](#再审与复核)）。

第三轮之后的登记定理：`Casxi.Spec.Fields` 由 176 条变为 190 条，`Casxi.Spec.Monomials` 由 93 条变为 97 条，`Casxi.Spec.Polynomials` 由 144 条变为 175 条，`Casxi.Spec.AlgebraicNumbers` 由 134 条变为 217 条；四个模块由 547 条变为 679 条（增 135 条、删 3 条），`8d1941a` 上全部 13 个规格模块共 1813 条，其中 `Functions` 与 `Rewriting` 的 78 条增量来自同期合并的 CAS-FUNC-001 版本 2。删去的登记定理是 `AlgebraicNumbers.ComplexCert.check_not_rejects`、`RealCert.binaryCheck_not_rejects` 与 `complexMinimalPolynomial_charged_witness`；第三轮中途登记、集成时又删去的有 `Fields.Implements.implementsWhere`、`ImplementsWhere.eq_of_sizes`、`ImplementsWhere.field_error`、`ImplementsWhere.ok`、`implementsWhere_iff` 与 `Polynomials.mvGcdCheck_factors`。新增定理的文档注释都以 `Feature: <功能 ID>.` 开头，四个模块的 679 条只依赖 `propext`、`Classical.choice` 与 `Quot.sound`。其他规格与证明用到的名称（`Fields.chargeMany`、`chargeMany_valid`、`chargeMany_limits`、`chargeMany_work_bounded`、`Tri` 与 `Tri.Sound`、`Fraction`、`ratBits`、`Polynomials.divRemOp`、`densePrime` 与 `Monomials` 的各个序）的文字与含义不变；仓库中没有其他使用者受影响，调用已改签名的外部探针（`ratDivRemCheck x l`、`divideCheck m x l`、`taggedMulCheck sl l`、`taggedDivCheck sl l`、`mvConstantsCheck σ sl l`、六个字段的 `SizeLimits` 字面量与以 `SizeLimits` 为索引的代数数检查）须补上新的参数。

#### 已登记定义与陈述的改变

下表列出第二次再审所审的 `abc7d44` 与 `8d1941a` 之间改变或删去的全部已登记定义与定理（机械比较去掉注释后为 70 个改变、7 个删去、698 个新增的声明），以及新增的主要定义与义务。加入的度量都是库确实检查的量：它们使检查在更多情形下容许 `ResourceLimit`，成功义务只在更大的上限下生效。第二次再审时的陈述因此强制了库会拒绝的结果；这些改变是负责人按方案 (a) 决定的修正，逐项标为“减弱成功义务”并给出理由。另一方面，求值、最小多项式、`compare` 与 `mathematically_equals` 的义务加强（对每个所存证书、对全部上限、新增成功义务）。

| 项 | 第二次再审时（`abc7d44`） | 第三轮之后（`8d1941a`） | 性质 |
| --- | --- | --- | --- |
| `Fields.SizeLimits`、`Fields.SizeLimits.default`、`Fields.SizeLimits.Le` | 六个字段 `maxExponent`、`maxDegree`、`maxTerms`、`maxNodes`、`maxBytes`、`maxFactorCells`；默认值 `⟨4096, 256, 257, 8192, 262144, 65536⟩` | 另有字段 `maxInputBytes`（请求的 `max_input_bytes`），默认值 `⟨4096, 256, 257, 8192, 262144, 65536, 65536⟩`，`Le` 多一个合取项 | 定义扩展；陈述变量名的检查因而多比较一个上限 |
| `Fields.Size`、`Fields.Size.bound`、`Fields.Size.le_def`、`Fields.Size.sup_def`、`Fields.Size.within_iff` | 七个分量 `bits`、`exponent`、`degree`、`terms`、`nodes`、`bytes`、`cells` | 另有分量 `names`（变量名的字节，对 `maxInputBytes`），序、`⊔` 与 `⊥` 随之扩展；三条定理的文字多一个分量 | 定义扩展；不陈述变量名的度量 `names` 为 $0$，效果不变 |
| `Monomials.divideCheck`、`divideCheck_not_rejects`、`divideCheck_implements`、`divide_ex2_witness` | `divideCheck m x l f g`：操作数、`divideEstimate` 与结果，不含存储 | `divideCheck m x r l f g`，多一个环形状参数 `r : RingShape`；操作数与结果另加精确的存储 `mvCost r`，估计另加各步的存储界 `divideStorage m r f g`；两条定理的前提与结论随之改写；见证取 `⟨2, 2⟩`（两个一字节变量名），结论不变（自 $3$ 位返回， $0$ 位不返回） | 减弱成功义务：所加的是库检查的存储；见证的阈值不变 |
| `Polynomials.ratDivRemCheck`、`ratDivRemCheck_not_rejects`、`ratDivRem_witness` | `ratDivRemCheck x l a b` | `ratDivRemCheck x v l a b`：操作数另加 $v$ 字节的变量名；见证取 $v = 1$，结论不变 | 减弱成功义务：库检查变量名 |
| `Polynomials.taggedSumCheck`、`taggedMulCheck`、`taggedDivCheck`、`taggedSumCheck_add_not_rejects`、`taggedSumCheck_sub_not_rejects`、`taggedMulCheck_not_rejects`、`taggedDivCheck_not_rejects` | `taggedSumCheck sl l x y` 等：操作数与结果为 `taggedSize`；商的估计为 `ratPolySize (fieldInverse x.1 y.2.poly) ⊔ fieldMulEstimate x.1 x.2.poly (fieldInverse x.1 y.2.poly)` | 多一个参数 `emb`（所存嵌入证书的度量）；操作数与结果另加连同其域的存储 `taggedStorage emb`；积的估计另加未约化乘积的存储 `ratPolyStorage 1 (x.2.poly * y.2.poly)`；商的估计为 `fieldInverseEstimate x.1 y.2.poly ⊔ fieldMulEstimate x.1 x.2.poly (fieldInverse x.1 y.2.poly) ⊔ ratPolyStorage 1 (x.2.poly * fieldInverse x.1 y.2.poly)`，其中 `fieldInverseEstimate` 含旧的逆元度量，另加扩展 Euclid 的每一步（`ratBezoutEstimate`）、左余因子的约化与逆元的存储；四条定理的前提随之延长 | 减弱成功义务：所加的都是库检查的量（Euclid 步骤的位数、存储、未约化乘积） |
| `Polynomials.sqrtTwo_square_stated_witness` | 用 `taggedMulCheck SizeLimits.default l a a` | 另加 `{emb}` 与 `hemb : emb ≤ sqrtTwoEmbeddingSize`，用 `taggedMulCheck SizeLimits.default emb l a a`；结论不变（自 $5$ 位返回 $2$， $1$ 位不返回） | 随定义改写 |
| `Polynomials.mvConstantsCheck`、`mvConstantsCheck_not_rejects`、`mvConstants_stated_witness` | `mvConstantsCheck σ sl l c := mapCheck l sl (ratSize c) mvSize` | `mvConstantsCheck σ sl r l c := mapCheck l sl (ratSize c ⊔ mvStorage r 0) (fun p => mvSize p ⊔ mvStorage r p)`；见证取 `⟨2, 2⟩`，结论不变 | 减弱成功义务：库检查环的存储 |
| `AlgebraicNumbers.ImplementsContract`、`ImplementsContract.budget`、`ImplementsContract.chargedContract`、`ImplementsContract.eq_of_calm`、`ImplementsContract.ok_eq`、`implementsContract_charged` | 上限的索引固定为 `SizeLimits` | 上限的索引是任意类型 `ι`（代数数运算取 `AlgebraicLimits`，实数最小多项式取 `SizeLimits`）；对索引 `SizeLimits` 含义不变 | 推广 |
| `AlgebraicNumbers.ImplementsContract.eq_of_sizes`、`ImplementsContract.not_alwaysRejects` | 隐式的 `run` | 只多一个显式的 `run` 绑定，索引仍为 `SizeLimits` | 含义不变 |
| `AlgebraicNumbers.RealCert.size`、`storedPolySize`、`sizeLimitsOf`、`sqrtTwo_size_witness` | 带多项式的证书与存储的多项式不计变量名；`sizeLimitsOf` 只有六个字段 | 带多项式时 `names := 1`；`sizeLimitsOf` 另取 `names`；见证的字面量另有 `names := 1` | 减弱成功义务：库对证书多项式的变量名检查 `max_input_bytes` |
| 删去 `AlgebraicNumbers.RealCert.binaryCheck` 与登记定理 `RealCert.binaryCheck_not_rejects` | 实数加减乘除共用一个检查：操作数度量之和（项数相加）、消元次数的上界 `eliminationSize (c.degree * d.degree)` 与两个有理操作数的预检 | 每个运算一个检查 `RealCert.addCheck`、`RealCert.subtractCheck`、`RealCert.multiplyCheck`、`RealCert.divideCheck`（`algCheck l y (pairSize c d) (addEstimate c d) size` 等），各有不拒绝定理；两个操作数一起的度量 `RealCert.pairSize` 是库的存储之和，不再相加项数 | 义务改变：陈述每个中间量；无理路径减弱成功义务（粗界），有理路径精确 |
| `AlgebraicNumbers.RealCert.negateCheck`、`RealCert.reciprocalCheck`、`RealCert.powCheck` 与 `RealCert.negateCheck_not_rejects`、`RealCert.reciprocalCheck_not_rejects`、`RealCert.powCheck_not_rejects` | `SizeCheck.ofSizes l x … (eliminationSize …)`；有理底的幂用 `ratPowEstimate` | `algCheck l y … (negateEstimate c) size` 等，在 `AlgebraicLimits` 下；`negate` 不再有消元次数检查（库没有）；有理底的幂用精确的 `ratPowPreflight`， $(2/3)^{-5}$ 由 $11$ 位改为 $9$ 位强制返回；无理底的幂陈述 $x^k \bmod m$ 的各次乘积 | 无理路径减弱成功义务（粗界）；有理路径加强 |
| `AlgebraicNumbers.RealCert.minimalPolynomialCheck`、`RealCert.minimalPolynomialCheck_not_rejects` | 结果按 `storedPolySize` 检查 | 有理值 $q$ 的 $x - q$ 按 `ratPolySize` 检查，不检查存储（与库相同），否则按 `storedPolySize` | 加强（精确化） |
| 删去 `AlgebraicNumbers.eliminationSize`、`ComplexCert.partDegree`、`ComplexCert.check` 与登记定理 `ComplexCert.check_not_rejects` | 复运算共用的检查：操作数之和与以部分次数之积为上界的消元次数 | 删去，复运算各有检查 | 义务改变 |
| `AlgebraicNumbers.ComplexCert.addCheck`、`ComplexCert.multiplyCheck`、`ComplexCert.negateCheck`、`ComplexCert.normSquaredCheck`、`ComplexCert.reciprocalCheck`、`ComplexCert.divideCheck`、`ComplexCert.powCheck`、`ComplexCert.minimalPolynomialCheck` 与它们的八条不拒绝定理 | `check x l (z.size.merge w.size) e`，`e` 为部分次数之积、其平方或乘积；`add` 与 `subtract`、`negate` 与 `conjugate` 共用检查；最小多项式以 `eliminationSize (2 * z.partDegree) 0` 与 `storedPolySize` 检查 | `algCheck l y (z.pairSize w) (z.addEstimate w) size` 等，在 `AlgebraicLimits` 下陈述分量实运算的每个中间量与所形成复数值的存储，消元次数精确；另有 `ComplexCert.subtractCheck` 与 `ComplexCert.conjugateCheck`；倒数的操作数为 `z.size ⊔ z.zeroPre`，商的为 `z.pairSize w ⊔ w.zeroPre`；最小多项式的估计与结果为 `ComplexCert.minimalPolynomialEstimate` 与 `ComplexCert.minimalPolynomialSize` | 有理部分精确；无理部分减弱成功义务（粗界）；零除数的范数在定义域检验之前复核（库亦然） |
| `AlgebraicNumbers.NumberFieldEmbedding.evaluateCheck`、`NumberFieldEmbedding.evaluateCheck_not_rejects` | `ComplexCert.check x l ((storedPolySize e.poly).merge embedding.size) (embedding.partDegree ^ 2)` | `algCheck l y (elementSize F embedding e) (evaluateEstimate embedding e) ComplexCert.size`：元素连同其域与所存嵌入，实无理嵌入下的多项式像，非实嵌入下 `polynomial_parts` 的 Horner 求值与最后的乘积 | 嵌入的实部与虚部都是有理数时精确（如 $\mathbb{Q}(i)$），无理实嵌入下减弱成功义务（粗界） |
| `AlgebraicNumbers.sqrtTwo_reciprocal_implementsContract`、`sqrtTwo_reciprocal_must_return`、`sqrtTwo_reciprocal_charged_witness`、`sqrtTwo_reciprocal_not_alwaysRejects` | 在 `SizeLimits` 下；不低于 $2$ 位、指数 $1$、次数 $2$、 $3$ 项、 $6$ 节点与 $29$ 字节且覆盖固定证书时必须返回；按文档次序的实现在 $2$ 位返回 | 在 `AlgebraicLimits` 下；必须返回的上限为 $3065$ 位、指数 $1$、次数 $2$、 $3$ 项、 $15$ 节点、 $151$ 字节、 $9$ 个分解单元、 $6$ 个 Sturm 链单元与 $1$ 个输入字节；该实现在默认代数数上限与 $3065$ 位返回， $1$ 位时检查拒绝每个结果 | 减弱成功义务（粗界）：旧见证在库会拒绝的上限下强制返回（库自 $9$ 位返回它的证书） |
| `AlgebraicNumbers.iCert_multiply_must_return` | 上限覆盖操作数之和、`eliminationSize` 与结果证书时必须返回 | 自 $3$ 位、重数 $1$、次数 $1$、 $14$ 节点与 $44$ 字节起必须返回，少于 $3$ 位时检查拒绝每个值，与库相同 | 强制区域改为库的阈值（旧见证在 $1$ 位强制，库自 $3$ 位） |
| `AlgebraicNumbers.sqrtTwo_evaluate_must_return` | 前提为一个固定嵌入证书下的 `ImplementsContract`；上限覆盖元素、嵌入与 `eliminationSize` 时必须返回 | 前提为 `NumberFieldEmbedding.EvaluateImplements`（对每个所存嵌入证书），结论在所存证书 `ComplexCert.ofReal sqrtTwoCert` 处：自 $4021$ 位、指数 $2$、次数 $2$、 $3$ 项、 $15$ 节点、 $242$ 字节、 $9$ 个分解单元、 $6$ 个 Sturm 链单元与 $1$ 个输入字节起必须返回 | 义务对每个所存证书成立（加强）；强制区域减弱为粗界（库自 $7$ 位） |
| 删去登记定理 `AlgebraicNumbers.complexMinimalPolynomial_charged_witness` | $3 + 4i$ 的最小多项式在上限覆盖操作数、`eliminationSize 2 0` 与多项式时必须返回 | 由 `complexMinimalPolynomial_must_return` 取代：族形式，自 $5037$ 位起必须返回，高于默认的 $4096$ 位（库自 $7$ 位） | 减弱成功义务（粗界）：旧见证在库会拒绝的上限下强制返回 |
| `AlgebraicNumbers.PartialAnswer` 的文档注释 | 称 `mathematically_equals` 的检查没有陈述度量，只有部分正确性 | `compare` 与 `mathematically_equals` 有陈述的度量与更强的义务，它们蕴含 `PartialAnswer` | 只改文档注释 |
| 新增（`Fields`） | — | `Size.combine`、`Size.combineList`、`ratPolyStorage`（库的 `polynomial_cost`，精确）；`SizeCheck.orAbove`（机器字区域）与 `SizeCheck.before`（定义域检验之前另行检查的值），各有定理 | 新增 |
| 新增（`Monomials`） | 存储不在度量之内 | `RingShape`、`mvStorage`（库的 `storage_cost`，精确）、`mvCost`、`mvStorageBound`、`mvStepStorage`、`divideStorage`；`divide_ex2_storage_rejects`：不超过 $24$ 个节点或 $59$ 字节时可以拒绝 ex2，库恰自 $25$ 与 $60$ 起返回 | 新增；第二次再审列为范围变更的存储一项不再是范围变更 |
| 新增（`Polynomials`，数域） | 数域除法没有 Euclid 步骤的度量；分别构造的域只有文档中的前提 | 扩展 Euclid 算法 `EuclidStep`、`euclidSteps`、`euclidEnd`（`euclidEnd_bezout`）与其度量 `ratCofactorSize`、`ratEuclidStepSize`、`bezoutLeft`、`ratBezoutEstimate`、`fieldInverseEstimate`；存储 `fieldStorage`、`taggedStorage` 与 `sqrtTwoEmbeddingSize`；估计 `taggedSumEstimate`、`taggedMulEstimate`、`taggedDivEstimate`；分别构造的域的检查 `taggedSeparateCheck`；见证 `sqrtTwo_div_stated_witness`（自 $5$ 位）、`sqrtTwo_div_check_rejects`、`sqrtTwo_unreduced_storage_witness`（ $295$ 与 $296$ 字节）、`sqrtTwo_separate_square_witness`（自 $993$ 位） | 新增义务 |
| 新增（`Polynomials`，带余除法与 GCD） | `FieldPolynomial` 的带余除法没有陈述的检查，GCD 只在运算层陈述 | `fieldDivRemCheck`（`coeffPoly`、`fieldPolySize`、`fieldPolyStorage`、`fieldLongStepSize`、`fieldDivRemEstimate`）、`ratGcdCheck`（`gcdOp`、`ratGcdEstimate`）、`fieldGcdCheck`（`fieldMonicEstimate`、`fieldGcdEstimate`）与 `mvGcdCheck`（`mvGcdOp`、`MvGcdFactors`、`mvMonicEstimate`，分解路径的 `mvFactorEstimate` 与 `MvGcdWords`），各有不拒绝定理与必须返回的见证 | 新增义务；第二次再审列为范围变更的这两项不再是范围变更 |
| 新增（`AlgebraicNumbers`） | `compare` 与 `mathematically_equals` 只有 `PartialAnswer`；细化没有规格；复数消元次数为上界 | 代数数上限 `AlgebraicLimits`、度量 `AlgSize` 与检查 `algCheck`；实数据 `RealData`、消元 `Elimination`、复运算的项 `RealTerm` 与 `ComplexTerm`，各运算的精确消元次数与估计；`RealCert.compareCheck` 与 `ComplexCert.equalsCheck` 下的成功义务（`RealCert.compare_of_implements`、`ComplexCert.mathematicallyEquals_of_implements`，蕴含 `PartialAnswer`）；细化 `RealCert.RefineContract` 与 `RealCert.refineCheck`；`ComplexCert.zeroPre`；族形式 `implementsContract_eq_iff`；求值的义务 `NumberFieldEmbedding.EvaluateImplements` 与 `NumberFieldEmbedding.StoredEmbedding`；else 分支的见证 `minimalPolynomial_factorTests_witness`；各运算的必须返回见证 | 新增义务；第二次再审列为范围变更的比较与消元次数两项不再是范围变更 |
| 模块依赖 | `Polynomials` 导入 `Fields` 与 `Monomials` | 另导入 `AlgebraicNumbers`（`taggedSeparateCheck` 用到 `ComplexCert` 与 `AlgebraicLimits`）；`AlgebraicNumbers` 只导入 `Fields` | 依赖变化 |

第三轮之内，集成相对第一部分 `445dfbc` 与代数数部分 `f6df407` 又改了以下名称，第三轮的核查与代数数部分的报告用的是改动之前的形式；其中相对 `abc7d44` 为新增的名称不在上表中，其余在上表中以最终的形式列出：

- 删去 `Fields.PartialOutcome`、`Fields.ImplementsWhere` 与登记定理 `Fields.implementsWhere_iff`、`Fields.Implements.implementsWhere`、`Fields.ImplementsWhere.ok`、`Fields.ImplementsWhere.field_error`、`Fields.ImplementsWhere.eq_of_sizes`：它们为分别构造的数域给出条件义务（前提之外只有部分正确性），而前提没有定义；代之以陈述的检查 `Polynomials.taggedSeparateCheck`。
- `Polynomials.taggedMulCheck` 与 `taggedDivCheck` 的估计另加未约化乘积的存储，两条不拒绝定理的前提随之延长；`Polynomials.sqrtTwoEmbeddingSize` 另有 `names := 1`。
- `Polynomials.mvGcdCheck` 由任意变量类型收窄到 `Fin n`（库的环与全部见证都用 `Fin n`），估计另加分解路径的 `mvFactorEstimate`，`Fields.SizeCheck.orAbove` 的条件由 `MvGcdFactors a b` 收窄为 `MvGcdFactors a b ∧ MvGcdWords a`；`Polynomials.mvGcdCheck_not_rejects` 随之收窄到 `Fin n`；登记定理 `Polynomials.mvGcdCheck_factors`（分解路径上每个值都可以被拒绝）删去，代之以 `mvGcdCheck_factors_words`（只在机器字区域）、`mvGcdCheck_factors_not_rejects`、`mvGcdCheck_factors_not_alwaysRejects` 与 `mvGcd_factors_witness`。
- `AlgebraicNumbers.storedPolySize_eq` 由 `storedPolySize p = { ratPolySize p ⊔ ratPolyStorage 1 p with names := 0 }` 改为 `storedPolySize p = ratPolySize p ⊔ ratPolyStorage 1 p`；`storedPolySize_X`、`storedPolySize_X_sub_C`、`storedPolySize_X_sq_sub_two`、`storedPolySize_X_sq_add_one` 与 `storedPolySize_X_sq_sub_six` 的字面量另有 `names := 1`；`RealData.size` 对无理值、`RealData.rebound`、`Elimination.roots`、`Elimination.newton`、`Elimination.factorization`、`RealData.sumSamples`、`RealData.productSamples` 与 `RealData.sturmCompare` 另有 `names := 1`。
- `AlgebraicNumbers.RealData.pairSize` 与 `RealCert.pairSize` 改用 `Fields.Size.combine`，定义上相等；未登记的重复定义 `AlgebraicNumbers.storagePair` 与 `ofReal_sqrtTwo_size` 删去。
- `AlgebraicNumbers.ComplexCert.reciprocalCheck` 与 `ComplexCert.divideCheck` 的操作数由 `ComplexCert.normPre` 改为 `ComplexCert.zeroPre`，两条不拒绝定理的前提随之改写（理由见上）。
- 必须返回的见证另加前提 `1 ≤ maxInputBytes`：`AlgebraicNumbers.sqrtTwo_reciprocal_must_return`、`sqrtTwo_negate_must_return`、`sqrtTwo_square_must_return`、`sqrtTwo_pow_two_must_return`、`sqrtTwo_add_sqrtThree_must_return`、`sqrtTwo_compare_sqrtThree_must_return`、`sqrtTwo_refine_must_return`、`sqrtTwo_divide_zero_must_fail`、`iCert_mathematicallyEquals_must_return` 以及下两项的见证；`sqrtTwo_size_witness`、`sqrtThree_data`、`iRoot_size`、`sqrtTwo_embedding_size`、`sqrtTwo_reciprocal_estimate`、`complexMinimalPolynomial_estimate` 与 `evaluate_estimate_witness` 的字面量另有 `names := 1`。
- 最小多项式的见证 `AlgebraicNumbers.sqrtTwo_minimalPolynomial_must_return`、`iRoot_minimalPolynomial_must_return`、`iCert_minimalPolynomial_must_return` 与 `complexMinimalPolynomial_must_return` 由固定上限下的 `Fields.Implements` 改为族形式 `ImplementsContract (fun r => r = .ok _)`，上限显式量化；新增 `AlgebraicNumbers.implementsContract_eq_iff`。
- 求值的见证 `AlgebraicNumbers.sqrtTwo_evaluate_must_return` 与 `iField_evaluate_must_return` 改为在 `NumberFieldEmbedding.EvaluateImplements` 之下，计费量与实现以所存证书为参数，结论在所存证书处；新增 `NumberFieldEmbedding.EvaluateImplements`、`NumberFieldEmbedding.evaluateImplements_satisfiable` 与 `iField_storedEmbedding`。
- 新增 `AlgebraicNumbers.onePlusSqrtTwoCert`、`onePlusSqrtTwoCert_valid`、`sqrtTwoMixedCert` 与 `minimalPolynomial_factorTests_witness`：对 $\sqrt{2} + (1 + \sqrt{2}) i$，消元次数为 $8$，最小多项式的次数不超过 $4$，因子检验是全部消元因子的检验，最小多项式是其中之一。

改变的已登记文字，第二次再审时与第三轮之后（节选；全部 77 个改变或删去的声明的逐字新旧文字保存在本机交接目录 `handoff/2026-10-18-field-spec-v2/round3-integrate-probes/stmtdiff-round3.txt`，不入库）：

```lean
-- Casxi.Spec.Fields，第二次再审时
structure SizeLimits where
  maxExponent : ℕ
  maxDegree : ℕ
  maxTerms : ℕ
  maxNodes : ℕ
  maxBytes : ℕ
  maxFactorCells : ℕ
  deriving DecidableEq, Repr
-- 第三轮之后：maxFactorCells 之后另有字段 maxInputBytes : ℕ；
-- Size 在 cells : ℕ := 0 之后另有 names : ℕ := 0，Size.bound 末尾另取 x.maxInputBytes

-- Casxi.Spec.Fields，第三轮新增
def SizeCheck.orAbove (c : SizeCheck α) (P : Prop) : SizeCheck α :=
  { c with estimateAbove := c.estimateAbove ∨ P }

def SizeCheck.before (c : SizeCheck α) (exact bound fails : Prop) : SizeCheck α :=
  { c with inputsAbove := c.inputsAbove ∨ exact ∨ (fails ∧ bound)
           estimateAbove := c.estimateAbove ∨ bound }

-- Casxi.Spec.Polynomials，第二次再审时
noncomputable def taggedMulCheck (sl : SizeLimits) (l : Limits) (x y : NumberField.Tagged) :
    SizeCheck NumberField.Tagged :=
  SizeCheck.ofSizes l sl (taggedSize x ⊔ taggedSize y) (fieldMulEstimate x.1 x.2.poly y.2.poly)
    taggedSize

noncomputable def taggedDivCheck (sl : SizeLimits) (l : Limits) (x y : NumberField.Tagged) :
    SizeCheck NumberField.Tagged :=
  SizeCheck.ofSizes l sl (taggedSize x ⊔ taggedSize y)
    (ratPolySize (fieldInverse x.1 y.2.poly) ⊔
      fieldMulEstimate x.1 x.2.poly (fieldInverse x.1 y.2.poly))
    taggedSize
-- 第三轮之后
noncomputable def taggedMulCheck (sl : SizeLimits) (emb : Size) (l : Limits)
    (x y : NumberField.Tagged) : SizeCheck NumberField.Tagged :=
  SizeCheck.ofSizes l sl (taggedSize x ⊔ taggedSize y ⊔ taggedStorage emb x ⊔ taggedStorage emb y)
    (fieldMulEstimate x.1 x.2.poly y.2.poly ⊔ ratPolyStorage 1 (x.2.poly * y.2.poly))
    fun r => taggedSize r ⊔ taggedStorage emb r

noncomputable def taggedDivCheck (sl : SizeLimits) (emb : Size) (l : Limits)
    (x y : NumberField.Tagged) : SizeCheck NumberField.Tagged :=
  SizeCheck.ofSizes l sl (taggedSize x ⊔ taggedSize y ⊔ taggedStorage emb x ⊔ taggedStorage emb y)
    (fieldInverseEstimate x.1 y.2.poly ⊔
      fieldMulEstimate x.1 x.2.poly (fieldInverse x.1 y.2.poly) ⊔
      ratPolyStorage 1 (x.2.poly * fieldInverse x.1 y.2.poly))
    fun r => taggedSize r ⊔ taggedStorage emb r

-- Casxi.Spec.Polynomials，第三轮新增
noncomputable def taggedSeparateCheck (y : AlgebraicLimits) (l : Limits) (z w : ComplexCert)
    (x x' : NumberField.Tagged) (estimate : Size) (domain : Except FieldError NumberField.Tagged) :
    SizeCheck NumberField.Tagged :=
  (SizeCheck.ofSizes l y.size
      (taggedSize x ⊔ taggedSize x' ⊔ taggedStorage z.size x ⊔ taggedStorage w.size x') estimate
      fun r => taggedSize r ⊔ taggedStorage z.size r).before
    (x.1.minimal = x'.1.minimal ∧ ¬(z.pairSize w).Within l y.size)
    (x.1.minimal = x'.1.minimal ∧ ¬(z.equalsEstimate w).Within l y)
    (∃ e, domain = .error e)

noncomputable def mvGcdCheck (x : SizeLimits) (r : RingShape) (l : Limits)
    (a b : MvPolynomial (Fin n) ℚ) : SizeCheck (MvPolynomial (Fin n) ℚ) :=
  (SizeCheck.ofSizes l x (mvSize a ⊔ mvSize b ⊔ mvCost r [a, b])
    (mvMonicEstimate m r a ⊔ mvMonicEstimate m r b ⊔ mvSize (1 : MvPolynomial (Fin n) ℚ) ⊔
      mvStorage r (1 : MvPolynomial (Fin n) ℚ) ⊔
      (if MvGcdFactors a b then mvFactorEstimate m r a b else ⊥))
    fun g => mvSize g ⊔ mvStorage r g).orAbove (MvGcdFactors a b ∧ MvGcdWords a)

def MvGcdWords (a : MvPolynomial (Fin n) ℚ) : Prop :=
  AlgebraicNumbers.wordPrimes < kronProduct a ∨
    AlgebraicNumbers.wordPrimes ≤ (kronElimination a).factorization.prime

-- Casxi.Spec.AlgebraicNumbers，第二次再审时
def ImplementsContract {C : Type*} (contract : Except FieldError C → Prop) (amounts : List ℕ)
    (check : SizeLimits → Limits → SizeCheck C)
    (run : SizeLimits → State → (ℕ → Observations) → Except OpError C × State) : Prop :=
  ∃ r, contract r ∧ ∀ x, Implements amounts (check x) r (run x)

noncomputable def ComplexCert.reciprocalCheck (x : SizeLimits) (l : Limits) (z : ComplexCert) :
    SizeCheck ComplexCert :=
  check x l z.size (z.partDegree ^ 2)
-- 第三轮之后
def ImplementsContract {C ι : Type*} (contract : Except FieldError C → Prop) (amounts : List ℕ)
    (check : ι → Limits → SizeCheck C)
    (run : ι → State → (ℕ → Observations) → Except OpError C × State) : Prop :=
  ∃ r, contract r ∧ ∀ x, Implements amounts (check x) r (run x)

structure AlgebraicLimits where
  size : SizeLimits
  maxRootCells : ℕ
  deriving DecidableEq, Repr

def algCheck {α : Type*} (l : Limits) (y : AlgebraicLimits) (inputs : Size) (estimate : AlgSize)
    (result : α → Size) : SizeCheck α where
  inputsAbove := ¬inputs.Within l y.size
  estimateAbove := ¬estimate.Within l y
  above a := ¬(result a).Within l y.size

noncomputable def ComplexCert.reciprocalCheck (y : AlgebraicLimits) (l : Limits) (z : ComplexCert) :
    SizeCheck ComplexCert :=
  algCheck l y (z.size ⊔ z.zeroPre) z.reciprocalEstimate size

noncomputable def ComplexCert.zeroPre (z : ComplexCert) : Size := if z.isZero then z.normPre else ⊥

def NumberFieldEmbedding.StoredEmbedding (F : NumberField) (z : ComplexCert) : Prop :=
  z.Valid ∧ z.value = F.embedding

def NumberFieldEmbedding.EvaluateImplements (F : NumberField) (e : F.Element)
    (amounts : ComplexCert → List ℕ)
    (run : ComplexCert → AlgebraicLimits → State → (ℕ → Observations) →
      Except OpError ComplexCert × State) : Prop :=
  ∀ z, StoredEmbedding F z →
    ImplementsContract (EvaluateContract F e) (amounts z) (fun y l => evaluateCheck y l z e) (run z)

theorem implementsContract_eq_iff {r : Except FieldError C} :
    ImplementsContract (fun r' => r' = r) amounts check run ↔
      ∀ x, Implements amounts (check x) r (run x)
```

#### 粗界与库阈值

没有操作数闭式的量以界陈述：实与复代数数的无理路径用由经典不等式得到的界，多项式与数域运算用有理系数运算的 $2b + 1$ 位估计与部分状态的存储界，多元 GCD 的分解路径用 `Polynomials.mvFactorEstimate`。下表列出登记见证的强制阈值与库的最小值（其余上限取默认值）。库在每个陈述的阈值都返回所述结果，这由集成的库运行、集成的独立核查、第三次再审与第四轮的库运行复核；高于默认 `max_integer_bits`（ $4096$ 位）的阈值在表中标出，默认上限下义务不强制这些结果，负责人在第三次再审之后接受这一点，收紧留给 cas/0.5/V02/T05；粗界比库容许更多的 `ResourceLimit`，是记明的过度近似，不是冲突，在库的阈值与粗界之间报告 `ResourceLimit` 的实现满足义务。

| 运算 | 见证 | 陈述的强制阈值 | 库的最小值 |
| --- | --- | --- | --- |
| $1/\sqrt{2}$ | `AlgebraicNumbers.sqrtTwo_reciprocal_must_return` | $3065$ 位、 $3$ 项、 $15$ 节点、 $151$ 字节、 $9$ 个分解单元、 $6$ 个 Sturm 链单元 | $9$ 位、 $2$ 项、 $13$ 节点、 $59$ 字节、 $4$ 个分解单元、 $4$ 个 Sturm 链单元 |
| $-\sqrt{2}$ | `AlgebraicNumbers.sqrtTwo_negate_must_return` | $3005$ 位，其余同上 | $7$ 位，其余同上 |
| $\sqrt{2} \cdot \sqrt{2} = 2$ | `AlgebraicNumbers.sqrtTwo_square_must_return` | $993$ 位、 $3$ 项、 $160$ 字节、 $6$ 个 Sturm 链单元 | $5$ 位、 $2$ 项、 $78$ 字节、 $4$ 个 Sturm 链单元 |
| $(\sqrt{2})^2 = 2$ | `AlgebraicNumbers.sqrtTwo_pow_two_must_return` | $49$ 位、 $3$ 项、 $9$ 节点、 $160$ 字节 | $4$ 位、 $2$ 项、 $7$ 节点、 $78$ 字节 |
| $\sqrt{2} + \sqrt{3}$ | `AlgebraicNumbers.sqrtTwo_add_sqrtThree_must_return` | $19591$ 位（高于默认的 $4096$ 位，默认上限下不强制）、指数 $4$、 $5$ 项、 $37$ 节点、 $981$ 字节、 $25$ 个分解单元、 $15$ 个 Sturm 链单元 | $18$ 位、指数 $1$、 $4$ 项、 $29$ 节点、 $161$ 字节、 $16$ 个分解单元、 $9$ 个 Sturm 链单元 |
| `compare` 比较 $\sqrt{2}$ 与 $\sqrt{3}$ | `AlgebraicNumbers.sqrtTwo_compare_sqrtThree_must_return` | $1133$ 位、 $3$ 项、 $6$ 个 Sturm 链单元 | $11$ 位、 $2$ 项、 $0$ 个 Sturm 链单元 |
| 细化 $\sqrt{2}$ 到宽度 $1/4$ | `AlgebraicNumbers.sqrtTwo_refine_must_return` | $89$ 位 | $7$ 位 |
| $i$ 的最小多项式 | `AlgebraicNumbers.iCert_minimalPolynomial_must_return` | $2497$ 位、 $3$ 项、 $15$ 节点、 $131$ 字节、 $9$ 个分解单元 | $5$ 位、 $2$ 项、 $7$ 节点、 $45$ 字节、 $4$ 个分解单元 |
| $3 + 4i$ 的最小多项式 | `AlgebraicNumbers.complexMinimalPolynomial_must_return` | $5037$ 位（高于默认上限，默认上限下不强制）、 $15$ 节点、 $266$ 字节、 $9$ 个分解单元 | $7$ 位、 $10$ 节点、 $140$ 字节、 $4$ 个分解单元 |
| `field(x^2-2,1)` 生成元在嵌入处的求值 | `AlgebraicNumbers.sqrtTwo_evaluate_must_return` | $4021$ 位、 $3$ 项、 $242$ 字节、 $9$ 个分解单元、 $6$ 个 Sturm 链单元 | $7$ 位、 $2$ 项、 $96$ 字节、 $4$ 个分解单元、 $4$ 个 Sturm 链单元 |
| $1/(\sqrt{2} + i)$ | `AlgebraicNumbers.sqrtTwoPlusI_reciprocal_must_return`（估计 `sqrtTwoPlusI_reciprocal_estimate`） | $4649$ 位（高于默认上限，默认上限下不强制）、指数 $2$、次数 $2$、 $3$ 项、 $15$ 节点、 $254$ 字节、 $9$ 个分解单元、 $1$ 个输入字节、 $6$ 个 Sturm 链单元（同时取这些值） | $14$ 位、指数 $2$、次数 $2$、 $2$ 项、 $13$ 节点、 $115$ 字节、 $4$ 个分解单元、 $1$ 个输入字节、 $4$ 个 Sturm 链单元 |
| $(\sqrt{2} + i) + (\sqrt{2} + i)$ | `AlgebraicNumbers.sqrtTwoPlusI_add_must_return`（估计 `sqrtTwoPlusI_add_estimate`） | $19591$ 位（高于默认上限，默认上限下不强制）、指数 $4$、次数 $4$、 $5$ 项、 $37$ 节点、 $981$ 字节、 $25$ 个分解单元、 $1$ 个输入字节、 $15$ 个 Sturm 链单元（同时取这些值） | $10$ 位、指数 $2$、次数 $4$、 $4$ 项、 $20$ 节点、 $143$ 字节、 $4$ 个分解单元、 $1$ 个输入字节、 $4$ 个 Sturm 链单元 |
| 两个分别构造的 `field(x^2-2,1)` 中生成元之积 | `Polynomials.sqrtTwo_separate_square_witness` | $993$ 位、 $6$ 个 Sturm 链单元 | $5$ 位、 $4$ 个 Sturm 链单元 |
| 两个分别构造的 `field(x^2-2,1)` 中生成元之和 | `Polynomials.sqrtTwo_separate_sum_witness`（义务 `Polynomials.SeparateImplements`） | 默认代数数上限下 $993$ 位 | $5$ 位、指数 $1$、次数 $2$、 $2$ 项、 $20$ 节点、 $97$ 字节、 $1$ 个输入字节、 $4$ 个 Sturm 链单元 |
| $\mathbb{Q}(\sqrt{2})$ 中 $a \cdot a$ 与 $1/(1 + a)$ | `Polynomials.sqrtTwo_square_stated_witness`、`Polynomials.sqrtTwo_div_stated_witness` | $5$ 位 | $4$ 位 |
| $(2^{40} + 2^{40} a)^2$ | `Polynomials.sqrtTwo_unreduced_storage_witness` | $165$ 位；字节精确，为 $296$ | $84$ 位、 $296$ 字节 |
| $\mathbb{Q}(\sqrt{2})$ 上 $x^2 \div (x - 1)$ | `Polynomials.fieldDivRem_stated_witness` | 默认尺寸上限下 $5$ 位；见证的证明把陈述的估计界在 $42$ 节点、 $366$ 字节之内（证明中的上界 `fpBig`，不是阈值） | $4$ 位、 $18$ 节点、 $116$ 字节（ $17$ 节点或 $115$ 字节时失败；库在 $42$ 节点、 $366$ 字节也返回） |
| 有序除法 ex2：`lex` 下 $x y^2$ 除以 $x y - 1$ 与 $y^2 - 1$ | `Monomials.divide_ex2_terms_witness` | 估计至少 $3$ 项（第一步合并 $x y^2$ 与 $y (x y - 1)$，项数相加）；操作数与结果至多 $2$ 项，`max_terms` 为 $2$ 时检查可以拒绝每个值 | $2$ 项（ $1$ 项时失败） |
| 有理数上 $x^2 \div (x - 1)$ | `Polynomials.ratDivRemEstimate_terms_witness` | 估计至少 $3$ 项（合并 $x^2$ 与 $x^2 - x$） | $2$ 项（ $1$ 项时失败） |
| $\mathbb{Q}(\sqrt{2})$ 上 $\gcd(x^2 - 1, x - 1)$ | `Polynomials.fieldGcd_stated_witness` | $5$ 位 | $4$ 位 |
| `grlex` 下 $\gcd(x^2 + 2 y^3, 0)$ | `Polynomials.mvGcd_stated_witness` | $5$ 位 | $3$ 位 |
| `grlex` 下 $\gcd(x + 1, x)$，分解路径 | `Polynomials.mvGcd_factors_witness` | $1039$ 位；证明中的因子估计上界（私有的 `gw_W`，不是估计本身）为指数 $2$、次数 $2$、 $4$ 项、 $152$ 节点、 $376$ 字节、 $4$ 个分解单元与 $2$ 个变量名字节 | $3$ 位；指数 $1$、次数 $1$、 $2$ 项、 $19$ 节点、 $47$ 字节、 $0$ 个分解单元与 $2$ 个变量名字节 |
| 有理数 $(2/3)^{-5}$（`Fields.ratPowCheck` 的估计 $\lvert n \rvert \cdot \mathit{bits}(a) + 1$，版本 2 第一轮起） | `Fields.ratPow_returned_witness` | $11$ 位 | $9$ 位 |

无理部分上的复运算：上表的 $1/(\sqrt{2} + i)$ 与 $(\sqrt{2} + i) + (\sqrt{2} + i)$ 是登记的见证，库恰在所列的联合上限下返回 $\sqrt{2}/3 - i/3$ 与 $2 \sqrt{2} + 2i$ 的证书。第三次再审的复核者另以全部上限取陈述阈值运行了 $\sqrt{2} + i$ 的取负、共轭、`norm_squared`、与 $i$ 之积、减 $i$ 与 `mathematically_equals`，库都返回，但它们没有登记的见证。无理部分上的商与幂、带无理部分的值的最小多项式，以及非实且带无理部分的嵌入下的求值，既没有见证，也没有在陈述阈值上运行，由 cas/0.5/V02/T05 核对与收紧。多元 GCD 分解路径的界对样本的比值只是观察，不是一般结论：集成者的 $309$ 对二元操作数中，陈述的位数至少是库的 $300$ 倍，项数、节点与字节至少是 $4/3$、 $2.1$ 与 $1.8$ 倍；集成核查的 $401$ 个样本中，位数之比低至 $24.5$ 倍（一元）与 $141$ 倍（二元），项数之比低至 $1.25$ 倍，而陈述的度量在每个分量都不低于库。契约的 Coarse stated bounds 不再写样本比值，只保留 `grlex` 下 $\gcd(x + 1, x)$ 自 $1039$ 位（库自 $3$ 位）的例子。

精确的度量（陈述等于库）：有理路径与捷径（实代数数的 $(2/3)^{-5}$ 自 $9$ 位， $\sqrt{2}/0$ 的 `DivisionByZero`， $\sqrt{2}$ 的最小多项式）、复数的有理部分（ $i \cdot i$、 $i + i$、 $i^2$、 $1/i$、 $(1 + 2i)/(3 - 4i)$）、保留多项式的根 $i$ 的最小多项式、 $\mathbb{Q}(i)$ 中的求值、`mathematically_equals` 比较 $i$ 与根 $i$、零除数、全部变量名检查（集成扫描 $440$ 个案例）、数域乘积与商的存储（ $672$ 个案例的节点与字节都精确）、有理数 GCD（ $3$ 位），`from_rational`（第四轮扫描的 $14$ 个案例：以陈述的度量为联合上限时返回，任一度量少一时失败）、映射对象 `Narrowing`、`RationalValues` 与 `RationalCoefficients` 的位数阈值（ $28$ 个案例）与 `Narrowing`、`RationalValues` 的输入字节阈值（ $24$ 个案例；`RationalCoefficients` 经组合入口多出的一个输入字节属于组合入口），以及存储的下界见证 `Monomials.divide_ex2_storage_rejects` 与 `Polynomials.mvGcd_storage_rejects`（库恰在其上一个值返回）。

#### 规格不能检出的变异

下列实现满足全部陈述的义务，而行为与库不同，规格不能检出：

1. 固定一个过大有效证书的代数数实现（实与复）：契约只经结果检查约束返回的证书，必须返回的见证假设证书的度量在上限内；只有检查返回证书的测试能检出。
2. 计费过多的实现：规格不给计费量上界，计费超过预算的实现从不返回而满足义务；只有 `work_used` 的测试能检出。
3. 在粗界区域内过度拒绝的实现：在库的阈值与陈述的粗界之间报告 `ResourceLimit`，例如 $\sqrt{2} + \sqrt{3}$ 在 $18$ 与 $19590$ 位之间、 $3 + 4i$ 的最小多项式在 $5037$ 位以下（包括默认上限）、 $1/(\sqrt{2} + i)$ 在 $14$ 与 $4648$ 位之间、 $\gcd(x + 1, x)$ 在 $1039$ 位以下、ex2 与有理数上的 $x^2 \div (x - 1)$ 在 `max_terms` 为 $2$ 时。
4. 机器字区域：陈述的（粗）素数界或代换进制之积不低于 $2^{32}$ 时（多元 GCD 分解路径的 `Polynomials.MvGcdWords`，代数数分解的素数界 `AlgebraicNumbers.wordPrimes`），检查可以拒绝每个值，那里总报 `ResourceLimit` 的实现不能检出，只陈述返回值的部分正确性。默认尺寸上限内的操作数可以达到这个区域，而库所试的素数远小于这个界：`Polynomials.mvGcdWords_dense_witness` 的第一操作数在两个变量中各为 $15$ 次、系数 $6$ 位（ $256$ 项，像的次数为 $255$），陈述素数界为 $4856697400$。
5. 跳过陈述为估计的检查的实现：估计超过上限只容许 `ResourceLimit`，不禁止返回值，所以跳过数域乘积未约化的存储、分解单元、Sturm 链等陈述为估计一部分的中间检查的实现满足义务，在库报告 `ResourceLimit` 处返回值，例如 $(2^{40} + 2^{40} a)^2$ 在 $277$ 至 $295$ 字节（库需要 $296$ 字节；第三次再审复核者的 `X4UnreducedSkip`）；只有上限测试能检出。负责人决定列明而不改结果关系。
6. 退化的尺寸上限与参数：尺寸上限与检查的参数由精化绑定；在低于见证的上限下（如 `max_input_bytes = 0`，这时库也拒绝每个带名字的多项式）总报 `ResourceLimit` 的实现无法区分。
7. 没有陈述的运算：`ComplexAlgebraic::refine`、`nth_root`，`ComplexAlgebraic::new` 与 `from_real` 的构造检查，带排除条件的代数点求值（`evaluate_complex` 与 `evaluate_algebraic` 各入口），作为公开运算的 `Polynomial::extended_gcd` 与素域 GCD，以及宽度不为正的细化。

第三轮起能检出、此前不能检出的变异：多元 GCD 分解路径上总报 `ResourceLimit` 的实现（`Polynomials.mvGcd_factors_witness`、`Polynomials.mvGcdCheck_factors_not_alwaysRejects`）、分别构造的数域上总报 `ResourceLimit` 的积（`Polynomials.sqrtTwo_separate_square_witness`，此前只有前提）、对某个所存嵌入总报 `ResourceLimit` 的求值（`AlgebraicNumbers.NumberFieldEmbedding.EvaluateImplements`）、在某组上限下总报 `ResourceLimit` 的最小多项式（族形式），以及总是失败的 `compare` 与 `mathematically_equals`；总报 `ResourceLimit` 的数域除法、`FieldPolynomial` 带余除法与各 GCD（分解路径之外）在覆盖陈述度量（操作数、估计与结果）的尺寸上限下（如默认尺寸上限）也被排除。第三轮曾把跳过未约化乘积检查的实现列为已检出，这不成立：`Polynomials.sqrtTwo_unreduced_storage_witness` 只说 $295$ 字节时检查可以拒绝，见上面第 5 项。第四轮起另能检出：分别构造的数域上总报 `ResourceLimit` 的和（`Polynomials.sqrtTwo_separate_sum_witness`，义务 `Polynomials.SeparateImplements`；差与商的义务已陈述，但没有登记的见证），总报 `ResourceLimit` 的映射对象 `Narrowing`、`RationalValues`、`RationalCoefficients` 与 `from_rational`（各自的必须返回见证），以及在无理部分上的复运算 $1/(\sqrt{2} + i)$ 与 $(\sqrt{2} + i) + (\sqrt{2} + i)$ 总报 `ResourceLimit` 的实现（自 $4649$ 与 $19591$ 位起，高于默认上限）。

### 第三次再审之后的修订

本节记录第四轮修订（casxi-cas `62755a3` 与 `5d17630`，在 `8d1941a` 之上，没有变基）。版本 2 的第三次独立再审（2026-10-19，需求视角与 Lean 严格性视角各一名审查者，复核者交叉核对）审查 casxi-cas `verify/field-spec-v2` 的 `8d1941a` 与本提案当时的文本 `b8bb62b`，两名审查者与复核者都附次要意见接受（ACCEPT WITH MINOR），没有阻塞或主要意见。成立的部分：四个模块的 679 条登记定理都存在、都是定理、只用三条标准公理，收据 `20261019T083313Z`、`20261019T091645Z` 与 `20261019T092620Z` 的 309 个输入与 `8d1941a` 逐字节相同；第二次再审的主要意见已按负责人的方案 (a) 解决，它的强制探针在 `8d1941a` 上被驳倒，35 个登记的见证在库上恰以所述上限成立；复核者另以全部上限取陈述阈值运行了 $\sqrt{2} + i$ 上的八个复运算，库都返回；第二次再审的次要意见所列各项都已陈述，没有范围变更。

次要意见（按复核者的编号）：

1. 分别构造的数域的义务只写在文档注释中：`Polynomials.taggedSeparateCheck` 的所存证书、估计与定义域结果都是自由参数，只有积有见证，`taggedSumEstimate` 与 `taggedDivEstimate` 不在登记定理的闭包中；本提案只说 `z` 与 `w` 由文档注释约束，又把分别构造的数域上总报 `ResourceLimit` 的实现一概列为已检出。
2. FLD-R12 与 FLD-R13 的入口列称映射对象 `Narrowing`、`RationalValues`、`RationalCoefficients` 与 `RealAlgebraic::from_rational`、`ComplexAlgebraic::from_rational` 有陈述的检查，而规格没有，它们也没有列为未覆盖；契约的代数数未覆盖一条没有点名 `new`、`from_real` 与 `evaluate_complex_*`。
3. 估计超过上限只容许 `ResourceLimit`、不禁止返回值，所以跳过陈述为估计一部分的检查的实现满足义务（复核者的新发现 `X4UnreducedSkip`：跳过未约化乘积存储检查的实现在 $277$ 至 $295$ 字节返回 $(2^{40} + 2^{40} a)^2$，而库报告 `ResourceLimit`），本提案却把这个变异列为已检出。
4. 若干粗阈值高于默认的 `max_integer_bits`（ $4096$ 位）：文档的例子 $\sqrt{2} + \sqrt{3}$（ $19591$ 位）与 $3 + 4i$ 的最小多项式（ $5037$ 位），以及 $1/(\sqrt{2} + i)$（ $4649$ 位）与 $(\sqrt{2} + i) + (\sqrt{2} + i)$（ $19591$ 位），默认上限下义务不强制它们，而负责人的决定段没有记录对此的接受。
5. 粗界表不全：有序除法与长除法的步骤合并工作多项式与倍式、项数相加，ex2 与有理数上的 $x^2 \div (x - 1)$ 都陈述为至少 $3$ 项（库自 $2$ 项），没有列出；表中 `FieldPolynomial` 除法的 $32$ 节点、 $194$ 字节不在任何 Lean 陈述中（见证固定默认尺寸上限，其证明只把估计界在 $42$ 节点、 $366$ 字节之内），多元 GCD 的“因子估计”是证明中的私有上界 `gw_W`，不是估计。
6. 无理部分上的复运算没有登记的必须返回见证；本提案所引的抽查阈值出自为 `4e596d2` 写的 `R3IrrationalSpot` 与 `R3IrrationalEval`，它们在 `8d1941a` 上不再能编译（复核者以 `X1IrrationalSpot` 重述）。

细项：FLD-R07、FLD-R12 与变异一节把“覆盖操作数的尺寸上限”当作排除总报 `ResourceLimit` 的充分条件（`max_terms` 为 $2$ 时 ex2 是反例）；FLD-R09 与变异第 4 项把机器字区域说成所试素数或进制超出机器字的区域，而 Lean 中是陈述的粗素数界不低于 $2^{32}$ 的区域，默认尺寸上限内的输入可以达到；所引的 `R3AlgebraicFixed` 在 `8d1941a` 上不再能编译；契约仍把集成者样本的最小比值写成一般结论；契约的 Error priorities 没有复数倒数与商的例外；FLD-R13 把 $i$ 与 $3 + 4i$ 的最小多项式归入“无理路径”。驳回一项：需求视角把 $i$ 的最小多项式（ $2497$ 位）列为高于默认上限，而 $2497 \lt 4096$。

负责人的决定（2026-10-19）：

- **高于默认上限的粗阈值**：接受并记明，见 [第二次再审之后的修订](#第二次再审之后的修订) 的决定段与差异表的“粗界”一行；收紧留给 cas/0.5/V02/T05。
- **分别构造的数域**：像 `AlgebraicNumbers.NumberFieldEmbedding.EvaluateImplements` 那样在 Lean 中定义义务，并为和或商登记在库上核对的见证。
- **映射对象与 `from_rational`**：陈述检查，各有不拒绝定理与一个在库上核对的必须返回见证，不作范围变更。
- **跳过陈述为估计的检查**：列为规格不能检出的变异，结果关系不变。
- **除法步骤的项数**：列出合并项数的过度近似，表中的数证明或改标为证明中的上界。
- **无理部分上的复运算**：登记 $1/(\sqrt{2} + i)$ 的必须返回见证并在库上核对，记明其余没有核对的运算。
- 细项都按要求改。

第四轮修订分两个提交：`62755a3` 改 Lean 与登记表，`5d17630` 改契约与两份代数数功能文档。

1. **分别构造的数域**：新增 `Polynomials.TaggedOp`（加、减、乘、除）、`TaggedOp.apply`（`Fields.NumberField.Tagged` 的四个运算）与 `TaggedOp.estimate`（和与差为 `taggedSumEstimate`，积为 `taggedMulEstimate`，商为 `taggedDivEstimate`）。义务 `Polynomials.SeparateImplements` 对两个域满足 `AlgebraicNumbers.NumberFieldEmbedding.StoredEmbedding` 的每对所存证书 `z`、`w` 要求以 `taggedSeparateCheck`、该运算的估计与定义域结果满足 `Fields.Implements`。登记 `separateImplements_satisfiable`（每个运算、任何计费量）与 `sqrtTwo_separate_sum_witness`：两个分别构造的 `field(x^2-2,1)` 的生成元之和在默认代数数上限下自 $993$ 位起必须返回 $2a$，库自 $5$ 位返回。三个估计都进入登记定理的闭包。差与商的义务已陈述，没有登记的见证；库对 $a/a'$ 自 $5$ 位返回，另 $16$ 个分别构造的域上的运算在 $993$ 位返回。
2. **映射对象与 `from_rational`**：`Polynomials.MatrixDomain`（有理、实、复）与 `MatrixDomain.contains`；`narrowingOp`（`Narrowing`）与 `rationalValuesOp`（`RationalValues`）及其检查 `narrowingCheck`、`rationalValuesCheck`：复核值的度量 `AlgebraicNumbers.ComplexCert.size`，它覆盖虚部的判零（`AlgebraicNumbers.ComplexCert.parts_size_le`），像不再检查。`ratCoefficients`（`RationalCoefficients`，有理数到数域的全同态，`toElement_of_rat`）及其检查 `ratCoefficientsCheck`：有理数的位数与像的常数多项式。`AlgebraicNumbers.RealCert.fromRationalCheck` 与 `ComplexCert.fromRationalCheck`：有理数的位数与结果证书 `ofRat q` 的度量（`ComplexCert.ofRat_size_bounds`：它覆盖库所复核的 $q$ 与 $0$ 的实证书）。五个检查都有不拒绝定理；值的引理 `narrowingOp_real_iff` 与 `rationalValuesOp_mapped_iff`；必须返回的见证 `narrowing_stated_witness`（ $\sqrt{2}$ 收窄到实数域，自 $2$ 位）、`rationalValues_stated_witness`（ $1/2$，自 $2$ 位）、`ratCoefficients_stated_witness`（ $1/2$ 映入 $\mathbb{Q}(\sqrt{2})$，自 $2$ 位）、`AlgebraicNumbers.realFromRational_must_return`（ $2$ 位、重数 $1$、次数 $1$、 $3$ 节点、 $12$ 字节）与 `complexFromRational_must_return`（ $7$ 节点、 $22$ 字节），都恰为库的最小上限。与代码的核对：`outside()` 先调用 `storage_cost` 再判虚部为零，两者都由值的度量界定，像不再检查；`RationalCoefficients::apply` 计费一单位后把 $q$ 作为 $a$ 的多项式的常数项插入，检查 $q$ 的位数与项数；实代数数的 `from_rational` 复核有理数后检查证书；`ComplexAlgebraic::from_rational` 检查 $q$ 与 $0$ 的实证书与结果，都不超过 `ofRat q` 的度量。契约的 Algebraic numbers beyond their values 现在点名 `ComplexAlgebraic::new` 与 `from_real` 的构造检查和 `evaluate_complex`、`evaluate_algebraic` 各入口。
3. **无理部分上的复运算**：登记 `AlgebraicNumbers.sqrtTwoPlusI_valid`、`sqrtTwoPlusI_size`、`sqrtTwoPlusI_reciprocal_estimate`、`sqrtTwoPlusI_reciprocal_must_return`、`sqrtTwoPlusI_add_estimate` 与 `sqrtTwoPlusI_add_must_return`。 $1/(\sqrt{2} + i)$ 在 $4649$ 位、指数 $2$、次数 $2$、 $3$ 项、 $15$ 节点、 $254$ 字节、 $9$ 个分解单元、 $1$ 个输入字节与 $6$ 个 Sturm 链单元（素数界 $1480$）同时成立的上限下必须返回， $(\sqrt{2} + i) + (\sqrt{2} + i)$ 在 $19591$ 位、指数 $4$、次数 $4$、 $5$ 项、 $37$ 节点、 $981$ 字节、 $25$ 个分解单元、 $1$ 个输入字节与 $15$ 个 Sturm 链单元（素数界 $3880$）同时成立的上限下必须返回；库恰在这些联合上限下返回 $\sqrt{2}/3 - i/3$ 与 $2 \sqrt{2} + 2i$ 的证书，其余上限取这些值时自 $14$ 位与 $10$ 位返回。其余没有核对的运算见 [粗界与库阈值](#粗界与库阈值)。
4. **粗界与变异**：契约的 Minimal polynomial 例子、Request context 与 Coarse stated bounds，以及两份代数数功能文档，写明 $\sqrt{2} + \sqrt{3}$、 $3 + 4i$ 的最小多项式、 $1/(\sqrt{2} + i)$ 与 $(\sqrt{2} + i) + (\sqrt{2} + i)$ 的阈值高于默认上限、默认上限下不被强制。登记 `Monomials.divide_ex2_terms_witness` 与 `Polynomials.ratDivRemEstimate_terms_witness`：陈述的估计至少 $3$ 项；ex2 的操作数与结果至多 $2$ 项，`max_terms` 为 $2$ 时检查可以拒绝每个值，而库从 `max_terms` 为 $2$ 起返回两者。契约不再写 $32$ 节点与 $194$ 字节，改为默认尺寸上限下强制、见证的证明把估计界在 $42$ 节点与 $366$ 字节之内（库自 $18$ 节点、 $116$ 字节）。新增契约条款 Checks stated as estimates（例子是 $(2^{40} + 2^{40} a)^2$ 在 $295$ 字节，库需要 $296$），Specification correspondence 的引言另有一句；结果关系不变。
5. **措辞**：`Monomials` 有序除法一节与契约引言改为“覆盖陈述的度量（操作数、估计与结果）的尺寸上限，如默认尺寸上限”；`Polynomials.MvGcdWords`、`mvGcdCheck` 与三条 `mvGcdCheck_factors_*` 的文档注释改为“进制之积或陈述的（粗）素数界不低于 $2^{32}$”，例子登记为 `Polynomials.mvGcdWords_dense_witness`（两个变量各为 $15$ 次、系数 $6$ 位、 $256$ 项的稠密第一操作数，像的次数为 $255$，陈述素数界 $4856697400$）；契约删去集成者样本比值的一句，只留 `grlex` 下 $\gcd(x + 1, x)$ 自 $1039$ 位（库自 $3$ 位）的例子；Error priorities 第 1 条写出 `ComplexAlgebraic::reciprocal` 与 `divide` 的例外（ $1/(0 + 0i)$ 在 $1$ 位或重数上限为 $1$ 时是 `ResourceLimit`，自 $2$ 位且重数上限为 $2$ 起是 `DivisionByZero`），第 3 条引用它。casxi-cas 中不引用探针；第三次再审的探针 `X1`、`X4`、`M1`、`M2`、`M4`、`M5`、`M6`、`P2`、`P5` 与 `P7` 在 `5d17630` 上都能编译，只用三条标准公理。

在库上的核对（以第四轮工作树构建的运行器，release 构建）：新的必须返回见证都恰在所述上限下成立，没有失败；`from_rational` 的度量在 $14$ 个案例中都精确（以陈述的度量为联合上限时返回，任一度量少一时失败）；映射对象的位数阈值在 $28$ 个案例中、`Narrowing` 与 `RationalValues` 的输入字节阈值在 $24$ 个案例中都等于陈述值；四个分别构造的域上的运算在 $4$ 位失败、自 $5$ 位返回；`max_terms` 为 $1$、 $2$、 $3$ 时 ex2 与 $x^2 \div (x - 1)$ 依次失败、返回、返回；`FieldPolynomial` 的除法在 $42$ 节点、 $366$ 字节与 $18$ 节点、 $116$ 字节都返回，在 $17$ 节点或 $115$ 字节失败。映射对象的核对经公开的组合入口（`AlgebraicMatrix::convert` 与 `to_rational`、`FieldPolynomial::from_rational_polynomial`），映射本身的检查与组合入口的检查没有分开，阈值在每个抽样中一致。

第四轮之后的登记定理：`Casxi.Spec.Fields` 仍为 190 条，`Casxi.Spec.Monomials` 由 97 条变为 98 条，`Casxi.Spec.Polynomials` 由 175 条变为 188 条，`Casxi.Spec.AlgebraicNumbers` 由 217 条变为 229 条；四个模块由 679 条变为 705 条（增 26 条、删 0 条），`5d17630` 上全部 13 个规格模块共 1839 条（第三次再审时 1813 条）。新增定理的文档注释都以 `Feature: <功能 ID>.` 开头（`Narrowing` 与 `RationalValues` 的六条为 `cas.linear-algebra.matrix-domains`），705 条只依赖 `propext`、`Classical.choice` 与 `Quot.sound`。其他规格与证明用到的名称（`Fields.chargeMany`、`chargeMany_valid`、`chargeMany_limits`、`chargeMany_work_bounded`、`Tri` 与 `Tri.Sound`、`Fraction`、`ratBits`、`Polynomials.divRemOp`、`densePrime`、`denseInterpret` 与 `Monomials` 的各个序）不变。`univariate-arithmetic` 与 `monomial-orders` 在 `5d17630` 上以单目标门复核，都为 TARGET_VERIFIED（运行 `20261020T002052Z` 与 `20261020T013727Z`）；`prime-field` 的证明不导入系数域规格，没有重跑。

#### 第四轮的已登记定义与陈述

对四个模块去掉注释的机械比较：相对 `8d1941a` 新增 53 个声明（按完整名比较；`RealCert` 与 `ComplexCert` 下各有两对同名声明），改变 0 个、删去 0 个；登记表增 26 条、删 0 条。因此第四轮没有改变任何已登记定义或定理的含义，也没有减弱的陈述。只改文档注释（陈述不变）的有：

- `Polynomials.MvGcdWords`：另加一句，说明陈述的素数界是粗的，随像的次数与高度增长，而不随库所试的素数增长，并给出 `mvGcdWords_dense_witness` 的例子。
- `Polynomials.mvGcdCheck`：“编码或素数超出机器字之处”改为“进制之积或陈述的（粗）素数界不低于 `2 ^ 32` 之处”；`mvGcdCheck_factors_not_rejects`、`mvGcdCheck_factors_words` 与 `mvGcdCheck_factors_not_alwaysRejects` 同样改写。
- `Polynomials.taggedSeparateCheck`：最后一句原先以文字定义义务（“实现 `run` 的义务是 `Fields.Implements amounts (fun l => taggedSeparateCheck y l z w x x' (estimate x x') (op x x')) (op x x') run`”），改为“实现的义务是 `SeparateImplements`，它固定运算的估计与定义域结果，并对两个域可能存储的证书 `z` 与 `w` 量化”。
- 节与模块注释：`Monomials` 有序除法一节的“覆盖操作数的尺寸上限”改为“覆盖陈述度量（操作数、估计与结果）的尺寸上限”，并加上 `maxTerms` 为 $2$ 的情形；`Polynomials` 的模块注释点名映射对象，数域一节点名 `SeparateImplements`，多元 GCD 一节说明 `MvGcdWords`；`AlgebraicNumbers` 的模块注释与尺寸检查一节点名 `from_rational` 的检查。

新增的定义（文档注释从略；命名空间内的定义按全名书写；另有私有的辅助定义与未登记的公开辅助定理 `ratBits_half`、`ratBytes_half`）：

```lean
-- Casxi.Spec.Polynomials
inductive TaggedOp
  | add
  | sub
  | mul
  | div

def TaggedOp.apply : TaggedOp → NumberField.Tagged → NumberField.Tagged →
    Except FieldError NumberField.Tagged
  | .add => NumberField.Tagged.add
  | .sub => NumberField.Tagged.sub
  | .mul => NumberField.Tagged.mul
  | .div => NumberField.Tagged.div

noncomputable def TaggedOp.estimate : TaggedOp → NumberField.Tagged → NumberField.Tagged → Size
  | .add => taggedSumEstimate
  | .sub => taggedSumEstimate
  | .mul => taggedMulEstimate
  | .div => taggedDivEstimate

def SeparateImplements (y : AlgebraicLimits) (op : TaggedOp) (x x' : NumberField.Tagged)
    (amounts : ComplexCert → ComplexCert → List ℕ)
    (run : ComplexCert → ComplexCert → State → (ℕ → Observations) →
      Except OpError NumberField.Tagged × State) : Prop :=
  ∀ z w, NumberFieldEmbedding.StoredEmbedding x.1 z → NumberFieldEmbedding.StoredEmbedding x'.1 w →
    Implements (amounts z w)
      (fun l => taggedSeparateCheck y l z w x x' (op.estimate x x') (op.apply x x'))
      (op.apply x x') (run z w)

inductive MatrixDomain
  | rational
  | real
  | complex

def MatrixDomain.contains : MatrixDomain → ComplexCert → Bool
  | .complex, _ => true
  | .real, z => z.isReal
  | .rational, z => z.isRational

def narrowingOp (d : MatrixDomain) (z : ComplexCert) : Except FieldError (MapResult ComplexCert) :=
  .ok (if d.contains z then .mapped z else .notInDomain)

def rationalValuesOp (z : ComplexCert) : Except FieldError (MapResult ℚ) :=
  .ok (if z.isRational then .mapped z.real.lower else .notInDomain)

noncomputable def narrowingCheck (sl : SizeLimits) (l : Limits) (z : ComplexCert) :
    SizeCheck (MapResult ComplexCert) :=
  mapCheck l sl z.size fun _ => ⊥

noncomputable def rationalValuesCheck (sl : SizeLimits) (l : Limits) (z : ComplexCert) :
    SizeCheck (MapResult ℚ) :=
  mapCheck l sl z.size fun _ => ⊥

noncomputable def ratCoefficients (F : NumberField) : PartialHom ℚ F.Carrier :=
  PartialHom.ofRingHom (AdjoinRoot.of F.minimal)

noncomputable def ratCoefficientsCheck (F : NumberField) (sl : SizeLimits) (l : Limits) (q : ℚ) :
    SizeCheck (MapResult F.Carrier) :=
  mapCheck l sl (ratSize q) fun e => ratPolySize (F.toElement e).poly

-- Casxi.Spec.AlgebraicNumbers
noncomputable def RealCert.fromRationalCheck (x : SizeLimits) (l : Limits) (q : ℚ) :
    SizeCheck RealCert :=
  SizeCheck.ofSizes l x (ratSize q) ⊥ RealCert.size

noncomputable def ComplexCert.fromRationalCheck (x : SizeLimits) (l : Limits) (q : ℚ) :
    SizeCheck ComplexCert :=
  SizeCheck.ofSizes l x (ratSize q) ⊥ ComplexCert.size
```

### 首次审查的九个细项

首次独立审查（2026-10-15，覆盖 cas/0.5/V02 与 cas/0.5/V03 的四个模块）的九个细项在 [地基组件的规格](../../progress/history/cas/2026-10-14-component-specs.md) 中只记了数目。它们出自该审查的报告，逐项及其在版本 2 中的处理如下；只涉及 `Casxi.Spec.Functions` 的部分属于 [CAS-FUNC-001](cas-function-registry.md)，在那里处理，这里不判定。

| 细项 | 内容 | 本提案范围内的处理 |
| --- | --- | --- |
| N1 | 带撇号的登记定理：`NumberField.one_ne_zero'`、`Monomials.zero_le'`，另有 `Functions` 的三个 | 已改名，四个模块中没有带撇号的定理名；`Functions` 的名称属于 CAS-FUNC-001 |
| N2 | 约 95 个声明缺文档注释，包括数域元素的解释与运算 | 四个模块的每个定义与定理都有文档注释，版本 2 新增的定理以 `Feature:` 开头 |
| N3 | 见证退化或缺失：`fraction_witness` 不体现约分；见证数域的次数为 1，没有 $\mathbb{Q}(\sqrt{2})$ 与两根不相容的见证；ex1 的 `lex`、`grlex` 首项没有见证；另有 `Functions` 的查找与 `asin` 见证 | 已由 `Fields.fraction_reduction_witness`、`sqrtTwo` 的见证（`sqrtTwo_inverse_generator`、`sqrtTwo_not_compatible`、`sqrtTwo_mismatch`）与 `Monomials.lex_leading_witness`、`grlex_leading_witness` 解决；版本 2 另加请求上下文下的见证 |
| N4 | 规格模块中的全局实例：`Fact (Nat.Prime 7)` 与 `α ×ₗ β` 的有序可消加法幺半群实例对每个导入者可见 | 两者都改为 `scoped` 实例 |
| N5 | `WordModulus` 未被使用，模数小于 $2^{32}$ 的前提不约束任何东西 | `wordModulus_mul_lt` 说明两个小于字模数的代表之积小于 $2^{64}$ |
| N6 | `ratPow_zero_neg` 只覆盖指数 $-1$ | `ratPow_zero_of_neg` 覆盖每个负指数 |
| N7 | 文档注释的说法没有定理：部分同态一节把有理数到 `ZMod p` 的约化称为嵌入；另有 `Functions` 的两处 | 措辞已改；版本 2 的部分同态一节说明交换环与请求上下文 |
| N8 | 提案的未覆盖列表不全（`tan`、反三角函数的特殊点、`abs`、 $i^n$、`rootn` 的导数） | 只涉及 `Functions`，属于 CAS-FUNC-001 |
| N9 | FLD-R02 不对称：素域与数域没有除法，有理数没有求逆 | `Fields.primeDivOp`、`NumberField.divOp`、`ratInvOp` 及其定理（FLD-R02 所列） |

### 再审与复核

版本 2 改变了已登记定义与陈述的含义，须经独立规格再审：需求视角（对照本提案、计划、功能文档、契约与代码）与 Lean 严格性视角（空真与不可满足的前提、一律拒绝的变体、见证、公理与登记）各一名审查者，由复核者交叉核对。再审在本仓库单独记录，与任何实现审查分开；再审通过之前 cas/0.5/V02/T00 不能结案，casxi-cas 合并版本 2 之前变基到最新的 `main` 并运行完整检查。上表中标为范围变更的条目与第三轮标为“减弱成功义务”的条目连同理由由再审独立复核。版本 2 的首次独立再审（2026-10-18）不接受，意见与修订见 [首次再审之后的修订](#首次再审之后的修订)；第二次独立再审（同日）也不接受，负责人的决定、意见与第三轮修订见 [第二次再审之后的修订](#第二次再审之后的修订)。第三轮修订另经两次独立核查：与决定无关的修正 `445dfbc` 不接受（阻塞意见是未约化乘积的存储），集成提交 `8d1941a` 接受，只有三个细项：契约 Coarse stated bounds 一条把集成者 $309$ 对样本中的最小比值写成一般结论；`Polynomials.taggedSeparateCheck` 的两个所存嵌入证书 `z` 与 `w` 只在文档注释中约束，契约的参数一条没有点名它们；集成报告记错了四个遗留警告的来源（不涉及仓库）。前两项已在第四轮改正：契约只保留 $\gcd(x + 1, x)$ 的例子，`Polynomials.SeparateImplements` 对所存证书全称量化。第三次独立再审（2026-10-19，同样两种视角的审查者与复核者）审查 casxi-cas `8d1941a` 与本提案 `b8bb62b`，结论为附次要意见接受，意见、负责人的决定与第四轮修订见 [第三次再审之后的修订](#第三次再审之后的修订)。它重新编译了前两次再审与第三轮核查的探针（第三轮核查的探针包括 `V3StorageGap`、`V3AlwaysLimit` 与 `V4Probes`），逐项说明意见已解决或残留为何仍成立：通用关系保留的检查参数、检查的参数、粗界、机器字区域与 [规格不能检出的变异](#规格不能检出的变异)。第二次再审中因签名改变而不再能编译的探针，由第三次再审的 `M1Restated`（Lean 严格性视角）与 `P2RoundTwoRestated`（需求视角）按 `8d1941a` 的定义重述，两者在 `8d1941a` 与第四轮的 `5d17630` 上都能编译；为 `f6df407` 写的 `R3AlgebraicFixed` 与集成者为 `4e596d2` 写的抽查探针 `R3IrrationalSpot`、`R3IrrationalEval` 在 `8d1941a` 上不再能编译，不再引用，抽查的阈值已登记为 `AlgebraicNumbers.sqrtTwoPlusI_reciprocal_estimate` 与 `sqrtTwoPlusI_add_estimate`。第四轮的修改须经修改复核：复核时重新编译第三次再审的探针，逐项说明意见已解决。

建立在版本 1 上的精化证明须按版本 2 的陈述复核：目标 `univariate-arithmetic` 中素域稠密表示的精化（`Casxi.Proofs.UnivariateArithmetic.Dense` 与 `Casxi.Proofs.DenseLists`，用到 `Polynomials.divRemOp`、`densePrime`、`denseInterpret`），以及目标 `monomial-orders`（`Casxi.Proofs.MonomialKeys` 与 `Casxi.Proofs.MonomialOrders`，用到 `Monomials` 的各个序）。这些名称的文字与含义在版本 2 中不变，`Polynomials` 新导入 `Monomials` 与 `AlgebraicNumbers` 只扩大了导入闭包，第二至四轮修订也没有改变它们。每轮修订之后都以绑定修订输入的单目标门运行复核，结果都为 TARGET_VERIFIED，见 [版本 2 的修订记录](../../progress/history/cas/2026-10-18-field-spec-v2-revision.md)；合并之前的完整门以变基后的提交为准。

## 版本 3 的差异

版本 3（2026-10-22）只改素域上的带余除法。版本 2 的 `Polynomials.PrimeDivRemImplements` 对一切被除式与除式量化，而库以 `u32` 表示稠密形式的次数（长度减一），也不对任何上限检查除式的长度，所以对系数超过 $2^{32}$ 个的操作数，这一义务对库不成立（[第五批记录的待决定事项](../../progress/history/cas/2026-10-22-interval-target-registry-items-and-prime-gcd.md#待决定事项) 中的 D3，负责人的决定见 [第六批记录](../../progress/history/cas/2026-10-25-hypergeometric-spec-charge-laws-field-extraction-and-call-arguments.md#负责人的决定)）。负责人决定修订规格：在陈述的机器字区域内容许 `ResourceLimit`，写法与规格已有的机器字区域相同（`Fields.SizeCheck.orAbove`，如 `Polynomials.MvGcdWords` 与 `AlgebraicNumbers.wordPrimes`），不给义务加缩小输入域的前提。下表逐项列出相对版本 2 的变化，包括陈述文字不变、含义随 `primeDivRemCheck` 改变的名称（`PrimeDivRemImplements` 及以它为前提或结论的定理）。未列出的已登记定义与定理，陈述文字和含义都不变，包括 `Casxi.Spec.Fields` 的全部名称、`Polynomials.divRemOp`、`denseLength`、`densePrime`、`denseInterpret`、`DivRemOutcome` 及其定理（它们对每个检查成立）、`intResiduesCheck`，以及 `primeDivRemCheck_zero`（零除数的分支没有改变）。

已登记定理的数目：`Casxi.Spec.Polynomials` 由 188 条变为 192 条（增 4 条，不删），casxi-cas 全部 13 个规格模块由 2428 条变为 2432 条。新定理的文档注释以 `Feature: cas.algebra.factorization.` 开头。

| 项 | 版本 2 | 版本 3 | 理由 | 类别 |
| --- | --- | --- | --- | --- |
| `Polynomials.primeDivRemCheck` | 非零除数时为 `SizeCheck.ofSizes`：被除式的稠密长度超过 `maxFactorCells` 时可以拒绝每个结果，商的长度超过它时可以拒绝每个值，此外不拒绝 | 同一检查再经 `SizeCheck.orAbove (PrimeDivWords a b)`：被除式或除式的系数超过 $2^{32}$ 个时也可以拒绝每个值；`inputsAbove` 不变，零除数仍为 `SizeCheck.unbounded` | 库的次数是长度减一转为 `u32`，即对 $2^{32}$ 取模（`interface.rs` 的 `degree`、`leading_term` 与 `begin_division` 中除式的次数；生成的 Lean 的次数引理见 `Casxi.Proofs.UnivariateArithmetic.Dense`），除式长度又不对任何上限检查。版本 2 在默认尺寸上限下、工作量覆盖计费时要求 $1 \div x^{2^{32}}$ 返回 $q = 0$、 $r = 1$，库却报告 `ResourceLimit`（见 [库在机器字区域的行为](#库在机器字区域的行为)）。按负责人的决定，区域内与 `MvGcdWords` 一样只陈述返回值的部分正确性：可以报告 `ResourceLimit`，返回的值仍须是商与余式 | 范围（减弱成功义务） |
| `Polynomials.PrimeDivWords` | 无 | 新增定义：`AlgebraicNumbers.wordPrimes < denseLength a ∨ AlgebraicNumbers.wordPrimes < denseLength b` | 系数不超过 $2^{32}$ 个的形式，次数至多 $2^{32} - 1$，正是 `u32` 能表示的次数；界沿用 `wordPrimes`，`MvGcdWords` 对进制之积也用它。区域含被除式，因为暂存单元上限可以调到任意 `usize`，上限高于 $2^{32}$ 时更长的被除式通过预留，库返回错误的值，或者（如 $x^{2^{32} + 1}$ 对 $x$ 求余：库在每个所试预算下都用尽预算，步骤不止这一点由代码推出）反复做步骤直到计费失败 | 新增（属于上一行的范围变更） |
| `Polynomials.primeDivRemCheck_not_rejects` | 前提：被除式的稠密长度与商的长度不超过 `maxFactorCells` | 另加前提：被除式与除式的稠密长度都不超过 `AlgebraicNumbers.wordPrimes` | 区域之外结论不变，区域之内见下一行 | 范围（新增前提） |
| `Polynomials.primeDivRemCheck_words` | 无 | 新增：除式非零且在区域内时，在任何上限下检查对每个值都可以拒绝 | 区域的含义 | 新增 |
| `Polynomials.primeDivRem_boundary_witness` | 无 | 新增：在 $\mathbb F_7$ 上，对 $1 \div x^{2^{32} - 1}$（除式有 $2^{32}$ 个系数，次数是最大的 `u32`），新的上下文中没有截止与取消、有全部计费的工作量、暂存单元上限至少为 $1$（ $1$ 的稠密长度）时，每个实现都返回 $q = 0$、 $r = 1$；上限为 $0$ 时不返回值 | 区域之外、紧靠边界的必须返回见证，已在库上按陈述的上限核对（见下文） | 新增 |
| `Polynomials.primeDivRem_words_witness` | 无 | 新增：在 $\mathbb F_7$ 上， $1 \div x^{2^{32}}$（除式有 $2^{32} + 1$ 个系数）与 $x^{2^{32}} \div x$ 都在区域内，在任何上限下检查都可以拒绝它们的商与余式；前者陈述的暂存单元（被除式与商各一个）在默认尺寸上限内，暂存单元上限不小于 $1$ 时不含区域的检查（`SizeCheck.ofSizes` 一项，即版本 2 的检查）不拒绝它，所以只有区域容许拒绝；实现若返回值，前者仍是 $q = 0$、 $r = 1$，后者仍是 $q = x^{2^{32} - 1}$、 $r = 0$ | 区域之内的见证：区域不空，不被暂存单元的检查覆盖，区域内仍不容许错误的值；后者正是库返回错误值的一侧（[库在机器字区域的行为](#库在机器字区域的行为) 中 $x^{2^{32}}$ 对 $x$ 求余得 $x^{2^{32}}$） | 新增 |
| `Polynomials.primeDivRemImplements_guarded_witness` | 无 | 新增：除式非零且在区域内时在任何计费之前报告 `ResourceLimit`、状态不变，其余与 `primeDivRemImplements_witness` 的结果相同的实现，对任何尺寸上限满足 `PrimeDivRemImplements` | 下文提出的代码守卫正是这一结果，精化将证明的就是它；区域容许它这一点由定理而不是文字陈述 | 新增 |
| `Polynomials.PrimeDivRemImplements` | 定义文字：每对操作数以 `primeDivRemCheck` 满足 `Fields.Implements`，零除数不计费 | 定义文字不变；含义随 `primeDivRemCheck` 减弱：区域内可以报告 `ResourceLimit` | 同第一行 | 范围（随第一行减弱成功义务） |
| `Polynomials.primeDivRemImplements_witness` | 陈述：计费为零除数时无、否则一个单位的 `charged` 结果满足 `PrimeDivRemImplements` | 陈述文字不变；结论是版本 3 的较弱义务，只证明它可以满足，不再证明版本 2 的义务可以满足；实现与版本 2 外延相同，因为 `charged` 只读 `inputsAbove` 与 `above`，不读区域所在的 `estimateAbove` | 随 `PrimeDivRemImplements` | 语义（随第一行） |
| `Polynomials.PrimeDivRemImplements.zero_divisor` 与 `primeDivRem_witness` | 陈述：满足 `PrimeDivRemImplements` 的实现对零除数报告 `DivisionByZero`，对 $x^2 \div (x - 1)$ 必须返回 | 陈述文字不变；前提减弱，定理变强，照旧成立：零除数的检查不变， $x^2$ 与 $x - 1$ 在区域之外；`primeDivRem_witness` 的证明补上两个操作数都不超过 $2^{32}$ 个系数 | 随 `PrimeDivRemImplements` | 语义（随第一行） |
| FLD-R08 及其契约对应 | 素域上只检查暂存单元；素域上的正例与反例只有 $x^2 \div (x - 1)$ 与除以零多项式 | 加上区域的条款，正例 $1 \div x^{2^{32} - 1}$ 在暂存单元上限不小于 $1$ 时必须返回，反例 $1 \div x^{2^{32}}$ 在任何上限下都可以拒绝而返回的值仍须正确；契约对应一行加上 Accounting 的 Size limits 与 Parameters of the checks（Current deviations 版本 2 已列出） | 同第一行 | 范围（随第一行） |
| 契约 `docs/conventions/coefficient-fields.md` 与功能文档 `docs/features/algebra/factorization.md` | 契约只在精化定理的说明中提到不超过 $2^{32}$ 个系数的前提；功能文档的 Limitations 只说乘积 | 契约：Univariate polynomials 写明素域的次数是 `u32`，被除式或除式超过 $2^{32}$ 个系数时带余除法与单独求余可以报告 `ResourceLimit`，此外与任何操作数一样只有两种结果：所有计费之后正确的商与余式（单独求余只返回余式），或某次计费处的上下文失败，计费量由操作数确定、不随上限变化，也不 panic；Accounting 的 Size limits 在机器字界中加上素域带余除法中被除式与除式的次数；Specification correspondence 的带余除法一行与 Parameters of the checks 一条加上区域、其见证与守卫的见证；Current deviations 新增一行（见 [库在机器字区域的行为](#库在机器字区域的行为)），标题与 Univariate polynomials 的结果一致，并引用守卫的见证；Shared univariate interface 中精化定理的说明写明，不超过 $2^{32}$ 个系数的前提就是区域的补，代码尚未检查。功能文档的 Limitations 补上除法在区域内的现状（panic、`ResourceLimit`、反复做步骤与错误的值）与规格容许的结果（任何操作数的结果之外再加 `ResourceLimit`） | 与规格一致 | 文档 |

### 其他素域义务与请求上下文关系

- `Fields.PrimeInverseImplements`：操作数是小于 $p$ 的元素（ $p \lt 2^{32}$），求逆按 $p - 2$ 的二进制位循环，没有长度，不需要区域，不变。
- 乘积、首一化、缩放、Euclid GCD 与求幂：规格对素域上的这些运算没有请求上下文的陈述（契约的 Clauses the specification does not cover），没有要修订的义务。代码对超过 $2^{32}$ 个系数的第一因子或被缩放的形式有同样的截断（乘积少走项，功能文档的 Limitations 已列出），只在暂存单元上限高于 $2^{32}$ 时到达；精化定理保留各自不超过 $2^{32}$ 个系数的前提。以后的版本若给它们请求上下文的陈述，应使用同样的区域，代码相应地在 `begin_product` 与 `begin_scale` 中对超过 $2^{32}$ 的长度报告 `ResourceLimit`。
- 单独求余：与带余除法共用 `begin_division` 与 `reduce`，规格没有单独的义务，区域与下文的守卫同样适用于它。Euclid GCD、扩展 GCD（`inverse_mod`）与模幂（`power_mod`）的每一步求余也经这一钩子，守卫使它们在区域内同样报告 `ResourceLimit`。共享 Euclid GCD 的精化定理是部分正确性，带不超过 $2^{32}$ 个系数的前提，陈述不受影响，证明随重新提取覆盖新的分支；`inverse_mod` 与 `power_mod` 没有精化定理，共享的扩展 GCD 只有结构定理。
- `Polynomials.intResiduesCheck`：整数多项式的约化按 `usize` 下标遍历（`map_entries`），不经过 `u32` 次数，不变。

### 库在机器字区域的行为

在 casxi-cas `395baf2` 的临时导出（不在任何检出中，用后删除）里，一个临时单元测试按陈述的上限直接调用共享算法 `univariate::div_rem` 与 `univariate::remainder`，都在 $\mathbb F_7$ 上，未列出的上限取默认值；长的操作数以清零的分配建立，只写入最后一个系数，未写入的页不占内存。

| 运算 | 上限 | 库的结果 | 工作量 | 版本 3 |
| --- | --- | --- | --- | --- |
| $x^2 \div (x - 1)$ | 暂存单元 $3$；暂存单元 $2$ | `([1, 1], [1])`；`ResourceLimit` | $14$； $0$ | 必须返回；不返回值（`primeDivRem_witness`） |
| $1 \div x^{2^{32} - 1}$，及单独求余 | 暂存单元 $1$、工作量 $5$（库的全部计费）；暂存单元 $1$、工作量 $4$；暂存单元 $0$ | `([], [1])` 与 `[1]`；`ResourceLimit`；`ResourceLimit` | $5$； $4$； $0$ | 必须返回；计费失败；不返回值（`primeDivRem_boundary_witness`） |
| $1 \div x^{2^{32}}$，及单独求余 | 默认 | `ResourceLimit`，在 `subtract_shifted` 预留 $2^{32} + 1$ 个单元时 | $6$ | 可以拒绝；版本 2 要求返回 |
| $x$ 对 $x^{2^{32}}$ 单独求余 | 默认 | `ResourceLimit`，在 `subtract_shifted` 预留 $2^{32} + 2$ 个单元时 | $7$ | 可以拒绝；版本 2 要求返回 $x$ |
| $x \div x^{2^{32}}$ | 默认 | panic：`record_quotient` 的下标越界（长度 $1$，下标 $1$） | 无结果 | 两个版本都不容许 |
| $1 \div x^{2^{32} + 1}$ | 默认 | `([], [1])`，正确 | $5$ | 可以返回，也可以拒绝 |
| $x^{2^{32}}$ 对 $x$ 单独求余 | 默认 | `ResourceLimit`，被除式超过暂存单元上限 | $0$ | 不返回值 |
| $x^{2^{32}}$ 对 $x$ 单独求余 | 暂存单元 $2^{33}$、工作量 $2^{33} + 4$ | 返回 $x^{2^{32}}$ 本身，应为 $0$ | $2^{33} + 4$ | 两个版本都不容许 |
| $x^{2^{32}} \div x^{2^{32} - 1}$ | 暂存单元 $2^{33}$、工作量 $2^{32} + 6$ | 商为 $0$、余式为 $x^{2^{32}}$，应为 $q = x$、 $r = 0$ | $2^{32} + 6$ | 两个版本都不容许 |
| $x^{2^{32} + 1}$ 对 $x$ 单独求余 | 暂存单元 $2^{33}$、工作量 $2^{33} + 6 + k$， $k$ 取 $0$、 $30$、 $300$、 $3000$ | `ResourceLimit`，用尽预算：两次预留与求逆之后每步计 $3$ 个单位，步骤一直进行 | $2^{33} + 6 + k$ | 两个版本都不容许（计费随预算增长） |

上表倒数第三行在暂存单元为 $2^{33}$ 或 $2^{32} + 1$ 时都是工作量 $2^{33} + 4$ 下返回 $x^{2^{32}}$ 本身、工作量 $2^{33} + 3$ 下报告 `ResourceLimit`，所以那一行的工作量恰为库的全部计费；暂存单元为 $2^{32}$ 时被除式的预留失败，在零工作量处报告 `ResourceLimit`。

原因：截断后的次数参与 `reducible` 的比较与 `shift` 的计算。除式的次数截断为小值时，长除法对次数低于除式的余式继续做步骤：商的下标超出预留长度时 panic，不保留商时 `subtract_shifted` 预留 `b.len() + shift` 个单元而报告 `ResourceLimit`。暂存单元上限高于 $2^{32}$ 时这一预留通过，由代码推出（未运行，每一轮要写入约 16 GiB）： $1 \div x^{2^{32}}$ 的余式在 $1$ 与 $1 - x^{2^{32}}$ 之间往复，步骤一直进行到某次计费失败，计费量随预算增长，不满足 `Fields.Implements`（计费量在任何状态之前给出）。被除式的次数截断后低于除式的次数时，循环一步不做，返回原被除式；不低于时，步骤在截断的位置减去倍式，真正的首项从不消去，同样反复到某次计费失败（上表最后一行）。

所以版本 3 容许的只是其中的 `ResourceLimit`；panic、错误的值与随预算增长的计费违反两个版本，代码修正之前 `PrimeDivRemImplements` 的精化不能成立。最小的代码守卫（本版本不实现，由实现任务承担，另作实现审查）：在 `src/algebra/factorization/finite/interface.rs` 的 `begin_division` 中，零除数检验之后、`cells(a.len(), context)` 之前，当 `a.len()` 或 `b.len()` 大于 $2^{32}$ 时返回 `context.limit(..)` 的 `ResourceLimit`，例如

```rust
if a.len() as u64 > u64::from(u32::MAX) + 1 || b.len() as u64 > u64::from(u32::MAX) + 1 {
    return Err(context.limit("factor scratch cells", None));
}
```

守卫不计费，所以零除数仍在任何计费之前判出且不计费；它在计费量的空前缀处报告 `ResourceLimit`，状态不变，正是区域容许的结果：`Polynomials.primeDivRemImplements_guarded_witness` 证明这样的实现对任何尺寸上限满足 `PrimeDivRemImplements`；单独求余经同一个钩子得到同样的守卫。在同一导出中加上这段守卫后重跑：上表区域内的各例（包括 panic 的 $x \div x^{2^{32}}$ 与原本正确的 $1 \div x^{2^{32} + 1}$）都在零工作量处报告 `ResourceLimit`，前两行的结果与工作量不变，`cargo test --lib factorization` 与 `--lib field` 不含临时探针的 36 与 80 个测试都通过；修改复核在自己加了守卫的副本中重跑两组测试，结果相同，另有 1 与 4 个忽略的测试，其中素域的定律测试 `every_polynomial_pair_of_a_larger_degree_satisfies_the_laws` 在守卫下也通过。守卫只改变区域内操作数上私有函数的结果。公开运算在任何上限下都不以区域内的操作数调用素域除法（由代码推出，未运行），所以守卫不改变公开行为，不需要 API 变更的记录：素域的稠密运算只在有理多项式的模分解（`modular::factor`）中使用；`Polynomial` 的指数是 `u32`，输入至多 $2^{32}$ 个系数，只有乘积可能更长。次数为 $d$ 时，`power_mod`、Berlekamp 矩阵的各列与 Hensel 提升中被求余的乘积至多 $2d$ 个系数， $d \le 2^{31}$ 时不超过 $2^{32}$ 个。 $d \gt 2^{31}$ 时，Berlekamp 分解在这些乘积之前预留 $d^2$ 个暂存单元的矩阵：暂存单元上限或工作量低于 $d^2$ 时报告 `ResourceLimit`，都不低于时 `vec![0; d * d]` 超过可分配的容量而 panic。后者是上限调高时的另一处偏差，与本版本无关，没有规格陈述（规格对分解没有请求上下文的义务）。

守卫与 `PrimeDivRemImplements` 的精化一同落地（cas/0.5/V02/T02）：契约删去 Current deviations 的对应行，目标 `univariate-arithmetic` 按新代码重新提取，证明覆盖守卫的分支（结果即 `primeDivRemImplements_guarded_witness` 的结果）。变异至少有三个：删去守卫，以及在 $2^{32}$ 与 $2^{32} + 1$ 个系数之间两个方向上差一的守卫：拒绝的最小长度由 $2^{32} + 1$ 改为 $2^{32}$，从而拒绝区域之外、必须返回的 $1 \div x^{2^{32} - 1}$；或改为 $2^{32} + 2$，从而放过恰有 $2^{32} + 1$ 个系数的除式，如照旧 panic 的 $x \div x^{2^{32}}$。回归测试覆盖上表区域内的各例，以及边界 $1 \div x^{2^{32} - 1}$ 在陈述的上限下的三种结果，带余除法与单独求余各一：暂存单元 $1$、工作量 $5$ 时返回 `([], [1])` 与 `[1]`，工作量 $4$ 时与暂存单元 $0$ 时报告 `ResourceLimit`。长的操作数以清零的分配建立，只写入最后一页。

规格不能检出的变异另有一例：区域内总报 `ResourceLimit` 的素域除法满足义务（`primeDivRemImplements_guarded_witness`），例如对 $1 \div x^{2^{32} + 1}$ 拒绝的实现（现在的库返回正确结果，加上守卫后也拒绝），与 [规格不能检出的变异](#规格不能检出的变异) 的第 4 项同类。被除式一侧紧靠边界的必须返回见证没有陈述：系数为 $2^{32}$ 个的被除式至少要做一步长除法，`subtract_row` 遍历除式、写入余式，或者末尾的 `trim` 逐个读回清零的系数，在库上核对它至少触及 16 GiB 内存，等于本机的全部内存；区域之外的一般情形由 `primeDivRemCheck_not_rejects` 陈述，被除式一侧的边界也由它强制（Lean 严格性视角的审查以探针核对：暂存单元上限不小于 $2^{32}$ 时，检查不拒绝 $x^{2^{32} - 1} \div 1$），除式一侧的边界由 `primeDivRem_boundary_witness` 见证。

### 版本 3 的审查

版本 3 改变了已登记定义 `Polynomials.primeDivRemCheck` 的含义，减弱了 `PrimeDivRemImplements` 的成功义务，并给 `primeDivRemCheck_not_rejects` 加了前提，属于范围变更，须经独立规格再审（需求视角与 Lean 严格性视角），范围变更的语义差异与理由须经独立复核；本版本由首轮两名审查者按规范逐项核对范围变更，没有另设单独的范围复核（见下文）。首轮审查的对象是未提交的修订稿，修改复核的对象是 casxi-cas 上含本修订的确定提交，结论写入本节。代码守卫是对实现的修正，另作实现审查，不与规格审查合并。

首轮独立审查（2026-10-23）以 casxi-cas 与本仓库中尚未提交的修订稿为对象，需求视角与 Lean 严格性视角各一名审查者，结论都是附修改意见接受，没有阻塞意见。需求视角的审查者在 `395baf2` 的临时导出上重现了 [库在机器字区域的行为](#库在机器字区域的行为) 的各行，Lean 严格性视角的审查者由代码重新推出了各行的结果与工作量；后者另以五个探针核对：区域容许守卫的结果，区域内库的错误值被排除，版本 2 的检查对 $1 \div x^{2^{32}}$ 不拒绝，反复做步骤不满足义务，被除式一侧的边界同样被强制。审查细节写入历史记录。按审查意见的修订：

- 设计说明补上区域；差异表补上 FLD-R08 一行，并逐项列出陈述文字不变而含义改变的名称（`PrimeDivRemImplements`、`primeDivRemImplements_witness`、`PrimeDivRemImplements.zero_divisor` 与 `primeDivRem_witness`）。
- 规格把两项说法写成定理：`primeDivRem_words_witness` 增加两项，即暂存单元上限不小于 $1$ 时不含区域的检查不拒绝 $1 \div x^{2^{32}}$，以及 $x^{2^{32}} \div x$ 返回的值须是 $x^{2^{32} - 1}$ 与 $0$；新增 `primeDivRemImplements_guarded_witness`，证明守卫的结果满足义务。`Casxi.Spec.Polynomials` 的登记由 191 条变为 192 条。
- 实现任务补上边界 $1 \div x^{2^{32} - 1}$ 在陈述上限下的回归测试，以及在 $2^{32}$ 与 $2^{32} + 1$ 个系数之间两个方向上差一的守卫变异；守卫与 `PrimeDivRemImplements` 的精化一同落地。
- 契约与功能文档写明区域内仍容许的其他结果：正确的结果，或计费处的上下文失败，计费量不随上限变化。
- 公开路径的说明由默认上限下的结论改为任何上限下的结论（见 [库在机器字区域的行为](#库在机器字区域的行为)）。
- 守卫的决定写明依据与承担的任务（见下节）。

需求视角举出的公开路径（上限调高后，分解的 `power_mod` 以超过 $2^{32}$ 个系数的乘积求余）由代码推出到不了：次数超过 $2^{31}$ 时 Berlekamp 矩阵在这些乘积之前预留，所以守卫不需要 API 变更的记录（同上节）。修订后又在 `395baf2` 的临时导出上按陈述的上限重新核对两个必须返回见证（ $x^2 \div (x - 1)$ 与 $1 \div x^{2^{32} - 1}$，带余除法与单独求余），结果与工作量与上表相同，并核对了上表倒数第三行在三种暂存单元上限下的结果与工作量（见表后的说明）。修订后的规格模块重新以两个单目标门复核（见 [依赖、变更和证明方案](#依赖变更和证明方案)）。

修改复核（2026-10-25）以 casxi-cas 的确定提交 `61fd8c9` 与本提案当时的文本为对象，结论是接受，没有阻塞意见。范围变更（区域减弱成功义务、`primeDivRemCheck_not_rejects` 新增的两个前提）由首轮两名审查者按规范逐项核对：义务的输入域不缩小，新前提由 `primeDivRemCheck_words` 证明是必要的，区域与 `u32` 能表示的次数恰好一致；没有另设单独的范围复核。修改复核确认首轮两种视角的应修项与细节项都已处理，差异表如实列出范围变更与含义随检查改变的名称；在 `395baf2` 的临时导出上重现了 [库在机器字区域的行为](#库在机器字区域的行为) 的各行（包括两个必须返回见证），加上守卫后区域内的各例都在零工作量处报告 `ResourceLimit`、边界各行不变，两个方向上差一的守卫分别拒绝必须返回的边界与放过 panic 的 $x \div x^{2^{32}}$；重算单目标收据 `20261025T071629Z`（`univariate-arithmetic`）与 `20261023T082416Z`（`monomial-orders`）的全部输入摘要，都与当时的文件一致。首轮 Lean 严格性视角的探针源文件随其临时副本删除，不能重新编译：其中三项（区域容许守卫的结果、版本 2 的检查不拒绝 $1 \div x^{2^{32}}$，以及 $x^{2^{32}} \div x$ 的错误值被排除）现在是登记的定理，由形式化运行覆盖；其余各项（ $x^{2^{32}} \div x^{2^{32} - 1}$ 的错误值被排除及其单独求余的形式、反复做步骤不满足义务、被除式一侧的边界）与一个差一守卫的检查由复核在其证据中重述（`handoff/2026-10-24-wave6/E-recheck-evidence/ERecheckProbes.lean`），因重任务槽位一直被占用而没有编译。复核的一条应修与六条细节意见都只涉及本提案的文字，已在本版改正：首轮审查的证据来源、守卫下的测试数、FLD-R08 一行的两个单元格、契约一行漏列的精化说明、反复做步骤一例的依据、其他素域义务中精化定理的范围，以及本段关于探针的说法。审查细节见 [第六批记录](../../progress/history/cas/2026-10-25-hypergeometric-spec-charge-laws-field-extraction-and-call-arguments.md#素域除法的机器字区域)。

### 版本 3 的决定

| 决定 | 依据 | casxi-cas 位置 |
| --- | --- | --- |
| 以机器字区域容许 `ResourceLimit`，不给义务加缩小输入域的前提 | [负责人决定](../../progress/history/cas/2026-10-25-hypergeometric-spec-charge-laws-field-extraction-and-call-arguments.md#负责人的决定)（2026-10-22，D3） | `verification/Casxi/Spec/Polynomials.lean` 的 `PrimeDivWords` 与 `primeDivRemCheck` |
| `begin_division` 在零除数检验之后检查两个长度 | D3 所选方案“修订规格并在代码中加守卫”中代码的一半；位置与条件由本版本提出，由 cas/0.5/V02/T02 在素域除法的精化之前实现，另作实现审查 | `docs/conventions/coefficient-fields.md` 的 Current deviations；`verification/Casxi/Spec/Polynomials.lean` 的 `primeDivRemImplements_guarded_witness` |

## 版本 4 的差异

版本 4（2026-10-28 至 2026-10-29）由 cas/0.5/V02/T04 编写，在实现之前规定后续系数域：新增需求 FLD-R14–R20 及其契约对应，FLD-R01–R13 的文字不变。规格是四个新的 Lean 模块 `Casxi.Spec.IntegerRings`、`Casxi.Spec.FiniteFields`、`Casxi.Spec.FieldExtensions` 与 `Casxi.Spec.DifferentialTowers`，各只导入 `Casxi.Spec.Polynomials` 与 Mathlib，彼此不导入，已登记的模块也不导入它们。已登记的 `Context`、`Fields`、`Monomials`、`Polynomials` 与 `AlgebraicNumbers` 五个规格模块相对变基基点（casxi-cas `245d8b0`）逐字节不变，没有一个已登记的声明改变文字或含义；新模块不在 Mathlib 的类型上声明实例，也不改 Mathlib 声明的属性（见 [实例与导入](#实例与导入)）。按规格先行的次序，需求行与契约正文（casxi-cas `docs/conventions/coefficient-fields.md`，`208b8d4`）先写，四个模块随后（`b0f4ed1`、`6317ace`、`fb7bcc9`、`feb7aeb`），再登记（`5882550`）；类 (i) 见证的首轮库上运行发现分式域的求逆与整数幂没有陈述约化结果的 GCD，修正为 `0110297`，契约随之对齐（`34b7644`，见 [v4 的见证与库](#v4-的见证与库)）。这些提交在 casxi-cas 的 `verify/field-spec-v4` 上，未推送、未合并，尚待独立规格审查。

已登记定理的数目：新增四个规格条目，`Casxi.Spec.IntegerRings` 112 条（文档注释以 `Feature: cas.algebra.integers.` 开头）、`Casxi.Spec.FiniteFields` 132 条（`cas.algebra.factorization`）、`Casxi.Spec.FieldExtensions` 104 条（`cas.algebra.rational-functions` 70 条、`cas.algebra.number-fields` 33 条、`cas.algebra.multivariate` 1 条）与 `Casxi.Spec.DifferentialTowers` 112 条（`cas.algebra.rational-functions`）；casxi-cas 的规格由 14 个模块、2599 条定理变为 18 个模块、3059 条，原有 14 个条目与全部目标条目不变。在草稿区的阶段中，18 个模块以 `lake build --no-cache --wfail` 构建，没有警告；460 条新定理的 `#print axioms` 只含 `propext`、`Classical.choice` 与 `Quot.sound`，每条都是其模块的顶层定理，文档注释以 `Feature: ` 开头；`cargo xtask formal impact --base 245d8b0` 报告 `NO_SCOPE_REDUCTION`，`cargo xtask docs check` 通过，casxi-cas 的差异中没有计划编号与版本号。在 `34b7644` 上经 `heavy.sh` 运行的门 `cargo xtask formal run --target prime-field --target monomial-orders`（草稿区的分离检出，2026-10-29，收据 `20261029T085957Z`，SHA-256 `d160ef1d9b4d58581be4e077f9099fbcd077118ef0e9104e43f6a3b39fb31648`）为 TARGET_VERIFIED：两个目标都通过，`prime-field` 的 9 个与 `monomial-orders` 的 10 个变异全部被拒绝，18 个规格模块以 `lake build --no-cache --wfail` 构建（没有警告），3059 条已登记定理的公理审计只含标准公理，其中包括四个新模块的 460 条。

| 项 | 版本 3 | 版本 4 | 理由 | 类别 | 库上核对 |
| --- | --- | --- | --- | --- | --- |
| FLD-R14–FLD-R20 | 无 | 七个新行，各有正例与反例、真实入口（或计划中的任务与现有对应）、义务与见证类别；FLD-R01–R13 逐字不变 | cas/0.5/V02/T04 的范围；cas/0.5/F01/T06–T08 的验收依赖 | 新增 | 类 (i) 的结果见 [v4 的见证与库](#v4-的见证与库)，类 (ii) 与 (iii) 列在同节 |
| [契约对应](#契约对应) | 13 行 | 20 行，每个新需求一行 | 每个需求一行 | 文档 | - |
| 契约对应之后的 Planned domains 一条 | 交给 cas/0.5/V02/T04 的五个域 | 只余其他系数域上的多项式环与最小整数矩阵类型的运算；有限扩域与其他未规定的部分另列一条 | 其余已规定 | 文档 | - |
| 契约 Domains 与 Planned domains | 11 行已实现的域；Planned domains 7 行 | 新增 6 行 specified, not implemented（整数、剩余类环、有限扩域、分式域、公共扩域、微分域塔），各带 Lean 解释，不写 Rust 类型名；Planned domains 只余整数矩阵与其他系数域上的多项式环 | 规格先于实现 | 文档 | - |
| 剩余类环的计划规则（契约原 Planned domains 一行） | 没有逆元的元素是结果状态，可以带模数的因子 | 非零的非单位是结果状态 `nonUnit`，带真因子 `gcd(a, n)`；模数大于 1 时零的逆、以零为除数与零的负幂是 `DivisionByZero`（默认，待负责人回答） | 原文与 Zero and unit conventions 及 README 的零主元之别冲突 | 语义（计划中的规则） | 类 (i)：`modular_inverse` 对非单位给出 `None`；类 (iii)：因子与零的规则 |
| Zero and unit conventions | 域与多项式环的单位；首一 GCD；指数对 `max_exponent` 检查 | 另有整数的单位与非负 GCD、剩余类环的单位与零的规则；剩余类环与有限扩域的指数按位数对 `max_integer_bits` 检查 | 负责人的默认；对应函数 `modular_power` 按位数复核指数 | 语义（只涉及计划中的规则） | 类 (i)：`max_exponent` 为 0 时 `modular_power(2, 100000, 1000003)` 返回 |
| Errors 与 Error priorities | 第 1 条，素域是例外 | 第 1 条适用于每个新域，不加例外：先计费并复核操作数，再判零除数；无效的定义数据在构造时为 `OutsideDomain`；整数函数 `modular_inverse` 与 `modular_power` 不是剩余类环的运算 | 对应函数先计费（`integer.rs` 的 `cost` 在判零之前） | 文档 | 类 (i)：各对应函数在低于陈述上限时先报告 `ResourceLimit` |
| Parent structures and equality | 有理数、素域、数域、多项式、有理函数与代数数 | 新增整数、剩余类环、有限扩域（次数为 1 的扩域不是机器字素域）、分式域、公共扩域与塔的层，以及构造拒绝的定义数据；塔的层的比较不陈述 | FLD-R20 | 文档 | - |
| Homomorphism graph 与 Parallel paths | 三条计划中的边 | 以 Lean 名称写出的边，另有分式域与塔的边及新的交换定理 | 图的第 3 条规则 | 新增 / 文档 | 类 (ii)/(iii)：交换测试由实现任务运行 |
| Accounting | Determinism 只涉及域与多项式运算 | 新域的文档算法与度量；剩余类环运算的计费不依赖上限（`integer::multiply_mod` 的回退不是这一算法）；逆的估计为模数位长加 2 位、6 个节点与相应的字节；分式域的每个结果以首一 GCD 约化 | 需求视角的探针；逆的扫描；类 (i) 的首轮运行 | 文档 | 类 (i)：逆的扫描；`modular_power(3, 5, 7)` 的上限依赖 |
| Specification correspondence 与 Clauses not covered | 4 个系数域模块；Planned domains 一条 | 8 个模块；新的对应行；实例说明；Witnesses and the library 一段 | 规格对应规则 | 文档 | - |
| `verification/targets.json` 的 specifications | 14 个模块，2599 条定理 | 18 个模块，3059 条（新增 460 条） | 登记 | 新增 | - |
| 已登记的 `Context`、`Fields`、`Monomials`、`Polynomials` 与 `AlgebraicNumbers` | - | 文字与含义都不变；不在 Mathlib 的类型上增加实例或属性 | 保留 cas/0.5/V02/T02 的精化与前提 | 无变化（陈述） | - |
| 计划 cas/0.5/F01/T06–T08 | 没有见证条款 | 拟加验收条款（待负责人确认）：在陈述上限下运行本域每个登记的必须返回见证 | 未实现的域的见证规则（决定 3） | 文档（计划） | - |

### 实例与导入

四个新模块只在自己的类型及其投影上声明实例：`FiniteFields` 的两个 `Fact` 实例在 `FiniteExtension` 的投影上，`DifferentialTowers` 的 `Level.field`、`Level.diff`、`Level.stepAlgebra` 与 `Level.differentialAlgebra` 在 `Level` 上，其余是派生的 `DecidableEq`、`Repr` 与 `SizeOf`；它们不改 Mathlib 声明的属性，也不设置选项。`DifferentialTowers` 唯一的局部实例优先级 `attribute [local instance 1100] Ring.toIntAlgebra in` 只作用于 `extend` 与 `extend_unique` 两个声明，模块的文档注释写明。卫生探针（草稿区，不提交）在六组导入下比较 30 余项实例搜索的结果：只导入 `Casxi.Spec.Polynomials`，各只导入一个新模块，以及导入全部四个。只有导入 `FiniteFields` 或 `FieldExtensions`（它们经 Mathlib 导入 `Mathlib.Algebra.CharP.Algebra`）时有差别：`CharZero (FractionRing ℚ[X])` 经 `IsFractionRing.charZero` 可得（只导入 `Casxi.Spec.Polynomials` 时找不到），`Algebra ℚ (FractionRing ℚ[X])` 解析为 `DivisionRing.toRatAlgebra` 而不是 `OreLocalization.instAlgebra`，两者由已登记的 `FieldExtensions.ratAlgebra_eq` 相连，新陈述经 `algebraMap` 写有理常数。其余各项在六组导入下相同，例如 `Algebra ℤ (FractionRing ℚ[X])` 为 `OreLocalization.instAlgebra`，`Algebra ℤ (ZMod n)` 为 `Ring.toIntAlgebra`，`Algebra ℚ F.Carrier` 为 `AdjoinRoot.instAlgebra`，`Algebra ℚ ℂ` 为 `DivisionRing.toRatAlgebra`。只导入 `IntegerRings` 或 `DifferentialTowers` 时没有差别；`Differential` 类只随 `DifferentialTowers` 进入作用域，有理数、其多项式与分式以及数域的载体上都没有它的实例。

### v4 的见证与库

见证按决定 3 的默认分为三类（见 [版本 4 的决定](#版本-4-的决定)）：(i) 有库的对应函数，现在按陈述上限运行；(ii) 由实现本域的 cas/0.5 任务在陈述上限下作为验收测试运行；(iii) 没有 cas/0.5 的任务，留到目标范围 F 域的 F1 与 F2。类 (i) 在 casxi-cas `245d8b0` 的分离检出上运行（Rust 源码与 `34b7644` 相同；外部 crate 依赖该检出，opt-level 1、无调试信息，目标目录与临时文件在草稿区，经 `heavy.sh --short`，2026-10-29）。每例报告：恰为陈述上限、其余上限取默认时的结果与工作量；陈述上限不变、其余每个上限取其最小值且工作量预算恰为工作量时的结果；见证说不返回值的设置下的结果；每个上限单独的最小值，以及全部同时取最小值时的结果。表中“返回”指这些运行都给出陈述的结果；分式域的见证固定默认尺寸上限，所以只有位数与工作量是变量。

| 见证 | 对应调用 | 陈述的上限 | 库在陈述上限下（工作量） | 库的最小上限 | 结论 |
| --- | --- | --- | --- | --- | --- |
| `IntegerRings.gcd_must_return` | `integer::gcd(-12, 18)`；`integer::gcd(0, 0)` | 5 位、2 个节点、18 字节；0 位、2 个节点、16 字节 | `6`（6）；`0`（3） | 5 位、2 个节点、18 字节；2 个节点、16 字节 | 返回；4 位、1 个节点或 17 字节时 `ResourceLimit`，与“不返回值”一致 |
| `IntegerRings.gcd_context_witness` 与 `gcd_budget_witness` | `integer::gcd(-12, 18)`，陈述的上限 | 同上 | 已取消：`Cancelled`；截止时间已到：`DeadlineExceeded`；预算 0：`ResourceLimit`（0）；预算恰为 6 与 10 亿时都是 `6`（6），预算 5 时 `ResourceLimit` | - | 一致 |
| `IntegerRings.lcm_must_return` | `integer::lcm(4, 6)` | 5 位、2 个节点、18 字节 | `12`（10） | 5 位、2 个节点、18 字节 | 返回；2 位时 `ResourceLimit` |
| `IntegerRings.intResidues_must_return` | `Congruence::new(-3, 5)` | 3 位、2 个节点、18 字节 | `2 mod 5`（5） | 3 位、2 个节点、18 字节 | 返回；2 位时 `ResourceLimit` |
| `IntegerRings.intRationals_must_return` | `Rational::from_integer(-12)`；`evaluate(-12)` | 4 位、1 个节点、9 字节 | 前者不带上下文，总是返回；后者 `ResourceLimit`（0） | 后者 4 位、2 个节点 | 没有带检查的对应函数：转换不作检查，求值的节点检查数的是表达式的两个节点（字面量与取负），不是值的存储 |
| `IntegerRings.intOp_must_return`（类 (ii)，部分对应） | `evaluate(-12 + 18)`、`evaluate(-12 - 18)`、`evaluate(-12 * 18)` | 7、7、9 位 | `6`、`-30`、`-216`（各 5） | 7、7、9 位；表达式的 4 个节点 | 位数恰为陈述的有理数预检估计；4 位时 `ResourceLimit` |
| `IntegerRings.residueInverse_must_return` | `integer::modular_inverse(3, 7)` | 5 位、6 个节点、54 字节 | `Some(5)`（55） | 5 位、6 个节点、53 字节 | 返回；2 位时 `ResourceLimit` |
| `IntegerRings.residueInverse_limit_witness` | `integer::modular_inverse(3, 7)` | 4 位、6 个节点、54 字节 | `ResourceLimit`（41） | - | 规格容许值与 `ResourceLimit`，库给出后者 |
| `IntegerRings.residueInverse_nonUnit_must_return`（只核对没有逆元） | `integer::modular_inverse(4, 6)`；`integer::modular_inverse(6, 9)` | 5 位与 6 位，6 个节点、54 字节 | `None`（52）；`None`（52） | 各为 4 位、6 个节点、53 字节 | 返回没有逆元；所带的因子属类 (iii) |
| `IntegerRings.residueInverse_zero_witness` 的 `ZMod 1` 部分 | `integer::modular_inverse(0, 1)` | 1 位、2 个节点、17 字节 | `Some(0)`（5） | 1 位、2 个节点、17 字节 | 返回；整数函数对未约化的 `(5, 1)` 需要 3 位与 18 字节，剩余类环的元素是约化后的 0 |
| `IntegerRings.residuePow_must_return` | `integer::modular_power(3, -2, 11)`；`integer::modular_power(0, 0, 9)` | 8 位、6 个节点、54 字节；4 位、3 个节点、25 字节 | `5`（86）；`1`（13） | 6 位、6 个节点、54 字节；4 位、3 个节点、25 字节 | 返回；前者的陈述以每个积两倍的模数位长估计，比库粗 |
| `IntegerRings.residuePow_exponent_bits_witness` | `integer::modular_power(2, 100000, 1000003)`，`max_exponent` 为 0 | 40 位、3 个节点、31 字节 | `491079`（52） | 20 位、3 个节点、31 字节 | 返回：指数只按位数检查 |
| 剩余类环积的单一路径（`integer::multiply_mod` 不是剩余类环的运算） | `integer::modular_power(3, 5, 7)` | 默认 | `5`（20） | 单独各为 3 位、3 个节点、27 字节；三者同取最小、预算 20 时 `ResourceLimit` | 计费随位数上限变化，规格的剩余类环积只有一条路径 |
| `FieldExtensions.ratFrac_div_must_return`、`ratFrac_mul_must_return`、`ratFrac_sub_must_return`、`ratFrac_add_must_return` | `RationalFunction::from_expression`：`(x^2 - 1)/(x - 1)`、`(x^2 - 1)*(1/(x - 1))`、`x - x`、`x + (-x)` | 默认尺寸上限、3 位 | `x + 1`（97）、`x + 1`（143）、`0`（15）、`0`（17） | 各 3 位 | 返回；0 位时 `ResourceLimit`；条件 `x - 1` 另存 |
| `FieldExtensions.ratFrac_inverse_must_return`、`ratFrac_pow_must_return`、`ratFrac_pow_neg_must_return` | `RationalFunction::from_expression`：`1/(x - 1)`、`x^2`、`x^(-1)`；`RationalFunction::from_polynomials`：`(1, x - 1)`、`(1, x)` | 默认尺寸上限、3 位 | `(1)/(x - 1)`（61）、`x^2`（13）、`(1)/(x)`（37）；`(1)/(x - 1)`（40）、`(1)/(x)`（31） | 各 3 位 | 修正后返回（首轮见下文）；0 位时 `ResourceLimit` |
| `FieldExtensions.ratConstants_must_return`、`ratPolynomials_must_return` | `RationalFunction::from_expression(-1)`；`RationalFunction::from_polynomials(x - 1, 1)` | 默认尺寸上限、1 位 | `-1`（3）；`x - 1`（7） | 各 1 位 | 返回；0 位时 `ResourceLimit` |
| `FieldExtensions.ratFrac_zero_witness` | `RationalFunction::from_expression`：`1/0`、`0^(-1)`、`0^(-2)`、`0^0` | 默认 | `DivisionByZero`（5、7、7）；`1`（5） | 1、1、2、1 位 | 一致 |
| `FieldExtensions.ratFrac_mismatch_witness` 中两个变量的部分 | `relate(==)`：变量 `x` 中的 1 与变量 `s` 中的 0 | 默认 | `VariableMismatch`（12） | 1 位 | 不相容先于零除数 |
| `FieldExtensions.sqrtTwoPair_witness` 的数据 | `NumberField::new(a^2 - 2, sqrt2)` 与 `(a^2 - 2, -sqrt2)`；`Q(sqrt2)` 中 `(-a)^2 - 2` 判零；`-a` 的嵌入 | 默认 | 次数 2（各 310）；`true`（203）；等于 `-sqrt2`（906） | 5 位、13 个节点、77 字节、4 个单元；4 位、15 个节点、97 字节；7 位、20 个节点、96 字节 | 数据被接受；构造属类 (ii) |
| `FieldExtensions.sqrtTwo_sqrtThree_must_return` 的数据 | `NumberField::new(a^4 - 10a^2 + 1, sqrt2 + sqrt3)`；两个像的平方减 2 与减 3 判零；两个像的嵌入 | 默认 | 次数 4（2417）；`true`（各 278）；等于 `sqrt2` 与 `sqrt3`（1376、1967） | 18 位、15 个节点、105 字节、16 个单元；11 位、18 个节点、147 字节；11 位与 19 位、20 个节点 | 数据被接受；构造属类 (ii) |
| `DifferentialTowers.levelX_inv_deriv`（不陈述上限） | `RationalFunction(1/x).derivative()` | - | `(-1)/(x^2)`（45） | 3 位、3 个节点、次数 2 | 值一致 |

首轮运行（同日，修正之前）：上表求逆与整数幂一行的三个见证当时陈述自 1 位起必须返回，库在 1 位与 2 位都报告 `ResourceLimit`。`RationalFunction` 对每个结果以首一 GCD 约化（新分母为 1 时除外），积的各步按 $2b + 1$ 位预检，所以 $(t - 1)^{-1}$、 $t^2$ 与 $t^{-1}$ 都需要 3 位。契约写明分式域的每个运算都经首一 GCD 约化，模块的求逆与整数幂的检查却没有陈述它。修正（casxi-cas `0110297`）在 `FieldExtensions.fracInverseCheck` 与 `fracPowCheck` 的估计中加上约化的 GCD（交换后的分子分母，以及分子分母的幂，`FieldExtensions.powGcdEstimate`）；有理数上的三个见证改为自 3 位起，即陈述的 GCD 估计的位数， $\mathbb Q(\sqrt 2)(t)$ 上的 `FieldExtensions.sqrtTwoFrac_inverse_must_return`（类 (ii)）改为以 1 与 $t - a$ 的 GCD 的陈述估计在上限之内为条件。分式域运算中多项式乘积各步的预检（如 `Polynomials.ratProductEstimate` 的 $2b + 1$）没有单独陈述：在登记的见证中 GCD 的估计覆盖了它，一般情形由 Lean 严格性视角审查。

逆的估计另以扫描重新核对（同一检出，`heavy.sh --short`）： $2 \le n \le 400$ 的每个代表（80199 例）、300 对相邻 Fibonacci 数与 640 个 33 至 512 位的伪随机模数，库所需的最少位数比模数的位长多 0 至 2 位（最多 2 位），最少节点至多 6 个，最少字节不超过陈述的界（ $a = 3$、 $n = 5$ 时恰为 54），阈值都单调；三者同时取陈述的估计（模数位长加 2 位、6 个节点与相应的字节）时，全部 81139 例都给出默认结果。需求视角的审查者重跑上表与扫描。

类 (ii)，由实现任务在陈述上限下作为验收测试运行，在那里被拒绝是实现缺陷，除非规格经修订：

- cas/0.5/F01/T07（整数）：`IntegerRings.intOp_must_return`、`intOp_limit_witness`、`intNeg_must_return`、`exactDiv_must_return`、`exactDiv_zero_witness` 与 `exactDiv_limit_witness`。
- cas/0.5/F01/T06（分式域与公共扩域）：`FieldExtensions.sqrtTwoFrac_inverse_must_return`、`mapFraction_notInDomain_witness`、`mapFraction_sqrtTwo_witness`、`ratFrac_mismatch_witness` 中 $\mathbb Q(t)$ 与 $\mathbb Q(\sqrt 2)(t)$ 的部分、`sqrtTwoPair_witness`、`sqrtTwoTrivial_witness`、`emptyExtension_witness`、`empty_must_return`、`sqrtTwo_sqrtThree_must_return`、`commonCheck_word_witness`、`sqrtTwoPair_transport_witness` 与 `sqrtTwoPair_transport_must_return`，以及一般形式的 `CommonImplements.must_return`、`TransportImplements.must_return` 与 `MapFractionImplements.mapped`。
- cas/0.5/F01/T08（微分域塔）：`DifferentialTowers.levelX_built`、`logTwo_dependent`、`logTwo_not_built`、`logTwo_implements_dependent`、`logTwo_not_built_implements`、`logTwo_must_return`、`logSquare_dependent`、`expTwo_dependent`、`logZero_rejected`、`logZero_must_return`、`logZero_not_returned`、`logZero_context_witness`、`stepImplements_undecided` 与 `levelX_inclusion_witness`。

其中 `sqrtTwo_sqrtThree_must_return`、`empty_must_return` 与 `logTwo_must_return` 以实现所固定的结果的度量为条件，`sqrtTwoFrac_inverse_must_return` 以 GCD 的陈述估计为条件，验收测试在不低于这些度量的上限下运行。

类 (iii)，没有实现与对应函数，留到目标范围的 F 域：

- 剩余类环（F2）：`IntegerRings.residueModulus_must_return`（由模数构造）、`residueOp_must_return`（和、差与积）、`residueNeg_must_return`、`residueDiv_must_return`、`residueInverse_nonUnit_must_return` 所带的因子、`residueInverse_zero_witness` 的 `ZMod 9` 部分（零的规则）与 `residueTagged_witness`（不同模数）。
- 有限扩域（F1）：`Casxi.Spec.FiniteFields` 的全部见证，如 `field4_inverse_must_return`、`field4_mul_must_return`、`field4_pow_must_return`、`field4_mismatch_must_return`、`build_must_return` 与 `isoOfRoot_must_return`；其中 $\mathbb F_4$ 中求逆与除法的节点与字节阈值（18 个节点、162 字节）是陈述估计的充分界，不是最小值。

### 版本 4 的审查

版本 4 新增四个模块，不改已登记的陈述，按规范须经独立规格审查：需求视角核对 FLD-R14–R20 与 cas/0.5/F01/T06–T08、cas/0.5/V02/T03 与 cas/0.5/F07/T05 的需要、契约的计划规则与 README 的需求，正例、反例与结果状态的选择与负责人的回答，重跑类 (i) 见证与逆的扫描，核对类 (ii) 与 (iii) 完整且有承担者；Lean 严格性视角核对已登记模块逐字节不变与导入，义务可满足（文档次序与必须返回见证），见证的强度，规范形的唯一与完备，`Fields.Implements` 与 `AlgebraicNumbers.ImplementsContract` 的用法，陈述的度量覆盖文档算法（模数位长加 2 位的余因子论证、存储、分式域的约化 GCD 与乘积的预检），没有零优先的合取项，实例卫生（重跑卫生探针）与局部优先级的作用域，`--wfail` 下没有弃用名，公理审计；微分代数与嵌入一项（在 Lean 视角之内或由第三名审查者）核对以“没有新常数”为独立性判据、导子扩张的存在与唯一、`log` 与 `exp` 的规则与 `dependent` 所带的常数、`containConstants_trans` 与全部为 `built` 的归纳、平面视图的同构，以及公共扩域的嵌入相容与 `AlgebraicNumbers.NumberFieldEmbedding.embed` 和 `inclusion_unique` 的关系。差异表中的语义（计划中的规则）各行由两种视角对照负责人的回答核对；没有改变已登记的陈述，所以不安排范围复核，若要求改变已登记的定义，另作独立审查。两种视角审查同一确定提交，修订以新提交给出，之后复核：重复类 (i) 运行、逆的扫描、卫生探针与公理审计，确认已登记模块逐字节不变、差异表与提交一致。审查结论写入本节，细节写入历史记录。

### 版本 4 的决定

七个问题待负责人回答（2026-10-28 列出）；回答之前按下表的默认编写，每项选择只落在一处定义或一段文字，回答不同时只改该处。负责人回答后，在状态列记下回答及其日期。

| 问题 | 采用的默认 | 状态 | 回答不同时改动的位置 |
| --- | --- | --- | --- |
| 1. 版本划分 | 一个版本 4 包含四个模块与 FLD-R14–R20，在同一确定提交上评审，计划不变；预定的切分规则：复核之后仍有阻塞项的模块可以移到版本 5，其余作为版本 4 合并，届时哪些 cas/0.5/F01 任务可以开始须经负责人确认 | 默认，待负责人回答 | 四个模块互不导入，切分不改设计；改本节与 [0.5 阶段计划](../../plans/cas-0.5.md) 中受影响任务的依赖标注 |
| 2. 剩余类环中零的逆、以零为除数与零的负幂（模数大于 1） | `DivisionByZero`，在计费与输入复核之后判出；非零的非单位为 `nonUnit d`， $1 \lt d \lt n$；整数函数 `modular_power` 照旧报告 `OutsideDomain` | 默认，待负责人回答 | `IntegerRings.residueZeroInverse` 一处定义；契约 Residue rings 的 Inverse, division and negative powers 一条；FLD-R15 |
| 3. 未实现的域的见证 | 三类，逐个见证记录：(i) 有库的对应函数，现在按陈述上限运行，需求视角的审查者重跑；(ii) 没有对应函数而有 0.5 的实现任务，由该任务（cas/0.5/F01/T06–T08）在陈述上限下作为验收测试运行，在那里被拒绝是实现缺陷，除非负责人批准按范围变更审查的规格修订；(iii) 没有 0.5 的任务，留到目标范围 F 域的 F1 与 F2；计划中 cas/0.5/F01/T06–T08 加上“在陈述上限下运行本域每个登记的必须返回见证” | 默认，待负责人回答 | FLD-R14–R20 的运行验证列；契约 Specification correspondence 的 Witnesses and the library 一段 |
| 4. 塔的构造检查 | 只要求可靠：`undecided` 处处容许；以定理说明 `built` 与 `dependent` 对具体的步可以达到；不要求 $\mathbb Q(x)$ 以上的 `built` 见证（如 $\log x$） | 默认，待负责人回答 | `DifferentialTowers.StepOutcome.Sound` 与 `StepContract`；契约 Differential field towers 的 Construction 与 Not specified 两条 |
| 5. 公共扩域的结果 | 在任何状态与上限之前固定的任一有效公共扩域（`AlgebraicNumbers.ImplementsContract` 的形式），必须返回见证以结果的度量为条件；本原元构造作为文档算法记载，不是义务；不写 $\mathbb Q(\sqrt 2 + \sqrt 3)$ 的显式 Lean 例子，以抽象见证加库上运行其数据代替；阈值高于默认上限时是否容许，随负责人的回答 | 默认，待负责人回答 | `FieldExtensions.CommonImplements`；契约 Common extension fields 的 Request context 与 Documented construction 两条 |
| 6. 有限扩域的特征 | 每个素数，对特征不设区域；以后若先实现机器字特征，以特征不小于 $2^{32}$ 的区域容许拒绝，不缩小定义域 | 默认，待负责人回答 | `FiniteFields` 检查中区域的一处定义；契约 Extension fields of prime fields 的 Parent 一条 |
| 7. 整数矩阵 | 只规定环层与逐项映射和行列式的交换；最小整数矩阵类型的运算在 cas/0.5/F01/T07 确定运算表之后、实现评审之前由后续版本规定 | 默认，待负责人回答 | `IntegerRings.det_map`；契约 Planned domains 的 Integer matrices 一行；本提案 [契约对应](#契约对应) 之后的 Planned domains 一条 |

## 依赖、变更和证明方案

- 影响闭包：`src/number.rs`（有理数路径与预检）、`src/algebra/polynomial.rs` 及其子模块、`src/algebra/rational_function.rs`、`src/algebra/number_field.rs` 及其子模块、`src/algebra/factorization/finite.rs`、`src/algebra/multivariate.rs` 及其子模块、`src/algebra/real_algebraic.rs` 与 `src/algebra/complex_algebraic.rs` 及其子模块、`src/algebra/field/map.rs`（映射对象）与 `src/algebra/field/elimination.rs`（使用代数数判零与除法的消元骨架）；F01/T02 之后以私有域接口为提取根。
- 证明目标：cas/0.5/V02/T01 按 F01/T02 的接口新增目标 `coefficient-fields`（域运算与判零的精化）、`monomial-orders`（`Monomial::cmp` 实现 `lex`、`grlex`、`grevlex` 与块序）、`univariate-arithmetic`（带余除法与 GCD 骨架）。素域的精化放在 `univariate-arithmetic` 内，而不是单独的 `coefficient-fields`，因为两个目标的生成代码不能导入同一 Lean 模块（见 [第四批记录](../../progress/history/cas/2026-10-16-monomial-orders-prime-dense-and-series-summation.md)）；有理数、数域与代数数入口的精化目标在登记时确定。任务划分见 [0.5 阶段计划](../../plans/cas-0.5.md#cas05v02-系数域与同态)：cas/0.5/V02/T01 提取私有域接口及其三份实现、多元有序除法与 GCD 和映射对象，cas/0.5/V02/T02 精化它们，cas/0.5/V02/T05 提取并精化代数数。义务按 FLD-R01–R13 登记：每个运算的精化以 `Fields.Implements` 陈述，给出自己的计费量，实现规格陈述的检查（由 `Fields.SizeCheck.ofSizes` 构成：有理数的 `Fields.RatOp.check` 与 `Fields.ratPowCheck`，`Monomials.divideCheck`，`Polynomials.ratDivRemCheck`、`primeDivRemCheck`、`fieldDivRemCheck`、`ratGcdCheck`、`fieldGcdCheck`、`mvGcdCheck`、`mapCheck` 及各映射的检查（`intResiduesCheck`、`mvConstantsCheck`、`ratCoefficientsCheck`、`narrowingCheck`、`rationalValuesCheck`）、`taggedSumCheck`、`taggedMulCheck`、`taggedDivCheck`、`taggedSeparateCheck`，代数数各入口的 `AlgebraicNumbers.algCheck` 与 `from_rational` 的 `AlgebraicNumbers.RealCert.fromRationalCheck`、`ComplexCert.fromRationalCheck`），把 `Fields.SizeLimits`、`AlgebraicNumbers.AlgebraicLimits` 与 `ratPowCheck` 的指数上限绑定到上下文的限额，把检查的参数绑定到操作数，并证明陈述的估计（包括 [粗界与库阈值](#粗界与库阈值) 所列的粗界）覆盖提取代码的检查。素域的求逆与带余除法满足 `Fields.PrimeInverseImplements` 与 `Polynomials.PrimeDivRemImplements`（版本 3 起后者在机器字区域 `Polynomials.PrimeDivWords` 内可以拒绝每个值；库在这一区域会 panic、返回错误的值或反复做步骤直到计费失败，精化之前须在 `begin_division` 中补上长度检查，见 [版本 3 的差异](#版本-3-的差异)），分别构造的数域的运算满足 `Polynomials.SeparateImplements`；代数数的运算满足 `AlgebraicNumbers.ImplementsContract`，最小多项式、`compare` 与 `mathematically_equals` 以其唯一结果满足它（比较的义务蕴含 `AlgebraicNumbers.PartialAnswer`），求值满足 `AlgebraicNumbers.NumberFieldEmbedding.EvaluateImplements`，判零与 `from_rational` 满足 `Fields.Implements`。`Fields.ChargedOutcome` 及其包装 `Monomials.DivideOutcome`、`Polynomials.DivRemOutcome` 与 `AlgebraicNumbers.ChargedContract` 是这些义务在单个状态下的结果关系。变异负例至少包括：`grevlex` 决胜方向反转、`grlex` 不比总次数、带余除法不检查除数为零、GCD 不首一化、数域相容性去掉嵌入比较、数域除法先判零除数再判相容性、部分同态在定义域外返回零或报告错误、有序除法忽略未使用的零除子、有序除法反转除子次序（精化后由 ex2 的等式检出）、返回超出 `maxIntegerBits` 的有理数结果、在预检估计不超过 `maxIntegerBits` 时报告 `ResourceLimit`（由 `ratDiv_outcome_witness` 的 3 位情形检出）；代数数：`is_zero` 对有理数 $0$ 答 false、`compare` 只比较下端点、`mathematically_equals` 按证书结构比较、零的倒数返回零、`divide` 不检查零除数、`from_real` 的虚部不是 $0$。规格本身已检出的变异：陈述检查下总报 `ResourceLimit` 的实现（在覆盖陈述度量（操作数、估计与结果）的尺寸上限下，如默认尺寸上限：`Fields.Implements.not_alwaysRejects` 与各运算的必须返回见证，如 `Monomials.divide_ex2_witness`、`Polynomials.ratDivRem_witness`、`Polynomials.primeDivRem_witness`、`Polynomials.fieldDivRem_stated_witness`、`Polynomials.ratGcd_stated_witness`、`Polynomials.fieldGcd_stated_witness`、`Polynomials.mvGcd_stated_witness`、分解路径的 `Polynomials.mvGcd_factors_witness` 与 `Polynomials.mvGcdCheck_factors_not_alwaysRejects`、`Polynomials.intResidues_stated_witness`、`Polynomials.mvConstants_stated_witness`、`Polynomials.sqrtTwo_square_stated_witness`、`Polynomials.sqrtTwo_div_stated_witness`、`Polynomials.sqrtTwo_separate_square_witness`、`Polynomials.sqrtTwo_separate_sum_witness`、`Polynomials.narrowing_stated_witness`、`Polynomials.rationalValues_stated_witness`、`Polynomials.ratCoefficients_stated_witness`、`AlgebraicNumbers.realFromRational_must_return`、`AlgebraicNumbers.complexFromRational_must_return`），返回指数超过 `max_exponent` 的幂（`Fields.ratPow_large_exponent_not_returned`），素域先计费再判零（`Fields.primeInverseImplements_excludes_charge_first`、`Polynomials.PrimeDivRemImplements.zero_divisor`），按状态或预算选取不同证书的代数数实现（`AlgebraicNumbers.ImplementsContract.ok_eq`），代数数运算总报 `ResourceLimit`（陈述的素数界为机器字时的 `AlgebraicNumbers.ImplementsContract.not_alwaysRejects_alg` 与代数数各运算的必须返回见证，包括无理部分上的复运算 `AlgebraicNumbers.sqrtTwoPlusI_reciprocal_must_return` 与 `AlgebraicNumbers.sqrtTwoPlusI_add_must_return`），总是失败的 `compare` 与 `mathematically_equals`（`AlgebraicNumbers.RealCert.compare_of_implements`、`AlgebraicNumbers.ComplexCert.mathematicallyEquals_of_implements`），对某个所存嵌入总报 `ResourceLimit` 的求值（`AlgebraicNumbers.NumberFieldEmbedding.EvaluateImplements`），以及在某组上限下总报 `ResourceLimit` 的最小多项式（族形式）。规格不能检出的变异：固定过大有效证书的代数数实现、计费过多的实现（它满足义务而从不返回，只有 `work_used` 的测试能检出）、在粗界区域内过度拒绝的实现、跳过陈述为估计的中间检查的实现（只有上限测试能检出）、机器字区域内总报 `ResourceLimit` 的实现、退化的尺寸上限与参数下的实现，以及没有陈述的运算，见 [规格不能检出的变异](#规格不能检出的变异)。
- 需重证的证明：版本 2 改变了已登记陈述的含义，建立在其上的 `univariate-arithmetic`（素域稠密表示）与 `monomial-orders` 须按新陈述复核，见 [再审与复核](#再审与复核)；各轮修订之后的复核运行都为 TARGET_VERIFIED。其他规格导入 `Casxi.Spec.Fields` 并使用 `chargeMany`、`chargeMany_valid`、`chargeMany_limits`、`chargeMany_work_bounded`、`Tri`（及 `Tri.Sound`）与 `Fraction`，这些名称与含义不变，`Polynomials.divRemOp`、`densePrime` 与 `Monomials` 的各个序也是如此，第二至四轮修订都没有改变它们；CAS-ENC-001 复用的分数及其解释、`ratBits` 与 `chargeMany` 在版本 2 中也不变。版本 3 只改 `Polynomials.primeDivRemCheck` 与 `primeDivRemCheck_not_rejects`，新增 `PrimeDivWords` 与四条定理，并补上 `primeDivRem_witness` 的证明；精化证明不使用这些名称。依赖这些规格模块的目标是 `univariate-arithmetic`（经 `Casxi.Proofs.DenseLists` 导入 `Casxi.Spec.Polynomials`）与 `monomial-orders`（经 `Casxi.Proofs.MonomialKeys` 导入 `Casxi.Spec.Monomials`），修订后各以单目标门复核，结果都为 TARGET_VERIFIED，两次运行中规格模块的构建与公理审计都通过。
- 版本 4：四个新模块只是规格，没有登记的目标导入它们（`Casxi.Proofs` 与生成的代码都不导入），已登记的五个规格模块逐字节不变，所以不重做任何精化，`univariate-arithmetic`、`prime-field` 与 `monomial-orders` 的前提不变；每次门运行以警告为错误构建并审计这四个模块。它们的义务由实现任务精化：整数由 cas/0.5/F01/T07、分式域与公共扩域由 cas/0.5/F01/T06、微分域塔由 cas/0.5/F01/T08 实现，组合义务与准入登记属于 cas/0.5/V02/T03；剩余类环与有限扩域在 cas/0.5 中没有实现任务。
- 遗留依赖：`num-bigint` 与 `num-rational` 的模型（已登记）；`Polynomial::factor` 与 `ComplexAlgebraic::mathematically_equals`（数域构造、相容性与分别构造的域的比较调用的遗留代码）、多元 GCD 分解路径所用的一元分解，以及 `RealAlgebraic` 与 `ComplexAlgebraic` 的运算（结式、插值、区间与根隔离），在被证明前列为未闭合依赖；规格已为它们检查的每个中间量陈述度量，cas/0.5/V02/T02 与 cas/0.5/V02/T05 须证明陈述的度量覆盖这些检查。
- 规格或定理陈述的改变按规范做语义审查；删除义务、缩小输入域、新增前提或扩大可信边界作为范围变更独立评审。版本 2 的范围变更见 [版本 2 的差异](#版本-2-的差异)，版本 3 的见 [版本 3 的差异](#版本-3-的差异)。

## 验收与修复规则

- 规格审查与实现审查分开记录；规格先于 cas/0.5/F01/T02 的实现评审。修订后的版本 2 经独立再审通过之前 cas/0.5/V02/T00 不能结案，见 [再审与复核](#再审与复核)。
- 功能验收沿用 cas/0.5/F01/T09；形式化验收要求上述目标进入 required 门并取得收据，变异负例全部被拒绝，公理审计只含标准公理、登记的无约束声明与经审查的可信项。
- 证明揭示实现违反本提案时修复生产代码并保留回归；工具问题修工具，不弱化规格。本地门、干净主机与 CI 分别记录。

## 实施结果引用

本提案不是预先填写的 PASS。规格、实现、证明与门控的实际结果只在 [0.5 阶段状态](../../progress/projects/cas-0.5.md) 及其执行记录中维护。
