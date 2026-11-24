---
kind: research
date: 2026-10-13
baseline: [casxi-cas@d87d2bc5]
codes: [H1, H2, H3, H4, H5, H6, H7]
---

# CAS 目标域 H：向量微积分与张量

整理日期：2026-10-13（America/Los_Angeles）。本文展开 [CAS 目标功能全集](../../../archive/plans/archive/cas-target-scope.md#h-向量微积分与张量) 中 H 域的每个子功能：功能描述、示例、理论基础、实际应用、接口与结果、前置条件、工程要点和验证方法。纳入范围以全集文档为准；本文是候选研究，不代表算法已被采纳或任何功能已验收。文献按作者、题名和年份给出，整理时没有逐一在线核对版本与链接。实现现状依据 `casxi-cas` 的 `main@d87d2bc5`。

## 域概览

现有实现的向量微分只在笛卡尔坐标下成立。本域把它扩展为完整的向量与张量微积分：曲线坐标系及其上的微分算子，曲线、曲面和体上的场积分， $N$ 维数组值，带指标的张量代数，由度量导出的微分几何量，以及微分形式。

电磁学、流体力学、弹性力学和广义相对论课程中最常见的推导都落在本域：球坐标下的 Laplace 算子、通量与环量、度量的 Christoffel 符号与曲率。这些推导手算冗长而易错，是计算设备最能体现价值的场合之一。对库内，[E 域](e-differential-equations.md) 的分离变量需要柱、球坐标下的 Laplace 算子，[C 域](c-symbolic-calculus.md) 的多重积分需要变量替换的 Jacobi 行列式，多变量 Taylor 展开的高阶导数是三阶以上的数组，[Q 域](q-graphics-geometry.md) 的参数曲面使用同一套参数化，[M 域](m-statistics.md) 的密度变量变换使用同一个 Jacobi 因子。

当前基础只有一项，出自实现仓库的 `docs/features/nonlinear/models.md`：`FunctionModel` 提供 Jacobi 矩阵（每个输出一行、每个变量一列）、梯度（列向量）、Hesse 矩阵、方向导数、笛卡尔散度（要求输入与输出维数相等）和三维旋度，结果是 `FunctionMatrix`、`FunctionExpression` 或新的模型；该契约明确声明不隐含任何曲线坐标约定。除矩阵外，`Value` 没有数组或集合类型（全集文档 X5 的现状）。

本域对其他域的依赖比多数域更强，全集文档的前置条件逐项对应如下。结果的可读性取决于 [B 域](b-simplification.md) 的三角化简与范围推理：没有它，球坐标下的结果仍然正确，但停留在未合并的三角有理式和带绝对值的标度因子上。场积分化为累次积分后，求值归 C 域。数组值的存储、限额与计费由 [横切前置工程](x-cross-cutting.md) 的 X5 定义，本域的 H4 只定义其上的数学运算。非对角符号度量的逆与行列式来自 [G 域](g-linear-algebra.md) 的 G1；指标规范化所需的置换群算法来自 [F 域](f-algebra-number-theory.md) 的 F8；逆坐标映射需要 [A 域](a-functions.md) 的 `atan2`（A1），对未指定函数的场求导需要形式函数（A11）。

多维数组与张量是两个概念，本域用不同的类型表示。数组只有形状。张量除分量外还带有每个指标的变型（上或下）和所属的坐标系，并在坐标变换下按规定方式变换；一组带下标的数是否构成张量取决于它的来源，Christoffel 符号有三个下标却不是张量。H4 与 H5、H6 的边界即在此。跨域通用的工程经验见 [研究总览](../cas-target-foundations.md)。

## 域内共同约定

- **场对象**：标量场、向量场、张量场和微分形式都携带坐标系；向量场和张量场另带分量与变型。不同坐标系的对象不能直接运算，必须先经显式的坐标变换。
- **向量分量的基**：H1–H3 的向量分量默认是正交归一基下的物理分量；H5–H7 使用坐标基下的逆变分量与对偶基下的协变分量。物理分量等于标度因子乘逆变分量，也等于协变分量除以标度因子。基的种类是对象的显式字段。
- **坐标变换与奇异集**：坐标变换是显式对象，携带定义域和奇异集（Jacobi 行列式为零或映射不单的点集，例如原点和极轴）。由它导出的结果保留相应的域条件，例如 $r \gt 0$、 $0 \lt \theta \lt \pi$；化简与约分不丢弃这些条件。
- **球坐标角度命名**：这是全集"无隐含约定"在本域的主要落点。物理学惯例（ISO 80000-2）以 $\theta$ 为极角、 $\varphi$ 为方位角，常见的数学教材惯例相反。构造球坐标系时必须显式选择，并在结果中回显；没有默认值。方位角的取值范围（ $(-\pi, \pi]$ 或 $[0, 2\pi)$）同样显式选择。
- **定向**：三维旋度和 Hodge 星依赖坐标顺序的定向。定向由 Jacobi 行列式的符号确定并记录；按 `(r, 方位角, 极角)` 排序的球坐标是左手系。
- **曲率约定**：Riemann 张量、Ricci 张量和标量曲率的符号约定以 H6 给出的公式为准，并作为结果字段回显；Hodge 星的定义以 H7 给出的关系为准。
- **指标与相等**：指标名是绑定变量；张量表达式的数学相等经指标规范化判断，派生的 `==` 仍是结构相等。数组与张量分量的下标从 0 开始，与现有矩阵一致。
- **形状**：数组形状不匹配报维度错误，不做隐式广播；一阶数组与列向量、行向量之间只做显式转换。
- **化简状态**：算子与几何量的结果在返回前按声明的变换做化简，并报告所用变换；化简不充分不影响结果的正确性。需要判零的结论（正交性、保守性、闭性、对称性）返回三值 `Truth`。
- **错误与状态**：资源超限、取消、超时、非法输入、维度错误是错误；方法不适用、积分未求值、判定未知、点落在奇异集上是结果状态。
- **入口与枚举**：每项能力同时提供 Rust 库、一次性 CLI 和 REPL 入口；新增公开枚举标注 `#[non_exhaustive]`。

## 子功能

### H1 坐标系

**功能描述**

坐标系是拥有式对象，由有序的坐标名、到笛卡尔坐标的正向映射和声明的定义域组成。内置笛卡尔（任意维）、平面极坐标、柱坐标和球坐标（两种角度惯例）；用户可以用任意光滑映射定义新的坐标系。每个坐标系提供 Jacobi 矩阵、度量 $g = J^{\mathsf{T}} J$、正交性判定（非对角元是否恒为零）、正交时的标度因子 $h_i = \sqrt{g_{ii}}$、体积元、定向、以笛卡尔分量表示的单位基向量、奇异集，以及可得时的逆映射。

转换有三类：点的坐标转换（双向）；标量场的转换（代入）；向量场分量的转换，物理分量之间用单位基向量构成的正交矩阵，逆变分量用 Jacobi 矩阵的逆，协变分量用其转置。

正交坐标系走 H2 的标度因子公式；非正交的用户坐标系只给出度量，后续运算走 H6 的一般度量路径。不做的内容：内置更多具名坐标系（椭圆柱、抛物、扁长球等由用户定义）；多个坐标卡拼成的流形与图册；地理坐标的大地测量模型。

**示例**

```text
柱坐标 (ρ, φ, z)：x = ρ cos φ, y = ρ sin φ, z = z
  标度因子 (1, ρ, 1)；体积元 ρ；奇异集 ρ = 0；定义域 ρ > 0

球坐标，物理学惯例 (r, θ, φ)：x = r sin θ cos φ, y = r sin θ sin φ, z = r cos θ
  标度因子 (1, r, r sin θ)；体积元 r^2 sin θ；右手系
  奇异集 r = 0 与 θ ∈ {0, π}；定义域 r > 0, 0 < θ < π
  单位向量 e_r = (sin θ cos φ, sin θ sin φ, cos θ)
           e_θ = (cos θ cos φ, cos θ sin φ, -sin θ)
           e_φ = (-sin φ, cos φ, 0)

点转换：笛卡尔 (1, 0, 1)
  物理学惯例 (r, 极角, 方位角) = (sqrt(2), π/4, 0)
  数学教材惯例 (ρ, 方位角, 极角) = (sqrt(2), 0, π/4)；该排序是左手系

向量场转换：笛卡尔 F = (-y, x, 0) → 柱坐标物理分量 (0, ρ, 0)

用户定义的抛物坐标：x = (u^2 - v^2)/2, y = u v
  度量 diag(u^2 + v^2, u^2 + v^2)，正交；标度因子都是 sqrt(u^2 + v^2)；奇异集 u = v = 0

用户定义 x = u + v, y = v：度量 [[1, 1], [1, 2]]，非正交，没有标度因子

笛卡尔点 (0, 0, 1) → 球坐标：落在极轴上，r = 1, θ = 0，φ 不确定
  返回状态 OnSingularSet 与已确定的分量
```

**理论基础**

曲线坐标是欧氏空间开集之间的微分同胚 $x = x(q)$。坐标基向量 $e_i = \partial x/\partial q_i$ 是 Jacobi 矩阵的列，度量 $g_{ij} = e_i \cdot e_j$，线元 $ds^2 = \sum g_{ij} \thinspace dq_i \thinspace dq_j$。度量为对角时坐标系正交，线元简化为 $\sum h_i^2 \thinspace dq_i^2$，体积元为 $h_1 h_2 h_3$；一般情形体积元为 $\sqrt{\det g}$，即 Jacobi 行列式的绝对值。

向量的三种分量对应三组基：正交归一基 $\hat e_i = e_i/h_i$（物理分量，各分量量纲一致）、坐标基 $e_i$（逆变分量）和对偶基（协变分量）。物理分量之间的转换矩阵以 $\hat e_i$ 的笛卡尔分量为行，是正交矩阵，保持向量的模。

物理分量 $F_{(i)}$、逆变分量 $F^i$、协变分量 $F_i$ 的关系（正交坐标，不对 $i$ 求和）：

```math
F_{(i)} = h_i F^i = F_i / h_i
```

逆映射（主值范围）：

- 柱坐标： $\rho = \sqrt{x^2 + y^2}$， $\varphi = \mathop{\mathrm{atan2}}(y, x)$， $z = z$
- 球坐标： $r = \sqrt{x^2 + y^2 + z^2}$， $\theta = \arccos(z/r)$， $\varphi = \mathop{\mathrm{atan2}}(y, x)$

反函数定理只保证 Jacobi 行列式非零处局部可逆；整体单射需要限定定义域，例如把方位角限制在一个周期内。严格的微分同胚还要去掉一个半平面，实际约定把方位角取在半开区间上，`atan2` 的主值给出 $(-\pi, \pi]$，另一种常见选择是 $[0, 2\pi)$，两者是不同的坐标卡，由参数显式选择。行列式为零的点集（柱坐标的轴、球坐标的原点和极轴）上坐标不唯一、单位基向量无定义，由标度因子表示的算子在那里出现零分母。这些是坐标的奇异，不是空间或场本身的奇异：笛卡尔坐标下处处光滑的场，写成球坐标分量后在极轴上仍然没有定义。奇异集和定义域因此是坐标系对象的组成部分，并随所有派生结果传递。

定向由 Jacobi 行列式的符号给出。物理学惯例的球坐标 $(r, \theta, \varphi)$ 行列式为 $r^2 \sin\theta$，是右手系；把同样的两个角按 `(r, 方位角, 极角)` 排列，行列式变号，成为左手系，旋度公式须乘以定向符号。角度命名的两种惯例把 $\theta$ 与 $\varphi$ 的含义对调，同一个公式在两种惯例下表示不同的量，这是与其他系统对照时最常见的差错来源；ISO 80000-2 规定极角在前、方位角在后。

对用户定义的坐标系，正交性判定是对函数表达式的判零，一般不可判定，结果为三值；判定为未知时不提供标度因子，只提供度量。标度因子的化简 $\sqrt{r^2 \sin^2\theta} = r \sin\theta$ 需要由 $0 \lt \theta \lt \pi$ 推出 $\sin\theta \gt 0$，这依赖 B9 的范围推理；否则现有的规范化只能给出 $\lvert r \sin\theta \rvert$。可分离 Helmholtz 方程的经典正交坐标系见 Morse 与 Feshbach《Methods of Theoretical Physics》和 Moon 与 Spencer《Field Theory Handbook》；通用教材为 Arfken、Weber 与 Harris《Mathematical Methods for Physicists》。

**实际应用**

- 学生把点、方程和场在直角、柱、球坐标之间转换；检查一个自定义坐标变换是否正交、在哪里退化。
- 具有轴对称或球对称的物理问题：同轴电缆与管道流动用柱坐标，点电荷、天线辐射方向图和中心力场用球坐标。
- 地理经纬度是第三种角度约定（纬度等于 $\pi/2$ 减极角），可作为用户定义的坐标系。
- 机械臂末端位置在关节坐标与直角坐标之间的换算，Jacobi 行列式为零的位形就是机构的奇异位形。
- 库内：H2 的全部算子、H3 的变量替换与参数化、C2 的积分区域变换、E8 的分离变量、Q2 的极坐标曲线与 Q4 的参数曲面。

**接口与结果**

以下名称均为拟定。`CoordinateSystem` 的构造器有 `cartesian(names, c)`、`polar`、`cylindrical`、`spherical(names, SphericalConvention, AzimuthRange, c)` 和 `from_model(model, domain, c)`，后者以现有的 `FunctionModel` 作为正向映射。访问器有 `coordinates`、`dimension`、`jacobian`、`metric`、`is_orthogonal`（`Truth`）、`scale_factors`（非正交或未知时为空）、`volume_element`、`orientation`、`unit_vectors`、`inverse`（可缺省）、`domain`、`singular_set`。`CoordinateTransform::between(from, to, c)` 提供 `apply_point`（返回 `PointConversion`，状态为 `Regular` 或 `OnSingularSet`）、`apply_scalar_field` 与 `apply_vector_field`。`ScalarField` 与 `VectorField` 是带坐标系的拥有式值，后者含 `VectorBasis::{Physical, Contravariant, Covariant}`。`SphericalConvention::{Physics, Mathematics}` 与 `AzimuthRange` 没有默认值。坐标名重复、映射的输出维数与坐标个数不符是错误。

**前置条件**

cas/F16（函数表达式与假设）、cas/F25（函数矩阵）、cas/F32（模型与 Jacobi 矩阵）。B2（三角化简）、B8（正交性判零）、B9（由范围推出符号）。逆映射中的方位角需要 A1 的 `atan2`。向量场分量作为值依赖 X5。非对角度量求逆依赖 G1。

**工程要点**

内置坐标系的标度因子、体积元和单位向量直接写入并经测试核对，不依赖运行时化简；用户定义的坐标系才现场推导，原始结果与化简结果都保留。坐标的取值范围是定义域条件，同时作为假设交给化简器。角度的度与弧度属于解析与显示层的设置，不进入坐标系对象。逆映射可能有多个分支，只在声明的定义域上给出一个；`atan2` 可用之前，方位角只能写成分段的反正切。点转换的结果在奇异集上不报错，而是返回状态和已确定的分量。推导度量时按分量计费，判零受步数预算限制。

**验证方法**

独立答案：内置坐标系的度量、行列式和单位向量有教科书公式；点转换在奇异集之外做往返，以包络数值比较。性质： $J^{\mathsf{T}} J$ 的对角元等于标度因子的平方；单位向量两两正交且模为一；物理分量转换保持向量的模；右手系中 $\hat e_1 \times \hat e_2 = \hat e_3$；先转换再转换回来得到原场。必须覆盖的反例：两种球坐标惯例互换、左手顺序、轴上与原点处的点、非正交的用户坐标系、整体不单的映射（方位角范围超过一个周期）、两种方位角范围在负半轴附近的差别。SymPy 的 `sympy.vector` 可作等价性对照，对照前确认它采用的角度惯例。

### H2 微分算子

**功能描述**

在 H1 的任一正交曲线坐标系上提供梯度、散度、旋度、Laplace 算子和向量 Laplace 算子。标量场和向量场以物理分量给出，结果在同一坐标系和同一种基下返回，并保留坐标系的域条件。梯度、散度和 Laplace 算子适用于任意维数；旋度只定义在三维，并按坐标系的定向取号。向量 Laplace 算子按 $\mathop{\mathrm{grad}}(\mathop{\mathrm{div}} F) - \mathop{\mathrm{curl}}(\mathop{\mathrm{curl}} F)$ 定义，不是对各分量分别取标量 Laplace 算子。

现有 `FunctionModel` 的笛卡尔梯度、散度和旋度保持原有语义不变，作为笛卡尔坐标系上的同一运算。非正交坐标系不走标度因子公式：请求时返回"方法不适用"，由 H6 的协变导数给出一般度量下的散度与 Laplace–Beltrami 算子。

结果只在坐标卡的定义域内逐点成立。奇异点处的分布意义下的贡献（例如 $1/r$ 的 Laplace 算子在原点的 $\delta$ 项）不表示。向量场的对流导数 $(u \cdot \nabla) u$ 与向量的梯度张量不在本功能内，前者可由恒等式 $\mathop{\mathrm{grad}}(u \cdot u/2) - u \times \mathop{\mathrm{curl}} u$ 用已有算子组合。

**示例**

```text
球坐标（物理学惯例）：
  Laplace(1/r) = 0，条件 r > 0
  div(r e_r) = 3
  grad(r cos θ) = (cos θ, -sin θ, 0)（即笛卡尔的 z 方向单位向量）
  Laplace(r^2 sin^2 θ cos 2φ)：三项分别为
    6 sin^2 θ cos 2φ、(4 cos^2 θ - 2 sin^2 θ) cos 2φ、-4 cos 2φ
    经 sin^2 θ + cos^2 θ = 1 合并后为 0（该函数即 x^2 - y^2）

柱坐标：
  curl(ρ e_φ) = (0, 0, 2)（刚体转动场）
  Laplace(ρ^2 cos 2φ) = 0
  向量 Laplace(e_ρ) = (-1/ρ^2, 0, 0)，尽管分量是常数

二维极坐标中的旋度请求：维度错误
非正交坐标系中的标度因子算子：返回"方法不适用"
```

**理论基础**

设正交坐标 $(q_1, q_2, q_3)$ 的标度因子为 $h_1, h_2, h_3$， $F_1, F_2, F_3$ 为物理分量：

```math
\begin{aligned}
\mathop{\mathrm{grad}} f &= \left( \frac{1}{h_1} \frac{\partial f}{\partial q_1}, \frac{1}{h_2} \frac{\partial f}{\partial q_2}, \frac{1}{h_3} \frac{\partial f}{\partial q_3} \right) \\
\mathop{\mathrm{div}} F &= \frac{1}{h_1 h_2 h_3} \left[ \frac{\partial (h_2 h_3 F_1)}{\partial q_1} + \frac{\partial (h_3 h_1 F_2)}{\partial q_2} + \frac{\partial (h_1 h_2 F_3)}{\partial q_3} \right] \\
(\mathop{\mathrm{curl}} F)_1 &= \frac{1}{h_2 h_3} \left[ \frac{\partial (h_3 F_3)}{\partial q_2} - \frac{\partial (h_2 F_2)}{\partial q_3} \right] \\
(\mathop{\mathrm{curl}} F)_2 &= \frac{1}{h_3 h_1} \left[ \frac{\partial (h_1 F_1)}{\partial q_3} - \frac{\partial (h_3 F_3)}{\partial q_1} \right] \\
(\mathop{\mathrm{curl}} F)_3 &= \frac{1}{h_1 h_2} \left[ \frac{\partial (h_2 F_2)}{\partial q_1} - \frac{\partial (h_1 F_1)}{\partial q_2} \right] \\
\nabla^2 f &= \frac{1}{h_1 h_2 h_3} \left[ \frac{\partial}{\partial q_1} \left( \frac{h_2 h_3}{h_1} \frac{\partial f}{\partial q_1} \right) + \frac{\partial}{\partial q_2} \left( \frac{h_3 h_1}{h_2} \frac{\partial f}{\partial q_2} \right) \right. \\
&\qquad \left. {} + \frac{\partial}{\partial q_3} \left( \frac{h_1 h_2}{h_3} \frac{\partial f}{\partial q_3} \right) \right]
\end{aligned}
```

柱坐标 $(\rho, \varphi, z)$，标度因子 $(1, \rho, 1)$：

```math
\begin{aligned}
\mathop{\mathrm{grad}} f &= \left( \frac{\partial f}{\partial \rho}, \frac{1}{\rho} \frac{\partial f}{\partial \varphi}, \frac{\partial f}{\partial z} \right) \\
\mathop{\mathrm{div}} F &= \frac{1}{\rho} \frac{\partial (\rho F_\rho)}{\partial \rho} + \frac{1}{\rho} \frac{\partial F_\varphi}{\partial \varphi} + \frac{\partial F_z}{\partial z} \\
\mathop{\mathrm{curl}} F &= \left( \frac{1}{\rho} \frac{\partial F_z}{\partial \varphi} - \frac{\partial F_\varphi}{\partial z}, \quad \frac{\partial F_\rho}{\partial z} - \frac{\partial F_z}{\partial \rho}, \quad \frac{1}{\rho} \left[ \frac{\partial (\rho F_\varphi)}{\partial \rho} - \frac{\partial F_\rho}{\partial \varphi} \right] \right) \\
\nabla^2 f &= \frac{1}{\rho} \frac{\partial}{\partial \rho} \left( \rho \frac{\partial f}{\partial \rho} \right) + \frac{1}{\rho^2} \frac{\partial^2 f}{\partial \varphi^2} + \frac{\partial^2 f}{\partial z^2}
\end{aligned}
```

向量 Laplace 的分量：

```math
\begin{aligned}
(\nabla^2 F)_\rho &= \nabla^2 F_\rho - \frac{F_\rho}{\rho^2} - \frac{2}{\rho^2} \frac{\partial F_\varphi}{\partial \varphi} \\
(\nabla^2 F)_\varphi &= \nabla^2 F_\varphi - \frac{F_\varphi}{\rho^2} + \frac{2}{\rho^2} \frac{\partial F_\rho}{\partial \varphi} \\
(\nabla^2 F)_z &= \nabla^2 F_z
\end{aligned}
```

球坐标 $(r, \theta, \varphi)$， $\theta$ 为极角，标度因子 $(1, r, r \sin\theta)$：

```math
\begin{aligned}
\mathop{\mathrm{grad}} f &= \left( \frac{\partial f}{\partial r}, \frac{1}{r} \frac{\partial f}{\partial \theta}, \frac{1}{r \sin\theta} \frac{\partial f}{\partial \varphi} \right) \\
\mathop{\mathrm{div}} F &= \frac{1}{r^2} \frac{\partial (r^2 F_r)}{\partial r} + \frac{1}{r \sin\theta} \frac{\partial (\sin\theta \thinspace F_\theta)}{\partial \theta} + \frac{1}{r \sin\theta} \frac{\partial F_\varphi}{\partial \varphi} \\
\mathop{\mathrm{curl}} F &= \biggl( \frac{1}{r \sin\theta} \left[ \frac{\partial (\sin\theta \thinspace F_\varphi)}{\partial \theta} - \frac{\partial F_\theta}{\partial \varphi} \right], \\
&\qquad \frac{1}{r} \left[ \frac{1}{\sin\theta} \frac{\partial F_r}{\partial \varphi} - \frac{\partial (r F_\varphi)}{\partial r} \right], \\
&\qquad \frac{1}{r} \left[ \frac{\partial (r F_\theta)}{\partial r} - \frac{\partial F_r}{\partial \theta} \right] \biggr) \\
\nabla^2 f &= \frac{1}{r^2} \frac{\partial}{\partial r} \left( r^2 \frac{\partial f}{\partial r} \right) + \frac{1}{r^2 \sin\theta} \frac{\partial}{\partial \theta} \left( \sin\theta \frac{\partial f}{\partial \theta} \right) \\
&\qquad + \frac{1}{r^2 \sin^2\theta} \frac{\partial^2 f}{\partial \varphi^2}
\end{aligned}
```

这些公式的来源如下。梯度由 $df = \mathop{\mathrm{grad}} f \cdot dr$ 与 $dr = \sum h_i \thinspace dq_i \thinspace \hat e_i$ 得到。散度来自对无穷小曲线坐标体元应用散度定理：穿过垂直于 $\hat e_1$ 的一对面的净通量是 $\partial(F_1 h_2 h_3)/\partial q_1$ 乘以坐标微元之积，三个方向相加后除以体元的体积 $h_1 h_2 h_3$ 乘坐标微元之积。旋度同理来自对无穷小面元应用 Stokes 定理。Laplace 算子是梯度的散度。等价的推导是把物理分量换成微分形式后使用外微分与 Hodge 星（H7），这给出一条独立的实现路径。

单位基向量随位置变化，其导数不为零：柱坐标中 $\partial \hat e_\rho/\partial\varphi = \hat e_\varphi$、 $\partial \hat e_\varphi/\partial\varphi = -\hat e_\rho$。所以向量 Laplace 算子不能逐分量计算，上面柱坐标分量公式中的额外项正来自这些导数； $\mathop{\mathrm{grad}}(\mathop{\mathrm{div}} F) - \mathop{\mathrm{curl}}(\mathop{\mathrm{curl}} F)$ 在笛卡尔坐标下是恒等式，在曲线坐标下用作定义。旋度公式假定坐标顺序构成右手系，左手系时整体变号。任意维数的散度和 Laplace 算子把上式中的 $h_2 h_3$、 $h_1 h_2 h_3$ 换成"除第 $i$ 个以外的全部标度因子之积"和"全部标度因子之积"。一般度量下对应的公式是 $\mathop{\mathrm{div}} V = (1/\sqrt{\lvert g \rvert}) \partial_i (\sqrt{\lvert g \rvert} V^i)$ 与 Laplace–Beltrami 算子 $(1/\sqrt{\lvert g \rvert}) \partial_i (\sqrt{\lvert g \rvert} g^{ij} \partial_j f)$，其中 $V^i$ 是逆变分量， $g$ 是度量的行列式，由 H6 提供。

公式中的分量是物理分量，不是张量分量：逆变分量是物理分量除以标度因子，协变分量是物理分量乘以标度因子。把物理分量直接代入一般度量的张量公式，或把张量分量代入上面的标度因子公式，是手算中最常见的错误，所以场对象记录所用的基，算子只接受物理分量。算子的结果只在坐标卡内逐点成立，这一点在使用积分定理时有实际后果：球坐标下 $\hat e_r/r^2$ 的散度在 $r \gt 0$ 处恒为零，而它穿出任何包围原点的球面的通量是 $4\pi$；两者并不矛盾，差别来自原点处未被表示的分布项，结果的域条件 $r \gt 0$ 正是这一点的记录。

求导本身代价很低，代价在表达式规模与化简：嵌套算子产生含三角函数的有理式，需要 B1 的通分和 B2 的三角合并才能得到可读结果。上面球坐标的第四个示例里，三项之和只有用到 $\sin^2\theta + \cos^2\theta = 1$ 才化为零；没有这些化简，结果正确但难以辨认，"是否调和"这样的判零结论只能是未知。公式的标准出处是 Arfken、Weber 与 Harris 的教材和 Morse 与 Feshbach 的专著。

**实际应用**

- 在球、柱坐标下写出 Laplace、Poisson、Helmholtz 和 Schrödinger 方程：氢原子的径向方程；圆柱壁的稳态导热 $(1/\rho)(\rho T')' = 0$ 给出对数温度分布。
- 圆波导中的 Maxwell 方程、圆管流动的 Navier–Stokes 方程，其中的 $-u_\rho/\rho^2$ 等项正是向量 Laplace 算子的非逐分量部分。
- 判断一个场是否无旋或无源，例如验证点电荷的电场在 $r \gt 0$ 处散度为零。
- 检验一个候选函数是否调和，或是否满足给定的偏微分方程。
- 库内：E8 在圆盘、球等规则区域上分离变量；K7 的离散格式推导；H3 积分定理两侧的被积式；Q5 的方向场。

**接口与结果**

以下名称均为拟定。`ScalarField::gradient(c)`、`ScalarField::laplacian(c)`、`VectorField::divergence(c)`、`VectorField::curl(c)`、`VectorField::vector_laplacian(c)` 返回 `FieldOperatorResult`：`status` 为 `Evaluated` 或 `NotApplicable`（附原因）；`value` 是同一坐标系上的场；`conditions` 是继承的域条件；`simplification` 列出已应用的变换。现有 `FunctionModel` 的 `gradient`、`divergence`、`curl` 不改动，笛卡尔坐标系上的场可以与它显式互转。旋度用于非三维的场是维度错误；场与坐标系不匹配是错误；向量场不是物理分量时须先显式转换基。

**前置条件**

H1；cas/F16、cas/F32。B1、B2、B9 决定结果形式。对未给出具体表达式的场（例如一般的 $f(r, \theta, \varphi)$）应用算子需要 A11 的形式函数与导数算子，否则只支持显式表达式。一般度量路径依赖 H6。

**工程要点**

按标度因子公式实现，先保持乘积形式再求导，不提前展开；求导后在坐标卡的假设下化简，化简失败不使结果作废。向量 Laplace 算子直接按定义组合三个基本算子，以构造保证正确，再用已知的分量公式测试。内置坐标系不另写一套专用公式，统一走标度因子通式，上面的柱、球坐标公式只作测试用的独立答案。任意维的梯度、散度和 Laplace 算子使用全部标度因子之积的一般公式。嵌套算子的表达式规模成倍增长，每次求导之前检查结点预算，每个分量轮询一次取消。结果的域条件取坐标卡定义域与场自身定义域的交。结果默认保持公式给出的各项之和并做三角合并，不自动通分；通分、展开等形式转换由 B1 的具名规范形显式完成。

**验证方法**

主要的独立路径是跨坐标一致性：在曲线坐标下计算，代入正向映射换回笛卡尔坐标，与现有笛卡尔算子的结果比较。恒等式 $\mathop{\mathrm{curl}}(\mathop{\mathrm{grad}} f) = 0$ 与 $\mathop{\mathrm{div}}(\mathop{\mathrm{curl}} F) = 0$ 在随机的多项式与三角场上检验。已知调和函数（ $1/r$、 $r \cos\theta$、 $\rho^n \cos n\varphi$、 $\ln\rho$）的 Laplace 算子为零。H7 的外微分路径和 H3 的积分定理提供另外两种交叉校验。化简前后的值在随机点上用包络数值比较，防止化简引入错误。必须覆盖的反例： $\hat e_\rho$ 的向量 Laplace 算子、两种球坐标惯例、左手顺序的旋度符号、轴上的域条件、需要三角恒等式才能判零的结果。

### H3 场积分

**功能描述**

- 曲线积分：标量场沿参数曲线对弧长的积分，向量场沿曲线的功积分；曲线可分段。
- 曲面积分：标量场对面积元的积分，向量场穿过参数曲面的通量；法向由参数顺序 $r_u \times r_v$ 决定。
- 体积分：在 H1 的任一坐标系中对由累次上下限描述的区域积分，自动带上体积元。
- 变量替换：按给定的坐标变换改写积分变量，乘以 Jacobi 行列式的绝对值，并把变换的单射条件写入结果条件。
- 保守场判定与势函数：判定向量场是否闭（三维为旋度恒为零，一般维为 Jacobi 矩阵对称），结合定义域的拓扑给出是否保守的结论，保守时构造势函数。

所有积分先化为参数域上的累次单变量积分，这个约化后的被积式总是返回。求值交给 C 域的符号积分；数值求值须显式转换为求积请求，不做隐式回退。不做的内容：隐式曲线与曲面的自动参数化；由一般不等式组描述的区域（区域分解归 C2）；网格上的积分。

**示例**

```text
功积分：F = (-y, x)，单位圆 r(t) = (cos t, sin t)，t ∈ [0, 2π]
  被积式化简为 1，结果 2π

弧长：螺旋线 r(t) = (cos t, sin t, t)，t ∈ [0, 2π]
  速率 sqrt(2)，结果 2 sqrt(2) π

通量：F = (x, y, z) 穿出半径 R 的球面
  结果 4π R^3（与 div F = 3 的体积分一致）

体积分：半径 R 的球，球坐标下 ∫∫∫ r^2 sin θ dφ dθ dr = 4π R^3 / 3

变量替换：单位圆盘上 exp(-(x^2 + y^2)) 的二重积分
  极坐标下为 ∫∫ exp(-ρ^2) ρ dρ dφ = π (1 - 1/e)

保守场：F = (2xy, x^2 + 3y^2)，定义域为全平面
  闭且保守；对 x 积分得 x^2 y + g(y)，由第二个分量得 g'(y) = 3y^2
  势函数 x^2 y + y^3

非保守的闭场：F = (-y, x)/(x^2 + y^2)，定义域为去掉原点的平面
  旋度为零，但沿单位圆的环量为 2π；结论为闭而不保守，不返回整体势函数
```

**理论基础**

各类积分都由拉回到参数域来定义，积分定理把不同维数的积分联系起来：

- 曲线积分： $\int_C f \thinspace ds = \int_a^b f(r(t)) \lvert r'(t) \rvert \thinspace dt$
- 功积分： $\int_C F \cdot dr = \int_a^b F(r(t)) \cdot r'(t) \thinspace dt$
- 曲面积分： $\iint_S f \thinspace dS = \iint_D f(r(u,v)) \lvert r_u \times r_v \rvert \thinspace du \thinspace dv$
- 通量： $\iint_S F \cdot n \thinspace dS = \iint_D F(r(u,v)) \cdot (r_u \times r_v) \thinspace du \thinspace dv$
- 体积分： $\iiint_V f \thinspace dV = \iiint_D f(q) h_1 h_2 h_3 \thinspace dq_1 \thinspace dq_2 \thinspace dq_3$
- 变量替换： $\int_{T(D)} f(x) \thinspace dx = \int_D f(T(u)) \lvert \det J_T(u) \rvert \thinspace du$
- Green： $\oint_{\partial D} P \thinspace dx + Q \thinspace dy = \iint_D (\partial Q/\partial x - \partial P/\partial y) \thinspace dA$
- Stokes： $\oint_{\partial S} F \cdot dr = \iint_S (\mathop{\mathrm{curl}} F) \cdot n \thinspace dS$
- Gauss： $\iint_{\partial V} F \cdot n \thinspace dS = \iiint_V \mathop{\mathrm{div}} F \thinspace dV$

积分值不依赖保持定向的重新参数化；反转定向使向量积分变号，标量积分不变。变量替换定理要求 $T$ 连续可微、几乎处处单射且 Jacobi 行列式非零。单射是实质条件：极坐标中让方位角走两个周期会把面积算成两倍。Green、Stokes 与 Gauss 定理是广义 Stokes 定理 $\int_M d\omega = \int_{\partial M} \omega$ 的三个特例（H7）。在本功能中它们有两个用途：作为调用方显式选择的改写变换（把曲面积分换成边界上的曲线积分，或反过来），以及作为验证时两侧独立计算的依据；库不自动替调用方改写。

保守性分两层。闭是局部条件，可由求导与判零检验。闭的场是否有整体势函数取决于定义域的拓扑：Poincaré 引理保证在星形（更一般地，可缩）开集上闭即恰当；在有孔的区域上不成立，标准反例是去掉原点的平面上的涡旋场，它的局部势函数是方位角，绕原点一周增加 $2\pi$。定义域的拓扑一般无法自动判定，所以由调用方声明，否则记为"未知"；场本身带有排除点时不默认它是单连通的。势函数的构造有两种方式：逐个变量积分并匹配剩余项（上面的示例）；或在关于原点星形的定义域上用径向积分 $\varphi(x) = \int_0^1 F(tx) \cdot x \thinspace dt$。构造结果必须经求梯度回代校验。这与 E2 中恰当方程的求解是同一个问题。

约化后的单变量积分常常没有初等原函数：椭圆的周长是第二类完全椭圆积分，结果需要 A6 的函数作容器，否则保持未求值，这本身是要交付的行为。被积式中的 $\lvert r'(t) \rvert$ 往往要先经三角化简（例如 $\sqrt{\sin^2 t + \cos^2 t} = 1$）才能积分，绝对值与根号要靠参数区间上的符号信息才能去掉。参数化在个别点退化（球面的两极处面积元为零）不影响积分值，因为这些点构成零测集，但须在契约中说明。教材出处为 Marsden 与 Tromba《Vector Calculus》和 Spivak《Calculus on Manifolds》。

**实际应用**

- 力沿路径做的功、流体的环量、电场穿过闭合面的通量（由 Gauss 定律得到包围的电荷）。
- 带密度的实体的质量、质心和转动惯量：均匀实心圆柱绕轴的转动惯量是 $M R^2/2$，由柱坐标下 $\rho^2$ 的体积分得到。
- 曲面面积，例如大半径 $R$、小半径 $r$ 的环面面积为 $4\pi^2 R r$。
- 管道截面上的流量、线圈中的磁通量。
- 判断力场是否保守并求势能函数。
- 联合概率密度的变量变换（M4）使用同一个 Jacobi 因子。
- 库内：C2（累次与多重积分的求值）、E2（恰当方程与积分因子）、Q3（弧长）、M4。

**接口与结果**

以下名称均为拟定。几何对象为 `ParametricCurve`（坐标系、参数、区间、分量，可分段）、`ParametricSurface` 和 `IteratedRegion`（按积分顺序给出的上下限）。入口为 `line_integral(field, curve, c)`、`surface_integral`、`flux`、`volume_integral(field, region, c)`、`change_variables(integral, transform, c)`，返回 `FieldIntegralResult`：`integrand`（约化后的累次被积式，总是存在）、`status`（沿用现有 `IntegralResult` 的状态模式：已求值、保持未求值、发散等）、`value`、`conditions`、`orientation`。`conservative(field, topology, c)` 返回 `ConservativeResult`：`closed`（`Truth`）、`status`（`Conservative`、`ClosedTopologyUnknown`、`ClosedNotConservative`、`NotClosed`）和可选的 `potential`；`topology` 是调用方的声明（单连通、星形或未声明）。`to_quadrature_request()` 给出显式的数值转换。曲线、曲面与场不在同一坐标系是错误。

**前置条件**

H1、H2；cas/F19（积分）、cas/F32。C1、C2 是求值的硬前提；B2 与 B9 用于被积式化简；A6 提供椭圆积分结果；数值求值依赖 I2。

**工程要点**

先生成约化被积式，再在预算内尝试积分；前者代价低且可独立验证，后者失败时前者仍然有用。积分顺序按调用方给定，不自动交换。参数区间作为假设传给化简器，用于去掉绝对值和根号。分段曲线逐段求和，任何一段未求值则整体未求值并保留已得的部分。定向在结果中回显。势函数在返回前求梯度回代，判零未决时结论降为"未知"。保守性结论所依据的拓扑声明写入结果，不让库的推断冒充证明。每一层累次积分之前检查预算。

**验证方法**

积分定理两侧分别计算并比较，是本功能最主要的独立证据。其余手段：重新参数化（例如 $t \to t^2$）后结果不变；球面积、球体积、环面面积等几何量；势函数的梯度等于原场；用现有的带证书的单变量数值求积和 I2 的多重求积抽查。必须覆盖的反例：去掉原点的平面上的涡旋场；反转定向使向量曲线积分变号而标量曲线积分不变；非单射的变量替换；参数化退化点；没有初等原函数的弧长积分；闭合曲面参数化的法向朝内。

### H4 多维数组

**功能描述**

$N$ 维数组是元素同质的拥有式值：形状 $(d_1, \ldots, d_N)$， $N \ge 0$，各维长度可以为零；元素取自一个已有的标量域（有理数、代数数、函数表达式或数值包络）。零阶数组恰有一个元素。下标从 0 开始，逻辑布局为行主序。

运算包括：按完整下标取元素；切片（每个轴给半开区间或下标列表，与现有 `submatrix` 和 `select` 的规则一致）；带显式顺序的 `reshape`；轴置换（转置的推广）；外积（形状相接）；缩并（对同一数组中两个等长的轴求迹）；两个数组之间按指定轴对缩并（外积后缩并，但不生成中间的外积）；沿某一轴的拼接与堆叠；等形状数组的逐元素加、减、数乘和逐元素乘。

与矩阵的转换都是显式的：二阶数组与各矩阵类型互转；一阶数组转成列向量还是行向量由调用方指定。

数组只有形状，没有变型和坐标系，不随坐标变换而变换；带这些信息的对象是 H5 与 H6 的张量和张量场。不做的内容：隐式广播、参差数组、带标签的轴与数据表（归 M1）、稀疏数组、字符串形式的求和约定语法、张量分解。

**示例**

```text
A = [[1, 2, 3], [4, 5, 6]]，形状 (2, 3)
  A[1, 2] = 6；切片 A[0..2, 1..3] = [[2, 3], [5, 6]]

外积：u = [1, 2], v = [3, 4, 5]
  形状 (2, 3)：[[3, 4, 5], [6, 8, 10]]

缩并：T = [[1, 2], [3, 4]]，缩并轴 (0, 1)
  零阶数组，值 5

轴置换：形状 (2, 3, 4) 的数组按 (2, 0, 1) 置换
  形状 (4, 2, 3)，B[k, i, j] = A[i, j, k]

矩阵乘法作为缩并：A = [[1,2,3],[4,5,6]], B = [[1,0],[0,1],[1,1]]
  A 的轴 1 与 B 的轴 0 缩并，得 [[4, 5], [10, 11]]

形状 (2, 3) 与 (3) 相加：维度错误（不广播）
缩并长度为 2 和 3 的两个轴：维度错误
```

**理论基础**

数组是从下标集 $[0, d_1) \times \cdots \times [0, d_N)$ 到元素域的函数。各运算都可以写成下标上的规则：

- 线性位置： $\mathop{\mathrm{offset}}(i_1, \ldots, i_N) = \sum_k i_k s_k$，步长 $s_k = d_{k+1} \cdots d_N$（行主序）
- 轴置换： $B = \mathop{\mathrm{permute}}(A, p)$： $B$ 的第 $k$ 轴是 $A$ 的第 $p[k]$ 轴， $B[j_1, \ldots, j_N] = A[i]$，其中 $i_{p[k]} = j_k$
- 外积： $(A \otimes B)[i, j] = A[i] B[j]$，形状为两个形状相接
- 缩并： $C[\ldots] = \sum_m A[\ldots, m, \ldots, m, \ldots]$（两个被缩并的轴取同一个 $m$）
- 成对缩并： $C[i', j'] = \sum_m A[i', m] B[m, j']$（可同时缩并多对轴）

`reshape` 与轴置换都是下标映射，不改变元素；连续两次置换等于一次置换，复合规则是下标表的复合。任何作用在分量上的多重线性运算都可以分解为外积、轴置换和缩并三种基本运算的复合，所以这三种运算足以支撑 H5 与 H6 的全部分量计算。现有矩阵运算是其特例：矩阵乘法是外积后缩并相邻的一对轴；迹是缩并；现有的 Kronecker 积等于外积按轴 `(0, 2, 1, 3)` 置换后 `reshape` 成矩阵。

外积的元素数是两个因子元素数之积，随阶数指数增长：两个四维四阶数组的外积有 65,536 个元素。所以成对缩并必须直接在结果的下标上循环，不能先生成外积。多个数组连乘缩并时，两两缩并的先后顺序对中间结果的大小影响很大，而最优顺序的选择是组合优化难题；首批按调用方给出的顺序执行，不做自动重排。

数组与张量的区别是概念上的而不只是实现上的。张量是多重线性映射，其分量在坐标变换下按变型规定的方式变换；一个分量表是否代表张量取决于它的来源。Christoffel 符号有三个下标，却不是张量的分量，因为它的变换律多出一个非齐次项；同一个二阶分量表，作为双线性型和作为线性映射在换基时的变换方式也不同。把两者放进同一类型，会让"两个数组形状是否相同"这样的形状问题与"两个张量能否相加"这样的几何问题混在一起。数组编程的思想源自 Iverson 1962 的 APL，当代的参照是 NumPy（Harris 等 2020）；张量作为多路数组的术语见 Kolda 与 Bader 2009 的综述。

**实际应用**

- 存放 Christoffel 符号（三阶）与 Riemann 张量的分量（四阶，四维时 256 个元素）。
- 多变量 Taylor 展开的高阶系数：二阶是 Hesse 矩阵，三阶导数是三阶数组（C4）。
- 弹性力学的四阶刚度张量 $C_{ijkl}$ 与应力、应变的双重缩并；三阶的 Levi-Civita 符号。
- 时间、通道、试次三个维度的同质测量数据；二维、三维查找表配合 I1 的插值。
- 矩阵序列的批量存放，例如一组时刻上的状态转移矩阵。
- 库内：H5 的分量求值、H6 的全部输出、K7 的网格函数、I6 的多维变换。

**接口与结果**

以下名称均为拟定。类型为 `NdArray`，带 `ArrayDomain` 标记，沿用 `AlgebraicDomain`、`SparseDomain` 的显式域模式。构造为 `from_flat(shape, entries, order, c)`、`zeros`、`from_matrix`；访问器为 `shape`、`rank`、`len`、`get(indices)`（越界返回空，与现有矩阵一致）。运算为 `slice`、`reshape(shape, order, c)`、`permute_axes`、`outer`、`contract(axis_a, axis_b, c)`、`contract_with(other, axis_pairs, c)`、`concatenate(axis)`、`stack`、`add`、`subtract`、`scale`、`hadamard`、`to_matrix`、`to_column_vector`、`to_row_vector`。限额为拟定的 `max_array_rank`、`max_array_elements` 与字节上限，对应 X5 的独立上限。形状不符是 `DimensionMismatch`；轴号越界或重复、形状乘积溢出是非法输入错误；超限是资源错误。对应新的 `Value::Array` 与一组 `Operation` 变体。

**前置条件**

X5 是硬前提（数组作为拥有式值、限额与计费）。cas/F22（环境值与成员提取）、cas/F24（`reshape` 与 Kronecker 积的语义对齐）、cas/F25（各系数域）。

**工程要点**

所有运算在分配之前先由形状算出结果的形状与元素数并对照限额，乘积用受检算术，含零长度的维也要检查，这与现有矩阵的做法一致。值不可变，切片复制元素，代价可预测。文本语法用嵌套列表，由矩形性推断形状，参差输入是语法错误；空形状需要专门的显示形式以保证往返，如同现有矩阵的 `zeros(m, n)`。元素为函数表达式时，缩并的求和按结点数计费。一阶数组不等同于列向量，转换方向必须写明。轴置换的方向约定（结果的第 $k$ 轴取自原数组的哪一轴）写入契约，这是与 NumPy 对照时最容易混淆的地方。不同系数域的数组运算前先做显式的受检提升。

**验证方法**

独立答案由 Python 标准库的 `Fraction` 加显式的多重循环生成，沿用现有矩阵夹具的做法；NumPy 的 `reshape`、`transpose`、`tensordot` 作形状与下标语义的对照。性质：置换与逆置换复合为恒等；`reshape` 往返；相邻轴缩并等于现有矩阵乘法；外积加置换与 `reshape` 等于现有 Kronecker 积；缩并等于迹；外积的结合律与双线性；缩并与置换的交换关系。必须覆盖的反例：长度不等的轴缩并、置换中有重复轴、轴号越界、形状乘积溢出、零长度的维、零阶数组、元素数超限的外积。

### H5 张量代数

**功能描述**

张量表达式由带抽象指标的张量头相乘、相加而成，系数是标量函数表达式。使用前先声明：指标类型（名称、维数、关联的度量，可无度量）；张量头（名称、各槽位的指标类型、槽位对称性）。槽位对称性可以是全对称、全反对称、Riemann 型，或由带符号的置换生成元给出的任意置换群。

求和约定：一个指标名在一项中至多出现两次；出现两次时必须一上一下，构成求和的哑指标；各项的自由指标必须相同。运算包括：缩并；用度量升降指标（ $g^{ab} g_{bc} = \delta^a_c$， $\delta^a_a$ 等于维数）；对称化与反对称化；代入；单项式的规范化；合并同类项；基于规范化的相等判定；给定坐标系与分量数组（H4）后的分量求值。

规范化同时处理四种等价：哑指标改名、缩并指标对的上下交换（有对称度量时）、各张量的槽位对称性、相同张量因子的交换。规范化能识别恒为零的单项式。

首批不覆盖多项对称性：Riemann 张量的循环恒等式（第一 Bianchi 恒等式）、微分 Bianchi 恒等式和依赖维数的恒等式不参与规范化。不做的内容还有：旋量指标与 $\gamma$ 矩阵代数、反交换分量、协变导数的对易规则、Levi-Civita 符号乘积到 $\delta$ 的自动约化（可由 B10 的用户规则给出）。

**示例**

```text
A^a_a - A^b_b  →  0（哑指标改名）

g^{ab} g_{bc} V^c  →  V^a；四维指标类型上 δ^a_a  →  4

S^{ab} F_{ab}，S 对称，F 反对称  →  0

R_{abcd} + R_{bacd}  →  0；R_{abcd} - R_{cdab}  →  0（Riemann 型槽位对称性）

R_{abcd} + R_{acdb} + R_{adbc}（循环恒等式）
  三项各自规范化后仍是三个不同的单项式，结果不化为 0
  状态 CanonicalModuloMultiTerm；与 0 的相等判定返回未知

A^a B^a C_a（指标出现三次）：非法输入
V^a + W_a（自由指标位置不同）：非法输入
A^a B^a（同为上指标）：非法输入，不隐含度量缩并
```

**理论基础**

指标名是绑定变量： $A^a_a$ 与 $A^b_b$ 是同一个对象，抽象指标记号把指标看作槽位的标签而不是分量的编号。因此两个表达式是否相等不能靠结构比较，需要规范形。

规范化的难点在于几种等价关系相互纠缠。以 $S^{ab} F_{ab}$ 为例（ $S$ 对称， $F$ 反对称）：交换哑指标名得 $S^{ba} F_{ba}$，再用两个张量各自的对称性得 $-S^{ab} F_{ab}$，表达式等于自身的相反数，所以为零；单独使用任何一种等价都看不出这一点。逐条试用重写规则既不保证终止，也不保证找到最小形式。

Butler–Portugal 方法把问题转化为置换群问题。含 $n$ 个指标槽位的单项式在选定指标的标准排列后对应一个置换 $g$，另加两个点记录符号。全部槽位对称性（包括相同张量因子的交换）生成群 $S$：Riemann 张量的槽位对称群有 8 个元素。哑指标的改名和每对内的上下交换生成群 $D$： $m$ 对哑指标且度量对称时 $D$ 有 $2^m \cdot m!$ 个元素。与 $g$ 等价的全部构型恰好是双陪集 $S g D$（左右取决于约定）。规范形就是双陪集中在固定顺序下最小的元素；如果 $g$ 与 $-g$ 落在同一个双陪集里，单项式为零。

直接枚举双陪集的代价是 $S$ 与 $D$ 的阶的乘积，很快变得不可行。算法由 Butler 1984 求双陪集规范代表元的方法改造而来，关键是群的"基与强生成集"表示：基是一组点，只有恒等置换同时固定它们；强生成集含有稳定子链每一层的生成元，由 Schreier–Sims 算法得到。有了它，每一层的轨道可以在多项式时间内算出，算法于是逐个槽位决定"这个位置能放入的最小指标是哪个"，而不必列出整个群。 $S$ 的强生成集按上述通用算法计算； $D$ 的结构特殊，其强生成集可直接写出，并能随指标的逐个确定廉价地更换基。每确定一个槽位，算法保留一组仍可能达到最小值的候选构型并把两个群收缩到相应的稳定子（Portugal 1999；Manssur、Portugal 与 Svaiter 2002）。自由指标是 $D$ 的不动点，按约定的顺序排列。工程实现的参照是 xAct 的 xPerm（Martín-García 2008）与 Cadabra（Peeters 2007）；置换群算法的背景见 Holt、Eick 与 O'Brien《Handbook of Computational Group Theory》。

常见的物理表达式上算法是多项式时间的，但最坏情形是指数复杂度：高度对称的构型（多个相同的全对称张量完全缩并）会使候选集急剧膨胀，所以搜索必须计费。各单项式规范化之后，规范形相同的项合并，系数相加并交给标量域判零。

多项对称性是把若干个不同的单项式联系起来的线性关系，例如 $R_{abcd} + R_{acdb} + R_{adbc} = 0$。它不能表示成作用在单个单项式槽位上的置换群，因而不在上述框架之内。处理它需要另一类方法：Young 投影算子（Cadabra 的做法，对 $k$ 个指标可产生多达 $k!$ 项），或把 Riemann 单项式约化到一组基（Fulling、King、Wybourne 与 Cummins 1992）。两者代价都高，首批声明不覆盖。后果是：规范形只是模去单项对称性的规范形，"规范形相同"可以推出相等，"规范形不同"只在所涉张量都没有多项对称性时才能推出不等，否则为未知。

**实际应用**

- 广义相对论与场论的推导：化简 Riemann、Ricci 张量的缩并乘积，核对一个指标恒等式的两边是否相等。
- 连续介质力学的指标运算，例如应力与应变的双重缩并、各向同性张量的构造。
- 电磁学中 $F_{\mu\nu} F^{\mu\nu}$ 一类不变量的展开。
- 学生核对指标运算的每一步：哪些指标是哑指标，升降之后表达式是否仍然合法。
- 库内：H6 在代入分量之前的符号整理；H7（微分形式是全反对称协变张量）；B10（带指标模式的用户规则）；P1（带上下标对象的排版输出）。

**接口与结果**

以下名称均为拟定。`IndexType`（名称、维数、可选度量）、`TensorIndex`（名称、类型、上下位置）、`TensorHead`（名称、槽位、`SlotSymmetry`）、`TensorExpression`。`SlotSymmetry::{None, Symmetric, Antisymmetric, Riemann, Generators}`，后者携带带符号的置换生成元。方法有 `free_indices`、`contract_metric(c)`、`raise`、`lower`、`symmetrize`、`antisymmetrize`、`substitute`、`canonicalize(c) -> Result<TensorCanonicalResult>`（规范表达式加 `status`：`Canonical` 或 `CanonicalModuloMultiTerm`）、`equals(other, c) -> Result<Truth>` 和 `to_components(system, bindings, index_order, c) -> Result<NdArray>`，其中 `bindings` 把张量头映射到分量数组，`index_order` 指定自由指标对应的轴。指标结构不合法（三次出现、自由指标不一致、不同类型的指标缩并、无度量时同位置缩并）是非法输入错误；规范化搜索超出预算是资源错误。

**前置条件**

cas/F16（标量系数）、cas/F22。H4 与 X5 提供分量数组；H1 提供坐标系。完整的规范化需要置换群的基与强生成集，由 F8 提供。标量系数的化简与判零来自 B 域；带指标的模式匹配依赖 X4 与 B10。

**工程要点**

建议顺序：指标结构校验与哑指标的规范命名；度量与 $\delta$ 的缩并；因子排序加全对称、全反对称槽位的直接排序（覆盖大部分日常表达式）；基于强生成集的完整双陪集规范化；分量求值。符号用扩充两个点的置换跟踪。相同张量因子可交换带来的额外对称性必须并入 $S$。哑指标的规范名按指标类型统一生成，与输入所用的名字无关，这样规范化后的结构相等才有意义。没有度量的指标类型不允许对内上下交换， $D$ 相应缩小。搜索树的每个结点计费；超出预算报资源错误而不是返回未规范化的结果。分量求值按指标顺序把缩并交给 H4，不生成中间外积。常见的广义相对论单项式（二十个指标以内）应在预算内完成，具体界限以实测为准。

**验证方法**

独立答案：指标数较少时（约八个以内），枚举 $S$ 与 $D$ 的全部元素作用后的构型并取最小者，与算法结果比较。数值性质测试：按声明的对称性生成随机分量数组和随机对称度量，把原表达式与规范化结果都求成数值，两者必须相等，规范化为零的表达式必须求得零。不变性：对输入随机改名哑指标、重排因子、施加槽位对称性后，规范化结果逐字相同。参考对照为 xAct 的 `ToCanonical`、Cadabra 的 `canonicalise` 和 SymPy 的 `canon_bp`，对照前记录指标排序约定的差异。必须覆盖的反例：循环恒等式不被化零、对称与反对称缩并为零、不同类型的指标、无度量的指标类型、依赖维数的恒等式不被应用、触发预算上限的高对称构型。

### H6 微分几何

**功能描述**

输入是一个坐标系上的度量：对称、非退化的函数矩阵，号差不限（Riemann 或 Lorentz 型）。输出均为该坐标系下的分量数组（H4）或张量场：逆度量与行列式；第一类、第二类 Christoffel 符号；标量、向量、余向量和一般张量场的协变导数；Riemann 曲率张量（混合型与全协变型）、Ricci 张量、标量曲率，二维时另给 Gauss 曲率；测地线方程（二阶常微分方程组，可显式转换为符号或数值求解的输入）；标量场、向量场、余向量场和一般张量场沿向量场的 Lie 导数（不需要度量），以及由此得到的 Killing 条件判定。

联络限于 Levi-Civita 联络（无挠、与度量相容）。不做的内容：带挠率或非度量相容的联络、标架与自旋联络、Killing 方程的求解、Petrov 分类；Einstein 张量与 Weyl 张量不作为具名输出，可由上述结果用数组运算组合。

**示例**

```text
半径 a 的二维球面，坐标 (θ, φ)，度量 diag(a^2, a^2 sin^2 θ)
  非零 Christoffel 符号：Γ^θ_{φφ} = -sin θ cos θ，Γ^φ_{θφ} = Γ^φ_{φθ} = cot θ
  R^θ_{φθφ} = sin^2 θ，R_{θφθφ} = a^2 sin^2 θ
  Ricci 张量 diag(1, sin^2 θ)，即度量的 1/a^2 倍
  标量曲率 2/a^2；Gauss 曲率 1/a^2
  测地线方程：θ'' - sin θ cos θ (φ')^2 = 0，φ'' + 2 cot θ θ' φ' = 0
  域条件 sin θ ≠ 0

平面极坐标 (r, φ)，度量 diag(1, r^2)
  Γ^r_{φφ} = -r，Γ^φ_{rφ} = 1/r；Riemann 张量恒为零

上半平面 (x, y)，度量 diag(1/y^2, 1/y^2)
  标量曲率 -2

Lie 导数：平面上 X = (0, x)，Y = (1, 0)，L_X Y = [X, Y] = (0, -1)
球面上 X = ∂_φ：L_X g = 0，是 Killing 向量场

度量 diag(1, 0)：行列式恒为零，退化度量，非法输入
```

**理论基础**

本文采用如下定义与符号约定，与 Misner、Thorne 与 Wheeler《Gravitation》和 Carroll 的教材一致：

- 第一类 Christoffel 符号： $\Gamma_{kij} = (1/2)(\partial_i g_{jk} + \partial_j g_{ik} - \partial_k g_{ij})$
- 第二类 Christoffel 符号： $\Gamma^k_{ij} = g^{kl} \Gamma_{lij}$
- 缩并恒等式： $\Gamma^i_{ik} = \partial_k \ln \sqrt{\lvert \det g \rvert}$
- 协变导数： $\nabla_i V^k = \partial_i V^k + \Gamma^k_{ij} V^j$， $\nabla_i \omega_j = \partial_i \omega_j - \Gamma^k_{ij} \omega_k$， $\nabla_k T^i_j = \partial_k T^i_j + \Gamma^i_{kl} T^l_j - \Gamma^l_{kj} T^i_l$
- Riemann 张量： $R^\rho_{\sigma\mu\nu} = \partial_\mu \Gamma^\rho_{\nu\sigma} - \partial_\nu \Gamma^\rho_{\mu\sigma} + \Gamma^\rho_{\mu\lambda} \Gamma^\lambda_{\nu\sigma} - \Gamma^\rho_{\nu\lambda} \Gamma^\lambda_{\mu\sigma}$
- 全协变形式： $R_{\rho\sigma\mu\nu} = g_{\rho\lambda} R^\lambda_{\sigma\mu\nu}$
- Ricci 张量： $R_{\sigma\nu} = R^\rho_{\sigma\rho\nu}$
- 标量曲率： $R = g^{\sigma\nu} R_{\sigma\nu}$；二维时 $R = 2K$， $K = R_{1212}/\det g$
- 测地线方程： $d^2 x^k/d\tau^2 + \Gamma^k_{ij} (dx^i/d\tau)(dx^j/d\tau) = 0$

Lie 导数：

```math
\begin{aligned}
(L_X Y)^i &= X^j \partial_j Y^i - Y^j \partial_j X^i \\
(L_X \omega)_i &= X^j \partial_j \omega_i + \omega_j \partial_i X^j \\
(L_X g)_{ij} &= X^k \partial_k g_{ij} + g_{kj} \partial_i X^k + g_{ik} \partial_j X^k
\end{aligned}
```

在这组约定下球面的标量曲率为正。其他文献对 Riemann 张量的整体符号、Ricci 张量缩并哪一对指标有不同选择，同一个度量会得到相差一个符号的结果；《Gravitation》的卷首列有各教材约定的对照表。所用约定因此是结果的显式字段。

Riemann 几何基本定理保证：给定非退化度量，存在唯一的无挠且与度量相容的联络，其系数就是上面的 Christoffel 符号，对两个下指标对称。Christoffel 符号在坐标变换下多出一个非齐次项，不是张量，所以以数组而不是张量场的类型返回。一般张量的协变导数对每个上指标加一项 $\Gamma$、对每个下指标减一项 $\Gamma$；缩并恒等式使散度可以写成 $(1/\sqrt{\lvert g \rvert}) \partial_i (\sqrt{\lvert g \rvert} V^i)$，这就是 H2 一般度量路径的来源。

Riemann 张量度量协变导数的不可交换性： $[\nabla_\mu, \nabla_\nu] V^\rho = R^\rho_{\sigma\mu\nu} V^\sigma$。它的全协变形式对前一对、后一对指标各自反对称，两对之间对称，并满足循环恒等式，独立分量数为 $n^2 (n^2 - 1)/12$（二维 1 个，三维 6 个，四维 20 个）；实现只计算独立分量，其余由对称性填充。二维时唯一的独立分量决定 Gauss 曲率，它只依赖度量而不依赖曲面如何嵌入空间。

测地线方程是泛函 $\int g_{ij} (dx^i/d\tau)(dx^j/d\tau) \thinspace d\tau$ 的 Euler–Lagrange 方程，这给出一条不经过 Christoffel 符号的独立推导。度量不依赖某个坐标时，相应的共轭动量守恒：球面上 $\sin^2\theta \cdot \varphi'$ 沿测地线不变。Lie 导数只依赖微分结构； $L_X g = 0$（等价于 $\nabla_i X_j + \nabla_j X_i = 0$）是 $X$ 生成等距变换的条件，每个 Killing 向量场给出测地线的一个守恒量。

计算量本身不大： $n^2 (n + 1)/2$ 个独立的 Christoffel 符号，各是至多 $3n$ 项之和。困难在表达式膨胀：非对角度量的逆是度量分量的有理式，求导和相乘之后规模迅速增长，必须在每个阶段之后化简。对角度量在四维以内是常规规模；一般的四维非对角度量（Kerr 度量是典型的压力测试）的可行性以实测为准。几何背景见 Wald《General Relativity》、do Carmo《Riemannian Geometry》与 Lee《Introduction to Riemannian Manifolds》。

**实际应用**

- 广义相对论课程：由 Schwarzschild 或 Friedmann–Robertson–Walker 度量推导 Christoffel 符号、曲率和场方程的左端。
- 测地线：球面上的大圆航线；把测地线方程交给数值初值求解器计算行星轨道进动和光线偏折。
- 曲面论：由第一基本形式计算环面、抛物面的 Gauss 曲率。
- 机器人与多体动力学：以质量矩阵为度量，运动方程中的 Coriolis 与离心项就是第一类 Christoffel 符号与速度的缩并。
- Killing 向量场的判定给出守恒量，例如轴对称度量下的角动量。
- 库内：H2 在非正交坐标系下的散度与 Laplace–Beltrami 算子；E 域与 K 域的测地线方程组；H7 的 Hodge 星所需的度量对象。

**接口与结果**

以下名称均为拟定。`Metric::new(system, components, c)` 校验对称性（判零）与非退化性，访问器为 `inverse`、`determinant`、`signature`（可判定时）；`Metric::from_coordinates(system, c)` 取 H1 坐标系的诱导度量。方法有 `christoffel(kind, c) -> Result<NdArray>`，其中第二类的下标顺序固定为（上指标，下指标一，下指标二）；`covariant_derivative(field, c)`；`riemann(form, c)`；`ricci(c)`；`scalar_curvature(c)`；`gaussian_curvature(c)`（仅二维）；`geodesic_equations(parameter, c) -> Result<GeodesicSystem>`，后者可经 `to_first_order_model()` 转成现有的 `FunctionModel`；`lie_derivative(vector_field, field, c)`；`is_killing(vector_field, c) -> Result<Truth>`。`TensorField` 含坐标系、分量数组和各指标的变型。每个结果携带 `CurvatureConvention`、域条件（坐标卡的定义域与行列式非零）和化简状态。可证不对称或可证退化的度量是非法输入错误；无法判定时把条件写入结果。

**前置条件**

H1、H4（及 X5）；cas/F16、cas/F25、cas/F32。非对角符号度量的逆与行列式依赖 G1 的无分式消元；现有函数矩阵只有行列式，没有求逆（`docs/features/linear-algebra/matrix-domains.md`）。B1、B2、B9 用于各阶段的化简。含未指定函数的度量（如 $a(t)$、 $f(r)$）需要 A11 的形式函数。把测地线方程交给求解器依赖 cas/F37 的数值初值接口或 E 域。H5 是可选的符号前端。

**工程要点**

建议顺序：度量对象与逆；Christoffel 符号；协变导数；Riemann、Ricci 与标量曲率；测地线方程；Lie 导数不依赖度量，可以提前交付。对角度量走快速路径：逆是逐元素倒数，大部分 Christoffel 符号为零。度量的偏导数只算一次并缓存。每个阶段之后化简，并只计算独立分量。数组没有变型信息，下标顺序与指标的上下位置必须在契约和结果元数据中固定。坐标奇点（球面的两极）与曲率奇点不自动区分，统一作为域条件保留。Lorentz 号差下行列式为负， $\sqrt{\lvert \det g \rvert}$ 的化简需要符号信息。计算之前按分量数乘以预估的表达式规模检查预算，每个分量轮询一次取消。

**验证方法**

已知度量是主要的独立答案：欧氏空间在 H1 任一曲线坐标下的 Riemann 张量恒为零，这同时检验整条流程和化简器；球面标量曲率 $2/a^2$；上半平面 $-2$；Schwarzschild 度量的 Ricci 张量为零，Kretschmann 标量为 $48 M^2/r^6$（几何单位）。恒等式： $\nabla g = 0$；Christoffel 符号对下指标对称；缩并恒等式；Riemann 张量的三种对称性与循环恒等式（在随机度量上数值抽查）；缩并的 Bianchi 恒等式； $L_X Y = -L_Y X$。测地线方程与由 Euler–Lagrange 方程（C7 的变分导数）导出的结果比较，守恒量沿数值测地线保持不变。参考对照为 SymPy 的 `sympy.diffgeom`、xAct 的 xCoba 与 Maxima 的 `ctensor`；对照前先核对 Riemann 张量的符号约定与下标顺序。必须覆盖的反例：约定不同导致的符号差、退化度量、Lorentz 号差下的行列式符号、坐标奇点处的域条件。

### H7 微分形式

**功能描述**

$n$ 维坐标系上的 $k$ 次微分形式表示为基本形式 $dx^{i_1} \wedge \cdots \wedge dx^{i_k}$（下标严格递增）的线性组合，系数是函数表达式；只保存非零系数。零次形式是标量场。提供四种运算及基本算术：

- 外积 $\alpha \wedge \beta$：次数相加，满足分次交换律 $\alpha \wedge \beta = (-1)^{pq} \beta \wedge \alpha$。
- 外微分 $d$：次数加一，满足 $d(d\omega) = 0$ 与分次 Leibniz 律。
- Hodge 星 $\star$：把 $k$ 次形式变为 $n - k$ 次形式，需要度量与定向。
- 拉回 $\varphi^\ast$：沿光滑映射把目标空间的形式变为源空间的形式。

另有闭性判定（ $d\omega$ 是否恒为零，三值）和与向量场的显式互转（协变分量即一次形式的系数）。次数超过维数的形式是零，不是错误。不做的内容：内积（与向量场的缩并）、余微分与 Laplace–de Rham 算子的具名入口（后两者可由 $\star$ 与 $d$ 组合）、恰当形式的原形式构造（一次形式的情形见 H3）、上同调计算、向量值与 Lie 代数值形式。

**示例**

- 外积： $(x \thinspace dx + y \thinspace dy) \wedge (dx + dy) = (x - y) \thinspace dx \wedge dy$
- 外微分： $d(x y \thinspace dx + x^2 \thinspace dy) = x \thinspace dx \wedge dy$； $d(d(x^2 y)) = 0$
- Hodge 星（欧氏 $\mathbb{R}^3$，右手系）： $\star dx = dy \wedge dz$， $\star(dx \wedge dy) = dz$， $\star 1 = dx \wedge dy \wedge dz$
- Hodge 星（欧氏 $\mathbb{R}^2$）： $\star dx = dy$， $\star dy = -dx$，故一次形式上 $\star\star = -1$
- Hodge 星（平面极坐标）： $\star dr = r \thinspace d\theta$， $\star d\theta = -(1/r) \thinspace dr$
- 拉回： $\varphi(r, \theta) = (r \cos\theta, r \sin\theta)$ 时， $\varphi^\ast(dx \wedge dy) = r \thinspace dr \wedge d\theta$； $\varphi^\ast(x \thinspace dy - y \thinspace dx) = r^2 \thinspace d\theta$
- $dx \wedge dy \wedge dx = 0$（重复因子）；二维坐标系上的三次形式为 0
- 未给度量时请求 Hodge 星：错误
- 不同坐标系上的两个形式作外积：错误，须先拉回

**理论基础**

$n$ 维空间上的 $k$ 次形式在每点构成 $\binom{n}{k}$ 维的空间，递增多重指标的基本形式是它的一组基，由此得到规范表示。外微分由四条性质唯一确定：线性；对函数就是全微分； $d \circ d = 0$；分次 Leibniz 律 $d(\alpha \wedge \beta) = d\alpha \wedge \beta + (-1)^p \alpha \wedge d\beta$。拉回与外积、外微分都可交换： $\varphi^\ast(\alpha \wedge \beta) = \varphi^\ast\alpha \wedge \varphi^\ast\beta$， $\varphi^\ast(d\omega) = d(\varphi^\ast\omega)$；后一条说明外微分不依赖坐标，也是性质测试的主要依据。各运算在分量上的规则是组合性的：

- 基本形式的外积： $dx^I \wedge dx^J = 0$（ $I$、 $J$ 有公共下标）；否则等于 $\mathop{\mathrm{sgn}}(\sigma) \thinspace dx^K$， $K$ 是 $I \cup J$ 的递增排列， $\sigma$ 是把 $(I, J)$ 排成 $K$ 的置换
- 外微分： $d(f \thinspace dx^I) = \sum_j (\partial f/\partial x^j) \thinspace dx^j \wedge dx^I$
- 拉回： $\varphi^\ast(f \thinspace dy^J) = (f \circ \varphi) \sum_I \det(\partial y^J/\partial x^I) \thinspace dx^I$， $I$ 取遍与 $J$ 等长的递增下标组
- Hodge 星：正交坐标、Riemann 度量、 $q$ 的次序为正定向时， $\star dq^I = \mathop{\mathrm{sgn}}(I, I') (\prod_{j \in I'} h_j / \prod_{i \in I} h_i) \thinspace dq^{I'}$， $I'$ 是 $I$ 的补集

外积的符号是排序置换的奇偶性，由逆序数算出。 $k$ 次形式的拉回系数是 Jacobi 矩阵的 $k$ 阶子式（Cauchy–Binet 公式），应直接用行列式计算，而不是把 $k$ 个一次形式的乘积逐项展开。一般度量的 Hodge 星需要用逆度量升指标后与 Levi-Civita 符号缩并，并乘以 $\sqrt{\lvert \det g \rvert}$。

Hodge 星的定义依赖度量和定向。本文约定： $\alpha \wedge \star\beta = \langle \alpha, \beta \rangle \thinspace \mathrm{vol}$，其中 $\mathrm{vol} = \sqrt{\lvert \det g \rvert} \thinspace dx^1 \wedge \cdots \wedge dx^n$ 按坐标顺序定向， $\langle \alpha, \beta \rangle$ 是度量在 $k$ 次形式上诱导的内积。由此得 $\star\star\omega = (-1)^{k(n-k)} s \omega$， $s$ 是 $\det g$ 的符号（Riemann 度量为正，Lorentz 度量为负）。Lorentz 号差下各文献的符号约定不一，所用定义须回显。

广义 Stokes 定理 $\int_M d\omega = \int_{\partial M} \omega$ 把 Green、Stokes（旋度）与 Gauss（散度）定理统一为一个陈述。三维欧氏空间中，把向量场 $F$ 对应到一次形式 $F^\flat$，则梯度对应 $df$，旋度对应 $\star d(F^\flat)$，散度是 $\star d \star (F^\flat)$； $d \circ d = 0$ 同时给出"梯度无旋"与"旋度无源"。在正交曲线坐标下这直接导出 H2 的公式，以散度为例（ $F_i$ 为物理分量）：

```math
\begin{aligned}
F^\flat &= h_1 F_1 \thinspace dq^1 + h_2 F_2 \thinspace dq^2 + h_3 F_3 \thinspace dq^3 \\
\star F^\flat &= F_1 h_2 h_3 \thinspace dq^2 \wedge dq^3 + F_2 h_3 h_1 \thinspace dq^3 \wedge dq^1 + F_3 h_1 h_2 \thinspace dq^1 \wedge dq^2 \\
d(\star F^\flat) &= \left[ \frac{\partial (h_2 h_3 F_1)}{\partial q^1} + \frac{\partial (h_3 h_1 F_2)}{\partial q^2} + \frac{\partial (h_1 h_2 F_3)}{\partial q^3} \right] dq^1 \wedge dq^2 \wedge dq^3
\end{aligned}
```

$\star d(\star F^\flat)$ 等于上式方括号除以 $h_1 h_2 h_3$，即 $\mathop{\mathrm{div}} F$。

$d\omega = 0$ 的形式称为闭的，能写成 $\omega = d\eta$ 的形式称为恰当的。 $d \circ d = 0$ 说明恰当必闭；反过来只在可缩的区域上成立（Poincaré 引理），去掉原点的平面上 $(x \thinspace dy - y \thinspace dx)/(x^2 + y^2)$ 闭而不恰当。所以闭性判定回答的是局部问题，整体的恰当性还取决于定义域的拓扑，这与 H3 中保守场的两层判定是同一件事。

形式在参数区域上的积分定义为拉回后的普通积分，H3 的各类场积分都是它的特例；拉回体积形式自动产生带符号的 Jacobi 行列式。经典出处为 Spivak《Calculus on Manifolds》、Flanders《Differential Forms with Applications to the Physical Sciences》、Bott 与 Tu《Differential Forms in Algebraic Topology》和 Frankel《The Geometry of Physics》。

**实际应用**

- 统一并核对向量微积分恒等式；在任意正交坐标下重新推导梯度、旋度和散度。
- 电磁学：把场强写成二次形式 $F$ 后，齐次 Maxwell 方程就是 $dF = 0$，由势 $A$ 给出的 $F = dA$ 自动满足它。
- 热力学：由 $d(dU) = 0$ 和 $dU = T \thinspace dS - P \thinspace dV$ 得 $dT \wedge dS = dP \wedge dV$，Maxwell 关系由此读出。
- Hamilton 力学：辛形式 $dq \wedge dp$，正则变换的判据是拉回保持辛形式。
- 通量与散度： $F = (x, y, z)$ 对应的通量形式 $x \thinspace dy \wedge dz + y \thinspace dz \wedge dx + z \thinspace dx \wedge dy$ 的外微分是 $3 \thinspace dx \wedge dy \wedge dz$，与散度为 3 一致。
- 多重积分的变量替换：拉回体积形式直接给出 Jacobi 因子及其符号。
- 库内：H2（独立校验路径）、H3（积分的拉回定义）、E2（恰当方程与积分因子即一次形式的闭性）、C2。

**接口与结果**

以下名称均为拟定。`DifferentialForm` 含坐标系、次数和从递增多重指标到系数的有序映射。构造为 `zero(system, degree)`、`from_scalar(field)`、`basis(system, indices, c)`、`from_components`；方法为 `degree`、`add`、`scale`、`wedge(other, c)`、`exterior_derivative(c)`、`hodge_star(metric, c)`、`pullback(map, c)`（`map` 是 H1 的坐标变换或以 `FunctionModel` 给出的光滑映射）、`is_closed(c) -> Result<Truth>`、`equals(other, c) -> Result<Truth>`、`to_vector_field(metric, basis, c)`，以及 `VectorField::to_one_form`。Hodge 星的结果回显所用的定义与定向。坐标系不一致、多重指标越界、缺少度量是错误；次数超过维数得到零形式，是正常结果。与 H5 的全反对称张量互转时，分量的归一化约定（ $\omega = (1/k!) \thinspace \omega_{i_1 \ldots i_k} \thinspace dx^{i_1} \wedge \cdots \wedge dx^{i_k}$）作为显式参数。

**前置条件**

H1；cas/F16、cas/F25（函数矩阵行列式，用于拉回的子式）、cas/F32（映射与 Jacobi 矩阵）。Hodge 星依赖 H6 的度量对象，正交坐标系的情形只需要 H1 的标度因子。系数的化简与闭性的判零来自 B 域。分量映射作为值依赖 X5。

**工程要点**

建议顺序：规范表示、外积与外微分（不需要度量）；拉回；正交坐标系的 Hodge 星；一般度量的 Hodge 星。规范表示用按多重指标排序的映射，零形式也保留次数。沿从 $m$ 维到 $n$ 维的映射拉回 $k$ 次形式，结果是 $m$ 维上的 $k$ 次形式， $k \gt m$ 时为零。符号一律由逆序数计算。只丢弃可证为零的系数，判零未决的系数保留。拉回用子式实现。坐标顺序为左手系时 Hodge 星变号，定向取自 H1。Lorentz 度量下 $\sqrt{\lvert \det g \rvert}$ 中的绝对值需要假设才能化简。向量场与一次形式互转时要写明向量分量的基：物理分量要乘以标度因子才是一次形式的系数。分量数在 $k$ 接近 $n/2$ 时最大，外积要处理两个分量集的全部配对，这两处在运算之前按规模检查预算。

**验证方法**

性质测试是主体：随机形式上 $d(d\omega) = 0$；外积的分次交换律与结合律；Leibniz 律；拉回与外积、外微分可交换； $\star\star$ 的符号公式。跨实现对照： $\star d$ 与 $\star d \star$ 在柱、球坐标下的结果与 H2 的旋度、散度一致；体积形式的拉回等于现有 Jacobi 矩阵的行列式；Stokes 定理两侧经 H3 分别积分。已知结果： $d(x \thinspace dy - y \thinspace dx) = 2 \thinspace dx \wedge dy$，沿极坐标映射拉回得 $2r \thinspace dr \wedge d\theta$。参考对照为 SymPy 的 `sympy.diffgeom`、Cadabra 与 SageManifolds。必须覆盖的反例：两个奇次形式外积的符号；二维中 $\star\star = -1$；左手坐标顺序；重复的微分因子；去掉原点的平面上闭而不恰当的形式 $(x \thinspace dy - y \thinspace dx)/(x^2 + y^2)$；物理分量与协变分量混用。

## 域内依赖与建议顺序

- H1 是 H2、H3、H6、H7 的共同基础；H4 依赖 X5，与 H1 相互独立。
- H2 依赖 H1，其一般度量路径依赖 H6。
- H3 依赖 H1、H2 和 C 域的积分；保守场的闭性判定只需要 H2。
- H6 依赖 H1、H4 和 G1（非对角度量求逆）；Lie 导数不依赖度量。
- H7 的外积、外微分与拉回只依赖 H1；Hodge 星在正交坐标系下依赖 H1，一般情形依赖 H6。
- H5 依赖 H4（分量求值）和 F8（规范化）；它是 H6 的可选前端，不是其前提。

按依赖给出的建议顺序：H1 与 H4；H2；H7 的外积、外微分与拉回；H3；H6；H7 的 Hodge 星；H5。B 域的三角化简与范围推理应先于 H2 的结果形式承诺；X5 先于 H4；A1 先于 H1 的逆映射，A11 先于对未指定函数的场求导。

## 未纳入本域的内容

- 一般偏微分方程的符号求解和专门的物理模块：全集文档已排除，本域只提供建立方程所需的算子。
- 奇异点处的分布贡献，例如 $1/r$ 的 Laplace 算子中的 $\delta$ 项。
- 向量场的对流导数与向量的梯度张量的具名入口。
- 多个坐标卡拼成的流形、图册与转移映射；纤维丛、Lie 群与 Lie 代数。
- 多项对称性下的张量规范化、旋量与 $\gamma$ 矩阵代数、反交换分量。
- 带挠率或非度量相容的联络、标架场与自旋联络、Killing 方程求解、Petrov 分类；Einstein 张量与 Weyl 张量的具名入口。
- 微分形式与向量场的内积、余微分和 Laplace–de Rham 算子的具名入口、上同调计算。
- 隐式广播、带标签的轴（归 M 域的数据值）、稀疏数组、张量分解、面向性能的数值张量内核。
- 隐式曲线与曲面的自动参数化、由一般不等式组给出的积分区域（归 C2）。

## 参考文献

**向量分析与曲线坐标**

- Arfken、Weber 与 Harris,《Mathematical Methods for Physicists》, 第七版, 2013。
- Morse 与 Feshbach,《Methods of Theoretical Physics》, 1953。
- Moon 与 Spencer,《Field Theory Handbook》, 1961。
- Marsden 与 Tromba,《Vector Calculus》, 1976 年初版。
- ISO 80000-2,《Quantities and units — Part 2: Mathematics》, 2019。

**数组**

- Iverson,《A Programming Language》, 1962。
- Harris 等, "Array programming with NumPy", 2020。
- Kolda 与 Bader, "Tensor decompositions and applications", 2009。

**张量指标规范化**

- Butler, "On computing double coset representatives in permutation groups", 1984。
- Portugal, "Algorithmic simplification of tensor expressions", 1999。
- Manssur、Portugal 与 Svaiter, "Group-theoretic approach for symbolic tensor manipulation", 2002。
- Martín-García, "xPerm: fast index canonicalization for tensor computer algebra", 2008。
- Peeters, "Cadabra: a field-theory motivated symbolic computer algebra system", 2007。
- Fulling、King、Wybourne 与 Cummins, "Normal forms for tensor polynomials: I. The Riemann tensor", 1992。
- Holt、Eick 与 O'Brien,《Handbook of Computational Group Theory》, 2005。

**微分几何**

- Misner、Thorne 与 Wheeler,《Gravitation》, 1973。
- Wald,《General Relativity》, 1984。
- Carroll,《Spacetime and Geometry》, 2004。
- do Carmo,《Riemannian Geometry》, 1992。
- Lee,《Introduction to Riemannian Manifolds》, 第二版, 2018。

**微分形式**

- Spivak,《Calculus on Manifolds》, 1965。
- Flanders,《Differential Forms with Applications to the Physical Sciences》, 1963。
- Bott 与 Tu,《Differential Forms in Algebraic Topology》, 1982。
- Frankel,《The Geometry of Physics》, 第三版, 2011。
