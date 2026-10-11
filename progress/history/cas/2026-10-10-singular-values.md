# 2026-10-10 精确 SVD 与最小范数验收

本记录验收 0.3.0 的 cas/F28。开发包 `0.3.0-dev.1`；0.2.0 截止 `1fb3165` 不变。

## 固定身份

- `casxi-cas/exact-matrices` / `feat/algebra-advancement`。
- 实现提交 `03f334274afb1b15271d5fc1ecc16f24cc231977`，前置 F27 `aa4a536`。
- 收据 `artifacts/validation/20261010T125417.162292Z/summary.json`。
- 收据 SHA-256：`95e8d03d554da23091227775a54b3f5ddea601d5b92508be989502d82b396d8e`。
- 源码清单 SHA-256：`f18d875aa304135c11341b0ca9eb543fe55ad6e2c7e5d607c3ac77b71b2670ba`。
- 299 文件的暂存集合与每个 blob 在提交前逐项匹配收据。

## 接受范围

| 任务 | 成果 |
| --- | --- |
| cas/F28/T00 | 复代数精确 SVD、紧凑/完整形状、降序正奇异值与矩阵 2-范数；空、矩形、秩亏和重复值子空间 |
| cas/F28/T01 | 可复用 SVD 的 Moore-Penrose 伪逆；四个 Penrose 恒等式、零矩阵与可逆特例 |
| cas/F28/T02 | 多 RHS 最小范数最小二乘、拟合/原残差、行/像/核正交投影；残差与解范数两种最优条件分别验证 |
| cas/F28/T03 | 库/CLI/真实 REPL/成员复用及词法捕获、接收额度、运行中取消、截止与失败回滚 |

技术契约见组件 `docs/singular-value-decomposition.md`。不以伪逆静默替代失败的普通逆；资源不足保留错误。

## 验证

`.venv/bin/python -u scripts/validate.py --functional-only --with-svd-reference --with-spectral-reference --with-orthogonal-reference` 共 38 步 PASS，`source_unchanged=true`。

- 格式、默认/全特性 Clippy、文档/夹具/Python 检查全部通过。
- debug/release 各 336 Rust 测试（含 doctest），各 378 条真实 PTY。
- 三组相关参考均在两个构建通过；新增 SVD 参考每构建 177 次请求，SymPy 1.14.0 伪逆、已知正交旋转与奇异值、最小范数和投影独立构造。
- 本提交未重跑其他旧参考组，最近全量参考收据仍为 F26；不转记为本提交的全参考重跑。

cas/F28 COMPLETE / PASS。F29 矩阵函数及常系数系统接入中，F30/F31 继续开发。性能主线可固定消费 `03f3342`；本次未推送、合并、发布或同步 Linear，无速度采用结论。
