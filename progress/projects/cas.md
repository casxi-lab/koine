# casxi · CAS：当前状态

- 更新时间：2026-10-10（America/Los_Angeles）。
- 项目键：`cas`；实现仓库：`casxi-cas`；工作状态：IN PROGRESS。
- 计划与任务定义：[CAS 计划](../../plans/cas.md)；上层阶段 R02 在普通 Rust 主机基础范围 COMPLETE / PASS。
- v0.3 与性能测量基线：`test/reviewed-root-work-contracts` / `8eb5d979edc8da4886c938b31cebe5bc9f5201b9`；主工作区只增加源绑定资源计量资格工具，生产算法仍与 M09 一致。本轮整数/按需公共分母与缓冲尾部调查已完成，分支和采用边界见 [新契约与尾部验收](../history/cas/2026-10-09-root-contracts-and-tail-controls.md)。按需公共分母通过当前 56 例的时间/内存门，但语料覆盖较窄，候选尚未采用或组合。仅本地提交，无发布/推送或设备验收。
- v0.2 的 M03/M04/M05 全部完成主机功能验收，历史结果保留。
- v0.3 的 M06–M08 全部完成主机功能验收：完整因式分解、精确实根、保留原定义域的实数方程，以及根/解集的环境和 REPL。该历史交付的包版本为 0.3.0，未对外发布，也未代替系统/设备验收。
- v0.4 的 cas/M11–M13 全部完成主机功能验收：精确矩阵、消元与线性解空间，以及类型化环境/REPL；功能提交 `69d7146f3ff13dcd568feda11979b270a65dc851`，包版本 0.4.0，见 [v0.4 验收与移交](../history/cas/2026-10-09-linear-algebra-v04.md)。
- v0.5 的 cas/M14–M27 已在声明的主机功能范围 COMPLETE / PASS，包版本 **0.5.0**，功能提交 `dfe60be`。覆盖 v0.1–v0.3 七类进阶能力并回归 v0.4 矩阵；50 步全参考验收与移交见 [v0.5 记录](../history/cas/2026-10-10-advanced-functions-v05.md)。v0.6 / v0.7 保留给新能力域，尚未规划/实现；完整 CAS 与系统接入仍分别验收。
- 主线同步：`casxi-cas/main` 已快进并推送至 `dfe60be1997c74572d4622a8acd93c26a51c4f46`，远端功能分支同指该提交；原 50 步验收的 262 个文件保持一致。见 [v0.5 主线合并记录](../history/cas/2026-10-10-v05-main-publication.md)。
- 本地项目记录已启动，Linear Project/Issue 尚未创建，本次未同步 Linear。
- 工作主线分开：功能主线在 `feat/algebra-advancement` / `dfe60be` 交付 v0.5，性能主线继续使用独立 checkout 扩展语料与验证候选。路径见 [工作区](../WORKSPACE.md)，编号与移交约定见 [两条持续主线](../../plans/cas.md#两条持续主线)。本次未把性能候选合入功能分支，性能最新进度以其自身验收记录为准。

## 里程碑状态

| ID | 工作状态 | 验证结果 | 当前范围与缺口 |
| --- | --- | --- | --- |
| cas/M00 | COMPLETE | PASS | 普通 Rust std 主机库/CLI、精确有理数、单变量展开/求导、协作预算和验证入口；仅本机 aarch64 macOS |
| cas/M01 | COMPLETE | PASS | 47 组独立答案/边界、原生计时与分配分离、阶段存活量、200 次运行中取消和五类函数采样；仅主机合成负载 |
| cas/M02 | COMPLETE | PASS | 完整请求、分配与峰值优化通过冻结门；相邻规模热点、代码生成及汇编准入评估完成；自定义汇编与设备验收仍未执行 |
| cas/M03 | COMPLETE | PASS | 多符号精确表达式、有限规范化与同时代入，Rust API 和 simplify/subs CLI；独立答案、资源边界与主机基线通过 |
| cas/M04 | COMPLETE | PASS | 单变量多项式除法/余数/首一 GCD，有理函数约分、原定义域条件和精确点求值，Rust/CLI 与独立答案通过 |
| cas/M05 | COMPLETE | PASS | 隔离变量环境、原子赋值与版本、连续交互和错误恢复、输入/结果所有权及取消契约；v0.2 主机功能验收通过 |
| cas/M06 | COMPLETE | PASS | Q[x] 平方自由与完整不可约分解、系数/重数、库/CLI/环境、独立答案与资源边界通过；仅主机 |
| cas/M07 | COMPLETE | PASS | 精确有理/代数实根、重数与闭区间计数、全局分离排序和区间细化，Rust/CLI、独立参考与资源边界通过；仅主机 |
| cas/M08 | COMPLETE | PASS | 实数多项式/有理方程、原定义域精确过滤、空集/有限解/允许域恒等解，以及类型化环境/REPL；v0.3 主机验收通过 |
| cas/M09 | COMPLETE | PASS | 56 组独立语料、原生与分配各 33,600 次观测、800 次运行中取消及 14 份真实函数栈；形成优化次序，仅主机画像 |
| cas/M10 | IN PROGRESS | FAILED | 三方向接续完成：新整数仅错误 p95 未过门，按需公共分母通过本轮 56 例时间/内存门；缓冲全负载再次重现错误尾部，A/A 也越门。先扩充外部语料与宽度比较取消证据，候选未采用 |
| cas/M11 | COMPLETE | PASS | 功能主线：精确有理数矩阵、零维形状、加减乘/数乘/转置、Rust/一次性 CLI；256 组独立 Fraction 答案和 debug/release 各 123 项测试通过，见 [矩阵验收](../history/cas/2026-10-09-exact-matrices.md) |
| cas/M12 | COMPLETE | PASS | 功能主线：`9ea8c8b` 交付精确消元、秩/行列式/逆/零空间与类型化线性解集；76 组子式/Cramer 独立答案，18 步及 debug/release 各 131 项 Rust 测试通过 |
| cas/M13 | COMPLETE | PASS | 功能主线：矩阵/解集环境与 REPL、版本/回滚和 v0.4；20 步、debug/release 各 140 Rust 与各 22 条真实 PTY 交互通过，见 [验收与移交](../history/cas/2026-10-09-linear-algebra-v04.md) |
| cas/M14 | COMPLETE | PASS | v0.5 首批：多项式原函数/精确定积分、保域分式求导和全入口；21 步、debug/release 各 149 Rust、448 条独立记录与各 34 条 PTY，见 [微积分验收](../history/cas/2026-10-09-calculus-foundation.md) |
| cas/M15 | COMPLETE | PASS | 扩展 GCD、结式/判别式、部分分式与保域复合；22 步、debug/release 各 155 Rust 与各 46 条 PTY，见 [代数进阶验收](../history/cas/2026-10-09-main-and-advanced-algebra.md) |
| cas/M16 | COMPLETE | PASS | 精确实集合、有理不等式、保域布尔组合及全入口；288 组完整符号表，23 步、各 163 Rust 与各 65 条真实 PTY，见 [验收记录](../history/cas/2026-10-09-real-sets.md) |
| cas/M17 | COMPLETE | PASS | 精确实代数标量、四则/整数幂/实根式、代数点保域代入及全入口；24 步、各 173 Rust 与各 85 条 PTY，见 [实代数数验收](../history/cas/2026-10-09-real-algebraic.md) |
| cas/M18 | COMPLETE | PASS | 复代数数、完整复根/矩形证书、嵌入数域分解及全入口；25 步、各 189 Rust 与各 114 条真实 PTY，见 [复数与数域验收](../history/cas/2026-10-09-complex-algebraic.md) |
| cas/M19 | COMPLETE | PASS | 显式多元域、顺序除法/GCD/完整 Q 分解与保域分式；28 步、各 199 Rust、各 144 条 PTY 及各 495 项 SymPy 对照，见 [多元验收](../history/cas/2026-10-09-multivariate.md) |
| cas/M20 | COMPLETE | PASS | 三值假设/快照、保分支函数化简、链式/高阶/偏导与保域代入；31 步、各 215 Rust、176 条 PTY、272 项函数参考，见 [函数验收](../history/cas/2026-10-09-functions.md) |
| cas/M21 | COMPLETE | PASS | 参数退化/原域、Groebner/消元、完整实复零维系统及限定超越解族；34 步、各 229 Rust、205 条 PTY、211 项新参考，见 [方程验收](../history/cas/2026-10-09-advanced-equations.md) |
| cas/M22 | COMPLETE | PASS | 显式精度/舍入、证明包络、实复求值及数值求根/求积；34 步、各 241 Rust、221 条 PTY、399 项数值参考，见 [数值验收](../history/cas/2026-10-10-numerical-evaluation.md) |
| cas/M23 | COMPLETE | PASS | 有理函数与声明初等积分、单侧极限、Taylor/Laurent、求和及定积分收敛，见 [验收](../history/cas/2026-10-10-symbolic-analysis.md) |
| cas/M24 | COMPLETE | PASS | 整数 GCD/Bezout、模运算/CRT、素性与未完成分解标签、组合计算，见 [验收](../history/cas/2026-10-10-integer-tools.md) |
| cas/M25 | COMPLETE | PASS | 一阶线性/可分离、二阶常系数受迫与共振、原域/初值/实际残差，见 [验收](../history/cas/2026-10-10-differential-equations.md) |
| cas/M26 | COMPLETE | PASS | 词法用户函数、显式递归帧、类型成员与精确提升、联合交互/资源回滚，见 [验收](../history/cas/2026-10-10-user-functions.md) |
| cas/M27 | COMPLETE | PASS | 七类进阶覆盖审计、50 步全参考及旧矩阵回归，v0.5.0 固定源码/工具/二进制并移交，见 [验收](../history/cas/2026-10-10-advanced-functions-v05.md) |

## 已执行任务

| Task ID | 工作状态 | 验证结果 | 证据与边界 |
| --- | --- | --- | --- |
| cas/M00/T00 | COMPLETE | PASS | 独立 main 初始提交、英文技术文档/约定、本地钩子、Cargo.lock；真实 CLI，见 [启动验收](../history/cas/2026-10-09-bootstrap.md) |
| cas/M00/T01 | COMPLETE | PASS | 精确小数/有理数、优先级/结合性、字节诊断；固定答案与独立整数/GCD 参考对照，见启动验收 |
| cas/M00/T02 | COMPLETE | PASS | Q[x] 规范化/展开/求导、二项式公式对照；不含一般符号函数或多变量代数 |
| cas/M00/T03 | COMPLETE | PASS | 输入/结构/数值增长/工作量限制、取消标志和截止检查；不含硬 CPU/内存配额或实测取消上界 |
| cas/M00/T04 | COMPLETE | PASS | 格式/Clippy、debug/release 各 18 项集成测试及 1 项 doctest、11 组固定负载主机计时；测试源码与提交逐文件哈希对应 |
| cas/M01/T00 | COMPLETE | PASS | 38 组成功、9 组错误的确定性生成语料，独立整数/Fraction 和闭式多项式答案；验收时 debug/release 各 19 项集成测试及 1 项 doctest，见 [画像验收](../history/cas/2026-10-09-resource-profiles.md) |
| cas/M01/T01 | COMPLETE | PASS | 3 轮、每成功算例各 600 次原生/分配观测；阶段存活量和销毁后申请保留量；200 次运行中取消，测量开销单独保留 |
| cas/M01/T02 | COMPLETE | PASS | 五类本机调用栈叶采样、编译器/源码/夹具/二进制身份和优化准入门；没有以分项计时代替函数自身成本 |
| cas/M02/T00 | COMPLETE | PASS | 整数构造与算术避免冗余约分；470 组独立边界答案、原有预算/错误与工作量一致；五组对照覆盖 38 例，目标相邻规模和非目标回退门通过，见 [整数路径验收](../history/cas/2026-10-09-integer-paths.md) |
| cas/M02/T01 | COMPLETE | PASS | 系数累加、交叉约分、有界字面量转换和内联操作数栈通过全部 38 例冻结门；稠密存储原型因峰值门未采用，见 [最终优化验收](../history/cas/2026-10-09-m02-optimization.md)；[此前失败](../history/cas/2026-10-09-coefficient-memory.md) 保留 |
| cas/M02/T02 | COMPLETE | PASS | 最终二进制的六规模三轮自身采样与代码检查完成；GCD/右移通过热点筛选，便携参考、CPU/ABI、越界/抢占及整机收益门已定义；实际汇编和 Pi 5 准入 NOT RUN，见最终优化验收 |
| cas/M03/T00 | COMPLETE | PASS | 私有有界符号树与源 AST 分离；明确精确域、常数除法和非负整数符号幂，拒绝符号分母/负幂，见 [符号表达式验收](../history/cas/2026-10-09-symbolic-expressions.md) |
| cas/M03/T01 | COMPLETE | PASS | 常数折叠、和/积收集、同类项/同底幂、线性加组与稳定格式；保留符号乘积和幂，节点/宽度/深度/输出/work 均受限 |
| cas/M03/T02 | COMPLETE | PASS | 同时、部分、符号与数值代入；交换/自引用不递归替换，重用和未使用绑定也重新检查；错误后输入不变，Rust/CLI 入口通过 |
| cas/M03/T03 | COMPLETE | PASS | 320 组独立 Fraction 答案经直接/两阶段代入及原求值路径复核，全部 debug/release 与 CLI 回归通过，16 组新功能规模基线；仅主机功能验收 |
| cas/M04/T00 | COMPLETE | PASS | Q[x] 商余、首一 GCD 和精确点求值；320 组独立稠密 Fraction 答案、重因子/零/常数/有理系数、增长与工作边界通过，见 [有理函数验收](../history/cas/2026-10-09-rational-functions.md) |
| cas/M04/T01 | COMPLETE | PASS | 互素分子/首一分母与原非零条件一并保留；嵌套除法、负幂、零次幂和零乘积不丢失禁用点；接收请求重新检查条件及资源 |
| cas/M04/T02 | COMPLETE | PASS | divrem/gcd/cancel/at 和 Rust API，576 组独立函数值/定义域检查；debug/release、CLI、11 项 Python 测试及新增 16 组基线 PASS；仅主机 |
| cas/M05/T00 | COMPLETE | PASS | 立即赋值、查询/清除、环境隔离、版本和单次修改原子性；320 条独立 Fraction 状态转换、陈旧请求/版本溢出/所有不足预算回滚通过，见 [环境与交互验收](../history/cas/2026-10-09-calculation-environment.md) |
| cas/M05/T01 | COMPLETE | PASS | repl 连续数学命令、let/get/vars/clear、数学与语法错误恢复、退出/EOF、有界输入与 UTF-8 拒绝；原一次性命令与真实主机 PTY 通过 |
| cas/M05/T02 | COMPLETE | PASS | 带输入/环境/提交版本的拥有式结果、域条件复用、请求/取消边界及未来组件契约；debug/release 各 73 项、11 项 Python 测试及全部基线 PASS，包版本 0.2.0 |
| cas/M06/T00 | COMPLETE | PASS | 单位与首一因子/重数、零/常数约定、独立平方自由与不可约结果类型、接收限制和重组通过，见 [因式分解验收](../history/cas/2026-10-09-polynomial-factorization.md) |
| cas/M06/T01 | COMPLETE | PASS | 本原整数化、良素数、Berlekamp、线性多因子 Hensel、带界精确重组；非首一、坏素数与模域可分但 Q 上不可约算例通过 |
| cas/M06/T02 | COMPLETE | PASS | factor/squarefree 的库、CLI、REPL 和拥有式环境；存储/复用重数、赋值失败回滚、旧域条件拒绝及真实主机 PTY 通过 |
| cas/M06/T03 | COMPLETE | PASS | 320 组独立因子构造，SymPy 在 debug/release 各 344 次 CLI 对照且零资源拒绝；有限域穷举、84 项 Rust 测试、11 项 Python 与新 16 组基线通过 |
| cas/M07/T00 | COMPLETE | PASS | 私有实根表示、有理单点或首一不可约多项式与严格隔离区间、重数/顺序、零多项式拒绝及闭区间端点契约，见 [实根验收](../history/cas/2026-10-09-real-roots.md) |
| cas/M07/T01 | COMPLETE | PASS | 平方自由 Sturm 计数、完整因式分解后隔离、跨因子分离排序及不可变细化；重根、近邻根、无实根、预算/位数/取消通过 |
| cas/M07/T02 | COMPLETE | PASS | 库与 roots/count-roots/refine 一次性 CLI、接收限制、192 组独立根式构造、debug/release 各 288 次 SymPy 根对照与 93 项 Rust 测试、新 16 组规模基线通过 |
| cas/M08/T00 | COMPLETE | PASS | 多项式/有理方程与完整原定义域、空集/有限解/恒等解；有理点精确求值、无理根最小多项式整除过滤，见 [实数方程验收](../history/cas/2026-10-09-real-equations.md) |
| cas/M08/T01 | COMPLETE | PASS | 根/根数/解集的拥有式环境值、CLI/REPL 连续计算、版本与原子提交；拒绝集合算术，保留捕获变量/定义域，超限和运行中取消不覆盖旧值 |
| cas/M08/T02 | COMPLETE | PASS | 180 组独立方程、1,880 个定义域样本，debug/release 各 256 次 SymPy 方程对照、各 108 项 Rust 测试及全部旧回归通过；真实 PTY、新 16 组基线与 v0.3 主机交付 |
| cas/M09/T00 | COMPLETE | PASS | 13 类成功负载各四规模及 4 类错误，独立因子/根/域答案；测量器拒绝缺失、污染及生命周期异常，见 [代数画像验收](../history/cas/2026-10-09-algebra-resource-profiles.md) |
| cas/M09/T01 | COMPLETE | PASS | 每例每模式 3 轮共 600 次观测，七阶段分配/峰值/释放、work 与工具开销；四类各 200 次取消，十万位细化 API 返回 p99 约 16.09 ms 的边界单独保留 |
| cas/M09/T02 | COMPLETE | PASS | 七类相邻规模共 14 份原生函数栈和源码/二进制哈希；比较规范化、有限域临时存储与 GCD/右移候选已排序，尚无本轮生产优化收益或设备汇编验收 |
| cas/M10/T00 | COMPLETE | PASS | 比较候选通过独立顺序、所有选定 work/位数边界与错误优先级检查；生产收益验收另归 T02，见 [优化候选验证](../history/cas/2026-10-09-algebra-optimization-validation.md) |
| cas/M10/T01 | COMPLETE | PASS | 有限域候选通过 600 组独立商余/GCD、全部选定不足额度与旧路径对照、全量回归和参考 CAS；完整性能验收另归 T02 |
| cas/M10/T02 | IN PROGRESS | FAILED | 历史比较五对未达标，存储原五对与追加十对合并仍有两个错误 p95 失败；新系列不改写该历史结论，生产采用及组合尚未完成 |
| cas/M10/T03 | COMPLETE | FAILED | 三项独立实现、功能和全负载测量完成；条件/预计算目标 p50 慢约 1%–4%，缓冲本轮快约 13%–16%且分配减少约 56%–57%，仅缓冲本轮全门 PASS |
| cas/M10/T04 | COMPLETE | FAILED | 全部功能 PASS；近邻根小整数交叉积命中约 87%–89%，位长零命中；目标 p50 仅改善约 2%且 p95 回退，完整门 FAILED |
| cas/M10/T05 | COMPLETE | FAILED | 三项数学及全负载观测完成；整数符号快约 52%–55%，仅 work 契约阻止采用；公共分母另有控制/峰值失败，二次隔离快约 13%–18%但契约与错误 p95 失败 |
| cas/M10/T06 | COMPLETE | FAILED | 七项各 29 步功能/参考验证 PASS、全部 56 例及四类取消收齐，证据完整性 PASS；本轮全门 1 PASS / 6 FAILED，保留全部失败与历史边界，见 [七项实验记录](../history/cas/2026-10-09-algebra-experiment-series.md) |
| cas/M10/T07 | COMPLETE | PASS | 整数符号新资源契约、高次数/高位数与不足预算/优先级通过；29 步、debug/release 各 118 Rust 与 34 Python PASS；完整性能结果另见 T10 |
| cas/M10/T08 | COMPLETE | PASS | 首个有限端点才准备、原子失败/复用/更严接收限制通过；29 步与各 121 Rust PASS，近邻根/细化目标快约 51%–63%，count 规模 8 峰值恢复基线；限当前 56 例 |
| cas/M10/T09 | COMPLETE | QUALIFIED | 27 组/324 进程及 460,800 观测收齐并独立重算；完整 A/B 与部分 A/A 错误尾部越门，说明上下文敏感，未建立分配器因果或采用资格 |
| cas/M10/T10 | COMPLETE | FAILED | 两候选全量参考 PASS，六对完整负载及四类取消收齐；整数 1 个错误 p95 失败、按需分母时间/峰值 PASS，压力取消/外部语料尚待独立验收，见 [新契约与尾部验收](../history/cas/2026-10-09-root-contracts-and-tail-controls.md) |
| cas/M11/T00 | COMPLETE | PASS | 私有行主序矩阵与原始有理数受检规范化；零行/零列、长度、维度/乘法溢出和接收方更严限制通过，见 [矩阵验收](../history/cas/2026-10-09-exact-matrices.md) |
| cas/M11/T01 | COMPLETE | PASS | 加减乘、数乘、转置和零/单位矩阵；非交换、空内维求和、输出形状与中间系数增长边界通过，输入保持不变 |
| cas/M11/T02 | COMPLETE | PASS | 矩形字面量、闭合标量元素、源字节诊断与六个一次性 CLI 命令；严格参数/错误状态、形状显示往返及旧 CLI 回归通过，尚无矩阵 REPL/环境 |
| cas/M11/T03 | COMPLETE | PASS | 17 步功能验证、256 组独立答案、debug/release 各 123 Rust 与 34 Python PASS；119 文件源哈希与最终提交一致，功能验收不含性能计时或设备结论 |
| cas/M12/T00 | COMPLETE | PASS | 确定主元、RREF/秩/零空间；子式/Cramer 独立答案与核维数/代回通过，见 [消元验收](../history/cas/2026-10-09-exact-linear-systems.md) |
| cas/M12/T01 | COMPLETE | PASS | 行列式换行符号、零维约定、精确逆及奇异拒绝；排列公式/余子式、左右逆和增长边界通过 |
| cas/M12/T02 | COMPLETE | PASS | A*x=b 的唯一/空/仿射解集，列序与自由参数明确；冗余/矛盾/欠定/超定/零未知量代回通过 |
| cas/M12/T03 | COMPLETE | PASS | 76 组独立系统、六个新 CLI、18 步入口及 debug/release 各 131 Rust PASS；123 文件哈希绑定 `9ea8c8b` |
| cas/M13/T00 | COMPLETE | PASS | 拥有式矩阵/线性解集，类型/维度、单值与环境总额度、快照/版本、接收重验、失败与运行中取消回滚通过，见 [v0.4 验收](../history/cas/2026-10-09-linear-algebra-v04.md) |
| cas/M13/T01 | COMPLETE | PASS | 矩阵元素引用标量、连续矩阵计算/求解/复制/查询/清除、旧标量兼容与错误恢复；debug/release 各 22 条真实主机 PTY 命令通过 |
| cas/M13/T02 | COMPLETE | PASS | v0.4.0；20 步、debug/release 各 140 Rust、34 Python PASS；128 文件源码与 `69d7146` 一致，固定语料与复现命令已移交至仓库记录，性能验收独立 |
| cas/M14/T00 | COMPLETE | PASS | FLINT 零常数原函数约定、有限有理端点、完整原域与类型/资源语义已固定，见 [进阶研究](../../docs/research/cas-advanced-functions.md) |
| cas/M14/T01 | COMPLETE | PASS | 稀疏逐项积分、原函数两端求值、规范分式商法则；原始端点/次数溢出/中间增长和域条件重验通过 |
| cas/M14/T02 | COMPLETE | PASS | integrate/defint/rat-diff 的 Rust/CLI/环境/REPL；类型/捕获系数/域、版本与失败回滚，真实 PTY 通过 |
| cas/M14/T03 | COMPLETE | PASS | 128 条原函数/精确求积与 320 条分式导数/域答案，全部不足预算、运行中取消及旧回归；135 文件与 `9e9b161` 精确对应，见 [微积分验收](../history/cas/2026-10-09-calculus-foundation.md) |
| cas/M15/T00 | COMPLETE | PASS | 具名 Bezout、首一 GCD、结式/判别式；99 组独立 Sylvester 答案和退化边界，见 [验收记录](../history/cas/2026-10-09-main-and-advanced-algebra.md) |
| cas/M15/T01 | COMPLETE | PASS | 64 组 Q 上部分分式独立构造，完整原域、替换式域和同时/跨变量复合；重组附加核对 |
| cas/M15/T02 | COMPLETE | PASS | 六个 CLI/REPL 命令、结构化成员与类型化环境；接收重验、所有不足 work 额度及原子回滚；144 源文件绑定 `2552ad7` |
| cas/M16/T00 | COMPLETE | PASS | 有理/代数端点、开闭/孤立点/无穷边界，交并补/差/包含；严格数学端点比较与存储预算，见 [集合验收](../history/cas/2026-10-09-real-sets.md) |
| cas/M16/T01 | COMPLETE | PASS | 六种 Q(x) 关系及有限布尔组合、重根/极点/可去点/恒等式；独立完整符号表、全入口/资源/版本回滚；154 文件绑定 `b338e4e` |
| cas/M17/T00 | COMPLETE | PASS | 规范有理嵌入、最小多项式和受证根选择；去除发生重数、数学比较与结构相等区分，见 [验收](../history/cas/2026-10-09-real-algebraic.md) |
| cas/M17/T01 | COMPLETE | PASS | 结式候选、完整分解和精确区间选根；四则、正负整数幂、实 n 次根与分支/零约定、组合次数限制 |
| cas/M17/T02 | COMPLETE | PASS | 保域代数点求值、根结果复用、集合代数端点/成员；128 组独立数域答案、资源/运行中取消、全入口/真实 PTY 和回滚；164 文件绑定 `0f42236` |
| cas/M18/T00 | COMPLETE | PASS | 精确复数四则/共轭/模平方/相等与主值根，保域代入和实支区分，见 [验收](../history/cas/2026-10-09-complex-algebraic.md) |
| cas/M18/T01 | COMPLETE | PASS | 全部复根/重数与分离矩形；显式生成元/嵌入、Trager 范数与完整扩域不可约分解 |
| cas/M18/T02 | COMPLETE | PASS | 32 组独立复根、16 组扩域系数对及三次/四次边界；六类环境值、资源/取消/回滚、全入口与真实 PTY；179 文件绑定 `7eb3acf` |
| cas/M19/T00 | COMPLETE | PASS | 显式 Q 变量序与 lex/grlex/grevlex，规范稀疏多项式、展开/偏导/零常数积分、求值及同时代入，见 [验收](../history/cas/2026-10-09-multivariate.md) |
| cas/M19/T01 | COMPLETE | PASS | 多除数顺序商余、首一 GCD、Kronecker 编码与穷尽重组的完整 Q 分解；独立因子与参考比较 |
| cas/M19/T02 | COMPLETE | PASS | 原域随多元分式约分/求导/同时代入保存；五类环境值、运行中取消/接收重验/回滚、全入口；191 文件绑定 `5153ed4` |
| cas/M20/T00 | COMPLETE | PASS | 三角/指数/主值对数及根式/abs/分段；三值假设、一致性与不可变版本快照，见 [验收](../history/cas/2026-10-09-functions.md) |
| cas/M20/T01 | COMPLETE | PASS | 有限保分支化简及链式/高阶/偏导；切口、尖点、半直线/整数假设、嵌套分段与孤立原域保留条件化形式 |
| cas/M20/T02 | COMPLETE | PASS | 原域与假设同时传递、未求值导数存在性；三类拥有式值、全入口/真实交互/运行中取消/回滚；204 文件绑定 `a6a6df3` |
| cas/M21/T00 | COMPLETE | PASS | 参数线性/二次退化、重根、实复选择与原域/假设交集；完整受条件限制解族和未求解集合区分，见 [验收](../history/cas/2026-10-09-advanced-equations.md) |
| cas/M21/T01 | COMPLETE | PASS | reduced Groebner 基、lex 消元及逐坐标完备候选/精确过滤；全部不同的实复孤立点，正维保留条件 |
| cas/M21/T02 | COMPLETE | PASS | 仿射 exp/log 与实三角整数族、主值/周期/参数退化和代回；其他方法类保留 ConditionSet |
| cas/M21/T03 | COMPLETE | PASS | Rust/环境/CLI/真实 PTY、独立参考、运行中取消/预算/接收/回滚；212 文件绑定 `8ae86c6` |

| cas/M22/T00 | COMPLETE | PASS | 实区间/复矩形、五种二进制舍入、目标位数/误差/正确舍入分离、f64 精确转换，见 [验收](../history/cas/2026-10-10-numerical-evaluation.md) |
| cas/M22/T01 | COMPLETE | PASS | 实复初等函数证明余项、代数值显式近似、有界保护位和输入不确定性；独立高精度参考与切口/消减通过 |
| cas/M22/T02 | COMPLETE | PASS | 连续区间括根与自适应有限求积、非收敛状态、全入口/取消/回滚；223 文件绑定 `873d1d9` |

| cas/M23/T00 | COMPLETE | PASS | Hermite 有理积分与精确根对数和、声明换元/分部积分、开域常数族与未求值，见 [验收](../history/cas/2026-10-10-symbolic-analysis.md) |
| cas/M23/T01 | COMPLETE | PASS | 单侧/无穷极限及原趋近域、Taylor/Laurent 阶数传播、多项式与几何求和，独立参考通过 |
| cas/M23/T02 | COMPLETE | PASS | 实极点/孔洞/分段/无穷端点收敛、全入口/资源/回滚；235 文件绑定 `b69667f` |

| cas/M24/T00 | COMPLETE | PASS | 非负 GCD/LCM、Bezout、负模幂/逆、非互素 CRT 与空/不存在状态，见 [验收](../history/cas/2026-10-10-integer-tools.md) |
| cas/M24/T01 | COMPLETE | PASS | 固定基底严格证明界限、可重组未完成分解、非负整数排列组合与大输出预检，独立参考通过 |
| cas/M24/T02 | COMPLETE | PASS | Rust/CLI/版本化环境/真实 PTY、接收/总预算/取消/回滚；242 文件绑定 `3d7ab2c` |

| cas/M25/T00 | COMPLETE | PASS | 一阶线性/可分离与二阶常系数、精确共振、平衡解/未求值求积，见 [验收](../history/cas/2026-10-10-differential-equations.md) |
| cas/M25/T01 | COMPLETE | PASS | 原存在域/退化/初值、实际残差与独立参考、全入口/接收/取消/回滚；252 文件绑定 `cb334e9` |

| cas/M26/T00 | COMPLETE | PASS | 立即模板形参卫生、冻结词法捕获/闭包/局部遮蔽；显式递归帧与总预算，见 [验收](../history/cas/2026-10-10-user-functions.md) |
| cas/M26/T01 | COMPLETE | PASS | 根/因子/商余/边界/解集/矩阵等拥有式成员，兼容精确提升并保存条件，拒绝近似到精确 |
| cas/M26/T02 | COMPLETE | PASS | 联合分析/数值/整数/ODE 调用与独立参考，311 条真实 PTY、版本/接收/运行中取消及原子回滚；261 文件绑定 `286586e` |

| cas/M27/T00 | COMPLETE | PASS | 七类 v0.1–v0.3 进阶能力逐条映射契约、方法边界、独立答案及接口测试，见 [综合审计](../history/cas/2026-10-10-advanced-functions-v05.md) |
| cas/M27/T01 | COMPLETE | PASS | v0.5.0；50 步、每构建 283 Rust / 311 PTY / 3816 参考请求；262 文件绑定 `dfe60be`，工具/语料/参考/二进制身份固定，性能单独建立基线 |

## 当前检查点

功能分支 `feat/algebra-advancement` / `dfe60be` 已完成 [M27 v0.5 综合验收与移交](../history/cas/2026-10-10-advanced-functions-v05.md)，包版本 0.5.0；M26 的 [用户函数验收](../history/cas/2026-10-10-user-functions.md)；M25 的 [微分方程验收](../history/cas/2026-10-10-differential-equations.md)；M24 的 [整数工具验收](../history/cas/2026-10-10-integer-tools.md)；M23 的 [符号分析验收](../history/cas/2026-10-10-symbolic-analysis.md)；M22 的 [数值验收](../history/cas/2026-10-10-numerical-evaluation.md)；M21 的 [参数与系统方程验收](../history/cas/2026-10-09-advanced-equations.md)；M20 的 [函数与假设验收](../history/cas/2026-10-09-functions.md)；M19 的 [多元验收](../history/cas/2026-10-09-multivariate.md)；M18 的 [复数与数域验收](../history/cas/2026-10-09-complex-algebraic.md)；M17 的 [实代数数验收](../history/cas/2026-10-09-real-algebraic.md) 保留独立收据；M16 的 [集合与关系验收](../history/cas/2026-10-09-real-sets.md) 保持独立收据；M15 的 [代数进阶验收](../history/cas/2026-10-09-main-and-advanced-algebra.md) 保持独立收据。此前 M14 新增零常数多项式原函数、有理端点精确定积分及保留原定义域的有理函数求导，已接通 Rust/CLI/环境/REPL；[验收记录](../history/cas/2026-10-09-calculus-foundation.md) 固定 21 步与源码身份。v0.5 在声明范围内总验收通过，所有未求值/条件/数值收敛状态及资源错误边界保留；尚未验收的系统、并行、硬件与新能力域不据此关闭。

已验收基础 `feat/exact-matrices` / `69d7146` 交付 v0.4.0：拥有式有理数矩阵、加减乘/数乘/转置、RREF/秩/行列式/逆/零空间，以及 A*x=b 的唯一/空/仿射解集；所有操作进入 Rust API、一次性 CLI 和矩阵环境/REPL。矩阵元素可引用标量绑定，类型/形状和快照不因复制或查询丢失，失败/资源拒绝/取消不提交半成品。语义见该提交的 `docs/matrices.md` 与 `docs/environment.md`；前置 [矩阵](../history/cas/2026-10-09-exact-matrices.md)、[消元](../history/cas/2026-10-09-exact-linear-systems.md) 和 [v0.4 整体验收](../history/cas/2026-10-09-linear-algebra-v04.md) 分别保留证据。根 checkout 和性能候选保持各自工作线。

`casxi-cas` 是普通 Rust `std` package，提供库、一次性数学命令、`program` 及 `repl` 连续交互入口；现有方法/命令/测试映射以组件 `docs/supported-scope.md` 和各领域技术契约为准。当前使用 `num-bigint` 0.4.8、`num-rational` 0.4.2、`num-traits` 0.2.19，依赖由 Cargo.lock 固定。解析结果采用私有后序节点数组，多项式采用独立稀疏表示；符号结果是私有有界树，不强制展开或使用全局缓存。有理函数的非零条件随值保存和复用；因式分解拥有独立的系数、首一因子与重数，完整分解和平方自由结果类型分开。实根是拥有式精确值，包含重数与可细化的有理隔离区间。方程解集区分空集、有限实根和原允许域内恒等成立，精确保留所有源定义域条件；根/根数/解集可存储和查询，根与解集可继续细化，不能隐式用于标量算术。环境中的名字按当前快照解析一次，赋值完成计算与预算检查后才提交，旧结果拥有独立数据。数学/公开接口语义以实现仓库技术文档为准。

主机环境为 Rust/Cargo 1.99.0、arm64 macOS 26.5.2。基础实现见 [启动验收](../history/cas/2026-10-09-bootstrap.md)，画像与优化历史分别见 [画像验收](../history/cas/2026-10-09-resource-profiles.md)、[整数路径验收](../history/cas/2026-10-09-integer-paths.md) 和 [M02 优化验收](../history/cas/2026-10-09-m02-optimization.md)。符号、分式、环境、分解与实根分别见 [M03 验收](../history/cas/2026-10-09-symbolic-expressions.md)、[M04 验收](../history/cas/2026-10-09-rational-functions.md)、[M05 验收](../history/cas/2026-10-09-calculation-environment.md)、[M06 验收](../history/cas/2026-10-09-polynomial-factorization.md)、[M07 验收](../history/cas/2026-10-09-real-roots.md)。历史 [方程及 v0.3 验收](../history/cas/2026-10-09-real-equations.md) 绑定 99 个源码文件：debug/release 各 8 项单元、93 项集成及 7 项 doctest，共各 108 项；11 项 Python 测试、180 组独立方程与 1,880 个定义域样本、两个构建各 256 次方程/288 次实根/344 次分解 SymPy CLI 对照、全部旧回归及新增 16 组方程/会话基线通过。SymPy 仅位于组件自己的验证环境，生产依赖不变。新基线不构成 M02 冻结相对性能门的再次验收；历史加速比例不直接推广到当前二进制。调研与性能支线见 [成熟数值库与 CAS 优化方法](../../docs/research/cas-optimization.md)。

[新增代数画像验收](../history/cas/2026-10-09-algebra-resource-profiles.md) 绑定 M09 时的 107 个源码文件，debug/release 各 109 项 Rust 测试、17 项 Python 测试及完整验证入口 23 步通过。该次生产源码、锁定依赖与原算术测量器未变，M08 的参考 CAS 结果作为历史证据保留，画像时没有重跑 SymPy。新画像区分请求堆字节、阶段存活量和真实调用栈：近邻根的 GCD/右移叶占比约 64%–68%，多无理根的分配器叶占比约 22%–27%；测量发现的细化取消长延迟尚待生产优化。所有测量范围内分配最终释放，不据此推定 RSS 或硬内存上界。

此前的 [优化候选验证](../history/cas/2026-10-09-algebra-optimization-validation.md) 交付对照工具：当时 109 个源码文件、debug/release 各 109 项 Rust 测试和 22 项 Python 测试通过。比较实验保留在 `perf/rational-comparison-candidate` / `b795a6f`，存储实验保留在 `perf/algebra-comparison-storage` / `37a4542`；均未验收为生产优化。全部原生/分配样本保持 work 一致和最终零保留，失败门与追加测量一并保留。有限域实验另有 29 步完整入口及三类 SymPy 对照通过，当前生产算法仍使用 M09 的冻结实现。

[七项独立实验](../history/cas/2026-10-09-algebra-experiment-series.md) 从同一生产基线分别完成条件约简、固定模数预计算、缓冲复用、比较快速路径、整数符号、公共分母及二次隔离。各候选完整功能入口与三类参考 CAS 均 PASS；五组交替对照合计 784,000 个原生、156,800 个分配及 56,000 个有效取消观测，源码/提交/日志/二进制完整性 PASS。缓冲候选本轮通过完整门，但相同实现的历史错误尾部失败未被消除，取消尾部也不构成普遍改善。整数符号的全部时间/内存门通过，24 个负载 work 变化使采用门 FAILED；公共分母和二次隔离的契约与其他失败单列。全部候选保留在独立本地分支，未组合，也未改变默认生产实现。

[新契约与尾部接续](../history/cas/2026-10-09-root-contracts-and-tail-controls.md) 已完成独立数学/资源审阅、源绑定计量资格与两条六对完整实验。整数细化改善约 50%–54%，唯一错误控制 p95 增加 396.5 ns 超过 209 ns 门；按需公共分母四目标改善约 51%–63%，全 56 例时间/峰值门通过。缓冲尾部完整矩阵中 A/A 也出现回退，不能据此豁免 A/B 或旧十五对失败。全部细化取消停在准备缓存前的 work=23；宽度比较路径待独立实验。56 例由少数参数化家族组成，重复样本不代表问题多样性，下一步先扩外部语料再作一般采用判断。

尚无系统 EL0/IPC 集成、硬资源隔离、并行代数算法、CAS 汇编后端或 Pi 5 验收；一般化简、一般非线性方程组、磁盘持久化、响应式依赖和一般函数积分/极限/级数的完备求解仍未实现；声明的方法族已经完成符号分析验收。已支持精确函数表达式、三值假设和声明规则内的条件微分。有理函数支持有理数/实代数数/复代数数点求值及方程的精确实根过滤，已支持保域同时符号代入；有限假设规则已实现，一般逻辑/连续性/存在性判定仍不作完备承诺。单变量分解的经典重组可能需要指数级工作；有理 Sturm 余式存在系数增长，近邻根需要多轮细化。超限返回错误，不返回伪完整结果。环境仅在内存中持续，版本限于单个环境实例；会话/作业身份及异步旧结果过滤仍由未来调用方负责。R02 的主机数学基础与画像已闭环，但 R03、完整 CAS 和最终 CAP 目标保持各自验收；逻辑额度不是 RSS/硬内存限制，协作检查不是最坏取消时延保证。

## 下一步

### 功能开发

1. cas/M14–M27 与 v0.5 主机交付已完成。下一轮确定 v0.6 / v0.7 的新能力域、依赖和验收；矩阵分解/谱计算等作为待规划候选，不追加到已关闭的 v0.5 范围。
2. 最新功能基线为 `dfe60be1997c74572d4622a8acd93c26a51c4f46`，见 [v0.5 移交收据](../history/cas/2026-10-10-advanced-functions-v05.md)；历史微积分移交见 [M14 收据](../history/cas/2026-10-09-calculus-foundation.md)；原 `69d7146` 与 [v0.4 移交材料](../history/cas/2026-10-09-linear-algebra-v04.md#移交性能主线) 保持历史身份。性能分层、基线与候选采用仍须独立验收，正确性语料不等于性能分布。

### 性能测试与优化及平台接续

1. 扩充外部正确性与性能语料，保留当前 56 例回归但不再单独作为一般采用依据；按次数、系数位宽、稀疏度、分母 LCM、重数、根分离和目标精度分层，并预留不参与调参的测试集。按需公共分母是优先候选，尚未采用。
2. 对 work=23 的十万位细化宽度比较做独立优化实验；保持原有资源与错误语义，区别正常请求收益、运行中取消与硬时限。不直接叠加此前通用比较失败候选。
3. 缓冲全负载尾部与 A/A 波动已收齐，下一轮先明确测量上下文和稳定性判据，不追加抽样直至通过；历史十五对失败和两次后续观测分别保留。整数、缓冲、二次隔离及比较路径继续独立，未经验证不组合。
4. GCD/右移继续记录真实操作数位宽与代码生成；汇编仍需便携参考、CPU/ABI/边界/抢占及 Pi 5 完整请求验收。新增功能不改变这些候选的历史基线或采用结论。
5. 平台接入按 System 标准库和作业接口进度独立安排；区分用户态分配与内核大块供给、作业额度和回收，协作取消与强制停止共同验收。消费方须保留类型/定义域、会话身份和输入/环境版本，尚未实际消费 CAS 前不增加 submodule 或跨仓路径依赖。
