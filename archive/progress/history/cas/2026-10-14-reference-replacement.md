# 2026-10-14 CAS 外部参考答案的替代

用户批准把 cas/0.5/F10 与 cas/0.5/F11 推进到完成并自动合并所产生的 PR。代理执行 cas/0.5/F11/T04：逐项清点依赖外部参考的测试与夹具，能由构造法、代回、恒等式或手算独立复现的改写为 Rust 测试或固定数据，其余删除并记录覆盖变化。约定见 casxi-cas 的 `docs/conventions/testing.md`。本记录是执行记录。

## 清点范围

- 外部参考：`scripts/validate.py --with-<suite>-reference` 选择的 25 个套件 `scripts/verify_<suite>_reference.py`。它们在生成或固定的语料上运行 debug 与 release 的命令行，再与 SymPy 1.14、mpmath、python-flint、NumPy 或 SciPy 的结果比较。这些套件不在 `cargo test` 中运行，`validate.py --functional-only` 默认也不选。
- 夹具：23 个 `scripts/generate_*_cases.py` 只用 Python 标准库（`fractions` 等）按独立模型生成 `fixtures/*.tsv`，`validate.py` 以 `--check` 核对提交的文件与生成结果一致。它们不依赖外部系统，作为固定数据保留；生成脚本随 cas/0.5/F11/T06 归档。
- 不属于正确性参考的：Sage 与 Giac 的外部性能对照、剖析与发布证据脚本，随 cas/0.5/F11/T06 归档，不在本任务替代。

## 方法

六个后台代理按大类并行，每个代理先完整读取所分配的脚本及其引入的模块，逐项列出输入族（固定列表、生成族及种子与范围）、命令、断言的性质和参考系统计算的量，再分类：能由构造、代回、恒等式、测试内证书或手算独立复现的，改写为对应功能模块类别子模块中的 Rust 测试；已有 Rust 测试覆盖的，只登记出处；只能信任参考系统答案的，删除并在功能文档中写明。期望值一律来自构造或测试内独立计算，不调用被测函数求期望值；生成输入用固定种子。每个新测试都做了变异检查（改动期望值或构造后测试必须失败）。

## 结果

| 大类 | 套件 | 新测试 | 主要的独立证据 |
| --- | --- | --- | --- |
| algebra | factor、multivariate、integer | 13 | 由已知不可约因子构造的乘积；测试内的模 p 次数模式不可约证明、Eisenstein 与分圆多项式证明；手算的有序除法；Lucas–Lehmer 与 Pocklington 证书、重复乘法、暴力 CRT |
| equations | root、equation、advanced_equation、ode | 17，另 1 个放在 symbolic | 测试内的 Q[x] 运算、Sturm 计数与根列表核对、Ben-Or 模 p 不可约证明；夹具答案由其因子来源重算；手算的 Groebner 基、范式与消元；代回与残差 |
| linear-algebra | matrix_tools、matrix_domains、orthogonal、spectral、svd、matrix_functions、numeric_matrix、sparse | 29 | 由余子式、消元与 Cramer 法则重算夹具答案；测试内的 Q(i)、Q(√2) 消元；由选定因子与隐藏相似变换构造的矩阵；Penrose 条件、投影的刻画、Smith 形的行列式因子定义；手算闭式与精确残差界 |
| symbolic | function、analysis | 16（另含 equations 的 1 个） | 测试内的乘积法则重求导；原函数求导回代；独立幂级数系数；构造极点的极限；直接求和 |
| numerics | numerical | 10 | 独立网格搜索舍入；测试内精确有理区间（级数与牛顿步）包住初等函数；平方根、超越根的符号变化与闭式积分 |
| nonlinear | nonlinear、root_boxes、fitting、ivp、stiff_ivp、sensitivity | 17 | 测试内 320 位精确级数界；Krawczyk 映像与 Jacobian 的精确区间复算；已知精确极小值与损失；闭式解、制造解与五阶收敛比 |
| environment | user | 5 | 与精确多项式值、阶乘、成员与积分、ODE 结果比较的程序族 |

- 合计新增 108 个测试；其中 4 个在 debug 下较慢，标 `#[ignore]` 并写明原因，由 `cargo xtask check --slow` 运行。
- 另增 6 个命令行用例（`modinv`、带系数与重因子的 `factor` 与 `squarefree`、关闭 rho 的 `ifact`、`primality`、假设之外的 `approx` 点），并给 `f-subs` 在极点处的用例加上标准错误检查；这些输出原来只由参考脚本比较。
- 33 份功能文档的 Verification 改为描述新测试，并写明不再检查的内容；文档不再依赖参考脚本。
- 无参考可替代而删除的只有与另一个浮点求解器的一致性比较：SciPy 的 `root`、DOP853、Radau、`least_squares`，以及 mpmath 的有限差分。其余覆盖变化是范围收窄，按功能写在文档中，主要是：生成实例减少（例如随机实根 80 个减为 48 个，级数 35 个减为 18 个）；生成族改经库接口而不经命令行，命令行输出只在固定用例与终端会话中比较；部分数值比较只到 64 位；对模任意素数都可约的多项式（如 `x^4-10x^2+1`）没有自动不可约证明，只在固定输入上手证；部分符号恒等改为在若干精确点或以 f64 比较。
- 写测试时发现的库行为（未修改）：`FunctionExpression::expanded` 对和的指数不按规范顺序排列参数，相等的乘积可能不消去；矩阵函数代码产生的代数常数 `-i` 的 `sin` 不像解析出的 `sin(-i)` 那样规范化；解析出的 `sqrt(2)` 与 `PrincipalSqrt` 产生的代数根不认作同一值。

## 验证

- 在干净工作树上 `cargo xtask check --slow` 八步通过（debug 与 release 各 868 项，含 4 个慢测试；文档测试 8 项），收据为本机 `projects/calculator/worktrees/casxi-cas/reference-replacement/artifacts/validation/20261014T165904Z/`；`validate.py --functional-only` 35 步通过且 `source_unchanged` 为真，收据在同一目录下的 `20261014T170454.004370Z/`。
- 第一次运行 `validate.py` 时，release 测试中原有的 `running_elimination_assignment_cancellation_preserves_old_binding` 在机器高负载下失败：取消信号晚于计算触发的整数位数上限。空闲时单独重复 30 次均通过；该测试依赖时序，在 cas/0.5/F11/T05 的确定性整理中修正。
- 经 [PR #25](https://github.com/erthoaers/casxi-cas/pull/25) 以合并提交 `646ed13` 进入 `main`。

## 未覆盖项

- 参考脚本、`validate.py` 中的套件开关与参考依赖清单随 cas/0.5/F11/T06 归档；`scripts/release_policy.py` 等工具对这些套件收据的要求一并处理。
- 未同步 Linear。
