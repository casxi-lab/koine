---
kind: plan-change
date: 2026-12-23
baseline: [koine@9e92df61]
reviews: [{round: 1, role: review, commit: koine@d8778560, verdict: changes, sha256: e3fc4c13d7ee3f603a99f40ad4d7b1ce1b64576b7975243f766143558c9aa79f, pr: koine#1646}, {round: 1, role: verify, commit: koine@b6fb9159, verdict: pass, sha256: aeb7c2825cae4df227870979152a5efe5346c903148b194625e8b59faedf2ad7, pr: koine#1646}]
resolves: [OD-D673]
---

# 计划变更记录：koine 0.3 阶段门第 10、12 项写明 kamp 不算（OD-D673）

- 日期/时区：2026-12-23（America/Los_Angeles）。
- 性质：负责人批准的计划变更（[TS-06](../../../docs/governance/task-scoping.md#开工与执行)），只改阶段门两项的文字；阶段级，不写 `task`、`tasks`；照 TS-03 不计入任何任务预算。
- 依据：OD-D673（下一节）。起因是 kamp 2026-12-23 才立项（koine#1627，[ADR-0116](../../../docs/decisions/0116-kamp-project.md)），没有切换到台账，工作态手写在状态页上。
- 基线：koine@`9e92df61`。

## 负责人的决定

**OD-D673**（`decision.open` seq 10098，`decision.answer` seq 10100；回答文件为项目组工件目录的 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261223T1427Z.json` 第 3 题，SHA-256 `4fd32714838e40a59c936bcacf6dee79c78d8b1a3713536beb4f56bb486ec9ab`，`answered_before` 2026-12-23T14:27:52Z）：选推荐项“写明 kamp 不算”，两项各加半句，开一个小的计划变更；kamp 要不要改用台账，留到 0.4 再问。题面写明的代价是 0.3 完工时还有一个项目手写。没有选“等 kamp 也改用台账再完工”。

## 变更

| 位置 | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| [0.3 阶段门](../../../plans/koine-0.3.md#阶段门)第 10 项，“当前阶段的状态页都是指向页”的括注 | ……krino 照 `koine/0.3/C01/T05` 移到 0.4 的，它的一页不算 | 其后加“；kamp 2026-12-23 才立项，没有切换到台账，它的一页也不算，OD-D673，计划变更” | OD-D673 |
| 同节第 12 项，“‘发现登记’‘已处置’两节只是指向”的括注 | ……krino 照 `koine/0.3/C01/T05` 移到 0.4 的，它的一页不算 | 其后加“；kamp 2026-12-23 才立项，没有切换到台账，整个第 12 项都不算它，OD-D673，计划变更” | OD-D673 |

“改为”中的“计划变更”在页面中链接本记录。两处的范围不同：

- **第 10 项只免状态页。** 阶段计划、项目表与提案的头，kamp 照样要过；它的 [0.1 阶段计划](../../../plans/kamp-0.1.md) 是 `koine/0.3/A00/T02` 生效之后新建的，已在门的检查之内。
- **第 12 项整项不算。** 这一项对 kamp 有三处过不了，都因为没有切换：导入范围写“当前各阶段状态页两表的全部行”（[ADR-0082](../../../docs/decisions/0082-koine-findings-ledger.md) 决策 15），kamp 的发现没有导入；各项目的导入记录，kamp 没有；两节只是指向，kamp 的是手写的表。只免最后一处，这一项仍过不了。

## 过门时怎样记

检查点记录把 kamp 另列一行，写明没有切换、不算（OD-D673）：

- 第 10 项：阶段计划的清单照旧列 `plans/kamp-0.1.md`；状态页一处另列 `progress/projects/kamp-0.1.md`。
- 第 12 项：另列 kamp 没有导入记录，与过门时它的发现登记、已处置两表各有几行。

## 不改的

- 任务行、判据、分母、验收依赖、推进队列与预算；台账生效表；kamp 的各页。
- 第 16 项与[目标全集](../../../plans/koine-target-scope.md) 0.3 的退出门：两处的“六个项目”是[台账生效表](../../../docs/governance/tracking.md#台账生效表)中的六行（koine、kalyx、kosmo、kyto、krepi、krino），没有 kamp。退出门的“当前阶段的状态页都是指向页”说的也是这六个；“S04 所列各阶段的发现都已导入台账”由 `koine/0.3/C01` 的六个任务执行，同样没有 kamp。所以这次不改退出门，也没有比它放宽。
- DD-510（kamp 要不要、何时接入台账）照旧 OPEN；本记录写成之后，负责人同日定在 0.4 接入（OD-D674），与本变更相合。
- 不写 ADR：负责人直接定的阶段门读法，不改任何 ADR 的决策。

## 旧新对照

无：不改编号，不拆分、不取消任务。

## 核对

- 第 1–17 项、共用判据与目标全集 0.3 的退出门逐项看过，照字面因 kamp 过不了的只有这两项。最容易想到的另几处：第 4 项写明没有切换的项目另列、不计入；第 7 项准旧读法模块读没有切换的项目的状态页（`koine/0.3/A02/T01` 的 D3）；第 8 项的过渡常量在基线上是空的（`koine@9e92df61:atlas/extractor/spec-gate.ts:95`）；第 11、13 项点名五个项目或各个任务。
- 计划页的行数不变，没有别处以行号引用而断。
- 检查与审查的处置写在 PR 正文。
