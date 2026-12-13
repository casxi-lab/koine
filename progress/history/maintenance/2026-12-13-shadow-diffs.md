---
kind: maintenance
date: 2026-12-13
findings: [DD-352, DD-353, DD-354, DD-355]
resolves: [DD-352, DD-353, DD-354, OD-D537]
---

# 2026-12-13：影子日报的三类差异：渲染页与抽取器取 T56 的工作状态，对照只比预算的规模、上限与已用，DD-310 的补记录（OD-D537，DD-352–DD-354）

- 日期/时区：2026-12-13（America/Los_Angeles）。
- 依据：`koine/0.3/C01/T00` 的 D2 要影子日报每天差异为 0；12-12 的日报（koine@`65710f63`，ledger@`36e21928`）与 12-13 的预读（koine@`30e2d230`，ledger@`e0216d65`）各有 13 条差异，分三类。只读调查报告在项目组工件目录 `koine-03/shadow/prep/report.md`（SHA-256 `ddadb6829be3b471756819ade3a5a2b2af9d218dff6f5f43f47449073adf9ea1`，下称调查报告）。类 2 与类 3 照负责人的回答（见[负责人的决定](#负责人的决定)）由一个 `atlas/` 维护 PR 修，照 OD-D327 派；类 1 由项目会话定以 `kind: review` 的补记录消，不问负责人。不对应任务行、不占活动位、不计预算；不写 ADR（理由见[改法](#改法)末段）。先例：koine#1207 的[维护记录](2026-12-12-ledger-agent-limit-rollback-peer.md)。
- 执行：写作者代理 1 名，分支 `koine/maint-shadow-diffs`，基点 koine@`30e2d230`，先用 Skill 工具调用 `koine-line`、`koine-impl-pr` 与 `koine-record`；审查与改正见[审查](#审查)；原始输出在项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-03/maint-shadow-diffs/`（不入库，下称工件目录）。

## 问题

三类的根因、钉行与消法见调查报告第 1 节；所钉各段到基点未变。页一侧读 git 上的状态页，导出一侧读 `ledger` 分支上的渲染页与 T56，“下一步”由 `nextSteps` 算出。

- **类 2，预留行（5 条，DD-352）**：渲染页的任务表取投影的 `work`（koine@30e2d230:atlas/ledger/import/render.ts:135，头注 `:10–11` 同），T56 取活动位函数的（koine@30e2d230:atlas/ledger/export/snapshot.ts:161–163；空闲的预留行为 PLANNED，koine@30e2d230:atlas/shared/ledger/next.ts:242、`:281`）。抽取器读导出时取渲染页的行（koine@30e2d230:atlas/extractor/join.ts:620），T56 的 `work_state` 已读入（koine@30e2d230:atlas/extractor/lib/ledger-view.ts:214）却只用 seq、start 与 slot（join.ts:1402–1403）；IN PROGRESS 读作批在途（koine@30e2d230:atlas/extractor/page-slots.ts:60–62）。所以 `koine/0.3/A04/T00` 在导出一侧为 IN PROGRESS、占活动位，`koine/0.3/C01/T02` 被挤出，A04 与 0.3 的计数随之不同。页对：空闲的预留行为 PLANNED（共用判据 SR）。
- **类 1，DD-310（2 条，DD-353）**：DD-310 由 koine#1161 登记并处置（ADR-0091 决策 8），状态页上为 RESOLVED，没有任何记录列它，导入器照“等补记录”留在 OPEN（koine@30e2d230:atlas/ledger/import/importer.ts:509–514）。两边都合规则。
- **类 3，“下一步”的剩余预算（6 条，DD-354）**：页照 koine@30e2d230:docs/governance/metadata.md:419 的例句与 T10（`:966`）写短式“M，≤4 批，用 1”；函数照 ADR-0081 决策 30 写首子句连同括注、其余子句与“用 n”（koine@30e2d230:atlas/shared/ledger/next.ts:426–431）；对照只去掉空白、反引号与链接写法（koine@30e2d230:atlas/ledger/shadow/compare.ts:86）。

## 负责人的决定

- 调查报告交回之后，koine 0.3 项目会话“Koine 0.3 [6ba1b5]”以问题工具一次问两题，都选推荐项；回答文件 `koine-03/owner-answers-koine-20261213T2104Z.json`（SHA-256 `b9728cd2fe2ee68091394e77473b47ea93aff98e530125b96eb6c3e58bd91832`，`answered_before` 2026-12-13T21:04:57Z）。
- 第 1 题“先修，重装合成一次”：类 2 先修，合并之后与 koine#1224 合并后的那次重装（OD-D515）合成一次，负责人只跑一次 sudo；koine#1225 与重装相应推迟。操作性的回答，不登号（OD-D531）。
- **OD-D537**（第 2 题）“改对照工具，认作写法差异”：同一个 PR 把 `atlas/ledger/shadow/compare.ts` 改为只比规模、上限与已用，不重装；这属写法差异，不算放宽冻结的 D2。本记录把它登进“已决定”。

## 改法

| 位置 | 改动 |
| --- | --- |
| `atlas/ledger/import/render.ts` | `RenderOptions` 加可选的 `work(task)`：给了就以它为任务表的工作状态，否则照旧取投影。导出的 `exportRenderer` 读同一次导出先写好的 `tasks.tsv`（`t56Work`，`tables` 原来不用），以 T56 的 `work_state` 渲染，与 T56 同源；没有 T56 时照旧。头注改写；导入的对照与回退命令不给，照旧 |
| `atlas/ledger/export/snapshot.ts` | 只改头注一句：渲染页的工作状态取 `tables` 中的 T56 |
| `atlas/extractor/join.ts` | 读导出的阶段中，T56 有行的任务以其 `work_state` 为工作状态（有渲染页的行、没有行的都是），计数、活动位与里程碑随之；预留行与 T56 slot 的核对（盘点 no 63、65）仍判渲染页的行（没有行时投影），照旧 |
| `atlas/extractor/lib/ledger-view.ts` | 只改 `TaskRow` 的注释 |
| `atlas/ledger/shadow/compare.ts` | “下一步”每项的剩余预算经 `itemBudgetCore`、`budgetCore` 读成规模、首子句的上限（去掉其后的括注）与已用，其余子句不比；读不成的照写。注、本批判据与位次照比。不动 `normalCell`（导入对照也用）与 `nextSteps` |
| `atlas/tests/ledger/import.test.ts` | DD-352 一例：真的活动位函数下，空闲的预留行在 T56 与渲染页都为 PLANNED，其余各行照 T56，页的其余部分与不给 T56 时相同 |
| `atlas/tests/ledger/read-export-sync.test.ts` | DD-352 一例：导出照修复之前的渲染页写（IN PROGRESS，T56 为 PLANNED）与照修复之后写，抽取器的工作状态、活动位与计数都相同。原“预留行”一例改用修复之前的渲染页仍报两条，另加修复之后的渲染页不报 |
| `atlas/tests/ledger/shadow.test.ts` | DD-354 三例：短式与全文同值时相等；规模、上限或已用任一不同，或注、本批判据、位次不同时不等 |
| `atlas/README.md` | 导出、`render.ts`、抽取器的 join 与影子对照四处照改，用例一句 |
| [koine 0.3 状态](../../projects/koine-0.3.md) | 发现登记加 DD-355（OPEN）；DD-352–DD-354 加在“已处置”（RESOLVED）；“已决定”加 OD-D537；DD-310 一行“建议归属”末尾链接补记录；别的行不改 |
| [DD-310 的补记录](../koine/2026-12-13-dd310-backfill.md) | `kind: review`，`resolves: [DD-310]`，逐条写 koine#1161 与 koine@`625e7d52` |

规则页不改：T10 的值类型本就写“规模、上限与已用”（metadata.md:966），ADR-0081 决策 30 只定函数写什么，不定对照怎样比；工作状态以 T56 为准是 T56 的定义（metadata.md 的 T56），渲染页的规则不讲取值的来源。所以不写 ADR。不改台账的事件、守卫与导入器的取值规则。

## 检查

〔待写：检查表〕

## 发现

照 TS-08 都为中，号由项目会话定。前三条由本 PR 处置，DD-355 留给承接任务：

- DD-352（中）：类 2，渲染页的任务表取投影的 `work`，抽取器取渲染页而不取 T56；日报每天 5 条。本 PR 处置（见[改法](#改法)）。
- DD-353（中）：类 1，DD-310 页上 RESOLVED、没有记录 resolves，台账停在 OPEN；日报每天 2 条。本 PR 的[补记录](../koine/2026-12-13-dd310-backfill.md)处置。
- DD-354（中）：类 3，T10 的剩余预算两种写法，对照照字面比；日报每天 6 条。本 PR 照 OD-D537 处置。
- DD-355（中）：补试写已合并的记录时，开批与批内阶段被守卫拒绝（`start-not-effective`、`batch-not-next`、`batch-not-open`），OD-D524 要求被拒的一类登 DD；现象见调查报告第 2 节的汇总与第 3 节第 4 条。承接 `koine/0.3/C01/T00`，在批 2 记录逐份列出后了结；本 PR 不处置。
- 12-12、12-13 两份已定的日报不补零：那两天的提交上页与台账确实不同，各条差异以前三条为去向。〔待写：从哪一天起为 0〕

## 审查

〔待派〕

## 后续

〔待写：重装、bundle、镜像〕

## 告知

`atlas/` 不在[交付计划](../../../plans/koine.md#用语)“共享页面”之列，本 PR 另改的 [koine 0.3 状态](../../projects/koine-0.3.md)是。照“共享页面的改动”，开 PR、进队之前与合并之后，由项目会话告知 krepi、kalyx、kosmo、kyto 与 krino：状态页的改动见[改法](#改法)；影子对照与渲染页的改动只读 koine 的导出，各项目的页与读数不变。
