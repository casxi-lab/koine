---
kind: plan-change
date: 2026-12-12
task: kyto/0.1/E00/T00
tasks: [kyto/0.1/E00/T00]
baseline: [koine@d88c56d7]
adrs: [ADR-0093]
reviews:
  - {round: 1, role: review, commit: koine@b39703be, verdict: changes, sha256: 30abb9d19323a897f716b3fca2f67b34e6e108801be2bee6ebb3653978cad5ce}
---

# kyto 0.1 计划变更：`kyto/0.1/E00/T00` 第三份补充的候选放宽到 6 个与出处读法局部放宽（2026-12-12）

- 日期/时区：2026-12-12（America/Los_Angeles）。
- 性质：负责人批准的计划变更（TS-06），随 [ADR-0093](../../../docs/decisions/0093-kyto-third-screen-supplement-count.md) 同一 PR 合入（ADR-0039 决策 10），仿 [ADR-0062 计划变更](2026-11-23-supplement2-count-plan-change.md) 先例。只改 `kyto/0.1/E00/T00` D1 中第三份补充的候选上限（`≤3 → ≤6`）并记录局部放宽 R03 出处读法；D1–D4 已由 [AMOLED 与 v3 形态计划变更](2026-12-12-amoled-and-form-v3-plan-change.md) 重开且未勾选，本变更不另重开，不开工新任务，不授权采购（TS-11），不授 PASS；按 TS-03 不计预算，属 [推进队列](../../../plans/kyto-0.1.md#推进队列) P0。
- 依据：[ADR-0093](../../../docs/decisions/0093-kyto-third-screen-supplement-count.md) 决策 1–4 与负责人第 180、181 批决定（原文见工件目录 `kyto/0.1-line/decisions.md` 与 `kyto/0.1-line/owner-answers/owner-answers-kyto-180.json`、`181.json`）。
- 基线：`koine@d88c56d7`。

## 负责人的决定与落点

“同所选”指所选即推荐项。

| 批与所选（原文或摘要） | 推荐项 | 落点 |
| --- | --- | --- |
| 第 180 批题 1：“放宽限制，取我给的型号作为额外候选”（自由文本） | 按 `s3-drafter` 初稿 3 个候选直接进级 1 | ADR-0093 决策 1、2；本计划变更 |
| 第 180 批题 2–3：核准公开 PDF 局部上游水印/声明页只引标称值逐处括注；核准 `cp2-dfr1262` 作 `DFR1262` 套件级出处并分列 | 同所选 | ADR-0093 决策 3；补充三出处读法 |
| 第 181 批题 1：走 `ADR-0093` + TS-06（级 0），补充三上限 `≤3 → ≤6`，保留原 3 个并增列宇锡 `YX070AMSHA01`、华御智能 7.0″、`DXQ667003-V0` | 同所选 | ADR-0093 决策 1、2；`koine@d88c56d7:plans/kyto-0.1.md:108`；`OD-M08` |
| 第 181 批题 2：仅对补充三 3 个额外候选放宽 R03，以已归档 11 张本地截图（SHA-256 校验）作比较输入，水印仅引标称、`VTDR6130` 标卖家口头确认、未印项标“未知” | 同所选 | ADR-0093 决策 3；会话推出 2 |
| 第 181 批题 3：增配 1 个中档独立审查代理审本 PR（级 0），扩写复用 `s3-drafter`，本 ADR 合入后再进级 1 | 同所选 | ADR-0093 决策 4；会话推出 3 |

## 变更

| 位置 | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| [ADR-0092](../../../docs/decisions/0092-kyto-landscape-amoled-and-dsi-evolution.md) `koine@d88c56d7:docs/decisions/0092-kyto-landscape-amoled-and-dsi-evolution.md:21` | `后续变更：暂无。` | 页首“后续变更”加 ADR-0093 注记，正文不改 | 本 PR（负责人批准） |
| [ADR-0039](../../../docs/decisions/0039-kyto-form-families-and-cm5-platform.md) `koine@d88c56d7:docs/decisions/0039-kyto-form-families-and-cm5-platform.md:19` | 止于 ADR-0092（第三份补充 `≤3` 个） | 末尾加 ADR-0093 注记（第三份补充 `≤6` 个），正文不改 | 同上 |
| [0.1 阶段计划](../../../plans/kyto-0.1.md) `koine@d88c56d7:plans/kyto-0.1.md:3`、`:108`、`:140` | 止于 ADR-0092；第三份补充 `≤3` 个 | 页首 `:3` 加一句；`kyto/0.1/E00/T00` D1（`:108`）第三份补充由 `≤3` 改为 `≤6` 并注 ADR-0093 放宽候选数与额外候选出处读法；P0（`:140`）登记 ADR-0093 与本变更 | 同上 |
| [0.1 状态](../../projects/kyto-0.1.md) `koine@d88c56d7:progress/projects/kyto-0.1.md:7`、`:28`、`:73` | 止于 ADR-0092 与 `OD-M07` | `:7` 加一句；`:28` 补链本记录（并精简标签、省去 `[批 3]` 链接以守第 4 列 ≤300 字符上限）；“已决定” `:73` 后新增 `OD-M08`（不改 `:41–43` 活动位与 `:57` 导言） | 同上 |

`kyto/0.1/E00/T00` 的交付物、D2–D6、依赖、不含、预算（`≤5 PR`）、0.1 总预算（46 / 69）、非原生候选上限（合计至多 3 个）、其余 13 行、CP-1–CP-4、阶段门、队列位次、链深与判据条数均不变。

## 会话推出

按规则或先例推出、未单独提问的各条，负责人批准本 PR 即接受：

1. **判据冻结。** `kyto/0.1/E00/T00` D1 按本变更改写，自本 PR 合并提交起按新文字冻结；D1–D4 维持未勾选。
2. **读法改读（仅限补充三）。**
   - R01 在第三份补充读作 `≤6` 个窄边薄型 AMOLED（原提案与第一份仍各 `≤3` 个，第二份 `≤5` 个），仍属一般 `≤3` 规则在本任务中的例外；新增 3 款均为原生 MIPI DSI 裸面板（华御智能通道数未印、记“未知”），不增占非原生 HDMI 名额（仍 2/3）。
   - R03 仅对补充三的 3 个额外候选放宽：以 `kyto/0.1-e00-t00/sources/owner-taobao-amoled-20261212/` 中已算 SHA-256 的 11 张本地截图为比较输入；`CSOT Confidential` 水印引脚图与第 180 批核准的三份公开 PDF 局部水印页均只引标称值并逐处括注；卖家口头反馈的 `VTDR6130` 须显式标为口头确认；截图未印项全标“未知”；`cp2-dfr1262` 可作 `DFR1262` 套件级公开说明出处并分列。
   - 批 4 记录 PR 对 `progress/data/kyto-0.1/e00-t00-sources.tsv` 的既准扩大（见 `koine@d88c56d7:progress/history/kyto/2026-12-12-amoled-and-form-v3-plan-change.md:52`）一并覆盖补充三全部 6 个候选的公开来源与上述 11 张归档截图。
3. **在途的批 4 与代理用量。** 扩写复用等待态 `s3-drafter`，本 PR 另增 1 个中档独立审查代理 `adr93-rev`（级 0，批 4 + ADR-0093 合计 8 个中档代理）；补充三待本 PR 合入后再进入原定 5 个中档代理的级 1 评审。
4. **活动位。** 不变（仍为 `kyto/0.1/E00/T00`、`kyto/0.1/H01/T00`、`kyto/0.1/M00/T02`）。

## 旧新对照

无（不改编号，不拆分或取消任务）。

## 核对

- `atlas ci-extract`（含 `active-slot-mismatch`、`record-size`、`citations` 与 `spec-gate`）、`git diff --check`、状态行 ≤300 字符及级 0 审查处置：见本 PR 描述及 YAML `reviews:`。
