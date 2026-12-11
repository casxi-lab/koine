---
kind: maintenance
date: 2026-12-10
adrs: [ADR-0088]
resolves: [DD-290]
---

# 2026-12-10：单一门的复核结论（DD-290，OD-D436）

- 日期/时区：2026-12-10（America/Los_Angeles）。
- 依据：负责人选推荐项 OD-D436（[ADR-0088](../../../docs/decisions/0088-koine-single-gate-review.md) 依据 1；[koine 0.3 状态](../../projects/koine-0.3.md#已决定)）。不对应任务行，不占活动位，不计入任何预算（OD-D406，先例 OD-D70）。
- 为什么有这份记录：DD-290 由 ADR-0088 处置，而 ADR 没有 `resolves` 键。状态页上处置过的发现，处置者由处置记录的 `resolves` 给出（[文档元数据](../../../docs/governance/metadata.md#计划与状态页的表)“承接任务列”一条）；没有记录列出的 RESOLVED，koine 切换时导入器停在 OPEN、等补记录（[文档元数据](../../../docs/governance/metadata.md#发现)“导入”一条）。DD-290 的承接任务为“—”，不属任何任务，`decision` 种类要 `task`，所以用维护记录（先例 DD-255、DD-256、DD-291）。
- 执行：作者代理 1 名，分支 `docs/koine-0.3-adr-0088`，基点 koine@`a2fbb575`（koine#1120 的合并）；原始输出在项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-03/adr-0088/`（不入库）。

## 处置

**DD-290**（`koine/0.3/A04/T02` 的 [计划变更](../koine/2026-12-09-a04-t02-plan-change.md) 登记）：ADR-0086 复核条件第 1 条已触发，复核结论没有承接。ADR-0088 即 OD-D406 所定、记复核结论的新 ADR：维持单一作业与 20 分钟时限，第 1 条照 20 分钟读作 960 s，再超过时由项目会话再问负责人；读数与理由在 ADR-0088 的背景与决策，本记录不复述。DD-290 改 RESOLVED，移到状态页“已处置”末尾。

## 改动

| 位置 | 改动 |
| --- | --- |
| [ADR-0088](../../../docs/decisions/0088-koine-single-gate-review.md) | 新增 |
| [ADR-0086](../../../docs/decisions/0086-koine-single-gate.md) 页首“后续变更” | “暂无”改为 ADR-0088 的注记（改变读法的关系要求注记，[文档元数据](../../../docs/governance/metadata.md#adr)）；正文不改 |
| [koine 0.3 状态](../../projects/koine-0.3.md) | “已决定”加 OD-D436；DD-290 改 RESOLVED、移到“已处置”末尾，“建议归属”末尾写处置 |

检查与 merge-tree 的结果在本 PR 正文。
