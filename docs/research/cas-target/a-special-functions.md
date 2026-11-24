---
kind: research
date: 2026-10-13
codes: [A5, A6, A7, A8, A9, A10, A11]
---

# CAS 目标域 A（续）：特殊函数族

本文是 [A 域详细文档](a-functions.md) 的第二部分，展开 A5–A11 七个子功能，整理日期、依据与研究性质同第一部分。域概览、域内共同约定、域内依赖与建议顺序、未纳入本域的内容、通用参考文献与独立参考实现见第一部分，本文各子功能遵循那里的约定；A5–A11 的文献列在本文末尾。A 域公式较多，超出 GitHub 对单份文档的公式渲染上限，因此分为两份。

## 子功能

### A5 Bessel 族

**功能描述**

本子功能包含第一、二类 Bessel 函数，Hankel 函数，修正 Bessel 函数，球 Bessel 函数，以及 Airy 函数及其导数。阶 $\nu$ 可以是任意复数，球 Bessel 函数的阶是非负整数。

| 函数 | 定义 | 割线与奇点 | 特殊值与恒等式 | 导数 |
| --- | --- | --- | --- | --- |
| $J_\nu(z)$ | $(z/2)^\nu \sum_{k \ge 0} (-z^2/4)^k/(k! \thinspace \Gamma(\nu+k+1))$ | $\nu$ 为整数时是整函数；否则割线 $(-\infty, 0]$，取上侧极限： $x \gt 0$ 时 $J_\nu(-x) = e^{i\pi\nu} J_\nu(x)$ | $J_0(0) = 1$； $J_{-n} = (-1)^n J_n$； $J_{1/2}(z) = \sqrt{2/\pi} \sin(z)/\sqrt{z}$ | $(J_{\nu-1} - J_{\nu+1})/2$； $J_0' = -J_1$ |
| $Y_\nu(z)$ | $(J_\nu(z) \cos(\nu\pi) - J_{-\nu}(z))/\sin(\nu\pi)$，整数阶取极限 | 割线 $(-\infty, 0]$（含整数阶）；0 是奇点 | $Y_{-n} = (-1)^n Y_n$； $Y_{1/2}(z) = -\sqrt{2/\pi} \cos(z)/\sqrt{z}$ | $(Y_{\nu-1} - Y_{\nu+1})/2$ |
| $H_\nu^{(1)}(z)$、 $H_\nu^{(2)}(z)$ | $J_\nu(z) + i Y_\nu(z)$、 $J_\nu(z) - i Y_\nu(z)$ | 同 $Y_\nu$ | Wronski 关系 $J_{\nu+1} Y_\nu - J_\nu Y_{\nu+1} = 2/(\pi z)$ | 与 $J_\nu$ 同形 |
| $I_\nu(z)$ | $(z/2)^\nu \sum_{k \ge 0} (z^2/4)^k/(k! \thinspace \Gamma(\nu+k+1))$ | 同 $J_\nu$ | $I_0(0) = 1$； $I_{-n} = I_n$； $I_{1/2}(z) = \sqrt{2/\pi} \sinh(z)/\sqrt{z}$ | $(I_{\nu-1} + I_{\nu+1})/2$ |
| $K_\nu(z)$ | $(\pi/2) (I_{-\nu}(z) - I_\nu(z))/\sin(\nu\pi)$，整数阶取极限 | 割线 $(-\infty, 0]$；0 是奇点 | $K_{-\nu} = K_\nu$； $K_{1/2}(z) = \sqrt{\pi/2} e^{-z}/\sqrt{z}$； $I_\nu K_{\nu+1} + I_{\nu+1} K_\nu = 1/z$ | $-(K_{\nu-1} + K_{\nu+1})/2$ |
| $j_n(z)$、 $y_n(z)$ | $\sqrt{\pi/2} J_{n+1/2}(z)/\sqrt{z}$、 $\sqrt{\pi/2} Y_{n+1/2}(z)/\sqrt{z}$ | 无割线； $j_n$ 是整函数， $y_n$ 在 0 有极点 | $j_0 = \sin(z)/z$； $y_0 = -\cos(z)/z$； $j_1 = \sin(z)/z^2 - \cos(z)/z$ | $j_n' = j_{n-1} - (n+1) j_n/z$ |
| $\mathop{\mathrm{Ai}}(z)$、 $\mathop{\mathrm{Bi}}(z)$ 及其导数 | 方程 $w'' = z w$ 的两个标准解 | 整函数 | $\mathop{\mathrm{Ai}}(0) = 1/(3^{2/3} \Gamma(2/3))$； $\mathop{\mathrm{Bi}}(0) = 1/(3^{1/6} \Gamma(2/3))$； $\mathop{\mathrm{Ai}} \mathop{\mathrm{Bi}}\nolimits' - \mathop{\mathrm{Ai}}\nolimits' \mathop{\mathrm{Bi}} = 1/\pi$ | $\mathop{\mathrm{Ai}}\nolimits'' = z \mathop{\mathrm{Ai}}$； $\mathop{\mathrm{Bi}}\nolimits'' = z \mathop{\mathrm{Bi}}$ |

各函数满足阶的递推 $J_{\nu-1} + J_{\nu+1} = (2\nu/z) J_\nu$（ $Y$、 $H$ 相同）、 $I_{\nu-1} - I_{\nu+1} = (2\nu/z) I_\nu$、 $K_{\nu+1} - K_{\nu-1} = (2\nu/z) K_\nu$。半整数阶的 $J$、 $Y$、 $I$、 $K$ 和全部球 Bessel 函数是初等函数，作为精确规则立即化简，其余半整数阶由递推从 $\pm 1/2$ 阶得到，例如 $J_{-1/2}(z) = \sqrt{2/\pi} \cos(z)/\sqrt{z}$、 $J_{3/2}(z) = \sqrt{2/\pi} (\sin(z)/z - \cos(z))/\sqrt{z}$、 $K_{3/2}(z) = \sqrt{\pi/2} e^{-z} (1 + 1/z)/\sqrt{z}$；球 Hankel 函数与修正球 Bessel 函数不单独登记，由上表函数的组合或半整数阶的 $I$、 $K$ 表示。对阶 $\nu$ 的导数没有闭式，返回保持形式。

半整数阶闭式一律写成除以 $\sqrt{z}$ 的形式，球 Bessel 函数的定义式同样如此。主值下 $\sqrt{2/(\pi z)}$ 与 $\sqrt{2/\pi}/\sqrt{z}$ 在负实轴上相差一个符号：手册中常见的 $J_{1/2}(z) = \sqrt{2/(\pi z)} \sin(z)$ 一类写法只在割线外成立，在负实轴上给出的是下侧极限；而本文登记的割线取值是上侧极限，除以 $\sqrt{z}$ 的写法与之处处一致。按这一写法 $j_0(z) = \sin(z)/z$ 在整个平面成立；若把定义式写成 $\sqrt{\pi/(2z)} J_{n+1/2}(z)$，负实轴上会得到 $-\sin(z)/z$。

**示例**

```text
J_0(0)                               → 1
J_(1/2)(x)                           → sqrt(2/pi)*sin(x)/sqrt(x)
K_(1/2)(x)                           → sqrt(pi/2)*exp(-x)/sqrt(x)
J_(1/2)(-1)                          → i*sqrt(2/pi)*sin(1)（割线上取上侧极限）
J_0(x) 对 x 的导数                    → -J_1(x)
j_1(x)                               → sin(x)/x^2 - cos(x)/x
Ai(0)                                → 1/(3^(2/3)*Γ(2/3))
J_0(1) 的数值（20 位）                 → 0.76519768655796655145
J_ν(x) 对 ν 的导数                    → 保持形式 derivative(J_ν(x), ν)
Y_0(0)                               → 域错误 OutsideDomain（对数奇点）
```

**理论基础**

每个函数至少需要三种算法分区使用，分界由自变量、阶和目标精度共同决定。

小自变量用上表的升幂级数，即 $\mathstrut_0F_1$ 级数。 $J_\nu$ 的级数各项交错，实自变量较大时最大项约为 $e^{\lvert z \rvert}$ 量级而结果有界，损失约 $1.44 \lvert z \rvert$ 个二进制位，必须相应提高工作精度； $I_\nu$ 的级数各项同号，没有相消。尾项由几何级数界住。

大自变量用 Hankel 渐近展开 $H_\nu^{(1)}(z) \sim \sqrt{2/\pi} (e^{i\omega}/\sqrt{z}) \sum_{k \ge 0} i^k a_k(\nu)/z^k$，其中 $\omega = z - \nu\pi/2 - \pi/4$， $a_k(\nu) = (4\nu^2 - 1) (4\nu^2 - 9) \cdots (4\nu^2 - (2k-1)^2)/(k! \thinspace 8^k)$； $K_\nu$ 与 $I_\nu$ 有对应的指数型展开。级数的最小项约为 $e^{-2\lvert z \rvert}$，所以需要 $\lvert z \rvert$ 不小于约 $0.35 p$ 才能达到 $p$ 位精度。余项界采用 Olver 的结果（DLMF 10.17(iii) 与 10.40(iii)）。

两者之间的过渡区有三种办法。其一是继续使用升幂级数并加大工作精度，实现最简单，也最容易给出严格界。其二是阶的递推：向前递推对 $Y_\nu$、 $K_\nu$ 稳定；对 $J_\nu$ 与 $I_\nu$，阶大于 $\lvert z \rvert$ 时它们是递推的极小解，向前递推会被 $Y_\nu$、 $K_\nu$ 分量淹没，必须用 Miller 的向后递推，从足够大的阶以任意初值向下递推，再用 $J_0(z) + 2 \sum_{k \ge 1} J_{2k}(z) = 1$ 或 $I_0(z) + 2 \sum_{k \ge 1} I_k(z) = e^z$ 归一化；起始阶的选取与截断误差分析见 Olver（1964）与 Gautschi（1967）。其三是相邻阶之比的连分式配合 Wronski 关系（Steed 方法），以及 Temme（1975）针对小自变量 $K_\nu$ 的方法；Amos（1986）的算法包是复自变量分区的经典参考。阶与自变量同时很大时用 Olver 的一致渐近展开，其主项由 Airy 函数表示。

整数阶的 $Y_n$ 与 $K_n$ 是极限情形，直接用含 $\psi$ 与 $\log(z/2)$ 的极限级数计算，不对阶做数值微分。Airy 函数在小自变量时用两个 Maclaurin 级数的组合，大自变量时用以 $\zeta = (2/3) z^{3/2}$ 为变量的渐近展开；关系式 $\mathop{\mathrm{Ai}}(z) = (1/\pi) \sqrt{z/3} K_{1/3}(\zeta)$（辐角绝对值小于 $2\pi/3$）用于同 Bessel 路径互校。向后递推与连分式路径的截断误差不由区间算术自动给出，需要另证；因此 `Certified` 结果优先走升幂级数和带余项界的渐近展开（Johansson 2019 把两者统一为 $\mathstrut_0F_1$、 $\mathstrut_1F_1$ 与 $U$ 的严格求值），其他路径标为 `Estimated`。

**实际应用**

- 圆膜振动的模态频率由 $J_n$ 的零点给出；圆柱波导的截止频率、圆柱体内的非稳态导热同样以 $J_n$、 $Y_n$ 为径向解。
- 调频信号的边带幅度是 $J_n(\beta)$（ $\beta$ 为调制指数）；Kaiser 窗函数用 $I_0$ 定义。
- $I_0$ 与 $K_0$ 描述环形散热肋片的温度分布；球 Bessel 函数是球坐标下自由粒子与散射分波的径向解。
- Airy 函数是线性势（均匀力场）中量子粒子的波函数，并描述彩虹与焦散附近的光强。
- 库内：E 域把二阶线性方程识别为 Bessel 型与 Airy 型后以本子功能的函数写出通解；B 域的 $\mathstrut_0F_1$ 降阶与 Bessel 递推化简以这里的恒等式为数据；C 域的 Fourier 与 Laplace 变换表含 Bessel 函数。

**接口与结果**

阶与自变量都是普通的表达式参数；整数阶与一般阶使用同一节点，整数性由假设判定后启用整数阶规则。数值结果返回 `NumericResult`、保证等级和所用算法区域（拟定字段）。 $Y_\nu$、 $K_\nu$ 在原点是 `OutsideDomain` 错误；非整数阶的自变量包络与负实轴相交时返回两侧并包络。对阶的导数是保持的形式导数节点，可以被再次代入和数值差分，但不视为已求值。Bessel 函数零点不是全集列出的函数，本子功能不登记具名的零点函数；需要时由 I 域的求根在显式括区内给出。

**前置条件**

cas/F16、cas/F18；X2、X3；A1（三角、双曲与对数）、A3（ $\Gamma$ 与 $\psi$）、A7 的 $\mathstrut_0F_1$ 与 $U$ 级数内核（与本子功能共用 X3 的实现）。

**工程要点**

建议顺序：半整数阶与球 Bessel 的精确规则；整数阶与实自变量的 $J$、 $Y$、 $I$、 $K$；一般复阶与复自变量；Hankel 函数；Airy 函数。陷阱：在不稳定方向上递推；非整数阶在负实轴上的取值；半整数阶闭式和球 Bessel 定义式中 $\sqrt{c/z}$ 与 $\sqrt{c}/\sqrt{z}$ 的差别，前者在负实轴上与登记的割线取值差一个符号，这类错误在正实轴和一般复点上的测试中完全不可见，只有在负实轴上及其两侧取点才能发现，注册表的一致性测试必须对每条闭式这样核对； $K_\nu$ 的定义式在 $\nu$ 接近整数时相消，应切换到极限级数；指数增长的 $I_\nu$、 $\mathop{\mathrm{Bi}}$ 与指数衰减的 $K_\nu$、 $\mathop{\mathrm{Ai}}$ 在大自变量时量级悬殊，相对容差必须针对所求函数本身。计费点：级数项、递推步、连分式迭代和精度重试；向后递推的起始阶随精度增长，要在分配前预检。

**验证方法**

Wronski 关系是最有力的自检：它把相邻阶的两类函数联系在一起，任何一类的错误都会破坏它。其他性质测试：阶的递推、导数公式、 $J_{-n}$ 与 $K_{-\nu}$ 的对称、半整数阶对照初等闭式（包括负实轴上的点和紧贴负实轴上下两侧的点）、 $\mathop{\mathrm{Ai}}$ 与 $K_{1/3}$ 的关系、归一化和式。相邻算法区域在重叠带内互相比较。高精度参考取 mpmath 与 Arb。必须覆盖的反例：阶远大于自变量的 $J_\nu$（向前递推失败的情形）、接近整数的 $\nu$、负实轴上的非整数阶、 $J_{1/2}(-1)$ 与 $j_0(-1)$ 这类暴露 $\sqrt{c/z}$ 写法错误的点、原点处的 $Y_0$ 与 $K_0$、大自变量下的相消。

### A6 椭圆函数

**功能描述**

本子功能包含三类完全与不完全椭圆积分的 Legendre 形式、Carlson 对称形式，以及 Jacobi 椭圆函数。文献中自变量有模 $k$、参数 $m = k^2$ 和模角三种写法，第三类积分的特征数符号也有两种约定。本文公式按 DLMF 使用模 $k$ 与特征数 $\alpha^2$；登记的节点以参数 $m$ 为规范自变量（拟定），以模输入时精确转换并回显。

| 函数 | 定义 | 定义域、割线与奇点 | 特殊值与恒等式 | 导数 |
| --- | --- | --- | --- | --- |
| $K(k)$、 $E(k)$ | $K = \int_0^{\pi/2} d\theta/\sqrt{1 - k^2 \sin^2\theta}$； $E = \int_0^{\pi/2} \sqrt{1 - k^2 \sin^2\theta} \thinspace d\theta$ | 作为 $m$ 的函数，割线 $[1, +\infty)$，取下侧极限； $K$ 在 $m = 1$ 是对数奇点 | $K(0) = E(0) = \pi/2$； $E(1) = 1$； $K(1/\sqrt{2}) = \Gamma(1/4)^2/(4\sqrt{\pi})$；Legendre 关系 $E K' + E' K - K K' = \pi/2$（撇号表示把 $k$ 换成 $\sqrt{1 - k^2}$） | $dK/dk = (E - (1 - k^2) K)/(k (1 - k^2))$； $dE/dk = (E - K)/k$ |
| $\Pi(\alpha^2, k)$ | $\int_0^{\pi/2} d\theta/((1 - \alpha^2 \sin^2\theta) \sqrt{1 - k^2 \sin^2\theta})$ | $\alpha^2 = 1$ 是奇点；首要定义域为 $\alpha^2 \lt 1$、 $k^2 \lt 1$ 的实数 | $\Pi(0, k) = K(k)$ | 可由 $K$、 $E$、 $\Pi$ 表示 |
| $F(\varphi, k)$、 $E(\varphi, k)$、 $\Pi(\varphi, \alpha^2, k)$ | 上述三个被积式从 0 到 $\varphi$ 的积分 | 首要定义域为实 $\varphi$，且 $k^2 \sin^2\varphi \lt 1$、 $\alpha^2 \sin^2\varphi \lt 1$ | $F(\pi/2, k) = K(k)$； $F(\varphi, 0) = E(\varphi, 0) = \varphi$； $k^2 \lt 1$ 时 $F(\varphi + n\pi, k) = F(\varphi, k) + 2n K(k)$， $E$ 同理 | 对 $\varphi$： $1/\sqrt{1 - k^2 \sin^2\varphi}$、 $\sqrt{1 - k^2 \sin^2\varphi}$ |
| $R_F$、 $R_C$、 $R_J$、 $R_D$、 $R_G$ | $R_F(x, y, z) = (1/2) \int_0^\infty dt/\sqrt{(t+x) (t+y) (t+z)}$； $R_J(x, y, z, p) = (3/2) \int_0^\infty dt/((t+p) \sqrt{(t+x) (t+y) (t+z)})$； $R_C(x, y) = R_F(x, y, y)$； $R_D(x, y, z) = R_J(x, y, z, z)$ | 各自变量取自去掉 $(-\infty, 0]$ 的复平面； $R_F$ 允许至多一个自变量为 0 | 对称； $R_F(x, x, x) = x^{-1/2}$； $R_F(0, 1, 1) = \pi/2$； $K(k) = R_F(0, 1 - k^2, 1)$； $E(k) = 2 R_G(0, 1 - k^2, 1)$ | 可由同族函数表示 |
| $\mathop{\mathrm{sn}}(u, k)$、 $\mathop{\mathrm{cn}}(u, k)$、 $\mathop{\mathrm{dn}}(u, k)$ | 由 $u = F(\varphi, k)$ 反演： $\mathop{\mathrm{sn}} u = \sin(\varphi)$、 $\mathop{\mathrm{cn}} u = \cos(\varphi)$、 $\mathop{\mathrm{dn}} u = \sqrt{1 - k^2 \mathop{\mathrm{sn}}\nolimits^2 u}$ | 关于 $u$ 亚纯、双周期，无割线；极点在 $2jK + (2n+1) i K'$（ $j$、 $n$ 为整数） | $\mathop{\mathrm{sn}} 0 = 0$、 $\mathop{\mathrm{cn}} 0 = \mathop{\mathrm{dn}} 0 = 1$； $\mathop{\mathrm{sn}}\nolimits^2 + \mathop{\mathrm{cn}}\nolimits^2 = 1$； $k^2 \mathop{\mathrm{sn}}\nolimits^2 + \mathop{\mathrm{dn}}\nolimits^2 = 1$； $k = 0$ 时化为 $\sin$、 $\cos$、 $1$； $k = 1$ 时化为 $\tanh$、 $\mathop{\mathrm{sech}}$、 $\mathop{\mathrm{sech}}$ | $\mathop{\mathrm{sn}}\nolimits' = \mathop{\mathrm{cn}} \mathop{\mathrm{dn}}$； $\mathop{\mathrm{cn}}\nolimits' = -\mathop{\mathrm{sn}} \mathop{\mathrm{dn}}$； $\mathop{\mathrm{dn}}\nolimits' = -k^2 \mathop{\mathrm{sn}} \mathop{\mathrm{cn}}$ |

$\mathop{\mathrm{sn}}$、 $\mathop{\mathrm{cn}}$、 $\mathop{\mathrm{dn}}$ 的周期分别是 $(4K, 2iK')$、 $(4K, 2K + 2iK')$、 $(2K, 4iK')$。其余九个 Jacobi 函数是这三个函数的商与倒数，登记为名称但规范化为三个基本函数的表达式。Legendre 形式与 Carlson 形式的换算在 $\lvert \varphi \rvert \le \pi/2$ 时为 $F(\varphi, k) = s R_F(c, d, 1)$、 $E(\varphi, k) = s R_F(c, d, 1) - (k^2/3) s^3 R_D(c, d, 1)$、 $\Pi(\varphi, \alpha^2, k) = s R_F(c, d, 1) + (\alpha^2/3) s^3 R_J(c, d, 1, 1 - \alpha^2 s^2)$，其中 $s = \sin(\varphi)$、 $c = \cos^2\varphi$、 $d = 1 - k^2 s^2$。

**示例**

```text
K(0)                              → pi/2
E(1)                              → 1
K(1/sqrt(2))                      → Γ(1/4)^2/(4*sqrt(pi))
E(k) 对 k 的导数                   → (E(k) - K(k))/k
sn(u, 0)                          → sin(u)
sn(u, 1)                          → tanh(u)
sn(u, k) 对 u 的导数               → cn(u, k)*dn(u, k)
长半轴 2、短半轴 1 的椭圆周长       → 8*E(sqrt(3)/2)，数值约 9.6884482205
K(1)                              → 域错误 OutsideDomain（对数奇点）
```

**理论基础**

完全积分用算术几何平均。令 $a_0 = 1$、 $b_0 = \sqrt{1 - k^2}$、 $c_0 = k$，迭代 $a_{n+1} = (a_n + b_n)/2$、 $b_{n+1} = \sqrt{a_n b_n}$、 $c_{n+1} = (a_n - b_n)/2$，则 $K = \pi/(2a_N)$， $E = K (1 - \sum_{n \ge 0} 2^{n-1} c_n^2)$。收敛是二次的， $c_{n+1} = c_n^2/(4a_{n+1})$，迭代次数约为 $\log_2 p$。实模 $0 \lt k \lt 1$ 时每一步都有 $b_n \le M \le a_n$（ $M$ 为极限值），误差界直接由 $a_N - b_N$ 给出，不需要另外的截断分析。

不完全积分和一般复自变量用 Carlson 对称形式。核心是倍元定理 $R_F(x, y, z) = R_F((x+\lambda)/4, (y+\lambda)/4, (z+\lambda)/4)$， $\lambda = \sqrt{x} \sqrt{y} + \sqrt{y} \sqrt{z} + \sqrt{z} \sqrt{x}$：每次迭代把三个自变量相对其平均值的偏差缩小到四分之一，待偏差足够小后，用以初等对称多项式表示的 Taylor 展开求值，截断阶固定，因而所需迭代次数与 $p$ 成正比。 $R_J$、 $R_D$、 $R_C$ 有同构的倍元算法。Carlson（1995）给出各展开的截断误差上界，Johansson（2018）把它们整理成球算术下的严格实现。对称形式的好处是一套算法覆盖三类积分并自然处理复自变量，Legendre 形式只是输入输出层的换算；换算公式中 $\varphi$ 超出 $\lvert \varphi \rvert \le \pi/2$ 时先用拟周期关系约化。传统的 Landen 变换与 Bulirsch（1965）的算法是等价的二次收敛方法。

Jacobi 函数对实自变量与 $0 \lt k \lt 1$ 用下降 Landen 变换：先做上述算术几何平均并保留各 $a_n$、 $c_n$，取 $\varphi_N = 2^N a_N u$，再由 $\sin(2\varphi_{n-1} - \varphi_n) = (c_n/a_n) \sin(\varphi_n)$ 逐级回代到 $\varphi_0$，得 $\mathop{\mathrm{sn}} u = \sin(\varphi_0)$、 $\mathop{\mathrm{cn}} u = \cos(\varphi_0)$、 $\mathop{\mathrm{dn}} u = \cos(\varphi_0)/\cos(\varphi_1 - \varphi_0)$。复自变量先按周期格约化，再用 Jacobi 函数的 theta 函数商表示求值；theta 级数以诺模 $q = \exp(-\pi K'/K)$ 的平方幂次收敛， $\lvert q \rvert$ 接近 1 时先做模变换。模在 $[0, 1]$ 之外的实参数用倒模变换和虚模变换化回标准范围。

**实际应用**

- 单摆的精确周期 $T = 4\sqrt{L/g} \thinspace K(\sin(\theta_0/2))$（ $\theta_0$ 为摆幅），小角近似的修正由此得到。
- 椭圆周长 $4a E(e)$（ $e$ 为离心率）、双纽线弧长、椭球面上的测地线长度。
- 圆电流环的磁场与两同轴线圈的互感以 $K$ 和 $E$ 表示；椭圆（Cauer）滤波器的设计使用 $\mathop{\mathrm{sn}}$ 与 $K$ 的比值。
- Duffing 振子的精确解和浅水中的椭圆余弦波由 $\mathop{\mathrm{cn}}$ 给出。
- 库内：C 域对三次或四次多项式平方根的积分（代数函数情形）以椭圆积分为结果；E 域的非线性振动方程的解用 Jacobi 函数书写； $K(1/\sqrt{2})$ 等特殊值与 A3 相连。

**接口与结果**

节点记录所用的自变量约定并在显示中回显；模、参数与模角三种输入形式精确互换，不产生近似。Legendre 形式与 Carlson 形式是不同节点，换算是显式操作。数值结果返回 `NumericResult`；算术几何平均与 Carlson 倍元路径都有严格界，等级为 `Certified`。 $K$ 在 $m = 1$、 $\Pi$ 在特征数为 1、Jacobi 函数在极点处是 `OutsideDomain` 错误。实参数使被积式在积分区间内出现奇点时（例如 $k^2 \sin^2\varphi \gt 1$ 之后的延拓、需要主值的 $\Pi$），首批返回未求值状态并注明原因，不猜测延拓分支。

**前置条件**

cas/F16、cas/F18；X2、X3；A1（三角、双曲与对数， $R_C$ 是初等函数）、A3（特殊值中的 $\Gamma$）。theta 函数只作为内部数值工具，不登记为用户函数。

**工程要点**

建议顺序：实模的 $K$、 $E$（算术几何平均）； $R_F$、 $R_C$、 $R_D$、 $R_J$、 $R_G$；Legendre 不完全积分与完全 $\Pi$；实自变量的 Jacobi 函数；复自变量与模范围外的延拓。陷阱：模与参数混用是最常见的错误来源，测试必须对每种输入约定各有用例； $\Pi$ 的特征数符号约定；不完全积分在 $\varphi$ 超过 $\pi/2$ 时的拟周期约化； $k$ 接近 1 时 $K$ 的对数增长使绝对误差放大。计费点：每次算术几何平均或倍元迭代、每次平方根、每次精度重试；迭代次数随精度增长，预检工作量。

**验证方法**

独立答案来自定义积分的证书求积（现有的有限区间证书求积可直接用于非奇异情形）和恒等式：Legendre 关系、 $\mathop{\mathrm{sn}}\nolimits^2 + \mathop{\mathrm{cn}}\nolimits^2 = 1$、 $k^2 \mathop{\mathrm{sn}}\nolimits^2 + \mathop{\mathrm{dn}}\nolimits^2 = 1$、导数公式、周期性、倍元定理本身、Legendre 与 Carlson 两种形式的互算、 $k = 0$ 与 $k = 1$ 的初等退化。算术几何平均与 $\mathstrut_2F_1$ 级数表示 $K = (\pi/2) \mathstrut_2F_1(1/2, 1/2; 1; k^2)$ 互相校验。高精度参考取 mpmath 与 Arb，对照前写明其自变量约定（mpmath 使用参数 $m$）。必须覆盖的反例： $K(1)$、 $m \gt 1$ 的割线取值、 $\varphi$ 为 $\pi/2$ 整数倍、 $k$ 极接近 1、Jacobi 函数的极点。

### A7 超几何族

**功能描述**

本子功能包含合流超几何函数、Gauss 超几何函数、一般 $\mathstrut_pF_q$ 和 Meijer G 函数。它们首先是积分、求和与微分方程结果的统一容器，其次才是直接供用户调用的函数。

| 函数 | 定义 | 定义域与割线 | 特殊值与恒等式 | 对 $z$ 的导数 |
| --- | --- | --- | --- | --- |
| $\mathstrut_pF_q(a_1, \ldots, a_p; b_1, \ldots, b_q; z)$ | $\sum_{k \ge 0} ((a_1)_k \cdots (a_p)_k/((b_1)_k \cdots (b_q)_k)) z^k/k!$， $(a)_k = \Gamma(a+k)/\Gamma(a)$ | $p \le q$ 时是整函数； $p = q+1$ 时级数在 $\lvert z \rvert \lt 1$ 收敛，延拓后割线 $[1, +\infty)$，取下侧极限； $p \gt q+1$ 时只有终止级数有定义；下参数不得为非正整数，除非被上参数抵消 | 上下参数相同可约去；某个上参数为 0 时值为 1；上参数为负整数 $-n$ 时是 $n$ 次多项式 | $(a_1 \cdots a_p/(b_1 \cdots b_q)) \mathstrut_pF_q(a+1; b+1; z)$ |
| $\mathstrut_0F_1(; b; z)$、 $\mathstrut_1F_1(a; b; z)$ | 上式的特例 | 整函数 | $\mathstrut_1F_1(a; a; z) = e^z$；Kummer 变换 $\mathstrut_1F_1(a; b; z) = e^z \mathstrut_1F_1(b-a; b; -z)$； $J_\nu(z) = ((z/2)^\nu/\Gamma(\nu+1)) \mathstrut_0F_1(; \nu+1; -z^2/4)$ | $(a/b) \mathstrut_1F_1(a+1; b+1; z)$ |
| $U(a, b, z)$ | Kummer 方程中由 $z \to \infty$ 时 $U \sim z^{-a}$ 确定的解 | 割线 $(-\infty, 0]$，取上侧极限 | $U(a, a+1, z) = z^{-a}$； $U(a, b, z) = z^{1-b} U(a-b+1, 2-b, z)$ | $-a U(a+1, b+1, z)$ |
| $\mathstrut_2F_1(a, b; c; z)$ | 上式的特例 | 割线 $[1, +\infty)$，取下侧极限；1 是分支点 | Gauss 求和 $\mathstrut_2F_1(a, b; c; 1) = \Gamma(c) \Gamma(c-a-b)/(\Gamma(c-a) \Gamma(c-b))$（ $\mathop{\mathrm{Re}}(c-a-b) \gt 0$）；Euler 变换 $\mathstrut_2F_1(a, b; c; z) = (1-z)^{c-a-b} \mathstrut_2F_1(c-a, c-b; c; z)$；Pfaff 变换 $\mathstrut_2F_1(a, b; c; z) = (1-z)^{-a} \mathstrut_2F_1(a, c-b; c; z/(z-1))$（ $z$ 不在割线 $[1, +\infty)$ 上）； $\mathstrut_2F_1(a, b; b; z) = (1-z)^{-a}$ | $(ab/c) \mathstrut_2F_1(a+1, b+1; c+1; z)$ |
| Meijer $G_{p,q}^{m,n}(z; a; b)$ | Mellin–Barnes 围道积分，被积式是 $\Gamma(b_j - s)$（ $j \le m$）与 $\Gamma(1 - a_j + s)$（ $j \le n$）之积，除以 $\Gamma(1 - b_j + s)$（ $j \gt m$）与 $\Gamma(a_j - s)$（ $j \gt n$）之积，再乘 $z^s$ | 一般在 0 有分支点，割线 $(-\infty, 0]$； $p = q$ 时单位圆上还可能有奇点 | $G_{0,1}^{1,0}(z; ; 0) = e^{-z}$； $z^\rho G(z; a; b) = G(z; a+\rho; b+\rho)$； $z$ 不在负实轴上时 $G_{p,q}^{m,n}(z; a; b) = G_{q,p}^{n,m}(1/z; 1-b; 1-a)$ | 仍是参数平移后的 G 函数 |

化为初等函数的显式情形（ $\mathstrut_2F_1(1, 1; 2; z) = -\log(1-z)/z$、 $\mathstrut_2F_1(1/2, 1/2; 3/2; z^2) = \arcsin(z)/z$、 $\mathstrut_2F_1(1/2, 1; 3/2; -z^2) = \arctan(z)/z$）以及化为 A3 至 A6、A10 各函数的情形，由 B 域按请求执行；构造节点时只做参数约去、终止级数展开为多项式和上参数为 0 这三类无条件化简。对参数的导数一般没有闭式，返回保持形式。Meijer G 的定义还包含围道的选取及其存在条件，登记的节点必须同时记录参数满足的条件类别；条件不满足时节点不能构造。

**示例**

```text
2F1(a, b; b; z)                 → (1 - z)^(-a)
1F1(a; a; z)                    → exp(z)
2F1(-2, 1; 1; z)                → 1 - 2*z + z^2
3F2(1, 1, 1; 2, 2; 1)           → pi^2/6
1F1(a; b; z) 对 z 的导数         → (a/b)*1F1(a+1; b+1; z)
2F1(1, 1; 2; 3) 的主值           → -log(2)/3 - i*pi/3
G^(1,0)_(0,1)(z; ; 0)           → exp(-z)
2F0(1, 1; ; z)（非终止）         → 保持未求值（级数只有形式意义）
1F1(1; -2; z)                   → 域错误 OutsideDomain（下参数为非正整数且未被抵消）
```

**理论基础**

直接级数求和是所有路径的基础。相邻项之比为 $(a_1+k) \cdots (a_p+k)/((b_1+k) \cdots (b_q+k)) \cdot z/(k+1)$；一旦找到 $N$ 使其后所有比值的模不超过某个 $C \lt 1$，尾项就被 $\lvert t_N \rvert/(1 - C)$ 界住。Johansson（2019）给出对任意复参数成立的这类界，并处理参数带误差半径、参数接近非正整数等情形。有理参数与有理自变量在高精度下用二分法求和。

$\mathstrut_2F_1$ 的级数只在单位圆内收敛，且靠近单位圆时很慢。标准做法是用六个线性变换（自变量 $z$、 $z/(z-1)$、 $1-z$、 $1/z$、 $1/(1-z)$、 $1-1/z$）之一把自变量移到模不超过约 $1/2$ 至 $3/4$ 的区域。两类情形需要另外处理：其一， $c-a-b$、 $a-b$ 等为整数时变换公式中出现 $\Gamma$ 的极点相消，必须用含 $\psi$ 的极限形式，或把参数当作带形式小量的截断幂级数来计算；其二， $z$ 靠近 $\exp(\pm i\pi/3)$ 时六个变换都把自变量留在单位圆附近，此时沿超几何微分方程在中间点做 Taylor 展开逐步延拓。

$\mathstrut_1F_1$ 是整函数但数值上并不平凡： $z$ 为大的负实数时级数相消，先用 Kummer 变换换成各项同号的级数； $\lvert z \rvert$ 很大时经 $U$ 的渐近展开 $U(a, b, z) \sim z^{-a} \sum_{k \ge 0} (a)_k (a-b+1)_k/(k! \thinspace (-z)^k)$ 求值，余项界见 DLMF 13.7(ii)。 $U$ 在小自变量时由两个 $\mathstrut_1F_1$ 的组合给出， $b$ 为整数时同样是极限情形。各区域的选择与失效模式见 Pearson、Olver 与 Porter（2017）。

Meijer G 函数由 Slater 定理化为 $\mathstrut_pF_q$ 的有限和：当各 $b_j$ 两两之差不是整数时，围道积分的留数和给出 $m$ 个 $\mathstrut_pF_{q-1}$ 型级数。参数差为整数时是极限情形，项之间可能严重相消；一般的数值求值没有统一的严格界，因此 Meijer G 的数值结果默认等级为 `Estimated`，只有化为单个有界的 $\mathstrut_pF_q$ 时才是 `Certified`。作为结果容器，它的价值在于闭包性质：乘幂、反演、求导、积分和 Mellin 卷积都仍是 G 函数，这是 C 域 Meijer G 积分法（Adamchik 与 Marichev 1990；Roach 1996、1997）的基础。

**实际应用**

- 有三个正则奇点的二阶线性方程的解是 $\mathstrut_2F_1$，有一个正则奇点与一个非正则奇点的是 $\mathstrut_1F_1$ 与 $U$；氢原子径向波函数、谐振子和 Coulomb 散射都落在后一类。
- 许多带参数的积分没有初等结果但有超几何结果，例如 Beta 型积分和含幂函数与指数函数的积分。
- 统计中的非中心分布和若干分布函数以 $\mathstrut_1F_1$、 $\mathstrut_2F_1$ 表示；A3 的不完全 Beta 函数是 $\mathstrut_2F_1$ 的特例。
- 库内：C 域的超几何求和把结果写成 $\mathstrut_pF_q$，Meijer G 方法以 G 函数为中间表示并在最后尝试降阶；E 域识别超几何型方程；A5、A6、A10 的函数都是 $\mathstrut_pF_q$ 的特例，B 域的降阶规则把它们联系起来；X3 的数值内核以 $\mathstrut_pF_q$ 级数为公共核心。

**接口与结果**

`pFq` 节点携带两个有序参数列表和自变量；参数个数是节点的一部分，受请求的节点数限额约束。Meijer G 节点携带四组参数、自变量和围道条件类别（拟定）。数值求值返回 `NumericResult`、保证等级和所用变换（拟定字段）。未被抵消的非正整数下参数是 `OutsideDomain` 错误；发散的非终止级数（ $p \gt q+1$）保持未求值；自变量包络与 $[1, +\infty)$ 相交时返回两侧并包络； $\mathstrut_2F_1$ 在 $z = 1$ 且 $\mathop{\mathrm{Re}}(c-a-b) \le 0$ 时为 `IndeterminateDomain` 或域错误，视能否判定而定。降阶到具名函数是 B 域的显式操作，返回新表达式和所用规则。

**前置条件**

cas/F16、cas/F18；X2、X3；A1、A3（ $\Gamma$、 $\psi$ 与 Pochhammer 符号）。高精度二分求和依赖 X8。Meijer G 的条件判定依赖假设查询。

**工程要点**

建议顺序：`pFq` 节点与终止级数； $\mathstrut_0F_1$、 $\mathstrut_1F_1$ 的数值； $\mathstrut_2F_1$ 在单位圆内及六个变换； $U$ 与渐近展开；一般 $\mathstrut_pF_q$；最后是 Meijer G 的节点、闭包运算和经 Slater 定理的数值。陷阱：变换公式的整数参数差极限；线性变换与反演把割线上的自变量映到新割线的另一侧，Pfaff 变换在 $z \gt 1$ 上、Meijer G 的反演在负实轴上因此不成立（Euler 变换两端取同侧极限，在割线上仍成立），登记的每条变换都要注明在割线上是否有效； $\exp(\pm i\pi/3)$ 附近的盲区；大参数时级数先增长后衰减，停止准则必须在比值稳定小于 1 之后才生效；Meijer G 的参数条件遗漏会产生形式正确而数值错误的结果。计费点：每个级数项、每次变换、每次精度重试；项数与 $\lvert z \rvert$ 和参数大小相关，先估算再分配。

**验证方法**

恒等式测试：Kummer、Euler、Pfaff 变换两侧分别求值；Gauss 求和与 Chu–Vandermonde 终止和；导数公式；邻接关系； $\mathstrut_2F_1$ 的六个变换在公共有效区内互相比较；Meijer G 的反演与乘幂规则。特例对照：化为初等函数、 $\mathop{\mathrm{erf}}$、Bessel、椭圆积分、正交多项式的情形与各子功能的独立实现比较，这是跨子功能的互校。高精度参考取 mpmath 与 Arb。必须覆盖的反例：整数参数差、 $z$ 在 $\exp(\pm i\pi/3)$ 附近、割线上的点（包括 Pfaff 变换在 $z = 3$ 处两端不等）、大负自变量的 $\mathstrut_1F_1$、非终止的 $\mathstrut_2F_0$、非正整数下参数。

### A8 ζ 与多重对数

**功能描述**

本子功能包含 Riemann $\zeta$ 函数、Hurwitz $\zeta$ 函数、Dirichlet $\eta$ 函数、多重对数、调和数，以及 Bernoulli 数、Euler 数和对应的多项式。前四个是复变量的解析函数，后几个在整数指标下是精确的有理数或有理系数多项式。

| 函数 | 定义 | 奇点与割线 | 特殊值与恒等式 | 导数 |
| --- | --- | --- | --- | --- |
| $\zeta(s)$ | $\sum_{n \ge 1} n^{-s}$（ $\mathop{\mathrm{Re}} s \gt 1$），亚纯延拓 | $s = 1$ 是单极点，留数 1；无割线 | $\zeta(0) = -1/2$； $\zeta(2) = \pi^2/6$； $\zeta(2n) = (-1)^{n+1} B_{2n} (2\pi)^{2n}/(2 (2n)!)$； $n \ge 1$ 时 $\zeta(-n) = -B_{n+1}/(n+1)$；函数方程 $\zeta(s) = 2^s \pi^{s-1} \sin(\pi s/2) \Gamma(1-s) \zeta(1-s)$ | 保持为导数节点； $\zeta'(0) = -\log(2\pi)/2$ |
| $\zeta(s, a)$ | $\sum_{n \ge 0} (n+a)^{-s}$（ $\mathop{\mathrm{Re}} s \gt 1$）；首要定义域 $\mathop{\mathrm{Re}} a \gt 0$ | $s = 1$ 是单极点 | $\zeta(s, 1) = \zeta(s)$； $\zeta(s, 1/2) = (2^s - 1) \zeta(s)$； $\zeta(s, a+1) = \zeta(s, a) - a^{-s}$； $\zeta(-n, a) = -B_{n+1}(a)/(n+1)$ | 对 $a$： $-s \zeta(s+1, a)$ |
| $\eta(s)$ | $\sum_{n \ge 1} (-1)^{n-1} n^{-s} = (1 - 2^{1-s}) \zeta(s)$ | 整函数 | $\eta(1) = \log(2)$； $\eta(2) = \pi^2/12$ | 经 $\zeta$ 表示 |
| $\mathop{\mathrm{Li}}\nolimits_s(z)$ | $\sum_{k \ge 1} z^k/k^s$（ $\lvert z \rvert \lt 1$），解析延拓 | 对 $z$ 的割线 $[1, +\infty)$，取下侧极限； $s$ 为非正整数时是有理函数 | $\mathop{\mathrm{Li}}\nolimits_1(z) = -\log(1-z)$； $\mathop{\mathrm{Li}}\nolimits_0(z) = z/(1-z)$； $\mathop{\mathrm{Re}} s \gt 1$ 时 $\mathop{\mathrm{Li}}\nolimits_s(1) = \zeta(s)$； $\mathop{\mathrm{Li}}\nolimits_s(-1) = -\eta(s)$； $\mathop{\mathrm{Li}}\nolimits_2(1/2) = \pi^2/12 - (\log 2)^2/2$； $0 \lt z \lt 1$ 时 $\mathop{\mathrm{Li}}\nolimits_2(z) + \mathop{\mathrm{Li}}\nolimits_2(1-z) = \pi^2/6 - \log(z) \log(1-z)$ | 对 $z$： $\mathop{\mathrm{Li}}\nolimits_{s-1}(z)/z$ |
| $H_n$、 $H_n^{(r)}$ | $\sum_{k=1}^n k^{-r}$；连续延拓 $H_z = \psi(z+1) + \gamma$ | 延拓在负整数处有极点 | $H_0 = 0$； $H_{10} = 7381/2520$； $r \gt 1$ 时 $H_n^{(r)} = \zeta(r) - \zeta(r, n+1)$ | $dH_z/dz = \psi^{(1)}(z+1)$ |
| $B_n$、 $B_n(x)$ | $t e^{xt}/(e^t - 1) = \sum_{n \ge 0} B_n(x) t^n/n!$； $B_n = B_n(0)$ | 多项式 | $B_1 = -1/2$； $B_2 = 1/6$； $B_4 = -1/30$；奇数 $n \ge 3$ 时 $B_n = 0$； $B_n(1-x) = (-1)^n B_n(x)$； $B_n(x+1) - B_n(x) = n x^{n-1}$ | $B_n'(x) = n B_{n-1}(x)$ |
| $E_n$、 $E_n(x)$ | $1/\cosh(t) = \sum_{n \ge 0} E_n t^n/n!$； $2e^{xt}/(e^t + 1) = \sum_{n \ge 0} E_n(x) t^n/n!$ | 多项式 | $E_0 = 1$； $E_2 = -1$； $E_4 = 5$； $E_6 = -61$； $E_n = 2^n E_n(1/2)$ | $E_n'(x) = n E_{n-1}(x)$ |

正偶数处的 $\zeta$ 值、非正整数处的 $\zeta$ 与 Hurwitz $\zeta$ 值、显式指标的 Bernoulli 与 Euler 数和多项式、显式上限的调和数都是精确规则，立即化简。正奇数处的 $\zeta$ 值没有已知闭式，保持为符号并提供数值。Bernoulli 数采用 $B_1 = -1/2$ 的约定；取 $+1/2$ 的另一约定是不同的登记名称。 $\zeta$ 对 $s$ 的导数不属于全集列出的函数，以保持的导数节点表示并可数值求值。

**示例**

```text
ζ(2)                        → pi^2/6
ζ(-1)                       → -1/12
ζ(0)                        → -1/2
η(1)                        → log(2)
Li_2(1/2)                   → pi^2/12 - log(2)^2/2
H_10                        → 7381/2520
B_12                        → -691/2730
B_3(x)                      → x^3 - 3*x^2/2 + x/2
Σ_(k=1)^n k^3               → (B_4(n+1) - B_4)/4，展开为 n^2*(n+1)^2/4
ζ(3)                        → 保持为 ζ(3)，数值 1.2020569031595942854
ζ(1)                        → 域错误 OutsideDomain（极点）
```

**理论基础**

$\zeta(s)$ 与 $\zeta(s, a)$ 在 $\mathop{\mathrm{Re}} s$ 不太小时用 Euler–Maclaurin 求和： $\zeta(s) = \sum_{n=1}^{N-1} n^{-s} + N^{1-s}/(s-1) + N^{-s}/2 + \sum_{k=1}^M (B_{2k}/(2k)!) s (s+1) \cdots (s+2k-2) N^{-s-2k+1} + R$。余项 $R$ 是周期 Bernoulli 函数与 $t^{-s-2M}$ 之积的积分；利用 $\lvert B_{2M}(x) \rvert \le \lvert B_{2M} \rvert$（ $0 \le x \le 1$）得到显式上界， $N$ 与 $M$ 按目标位数成比例选取即可使其小于 $2^{-p}$。Johansson（2015）给出 Hurwitz $\zeta$ 及其导数的完整误差分析。 $\mathop{\mathrm{Re}} s \lt 1/2$ 时用函数方程反射到右半平面；反射公式中的 $\sin(\pi s/2)$ 在负偶数处精确为零，对应平凡零点，应作为精确规则而不是数值相消。

交错级数 $\eta(s)$ 可用 Borwein（2000）的算法加速：用 Chebyshev 多项式构造的权重使 $n$ 项部分和的误差按 $(3 + \sqrt{8})^{-n}$ 几何下降，达到 $p$ 位约需 $0.39 p$ 项，再由 $\zeta(s) = \eta(s)/(1 - 2^{1-s})$ 得到 $\zeta$；该因子在 $s = 1 + 2\pi i k/\log(2)$ 处为零，附近要改用 Euler–Maclaurin。正偶数处用 Bernoulli 数闭式；较大的正整数直接求和 $1 + 2^{-s} + \cdots$，项数很少。虚部很大时的 Riemann–Siegel 公式不在计算器的目标范围内。

多重对数按 $z$ 分区： $\lvert z \rvert$ 不超过约 $1/2$ 时直接求和， $\mathop{\mathrm{Re}} s \ge 0$ 时尾项不超过 $\lvert z \rvert^N/(1 - \lvert z \rvert)$； $\lvert z \rvert$ 较大时用反演公式化到 $1/z$； $z$ 靠近 1 时两者都慢，改用关于 $\mu = \log(z)$ 的展开 $\mathop{\mathrm{Li}}\nolimits_s(e^\mu) = \Gamma(1-s) (-\mu)^{s-1} + \sum_{k \ge 0} \zeta(s-k) \mu^k/k!$（ $\lvert \mu \rvert \lt 2\pi$， $s$ 不是正整数；正整数 $s$ 有含调和数与 $\log(-\mu)$ 的对应形式）。二重对数的函数方程见 Lewin（1981），数值分区见 Wood（1992）。

Bernoulli 数的精确计算有三个层次。小指标用递推 $\sum_{k=0}^n \binom{n+1}{k} B_k = 0$（ $n \ge 1$），成本为二次。较大指标用 $\zeta$ 值： $\lvert B_{2n} \rvert = 2 (2n)! \thinspace \zeta(2n)/(2\pi)^{2n}$，而 von Staudt–Clausen 定理断言 $B_{2n}$ 的分母恰为满足 $(p-1)$ 整除 $2n$ 的全部素数 $p$ 之积，所以只要把分子算到误差小于 $1/2$ 再取整即得精确值。更大的指标可用 Harvey（2010）的多模算法。Bernoulli 多项式由 $B_n(x) = \sum_{k=0}^n \binom{n}{k} B_k x^{n-k}$ 给出。

**实际应用**

- 幂和公式 $\sum_{k=1}^n k^p = (B_{p+1}(n+1) - B_{p+1})/(p+1)$ 是现有多项式求和的闭式来源； $\tan$、 $x/(e^x - 1)$ 等函数的级数系数由 Bernoulli 数给出。
- 黑体辐射： $\int_0^\infty x^3/(e^x - 1) \thinspace dx = \Gamma(4) \zeta(4) = \pi^4/15$，Stefan–Boltzmann 常数由此而来；Bose–Einstein 与 Fermi–Dirac 积分是多重对数。
- 调和数出现在快速排序的平均比较次数和集券问题的期望值 $n H_n$ 中。
- 库内：A3 的 Stirling 级数与 polygamma 需要 Bernoulli 数和 Hurwitz $\zeta$；C 域的求和算法把 $\sum 1/k^2$、 $\sum x^k/k^2$ 这类和写成 $\zeta$ 与多重对数，Euler–Maclaurin 展开用于渐近求和；I 域的序列加速与本子功能的交错级数算法同源。

**接口与结果**

解析函数是 `FunctionExpression` 节点。显式整数指标的 Bernoulli 数、Euler 数与调和数的结果是精确有理数，Bernoulli 与 Euler 多项式的结果是有理系数多项式表达式；它们另有整数域入口（拟定，沿用 `integer` 模块的模式，返回有理数值），供库内其他算法直接取用而不经表达式层。符号指标保持为节点。数值求值返回 `NumericResult`；Euler–Maclaurin 与直接级数路径为 `Certified`。 $\zeta(1)$ 与 $\mathop{\mathrm{Li}}\nolimits_s(1)$（ $\mathop{\mathrm{Re}} s \le 1$）是域错误或域不可判定； $\mathop{\mathrm{Li}}\nolimits_s(z)$ 的自变量包络与割线相交时返回并包络。指标过大导致输出位长超限时，按现有阶乘的做法在循环之前以资源错误拒绝。

**前置条件**

cas/F16、cas/F18、cas/F20（整数与组合数、素性判定用于 von Staudt–Clausen 分母）；X2、X3；A1、A3（函数方程中的 $\Gamma$， $H_z$ 与 $\psi$ 的关系）。Bernoulli 数的精确部分只依赖 cas/F20，可以先于本域其他部分交付。

**工程要点**

建议顺序：Bernoulli 与 Euler 数和多项式的精确计算与缓存；调和数； $\zeta(s)$ 的整数特殊值； $\zeta(s)$ 与 $\zeta(s, a)$ 的数值； $\eta$；多重对数。陷阱： $B_1$ 的符号约定；函数方程在负偶数处的精确零； $1 - 2^{1-s}$ 的零点；多重对数在 $z = 1$ 附近和单位圆上的慢收敛； $\zeta(s, a)$ 在 $a$ 为非正整数时的奇点。Bernoulli 数缓存是共享状态，必须是按请求传入或只增不改的表，并计入存储限额，不能成为影响结果的全局可变状态。计费点：每个求和项、每个 Bernoulli 数、每次精度重试。

**验证方法**

独立答案：小指标 Bernoulli 数用递推与 $\zeta$ 方法两条路径互校；幂和公式对照直接求和； $\zeta(2n)$ 的闭式对照数值；函数方程两侧分别求值； $\zeta(s, 1/2)$ 与 $\zeta(s)$ 的关系； $\mathop{\mathrm{Li}}\nolimits_2$ 的反射公式； $\mathop{\mathrm{Li}}\nolimits_s$ 对 $z$ 的导数与数值差商； $H_n$ 对照精确有理求和。高精度参考取 mpmath 与 Arb。必须覆盖的反例： $\zeta(1)$、负偶数处的零、 $\mathop{\mathrm{Re}} s$ 为负的大模自变量、 $\mathop{\mathrm{Li}}\nolimits_s(z)$ 在割线上与 $z = 1$ 处、 $B_1$ 两种约定的差别、指标达到上限时的资源拒绝。

### A9 Lambert W

**功能描述**

Lambert W 函数是方程 $w e^w = z$ 的解。该方程对每个非零 $z$ 有可数无穷多个解，按分支号 $k$（任意整数）记为 $W_k(z)$；分支号是函数的显式参数，没有隐含的默认多值对象。

| 分支 | 定义域与割线 | 割线上的取值 | 特殊值 | 导数 |
| --- | --- | --- | --- | --- |
| $W_0$（主分支） | 全平面；分支点 $-1/e$，割线 $(-\infty, -1/e]$；在 0 解析 | 取上侧极限； $x \ge -1/e$ 时为实数，值域 $[-1, +\infty)$，单调增 | $W_0(0) = 0$； $W_0(e) = 1$； $W_0(-1/e) = -1$； $W_0(-\pi/2) = i\pi/2$； $x \ge 1/e$ 时 $W_0(x \log(x)) = \log(x)$ | $W(z)/(z (1 + W(z)))$； $W_0'(0) = 1$ |
| $W_{-1}$ | $z$ 非零；分支点 $-1/e$ 与 0，割线 $(-\infty, 0]$ | 取上侧极限； $-1/e \le x \lt 0$ 时为实数，值域 $(-\infty, -1]$，单调减 | $W_{-1}(-1/e) = -1$； $W_{-1}(-\pi/2) = -i\pi/2$； $0 \lt x \le 1/e$ 时 $W_{-1}(x \log(x)) = \log(x)$ | 同上式 |
| $W_1$ | $z$ 非零；分支点 $-1/e$ 与 0，割线 $(-\infty, 0]$ | 取上侧极限；无实值 | 与 $W_{-1}$ 互为共轭：割线外 $W_k(\overline{z}) = \overline{W_{-k}(z)}$ | 同上式 |
| 其余 $W_k$ | $z$ 非零；分支点 0，割线 $(-\infty, 0]$ | 取上侧极限；无实值 | $\lvert z \rvert$ 很大或很小时 $W_k(z) \approx \log(z) + 2\pi i k - \log(\log(z) + 2\pi i k)$ | 同上式 |

实数域内只有两个分支取实值： $x \ge 0$ 时方程有唯一实解 $W_0(x)$； $-1/e \lt x \lt 0$ 时有两个实解 $W_0(x)$ 与 $W_{-1}(x)$； $x \lt -1/e$ 时没有实解。 $k$ 不为 0 的分支在 $z = 0$ 是对数奇点，不在定义域内。主分支的 Maclaurin 级数是 $W_0(z) = \sum_{n \ge 1} (-n)^{n-1} z^n/n!$，收敛半径 $1/e$；分支点附近 $W(z) = -1 + p - p^2/3 + 11p^3/72 - \cdots$， $p = \sqrt{2(ez + 1)}$ 对应 $W_0$，取 $-p$ 对应 $W_{-1}$。原函数为 $\int W(x) \thinspace dx = x (W(x) - 1 + 1/W(x)) + C$。

连接规则： $w e^w = z$ 的全部解是各 $W_k(z)$； $x = a + b e^{cx}$ 的解是 $x = a - W_k(-bc \thinspace e^{ac})/c$； $x^x = c$ 的解是 $x = \log(c)/W_k(\log(c))$。实数域求解时只取上述有实值的分支并附带存在条件。

**示例**

```text
W_0(0)                           → 0
W_0(e)                           → 1
W_0(-1/e)                        → -1
W_(-1)(-log(2)/2)                → -2*log(2)
W_0(-log(2)/2)                   → -log(2)
W_0(-pi/2)                       → i*pi/2
W_k(z) 对 z 的导数                → W_k(z)/(z*(1 + W_k(z)))
x*e^x = 1 的实解                  → x = W_0(1)，数值 0.56714329040978387300
x*e^x = -1/5 的实解               → x = W_0(-1/5) 与 x = W_(-1)(-1/5)
x*e^x = -1 的实解                 → 无实解（-1 < -1/e）；复解为 W_k(-1)，k 取全体整数
W_1(0)                           → 域错误 OutsideDomain（k 不为 0 的分支在 0 处是对数奇点）
```

**理论基础**

分支结构依据 Corless、Gonnet、Hare、Jeffrey 与 Knuth（1996）： $w$-平面被曲线族 $w = -\eta \cot(\eta) + i\eta$ 分成带状区域，每个区域是某个分支的值域； $z$-平面上的割线及"取上侧"的闭合约定由此确定，并与本域的逆时针连续规则一致。给定一个近似值 $w$，它属于哪个分支由 $w$ 落在哪个区域决定，这是数值结果分支校验的依据。

数值求值分两步。第一步按区域取初值： $\lvert z \rvert$ 小且 $k = 0$ 时用 Maclaurin 级数的前几项； $z$ 靠近 $-1/e$ 且 $k$ 为 0 或 $\pm 1$ 时用分支点级数；其余情形用渐近式 $L_1 - L_2 + L_2/L_1$，其中 $L_1 = \log(z) + 2\pi i k$、 $L_2 = \log(L_1)$。第二步用 Halley 迭代 $w \gets w - f/(e^w (w+1) - (w+2) f/(2w+2))$（ $f = w e^w - z$）精化，三次收敛，可随迭代逐步加倍工作精度。实数情形的早期算法见 Fritsch、Shafer 与 Crowley（1973）。

迭代本身不提供误差界，严格包络需要后验证明。实分支利用单调性：在近似值两侧取 $w_{\mathrm{lo}}$、 $w_{\mathrm{hi}}$，用区间算术证明 $w e^w - x$ 在两点异号，区间即为包络，这与现有括区求根的证书相同。复自变量采用 Johansson（2020）的方法：由近似值 $w$ 算出 $z' = w e^w$，再用 $W'$ 在连接 $z'$ 与 $z$ 的线段上的显式上界把 $\lvert z - z' \rvert$ 转化为 $W_k(z)$ 与 $w$ 之差的界，并用区间运算验证 $w$ 的包络完全落在分支 $k$ 的区域内。分支点 $-1/e$ 附近 $W$ 的行为是平方根型，输入包络宽度为 $r$ 时输出宽度约为 $\sqrt{r}$；包含分支点的包络只能返回两个分支的并包络。

精确规则包括上表的特殊值，以及形如 $W(a \log(a))$ 的显式自变量： $a \ge 1/e$ 时主分支给出 $\log(a)$， $0 \lt a \le 1/e$ 时 $W_{-1}$ 给出 $\log(a)$，条件由精确比较判定。

**实际应用**

- 含串联电阻的二极管与太阳能电池方程 $I = I_s (\exp((V - I R_s)/(n V_T)) - 1)$ 中电流的显式解。
- 时滞系统 $x'(t) = a x(t - \tau)$ 的特征方程 $\lambda = a e^{-\lambda\tau}$ 的全部根 $\lambda = W_k(a\tau)/\tau$，稳定性由各分支实部决定。
- Wien 位移定律：峰值位置满足 $x = 5 + W_0(-5e^{-5})$，数值约 $4.9651$；另一个实分支给出平凡解 $x = 0$。
- 酶动力学中 Michaelis–Menten 方程的积分形式、线性阻力下抛体射程、无穷幂塔 $x^{x^{x^{\cdots}}}$ 的极限 $-W_0(-\log(x))/\log(x)$。
- 库内：D 域"Lambert W 类"超越方程的反解直接以本子功能的分支为解的表示，并用实值分支的存在条件给出解的个数；D 域的反函数构造把 $x e^x$ 的反函数登记为 $W$；组合计数中树的生成函数是 $-W_0(-z)$。

**接口与结果**

节点携带分支号与自变量；分支号必须是显式整数，符号分支号保持未求值但可参与求导（导数公式与分支无关）。数值求值返回 `NumericResult`，等级为 `Certified`，并回显分支号和证明方式（实单调括区或复后验界，拟定字段）。 $k$ 不为 0 时 $z = 0$ 是 `OutsideDomain` 错误；实模式下请求在给定点没有实值的分支，是域错误。自变量包络包含分支点或与割线相交时返回并包络，无法证明分支归属时状态为 `IndeterminateDomain`。方程求解的结果由 D 域以解集形式返回，每个解带分支号和存在条件。

**前置条件**

cas/F16、cas/F18（括区求根证书）、cas/F13（特殊值判定中的精确比较）；X2；A1（`log` 与 `exp`）。不依赖本域其他特殊函数，X3 只提供区间算术框架。

**工程要点**

建议顺序：实分支 $W_0$ 与 $W_{-1}$（含精确规则与括区证书）；复主分支；一般分支与分支校验。陷阱：分支点附近初值选错分支； $k = \pm 1$ 在负实轴 $(-1/e, 0)$ 一段上的割线取值容易与 $W_0$ 混淆；Halley 迭代在 $w$ 接近 $-1$ 时分母趋于零；大 $\lvert z \rvert$ 时 $e^w$ 的中间量受 `max_integer_bits` 约束，应改用对数形式的残差 $w + \log(w) - \log(z)$ 并核对其分支。计费点：每次迭代、每次证明所需的函数求值和每次精度重试。

**验证方法**

独立答案是定义方程本身：对返回的包络验证 $w e^w$ 包含 $z$，这不依赖任何参考实现。其他性质测试：导数公式、原函数求导回代、共轭对称、 $W_0(x e^x) = x$（ $x \ge -1$）与 $W_{-1}(x e^x) = x$（ $x \le -1$）、Maclaurin 级数与分支点级数在各自收敛区内的对照。分支归属用割线两侧的单侧极限检验。高精度参考取 mpmath 与 Arb。必须覆盖的反例： $-1/e$ 本身及其邻域、 $(-1/e, 0)$ 上的三个分支 $W_0$、 $W_{-1}$、 $W_1$、 $x \lt -1/e$ 的实模式请求、 $W_k(0)$、大分支号。

### A10 正交多项式

**功能描述**

本子功能包含 Legendre 多项式与连带 Legendre 函数、两类 Chebyshev 多项式、Hermite 多项式、广义 Laguerre 多项式、Jacobi 多项式、Gegenbauer 多项式和球谐函数。次数 $n$ 是非负整数；显式的 $n$ 立即展开为精确多项式，符号的 $n$ 保持为节点并携带恒等式。

| 族 | 定义 | 权函数与区间 | 三项递推 | 特殊值与导数 |
| --- | --- | --- | --- | --- |
| Legendre $P_n(x)$ | $(1/(2^n n!)) \thinspace d^n/dx^n \thinspace (x^2 - 1)^n$ | 权 1， $[-1, 1]$；范数平方 $2/(2n+1)$ | $(n+1) P_{n+1} = (2n+1) x P_n - n P_{n-1}$ | $P_n(1) = 1$； $P_n(-x) = (-1)^n P_n(x)$； $(1 - x^2) P_n' = n (P_{n-1} - x P_n)$ |
| 连带 Legendre $P_n^m(x)$， $0 \le m \le n$ | $(-1)^m (1 - x^2)^{m/2} \thinspace d^m/dx^m \thinspace P_n(x)$， $-1 \le x \le 1$ | 同上，固定 $m$ 时对 $n$ 正交 | $(n-m+1) P_{n+1}^m = (2n+1) x P_n^m - (n+m) P_{n-1}^m$ | $P_n^0 = P_n$； $P_m^m = (-1)^m (2m-1)!! \thinspace (1 - x^2)^{m/2}$； $P_n^{-m} = (-1)^m ((n-m)!/(n+m)!) P_n^m$ |
| Chebyshev $T_n$、 $U_n$ | $T_n(\cos\theta) = \cos(n\theta)$； $U_n(\cos\theta) = \sin((n+1)\theta)/\sin(\theta)$ | 权 $(1 - x^2)^{-1/2}$ 与 $(1 - x^2)^{1/2}$， $[-1, 1]$ | 两者同为 $p_{n+1} = 2x p_n - p_{n-1}$； $T_1 = x$， $U_1 = 2x$ | $T_n(1) = 1$； $U_n(1) = n+1$； $T_n' = n U_{n-1}$ |
| Hermite $H_n$、 $\mathit{He_n}$ | $H_n = (-1)^n e^{x^2} \thinspace d^n/dx^n \thinspace e^{-x^2}$； $\mathit{He_n}(x) = 2^{-n/2} H_n(x/\sqrt{2})$ | $H_n$：权 $e^{-x^2}$，全实轴，范数平方 $\sqrt{\pi} \thinspace 2^n n!$ | $H_{n+1} = 2x H_n - 2n H_{n-1}$； $\mathit{He_{n+1}} = x \mathit{He_n} - n \mathit{He_{n-1}}$ | $H_n' = 2n H_{n-1}$； $H_n(-x) = (-1)^n H_n(x)$ |
| Laguerre $L_n^{(\alpha)}(x)$ | $(e^x x^{-\alpha}/n!) \thinspace d^n/dx^n \thinspace (e^{-x} x^{n+\alpha})$ | 权 $x^\alpha e^{-x}$， $(0, +\infty)$， $\alpha \gt -1$ | $(n+1) L_{n+1} = (2n+\alpha+1-x) L_n - (n+\alpha) L_{n-1}$ | $L_n^{(\alpha)}(0) = \binom{n+\alpha}{n}$；导数 $-L_{n-1}^{(\alpha+1)}(x)$ |
| Jacobi $P_n^{(\alpha,\beta)}(x)$ | $((\alpha+1)_n/n!) \mathstrut_2F_1(-n, n+\alpha+\beta+1; \alpha+1; (1-x)/2)$ | 权 $(1-x)^\alpha (1+x)^\beta$， $[-1, 1]$， $\alpha \gt -1$、 $\beta \gt -1$ | 三项递推，系数是 $n$、 $\alpha$、 $\beta$ 的有理式 | $P_n^{(\alpha,\beta)}(1) = \binom{n+\alpha}{n}$； $P_n^{(0,0)} = P_n$；导数 $((n+\alpha+\beta+1)/2) P_{n-1}^{(\alpha+1,\beta+1)}(x)$ |
| Gegenbauer $C_n^{(\lambda)}(x)$ | 生成函数 $(1 - 2xt + t^2)^{-\lambda} = \sum_{n \ge 0} C_n^{(\lambda)}(x) t^n$ | 权 $(1 - x^2)^{\lambda-1/2}$， $[-1, 1]$， $\lambda \gt -1/2$ 且非零 | $(n+1) C_{n+1} = 2(n+\lambda) x C_n - (n+2\lambda-1) C_{n-1}$ | $C_n^{(\lambda)}(1) = (2\lambda)\mathstrut_n/n!$； $C_n^{(1/2)} = P_n$； $C_n^{(1)} = U_n$；导数 $2\lambda C_{n-1}^{(\lambda+1)}(x)$ |
| 球谐函数 $Y_l^m(\theta, \varphi)$ | $\sqrt{((2l+1)/(4\pi)) ((l-m)!/(l+m)!)} \thinspace P_l^m(\cos\theta) e^{im\varphi}$ | 单位球面上正交归一 | 经 $P_l^m$ 的递推 | $Y_0^0 = 1/(2\sqrt{\pi})$； $Y_l^{-m} = (-1)^m \overline{Y_l^m}$；对 $\varphi$ 的导数为 $im Y_l^m$ |

多项式对自变量是整函数，可在任意复数处求值；连带 Legendre 函数在 $m$ 为奇数时含 $\sqrt{1 - x^2}$，本子功能只定义区间 $[-1, 1]$ 上的实函数（DLMF 的 Ferrers 函数），区间外是另一类有割线的函数，不在范围内。三处约定必须显式：连带 Legendre 函数与球谐函数含 Condon–Shortley 相位 $(-1)^m$；Hermite 多项式的物理学形式 $H_n$ 与概率论形式 $\mathit{He_n}$ 是两个登记名称；球谐函数中 $\theta$ 是极角、 $\varphi$ 是方位角，与 H 域的球坐标约定一并回显。

**示例**

```text
P_3(x)                          → (5*x^3 - 3*x)/2
T_5(x)                          → 16*x^5 - 20*x^3 + 5*x
U_3(x)                          → 8*x^3 - 4*x
H_4(x)                          → 16*x^4 - 48*x^2 + 12
He_3(x)                         → x^3 - 3*x
L_2(x)                          → (x^2 - 4*x + 2)/2
P_2^1(x)                        → -3*x*sqrt(1 - x^2)
Y_1^0(θ, φ)                     → sqrt(3/(4*pi))*cos(θ)
P_2(x)*P_3(x) 在 [-1, 1] 上的积分 → 0
T_n(x) 对 x 的导数（n 为符号）    → n*U_(n-1)(x)
P_(1/2)(x)                      → 不属于本子功能（非整数次数经 A7 的 2F1 表示）
```

**理论基础**

经典正交多项式的全部性质可由三项递推、Rodrigues 公式和生成函数三者之一导出，统一处理见 Szegő《Orthogonal Polynomials》。它们都是终止的超几何级数（Jacobi 与 Gegenbauer 是 $\mathstrut_2F_1$，Laguerre 是 $\mathstrut_1F_1$，Hermite 可由 Laguerre 表示），因此恒等式与 A7 共享；但求值不走一般超几何级数，而走递推。

显式次数的精确展开用三项递推在有理系数多项式上进行， $n$ 次多项式需要 $n$ 步，每步是一次乘 $x$ 和一次线性组合；Chebyshev 与 Hermite 的系数是整数，Legendre 的系数分母是 2 的幂。精确有理自变量的求值同样用递推并保持精确。

数值求值对区间自变量做向前递推。向前递推对这些多项式是稳定的：在正交区间内，递推的两个线性无关解量级相当；在区间外，多项式解是占优解。区间算术自动给出舍入误差界，但宽输入区间上的逐步运算会因依赖性高估宽度；此时在区间中点求值，再用导数界乘以半宽补偿，区间 $[-1, 1]$ 上 $\lvert T_n' \rvert \le n^2$、 $\lvert P_n' \rvert \le n (n+1)/2$。连带 Legendre 函数从 $P_m^m$ 出发按上表递推对 $n$ 上行，是稳定方向；对 $m$ 的递推只在一个方向上稳定，首批不使用。球谐函数把归一化因子并入递推，避免先算出巨大的 $P_l^m$ 再乘以极小的系数。按正交多项式展开的和 $\sum c_k p_k(x)$ 用 Clenshaw（1955）的向后递推求值，不逐项计算。

零点的性质是与 I 域的接口： $n$ 次正交多项式的 $n$ 个零点全部是实的、单的并位于正交区间内部，相邻次数的零点交错。显式次数的零点可用现有的实根隔离精确给出，这就是 Gauss 求积节点；机器浮点路径上的 Golub–Welsch 特征值方法属于 I 域。递推系数与求积的系统处理见 Gautschi（2004）。

**实际应用**

- Legendre 多项式是引力与静电势多极展开 $1/\lvert r - r' \rvert = \sum (r'^n/r^{n+1}) P_n(\cos\gamma)$ 的展开函数；球谐函数用于地球重力场模型和原子轨道的角向部分。
- Hermite 多项式给出量子谐振子的本征函数，概率论形式用于 Edgeworth 展开；Laguerre 多项式给出氢原子的径向波函数。
- Chebyshev 多项式定义等波纹滤波器的幅频特性，并且是近似最佳一致逼近的基函数。
- 库内：I 域的 Gauss 求积与 Chebyshev 逼近直接使用零点与递推；E 域的 Sturm–Liouville 本征问题和球坐标下的分离变量以这些函数为本征函数；B 域把终止的超几何函数降阶为具名多项式；M 域的正交多项式回归使用同一递推。

**接口与结果**

每个族一个节点，参数是次数、族参数（ $\alpha$、 $\beta$、 $\lambda$、 $m$）和自变量。显式非负整数次数且族参数为精确数时，结果是展开后的精确多项式表达式，等级为 `Exact`；也可以显式请求保留未展开的节点（拟定选项），供高次数时避免稠密展开。次数为负整数或非整数是 `OutsideDomain` 错误；族参数超出正交性条件（例如 $\alpha \le -1$）时多项式仍有定义，节点可以构造，但正交性规则不适用并在结果中注明。连带 Legendre 函数的自变量在 $[-1, 1]$ 之外是域错误。数值求值返回 `NumericResult`，递推路径为 `Certified`。零点不是全集列出的函数，由求根接口在显式请求时给出。

**前置条件**

cas/F16（显式次数展开的结果是函数表达式中的多项式）、cas/F18、cas/F19（级数与正交性积分的连接规则）、cas/F20（归一化因子中的阶乘与二项式系数）；X2。数值部分只需要区间算术与 A1 的三角函数；与超几何函数的恒等式依赖 A7，与 $\Gamma$ 的归一化依赖 A3。零点的精确隔离不属于本子功能的交付内容，由 I 域复用已有的实根隔离能力。

**工程要点**

建议顺序：Legendre、Chebyshev、Hermite 的显式展开与递推求值；Laguerre、Gegenbauer、Jacobi（带参数）；连带 Legendre 函数；球谐函数。陷阱：Condon–Shortley 相位与两种 Hermite 标准化的混用；连带 Legendre 函数在 $x = \pm 1$ 处的 $\sqrt{1 - x^2}$；高次数展开的系数位长增长很快（Chebyshev 的首项系数是 $2^{n-1}$），展开前要预检输出规模；符号族参数下的展开会产生大的有理函数系数，应保持节点。计费点：每步递推和每次精度重试；次数上限受请求的指数与节点限额约束。

**验证方法**

独立答案：Rodrigues 公式逐次求导得到的多项式与递推结果比较；Chebyshev 多项式对照 $\cos(n \arccos(x))$；正交性用现有的精确多项式定积分验证（Legendre 可完全精确，带权的族用恒等式或数值求积）；端点值、奇偶性、导数关系； $C_n^{(1/2)} = P_n$、 $C_n^{(1)} = U_n$、 $P_n^{(0,0)} = P_n$ 的族间一致性；与 A7 的终止 $\mathstrut_2F_1$、 $\mathstrut_1F_1$ 互校。球谐函数验证正交归一与共轭关系。必须覆盖的反例：负次数、非整数次数、 $m \gt n$、区间外的连带 Legendre 函数、相位约定不同导致的符号差、极高次数的资源拒绝。

### A11 形式函数与保持算子

**功能描述**

本子功能提供三类对象：未定义的形式函数符号，按自变量位置定义的导数算子，以及作为表达式节点的未求值积分、求和、乘积与极限。它们不引入任何新的数学函数，而是让表达式能够谈论"某个未知函数及其导数"和"一个尚未算出的积分"。

| 对象 | 含义 | 绑定变量 | 可施加的运算 |
| --- | --- | --- | --- |
| 形式函数 $f$ | 显式声明的函数符号，带元数、每个自变量位置的数域（实、复、整数）、值域和光滑性等级；没有定义体 | 无 | 作用于自变量得到 $f(u_1, \ldots, u_k)$；代入；被具体函数替换 |
| 导数算子 | 对第 $j$ 个自变量位置求导若干次后得到的新形式函数，记作 $D_j f$；一元时写作 $f'$、 $f''$ | 无 | 链式法则 $d/dx \thinspace f(u, v) = D_1 f(u, v) u' + D_2 f(u, v) v'$；高阶与混合偏导 |
| 未求值积分 | 不定积分 $\int g \thinspace dx$ 与定积分 $\int_a^b g \thinspace dx$ | 积分变量 | 对其变量求导、对参数求导、代入自由变量、显式请求求值 |
| 未求值求和 | $\sum_{k=a}^b g$，上限可以是无穷 | 求和指标 | 有限和逐项求导、代入、显式请求求值 |
| 未求值乘积 | $\prod_{k=a}^b g$，上限可以是无穷 | 乘积指标 | 有限乘积对参数求导、代入、显式请求求值 |
| 未求值极限 | $\lim_{x \to a} g$，带方向 | 极限变量 | 代入自由变量、显式请求求值 |

现有实现已有两种相关节点：对表达式的形式导数 `derivative(表达式, 变量, 阶)` 与未求值代入 `substitute(...)`（`src/symbolic/functions.rs`、`docs/features/symbolic/functions.md`），它们表示"某条规则在这里无法判定"，继续保留。新增的导数算子按自变量位置定义，这一区别是本子功能的核心，也是必须引入它的原因。现有节点记录的是"某个表达式对某个变量名求导若干次"；而 $f(x^2)$ 对 $x$ 求导的结果是 $2x f'(x^2)$，其中 $f'(x^2)$ 是 $f$ 的导函数在 $x^2$ 处的值。把它写成 `derivative(f(x^2), x, 1)` 只是把原问题原样保留，没有分离出因子 $2x$；写成 `derivative(f(t), t, 1)` 再代入 $t = x^2$，则要靠未求值代入节点来表达"在某点取值"，每多一层复合就多一层嵌套，结构相等也不再反映数学相等。多元情形同样如此： $u(x^2, xy)$ 对 $x$ 的导数是 $2x D_1 u(x^2, xy) + y D_2 u(x^2, xy)$，其中 $D_1 u$ 与 $D_2 u$ 没有可供引用的变量名。按位置的导数算子把"对哪个位置求导"与"在何处取值"分开记录，链式法则才能写成封闭的形式。

规则如下。形式函数必须先声明，未声明的名称仍是语法错误。混合偏导的次序只在声明的光滑性足以保证可交换（二阶连续可微）时才规范化，否则保留书写次序。不定积分节点对其积分变量求导还原为被积函数。定积分节点对参数求导按 Leibniz 法则 $d/dx \thinspace \int_{a(x)}^{b(x)} g(x, t) \thinspace dt = g(x, b) b' - g(x, a) a' + \int_a^b \partial g/\partial x \thinspace dt$ 进行，并把被积函数及其偏导数连续这一条件记入结果；有限和对参数逐项求导；有限乘积对参数求导给出对数导数形式 $(\prod g) \sum g'/g$，并把各因子非零记入条件。反常积分、无穷和与无穷乘积的逐项求导需要一致收敛，不自动进行，保持为形式导数。上限小于下限的乘积是空乘积，值为 1，与现有空和为 0 的约定（`docs/features/symbolic/limits-series-sums.md`）配套。代入只替换自由出现并避免捕获绑定变量。构造保持节点时不尝试求值；求值是显式请求，失败时节点原样返回并带未求值状态。形式函数没有数值，含形式函数的表达式做数值求值时状态为不可判定，不猜测。

**示例**

```text
f(x^2) 对 x 的导数（f 为一元形式函数）        → 2*x*f'(x^2)
f(x)*g(x) 对 x 的二阶导数                     → f''(x)*g(x) + 2*f'(x)*g'(x) + f(x)*g''(x)
u(x, y) 的 ∂/∂x 再 ∂/∂y（u 声明为二阶连续可微） → 与先 ∂/∂y 再 ∂/∂x 规范化为同一节点
∫_0^x f(t) dt 对 x 的导数（f 连续）            → f(x)
把 y(x) 替换为 exp(-x) 后计算 y'(x) + y(x)     → 0
在 ∫_0^x f(t) dt 中代入 x := t                 → ∫_0^t f(s) ds（绑定变量被重命名）
∫ sin(sin(x)) dx                              → 保持未求值的积分节点
Π_(k=1)^n (1 + x/k) 对 x 的导数               → (Π_(k=1)^n (1 + x/k))*Σ_(k=1)^n 1/(k + x)，条件：各因子非零
Π_(k=1)^0 g(k)                                → 1（空乘积）
u(x^2, x*y) 对 x 的导数（u 为二元形式函数）    → 2*x*D_1 u(x^2, x*y) + y*D_2 u(x^2, x*y)
h(x)（h 未声明）                               → 语法错误
```

**理论基础**

形式函数及其导数的代数是微分代数（Ritt 1950；Kolchin 1973）：在带导子的环上添加微分不定元 $y$，得到以 $y, y', y'', \ldots$ 为变量的微分多项式环。这给出两个直接可用的结论。其一，系数为有理函数的微分多项式有规范形，判断两个这样的表达式是否相等是可判定的；一旦混入初等函数，相等判定退回到一般的判零问题。其二，全导数是射流变量上的一阶算子 $\partial/\partial x + \sum y_{k+1} \partial/\partial y_k$，链式法则、乘积法则和高阶导数都是它的展开。复合函数的高阶导数由 Faà di Bruno 公式给出： $n$ 阶导数是 $f^{(k)}(g(x))$ 与 $g$ 的各阶导数的 Bell 多项式之积的和，项数随 $n$ 的分拆数增长，这是表达式膨胀的来源。混合偏导可交换的充分条件是二阶偏导连续（Schwarz 定理），所以规范化必须以声明的光滑性为前提，不能无条件进行。

绑定变量的处理依据 $\lambda$ 演算：只差绑定变量名的两个节点表示同一对象（ $\alpha$ 等价），代入必须避免捕获。实现上可以用 de Bruijn（1972）的无名表示，或在构造时把绑定变量规范重命名，使 $\alpha$ 等价的节点结构相等。现有用户函数在代入前已对形式参数做重命名（`docs/features/environment/user-functions.md`），保持节点沿用同一思路。求和与乘积节点互为对偶：乘积的对数是对数的和，但 $\log(\prod g) = \sum \log(g)$ 只在各因子为正实数时无条件成立，一般情形相差 $2\pi i$ 的整数倍，所以两种节点分别保留，互换归 B 域的带守卫变换。

把导数与移位放在同一框架下的是 Ore 代数：导数算子满足 $D x = x D + 1$，移位算子满足 $S n = (n+1) S$，线性微分方程与线性递推方程都是斜多项式环中的元素（Ore 1933；Bronstein 与 Petkovšek 1996）。这说明为什么同一套形式函数机制同时服务于微分方程与递推方程。

本子功能是 E 域和 D 域递推方程的前提，原因有四点。第一，输入：`docs/features/equations/differential-equations.md` 写明现有 `OdeProblem` 只接受按类型给出的结构化系数，没有任意导数方程的解析器；E 域要接受 `y''(x) + p(x)*y'(x) + q(x)*y(x) = r(x)` 这样的通用写法，方程中的 $y$ 必须是形式函数， $y'$ 必须是导数算子作用的结果。递推方程中的未知数列 $a(n)$ 是整数自变量的形式函数， $a(n+1)$、 $a(n+2)$ 是它在移位自变量上的作用。第二，分类：判断方程的阶、是否线性、系数是否依赖因变量，是对形式函数及其各阶导数的出现方式做模式分析，没有区分"未知函数"与"普通符号"的表示就无从做起。第三，验证：把候选解代回方程，是把形式函数替换为具体表达式并让所有导数算子作用其上，再判零；这一泛函代入是 E 域代回残差与 D 域解的验证的共同操作。第四，结果：通解中的任意函数（一阶偏微分方程的解 $F(x - ct)$）、未能化为闭式的求积（现有 `OdeStatus::Quadrature` 以独立的 `IntegralResult` 列表保存）、级数解的系数数列和递推解的生成函数 $\sum a(n) x^n$，都需要以形式函数或保持节点的形式留在表达式内部，才能被继续求导、代入和化简。

**实际应用**

- 教学：用抽象的 $f$、 $g$ 演示链式法则、乘积法则与隐函数求导；写出尚未计算的积分与求和，再分步求值。
- 物理推导：对 Lagrange 量 $L(q, q', t)$ 求变分导数得到 Euler–Lagrange 方程，需要形式函数 $q(t)$ 与对自变量位置的偏导。
- 按教科书的写法输入微分方程和递推关系，例如 Fibonacci 递推 `a(n+2) = a(n+1) + a(n)`。
- 库内：E 域的方程输入、分类与代回；D 域的递推方程及其与生成函数的互换；C 域的求和与乘积算法在无法给出闭式时返回保持节点，能给出时把有限乘积写成 $\Gamma$ 函数之比（A3）；C 域的隐函数求导、对参数求导、变分导数，以及积分变换的导数规则（ $f'(t)$ 的 Laplace 变换为 $s F(s) - f(0)$，其中 $F$ 与 $f(0)$ 都要求形式函数）；H 域带未知分量的向量场。

**接口与结果**

形式函数是环境中的一种拥有式值（拟定 `Value::FormalFunction`），由显式声明操作创建（拟定 `Operation::Formal`），记录名称、元数、各自变量位置的数域、值域和光滑性等级；它与用户函数（现有 `Value::Callable`）是两种不同的绑定，同一作用域内不能同名，未声明而调用仍是语法错误。表达式层新增作用节点、按位置的导数节点和积分、求和、乘积、极限四种保持节点（拟定，均为 `FunctionExpression` 的内部节点种类），绑定变量以规范形式存储。

拟定操作：`FunctionExpression::substitute_function(函数, 形式参数, 替换体, c)` 做泛函代入；`FunctionExpression::evaluate_held(c)` 对保持节点显式求值，返回新表达式和状态（拟定 `HeldStatus`，含 `Evaluated`、`PartiallyEvaluated`、`Unevaluated`）；现有 `IntegralResult`、`DefiniteIntegral`、`SumResult`、`LimitResult` 在未求值状态下可显式转换为保持节点，反之亦然；乘积没有现有的结果类型，保持节点是它目前唯一的表示，求值算法与对应的结果类型归 C 域。元数不符、声明冲突和积分变量出现在自身上下限中的输入是错误；规则不适用、条件未证实和求值失败是状态。结构相等对 $\alpha$ 等价的节点成立；数学相等仍是带 `Context` 的显式判断并返回三值结果。

**前置条件**

cas/F16（现有形式导数、未求值代入与假设）、cas/F19（带未求值状态的分析结果）、cas/F21（ODE 结果中的求积）、cas/F22（用户函数的绑定与重命名机制）；X2（形式函数与登记函数共用名称空间）。不依赖 X3，也不依赖本域其他子功能，可以最先开始。

**工程要点**

建议顺序：形式函数的声明与作用节点；按位置的导数节点与链式法则；泛函代入；带绑定变量的积分、求和、乘积、极限节点；与现有分析结果的互转；保持节点的求导规则。陷阱：混淆"对位置求导"与"对变量求导"；代入时的变量捕获；无条件交换混合偏导；Faà di Bruno 展开的项数膨胀，应在展开前按阶数预检并沿用现有对求导阶数的上限；保持节点嵌套时节点数与字节数要递归计入限额。现有语法要求显式乘号，`f(x)` 只能是函数作用，不与乘法混淆。计费点：每次链式展开、每次代入遍历和每次显式求值。

**验证方法**

核心性质是交换图：先对形式表达式求导再把形式函数替换为具体函数，与先替换再求导，两条路径的结果必须相等；用多组具体函数（多项式、指数、三角）做性质测试。其他测试： $\alpha$ 等价节点的结构相等；Leibniz 法则对照数值积分的数值差商；Faà di Bruno 展开对照逐次求导；已知解代回微分方程与递推方程得到零（例如 Fibonacci 通项公式代回递推）；保持节点与分析结果往返转换后不变；有限乘积的对数导数规则用显式展开的小乘积对照。必须覆盖的反例：会发生捕获的代入、未声明光滑性的混合偏导不得交换、反常积分的参数求导保持形式、含零因子的乘积求导（对数导数形式的条件不满足）、空乘积、未声明名称、元数错误、含形式函数表达式的数值求值。

## 参考文献

通用手册、数值方法与独立参考实现见 [A 域详细文档的参考文献](a-functions.md#参考文献)。

**Bessel 族（A5）**

- Watson，《A Treatise on the Theory of Bessel Functions》，第二版，1944。
- F. W. J. Olver，"Error analysis of Miller's recurrence algorithm"，1964。
- Gautschi，"Computational aspects of three-term recurrence relations"，1967。
- Temme，"On the numerical evaluation of the modified Bessel function of the third kind"，1975。
- Amos，"Algorithm 644: A portable package for Bessel functions of a complex argument and nonnegative order"，1986。
- Thompson 与 Barnett，"Coulomb and Bessel functions of complex arguments and order"，1986。

**椭圆函数（A6）**

- Carlson，"Computing elliptic integrals by duplication"，1979；"Numerical computation of real or complex elliptic integrals"，1995。
- Bulirsch，"Numerical calculation of elliptic integrals and elliptic functions"，1965。
- Byrd 与 Friedman，《Handbook of Elliptic Integrals for Engineers and Scientists》，第二版，1971。
- Johansson，"Numerical evaluation of elliptic functions, elliptic integrals and modular forms"，2018。

**超几何族（A7）**

- Slater，《Generalized Hypergeometric Functions》，1966。
- Luke，《The Special Functions and Their Approximations》，1969。
- Johansson，"Computing hypergeometric functions rigorously"，2019。
- Pearson、Olver 与 Porter，"Numerical methods for the computation of the confluent and Gauss hypergeometric functions"，2017。
- Adamchik 与 Marichev，"The algorithm for calculating integrals of hypergeometric type functions and its realization in REDUCE system"，1990。
- Roach，"Hypergeometric function representations"，1996；"Meijer G function representations"，1997。
- Prudnikov、Brychkov 与 Marichev，《Integrals and Series》第三卷，英译本 1990。

**ζ 与多重对数（A8）**

- Edwards，《Riemann's Zeta Function》，1974。
- Borwein，"An efficient algorithm for the Riemann zeta function"，2000。
- Johansson，"Rigorous high-precision computation of the Hurwitz zeta function and its derivatives"，2015。
- Lewin，《Polylogarithms and Associated Functions》，1981。
- Wood，"The computation of polylogarithms"，技术报告，1992。
- Harvey，"A multimodular algorithm for computing Bernoulli numbers"，2010。

**Lambert W（A9）**

- Corless、Gonnet、Hare、Jeffrey 与 Knuth，"On the Lambert W function"，1996。
- Jeffrey、Hare 与 Corless，"Unwinding the branches of the Lambert W function"，1996。
- Fritsch、Shafer 与 Crowley，"Algorithm 443: Solution of the transcendental equation w e^w = x"，1973。
- Johansson，"Computing the Lambert W function in arbitrary-precision complex interval arithmetic"，2020。

**正交多项式（A10）**

- Szegő，《Orthogonal Polynomials》，第四版，1975。
- Gautschi，《Orthogonal Polynomials: Computation and Approximation》，2004。
- Clenshaw，"A note on the summation of Chebyshev series"，1955。
- Golub 与 Welsch，"Calculation of Gauss quadrature rules"，1969。
- Koekoek、Lesky 与 Swarttouw，《Hypergeometric Orthogonal Polynomials and Their q-Analogues》，2010。

**形式函数与保持算子（A11）**

- Ritt，《Differential Algebra》，1950。
- Kolchin，《Differential Algebra and Algebraic Groups》，1973。
- Ore，"Theory of non-commutative polynomials"，1933。
- Bronstein 与 Petkovšek，"An introduction to pseudo-linear algebra"，1996。
- de Bruijn，"Lambda calculus notation with nameless dummies"，1972。
- P. J. Olver，《Applications of Lie Groups to Differential Equations》，第二版，1993（射流空间与全导数算子）。
