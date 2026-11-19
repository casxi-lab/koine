# 2026-10-26：system/M20/T02 channel 分析改写与精确统计（T02 第十二批）

- 日期/时区：2026-10-26（America/Los_Angeles）。
- Task / Milestone：`system/M20/T02`（套件与主机测试替换），依据 [ADR-0013](../../../../docs/decisions/0013-system-rust-test-tooling.md)；续 [T02 第十一批](2026-10-26-m20-t02-kernel-serial.md)。
- 工作状态：IN PROGRESS（`channel_baseline`／`channel_experiment` 两个分析及其宿主测试的职责已由 Rust 承担；至此全部 QEMU 运行器、协议检查器与分析都有 Rust 对应物，余下 `tests/test_*.py` 主机测试与删除批次）。
- 验证结果：QUALIFIED（宿主检查 PASS；基线分析在两份真实 channel 报告上、实验分析在两组合成八次冷启动捕获的 AA／AB 两相上输出与 Python 逐字节一致；完整 Python 主机测试 3,211 项仅含 main 既有的一个 `test_feature_gate` 错误）。
- 此次范围与完成条件：`services/channel-baseline`（`--summary PATH --output PATH`）与 `services/channel-experiment`（`--phase AA|AB`、八个 `--capture PATH`、`--baseline PATH`、`--output PATH`）两个分析套件，`tools/src/stats.rs` 精确统计（大整数上的精确均值、样本标准差与 Python `statistics` 的 round-to-odd 开方构造），报告写出的浮点改为 Python `repr` 形式，`Value::get_mut`，`system.services.channel-lifecycle` 的 ex4／ex5 与宿主测试。
- 仓库/分支/精确提交：casxi-system `work/m20-t02-channel-analyses`，从 `main@edddfb8` 派生，提交 `5c69836`，PR #28 按用户授权在检查通过后由代理合入 `main@c34a997`；casxi-build `docs/system-m20-t02-channel-analyses`。

## 代理决定（本批）

- 统计精确性：Python `statistics.mean`／`stdev` 在精确有理数上计算并只舍入一次，普通 f64 运算不能保证逐位一致；因此实现了 `Natural` 大整数（64 位肢体：加、减、乘、小数除、位移、整数开方、正确舍入到 f64）与按二进制分母对齐的精确求和／平方和，开方沿用 CPython `_float_sqrt_of_frac` 的 109 位 round-to-odd 构造；单元测试把八组参考向量钉在 venv Python（3.14.8）返回的位模式上。
- 报告浮点格式：原 `write_float` 用 Rust `Debug`，负指数与大指数（`1e-8`、`1e16`）与 Python `repr`（`1e-08`、`1e+16`）不同，使两侧 JSON 文本不一致；改为按 Python 规则（十进制指数在 −4..16 之间用定点并保留 `.0`，否则用两位以上带符号指数）输出，并以 15 组样例做单元测试。既有套件报告只在此类数值的文本上变化，解析后的值不变。
- `channel_experiment.py` 没有命令行入口（只被宿主测试使用）；Rust 版提供上述 CLI，双跑证据来自宿主测试夹具及其抖动变体生成的两组八次捕获：Python 以库函数计算、Rust 以 CLI 计算，AA 与 AB 两相的 JSON 逐字节一致。
- 本批无源码标注、无文档移动：复核清单、unsafe 清单与迁移映射均不变；Python 分析与其宿主测试在功能文档中继续并列，待删除批次移除。

## 实际操作与证据

### 工具 crate（`casxi-tools`）

- 套件 `tools/src/suites/services/channel_baseline.rs`、`channel_experiment.rs`，模块 `tools/src/stats.rs`，`tools/src/report.rs` 的 `python_repr`／`get_mut`；`tools/tests/services/channel.rs` 新增 ex4／ex5。
- `cargo clippy -p casxi-tools --all-targets -D warnings` 无告警；`cargo test -p casxi-tools`：单元 33（新增 3）、`kernel` 105、`services` 46（新增 2）、`platform` 9、`runtime` 10 全部通过。

### 功能文档

`docs/features/services/channel-lifecycle.md`（`suites` 增两份、ex4／ex5、Interface 命令、Implementation 与 Verification 改写）；`cargo xtask docs check` PASS（43 份功能文档）。

### 双跑比对

| 分析 | 输入 | Rust 输出 | Python 输出 | 结果 |
| --- | --- | --- | --- | --- |
| `channel-baseline` | `artifacts/qemu-channel/20261026T114808.756118Z-virt/summary.json`（第一批 Rust copy-first 三次启动） | `work/scratch/l10-parity/…-rust.json` | `work/scratch/l10-parity/…-py.json` | 解析比对确定性差异 0；JSON 文本逐字节一致 |
| `channel-baseline` | `artifacts/qemu-channel/20261026T114841.555227Z-virt/summary.json`（第一批 Python copy-first 三次启动） | 同上 | 同上 | 解析比对确定性差异 0；JSON 文本逐字节一致 |
| `channel-experiment` AA／AB | 宿主测试夹具生成的八次冷启动捕获（`plain`） | `plain-aa-rust.json`／`plain-ab-rust.json` | Python 库函数 `summarize` 的 `json.dump` | 两相解析比对确定性差异 0；文本逐字节一致（Python 侧转储未写末尾换行） |
| `channel-experiment` AA／AB | 夹具加按启动与周期抖动的共享用例（`noisy`，总耗时样本标准差 4.978525312350464） | `noisy-aa-rust.json`／`noisy-ab-rust.json` | 同上 | 两相解析比对确定性差异 0；文本逐字节一致（同上） |

比对脚本 `parity.py analysis` 不设形状字段：两个分析的全部输出（含 `samples` 的原始测量副本、`boot_means`、`cases`、`variation`、`relative_detection_floor`、`comparisons`、`input` 路径与摘要）都逐值比对。基线分析在修正浮点格式前已逐值一致，仅 `coefficient_of_variation` 的 `8.392747792833824e-8` 与 Python 的 `e-08` 文本不同；修正后逐字节一致。双跑产物保存在 casxi-system 的 `work/scratch/l10-parity/`（不入库）。

### 验证

- `cargo xtask check --skip-python` PASS（收据 `artifacts/validation/20261026T203810Z/summary.json`，`sha256 f9008b57…`，`head=5c69836`，`dirty=false`；十步全部 0），通过 heavy.sh（slot 1）运行；短检查与双跑直接运行。
- 完整 Python 主机测试（`unittest discover`）：3,211 项，493 s（与宿主检查并行运行），仅 main 既有的 `test_feature_gate.FeatureGateTests.test_all_actual_registered_body_grammars_are_admitted` 一个错误（与第一至第十一批相同）。
- `cargo xtask docs check` PASS；`git diff --check` 通过；未运行 Pi 5、`--firmware`；`formal_acceptance=false` 不变。

## 剩余范围与恢复

- T02 余项：`tests/test_*.py` 主机测试的归类与移植（测试 Python 运行器自身的随删除批次一并移除；测试仓库不变量的移植为 Rust 宿主测试或 xtask 检查），随后的删除批次移除已有 Rust 对应物的 Python 运行器、协议模块、分析与测试并记 `rewritten`。
- 回退：本批为一个提交；无镜像或清单变化。
