---
kind: review
date: 2026-11-17
---

# krepi 每周运行记录：2026-11-16 至 2026-11-22

- 规则：[证明驱动开发规范](../../../docs/governance/proof-development.md#常设重验豁免与金丝雀)的“金丝雀与校准”一条。
- 查看者：推进 `krepi/0.1/V01/T00` 的协调会话。
  - 2026-11-16 20:45 UTC 另一账号的会话查过一次，没有新的运行，没写记录；
  - 本会话于 2026-11-17 09:05、17:32、19:45 UTC 与 2026-11-18 01:25 UTC 查看；本周之后的查看（校准 11-18、金丝雀 11-21）追加在本记录。
- 范围：[上一份记录](2026-11-14-weekly-runs.md)（2026-11-14）之后的全部定时运行，以只读 `gh api …/actions/workflows/<file>/runs?event=schedule` 读取：
  - 金丝雀 `formal-canary.yml`：0 次，下次为周六 2026-11-21；
  - 校准 `formal-calibration.yml`：0 次，下次为周三 2026-11-18 13:23 UTC；
  - 门的每周 fresh 运行 `formal.yml`：1 次，是首次定时。

## 结论与处理

| 运行 | 被测提交 | 结论（来源） | 处理 |
| --- | --- | --- | --- |
| 门的每周 fresh 运行 44178103655（2026-11-17T21:16:39Z–21:44:15Z） | main `16b05ca` | `formal merge` 记录 VERIFIED，complete，合成墙钟 1,435 s；同一作业中 `formal receipt --require-fresh` 的回读判 CURRENT, not fresh（不改结论） | 不登记，见下 |

- “not fresh”的原因是合并记录有 82 条计划态陈述，fresh 要求为 0。这 82 条是 `krepi/0.1/V01/T00` 批 1（krepi #57）登记的计划态陈述；在这些陈述与之后登记的计划态陈述都证完之前，每周运行都会如此，fresh 只在阶段关闭提交上要求（`plans/krepi-0.1.md:31`）；`--require-fresh` 的回读不改变门的结论。结论是 VERIFIED，所以不重跑，也不登记发现。
- 时间：这次运行比 cron（`37 12 * * 2`，每周二 12:37 UTC）晚约 8.7 小时。本库别的定时运行约晚 6–10 小时（nightly 8 次 6.0–10.0 小时，weekly 6.4、金丝雀 6.5、校准 6.9，cache 一次 10.2），按 GitHub 定时事件的常态读。所以 2026-11-17 白天几次查看时它还没有出现。
