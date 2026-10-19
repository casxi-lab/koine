# CAS-REWRITE-001：重写引擎的规格

- 稳定提案 ID / 规格版本：`CAS-REWRITE-001` / 1；修改语义时递增版本并描述差异。
- 责任仓库 / 支持配置：casxi-cas；64 位主机（节点数与限额为 `usize`，工作量计数器为 `u64`）。
- 对应 CAP / 功能任务 / 证明任务：功能 `cas.symbolic.expressions` 与 `cas.symbolic.functions`（不单独对应 CAP）；功能任务 cas/0.5/F04/T00–T07；证明任务 cas/0.5/V05/T00–T03。
- 提案工作状态：IN PROGRESS（规格已交付并由门构建与审计；模式语言、匹配器、规则对象、规则集与策略、代价选优的实现属于 cas/0.5/F04，提取、精化与内置规则的逐条证明属于 cas/0.5/V05/T01–T03）；证明与功能验收状态只维护在 [0.5 阶段状态](../../progress/projects/cas-0.5.md)。
- 需求依据 / 相关接口 / 既有行为：casxi-cas 功能文档 `docs/features/symbolic/expressions.md`（局部规范化、结构序与同时替换）与 `docs/features/symbolic/functions.md`（值保留定义域条件、假设的三值回答、分支安全的局部恒等式、主值分支）的“Semantics”；请求上下文 `docs/features/core/context.md`；现有构造器规范化 `src/symbolic/normalize.rs` 与 `src/symbolic/functions/builder.rs`，函数表达式节点 `src/symbolic/functions.rs`；[0.5 阶段计划](../../plans/cas-0.5.md#cas05f04-重写引擎) 对 cas/0.5/F04 的八项任务与 [cas/0.5/V05](../../plans/cas-0.5.md#cas05v05-重写引擎的可靠性与终止) 的要求；[ADR-0010](../decisions/0010-cas-foundations-and-formal-verification.md)。
- 流程依据：[CAS 证明驱动开发规范](../governance/cas-proof-development.md) 与 [CAS 形式化验证契约](../architecture/cas-formal-verification.md)；证明工程与固定工具见 casxi-cas 的 `docs/formal-verification.md`。

## 用户可观察的需求

| 需求 ID | 可观察行为和判断标准 | 正例 / 反例 | 真实执行入口 | 证明义务 / required target | 运行验证 |
| --- | --- | --- | --- | --- | --- |
| RW-R01 | 表达式在符号赋值下解释为有限复数，定义域显式：零的负整数幂、 $\log(0)$、`tan` 在 $\cos = 0$ 处、非实参数的 `asin`/`acos`/`atan` 在定义域外；和、积、幂的定义域是操作数定义域的合取，零因子不消除另一因子的洞； $0^0 = 1$；正有理字面量指数容许零底（ $0^q = 0$），负字面量指数要求底非零；函数值取函数注册表的语义，不使用 Mathlib 在定义域外的约定值 | 正例： $0^0 = 1$， $0^{1/2} = 0$；反例： $0 \cdot \log(x)$ 在 $x = 0$ 处无定义， $0^{-1}$ 无定义 | `FunctionExpression` 的项与 `domain` 中由运算符与注册函数构成的片段（现为 `src/symbolic/functions.rs`、`builder.rs`）；`piecewise`、`undefined` 与形式 `derivative`/`substitute` 节点不在规格的项语言内，对匹配不透明 | 规格 `Rewriting.interp`（以 `Functions.semantics` 解释函数调用）、`interp_add_ne_none`、`interp_mul_ne_none`、见证 `zero_mul_log_hole`、`zpow_domain_witness`、`pow_domain_witness` | `tests/symbolic/functions.rs` ex3 |
| RW-R02 | 和与积的操作数次序与括号方式不影响解释：交换结合等价的两个项在每个赋值下有相同的值与相同的定义域；扁平化操作数列表读作不含多余单位元的右嵌套项（`[a, b]` 读作 $a + b$），其任意置换给出同一解释 | 正例： $1 \cdot (x + y)$ 与 $(x + y) \cdot 1$ 同解释； $x + (y + z)$ 与 $(z + x) + y$ 同解释 | 匹配器的交换结合视图（cas/0.5/F04/T02，待建） | 规格 `Rewriting.ACEq`（等价关系 `ACEq.equivalence`）、`ACEq.interp_eq`、`sumOf`/`prodOf`（见证 `flattened_pair`）、`sumOf_perm`、`prodOf_perm`、`interp_perm` | cas/0.5/F04/T02 的性质测试 |
| RW-R03 | 匹配正确：匹配器返回的每个代换作用于模式后与被匹配项交换结合等价（语法匹配是等价为相等的特例），因而两者在每个赋值下同解释；未绑定的通配符使实例化失败（代换只绑定模式中出现的通配符名是提取出的匹配器的契约，见下文义务） | 正例： $u \cdot 1$ 以 $u \mapsto x + y$ 匹配 $1 \cdot (x + y)$；反例： $u \cdot 1$ 不匹配 $x + y$ | 语法匹配器与交换结合匹配器（cas/0.5/F04/T01–T02，待建） | 规格 `Rewriting.Matches`、`Matches.of_syntactic`、`Matches.acEq`、`Matches.interp_eq`、`Matcher.sound`，见证 `match_witness`、`wildMatcher`；精化定理由 cas/0.5/V05/T02 登记在目标 `rewrite-matcher` | cas/0.5/F04/T01–T02 的夹具 |
| RW-R04 | 枚举次序确定：多个匹配的枚举列表只是模式与被匹配项的函数，与地址、子项共享、上下文状态和时钟观察无关；两次成功调用返回相同列表 | 正例：同一输入在不同剩余额度下给出相同的匹配列表 | 匹配结果迭代器（cas/0.5/F04/T01–T02） | 规格 `Rewriting.Matcher.enumerate`（纯函数）、`DeterministicEnumeration`、`Matcher.lift_deterministic` | cas/0.5/F04/T02 的确定性测试 |
| RW-R05 | 规则可靠：守卫是关于绑定项在赋值下的命题，引擎以三值回答判定，`yes`/`no` 可靠、`unknown` 不携带信息；一条规则可靠当且仅当在守卫成立的每个代换与赋值下，左端实例有定义处右端实例有定义且相等（右端可以定义得更宽，因为值另外保留输入的定义域条件）；无守卫的 `abs(u) -> u` 与 `sqrt(u^2) -> u` 不可靠 | 正例：`u * 1 -> u`、`u + 0 -> u`、`exp(log(u)) -> u`（守卫 `u != 0`）、`abs(u) -> u`（守卫 $u$ 非负实）可靠；反例：无守卫的 `abs(u) -> u` 与 `sqrt(u^2) -> u` 在 $u = -1$ 处违反定义 | 规则对象（cas/0.5/F04/T03）与规则可靠性测试（cas/0.5/F04/T05） | 规格 `Fields.Tri.Sound`、`Rewriting.Guard`、`Rule.Sound`、`Rule.Closed`（见证 `ruleMulOne_closed`）；见证 `ruleMulOne_sound`、`ruleAddZero_sound`、`ruleExpLog_sound`（证明不用守卫，`log` 的定义域已排除 $u = 0$）、`ruleAbsNonneg_sound`（用到守卫）；反例 `ruleAbsUnguarded_unsound`、`ruleSqrtSq_unsound` | cas/0.5/F04/T05 的随机点数值比较 |
| RW-R06 | 单步重写保持语义：在输入的某个交换结合视图中，把左端匹配到的子项替换为右端实例，若规则可靠且守卫成立，则结果在输入有定义处有定义且相等；替换穿过和、积、整数幂、一般幂的底与指数以及函数参数 | 正例： $\sin(1 \cdot (x + y))$ 一步得 $\sin(x + y)$ | 规则应用（cas/0.5/F04/T03） | 规格 `Rewriting.Replaces`、`Replaces.extends`、`Step`、`Step.extends`，见证 `step_witness`；精化定理登记在目标 `rewrite-step` | cas/0.5/F04/T03 的用例 |
| RW-R07 | 条件写回：值由项、定义域条件与假设快照组成，条件成立处项有定义；守卫判定为 `yes` 时结果保留输入的条件，为 `unknown` 时把守卫作为条件并入结果，为 `no` 时不应用规则（这是结果状态，不是错误）；结果精化输入：条件只增不减，条件成立处项同解释，因而结果的含义包含于输入的含义 | 正例：`abs(x) -> x` 在 $x$ 的符号未知时得到条件 $x$ 非负实的 $x$；反例：守卫为 `no` 时没有步 | 规则对象的守卫求值与写回策略（cas/0.5/F04/T03） | 规格 `Rewriting.Value`、`Value.Wf`、`Value.ofTerm_wf`、`Value.Refines`（自反、传递、保持不变量 `Value.Refines.wf`、`Value.Refines.denote`）、`ValueStep`、`ValueStep.not_no`、`ValueStep.refines`；见证 `valueStep_yes_witness`、`valueStep_unknown_witness` | cas/0.5/F04/T03 的条件用例 |
| RW-R08 | 策略在预算下终止：策略每步之前向请求上下文计费，累计工作量不超过上限；计费失败（取消、超时、额度耗尽，按上下文的优先级）或某步结果的项超过节点限额时以该错误终止，输入值原样返回，已消耗的额度不退还；运行只改变工作量计数与错误，限额、命令深度与帧不变；成功时结果不超过节点限额，且每步至少计一单位时步数不超过剩余额度；不应用任何规则的策略是结果而非错误；规则可靠且轨迹有效时结果精化输入 | 正例：额度 10 内一步成功并计费 1；反例：额度 0 时第一步以 `ResourceLimit` 终止，返回输入；节点限额 1 时一步的结果超限，以 `ResourceLimit` 终止，已计的 1 单位保留，返回输入 | 策略组合子与轨迹（cas/0.5/F04/T04） | 规格 `Rewriting.run`、`run_valid`、`run_work_bounded`、`run_preserves`、`run_steps_bounded`、`run_nodes_bounded`、`run_success_charges`（与 `Fields.chargeMany` 一致）、`run_failure_keeps_input`（由 `run` 的构造成立，是精化须对实现证明的原子性）、`runAux_failure_value`（失败点的部分结果是输入或轨迹中已记录的值）、`run_nil`、`TraceValid`、`run_refines`；见证 `traceValid_witness`、`run_witness_success`、`run_witness_failure`、`run_witness_nodeLimit`；精化定理登记在目标 `rewrite-strategy` | cas/0.5/F04/T07 的资源、取消与终止边界 |
| RW-R09 | 代价选优：在有限候选中按代价选取最小者，相同代价取先到者；选取的是候选之一；没有候选时无选择；候选全部精化输入时选中者也精化输入，因而选优只在已证明可靠的候选之间进行 | 正例：候选 $x + 0$ 与 $x$ 中选 $x$；相同代价的 $x$、 $y$ 中选 $x$ | 代价度量与候选选优（cas/0.5/F04/T06） | 规格 `Rewriting.select`、`select_mem`、`select_le`、`select_eq_none_iff`、`select_refines`，见证 `select_witness` | cas/0.5/F04/T06 的确定性测试 |
| RW-R10 | 内置规则逐条可靠：进入默认规则集的每条规则都有 `Rule.Sound` 的证明；无法证明的规则不进入默认集 | 正例：上表四条见证规则；反例：无守卫的 `sqrt(u^2) -> u` 被拒绝 | 默认规则集的准入检查（cas/0.5/V05/T03） | 规格给出可靠性的命题形式 `Rule.Sound`；逐条证明属于 cas/0.5/V05/T03 | cas/0.5/F04/T05 对全部内置规则运行 |
| RW-R11 | 右端经遗留构造器规范化后仍与右端实例同解释并保留定义域条件 | 正例： $x + 0$ 经构造器仍为 $x$；反例待精化时由变异负例给出 | `src/symbolic/functions/builder.rs` | 本规格不建模构造器规范化；该义务由 cas/0.5/V05/T02 随本组件证明，或在 cas/0.5/V05/T03 登记为未闭合依赖 | 既有 `tests/symbolic/functions.rs` 的规范化用例 |

活性要求以 RW-R08 的“预算下步数有界”陈述；时间上界不在证明范围内。性能要求不适用。

## 独立规格与设计

规格位于 casxi-cas 的 `verification/Casxi/Spec/Rewriting.lean`（命名空间 `Casxi.Spec.Rewriting`，导入 `Casxi.Spec.Context`、`Casxi.Spec.Fields` 与 `Casxi.Spec.Functions`），登记在 `verification/targets.json` 的 `specifications` 中，由每次门运行构建并审计（只允许 Lean 标准公理 `propext`、`Classical.choice`、`Quot.sound`；登记的 80 条定理与 `wildMatcher` 的公理审计均只含这三条，其中 11 条属于 CAS-FUNC-001 版本 2 增加的“注册表的项”一节）。它从功能文档与上表写出，不由实现反推。

- 项的语法：`Expr` 是函数域规范化表达式中由运算符与注册函数构成的片段，即规则所陈述的片段：有理常量、 $\pi$、 $i$、符号、二元和与积、整数幂 `zpow`、一般幂 `pow` 与按注册表键 `Functions.Key` 的函数调用。函数域的其余节点 `piecewise`、`undefined` 与形式 `derivative`/`substitute` 不是项：以它们为头的子项对匹配不透明，不在其下重写，规格不给出其含义（精化把它们读作不透明叶子，见下文义务）。库中的扁平操作数列表由 `sumOf`、`prodOf` 读作不含多余单位元的右嵌套项（`[a, b]` 读作 $a + b$，`flattened_pair`），因此模式 $u + v$ 以 $u \mapsto x, v \mapsto y$ 匹配库中的和 $x + y$；差与商分别是系数 $-1$ 的和与指数 $-1$ 的积。`Expr.nodes` 是节点限额所约束的项的规模；限额是 64 位主机的 `usize`，比较精确。
- 语义：`interp : Assignment → Expr → Option ℂ`，`none` 为定义域外。和、积、幂的定义域是操作数定义域的合取（`interp_add_ne_none`、`interp_mul_ne_none`）；幂按功能文档的三条规定：整数字面量指数（含 $0$）是 `zpow`，要求底非零或指数非负， $u^0 = 1$ 含 $0^0 = 1$；一般幂 `pow` 取 `cpow`，零底恰在指数的值为正实数处有定义（ $0^y = 0$）。这是一个语义条件，包含库的两条语法条件：正有理字面量指数容许零底（`pow_domain_witness`），负字面量指数要求底非零；对指数不是有理字面量的幂（含 $\pi$ 这样的常数指数）库直接要求底非零，因此库的定义域严格窄于规格（ $0^x$ 在 $x = 2$ 处规格有定义而库无定义）。`Value.Wf` 与精化所需的方向是“库有定义处规格有定义且同值”，三条规定下均成立；零底且指数值为 $0$ 的 `pow` 在规格中无定义，库把这种情形写作 `zpow`；函数调用经 `Functions.semantics` 取值，因此 `log`、`tan`、`asin`、`acos`、`atan`、`rootn` 的定义域沿用 CAS-FUNC-001。
- 注册表的项（CAS-FUNC-001 版本 2 增加，只增加定义与定理，已有定义都不变）：`ofRegistry` 把 CAS-FUNC-001 的项 `Functions.Term` 译为 `Expr`：变量译为同名符号，取负译为乘 $-1$，整数值的有理字面量幂译为 `zpow`（`ratPowExpr`，与库的写法一致），其余有理字面量幂译为常量指数的 `pow`，第三种幂译为 `pow`；`NoGeneralPow` 表示项中没有第三种幂。`interp_ofRegistry` 证明精化方向：注册表的项有定义处，译文的 `interp` 有定义且同值；`interp_ofRegistry_eq` 证明不含第三种幂时两者完全一致；两种幂语义只在零底处不同（`zero_pow_differs`、`zero_ratPow_zero_differs`）。`extends_of_identityOnDomain` 说明左端不含第三种幂的注册表恒等式，在其赋值集合上对把每个变量绑定到同名符号的那个规则实例给出 `Rule.Sound` 要求的扩张，`pow_identity_not_extends` 说明这一条件不可去掉。它只覆盖这一个实例：把恒等式条目提升为满足 `Rule.Sound` 的规则还需要规则封闭（`Rule.Closed`）、守卫在绑定项的值处蕴含恒等式的赋值集合，以及联系实例的 `interp` 与条目各项之值的代换引理（用到 `interp` 的严格性），本规格都没有陈述；若内置规则取自注册表的恒等式清单，这些在 cas/0.5/V05/T03 逐条证明。本规格中常量指数的 `pow` 是有理字面量情形，CAS-FUNC-001 的项中同一形状按第三种幂读取，按翻译登记条目的义务（类型不强制），登记的恒等式不含这种形状：每个幂都写成构造器按规范化后的指数所选的情形。`Expr`、`interp`、`Pattern`、`instantiate`、`Rule`、`Rule.Sound`、`Rule.Closed`、`Step`、`Value`、`run` 等已有定义与定理都没有改变。
- 交换结合等价：`ACEq` 是和与积的交换律、结合律在全部构造子下的等价闭包；`ACEq.interp_eq` 以归纳证明等价的项有相同解释与相同定义域，`sumOf_perm`、`prodOf_perm` 把操作数列表的 `List.Perm` 化为 `ACEq`。
- 模式与匹配：`Pattern` 在项上增加通配符；二元运算与 `ACEq` 使作为和或积操作数的通配符可以绑定多个操作数的和或积，这就是序列通配的读法。`Substitution` 是通配符名到项的有限映射（列表，首个绑定有效）；`instantiate` 在通配符未绑定时失败。`Matches p e σ := ∃ e', instantiate σ p = some e' ∧ ACEq e' e`。`Matcher` 结构要求枚举函数只依赖模式与被匹配项且每个结果正确；`DeterministicEnumeration` 对带上下文的实现陈述两次成功调用的枚举相同。
- 守卫与规则：`Guard := Substitution → Assignment → Prop`，判定以 `Fields.Tri` 给出并要求对快照允许的每个赋值 `Tri.Sound`。`Rule := (lhs, guard, rhs)`。`Rule.Sound` 取“右端实例扩展左端实例”（`Extends`）的形式：功能文档规定值在化简之后仍保留原定义域条件（ $\exp(\log(u)) = u$ 保留 `u != 0`， $0 \cdot \log(x)$ 保留洞），所以规则只需在左端有定义处保证右端有定义且相等，右端可定义得更宽，由值保留的条件收回。`Rule.Closed` 陈述右端通配符被左端绑定，是规则构造的输入检查。
- 单步：`Replaces l r e e'` 是把 $e$ 中一次出现的 $l$ 换成 $r$，穿过全部构造子；`Replaces.extends` 是同余，`Step R σ e e'` 在 $e$ 的某个 `ACEq` 视图上替换匹配到的子项，`Step.extends` 给出语义保持。
- 值与写回：`Value` 由项、条件与快照组成，`Value.Wf` 是“条件成立处项有定义”的不变量，`Value.ofTerm_wf` 建立它，`Value.Refines.wf` 保持它。`ValueStep R σ t v v'` 按判定 $t$ 定义：`yes` 保留条件，`unknown` 把守卫并入条件，`no` 没有步（`ValueStep.not_no`）。`ValueStep.refines` 证明在规则可靠与判定可靠下结果精化输入；`Value.Refines.denote` 说明精化值的含义包含于原值。
- 策略与记账：轨迹是每步的（计费量、观察、产生的值）列表；`run` 在每步之前调用 `Context.charge`，计费失败或结果的项超过节点限额时终止并返回输入（原子性由 `run` 的构造内置，`run_failure_keeps_input`；`runAux_failure_value` 把失败点的部分结果钉在输入或轨迹已记录的值上，供实现的精化对照）。规格只按项计节点：库的 `max_nodes` 约束项、定义域与假设的合计节点数，而 `unknown` 写回的条件会增大定义域；规格中条件与快照是谓词，没有规模。库的检查至少在规格的检查失败处失败，所以关于运行的全部陈述对库仍然成立，包含关系在精化中陈述。继承 `Context.State.Valid` 的安全性质：`run_valid`、`run_work_bounded`；修改集合由 `run_preserves` 给出（限额、命令深度与帧不变）；`run_success_charges` 说明成功运行的上下文影响正是 `Fields.chargeMany`；`run_steps_bounded` 以“每步至少计一单位”为前提给出步数上界；具体计费量不在规格内。`TraceValid` 要求每步是规则集中某条规则在可靠判定下的 `ValueStep`，`run_refines` 给出策略的语义保持。
- 代价选优：`select` 是对候选列表的左折叠，`select_mem`、`select_le` 给出选中者是最小代价的候选，`select_refines` 说明候选全部可靠时选中者可靠。
- 可证明设计与提取风险：`Arc<Node>` 共享子项的树在规格中按树处理，解释与共享无关，精化把共享图读作树；回溯与枚举次序以 `Matcher.enumerate` 的列表与 `DeterministicEnumeration` 陈述，迭代器的提取限制由 cas/0.5/V05/T01 的资格试验确定；闭包或 trait 对象实现的策略组合子按轨迹精化，每个组合子只需证明其运行产生 `TraceValid` 轨迹并按 `run` 计费；右端经构造器再次规范化不在规格内（见遗留依赖）；表达式语义以复数解释，`asin`、`acos`、`atan` 的实路径由 `Functions.semantics` 的实参数条件给出。

## 依赖、变更和证明方案

- 影响闭包：cas/0.5/F04 新建的模式、匹配器、规则、规则集、策略与代价模块（实际位置由 cas/0.5/F04/T00 确定）；`src/symbolic/functions.rs`、`src/symbolic/functions/builder.rs`、`src/symbolic/normalize.rs`；守卫判定依赖 `src/symbolic/functions/assumptions.rs`。
- 证明目标：cas/0.5/V05/T01 新增目标 `rewrite-matcher`（匹配器返回代换的正确性与枚举确定性）、`rewrite-step`（规则应用、守卫判定与条件写回）、`rewrite-strategy`（预算下终止、失败原子性、轨迹有效性与代价选优）；义务按 RW-R01–R11 登记；变异负例至少包括：匹配器返回含未绑定通配符的代换、交换结合匹配遗漏一个操作数、守卫为 `unknown` 时不写回条件、守卫为 `no` 时仍应用规则、额度耗尽时返回部分结果、结果超过节点限额仍成功、代价选优在未证明的候选中选择、无守卫的 `sqrt(u^2) -> u` 进入默认集。
- 留给 cas/0.5/V05/T02 与 T03 的义务及原因：
  - 通配符种类的纪律（单通配不绑定和或积、序列通配只作和或积的操作数）：规格以二元运算与 `ACEq` 陈述正确性，种类只约束匹配器返回哪些正确代换，属于提取出的匹配器的契约，由 T02 陈述。
  - 匹配器的完备性（存在正确代换则枚举非空）：功能契约只要求正确与确定，不要求完备；不作为规格定理。
  - 守卫判定对假设快照的 `Tri.Sound` 前提：由假设推理（cas/0.5/F02/T02，cas/0.5/V03）建立，本规格作为前提引用，`ValueStep.refines` 与 `TraceValid` 显式携带它。
  - 每步至少计一单位与具体计费量：`run_steps_bounded` 的前提，由 T02 对实现证明。
  - 自底向上、自顶向下与受限重复组合子产生 `TraceValid` 轨迹并按 `run` 计费：规格以轨迹陈述，组合子的精化在 T02。
  - 一般幂的零底条件：库对正有理字面量指数容许零底、对负字面量指数与不是有理字面量的指数要求底非零，整数字面量指数（含 $0$）写作 `zpow`；T02 证明库的每条定义域条件蕴含规格的条件 $0 \lt \mathop{\mathrm{re}} \land \mathop{\mathrm{im}} = 0$（或底非零），即库有定义处规格有定义且同值，这是 `Value.Wf` 所需的方向；指数不是有理字面量处库的定义域严格窄于规格，反向蕴含不成立也不需要。
  - 节点限额的覆盖范围：实现的节点检查计项、定义域条件与假设快照的合计，规格只计项；T02 证明实现的检查精化规格的检查（失败集合是规格失败集合的超集），从而 `run` 的轨迹陈述对实现成立。
  - 写回条件的语法与求值：实现在 `unknown` 时写回的是语法条件，T02 证明该条件的求值谓词蕴含 `R.guard σ ρ`，使 `ValueStep.unknown` 的条件读法成立。
  - 不透明节点：`piecewise`、`undefined` 与形式 `derivative`/`substitute` 不在 `Expr` 内；T02 的精化把以它们为头的子项读作不透明叶子，并证明匹配器不进入其内部、规则不在其下重写（若需在 `piecewise` 之下重写，须先扩展规格的 `Expr`、`interp`、`ACEq`、`Replaces` 与 `Expr.nodes`，作为范围变更评审）。
  - 代换的最小性：匹配器返回的代换只绑定模式中出现的通配符名；`Matches` 与 `Matcher.sound` 不要求这一点（含多余绑定的代换仍是正确匹配），由 T02 作为提取出的匹配器的契约陈述。
  - 内置规则逐条的 `Rule.Sound`：本规格只以四条规则作见证，其余在 T03 逐条证明，未证明者不进入默认集。
- 遗留依赖：`src/symbolic/functions/builder.rs` 的构造器规范化作用于每条规则的右端，本规格不建模，在被证明前列为未闭合依赖（RW-R11）；函数注册表的事实（CAS-FUNC-001）与假设推理（`assumptions.rs`）同样在被证明前列为未闭合依赖；`Context` 的计费语义取 CAS-CTX-001。
- 规格或定理陈述的改变按规范做语义审查；删除义务、缩小输入域、新增前提或扩大可信边界作为范围变更独立评审。

## 验收与修复规则

- 规格审查与实现审查分开记录；规格先于 cas/0.5/F04/T01 的实现评审。
- 功能验收沿用 cas/0.5/F04/T07；形式化验收要求上述目标进入 required 门并取得收据，变异负例全部被拒绝，公理审计只含标准公理、登记的无约束声明与经审查的可信项。
- 证明揭示实现违反本提案时修复生产代码并保留回归；工具问题修工具，不弱化规格。本地门、干净主机与 CI 分别记录。

## 实施结果引用

本提案不是预先填写的 PASS。规格、实现、证明与门控的实际结果只在 [0.5 阶段状态](../../progress/projects/cas-0.5.md) 及其执行记录中维护。
