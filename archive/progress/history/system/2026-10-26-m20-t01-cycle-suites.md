# 2026-10-26：system/M20/T01 六个周期套件改写（导入链第五至十层）

- 日期/时区：2026-10-26（America/Los_Angeles）。
- Task / Milestone：`system/M20/T01`（工具 crate 与 QEMU 核心试点），依据 [ADR-0013](../../../../docs/decisions/0013-system-rust-test-tooling.md)；续 [用户态执行套件改写](2026-10-26-m20-t01-user-execution.md)。
- 工作状态：IN PROGRESS（`qemu_context`／`qemu_scheduler`／`qemu_budget`／`qemu_join`／`qemu_quota`／`qemu_capabilities` 六个套件的职责已由 Rust 承担；`qemu_ipc`、`qemu_memory`、`qemu_boot_entry`、`qemu_physical_kernel`、`qemu_notifications`、`qemu_waits` 尚未改写）。
- 验证结果：QUALIFIED（宿主检查 PASS；六个套件各自与 Python 版本在同一镜像上三次启动、每次两个周期的收据在全部确定性字段一致；完整 Python 主机测试仅含 main 既有的一个错误）。
- 此次范围与完成条件：六个结构同形的 Python 套件改为一个通用“交错诊断周期”引擎 `tools/src/cycles.rs` 加六份记录规格，双跑一致；`docs/scheduling.md`／`joins.md`／`quotas.md`／`capabilities.md` 改写为四份功能文档，`system.kernel.user-execution` 纳入 context 套件；六份 Python 协议测试移植为共享规则的 Rust 集成测试。
- 仓库/分支/精确提交：casxi-system `work/m20-t01-cycles`，从 `main@2179412` 的内容（`a4391de`）派生，提交 `df469a538c62ae6aec078552b2a0fa35f174bc6f`，PR #13 按用户授权在检查通过后由代理合入 `main@90cdfc3108c9512ab604f47fa685cff14b3c4e3c`；casxi-build `docs/system-m20-t01-cycles`。

## 代理决定（本批）

- 六个 Python 套件（context／scheduler／budget／join／quota／capabilities）除记录字段集、触发字节、回归顺序、合计键与范围描述外完全同形，因此不逐一改写，而是写一个 `CycleSuite`／`RecordSpec` 规格驱动的引擎：记录规则（旗标全 PASS、计数器 1–20 位十进制且小于 2^64、周期号、固定计数、覆盖计数、套件附加规则、空闲页字节复原）与每个 Python 版本的错误文本一一对应，context 的合并式回收规则与其余的逐记录规则分别实现。每个套件文件仅声明规格并带 `//! Feature:`。
- 功能归属：context 套件并入 `system.kernel.user-execution`（文档已含保存上下文章节，补 ex6／ex7 与套件验证）；scheduler 与 budget 合为 `system.kernel.scheduling`（轮转与预算两种策略，`modules` 列 `src/scheduler`、`src/user/scheduling`、`src/user/budgeting`）；join→`system.kernel.joins`（`src/objects/joins`、`src/user/joining`）；quota→`system.kernel.quotas`（`src/scheduler/budget`、`src/user/quota`）；capabilities→`system.kernel.capabilities`（`src/capabilities`、`src/abi`、`src/user/capabilities`）。保留 `#internal-probe-interface`（user-execution 引用）与 `#register-contract`（user-time／user-execution 引用）锚点。
- 旧文档中“每周期 76／84／92／57 对对象”的合计以生命周期 24 对计，与实际记录（28）不符；功能文档改为陈述规则（各诊断创建数之和加 6 对探针），测试以 22 对生命周期构造并由规则计算合计，不再写死。
- Python 侧 `test_sources_sha256` 列出的 harness 文件改为 Rust 工具源码（含引擎与所回归的套件文件）；`src/` 条目不变，比对工具只按值比较 `src/` 条目。context／scheduler 的 Python 按路径分量排序而 budget 以后按字符串排序，Rust 统一按字符串排序，比对忽略该字典的键序。
- 共享测试助手放在约定允许的 `tools/tests/support/mod.rs`（`common_rejections`、`valid_line`、字段替换与对象基线），五份新测试文件与原 `user_execution.rs` 共用。

## 实际操作与证据

### 工具 crate（`casxi-tools`）

- 新模块 `cycles`（`RecordSpec::check`、`check_reclamation`、`check_shared_objects`、`run`、源码摘要收集、三组共享源码清单）；六个套件文件 `tools/src/suites/kernel/{context_switch,scheduler,budget,join,quota,capabilities}.rs`，入口 `cargo xtask suite kernel/{context-switch,scheduler,budget,join,quota,capabilities}`，选项 `--elf --runs --cycles --timeout --output-dir`。
- 单元测试 23 项不变、集成测试 `tools/tests/kernel/` 42 项（新增 `context_switch.rs` 3 项、`scheduling.rs` 6 项、`joins.rs`／`quotas.rs`／`capabilities.rs` 各 3 项，移植六份 Python 协议测试共约 200 项用例的规则）、`platform` 4 项不变。

### 功能文档

`docs/scheduling.md`→`docs/features/kernel/scheduling.md`、`docs/joins.md`→`joins.md`、`docs/quotas.md`→`quotas.md`、`docs/capabilities.md`→`capabilities.md`（各九节、ex1–ex6／ex1–ex3），`user-execution.md` 增补 context 套件、测试、ex6／ex7 与验证段。README（七处）、`docs/testing.md`（四处）、`docs/components.md`（四处）、`docs/application-platform.md`（四处）、`docs/glibc-linux-layer-dispositions.md`、`docs/glibc-scheduler-contract.md`、`docs/user-time.md`、`docs/notifications.md`（两处）、`docs/ipc.md` 与三份功能文档的链接改指新路径；`docs/conventions/testing.md` 模块表加入 `cycles`。十个模块加 `//! Feature:`；复核清单刷新 15 个摘要、移位 5 个 `reviewed_sites`，unsafe 清单重扫 5 份 `src/user/*/mod.rs`；校验：budget／resource／serial-wait／serial-ipc／scalar-abi／safe-consumers／architecture／parallel／vm／thread-cancel／thread-fault 共 11 份加 `concurrency-review.json` 为 `BINDINGS_VALID`，serial-policy 与 supervisor 仍为 main 既有漂移。

### 双跑比对

同一镜像（SHA-256 `895b80ed…`），各 3 次启动、每次 2 周期，先 Rust 后 Python：

| 套件 | Rust 运行（SHA-256 前 16 位） | Python 运行（SHA-256 前 16 位） | 类型一致的宿主相关叶值 |
| --- | --- | --- | --- |
| context-switch | `20261026T101328.482914Z-5612`（`11dbed79c87bd7e9`） | `20261026T101331.308022Z-5659`（`ec3cb9481107db05`） | 90 |
| scheduler | `20261026T101333.144678Z-5682`（`72e2313865582c1a`） | `20261026T101337.314005Z-5695`（`59b58acb7b9e70d5`） | 130 |
| budget | `20261026T101340.555940Z-5719`（`97196de96417aee5`） | `20261026T101358.034013Z-5776`（`1f32602b4c96bcf9`） | 201 |
| join | `20261026T101638.432999Z-6472`（`5113e757b39fc91a`） | `20261026T101648.215482Z-6561`（`ce8d49acd549dd16`） | 211 |
| quota | `20261026T101656.485881Z-6627`（`b493a6d4f32e4bb6`） | `20261026T101704.301163Z-6663`（`16ac6a901be5006b`） | 334 |
| capabilities | `20261026T101715.489917Z-6713`（`099c5a0fd12f2130`） | `20261026T101724.593506Z-6780`（`b778f18e5e4125b9`） | 351 |

比对工具 `work/scratch/parity.py cycles`：六对报告的确定性字段（命令、QEMU 版本、ELF 路径与摘要、每周期全部记录的固定计数与旗标、对象基线与快照、`src/` 源码摘要、合计、进程清理）逐项按值一致，键顺序一致；唯一结构差别仍是 `python`→`tool` 块。

### 迁移映射与索引

824 行：44 moved、1 rewritten、779 pending；`docs/features/README.md` 重生成（19 份功能文档）。

### 验证

- `cargo xtask check --skip-python` PASS：format、clippy-host、clippy-xtask、clippy-tools、test-host、test-tools、test-xtask、user-images、clippy-target、docs；提交后在干净主 checkout 运行，收据 `artifacts/validation/20261026T102452Z/summary.json`（`git.head=df469a5…`，`dirty=false`），SHA-256 `d2e7776d30ab4699b6dfef232593133cc9c8decb23bb89f3fac293d314c37195`。
- 完整 Python 主机测试（`unittest discover`）：3,211 项，仅 main 既有的 `test_feature_gate.FeatureGateTests.test_all_actual_registered_body_grammars_are_admitted` 一个错误（607.8 s，日志 `work/scratch/t01f-unittest.log`）。
- `cargo xtask docs check` PASS；`git diff --check` 通过；未运行 Pi 5、`--firmware`；`formal_acceptance=false` 不变。

## 剩余范围与恢复

- T01 余项（至 `uart_service`）：`qemu_ipc`（`docs/ipc.md`）、`qemu_memory`（`docs/memory.md`）、`qemu_boot_entry`、`qemu_physical_kernel`、`qemu_notifications`（`docs/notifications.md`）、`qemu_waits`（`docs/wait-capacity.md`／`wait-lifecycle.md`），随后 `uart_service`；共享 Python 库及其协议测试在导入链全部改写后统一删除并记 `rewritten`。
- 回退：本批为一个提交；回退后四份旧文档路径、复核清单与 unsafe 清单随之恢复。
