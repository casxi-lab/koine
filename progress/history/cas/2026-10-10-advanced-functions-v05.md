# 2026-10-10：v0.5 进阶功能综合验收与移交

## 交付与状态

`casxi-cas` 功能分支 `feat/algebra-advancement` 提交 `dfe60be1997c74572d4622a8acd93c26a51c4f46`，包版本 **0.5.0**。cas/M27/T00–T01 COMPLETE / PASS，cas/M14–M27 在声明的主机功能范围内全部关闭。v0.1–v0.3 的七类进阶能力逐条核对，v0.4 精确矩阵继续回归；v0.6 / v0.7 新能力域仍待单独规划。这不关闭整个 CAS 项目、R03、系统标准库/IPC、并行或 Pi 5 目标。

本次恢复先核对迁移后的目录、Git 分支和未提交状态，使用 `~/Documents/Repository/projects/calculator/worktrees/casxi-cas/exact-matrices` 与独立协调 checkout `worktrees/casxi-build/cas-features`。磁盘身份、repo/worktree 分层、组件独立 `.venv` 与忽略产物约定已遵守。性能 checkout 与主 checkout 没有用于功能编辑。

实现按 M14–M26 的独立功能提交与验收推进；本次综合提交整理能力/架构文档、增加一键完整参考入口、固定 Python/参考库身份并提升版本。生产依赖不增加。验收前文档中“无近似求值”和旧假设系统描述已按当前接口修正。组件的 `docs/supported-scope.md` 将每类方法与 Rust 测试、独立夹具/参考脚本关联，组件内不存里程碑台账。

## 七类覆盖审计

| 原能力 | 进阶交付及独立证据 | 明确的完成边界 |
| --- | --- | --- |
| v0.1 精确数值 | M17 实代数标量；M18 复代数数/根式；M22 包络数值；M24 整数/组合。[实代数数](2026-10-09-real-algebraic.md)、[复数](2026-10-09-complex-algebraic.md)、[数值](2026-10-10-numerical-evaluation.md)、[整数](2026-10-10-integer-tools.md)；本轮重跑生成夹具、数值与整数参考。 | 精确域和近似域分开；舍入/误差/收敛分开；固定基底素性在严格证明界限外仅 probable，未解决整数因子明确保留。 |
| v0.1 展开与求导 | M14 多项式积分/保域分式求导；M19 多元；M20 函数微分；M23 符号分析。[微积分](2026-10-09-calculus-foundation.md)、[多元](2026-10-09-multivariate.md)、[函数](2026-10-09-functions.md)、[分析](2026-10-10-symbolic-analysis.md)；本轮独立函数/分析参考与原 calculus 夹具。 | 有理积分完整，初等积分/极限/级数/求和按声明方法族；切口、尖点、趋近域及发散保留；无一般 Risch、Puiseux 或任意符号求和承诺。 |
| v0.2 符号表达式 | M20 函数节点、三值假设、条件化简、同时代入；[函数验收](2026-10-09-functions.md) 与本轮 function 参考。 | 有限保分支规则，不将 Unknown 当作 False，不宣称任意恒等式或存在性完备判定。 |
| v0.2 多项式与有理函数 | M15 Bezout/结式/判别式/部分分式/复合；M19 显式多元域、顺序商余/GCD/完整 Q 分解/保域分式。[代数](2026-10-09-main-and-advanced-algebra.md)、[多元](2026-10-09-multivariate.md)；本轮独立 Sylvester/构造答案及 multivariate 参考。 | 系数域、变量序和单项式序显式，原分母排除条件随计算保留；资源拒绝不返回伪完整结果。 |
| v0.2 计算环境 | 各能力的类型化入口及 M26 函数/作用域/成员/精确提升；[用户函数](2026-10-10-user-functions.md)；本轮 169 项程序参考和 311 条真实 PTY 含联合分析/数值/整数/ODE。 | 立即/延迟均冻结词法捕获，显式调用帧共享总预算；错误/取消/陈旧版本不提交，无响应式定义或磁盘持久化。 |
| v0.3 分解与实根 | M17 根成为精确标量；M18 完整复根、矩形证书及显式嵌入数域分解。[实代数数](2026-10-09-real-algebraic.md)、[复数/数域](2026-10-09-complex-algebraic.md)；本轮 factor/root 参考、复杂数域独立夹具与精确代回。 | 完备性在声明的 Q/指定代数扩域内；隔离证书和根重数保留，不按显示文本或浮点邻近选择根。 |
| v0.3 方程 | M16 不等式/实集合；M21 参数退化、零维系统和限定超越族；M25 限定 ODE。[集合](2026-10-09-real-sets.md)、[进阶方程](2026-10-09-advanced-equations.md)、[ODE](2026-10-10-differential-equations.md)；本轮完整符号表、equation/advanced_equation/ode 参考。 | 零维 Q 系统给全部不同实/复孤立点；正维及范围外超越族保持条件集。ODE 正规族、初值和平衡解保持原存在域，不宣称跨奇点全部拼接解。 |

矩阵回归包括独立子式/Cramer/排列公式答案、空形状、RREF/秩/行列式/逆/零空间、唯一/空/仿射线性解集及矩阵环境/成员。矩阵 LU/QR/SVD/Cholesky、谱计算和矩阵函数未登记为本版完成项，仍可作为后续新域候选。此前 [v0.4 验收](2026-10-09-linear-algebra-v04.md) 的身份与范围不改写。

## 冻结验收

完整入口 `python3 scripts/validate.py --functional-only --with-all-references`：**50 步 PASS**。没有执行 timing benchmarks，也没有用正确性通过代替性能收益判断。

| 验证项 | 结果 |
| --- | --- |
| Rust | debug/release 各 283 项，通过数学、资源、取消、接收限制、新旧 CLI/环境/矩阵及 doctest |
| Python 工具 | 34 项通过 |
| 真实 PTY | debug/release 各 311 条命令，包含预期错误和恢复 |
| 独立参考 | 每个构建各 3816 次请求；11 套全部 PASS；factor/root/equation 没有以资源拒绝充当答案 |
| 文档 | 30 文件、176 个本地链接通过 |
| 源码冻结 | 262 文件逐文件 SHA-256，验证前后不变，暂存和最终提交对象逐文件匹配 |
| 主收据 | `artifacts/validation/20261010T094134.444942Z/summary.json` |
| 主收据 SHA-256 | `08d9a8477a06afaba092693efb0e13d5e4b0cbbc269dbeff880021936c086aea` |
| 源清单 SHA-256 | `fc808362b605229d49de771e5072d47d0c715742bb3025b7f73caec5c7bb9a29` |
| 额外完整性核对 | `artifacts/v05-audit.json`、`artifacts/v05-commit-check.json`，参考收据/二进制/来源与总收据一致 |

| 参考套件 | 每构建请求数 | debug / release |
| --- | --- | --- |
| `factor` | 344 | PASS / PASS |
| `root` | 288 | PASS / PASS |
| `equation` | 256 | PASS / PASS |
| `multivariate` | 495 | PASS / PASS |
| `function` | 272 | PASS / PASS |
| `advanced_equation` | 211 | PASS / PASS |
| `numerical` | 399 | PASS / PASS |
| `analysis` | 254 | PASS / PASS |
| `integer` | 994 | PASS / PASS |
| `ode` | 134 | PASS / PASS |
| `user` | 169 | PASS / PASS |

参考包括精确 SymPy/Fraction/math 答案及 mpmath 高精度交叉核对；数值高精度参考是独立佐证，严格包络仍由算法证明余项/区间运算和边界测试支撑。原始 stdout/stderr、参考收据与 PTY 转录均保留在组件忽略的 artifacts 中；主收据包含复制参考文件的哈希。历史失败仍留在各里程碑收据，不被本轮 PASS 删除。

## 固定身份与移交性能主线

- 功能源码：`dfe60be1997c74572d4622a8acd93c26a51c4f46`；`Cargo.lock`、全部 tests/fixtures/reference scripts、固定 requirements 和技术契约都在该提交。
- 工具链：Rust/Cargo 1.99.0，`aarch64-apple-darwin`，macOS 26.5.2 arm64；完整 rustc 提交与 LLVM 标识保存在主收据。
- Python：3.14.8；参考环境为本 checkout 自己的 `.venv`，SymPy 1.14.0（Python ground backend）、mpmath 1.3.0。依赖版本与解释器路径保存在主收据。
- 已验收 debug 二进制 SHA-256：`9842a607317c931f1eee22fc56217ea967f01b42faca09c86d5fff2955001940`。
- 已验收 release 二进制 SHA-256：`c8209cdcc5b1fab94468697cc677b66f86d14a3f3a45fb35fd5a7eb84e644387`。

性能主线从上述提交另建/选择独立 checkout 和 `.venv`，先运行完整功能入口建立同一语义基础，再为新增数域/次数/系数位宽/分离度/精度/条件/递归和保留值规模制定独立分层负载。正确性参考语料不等于真实性能分布；先前 v0.3 或 v0.4 的加速、分配和取消尾延迟结论不自动推广到 v0.5。性能采用仍需原生时间、分配/峰值、取消/错误尾部、源码/二进制身份及候选独立比较。本次不自动组合性能候选。

当前仅本地功能与协调提交。此前获准的 main 合并止于 M14；本轮 M15–M27 留在 `feat/algebra-advancement`，未推送、发布或改写 main，也未向其他对话发消息。后续 v0.6 / v0.7 的新能力域另行明确依赖与验收，不重开或扩大已关闭的历史里程碑。
