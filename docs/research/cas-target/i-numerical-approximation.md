---
kind: research
date: 2026-10-13
baseline: [casxi-cas@d87d2bc5]
codes: [I1, I2, I3, I4, I5, I6, I7]
---

# CAS 目标域 I：数值逼近求积与变换

整理日期：2026-10-13（America/Los_Angeles）。本文展开 [CAS 目标功能全集](../../../archive/plans/archive/cas-target-scope.md#i-数值逼近求积与变换) 中 I 域的每个子功能：功能描述、示例、理论基础、实际应用、接口与结果、前置条件、工程要点和验证方法。纳入范围以全集文档为准；本文是候选研究，不代表算法已被采纳或任何功能已验收。文献按作者、题名和年份给出，整理时没有逐一在线核对版本与链接。实现现状依据 `casxi-cas` 的 `main@d87d2bc5`。

## 域概览

I 域提供"由函数或数据得到数值对象"的一元与低维工具：由离散数据或表达式构造可复用的逼近函数（I1），计算定积分的数值（I2），在点上求导数、梯度和 Jacobian（I3），在区间内找全标量方程的根并求单变量极值（I4），对无穷级数、数列极限和无穷乘积求值（I5），做离散 Fourier 变换与卷积（I6），并为这些算法提供 binary64 入口（I7）。计算器上的数值求解、数值积分、数值导数、函数最值和频谱分析都落在这里。

对库内其他域，本域是数值基础设施。[J 域](j-optimization.md) 的大模型优化依赖 I3 的自动微分，一维全局搜索依赖 I4；[K 域](k-numerical-differential-equations.md) 的配置法和隐式方法依赖 I1 与 I3；Q 域的图形分析（视窗内的零点、极值、交点、定积分）直接调用 I4 与 I2；[M 域](m-statistics.md) 的分布函数与期望在没有闭式时使用 I2；A 域与 [C 域](c-symbolic-calculus.md) 用 I2、I5 对特殊函数求值和符号结果做独立抽查。

当前基础以实现仓库的契约文档为准。

- `docs/features/numerics/evaluation.md`、`docs/features/numerics/elementary-enclosures.md` 与 `docs/features/numerics/roots-and-quadrature.md`：`RealBall` 是端点为二进有理数的闭区间，`ComplexBall` 是由两个这样的区间构成的矩形，运算逐端点向外舍入；`Precision` 分别保存目标位数、舍入方式、绝对与相对容差、初始与最大保护位、迭代上限。`numerical_root` 在端点异号（或端点恰为根）且整个闭区间上连续的括区内做二分，返回的区间至少含一个根，不声明唯一，也不声明找全。`numerical_integral` 接受有限的有理端点，要求被积函数在整条闭路径上有定义且连续；它用符号求导得到的七次 Taylor 多项式逐单元积分，以八阶导数的区间界控制余项，瑕积分、奇异端点和未判定的分段边界不在其证书范围内。
- `docs/features/equations/real-roots.md` 与 `docs/features/algebra/complex-algebraic.md`：有理系数多项式的全部实根与复根，带重数和互不相交的隔离证书。
- `docs/features/nonlinear/root-boxes.md`：`certify_root_box` 对有限盒上的方阵实系统给出无根、唯一根或未知三种结论（Krawczyk 算子），`search_root_boxes` 保留完整的二分与收缩树，证书可重放。
- `docs/features/nonlinear/local-roots.md`：从初始点出发的阻尼 Newton 与 Levenberg–Marquardt 局部求根，结果是候选，不证明存在或唯一。
- `docs/features/nonlinear/models.md`：模型的导数默认由符号求导得到，差分不会被悄悄替换进来。
- `docs/features/linear-algebra/orthogonal.md` 与 `docs/features/nonlinear/fitting.md`：精确最小二乘（给出全部极小元）和加权非线性最小二乘。

没有的东西同样明确：没有插值或逼近函数对象，没有瑕积分、无穷区间和多重积分的数值入口，没有自动微分，没有序列加速，没有离散变换，也没有任何浮点运算路径（`docs/features/nonlinear/local-roots.md` 写明不做隐式的 binary64 转换）。

组织本域的主线是保证等级。现有数值结果要么是严格包络，要么是明确声明"不是证明"的局部候选。本域要加入的许多经典算法只能给出误差估计，引入它们的前提是结果类型按保证等级分开，使估计值无法混入需要证书的计算。

与其他域的分工：符号积分、极限、级数、求和与积分变换归 C 域；有理系数多项式的精确求根已经实现，方程求解的扩展归 [D 域](d-equations.md)；多元优化归 J 域；微分方程的积分器归 K 域；特殊函数的求值内核归 X3 与 A 域；随机数发生器归 M 域；浮点后端自身的设计归横切工程 X6（见 [横切前置工程](x-cross-cutting.md)）。

## 域内共同约定

- **数的表示**：带证书的路径使用现有的 `RealBall` 与 `ComplexBall`，输入沿用 `NumericInput`（精确有理数、代数数或保留不确定度的矩形）。NaN 与无穷不是数值；无穷积分限用显式的端点类型表示。
- **保证等级**：每个结果携带下表四个等级之一（拟定枚举 `Guarantee`）。结果的等级取所用方法的等级与全部输入等级中的最低者，后续运算不能使它升高；只存在由高到低的显式转换。

| 等级 | 在本域的含义 | 结果承载方式 |
| --- | --- | --- |
| `Exact` | 精确输入上的精确算术，没有任何近似 | 有理数、代数数或精确多项式 |
| `Certified` | 给出的集合包含数学上的真值，对输入包络内的每一组取值都成立；依据是区间算术加解析余项界，或可重放的证书 | 现有的 `NumericResult`、`RealBall`、`ComplexBall` 与证书对象 |
| `Estimated` | 给出一个值和一个误差估计；估计来自方法的渐近模型，在光滑性假设下通常可靠，但未对当前输入证明 | 拟定的 `NumericEstimate`，注明估计的类型 |
| `Heuristic` | 只有一个值，没有误差信息 | 拟定的 `NumericEstimate`，误差估计为空 |

- **构造保证与逼近保证分开**：一个对象是否精确满足它的定义条件，与它离被逼近的函数有多远，是两个独立的陈述，分别报告。
- **类型分离**：`NumericEstimate` 不能转成包络，不能作为要求包络的参数。把估计值变成证书的唯一途径是把它当作候选，交给一个带证书的入口重新验证；验证产生新的结果，原结果不变。
- **显式的精度与上限**：每个入口接收 `Precision` 或本功能的选项对象，其中的容差、迭代上限、细分上限、取值次数上限都是显式值并在结果中回显。
- **状态与错误**：达到容差、未达容差、触及迭代或细分上限、定义域未定、没有括区、疑似发散、方法不适用，都是 `Ok` 内的状态。资源超限、取消、超时、非法输入（区间反向、维数不符、节点重复）和确定的域错误是 `Err`。搜索类算法的细分次数、深度与最小宽度是数学搜索界，触及后返回不完整的结果；`Context` 耗尽是错误。
- **不自动更换方法**：带证书的方法失败时返回状态，不悄悄改用估计方法。方法由调用方选择；选择自动策略时，结果回显实际使用的方法。
- **函数输入**：表达式与模型保留原定义域和假设，求值时检查。只能逐点求值、没有区间扩张的函数，最高只能得到 `Estimated`。
- **确定性与随机性**：相同的输入、选项和限额给出相同的结果。随机方法接收显式的种子或流对象，算法标识写入结果。
- **枚举可扩展**：新增的公开枚举标注 `#[non_exhaustive]`。文中出现的新名称都是拟定的。

## 子功能

### I1 插值与逼近

**功能描述**

输入有两种：一组节点与函数值（有理数或包络，节点互异），或一个表达式加区间与次数或容差。输出是拥有式的逼近函数对象，可求值、求导、求积分，并记录节点、方法和有效区间。包含七种构造：

- 多项式插值：过 $n+1$ 个点的唯一的次数不超过 $n$ 的多项式，以重心形式保存，有理数据可显式转成 $\mathbb{Q}[x]$ 上的多项式。
- 三次样条：二阶连续的分段三次函数；端点条件（自然、给定端点斜率、not-a-knot、周期）是必填参数。
- 保形插值：一阶连续的分段三次 Hermite 插值，在数据单调的区段上保持单调，不产生数据中没有的极值。
- B 样条：给定次数与节点向量的基表示，支持插值和最小二乘拟合两种构造。
- 有理插值与 Padé：重心型有理插值，以及由 Taylor 系数构造的 $[m/n]$ 型 Padé 逼近。由符号级数得到 Padé 逼近的入口归 C 域，两者共用同一个构造核心。
- Chebyshev 逼近：在 Chebyshev 点上插值并自适应提高次数，直到系数衰减到容差以下。
- 最佳一致逼近：给定次数下使最大误差最小的多项式。

只有数据而没有背后的函数时，逼近保证不适用，结果不报告误差。不做散乱数据的多元插值、张量积曲面和带任意阶导数条件的一般 Hermite–Birkhoff 插值。

**示例**

```text
多项式插值 (0,1), (1,3), (2,7)        →  p(x) = x^2 + x + 1；p'(x) = 2x + 1；[0,2] 上的积分为 20/3
自然三次样条 (0,0), (1,1), (2,0)      →  [0,1] 上 s(x) = -x^3/2 + 3x/2，[1,2] 上对称；s(1/2) = 11/16
保形插值 (0,0), (1,0), (2,1), (3,1)   →  [0,1] 上恒为 0，[1,2] 上为 3t^2 - 2t^3（t = x - 1），[2,3] 上恒为 1
  同一数据的自然三次样条              →  在 x = 1/2 处取 -1/8，越出数据的范围 [0,1]
最佳一致逼近 x^2 在 [0,1]，次数 1     →  p(x) = x - 1/8，最大误差 1/8，在 0、1/2、1 处等振荡
等距节点插值 1/(1+25x^2) 在 [-1,1]    →  10 次时最大误差约 1.92，20 次时约 59.8；结果附带病态诊断
[1/1] 型有理插值 (0,0), (1,1), (2,1)  →  线性化方程的解约分后是常数 1，不经过 (0,0)；状态为存在不可达点
```

**理论基础**

各方法的适用场景、构造算法、误差性质和已知病态如下。

| 方法 | 适用场景 | 构造算法 | 误差性质 | 已知病态 |
| --- | --- | --- | --- | --- |
| 多项式插值 | 点数少的光滑数据；节点可自选的函数 | 重心权 $w_j = 1/\prod (x_j - x_k)$，构造 $O(n^2)$，求值 $O(n)$ | $f^{(n+1)}(\xi)/(n+1)! \cdot \prod (x - x_i)$ | 等距节点高次插值的 Runge 现象；单项式基下的 Vandermonde 方程组病态 |
| 三次样条 | 点数多的光滑数据 | 节点处的二阶导数满足对角占优的三对角方程组， $O(n)$ | 给定端点斜率时不超过 $(5/384) h^4 \max \lvert f'''' \rvert$；自然端点条件在端点附近降为二阶 | 不保单调，陡变数据上过冲；全局构造，改一个点影响所有区段 |
| 保形插值 | 必须保持单调或不许过冲的数据 | 节点导数取相邻割线斜率的加权调和平均（Fritsch 与 Butland 1984），割线变号处取零 | 单调区段三阶，数据的极值处二阶 | 只有一阶连续；极值被削平 |
| B 样条 | 需要局部控制的曲线；带噪声数据的平滑拟合 | Cox–de Boor 递推定义基函数，de Boor 算法求值，带状方程组 | 光滑函数的 $k$ 阶样条逼近为 $h^k$ 阶 | 节点与数据点不满足 Schoenberg–Whitney 条件时插值矩阵奇异 |
| 有理插值与 Padé | 有极点或渐近线的函数；把级数延拓到收敛圆之外 | Floater–Hormann 重心权；Padé 解线性方程组 $q f - p = O(x^{m+n+1})$ | Floater–Hormann 为 $h^{d+1}$ 阶；Padé 只保证展开点处的接触阶 | 经典有理插值有不可达点和区间内的伪极点；Padé 表有退化块 |
| Chebyshev 逼近 | 区间上可任意取值的光滑函数 | 在 $\cos(k\pi/n)$ 上取值，离散余弦变换得系数（见 I6），Clenshaw 递推求值 | 解析函数为几何收敛，误差不超过 $4M \rho^{-n}/(\rho - 1)$ | 有间断或尖点时只有代数收敛，需先分段 |
| 最佳一致逼近 | 固定次数下追求最小的最大误差，例如基本函数内核的系数表 | Remez 交换算法 | 等振荡定理刻画最优；de la Vallée Poussin 定理给下界 | 依赖好的初始参考点；非光滑函数上交换收敛慢 |

- 重心公式 $p(x) = (\sum w_j f_j/(x - x_j)) / (\sum w_j/(x - x_j))$ 数值稳定（Berrut 与 Trefethen 2004；Higham 2004）。插值算子的条件数是 Lebesgue 常数：等距节点时按 $2^{n+1}/(e n \ln n)$ 指数增长，Chebyshev 点时只按 $(2/\pi) \ln(n+1)$ 增长。Runge 现象是前者的后果，所以默认方法应是分段的或用 Chebyshev 节点的。
- 自然样条在所有二阶连续的插值函数中使 $s''$ 的平方积分最小；给定端点斜率时的误差常数 $5/384$ 是最优的（Hall 与 Meyer 1976）。样条理论与 B 样条算法见 de Boor《A Practical Guide to Splines》。
- 保形条件（Fritsch 与 Carlson 1980）：区段两端的导数与割线斜率 $\delta$ 同号，且两个比值的平方和不超过 9，则该段单调； $\delta$ 为零时两端导数必须为零。
- Chebyshev 误差界中， $\rho$ 是 $f$ 解析且模不超过 $M$ 的 Bernstein 椭圆（焦点 $\pm 1$）的半轴之和（Trefethen《Approximation Theory and Approximation Practice》）。
- 等振荡定理： $n$ 次多项式是最佳一致逼近，当且仅当误差在 $n+2$ 个点上正负交错地达到最大模。Remez 算法（1934）在"解参考点上的等振荡方程组"和"把参考点换成误差的局部极值点"之间迭代。误差在 $n+2$ 个点上交错时，最佳误差不小于这些点上误差模的最小值，这给出可验证的下界。
- 有理逼近见 Floater 与 Hormann（2007）以及 Baker 与 Graves-Morris《Padé Approximants》。

**实际应用**

- 查表与校准：物性表的中间值；传感器校准曲线（热电偶的电压与温度）必须单调，用保形插值避免过冲。
- 计算器上由数据点生成可继续求导、求积分的曲线，而不是只得到一组系数。
- 用 Chebyshev 逼近代替求值昂贵的函数，再交给求根与求积；最佳一致逼近用来生成 X6 基本函数内核的系数表。
- 库内：K 域的配置法，Q 域的取样与图形分析，I2 的 Clenshaw–Curtis 与 Filon 公式，I5 中 $\varepsilon$ 算法与 Padé 逼近的对应关系。

**接口与结果**

以下名称均为拟定。`InterpolationMethod` 列出七种构造及其必填参数（端点条件、次数、节点向量、 $[m/n]$ 型）。`Approximant` 是拥有式值，提供 `evaluate`、`derivative`、`antiderivative`、`integral`、`domain`、`method`、`nodes`，对应 `Value::Approximant` 与 `Operation::Approximation`。区间外求值是域错误，除非请求显式选择外推方式。

`ApproximationResult` 携带逼近对象、状态和两个等级。构造保证：有理数据上的多项式、样条、保形、B 样条、重心有理插值和 Padé 都由有理算术解出，是 `Exact`；Chebyshev 点是无理数，系数是包络，是 `Certified`。逼近保证只在被逼近函数给定时报告：由高阶导数或 Bernstein 椭圆上的区间界推出的误差界是 `Certified`，仅由系数衰减或 Remez 迭代残量推出的是 `Estimated`。状态有 `Constructed`、`ToleranceNotReached`、`UnattainablePoint`、`DegeneratePade`、`SpuriousPole`、`IterationLimit`、`IndeterminateDomain`；节点重复、维数不符是输入错误。

**前置条件**

cas/F02、cas/F11（ $\mathbb{Q}[x]$ 多项式与有理函数，用于精确转换）、cas/F18（包络求值）、cas/F26、cas/F30（最小二乘与带状方程组）、cas/F32（函数输入与用于误差界的符号导数）；I6（余弦变换，可先用直接求和代替）、I4（Remez 算法每步的极值搜索）；C 域的 Padé 入口；X6（逼近函数的浮点求值）。

**工程要点**

- 顺序：重心多项式插值及其到精确多项式的转换，三次样条与保形插值，B 样条，Chebyshev 逼近，有理插值与 Padé，最佳一致逼近。
- 有理数据的精确系数在转成单项式形式时会迅速变长；默认保留重心或分段形式，转换前按限额预检。
- 等距高次插值仍然照算，但结果附带 Lebesgue 常数的估计作为诊断；自动策略只在分段方法与 Chebyshev 节点中选择。
- 计费点：重心权的每个节点、三对角消元的每一行、Chebyshev 的每次加倍、Remez 的每轮交换。规模承诺以实测为准。

**验证方法**

- 精确恒等式：对次数不超过 $n$ 的多项式取样再插值，得到同一个多项式；给定端点斜率或 not-a-knot 的样条重现三次多项式；B 样条基函数之和恒为 1。
- 保形性质：随机单调数据上，每个区段的导数是有理系数二次式，用现有的实根隔离精确验证它不变号。
- 闭式答案： $x^n$ 在 $[-1, 1]$ 上的 $n-1$ 次最佳逼近误差为 $2^{1-n}$； $\exp$ 的 Padé 逼近有显式公式。
- 参考：mpmath 的 `pade` 与 `chebyfit`、SciPy 的 `CubicSpline`、`PchipInterpolator`、`BSpline`（binary64 行为）。
- 反例：Runge 函数的等距插值、重复节点、不可达点、 $\cos(x)$ 的 $[1/1]$ 型 Padé 逼近不存在、带尖点函数的 Chebyshev 逼近不收敛到容差。

### I2 求积

**功能描述**

在现有有限区间证书求积之上增加六类问题。奇性的类型和位置由调用方在请求中声明，库不猜测。

- 端点奇性：被积函数形如 $(x - a)^\alpha g(x)$（ $\alpha \gt -1$）或 $\ln(x - a) g(x)$， $g$ 在闭区间上光滑。
- 无穷区间：半直线与整条直线。
- 振荡被积函数： $f(x) \sin(\omega x)$、 $f(x) \cos(\omega x)$、 $f(x) \exp(i \omega x)$，以及相位为 $g(x)$ 且 $g'$ 不变号的一般形式。
- 主值积分： $f(x)/(x - c)$ 在含 $c$ 的区间上的 Cauchy 主值。
- 低维多重积分：盒子，以及由累次上下限 $g_1(x) \le y \le g_2(x)$ 给出的区域。
- 高维积分：盒子上的 Monte Carlo 与准 Monte Carlo 估计。

内部奇点的位置必须由调用方给出，或来自 C 域的符号分析；未声明的内部奇点使结果状态为定义域未定。数值方法不证明积分发散，发散的证明归 C 域。不做曲线与曲面积分（H 域），也不直接接受由一般不等式描述的区域（先由 D 域化为累次上下限）。

**示例**

```text
x^(-1/2) 在 [0,1]，声明端点指数 -1/2     →  2 的 Certified 包络
sin(x)/x 在 [0,∞)，声明振荡权 sin(x)     →  pi/2 ≈ 1.5707963，Estimated（条件收敛）
1/x 在 [-1,2] 的主值，声明极点 0         →  ln 2 ≈ 0.6931472
x*y 在 0 ≤ y ≤ x ≤ 1 上的二重积分        →  1/8
exp(-10^6*(x-1/3)^2) 在 [0,1]          →  真值约 1.7725e-3；15 点 Gauss–Kronrod 公式首轮给出的值与误差估计都约为 0
1/x 在 [0,1]                           →  状态为疑似发散，不给数值，也不声明"已证明发散"
```

**理论基础**

现有证书求积在每个单元上积分七次 Taylor 多项式，余项不超过 $2 \sup \lvert f^{(8)} \rvert \cdot H^9/9!$（`docs/features/numerics/roots-and-quadrature.md`）。它的严格性来自对整个单元做区间求值，而不是在有限个点上取样。新方法各自解决的被积函数如下。

| 方法 | 解决的被积函数 | 核心思想 | 保证等级与理由 |
| --- | --- | --- | --- |
| 带权 Taylor 单元 | 声明了幂型或对数型端点奇性 | 在端点展开光滑因子 $g$， $(x - a)^{\alpha+j}$ 逐项精确积分，余项由 $g$ 的高阶导数区间界控制 | `Certified`：余项有严格上界 |
| 截断加尾界 | 无穷区间上尾部有可证明的控制函数 | 经 $x = 1/t$ 换元后表达式在 $t = 0$ 有区间扩张，或属于声明的幂衰减、指数衰减族，尾部积分有闭式上界 | `Certified`；条件不满足时方法不适用 |
| Gauss–Kronrod 自适应 | 分段光滑的一般函数 | 7 点 Gauss 公式与共用节点的 15 点 Kronrod 公式之差作误差估计，误差最大的单元优先二分（QUADPACK） | `Estimated`：估计来自两个取样公式之差 |
| 双指数变换 | 端点有幂型或对数奇性而内部解析的函数；无穷区间 | 换元 $x = \tanh((\pi/2) \sinh t)$ 使被积函数双指数衰减，再用等距梯形公式（Takahasi 与 Mori 1974） | `Estimated`：估计来自相邻加密层之差 |
| Filon 型 | $f(x) \exp(i \omega x)$， $f$ 光滑 | 只对 $f$ 做多项式逼近，矩 $\int x^k \exp(i \omega x) \thinspace dx$ 用闭式，单元大小与 $\omega$ 无关 | $f$ 用带余项的 Taylor 多项式时为 `Certified`（振荡因子的模为 1，余项界不变）；用插值多项式时为 `Estimated` |
| Levin 型 | $f(x) \exp(i \omega g(x))$， $g'$ 不变号 | 用配置法求 $p' + i \omega g' p = f$ 的非振荡解，积分等于 $p \exp(i \omega g)$ 的端点差 | `Estimated` |
| 奇性相减 | 主值积分 | 主值等于 $(f(x) - f(c))/(x - c)$ 的普通积分加 $f(c) \ln((b - c)/(c - a))$；前者在 $c$ 附近用 Taylor 展开表示 | `Certified` |
| 累次证书求积 | 二到三维的光滑函数 | 内层积分的包络作为外层被积函数的值 | `Certified`；成本随维数指数增长 |
| Genz–Malik 自适应 | 低维盒上的光滑函数 | 七次与五次的嵌入全对称公式，每盒 $2^d + 2d^2 + 2d + 1$ 个点，按四阶差分选二分方向 | `Estimated` |
| Monte Carlo | 高维、方差有限 | 样本均值乘体积，标准误 $V s/\sqrt{N}$，收敛阶 $N^{-1/2}$ 与维数无关 | `Estimated`；估计的类型是统计标准误，是概率陈述而不是界 |
| 准 Monte Carlo | 高维且变差有界 | Sobol 或 Halton 低偏差序列；误差受 Koksma–Hlawka 不等式控制 | 未随机化时为 `Heuristic`（界不可计算）；随机化并独立重复后按标准误为 `Estimated` |

两次求积结果相近不能证明准确，现有契约已经写明这一点（`docs/features/numerics/roots-and-quadrature.md`）。任何只在有限个点取值的公式都可以被骗过：在全部取样点之间放一个窄峰，两个公式都看不见它，差值为零而真误差任意大（Kahan 1980；Lyness 1983）。上面示例中的窄 Gauss 峰就是这样：最近的取样点离峰中心约 0.036，该处的函数值约为 $\exp(-1300)$，远低于任何实用的容差。证书方法对整个单元做区间求值，导数界会"看见"这个峰并强制细分。因此 `Estimated` 与 `Certified` 的结果使用不同的类型。

双指数变换对内部奇点和强振荡的被积函数会失败，而且此时它的误差估计同样不可靠。无穷区间上的振荡积分把相邻零点之间的积分当作交错级数，再用 I5 的序列加速求和；Filon 与 Levin 方法分别见 Filon（1928）与 Levin（1982）。对解析的被积函数，另一条带证书的路线是 Gauss–Legendre 公式加 Bernstein 椭圆上的界（Johansson 2018）。多维公式见 Genz 与 Malik（1980），准随机序列见 Niederreiter（1992）。

**实际应用**

- 微积分教学中反常积分的数值检查，例如 $\exp(-x^2)$ 在半直线上的积分。
- 概率：没有闭式的分布函数与尾概率（M 域）。
- 物理与工程：Fourier 型积分与衍射积分（振荡），Kramers–Kronig 关系与 Hilbert 变换（主值），平面区域的面积矩和质心（二重积分），多元分布下的期望（高维）。
- 库内：Q 域图形分析中的定积分与弧长；C 域对符号定积分结果的数值抽查；X3 用独立的求积验证特殊函数求值。

**接口与结果**

以下名称均为拟定。`QuadratureProblem` 持有被积模型、积分变量、区域（`Interval`、`Box`、`Iterated`）、声明的奇性（`Algebraic { at, exponent }`、`Logarithmic { at }`、`Pole { at }`）和振荡权。`QuadratureMethod` 由调用方选择。`Certified` 方法返回现有的 `NumericResult`；`Estimated` 与 `Heuristic` 方法返回 `NumericEstimate`，字段有舍入值、误差估计及其类型（`RuleDifference`、`Extrapolation`、`StandardError`）、取值次数、细分次数和状态。状态 `ToleranceMet`、`ToleranceNotMet`、`SubdivisionLimit`、`EvaluationLimit`、`RoundoffLimited`、`DivergenceSuspected`、`IndeterminateDomain`、`MethodNotApplicable` 都在 `Ok` 内；`ToleranceMet` 刻意不叫 `Converged`，后者只用于包络证明了误差目标的情形。区间反向、维数不符、不大于 $-1$ 的奇性指数是输入错误。随机方法的种子与算法标识写入结果。

**前置条件**

cas/F18（现有证书求积与初等函数包络）、cas/F16、cas/F19（符号求导与奇点的符号分析）、cas/F32（多元被积模型）、cas/F05（Legendre 多项式是有理系数多项式，Gauss 节点可由实根隔离得到严格包络）；I5（交错级数加速）、I1（Clenshaw–Curtis 与 Filon 公式所需的多项式逼近）；X6（`Estimated` 方法的浮点路径）；M 域的随机流（仅随机求积）。

**工程要点**

- 顺序：先把现有 Taylor 单元推广到声明的端点奇性与主值，再做带尾界的无穷区间；`NumericEstimate` 落地后加入 Gauss–Kronrod 与双指数变换，随后是振荡积分、多重积分和随机方法。
- 双指数变换的节点向端点双指数聚集，被积函数应以"到端点的距离"为自变量求值，否则 $1 - x$ 的相消会毁掉端点附近的值。
- Filon 矩的前向递推在 $\omega H$ 很小时相消严重，区间算术下表现为包络变宽；此时改用矩的 Taylor 级数或提高工作精度。
- 多重积分的单元数随维数指数增长，维数上限和单元上限是显式选项。
- 计费点：每次被积函数求值、每次单元二分；优先队列的长度受节点上限约束；嵌套积分共用同一个 `Context`；随机方法按固定大小的批次检查取消。

**验证方法**

- 独立答案：Beta 积分、Gauss 积分、 $\sin(x)/x$ 在半直线上的积分 $\pi/2$、 $\cos(\omega x)/(1+x^2)$ 在半直线上的积分 $(\pi/2) \exp(-\omega)$、主值的对数闭式，以及由已知原函数求导得到的制造函数。
- `Certified` 包络必须包含 mpmath 与 Arb 的高精度参考值；证书可在独立的有理区间实现上重放。
- `Estimated` 方法在测试集上统计"真误差不超过估计"的比例并记录，不要求百分之百。
- 反例：窄峰函数（估计方法给错值，证书方法给对值或报告未达容差）、 $1/x$ 在 $[0, 1]$ 上发散、未声明的内部奇点、 $x^{-0.999}$ 的慢收敛、 $\omega$ 很大时非振荡方法触及上限。
- 随机方法：固定种子在各平台逐位重现；多个种子下真误差落在两倍标准误内的比例接近 95%；Genz 的多维测试函数族。

### I3 数值微分

**功能描述**

在一点上计算导数值：标量函数的一阶与高阶导数，模型的梯度、Jacobian、Jacobian 与向量的乘积、Hessian 与向量的乘积。五种方法由调用方显式选择：

- 符号求导后求值：现有路径，保持为默认。
- 前向自动微分：沿求值过程同时传播值与方向导数，高阶导数用截断 Taylor 算术。
- 反向自动微分：先记录求值轨迹，再从输出向输入回传伴随量，一次回传得到标量函数的全部偏导数。
- 中心差分加 Richardson 外推：只需要逐点求值，用于没有符号表示的函数（由程序、数值积分或数据定义）。
- 复步法： $f'(x) \approx \mathop{\mathrm{Im}} f(x + ih)/h$，用于在实轴上取实值的解析函数。

自动微分处理的是求值过程而不是函数本身：分段函数的分支必须在该点可判定，落在分段边界上时状态为不可微或未定，不给单侧值。`abs` 等非解析运算使复步法不适用。带噪声数据的求导先用 I1 构造逼近再求导，不在这里直接差分。

**示例**

```text
exp(x)/(sin(x)^3 + cos(x)^3) 在 x = 3/2   →  3.6220337007163…；符号求导与自动微分给 Certified 包络
同一函数，复步法 h = 1e-20（binary64）     →  3.622033700716326，Estimated
exp(x) 在 0，前向差分 h = 1e-15（binary64）→  1.1102230246251565，相对误差 11%；复步法给 1.0
x1^2 + … + x1000^2 的梯度                 →  反向模式一次回传得到 1000 个分量；前向模式需要 1000 个方向
abs(x) 在 0                               →  符号求导与自动微分：不可微；中心差分会给出 0，所以差分结果不高于 Estimated
sin(x)/x 在 0                             →  表达式在该点无定义，状态为定义域未定，不取极限值
```

**理论基础**

| 方法 | 误差来源 | 成本 | 保证等级与理由 |
| --- | --- | --- | --- |
| 符号求导 | 无截断误差，求值误差由区间包络 | 表达式可能膨胀：乘积法则复制子式， $n$ 元 Hessian 有 $n^2$ 个条目 | `Certified`；结果还是可化简、可再求导、可做区间扩张的表达式 |
| 前向自动微分 | 同上 | 每个方向约为一次函数求值的小常数倍；完整 Jacobian 需要 $n$ 个方向 | 区间算术下为 `Certified`；binary64 下为 `Heuristic` |
| 反向自动微分 | 同上 | 梯度的运算量是函数求值的小常数倍，与 $n$ 无关；需保存轨迹，内存与运算次数成正比 | 同前向 |
| 外推差分 | 截断误差 $h^2 f'''/6$ 加舍入误差 $\varepsilon \lvert f \rvert/h$ | 每层两次函数求值 | `Estimated`：估计来自外推表相邻项之差 |
| 复步法 | 截断误差 $h^2 f'''/6$，没有相减相消 | 一次复数求值 | `Estimated`：三阶导数没有界 |

- 自动微分把函数分解为基本运算的序列并逐步应用链式法则，得到的是该序列的精确导数，没有截断误差（Griewank 与 Walther《Evaluating Derivatives》）。反向模式下，标量函数梯度的运算量不超过函数求值的固定小倍数（Baur 与 Strassen 1983）。输出少输入多用反向，输入少输出多用前向；Hessian 与向量的乘积用"前向套反向"在常数倍成本内得到。稀疏 Jacobian 可按列着色合并方向（Curtis、Powell 与 Reid 1974），现有模型已提供保守的稀疏模式（`docs/features/nonlinear/models.md`）。
- 中心差分的截断误差随 $h$ 减小，舍入误差随 $h$ 增大；binary64 下最优步长约为 $\varepsilon^{1/3}$，只能得到约三分之二的有效位。Richardson 外推用步长 $h, h/2, h/4, \dots$ 的差分值逐列消去 $h^2, h^4, \dots$ 项（Ridders 1982）。在可控精度算术中舍入项可以靠提高工作精度压低， $k$ 阶导数需要的额外位数约为 $k \log_2(1/h)$。
- 复步法没有相减， $h$ 可以取到 $10^{-20}$ 而不损失精度（Lyness 与 Moler 1967；Squire 与 Trapp 1998；Martins、Sturdza 与 Alonso 2003）。前提是函数解析，并且求值中的每个基本运算在复数上都是同一个解析函数的延拓。
- 取舍：小模型用符号导数，大模型用自动微分，没有符号表示时才用差分或复步法。符号与自动微分两条路径在同一点的包络必须相交，不相交是内部错误。

**实际应用**

- 计算器的数值导数键：默认走符号求导加证书求值；只有函数没有符号表示时才用差分，并把等级显示出来。
- J 域：大模型的梯度与 Hessian–向量乘积（有限内存 BFGS、Newton-CG、内点法）。K 域：隐式方法的 Jacobian；伴随敏感度是沿时间方向的反向模式。
- M 域：极大似然的得分向量与观测信息矩阵。L 域：一阶不确定度传播所需的偏导数。
- 教学：用同一个函数展示差分步长的误差折中。

**接口与结果**

以下名称均为拟定。`DerivativeMethod`（`Symbolic`、`ForwardAd`、`ReverseAd`、`ExtrapolatedDifference`、`ComplexStep`）是必选参数，延续"差分不被悄悄替换进来"的现有约定。`FunctionModel` 增加在点上的 `jacobian_vector_product`、`vector_jacobian_product`、`gradient_at`、`hessian_vector_product`。记录好的求值轨迹是拥有式的 `DerivativeTape`，可在多个点和多个方向上复用。`Certified` 方法返回现有的 `BallMatrix`；`Estimated` 方法返回 `NumericEstimate`，并回显实际步长与外推层数。状态：`Computed`、`ToleranceNotMet`、`RoundoffLimited`、`NotDifferentiable`、`IndeterminateDomain`、`MethodNotApplicable`。轨迹超过节点或字节限额是资源错误。

**前置条件**

cas/F16（符号求导与函数定义域）、cas/F18（实与复包络求值）、cas/F32（模型与 Jacobian 稀疏模式）、cas/F31（稀疏 Jacobian 的存放）；X2（每个登记函数的局部导数规则，以及"实轴上取实值的解析函数"标记）；X6（binary64 路径）；P 域的编译求值与本功能共用求值轨迹的表示。

**工程要点**

- 顺序：先在共享子式的求值轨迹上做区间前向模式，再做带内存预算的反向模式和 Hessian–向量乘积，最后是外推差分与复步法。
- 轨迹的节点数在记录之前按限额预检；长循环（K 域的伴随）需要检查点策略，用重算换内存。
- 自动微分必须在每个基本运算处重做定义域检查，不能只检查最终值。
- 盒上的区间自动微分受依赖性影响，包络可能比化简后的符号导数宽；在点上两者一致。
- 外推表在相邻两层之差不再下降时停止，状态记为舍入受限，不继续缩小步长。

**验证方法**

- 符号、前向、反向三条路径在随机表达式和随机点上互相校验；前向与反向用内积恒等式 $\langle J v, w \rangle = \langle v, J^{\mathsf{T}} w \rangle$ 对照。
- 差分与复步法的估计值必须落在证书包络按其误差估计放宽后的范围内，并统计估计的可靠比例。
- 参考：mpmath 的高精度数值导数；有闭式导数的制造函数。
- 反例： $\lvert x \rvert$ 在 0、 $x \lvert x \rvert$ 在 0（可微但分段）、 $\sqrt{x}$ 在 0（导数无界）、 $\sin(x)/x$ 在 0、 $(1 - \cos x)/x^2$ 的相消、Runge 函数高阶导数的增长。

### I4 标量求根与极值

**功能描述**

- 区间内找全实根：给定表达式与有限闭区间，不要求端点异号。结果把区间划分成三类叶子：已证明无根、已证明恰有一个根、未决；全部叶子保留。只有每个叶子都已分类且各根的包络互不相交时，才报告完整并给出根的个数。
- 多项式数值求根：系数是包络，或次数很高、不适合精确隔离时，给出全部复根的包含圆盘；相交的圆盘合成簇，报告簇内根的个数（计重数）。
- 复平面零点计数：解析函数在给定矩形内的零点个数（计重数），边界上不得有零点。
- 单变量极值：区间上的全部驻点及其分类，以及带证书的全局最小值与最大值；另有不需要导数的局部搜索（黄金分割、Brent 方法），其结果只是候选。

有理系数多项式仍由现有的精确隔离处理（带重数，结果完整），库识别后回显所选方法。无界区间、多元方程组（已有区间搜索）和多元极值（J 域）不在此处。

**示例**

```text
cos(x) - x 在 [-10,10]         →  恰有一个根 0.7390851332151607…，其余部分已证明无根；完整
sin(x) 在 [1,10]               →  三个根 pi、2*pi、3*pi，各带唯一性证书；根数 3
(x-1)^2*exp(x) 在 [0,2]        →  1 附近留下未决叶子（二重根，不变号），附证据"叶子内至多两个根"；不完整
tan(x) 在 [1,2]                →  含 pi/2 的叶子因连续性不成立而未决，不当作无根丢弃
exp(z) - 1 在 abs(Re z) ≤ 1、abs(Im z) ≤ 7 的矩形内  →  零点数 3（0 与 ±2*pi*i）
x^3 - 3x 在 [-3,3] 的极值      →  局部极大 (-1, 2)，局部极小 (1, -2)；全局最小 -18 在端点 -3，全局最大 18 在端点 3
```

**理论基础**

区间 Newton 法。设 $f$ 在区间 $X$ 上连续可微， $m$ 是 $X$ 的中点， $F'(X)$ 是 $f'$ 在 $X$ 上的区间包络，定义 $N(X) = m - f(m)/F'(X)$。由中值定理， $X$ 内的任何根都落在 $N(X)$ 内。于是： $N(X)$ 与 $X$ 不相交，则 $X$ 内无根； $F'(X)$ 不含零且 $N(X)$ 含于 $X$，则 $X$ 内恰有一个根；其余情形用两者的交集代替 $X$ 继续。 $F'(X)$ 含零时用扩展区间除法，商是两个半无穷区间，与 $X$ 相交后自然把 $X$ 分成两段。单根附近的收缩是二次的。

整个搜索是"排除、收缩、二分"的循环：先对 $X$ 做区间求值，值域不含零则直接排除；否则做 Newton 步；宽度低于下限仍未分类的叶子标为未决。重根处 $F'(X)$ 恒含零，叶子不会被分类，这时可以追加两类证据：若某个 $k$ 阶导数的包络在 $X$ 上不含零，由 Rolle 定理 $X$ 内至多有 $k$ 个根（计重数）；对解析函数，可用零点计数给出叶子周围圆盘内根的个数。直接的区间求值有依赖性高估，迭代映射还有包裹效应（每一步都把斜放的集合重新包进轴向的盒），用中心形式 $f(m) + F'(X) (X - m)$、Taylor 模型和细分缓解（Moore、Kearfott 与 Cloud《Introduction to Interval Analysis》；Makino 与 Berz 2003）。

与现有能力的关系：

| 现有入口 | 给出的结论 | 本功能的补充 |
| --- | --- | --- |
| `numerical_root`（`docs/features/numerics/roots-and-quadrature.md`） | 端点异号的括区内至少有一个根；不保证唯一，不找全 | 不需要括区；给出唯一性证书与无根证书 |
| `real_roots`、`complex_roots`（`docs/features/equations/real-roots.md`、`docs/features/algebra/complex-algebraic.md`） | 有理系数多项式的全部根与重数，精确 | 保持为多项式的首选；数值求根只用于不精确的系数或超出精确算法规模的情形，并以精确结果作独立答案 |
| `certify_root_box`、`search_root_boxes`（`docs/features/nonlinear/root-boxes.md`） | $n$ 维方阵系统的 Krawczyk 证书与细分覆盖树 | 一维专用：直接接受表达式；区间 Newton 加扩展除法在一维通常比 Krawczyk 算子更紧；增加变号证据与重数上界；叶子状态与覆盖语义沿用 |

多项式数值求根用 Aberth–Ehrlich 同时迭代： $z_i \leftarrow z_i - w_i/(1 - w_i \sum 1/(z_i - z_j))$，其中 $w_i = p(z_i)/p'(z_i)$，求和遍及 $j \ne i$；单根处三阶收敛，初值按系数模的 Newton 多边形布在若干圆周上（Bini 1996）。迭代本身没有保证，证书在事后给出：对首一的 $n$ 次多项式和互异的近似值，以 $z_i$ 为心、 $n \lvert p(z_i) \rvert / \prod \lvert z_i - z_j \rvert$（乘积遍及 $j \ne i$）为半径的圆盘之并包含全部根，并且由 $k$ 个圆盘组成的连通分支恰含 $k$ 个根（Smith 1970）。

零点计数用辐角原理： $f$ 在围道内及其上解析、围道上无零点时，零点数等于 $f$ 沿围道的像绕原点的圈数。把围道分段，每段上 $f$ 的矩形包络若落在某个不含原点的开半平面内，该段的辐角变化就由两端的值确定；全部段都满足时，圈数是精确的整数。围道附近有零点时包络始终含原点，状态为未决。

极值。区间上可微函数的最值只能在端点或内部驻点取到，所以"对 $f'$ 找全根（结果完整）再与端点比较"给出带证书的全局最值，驻点按 $f''$ 包络的符号分类。函数不可微时用一维的区间分支定界（见 J5）。黄金分割与 Brent 方法（Brent 1973）假设函数单峰而不验证；并且仅凭函数值只能把极小点定位到约 $\sqrt{\varepsilon}$ 的相对精度，解 $f' = 0$ 才能达到全精度。

| 方法 | 保证等级 | 理由 |
| --- | --- | --- |
| 区间 Newton 搜索、零点计数、对 $f'$ 求根加端点比较 | `Certified` | 结论全部来自整段区间或整段围道上的包络 |
| Aberth 迭代加包含圆盘 | `Certified` | 半径用区间算术向上取整，是严格上界；迭代只提供候选 |
| 黄金分割、Brent 极值搜索 | `Heuristic` | 单峰性未验证，没有误差信息 |

**实际应用**

- 图形分析（Q 域）：视窗内的全部零点、两条曲线的全部交点（对差函数求根）、全部极值。基于初值的求解器一次只给一个根，漏根是常见的使用问题。
- 工程：频带内的全部特征频率，例如悬臂梁的频率方程 $\cos(x) \cosh(x) = -1$，前三个根约为 1.8751、4.6941、7.8548。
- 控制：由测量系数组成的特征多项式的极点；用辐角原理数右半平面内（取足够大的围道）的零点，与 Nyquist 判据同理。
- 金融（N 域）：期数很多的内部收益率方程。K 域：一个积分步内事件函数的全部过零点。

**接口与结果**

以下名称均为拟定。`ScalarRootSearchOptions` 沿用 `RootSearchOptions` 的字段（精度、细分次数上限、深度上限、最小宽度、收缩或仅二分）。`ScalarRootSearchResult` 保留定义域、全部叶子及其证据、根的分组、`coverage_complete`、`roots_separated`、`complete`，以及只在完整时可取的 `root_count`；叶子状态在 `NoRoot`、`UniqueRoot`、`Unknown` 之外增加 `AtLeastOne`（变号但唯一性未证）。多项式数值求根返回 `RootDisk` 列表（中心、半径、所含根数）与 `isolated` 标志。零点计数返回 `ZeroCountResult`，状态为 `Counted`、`ZeroNearBoundary`、`SubdivisionLimit` 或 `IndeterminateDomain`。极值返回候选点列表（位置包络、值包络、`ExtremumKind`）和全局最值的包络。触及细分上限是不完整的数学结果；零多项式沿用 `InfiniteRoots` 错误；区间反向是输入错误。证书都支持 `replay`。

**前置条件**

cas/F16、cas/F18（区间求值与 `numerical_root`）、cas/F34（证书证据、覆盖树与重放的约定）、cas/F04、cas/F05、cas/F14（无平方分解与精确根，作为委托对象和独立答案）；I3（大表达式的导数包络）；X6（Aberth 迭代的浮点阶段）。

**工程要点**

- 顺序：标量区间 Newton 搜索（复用现有覆盖树）、极值、一维分支定界、多项式数值求根、零点计数。
- 重根附近会产生大量极窄的未决叶子，相邻的未决叶子合并后再报告。
- 根可以很多（ $\sin(1000x)$）或无穷多（ $\sin(1/x)$ 在 0 附近）；细分次数、深度和最小宽度是数学搜索界，触及后返回不完整覆盖。
- Aberth 迭代不做降次（降次不稳定）；圆盘不能分离时成倍提高工作精度直到精度上限，仍不分离则作为簇返回。
- 计费点：每处理一个叶子、每轮 Aberth 扫描、每个围道分段。

**验证方法**

- 以精确根为独立答案：多项式输入绕过委托直接走数值路径，每个圆盘和每个唯一根叶子必须恰好包含相应个数的精确根。
- 已知根的超越方程（ $\sin$ 的根 $k\pi$、 $\exp(x) = c$）；根数与 Sturm 计数对照；证书重放。
- 密集取样只用作必要性检查：取样发现的变号点必须落在非"无根"的叶子内。
- 零点计数与矩形内精确复根的个数对照；边界上有零点时不得返回计数。
- 反例：Wilkinson 多项式（ $x^{19}$ 的系数扰动 $2^{-23}$ 后出现复根对，系数为包络时圆盘必须相应变大）、Mignotte 多项式的极近根、切触根、区间内的极点、端点上的根。
- 参考：Arb 的实根隔离与多项式求根、MPSolve（Bini 与 Fiorentino 2000）、SciPy 的 `brentq` 与 `minimize_scalar`（binary64 行为）。

### I5 序列与级数

**功能描述**

- 无穷级数 $\sum a_k$ 的数值和，通项是下标的表达式。
- 数列极限与函数极限（单侧、无穷远）的数值估计。
- 无穷乘积 $\prod (1 + a_k)$ 的数值。

方法分两族。带尾界的直接求和给严格包络：尾部由几何级数控制，或级数交错且通项单调递减，或由积分判别法夹住；余项有导数界的 Euler–Maclaurin 求和也属于这一族。序列变换（Richardson 外推、Aitken 方法、Wynn 的 $\varepsilon$ 算法、Levin 变换、交错级数的 Cohen–Rodriguez Villegas–Zagier 方法）一般只给估计。

数值方法不证明收敛，也不证明发散。通项不趋于零时状态为疑似发散，变换算出的"广义和"不作为和返回。含精确零因子的乘积值为 0；部分积趋于零的乘积按定义发散到零，单独标注。符号求和与收敛判别归 C 域。

**示例**

```text
Σ 1/k^2，k ≥ 1              →  pi^2/6 ≈ 1.6449340668482264；Euler–Maclaurin 求和给 Certified 包络
Σ (-1)^k/(k+1)，k ≥ 0       →  ln 2 ≈ 0.6931471805599453；交错级数方法取 20 项，误差约 1e-15
lim (1 + 1/n)^n             →  e ≈ 2.718281828459045；对 n = 2^k 做 Richardson 外推，Estimated
∏ (1 - 1/k^2)，k ≥ 2        →  1/2
Σ 1/k                       →  状态为未达容差或疑似发散，不给和
1 - 1 + 1 - 1 + …           →  通项不趋于零，疑似发散；ε 算法算出的 1/2 不作为和返回
```

**理论基础**

- 尾界。若从第 $N$ 项起相邻两项之比的模不超过 $r \lt 1$，则第 $N$ 项之后的尾部不超过 $\lvert a_N \rvert r/(1 - r)$。交错且通项的模单调趋于零时，尾部不超过被舍去的第一项（Leibniz）。通项为正的递减函数 $f$ 在整数点的值时，第 $N$ 项之后的尾部介于 $f$ 在 $[N+1, \infty)$ 与 $[N, \infty)$ 上的积分之间。这些条件必须对其后的全部项成立，需要符号论证（单调性由导数的符号给出）或由调用方声明；只在已算出的项上观察到不算证明。
- Euler–Maclaurin 公式： $\sum_{k \ge N} f(k) = \int_N^\infty f + f(N)/2 - \sum_{j=1}^{m} B_{2j}/(2j)! \cdot f^{(2j-1)}(N) + R_m$，余项满足 $\lvert R_m \rvert \le 2\zeta(2m)/(2\pi)^{2m} \cdot \int_N^\infty \lvert f^{(2m)} \rvert$。先直接求前若干项，再对尾部用公式，慢收敛的级数也能很快得到高精度。
- Richardson 外推：若 $s(h) = s + c_1 h^{p_1} + c_2 h^{p_2} + \cdots$ 且各指数已知，用 $h, h/2, h/4, \dots$ 处的值逐列消去各项。Romberg 求积和 I3 的外推差分是特例。
- Wynn 的 $\varepsilon$ 算法（1956）：从 $\varepsilon_{-1}^{(n)} = 0$、 $\varepsilon_0^{(n)} = s_n$ 出发， $\varepsilon_{k+1}^{(n)} = \varepsilon_{k-1}^{(n+1)} + 1/(\varepsilon_k^{(n+1)} - \varepsilon_k^{(n)})$，偶数列是 Shanks 变换，对"极限加有限个几何项"的序列精确。对幂级数的部分和，它给出 Padé 逼近的值（与 I1 相通）。适用于线性收敛的序列和交错级数。
- Levin 变换（1973）：用余项估计（ $u$ 变换取 $(n + \beta) a_n$）构造两个高阶差分之比。它对对数收敛的序列（相邻误差之比趋于 1，例如 $\sum 1/k^2$）有效，Aitken 方法与 $\varepsilon$ 算法在这类序列上失效（Smith 与 Ford 1979；Weniger 1989）。
- 交错级数方法（Cohen、Rodriguez Villegas 与 Zagier 2000）：当 $a_k$ 是 $[0, 1]$ 上某个正测度的矩时，用 Chebyshev 多项式导出的权对前 $n$ 项加权求和，误差不超过 $2 S/(3 + \sqrt{8})^n$（ $S$ 是级数的和），每多取一项约增加 0.77 位十进制数字。
- 界限：不存在能加速全部对数收敛序列的通用变换（Delahaye 与 Germain-Bonne 1980）。所以变换的结果一般只是 `Estimated`，误差估计取相邻变换值之差。
- 无穷乘积：各因子非零时， $\prod (1 + a_k)$ 绝对收敛当且仅当 $\sum \lvert a_k \rvert$ 收敛。数值上转成 $\sum \ln(1 + a_k)$， $a_k$ 很小时需要专门的 $\ln(1 + x)$ 求值以避免相消。

| 方法 | 保证等级 | 理由 |
| --- | --- | --- |
| 带尾界的直接求和；余项有界的 Euler–Maclaurin 求和 | `Certified` | 尾部有对其后全部项成立的上界 |
| 交错级数方法，矩序列的条件已声明或已识别 | `Certified` | 误差界是定理 |
| Richardson、Aitken、 $\varepsilon$ 算法、Levin 变换；条件未声明的交错级数方法 | `Estimated` | 误差估计来自相邻变换值之差，依赖未经验证的渐近形式 |
| 数值极限 | `Estimated`；外推表不稳定时为 `Heuristic` | 极限的存在性没有被证明 |

**实际应用**

- 教学：符号求和得不到闭式时给出数值，并区分"算出了包络"与"只是估计"。
- 特殊函数求值（X3、A 域）： $\eta$ 与 $\zeta$ 函数的交错级数加速，慢收敛级数的 Euler–Maclaurin 求和。
- I2：无穷区间振荡积分按零点分段后的交错级数；Gauss–Kronrod 自适应求积对端点奇性的外推。K 域：外推型积分器。
- 绘图（Q 域）与 C 域：可去奇点处的数值极限用于取样，以及对符号极限结果的抽查。

**接口与结果**

以下名称均为拟定。`SeriesProblem` 持有通项、下标变量、整数下限和上限端点。`SummationMethod` 包含 `DirectWithTailBound(TailBound)`（`Geometric { ratio }`、`AlternatingMonotone`、`IntegralTest`）、`EulerMaclaurin { order }`、`Richardson { exponents }`、`Aitken`、`Epsilon`、`Levin(kind)`、`Alternating`。`Certified` 方法返回 `NumericResult`，其余返回 `NumericEstimate`，并保留所用项数、变换表深度和最后两层之差。状态：`ToleranceMet`、`ToleranceNotMet`、`TermLimit`、`DivergenceSuspected`、`TransformationBreakdown`（变换的分母包络含零）、`IndeterminateDomain`、`MethodNotApplicable`。乘积另有 `ExactZeroFactor { index }` 与 `DivergesToZero`。尾界条件无法验证时，带尾界的方法返回"方法不适用"，不降级成估计。由调用方声明而不是库内证明的条件写入结果的条件集，证书只在这些条件下成立。

**前置条件**

cas/F18（通项的包络求值）、cas/F19（符号导数与积分，用于积分判别与 Euler–Maclaurin 公式；精确和作为独立答案）、cas/F20（Bernoulli 数所需的有理运算）；A 域的 Bernoulli 数与 $\zeta$ 值；I2（尾部的反常积分）；X6。

**工程要点**

- 顺序：带几何与交错尾界的直接求和，Euler–Maclaurin 求和，Richardson 外推与 $\varepsilon$ 算法，Levin 变换与交错级数方法，数值极限，无穷乘积。
- 变换表中的相减会放大舍入误差，工作精度要随表的深度增加。区间算术下这表现为包络变宽；分母包络含零时停止并报告，不继续外推。binary64 下可用的表深度有限。
- 自动策略按固定顺序尝试并回显最终方法；不同方法的结果不取平均，也不互相"确认"。
- 计费点：每求一项、每填一列；表的存储与深度成正比。

**验证方法**

- 独立答案： $\zeta(2)$、 $\zeta(4) = \pi^4/90$、 $\ln 2$、 $\pi/4$、 $e$、Wallis 乘积；有理函数与几何级数用现有的精确求和对照。
- `Certified` 包络必须包含 mpmath 的高精度参考值（其 `nsum`、`limit`、`nprod` 使用同类变换，只作数值参考）。
- 反例：调和级数、 $\sum 1/(k \ln^2 k)$（收敛但极慢，变换应报告未达容差）、 $1 - 1 + 1 - \cdots$、 $\sum \sin(k)/k = (\pi - 1)/2$（符号不规则，交错方法不适用）、含零因子的乘积、发散到零的乘积。

### I6 离散变换

**功能描述**

长度为任意 $n \ge 1$ 的离散 Fourier 变换 $X_k = \sum_j x_j \exp(\mp 2\pi i jk/n)$ 及其逆变换。指数的符号与归一化因子（不归一、按 $1/n$、按 $1/\sqrt{n}$）是必填参数并在结果中回显。还包括：实输入的半谱变换（利用 $X_{n-k}$ 与 $X_k$ 共轭，只返回 $\lfloor n/2 \rfloor + 1$ 项）；离散余弦与正弦变换；序列的线性卷积、循环卷积与相关；素域 $\mathbb{Z}/p$ 上的数论变换，以及基于它的整数与有理数序列的精确卷积。输入是有理数、包络或模 $p$ 剩余的序列。多维变换、窗函数和功率谱估计不在范围内。

**示例**

```text
DFT [1,2,3,4]（指数取负号，不归一）   →  [10, -2+2i, -2, -2-2i]；n = 4 时结果是精确的 Gauss 有理数
DFT [0,1,0]（长度 3）               →  [1, -1/2 - (sqrt(3)/2)i, -1/2 + (sqrt(3)/2)i]，以包络给出
线性卷积 [1,2,3] * [4,5,6]          →  [4, 13, 28, 27, 18]，Exact
同上，长度 3 的循环卷积              →  [31, 31, 28]
数论变换 [1,2,3,4]，模 5，单位根 2   →  [0, 4, 3, 2]
长度 4 的数论变换，模 7              →  输入错误：4 不整除 6，Z/7 中没有 4 次本原单位根
```

**理论基础**

- 快速算法。 $n$ 是 2 的幂时用 Cooley–Tukey 基 2 算法（1965）， $n$ 是小素数之积时用混合基算法。任意长度用 Bluestein 算法（1970）：由 $jk = (j^2 + k^2 - (k - j)^2)/2$ 把变换写成与序列 $\exp(\pi i j^2/n)$ 的卷积，再补零到 2 的幂长度完成卷积。素数长度还可用 Rader 算法（1968），经原根化为长度 $n - 1$ 的循环卷积。所有长度的复杂度都是 $O(n \log n)$。
- 卷积定理：循环卷积的变换等于两个变换的逐点乘积；线性卷积先把两个序列补零到不小于 $m + n - 1$ 的长度。相关是其中一个序列取共轭并反序后的卷积，共轭加在哪个序列上是显式约定。不归一约定下的 Parseval 等式为 $\sum \lvert x_j \rvert^2 = (1/n) \sum \lvert X_k \rvert^2$。
- 余弦变换与 Chebyshev 逼近：Chebyshev 点上的函数值与 Chebyshev 系数之间是第一类离散余弦变换，I1 与 I2 的 Clenshaw–Curtis 公式都使用它。
- 数论变换（Pollard 1971）： $p$ 是素数且 $n$ 整除 $p - 1$ 时， $\mathbb{Z}/p$ 中存在 $n$ 次本原单位根 $\omega$，用它代替 $\exp(-2\pi i/n)$ 就得到没有舍入误差的变换。整数序列的精确卷积：先由 $\min(m, n) \max \lvert x \rvert \max \lvert y \rvert$ 得到结果的界，取若干素数使其乘积大于界的两倍，分别卷积后用中国剩余定理重建；有理数序列先通分。它与 X8 的快速多项式乘法是同一个内核。
- 误差。区间算术下每级蝶形运算向外舍入，包络宽度随 $\log_2 n$ 级缓慢增长。binary64 下基 2 算法的相对 2-范数误差有先验上界，约为 $\log_2 n$ 乘以机器精度的小倍数（Higham《Accuracy and Stability of Numerical Algorithms》），前提是旋转因子逐个直接计算，而不是连乘得到。

| 路径 | 保证等级 | 理由 |
| --- | --- | --- |
| 数论变换、精确卷积； $n$ 为 1、2、4 的有理输入 | `Exact` | 全程精确算术，所需的单位根是有理数或 Gauss 有理数 |
| 区间算术的变换 | `Certified` | 逐运算向外舍入 |
| binary64 的变换 | `Estimated` | 只有先验的范数误差界，没有逐分量的包络 |

**实际应用**

- 采样数据的频谱：从加速度计的采样中找主振动频率，电网波形的谐波含量。
- 教学：Fourier 级数系数的数值近似与混叠现象。
- 概率（M 域）：独立离散随机变量之和的分布是概率质量函数的卷积，有理概率下结果精确。
- 库内：I1 的 Chebyshev 系数、I2 的 Clenshaw–Curtis 权、X8 的多项式与大整数乘法、K 域周期问题的谱方法。

**接口与结果**

以下名称均为拟定。`TransformConvention { sign, normalization }` 没有默认值。操作有 `fourier_transform`、`inverse_fourier_transform`、`real_fourier_transform`、`cosine_transform(kind)`、`sine_transform(kind)`、`convolve(a, b, mode)`（`Linear` 或 `Circular { length }`）、`correlate` 和 `number_theoretic_transform(data, modulus, root)`。`TransformResult` 持有输出序列、长度、所用约定、实际算法（`Direct`、`Radix2`、`MixedRadix`、`Bluestein`、`Rader`、`NumberTheoretic { moduli }`）、工作位数和保证等级。空序列的变换是空序列。模数不是素数、单位根的阶不对、循环卷积长度不足是输入错误；长度超过限额是资源错误。序列值依赖 X5，在它之前可用列矩阵承载。

**前置条件**

cas/F18（复包络，以及 $\pi$ 的有理倍数处的三角函数值）、cas/F14（小长度的精确复数输出）、cas/F20（模幂、中国剩余定理、素性）；X5（序列值）；X6（大长度的浮点路径）；F 域的有限域（字长以外的模数）；X8 共用数论变换内核。

**工程要点**

- 顺序：先做 $O(n^2)$ 的直接变换作为参考实现，再做基 2、混合基与 Bluestein 算法，然后是实变换、卷积与相关，最后是数论变换与精确卷积。
- 旋转因子逐个由包络求值得到，并在一次请求内按长度与精度复用，不设全局缓存。Bluestein 算法中的 $j^2 \bmod 2n$ 用整数运算，避免大角度。
- 有理端点区间的变换比 binary64 慢几个数量级；两条路径各自能承受的长度以实测为准。区间路径超限时报资源错误，不自动改走浮点。
- 模数从固定的素数表按确定的顺序选取并回显；重建时按对称剩余恢复符号。
- 计费点：每级蝶形运算，或每固定数量的基本运算。

**验证方法**

- 小长度（素数与合数都要有）与精确算术下的直接 $O(n^2)$ 变换对照；精确卷积与逐项相乘的多项式乘法对照。
- 恒等式：逆变换往返、线性、Parseval 等式、移位定理、卷积定理、实输入的共轭对称、单位脉冲与单一复指数的变换。
- 参考：SymPy 的离散变换模块（精确）、NumPy 与 SciPy 的 FFT（binary64 行为）。
- 反例：素数长度（如 97）、长度 1 与 0、含大素因子的长度、动态范围极大的输入（浮点路径相消而区间路径保持包络）、正逆变换约定不一致的往返。

### I7 机器浮点路径

**功能描述**

为本域的算法提供 IEEE 754 binary64 入口，用来换取速度：大批量取样、长序列变换、百万级的 Monte Carlo 样本。后端的实现（可重现的基本函数、向外舍入的浮点区间、扩展精度）属于横切工程 X6，设计见 [横切前置工程](x-cross-cutting.md)；这里只规定用户可见的语义。

- 有浮点版本的入口：表达式与逼近函数的逐点和批量求值（I1）；Gauss–Kronrod、双指数、Genz–Malik、Monte Carlo 与准 Monte Carlo 求积（I2）；自动微分、外推差分与复步法（I3）；Brent 方法、Aberth 迭代等候选搜索（I4）；序列变换（I5）；离散 Fourier 变换与卷积（I6）。J、K、Q 域的浮点入口由各自的文档规定，结果的标注遵循同一规则。
- 没有浮点版本的入口：一切以证书为契约的入口（区间根搜索、零点计数、证书求积、带尾界的求和）和全部精确算术。
- 选择方式：后端是请求选项中的显式字段并在结果中回显。库不会因为区间路径太慢或超出限额而自动改用浮点。
- 结果的标注：浮点结果永远不是 `Certified`。算法自带误差估计时是 `Estimated`，否则是 `Heuristic`。结果中不出现 NaN 与无穷，上溢和无效运算转成状态。
- 输入转换：精确有理数舍入到最近的 binary64 值，包络取中点；这两种信息损失分别用标志记录。

与区间路径的关系：

- 区间路径是默认路径与参考路径，浮点路径是显式选择的加速手段。
- 类型不互通。浮点结果不能用在要求包络的位置；只有把包络降为估计的向下转换。
- 候选加验证。浮点结果可以作为候选交给带证书的入口，得到的证书是新的独立结果，现有的"候选根到证书"流程见 `docs/features/nonlinear/root-boxes.md`。I4 的 Aberth 圆盘、J3 的"浮点求基、精确验证"是同一模式。
- 精确转换。一个 binary64 值可以无损地转成有理数，但得到的只是那个浮点数本身，不恢复原本想表示的十进制数或测量误差（`docs/features/numerics/evaluation.md`）。

**示例**

```text
0.1 + 0.2（十进制字面量是精确有理数）  →  精确算术：3/10；binary64：0.30000000000000004，Heuristic，标志"输入已舍入"
(1 - cos(x))/x^2 在 x = 1e-8         →  binary64：0；区间路径：含 0.49999999999999999… 的包络
333.75*b^6 + a^2*(11*a^2*b^2 - b^6 - 121*b^4 - 2) + 5.5*b^8 + a/(2*b)，a = 77617，b = 33096
                                     →  精确值 -54767/66192 ≈ -0.8274；binary64 的结果与真值无关（按常见的求值次序约为 -1.18e21），状态仍是"已计算"
exp(1000)                            →  binary64：状态 Overflow，不返回无穷；区间路径给出约 1.97e434 的包络
cos(x) - x 的浮点 Newton 候选 0.7390851332151607  →  交给区间证书后得到独立的"唯一根"结果；浮点结果自身不升级
长度 2^20 的 FFT                      →  binary64 可行，Estimated；区间路径超出预算时是资源错误，不自动切换
```

**理论基础**

- binary64 有 53 位有效数字。加、减、乘、除、开方和融合乘加按最近偶数正确舍入，不发生上溢与下溢时单次运算的相对误差不超过 $2^{-53}$（IEEE 754-2019）。标准对初等函数的正确舍入只是建议，各平台数学库的结果因此不同；逐位可重现需要自带实现或使用正确舍入的实现（CORE-MATH 项目，Sibidanov、Zimmermann 与 Glondu 2022）。
- 为什么没有包络。后向误差分析说明，算出的结果是"扰动后的数据"的精确解，前向误差约为条件数乘以后向误差（Higham《Accuracy and Stability of Numerical Algorithms》）。在病态问题上，结果可以全错而运算过程没有任何异常信号；Rump（1988）给出的表达式在当时机器的三种精度下前几位一致，却都是错的。所以没有误差估计的浮点结果只能是 `Heuristic`，有估计的也只是 `Estimated`。
- 提高可靠性的手段属于 X6。无误差变换 TwoSum 与 TwoProduct 把一次运算的舍入误差本身表示成浮点数（Dekker 1971；Ogita、Rump 与 Oishi 2005），由此得到补偿求和、双双精度和向外舍入的浮点区间（Rump 2010；Tucker《Validated Numerics》）。浮点区间的端点是二进有理数，可以无损地转成现有的 `RealBall`，它产生的仍是 `Certified` 结果；它是区间路径的加速后端，不属于本子功能的"无严格包络"入口。
- 浮点语义的陷阱：扩展精度寄存器上的双重舍入、编译器把乘加合并成融合乘加、求和次序的改变，都会使同一份源码给出不同的结果（Goldberg 1991；Monniaux 2008；Muller 等《Handbook of Floating-Point Arithmetic》）。

**实际应用**

- 设备上的交互性能：绘图时每帧上千个取样点先用浮点求值，需要连续性证据的段再走区间路径。
- 数据处理：数千点以上采样信号的 FFT，百万样本的模拟。
- 与外部生态对接：Python 绑定返回 `float`，行为可与 SciPy 的 binary64 结果对照（P 域）。
- 教学：并排展示同一表达式的浮点结果与精确或区间结果，说明相消与舍入。

**接口与结果**

以下名称均为拟定。各操作的选项增加 `backend: NumericBackend`（`Interval` 或 `Binary64`），结果回显后端及其基本函数内核的标识。标量结果用 `NumericEstimate` 承载，值是该 binary64 数对应的精确二进有理数；批量结果用紧凑的 `FloatArray` 值。`Value` 中的浮点值与 `Enclosure`、`Numeric` 是不同的变体，不存在从前者到后者的转换。状态：`Computed`、`ToleranceMet`、`ToleranceNotMet`、`IterationLimit`、`Overflow`、`InvalidOperation`、`DomainBoundary`。标志：`inputs_rounded`、`input_uncertainty_dropped`、`underflow_occurred`。容差小于 binary64 可达的精度时状态为 `ToleranceNotMet`，不空转到迭代上限。

**前置条件**

X6（硬前提）；cas/F18（参考路径、有理数到 binary64 的定向舍入和反方向的精确转换）；P 域的编译求值（批量求值程序）；I1 至 I6 中相应的算法本身；System 提供的数学库协同（见 X6）。

**工程要点**

- 浮点版本跟在各算法的区间版本之后交付；先做批量求值与 FFT（收益最大），再做求积与随机方法、候选搜索、自动微分。
- 在每次内核调用的边界检查结果有限，不让 NaN 沿计算链传播之后才被发现。
- 带符号的零与割线：区间路径规定负实轴上的辐角取 $\pi$；浮点路径必须忽略虚部零的符号，才能与之一致。
- 禁止隐式的乘加合并与求和次序重排；并行归约必须使用固定的结合次序。
- 浮点运算很便宜，按固定大小的块计费并检查取消，使取消延迟有界。

**验证方法**

- 差分测试：语料中每个输入的浮点结果必须落在区间包络按该算法声明的允许误差放宽后的范围内；违例逐个归类，病态输入作为有记录的反例保留。
- 基本函数内核：用区间路径在高精度下算出包络，再定向舍入得到正确舍入的参考值，统计以末位单位计的最大误差。
- 可重现性：同一输入和后端标识在主机与目标平台上逐位相同。
- 算法行为与 NumPy、SciPy 对照，不要求逐位一致。
- 反例：Rump 表达式、相消、上溢与下溢的阈值、次正规数输入、割线上带符号的零；用模糊测试确认 NaN 与无穷不外泄。

## 域内依赖与建议顺序

1. 结果类型的分层（`Guarantee` 与 `NumericEstimate`）是所有 `Estimated` 方法的共同前提，最先确定。
2. I4 的区间搜索与极值只依赖现有实现，并且直接服务 Q 域的图形分析，可以最先交付。
3. I2 的证书扩展（端点奇性、主值、带尾界的无穷区间）只依赖现有的 Taylor 单元。
4. I3 的自动微分解除 J、K 两域对大模型的依赖。
5. I1 先交付多项式、样条与保形插值；Chebyshev 逼近用到 I6 的余弦变换（可先用直接求和），最佳一致逼近用到 I4 的极值搜索。
6. I5 先于 I2 的无穷区间振荡积分；I5 的积分判别又用到 I2 的尾部积分，两者带证书的部分可以并行。
7. I6 相对独立；它的精确卷积只依赖整数工具。
8. I7 与各子功能的 `Estimated` 方法在 X6 到位后加入；随机求积另需 M 域的随机流。

## 未纳入本域的内容

- 符号积分、极限、级数、求和与积分变换归 C 域；本域只做数值计算，并可为其结果做抽查。
- 有理系数多项式的精确求根和多元方程组的区间搜索已经实现；方程求解的扩展归 D 域。
- 多元优化归 J 域；初值与边值问题的积分器归 K 域；特殊函数的求值内核归 X3 与 A 域。
- 随机数发生器、抽样算法和回归的统计推断归 M 域；拟合的扩展归 J7。
- 散乱数据的多元插值、张量积样条曲面、径向基函数、一般 Hermite–Birkhoff 插值。
- 多维离散变换、小波、窗函数与功率谱估计。
- 把发散级数的广义和（Abel、Borel 意义下）作为结果返回。
- 浮点后端自身的设计归 X6。

## 参考文献

**插值与逼近**

- Berrut 与 Trefethen, "Barycentric Lagrange Interpolation", 2004。
- Higham, "The numerical stability of barycentric Lagrange interpolation", 2004。
- de Boor,《A Practical Guide to Splines》, 1978（2001 年修订版）。
- Hall 与 Meyer, "Optimal error bounds for cubic spline interpolation", 1976。
- Fritsch 与 Carlson, "Monotone piecewise cubic interpolation", 1980；Fritsch 与 Butland, "A method for constructing local monotone piecewise cubic interpolants", 1984。
- Floater 与 Hormann, "Barycentric rational interpolation with no poles and high rates of approximation", 2007。
- Baker 与 Graves-Morris,《Padé Approximants》第二版, 1996。
- Trefethen,《Approximation Theory and Approximation Practice》, 2013。
- Remez 关于最佳一致逼近交换算法的论文, 1934。

**求积**

- Piessens、de Doncker-Kapenga、Überhuber 与 Kahaner,《QUADPACK: A Subroutine Package for Automatic Integration》, 1983。
- Takahasi 与 Mori, "Double exponential formulas for numerical integration", 1974。
- Filon, "On a quadrature formula for trigonometric integrals", 1928。
- Levin, "Procedures for computing one- and multi-dimensional integrals of functions with rapid irregular oscillations", 1982。
- Genz 与 Malik, "An adaptive algorithm for numerical integration over an N-dimensional rectangular region", 1980。
- Niederreiter,《Random Number Generation and Quasi-Monte Carlo Methods》, 1992。
- Davis 与 Rabinowitz,《Methods of Numerical Integration》第二版, 1984。
- Kahan, "Handheld Calculator Evaluates Integrals", 1980。
- Lyness, "When not to use an automatic quadrature routine", 1983。
- Johansson, "Numerical integration in arbitrary-precision ball arithmetic", 2018。

**数值微分与自动微分**

- Griewank 与 Walther,《Evaluating Derivatives: Principles and Techniques of Algorithmic Differentiation》第二版, 2008。
- Baur 与 Strassen, "The complexity of partial derivatives", 1983。
- Curtis、Powell 与 Reid, "On the estimation of sparse Jacobian matrices", 1974。
- Lyness 与 Moler, "Numerical differentiation of analytic functions", 1967。
- Squire 与 Trapp, "Using complex variables to estimate derivatives of real functions", 1998。
- Martins、Sturdza 与 Alonso, "The complex-step derivative approximation", 2003。
- Ridders, "Accurate computation of $F'(x)$ and $F'(x) F''(x)$", 1982。

**区间方法与求根**

- Moore、Kearfott 与 Cloud,《Introduction to Interval Analysis》, 2009。
- Makino 与 Berz, "Taylor models and other validated functional inclusion methods", 2003。
- Aberth, "Iteration methods for finding all zeros of a polynomial simultaneously", 1973；Ehrlich, "A modified Newton method for polynomials", 1967。
- Bini, "Numerical computation of polynomial zeros by means of Aberth's method", 1996。
- Bini 与 Fiorentino, "Design, analysis, and implementation of a multiprecision polynomial rootfinder", 2000。
- Smith, "Error bounds for zeros of a polynomial based upon Gerschgorin's theorems", 1970。
- Brent,《Algorithms for Minimization without Derivatives》, 1973。

**序列加速**

- Wynn, "On a device for computing the $e_m(S_n)$ transformation", 1956。
- Levin, "Development of non-linear transformations for improving convergence of sequences", 1973。
- Smith 与 Ford, "Acceleration of linear and logarithmic convergence", 1979。
- Weniger, "Nonlinear sequence transformations for the acceleration of convergence and the summation of divergent series", 1989。
- Cohen、Rodriguez Villegas 与 Zagier, "Convergence acceleration of alternating series", 2000。
- Delahaye 与 Germain-Bonne, "Résultats négatifs en accélération de la convergence", 1980。

**离散变换**

- Cooley 与 Tukey, "An algorithm for the machine calculation of complex Fourier series", 1965。
- Bluestein, "A linear filtering approach to the computation of discrete Fourier transform", 1970。
- Rader, "Discrete Fourier transforms when the number of data samples is prime", 1968。
- Pollard, "The fast Fourier transform in a finite field", 1971。

**浮点算术**

- IEEE 754-2019 浮点算术标准。
- Higham,《Accuracy and Stability of Numerical Algorithms》第二版, 2002。
- Goldberg, "What every computer scientist should know about floating-point arithmetic", 1991。
- Muller 等,《Handbook of Floating-Point Arithmetic》第二版, 2018。
- Dekker, "A floating-point technique for extending the available precision", 1971。
- Ogita、Rump 与 Oishi, "Accurate sum and dot product", 2005。
- Rump, "Verification methods: rigorous results using floating-point arithmetic", 2010；Rump, "Algorithms for verified inclusions: theory and practice", 1988。
- Tucker,《Validated Numerics: A Short Introduction to Rigorous Computations》, 2011。
- Monniaux, "The pitfalls of verifying floating-point computations", 2008。
- Sibidanov、Zimmermann 与 Glondu, "The CORE-MATH project", 2022。
