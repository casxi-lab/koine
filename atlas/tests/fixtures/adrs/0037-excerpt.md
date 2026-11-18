# ADR-0037：kalyx 项核心扩展的规则边界与代数数的表示

- 日期：2026-11-10（America/Los_Angeles）；负责人的决定作于同日。
- 编号：0037。开工记录当日为本任务取 0038（krepi 的协调会话声明从 0037 起用）；本仓库 `docs/decisions/` 的编号各项目共用、检查脚本要求连续，负责人 2026-11-10 批准合并时 0037 仍空着，按“先合并者取号”本 ADR 取 0037，内容不变，已告知 krepi 的协调会话从 0038 起编。
- 状态：已采纳（2026-11-10）。负责人 2026-11-10 经提问工具回答了 32 题（`/Volumes/Repository/projects/calculator/artifacts/kalyx/0.2-f00-t02/draft/QUESTIONS.md`），全部取推荐默认：22 道确认题按推荐一并确认，10 道实质题（Q1、Q4、Q7、Q9、Q11、Q22、Q24、Q26、Q27、Q30）逐题作答；回答原文见 `/Volumes/Repository/projects/calculator/artifacts/kalyx/0.2-f00-t02/draft/DECISIONS.md`。各决策项写“负责人 2026-11-10 选 X”并注明题号；候选表照旧保留，选定的一行标“负责人选定”，未选的候选不采纳，汇总在“不采纳的方案”；“规则推出”的条目与各处“随选定一并确认”的条目都已确认。本 ADR 的文字经负责人批准 PR 后合并，不需 krepi 会签（任务行 D5）。
- 依据：负责人 2026-11-10 的回答（上条）；[0.2 阶段计划](../../plans/kalyx-0.2.md) 中 `kalyx/0.2/F00/T02` 的任务行（@ `c10f9e5`）、[开工记录](../../progress/history/kalyx/2026-11-10-f00-t02-start.md) 与 [原型输入清单](../../progress/data/kalyx-0.2/f00-t02-prototype-inputs.tsv)（13 项，sha256 `8c3adc85bbb19ed5f1d8ff56d5706514d6d6e2573d8ee0a02e07d3392bf80f97`）；[kalyx 交付计划](../../plans/kalyx.md) 的“决策任务”；[ADR-0025](0025-kalyx-foundation-interfaces.md) ① 的 R-T1–R-T9 与确认 (2)、(3)、(5)；[ADR-0028](0028-kalyx-0.2-instantiation.md) 决策 9、11、19；[目标全集](../../plans/kalyx-target-scope.md) 0.2 的 BC-TERMX、X2、F0 与退出门第 2、5 项，0.4 的 P7，0.5 的 A1。研究与原型在项目组工件目录，不入任何仓库：三份笔记 `/Volumes/Repository/projects/calculator/artifacts/kalyx/0.2-f00-t02/d1-rules/NOTES.md`、`/Volumes/Repository/projects/calculator/artifacts/kalyx/0.2-f00-t02/d2-conditions/NOTES.md`、`/Volumes/Repository/projects/calculator/artifacts/kalyx/0.2-f00-t02/d3-algebraic/NOTES.md`（下文简称 d1、d2、d3，“§”指节）与原型目录 `/Volumes/Repository/projects/calculator/artifacts/kalyx/0.2-f00-t02/prototype/`（下文 `prototype/…` 指其中的文件）；推导与证明都在其中，级 0 评审之后的更正在 d1 §11、d2 §6、d3 §10。
- 关系：
  - 交付 `kalyx/0.2/F00/T02` 的 D1–D4（批 1）；D5 的 kalyx PR 在批 2。
  - 在 ADR-0025 ① 之内扩展项核心。按选定的候选，① 有三处读法改变，正文不改：R-T3、R-T6 对等级 1 常量底的例外（D1-a）；R-T9 的 `undefined` 改为“只作 `piecewise` 分支的保留名”（D2-b）；确认 (3) 的三种见证不增加（D2-g）。
  - ADR-0028 决策 19 写“根的幂规则只对正指数生效（R-T6），推广须新 ADR”。负责人 2026-11-10 的读法（Q7 选 A）：把根的幂规则由“指数等于次数”推广到一切正指数 $k \ge 1$，正是该句所说的推广，本 ADR 即该句所说的新 ADR（D1-g）；负指数照旧不约简。ADR-0028 正文不改。
  - 字面量、条件的显示与原子的输入写法归 `kalyx/0.2/F00/T01`（文末“需要与文法决策一致的事项”）。
- 基线：kalyx@`670976a`；casxi-build@`c10f9e5`（到本 ADR 分支的基点 `b5924b5` 任务行未改）；冻结树 casxi-cas@`f2d2fba26cbf09474e6df8e59650014ae58dec78`，只读，引用写作 `cas@f2d2fba:<路径>:<行>`。由本 ADR 写成的 kalyx 文字不写编号，冻结树写作 `cas-project@<完整 SHA>`。

## 背景

1. **为什么先定。** `kalyx/0.2/F01/T03`、`kalyx/0.2/F01/T04`、`kalyx/0.2/F02/T00`、`kalyx/0.2/F02/T01`、`kalyx/0.2/F06/T02` 与项核心的 A2 规格 `kalyx/0.2/V01/T00` 都依赖本 ADR；规范形写进 A2 规格之后就难改。
2. **冻结树的问题。** 调用构造器混放恒等式、依赖假设的改写与经推断的规则（`cas@f2d2fba:src/symbolic/functions/builder/call.rs:95`、`:162-227`），作用域进入规范形；根的幂只在指数等于次数时约简（`cas@f2d2fba:src/symbolic/functions/builder/power.rs:108-117`）；复代数数按两实之对存储（`cas@f2d2fba:src/algebra/complex_algebraic.rs:20`），经 $d^2$ 次投影隔离，默认工作量算不完 $x^3 - 2$ 的复根（`cas@f2d2fba:docs/features/algebra/complex-algebraic.md:473-476`）；代数原子在构造时折叠，`sqrt(2)` 与主值根对象不同码（`cas@f2d2fba:src/symbolic/functions/builder.rs:895-920`）。BC-TERMX 负例来自这些缺陷。
3. **限制与准备。** 每项 ≤3 个候选，只用精确有理算术；复代数数不按两实之对存储（目标全集退出门第 5 项，阶段门第 15 项）；判等与次序不计算 $d^2$ 次投影（任务行 D3，`kalyx/0.2/F06/T02` D1）；三个候选都要浮点或投影时按 TS-07 第 8 项停止。D4 的 1 个原型实现 D3 的选定组合（即推荐组合），停止条件没有触发。

## 决策项

表的列：候选、做法、优点、代价；推荐默认在第一行。负责人 2026-11-10 在每一项都选了推荐默认，选定的一行标“负责人选定”；未选候选的代价就是不采纳的理由。全部候选都只用精确有理算术；除 D3-f 的 C 在次数 ≥3 时要 $d^2$ 次投影外，都不需要投影。

### D1 调用构造器的规则边界

**问题。** 任务行 D1：构造器只应用注册表中两侧定义域相同、无需假设的规则；依赖假设或改变定义域的规则归函数表达式带作用域的改写（下称 `f-refine`）；根的幂规则只对正指数； $i^n$ 按 $n \bmod 4$ 约简并回到积的归并工作表；边界表逐条冻结。

**判据（规则推出）。** $L \to R$ 可以进构造器，当且仅当对一切赋值 $\rho$ 有 $[L]\rho = [R]\rho$，值取于 $\mathbb{C} \cup \lbrace \bot \rbrace$，即冻结规格的 `Identity Set.univ`（`cas@f2d2fba:verification/Casxi/Spec/Functions.lean:574`）；只在假设下成立的 `Identity S` 与左侧定义域更小的 `IdentityOnDomain`（`:585`）归 `f-refine`，后者保留左侧定义域为条件。理由：规范化定理写成 $[\mathrm{canon}(t)]\rho = [t]\rho$（`kalyx/0.2/V01/T00` D2），扩张型规则会隐藏无定义的点（d1 §1）。

#### D1-a 常量作底时的负指数

| 候选 | 做法 | 优点 | 代价 |
| --- | --- | --- | --- |
| A 精确非零常量（推荐，负责人选定） | 等级 1 的常量不进 $N(t)$，同底指数不论正负都相加； $i^k$ 对一切整数 $k$ 约简， $\pi^k$ 不约简 | 同冻结规格 `I_zpow_emod` 与冻结测试 `i^(-3)` 得 `i`；`kalyx/0.2/F01/T03` D3 对负 $n$ 字面成立 | R-T3、R-T6 写例外；代数数常量须非零、常量幂的约简须对一切整数指数有定义；公开 API `Term::has_negative_power` 读作“含一个底不是精确非零常量的负幂”，负例 `pi^(-1)` 为假（见“需要改写的判据措辞”） |
| B 常量作普通底 | $i^k$ 只对 $k \ge 0$ 约简 | 0.1 的规则不改 | $i^{-1}$、 $\pi \cdot \pi^{-1}$ 不化简；要改 `kalyx/0.2/F01/T03` D3 |
| C 只有 $i$ 精确非零 | $i$ 按 A，其余按 B | 改动最小 | 常量之间规则不一致 |

**负责人 2026-11-10 选 A（即推荐；Q1，逐题作答）。** 常量幂的约简是 $\mathbb{Z}$ 上的群同态时跨符号合并不破坏分组无关；根的调用不满足，不能当精确非零底（d1 §4.3）。B、C 不采纳。

**受影响：** `kalyx/0.2/F01/T03` D3、D4、D5；`kalyx/0.2/V01/T00` D1、D2；`kalyx/0.2/F06/T01` D2；`kalyx/0.2/F06/T02` D3；`kalyx/0.2/F00/T02` D3、D5。

#### D1-b 奇偶的触发形状

| 候选 | 做法 | 优点 | 代价 |
| --- | --- | --- | --- |
| A 数、积与和（推荐，负责人选定） | 负数、系数为负的积、内容为负的和都改写为 $\pm f(-u)$ | 规范形唯一，如 $\sin(x - y) + \sin(y - x) = 0$；parse 行无差异（`kalyx/0.2/F00/T00` D5） | 显示与冻结树不同（`sin(1 - x)` 显示为 `-sin(-1 + x)`） |
| B 数与积 | A 去掉和 | 改动小 | $\sin(x - y)$ 与 $\sin(y - x)$ 不归并 |
| C 只对积（冻结树） | 同冻结树 | 同冻结树 | $\sin(-2)$ 与 $-\sin 2$ 各成规范形 |

**负责人 2026-11-10 选 A（即推荐；Q2，确认题）。** 沿用和的内容约定；`sin(-i)` 负例在三个候选下都成立。B、C 不采纳。

**受影响：** `kalyx/0.2/F01/T03` D2、D4；`kalyx/0.2/F02/T00` D4；`kalyx/0.2/F06/T02` D2；`kalyx/0.2/F02/T05` D3；`kalyx/0.2/V01/T00` D1。

### D2 条件、常量与假设作用域

任务行 D2 的六项（D2-a 至 D2-f）之外另有 D2-g（调用的定义域由谁承载）、D2-h（常量的形状与次序）、D2-i（条件连接词的语义，级 0 评审中发现）。

**语义框架**（d2 §2、§6）。项 $t$ 的语义是严格的部分函数 $[t]$。条件在每个赋值处取真、假或无定义，有定义处记作 $D_c$；原子的定义域是操作数定义域之交，有序比较另要实操作数，`and`、`or` 取强 Kleene 语义（D2-i）。函数值 $(t, C, S)$ 在满足作用域 $S$ 的赋值上，当 $C$ 为真且 $[t]$ 有定义时取 $[t]$，否则无定义；对不满足 $S$ 的赋值不作断言。builder 自下而上为每个子项 $u$ 得条件 $C_u$，严格位置取合取，`piecewise` 的定义域（冻结树“按守卫组合而不求交”，`cas@f2d2fba:docs/features/symbolic/functions.md:543-552`）为

```math
D_{\mathrm{piecewise}(c, a, b)} = D_c \cap \big( (c \cap D_a) \cup (\lnot c \cap D_b) \big)
```

所以相等分支合并要把 $D_c$ 留在条件中（F10），空定义域的 `undefined` 分支可以消去（D2-b）。

#### D2-a 条件的表示

| 候选 | 做法 | 优点 | 代价 |
| --- | --- | --- | --- |
| A 项的新种类，等级 7（推荐，负责人选定） | 条件种类占等级 7（`TermKind::rank()` 是公开的 `const fn`）；形状：真值、比较、性质谓词、`defined`、`not`、`and`、`or`，`#[non_exhaustive]`；值类（等级 0–6）与条件类分隔；`piecewise` 是头名保留的调用，第 1 个参数只收条件类 | 一种树，复用比较、显示与计量；`piecewise` 留在原处，大小线性；以后的 X4、X5 与关系值（`kalyx/0.2/F07/T00`）可直接用 | 构造器多一种失败路径；等级 7 进 A2 规格（`kalyx/0.2/V01/T00` D1）；零积见证深入分支（附问） |
| B 独立于项的类型 | 函数值的“项”改为分支表，嵌套的 `piecewise` 上提 | 项核心只多常量与调用 | 取 $2k$ 个互异符号 $a_j$、 $b_j$， $\prod_{j=1}^{k} \mathrm{piecewise}(x_j \gt 0, a_j, b_j)$ 上提后有 $2^k$ 个不可合并的分支（d2 §6.3） |

### D3 代数数的表示、判等与嵌入为项

任务行 D3 的各项；D1 的“有理数主值根的值族”并入 D3-e。约定：Real $(m, k_r)$、Complex $(m, k_c)$ 为身份， $m$ 是首一最小多项式；主值 $\mathrm{Arg} \in (-\pi, \pi]$， $q^{1/n} = \lvert q \rvert^{1/n} e^{i\mathrm{Arg}(q)/n}$；`sqrt(u)` 即 `rootn(u, 2)`。

#### D3-a 实代数数的规范身份

| 候选 | 做法 | 优点 | 代价 |
| --- | --- | --- | --- |
| A 最小多项式加实根下标（推荐，负责人选定） | $m$ 不可约、次数 ≥2， $k_r$ 为实根升序中的位置，从 0 起；次数 1 的是有理数；缓存是 `kalyx/0.2/F06/T00` 的规范隔离区间 | 判等是结构比较；同值同码；同冻结树 `root` 的下标 | 构造要分解（`kalyx/0.2/F04/T01`）与一次 Sturm 计数 |
| B 加规范隔离区间 | 区间是身份的一部分 | 自带区间 | 改算法就改身份 |
### D4 原型的结果与工作量

原型实现 D3 的选定组合（即推荐组合）；X1、X2 是对照，不属冻结清单：负责人 2026-11-10 确认保留在本表并标明为对照（Q32，确认题），作第 3 级代价（D3-d 的附问）的实测依据，不计入 13 项。“核心”去掉分解替身、边界演示与自检；“最高次数”是分解之外构造的多项式的次数。计费单位与 kalyx 不同，位长可直接对照默认 `max_integer_bits` 4096。

## D5 的落点

批 2 的 kalyx PR 把选定的规则以中性说法写进 `docs/architecture.md`，不写编号，相对链接失效为 0：
