# CAS 线性代数环境与 v0.4 主机功能验收

- 日期：2026-10-09（America/Los_Angeles）。
- 范围：cas/M13/T00–T02，以及 cas/M11–M12 与全部旧功能回归；工作状态 COMPLETE，验证结果 PASS。
- 实现仓库：`casxi-cas`；独立功能分支 `feat/exact-matrices`。
- 起点：`9ea8c8bf347496acbc9e6f6b2347d95e67faca88`；最终功能提交：`69d7146f3ff13dcd568feda11979b270a65dc851`。
- Checkout：`/Users/erthoaers/Documents/Calculator/casxi-cas/artifacts/worktrees/exact-matrices`。
- 包版本：0.4.0；仅本地主机功能交付，`publish=false`，没有推送/发布或设备验收。

## 实际交付

| Task | 成果与验证 |
| --- | --- |
| cas/M13/T00 | `Value::Matrix`、`Value::LinearSolution`，显式矩阵操作和借用值/名字/字面量输入；形状、类型、所有权、全部三类解集、快照与版本、接收方重验及总额度通过 |
| cas/M13/T01 | REPL 矩阵定义/复制/查询/清除、矩阵元素引用标量、加减乘/数乘/转置、消元/秩/行列式/逆/核/求解；错误恢复和旧标量/方程语法通过；两个构建的真实主机 PTY 通过 |
| cas/M13/T02 | v0.4 包版本、全新旧数学/资源/CLI 回归和独立答案通过；源码、固定语料、验证与二进制哈希绑定，完成供性能主线使用的功能移交 |

矩阵和线性解集保留拥有式数据；单个绑定名可复制完整类型，不隐式变成标量。`linsolve` 返回唯一、空或仿射解，Rust 访问器提供特解、零空间基和自由列。输入中所有矩阵元素先验证结构，再按同一个环境快照解析标量绑定；名字仍只解析一次。赋值完全通过计算、单值/环境总额度和最终取消检查后才提交。维度元数据、系数、解集两部分及自由列都计入存储额度；空解集也重验未知量数量。

失败、过期版本、所有选定不足 work 额度、已发取消/已到截止和运行中取消均保留旧绑定与版本。旧输出在重赋值或清空环境后仍可使用。为特解元素复制补充了前置 work 检查；接受提交以本节最终 SHA 为准，不将前一提交的 work 数混作同一基线。

## 完整验证收据

在功能 checkout 执行：

```sh
python3 scripts/validate.py --functional-only
```

- 20 步全部 PASS：全部固定夹具检查、34 项 Python 测试、Rustfmt、Clippy 普通/全部 feature 目标、debug/release 各 140 项 Rust 测试、两个构建的真实 PTY 检查。
- 矩阵 256 组 Fraction 独立答案、线性系统 76 组子式/排列行列式/余子式/Cramer 独立答案和全部旧数学夹具通过。
- PTY 每个构建验证 22 条连续命令，另检查退出：矩阵赋值/乘法/逆、标量元素、唯一/参数/无解、复制和旧值保持、零维、错误后恢复、标量与旧方程、清除和最终错误状态码。stdin 实际为 POSIX 伪终端，提示符来自终端分支；管道测试另验 stdout/stderr 分离。
- PTY 脚本调试时修正了旧方程显示格式的预期，以及 macOS 最后一个 slave 关闭前须先读完输出的时序；初次调试记录保留于 `artifacts/matrix-pty-debug-initial-expectation.*`、`artifacts/matrix-pty-debug-initial-drain.*`。这些不是最终验收收据，未将其写成通过。
- 环境：arm64 macOS 26.5.2，Rust/Cargo 1.99.0，LLVM 23.1.1，`aarch64-apple-darwin`。
- 完整原始目录：`artifacts/validation/20261009T234803.429964Z/`。
- `summary.json` SHA-256：`33baf6f72f23a27c3280dcbd180ef4139321ac3d8f36092719ffd97fd83639d0`。
- 128 文件源码清单 SHA-256：`481a0f30f40abaec53398c09d95edf12ed8bf06d2f33b221da5c796b71cea238`；`source_unchanged=true`。
- 验证实际运行于提交前 dirty 功能树；提交后逐文件比对 `git show 69d7146:<path>`，128/128 与验证清单相同。不是提交后重新执行整套测试。
- 本地文档链接、暂存/未暂存空白及 Conventional Commit 钩子通过。

| 构建 | PTY 收据 SHA-256 | 二进制 SHA-256 |
| --- | --- | --- |
| debug | `dc5916437d8b7cc1931ce7eaeae4c7876ef5239d2163d6d3dd218af73c3af905` | `b7a425fcba5ec42bf3da04177d1a951e27f41fa1a981f921854c546f2ddfbbe9` |
| release | `4c3106a0f3c37a72f248ff2a13b6213bcde8cbbbd1248336105d8e975c2395eb` | `072cb427b138b41b604a51c3ce981155b68e5960cc0389e09d2902265913b394` |

每份 `matrix-pty-<profile>.json` 和 `.log` 已复制进上述验证目录，完整收据再次绑定其 SHA。本次未运行吞吐/延迟/分配计时，不从测试耗时推导性能结论。

## 移交性能主线

固定起点使用 `69d7146f3ff13dcd568feda11979b270a65dc851`，不依赖功能分支继续移动后的 HEAD。技术语义以该提交的 `docs/matrices.md`、`docs/environment.md`、`docs/semantics.md` 和 `docs/validation.md` 为准。

| 材料 | 固定身份/用途 |
| --- | --- |
| `fixtures/matrices.tsv` | 256 组基础运算；SHA-256 `9699b3cfb98d68ad6ed803621c44aa479ca9991613ebd359e956b82e5982c692` |
| `fixtures/linear.tsv` | 76 个系统；SHA-256 `e7b2c8a853cc7fe9e1f57cd50697ddf10335a34dd8a4516ef339bbdc49f4d061` |
| `scripts/generate_matrix_cases.py` | 独立 Fraction 生成器，`--check` 校验固定答案 |
| `scripts/generate_linear_cases.py` | 非消元 oracle，`--check` 校验子式/Cramer 答案 |
| `tests/matrices.rs`、`tests/linear.rs`、`tests/matrix_environment.rs`、`tests/matrix_cli.rs` | 数学结果、资源/取消/回滚、类型与 CLI 语义 |
| `scripts/verify_matrix_pty.py` | `--binary target/<profile>/casxi-cas` 复现真实主机终端会话 |

消费方须另行设计具有规模/系数/秩/稀疏度分层的性能负载，为同一功能提交先建基线，再比较优化；这 332 个正确性案例不自动成为完整性能分布。未来矩阵画像/优化使用 [CAS 计划](../../../plans/archive/cas.md) 的下一个未占用编号，与当期 cas/M10 的代数候选验收分开。没有向其他对话发消息、移动 checkout 或合入其性能候选；根 checkout 继续留在原工作线上。

## 尚未交付的范围

有理数系数、单个右端列与主机环境是本次范围。符号/一般代数数矩阵、特征值、多右端求解、非线性方程组、磁盘持久化、嵌套矩阵命令、GUI/EL0/IPC/设备、硬内存或硬截止均未交付。REPL 对线性解集提供查询与整体复制，组件提取使用 Rust 访问器。没有新增 SymPy 矩阵对照或性能采用结论。

前置证据见 [矩阵基础](2026-10-09-exact-matrices.md) 和 [精确消元](2026-10-09-exact-linear-systems.md)；当前状态统一维护于 [CAS 项目页](../../archive/cas.md)。
