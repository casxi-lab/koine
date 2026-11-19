# 2026-10-26：system/M20/T01 同步预算、能力传递与共享页套件改写（导入链第十四至十六层）

- 日期/时区：2026-10-26（America/Los_Angeles）。
- Task / Milestone：`system/M20/T01`（工具 crate 与 QEMU 核心试点），依据 [ADR-0013](../../../../docs/decisions/0013-system-rust-test-tooling.md)；续 [IPC、通知与混合等待套件改写](2026-10-26-m20-t01-ipc-waits.md)。
- 工作状态：IN PROGRESS（`qemu_lending`／`qemu_transfers`／`qemu_sharing` 三个套件的职责已由 Rust 承担；bootstrap 以后七层服务套件尚未改写）。
- 验证结果：QUALIFIED（宿主检查 PASS；三个套件各自与 Python 版本在同一镜像上的收据在全部确定性字段一致，含 sharing 的两个物理入口 profile；完整 Python 主机测试仅含 main 既有的一个错误）。
- 此次范围与完成条件：分层机制从 notifications 套件抽入引擎并以“回归诊断”参数化（`Layer::regression`／`regression_offset`／`object_offset`／`below`），notifications／waits 改为声明式；`kernel/lending`、`kernel/transfers`、`kernel/sharing` 三个套件双跑一致；`docs/synchronous-budgets.md`／`capability-transfer.md` 改写为功能文档并移除，`docs/shared-buffers.md` 的功能文档落地但旧文件因 libffi 契约按路径绑定而暂留；三份 Python 协议测试的规则移植为 Rust 集成测试。
- 仓库/分支/精确提交：casxi-system `work/m20-t01-lending`，从 `main@a64f46d` 派生，提交 `f20560a239a37910744dbd0ff22abeb26d3eb307`，PR #15 按用户授权在检查通过后由代理合入 `main@47dd5f2d9bab9c1d5b719b494d8faf8424f7c471`；casxi-build `docs/system-m20-t01-lending`。

## 代理决定（本批）

- lending／transfers／sharing 与 notifications／waits 同形，区别仅在每周期的回归诊断换成混合等待（`,`，周期号 `k·cycles+cycle`）、对象记录周期号的层偏移以及继承基线的来源。引擎的 `Layer` 因而增加 `regression`（记录规格）、`regression_trigger`／`regression_marker`、`regression_offset`、`object_offset`、`below`（下层列表、对象键、基线键）与 `unrequested`，`exercise_after(previous, layer)` 统一执行“先跑下层、再逐周期”；五个分层套件各自只声明 `RecordSpec`、`LAYER`、`SUITE`。
- 三条套件专有规则作为 `RecordSpec::extra`：lending 的 `charged_ticks == billed_ticks`（`Execution and billing diverged`）与 `replenishments >= 2`（`Missing borrowed-period rollover`），transfers 的计费守恒，sharing 的 `tables_before == tables_after`（`Direct-map table pool did not recover`）；共享测试助手对带附加规则的记录允许“覆盖计数置为 2^64-1”被附加规则拒绝。
- Python 检查器的两处复制粘贴用词未照搬：`qemu_sharing.check_sharing` 的无效／越界／固定／覆盖消息写的是 `transfer`，`qemu_transfers` 的分配器消息写的是 `Synchronous-budget`；Rust 版分别改为 `shared-buffer` 与 `Capability-transfer` 用词。通过报告不含这些消息，双跑不受影响。
- `docs/shared-buffers.md` 被 `docs/libffi-native-closures.json` 的 `local_contracts` 按路径绑定，该清单的摘要又被 `docs/cpython-provider-audit.json` 等运行时契约链固定（`REVIEWED` 常量链）。本批不触碰该链：功能文档 `system.kernel.shared-buffers` 落地并成为维护版本，旧文件原样保留，迁移行记 `pending` 并写明目标；待 T03 改写 libffi 校验器时一并改路径、移除旧文件。README／components／testing／capabilities／channel-lifecycle 的链接已指向功能文档，`docs/libffi-native-closures.md` 的链接保持指向旧文件。
- 功能归属：lending→`system.kernel.synchronous-budgets`（`src/waits/budgets.rs`、`src/user/lending`；保留 `#integrated-profile` 供 testing.md 引用）；transfers→`system.kernel.capability-transfer`（`src/capabilities/transfer.rs`、`src/capabilities/reservation.rs`、`src/abi/transfer.rs`、`src/waits/transfers.rs`、`src/user/transferring`；保留 `#resource-reservation`）；sharing→`system.kernel.shared-buffers`（`src/shared`、`src/abi/shared.rs`、`src/user/sharing`）。
- Python 的 `os.umask(0o077)` 只影响结果目录权限，Rust 版不设置 umask，报告内容不受影响。

## 实际操作与证据

### 工具 crate（`casxi-tools`）

- `cycles`：`Fields`／`Records`／`RecordCheck`、`Layer`、`Progress::inherit`、`check_layer_baseline`、`combined`、`layered_cycle`、`exercise_after`（自 notifications 抽出并泛化）；套件 `tools/src/suites/kernel/{lending,transfers,sharing}.rs`，入口 `cargo xtask suite kernel/{lending,transfers,sharing}`。
- 单元测试 23 项不变、集成测试 `tools/tests/kernel/` 61 项（新增 `lending.rs`／`transfers.rs`／`sharing.rs` 各 3 项）、`platform` 4 项不变。

### 功能文档

`docs/synchronous-budgets.md`→`docs/features/kernel/synchronous-budgets.md`、`docs/capability-transfer.md`→`capability-transfer.md`、`docs/shared-buffers.md`⇢`shared-buffers.md`（旧文件暂留，见上）；各九节、ex1–ex3。README（三处）、`docs/glibc-scheduler-contract.md`、`docs/testing.md`（三处）、`docs/components.md`、capabilities／ipc／quotas／waits 四份功能文档与 `services/channel-lifecycle.md` 的链接改指新路径。十个模块加 `//! Feature:`；复核清单刷新 20 个摘要、移位 5 个 `reviewed_sites`，unsafe 清单重扫 `src/user/{lending,transferring,sharing}/mod.rs`；校验：21 份清单中 19 份 `BINDINGS_VALID`，serial-policy 与 supervisor 仍为 main 既有漂移。

### 双跑比对

同一镜像（`casxi-qemu.elf` SHA-256 `895b80ed…`；物理镜像 cached `c070c41e…`、uncached `af4685ec…`），先 Rust 后 Python：

| 套件／profile | 启动×周期 | Rust 运行（summary SHA-256 前 16 位） | Python 运行（summary SHA-256 前 16 位） | 类型一致的宿主相关叶值 |
| --- | --- | --- | --- | --- |
| lending virt | 3×2 | `20261026T111720.894569Z-virt`（`7d7583b2f8f717ee`） | `20261026T111737.356968Z-virt`（`09cfd7acfaf6714a`） | 722 |
| transfers virt | 3×2 | `20261026T111747.105343Z-virt`（`f10950e472f2defd`） | `20261026T111800.407577Z-virt`（`28b99ef2b8156697`） | 830 |
| sharing virt | 3×2 | `20261026T111816.822563Z-virt`（`391e4f72e6027038`） | `20261026T111843.557983Z-virt`（`6f107c2bde795f9e`） | 914 |
| sharing physical-cached | 1×2 | `20261026T111854.288409Z-physical-cached`（`3ddeda657b009265`） | `20261026T111858.286423Z-physical-cached`（`9883a4b938c06586`） | 320 |
| sharing physical-uncached | 1×2 | `20261026T111903.169953Z-physical-uncached`（`6328986d4e0415f1`） | `20261026T111907.387606Z-physical-uncached`（`13ce5c8b3ba6987f`） | 320 |

比对工具 `work/scratch/parity.py layered`（形状集新增 `billed_ticks`／`control_ticks`／`background_ticks`／`borrowed_stops`／`replenishments`：这些计数随宿主时序在同一实现的两次运行间也相差 1–2 个 tick，与已列入形状集的 `charged_ticks` 同类）：五对报告的确定性字段零差异，键顺序一致；物理 profile 两侧补丁后 `entry.elf` 的 SHA-256 相同（cached `3f24ad2bca8490f3…`，uncached `304f8312a2a8334d…`）。

### 迁移映射与索引

824 行：50 moved、1 rewritten、773 pending；`docs/features/README.md` 重生成（25 份功能文档）。

### 验证

- `cargo xtask check --skip-python` PASS：format、clippy-host、clippy-xtask、clippy-tools、test-host、test-tools、test-xtask、user-images、clippy-target、docs；提交后在干净主 checkout 运行，收据 `artifacts/validation/20261026T112215Z/summary.json`（`git.head=f20560a…`，`dirty=false`），SHA-256 `dedfacf7b4bd3b8abb3c915c83a1a714f1866bfe4038b195cae1e9389ead0099`。
- 完整 Python 主机测试（`unittest discover`）：3,211 项，仅 main 既有的 `test_feature_gate.FeatureGateTests.test_all_actual_registered_body_grammars_are_admitted` 一个错误（551.2 s，日志 `work/scratch/h-unittest.log`）。
- `cargo xtask docs check` PASS；`git diff --check` 通过；未运行 Pi 5、`--firmware`；`formal_acceptance=false` 不变。

## 剩余范围与恢复

- T01 余项：bootstrap／devices／channel／platform_services／files／streams／uart_service 七层服务套件（services 功能文档已存在，补 `suites` 与测试）；`qemu_memory`、`qemu_boot_entry`、`qemu_physical_kernel` 独立套件归 T02；共享 Python 库及其协议测试在导入链全部改写后统一删除并记 `rewritten`；`docs/shared-buffers.md` 随 T03 的 libffi 校验器改写一并移除。
- 回退：本批为一个提交；回退后两份旧文档路径、复核清单与 unsafe 清单随之恢复。
