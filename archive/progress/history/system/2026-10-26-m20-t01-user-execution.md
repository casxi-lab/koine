# 2026-10-26：system/M20/T01 用户态执行套件改写（导入链第四层）

- 日期/时区：2026-10-26（America/Los_Angeles）。
- Task / Milestone：`system/M20/T01`（工具 crate 与 QEMU 核心试点），依据 [ADR-0013](../../../../docs/decisions/0013-system-rust-test-tooling.md)；续 [基础设施套件与符号化器改写](2026-10-26-m20-t01-foundations.md)。
- 工作状态：IN PROGRESS（`qemu_userspace` 的套件职责与其被 72 个模块导入的共享助手已由 Rust 承担；上层 `qemu_context`、`qemu_scheduler` 等尚未改写）。
- 验证结果：QUALIFIED（宿主检查 PASS；Rust 与 Python 用户态套件在同一镜像上三次启动、每次两个周期的收据在全部确定性字段一致；完整 Python 主机测试仅含 main 既有的一个错误）。
- 此次范围与完成条件：把 `tests/qemu_userspace.py`（就绪与 CPU 身份、对象基线、每周期 `+` 隔离诊断报告校验、新鲜回显、IRQ 与对象快照、共享对象池核算、ELF 身份、源码摘要与合计）改写为 `cargo xtask suite kernel/user-execution`，并把其共享助手（有界受保护捕获、通用字段解析、隔离周期报告校验、快照与对象核算）落为库模块；把 `docs/userspace.md` 改写为功能文档 `system.kernel.user-execution`；修复上一提交漏刷的 `Cargo.toml` 清单摘要。
- 仓库/分支/精确提交：casxi-system `work/m20-t01-foundations` 第二个提交 `a4391de7582f515ed3f603d2c09d53f20ee8af2f`（与基础设施层提交 `4a20087` 同属 PR #12），PR #12 按用户授权在检查通过后由代理合入 `main@2179412`；casxi-build `docs/system-m20-t01-foundations`。

## 代理决定（本批）

- 与基础设施层合为一个 PR：校验中发现基础设施提交修改根 `Cargo.toml`（profile 覆盖）后未重固定 6 份绑定它的复核清单（architecture／device／entry／parallel／probe／`concurrency-review.json`），该提交单独合入会使 main 的清单校验与依赖它们的 Python 测试失败；本提交刷新这 6 个摘要（记录值等于 `main@8f26122` 的 `Cargo.toml` 摘要，符合“等于变更前基线则刷新”规则），两提交作为 PR #12 一次合入，不出现中间失败态。
- 校验 worktree 方案撤销：`scripts/user_images/runtime.py` 使用主库 `work/rustup` 的本地工具链，用户镜像构建与 16 项 Python 测试依赖主库的 `work/`／`artifacts/` 目录，符号链接共享导致 `unexpected or duplicate C library provider` 与收据 `dirty=true`；检查改回在主 checkout 顺序运行，开发与检查串行。
- Python 侧 `UserCapture` 落为 `SerialCapture::guarded`（致命标记拒绝、256 KiB 上限、日志延迟到停机后写出），`parse_fields` 入 `receipt`，`check_cycle`／`check_lifecycle`／`irq_snapshot`／`object_snapshot`／`check_objects`／`IsolationProfile` 入新库模块 `probe`，供后续 context／scheduler 等套件复用。
- 报告的 `test_sources_sha256` 改列 Rust 工具源码（`src/user`／`src/execution` 条目不变）；比对工具对该字典只按值比较 `src/` 条目。
- 功能文档 `modules` 列 `src/user` 与 `src/execution`；`src/user/*` 的 unsafe 清单漂移为 main 既有，`src/user/mod.rs` 的条目重扫。保留 `#experimental-diagnostic-svc-interface` 与 `#preemptive-round-robin-execution` 两个被引用锚点。

## 实际操作与证据

### 工具 crate（`casxi-tools`）

- `qemu::SerialCapture::guarded`／`finish_guarded`、`receipt::parse_fields`／`ready_line_named`、新模块 `probe`（`IsolationProfile`／`QEMU_CACHED`／`QEMU_UNCACHED`、`UserFault`、`check_lifecycle`／`check_cycle`、`irq_snapshot`／`object_snapshot`／`check_objects`），新套件 `tools/src/suites/kernel/user_execution.rs`（选项 `--elf --runs --cycles --timeout --output-dir`）。
- 单元测试 23 项不变、集成测试 `tools/tests/kernel/` 24 项（新增 `user_execution.rs` 6 项：ex1–ex5 与受保护捕获性质，移植自 `tests/test_userspace_protocol.py` 的 40 项用例）、`platform` 4 项不变。

### 功能文档 `system.kernel.user-execution`

`docs/userspace.md` 改写为 `docs/features/kernel/user-execution.md`（元数据、九节、ex1–ex5）；两个模块加 `//! Feature:`；README、`docs/scheduling.md`、`docs/capabilities.md`、`docs/components.md`、`docs/testing.md`、`docs/application-platform.md`、`docs/memory.md` 与两份功能文档的链接改指新路径；`docs/conventions/testing.md` 模块表加入 `probe`。复核清单刷新 10 个摘要（含 `Cargo.toml` 6 个之外的 `src/user/mod.rs`／`src/execution/mod.rs` 条目）、移位 9 个 `reviewed_sites`，unsafe 清单重扫 `src/user/mod.rs`；校验：architecture／parallel／serial-wait／vm／safe-consumers／thread-cancel／resource／thread-fault／device／entry／probe／`concurrency-review.json` 共 12 份 `BINDINGS_VALID`；supervisor 与 serial-policy 仍为 main 既有漂移。

### 双跑比对

同一镜像（SHA-256 `895b80ed…`），3 次启动、每次 2 周期：

| 运行 | Rust `cargo xtask suite kernel/user-execution` | Python `tests/qemu_userspace.py` | 确定性字段差异 |
| --- | --- | --- | --- |
| 3 次启动 | `20261026T095449.120030Z-89083` PASS，SHA-256 `ed0c4ed8…` | `20261026T095452.360841Z-89226` PASS，SHA-256 `a89ae651…` | 0（`python`→`tool` 替换除外） |

比对工具 `work/scratch/parity.py userspace`：确定性字段（命令、QEMU 版本、ELF 路径与摘要、每周期九条故障记录的 EC／ESR／ELR／FAR、生命周期与摘要记录、对象基线与快照、`src/user`／`src/execution` 源码摘要、合计、进程清理）逐项按值一致，键顺序一致；依赖宿主时间与随机令牌的 70 个叶值（回显令牌、IRQ 计数与计时、`irq` 字段、字节数、日志摘要）逐项类型一致。

### 迁移映射与索引

824 行：40 moved、1 rewritten、783 pending；`docs/features/README.md` 重生成（15 份功能文档）。

### 验证

- `cargo xtask check --skip-python` PASS：format、clippy-host、clippy-xtask、clippy-tools、test-host、test-tools、test-xtask、user-images、clippy-target、docs；提交后在干净主 checkout 运行，收据 `artifacts/validation/20261026T095800Z/summary.json`（`git.head=a4391de…`，`dirty=false`），SHA-256 `395e0ccac3798b29dcb5dee2fb240b77035e955bf7918cca9e151af79cc46595`。
- 完整 Python 主机测试（`unittest discover`，在主 checkout 于 Rust 检查之后运行）：3,211 项，732 s，FAILED (errors=1)，唯一错误仍为 main 既有的 `test_feature_gate.FeatureGateTests.test_all_actual_registered_body_grammars_are_admitted`；本批未改动任何 Python 测试模块。
- `cargo xtask docs check` PASS；`git diff --check` 通过；未运行 Pi 5、`--firmware`；`formal_acceptance=false` 不变。

## 剩余范围与恢复

- T01 余项（至 `uart_service` 的导入链）：`qemu_context`（并入 `system.kernel.user-execution` 的 suites）、`qemu_scheduler`／`qemu_budget`（`docs/scheduling.md`）、`qemu_join`（`docs/joins.md`）、`qemu_quota`（`docs/quotas.md`）、`qemu_capabilities`（`docs/capabilities.md`）、`qemu_ipc`（`docs/ipc.md`）、`qemu_memory`（`docs/memory.md`）、`qemu_boot_entry`、`qemu_physical_kernel`、`qemu_notifications`（`docs/notifications.md`）、`qemu_waits`，随后 `uart_service`；按两层一批推进。
- 回退：本提交与基础设施提交同 PR；回退 PR 恢复三份旧文档路径、清单摘要与 profile 设置。
