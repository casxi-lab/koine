---
kind: review
date: 2026-11-24
---

# krepi 每周运行记录：2026-11-23 至 2026-11-29

- 规则：[证明驱动开发规范](../../../docs/governance/proof-development.md#常设重验豁免与金丝雀)的“金丝雀与校准”一条。
- 查看者：推进 `krepi/0.1/F02/T05` 的协调会话，2026-11-25 00:45 UTC 前后查看；本周之后的查看（校准 11-25、金丝雀 11-28）追加在本记录。
- 范围：[上一份记录](2026-11-17-weekly-runs.md)最后一次查看（2026-11-21 22:30 UTC 前后）之后的全部定时运行，以只读 `gh api …/actions/workflows/<file>/runs?event=schedule` 读取：
  - 金丝雀 `formal-canary.yml`：0 次，下次为周六 2026-11-28；
  - 校准 `formal-calibration.yml`：0 次，下次为周三 2026-11-25 13:23 UTC；
  - 门的每周 fresh 运行 `formal.yml`：1 次，见下表。
- 2026-11-23 的两次金丝雀（45116399307、45127764198）是手动运行，不是定时运行，见 `krepi/0.1/V00/T13` 的[关闭记录](2026-11-22-v00-t13-close.md)（KD-251）。

## 结论与处理

| 运行 | 被测提交 | 结论（来源） | 处理 |
| --- | --- | --- | --- |
| 门的每周 fresh 运行 45503542779（2026-11-24T22:43:14Z–23:29:58Z） | main `5ffa296` | `formal merge` 记录 VERIFIED，complete，合成墙钟 2,581 s：资格 VERIFIED 2,333 s，comparator VERIFIED 215 s，合并 34 s；321 个单元都是 VERIFIED，axioms、leanchecker、comparator 三项检查都过，没有豁免；同一作业中 `formal receipt --require-fresh` 的回读判 CURRENT and fresh | 不登记，见下 |

- 这是第一次 fresh 的每周运行。合并记录的计划态陈述为 0：fdt 的 35 条由 `krepi/0.1/V01/T02` 批 2（krepi #71）证完，上一份记录所说的 82 条都已证完。之后再有任务登记计划态陈述时，每周运行回到 “CURRENT, not fresh”，读法同上一份记录。
- 合成墙钟比上一次（44178103655，1,435 s）长，主要在资格一部分（这次 2,333 s）；两部分都没有超出各自的预算（`over_seconds` 为 false），`over_80_percent` 为 false。结论是 VERIFIED，所以不重跑，也不登记发现。
- 时间：这次运行比 cron（`37 12 * * 2`）晚约 10.1 小时，略长于本库定时运行通常的 6–10 小时。
