---
kind: plan-change
date: 2026-12-14
baseline: [koine@6d86f459]
findings: [KD-374]
resolves: [OD-K82, OD-K83]
reviews: [{round: 1, role: review, commit: koine@486a7742, verdict: changes, sha256: 0247470bd86adb79e18b7d5598b1aae899f4ad8485483926c1f26490d8fa06b9}, {round: 1, role: verify, commit: koine@03f01ecf, verdict: pass, sha256: a9e39cf0958cc01d145ea4d8408b9dea4ee76c9c30fa104cb2ee67e4cf19a4b4}]
---

# 计划变更记录：kalyx 同步一句改为“经计划变更追加的除外”（ADR-0096 决策 19）

- 日期/时区：2026-12-14（America/Los_Angeles）。
- 性质：负责人批准的计划变更（TS-06，OD-K83）。改两页中写 kalyx 同步的一句：
  - 交付计划 [跨项目关系](../../../plans/krepi.md#跨项目关系)“形式化工具”一条；
  - 目标全集 DR40 一行（[形式化工具](../../../plans/krepi-target-scope.md#形式化工具)）。

  两处都写 kalyx 照抄 krepi 的形式化工具之后“版本内不再同步”。kalyx 0.3 的实例化（[ADR-0096](../../../docs/decisions/0096-kalyx-0.3-instantiation.md)，koine#1267 合入 `koine@6d86f459`）改了 kalyx 一侧的同一句（决策 1，读法见“变更”表下）。决策 19 要 krepi 交付计划的同一句由 krepi 的下一份计划变更改成同样的写法，在此之前两页暂不一致、以 ADR-0096 决策 1 与 kalyx 交付计划为准。本变更就是那一份。
  - 决策 19 只点名交付计划。DR40 一行是同一句，`krepi-456` 的题面列了它，Kalyx 0.3 实例化会话的合并告知也指出了它，所以一并改。
- 只改对 kalyx 做法的描述，不改 krepi 的义务：同一条后文“照抄不给 krepi 增加义务……krepi 不承担 kalyx 的兼容义务”不变；krepi 的任务行、判据、推进队列与预算都不变（ADR-0096 决策 19 第一点）。
- 登号：
  - OD-K83 是本变更的内容与批准。
  - 另登 OD-K82，即 `krepi-454` 第 2–4 题，是 koine 0.3 征询 krepi 页面的三题。本 PR 不改 krepi 的计划文字，由 `koine/0.3/C00/T04` 批 4 照这一决定改写 krepi 目标全集的几行（见“依据”）。照该回答文件的写法，随下一次 krepi 状态页的改动登入，先例是 OD-K74（`krepi-417`）。
- 预算：单独一个 koine PR，不计任何任务的预算（TS-03）。
- 依据：
  - 负责人 `krepi-451` 第 2 题（选“现在做，:283 等 kalyx PR 合并后另改”，推荐项；未选：现在做，:283 一并改；等 V05/T00 开工记录合并后再做）：
    - 这一句在前一份 [计划变更](2026-12-14-prereq-plan-change.md#发现) 中记为一行（低）发现，去向是 kalyx 实例化 PR 合并后的下一份 krepi 计划变更。那一行只写在已合并的记录中、没有进发现登记，由本变更了结，不另改状态页。
    - 题中的 `:283` 是征询方所看提交上的行号，在本记录的基线上是 `koine@6d86f459:plans/krepi.md:285`。
  - 负责人 `krepi-456`（选“现在做”，推荐项；未选：等批 1 记录时一起；先不做）：只定本变更现在做，与暂停中的 `krepi/0.1/V05/T00` 批 1 无关，不登号。
  - 负责人 `krepi-457`（选“批准并开 PR”，推荐项；未选：只批①④⑤⑥，不要推出的改写；先给我看改动再定）：照 TS-06 批准本变更。题中逐处写明“变更”表的三处（其中两处改写标明是推出的）、OD-K82、OD-K83 与“发现”一节的 KD-374。计划变更的批准照“登不登号”一条登号，记为 OD-K83。合并的批准另问，不登号。
  - 负责人 `krepi-454` 第 2–4 题（都是推荐项），登为 OD-K82：
    - 由来：koine 0.3 项目会话在 `koine/0.3/C00/T04` 批 3（koine#1266，迁移 krepi 的代码页）的确认清单中，把五处标为待 krepi 负责人定，分作三题：第 (4) 部分，以及第 (2) 部分的候选第 18、22、36、40 行。
    - 第 2 题：代码页“拆分的代码”中 10 行 13 处，所挂条目的相对位置写作“浮动”“待定”。这两个词照留，由 koine 在 [文档元数据](../../../docs/governance/metadata.md) 三格的文法中加上（koine 负责人另批，登在 koine）。
      - 未选：改写为“本版”；krepi 另给写法。
    - 第 3 题：候选表第 18 行（v0.5「证明：创建通路、调度调整与关机复位入口」）、第 36 行（v0.9「采集、外设控制与小组件」）读作前提，与旧读法相同。
      - 未选：都只作提及；18 前提、36 提及。
    - 第 4 题：第 22 行（v0.6「多核收益与满载交互」）、第 40 行（v1.1「教师端与课堂」）读作前提，各加 1 条前提边。22 行与 `koine@6d86f459:plans/krepi-target-v0.2.md:51` 中同一引用的读法一致。
      - 未选：照候选只作提及；22 前提、40 提及。
    - 第 1 题是 koine#1264 的合并批准，不登号。
  - 回答文件在项目组工件目录 `artifacts/krepi/answers/`，不入库：
    - `owner-answers-krepi-451.json`（SHA-256 `8c21314061f8aa7483de9217f2883651fadb86dc9a451fc94747a35c98a2d1e0`）；
    - `owner-answers-krepi-454.json`（`ecd3881ad8b6568a4c4c7780d5fdc7c22fe4b9bbc9cb75410ea52f0c45a4d120`）；
    - `owner-answers-krepi-456.json`（`12c65259723156c87c649949cc6e411a252811fadf98fb4745a5f46ed9d540c3`）；
    - `owner-answers-krepi-457.json`（`09b4a62fa68f4825695022ee3ad95a8f12e79e85f27130baadf415ef4afe3f11`）。
- 基线：`koine@6d86f459`。

## 变更

| 位置 | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| [交付计划](../../../plans/krepi.md#跨项目关系)“形式化工具”一条第二句 | 首次照抄之后每版实例化时对照 krepi main 同步一次，版本内不再同步，镜像按摘要取自 krepi（OD-C01 取照抄，ADR-0028；各版的基线与做法见 kalyx 交付计划）。 | 首次照抄之后每版由该版的同步任务对照 krepi main 同步一次，版本内不再同步，经计划变更追加的除外，镜像按摘要取自 krepi（OD-C01 取照抄，ADR-0028；同步的基线与追加见 ADR-0096 决策 1、19，各版的基线与做法见 kalyx 交付计划；计划变更）。 | OD-K83（`krepi-457`） |
| 同一条末句 | krepi 的工具与镜像改动到 kalyx 下一版同步时才带入 | krepi 的工具与镜像改动到 kalyx 下一次同步时才带入 | 同上 |
| [目标全集](../../../plans/krepi-target-scope.md#形式化工具) DR40 一行“后果”一格 | kalyx 在固定的 krepi 提交上照抄，0.3 起每版实例化时同步一次，版本内不再同步（OD-C01 取照抄，ADR-0028） | kalyx 在固定的 krepi 提交上照抄，0.3 起每版由该版的同步任务同步一次，版本内不再同步，经计划变更追加的除外（OD-C01 取照抄，ADR-0028；ADR-0096 决策 1、19；计划变更） | 同上 |
| [状态页](../../projects/krepi-0.1.md#已决定) | — | 新登 OD-K83、OD-K82，记入本记录；[发现登记](../../projects/krepi-0.1.md#发现登记) 加 KD-374 | OD-K83；OD-K82 为 `krepi-454` |

“改为”一列中的 ADR-0028、ADR-0096、kalyx 交付计划与“计划变更”在页面中是链接，“计划变更”指本记录。

三处的读法：
- “经计划变更追加的除外”照 ADR-0096 决策 19 与 kalyx 交付计划（`koine@6d86f459:plans/kalyx.md:175`）逐字取用。
- “每版由该版的同步任务”是由决策 1 推出的：同步的基线由“实例化当日的 krepi main”改为在同步任务的开工记录中冻结，写法取 kalyx 交付计划的同一句。
- “下一次同步”也是推出的：版本内可以经计划变更追加同步之后，“下一版同步时才带入”不再准确。

不改的：
- 旧编号对照 `koine@6d86f459:plans/krepi-id-migration.md:696–703` 写 kalyx 0.2 实例化时的改动，已退役（ADR-0071），照留。
- kosmo 交付计划 `koine@6d86f459:plans/kosmo.md:242` 的同一句属 kosmo，由 kosmo 自己改（ADR-0096 决策 20）。

## 旧新对照

无。

## 发现

- KD-374（中，登进发现登记）：Kalyx 0.3 实例化会话在 koine#1267 的开 PR 告知中提出，kalyx 0.3 的 A3 目标 series summer（`kalyx/0.3/V03/T01`）边界上有 num-* 的调用，要用 num-rational 的库模型差分。
  - 目标全集 0.2「证明门的预算、复用与进展登记」写的库模型差分只有 Vec、Box、num-bigint（`koine@6d86f459:plans/krepi-target-v0.2.md:53`、`koine@6d86f459:plans/krepi-target-scope.md:745`）；加 num-rational 会改这个条目的交付物，所以是中级（TS-08）。
  - kalyx 0.3 不等它：受影响的部分经 kalyx 负责人登号的决定确认后记 OPEN，承接 kalyx 0.4（`koine@6d86f459:plans/kalyx-0.3.md:205`）。
  - 去向：krepi 0.2 实例化时，与该条目的库模型差分一起定是否加 num-rational；0.1 不改。
- （低）koine#1268（OD-D552）在本记录的基线之后合并（`koine@b4c11d82`），把所挂条目的相对位置由三个词扩为五个（加“浮动”“待定”）；krepi 仍只列三个词的两处（`koine@6d86f459:plans/krepi-target-codes.md:542`、`koine@6d86f459:docs/research/krepi-target-foundations.md:78`）由 krepi 自定。代码页那一节冻结到 `koine/0.3/C00/T04` 批 3 的合并告知，所以去向是批 3 合并之后、下一份改 krepi 代码页的改动，研究页一并。

## 核对

- 检查（日志在项目组工件目录 `artifacts/krepi/sync-plan-change/`）：在改好的 worktree 上带 `--worktree` 重做数据包，抽取器以 0 退出，没有 `active-slot-mismatch`，活动位为 `krepi/0.1/V03/T01`、`krepi/0.1/F03/T04`、`krepi/0.1/V05/T00`；`ci-extract` 在以 main 为第一父的临时合并提交上以 0 退出。首次起草把 num-rational 一条登为低级并写进发现登记，抽取器以 `finding-severity` 拒收（低级不进发现登记）；复核 R1 改定为中级后照登。
- 护栏 9（[交付计划](../../../plans/krepi.md#护栏)）：只改文字，依赖图不变；抽取器报链深 11、跨里程碑移交 3、BLOCKED 0，与基线相同。与 main 的数据包相比，涉及 krepi 的边只多一条 `concludes ADR-0096→OD-K83`（OD-K83 的结论格提到 ADR-0096）。
- 派生处：照 [跟踪约定](../../../docs/governance/tracking.md#编号与变更) 的八类逐类看过。没有新增任务行，八类都不涉及；krepi 页面上写 kalyx 同步的只有本变更改的两处。
- 审查：级 0（[交付计划](../../../plans/krepi.md#任务行与执行)“审查”一条），1 轮。第 1 轮强复核看 `koine@486a7742`：改后可合并，中 1、低 6，都采纳。
  - R1：num-rational 一条会改目标全集条目的交付物，定为中级，登 KD-374。
  - R2：OD-K83 写出两处推出的改写。
  - R3：`krepi-457` 的写法，决策 19 只点名交付计划一句，指明“发现”一节的哪一行。
  - R4：OD-K82 由批 4 照改。
  - R5：改引 `krepi-target-v0.2.md:53`。
  - R6：五处三题、钉 v0.2:51、`koine@6d86f459`。
  - R7：删去重复。
  - 改正在 `koine@7e5aa9da`，负责人的批准填在 `koine@03f01ecf`。第 1 轮轻确认看 `koine@03f01ecf`：通过，R1–R7 都照改，没有多余改动，没有新发现。
  - 报告存在项目组工件目录 `artifacts/krepi/sync-plan-change/review/`：`rec-R1.md`，SHA-256 `0247470bd86adb79e18b7d5598b1aae899f4ad8485483926c1f26490d8fa06b9`；`rec-V1.md`，SHA-256 `a9e39cf0958cc01d145ea4d8408b9dea4ee76c9c30fa104cb2ee67e4cf19a4b4`。
