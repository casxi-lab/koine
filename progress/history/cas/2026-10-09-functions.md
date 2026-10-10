# 2026-10-09：函数表达式、三值假设与条件微分

## 范围与状态

功能提交 `a6a6df34c03a1af54ba1445dcd294251ce775e1e`；cas/M20/T00–T02 COMPLETE / PASS。M21 开始，M22–M27 仍 PLANNED / NOT RUN；包保持 0.4.0，v0.5 尚未整体验收。没有性能计时、候选采用、main 合并、远程发布或 Linear 写入。

新增独立 FunctionExpression 域，支持 sin/cos/tan/exp、主值 log、sqrt/rootn、abs 与分段函数。Assumptions 保存不可变快照和版本，按有限互斥类别检查一致性，查询分 true/false/unknown。非零表示有限复数非零，明确区别于 SymPy 的实数 nonzero 约定。假设变化不会改写旧表达式。

化简保留原定义域和分支：sqrt(x²) 在 x 实数时成为 abs(x)，在正负条件充足时再化简；log(exp(x)) 仅在已知实参数时约去。分段引用值的假设和域按分支保存。零乘积、零次幂、约分、同时代入以及后续操作不会抹去原排除点。

链式、高阶和偏导规则在可证区域执行；复对数/根式切口、绝对值尖点、半直线端点、整数变量及未知分段边界保留形式导数和存在性条件。嵌套决策还要求比较值的连续性，孤立定义域不被误判为有普通导数。一般连续性/域内部/导数存在性不可判定的部分明确保留条件，没有宣称完整逻辑判定器。

Rust、环境、CLI 与 REPL 支持假设集、函数值、三值结果三类拥有式对象；名称局部遮蔽、失败原子回滚、接收重验和单请求预算覆盖全过程。资源错误不转换为未求值成功结果。

## 验证

Python Fraction 截断幂级数独立生成 96 组精确导数值，涵盖三角/指数/对数、有理二项式幂、乘积和复合。SymPy 1.14.0 / mpmath 1.3.0 在本 checkout 的 `.venv` 中提供 272 项真实 CLI 对照，含复合/高阶/偏导、三值事实、条件化简、同时代入与明确的原域拒绝。新增类型同时复跑多元参考的 495 项请求。参考接口见 [SymPy 假设](https://docs.sympy.org/latest/guides/assumptions.html) 和 [初等函数](https://docs.sympy.org/latest/modules/functions/elementary.html)。运行时不依赖外部 CAS。

边界回归检查切口两侧、未知与否定、假设矛盾、跨分支捕获、保留域、嵌套不连续条件及孤立域。资源测试含精确 work 边界、接收时幂次/形式阶数检查、深度/存储、截止以及计算中的取消。预验发现的孤立域形式导数问题已修正并加入回归，最终冻结源码全部通过。

| 项目 | 结果 |
| --- | --- |
| 冻结功能入口 | `python3 scripts/validate.py --functional-only --with-function-reference --with-multivariate-reference`，31 步 PASS |
| Rust / Python | debug/release 各 215 Rust；34 Python 工具测试 |
| 真实终端 | debug/release 各 176 条连续命令 PASS |
| 参考执行 | 每个构建各 272 项函数、495 项多元请求 PASS |
| 主收据 | `artifacts/validation/20261010T052816.880585Z/summary.json` |
| 收据 SHA-256 | `85ee62e715f088dc7c7c24615e9621278801af942a9d0b9d2c619823138984b0` |
| 204 文件清单 SHA-256 | `362c13c46c4ad438e01ef1c4e74bddd7d5fcedafe8c8c39a1f9fa8eb34cc202b` |
| 提交核对 | `artifacts/functions-commit-check.json`，暂存与提交对象 204/204 匹配 |

## 工作区接续

协调主 checkout 在其他工作中切换到 main；功能记录所在 `docs/component-repository-standards` 尚未合并。核对外置卷 UUID `B0E9EBA3-EBA4-4108-B040-4DBD1592F848` 与挂载后，在 `projects/calculator/worktrees/casxi-build/cas-features` 创建该既有分支的独立 checkout，保留之前所有记录。此目录使用自己的 `.venv`，文档检查通过；后续 CAS 功能协调在此继续，未改动主目录分支或性能协调 checkout。
