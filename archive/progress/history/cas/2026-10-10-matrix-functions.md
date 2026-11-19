# 2026-10-10 矩阵函数与常系数系统验收

本记录验收 0.3.0 的 cas/F29。开发包 `0.3.0-dev.1`；0.2.0 截止 `1fb3165` 不变。

## 固定身份

- `casxi-cas/exact-matrices` / `feat/algebra-advancement`。
- 实现提交 `561698cc6c7e7a0e3f1fbabc16d7e0d22ab91d32`；前置 F28 为 `03f3342`。
- 收据 `artifacts/validation/20261010T131109.393191Z/summary.json`。
- 收据 SHA-256：`057ebbc0bd80674ef9793bd5748a55b9668b6b9640ae624d537f75339eecda2b`。
- 源码清单 SHA-256：`f1d0365f902cad904187f22a2500a8c87542937bc37672e9b8bebfe9db6e55c7`。
- 305 文件的暂存集合与每个 blob 在提交前逐项匹配收据。

## 接受范围

| 任务 | 成果与边界 |
| --- | --- |
| cas/F29/T00 | 多项式/有理矩阵函数、原有理分母极点、Jordan exp/sin/cos 的导数项；精确代数系数和显式有界展开 |
| cas/F29/T01 | 主值 sqrt/log 的声明谱域；log 排除零和负实轴，sqrt 排除负实轴和缺陷零块，允许半单零；分支检查先于结果 |
| cas/F29/T02 | exp(tA) 基解、非零初值点、多 RHS 常系数受迫系统；实际求导残差和初值验证，缺失原函数保留 owned quadrature 和 unknown |
| cas/F29/T03 | 对角/幂零/Jordan/旋转/复代数、保原域/空形状、成员连续调用、词法捕获、接收增长额度、运行中取消与回滚 |

技术契约见组件 `docs/matrix-functions.md`。受迫积分仍受现有标量积分方法族限制；初值点必须属于原强迫域，解的适用区间取包含该点的原域连通分支。未求值或未证实的结果不冒充已验证通解。

## 验证

`.venv/bin/python -u scripts/validate.py --functional-only --with-matrix-functions-reference --with-function-reference --with-ode-reference` 共 38 步 PASS，`source_unchanged=true`。

- 格式、默认/全特性 Clippy、文档/夹具/Python 检查全部通过。
- debug/release 各 345 Rust 测试（含 doctest），各 390 条真实 PTY。
- 三组相关参考均在两个构建通过；新增矩阵函数参考各 174 请求，以 SymPy 1.14.0 的矩阵函数和独立反构造受迫系统验证。
- 本提交未重跑其他旧参考组，最近全量参考收据仍为 F26；不转记为本提交全参考重跑。

开发期参考适配器增加了根选择证书的独立 SymPy 区间选根解析；正式收据采用固定后的适配器。验证入口曾将 function 选项误写为复数，参数解析即退出，纠正为受支持选项后完整运行。

cas/F29 COMPLETE / PASS。F30 数值矩阵已接入待正式验收，F31 稀疏能力继续开发。性能主线可固定消费 `561698c`；本次未推送、合并、发布或同步 Linear，无速度采用结论。
