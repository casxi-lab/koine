# CAS 精确消元与线性方程组验收

- 日期：2026-10-09（America/Los_Angeles）。
- 范围：cas/M12/T00–T03；工作状态 COMPLETE，验证结果 PASS。
- 实现仓库：`casxi-cas`；分支 `feat/exact-matrices`；普通 Rust 主机库与一次性 CLI。
- 起点：`da0d16efdf7701335fdbfacd578d1c02772c3b32`；交付：`9ea8c8bf347496acbc9e6f6b2347d95e67faca88`。
- Checkout：`/Users/erthoaers/Documents/Calculator/casxi-cas/artifacts/worktrees/exact-matrices`。
- 包版本在该提交仍为 0.3.0；整个 v0.4 由 cas/M13 另行验收。

## 交付与数学语义

| Task | 实际成果与检查 |
| --- | --- |
| cas/M12/T00 | 左到右、首个非零行的确定主元；拥有式 RREF 与主元列、秩、按自由列升序组织的零空间列基；零维、零/奇异/矩形矩阵及核维数/独立性通过 |
| cas/M12/T01 | 行列式与精确逆；换行符号、det(0×0)=1、零维逆、非方阵及奇异拒绝；排列公式/余子式对照和左右逆乘积通过 |
| cas/M12/T02 | A*x=b，b 限 m×1；唯一/空/仿射三类拥有式解集；未知量按列排序，自由量按列升序，特解自由坐标为零；冗余、矛盾、欠定/超定和零未知量精确代回通过 |
| cas/M12/T03 | Rust 类型与 rref/rank/det/inverse/nullspace/linsolve CLI；更严接收额度、增广临时数组、整数增长、全部选定不足 work、预取消/截止和旧回归通过 |

矩阵私有不变量和原有 checked rational 运算继续有效。增广消元数组新增 `max_matrix_scratch_cells`，默认 131,072；单矩阵维度和元素数限制保持独立。Scratch 的系数位宽和保守字节估计逐次受检；输入借用、输出拥有，失败不修改输入。无解只表示已证明矛盾；资源错误与取消不会转成空解集。实现和技术文档位于 `src/matrix/elimination.rs`、`docs/matrices.md`。

## 复现与证据

在上述 checkout 执行 `python3 scripts/validate.py --functional-only`：

- 18 步全部 PASS：固定夹具、34 项 Python、格式、两种 Clippy 配置、debug/release 各 131 项 Rust 测试。
- `fixtures/linear.tsv` 固定 76 个系统，逐项验证 RREF/主元、秩、核基、适用的行列式/逆以及线性解集。生成器用 Fraction、排列行列式、非零子式、余子式逆和 Cramer 法则，不复用 Rust 消元算法。
- 独立答案包含零维/非方阵、相关行列、首列为零、换行、分数、67 位放大系数和 5×5 Hilbert 矩阵；另有每条选定成功路径的全部不足 work 额度与输入不变检查。
- CLI 的结果、错误状态和 stdout/stderr 分离通过。未执行性能计时。
- 环境：arm64 macOS 26.5.2，Rust/Cargo 1.99.0，`aarch64-apple-darwin`。
- 原始验证目录：`artifacts/validation/20261009T233912.208588Z/`。
- `summary.json` SHA-256：`2667e3c8d19c05f772e3ecb5385dfeefb203199a46871d8eb55156d398e02952`。
- 123 文件源码清单 SHA-256：`5ff372c6d7db5dd44c1480ee8837ff273579f87a9f75094e78fa63240eaf75bc`；`source_unchanged=true`。
- 提交后逐文件比对 `git show 9ea8c8b:<path>`，123/123 与验证源码一致。验证实际运行于提交前 dirty 树，不冒称提交后重新运行。
- `fixtures/linear.tsv` SHA-256：`e7b2c8a853cc7fe9e1f57cd50697ddf10335a34dd8a4516ef339bbdc49f4d061`。

## 范围边界

只有有理数系数和单个右端列；未提供符号/一般代数数矩阵、特征值、非线性系统或数值近似。该提交尚无矩阵环境/REPL；后续 cas/M13 接入并重新做整体验收。资源是逻辑额度，协作检查不是 RSS 隔离或硬截止。没有合入性能候选、建立新性能基线、运行 SymPy 矩阵对照、推送/发布、Linear 同步或设备验收。

当前状态只维护于 [CAS 项目页](../../archive/cas.md)；任务定义见 [CAS 计划](../../../plans/archive/cas.md)。
