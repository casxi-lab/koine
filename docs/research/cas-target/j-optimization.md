---
kind: research
date: 2026-10-13
baseline: [casxi-cas@d87d2bc5]
codes: [J1, J2, J3, J4, J5, J6, J7]
---

# CAS 目标域 J：优化

整理日期：2026-10-13（America/Los_Angeles）。本文展开 [CAS 目标功能全集](../../../archive/plans/archive/cas-target-scope.md#j-优化) 中 J 域的每个子功能：功能描述、示例、理论基础、实际应用、接口与结果、前置条件、工程要点和验证方法。纳入范围以全集文档为准；本文是候选研究，不代表算法已被采纳或任何功能已验收。文献按作者、题名和年份给出，整理时没有逐一在线核对版本与链接。实现现状依据 `casxi-cas` 的 `main@d87d2bc5`。

## 域概览

J 域求解"在约束下使目标函数最小"的问题：带等式与不等式约束的非线性规划（J1），没有导数可用或变量很多时的无约束方法（J2），线性与凸二次规划（J3），小规模整数规划（J4），带证书的全局优化（J5），用精确方法求极值并分类（J6），以及数据拟合的扩展（J7）。对用户，它覆盖计算器上的函数最值、微积分课程的极值与 Lagrange 乘子问题、运筹学课程的线性与整数规划、实验数据的受限与稳健拟合。对库内其他域，[M 域](m-statistics.md) 的极大似然与回归以本域为求解器，Q 域的图形分析需要视窗内不漏解的最值，[D 域](d-equations.md) 的不等式与量词消去同精确最值相互支撑。

当前基础以实现仓库的契约文档为准。

- `docs/features/nonlinear/optimization.md`：`FunctionModel::minimize` 对光滑的实标量目标提供两种方法。无界的 BFGS 从单位阵作为逆 Hessian 近似出发，验证下降方向，使用保守的 Armijo 回溯，曲率不合适时重置近似。有限盒上的投影梯度法要求初始点可行，停止向量是缩放坐标下的 $z - \mathop{\mathrm{project}}(z - \mathit{gradient}_z)$，结果保留原梯度、可行性和每个坐标的上界、下界、固定状态。BFGS 不接受有限界。
- 同一文档：`LeastSquaresModel::fit` 的目标是 $\sum w_i r_i^2/2$，用 Levenberg–Marquardt 信赖域迭代，对 $[\sqrt{W} J D_x; \sqrt{\lambda} I]$ 做列主元 Householder QR，不形成正规方程，并给出阈值化的局部秩估计与近似的不可辨识方向。
- 同一文档写明没有的东西：没有一般非线性约束、全局搜索和无界性证书；没有稳健损失、参数约束、协方差和置信区间。结果成员 `minimum_verified`、`global_minimum_verified`、`unbounded_verified`、`parameter_uniqueness_verified` 恒为假，`Stationary` 结果可能是鞍点或极大点，实现不从驻点推断凸性或 Hessian 正定，也就是不把驻点自动标为局部或全局极小值。
- `docs/features/nonlinear/local-roots.md`：迭代点是位长有界的二进有理数，不做隐式的 binary64 转换。
- 精确一侧：有理矩阵的消元、可复用 LU 与线性方程组（`docs/features/linear-algebra/linear-systems.md`、`docs/features/linear-algebra/lu.md`），精确最小二乘的全部极小元与 LDL 惯性（`docs/features/linear-algebra/orthogonal.md`），零维有理系数多项式系统的全部实解与复解（`docs/features/equations/polynomial-systems.md`），有限盒上的区间根证书与细分覆盖树（`docs/features/nonlinear/root-boxes.md`）。

现有实现的一个设计决定贯穿本域：停止准则达标只说明"迭代停在哪里"，不说明"这个点是什么"。本域把这一点做成两个独立的标注。数值保证等级描述返回的数，最优性证据等级描述返回的点是否最优。扩展算法的同时，每种方法能到达哪一级证据必须写进契约。

与其他域的分工：单变量的求根与极值、自动微分和区间工具归 [I 域](i-numerical-approximation.md)；多项式方程组、不等式与量词消去归 D 域，本域的精确方法以引用方式使用它们；稀疏对称不定分解等线性代数内核归 G 域；拟合结果的统计推断（协方差、置信区间、模型比较）归 M 域；含微分方程约束的动态拟合已由现有实现提供，其扩展归 [K 域](k-numerical-differential-equations.md)；机器浮点路径归横切工程 X6（见 [横切前置工程](x-cross-cutting.md)）。

## 域内共同约定

- **标准形式**：最小化 $f(x)$，约束为 $h(x) = 0$、 $g(x) \le 0$ 和界 $l \le x \le u$。最大化由请求中的方向字段表示并回显。Lagrange 函数取 $L = f + \lambda^{\mathsf{T}} h + \mu^{\mathsf{T}} g$，要求 $\mu \ge 0$；乘子的符号按这一约定报告。
- **两个独立的标注**：数值保证等级沿用 I 域的定义（`Exact`、`Certified`、`Estimated`、`Heuristic`）。例如现有结果中，返回点是确定的有理向量，目标值和梯度是该点处的严格包络，这是 `Certified`；而"该点是极小点"完全是另一回事，由最优性证据等级（拟定枚举 `OptimalityEvidence`）表达。

| 证据等级 | 含义 | 本域中达到它的途径 |
| --- | --- | --- |
| 全局证书 `GlobalCertificate` | 已证明返回值是可行集上的全局最小值（精确值，或给定包络内） | 精确线性规划与凸二次规划的对偶证书；完成的整数分支定界树；覆盖完整的区间分支定界；穷尽的精确临界点比较 |
| 已验证的二阶充分条件 `SecondOrderVerified` | 已证明某个盒内存在唯一的 KKT 点，并且它是严格局部极小点 | KKT 方程组的区间存在唯一性证书加约化 Hessian 正定性的证明；精确 Hessian 的惯性 |
| 一阶驻点 `FirstOrderStationary` | KKT 残差的包络达到容差；该点可能是鞍点或极大点 | 各局部迭代法的正常停止 |
| 仅可行 `FeasibleOnly` | 约束达到容差或已证明成立，没有最优性结论 | 迭代在可行点停滞；整数规划的现任解 |
| 无 `None` | 只有一个候选点 | Nelder–Mead 方法；未收敛的迭代 |

- **证据不因残差小而升级**："已验证"只指区间证明或精确证明。提高精度、缩小容差、重新求解都不改变证据等级；升级只能通过单独的验证操作，验证产生新的证书对象。
- **完整性字段**：列出多个解或候选的结果（J4、J5、J6）携带 `Complete`、`PartialWithResidual`、`Unsolved`，只有方法保证找全时才写 `Complete`。
- **不可行与无界是数学结果**：精确线性规划给出 Farkas 证书或无界射线；数值方法只能标"疑似不可行"或"疑似无界"。
- **结构声明**：线性或二次结构由调用方声明，或由库识别后回显所选方法；库不悄悄更换算法。
- **状态与错误**：停止原因、不收敛、疑似不可行、方法不适用是 `Ok` 内的状态。资源超限、取消、超时和非法输入（维数不符、界颠倒、初始点不满足方法的可行性要求）是 `Err`，失败不修改环境。搜索类算法的节点数、盒数和深度是数学搜索界，触及后返回部分结果。
- **原定义域**：每个试探点检查模型的原定义域，越界的试探点按拒绝处理；停在定义域边界是状态（现有的 `DomainBoundary`）。
- **显式参数与确定性**：初始点、缩放、容差和迭代上限都是显式输入并回显；相同输入给出相同结果。多起点等随机操作接收显式的种子或流对象。
- **现有谓词**：`minimum_verified`、`global_minimum_verified`、`unbounded_verified` 保留，改由证据等级导出。文中出现的新名称都是拟定的，新增公开枚举标注 `#[non_exhaustive]`。

## 子功能

### J1 约束非线性规划

**功能描述**

求 $\min f(x)$，约束为 $h(x) = 0$、 $g(x) \le 0$ 和变量的界，其中 $f$、 $g$、 $h$ 是二阶连续可微的实模型。从给定的初始点出发求一个局部解，返回点、目标值包络、乘子估计、四项 KKT 残差（驻点性、原始可行性、对偶可行性、互补性）、活动集和约束规范诊断。提供三种方法：序列二次规划、原始对偶内点法、增广 Lagrange 法。另有可选的事后验证，把一阶驻点升级为已验证的二阶充分条件。不做全局搜索（J5）、非光滑目标、整数变量（J4）和互补约束问题。

**示例**

```text
min x + y，约束 x^2 + y^2 = 2                   →  (-1,-1)，值 -2，乘子 1/2；事后验证通过，是严格局部极小点
min (x-2)^2 + (y-1)^2，约束 x + y ≤ 2，x,y ≥ 0  →  (3/2, 1/2)，值 1/2；x + y ≤ 2 活动，乘子 1；两个界不活动
min x^2 + y^2，约束 x*y ≥ 1                     →  (1,1) 或 (-1,-1)，取决于初始点；值 2，乘子 2
min x，约束 x^2 ≤ 0                             →  可行集只有 0，该点没有 KKT 乘子；诊断：活动约束的 Jacobian 秩为 0，乘子估计无界
min x，约束 x^2 + 1 ≤ 0                         →  停在约束违反量的驻点 x = 0；状态为疑似不可行，不是不可行的证明
min -x - y，约束 x - y = 0                      →  迭代点沿 (1,1) 发散，状态为疑似无界
```

**理论基础**

- KKT 条件。若 $x^{\ast}$ 是局部极小点并且某个约束规范成立，则存在乘子使 $\nabla f + \sum \lambda_j \nabla h_j + \sum \mu_i \nabla g_i = 0$、 $h = 0$、 $g \le 0$、 $\mu \ge 0$、 $\mu_i g_i = 0$（Karush 1939；Kuhn 与 Tucker 1951）。
- 约束规范。线性无关约束规范要求活动约束的梯度线性无关，它保证乘子唯一。Mangasarian–Fromovitz 约束规范较弱，它保证乘子集合非空且有界（Gauvin 1977）。约束规范失效时，极小点可以根本不满足 KKT 条件（示例中的 $x^2 \le 0$），也可以满足而乘子不唯一或无界。后果是：以 KKT 残差为停止准则的算法收敛变慢或乘子估计发散，Newton 型方法要解的线性方程组变得奇异。所以活动约束 Jacobian 的秩估计和乘子的范数作为诊断输出，这类问题不按求解失败处理。
- 二阶充分条件。在 KKT 点处，若严格互补成立，并且 Lagrange 函数的 Hessian 在活动约束的切空间上正定（约化 Hessian $Z^{\mathsf{T}} \nabla^2 L Z$ 正定），则该点是严格局部极小点。验证办法：把活动集固定后的 KKT 方程组交给现有的 Krawczyk 证书（`docs/features/nonlinear/root-boxes.md`），证明盒内的解存在且唯一；再在这个盒上用区间算术证明活动乘子严格为正、不活动的约束严格成立、约化 Hessian 正定。

| 方法 | 思想 | 适用场合 | 弱点 |
| --- | --- | --- | --- |
| 序列二次规划 | 每步解一个二次规划子问题：目标是 Lagrange 函数的二次模型，约束是原约束的线性化；用价值函数或滤子决定步长。只有等式约束时等价于对 KKT 方程组做 Newton 迭代，局部二次收敛 | 中小规模、自由度不多；需要准确的活动集与乘子；可以热启动 | 子问题可能不可行；价值函数会拒绝好的步（Maratos 效应），需要二阶校正 |
| 原始对偶内点法 | 不等式加松弛变量，用对数障碍保持松弛量为正；对扰动的 KKT 方程组（互补条件换成 $s_i z_i = \tau$）做 Newton 迭代，障碍参数 $\tau$ 逐步趋于零 | 不等式很多、规模大而稀疏；每次迭代一次对称不定分解，迭代次数对规模不敏感 | 热启动差；活动集只在极限处显现；收敛判据必须用原问题的 KKT 残差，而不是障碍子问题的残差 |
| 增广 Lagrange 法 | 外层更新乘子 $\lambda \leftarrow \lambda + \rho h(x)$，内层在界约束下最小化 $f + \lambda^{\mathsf{T}} h + (\rho/2) \lVert h \rVert^2$；罚参数不需要趋于无穷 | 约束退化、导数昂贵或只要中等精度；内层直接复用现有的 BFGS 与盒投影 | 乘子只是线性收敛，高精度代价大 |

序列二次规划见 Han（1977）与 Powell（1978）；内点法的滤子线搜索见 Wächter 与 Biegler（2006）；增广 Lagrange 法见 Hestenes（1969）与 Powell（1969）；总览见 Nocedal 与 Wright《Numerical Optimization》。

保证等级与证据：三种方法返回的点是确定的有理向量，目标值、梯度和各项残差是该点处的 `Certified` 包络；正常停止时的最优性证据是一阶驻点，事后验证通过后是已验证的二阶充分条件。只有目标与约束的凸性被区间 Hessian 证明时，KKT 点才构成全局证书。局部方法报告的不可行与无界都只是"疑似"。

**实际应用**

- 设计优化：定容积圆柱罐的最小表面积（解为高等于直径）；受应力与挠度约束的梁截面尺寸。
- 化学平衡：在元素守恒等式和非负约束下最小化 Gibbs 自由能。
- 统计（M 域）：带约束的极大似然，例如概率之和为 1、方差非负。
- 库内：J7 中带一般参数约束的拟合；计算器上超出"一元函数加区间"的约束最值。

**接口与结果**

以下名称均为拟定。`ConstrainedProblem` 持有标量目标模型、等式模型、不等式模型、可选的 `OptimizationBounds` 和方向。`OptimizationMethod` 增加 `SequentialQuadratic`、`InteriorPoint`、`AugmentedLagrangian`。`ConstrainedResult` 沿用 `OptimizationResult` 的字段（模型、初始点、有理点、目标包络、梯度、活动界、停止原因、统计、工作位数），并增加 `multipliers`（等式、不等式、界三组估计）、`kkt_residual`（四项上界）、`active_set`、`constraint_qualification`（活动 Jacobian 的 `LocalRank` 与乘子范数）和 `evidence`。停止原因有 `KktSatisfied`、`FeasibleNotStationary`、`LocallyInfeasible`、`UnboundedSuspected`、`StepStagnated`、`IterationLimit`、`InsufficientPrecision`、`DomainBoundary`。`verify_second_order` 返回可重放的 `SecondOrderCertificate`，不改动原结果。

**前置条件**

cas/F32（模型与 Hessian）、cas/F33（Newton 与信赖域内核、QR）、cas/F34（Krawczyk 证书）、cas/F36（内层求解器与结果模式）、cas/F26（惯性与正定性的精确判定）、cas/F30、cas/F31；G 域的稀疏对称不定分解（内点法）；J3 的凸二次规划（序列二次规划的子问题）；I 域的自动微分（大模型的导数）；X6。

**工程要点**

- 顺序：增广 Lagrange 法（只需现有求解器）、事后二阶验证、序列二次规划（在 J3 之后）、内点法（在 G 域的对称不定分解之后）。
- 变量与约束的缩放沿用现有的显式缩放选项；价值函数的罚参数和障碍参数的更新规则写入选项并回显。
- KKT 矩阵的惯性不对时加对角修正并计数；线性化约束互不相容时进入弹性模式，不直接报失败。
- 迭代点保持为位长有界的二进有理数（现有做法），否则位长随迭代增长。
- 计费点：每次外层与内层迭代、每次分解、每次线搜索试探。

**验证方法**

- 独立答案：有闭式 Lagrange 解的问题和有解析解的凸问题；多项式问题用 J6 的精确 Lagrange 方程组求解对照。
- KKT 残差在原模型上以更高精度独立重算；乘子的符号按约定检查。
- Hock–Schittkowski 测试集；与 SciPy 的 `SLSQP`、`trust-constr` 对照最终目标值（binary64 行为，不比较迭代路径）。
- 反例：约束规范失效（ $x^2 \le 0$）、Maratos 效应的例子、Wächter 与 Biegler（2000）的内点法反例、不可行问题、KKT 点是鞍点的问题（二阶验证必须拒绝）。

### J2 无导数与大规模

**功能描述**

三种无约束的局部方法，补上现有稠密 BFGS 的两个缺口：没有导数可用，以及变量很多。

- Nelder–Mead 单纯形法：只用函数值，适合不超过十个左右的变量、目标非光滑或只能逐点求值（由程序、数值积分、带事件的轨迹定义）的问题。
- 有限内存 BFGS：只保存最近 $m$ 对位移与梯度差，存储为 $O(mn)$；现有 BFGS 保存 $n \times n$ 的逆 Hessian 近似。
- 信赖域 Newton-CG：只需要 Hessian 与向量的乘积，用截断的共轭梯度迭代近似求解信赖域子问题，能利用负曲率方向。

盒约束下的有限内存变体和基于模型的无导数方法不在最低范围内。

**示例**

```text
Rosenbrock 函数 (1-x)^2 + 100(y-x^2)^2，初始 (-1.2, 1)，有限内存 BFGS 或 Newton-CG
                                 →  (1,1)，值 0，一阶驻点；事后验证：Hessian [[802,-400],[-400,200]] 正定，升级为二阶
同一问题，Nelder–Mead             →  (1,1) 附近的点；保证等级 Heuristic，最优性证据为"无"
Σ (x_i - i)^2，n = 1000，初始 0   →  x_i = i；共轭梯度一步即得 Newton 步，信赖域半径不设限时一次外迭代到达
x^2 - y^2，初始 (1,0)             →  停在鞍点 (0,0)，状态为一阶驻点；二阶验证拒绝（Hessian 不定）
McKinnon 函数及其初始单纯形        →  Nelder–Mead 收敛到 (0,0)，该点的梯度是 (0,1)，不是驻点；真正的极小点是 (0,-1/2)
常数目标 5                        →  初始点即驻点，零次迭代
```

**理论基础**

- Nelder–Mead 方法（1965）维护 $n+1$ 个顶点，每步对最差的顶点做反射、扩张或收缩，必要时整体收缩。一维严格凸函数上有收敛证明（Lagarias、Reeds、Wright 与 Wright 1998），二维起就有反例：McKinnon（1998）构造了严格凸、导数连续的二元函数，单纯形在其上反复内收缩并收敛到非驻点。单纯形的直径和顶点函数值之差都不反映梯度，因此结果是 `Heuristic`，最优性证据为"无"。维数升高时效率迅速下降。
- 有限内存 BFGS（Nocedal 1980；Liu 与 Nocedal 1989）用双循环递推在 $O(mn)$ 时间内算出逆 Hessian 近似与梯度的乘积，初始缩放取 $s^{\mathsf{T}} y / y^{\mathsf{T}} y$。更新要求曲率条件 $s^{\mathsf{T}} y \gt 0$：用满足 Wolfe 条件的线搜索保证（Moré 与 Thuente 1994），或在条件不成立时跳过该次更新（现有 BFGS 的做法是重置）。在强凸函数上线性收敛。
- 信赖域 Newton-CG（Steihaug 1983）在半径 $\Delta$ 内近似最小化二次模型 $g^{\mathsf{T}} p + p^{\mathsf{T}} H p/2$。共轭梯度迭代在三种情形下停止：残差足够小（不精确 Newton 条件，Dembo、Eisenstat 与 Steihaug 1982）；遇到 $d^{\mathsf{T}} H d \le 0$ 的负曲率方向，沿它走到边界；迭代点越出信赖域。实际下降与模型预测下降之比决定是否接受以及如何调整半径，这与现有 Levenberg–Marquardt 的做法一致。共轭梯度的第一个方向是最速下降方向，保证全局收敛到一阶驻点；利用负曲率使它不容易停在鞍点，但不构成二阶保证。
- 后两种方法正常停止时的证据是一阶驻点。规模不大的问题可以做事后验证：对 $\nabla f = 0$ 做区间存在唯一性证明，并证明 Hessian 包络正定，升级为已验证的二阶充分条件。

| 方法 | 数值保证等级 | 最优性证据 | 理由 |
| --- | --- | --- | --- |
| Nelder–Mead | `Heuristic` | 无 | 停止准则与驻点性无关；有收敛到非驻点的反例 |
| 有限内存 BFGS、Newton-CG | 返回点处的目标值与梯度是 `Certified` 包络 | 一阶驻点；事后验证后为二阶 | 停止准则是梯度包络达到容差 |

**实际应用**

- Nelder–Mead：目标来自仿真或程序的参数校准（例如带事件的轨迹与数据的偏差）；最大绝对偏差这类非光滑损失；计算器上两到五个参数的经验模型。
- 有限内存 BFGS：参数很多的极大似然（M 域的广义线性模型）、离散化的变分问题、J1 增广 Lagrange 法与 J7 正则化拟合的内层求解器。
- Newton-CG：Hessian–向量乘积便宜（由 I 域的自动微分提供）而目标非凸的问题，例如能量最小化。

**接口与结果**

以下名称均为拟定。`OptimizationMethod` 增加 `NelderMead`、`LimitedMemoryBfgs { memory }`、`NewtonCg`。选项分别是 `NelderMeadOptions`（初始单纯形或各坐标的初始步长、四个系数、取值次数上限、直径容差与函数值容差）、`LimitedMemoryOptions`（保存的对数、Wolfe 参数）、`NewtonCgOptions`（初始半径与最大半径、共轭梯度迭代上限、强制序列）。结果沿用 `OptimizationResult`，并增加 `evidence` 与各方法的统计（Hessian–向量乘积次数、负曲率步数、收缩次数、跳过的更新次数）。停止原因增加 `SimplexCollapsed`、`EvaluationLimit`、`UnboundedSuspected`。

**前置条件**

cas/F32、cas/F36（现有 BFGS、Armijo 回溯与结果模式）、cas/F33（信赖域约定）、cas/F31（稀疏算子）；I 域的自动微分（大模型的反向模式梯度与 Hessian–向量乘积）；X6（变量数很大时）。

**工程要点**

- 顺序：有限内存 BFGS（与现有 BFGS 共用线搜索和停止准则）、Newton-CG（需要自动微分或稀疏的符号 Hessian）、Nelder–Mead。
- "大规模"在有理端点区间算术下指数百到数千个变量；更大的规模依赖 X6，承诺以实测为准。
- Nelder–Mead 的顶点排序比较的是函数值包络。包络重叠时先提高精度，仍重叠则按固定的下标规则决胜，保证结果确定；域外的试探点按拒绝处理并计数。
- 大模型的符号梯度会膨胀，应改用自动微分；有限内存的存储量 $m n$ 在分配前计入限额。
- 计费点：每次函数求值、每次共轭梯度迭代、每次线搜索试探。

**验证方法**

- 凸二次函数：精确算术下共轭梯度至多 $n$ 步终止，可逐步核对；最终点与精确线性方程组的解比较。
- Moré–Garbow–Hillstrom 无约束测试集；小问题上与现有稠密 BFGS 的最终点比较。
- 返回点处的梯度包络独立重算；McKinnon 反例不得被标为驻点；鞍点的例子不得通过二阶验证。
- 与 SciPy 的 `Nelder-Mead`、`L-BFGS-B`、`trust-ncg` 对照最终目标值（binary64 行为）。

### J3 线性与二次规划

**功能描述**

- 线性规划： $\min c^{\mathsf{T}} x$，约束 $Ax$ 与 $b$ 逐行为 $\le$、 $=$ 或 $\ge$，变量可以有上下界或无界，数据是有理数。精确有理单纯形法返回精确的最优顶点、最优值、对偶解、最优基和约化成本；不可行时返回 Farkas 证书，无界时返回可行点与无界射线。还提供对偶单纯形法，以及目标系数与右端项的灵敏度范围。
- 数值内点法：规模超出精确方法时的近似解，可选"交叉到基再精确验证"。
- 凸二次规划： $\min x^{\mathsf{T}} Q x/2 + c^{\mathsf{T}} x$，线性约束， $Q$ 半正定。 $Q$ 的半正定性用精确惯性判定；不是半正定时状态为非凸，本入口不求解，转交 J1 或 J5。

**示例**

```text
max 3x + 5y；x ≤ 4，2y ≤ 12，3x + 2y ≤ 18，x,y ≥ 0  →  (2,6)，值 36；对偶解 (0, 3/2, 1)
  灵敏度：第二个右端项在 [6,18] 内、第三个在 [12,24] 内对偶解不变；目标系数 3 可在 [0, 15/2] 内变动而基不变
min x + y；3x + y ≥ 1，x + 3y ≥ 1，x,y ≥ 0         →  (1/4, 1/4)，值 1/2；对偶解 (1/4, 1/4)
x + y ≤ 1，x + y ≥ 2，x,y ≥ 0                      →  不可行；证书：x + y ≤ 1 与 -x - y ≤ -2 各乘 1 后相加得 0 ≤ -1
max x + y；x - y ≤ 1，x,y ≥ 0                      →  无界；可行点 (0,0)，射线 (1,1)
min x^2 + y^2；x + y = 1                           →  (1/2, 1/2)，值 1/2，乘子 -1（按 L = f + λh 的约定）
min -x^2；-1 ≤ x ≤ 1                               →  状态为非凸（Q 有负特征值），不求解
```

**理论基础**

- 单纯形法（Dantzig）沿可行多面体的顶点移动。每个顶点对应一个基 $B$，基变量取 $x_B = B^{-1} b$，其余变量取界值；进基变量由约化成本的符号决定，出基变量由比值检验决定。退化顶点上可能循环，Bland 规则（1977，进基与出基都取下标最小者）保证有限终止。最坏情形的转轴次数是指数的（Klee 与 Minty 1972），通常只是约束数的小倍数。
- 为什么得到精确的最优解和证书。在有理算术中，终止时的基给出原始解 $x$ 与对偶解 $y = B^{-\mathsf{T}} c_B$，并且原始可行（ $x_B \ge 0$）、对偶可行（约化成本非负）。弱对偶定理说，任何可行解的目标值不小于任何对偶可行解的对偶目标值；两者此时相等，所以这一对解本身就是最优性的证明。检查它只需要矩阵向量乘法和符号比较，与求解过程无关。不可行由 Farkas 引理（1902）证明： $Ax = b$、 $x \ge 0$ 无解，当且仅当存在 $y$ 使 $A^{\mathsf{T}} y \ge 0$ 且 $b^{\mathsf{T}} y \lt 0$；这个 $y$ 取自第一阶段的最优对偶解。无界由一个可行点加一个方向 $d$ 证明：沿 $d$ 保持可行且 $c^{\mathsf{T}} d \lt 0$。浮点求解器的这三类结论都只在容差内成立，所以数值方法只能报告"疑似"。
- 系数增长。基解的分量是输入矩阵子行列式之比（Cramer 法则），位长按 Hadamard 界随基的阶数增长，远大于输入的位长；有理单纯形表的每次转轴还要做大量最大公约数运算。对策有三种。其一，保持整数的无分式转轴，道理与 Bareiss 消元相同。其二，修正单纯形法只维护基的精确 LU 分解并定期重新分解。其三，先浮点求基再精确验证：用浮点或中等精度的单纯形法找到候选的最优基，然后只做一次精确分解，在有理数中算出 $x_B$ 与 $y$ 并检查原始可行性与对偶可行性；通过则结果是精确并且已证明的，不通过则从这个基继续精确转轴或提高精度重来（Applegate、Cook、Dash 与 Espinoza 2007）。迭代精化把同一想法做成逐次修正加有理重建（Gleixner、Steffy 与 Wolter 2016）。
- 对偶与灵敏度。对偶变量是最优值对右端项的导数（影子价格），在"当前基保持最优"的范围内有效；这个范围由有理数的比值检验精确给出。原始退化时对偶解不唯一，影子价格只是单侧导数，结果用标志说明。约化成本为零的非基变量表示最优解不唯一。对偶单纯形法保持对偶可行并逐步恢复原始可行，适合增加约束后的重解（J4 的分支）。
- 内点法沿中心路径逼近最优面，迭代次数有多项式界（Karmarkar 1984；Mehrotra 1992 的预测校正格式）。它给出内部的近似点，不是顶点。
- 凸二次规划的 KKT 条件是充要的。精确的活动集法（Wolfe 1959；Goldfarb 与 Idnani 1983 的对偶活动集法）有限步终止，解是活动集对应的线性 KKT 方程组的有理解；证书是满足 KKT 条件的原始对偶对，加上 $Q$ 半正定的证明。

| 方法 | 数值保证等级 | 最优性证据 |
| --- | --- | --- |
| 精确单纯形、精确活动集、浮点求基后精确验证通过 | `Exact` | 全局证书：最优对偶对、Farkas 证书或无界射线 |
| 数值内点法 | `Estimated`：原始残差、对偶残差与对偶间隙 | 一阶驻点；交叉到基并精确验证后升为全局证书 |

**实际应用**

- 运筹学与商科数学课程：产品组合、配料、运输问题。教材答案是分数，影子价格有经济解释，精确结果可以直接对照。
- 工程：资源分配与网络流；最小绝对偏差拟合与最小最大偏差拟合都可以写成线性规划。
- 金融：均值–方差投资组合是凸二次规划。
- 库内：J4 的松弛，J1 序列二次规划的子问题，J7 的有界线性最小二乘与 lasso，D 域线性不等式组的可行性，P 域的线性规划证书。

**接口与结果**

以下名称均为拟定。`LinearProgram` 由有理矩阵、逐行关系、右端项、逐变量的可选上下界和方向构成。`LpMethod` 有 `ExactSimplex`、`ExactDualSimplex`、`FloatBasisThenExact`、`InteriorPoint`。`LpResult` 的字段：`status`（`Optimal`、`Infeasible`、`Unbounded`、`PivotLimit`；数值方法另有 `InfeasibleSuspected`、`UnboundedSuspected`、`ToleranceNotMet`）、原始解、对偶解、约化成本、松弛量、基、目标值、`degenerate`、`alternative_optima`、`certificate`（`Optimal { primal, dual }`、`Farkas { multipliers }`、`Ray { point, direction }`）、`evidence`、转轴次数和实际方法。`LpCertificate::verify` 只用矩阵向量乘法独立复核。`sensitivity` 返回每个目标系数与右端项的有理区间。`QuadraticProgram` 与 `QpResult` 结构相同，状态增加 `NonConvex`。线性或二次结构可以由调用方直接给出，也可以由库从多项式模型的次数识别并回显。

**前置条件**

cas/F07、cas/F08、cas/F24（有理矩阵、消元与可复用 LU）、cas/F26（LDL 惯性，用于半正定性判定）、cas/F30、cas/F31（数值内点法的线性代数）、cas/F15（从模型识别线性与二次结构）；G 域的稀疏分解；X6（浮点求基）；P 域的证书格式。

**工程要点**

- 顺序：稠密的有理单纯形表加两阶段法与三类证书（教学规模），对偶单纯形与灵敏度，带精确 LU 的修正单纯形，浮点求基后精确验证，精确凸二次规划，数值内点法。
- Bland 规则很慢，只作防循环的后备：平时用确定的最大系数规则，目标值连续若干次转轴没有改进时切换。
- 变量的界在比值检验中直接处理，不展开成约束行；自由变量不拆成两个非负变量之差。
- 每次转轴前按整数位长限额预检。位长超限是资源错误，不返回未经验证的近似解。
- 精确稠密方法可承受的规模是几十到一两百个变量与约束，以实测为准。计费点：每次转轴、每次精确求解的内部。

**验证方法**

- 证书检查器与求解器是两条独立的代码路径；测试中每个 `Optimal`、`Infeasible`、`Unbounded` 结果都经它复核。
- 极小规模的问题枚举全部基，得到独立的精确最优值；原问题与对偶问题分别求解，最优值相等。
- 灵敏度：把参数移到范围内外各重解一次，检查基是否保持最优。
- 反例：Klee–Minty 立方体、Beale 的循环例（必须终止）、退化与多重最优解、不可行与无界。
- 参考：GLPK 与 SoPlex 的精确模式、QSopt_ex；NETLIB 小实例已发表的精确最优值（Koch 2004）；SciPy 的 `linprog`（binary64 行为）。

### J4 整数规划

**功能描述**

混合整数线性规划：在 J3 的线性规划上指定部分变量取整数或 0-1 值，数据为有理数，规模为几十个整数变量。用分支定界求解，每个节点的松弛由精确有理单纯形法求解。搜索完成时返回精确的最优解和可复核的搜索树；达到节点上限时返回现任解、最优界、两者的差距和未处理的节点。整数变量在松弛可行域内有界时搜索树有限；界可以显式给出，也可以由精确线性规划从约束推出。无界时搜索由节点与深度上限终止。割平面、启发式找解和大规模技术不在承诺范围内。

**示例**

```text
max 5x + 8y；x + y ≤ 6，5x + 9y ≤ 45，x,y ≥ 0 且为整数  →  松弛解 (9/4, 15/4)，值 165/4；整数最优解 (0,5)，值 40
max 5a + 4b + 3c；2a+3b+c ≤ 5，4a+b+2c ≤ 11，3a+4b+2c ≤ 8，非负整数
                                                     →  根节点的松弛解 (2,0,1) 已是整数，值 13，一个节点结束
0-1 背包：价值 (60,100,120)，重量 (10,20,30)，容量 50   →  选第二、三件，值 220（松弛值 240）
2x + 2y = 1，0 ≤ x,y ≤ 10，整数                       →  不可行；最大公约数预处理直接发现（2 不整除 1），不做预处理时由完成的搜索树证明
max x；x - y ≤ 1/2，x,y ≥ 0 且为整数                   →  无界；证书是整数可行点 (0,0) 加整数射线 (1,1)
节点上限为 10 的较大问题                               →  状态为节点上限；返回现任解与最优界，完整性为 PartialWithResidual
```

**理论基础**

- 分支定界（Land 与 Doig 1960；Dakin 1965）。去掉整数要求的松弛给出最优值的下界（以最小化为例）。松弛解中某个整数变量取分数值 $v$ 时，分成 $x_j \le \lfloor v \rfloor$ 与 $x_j \ge \lceil v \rceil$ 两个子问题，两者覆盖全部整数点。节点在三种情形下被剪掉：松弛不可行；松弛值不优于现任解（目标系数全为整数时可以先把界取整）；松弛解已满足整数要求，成为新的现任解。整数变量有界时树是有限的。
- 为什么要精确松弛。浮点求解器用容差判断"是否整数"和"界是否优于现任解"，两处都会出错：把 0.9999999 当成整数，或剪掉本应保留的节点，从而报告错误的"最优解"（Neumaier 与 Shcherbina 2004；Cook、Koch、Steffy 与 Wolter 2013）。有理算术下整数性检验与界的比较都是精确的，完成的树本身就是证明：每个叶子附带 Farkas 证书（不可行）、对偶界（被现任解支配）或整数解。
- 复杂度。整数规划是 NP 难的，分支定界的节点数最坏是指数的。Jeroslow（1974）的例子 $2(x_1 + \dots + x_n) = n$（ $n$ 为奇数，变量取 0-1）显然不可行，分支定界却需要指数多个节点。这类奇偶性障碍可以由整数行的最大公约数预处理直接发现；一般的整数线性方程组可行性归 D 域（经 Hermite 形）。
- 策略。子节点只比父节点多一个界，父节点的最优基仍然对偶可行，用对偶单纯形法热启动只需少量转轴。深度优先省内存并尽早得到现任解，最优界优先使节点数最少。
- 约束矩阵全幺模且右端为整数时，松弛的顶点都是整数点（Hoffman 与 Kruskal 1956），指派与运输问题在根节点就结束，不需要专门识别。

保证等级与证据：搜索完成时结果是 `Exact`，证据是全局证书，完整性为 `Complete`。触及节点上限时，现任解的证据是仅可行，最优界仍是精确的有理数，完整性为 `PartialWithResidual`；没有现任解时证据为"无"。

**实际应用**

- 运筹学教学：展示分支树、界与剪枝；指派、背包、项目选择（0-1 资本预算）、小规模排班与下料。
- 工程设计中的离散量：螺栓个数、齿数、标准件规格。
- 含固定费用的模型：用大 $M$ 约束连接 0-1 变量与连续变量。大 $M$ 在浮点求解器中是数值问题的常见来源，在精确算术下无害。
- 库内：D 域丢番图方程中带线性不等式的有界整数解搜索。

**接口与结果**

以下名称均为拟定。`IntegerProgram` 在 `LinearProgram` 上附加逐变量的 `VariableKind`（`Continuous`、`Integer`、`Binary`）。`BranchOptions` 有节点上限、深度上限、节点选择（`BestBound`、`DepthFirst`）、分支变量规则（`FirstFractional`、`MostFractional`）和可选的目标截断值。`IpResult` 的字段：`status`（`Optimal`、`Infeasible`、`Unbounded`、`NodeLimit`、`DepthLimit`）、现任解、目标值、`best_bound`、差距、已处理节点数、未处理节点列表、`completeness`、`evidence`、`certificate`（搜索树及每个叶子的线性规划证书，可独立复核）。节点上限是数学搜索界，触及后返回部分结果；`Context` 耗尽是错误，不留下部分结果。

**前置条件**

J3 的精确单纯形与对偶单纯形（硬前提）；cas/F20（最大公约数预处理）；D 域与 F 域的 Hermite 形（等式约束的整数可行性，可选）；X5（约束列表的输入）。

**工程要点**

- 在 J3 的对偶单纯形之后实施；先做深度优先，再加入最优界优先的混合策略。
- 节点与分支变量的选择在并列时按下标决胜，使同一输入得到同一棵树。
- 节点只保存相对父节点的界变化和基，不复制整个问题；未处理节点表的长度计入限额。
- 预处理只做保持等价的精确变换：界的收紧；整数行除以系数的最大公约数并把右端取整；发现最大公约数不整除右端的等式。
- 松弛无界时还不能下结论：有理数据下，整数问题只要可行就也无界，因此仍需先找到一个整数可行点；找不到时搜索可能不终止，由节点与深度上限返回部分结果。
- 计费点：每个节点、每次转轴。

**验证方法**

- 极小规模的问题枚举盒内的全部整数点，得到独立的最优值；背包用动态规划、指派用全排列枚举对照。
- 证书检查器逐叶复核，并检查两个子节点覆盖父节点的全部整数点。
- 全幺模实例上松弛解就是整数解。
- 反例：Jeroslow 实例（按节点上限返回正确的部分结果，或由预处理直接判为不可行）、使浮点求解器出错的大 $M$ 模型、整数变量无界、松弛无界。
- 参考：SCIP 的精确求解模式、SciPy 的 `milp`（binary64 行为）、MIPLIB 中的小实例。

### J5 全局优化

**功能描述**

- 区间分支定界：在有限盒上（可带不等式约束）求连续函数的全局最小值。返回最小值的包络（下界与上界）、覆盖全部全局极小点的盒列表、达到上界的现任点，以及可重放的覆盖树。它只适用于低维：维数上限与盒数上限是显式选项，未分类的盒全部保留在结果中。
- 多项式目标的精确全局最值：有理系数多项式在全空间或多项式约束集上的下确界，以精确代数数给出，并区分三种情形：最小值可达（给出极小点）、下确界有限但不可达、无下界。
- 多起点方法：从多个初始点运行局部求解器并汇总；结果标为启发式，不对全局性作任何声明。

**示例**

```text
x^4 - 4x^2 在 [-3,3]                               →  全局最小 -4，极小点 ±sqrt(2)；两个极小点盒，覆盖完整
Himmelblau 函数 (x^2+y-11)^2 + (x+y^2-7)^2 在 [-5,5]^2  →  最小值 0，四个极小点盒；精确方法给出同样的四个点，其中 (3,2) 是有理点
(x*y - 1)^2 + x^2 在全平面                         →  下确界 0，不可达；唯一的临界点 (0,0) 是鞍点，临界值为 1
x^3 - 3x 在全直线                                  →  无下界（奇数次）
Motzkin 多项式 x^4*y^2 + x^2*y^4 - 3x^2*y^2 + 1     →  最小值 0，在 (±1, ±1) 处取到
20 维 Rastrigin 函数，区间分支定界                  →  触及盒数上限；返回未收紧的包络和全部剩余盒，完整性为 PartialWithResidual
```

**理论基础**

区间分支定界（Moore–Skelboe 算法及其改进；Hansen 与 Walster《Global Optimization Using Interval Analysis》；Kearfott《Rigorous Global Search: Continuous Problems》）维护一张盒表和一个上界。上界取某个已知可行点处目标值包络的上端点，所以全局最小值不超过它。对每个盒 $X$ 依次做删除检验：

1. 界检验： $f$ 在 $X$ 上的区间下界大于当前上界，则 $X$ 不含全局极小点。
2. 单调性检验：某个偏导数在 $X$ 上的包络不含零，并且 $X$ 在这个方向上不贴定义域的边界，则 $X$ 内没有极小点；贴边界时缩到相应的面上。
3. 非凸性检验：Hessian 的某个对角元在 $X$ 上恒负，则 $X$ 的内部没有局部极小点。
4. 区间 Newton 步：对 $\nabla f = 0$ 用现有的 Krawczyk 算子收缩或排除（`docs/features/nonlinear/root-boxes.md`）。
5. 可行性检验：某个约束在 $X$ 上恒被违反，则删除。

第 2、3 两条导数检验只用于无约束问题或已证明严格可行的盒。都不能删除时沿最宽的方向二分。终止时，全局最小值的下界是剩余盒的区间下界中最小的一个，上界是现任点处的值。被删除的每个盒都带着删除理由，证书就是这棵树加现任点，重放时逐叶复核。这与现有区间根搜索的规则相同：每个终端盒都保留，搜索界触及后返回不完整的覆盖。

下界的质量决定成败。自然区间扩张有依赖性高估： $x^2 - x$ 在 $[0, 1]$ 上算出 $[-1, 1]$，真正的值域是 $[-1/4, 0]$；它的高估量与盒宽成正比。中心形式与 Taylor 模型的高估量与盒宽的平方成正比。在极小点附近，一阶的界会留下数量随精度要求增长的、无法删除的小盒（簇问题，Du 与 Kearfott 1994），二阶的界才能避免。即使如此，盒数在最坏情形下仍随维数指数增长，一般的全局优化是 NP 难的，所以承诺只限于低维。

多项式的精确全局最值。最小值可达时必定在临界点取到，临界点满足多项式方程组 $\nabla f = 0$。零维时，现有的多项式系统求解给出全部实解，在每个实解处精确求值并按实代数数的序比较，最小者就是全局最小值。临界点集是正维时， $f$ 在它的每个连通分支上取常值，临界值仍然只有有限个：从理想 $\langle \partial f/\partial x_i, f - c \rangle$ 中消去 $x$，得到关于 $c$ 的一元多项式，它的实根包含全部临界值。

但是"取临界值中最小的一个"只在最小值可达时正确。 $(xy - 1)^2 + x^2$ 处处为正，沿点列 $(1/n, n)$ 趋于 0，下确界 0 不可达，而它唯一的临界值是 1。所以必须先处理可达性：

- 次数为奇数，或最高次齐次部分取到负值，则无下界。
- 最高次齐次部分正定，则 $f$ 在无穷远处趋于正无穷，最小值可达。
- 其余情形用 D 域的量词消去求出使 $f(x) \ge c$ 对全部 $x$ 成立的最大的 $c$，或用广义临界值方法（Safey El Din 2008）。

紧集上最小值总是可达，归 J6 的闭区域最值。基于平方和与矩松弛的方法（Lasserre 2001）需要半定规划并且只给数值下界，不在范围内；Motzkin 多项式非负却不是平方和，说明这类方法在有限阶上可以不紧。

多起点方法从低偏差序列或显式种子生成的初始点出发做局部求解，再按位置与目标值聚类（Rinnooy Kan 与 Timmer 1987）。它的停止规则是统计性的：没有找到更好的点，不说明更好的点不存在。

| 方法 | 数值保证等级 | 最优性证据 | 理由 |
| --- | --- | --- | --- |
| 区间分支定界，覆盖完整 | `Certified` | 全局证书 | 每个被删的盒都有证明，上界来自实际的可行点 |
| 区间分支定界，触及搜索界 | `Certified`：包络仍然成立，只是较宽 | 现任点只有局部证据或可行证据 | 剩余盒没有分类 |
| 多项式精确方法 | `Exact` | 全局证书，含"不可达"与"无下界"两种结论 | 临界值穷尽，可达性已判定 |
| 多起点 | `Heuristic` | 最好的点是一阶驻点，没有全局声明 | 抽样不构成覆盖 |

**实际应用**

- 有多个局部极小的参数估计：指数和拟合、酶动力学模型在小参数盒上的全局拟合。
- 公差分析的最坏情形：公差盒上偏差的全局最大值需要严格的上界。
- 证明不等式：盒上的 $f \ge 0$ 可由区间下界非负证明；多项式不等式可由精确最小值证明（Q 域的限定不等式证明）。
- 绘图（Q 域）：视窗内一元、二元函数的全局最值不能漏掉真正的最小点。
- 精确几何：两条代数曲线之间的最短距离是多项式约束下的多项式最小值。

**接口与结果**

以下名称均为拟定。`GlobalSearchOptions` 有精度、值容差、盒宽容差、盒数上限、深度上限、下界的形式（`Natural`、`Centered`、`TaylorModel`）和是否使用 Newton 步。`GlobalMinimumResult` 的字段：`minimum`（包络）、`minimizer_boxes`（按簇分组）、`unresolved`、`incumbent`（有理点及其目标包络）、`coverage_complete`、`completeness`、`evidence`、`status`（`Certified`、`BoxLimit`、`DepthLimit`、`IndeterminateDomain`、`InfeasibleProved`、`FeasibilityUnknown`）和可 `replay` 的树。`PolynomialMinimumResult` 的字段：`status`（`Attained`、`InfimumNotAttained`、`UnboundedBelow`、`Unsolved`）、精确值、极小点解集、临界值列表和所用方法。`MultistartOptions` 有起点数、序列或种子、局部方法、聚类容差；`MultistartResult` 有最好的结果、互异的局部解列表、收敛的起点数和算法标识，`global_minimum_verified` 恒为假。

**前置条件**

cas/F18、cas/F32、cas/F34（盒证书、覆盖树与重放）、cas/F36（现任点与多起点的局部求解）；cas/F15、cas/F17（Groebner 消元与零维系统）、cas/F13（实代数数的序）；D 域（正维系统的实解、量词消去）；I 域（导数包络、单变量的情形）；M 域的随机流；X6。

**工程要点**

- 顺序：无约束盒上的分支定界（复用现有覆盖树）、不等式约束、零维且最小值可达的多项式情形、用消元求临界值、接入 D 域处理不可达、多起点。
- 先运行一次局部求解得到好的现任点，可以大幅减少盒数。
- 单调性检验不得删除贴定义域边界的盒；定义域未定的盒按未决保留，不当作不含极小点。
- 等式约束下的上界需要已证明可行的点，可以取自 J1 的存在性证书。
- 在代数点上求目标值时，用消元直接得到临界值的最小多项式，避免高次代数数的四则运算。
- 计费点：每个盒、每次 Groebner 约化；优先队列的长度受盒数上限约束。

**验证方法**

- 两条独立路径互验：多项式测试函数同时走区间分支定界与精确方法，包络必须包含精确值。
- 标准测试函数：Himmelblau、六峰驼背（最小值约 $-1.0316$）、Goldstein–Price（最小值 3，在 $(0, -1)$ 处）、Rastrigin。
- 证书重放；任意取样点的函数值不小于已证明的下界（必要性检查）；被删的盒与剩余的盒合起来覆盖定义域。
- 反例：下确界不可达、无下界、平坦的极小、盒内有定义域的洞（如 $1/x$）、依赖性严重的表达式。
- 参考：SymPy 的精确最值、IBEX 等区间优化器；SciPy 的 `basinhopping`、`differential_evolution` 只作启发式对照。

### J6 符号最值

**功能描述**

用精确方法求极值并分类，对象是表达式而不是数值迭代。

- 临界点分析：精确求解 $\nabla f = 0$，对每个临界点判定严格局部极小、严格局部极大、鞍点或退化，并给出精确的临界值。分段函数与含 `abs` 的函数把不可微点一并列为候选。
- Lagrange 乘子方程组：等式约束下求解 $\nabla f + \sum \lambda_j \nabla h_j = 0$、 $h = 0$，同时求出约束集的奇异点（ $\nabla h$ 降秩处），并对候选点分类。
- 闭区域上的最值：闭区间、盒、多边形以及由多项式不等式围成的有界闭区域上的最大值与最小值，比较内部的临界点、各边界片上的约束临界点和顶点。

方程的求解本身由 D 域提供：多项式方程组（含正维情形与实解）、可反解的超越方程、不等式过滤和解的后处理，见 [方程不等式与递推](d-equations.md)。本子功能负责列出方程、解释解并分类。D 域无法求解的部分作为未求解残余保留，结果的完整性相应降级；调用方可以显式转到 I 域或 J5 做带证书的数值搜索，那是不同类型的结果。

**示例**

```text
x^3 - 3x                               →  x = -1 局部极大（值 2），x = 1 局部极小（值 -2）
x^3 + y^3 - 3xy                        →  (0,0) 是鞍点；(1,1) 是严格局部极小点，值 -1
x + 2y 在 x^2 + y^2 = 5 上             →  最大值 5 在 (1,2)，最小值 -5 在 (-1,-2)；乘子分别为 -1/2 与 1/2
x^2 + y^2 - 2x 在闭圆盘 x^2 + y^2 ≤ 4  →  最小值 -1 在内部点 (1,0)，最大值 8 在边界点 (-2,0)
min x，约束 y^2 = x^3                  →  极小点 (0,0) 是约束曲线的尖点，Lagrange 方程组无解；由奇异点分支找到
(y - x^2)(y - 3x^2) 在 (0,0)           →  Hessian 半正定且奇异，二阶判别无结论；精确判定：不是局部极小点（沿 y = 2x^2 取负值）
```

**理论基础**

- 必要条件。可微函数在内部的局部极值点处梯度为零（Fermat）。等式约束下，若约束的梯度在该点线性无关，则存在乘子使 Lagrange 条件成立。线性无关不成立的点不受这个定理约束，必须单独求出： $y^2 = x^3$ 的尖点处 $\nabla h = 0$，Lagrange 方程组在那里无解，而它正是 $\min x$ 的解。统一的写法是 Fritz John 条件 $\mu_0 \nabla f + \sum \lambda_j \nabla h_j = 0$（乘子不全为零）， $\mu_0 = 0$ 的分支对应奇异点。
- 二阶判别。临界点处 Hessian 正定则为严格局部极小，负定则为严格局部极大，不定则为鞍点，半定且奇异时无结论。约束情形判别的是 Lagrange 函数的 Hessian 在约束切空间上的限制，等价于加边 Hessian 主子式的符号条件。临界点是代数点时，Hessian 的元素是精确的代数数，定性由现有的精确 LDL 惯性给出（`docs/features/linear-algebra/orthogonal.md`），不涉及数值特征值。
- 退化情形。一元函数看第一个非零导数的阶：偶数阶且为正是极小，为负是极大，奇数阶不是极值。多元函数没有有限阶的通用判别法：Peano 的例子 $(y - x^2)(y - 3x^2)$ 沿过原点的每条直线都以原点为极小，却不是局部极小点。对多项式，"是局部极小点"是实闭域上的一阶语句，可由 D 域的量词消去判定；其余情形保留"退化、未判定"。
- 闭区域。连续函数在紧集上必定取到最大值与最小值（Weierstrass）。把区域分层为内部、各光滑边界片、棱和顶点，每一层上的候选点由该层的临界点方程给出，再用原不等式过滤。有限个精确候选值的比较：代数数用精确的序；含超越常数的值先用证书包络比较，包络分离就得到已证明的序，不能分离时交给 B 域的零判定，或报告"未判定"。区域无界时最值可能不可达，转 J5 的多项式方法。
- 正维的临界集（例如 $(x^2 + y^2 - 1)^2$ 的整个单位圆）用 D 域的参数化解集表示； $f$ 在它的每个连通分支上为常数。
- 用 Groebner 基求解 Lagrange 方程组是标准的应用（Cox、Little 与 O'Shea《Ideals, Varieties, and Algorithms》）；量词消去与柱形代数分解见 Collins（1975）以及 Basu、Pollack 与 Roy《Algorithms in Real Algebraic Geometry》。

保证等级与证据：结果是 `Exact`。逐点分类成功相当于已验证的二阶充分条件，而且是精确证明。紧区域上候选穷尽（完整性为 `Complete`）时，最值带全局证书；有未求解残余时只报告已找到的候选，不作全局声明。

**实际应用**

- 微积分教学的核心题型：求极值并用二阶导数判别、Lagrange 乘子法、闭区域上的最值；答案要求精确值和分类的理由。
- 应用题：把边长为 $a$ 的方板四角各剪去一个小方块折成无盖的盒子，体积 $x(a - 2x)^2$ 在 $x = a/6$ 处最大。
- 经济学：预算约束下的效用最大化，Cobb–Douglas 效用函数有闭式的需求。
- 物理：势能的极小点是稳定的平衡位置，与 E 域、K 域的稳定性分析相通。
- 统计（M 域）：正态分布等模型的极大似然估计的闭式推导。
- 库内：Q 域图形分析"能精确求解时优先给精确结果"；J5 的临界值计算；点到曲线的最短距离。

**接口与结果**

以下名称均为拟定。`critical_points(model, assumptions, c)` 返回 `CriticalPointResult`：每个 `CriticalPoint` 含位置（精确标量、代数点或参数族）、临界值、Hessian、`CriticalKind`（`StrictLocalMinimum`、`StrictLocalMaximum`、`Saddle`、`Degenerate`、`NonIsolated`、`NonDifferentiable`）和判定依据；另有未求解残余与 `completeness`。`constrained_extrema(objective, equalities, c)` 返回 `LagrangeResult`：正则候选（带乘子）、奇异候选和各自的分类。`extrema_on_region(objective, region, c)` 返回 `RegionExtremaResult`：最小值与最大值（值和取到它的点集）、按层列出的候选、`attained`（三值）、`completeness`、`evidence`。状态有 `Solved`、`PartialWithResidual`、`Unsolved`、`RegionNotCompact`、`ComparisonUndetermined`。区域用一维的 `RealSet`、盒或多项式不等式组描述。

**前置条件**

cas/F16、cas/F19（表达式与求导）、cas/F32（梯度与 Hessian）、cas/F05、cas/F06、cas/F12（实根、方程与一维实集合）、cas/F13、cas/F14（代数数）、cas/F17（零维多项式系统与限定的超越方程）、cas/F25、cas/F26（代数矩阵与惯性）；D 域的超越方程、正维系统、不等式与量词消去、解的后处理；B 域的零判定（比较含超越常数的候选值）。

**工程要点**

- 顺序：一元多项式与有理函数在区间上的最值（现有部件已齐）；多元多项式的零维临界点与惯性分类；含奇异点分支的 Lagrange 方程组；盒与多边形区域的逐层枚举；经 D 域的超越情形；经量词消去的退化分类。
- 引入乘子会增加变量并加重 Groebner 计算，可以改用" $\nabla f$ 与各 $\nabla h_j$ 线性相关"的子式条件消去乘子。
- $n$ 维的盒有 $3^n - 1$ 个边界层，层数在枚举前按限额预检。
- 不同层上重复出现的候选点用精确相等去重；候选点一律代回原定义域过滤。
- 推导中除以可能为零的因子时，把该因子为零的情形单独求解，否则会丢失临界点。

**验证方法**

- 候选点代回：梯度精确为零，约束精确成立。
- 独立路径：在包围盒内用 I 域或 J5 的区间搜索数出临界点的个数，与精确结果比较；分类与 Hessian 特征值包络的符号对照。
- 教材习题集的已知答案；SymPy 的 `solve`、`stationary_points`、`minimum` 作等价性参考，不做字符串比较。
- 反例：Peano 的例子、尖点约束、非孤立的临界集、无界区域上不可达的下确界、最值在顶点取到、 $\lvert x - 1 \rvert$ 在 $[0, 3]$ 上的最小值在不可微点。

### J7 拟合扩展

**功能描述**

在现有加权最小二乘拟合（`LeastSquaresModel` 与无界的 Levenberg–Marquardt）之上增加四项扩展。各项的模型与适用数据如下，算法见理论基础。

| 扩展 | 模型 | 适用数据 |
| --- | --- | --- |
| 有界与约束参数 | $\min \sum w_i r_i(\theta)^2/2$，满足 $l \le \theta \le u$ 以及参数之间的线性或非线性等式、不等式 | 参数有物理范围：速率常数为正、比例在 0 与 1 之间、各组分之和为 1 |
| 稳健损失 | $\min \sum w_i \rho(r_i/s)$； $\rho$ 取 Huber、soft-L1、Cauchy 或 Tukey 双权， $s$ 是残差尺度 | 个别观测值有粗差的数据；它只抵抗因变量方向的离群值，对自变量方向的高杠杆点无效 |
| 正则化 | 在平方损失上加 $\lambda \lVert L(\theta - \theta_0) \rVert^2$（岭）、 $\lambda \lVert \theta \rVert_1$（lasso）或两者的组合（弹性网） | 设计矩阵病态或共线（高次多项式拟合、反卷积）；参数多于数据能确定的个数、需要筛选 |
| 正交距离回归 | 自变量也带误差： $\min \sum [w_i (y_i - f(x_i + \delta_i; \theta))^2 + d_i \delta_i^2]$，对 $\theta$ 与全部 $\delta_i$ 同时最小化 | 两个量都由测量得到且误差相当：方法比对、校准、几何形状的拟合 |

残差尺度 $s$、Huber 与 Tukey 的调节常数、 $\lambda$、是否把各列标准化、截距是否受罚，都是没有默认值的显式参数并在结果中回显。不提供协方差、置信区间和模型比较，也不自动选择损失、尺度或 $\lambda$；这些归 M 域。

**示例**

```text
直线 y = a + b*x 拟合 (0,0),(1,1),(2,1)，约束 b ≤ 1/4  →  无约束解 (1/6, 1/2)；有界解 (5/12, 1/4)，上界活动，结果精确
直线拟合 (0,1),(1,0)，两个系数非负                    →  斜率取 0，截距 1/2
常数拟合 1,2,3,4,100，Huber 损失，k = 1.345，s = 1     →  3（平方损失的解是 22）
常数拟合 1,3，岭参数 λ = 2（目标 Σ(θ-b_i)^2 + λ*θ^2）  →  1；lasso（目标 Σ(θ-b_i)^2/2 + λ*abs(θ)）在 λ = 2 时也是 1，λ ≥ 4 时为 0
正交距离直线 (0,0),(1,1),(2,1)                       →  斜率 (sqrt(13) - 2)/3 ≈ 0.5352，过重心 (1, 2/3)；普通最小二乘的斜率是 1/2
正交距离直线 (0,0),(1,0),(0,1),(1,1)                 →  散布矩阵是数量矩阵，过重心的任何直线都是解；状态为解不唯一
```

**理论基础**

- 有界与约束参数。界约束用带投影的 Levenberg–Marquardt 或信赖域反射法（Coleman 与 Li 1996）：在自由变量上取阻尼 Gauss–Newton 步并保持可行，停止准则是投影梯度，即现有盒约束优化使用的 KKT 残差。线性等式约束用精确的零空间参数化 $\theta = \theta_p + Z t$ 消去，迭代点精确可行。一般约束交给 J1，Hessian 用 Gauss–Newton 近似 $J^{\mathsf{T}} W J$。模型线性且约束是界或线性不等式时，问题是凸二次规划（非负最小二乘与有界最小二乘，Lawson 与 Hanson 1974），由 J3 给出精确解。不建议用变量替换（例如 $\sin^2$）把有界问题化成无界问题：它扭曲缩放，并使导数在边界上为零。
- 稳健损失。Huber 损失在 $\lvert u \rvert \le k$ 时为 $u^2/2$，之外为 $k \lvert u \rvert - k^2/2$，是凸的（Huber 1964）；Cauchy 与 Tukey 双权损失使大残差的影响有界甚至归零，但非凸，结果依赖初始点。算法是迭代重加权最小二乘：每轮以 $\psi(u)/u$ 为权解一次加权最小二乘，其中 $\psi$ 是 $\rho$ 的导数；对凸且权函数不增的损失，目标值单调下降。尺度 $s$ 由调用方给定，或按声明的规则取残差的中位数绝对偏差乘 1.4826。常用的调节常数（Huber 的 1.345、Tukey 的 4.685）对应正态模型下 95% 的效率（Holland 与 Welsch 1977）。线性模型加 Huber 损失可以写成凸二次规划，由 J3 精确求解。
- 正则化。岭（Tikhonov）正则化在 $\lambda \gt 0$ 且 $L$ 列满秩时解唯一，等价于在设计矩阵下方追加 $\sqrt{\lambda} L$ 行的最小二乘问题；现有 Levenberg–Marquardt 的增广 QR 正是这个结构，线性模型与有理数据下结果精确（Hoerl 与 Kennard 1970）。Lasso（Tibshirani 1996）是凸的非光滑问题，解是稀疏的；最优性条件是设计矩阵每一列与残差的内积的绝对值不超过 $\lambda$，系数非零处取等号且符号一致，这在有理数中可以精确检查。算法：化为凸二次规划由 J3 精确求解；或用坐标下降法（逐坐标做软阈值，Friedman、Hastie 与 Tibshirani 2010）求近似解，再精确验证最优性条件。
- 正交距离回归。直线且两个方向等权时就是总体最小二乘，斜率有闭式 $m = (S_{yy} - S_{xx} + \sqrt{(S_{yy} - S_{xx})^2 + 4 S_{xy}^2})/(2 S_{xy})$，是二次代数数，可用现有的实代数数精确表示；自变量有误差时普通最小二乘的斜率系统性偏小。一般的非线性情形用 Boggs、Byrd 与 Schnabel（1987）的信赖域算法：关于各 $\delta_i$ 的 Jacobian 块是对角的，利用这一结构可使每次迭代的成本与普通最小二乘同阶（ODRPACK；Boggs 与 Rogers 1990）。

| 情形 | 数值保证等级 | 最优性证据 |
| --- | --- | --- |
| 线性模型加界、线性约束、岭、lasso 或 Huber 损失，有理数据，经 J3 精确求解 | `Exact` | 全局证书：凸问题的 KKT 条件精确成立 |
| 等权直线的正交距离回归 | `Exact`（二次代数数） | 全局证书 |
| 同类凸问题用迭代法求解 | 返回点处的残差与梯度是 `Certified` 包络 | 一阶驻点；凸性不自动转成证书 |
| 非线性模型的各项扩展、非凸损失、非线性正交距离回归 | 同上 | 一阶驻点，依赖初始点 |

**实际应用**

- 学生实验：一个记错的数据点不应毁掉整条拟合线（稳健损失）；时间与位移都有读数误差的运动学实验（正交距离回归，与 L 域的不确定度衔接）。
- 光谱与混合物分析：用非负最小二乘求各组分的含量；峰形拟合中宽度与位置受限。
- 临床检验的方法比对使用 Deming 回归；由坐标测量数据拟合圆来评定圆度。
- 库内：M 域的回归在这些内核上增加统计推断；K 域的动态模型拟合继承界与稳健损失；I 域的平滑拟合使用岭正则化。

**接口与结果**

以下名称均为拟定。`LeastSquaresModel` 不变。新的 `FitProblem` 在它之上组合 `bounds`（现有的 `OptimizationBounds`）、`constraints`、`loss: LossFunction`（`Squared`、`Huber { k }`、`SoftL1`、`Cauchy { c }`、`Tukey { c }`）、`scale: ResidualScale`（`Fixed(s)`、`MedianAbsoluteDeviation`）、`regularization`（`Ridge { lambda, matrix, prior }`、`Lasso { lambda }`、`ElasticNet { lambda, mixing }`）和 `errors_in_variables`。`FitResult` 沿用 `LeastSquaresResult` 的字段（点、拟合值、原始残差、梯度、局部秩、停止原因），并把数据损失、惩罚项和总目标分开报告；另有最终的稳健权、活动界与乘子、自变量修正量与正交距离、`evidence`。现有约定"残差缩放只影响停止准则，不改变目标"保持不变；稳健尺度 $s$ 是目标的一部分，所以使用不同的名字。`parameter_uniqueness_verified` 与 `global_minimum_verified` 只在上表的精确凸情形为真。 $\lambda$ 为负、尺度非正、界颠倒是输入错误；解不唯一、稳健权全为零是状态。

**前置条件**

cas/F35（拟合模型与 Levenberg–Marquardt）、cas/F36（盒投影）、cas/F26、cas/F28（精确最小二乘、QR 与奇异值分解）、cas/F13（精确的正交回归斜率）、cas/F30；J1（一般约束）、J3（凸二次规划）；I 域的自动微分（大模型的导数）；M 域（中位数绝对偏差的定义，以及统计推断的下游）；X6。

**工程要点**

- 顺序：界约束（复用投影）、岭正则化（增广 QR 已具备）、线性等式约束的零空间消去、Huber 与 soft-L1 损失、直线的精确正交回归、非线性正交距离回归、lasso、非凸损失与一般约束。
- 迭代重加权时，尺度在内层迭代中保持固定； $u = 0$ 处的权取极限值 1。
- Lasso 的停止准则是次梯度最优性残差，不是梯度范数。
- 正交距离回归增加 $n$ 个未知量，必须利用块结构，不形成 $(n + p)$ 阶的稠密方程组。
- 与参考软件对照之前先写下目标函数归一化的差异（例如有的实现把平方损失除以 $2n$），否则同一个 $\lambda$ 的含义不同。

**验证方法**

- 线性情形的独立答案：KKT 条件在有理数中逐条检查；岭回归与闭式解比较；正交回归直线与二次方程的根比较。
- 性质：界不活动时与无约束解一致； $\lambda$ 趋于 0 时回到最小二乘；把一个离群值移得更远，Huber 解不变；lasso 的解随 $\lambda$ 分段线性变化。
- 无约束的基线使用 NIST 统计参考数据集中的非线性回归问题。
- 与 SciPy 的 `least_squares`（界以及 `huber`、`soft_l1`、`cauchy` 损失）和 `scipy.odr` 对照（binary64 行为）。
- 反例：自变量方向的离群值（Huber 损失失效，应如实呈现）、Tukey 损失从远处出发时全部权为零、各向同性点云的正交回归不唯一、正则化使原本不可辨识的参数变成唯一。

## 域内依赖与建议顺序

1. 最优性证据等级与结果字段的扩展是全域的共同前提，最先确定；现有的三个 `*_verified` 谓词随之改为导出量。
2. J3 的精确线性规划只依赖已有的有理矩阵，可以最先交付；J4 紧随其后，以 J3 的对偶单纯形为硬前提。
3. J6 的一元情形与多元零维情形只用现有部件；正维、超越和退化情形随 D 域的进展加入。
4. J1 先做增广 Lagrange 法（复用现有求解器）与事后二阶验证，再做序列二次规划（需要 J3 的凸二次规划），最后是内点法（需要 G 域的对称不定分解）。
5. J2 先做有限内存 BFGS，再做 Newton-CG（需要 I 域的自动微分），Nelder–Mead 独立。
6. J5 的区间分支定界复用现有的覆盖树并受益于 I 域的导数包络；多项式精确方法依赖 D 域；多起点需要 M 域的随机流。
7. J7 的界约束与岭正则化最早可做；lasso 与线性情形的精确解需要 J3，一般约束需要 J1。

## 未纳入本域的内容

- 最优控制、变分法（C 域只提供变分导数）、随机规划与鲁棒优化、多目标优化。
- 半定规划与一般锥规划，以及以它们为基础的平方和松弛。
- 大规模整数规划技术：割平面、启发式找解、列生成。
- 非光滑优化的专门方法（束方法）、基于模型的无导数方法、互补约束与双层规划。
- 遗传算法、模拟退火等元启发式；启发式全局搜索只保留多起点一种，并且标为启发式。
- 拟合结果的统计推断、正则化参数与损失的自动选择（M 域）；机器学习模型不在全集内。
- 图上的专门算法（最短路、最大流）；全集不包含图论算法库。
- 单变量的求根与极值、自动微分（I 域）；多项式方程组与量词消去的算法本身（D 域）。

## 参考文献

**非线性规划**

- Nocedal 与 Wright,《Numerical Optimization》第二版, 2006。
- Karush 的硕士论文, 1939；Kuhn 与 Tucker, "Nonlinear programming", 1951。
- Gauvin, "A necessary and sufficient regularity condition to have bounded multipliers in nonconvex programming", 1977。
- Han, "A globally convergent method for nonlinear programming", 1977；Powell, "A fast algorithm for nonlinearly constrained optimization calculations", 1978。
- Wächter 与 Biegler, "On the implementation of an interior-point filter line-search algorithm for large-scale nonlinear programming", 2006；"Failure of global convergence for a class of interior point methods for nonlinear programming", 2000。
- Hestenes, "Multiplier and gradient methods", 1969；Powell, "A method for nonlinear constraints in minimization problems", 1969。
- Hock 与 Schittkowski,《Test Examples for Nonlinear Programming Codes》, 1981。

**无导数与大规模方法**

- Nelder 与 Mead, "A simplex method for function minimization", 1965。
- McKinnon, "Convergence of the Nelder–Mead simplex method to a nonstationary point", 1998。
- Lagarias、Reeds、Wright 与 Wright, "Convergence properties of the Nelder–Mead simplex method in low dimensions", 1998。
- Nocedal, "Updating quasi-Newton matrices with limited storage", 1980；Liu 与 Nocedal, "On the limited memory BFGS method for large scale optimization", 1989。
- Moré 与 Thuente, "Line search algorithms with guaranteed sufficient decrease", 1994。
- Steihaug, "The conjugate gradient method and trust regions in large scale optimization", 1983。
- Dembo、Eisenstat 与 Steihaug, "Inexact Newton methods", 1982。
- Moré、Garbow 与 Hillstrom, "Testing unconstrained optimization software", 1981。

**线性、二次与整数规划**

- Dantzig,《Linear Programming and Extensions》, 1963。
- Bland, "New finite pivoting rules for the simplex method", 1977。
- Klee 与 Minty, "How good is the simplex algorithm?", 1972。
- Farkas 关于线性不等式组的论文, 1902。
- Applegate、Cook、Dash 与 Espinoza, "Exact solutions to linear programming problems", 2007。
- Gleixner、Steffy 与 Wolter, "Iterative refinement for linear programming", 2016。
- Koch, "The final NETLIB-LP results", 2004。
- Karmarkar, "A new polynomial-time algorithm for linear programming", 1984；Mehrotra, "On the implementation of a primal-dual interior point method", 1992。
- Wolfe, "The simplex method for quadratic programming", 1959；Goldfarb 与 Idnani, "A numerically stable dual method for solving strictly convex quadratic programs", 1983。
- Land 与 Doig, "An automatic method of solving discrete programming problems", 1960；Dakin, "A tree-search algorithm for mixed integer programming problems", 1965。
- Jeroslow, "Trivial integer programs unsolvable by branch-and-bound", 1974。
- Neumaier 与 Shcherbina, "Safe bounds in linear and mixed-integer linear programming", 2004。
- Cook、Koch、Steffy 与 Wolter, "A hybrid branch-and-bound approach for exact rational mixed-integer programming", 2013。
- Schrijver,《Theory of Linear and Integer Programming》, 1986。

**全局优化与精确最值**

- Hansen 与 Walster,《Global Optimization Using Interval Analysis》第二版, 2004。
- Kearfott,《Rigorous Global Search: Continuous Problems》, 1996。
- Du 与 Kearfott, "The cluster problem in multivariate global optimization", 1994。
- Safey El Din, "Computing the global optimum of a multivariate polynomial over the reals", 2008。
- Lasserre, "Global optimization with polynomials and the problem of moments", 2001。
- Rinnooy Kan 与 Timmer, "Stochastic global optimization methods", 1987。
- Cox、Little 与 O'Shea,《Ideals, Varieties, and Algorithms》。
- Collins, "Quantifier elimination for real closed fields by cylindrical algebraic decomposition", 1975。
- Basu、Pollack 与 Roy,《Algorithms in Real Algebraic Geometry》。

**拟合**

- Coleman 与 Li, "An interior trust region approach for nonlinear minimization subject to bounds", 1996。
- Lawson 与 Hanson,《Solving Least Squares Problems》, 1974。
- Huber, "Robust estimation of a location parameter", 1964。
- Holland 与 Welsch, "Robust regression using iteratively reweighted least-squares", 1977。
- Hoerl 与 Kennard, "Ridge regression: biased estimation for nonorthogonal problems", 1970。
- Tibshirani, "Regression shrinkage and selection via the lasso", 1996。
- Friedman、Hastie 与 Tibshirani, "Regularization paths for generalized linear models via coordinate descent", 2010。
- Boggs、Byrd 与 Schnabel, "A stable and efficient algorithm for nonlinear orthogonal distance regression", 1987。
- Boggs 与 Rogers, "Orthogonal distance regression", 1990。
