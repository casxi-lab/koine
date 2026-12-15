---
kind: plan-change
date: 2026-12-14
baseline: [koine@6d86f459]
resolves: [OD-D553]
reviews: [{round: 1, role: review, commit: koine@d0ac05e0, verdict: pass, sha256: 87a31d58c95533b8d47aad6bd6f4a799d88be57193f624d37a0cdcf3bb4f746d}, {round: 1, role: verify, commit: koine@5d136922, verdict: pass, sha256: 4fbf449aaf4496a8728c30f704dc56af73fe59e688dcda0b67863ce88ae99bca}]
---

# 计划变更记录：koine 0.3 的共用判据 SR 去名，以推进队列的“预留”列认预留行（OD-D553）

- 日期/时区：2026-12-14（America/Los_Angeles；读数写 UTC）。
- 性质：负责人批准的计划变更（[TS-06](../../../docs/governance/task-scoping.md#开工与执行)），落实 [ADR-0079](../../../docs/decisions/0079-koine-plan-page-columns.md) 决策 9（预留列；SR 只留规则、不再点名）与 [文档元数据](../../../docs/governance/metadata.md#计划与状态页的表)“推进队列的列与表前的计划变更”一条。阶段级变更，不写 `task`、`tasks`（理由见下）；任务行、判据的判定、分母、推进队列、预算与活动位数都不变；照 TS-03 不计入任何任务预算。
- 依据与批准：OD-D553（下一节），变更的内容即所选项。
- 起因：DD-339 的处置普查（项目组工件目录 `doc-governance-2026-11-17/koine-03/dd339/survey.md` 第 2 节）查明 SR 的标题仍点名，交付计划与读法表 koine 一列三格照字面以“SR 点名”认预留行；`koine/0.3/C00/T00` 批 2 已就 SR 的标题记过一条（低）（`koine@6d86f459:progress/history/koine/2026-12-10-c00-t00-batch2.md:81`）。先例为 krepi 的[计划变更](../krepi/2026-12-14-prereq-plan-change.md)（koine#1264）。
- 基线：koine@`6d86f459`（koine#1267 的合并）。

## 负责人的决定

项目会话以问题工具问一题；回答文件 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261215T0140Z.json`，SHA-256 `bd06f80b61b3ecce317cbb8fca5046a65fdca5ab1f674d0379f2b70f685868f5`，`answered_before` 2026-12-15T01:40:02Z：

- **OD-D553**：选推荐项“另开计划变更给 SR 去名”：另开一份 koine 0.3 的计划变更给 SR 去名，同一个 PR 改交付计划的“预留行”一条（`koine@6d86f459:plans/koine.md:108`）与读法表三格（另两项为“等 A02/T01 一并处理”“登一条 DD（中）交出去”）。改阶段计划与交付计划的规则，照“登不登号”一条登号，由本记录登进[已决定](../../projects/koine-0.3.md#已决定)。

## 变更

| 位置 | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| `koine@6d86f459:plans/koine-0.3.md:105`（[SR](../../../plans/koine-0.3.md#共用判据) 的标题） | （适用 `koine/0.3/A04/T00`） | （适用推进队列中“预留”列为“是”的任务；计划变更） | OD-D553 |
| `koine@6d86f459:plans/koine.md:108`（“预留行”一条） | 当前版本计划共用判据 SR 点名的预留行 | 当前版本计划共用判据 SR 点名（迁移之后为推进队列“预留”列为“是”，ADR-0079 决策 9，OD-D553）的预留行；括注各版本的预留行照留 | OD-D553 |
| `koine@6d86f459:docs/governance/task-scoping.md:76`、`:78`、`:89`（读法表 koine 一列 TS-06、TS-07 第 5 项、TS-16） | 当前版本计划共用判据 SR 点名的预留行 | 同上的认法，措辞照同列 TS-17 一格；三格的出处各加“迁移之后的认法见 ADR-0079 决策 9，负责人 2026-12-14，OD-D553” | OD-D553 |
| [0.3 阶段状态](../../projects/koine-0.3.md#已决定) | — | “已决定”加 OD-D553 | 规则推出 |

“改为”一列中的“计划变更”在页面中链接本记录。别的列与别的项目的页一字不改。逐处的普查（含不改的各处与理由）在项目组工件目录 `doc-governance-2026-11-17/koine-03/sr-dename/survey.md`。

## 只改指向、不改判定

- 认出的预留行不变：基线上推进队列的“预留”列只有 `koine/0.3/A04/T00` 为 `是`（`koine@6d86f459:plans/koine-0.3.md:458`），与原标题所点的相同；抽取器在 SR 一行不点名时读这一列（`koine@6d86f459:atlas/extractor/sources/plans-stage.ts:729–734`），代码不改。
- SR 的可执行条件、分母、超限与关闭条件四条一字不改：正文的“本任务”“本行”指适用本条的任务，标题去名后仍有所指，照 krepi 先例不改。
- 不写 `tasks`：任务行（含 `koine/0.3/A04/T00` 一行与它的 D1、D5 引 SR 的字样）不改，照 [文档元数据](../../../docs/governance/metadata.md#历史记录) 种类表下“改动任务行时写 `tasks`”一段不写；krepi 先例的 `tasks` 也不含它的三个预留行。没有重开的判据。
- 交付计划与读法表三格只加迁移之后的认法；条目的冻结与上限、超限新建 S 级行、登记归属预留行的发现等读法不变。

## 为什么不写 ADR

落实 ADR-0079 决策 9（koine 0.3 是该决策所列设预留行的阶段），不改 ADR 决策的文字与含义，也不增改种类、键或枚举值；负责人直接定的计划变更，没有决策任务行，同 OD-D550 的先例。

## 发现

- （低）SR“可执行条件”一条写“可执行时优先取得数据线的活动位”（`koine@6d86f459:plans/koine-0.3.md:107`）；线自 DD-190 的修复合并起由活动位数 N 取代（ADR-0079 决策 1、14），同页用语一段把判据中留下的线名只作历史的说明（`koine@6d86f459:plans/koine-0.3.md:5`），活动位照读法表 koine 一列 TS-17 一格，判定不受影响。本变更只去名、不改这一句；去向：下一份改 0.3 共用判据的计划变更顺改。

## 合并

本 PR 不在 [koine 交付计划](../../../plans/koine.md#任务行与执行)“合并”一条要负责人批准之列（计划变更的内容已由 OD-D553 批准），检查与审查过后由会话合并。

## 旧新对照

无：不改编号，不拆分、不取消任务。

## 核对

经 heavy.sh `--short` 跑 `git diff --check`、typecheck、定向 vitest、`--worktree` 数据包（预留行与切片的对照）、钉住引用的解析与 merge-tree；读数在 PR 正文，原始输出在项目组工件目录 `doc-governance-2026-11-17/koine-03/sr-dename/checks/`。

## 审查

- 复核 1（未参与编写）看 koine@`d0ac05e0`：可合并（高 0、中 0、低 3）；报告 `doc-governance-2026-11-17/koine-03/sr-dename/rev1/report.md`（SHA-256 `87a31d58c95533b8d47aad6bd6f4a799d88be57193f624d37a0cdcf3bb4f746d`）。项目会话照低 1、低 2 改记录（“发现”一条的理由、页首“依据与批准”一项），照低 3 改 PR 正文。
- 核对 1（未参与编写）看 koine@`5d136922`：通过（高 0、中 0、低 1），CI 的 `check` 通过（`image`、`e2e-smoke` 按路径不触发）；项目会话照低 1 改 PR 正文。报告 `doc-governance-2026-11-17/koine-03/sr-dename/ver1/report.md`（SHA-256 `4fbf449aaf4496a8728c30f704dc56af73fe59e688dcda0b67863ce88ae99bca`）。
