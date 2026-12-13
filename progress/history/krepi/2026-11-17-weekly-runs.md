---
kind: review
date: 2026-11-17
findings: [KD-238]
---

# krepi 每周运行记录：2026-11-16 至 2026-11-22

- 规则：[证明驱动开发规范](../../../docs/governance/proof-development.md#常设重验豁免与金丝雀)的“金丝雀与校准”一条。
- 查看者：推进 `krepi/0.1/V01/T00` 的协调会话。
  - 2026-11-16 20:45 UTC 另一账号的会话查过一次，没有新的运行，没写记录；
  - 本会话于 2026-11-17 09:05、17:32、19:45 UTC 与 2026-11-18 01:25 UTC 查看；本周之后的查看（校准 11-18、金丝雀 11-21）追加在本记录。
  - 2026-11-19 01:53 UTC 接手的协调会话查看一次：2026-11-18 01:25 UTC 之后有校准 1 次（下表第 2 行），金丝雀与门的每周 fresh 运行没有新的定时运行；金丝雀下次为周六 2026-11-21，门的每周 fresh 运行下次为周二 2026-11-24。
- 范围：[上一份记录](2026-11-14-weekly-runs.md)（2026-11-14）之后的全部定时运行，以只读 `gh api …/actions/workflows/<file>/runs?event=schedule` 读取（截至 2026-11-18 01:25 UTC 的查看，之后的见上一条）：
  - 金丝雀 `formal-canary.yml`：0 次，下次为周六 2026-11-21；
  - 校准 `formal-calibration.yml`：0 次，下次为周三 2026-11-18 13:23 UTC；
  - 门的每周 fresh 运行 `formal.yml`：1 次，是首次定时。

## 结论与处理

| 运行 | 被测提交 | 结论（来源） | 处理 |
| --- | --- | --- | --- |
| 门的每周 fresh 运行 44178103655（2026-11-17T21:16:39Z–21:44:15Z） | main `16b05ca` | `formal merge` 记录 VERIFIED，complete，合成墙钟 1,435 s；同一作业中 `formal receipt --require-fresh` 的回读判 CURRENT, not fresh（不改结论） | 不登记，见下 |
| 校准 44401899406（2026-11-18T21:28:53Z–21:55:45Z） | main `5a4e1c2` | `formal merge --calibration` 记录 VERIFIED，complete，合成墙钟 1,378 s：资格 VERIFIED 1,304 s（基础轮 239、提取 7、资格回归 1,052 s），comparator VERIFIED 41 s，校准分片 VERIFIED 423 s（目标 `calibration` 416 s，预算 3,000 s）；`planned example` 作业的收据为 SCOPED（目标 `calibration-planned` 13 s，预算 1,800 s）；`calibration run` 作业的负例检查中，comparator 的两个负例（陈述不符、`propext` 公理）判 PROOF_FAILURE | 不登记，见下 |

- “not fresh”的原因是合并记录有 82 条计划态陈述，fresh 要求为 0。这 82 条是 `krepi/0.1/V01/T00` 批 1（krepi #57）登记的计划态陈述；在这些陈述与之后登记的计划态陈述都证完之前，每周运行都会如此，fresh 只在阶段关闭提交上要求（`plans/krepi-0.1.md:31`）；`--require-fresh` 的回读不改变门的结论。结论是 VERIFIED，所以不重跑，也不登记发现。
- 时间：这次运行比 cron（`37 12 * * 2`，每周二 12:37 UTC）晚约 8.7 小时。本库别的定时运行约晚 6–10 小时（nightly 8 次 6.0–10.0 小时，weekly 6.4、金丝雀 6.5、校准 6.9，cache 一次 10.2），按 GitHub 定时事件的常态读。所以 2026-11-17 白天几次查看时它还没有出现。
- 校准 44401899406：各部分都 VERIFIED，校准目标用了预算的约 14%；计划态示例的 SCOPED 与 comparator 两个负例的 PROOF_FAILURE 都是这一工作流设计的预期结果，不是失败。所以不重跑，也不登记发现。这次运行比 cron（`23 13 * * 3`，每周三 13:23 UTC）晚约 8.1 小时，在本库定时运行通常的 6–10 小时之内。

## 2026-11-21 的查看

- 查看者：推进 `krepi/0.1/F02/T01` 的协调会话，2026-11-21 17:30 与 22:30 UTC 前后查看。
- 范围：2026-11-19 01:53 UTC 那次查看之后的定时运行，读法同上：
  - 金丝雀 1 次，见下表；
  - 校准 0 次，下次为周三 2026-11-25；
  - 门的每周 fresh 运行 0 次，下次为周二 2026-11-24。

| 运行 | 被测提交 | 结论（来源） | 处理 |
| --- | --- | --- | --- |
| 金丝雀 44926326363（2026-11-21T16:45:42Z–17:27:50Z） | main `19837a6` | `BROKEN` at `gate`（`verdict.json`） | 登记 KD-238；不重跑 |

按 krepi `docs/formal-upgrade.md` 的“Canary verdicts”分诊：

- **新工具**（固定版本在括号中）：
  - Aeneas 主线 `2e3d448`（`4acbb6d`）；
  - Lean v4.36.0（v4.35.0）；
  - Charon 0.1.322 `9e193f0`（0.1.312 `6cc2b5f`）；
  - Mathlib `fc4f59e`（`56a0058`）；
  - Rust nightly 不变。
- **门的结论**：REJECTED。基础构建 `lake build --no-cache --wfail +Krepi` 为 PROOF_FAILURE，krepi 自己的模块中有 1 处错误与 3 处警告：
  - 错误：`Krepi/Proofs/Fdt/UnreadLemmas.lean:413:38` 的 Application type mismatch。`h.right` 的类型是 `¬r.value "device_type" = some … ∨ ¬name = "status"`，期望的却是 `(r.value "device_type" != some …) = true ∨ name ≠ "status"`。
  - 警告：unused tactic linter 的 “`all_goals` can be removed”，在 `Krepi/Proofs/Fdt/ErrorSets.lean:506:4`、`:512:2` 与 `Krepi/Proofs/Fdt/Witnesses.lean:94:2`。`--wfail` 下警告即错误。
  - 之后的 `lake env lean Audit.lean` 与 `lake env leanchecker --fresh Krepi` 都没有运行（NOT_RUN）。
- **对照**：比较的对象是 main `19837a6` 的 CURRENT 合并记录，即 PR head `8a8be0f` 的门运行 44822789089，两者树相同；main 推送的 receipt review 44829276855 判 CURRENT。
  - 合并记录：309 个单元都是 VERIFIED。金丝雀不跑 comparator，所以少 1 个单元。
  - 金丝雀：308 个单元中 122 个 VERIFIED，186 个 REJECTED。这 186 个在合并记录中都是 VERIFIED，所以都算坏：`base`，184 个陈述单元（fdt 82、页表逻辑 102，随基础构建失败连带），以及资格用例 `collection-value-instance`。
  - 门没有工具失败。
- **资格用例 `collection-value-instance`**（`expect: rejected`）：拒绝的原因没有变，仍是 Aeneas 的 “Mixed declaration groups … are not supported yet”。只是诊断中的声明编号由 `[32, 11, 34]` 变为 `[33, 11, 35]`，与用例写定的期望诊断逐字不符。
- **重跑**：结论不是 `FAILED` 或 `DEFECT`，不重跑。
- **KD-187**：这次在基础构建就停下，leanchecker（含 `--fresh`）没有运行，KD-187 的结论仍待之后的金丝雀运行。

证据（不入库）：项目组工件目录 `artifacts/krepi/weekly-2026-11-21/`，含金丝雀制品、作业日志与合并记录。
