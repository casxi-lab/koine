# 2026-10-25：casxi-system 文档与测试约定及试点

- 日期/时区：2026-10-25（America/Los_Angeles）。
- Task / Milestone：无新编号。用户决定不立编号、不写规划记录，直接在 casxi-system 动手，只以本历史记录补记；本批重组文档与测试的组织，不改变 M07/T00、M14/T00 或任何已验收范围的状态。
- 工作状态：IN PROGRESS（约定、工具与试点完成，按大类的批量迁移未开始）。
- 验证结果：QUALIFIED（宿主检查 PASS；完整 Python 主机测试含一个 main 既有错误；两份并发复核与 unsafe 清单在 main 上已漂移，见下文）。
- 此次范围与完成条件：仿照 CAS 的 [功能文档与测试约定](../../../docs/governance/cas-documentation-and-testing.md) 路线（先立约定与检查工具，再以少量功能试点，再按大类分批迁移，最后归档旧工具），为 casxi-system 建立英文文档与测试约定、`xtask` 检查入口与文档校验、迁移映射，并以一个功能文档和一份记录完成全流程试点。
- 仓库/分支/精确提交：casxi-system `work/docs-test-conventions`，从 `main@6d5674463b9d88c5f0d5fc14298024ea4714756f` 派生，提交 `61541ef92b7ded9b7f4ccd160221fe7569bf02ee`，已推送 `origin/work/docs-test-conventions`，工作区干净；casxi-build `docs/system-conventions`。

## 现状诊断（casxi-system `main` 6d56744）

| 位置 | 现状 |
| --- | --- |
| `docs/` | 249 个文件平铺：156 md（30,908 行）、91 json（30.8 MB）、5 txt；无元数据块；README 表链接 74 份 md，其余 82 份只能从其他文档间接到达 |
| 文档种类 | 约 65 份内核／服务设计契约（含 22 份 `concurrency-*-review`）与 91 份源码绑定审计记录混在一个目录；记录中 56 份是完整四件套（json＋md＋校验器＋测试），21 份只有 json＋md，11 份只有 json |
| `tests/` | 274 项平铺：184 个 `test_*.py`、44 个 `qemu_*.py` 驱动、3 个 pi5、38 个协议／辅助模块；`tests/runtime/` 另有 47 个子目录 167 个夹具文件；`qemu_smoke` 被导入 93 次，驱动之间链式依赖 |
| 测试入口 | 无统一入口；CONTRIBUTING 与 `docs/testing.md` 手工维护约 30 条命令；收据散在 582 个 `artifacts/` 子目录 |
| `scripts/` | 120 个 py、9 个 sh、8 个包：38 个带审阅摘要的校验器、11 个 `check-*`、71 个其他；连字符与下划线命名混用 |
| 路径绑定 | 49 份 json 以摘要固定 `docs/` 路径，47 份固定 `scripts/`／`tests/` 路径；casxi-build 历史记录引用 30 个文档路径与 9 个脚本路径 |
| 有利条件 | 文档与源码中没有规划编号；432／653 个源码文件已有模块级 `//!` 注释；174／269 个 Python 测试已用 `unittest` |

## 用户决定（2026-10-25）

1. 节奏：先约定与试点，再按大类分批迁移，每批一个 PR。
2. 统一检查入口：Rust `xtask` 第二个 package，与 casxi-cas 同构；QEMU／Pi 5 驱动与记录校验器仍是只用标准库的 Python。[仓库职责](../../../../docs/governance/repositories.md) 中"单个 Cargo package"的表述相应修订为"内核与固件单 package，workspace 另含开发工具包 `xtask`"。
3. 91 份源码绑定记录保留为独立的"记录"文档类型，按大类归入 `docs/records/<area>/<name>/`（`manifest.json`＋`README.md`）并加元数据；审阅摘要与 `--sources` 机制不变。
4. 不立新编号，不写规划记录，只在历史记录中补记。

## 实际操作与证据

### 约定（casxi-system `docs/conventions/`）

- `documentation.md`：两种文档类型。功能文档 `docs/features/<area>/<feature>.md`，ID `system.<area>.<feature>`，元数据 `id`／`title`／`status`／`modules`／`operations`／`tests`／`suites`／`theorems`／`records`／`related`／`aliases`，固定九节（Summary、Interface、Semantics、Examples、Design、References、Implementation、Verification、Limitations），用例 `### exN:` 对应测试 `test_exN_`／`exN_`。记录 `docs/records/<area>/<record>/README.md`＋`manifest.json`，元数据 `id`／`title`／`kind`／`status`／`manifest`／`verifier`／`tests`／`features`／`parents`／`related`／`aliases`，固定七节（Purpose、Inputs、Rules、Results、Obligations、Verification、Boundaries）。六个大类：kernel、platform、services、runtime、python、lean。源码反向标注 `//! Feature: <id>`；顶层只保留 `components.md`、`formal-verification.md`、`archived-tools.md`；禁止规划编号与汉字；迁移映射规则；工具说明。
- `testing.md`：`cargo xtask check` 的步骤与收据；布局 `tests/host/<area>/`、`tests/simulation/<area>/`、`tests/board/`、`tests/support/`、`tests/fixtures/<area>/`、`tests/data/<area>/`、`scripts/records/<area>/` 与 `scripts/build|simulation|board|formal/`；测试类别 Examples／Properties／Boundaries／Resources／Receipts／Regressions；独立证据、确定性、报告与不支持的配置。
- 与 CAS 的有意差异：测试路径不去 Python（驱动与校验器本就是标准库 Python，裸机内核没有 Rust 集成测试目录）；"记录"是 system 特有的文档类型；主机测试树命名为 `tests/host/` 以避免与旧 `tests/runtime/` 同名；`operations` 字段核对 `src/abi/`、`src/sdk/` 中的常量。

### 工具（`xtask/`，workspace 成员，无依赖，`unsafe_code = "forbid"`）

- `cargo xtask check [--firmware] [--skip-python]`：依次 `cargo fmt --check`、宿主库与 xtask 的 clippy、`cargo test --lib`、xtask 测试、用户镜像捆绑重建（`scripts/bootbundle.py build`，与 `scripts/build.sh` 一致，目标构建会校验捆绑包）、目标 clippy、Python 主机测试（`unittest discover -s tests -t tests`）、`docs check`；`--firmware` 另跑 `scripts/build.sh`。收据写入 `artifacts/validation/<UTC>/summary.json`，含每条命令、退出码、时长、日志、Git HEAD／dirty 与工具版本。
- `cargo xtask docs check`：元数据字段与形状、ID 与路径一致、大类与状态枚举、模块／操作／测试／套件／定理／记录／关联存在、模块反向标注、章节顺序、用例与测试对应、记录的 manifest 与校验器绑定、`src/` 中标注指向已有功能、新测试树中每个模块被某文档列出、生成索引一致、仓库根与 `docs/` 全部 Markdown 的本地链接与锚点、规划编号与汉字、迁移映射与目录树一致。`docs index` 生成 `docs/features/README.md` 与 `docs/records/README.md`；`docs find <path-or-name>` 反向查找。xtask 含 9 个单元测试。
- `.cargo/config.toml` 增加别名 `xtask`；根 `Cargo.toml` 增加 `[workspace] members = ["xtask"]`；`Cargo.lock` 增加 `xtask`（无第三方依赖）。

### 试点

- 功能文档 `system.services.uart-service`：`docs/uart-service.md` 重组为 `docs/features/services/uart-service.md`（元数据、九节、ex1 完整收据被接受、ex2 不完整／重放／变异收据被拒绝、ex3 回显与下一所有者就绪标记同读）；`tests/test_uart_service_protocol.py` 迁为 `tests/host/services/test_uart_service.py`（Examples／Receipts 两类，`test_ex1`–`test_ex3`）；`tests/qemu_uart_service.py` 迁为 `tests/simulation/services/uart_service.py`（加入 `tests/` 路径垫片以导入旧辅助模块）；`src/root/uart/main.rs`、`src/root/platform/uart.rs`、`src/drivers/pl011/mod.rs` 加 `//! Feature:`；`tests/rp1_service_workload.py` 的导入改为新路径。
- 记录 `system.runtime.runtime-audit-closure`（叶记录，不被运行时契约引用，避开在途分支）：json／md／校验器／测试四件迁入 `docs/records/runtime/runtime-audit-closure/{manifest.json,README.md}`、`scripts/records/runtime/runtime_audit_closure.py`、`tests/host/runtime/test_runtime_audit_closure.py`；README 重组为七节并加元数据，内容按原文搬移；校验器的根路径、`scripts/` 导入路径与 manifest 路径更新，实跑读取固定归档得 `REVIEW_INPUTS_VERIFIED`。
- 级联重固定：workspace 与别名改变了 `Cargo.toml`、`Cargo.lock`、`.cargo/config.toml` 的摘要，六份并发复核清单（architecture、device、entry、parallel、probe、review）所绑定的 `Cargo.toml`（entry 另含 `.cargo/config.toml`）摘要刷新；device 与 safe-consumers 复核绑定的测试路径、锚点与三个源码摘要更新，device 复核中 `src/root/uart/main.rs` 的 `reviewed_sites` 行号随首行注释顺移；`kernel-unsafe-inventory.json` 中该文件条目重扫。刷新只针对"记录摘要等于 main 上同一输入摘要"的条目，不匹配者按既有漂移保留。
- 迁移映射 `docs/conventions/migration.md`：793 行（7 行 moved，786 行 pending）；README、CONTRIBUTING、AGENTS 指向约定、索引与 `cargo xtask check`，CONTRIBUTING 的手工命令清单由入口说明取代。

### 验证

- `cargo xtask check --skip-python` PASS：format 1.4 s、clippy-host 0.2 s、clippy-xtask 0.1 s、test-host 2.4 s、test-xtask 0.9 s、user-images 9.2 s、clippy-target 13.2 s、docs 0.8 s；提交后复跑的收据 `artifacts/validation/20261026T052711Z/summary.json`，SHA-256 `77915d02b5b76f99fe143796b6b0db25cdb7d29a5f570963fdb218bfa93e1f8f`，`head` 为本批提交、`dirty=false`。
- 完整 Python 主机测试（`unittest discover`，含迁移后的模块）：3,152 项，569 s，FAILED (errors=1)；唯一错误与迁移前基线相同，迁移后的 `tests/host/services/test_uart_service.py`（4 项）与 `tests/host/runtime/test_runtime_audit_closure.py`（8 项）全部通过，直接运行与 discover 两种方式均可。迁移前同一分支基线：3,152 项，668 s，1 个错误（`test_feature_gate.FeatureGateTests.test_all_actual_registered_body_grammars_are_admitted`，`scripts/check-feature.py` 的 body grammar 要求），为 main 既有。
- 并发复核：22 份清单中 20 份 `BINDINGS_VALID`；`concurrency-serial-policy-review` 与 `concurrency-supervisor-review` FAIL 于 main 既有漂移：它们记录的 architecture／serial-ipc／device／resource／vm 复核摘要与 main 上的版本不符（56a5381 合并后未刷新），本批未改写。
- unsafe 清单：`check-unsafe-inventory.py` FAIL 于 main 既有漂移：`src/user/context_switch.rs`、`src/user/parallel.rs` 变化及 `src/user/parallel/threads/fault.rs` 未分类，均来自 56a5381；清单上次更新为 2b0fb4b（2026-10-13）。本批刷新的 uart 条目正确。
- `git diff --check` 通过。未运行 QEMU、Pi 5、`--firmware` 或任何归档源码的构建与执行；`formal_acceptance=false` 不变。

## 剩余范围与恢复

- 批量迁移按大类分批，建议顺序 services → kernel → platform → runtime → python → lean；每批：移动与重命名、元数据与章节、源码反向标注、级联重固定（含 REVIEWED 校验器与运行时／engine 契约的 `local_inputs`）、`--sources` 重算、迁移映射更新、本记录追加一节。runtime／python 大类的记录绑定运行时契约，须在 `work/python-source-bootstrap` 五个提交合入 main 之后开始。
- main 既有漂移需单独修复：supervisor／serial-policy 复核清单、unsafe 清单、`test_feature_gate` 错误；本批不借迁移掩盖。
- 旧工具清点后以注解标签归档并写 `docs/archived-tools.md`；完成后全部源码文件带标注、`tests/` 与 `scripts/` 平铺文件清零、`docs/testing.md` 并入约定。
- 恢复：本批全部在一个提交内，回退即恢复旧布局；受影响清单的摘要随之回退。
