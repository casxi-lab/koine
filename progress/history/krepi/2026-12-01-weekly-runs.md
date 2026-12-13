---
kind: review
date: 2026-12-01
findings: [KD-335]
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

## 2026-12-03 的查看

- 查看者：krepi 0.1 的协调会话（2026-12-03T01:55Z 接手），2026-12-03 03:30 UTC 前后查看。
- 范围：2026-12-02 03:25 UTC 那次查看之后的定时运行，读法同上：
  - 金丝雀 0 次，下次为周六 2026-12-05；
  - 校准 0 次，见下；
  - 门的每周 fresh 运行 1 次，见下表。

| 运行 | 被测提交 | 结论（来源） | 处理 |
| --- | --- | --- | --- |
| 门的每周 fresh 运行 46869247875（2026-12-02T11:14:37Z–11:46:15Z） | main `ff01f41` | `formal merge` 记录 VERIFIED，complete（`merge/record.json`，SHA-256 `df25c4a5…b4e369`），合成墙钟 1,655.7 s：链只有资格一部分，1,616 s，合并 40 s；与资格并行的 5 道（fdt 1,418 s、page-tables 892 s、objects 232 s、budget-ledger 203 s、context 137 s，预算各 2,400 s）与 4 个分片（fdt/1 1,140 s、fdt/2 1,099 s、page-tables/1 907 s、page-tables/2 928 s，预算 1,800、1,620、1,440、1,440 s）也都 VERIFIED、complete，10 部分的 `over_seconds`、`over_memory` 都为 false；781 个单元都是 VERIFIED（基础 568、资格 146、目标 60、comparator 7），axioms、leanchecker、comparator 三项检查都过，`checks` 的 coverage、names、waivers、extraction、seeds 都为 true，计划态陈述 0，没有豁免；同一作业中 `formal receipt --require-fresh` 的回读判 CURRENT and fresh | 不重跑，不登记 |

- 门运行 46869247875：12-01 的查看所说“到下一次查看仍没有出现就登记发现”的情形没有发生。它在 2026-12-02 11:14 UTC 出现，比 cron（`37 12 * * 2`）晚约 22.6 小时，结论 VERIFIED，不登记发现。被测提交 `ff01f41` 是 krepi #99 的合并（12-02T10:19Z 进 main，只改文档），也是 `v0.1.0-dev.1` 标签所指的提交，标签说明所引的两份收据之一就是这份（[检查点记录](2026-12-02-checkpoint-v0.1.0-dev.1.md)）。
- 合成墙钟比上一次 fresh 运行（45503542779，2,581 s，链为资格与 comparator 两部分）短：这次各道带着自己的 comparator，与各分片、资格并行，`chain` 只有 `formal run`。道与分片中用预算最多的是分片 fdt/2（约 68%），`over_80_percent` 为 false。作业 `formal receipt review` 只在推送到 main 时运行（`krepi@ff01f41:.github/workflows/formal.yml:1940`），`formal scoped` 只在 PR 影响计划态目标时运行（`krepi@ff01f41:.github/workflows/formal.yml:1043–1054`），两者在这次定时运行中跳过，不是失败。
- 校准：cron `23 13 * * 3` 在 2026-12-02 的一次，到查看时还没有出现，已比 cron 晚约 14.1 小时（开 PR 前 05:11 UTC 复查仍没有，晚约 15.8 小时）。规范的“金丝雀与校准”一条不讲定时运行迟到；负责人 2026-12-03 选（第 308 项，工件目录 `artifacts/krepi/v01-t01/owner-answers.md`，不入库）：不手动触发，本次不登记发现；满 24 小时（12-03 13:23 UTC）之后的第一次查看仍没有出现，才登记一条发现；发现交负责人决定是否手动补跑（同 12-01 的读法）。
- 其他定时运行：`nightly`（`43 10 * * *`）在 2026-12-02T08:14:02Z 运行了一次（46839412718，main `9b0ebad`，success），按时刻是 12-01 的一次，晚约 21.5 小时；它 12-02 的一次到查看时还没有出现（晚约 16.8 小时），`usage.yml`（`19 6 2 * *`）12-02 的一次也没有出现（晚约 21.2 小时）。这一周门与 `nightly` 的延迟是本库定时运行到现在最长的（此前通常 6–10 小时，最长是 11-30 的 `nightly`，约 13 小时）。这五个工作流（金丝雀、校准、门、`nightly`、`usage`）在 GitHub 上都是 active，12-01 那次查看之后 krepi main 前进到 `ff01f41`（krepi #98、#99），没有改它们的 cron，延迟仍在 GitHub 一侧。
- 金丝雀的破坏（KD-238）没有新的运行，照旧 OPEN；下一次为 2026-12-05 09:17 UTC。
- 制品在项目组工件目录 `artifacts/krepi/weekly-1203/gate-46869247875/`（不入库）。

## 2026-12-03 的查看（二）

- 查看者同上一次，2026-12-03 18:50 UTC 前后查看（负责人选本会话起草、1 名核对，第 330 项）；范围是 03:30 UTC 那次查看之后的定时运行，读法同上：金丝雀 0 次，校准 1 次（见下表），门 0 次。

| 运行 | 被测提交 | 结论（来源） | 处理 |
| --- | --- | --- | --- |
| 校准 47144866929（2026-12-03T15:57:48Z–16:23:20Z） | main `b36da77` | 合并记录 VERIFIED，complete（`merge/record.json`，SHA-256 `0fe59d98…2da27`），合成墙钟 1,344.6 s：链只有资格，1,307.7 s，合并 36.9 s；校准道 312.3 s，3 个分片 101.1、93.8、89.1 s；5 部分的 `over_seconds`、`over_memory` 与记录的 `over_80_percent` 都为 false；192 个单元都 VERIFIED（基础 14、资格 146、目标 31、comparator 1），三项检查都过，计划态陈述 0，没有豁免；计划态示例 SCOPED、comparator 的两个负例被拒（作业日志），都是设计 | 不重跑，不登记 |

- 校准 47144866929 是 12-02 的一次，比 cron 晚约 26.6 小时；它在满 24 小时之后的第一次查看（本次）之前出现，照第 308 项不登记发现。源变异作业跳过：定时运行不跑它（`krepi@b36da77:.github/workflows/formal-calibration.yml:895`）。
- `nightly`：47109782792（12-03T12:51:42Z，main `b36da77`，success），按同期延迟读作 12-02 的一次，晚约 26.1 小时；12-03 的一次到查看时还没有出现（晚约 8.1 小时）。
- `usage.yml`：12-02 的一次（47058383385，12-03T07:29:49Z，main `444b131`，晚约 25.2 小时）失败：读取一步运行约 14 分钟后，读 krepi 一次运行的作业列表得到 GitHub 的 HTTP 502，`read_api`（`krepi@b36da77:.github/workflows/usage.yml:114–119`）不重试，整步以 1 退出，2026-11 的汇总没有生成、也没有上传。登为 KD-335；是否重跑或以 `month=2026-11` 手动补跑，交负责人决定。
- 金丝雀的破坏（KD-238）照旧 OPEN，下一次为 2026-12-05 09:17 UTC；门的下一次为 12-08。制品在 `artifacts/krepi/weekly-1203b/`（不入库）。
