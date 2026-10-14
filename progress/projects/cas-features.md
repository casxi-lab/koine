# CAS 功能主线：当前状态

- 更新时间：2026-10-12（America/Los_Angeles）；项目 `cas`，工作状态 IN PROGRESS。
- 定义见 [功能计划](../../plans/cas-features.md)；[版本计划](../../plans/cas-versions.md) 与 [编号映射](../../plans/cas-id-migration.md) 分别管理软件范围和旧别名。
- 固定消费功能协调提交 `d73e2c6df12179bad496e3f6a75094e7c294d563`，实现 `dfe60be1997c74572d4622a8acd93c26a51c4f46` 的原 0.5.0 验收：F00–F23 在声明的主机功能范围 COMPLETE / PASS，包括 F22 用户函数和 F23 综合验收。完整范围与固定身份见 [原验收](../history/cas/2026-10-10-advanced-functions-v05.md)。
- 本次按已批准的映射切换新 0.2.0 / `1fb3165`，28 步切换回归 PASS；当前包与验证身份统一读 [CAS 总览](cas.md)，切换记录不会把旧版本的性能收益转记到新二进制。
- 本页已消费功能协调提交 `93cc0f3e0fbb6829588ec7910a8d09d8f4eb131b`：cas/F24–F31 的 0.3 新功能在声明范围 COMPLETE / PASS，固定功能移交源码 `0c5f0c5` / 当时开发包 `0.3.0-dev.1`。0.2.0 范围截止于 `1fb3165`；此前 [规划与草稿保留](../history/cas/2026-10-10-matrix-planning.md) 保留当时事实。当前交付身份、实际包号与发布审阅结论统一读 [CAS 总览](cas.md)，功能通过不代替性能验收。
- 表内旧包版本仅指原验收制品。主机、资源和真实 PTY 证据保留；System、硬隔离、并行及设备范围仍单独验收。
- F31 验收记录与 0.4 规划的远程交付入口为 [PR #3](https://github.com/erthoaers/casxi-build/pull/3)；具体提交、检查和合并状态以该 PR 为准。
- F32–F40 实现已由 [CAS PR #7](https://github.com/erthoaers/casxi-cas/pull/7) 合入 main；协调记录由 [build PR #6](https://github.com/erthoaers/casxi-build/pull/6) 交付。固定来源、验收绑定与远端回读见 [源码交付记录](../history/cas/2026-10-12-nonlinear-source-delivery.md)。

## 里程碑状态

| ID | 工作状态 | 验证结果 | 当前范围与缺口 |
| --- | --- | --- | --- |
| cas/F00 | COMPLETE | PASS | 普通 Rust std 主机库/CLI、精确有理数、单变量展开/求导、协作预算和验证入口；仅本机 aarch64 macOS |
| cas/F01 | COMPLETE | PASS | 多符号精确表达式、有限规范化与同时代入，Rust API 和 simplify/subs CLI；独立答案、资源边界与主机基线通过 |
| cas/F02 | COMPLETE | PASS | 单变量多项式除法/余数/首一 GCD，有理函数约分、原定义域条件和精确点求值，Rust/CLI 与独立答案通过 |
| cas/F03 | COMPLETE | PASS | 隔离变量环境、原子赋值与版本、连续交互和错误恢复、输入/结果所有权及取消契约；v0.2 主机功能验收通过 |
| cas/F04 | COMPLETE | PASS | Q[x] 平方自由与完整不可约分解、系数/重数、库/CLI/环境、独立答案与资源边界通过；仅主机 |
| cas/F05 | COMPLETE | PASS | 精确有理/代数实根、重数与闭区间计数、全局分离排序和区间细化，Rust/CLI、独立参考与资源边界通过；仅主机 |
| cas/F06 | COMPLETE | PASS | 实数多项式/有理方程、原定义域精确过滤、空集/有限解/允许域恒等解，以及类型化环境/REPL；v0.3 主机验收通过 |
| cas/F07 | COMPLETE | PASS | 功能主线：精确有理数矩阵、零维形状、加减乘/数乘/转置、Rust/一次性 CLI；256 组独立 Fraction 答案和 debug/release 各 123 项测试通过，见 [矩阵验收](../history/cas/2026-10-09-exact-matrices.md) |
| cas/F08 | COMPLETE | PASS | 功能主线：`9ea8c8b` 交付精确消元、秩/行列式/逆/零空间与类型化线性解集；76 组子式/Cramer 独立答案，18 步及 debug/release 各 131 项 Rust 测试通过 |
| cas/F09 | COMPLETE | PASS | 功能主线：矩阵/解集环境与 REPL、版本/回滚和 v0.4；20 步、debug/release 各 140 Rust 与各 22 条真实 PTY 交互通过，见 [验收与移交](../history/cas/2026-10-09-linear-algebra-v04.md) |
| cas/F10 | COMPLETE | PASS | v0.5 首批：多项式原函数/精确定积分、保域分式求导和全入口；21 步、debug/release 各 149 Rust、448 条独立记录与各 34 条 PTY，见 [微积分验收](../history/cas/2026-10-09-calculus-foundation.md) |
| cas/F11 | COMPLETE | PASS | 扩展 GCD、结式/判别式、部分分式与保域复合；22 步、debug/release 各 155 Rust 与各 46 条 PTY，见 [代数进阶验收](../history/cas/2026-10-09-main-and-advanced-algebra.md) |
| cas/F12 | COMPLETE | PASS | 精确实集合、有理不等式、保域布尔组合及全入口；288 组完整符号表，23 步、各 163 Rust 与各 65 条真实 PTY，见 [验收记录](../history/cas/2026-10-09-real-sets.md) |
| cas/F13 | COMPLETE | PASS | 精确实代数标量、四则/整数幂/实根式、代数点保域代入及全入口；24 步、各 173 Rust 与各 85 条 PTY，见 [实代数数验收](../history/cas/2026-10-09-real-algebraic.md) |
| cas/F14 | COMPLETE | PASS | 复代数数、完整复根/矩形证书、嵌入数域分解及全入口；25 步、各 189 Rust 与各 114 条真实 PTY，见 [复数与数域验收](../history/cas/2026-10-09-complex-algebraic.md) |
| cas/F15 | COMPLETE | PASS | 显式多元域、顺序除法/GCD/完整 Q 分解与保域分式；28 步、各 199 Rust、各 144 条 PTY 及各 495 项 SymPy 对照，见 [多元验收](../history/cas/2026-10-09-multivariate.md) |
| cas/F16 | COMPLETE | PASS | 三值假设/快照、保分支函数化简、链式/高阶/偏导与保域代入；31 步、各 215 Rust、176 条 PTY、272 项函数参考，见 [函数验收](../history/cas/2026-10-09-functions.md) |
| cas/F17 | COMPLETE | PASS | 参数退化/原域、Groebner/消元、完整实复零维系统及限定超越解族；34 步、各 229 Rust、205 条 PTY、211 项新参考，见 [方程验收](../history/cas/2026-10-09-advanced-equations.md) |
| cas/F18 | COMPLETE | PASS | 显式精度/舍入、证明包络、实复求值及数值求根/求积；34 步、各 241 Rust、221 条 PTY、399 项数值参考，见 [数值验收](../history/cas/2026-10-10-numerical-evaluation.md) |
| cas/F19 | COMPLETE | PASS | 有理函数与声明初等积分、单侧极限、Taylor/Laurent、求和及定积分收敛，见 [验收](../history/cas/2026-10-10-symbolic-analysis.md) |
| cas/F20 | COMPLETE | PASS | 整数 GCD/Bezout、模运算/CRT、素性与未完成分解标签、组合计算，见 [验收](../history/cas/2026-10-10-integer-tools.md) |
| cas/F21 | COMPLETE | PASS | 一阶线性/可分离、二阶常系数受迫与共振、原域/初值/实际残差，见 [验收](../history/cas/2026-10-10-differential-equations.md) |
| cas/F22 | COMPLETE | PASS | 词法用户函数、显式递归帧、类型成员与精确提升、联合交互/资源回滚，见 [验收](../history/cas/2026-10-10-user-functions.md) |
| cas/F23 | COMPLETE | PASS | 七类进阶覆盖审计、50 步全参考及旧矩阵回归，v0.5.0 固定源码/工具/二进制并移交，见 [验收](../history/cas/2026-10-10-advanced-functions-v05.md) |
| cas/F24 | COMPLETE | PASS | 有理矩阵工具、子空间/秩分解/基变换和可复用 LU；56 步全入口验证，272 文件绑定 `628ba30`，见 [验收](../history/cas/2026-10-10-rational-matrix-tools.md) |
| cas/F25 | COMPLETE | PASS | 精确代数/参数/函数矩阵与条件分支；58 步全入口/参考验证，283 文件绑定 `a12210b`，见 [验收](../history/cas/2026-10-10-matrix-coefficient-domains.md) |
| cas/F26 | COMPLETE | PASS | 精确 QR、LDL/Cholesky、投影和最小二乘；60 步联合验收，288 文件绑定 `d611ace`，见 [验收](../history/cas/2026-10-10-orthogonal-matrices.md) |
| cas/F27 | COMPLETE | PASS | 特征/最小多项式、完整谱、Jordan/有理规范形及 Hermitian 谱；38 步验收，294 文件绑定 `aa4a536`，见 [验收](../history/cas/2026-10-10-spectral-matrices.md) |
| cas/F28 | COMPLETE | PASS | 精确 SVD/伪逆/最小范数和行/像/核投影；38 步、299 文件绑定 `03f3342`，见 [验收](../history/cas/2026-10-10-singular-values.md) |
| cas/F29 | COMPLETE | PASS | 矩阵函数/主值分支和常系数系统；38 步、305 文件绑定 `561698c`，见 [验收](../history/cas/2026-10-10-matrix-functions.md) |
| cas/F30 | COMPLETE | PASS | 可控精度实复数值矩阵、分解/谱/求解和矩阵函数；40 步、317 文件绑定 `0d53b72`，见 [验收](../history/cas/2026-10-10-numeric-matrices.md) |
| cas/F31 | COMPLETE | PASS | 稀疏/结构化、LU、CG/GMRES 与算子；70 步全参考、328 文件绑定 `0c5f0c5`，见 [联合验收](../history/cas/2026-10-10-sparse-matrices.md) |
| cas/F32 | COMPLETE | PASS | 拥有式实模型、结构化微分、点/盒/保守稀疏 Jacobian；声明主机范围及限制见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F33 | COMPLETE | PASS | 阻尼 Newton/LM、尺度、秩与原残差诊断；声明主机范围及限制见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F34 | COMPLETE | PASS | Krawczyk 根盒证书、覆盖树、未知区域及证据去重；声明主机范围及限制见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F35 | COMPLETE | PASS | 非负加权 QR/LM、不可辨识方向及拥有式预测；声明主机范围及限制见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F36 | COMPLETE | PASS | BFGS、有限盒投影、活动集及保守线搜索；声明主机范围及限制见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F37 | COMPLETE | PASS | DP5(4)、匹配稠密输出、连续事件和轨迹接续；声明主机范围及限制见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F38 | COMPLETE | PASS | 后向 Euler/BDF2、隐式残差及显式选择的稠密 LU/稀疏 LU/GMRES；声明主机范围及限制见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F39 | COMPLETE | PASS | 平衡线性化、初值依参的前向敏感度与动态拟合；声明主机范围及限制见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F40 | COMPLETE | PASS | 三条组合流程、全参考回归、资源移交及候选资格审计；声明主机范围及限制见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F41 | PLANNED | NOT RUN | 0.5.0 地基：公开接口的可扩展化与一致性清理 |
| cas/F42 | PLANNED | NOT RUN | 0.5.0 地基：系数域抽象 |
| cas/F43 | PLANNED | NOT RUN | 0.5.0 地基：函数注册表 |
| cas/F44 | PLANNED | NOT RUN | 0.5.0 地基：特殊函数数值内核 |
| cas/F45 | PLANNED | NOT RUN | 0.5.0 地基：重写引擎 |
| cas/F46 | PLANNED | NOT RUN | 0.5.0 地基：集合值与受控迭代 |
| cas/F47 | PLANNED | NOT RUN | 0.5.0 地基：机器浮点路径 |
| cas/F48 | PLANNED | NOT RUN | 0.5.0 地基：稳定值编码 |
| cas/F49 | PLANNED | NOT RUN | 0.5.0 地基：渐近快速算术 |
| cas/F50 | PLANNED | NOT RUN | 0.5.0 地基：地基综合验收与移交 |

## 已执行任务

| Task ID | 工作状态 | 验证结果 | 证据与边界 |
| --- | --- | --- | --- |
| cas/F00/T00 | COMPLETE | PASS | 独立 main 初始提交、英文技术文档/约定、本地钩子、Cargo.lock；真实 CLI，见 [启动验收](../history/cas/2026-10-09-bootstrap.md) |
| cas/F00/T01 | COMPLETE | PASS | 精确小数/有理数、优先级/结合性、字节诊断；固定答案与独立整数/GCD 参考对照，见启动验收 |
| cas/F00/T02 | COMPLETE | PASS | Q[x] 规范化/展开/求导、二项式公式对照；不含一般符号函数或多变量代数 |
| cas/F00/T03 | COMPLETE | PASS | 输入/结构/数值增长/工作量限制、取消标志和截止检查；不含硬 CPU/内存配额或实测取消上界 |
| cas/F00/T04 | COMPLETE | PASS | 格式/Clippy、debug/release 各 18 项集成测试及 1 项 doctest、11 组固定负载主机计时；测试源码与提交逐文件哈希对应 |
| cas/F01/T00 | COMPLETE | PASS | 私有有界符号树与源 AST 分离；明确精确域、常数除法和非负整数符号幂，拒绝符号分母/负幂，见 [符号表达式验收](../history/cas/2026-10-09-symbolic-expressions.md) |
| cas/F01/T01 | COMPLETE | PASS | 常数折叠、和/积收集、同类项/同底幂、线性加组与稳定格式；保留符号乘积和幂，节点/宽度/深度/输出/work 均受限 |
| cas/F01/T02 | COMPLETE | PASS | 同时、部分、符号与数值代入；交换/自引用不递归替换，重用和未使用绑定也重新检查；错误后输入不变，Rust/CLI 入口通过 |
| cas/F01/T03 | COMPLETE | PASS | 320 组独立 Fraction 答案经直接/两阶段代入及原求值路径复核，全部 debug/release 与 CLI 回归通过，16 组新功能规模基线；仅主机功能验收 |
| cas/F02/T00 | COMPLETE | PASS | Q[x] 商余、首一 GCD 和精确点求值；320 组独立稠密 Fraction 答案、重因子/零/常数/有理系数、增长与工作边界通过，见 [有理函数验收](../history/cas/2026-10-09-rational-functions.md) |
| cas/F02/T01 | COMPLETE | PASS | 互素分子/首一分母与原非零条件一并保留；嵌套除法、负幂、零次幂和零乘积不丢失禁用点；接收请求重新检查条件及资源 |
| cas/F02/T02 | COMPLETE | PASS | divrem/gcd/cancel/at 和 Rust API，576 组独立函数值/定义域检查；debug/release、CLI、11 项 Python 测试及新增 16 组基线 PASS；仅主机 |
| cas/F03/T00 | COMPLETE | PASS | 立即赋值、查询/清除、环境隔离、版本和单次修改原子性；320 条独立 Fraction 状态转换、陈旧请求/版本溢出/所有不足预算回滚通过，见 [环境与交互验收](../history/cas/2026-10-09-calculation-environment.md) |
| cas/F03/T01 | COMPLETE | PASS | repl 连续数学命令、let/get/vars/clear、数学与语法错误恢复、退出/EOF、有界输入与 UTF-8 拒绝；原一次性命令与真实主机 PTY 通过 |
| cas/F03/T02 | COMPLETE | PASS | 带输入/环境/提交版本的拥有式结果、域条件复用、请求/取消边界及未来组件契约；debug/release 各 73 项、11 项 Python 测试及全部基线 PASS，包版本 0.2.0 |
| cas/F04/T00 | COMPLETE | PASS | 单位与首一因子/重数、零/常数约定、独立平方自由与不可约结果类型、接收限制和重组通过，见 [因式分解验收](../history/cas/2026-10-09-polynomial-factorization.md) |
| cas/F04/T01 | COMPLETE | PASS | 本原整数化、良素数、Berlekamp、线性多因子 Hensel、带界精确重组；非首一、坏素数与模域可分但 Q 上不可约算例通过 |
| cas/F04/T02 | COMPLETE | PASS | factor/squarefree 的库、CLI、REPL 和拥有式环境；存储/复用重数、赋值失败回滚、旧域条件拒绝及真实主机 PTY 通过 |
| cas/F04/T03 | COMPLETE | PASS | 320 组独立因子构造，SymPy 在 debug/release 各 344 次 CLI 对照且零资源拒绝；有限域穷举、84 项 Rust 测试、11 项 Python 与新 16 组基线通过 |
| cas/F05/T00 | COMPLETE | PASS | 私有实根表示、有理单点或首一不可约多项式与严格隔离区间、重数/顺序、零多项式拒绝及闭区间端点契约，见 [实根验收](../history/cas/2026-10-09-real-roots.md) |
| cas/F05/T01 | COMPLETE | PASS | 平方自由 Sturm 计数、完整因式分解后隔离、跨因子分离排序及不可变细化；重根、近邻根、无实根、预算/位数/取消通过 |
| cas/F05/T02 | COMPLETE | PASS | 库与 roots/count-roots/refine 一次性 CLI、接收限制、192 组独立根式构造、debug/release 各 288 次 SymPy 根对照与 93 项 Rust 测试、新 16 组规模基线通过 |
| cas/F06/T00 | COMPLETE | PASS | 多项式/有理方程与完整原定义域、空集/有限解/恒等解；有理点精确求值、无理根最小多项式整除过滤，见 [实数方程验收](../history/cas/2026-10-09-real-equations.md) |
| cas/F06/T01 | COMPLETE | PASS | 根/根数/解集的拥有式环境值、CLI/REPL 连续计算、版本与原子提交；拒绝集合算术，保留捕获变量/定义域，超限和运行中取消不覆盖旧值 |
| cas/F06/T02 | COMPLETE | PASS | 180 组独立方程、1,880 个定义域样本，debug/release 各 256 次 SymPy 方程对照、各 108 项 Rust 测试及全部旧回归通过；真实 PTY、新 16 组基线与 v0.3 主机交付 |
| cas/F07/T00 | COMPLETE | PASS | 私有行主序矩阵与原始有理数受检规范化；零行/零列、长度、维度/乘法溢出和接收方更严限制通过，见 [矩阵验收](../history/cas/2026-10-09-exact-matrices.md) |
| cas/F07/T01 | COMPLETE | PASS | 加减乘、数乘、转置和零/单位矩阵；非交换、空内维求和、输出形状与中间系数增长边界通过，输入保持不变 |
| cas/F07/T02 | COMPLETE | PASS | 矩形字面量、闭合标量元素、源字节诊断与六个一次性 CLI 命令；严格参数/错误状态、形状显示往返及旧 CLI 回归通过，尚无矩阵 REPL/环境 |
| cas/F07/T03 | COMPLETE | PASS | 17 步功能验证、256 组独立答案、debug/release 各 123 Rust 与 34 Python PASS；119 文件源哈希与最终提交一致，功能验收不含性能计时或设备结论 |
| cas/F08/T00 | COMPLETE | PASS | 确定主元、RREF/秩/零空间；子式/Cramer 独立答案与核维数/代回通过，见 [消元验收](../history/cas/2026-10-09-exact-linear-systems.md) |
| cas/F08/T01 | COMPLETE | PASS | 行列式换行符号、零维约定、精确逆及奇异拒绝；排列公式/余子式、左右逆和增长边界通过 |
| cas/F08/T02 | COMPLETE | PASS | A*x=b 的唯一/空/仿射解集，列序与自由参数明确；冗余/矛盾/欠定/超定/零未知量代回通过 |
| cas/F08/T03 | COMPLETE | PASS | 76 组独立系统、六个新 CLI、18 步入口及 debug/release 各 131 Rust PASS；123 文件哈希绑定 `9ea8c8b` |
| cas/F09/T00 | COMPLETE | PASS | 拥有式矩阵/线性解集，类型/维度、单值与环境总额度、快照/版本、接收重验、失败与运行中取消回滚通过，见 [v0.4 验收](../history/cas/2026-10-09-linear-algebra-v04.md) |
| cas/F09/T01 | COMPLETE | PASS | 矩阵元素引用标量、连续矩阵计算/求解/复制/查询/清除、旧标量兼容与错误恢复；debug/release 各 22 条真实主机 PTY 命令通过 |
| cas/F09/T02 | COMPLETE | PASS | v0.4.0；20 步、debug/release 各 140 Rust、34 Python PASS；128 文件源码与 `69d7146` 一致，固定语料与复现命令已移交至仓库记录，性能验收独立 |
| cas/F10/T00 | COMPLETE | PASS | FLINT 零常数原函数约定、有限有理端点、完整原域与类型/资源语义已固定，见 [进阶研究](../../docs/research/cas-advanced-functions.md) |
| cas/F10/T01 | COMPLETE | PASS | 稀疏逐项积分、原函数两端求值、规范分式商法则；原始端点/次数溢出/中间增长和域条件重验通过 |
| cas/F10/T02 | COMPLETE | PASS | integrate/defint/rat-diff 的 Rust/CLI/环境/REPL；类型/捕获系数/域、版本与失败回滚，真实 PTY 通过 |
| cas/F10/T03 | COMPLETE | PASS | 128 条原函数/精确求积与 320 条分式导数/域答案，全部不足预算、运行中取消及旧回归；135 文件与 `9e9b161` 精确对应，见 [微积分验收](../history/cas/2026-10-09-calculus-foundation.md) |
| cas/F11/T00 | COMPLETE | PASS | 具名 Bezout、首一 GCD、结式/判别式；99 组独立 Sylvester 答案和退化边界，见 [验收记录](../history/cas/2026-10-09-main-and-advanced-algebra.md) |
| cas/F11/T01 | COMPLETE | PASS | 64 组 Q 上部分分式独立构造，完整原域、替换式域和同时/跨变量复合；重组附加核对 |
| cas/F11/T02 | COMPLETE | PASS | 六个 CLI/REPL 命令、结构化成员与类型化环境；接收重验、所有不足 work 额度及原子回滚；144 源文件绑定 `2552ad7` |
| cas/F12/T00 | COMPLETE | PASS | 有理/代数端点、开闭/孤立点/无穷边界，交并补/差/包含；严格数学端点比较与存储预算，见 [集合验收](../history/cas/2026-10-09-real-sets.md) |
| cas/F12/T01 | COMPLETE | PASS | 六种 Q(x) 关系及有限布尔组合、重根/极点/可去点/恒等式；独立完整符号表、全入口/资源/版本回滚；154 文件绑定 `b338e4e` |
| cas/F13/T00 | COMPLETE | PASS | 规范有理嵌入、最小多项式和受证根选择；去除发生重数、数学比较与结构相等区分，见 [验收](../history/cas/2026-10-09-real-algebraic.md) |
| cas/F13/T01 | COMPLETE | PASS | 结式候选、完整分解和精确区间选根；四则、正负整数幂、实 n 次根与分支/零约定、组合次数限制 |
| cas/F13/T02 | COMPLETE | PASS | 保域代数点求值、根结果复用、集合代数端点/成员；128 组独立数域答案、资源/运行中取消、全入口/真实 PTY 和回滚；164 文件绑定 `0f42236` |
| cas/F14/T00 | COMPLETE | PASS | 精确复数四则/共轭/模平方/相等与主值根，保域代入和实支区分，见 [验收](../history/cas/2026-10-09-complex-algebraic.md) |
| cas/F14/T01 | COMPLETE | PASS | 全部复根/重数与分离矩形；显式生成元/嵌入、Trager 范数与完整扩域不可约分解 |
| cas/F14/T02 | COMPLETE | PASS | 32 组独立复根、16 组扩域系数对及三次/四次边界；六类环境值、资源/取消/回滚、全入口与真实 PTY；179 文件绑定 `7eb3acf` |
| cas/F15/T00 | COMPLETE | PASS | 显式 Q 变量序与 lex/grlex/grevlex，规范稀疏多项式、展开/偏导/零常数积分、求值及同时代入，见 [验收](../history/cas/2026-10-09-multivariate.md) |
| cas/F15/T01 | COMPLETE | PASS | 多除数顺序商余、首一 GCD、Kronecker 编码与穷尽重组的完整 Q 分解；独立因子与参考比较 |
| cas/F15/T02 | COMPLETE | PASS | 原域随多元分式约分/求导/同时代入保存；五类环境值、运行中取消/接收重验/回滚、全入口；191 文件绑定 `5153ed4` |
| cas/F16/T00 | COMPLETE | PASS | 三角/指数/主值对数及根式/abs/分段；三值假设、一致性与不可变版本快照，见 [验收](../history/cas/2026-10-09-functions.md) |
| cas/F16/T01 | COMPLETE | PASS | 有限保分支化简及链式/高阶/偏导；切口、尖点、半直线/整数假设、嵌套分段与孤立原域保留条件化形式 |
| cas/F16/T02 | COMPLETE | PASS | 原域与假设同时传递、未求值导数存在性；三类拥有式值、全入口/真实交互/运行中取消/回滚；204 文件绑定 `a6a6df3` |
| cas/F17/T00 | COMPLETE | PASS | 参数线性/二次退化、重根、实复选择与原域/假设交集；完整受条件限制解族和未求解集合区分，见 [验收](../history/cas/2026-10-09-advanced-equations.md) |
| cas/F17/T01 | COMPLETE | PASS | reduced Groebner 基、lex 消元及逐坐标完备候选/精确过滤；全部不同的实复孤立点，正维保留条件 |
| cas/F17/T02 | COMPLETE | PASS | 仿射 exp/log 与实三角整数族、主值/周期/参数退化和代回；其他方法类保留 ConditionSet |
| cas/F17/T03 | COMPLETE | PASS | Rust/环境/CLI/真实 PTY、独立参考、运行中取消/预算/接收/回滚；212 文件绑定 `8ae86c6` |
| cas/F18/T00 | COMPLETE | PASS | 实区间/复矩形、五种二进制舍入、目标位数/误差/正确舍入分离、f64 精确转换，见 [验收](../history/cas/2026-10-10-numerical-evaluation.md) |
| cas/F18/T01 | COMPLETE | PASS | 实复初等函数证明余项、代数值显式近似、有界保护位和输入不确定性；独立高精度参考与切口/消减通过 |
| cas/F18/T02 | COMPLETE | PASS | 连续区间括根与自适应有限求积、非收敛状态、全入口/取消/回滚；223 文件绑定 `873d1d9` |
| cas/F19/T00 | COMPLETE | PASS | Hermite 有理积分与精确根对数和、声明换元/分部积分、开域常数族与未求值，见 [验收](../history/cas/2026-10-10-symbolic-analysis.md) |
| cas/F19/T01 | COMPLETE | PASS | 单侧/无穷极限及原趋近域、Taylor/Laurent 阶数传播、多项式与几何求和，独立参考通过 |
| cas/F19/T02 | COMPLETE | PASS | 实极点/孔洞/分段/无穷端点收敛、全入口/资源/回滚；235 文件绑定 `b69667f` |
| cas/F20/T00 | COMPLETE | PASS | 非负 GCD/LCM、Bezout、负模幂/逆、非互素 CRT 与空/不存在状态，见 [验收](../history/cas/2026-10-10-integer-tools.md) |
| cas/F20/T01 | COMPLETE | PASS | 固定基底严格证明界限、可重组未完成分解、非负整数排列组合与大输出预检，独立参考通过 |
| cas/F20/T02 | COMPLETE | PASS | Rust/CLI/版本化环境/真实 PTY、接收/总预算/取消/回滚；242 文件绑定 `3d7ab2c` |
| cas/F21/T00 | COMPLETE | PASS | 一阶线性/可分离与二阶常系数、精确共振、平衡解/未求值求积，见 [验收](../history/cas/2026-10-10-differential-equations.md) |
| cas/F21/T01 | COMPLETE | PASS | 原存在域/退化/初值、实际残差与独立参考、全入口/接收/取消/回滚；252 文件绑定 `cb334e9` |
| cas/F22/T00 | COMPLETE | PASS | 立即模板形参卫生、冻结词法捕获/闭包/局部遮蔽；显式递归帧与总预算，见 [验收](../history/cas/2026-10-10-user-functions.md) |
| cas/F22/T01 | COMPLETE | PASS | 根/因子/商余/边界/解集/矩阵等拥有式成员，兼容精确提升并保存条件，拒绝近似到精确 |
| cas/F22/T02 | COMPLETE | PASS | 联合分析/数值/整数/ODE 调用与独立参考，311 条真实 PTY、版本/接收/运行中取消及原子回滚；261 文件绑定 `286586e` |
| cas/F23/T00 | COMPLETE | PASS | 七类 v0.1–v0.3 进阶能力逐条映射契约、方法边界、独立答案及接口测试，见 [综合审计](../history/cas/2026-10-10-advanced-functions-v05.md) |
| cas/F23/T01 | COMPLETE | PASS | 原 v0.5.0；50 步、每构建 283 Rust / 311 PTY / 3816 参考请求；262 文件绑定 `dfe60be`，工具/语料/参考/二进制身份固定，性能单独建立基线 |
| cas/F24/T00 | COMPLETE | PASS | 形状/索引/向量/空维、不可变分解与总存储契约；原 Q API 兼容，见 [验收](../history/cas/2026-10-10-rational-matrix-tools.md) |
| cas/F24/T01 | COMPLETE | PASS | 结构构造、reshape、trace、余子式/伴随、整数幂和两类产品；1,188 组独立 Fraction 答案及边界通过 |
| cas/F24/T02 | COMPLETE | PASS | 行/原列/左核空间、A=C*F、基坐标与 T*C=B 变换；维数/独立性/精确代回通过 |
| cas/F24/T03 | COMPLETE | PASS | 矩形/秩亏 P*A=L*U，多 RHS 与求逆/行列式复用；101 组独立 LU 答案及所有权/资源/取消/回滚通过 |
| cas/F24/T04 | COMPLETE | PASS | 0.3.0-dev.1；56 步，各构建 300 Rust / 330 PTY / 1,629 次新增参考请求；272 文件绑定 `628ba30` |
| cas/F25/T00 | COMPLETE | PASS | 显式域、受检提升/收窄和直接根嵌入；数学比较不使用近似或显示字符串，见 [验收](../history/cas/2026-10-10-matrix-coefficient-domains.md) |
| cas/F25/T01 | COMPLETE | PASS | 实复代数矩阵、精确消元/多 RHS 与 LU 复用；共轭、近奇异及扩域接收检查通过 |
| cas/F25/T02 | COMPLETE | PASS | 参数环/分式域和一般函数矩阵；同时代入、行列式、原分母及空矩阵假设保持通过 |
| cas/F25/T03 | COMPLETE | PASS | 零/单参数完整分支，多参数明确 incomplete；从原矩阵重算退化/特例，原排除点保持 |
| cas/F25/T04 | COMPLETE | PASS | 58 步，各构建 312 Rust / 342 PTY / 265 次新增参考请求；283 文件绑定 `a12210b` |
| cas/F26/T00 | COMPLETE | PASS | 复内积、向量/Frobenius 范数、正交基与投影，见 [验收](../history/cas/2026-10-10-orthogonal-matrices.md) |
| cas/F26/T01 | COMPLETE | PASS | 紧凑/完整 QR、原列序秩亏处理、代数归一化及重组/正交恒等式 |
| cas/F26/T02 | COMPLETE | PASS | 全 Hermitian 检查、置换与 1/2 阶块 LDL、独立惯性、Cholesky 和多 RHS 复用 |
| cas/F26/T03 | COMPLETE | PASS | 多 RHS 最小二乘仿射解集、投影/拟合和 A*X-B 残差，最小范数另由 F28 交付 |
| cas/F26/T04 | COMPLETE | PASS | 60 步，各构建 321 Rust / 354 PTY / 269 次新增参考；288 文件绑定 `d611ace` |
| cas/F27/T00 | COMPLETE | PASS | Q 特征/最小多项式、Cayley-Hamilton 和独立 Smith 不变量最小性，见 [验收](../history/cas/2026-10-10-spectral-matrices.md) |
| cas/F27/T01 | COMPLETE | PASS | 完整精确实复谱、代数/几何重数与左右特征空间，原矩阵过滤代数消元候选 |
| cas/F27/T02 | COMPLETE | PASS | Jordan 链/块、可对角化与 Q 有理规范形，独立构造/可逆变换/重组通过 |
| cas/F27/T03 | COMPLETE | PASS | Hermitian 实谱、酉基、重根投影与完备性，包含非有理代数系数 |
| cas/F27/T04 | COMPLETE | PASS | 38 步，各构建 329 Rust / 366 PTY / 183 次新增参考；294 文件绑定 `aa4a536` |
| cas/F28/T00 | COMPLETE | PASS | 紧凑/完整精确复 SVD、排序/重复值子空间、空矩形与 2-范数，见 [验收](../history/cas/2026-10-10-singular-values.md) |
| cas/F28/T01 | COMPLETE | PASS | 可复用 Moore-Penrose 伪逆，四恒等式与独立参考 |
| cas/F28/T02 | COMPLETE | PASS | 多 RHS 最小范数最小二乘、原残差与行/像/核投影 |
| cas/F28/T03 | COMPLETE | PASS | 各构建 336 Rust / 378 PTY / 177 新参考，299 文件绑定 `03f3342` |
| cas/F29/T00 | COMPLETE | PASS | 多项式/保原极点有理函数、Jordan exp/sin/cos 与保域展开，见 [验收](../history/cas/2026-10-10-matrix-functions.md) |
| cas/F29/T01 | COMPLETE | PASS | 主值 sqrt/log 谱切割与零块检查，重组与分支分别验证 |
| cas/F29/T02 | COMPLETE | PASS | 基解、非零初始时刻和受迫多 RHS，实际求导/初值验证与未求值积分 |
| cas/F29/T03 | COMPLETE | PASS | 各构建 345 Rust / 390 PTY / 174 新参考，305 文件绑定 `561698c` |
| cas/F30/T00 | COMPLETE | PASS | 原输入区间与可细化来源、位数/舍入/状态和原残差证书边界，见 [验收](../history/cas/2026-10-10-numeric-matrices.md) |
| cas/F30/T01 | COMPLETE | PASS | LU/QR/Cholesky 多 RHS 与复用、受预算改进和病态/奇异检查 |
| cas/F30/T02 | COMPLETE | PASS | 实复 Schur、SVD、名义左右谱/重数/谱簇与原残差/正交性 |
| cas/F30/T03 | COMPLETE | PASS | 显式容差秩区间、条件数、截断伪逆与名义最小范数 |
| cas/F30/T04 | COMPLETE | PASS | 受控矩阵函数及原区间输入族的谱域/余项，未判定与不收敛分开 |
| cas/F30/T05 | COMPLETE | PASS | 各构建 355 Rust / 405 PTY / 256 新参考，317 文件绑定 `0d53b72` |
| cas/F31/T00 | COMPLETE | PASS | COO/CSR/CSC 规范化、Q/实复区间零规则和独立维度/nnz/字节限制，见 [验收](../history/cas/2026-10-10-sparse-matrices.md) |
| cas/F31/T01 | COMPLETE | PASS | 稀疏与结构操作、共享预算算子、有界拥有式和/复合树 |
| cas/F31/T02 | COMPLETE | PASS | 稀疏 LU 置换/填充、多 RHS 与区间主元，错误和接收超限保持输入 |
| cas/F31/T03 | COMPLETE | PASS | CG/重启 GMRES、初值/Jacobi、原残差停止、非收敛分类和运行中取消 |
| cas/F31/T04 | COMPLETE | PASS | 70 步全参考，各构建 367 Rust / 426 PTY / 19 参考组；328 文件绑定 `0c5f0c5` |
| cas/F32/T00 | COMPLETE | PASS | 模型形状、变量/参数序、原域和快照契约；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F32/T01 | COMPLETE | PASS | gradient/Jacobian/Hessian/方向导数/div/curl；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F32/T02 | COMPLETE | PASS | 确定输入、盒求值、保守稀疏结构和共享 Context；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F32/T03 | COMPLETE | PASS | Rust/CLI/REPL、捕获、接收额度及取消回滚；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F33/T00 | COMPLETE | PASS | 阻尼 Newton、变量/残差尺度和原域回溯；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F33/T01 | COMPLETE | PASS | 增广 QR/LM、信赖比、秩亏与精度停止；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F33/T02 | COMPLETE | PASS | 原模型/参数/候选快照、重算与重复求解；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F33/T03 | COMPLETE | PASS | 多根/无根/奇异/吸引域、独立高精度与全入口；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F34/T00 | COMPLETE | PASS | 区间排除、C1/Krawczyk 与可选精确点见证；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F34/T01 | COMPLETE | PASS | 细分/收缩覆盖、根盒合并与分离证据；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F34/T02 | COMPLETE | PASS | 未知区域保留、数学上限与资源错误分离；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F34/T03 | COMPLETE | PASS | 独立有理区间重放、边界/极点/近根反例；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F35/T00 | COMPLETE | PASS | 确定观测、非负含零权重、半加权平方目标；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F35/T01 | COMPLETE | PASS | 共享增广 QR/LM、局部秩及初值相关解选择；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F35/T02 | COMPLETE | PASS | 模型/拟合/原残差/梯度和拥有式预测；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F35/T03 | COMPLETE | PASS | 线性退化、非线性/噪声/缩放及独立目标复算；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F36/T00 | COMPLETE | PASS | 光滑 BFGS、曲率重置和区间保守下降门；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F36/T01 | COMPLETE | PASS | 有限盒投影、固定变量及投影 KKT 一阶残差；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F36/T02 | COMPLETE | PASS | 可行性/活动集/停止与未验证极小值边界；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F36/T03 | COMPLETE | PASS | 凸/非凸/鞍点/不可微、参考与取消/资源；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F37/T00 | COMPLETE | PASS | 有限实 IVP、顺序/参数/初值和分量容差；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F37/T01 | COMPLETE | PASS | DP5(4) 嵌入对、拒步与精度下限；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F37/T02 | COMPLETE | PASS | 四次连续输出、反向/重复/零跨度与覆盖；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F37/T03 | COMPLETE | PASS | 方向/初始/并发/终止事件；不宣称枚举完整；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F37/T04 | COMPLETE | PASS | F29/解析/制造解、五阶参考、爆破/域边界和全入口；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F38/T00 | COMPLETE | PASS | Euler/BDF2 残差、两步起步、比值约束和失败拒步；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F38/T01 | COMPLETE | PASS | 显式选择稠密 LU/稀疏 LU/GMRES、正确失效及统一额度；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F38/T02 | COMPLETE | PASS | 误差估计、线性/非线性失败计数、接续与事件；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F38/T03 | COMPLETE | PASS | 一/二阶、多尺度/非线性制造、SciPy/填充/低稠密额度/取消；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F39/T00 | COMPLETE | PASS | 原根候选证据、Jx/Jp、物理名义条件数和秩缩放；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F39/T01 | COMPLETE | PASS | S 随状态积分、初值 dg/dp、独立容差和稀疏取样；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F39/T02 | COMPLETE | PASS | 固定时刻残差接入共享 LM；内层失败/经验噪声门；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F39/T03 | COMPLETE | PASS | 解析/高精度扰动、制造参数恢复、不可辨识与嵌套回滚；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F40/T00 | COMPLETE | PASS | 方法域、停止/证书等级、旧接口和新增 Rust 枚举审计；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F40/T01 | COMPLETE | PASS | 三条流程、debug/release、全部参考及旧功能回归；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F40/T02 | COMPLETE | PASS | 固定输入/方法/精度、实际工作量/峰值堆请求与取消移交；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| cas/F40/T03 | COMPLETE | PASS | 源/工具/二进制/收据绑定、迁移说明及保持 dev 的资格决定；见 [综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |

## 下一步

1. F24–F31 的功能目标及全参考联合验收已完成，固定移交源码 `0c5f0c5` 已随性能改动整合至发布来源 `8705d966`，`v0.3.0` 源码标签已发布；历史开发包与当前交付身份分别保留，具体审阅见 [CAS 总览](cas.md)。
2. 按 [三阶段生命周期](../../plans/cas-versions.md#功能批次与发布资格)，F24–F31 在 0.3 属于新功能 alpha，详细基准目标为 0.4；性能工作在 0.4.0 之后暂停，原定 0.5 的首轮优化不再执行，见 [版本计划](../../plans/cas-versions.md)；0.3 中 P05 的基础矩阵优化和 P06 对 0.2 功能的基准保持独立责任。实际审阅和未覆盖范围见 [性能主线](cas-performance.md)，不以功能 PASS 代替性能采用。
3. 下一版已按既有规划划为 **0.4.0 非线性建模与求解**，已按用户指令启动 cas/F32–F40；[范围与顺序](../../plans/cas-features.md#040-非线性建模与求解) 保持不变。功能分支 `feat/nonlinear-modeling` 从 `8705d966` 创建，开发包为 `0.4.0-dev.1`；声明主机功能范围已完成综合验收；正式包/候选资格另见验收决定。
4. F32–F40 已完成声明主机功能验收，固定实现 `da8a9af6cd64` 已合入 `main@d87d2bc5`；[综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) 绑定全参考、资源与版本资格决定。向独立 P 主线提供固定负载和原始资源收据；在精确候选上完成两条主线整合及发布审阅后再判断 0.4 RC，不把功能 PASS 当成性能成熟或已发布。
5. 其余 [候选方向](../../plans/cas-features.md#其他-cas-能力的后续方向) 保留，暂不分配更后 minor，不重编号已关闭成果。候选方向已展开为 [目标功能全集](../../plans/cas-target-scope.md)，见 [规划记录](../history/cas/2026-10-13-target-scope-planning.md)；该全集是范围定义，全部内容未立项、未实施。
6. 0.5.0 按用户 2026-10-13 的决定专注于横切地基：cas/F41–F50 与形式化验证主线的 cas/V00–V10 已登记为 PLANNED / NOT RUN，范围见 [功能计划](../../plans/cas-features.md#050-地基横切前置工程) 与 [形式化验证计划](../../plans/cas-verification.md)，当前状态见 [验证状态](cas-verification.md)，规划经过见 [规划记录](../history/cas/2026-10-13-v05-foundation-planning.md)。尚未开始实现。
