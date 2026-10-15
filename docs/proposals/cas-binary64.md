# CAS-FLOAT-001：binary64 机器浮点路径的规格

- 稳定提案 ID / 规格版本：`CAS-FLOAT-001` / 1；修改语义时递增版本并描述差异。
- 责任仓库 / 支持配置：casxi-cas；64 位主机；IEEE 754 binary64（`p = 53`、`emin = -1022`、`emax = 1023`）；编译假设为不做乘加合并、不放宽浮点语义；没有硬件融合乘加的目标退回平台实现并仍须满足模型。
- 对应 CAP / 功能任务 / 证明任务：功能 `cas.numerics.evaluation` 的 `RealBall::from_f64` 与 cas/0.5/F06 新建的机器浮点路径（不单独对应 CAP）；功能任务 cas/0.5/F06/T00–T07；证明任务 cas/0.5/V07/T00–T03。
- 提案工作状态：IN PROGRESS（规格模块已交付，登记在 `verification/targets.json` 的 `specifications` 中，由门构建并审计；无误差变换、浮点区间、双双精度、基本函数与后验验证桥的实现属于 cas/0.5/F06，精化证明属于 cas/0.5/V07/T01–T03）；证明与功能验收状态只维护在 [0.5 阶段状态](../../progress/projects/cas-0.5.md)。
- 需求依据 / 相关接口 / 既有行为：casxi-cas 功能文档 `docs/features/numerics/evaluation.md` 记录的 `RealBall::from_f64` 语义（取 binary64 的精确值，NaN 与无穷是 `OutsideDomain`，`from_f64(0.1, 80)` 是单点 `3602879701896397/36028797018963968`）；现有 `src/numerical/interval.rs` 经 `Rational::from_float` 的精确转换；[0.5 阶段计划](../../plans/cas-0.5.md#cas05f06-机器浮点路径) 对 cas/0.5/F06 的要求与 [cas/0.5/V07](../../plans/cas-0.5.md#cas05v07-机器浮点路径) 的证明任务；[ADR-0010](../decisions/0010-cas-foundations-and-formal-verification.md)。
- 流程依据：[CAS 证明驱动开发规范](../governance/cas-proof-development.md) 与 [CAS 形式化验证契约](../architecture/cas-formal-verification.md)；证明工程与固定工具见 casxi-cas 的 `docs/formal-verification.md`。

## 用户可观察的需求

规格模块为 casxi-cas 的 `verification/Casxi/Spec/Binary64.lean`，命名空间 `Casxi.Spec.Binary64`；下表的定理名相对该命名空间。格式对精度与指数范围 `(p, emin, emax)` 全称量化，`binary64` 是其实例，全部见证在 `p = 53` 给出。

| 需求 ID | 可观察行为和判断标准 | 正例 / 反例 | 真实执行入口 | 证明义务 / required target | 运行验证 |
| --- | --- | --- | --- | --- | --- |
| FP-R01 | 格式作为数据：有限值是符号、至多 `p` 位的有效数与范围内的指数（含次正规数），另有带符号零、两个无穷与一个不带符号与载荷的 NaN。可表示值集合有限、关于取负对称、含 `0` 与 `1`，`maxFinite = (2^53 - 1)·2^971` 是最大有限值 | 正例：`1`、`2^53` 可表示；反例：`0.1` 不可表示 | F06/T00 的 binary64 数据类型、`RealBall::from_f64` | 规格 `Format.mem_repr_iff`、`Format.repr_finite`、`Format.neg_mem`、`Format.int_mem`、`Format.zero_mem`、`Format.one_mem`、`Format.maxFinite_mem`、`Format.le_maxFinite`、`Format.repr_multiple`；见证 `tenth_not_mem`；精化定理由 cas/0.5/V07/T02 登记 | F06/T00 的固定向量（不比较 NaN 载荷） |
| FP-R02 | 最近偶舍入：以实数上的函数定义，可表示值不变，单调，关于取负对称，是可表示值中的最佳逼近；平局取有效数为偶的邻居；量级达到阈值 `maxFinite + 2^(emax - p)` 时溢出到同号无穷；精确零结果为 `+0`，零的符号由运算决定；舍入永不产生 NaN | 正例：`1 + 2^-53` 舍入到 `1`，`2^53 + 1` 舍入到 `2^53`，`0.1` 舍入到 `3602879701896397/2^55`，`2^1024` 舍入到 `+∞`；反例：`0.1` 不是自身的舍入结果 | 全部到最近舍入的算术入口 | 规格 `Format.nearest_mem`、`Format.nearest_self`、`Format.nearest_mono`、`Format.nearest_neg`、`Format.nearest_best`、`Format.nearest_eq_down_or_up`、`Format.round_ne_nan`、`Format.round_self`、`Format.round_nearest_toReal`、`Format.round_nearest_overflow`；见证 `nearest_one_add_half_ulp`、`nearest_two_pow_53_add_one`、`nearest_tenth`、`round_overflow_witness`；半 ulp 界 `Format.HalfUlpBound` 与相对误差界 `Format.RelativeBound` 作为 cas/0.5/V07/T02 的义务，`Format.relative_of_halfUlp` 证明前者推出后者 | F06/T00 的舍入向量 |
| FP-R03 | 定向舍入：向负无穷取不超过输入的最大可表示值，向正无穷取不小于输入的最小可表示值；两者在可表示值上是恒等、单调、互为镜像；低于 `-maxFinite` 的输入向下溢出到 `-∞`，高于 `maxFinite` 的输入向上溢出到 `+∞` | 正例：`down(1 + 2^-53) = 1`、`up(1 + 2^-53) = 1 + 2^-52` | 区间端点的舍入入口 | 规格 `Format.down_le`、`Format.le_up`、`Format.le_down`、`Format.up_le`、`Format.down_self`、`Format.up_self`、`Format.down_mono`、`Format.up_mono`、`Format.down_neg`、`Format.up_neg`、`Format.round_down_le`、`Format.le_round_up`；见证 `directed_witness`（`down(1 + 2^-53) = 1`、`up(1 + 2^-53) = 1 + 2^-52`）、`interval_add_rounding_witness` | F06/T02 与有理区间的包含测试 |
| FP-R04 | 运算是精确结果的单次舍入：加、减、乘、除、平方根与融合乘加先形成精确中间结果再舍入一次；精确结果可表示时按原值返回；融合乘加不对乘积中间舍入；减法是加负数 | 正例：`1 + 1 = 2` 精确，`1` 往返不变；反例：先舍入乘积再加的结果不是 `fma` | 各运算入口；`fma` 由库显式调用，编译器不得合并 | 规格 `Format.add_eq_round`、`Format.mul_eq_round`、`Format.add_toReal`、`Format.sub_toReal`、`Format.mul_toReal`、`Format.div_toReal`、`Format.sqrt_toReal`、`Format.fma_toReal`、`Format.deliver_num_toReal`；见证 `one_add_one_witness` | F06/T01 以有理算术为基准的性质测试 |
| FP-R05 | 特殊值：NaN 经每个运算传播；`∞ + (-∞)`、`∞ · 0`、`0 / 0`、`∞ / ∞`、负数与 `-∞` 的平方根是 NaN；`x / 0 = ±∞`（`x ≠ 0`），有限值除以无穷是带符号零；`(-0) + (-0) = -0`，`(+0) + (-0)` 到最近为 `+0`、向负无穷为 `-0`；`x - x = +0`；零的平方根保持符号。NaN 只区分是否为 NaN | 正例：`(+0) + (-0) = +0`；反例：`∞ · 0` 不是无穷 | 各运算入口 | 规格 `Format.add_nan_left`、`Format.add_nan_right`、`Format.mul_nan`、`Format.div_nan`、`Format.sqrt_nan`、`Format.fma_nan`、`Format.inf_add_inf`、`Format.zero_add_zero`、`Format.sub_self_nearest`、`Format.inf_mul_zero`、`Format.div_zero_rules`、`Format.div_inf_rules`、`Format.sqrt_rules`、`Fp.toReal_nan`、`Fp.toReal_inf` | F06/T00 的特殊值向量 |
| FP-R06 | `RealBall::from_f64` 取有限数据的精确值，不恢复十进制意图；NaN 与无穷在定义域外（`OutsideDomain`） | 正例：`from_f64(0.1, 80)` 是 `3602879701896397/36028797018963968`；反例：`from_f64(NaN)` 是错误 | `RealBall::from_f64` | 规格 `Format.fromF64_special`、`Format.fromF64_exact`、`Fp.toReal_mem`；见证 `nearest_tenth` | `tests/numerics/evaluation.rs` 的 binary64 用例 |
| FP-R07 | 无误差变换：`TwoSum` 的首分量是舍入和，`TwoProduct` 的首分量是舍入积；和（积）可表示时误差项是零；在 `TwoSum` 不溢出、`TwoProduct` 不溢出且不下溢（`\|a·b\| ≥ 2^(emin + p)`）时，两分量之和精确等于精确结果 | 正例：`TwoSum(1, 1) = (2, 0)`；反例：溢出到无穷的和没有误差项 | F06/T01 的 `two_sum`、`two_product`（后者用 `fma`） | 定义锚点 `Format.twoSum_fst`、`Format.twoProduct_fst`；规格 `Format.twoSum_of_representable`、`Format.twoProduct_of_representable`、`Format.twoSum_error_of_exact`；精确性 `Format.TwoSumExact`、`Format.TwoProductExact` 是 cas/0.5/V07/T02 的义务 | F06/T01 的性质测试 |
| FP-R08 | 浮点区间向外舍入：加、减、乘、倒数、除、平方根在精确端点不超出有限范围时包含精确结果；对任何满足定向舍入契约的舍入对成立，格式自身的舍入对是其实例。倒数与平方根区分错误与结果状态，并按优先级检查：端点反向（`hi < lo`）是 `InvalidInterval` 错误，先于定义域检查；整个区间在定义域外是错误（单点零 `[0, 0]` 的倒数是 `DivisionByZero`，全为负数的区间的平方根是 `OutsideDomain`）；区间跨越定义域边界是结果状态 `indeterminate`（含零但非单点零的区间的倒数、跨零区间的平方根），与有理区间路径一致，调用者转为 `IndeterminateDomain` 状态；除法报告除数倒数的错误或状态 | 正例：`[1, 2] + [3, 4] = [4, 6]` 且含 `1.5 + 3.5`；`[1, 1] + [2^-53, 2^-53] = [1, 1 + 2^-52]` 且含 `1 + 2^-53`；反例：`1 / [-1, 1]` 是状态 `indeterminate` 而非区间，`1 / [0, 0]` 是 `DivisionByZero`，`sqrt([-2, -1])` 是 `OutsideDomain`，`sqrt([1, -1])` 是 `InvalidInterval` | F06/T02 的区间运算 | 规格 `Interval.add_mem`、`Interval.sub_mem`、`Interval.mul_bounds`、`Interval.mul_mem`、`Interval.recip_bounds`、`Interval.recip_mem`、`Interval.div_mem`、`Interval.sqrt_mem`；错误与状态 `Interval.recip_ok_iff`、`Interval.recip_divisionByZero_iff`、`Interval.recip_indeterminate_iff`、`Interval.recip_invalid_iff`、`Interval.sqrt_ok_iff`、`Interval.sqrt_outsideDomain_iff`、`Interval.sqrt_indeterminate_iff`、`Interval.sqrt_invalid_iff`、`Interval.div_error`、`Interval.div_indeterminate`；契约实例 `Format.directed`；见证 `interval_add_witness`、`interval_add_rounding_witness` | F06/T02 与有理区间的包含关系测试 |
| FP-R09 | 区间判零返回三值：`no` 可靠地表示区间内的实数非零；`yes` 只对单点区间 `[0, 0]` 给出，它只包含零；其他含零区间为 `unknown`，不携带信息。对端点有序的区间，倒数恰在答案为 `no` 时是区间、为 `yes` 时是 `DivisionByZero`、为 `unknown` 时是 `indeterminate` | 正例：`[1, 2]` 判零为 `no`，`[0, 0]` 为 `yes`；反例：`[-1, 1]` 为 `unknown` | F06/T02 的区间判零 | 规格 `Interval.isZero_sound`、`Interval.isZero_yes_iff`、`Interval.isZero_no_iff`、`Interval.recip_isZero`（继承 `Casxi.Spec.Fields.Tri`） | F06/T02 的边界用例 |
| FP-R10 | 双双精度：值是两部分之和；规范化要求两部分可表示且低位不超过高位的半 ulp，其中 `ulp 0 = 2^qmin`，所以高位为零的规范化数低位必为零；取负保持规范化并取负值；加法与乘法在规范化操作数且不溢出（乘法另要求不下溢）时满足相对误差界 | 正例：`(1, 2^-53)` 规范化且表示 binary64 不能表示的 `1 + 2^-53` | F06/T04 的双双精度类型 | 规格 `DD.value_neg`、`DD.Normalized.neg`、`DD.Normalized.lo_eq_zero`；见证 `dd_witness`；误差界 `Format.DDAddBound`、`Format.DDMulBound` 是 cas/0.5/V07/T02 的义务，常数由实现选择的算法确定 | F06/T04 的误差界测试 |
| FP-R11 | 可重现的基本函数：对定义域内每个输入相对 Mathlib 函数满足相对误差界；跨平台逐位一致是功能测试，不在 Lean 模型内 | — | F06/T03 的基本函数 | 义务 `Format.ElementaryBound`，由 cas/0.5/V07/T03 登记 | F06/T03 的跨平台固定向量 |
| FP-R12 | 类型分离与后验验证桥：浮点路径的结果是不带包络的 `approximate`，不能隐式成为带证书的类型——`Result` 的 `certified` 构造子按类型携带包络，不存在无包络的证书；桥的定义域是 `0 ≤ κ`、`0 ≤ tol` 与端点有序的残差区间 `R`，桥只在定义域内且 `R ⊆ [-tol, tol]` 时给出包络 `[approx - κ·tol, approx + κ·tol]`，否则结果保持近似；若 `R` 包含精确残差且问题稳定（`\|t - approx\| ≤ κ·\|res\|`），证书包含真值 `t` | 正例：`κ = 2`、`R = [-1/200, 1/200]`、`tol = 1/100` 通过；反例：`R = [-1/50, 1/200]` 被拒绝，`κ = -1` 被拒绝 | F06/T05 的 binary64 入口与 F06/T06 的桥 | 规格 `approximateResult_not_certified`、`approximateResult_sound`、`Result.level_certified_iff`、`bridge_none`、`bridge_sound`、`certify_sound`、`certify_certified_iff`；见证 `bridge_witness`；调用者处的分离保持由 cas/0.5/V07/T03 登记 | F06/T06 的检验用例 |
| FP-R13 | 记账：标量原语（加、减、乘、除、`sqrt`、`fma`、`TwoSum`、`TwoProduct`）的修改集合为空，不触及请求上下文；F06/T05 的 binary64 线性代数入口在请求 `Context` 下运行，其具体计费量待 F06/T00 的功能契约定稿后在本提案的修订中写入；桥的残差检验经区间内核计费，累计工作量不超过上限，失败的计费不给出证书，上下文只经计费改变 | 正例：无计费时上下文不变且答案与 `bridge` 相同 | F06/T06 的桥入口 | 规格 `verify_valid`、`verify_work_bounded`、`verify_failure_none`、`verify_state`、`verify_nil`（继承 `Casxi.Spec.Context` 与 `Fields.chargeMany`） | F06/T06 的 `resources` 用例 |

活性与性能要求不适用：运算是有限的纯函数，时间上界不在证明范围内。

## 独立规格与设计

规格位于 casxi-cas 的 `verification/Casxi/Spec/Binary64.lean`，由每次门运行构建（警告视为错误）并审计（只允许 `propext`、`Classical.choice`、`Quot.sound`）。它从功能文档、cas/0.5/F06 的计划与上表写出，不由实现反推；规格不使用 Lean 内置的 `Float`。

- 有理模型与实数：计划与契约写"以有理数上的舍入函数定义"。`repr` 是二进有理数的有限集，`down`、`up`、`nearest` 限制到 `ℚ` 上即为该有理模型；模块把它们定义在 `ℝ` 上只为承载 `Real.sqrt`（平方根的精确中间结果一般不是有理数），不增加任何可表示值，也不改变任何舍入结果。
- 格式与可表示值：`Format` 由 `(p, emin, emax)` 与三条对所有 IEEE 754 二进制格式成立的约束给出；`repr` 是 `ℝ` 的有限子集 `{m·2^e : |m| ≤ 2^p - 1, qmin ≤ e ≤ qmax}`，其中 `qmin = emin - (p - 1)` 覆盖零与次正规数。`binary64 = ⟨53, -1022, 1023⟩`。
- 舍入：`down`、`up` 分别是 `repr` 中不超过/不小于输入的元素的 `sSup`/`sInf`，在 `[-maxFinite, maxFinite]` 上全；`nearest` 在两个邻居间按距离选择，平局以 `⌊x / ulp x⌋` 的奇偶决定（`ulp` 由 `Int.log 2 |x|` 与 `emin` 定义，零与次正规范围取 `qmin`：`ulp 0 = 2^qmin`（`Format.ulp_zero`）单独定义，不依赖 `Int.log 2 0 = 0` 的约定值）。`round : Mode → ℝ → Fp` 加上溢出规则与零符号，把实数送到数据类型 `Fp`（`zero s | finite x | inf s | nan`）。NaN 没有符号与载荷。
- 运算：`Exact` 是精确中间结果（NaN、带符号无穷或带零符号的实数），`Exact.add/mul/div/sqrt` 写出 IEEE 754 的特殊值规则并显式给出定义域（`Real.sqrt` 只用于正输入，除以零不取 Mathlib 的约定值），`deliver` 做单次舍入；`fma` 是 `a·b + c` 的一次舍入。`sub` 定义为加负数，使带符号零的规则统一。
- 无误差变换：`twoSum` 是六次运算的标准序列，`twoProduct` 以 `fma` 给出误差项；两者的精确性 `TwoSumExact`、`TwoProductExact` 是以模型陈述的命题，不在本任务证明。
- 区间：`Directed F` 抽象定向舍入契约（`rd x ≤ x`、`x ≤ ru x` 在有限范围内），包含定理对任意满足契约的舍入对证明；`Format.directed` 是格式自身的实例。`recip`、`div`、`sqrt` 返回 `Outcome`（`error e | indeterminate | ok I`，其中 `IntervalError = invalidInterval | divisionByZero | outsideDomain`），按"端点反向 → 定义域错误 → 状态"的优先级判定，实数除法与 `Real.sqrt` 只作用于定义域内的端点；加、减、乘对任意端点对陈述，反向端点对的包络集合为空，包含定理对其平凡成立。`isZero` 是三值判零，单点零回答 `yes`，`Interval.recip_isZero` 把倒数的三种结局与三个答案一一对应。
- 双双精度：`DD` 是两个实数的未求值和，`Normalized` 为规范化谓词（`Normalized.lo_eq_zero`：高位为零则低位为零），误差界 `DDAddBound`、`DDMulBound` 以 `RelErrorBound` 对任意实现算法参数化。
- 类型分离与桥：`Result` 是归纳类型 `approximate v | certified v E`，包络的存在由构造保证，`Result.level` 给出保证等级 `Guarantee`（`approximate | certified`），`Result.level_certified_iff` 说明 `certified` 只能由带包络的构造子得到；`approximateResult` 永不为 `certified`；`bridge` 自行检查定义域 `0 ≤ κ ∧ 0 ≤ tol ∧ R.lo ≤ R.hi`，并只在残差检验通过时产生包络，`certify` 在其他情形保持近似；`Result.Sound t` 要求 `certified` 的结果包含 `t`，`bridge_sound`、`certify_sound` 不再需要调用者另行提供 `0 ≤ κ`。
- 记账：标量原语是纯函数，修改集合为空；`verify` 经 `Fields.chargeMany` 计费后调用 `bridge`，继承 `Casxi.Spec.Context` 的有效性与上限性质，修改集合只有上下文的计费状态。F06/T05 入口的计费量不在本版规格内。
- 可信边界：binary64 硬件与编译器符合该模型（浮点原语作为外部函数登记，假设结果等于模型；不做乘加合并、不放宽浮点语义），NaN 只区分是否为 NaN；没有硬件 `fma` 的目标的平台实现亦须满足 `fma` 的单次舍入规格。
- 可证明设计与提取风险：`f64` 运算、`mul_add`、位模式转换在固定版本 Charon/Aeneas 中可能没有可用语义，由 cas/0.5/V07/T01 按模型作为外部函数登记；会调用平台数学库的标准库方法由静态检查排除；区间定理的前提（精确端点在有限范围内）需在实现中以溢出到无穷的分支补足，该分支的包含性由 cas/0.5/V07/T02 在实现层陈述。

## 依赖、变更和证明方案

- 影响闭包：`src/numerical/interval.rs` 的 `RealBall::from_f64` 与 `Rational::from_float` 的调用；cas/0.5/F06 新建的浮点模块（无误差变换、浮点区间、基本函数、双双精度、binary64 线性代数入口、后验验证桥）。
- 证明目标：cas/0.5/V07/T01 按 F06/T01–T02 的接口新增目标（候选名 `binary64-eft`：`two_sum`、`two_product` 的精化；`binary64-interval`：区间运算的包含）；cas/0.5/V07/T02 闭合 `TwoSumExact`、`TwoProductExact`、`HalfUlpBound`（从而 `RelativeBound`）、`DDAddBound`、`DDMulBound`；cas/0.5/V07/T03 闭合 `ElementaryBound` 与桥的组合定理及调用者处的类型分离。变异负例至少包括：平局向奇数有效数舍入、`fma` 被拆为乘后加、`∞ · 0` 返回无穷、`(+0) + (-0)` 向负无穷返回 `+0`、区间加法端点向内舍入、含零区间的倒数给出区间、跨零区间的倒数报为 `DivisionByZero` 错误（应为状态 `indeterminate`）、反向端点对的平方根给出区间、`ulp 0` 取 `2^(1 - p)`（使 `(0, 2^-53)` 成为规范化双双精度数）、负的稳定常数仍给出证书、残差检验失败仍升级为证书。
- 登记：模块与全部定理名登记在 `verification/targets.json` 的 `specifications` 中；增删定理须同步登记，门对登记的每个定理做公理审计。
- 遗留依赖：`num-rational` 的 `Rational::from_float` 模型（按 binary64 模型给出精确值）；IF-21 浮点环境与本模型的连接定理建立之前，System 一侧的浮点环境是 CAS 的可信项。
- 规格或定理陈述的改变按规范做语义审查；删除义务、缩小输入域（例如去掉次正规范围）、新增前提或扩大可信边界作为范围变更独立评审。

## 验收与修复规则

- 规格审查与实现审查分开记录；规格先于 cas/0.5/F06/T01 的实现评审。
- 功能验收沿用 cas/0.5/F06/T07；形式化验收要求上述目标进入 required 门并取得收据，变异负例全部被拒绝，公理审计只含标准公理、登记的外部函数与经审查的可信项。
- 证明揭示实现违反本提案时修复生产代码并保留回归；工具问题修工具，不弱化规格；硬件或编译器偏离模型属于可信边界失效，另作决策。本地门、干净主机与 CI 分别记录。

## 实施结果引用

本提案不是预先填写的 PASS。规格、实现、证明与门控的实际结果只在 [0.5 阶段状态](../../progress/projects/cas-0.5.md) 及其执行记录中维护。
