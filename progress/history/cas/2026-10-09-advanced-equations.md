# 2026-10-09：参数方程、Groebner 基与完整有限系统

## 范围与状态

功能提交 `8ae86c66627e13507aae40cf1d4a9bea82d226e1`；cas/M21/T00–T03 COMPLETE / PASS。M22 开始，M23–M27 仍 PLANNED / NOT RUN；包保持 0.4.0，v0.5 尚未整体验收。本轮只有功能与正确性工作，没有性能计时、优化候选采用、main 合并、远程发布或 Linear 写入。

参数求解区分完整受条件限制的解族与未求解条件集合。支持关于求解变量的线性/二次有理表达式：中间分子/分母次数不超过二，系数可以是与求解变量独立的函数。首项为零时继续低次分支，二次重根保留重数；原分母排除点、已捕获假设、实/复环境与参数特化均保留。特化重新求解原方程，不在已经失效的分支中计算除零公式。

多项式域增加 Buchberger reduced monic Groebner 基、正规余式、理想成员检查和 lex 消去前若干变量。单位理想、零维与正维明确区分。零维 Q 系数系统逐坐标求消元多项式，完整隔离实/复坐标候选，穷举候选积并精确检查原方程与全部分母条件，返回全部不同的点；不宣称局部交叉重数。正维分子理想保留条件集合，不推断原域交集仍非空或正维。

限定初等方程支持仿射 exp/log、实 sin/cos/tan 以及线性有理外层隔离。复指数携带新鲜整数周期参数，主值 log 保留值域条件；实三角函数使用具有明确实定义域/主值范围的 asin/acos/atan。复三角方程及非仿射等类保持 ConditionSet。三类拥有式结果接通 Rust、环境、CLI 和 REPL，并支持存储基复用及解族特化；错误/超限/取消不会返回伪完整结果。

## 验证

独立构造 24 组三变量已知有理点系统和 50 组已知根参数二次特例；补充不可约实代数坐标、复坐标、约分/零乘积原域、零变量环、理想分类、参数退化、重根、主值切口、整数周期、反三角域与未求解类型。运行中取消用足够大的五变量 cyclic 系统；此前较小四变量例可能在信号到达前完成，预验已修正该测试负载。严格 work 边界、接收限制、截止、过期版本和原子回滚均通过。

SymPy 1.14.0 / mpmath 1.3.0 在本 checkout 的 `.venv` 中执行 211 项新增真实 CLI 对照，覆盖三种序的 reduced 基/正规余式、lex 消元、完整有限点集、实复二次分支、原排除点和周期/代回；另复跑 272 项函数及 495 项多元参考。接口参考来自 [SymPy 多项式](https://docs.sympy.org/latest/modules/polys/reference.html)、[Sage 理想与 variety](https://doc.sagemath.org/html/en/reference/polynomial_rings/sage/rings/polynomial/multi_polynomial_ideal.html) 和 [SymPy solveset](https://docs.sympy.org/latest/modules/solvers/solveset.html)。本轮没有执行 Sage；运行时不依赖外部 CAS。

| 项目 | 结果 |
| --- | --- |
| 冻结功能入口 | `python3 scripts/validate.py --functional-only --with-advanced-equation-reference --with-function-reference --with-multivariate-reference`，34 步 PASS |
| Rust / Python | debug/release 各 229 Rust；34 Python 工具测试 |
| 真实终端 | debug/release 各 205 条连续命令 PASS |
| 参考执行 | 每个构建各 211 项进阶方程、272 项函数、495 项多元请求 PASS |
| 文档链接 | 24 文件、101 个本地链接 PASS，纳入冻结入口 |
| 主收据 | `artifacts/validation/20261010T060333.983265Z/summary.json` |
| 收据 SHA-256 | `1c304d6853f6286d5acda8e7f4453739006a475225d53df94f77ce32de1f8868` |
| 212 文件清单 SHA-256 | `9293b803a0455cda23b3d3fe600d3fe2899ea11797369e620d8a9c3f35c88b50` |
| 提交核对 | `artifacts/advanced-equations-commit-check.json`，暂存与提交对象 212/212 匹配 |

消元和候选积可能昂贵，完整性仅在成功返回的请求内成立；本轮不提供一般超越求解、复反三角延拓、正维参数化或设备性能结论。下一项按计划推进显式近似域、误差/舍入、可控精度求值以及带状态的数值求根/求积。
