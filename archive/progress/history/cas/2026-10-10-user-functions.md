# 2026-10-10：用户函数与连续计算

## 范围与状态

功能提交 `286586e4d671438e7e26816cee69685dea7a63a6`；cas/M26/T00–T02 COMPLETE / PASS。M27 进入综合覆盖审计和主机交付；包版本仍为 0.4.0。本次没有性能计时、main 合并、远程发布或 Linear 写入。

新增立即标量模板和延迟程序两种用户函数、不可变词法捕获、局部绑定、条件分支、函数参数、返回闭包及有界递归。立即模板先重命名形参再插入捕获值，避免捕获对象中的自由符号被同名参数绑定；延迟程序仍固定定义时的捕获快照，不动态读取后来的全局值。旧别名递归解析回其原函数；参数/局部遮蔽和同时替换有独立回归。

递归由显式解释器帧和续执行栈调度，默认调用深度 32、硬上限 64；所有调用共享 Context、work、取消和截止，并累计活动帧/操作数存储。最初直接递归原型在普通 Rust 测试线程中栈溢出，已在冻结前改为显式调度；正式验收覆盖硬上限、错误展开后复用 Context、运行中取消/截止及原子回滚。逻辑存储额度不是 RSS 或系统栈隔离保证。

数学命令编译器从二进制 REPL 移至库内共享入口，保持结构化 ErrorKind、请求版本和接收检查。根、因子、商余、集合边界、解集、系统坐标、矩阵和数值包络成员直接返回拥有式对象。有限/无限边界保持独立类型；取消孔洞、参数解分支条件和整数参数假设随成员保存。兼容精确域提升通过私有 AST，既不重新解析显示文本，也不把近似值变成精确结果。商余对现在可绑定并提取成员；原有错误回滚用真正的零除数继续测试。

## 验证

新增 9 项 Rust 测试覆盖捕获/遮蔽/闭包/递归、受条件解与分式复用、多元商余/因子/数域/系统、显式近似、跨分析/整数/ODE 调用、错误版本/资源/运行中协作停止。独立 SymPy Lambda、Python Fraction/math 对实际程序 CLI 验证 169 次请求，包括随机模板与工厂、阶乘、函数参数、捕获卫生、商余与根、积分、ODE 和精度证书。原生 PTY 覆盖新旧连续交互、失败恢复与预算回滚。

| 项目 | 结果 |
| --- | --- |
| 冻结入口 | `python3 scripts/validate.py --functional-only --with-user-reference --with-ode-reference --with-analysis-reference --with-integer-reference`，36 步 PASS |
| Rust / Python | debug/release 各 283 Rust；34 Python 工具测试 |
| 真实终端 | debug/release 各 311 条命令 PASS |
| 独立参考 | 每个构建各 169 项用户程序、134 项 ODE、254 项分析、994 项整数请求 PASS |
| 本地文档 | 29 文件、113 个链接 PASS |
| 主收据 | `artifacts/validation/20261010T092938.884895Z/summary.json` |
| 收据 SHA-256 | `bdf17cd663dbce170e8f0aece2d1af43b8b0bd4c21929a6e1528c93c82a1db51` |
| 261 文件清单 SHA-256 | `9b1d256a37758b17243730136a643baaeb2ce9f8d9a658daa23fcc4d048f47a5` |
| 提交核对 | `artifacts/user-commit-check.json`，暂存与提交对象 261/261 匹配；旧 REPL 子模块移动已纳入提交 |

组件技术契约为 `docs/user-functions.md`、`docs/environment.md`。接口参考 [SymPy Lambda](https://docs.sympy.org/latest/modules/core.html#sympy.core.function.Lambda)、[Wolfram SetDelayed](https://reference.wolfram.com/language/ref/SetDelayed.html) 和 [Python 词法名称解析](https://docs.python.org/3/reference/executionmodel.html#resolution-of-names)，自行实现冻结捕获规则，不宣称实现这些语言的全部求值语义。生产依赖未新增。
