---
kind: plan-change
date: 2026-11-08
tasks: [kalyx/0.2/F00]
---

# 计划变更：IF-03 在 kalyx 中的落点

- 日期：2026-11-08（America/Los_Angeles）。
- 起因：kosmo 立项（[ADR-0030](../../../docs/decisions/0030-kosmo-project.md)）时，kosmo 会话登记发现 UD-01：路线图复核报告 4.9 第 1、2 项没有随 [ADR-0028](../../../docs/decisions/0028-kalyx-0.2-instantiation.md) 落地，kalyx 的计划没有写 IF-03（公式转换）在 CAS 侧的落点。kosmo 的 IF-03 约定任务送 kalyx 会签之前需要补上。
- 负责人当日同意按 kosmo 会话的建议改写，不改范围、任务、判据、预算与推进队列。

## 改动

- [0.2 阶段计划](../../../plans/kalyx-0.2.md) 中 `kalyx/0.2/F00` 的“关闭的需求”加“部分关闭 IF-03：P0 的输出与显示规则”（护栏 3）。
- [目标全集](../../../plans/kalyx-target-scope.md#if-03-公式转换的分界) 的“决定与边界”加“IF-03 公式转换的分界”一节：BC-PARSE 在 0.1，P0 在 0.2，A0 的 `approx` 在 0.3，P1 与 P2 在 0.7；编辑结构、光标与未完成输入归 kosmo。“与 krepi 的接口”表不加 kosmo 一行。

## 检查

- `scripts/check-docs.py` PASS；`git diff --check` 无输出。
