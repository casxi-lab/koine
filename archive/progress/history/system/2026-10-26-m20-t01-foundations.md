# 2026-10-26：system/M20/T01 基础设施套件与符号化器改写（导入链第三层之二）

- 日期/时区：2026-10-26（America/Los_Angeles）。
- Task / Milestone：`system/M20/T01`（工具 crate 与 QEMU 核心试点），依据 [ADR-0013](../../../../docs/decisions/0013-system-rust-test-tooling.md)；续 [中断套件改写](2026-10-26-m20-t01-interrupts.md)。
- 工作状态：IN PROGRESS（`qemu_foundations` 的套件职责与 `scripts/symbolize.py` 的功能已由 Rust 承担；上层 `qemu_userspace` 尚未改写）。
- 验证结果：QUALIFIED（宿主检查 PASS；Rust 与 Python 基础设施套件在同一镜像上五次启动的收据在全部确定性字段一致；符号化器 JSON／文本／错误输出逐字节一致；完整 Python 主机测试仍含 main 既有的一个错误）。
- 此次范围与完成条件：把 `tests/qemu_foundations.py`（五次启动：三次 BRK、一次坏帧指针、一次 panic；对象周期、实时与致命轨迹、离线符号化、停机静默）改写为 `cargo xtask suite kernel/foundations`，把 `scripts/symbolize.py` 改写为 `cargo xtask symbolize`（含有界 ELF64 读取），双跑一致；把 `docs/kernel-foundations.md` 改写为功能文档 `system.kernel.foundations`。
- 仓库/分支/精确提交：casxi-system `work/m20-t01-foundations`，从 `work/m20-t01-interrupts@446fd28`（已合入 `main@8f26122`）派生，提交 `4a20087d12b5f2459d6a3f90ad6ac62d268e06b6`（第二个提交 `a4391de7582f515ed3f603d2c09d53f20ee8af2f` 见用户态执行记录），PR #12 按用户授权在检查通过后由代理合入 `main@2179412`；casxi-build `docs/system-m20-t01-foundations`。

## 代理决定（本批）

- 符号化器一并改写：套件的离线符号化相位需要 `scripts/symbolize.py` 的全部规则与 JSON 形状，Rust 套件在进程内调用 `tools/src/symbolize.rs`，并把结果按键排序以保持 Python 侧 `json.loads(sort_keys 输出)` 的键序；`rust-toolchain.toml` 的 `channel` 只读取仓库实际使用的基本字符串形式，不为此引入 `toml` 依赖。
- `scripts/symbolize.py` 仍被 `check-physical-kernel.py`、`pi5_smp.py`、`review-kernel-stacks.py` 与 7 个 `tests/runtime/glibc-*/qualify.py` 导入，`tests/qemu_foundations.py` 仍被 10 个模块导入，二者及其 Python 测试（`test_symbolize.py`、`test_diagnostics_protocol.py`）本批保留为 `pending`；统一规则：Python 测试模块与其被测 Python 代码同时删除。
- 工具集成测试用合成的 AArch64 ELF64（可执行段、只读 build-id note、含零尺寸汇编符号的符号表）覆盖解析器规则，不依赖已构建镜像；真实镜像的 `kernel_main`→`src/entry.rs` 解析作为存在时才运行的性质测试。
- 工具 crate 在 dev profile 下按 `opt-level = 3` 编译（根 `Cargo.toml` 的 `[profile.dev.package.casxi-tools]`）：调试构建的 SHA-256 使 13 MB 镜像的每次符号化耗时约 0.5 s，优化后 `cargo xtask symbolize --no-lines` 的 CPU 时间由 0.68 s 降至 0.10 s。
- 功能文档 `modules` 列 `src/objects`、`src/resources.rs`、`src/diagnostics`、`src/fault.rs`；`src/resources.rs` 被 10 份清单与 unsafe 清单绑定，均按“等于 HEAD 则刷新”规则重固定。
- 曾建立校验 worktree `worktrees/casxi-system/m20-verify`（detached，`.venv`／`artifacts`／`work` 符号链接到主库）在后台运行检查；首次运行即失败（用户镜像构建与 16 项 Python 测试依赖主库 `work/` 的本地工具链与产物目录，符号链接共享导致冲突，收据 `dirty=true`），已撤销，检查改回主 checkout 顺序运行，见 [用户态执行记录](2026-10-26-m20-t01-user-execution.md)。
- 本提交修改根 `Cargo.toml` 后未重固定 6 份绑定它的复核清单，由同一 PR 的第二个提交修复；因此本提交未单独合入，PR #12 以两个提交一次合入。

## 实际操作与证据

### 工具 crate（`casxi-tools`）

- 新模块 `elf`（`parse_elf`／`read_elf`／`symbol_at`，64 MiB／4096 节／262144 符号／4096 字节名字上限，与 Python 相同的错误文本）、`symbolize`（`validate_build_id`／`parse_address`／`bounded_command`／`resolve_objdump`／`resolve_addresses`／CLI `main`），`report::Value` 新增 `to_json_sorted_line`（Python `ensure_ascii=True, sort_keys=True` 形状）与 `sorted`；`receipt` 新增 `object_fields`／`object_field`／`fields_value`／`split_lines`／`build_ids`／`trace` 与 `DiagnosticCheck::halted`。
- `cargo xtask symbolize --elf PATH --build-id ID [--return-address] [--no-lines] [--json] ADDRESS...` 接入 xtask；新套件 `tools/src/suites/kernel/foundations.rs`（选项 `--elf --timeout`，固定五次启动）。
- 单元测试 23 项（原 17 项）、集成测试 `tools/tests/kernel/` 18 项（新增 `foundations.rs` 8 项：ex1–ex6、一项边界、一项真实镜像性质）、`platform` 4 项不变。

### 符号化器双跑

同一镜像、同一 build-id `dacf6008…`：`--json 0x40232a7c 0x0`、`--json --return-address 0x402322dc 0x40200c98`、`--no-lines 0x40232a7c 0x402322dc`（文本）三组输出 `cmp` 逐字节相同；错误 build-id 时两者均输出 `SYMBOLIZE FAIL: build-id mismatch: …` 并以 2 退出。

### 功能文档 `system.kernel.foundations`

`docs/kernel-foundations.md` 改写为 `docs/features/kernel/foundations.md`（元数据、九节、ex1–ex6 由工具集成测试承担；保留 `#build-identity-and-offline-symbolization` 锚点）；四个模块加 `//! Feature:`；README、AGENTS.md、`docs/testing.md`、`docs/memory.md`、`docs/kernel-state.md`、`docs/application-platform.md` 与三份功能文档的链接改指新路径；`docs/conventions/testing.md` 的模块表加入 `elf` 与 `symbolize`。复核清单刷新 16 个摘要、移位 10 个 `reviewed_sites`，unsafe 清单重扫 `src/fault.rs` 与 `src/resources.rs`；校验：resource／thread-cancel／thread-fault／architecture／device／parallel／entry／serial-ipc／serial-wait／scalar-abi／thread 与 `concurrency-review.json` 共 12 份 `BINDINGS_VALID`；supervisor 与 serial-policy 仍为 main 既有漂移。

### 套件双跑比对

同一镜像（SHA-256 `895b80ed…`），各 5 次启动：

| 运行 | Rust `cargo xtask suite kernel/foundations` | Python `tests/qemu_foundations.py` | 确定性字段差异 |
| --- | --- | --- | --- |
| 5 次启动 | `20261026T094200.887312Z-79429` PASS，SHA-256 `b88e851c…` | `20261026T093715.497860Z-77571` PASS，SHA-256 `8aa12b99…` | 0（`python`→`tool` 替换除外） |

比对工具 `work/scratch/parity.py foundations`：确定性字段（ELF 摘要、QEMU 版本、每次启动的 build-id、基线与三个周期的对象记录、实时与致命轨迹的寄存器／帧／停止、两次符号化的全部字段、进程清理）逐项按值一致，键顺序一致；依赖运行目录与随机回显令牌的 116 个叶值（命令中的快照路径、`source_elf`、串口与输入日志摘要）逐项类型一致。

### 迁移映射与索引

824 行：39 moved、1 rewritten、784 pending；`docs/features/README.md` 重生成（14 份功能文档）。

### 验证

- `cargo xtask check --skip-python` 与完整 Python 主机测试在 PR #12 的第二个提交上运行，见 [用户态执行记录](2026-10-26-m20-t01-user-execution.md)；本提交单独的检查未在干净主 checkout 完成（见上）。
- `cargo xtask docs check` PASS；`git diff --check` 通过；未运行 Pi 5、`--firmware`；`formal_acceptance=false` 不变。

## 剩余范围与恢复

- T01 余项：`qemu_userspace`（依赖本层与 `qemu_irq`），随后 `qemu_ipc`、`qemu_waits`、`qemu_notifications`、`qemu_physical_kernel` 等直至 `uart_service` 可在 Rust 下双跑；导入链全部改写后统一删除共享 Python 库及其测试并记 `rewritten`。
- 回退：本批为一个提交；回退后 `docs/features/kernel/foundations.md` 恢复为 `docs/kernel-foundations.md`，复核清单、unsafe 清单与 profile 设置随之恢复。
