# 2026-10-26：services 大类的文档与测试迁移（第一批）

- 日期/时区：2026-10-26（America/Los_Angeles）。
- Task / Milestone：无新编号；按 [约定与试点记录](2026-10-25-docs-test-conventions.md) 的分批计划执行第一批（services 大类），不改变 M07/T00、M14/T00 或任何已验收范围的状态。
- 工作状态：COMPLETE（本批；用户批准后 PR #7 已合入 main）；整体迁移 IN PROGRESS。
- 验证结果：QUALIFIED（`cargo xtask check --skip-python` PASS；完整 Python 主机测试含 main 既有的一个错误；两份并发复核在 main 上既有漂移）。
- 此次范围与完成条件：services 大类的全部九份旧设计文档改写为功能文档，对应的主机测试与 QEMU 套件迁入新布局并按类别拆分，源码加反向标注，所有被移动或修改文件的清单绑定级联重固定，迁移映射更新；并发复核记录（`concurrency-*-review`）本批不迁移，留待专门批次。
- 仓库/分支/精确提交：casxi-system `work/docs-services-batch`，从 `main@4a8795d44ea74f8abe5e7027bfaf04f6478d16a0` 派生，提交 `7e605805a1b07d7e9ceb843fe4c15c4aa6b1ee73`，PR #7 经用户批准合入，合并提交 `841663ac52d989f595812d836c312f9f9af45031`，回读 `origin/main` 一致，主 checkout 回到 `main`；casxi-build `docs/system-services-batch`。

## 实际操作与证据

### 九份功能文档（`docs/features/services/`）

| 功能 ID | 旧文档 | 模块 | 主机测试 | 套件 |
| --- | --- | --- | --- | --- |
| `system.services.static-bootstrap` | `bootstrap.md` | `src/loader`、`src/root/main.rs`、`src/root/launcher.rs` | `test_static_bootstrap.py` | `bootstrap.py` |
| `system.services.platform-services` | `platform-services.md` | `src/services/supervisor`、`src/root/platform/{supervisor,main,native,worker}.rs` | `test_platform_services.py` | `platform_services.py` |
| `system.services.channel-lifecycle` | `channel-lifecycle.md` | `src/root/channel.rs` | `test_channel_lifecycle.py`、`test_channel_baseline.py`、`test_channel_experiment.py` | `channel.py`、`channel_baseline.py`、`channel_experiment.py` |
| `system.services.file-service` | `file-service.md` | `src/services/fs`、`src/services/rpc`、`src/root/files`、`src/root/file_client.rs`、`src/root/platform/{files,client}.rs` | `test_file_service.py` | `files.py` |
| `system.services.session-streams` | `session-streams.md` | `src/services/streams`、`src/root/streams`、`src/root/platform/{streams,stream_actor}.rs` | `test_session_streams.py` | `streams.py` |
| `system.services.storage-service` | `storage-service.md` | `src/root/storage`、`src/services/storage/{binding,gpt,protocol}.rs`、`src/root/platform/storage.rs` | `test_storage_service.py` | `storage_availability.py` |
| `system.services.persistent-snapshots` | `persistent-snapshots.md` | `src/services/storage/snapshot` | Rust `snapshot/tests.rs` | 无 |
| `system.services.persistent-files` | `persistent-files.md` | `src/services/fs/persistent.rs`、`src/services/storage/exchange.rs`、`src/root/volume`、`src/root/files/persistent.rs` | Rust `fs/persistent/tests.rs`、`storage/exchange/tests.rs` | `persistent.py` |
| `system.services.service-recovery` | `service-recovery.md` | `src/services/recovery`、`src/root/recovery`、`src/root/managed/{runtime,v1,v2}.rs` | `test_service_recovery.py` | `recovery.py` |

每份文档带受检元数据与固定九节；`operations` 列出 `src/sdk` 中的常量（`SPAWN_*`、`CHANNEL_*`、`TASK_STATS`、`TASK_REAP`、`PLATFORM_REPORT`、`TASK_NOTIFY`、`TASK_CONNECT`）；每份有三个 `exN` 用例并对应 `test_exN_`（Python）或 `exN_`（Rust）测试。内容按原文搬移并重组，Design／References／Implementation 三节为新写：Implementation 依据各模块的模块级注释，References 只给出原文已有的来源或所依据的公开规范。`concurrency-storage-review` 对三份旧文档以 H1 标题为锚点绑定，新文档保留原标题。

### 测试与套件

- 七个主机测试模块以 AST 工具机械拆分为 `Shared`（辅助方法）、`Examples`（`test_ex1`–`test_ex3`）与 `Receipts`（其余）三类；`test_channel_lifecycle.py` 由原来的两个类合并；路径字面量（`source_hashes` 断言）改为新路径。
- 十个 QEMU 套件／分析器迁入 `tests/simulation/services/`，顶部加入 `tests/` 路径垫片以导入旧辅助模块；`Path(__file__).resolve().parents[1]` 改为 `parents[3]`；旧套件之间的导入链（`qemu_crt`、`qemu_devices`、`qemu_kernel_serial`、`pi5_kernel_hardware`、`qemu_stdio`、`storage_availability_workload`、`uart_service`）改为包路径导入。
- Rust 单元测试六个函数加 `exN_` 前缀（snapshot 三个、fs/persistent 两个、exchange 一个）。
- 迁移后 `tests/host/services` 59 项通过；Rust `services::` 87 项通过。

### 反向标注与级联重固定

- 34 个源码文件加入 `//! Feature:`（在已有模块注释块之后，或无注释文件的首行）。
- 迁移工具对每份带 `inputs` 的清单：按旧→新路径改键并刷新摘要（12 处），刷新被标注源码的摘要（56 处，仅当记录摘要等于 HEAD 摘要），改写 `reviews[].source_refs/test_refs` 的路径与方法名锚点（12 处），`reviewed_sites` 的行号随插入行顺移（51 处）；`kernel-unsafe-inventory.json` 重扫 14 个有 unsafe 站点的文件。`concurrency-storage-review` 绑定的三份文档改为新路径并在重写后刷新摘要。
- 复核清单：22 份中 20 份 `BINDINGS_VALID`；`concurrency-serial-policy-review` 与 `concurrency-supervisor-review` 仍 FAIL 于 main 既有漂移（记录的 architecture／serial-ipc／device／resource／vm 复核摘要与 main 版本不符），本批未改写。`check-unsafe-inventory.py` 与 `check-kernel-state.py` 的失败同为 main 既有（`src/user/parallel/threads/*` 与 `src/user/context_switch.rs`、`src/user/parallel.rs` 变化未入清单）。

### 引用与映射

- README 与 `docs/components.md`、`kernel-state.md`、`runtime-io.md`、`sd-card-service.md`、`shared-buffers.md`、`testing.md`、`user-stdio.md`、`virtio-block.md` 中指向九份旧文档与十个旧套件的链接和路径全部改写；`file-service.md#wire-protocol`、`#image-catalog-and-verification` 两个锚点改为新章节 `#interface`、`#verification`。
- 迁移映射 824 行：35 行 moved（本批新增 28）、789 行 pending。索引 `docs/features/README.md` 由工具重生成（10 份功能文档）。

### 验证

- `cargo xtask check --skip-python` PASS：format、clippy-host、clippy-xtask、test-host、test-xtask、user-images（捆绑重建 61 s）、clippy-target、docs；提交后复跑收据 `artifacts/validation/20261026T072316Z/summary.json`，SHA-256 `e13a3394d930319cdf71d50539e7e4a460e3bffb50b1e27731113099ff406c69`，`head` 为本批提交、`dirty=false`。
- 完整 Python 主机测试（`unittest discover`）：3,215 项，530 s，FAILED (errors=1)；唯一错误仍为 `test_feature_gate.FeatureGateTests.test_all_actual_registered_body_grammars_are_admitted`（main 既有），迁移后的 `tests/host/services` 59 项全部通过。
- `git diff --check` 通过；未运行 QEMU、Pi 5、`--firmware`；`formal_acceptance=false` 不变。

## 剩余范围与恢复

- 下一批建议 kernel 大类（内核机制文档与 `qemu_*` 核心套件，`qemu_smoke`／`qemu_userspace`／`qemu_runtime` 等共享核心应同时迁入 `tests/support/`）；并发复核记录作为专门批次迁入 `docs/records/`，先修复 main 既有的 supervisor／serial-policy 漂移。
- 旧 `tests/*_protocol.py`、`*_workload.py`、`storage_request.py`、`recovery_request.py` 等辅助模块仍在平铺位置（pending），随 kernel／platform 批次归入 `tests/support/`。
- 回退：本批为一个提交，回退即恢复旧布局与旧绑定摘要。
