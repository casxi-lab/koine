---
kind: research
date: 2026-10-13
baseline: [casxi-cas@d87d2bc5]
codes: [G1, G2, G3, G4, G5, G6, G7, G8]
---

# CAS 目标域 G：线性代数补全

整理日期：2026-10-13（America/Los_Angeles）。本文展开 [CAS 目标功能全集](../../../archive/plans/archive/cas-target-scope.md#g-线性代数补全) 中 G 域的每个子功能：功能描述、示例、理论基础、实际应用、接口与结果、前置条件、工程要点和验证方法。纳入范围以全集文档为准；本文是候选研究，不代表算法已被采纳或任何功能已验收。文献按作者、题名和年份给出，整理时没有逐一在线核对版本与链接。实现现状依据 `casxi-cas` 的 `main@d87d2bc5`。

## 域概览

`casxi-cas` 的线性代数主干已经验收：有理、代数、参数、函数、数值、稀疏六类矩阵各有显式类型，分解、谱、奇异值、矩阵函数和稀疏求解已经形成闭环。本域不重做这些能力，只补它们之间和之外的缺口：带参数和符号元素的谱与消元、两个矩阵构成的矩阵束、尚缺的分解与矩阵方程、多项式矩阵的规范形、面向大规模的稀疏算法、利用结构的专用解法、以子空间和线性映射为对象的运算，以及带严格证书的数值结果。

对使用者，这些补全对应振动与电路中的广义特征问题、控制中的 Lyapunov 与 Riccati 方程、有限差分离散后的大型稀疏方程组，以及"这个数值解到底准到哪一位"的验证需求。对库内，[J 域](j-optimization.md) 的约束优化需要稀疏对称不定分解和二次型判定，[K 域](k-numerical-differential-equations.md) 的隐式积分与微分代数方程需要稀疏分解、特征值和矩阵束，[E 域](e-differential-equations.md) 的线性方程组需要含参数的谱，[H 域](h-vector-tensor.md) 的度量运算需要符号矩阵求逆，[I 域](i-numerical-approximation.md) 的区间 Newton 法需要验证型线性求解。

当前基础以实现仓库的契约文档为准，下面只列与本域衔接的部分：

- `Matrix`（ $\mathbb{Q}$）：结构工具、RREF、秩、行列式、逆、行空间、列空间、零空间与左零空间、秩分解、基坐标，以及 $P A = L U$ 的可复用 LU；稠密整数方阵的行列式使用带准入条件的 Bareiss 内核（`docs/features/linear-algebra/exact-matrices.md`、`docs/features/linear-algebra/linear-systems.md`、`docs/features/linear-algebra/lu.md`）。
- `AlgebraicMatrix`、`ParameterMatrix`、`FunctionMatrix`：代数系数的消元与 LU；参数矩阵以多项式或有理函数为系数，提供行列式、求解与秩，后两者返回"带守卫的一般族加例外参数点"，零或一个参数时完整，多参数时显式标记不完整；函数矩阵只有算术、转置、行列式、代入和求导，不支持一般消元（`docs/features/linear-algebra/matrix-domains.md`）。
- 精确分解与谱：QR、投影、带主元的块 LDL 与惯性、Cholesky、全部最小二乘解（`docs/features/linear-algebra/orthogonal.md`）； $\mathbb{Q}$ 上的特征多项式、最小多项式、不变因子与有理规范形，代数特征值、特征空间、Jordan 形与 Hermitian 谱分解，参数与一般函数不在谱接口之内（`docs/features/linear-algebra/spectral.md`）；SVD、伪逆与最小范数解（`docs/features/linear-algebra/svd.md`）；多项式与有理函数求值、 $\exp$、 $\sin$、 $\cos$、主值平方根与对数、常系数初值系统（`docs/features/linear-algebra/matrix-functions.md`）。
- `NumericMatrix`：LU、QR、Cholesky、实与复 Schur、SVD 在名义问题上复用精确内核，再舍入并对原输入重算残差；名义特征对、阈值秩、条件数分类和带证书的矩阵函数；不提供近似 Jordan 形（`docs/features/linear-algebra/numeric-matrices.md`）。
- `SparseMatrix`：CSR/CSC 的有理与区间系数、稀疏 LU（不含填充约化排序）、算子树、要求正定证书的 CG、重启 GMRES、单位与 Jacobi 预条件；迭代只接受单个右端项（`docs/features/linear-algebra/sparse.md`）。
- 区间根验证：有限盒内的区间 Newton 与 Krawczyk 证书（`docs/features/nonlinear/root-boxes.md`），其中的 Krawczyk 构件可供本域的验证型线性求解复用。

与相邻域的分工：整数环和一元多项式环上的 Hermite 形、Smith 形与格约化属于 [F 域](f-algebra-number-theory.md) 的 F4，本域的 G4 只消费其结果；新系数域由 [横切前置工程](x-cross-cutting.md) 的 X1 接入，机器浮点路径由 X6 提供；循环矩阵的数值快速路径使用 I 域 I6 的离散变换； $N$ 维数组与张量属于 H 域；主元判零所需的化简与零判定来自 [B 域](b-simplification.md)。数值稳定性与误差分析的通用参考是 Golub 与 Van Loan《Matrix Computations》和 Higham《Accuracy and Stability of Numerical Algorithms》；跨域通用的工程经验见 [研究总览](../cas-target-foundations.md)。

## 域内共同约定

- **系数域与类型**：保持"每个系数域一个显式矩阵类型"。新系数域经 X1 以并列的新类型接入，不对现有类型做隐式泛化；跨域只做显式的受检提升，不经过十进制近似或显示文本。
- **判零**：精确域用精确判零；函数系数用三值 `Truth`。无法判定的主元或条件进入分支条件，不当作非零，也不用数值上接近零来代替。
- **分解结果**：每种分解是具名的拥有式因子对象，带重组恒等式并可复用于后续求解。置换方向沿用现有约定（ $P$ 的第 $i$ 行选取原矩阵的第 `permutation[i]` 行）；紧凑或完整形状、特征值与奇异值的排序写入契约。基不唯一的结果用子空间、投影和恒等式描述。
- **条件分支**：含参数或符号的结果是"条件加结果"的列表，附完整性标记；例外分支从原输入重新计算；未决条件原样保留。
- **数值结果的三个层级**：名义包络是固定名义问题的结果包络，不对不确定输入族作前向误差声明；原输入残差是对原始输入连同其不确定度计算的残差包络；严格证书是对输入族中每个成员都成立的解的包络，含存在与唯一性证明。三者用不同的字段或类型表示，低层级不能升级为高层级。
- **与统一保证等级的对应**：精确域的结果是 `Exact`。严格证书是 `Certified`。输入全部为精确源时，名义问题就是原问题，名义包络是对真解的严格包络，也属于 `Certified`。输入带本征不确定度时，名义包络只针对固定的名义矩阵，连同原输入残差一起报告的解是 `Estimated`：残差包络本身是严格计算的量，但它是关于残差的陈述，不是前向误差界，残差再小也不能把解升级为 `Certified`。迭代法得到的舍入解加原方程残差同样是 `Estimated`。经 X6 的 binary64 入口得到、没有向外舍入残差的结果是 `Heuristic`。
- **稀疏不稠密化**：稀疏矩阵的任何运算都不隐式转成稠密；显式转换受稠密限额检查；填充量有独立上限，并在数值计算之前预检。
- **无隐含约定**：特征多项式为 $\det(t I - A)$；矩阵束写作 $A - \lambda B$；内积对第一个自变量共轭线性；置换方向、离散 Fourier 变换的符号、Sylvester、Lyapunov、Riccati 方程的符号形式由参数选定或在契约中固定，并在结果中回显。
- **只在精确域提供的规范形**：Jordan 形与 Kronecker 形对扰动不连续，只在精确域提供；数值域给出 Schur 形与 QZ 分解。
- **错误与状态**：资源超限、取消、超时、非法输入、形状不匹配是错误；不收敛、精度不足、定义域无法判定、秩不确定、停滞、递推崩溃、方法不适用、验证未通过是结果状态。精确域中对奇异矩阵请求唯一解沿用现有的 `SingularMatrix` 错误。
- **独立参考**：精确域用重组恒等式和小规模问题的精确答案；数值域用 LAPACK 与 SciPy 的 binary64 行为作对照，对照前先记录置换方向、因子形状等约定差异。
- **入口与枚举**：每项能力同时提供 Rust 库、一次性 CLI 和 REPL 入口，成员经类型化提取；新增公开枚举标注 `#[non_exhaustive]`。

## 子功能

### G1 参数与符号矩阵的谱

**功能描述**

G1 包含两组能力。第一组面向 `ParameterMatrix`：以调用方给定的变量 $t$ 计算特征多项式 $\det(t I - A)$，系数留在声明的参数环内；在此基础上给出按判别式分支的特征结构，即一个一般分支加若干例外分支。一般分支把特征多项式在 $\mathbb{Q}$(参数) 上分解，每个不可约因子对应一族特征值，记录代数重数、几何重数和以该因子的根表示的特征空间基；因子为一次时特征值是参数的有理函数，二次时可按请求写成含判别式平方根的形式，更高次保持"某多项式的根"的隐式形式。一般分支的守卫条件由原矩阵分母、无平方部分的判别式和消元主元组成。单参数时例外集是有限个代数数，逐点代回原矩阵并调用现有的精确特征结构，结果完整；多参数时例外集是代数簇，只返回一般分支并标记不完整。

第二组面向 `FunctionMatrix`：对元素为函数表达式的矩阵做无分式消元，得到行阶梯形、秩、零空间、逆和线性方程组的解。主元是否为零由三值零判定决定：可证非零则继续，可证为零则换行，无法判定时把"主元非零"写入该分支的条件并继续，同时登记"主元为零"的未决分支。

不做的内容：五次及以上特征多项式的根式解；函数矩阵（例如含 $\sin$、 $\cos$ 元素）的特征结构；多参数情形的完整分类讨论（归 D2 的参数系统）；用数值上接近零来代替主元判零。

**示例**

```text
A = [[a, 1], [1, a]]
  特征多项式 (t - a - 1)(t - a + 1)；特征值 a + 1、a - 1 对任意 a 互异
  特征向量 [1, 1]、[1, -1]；没有例外分支，结果完整

A = [[0, 1], [-k, 0]]
  特征多项式 t^2 + k，关于 t 的判别式 -4k
  一般分支 k ≠ 0：两个互异特征值 ±sqrt(-k)，可对角化
  例外分支 k = 0：特征值 0，代数重数 2，几何重数 1，Jordan 块阶数 2

A = [[1, a], [0, 1]]
  特征多项式 (t - 1)^2，判别式恒为零
  一般分支 a ≠ 0：单个 2 阶 Jordan 块；例外分支 a = 0：单位矩阵，可对角化

M = [[exp(x), 1], [1, exp(-x)]]（函数矩阵）
  主元 exp(x) 可证非零；消元后第二行为 exp(x)*exp(-x) - 1 = 0
  秩为 1，没有条件分支

A = [[1 - p, p], [q, 1 - q]]（两个参数）
  特征多项式 (t - 1)(t - 1 + p + q)，判别式 (p + q)^2
  只返回一般分支 p + q ≠ 0（特征值 1 与 1 - p - q），结果标记为不完整
  保留原矩阵供代入特化
```

**理论基础**

特征多项式不需要消元。现有实现的特征多项式（有理与代数矩阵）和行列式（参数与函数矩阵）都使用迹递推（Faddeev–LeVerrier），见 `src/linear_algebra/matrix/spectral.rs`、`src/linear_algebra/algebraic_matrix/spectral.rs`、`src/linear_algebra/parameter_matrix.rs`、`src/linear_algebra/function_matrix.rs`：

```math
\begin{aligned}
B_0 &= I
\\ c_k &= -\frac{1}{k} \mathop{\mathrm{tr}}(A B_{k-1}), \quad B_k = A B_{k-1} + c_k I \qquad (k = 1, \dots, n)
\\ \det(t I - A) &= t^n + c_1 t^{n-1} + \dots + c_n
\end{aligned}
```

它需要 $n$ 次矩阵乘法，共 $O(n^4)$ 次环运算；每步除以 $k$，所以只在特征零的域上成立。Berkowitz 1984 的算法基于 Samuelson 公式，把特征多项式的系数向量写成一串下三角 Toeplitz 矩阵的乘积，全程只有加法和乘法，运算量同阶，可作为独立校验路径，也是日后在有限特征的系数域上的替代。

消元则必须无分式。在分式域上做 Gauss 消元时，若用交叉相乘避免分式（ $a_{ij} \leftarrow a_{kk} a_{ij} - a_{ik} a_{kj}$），元素次数每步加倍， $k$ 步之后是初始次数的 $2^k$ 倍；若保留分式并约分，每个元素每步都要做一次多元 GCD。Bareiss 1968 利用 Sylvester 恒等式指出：在交叉相乘之后除以上一步的主元，除法总是整除，并且第 $k$ 步之后的元素恰好是原矩阵的 $k+1$ 阶子式。

```math
a_{ij}^{(k)} = \frac{a_{kk}^{(k-1)} a_{ij}^{(k-1)} - a_{ik}^{(k-1)} a_{kj}^{(k-1)}}{a_{k-1,k-1}^{(k-2)}}
```

其中 $a^{(0)} = A$， $a_{00}^{(-1)} = 1$；最后一个主元 $a_{nn}^{(n-1)} = \det(A)$。

于是元素次数随步数线性增长：元素为参数一次式的 6 阶矩阵，交叉相乘到第 5 步时次数为 32，Bareiss 更新的元素次数不超过 6。总量为 $O(n^3)$ 次环运算。前向消元完成后，秩是主元个数，行列式是末主元（带换行的符号），线性方程组的解是"分子多项式除以末主元"的形式，等价于 Cramer 法则但不逐个计算行列式。现有 `Matrix` 的整数行列式已经采用这一内核（`docs/features/linear-algebra/linear-systems.md`），本功能把它推广到多项式和函数系数。

每个主元都是潜在的分支点，而含指数、对数和三角函数的表达式判零一般不可判定（Richardson 1968）。分支因此组织成一棵树：结点携带"已假定非零"和"已假定为零"两组条件。一般分支沿"非零"一路到底。对参数矩阵，例外分支不把参数值代入已经除过该主元的公式，而是在例外点上从原矩阵重新计算，这与现有参数求解的做法一致（`docs/features/linear-algebra/matrix-domains.md`）。对函数矩阵，例外条件 $f(x) = 0$ 一般解不出来，例外分支在该条件下把这个元素当作零，继续在同一列寻找下一个主元；无分式更新只除以本分支已假定非零的主元，所以分支内的推理是可靠的。分支总数受 `max_domain_conditions` 约束。

判别式分支的依据如下。特征多项式的无平方部分关于 $t$ 的判别式不为零时，互异特征值的个数和各自的代数重数不随参数变化。Jordan 结构还取决于 $(A - \lambda I)^k$ 的秩；在扩域 $\mathbb{Q}$(参数) $[\lambda]/(f)$ 上对 $A - \lambda I$ 做消元，秩在各主元（取范数后是参数的多项式）的零点集之外保持不变。一般分支上的特征向量就在这个扩域上求核，每个不可约因子 $f$ 给出一组以 $\lambda$ 表示的基。单参数时这些例外条件合并成一个一元多项式，其根由现有复根隔离全部枚举：元素为参数的 $d$ 次多项式的 $n$ 阶矩阵，判别式关于参数的次数不超过 $n(n-1)d$，四阶一次矩阵至多有 12 个来自判别式的例外点。多参数时例外集是代数簇，完整分类需要 Weispfenning 1992 的 comprehensive Gröbner 系统；参数线性方程组完整分类的一种组织方式见 Sit 1992。

**实际应用**

- 教学中"参数取何值时矩阵可对角化""特征值何时重合"一类问题，答案正是一般分支与例外分支的列表。
- 串联 RLC 电路的状态矩阵 `[[-R/L, -1/L], [1/C, 0]]` 的特征多项式为 $t^2 + (R/L) t + 1/(L C)$，判别式的符号把参数空间分成过阻尼与欠阻尼，临界阻尼 $R^2 = 4L/C$ 就是例外分支。
- 两个等质量 $m$ 的质点由三根刚度 $k$ 的弹簧串联在两壁之间，矩阵 `(k/m)*[[2, -1], [-1, 2]]` 的特征值为 $k/m$ 与 $3k/m$，固有频率以符号形式给出。
- 带增益的线性系统做稳定性分析时，需要把特征多项式表示成增益的多项式，再交给 D3 判断根的位置。
- 两状态 Markov 链的转移矩阵（上面最后一个示例）的第二特征值 $1 - p - q$ 决定收敛到平稳分布的速度。
- 库内：E5（含参数的常系数线性系统）、E9（线性化稳定性）、G4（多项式矩阵的行列式与秩共用无分式内核）、H6（非对角符号度量的逆与行列式）、D2。

**接口与结果**

以下名称均为拟定。`ParameterMatrix::characteristic_polynomial(variable, c)` 返回在原参数环上添加 `variable` 后的多项式及原定义域守卫。`ParameterMatrix::eigenstructure(domain, c) -> Result<ParameterSpectrum>` 的结果含 `complete`、一般分支守卫 `generic_guard`、特征值族列表（定义因子、代数重数、几何重数、Jordan 块阶数、特征空间基）和例外点列表（参数点加现有的 `Eigenstructure`）；`domain` 沿用现有参数求解的实、复参数域选择。`FunctionMatrix::reduce(options, c) -> Result<ConditionalReduction>` 返回分支列表，每个分支含条件集、秩、主元列和约化矩阵，整体带 `ReductionStatus::{Complete, PartialWithUnresolved}`；`inverse`、`nullspace`、`solve` 建立在同一结果之上，各自返回带条件的分支。操作归入 `Operation::DomainMatrix` 的新变体，结果是新的 `Value` 变体，成员按现有方式提取。分支数超过 `max_domain_conditions` 是资源错误；多参数不完整和未决主元是数学状态。

**前置条件**

cas/F25（参数与函数矩阵）、cas/F27（精确特征结构与 Jordan 形）、cas/F14（复根）、cas/F15（多元多项式分解）、cas/F16、cas/F17（参数条件）。X1 提供 $\mathbb{Q}$(参数) 上的多项式分解与扩域运算。B 域的零判定（B8）与三角、指数化简（B2、B3）决定符号主元能判到什么程度。多参数的完整分类依赖 D2，不是本功能的硬前提。

**工程要点**

建议顺序：参数矩阵的特征多项式（复用迹递推，Berkowitz 算法作校验）；单参数判别式分支；函数矩阵的无分式消元；多参数一般分支。主元选择不能沿用"第一个非零行"：应优先选可证非零且表达式最小的元素，以减少分支和膨胀。Bareiss 更新会保留行公因子的幂，消元前先提取每行的公因子，现有整数内核出于同样的原因拒绝非本原输入。使原矩阵分母为零的参数值在定义域之外，不算例外分支，现有实现对这类点直接跳过。扩域上的特征空间计算代价最高，因子次数与矩阵阶数相乘决定规模，预算检查放在每次主元更新之前，按预估的子式次数计费；分支采用深度优先并共用同一额度。规模预期是阶数个位数、参数一到两个的矩阵，具体上限以实测为准。

**验证方法**

独立答案来自特化：在例外集之外随机取有理参数值，代入后与现有精确特征结构逐项比较；在例外点上与原矩阵的直接计算比较。恒等式包括扩域内的 $A v = \lambda v$、Cayley–Hamilton 定理、特征值之和等于迹、Bareiss 末主元等于迹递推所得行列式、各分支的秩与随机特化的秩一致。两条特征多项式路径（迹递推与 Berkowitz）互相校验。SymPy 的 `charpoly` 与 `eigenvals` 只作等价性对照，不逐字符比较。必须覆盖的反例：判别式恒为零的矩阵；需要三角恒等式才能判零的主元（如 $\sin(x)^2 + \cos(x)^2 - 1$）；一般分支的秩与例外点的秩不同的情形；原矩阵分母的零点；分支数超限。

### G2 广义特征问题

**功能描述**

矩阵束是一对同形矩阵 $(A, B)$ 构成的一次矩阵多项式 $A - \lambda B$。方阵且 $\det(A - \lambda B)$ 不恒为零时称为正则，否则称为奇异。本功能在精确域（`Matrix`、`AlgebraicMatrix`）提供：束的特征多项式；有限特征值及其代数、几何重数和左右特征空间（右向量满足 $A v = \lambda B v$）；无穷特征值的重数与块结构；正则束的 Weierstrass 形和一般束的 Kronecker 规范形，连同左右变换矩阵。特征值以齐次坐标 $(\alpha, \beta)$ 表示， $\lambda = \alpha/\beta$， $\beta = 0$ 表示无穷特征值。对 $A$ Hermitian、 $B$ Hermitian 正定的对称定束，另给出实特征值和满足 $V^{\mathsf{H}} B V = I$ 的特征向量。

数值域提供 QZ 分解（广义 Schur 形）： $A = Q S Z^{\mathsf{H}}$、 $B = Q T Z^{\mathsf{H}}$， $Q$、 $Z$ 为酉矩阵；复数情形 $S$、 $T$ 为上三角，实数情形 $S$ 为拟上三角。特征值由对角元的配对给出，并对原输入计算重组残差。

不做的内容：数值域的 Kronecker 结构（秩判定不适定）；二次及更高次的多项式特征问题与非线性特征问题；在 $B$ 接近奇异时把束转成 $B^{-1} A$。

**示例**

```text
A = [[1, 0], [0, 2]], B = [[1, 0], [0, 0]]
  det(A - λB) = 2(1 - λ)；一个有限特征值 1，一个无穷特征值

A = [[2, 1], [1, 2]], B = [[2, 0], [0, 1]]（对称定束）
  det(A - λB) = 2λ^2 - 6λ + 3；特征值 (3 - sqrt(3))/2 与 (3 + sqrt(3))/2

A = [[0, 1], [1, 0]], B = [[1, 0], [0, 0]]
  det(A - λB) = -1，没有有限特征值；无穷特征值是单个 2 阶块
  对应指标为 2 的微分代数方程 x1' = x2, 0 = x1 - f(t)

A = [[1, 0], [0, 0]], B = [[0, 1], [0, 0]]
  det(A - λB) 恒为零，奇异束，正规秩 1
  Kronecker 结构：一个右最小指标 1，一个左最小指标 0，没有有限或无穷特征值

A = [[2, 0], [0, 3]], B = I
  退化为普通特征问题，特征值 2、3，与现有特征结构一致

数值束 B = [[1, 0], [0, [-1e-20, 1e-20]]]
  第二个特征值的 β 包络含零，有限还是无穷无法判定
  返回 (α, β) 包络与 indeterminate_domain 状态
```

**理论基础**

两个束称为严格等价，如果存在与 $\lambda$ 无关的可逆矩阵 $P$、 $Q$ 使 $P (A - \lambda B) Q$ 等于另一个束。Weierstrass 定理：正则束严格等价于 $\mathop{\mathrm{diag}}(J - \lambda I, I - \lambda N)$，其中 $J$ 是有限特征值的 Jordan 矩阵， $N$ 是幂零 Jordan 矩阵，描述无穷特征值；有限特征值的代数重数是它作为 $\det(A - \lambda B)$ 的根的重数，无穷特征值的总重数是阶数减去该行列式的次数。Kronecker 定理把它推广到任意束：规范形还包含 $\varepsilon \times (\varepsilon+1)$ 的右奇异块和 $(\eta+1) \times \eta$ 的左奇异块。 $\varepsilon$、 $\eta$ 称为右、左最小指标，是 $A - \lambda B$ 的右、左零空间（在 $\lambda$ 的有理函数域上）的最小多项式基的次数；右奇异块的个数是列数减正规秩，左奇异块的个数是行数减正规秩。规范形在块的排列意义下唯一（Gantmacher《The Theory of Matrices》）。

正则束的精确算法可以完全复用现有的 Jordan 形。取有理数 $\mu$ 使 $\det(A - \mu B) \ne 0$：该行列式是次数不超过 $n$ 的非零多项式，在 $n+1$ 个试探值内必能找到。令 $C = (A - \mu B)^{-1} B$，则

```math
A - \lambda B = (A - \mu B) \bigl( I - (\lambda - \mu) C \bigr)
```

- $C$ 的非零特征值 $\theta$ 对应束的有限特征值 $\lambda = \mu + 1/\theta$，Jordan 块大小相同，右特征向量相同；
- $C$ 在 $0$ 处的 Jordan 块对应束的无穷特征值的块（即 $N$ 的块）。

左特征向量由对 $(A^{\mathsf{H}}, B^{\mathsf{H}})$ 做同样的计算得到。奇异束要先剥离奇异部分。Van Dooren 1979 的阶梯算法每一步做两次秩压缩：先求 $B$ 的核（维数记为 $s_i$），再求 $A$ 限制在该核上的像的秩（记为 $r_i$），然后删去已处理的行与列，对剩下的束重复。所得序列满足 $s_i \ge r_i \ge s_{i+1}$，并直接读出结构： $s_i - r_i$ 是最小指标为 $i-1$ 的右奇异块个数， $r_i - s_{i+1}$ 是 $i$ 阶无穷块的个数。对转置后的束再做一遍得到左最小指标，最后剩下的正则有限部分按位移求逆的方法处理。上面第四个示例中 $s_1 = r_1 = 1$、 $s_2 = 1$、 $r_2 = 0$，读出一个最小指标为 1 的右奇异块。阶梯算法的每一步都是秩判定，在精确域可以无歧义地执行。

任意小的扰动都能把奇异束变成正则束、把 Jordan 块打散，所以 Kronecker 形在数值上不适定。数值 Kronecker 结构的代表实现是 Demmel 与 Kågström 1993 的 GUPTRI，其结果依赖秩阈值，这是首批不提供它的原因。数值域采用 Moler 与 Stewart 1973 的 QZ 算法，分两个阶段。第一阶段用酉变换把 $(A, B)$ 化成 Hessenberg–三角形：先对 $B$ 做 QR 分解使其成为上三角，再用成对的 Givens 旋转把 $A$ 逐列化成上 Hessenberg 形，每个破坏 $B$ 三角性的左旋转立即由一个右旋转修复。第二阶段对隐含的 $A B^{-1}$ 做带位移的 QR 迭代而不显式求逆：由位移多项式的第一列引入一个"凸起"，用左右交替的旋转把它沿对角线逐出，保持 Hessenberg–三角形； $A$ 的次对角元收敛到零时问题分裂， $B$ 的对角元为零时收缩出一个无穷特征值。实数情形用双位移，共轭复特征值对留在 $S$ 的 2 阶对角块中。算法向后稳定，运算量 $O(n^3)$；用 $(\alpha, \beta)$ 表示特征值避免了 $B$ 奇异时的除法。对称定束经 $B = L L^{\mathsf{H}}$ 化为 Hermitian 标准问题 $L^{-1} A L^{-\mathsf{H}}$，特征值为实数，精度受 $B$ 的条件数影响。

**实际应用**

- 结构振动的 $K x = \omega^2 M x$：质量矩阵 $M$ 正定、刚度矩阵 $K$ 对称，固有频率是对称定束特征值的平方根；屈曲分析的 $K x = \lambda K_G x$ 有同样的形式。
- 描述系统 $E x' = A x + B u$： $E$ 奇异时系统是微分代数方程，束 $(A, E)$ 的有限特征值给出动态模态，无穷特征值的最大块阶数等于方程的指标（上面第三个示例），可作 K3 指标分析的精确对照。
- 线性判别分析与典型相关分析都归结为两个协方差型矩阵的广义特征问题。
- 状态空间系统的传输零点是 Rosenbrock 系统束 `[[A - λI, B], [C, D]]` 的特征值，可控性由 $[A - \lambda I, B]$ 的 Kronecker 结构刻画，后者是长方的奇异束。
- 库内：K8 对带质量矩阵的系统做平衡点稳定性分析；G4 中一次多项式矩阵的 Smith 形与本功能的有限初等因子互为校验；G3 的 Riccati 方程可在其上扩展广义形式。

**接口与结果**

以下名称均为拟定。`AlgebraicPencil::new(a, b, c)` 构造拥有式的束对象并检查形状与系数域。方法有 `is_regular(c)`、`normal_rank(c)`、`characteristic_polynomial(variable, c)`、`eigenstructure(c) -> Result<PencilEigenstructure>`（有限特征值、重数、左右特征空间、无穷特征值的块阶数列表）和 `kronecker(c) -> Result<KroneckerForm>`。`KroneckerForm` 含左右变换、规范束和块列表 `KroneckerBlock::{Finite, Infinite, RightSingular, LeftSingular}`（各带阶数或指标以及在规范束中的偏移），满足 $P (A - \lambda B) Q = K_A - \lambda K_B$。`symmetric_definite(c)` 检查前提后返回实特征值与 $B$ 正交的基。数值域为 `NumericMatrix::qz(b, precision, c) -> Result<NumericPencilFactorization>`，因子顺序为 $Q$、 $S$、 $T$、 $Z$，沿用 `NumericMatrixResult` 的状态与残差字段；特征值类型为 `GeneralizedEigenvalue { alpha, beta }`，有限与无穷的分类是三值结果。对奇异束请求特征值不是错误：结果状态为 `SingularPencil` 并给出正规秩。两个矩阵形状不一致是错误。

**前置条件**

cas/F25（代数矩阵）、cas/F26（Cholesky）、cas/F27（Jordan 形与特征空间）、cas/F30（数值矩阵与 Schur）。QZ 迭代本身的浮点实现属于 X6；在此之前数值入口按现有数值分解的做法，由名义问题的精确广义特征结构构造收缩子空间的正交基，舍入后对原输入验残差。G3 的 Hessenberg 化是 QZ 的第一步。

**工程要点**

建议顺序：正则束的精确谱（位移求逆加 Jordan 复用）；对称定束；数值 QZ 的参考路径；奇异束的 Kronecker 形。位移 $\mu$ 按固定序列 $0, 1, -1, 2, \dots$ 取第一个可用值；结果不得依赖所取的 $\mu$，测试用两个不同位移的结果互相校验。预算检查放在求逆之后、Jordan 计算之前，后者在代数数上代价最大。Kronecker 形的变换矩阵不唯一，契约只固定块的排序（有限块按特征值的现有顺序，其后是无穷块、右奇异块、左奇异块，同类按阶数）。数值域不允许在 $\beta$ 的包络含零时做除法，也不把 $\beta$ 很小的特征值报告成"很大的有限值"。实数束的 2 阶块沿用现有实 Schur 形的块记录方式。规模预期：精确域十阶左右，数值参考路径数十阶，以实测为准。

**验证方法**

独立答案由构造得到：先写出指定块结构的规范束，再左右乘随机可逆有理矩阵，要求恢复同样的块结构。恒等式包括 $P (A - \lambda B) Q$ 的重组、 $A v = \lambda B v$、有限特征值重数之和加无穷重数等于阶数、在随机有理点上 $\det(A - \lambda B)$ 与特征多项式取值相等、奇异块个数与正规秩的关系； $B = I$ 时与现有特征结构回归对照，交换 $A$ 与 $B$ 后有限非零特征值互为倒数、零与无穷互换。数值域检查两个重组残差与酉性残差，并与 LAPACK、SciPy 的 `qz` 和广义 `eig` 做 binary64 行为对照，对照前记录因子形状与共轭约定的差异。必须覆盖的反例：行列式恒为零的方束、 $B$ 奇异且无穷特征值有亏损、长方束、 $B$ 接近奇异的数值束、对称但 $B$ 不定的束（不能走 Cholesky 路径）。

### G3 其余分解与矩阵方程

**功能描述**

本功能补齐三组对象，定义见下表。精确域指 `AlgebraicMatrix`，数值域指 `NumericMatrix`。

| 对象 | 定义与约定 | 存在与唯一性 |
| --- | --- | --- |
| 极分解 | $A = U H$， $U$ 列正交， $H = (A^{\mathsf{H}} A)^{1/2}$ Hermitian 半正定 | $H$ 唯一； $U$ 在列满秩时唯一 |
| Hessenberg 化 | $A = Q H Q^{\mathsf{H}}$， $H$ 在第一条次对角线以下为零 | 总存在，不唯一 |
| 列主元 QR | $A P = Q R$， $R$ 对角元的模不增 | 总存在 |
| 完全正交分解 | $A = U \mathop{\mathrm{diag}}(T, 0) V^{\mathsf{H}}$， $T$ 为 $r$ 阶可逆三角阵 | 总存在， $r$ 为秩 |
| Sylvester 方程 | $A X + X B = C$ | 当且仅当 $A$ 与 $-B$ 没有公共特征值时有唯一解 |
| Lyapunov 方程 | 连续型 $A X + X A^{\mathsf{H}} + Q = 0$；离散型 $A X A^{\mathsf{H}} - X + Q = 0$ | 连续型要求任意两个特征值满足 $\lambda_i + \overline{\lambda_j} \ne 0$；离散型要求 $\lambda_i \overline{\lambda_j} \ne 1$ |
| Riccati 方程 | 连续型 $A^{\mathsf{H}} X + X A - X G X + Q = 0$，求使 $A - G X$ 稳定的 Hermitian 解 | 可镇定且可检测时存在唯一的镇定解 |
| 一般矩阵函数 | 对谱上有定义的单变量函数表达式 $f$ 计算 $f(A)$ | 要求 $f$ 在每个特征值处有直到块阶数减一的导数 |
| 分数幂 | 主值 $A^p = \exp(p \log(A))$，半单的零特征值按连续延拓取零 | 要求没有负实特征值；零特征值只在半单且 $p \gt 0$ 时允许 |
| 符号函数 | $\mathop{\mathrm{sign}}(A)$，把实部为正和为负的不变子空间分别映为 $+1$ 与 $-1$ | 要求没有特征值落在虚轴上 |

方程没有唯一解时返回状态而不是错误；精确域的 Sylvester 与 Lyapunov 方程在不唯一时给出完整的仿射解族。定义域条件不满足时返回"在声明的定义域之外"。不枚举非主值的根与对数；首批不提供带第二个系数矩阵的广义方程和离散型 Riccati 方程。

**示例**

```text
极分解：A = [[0, -2], [1, 0]]
  H = [[1, 0], [0, 2]]，U = [[0, -1], [1, 0]]，U*H = A

列主元 QR：A = [[1, 2], [0, 0]]
  第二列范数较大，先入选；A*P = [[2, 1], [0, 0]]，Q = I，R = [[2, 1], [0, 0]]，秩 1

Sylvester：A = [[1, 0], [0, 2]], B = [[3]], C = [[4], [10]]
  X = [[1], [2]]
  A = [[1]], B = [[-1]] 时系数恒为零：C = [[1]] 无解，C = [[0]] 解不唯一，两者都是状态

Lyapunov（连续型）：A = [[-1, 0], [0, -2]], Q = I
  X = [[1/2, 0], [0, 1/4]]

Riccati（连续型）：A = [[0]], G = [[1]], Q = [[1]]
  方程 1 - X^2 = 0 的解为 ±1；镇定解 X = 1（此时 A - G*X = -1）

符号函数与分数幂：
  sign([[1, 1], [0, -1]]) = [[1, 1], [0, -1]]（该矩阵的平方为 I）
  sign([[0, 1], [-1, 0]])：特征值 ±i 在虚轴上，定义域之外
  [[4, 0], [0, 9]]^(1/2) = [[2, 0], [0, 3]]；[[-8]]^(1/3)：特征值在负实轴上，定义域之外
```

**理论基础**

分解。极分解由 SVD $A = W \Sigma V^{\mathsf{H}}$ 直接得到： $U = W V^{\mathsf{H}}$， $H = V \Sigma V^{\mathsf{H}}$；秩亏时取紧凑 SVD， $U$ 是部分等距。 $U$ 是任意酉不变范数下离 $A$ 最近的列正交矩阵（Fan 与 Hoffman 1955）。数值上对可逆方阵可用 Newton 迭代 $X \leftarrow (X + X^{-\mathsf{H}})/2$，从 $X = A$ 出发二次收敛到 $U$（Higham 1986）。Hessenberg 化用 $n-2$ 个 Householder 反射完成：第 $k$ 个反射把第 $k$ 列在次对角线以下的部分消为零，再从右侧乘同一个反射保持相似，运算量 $O(n^3)$；它是 QR 迭代、QZ 和 Hessenberg–Schur 方程解法的前置步骤。精确域的酉化要逐列开方，代数数次数增长很快，因此另给停留在原系数域内的消元相似形式（用带换行的初等相似变换代替反射）。列主元 QR 每步选剩余范数最大的列（Businger 与 Golub 1965），使 $R$ 的对角元递减，通常能揭示秩，但 Kahan 矩阵说明它没有保证，所以数值秩仍以带阈值的范围给出；精确域按精确的范数平方比较选列，秩由精确判零决定。完全正交分解在列主元 QR 之后再从右侧做一次正交变换，把 $[R_{11}, R_{12}]$ 化成 $[T, 0]$，不经 SVD 就能得到最小范数解。

方程。把矩阵按列拉直，Sylvester 方程等价于 $(I \otimes A + B^{\mathsf{T}} \otimes I) \mathop{\mathrm{vec}}(X) = \mathop{\mathrm{vec}}(C)$；系数矩阵的特征值是全部 $\lambda_i(A) + \mu_j(B)$，由此得到唯一性条件。精确域直接用现有的 Kronecker 积与线性求解，无解、唯一解和仿射解族由现有的解集分类给出。Bartels 与 Stewart 1972 的算法避免了 $m n$ 阶的方程组：

1. $A = U T_A U^{\mathsf{H}}$， $B = V T_B V^{\mathsf{H}}$（Schur 形， $T_B$ 上三角）。
2. 令 $Y = U^{\mathsf{H}} X V$， $D = U^{\mathsf{H}} C V$，方程变为 $T_A Y + Y T_B = D$。
3. 按列回代： $(T_A + t_{kk} I) y_k = d_k - \sum_{j \lt k} t_{jk} y_j$，其中 $t_{jk}$ 是 $T_B$ 的元素。

每列是一个三角方程组，总运算量 $O(m^3 + n^3)$。Lyapunov 方程是 $B = A^{\mathsf{H}}$ 的特例。 $A$ 稳定时连续型方程的解可写成 $X = \int_0^\infty \exp(A t) Q \exp(A^{\mathsf{H}} t) \thinspace dt$，所以 $Q$ 正定时解正定；反过来，对某个正定的 $Q$ 存在正定解可以推出 $A$ 稳定，这是稳定性的 Lyapunov 判据。Riccati 方程通过 Hamilton 矩阵

```math
M = \begin{pmatrix} A & -G \\ -Q & -A^{\mathsf{H}} \end{pmatrix}
```

求解。直接代入可以验证： $X$ 是方程的解当且仅当 $M [I; X] = [I; X] (A - G X)$，即 $[I; X]$ 的列张成 $M$ 的一个不变子空间， $M$ 在其上的谱就是闭环矩阵 $A - G X$ 的谱。 $M$ 的特征值关于虚轴对称；虚轴上没有特征值时，取 $n$ 维稳定不变子空间的基 $[X_1; X_2]$，镇定解为 $X = X_2 X_1^{-1}$。Laub 1979 用有序 Schur 形得到这个子空间，Roberts 1980 用符号函数；精确域用现有的特征空间与 Jordan 链构造它，实部的符号在代数数上精确判定。理论见 Lancaster 与 Rodman《Algebraic Riccati Equations》。

函数。 $f(A)$ 的定义是在每个 Jordan 块上取 $f^{(k)}(\lambda)/k!$ 作为第 $k$ 条上对角线，等价于谱上的 Hermite 插值多项式在 $A$ 处的值（Higham《Functions of Matrices》）。现有实现已对 $\exp$、 $\sin$、 $\cos$ 这样做，本功能把函数换成任意可求导的函数表达式：对 $f$ 求符号导数，在代数特征值处求值，定义域检查逐特征值进行。数值域用 Schur–Parlett 方法（Davies 与 Higham 2003）： $f$ 作用在上三角矩阵上时，对角元是 $f(t_{ii})$，非对角元由 $f(T)$ 与 $T$ 可交换这一条件递推得到；递推要除以特征值之差，特征值接近时失稳，所以先把特征值按接近程度重排分块，块内用 Taylor 级数，块间解 Sylvester 方程。分数幂的数值算法是 Schur–Padé（Higham 与 Lin 2011）；精确域按 $f(\lambda) = \lambda^p$ 的 Jordan 公式计算，有理指数下的特征值幂是代数数。符号函数满足 $\mathop{\mathrm{sign}}(A) = A (A^2)^{-1/2}$，可用 Newton 迭代 $X \leftarrow (X + X^{-1})/2$ 计算；在 Jordan 形上它是局部常值函数，导数项全为零，所以精确域只需要把特征值按实部符号分组。

**实际应用**

- 极分解：连续介质力学把变形梯度分解为转动和拉伸；从带噪声的测量矩阵中提取最近的旋转矩阵（正交 Procrustes 问题）。
- 列主元 QR 与完全正交分解：设计矩阵秩亏时的最小二乘、从冗余自变量中选出独立子集。
- Hessenberg 化：其他算法的前置步骤；Hessenberg 形上的特征多项式只需 $O(n^3)$ 次运算。
- Sylvester 方程：把块上三角矩阵解耦成块对角；状态观测器设计。
- Lyapunov 方程：线性系统的稳定性证明、可控性 Gram 矩阵、白噪声驱动下的稳态协方差。
- Riccati 方程：线性二次调节器与 Kalman 滤波。标量系统 $x' = a x + b u$、代价 $\int (q x^2 + r u^2) \thinspace dt$ 的解是 $X = r (a + \sqrt{a^2 + b^2 q/r})/b^2$，闭环极点为 $-\sqrt{a^2 + b^2 q/r}$。
- 矩阵函数：把年度 Markov 转移矩阵开方成月度矩阵（结果未必仍是随机矩阵，需要调用方检查）；符号函数用于统计左右半平面的特征值个数。
- 库内：E5 的常数变易、K8 的线性稳定性、G2 的 Hessenberg–三角约化、G5 中 Arnoldi 投影后的小型稠密问题、M 域的协方差平方根。

**接口与结果**

以下名称均为拟定。分解入口为 `polar`、`hessenberg`、`qr_pivoted`、`complete_orthogonal`，结果类型为 `PolarDecomposition`（含 `side`，区分 $A = U H$ 与 $A = H U$）、`HessenbergDecomposition`（以 `kind` 区分酉相似与消元相似）、`PivotedQrDecomposition`（含 `column_permutation` 与 `rank`）、`CompleteOrthogonalDecomposition`，都带重组恒等式并可复用求解。方程入口为 `solve_sylvester(a, b, rhs, c)`、`solve_lyapunov(a, q, kind, c)`、`solve_riccati(a, g, q, kind, c)`，返回 `MatrixEquationResult`：`status` 取 `Unique`、`NotUnique`、`Inconsistent`、`NoStabilizingSolution`、`OutsideDomain` 之一，另含解（不唯一时是特解加齐次解的基）、代回残差和所用方程形式的回显。函数入口扩展现有的 `MatrixFunction` 枚举，增加 `Power`、`Sign` 和 `General`，后者携带函数表达式与变量名。数值域的对应入口沿用 `NumericMatrixResult`，按三个层级报告；数值方程的收敛判据是原方程残差，尺度取 $\lVert A \rVert \lVert X \rVert + \lVert X \rVert \lVert B \rVert + \lVert C \rVert$。

**前置条件**

cas/F24（Kronecker 积）、cas/F26（QR、Cholesky）、cas/F27（Jordan 形、Hermitian 谱）、cas/F28（SVD）、cas/F29（矩阵函数）、cas/F30（数值 Schur）。一般矩阵函数的求导与定义域判断依赖 cas/F16。迭代型数值算法在较大规模上依赖 X6。

**工程要点**

建议顺序：Sylvester 方程（精确 $\mathop{\mathrm{vec}}$ 形式与数值 Bartels–Stewart）、Lyapunov 方程、一般函数与符号函数（推广现有 Jordan 路径）、分数幂、极分解与两种正交分解、Hessenberg 化、Riccati 方程。已知陷阱如下。精确极分解会引入嵌套平方根，开方之前先检查代数数次数预算。 $\mathop{\mathrm{vec}}$ 形式的系数矩阵有 $(m n)^2$ 个单元，会先触及 `max_matrix_scratch_cells`，默认限额下 $m n$ 不能超过约 360。Riccati 解的 Hermitian 性必须由构造保证，不能事后对称化； $X_1$ 奇异或 Hamilton 矩阵有虚轴特征值时返回 `NoStabilizingSolution`。特征值贴近虚轴或负实轴而包络无法分开时返回 `indeterminate_domain`。现有契约指出 $X^2 = A$ 的残差不能证明所选分支，分支由谱条件确定，本功能沿用。Parlett 递推的分块阈值是数值参数，须回显。预算检查放在每个 Schur 或 Jordan 计算之前。

**验证方法**

恒等式： $U^{\mathsf{H}} U = I$、 $H$ Hermitian 半正定、 $U H = A$； $Q^{\mathsf{H}} Q = I$、 $Q R = A P$、 $R$ 对角元递减；完全正交分解的最小范数解与现有 SVD 最小范数解一致；各方程把解代回原式；唯一性状态与谱条件的独立计算一致； $\mathop{\mathrm{sign}}(A)^2 = I$、 $\mathop{\mathrm{sign}}(A)$ 与 $A$ 可交换、迹等于右半平面与左半平面特征值个数之差； $(A^{1/q})^q = A$ 且谱落在辐角小于 $\pi/q$ 的扇形内；一般函数取 $\exp$ 时与现有矩阵指数一致。Riccati 方程的独立答案由给定的闭环谱反向构造，并检查 $A - G X$ 的谱在左半平面。参考对照为 SciPy 的 `polar`、`solve_sylvester`、`solve_continuous_lyapunov`、`solve_continuous_are`、`signm`、`fractional_matrix_power`；SciPy 的连续 Lyapunov 方程写作 $A X + X A^{\mathsf{H}} = Q$，与本文的约定相差一个负号，对照前先换算。必须覆盖的反例：公共特征值导致的无解与不唯一、Hamilton 矩阵有虚轴特征值、亏损矩阵的函数、Kahan 型矩阵的列主元 QR、秩亏矩阵的极分解。

### G4 多项式与有理函数矩阵

**功能描述**

对象是元素取自一元多项式环 $K[s]$ 或有理函数域 $K(s)$ 的矩阵， $K$ 为 $\mathbb{Q}$ 或数域。现有 `ParameterMatrix` 已经以多项式或有理函数为系数并保留原分母守卫，已有行列式（迹递推）和带例外点的一般秩（`docs/features/linear-algebra/matrix-domains.md`）。本功能在它之上提供三项能力。

行列式：结果是多项式或有理函数；在现有迹递推之外增加无分式消元与求值插值两条路径。秩：给出正规秩（在分式域上的秩），并列出使秩下降的有限个点及该点处的秩；这与现有"一般秩加例外点"是同一个结果的另一种读法，本功能补上不依赖消元主元的确定性算法。Smith–McMillan 形：对有理函数矩阵 $G(s)$，求幺模多项式矩阵 $U(s)$、 $V(s)$ 使 $U G V = \mathop{\mathrm{diag}}(\varepsilon_1/\psi_1, \dots, \varepsilon_r/\psi_r, 0, \dots)$，其中各分式既约， $\varepsilon_i$ 整除 $\varepsilon_{i+1}$， $\psi_{i+1}$ 整除 $\psi_i$。由它直接读出极点（ $\psi_i$ 的根）、传输零点（ $\varepsilon_i$ 的根）及各自的重数结构，以及 McMillan 次数 $\sum \deg \psi_i$。 $G$ 为多项式矩阵时退化为 Smith 形。

多元多项式元素只提供行列式和正规秩：多元多项式环不是主理想整环，Smith 形一般不存在，请求时返回"方法不适用"。不做的内容：无穷远处的极点与零点结构、矩阵分式描述、列既约形与 Popov 形、谱分解、状态空间实现。

**示例**

```text
P(s) = [[s, 1], [1, s]]
  det = s^2 - 1；正规秩 2；在 s = 1 与 s = -1 处秩降为 1

P(s) = [[s, 1], [0, s]]
  Smith 形 diag(1, s^2)（一阶子式的最大公因子为 1，行列式为 s^2）

G(s) = [[1/(s+1), 0], [0, 1/(s+2)]]
  Smith–McMillan 形 diag(1/((s+1)(s+2)), 1)；极点 -1、-2；没有零点；McMillan 次数 2

G(s) = [[1/(s+1), 2/(s+3)], [1/(s+1), 1/(s+1)]]
  Smith–McMillan 形 diag(1/((s+1)(s+3)), (s-1)/(s+1))
  极点 -1（两个对角位置各一次）与 -3；传输零点 1；McMillan 次数 3
  每个元素都没有右半平面零点，矩阵却有

G(s) = [[1/(s+1), 0], [0, s+1]]
  Smith–McMillan 形 diag(1/(s+1), s+1)；-1 既是极点又是零点，两者不相消

G(s) = [[1/s, 1/s], [1/s, 1/s]]
  正规秩 1；Smith–McMillan 形 diag(1/s, 0)；McMillan 次数 1

P(x, y) = [[x, y], [y, x]]
  det = x^2 - y^2，正规秩 2；Smith 形请求返回"方法不适用"
```

**理论基础**

行列式是非零常数的多项式方阵称为幺模矩阵，它的逆仍是多项式矩阵；左乘或右乘幺模矩阵对应多项式系数的初等行、列变换。 $K[s]$ 是 Euclid 整环，因而是主理想整环，其上任何矩阵都可经幺模变换化为对角的 Smith 形 $\mathop{\mathrm{diag}}(d_1, \dots, d_r, 0, \dots)$， $d_i$ 整除 $d_{i+1}$，在首一规范下唯一。化简过程的思路是：取次数最低的非零元素作主元，用带余除法降低同行同列其他元素的次数，直到主元整除它所在的行与列并把它们清零；若主元不整除剩余子矩阵的某个元素，把该元素所在的行加到主元行后继续；次数严格下降保证终止。唯一性来自一个不依赖算法的刻画：记 $D_i$ 为全部 $i$ 阶子式的最大公因子，幺模变换不改变 $D_i$（Cauchy–Binet 公式），而 $d_i = D_i / D_{i-1}$。这个刻画的计算量随阶数组合增长，不适合作算法，但适合作小规模的独立答案（Gantmacher《The Theory of Matrices》）。

Smith–McMillan 形由 Smith 形导出（McMillan 1952）：取全部元素的首一最小公分母 $d(s)$，令 $N = d G$ 为多项式矩阵，求 $N$ 的 Smith 形 $\mathop{\mathrm{diag}}(n_i)$，再把每个 $n_i/d$ 约成既约分式 $\varepsilon_i/\psi_i$；两条整除链由 Smith 形的整除链直接推出。幺模矩阵在有限点处处可逆，所以变换不改变有限的极点与零点， $G$ 在点 $s_0$ 的极点和零点的各阶重数就是各 $\psi_i$、 $\varepsilon_i$ 在 $s_0$ 的零点重数；但幺模矩阵在无穷远处可以有极点，无穷远处的结构不被保留，需要另外的方法。对满秩方阵有 $\det G = c \prod \varepsilon_i / \prod \psi_i$（ $c$ 为非零常数），但行列式会让不同对角位置上的极点与零点相消，所以不能只看行列式。多变量系统中同一点可以既是极点又是零点而不相消（上面第五个示例），每个元素都最小相位而矩阵有右半平面零点（第四个示例），这些都是标量传递函数没有的现象，也是必须用矩阵规范形而不能逐元素约分的原因。真有理矩阵的 McMillan 次数等于最小状态空间实现的阶数（Kailath《Linear Systems》；Rosenbrock《State-Space and Multivariable Theory》）。

Smith 形的计算本身属于 F4。在 $\mathbb{Q}$ 上直接做上述 Euclid 消元，次数和有理系数会同时膨胀，变换矩阵尤其严重；F4 采用的模方法与行列式界在这里同样适用。

行列式与秩不必等待 F4。行列式的次数不超过各行最大次数之和 $D$，在 $D+1$ 个有理点上分别求数值行列式（复用现有 $\mathbb{Q}$ 行列式）再插值即得结果；有理函数矩阵先乘以公分母。这条路径与迹递推和 Bareiss 消元相互独立，三者互为校验。正规秩可以确定性地求出：任何取值点处的秩都不超过正规秩；设正规秩为 $r$，某个非零的 $r$ 阶子式次数不超过 $D$，至多有 $D$ 个根，所以在 $D+1$ 个互异点上求秩并取最大值就是正规秩，不需要概率论证。秩下降点是全部 $r$ 阶子式的公共零点；取任何一个非零的 $r$ 阶子式（无分式消元的末主元就是一个），用现有复根隔离求出它的根，再在每个根处用代数矩阵的精确秩逐一检验即可。

与现有实现的关系：`docs/features/linear-algebra/spectral.md` 中的不变因子是特征矩阵 $t I - A$ 的 Smith 形的非平凡对角元，目前由特征多项式分解加幂的秩计算得到（`src/linear_algebra/matrix/spectral.rs`），只适用于域上方阵。一般 Smith 形完成后，两条路径可以互为独立校验。

**实际应用**

- 多输入多输出系统的传递函数矩阵：极点决定稳定性，右半平面的传输零点限制可达到的控制带宽，McMillan 次数是最小状态空间实现的阶数。上面第四个示例是教科书中常见的情形：逐个回路看不出问题，矩阵整体却有一个位于 $s = 1$ 的零点。
- 多端口网络的阻抗或导纳矩阵的可实现性分析，这是 McMillan 提出该规范形时研究的问题。
- 常系数线性微分方程组 $P(D) y = 0$（ $D$ 为求导算子）：Smith 形把方程组解耦成若干标量方程 $d_i(D) z_i = 0$，解空间的维数等于 $\deg \det P$。
- 判断一个多项式矩阵是否幺模，即它的逆是否仍是多项式矩阵。
- 库内：G1 的特征矩阵、G2 的一次矩阵多项式、E5 与 E6 中 Laplace 域的系统矩阵 $(s I - A)^{-1}$，以及 F4 的独立校验。

**接口与结果**

以下名称均为拟定，都是单变量 `ParameterMatrix` 的方法。`determinant_by(method, c)` 以 `DeterminantMethod::{TraceRecurrence, FractionFree, Interpolation}` 显式选择路径，现有 `determinant` 保持不变。`normal_rank(c)` 返回正规秩；`rank_drop_points(c)` 返回使秩下降的代数数点及该点处的秩。`is_unimodular(c)` 返回布尔值。`smith_form(c) -> Result<PolynomialSmithForm>` 委托 F4。`smith_mcmillan(options, c) -> Result<SmithMcMillanForm>` 的结果含 `status`（`Computed` 或 `NotApplicable`）、`numerators`、`denominators`、`rank`、`least_common_denominator`、`mcmillan_degree`，可选的 `left`、`right` 幺模变换，以及 `poles()`、`zeros()`（代数数加各对角位置上的重数）。原矩阵的分母守卫作为定义域条件保留在结果中；规范形本身在 $K(s)$ 中计算，可去奇点不算极点。变换矩阵是否计算由选项决定。

**前置条件**

cas/F11（一元 GCD 与结式）、cas/F14（复根）、cas/F15、cas/F25（参数矩阵）、cas/F27。Smith–McMillan 形以 F4 为硬前提；数域系数与 $K[s]$ 上的矩阵类型经 X1 接入；无分式消元与 G1 共用；高次数情形的效率依赖 X8。

**工程要点**

建议顺序：行列式的求值插值路径与正规秩（不依赖 F4）；秩下降点；接入 F4 后的 Smith–McMillan 包装；极点与零点的提取。最小公分母取自既约后的元素，原分母守卫则并入结果条件，两者不能混为一谈：元素 $(s-1)/(s-1)$ 在 $K(s)$ 中等于 1，不贡献极点，但 $s = 1$ 仍在定义域之外。变换矩阵的次数可能远高于规范形本身，默认不计算。插值点避开公分母的零点，按固定序列 $0, 1, -1, 2, \dots$ 选取以保证可重现。插值之前按 $D$ 和阶数预估工作量并检查预算，每个取值点轮询一次取消。幺模变换不唯一，契约只固定对角元。

**验证方法**

独立答案：四阶以内用全部子式的最大公因子直接计算不变因子；由最小实现 $C (s I - A)^{-1} B + D$ 构造的传递函数矩阵，其极点应等于 $A$ 的特征值，McMillan 次数应等于 $A$ 的阶数。恒等式： $\det U$、 $\det V$ 为非零常数； $U G V$ 的重组；两条整除链；三条行列式路径结果一致；正规秩与随机点处的秩一致；满秩方阵的 $\det G$ 与 $\prod \varepsilon_i / \prod \psi_i$ 只差常数因子。SymPy 在 `QQ[s]` 上的 `smith_normal_form` 可作不变因子的等价对照。必须覆盖的反例：同一点的极点与零点、秩亏矩阵、非真有理元素、常数矩阵、零矩阵与空形状、含可去奇点的元素、行列式中极点与零点相消的矩阵。

### G5 大规模稀疏

**功能描述**

现有稀疏能力是功能参考路径：稀疏 LU 没有填充约化排序，迭代法只有 CG 与重启 GMRES、单位与 Jacobi 预条件、单个右端项，契约明确不作性能声明（`docs/features/linear-algebra/sparse.md`）。本功能补齐使它能用于大规模问题的部分。

- 排序与符号分析：填充约化排序（近似最小度、列近似最小度、反向 Cuthill–McKee）是显式选项；符号分析得到消元树、因子的非零模式和填充量，独立于数值分解并可复用。
- 稀疏 Cholesky 与稀疏 QR：前者面向可证 Hermitian 正定的矩阵，后者面向稀疏最小二乘；因子可复用于多个右端项。
- 稀疏对称不定分解： $P A P^{\mathsf{T}} = L D L^{\mathsf{T}}$， $D$ 由 1 阶与 2 阶主元块组成；给出惯性（正、负、零特征值的个数）并可复用求解。
- 不完全分解预条件：ILU(0)、带填充层级或阈值的 ILU、IC(0)。
- 更多 Krylov 方法与多右端项：MINRES（对称不定）、BiCGSTAB（一般方阵）、LSQR（最小二乘）；多个右端项共享预条件子，逐列给出状态。
- 稀疏特征值：求少量特征对（模最大、代数最小或最大、最接近给定位移），Hermitian 矩阵用 Lanczos 过程，一般矩阵用 Arnoldi 过程，内部特征值经位移求逆。

不做的内容：全部特征值；嵌套剖分排序；多重网格与区域分解；并行与核外算法；任何隐式稠密化。

**示例**

```text
排序：箭形矩阵 [[4,1,1,1],[1,2,0,0],[1,0,2,0],[1,0,0,2]]
  自然顺序的 Cholesky 因子产生 3 个填充元；把第一个变量排到最后则填充为 0

对称不定分解与惯性：K = [[1,0,0],[0,-1,1],[0,1,0]]
  （目标 (x^2 - y^2)/2、约束 y = 0 的 KKT 矩阵）
  D = diag(1, -1, 1)，惯性 (2, 1, 0)，等于 (变量数, 约束数, 0)：约化 Hesse 矩阵正定
  把约束换成 x = 0 得 [[1,0,1],[0,-1,0],[1,0,0]]，惯性 (1, 2, 0)：约化 Hesse 矩阵不正定
  [[0, 1], [1, 0]] 没有可用的 1 阶主元，D 是一个 2 阶块，惯性 (1, 1, 0)

特征值：n = 100 的三对角矩阵 tridiag(-1, 2, -1)，求最小的两个特征值
  精确值 2 - 2cos(kπ/101)，约为 0.000967435 与 0.003868806
  返回名义特征对与对原矩阵计算的残差范数包络

MINRES：A = [[0, 1], [1, 0]], b = [1, 2]
  对称不定，CG 因缺少正定证书被拒绝；MINRES 给出 x = [2, 1]

停滞：n 阶循环移位矩阵，b = e_1，重启长度小于 n 的 GMRES
  每个周期内残差范数保持为 1；返回 stagnated，不报告收敛

预条件崩溃：对称正定但不是 M 矩阵的 A 做 IC(0)，出现非正主元
  返回 breakdown 与出错位置，不自动加对角位移
```

**理论基础**

稀疏直接法分成三个阶段，性能几乎完全由前两个阶段决定。

排序。把对称矩阵的非零模式看成图，消去一个变量会使它的所有邻居两两相连，新增的边就是填充；求填充最少的排序是 NP 完全问题（Yannakakis 1981），实际使用启发式。最小度法每步消去当前度数最小的变量。近似最小度（Amestoy、Davis 与 Duff 1996）用商图表示已消元部分：被消去的变量合并成"元素"，原地保存而不显式加边，存储不超过原矩阵；度数用一个廉价的上界代替精确值。嵌套剖分（George 1973）递归地用小的分隔集把图分成两半，对二维网格给出 $O(n \log n)$ 的填充，而带状排序是 $O(n^{3/2})$。反向 Cuthill–McKee 用广度优先的分层缩小带宽。非对称 LU 的行主元到数值阶段才确定，列近似最小度（Davis、Gilbert、Larimore 与 Ng 2004）在 $A^{\mathsf{T}} A$ 的结构上排序，使任何行主元选择下的填充都受控。

符号分析。Cholesky 因子的非零模式只取决于 $A$ 的模式。消元树（Liu 1990）以因子 $L$ 每列第一个次对角非零元所在的行为父结点，刻画列之间的依赖：第 $j$ 列只被它在树中的后代修改。Gilbert、Ng 与 Peyton 1994 的算法在近线性时间内算出每列的非零数，不需要生成因子。填充量因此在任何算术运算之前就已知，可以先对照 `max_sparse_fill` 预检，超限时在数值计算开始前报告。稀疏 QR 的 $R$ 因子模式等同于 $A^{\mathsf{T}} A$ 的 Cholesky 因子模式，共用同一套分析。

数值分解沿消元树自底向上执行，树上互不为祖先的子树可以按任意顺序处理。模式相同而数值不同的一系列矩阵只需做一次排序和符号分析，例如隐式积分中 Newton 迭代的 Jacobi 矩阵，其保守模式由模型接口给出（`docs/features/nonlinear/models.md`）。算法与数据结构见 Davis《Direct Methods for Sparse Linear Systems》。

对称不定矩阵不能只用 1 阶主元：

```math
\begin{pmatrix} 0 & 1 \\ 1 & 0 \end{pmatrix}
```

可逆却没有非零对角元。Bunch 与 Kaufman 1977 的主元策略在每一步检查至多两列，在 1 阶与 2 阶主元之间选择，使约化矩阵的元素增长有界：

1. 取 $\alpha = (1 + \sqrt{17})/8 \approx 0.6404$。
2. 令 $\lambda$ 为第一列对角线以下元素的最大模，所在行记为 $r$。
3. 若 $\lvert a_{11} \rvert \ge \alpha \lambda$：用 $a_{11}$ 作 1 阶主元。
4. 否则令 $\sigma$ 为第 $r$ 行（列）非对角元的最大模：
   - 若 $\lvert a_{11} \rvert \sigma \ge \alpha \lambda^2$：用 $a_{11}$ 作 1 阶主元；
   - 否则若 $\lvert a_{rr} \rvert \ge \alpha \sigma$：对称换行后用 $a_{rr}$ 作 1 阶主元；
   - 否则：用第 1、 $r$ 两行两列构成 2 阶主元块。

按这一策略选出的 2 阶块行列式为负，恰有一个正特征值和一个负特征值。由 Sylvester 惯性定律， $D$ 的 1 阶块按符号计数、每个 2 阶块计一正一负，就得到 $A$ 的惯性。稀疏情形的困难在于数值主元会打乱事先算好的模式。多波前方法（Duff 与 Reid 1983）的做法是：在每个前沿矩阵内部按阈值条件选主元，不合格的候选主元推迟到父结点的前沿再处理；被推迟的主元使实际填充超过符号分析的预测，所以预测值在不定情形只是下界，填充限额要在数值阶段持续检查。另一条路线是分解前用对称加权匹配把大的非对角元配成 2 阶块候选，再用静态主元加迭代精化（Duff 与 Pralet 2005；Schenk 与 Gärtner 2006）。精确有理域没有稳定性问题，主元只需非零，可以完全按稀疏性选择，只有对角元为零（如 KKT 矩阵的零块）时才用 2 阶块；区间域要求主元块的符号可证，否则返回 `indeterminate_domain`。

迭代法在 Krylov 子空间 $\mathop{\mathrm{span}}\lbrace r, A r, A^2 r, \dots \rbrace$ 中取近似解。CG 最小化误差的 $A$ 范数（Hestenes 与 Stiefel 1952），误差按 $2 ((\sqrt{\kappa} - 1)/(\sqrt{\kappa} + 1))^k$ 下降；MINRES 用同样的三项递推最小化残差，适用于对称不定矩阵（Paige 与 Saunders 1975）；GMRES 对一般矩阵用 Arnoldi 过程建立正交基，在其上解一个小的 Hessenberg 最小二乘问题（Saad 与 Schultz 1986）；BiCGSTAB 用短递推换取存储，但可能出现内积为零的崩溃（van der Vorst 1992）；LSQR 在数学上等价于对法方程做 CG，数值上更稳定（Paige 与 Saunders 1982）。这些方法内部用递推式更新残差，舍入误差使递推残差逐渐偏离真实的 $b - A x$（Greenbaum 1997）；左预条件时算法看到的又是预条件后的残差。所以验收只能用原算子与原右端项重新计算的残差，现有契约已经如此规定。

预条件。ILU(0) 只在 $A$ 的非零位置上保留因子元素；层级型给每个填充元一个层级（由产生它的两个元素的层级之和加一），只保留层级不超过给定值的元素；阈值型（Saad 1994）按元素大小丢弃并限制每行的元素数。IC(0) 对 M 矩阵保证存在（Meijerink 与 van der Vorst 1977），一般正定矩阵可能出现非正主元。阈值丢弃只作用于预条件子，不改变被求解的矩阵，也不影响验收。

稀疏特征值。Lanczos 过程用三项递推为 Hermitian 矩阵建立 Krylov 子空间的正交基，把矩阵投影成三对角矩阵，其特征值（Ritz 值）先逼近谱的两端；Ritz 对的残差范数可以由递推量直接算出。正交性的丢失会产生重复的虚假特征值，需要重正交化。隐式重启（Sorensen 1992；Lehoucq、Sorensen 与 Yang 的 ARPACK）用不需要的 Ritz 值作位移对投影矩阵做 QR 步，把子空间压缩回固定维数而保留想要的方向。内部特征值经位移求逆 $(A - \sigma I)^{-1}$ 变成模最大的特征值，每步解一个方程组，正需要上面的对称不定分解。迭代可能漏掉特征值，"最小的 $k$ 个"不能标为完整； $A - \sigma I$ 的对称不定分解给出小于 $\sigma$ 的特征值个数，这个计数可以确认某个区间内的特征值是否找全。综合论述见 Saad《Iterative Methods for Sparse Linear Systems》与《Numerical Methods for Large Eigenvalue Problems》。

**实际应用**

- 二维 Poisson 方程的五点差分、电阻网络的节点分析都产生对称正定的稀疏方程组，适合稀疏 Cholesky 或带 IC 预条件的 CG。 $100 \times 100$ 网格有一万个未知数、49,600 个非零元，在默认的 65,536 个非零元限额之内；能否分解取决于排序后的填充是否在 131,072 个因子元素的默认限额之内。
- 等式约束二次规划与内点法每步求解的 KKT 系统 `[[H, A^T], [A, 0]]` 是对称不定的。惯性等于（变量数，约束数，0）说明约化 Hesse 矩阵正定、搜索方向是下降方向；惯性不对时内点法据此加正则项后重新分解。
- 结构模态分析只需要最低的几个固有频率，即稀疏对称问题的少量特征对；用位移处的惯性计数确认没有漏掉模态。
- Markov 链的平稳分布和网页排序是模最大特征值对应的特征向量。
- 大型稀疏设计矩阵的最小二乘用稀疏 QR 或 LSQR。
- 库内：J1 与 J3 的 KKT 系统；K1 的刚性积分器在 Newton 迭代之间复用符号分析；K7 的线方法与椭圆方程；M8 的回归；G8 的稀疏验证。

**接口与结果**

以下名称均为拟定。`SparseOrdering::{Natural, ApproximateMinimumDegree, ColumnApproximateMinimumDegree, ReverseCuthillMcKee}` 是显式给出并回显的选项。`SparseMatrix::analyze(kind, ordering, c) -> Result<SparseSymbolic>` 返回置换、消元树和预测填充量（Cholesky 为精确值，LU 与 QR 为上界，对称不定为下界）；`SparseSymbolic::factor(matrix, c)` 校验模式一致后做数值分解，得到 `SparseCholesky`、`SparseQr` 或 `SparseLdl`，它们的 `solve` 接受多列右端项。`SparseLdl` 另有 `block_sizes`、`inertia`（沿用现有的 `Inertia`）、实际填充量和被推迟的主元个数；主元阈值是 `SparseLdlOptions` 的显式字段。现有 `SparsePreconditioner` 增加不完全分解变体，`SparseIterativeMethod` 增加 `Minres`、`BiCgStab`、`Lsqr`；多右端项返回逐列的 `SparseIterativeResult`。`SparseEigenOptions` 指定目标、个数、容差、重启上限和初始向量（默认是确定的全一向量，随机初始向量须给显式种子）；`SparseEigenResult` 给出特征对、原矩阵残差包络、逐对状态和 `coverage` 字段（`Unverified` 或 `CountVerified`，后者附所用的位移与惯性）。状态沿用 `NumericMatrixStatus`；按共同约定，这些数值结果属于 `Estimated`，惯性在主元符号全部可证时是 `Certified`。

**前置条件**

cas/F26（稠密块 LDL 与惯性，作小规模对照）、cas/F30、cas/F31。现有迭代路径是有理端点区间上的便携参考实现，实际规模以 X6 为前提。稀疏特征值需要 G3 与现有数值谱处理投影后的小型稠密问题；特征值的严格包含区间依赖 G8；带状排序与 G6 共用。

**工程要点**

建议顺序：对称排序与 Cholesky 符号分析；稀疏 Cholesky；把列排序接入现有稀疏 LU；对称不定分解（先精确有理域，后区间域与数值主元）；IC(0) 与 ILU(0)；MINRES 与 BiCGSTAB；多右端项；稀疏 QR 与 LSQR；Lanczos；Arnoldi。正确性与排序性能分开验收：分解对任意置换都必须正确，排序质量另用填充量指标度量，现有稀疏 LU 已按此处理。排序中的并列情形用固定规则（取最小下标）打破，保证相同输入得到相同的因子与工作量。区间系数的 Cholesky 主元必须可证为正，对称不定分解的主元块必须可证非奇异且符号确定，否则返回 `indeterminate_domain`。对称不定分解中被推迟的主元会使填充超出预测，限额在每个前沿处理之后重新检查。多波前或超结点方法中的稠密前沿矩阵是有界的工作区，计入稠密暂存限额，不属于隐式稠密化，这与 GMRES 中小型 Hessenberg 问题的处理一致。BiCGSTAB 的内积崩溃返回 `breakdown`，不自动重启。多右端项首批按列依次求解并共享预条件子与符号分析，块 Krylov 方法不在首批。取消轮询放在数值分解的每一列和迭代的每一步，矩阵向量乘按非零元数计费。

**验证方法**

独立答案：小规模矩阵显式转成稠密后与现有精确 Cholesky、QR、块 LDL 比较； $\mathop{\mathrm{tridiag}}(-1, 2, -1)$ 及其二维张量和有解析特征值；箭形与三对角矩阵有已知的填充量。性质：Cholesky 的预测填充等于实际填充；不同排序下解的包络相容；对称正定问题上 CG 与 MINRES 的解一致；每个迭代结果的残差由测试独立重算。对称不定分解检查 $P A P^{\mathsf{T}} = L D L^{\mathsf{T}}$ 的重组、惯性与现有稠密 LDL 惯性一致、 $A - \sigma I$ 的负惯性等于解析特征值中小于 $\sigma$ 的个数、上面 KKT 示例的两种惯性。排序质量用 SuiteSparse 矩阵集（Davis 与 Hu 2011）的填充量对照参考实现。参考对照为 SciPy 的 `splu`、`spilu`、`minres`、`bicgstab`、`lsqr`、`eigsh`。必须覆盖的反例：循环移位矩阵上的 GMRES 停滞、IC(0) 崩溃、Lanczos 的重复 Ritz 值、对角元全为零的对称不定矩阵、主元被推迟导致填充超出预测、填充超限、递推残差达标而真实残差不达标的病态问题。

### G6 结构化矩阵

**功能描述**

现有实现能构造对角、带状和块对角结构（`Matrix` 的 `diagonal_matrix`、`block_diagonal`，稀疏的对角、带状与块构造），但求解仍走通用路径。本功能提供利用结构的专用运算；结构是经过核验的描述，不是新的系数域。

- 带状与三对角：检测上下带宽；带内 LU 与带状 Cholesky；三对角的 Thomas 算法；三对角行列式的三项递推；对称三对角矩阵用 Sturm 序列统计给定点以下的特征值个数并二分隔离。
- 循环矩阵：由第一列 $c$ 生成， $(i, j)$ 元是 $c$ 的第 $(i - j) \bmod n$ 个分量；提供乘法、行列式、特征值、求逆与求解。
- Toeplitz 矩阵： $(i, j)$ 元只依赖 $i - j$；提供 Levinson 型的 $O(n^2)$ 求解，对称情形同时给出正定性判定。
- 块矩阵：行列划分的描述、分块提取与拼装、分块乘法、Schur 补、分块 LU、分块求逆与分块行列式。

专用解法遇到其前提不成立（例如 Levinson 递推要求的顺序主子式非零）时返回状态，不自动回退到通用解法。不做的内容：超快速 Toeplitz 算法、Hankel 与 Cauchy 型结构、块循环约化、低秩更新公式。

**示例**

```text
三对角：[[2,-1,0],[-1,2,-1],[0,-1,2]] x = [1, 0, 1]
  x = [1, 1, 1]；行列式由递推 f1 = 2, f2 = 3, f3 = 4 得 4

循环矩阵：第一列 c = [2, 1, 0]，即 C = [[2,0,1],[1,2,0],[0,1,2]]
  特征值 3 与 3/2 ± (sqrt(3)/2) i；det = 9；C x = [3, 3, 3] 的解为 [1, 1, 1]

奇异循环矩阵：第一列 c = [1, -1, 0]
  gcd(1 - x, x^3 - 1) = x - 1 不是常数，矩阵奇异

Toeplitz：T = [[0, 1], [1, 0]]
  一阶顺序主子式为零，Levinson 递推不适用，返回 breakdown；矩阵本身可逆

块矩阵：M = [[A, B], [C, D]]，A = [[1]], B = [[2]], C = [[3]], D = [[4]]
  Schur 补 D - C*A^{-1}*B = -2；det M = det(A) * (-2) = -2
```

**理论基础**

带状矩阵不选主元做 LU 时， $L$ 与 $U$ 保持原有的下带宽 $p$ 与上带宽 $q$，运算量 $O(n p q)$；行主元使 $U$ 的带宽增加到 $p + q$。Thomas 算法就是三对角情形的这一分解：一遍前向扫描消去次对角元并更新对角元与右端，一遍回代，共 $O(n)$ 次运算。它对严格对角占优或对称正定矩阵无需主元；其他情形可能遇到零主元，必须换行。三对角矩阵的顺序主子式满足三项递推 $f_k = a_k f_{k-1} - b_{k-1} c_{k-1} f_{k-2}$（ $a$ 为对角元， $b$、 $c$ 为上下次对角元），行列式是 $f_n$。对称三对角矩阵 $T - x I$ 的主子式序列在次对角元全非零时构成 Sturm 序列：序列中的变号次数等于小于 $x$ 的特征值个数，这与 $L D L^{\mathsf{T}}$ 分解中负主元的个数是同一件事（Sylvester 惯性定律）。有次对角元为零时矩阵分裂成互不相关的块，逐块处理。在精确或区间算术下，这给出带证明的特征值计数，再配合二分就得到每个特征值的隔离区间（Parlett《The Symmetric Eigenvalue Problem》）。

$n$ 阶循环矩阵全体与商环 $K[x]/(x^n - 1)$ 同构：第一列为 $c$ 的循环矩阵对应多项式 $c(x) = \sum c_j x^j$，矩阵乘法对应多项式乘法取模，也就是循环卷积。因此在精确域， $C$ 可逆当且仅当 $\gcd(c(x), x^n - 1) = 1$，逆由扩展 Euclid 算法得到，行列式等于 $x^n - 1$ 与 $c(x)$ 的结式，都直接复用现有的多项式工具。在复数域，所有循环矩阵被同一个 Fourier 矩阵对角化：

```math
\begin{aligned}
\omega &= \exp(2 \pi i/n), \quad v_k = (1, \omega^k, \omega^{2k}, \dots, \omega^{(n-1)k}) / \sqrt{n}
\\ C v_k &= \lambda_k v_k, \quad \lambda_k = \sum_j c_j \omega^{-jk} \qquad (k = 0, \dots, n-1)
\end{aligned}
```

即特征值是第一列的离散 Fourier 变换（按上式的符号约定），求解 $C x = b$ 只需对 $b$ 做变换、逐分量相除、再做逆变换，运算量 $O(n \log n)$；变换的符号约定须显式固定，否则特征值的编号顺序会不同（Davis《Circulant Matrices》；Gray 2006 的综述）。精确域的特征值落在分圆域中，小阶数时可以表示为现有的复代数数。

Toeplitz 方程组的 Levinson 递推利用矩阵关于反对角线的对称性： $k$ 阶顺序主子阵的方程的解，把分量倒序后正好适配 $k+1$ 阶方程的大部分行，只需用一个标量（反射系数）修正，于是从 $k$ 阶解构造 $k+1$ 阶解只要 $O(k)$ 次运算，总共 $O(n^2)$ 次运算和 $O(n)$ 的存储（Levinson 1947；Durbin 1960；一般情形见 Trench 1964）。递推过程中的预测误差是相邻两个顺序主子式之比，为零时递推无法继续，所以方法要求所有顺序主子式非零。对角元为正的实对称 Toeplitz 矩阵正定当且仅当全部反射系数的绝对值小于一，正定性判定是求解的副产品；此时算法弱稳定（Cybenko 1980）。

分块运算的核心是 Schur 补 $S = D - C A^{-1} B$。 $A$ 可逆时有分块分解

```text
[[A, B], [C, D]] = [[I, 0], [C*A^{-1}, I]] * [[A, 0], [0, S]] * [[I, A^{-1}*B], [0, I]]
```

于是 $\det M = \det A \cdot \det S$， $M$ 可逆当且仅当 $S$ 可逆，逆的四个块都由 $A^{-1}$ 与 $S^{-1}$ 表示。 $M$ Hermitian 时惯性可加，即 $\mathop{\mathrm{In}}(M) = \mathop{\mathrm{In}}(A) + \mathop{\mathrm{In}}(S)$（Haynsworth 1968），特别地 $M$ 正定当且仅当 $A$ 与 $S$ 都正定。综合论述见 Golub 与 Van Loan《Matrix Computations》中关于专用线性方程组的部分。

**实际应用**

- 等距节点上自然三次样条的系数方程是对角元为 4、次对角元为 1 的三对角方程组；一维边值问题的差分格式、热方程的 Crank–Nicolson 时间步也是三对角方程组，每步只需 $O(n)$ 的时间和存储。
- 自回归模型的 Yule–Walker 方程和线性预测是对称正定的 Toeplitz 方程组，系数是各阶自相关。
- 周期边界条件的差分算子、循环卷积与反卷积、周期样条是循环矩阵。
- 约束优化的 KKT 系统 `[[H, A^T], [A, 0]]` 通过 Schur 补消去；分块惯性用于判断约化 Hesse 矩阵的定性。
- 弦或梁的振动模态计数：对称三对角刚度矩阵的 Sturm 计数直接回答"某频率以下有几个模态"。
- 计算器场景：稠密矩阵默认最多 256 阶（`docs/features/linear-algebra/exact-matrices.md`），而一千阶的三对角方程组用专用解法只占线性存储。
- 库内：I1（样条）、I6（卷积）、K7（线方法）、M8（时间序列）、J1 与 J3（KKT 系统）、G5（带状排序）。

**接口与结果**

以下名称均为拟定。`SparseMatrix::band_profile(c)` 返回检测到的上下带宽；`solve_banded(b, pivoting, c)`、`solve_tridiagonal(b, c)`、`tridiagonal_determinant(c)` 与 `tridiagonal_eigen_count(x, c)` 是带状入口。`StructuredMatrix` 是只保存生成元的拥有式值，带 `StructuredKind::{Circulant, Toeplitz}` 和系数域标记，提供 `matvec`、同类结构之间的 `multiply`、`solve`、`determinant`、`eigenvalues`，以及到稀疏、稠密类型的显式转换；它实现现有的 `SparseLinearOperator`，可以不展开就交给 Krylov 方法。`BlockPartition` 描述行列划分，配合 `block`、`assemble`、`schur_complement`、`block_lu`、`block_inverse`。求解结果 `StructuredSolveResult` 回显所用方法，`status` 取 `Solved`、`Breakdown`（含步号）或 `Singular`；Toeplitz 的对称求解另给 `positive_definite`（三值）。声明的结构与实际元素不符是非法输入错误；主元块奇异的 Schur 补请求沿用 `SingularMatrix` 错误。

**前置条件**

cas/F11（多项式扩展 GCD 与结式）、cas/F14（复代数数，用于循环矩阵的精确特征值）、cas/F24（对角与块工具）、cas/F26（LDL 与惯性）、cas/F30、cas/F31（稀疏带状构造）。数值循环矩阵的快速路径依赖 I6 的 FFT；大规模数值情形依赖 X6。

**工程要点**

建议顺序：带宽检测与带状、三对角求解；分块运算与 Schur 补；精确循环矩阵；Toeplitz 矩阵；接入 I6 后的数值循环矩阵。结构必须逐元素核验并计费，不能只凭声明。区间系数中含零的区间按现有规则算作结构非零元。精确域默认使用带行主元的带状路径，因为不选主元的 Thomas 算法会在可逆矩阵上遇到零主元。循环矩阵以第一列还是第一行为生成元、Fourier 变换的符号都写入契约。Sturm 计数在精确域直接用主子式序列并规定零值的符号取法，避免除法。零尺寸的块合法，与现有空形状规则一致。精确三对角消元的系数位长随步数线性增长，总位数为 $O(n^2)$，位数预算在每步之前检查。

**验证方法**

独立答案：同一输入显式转换后交给现有通用 LU，比较结果； $\mathop{\mathrm{tridiag}}(-1, 2, -1)$ 的行列式为 $n + 1$，特征值为 $2 - 2\cos(k\pi/(n+1))$；循环矩阵的乘积对应第一列的循环卷积。性质：Sturm 计数与现有精确特征值一致；循环矩阵的行列式等于特征值之积，也等于结式；分块行列式恒等式；惯性可加性与现有 LDL 惯性一致；Levinson 解与通用解一致，反射系数判定的正定性与现有 Cholesky 的判定一致。参考对照为 SciPy 的 `solve_banded`、`solveh_banded`、`solve_circulant`、`solve_toeplitz`。必须覆盖的反例：需要换行的三对角矩阵、次对角元为零而分裂的三对角矩阵、顺序主子式为零的可逆 Toeplitz 矩阵、奇异循环矩阵、主元块奇异的 Schur 补、声明与实际不符的结构。

### G7 向量空间与线性映射

**功能描述**

现有实现能从矩阵得到行空间、列空间、零空间、左零空间、秩分解和基坐标，结果都是矩阵（`docs/features/linear-algebra/exact-matrices.md`、`docs/features/linear-algebra/linear-systems.md`）；惯性由 LDL 分解给出（`docs/features/linear-algebra/orthogonal.md`）。本功能把子空间、线性映射和二次型提升为对象。

- 子空间：环绕空间维数、系数域和一组规范基。提供和、交、成员与包含判定、相等、直和判定；补空间（不唯一，按固定规则选取）；标准内积下的正交补（唯一）；商空间，表示为投影矩阵、提升矩阵和陪集的规范代表元。
- 线性映射：由矩阵和两端维数确定。提供核与像（作为子空间）、秩与零度、单射与满射判定、复合与逆、子空间的像与原像，以及相对任意一对有序基的矩阵表示；子空间不变时给出限制映射的矩阵。
- 二次型：由对称矩阵或二次齐次多项式给出。提供秩、惯性指数、定性分类（正定、半正定、负定、半负定、不定、零）、合同对角化、正交对角化（主轴形式），以及限制到子空间上的二次型。

不做的内容：数值域的子空间运算（秩判定不适定）、子空间之间的主角、 $\mathbb{Q}$ 上二次型的有理等价分类、无穷维空间。

**示例**

```text
U = span{(1,0,0), (0,1,0)}, W = span{(0,1,0), (0,0,1)}（Q^3）
  U + W = Q^3，U ∩ W = span{(0,1,0)}；维数 2 + 2 = 3 + 1

span{(1,1,1)} 在 Q^3 中的正交补
  span{(-1,1,0), (-1,0,1)}

T = [[1,1,0],[0,1,1],[1,2,1]]
  秩 2；核 span{(1,-1,1)}；像 span{(1,0,1), (1,1,2)}；1 + 2 = 3

T = [[2,1],[1,2]] 在基 {(1,1), (1,-1)} 下的矩阵
  [[3,0],[0,1]]

配平 C3H8 + O2 → CO2 + H2O：元素组成矩阵 [[3,0,-1,0],[8,0,0,-2],[0,2,-2,-1]]
  零空间 span{(1, 5, 3, 4)}

二次型 x^2 + 4xy + y^2：矩阵 [[1,2],[2,1]]，惯性指数 (1, 1, 0)，不定
二次型 x^2 + 2xy + y^2：矩阵 [[1,1],[1,1]]，惯性指数 (1, 0, 1)，半正定，秩 1

Q^3 的子空间与 Q^2 的子空间求交
  环绕维数不同，维度错误
```

**理论基础**

子空间的规范表示来自约化行阶梯形：同一子空间的任何生成组化简后得到相同的约化阶梯基，所以相等判定归结为结构比较，包含判定归结为把一组基对另一组约化后是否全为零。和空间是两组基并置后的列空间。交空间有两种求法：解 $B_U a = B_W b$，即求 $[B_U, -B_W]$ 的零空间，再取 $B_U a$；或用 Zassenhaus 算法，对分块矩阵

```math
\begin{pmatrix} B_U & B_U \\ B_W & 0 \end{pmatrix}
```

（基向量作行）做一次行约化，左半非零的行给出和的基，左半为零的行的右半给出交的基。后者成立的原因是：左半为零的行是原始行的线性组合，其中来自 $U$ 的部分与来自 $W$ 的部分在左半相消，右半留下的正是这个公共向量。维数公式 $\dim(U + W) + \dim(U \cap W) = \dim U + \dim W$ 与秩–零度定理 $\dim \ker T + \dim \mathop{\mathrm{im}} T = n$ 是通用的校验。

正交补是基矩阵共轭转置的零空间。补空间不唯一，按规范基的主元位置选取：非主元位置对应的标准基向量张成一个补。商空间 $V/U$ 的元素是陪集；把向量对 $U$ 的约化阶梯基取余（主元位置清零）得到唯一的代表元，非主元位置的坐标就是陪集在商空间中的坐标，投影矩阵与提升矩阵由此写出。

线性映射方面，子空间的像是 $A B_U$ 的列空间；子空间 $W$ 的原像是复合映射"先 $A$ 后投影到余定义域模 $W$ 的商"的核。相对定义域的基 $B$、余定义域的基 $C$ 的矩阵表示是 $C X = A B$ 的解，沿用现有基坐标运算的方向约定。子空间 $U$ 在 $A$ 下不变当且仅当 $[B_U, A B_U]$ 的秩等于 $\dim U$，此时限制映射的矩阵是 $B_U X = A B_U$ 的解。全部运算都是 $O(n^3)$ 次域运算的消元。

二次型 $q(x) = x^{\mathsf{T}} A x$ 与对称矩阵一一对应，多项式中 $x_i x_j$ 的系数平分到 $(i, j)$ 与 $(j, i)$ 两个位置。分类依据 Sylvester 惯性定律：实对称（或 Hermitian）矩阵经任何合同变换 $P^{\mathsf{H}} A P$ 化成对角形后，正、负、零对角元的个数不变。记惯性为 $(p, q, z)$，则 $q = z = 0$ 是正定， $q = 0$ 是半正定， $p$ 与 $q$ 都不为零是不定，其余类推。现有的带主元块 LDL 分解正是一个合同变换，惯性由此得到，不需要求特征值；对角元全为零而无法取 1 阶主元时出现 2 阶块，它可以再经一次合同变换化成对角（对应配方法中先作代换 $x_i = y_i + y_j$、 $x_j = y_i - y_j$ 的步骤），所以在特征不为 2 的域上总能得到对角形。主轴形式是正交对角化，由现有 Hermitian 谱分解给出，特征值是代数数。正定性的顺序主子式判别法不能直接推广到半正定：

```math
\begin{pmatrix} 0 & 0 \\ 0 & -1 \end{pmatrix}
```

的顺序主子式全为零，却不是半正定的；半正定需要所有主子式非负。因此分类一律基于惯性。相关理论见 Horn 与 Johnson《Matrix Analysis》和 Halmos《Finite-Dimensional Vector Spaces》。

**实际应用**

- 线性代数课程的标准问题：两个子空间的和与交、线性变换的核与像、换基后的矩阵、二次型的定性。
- 多元函数临界点的分类：Hesse 矩阵正定是严格极小，不定是鞍点；带等式约束时要看 Hesse 矩阵限制在约束 Jacobi 矩阵的核上的二次型。
- 化学方程式配平与守恒量：元素组成矩阵的零空间（上面的丙烷燃烧示例）。
- 控制理论：可控子空间是 $[B, A B, \dots]$ 的像，不可观子空间是一个核，两者的交与和决定系统的 Kalman 分解。
- 二次曲线与二次曲面的分类取决于系数矩阵的惯性，Q2 的精确分类以此为基础。
- 库内：J6（二阶条件）、Q2、E5（不变子空间）、F3（商环作为向量空间）、G2（收缩子空间）。

**接口与结果**

以下名称均为拟定。`Subspace` 由 `Subspace::span(matrix, c)` 或 `Subspace::kernel(matrix, c)` 构造，访问器为 `ambient_dimension`、`dimension`、`basis`；方法有 `sum`、`intersection`、`contains_vector`、`contains`、`equals`、`is_direct_sum`、`complement`、`orthogonal_complement`、`quotient`（返回 `QuotientSpace`，含 `projection`、`lift` 与 `representative`）。`LinearMap` 提供 `kernel`、`image`、`rank`、`nullity`、`is_injective`、`is_surjective`、`compose`、`inverse`、`image_of`、`preimage_of`、`representation(domain_basis, codomain_basis, c)`、`is_invariant(subspace, c)` 与 `restrict(subspace, c)`。`QuadraticForm::from_matrix` 要求矩阵对称或 Hermitian，`from_polynomial` 按对称方式分配交叉项系数；`classify(c)` 返回 `QuadraticFormClass`，含现有的 `Inertia`、秩和 `Definiteness` 枚举；另有 `diagonalize_congruence`（返回 $P$ 与对角阵，满足 $P^{\mathsf{H}} A P = D$）、`principal_axes` 与 `restrict`。环绕维数不一致、线性相关的"基"、非对称矩阵、不变性不成立时请求限制映射，都是错误。精确域的判定结果是普通布尔值，结果属于 `Exact`。

**前置条件**

cas/F24（子空间、秩分解、基坐标）、cas/F25（代数系数）、cas/F26（LDL、惯性、正交投影）、cas/F27（Hermitian 谱）、cas/F15（由多项式构造二次型）。有限域等新系数域经 X1 接入后可复用同一套对象。

**工程要点**

本功能是现有消元之上的薄层，建议顺序为：`Subspace` 与规范基；和、交与包含；补、正交补与商；`LinearMap`；`QuadraticForm`。规范基的方向须写入契约：现有 `row_space` 返回约化阶梯行，而 `column_space` 返回原矩阵的独立列，后者不是规范形；子空间的规范基取"转置后为约化行阶梯形"的列基。补空间不唯一，测试只验证性质，不比较具体向量。复系数的正交补使用对第一个自变量共轭线性的内积。代数系数下规范基的相等比较是数学相等，要用带 `Context` 的判零而不是结构比较。并置基矩阵的暂存量受 `max_matrix_scratch_cells` 约束，在消元之前检查。二次型的合同对角化在有理域内完成，不引入平方根；归一化到 $\pm 1$ 需要开方，作为单独的显式步骤。

**验证方法**

性质测试：维数公式； $U \cap W$ 含于 $U$ 与 $W$；正交补的正交补等于原空间；子空间与其补的并置基满秩；秩–零度定理；映射作用于核的基得零；换基再换回得到原矩阵；Zassenhaus 算法与零空间法给出同一个交空间。二次型的惯性在随机可逆有理合同变换下不变；惯性与 Hermitian 谱分解给出的精确特征值符号一致，这是两条独立的算法路径；小阶数时用全部主子式的符号直接判定。SymPy 的 `nullspace`、`columnspace`、`is_positive_definite`、`is_indefinite` 作行为对照。必须覆盖的反例：只看顺序主子式会误判的半正定矩阵、零子空间与全空间、两个相同的子空间、零维环绕空间、含二阶 LDL 块的不定二次型、不是不变子空间的限制请求。

### G8 验证型数值结果

**功能描述**

现有数值结果有两个层级：名义包络与原输入残差；只有矩阵函数给出对整个输入族成立的包络，稀疏区间 LU 在全部主元可证非零时包住解族（`docs/features/linear-algebra/numeric-matrices.md`、`docs/features/linear-algebra/sparse.md`）。契约明确说明小残差不是与条件数无关的前向误差证书。本功能补上第三个层级。

- 线性方程组解的严格包络：对输入族中每一个 $A$ 与 $b$，证明 $A$ 可逆并给出包含 $A^{-1} b$ 的区间向量。
- 特征值包含区间：Gershgorin 圆盘及其连通分支内的特征值个数；Hermitian 矩阵基于残差和惯性计数的实区间；单特征对的存在唯一性包络；特征值簇作为整体的包络。
- 条件数界： $\lVert A^{-1} \rVert$ 与条件数在指定范数下的严格上界和下界，以及由此得到的到奇异矩阵的距离下界。

验证不成功时返回"未验证"，这既不表示矩阵奇异，也不表示解不存在。不做的内容：区间方程组解集的精确区间包；一般大型稀疏矩阵的验证（近似逆是稠密的），稀疏情形只支持经 Cholesky 给出最小特征值下界的对称正定矩阵。

**示例**

```text
A = [[2, 1], [1, 3]], b = [3, 4]
  返回包含精确解 [1, 1] 的区间向量，半径随工作精度缩小；状态 Verified

A = [[[1.9, 2.1], 1], [1, 3]], b = [3, 4]（左上元是区间）
  真实解集的区间包：x1 ∈ [50/53, 50/47]，x2 ∈ [46/47, 54/53]
  返回的区间向量包含该区间包，允许略宽

A = [[[-0.1, 0.1], 1], [0, 1]]
  输入族含奇异矩阵，验证不可能成功；状态 NotVerified，不报告"奇异"

Gershgorin：A = [[4, 1, 0], [1, 0, 1], [0, 1, -4]]
  三个圆盘（中心 4、0、-4，半径 1、2、1）互不相交，各含恰好一个特征值
  精确特征值为 0 与 ±sqrt(18)

Hermitian 残差：A = [[2, 1], [1, 2]]，v = (1, 1)/sqrt(2)，θ = 2.99
  残差范数 0.01；区间 [2.98, 3.00] 内至少有一个特征值

条件数：5 阶 Hilbert 矩阵，无穷范数
  精确值 κ = (137/60) * 413280 = 943656；返回包含该值的上下界
```

**理论基础**

线性方程组的验证建立在如下定理上（Krawczyk 1969；Rump 1983、2010）。设 $R$ 是任意矩阵（通常取近似逆）， $\tilde{x}$ 是任意向量（通常取近似解）， $X$ 是区间向量：

- 若 $R (b - A \tilde{x}) + (I - R A) X \subset \mathop{\mathrm{int}}(X)$，则 $A$ 与 $R$ 都可逆，且 $A^{-1} b \in \tilde{x} + X$。
- $A$、 $b$ 取区间时，结论对族中每个成员成立。
- 范数形式：若 $\lVert I - R A \rVert \le \alpha \lt 1$，则 $\lVert A^{-1} \rVert \le \lVert R \rVert/(1 - \alpha)$，且 $\lVert A^{-1} b - \tilde{x} \rVert \le \lVert R (b - A \tilde{x}) \rVert/(1 - \alpha)$。

定理左端是 Krawczyk 算子在线性情形的形式：真解的误差 $e = A^{-1} b - \tilde{x}$ 满足不动点方程 $e = R (b - A \tilde{x}) + (I - R A) e$，包含关系说明右端把 $X$ 映入自己的内部，Brouwer 不动点定理给出存在性，映入内部又推出 $I - R A$ 的谱半径小于一，从而 $R A$ 可逆。

这个定理给出的保证有三点。第一，结论在数学上严格：前提用向外舍入的区间算术检验，舍入误差已全部计入。第二，同时证明了可逆性，也就是解的存在和唯一。第三，对 $R$ 与 $\tilde{x}$ 的质量没有任何要求，它们只影响验证能否通过和包络的宽度。前提不成立时得不到任何结论，所以"未验证"不能读成"奇异"。实际做法是从残差量级的小区间出发，稍加膨胀后代入左端，包含关系成立即停，否则以算出的像再膨胀重试，尝试次数有上界。

包络的质量取决于残差 $b - A \tilde{x}$ 的精度：按工作精度计算会因相消而丢失有效位，所以残差用更高的精度计算，并先做区间残差迭代（迭代精化， $\tilde{x} \leftarrow \tilde{x} + R (b - A \tilde{x})$）改进 $\tilde{x}$。本库的区间以有理数为端点、精度可调，对精确源输入可以算出精确残差；验证因条件数过大而失败时可以提高精度重试，这是相对固定 binary64 实现的结构性优势。大致说来，条件数乘以工作精度的舍入单位须小于一验证才可能通过。输入区间较宽时包络会高估真实解集，因为区间运算把同一个不确定量的多次出现当作相互独立；求解集的精确区间包是 NP 难问题（Rohn 与 Kreinovich 1995），所以只承诺外包络。理论背景见 Neumaier《Interval Methods for Systems of Equations》。

条件数界是范数形式的副产品：上界为 $\lVert A \rVert \lVert R \rVert/(1 - \alpha)$；下界来自对任意非零 $y$ 成立的 $\lVert A^{-1} \rVert \ge \lVert y \rVert/\lVert A y \rVert$，取 $y$ 为 $R$ 的某一列即可。任何满足 $\lVert E \rVert \lt 1/\lVert A^{-1} \rVert$ 的扰动都不会使 $A + E$ 奇异，所以 $\lVert A^{-1} \rVert$ 的上界同时给出到奇异矩阵的距离的下界。稀疏对称正定矩阵不构造 $R$：若 $A - \sigma I$ 的 Cholesky 分解以可证为正的主元完成，则最小特征值不小于 $\sigma$，于是 $\lVert A^{-1} b - \tilde{x} \rVert_2 \le \lVert b - A \tilde{x} \rVert_2/\sigma$。

Gershgorin 定理（1931）：每个特征值至少落在一个圆盘 $\lbrace z \mid \lvert z - a_{ii} \rvert \le \sum_{j \ne i} \lvert a_{ij} \rvert \rbrace$ 内；若 $k$ 个圆盘的并与其余圆盘不相交，则其中恰有 $k$ 个特征值，后一结论由特征值对矩阵元素的连续依赖得到。直接使用时圆盘往往很大；先用近似特征向量矩阵 $V$ 做相似变换，以验证型线性求解包住 $V^{-1} A V$，再对所得区间矩阵应用定理，圆盘半径就缩小到残差量级（Varga《Geršgorin and His Circles》）。对 Hermitian 矩阵和单位向量 $v$，以 $\theta$ 为中心、 $\lVert A v - \theta v \rVert$ 为半径的区间内至少有一个特征值；Weyl 不等式说明 Hermitian 扰动 $E$ 使每个特征值的移动不超过 $\lVert E \rVert$，由此把输入不确定度计入； $A - \sigma I$ 的 LDL 分解中负主元的个数等于小于 $\sigma$ 的特征值个数，给出下标信息，使"区间内至少一个"加强为"恰好第几个到第几个"。单特征对的验证把 Krawczyk 算子用于方程组 $A v - \lambda v = 0$ 加一个归一化条件（Yamamoto 1980），成功时证明盒内存在唯一的特征对，只适用于单特征值；重特征值和特征值簇只能整体包住（Rump 2001），亏损特征值对扰动的敏感度是扰动的分数次幂，包络变宽是本质现象。

现有实现已有可复用的构件：cas/F34 的区间根验证使用同一个 Krawczyk 算子（`docs/features/nonlinear/root-boxes.md`），线性情形相当于 Jacobi 矩阵为常数的特例；数值秩已使用带 Weyl 扰动界的奇异值区间（`docs/features/linear-algebra/numeric-matrices.md`）。

**实际应用**

- 多项式拟合的 Vandermonde 方程组和 Hilbert 型矩阵：残差很小而解的误差很大。10 阶 Hilbert 矩阵的条件数约为 $1.6 \times 10^{13}$，binary64 解只有两三位可信；验证型求解要么在更高精度下给出窄包络，要么如实返回"未验证"。
- 电路的容差分析：元件值带百分之一的容差，节点电压的保证范围是区间方程组的解包络。
- 鲁棒稳定性：区间系统矩阵的全部 Gershgorin 圆盘落在左半平面是稳定的充分条件。
- 正定性证书：J 域"已验证的二阶充分条件"需要证明 Hesse 矩阵正定。
- 库内：I4 与 J5 的区间 Newton 步、K5 验证积分中的隐式步、G5 稀疏特征值的包含区间；证书（ $R$、 $\tilde{x}$、 $X$、 $\alpha$）只需区间矩阵乘法即可独立重放，适合 P7 的可检查证书格式。

**接口与结果**

以下名称均为拟定。`NumericMatrix::verified_solve(b, precision, options, c) -> Result<VerifiedLinearSolution>`：`status` 取 `Verified`、`NotVerified`、`InsufficientPrecision` 或 `IterationLimit`；通过时含 `enclosure`（`BallMatrix`）、`contraction_bound`、`inverse_norm_bound` 和可重放的 `certificate`，保证等级为 `Certified`。`eigenvalue_inclusions(method, precision, c) -> Result<EigenvalueInclusion>` 返回区域列表，每个区域是若干圆盘或一个实区间，附 `count`（确切个数）或 `at_least`（至少个数），Hermitian 情形可附特征值的下标范围；`verified_eigenpair(approximation, precision, c)` 返回单特征对包络。`condition_bounds(norm, precision, c) -> Result<ConditionBounds>` 含 `lower`、可缺省的 `upper`、`distance_to_singularity_lower` 和三值的 `nonsingular`，范数由 `MatrixNorm` 显式选择。严格结果使用独立类型，不与 `NumericMatrixResult` 隐式互转；降级为名义结果须显式进行。稀疏对称正定情形为 `SparseCholesky::verified_solve`。

**前置条件**

cas/F18（包络算术）、cas/F30（数值矩阵与球矩阵）、cas/F31、cas/F34（Krawczyk 构件）。有理端点的参考路径不依赖 X6；实用速度依赖 X6 的向外舍入区间。稀疏情形依赖 G5 的稀疏 Cholesky，Hermitian 特征值的下标信息依赖现有 LDL 惯性或 G5 的对称不定分解。

**工程要点**

建议顺序：范数形式的稠密验证；逐分量的 Krawczyk 包含与膨胀；条件数界；Gershgorin 定理（先直接形式，后相似变换形式）；Hermitian 计数；单特征对；稀疏对称正定。 $R A$ 是 $O(n^3)$ 次区间运算，有理端点会迅速变长，每次运算后须向外舍入到工作精度。包含关系必须是落在内部，边界相接不算通过。精度重试循环受 `max_iterations` 约束，每次重试的工作精度与结果一并报告。近似逆是稠密的，对稀疏输入不得隐式构造。复数情形的区间是矩形，包含关系逐实部、虚部检查。预算在分配 $n^2$ 的工作区和开始 $n^3$ 的乘法之前检查，每行轮询一次取消。

**验证方法**

核心是包含性测试：对精确源输入，用现有有理求解算出精确解，要求它落在包络内；对区间输入，随机抽取族内成员和全部顶点矩阵，精确求解后检查包含。可靠性测试：构造含一个精确奇异矩阵的输入族，结果绝不能是 `Verified`。已知答案：Hilbert 矩阵的逆是整数矩阵，条件数可精确计算；Gershgorin 计数与现有精确特征值对照；Hermitian 区间的下标与现有 Hermitian 谱的排序一致。证书重放：用独立实现的区间矩阵乘法重新检验包含关系。必须覆盖的反例：亏损矩阵的特征值簇（只能整体包住）、残差很小而条件数极大的方程组、边界相接的包含关系、精度不足导致的 `NotVerified`、宽区间输入导致的高估。行为对照可用 INTLAB 的 `verifylss` 与 Arb 的矩阵求解和特征值包络，只比较结论是否相容，不比较区间宽度。

## 域内依赖与建议顺序

- G7 只依赖现有实现，可以最先完成，并为 G2、J6、Q2 提供子空间与惯性对象。
- G1 的无分式消元是 G4 行列式与秩的共用内核；G4 的 Smith–McMillan 形等待 F4。
- G3 的 Hessenberg 化是 G2 数值 QZ 的第一步；G2 的精确路径只依赖现有 Jordan 形；G3 的 Sylvester 方程是 Schur–Parlett 方法的内部步骤，应先于一般矩阵函数的数值路径。
- G6 的带状解法与 G5 的带宽排序互相配合；G5 的稀疏 Cholesky 是 G8 稀疏验证的前提，G5 的对称不定分解为位移求逆和特征值计数服务，G8 的包含区间又为 G5 的稀疏特征值提供证据。
- G8 的稠密部分只依赖现有数值矩阵与 cas/F34 的构件，可与其余子功能并行。

按依赖给出的建议顺序：G7；G1；G4 的行列式与秩；G3；G2；G6；G8 的稠密部分；G5；G4 的 Smith–McMillan 形；G8 的稀疏部分。X1 先于 G1 与 G4；X6 先于 G5 的规模承诺；I6 先于 G6 的数值循环矩阵。

## 未纳入本域的内容

- 整数环与一元多项式环上的 Hermite 形、Smith 形算法、格约化与整数关系：归 F4。
- $N$ 维数组、张量缩并与张量代数：归 H 域；张量分解不在全集之内。
- 数值 Jordan 形与数值 Kronecker 形：对扰动不连续，不提供。
- 多项式特征问题、非线性特征问题和矩阵多项式的线性化工具。
- 广义 Sylvester、Lyapunov 方程与离散型 Riccati 方程。
- 极点配置、模型降阶等控制设计算法：全集文档已把最优控制排除在外，本域只提供它们依赖的矩阵方程。
- 嵌套剖分排序、多重网格、区域分解、块 Krylov 方法、并行与核外稀疏算法、随机化线性代数。
- 区间方程组解集的精确区间包（NP 难）。

## 参考文献

**通用**

- Golub 与 Van Loan,《Matrix Computations》, 第四版, 2013。
- Higham,《Accuracy and Stability of Numerical Algorithms》, 第二版, 2002。
- Horn 与 Johnson,《Matrix Analysis》, 第二版, 2013。
- Halmos,《Finite-Dimensional Vector Spaces》, 1958。
- Gantmacher,《The Theory of Matrices》, 1959。

**无分式消元与参数矩阵**

- Bareiss, "Sylvester's identity and multistep integer-preserving Gaussian elimination", 1968。
- Berkowitz, "On computing the determinant in small parallel time using a small number of processors", 1984。
- Richardson, "Some undecidable problems involving elementary functions of a real variable", 1968。
- Weispfenning, "Comprehensive Gröbner bases", 1992。
- Sit, "An algorithm for solving parametric linear systems", 1992。

**矩阵束**

- Moler 与 Stewart, "An algorithm for generalized matrix eigenvalue problems", 1973。
- Van Dooren, "The computation of Kronecker's canonical form of a singular pencil", 1979。
- Demmel 与 Kågström, "The generalized Schur decomposition of an arbitrary pencil $A - \lambda B$", 1993。

**分解、矩阵方程与矩阵函数**

- Higham,《Functions of Matrices: Theory and Computation》, 2008。
- Higham, "Computing the polar decomposition—with applications", 1986。
- Fan 与 Hoffman, "Some metric inequalities in the space of matrices", 1955。
- Businger 与 Golub, "Linear least squares solutions by Householder transformations", 1965。
- Bartels 与 Stewart, "Solution of the matrix equation $AX + XB = C$", 1972。
- Laub, "A Schur method for solving algebraic Riccati equations", 1979。
- Roberts, "Linear model reduction and solution of the algebraic Riccati equation by use of the sign function", 1980。
- Lancaster 与 Rodman,《Algebraic Riccati Equations》, 1995。
- Davies 与 Higham, "A Schur–Parlett algorithm for computing matrix functions", 2003。
- Higham 与 Lin, "A Schur–Padé algorithm for fractional powers of a matrix", 2011。

**多项式与有理函数矩阵**

- McMillan, "Introduction to formal realizability theory", 1952。
- Kailath,《Linear Systems》, 1980。
- Rosenbrock,《State-Space and Multivariable Theory》, 1970。

**稀疏方法**

- Davis,《Direct Methods for Sparse Linear Systems》, 2006。
- Saad,《Iterative Methods for Sparse Linear Systems》, 第二版, 2003。
- Saad,《Numerical Methods for Large Eigenvalue Problems》, 修订版, 2011。
- Yannakakis, "Computing the minimum fill-in is NP-complete", 1981。
- Amestoy、Davis 与 Duff, "An approximate minimum degree ordering algorithm", 1996。
- George, "Nested dissection of a regular finite element mesh", 1973。
- Davis、Gilbert、Larimore 与 Ng, "A column approximate minimum degree ordering algorithm", 2004。
- Liu, "The role of elimination trees in sparse factorization", 1990。
- Gilbert、Ng 与 Peyton, "An efficient algorithm to compute row and column counts for sparse Cholesky factorization", 1994。
- Bunch 与 Kaufman, "Some stable methods for calculating inertia and solving symmetric linear systems", 1977。
- Duff 与 Reid, "The multifrontal solution of indefinite sparse symmetric linear systems", 1983。
- Duff 与 Pralet, "Strategies for scaling and pivoting for sparse symmetric indefinite problems", 2005。
- Schenk 与 Gärtner, "On fast factorization pivoting methods for sparse symmetric indefinite systems", 2006。
- Hestenes 与 Stiefel, "Methods of conjugate gradients for solving linear systems", 1952。
- Paige 与 Saunders, "Solution of sparse indefinite systems of linear equations", 1975。
- Paige 与 Saunders, "LSQR: an algorithm for sparse linear equations and sparse least squares", 1982。
- Saad 与 Schultz, "GMRES: a generalized minimal residual algorithm for solving nonsymmetric linear systems", 1986。
- van der Vorst, "Bi-CGSTAB: a fast and smoothly converging variant of Bi-CG for the solution of nonsymmetric linear systems", 1992。
- Meijerink 与 van der Vorst, "An iterative solution method for linear systems of which the coefficient matrix is a symmetric M-matrix", 1977。
- Saad, "ILUT: a dual threshold incomplete LU factorization", 1994。
- Greenbaum, "Estimating the attainable accuracy of recursively computed residual methods", 1997。
- Sorensen, "Implicit application of polynomial filters in a $k$-step Arnoldi method", 1992。
- Lehoucq、Sorensen 与 Yang,《ARPACK Users' Guide》, 1998。
- Davis 与 Hu, "The University of Florida sparse matrix collection", 2011。

**结构化矩阵**

- Parlett,《The Symmetric Eigenvalue Problem》, 1980。
- Davis,《Circulant Matrices》, 1979。
- Gray, "Toeplitz and circulant matrices: a review", 2006。
- Levinson, "The Wiener RMS (root mean square) error criterion in filter design and prediction", 1947。
- Durbin, "The fitting of time-series models", 1960。
- Trench, "An algorithm for the inversion of finite Toeplitz matrices", 1964。
- Cybenko, "The numerical stability of the Levinson–Durbin algorithm for Toeplitz systems of equations", 1980。
- Haynsworth, "Determination of the inertia of a partitioned Hermitian matrix", 1968。

**验证方法**

- Krawczyk, "Newton-Algorithmen zur Bestimmung von Nullstellen mit Fehlerschranken", 1969。
- Rump, "Solving algebraic problems with high accuracy", 1983。
- Rump, "Verification methods: rigorous results using floating-point arithmetic", 2010。
- Rump, "Computational error bounds for multiple or nearly multiple eigenvalues", 2001。
- Yamamoto, "Error bounds for computed eigenvalues and eigenvectors", 1980。
- Neumaier,《Interval Methods for Systems of Equations》, 1990。
- Rohn 与 Kreinovich, "Computing exact componentwise bounds on solutions of linear systems with interval data is NP-hard", 1995。
- Gershgorin, "Über die Abgrenzung der Eigenwerte einer Matrix", 1931。
- Varga,《Geršgorin and His Circles》, 2004。
