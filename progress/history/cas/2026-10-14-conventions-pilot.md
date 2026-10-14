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
