# 2026-10-26：system/M20/T02 Python 删除批次一（T02 第十三批）

- 日期/时区：2026-10-26（America/Los_Angeles）。
- Task / Milestone：`system/M20/T02`（套件与主机测试替换），依据 [ADR-0013](../../../../docs/decisions/0013-system-rust-test-tooling.md)；续 [T02 第十二批](2026-10-26-m20-t02-channel-analyses.md)。
- 工作状态：IN PROGRESS（已删除 36 个有 Rust 对应物且不再被保留模块导入的 Python 运行器／协议模块／分析与 24 个对应测试文件，迁移映射记 `rewritten`；核心 QEMU 运行器库与其测试因 Pi 5 运行器（T04）和审计脚本（T03）仍导入而保留，待 T04 后删除）。
- 验证结果：QUALIFIED（宿主检查 PASS；受影响的 10 份复核清单重指向 Rust 对应物后全部 `BINDINGS_VALID`（serial-policy／supervisor 两份 main 既有 FAIL 不变）；完整 Python 主机测试 3,100 项（删除前 3,211）仅含 main 既有的一个 `test_feature_gate` 错误）。
- 此次范围与完成条件：删除清单见下；`docs/features` 四份文档的 `tests`／`suites` 列表移除 Python 项，`docs/testing.md`／`pi5-kernel.md`／`private-memory.md`／`virtio-block.md` 及三份功能文档中的 Python 命令改为 `cargo xtask suite` 形式；补齐两处缺失的 Rust 对应测试（`parallel_ipc_protocol` → `system.kernel.parallel-dispatch` ex7，`media_workspace` → `tools/src/media.rs` 单元测试）；`kernel/parallel` 报告的 `validators` 改绑 Rust 源；复核清单 83 条 `test_refs`／`source_refs` 与 3 条 `selected_support_modules` 重指向。
- 仓库/分支/精确提交：casxi-system `work/m20-t02-python-deletion`，从 `main@c34a997` 派生，提交 `c8ace39`，PR #29 按用户授权在检查通过后由代理合入 `main@5798114`；casxi-build `docs/system-m20-t02-python-deletion`。

## 代理决定（本批）

- 删除边界按导入闭包计算：以 Pi 5 运行器（`pi5_*`、`rp1_*_protocol`、`test_pi5_*`、`test_rp1_*`）、审计脚本（`*_audit.py`、`engine_configuration.py`、`test_runtime_audit_closure.py`）及测试 `scripts/` 的 T03 宿主测试为保留集，取其传递导入闭包；闭包外且有 Rust 对应物的文件才删除。因此 `qemu_smoke`／`qemu_userspace`／`qemu_runtime`／`qemu_ipc` 等核心库与周期套件运行器及其测试虽已有 Rust 对应物，仍保留到 T04。
- 测试文件只随其被测模块一起删除：被保留模块（如 `qemu_boot_entry`）的 Python 测试继续保留，使保留的 Python 在过渡期仍有测试覆盖。
- 复核清单：`concurrency_review.py` 要求每条引用的路径在 `inputs` 中且锚点在文件内唯一出现，故把指向已删文件的引用改为 Rust 对应物（协议 `validate` → `parallel_protocols.rs` 的 `pub mod X {` 行；运行器 `run`／`main` → `run_case`／`run`；Python 测试函数 → 对应 `fn exN_` 或在 `parallel_threads.rs` 的 ex3–ex5 内新加的 17 条子用例注释行作为唯一锚点），`inputs` 以新文件摘要替换旧文件；映射后同一 review 内重复的引用去重。`test_native_serial_delivers_the_entire_binary_packet` 的 PTY 宿主测试没有 Rust 对应物，其引用改指 `recovery.rs` 的 `send_packet`，`covers` 文本相应改写并声明由恢复仿真而非宿主 PTY 覆盖。所有改动在记录与 PR 中披露。
- `kernel/parallel` 的 `VALIDATORS`（报告 `validators` 字段绑定的校验器源文件）原列 Python 文件，改为 Rust 套件与协议源加仍保留的四个 Python SMP／启动运行器；`kernel/smp`／`smp-probe` 只绑定保留文件，不变。
- 迁移映射：已删文件的行记 `rewritten` 并指向 Rust 对应物；此前记为 `moved` 到 `tests/host|simulation/services/*.py` 的九行改为指向 Rust 文件的 `rewritten`。

## 实际操作与证据

### 删除清单

| 已删除 | Rust 对应物 |
| --- | --- |
| `tests/check_gic_authority.py` | `tools/src/suites/kernel/gic_authority.rs` |
| `tests/media_workspace.py` | `tools/src/media.rs` |
| `tests/parallel_budget_protocol.py` | `tools/src/suites/kernel/parallel_protocols.rs` |
| `tests/parallel_ipc_protocol.py` | `tools/src/suites/kernel/parallel_protocols.rs` |
| `tests/parallel_loan_protocol.py` | `tools/src/suites/kernel/parallel_protocols.rs` |
| `tests/parallel_loan_stop_protocol.py` | `tools/src/suites/kernel/parallel_protocols.rs` |
| `tests/parallel_reclaim_protocol.py` | `tools/src/suites/kernel/parallel_protocols.rs` |
| `tests/parallel_reuse_protocol.py` | `tools/src/suites/kernel/parallel_protocols.rs` |
| `tests/parallel_saturation_protocol.py` | `tools/src/suites/kernel/parallel_protocols.rs` |
| `tests/parallel_thread_cancel_protocol.py` | `tools/src/suites/kernel/parallel_protocols.rs` |
| `tests/parallel_thread_fault_protocol.py` | `tools/src/suites/kernel/parallel_protocols.rs` |
| `tests/parallel_threads_protocol.py` | `tools/src/suites/kernel/parallel_protocols.rs` |
| `tests/qemu_cpp_std.py` | `tools/src/suites/runtime/cpp_std.rs` |
| `tests/qemu_crt.py` | `tools/src/suites/runtime/crt.rs` |
| `tests/qemu_full_ram.py` | `tools/src/suites/kernel/full_ram.rs` |
| `tests/qemu_kernel_serial.py` | `tools/src/suites/platform/kernel_serial.rs` |
| `tests/qemu_parallel.py` | `tools/src/suites/kernel/parallel.rs` |
| `tests/qemu_rp1_availability.py` | `tools/src/suites/services/rp1_service.rs` |
| `tests/qemu_rust_std.py` | `tools/src/suites/runtime/rust_std.rs` |
| `tests/qemu_script_timing.py` | `tools/src/suites/kernel/script_timing.rs` |
| `tests/qemu_sdio_availability.py` | `tools/src/suites/services/sdio_service.rs` |
| `tests/qemu_stdio.py` | `tools/src/suites/runtime/stdio.rs` |
| `tests/qemu_threads.py` | `tools/src/suites/kernel/threads.rs` |
| `tests/recovery_request.py` | `tools/src/suites/services/recovery.rs` |
| `tests/recovery_workload.py` | `tools/src/suites/services/recovery.rs` |
| `tests/sdio_service_protocol.py` | `tools/src/suites/services/sdio_service.rs` |
| `tests/sdio_service_workload.py` | `tools/src/suites/services/sdio_service.rs` |
| `tests/simulation/services/channel_baseline.py` | `tools/src/suites/services/channel_baseline.rs` |
| `tests/simulation/services/channel_experiment.py` | `tools/src/suites/services/channel_experiment.rs` |
| `tests/simulation/services/persistent.py` | `tools/src/suites/services/persistent.rs` |
| `tests/simulation/services/recovery.py` | `tools/src/suites/services/recovery.rs` |
| `tests/simulation/services/storage_availability.py` | `tools/src/suites/services/storage_availability.rs` |
| `tests/storage_availability_workload.py` | `tools/src/suites/services/storage_availability.rs` |
| `tests/storage_protocol.py` | `tools/src/suites/services/storage_protocol.rs` |
| `tests/storage_request.py` | `tools/src/suites/services/storage_protocol.rs` |
| `tests/virtual_media.py` | `tools/src/media.rs` |
| `tests/host/services/test_channel_baseline.py` | `tools/tests/services/channel.rs` |
| `tests/host/services/test_channel_experiment.py` | `tools/tests/services/channel.rs` |
| `tests/host/services/test_service_recovery.py` | `tools/tests/services/recovery.rs` |
| `tests/host/services/test_storage_service.py` | `tools/tests/services/storage_protocol.rs` |
| `tests/test_cpp_std_protocol.py` | `tools/tests/runtime/cpp_std.rs` |
| `tests/test_crt_protocol.py` | `tools/tests/runtime/crt.rs` |
| `tests/test_media_workspace.py` | `tools/src/media.rs` |
| `tests/test_parallel_budget_protocol.py` | `tools/tests/kernel/parallel_reservations.rs` |
| `tests/test_parallel_ipc_protocol.py` | `tools/tests/kernel/parallel.rs` |
| `tests/test_parallel_loan_protocol.py` | `tools/tests/kernel/parallel_lending.rs` |
| `tests/test_parallel_loan_stop_protocol.py` | `tools/tests/kernel/parallel_lending.rs` |
| `tests/test_parallel_protocol.py` | `tools/tests/kernel/parallel.rs` |
| `tests/test_parallel_reclaim_protocol.py` | `tools/tests/kernel/parallel_retirement.rs` |
| `tests/test_parallel_reuse_protocol.py` | `tools/tests/kernel/parallel_retirement.rs` |
| `tests/test_parallel_saturation_protocol.py` | `tools/tests/kernel/parallel_reservations.rs` |
| `tests/test_parallel_thread_cancel_protocol.py` | `tools/tests/kernel/parallel_threads.rs` |
| `tests/test_parallel_thread_fault_protocol.py` | `tools/tests/kernel/parallel_threads.rs` |
| `tests/test_parallel_threads_protocol.py` | `tools/tests/kernel/parallel_threads.rs` |
| `tests/test_rust_std_protocol.py` | `tools/tests/runtime/rust_std.rs` |
| `tests/test_sdio_service_protocol.py` | `tools/tests/services/sdio_service.rs` |
| `tests/test_sdio_service_workload.py` | `tools/tests/services/sdio_service.rs` |
| `tests/test_stdio_protocol.py` | `tools/tests/runtime/stdio.rs` |
| `tests/test_thread_api_protocol.py` | `tools/tests/kernel/threads.rs` |
| `tests/test_threads_protocol.py` | `tools/tests/kernel/threads.rs` |

共 60 个文件（36 个模块、24 个测试）；`tests/host/services/__init__.py` 与 `tests/simulation/services/__init__.py` 因其余模块仍在而保留。

### 工具 crate 与文档

- `tools/tests/kernel/parallel.rs` 新增 ex7（移植 `test_parallel_ipc_protocol.py`），`tools/src/media.rs` 新增 workspace 单元测试（移植 `test_media_workspace.py`），`tools/tests/kernel/parallel_threads.rs` 新增 17 条子用例注释（锚点）；`cargo clippy -p casxi-tools --all-targets -D warnings` 无告警；`cargo test -p casxi-tools`：单元 34、`kernel` 106、`services` 46、`platform` 9、`runtime` 10 全部通过。
- 文档：四份功能文档的列表与命令、四份旧文档的命令改写；`docs/features/kernel/parallel-dispatch.md` 增 ex7；`cargo xtask docs check` PASS（43 份功能文档）；迁移映射 824 行：62 moved、61 rewritten、701 pending。
- 复核清单：device／parallel／concurrency／runtime／safe-consumers／storage／supervisor／thread-cancel／thread-fault／thread 十份重指向（83 条引用、3 条支持模块；映射后同一 review 内重复项去重），`inputs` 以 Rust 文件摘要替换已删文件；storage 清单另刷新本批改动的 `persistent-files.md`／`service-recovery.md` 两份文档摘要；`scripts/concurrency_review.py` 的输入族增加 `tools/`（其 18 项自测通过）。22 份清单中 20 份 `BINDINGS_VALID`，serial-policy／supervisor 两份保持 main 既有的 FAIL。

### 验证

- `cargo xtask check --skip-python` PASS（收据 `artifacts/validation/20261026T205734Z/summary.json`，`sha256 f50c1203…`，`head=c8ace39`，`dirty=false`；十步全部 0），通过 heavy.sh（slot 1）运行。
- 完整 Python 主机测试（`unittest discover`）：3,100 项（删除前 3,211，少 111 项即被删测试文件的用例），460 s，仅 main 既有的 `test_feature_gate.FeatureGateTests.test_all_actual_registered_body_grammars_are_admitted` 一个错误。
- `git diff --check` 通过；未运行 Pi 5、`--firmware`；`formal_acceptance=false` 不变。

## 剩余范围与恢复

- T02 余项：核心 QEMU 运行器库、周期套件运行器及其 Python 测试随 T04（Pi 5 运行器改写）后删除；`tests/test_*.py` 中测试 `scripts/` 的宿主测试随 T03 迁移。
- 回退：本批为一个提交；回退恢复全部 Python 文件、文档列表与复核清单绑定。
