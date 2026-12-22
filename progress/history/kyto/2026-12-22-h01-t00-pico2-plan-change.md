---
kind: plan-change
date: 2026-12-22
task: kyto/0.1/H01/T00
tasks: [kyto/0.1/H01/T00]
baseline: [koine@eeb78947, kyto@fe075ccc]
batches: {2: [D1, D2, D3, D4], 3: [D5], 4: [D6]}
criteria_reopened:
  - {task: kyto/0.1/H01/T00, after_batch: 1, criteria: [D1, D2, D3, D4]}
resolves: [OD-M18]
reviews: [{round: 1, role: review, commit: koine@c773442c, verdict: changes, sha256: b11a8013eeefc76e32b6f19144ea6ba05fb46073a1a3088b8623fd7755262f16}]
---

# kyto 0.1 计划变更：`kyto/0.1/H01/T00` 的注入器加列 Raspberry Pi Pico 2 H（2026-12-22）

- 日期：2026-12-22（America/Los_Angeles）；负责人的决定（第 200 批，`OD-M18`）作于同日。
- 性质：负责人批准的计划变更（TS-06，非 ADR）。只改 `kyto/0.1/H01/T00` 一行与由它算出的总预算；重开已勾选的 D1–D4，由补充合入后重新勾选。不选型，不授权采购（TS-11），不授予任何 PASS；按 TS-03 不计入任何任务预算，属 [kyto 0.1 推进队列](../../../plans/kyto-0.1.md#推进队列) P0。
- 依据：批 1 的[比较提案](../../../docs/proposals/kyto-bench-input-display.md)合入后，会话就 D5 提问。负责人对注入器一题自由作答（第 199 批题 2），经澄清选定“Pico 2 H × 2”（第 200 批；推荐项为提案的候选 Pico H × 2，不是所选项）。该题的选项写明：它不是提案的候选，要先做计划变更并补一份比较，选型 ADR 随之推后。原始回答在项目组工件目录（不入库）：`kyto/0.1-line/owner-answers/owner-answers-kyto-199.json`（SHA-256 `24923787d5c2f27900ed5098213e1fb213cdd1edb38e4dc36c148fd6fe0d5ab4`）、`owner-answers-kyto-200.json`（SHA-256 `26086317afa6c280e1ab66c462a7cba59d01465e0cee6d043dfcb9867ab4fa13`）。预算 2→3、总预算 49→50、重开 D1–D4 与由会话合并，已写在第 201 批（不登号）的题面中向负责人说明，那一批的回答不涉及这几项：`owner-answers-kyto-201.json`（SHA-256 `99a47a3ebfba5df7bc237952e26a24c936dc22de9a6c27c46496edd01c84e959`）。
- 基线：`koine@eeb78947`、`kyto@fe075ccc`。

## 为什么要变更

- D1 限注入器 ≤3 个候选，提案已列满（Pico 与 Pico H、CH9329、Zero 2 W）；D5 要在候选中选定 1 个。Pico 2 H（订货号 SC1632，微控制器 RP2350）不在其中，不加列就不能选它。
- D4 限提案 1 个 PR，已用完；预算 ≤2 PR 中余下的 1 个留给 D6 的 kyto PR。补充要另加 1 个 PR。

## 变更

| 位置（`koine@eeb78947`） | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| `koine@eeb78947:plans/kyto-0.1.md:95` 交付物 | 比较提案（……）与负责人设备选型 ADR | 比较提案（……）及其补充（注入器候选 Raspberry Pi Pico 2 H，2026-12-22 的计划变更）与负责人设备选型 ADR | `OD-M18` |
| 同上，D1 | 各列 ≤3 个候选 | 各列 ≤3 个候选，补充另列 1 个注入器候选 Raspberry Pi Pico 2 H（微控制器 RP2350） | `OD-M18` |
| 同上，D4 | 提案按级 1 审完，合入本仓库（1 个 PR） | 提案与它的补充各按级 1 审完，合入本仓库（各 1 个 PR） | `OD-M18` |
| 同上，预算 | ≤2 PR（本仓库 1 个、kyto 1 个），ADR PR 不计 | ≤3 PR（本仓库：提案、补充各 1 个；kyto 1 个），ADR 与计划变更的 PR 不计 | `OD-M18` |
| `koine@eeb78947:plans/kyto-0.1.md:135` | 共 49 个；超过 73 个（1.5 倍）即做计划变更 | 共 50 个；超过 75 个（1.5 倍）即做计划变更 | 由上一行算出 |
| `koine@eeb78947:plans/kyto-0.1.md:3`、`koine@eeb78947:plans/kyto-0.1.md:138` | 止于此前的计划变更 | 各加一句，链接本记录 | 登记 |

D2、D3、D5、D6 的文字，依赖、不含、规模（M）、推进队列位次、链深与其余 13 行都不变。[状态指向页](../../projects/kyto-0.1.md)不改：重开由对账器从本记录推出。

## 会话推出

按规则或先例推出、没有单独请负责人选择的各条：

1. **候选的计数。** 现行上限是“每项 ≤3 个候选”（`koine@eeb78947:plans/kyto.md:139`）。补充是另一项比较，单独计：本份 1 个，不超过 3 个。先例是 [横握重做的计划变更](2026-11-23-landscape-redo-plan-change.md)“会话推出”第 1 条，同样没有另写 ADR。[ADR-0036](../../../docs/decisions/0036-kyma-into-kyto-and-hil.md) 决策 9 与 kyto、krepi 两份目标全集该条目的“≤3 个候选”照此读，正文不改；目标全集的两行随 D5 选型 ADR 改 L2、L3 时一并写明。
2. **重开的范围。** D2、D3 的文字没有改，但都按“每个候选”判，新候选写完之前不成立，所以与 D1、D4 一并重开。先例是 [翻盖键盘补充的计划变更](2026-12-13-clamshell-amoled-plan-change.md)。原有候选已审完的内容不重写、不重审。
3. **补充怎样写。** 在同一份提案文件末尾加“补充一”一节，提案的 YAML 头与原有正文不改（先例 `koine@eeb78947:docs/proposals/kyto-keyboard-clamshell.md:764`）。只写注入器的 P01–P11 与 P19、P22–P28 中属于注入器的部分，并与候选 I1 逐项对照。采集设备不动。
4. **[开工记录](2026-12-21-h01-t00-start.md)的读法。** 开工记录与它冻结的 4 份数据文件都不改，条目数不变；下列各条自本记录合入起改读：
   - R01 的“≤3 候选”照上面第 1 条分份计，补充只列 Pico 2 H；D5 在提案与补充的全部注入器候选中选定；
   - R03 与 R15 的微控制器引入：[ADR-0100](../../../docs/decisions/0100-kyto-landscape-keyboard-decision.md) 只引入 RP2040，选定 Pico 2 H 时由 D5 选型 ADR 新引入 RP2350；
   - R12 与 P28 的“每类 1 个推荐默认”：原提案的推荐默认照原样保留；补充可以另写起草建议，写明与它的关系，由 D5 定（先例是翻盖键盘提案补充一的“比较与起草建议”）；
   - R13 的级 1 评审同样适用于补充：2 个视角、至多 2 轮，另加 1 次复核，审完、CI 通过后由会话合入；只有 D5 选型 ADR 交负责人批准；
   - R15、R16 与 `h01-t00-doc-locations.tsv` L7、L8 的批号各后移一批，D6 的 kyto PR 用预算 3/3；
   - R18 的预算与批次以本记录为准；它的停止条件第 3 项所说“改正文”不含加补充一节。
5. **下游。** `kyto/0.1/H01/T01` 的判据不变，它按选型 ADR 选定的设备写对应关系，仍等本任务关闭。

## 旧新对照

无（不改编号，不拆分或取消任务）。

## 核对

- 依赖图与活动位：没有新增、拆分或取消任务，依赖列不变，链深仍为 4；`kyto/0.1/H01/T00` 仍为 IN PROGRESS、占原有的活动位。
- 预算：14 行的 PR 上限重新相加为 50；`50 × 1.5 = 75`。
- 抽取器与其余检查以本 PR 的 CI 为准。
