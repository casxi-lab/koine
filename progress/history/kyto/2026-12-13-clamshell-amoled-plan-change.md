---
kind: plan-change
date: 2026-12-13
tasks: [kyto/0.1/E00/T03, kyto/0.1/E00/T04, kyto/0.1/M00/T02]
criteria_reopened:
  - {task: kyto/0.1/E00/T03, after_batch: 1, criteria: [D1, D2, D3, D4]}
  - {task: kyto/0.1/E00/T04, after_batch: 1, criteria: [D1, D2, D3, D4]}
baseline: [koine@da80469d]
adrs: [ADR-0095]
reviews:
  - {round: 1, role: review, commit: koine@8027af0a, verdict: changes, sha256: 049185e50e13da5b7418a97880837309f7b0c3c461a9f7a32d78f80dde2d6fe0}
---

# kyto 0.1 计划变更：翻盖屏 6.5–8.8″、AMOLED 与超薄键盘补充及 `M00/T02` 更新（2026-12-13）

- 日期/时区：2026-12-13（America/Los_Angeles）；基线：`koine@da80469d`（`koine#1218` 合并提交）。
- 性质：负责人批准的计划变更（TS-06），随 [ADR-0095](../../../docs/decisions/0095-kyto-clamshell-amoled-and-thin-keyboard.md) 同一 PR 合入（ADR-0039 决策 10）。放宽翻盖屏至 `6.5–8.8″`，重开 `E00/T03`、`E00/T04` 批 1 后 D1–D4 各增补充一（预算各 `≤2→≤3 PR`），更新 `M00/T02` D1 前提与 6.67″ 三构型（预算保持 `≤3 PR`），0.1 总预算 `47→49`（1.5 倍线 `70→73`）；`M00/T01` 按 TS-18 随同 PR [批 5 停止记录](2026-12-13-m00-t01-stop.md) 暂记 `BLOCKED`。不开工、不授权采购（TS-11）、不授 PASS；按 TS-03 不计预算，属 [推进队列](../../../plans/kyto-0.1.md#推进队列) P0。
- 依据：[ADR-0095](../../../docs/decisions/0095-kyto-clamshell-amoled-and-thin-keyboard.md) 依据段与决策 1–5（第 186–188 批原文与回答文件 SHA-256 见 ADR-0095 与本地 `kyto/0.1-line/decisions.md`）。

## 负责人的决定与落点

“同所选”指所选即推荐项。

| 批与所选（摘要） | 推荐项 | 落点 |
| --- | --- | --- |
| 186-1：翻盖屏 `6.5–8.8″`，`E00/T03` 补充一收 6.67″ + 7.0″ AMOLED 对照（非原生 `1→2`） | 同所选 | ADR-0095 决策 1–2；`kyto.md`；`interfaces.md`；`E00/T03` |
| 186-2：同步评估超薄翻盖键盘，视结果决定是否重开 `E00/T04` | 沿用 Choc 矮轴不重开 | 本地评估完成，第 187 批确认重开 `E00/T04` |
| 186-3：先在本地出 6.67″ 概念图、1:1 预检与草案，待 `koine#1218` 合入后开 PR | 同所选 | 本地完成概念图与 v3 预检，自 `koine@da80469d` 开 PR |
| 187 自由文本：“好的，可以按你说的做吧” | — | ADR-0095 决策 2–5；`OD-M10` |
| 188-1：一次批齐上限 15 个业务代理（本 PR 级 0 审 1 + 两补充各上限 7） | 同所选 | ADR-0095 依据与执行；两补充开批不另问 |
| 188-2：随 `ADR-0095` 按 TS-18 暂记 `M00/T01` BLOCKED（`E00/T03` 补充一合入后解除） | 同所选 | ADR-0095 决策 5；[M00/T01 批 5 停止记录](2026-12-13-m00-t01-stop.md) |

## 变更

| 位置 | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| [ADR-0039](../../../docs/decisions/0039-kyto-form-families-and-cm5-platform.md) `koine@da80469d:docs/decisions/0039-kyto-form-families-and-cm5-platform.md:19`、[ADR-0061](../../../docs/decisions/0061-kyto-landscape-screen-range.md) `koine@da80469d:docs/decisions/0061-kyto-landscape-screen-range.md:18`、[ADR-0092](../../../docs/decisions/0092-kyto-landscape-amoled-and-dsi-evolution.md) `koine@da80469d:docs/decisions/0092-kyto-landscape-amoled-and-dsi-evolution.md:21`、[ADR-0093](../../../docs/decisions/0093-kyto-third-screen-supplement-count.md) `koine@da80469d:docs/decisions/0093-kyto-third-screen-supplement-count.md:18` | 止于 ADR-0093 / ADR-0092 / ADR-0094 / 暂无 | 各追加 ADR-0095 注记，正文不改 | 本 PR |
| [kyto 交付计划](../../../plans/kyto.md#用语) `koine@da80469d:plans/kyto.md:26–27` | 翻盖 `7–8.8″`，重叠 `7.0–7.3″` | 翻盖 `6.5–8.8″`，重叠 `6.5–7.3″` | 同上 |
| [接口清单](../../../docs/architecture/interfaces.md) `koine@da80469d:docs/architecture/interfaces.md:75` | 翻盖 `7–8.8″`、重叠 `7.0–7.3″`、至多 1 非原生 | 改 `6.5–8.8″` / `6.5–7.3″`，注横握（ADR-0092）与翻盖（ADR-0095）例外 | 同上 |
| [0.1 阶段计划](../../../plans/kyto-0.1.md) `koine@da80469d:plans/kyto-0.1.md:3`、`:64`、`:100` | 止于 ADR-0094；T06 仅列原三提案 | `:3` 加 ADR-0095；`:64` 补两份新补充前提；`:100` 导言加两补充 | 同上 |
| 同页 `kyto/0.1/E00/T03`（`:111`） | `7–8.8″`、≤1 非原生、`M，≤2 PR` | 改 `6.5–8.8″`、增 AMOLED 补充一（`≤5`、非原生 `≤2`、两阶段演进与 `GPIO16 TE`、ADR-0093 局部 R03）；`M，≤3 PR` | 同上 |
| 同页 `kyto/0.1/E00/T04`（`:112`） | 无补充、`M，≤2 PR` | 增超薄键盘补充一（`≤3`：`PG1316S` 分立 + `Snaptron` 穹顶片阵列）；`M，≤3 PR` | 同上 |
| 同页 `kyto/0.1/M00/T02`（`:126`） | 原 D1 | D1 定调 6.67″ 主图（附 7.0″ 对照）、`50×50×6.5 mm` 舱位与 Clamshell-A/B/C，前提加两补充；维持 `M，≤3 PR` | 同上 |
| 同页 `:135` 与 P0 `:138` | 总预算 `47`（超 `70`）；止于 ADR-0094 | 总预算 `49`（超 `73`）；`:138` P0 登记 ADR-0095 与本变更 | 同上 |
| [0.1 状态](../../projects/kyto-0.1.md) `koine@da80469d:progress/projects/kyto-0.1.md:3`、`:7`、`:15–16`、`:31–32`、`:34–35`、`:42–43`、`:75` | 2026-12-12；E00 全 BLOCKED；活动位 H01/T00、M00/T01、M00/T02；止于 OD-M09 | 2026-12-13；`:7` 加一句；E00/M00 里程碑更新；`E00/T03`、`E00/T04` 改 `IN PROGRESS`（PR `1/3`）；`M00/T01` 按 TS-18 改 `BLOCKED`（保留 D1–D2、PR `4/6`）；`M00/T02` 补前提；“下一步”改为 `H01/T00`、`E00/T03`、`E00/T04`；加 `OD-M10` | 同上 |
| [M00/T01 批 5 停止记录](2026-12-13-m00-t01-stop.md) | — | 新增，记 `M00/T01` 按 TS-18 暂退活动位 | 同上 |

其余 11 个任务行（含仅随同 PR 停止记录按 TS-18 暂停的 `kyto/0.1/M00/T01`）、依赖、不含、CP、阶段门、队列位次、链深与判据条数不变。

## 会话推出

按规则或先例推出、未单独提问的各条，负责人批准本 PR 即接受：

1. **`E00/T03` 补充一（批 2）**：D1–D4 重开且自本 PR 合并提交起冻结，[批 1 停止记录](2026-11-18-e00-t03-stop.md) 不动；新节追加至 `docs/proposals/kyto-screen-clamshell.md`（YAML `batch: 1` 不改，“前提”补引 ADR-0095）。读法：R01 另列 ≤5 个 AMOLED（含 ≤1 HDMI，合计非原生 ≤2，少于 5 不停）；R03/R04 沿用 ADR-0093 决策 3 与 `E00/T00` 补充三已审副本（复核 SHA-256）；R06 DB83 读作硬件关断 `ELVDD/ELVSS` 或 `OLED_EN`/电源轨；R17 记 `GPIO16 TE`；R20 逐候选填 P34/P35（L-B vs L-L）与 P36；R21 级 1 审完合入，R27 告知 `Krepi 0.1` 与 `Kosmo`。准许 `progress/data/kyto-0.1/e00-t03-sources.tsv` 在批 2 记录 PR 追加出处（TS-06）；批 2 后记 `kind: stop`，D6 顺延批 3。
2. **`E00/T04` 补充一（批 2）**：D1–D4 重开且自本 PR 合并提交起冻结，[批 1 停止记录](2026-11-18-e00-t04-stop.md) 不动；新节追加至 `docs/proposals/kyto-keyboard-clamshell.md`（YAML `batch: 1` 不改）。读法：R01 另列 ≤3 个候选（`PG1316S` 分立 USB `RP2040`、分立 I²C `TCA8418`、`Snaptron` 定制穹顶片阵列，少于 3 不停）；R02/R03 复用 `pg1316-ds`、`E00/T01` 补充一 `Snaptron` 资料与 `cp2-pg1316s-20261213/` 公开副本（复核 SHA-256）；R16、R23（1.0 前不开模）、R26（P33）与 R13（P34）逐候选填齐；R27 级 1 审完合入，R33 告知 `Krepi 0.1` 与 `Kosmo`。准许 `progress/data/kyto-0.1/e00-t04-sources.tsv` 在批 2 记录 PR 追加出处（TS-06）；批 2 后记 `kind: stop`，D6 顺延批 3。
3. **活动位（N=3）与总预算 1.5 倍线**：活动位为 `H01/T00`、`E00/T03`、`E00/T04`；`M00/T01` 按 TS-18 暂记 `BLOCKED`（`E00/T03` 批 2 合入后自动解除），`M00/T02` 离开活动位维持 `PLANNED`。0.1 总预算 `47→49`，1.5 倍线按向下取整记 `73`。

## 旧新对照

无（不改编号，不拆分或取消任务）。

## 核对

- `atlas ci-extract`、`git diff --check`、状态行 ≤300 字符及级 0 审查（F1–F6 全采纳）见本 PR 描述及 YAML `reviews:`。
