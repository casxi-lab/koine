# 2026-10-26：system/M20/T01 运行时时钟套件改写（导入链第二层）

- 日期/时区：2026-10-26（America/Los_Angeles）。
- Task / Milestone：`system/M20/T01`（工具 crate 与 QEMU 核心试点），依据 [ADR-0013](../../../../docs/decisions/0013-system-rust-test-tooling.md)；续 [第一步记录](2026-10-26-m20-t01-qemu-core.md)。
- 工作状态：IN PROGRESS（导入链第二层 `qemu_runtime` 的套件职责已由 Rust 承担；`qemu_userspace` 及更高层尚未改写）。
- 验证结果：QUALIFIED（宿主检查 PASS；Rust 与 Python 运行时套件在同一镜像上三次启动的收据在全部确定性字段一致；完整 Python 主机测试仍含 main 既有的一个错误）。
- 此次范围与完成条件：把 `tests/qemu_runtime.py` 的套件（就绪、回显、空闲时钟、输入负载、致命断点五个相位，含 `CASXI_STATS` 全部不变量与有界故障轨迹解析）改写为 `cargo xtask suite kernel/runtime-clock`，双跑一致；把旧设计文档 `docs/runtime-clock.md` 改写为功能文档 `system.kernel.runtime-clock`。
- 仓库/分支/精确提交：casxi-system `work/m20-t01-runtime-clock`，从 `main@b39936e` 派生，提交 `6fec8e7d767ffe5a7eb2989f7542591e0fbf12f1`，PR #10 按用户授权在检查通过后由代理合入 `main@ad86ea4`；casxi-build `docs/system-m20-t01-runtime-clock`。

## 代理决定（本批）

- 报告中 Python 的解释器身份块 `python`（version／executable／prefix／base_prefix）在 Rust 报告中由 `tool`（name／suite／executable）替代，其余键名、顺序与取值规则不变；双跑比对把这一替换作为唯一允许的结构差别，并写入功能文档的 Verification 节。
- 双向串口链路用两条读线程与一条写线程实现（std 通道与原子计数），不新增 unsafe，也不新增依赖；写线程按管道实际接受的字节数推进计数，每行收到时记录当时的输入进度，与 Python `PipeIO` 的非阻塞 selector 语义等价。
- `tests/qemu_runtime.py` 仍被 52 个 Python 模块导入，作为库保留（`pending`）；本层无可删除的纯测试模块，`tests/test_diagnostics_protocol.py` 依赖下一层 `qemu_foundations` 的 `trace`／`fields`，留待该层处理。
- `src/arch/aarch64/cpu.rs` 被三份清单绑定且属于架构支持，不列入本功能的 `modules`，只在 Implementation 节说明。

## 实际操作与证据

### 工具 crate（`casxi-tools`）

- 新模块 `serial`：`Link`（双向链路：行队列、`enqueue`／`poll`／`stop_writes`／`drain_failure`／`finish`／`wait_ready`、输入与输出日志、64 KiB 未终止行上限）；单元测试用 `cat` 子进程核对回显、输入进度与日志字节。
- `receipt` 新增有界故障轨迹解析 `DiagnosticCheck`（`CASXI_DIAG`／`CASXI_BT`／`CASXI_TRACE`／`CASXI_HALTED` 的全部规则与 Python 相同的错误文本）与 `hex_value`；`report::Value` 新增 `UInt(u64)` 及 `as_u64`／`as_array`。
- 新套件 `tools/src/suites/kernel/runtime_clock.rs`：`Stats` 严格解析、`Protocol`（回显校验、`?` 请求登记、二十余条快照不变量、`until`／`observe_for`）、`check_idle`／`check_load`／`check_exception`、`run_once` 与 `run`；选项 `--elf --clock icount|host --repeats --timeout --output-dir`，报告写入 `artifacts/qemu-runtime/<run>/summary.json`，每次启动另存 `boot-NN.log` 与 `boot-NN-input.bin`。
- 单元测试 16 项（原 12 项）、集成测试 `tools/tests/kernel/runtime_clock.rs` 5 项（ex3–ex5 与两项边界）、`platform` 4 项不变。

### 功能文档 `system.kernel.runtime-clock`

`docs/runtime-clock.md` 改写为 `docs/features/kernel/runtime-clock.md`（元数据、九节、ex1–ex5；ex1／ex2 由 `src/runtime/tests.rs` 中改名的两项固件单元测试承担，ex3–ex5 由工具集成测试承担）；`src/runtime/mod.rs` 加 `//! Feature:`；README（两处）、`docs/interrupts.md`、`docs/user-time.md` 与 `scripts/qemu.py` 的帮助文本改指新路径；`docs/conventions/testing.md` 的 `serial` 模块说明改为双向链路。entry 与 runtime 两份复核清单的 `src/runtime/mod.rs`、`src/runtime/tests.rs` 摘要刷新，runtime 清单中改名测试的锚点同步，supervisor 清单对 runtime 清单的摘要按“等于 HEAD 则刷新”规则刷新；`reviewed_sites` 与 unsafe 清单无涉及项。校验：entry／runtime／architecture `BINDINGS_VALID`；supervisor 与 serial-policy 仍为 main 既有漂移（architecture 等清单输入）。

### 双跑比对

同一镜像 `artifacts/casxi-qemu.elf`（SHA-256 `895b80ed…`）：

| 运行 | Rust `cargo xtask suite kernel/runtime-clock` | Python `tests/qemu_runtime.py` | 确定性字段差异 |
| --- | --- | --- | --- |
| 1 次启动（试运行） | `20261026T084437.750995Z-45976` PASS | — | — |
| 3 次启动（默认） | `20261026T084454.998004Z-46218` PASS，SHA-256 `1353d23d…` | `20261026T084502.429044Z-46275` PASS，SHA-256 `13e92e99…` | 0（`python`→`tool` 替换除外） |

比对工具 `work/scratch/parity_runtime.py`：确定性字段（命令、ELF 摘要、QEMU 版本、scope、clock_mode、相位常量、`coverage` 文本、异常记录的 vector／ESR／ELR、故障轨迹的寄存器／帧／停止、进程清理）逐项按值一致，键顺序一致；依赖宿主时间的 438 个叶值（快照数值、帧数、字节数、秒数、序列号、输入摘要）逐项类型一致。三次启动的帧数 Rust 249／255／232、Python 259／263／243，均各得 6 个快照。串口日志差别仅在依赖时间的 `CASXI_STATS` 数值与 QEMU 的父进程号。

### 迁移映射与索引

824 行：37 moved、1 rewritten、786 pending；`docs/features/README.md` 重生成（12 份功能文档）。

### 验证

- `cargo xtask check --skip-python` PASS：format、clippy-host、clippy-xtask、clippy-tools、test-host、test-tools、test-xtask、user-images、clippy-target、docs；提交后在干净工作树复跑，收据 `artifacts/validation/20261026T085343Z/summary.json`（`git.head=6fec8e7…`，`dirty=false`），SHA-256 `a63fd850e7d6e852dbe6a19f40ef74b1ff5a8e4d1951d4e8527d8b0178ab1e10`；提交前工作树上的首跑 `20261026T084849Z` 亦 PASS。
- 完整 Python 主机测试（`unittest discover`，与提交前的 Rust 检查并行运行于同一工作树）：3,211 项，726 s，FAILED (errors=1)，唯一错误仍为 main 既有的 `test_feature_gate.FeatureGateTests.test_all_actual_registered_body_grammars_are_admitted`（`feature_gate.Rejected: Ambiguous or changed proven signature: pub fn activate(`）；本批未改动任何 Python 测试模块。
- `cargo xtask docs check` PASS；`git diff --check` 通过；未运行 Pi 5、`--firmware`、`--clock host`；`formal_acceptance=false` 不变。

## 剩余范围与恢复

- T01 余项：按导入链继续 `qemu_userspace`（依赖 `qemu_foundations`、`qemu_irq`）、`qemu_ipc`、`qemu_waits`、`qemu_notifications`、`qemu_physical_kernel` 等共享核心，直至 `uart_service` 套件可在 Rust 下双跑；下一层应同时为 `kernel-foundations` 建功能文档，并把 `tests/test_diagnostics_protocol.py` 的 `trace`／`fields` 部分改写后删除。
- `tests/qemu_runtime.py` 等共享 Python 库在导入链全部改写后统一删除并记 `rewritten`。
- 回退：本批为一个提交；回退后 `docs/features/kernel/runtime-clock.md` 恢复为 `docs/runtime-clock.md`，复核清单摘要随之恢复。
