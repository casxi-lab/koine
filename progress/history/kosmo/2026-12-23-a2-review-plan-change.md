---
kind: plan-change
date: 2026-12-23
baseline: [koine@6b21c62dd]
resolves: [OD-U149]
reviews: [{round: 1, role: review, commit: koine@efb5e6e4b64c6984cf52c5809f0cd085469f3f19, verdict: pass, sha256: f7a78e03dc9d8e3f7185a61949259a6207377b1e4d447904b3cd01abdb929034, pr: koine#1664}]
---

# 计划变更记录：kosmo 的 A2 规格由两名审查者审（OD-U149），另改三处 kamp 旧句

- 日期/时区：2026-12-23（America/Los_Angeles）
- 性质：负责人批准的计划变更（TS-06），由项目会话做；按 TS-03 不计任务预算。没有改任务行
- 依据：
  - OD-U149：负责人选推荐项“跟着改成两名”：“一名看需求，一名看 Lean 是否严格；没有复核者，取更严的结论，改动由一名确认者核对；另照 krepi 的对照表、改错试验、核登记原文三样要求。你仍只抽查。kosmo 的计划本来就写着 A2 的组织照 krepi，这样两边一致，代价是每份规格多一名审查者。”另一项为“保留一名”，把“按 krepi 的”去掉。回答文件 `kosmo/owner-answers/owner-answers-kosmo-20261223T1612Z.json`，SHA-256 `9b15be21207eb634e5635a832d55234dcdefb9379d82f935334ed63127770689`
  - [ADR-0117](../../../docs/decisions/0117-krepi-a2-spec-review.md)（krepi 的规则，koine#1652）决策 5：它只约束 krepi，kosmo 改不改由 kosmo 的项目会话问负责人
  - [ADR-0116](../../../docs/decisions/0116-kamp-project.md)（kamp 立项）决策 10，与“关系”中 ADR-0033 一条（IF-12 的补登推后到 `kamp/0.1/C01/T00`）；kamp 的发现 WD-03
- 基线：koine@`6b21c62dd`

## 变更

| 位置 | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| [交付计划](../../../plans/kosmo.md#精简规则)评审分级“A2 规格（0.5 起）”一行 | 按 krepi 的 A2 审查规则：一名审查者从需求出发、先审性质层，3 轮，负责人抽查 | 两名，一名从需求与契约、一名从 Lean 严格性出发，仍先审性质层；不设复核者，取更严的结论，3 轮；修改由一名确认者核对；仍由负责人抽查。三样要求同 krepi | OD-U149 |
| 同一行 | 没有写换不换另一家 | 读作级 2，至少一名换另一家 | 规则推出：[ADR-0084](../../../docs/decisions/0084-koine-agent-model-effort.md) 决策 9、12，[ADR-0085](../../../docs/decisions/0085-koine-single-view-same-vendor.md) 决策 1 |
| 交付计划“护栏”一节的护栏 13 | 审查按 A2 的规则，链接指“验证分级”，那一节没有写审查 | 链接改指评审分级“A2 规格”一行 | 只改指向 |
| ADR-0085 页首“后续变更” | 只有 kalyx 一句 | 加 kosmo 一句：0.5 起的 A2 规格不再是单视角；正文不改 | 规则推出 |
| [目标全集](../../../plans/kosmo-target-scope.md) krepi 0.2 的 IF-12 一行 | kamp、kyklo 与数据应用在各自立项时补登 | kyklo 与数据应用照旧；kamp 由 `kamp/0.1/C01/T00` D3 补登，期限同 krino，仍在 krepi 0.2 实例化之前 | 规则推出：ADR-0116 |
| 同页 kamp、kyklo、krino 一行 | kamp、kyklo（各自立项时） | kamp 已立项，自 0.1 起以 submodule 锁 kosmo 的标签提交；kyklo 仍为立项时 | 规则推出：ADR-0116 决策 10 |
| 同页“视图数据契约的主机切片”一条 | kamp、kyklo 没有 Project，切片没有调用者 | 写明这是当时的情形；kamp 已立项，并请 kosmo 把切片提前、由它的主机绘图台作首个调用者，还没有定。切片的排位不变 | 立项一句为规则推出：ADR-0116；请求只照录 [kamp 目标全集](../../../plans/kamp-target-scope.md) 的 kosmo-2 之一 |

## 为什么

- **两名审查者。** 交付计划原先引 krepi 的规则写“一名”，krepi 当天改成了两名，这句就对不上了。kosmo 要做 A2 的是显示服务器的可信核心，管输入路由、焦点与可信标示；规格与契约或代码不一样时，证明查不出来，后面也没有精化兜底（ADR-0117 背景第 5 条）。
- **三处旧句。** kamp 于 2026-12-23 立项，目标全集还照“没有立项”写。kamp 的补登行由它自己的任务加，不在这里。

## 不变的

- 第一份用到新规则的是 0.5 的规格行，现在还没有实例化；0.3 的任务、预算、依赖与队列都不受影响。
- 轮数上限仍为 3。A2 之外各级的评审不变。kyto 的评审分级自己写，没有引这一行，不必跟着改。
- 图形视图的切片放不放进插入的主机版本，kamp 有请求（kamp 目标全集的 kosmo-2 之一），到插入主机版本时再定，本次不表态。

## 旧新对照

无：没有新增、拆分、取消或改号，没有重开已勾选的判据。

## 核对

- 改动只落在上表所列的 6 行；表格列数不变，所加链接的页面与锚点由 PR 上的 CI 核对。
- 审查：级 0，1 人 1 轮，看 koine@`efb5e6e4`，结论通过：低 4、建议 5。低 4 条与建议中的 4 条都采纳；建议 4 不采纳：`docs/research/kosmo-target/` 有 5 处同类旧句，是写作当时的研究文字，规则以交付计划与目标全集为准。改动由项目会话自己核过。报告在工件目录 `kosmo/0.3-line/plan-change-3/review/r1.md`
- 告知：合并前告诉了 kamp 与 krepi 的项目会话；共享页面的告知写台账 `notice.send`，给 krepi、kalyx、kyto、krino 与 koine
