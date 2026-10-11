# 2026-10-10 精确谱与规范形验收

本记录验收 0.3.0 的 cas/F27；cas/F28–F31 继续推进，尚未完成。开发包 `0.3.0-dev.1`，0.2.0 截止 `1fb3165` 不变。

## 固定身份

- `casxi-cas/exact-matrices` / `feat/algebra-advancement`。
- 实现提交 `aa4a536a981af16da15441136527743e626fc425`；前置 F26 为 `d611ace`。
- 收据 `artifacts/validation/20261010T123639.599781Z/summary.json`。
- 收据 SHA-256：`239a8311e67de3d806c39f9fa9f4a8216d39a0a70f9cdf81557617e205a4cfc7`。
- 源码清单 SHA-256：`1afbc69bac21c0152656c5e4ac7580cf2b8457dd0732b865b7bdd0876ee4b291`。
- 294 文件的暂存集合与每个 Git blob 均在提交前逐项匹配收据。

## 接受范围

| 任务 | 成果与边界 |
| --- | --- |
| cas/F27/T00 | Q 方阵特征/最小多项式、矩阵多项式求值；空矩阵均为 1，Cayley-Hamilton 与独立 Smith 不变量验证最小性 |
| cas/F27/T01 | 完整复代数特征值、代数/几何重数、左右特征空间；代数系数消元产生候选后按原矩阵过滤，重数来自原特征多项式 |
| cas/F27/T02 | Jordan 链/块、可对角化判断与变换；Q 有理规范形及有序不变因子，精确核验可逆变换与 AP=PJ/PC |
| cas/F27/T03 | 整体 Hermitian 检查、升序实特征值、正交/酉基及重复根谱投影；重组、正交、秩与投影完备性 |
| cas/F27/T04 | 库/CLI/REPL/类型成员与闭包所有权；接收增长额度、运行中取消、截止及赋值回滚 |

技术契约在组件 `docs/spectral-matrices.md`。一般参数谱仍不在范围内；资源不足不返回假完整谱。不可对角化在 diagonalize 接口明确报错，Jordan 接口仍给出有效块结构。

## 验证

`.venv/bin/python -u scripts/validate.py --functional-only --with-spectral-reference --with-orthogonal-reference --with-matrix-tools-reference` 共 38 步 PASS，`source_unchanged=true`。

- 格式、默认/全特性 Clippy、文档链接、全部夹具与 Python 工具检查通过。
- debug/release 各 329 项 Rust 测试（含 doctest）和各 366 条真实 PTY 交互通过。
- 三组相关参考均在两个构建通过；新谱参考各 183 次请求，以 SymPy 1.14.0 的 tI-A Smith 形及独立已知相似变换构造比较。
- 包含三次不可约伴随矩阵、实/复共轭谱、缺陷与重复块、非有理 Hermitian 系数和完整投影；不要求参考返回相同特征向量。
- 完整旧能力 Rust/PTY 回归已执行；本轮未重跑其他十一组参考，其最近全量接受收据是 F26 的 60 步记录，不能将其转记为本提交的全参考重跑。

开发期 PTY 期望错误消息曾省略完整复代数域后缀；修正期望后正式整轮通过，没有修改错误语义。

## 下一步

cas/F27 COMPLETE / PASS。F28 SVD/伪逆与最小范数解接入中，后续矩阵函数、数值和稀疏能力继续逐组验证。性能主线可固定消费 `aa4a536`；本次无计时或性能采用结论，未推送、合并、发布或同步 Linear。
