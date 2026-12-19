---
kind: review
date: 2026-12-19
---

# krepi 每周运行记录：2026-12-14 至 2026-12-20（二）

- 规则：[证明驱动开发规范](../../../docs/governance/proof-development.md#常设重验豁免与金丝雀)的“金丝雀与校准”一条。
- 查看者：krepi 0.1 的项目会话（2026-12-18 接手），2026-12-19 08:35–08:45 UTC 前后查看。负责人 2026-12-19 选现在就记 12-15 以来的运行、由本会话起草、复核 1（强）、确认 1（轻）；本周的金丝雀与 `weekly` 下次再记（回答 `krepi-494`，项目组工件目录 `artifacts/krepi/answers/` 下，不入库，SHA-256 `3cf62562d2272d4c8c0396ea52379fd14f4fb1ec0c29fc9041ddf8def8c42b14`）。
- [上一份记录](2026-12-15-weekly-runs.md)说本周之后的查看追加在它那里；它已有 8,176 B，追加会越过 TS-19 的 8 KiB 警告线，所以另起本记录。
- 范围：上一份记录那次查看（2026-12-15 10:30–10:40 UTC）之后的全部定时运行，读法同上（只读 `gh api …/actions/workflows/<file>/runs?event=schedule`）：
  - 金丝雀 `formal-canary.yml`：0 次，下次为周六 2026-12-19 09:17 UTC，查看时还没到；
  - 门的每周 fresh 运行 `formal.yml` 与校准 `formal-calibration.yml`：各 1 次，见下表；
  - `nightly.yml`（`43 10 * * *`）：4 次，见下表；
  - `weekly.yml`、`cache.yml`、`usage.yml`：0 次，下次依次为 2026-12-20 11:29、12-21 08:47 与 2027-01-02 06:19 UTC。
- 七个工作流在 GitHub 上都是 active；查看范围内 krepi main 由 `42f3de69` 前进到 `8d334ea4`（krepi#119 至 krepi#122），没有改 `.github/workflows/`。

| 运行 | 被测提交 | 结论（来源） | 处理 |
| --- | --- | --- | --- |
| 门的每周 fresh 运行 49731705482（2026-12-16T06:04:55Z–06:39:52Z） | main `42f3de69` | `formal merge` 记录 VERIFIED，complete（`merge/record.json`，SHA-256 `2e865b6d…231190`），合成墙钟 1,863.8 s：链只有资格一部分，1,824.0 s，合并 39.8 s；其余 10 部分（5 道、5 个分片）也都 VERIFIED、complete，11 部分的 `over_seconds`、`over_memory` 与记录的 `over_80_percent` 都为 false；829 个单元都是 VERIFIED（基础 587、资格 151、目标 83、comparator 8），三项检查都过，`checks` 五项都为 true，计划态陈述 0，没有豁免；同一作业中 `formal receipt --require-fresh` 的回读判 CURRENT and fresh | 不重跑，不登记 |
| 校准 49913663609（2026-12-16T21:50:40Z–22:10:57Z） | main `42f3de69` | `calibration merge` 记录 VERIFIED，complete（`merge/record.json`，SHA-256 `aa26861a…2eed67`），合成墙钟 1,056.4 s：链只有资格，1,016.3 s，合并 40.1 s；校准道 217.2 s，3 个分片 95.2、62.1、87.6 s；5 部分的 `over_seconds`、`over_memory` 与记录的 `over_80_percent` 都为 false；197 个单元都 VERIFIED（基础 14、资格 151、目标 31、comparator 1），三项检查都过，计划态陈述 0，没有豁免；计划态示例 SCOPED（作业 `planned example`），comparator 的两个负例被拒（作业 `calibration lane calibration`），都是设计 | 不重跑，不登记 |
| `nightly` 4 次，49721541091 至 50338402134（2026-12-16T04:51Z 至 12-18T16:28Z） | 依次 main `42f3de69`、`42f3de69`、`9a8f1c35`、`8d334ea4` | success，各 4 个作业都 success；按同期延迟读作 12-15 至 12-18 各一次，分别晚约 18.1、9.3、6.2、5.8 小时 | — |

## 结论与处理

- **门与校准。** 都 VERIFIED，不重跑，不登记。资格部分在门中 1,824.0 s，比 12-08 的一次（1,503.5 s）与 `shards.json` 记的测量（1,597.6 s，运行 48695328707）长；资格用例由 143 个增到 148 个（krepi#109 加 3 个、krepi#116 加 2 个），单元由 146 个增到 151 个。它在 L2（2,880 s）之内，`over_80_percent` 为 false，不登记。最大内存峰值是分片 fdt/2 的 10,560,937,984 B，在 L4（13,372,738,764 B）之内。
- **定时运行的延迟。** 本范围内各次比 cron 晚 5.8–18.1 小时（门约 17.5、校准约 8.5 小时，`nightly` 见上表），都在 24 小时之内，没有缺的一次。规范的“金丝雀与校准”一条不讲迟到，不登记发现。
- **金丝雀。** 本范围内没有运行，KD-238 照旧 OPEN；下一次（12-19 09:17 UTC）与 12-20 的 `weekly` 在下一次查看中记。
- **复核。** 复核与确认的结果在审查之后补入。
- 制品、作业日志与合并记录在项目组工件目录 `artifacts/krepi/weekly-1219/`（不入库）。
