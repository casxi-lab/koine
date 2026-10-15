# CAS 目标域 A：函数库与特殊函数

整理日期：2026-10-13（America/Los_Angeles）。本文展开 [CAS 目标功能全集](../../../plans/cas-target-scope.md#a-函数库与特殊函数) 中 A 域的每个子功能：功能描述、示例、理论基础、实际应用、接口与结果、前置条件、工程要点和验证方法。纳入范围以全集文档为准；本文是候选研究，不代表算法已被采纳或任何功能已验收。文献按作者、题名和年份给出，整理时没有逐一在线核对版本与链接。实现现状依据 `casxi-cas` 的 `main@d87d2bc5`。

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

### A1 初等函数补全

**功能描述**

补全正割、余割、余切三个三角函数，六个双曲函数，全部六个三角函数与六个双曲函数的反函数及其复主值，并加入二元反正切、任意底对数和幂的分支约定。现有的 `asin`、`acos`、`atan` 只在实数域定义，本子功能把它们延拓为复主值函数。

正向函数都是亚纯函数，没有割线；六个直接定义的反函数的主值、割线和割线上的取值如下表，其中 $\log$ 与 $\sqrt{\cdot}$ 都取主值。

| 函数 | 主值定义 | 割线与极点 | 割线上的取值 | 导数 |
| --- | --- | --- | --- | --- |
| $\sec z$、 $\csc z$、 $\cot z$ | $1/\cos z$、 $1/\sin z$、 $\cos z/\sin z$ | 无割线； $\sec$ 在 $z = \pi(n + 1/2)$、 $\csc$ 与 $\cot$ 在 $z = \pi n$ 有单极点 | 不适用 | $\sec z \tan z$、 $-\csc z \cot z$、 $-\csc^2 z$ |
| $\sinh z$、 $\cosh z$、 $\tanh z$ | $(e^z - e^{-z})/2$、 $(e^z + e^{-z})/2$、 $\sinh z/\cosh z$ | 无割线； $\tanh$ 在 $z = i\pi(n + 1/2)$ 有极点 | 不适用 | $\cosh z$、 $\sinh z$、 $1 - \tanh^2 z$ |
| $\coth z$、 $\operatorname{sech} z$、 $\operatorname{csch} z$ | $1/\tanh z$、 $1/\cosh z$、 $1/\sinh z$ | 无割线；分母零点处为极点 | 不适用 | $-\operatorname{csch}^2 z$、 $-\operatorname{sech} z \tanh z$、 $-\operatorname{csch} z \coth z$ |
| $\arcsin z$ | $-i \log(iz + \sqrt{1 - z^2})$ | 实轴上 $(-\infty, -1)$ 与 $(1, +\infty)$ | $x \gt 1$： $\pi/2 - i \log(x + \sqrt{x^2 - 1})$； $x \lt -1$： $-\pi/2 + i \log(-x + \sqrt{x^2 - 1})$ | $1/\sqrt{1 - z^2}$ |
| $\arccos z$ | $\pi/2 - \arcsin z$ | 同 $\arcsin$ | $x \gt 1$： $i \log(x + \sqrt{x^2 - 1})$； $x \lt -1$： $\pi - i \log(-x + \sqrt{x^2 - 1})$ | $-1/\sqrt{1 - z^2}$ |
| $\arctan z$ | $(\log(1 + iz) - \log(1 - iz))/(2i)$ | 虚轴上 $(i, +i\infty)$ 与 $(-i\infty, -i)$ | $\arctan(iy) = \operatorname{sign}(y) \pi/2 + (i/2) \log((y + 1)/(y - 1))$， $\lvert y \rvert \gt 1$ | $1/(1 + z^2)$ |
| $\operatorname{arcsinh} z$ | $\log(z + \sqrt{1 + z^2})$ | 虚轴上 $(i, +i\infty)$ 与 $(-i\infty, -i)$ | $\operatorname{arcsinh}(iy) = \operatorname{sign}(y) (\log(\lvert y \rvert + \sqrt{y^2 - 1}) + i\pi/2)$， $\lvert y \rvert \gt 1$ | $1/\sqrt{1 + z^2}$ |
| $\operatorname{arccosh} z$ | $2 \log(\sqrt{(z + 1)/2} + \sqrt{(z - 1)/2})$ | 实轴上 $(-\infty, 1)$ | $-1 \le x \lt 1$： $i \arccos(x)$； $x \lt -1$： $\log(-x + \sqrt{x^2 - 1}) + i\pi$ | $1/(\sqrt{z - 1} \sqrt{z + 1})$ |
| $\operatorname{arctanh} z$ | $(\log(1 + z) - \log(1 - z))/2$ | 实轴上 $(-\infty, -1)$ 与 $(1, +\infty)$ | $x \gt 1$： $\log((x + 1)/(x - 1))/2 - i\pi/2$； $x \lt -1$： $\log((x + 1)/(x - 1))/2 + i\pi/2$ | $1/(1 - z^2)$ |

$\arcsin$、 $\arccos$、 $\operatorname{arcsinh}$、 $\operatorname{arccosh}$ 在分支点取有限值； $\arctan$ 在 $z = \pm i$、 $\operatorname{arctanh}$ 在 $z = \pm 1$ 是对数奇点，不在定义域内。

其余六个反函数按 DLMF 由倒数复合定义，割线上的取值由复合式决定，把 $1/x$ 代入上表的显式公式即得。

| 函数 | 定义 | 割线与奇点 | 割线上取哪一侧的极限 | 导数 |
| --- | --- | --- | --- | --- |
| $\operatorname{arccot} z$ | $\arctan(1/z)$ | 虚轴上 $(-i, i)$； $\pm i$ 是对数奇点；0 处按定义没有值 | $(0, i)$ 上取左侧， $(-i, 0)$ 上取右侧 | $-1/(1 + z^2)$ |
| $\operatorname{arcsec} z$ | $\arccos(1/z)$ | 实轴上 $(-1, 1)$；0 是奇点 | $(0, 1)$ 上取上侧， $(-1, 0)$ 上取下侧 | $1/(z^2 \sqrt{1 - 1/z^2})$ |
| $\operatorname{arccsc} z$ | $\arcsin(1/z)$ | 同 $\operatorname{arcsec}$ | 同 $\operatorname{arcsec}$ | $-1/(z^2 \sqrt{1 - 1/z^2})$ |
| $\operatorname{arccoth} z$ | $\operatorname{arctanh}(1/z)$ | 实轴上 $(-1, 1)$； $\pm 1$ 是对数奇点；0 处按定义没有值 | $(0, 1)$ 上取上侧， $(-1, 0)$ 上取下侧 | $1/(1 - z^2)$ |
| $\operatorname{arcsech} z$ | $\operatorname{arccosh}(1/z)$ | 实轴上 $(-\infty, 0)$ 与 $(1, +\infty)$；0 是奇点 | 两段都取下侧 | $-1/(z^2 \sqrt{1/z - 1} \sqrt{1/z + 1})$ |
| $\operatorname{arccsch} z$ | $\operatorname{arcsinh}(1/z)$ | 虚轴上 $(-i, i)$；0 是奇点 | 同 $\operatorname{arccot}$ | $-1/(z^2 \sqrt{1 + 1/z^2})$ |

有三点需要写入契约。其一，按这一定义实轴上的 $\operatorname{arccot}$ 在 0 处间断， $x \lt 0$ 时取负值（ $\operatorname{arccot}(-1) = -\pi/4$）；值域取 $(0, \pi)$ 的另一种通行约定不提供，需要时写成 $\pi/2 - \arctan(x)$。其二， $\operatorname{arccot}$ 与 $\operatorname{arccoth}$ 在 $z = 0$ 处是否补充取值要单独写明。其三， $\operatorname{arcsech}$ 在负实轴上取下侧极限，这是复合定义的结果，与域内约定中对割线方向的几何描述不同，以复合定义为准。

二元反正切 $\operatorname{atan2}(y, x)$ 对不同时为零的实数 $y$、 $x$ 取 $x + iy$ 的辐角，值域 $(-\pi, \pi]$，在负 $x$ 轴上取 $\pi$，偏导数为 $x/(x^2 + y^2)$ 与 $-y/(x^2 + y^2)$。任意底对数定义为 $\log(z)/\log(b)$，要求 $z$ 非零且 $b$ 不为 0 和 1。幂沿用现有定义 $z^w = \exp(w \log(z))$（ $z$ 非零）及 $0^0 = 1$ 的精确约定。契约明确列出不成立的幂对数恒等式： $(z^a)^b = z^{ab}$、 $\log(z^w) = w \log(z)$、 $(zw)^a = z^a w^a$ 都只在条件下成立，一般情形的修正项由展开数 $K(z) = \lceil (\operatorname{Im} z - \pi)/(2\pi) \rceil$ 给出， $\log(e^z) = z - 2\pi i K(z)$。

特殊值与恒等式： $\sec 0 = 1$、 $\sec(\pi/3) = 2$、 $\csc(\pi/6) = 2$、 $\cot(\pi/4) = 1$、 $\cot(\pi/2) = 0$，其余有理半周角处的值沿用现有 `sin`、`cos`、`tan` 的特殊值表； $1 + \tan^2 z = \sec^2 z$ 与 $1 + \cot^2 z = \csc^2 z$ 在公共定义域内成立； $\sinh 0 = 0$、 $\cosh 0 = 1$、 $\sinh(ix) = i \sin x$、 $\cosh(ix) = \cos x$、 $\sec(ix) = \operatorname{sech} x$、 $\cot(ix) = -i \coth x$； $\arcsin 1 = \pi/2$、 $\arccos(-1) = \pi$、 $\arctan 1 = \pi/4$、 $\operatorname{arcsec} 2 = \pi/3$、 $\operatorname{arccsc} 2 = \pi/6$、 $\operatorname{arccosh} 1 = 0$、 $\operatorname{arccosh}(-1) = i\pi$、 $\operatorname{arcsinh} 1 = \log(1 + \sqrt{2})$。 $\sec$、 $\cosh$、 $\operatorname{sech}$ 是偶函数； $\csc$、 $\cot$、 $\sinh$、 $\tanh$、 $\arcsin$、 $\arctan$、 $\operatorname{arcsinh}$、 $\operatorname{arctanh}$ 是奇函数，后四个反函数的奇性在割线上也成立，可以自动应用。共轭对称 $f(\overline{z}) = \overline{f(z)}$ 在割线上不成立，不自动应用。

级数： $\sec z = \sum_{n \ge 0} (-1)^n E_{2n} z^{2n}/(2n)!$（ $\lvert z \rvert \lt \pi/2$）； $\cot z = \sum_{n \ge 0} (-1)^n 2^{2n} B_{2n} z^{2n-1}/(2n)!$ 与 $\csc z = \sum_{n \ge 0} (-1)^{n+1} 2 (2^{2n-1} - 1) B_{2n} z^{2n-1}/(2n)!$（ $0 \lt \lvert z \rvert \lt \pi$），后两者是从 $1/z$ 开始的 Laurent 级数，系数来自 A8 的 Bernoulli 数与 Euler 数。连接规则：在不含极点的实区间上 $\int \sec x \thinspace dx = \operatorname{arctanh}(\sin x)$、 $\int \csc x \thinspace dx = -\operatorname{arctanh}(\cos x)$、 $\int \cot x \thinspace dx = \log \lvert \sin x \rvert$、 $\int dx/\sqrt{1 + x^2} = \operatorname{arcsinh} x$、 $\int dx/(1 - x^2) = \operatorname{arctanh} x$（ $\lvert x \rvert \lt 1$）；方程 $\sin z = a$、 $\cosh z = a$ 等的反解以这里的主值加周期参数表示。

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

主值表达式的选取遵循 Kahan（1987）的原则：每个反函数用主值 $\log$ 与 $\sqrt{\cdot}$ 的一个固定表达式定义，割线及割线上的取值由该表达式自动确定，六个直接定义的反函数由此满足逆时针连续。表达式不能随意改写： $\operatorname{arccosh}$ 若写成 $\log(z + \sqrt{z^2 - 1})$，会在整条虚轴上产生多余的间断，导数也不能写成 $1/\sqrt{z^2 - 1}$；同理 $\sqrt{1 - 1/z^2}$ 不能改写成 $\sqrt{z^2 - 1}/z$。Corless、Davenport、Jeffrey 与 Watt（2000）系统比较了各手册与系统的定义并给出一致的选择，倒数型反函数取复合定义，与 DLMF 4.23 节和 4.37 节一致；展开数（Corless 与 Jeffrey 1996）把依赖分支的恒等式写成处处成立的形式，是 B 域带守卫变换的依据。

数值求值复用现有的 `exp`、`log`、`sqrt`、`atan`、`sin`、`cos` 包络内核。 $\sec$、 $\csc$、 $\cot$ 由 $\sin$、 $\cos$ 的包络取倒数或相除得到：分母包络不含 0 时结果是严格包络；分母包络含 0 时无法排除极点，状态为不可判定。靠近极点时函数值与条件数同时增大，输出包络的相对宽度约为输入宽度除以到极点的距离，只能靠细化输入收敛。双曲函数由指数给出； $\sinh$ 在 $\lvert x \rvert$ 很小时两项相消，相对误差放大约 $1/\lvert x \rvert$ 倍，此时改用 Maclaurin 级数（尾项被首个省略项的几何级数界住）或按 $\log_2(1/\lvert x \rvert)$ 增加保护位。复自变量用分量公式 $\sinh(x + iy) = \sinh x \cos y + i \cosh x \sin y$。

反函数直接对主值表达式做区间运算，并消除三处相消： $\operatorname{arcsinh}$ 在负实部一侧利用奇性，在 0 附近用 $\log(1 + t)$ 形式 $\operatorname{arcsinh} x = \log(1 + x + x^2/(1 + \sqrt{1 + x^2}))$； $\operatorname{arctanh} x = \log(1 + 2x/(1 - x))/2$； $\operatorname{arccosh}$ 在 1 附近导数无界，输入包络宽度为 $r$ 时输出宽度约为 $\sqrt{r}$ 量级，只能靠细化精确输入来收敛。倒数型反函数先对自变量取倒数再调用对应内核；自变量包络含 0 时倒数无界，状态为不可判定。级数截断界与现有内核同一模式：余项不超过 $2^{-w-4}$（ $w$ 为工作位数），舍入误差在区间内单独累积。

割线处理分两种情况：精确有理或代数自变量是否落在割线上可以用精确符号判定，落在割线上时直接使用上表的显式公式；自变量的包络与割线相交时，取两侧值的并包络。`atan2` 复用复对数内核中已有的按象限验证的辐角计算。复反正弦与反余弦在分支点和大模附近的条件数分析见 Hull、Fairgrieve 与 Tang（1994、1997）；高精度初等函数的复杂度见 Brent（1976）。

**实际应用**

- 三角学与测量：`sec`、`csc`、`cot` 是教材中的标准函数，计算器需要按书写形式接受和显示；Mercator 投影的纵坐标是 $\int \sec \varphi \thinspace d\varphi = \operatorname{arcsinh}(\tan \varphi) = \operatorname{arctanh}(\sin \varphi)$；平行平板大气模型中的大气质量是 $\sec \theta$（ $\theta$ 为天顶角）。
- 悬链线 $y = a \cosh(x/a)$ 的垂度与弧长、传输线方程中的 $\cosh(\gamma l)$ 与 $\sinh(\gamma l)$（ $\gamma$ 为复传播常数）、狭义相对论的快度 $\operatorname{arctanh}(v/c)$。
- $\operatorname{atan2}$ 用于直角坐标到极坐标的转换、相量的辐角和航向角计算；任意底对数用于 pH 值、分贝和以 2 为底的信息量。
- 库内：C 域的三角有理式积分以 $\sec$、 $\csc$、 $\cot$ 及反双曲函数为结果；D 域反解 $\sin z = 2$、 $\cosh x = a$ 需要复主值与分支结构；B 域的三角与指数形式互换以这里登记的主值表达式为准；A6 的椭圆函数在模为 0 或 1 时退化到本子功能的函数；A8 的 Bernoulli 数与 Euler 数给出 $\cot$、 $\csc$、 $\sec$ 的级数系数。

**接口与结果**

新函数是 `FunctionExpression` 的节点，经 X2 登记名称（拟定 `sec`、`csc`、`cot`、`sinh`、`asinh`、`acot`、`atan2` 等）。`sec`、`csc`、`cot` 登记为独立节点并保留书写形式，不在构造时改写为 `sin`、`cos` 的倒数；两种形式的互换是 B 域的显式变换。现有调用节点只有一元形式，需要扩展为带参数列表的调用（拟定）；二元反正切和任意底对数是首批多元函数。

复数域模式是求值请求的输入。在 O8 交付之前，由函数表达式构造与求值请求上的显式选项承担同一职责（拟定），因此 O8 不是硬前置；选项缺省时保持现有的实数域行为，避免已验收的结果因升级而改变。实模式下奇次根取实根的行为如果需要，必须是另一个具名节点，不能改变 `rootn` 的主值语义。

数值入口仍是 `FunctionExpression::approximate`，返回 `NumericResult`；这些函数的包络都有严格界，等级为 `Certified`。极点、对数奇点和 `atan2(0, 0)` 处的精确自变量是 `OutsideDomain` 错误；包络包含奇点或无法判定是否在割线上时状态为 `IndeterminateDomain`；跨割线的宽包络在精度上限仍未达标时为 `InsufficientPrecision` 并保留包络。割线上的导数保持为形式导数，条件形式沿用现有的 `offcut(...)` 并推广为各函数登记的割线谓词（拟定）。

**前置条件**

cas/F16（函数表达式、假设与条件）、cas/F18（包络内核与 `NumericResult`）、cas/F19（级数与积分连接规则接入现有结果类型）、cas/F13 与 cas/F14（精确代数自变量的符号判定和割线上的精确取值）；X2。不依赖本域其他子功能的数值部分，级数系数用到 A8 的 Bernoulli 数与 Euler 数；X3 只在共用区间算术框架时相关。复数域模式的正式入口由 O8 提供。

**工程要点**

建议顺序：`sec`、`csc`、`cot`（只需现有内核）；双曲函数；反双曲与复反三角（共用 `log` 与 `sqrt` 的表达式）；倒数型反函数；`atan2`；任意底对数与幂约定的契约文本。陷阱有六个： $\operatorname{arccosh}$ 的表达式与导数；`asin` 等延拓带来的兼容性变化，必须随模式切换并有回归测试证明实模式下的现有行为不变； $\sec$、 $\csc$、 $\cot$、 $\tanh$、 $\coth$ 等的极点要在定义域条件中保留，化成倒数形式后不能丢； $\operatorname{arccot}$ 的两种实数约定和它在 0 处的取值；倒数型反函数的割线方向来自复合式而不是几何规则， $\operatorname{arcsech}$ 的负实轴尤其容易写错；含 $\sqrt{\cdot}$ 的导数公式不能做 $\sqrt{a/b} = \sqrt{a}/\sqrt{b}$ 一类改写。预算检查点与现有内核相同，每个级数项计费一次，提高保护位的重试共用同一请求额度。每个函数的表驱动测试都要包含割线两侧和割线上的点。

**验证方法**

独立答案来自高精度参考（实现仓库已固定的 mpmath 环境可直接复用）与本节表中的显式公式。性质测试包括 $1 + \tan^2 z = \sec^2 z$、 $1 + \cot^2 z = \csc^2 z$、 $\cosh^2 z - \sinh^2 z = 1$、 $\sin(\arcsin z) = z$（处处成立）、 $\arcsin(\sin z) = z$（只在主值带内成立，带外必须不等）、 $\sec(\operatorname{arcsec} z) = z$、三个 Laurent 或 Taylor 级数的系数对照 A8、原函数求导回代、导数与数值差商的比较，以及在割线两侧取逐步缩小的偏移检验单侧极限与割线取值的一致性。模式切换单独测试：同一输入在实模式与复模式下的结果、回显的模式字段，以及缺省选项下现有测试全部不变。必须覆盖的反例：跨割线的包络、 $\operatorname{arctanh}(1)$ 与 $\arctan(i)$、 $\csc(0)$ 与 $\sec(\pi/2)$、 $\operatorname{arccosh}(0) = i\pi/2$（不是实数）、 $\operatorname{arccot}$ 在 0 两侧、 $\operatorname{arcsech}(-2)$、底为 1 的对数、 $\log(\exp(z))$ 在 $\operatorname{Im} z$ 超出 $(-\pi, \pi]$ 时不等于 $z$。

### A2 离散与分布函数

**功能描述**

本子功能包含三类对象。第一类是实变量的分段常数与分段线性函数：取整族、符号函数、取模与最值。第二类是复数部件。第三类是阶跃函数、Dirac $\delta$ 及其导数、Cauchy 主值分布和 Kronecker $\delta$。前两类是逐点定义的普通函数； $\delta$ 与主值分布是分布，只通过对检验函数的作用定义，在奇点处没有逐点的值，这一区别贯穿接口。

| 函数 | 定义与定义域 | 间断或不可导处 | 特殊值与恒等式 | 导数 |
| --- | --- | --- | --- | --- |
| $\lfloor x \rfloor$、 $\lceil x \rceil$ | 实数 $x$；不超过 $x$ 的最大整数； $\lceil x \rceil = -\lfloor -x \rfloor$ | 整数点； $\lfloor x \rfloor$ 右连续， $\lceil x \rceil$ 左连续 | $\lfloor n \rfloor = n$； $\lfloor x + n \rfloor = \lfloor x \rfloor + n$（ $n$ 为整数） | 非整数点为 0；整数点保持形式导数 |
| $\operatorname{trunc}(x)$、 $\operatorname{frac}(x)$、 $\operatorname{round}(x)$ | $\operatorname{trunc}(x) = \operatorname{sign}(x) \lfloor \lvert x \rvert \rfloor$； $\operatorname{frac}(x) = x - \lfloor x \rfloor$，值域 $[0, 1)$；`round` 的中点规则是节点的显式属性 | 整数点或半整数点 | $x = \lfloor x \rfloor + \operatorname{frac}(x)$ | 分段给出 |
| $\operatorname{sign}(z)$ | $z/\lvert z \rvert$（ $z$ 非零）， $\operatorname{sign}(0) = 0$ | $z = 0$ | 实数时取 $-1$、 $0$、 $1$； $\operatorname{sign}(z) \lvert z \rvert = z$ | 实变量非零处为 0 |
| $x \bmod y$ | 实数 $x$、 $y$， $y$ 非零； $x - y \lfloor x/y \rfloor$ | $x/y$ 为整数处 | 结果与 $y$ 同号； $(-7) \bmod 3 = 2$ | 对 $x$ 的偏导在连续点为 1 |
| $\min$、 $\max$ | 有限个实自变量 | 自变量相等处不可导 | $\max(a, b) + \min(a, b) = a + b$ | 分段给出 |
| $\operatorname{Re} z$、 $\operatorname{Im} z$、 $\overline{z}$、 $\arg z$ | 任意有限复数； $\arg z$ 取值 $(-\pi, \pi]$， $z$ 非零 | $\arg z$ 在负实轴间断，负实轴上取 $\pi$ | $z = \operatorname{Re} z + i \operatorname{Im} z$； $\overline{\overline{z}} = z$ | 非全纯，只对实变量求导 |
| 阶跃 $H(x)$ | 实数 $x$； $x \lt 0$ 为 0， $x \gt 0$ 为 1；原点取值是节点的显式属性 | $x = 0$ | 原点取 $1/2$ 时 $H(x) = (1 + \operatorname{sign}(x))/2$ 处处成立 | 分布意义下为 $\delta(x)$ |
| $\delta(x)$、 $\delta^{(n)}(x)$ | 分布： $\int \delta^{(n)}(x - a) f(x) \thinspace dx = (-1)^n f^{(n)}(a)$ | 支集为 $\lbrace 0 \rbrace$ | $\delta(-x) = \delta(x)$； $x \delta(x) = 0$； $\delta(ax) = \delta(x)/\lvert a \rvert$（ $a$ 为非零实数） | $\delta^{(n+1)}(x)$ |
| 主值分布 $\operatorname{pv}(1/x)$ 及其导数 | 分布：作用于检验函数 $\varphi$ 得 $\int_0^\infty (\varphi(x) - \varphi(-x))/x \thinspace dx$，即 $\int \varphi(x)/x \thinspace dx$ 的 Cauchy 主值 | 奇点在 $x = 0$； $x$ 非零处与 $1/x$ 一致 | $\operatorname{pv}(1/(-x)) = -\operatorname{pv}(1/x)$； $x \operatorname{pv}(1/x) = 1$； $\operatorname{pv}(1/(ax)) = \operatorname{pv}(1/x)/a$（ $a$ 为非零实数）； $\log \lvert x \rvert$ 的分布导数是 $\operatorname{pv}(1/x)$ | $n$ 阶导数为 $(-1)^n n! \operatorname{fp}(1/x^{n+1})$， $\operatorname{fp}$ 是 Hadamard 有限部分 |
| Kronecker $\delta(i, j)$ | $i = j$ 时为 1，否则为 0 | 不适用 | $\delta(i, j) = \delta(j, i)$； $\sum_j \delta(i, j) f(j) = f(i)$（ $i$ 在求和范围内） | 不适用 |

取模采用向下取整的定义，与 `docs/features/algebra/integers.md` 中正模数下剩余落在 $[0, m)$ 的规范一致；按截断取整定义的取余是另一个具名函数。除数为 0 是域错误。取整族与取模只接受实自变量，复自变量不定义。

$\delta(x)$ 在 $x$ 非零时逐点为 0，在原点没有值，保持未求值。分布之间的乘积（ $\delta(x)^2$、 $H(x) \delta(x)$）在 Schwartz 理论中没有定义，库不为其赋值，保持为未求值乘积。复合 $\delta(g(x))$ 只在 $g$ 的零点全部为单根且可求出时展开为 $\sum \delta(x - x_i)/\lvert g'(x_i) \rvert$。筛选性质 $\int f(x) \delta(x - c) \thinspace dx$ 在 $c$ 位于积分区间内部时为 $f(c)$，在区间外为 0，恰在端点时保持未求值，除非调用方显式选择端点约定（C 域的 Laplace 变换使用包含原点的下限）。

Cauchy 主值分布 $\operatorname{pv}(1/x)$ 把 $1/x$ 在原点的不可积奇性正则化为分布：它作用于检验函数 $\varphi$ 的结果是 $\int \varphi(x)/x \thinspace dx$ 的 Cauchy 主值，即 $\varepsilon \to 0^+$ 时在 $\lvert x \rvert \gt \varepsilon$ 上积分的极限。 $x$ 非零处它与 $1/x$ 逐点一致，在原点没有值。它与 $\delta$ 由 Sokhotski–Plemelj 公式相联系：把 $1/(x \pm i\varepsilon)$ 在 $\varepsilon \to 0^+$ 时的分布极限记作 $1/(x \pm i0)$，则 $1/(x + i0) = \operatorname{pv}(1/x) - i\pi \delta(x)$， $1/(x - i0) = \operatorname{pv}(1/x) + i\pi \delta(x)$；两式相加减得到 $\operatorname{pv}(1/x) = (1/(x + i0) + 1/(x - i0))/2$ 与 $\delta(x) = (1/(x - i0) - 1/(x + i0))/(2\pi i)$。它的 $n$ 阶导数登记为同一节点的高阶形式，等于 $(-1)^n n! \operatorname{fp}(1/x^{n+1})$，一阶导数是 $-\operatorname{fp}(1/x^2)$；把它写成普通函数 $-1/x^2$ 是错误的，后者在原点不可积，不是分布。

主值分布支持的运算限于以下几种，其余情形保持未求值。

- 线性组合，以及实仿射自变量 $\operatorname{pv}(1/(ax + b))$（ $a$ 为非零实数）的平移与缩放。
- 与光滑函数相乘： $f(x) \operatorname{pv}(1/x) = (f(x) - f(0))/x + f(0) \operatorname{pv}(1/x)$，其中第一项在原点的奇性可去。
- 求导，结果是高阶节点。
- 与普通函数在区间上积分：奇点在区间内部时，结果是被积函数除以 $x$ 的 Cauchy 主值积分，与 C 域的主值积分相连；奇点在端点时积分发散，不属于主值。
- Fourier 变换表中的条目（ $H$ 即 C 域记作 $\theta$ 的阶跃函数）：在 C 域记作 (1, -1) 的归一化下， $\mathcal{F}[H(t)] = \pi \delta(\omega) - i \operatorname{pv}(1/\omega)$、 $\mathcal{F}[\operatorname{sign}(t)] = -2i \operatorname{pv}(1/\omega)$、 $\mathcal{F}[\operatorname{pv}(1/t)] = -i\pi \operatorname{sign}(\omega)$；其他归一化由 C 域换算。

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

主值分布与有限部分的理论见 Gel'fand 与 Shilov 以及 Vladimirov 的教材。 $\operatorname{pv}(1/x)$ 是局部可积函数 $\log \lvert x \rvert$ 的分布导数，这给出不依赖极限过程的定义，并直接得到导数公式：对 $\log \lvert x \rvert$ 逐次求导得到的分布就是 Hadamard 有限部分，把 $\operatorname{pv}(1/x)$ 记作 $\operatorname{fp}(1/x)$，则 $\operatorname{fp}(1/x^n)$ 的导数是 $-n \operatorname{fp}(1/x^{n+1})$。Sokhotski–Plemelj 公式来自恒等式 $1/(x + i\varepsilon) = x/(x^2 + \varepsilon^2) - i\varepsilon/(x^2 + \varepsilon^2)$： $\varepsilon \to 0^+$ 时第一项趋于 $\operatorname{pv}(1/x)$，第二项中的 $\varepsilon/(x^2 + \varepsilon^2)$ 趋于 $\pi \delta(x)$。正负号容易记反，可以用阶跃函数的 Fourier 变换交叉核对： $H(t) e^{-\varepsilon t}$ 的变换是 $1/(\varepsilon + i\omega) = -i/(\omega - i\varepsilon)$，取极限并代入公式即得 $\pi \delta(\omega) - i \operatorname{pv}(1/\omega)$。乘积不满足结合律的经典例子是 $(\delta(x) x) \operatorname{pv}(1/x) = 0$ 而 $\delta(x) (x \operatorname{pv}(1/x)) = \delta(x)$，它说明不存在同时容纳 $\delta$、 $\operatorname{pv}(1/x)$ 与多项式的结合乘法。

数值求值没有级数可言，难点全在间断点：自变量包络不含间断点时结果精确；包含时取两侧值的并包络，状态为未收敛。 $\delta$ 的数值求值在包络不含 0 时精确为 0；主值分布及其导数在包络不含 0 时等于 $1/x$ 的相应导数 $(-1)^n n!/x^{n+1}$ 的包络。两者在包络含 0 时不可判定，精确的 0 是域错误。

**实际应用**

- 电路与控制：开关在 $t = 0$ 闭合用阶跃函数表示，冲激响应用 $\delta$ 表示；用 Laplace 变换求解阶跃响应时，结果需要以阶跃函数书写。
- 信号与物理：Hilbert 变换是与 $\operatorname{pv}(1/(\pi t))$ 的卷积，解析信号和单边带调制由它定义；因果系统频率响应的实部与虚部满足 Kramers–Kronig 色散关系，写成主值积分；散射理论中的 $1/(x \pm i0)$ 经 Sokhotski–Plemelj 公式拆成主值与 $\delta$ 两部分。
- 结构力学：梁上的集中力与分段分布载荷用奇异函数（Macaulay 括号）表示，其积分给出剪力与弯矩。
- 数字信号处理的量化与取整、星期与日期差的计算（N 域的日期算术用到 `floor` 与 `mod`）、计算器上的取整、小数部分、符号与取模命令。
- 库内：C 域的积分变换以阶跃、 $\delta$ 与主值分布为输入和输出，阶跃函数的 Fourier 变换必须用主值分布节点才能写出；C 域的主值积分与本节点的积分规则是同一对象的两种写法；B 域的分段与阶跃互换以这里的原点约定为准；H 域的张量缩并和 A10 的正交关系用 Kronecker $\delta$ 书写；M 域离散分布的分布函数含 `floor`；Q 域采样用注册表中的间断点元数据决定是否连线。

**接口与结果**

各函数是 `FunctionExpression` 节点。`round` 节点携带中点规则，阶跃节点携带原点取值（拟定枚举 `StepOrigin`，含 `Zero`、`Half`、`One`、`Unspecified`），两者都在显示和结果中回显。 $\delta$ 与主值分布节点各携带一个非负整数的导数阶数；主值分布的自变量必须是实仿射式，否则节点保持为未求值的复合。求导请求增加显式的导数语义选项（拟定 `DerivativeMode`，含 `Classical` 与 `Distributional`）：现有契约声明不提供分布导数，默认仍是逐点导数并在间断点保留形式导数；选择分布语义时 $H$ 的导数是 $\delta$， $\operatorname{sign}$ 的导数是 $2\delta$。

数值结果：精确可判定的输入等级为 `Exact`；包络跨越间断点时返回并包络，状态为 `InsufficientPrecision`； $\delta$ 与主值分布在含 0 的包络上为 `IndeterminateDomain`。比较与整数性判断沿用三值 `Truth`。除数为零、取整的复自变量是 `OutsideDomain` 错误；分布乘积和端点处的筛选是未求值状态，不是错误。

**前置条件**

cas/F16（分段函数、条件与假设）、cas/F13（实代数数的精确排序）、cas/F18、cas/F19（定积分结果类型，筛选与主值积分规则接入其中）、cas/F20（整数取模的规范一致）；X2。 $\delta$ 与主值分布的积分和变换连接规则由 C 域消费，本子功能只登记规则。

**工程要点**

建议顺序：取整族、符号、取模、最值与复数部件；阶跃与 Kronecker $\delta$；最后是 $\delta$ 及其导数、主值分布和分布语义的求导选项。陷阱：Sokhotski–Plemelj 公式的正负号，以及把 $\operatorname{pv}(1/x)$ 的导数写成普通函数 $-1/x^2$；非精确输入在整数点附近的取整；把 `abs`、`sign`、`H` 互相自动改写会丢失原点约定，只能在约定相容时进行； $\delta(g(x))$ 遇到重根时公式失效，必须保持未求值。提高精度以判定取整的循环每次重试计费，受保护位上限约束；不能为了得到确定结果而在上限处猜测。

**验证方法**

有理与代数输入的独立答案用精确算术另行计算。恒等式测试： $\lfloor x \rfloor + \lceil -x \rceil = 0$、 $x = y \lfloor x/y \rfloor + (x \bmod y)$、 $\max + \min$ 等于两数之和、 $\operatorname{sign}(z) \lvert z \rvert = z$。 $\delta$ 的筛选性质用宽度递减的 Gauss 型近似核与数值求积对照； $H' = \delta$ 通过 Laplace 变换对 $1/s$ 与 $1$ 的关系交叉验证。主值分布用三组独立计算核对：取小的 $\varepsilon$ 对 $\varphi(x)/(x \pm i\varepsilon)$ 做数值积分，对照主值积分加减 $i\pi \varphi(0)$；把导数转移到检验函数上，核对一阶、二阶导数与有限部分的关系；用 Gauss 型检验函数配对验证 $\mathcal{F}[H]$、 $\mathcal{F}[\operatorname{sign}]$、 $\mathcal{F}[\operatorname{pv}(1/t)]$ 三个变换对。必须覆盖的反例：端点处的 $\delta$ 与端点处的主值奇点、 $\operatorname{pv}(1/x) \delta(x)$、 $\delta(x^2)$、分布乘积、真值为整数的超越表达式、三种原点约定下 $H(0)$ 的不同结果、负操作数下取模与取余的差别。

### A3 Γ 族

**功能描述**

本子功能包含 $\Gamma$ 函数、对数 $\Gamma$、digamma 与 polygamma、Beta、不完全 $\Gamma$ 与不完全 Beta 及其正则化形式和实反函数，以及阶乘与二项式系数的连续延拓。

| 函数 | 定义与定义域 | 奇点与割线 | 特殊值与恒等式 | 导数 |
| --- | --- | --- | --- | --- |
| $\Gamma(z)$ | $\int_0^\infty t^{z-1} e^{-t} \thinspace dt$（ $\operatorname{Re} z \gt 0$），由 $\Gamma(z+1) = z \Gamma(z)$ 延拓 | 亚纯； $z = -n$（ $n$ 为非负整数）是单极点，留数 $(-1)^n/n!$；无割线、无零点 | $\Gamma(n+1) = n!$； $\Gamma(1/2) = \sqrt{\pi}$； $\Gamma(n+1/2) = (2n)! \sqrt{\pi}/(4^n n!)$； $\Gamma(z) \Gamma(1-z) = \pi/\sin(\pi z)$； $\Gamma(2z) = 2^{2z-1} \Gamma(z) \Gamma(z+1/2)/\sqrt{\pi}$ | $\Gamma(z) \psi(z)$ |
| $\ln\Gamma(z)$ | 正实轴上等于 $\log(\Gamma(x))$ 的解析延拓 | 割线 $(-\infty, 0]$，取上侧极限；负非整数 $x$ 处虚部为 $\pi \lfloor x \rfloor$ | $\ln\Gamma(1) = \ln\Gamma(2) = 0$；一般不等于 $\log(\Gamma(z))$ | $\psi(z)$ |
| $\psi(z)$、 $\psi^{(m)}(z)$ | $\psi = \Gamma'/\Gamma$； $\psi^{(m)}$ 是其 $m$ 阶导数， $m$ 为非负整数 | 非正整数处为极点；无割线 | $\psi(1) = -\gamma$； $\psi(1/2) = -\gamma - 2 \log(2)$； $\psi(z+1) = \psi(z) + 1/z$； $\psi(1-z) - \psi(z) = \pi \cot(\pi z)$； $\psi^{(1)}(1) = \pi^2/6$； $m \ge 1$ 时 $\psi^{(m)}(z) = (-1)^{m+1} m! \thinspace \zeta(m+1, z)$ | $\psi^{(m+1)}(z)$ |
| $B(a, b)$ | $\Gamma(a) \Gamma(b)/\Gamma(a+b)$ | 继承 $\Gamma$ 的极点 | $B(a, b) = B(b, a)$； $B(1/2, 1/2) = \pi$； $B(2, 3) = 1/12$ | 对 $a$： $B(a, b) (\psi(a) - \psi(a+b))$ |
| $\Gamma(a, z)$、 $\gamma(a, z)$ | $\Gamma(a, z) = \int_z^\infty t^{a-1} e^{-t} \thinspace dt$； $\gamma(a, z) = \Gamma(a) - \Gamma(a, z)$ | 对 $z$ 的割线 $(-\infty, 0]$，取上侧极限； $a$ 为正整数时是 $z$ 的整函数 | $\Gamma(1, z) = e^{-z}$； $\Gamma(1/2, z) = \sqrt{\pi} \operatorname{erfc}(\sqrt{z})$； $\Gamma(0, z) = E_1(z)$； $\Gamma(a+1, z) = a \Gamma(a, z) + z^a e^{-z}$ | 对 $z$： $-z^{a-1} e^{-z}$；对 $a$ 保持形式 |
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

$\Gamma$ 与 $\ln\Gamma$ 的任意精度求值分四个区域。显式整数与半整数用闭式。 $\lvert z \rvert$ 足够大时用 Stirling 级数 $\ln\Gamma(z) = (z - 1/2) \log(z) - z + \log(2\pi)/2 + \sum_{k=1}^{n-1} B_{2k}/(2k (2k-1) z^{2k-1}) + R_n(z)$。这是渐近级数，最小项约为 $e^{-2\pi \lvert z \rvert}$，所以达到 $p$ 位二进制精度需要 $\lvert z \rvert$ 不小于约 $0.11 p$。自变量不够大时先用递推 $\Gamma(z) = \Gamma(z+r)/(z (z+1) \cdots (z+r-1))$ 上移，乘积用二分法计算。 $\operatorname{Re} z$ 为负或较小时用反射公式，极点附近的奇性完全由 $\sin(\pi z)$ 承担。余项界取自 DLMF 5.11(ii)：实正 $z$ 时余项不超过首个省略项且同号；复 $z$ 时再乘以 $\sec^{2n}(\operatorname{ph}(z)/2)$，其中 $\operatorname{ph}$ 表示辐角，这给出可直接用于 `Certified` 结果的严格界。 $\ln\Gamma$ 的主分支必须由 Stirling 级数与递推中各 $\log$ 的和构成，不能对 $\Gamma$ 取对数（Hare 1997）。Lanczos（1964）与 Spouge（1994）近似面向固定精度：Spouge 公式有简单的先验误差界但系数相消严重，Lanczos 系数需为每个精度预先计算且没有简单的误差公式（Pugh 2004 的分析），它们属于 X6 的机器浮点路径，不用于任意精度路径。

$\psi$ 与 $\psi^{(m)}$ 使用同构的渐近级数、递推上移和反射公式；有理自变量的 $\psi$ 由 Gauss 的 digamma 定理给出闭式。所需的 Bernoulli 数来自 A8 并缓存。

不完全 $\Gamma$ 按自变量与参数的相对大小分区： $\lvert z \rvert$ 小于约 $\lvert a \rvert + 1$ 时用收敛级数 $\gamma(a, z) = e^{-z} z^a \sum_{k \ge 0} z^k/(a (a+1) \cdots (a+k))$； $\lvert z \rvert$ 较大时对 $\Gamma(a, z)$ 用 Legendre 连分式或渐近展开 $z^{a-1} e^{-z} \sum (a-1) (a-2) \cdots (a-k)/z^k$； $a$ 与 $z$ 同时很大且接近时用 Temme（1979）的一致渐近展开，其主项是 $\operatorname{erfc}(\eta \sqrt{a/2})/2$， $\eta$ 由 $\eta^2/2 = \lambda - 1 - \log(\lambda)$、 $\lambda = z/a$ 确定。 $P$ 与 $Q$ 中较小的一个直接计算，另一个取补；绝不能用 1 减去接近 1 的量得到尾概率。不完全 Beta 用 DiDonato 与 Morris（1992）的连分式，在 $x \lt (a+1)/(a+b+2)$ 时收敛快，否则先用对称关系交换参数。连分式的严格截断界不易得到；需要 `Certified` 等级时改走超几何表示，用 Johansson（2019）对 $\mathstrut_1F_1$、 $U$ 与 $\mathstrut_2F_1$ 级数给出的尾项界。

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

函数方程是不依赖外部参考的自检：在随机复点上检验递推、反射与倍元公式； $P + Q = 1$ 的两项分别独立计算； $I_x$ 的对称关系；反函数的往返 $P(a, P^{-1}(a, p)) = p$。相邻算法区域在重叠带内互相比较（级数对连分式、Stirling 对递推）。整数与半整数点对照精确闭式和整数阶乘。高精度参考取 mpmath 与 Arb。必须覆盖的反例： $\Gamma(0)$ 与负整数、 $\ln\Gamma(-5/2)$ 的虚部、极小的尾概率（例如 $Q(1/2, 50) = \operatorname{erfc}(\sqrt{50})$，约为 $1.5 \times 10^{-23}$，不得舍入为 0）、 $a$ 与 $z$ 同大的过渡区。

### A4 误差与指数积分族

**功能描述**

本子功能包含误差函数及其互补、虚自变量形式和实反函数，Fresnel 积分，指数积分 $\operatorname{Ei}$、 $E_1$ 与对数积分 $\operatorname{li}$，以及正弦、余弦、双曲正弦、双曲余弦积分。

| 函数 | 定义 | 割线与奇点 | 特殊值与恒等式 | 导数 |
| --- | --- | --- | --- | --- |
| $\operatorname{erf}(z)$ | $(2/\sqrt{\pi}) \int_0^z e^{-t^2} \thinspace dt$ | 整函数 | $\operatorname{erf}(0) = 0$；奇函数； $x \to +\infty$ 时趋于 1 | $(2/\sqrt{\pi}) e^{-z^2}$ |
| $\operatorname{erfc}(z)$ | $1 - \operatorname{erf}(z)$ | 整函数 | $\operatorname{erfc}(0) = 1$； $\operatorname{erfc}(-z) = 2 - \operatorname{erfc}(z)$ | $-(2/\sqrt{\pi}) e^{-z^2}$ |
| $\operatorname{erfi}(z)$ | $-i \operatorname{erf}(iz)$ | 整函数 | $\operatorname{erfi}(0) = 0$；奇函数 | $(2/\sqrt{\pi}) e^{z^2}$ |
| 实反函数 | $\operatorname{erf}$ 的反函数定义在 $(-1, 1)$； $\operatorname{erfc}$ 的反函数定义在 $(0, 2)$； $\operatorname{erfi}$ 的反函数定义在全实轴 | 实函数 | 在 0、1、0 处分别取 0 | 设 $y$ 为反函数值： $(\sqrt{\pi}/2) e^{y^2}$、 $-(\sqrt{\pi}/2) e^{y^2}$、 $(\sqrt{\pi}/2) e^{-y^2}$ |
| $S(z)$、 $C(z)$ | $\int_0^z \sin(\pi t^2/2) \thinspace dt$、 $\int_0^z \cos(\pi t^2/2) \thinspace dt$ | 整函数 | 奇函数； $x \to +\infty$ 时都趋于 $1/2$； $C(z) + i S(z) = ((1+i)/2) \operatorname{erf}((\sqrt{\pi}/2) (1-i) z)$ | $\sin(\pi z^2/2)$、 $\cos(\pi z^2/2)$ |
| $E_1(z)$ | $\int_z^\infty e^{-t}/t \thinspace dt$ | 割线 $(-\infty, 0]$，取上侧极限；0 是对数奇点 | $E_1(z) = \Gamma(0, z)$； $x \gt 0$ 时 $E_1(-x) = -\operatorname{Ei}(x) - i\pi$ | $-e^{-z}/z$ |
| $\operatorname{Ei}(x)$ | 实数 $x$ 非零； $\int_{-\infty}^x e^t/t \thinspace dt$， $x \gt 0$ 时取 Cauchy 主值 | 实函数；0 是对数奇点 | $x \gt 0$ 时 $\operatorname{Ei}(-x) = -E_1(x)$、 $\operatorname{Ei}(x) = \operatorname{Chi}(x) + \operatorname{Shi}(x)$ | $e^x/x$ |
| $\operatorname{li}(x)$ | $\operatorname{Ei}(\log(x))$， $x \gt 0$ 且 $x$ 不为 1 | 实函数；1 是对数奇点 | 唯一正零点 $\mu = 1.4513692348\ldots$ | $1/\log(x)$ |
| $\operatorname{Si}(z)$、 $\operatorname{Shi}(z)$ | $\int_0^z \sin(t)/t \thinspace dt$、 $\int_0^z \sinh(t)/t \thinspace dt$ | 整函数 | 奇函数； $x \to +\infty$ 时 $\operatorname{Si}(x)$ 趋于 $\pi/2$ | $\sin(z)/z$、 $\sinh(z)/z$ |
| $\operatorname{Ci}(z)$、 $\operatorname{Chi}(z)$ | $\gamma + \log(z) + \int_0^z (\cos(t) - 1)/t \thinspace dt$； $\gamma + \log(z) + \int_0^z (\cosh(t) - 1)/t \thinspace dt$ | 割线 $(-\infty, 0]$，来自 $\log(z)$，取上侧极限；0 是对数奇点 | $x \to +\infty$ 时 $\operatorname{Ci}(x)$ 趋于 0 | $\cos(z)/z$、 $\cosh(z)/z$ |

Fresnel 积分采用 DLMF 的归一化（被积函数含 $\pi/2$）；不含该因子的另一种归一化是不同的登记名称。DLMF 只对实自变量定义 $\operatorname{Ei}$，其复延拓在各系统中约定不一，首批只提供实 $\operatorname{Ei}$，复自变量使用 $E_1$。反函数只提供实函数，不做复延拓。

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

这些函数都是不完全 $\Gamma$ 与合流超几何函数的特例： $\operatorname{erf}(z) = (2z/\sqrt{\pi}) \mathstrut_1F_1(1/2; 3/2; -z^2)$， $\operatorname{Re} z \gt 0$ 时 $\operatorname{erfc}(z) = \Gamma(1/2, z^2)/\sqrt{\pi}$， $E_1(z) = \Gamma(0, z)$。因此它们共用 X3 的同一套级数与渐近内核，区别只在分区阈值和为避免相消所做的改写。

$\operatorname{erf}$ 分三个区域。 $\lvert z \rvert$ 较小时用 Maclaurin 级数；实自变量时改用各项同号的形式 $\operatorname{erf}(z) = (2/\sqrt{\pi}) e^{-z^2} \sum_{n \ge 0} 2^n z^{2n+1}/(1 \cdot 3 \cdots (2n+1))$，相邻项之比为 $2z^2/(2n+3)$，尾项由几何级数界住。 $\operatorname{Re} z \gt 0$ 且 $\lvert z \rvert$ 较大时直接计算 $\operatorname{erfc}$：渐近展开 $\operatorname{erfc}(z) \sim (e^{-z^2}/(z \sqrt{\pi})) (1 - 1/(2z^2) + 3/(4z^4) - \cdots)$ 的最小项约为 $e^{-\lvert z \rvert^2}$，只有 $\lvert z \rvert^2$ 不小于约 $0.69 p$（ $p$ 为目标位数）时才够用；DLMF 7.12(i) 给出余项界：辐角绝对值不超过 $\pi/4$ 时余项不超过首个省略项。两者之间的过渡带用 $\operatorname{erfc}$ 的连分式（ $\operatorname{Re} z \gt 0$ 时收敛）或加大工作精度的级数。 $\operatorname{Re} z \lt 0$ 时用 $\operatorname{erfc}(-z) = 2 - \operatorname{erfc}(z)$。尾概率必须由互补函数直接给出，这是本族最重要的精度规则。

Fresnel 积分经上表的关系式化为复自变量的 $\operatorname{erf}$，实的大自变量改用辅助函数的渐近展开。 $E_1$ 在小自变量时用 $E_1(z) = -\gamma - \log(z) - \sum_{k \ge 1} (-z)^k/(k \cdot k!)$，正实方向上该级数相消严重，大自变量改用连分式或渐近展开 $(e^{-z}/z) \sum (-1)^k k!/z^k$。正实数上的 $\operatorname{Ei}$ 用各项同号的 $\gamma + \log(x) + \sum x^k/(k \cdot k!)$，没有相消；它的渐近级数各项同号，余项不能简单地用首个省略项界住，首批只在收敛级数有效的范围内给出 `Certified` 结果。 $\operatorname{Si}$ 与 $\operatorname{Ci}$ 在小自变量时用 Maclaurin 级数，大自变量时用辅助函数表示 $\operatorname{Si}(z) = \pi/2 - f(z) \cos(z) - g(z) \sin(z)$、 $\operatorname{Ci}(z) = f(z) \sin(z) - g(z) \cos(z)$，其中 $f(z) \sim (1/z) (1 - 2!/z^2 + 4!/z^4 - \cdots)$， $g(z) \sim (1/z^2) (1 - 3!/z^2 + 5!/z^4 - \cdots)$。

实反函数用 Newton 或 Halley 迭代并以单调性括区证明包络。靠近 $\pm 1$ 时 $\operatorname{erf}$ 的反函数条件数无界，应改为对 $\operatorname{erfc}$ 的反函数求值，并用精确算术从输入算出 $1 - y$。

**实际应用**

- 正态分布：分布函数 $\Phi(x) = \operatorname{erfc}(-x/\sqrt{2})/2$，分位数 $\Phi^{-1}(p) = -\sqrt{2} \operatorname{erfc}^{-1}(2p)$；数字通信中二进制相移键控的误码率 $\operatorname{erfc}(\sqrt{E_b/N_0})/2$。
- 半无限体的非稳态导热与扩散：温度分布含 $\operatorname{erf}(x/(2\sqrt{\alpha t}))$。
- Fresnel 积分描述刀口衍射，Cornu 螺线（回旋线）用作道路与铁路的缓和曲线。
- $E_1$ 是地下水非稳定流 Theis 解中的井函数； $\operatorname{Si}$ 给出 Gibbs 现象的过冲量； $\operatorname{Ci}$ 与 $\operatorname{Si}$ 出现在天线辐射电阻公式中； $\operatorname{li}(x)$ 是素数计数函数的主项。
- 库内：C 域把 $\exp(-x^2)$、 $\sin(x)/x$、 $e^x/x$、 $1/\log(x)$ 的原函数写成本族函数，并在 Laplace 变换表中使用 $\operatorname{erfc}$；M 域的正态分布与分位数直接调用；A3 的半整数阶不完全 $\Gamma$ 化为 $\operatorname{erfc}$。

**接口与结果**

各函数是 `FunctionExpression` 节点。数值求值返回 `NumericResult`：收敛级数与带余项界的渐近展开为 `Certified`，只经连分式的区域为 `Estimated`，结果回显算法区域（拟定）。数值请求的相对容差对尾部值仍然有效，因为 `erfc`、`E1` 直接计算而不是相减得到。实反函数的结果附带括区证书；自变量在定义域外是 `OutsideDomain` 错误。`E1`、`Ci`、`Chi` 的自变量包络与割线相交时返回两侧的并包络；包含原点时状态为 `IndeterminateDomain`。`Ei` 的复自变量不被接受，是非法输入而不是未求值状态。

**前置条件**

cas/F16、cas/F18、cas/F19（积分结果以本族函数表示时需要回代求导）；X2、X3；A1（`log` 与三角函数）、A3（与不完全 $\Gamma$ 的关系和 $\sqrt{\pi}$ 归一化）。

**工程要点**

建议顺序：`erf`、`erfc`、`erfi`；实反函数；`E1`、`Ei`、`li`；`Si`、`Ci`、`Shi`、`Chi`；Fresnel 积分。陷阱：用 $1 - \operatorname{erf}$ 计算尾部；交错级数在大自变量时的相消（需要的额外位数与 $\lvert z \rvert^2$ 成正比）；渐近展开在自变量不够大时无法达到目标精度，必须在选择算法前按目标位数判断而不是事后发现不收敛； $\operatorname{Ei}$ 与 $E_1$ 在负实轴上的关系含 $i\pi$，符号容易写反。每个级数项与每次连分式迭代计费。

**验证方法**

恒等式： $\operatorname{erf}(z) + \operatorname{erfc}(z) = 1$（两项独立计算）、 $\operatorname{erfi}(z) = -i \operatorname{erf}(iz)$、Fresnel 与 $\operatorname{erf}$ 的关系式、 $\operatorname{Ei}(x) = \operatorname{Chi}(x) + \operatorname{Shi}(x)$、 $\operatorname{li}(x) = \operatorname{Ei}(\log(x))$、导数公式与数值差商。区域交界处让级数、连分式和渐近展开互相校验。反函数做往返测试。高精度参考取 mpmath 与 Arb。必须覆盖的反例： $\operatorname{erfc}(10)$ 这类极小尾部、割线上的 $E_1(-2)$、 $\operatorname{li}$ 在 1 附近、反函数自变量贴近定义域端点、Fresnel 两种归一化的混淆。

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
| $\operatorname{Ai}(z)$、 $\operatorname{Bi}(z)$ 及其导数 | 方程 $w'' = z w$ 的两个标准解 | 整函数 | $\operatorname{Ai}(0) = 1/(3^{2/3} \Gamma(2/3))$； $\operatorname{Bi}(0) = 1/(3^{1/6} \Gamma(2/3))$； $\operatorname{Ai} \operatorname{Bi}' - \operatorname{Ai}' \operatorname{Bi} = 1/\pi$ | $\operatorname{Ai}'' = z \operatorname{Ai}$； $\operatorname{Bi}'' = z \operatorname{Bi}$ |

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

整数阶的 $Y_n$ 与 $K_n$ 是极限情形，直接用含 $\psi$ 与 $\log(z/2)$ 的极限级数计算，不对阶做数值微分。Airy 函数在小自变量时用两个 Maclaurin 级数的组合，大自变量时用以 $\zeta = (2/3) z^{3/2}$ 为变量的渐近展开；关系式 $\operatorname{Ai}(z) = (1/\pi) \sqrt{z/3} K_{1/3}(\zeta)$（辐角绝对值小于 $2\pi/3$）用于同 Bessel 路径互校。向后递推与连分式路径的截断误差不由区间算术自动给出，需要另证；因此 `Certified` 结果优先走升幂级数和带余项界的渐近展开（Johansson 2019 把两者统一为 $\mathstrut_0F_1$、 $\mathstrut_1F_1$ 与 $U$ 的严格求值），其他路径标为 `Estimated`。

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

建议顺序：半整数阶与球 Bessel 的精确规则；整数阶与实自变量的 $J$、 $Y$、 $I$、 $K$；一般复阶与复自变量；Hankel 函数；Airy 函数。陷阱：在不稳定方向上递推；非整数阶在负实轴上的取值；半整数阶闭式和球 Bessel 定义式中 $\sqrt{c/z}$ 与 $\sqrt{c}/\sqrt{z}$ 的差别，前者在负实轴上与登记的割线取值差一个符号，这类错误在正实轴和一般复点上的测试中完全不可见，只有在负实轴上及其两侧取点才能发现，注册表的一致性测试必须对每条闭式这样核对； $K_\nu$ 的定义式在 $\nu$ 接近整数时相消，应切换到极限级数；指数增长的 $I_\nu$、 $\operatorname{Bi}$ 与指数衰减的 $K_\nu$、 $\operatorname{Ai}$ 在大自变量时量级悬殊，相对容差必须针对所求函数本身。计费点：级数项、递推步、连分式迭代和精度重试；向后递推的起始阶随精度增长，要在分配前预检。

**验证方法**

Wronski 关系是最有力的自检：它把相邻阶的两类函数联系在一起，任何一类的错误都会破坏它。其他性质测试：阶的递推、导数公式、 $J_{-n}$ 与 $K_{-\nu}$ 的对称、半整数阶对照初等闭式（包括负实轴上的点和紧贴负实轴上下两侧的点）、 $\operatorname{Ai}$ 与 $K_{1/3}$ 的关系、归一化和式。相邻算法区域在重叠带内互相比较。高精度参考取 mpmath 与 Arb。必须覆盖的反例：阶远大于自变量的 $J_\nu$（向前递推失败的情形）、接近整数的 $\nu$、负实轴上的非整数阶、 $J_{1/2}(-1)$ 与 $j_0(-1)$ 这类暴露 $\sqrt{c/z}$ 写法错误的点、原点处的 $Y_0$ 与 $K_0$、大自变量下的相消。

### A6 椭圆函数

**功能描述**

本子功能包含三类完全与不完全椭圆积分的 Legendre 形式、Carlson 对称形式，以及 Jacobi 椭圆函数。文献中自变量有模 $k$、参数 $m = k^2$ 和模角三种写法，第三类积分的特征数符号也有两种约定。本文公式按 DLMF 使用模 $k$ 与特征数 $\alpha^2$；登记的节点以参数 $m$ 为规范自变量（拟定），以模输入时精确转换并回显。

| 函数 | 定义 | 定义域、割线与奇点 | 特殊值与恒等式 | 导数 |
| --- | --- | --- | --- | --- |
| $K(k)$、 $E(k)$ | $K = \int_0^{\pi/2} d\theta/\sqrt{1 - k^2 \sin^2\theta}$； $E = \int_0^{\pi/2} \sqrt{1 - k^2 \sin^2\theta} \thinspace d\theta$ | 作为 $m$ 的函数，割线 $[1, +\infty)$，取下侧极限； $K$ 在 $m = 1$ 是对数奇点 | $K(0) = E(0) = \pi/2$； $E(1) = 1$； $K(1/\sqrt{2}) = \Gamma(1/4)^2/(4\sqrt{\pi})$；Legendre 关系 $E K' + E' K - K K' = \pi/2$（撇号表示把 $k$ 换成 $\sqrt{1 - k^2}$） | $dK/dk = (E - (1 - k^2) K)/(k (1 - k^2))$； $dE/dk = (E - K)/k$ |
| $\Pi(\alpha^2, k)$ | $\int_0^{\pi/2} d\theta/((1 - \alpha^2 \sin^2\theta) \sqrt{1 - k^2 \sin^2\theta})$ | $\alpha^2 = 1$ 是奇点；首要定义域为 $\alpha^2 \lt 1$、 $k^2 \lt 1$ 的实数 | $\Pi(0, k) = K(k)$ | 可由 $K$、 $E$、 $\Pi$ 表示 |
| $F(\varphi, k)$、 $E(\varphi, k)$、 $\Pi(\varphi, \alpha^2, k)$ | 上述三个被积式从 0 到 $\varphi$ 的积分 | 首要定义域为实 $\varphi$，且 $k^2 \sin^2\varphi \lt 1$、 $\alpha^2 \sin^2\varphi \lt 1$ | $F(\pi/2, k) = K(k)$； $F(\varphi, 0) = E(\varphi, 0) = \varphi$； $k^2 \lt 1$ 时 $F(\varphi + n\pi, k) = F(\varphi, k) + 2n K(k)$， $E$ 同理 | 对 $\varphi$： $1/\sqrt{1 - k^2 \sin^2\varphi}$、 $\sqrt{1 - k^2 \sin^2\varphi}$ |
| $R_F$、 $R_C$、 $R_J$、 $R_D$、 $R_G$ | $R_F(x, y, z) = (1/2) \int_0^\infty dt/\sqrt{(t+x) (t+y) (t+z)}$； $R_J(x, y, z, p) = (3/2) \int_0^\infty dt/((t+p) \sqrt{(t+x) (t+y) (t+z)})$； $R_C(x, y) = R_F(x, y, y)$； $R_D(x, y, z) = R_J(x, y, z, z)$ | 各自变量取自去掉 $(-\infty, 0]$ 的复平面； $R_F$ 允许至多一个自变量为 0 | 对称； $R_F(x, x, x) = x^{-1/2}$； $R_F(0, 1, 1) = \pi/2$； $K(k) = R_F(0, 1 - k^2, 1)$； $E(k) = 2 R_G(0, 1 - k^2, 1)$ | 可由同族函数表示 |
| $\operatorname{sn}(u, k)$、 $\operatorname{cn}(u, k)$、 $\operatorname{dn}(u, k)$ | 由 $u = F(\varphi, k)$ 反演： $\operatorname{sn} u = \sin(\varphi)$、 $\operatorname{cn} u = \cos(\varphi)$、 $\operatorname{dn} u = \sqrt{1 - k^2 \operatorname{sn}^2 u}$ | 关于 $u$ 亚纯、双周期，无割线；极点在 $2jK + (2n+1) i K'$（ $j$、 $n$ 为整数） | $\operatorname{sn} 0 = 0$、 $\operatorname{cn} 0 = \operatorname{dn} 0 = 1$； $\operatorname{sn}^2 + \operatorname{cn}^2 = 1$； $k^2 \operatorname{sn}^2 + \operatorname{dn}^2 = 1$； $k = 0$ 时化为 $\sin$、 $\cos$、 $1$； $k = 1$ 时化为 $\tanh$、 $\operatorname{sech}$、 $\operatorname{sech}$ | $\operatorname{sn}' = \operatorname{cn} \operatorname{dn}$； $\operatorname{cn}' = -\operatorname{sn} \operatorname{dn}$； $\operatorname{dn}' = -k^2 \operatorname{sn} \operatorname{cn}$ |

$\operatorname{sn}$、 $\operatorname{cn}$、 $\operatorname{dn}$ 的周期分别是 $(4K, 2iK')$、 $(4K, 2K + 2iK')$、 $(2K, 4iK')$。其余九个 Jacobi 函数是这三个函数的商与倒数，登记为名称但规范化为三个基本函数的表达式。Legendre 形式与 Carlson 形式的换算在 $\lvert \varphi \rvert \le \pi/2$ 时为 $F(\varphi, k) = s R_F(c, d, 1)$、 $E(\varphi, k) = s R_F(c, d, 1) - (k^2/3) s^3 R_D(c, d, 1)$、 $\Pi(\varphi, \alpha^2, k) = s R_F(c, d, 1) + (\alpha^2/3) s^3 R_J(c, d, 1, 1 - \alpha^2 s^2)$，其中 $s = \sin(\varphi)$、 $c = \cos^2\varphi$、 $d = 1 - k^2 s^2$。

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

Jacobi 函数对实自变量与 $0 \lt k \lt 1$ 用下降 Landen 变换：先做上述算术几何平均并保留各 $a_n$、 $c_n$，取 $\varphi_N = 2^N a_N u$，再由 $\sin(2\varphi_{n-1} - \varphi_n) = (c_n/a_n) \sin(\varphi_n)$ 逐级回代到 $\varphi_0$，得 $\operatorname{sn} u = \sin(\varphi_0)$、 $\operatorname{cn} u = \cos(\varphi_0)$、 $\operatorname{dn} u = \cos(\varphi_0)/\cos(\varphi_1 - \varphi_0)$。复自变量先按周期格约化，再用 Jacobi 函数的 theta 函数商表示求值；theta 级数以诺模 $q = \exp(-\pi K'/K)$ 的平方幂次收敛， $\lvert q \rvert$ 接近 1 时先做模变换。模在 $[0, 1]$ 之外的实参数用倒模变换和虚模变换化回标准范围。

**实际应用**

- 单摆的精确周期 $T = 4\sqrt{L/g} \thinspace K(\sin(\theta_0/2))$（ $\theta_0$ 为摆幅），小角近似的修正由此得到。
- 椭圆周长 $4a E(e)$（ $e$ 为离心率）、双纽线弧长、椭球面上的测地线长度。
- 圆电流环的磁场与两同轴线圈的互感以 $K$ 和 $E$ 表示；椭圆（Cauer）滤波器的设计使用 $\operatorname{sn}$ 与 $K$ 的比值。
- Duffing 振子的精确解和浅水中的椭圆余弦波由 $\operatorname{cn}$ 给出。
- 库内：C 域对三次或四次多项式平方根的积分（代数函数情形）以椭圆积分为结果；E 域的非线性振动方程的解用 Jacobi 函数书写； $K(1/\sqrt{2})$ 等特殊值与 A3 相连。

**接口与结果**

节点记录所用的自变量约定并在显示中回显；模、参数与模角三种输入形式精确互换，不产生近似。Legendre 形式与 Carlson 形式是不同节点，换算是显式操作。数值结果返回 `NumericResult`；算术几何平均与 Carlson 倍元路径都有严格界，等级为 `Certified`。 $K$ 在 $m = 1$、 $\Pi$ 在特征数为 1、Jacobi 函数在极点处是 `OutsideDomain` 错误。实参数使被积式在积分区间内出现奇点时（例如 $k^2 \sin^2\varphi \gt 1$ 之后的延拓、需要主值的 $\Pi$），首批返回未求值状态并注明原因，不猜测延拓分支。

**前置条件**

cas/F16、cas/F18；X2、X3；A1（三角、双曲与对数， $R_C$ 是初等函数）、A3（特殊值中的 $\Gamma$）。theta 函数只作为内部数值工具，不登记为用户函数。

**工程要点**

建议顺序：实模的 $K$、 $E$（算术几何平均）； $R_F$、 $R_C$、 $R_D$、 $R_J$、 $R_G$；Legendre 不完全积分与完全 $\Pi$；实自变量的 Jacobi 函数；复自变量与模范围外的延拓。陷阱：模与参数混用是最常见的错误来源，测试必须对每种输入约定各有用例； $\Pi$ 的特征数符号约定；不完全积分在 $\varphi$ 超过 $\pi/2$ 时的拟周期约化； $k$ 接近 1 时 $K$ 的对数增长使绝对误差放大。计费点：每次算术几何平均或倍元迭代、每次平方根、每次精度重试；迭代次数随精度增长，预检工作量。

**验证方法**

独立答案来自定义积分的证书求积（现有的有限区间证书求积可直接用于非奇异情形）和恒等式：Legendre 关系、 $\operatorname{sn}^2 + \operatorname{cn}^2 = 1$、 $k^2 \operatorname{sn}^2 + \operatorname{dn}^2 = 1$、导数公式、周期性、倍元定理本身、Legendre 与 Carlson 两种形式的互算、 $k = 0$ 与 $k = 1$ 的初等退化。算术几何平均与 $\mathstrut_2F_1$ 级数表示 $K = (\pi/2) \mathstrut_2F_1(1/2, 1/2; 1; k^2)$ 互相校验。高精度参考取 mpmath 与 Arb，对照前写明其自变量约定（mpmath 使用参数 $m$）。必须覆盖的反例： $K(1)$、 $m \gt 1$ 的割线取值、 $\varphi$ 为 $\pi/2$ 整数倍、 $k$ 极接近 1、Jacobi 函数的极点。

### A7 超几何族

**功能描述**

本子功能包含合流超几何函数、Gauss 超几何函数、一般 $\mathstrut_pF_q$ 和 Meijer G 函数。它们首先是积分、求和与微分方程结果的统一容器，其次才是直接供用户调用的函数。

| 函数 | 定义 | 定义域与割线 | 特殊值与恒等式 | 对 $z$ 的导数 |
| --- | --- | --- | --- | --- |
| $\mathstrut_pF_q(a_1, \ldots, a_p; b_1, \ldots, b_q; z)$ | $\sum_{k \ge 0} ((a_1)_k \cdots (a_p)_k/((b_1)_k \cdots (b_q)_k)) z^k/k!$， $(a)_k = \Gamma(a+k)/\Gamma(a)$ | $p \le q$ 时是整函数； $p = q+1$ 时级数在 $\lvert z \rvert \lt 1$ 收敛，延拓后割线 $[1, +\infty)$，取下侧极限； $p \gt q+1$ 时只有终止级数有定义；下参数不得为非正整数，除非被上参数抵消 | 上下参数相同可约去；某个上参数为 0 时值为 1；上参数为负整数 $-n$ 时是 $n$ 次多项式 | $(a_1 \cdots a_p/(b_1 \cdots b_q)) \mathstrut_pF_q(a+1; b+1; z)$ |
| $\mathstrut_0F_1(; b; z)$、 $\mathstrut_1F_1(a; b; z)$ | 上式的特例 | 整函数 | $\mathstrut_1F_1(a; a; z) = e^z$；Kummer 变换 $\mathstrut_1F_1(a; b; z) = e^z \mathstrut_1F_1(b-a; b; -z)$； $J_\nu(z) = ((z/2)^\nu/\Gamma(\nu+1)) \mathstrut_0F_1(; \nu+1; -z^2/4)$ | $(a/b) \mathstrut_1F_1(a+1; b+1; z)$ |
| $U(a, b, z)$ | Kummer 方程中由 $z \to \infty$ 时 $U \sim z^{-a}$ 确定的解 | 割线 $(-\infty, 0]$，取上侧极限 | $U(a, a+1, z) = z^{-a}$； $U(a, b, z) = z^{1-b} U(a-b+1, 2-b, z)$ | $-a U(a+1, b+1, z)$ |
| $\mathstrut_2F_1(a, b; c; z)$ | 上式的特例 | 割线 $[1, +\infty)$，取下侧极限；1 是分支点 | Gauss 求和 $\mathstrut_2F_1(a, b; c; 1) = \Gamma(c) \Gamma(c-a-b)/(\Gamma(c-a) \Gamma(c-b))$（ $\operatorname{Re}(c-a-b) \gt 0$）；Euler 变换 $\mathstrut_2F_1(a, b; c; z) = (1-z)^{c-a-b} \mathstrut_2F_1(c-a, c-b; c; z)$；Pfaff 变换 $\mathstrut_2F_1(a, b; c; z) = (1-z)^{-a} \mathstrut_2F_1(a, c-b; c; z/(z-1))$（ $z$ 不在割线 $[1, +\infty)$ 上）； $\mathstrut_2F_1(a, b; b; z) = (1-z)^{-a}$ | $(ab/c) \mathstrut_2F_1(a+1, b+1; c+1; z)$ |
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

`pFq` 节点携带两个有序参数列表和自变量；参数个数是节点的一部分，受请求的节点数限额约束。Meijer G 节点携带四组参数、自变量和围道条件类别（拟定）。数值求值返回 `NumericResult`、保证等级和所用变换（拟定字段）。未被抵消的非正整数下参数是 `OutsideDomain` 错误；发散的非终止级数（ $p \gt q+1$）保持未求值；自变量包络与 $[1, +\infty)$ 相交时返回两侧并包络； $\mathstrut_2F_1$ 在 $z = 1$ 且 $\operatorname{Re}(c-a-b) \le 0$ 时为 `IndeterminateDomain` 或域错误，视能否判定而定。降阶到具名函数是 B 域的显式操作，返回新表达式和所用规则。

**前置条件**

cas/F16、cas/F18；X2、X3；A1、A3（ $\Gamma$、 $\psi$ 与 Pochhammer 符号）。高精度二分求和依赖 X8。Meijer G 的条件判定依赖假设查询。

**工程要点**

建议顺序：`pFq` 节点与终止级数； $\mathstrut_0F_1$、 $\mathstrut_1F_1$ 的数值； $\mathstrut_2F_1$ 在单位圆内及六个变换； $U$ 与渐近展开；一般 $\mathstrut_pF_q$；最后是 Meijer G 的节点、闭包运算和经 Slater 定理的数值。陷阱：变换公式的整数参数差极限；线性变换与反演把割线上的自变量映到新割线的另一侧，Pfaff 变换在 $z \gt 1$ 上、Meijer G 的反演在负实轴上因此不成立（Euler 变换两端取同侧极限，在割线上仍成立），登记的每条变换都要注明在割线上是否有效； $\exp(\pm i\pi/3)$ 附近的盲区；大参数时级数先增长后衰减，停止准则必须在比值稳定小于 1 之后才生效；Meijer G 的参数条件遗漏会产生形式正确而数值错误的结果。计费点：每个级数项、每次变换、每次精度重试；项数与 $\lvert z \rvert$ 和参数大小相关，先估算再分配。

**验证方法**

恒等式测试：Kummer、Euler、Pfaff 变换两侧分别求值；Gauss 求和与 Chu–Vandermonde 终止和；导数公式；邻接关系； $\mathstrut_2F_1$ 的六个变换在公共有效区内互相比较；Meijer G 的反演与乘幂规则。特例对照：化为初等函数、 $\operatorname{erf}$、Bessel、椭圆积分、正交多项式的情形与各子功能的独立实现比较，这是跨子功能的互校。高精度参考取 mpmath 与 Arb。必须覆盖的反例：整数参数差、 $z$ 在 $\exp(\pm i\pi/3)$ 附近、割线上的点（包括 Pfaff 变换在 $z = 3$ 处两端不等）、大负自变量的 $\mathstrut_1F_1$、非终止的 $\mathstrut_2F_0$、非正整数下参数。

### A8 ζ 与多重对数

**功能描述**

本子功能包含 Riemann $\zeta$ 函数、Hurwitz $\zeta$ 函数、Dirichlet $\eta$ 函数、多重对数、调和数，以及 Bernoulli 数、Euler 数和对应的多项式。前四个是复变量的解析函数，后几个在整数指标下是精确的有理数或有理系数多项式。

| 函数 | 定义 | 奇点与割线 | 特殊值与恒等式 | 导数 |
| --- | --- | --- | --- | --- |
| $\zeta(s)$ | $\sum_{n \ge 1} n^{-s}$（ $\operatorname{Re} s \gt 1$），亚纯延拓 | $s = 1$ 是单极点，留数 1；无割线 | $\zeta(0) = -1/2$； $\zeta(2) = \pi^2/6$； $\zeta(2n) = (-1)^{n+1} B_{2n} (2\pi)^{2n}/(2 (2n)!)$； $n \ge 1$ 时 $\zeta(-n) = -B_{n+1}/(n+1)$；函数方程 $\zeta(s) = 2^s \pi^{s-1} \sin(\pi s/2) \Gamma(1-s) \zeta(1-s)$ | 保持为导数节点； $\zeta'(0) = -\log(2\pi)/2$ |
| $\zeta(s, a)$ | $\sum_{n \ge 0} (n+a)^{-s}$（ $\operatorname{Re} s \gt 1$）；首要定义域 $\operatorname{Re} a \gt 0$ | $s = 1$ 是单极点 | $\zeta(s, 1) = \zeta(s)$； $\zeta(s, 1/2) = (2^s - 1) \zeta(s)$； $\zeta(s, a+1) = \zeta(s, a) - a^{-s}$； $\zeta(-n, a) = -B_{n+1}(a)/(n+1)$ | 对 $a$： $-s \zeta(s+1, a)$ |
| $\eta(s)$ | $\sum_{n \ge 1} (-1)^{n-1} n^{-s} = (1 - 2^{1-s}) \zeta(s)$ | 整函数 | $\eta(1) = \log(2)$； $\eta(2) = \pi^2/12$ | 经 $\zeta$ 表示 |
| $\operatorname{Li}_s(z)$ | $\sum_{k \ge 1} z^k/k^s$（ $\lvert z \rvert \lt 1$），解析延拓 | 对 $z$ 的割线 $[1, +\infty)$，取下侧极限； $s$ 为非正整数时是有理函数 | $\operatorname{Li}_1(z) = -\log(1-z)$； $\operatorname{Li}_0(z) = z/(1-z)$； $\operatorname{Re} s \gt 1$ 时 $\operatorname{Li}_s(1) = \zeta(s)$； $\operatorname{Li}_s(-1) = -\eta(s)$； $\operatorname{Li}_2(1/2) = \pi^2/12 - (\log 2)^2/2$； $0 \lt z \lt 1$ 时 $\operatorname{Li}_2(z) + \operatorname{Li}_2(1-z) = \pi^2/6 - \log(z) \log(1-z)$ | 对 $z$： $\operatorname{Li}_{s-1}(z)/z$ |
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

$\zeta(s)$ 与 $\zeta(s, a)$ 在 $\operatorname{Re} s$ 不太小时用 Euler–Maclaurin 求和： $\zeta(s) = \sum_{n=1}^{N-1} n^{-s} + N^{1-s}/(s-1) + N^{-s}/2 + \sum_{k=1}^M (B_{2k}/(2k)!) s (s+1) \cdots (s+2k-2) N^{-s-2k+1} + R$。余项 $R$ 是周期 Bernoulli 函数与 $t^{-s-2M}$ 之积的积分；利用 $\lvert B_{2M}(x) \rvert \le \lvert B_{2M} \rvert$（ $0 \le x \le 1$）得到显式上界， $N$ 与 $M$ 按目标位数成比例选取即可使其小于 $2^{-p}$。Johansson（2015）给出 Hurwitz $\zeta$ 及其导数的完整误差分析。 $\operatorname{Re} s \lt 1/2$ 时用函数方程反射到右半平面；反射公式中的 $\sin(\pi s/2)$ 在负偶数处精确为零，对应平凡零点，应作为精确规则而不是数值相消。

交错级数 $\eta(s)$ 可用 Borwein（2000）的算法加速：用 Chebyshev 多项式构造的权重使 $n$ 项部分和的误差按 $(3 + \sqrt{8})^{-n}$ 几何下降，达到 $p$ 位约需 $0.39 p$ 项，再由 $\zeta(s) = \eta(s)/(1 - 2^{1-s})$ 得到 $\zeta$；该因子在 $s = 1 + 2\pi i k/\log(2)$ 处为零，附近要改用 Euler–Maclaurin。正偶数处用 Bernoulli 数闭式；较大的正整数直接求和 $1 + 2^{-s} + \cdots$，项数很少。虚部很大时的 Riemann–Siegel 公式不在计算器的目标范围内。

多重对数按 $z$ 分区： $\lvert z \rvert$ 不超过约 $1/2$ 时直接求和， $\operatorname{Re} s \ge 0$ 时尾项不超过 $\lvert z \rvert^N/(1 - \lvert z \rvert)$； $\lvert z \rvert$ 较大时用反演公式化到 $1/z$； $z$ 靠近 1 时两者都慢，改用关于 $\mu = \log(z)$ 的展开 $\operatorname{Li}\nolimits_s(e^\mu) = \Gamma(1-s) (-\mu)^{s-1} + \sum_{k \ge 0} \zeta(s-k) \mu^k/k!$（ $\lvert \mu \rvert \lt 2\pi$， $s$ 不是正整数；正整数 $s$ 有含调和数与 $\log(-\mu)$ 的对应形式）。二重对数的函数方程见 Lewin（1981），数值分区见 Wood（1992）。

Bernoulli 数的精确计算有三个层次。小指标用递推 $\sum_{k=0}^n \binom{n+1}{k} B_k = 0$（ $n \ge 1$），成本为二次。较大指标用 $\zeta$ 值： $\lvert B_{2n} \rvert = 2 (2n)! \thinspace \zeta(2n)/(2\pi)^{2n}$，而 von Staudt–Clausen 定理断言 $B_{2n}$ 的分母恰为满足 $(p-1)$ 整除 $2n$ 的全部素数 $p$ 之积，所以只要把分子算到误差小于 $1/2$ 再取整即得精确值。更大的指标可用 Harvey（2010）的多模算法。Bernoulli 多项式由 $B_n(x) = \sum_{k=0}^n \binom{n}{k} B_k x^{n-k}$ 给出。

**实际应用**

- 幂和公式 $\sum_{k=1}^n k^p = (B_{p+1}(n+1) - B_{p+1})/(p+1)$ 是现有多项式求和的闭式来源； $\tan$、 $x/(e^x - 1)$ 等函数的级数系数由 Bernoulli 数给出。
- 黑体辐射： $\int_0^\infty x^3/(e^x - 1) \thinspace dx = \Gamma(4) \zeta(4) = \pi^4/15$，Stefan–Boltzmann 常数由此而来；Bose–Einstein 与 Fermi–Dirac 积分是多重对数。
- 调和数出现在快速排序的平均比较次数和集券问题的期望值 $n H_n$ 中。
- 库内：A3 的 Stirling 级数与 polygamma 需要 Bernoulli 数和 Hurwitz $\zeta$；C 域的求和算法把 $\sum 1/k^2$、 $\sum x^k/k^2$ 这类和写成 $\zeta$ 与多重对数，Euler–Maclaurin 展开用于渐近求和；I 域的序列加速与本子功能的交错级数算法同源。

**接口与结果**

解析函数是 `FunctionExpression` 节点。显式整数指标的 Bernoulli 数、Euler 数与调和数的结果是精确有理数，Bernoulli 与 Euler 多项式的结果是有理系数多项式表达式；它们另有整数域入口（拟定，沿用 `integer` 模块的模式，返回有理数值），供库内其他算法直接取用而不经表达式层。符号指标保持为节点。数值求值返回 `NumericResult`；Euler–Maclaurin 与直接级数路径为 `Certified`。 $\zeta(1)$ 与 $\operatorname{Li}_s(1)$（ $\operatorname{Re} s \le 1$）是域错误或域不可判定； $\operatorname{Li}_s(z)$ 的自变量包络与割线相交时返回并包络。指标过大导致输出位长超限时，按现有阶乘的做法在循环之前以资源错误拒绝。

**前置条件**

cas/F16、cas/F18、cas/F20（整数与组合数、素性判定用于 von Staudt–Clausen 分母）；X2、X3；A1、A3（函数方程中的 $\Gamma$， $H_z$ 与 $\psi$ 的关系）。Bernoulli 数的精确部分只依赖 cas/F20，可以先于本域其他部分交付。

**工程要点**

建议顺序：Bernoulli 与 Euler 数和多项式的精确计算与缓存；调和数； $\zeta(s)$ 的整数特殊值； $\zeta(s)$ 与 $\zeta(s, a)$ 的数值； $\eta$；多重对数。陷阱： $B_1$ 的符号约定；函数方程在负偶数处的精确零； $1 - 2^{1-s}$ 的零点；多重对数在 $z = 1$ 附近和单位圆上的慢收敛； $\zeta(s, a)$ 在 $a$ 为非正整数时的奇点。Bernoulli 数缓存是共享状态，必须是按请求传入或只增不改的表，并计入存储限额，不能成为影响结果的全局可变状态。计费点：每个求和项、每个 Bernoulli 数、每次精度重试。

**验证方法**

独立答案：小指标 Bernoulli 数用递推与 $\zeta$ 方法两条路径互校；幂和公式对照直接求和； $\zeta(2n)$ 的闭式对照数值；函数方程两侧分别求值； $\zeta(s, 1/2)$ 与 $\zeta(s)$ 的关系； $\operatorname{Li}_2$ 的反射公式； $\operatorname{Li}_s$ 对 $z$ 的导数与数值差商； $H_n$ 对照精确有理求和。高精度参考取 mpmath 与 Arb。必须覆盖的反例： $\zeta(1)$、负偶数处的零、 $\operatorname{Re} s$ 为负的大模自变量、 $\operatorname{Li}_s(z)$ 在割线上与 $z = 1$ 处、 $B_1$ 两种约定的差别、指标达到上限时的资源拒绝。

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

A3 与 A8 互相引用：A3 的 Stirling 级数需要 Bernoulli 数，A8 的函数方程需要 $\Gamma$。把 A8 中 Bernoulli 数的精确计算作为独立的第一步即可解开这个环。A3 与 A4 之间同样有环（半整数阶不完全 $\Gamma$ 化为 $\operatorname{erfc}$， $\operatorname{erfc}$ 又可由不完全 $\Gamma$ 计算），解法是让 `erf` 与 `erfc` 先用自己的级数与渐近展开独立交付，两者的关系只作为互校使用。

按依赖给出的建议顺序如下，同一步内的项目互不阻塞。

1. A11、A1、A2，以及 A8 中 Bernoulli 与 Euler 数的精确计算。A11 不依赖任何数值内核，而 E 域与 D 域的递推方程以它为前提，宜最先开始；A1 是其余各子功能的公共基础。
2. A3 的 $\Gamma$、 $\ln\Gamma$、 $\psi$ 与 polygamma；A4 的 $\operatorname{erf}$ 族；A9；A10 中不带参数的族。这一步需要 X2 的注册表已能登记多元函数，X3 已具备级数与渐近展开两类内核。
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
- Wichura，"Algorithm AS 241: The percentage points of the normal distribution"，1988（正态分位数，与 $\operatorname{erf}$ 的反函数等价）。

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
