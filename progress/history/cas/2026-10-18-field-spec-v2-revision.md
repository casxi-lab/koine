# 2026-10-18 CAS-FIELD-001 版本 2 的修订

cas/0.5/V02/T00 的规格在 [V02、V03 与 V08 规格的独立再审](2026-10-18-component-spec-rereview.md) 中为不接受，修订交给推进 V02 精化的会话。本记录覆盖修订后的 [CAS-FIELD-001](../../../docs/proposals/cas-coefficient-fields.md) 版本 2 的四轮修订（2026-10-18 至 2026-10-19）、版本 2 的三次独立再审、第三轮的两次独立核查，以及各轮之后对依赖目标的复核运行。本记录是规格审查的记录，与实现审查分开。逐项的新旧含义只维护在提案的 [版本 2 的差异](../../../docs/proposals/cas-coefficient-fields.md#版本-2-的差异) 中。

## 对象与分支

- **casxi-cas** `verify/field-spec-v2`（本机工作树 `projects/calculator/worktrees/casxi-cas/field-spec-v2`）自 `main@52a28d0` 建立；第三轮集成时连同前两轮的提交一起变基到 `main@a45d9bc`（CAS-FUNC-001 版本 2 合并之后），共 20 个提交，头为 `8d1941a`；第四轮在其上另加 2 个提交（没有变基），头为 `5d17630`，未推送，没有 PR。改动只在 `verification/Casxi/Spec/Fields.lean`、`Monomials.lean`、`Polynomials.lean`、新模块 `AlgebraicNumbers.lean`、`verification/targets.json`、契约 `docs/conventions/coefficient-fields.md` 与功能文档 `docs/features/algebra/real-algebraic.md`、`complex-algebraic.md`；`src/` 没有改动，受保护的文件都没有改动。
- **本仓库** `docs/cas-field-spec-v2`（本机工作树 `projects/calculator/worktrees/casxi-build/cas-foundation-groundwork`）自 `main@62a1c9d` 建立，第三轮时变基到 `main@8cb596f`：版本 2 初稿 `4e32a1e`（变基后 `f79d8c1`）、第二轮 `12d893b`（变基后 `d4150b8`）、第三轮 `b8bb62b` 与本记录所在的第四轮提交，未推送；第四轮之前核对 `origin/main` 仍为 `8cb596f`，不需再变基。

## 修订的各轮

| 轮次 | casxi-cas 提交（变基前 → 变基后） | 内容 | 登记定理：四个模块 / 全部规格 |
| --- | --- | --- | --- |
| 版本 2 初稿 | `5676736`、`6fa28a1`、`29b0241`、`12189e8`、`1a07f20` → `b7dbe55`、`ae27e29`、`4f8b0f3`、`294ee56`、`0777f47` | 请求上下文下的结果关系 `Fields.ChargedOutcome` 与实现的义务 `Fields.Implements`、有理数的预检估计、文档算法的有序除法、多元首一 GCD、交换环之间的部分同态、新模块 `AlgebraicNumbers` | 435 / 1491 |
| 第二轮（回应首次再审） | `f7b3352`、`806db21`、`d5410f1`、`0dfdd24`、`72ef82e`、`db2c798`、`e52d91e`、`abc7d44` → `5a25fa2`、`1937a87`、`cea15f9`、`92a05c8`、`43157e0`、`946bee4`、`491727f`、`f463367` | 检查由陈述的度量构成（`Fields.SizeLimits`、`Fields.Size`、`Fields.SizeCheck.ofSizes`），代数数在任何状态与上限之前固定证书（`AlgebraicNumbers.ImplementsContract`），素域的零操作数与零除数不计费成为义务，操作数超过上限时不返回值，整数幂、复数最小多项式与求值的见证与契约 | 547 / 1603 |
| 第三轮（回应第二次再审） | 修正 `2e74e4f`、`445dfbc` → `0141757`、`d793df8`；代数数 `c3c44b3`、`f6df407` → `e08205e`、`4e596d2`；集成 `19fd41a`、`dc767b8`、`8d1941a` | 按负责人的决定为库检查的每个中间量陈述度量：存储与变量名、数域求逆的扩展 Euclid 步骤与未约化乘积的存储、`FieldPolynomial` 的带余除法与各 GCD、多元 GCD 的分解路径、分别构造的数域的嵌入比较、代数数的每个中间量（无理路径为粗界）；`compare` 与 `mathematically_equals` 的成功义务，精确的消元次数，细化的契约 | 679 / 1813 |
| 第四轮（回应第三次再审） | `62755a3`、`5d17630`（在 `8d1941a` 之上，没有变基） | 分别构造的数域的义务 `Polynomials.SeparateImplements` 与和的见证；映射对象 `Narrowing`、`RationalValues`、`RationalCoefficients` 与 `from_rational` 的陈述检查、不拒绝定理与必须返回见证；无理部分上的复运算 $1/(\sqrt{2} + i)$ 与 $(\sqrt{2} + i) + (\sqrt{2} + i)$ 的见证；除法步骤项数的粗界与机器字区域的见证；契约记明高于默认上限的粗阈值与不能检出的跳过检查；没有改变任何已登记陈述的含义 | 705 / 1839 |

全部规格的 1813 条中，`Functions` 与 `Rewriting` 的 78 条增量来自同期合并的 CAS-FUNC-001 版本 2。本仓库的提案随各轮更新：初稿与第二轮见提案的 [首次再审之后的修订](../../../docs/proposals/cas-coefficient-fields.md#首次再审之后的修订)，第三轮见 [第二次再审之后的修订](../../../docs/proposals/cas-coefficient-fields.md#第二次再审之后的修订)，第四轮见 [第三次再审之后的修订](../../../docs/proposals/cas-coefficient-fields.md#第三次再审之后的修订)；计划 [cas/0.5/V02](../../../plans/archive/cas-0.5.md#cas05v02-系数域与同态) 的 T01、T02 与 T05 随之修订。

## 版本 2 的首次独立再审

- **对象与方法**（2026-10-18）：casxi-cas `1a07f20`（相对 `52a28d0`）与本仓库 `4e32a1e`。需求视角与 Lean 严格性视角各一名审查代理，互不可见，都没有参与编写；复核者在只读的游离工作树中以警告为错误重编两人的全部 11 个探针，并补写自己的探针 X0–X4。
- **结论**：REJECT（两名审查者与复核者都不接受）。
- **成立的部分**：435 条登记定理都存在、都是定理、只用三条标准公理，其闭包覆盖四个模块的每个非生成声明；门运行 `20261018T160456Z`、`20261018T163732Z`、`20261018T164631Z` 的 309 个输入与 `1a07f20` 逐字节相同；依赖的规格以修订后的模块构建；版本 1 再审的 10 项裁定中 9 项解决，第 1 项只对有理数解决。
- **主要意见 2 条**：
  1. 有理数以外，每个请求上下文关系的大小检查都是精化选定的自由参数，有序除法、带余除法、映射、带标签的数域运算与代数数因而都被总报 `ResourceLimit` 的实现满足；只要求检查“单调且最终不拒绝”也不够，阈值可以任意大。
  2. `AlgebraicNumbers.ChargedContract` 在每个状态中另选证书，在端点受 `max_integer_bits` 约束的检查下对每个无理值都容许 `ResourceLimit`；代数数也没有确定性的义务。
- **次要意见 6 条**：素域判零先于计费不是义务；`inputsAbove` 容许返回值；请求上下文下没有整数幂的见证；复数最小多项式与 `evaluate_embedding` 没有契约；计划行与状态页过时；计费量无界而文档注释说得更多。细项 1 条：代数数的判零与比较是纯函数。驳回 1 条：`AlgebraicNumbers` 只登记在一个功能下，这是登记表一个模块一个功能的约定。
- **修订**：第二轮采用复核者给出的方案：检查由陈述的度量构成，代数数的义务在任何状态之前固定结果；没有采用“只在每个契约接受的结果都被拒绝时才报告 `ResourceLimit`”的写法。

## 版本 2 的第二次独立再审

- **对象与方法**（2026-10-18）：casxi-cas `abc7d44`（相对 `52a28d0` 与 `1a07f20`）与本仓库 `12d893b`；同样两种视角的审查者与复核者，重编两轮的全部探针，并在 `abc7d44` 上构建库、对登记的例子运行（Q4、X5）。
- **结论**：REJECT。需求视角不接受，Lean 严格性视角附次要修改接受；复核者确认需求视角的主要意见并扩大它，把 Lean 视角的 1(b) 由次要升为主要，把需求视角的 F3 由次要降为细项，没有驳回的意见。
- **成立的部分**：门运行 `20261018T202615Z`、`20261018T205656Z`、`20261018T210608Z` 的 309 个输入与 `abc7d44` 逐字节相同，审计 1603 条；首次再审的全部修改在 Lean 中完成；有理数、多项式、有序除法、素域、映射与数域的加法和乘法在所述位数上与库一致。
- **主要意见（F1）**：义务不再空真，却偏到另一面，对代数数与数域除法强制了库不给出的结果与错误种类，而契约与功能文档容许库拒绝它们：库自 $3$、 $7$、 $9$、 $5$、 $7$、 $4$ 位返回的 $i \cdot i$、 $3 + 4i$ 的最小多项式、 $1/\sqrt{2}$ 的库证书、 $\sqrt{2} \cdot \sqrt{2}$、 $-\sqrt{2}$ 与 $1/(1 + a)$，分别在 $1$、 $5$、 $4$、 $2$、 $2$、 $3$ 位被强制； $1/(0 + 0i)$ 在 $1$ 位被强制为 `DivisionByZero`，库先计算范数并报告 `ResourceLimit`；数域除法的原因是扩展 Euclid 步骤没有度量，记录的精化前提只覆盖输入字节、节点与符号字节。修改要求：负责人在 (a) 为库检查的中间量陈述度量与 (b) 把它们记为范围变更之间选择，并据此改写每个必须返回的见证。
- **次要意见**：(F2) 陈述度量之外的存储、`FieldPolynomial` 带余除法没有陈述的检查、GCD 没有请求上下文的陈述、`compare` 与 `mathematically_equals` 只有部分正确性、复数消元次数为上界，这些是范围变更，却没有标出，也没有负责人的接受；(F3) 规格不能检出的变异没有列出：固定过大证书、总是失败的比较、总报 `ResourceLimit` 的数域多项式除法与范围外的存储检查。
- **细项**：固定尺寸上限的义务只在上限覆盖操作数时排除总报 `ResourceLimit` 的实现；求值检查的嵌入证书是无约束的参数；契约称消元次数对 `max_terms` 检查，代码只检查 `max_degree` 与 `max_nodes`；状态页的 V02/T00 行仍描述版本 1。
- **可接受的残留**：通用关系保留检查参数（每个运算的义务点名其陈述的检查）、精化绑定的尺寸上限、无界的计费量（记明的变异）与无界的固定证书（须列出它的变异）。

## 负责人的决定

第二次再审之后，负责人决定：

- F1 按方案 (a) 完整处理：为库检查的每个中间量陈述度量；容许由运算对象的度量算出的粗而可靠的界，但须在提案的差异表中列出。
- F2 不作范围变更：`compare` 与 `mathematically_equals` 得到请求上下文下的成功义务，复数消元次数精确，存储、`FieldPolynomial` 的带余除法与各 GCD 都陈述检查。
- 代数数在本次修订中规定（再审之后的既有决定），其余计划中的系数域移到 cas/0.5/V02/T04，计划已登记。

## 第三轮

### 与决定无关的修正及其核查

- **修正**（`445dfbc`）：数域除法的扩展 Euclid 步骤（`Polynomials.euclidSteps`、`ratBezoutEstimate`、`fieldInverseEstimate`； $1/(1 + a)$ 自 $5$ 位起必须返回，库自 $4$ 位）；以节点与字节计的存储与变量名（`Fields.Size.names`、`Fields.SizeLimits.maxInputBytes`、`Fields.ratPolyStorage`、`Monomials.mvStorage`）；`FieldPolynomial` 的带余除法与 GCD、有理数与多元 GCD 的检查；细项。四个模块的登记定理由 547 条增至 594 条，全部规格 1650 条；`univariate-arithmetic` 的单目标门 `20261019T012413Z` 为 TARGET_VERIFIED。
- **独立核查**：REJECT。阻塞意见：数域乘法与除法的陈述检查漏了库对未约化乘积的存储检查（`FieldElement` 的二元运算经 `NumberField::element` 重绑定乘积），规格在 `max_symbolic_bytes = 277` 时强制 $(2^{40} + 2^{40} a)^2$ 返回，库自 $296$ 字节起才返回；64 位系数的 $x/(1 + a)$ 在 241–243 字节同样被强制。应改意见：代数数的度量把变量名记为 $0$，而库对证书多项式检查 `max_input_bytes`， $1/\sqrt{2}$ 在 `max_input_bytes = 0` 时被强制而库拒绝。细项：分别构造的域的条件义务 `Fields.ImplementsWhere` 没有陈述的前提，`AlgebraicNumbers.NumberFieldEmbedding.StoredEmbedding` 不是求值义务的前提，粗界须列为范围说明，`origin/main` 已前进；另记多元 GCD 的分解路径可以拒绝每个值。其余成立：构建、收据、登记，新检查下总报 `ResourceLimit` 的实现被排除，见证与库的阈值一致，新陈述与代码一致。

### 代数数的度量

- 动手之前由一名代理只读清点库在实与复代数数运算中的每个检查点、它们的度量与当时陈述的差距，作为实部与复部的依据。
- **实部**（`c3c44b3`）与 **复部**（`f6df407`）在工作分支 `wip/field-spec-v2-alg3` 上建立在 `abc7d44` 之上，集成后分支与工作树都已删除。按负责人的决定陈述库检查的每个中间量：有理路径与捷径为精确闭式，无理路径为由经典不等式得到的界；`compare` 与 `mathematically_equals` 的成功义务、精确的消元次数、在判零之前检查的复数除数范数与细化的契约。`AlgebraicNumbers` 的登记定理由 134 条变为 167 条（实部）与 209 条（复部）。
- **验证**：每个必须返回的见证都在库上恰以所述上限运行，结果与陈述一致；实部的扫描覆盖 1676 个案例，复部的有理部分扫描 1088 个案例，都没有违例，有理案例全部精确；无理部分另有抽查。两部分都没有运行门。

### 集成及其核查

- **集成**（`19fd41a`、`dc767b8`、`8d1941a`，在 `main@a45d9bc` 之上）：`verification/targets.json` 按条目合并，逐模块比较没有丢失或重复的条目，`Rewriting` 与 `Functions` 以警告为错误构建；合入两部分并去掉重复的定义；处理第三轮核查的全部意见（未约化乘积的存储，代数数的变量名，求值对每个所存嵌入证书的义务，最小多项式的族形式，消元因子 else 分支的见证，多元 GCD 分解路径的粗界，分别构造的数域以 `Fields.SizeCheck.before` 陈述嵌入比较并删去 `Fields.ImplementsWhere`）。登记定理新增 16 条、删去只在第三轮中途登记的 6 条；第三轮合计相对 `abc7d44` 增 135 条、删 3 条，四个模块为 190、97、175、217 条。
- **对库的验证**：以 `8d1941a` 构建的运行器恰以所述上限运行每个新增或改变的必须返回见证，并求出每个上限的库最小值；变量名（440 个案例）、数域（672 个）与 GCD（309 对）的扫描都没有违例。扫描发现一处不可靠的输入：复数倒数与商把非零除数的粗范数界也当作操作数度量，禁止了库返回的值（如 $1/(\sqrt{2} + i)$ 自 $14$ 位），由 `AlgebraicNumbers.ComplexCert.zeroPre` 改正。
- **独立核查**：ACCEPT，没有阻塞、主要或次要意见，只有三个细项：
  1. 契约 Coarse stated bounds 一条把集成者 309 对样本中的最小比值写成一般结论；核查的 401 个样本中位数之比低至一元 $24.5$ 倍、二元 $141$ 倍，项数之比低至 $1.25$ 倍（界本身在每个样本中都不低于库）。
  2. `Polynomials.taggedSeparateCheck` 的两个所存嵌入证书只在文档注释中约束，契约的参数一条没有点名它们。
  3. 集成报告把遗留警告的来源与数目记错，它们来自 `cargo xtask formal check`，共四条，在 `a45d9bc` 上已有；仓库不需改动。
- **核查的方法与结果**：在自己的游离工作树中以固定工具与 `heavy.sh` 构建；以自写的度量转写与以 `8d1941a` 为依赖的运行器双向比较陈述与库：数域 3028 个案例、分别构造的域 800 个、实代数数 1624 个、复数的有理部分 1892 个、复数的无理部分 526 个（只核对精确一侧）另加 500 个双向、分解路径上的 GCD 401 个，都没有违例；41 次见证运行都与陈述一致，未建模的上限置零时 14 个运算都返回。13 个规格模块与 `DenseLists`、`MonomialKeys`、`UnivariateArithmetic`、`UnivariateArithmetic.Dense`、`MonomialOrders` 以警告为错误构建（3009 个任务），中间提交 `19fd41a` 也能构建；`origin/main@9c108ee` 的新 `Encoding.lean` 对本分支以警告为错误编译，`git merge-tree` 没有冲突；自己审计四个模块的 679 条登记定理，只含 `propext`、`Classical.choice` 与 `Quot.sound`。
- 本仓库的提案、计划与状态页按集成报告与核查意见写成第三轮的文本（`b8bb62b`）：核查的细项 1 与 2 在提案中已按建议书写，casxi-cas 中的措辞与前提在第四轮改正。

## 版本 2 的第三次独立再审

- **对象与方法**（2026-10-19）：casxi-cas `8d1941a`（相对 `52a28d0` 与第二次再审所审的 `abc7d44`）与本仓库 `b8bb62b`（提案、计划 V02/T00–T05、状态页与本记录）。需求视角与 Lean 严格性视角各一名审查者，复核者交叉核对；三者各在自己的游离工作树中以固定工具与 `heavy.sh` 构建四个模块、全部 13 个规格模块与导入系数域规格的证明模块，以警告为错误重编此前各轮与彼此的探针，并在 `8d1941a` 上构建库运行见证（需求视角的 P3、P4，Lean 视角的 M9，复核者的 X2）。审查过的工作树都保持干净，自己的工作树已删除。
- **结论**：ACCEPT WITH MINOR。两名审查者与复核者都附次要意见接受，没有阻塞或主要意见。
- **成立的部分**：679 条登记定理都存在、都是定理、只用三条标准公理，全部 13 个模块 1813 条；收据 `20261019T083313Z`、`20261019T091645Z` 与 `20261019T092620Z` 的 309 个输入与 `8d1941a` 逐字节相同，都为 TARGET_VERIFIED；第二次再审的主要意见按负责人的方案 (a) 解决，它的强制探针被驳倒（需求视角的 `P2RoundTwoRestated`、Lean 视角的 `M1Restated`），35 个登记的见证在库上恰以所述上限成立，复核者独立重跑其中多个，结果一致；复核者以全部上限取陈述阈值运行 $\sqrt{2} + i$ 上的八个复运算（取负、共轭、`norm_squared`、倒数、与 $i$ 之积、与自身之和、`mathematically_equals`、减 $i$），库都返回（`X1IrrationalSpot` 证明这些阈值，`X2LibraryJoint` 运行它们）；第二次再审的次要意见所列各项都已陈述，没有范围变更。
- **次要意见 6 条**（复核者的编号，合并两名审查者的意见）：
  1. 分别构造的数域的义务只写在文档注释中：`Polynomials.taggedSeparateCheck` 的所存证书、估计与定义域结果都是自由参数，只有积有见证，`taggedSumEstimate` 与 `taggedDivEstimate` 不在登记定理的闭包中。
  2. 映射对象 `Narrowing`、`RationalValues`、`RationalCoefficients` 与两个 `from_rational` 被称为有陈述的检查，而规格没有，也没有列为未覆盖；契约的代数数未覆盖一条没有点名 `new`、`from_real` 与 `evaluate_complex_*`。
  3. 复核者的新发现：估计超过上限只容许 `ResourceLimit`、不禁止返回值，跳过陈述为估计一部分的检查的实现满足义务（`X4UnreducedSkip`：跳过未约化乘积存储检查的实现在 $277$ 至 $295$ 字节返回 $(2^{40} + 2^{40} a)^2$，库报告 `ResourceLimit`），提案却把它列为已检出。
  4. 若干粗阈值高于默认的 `max_integer_bits`（ $4096$ 位）：文档的例子 $\sqrt{2} + \sqrt{3}$（ $19591$ 位）与 $3 + 4i$ 的最小多项式（ $5037$ 位），以及 $1/(\sqrt{2} + i)$（ $4649$ 位）与 $(\sqrt{2} + i) + (\sqrt{2} + i)$（ $19591$ 位），默认上限下义务不强制它们，而提案没有记录负责人对此的接受。
  5. 粗界表不全：有序除法与长除法步骤合并项数的过度近似没有列出（ex2 与 $x^2 \div (x - 1)$ 陈述为至少 $3$ 项，库自 $2$ 项）；`FieldPolynomial` 除法的 $32$ 节点、 $194$ 字节与多元 GCD 的“因子估计”没有 Lean 陈述（后者是证明中的私有上界 `gw_W`）。
  6. 无理部分上的复运算没有登记的必须返回见证；提案引用的抽查探针 `R3IrrationalSpot` 与 `R3IrrationalEval` 在 `8d1941a` 上不再能编译（`storagePair` 已改为 `Fields.Size.combine`）。
- **细项 6 条**：“覆盖操作数的尺寸上限”不足以排除总报 `ResourceLimit` 的实现（`max_terms` 为 $2$ 时 ex2 是反例）；机器字区域在 Lean 中是陈述的粗素数界不低于 $2^{32}$ 的区域，默认尺寸上限内的输入可以达到（`P7WordRegion`、`M6WordRegion`）；提案引用的 `R3AlgebraicFixed` 在 `8d1941a` 上不再能编译；契约仍把集成者样本的比值写成一般结论；契约的 Error priorities 缺复数倒数与商的例外；FLD-R13 把 $i$ 与 $3 + 4i$ 的最小多项式归入“无理路径”。
- **驳回 1 条**：需求视角把 $i$ 的最小多项式（ $2497$ 位）列为高于默认上限，而 $2497 \lt 4096$，它在默认上限下被强制。
- **可接受的残留**：通用关系保留检查参数（每个运算点名其陈述的检查，意见 1、2 除外）、精化绑定的参数与上限、固定过大证书与计费过多（已列明）、退化的上限、`Polynomial::extended_gcd` 与素域 GCD（版本 1 起就不在范围内，素域 GCD 是 crate 私有的）。须列明或改写后才可接受：粗界、机器字区域与跳过陈述为估计的检查；须负责人明确接受：高于默认上限的粗阈值，以及没有任何请求上下文陈述的入口（若不为它们陈述检查）。

## 第三次再审之后负责人的决定

- **高于默认上限的粗阈值**：接受并记明。负责人接受文档的例子 $\sqrt{2} + \sqrt{3}$（ $19591$ 位，库自 $18$ 位）与 $3 + 4i$ 的最小多项式（ $5037$ 位，库自 $7$ 位），以及无理部分上的复运算 $1/(\sqrt{2} + i)$（ $4649$ 位，库自 $14$ 位）与 $(\sqrt{2} + i) + (\sqrt{2} + i)$（ $19591$ 位，库自 $10$ 位）的粗阈值高于默认上限：默认上限下义务不强制这些结果，收紧留给 cas/0.5/V02/T05。这一接受记在提案第三轮的决定段、差异表的“粗界”一行与 [第三次再审之后的修订](../../../docs/proposals/cas-coefficient-fields.md#第三次再审之后的修订)。
- 分别构造的数域：像 `EvaluateImplements` 那样在 Lean 中定义义务，为和或商登记在库上核对的见证。
- 映射对象与 `from_rational`：陈述检查，各有不拒绝定理与一个在库上核对的必须返回见证，不作范围变更。
- 跳过陈述为估计的检查：列为不能检出的变异，不改结果关系。
- 除法步骤合并项数的过度近似列出，表中的数证明或改标为证明中的上界。
- 为无理部分上的复运算登记 $1/(\sqrt{2} + i)$ 的必须返回见证并在库上核对，记明其余未核对的运算。
- 细项都按要求改。

## 第四轮

- **修订**（`62755a3`、`5d17630`，在 `8d1941a` 之上）：被中断的上一个代理留下约 980 行未提交的改动，接手的会话对照代码复核后保留并改正；它那次未完成的门运行（9.2 GB，没有收据）已删除。改动按上面的决定逐项完成：
  - 分别构造的数域：`Polynomials.TaggedOp`、`TaggedOp.apply`、`TaggedOp.estimate` 与义务 `Polynomials.SeparateImplements`（对两个域满足 `StoredEmbedding` 的每对所存证书），登记 `separateImplements_satisfiable` 与 `sqrtTwo_separate_sum_witness`（和 $2a$ 自 $993$ 位，库自 $5$ 位）；三个估计进入登记定理的闭包。
  - 映射对象与 `from_rational`：`Polynomials.narrowingCheck`、`rationalValuesCheck`、`ratCoefficientsCheck`（与 `narrowingOp`、`rationalValuesOp`、`MatrixDomain`、`ratCoefficients`），`AlgebraicNumbers.RealCert.fromRationalCheck` 与 `ComplexCert.fromRationalCheck`，五条不拒绝定理与五个在库上核对的必须返回见证（都恰为库的最小上限）。
  - 无理部分上的复运算：`AlgebraicNumbers.sqrtTwoPlusI_reciprocal_estimate`、`sqrtTwoPlusI_reciprocal_must_return`、`sqrtTwoPlusI_add_estimate` 与 `sqrtTwoPlusI_add_must_return`（另有 `sqrtTwoPlusI_valid`、`sqrtTwoPlusI_size`）。
  - 粗界：`Monomials.divide_ex2_terms_witness`、`Polynomials.ratDivRemEstimate_terms_witness` 与机器字区域的例子 `Polynomials.mvGcdWords_dense_witness`；契约的 `FieldPolynomial` 一例改为证明中的上界 $42$ 节点、 $366$ 字节，删去样本比值的一句。
  - 契约与功能文档：记明高于默认上限的阈值与 $3 + 4i$ 的例子在默认上限下不被强制，新增 Checks stated as estimates，Error priorities 写出复数例外，未覆盖的代数数一条点名 `new`、`from_real` 与 `evaluate_complex`、`evaluate_algebraic` 各入口，参数一条说明分别构造的域所存的证书由 `SeparateImplements` 量化。
- **含义的变化**：对四个模块去掉注释的机械比较为新增 53 个声明（按完整名比较）、改变 0 个、删去 0 个；登记表增 26 条、删 0 条。没有已登记定义或定理改变含义；只改文档注释的是 `Polynomials.MvGcdWords`、`mvGcdCheck`、三条 `mvGcdCheck_factors_*`、`taggedSeparateCheck` 与若干节和模块注释（逐项见提案）。四个模块为 190、98、188、229 条，共 705 条，全部 13 个规格模块 1839 条。其他规格与证明用到的名称不变。
- **验证**：13 个规格模块与 `DenseLists`、`MonomialKeys` 以 `--wfail` 构建（2679 个任务，没有警告）；705 条登记定理都存在、都是定理、只用三条标准公理，闭包到达每个新定义与三个估计；改动中没有 `sorry`、`admit`、`native_decide`、新公理或 `set_option`；新定理的文档注释都以 `Feature: cas.` 开头；第三次再审的探针 X1、X4、M1、M2、M4、M5、M6、P2、P5 与 P7 以警告为错误编译，只用标准公理。以 `5d17630` 构建的运行器：新的必须返回见证都恰在所述上限下成立； $1/(\sqrt{2} + i)$ 与 $(\sqrt{2} + i) + (\sqrt{2} + i)$ 在联合上限下返回，自 $14$ 位与 $10$ 位；`from_rational` 的度量在 $14$ 个案例中都精确；映射对象的位数阈值在 $28$ 个案例中、`Narrowing` 与 `RationalValues` 的输入字节阈值在 $24$ 个案例中都等于陈述值；四个分别构造的域上的运算在 $4$ 位失败、自 $5$ 位返回，另 $16$ 个在 $993$ 位返回；`max_terms` 为 $1$、 $2$、 $3$ 时两个除法依次失败、返回、返回；`FieldPolynomial` 的除法在 $42$ 节点、 $366$ 字节与 $18$ 节点、 $116$ 字节返回，在 $17$ 节点或 $115$ 字节失败。`cargo xtask docs check` 通过，`cargo xtask formal check` 为 METADATA_ONLY，`git diff --check` 干净；与 `origin/main@9c108ee` 的 `git merge-tree` 没有冲突。没有运行：完整门与 `cargo xtask check` 的 Rust 步骤（没有 Rust 源码改动）。
- 本仓库的提案、计划与状态页按第四轮的报告写成本轮的文本（本记录所在的提交）。

审查与核查的原始结果（JSON）与探针保存在本机交接目录 `handoff/2026-10-18-field-spec-v2/`（`rereview-1-*.json`、`rereview-2-*.json`、`rereview-3-*.json` 与 `rereview-3/`、`round3-*.json`、`round4-*.json` 与各 `*-probes/`），版本 1 再审的简报与探针在 `handoff/2026-10-18-spec-rereview/`，都不入库。

## 依赖目标的复核运行

各轮修订之后，建立在 V02 规格上的目标以单目标门运行复核（`cargo xtask formal run --target`，经 `heavy.sh` 限流）。每次运行都构建全部 13 个登记规格并审计其登记定理，没有非标准公理，`failures` 为空；输入与对应提交的工作树逐字节相同。`cargo xtask formal receipt` 只因单目标运行不覆盖每个目标而报告 STALE，没有列出改变的输入。收据在 casxi-cas 工作树的 `artifacts/formal/runs/` 中。

| 运行 | 提交 | 目标 | 结果 | 变异 | 审计的规格定理 |
| --- | --- | --- | --- | --- | --- |
| `20261018T160456Z` | `1a07f20` | `univariate-arithmetic` | TARGET_VERIFIED | 37/37 被拒绝 | 1491 |
| `20261018T163732Z` | `1a07f20` | `monomial-orders` | TARGET_VERIFIED | 9/9 被拒绝 | 1491 |
| `20261018T164631Z` | `1a07f20` | `prime-field` | TARGET_VERIFIED | 4/4 被拒绝 | 1491 |
| `20261018T202615Z` | `abc7d44` | `univariate-arithmetic` | TARGET_VERIFIED | 37/37 被拒绝 | 1603 |
| `20261018T205656Z` | `abc7d44` | `monomial-orders` | TARGET_VERIFIED | 9/9 被拒绝 | 1603 |
| `20261018T210608Z` | `abc7d44` | `prime-field` | TARGET_VERIFIED | 4/4 被拒绝 | 1603 |
| `20261019T012413Z` | `445dfbc` | `univariate-arithmetic` | TARGET_VERIFIED | 37/37 被拒绝 | 1650 |
| `20261019T083313Z` | `8d1941a` | `univariate-arithmetic` | TARGET_VERIFIED | 37/37 被拒绝 | 1813 |
| `20261019T091645Z` | `8d1941a` | `monomial-orders` | TARGET_VERIFIED | 9/9 被拒绝 | 1813 |
| `20261019T092620Z` | `8d1941a` | `prime-field` | TARGET_VERIFIED | 4/4 被拒绝 | 1813 |
| `20261020T002052Z` | `5d17630` | `univariate-arithmetic` | TARGET_VERIFIED | 37/37 被拒绝 | 1839 |
| `20261020T013727Z` | `5d17630` | `monomial-orders` | TARGET_VERIFIED | 9/9 被拒绝 | 1839 |

`8d1941a` 的三次运行之后，`artifacts/formal/cargo-target`（约 20 GB）已删除；`5d17630` 的两次运行（UTC 时间 2026-10-20）之后同样删除（23 GB），运行目录为收据保留。`5d17630` 的两次运行审计的目标定理（167 与 46 条）的公理与 `8d1941a` 上的收据相同；`prime-field` 的证明不导入系数域规格，第四轮没有重跑。没有运行：包含全部目标的完整门与 `cargo xtask check`。

## 修改复核与合并

- 修改复核：一名独立代理复核第四轮（casxi-cas `5d17630`、本仓库 `ca746af`），重新编译第三次再审的全部探针并在库上运行每个新增的必须返回见证，结论为接受，只提三处计数与措辞的小问题，已在本仓库改正（新增声明按完整名为 53 个；映射对象的输入字节阈值比较的是 24 个案例；去掉一处重复的短语）。
- 变基与完整检查：分支先变基到 `main@9c108ee`，在 `9c14c37` 上 `cargo xtask check --slow` 九步通过（收据 `artifacts/validation/20261020T032213Z`，门运行 `20261020T033650Z` 为 `REQUIRED_TARGETS_VERIFIED`，七个目标 145 个变异全部被拒绝）。其间 `main` 又合并了 Binary64、Collections 与 Rewriting 的规格版本 2（PR #52，`17b4b19`，三者都导入 `Fields`），于是再变基到 `17b4b19`，登记表按条目合并后逐模块核对无误，并在顶端 `a92339d` 的干净工作树上重跑：`cargo xtask check --slow` 九步通过（收据 `artifacts/validation/20261020T064540Z`），门运行 `20261020T065611Z` 为 `REQUIRED_TARGETS_VERIFIED`。只有这一次检查绑定合并的源码。
- 合并：经 [PR #53](https://github.com/erthoaers/casxi-cas/pull/53) 合并（`882e1c9`），由代理在检查通过后按用户授权自行合并。
- 依赖任务的结案：cas/0.5/V02/T00 结案后，cas/0.5/F01/T02–T05 与 cas/0.5/V09/T00 的依赖全部结案，按负责人的指示一并记为 COMPLETE / PASS；cas/0.5/V08/T00 另有按用户决定 8 修订原子成本的结案条件，仍为 IN PROGRESS。负责人同时接受两项此前待确认的设计决定：素域除以零改报 `DivisionByZero`（F01/T02），块消元序的内层序固定为分次反字典序（F01/T04）。为 V08/T00 核对了复用的定义：`Fraction` 及其解释与引理、`ratBits`、`chargeMany` 及其三条引理、`WordModulus`、`primeInverse` 与 `primeInverse_mul` 在版本 2 中逐字未变。cas/0.5/V02/T01 的依赖也已结案，但版本 2 扩充了它的提取范围（多元有序除法、首一 GCD 与映射对象），这部分尚未开始，仍为 IN PROGRESS。

## 仍未解决

- 粗界仍粗：登记见证中无理路径的位数阈值约为库的 $12$ 至 $2000$ 倍（ $(\sqrt{2} + i) + (\sqrt{2} + i)$ 为 $19591$ 位对 $10$ 位），多元 GCD 分解路径的位数在核查的样本中至少为库的 $24.5$ 倍（见证 $\gcd(x + 1, x)$ 为 $1039$ 位对 $3$ 位）。负责人接受 $\sqrt{2} + \sqrt{3}$、 $3 + 4i$ 的最小多项式、 $1/(\sqrt{2} + i)$ 与 $(\sqrt{2} + i) + (\sqrt{2} + i)$ 的阈值高于默认的 $4096$ 位，默认上限下这些结果不被强制；收紧留给 cas/0.5/V02/T05，更紧的界需要消元多项式、其 Sturm 链与分解的值层闭式。
- 无理部分上的商与幂、带无理部分的值的最小多项式，以及非实且带无理部分的嵌入下的求值，既没有见证，也没有在陈述阈值上运行；取负、共轭、`norm_squared`、与 $i$ 之积、减 $i$ 与 `mathematically_equals` 在第三次再审中以陈述阈值运行过，库都返回，但没有登记的见证。两者都由 cas/0.5/V02/T05 核对。
- 分别构造的数域只有积与和的登记见证；`Polynomials.SeparateImplements` 也陈述差与商的义务，库对它们返回，但没有见证强制它们。
- 映射对象的库核对经公开的组合入口（`AlgebraicMatrix::convert` 与 `to_rational`、`FieldPolynomial::from_rational_polynomial`），映射本身的检查与组合入口的检查没有分开，抽样的阈值都一致。
- 按负责人的决定，跳过陈述为估计的检查的实现仍不能检出，只有上限测试能检出。
- 精化须证明陈述的界覆盖代码的检查（cas/0.5/V02/T02 与 V02/T05）；最深的步骤是 Euclid 余式的子结式表示、Cauchy 分离、Hadamard 与 Mignotte 界、素数的 Chebyshev 界，以及多元 GCD 分解路径的 Kronecker 解码与重组的界。
- 规格不能检出的变异与没有陈述的运算见提案的 [规格不能检出的变异](../../../docs/proposals/cas-coefficient-fields.md#规格不能检出的变异)。

## 状态

- cas/0.5/V02/T00：COMPLETE / PASS（验证结果指门的构建与公理审计；三次再审的结论分别记在上文）。
- cas/0.5/F01/T02–T05 与 cas/0.5/V09/T00：随之 COMPLETE / PASS；cas/0.5/V08/T00 仍为 IN PROGRESS（复用的定义已核对，待按用户决定 8 修订原子成本）；cas/0.5/V02/T01 仍为 IN PROGRESS（扩充的提取待做）。
- cas/0.5/V02/T05 不再受缺失度量阻塞，计划改为证明陈述的界覆盖代码的检查，并收紧负责人接受的高于默认上限的粗阈值；其余依赖不变。未同步 Linear。
