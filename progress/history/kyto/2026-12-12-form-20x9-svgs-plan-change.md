---
kind: plan-change
date: 2026-12-12
task: kyto/0.1/M00/T01
tasks: [kyto/0.1/M00/T01]
criteria_reopened:
  - {task: kyto/0.1/M00/T01, after_batch: 3, criteria: [D1, D2]}
baseline: [koine@4d19de13]
adrs: [ADR-0094]
reviews:
  - {round: 1, role: review, commit: koine@896408c1, verdict: pass, sha256: fec40ccb63b0f8dc93db4ac25a615bca441461fb5ddb3360f3dc83f0cf523b97}
---

# kyto 0.1 计划变更：`kyto/0.1/M00/T01` 补绘 6.67″ 20:9 正式 1:1 布局图与 D3 纸模口径（2026-12-12）

- 日期/时区：2026-12-12（America/Los_Angeles）。
- 性质：负责人批准的计划变更（TS-06），随 [ADR-0094](../../../docs/decisions/0094-kyto-landscape-20x9-formal-svgs.md) 同一 PR 合入（ADR-0039 决策 10）。重开 `kyto/0.1/M00/T01` 批 3 后 D1、D2，将 6.67″ 20:9 柔性 AMOLED 变体升格为正式 1:1 A4 SVG 交付（与 7.0″ 16:9 三张正式图同级并存），明确 D3 纸模仅做 6.67″ 20:9 A/B/C 三套，并将 `M00/T01` 预算由 `≤5` 增为 `≤6 PR`（0.1 总预算 `46 → 47`，1.5 倍线 `69 → 70`）。不开工新任务，不授权采购（TS-11），不授 PASS；按 TS-03 不计预算，属 [推进队列](../../../plans/kyto-0.1.md#推进队列) P0。
- 依据：[ADR-0094](../../../docs/decisions/0094-kyto-landscape-20x9-formal-svgs.md) 决策 1–4 与负责人第 184 批决定（原文见工件目录 `kyto/0.1-line/decisions.md` 与 `kyto/0.1-line/owner-answers/owner-answers-kyto-184.json`，SHA-256 `0effbb561cd50e96edd68a8cdbcd8ef6577948c156ac53ec9b5de953e9d58000`）。
- 基线：`koine@4d19de13`。

## 负责人的决定与落点

“同所选”指所选即推荐项。

| 批与所选（原文或摘要） | 推荐项 | 落点 |
| --- | --- | --- |
| 第 184 批自由文本：“需要的，我更倾向于用 6.67” 在正式定稿中，所以必须加上，纸模也做 6.67” 的” | — | ADR-0094 决策 1、2；本计划变更 |
| 第 184 批题 1：双屏正式入库 + D3 纸模只做 6.67″ 20:9（A/B/C 三套）；走 `ADR-0094` + TS-06（`M00/T01` 预算 `≤5 → ≤6 PR`），补绘 3 张 6.67″ 20:9 正式 1:1 SVG 入库并保留 7.0″ 16:9 的 3 张正式 SVG 作同级对照 | 同所选 | ADR-0094 决策 1–3；`koine@4d19de13:plans/kyto-0.1.md:125`、`:135`；`OD-M09` |
| 第 184 批题 2：共配 8 个业务代理（1 个审本 PR 级 0；7 个用于批 4：起草绘图 1 + 级 1 评审复核 5 + 批 4 记录级 0 审查 1） | 同所选 | ADR-0094 决策 4；会话推出 3 |
| 第 184 批题 3：6.67″ 三张正式 SVG 初稿跑通 3D 零干涉核验后，即在本地导出 1:1 A4 打印用 PDF（不入库；评审若有微调再刷新终版 PDF） | 同所选 | ADR-0094 决策 2、4；会话推出 2 |

## 变更

| 位置 | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| [ADR-0092](../../../docs/decisions/0092-kyto-landscape-amoled-and-dsi-evolution.md) `koine@4d19de13:docs/decisions/0092-kyto-landscape-amoled-and-dsi-evolution.md:21` | 止于 ADR-0093 注记 | 页首“后续变更”追加 ADR-0094 注记，正文不改 | 本 PR（负责人批准） |
| [0.1 阶段计划](../../../plans/kyto-0.1.md) `koine@4d19de13:plans/kyto-0.1.md:3`、`:125`、`:135`、`:140` | 止于 ADR-0093；`M00/T01` D1 6.67″ 仅作变体对照、预算 `≤5 PR`；0.1 预算 `46 / 69` | `:3` 加一句；`:125` 改写 D1（6.67″ 20:9 同级正式画图）、D2（另计 6.67″ 补图 1 PR）、D3（纸模仅做 6.67″ 20:9 A/B/C 三套）与预算 `≤6 PR`（本仓库 5、kyto 1）；`:135` 总预算 `46 → 47`、1.5 倍线 `69 → 70`；`:140` P0 登记 ADR-0094 与本变更 | 同上 |
| [0.1 状态](../../projects/kyto-0.1.md) `koine@4d19de13:progress/projects/kyto-0.1.md:7`、`:34`、`:42`、`:74` | 止于 ADR-0093 与 `OD-M08`；`M00/T01` D1、D2 勾选、PR 3/5、下一步批 4 D3 | `:7` 加一句；`:34` 取消 D1、D2 勾选并记重开待批 4、PR `3/6`、链本记录（第 4 列 ≤300 字符）；`:42` 改为 `批 4，D1–D2；剩余预算 M，≤6 PR，用 3`；`:74` 后新增 `OD-M09`（不改 `:57` 导言） | 同上 |

`kyto/0.1/M00/T01` 的交付物路径、D4、D5、依赖、不含，其余 13 行，CP-F1、CP-F2，阶段门，队列位次，链深与判据条数均不变。

## 会话推出

按规则或先例推出、未单独提问的各条，负责人批准本 PR 即接受：

1. **判据重开与批号顺延。** `kyto/0.1/M00/T01` 在批 3（`koine#1211`、`koine#1213`）后重开 D1、D2，自本 PR 合并起按新文字冻结；批 4 为 6.67″ 20:9 三张正式 SVG 与 `kyto-form-landscape.md`（`batch: 4`）级 1 评审合入，原计划的 D3 纸模顺延为批 5，D5 入库 `kyto mockups/` 顺延为批 6。
2. **文件边界与历史 SVG 保护。** 批 4 提案 PR 仅修改 `docs/proposals/kyto-form-landscape.md` 并新增 3 张 6.67″ 20:9 SVG（`a-v3-20x9-amoled-pouch.svg`、`b-v3-20x9-amoled-uconsole.svg`、`c-v3-20x9-amoled-tilted.svg`），既有 6 张批 1/批 2 历史 SVG 与 3 张批 3 7.0″ 16:9 正式 SVG 共 9 张图逐字节不动；`progress/data/kyto-0.1/m00-t01-sources.tsv` 维持冻结不动；本地导出的 1:1 A4 打印 PDF、验证脚本与高清 PNG 仅存 `kyto/0.1-m00-t01/batch4/`，不入库 `koine`。
3. **代理用量与并行起草。** 按第 184 批，本 PR 与批 4 合计 8 个业务代理（审本 PR 级 0 1 个；批 4 起草绘图 1、级 1 评审复核 5、批 4 记录级 0 审查 1）。批 4 起草可在独立本地 worktree 并行开展，待本 PR 经负责人批准并合入 `main` 后再合入 `main` 并开启批 4 提案 PR 进入级 1 评审。
4. **0.1 预算 1.5 倍线取整与活动位。** 0.1 总预算由 `46` 增为 `47` 后，1.5 倍线按 2026-11-22 既有向下取整先例（`43 × 1.5 = 64.5 → 64`）记为 `70`；活动位维持 `H01/T00`、`M00/T01`、`M00/T02` 不变。

## 旧新对照

无（不改编号，不拆分或取消任务）。

## 核对

- `atlas ci-extract`（含 `active-slot-mismatch`、`record-size`、`citations` 与 `spec-gate`）、`git diff --check`、状态行 ≤300 字符及级 0 审查处置：见本 PR 描述及 YAML `reviews:`。
