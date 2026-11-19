# 2026-10-10 精确正交与 Hermitian 分解验收

本记录验收 0.3.0 的 cas/F26；cas/F27–F31 继续推进，尚未完成。开发包保持 `0.3.0-dev.1`，0.2.0 截止身份 `1fb3165` 不变。

## 固定身份

- 实现工作树 `casxi-cas/exact-matrices`、分支 `feat/algebra-advancement`。
- 实现提交 `d611ace0fe6224b7f47c43aacf3799fc106eeff4`，前置 F25 为 `a12210b`。
- 组件收据 `artifacts/validation/20261010T121331.375301Z/summary.json`。
- 收据 SHA-256：`8d6cf6d367e1d8df716b540bda5391cfed75ea57c4161b11f56f2053e0e635b4`。
- 源码清单 SHA-256：`8794443ed27cb7d2500d053909b2b350dd2f2a4d201a5a30711772fc60b96551`。
- 288 个源码文件；提交前暂存集合和每个 Git blob 的 SHA-256 均逐项匹配清单。

## 接受范围

| 任务 | 成果与边界 |
| --- | --- |
| cas/F26/T00 | 第一向量共轭的复内积、向量 1/2/无穷范数、Frobenius 范数、正交基和投影；零/相关向量不除零 |
| cas/F26/T01 | 矩形/秩亏紧凑 QR，按原列序选择独立列；完整基与零填充 R，重组及酉正交恒等式通过 |
| cas/F26/T02 | 全矩阵 Hermitian 检查、置换及 1×1/2×2 块 LDL、惯性/正定性、正定 Cholesky 和多 RHS 复用求解 |
| cas/F26/T03 | 精确多 RHS 最小二乘的完整仿射解集、拟合值与残差 A*X-B；法方程正交和非唯一性通过，最小范数选择由 F28 交付 |
| cas/F26/T04 | 库/CLI/REPL/函数捕获与成员复用，所有权、接收额度、运行中取消、截止及失败回滚联合验收 |

技术契约在组件 `docs/orthogonal-matrices.md`。严格区分转置与共轭转置；复对称但非 Hermitian 矩阵不能进入 LDL/Cholesky。补全 QR 的投影仍只使用原列空间，不能把补充基当作有效秩。

## 验证

`.venv/bin/python -u scripts/validate.py --functional-only --with-all-references` 共 60 步 PASS，`source_unchanged=true`。

- 格式、默认/全特性 Clippy、文档链接、全部夹具和 Python 工具检查通过。
- debug/release 各 321 项 Rust 测试（含 doctest）及各 354 条真实 PTY 交互通过。
- 全部 14 组固定参考套件在两个构建均通过；新增正交参考每构建 269 次实际请求，使用固定 SymPy 1.14.0。
- 参考通过独立伪逆投影、已知合同构造的惯性、已知 Cholesky、精确逆/多 RHS，以及复数/无理数/秩亏算例验证，不要求不同算法产生同一组正交向量。
- 运行中取消测试覆盖 QR、LDL、Cholesky，失败后输入不变；矩阵/根次数/节点/存储/work 接收限额及截止覆盖通过。

开发期一次参考运行因期间新增测试导致源码哈希变化而拒绝出具收据；此后冻结源码完整重跑通过。早期残差样例曾把 A*X-B 写成相反符号，已修正测试期望并独立核对。两者不作为接受证据。

## 移交与下一步

cas/F26 COMPLETE / PASS。下一步完成 F27 谱/规范形及 F28 SVD 接入；后续矩阵函数、数值与稀疏任务仍按原验收边界推进。

性能主线可固定消费 `d611ace`；本次没有计时/加速采用结论。未推送、合并、发布或同步 Linear；其他组件、设备、并行及硬隔离仍单独验收。
