---
kind: plan-change
date: 2026-12-13
tasks: [kyto/0.1/E00/T03, kyto/0.1/E00/T04, kyto/0.1/M00/T02, kyto/0.1/M00/T01]
criteria_reopened:
  - {task: kyto/0.1/E00/T03, after_batch: 1, criteria: [D1, D2, D3, D4]}
  - {task: kyto/0.1/E00/T04, after_batch: 1, criteria: [D1, D2, D3, D4]}
baseline: [koine@da80469d]
adrs: [ADR-0095]
---

# kyto 0.1 计划变更：翻盖屏放宽至 6.5–8.8″、增设 `E00/T03` 与 `E00/T04` 补充一并更新 `M00/T02`（2026-12-13）

- 日期/时区：2026-12-13（America/Los_Angeles）。
- 性质：负责人批准的计划变更（TS-06），随 [ADR-0095](../../../docs/decisions/0095-kyto-clamshell-amoled-and-thin-keyboard.md) 同一 PR 合入（ADR-0039 决策 10）。将翻盖屏放宽至 `6.5–8.8″`，重开 `kyto/0.1/E00/T03` 批 1 后 D1–D4（增设 6.5–8.8″ AMOLED 补充一 `≤5` 个候选，非原生上限 `1→2`，预算 `≤2→≤3 PR`）与 `kyto/0.1/E00/T04` 批 1 后 D1–D4（增设超薄翻盖键盘补充一 `≤3` 个候选，预算 `≤2→≤3 PR`），更新 `kyto/0.1/M00/T02` D1 前提与三套 6.67″ 翻盖造型方向（预算维持 `≤3 PR`），0.1 总预算由 `47` 增为 `49`（1.5 倍线 `70→73`）；因两任务并行重开占满 3 个活动位（N=3，ADR-0079 决策 2、14–15），`kyto/0.1/M00/T01` 按 TS-18 随同 PR 的 [批 5 停止记录](2026-12-13-m00-t01-stop.md) 暂记 `BLOCKED`。不开工新任务，不授权采购（TS-11），不授 PASS；按 TS-03 不计预算，属 [推进队列](../../../plans/kyto-0.1.md#推进队列) P0。
- 依据：[ADR-0095](../../../docs/decisions/0095-kyto-clamshell-amoled-and-thin-keyboard.md) 决策 1–5 与负责人第 186、187、188 批决定（原文见工件目录 `kyto/0.1-line/decisions.md`，回答文件 `owner-answers-kyto-186.json`［SHA-256 `cb68d6781a38f485d9ca93ec92e57decba1c2feec4c4bae0a2c4a1ad6d7b11a3`］、`owner-answers-kyto-187.json`［SHA-256 `26b826eacda8592f22c64189c3d3e991563ebab81494a850be80e80521fda57e`］与 `owner-answers-kyto-188.json`［SHA-256 `ca8a398ad5641632b996f5572b162d3728094ef131132827e7b29fa7ffaf03d9`］）。
- 基线：`koine@da80469d`（`koine#1218` 合并提交）。

## 负责人的决定与落点

“同所选”指所选即推荐项。

| 批与所选（原文或摘要） | 推荐项 | 落点 |
| --- | --- | --- |
| 第 186 批题 1：放宽翻盖屏至 `6.5–8.8″`，`E00/T03` 补充一收 6.67″ `20:9`（`DXQ667003-V0` 原生 + `DFR1262` HDMI 兜底）并保留 7.0″ `16:9` AMOLED 对照（非原生上限 `1→2`） | 同所选 | ADR-0095 决策 1、2；`plans/kyto.md`；`interfaces.md`；`plans/kyto-0.1.md` `E00/T03` 行 |
| 第 186 批题 2：同时评估比 Choc 矮轴更薄/更小键距的翻盖键盘，视结果决定是否重开 `E00/T04` | 沿用既有 `E00/T04` Choc 矮轴不重开 | 本地评估完成，第 187 批确认重开 `E00/T04`（ADR-0095 决策 3） |
| 第 186 批题 3：先在本地出 6.67″ 翻盖概念图与 1:1 尺寸预检定调并备草案，待 `koine#1218` 合并后开 PR | 同所选 | 本地完成 3 套概念图、v3 运动学预检与草案，于 `#1218` 合入后从 `da80469d` 开 PR |
| 第 187 批自由文本：“好的，可以按你说的做吧” | — | ADR-0095 决策 2–5；同步重开 `E00/T03`、`E00/T04` 并更新 `M00/T02` D1；`OD-M10` |
| 第 188 批题 1：一次批齐上限 15 个中档业务代理（`ADR-0095` 级 0 审查 1 + `E00/T03` 补充一上限 7 + `E00/T04` 补充一上限 7） | 同所选 | ADR-0095 依据与执行；两份补充开批不另问代理数 |
| 第 188 批题 2：同意随 `ADR-0095` 按 TS-18 暂记 `M00/T01` BLOCKED（保留图纸与折纸 PDF，`E00/T03` 补充一合入后自动解除） | 同所选 | ADR-0095 决策 5；[M00/T01 批 5 TS-18 停止记录](2026-12-13-m00-t01-stop.md) |

## 变更

| 位置 | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| [ADR-0039](../../../docs/decisions/0039-kyto-form-families-and-cm5-platform.md) `koine@da80469d:docs/decisions/0039-kyto-form-families-and-cm5-platform.md:19`、[ADR-0061](../../../docs/decisions/0061-kyto-landscape-screen-range.md) `koine@da80469d:docs/decisions/0061-kyto-landscape-screen-range.md:18`、[ADR-0092](../../../docs/decisions/0092-kyto-landscape-amoled-and-dsi-evolution.md) `koine@da80469d:docs/decisions/0092-kyto-landscape-amoled-and-dsi-evolution.md:21`、[ADR-0093](../../../docs/decisions/0093-kyto-third-screen-supplement-count.md) `koine@da80469d:docs/decisions/0093-kyto-third-screen-supplement-count.md:18` | 止于 ADR-0093 / ADR-0094 / 暂无 | 各追加 ADR-0095 注记，正文不改 | 本 PR（负责人批准） |
| [kyto 交付计划](../../../plans/kyto.md#用语) `koine@da80469d:plans/kyto.md:26–27` | 横握与翻盖在 `7.0–7.3″` 重叠；翻盖 `7–8.8″` | 翻盖改为 `6.5–8.8″`（ADR-0095），两族重叠改为 `6.5–7.3″` | 同上 |
| [接口清单](../../../docs/architecture/interfaces.md) `koine@da80469d:docs/architecture/interfaces.md:75` | 翻盖 `7–8.8″`、重叠 `7.0–7.3″`、每份屏提案至多 1 个非原生 | 翻盖改为 `6.5–8.8″`、重叠 `6.5–7.3″`，并注横握（ADR-0092）与翻盖（ADR-0095）非原生上限例外 | 同上 |
| [0.1 阶段计划](../../../plans/kyto-0.1.md) `koine@da80469d:plans/kyto-0.1.md:3`、`:64`、`:100` | 止于 ADR-0094；T06 翻盖形态前提仅列原三份提案 | `:3` 加 ADR-0095 一句；`:64` 第 4 列追加翻盖屏与翻盖键盘补充一；`:100` 导言加 `E00/T03`、`E00/T04` 各交付一份补充 | 同上 |
| 同页 `kyto/0.1/E00/T03`（`:111`） | `7–8.8″`、至多 1 个非原生、无补充、预算 `M，≤2 PR` | 交付物加补充一；D1 放宽至 `6.5–8.8″`、增设 6.5–8.8″ 窄边薄型 AMOLED 补充一（`≤5` 个，非原生合计至多 2 个，两阶段显示演进与 `GPIO16 TE`，局部 R03 沿用 ADR-0093）；D4 改提案与补充各 1 PR；预算 `M，≤3 PR`（本仓库 2、kyto 1） | 同上 |
| 同页 `kyto/0.1/E00/T04`（`:112`） | 无补充、预算 `M，≤2 PR` | 交付物加补充一（超薄翻盖键盘）；D1 增设补充一 `≤3` 个（超薄笔记本剪刀脚分立方案 + 金属穹顶片阵列）；D4 改提案与补充各 1 PR；预算 `M，≤3 PR`（本仓库 2、kyto 1） | 同上 |
| 同页 `kyto/0.1/M00/T02`（`:126`） | 原 D1（未定调 6.67″ 三形态与两份新补充前提） | D1 增写 6.67″ `20:9` 柔性 AMOLED 主画图（附 7.0″ `16:9` 对照）、`50×50×6.5 mm` 路线 C 舱位、Clamshell-A/B/C 三形态定调，前提加等 `E00/T03` 与 `E00/T04` 两份补充合入；预算维持 `M，≤3 PR` | 同上 |
| 同页推进队列预算 `:135` 与 P0 `:138` | 总预算 `47`（超 `70` 变更）；止于 ADR-0094 | `E00/T03`、`E00/T04` 各 `2→3` 后总预算 `49`（超 `73` 即 1.5 倍做计划变更）；`:138` P0 列表项登记 ADR-0095 与本变更 | 同上 |
| [0.1 状态](../../projects/kyto-0.1.md) `koine@da80469d:progress/projects/kyto-0.1.md:3`、`:7`、`:15–16`、`:31–32`、`:34–35`、`:41–43`、`:75` | 2026-12-12；E00 全 BLOCKED；M00/T01 IN PROGRESS；活动位 H01/T00、M00/T01、M00/T02；止于 OD-M09 | 2026-12-13；`:7` 加一句；里程碑 E00/M00 更新；`E00/T03`、`E00/T04` 改 `IN PROGRESS`（取消 D1–D4 勾选，PR `1/3`，第 4 列 ≤300 字符）；`M00/T01` 按 TS-18 改 `BLOCKED`（保留 D1–D2 与 PR `4/6`，链批 5 停止记录）；`M00/T02` 说明补两份新补充前提；“下一步”改为 `H01/T00`、`E00/T03`、`E00/T04`；“已决定”加 `OD-M10`（不动 `:57` 导言） | 同上 |
| [M00/T01 批 5 TS-18 停止记录](2026-12-13-m00-t01-stop.md) | — | 新增，记 `M00/T01` 按 TS-18 暂时退出活动位 | 同上 |

其余 10 个任务行、依赖列、不含列、CP-1–CP-4、CP-F1–CP-W、阶段门、队列位次、链深与判据条数均不变。

## 会话推出

按规则或先例推出、未单独提问的各条，负责人批准本 PR 即接受：

1. **`kyto/0.1/E00/T03` 补充一（批 2，6.5–8.8″ 窄边薄型 AMOLED）。**
   - 判据：D1、D4 按新文字重开，D2、D3 随之重开，状态页改为未勾选、自本 PR 合并提交起冻结；[批 1 停止记录](2026-11-18-e00-t03-stop.md) 保留不动。补充一写在同一提案 `docs/proposals/kyto-screen-clamshell.md` 新加一节（开工记录“合入后要改提案”例外），提案 YAML `batch: 1` 不改，“前提”决策 1、9 条补引 ADR-0095。
   - 读法改读：R01 读作补充一另列 ≤5 个 6.5–8.8″ 窄边薄型 AMOLED（含至多 1 个 HDMI 输入模块，整份提案非原生合计 ≤2 个，少于 5 个不触发停止）；R03/R04 沿用 ADR-0093 决策 3 对相同 3 款淘宝额外候选的局部放宽及 `E00/T00` 补充三已审副本（须复核 SHA-256）；R06 的 DB83 对 AMOLED 读作硬件关断 `ELVDD/ELVSS` / `OLED_EN`（或 DSI 休眠/模块电源轨关断）；R17 记 `GPIO16 (MIPI0_DSI_TE)` 避开 `GPIO17–GPIO27`；R20（P34/P35 穿铰链 L-B vs L-L 与 P36 视角）逐候选完整填写；R21 级 1 审完合入，R27 合入后告知 `Krepi 0.1` 与 `Kosmo`。批 2 合入后记 `kind: stop`（勾 D1–D4，D5 等翻盖形态 ADR 而 BLOCKED），D6 顺延批 3。
   - 清单扩大：准许 `progress/data/kyto-0.1/e00-t03-sources.tsv` 在批 2 记录 PR 追加补充一出处（TS-06）；其余冻结清单不变。
2. **`kyto/0.1/E00/T04` 补充一（批 2，超薄翻盖键盘）。**
   - 判据：D1、D4 按新文字重开，D2、D3 随之重开，状态页改为未勾选、自本 PR 合并提交起冻结；[批 1 停止记录](2026-11-18-e00-t04-stop.md) 保留不动。补充一写在同一提案 `docs/proposals/kyto-keyboard-clamshell.md` 新加一节（“合入后要改提案”例外），提案 YAML `batch: 1` 不改。
   - 读法改读：R01 读作补充一另列 ≤3 个超薄翻盖键盘候选（`Kailh PG1316S` 分立 USB `RP2040`、分立 I²C `TCA8418` 与 `Snaptron` 定制金属穹顶片阵列，少于 3 个不触发停止）；R02/R03 准许复用已在盘 `pg1316-ds`（`CPG1316S01D02-data-sheet.pdf`）、`E00/T01` 补充一已审 `Snaptron` 资料与本次归档的 `cp2-pg1316s-20261213/` 公开零售渠道副本（须复核 SHA-256）；R16（ADR-0049 决策 5）、R23（1.0 前不开模）、R26（P33 合盖压键高度与触发行程）与 R13（P34 L-L vs L-B 穿铰链线数）逐候选填写；R27 级 1 审完合入，R33 合入后告知 `Krepi 0.1` 与 `Kosmo`。批 2 合入后记 `kind: stop`（勾 D1–D4，D5 等翻盖形态 ADR 而 BLOCKED），D6 顺延批 3。
   - 清单扩大：准许 `progress/data/kyto-0.1/e00-t04-sources.tsv` 在批 2 记录 PR 追加补充一出处（TS-06）；其余冻结清单不变。
3. **活动位（N=3，ADR-0079 决策 2、14–15）与 `kyto/0.1/M00/T01` TS-18 顺让。**
   - 按推进队列 TS-17，本 PR 合并后三个活动位为 `kyto/0.1/H01/T00`（第 9 位，PLANNED）、`kyto/0.1/E00/T03`（第 11 位，IN PROGRESS）与 `kyto/0.1/E00/T04`（第 12 位，IN PROGRESS）。
   - 第 13 位已开工任务 `kyto/0.1/M00/T01` 按 TS-18 经同 PR 的 [批 5 停止记录](2026-12-13-m00-t01-stop.md) 暂记 `BLOCKED`（保留已勾 D1–D2、6 张正式 SVG 与本地折纸 PDF）；待 `E00/T03` 批 2 完成后即自动释放第 2 活动位解除暂停。未开工的 `kyto/0.1/M00/T02`（第 14 位）离开活动位维持 `PLANNED`。
4. **0.1 预算 1.5 倍线。**
   - 总预算由 `47` 增为 `49`，1.5 倍线按既有向下取整先例（`49 × 1.5 = 73.5 → 73`）记为 `73`。

## 旧新对照

无（不改编号，不拆分或取消任务）。

## 核对

- `atlas ci-extract`（含 `active-slot-mismatch`、`record-size`、`citations` 与 `spec-gate`）、`git diff --check`、状态行 ≤300 字符及级 0 审查处置：见本 PR 描述及 YAML `reviews:`。
