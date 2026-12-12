---
kind: plan-change
date: 2026-12-12
tasks: [kyto/0.1/E00/T00, kyto/0.1/M00/T01]
criteria_reopened:
  - {task: kyto/0.1/E00/T00, after_batch: 3, criteria: [D1, D2, D3, D4]}
  - {task: kyto/0.1/M00/T01, after_batch: 2, criteria: [D1, D2]}
adrs: [ADR-0092]
reviews:
  - {round: 1, role: review, commit: koine@5bd19cff, verdict: changes, sha256: e91b0bf83080ba98e7cee8ba7d984c3d7d810bfe441a1f63b433e6e5f34c5b14}
---

# kyto 0.1 计划变更：`E00/T00` 增设窄边 AMOLED 补充三与 `M00/T01` v3 造型重开（2026-12-12）

- 日期/时区：2026-12-12（America/Los_Angeles）。
- 性质：负责人批准的计划变更（TS-06），随 [ADR-0092](../../../docs/decisions/0092-kyto-landscape-amoled-and-dsi-evolution.md) 同 PR 合入（ADR-0039 决策 10），取代已退队草稿 `koine#1193`。重开 `kyto/0.1/E00/T00` 批 3 后 D1–D4 与 `kyto/0.1/M00/T01` 批 2 后 D1、D2（预算均 `≤4→≤5` PR）；`M00/T01` 因 D1 等补充三记 BLOCKED，[批 3 停止记录](2026-12-12-m00-t01-stop.md) 同 PR 合入。不开工新任务、不授权采购、不授 PASS；按 TS-03 不计预算，属 [推进队列](../../../plans/kyto-0.1.md#推进队列) P0。
- 依据：[ADR-0092](../../../docs/decisions/0092-kyto-landscape-amoled-and-dsi-evolution.md) 决策 1–6 与负责人第 166–177 批决定（原文见工件目录 `kyto/0.1-line/decisions.md` 与 `owner-answers-kyto-166.json`–`177.json`）。
- 基线：`koine@29b32841`。

## 负责人的决定与落点

“同所选”指所选即推荐项。

| 批与所选（摘要或原文） | 推荐项 | 落点 |
| --- | --- | --- |
| 第 166–169 批：A/B/C 重画，B/C 取 21700 主画（对照 18650），C 取 15° 仰角＋11.5 mm 底壳；走 TS-06（第 169 批曾批 `koine#1193` 进队及批 3 代理规模，后因第 170 批退队） | 第 166 批题二推荐留 A 不动；其余同所选 | ADR-0092 决策 4；`M00/T01` D1、D2 与预算 ≤5 |
| 第 170–173 批：退队 `koine#1193` 查 16:9 窄边屏；本地预检 7.0″ 16:9 AMOLED 与 6.67″ 20:9 柔性变体 | 第 170 批推荐维持 `E70RF` 加长 C 键区；第 171 批同所选；第 172–173 批自由文本 | 取代 `koine#1193`；ADR-0092 决策 1、4 |
| 第 174–175 批：“暂时按路子2来”；双屏并收；键盘初选非推荐后追补“C 也取 60mm 吧”全系统一 5 行 60 mm；本地预检后起草 ADR 与补充三变更 | 屏选与节奏同所选；键盘推荐 16:9 下 A/B 60 mm + C-75、20:9 下全系 75 mm | ADR-0092 决策 1、2、4；`E00/T00` 补充三与预算 ≤5 |
| 第 176–177 批：“好的，纳入”两阶段 Command Mode 演进（路线 A 优先＋路线 C 兜底＋`GPIO16 TE`）；“可以开始准备了，等窗口结束后交 PR 就行了” | 自由文本 | ADR-0092 决策 3、6；本 PR 本地备齐待窗后提交 |

## 变更

| 位置 | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| [ADR-0039](../../../docs/decisions/0039-kyto-form-families-and-cm5-platform.md) `koine@29b32841:docs/decisions/0039-kyto-form-families-and-cm5-platform.md:19`、[ADR-0061](../../../docs/decisions/0061-kyto-landscape-screen-range.md) `koine@29b32841:docs/decisions/0061-kyto-landscape-screen-range.md:18`、[ADR-0062](../../../docs/decisions/0062-kyto-second-screen-supplement-count.md) `koine@29b32841:docs/decisions/0062-kyto-second-screen-supplement-count.md:18` | 止于 ADR-0062 / 暂无 | 页首“后续变更”加 ADR-0092 注记，正文不改 | 本 PR（负责人批准） |
| [0.1 阶段计划](../../../plans/kyto-0.1.md) `koine@29b32841:plans/kyto-0.1.md:3`、`:63`、`:100` | 止于 ADR-0062；两份屏补充 | 页首加 ADR-0092 变更一句；前提表 `:63` 与 E00 导言 `:100` 改为三份横握屏补充（第三份随 ADR-0092） | 同上 |
| 同页 `kyto/0.1/E00/T00`（`:108`） | 两份补充；至多 1 个非原生；D4 两份补充；预算 ≤4 PR | 增设第三份补充（≤3 个窄边薄型 AMOLED，可含至多 2 个 HDMI 模块，本任务合计至多 3 个非原生，ADR-0092）；D4 改三份补充；预算 `≤5 PR`（本仓库 4、kyto 1） | 同上 |
| 同页 `kyto/0.1/M00/T01`（`:125`） | 2026-11-22 目标与两份屏补充前提；D2 含重开 1 PR；预算 ≤4 PR | 补 2026-12-12 v3 造型（全系 5 行 60 mm 键盘、补充三 7.0″ 16:9 主画＋6.67″ 20:9 变体对照、0 增厚 `50×50×6.5 mm` 驱动板舱位、A/B/C 新造型、21700 主画对照 18650）；前提改等三份屏补充；D2 加 2026-12-12 重画 1 PR；预算 `≤5 PR`（本仓库 4、kyto 1） | 同上 |
| 同页队列预算 `:135` 与 P0 `:140` | 共 44 个（超 66 个变更）；止于 ADR-0062 | 两行各 4→5 后共 46 个（超 69 个即 1.5 倍做计划变更）；P0 登记 ADR-0092 与本变更 | 同上 |
| [0.1 状态](../../projects/kyto-0.1.md) `koine@29b32841:progress/projects/kyto-0.1.md:3`、`:7`、`:15–16`、`:28`、`:34`、`:41–43`、`:72` | 2026-12-11；E00 全 BLOCKED；M00/T01 IN PROGRESS；活动位 H01/T00、M00/T01、M00/T02；止于 OD-M06 | 2026-12-12；`:7` 加一句并顺修同行两处旧裸引用为 `kyto@5c3a799`/`kyma@3dd6dd9`；`:15–16` 里程碑；`:28` `E00/T00` IN PROGRESS（3/5）、`:34` `M00/T01` BLOCKED（2/5，≤300 字符）；`:41–43` 活动位 `E00/T00`、`H01/T00`、`M00/T02`；已决定加 `OD-M07`（不改 `:57` 导言） | 同上 |
| [M00/T01 批 3 停止记录](2026-12-12-m00-t01-stop.md) | — | 新增，记 `M00/T01` 在补充三前提上 BLOCKED | 同上 |

两行依赖与不含、其余 12 行、CP-1–CP-4、CP-F1–CP-W、阶段门、队列位次、依赖图、链深与判据条数不变。

## 会话推出

按规则或先例推出、未单独提问的各条，负责人批准本 PR 即接受：

1. **`kyto/0.1/E00/T00` 补充三（批 4）。** D1、D4 按新文字重开，D2、D3 随之重开，状态页改未勾选、自合并冻结；[批 3 停止记录](2026-12-02-e00-t00-stop.md) 原样保留。补充三写在同一提案新加一节（“合入后要改提案”例外），提案 YAML `batch: 1` 不改，“前提”决策 9 一条加写 ADR-0092。R01 读作补充三另列 ≤3 个窄边 AMOLED（含至多 2 个 HDMI 模块与无 DSC 原生 DSI AMOLED）；R03/R04 照旧，缺项写“未知”，候选不足 3 个不触发停止；R08 写取 AMOLED 理由；R15 照 ADR-0049 决策 1–5；R17 记 `GPIO16 (MIPI0_DSI_TE)` 避开 `GPIO17–GPIO27`；R20 级 1 审完合入，R26 合入后告 `Krepi 0.1`。批 4 合入后记 `kind: stop`（勾 D1–D4，D5 等形态 ADR 而 BLOCKED），D6 顺延批 5；预算 ≤5（本仓库 4、kyto 1）。启动批 4 前问负责人代理数与档位。
2. **`kyto/0.1/M00/T01` 批 3 重开与暂停。** D1、D2 重开、状态页改未勾选；[批 2 记录](2026-12-11-m00-t01-batch2.md) 保留，批 2 图不做纸模。D1 屏取补充三 7.0″ 16:9 主画＋6.67″ 20:9 变体对照，键盘全系 5 行 60 mm 穹顶片，内留 `50×50×6.5 mm` 舱位；R16/R19 被动散热、1.5 mm 壁厚与 C 顶高超 29 mm 非淘汰代价不变。因补充三未合入，本 PR 经 [批 3 停止记录](2026-12-12-m00-t01-stop.md) 记 BLOCKED；补充三合入后解除做批 3（改写同一提案 `batch: 3` 与 3 张新 SVG，批 1/批 2 旧 SVG 留盘保历史 `artifacts:` 有效，合入后按 R25 告 kosmo/krepi），D3 顺延批 4、D5 顺延批 5，预算 ≤5（本仓库 4、kyto 1）。
3. **活动位。** 照 TS-17 重算：`kyto/0.1/E00/T00`（第 5 位，硬件线，IN PROGRESS）、`kyto/0.1/H01/T00`（第 9 位，PLANNED）、`kyto/0.1/M00/T02`（第 14 位，PLANNED）；`kyto/0.1/M00/T01`（第 13 位）BLOCKED 离开活动位。
4. **清单扩大。** 准许 `progress/data/kyto-0.1/e00-t00-sources.tsv` 在批 4 记录 PR 追加补充三出处（TS-06）；其余冻结清单不变。

## 旧新对照

无（不改编号，不拆分或取消任务）。

## 核对

- `atlas ci-extract`（含 `active-slot-mismatch`、`record-size`、`citations` 与 `spec-gate`）、`git diff --check`、状态行 ≤300 字符及级 0 审查处置：见本 PR 描述及 YAML `reviews:`。
