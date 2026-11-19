# 成熟数值库与 CAS 的优化方法

调研日期：2026-10-09。本文研究 GMP、FLINT、SymEngine 与 Symbolica 的实际算法、表示和内存策略，并给出 Casxi 的实验方向。上游设计和性能描述不构成 Casxi 的验收；当前实现和结果见 [CAS 项目页](../../progress/archive/cas.md)，系统责任见 [协同设计](../../../docs/architecture/cas-system-codesign.md)。

## 值得迁移的机制

| 库与依据 | 具体做法 | Casxi 对应实验 | 适用限制 |
| --- | --- | --- | --- |
| [GMP 效率指南](https://gmplib.org/manual/Efficiency) | 减少反复初始化/销毁，适量预留空间；利用规范分数及已知因子减少 GCD，支持原位加减 | 消费临时操作数、复用系数累加器；先交叉约分，省去数学上已证明多余的最终约分 | 乘法的别名复用不一定有利；盲目预留会浪费峰值内存。延迟约分必须控制中间增长 |
| [FLINT fmpq](https://flintlib.org/doc/fmpq.html) 与 [加法实现](https://github.com/flintlib/flint/blob/main/src/fmpq/add.c) | 小分子/分母内联为机器字；按同分母、整数、小数值和一般大数分别处理；加法先提取分母 GCD | 小字面量直接转有界 Rust 整数，溢出回退任意精度；整数和规范分数分开处理 | 不能改变整数位数、工作量、除零和取消语义；不照搬依赖其内部表示的 C 代码 |
| [FLINT fmpq_poly](https://github.com/flintlib/flint/blob/main/doc/source/fmpq_poly.rst) | 用整数系数向量与一个公共分母表示有理多项式；部分内部操作可选择规范化时机 | 稠密有理多项式采用公共分母后端，比较系数膨胀、GCD 次数和稀疏输入代价 | 公共分母可能很大；与逐项有理数不同，需重新定义中间位数和临时存储的计量。不能在现有预算下悄悄换表示 |
| [SymEngine 设计](https://symengine.org/design/design.html) | 内部类型维持严格规范形式；算法能保证规范性时直接构造，避免通用规范化；只读访问避免引用计数增减 | 让私有表达式/多项式保持不变量，借用只读值、移动独占临时值；有证明的交叉约分直接构造结果 | 公开输入仍需验证；通用表达式 DAG 的共享对象不能按独占树处理；不能取消资源检查 |
| [SymEngine 构建说明](https://github.com/symengine/symengine/blob/master/README.md) | 记录分配器引起的基准次序依赖，提供 TCMalloc 选项及多个整数后端 | 分开测用户态分配器、小对象生命周期和数学算法；在完整混合负载中检验尾延迟 | 上游观察不能证明本机问题成因；替换分配器需独立对照，不能改冻结基线来掩盖回退 |
| [Symbolica 多项式求值](https://symbolica.io/docs/guide/polynomials.html) | 多变量 Horner 方案、公共子表达式消除、复用中间变量；可输出数值求值代码，并提供 SIMD 求值类型 | 后续绘图/批量采样建立一次编译、多次求值的执行计划；区分符号构造成本和每点计算成本 | 当前精确求值还保留源表达式错误/预算顺序，不能直接做代数重排；浮点与精确算术也需分别验收 |

## 对当前瓶颈的直接启发

小数值不一定需要换大整数库。`casxi-cas` 锁定的 `num-bigint` 0.4.8 已有单 limb 内联存储；问题之一在于通用十进制转换先创建临时数字向量。应先测量从已验证十进制文本到 `u64`/`u128` 的有界转换，再让任意精度后端承接溢出与长输入，而不是重复实现一套小整数对象。`u128` 由编译器分解到目标机器，不表示 CPU 有单条 128 位整数运算指令。源码依据为该版本的 `src/biguint/convert.rs` 与 `src/big_digit.rs`，具体锁定校验和保存在实现仓库 `Cargo.lock`。

有理数优化依赖数学不变量。对于规范输入 $a/b$、 $c/d$，乘法先消去 $a$ 与 $d$、 $c$ 与 $b$ 的公因子，结果不再需要第三次完整 GCD。加法令 $g=\gcd(b,d)$、 $u=b/g$、 $v=d/g$，则 $t=av+cu$ 与 $uv$ 互素，最后只需消去 $\gcd(t,g)$。同分母、互素分母和零结果还可单独处理。FLINT 的 [有理数乘法](https://github.com/flintlib/flint/blob/main/src/fmpq/mul.c) 与加法实现提供了这些分支的成熟例子。Casxi 仍需自己的独立答案、规范形式与增长边界测试。

稀疏/稠密表示和公共分母是不同实验维度。将映射改成稠密数组只减少查找开销，不会自动消除每个系数的有理数 GCD；反而可能增加零槽位和双份临时空间。先分别验证表示、系数算法与生命周期，才能解释端到端收益及峰值代价。请求内复用也不等同于跨请求缓存，后者还要定义上限、归账和失效。

## 汇编与算法选择的关系

[GMP 乘法算法](https://gmplib.org/manual/Multiplication-Algorithms) 按规模切换基础乘法、Karatsuba、Toom 系列和 FFT；其 [汇编说明](https://gmplib.org/manual/Assembly-Coding) 强调小中规模的进位、宽乘积等基础例程。两者是互补方向：减少一次不必要的 GCD，和把保留下来的移位/乘加做得更快，可以同时成立。

Casxi 应先在相邻规模记录移位、GCD、limb 算术的叶采样占比，再审查最终链接产物是否已经使用进位链、宽乘积和位扫描指令。仅有调用频繁或某段汇编更短，不能证明完整请求收益；M2 的主机画像也不能确定 Cortex-A76 的阈值。底层准入沿用 [协同设计的汇编契约](../../../docs/architecture/cas-system-codesign.md#高频调用模块的汇编优化)。

GCD 也需要规模分派。锁定的 `num-bigint` 0.4.8 在 `src/biguint.rs` 使用 Stein 二进制 GCD，反复移位和减法；[GMP 的 Lehmer 实现](https://gmplib.org/manual/Lehmer_0027s-Algorithm) 则从最高两个 limb 推导多步商序列，用小矩阵批量更新大数。若画像显示多 limb GCD 中的移位占比很高，应同时比较“减少迭代次数”的算法和“加速一次移位”的底层实现。不能仅凭热点名称就决定把现有循环翻译成汇编；数值后端实验须包含不同位数、严重不平衡输入及算法切换点。

## 组件协同的落点

- CAS 负责规范形式、算法选择、输入规模分派、请求内存生命周期和协作检查点。公共分母、Horner/CSE 与新数值后端在有相应负载后分别立项。
- 标准库/用户态分配器负责小对象与临时缓冲策略；内核提供大块页供给、总额度、抢占和回收机制。减少一次堆分配不能直接计为减少一次 syscall。
- 外部数学库及汇编仍在普通 `std` 用户进程中运行；系统须正确保存整数、SIMD、浮点状态和 TLS，并在长原语缺少协作检查点时提供抢占与故障隔离。
- UI/绘图按版本提交批量求值请求，执行计划与缓存记录精度、定义域和输入版本；并行度由作业总额度约束，不让每个库各自占满所有核心。

以上是从库实现推导的实验建议，不自动引入 GMP/FLINT/TCMalloc 依赖，不改变当前公开数值类型或稳定性承诺。后端替换仍须同时考虑 API、构建、许可、移植成本和完整请求的实测收益。

## 外部测试语料与覆盖扩展

核查日期：2026-10-09。当前性能语料只有 13 家族 × 四参数加四错误；近邻根家族始终为四次多项式，细化始终为同一五次多项式。重复计时不能弥补结构覆盖不足。以下是可用来源与建议，尚未导入或实测；当前 [实验验收](../../progress/history/cas/2026-10-09-root-contracts-and-tail-controls.md) 的 PASS 限于冻结语料。

| 来源 | 可补充内容 | 适配边界 |
| --- | --- | --- |
| [SymPy 实根回归](https://github.com/sympy/sympy/blob/master/sympy/polys/tests/test_rootisolation.py)与[因式分解回归](https://github.com/sympy/sympy/blob/master/sympy/polys/tests/test_factortools.py) | 长期历史错误、重数、有理/非首一系数、端点和细化；不同于本地生成后仅交给 SymPy 对照 | 导入数学实例和性质，不能直接复制所有 API 期望；零多项式根计数、结果顺序和合法隔离区间可能语义不同 |
| [FLINT 多项式生成器](https://github.com/flintlib/flint/blob/main/doc/source/fmpz_poly.rst) | 次数/位数可控随机多项式、无实根、不可约构造；形成独立于本地生成器的广覆盖样本 | 这是生成器而非已经导入的固定数据集；固定版本、种子和导出系数哈希，并以独立证书复核 |
| [ANewDsc 作者实验族](https://who.paris.inria.fr/Fabrice.Rouillier/AnewDesc/) | Mignotte/嵌套聚簇、Wilkinson、Chebyshev/Hermite/Laguerre/Legendre、随机/结式问题 | 可按公式独立构造和分层；旧论文的性能表不能当作当前基线，未取得原始种子不能声称重现其随机实例 |
| [MPSolve 官方语料入口](https://numpi.dm.unipi.it/scientific-computing-libraries/mpsolve/)与[多项式格式](https://numpi.dm.unipi.it/scientific-computing-libraries/mpsolve/polynomialfiles/) | src/tests/unisolve 的 .pol 输入；高次数、聚簇、幅度跨度和重根家族 | 当前仅选精确实整数/有理系数；复杂系数、浮点和 secular 输入需另行适配。输入可复用，近似根不能代替精确证书 |
| [Sage 实根文档算例](https://doc.sagemath.org/html/en/reference/polynomial_rings/sage/rings/polynomial/real_roots.html) | 有理区间、重数与根细化的另一组可执行例子 | 仅选 ZZ/QQ；明确实际后端，不能把共享 FLINT 后端的两个包装器算作独立参考 |

[FRISCO 历史目录](https://www-sop.inria.fr/saga/POL/)有一元、多元和 PoSSo 问题，但本次旧站直接访问不稳定、完整下载与数据复用许可未确认，不作为首批必须依赖的来源。[SymbolicData](https://symbolicdata.github.io/)已结束维护，材料归档到 GitHub、旧 RDF 服务关闭，主要适合后续多元/Gröbner 阶段。[SMT-LIB QF_NRA](https://smt-lib.org/logics.shtml)还包含布尔组合及非线性实数约束，当前不能直接当作已支持的求解负载。

建议先选 100–200 个上游固定回归，加可重建的结构族和数千个固定种子样本；这些是拟议规模，不是已经存在的本地测试数。按次数、系数位宽、稀疏度、根分离/重数、公共分母 LCM 与目标精度分层。结构族和随机种子划分开发/留出集，不能把同一模板的邻近参数随机分到两边后声称独立泛化。保留原 56 例作为连续性回归；外部压力集中的正确资源拒绝、超时和未支持项分别记录，不能删掉难例或把更早报错计为成功加速。

答案按因子重组与不可约性、精确根数/隔离证书、有理方程原定义域独立验证；不同合法隔离区间不要求文本一致。导入时固定上游提交，保存来源与适用许可证，原数据和转换程序分开。公开多项式语料仍不能代替会话混合请求、取消阶段和失败后内存释放测试。
