---
kind: plan-change
date: 2026-11-13
baseline: [casxi-build@c41e64e]
---

# 计划变更记录：kosmo 版本表“配对与外部前提”一列的写法

- 日期/时区：2026-11-13（America/Los_Angeles）。
- 性质：负责人批准的计划变更，只改 [kosmo 交付计划](../../../plans/kosmo.md#版本) 版本表的一列。
  - 不改任务行、判据、依赖、预算与推进队列；
  - 只记录负责人的决定，按 TS-03 不计入任何任务预算。
- 依据：
  - casxi-build PR #361 按 ADR-0042 决策 15 的语法核对了 kosmo 一列，列出 5 处不合语法的子句，交负责人决定是否改写（[维护记录](../maintenance/2026-11-13-version-table-relations.md#kosmo-一列的核对)）。
  - 负责人 2026-11-13 经提问工具作答，三题都取推荐项。原文在项目组工件目录 `kosmo/version-column-2026-11-13/decisions.md`，不入库。
- 基线：casxi-build main@`c41e64e`。

## 变更

| 位置 | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| 0.1 一行 | krepi 0.1 期间；kalyx `v0.1.0` | krepi 0.1 期间；锁定 kalyx `v0.1.0` | 负责人 2026-11-13「锁定 kalyx `v0.1.0` (Recommended)」：kosmo 0.1 以 crates.io 上精确锁定的 `kalyx = "=0.1.0"` 依赖它，写法同 krepi 0.1 一列 |
| 0.2 一行 | krepi 0.1 后段；不以 `krepi/0.1/F01/T04` 的 ADR 为实例化前提 | krepi 0.1 后段 | 负责人 2026-11-13「从本列删去 (Recommended)」：否定句不是本列的语法；同一事实仍写在 [目标全集](../../../plans/kosmo-target-scope.md) 0.2 的前提与 ADR-0033 决策 9 |
| 0.2、0.3 的“krepi 0.1 后段”；1.0 的“krepi 0.5 门前后” | 不改 | 不改 | 负责人 2026-11-13「规则页加两种引出语 (Recommended)」：[文档元数据](../../../docs/governance/metadata.md#计划与状态页的表) 版本表一条的语法加“… 后段”“… 门前后”两种时间位置；规则页的改动不在本 PR，交给负责 ADR-0042 回填的会话，在它计划中改规则页的小 PR 里办（已告知） |

## 检查

- `.venv/bin/python scripts/check-docs.py`：PASS。
- `git diff --check`：无输出。
