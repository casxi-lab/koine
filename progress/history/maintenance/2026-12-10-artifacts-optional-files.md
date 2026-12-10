---
kind: maintenance
date: 2026-12-10
resolves: [DD-291, OD-D414]
---

# 2026-12-10：记录头 `artifacts` 的三类必列、其余可列（DD-291，OD-D414）

- 日期/时区：2026-12-10（America/Los_Angeles）。
- 依据：负责人选推荐项 OD-D414（见[负责人的决定](#负责人的决定)）。不对应任务行，不占活动位，不计入任何预算。不写 ADR：改一个键的取值口径，照 [ADR-0042](../../../docs/decisions/0042-document-metadata.md) 决策 5 在同一个 PR 中改规则页、模板、检查与测试，写一份维护记录（koine@ef1ae343:docs/decisions/0042-document-metadata.md:55；规则页页首同此，koine@ef1ae343:docs/governance/metadata.md:8）。先例：[2026-11-13](2026-11-13-artifacts-definition.md)（改的正是这一行）、[2026-12-08](2026-12-08-reviews-and-deleted-paths.md)（OD-D321、OD-D329）。
- 执行：作者代理 1 名，分支 `koine/maint-dd291`，基点 koine@`ef1ae343`（koine#1107 的合并，DD-291 已登记在 main 上），先用 Skill 工具调用 `koine-line` 与 `koine-record`；原始输出在项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-03/maint-dd291/`（不入库，下称工件目录）。

## 问题

**DD-291**（[koine 0.3 状态](../../projects/koine-0.3.md#已处置)；`koine/0.3/C00/T00` [批 1](../koine/2026-12-09-c00-t00-batch1.md#发现) 登记，复核 1 中 2）：键表 `artifacts` 一行只收组件文件、提案与数据文件（koine@ef1ae343:docs/governance/metadata.md:202；数据文件只含 TSV，`:808`），2026-11-12 的维护记录写协调仓库只列提案与数据文件（koine@ef1ae343:progress/history/maintenance/2026-11-12-record-metadata-others.md:37）；koine 记录头的惯例还列规则页、计划、模板与代码（复核 1 的读数：koine 目录写了 `artifacts` 的 202 份记录中，50 份列规则页、计划或模板，99 份列代码，4 份列数据目录 README）。该批照规格判：判法表 A1 只回填三类，A5（数据目录 README）、A6（规则页、计划、模板、`atlas/` 文件）判头对（koine@ef1ae343:progress/data/koine-0.3/c00-t00-b1-rules.tsv:21、`:25`、`:26`）；`koine/0.3/C00/T01`–`koine/0.3/C00/T04` 照搬判法表之前要定读法。

## 负责人的决定

- **OD-D414**：项目会话“Koine 0.3 [3feee0]”以问题工具问一组四题（OD-D414–OD-D417，第一组），第 1 题“DD-291：记录头 `artifacts` 的口径怎样定？”。选项：
  1. “三类必列、其余可列”（推荐）：开一个维护 PR，把 metadata.md 的 `artifacts` 一行改一句，模板对齐，凭本题关闭 DD-291；照 OD-D327 派，写作 1 + 复核 1；只改文字规则，核对省去，同 OD-D321；合并在 C00/T01 开工之前；判法表不变，旧记录不改。
  2. “维持只认三类”。
  3. “改规格承认规则页与代码，不追溯”。
  4. “改规格并追溯”。
- 回答选 (1)；回答文件 `doc-governance-2026-11-17/koine-03/owner-answers-od-d414.json`（第 1 题），SHA-256 `a2b5df9fac99f405b4ec994cf2e0647e17a9d6437e8128dfd6bd5f107bce188f`，`answered_before` 2026-12-10T10:46:55Z；题面导言同目录 `questions-od-d414.md`（`27350b536e906824ccd854f88b16fdacd516be0cbd1f0d8078079121c795d3ee`）。第 2–4 题由各自的记录登记。

## 改动

| 位置 | 改动 |
| --- | --- |
| [文档元数据](../../../docs/governance/metadata.md#历史记录)键表 `artifacts` 一行 | “本批产生或改动的文件：组件文件、提案、数据文件，限……确实改动了的”改为“本批产生或改动的文件，限……确实改动了的：其中的组件文件、提案与数据文件必列，其余的（如规则页、计划、模板、代码与数据目录的 README）可列，不列不算缺”，附 OD-D414 与本记录；关闭记录、开工记录两个子句与 `artifact_rows`、`artifact_sha256` 一句不改 |
| [批次记录模板](../../../templates/batch-record.md)“其余的键” | `artifacts` 一句对齐：括号中补“或本记录所在的 PR”（同规则页），再写三类必列、其余可列、不列不算缺 |
| [koine 0.3 状态](../../projects/koine-0.3.md) | DD-291 的承接改为“—”（凭 OD-D414）、改 RESOLVED，移到“已处置”末尾；“已决定”加 OD-D414；更新时间改为 2026-12-10 |

规则页讲 `artifacts` 的另几处与新句相合：“须存在的读法”只讲路径怎样判存在（`:40`）；`artifact_rows` 的路径（`:206`）与单份记录冻结的文件（`:317`）都是必列的数据文件。别的模板不限定类别：单份记录只写冻结的数据文件列进 `artifacts`（koine@ef1ae343:templates/single-record.md:47），步骤记录与联合验收只写“制品”（koine@ef1ae343:templates/step-record.md:12、koine@ef1ae343:templates/integration-record.md:12）。都不改。

## 不改的

- **门与测试。** 抽取器从 T23 只读各行的键名（koine@ef1ae343:atlas/extractor/lib/metadata.ts:237、`:240`、`:334`），“值”一列是文字（`koine@ef1ae343:docs/governance/metadata.md:1108`），规格门不核对文字的内容（koine@ef1ae343:atlas/extractor/spec-gate.ts:514–515）；门读记录头的 `artifacts` 列表（koine@ef1ae343:atlas/extractor/record-gate.ts:304、`:336`），不读这一行的文字，也不按类别判。门读出的规则改前与改后相同（见[检查](#检查)），页首要求同 PR 改的检查与测试没有要改的；`atlas/tests/fixtures/` 中规则页的副本是冻结的样例，不随规则页改（koine@ef1ae343:atlas/README.md:2816–2822）。
- **ADR。** ADR-0042 与 ADR-0081 是决策原文，不改。
- **已合并的记录。** 不改。koine 目录中头里列了三类以外文件的都是批次与关闭记录，列了规则页、计划、模板或代码的那些头就类别而言由此合规（工件目录 `logs/artifacts-survey-ef1ae343.tsv`）。
- **`koine/0.3/C00/T00` 的判法表。** 不变：A1、A5、A6 照旧，`koine/0.3/C00/T01`–`koine/0.3/C00/T04` 原样照搬。
- **开工记录一句。** 不改：开工记录仍只列分母清单冻结的文件，“其余可列”不及于它，这一子句不在 OD-D414 之内；kalyx 1、kosmo 11、kyto 1 份开工记录另列了数据目录 README（工件目录 `logs/artifacts-survey-ef1ae343.tsv`），照“旧记录不改”留着。
- **承接改为“—”。** OD-D414 定由本维护 PR 关闭 DD-291，本 PR 凭它把承接由 `koine/0.3/C00/T01`–`koine/0.3/C00/T04` 改为“—”，在“建议归属”末尾写新的承接与依据（同 koine@ef1ae343:docs/governance/metadata.md:408 的改归 (i)），再移入“已处置”。先例 DD-255、DD-256 处置时承接已是“—”：DD-255 登记时即是，DD-256 由登记它的关闭记录在复核后改（koine@356ae4fe），维护记录只移行；本条的改归与处置在同一个 PR 中。koine 未切换，台账守卫不适用；切换之后维护记录只能处置承接为空的发现，有承接任务的须先改归（`:543`）。`koine/0.3/C00/T00` 一行的“登记 DD-287、DD-288、DD-291”不改：登记的事实不变。

## 检查

在 koine@`1d776b10` 上运行，重任务经 `heavy.sh --short`（工件目录 `checks-1d776b10/`）：

| 检查 | 结果 |
| --- | --- |
| `git diff --check origin/main...HEAD` | 无输出 |
| `npm run typecheck` | 通过 |
| vitest：读规则页、模板与记录的测试（`tests/records`、`tests/lib/metadata.test.ts`、`tests/gate` 等 26 个文件，列表在 `vitest.log`） | 550 个都通过；没有全跑，全跑由 CI 的作业 `check` 做 |
| 门读出的规则，改前与改后 | 相同：表的规格、规则页的键表与门的规则逐字节相同（工件目录 `logs/rules-*.json`） |
| `--worktree` 数据包 | error、warning、`gate-*`、`active-slot-mismatch`、`next-step-shape` 都为 0；本记录、模板与状态页没有诊断，规则页只有 main 上已有的 info 一条；DD-291 为已处置，OD-D414 的决定者为本记录 |
| `ci-extract`：自己的克隆中以 main 的 koine@`ef1ae343` 为第一父合本分支 | 通过，warning 5 条与登记表相符 |
| `git merge-tree` | 对 main 无冲突 |

本记录不属任何任务，切片不列它，状态页两行链到它。

## 审查

复核 1 名（未参与编写，以工作流派出）看 koine@`419bc1b9`，结论“改后可合并”：中 1（承接改为“—”的依据与先例 DD-255、DD-256 不同，照实写），低 4（在途分支一段已过时、开工记录一句的并读、检查一节的理由、“由此合规”说宽）；门读出的规则改前改后相同，CI 的作业 `check` 通过。报告在项目组工件目录 `koine-03/maint-dd291/reviewer/report.md`，SHA-256 `1c046cc336329d909f20c1dc8c006e03ee3b1dc841b2535ba1444d9085d0e14e`。协调会话照报告所给的新句改了中 1 与低 1–4，只改文字；照 OD-D414 不另派核对。

## 告知

协调会话在本 PR 开出时（2026-12-10T17:43:41Z 之前，与 koine#1114–koine#1117 同一则）与合并之前告知 krepi、kalyx、kosmo、kyto 与 krino 的项目会话：本 PR 改了共享页面 `docs/governance/metadata.md`（`artifacts` 一行）与批次记录模板；各项目正在写的记录，组件文件、提案与数据文件照旧必列，三类以外本批改动的文件可列可不列，已写的不用改。
