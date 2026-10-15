# CAS 目标域 A：函数库与特殊函数

整理日期：2026-10-13（America/Los_Angeles）。本文与 [A 域特殊函数族](a-special-functions.md) 一起展开 [CAS 目标功能全集](../../../plans/cas-target-scope.md#a-函数库与特殊函数) 中 A 域的每个子功能：功能描述、示例、理论基础、实际应用、接口与结果、前置条件、工程要点和验证方法。本文包含域概览、域内共同约定、A1–A4、域内依赖与建议顺序、未纳入本域的内容和参考文献；A5–A11 在后者展开。A 域公式较多，超出 GitHub 对单份文档的公式渲染上限，因此分为两份。纳入范围以全集文档为准；本文是候选研究，不代表算法已被采纳或任何功能已验收。文献按作者、题名和年份给出，整理时没有逐一在线核对版本与链接。实现现状依据 `casxi-cas` 的 `main@d87d2bc5`。

## 域概览

本域把 `casxi-cas` 的函数集合从八个初等函数扩展为科学计算所需的完整函数库：补全初等函数，加入取整、阶跃与 $\delta$ 等离散和分布函数，加入 $\Gamma$、误差与指数积分、Bessel、椭圆、超几何、 $\zeta$ 与多重对数、Lambert W 各族和经典正交多项式，并提供形式函数与保持算子。全集文档规定每个函数必须同时交付六项内容：符号节点及其定义域与分支割线；精确特殊值与对称、反射恒等式；对自变量的导数；级数或渐近展开；带包络的任意精度数值求值；与积分、求和、方程求解的连接规则。六项缺一不算完成，因为它们互相制约：只有节点而没有数值求值的函数不能绘图也不能抽查，只有数值而没有导数的函数进不了微积分，割线约定只写在一处时符号结果与数值结果会互相矛盾。

对用户而言，本域决定计算器能把答案写成什么。 $\exp(-x^2)$ 的原函数、方程 $x e^x = 2$ 的解、Bessel 方程的解、非整数的阶乘、正态分布的尾概率，在没有相应函数时只能保持未求值或退回纯数值。对库内而言，本域是 C、D、E、M 四个域的结果容器，也是 B 域特殊函数恒等式和 I 域求积节点、Chebyshev 逼近的对象来源：C 域的积分与求和算法把结果写成误差函数、指数积分、椭圆积分、超几何函数以及 $\psi$ 与 $\zeta$；D 域的超越方程反解需要 Lambert W 和各反函数的分支信息；E 域的二阶线性方程化为 Bessel、Airy 与超几何型，方程本身的输入又依赖形式函数；M 域的分布函数以 $\Gamma$、Beta 和误差函数族为硬前提。

当前基础有四块，均出自实现仓库的契约文档和源码。其一，`docs/features/symbolic/functions.md` 规定 `FunctionExpression` 域的函数语法只有 `sin`、`cos`、`tan`、`exp`、主值 `log`、`sqrt`、`rootn`、`abs`、常数 `pi` 与 `i`、`piecewise`，以及只在实数域定义的 `asin`、`acos`、`atan`；未知函数名是语法错误。函数名在 `src/symbolic/functions/parser.rs` 中以固定匹配写死，节点种类是 `src/symbolic/functions.rs` 中的私有枚举，函数调用只有一元形式。其二，`docs/features/numerics/elementary-enclosures.md` 与 `docs/features/numerics/evaluation.md` 给出这些函数在 `RealBall` 与 `ComplexBall` 上的包络内核（两者名为球，实际是二进有理端点的区间和由两个区间构成的矩形；指数的缩放与平方还原、对数的 $z = (m-1)/(m+1)$ 级数、反正切的约化、正弦余弦的 Taylor 多项式）和 `NumericResult` 的状态模型。其三，`docs/features/algebra/integers.md` 提供非负整数的阶乘、排列数与二项式系数，并声明不含负上标的广义二项式系数。其四，`docs/features/symbolic/integration.md` 与 `docs/features/symbolic/limits-series-sums.md` 的积分、定积分、求和与极限结果可以处于未求值状态，`src/symbolic/functions.rs` 中已有形式导数 `derivative(...)` 与未求值代入 `substitute(...)` 两种节点；但没有形式函数符号，也没有任何特殊函数，`docs/features/symbolic/integration.md` 明确写明其他特殊函数的积分保持未求值。

与其他域的分工如下。本域只自动应用无条件成立的恒等式（特殊值、奇偶性、显式整数或半整数参数的化简）；依赖假设的变换、特殊函数之间的降阶与目标改写属于 [B 域](b-simplification.md)。本域为每个函数登记"哪些积分、求和与方程以它为结果"的连接规则，产生这些结果的算法属于 [C 域](c-symbolic-calculus.md)、[D 域](d-equations.md) 与 [E 域](e-differential-equations.md)。数论函数与组合数归 [F 域](f-algebra-number-theory.md)，分布对象归 [M 域](m-statistics.md)，通用数值求积与序列加速归 [I 域](i-numerical-approximation.md)。

函数注册表 X2 与特殊函数数值内核 X3 是本域的两项横切前提，详细设计见 [横切前置工程](x-cross-cutting.md)。本文只引用它们的职责：X2 保存每个函数的六项元数据并管理名称；X3 提供区间算术下级数、渐近展开、递推与连分式的求值框架，并逐项给出截断与舍入误差界。各子功能的"理论基础"说明每个函数在哪个参数区域使用哪种算法，这些是对 X3 的需求，不是另一套实现。

## 域内共同约定

- **标量域**：自变量与函数值是有限复数。无穷大不是值；极点与对数奇点在定义域之外。精确自变量落在奇点上是域错误 `OutsideDomain`；符号自变量把"不在奇点上"记入结果的定义域条件，沿用 `docs/features/symbolic/functions.md` 中化简不抹去原定义域的规则。
- **六项内容**：每个登记函数都具备概览所列的六项内容，由 X2 的测试强制逐项存在；缺少数值求值器或导数规则的函数不能登记。
- **主值与割线**：多值函数只提供主值，割线位置采用 NIST DLMF 的通行约定。DLMF 把割线上的点看作上下两侧各取一值；库需要单一取值，规定为：每个函数登记一个主值表达式，其中的 $\log$、 $\sqrt{\cdot}$ 与幂一律取辐角 $(-\pi, \pi]$ 的主值，割线上的值就是该表达式的值。这与现有 `log` 和主值根式的约定一致。对直接定义的函数，结果满足逆时针连续，即绕有限分支点逆时针到达割线时连续：沿实轴向左延伸的割线取上半平面一侧的极限；从有限点沿实轴向右延伸的割线取下半平面一侧的极限；沿虚轴向上延伸的割线取右半平面一侧的极限，向下延伸的取左半平面一侧的极限。由倒数复合定义的反函数以复合式为准，其方向逐函数列在 A1，个别与上述几何描述不同。库使用精确算术，没有带符号的零，割线上的取值不依赖零的符号。
- **闭式的分支安全**：登记的每条恒等式和闭式必须在所登记的割线约定下处处成立，或者带明确的适用范围。主值下 $\sqrt{1/z}$ 与 $1/\sqrt{z}$ 在负实轴上相差一个符号， $\sqrt{ab}$ 与 $\sqrt{a} \sqrt{b}$ 也不恒等；手册中只在割线外成立的写法不能照抄，必须改成处处成立的形式或加上范围。
- **三处一致**：同一约定同时用于精确特殊值、级数展开和数值求值。数值自变量的包络跨越割线时，结果必须同时覆盖两侧的值（现有 `log` 已这样处理，见 `docs/features/numerics/elementary-enclosures.md`）；这种结果可能在任何精度下都不收敛，状态如实报告。
- **其他分支**：只通过显式分支参数给出（A9 的分支号），不提供隐含的"全部分支"对象。
- **自动恒等式**：构造节点时只应用无条件成立的规则：精确特殊值、奇偶性、显式整数与半整数参数的闭式。任何需要假设或会改变定义域的变换都不自动执行。
- **导数**：对自变量的导数在解析区域内给出闭式；割线和奇点处沿用现有做法，保留形式导数并附带离开割线的条件。对参数（阶、指标、上下参数）的导数没有闭式时返回保持形式，不报错。非全纯函数（复数部件、取整、绝对值）只对已知为实的变量求导。
- **数值结果与保证等级**：沿用 `NumericResult` 与 `ComplexBall`，包络、达到的精度和状态分开报告。截断误差与舍入误差都有严格界时等级为 `Certified`；任何一步只有误差估计时整个结果降为 `Estimated`，并且不得在后续运算中升级。精确特殊值的等级是 `Exact`。现有 `NumericMethod` 只有 `Evaluation`、`Bisection`、`Integration` 三个变体，不足以说明结果出自哪种算法；按 X3 的设计，`NumericMethod` 增加标明算法的变体（收敛级数、渐近展开、递推、连分式、变换后求值），`NumericResult` 增加保证等级访问器（均为拟定），下文各子功能所说的"回显算法区域"都指前者。
- **错误与状态**：资源超限、取消、超时、非法输入和已知的域外自变量是错误。精度上限内未达到目标（`InsufficientPrecision`）、定义域或分支无法判定（`IndeterminateDomain`）、迭代上限（`IterationLimit`）以及保持未求值，是结果里的状态。
- **无隐含约定**：同一名称在文献中有多种定义的函数（阶跃函数在原点的取值、取整的中点规则、取模的符号、椭圆积分的模与参数、Fresnel 积分的归一化、Hermite 多项式的两种标准化、Condon–Shortley 相位、Bernoulli 数 $B_1$ 的符号）必须用不同的登记名称或显式参数区分，并在结果中回显所用变体。全集文档的"无隐含约定"适用于本域并点名了椭圆积分的模与参数，这里把它具体化到上述各函数；反余切的两种实数约定见 A1。
- **角度**：函数自变量与反函数的值以弧度为准。角度制是请求设置，只作用于解析与显示层，不改变节点语义，与 L 域的约定一致。
- **名称**：函数名由 X2 注册表管理，未登记名称仍是语法错误；形式函数必须显式声明（A11）。本文出现的登记名称、类型名和字段名都是拟定。
- **环境层与入口**：新函数不引入新的值类型，表达式仍是 `Value::Function`，数值结果仍是 `Value::Numeric`，分别经现有的 `Operation::Function` 与 `Operation::Numeric` 到达；只有 A11 的形式函数声明需要新增值与操作。库、一次性命令行和交互环境三个入口随同一任务交付，显示文本不用于传递值。

## 子功能

A1–A4 在下文展开，A5–A11 见 [A 域特殊函数族](a-special-functions.md)。

### A1 初等函数补全

**功能描述**

补全正割、余割、余切三个三角函数，六个双曲函数，全部六个三角函数与六个双曲函数的反函数及其复主值，并加入二元反正切、任意底对数和幂的分支约定。现有的 `asin`、`acos`、`atan` 只在实数域定义，本子功能把它们延拓为复主值函数。

正向函数都是亚纯函数，没有割线；六个直接定义的反函数的主值、割线和割线上的取值如下表，其中 $\log$ 与 $\sqrt{\cdot}$ 都取主值。

| 函数 | 主值定义 | 割线与极点 | 割线上的取值 | 导数 |
| --- | --- | --- | --- | --- |
| $\sec z$、 $\csc z$、 $\cot z$ | $1/\cos z$、 $1/\sin z$、 $\cos z/\sin z$ | 无割线； $\sec$ 在 $z = \pi(n + 1/2)$、 $\csc$ 与 $\cot$ 在 $z = \pi n$ 有单极点 | 不适用 | $\sec z \tan z$、 $-\csc z \cot z$、 $-\csc^2 z$ |
| $\sinh z$、 $\cosh z$、 $\tanh z$ | $(e^z - e^{-z})/2$、 $(e^z + e^{-z})/2$、 $\sinh z/\cosh z$ | 无割线； $\tanh$ 在 $z = i\pi(n + 1/2)$ 有极点 | 不适用 | $\cosh z$、 $\sinh z$、 $1 - \tanh^2 z$ |
| $\coth z$、 $\mathop{\mathrm{sech}} z$、 $\mathop{\mathrm{csch}} z$ | $1/\tanh z$、 $1/\cosh z$、 $1/\sinh z$ | 无割线；分母零点处为极点 | 不适用 | $-\mathop{\mathrm{csch}}\nolimits^2 z$、 $-\mathop{\mathrm{sech}} z \tanh z$、 $-\mathop{\mathrm{csch}} z \coth z$ |
| $\arcsin z$ | $-i \log(iz + \sqrt{1 - z^2})$ | 实轴上 $(-\infty, -1)$ 与 $(1, +\infty)$ | $x \gt 1$： $\pi/2 - i \log(x + \sqrt{x^2 - 1})$； $x \lt -1$： $-\pi/2 + i \log(-x + \sqrt{x^2 - 1})$ | $1/\sqrt{1 - z^2}$ |
| $\arccos z$ | $\pi/2 - \arcsin z$ | 同 $\arcsin$ | $x \gt 1$： $i \log(x + \sqrt{x^2 - 1})$； $x \lt -1$： $\pi - i \log(-x + \sqrt{x^2 - 1})$ | $-1/\sqrt{1 - z^2}$ |
| $\arctan z$ | $(\log(1 + iz) - \log(1 - iz))/(2i)$ | 虚轴上 $(i, +i\infty)$ 与 $(-i\infty, -i)$ | $\arctan(iy) = \mathop{\mathrm{sign}}(y) \pi/2 + (i/2) \log((y + 1)/(y - 1))$， $\lvert y \rvert \gt 1$ | $1/(1 + z^2)$ |
| $\mathop{\mathrm{arcsinh}} z$ | $\log(z + \sqrt{1 + z^2})$ | 虚轴上 $(i, +i\infty)$ 与 $(-i\infty, -i)$ | $\mathop{\mathrm{arcsinh}}(iy) = \mathop{\mathrm{sign}}(y) (\log(\lvert y \rvert + \sqrt{y^2 - 1}) + i\pi/2)$， $\lvert y \rvert \gt 1$ | $1/\sqrt{1 + z^2}$ |
| $\mathop{\mathrm{arccosh}} z$ | $2 \log(\sqrt{(z + 1)/2} + \sqrt{(z - 1)/2})$ | 实轴上 $(-\infty, 1)$ | $-1 \le x \lt 1$： $i \arccos(x)$； $x \lt -1$： $\log(-x + \sqrt{x^2 - 1}) + i\pi$ | $1/(\sqrt{z - 1} \sqrt{z + 1})$ |
| $\mathop{\mathrm{arctanh}} z$ | $(\log(1 + z) - \log(1 - z))/2$ | 实轴上 $(-\infty, -1)$ 与 $(1, +\infty)$ | $x \gt 1$： $\log((x + 1)/(x - 1))/2 - i\pi/2$； $x \lt -1$： $\log((x + 1)/(x - 1))/2 + i\pi/2$ | $1/(1 - z^2)$ |

$\arcsin$、 $\arccos$、 $\mathop{\mathrm{arcsinh}}$、 $\mathop{\mathrm{arccosh}}$ 在分支点取有限值； $\arctan$ 在 $z = \pm i$、 $\mathop{\mathrm{arctanh}}$ 在 $z = \pm 1$ 是对数奇点，不在定义域内。

其余六个反函数按 DLMF 由倒数复合定义，割线上的取值由复合式决定，把 $1/x$ 代入上表的显式公式即得。

| 函数 | 定义 | 割线与奇点 | 割线上取哪一侧的极限 | 导数 |
| --- | --- | --- | --- | --- |
| $\mathop{\mathrm{arccot}} z$ | $\arctan(1/z)$ | 虚轴上 $(-i, i)$； $\pm i$ 是对数奇点；0 处按定义没有值 | $(0, i)$ 上取左侧， $(-i, 0)$ 上取右侧 | $-1/(1 + z^2)$ |
| $\mathop{\mathrm{arcsec}} z$ | $\arccos(1/z)$ | 实轴上 $(-1, 1)$；0 是奇点 | $(0, 1)$ 上取上侧， $(-1, 0)$ 上取下侧 | $1/(z^2 \sqrt{1 - 1/z^2})$ |
| $\mathop{\mathrm{arccsc}} z$ | $\arcsin(1/z)$ | 同 $\mathop{\mathrm{arcsec}}$ | 同 $\mathop{\mathrm{arcsec}}$ | $-1/(z^2 \sqrt{1 - 1/z^2})$ |
| $\mathop{\mathrm{arccoth}} z$ | $\mathop{\mathrm{arctanh}}(1/z)$ | 实轴上 $(-1, 1)$； $\pm 1$ 是对数奇点；0 处按定义没有值 | $(0, 1)$ 上取上侧， $(-1, 0)$ 上取下侧 | $1/(1 - z^2)$ |
| $\mathop{\mathrm{arcsech}} z$ | $\mathop{\mathrm{arccosh}}(1/z)$ | 实轴上 $(-\infty, 0)$ 与 $(1, +\infty)$；0 是奇点 | 两段都取下侧 | $-1/(z^2 \sqrt{1/z - 1} \sqrt{1/z + 1})$ |
| $\mathop{\mathrm{arccsch}} z$ | $\mathop{\mathrm{arcsinh}}(1/z)$ | 虚轴上 $(-i, i)$；0 是奇点 | 同 $\mathop{\mathrm{arccot}}$ | $-1/(z^2 \sqrt{1 + 1/z^2})$ |

有三点需要写入契约。其一，按这一定义实轴上的 $\mathop{\mathrm{arccot}}$ 在 0 处间断， $x \lt 0$ 时取负值（ $\mathop{\mathrm{arccot}}(-1) = -\pi/4$）；值域取 $(0, \pi)$ 的另一种通行约定不提供，需要时写成 $\pi/2 - \arctan(x)$。其二， $\mathop{\mathrm{arccot}}$ 与 $\mathop{\mathrm{arccoth}}$ 在 $z = 0$ 处是否补充取值要单独写明。其三， $\mathop{\mathrm{arcsech}}$ 在负实轴上取下侧极限，这是复合定义的结果，与域内约定中对割线方向的几何描述不同，以复合定义为准。

二元反正切 $\mathop{\mathrm{atan2}}(y, x)$ 对不同时为零的实数 $y$、 $x$ 取 $x + iy$ 的辐角，值域 $(-\pi, \pi]$，在负 $x$ 轴上取 $\pi$，偏导数为 $x/(x^2 + y^2)$ 与 $-y/(x^2 + y^2)$。任意底对数定义为 $\log(z)/\log(b)$，要求 $z$ 非零且 $b$ 不为 0 和 1。幂沿用现有定义 $z^w = \exp(w \log(z))$（ $z$ 非零）及 $0^0 = 1$ 的精确约定。契约明确列出不成立的幂对数恒等式： $(z^a)^b = z^{ab}$、 $\log(z^w) = w \log(z)$、 $(zw)^a = z^a w^a$ 都只在条件下成立，一般情形的修正项由展开数 $K(z) = \lceil (\mathop{\mathrm{Im}} z - \pi)/(2\pi) \rceil$ 给出， $\log(e^z) = z - 2\pi i K(z)$。

特殊值与恒等式： $\sec 0 = 1$、 $\sec(\pi/3) = 2$、 $\csc(\pi/6) = 2$、 $\cot(\pi/4) = 1$、 $\cot(\pi/2) = 0$，其余有理半周角处的值沿用现有 `sin`、`cos`、`tan` 的特殊值表； $1 + \tan^2 z = \sec^2 z$ 与 $1 + \cot^2 z = \csc^2 z$ 在公共定义域内成立； $\sinh 0 = 0$、 $\cosh 0 = 1$、 $\sinh(ix) = i \sin x$、 $\cosh(ix) = \cos x$、 $\sec(ix) = \mathop{\mathrm{sech}} x$、 $\cot(ix) = -i \coth x$； $\arcsin 1 = \pi/2$、 $\arccos(-1) = \pi$、 $\arctan 1 = \pi/4$、 $\mathop{\mathrm{arcsec}} 2 = \pi/3$、 $\mathop{\mathrm{arccsc}} 2 = \pi/6$、 $\mathop{\mathrm{arccosh}} 1 = 0$、 $\mathop{\mathrm{arccosh}}(-1) = i\pi$、 $\mathop{\mathrm{arcsinh}} 1 = \log(1 + \sqrt{2})$。 $\sec$、 $\cosh$、 $\mathop{\mathrm{sech}}$ 是偶函数； $\csc$、 $\cot$、 $\sinh$、 $\tanh$、 $\arcsin$、 $\arctan$、 $\mathop{\mathrm{arcsinh}}$、 $\mathop{\mathrm{arctanh}}$ 是奇函数，后四个反函数的奇性在割线上也成立，可以自动应用。共轭对称 $f(\overline{z}) = \overline{f(z)}$ 在割线上不成立，不自动应用。

级数： $\sec z = \sum_{n \ge 0} (-1)^n E_{2n} z^{2n}/(2n)!$（ $\lvert z \rvert \lt \pi/2$）； $\cot z = \sum_{n \ge 0} (-1)^n 2^{2n} B_{2n} z^{2n-1}/(2n)!$ 与 $\csc z = \sum_{n \ge 0} (-1)^{n+1} 2 (2^{2n-1} - 1) B_{2n} z^{2n-1}/(2n)!$（ $0 \lt \lvert z \rvert \lt \pi$），后两者是从 $1/z$ 开始的 Laurent 级数，系数来自 A8 的 Bernoulli 数与 Euler 数。连接规则：在不含极点的实区间上 $\int \sec x \thinspace dx = \mathop{\mathrm{arctanh}}(\sin x)$、 $\int \csc x \thinspace dx = -\mathop{\mathrm{arctanh}}(\cos x)$、 $\int \cot x \thinspace dx = \log \lvert \sin x \rvert$、 $\int dx/\sqrt{1 + x^2} = \mathop{\mathrm{arcsinh}} x$、 $\int dx/(1 - x^2) = \mathop{\mathrm{arctanh}} x$（ $\lvert x \rvert \lt 1$）；方程 $\sin z = a$、 $\cosh z = a$ 等的反解以这里的主值加周期参数表示。

复延拓会改变现有行为。按 `docs/features/symbolic/functions.md`，`asin` 与 `acos` 的定义域是 $[-1, 1]$，`atan` 的定义域是实数，复延拓不受支持，越界自变量（例如 `asin(2)`）是域错误。本子功能交付后，复模式下 `asin(2)` 是复数 $\pi/2 - i \log(2 + \sqrt{3})$。这是随复数域模式（[O 域](o-language-workflow.md) 的 O8）切换的带版本语义变更：实模式保持现有契约，越界仍是域错误，新增的反函数在实模式下同样只接受使结果为实数的自变量；复模式采用本节的复主值。模式是请求的输入并在结果中回显，不是全局状态。

**示例**

```text
sec(pi/3)              → 2
cot(pi/4)              → 1
csc(0)                 → 域错误 OutsideDomain（极点）
sinh(0)                → 0
cosh(i*pi)             → -1
asin(2)                → 复模式：pi/2 - i*log(2 + sqrt(3))；实模式：域错误（现有行为）
acsc(1/2)              → 复模式：pi/2 - i*log(2 + sqrt(3))
asec(2)                → pi/3
acot(-1)               → -pi/4
acosh(-1)              → i*pi
atanh(2)               → log(3)/2 - i*pi/2
atan(2*i)              → pi/2 + i*log(3)/2
asech(-2)              → 2*i*pi/3
atan2(-1, -1)          → -3*pi/4
rootn(-8, 3)           → 1 + i*sqrt(3)（主值，不是 -2）
log(exp(3*i*pi))       → i*pi（不化简为 3*i*pi）
atanh(1)               → 域错误 OutsideDomain（对数奇点）
atan2(0, 0)            → 域错误 OutsideDomain
```

**理论基础**

主值表达式的选取遵循 Kahan（1987）的原则：每个反函数用主值 $\log$ 与 $\sqrt{\cdot}$ 的一个固定表达式定义，割线及割线上的取值由该表达式自动确定，六个直接定义的反函数由此满足逆时针连续。表达式不能随意改写： $\mathop{\mathrm{arccosh}}$ 若写成 $\log(z + \sqrt{z^2 - 1})$，会在整条虚轴上产生多余的间断，导数也不能写成 $1/\sqrt{z^2 - 1}$；同理 $\sqrt{1 - 1/z^2}$ 不能改写成 $\sqrt{z^2 - 1}/z$。Corless、Davenport、Jeffrey 与 Watt（2000）系统比较了各手册与系统的定义并给出一致的选择，倒数型反函数取复合定义，与 DLMF 4.23 节和 4.37 节一致；展开数（Corless 与 Jeffrey 1996）把依赖分支的恒等式写成处处成立的形式，是 B 域带守卫变换的依据。

数值求值复用现有的 `exp`、`log`、`sqrt`、`atan`、`sin`、`cos` 包络内核。 $\sec$、 $\csc$、 $\cot$ 由 $\sin$、 $\cos$ 的包络取倒数或相除得到：分母包络不含 0 时结果是严格包络；分母包络含 0 时无法排除极点，状态为不可判定。靠近极点时函数值与条件数同时增大，输出包络的相对宽度约为输入宽度除以到极点的距离，只能靠细化输入收敛。双曲函数由指数给出； $\sinh$ 在 $\lvert x \rvert$ 很小时两项相消，相对误差放大约 $1/\lvert x \rvert$ 倍，此时改用 Maclaurin 级数（尾项被首个省略项的几何级数界住）或按 $\log_2(1/\lvert x \rvert)$ 增加保护位。复自变量用分量公式 $\sinh(x + iy) = \sinh x \cos y + i \cosh x \sin y$。

反函数直接对主值表达式做区间运算，并消除三处相消： $\mathop{\mathrm{arcsinh}}$ 在负实部一侧利用奇性，在 0 附近用 $\log(1 + t)$ 形式 $\mathop{\mathrm{arcsinh}} x = \log(1 + x + x^2/(1 + \sqrt{1 + x^2}))$； $\mathop{\mathrm{arctanh}} x = \log(1 + 2x/(1 - x))/2$； $\mathop{\mathrm{arccosh}}$ 在 1 附近导数无界，输入包络宽度为 $r$ 时输出宽度约为 $\sqrt{r}$ 量级，只能靠细化精确输入来收敛。倒数型反函数先对自变量取倒数再调用对应内核；自变量包络含 0 时倒数无界，状态为不可判定。级数截断界与现有内核同一模式：余项不超过 $2^{-w-4}$（ $w$ 为工作位数），舍入误差在区间内单独累积。

割线处理分两种情况：精确有理或代数自变量是否落在割线上可以用精确符号判定，落在割线上时直接使用上表的显式公式；自变量的包络与割线相交时，取两侧值的并包络。`atan2` 复用复对数内核中已有的按象限验证的辐角计算。复反正弦与反余弦在分支点和大模附近的条件数分析见 Hull、Fairgrieve 与 Tang（1994、1997）；高精度初等函数的复杂度见 Brent（1976）。

**实际应用**

- 三角学与测量：`sec`、`csc`、`cot` 是教材中的标准函数，计算器需要按书写形式接受和显示；Mercator 投影的纵坐标是 $\int \sec \varphi \thinspace d\varphi = \mathop{\mathrm{arcsinh}}(\tan \varphi) = \mathop{\mathrm{arctanh}}(\sin \varphi)$；平行平板大气模型中的大气质量是 $\sec \theta$（ $\theta$ 为天顶角）。
- 悬链线 $y = a \cosh(x/a)$ 的垂度与弧长、传输线方程中的 $\cosh(\gamma l)$ 与 $\sinh(\gamma l)$（ $\gamma$ 为复传播常数）、狭义相对论的快度 $\mathop{\mathrm{arctanh}}(v/c)$。
- $\mathop{\mathrm{atan2}}$ 用于直角坐标到极坐标的转换、相量的辐角和航向角计算；任意底对数用于 pH 值、分贝和以 2 为底的信息量。
- 库内：C 域的三角有理式积分以 $\sec$、 $\csc$、 $\cot$ 及反双曲函数为结果；D 域反解 $\sin z = 2$、 $\cosh x = a$ 需要复主值与分支结构；B 域的三角与指数形式互换以这里登记的主值表达式为准；A6 的椭圆函数在模为 0 或 1 时退化到本子功能的函数；A8 的 Bernoulli 数与 Euler 数给出 $\cot$、 $\csc$、 $\sec$ 的级数系数。

**接口与结果**

新函数是 `FunctionExpression` 的节点，经 X2 登记名称（拟定 `sec`、`csc`、`cot`、`sinh`、`asinh`、`acot`、`atan2` 等）。`sec`、`csc`、`cot` 登记为独立节点并保留书写形式，不在构造时改写为 `sin`、`cos` 的倒数；两种形式的互换是 B 域的显式变换。现有调用节点只有一元形式，需要扩展为带参数列表的调用（拟定）；二元反正切和任意底对数是首批多元函数。

复数域模式是求值请求的输入。在 O8 交付之前，由函数表达式构造与求值请求上的显式选项承担同一职责（拟定），因此 O8 不是硬前置；选项缺省时保持现有的实数域行为，避免已验收的结果因升级而改变。实模式下奇次根取实根的行为如果需要，必须是另一个具名节点，不能改变 `rootn` 的主值语义。

数值入口仍是 `FunctionExpression::approximate`，返回 `NumericResult`；这些函数的包络都有严格界，等级为 `Certified`。极点、对数奇点和 `atan2(0, 0)` 处的精确自变量是 `OutsideDomain` 错误；包络包含奇点或无法判定是否在割线上时状态为 `IndeterminateDomain`；跨割线的宽包络在精度上限仍未达标时为 `InsufficientPrecision` 并保留包络。割线上的导数保持为形式导数，条件形式沿用现有的 `offcut(...)` 并推广为各函数登记的割线谓词（拟定）。

**前置条件**

cas/F16（函数表达式、假设与条件）、cas/F18（包络内核与 `NumericResult`）、cas/F19（级数与积分连接规则接入现有结果类型）、cas/F13 与 cas/F14（精确代数自变量的符号判定和割线上的精确取值）；X2。不依赖本域其他子功能的数值部分，级数系数用到 A8 的 Bernoulli 数与 Euler 数；X3 只在共用区间算术框架时相关。复数域模式的正式入口由 O8 提供。

**工程要点**

建议顺序：`sec`、`csc`、`cot`（只需现有内核）；双曲函数；反双曲与复反三角（共用 `log` 与 `sqrt` 的表达式）；倒数型反函数；`atan2`；任意底对数与幂约定的契约文本。陷阱有六个： $\mathop{\mathrm{arccosh}}$ 的表达式与导数；`asin` 等延拓带来的兼容性变化，必须随模式切换并有回归测试证明实模式下的现有行为不变； $\sec$、 $\csc$、 $\cot$、 $\tanh$、 $\coth$ 等的极点要在定义域条件中保留，化成倒数形式后不能丢； $\mathop{\mathrm{arccot}}$ 的两种实数约定和它在 0 处的取值；倒数型反函数的割线方向来自复合式而不是几何规则， $\mathop{\mathrm{arcsech}}$ 的负实轴尤其容易写错；含 $\sqrt{\cdot}$ 的导数公式不能做 $\sqrt{a/b} = \sqrt{a}/\sqrt{b}$ 一类改写。预算检查点与现有内核相同，每个级数项计费一次，提高保护位的重试共用同一请求额度。每个函数的表驱动测试都要包含割线两侧和割线上的点。

**验证方法**

独立答案来自高精度参考（实现仓库已固定的 mpmath 环境可直接复用）与本节表中的显式公式。性质测试包括 $1 + \tan^2 z = \sec^2 z$、 $1 + \cot^2 z = \csc^2 z$、 $\cosh^2 z - \sinh^2 z = 1$、 $\sin(\arcsin z) = z$（处处成立）、 $\arcsin(\sin z) = z$（只在主值带内成立，带外必须不等）、 $\sec(\mathop{\mathrm{arcsec}} z) = z$、三个 Laurent 或 Taylor 级数的系数对照 A8、原函数求导回代、导数与数值差商的比较，以及在割线两侧取逐步缩小的偏移检验单侧极限与割线取值的一致性。模式切换单独测试：同一输入在实模式与复模式下的结果、回显的模式字段，以及缺省选项下现有测试全部不变。必须覆盖的反例：跨割线的包络、 $\mathop{\mathrm{arctanh}}(1)$ 与 $\arctan(i)$、 $\csc(0)$ 与 $\sec(\pi/2)$、 $\mathop{\mathrm{arccosh}}(0) = i\pi/2$（不是实数）、 $\mathop{\mathrm{arccot}}$ 在 0 两侧、 $\mathop{\mathrm{arcsech}}(-2)$、底为 1 的对数、 $\log(\exp(z))$ 在 $\mathop{\mathrm{Im}} z$ 超出 $(-\pi, \pi]$ 时不等于 $z$。

### A2 离散与分布函数

**功能描述**

本子功能包含三类对象。第一类是实变量的分段常数与分段线性函数：取整族、符号函数、取模与最值。第二类是复数部件。第三类是阶跃函数、Dirac $\delta$ 及其导数、Cauchy 主值分布和 Kronecker $\delta$。前两类是逐点定义的普通函数； $\delta$ 与主值分布是分布，只通过对检验函数的作用定义，在奇点处没有逐点的值，这一区别贯穿接口。

| 函数 | 定义与定义域 | 间断或不可导处 | 特殊值与恒等式 | 导数 |
| --- | --- | --- | --- | --- |
| $\lfloor x \rfloor$、 $\lceil x \rceil$ | 实数 $x$；不超过 $x$ 的最大整数； $\lceil x \rceil = -\lfloor -x \rfloor$ | 整数点； $\lfloor x \rfloor$ 右连续， $\lceil x \rceil$ 左连续 | $\lfloor n \rfloor = n$； $\lfloor x + n \rfloor = \lfloor x \rfloor + n$（ $n$ 为整数） | 非整数点为 0；整数点保持形式导数 |
| $\mathop{\mathrm{trunc}}(x)$、 $\mathop{\mathrm{frac}}(x)$、 $\mathop{\mathrm{round}}(x)$ | $\mathop{\mathrm{trunc}}(x) = \mathop{\mathrm{sign}}(x) \lfloor \lvert x \rvert \rfloor$； $\mathop{\mathrm{frac}}(x) = x - \lfloor x \rfloor$，值域 $[0, 1)$；`round` 的中点规则是节点的显式属性 | 整数点或半整数点 | $x = \lfloor x \rfloor + \mathop{\mathrm{frac}}(x)$ | 分段给出 |
| $\mathop{\mathrm{sign}}(z)$ | $z/\lvert z \rvert$（ $z$ 非零）， $\mathop{\mathrm{sign}}(0) = 0$ | $z = 0$ | 实数时取 $-1$、 $0$、 $1$； $\mathop{\mathrm{sign}}(z) \lvert z \rvert = z$ | 实变量非零处为 0 |
| $x \bmod y$ | 实数 $x$、 $y$， $y$ 非零； $x - y \lfloor x/y \rfloor$ | $x/y$ 为整数处 | 结果与 $y$ 同号； $(-7) \bmod 3 = 2$ | 对 $x$ 的偏导在连续点为 1 |
| $\min$、 $\max$ | 有限个实自变量 | 自变量相等处不可导 | $\max(a, b) + \min(a, b) = a + b$ | 分段给出 |
| $\mathop{\mathrm{Re}} z$、 $\mathop{\mathrm{Im}} z$、 $\overline{z}$、 $\arg z$ | 任意有限复数； $\arg z$ 取值 $(-\pi, \pi]$， $z$ 非零 | $\arg z$ 在负实轴间断，负实轴上取 $\pi$ | $z = \mathop{\mathrm{Re}} z + i \mathop{\mathrm{Im}} z$； $\overline{\overline{z}} = z$ | 非全纯，只对实变量求导 |
| 阶跃 $H(x)$ | 实数 $x$； $x \lt 0$ 为 0， $x \gt 0$ 为 1；原点取值是节点的显式属性 | $x = 0$ | 原点取 $1/2$ 时 $H(x) = (1 + \mathop{\mathrm{sign}}(x))/2$ 处处成立 | 分布意义下为 $\delta(x)$ |
| $\delta(x)$、 $\delta^{(n)}(x)$ | 分布： $\int \delta^{(n)}(x - a) f(x) \thinspace dx = (-1)^n f^{(n)}(a)$ | 支集为 $\lbrace 0 \rbrace$ | $\delta(-x) = \delta(x)$； $x \delta(x) = 0$； $\delta(ax) = \delta(x)/\lvert a \rvert$（ $a$ 为非零实数） | $\delta^{(n+1)}(x)$ |
| 主值分布 $\mathop{\mathrm{pv}}(1/x)$ 及其导数 | 分布：作用于检验函数 $\varphi$ 得 $\int_0^\infty (\varphi(x) - \varphi(-x))/x \thinspace dx$，即 $\int \varphi(x)/x \thinspace dx$ 的 Cauchy 主值 | 奇点在 $x = 0$； $x$ 非零处与 $1/x$ 一致 | $\mathop{\mathrm{pv}}(1/(-x)) = -\mathop{\mathrm{pv}}(1/x)$； $x \mathop{\mathrm{pv}}(1/x) = 1$； $\mathop{\mathrm{pv}}(1/(ax)) = \mathop{\mathrm{pv}}(1/x)/a$（ $a$ 为非零实数）； $\log \lvert x \rvert$ 的分布导数是 $\mathop{\mathrm{pv}}(1/x)$ | $n$ 阶导数为 $(-1)^n n! \mathop{\mathrm{fp}}(1/x^{n+1})$， $\mathop{\mathrm{fp}}$ 是 Hadamard 有限部分 |
| Kronecker $\delta(i, j)$ | $i = j$ 时为 1，否则为 0 | 不适用 | $\delta(i, j) = \delta(j, i)$； $\sum_j \delta(i, j) f(j) = f(i)$（ $i$ 在求和范围内） | 不适用 |

取模采用向下取整的定义，与 `docs/features/algebra/integers.md` 中正模数下剩余落在 $[0, m)$ 的规范一致；按截断取整定义的取余是另一个具名函数。除数为 0 是域错误。取整族与取模只接受实自变量，复自变量不定义。

$\delta(x)$ 在 $x$ 非零时逐点为 0，在原点没有值，保持未求值。分布之间的乘积（ $\delta(x)^2$、 $H(x) \delta(x)$）在 Schwartz 理论中没有定义，库不为其赋值，保持为未求值乘积。复合 $\delta(g(x))$ 只在 $g$ 的零点全部为单根且可求出时展开为 $\sum \delta(x - x_i)/\lvert g'(x_i) \rvert$。筛选性质 $\int f(x) \delta(x - c) \thinspace dx$ 在 $c$ 位于积分区间内部时为 $f(c)$，在区间外为 0，恰在端点时保持未求值，除非调用方显式选择端点约定（C 域的 Laplace 变换使用包含原点的下限）。

Cauchy 主值分布 $\mathop{\mathrm{pv}}(1/x)$ 把 $1/x$ 在原点的不可积奇性正则化为分布：它作用于检验函数 $\varphi$ 的结果是 $\int \varphi(x)/x \thinspace dx$ 的 Cauchy 主值，即 $\varepsilon \to 0^+$ 时在 $\lvert x \rvert \gt \varepsilon$ 上积分的极限。 $x$ 非零处它与 $1/x$ 逐点一致，在原点没有值。它与 $\delta$ 由 Sokhotski–Plemelj 公式相联系：把 $1/(x \pm i\varepsilon)$ 在 $\varepsilon \to 0^+$ 时的分布极限记作 $1/(x \pm i0)$，则 $1/(x + i0) = \mathop{\mathrm{pv}}(1/x) - i\pi \delta(x)$， $1/(x - i0) = \mathop{\mathrm{pv}}(1/x) + i\pi \delta(x)$；两式相加减得到 $\mathop{\mathrm{pv}}(1/x) = (1/(x + i0) + 1/(x - i0))/2$ 与 $\delta(x) = (1/(x - i0) - 1/(x + i0))/(2\pi i)$。它的 $n$ 阶导数登记为同一节点的高阶形式，等于 $(-1)^n n! \mathop{\mathrm{fp}}(1/x^{n+1})$，一阶导数是 $-\mathop{\mathrm{fp}}(1/x^2)$；把它写成普通函数 $-1/x^2$ 是错误的，后者在原点不可积，不是分布。

主值分布支持的运算限于以下几种，其余情形保持未求值。

- 线性组合，以及实仿射自变量 $\mathop{\mathrm{pv}}(1/(ax + b))$（ $a$ 为非零实数）的平移与缩放。
- 与光滑函数相乘： $f(x) \mathop{\mathrm{pv}}(1/x) = (f(x) - f(0))/x + f(0) \mathop{\mathrm{pv}}(1/x)$，其中第一项在原点的奇性可去。
- 求导，结果是高阶节点。
- 与普通函数在区间上积分：奇点在区间内部时，结果是被积函数除以 $x$ 的 Cauchy 主值积分，与 C 域的主值积分相连；奇点在端点时积分发散，不属于主值。
- Fourier 变换表中的条目（ $H$ 即 C 域记作 $\theta$ 的阶跃函数）：在 C 域记作 (1, -1) 的归一化下， $\mathcal{F}[H(t)] = \pi \delta(\omega) - i \mathop{\mathrm{pv}}(1/\omega)$、 $\mathcal{F}[\mathop{\mathrm{sign}}(t)] = -2i \mathop{\mathrm{pv}}(1/\omega)$、 $\mathcal{F}[\mathop{\mathrm{pv}}(1/t)] = -i\pi \mathop{\mathrm{sign}}(\omega)$；其他归一化由 C 域换算。

不支持与 $\delta$ 或奇点重合的另一个主值分布相乘、与非仿射函数复合以及复自变量。

**示例**

```text
floor(-7/2)                       → -4
ceil(-7/2)                        → -3
mod(-7, 3)                        → 2
mod(7, -3)                        → -2
sign(-3 + 4*i)                    → -3/5 + 4*i/5
arg(-1)                           → pi
floor(exp(pi*sqrt(163)))          → 262537412640768743（包络须细化到小数点后 12 位以上才能判定）
∫ f(x)*δ(x - 2) dx，区间 (0, 5)   → f(2)
H(x) 的分布导数                    → δ(x)
δ(x)^2                            → 保持未求值（分布乘积无定义）
x*pv(1/x)                         → 1
log(abs(x)) 的分布导数             → pv(1/x)
1/(x + i*0)                       → pv(1/x) - i*pi*δ(x)
pv(1/x) 在区间 (-1, 2) 上的积分     → log(2)
pv(1/x) 的导数                     → -fp(1/x^2)（不是 -1/x^2）
pv(1/x)*δ(x)                      → 保持未求值
mod(5, 0)                         → 域错误 OutsideDomain
```

**理论基础**

取整函数的恒等式与取模的定义依据 Graham、Knuth 与 Patashnik《Concrete Mathematics》；向下取整、截断与 Euclid 三种取模定义的比较见 Boute（1992）。取整的中点规则对应 IEEE 754 的几种舍入方向，现有 `round_rational` 已实现五种二进制舍入方式（`docs/features/numerics/evaluation.md`）。

精确自变量的取整是可判定的：有理数直接计算；实代数数用现有的隔离区间与精确排序同相邻整数比较。一般常数表达式只能用包络细化：包络不含整数时结果确定；真值恰为整数而表达式未被化简时，细化永不终止，这是常数判零问题（Richardson 1968）在取整上的表现，必须以预算和状态收场。 $\exp(\pi \sqrt{163})$ 的小数部分是 $0.99999999999925\ldots$，是检验精度自适应的标准用例。

$\delta$ 的语义依据 Schwartz 分布论：分布是检验函数空间上的连续线性泛函，导数由 $T'(\varphi) = -T(\varphi')$ 定义，因此 $H' = \delta$， $\delta^{(n)}$ 作用于检验函数给出 $(-1)^n \varphi^{(n)}(0)$。分布可以与光滑函数相乘，可以与单根光滑函数复合，但两个分布相乘一般没有定义（Schwartz 1954 的不可能性结果），这是库拒绝为 $\delta(x)^2$ 赋值的依据。阶跃函数在原点的取值有 $0$、 $1/2$、 $1$ 三种通行约定，分别对应左连续、与 Fourier 反演及符号函数一致、右连续（分布函数的习惯）；Laplace 变换对这一取值不敏感。Kronecker $\delta$ 是 Iverson 括号 $[i = j]$ 的特例（Knuth 1992），其求和筛选规则只在指标落在求和范围内时成立。

主值分布与有限部分的理论见 Gel'fand 与 Shilov 以及 Vladimirov 的教材。 $\mathop{\mathrm{pv}}(1/x)$ 是局部可积函数 $\log \lvert x \rvert$ 的分布导数，这给出不依赖极限过程的定义，并直接得到导数公式：对 $\log \lvert x \rvert$ 逐次求导得到的分布就是 Hadamard 有限部分，把 $\mathop{\mathrm{pv}}(1/x)$ 记作 $\mathop{\mathrm{fp}}(1/x)$，则 $\mathop{\mathrm{fp}}(1/x^n)$ 的导数是 $-n \mathop{\mathrm{fp}}(1/x^{n+1})$。Sokhotski–Plemelj 公式来自恒等式 $1/(x + i\varepsilon) = x/(x^2 + \varepsilon^2) - i\varepsilon/(x^2 + \varepsilon^2)$： $\varepsilon \to 0^+$ 时第一项趋于 $\mathop{\mathrm{pv}}(1/x)$，第二项中的 $\varepsilon/(x^2 + \varepsilon^2)$ 趋于 $\pi \delta(x)$。正负号容易记反，可以用阶跃函数的 Fourier 变换交叉核对： $H(t) e^{-\varepsilon t}$ 的变换是 $1/(\varepsilon + i\omega) = -i/(\omega - i\varepsilon)$，取极限并代入公式即得 $\pi \delta(\omega) - i \mathop{\mathrm{pv}}(1/\omega)$。乘积不满足结合律的经典例子是 $(\delta(x) x) \mathop{\mathrm{pv}}(1/x) = 0$ 而 $\delta(x) (x \mathop{\mathrm{pv}}(1/x)) = \delta(x)$，它说明不存在同时容纳 $\delta$、 $\mathop{\mathrm{pv}}(1/x)$ 与多项式的结合乘法。

数值求值没有级数可言，难点全在间断点：自变量包络不含间断点时结果精确；包含时取两侧值的并包络，状态为未收敛。 $\delta$ 的数值求值在包络不含 0 时精确为 0；主值分布及其导数在包络不含 0 时等于 $1/x$ 的相应导数 $(-1)^n n!/x^{n+1}$ 的包络。两者在包络含 0 时不可判定，精确的 0 是域错误。

**实际应用**

- 电路与控制：开关在 $t = 0$ 闭合用阶跃函数表示，冲激响应用 $\delta$ 表示；用 Laplace 变换求解阶跃响应时，结果需要以阶跃函数书写。
- 信号与物理：Hilbert 变换是与 $\mathop{\mathrm{pv}}(1/(\pi t))$ 的卷积，解析信号和单边带调制由它定义；因果系统频率响应的实部与虚部满足 Kramers–Kronig 色散关系，写成主值积分；散射理论中的 $1/(x \pm i0)$ 经 Sokhotski–Plemelj 公式拆成主值与 $\delta$ 两部分。
- 结构力学：梁上的集中力与分段分布载荷用奇异函数（Macaulay 括号）表示，其积分给出剪力与弯矩。
- 数字信号处理的量化与取整、星期与日期差的计算（N 域的日期算术用到 `floor` 与 `mod`）、计算器上的取整、小数部分、符号与取模命令。
- 库内：C 域的积分变换以阶跃、 $\delta$ 与主值分布为输入和输出，阶跃函数的 Fourier 变换必须用主值分布节点才能写出；C 域的主值积分与本节点的积分规则是同一对象的两种写法；B 域的分段与阶跃互换以这里的原点约定为准；H 域的张量缩并和 A10 的正交关系用 Kronecker $\delta$ 书写；M 域离散分布的分布函数含 `floor`；Q 域采样用注册表中的间断点元数据决定是否连线。

**接口与结果**

各函数是 `FunctionExpression` 节点。`round` 节点携带中点规则，阶跃节点携带原点取值（拟定枚举 `StepOrigin`，含 `Zero`、`Half`、`One`、`Unspecified`），两者都在显示和结果中回显。 $\delta$ 与主值分布节点各携带一个非负整数的导数阶数；主值分布的自变量必须是实仿射式，否则节点保持为未求值的复合。求导请求增加显式的导数语义选项（拟定 `DerivativeMode`，含 `Classical` 与 `Distributional`）：现有契约声明不提供分布导数，默认仍是逐点导数并在间断点保留形式导数；选择分布语义时 $H$ 的导数是 $\delta$， $\mathop{\mathrm{sign}}$ 的导数是 $2\delta$。

数值结果：精确可判定的输入等级为 `Exact`；包络跨越间断点时返回并包络，状态为 `InsufficientPrecision`； $\delta$ 与主值分布在含 0 的包络上为 `IndeterminateDomain`。比较与整数性判断沿用三值 `Truth`。除数为零、取整的复自变量是 `OutsideDomain` 错误；分布乘积和端点处的筛选是未求值状态，不是错误。

**前置条件**

cas/F16（分段函数、条件与假设）、cas/F13（实代数数的精确排序）、cas/F18、cas/F19（定积分结果类型，筛选与主值积分规则接入其中）、cas/F20（整数取模的规范一致）；X2。 $\delta$ 与主值分布的积分和变换连接规则由 C 域消费，本子功能只登记规则。

**工程要点**

建议顺序：取整族、符号、取模、最值与复数部件；阶跃与 Kronecker $\delta$；最后是 $\delta$ 及其导数、主值分布和分布语义的求导选项。陷阱：Sokhotski–Plemelj 公式的正负号，以及把 $\mathop{\mathrm{pv}}(1/x)$ 的导数写成普通函数 $-1/x^2$；非精确输入在整数点附近的取整；把 `abs`、`sign`、`H` 互相自动改写会丢失原点约定，只能在约定相容时进行； $\delta(g(x))$ 遇到重根时公式失效，必须保持未求值。提高精度以判定取整的循环每次重试计费，受保护位上限约束；不能为了得到确定结果而在上限处猜测。

**验证方法**

有理与代数输入的独立答案用精确算术另行计算。恒等式测试： $\lfloor x \rfloor + \lceil -x \rceil = 0$、 $x = y \lfloor x/y \rfloor + (x \bmod y)$、 $\max + \min$ 等于两数之和、 $\mathop{\mathrm{sign}}(z) \lvert z \rvert = z$。 $\delta$ 的筛选性质用宽度递减的 Gauss 型近似核与数值求积对照； $H' = \delta$ 通过 Laplace 变换对 $1/s$ 与 $1$ 的关系交叉验证。主值分布用三组独立计算核对：取小的 $\varepsilon$ 对 $\varphi(x)/(x \pm i\varepsilon)$ 做数值积分，对照主值积分加减 $i\pi \varphi(0)$；把导数转移到检验函数上，核对一阶、二阶导数与有限部分的关系；用 Gauss 型检验函数配对验证 $\mathcal{F}[H]$、 $\mathcal{F}[\mathop{\mathrm{sign}}]$、 $\mathcal{F}[\mathop{\mathrm{pv}}(1/t)]$ 三个变换对。必须覆盖的反例：端点处的 $\delta$ 与端点处的主值奇点、 $\mathop{\mathrm{pv}}(1/x) \delta(x)$、 $\delta(x^2)$、分布乘积、真值为整数的超越表达式、三种原点约定下 $H(0)$ 的不同结果、负操作数下取模与取余的差别。

### A3 Γ 族

**功能描述**

本子功能包含 $\Gamma$ 函数、对数 $\Gamma$、digamma 与 polygamma、Beta、不完全 $\Gamma$ 与不完全 Beta 及其正则化形式和实反函数，以及阶乘与二项式系数的连续延拓。

| 函数 | 定义与定义域 | 奇点与割线 | 特殊值与恒等式 | 导数 |
| --- | --- | --- | --- | --- |
| $\Gamma(z)$ | $\int_0^\infty t^{z-1} e^{-t} \thinspace dt$（ $\mathop{\mathrm{Re}} z \gt 0$），由 $\Gamma(z+1) = z \Gamma(z)$ 延拓 | 亚纯； $z = -n$（ $n$ 为非负整数）是单极点，留数 $(-1)^n/n!$；无割线、无零点 | $\Gamma(n+1) = n!$； $\Gamma(1/2) = \sqrt{\pi}$； $\Gamma(n+1/2) = (2n)! \sqrt{\pi}/(4^n n!)$； $\Gamma(z) \Gamma(1-z) = \pi/\sin(\pi z)$； $\Gamma(2z) = 2^{2z-1} \Gamma(z) \Gamma(z+1/2)/\sqrt{\pi}$ | $\Gamma(z) \psi(z)$ |
| $\ln\Gamma(z)$ | 正实轴上等于 $\log(\Gamma(x))$ 的解析延拓 | 割线 $(-\infty, 0]$，取上侧极限；负非整数 $x$ 处虚部为 $\pi \lfloor x \rfloor$ | $\ln\Gamma(1) = \ln\Gamma(2) = 0$；一般不等于 $\log(\Gamma(z))$ | $\psi(z)$ |
| $\psi(z)$、 $\psi^{(m)}(z)$ | $\psi = \Gamma'/\Gamma$； $\psi^{(m)}$ 是其 $m$ 阶导数， $m$ 为非负整数 | 非正整数处为极点；无割线 | $\psi(1) = -\gamma$； $\psi(1/2) = -\gamma - 2 \log(2)$； $\psi(z+1) = \psi(z) + 1/z$； $\psi(1-z) - \psi(z) = \pi \cot(\pi z)$； $\psi^{(1)}(1) = \pi^2/6$； $m \ge 1$ 时 $\psi^{(m)}(z) = (-1)^{m+1} m! \thinspace \zeta(m+1, z)$ | $\psi^{(m+1)}(z)$ |
| $B(a, b)$ | $\Gamma(a) \Gamma(b)/\Gamma(a+b)$ | 继承 $\Gamma$ 的极点 | $B(a, b) = B(b, a)$； $B(1/2, 1/2) = \pi$； $B(2, 3) = 1/12$ | 对 $a$： $B(a, b) (\psi(a) - \psi(a+b))$ |
| $\Gamma(a, z)$、 $\gamma(a, z)$ | $\Gamma(a, z) = \int_z^\infty t^{a-1} e^{-t} \thinspace dt$； $\gamma(a, z) = \Gamma(a) - \Gamma(a, z)$ | 对 $z$ 的割线 $(-\infty, 0]$，取上侧极限； $a$ 为正整数时是 $z$ 的整函数 | $\Gamma(1, z) = e^{-z}$； $\Gamma(1/2, z) = \sqrt{\pi} \mathop{\mathrm{erfc}}(\sqrt{z})$； $\Gamma(0, z) = E_1(z)$； $\Gamma(a+1, z) = a \Gamma(a, z) + z^a e^{-z}$ | 对 $z$： $-z^{a-1} e^{-z}$；对 $a$ 保持形式 |
| $P(a, z)$、 $Q(a, z)$ | $\gamma(a, z)/\Gamma(a)$、 $\Gamma(a, z)/\Gamma(a)$ | 同上 | $P + Q = 1$； $P(1, z) = 1 - e^{-z}$ | 对 $z$： $z^{a-1} e^{-z}/\Gamma(a)$ 及其相反数 |
| $B_x(a, b)$、 $I_x(a, b)$ | $B_x = \int_0^x t^{a-1} (1-t)^{b-1} \thinspace dt$； $I_x = B_x/B(a, b)$；首要定义域 $0 \le x \le 1$、 $a \gt 0$、 $b \gt 0$ | 复延拓经 $B_x = (x^a/a) \mathstrut_2F_1(a, 1-b; a+1; x)$ 定义，割线继承 $x^a$ 与 $\mathstrut_2F_1$ | $I_x(a, b) = 1 - I_{1-x}(b, a)$； $I_{1/2}(2, 3) = 11/16$ | 对 $x$： $x^{a-1} (1-x)^{b-1}$ |
| 实反函数 | $P$ 与 $Q$ 对 $z$ 的反函数（ $a \gt 0$，概率分别在 $[0, 1)$ 与 $(0, 1]$ 内）； $I$ 对 $x$ 的反函数（概率在 $[0, 1]$ 内） | 实函数，无割线 | $a = 1$ 时 $P$ 的反函数为 $-\log(1 - p)$ | 设 $x$ 为 $P$ 的反函数值： $\Gamma(a) e^x x^{1-a}$ |
| 阶乘与二项式 | $z! = \Gamma(z+1)$； $k$ 为非负整数时 $\binom{z}{k} = z (z-1) \cdots (z-k+1)/k!$；一般为 $\Gamma(z+1)/(\Gamma(w+1) \Gamma(z-w+1))$ | 阶乘在负整数处为极点 | $\binom{1/2}{2} = -1/8$； $\binom{-1}{3} = -1$ | 经 $\psi$ 表示 |

二项式的上下参数同时落在 $\Gamma$ 的极点上时，各系统的约定不同，首批不赋值，保持未求值。显式整数与半整数自变量的 $\Gamma$、Beta 和不完全 $\Gamma$（ $a$ 为正整数时是指数乘多项式）按精确规则立即化简；负整数处的 $\Gamma$ 是域错误，不交给数值算法。

**示例**

```text
Γ(5)                   → 24
Γ(1/2)                 → sqrt(pi)
Γ(-1/2)                → -2*sqrt(pi)
ψ(1)                   → -γ（Euler 常数）
B(2, 3)                → 1/12
Γ(3, 2)                → 10*exp(-2)
binom(1/2, 2)          → -1/8
I_(1/2)(2, 3)          → 11/16
lnΓ(-5/2) 的虚部        → -3*pi
Γ(-3)                  → 域错误 OutsideDomain（极点）
```

**理论基础**

$\Gamma$ 与 $\ln\Gamma$ 的任意精度求值分四个区域。显式整数与半整数用闭式。 $\lvert z \rvert$ 足够大时用 Stirling 级数 $\ln\Gamma(z) = (z - 1/2) \log(z) - z + \log(2\pi)/2 + \sum_{k=1}^{n-1} B_{2k}/(2k (2k-1) z^{2k-1}) + R_n(z)$。这是渐近级数，最小项约为 $e^{-2\pi \lvert z \rvert}$，所以达到 $p$ 位二进制精度需要 $\lvert z \rvert$ 不小于约 $0.11 p$。自变量不够大时先用递推 $\Gamma(z) = \Gamma(z+r)/(z (z+1) \cdots (z+r-1))$ 上移，乘积用二分法计算。 $\mathop{\mathrm{Re}} z$ 为负或较小时用反射公式，极点附近的奇性完全由 $\sin(\pi z)$ 承担。余项界取自 DLMF 5.11(ii)：实正 $z$ 时余项不超过首个省略项且同号；复 $z$ 时再乘以 $\sec^{2n}(\mathop{\mathrm{ph}}(z)/2)$，其中 $\mathop{\mathrm{ph}}$ 表示辐角，这给出可直接用于 `Certified` 结果的严格界。 $\ln\Gamma$ 的主分支必须由 Stirling 级数与递推中各 $\log$ 的和构成，不能对 $\Gamma$ 取对数（Hare 1997）。Lanczos（1964）与 Spouge（1994）近似面向固定精度：Spouge 公式有简单的先验误差界但系数相消严重，Lanczos 系数需为每个精度预先计算且没有简单的误差公式（Pugh 2004 的分析），它们属于 X6 的机器浮点路径，不用于任意精度路径。

$\psi$ 与 $\psi^{(m)}$ 使用同构的渐近级数、递推上移和反射公式；有理自变量的 $\psi$ 由 Gauss 的 digamma 定理给出闭式。所需的 Bernoulli 数来自 A8 并缓存。

不完全 $\Gamma$ 按自变量与参数的相对大小分区： $\lvert z \rvert$ 小于约 $\lvert a \rvert + 1$ 时用收敛级数 $\gamma(a, z) = e^{-z} z^a \sum_{k \ge 0} z^k/(a (a+1) \cdots (a+k))$； $\lvert z \rvert$ 较大时对 $\Gamma(a, z)$ 用 Legendre 连分式或渐近展开 $z^{a-1} e^{-z} \sum (a-1) (a-2) \cdots (a-k)/z^k$； $a$ 与 $z$ 同时很大且接近时用 Temme（1979）的一致渐近展开，其主项是 $\mathop{\mathrm{erfc}}(\eta \sqrt{a/2})/2$， $\eta$ 由 $\eta^2/2 = \lambda - 1 - \log(\lambda)$、 $\lambda = z/a$ 确定。 $P$ 与 $Q$ 中较小的一个直接计算，另一个取补；绝不能用 1 减去接近 1 的量得到尾概率。不完全 Beta 用 DiDonato 与 Morris（1992）的连分式，在 $x \lt (a+1)/(a+b+2)$ 时收敛快，否则先用对称关系交换参数。连分式的严格截断界不易得到；需要 `Certified` 等级时改走超几何表示，用 Johansson（2019）对 $\mathstrut_1F_1$、 $U$ 与 $\mathstrut_2F_1$ 级数给出的尾项界。

实反函数利用单调性：先由 DiDonato 与 Morris（1986）的近似给出初值，再做 Newton 或 Halley 迭代；最终包络由端点处 $P(a, x) - p$ 的符号相反来证明，与现有括区求根的证书模式相同。

**实际应用**

- 计算器上的非整数阶乘（ $(1/2)! = \sqrt{\pi}/2$）、 $n$ 维球体积 $\pi^{n/2}/\Gamma(n/2 + 1)$。
- 统计： $\chi^2$ 分布函数是 $P(k/2, x/2)$，Poisson 分布函数是 $Q(k+1, \lambda)$，二项分布函数是 $I_{1-p}(n-k, k+1)$， $t$ 分布与 $F$ 分布的分布函数由 $I_x$ 给出；分位数需要实反函数。M 域的分布库和假设检验的 p 值全部建立在这里。
- 库内：C 域的 Mellin 型积分与 Beta 积分以 $\Gamma$ 和 Beta 为结果；求和 $\sum 1/(k + a)$ 的结果是 $\psi$，有限乘积的结果是 $\Gamma$ 的比；A7 的级数系数是 $\Gamma$ 的比（Pochhammer 符号）；A4、A5、A8 的多个函数是不完全 $\Gamma$ 的特例或以 $\Gamma$ 为归一化因子。

**接口与结果**

各函数是 `FunctionExpression` 节点；正则化与非正则化形式是不同节点，互相不自动改写。数值求值返回 `NumericResult` 与保证等级：Stirling、收敛级数和超几何路径为 `Certified`；只经连分式或一致渐近展开而没有严格界的路径为 `Estimated`，并在结果中回显所用算法区域（拟定字段）。实反函数的结果附带括区证书；概率参数超出定义域是 `OutsideDomain` 错误。极点处的精确自变量是错误，包含极点的包络是 `IndeterminateDomain`。整数阶乘与二项式的现有整数入口（`src/algebra/integer.rs`）保持不变，连续延拓是函数节点，两者在非负整数上取值一致。

**前置条件**

cas/F16、cas/F18、cas/F20（整数阶乘与二项式）；X2、X3；A8 的 Bernoulli 数（可先作为内部精确工具交付）、A1（反射公式中的三角函数与对数）、A4（`erfc` 用于半整数特例与一致渐近展开）。大精度下的二分乘积依赖 X8。

**工程要点**

建议顺序： $\Gamma$ 与 $\ln\Gamma$、 $\psi$ 与 polygamma、Beta、正则化不完全 $\Gamma$、不完全 Beta、实反函数、阶乘与二项式延拓。陷阱： $\ln\Gamma$ 与 $\log(\Gamma)$ 的分支差别；反射公式在整数附近的相消； $\Gamma$ 的值增长极快，应沿用整数阶乘已有的输出位长预检，并在自变量很大时引导使用 $\ln\Gamma$；浮点指数受 `max_integer_bits` 约束。计费点设在每个级数项、每步递推和每次精度重试；Bernoulli 数缓存计入存储限额。

**验证方法**

函数方程是不依赖外部参考的自检：在随机复点上检验递推、反射与倍元公式； $P + Q = 1$ 的两项分别独立计算； $I_x$ 的对称关系；反函数的往返 $P(a, P^{-1}(a, p)) = p$。相邻算法区域在重叠带内互相比较（级数对连分式、Stirling 对递推）。整数与半整数点对照精确闭式和整数阶乘。高精度参考取 mpmath 与 Arb。必须覆盖的反例： $\Gamma(0)$ 与负整数、 $\ln\Gamma(-5/2)$ 的虚部、极小的尾概率（例如 $Q(1/2, 50) = \mathop{\mathrm{erfc}}(\sqrt{50})$，约为 $1.5 \times 10^{-23}$，不得舍入为 0）、 $a$ 与 $z$ 同大的过渡区。

### A4 误差与指数积分族

**功能描述**

本子功能包含误差函数及其互补、虚自变量形式和实反函数，Fresnel 积分，指数积分 $\mathop{\mathrm{Ei}}$、 $E_1$ 与对数积分 $\mathop{\mathrm{li}}$，以及正弦、余弦、双曲正弦、双曲余弦积分。

| 函数 | 定义 | 割线与奇点 | 特殊值与恒等式 | 导数 |
| --- | --- | --- | --- | --- |
| $\mathop{\mathrm{erf}}(z)$ | $(2/\sqrt{\pi}) \int_0^z e^{-t^2} \thinspace dt$ | 整函数 | $\mathop{\mathrm{erf}}(0) = 0$；奇函数； $x \to +\infty$ 时趋于 1 | $(2/\sqrt{\pi}) e^{-z^2}$ |
| $\mathop{\mathrm{erfc}}(z)$ | $1 - \mathop{\mathrm{erf}}(z)$ | 整函数 | $\mathop{\mathrm{erfc}}(0) = 1$； $\mathop{\mathrm{erfc}}(-z) = 2 - \mathop{\mathrm{erfc}}(z)$ | $-(2/\sqrt{\pi}) e^{-z^2}$ |
| $\mathop{\mathrm{erfi}}(z)$ | $-i \mathop{\mathrm{erf}}(iz)$ | 整函数 | $\mathop{\mathrm{erfi}}(0) = 0$；奇函数 | $(2/\sqrt{\pi}) e^{z^2}$ |
| 实反函数 | $\mathop{\mathrm{erf}}$ 的反函数定义在 $(-1, 1)$； $\mathop{\mathrm{erfc}}$ 的反函数定义在 $(0, 2)$； $\mathop{\mathrm{erfi}}$ 的反函数定义在全实轴 | 实函数 | 在 0、1、0 处分别取 0 | 设 $y$ 为反函数值： $(\sqrt{\pi}/2) e^{y^2}$、 $-(\sqrt{\pi}/2) e^{y^2}$、 $(\sqrt{\pi}/2) e^{-y^2}$ |
| $S(z)$、 $C(z)$ | $\int_0^z \sin(\pi t^2/2) \thinspace dt$、 $\int_0^z \cos(\pi t^2/2) \thinspace dt$ | 整函数 | 奇函数； $x \to +\infty$ 时都趋于 $1/2$； $C(z) + i S(z) = ((1+i)/2) \mathop{\mathrm{erf}}((\sqrt{\pi}/2) (1-i) z)$ | $\sin(\pi z^2/2)$、 $\cos(\pi z^2/2)$ |
| $E_1(z)$ | $\int_z^\infty e^{-t}/t \thinspace dt$ | 割线 $(-\infty, 0]$，取上侧极限；0 是对数奇点 | $E_1(z) = \Gamma(0, z)$； $x \gt 0$ 时 $E_1(-x) = -\mathop{\mathrm{Ei}}(x) - i\pi$ | $-e^{-z}/z$ |
| $\mathop{\mathrm{Ei}}(x)$ | 实数 $x$ 非零； $\int_{-\infty}^x e^t/t \thinspace dt$， $x \gt 0$ 时取 Cauchy 主值 | 实函数；0 是对数奇点 | $x \gt 0$ 时 $\mathop{\mathrm{Ei}}(-x) = -E_1(x)$、 $\mathop{\mathrm{Ei}}(x) = \mathop{\mathrm{Chi}}(x) + \mathop{\mathrm{Shi}}(x)$ | $e^x/x$ |
| $\mathop{\mathrm{li}}(x)$ | $\mathop{\mathrm{Ei}}(\log(x))$， $x \gt 0$ 且 $x$ 不为 1 | 实函数；1 是对数奇点 | 唯一正零点 $\mu = 1.4513692348\ldots$ | $1/\log(x)$ |
| $\mathop{\mathrm{Si}}(z)$、 $\mathop{\mathrm{Shi}}(z)$ | $\int_0^z \sin(t)/t \thinspace dt$、 $\int_0^z \sinh(t)/t \thinspace dt$ | 整函数 | 奇函数； $x \to +\infty$ 时 $\mathop{\mathrm{Si}}(x)$ 趋于 $\pi/2$ | $\sin(z)/z$、 $\sinh(z)/z$ |
| $\mathop{\mathrm{Ci}}(z)$、 $\mathop{\mathrm{Chi}}(z)$ | $\gamma + \log(z) + \int_0^z (\cos(t) - 1)/t \thinspace dt$； $\gamma + \log(z) + \int_0^z (\cosh(t) - 1)/t \thinspace dt$ | 割线 $(-\infty, 0]$，来自 $\log(z)$，取上侧极限；0 是对数奇点 | $x \to +\infty$ 时 $\mathop{\mathrm{Ci}}(x)$ 趋于 0 | $\cos(z)/z$、 $\cosh(z)/z$ |

Fresnel 积分采用 DLMF 的归一化（被积函数含 $\pi/2$）；不含该因子的另一种归一化是不同的登记名称。DLMF 只对实自变量定义 $\mathop{\mathrm{Ei}}$，其复延拓在各系统中约定不一，首批只提供实 $\mathop{\mathrm{Ei}}$，复自变量使用 $E_1$。反函数只提供实函数，不做复延拓。

**示例**

```text
erf(0)                         → 0
erf(-x)                        → -erf(x)
erfi(x) 对 x 的导数             → 2*exp(x^2)/sqrt(pi)
exp(-x^2) 的原函数              → sqrt(pi)*erf(x)/2 + C
erfc(10) 的数值（20 位）         → 2.0884875837625447570e-45（直接算互补函数，不经 1 - erf）
E1(-2) 的主值                   → -Ei(2) - i*pi
S(x) 在 x → +inf 的极限         → 1/2
erf 的反函数在 2 处              → 域错误 OutsideDomain（定义域为 (-1, 1)）
```

**理论基础**

这些函数都是不完全 $\Gamma$ 与合流超几何函数的特例： $\mathop{\mathrm{erf}}(z) = (2z/\sqrt{\pi}) \mathstrut_1F_1(1/2; 3/2; -z^2)$， $\mathop{\mathrm{Re}} z \gt 0$ 时 $\mathop{\mathrm{erfc}}(z) = \Gamma(1/2, z^2)/\sqrt{\pi}$， $E_1(z) = \Gamma(0, z)$。因此它们共用 X3 的同一套级数与渐近内核，区别只在分区阈值和为避免相消所做的改写。

$\mathop{\mathrm{erf}}$ 分三个区域。 $\lvert z \rvert$ 较小时用 Maclaurin 级数；实自变量时改用各项同号的形式 $\mathop{\mathrm{erf}}(z) = (2/\sqrt{\pi}) e^{-z^2} \sum_{n \ge 0} 2^n z^{2n+1}/(1 \cdot 3 \cdots (2n+1))$，相邻项之比为 $2z^2/(2n+3)$，尾项由几何级数界住。 $\mathop{\mathrm{Re}} z \gt 0$ 且 $\lvert z \rvert$ 较大时直接计算 $\mathop{\mathrm{erfc}}$：渐近展开 $\mathop{\mathrm{erfc}}(z) \sim (e^{-z^2}/(z \sqrt{\pi})) (1 - 1/(2z^2) + 3/(4z^4) - \cdots)$ 的最小项约为 $e^{-\lvert z \rvert^2}$，只有 $\lvert z \rvert^2$ 不小于约 $0.69 p$（ $p$ 为目标位数）时才够用；DLMF 7.12(i) 给出余项界：辐角绝对值不超过 $\pi/4$ 时余项不超过首个省略项。两者之间的过渡带用 $\mathop{\mathrm{erfc}}$ 的连分式（ $\mathop{\mathrm{Re}} z \gt 0$ 时收敛）或加大工作精度的级数。 $\mathop{\mathrm{Re}} z \lt 0$ 时用 $\mathop{\mathrm{erfc}}(-z) = 2 - \mathop{\mathrm{erfc}}(z)$。尾概率必须由互补函数直接给出，这是本族最重要的精度规则。

Fresnel 积分经上表的关系式化为复自变量的 $\mathop{\mathrm{erf}}$，实的大自变量改用辅助函数的渐近展开。 $E_1$ 在小自变量时用 $E_1(z) = -\gamma - \log(z) - \sum_{k \ge 1} (-z)^k/(k \cdot k!)$，正实方向上该级数相消严重，大自变量改用连分式或渐近展开 $(e^{-z}/z) \sum (-1)^k k!/z^k$。正实数上的 $\mathop{\mathrm{Ei}}$ 用各项同号的 $\gamma + \log(x) + \sum x^k/(k \cdot k!)$，没有相消；它的渐近级数各项同号，余项不能简单地用首个省略项界住，首批只在收敛级数有效的范围内给出 `Certified` 结果。 $\mathop{\mathrm{Si}}$ 与 $\mathop{\mathrm{Ci}}$ 在小自变量时用 Maclaurin 级数，大自变量时用辅助函数表示 $\mathop{\mathrm{Si}}(z) = \pi/2 - f(z) \cos(z) - g(z) \sin(z)$、 $\mathop{\mathrm{Ci}}(z) = f(z) \sin(z) - g(z) \cos(z)$，其中 $f(z) \sim (1/z) (1 - 2!/z^2 + 4!/z^4 - \cdots)$， $g(z) \sim (1/z^2) (1 - 3!/z^2 + 5!/z^4 - \cdots)$。

实反函数用 Newton 或 Halley 迭代并以单调性括区证明包络。靠近 $\pm 1$ 时 $\mathop{\mathrm{erf}}$ 的反函数条件数无界，应改为对 $\mathop{\mathrm{erfc}}$ 的反函数求值，并用精确算术从输入算出 $1 - y$。

**实际应用**

- 正态分布：分布函数 $\Phi(x) = \mathop{\mathrm{erfc}}(-x/\sqrt{2})/2$，分位数 $\Phi^{-1}(p) = -\sqrt{2} \mathop{\mathrm{erfc}}\nolimits^{-1}(2p)$；数字通信中二进制相移键控的误码率 $\mathop{\mathrm{erfc}}(\sqrt{E_b/N_0})/2$。
- 半无限体的非稳态导热与扩散：温度分布含 $\mathop{\mathrm{erf}}(x/(2\sqrt{\alpha t}))$。
- Fresnel 积分描述刀口衍射，Cornu 螺线（回旋线）用作道路与铁路的缓和曲线。
- $E_1$ 是地下水非稳定流 Theis 解中的井函数； $\mathop{\mathrm{Si}}$ 给出 Gibbs 现象的过冲量； $\mathop{\mathrm{Ci}}$ 与 $\mathop{\mathrm{Si}}$ 出现在天线辐射电阻公式中； $\mathop{\mathrm{li}}(x)$ 是素数计数函数的主项。
- 库内：C 域把 $\exp(-x^2)$、 $\sin(x)/x$、 $e^x/x$、 $1/\log(x)$ 的原函数写成本族函数，并在 Laplace 变换表中使用 $\mathop{\mathrm{erfc}}$；M 域的正态分布与分位数直接调用；A3 的半整数阶不完全 $\Gamma$ 化为 $\mathop{\mathrm{erfc}}$。

**接口与结果**

各函数是 `FunctionExpression` 节点。数值求值返回 `NumericResult`：收敛级数与带余项界的渐近展开为 `Certified`，只经连分式的区域为 `Estimated`，结果回显算法区域（拟定）。数值请求的相对容差对尾部值仍然有效，因为 `erfc`、`E1` 直接计算而不是相减得到。实反函数的结果附带括区证书；自变量在定义域外是 `OutsideDomain` 错误。`E1`、`Ci`、`Chi` 的自变量包络与割线相交时返回两侧的并包络；包含原点时状态为 `IndeterminateDomain`。`Ei` 的复自变量不被接受，是非法输入而不是未求值状态。

**前置条件**

cas/F16、cas/F18、cas/F19（积分结果以本族函数表示时需要回代求导）；X2、X3；A1（`log` 与三角函数）、A3（与不完全 $\Gamma$ 的关系和 $\sqrt{\pi}$ 归一化）。

**工程要点**

建议顺序：`erf`、`erfc`、`erfi`；实反函数；`E1`、`Ei`、`li`；`Si`、`Ci`、`Shi`、`Chi`；Fresnel 积分。陷阱：用 $1 - \mathop{\mathrm{erf}}$ 计算尾部；交错级数在大自变量时的相消（需要的额外位数与 $\lvert z \rvert^2$ 成正比）；渐近展开在自变量不够大时无法达到目标精度，必须在选择算法前按目标位数判断而不是事后发现不收敛； $\mathop{\mathrm{Ei}}$ 与 $E_1$ 在负实轴上的关系含 $i\pi$，符号容易写反。每个级数项与每次连分式迭代计费。

**验证方法**

恒等式： $\mathop{\mathrm{erf}}(z) + \mathop{\mathrm{erfc}}(z) = 1$（两项独立计算）、 $\mathop{\mathrm{erfi}}(z) = -i \mathop{\mathrm{erf}}(iz)$、Fresnel 与 $\mathop{\mathrm{erf}}$ 的关系式、 $\mathop{\mathrm{Ei}}(x) = \mathop{\mathrm{Chi}}(x) + \mathop{\mathrm{Shi}}(x)$、 $\mathop{\mathrm{li}}(x) = \mathop{\mathrm{Ei}}(\log(x))$、导数公式与数值差商。区域交界处让级数、连分式和渐近展开互相校验。反函数做往返测试。高精度参考取 mpmath 与 Arb。必须覆盖的反例： $\mathop{\mathrm{erfc}}(10)$ 这类极小尾部、割线上的 $E_1(-2)$、 $\mathop{\mathrm{li}}$ 在 1 附近、反函数自变量贴近定义域端点、Fresnel 两种归一化的混淆。

## 域内依赖与建议顺序

域外前置条件以全集文档为准：cas/F13、cas/F14、cas/F16、cas/F18–F22，以及 X2、X3。它们在本域的用途如下，各子功能的"前置条件"只列其中实际用到的部分。

| 前置条件 | 在本域的用途 | 主要使用者 |
| --- | --- | --- |
| cas/F13、cas/F14 | 精确实代数数与复代数数的符号和排序，用于判定自变量是否落在割线或间断点上，并给出割线上的精确值 | A1、A2、A9 |
| cas/F16 | 函数表达式、三值假设、定义域条件、形式导数与未求值代入 | 全部 |
| cas/F18 | 区间与矩形包络、精度自适应循环、`NumericResult` 与括区求根证书 | 全部数值求值 |
| cas/F19 | 级数、积分、求和与极限的结果类型，函数的级数项与连接规则接入其中 | 全部；A11 的保持节点 |
| cas/F20 | 整数阶乘、二项式系数、素性判定、整数取模的规范 | A2、A3、A8、A10 |
| cas/F21 | 现有符号微分方程结果中的求积，转为保持节点后可继续求导和代入 | A11 |
| cas/F22 | 用户函数的绑定、重命名与环境值 | A11 |
| X2 | 名称、六项元数据、多元调用节点 | 全部登记函数 |
| X3 | 级数、渐近展开、递推与连分式的求值框架 | A3 至 A8 |

子功能之间的依赖分为三种：恒等式与特殊值中出现对方的函数；数值算法调用对方；共用 X3 的同一内核。下表只列前两种硬依赖。

| 子功能 | 依赖的子功能 | 依赖内容 |
| --- | --- | --- |
| A1 | A8 的 Bernoulli 数与 Euler 数（仅 $\cot$、 $\csc$、 $\sec$ 的级数系数） | 其余只依赖现有初等内核 |
| A2 | 无 | 只依赖现有分段函数、条件与精确排序；主值分布与 $\delta$ 互相引用，同批交付 |
| A3 | A1、A8 的 Bernoulli 数、A4 的 `erfc` | 反射公式、Stirling 级数系数、半整数特例与一致渐近展开 |
| A4 | A1、A3 | 对数与三角函数、与不完全 $\Gamma$ 的关系 |
| A5 | A1、A3、A7 的 $\mathstrut_0F_1$ 与 $U$ 内核 | 半整数阶的初等形式、 $\Gamma$ 与 $\psi$、级数与渐近求值 |
| A6 | A1、A3 | 退化情形与 $R_C$、特殊值中的 $\Gamma$ |
| A7 | A1、A3 | $\Gamma$、 $\psi$ 与 Pochhammer 符号 |
| A8 | A1、A3 | 函数方程中的 $\Gamma$、调和数与 $\psi$ 的关系；Bernoulli 数的精确部分不依赖 A3 |
| A9 | A1 | 对数与指数 |
| A10 | A1；恒等式依赖 A3、A7 | 三角函数；归一化与超几何表示 |
| A11 | 无 | 只依赖现有形式导数、未求值结果与用户函数机制 |

A3 与 A8 互相引用：A3 的 Stirling 级数需要 Bernoulli 数，A8 的函数方程需要 $\Gamma$。把 A8 中 Bernoulli 数的精确计算作为独立的第一步即可解开这个环。A3 与 A4 之间同样有环（半整数阶不完全 $\Gamma$ 化为 $\mathop{\mathrm{erfc}}$， $\mathop{\mathrm{erfc}}$ 又可由不完全 $\Gamma$ 计算），解法是让 `erf` 与 `erfc` 先用自己的级数与渐近展开独立交付，两者的关系只作为互校使用。

按依赖给出的建议顺序如下，同一步内的项目互不阻塞。

1. A11、A1、A2，以及 A8 中 Bernoulli 与 Euler 数的精确计算。A11 不依赖任何数值内核，而 E 域与 D 域的递推方程以它为前提，宜最先开始；A1 是其余各子功能的公共基础。
2. A3 的 $\Gamma$、 $\ln\Gamma$、 $\psi$ 与 polygamma；A4 的 $\mathop{\mathrm{erf}}$ 族；A9；A10 中不带参数的族。这一步需要 X2 的注册表已能登记多元函数，X3 已具备级数与渐近展开两类内核。
3. A7 的 $\mathstrut_0F_1$、 $\mathstrut_1F_1$、 $\mathstrut_2F_1$ 与 $U$。它是 X3 内核的主要使用者，也是后续子功能的公共数值核心。
4. A3 的不完全 $\Gamma$、Beta 及反函数；A4 的指数积分与三角积分；A5；A6；A8 的 $\zeta$、Hurwitz $\zeta$ 与多重对数；A10 中带参数的族与球谐函数。
5. A7 的一般 $\mathstrut_pF_q$ 与 Meijer G。它们主要服务于 C 域的积分与变换算法，可以随 C 域对应部分的需要推进。

每个函数按六项内容整体交付，不采用先做完全部符号部分再补数值部分的方式：缺少数值求值的函数无法用随机点校验自己的恒等式，注册表的完整性测试也无法通过。

## 未纳入本域的内容

- **依赖假设的化简与函数间的改写**： $\Gamma$ 的递推与反射的定向应用、超几何函数降阶为初等或 Bessel 函数、三角与指数形式互换、分段与阶跃互换，属于 B 域。本域只登记恒等式数据及其适用条件。
- **产生特殊函数结果的算法**：积分、求和、极限、变换和方程求解的算法属于 C、D、E 域；本域只提供结果容器与连接规则。
- **数论函数与组合数**：Euler 函数、因子函数、Möbius 函数、Stirling 数、Bell 数、Catalan 数属于 F 域。Bernoulli 数与 Euler 数因与 $\zeta$ 函数的关系留在 A8。
- **分布对象**：密度、分布函数、分位数作为带参数的分布对象属于 M 域；本域提供其底层函数。
- **全集未列出的函数**：特殊函数的零点作为具名函数（Bessel 零点、 $\zeta$ 零点）、第二类 Legendre 函数与非整数次数的 Legendre 函数、Struve、Kelvin、Mathieu、椭球波函数、Coulomb 波函数、抛物柱面函数、Whittaker 函数、Weierstrass 椭圆函数、theta 函数与模形式作为用户函数、多变量超几何函数、Fox H 函数。其中若干可以由 $\mathstrut_pF_q$ 或 Meijer G 表示，但不单独登记。
- **多值对象**：不提供表示"全部分支"的多值函数或 Riemann 面对象；主值之外的分支只通过显式分支参数给出，目前只有 Lambert W。
- **`Ei` 的复延拓、取整函数的复延拓、实模式下的奇次实根、值域为 $(0, \pi)$ 的反余切**：各系统约定不一，首批不提供；实根行为归 O 域的复数域模式决定。
- **一般的分布运算**：分布之间的乘积、任意分布的卷积与张量积、与非仿射函数的复合不提供；Hadamard 有限部分只作为主值分布的导数出现，不单独登记为用户函数。
- **机器浮点路径**：binary64 下的同名函数（包括 Lanczos 型 $\Gamma$ 近似）属于 X6 与 I 域。
- **保持节点的通用数值回退**：未求值的积分、求和与乘积不隐式转为数值；显式的数值求积、数值求和与无穷乘积属于 I 域。
- **分数阶微积分与算子演算**：不在全集范围内。

## 参考文献

**通用手册与数值方法**

- Olver、Lozier、Boisvert 与 Clark（编），《NIST Handbook of Mathematical Functions》，2010，及其在线版 NIST Digital Library of Mathematical Functions（DLMF）。本文的定义、割线位置与记号以它为准。
- Abramowitz 与 Stegun（编），《Handbook of Mathematical Functions》，1964。
- F. W. J. Olver，《Asymptotics and Special Functions》，1974。
- Gil、Segura 与 Temme，《Numerical Methods for Special Functions》，2007。
- Temme，《Special Functions: An Introduction to the Classical Functions of Mathematical Physics》，1996。
- Andrews、Askey 与 Roy，《Special Functions》，1999。
- Whittaker 与 Watson，《A Course of Modern Analysis》，第四版，1927。
- Cuyt、Petersen、Verdonk、Waadeland 与 Jones，《Handbook of Continued Fractions for Special Functions》，2008。
- Johansson，"Arb: efficient arbitrary-precision midpoint-radius interval arithmetic"，2017。
- Brent 与 Zimmermann，《Modern Computer Arithmetic》，2010。
- Richardson，"Some undecidable problems involving elementary functions of a real variable"，1968。

**初等函数与分支割线（A1）**

- Kahan，"Branch cuts for complex elementary functions, or much ado about nothing's sign bit"，1987。
- Corless、Davenport、Jeffrey 与 Watt，"'According to Abramowitz and Stegun' or arccoth needn't be uncouth"，2000。
- Corless 与 Jeffrey，"The unwinding number"，1996。
- Hull、Fairgrieve 与 Tang，"Implementing complex elementary functions using exception handling"，1994；"Implementing the complex arcsine and arccosine functions using exception handling"，1997。
- Brent，"Fast multiple-precision evaluation of elementary functions"，1976。
- Steele，《Common Lisp the Language》，第二版，1990（分支割线一节）。

**离散与分布函数（A2）**

- Graham、Knuth 与 Patashnik，《Concrete Mathematics》，第二版，1994。
- Knuth，"Two notes on notation"，1992。
- Boute，"The Euclidean definition of the functions div and mod"，1992。
- Schwartz，《Théorie des distributions》，1950–1951；"Sur l'impossibilité de la multiplication des distributions"，1954。
- Gel'fand 与 Shilov，《Generalized Functions》第一卷，英译本 1964。
- Lighthill，《Introduction to Fourier Analysis and Generalised Functions》，1958。
- Vladimirov，《Equations of Mathematical Physics》，英译本 1971（主值分布与 Sokhotski 公式）。
- Hadamard，《Lectures on Cauchy's Problem in Linear Partial Differential Equations》，1923（发散积分的有限部分）。

**Γ 族（A3）**

- Lanczos，"A precision approximation of the gamma function"，1964。
- Spouge，"Computation of the gamma, digamma, and trigamma functions"，1994。
- Pugh，"An analysis of the Lanczos gamma approximation"，博士论文，2004。
- Hare，"Computing the principal branch of log-Gamma"，1997。
- Temme，"The asymptotic expansion of the incomplete gamma functions"，1979。
- DiDonato 与 Morris，"Computation of the incomplete gamma function ratios and their inverse"，1986；"Algorithm 708: Significant digit computation of the incomplete beta function ratios"，1992。
- Johansson，"Arbitrary-precision computation of the gamma function"，2021。

**误差与指数积分族（A4）**

- DLMF 第 6、7 章（指数积分、误差函数与 Fresnel 积分）。
- Wichura，"Algorithm AS 241: The percentage points of the normal distribution"，1988（正态分位数，与 $\mathop{\mathrm{erf}}$ 的反函数等价）。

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

**独立参考实现**

- Arb（现并入 FLINT）与 mpmath 的高精度函数值用于对照；对照前须写明各自的自变量约定（例如椭圆积分使用参数 $m$）与割线取值。参考值是旁证，库的包络来自上文所述的解析误差界。
