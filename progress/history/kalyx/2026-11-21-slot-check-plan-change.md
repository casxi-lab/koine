---
kind: plan-change
date: 2026-11-21
findings: [CD-31]
resolves: [CD-31]
---

# 计划变更记录：kalyx 改“下一步”后核对活动位

- 日期/时区：2026-11-21（America/Los_Angeles）
- 性质：负责人批准的计划变更（TS-06）；只改 [kalyx 交付计划](../../../plans/kalyx.md#任务行与执行) 的规则，不改任务行、判据与推进队列；按 TS-03 不计入任何任务预算
- 依据：koine 的征询（[koine 0.1 发现登记](../../projects/koine-0.1.md#发现登记) DD-61；负责人 2026-11-21 定由各线自己决定）。kalyx 会话以选择题问负责人“kalyx 是否接收改完阶段状态页‘下一步’后用 atlas 抽取器核对活动位（`active-slot-mismatch` 为 0）这条规则”，负责人选“接收，现在做计划变更”（推荐项；另两项为“接收，随下个任务一并做”“不接收”）。登记为 [已决定](../../projects/kalyx-0.2.md#已决定) OD-C03
- 基线：koine main@2ae35743

## 变更

| 位置 | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| [kalyx 交付计划](../../../plans/kalyx.md#任务行与执行)“任务行与执行” | 无（核对只写在 koine 的 [0.1 阶段计划](../../../plans/koine-0.1.md#推进队列)“计划变更的检查”与读法表 koine 一列 TS-17 一格） | 在“线数”之后加一条“活动位核对”：改了阶段状态页的“下一步”之后，在改好的 koine worktree 上以 `atlas/` 的抽取器重做数据包，诊断 `active-slot-mismatch` 中没有 kalyx 的条目才合并；有时按读法表 kalyx 一列 TS-17 一格改“下一步”，抽取器算得不对的登记为发现 | 负责人 2026-11-21 |
| [kalyx 0.2 状态页](../../projects/kalyx-0.2.md) | — | 已决定加 OD-C03；发现登记加 CD-31，随本变更处置，列入“已处置” | 同上 |

读法表的 kalyx 一格不改：活动位怎样取仍照该格，这一条只加改完“下一步”之后的核对，属交付计划的执行规则。

## 旧新对照

无。

## 核对

- 抽取器：以 `--worktree` 读本分支（改动已暂存）与以 `--ref casxi-build=origin/main`（koine main@2ae35743）各做一次数据包，`active-slot-mismatch` 两边都为 0：kalyx 0.2 状态页“下一步”所列的活动位 `kalyx/0.2/F03/T03`、`kalyx/0.2/V02/T01`、`kalyx/0.2/V03/T00` 与抽取器按 TS-17 算出的一致。诊断 260 对 259 条，只多提交之前才有的 `timeline-path-unknown`（本记录还没有提交），`search-budget` 一条的字节数随新文字变；没有新增与 kalyx 有关的诊断。
- 依赖图（护栏 9）：本变更不改任务行与依赖；check-docs 通过（含 kalyx 阶段的环、链深与移交检查），`git diff --check` 无输出。
- 告知：把 CD-31 与本记录告诉 koine 会话，由 koine 照它的规则处置 DD-61 中 kalyx 的一项。
