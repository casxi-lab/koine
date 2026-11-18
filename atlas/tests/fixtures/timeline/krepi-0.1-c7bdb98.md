# krepi 0.1 阶段：当前状态

- 更新时间：2026-11-11（America/Los_Angeles）。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| krepi/0.1/F00 | IN PROGRESS | NOT RUN | 仓库与工程基座；T00–T03、T06–T08 已关闭，T04、T05 未开工 |
| krepi/0.1/F01 | IN PROGRESS | NOT RUN | 架构与安全基线（决策）；T00–T03、T06 已关闭（ADR-0020–ADR-0022、ADR-0034、ADR-0035），T04、T05、T07 未开工 |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| krepi/0.1/F00/T03 | COMPLETE | PASS | D1–D6 均已勾选；krepi #8 `02d9ef4`、#9 `30ef0be`、#11 `93473d1`；QEMU 运行器在 CI 的 QEMU 8.2.2 上通过；见 [关闭记录](../history/krepi/2026-11-06-f00-t03-close.md)、[开工记录](../history/krepi/2026-11-05-f00-t03-start.md) |
| krepi/0.1/F00/T04 | BLOCKED | NOT RUN | 队列第 23 位；负责人暂停（2026-11-10）：`kyto/0.1/H00` 的关闭记录合入前不开工、不占活动位；解除条件：该记录合入（[计划变更](../../plans/krepi-id-migration.md#拆分-krepi01f00t04-的计划变更2026-11-10)）；需要 Pi 5、继电器与 TFTP 主机（TS-11）；夜间 HIL 的固定维护人是负责人，夜间 FAIL、实验台故障、拒绝运行或收据不作证据时登记发现，在下一个工作会话内分派 |

## 版本检查点

任务集、检查点门与标签规则见 [0.1 阶段计划](../../plans/krepi-0.1.md#版本检查点)；各任务的进度只看上文的任务状态行。检查点门满足并打标签后，标签列写标签与它指向的提交，收据列链接 casxi-build 的检查点记录。

| 版本（标签） | 标签 | 收据 |
| --- | --- | --- |
| `v0.1.0-dev.1` | 未打 | — |
| `v0.1.0-dev.2` | 未打 | — |
| `v0.1.0-dev.3` | 未打 | — |
| `v0.1.0-dev.4` | 未打 | — |
| `v0.1.0` | 未打 | — |

## 待负责人决定

| 编号 | 待决定事项 | 涉及任务 | 决定前的处理 |
| --- | --- | --- | --- |
| OD-K02 | 构建系统与固定工具链版本（原 OD-06）：是否引入 Nix、Docker 等新构建系统；rustc、Clang、lld 与 QEMU 固定的版本 | `krepi/0.1/F00/T01` | 用开工时使用的版本固定，沿用 Cargo 与 `cargo xtask`，不引入新构建系统；清单按宿主分列（CI 为 linux-aarch64，本地为 darwin-arm64）；负责人决定的版本与之不同时以计划变更调整。形式化工具的版本不在本项，见 `krepi/0.1/V00/T00` |
| OD-K05 | Linear：恢复同步，还是在跟踪约定里明确停用 | — | 不向 Linear 写入 krepi 编号，状态只以本页为准 |

## 发现登记

| 编号 | 日期 | 发现 | 建议归属 |
| --- | --- | --- | --- |
| KD-27 | 2026-11-05 | kosmo 的 `xtask/src/receipt.rs`（`krepi/0.1/F00/T02` 建立）手写 JSON 写出；按 2026-11-05 的决定（宿主工具用成熟 crate），宜改用 `serde_json`，与 krepi 一致。kalyx 的同一文件已由 kalyx #26（合并 `a9e8382`，`kalyx/0.2/V00/T00`）改用 `serde_json`（kalyx `xtask/src/receipt.rs:16`、`xtask/Cargo.toml:46`@`a9e8382`，只读 `gh api` 核对；[kalyx 关闭记录](../history/kalyx/2026-11-10-v00-t00-close.md)、[V00/T06 关闭记录](../history/krepi/2026-11-10-v00-t06-close.md)） | `kosmo/0.1/F00/T04` D5（`receipt.rs` 改用 `serde_json`，[随附变更](../../plans/krepi-id-migration.md#随-kosmo-长期规划的随附变更2026-11-09)） |
| KD-38 | 2026-11-07 | Aeneas@`4acbb6d` 的 Lean 库声明 15 条公理，其中 6 条是原生判定公理：5 个 `bv_mod_size` 引理各 1 条（`bv_tac` 经化简集合用到这些引理），库内 1 个测试（`StepArraySpec` 的 `const_array_spec`）1 条；目标证明用到 `bv_tac` 或这些引理时，基础轮的审计拒绝，直到 `tcb.json` 决定怎样分类库中的原生判定（[批 4 记录](../history/krepi/2026-11-07-v00-t00-batch4.md)） | 负责人 2026-11-08 决定（OD-K18）：0.1 的目标证明可以用 `bv_tac` 与这些引理；第一个用到它们的目标在登记 PR 中把这 6 条写进 `tcb.json`（带 `spec` 标签，按 [ADR-0023](../../docs/decisions/0023-krepi-proof-gate.md) G-47 审查），`krepi/0.1/V00/T10` D1 只冻结它们的分类（[计划变更](../../plans/krepi-id-migration.md#01-计划变更2026-11-08)） |
| KD-72 | 2026-11-09 | kosmo 的长期规划（[ADR-0033](../../docs/decisions/0033-kosmo-long-term-plan.md)）之后，krepi 仓库的公开文字仍有 4 处把显示与输入栈写在 krepi，或把 kosmo 写成 UI 与外壳（@`8fe0bee`）：`docs/architecture.md:18` 的 EL0 服务清单写 “job service, display and input services, device drivers”，`:902–904` 的待决问题写 “the GUI, display and input stack with its rendering path, and the”；`README.md:138` 写 “The user interface and graphical shell”，`AGENTS.md:4` 写 “reusable UI and the graphical shell to kosmo”；krepi #33（`krepi/0.1/F01/T03` 的 D6）没有改架构页这两处，它们在 `18811e6` 为 :19 与 :1235–1237（[关闭记录](../history/krepi/2026-11-10-f01-t03-close.md)）。`docs/domains/README.md` 原有的 :34、:67 两处已由 `krepi/0.1/F02/T04` 改写（krepi #32，[关闭记录](../history/krepi/2026-11-10-f02-t04-close.md)）；kosmo 一侧登记为 [kosmo 发现登记](kosmo-0.1.md#发现登记) 的 UD-25 | `docs/architecture.md:902–904` 一条：`krepi/0.1/F01/T04` D6（按其 ADR 改写，D6 的范围不变）；其余 3 处由下一个开工时改动这几页的 krepi 任务在开工记录中纳入或拒绝：EL0 服务清单写显示与输入设备服务，kosmo 的称呼改为 desktop environment and GUI framework；`docs/architecture.md:18`：`krepi/0.1/F01/T03` 开工时不纳入（[开工记录](../history/krepi/2026-11-09-f01-t03-start.md)读法第 10 条）；`krepi/0.1/V00/T06` 开工时同样不纳入这一行（@`18811e6` 为 :19，[开工记录](../history/krepi/2026-11-10-v00-t06-start.md)） |
