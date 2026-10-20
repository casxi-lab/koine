# CAS-REWRITE-001：重写引擎的规格

- 稳定提案 ID / 规格版本：`CAS-REWRITE-001` / 2；修改语义时递增版本并描述差异。版本 1（casxi-build `e92160b`）之后，CAS-FUNC-001 版本 2（`3de36e5`）只增加了“注册表的项”一节。版本 2（2026-10-19）随 casxi-cas 的重写引擎契约一起提出，把规格与契约及库的现有布局对齐，并按第一次审查修订：
  - 运行不再用 `Expr.nodes` 计节点，而是检查实现记录的存储（节点、深度、字节）是否在三项存储限额内；轨迹在最后一步之后检查结果时，成功运行的结果在限额内；
  - 轨迹由计费、存储检查与步三类事件组成，因此能表达搜索无果时的计费与失败；
  - 步的值可以精化 `ValueStep` 的结果，即构造器可以规范化项、可以增加定义域条件；纯增加的有界形式 `TraceValidBounded` 把所加条件限制为一般幂的非零底；
  - 守卫中项的实例按库的有定义性读：一般幂要求底非零；
  - 增加规则快照（带快照规则的准入要求快照可满足）、运行的确定性、枚举的前缀性与精确性、代换的最小性；
  - 补齐七类不透明节点及其读法，读法只取决于子项本身；
  - 记录三项模式语言的范围缩小：不支持零操作数与默认值通配，`rootn` 次数只能是字面量，每个序列通配在左端只出现一次。

  差异与理由见 [版本 2 的差异](#版本-2-的差异)，第一次审查的结论与据此所作的修订见 [第一次审查与修订](#第一次审查与修订)，变更检查的结论与据此所作的修订见 [变更检查与修订](#变更检查与修订)，随契约作出、收窄或调整研究方案的决定见 [版本 2 的设计决定](#版本-2-的设计决定)。
- 责任仓库 / 支持配置：casxi-cas；64 位主机（节点数、深度、字节数与限额为 `usize`，工作量计数器为 `u64`）。
- 对应 CAP / 功能任务 / 证明任务：功能 `cas.symbolic.expressions` 与 `cas.symbolic.functions`（不单独对应 CAP）；功能任务 cas/0.5/F04/T00–T07；证明任务 cas/0.5/V05/T00–T03。
- 提案工作状态：IN PROGRESS。版本 2 经第一次审查后修订，聚焦的变更检查与最终核查对规格与契约都给出 ACCEPT WITH CHANGES，所要求的修改都已并入，版本 2 已接受；规格与契约经 casxi-cas [PR #52](https://github.com/erthoaers/casxi-cas/pull/52) 合并（`17b4b19`），合并前完整检查的结果见 [执行记录](../../progress/history/cas/2026-10-19-rewriting-collections-binary64-contracts.md)。
  - 版本 1 的规格已交付，由门构建与审计。
  - 版本 2 随 cas/0.5/F04/T00 的契约一起写在 casxi-cas 分支 `docs/rewrite-pattern-contract`（基于 `main@9c108ee`）：规格为提交 `544ef64`，契约为提交 `815b6d5`；按第一次审查所作的修订已提交在同一分支：规格 `b0abc98`，契约、资格用例与 xtask `aa29537`；按变更检查所作的修订随后提交：`6422483`（`ExactEnumeration` 的文档字符串）与 `4fa2d2a`（契约）；按最终核查所作的措辞修改为 `7e5a217`（契约）。本分支合入 cas/0.5/F05/T00 的契约分支（`a01745e`），后者再合入 cas/0.5/F06/T00 的契约分支（`088a9ca`），三条分支从顶端经 PR #52 合并。登记定理由 80 个变为 126 个（删除 3 个、新增 49 个、20 个同名重述；其中审查后的修订新增 26 个，没有删除，也没有同名重述；变更检查后的修订不改变定义与定理），在本地构建（警告即失败）并做了公理审计（只含 `propext`、`Classical.choice`、`Quot.sound`）。按决定 18，门收据来自合并前在叠放分支（F04、F05、F06 的契约分支）顶端运行的一次完整检查（`cargo xtask check --slow`，含 `cargo xtask formal run`），不在本分支单独运行，结果见执行记录。
  - **第一次独立语义审查**（两名互不可见的审查者，需求视角与 Lean 差异视角，加一名复核者）对规格与契约都给出 REJECT，见 [第一次审查与修订](#第一次审查与修订)。按其裁决与用户决定修订后，**聚焦的独立变更检查**（2026-10-19）覆盖 S3 的有界形式及其见证与守卫读法的文字、`TopDown` 的修正和各项次要修改，对规格与契约都给出 ACCEPT WITH CHANGES：两项主要裁决已解决；六项次要发现中五项已按裁决修订，门收据一项按决定 18 由合并前的完整检查取得；没有需要用户的问题，见 [变更检查与修订](#变更检查与修订)。**最终核查**（同日，一名未参与审查的代理）对修订后的分支给出 ACCEPT WITH CHANGES：除门收据一项按决定 18 留待合并前的完整检查外，变更检查的各项都已改正；它指出的措辞问题已改正：被匹配项在存储限额之内时，匹配器的调用才只在计费失败时失败，额度足够时的成功另要求未取消、未超过截止时间（契约 `7e5a217`，本提案的 RW-R04、契约对应、设计决定与 T02 义务同步）。cas/0.5/V05/T00 的版本 2 随合并接受，cas/0.5/F04/T00 完成；cas/0.5/F04/T01 的实现评审在其后进行。
  - 范围变更：S1（删除节点定理）、S3（步可增加条件）、S9（不支持零操作数与默认值通配）、S10（`rootn` 次数只能是字面量）、S12（序列通配在左端只出现一次）。第一次审查确认了 S1、S9、S10 的范围审查，S3 另由有界形式约束；S9、S10 是用户 2026-10-19 的决定 3 接受的范围缩小，S12 是用户在审查后以决定 7 接受的范围缩小，变更检查确认了 S3 的有界形式与 S12 的记录。
  - 模式语言、匹配器、规则对象、规则集与策略、代价选优的实现属于 cas/0.5/F04；提取、精化与内置规则的逐条证明属于 cas/0.5/V05/T01–T03。
  - 证明与功能验收状态只维护在 [0.5 阶段状态](../../progress/projects/cas-0.5.md)。
- 需求依据 / 相关接口 / 既有行为：
  - casxi-cas 的重写引擎契约 `docs/conventions/rewriting.md`，是 cas/0.5/F04/T00 的契约正文。各需求对应的契约章节见 [契约对应](#契约对应)。
  - casxi-cas 功能文档的“Semantics”：`docs/features/symbolic/expressions.md`（局部规范化、结构序与同时替换）与 `docs/features/symbolic/functions.md`（值保留定义域条件、假设的三值回答、分支安全的局部恒等式、主值分支）。
  - 请求上下文 `docs/features/core/context.md`。
  - 现有代码：函数表达式节点 `src/symbolic/functions.rs`（含 `storage_cost`）、构造器 `src/symbolic/functions/builder.rs`、注册表 `src/symbolic/functions/registry.rs`、假设 `src/symbolic/functions/assumptions.rs`。
  - [0.5 阶段计划](../../plans/cas-0.5.md#cas05f04-重写引擎) 对 cas/0.5/F04 的八项任务与 [cas/0.5/V05](../../plans/cas-0.5.md#cas05v05-重写引擎的可靠性与终止) 的要求；[ADR-0010](../decisions/0010-cas-foundations-and-formal-verification.md)。
- 流程依据：[CAS 证明驱动开发规范](../governance/cas-proof-development.md) 与 [CAS 形式化验证契约](../architecture/cas-formal-verification.md)；证明工程与固定工具见 casxi-cas 的 `docs/formal-verification.md`。

## 用户可观察的需求

| 需求 ID | 可观察行为和判断标准 | 正例 / 反例 | 真实执行入口 | 证明义务 / required target | 运行验证 |
| --- | --- | --- | --- | --- | --- |
| RW-R01 | 表达式在符号赋值下解释为有限复数，定义域显式：零的负整数幂、 $\log(0)$、`tan` 在 $\cos = 0$ 处、非实参数的 `asin`/`acos`/`atan` 在定义域外；和、积、幂的定义域是操作数定义域的合取，零因子不消除另一因子的洞； $0^0 = 1$；正有理字面量指数容许零底（ $0^q = 0$），负字面量指数要求底非零；函数值取函数注册表的语义，不使用 Mathlib 在定义域外的约定值。七类不透明节点（代数常数 `Algebraic`、根和形式 `RootLogSum` 与 `RootLogPhase`、`Piecewise`、`Derivative`、`Substitute`、`Undefined`）不在规格的项语言内：每个不透明子项读作一个符号，其名字只取决于子项本身（例如由其规范编码导出），库中符号不可能取，因而读法在每次运行、每个候选中相同：结构相等者读作同一符号，结构不同者读作不同符号，值的快照另要求该符号在子项有定义处取子项的值 | 正例： $0^0 = 1$， $0^{1/2} = 0$；反例： $0 \cdot \log(x)$ 在 $x = 0$ 处无定义， $0^{-1}$ 无定义 | `FunctionExpression` 的项、`domain` 与 `assumptions`（`src/symbolic/functions.rs`、`builder.rs`）；不透明节点对匹配不透明，不在其下重写，通配可以绑定含它们的项 | 规格 `Rewriting.interp`（以 `Functions.semantics` 解释函数调用）、`interp_add_ne_none`、`interp_mul_ne_none`，见证 `zero_mul_log_hole`、`zpow_domain_witness`、`pow_domain_witness`；不透明节点的读法写在“Terms”一节的文档中，是 cas/0.5/V05/T02 精化的义务 | `tests/symbolic/functions.rs` ex3 |
| RW-R02 | 和与积的操作数次序与括号方式不影响解释：交换结合等价的两个项在每个赋值下有相同的值与相同的定义域；操作数列表（构造器一般会展平，但不总是）读作不含多余单位元的右嵌套项（`[a, b]` 读作 $a + b$），本身是和或积的操作数读作嵌套项，其任意置换给出同一解释 | 正例： $1 \cdot (x + y)$ 与 $(x + y) \cdot 1$ 同解释； $x + (y + z)$ 与 $(z + x) + y$ 同解释 | 匹配器的交换结合视图（cas/0.5/F04/T02，待建） | 规格 `Rewriting.ACEq`（等价关系 `ACEq.equivalence`）、`ACEq.interp_eq`、`sumOf`/`prodOf`（见证 `flattened_pair`）、`sumOf_perm`、`prodOf_perm`、`interp_perm` | cas/0.5/F04/T02 的性质测试 |
| RW-R03 | 匹配正确：匹配器返回的每个代换作用于模式后与被匹配项交换结合等价（语法匹配是等价为相等的特例），因而两者在每个赋值下同解释；未绑定的通配符使实例化失败。单通配恰绑定一个子项；序列通配只作和或积的直接操作数，绑定**一个或多个**操作数，读作按存储次序的 `sumOf`/`prodOf`；不支持零操作数通配与默认值通配；模式中 `rootn` 的次数只能是整数字面量 $n \ge 3$（次数 2 读作 `sqrt`，次数 1 被构造器去掉），直到调用节点把次数作为普通参数；每个序列通配在左端只出现一次，同一和或积中可以有多个不同的序列通配；返回的代换是最小的：按通配首次出现的前序排列，只绑定左端通配 | 正例： $u \cdot 1$ 以 $u \mapsto x + y$ 匹配 $1 \cdot (x + y)$，代换 `[u ↦ x + y]` 最小；反例： $u \cdot 1$ 不匹配 $x + y$；另绑定 `v` 的代换不是最小的；`?c*?x` 不匹配 $x$；`??a*?x + ??a*?y -> ??a*(?x+?y)` 不能写成规则，而规格本身接纳重复的通配：`s * u + s * v` 以 $s \mapsto ab$ 匹配 $abx + aby$ | 语法匹配器与交换结合匹配器（cas/0.5/F04/T01–T02，待建） | 规格 `Rewriting.Matches`、`Matches.of_syntactic`、`Matches.acEq`、`Matches.interp_eq`、`Matcher.sound`、`Pattern.wildcards`、`Substitution.Minimal`，见证 `match_witness`、`wildMatcher`、`wildcards_witness`、`repeatedWildcard_match`；通配种类、最小性、字面次数与序列通配只出现一次是 `rewrite-matcher` 精化的义务与前提，精化定理由 cas/0.5/V05/T02 登记 | cas/0.5/F04/T01–T02 的夹具，被匹配项含非扁平的积与有相等操作数的积 |
| RW-R04 | 枚举次序确定：多个匹配的枚举列表只是模式与被匹配项的函数，与地址、子项共享、上下文状态和时钟观察无关；两次成功调用返回相同列表；匹配器把匹配逐个报告给消费者：成功的搜索按枚举次序报告到消费者停止为止（消费者从不停止时报告全部匹配），因而对每个消费者确定，计费失败的搜索报告的是枚举的前缀；被匹配项在存储限额之内时，搜索只在某次计费失败时失败，并以该失败结束（更大的被匹配项在构造序列通配的绑定时还可能报 `ResourceLimit`）；同一输入与限额的两次成功运行给出相同的结果与相同的步值序列 | 正例：同一输入在不同剩余额度下给出相同的匹配列表与运行结果；反例：报告枚举之外的代换的实现没有前缀性；什么都不报告的实现有前缀性、也确定，但不精确；每次调用都失败且什么都不报告的实现有前缀性与精确性，但违反“只在计费失败时失败”；结果依赖已计工作量的实现不确定 | 匹配器的消费者接口（cas/0.5/F04/T01–T02）与策略解释器（cas/0.5/F04/T04、T06） | 规格 `Rewriting.Matcher.enumerate`（纯函数）、`DeterministicEnumeration`、`Matcher.lift_deterministic`、`PrefixEnumeration`、`PrefixEnumeration.lift`、`ExactEnumeration`、`ExactEnumeration.lift`、`ExactEnumeration.deterministic`、`DeterministicRun`、`DeterministicRun.lift`、`DeterministicRun.of_trace`；反例 `foreignMatch_not_prefix`、`silentMatch_not_exact`、`budgetRun_not_deterministic`；调用只在计费失败时失败不由规格陈述，是 `rewrite-matcher` 精化的义务 | cas/0.5/F04/T02 与 T06 的确定性测试 |
| RW-R05 | 规则可靠：守卫是关于绑定项在赋值下的命题，引擎以三值回答判定，`yes`/`no` 可靠、`unknown` 不携带信息；守卫中项的实例按库的有定义性读：指数不是有理字面量的一般幂要求底非零，因而库在零底处的 `no` 判定也可靠；一条规则可靠当且仅当在守卫成立的每个代换与赋值下，左端实例有定义处右端实例有定义且相等（右端可以定义得更宽，因为值另外保留输入的定义域条件）；规则自带的假设快照是守卫的又一合取项，在被匹配值的快照下判定，不并入结果的快照；带快照规则的准入还要求快照可满足，因为不可满足的快照使任何规则可靠；无守卫的 `abs(u) -> u` 与 `sqrt(u^2) -> u` 不可靠 | 正例：`u * 1 -> u`、`u + 0 -> u`、`exp(log(u)) -> u`（守卫 `u != 0`）、`abs(u) -> u`（守卫 $u$ 非负实）可靠；对符号 $x$ 的 `abs(x) -> x` 在快照“ $x$ 非负实”下可靠；反例：无守卫的 `abs(u) -> u` 与 `sqrt(u^2) -> u` 在 $u = -1$ 处违反定义，无快照的 `abs(x) -> x` 在 $x = -1$ 处违反定义；在不可满足的快照下 `abs(x) -> x` 满足 `Rule.Sound` 但不被准入；零底处 `is_nonnegative(a^b)` 按 `interp` 的有定义性成立、按库的读法不成立 | 规则对象（cas/0.5/F04/T03）与规则可靠性测试（cas/0.5/F04/T05） | 规格 `Fields.Tri.Sound`、`Rewriting.Guard`、`Rule.Sound`、`Rule.Closed`（见证 `ruleMulOne_closed`）、`Rule.withScope`、`Rule.withScope_sound`、`Rule.withScope_closed`、`Rule.SoundWithScope`；守卫的库读法 `PowBasesNonzero`、`libraryInterp`（`libraryInterp_extends`、`libraryInterp_eq`）、`guardValue`（`guardValue_eq_valueOf`）；见证 `ruleMulOne_sound`、`ruleAddZero_sound`、`ruleExpLog_sound`（证明不用守卫，`log` 的定义域已排除 $u = 0$）、`ruleAbsNonneg_sound`（用到守卫）、`ruleAbsSelf_withScope_sound`（用到快照）、`ruleAbsSelf_soundWithScope`、`guardValue_zero_base`；反例 `ruleAbsUnguarded_unsound`、`ruleSqrtSq_unsound`、`ruleAbsSelf_unsound`、`withScope_unsatisfiable_sound` | cas/0.5/F04/T05 的随机点数值比较 |
| RW-R06 | 单步重写保持语义：在输入的某个交换结合视图中，把左端匹配到的子项替换为右端实例，若规则可靠且守卫成立，则结果在输入有定义处有定义且相等；替换穿过和、积、整数幂、一般幂的底与指数以及函数参数；左端为和或积时可以匹配被匹配和式的一部分操作数，其余操作数留在结果中 | 正例： $\sin(1 \cdot (x + y))$ 一步得 $\sin(x + y)$ | 规则应用（cas/0.5/F04/T03） | 规格 `Rewriting.Replaces`、`Replaces.extends`、`Step`、`Step.extends`，见证 `step_witness`；精化定理登记在目标 `rewrite-step` | cas/0.5/F04/T03 的用例 |
| RW-R07 | 条件写回：值由项、定义域条件与假设快照组成，条件成立处项有定义；守卫判定为 `yes` 时结果保留输入的条件，为 `unknown` 时把守卫作为条件并入结果，为 `no` 时不应用规则（这是结果状态，不是错误）；构造器建立右端实例与重建祖先时可以再加定义域条件（一般幂在零底处库要求底非零，规格定义 $0^y = 0$），所以步的值可以精化 `ValueStep` 的结果；宽松的 `TraceValid` 接纳任何所加条件，直到 `False` 和与一般幂无关的条件，在 `yes` 与 `unknown` 下都如此；有界形式 `TraceValidBounded` 要求每一步，无论判定为何，其条件在快照、`ValueStep` 结果的条件与该结果的项中一般幂底非零处成立，即所加条件只能是一般幂的非零底，它蕴含 `TraceValid`；构造器把结果的条件判为假时不触发，引擎继续下一个匹配或规则；结果精化输入：条件只增不减，条件成立处项同解释，因而结果的含义包含于输入的含义 | 正例：`abs(x) -> x` 在 $x$ 的符号未知时得到条件 $x$ 非负实的 $x$；一般幂 $x^y$ 的步加上底非零条件 $x \ne 0$ 在界内，而输入在 $x = 0$、 $y = 2$ 处有定义；反例：守卫为 `no` 时没有步；丢掉 `unknown` 写回条件的步无效；在 $\sin(x + y)$ 上加与一般幂无关的条件 $x \ne 0$ 或写入 `False` 的步不在界内（宽松的 `TraceValid` 接纳两者） | 规则对象的守卫求值与写回策略（cas/0.5/F04/T03） | 规格 `Rewriting.Value`、`Value.Wf`、`Value.ofTerm_wf`、`Value.Refines`（自反、传递、保持不变量 `Value.Refines.wf`、`Value.Refines.denote`、加条件即精化 `Value.Refines.of_cond`）、`ValueStep`、`ValueStep.not_no`、`ValueStep.refines`、`ValueStep.defined`、`StepBounded`、`StepBounded.refl`、`TraceValidBounded`、`TraceValidBounded.valid`、`TraceValidBounded.of_valueStep`（证明用 `PowFree`、`Step.powFree`、`powBasesNonzero_of_powFree` 等）；见证 `valueStep_yes_witness`、`valueStep_unknown_witness`、`traceValidBounded_witness`、`traceValidBounded_zero_base`；宽松性见证 `traceValid_added_condition`、`traceValid_false_condition`；反例 `traceValid_dropped_condition`、`not_traceValidBounded_added_condition`、`not_traceValidBounded_false_condition` | cas/0.5/F04/T03 的条件用例，含残余与输入条件矛盾、结果条件判为假的用例 |
| RW-R08 | 策略在预算与存储限额下终止：运行由事件组成，每单位工作（匹配器搜索的每步、守卫判定、构造器建立的实例、存储检查）之前向请求上下文计费（规格陈述每步之前的正计费，其余计费由资源测试与变异负例检查），累计工作量不超过上限；计费失败（取消、超时、额度耗尽，按上下文的优先级）或实现记录的存储（节点、深度、字节，含项、定义域与快照）超过三项存储限额中的任一项时以该错误终止，输入值原样返回，已消耗的额度不退还；运行只改变工作量计数与错误，限额、命令深度与帧不变；成功时记录的每个存储都在限额内，结果是最后一步的值；成功运行的结果在存储限额内，由 `run_fits`、`run_success_value` 与“最后一步之后检查结果”的义务（`Trace.CheckedLast`）给出（`run_result_fits`）；一遍中间步的值不做整体检查，构造器检查它建立的每个节点；策略按结构终止：一遍至多访问输入的节点，每个节点至多触发一次，不进入本遍的替换；每步之前（自开始或上一步以来）至少有一次正计费时步数不超过剩余额度；只计费而没有步的搜索与不应用任何规则的策略都是结果而非错误；规则可靠且轨迹有效时结果精化输入 | 正例：额度 10 内一次计费、一步与一次存储检查成功，计费 1；计费 1 与 2 而无步的搜索成功，计费 3，返回输入；反例：额度 0 时第一次计费以 `ResourceLimit` 终止，返回输入；额度 2 时搜索的第二次计费失败，保留已计的 1；节点限额 4 时记录的 5 个节点超限，以 `ResourceLimit` 终止，已计的 1 单位保留，返回输入；没有计费的两步在额度 0 下也成功，说明步数上界需要正计费的前提；在最后一步之后不检查存储的轨迹在存储限额 0 下也成功，说明“检查结果”的义务不可去 | 策略组合子与轨迹（cas/0.5/F04/T04） | 规格 `Rewriting.Event`、`Trace`、`Trace.charges`、`Trace.values`、`Storage`、`StorageLimits`、`Storage.Fits`、`run`、`runAux_cons_cases`、`run_valid`、`run_work_bounded`、`run_preserves`、`Trace.StepsCharged`、`run_steps_bounded`、`run_fits`、`run_success_charges`（与 `Fields.chargeMany` 一致）、`run_success_value`、`run_failure_keeps_input`（由 `run` 的构造成立，是精化须对实现证明的原子性）、`runAux_failure_value`（失败点的部分结果是输入或已记录的某一步的值）、`run_nil`、`TraceValid`、`TraceValid.of_valueStep`、`TraceValidBounded`、`run_refines`、`Trace.CheckedLast`、`run_result_fits`；见证 `traceValid_witness`、`run_witness_success`、`run_witness_failure`、`run_witness_check_failure`、`run_witness_search_only`、`run_witness_search_failure`、`stepsCharged_witness`、`checkedLast_witness`；精化定理登记在目标 `rewrite-strategy` | cas/0.5/F04/T07 的资源、取消与终止边界；扩张规则在 `TopDown` 下一遍内结束 |
| RW-R09 | 代价选优：在有限候选中按代价选取最小者，相同代价取先到者；选取的是候选之一；没有候选时无选择；候选全部精化输入时选中者也精化输入，因而选优只在已证明可靠的候选之间进行 | 正例：候选 $x + 0$ 与 $x$ 中选 $x$；相同代价的 $x$、 $y$ 中选 $x$ | 代价度量与候选选优（cas/0.5/F04/T06） | 规格 `Rewriting.select`、`select_mem`、`select_le`、`select_eq_none_iff`、`select_refines`，见证 `select_witness` | cas/0.5/F04/T06 的确定性测试 |
| RW-R10 | 内置规则逐条可靠：进入默认规则集的每条规则都有 `Rule.Sound` 的证明；无法证明的规则不进入默认集 | 正例：上表的见证规则；反例：无守卫的 `sqrt(u^2) -> u` 被拒绝 | 默认规则集的准入检查（cas/0.5/V05/T03） | 规格给出可靠性的命题形式 `Rule.Sound`（带快照的规则为 `Rule.SoundWithScope`：`Rule.withScope` 的 `Rule.Sound`，且快照可满足）；逐条证明属于 cas/0.5/V05/T03 | cas/0.5/F04/T05 对全部内置规则运行 |
| RW-R11 | 右端实例、余项与重建的祖先经构造器规范化后，在结果条件成立处与规格的项同解释；构造器加入的定义域只在一般幂零底处窄于规格的有定义性，因此一步的条件在快照、规格步的条件与其项中一般幂底非零处成立（有界形式）；守卫按库的有定义性读，未知判定写回的残余在快照与输入条件成立处与守卫等价 | 正例： $x + 0$ 经构造器仍为 $x$；一般幂 $x^y$ 的步加上底非零条件 $x \ne 0$ 在界内（`traceValidBounded_zero_base`）；反例：在 $\sin(x + y)$ 上加与一般幂无关的条件 $x \ne 0$（`sinNarrowed`，`not_traceValidBounded_added_condition`）或写入 `False`（`not_traceValidBounded_false_condition`）的步不在界内；变异负例“一步加入构造器定义域以外的条件，或写入 false” | `src/symbolic/functions/builder.rs` | 本规格不建模构造器规范化；`TraceValidBounded` 以 `Value.Refines` 与 `StepBounded` 接纳构造器的结果，`guardValue` 给出守卫的库读法；该精化关系由 cas/0.5/V05/T02 随本组件证明，或在 cas/0.5/V05/T03 登记为未闭合依赖 | 既有 `tests/symbolic/functions.rs` 的规范化用例 |

活性要求以 RW-R08 的“预算下步数有界”陈述；时间上界不在证明范围内。性能要求不适用。

## 契约对应

casxi-cas 的 `docs/conventions/rewriting.md` 是上述需求的英文契约正文，按需求列出对应章节如下（“§”后为契约中的英文标题）。契约另有 Specification correspondence 一节，逐条列出契约条款对应的 Lean 定义与定理名、精化须陈述的读法，以及规格未覆盖的条款；Current deviations 一节列出现有代码尚未遵守的条款。

| 需求 ID | 契约章节 | 说明 |
| --- | --- | --- |
| RW-R01 | §Subjects（节点到 `Expr` 的对照表）、§Opaque subterms、§Normal forms、§Storage | 被匹配项都是构造器规范形；七类不透明节点（`Algebraic`、`RootLogSum`、`RootLogPhase`、`Piecewise`、`Derivative`、`Substitute`、`Undefined`）读作名字只取决于子项本身、库中符号不可能取的符号，快照约束每个不透明子项（不只值中的）的取值，结构相等对不透明节点按库的节点相等整体比较并计费；规范形一般是扁平且操作数互异的，但构造器把积中收集的底取幂后不再收集，可能留下嵌套的积或相等的操作数（列为当前偏差）；匹配的可靠性不依赖这些性质，完备性只依赖扁平与互异；值到规格 `Value` 的读法 |
| RW-R02 | §Matching、§Wildcards and substitutions | 只模交换结合；序列通配的绑定读作所选操作数按存储次序的 `sumOf`/`prodOf` |
| RW-R03 | §Patterns、§Wildcards and substitutions、§Matching、§Scope、§Construction checks（检查 3、4） | 模式语法（字面量、两类通配、三种幂、调用与字面次数的根，`rootn` 的次数至少为 3）；单通配绑定恰一个子项，序列通配绑定至少一个操作数、在左端只出现一次（范围变更 S12）；非线性通配按结构相等；代换按通配编号排列且只绑定左端通配；根为和或积时隐式余项；不支持零操作数与默认值通配、头部通配、`rootn` 次数通配；左端须为规范形的形状（检查 4） |
| RW-R04 | §Enumeration order、§Determinism | 选择点按左端前序展开、递增尝试；操作数指派按存储下标递增，序列通配取剩余操作数的非空子集，先按大小再按字典序；枚举只依赖模式与被匹配项；成功的搜索按枚举报告到消费者停止为止，计费失败的搜索报告的是枚举的前缀，计费只依赖模式、被匹配项与停止位置；被匹配项在存储限额之内时，搜索只在某次计费失败时失败，额度足够且未取消、未超时则成功（更大的被匹配项在构造序列通配的绑定时还可能报 `ResourceLimit`）；不用 `Arc::ptr_eq` |
| RW-R05 | §Guards and decisions（§Guard language、§Decisions、§Rule snapshots）、§Rules（§Construction checks 的检查 3 与 5、§Soundness、§Built-in rules and admission） | 守卫语言及各形式的命题含义，守卫项的实例按库的有定义性读（一般幂要求底非零）；由构造器在主体快照下判定，`true`/`false`/其余条件对应 yes/no/unknown，Kleene 联结，yes 与 no 都可靠，未知判定的残余在快照与输入条件成立处与守卫等价；规则快照作为守卫合取项，不并入结果快照，须可满足（检查 5，`ContradictoryAssumptions`），带快照规则的准入为 `Rule.SoundWithScope`；`Rule.Sound` 与封闭性 `Rule.Closed`（检查 3）；恒等式清单条目成为可靠规则的条件是充分条件，不是必要条件 |
| RW-R06 | §Steps and write-back、§Passes | 右端实例由构造器建立，带余项时重建该和或积，祖先自底向上重建；与原节点结构相等的替换不算触发 |
| RW-R07 | §Steps and write-back、§Decisions | `ProvedOnly`（默认，只接受 yes）与 `AddConditions`（接受 yes 与 unknown）；unknown 写回残余条件；no 不应用，属于结果状态；结果条件是输入条件、残余、右端定义域与重建节点定义域的合取，快照不变；所加条件只有一般幂的非零底（`StepBounded`）；构造器把结果条件判为假时不触发，继续下一个匹配或规则，不是错误 |
| RW-R08 | §Rule sets and strategies（§Passes、§Statuses、§Termination）、§Traces and replay、§Accounting, limits and failure | 策略为数据（`Once`、`TopDown`、`BottomUp`、`Sequence`、`FirstOf`、`Repeat`、`Fixpoint`）；`TopDown` 在输入的每个节点至多触发一次、不进入本遍的替换，一遍至多访问输入的节点，待重建的祖先不超过输入的深度，所以策略按结构终止；四种状态 `NoMatch`、`Applied`、`NormalForm`、`StepCap`；`Repeat` 上限是状态，请求限额是错误；每单位工作前至少计费一次；构造器检查每个节点，每遍结束与最终结果检查整体存储，一遍中间步的值不整体检查；构造器错误结束运行，失败不返回部分结果、状态或轨迹，已计工作量保留；无原生递归；不新增 `Limits` 字段；轨迹条目与重放 |
| RW-R09 | §Cost and selection | 代价度量为数据，返回 `u64` 并计费；候选只来自已准入规则，按生成次序、输入在先；平局取先到者 |
| RW-R10 | §Built-in rules and admission、§Soundness-testing obligations | 内置规则为按标识符 `match` 构造的静态表，引用恒等式清单条目；准入标记只由加入证明的变更设置；默认规则集与候选生成只用已准入规则；可靠性测试对全部内置规则运行 |
| RW-R11 | §Steps and write-back（步骤之后一段）、§Specification correspondence（精化须陈述的读法与未覆盖条款“The builder”） | 构造器规范化仍是未闭合依赖；一般幂在零底处库的定义域窄于规格，使步可能增加条件（规格变更 S3），且只能增加这一条件（有界形式）；守卫按库的有定义性读，残余与守卫等价 |

§Construction checks 的检查 3（封闭性，`Rule.Closed`）与检查 5（快照可满足）对应 RW-R05，检查 4（左端为规范形的形状）对应 RW-R03，检查 1、2 只约束实现。契约中没有对应需求的部分是 §Placement、§Representation 与 §Extractability；它们约束 cas/0.5/F04 的实现，不进入本提案的义务。

## 版本 2 的差异

版本 2 与重写引擎契约一起提出。下表列出相对版本 1 的全部变化，按规范做语义审查；类别中“语义变更”表示定义或陈述改变含义（“语义变更（精化的读法）”表示 Lean 定义不变，而精化对库的读法改变），“范围变更”表示删除义务、缩小输入域或新增前提（须另行独立评审），“纯增加”表示只增加定义或定理，“文档”表示只改文档字符串。编号 S1–S11 与变更清单 `F04-spec-changes.md` 一致；S12 与标有“审查后”的行是第一次审查之后的修订，见 [第一次审查与修订](#第一次审查与修订)；标有“变更检查后”的行是变更检查之后的修订，见 [变更检查与修订](#变更检查与修订)。

| 项 | 版本 1 | 版本 2 | 理由 | 类别 |
| --- | --- | --- | --- | --- |
| S1 存储的度量（RW-R08） | `runAux`、`run` 取节点限额 `maxNodes : ℕ`，每步检查 `next.term.nodes ≤ maxNodes`；文档称库的检查“至少在规格的检查失败处失败”，包含关系在精化中陈述 | 新增 `Storage`（节点、深度、字节）、`StorageLimits`（`max_nodes`、`max_symbolic_depth` 与 128 中的较小者、`max_symbolic_bytes`）、`Storage.Fits` 及其可判定实例；`runAux`、`run` 取 `StorageLimits`，只比较轨迹中 `check` 事件记录的存储，超限为 `resourceLimit`；删除包含关系的说法，改为精化义务：记录的每个存储是库对该处所检查的值或节点的度量，每遍结束的值与最后一步之后的结果都被检查 | `Expr.nodes` 把 $n$ 个操作数的和计为 $n - 1$ 个二元节点，并把 `rootn` 的次数计为节点；库每个和只计 1 个节点、次数不计节点，另计定义域与快照。反例：五个符号的和、定义域 `true`、空快照，库 6 + 1 + 1 = 8 个节点（项 6、定义域 1、快照 `Assumptions::storage_cost` 即 `masks.len() + 1` = 1），规格 9 个；`max_nodes = 8` 时库成功而规格的 `run` 失败，所以包含关系不成立（第一次审查指出原先“四个符号、库 6 个节点”的算法漏计了快照：四个符号时库与规格都是 7），`run_nodes_bounded` 与原子性不能转移到库。改为按扁平列表计数要改 `Expr`、`ACEq`、`Replaces` 与“注册表的项”一节，所以改为记录度量 | 语义变更 |
| S1 节点定理 | `runAux_nodes`、`run_nodes_bounded`：输入项的节点在限额内时，成功运行的结果项的节点在限额内 | 删除；由 `runAux_fits`、`run_fits` 取代：成功运行记录的每个存储都在限额内。结果的存储由“最后一步之后检查结果”的精化义务、`run_fits` 与 `run_success_value` 共同给出，审查后该义务写成 `Trace.CheckedLast` 与 `run_result_fits`（见“S1 结果的检查”）。版本 1 的 `runAux` 每步检查结果项；版本 2 中一遍中间步的值不再做整体检查，构造器检查它建立的每个节点 | 规格不再计算值的存储；版本 1 的度量既不是库的度量，也与之没有序关系（`zpow` 的计数方向相反），所以版本 1 的定理本来就不能转移到库 | 范围变更（删除义务；第一次审查确认合理；`formal impact` 会把删除的定理报告为丢失） |
| S1 节点见证 | `run_witness_nodeLimit`：节点限额 1 时一步的结果超限 | 删除；由 `run_witness_check_failure` 取代：节点限额 4 时记录的 5 个节点超限，以 `resourceLimit` 失败，保留已计的 1 单位，返回输入 | 同上 | 范围变更（随节点定理删除） |
| S1 `Expr.nodes` | 文档称“节点限额所约束的项的规模” | 定义不变；文档改为“二元和积下的项的规模，用作选优见证的代价，不是库的节点数” | 同上；`select_witness` 仍以它为代价 | 文档 |
| S1 结果的检查（RW-R08，审查后） | 无 | 新增 `Trace.CheckedLast μ v t`（最后一步之后，轨迹检查 `μ` 给出的结果的存储；没有步时结果是输入）与 `run_result_fits`（成功运行且满足 `Trace.CheckedLast` 时，结果的存储在限额内）；见证 `checkedLast_witness`：`sinTrace` 满足，只在最后一步之前检查与从不检查的轨迹不满足，没有检查时运行在存储限额 0 下也成功 | 审查 F04-A5：“最后一步之后检查结果”原来只是文字义务，没有它时运行在限额 0 下也成功；写成 Lean 陈述后，RW-R08 的可观察标准“成功运行的结果在存储限额内”由 `run_fits`、`run_success_value` 与该义务给出 | 纯增加 |
| S2 轨迹（RW-R08） | `Trace := List (ℕ × Observations × Value)`：每个条目是一次计费加一步 | `Event` 有三种：`charge amount o`（一次计费）、`check size`（存储检查，值不变）、`step next`（一次触发）；`Trace := List Event`；新增 `Trace.charges`（按序的计费）、`Trace.values`（按序的步值） | 版本 1 无法表达：搜索无果时的计费与预算失败、计费而不重写的匹配尝试、由多次计费组成的一步（匹配器、守卫判定、构造器）、步之间的存储检查 | 语义变更 |
| S2 `runAux`、`run` | 每个条目先计费，再检查结果项的节点，再前进 | 逐个事件：计费失败按 `charge` 的优先级报告；记录的存储超限为 `resourceLimit`；步替换当前值；`run` 的形状不变（失败时返回输入） | 同上 | 语义变更 |
| S2 `runAux_cons_cases` | 一个条目的三种结果 | 一个事件的五种结果：计费失败、计费成功、存储在限额内、存储超限、步 | 同上 | 语义变更（同名重述） |
| S2 上下文性质 | `runAux_valid`、`runAux_limits`、`runAux_preserves`、`runAux_work_bounded`、`run_valid`、`run_preserves`、`run_work_bounded`、`run_failure_keeps_input`、`run_nil` | 陈述不变，只把 `m : ℕ` 换成 `l : StorageLimits`、条目换成事件；`run_nil` 的文档改为“不做工作也不应用规则” | 类型改变 | 语义变更（同名重述，内容不减） |
| S2 失败时的值 | `runAux_failure_value`：失败时的值是输入或轨迹中记录的值 | 失败时的值是输入或 `Trace.values t` 中的某一步的值 | 只有步改变值 | 语义变更（同名重述，内容不减） |
| S2 步数上界 | `runAux_steps_bounded`、`run_steps_bounded`：前提“每个条目计费至少 1”，结论 `s.work + t.length ≤ maxWork` | 新增谓词 `Trace.StepsChargedFrom`、`Trace.StepsCharged`（每一步之前，自开始或上一步以来至少有一次正计费）；前提换为 `Trace.StepsCharged t`，结论换为 `s.work + (Trace.values t).length ≤ maxWork`；见证 `stepsCharged_witness` 含正例、两个反例，以及没有计费的两步在额度 0 下成功（说明前提不可去） | 一步可由多次计费组成，计费也可以不跟着步；把版本 1 的条目 $(a, o, v)$ 写成事件 `charge a o`、`step v`，版本 1 的前提蕴含 `StepsCharged`，版本 1 运行成功蕴含该轨迹运行成功，故版本 1 的结论是版本 2 的特例，没有减弱 | 语义变更（同名重述） |
| S2 计费 | `runAux_success_chargeMany`、`run_success_charges`：成功时上下文等于 `chargeMany` 作用于全部条目的计费 | 成功时上下文等于 `chargeMany s (Trace.charges t)` | 类型改变 | 语义变更（同名重述，内容不减） |
| S2 成功时的值 | 无 | 新增 `runAux_success_value`、`run_success_value`：成功运行返回最后一步的值，没有步时返回输入 | 把存储义务与确定性联系到结果 | 纯增加 |
| S2 见证 | `traceValid_witness`、`run_witness_success`、`run_witness_failure` 用一个条目的轨迹 | 改用事件轨迹 `sinTrace`（计费 1、步、存储检查）；新增 `run_witness_search_only`（只有计费的搜索成功、计费 3、返回输入）与 `run_witness_search_failure`（额度 2 时第二次计费失败，保留已计的 1，返回输入）；变更清单的“额度 0 时单次计费失败”已由 `run_witness_failure` 覆盖 | 同上 | 语义变更（同名重述）与纯增加 |
| S3 步可以加条件（RW-R07、RW-R11） | `TraceValid` 要求每个条目恰是某条规则在可靠判定下的 `ValueStep` | 计费与存储检查不受约束；步事件 `step next` 要求存在 `next₀` 使 `ValueStep R σ t v next₀` 且 `next₀.Refines next`；`runAux_refines`、`run_refines` 陈述不变（前提变弱，定理变强）；新增 `TraceValid.of_valueStep`（恰为 `ValueStep` 结果的步有效）、`Value.Refines.of_cond`（同项同快照、条件更强即精化）、`ValueStep.defined`（`ValueStep` 结果的条件蕴含其项有定义，合取有定义性不改变条件）、见证 `traceValid_added_condition`（审查后改称宽松性见证：它加的 $x \ne 0$ 与一般幂无关，不是构造器在零底处的收窄）与反例 `traceValid_dropped_condition`（丢掉 `unknown` 写回条件的步无效） | 库的结果条件是输入条件、残余、右端实例的定义域与重建祖先的定义域的合取。在 `Rule.Sound` 与 `Value.Wf` 下，这些定义域在规格的项有定义处成立（`ValueStep.defined`），只有一般幂例外：指数不是有理字面量时库要求底非零，规格定义 $0^y = 0$（新发现 G17，调查 G16 的“等价”只在此之外成立）。此外 `Value.Refines` 允许步值的项与规格的项不同而在条件成立处同解释，`TraceValid` 因此也接纳构造器对右端与祖先的规范化（RW-R11） | 语义变更；范围变更（实现须产生的轨迹集合变大：在 `yes` 与 `unknown` 下一步都可以加任意条件，直到 `false`，保持可靠性但不保持有定义性；第一次审查确认了这一点，由下面的有界形式约束），须独立评审 |
| S3 有界形式（RW-R07、RW-R11，审查后） | 无 | 新增 `StepBounded next₀ next`（在 `next₀` 的快照与条件成立、且其项中指数不是有理字面量的一般幂底非零处，`next.cond` 成立）与 `TraceValidBounded`（同 `TraceValid`，另对每一步施加该界，不论判定为 `yes` 还是 `unknown`）；`StepBounded.refl`、`TraceValidBounded.valid`（有界形式蕴含 `TraceValid`）、`TraceValidBounded.of_valueStep`；证明用 `PowFree`、`PowFreeArgs`、`powFreeArgs_append`、`ACEq.powFree_iff`、`Replaces.powFree`、`Step.powFree`、`powBasesNonzero_of_powFree`、`powBasesNonzeroArgs_of_powFreeArgs`；见证 `traceValidBounded_witness`、`traceValidBounded_zero_base`（一般幂零底处加底非零条件的正例）、`traceValid_false_condition`（宽松形式在 `yes` 与 `unknown` 下都接纳条件为 `False` 的步，运行结果处处无值，而输入处处有值）、`not_traceValidBounded_false_condition`（对任意代换、判定与 `next₀` 都拒绝该步）、`not_traceValidBounded_added_condition`（拒绝 `sinNarrowed`）；`TraceValid` 的定义不变，仍是 `runAux_refines`、`run_refines` 的前提 | 审查 F04-A1、B-1、B-6：宽松的 `TraceValid` 可由退化的选择满足；构造器只在一般幂零底处窄于规格（S3 的理由），所以理由只支持这一种条件。技术裁决 Q2：保留宽松形式作为语义保持定理的前提，另加纯增加的界；严格的 `TraceValid` 会把库的有定义性与项的规范化放进可靠性的前提，被否决 | 纯增加 |
| S3 守卫的库读法（RW-R05、RW-R11，审查后） | 守卫是任意命题；见证守卫 `nonzeroGuard`、`nonnegRealGuard` 以 `interp` 读绑定 | 新增 `PowBasesNonzero`、`PowBasesNonzeroArgs`（项中指数不是有理字面量的一般幂底非零）、`libraryInterp`（库的有定义性：另在这样的一般幂零底处无定义）、`guardValue`（守卫项的实例按库的有定义性求值）；定理 `libraryInterp_extends`（库的读法更窄）、`libraryInterp_eq`、`guardValue_eq_valueOf`；见证 `guardValue_zero_base`（零底处 `a ^ b` 的实例按 `interp` 为 0、按库无值，库的 `no` 判定可靠）；`valueOf`、`nonzeroGuard`、`nonnegRealGuard` 不变；契约与 `Guard` 的文档改为按 `libraryInterp` 而不是 `interp` 读库的守卫形式 | 审查（复核者）：守卫若按 `interp` 的有定义性读，零底处新建的一般幂上的守卫成立，带构造器 `Nonzero(base)` 的残余既不能等于该守卫，也不能满足界；按库的读法，界可由库满足，残余与守卫等价，`no` 判定也可靠（F04-A7） | 纯增加（Lean）；语义变更（精化的读法：库的守卫形式改按库的有定义性读，零底处 `is_nonnegative(?a^?b)` 一类形式的真假与哪些 `no` 判定可靠随之改变；Lean 定义不变） |
| S3 文档（审查后） | `TraceValid` 的文档说步“可能加条件，例如一般幂零底” | 写明例外只在一般幂零底处，并说明本定义宽松，由 `TraceValidBounded` 约束；`sinNarrowed`、`traceValid_added_condition` 的陈述不变，文档改为宽松性见证 | 审查 F04-A1：原文是开放式的，而本提案说“只在” | 文档 |
| S4 不透明节点（RW-R01） | “Terms”一节列出 `piecewise`、`undefined`、`derivative`、`substitute`，不给含义；提案说精化把它们读作不透明叶子，而 `Expr` 没有这样的构造子 | 补上代数常数与两种根和形式，共七类；写明读法：每个结构不同的不透明子项读作库中符号不可能取的名字的 `sym`，结构相等者读作同一符号，值的快照另要求该符号在子项有定义处取子项的值；它是叶子，匹配不进入，`Replaces` 不在其内部重写；没有定义改变 | `Kind::Algebraic`、`RootLogSum`、`RootLogPhase` 既不是项，也不在不透明清单中；用新构造子表示要改 `Expr`，而“注册表的项”一节依赖 `Expr` | 文档（扩大精化覆盖的库项） |
| S4 读法跨运行一致（RW-R01，审查后） | 版本 2 原文：每个结构不同的不透明子项“在一次运行中”读作一个符号 | 符号的名字只取决于子项本身（例如由其规范编码导出），读法在每次运行、每个候选中相同；只改文档 | 审查 F04-A9：`select_refines` 对来自不同运行的候选用同一个输入值，`Value.Refines` 要求快照相同；构造器在运行中也会新建不透明子项 | 语义变更（精化的读法：由每次运行的读法改为全局读法；Lean 定义不变，只改文档） |
| 项的文档（RW-R02，审查后） | 库把和与积存为扁平的操作数列表 | 改为构造器一般会展平，但不总是；本身是和或积的操作数读作嵌套项 | 审查 F04-A2：构造器把积中收集的底取幂后不再规范化，`√(ab)·√(ab)·c` 存为 `(ab)·c`，`√x·√x·x` 存为 `x·x` | 文档（扩大精化覆盖的库项：非扁平的操作数列表读作嵌套项；Lean 定义不变） |
| S5 规则快照（RW-R05） | `Rule` 没有快照；`Value.Refines` 要求快照不变，规则的事实不能进入结果快照 | 新增 `Rule.withScope R scope`（守卫与快照的合取）、`Rule.withScope_sound`、`Rule.withScope_closed`；见证：对符号 $x$ 的 `abs(x) -> x`（`ruleAbsSelf`）不可靠（`ruleAbsSelf_unsound`），在快照“ $x$ 非负实”（`nonnegX`）下可靠（`ruleAbsSelf_withScope_sound`） | 契约把规则快照读作在主体快照下判定的守卫合取项，不并入结果快照 | 纯增加 |
| S5 带快照规则的准入（RW-R05、RW-R10，审查后） | 无 | 新增 `Rule.SoundWithScope R scope`（快照下可靠，且有赋值满足快照）；见证 `ruleAbsSelf_soundWithScope`（`x = 0` 满足快照“ $x$ 非负实”）、`withScope_unsatisfiable_sound`（不可满足的快照使不可靠的 `abs(x) -> x` 可靠，但不满足 `Rule.SoundWithScope`） | 审查 B-11：不可满足的规则快照使任何规则可靠；`AddConditions` 下这样的合取项还可写回为空条件，而有界形式不排除它，因为此时 `next₀.cond` 为假。契约在构造时拒绝不可满足的快照（`ContradictoryAssumptions`）。这一纯增加超出了审查对规格的要求；变更检查裁定保留：它是裁决 B-11 所要求的准入陈述的 Lean 形式，契约引用它，两个见证都不空 | 纯增加 |
| S6 运行的确定性（RW-R04） | 只有匹配器的 `DeterministicEnumeration` | 新增 `DeterministicRun`：对取存储限额与上下文、返回（失败、状态、值、步值序列）的实现，两次成功运行的值与步值序列相同，与限额、状态和观察无关；`DeterministicRun.lift`（不计费的实现）、`DeterministicRun.of_trace`（步值不依赖观察的轨迹，经参考 `run` 是确定的）；反例 `budgetRun_not_deterministic` | 计划 cas/0.5/F04/T06 要求“相同输入与限额给出相同结果”，契约 §Determinism 要求每个预算下的成功运行给出相同结果 | 纯增加（`rewrite-strategy` 精化的新义务） |
| S7 枚举的前缀性（RW-R04） | `Matcher.enumerate` 只给完整列表 | 新增消费者类型 `Consumer`（已报告的匹配 → 是否继续）、`PrefixEnumeration M impl`（无论消费者、状态与观察，报告的匹配是 `M.enumerate p e` 的前缀）、`reportTo`（逐个报告直到消费者停止）、`PrefixEnumeration.lift`（不计费的实现按消费者报告时有前缀性，消费者从不停止时报告完整枚举）；反例 `foreignMatch_not_prefix` | 契约 §Enumeration order 规定消费者停止前报告的是枚举的前缀 | 纯增加 |
| S7 枚举的精确性（RW-R04，审查后） | `PrefixEnumeration` 的文档暗示报告到消费者停止为止 | 新增 `ExactEnumeration M impl`（成功的调用报告 `reportTo k [] (M.enumerate p e)`）、`ExactEnumeration.lift`、`ExactEnumeration.deterministic`（精确的实现对每个消费者 `k` 满足 `DeterministicEnumeration (impl k)`）；反例 `silentMatch_not_exact`（什么都不报告的实现有前缀性、也确定，但不精确）；`PrefixEnumeration` 的定义不变，文档改为只承诺前缀，成功与失败都适用 | 审查 F04-A4、B-2（次要）：前缀性可由什么都不报告的匹配器满足。裁决给出两种做法，采用第一种，即纯增加精确形式，而不是只在未覆盖条款中列出“报告到消费者停止为止” | 纯增加 |
| `ExactEnumeration` 的文档（RW-R04，变更检查后） | 两个谓词“一起陈述匹配器报告什么” | 写明两者只陈述一次调用报告什么，不陈述何时可以失败；调用只在上下文的某次计费失败时失败、并以该失败结束，是匹配器精化的义务，列入契约的未覆盖条款 | 变更检查 A-2、F04-CB-1：每次调用都失败且什么都不报告的匹配器满足 `PrefixEnumeration`、`ExactEnumeration` 与对每个消费者的确定性；原文邀请把两者读作匹配器的全部义务 | 文档 |
| S8 代换的最小性（RW-R03） | 提案把最小性留给匹配器的精化，规格无定义 | 新增 `Pattern.occurrences`、`Pattern.occurrencesArgs`（前序的通配出现）、`Pattern.wildcards`（按首次出现去重）、`Substitution.Minimal`（代换的名字序列恰为 `Pattern.wildcards`）；见证 `wildcards_witness` 含正例与反例 | 让精化可以陈述最小性；`Matches` 仍接受多余绑定 | 纯增加 |
| S9 不支持零操作数与默认值通配（RW-R03） | `Pattern` 的文档只说通配作为和或积的操作数可以绑定多个操作数的和或积 | Lean 不变；文档写明序列通配绑定一个或多个操作数，读作非空列表的 `sumOf`/`prodOf`，没有零操作数与默认值通配，`ACEq` 没有单位律；以后需要时给 `ACEq` 加单位律（可靠），作为语义变更 | 用户决定 3；相对计划 cas/0.5/F04/T02 的“序列通配”与研究 B10（零个或多个操作数、单位绑定、默认值）是范围缩小，相对 Lean 不是（Lean 从未有这一功能） | 范围变更；第一次审查已确认：`ACEq` 保持头部构造子、没有单位律，`?c*?x` 从不匹配 $x$，序列读作一个或多个操作数仍成立；理由成立 |
| S10 `rootn` 次数只能是字面量（RW-R03） | `Pattern.app` 接受任意参数模式，`app rootn [p, wild "n"]` 是合法模式 | Lean 不变；文档与本提案写明匹配器的精化只覆盖次数参数为整数字面量 `const n`、 $n \ge 3$ 的模式（精化的前提；次数 2 读作 `sqrt`，次数 1 被构造器去掉；审查 B-12 后由“正整数字面量”改为此措辞），直到调用节点把次数作为参数（cas/0.5/F02/T03） | 用户决定 3；库的调用节点把次数放在头部 | 范围变更（精化新增前提）；第一次审查已确认：规格的模式接纳次数通配，所以这只是精化的前提，理由成立，只需改措辞 |
| S12 序列通配在左端只出现一次（RW-R03，审查后） | `Matches` 接纳重复的通配；契约要求每个序列通配在左端只出现一次，提案只在设计决定表中记录 | Lean 不变；`Pattern` 的文档写明每个序列通配在库的左端只出现一次（同一和或积中可以有多个不同的序列通配），这是匹配器精化的前提；新增见证 `repeatedWildcard_match`：`s * u + s * v` 以 `s ↦ a * b` 匹配 $abx + aby$ 的读法，规格本身接纳重复通配，以后放开是纯扩展 | 用户决定 7（审查 B-4、技术裁决 Q3a 与对用户的提问）。匹配重复的序列通配要比较按存储次序建立的绑定，这是不完备的，还要先在操作数子集上搜索。失去的是共享系数含多个因子的公因子规则，例如 `??a*?x + ??a*?y -> ??a*(?x+?y)`。相对研究 B10 的匹配语义（重复通配按结构相等匹配）是范围缩小，相对 Lean 不是 | 范围变更（精化新增前提），须审查确认 |
| 删除 `calm`（审查后） | 版本 2 原有 `Rewriting.calm`，与 `Context.calm` 重复 | 删除；所有引用解析为 `Context.calm`，两者 rfl 相等，见证含义不变 | 审查 F04-A12、B-7：同时打开两个命名空间时 `calm` 有歧义 | 定义删除（未登记，不改变任何定理） |
| 计费、存储与失败的文档（RW-R08，审查后） | — | 轨迹一节写明规格只约束每步之前的计费（`Trace.StepsCharged`），一遍中间步的值不做整体检查；`run` 的文档写明构造器的错误不是轨迹事件，以它失败时保持输入、相同输入与限额给出相同错误，都是精化的义务 | 审查 F04-A8、F04-A5、B-10 | 文档 |
| S11 不变部分 | — | “注册表的项”一节及其 11 个定理、`select` 及其定理、`Expr`、`interp`、`ACEq`、`Pattern`、`instantiate`、`Matches`、`Matcher`、`Rule`、`Rule.Sound`、`Rule.Closed`、`Replaces`、`Step`、`Value`、`Value.Refines`、`ValueStep` 的定义都不变；`ValueStep.unknown` 仍写回 `R.guard σ`，规则快照现在是守卫的一部分；审查后的修订也不改变这些定义，`TraceValid`、`PrefixEnumeration`、`valueOf`、`nonzeroGuard`、`nonnegRealGuard` 的定义同样不变，注册表的项一节与 815b6d5 逐字节相同 | — | 无 |
| 模块文档 | “每步之前向请求上下文计费”；需求依据只列功能文档与提案 | “每单位工作之前计费”；列出枚举前缀、快照、存储检查、确定性与无果搜索；需求依据加入契约 `docs/conventions/rewriting.md`；说明构造器规范化经 `Value.Refines` 进入运行；审查后加入枚举的精确性、守卫的库读法与所加条件的界 | 同上 | 文档 |

版本 2 删除定理 3 个（`runAux_nodes`、`run_nodes_bounded`、`run_witness_nodeLimit`），新增 49 个，同名重述 20 个，定理总数由 80 增至 126。其中审查后的修订新增 26 个，没有删除，也没有同名重述；变更检查后的修订只改 `ExactEnumeration` 的文档字符串；另有两条 `private theorem`（`sinValue_cond`、`sinValue_bounded_cond`）只是见证的辅助引理，按 CAS-ENC-001 的先例不登记。

- 审查前新增的 23 个：`PrefixEnumeration.lift`、`Rule.withScope_sound`、`Rule.withScope_closed`、`Value.Refines.of_cond`、`ValueStep.defined`、`runAux_fits`、`runAux_success_value`、`run_fits`、`run_success_value`、`TraceValid.of_valueStep`、`DeterministicRun.lift`、`DeterministicRun.of_trace`、`ruleAbsSelf_unsound`、`ruleAbsSelf_withScope_sound`、`wildcards_witness`、`foreignMatch_not_prefix`、`traceValid_added_condition`、`traceValid_dropped_condition`、`run_witness_check_failure`、`run_witness_search_only`、`run_witness_search_failure`、`stepsCharged_witness`、`budgetRun_not_deterministic`。
- 审查后新增的 26 个（按源码次序）：`ExactEnumeration.lift`、`ExactEnumeration.deterministic`、`libraryInterp_extends`、`libraryInterp_eq`、`guardValue_eq_valueOf`、`powFreeArgs_append`、`ACEq.powFree_iff`、`Replaces.powFree`、`Step.powFree`、`powBasesNonzero_of_powFree`、`powBasesNonzeroArgs_of_powFreeArgs`、`run_result_fits`、`StepBounded.refl`、`TraceValidBounded.valid`、`TraceValidBounded.of_valueStep`、`ruleAbsSelf_soundWithScope`、`withScope_unsatisfiable_sound`、`repeatedWildcard_match`、`silentMatch_not_exact`、`traceValidBounded_witness`、`traceValid_false_condition`、`not_traceValidBounded_false_condition`、`not_traceValidBounded_added_condition`、`traceValidBounded_zero_base`、`guardValue_zero_base`、`checkedLast_witness`。
- 同名重述的 20 个：`runAux_cons_cases`、`runAux_valid`、`runAux_limits`、`runAux_preserves`、`runAux_failure_value`、`runAux_work_bounded`、`runAux_steps_bounded`、`runAux_success_chargeMany`、`runAux_refines`、`run_failure_keeps_input`、`run_nil`、`run_valid`、`run_preserves`、`run_work_bounded`、`run_steps_bounded`、`run_success_charges`、`run_refines`、`traceValid_witness`、`run_witness_success`、`run_witness_failure`。
- 新增定义：`Storage`、`StorageLimits`、`Storage.Fits`、`Event`、`Trace.charges`、`Trace.values`、`Trace.StepsChargedFrom`、`Trace.StepsCharged`、`TraceValid` 的新形式、`Rule.withScope`、`DeterministicRun`、`Consumer`、`PrefixEnumeration`、`reportTo`、`Pattern.occurrences`、`Pattern.occurrencesArgs`、`Pattern.wildcards`、`Substitution.Minimal`，以及见证用的 `ruleAbsSelf`、`nonnegX`、`sinStorage`、`sinLimits`、`sinTrace`、`sinNarrowed`、`absValue`；审查后新增 `ExactEnumeration`、`Rule.SoundWithScope`、`PowBasesNonzero`、`PowBasesNonzeroArgs`、`libraryInterp`、`guardValue`、`PowFree`、`PowFreeArgs`、`Trace.CheckedLast`、`StepBounded`、`TraceValidBounded`，以及见证用的 `falseValue`、`powInput`、`powValue`、`powNext`、`powNarrowed`。审查前的见证定义 `calm` 已删除，见证改用 `Context.calm`。
- 相对变更清单的取舍：
  - `Storage.Fits` 的参数次序为 `(z : Storage) (l : StorageLimits)`，写作 `z.Fits l`，含义同清单。
  - S3 采用清单的宽松写法。第一次审查裁定保留宽松写法作为语义保持定理的前提，另加纯增加的界（“S3 有界形式”），拒绝严格写法。
  - S6–S8 全部采用：`DeterministicRun` 另对存储限额量化；前缀性带显式消费者。
  - 清单以外另加了 `runAux_success_value`、`run_success_value`、`TraceValid.of_valueStep`、`DeterministicRun.of_trace` 与各新形式的正反见证。
  - `run_witness_search_failure` 用“额度 2、第二次计费失败”代替清单的“额度 0、单次计费失败”，后者已由 `run_witness_failure` 覆盖。
  - 清单中没有不成立或无法证明的项。

### 第一次审查与修订

2026-10-19，版本 2（规格 `544ef64`、契约 `815b6d5`，基于 `main@9c108ee`）经过第一次独立语义审查。需求视角的审查者（发现 F04-A1–A12）与 Lean 差异视角的审查者（发现 B-1–B-12）互不可见；复核者重编译了双方全部 21 个探针，另写 5 个（C1–C5），全部以 `-DwarningAsError=true` 编译，只用 `propext`、`Classical.choice`、`Quot.sound`。

**结论。** 两名审查者都答 ACCEPT WITH CHANGES，但都报告了主要发现；按本次审查“有主要发现即 REJECT”的规则，规格与契约都是 REJECT。
- 规格：宽松的 `TraceValid` 可由退化的选择满足。在 `yes` 与 `unknown` 下，一步都可以记录条件为 `False` 的值，运行成功并返回处处无值的值，而输入处处有值。界本身可以纯增加地陈述，并对任意规则、代换、判定与 `next₀` 拒绝这样的轨迹。
- 契约：用文字承诺了同一个界，却没有 Lean 陈述；`TopDown` 访问自己替换出的节点，与契约的终止论证矛盾：可靠且封闭的扩张规则 `exp(?u) -> exp(1/2*?u)^2` 在每个替换之下再次触发，一遍只能靠预算结束，待重建的祖先链远在预算用完之前就超过 128 层。

**复核确认的部分。** 登记的 100 条正是模块的 100 条 `theorem`；注册表的项一节与 v1 逐字节相同；`Expr`、`interp`、`ACEq`、`Pattern`、`instantiate`、`Rule`、`Rule.Sound`、`Rule.Closed`、`Replaces`、`Step`、`Value`、`Value.Refines`、`ValueStep`、`select` 没有改动的行；模块中没有 `sorry`、`admit`、`native_decide`、`axiom`；S2 使版本 1 成为特例；S9、S10 的范围审查成立；S1 的删除合理，但须改记为范围变更；`Arc` 结构模型的手工核对可以重现。

**严重度调整与驳回。** 规范形（F04-A2）、`PrefixEnumeration`（B-2）、S1 的反例（B-3）降为次要。B-4 所说“只有恒等式规则”不是 F04 范围的缩小，被驳回。审查之外另加两点：界须同样约束 `unknown` 的步；守卫须按库的方式读守卫实例的有定义性，这同时使 `no` 判定可靠（F04-A7），并使界内的守卫在 `next₀` 的项中一般幂底非零处蕴含残余。B 提出的残余等价义务不是界的推论（变更检查 A-1、F04-CB-2 更正了原来的这一说法：同一个界内的记录条件可以分解为不同的残余），仍由 T02 直接证明。

**用户决定。** 审查只提出一个需要用户的问题，用户以决定 7 接受“每个序列通配在左端只出现一次”（同一和或积中仍可有多个不同的序列通配）为范围变更 S12，记录其理由与失去的规则，以后可作为纯扩展放开。决定 3 下，S9 不必改，S10 只改措辞。

**按裁决所作的修订。**

| 裁决 | 对象 | 修订 |
| --- | --- | --- |
| F04-A1、B-1、B-6 与 F04-A11 的 RW-R11 部分（主要） | 规格、契约、提案 | 规格纯增加 `StepBounded`、`TraceValidBounded` 及其蕴含与见证，以及守卫的库读法 `PowBasesNonzero`、`libraryInterp`、`guardValue`；`TraceValid` 不变，文档写明例外只在一般幂零底处；`sinNarrowed`、`traceValid_added_condition` 改称宽松性见证。契约写明策略产生界内的有效轨迹、守卫按库的有定义性读、残余在快照与输入条件成立处与守卫等价，对应表加入新名字。提案改 S3 行、RW-R05、RW-R07、RW-R08、RW-R11、义务与变异负例 |
| F04-A3（主要） | 契约 | `TopDown` 在输入的每个节点至多触发一次，不进入本遍的替换（做法 (b)）；改写 §Passes、§Termination 与 §Accounting，保留每遍结束的存储检查；测试义务 8：扩张规则在 `TopDown` 下一遍内结束 |
| F04-A2 | 契约、规格文档 | §Normal forms 改为构造器实际保证的性质与两种例外，匹配的可靠性不依赖这些性质，完备性只依赖扁平与互异；例外列为当前偏差，构造器修正另行处理；匹配测试含非扁平与有相等操作数的被匹配项；规格的项文档不再说操作数列表总是展平的 |
| F04-A4、B-2 | 规格、契约、提案 | 采用第一种做法：纯增加 `ExactEnumeration` 与反例 `silentMatch_not_exact`；改正 `PrefixEnumeration` 的文档、契约的对应行、RW-R04 与义务 |
| F04-A5、B-3、B-5 | 提案、交接文件、规格 | 反例改为五个操作数（库 8、规格 9、`max_nodes = 8`）；S1 的定理与见证行改记范围变更，列入状态行；写明一遍中间步的值不再整体检查；RW-R08 保留“成功运行的结果在存储限额内”的可观察标准；按建议纯增加 `Trace.CheckedLast`、`run_result_fits` |
| F04-A12、B-7 | 规格 | 删除 `Rewriting.calm`，改用 `Context.calm` |
| B-4（部分确认） | 提案、规格 | 序列通配只出现一次记为范围变更 S12（用户决定 7），写明理由与失去的规则；规格加见证 `repeatedWildcard_match`；研究 B10 的替换规则推迟，不作范围记录 |
| F04-A7 | 契约 | 经守卫的库读法，`yes` 与 `no` 判定都可靠 |
| F04-A6 | 契约 | 恒等式清单条目成为可靠规则的条件改为充分条件，引用 `pow_identity_not_extends` |
| F04-A8 | 契约 | “每单位工作之前计费”只对应步之前的 `Trace.StepsCharged`；其余计费列入未覆盖条款，由资源测试 7 与变异负例“搜索无果时不计费”检查 |
| F04-A9 | 规格文档、契约 | 不透明子项的读法跨运行、跨候选一致；契约定义不透明节点上的结构相等及其计费 |
| F04-A10、B-8、B-9 | 资格工具与用例、`docs/formal-verification.md`、契约 | 接受 `qualify.rs` 的放宽（决定 14）；每个 ill-typed 用例记录其类型错误所在的生成文件（`type_errors_in`）；新增资格用例 `match-machine-arc`，安装 `Arc` 的结构模型，使匹配机的 `Funs` 留在回归中；改正 `docs/formal-verification.md` 的三处文字；契约禁止观察共享的 `Arc` 操作，写明引用计数溢出不在模型内；类型登记、`used_by` 与 `ptrEq_sound` 的改写留给 cas/0.5/V05/T01 |
| B-10 | 规格文档、契约 | 构造器错误时的原子性与错误的确定性列为精化义务 |
| B-11 | 契约、规格 | 构造检查 5 拒绝不可满足的快照（`ContradictoryAssumptions`）；准入陈述 `Rule.SoundWithScope`（纯增加，超出审查对规格的要求） |
| B-12 | 规格文档、提案 | `rootn` 次数写作 $n \ge 3$（次数 2 读作 `sqrt`，次数 1 被构造器去掉） |
| F04-A11 | 提案 | §Construction checks 对应 RW-R05（检查 3 的 `Rule.Closed`）与 RW-R03（检查 4 的规范形形状）；状态行写明提交 |
| A-open-question-3 | 契约 | 结果条件被构造器判为假时不触发，继续下一个匹配或规则，不以 `OutsideDomain` 结束运行；新增测试 |

**技术裁决。** Q1：接受 `qualify.rs` 的放宽，并为每个 ill-typed 用例记录期望的出错文件。Q2：保留宽松的 `TraceValid` 作为语义保持定理的前提，另加纯增加的界，拒绝严格写法。Q3a：序列通配只出现一次在技术上成立，须记为范围变更（决定 7）。Q3b：每遍结束才整体检查存储，只在 `TopDown` 改为 (b) 时接受。`TopDown` 的语义不是用户决定，而是 cas/0.5/F04/T00 内不改变需求的技术修正，采用 (b)。结果条件判为假时不以 `OutsideDomain` 结束运行。`Arc` 的单字段结构模型原则上接受，作为可信边界的变化在 cas/0.5/V05/T01 评审。cas/0.5/F04/T00 保持 IN PROGRESS，直到修订完成且聚焦的独立复查通过。F04、F05、F06 的三条契约分支改同一句 `CONTRIBUTING.md` 与 `docs/architecture.md`，以及资格文件与 `docs/formal-verification.md`，须叠成一条或依次变基，从最上面合并。

**修订后的检查。** 规格：`lake build --wfail Casxi.Spec.Rewriting`（经锁）通过；`lake env lean -DwarningAsError=true` 通过；126 条定理的公理审计只含 `propext`、`Classical.choice`、`Quot.sound` 的子集，没有 `sorryAx`；登记表与模块的公开定理一致且按源码次序；没有 `sorry`、`admit`、`native_decide`、`axiom`、`opaque`；`cargo xtask formal check` 为 METADATA_ONLY。资格：xtask 的单元测试通过，完整资格回归 85 例 QUALIFIED（casxi-cas worktree 内收据 `artifacts/formal/qualification/20261019T162207Z/receipt.json`），8 个 ill-typed 用例的类型错误都在各自记录的文件中，`match-machine-arc` 的生成代码通过类型检查。文档：契约中对应表与正文的 188 个 Lean 名字都能解析；`cargo xtask docs check` 与 `git diff --check` 通过。复核者的旧探针 ProbeA1、P03、P07、C3、C5 只因 `Rewriting.calm` 删除而不再编译，换成 `Context.calm` 后都通过，其余原样通过。`cargo xtask formal run` 与 `cargo xtask check` 没有在提交 `b0abc98`、`aa29537` 之前运行（变更检查 A-5、F04-CB-4）；按决定 18，三项规格变更的门收据来自合并前在叠放分支顶端运行的一次完整检查（`cargo xtask check --slow`，含 `cargo xtask formal run`），结果与收据路径见 [执行记录](../../progress/history/cas/2026-10-19-rewriting-collections-binary64-contracts.md#门)。

**下一步。** 聚焦的独立变更检查已完成，见下节。合并前在叠放分支顶端运行完整检查取得门收据（决定 18）；之后 cas/0.5/F04/T00 才能记 COMPLETE，cas/0.5/V05/T00 的版本 2 才算接受。

### 变更检查与修订

2026-10-19，聚焦的独立变更检查以 `git diff 815b6d5 aa29537` 核对按第一次审查所作的修订（规格 `b0abc98`，契约、资格用例与 xtask `aa29537`），只读，只编译探针。

**结论。** 规格与契约都是 ACCEPT WITH CHANGES；没有需要用户的问题。
- 两项主要裁决都已解决：S3 的界是登记的陈述（`StepBounded`、`TraceValidBounded`、`TraceValidBounded.valid` 与见证，可证明等同于复核者的 `Tight`），守卫的库读法与契约文字一致；`TopDown` 按做法 (b) 改写，没有残留的旧说法。
- 用户决定 7 与 14 已实施；决定 9 与 15 的计划修改，旧文本与 casxi-build `plans/cas-0.5.md`（`8cb596f`）一致；决定 8、10–13 不涉及 F04。
- 机械检查：登记 126 条，正是模块的公开定理且按源码次序，两条 `private theorem` 不登记；126 条的公理审计只含标准公理，没有 `sorryAx`；去注释的声明差异为 0 改、1 删（`calm`）、44 增；注册表的项一节在 `9c108ee`、`815b6d5` 与 `aa29537` 的 SHA 相同；新增的 casxi-cas 行没有中文与计划编号；资格收据 `20261019T162207Z` 的 23 个输入摘要等于 HEAD。

**发现与修订。** 六项发现都是次要的。

| 发现 | 对象 | 修订 |
| --- | --- | --- |
| A-2、F04-CB-1：没有什么把匹配器调用的失败与计费的失败联系起来；每次调用都失败且什么都不报告的匹配器满足 `PrefixEnumeration`、`ExactEnumeration` 与对每个消费者的确定性 | 契约、规格文档、提案 | 契约 §Enumeration order 写明搜索只在某次计费失败时失败、以上下文返回的错误结束，额度足够且未取消、未超时则成功；未覆盖条款新增“Failures of the matcher”，列为匹配器精化的义务（`4fa2d2a`）。`ExactEnumeration` 的文档改为两者只陈述一次调用报告什么、不陈述何时可以失败（`6422483`，定义不变）。提案改 RW-R04、契约对应、T02 义务与差异表，并加变异负例“匹配器在没有计费失败时报告失败” |
| A-1、F04-CB-2：提案说残余的等价是 `StepBounded` 的推论 | 提案 | 改“严重度调整与驳回”一段与 T02 的写回条件义务：界只给出守卫在 `next₀` 的项中一般幂底非零处蕴含残余；残余在快照与输入条件成立处与守卫等价是 T02 直接证明的义务 |
| A-3、F04-CB-4（状态部分）、F04-A11（状态行） | 提案、交接说明 | 提案状态行与交接说明的来源行、资格试验标题写明提交 `b0abc98`、`aa29537` 与其后的 `6422483`、`4fa2d2a` |
| A-5、F04-CB-4（门运行部分）：规格变更提交前没有 `cargo xtask formal run` 收据，也没有 `cargo xtask check` | 规格（流程） | 按决定 18，不在本分支单独运行；门收据来自合并前在叠放分支顶端运行的一次完整检查（`cargo xtask check --slow`，含 `cargo xtask formal run`），结果与收据路径记在 [执行记录](../../progress/history/cas/2026-10-19-rewriting-collections-binary64-contracts.md#门)；状态行写明这一点 |
| A-4、原问题 5：删除 `Rule.SoundWithScope` 后应为 124 条而不是 123 条 | 提案 | 裁定保留 `Rule.SoundWithScope`：差异表与“待审查的问题”删去删除选项与 123 条的计数，问题 5 记为保留 |
| F04-CB-3：两行改变精化读法的差异被标为“纯增加”与“文档” | 提案 | “S3 守卫的库读法”改标“纯增加（Lean）；语义变更（精化的读法）”，“S4 读法跨运行一致”改标“语义变更（精化的读法）”；按可选建议，“项的文档”一行按 S4 原行的写法加注“扩大精化覆盖的库项”；类别说明加入“语义变更（精化的读法）” |

可选的措辞建议也已采用：契约 §Opaque subterms 写明快照对每个不透明子项（不只值中的）都有约束，因而 `Value.Refines` 要求的快照不变也覆盖构造器新建的不透明子项（`4fa2d2a`）。

**用户决定 16–18。** 决定 16（迭代器步骤调用的函数看不到循环体记录的帧成本，记为 0.5 的范围缩小）属于 F05 线，决定 17（`Guarantee` 在每台 64 位主机上编译）属于 F06 线，两者都不涉及本提案、契约与规格。决定 18 规定门收据的来源（见上），并把 `docs/conventions/function-registry.md` 的槽位指针留给函数注册表的维护者；本分支不改该文件。

**修订后的检查。** 规格只改文档字符串：`lake build --wfail Casxi.Spec.Rewriting`（经锁）通过；`lake env lean -DwarningAsError=true` 通过；登记 126 条，与模块的公开定理一致且按源码次序；126 条的 `#print axioms` 中 102 条为 `propext`、`Classical.choice`、`Quot.sound`，9 条为 `propext`、`Quot.sound`，8 条为 `propext`，7 条不依赖公理，没有 `sorryAx`；没有别的模块导入本模块；`cargo xtask formal check` 为 METADATA_ONLY。`cargo xtask docs check` 与 `git diff --check` 通过。按决定 18 没有运行 `cargo xtask formal run` 与 `cargo xtask check`。

## 版本 2 的设计决定

以下决定随重写引擎契约一起作出，收窄或调整了 [研究方案](../research/cas-target/x-cross-cutting.md) 与计划，或补足了它们没有规定的情形，随版本 2 一起审查；标有“审查后”的是按第一次审查所作的修订。除 S9、S10、S12 外，它们约束 cas/0.5/F04 的实现，不改变规格的定理。

| 决定 | 契约章节 | 与研究及计划的关系 | 理由 |
| --- | --- | --- | --- |
| 不支持零操作数与默认值通配；`rootn` 次数在模式中只能是字面量（S9、S10） | §Scope、§Patterns | 研究 B10 要零个或多个操作数与默认值；计划 cas/0.5/F04/T02 要序列通配 | 用户决定 3；`ACEq` 没有单位律；调用节点改变（cas/0.5/F02/T03）后再放开次数 |
| 序列通配在左端只出现一次，同一和或积中可以有多个不同的序列通配（范围变更 S12，用户决定 7） | §Scope、§Wildcards and substitutions、§Construction checks | 调查建议未限定出现次数；研究 B10 要求重复通配按结构相等匹配 | 匹配重复的序列通配要比较按存储次序建立的绑定，这是不完备的，还要先在操作数子集上搜索；失去共享系数含多个因子的公因子规则，如 `??a*?x + ??a*?y -> ??a*(?x+?y)`；规格接纳重复通配，以后放开是纯扩展 |
| 只有恒等式规则；研究 B10 中不是恒等式的“替换”规则推迟（审查后） | §Scope | 研究 B10（`b-simplification.md` 的替换规则）不在 0.5 计划内 | 第一次审查：X4 研究给每条规则一个恒等式类别，V05/T00 以守卫下的相等定义可靠性，所以这不是 F04 范围的缩小，不作范围记录 |
| 左端规范形检查：把通配换成规则未提及的新符号，在空快照下交给构造器，结果不变（不计操作数次序）才接受，否则 `InvalidBinding` | §Construction checks | 调查 G11 只要求拒绝 `u*1`、`u+0` 一类死左端 | 用一个检查代替逐条列举 |
| 存储检查：构造器逐节点检查，另在每遍结束与最终结果处检查整体存储；一遍中间步的值不做整体检查，越界量以一遍的输入与限额为界 | §Accounting, limits and failure | 调查建议每步之后检查 | 遍内延迟重建时中间值不物化；规格以 `check` 事件陈述，位置由精化义务给出（结果的检查为 `Trace.CheckedLast`）。第一次审查只在 `TopDown` 改为每个输入节点至多触发一次的前提下接受（技术裁决 Q3b） |
| 引擎没有原生递归，全部遍历是显式栈上的单循环；模式与策略存为按下标引用子节点的可复制节点向量 | §Extractability、§Representation | 调查建议“原生递归只按项深度” | 资格试验：经循环的递归无法通过类型检查（`strategy-loop`），按下标递归的原生栈随宽度增长（`strategy-recursive`）；跨轮不能携带借用（`carried-term-walk`） |
| 遍的语义（审查后修订）：`TopDown` 先尝试触发，触发后不进入替换，否则访问子节点再重建；`BottomUp` 先子节点再重建再触发；两者都在输入的每个节点至多触发一次，一遍至多访问输入的节点，待重建的祖先不超过输入的深度；工作项给轨迹路径定址，轨迹条目带遍号；构造器的错误同样结束运行，构造器把结果条件判为假则不是错误，按被拒绝的判定处理 | §Passes、§Termination、§Traces and replay、§Accounting, limits and failure | 研究 B10 要求每个位置至多一次；计划 cas/0.5/F04/T04 要求终止度量 | 轨迹与重放需要确定的位置。审查 F04-A3：原来的 `TopDown` 访问替换后的子节点，可靠且封闭的扩张规则使一遍只能靠预算结束，与终止论证矛盾。审查 A-open-question-3：以错误结束有效输入比不应用规则更糟，且与“未应用规则是结果状态”矛盾 |
| 守卫中项的实例按库的有定义性读；未知判定的残余在快照与输入条件成立处与守卫等价（审查后） | §Guard language、§Decisions、§Specification correspondence | 研究与计划未规定 | 第一次审查：这样读，界可由库满足，`no` 判定在零底处也可靠（F04-A7） |
| 被匹配项在存储限额之内时，匹配器的搜索只在某次计费失败时失败，并以该失败结束；额度足够且未取消、未超时则成功（变更检查后；更大的被匹配项在构造序列通配的绑定时还可能报 `ResourceLimit`） | §Enumeration order、§Specification correspondence | 研究与计划未规定 | 变更检查 A-2：前缀性与精确性只约束调用报告什么，每次都失败的匹配器满足两者；这是活性与精度的缺口，不影响可靠性，因为失败保留输入 |
| 规则快照须可满足：构造检查 5，否则 `ContradictoryAssumptions`；带快照规则的准入为 `Rule.SoundWithScope`（审查后） | §Rule snapshots、§Construction checks、§Built-in rules and admission | 研究与计划未规定 | 审查 B-11：不可满足的快照使任何规则可靠 |
| 规范形的例外：构造器把积中收集的底取幂后不再收集，可能留下嵌套的积或相等的操作数；匹配的可靠性不依赖规范形性质，完备性只依赖扁平与互异；例外列为当前偏差，构造器修正另行处理（审查后） | §Normal forms、§Matching、§Current deviations | 功能文档 `functions.md` 的规范化写的是扁平的和与积 | 审查 F04-A2 |
| 不透明子项的读法只取决于子项本身；结构相等把不透明节点按库的节点相等整体比较，计费两节点的缓存节点数（审查后） | §Opaque subterms、§Wildcards and substitutions | 研究与计划未规定 | 审查 F04-A9：候选来自不同运行，构造器在运行中新建不透明子项 |
| 引擎代码不调用观察共享的 `Arc` 操作（`strong_count`、`get_mut`、`make_mut`、`try_unwrap`、`into_inner`、`as_ptr`、`ptr_eq`）；`clone` 的引用计数溢出不在模型内；资格用例 `match-machine-arc` 安装 `Arc` 的结构模型（审查后） | §Extractability | 计划 cas/0.5/V05/T01 的提取资格 | 审查 F04-A10：结构模型只描述值，不描述指针与计数 |
| 未知守卫默认 `ProvedOnly`，`AddConditions` 可选；`Repeat` 上限是状态，请求限额是错误，不新增 `Limits` 字段；平局取先到者；可靠性测试不用外部 CAS | §Steps and write-back、§Statuses、§Cost and selection、§Soundness-testing obligations | 研究 G7、G12、G8、G13 | 与公开接口约定、`select` 和测试约定一致 |

## 独立规格与设计

规格位于 casxi-cas 的 `verification/Casxi/Spec/Rewriting.lean`（命名空间 `Casxi.Spec.Rewriting`，导入 `Casxi.Spec.Context`、`Casxi.Spec.Fields` 与 `Casxi.Spec.Functions`），登记在 `verification/targets.json` 的 `specifications` 中。门运行构建并审计它，只允许 Lean 标准公理 `propext`、`Classical.choice`、`Quot.sound`。版本 2 登记 126 条定理，其中 11 条属于 CAS-FUNC-001 版本 2 增加的“注册表的项”一节；这 126 条定理的公理审计只含这三条（本地审计；门收据来自合并前在叠放分支顶端运行的完整检查）。规格从功能文档、契约与上表写出，不由实现反推。

- 项的语法：
  - `Expr` 是函数域规范化表达式中由运算符与注册函数构成的片段，即规则所陈述的片段：有理常量、 $\pi$、 $i$、符号、二元和与积、整数幂 `zpow`、一般幂 `pow` 与按注册表键 `Functions.Key` 的函数调用。
  - 函数域的其余七类节点不是项，对匹配不透明，不在其下重写：代数常数、两种根和形式、`piecewise`、`undefined`、形式 `derivative` 与 `substitute`。精化把每个不透明子项读作一个符号，其名字只取决于子项本身（例如由其规范编码导出），库中符号不可能取；结构相等者读作同一符号，结构不同者读作不同符号，因而读法在每次运行、每个候选中相同，构造器在运行中新建的不透明子项也是如此。快照另对每个不透明子项（不只值中的）要求其符号在子项有定义处取子项的值；`Value.Refines` 要求快照不变，因而构造器新建的不透明子项也受同一快照约束。这样的符号是叶子，通配可以绑定含它的项。
  - 库中的操作数列表（构造器一般会展平，但不总是）由 `sumOf`、`prodOf` 读作不含多余单位元的右嵌套项（`[a, b]` 读作 $a + b$，`flattened_pair`），本身是和或积的操作数读作嵌套项，因此模式 $u + v$ 以 $u \mapsto x, v \mapsto y$ 匹配库中的和 $x + y$；差与商分别是系数 $-1$ 的和与指数 $-1$ 的积。
  - `Expr.nodes` 是二元和积下的项的规模，只用作选优见证的代价，不是库的节点数。
- 语义：
  - `interp : Assignment → Expr → Option ℂ`，`none` 为定义域外。和、积、幂的定义域是操作数定义域的合取（`interp_add_ne_none`、`interp_mul_ne_none`）。
  - 幂按功能文档的三条规定。整数字面量指数（含 $0$）是 `zpow`，要求底非零或指数非负， $u^0 = 1$ 含 $0^0 = 1$。一般幂 `pow` 取 `cpow`，零底恰在指数的值为正实数处有定义（ $0^y = 0$）。
  - 这是一个语义条件，包含库的两条语法条件：正有理字面量指数容许零底（`pow_domain_witness`），负字面量指数要求底非零。对指数不是有理字面量的幂（含 $\pi$ 这样的常数指数），库直接要求底非零，因此库的定义域严格窄于规格（ $0^x$ 在 $x = 2$ 处规格有定义而库无定义）。
  - `Value.Wf` 与精化所需的方向是“库有定义处规格有定义且同值”，三条规定下均成立。反方向的差别使构造器可能在一步中增加条件，由 `TraceValid` 接纳，并由 `TraceValidBounded` 限定为一般幂的非零底（见下文“策略与记账”）。
  - 零底且指数值为 $0$ 的 `pow` 在规格中无定义，库把这种情形写作 `zpow`。
  - 函数调用经 `Functions.semantics` 取值，因此 `log`、`tan`、`asin`、`acos`、`atan`、`rootn` 的定义域沿用 CAS-FUNC-001。
- 注册表的项：这一节由 CAS-FUNC-001 版本 2 增加，当时只增加定义与定理。本提案版本 2 不改变这一节，也不改变它所依赖的 `Expr`、`interp`、`Pattern`、`instantiate`、`Rule`、`Rule.Sound` 与 `Rule.Closed`。
  - 翻译：`ofRegistry` 把 CAS-FUNC-001 的项 `Functions.Term` 译为 `Expr`。变量译为同名符号，取负译为乘 $-1$，整数值的有理字面量幂译为 `zpow`（`ratPowExpr`，与库的写法一致），其余有理字面量幂译为常量指数的 `pow`，第三种幂译为 `pow`。`NoGeneralPow` 表示项中没有第三种幂。
  - 两者的关系：`interp_ofRegistry` 证明精化方向，即注册表的项有定义处，译文的 `interp` 有定义且同值；`interp_ofRegistry_eq` 证明不含第三种幂时两者完全一致。两种幂语义只在零底处不同（`zero_pow_differs`、`zero_ratPow_zero_differs`）。
  - 对规则可靠性的意义：`extends_of_identityOnDomain` 说明，左端不含第三种幂的注册表恒等式，在其赋值集合上对把每个变量绑定到同名符号的那个规则实例给出 `Rule.Sound` 要求的扩张；`pow_identity_not_extends` 说明这一条件不可去掉。
  - 它只覆盖这一个实例。把恒等式条目提升为满足 `Rule.Sound` 的规则还需要三件事，本规格都没有陈述：规则封闭（`Rule.Closed`）；守卫在绑定项的值处蕴含恒等式的赋值集合；联系实例的 `interp` 与条目各项之值的代换引理（用到 `interp` 的严格性）。若内置规则取自注册表的恒等式清单，这些在 cas/0.5/V05/T03 逐条证明。
  - 写法约定：本规格中常量指数的 `pow` 是有理字面量情形，CAS-FUNC-001 的项中同一形状按第三种幂读取。按翻译登记条目的义务（类型不强制），登记的恒等式不含这种形状：每个幂都写成构造器按规范化后的指数所选的情形。
- 交换结合等价：`ACEq` 是和与积的交换律、结合律在全部构造子下的等价闭包；`ACEq.interp_eq` 以归纳证明等价的项有相同解释与相同定义域，`sumOf_perm`、`prodOf_perm` 把操作数列表的 `List.Perm` 化为 `ACEq`。
- 模式与匹配：
  - 通配与序列通配：`Pattern` 在项上增加通配符。二元运算与 `ACEq` 使作为和或积操作数的通配符可以绑定多个操作数的和或积，这就是序列通配的读法。库的序列通配绑定一个或多个操作数，读作非空列表的 `sumOf`/`prodOf`；没有零操作数与默认值通配，`ACEq` 没有单位律。模式中 `rootn` 的次数是整数字面量 `const n`、 $n \ge 3$（次数 2 读作 `sqrt`，次数 1 被构造器去掉）；每个序列通配在库的左端只出现一次（S12），同一和或积中可以有多个不同的序列通配。匹配器的精化覆盖这样的模式；`Matches` 本身接纳重复的通配，也接纳绑定到多个操作数共享的因子（`repeatedWildcard_match`），所以以后放开是纯扩展。
  - 代换：`Substitution` 是通配符名到项的有限映射（列表，首个绑定有效）；`instantiate` 在通配符未绑定时失败。`Pattern.wildcards` 按前序首次出现给出模式的通配，`Substitution.Minimal p σ` 表示代换的名字序列恰为它。
  - 匹配：`Matches p e σ := ∃ e', instantiate σ p = some e' ∧ ACEq e' e`。
  - 匹配器与枚举：`Matcher` 结构要求枚举函数只依赖模式与被匹配项且每个结果正确。`DeterministicEnumeration` 对带上下文的实现陈述两次成功调用的枚举相同。`PrefixEnumeration` 陈述向消费者报告的匹配是枚举的前缀，成功与失败都适用；`reportTo` 是按消费者停止的参考报告方式；`ExactEnumeration` 陈述成功的调用恰好报告 `reportTo k [] (M.enumerate p e)`，由此对每个消费者 `k` 得到 `DeterministicEnumeration (impl k)`（`ExactEnumeration.deterministic`）。什么都不报告的实现有前缀性、也确定，但不精确（`silentMatch_not_exact`）。两者只陈述一次调用报告什么，不陈述何时可以失败：调用只在计费失败时失败是匹配器精化的义务。
- 守卫与规则：
  - `Guard := Substitution → Assignment → Prop`，判定以 `Fields.Tri` 给出，并要求对快照允许的每个赋值 `Tri.Sound`。
  - 守卫的库读法：精化按库的有定义性读库的守卫形式。`PowBasesNonzero ρ e` 表示项中指数不是有理字面量的一般幂底非零，`libraryInterp` 在 `interp` 之外另在这样的一般幂零底处无定义（`libraryInterp_extends`：库的读法更窄；`libraryInterp_eq`：底非零处两者一致），`guardValue` 按库的有定义性求守卫项实例的值（`guardValue_eq_valueOf`：绑定中的一般幂底非零时，它就是见证守卫所用的 `valueOf`）。零底处 `is_nonnegative(a ^ b)` 按 `interp` 成立而按库不成立，库的 `no` 判定可靠（`guardValue_zero_base`）。
  - `Rule := (lhs, guard, rhs)`。`Rule.Sound` 取“右端实例扩展左端实例”（`Extends`）的形式：功能文档规定值在化简之后仍保留原定义域条件（ $\exp(\log(u)) = u$ 保留 `u != 0`， $0 \cdot \log(x)$ 保留洞），所以规则只需在左端有定义处保证右端有定义且相等，右端可定义得更宽，由值保留的条件收回。
  - `Rule.Closed` 陈述右端通配符被左端绑定，是规则构造的输入检查。
  - `Rule.withScope R A` 是带快照 $A$ 的规则：守卫与 $A$ 的合取。它保持可靠性与封闭性，并可使本身不可靠的规则可靠（`ruleAbsSelf_withScope_sound`）。快照不进入结果，`Value.Refines` 要求快照不变。不可满足的快照使任何规则可靠（`withScope_unsatisfiable_sound`），所以带快照规则的准入陈述是 `Rule.SoundWithScope`：快照下可靠，且有赋值满足快照（`ruleAbsSelf_soundWithScope`）。
- 单步：`Replaces l r e e'` 是把 $e$ 中一次出现的 $l$ 换成 $r$，穿过全部构造子；`Replaces.extends` 是同余，`Step R σ e e'` 在 $e$ 的某个 `ACEq` 视图上替换匹配到的子项，`Step.extends` 给出语义保持。`PowFree` 表示项中没有一般幂；`ACEq.powFree_iff`、`Replaces.powFree`、`Step.powFree` 说明右端实例没有一般幂的步保持这一性质，`powBasesNonzero_of_powFree` 说明这样的项在每个赋值下满足 `PowBasesNonzero`。它们用于证明界的反例。
- 值与写回：
  - `Value` 由项、条件与快照组成。`Value.Wf` 是“条件成立处项有定义”的不变量，`Value.ofTerm_wf` 建立它，`Value.Refines.wf` 保持它。
  - `ValueStep R σ t v v'` 按判定 $t$ 定义：`yes` 保留条件，`unknown` 把守卫并入条件，`no` 没有步（`ValueStep.not_no`）。`ValueStep.refines` 证明在规则可靠与判定可靠下结果精化输入；`Value.Refines.denote` 说明精化值的含义包含于原值。
  - `ValueStep.defined` 说明 `ValueStep` 结果的条件已蕴含其项有定义，所以再合取项的有定义性不改变条件：这是构造器定义域在一般幂零底之外的情形。`Value.Refines.of_cond` 说明加条件即精化。
- 策略与记账：
  - 轨迹：运行由轨迹描述，轨迹是事件列表。`charge` 事件计费，每单位工作之前都有一次，规格只陈述其中每步之前的那次（`Trace.StepsCharged`）；`check` 事件把实现记录的存储与 `StorageLimits` 比较；`step` 事件记录一次触发产生的值。
  - 运行：`run` 逐个事件运行，计费失败或存储超限时终止并返回输入。构造器的错误不是轨迹事件：以它失败时同样返回输入、相同输入与限额给出相同错误，是 `rewrite-strategy` 精化的义务。原子性由 `run` 的构造内置（`run_failure_keeps_input`）；`runAux_failure_value` 把失败点的部分结果钉在输入或某一步的值上，供实现的精化对照。只有计费的轨迹是无果的搜索，空轨迹是不做工作的策略，两者都是结果。
  - 存储：规格不计算值的存储。精化陈述两点：记录的每个存储是库在该处所检查的值或节点的 `storage_cost` 式度量；每遍结束的值与最后一步之后的结果都被检查，后者即 `Trace.CheckedLast`。`run_fits` 说明成功运行记录的每个存储都在限额内，`run_success_value` 说明成功运行返回最后一步的值，`run_result_fits` 由二者与 `Trace.CheckedLast` 得出成功运行的结果在限额内；没有这一检查时运行在限额 0 下也成功（`checkedLast_witness`）。一遍中间步的值不做整体检查，构造器检查它建立的每个节点。
  - 上下文性质：继承 `Context.State.Valid` 的安全性质（`run_valid`、`run_work_bounded`）。修改集合由 `run_preserves` 给出：限额、命令深度与帧不变。`run_success_charges` 说明成功运行的上下文影响正是 `Fields.chargeMany` 作用于轨迹的计费。`run_steps_bounded` 以 `Trace.StepsCharged` 为前提给出步数上界；具体计费量不在规格内。
  - 有效轨迹：`TraceValid` 不约束计费与存储检查，要求每一步的值精化规则集中某条规则在可靠判定下的 `ValueStep` 结果。精化允许构造器规范化项（在条件成立处同解释）并增加条件。`run_refines` 给出策略的语义保持。这一形式是宽松的：它接纳条件为 `False` 的步（`traceValid_false_condition`）与加入和一般幂无关的条件的步（`traceValid_added_condition`）。`TraceValidBounded` 另要求每一步，无论判定为何，满足 `StepBounded next₀ next`：在 `next₀` 的快照与条件成立、且其项中一般幂底非零处，`next` 的条件成立；它蕴含 `TraceValid`（`TraceValidBounded.valid`），拒绝上面两种步（`not_traceValidBounded_false_condition`、`not_traceValidBounded_added_condition`），接纳一般幂零底处加底非零条件的步（`traceValidBounded_zero_base`）。实现须产生界内的有效轨迹；`TraceValid` 仍是语义保持定理的前提。
  - 确定性：`DeterministicRun` 陈述两次成功运行的值与步值序列相同；`DeterministicRun.of_trace` 说明步值不依赖观察时参考运行是确定的。
- 代价选优：`select` 是对候选列表的左折叠，`select_mem`、`select_le` 给出选中者是最小代价的候选，`select_refines` 说明候选全部可靠时选中者可靠。
- 可证明设计与提取（cas/0.5/F04/T00 的资格试验，84 例 QUALIFIED，收据在 casxi-cas worktree 的 `artifacts/formal/qualification/20261019T111733Z/receipt.json`；审查后加入 `match-machine-arc`，85 例 QUALIFIED，收据 `artifacts/formal/qualification/20261019T162207Z/receipt.json`）：
  - 项的布局（子节点为 `Arc` 与 `Arc` 的向量）能翻译，但生成代码不通过类型检查：`Arc` 生成为外部类型（公理），Lean 内核拒绝穿过它的递归类型（`shared-term`、`match-machine`）。两例的类型错误都在生成的类型文件中，资格用例记录了这一点（`type_errors_in`）。把 `Arc<T>` 定义为单字段结构（`deref` 取字段、`clone` 返回原值）后，生成代码通过类型检查：审查后新增的资格用例 `match-machine-arc` 安装这一模型（`verification/externals/Qual/MatchMachineArc/`），使匹配机及其用到的项布局部分留在资格回归中；`shared-term` 其余的遍历是在试运行的生成代码上手工核对的。提取引擎代码的目标因此须安装这一 `Arc` 模型，属于可信边界的变化，须在 cas/0.5/V05/T01 评审。模型只描述值，不描述指针与引用计数：`clone` 在引用计数溢出时中止不在模型内，引擎代码不调用观察共享的 `Arc` 操作（`strong_count`、`get_mut`、`make_mut`、`try_unwrap`、`into_inner`、`as_ptr`、`ptr_eq`）。
  - 经循环的递归无法证明单调（`strategy-loop`），按下标递归的原生栈随宽度增长（`strategy-recursive`）。所以引擎没有原生递归：匹配、结构相等、遍与策略解释器都是显式栈上的单循环（`match-machine`、`match-search`、`strategy-data`）。
  - 模式与策略是按下标引用子节点的可复制节点向量；消费者是受 crate 私有 trait 约束的泛型参数；不用闭包、函数指针或迭代器适配器。
  - 结构所持向量元素的字段直接赋和会被拒绝（`indexed-field-sum`），先存局部变量。
  - 项以计费的结构相等比较，不用 `==` 或 `Arc::ptr_eq`。不透明节点按库的节点相等整体比较，计费两节点的缓存节点数。构造器、符号与类型分析、`storage_cost` 与不透明节点的相等在提取中截断，是未闭合依赖。

## 依赖、变更和证明方案

- 影响闭包：
  - 新建模块：`src/symbolic/functions/rewrite.rs` 与 `src/symbolic/functions/rewrite/{pattern,matcher,rule,strategy,cost}.rs`，标注 `//! Feature: cas.symbolic.functions`，全部 `pub(crate)`；不新增公开项、`Operation`、`Value` 变体、`Limits` 字段或命令，也不接入 `Builder::call` 与默认化简。
  - 既有代码：`src/symbolic/functions.rs`（节点与 `storage_cost`）、`src/symbolic/functions/builder.rs`、`src/symbolic/functions/registry.rs`（调用头与元数检查）；守卫判定依赖 `src/symbolic/functions/assumptions.rs`。
  - `src/symbolic/normalize.rs` 不在闭包内：它是 `SymbolicExpression` 的规范化，引擎不处理它。
- 证明目标：
  - cas/0.5/V05/T01 新增三个目标：`rewrite-matcher`（匹配器返回代换的正确性、最小性、枚举确定性、前缀性与精确性）、`rewrite-step`（规则应用、按库读法的守卫判定、条件写回与所加条件的界）、`rewrite-strategy`（预算与存储限额下终止、结果的存储检查、失败原子性含构造器错误、界内的轨迹有效性、运行与错误的确定性与代价选优）。义务按 RW-R01–R11 登记。
  - 提取引擎代码的目标须在其 `models` 中安装 `Arc` 的单字段结构模型（资格用例 `match-machine-arc` 所装的形式），并在 cas/0.5/V05/T01 完成第一次审查列出的条件：把类型加入库模型 `Casxi.Models.Arc`（目前只给出 `Arc::ptr_eq` 的公理）并在 `verification/models.json` 中以 `used_by` 登记依赖它的定理；把 `ptrEq_sound` 改写为对该类型的陈述；写明 `clone` 在引用计数溢出时中止不在模型内；契约禁止的观察共享的 `Arc` 操作不出现在引擎代码中。
  - 变异负例至少包括：
    - 匹配器返回含未绑定通配符的代换；
    - 交换结合匹配遗漏一个操作数；
    - 守卫为 `unknown` 时不写回条件；
    - 守卫为 `no` 时仍应用规则；
    - 额度耗尽时返回部分结果；
    - 搜索无果时不计费；
    - 记录的存储超过限额仍成功；
    - 成功运行在最后一步之后不检查结果的存储；
    - 一步加入构造器定义域以外的条件，或写入 false；
    - 构造器把结果条件判为假时仍记录一步，或以错误结束运行；
    - 匹配器在消费者停止之前停止报告；
    - 匹配器在没有计费失败时报告失败；
    - `TopDown` 在本遍的替换内部再次触发；
    - 接受不可满足的规则快照；
    - 代价选优在未证明的候选中选择；
    - 无守卫的 `sqrt(u^2) -> u` 进入默认集。
- 留给 cas/0.5/V05/T02 与 T03 的义务及原因：
  - 通配符种类的纪律：单通配恰绑定一个子项，不绑定多个操作数；序列通配只作和或积的直接操作数，绑定一个或多个操作数，读作按存储次序的 `sumOf`/`prodOf`。规格以二元运算与 `ACEq` 陈述正确性，种类只约束匹配器返回哪些正确代换，属于提取出的匹配器的契约，由 T02 陈述。零操作数与默认值通配不在范围内（S9）。
  - 序列通配只出现一次：匹配器的精化以“每个序列通配在左端只出现一次”为前提（S12）；`Matches` 接纳重复通配（`repeatedWildcard_match`），以后放开是纯扩展。
  - `rootn` 次数为字面量：匹配器的精化以“模式中 `rootn` 的次数参数是整数字面量 $n \ge 3$”为前提（S10；次数 2 读作 `sqrt`，次数 1 被构造器去掉），直到调用节点把次数作为普通参数（cas/0.5/F02/T03）。
  - 代换的最小性：匹配器返回的代换满足 `Substitution.Minimal`。`Matches` 与 `Matcher.sound` 不要求这一点（含多余绑定的代换仍是正确匹配），由 T02 对提取出的匹配器陈述。
  - 枚举的前缀性、精确性与确定性：以消费者报告匹配的实现 `impl` 满足 `PrefixEnumeration` 与 `ExactEnumeration`，由 `ExactEnumeration.deterministic` 对每个消费者 `k` 得到 `DeterministicEnumeration (impl k)`；`DeterministicEnumeration` 是对单个消费者下的实现陈述的，不直接适用于取消费者的 `impl`。两者只约束一次调用报告什么，不约束何时可以失败（每次都失败且什么都不报告的实现满足两者）；被匹配项在存储限额之内时，匹配器的调用只在上下文的某次计费失败时失败，并以该失败结束，由 T02 对实现证明；加上计费只依赖模式、被匹配项与停止位置，这样的搜索在额度足够、未取消且未超过截止时间时成功。策略的实现满足 `DeterministicRun`。
  - 匹配器的完备性（存在正确代换则枚举非空）：功能契约只要求正确与确定，不要求完备，不作为规格定理。
  - 守卫判定对假设快照的 `Tri.Sound` 前提：由假设推理（cas/0.5/F02/T02，cas/0.5/V03）建立。本规格作为前提引用，`ValueStep.refines` 与 `TraceValid` 显式携带它；规则快照经 `Rule.withScope` 进入守卫。库的守卫形式按 `guardValue` 读，即守卫项的实例按库的有定义性求值，这样 `yes` 与 `no` 都可靠。
  - 规则快照可满足：带快照的内置规则的准入陈述为 `Rule.SoundWithScope`；构造时拒绝不可满足的快照（`ContradictoryAssumptions`）。
  - 计费：每步之前至少有一次正计费（`Trace.StepsCharged`），是 `run_steps_bounded` 的前提，由 T02 对实现证明；具体计费量不在规格内。其余每单位工作之前的计费（搜索的每步、结构比较、守卫判定、存储检查）规格不陈述，由 cas/0.5/F04 的资源测试与变异负例“搜索无果时不计费”检查。
  - 组合子：自顶向下、自底向上、序列、择一、受限重复与不动点组合子产生界内的有效轨迹（`TraceValidBounded`，蕴含 `TraceValid`），并按 `run` 计费；`TopDown` 与 `BottomUp` 在输入的每个节点至多触发一次。规格以轨迹陈述，组合子的精化在 T02。
  - 构造器错误：以构造器错误失败的运行同样不返回值、调用者保留输入，相同输入与限额给出相同错误；规格的 `run` 只在计费或存储检查处失败，这两点由 T02 对实现证明。构造器把结果条件判为假时不触发，不是错误。
  - 存储：实现记录的每个存储是库对该处所检查的值或节点的度量（节点、深度、字节，含项、定义域与快照）；每遍结束的值与最后一步之后的结果都被检查，后者即 `Trace.CheckedLast`。由此 `run_result_fits`（由 `run_fits` 与 `run_success_value` 得出）给出结果在存储限额内；一遍中间步的值不做整体检查。版本 1 的“库的检查精化规格的检查”这一义务删除。
  - 步的值：库的每一步的值精化规格的 `ValueStep` 结果并在界内，即 `TraceValidBounded` 中的 `next₀.Refines next` 与 `StepBounded next₀ next`。具体包括三点：
    - 构造器对右端实例、余项与祖先的规范化在结果条件成立处保持值；
    - 构造器加入的定义域只在一般幂零底处窄于规格的有定义性：库对正有理字面量指数容许零底，对负字面量指数与不是有理字面量的指数要求底非零，整数字面量指数（含 $0$）写作 `zpow`；
    - 因而结果的条件在快照、`next₀` 的条件与 `next₀` 的项中一般幂底非零处成立（`StepBounded`），不论判定为 `yes` 还是 `unknown`。

    T02 证明库的每条定义域条件蕴含规格的条件（ $0 \lt \mathop{\mathrm{re}} \land \mathop{\mathrm{im}} = 0$ 或底非零），即库有定义处规格有定义且同值，这是 `Value.Wf` 所需的方向。指数不是有理字面量处库的定义域严格窄于规格，这一差别由 `TraceValid` 接纳，并由 `StepBounded` 限定为底非零这一条件。
  - 写回条件的语法与求值：实现在 `unknown` 时写回的是语法条件。T02 证明该条件的求值谓词在快照与输入条件成立处与按 `guardValue` 读的守卫等价，因而蕴含 `R.guard σ ρ`，使 `ValueStep.unknown` 的条件读法成立。界不给出这一等价：`StepBounded` 只给出守卫在 `next₀` 的项中一般幂底非零处蕴含残余，而规格没有残余的概念，同一个界内的记录条件可以分解为不同的残余（变更检查 A-1），所以等价由 T02 直接证明。
  - 不透明节点：七类不透明节点不在 `Expr` 内。T02 的精化按“Terms”一节的读法把它们读作保留名的符号，名字只取决于子项本身，因而读法跨运行、跨候选一致，并证明匹配器不进入其内部、规则不在其下重写。若需在 `piecewise` 之下重写，须先扩展规格的 `Expr`、`interp`、`ACEq` 与 `Replaces`，作为范围变更评审。
  - 内置规则逐条的 `Rule.Sound`：本规格只以见证规则示例，其余在 T03 逐条证明，未证明者不进入默认集。
- 遗留依赖：
  - `src/symbolic/functions/builder.rs` 的构造器规范化作用于每条规则的右端与重建的祖先，本规格不建模，在被证明前列为未闭合依赖（RW-R11）。
  - 函数注册表的事实（CAS-FUNC-001）与假设推理（`assumptions.rs`）同样在被证明前列为未闭合依赖。
  - `Context` 的计费语义取 CAS-CTX-001。
  - `Rewriting.lean` 导入 `Casxi.Spec.Fields`（`Tri`、`Tri.Sound`、`chargeMany`），CAS-FIELD-001 版本 2 保留这些定义；该修订合并后须重新构建并审计本规格。
- 规格或定理陈述的改变按规范做语义审查；删除义务、缩小输入域、新增前提或扩大可信边界作为范围变更独立评审。

## 待审查的问题

第一次审查已回答原来的四个问题（见 [第一次审查与修订](#第一次审查与修订)）：S3 保留宽松写法并另加纯增加的界；S1 的删除合理，记为范围变更，结果的检查写成 `Trace.CheckedLast`；S9、S10 的范围审查成立，序列通配只出现一次由用户决定 7 接受为 S12，每遍结束的存储检查只与 `TopDown` 的修正一起接受；`Arc` 的结构模型原则上接受，在 cas/0.5/V05/T01 按所列条件评审。

聚焦的变更检查（见 [变更检查与修订](#变更检查与修订)）已回答以下五个问题：

1. **S3 的界。** `StepBounded`、`TraceValidBounded` 及其见证是否达到裁决的要求：对每一步施加，不论判定；相对 `next₀.cond` 与 `next₀.term` 中一般幂的非零底；蕴含 `TraceValid`；对任意规则、代换、判定与 `next₀` 拒绝条件为 `False` 的步，接纳一般幂零底处的收窄。已确认。
2. **守卫的库读法。** `PowBasesNonzero`、`libraryInterp`、`guardValue` 与契约 §Guard language、§Decisions 与 §Specification correspondence 的文字是否一致，残余的等价义务是否写明。已确认；提案原来把这一等价说成界的推论，已更正（A-1）。
3. **`TopDown` 的修正。** 契约 §Passes、§Termination 与 §Accounting 是否按做法 (b) 改写，并加入扩张规则的测试义务。已确认。
4. **次要修改。** 各条次要裁决的修订，以及 S12 的记录。已确认，另有六项次要发现：五项已按裁决修订，门收据一项由合并前的完整检查取得（决定 18）。
5. **超出要求的纯增加。** `Rule.SoundWithScope` 及其两个见证超出了审查对规格的要求；变更检查裁定保留：它是裁决 B-11 所要求的准入陈述的 Lean 形式，契约引用它，两个见证都不空。问题关闭。

## 验收与修复规则

- 规格审查与实现审查分开记录；版本 2 的语义审查先于 cas/0.5/F04/T01 的实现评审。
- 功能验收沿用 cas/0.5/F04/T07；形式化验收要求上述目标进入 required 门并取得收据，变异负例全部被拒绝，公理审计只含标准公理、登记的无约束声明与经审查的可信项。
- 证明揭示实现违反本提案时修复生产代码并保留回归；工具问题修工具，不弱化规格。本地门、干净主机与 CI 分别记录。

## 实施结果引用

本提案不是预先填写的 PASS。规格、实现、证明与门控的实际结果只在 [0.5 阶段状态](../../progress/projects/cas-0.5.md) 及其执行记录中维护。
