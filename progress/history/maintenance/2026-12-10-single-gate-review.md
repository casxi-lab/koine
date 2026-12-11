---
kind: maintenance
date: 2026-12-10
adrs: [ADR-0088]
findings: [DD-300, DD-301]
resolves: [DD-290, OD-D446]
---

# 2026-12-10：单一门的复核结论（DD-290，OD-D436）

- 日期/时区：2026-12-10（America/Los_Angeles）。
- 依据：负责人选推荐项 OD-D436（[ADR-0088](../../../docs/decisions/0088-koine-single-gate-review.md) 依据 1；[koine 0.3 状态](../../projects/koine-0.3.md#已决定)）。不对应任务行，不占活动位，不计入任何预算（OD-D406，先例 OD-D70）。合并照 OD-D446（见[负责人的决定](#负责人的决定)）。
- 为什么有这份记录：DD-290 由 ADR-0088 处置，而 ADR 没有 `resolves` 键。状态页上处置过的发现，处置者由处置记录的 `resolves` 给出（[文档元数据](../../../docs/governance/metadata.md#计划与状态页的表)“承接任务列”一条）；没有记录列出的 RESOLVED，koine 切换时导入器停在 OPEN、等补记录（[文档元数据](../../../docs/governance/metadata.md#发现)“导入”一条）。DD-290 不属任何任务，`decision` 种类要 `task`，所以用维护记录（先例 DD-255、DD-256、DD-291）；维护记录只能处置承接任务为空的发现，DD-290 的承接为“—”（[文档元数据](../../../docs/governance/metadata.md#发现)“处置”一条）。
- 执行：作者代理 1 名，分支 `docs/koine-0.3-adr-0088`，基点 koine@`a2fbb575`（koine#1120 的合并），项目会话其后合入 main koine@`4c793c27`（koine#1123 的合并）；照复核 1 与 OD-D446 由改正代理 1 名改正；原始输出在项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-03/adr-0088/`（不入库）。

## 处置

**DD-290**（`koine/0.3/A04/T02` 的 [计划变更](../koine/2026-12-09-a04-t02-plan-change.md) 登记）：ADR-0086 复核条件第 1 条已触发，复核结论没有承接。ADR-0088 即 OD-D406 所定、记复核结论的新 ADR：维持单一作业与 20 分钟时限，第 1 条照 20 分钟读作 960 s，再超过时由项目会话再问负责人；读数与理由在 ADR-0088 的背景与决策，本记录不复述。DD-290 改 RESOLVED，移到状态页“已处置”末尾。

## 负责人的决定

- **OD-D446**：koine#1124 复核 1 交回之后，项目会话“Koine 0.3 [3feee0]”以问题工具问两题（OD-D445、OD-D446），第 2 题 ADR-0088 怎样批准合并：复核 1 可合并，高 0、中 0、低 11；基线之后 main 上一次 948 s，离 960 s 余 12 s，未触发；模板写 ADR 经负责人批准后合并，OD-D436 没说批准方式。选项：(1)“改后由项目会话合并”（推荐）：照复核的低级意见改完、CI 过了就合并，同 OD-D320、OD-D334；ADR 各条都来自 OD-D436 或规则推出，没有设计定。(2)“改后再请你批准”：改完先问负责人，批准之后再合并。(3)“先不合并”：PR 留着，DD-290 仍 OPEN。回答选 (1)；回答文件 `doc-governance-2026-11-17/koine-03/owner-answers-od-d445.json`（第 2 题），SHA-256 `7dbad9d63774e684fd887d29c17bab19051c1b1135fae9f7dc21a46e4fc9ec4b`，`answered_before` 2026-12-11T02:17:44Z；题面导言同目录 `questions-od-d445.md`，SHA-256 `a30d727a29d6f26beb4b12a4895725e0877594ff1d523c54e2e4bbed05cb68dd`。第 1 题 OD-D445 属 koine#1125，由它自己的 PR 登记。

## 改动

| 位置 | 改动 |
| --- | --- |
| [ADR-0088](../../../docs/decisions/0088-koine-single-gate-review.md) | 新增 |
| [ADR-0086](../../../docs/decisions/0086-koine-single-gate.md) 页首“后续变更” | “暂无”改为 ADR-0088 的注记（改变读法的关系要求注记，[文档元数据](../../../docs/governance/metadata.md#adr)）；正文不改 |
| [koine 0.3 状态](../../projects/koine-0.3.md) | “已决定”加 OD-D436、OD-D446；DD-290 改 RESOLVED、移到“已处置”末尾，“建议归属”末尾写处置；发现登记加 DD-300、DD-301 |

检查与 merge-tree 的结果在本 PR 正文。

## 审查

复核 1 名（未参与编写，以工作流派出）看 koine@`648056bf`，结论“可合并”（高 0、中 0、低 11）：以 GET 复读表中 6 次与基线之后 2 次 main 运行的作业用时，核对 3 次日志的各段秒数与 `nproc`，与 ADR 的表相符；低 1–3 为补上基线之后的 948 s、说明题面的“4 核”、改引决策 3 量法的依据；另提两条中级候选（ADR 合并批准的规则不一；“已决定”结论格中提到的 ADR 被读作决定者）。报告在项目组工件目录 `koine-03/adr-0088/reviewer/report.md`，SHA-256 `b9456a1756ded23f06afd761682f75dcf871ade8205d6192ede99d1bfd240a7f`。处置：低 1–11 照改（低 1–8 改 ADR-0088 与 PR 正文，低 1、低 9、低 10 改状态页 OD-D436、DD-290 两行，低 11 即本节与上文“为什么有这份记录”末句）；两条中级候选登为 DD-300、DD-301（见[发现](#发现)），本 PR 不改；照 OD-D446 不另派核对。

## 发现

- DD-300（中）：ADR 合并要不要负责人批准，规则不一。ADR 模板（`koine@4c793c27:templates/adr.md:15`、`:19`）与 `koine-plan-change` 第 18 步（`koine@4c793c27:tools/skills/koine-plan-change/SKILL.md:29`）写 ADR 经负责人批准后合并；koine 交付计划“合并”一条只列 G 主线的决策 ADR 与退役 `scripts/` 的 ADR，其余 PR 在检查与审查之后由会话合并（`koine@4c793c27:plans/koine.md:109`）。不属任务的 ADR 因此每次另问（ADR-0085 为 OD-D320，本 PR 为 OD-D446）。建议归属：由负责人定，在 koine 交付计划“合并”一条加一类批准方式，或把 ADR 模板与 `koine-plan-change` 改为照各项目交付计划；不是抽取器缺陷，不归预留行；承接“—”。
- DD-301（中）：“已决定”一行“结论”格中提到的 ADR 被读作该项的决定者。抽取器把结论格中的 ADR 引用一律并入决定者（`koine@4c793c27:atlas/extractor/sources/status.ts:1065`–`:1069`），表中的行即给可信度 high（`koine@4c793c27:atlas/extractor/join.ts:352`）；数据包因此有 ADR-0086 → OD-D436、ADR-0086 → OD-D406 的 `concludes` 边，而 ADR-0086 没有对这两项作结论；ADR 头另有决定者的同类在 0.3 页上另有 8 项（OD-D181、OD-D197、OD-D198、OD-D206、OD-D214、OD-D237、OD-D243、OD-D320）；ADR 头没有决定者的行同样如此（如 OD-D406），0.3 页上结论格提到、而“记入”一格与 ADR 头都不含的 ADR 共 60 处（57 行，项目组工件目录 `koine-03/adr-0088/fix/checks/conclusion-adrs.txt`）。台账只读 ADR 头的 `concludes`，不受影响。建议归属：只读“记入”一格与 ADR 头，或把只在结论格中提到、ADR 头另有决定者的 ADR 降为 medium；koine 切换之后“已决定”成为指向页，这一读法只剩已关闭阶段的页。不是本 PR 引起的。不归预留行：这一读法写于 koine@`8c2fc604`（2026-11-12），不是 0.3 的文档结构变化或数据引起的（预留行的范围，`koine@4c793c27:plans/koine-0.3.md:341`），预留行的条目也已满上限 8 个（`koine@4c793c27:progress/projects/koine-0.3.md:49`）；承接“—”。本 PR 的 OD-D446 一行因此不在结论格写 ADR 的编号。
