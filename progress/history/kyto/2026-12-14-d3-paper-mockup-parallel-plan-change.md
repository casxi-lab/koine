---
kind: plan-change
date: 2026-12-14
baseline: [koine@3162100a]
resolves: [OD-M13]
reviews: [{round: 1, role: review, commit: koine@7037534b, verdict: pass, sha256: 0f286cc176990276526498f7f26b4a6a40a5327f63d585ed1271eb36aaeda362}]
---

# kyto 计划变更：放宽桌面纸模 D3 动手批允许并行开启（2026-12-14）

- 日期/时区：2026-12-14（America/Los_Angeles）；负责人的决定（第 193 批，`OD-M13`）作于同日。
- 性质：项目级 TS-06 计划变更（非 ADR；不修改任何任务行、判据、分母、预算、推进队列或 0.1 退出门，不修改已合入的提案与开工记录冻结数据文件，不授权任何采购，不授予任何 PASS；按 TS-03 不计入任何任务预算）。
- 依据：负责人指令同时推进 `kyto/0.1/M00/T02`（翻盖 6.67″）与 `kyto/0.1/M00/T01`（横握 6.67″）两项 D3 纸模。经第 193 批 3 题提问（原始回答文件存项目组工件目录 `kyto/0.1-line/owner-answers/owner-answers-kyto-193.json`，SHA-256 `9b89d25364df6ea2e079b3159fb81368b748fc18a6e0b2bfce5507216430a91b`，同步记于 `kyto/0.1-line/decisions.md` 第 193 批，不入库）：
  1. **题 1（登为 `OD-M13`）**：负责人所选选项为开一份计划变更放宽 `koine@3162100a:plans/kyto.md:149`，允许两个桌面纸模动手批并行开启，会多 1 个计划变更 PR（非推荐项，推荐项为先开 `M00/T02` 批 2 再开 `M00/T01` 批 6）。
  2. **题 2（不登号，按 `OD-D543–OD-D545` 仅引回答文件路径与完整 SHA-256）**：确认制作 6 套 1:1 折纸纸模所需材料与 A4 1:1 打印条件均已齐备（无需走 TS-11 采购），纸模直接放入手上的已开箱 CM5 实物（0.1 只量尺寸、不上电；非推荐项，推荐项为使用折纸附带的等尺寸替代块）。
  3. **题 3（不登号，同上引法）**：批准两批 D3 记录（`M00/T02` 批 2 与 `M00/T01` 批 6）各自上限 2 个业务代理（合计 ≤ 4），级 0 审完且托管 `check` 通过后由会话直接经合并队列合入。
- 基线：`koine@3162100a`。

## 变更

| 位置（`koine@3162100a`） | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| `koine@3162100a:plans/kyto.md:149` | 用实验台（`raspberry-pi-5-a`，与 krepi 共用）或要负责人动手的批，同时只开一个，先后由项目会话排好再问负责人（负责人已定，OD-D207 第 2 题）。 | 保留共用实验台（`raspberry-pi-5-a`）与除桌面纸模外其余动手批“同时只开一个”（`OD-D207` 第 2 题不变）；不使用共用实验台的桌面纸模动手批（如 `kyto/0.1/M00/T01` 与 `kyto/0.1/M00/T02` 的 D3 纸模）可在活动位约束内并行开启，每任务 D3 记录仍各走 1 个本仓库 PR（`OD-M13`），并链接本记录 | 负责人第 193 批题 1（`OD-M13`） |
| `koine@3162100a:docs/governance/task-scoping.md:90`（`TS-17` 行仅 `kyto` 一格） | 用实验台（`raspberry-pi-5-a`，与 krepi 共用）或要负责人动手的批同时只开一个，先后由项目会话排好再问负责人（负责人 OD-D207 第 2 题，由 `koine/0.3/C00/T02` 写进 kyto 交付计划）； | 同步写入上述桌面纸模并行放宽并指向 `plans/kyto.md#任务行与执行`（`OD-M13`）；`raspberry-pi-5-a` 共用实验台串行与其余五项目列一字未改 | 负责人第 193 批题 1（`OD-M13`） |
| `koine@3162100a:docs/decisions/0031-kyma-kyto-hardware-line.md:21` | 页首“后续变更”止于 `ADR-0079` / `OD-D207` 一句 | 末尾追加一句注记说明 `OD-M13` 局部放宽不使用共用实验台的桌面纸模动手批（ADR 正文保留历史、不改） | 负责人第 193 批题 1（`OD-M13`） |
| `koine@3162100a:progress/projects/kyto-0.1.md:3`、`:34–35`、`:78` | 更新时间 `2026-12-13`；`M00/T02` 记“待与 M00/T01 排期 D3 纸模”；“已决定”止于 `OD-M12` | 更新时间为 `2026-12-14`；`M00/T01` 与 `M00/T02` 任务行注明 D3 纸模并行见 `OD-M13`（第 4 列均 ≤ 300 字符）；“已决定”新增 `OD-M13` 行并链接本记录 | 负责人第 193 批题 1（`OD-M13`） |

## 不变项与读法说明

1. **共用实验台串行不变**：`raspberry-pi-5-a` 与 `krepi` 共用，涉及该实验台的批以及除桌面纸模外的其他动手批（开箱、焊接、打印试装、实机鉴定等）仍严格遵守“同时只开一个”（`OD-D207` 第 2 题）。
2. **冻结文件与他项目文件不改**：
   - `progress/data/kyto-0.1/m00-t02-readings.tsv`（`R18`）、已合入的 `docs/proposals/kyto-form-clamshell.md` 与 `progress/history/kyto/2026-12-13-m00-t02-batch1.md` 均保持原样不改，以维持 `2026-12-13-m00-t02-start.md` 冻结的 `artifact_sha256` 与既有提案/历史记录冻结边界；其中涉及 `koine@3162100a:plans/kyto.md:149` 与旧串行排期的表述自本变更合入起均照新条文读。
   - 跨项目治理 ADR [ADR-0079](../../../docs/decisions/0079-koine-plan-page-columns.md)（`koine/0.3/G00/T02`）正文不改；`koine@3162100a:docs/governance/task-scoping.md:90` 仅改 `kyto` 一列，不影响 `krepi`、`kalyx`、`kosmo`、`krino` 与 `koine` 五列。

## 旧新对照

无（不改变任何任务编号、不拆分、不取消任务）。

## 核对

- 改动边界：严格 5 个文件，未触碰任何任务行、判据、分母、预算或推进队列，不改其他项目列与冻结数据文件。
- 体量与格式：本记录 `< 8 KiB`；`progress/projects/kyto-0.1.md` 第 34、35 行第 4 列均 `≤ 300` 字符；新增 diff 行经扫描 0 违规词、0 裸美元符与 0 署名行；`git diff --check` 洁净。
- 抽取器与共享页告知：本机 `atlas ci-extract` 退出 `0`（0 未登记告警、0 陈旧行、0 `active-slot-mismatch`）；因触及 `docs/governance/task-scoping.md`（仅 `kyto` 列），开 PR 时已按 `plans/koine.md` 共享页规则告知在线项目会话，进队前再次告知；级 0 审查报告见 YAML `reviews:`。
