# 2026-10-10：限定类型微分方程

## 范围与状态

功能提交 `cb334e9f2023ca7fc08e4795f29f75259b736e28`；cas/M25/T00–T01 COMPLETE / PASS。M26 开始，M27 保持 PLANNED / NOT RUN；包版本仍为 0.4.0。本次为主机功能验收，没有性能负载、main 合并、远程发布或 Linear 写入。

新增拥有式 OdeProblem/OdeSolution、分类状态、原方程/定义域、积分常数、显式/隐式结果、平衡解、未求值积分和初值。覆盖一阶线性、可分离，以及有理常系数二阶齐次和多项式×仿射指数×仿射正弦/余弦有限和受迫族；精确高斯有理系数递推处理单/双共振并重算微分算子恒等式。其他受迫保留变参数积分；线性积分因子保留未求值求积。

原系数的实值条件与开放存在域随结果保留；零首项退化到一阶或代数关系，恒等/不相容/未求值分开。可分离方程在除以 g(y) 前保存 g(y)=0 的平衡解，含根式边界与三角周期族；初值先检查原定义域和退化阶数。新鲜常数避免参数冲突，专解消去内部常数和绑定 y 的作用域。整数自变量没有开放实区间；整数因变量限制保持未求值。

显式状态只表示带条件的正规族，不承诺跨奇异首项零点的全局完备性、非 Lipschitz 解拼接或一般存在唯一性。方法边界和失败语义见组件 `docs/differential-equations.md`。实际残差对返回或外部候选重新求导并代回原方程；局部化简器未证零仍保持 Unknown。全链路使用同一 Context，超限/取消/截止均为错误，环境原子回滚。一般用户函数内联合调用由 M26 接续。

## 验证

独立 SymPy 1.14.0 对实际 CLI 输出重新求导、代回和核对初值；可分离隐式残差在精确非奇异点独立核对。覆盖特征根三种类型、受迫共振、退化、常数名冲突、孔洞、离散域、平衡初值及未求值积分。Rust 另验参数/存储/工作边界、运行中取消与截止、错误候选和版本回滚；真实 PTY 连续调用及失败恢复。

首轮冻结 `20261010T085526.581185Z` 的 ODE 参考发现 `sqrt(-x^2)` 实系数仅存在于孤立点而仍标为条件显式族。修复实值存在域判定并加入 Rust 回归后，重新冻结完整验收；旧失败收据保留。

| 项目 | 结果 |
| --- | --- |
| 冻结入口 | `python3 scripts/validate.py --functional-only --with-ode-reference --with-analysis-reference --with-integer-reference`，34 步 PASS |
| Rust / Python | debug/release 各 274 Rust；34 Python 工具测试 |
| 真实终端 | debug/release 各 283 条命令 PASS |
| 独立参考 | 每个构建各 134 项 ODE、254 项分析、994 项整数请求 PASS |
| 本地文档 | 28 文件、110 个链接 PASS |
| 主收据 | `artifacts/validation/20261010T090549.509247Z/summary.json` |
| 收据 SHA-256 | `9b4e80c4a4b71b935eb6fc70d62f939859e472ee61c0c1a65143a71647be0a9c` |
| 252 文件清单 SHA-256 | `1b2499bdec6561c650455b3cfc268d80c4c9aaca103430ac14656d46e62a7388` |
| 提交核对 | `artifacts/ode-commit-check.json`，暂存与提交对象 252/252 匹配 |

接口参考 [SymPy ODE](https://docs.sympy.org/latest/modules/solvers/ode.html) 与 [Maple dsolve](https://www.maplesoft.com/support/help/Maple/view.aspx?path=dsolve)，独立实现声明方法族，未新增生产依赖。
