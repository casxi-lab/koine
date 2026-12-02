---
kind: research
date: 2026-10-13
---

# CAS 目标功能的理论基础与工程经验

整理日期：2026-10-13（America/Los_Angeles）。本文是 [CAS 目标功能全集](../../archive/plans/archive/cas-target-scope.md) 的研究总览：先给出对所有功能域都成立的工程经验，再索引每个域和横切前置工程的详细文档。域代号 A–Q、子功能编号与横切代号 X1–X8 沿用全集文档。

这一组文档是候选研究，不代表已采纳的算法选择或任何验收结论。纳入哪些功能以全集文档为准；详细文档负责说明每个子功能做什么、依据什么、怎样验证。文献按作者、题名和年份给出，整理时没有逐一在线核对各文献的版本、页码和链接，也没有审计任何参考实现的源码。示例中的公式与数值在撰写时用实现仓库固定参考环境里的 SymPy、mpmath、SciPy 做过核算，但没有经过独立复核。任务启动时须锁定参考版本、核对原文，并按 [CAS 交付计划](../../archive/plans/archive/cas.md#功能验收的共同要求) 的共同验收要求固定独立答案。

## 通用工程经验

以下经验对所有域成立，其中多数已经是现有实现的规则，列出是为了说明它们在更大范围内为什么仍然必要。

1. **表示先于算法**。先固定数学域、规范形、零与单位的约定和结果类型，再选算法。通用 CAS 的许多历史缺陷来自把不同域的对象塞进同一棵表达式树，再靠运行时猜测含义。
2. **零判定是瓶颈**。含指数、对数和三角函数的常数表达式是否为零一般不可判定（Richardson 1968）。任何需要判零的算法（消元主元、极限、积分的结构定理、级数首项）都必须为"无法判定"保留出路，不能把数值上接近零当作零。
3. **中间表达式膨胀**。有理数消元、结式、Groebner 基、Hermite 形都可能在输入和输出很小的情况下产生巨大的中间量。对策是无分式算法、模方法加中国剩余重建、求值插值，以及在增长发生之前检查预算。
4. **多值函数的一致性**。分支割线的位置和割线上的取值必须全库统一，并且符号化简、级数展开和数值求值三者要给出相同的值。分支不一致是其他 CAS 中最常见的错误来源之一。
5. **启发式结果必须后验验证**。积分结果求导回代、方程的解代回、分解结果重组、变换结果做逆变换或数值抽查。验证失败是内部错误，不能返回给用户。
6. **概率算法带证据标签**。可能素数、随机化的群算法、Monte Carlo 估计都不是证明，类型上要与确定性结果分开。
7. **预算检查点的粒度**。在可能增长之前计费，在内层循环以固定间隔轮询取消；对输出规模可预估的操作先做预检。嵌套调用共用同一个额度。
8. **参考对照的陷阱**。不同 CAS 对同一概念的约定不同：置换方向、因子形状、分位数定义、Fourier 归一化、谓词含义。对照前先把约定差异写下来，否则会把约定差异当成缺陷，或者把缺陷当成约定差异。
9. **测试以独立答案为主**。制造解、已知结构的构造、恒等式和性质测试优先于与参考 CAS 的字符串比较。基不唯一的结果用子空间、投影和恒等式验收。
10. **避免全局可变状态**。全局假设、全局缓存和全局精度设置使结果依赖调用历史，难以重放。假设、精度和设置都应是请求的显式输入。
11. **自动化简保持最小**。构造表达式时自动执行的变换越多，越难保证定义域条件不丢失，用户也越难预测结果形式。只自动执行无条件成立的规范化，其余由显式变换完成。
12. **快速算术有门槛**。次二次算法只有超过某个规模才更快，阈值随平台变化，必须实测确定；这部分归性能主线。现有大整数后端已有 Karatsuba 与 Toom-3 乘法，缺的是拟线性乘法、次二次 GCD 和多项式层的快速算法。

## 详细文档的统一栏目

每个功能域一份文档，开头是域概览和域内共同约定，结尾是域内依赖与建议顺序、未纳入的内容和参考文献。A 域超出 GitHub 对单份文档的公式渲染上限，A5–A11 另成一份，只含这些子功能及其参考文献。中间对每个子功能固定写八栏：

| 栏目 | 内容 |
| --- | --- |
| 功能描述 | 包含哪些函数、操作或对象；输入输出；数学语义、定义域、分支与退化情形；明确不做什么 |
| 示例 | 若干"输入与期望结果"，至少包含一个退化或不适用的情形 |
| 理论基础 | 所依赖的算法和定理、核心思想与关键步骤、复杂度与可判定性边界、文献 |
| 实际应用 | 教学与计算器场景、工程与科学计算场景，以及它在库内支撑哪些其他子功能 |
| 接口与结果 | 拟定的类型、操作、结果字段、状态枚举、保证等级；哪些是数学状态、哪些是错误 |
| 前置条件 | 依赖的已实现里程碑、横切工程和其他子功能 |
| 工程要点 | 实现顺序、已知陷阱、预算与取消的检查点、中间膨胀的风险、规模预期 |
| 验证方法 | 独立答案的来源、恒等式与性质测试、参考系统、必须覆盖的反例 |

横切前置工程的文档改用另一组栏目：目的与受益域、现状、方案对比、建议方案、工作内容、接口影响、理论基础、验收方法、风险与陷阱。

文档中的接口名称都是拟定的，实施时以契约文档为准。

## 详细文档索引

| 域 | 详细文档 | casxi-cas 页面 | 子功能数 | 主要内容 |
| --- | --- | --- | --- | --- |
| A 函数库与特殊函数 | [a-functions.md](cas-target/a-functions.md)、[a-special-functions.md](cas-target/a-special-functions.md) | `docs/domains/functions/README.md`、`docs/domains/special-functions/README.md` | 11 | 逐函数的定义、割线、特殊值、导数；分区数值算法与误差界；形式函数与保持算子 |
| B 化简改写与假设推理 | [b-simplification.md](cas-target/b-simplification.md) | `docs/domains/simplification/README.md` | 11 | 三类变换的划分与反例；三角、对数、根式化简；通用化简的度量与选优；三层零判定；假设扩展；规则语言；逐步推导 |
| C 符号微积分 | [c-symbolic-calculus.md](cas-target/c-symbolic-calculus.md) | `docs/domains/symbolic-calculus/README.md` | 8 | Risch 算法的流程与走查；Meijer G 方法；极限的最速变化项算法；广义级数；Gosper 与创造性伸缩；积分变换的约定 |
| D 方程不等式与递推 | [d-equations.md](cas-target/d-equations.md) | `docs/domains/equations/README.md` | 6 | 统一的解集代数；正维系统的两种表示；柱形代数分解三阶段；丢番图方程；递推方程 |
| E 符号微分方程 | [e-differential-equations.md](cas-target/e-differential-equations.md) | `docs/domains/differential-equations/README.md` | 9 | 方程输入与分类；逐方法的识别条件与求解步骤；Liouville 解；级数解；边值问题；限定偏微分方程 |
| F 代数结构与数论 | [f-algebra-number-theory.md](cas-target/f-algebra-number-theory.md) | `docs/domains/algebra-number-theory/README.md` | 9 | 有限域的表示与嵌入；理想运算的 Groebner 基算法；Hermite 与 Smith 形的约定和膨胀对策；数论函数；分解与素性证书；置换群 |
| G 线性代数补全 | [g-linear-algebra.md](cas-target/g-linear-algebra.md) | `docs/domains/linear-algebra/README.md` | 8 | 无分式消元与参数分支；矩阵束；其余分解与矩阵方程；稀疏方法；验证型数值结果 |
| H 向量微积分与张量 | [h-vector-tensor.md](cas-target/h-vector-tensor.md) | `docs/domains/vector-tensor/README.md` | 7 | 曲线坐标算子公式；场积分；数组与张量的区别；指标规范化；曲率计算；微分形式 |
| I 数值逼近求积与变换 | [i-numerical-approximation.md](cas-target/i-numerical-approximation.md) | `docs/domains/numerical-approximation/README.md` | 7 | 各插值与求积方法的适用场景和保证等级；自动微分；区间全局求根；序列加速；离散变换；浮点路径的语义 |
| J 优化 | [j-optimization.md](cas-target/j-optimization.md) | `docs/domains/optimization/README.md` | 7 | KKT 条件与约束规范；精确有理线性规划与证书；区间全局优化；符号最值；拟合扩展 |
| K 数值微分方程 | [k-numerical-differential-equations.md](cas-target/k-numerical-differential-equations.md) | `docs/domains/numerical-differential-equations/README.md` | 8 | 方法族与稳定性；事件与混合系统；微分指标与约化；边值问题；验证积分；伴随敏感度与延拓 |
| L 量纲单位与常数 | [l-units-constants.md](cas-target/l-units-constants.md) | `docs/domains/units-constants/README.md` | 7 | 量纲代数；单位库与同名异义单位；仿射温标与对数单位；带版次的常数；不确定度传播；单位感知的上层运算 |
| M 数据概率与统计 | [m-statistics.md](cas-target/m-statistics.md) | `docs/domains/statistics/README.md` | 8 | 多定义统计量的显式变体；逐分布的函数与算法；可重现随机流；区间与检验的假设、统计量与算例；回归与验证数据集 |
| N 金融与日期计算 | [n-finance-dates.md](cas-target/n-finance-dates.md) | `docs/domains/finance-dates/README.md` | 6 | 资金时间价值方程；全部内部收益率与多解算例；摊还与舍入；日计数约定 |
| O 语言集合类型与工作流 | [o-language-workflow.md](cas-target/o-language-workflow.md) | `docs/domains/language-workflow/README.md` | 8 | 集合值语义；受预算的控制流；模块与库；反应式依赖与事务；持久化；作业模型；设置上下文 |
| P 表达序列化与互操作 | [p-interchange.md](cas-target/p-interchange.md) | `docs/domains/interchange/README.md` | 8 | 表现型与内容型标记；结构化输入；稳定编码的对外语义；跨进程协议；Python 绑定；编译求值；可检查证书 |
| Q 图形与几何计算内核 | [q-graphics-geometry.md](cas-target/q-graphics-geometry.md) | `docs/domains/graphics-geometry/README.md` | 7 | 可靠采样与连续性证据；图形分析的分层保证；三维与方向场数据；精确几何内核与定理证明的非退化条件 |
| X 横切前置工程 | [x-cross-cutting.md](cas-target/x-cross-cutting.md) | `docs/domains/cross-cutting/README.md` | 8 项 | 每项工程的现状核实、方案对比、建议方案、工作内容分解、接口影响、验收方法与风险 |

## 使用方式

- **关于独立参考**：自 2026-10-14 起 casxi-cas 的测试不再使用外部参考系统（见 [ADR-0011](../decisions/0011-cas-documentation-and-testing-conventions.md)）。各详细文档中"验证方法"与"独立参考"所列的参考系统只作设计与研究时的对照，不作为测试依据。

- **决定做哪个域**：先读全集文档的总览、依赖关系和决定事项，再读目标域详细文档的域概览与域内依赖一节。
- **拆分里程碑**：以详细文档中的子功能为单位，结合"前置条件"确定顺序；每个任务的验收条件可以直接从"功能描述""示例"和"验证方法"三栏整理出来。登记时遵守全集文档"从全集到里程碑"一节。
- **启动实现**：先核对"理论基础"所列文献的原文并锁定参考版本，再把"接口与结果"中的拟定名称落实为实现仓库的契约文档。
- **写 casxi-cas 域页面**：casxi-cas 的 `docs/domains/<域>/README.md` 由这一组文档整理而来，用英文完整描述每个域的功能；本组文档作为背景保留，不随之改写。域页面不出现研究编号、里程碑编号和其他规划编号，改写时使用 [研究编号与 casxi-cas 章节](#研究编号与-casxi-cas-章节)、[归档里程碑与功能 ID](#归档里程碑与功能-id) 和 [其他规划引用](#其他规划引用) 三节的对照。
- **发现出入**：详细文档与全集文档不一致时以全集文档为准并修正详细文档；实现现状与文档描述不一致时以实现仓库的契约文档为准。

## 研究编号与 casxi-cas 章节

casxi-cas 的 `docs/domains/` 为每个研究文件建一个域目录，目录名是去掉字母前缀的文件名，例如 `b-simplification.md` 对应 `simplification/`。A 域受公式渲染上限所限分为 `functions/` 与 `special-functions/` 两个目录，横切前置工程对应 `cross-cutting/`，共 19 个目录。每个目录的 `README.md` 用英文完整描述该域的功能，不出现研究编号、里程碑编号或其他规划编号。本节与后两节给出改写所需的对照。

- **路径**：表中不以 `docs/` 开头的 casxi-cas 路径相对于 casxi-cas 的 `docs/domains/`，以 `docs/` 开头的相对于 casxi-cas 根目录。本仓库的检查脚本不能检查跨仓库路径，所以这些路径只写代码格式。
- **锚点**：域页面的章节标题是固定的英文标题。锚点按 casxi-cas `cargo xtask docs check` 的规则生成：转为小写，只保留字母、数字、空格、连字符与下划线，再把空格换成连字符；重名标题不加序号后缀，所以同一页的标题互不相同。
- **链接写法**：在域页面中，同一页的章节写 `#<锚点>`，其他域写 `../<域>/README.md#<锚点>`，横切组件写 `../cross-cutting/<组件>/<文件>.md`，功能文档写 `../../features/<大类>/<名称>.md`。
- **以字母指域**：研究中的“A 域”“F 域”等按[详细文档索引](#详细文档索引)的“casxi-cas 页面”列改写。整个 A 域指 `functions/README.md`，A5–A11 指 `special-functions/README.md`。

### 研究栏目与域页面的部分

| 研究文档 | 域页面 `README.md` |
| --- | --- |
| 域概览 | Overview |
| 域内共同约定 | Conventions；所有域共同的约定链接 `README.md#shared-conventions`，组件的规则链接该组件的 `contract.md` |
| 每个子功能 | 一个固定标题的二级章节（见[子功能编号](#子功能编号)），并在 Feature index 中占一行；子功能的七个部分（Description、Theory、Applications、Interface、Prerequisites、Engineering notes、Verification）是章节内的加粗标签，不另设标题 |
| 功能描述 | Description，去掉“当前基础”一段 |
| 示例 | 不写入；已测试的例子属于功能文档，界定语义所需的公式可以留在 Description |
| 理论基础 | Theory |
| 实际应用 | Applications |
| 接口与结果 | Interface；代码格式只用于已存在的项，拟定名称按作用描述 |
| 前置条件 | Prerequisites，其中的编号按本节与后两节改写 |
| 工程要点 | Engineering notes，去掉实施顺序 |
| 验证方法 | Verification，去掉参考系统；参考系统只能作为文献或设计对照出现在 Theory 与 References |
| 域内依赖与建议顺序 | Dependencies，去掉顺序 |
| 未纳入本域的内容 | Exclusions |
| 参考文献 | References |
| 横切文档每项工程的栏目 | `cross-cutting/README.md` 中该组件一节的七个部分，写到摘要层次，Description 写明受益的域；“现状”“方案对比”“工作内容”不写入 |

`a-special-functions.md` 没有域概览、共同约定和域内依赖：`special-functions/README.md` 的 Overview 另写简短概览，Conventions 链接 functions 的约定，Dependencies 取自 `a-functions.md` 的[域内依赖与建议顺序](cas-target/a-functions.md#域内依赖与建议顺序)。

### 子功能编号

“研究小节”链接研究文件中的子功能，“章节标题”是 casxi-cas 域页面中该子功能的二级标题。

| 编号 | 研究小节 | 章节标题 | casxi-cas 位置 |
| --- | --- | --- | --- |
| A1 | [初等函数补全](cas-target/a-functions.md#a1-初等函数补全) | Elementary functions | `functions/README.md#elementary-functions` |
| A2 | [离散与分布函数](cas-target/a-functions.md#a2-离散与分布函数) | Discrete and distribution functions | `functions/README.md#discrete-and-distribution-functions` |
| A3 | [Γ 族](cas-target/a-functions.md#a3-γ-族) | Gamma family | `functions/README.md#gamma-family` |
| A4 | [误差与指数积分族](cas-target/a-functions.md#a4-误差与指数积分族) | Error and exponential integrals | `functions/README.md#error-and-exponential-integrals` |
| A5 | [Bessel 族](cas-target/a-special-functions.md#a5-bessel-族) | Bessel family | `special-functions/README.md#bessel-family` |
| A6 | [椭圆函数](cas-target/a-special-functions.md#a6-椭圆函数) | Elliptic functions | `special-functions/README.md#elliptic-functions` |
| A7 | [超几何族](cas-target/a-special-functions.md#a7-超几何族) | Hypergeometric family | `special-functions/README.md#hypergeometric-family` |
| A8 | [ζ 与多重对数](cas-target/a-special-functions.md#a8-ζ-与多重对数) | Zeta functions and polylogarithms | `special-functions/README.md#zeta-functions-and-polylogarithms` |
| A9 | [Lambert W](cas-target/a-special-functions.md#a9-lambert-w) | Lambert W | `special-functions/README.md#lambert-w` |
| A10 | [正交多项式](cas-target/a-special-functions.md#a10-正交多项式) | Orthogonal polynomials | `special-functions/README.md#orthogonal-polynomials` |
| A11 | [形式函数与保持算子](cas-target/a-special-functions.md#a11-形式函数与保持算子) | Formal functions and held operators | `special-functions/README.md#formal-functions-and-held-operators` |
| B1 | [具名规范形](cas-target/b-simplification.md#b1-具名规范形) | Named canonical forms | `simplification/README.md#named-canonical-forms` |
| B2 | [三角与双曲化简](cas-target/b-simplification.md#b2-三角与双曲化简) | Trigonometric and hyperbolic simplification | `simplification/README.md#trigonometric-and-hyperbolic-simplification` |
| B3 | [指数对数与幂](cas-target/b-simplification.md#b3-指数对数与幂) | Exponentials, logarithms and powers | `simplification/README.md#exponentials-logarithms-and-powers` |
| B4 | [根式与代数数](cas-target/b-simplification.md#b4-根式与代数数) | Radicals and algebraic numbers | `simplification/README.md#radicals-and-algebraic-numbers` |
| B5 | [特殊函数恒等式](cas-target/b-simplification.md#b5-特殊函数恒等式) | Special-function identities | `simplification/README.md#special-function-identities` |
| B6 | [目标改写](cas-target/b-simplification.md#b6-目标改写) | Target rewriting | `simplification/README.md#target-rewriting` |
| B7 | [通用化简](cas-target/b-simplification.md#b7-通用化简) | General simplification | `simplification/README.md#general-simplification` |
| B8 | [零判定与恒等检验](cas-target/b-simplification.md#b8-零判定与恒等检验) | Zero testing and identity checking | `simplification/README.md#zero-testing-and-identity-checking` |
| B9 | [假设推理扩展](cas-target/b-simplification.md#b9-假设推理扩展) | Assumption reasoning | `simplification/README.md#assumption-reasoning` |
| B10 | [用户规则与模式匹配](cas-target/b-simplification.md#b10-用户规则与模式匹配) | User rules and pattern matching | `simplification/README.md#user-rules-and-pattern-matching` |
| B11 | [逐步推导](cas-target/b-simplification.md#b11-逐步推导) | Step-by-step derivations | `simplification/README.md#step-by-step-derivations` |
| C1 | [不定积分](cas-target/c-symbolic-calculus.md#c1-不定积分) | Indefinite integration | `symbolic-calculus/README.md#indefinite-integration` |
| C2 | [定积分](cas-target/c-symbolic-calculus.md#c2-定积分) | Definite integration | `symbolic-calculus/README.md#definite-integration` |
| C3 | [极限](cas-target/c-symbolic-calculus.md#c3-极限) | Limits | `symbolic-calculus/README.md#limits` |
| C4 | [级数](cas-target/c-symbolic-calculus.md#c4-级数) | Series | `symbolic-calculus/README.md#series` |
| C5 | [求和与乘积](cas-target/c-symbolic-calculus.md#c5-求和与乘积) | Sums and products | `symbolic-calculus/README.md#sums-and-products` |
| C6 | [积分变换](cas-target/c-symbolic-calculus.md#c6-积分变换) | Integral transforms | `symbolic-calculus/README.md#integral-transforms` |
| C7 | [微分补全](cas-target/c-symbolic-calculus.md#c7-微分补全) | Further differentiation | `symbolic-calculus/README.md#further-differentiation` |
| C8 | [奇点分析](cas-target/c-symbolic-calculus.md#c8-奇点分析) | Singularity analysis | `symbolic-calculus/README.md#singularity-analysis` |
| D1 | [超越方程](cas-target/d-equations.md#d1-超越方程) | Transcendental equations | `equations/README.md#transcendental-equations` |
| D2 | [多项式系统](cas-target/d-equations.md#d2-多项式系统) | Polynomial systems | `equations/README.md#polynomial-systems` |
| D3 | [不等式与量词消去](cas-target/d-equations.md#d3-不等式与量词消去) | Inequalities and quantifier elimination | `equations/README.md#inequalities-and-quantifier-elimination` |
| D4 | [丢番图方程](cas-target/d-equations.md#d4-丢番图方程) | Diophantine equations | `equations/README.md#diophantine-equations` |
| D5 | [递推方程](cas-target/d-equations.md#d5-递推方程) | Recurrence equations | `equations/README.md#recurrence-equations` |
| D6 | [反函数与解的后处理](cas-target/d-equations.md#d6-反函数与解的后处理) | Inverse functions and solution post-processing | `equations/README.md#inverse-functions-and-solution-post-processing` |
| E1 | [方程输入与分类](cas-target/e-differential-equations.md#e1-方程输入与分类) | Equation input and classification | `differential-equations/README.md#equation-input-and-classification` |
| E2 | [一阶方程](cas-target/e-differential-equations.md#e2-一阶方程) | First-order equations | `differential-equations/README.md#first-order-equations` |
| E3 | [高阶线性方程](cas-target/e-differential-equations.md#e3-高阶线性方程) | Higher-order linear equations | `differential-equations/README.md#higher-order-linear-equations` |
| E4 | [可降阶的非线性方程](cas-target/e-differential-equations.md#e4-可降阶的非线性方程) | Reducible nonlinear equations | `differential-equations/README.md#reducible-nonlinear-equations` |
| E5 | [线性方程组](cas-target/e-differential-equations.md#e5-线性方程组) | Linear systems | `differential-equations/README.md#linear-systems` |
| E6 | [变换法](cas-target/e-differential-equations.md#e6-变换法) | Transform methods | `differential-equations/README.md#transform-methods` |
| E7 | [边值与本征问题](cas-target/e-differential-equations.md#e7-边值与本征问题) | Boundary-value and eigenvalue problems | `differential-equations/README.md#boundary-value-and-eigenvalue-problems` |
| E8 | [限定偏微分方程](cas-target/e-differential-equations.md#e8-限定偏微分方程) | Restricted partial differential equations | `differential-equations/README.md#restricted-partial-differential-equations` |
| E9 | [解的性质](cas-target/e-differential-equations.md#e9-解的性质) | Solution properties | `differential-equations/README.md#solution-properties` |
| F1 | [有限域](cas-target/f-algebra-number-theory.md#f1-有限域) | Finite fields | `algebra-number-theory/README.md#finite-fields` |
| F2 | [一般系数域上的多项式](cas-target/f-algebra-number-theory.md#f2-一般系数域上的多项式) | Polynomials over general coefficient domains | `algebra-number-theory/README.md#polynomials-over-general-coefficient-domains` |
| F3 | [理想与簇](cas-target/f-algebra-number-theory.md#f3-理想与簇) | Ideals and varieties | `algebra-number-theory/README.md#ideals-and-varieties` |
| F4 | [整环上的矩阵与格](cas-target/f-algebra-number-theory.md#f4-整环上的矩阵与格) | Matrices and lattices over integral domains | `algebra-number-theory/README.md#matrices-and-lattices-over-integral-domains` |
| F5 | [数论函数](cas-target/f-algebra-number-theory.md#f5-数论函数) | Number-theoretic functions | `algebra-number-theory/README.md#number-theoretic-functions` |
| F6 | [整数分解与素性证明](cas-target/f-algebra-number-theory.md#f6-整数分解与素性证明) | Integer factorization and primality certificates | `algebra-number-theory/README.md#integer-factorization-and-primality-certificates` |
| F7 | [组合](cas-target/f-algebra-number-theory.md#f7-组合) | Combinatorics | `algebra-number-theory/README.md#combinatorics` |
| F8 | [置换群](cas-target/f-algebra-number-theory.md#f8-置换群) | Permutation groups | `algebra-number-theory/README.md#permutation-groups` |
| F9 | [布尔代数与逻辑](cas-target/f-algebra-number-theory.md#f9-布尔代数与逻辑) | Boolean algebra and logic | `algebra-number-theory/README.md#boolean-algebra-and-logic` |
| G1 | [参数与符号矩阵的谱](cas-target/g-linear-algebra.md#g1-参数与符号矩阵的谱) | Spectra of parameter and symbolic matrices | `linear-algebra/README.md#spectra-of-parameter-and-symbolic-matrices` |
| G2 | [广义特征问题](cas-target/g-linear-algebra.md#g2-广义特征问题) | Generalized eigenproblems | `linear-algebra/README.md#generalized-eigenproblems` |
| G3 | [其余分解与矩阵方程](cas-target/g-linear-algebra.md#g3-其余分解与矩阵方程) | Further decompositions and matrix equations | `linear-algebra/README.md#further-decompositions-and-matrix-equations` |
| G4 | [多项式与有理函数矩阵](cas-target/g-linear-algebra.md#g4-多项式与有理函数矩阵) | Polynomial and rational-function matrices | `linear-algebra/README.md#polynomial-and-rational-function-matrices` |
| G5 | [大规模稀疏](cas-target/g-linear-algebra.md#g5-大规模稀疏) | Large sparse problems | `linear-algebra/README.md#large-sparse-problems` |
| G6 | [结构化矩阵](cas-target/g-linear-algebra.md#g6-结构化矩阵) | Structured matrices | `linear-algebra/README.md#structured-matrices` |
| G7 | [向量空间与线性映射](cas-target/g-linear-algebra.md#g7-向量空间与线性映射) | Vector spaces and linear maps | `linear-algebra/README.md#vector-spaces-and-linear-maps` |
| G8 | [验证型数值结果](cas-target/g-linear-algebra.md#g8-验证型数值结果) | Verified numerical results | `linear-algebra/README.md#verified-numerical-results` |
| H1 | [坐标系](cas-target/h-vector-tensor.md#h1-坐标系) | Coordinate systems | `vector-tensor/README.md#coordinate-systems` |
| H2 | [微分算子](cas-target/h-vector-tensor.md#h2-微分算子) | Differential operators | `vector-tensor/README.md#differential-operators` |
| H3 | [场积分](cas-target/h-vector-tensor.md#h3-场积分) | Field integrals | `vector-tensor/README.md#field-integrals` |
| H4 | [多维数组](cas-target/h-vector-tensor.md#h4-多维数组) | Multidimensional arrays | `vector-tensor/README.md#multidimensional-arrays` |
| H5 | [张量代数](cas-target/h-vector-tensor.md#h5-张量代数) | Tensor algebra | `vector-tensor/README.md#tensor-algebra` |
| H6 | [微分几何](cas-target/h-vector-tensor.md#h6-微分几何) | Differential geometry | `vector-tensor/README.md#differential-geometry` |
| H7 | [微分形式](cas-target/h-vector-tensor.md#h7-微分形式) | Differential forms | `vector-tensor/README.md#differential-forms` |
| I1 | [插值与逼近](cas-target/i-numerical-approximation.md#i1-插值与逼近) | Interpolation and approximation | `numerical-approximation/README.md#interpolation-and-approximation` |
| I2 | [求积](cas-target/i-numerical-approximation.md#i2-求积) | Quadrature | `numerical-approximation/README.md#quadrature` |
| I3 | [数值微分](cas-target/i-numerical-approximation.md#i3-数值微分) | Numerical differentiation | `numerical-approximation/README.md#numerical-differentiation` |
| I4 | [标量求根与极值](cas-target/i-numerical-approximation.md#i4-标量求根与极值) | Scalar root finding and extrema | `numerical-approximation/README.md#scalar-root-finding-and-extrema` |
| I5 | [序列与级数](cas-target/i-numerical-approximation.md#i5-序列与级数) | Sequences and series | `numerical-approximation/README.md#sequences-and-series` |
| I6 | [离散变换](cas-target/i-numerical-approximation.md#i6-离散变换) | Discrete transforms | `numerical-approximation/README.md#discrete-transforms` |
| I7 | [机器浮点路径](cas-target/i-numerical-approximation.md#i7-机器浮点路径) | Machine floating-point path | `numerical-approximation/README.md#machine-floating-point-path` |
| J1 | [约束非线性规划](cas-target/j-optimization.md#j1-约束非线性规划) | Constrained nonlinear programming | `optimization/README.md#constrained-nonlinear-programming` |
| J2 | [无导数与大规模](cas-target/j-optimization.md#j2-无导数与大规模) | Derivative-free and large-scale methods | `optimization/README.md#derivative-free-and-large-scale-methods` |
| J3 | [线性与二次规划](cas-target/j-optimization.md#j3-线性与二次规划) | Linear and quadratic programming | `optimization/README.md#linear-and-quadratic-programming` |
| J4 | [整数规划](cas-target/j-optimization.md#j4-整数规划) | Integer programming | `optimization/README.md#integer-programming` |
| J5 | [全局优化](cas-target/j-optimization.md#j5-全局优化) | Global optimization | `optimization/README.md#global-optimization` |
| J6 | [符号最值](cas-target/j-optimization.md#j6-符号最值) | Symbolic extrema | `optimization/README.md#symbolic-extrema` |
| J7 | [拟合扩展](cas-target/j-optimization.md#j7-拟合扩展) | Fitting extensions | `optimization/README.md#fitting-extensions` |
| K1 | [方法族补全](cas-target/k-numerical-differential-equations.md#k1-方法族补全) | Method families | `numerical-differential-equations/README.md#method-families` |
| K2 | [事件与不连续](cas-target/k-numerical-differential-equations.md#k2-事件与不连续) | Events and discontinuities | `numerical-differential-equations/README.md#events-and-discontinuities` |
| K3 | [微分代数方程](cas-target/k-numerical-differential-equations.md#k3-微分代数方程) | Differential-algebraic equations | `numerical-differential-equations/README.md#differential-algebraic-equations` |
| K4 | [边值问题](cas-target/k-numerical-differential-equations.md#k4-边值问题) | Boundary-value problems | `numerical-differential-equations/README.md#boundary-value-problems` |
| K5 | [验证积分](cas-target/k-numerical-differential-equations.md#k5-验证积分) | Verified integration | `numerical-differential-equations/README.md#verified-integration` |
| K6 | [敏感度与延拓](cas-target/k-numerical-differential-equations.md#k6-敏感度与延拓) | Sensitivities and continuation | `numerical-differential-equations/README.md#sensitivities-and-continuation` |
| K7 | [限定偏微分方程](cas-target/k-numerical-differential-equations.md#k7-限定偏微分方程) | Restricted partial differential equations | `numerical-differential-equations/README.md#restricted-partial-differential-equations` |
| K8 | [动力系统分析](cas-target/k-numerical-differential-equations.md#k8-动力系统分析) | Dynamical-systems analysis | `numerical-differential-equations/README.md#dynamical-systems-analysis` |
| L1 | [量纲系统](cas-target/l-units-constants.md#l1-量纲系统) | Dimension system | `units-constants/README.md#dimension-system` |
| L2 | [单位库](cas-target/l-units-constants.md#l2-单位库) | Unit library | `units-constants/README.md#unit-library` |
| L3 | [量值运算](cas-target/l-units-constants.md#l3-量值运算) | Quantity arithmetic | `units-constants/README.md#quantity-arithmetic` |
| L4 | [仿射与对数单位](cas-target/l-units-constants.md#l4-仿射与对数单位) | Affine and logarithmic units | `units-constants/README.md#affine-and-logarithmic-units` |
| L5 | [常数库](cas-target/l-units-constants.md#l5-常数库) | Constant library | `units-constants/README.md#constant-library` |
| L6 | [不确定度传播](cas-target/l-units-constants.md#l6-不确定度传播) | Uncertainty propagation | `units-constants/README.md#uncertainty-propagation` |
| L7 | [单位感知的上层运算](cas-target/l-units-constants.md#l7-单位感知的上层运算) | Unit-aware operations | `units-constants/README.md#unit-aware-operations` |
| M1 | [数据值](cas-target/m-statistics.md#m1-数据值) | Data values | `statistics/README.md#data-values` |
| M2 | [描述统计](cas-target/m-statistics.md#m2-描述统计) | Descriptive statistics | `statistics/README.md#descriptive-statistics` |
| M3 | [分布库](cas-target/m-statistics.md#m3-分布库) | Distribution library | `statistics/README.md#distribution-library` |
| M4 | [符号概率](cas-target/m-statistics.md#m4-符号概率) | Symbolic probability | `statistics/README.md#symbolic-probability` |
| M5 | [随机数与模拟](cas-target/m-statistics.md#m5-随机数与模拟) | Random numbers and simulation | `statistics/README.md#random-numbers-and-simulation` |
| M6 | [估计与区间](cas-target/m-statistics.md#m6-估计与区间) | Estimation and intervals | `statistics/README.md#estimation-and-intervals` |
| M7 | [假设检验](cas-target/m-statistics.md#m7-假设检验) | Hypothesis tests | `statistics/README.md#hypothesis-tests` |
| M8 | [回归与模型](cas-target/m-statistics.md#m8-回归与模型) | Regression and models | `statistics/README.md#regression-and-models` |
| N1 | [资金时间价值](cas-target/n-finance-dates.md#n1-资金时间价值) | Time value of money | `finance-dates/README.md#time-value-of-money` |
| N2 | [现金流指标](cas-target/n-finance-dates.md#n2-现金流指标) | Cash-flow measures | `finance-dates/README.md#cash-flow-measures` |
| N3 | [摊还与折旧](cas-target/n-finance-dates.md#n3-摊还与折旧) | Amortization and depreciation | `finance-dates/README.md#amortization-and-depreciation` |
| N4 | [利率换算](cas-target/n-finance-dates.md#n4-利率换算) | Interest-rate conversion | `finance-dates/README.md#interest-rate-conversion` |
| N5 | [债券基础](cas-target/n-finance-dates.md#n5-债券基础) | Bond basics | `finance-dates/README.md#bond-basics` |
| N6 | [日期与日计数](cas-target/n-finance-dates.md#n6-日期与日计数) | Dates and day counts | `finance-dates/README.md#dates-and-day-counts` |
| O1 | [集合值](cas-target/o-language-workflow.md#o1-集合值) | Collection values | `language-workflow/README.md#collection-values` |
| O2 | [控制流](cas-target/o-language-workflow.md#o2-控制流) | Control flow | `language-workflow/README.md#control-flow` |
| O3 | [函数抽象](cas-target/o-language-workflow.md#o3-函数抽象) | Function abstraction | `language-workflow/README.md#function-abstraction` |
| O4 | [模块与库](cas-target/o-language-workflow.md#o4-模块与库) | Modules and libraries | `language-workflow/README.md#modules-and-libraries` |
| O5 | [反应式依赖](cas-target/o-language-workflow.md#o5-反应式依赖) | Reactive dependencies | `language-workflow/README.md#reactive-dependencies` |
| O6 | [持久化与会话](cas-target/o-language-workflow.md#o6-持久化与会话) | Persistence and sessions | `language-workflow/README.md#persistence-and-sessions` |
| O7 | [作业模型](cas-target/o-language-workflow.md#o7-作业模型) | Job model | `language-workflow/README.md#job-model` |
| O8 | [设置上下文](cas-target/o-language-workflow.md#o8-设置上下文) | Settings context | `language-workflow/README.md#settings-context` |
| P1 | [结构化输出](cas-target/p-interchange.md#p1-结构化输出) | Structured output | `interchange/README.md#structured-output` |
| P2 | [结构化输入](cas-target/p-interchange.md#p2-结构化输入) | Structured input | `interchange/README.md#structured-input` |
| P3 | [稳定值编码](cas-target/p-interchange.md#p3-稳定值编码) | Stable value encoding | `interchange/README.md#stable-value-encoding` |
| P4 | [跨进程协议](cas-target/p-interchange.md#p4-跨进程协议) | Inter-process protocol | `interchange/README.md#inter-process-protocol` |
| P5 | [语言绑定](cas-target/p-interchange.md#p5-语言绑定) | Language bindings | `interchange/README.md#language-bindings` |
| P6 | [编译求值与代码生成](cas-target/p-interchange.md#p6-编译求值与代码生成) | Compiled evaluation and code generation | `interchange/README.md#compiled-evaluation-and-code-generation` |
| P7 | [可检查证书](cas-target/p-interchange.md#p7-可检查证书) | Checkable certificates | `interchange/README.md#checkable-certificates` |
| P8 | [外部数据](cas-target/p-interchange.md#p8-外部数据) | External data | `interchange/README.md#external-data` |
| Q1 | [可靠采样](cas-target/q-graphics-geometry.md#q1-可靠采样) | Reliable sampling | `graphics-geometry/README.md#reliable-sampling` |
| Q2 | [曲线与区域](cas-target/q-graphics-geometry.md#q2-曲线与区域) | Curves and regions | `graphics-geometry/README.md#curves-and-regions` |
| Q3 | [图形分析](cas-target/q-graphics-geometry.md#q3-图形分析) | Graph analysis | `graphics-geometry/README.md#graph-analysis` |
| Q4 | [三维采样](cas-target/q-graphics-geometry.md#q4-三维采样) | Three-dimensional sampling | `graphics-geometry/README.md#three-dimensional-sampling` |
| Q5 | [微分方程图形数据](cas-target/q-graphics-geometry.md#q5-微分方程图形数据) | Differential-equation plot data | `graphics-geometry/README.md#differential-equation-plot-data` |
| Q6 | [统计图数据](cas-target/q-graphics-geometry.md#q6-统计图数据) | Statistical plot data | `graphics-geometry/README.md#statistical-plot-data` |
| Q7 | [精确几何内核](cas-target/q-graphics-geometry.md#q7-精确几何内核) | Exact geometry kernel | `graphics-geometry/README.md#exact-geometry-kernel` |

### 横切代号与组件

横切前置工程在 casxi-cas 是 `cross-cutting/` 下的组件。组件目录名取该组件契约在 casxi-cas 的名称，例如重写引擎是 `rewriting`；每个目录有 `requirements.md`、`specification.md`、`proof.md` 与 `contract.md`。需求编号（如 `RW-R01`）是组件内的标签，可以在 casxi-cas 中使用。请求预算没有研究代号，来自全集的接口约定与横切文档的共同原则，是第九个组件。“用户侧章节”是组件面向用户的一面所在的域章节，那里链接组件的契约而不重述。表的顺序与 `cross-cutting/README.md` 的章节顺序相同。

| 代号 | 研究小节 | 组件目录 | 域页面章节 | 用户侧章节 | 提案记录 |
| --- | --- | --- | --- | --- | --- |
| 无 | [共同原则](cas-target/x-cross-cutting.md#共同原则)中的请求预算与取消；全集的[沿用现有约定](../../archive/plans/archive/cas-target-scope.md#沿用现有约定) | `cross-cutting/context-budget/` | `cross-cutting/README.md#context-budget` | 无 | [CAS-CTX-001](../../archive/docs/proposals/cas-context-budget.md) |
| X1 | [系数域抽象](cas-target/x-cross-cutting.md#x1-系数域抽象) | `cross-cutting/coefficient-fields/` | `cross-cutting/README.md#coefficient-fields` | `algebra-number-theory/README.md#polynomials-over-general-coefficient-domains` | [CAS-FIELD-001](../../archive/docs/proposals/cas-coefficient-fields.md) |
| X2 | [函数注册表](cas-target/x-cross-cutting.md#x2-函数注册表) | `cross-cutting/function-registry/` | `cross-cutting/README.md#function-registry` | `functions/README.md#conventions`、`special-functions/README.md#conventions` | [CAS-FUNC-001](../../archive/docs/proposals/cas-function-registry.md) |
| X3 | [特殊函数数值内核](cas-target/x-cross-cutting.md#x3-特殊函数数值内核) | `cross-cutting/numerical-evaluators/` | `cross-cutting/README.md#numerical-evaluators` | `functions/README.md#conventions`、`special-functions/README.md#conventions` | [CAS-NUM-001](../../archive/docs/proposals/cas-numerical-evaluation.md) |
| X4 | [重写引擎](cas-target/x-cross-cutting.md#x4-重写引擎) | `cross-cutting/rewriting/` | `cross-cutting/README.md#rewriting` | `simplification/README.md#user-rules-and-pattern-matching` | [CAS-REWRITE-001](../../archive/docs/proposals/cas-rewrite-engine.md) |
| X5 | [集合值与受控迭代](cas-target/x-cross-cutting.md#x5-集合值与受控迭代) | `cross-cutting/collections/` | `cross-cutting/README.md#collections` | `language-workflow/README.md#collection-values`、`language-workflow/README.md#control-flow` | [CAS-COLL-001](../../archive/docs/proposals/cas-collections.md) |
| X6 | [机器浮点路径](cas-target/x-cross-cutting.md#x6-机器浮点路径) | `cross-cutting/binary64/` | `cross-cutting/README.md#binary64` | `numerical-approximation/README.md#machine-floating-point-path` | [CAS-FLOAT-001](../../archive/docs/proposals/cas-binary64.md) |
| X7 | [稳定值编码](cas-target/x-cross-cutting.md#x7-稳定值编码) | `cross-cutting/stable-encoding/` | `cross-cutting/README.md#stable-encoding` | `interchange/README.md#stable-value-encoding` | [CAS-ENC-001](../../archive/docs/proposals/cas-stable-encoding.md) |
| X8 | [渐近快速算术](cas-target/x-cross-cutting.md#x8-渐近快速算术) | `cross-cutting/fast-arithmetic/` | `cross-cutting/README.md#fast-arithmetic` | `algebra-number-theory/README.md#polynomials-over-general-coefficient-domains` | [CAS-FAST-001](../../archive/docs/proposals/cas-fast-arithmetic.md) |

- **工程之间的依赖**：横切文档的[八项工程之间的依赖与建议顺序](cas-target/x-cross-cutting.md#八项工程之间的依赖与建议顺序)写进 `cross-cutting/README.md` 各节的 Prerequisites 与该页的 Dependencies，不写顺序。

## 归档里程碑与功能 ID

研究文档用归档编号 cas/F00–F40 指称已交付的功能，共 547 处，其中 497 处在“前置条件”，35 处在“域内依赖与建议顺序”，其余在验证方法等栏目。归档的[功能计划](../../archive/plans/archive/cas-features.md)已经冻结，归档里程碑与 casxi-cas 功能的对应记在本表。功能 ID `cas.<大类>.<名称>` 对应 casxi-cas 的功能文档 `docs/features/<大类>/<名称>.md`。域页面的 Prerequisites 链接该文档，链接文字用功能 ID；实现状态以功能文档的 `status` 为准，域页面不另写。

- **一个里程碑对应几项功能**：按研究在编号后括注的用途选择，表中按用途列出。
- **编号范围**：`a-functions.md` 的域外前置条件写作 cas/F18–F22，按 cas/F18、cas/F19、cas/F20、cas/F21、cas/F22 各自的功能展开。
- **与子功能编号区分**：F1–F9 是 F 域（代数结构与数论）的子功能编号，与归档编号 cas/F01–F09 无关；只有带 `cas/` 前缀的编号查本表。
- **未被引用的编号**：研究没有引用 cas/F09、cas/F10、cas/F23 与 cas/F40，表中仍列出，使编号完整。cas/F09、cas/F23 与 cas/F40 是联合验收里程碑，没有独立的功能。

| 归档编号 | 成果 | casxi-cas 功能 ID |
| --- | --- | --- |
| cas/F00 | 普通 Rust 主机数学基础 | 精确有理数与精确求值：`cas.core.exact-arithmetic`；表达式语法与解析器：`cas.core.parsing`；单变量多项式与展开：`cas.algebra.polynomials`；多项式求导：`cas.algebra.polynomial-calculus`；请求预算、取消与截止：`cas.core.context`；错误与诊断：`cas.core.errors`；一次性命令行：`cas.interface.cli` |
| cas/F01 | 符号表达式与代入 | `cas.symbolic.expressions` |
| cas/F02 | 多项式算法与有理函数 | 单变量带余除法与 GCD：`cas.algebra.polynomials`；有理函数与原定义域：`cas.algebra.rational-functions` |
| cas/F03 | 计算环境与交互入口 | 环境、版本与原子赋值：`cas.environment.sessions`；交互会话：`cas.interface.repl`；取消与截止时间的契约：`cas.core.context` |
| cas/F04 | 单变量精确因式分解 | `cas.algebra.factorization` |
| cas/F05 | 精确实根与隔离区间 | `cas.equations.real-roots` |
| cas/F06 | 实数方程与联合验收 | `cas.equations.real-equations` |
| cas/F07 | 精确有理数矩阵基础 | `cas.linear-algebra.exact-matrices` |
| cas/F08 | 精确消元与线性方程组 | `cas.linear-algebra.linear-systems`（行最简形、秩、零空间、行列式、逆与线性解集） |
| cas/F09 | 线性代数交互与基础验收 | 无独立功能。矩阵与解集的环境值：`cas.environment.sessions`；连续交互：`cas.interface.repl`；矩阵本身见 cas/F07 与 cas/F08 |
| cas/F10 | 单变量微积分基础 | `cas.algebra.polynomial-calculus`（多项式原函数与定积分、保留定义域的有理函数求导） |
| cas/F11 | 单变量代数与分式进阶 | 扩展 GCD、结式与判别式：`cas.algebra.polynomials`；部分分式、复合与同时代入：`cas.algebra.rational-functions` |
| cas/F12 | 实数关系与区间解集 | `cas.equations.real-sets` |
| cas/F13 | 实代数数与根式运算 | `cas.algebra.real-algebraic`（含实根式） |
| cas/F14 | 精确复数、复根与扩域 | 复代数数与全部复根：`cas.algebra.complex-algebraic`；指定嵌入的数域及其上的分解：`cas.algebra.number-fields` |
| cas/F15 | 多元多项式与有理函数 | `cas.algebra.multivariate`；Groebner 基见 cas/F17 |
| cas/F16 | 函数表达式与变量假设 | `cas.symbolic.functions`（函数表达式、三值假设、分支安全的规范化与求导） |
| cas/F17 | 参数条件与进阶方程 | 参数一次与二次方程、限定的超越方程：`cas.equations.parametric-equations`；Groebner 基与零维多项式系统：`cas.equations.polynomial-systems` |
| cas/F18 | 可控精度数值求值 | 精度、包络与自适应求值：`cas.numerics.evaluation`；区间算术与初等函数包络：`cas.numerics.elementary-enclosures`；带括区的求根与有限区间求积：`cas.numerics.roots-and-quadrature` |
| cas/F19 | 符号积分、极限与级数 | 不定积分与定积分：`cas.symbolic.integration`；极限、局部级数与求和：`cas.symbolic.limits-series-sums` |
| cas/F20 | 整数数论与组合工具 | `cas.algebra.integers` |
| cas/F21 | 限定类型符号微分方程 | `cas.equations.differential-equations` |
| cas/F22 | 用户函数与连续计算 | `cas.environment.user-functions`（用户函数、闭包、成员提取与精确提升） |
| cas/F23 | 进阶能力综合验收与移交 | 无独立功能；按所指内容换成 cas/F10–F22 对应的功能 |
| cas/F24 | 有理矩阵工具与精确分解复用 | 形状与结构工具、子空间、秩分解与基坐标：`cas.linear-algebra.exact-matrices`；可复用 LU：`cas.linear-algebra.lu` |
| cas/F25 | 矩阵系数域与参数条件 | `cas.linear-algebra.matrix-domains`（代数、参数与函数系数的矩阵） |
| cas/F26 | 正交、对称分解与最小二乘 | `cas.linear-algebra.orthogonal`（内积与范数、QR、投影、LDL 与惯性、Cholesky、最小二乘） |
| cas/F27 | 特征结构与矩阵规范形 | `cas.linear-algebra.spectral` |
| cas/F28 | 奇异值、伪逆与最小范数解 | `cas.linear-algebra.svd` |
| cas/F29 | 矩阵函数与线性动力系统 | `cas.linear-algebra.matrix-functions`（含常系数线性系统） |
| cas/F30 | 可控精度数值线性代数 | `cas.linear-algebra.numeric-matrices` |
| cas/F31 | 稀疏、结构化矩阵与迭代求解 | `cas.linear-algebra.sparse` |
| cas/F32 | 多元模型与向量微分 | `cas.nonlinear.models`（模型、梯度、Jacobian、Hessian、散度与旋度） |
| cas/F33 | 非线性方程组局部求解 | `cas.nonlinear.local-roots` |
| cas/F34 | 区间根验证与有界搜索 | `cas.nonlinear.root-boxes` |
| cas/F35 | 非线性最小二乘与参数拟合 | `cas.nonlinear.fitting` |
| cas/F36 | 局部优化与盒约束 | `cas.nonlinear.optimization` |
| cas/F37 | 非刚性数值初值系统 | `cas.nonlinear.ivp`（含连续输出与事件定位） |
| cas/F38 | 刚性初值系统与稀疏求解 | `cas.nonlinear.implicit-ivp` |
| cas/F39 | 参数敏感度与动态模型拟合 | 平衡点与轨迹的敏感度：`cas.nonlinear.sensitivity`；动态模型拟合：`cas.nonlinear.fitting` |
| cas/F40 | 非线性建模综合验收与移交 | 无独立功能；按所指内容换成 cas/F32–F39 对应的功能 |

## 其他规划引用

研究文档还引用全集文档的章节、决定事项与改动清单，[能力目录](../product/capabilities.md)的 CAP 编号，以及[接口表](../architecture/interfaces.md)的 IF 编号。域页面不写这些编号，也不引用本仓库的文件：已决定的规则写成规则本身，产品能力与系统接口按用途描述。表中的英文是建议措辞，可以按上下文调整。

### 全集文档的章节

| 全集文档 | casxi-cas 中的位置 |
| --- | --- |
| [沿用现有约定](../../archive/plans/archive/cas-target-scope.md#沿用现有约定)与[全集新增的统一约定](../../archive/plans/archive/cas-target-scope.md#全集新增的统一约定) | `README.md#shared-conventions`；`docs/semantics.md` 或约定页已写明的规则只链接；请求预算属于 `cross-cutting/context-budget/` |
| [扩展前需要清理的现有不一致](../../archive/plans/archive/cas-target-scope.md#扩展前需要清理的现有不一致) | 不写入；相应的规则在 `docs/conventions/public-api.md` |
| [横切前置工程](../../archive/plans/archive/cas-target-scope.md#横切前置工程) | `cross-cutting/README.md`，见[横切代号与组件](#横切代号与组件) |
| [依赖关系](../../archive/plans/archive/cas-target-scope.md#依赖关系) | `README.md#dependencies-between-domains`，不写分层与顺序 |
| [不纳入全集的范围](../../archive/plans/archive/cas-target-scope.md#不纳入全集的范围) | `README.md#out-of-scope` |
| [使用方式与边界](../../archive/plans/archive/cas-target-scope.md#使用方式与边界)中的“只列数学责任”与“限定方法族” | 各域的 Overview；方法不适用时的保持形式与未求解状态写在 Interface |
| [全集总览](../../archive/plans/archive/cas-target-scope.md#全集总览)的“当前基础”与“产品能力”两列 | “当前基础”不写入；产品能力按[产品能力与系统接口](#产品能力与系统接口)写进 Applications |
| [从全集到里程碑](../../archive/plans/archive/cas-target-scope.md#从全集到里程碑) | 不写入 |

### 全集决定事项

研究以“全集文档决定事项第 N 条”引用[决定事项](../../archive/plans/archive/cas-target-scope.md#决定事项)。域页面在规则适用的位置写出规则，不写决定的编号与经过。

| 条 | 决定 | casxi-cas 中的位置 | 写法 |
| --- | --- | --- | --- |
| 1 | 逐步推导纳入 B 域 | `simplification/README.md#step-by-step-derivations` | 写作子功能：消费 symbolic-calculus、equations 与 differential-equations 结果中的方法记录，步骤的输出格式见 `interchange/README.md#structured-output`；交付先后不写 |
| 2 | 快速算术自研并保留参考路径 | `cross-cutting/README.md#fast-arithmetic` | Every fast path keeps a portable reference path; no external backend is part of the production path. |
| 3 | 机器浮点路径在 casxi-cas 内，与区间路径分开 | `cross-cutting/README.md#binary64`、`numerical-approximation/README.md#machine-floating-point-path` | 写作库的一部分；类型分离链接 `cross-cutting/binary64/contract.md#guarantee-levels-and-type-separation` |
| 4 | N 与 Q 域的数学内核在 casxi-cas | `finance-dates/README.md#overview`、`graphics-geometry/README.md#overview` | The domain is the mathematical kernel; interaction, rendering and the interface belong to the finance, graphing and geometry applications. |
| 5 | 角度无量纲 | `units-constants/README.md#conventions` | Angles are dimensionless; the degree is an exact unit. |
| 6 | 深度边界 | `special-functions/README.md#overview`、`equations/README.md#inequalities-and-quantifier-elimination`、`symbolic-calculus/README.md#indefinite-integration`、`differential-equations/README.md#higher-order-linear-equations` | 写出限定的方法族与“未判定”状态；首次交付的具体深度只写在本仓库的任务中 |
| 7 | 割线上取逆时针连续的值 | `functions/README.md#conventions` | Values on a branch cut are counterclockwise-continuous；规则在函数注册表契约的 The six items（`cross-cutting/function-registry/contract.md#the-six-items`） |
| 8 | 长期按月的金融计算走带包络的数值 | `finance-dates/README.md#conventions` | Long monthly computations use enclosed numerics with verified rounding; the default limits are not raised for them, and inputs within the limits still get exact results. |
| 9 | 常数集的默认版次 | `units-constants/README.md#constant-library` | Without a pinned edition the library default is used and echoed in the result；文档保存版次属于 Casxi 系统的文档模型 |
| 10 | 声明的重复上限是结果状态 | `simplification/README.md#conventions`、`language-workflow/README.md#conventions` | 达到声明的上限是结果状态，请求预算耗尽是错误；链接 `docs/conventions/public-api.md#errors-and-result-states` |
| 11 | 用户可见索引从 0 开始 | `language-workflow/README.md#conventions`；`interchange/README.md` 的 Structured output、Structured input 与 Language bindings 沿用 | User-visible indices are 0-based；规则在集合值契约（`cross-cutting/collections/contract.md#positions-slices-length-and-concatenation`） |
| 12 | 不平衡设计返回状态 | `statistics/README.md#hypothesis-tests` | An unbalanced design returns a state; the library does not choose a type of sums of squares. |
| 13 | Python 引擎待定 | `interchange/README.md#language-bindings` | The binding semantics do not depend on the Python engine. |

### 全集改动清单

研究引用了[决定引出的改动清单](../../archive/plans/archive/cas-target-scope.md#决定引出的改动清单)中的下列各项。改动本身是实现任务，不写入域页面。

| 项 | 改动 | casxi-cas 中的处理 |
| --- | --- | --- |
| 1 | 迭代上限统一为结果状态 | 规则同决定事项第 10 条 |
| 2 | 公开枚举可扩展 | `README.md#shared-conventions` 的可扩展枚举；规则在 `docs/conventions/public-api.md#extensible-types` |
| 3 | `Limits` 的可扩展构造 | 规则在 `docs/conventions/public-api.md#limits` |
| 6 | `storage_cost` 的定位 | 规则在 `docs/conventions/public-api.md#storage-cost` |
| 7 | 三角函数特殊值的契约措辞 | 不写措辞差异；特殊值按 `cas.symbolic.functions` 与函数注册表契约描述 |
| 12 | 文档保存常数集版次 | `units-constants/README.md#constant-library`：版次的保存与恢复属于 Casxi 系统的文档模型 |
| 13 | Python 引擎选型 | 同决定事项第 13 条 |

### 产品能力与系统接口

| 编号 | 含义 | casxi-cas 写法 | 主要位置 |
| --- | --- | --- | --- |
| CAP-03 | 单位与常数 | quantities with units, unit conversion and physical constants | `units-constants/README.md#overview` |
| CAP-04 | 高级图形 | function, parametric, polar, sequence and 3D graphing, slope fields and phase portraits | `graphics-geometry/README.md#overview`、`numerical-differential-equations/README.md#overview` 与 `#dynamical-systems-analysis` |
| CAP-05 | 动态几何 | interactive geometry constructions | `graphics-geometry/README.md#exact-geometry-kernel` |
| CAP-06 | 列表与电子表格 | lists and spreadsheets | `statistics/README.md#overview`、`graphics-geometry/README.md#statistical-plot-data` |
| CAP-07 | 概率与统计 | statistics and probability, including statistical plots | `statistics/README.md#overview`、`graphics-geometry/README.md#statistical-plot-data` |
| CAP-08 | 金融计算 | the finance application | `finance-dates/README.md#overview` |
| CAP-10 | 动态联动 | linked variables, where formulas, graphs, tables and sliders update together | `language-workflow/README.md#reactive-dependencies`、`interchange/README.md#inter-process-protocol` |
| CAP-12 | 快速计算与发现 | the scratchpad, formula templates and the function catalog | `language-workflow/README.md` 的 Function abstraction、Modules and libraries、Persistence and sessions 与 Settings context；`interchange/README.md#structured-input` |
| CAP-13 | 编程与用户库 | Python programs and user libraries | `language-workflow/README.md#modules-and-libraries`、`interchange/README.md#language-bindings` |
| CAP-17 | 电脑伴侣与交换 | exchange of documents, variables and reports with the desktop companion | `interchange/README.md` 的 Structured output、Stable value encoding、Inter-process protocol 与 External data；`language-workflow/README.md#persistence-and-sessions` |
| CAP-21 | 形式化工作台 | proof assistants that check exported certificates | `interchange/README.md#checkable-certificates` |
| CAP-22 | 开放应用平台 | third-party applications using the library through the inter-process protocol or the C ABI | `interchange/README.md#inter-process-protocol`、`interchange/README.md#language-bindings` |
| IF-02 | 求值接口 | the evaluation boundary of the Casxi system: versioned inputs, structured results and errors, budgets and cancellation checkpoints | `language-workflow/README.md#overview` 与 `#job-model`、`interchange/README.md#overview` 与 `#inter-process-protocol` |
| IF-11 | 应用与作业 | job and process management of the Casxi system: registration, queues, cancellation acknowledgement and reclamation | `language-workflow/README.md#job-model`、`interchange/README.md#inter-process-protocol` |
| IF-12 | 文档与语义值 | the document model of the Casxi system: documents, problems, the scratchpad, typed variables and versions | `language-workflow/README.md#reactive-dependencies` 与 `#persistence-and-sessions`、`interchange/README.md#inter-process-protocol` |
| IF-21 | 用户态标准库与工具链 | the platform's standard libraries and toolchain: libc and libm, FFI ownership and the floating-point environment | `interchange/README.md#language-bindings` 与 `#compiled-evaluation-and-code-generation`；浮点环境链接 `cross-cutting/binary64/contract.md#platform-and-compiler-requirements` |

研究提到的本仓库文件（`docs/architecture/interfaces.md`、`docs/architecture/cas-system-codesign.md`、能力目录等）在域页面中不引用，按上表描述相应的边界。
