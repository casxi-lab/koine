---
kind: plan-change
date: 2026-11-26
task: krepi/0.1/V00/T15
tasks: [krepi/0.1/V00/T15]
baseline: [koine@5f304da8, krepi@162103f]
---

# krepi 0.1 计划变更（2026-11-26）：krepi/0.1/V00/T15 批 1 加入快速线 check 作业时限的临时处置

- 日期/时区：2026-11-26（America/Los_Angeles）。
- 性质：负责人批准的计划变更（TS-06），在已开工任务 `krepi/0.1/V00/T15` 的交付物末尾加一项；判据、分母、不含、依赖与预算不变。只记录负责人决定，按 TS-03 不计入任何任务预算，不另写 ADR。改动与读法登记在 [旧编号对照](../../../plans/krepi-id-migration.md#krepi01v00t15-批-1-中的计划变更2026-11-26)，以那一节为准。
- 依据：
  - krepi #76（批 1 的 PR 1）在 head `34c3963` 上，快速线 `cargo xtask check` 作业（运行 45876046093）跑到 17 min 13 s 时在作业时限 17 min 处取消；测试一步已打印 `check passed`，之后的 QEMU 启动套件也已打印 `PASS`，0.02 s 后作业到时限被取消、该步记为 cancelled，required 的 `cargo xtask check` 与 `check summary` 因此失败。同一作业在 main `162103f` 上为 16 min 37 s，在 krepi #75 上为 16 min 46 s；本 PR 加了 14 个测试（测试一步只多 5 s），多出的约 36 s 主要在拉镜像（1 min 57 s → 2 min 18 s），QEMU 启动套件每次约 6 min。这是发现登记 [KD-267](../../projects/krepi-0.1.md#发现登记) 所述的情形（作业约为时限的 98%）。
  - 负责人第 57 项（2026-11-25）：KD-267 等真的超时、PR 合并不了时再停下问。
  - 负责人第 87 项（2026-11-26）：选“临时调时限：check 19 min，summary 1 min”（非推荐项；推荐的是照 KD-267 的建议归属经计划变更另立 S 级提速行，PR 1 等它合并；未选：先看重跑），链长仍为 20 min，不改 `xtask/src/check/ci.rs` 的规则，经一次小计划变更放进 `krepi/0.1/V00/T15`，在 PR 1 中改。
  - “第 n 项”指项目组工件目录 `artifacts/krepi/v01-t01/owner-answers.md` 中的回答（不入库）。
- 基线：koine main@`5f304da8`；krepi main@`162103f`，PR 1 的分支 `formal-lanes-static`。

## 变更

| 位置 | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| P:386 交付物 | 末项为 KD-269 的改正 | 末尾加 KD-267 的临时处置：krepi `.github/workflows/check.yml` 中 `cargo xtask check` 作业的时限 17 → 19 min、截止 12 → 14 min，`check summary` 3 → 1 min，PR 线的最长链仍为 20 min | 负责人第 87 项 |
| 开工记录末尾 | — | 追加一节：一句摘要并链接旧编号对照该节 | 同上 |
| 状态页“下一步”第 2 项、KD-267 的建议归属 | — | 写入这一临时处置；KD-267 仍为 OPEN，承接任务“—” | 同上 |

krepi 一侧的改动在 PR 1 的提交 `acf4710`（`ci: give the check job 19 minutes and its summary 1`）与 `6d07891`（`docs/conventions/testing.md` 中对应的一句改为 14 min of 19）：作业 `check` 的 `timeout-minutes` 19，它的 `deadline.sh` 截止 14 min（拉镜像的 3 min 之后、作业时限前 2 min，照 `ci.rs` 的截止规则），作业 `summary` 的 `timeout-minutes` 1；`ci.rs` 的 `PULL_REQUEST_LIMIT`（20）与它的测试不改，本机经 `heavy.sh --short` 运行 `cargo test --manifest-path xtask/Cargo.toml -- check::`，87 个测试通过。在 head `acf4710` 上，CI 的这一作业用了 16 min 31 s，通过（运行 45882286189）。

## 旧新对照

无（不增减编号）。

## 需负责人知悉

- 余量：新时限下作业约有 2 min 余量（以 16 min 40 s 到 17 min 13 s 计）。之后每个 krepi PR 的 head 与合并后 main 的推送运行仍照 KD-267 读这个时长；快速线的提速仍待另立任务行（KD-267 的建议归属不变）。
- 本 PR 开着时 Koine 0.2 的拆分 PR 不合并（负责人第 70 项 (c)）。

## 核对

见本 PR 正文：check-docs、`scripts/check_krepi_stages.py`、`git diff --check`、`--worktree` 数据包的活动位核对与 1 名核对者的结论。
