---
kind: plan-change
date: 2026-12-11
tasks: [krepi/0.1/V03/T01, krepi/0.1/V07/T01, krepi/0.1/V10/T01]
baseline: [koine@6a615cbb]
resolves: [KD-346]
reviews: [{round: 1, role: review, commit: koine@cf665939, verdict: changes, sha256: f93dd51408ba02b81fe0afb60db5a30cd02f768a202b26952881600143b5f5f7}, {round: 1, role: verify, commit: koine@02260138, verdict: pass, sha256: 2945d1dce6910257bfcaebd6dc0676de913842f0f2fce4a7d30b9473a3404f5b}]
---

# 计划变更记录：三个精化行的 PR 预算（OD-K64）

- 日期/时区：2026-12-11（America/Los_Angeles）。
- 性质：负责人批准的计划变更（TS-06），处置 KD-346。只改 `krepi/0.1/V03/T01`、`krepi/0.1/V07/T01`、`krepi/0.1/V10/T01` 的预算格；交付物、验收依赖、判据、不含、完整门与陈述审查的上限都不改，推进队列与“下一步”也不改。另在状态页 KD-347 一行记下负责人对补充读法的认可。单独一个 koine PR，不计任何任务的预算（TS-03）。
- 依据：
  - 负责人 `krepi-385` 第 1 题（OD-K64，选“调整三行预算”，推荐项）：`krepi/0.1/V03/T01` 由 ≤3 改为 ≤4（证明 PR 与登记 PR 分开），`krepi/0.1/V07/T01`、`krepi/0.1/V10/T01` 由 ≤4 改为 ≤5，其余各行不改。计划变更另起，经负责人批准后，在 `krepi/0.1/V03/T01`、`krepi/0.1/V05/T00`、`krepi/0.1/V06/T00`、`krepi/0.1/V07/T00` 开工之前合入。依据是 [V02/T03 关闭记录](2026-12-11-v02-t03-close.md)“负责人的决定”第 1 项与 [表 DV](../../data/krepi-0.1/v02-t03-deviation.tsv) 的 EN01、EN10、EN16。
  - 规模：[交付计划](../../../plans/krepi.md#任务行与执行)“预算”一条定 M 不超过 4 个 PR、L 不超过 8 个。所以 `krepi/0.1/V07/T01`、`krepi/0.1/V10/T01` 的 ≤5 PR 要由 M 改为 L。这是 ≤5 的直接结果，没有另外的决定。完整门 ≤2 次是形式化任务的默认值，与规模无关，不变。
  - 负责人 `krepi-386` 第 2 题（选“认可补充读法”，推荐项）：KD-347 中 `krepi/0.1/V00/T11` 先于 V04/T01–V07/T01 关闭开工时的读法，见关闭记录“负责人的决定”第 2 项。
  - 负责人 `krepi-387`（选“批准，核对后合并”，推荐项）：照 TS-06 批准本变更，题中写明 `krepi/0.1/V07/T01`、`krepi/0.1/V10/T01` 由 M 改为 L。OD-K64 定的是改什么，这一题是批准。
  - 回答文件在项目组工件目录 `artifacts/krepi/answers/`，不入库：`owner-answers-krepi-385.json`（SHA-256 `108bd8e2…`）、`owner-answers-krepi-386.json`（`fe144213…`）、`owner-answers-krepi-387.json`（`5c87fe75…`）。
- 基线：`koine@6a615cbb`。

## 变更

| 位置 | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| [V03 阶段计划](../../../plans/krepi-0.1-v03.md) `krepi/0.1/V03/T01` 的预算格，PR 一项 | M；≤3 PR（陈述 PR 1 个，证明与登记 PR 1 个，ADR-0022 通道 (b) 的改写 PR ≤1 个） | M；≤4 PR（陈述 PR 1 个，证明 PR 1 个，登记 PR 1 个，ADR-0022 通道 (b) 的改写 PR ≤1 个；由 ≤3 改为 ≤4，负责人 2026-12-11 定，OD-K64，见计划变更记录） | OD-K64，`krepi-387` |
| [V07 阶段计划](../../../plans/krepi-0.1-v07.md) `krepi/0.1/V07/T01` 的预算格，规模与 PR 一项 | M；≤4 PR（陈述 PR 1 个，证明 PR 与登记 PR ≤3 个） | L；≤5 PR（陈述 PR 1 个，证明 PR 与登记 PR ≤4 个；由 M、≤4 改为 L、≤5，负责人 2026-12-11 定，OD-K64，见计划变更记录） | OD-K64，`krepi-387` |
| [V10 阶段计划](../../../plans/krepi-0.1-v10.md) `krepi/0.1/V10/T01` 的预算格，规模与 PR 一项 | 同上一行 | 同上一行 | OD-K64，`krepi-387` |
| 三行的状态行（[V03](../../projects/krepi-0.1-v03.md)、[V07](../../projects/krepi-0.1-v07.md)、[V10](../../projects/krepi-0.1-v10.md)） | 未开工 | 未开工；预算改为 ≤4 PR（V03/T01），或 L、≤5 PR（V07/T01、V10/T01），链接本记录 | — |
| [状态页](../../projects/krepi-0.1.md#已处置) KD-346 | OPEN | RESOLVED，写明处置，移入“已处置” | OD-K64，`krepi-387` |
| [状态页](../../projects/krepi-0.1.md#已决定) OD-K64 的“记入” | 关闭记录 | 关闭记录，计划变更记录 | — |
| 状态页 KD-347 的建议归属 | 末尾写“补充读法，见关闭记录” | 加“负责人 `krepi-386` 认可”并链接本记录 | `krepi-386` |

预算格中完整门（≤2 次）与陈述审查（≤3 轮）两项都不改。`krepi/0.1/V07/T01`、`krepi/0.1/V10/T01` 的“证明 PR 与登记 PR ≤4 个”由表 DV 的 EN10、EN16 来：证明 PR ≤2 个、登记 PR 1 个、改写或改名 PR 0–1 个；改写 PR 计入该行证明与登记 PR 的上限（[ADR-0022](../../../docs/decisions/0022-krepi-extraction-blockers.md) 决策 4 第 3 项）。该项所举“多数行为≤3 个、`krepi/0.1/V03/T01` 只有 1 个”是当时的预算格，与现行的不同（`krepi/0.1/V03/T01` 的改写 PR 已单列），ADR 正文不改。

## 旧新对照

无。

## 核对

- 检查：提交后在改好的 worktree 上带 `--worktree` 重做数据包，抽取器以 0 退出；活动位仍为 `krepi/0.1/F03/T05`、`krepi/0.1/V02/T02`、`krepi/0.1/V05/T00`，没有 `active-slot-mismatch`。`ci-extract` 在以 main 为第一父、树与 head 相同的临时合并提交上跑，以 0 退出，警告与 `extractor-warnings.tsv` 相符。
- 护栏 9（[交付计划](../../../plans/krepi.md#护栏)）：只改预算格，依赖图不变；链深 12、跨里程碑移交 3、BLOCKED 0，与改动前相同。
- 派生处：照 [跟踪约定](../../../docs/governance/tracking.md#编号与变更) 的八类逐类看过。没有新增任务行，只有“预算”一类相关：krepi 没有单列的预算表；交付计划“每版的规模上限（决策 14）”一条的基数 291 是 2026-11-13 的数，阈值在 0.1 阶段门校准时重取，本变更不改它。0.1 各行 PR 上限的合计因本变更加 3，规模为 M 的行少 2 个、L 的多 2 个。其余七类不涉及。
- 审查：级 0（[交付计划](../../../plans/krepi.md#任务行与执行)“审查”一条），1 轮。第 1 轮强复核看 `koine@cf665939`：改后可合并，中 1、低 5，都采纳。R1 请负责人批准本变更，题中写明两行由 M 改为 L（见“依据”）；R2 补本节；R3 OD-K64 的“记入”加本记录；R4 写明“证明 PR 与登记 PR ≤4 个”的构成；R5 归属移进 PR 一项的括注，变更表逐字写；R6 锚点改为“已处置”。报告存在项目组工件目录 `artifacts/krepi/kd346/review/`（`rec-R1.md`，SHA-256 `f93dd51408ba02b81fe0afb60db5a30cd02f768a202b26952881600143b5f5f7`）。
- 确认：第 1 轮确认（轻）看 `koine@02260138`：CONFIRMED，R1–R6 都改好，另有 2 条低级可选意见，都采纳：V1 本节的检查读数以合并前 CI 的 `check` 为准；V2 `reviews` 补本项。报告 `rec-V1.md`（SHA-256 `2945d1dce6910257bfcaebd6dc0676de913842f0f2fce4a7d30b9473a3404f5b`）。
