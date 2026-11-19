# 2026-10-26：system/M20/T02 并行文档与宿主测试批次（T02 第九批）

- 日期/时区：2026-10-26（America/Los_Angeles）。
- Task / Milestone：`system/M20/T02`（套件与主机测试替换），依据 [ADR-0013](../../../../docs/decisions/0013-system-rust-test-tooling.md)；续 [T02 第八批](2026-10-26-m20-t02-parallel.md)。
- 工作状态：IN PROGRESS（parallel 七份旧文档与五个 `test_parallel_*_protocol.py` 宿主测试的职责已由功能文档与 Rust 测试承担；`channel_baseline`／`channel_experiment`、`qemu_full_ram`、`kernel_serial`／`qemu_kernel_serial` 与其余 `tests/test_*.py` 尚未改写）。
- 验证结果：QUALIFIED（宿主检查 PASS；重建三个 SMP 镜像后全部 14 种工作负载双跑一致；完整 Python 主机测试 3,211 项仅含 main 既有的一个 `test_feature_gate` 错误）。
- 此次范围与完成条件：`docs/parallel-{reservations,lending,loan-stop,protocols,retirement,publication,threads}.md` 七份旧文档改写为 `system.kernel.parallel-{reservations,lending,protocols,retirement,threads}` 五份功能文档（loan-stop 并入 lending，publication 并入 retirement），`test_parallel_{reclaim,reuse,thread_cancel,thread_fault,threads}_protocol.py` 及 saturation／lending／loan-stop 协议测试移植为 `tools/tests/kernel/parallel_{reservations,lending,retirement,threads}.rs` 四个宿主测试模块；15 处 `//! Feature:` 标注；链接改指；迁移映射与索引重生成。
- 仓库/分支/精确提交：casxi-system `work/m20-t02-parallel-docs`，从 `main@b2c239b` 派生，提交 `ade1e6d`，PR #25 按用户授权在检查通过后由代理合入 `main@16ab2a6`；casxi-build `docs/system-m20-t02-parallel-docs`。

## 代理决定（本批）

- 七份旧文档合并为五份功能文档：`parallel-loan-stop.md` 作为 `parallel-lending.md` 的 "Remote stop of a borrowed service" 一节，`parallel-publication.md` 作为 `parallel-retirement.md` 的原生工作负载一节，外部链接改指对应锚点；`parallel-protocols.md` 只列源内 `src/smp/**/tests.rs` 为测试、不列套件（协议本身由 `kernel/parallel` 套件间接覆盖，文档的 `related` 指向 parallel-dispatch）。
- 宿主测试按文档分组而非按 Python 文件一一对应：`parallel_reservations.rs`（budget／saturation 协议）、`parallel_lending.rs`（loan／loan-stop 协议）、`parallel_retirement.rs`（reclaim／reuse 协议）、`parallel_threads.rs`（threads／thread-cancel／thread-fault 协议）；每个 `### exN` 对应一个 `exN_` 测试函数，断言集合与 Python 测试逐项对应（仅把 `assertRaises(RuntimeError)` 落为 `is_err()`，已知消息处断言精确文本）。
- 15 处源码标注与 4 处测试重命名使三个 SMP 构建清单失效，按第八批先例通过 heavy.sh 重建三个镜像（probe 7 s、kernel 9 s、scheduler 15 s 增量），然后重跑全部 14 种工作负载的双跑（每种 Rust 先、Python 后），不只重跑受标注模块影响的 11 种。
- `parallel-protocols` 文档的四个示例由源内单元测试承担：把 `src/smp/tests.rs` 中的三个测试与 `src/smp/stop/tests.rs` 中的一个测试按文档检查的 `fn exN_` 约定加前缀重命名（函数体不变），三份复核清单（concurrency／concurrency-parallel／concurrency-safe-consumers）中引用这些函数名的 `anchor` 随之更新为新名；22 份清单重新校验后除 main 既有的 serial-policy／supervisor 两份外全部 `BINDINGS_VALID`。
- unsafe 清单重扫后仍有 main 既有的 3 项问题（`src/user/context_switch.rs` 与 `src/user/parallel/threads/probe.S` 摘要漂移、`src/user/parallel/threads/fault.rs` 未分类），三者本批均未改动（最后改动于 `56a5381`）。

## 实际操作与证据

### 工具 crate（`casxi-tools`）

- 新增 `tools/tests/kernel/parallel_reservations.rs`（ex1–ex2）、`parallel_lending.rs`（ex1–ex3）、`parallel_retirement.rs`（ex1–ex4）、`parallel_threads.rs`（ex1–ex5）；套件代码无改动。
- `cargo clippy -p casxi-tools --all-targets -D warnings` 无告警；`cargo test -p casxi-tools`：单元 28、`kernel` 102（新增 14）、`services` 44、`platform` 9、`runtime` 10 全部通过。

### 功能文档

五份新功能文档 `docs/features/kernel/parallel-{reservations,lending,protocols,retirement,threads}.md`；七份旧文档删除；concurrency-contract／kernel-state／testing／features/kernel/{memory,threads,parallel-dispatch}／README 的链接改指；15 处 `//! Feature:`（`src/smp/{budget,ownership,stop,wake,retirement,publication}.rs`、`src/smp/transaction/mod.rs`、`src/user/parallel/{budgets,loan_stop,stops}.rs`、`src/user/parallel/ipc/lending.rs`、`src/user/parallel/{saturation,reclaim,reuse,threads}/mod.rs`）；复核清单刷新 56 个源码摘要、移位 17 个 reviewed_sites、更新 3 个 anchor（10 份清单），unsafe 清单重扫 6 份源码摘要。

### 双跑比对

重建后的 `artifacts/smp-scheduler/casxi-smp-scheduler.elf`，先 Rust 后 Python：

| 工作负载 | 用例数 | Rust 收据 | Python 收据 | 结果 |
| --- | --- | --- | --- | --- |
| `默认` | 18 | `artifacts/qemu-parallel/20261026T193619.078532Z` | `artifacts/qemu-parallel/20261026T193632.753438Z` | 双 PASS；确定性差异 0、形状差异 0，4086 个叶子类型一致 |
| `--cancel` | 12 | `artifacts/qemu-parallel/20261026T193644.404201Z` | `artifacts/qemu-parallel/20261026T193655.809278Z` | 双 PASS；确定性差异 0、形状差异 0，3252 个叶子类型一致 |
| `--ipc` | 18 | `artifacts/qemu-parallel/20261026T193705.387934Z` | `artifacts/qemu-parallel/20261026T193719.879693Z` | 双 PASS；确定性差异 0、形状差异 0，4284 个叶子类型一致 |
| `--lending` | 18 | `artifacts/qemu-parallel/20261026T193731.765134Z` | `artifacts/qemu-parallel/20261026T193746.364675Z` | 双 PASS；确定性差异 0、形状差异 0，4536 个叶子类型一致 |
| `--loan-stop` | 12 | `artifacts/qemu-parallel/20261026T193758.441231Z` | `artifacts/qemu-parallel/20261026T193809.751630Z` | 双 PASS；确定性差异 0、形状差异 0，3504 个叶子类型一致 |
| `--loan-return-race` | 12 | `artifacts/qemu-parallel/20261026T193819.025007Z` | `artifacts/qemu-parallel/20261026T193830.050695Z` | 双 PASS；确定性差异 0、形状差异 0，3504 个叶子类型一致 |
| `--saturation` | 18 | `artifacts/qemu-parallel/20261026T193839.372323Z` | `artifacts/qemu-parallel/20261026T193923.796643Z` | 双 PASS；确定性差异 0、形状差异 0，5058 个叶子类型一致 |
| `--reclaim` | 18 | `artifacts/qemu-parallel/20261026T194005.754723Z` | `artifacts/qemu-parallel/20261026T194020.550296Z` | 双 PASS；确定性差异 0、形状差异 0，4590 个叶子类型一致 |
| `--reuse` | 18 | `artifacts/qemu-parallel/20261026T194032.715856Z` | `artifacts/qemu-parallel/20261026T194048.100618Z` | 双 PASS；确定性差异 0、形状差异 0，6120 个叶子类型一致 |
| `--threads` | 18 | `artifacts/qemu-parallel/20261026T194100.999475Z` | `artifacts/qemu-parallel/20261026T194115.764280Z` | 双 PASS；确定性差异 0、形状差异 0，4824 个叶子类型一致 |
| `--thread-fault` | 18 | `artifacts/qemu-parallel/20261026T194128.057649Z` | `artifacts/qemu-parallel/20261026T194143.030290Z` | 双 PASS；确定性差异 0、形状差异 0，5238 个叶子类型一致 |
| `--thread-cancel` | 18 | `artifacts/qemu-parallel/20261026T194155.294814Z` | `artifacts/qemu-parallel/20261026T194210.171865Z` | 双 PASS；确定性差异 0、形状差异 0，5238 个叶子类型一致 |
| `--threads-cancel` | 12 | `artifacts/qemu-parallel/20261026T194222.505603Z` | `artifacts/qemu-parallel/20261026T194235.336231Z` | 双 PASS；确定性差异 0、形状差异 0，4332 个叶子类型一致 |
| `--threads-fault` | 12 | `artifacts/qemu-parallel/20261026T194246.364225Z` | `artifacts/qemu-parallel/20261026T194259.274617Z` | 双 PASS；确定性差异 0、形状差异 0，4608 个叶子类型一致 |

全部 14 种工作负载在同一重建镜像上双跑，每例约 1 s，每侧每种 12 或 18 例；比对使用第八批的 `parallel` 形状集（随机代、`patch`／`snapshots`／`ipi` 与各收据子树按形状比对，`sources`／`validators`／`build_sha256`／`elf_sha256`／`qemu_sha256`／`layout`／`scope` 与全部确定性字段逐值比对），`python`→`tool` 块为唯一结构差异。

### 迁移映射与索引

824 行：71 moved（新增七份）、1 rewritten、752 pending；`docs/features/README.md` 重生成（43 份功能文档），`cargo xtask docs check` PASS。

### 验证

- `cargo xtask check --skip-python` PASS（收据 `artifacts/validation/20261026T194400Z/summary.json`，`sha256 55b4e88d…`，`head=ade1e6d`，`dirty=false`；十步全部 0）。三个 SMP 镜像重建与宿主检查均通过 heavy.sh（slot 1）；短检查与双跑按先例直接运行。
- 完整 Python 主机测试（`unittest discover`）：3,211 项，434 s，仅 main 既有的 `test_feature_gate.FeatureGateTests.test_all_actual_registered_body_grammars_are_admitted` 一个错误（与第一至第八批相同）。
- `cargo xtask docs check` PASS；`git diff --check` 通过；未运行 Pi 5、`--firmware`；`formal_acceptance=false` 不变。

## 剩余范围与恢复

- T02 余项：`channel_baseline`／`channel_experiment`、`qemu_full_ram`、`kernel_serial`／`qemu_kernel_serial` 与全部 `tests/test_*.py` 主机测试；每批双跑一致后删除对应 Python 并记 `rewritten`。
- 回退：本批为一个提交；回退后旧文档、复核清单与 unsafe 清单随之恢复；重建的 SMP 镜像为产物。
