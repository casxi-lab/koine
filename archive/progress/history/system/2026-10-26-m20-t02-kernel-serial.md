# 2026-10-26：system/M20/T02 内核串口 tty 套件改写（T02 第十一批）

- 日期/时区：2026-10-26（America/Los_Angeles）。
- Task / Milestone：`system/M20/T02`（套件与主机测试替换），依据 [ADR-0013](../../../../docs/decisions/0013-system-rust-test-tooling.md)；续 [T02 第十批](2026-10-26-m20-t02-full-ram.md)。
- 工作状态：IN PROGRESS（`qemu_kernel_serial`／`kernel_serial` 的职责已由 Rust 承担；`channel_baseline`／`channel_experiment` 与全部 `tests/test_*.py` 尚未改写）。
- 验证结果：QUALIFIED（宿主检查 PASS；uncached 与 cached 两种镜像双跑一致；完整 Python 主机测试 3,211 项仅含 main 既有的一个 `test_feature_gate` 错误）。
- 此次范围与完成条件：`platform/kernel-serial`（QEMU 以 `-serial pty -monitor stdio -S` 暂停启动，从监视器读出伪终端路径后以 O_RDWR|O_NOCTTY|O_NONBLOCK 独占打开、置 raw 115200 8N1、`cont` 恢复客户机，以设备目录不可用的方式跑两周期 channel 工作负载，`CASXI_READY` 处要求 EL1 物理入口启动状态，请求 ≤128 字节／2 s，会话 ≤300 s，输出 ≤256 KiB，结束时恢复属性、释放独占并停止客户机）双跑一致；tty 传输层 `tools/src/tty.rs`；`SerialCapture` 改为 writer trait 对象并增加会话截止与可配置致命信息；`system.platform.physical-entry` 列入新套件。
- 仓库/分支/精确提交：casxi-system `work/m20-t02-kernel-serial`，从 `main@130d8f6` 派生，提交 `541bad9`，PR #27 按用户授权在检查通过后由代理合入 `main@edddfb8`；casxi-build `docs/system-m20-t02-kernel-serial`。

## 代理决定（本批）

- tty 传输以 libc 直接实现（`open`／`isatty`／`TIOCEXCL`／`tcgetattr`／`tcsetattr`／`poll`／`read`／`write`／`TIOCNXCL`／`close`），读线程以 100 ms 轮询投递到 `SerialCapture` 同一字节流，写端以 2 s 截止轮询可写并记录每次 `transmitted`；libc crate 未命名 Apple 的五个硬件流控位，按 `<sys/termios.h>` 取值定义常量清除，与 Python `getattr(termios, flag, 0)` 的行为一致。
- Python 的 `ready_check` 在 `CASXI_READY` 时校验物理入口状态并把 `boot` 记为 `null`；Rust 在工作负载完成后对 READY 行之前的转录做同一校验并写入 `boot: null`，报告按 `sort_keys` 写出，键序与 Python 一致。
- 失败路径的部分提示文本（如读线程 EOF）沿用 `SerialCapture` 的通用文本而非 Python 的 `serial device closed`，不影响 PASS 路径的双跑一致。
- 本批无源码标注、无文档移动：复核清单、unsafe 清单与迁移映射均不变。

## 实际操作与证据

### 工具 crate（`casxi-tools`）

- 套件 `tools/src/suites/platform/kernel_serial.rs`（`cargo xtask suite platform/kernel-serial [--cached]`）、传输层 `tools/src/tty.rs`，`tools/src/qemu.rs` 的 `SerialCapture::from_tty`；单元测试新增 raw 属性与监视器公告解析两项。
- `cargo clippy -p casxi-tools --all-targets -D warnings` 无告警；`cargo test -p casxi-tools`：单元 30（新增 2）、`kernel` 105、`services` 44、`platform` 9、`runtime` 10 全部通过。

### 功能文档

`docs/features/platform/physical-entry.md`（`suites` 增 `kernel_serial.rs`，Implementation 增一条，Verification 增串口套件段）；`cargo xtask docs check` PASS（43 份功能文档）。

### 双跑比对

| 镜像 | Rust 收据 | Python 收据 | 结果 |
| --- | --- | --- | --- |
| uncached（`artifacts/physical-kernel`） | `artifacts/kernel-serial-tests/20261026T201816.722656Z` | `artifacts/kernel-serial-tests/20261026T201820.589935Z` | 双 PASS；确定性差异 0、形状差异 0，3701 个叶子类型一致 |
| cached（`--cached`） | `artifacts/kernel-serial-tests/20261026T201823.808070Z` | `artifacts/kernel-serial-tests/20261026T201827.302692Z` | 双 PASS；确定性差异 0、形状差异 0，3701 个叶子类型一致 |

每次会话约 4 s；比对使用 `layered` 形状集加 `transmitted`（每次请求的时间戳与随机挑战的十六进制按形状）与 `raw_sha256`（转录含随机回显）两项；`exclusive`／`attributes_restored`／`cleanup`／`boot`／`cache_mode`／`source_sha256`／`elf_sha256`／`fixture_sha256` 与 channel 工作负载的全部确定性字段逐值一致。

### 验证

- `cargo xtask check --skip-python` PASS（收据 `artifacts/validation/20261026T202047Z/summary.json`，`sha256 0d470459…`，`head=541bad9`，`dirty=false`；十步全部 0），通过 heavy.sh（slot 1）运行；短检查与双跑直接运行。
- 完整 Python 主机测试（`unittest discover`）：3,211 项，430 s，仅 main 既有的 `test_feature_gate.FeatureGateTests.test_all_actual_registered_body_grammars_are_admitted` 一个错误（与第一至第十批相同）。
- `cargo xtask docs check` PASS；`git diff --check` 通过；未运行 Pi 5、`--firmware`；`formal_acceptance=false` 不变。

## 剩余范围与恢复

- T02 余项：`channel_baseline`／`channel_experiment` 分析与全部 `tests/test_*.py` 主机测试；随后的删除批次移除已有 Rust 对应物的 Python 运行器、协议模块与测试并记 `rewritten`。
- 回退：本批为一个提交；无镜像或清单变化。
