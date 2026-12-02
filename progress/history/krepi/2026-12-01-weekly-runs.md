---
kind: review
date: 2026-12-01
---

# krepi 每周运行记录：2026-11-30 至 2026-12-06

- 规则：[证明驱动开发规范](../../../docs/governance/proof-development.md#常设重验豁免与金丝雀)的“金丝雀与校准”一条。
- 查看者：推进 `krepi/0.1/F02/T02` 的协调会话，2026-12-02 03:25 UTC 前后查看（负责人 2026-12-02 选先写本记录再开批 2，第 262 项，见项目组工件目录 `artifacts/krepi/v01-t01/owner-answers.md`，不入库）；本周之后的查看追加在本记录。
- 范围：[上一份记录](2026-11-24-weekly-runs.md)最后一次查看（2026-11-28 18:20 UTC 前后）之后的全部定时运行，以只读 `gh api …/actions/workflows/<file>/runs?event=schedule` 读取：
  - 金丝雀 `formal-canary.yml`：0 次，下次为周六 2026-12-05；
  - 校准 `formal-calibration.yml`：0 次，下次为周三 2026-12-02 13:23 UTC；
  - 门的每周 fresh 运行 `formal.yml`：0 次，见下。

## 结论与处理

- 门的每周 fresh 运行：cron `37 12 * * 2`（每周二 12:37 UTC）在 2026-12-01 的一次，到查看时还没有出现，已比 cron 晚约 14.8 小时，超过本库定时运行通常的 6–10 小时。
- 同一时段 krepi 的其他定时运行也没有出现：`actions/runs?event=schedule` 中最近的一次是 2026-11-30T23:40:17Z 的 `nightly` 46538665508，`nightly.yml`（`43 10 * * *`）在 2026-12-01 的一次也还没有运行。四个工作流在 GitHub 上都是 active，krepi main 上它们的 cron 没有改，所以延迟在 GitHub 一侧。
- 处理：不手动触发（手动运行不是定时运行），不登记发现；下一次查看时再读。到那时 12-01 的门运行仍没有出现，就登记一条发现，交负责人决定是否手动补跑。
- 金丝雀的破坏（KD-238，上一份记录 2026-11-28 的查看）没有新的运行，照旧 OPEN。
