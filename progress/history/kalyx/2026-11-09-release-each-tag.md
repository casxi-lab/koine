---
kind: plan-change
date: 2026-11-09
---

# 计划变更：每个版本标签都发布到 crates.io

- 日期：2026-11-09（America/Los_Angeles）。
- 起因：kosmo 只经 crates.io 取用 kalyx（[ADR-0033](../../../docs/decisions/0033-kosmo-long-term-plan.md)），请 kalyx 写明每个标签都发布到 crates.io（kosmo 的意见 B24）。此前只有 `v0.1.0`（负责人 2026-11-07 的指令）与 `v0.2.0`（[ADR-0028](../../../docs/decisions/0028-kalyx-0.2-instantiation.md) 决策 17）写了发布。
- 负责人当日同意写成长期规则；不改任务、判据、预算与推进队列。

## 改动

- [kalyx 交付计划](../../../plans/kalyx.md#标签与滚动实例化) 的“标签”一条加：每个版本标签打好之后建 GitHub release，并在标签提交的干净检出上发布到 crates.io；这两步不是任务，由负责人逐个批准，结果写进检查点记录。

## 检查

- `scripts/check-docs.py` PASS；`git diff --check` 无输出。
