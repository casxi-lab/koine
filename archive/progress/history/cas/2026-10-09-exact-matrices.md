# CAS 精确矩阵基础与功能主线验收

- 日期：2026-10-09（America/Los_Angeles）。
- 范围：cas/M11/T00–T03；普通 Rust 主机库与一次性 CLI。
- 工作状态：COMPLETE；验证结果：PASS。
- 实现仓库：`casxi-cas`，独立分支 `feat/exact-matrices`。
- 起点：`8eb5d979edc8da4886c938b31cebe5bc9f5201b9`；交付：`da0d16efdf7701335fdbfacd578d1c02772c3b32`。
- Checkout：`/Users/erthoaers/Documents/Calculator/casxi-cas/artifacts/worktrees/exact-matrices`；没有切换根 checkout 或合入性能候选。
- 功能版本：包版本暂为 0.3.0；v0.4 需 cas/M12、cas/M13 完成，本次不表示整个版本交付。

## 主线与编号

功能与性能同属 `cas` Project，各自使用独立实现 checkout、验收与证据。历史编号和失败结论保留；新编号统一在 [CAS 计划](../../../plans/archive/cas.md) 登记。编号大小不构成串行依赖：功能 cas/M11 依赖已验收的 cas/M08，不依赖性能 cas/M10 的优化采用。后续功能为 cas/M12 消元/线性系统和 cas/M13 环境/交互与版本验收；新一轮性能成果另建有限范围的 Milestone。

## 交付范围

| Task | 实际成果 |
| --- | --- |
| cas/M11/T00 | 私有矩形行主序存储，任意精度有理数规范化、受检长度与维度；保留 `0 x n`、`m x 0`，公开输入不能构造非法内部值 |
| cas/M11/T01 | 加减、矩阵乘法、数乘、转置、零矩阵与单位矩阵；输入借用/输出拥有，接收限制重验，失败不修改输入 |
| cas/M11/T02 | `[[...], [...]]` 与 `zeros(rows, columns)`，闭合标量表达式元素、整体输入字节位置与确定输出；`matrix`、`mat-add`、`mat-sub`、`mat-mul`、`mat-scale`、`transpose` |
| cas/M11/T03 | Python Fraction 独立固定语料、矩阵/CLI/资源检查与全部旧功能回归；新增仅运行正确性检查的验证模式 |

实现与技术语义位于交付提交的 `src/matrix.rs`、`src/matrix/text.rs`、`docs/matrices.md`。默认每维上限 256、每矩阵 65,536 个元素；共享原有工作量、数值增长、输入/节点/输出估计与协作停止限制。空维度也受维度限制；调用方提高限制后，巨大空形状的转置和空结果乘法不会遍历无元素的维度。

## 复现与证据

在该实现 checkout 执行：

```sh
python3 scripts/validate.py --functional-only
```

- 完整入口 17 步 PASS：全部固定夹具生成检查、34 项 Python 测试、格式、Clippy 的普通/全部 feature 目标，以及 debug/release 各 123 项 Rust 测试。
- 矩阵新增 256 组独立 Fraction 答案：14 种形状、三档系数生成参数、六种操作及四个固定特殊例。它们是正确性算例，不作为性能分布或问题多样性的普遍证明。
- 单独覆盖：负分母/未约分/零分母、非交换乘法、空内维求和、维度与分配尺寸溢出、不齐行和 UTF-8 错误位置、原始值与接收方更严额度、输出形状/字节额度、中间增长不能由最终抵消掩盖、八条构造/运算路径的全部不足 work 额度、已发取消与已到截止及输入不变。
- 六个一次性命令及使用/数学错误的 stdout/stderr 和退出码通过。旧功能全部回归，旧标量解析树与数学算法不变。
- `--functional-only` 不执行基准计时；收据明确标记模式。分配画像、延迟尾部、相对加速与优化采用仍由性能主线验收。
- 环境：arm64 macOS 26.5.2，Rust/Cargo 1.99.0，`aarch64-apple-darwin`。
- 原始产物（相对该 checkout）：`artifacts/validation/20261009T232605.934851Z/`。
- 收据 `summary.json` SHA-256：`bbb2f9ef3cd5505e4e48a093385a06be0be03dcd17572c2723f5a81dd45bdc7e`。
- 119 文件源码清单 SHA-256：`273f870e920d1199a48c524b5fbc743d16c8e94591724d946b8acc7dbcf5d7a2`；`source_unchanged=true`。
- 验证开始于起点提交的 dirty 功能树；提交后逐文件与 `git show da0d16e:<path>` 比较，119/119 相同。没有把提交前验证写成提交后的重新运行。
- 本地文档链接、未暂存/暂存空白检查通过；本地 Conventional Commit 钩子正常执行。

## 未覆盖与接续

矩阵尚无环境绑定和 REPL；行最简形、秩、行列式、逆、零空间与线性系统按后续功能里程碑推进。符号/一般代数数系数、特征值、并行算法、设备集成与硬内存/时间隔离均未交付。本次没有新性能画像、参考 CAS/SymPy 矩阵验收、推送、发布、Linear 同步或 Pi 5 验收。

接续以实现提交、`docs/matrices.md`、`fixtures/matrices.tsv`、生成脚本和上述验证入口为功能移交材料；性能主线消费时需为该功能提交独立建基线。当前工作状态与下一步仅维护于 [CAS 项目页](../../archive/cas.md)。
