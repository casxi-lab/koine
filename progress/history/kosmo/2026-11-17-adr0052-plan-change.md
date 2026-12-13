---
kind: plan-change
date: 2026-11-17
baseline: [casxi-build@a569d1be]
prs: ["casxi-build#460"]
adrs: [ADR-0053]
findings: [UD-57, UD-58, UD-59]
resolves: [UD-06, UD-15, UD-17, UD-42, UD-43, UD-56, UD-57, OD-U08]
---

# 计划变更记录：kosmo 随 krepi 十版结构的计划变更（ADR-0053）

- 日期/时区：2026-11-17（America/Los_Angeles）。
- 性质：计划变更，负责人 2026-11-17 批准：[ADR-0053](../../../docs/decisions/0053-kosmo-adr0052-plan-change.md) 加 kosmo 交付计划、目标全集与 0.1 状态页的改写。不改任务行、判据、依赖、预算与推进队列，不开工任务；按 TS-03 不计入任何任务预算。
- 依据：[ADR-0052](../../../docs/decisions/0052-krepi-long-term-plan.md)（casxi-build#460）决策 41 要 kosmo 跟改的各项；负责人 2026-11-17 的 R1–R7（见 ADR-0053 的“依据”）。清单与工作记录在项目组工件目录 `kosmo/0.1-line/review-adr0052/plan-change-items.md` 与 `kosmo/0.1-line/plan-change-adr0052/`，不入库。
- 基线：casxi-build main@`a569d1be`；kosmo 的三页与 ADR-0033 同 `d09ad4e`、ADR-0052 合入的 `d044c54d` 上的相同（其间的 #462–#464、#466 只改 kalyx、krepi 与 kyto 的页）。

## 改动

- [kosmo 交付计划](../../../plans/kosmo.md)：版本表的配对与配对的含义一句；分配规则第 7、8 条、线数、验证分级、项目边界、版本与发布、跨项目关系里按 krepi 阶段号写的句子；需求 53 改为已定；“标签”一条加两个已定检查点的括注。
- [目标全集](../../../plans/kosmo-target-scope.md)：分配规则第 6、7 条，锚 R3–R5 与锚 HW，版本结构表与各版小节的配对、前提、检查点与翻盖一句；编程与证明版登记入网与开关的界面（H06、H08 的网络部分，条件内容）；0.2 的门第 3 项；需求对照子表的处置；接口表；CAP 覆盖与打印；UD-41、UD-43 所指的句子。
- [ADR-0033](../../../docs/decisions/0033-kosmo-long-term-plan.md) 页首“后续变更”一条末尾加注记。
- [0.1 状态](../../projects/kosmo-0.1.md)：UD-06、UD-15、UD-17、UD-42、UD-43、UD-56 移到“已处置”，OD-U08 移到“已决定”；UD-23、UD-41 改写归属，OD-U07、UD-27、UD-29 换号，UD-38、UD-55 所引 ADR-0033 的行号加 1；新登记 UD-57–UD-59；导言与“下一步”。

两份计划页的行数不变：编程与证明版的内容加一行 H，范围说明的 SDK 与 I09 两条合为一条，接口表一行写两道门。逐处的替换在工件目录的 `plan-change-adr0052/tools/apply_edits.py`，每处断言恰好命中一次。

本计划变更只办 ADR-0052 的跟改与随之到期的发现；UD-38、UD-46、UD-47、UD-49、UD-50、UD-51、UD-54 归“下一次 kosmo 计划变更”的部分要改 0.1 的任务判据（TS-06），归属不改，留给以后的计划变更。

## 需求 v1 的答复（补记）

[F04/T04 的关闭记录](2026-11-16-f04-t04-close.md) 写明答复到达时补记。“Krepi 目标全集综合规划”2026-11-16 答复，全文在项目组工件目录 `krepi-long-term-2026-11-13/design/relay-kosmo-needs-2026-11-16.md`，逐行表在同目录 `final/fin-needs-table.md`（不入库）；处置后来写定为 ADR-0052 决策 53：

- 59 项有承接，所在版本都不晚于 kosmo 最早需要它的版本；
- 需求 18 待 krepi 0.2 实例化核对；
- 需求 10、11、27、61 只登记为没有定，krepi 0.2 实例化时问；
- 负责人答需求 62（系统配置区）「要，协议先在 krepi 0.4 (Recommended)」（原文在项目组工件目录 `kosmo/0.1-f04-t04/decisions.md`）。

kosmo 的需求对照子表照此逐行注明处置（ADR-0053 决策 10）。

## ADR-0052 的评审

- kosmo 按级 0 评审（一个代理），答复 2026-11-17 发给“Krepi 目标全集调研和版本规划”：35 条中 6 处有异议（KO-05、KO-15、KO-16、KO-18、KO-30 与 KO-34 的一句，都只及写法），14 问都已答，87 处引文核对通过；负责人当日答 R1–R7。全文在项目组工件目录 `kosmo/0.1-line/review-adr0052/reply-sent.md`（不入库）。
- krepi 一侧的处置（回信原文在同目录 `krepi-ack-2026-11-17.md`，不入库）：6 处异议照改；另采纳 KO-23(1)、KO-27、KO-31、问 8、问 13(2) 五处建议；R1–R7 照录进 ADR-0052 决策 41 的 kosmo 表。合并之后对方发来涉及 kosmo 的新行号（`krepi-long-term-2026-11-13/review/send/notice-kosmo.txt`，不入库），本次所引的行号照它与 git 核对。

## 继承与送审

- kyto：kyto 交付计划写“同 kosmo”的只有公开仓库的写法与计划变更的登记两条（`plans/kyto.md:19`、`:76`），本次都没有改，不用告知；kyto 的换号（#464）写的配对与翻盖一句同本次一致。
- kalyx 的 #462 把 `plans/kalyx-target-scope.md` 第 374 行拆成两行：kosmo 研究文档按旧行号引它的几处照入库的提交读，不改；kosmo 的计划页、状态页与 ADR 不引该页第 374 行及其后的行号。
- 级 0 评审一轮（一个代理）：13 条（medium 5、low 8）都已处置，Q1 改问通用的写法，Q5 另问（工件目录 `plan-change-adr0052/review-round1.md`，不入库）。
- 送 krepi 的会话评审（`docs/decisions/0052-krepi-long-term-plan.md:705`「由对方的同一次计划变更一并改写并送相应会话评审」）：2026-11-17 答复（两个视角各一位评审者，只读），14 条中同意 4 条（KM-13、KM-14 已由 krepi 在 casxi-build#466 办），有异议 10 条，都只及写法，照建议改，另采纳 KM-06、KM-07、KM-14 的可选写法。改到的：交付计划配对一句与分配规则第 8 条（KM-01、KM-04）；目标全集的锚 HW、0.5 的产品屏、编程与证明版的检查点、0.8 的首个里程碑、接口表 krepi 0.6 与 0.8 两行、子表需求 12、42、46、52（KM-07–KM-11）；ADR-0053 决策 4、9–11、14、15，“后果与取舍”与复核条件第 2、3 条（KM-03–KM-05、KM-07、KM-10–KM-14）；状态页 UD-23、UD-42、UD-58、UD-59（KM-06、KM-11、KM-13、KM-14）。KM-04、KM-10 写成规则推出的澄清，Q1、Q3 所选不变；UD-58 仍按 Q5 推迟。之后变基到 `a569d1be`。逐条答复与处置在工件目录 `plan-change-adr0052/review.md`（不入库）。

## 负责人的回答

经提问工具，原文照录（题面在项目组工件目录 `kosmo/0.1-line/plan-change-adr0052/owner-questions.md`，不入库）：

| 题 | 所选 | 日期 |
| --- | --- | --- |
| Q1 | 「先行部分 (Recommended)」 | 2026-11-17 |
| Q2 | 「改为复核条件 (Recommended)」 | 2026-11-17 |
| Q3 | 「提到0.8队首 (Recommended)」 | 2026-11-17 |
| Q4 | 「批准合并 (Recommended)」 | 2026-11-17 |
| Q5 | 「推迟并请钉提交 (Recommended)」 | 2026-11-17 |

## 检查

- `scripts/check-docs.py`：PASS；`git diff --check`：无输出。
- 重放：在 `a569d1be` 的干净树上运行 `apply_edits.py`（带 Q1–Q3、Q5 的回答与送审的处置）得到本提交的全部改动。两份计划页行数不变；目标全集编程与证明版一节内旧第 560–577 行后移一行，全仓库引这一段的只有一处，钉在 `casxi-build@d09ad4e`。
- 引文：项目组的 `verify_quotes.py` 按本提交核对本记录、ADR-0053 与负责人问题中的 54 处，全部通过；三页 30 处中不过的 6 处都是改动之前就有的（引实现仓库路径的 4 处、ADR-0029 一处、已处置的 UD-37 一处），UD-38、UD-55 两处随本次改正。
- 残留号：三页中“krepi 0.2–0.5”的剩余命中 83 处、56 行逐行核过，都按 ADR-0052 决策 25 的读法表或配对留下（逐行表在工件目录 `plan-change-adr0052/residual-numbers.md`，不入库）。
