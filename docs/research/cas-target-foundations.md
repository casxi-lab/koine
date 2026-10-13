# CAS 目标功能的理论基础与工程经验

整理日期：2026-10-13（America/Los_Angeles）。本文为 [CAS 目标功能全集](../../plans/cas-target-scope.md) 的每个域补充实现所需的算法依据、已知陷阱和验证办法。域代号 A–Q 与横切代号 X1–X8 沿用该文档。

本文依据通用文献和 `casxi-cas` 既有实现的做法整理，是候选研究，不代表已采纳的算法选择或任何验收结论。文献按作者、题名和年份给出；本次整理没有逐一在线核对各文献的版本、页码和链接，也没有审计任何参考实现的源码。任务启动时须锁定参考版本、核对原文，并按 [功能计划](../../plans/cas-features.md) 的共同验收要求固定独立答案。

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
12. **快速算术有门槛**。次二次算法只有超过某个规模才更快，阈值随平台变化，必须实测确定；这部分归性能主线。

## 横切前置工程

### X1 系数域抽象

**理论基础**：环与域的层级及其上的通用算法（von zur Gathen 与 Gerhard《Modern Computer Algebra》；Geddes、Czapor 与 Labahn《Algorithms for Computer Algebra》）。域之间的典范同态构成一张图，提升路径必须唯一。

**工程经验**

- 常见的三种组织方式各有代价：泛型加单态化性能好但编译产物膨胀；按域枚举分发简单但热循环有分支开销；"父结构加元素"的模型灵活但每个元素要带父结构引用。现有代码采用"每个域一个显式类型"，扩展时宜先为新域并列新类型，等至少三个域共享同一算法后再抽象。
- 自动提升必须走显式的同态图，且任意两个域之间最多一条路径；同构但表示不同的域（模多项式不同的有限域）不能隐式等同。
- 判零成本随域变化很大：Q 上是常数时间，代数数上需要隔离区间细化，函数域上可能不可判定。通用算法要把判零当作可能失败、带成本的操作。

### X2 函数注册表

**工程经验**

- 把函数知识分散在各个方法里，会导致某个函数有导数规则却没有级数、有数值求值却没有分支约定。用一张数据驱动的表登记每个函数的六项内容，并用测试强制每一项存在。
- 表中的每条恒等式都应附带适用条件，并用随机点上的高精度数值求值做自动校验。
- 以 NIST《Digital Library of Mathematical Functions》的定义、割线和记号为规范来源，偏离之处单列。

### X3 特殊函数数值内核

**理论基础**：球算术与严格截断界（Johansson, "Arb: efficient arbitrary-precision midpoint-radius interval arithmetic", 2017；"Computing hypergeometric functions rigorously", 2019）；二进制分裂；渐近展开的余项界（Olver《Asymptotics and Special Functions》）；数值方法综述（Gil、Segura 与 Temme《Numerical Methods for Special Functions》）。

**工程经验**

- 每个函数通常需要几种算法分区使用：小参数用收敛级数，大参数用渐近展开，中间区域用递推、连分式或变换公式。分区的交界处是错误的集中地，测试要让相邻两种算法在重叠区域互相校验。
- 级数求和中的相消要显式估计，并通过提高工作精度补偿；这与现有"自适应精度、精度不足时返回状态"的模型一致。
- 递推只在稳定方向上使用：对某些函数向前递推稳定，对另一些必须向后递推（Miller 算法）。
- 函数方程（反射公式、倍元公式、Wronskian 关系）是不依赖外部参考的自检手段。

### X4 重写引擎

**理论基础**：项重写的终止性与合流性（Baader 与 Nipkow《Term Rewriting and All That》）；交换结合匹配是 NP 完全问题；多对一匹配的判别网；等式饱和与 e-graph 的代价提取（Willsey 等, "egg: Fast and Extensible Equality Saturation", 2021）。

**工程经验**

- 规则集一般既不终止也不合流，实际系统依靠应用顺序与步数上限。应把步数和代价作为预算的一部分，并保证相同输入和限额得到相同结果。
- "在有限候选中按代价选优"比"不断应用规则直到不动点"更可预测，也自然适配预算模型。
- 每条规则的可靠性要有测试：在满足守卫条件的随机点上，对规则两端做高精度数值求值比较。
- 交换结合匹配的回溯必须计费，否则含多个序列通配的模式会指数爆炸。

### X5 集合值与受控迭代

**工程经验**

- 集合的每个元素保持类型化的拥有式值，不退化成字符串或统一的表达式树。
- 嵌套集合的成本要递归计入环境限额；惰性序列每产生一个元素计费一次。
- 循环的终止由预算保证，不要求用户证明终止；预算耗尽是资源错误，不是循环的正常出口。

### X6 机器浮点路径

**理论基础**：IEEE 754 浮点算术；无误差变换（TwoSum、TwoProduct）与双双精度；验证数值方法（Rump, "Verification methods: rigorous results using floating-point arithmetic", 2010；Tucker《Validated Numerics》）。

**工程经验**

- 标准 Rust 不提供可移植的舍入方向控制，向外舍入的区间需要用无误差变换或逐运算的单位末位补偿来实现。
- 各平台数学库的初等函数通常不是正确舍入的，结果会随平台变化。要保证跨平台可重现，需要自带实现或使用正确舍入的实现；在本项目中数学库本身由 System 提供，这一点属于 IF-21 的协同范围。
- 浮点路径的结果类型必须与区间路径分开，否则无包络的结果会混入需要证书的计算。

### X7 稳定值编码

**工程经验**

- 现有类型大多已有规范形，编码应直接编码规范形的不变量，而不是内部布局。
- 解码一律经受检构造器，使损坏或恶意的输入无法构造出违反不变量的对象；接收方再按自身限额重验。
- 编码带版本号，并明确哪些内容永不编码：计算过程中的临时存储、借用引用、环境指针。
- 同值同码使编码可以用作缓存键；这要求集合、条件列表等内容有确定的排序。

### X8 渐近快速算术

**理论基础**：Karatsuba、Toom–Cook 与基于 FFT 的整数乘法；半 GCD；多项式乘法的 Kronecker 代换与数论变换；模方法与有理重建（Brent 与 Zimmermann《Modern Computer Arithmetic》）。

**工程经验**：按现有规则，任何低层优化都要保留可移植参考路径，由完整负载的实测决定是否采用。高精度特殊函数、大整数分解和大次数多项式运算在没有次二次乘法时会很快触及实用上限，规划这些子功能的规模承诺时要以实测为准。

## A 函数库与特殊函数

**理论基础**

- 规范来源：NIST《Digital Library of Mathematical Functions》；Abramowitz 与 Stegun《Handbook of Mathematical Functions》。
- Γ 族：Stirling 级数、Lanczos 与 Spouge 近似、反射与倍元公式；不完全 Γ 的一致渐近展开（Temme）；不完全 Beta 的连分式（DiDonato 与 Morris 1992）。
- 椭圆积分：算术几何平均、Landen 变换、Carlson 对称形式及其倍元算法。
- 超几何函数：级数、解析延拓的变换公式、合流情形的渐近展开；Meijer G 函数作为统一表示。
- Lambert W：Corless 等, "On the Lambert W Function", 1996，包含各分支的结构与迭代求值。
- 正交多项式：三项递推、Rodrigues 公式、生成函数。

**工程经验**

- 多值函数在割线上的取值约定要逐函数写明，并让符号化简和数值求值使用同一约定；反三角与反双曲函数的割线尤其容易在不同系统间不一致。
- 整数与半整数参数的特殊情形（Bessel 函数化为初等函数、Γ 在负整数的极点）应作为精确规则处理，而不是让数值算法在奇点附近挣扎。
- 尾部概率依赖互补函数（erfc、上不完全 Γ）的直接计算，不能用 1 减去主函数。
- 按"六项内容"逐函数交付，比先做完所有函数的符号部分再补数值部分更可控。

**独立参考**：Arb/FLINT 与 mpmath 的高精度值；DLMF 给出的恒等式与特殊值。

## B 化简改写与假设推理

**理论基础**

- 不可判定性：Richardson, "Some undecidable problems involving elementary functions of a real variable", 1968。在 Schanuel 猜想下某些常数类可判定，但不能作为无条件证明。
- 规范形与范式的区别：规范形保证相等的对象表示相同，范式只保证零表示为零。多项式和有理函数有规范形，一般初等表达式没有。
- 三角化简：Fu、Zhong 与 Zeng, "Automated and readable simplification of trigonometric expressions", 2006；Groebner 基方法把三角恒等式化为多项式理想成员问题。
- 根式去嵌套：Borodin、Fagin、Hopcroft 与 Tompa 1985（平方根情形）；Landau 1992（一般情形）；Zippel 1985。
- 指数对数的代数相关性：Risch 结构定理。

**工程经验**

- "最简"没有统一定义，化简的目标度量必须显式并可由用户选择；默认度量的变化会改变大量输出，应视为兼容性变更。
- 对数与幂的合并规则大多只在假设下成立；把所需假设写进结果条件，比拒绝变换或悄悄应用都好。
- 零判定分三层实现：结构可判定的类给证明；其余先做区间数值求值，区间不含零即证明非零；区间含零且无法进一步判定时返回未知。
- 假设系统要避免全局状态；现有实现中假设是不可变快照并随表达式保存，扩展时保持这一点。

**独立参考**：SymPy、Maxima 的化简结果只能作等价性对照（数值抽查加符号差为零），不能逐字符比较。

## C 符号微积分

**理论基础**

- 不定积分：Risch 算法的超越情形，包括 Hermite 约化、多项式部分的约化、留数判据、Risch 微分方程和参数对数导数问题（Bronstein《Symbolic Integration I: Transcendental Functions》第二版, 2005）。代数情形见 Trager 的博士论文（1984）与 Davenport（1981）。并行 Risch（Risch–Norman）是不完备但实用的启发式。
- 对数部分：Rothstein–Trager 结式与 Lazard–Rioboo–Trager 算法；现有有理函数积分的根对数和属于这一类。
- 特殊函数结果与定积分：Meijer G 函数的卷积定理（Adamchik 与 Marichev 1990；Roach 1996、1997）；Prudnikov、Brychkov 与 Marichev 的积分表可作为语料。
- 极限：Gruntz, "On Computing Limits in a Symbolic Manipulation System", 1996，基于最速变化项集合与级数展开。
- 级数：Newton–Puiseux 展开；惰性幂级数；复合与反演的 Brent–Kung 算法；渐近尺度。
- 求和：Gosper 1978；Zeilberger 的创造性伸缩 1990–1991；Petkovšek、Wilf 与 Zeilberger《A = B》, 1996；有理函数求和的 Abramov 算法；嵌套和的 Karr 算法 1981。
- 变换：性质规则加变换表，Laplace 与 Mellin 变换可经 Meijer G 函数统一处理。

**工程经验**

- 完整的 Risch 算法体量很大，宜分阶段：先做纯对数与指数塔并给出非初等证明，再加入三角函数（经正切或复指数处理），代数情形最后且只做限定类。
- 塔的构造需要判断新生成元与已有生成元是否代数相关，这依赖结构定理和零判定，是实现中最脆弱的环节。
- Meijer G 方法的收敛条件复杂，结果常需再化简才可识别；每个结果都要用数值积分抽查。
- Gruntz 算法依赖可靠的零判定和级数展开；有界振荡函数不属于指数对数函数类，要单独处理并返回上下极限。
- 级数运算应携带余项的阶，截断误差不能悄悄丢弃；现有实现已区分局部渐近阶和数值误差界。
- 变换结果必须带收敛域；Fourier 变换的归一化约定要参数化，否则无法与任何参考对照。

**独立参考**：求导回代是积分的主证据；Zeilberger 证书可独立验证；数值求积、数值求和与高精度参考用于抽查。

## D 方程不等式与递推

**理论基础**

- 多项式系统：Groebner 基与消元（Cox、Little 与 O'Shea《Ideals, Varieties, and Algorithms》；Becker 与 Weispfenning《Gröbner Bases》）；改变单项式序的 FGLM 算法（Faugère、Gianni、Lazard 与 Mora 1993）；基于线性代数的 F4（Faugère 1999）；三角分解与正则链（Wu；Lazard；Kalkbrener；Moreno Maza）；参数系统的 comprehensive Groebner 系统（Weispfenning 1992）。
- 实代数几何：柱形代数分解（Collins 1975）及其投影算子的改进（McCallum 1988；Hong 1990；Brown 2001）；部分柱形分解（Collins 与 Hong 1991）；低次情形的虚拟代换（Weispfenning 1988、1997）；综述见 Basu、Pollack 与 Roy《Algorithms in Real Algebraic Geometry》。
- 丢番图方程：线性情形化为 Hermite 或 Smith 形；Pell 方程经连分数；二元二次型的约化（Cohen《A Course in Computational Algebraic Number Theory》）。
- 递推：常系数线性递推的特征多项式方法；多项式系数递推的多项式解与有理解（Abramov）；超几何解（Petkovšek 的 Hyper 算法, 1992）。

**工程经验**

- 柱形代数分解在变量数上是双指数复杂度（Davenport 与 Heintz 1988），变量序对实际耗时影响极大；应让变量序成为显式输入，并提供启发式建议而不是自动重排。
- 提升阶段需要在代数数样本点上做多项式实根隔离，现有的实代数数与根隔离可以直接复用；这是本项目相对有利的起点。
- 正维系统的结果表示要先定：按分支给出三角组，还是给出准素分量。两者都需要饱和运算来处理"不等于零"的条件。
- 超越方程的反解必须保留周期参数和分支条件，并对每个解代回原方程以排除增根；无法反解的部分作为残余保留，不能静默丢弃。
- 模方法计算 Groebner 基时要处理坏素数和有理重建失败，并用最终的成员验证确认结果。

**独立参考**：解代回原方程；Singular、SymPy 的 Groebner 基在相同单项式序下可逐项对照；柱形分解结果用样本点处的符号验证。

## E 符号微分方程

**理论基础**

- 二阶线性方程的 Liouville 解：Kovacic, "An algorithm for solving second order linear homogeneous differential equations", 1986；高阶情形见 Singer 以及 van der Put 与 Singer《Galois Theory of Linear Differential Equations》。
- 化为特殊函数：通过变量替换识别超几何型与 Bessel 型方程（van Hoeij 及合作者的系列工作）。
- 一阶方程：Prelle 与 Singer 1983 的初等首次积分方法；Lie 点对称方法（Olver《Applications of Lie Groups to Differential Equations》；Cheb-Terrab、Duarte 与 da Mota 关于 Maple 求解器的论文, 1997–1998）。
- 级数解：正则奇点处的 Frobenius 方法。
- 语料：Kamke 的方程集；Polyanin 与 Zaitsev《Handbook of Exact Solutions for Ordinary Differential Equations》。

**工程经验**

- 先分类后求解：分类器的输出本身是结果的一部分，一个方程可以属于多个类型，方法的选择顺序要确定并可回显。
- 通解的形式不唯一，不能与参考系统逐字符比较；验收以代回残差为零加初值校验为准。
- 任意常数必须是具名且不与用户符号冲突的对象；隐式解、参数解和级数解要用不同的结果形式表示，不能都塞成一个等式。
- 奇异解不包含在通解中，容易遗漏；除以可能为零的因子时要把该因子为零的情形单独求解，现有实现已对平衡解这样处理。
- 对称方法的搜索空间无界，必须限定拟设的形式和次数，并在超出时返回"方法不适用"。

**独立参考**：代回与初值校验；Kamke 语料中有已知解的条目。

## F 代数结构与数论

**理论基础**

- 有限域：Lidl 与 Niederreiter《Finite Fields》；多项式分解的 Berlekamp 算法、不同次分解与 Cantor–Zassenhaus 等次分解（1981）；不可约性的 Rabin 判别法；兼容嵌入用的 Conway 多项式。
- 理想：准素分解的 Gianni–Trager–Zacharias 算法（1988）与 Shimoyama–Yokoyama 算法；饱和的 Rabinowitsch 技巧；Hilbert 级数；参考 Greuel 与 Pfister《A Singular Introduction to Commutative Algebra》。
- 整环上的矩阵：Kannan 与 Bachem 1979 的多项式时间 Hermite/Smith 算法；模行列式方法（Domich、Kannan 与 Trotter 1987；Iliopoulos 1989）；Storjohann 的博士论文（2000）。
- 格：LLL 算法（Lenstra、Lenstra 与 Lovász 1982）；整数关系的 PSLQ 算法（Ferguson 与 Bailey）。
- 数论：Cohen《A Course in Computational Algebraic Number Theory》；Crandall 与 Pomerance《Prime Numbers: A Computational Perspective》。分解方法包括 Pollard rho 与 p−1、椭圆曲线法（Lenstra 1987）、二次筛。素性证明包括 Pocklington–Lehmer 证书、椭圆曲线素性证明、APR-CL。模平方根用 Tonelli–Shanks，离散对数用大步小步法与 Pohlig–Hellman，二次型表示用 Cornacchia 算法。
- 置换群：Schreier–Sims 算法及基与强生成集（Holt《Handbook of Computational Group Theory》；Seress《Permutation Group Algorithms》）。

**工程经验**

- 有限域元素的表示要按规模区分：小域可用离散对数表，一般情形用多项式基；模多项式的选取规则必须确定，否则同一个域在不同会话中不兼容。
- 现有的素域多项式工具模数限 32 位，是为分解 Q 上多项式服务的；公开的有限域需要任意精度的素数，不能直接沿用。
- Hermite 与 Smith 形的系数膨胀是主要风险，应从一开始就使用模方法或行列式界；变换矩阵不唯一，验收用恒等式而不是与参考逐项比较。
- 现有的不变因子是由特征多项式分解加秩计算得到的，只适用于域上方阵的特征矩阵；一般的 Smith 形实现完成后，两者可以互为独立校验。
- Baillie–PSW 检验至今没有已知反例，但不是证明；素性证书的格式应可由独立程序验证。
- 分解算法的可行规模强烈依赖平台和大整数乘法的速度，规模承诺要以实测为准并写入契约。
- 随机化的 Schreier–Sims 需要验证步骤才能给出确定结论，否则结果应标为未经证明。
- 准素分解是本域算法最重的部分；零维情形可控，一般情形宜先只承诺零维加等维分解。

**独立参考**：PARI/GP、FLINT、Singular；重组、幺模恒等式与成员证书。

## G 线性代数补全

**理论基础**

- 数值线性代数：Golub 与 Van Loan《Matrix Computations》；Higham《Accuracy and Stability of Numerical Algorithms》与《Functions of Matrices》（Schur–Parlett 方法、矩阵符号函数、分数幂）。
- 矩阵束：Kronecker 规范形；广义特征值的 QZ 算法（Moler 与 Stewart 1973）。
- 矩阵方程：Sylvester 方程的 Bartels–Stewart 算法（1972）。
- 稀疏方法：Saad《Iterative Methods for Sparse Linear Systems》；隐式重启 Arnoldi（Lehoucq、Sorensen 与 Yang 的 ARPACK）；近似最小度排序（Amestoy、Davis 与 Duff 1996）；Davis《Direct Methods for Sparse Linear Systems》。
- 无分式消元：Bareiss 1968。
- 验证方法：Krawczyk 算子与区间残差迭代（Rump 2010）；Gershgorin 圆盘。

**工程经验**

- 符号矩阵的消元必须用无分式算法，否则中间表达式会失控；每次除法都是一个潜在的零主元分支。
- 参数矩阵的谱按判别式分支时，分支数会迅速增长；应沿用现有做法，只在声明的可判定分支族内承诺完整，其余保留条件。
- Jordan 形和 Kronecker 形在数值上不稳定，只在精确域提供；数值路径给 Schur 形和 QZ 分解。
- 稀疏直接法的性能几乎完全取决于排序和符号分析；正确性与排序性能应分开验收，现有稀疏 LU 已这样处理。
- 迭代法的内部递推残差会偏离真实残差，验收必须用原方程的残差；现有实现已遵守。

**独立参考**：精确域上的重组恒等式；小规模问题的精确答案；LAPACK 与 SciPy 的 binary64 行为对照。

## H 向量微积分与张量

**理论基础**

- 正交曲线坐标下的算子由标度因子给出；一般坐标用度量张量与 Christoffel 符号。
- 微分形式与外微分；广义 Stokes 定理统一了 Green、Stokes 与 Gauss 定理。
- 张量指标规范化：Butler–Portugal 算法（Manssur、Portugal 与 Svaiter 2002），把单项式的规范化化为置换群的双陪集代表元问题；工程实现参考 xAct 的 xPerm（Martín-García 2008）与 Cadabra（Peeters 2007）。

**工程经验**

- 曲线坐标下的结果化简强依赖三角恒等式；没有 B 域的三角化简，球坐标的 Laplace 算子都很难给出可读形式。
- 坐标变换有奇异集（原点、极轴），必须作为域条件随结果保留，这与现有保留原定义域的做法一致。
- 物理学惯例与数学惯例的球坐标角度命名相反，必须显式选择并回显。
- 指标规范化的最坏情形是指数复杂度；多项对称性（如 Bianchi 恒等式）不能由单项规范化处理，首批应声明不覆盖。
- 多维数组与张量是两个概念：数组只有形状，张量还有变型和坐标系；两者用不同类型，避免把数组运算误当作张量运算。

**独立参考**：已知度量（球面、Schwarzschild 等）的曲率；积分定理两侧分别计算后比较。

## I 数值逼近求积与变换

**理论基础**

- 插值与逼近：重心插值（Berrut 与 Trefethen 2004）；样条（de Boor《A Practical Guide to Splines》）；保形三次插值（Fritsch 与 Carlson 1980）；Chebyshev 技术（Trefethen《Approximation Theory and Approximation Practice》）；Remez 算法。
- 求积：Gauss–Kronrod 自适应（Piessens 等的 QUADPACK, 1983）；双指数变换（Takahasi 与 Mori 1974）；振荡积分的 Filon 与 Levin 方法；多维的 Genz–Malik 公式；准随机序列。
- 自动微分：Griewank 与 Walther《Evaluating Derivatives》。
- 序列加速：Richardson 外推、Wynn 的 ε 算法、Levin 变换；交错级数的 Cohen–Rodriguez Villegas–Zagier 方法。
- 多项式数值求根：Aberth–Ehrlich 迭代配合后验包含圆盘。
- 离散变换：混合基 FFT 与任意长度的 Bluestein 算法。
- 区间方法：Moore、Kearfott 与 Cloud《Introduction to Interval Analysis》；Taylor 模型（Makino 与 Berz）。

**工程经验**

- 两次求积结果相近不能证明准确，现有契约已明确这一点；带证书的路径与带估计的路径要在类型上分开。
- 区间算术有依赖性问题和包裹效应，直接对表达式做区间求值会严重高估；均值形式、Taylor 模型和细分是标准对策。
- 高阶多项式插值在等距节点上病态（Runge 现象）；默认方法应是分段的或 Chebyshev 节点的。
- 双指数求积对端点奇性效果很好，但对内部奇点和振荡被积函数会失败且误差估计不可靠；奇点位置应由调用方给出或由符号分析得到。
- 自动微分与符号求导的取舍：小模型用符号导数（可化简、可给区间扩张），大模型用自动微分；两者的结果要能互相校验。

**独立参考**：有闭式解的积分与制造函数；mpmath 与 Arb 的高精度值；区间证书的独立重放。

## J 优化

**理论基础**

- 非线性规划：Nocedal 与 Wright《Numerical Optimization》；序列二次规划；内点滤子线搜索（Wächter 与 Biegler 2006）；有限内存 BFGS（Liu 与 Nocedal 1989）。
- 线性规划：单纯形法与防循环的 Bland 规则（1977）；精确有理求解（Applegate、Cook、Dash 与 Espinoza 2007；Gleixner、Steffy 与 Wolter 的迭代精化, 2016）；Farkas 引理给出不可行证书。
- 全局优化：区间分支定界（Hansen 与 Walster《Global Optimization Using Interval Analysis》；Kearfott）。
- 拟合：稳健损失（Huber）；迭代重加权最小二乘；正交距离回归（Boggs 与 Rogers 的 ODRPACK）。

**工程经验**

- Nelder–Mead 可能收敛到非驻点（McKinnon 1998），结果只能标为启发式。
- 精确有理单纯形法的系数会增长，实用做法是先用浮点求出基，再用精确算术验证并修正；验证通过后结果是精确的。
- 内点法的收敛判据要用原问题的 KKT 残差，而不是障碍子问题的残差；约束规范不成立时乘子不唯一，应作为诊断输出。
- 区间分支定界只适用于低维；维数和盒数上限要显式，未分类的盒必须保留，这与现有区间根搜索的规则相同。
- 多项式目标的精确全局最值可由临界点方程组加实根得到，但要处理下确界不可达的情形。

**独立参考**：有解析解的凸问题；精确线性规划的对偶证书；SciPy 的 binary64 行为对照。

## K 数值微分方程

**理论基础**

- 一般理论与方法：Hairer、Nørsett 与 Wanner《Solving Ordinary Differential Equations I》；Hairer 与 Wanner《Solving Ordinary Differential Equations II》（Radau 与 Rosenbrock 方法）。
- 变阶变步长 BDF：Brown、Byrne 与 Hindmarsh 的 VODE（1989）；Shampine 与 Reichelt, "The MATLAB ODE Suite", 1997；自动刚性切换（Petzold 1983）。
- 微分代数方程：Brenan、Campbell 与 Petzold《Numerical Solution of Initial-Value Problems in Differential-Algebraic Equations》；结构指标分析（Pantelides 1988）；哑导数法（Mattsson 与 Söderlind 1993）。
- 边值问题：Ascher、Mattheij 与 Russell《Numerical Solution of Boundary Value Problems for Ordinary Differential Equations》；残差控制的配置法（Kierzenka 与 Shampine 2001）。
- 时滞方程：方法步与连续输出（Shampine 与 Thompson 2001）。
- 验证积分：Lohner 方法；Nedialkov、Jackson 与 Corliss 的综述（1999）；Taylor 模型。
- 敏感度与延拓：伴随法（Cao、Li、Petzold 与 Serban 2003）；伪弧长延拓与分岔检测（Kuznetsov《Elements of Applied Bifurcation Theory》）。
- 结构保持：Hairer、Lubich 与 Wanner《Geometric Numerical Integration》；指数积分器（Hochbruck 与 Ostermann 2010）。

**工程经验**

- 变阶 BDF 的阶与步长控制细节多，容易不稳定；现有实现先交付后向 Euler 与 BDF2 是合理的起点，扩展到五阶时要用刚性测试集逐阶验证收敛阶。
- 隐式方法中 Newton 迭代的收敛容差要与时间离散误差协调，否则要么浪费迭代，要么让非线性误差污染步长控制。
- 事件定位只能保证检测到符号变化的括区；步内偶数次过零会被漏掉，除非使用区间方法，现有契约已如实声明。
- 微分代数方程的初值必须相容；高指标系统直接积分会漂移，指标约化可以利用本项目已有的符号微分。
- 验证积分的包裹效应使长时间积分的包络发散，只能对小维度和有限时间承诺。
- 伴随法需要保存或重算前向轨迹，要有检查点策略并计入存储预算。

**独立参考**：线性系统的矩阵指数解析解；制造解；收敛阶检验；SciPy 隐式方法的 binary64 对照。

## L 量纲单位与常数

**理论基础**

- 国际单位制手册第九版（2019）：七个定义常数取精确值；ISO/IEC 80000 量与单位；NIST SP 811。
- 常数：CODATA 2022 推荐值。
- 不确定度：《测量不确定度表示指南》（JCGM 100:2008）及其 Monte Carlo 补充件（JCGM 101:2008）。
- 量纲的类型论处理：Kennedy 关于计量单位类型的工作；量纲分析的 Buckingham π 定理。
- 单位编码：UCUM。

**工程经验**

- 温度是仿射量：摄氏度作为温度点和作为温差的换算不同。必须用两个类型，否则加法和换算一定出错。
- 弧度无量纲会带来歧义（力矩与能量同量纲，赫兹与弧度每秒相差 2π）；是否允许把角度作为独立量纲是需要明确的设计决定。
- 同名单位有多个定义：卡路里、加仑、盎司、英尺（美国测量英尺已于 2022 年底停用）。每个变体需要独立的名称，不设含糊的默认。
- CGS-Gauss 制的电磁量与国际单位制不是同一个量体系，不能只靠换算因子互转，需要按物理量指定换算。
- 对数单位（分贝）的加法不对应量的加法，应作为显式的标度函数而不是普通单位。
- 换算因子保持精确有理数或含 π 的精确式，可以避免往返换算的漂移；这与本项目的精确算术天然契合。
- 测量常数会随 CODATA 版次变化；常数集要有版本，并能在环境中固定，以保证旧文档重算结果不变。
- 货币不是物理单位，汇率是随时间变化的外部数据。

**独立参考**：国际单位制手册的换算关系；CODATA 数值表；不相容量纲与仿射换算的反例集。

## M 数据概率与统计

**理论基础**

- 分布：Johnson、Kotz 与 Balakrishnan《Continuous Univariate Distributions》及离散卷。
- 分布函数的数值计算：正态分位数（Wichura 的 AS 241, 1988）；不完全 Beta（DiDonato 与 Morris 1992）；二项与 Poisson 概率的鞍点方法（Loader 2000）。
- 分位数的九种定义：Hyndman 与 Fan, "Sample Quantiles in Statistical Packages", 1996。
- 随机数：Knuth《The Art of Computer Programming》第二卷；计数器式发生器（Salmon、Moraes、Dror 与 Shaw 2011）；xoshiro（Blackman 与 Vigna）；PCG（O'Neill 2014）；统计检验套件 TestU01（L'Ecuyer 与 Simard 2007）；Ziggurat 抽样（Marsaglia 与 Tsang 2000）。
- 推断：Welch 的不等方差 t 检验与 Satterthwaite 自由度；比例的 Clopper–Pearson 与 Wilson 区间；Fisher 精确检验；Shapiro–Wilk 检验（Royston 1995）。
- 数值稳定性：Higham《Accuracy and Stability of Numerical Algorithms》中关于求和与方差计算的章节。

**工程经验**

- 尾部概率要直接计算互补量并在对数尺度上处理，否则极小概率会全部舍入为零或失去相对精度。
- 分位数、样本方差、偏度和峰度各有多种通行定义，不同软件的默认值不同；必须显式选择或回显，否则无法与任何参考对照。
- 精确有理算术使描述统计可以给出精确结果，避免方差计算中的相消；这是相对浮点统计软件的优势，应在契约中保留。
- 可重现性要求抽样算法的输出不依赖平台数学库；基于整数或自控算术的抽样方法可以做到逐位一致，依赖浮点超越函数的方法做不到。
- 计数器式发生器便于为并行任务分叉独立的流，适合后续的多核计算。
- 检验的适用条件（正态性、方差齐性、期望频数）不能由库自动判为满足；结果应列出条件，由使用者或单独的检验确认。
- 回归的数值验证使用 NIST 统计参考数据集，其中包含病态设计矩阵；精确最小二乘路径在这些数据上应给出精确答案。

**独立参考**：R 与 SciPy 的分布函数；NIST 统计参考数据集；精确组合恒等式。

## N 金融与日期计算

**理论基础**

- 资金时间价值方程关于折现因子是多项式方程，内部收益率是其正实根；根的个数由 Descartes 符号法则给出上界，由 Sturm 序列精确计数。
- 日计数约定：ISDA 2006 定义中的 ACT/360、ACT/365、30/360 各变体与 ACT/ACT。
- 舍入：IEEE 754 的各舍入模式，金额常用四舍六入五成双。

**工程经验**

- 多数金融计算器只返回迭代找到的一个内部收益率；现有的精确实根隔离可以给出全部实根及重数，这是可以直接复用的优势。
- 30/360 的各变体只在月末处理上不同，极易混淆；每个变体需要独立的枚举值和月末、闰年的测试用例。
- 摊还表的逐期舍入会累积，末期付款需要调整；舍入发生的位置和规则必须是显式的。
- 现金流的符号约定在不同工具间不一致，要固定一种并回显。
- 日期使用外推公历，不处理时区；节假日历是外部数据。

**独立参考**：手算的小规模现金流；公开的日计数示例。

## O 语言集合类型与工作流

**理论基础**

- 词法作用域与闭包、卫生的参数重命名（现有实现已具备）。
- 增量计算与依赖跟踪：Mokhov、Mitchell 与 Peyton Jones, "Build Systems à la Carte", 2018；自调整计算与 Adapton（Hammer 等 2014）；电子表格的重算模型。
- 以燃料限制求值来保证终止，与现有的工作额度一致。

**工程经验**

- 反应式重算要避免瞬时不一致：按依赖的拓扑顺序重算，一批变更作为一个事务提交。
- 现有语义是"捕获即冻结"。引入反应式定义后，两种绑定必须在语法和类型上都区分开，否则用户无法预测一个名字的值何时变化。
- 循环依赖要在定义时检测并报错，而不是在重算时发现。
- 库的版本与依赖声明应从一开始就有；没有版本的用户库在文档共享后无法演进。
- 用户代码不能捕获资源错误，否则取消和限额会被绕过。

**独立参考**：用独立解释器重放同一程序；重算结果与全量重算比较。

## P 表达序列化与互操作

**理论基础**

- 标记语言：W3C MathML 3 的表现型与内容型标记；OpenMath 的内容词典。
- 确定性编码：例如 RFC 8949 中 CBOR 的确定性编码规则。
- 证书检查的"怀疑式"方法：Harrison 与 Théry, "A Skeptic's Approach to Combining HOL and Maple", 1998，由不可信的 CAS 给出证书，由证明助手检查。
- 代码生成：公共子表达式消除；面向精度的表达式改写（Panchekha 等的 Herbie, 2015）。

**工程经验**

- 表现型标记有歧义（并置可以是乘法或函数作用），不能作为往返格式；往返只承诺给内容型标记和规范线性形式。
- 结构化输入应直接由编辑器的公式树构造表达式，避免"先转成文本再解析"引入的歧义。
- Python 绑定要处理解释器锁、引用循环和信号：把键盘中断映射到取消令牌，把预算错误映射到专门的异常类型，并保证 Python 的整数与分数类型无损往返。
- 证书格式要以"独立检查器容易验证"为目标来设计：重组恒等式、区间包含关系、线性组合系数，这些都比重放算法简单得多。
- 目标平台不适合即时编译，编译求值宜采用字节码或闭包树；批量求值的收益主要来自消除重复的解析和公共子表达式。

**独立参考**：编码往返与规范性测试；证书由独立实现的检查器验证。

## Q 图形与几何计算内核

**理论基础**

- 可靠绘图：Tupper, "Reliable Two-Dimensional Graphing Methods for Mathematical Formulae with Two Free Variables", 2001，用区间算术保证隐式关系的图形不遗漏。
- 等值线与等值面：marching squares 与 marching cubes（Lorensen 与 Cline 1987）；隐式曲线的延拓追踪。
- 精确几何计算：Yap 的精确几何计算范式；滤波谓词（先用区间判断，不确定时再用精确算术）。
- 几何定理的机械化证明：吴方法（Wu 1978；Chou《Mechanical Geometry Theorem Proving》, 1988）；Groebner 基方法（Kapur；Kutzler 与 Stifter）。
- 动态几何的连续性问题：Kortenkamp 的博士论文（1999）指出连续性与确定性不能同时满足。

**工程经验**

- 等距采样会漏掉窄峰和极点，并在间断处画出虚假的连线；区间算术可以证明某一段上函数连续，从而决定是否连线。
- 图形分析应优先给精确结果，再退到带证书的数值结果；现有的精确根与区间证书使这一分层可以直接实现。
- 几何谓词用浮点判断会导致拓扑不一致；本项目已有精确代数数，可以先用区间滤波，不确定时再做精确判零。
- 几何定理的代数证明需要非退化条件，结论只在这些条件下成立；非退化条件必须作为结果的一部分输出。
- 动态几何中拖动时交点的选择需要明确策略：选择连续性会使构造依赖拖动历史，选择确定性会出现跳变。

**独立参考**：有精确解的图形分析问题；区间包络的独立重放；经典几何定理的已知证明。
