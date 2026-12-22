---
kind: maintenance
date: 2026-12-22
resolves: [OD-D658]
---

# 2026-12-22：写 Rust 时，正在写的 crate 可以在本机编译（OD-D658）

- 日期/时区：2026-12-22（America/Los_Angeles；时刻写 UTC）。
- 执行：项目会话改，分支 `koine/maint-od-d658`，基点 koine@`c4254711`。不对应任务行、不占活动位、不计预算；不写计划变更记录与 ADR（不改任务行、判据、分母、预算与推进队列）。

## 依据

- **负责人的决定 OD-D658**（项目组工件目录 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261222T1727Z.json`，SHA-256 `d4e61a8fcca3e0da5eeb4bfc3bb37a35ff65b704ff543cd835476bfb6631cb33`，第 4 题；台账 `decision.open` seq 8725，`decision.answer` seq 8729）：写 Rust 时正在写的 crate 可以在本机编译检查、跑点名的单个测试的例外，推广到所有写 Rust 的项目（选的是推荐项；另一项为“只许 krepi”）。
- 起因是负责人先前在 krepi 项目会话中的回答（项目组工件目录 `krepi/answers/owner-answers-krepi-592.json`，SHA-256 `31126563a27992a94396f1f0e2ebd3e124ead384aef5a0fba29b9f79ec5b8b76`，第 1 题，不登号），那时只对 krepi 说。
- 它是 [OD-D648](2026-12-22-od-d648-ci-only.md)“CI 会跑的检查不在本机跑”的第二个例外；第一个是写 Lean 时的 OD-D652，文字不变，只并列。

## 改了什么

- [跟踪约定](../../../docs/governance/tracking.md#一次工作的记录流程)“检查以 CI 为准”一条的末项改为两个例外并列，加写 Rust 的一条；该节导言写明第六条的来源处加 OD-D658。
- 项目组 `AGENTS.md`（不在仓库中）“重任务”一节的同一条由项目会话同改。

不改的：`tools/heavy/README.md` 与各实现仓库自己的文档，同 OD-D648 的维护记录“不改的”一节。

## 检查

本机只跑 `git diff --check` 与 `ledger:write id verify`；其余以 PR 上的 CI 为准，运行号写在 PR 正文。项目会话自审，不另派审查（[koine 交付计划](../../../plans/koine.md#任务行与执行) 的“审查”一条）。
