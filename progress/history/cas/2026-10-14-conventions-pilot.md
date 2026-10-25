# 2026-10-14 CAS 文档与测试约定落地与试点

用户确认按计划开始执行：先完成两项约定（cas/0.5/F10/T00、cas/0.5/F11/T00）与 `xtask` 骨架（cas/0.5/F11/T01），再以两个功能做全流程试点（cas/0.5/F10/T01–T02）。本记录是执行记录；约定设计见 [CAS 功能文档与测试约定](../../../docs/governance/cas-documentation-and-testing.md)。

## 范围

- 仓库与分支：casxi-cas 的 `chore/doc-test-conventions`，基于 `main` 的 `9d14d31`（包版本 0.4.0）。提交 `4f39582`（约定与 `xtask`）、`d7a1bd6`（试点）、`2988513`（别名检查），已推送并开 [PR #11](https://github.com/erthoaers/casxi-cas/pull/11)，尚未合并。
- 约定：`docs/conventions/documentation.md` 与 `docs/conventions/testing.md`，`CONTRIBUTING.md` 改以 `cargo xtask check` 为检查入口，迁移期间保留 `scripts/validate.py`。
- `xtask`：workspace 成员，无依赖。`cargo xtask check [--slow]` 依次运行格式、Clippy、debug 测试、文档测试、release 测试、基准构建与文档检查，首个失败即停止，在 `artifacts/validation/<UTC 时间>/` 写出各步日志与绑定 Git 提交、dirty 状态和 rustc、cargo 版本的 `summary.json`。`cargo xtask docs check|index|find` 实现元数据、路径、公开项、命令、测试、定理、章节、用例与测试对应、本地链接与锚点、目录一致性的检查，目录生成与反向查找。
- 试点：`cas.core.context` 与 `cas.algebra.factorization` 两份功能文档；`src/context.rs` 与 `src/factorization.rs` 及其三个子模块加 `//! Feature:` 标注；新增 `tests/core` 与 `tests/algebra` 两个按大类合并的测试 crate，各 11 项测试，按 examples、constructions、properties、boundaries、resources 分组。旧的 `tests/factorization.rs` 保留，迁移完成前新旧并行。

## 结果

- 2026-10-14 在 macOS、rustc 1.99.0 上，提交前的工作树运行 `cargo xtask check`：七步全部通过，用时约 6 分 40 秒，其中 release 测试约 333 秒。收据在本机 `artifacts/validation/20261014T090501Z/`，属 Git 忽略目录，不作为备份。
- 对试点文档人为引入未知公开项、未知命令、章节错序、用例编号无对应测试与失效链接，`cargo xtask docs check` 逐项报告并以失败退出；恢复后通过。
- 功能文档的元数据不含里程碑编号，以符合 casxi-cas 不出现规划编号的规则；约定设计页同步删除该字段，改由本仓库在计划与状态页写出功能 ID。

## 未覆盖项

- `cargo xtask check` 与 `validate.py --functional-only` 的结果尚未逐项对照（cas/0.5/F11/T01 的验收条件之一）。
- 文档检查只报告源码标注覆盖率（5/166），"每个公开模块属于某个功能"留待 cas/0.5/F10/T05 改为强制。
- 没有建立 Lean 工程，两份文档的 `theorems` 均为 `none`。
- 没有同步 Linear。

## 补充：与 `validate.py` 的对照与迁移映射（同日）

用户批准合并 PR #11 并继续；代理执行 `gh pr merge` 时被自动权限检查以"未经审查合并"拒绝，PR 保持未合并，由用户处理。随后在同一分支上继续：

- 对照 `validate.py --functional-only` 的步骤，`xtask check` 补上 `clippy --all-features`（提交 `0bcdd6c`）、根目录与 `docs/` 下全部 Markdown 的本地链接与锚点检查（同一提交；比原脚本多查锚点），以及 release 测试的 `--workspace`（`8bdd199`）。
- 在 `a0b300b` 的干净工作树上先后运行两个入口，均通过：`cargo xtask check` 八步通过，收据 `artifacts/validation/20261014T092454Z/`；`validate.py --functional-only` 全部步骤通过且 `source_unchanged` 为真，收据 `artifacts/validation/20261014T092547.796890Z/`。debug 测试：`xtask` 494 项加文档测试 8 项，等于 `validate.py` 的 500 项加 `xtask` 自身 2 项；release 同样对应。
- 第一次对照运行中，`validate.py` 各步骤均通过，但因运行期间新增了迁移映射文档而 `source_unchanged` 为假、结果判为 FAILED；该次结果不作为证据，以上述重跑为准。
- `validate.py` 独有、`xtask` 不覆盖的步骤：25 个 Python 夹具生成器的 `--check`、脚本自测、`nonlinear-resource-examples`、矩阵 PTY（debug 与 release），以及 `cargo test` 顺带执行的无 harness 基准。它们分别由 cas/0.5/F11/T03（终端用例）、T04（外部参考与夹具）与 T06（归档）处理；基准按约定只编译不运行。
- 迁移映射（cas/0.5/F10/T03，提交 `a0b300b`）：`docs/conventions/feature-migration.md` 为 53 份旧文档逐份给出去处，拟定 48 个功能 ID 及其主要模块（所引路径均存在）；`architecture.md`、`semantics.md` 与 `numerical-backends.md` 保留为非功能文档，13 份性能、发布与外部参考文档随工具归档，`supported-scope.md` 由生成的功能目录替代，`validation.md` 拆入各功能的 Verification 章节；无文档的功能与重复内容列明。

用户随后再次批准合并，PR #11 以合并提交 `45c34a4` 进入 casxi-cas 的 `main`；上述任务据此记为 COMPLETE。
