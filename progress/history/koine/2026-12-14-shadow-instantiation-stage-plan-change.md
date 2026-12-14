---
kind: plan-change
date: 2026-12-14
baseline: [koine@3162100a]
findings: [DD-363, DD-364]
resolves: [DD-363, OD-D550]
reviews: [{round: 1, role: review, commit: koine@44e31342, verdict: changes, sha256: d4cf802cb2aec42a63168611e24e17fb962348e8fd8c770d6b7938144a49ca83}, {round: 1, role: verify, commit: koine@40e83b58, verdict: pass, sha256: 785d8de6372da2c45d64b58e9f311dd3f3403f28ed55ba7ab86dcdf4c74311aa}]
---

# 计划变更记录：未切换项目实例化新阶段的 PR 同样改台账生效表的“阶段”（OD-D550）

- 日期/时区：2026-12-14（America/Los_Angeles；读数写 UTC）。
- 性质：负责人决定的计划变更（[TS-06](../../../docs/governance/task-scoping.md#开工与执行)）：规则页与 [koine 交付计划](../../../plans/koine.md#用语)中“谁改台账生效表的‘阶段’”的句子补上未切换的项目。阶段级变更，不写 `task`、`tasks`；任务行、判据、分母、推进队列、预算与活动位数都不变；照 TS-03 不计入任何任务预算。
- 依据与批准：OD-D550（下一节），变更的内容即所选项。
- 基线：koine@`3162100a`（koine#1260 的合并）。

## 负责人的决定

“Kalyx 0.3 实例化”会话 2026-12-14 问影子项目实例化新阶段时台账一侧怎么做；项目会话经研究与核对（项目组工件目录 `doc-governance-2026-11-17/koine-03/peer-kalyx-03/agent0.md`–`agent2.md`）查明规则只写已切换的项目，以问题工具问一题；回答文件 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261214T1144Z.json`，SHA-256 `64c56a1f006252959c1fdaf8ae49dd5afc1ce0232d01211122dbb35be993e9d3`，`answered_before` 2026-12-14T11:44:47Z：

- **OD-D550**：选推荐项“实例化 PR 也改阶段”：未切换（影子）项目实例化新阶段时，实例化 PR 同样把生效表的“阶段”改为新阶段，并与进度总览该项目一行的链接放在同一提交、经合并队列合并；koine 在下一份规则相关的 PR 中补写 `tracking.md` 与 `metadata.md` T55 两处，并告诉 kalyx 照此做（另两项为“影子项目不改，切换时再改”“先问清代价再定”）。属规则，照“登不登号”一条登号，由本记录登进[已决定](../../projects/koine-0.3.md#已决定)。

## 变更

| 位置 | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| `koine@3162100a:docs/governance/tracking.md:71`（台账生效表的导言） | 已切换项目实例化新阶段的 PR 改“阶段” | 实例化新阶段的 PR 改“阶段”（已切换与未切换（“影子”“已回退”）的项目都改；未切换的与进度总览该项目一行的链接在同一提交，经合并队列合并） | OD-D550；“已回退”照该表“同‘影子’”推出 |
| `koine@3162100a:docs/governance/metadata.md:1309`（T55 的导言） | 导入、切换、回退与已切换项目的实例化 PR 改它 | 导入、切换、回退与实例化新阶段的 PR 改它（已切换与未切换的项目都改“阶段”，未切换的写法链跟踪约定） | OD-D550 |
| `koine@3162100a:docs/governance/metadata.md:1314`（T55“阶段”一行） | 已切换项目的实例化 PR 改它 | 实例化新阶段的 PR 改它，已切换与未切换的项目都改 | OD-D550 |
| `koine@3162100a:plans/koine.md:20`（用语“指向页与台账生效表”） | 导入、切换与回退 PR 与已切换项目的实例化 PR 改它 | 导入、切换与回退 PR 与实例化新阶段的 PR 改它（已切换与未切换的项目都改“阶段”） | OD-D550 |
| ADR-0080、ADR-0076 页首“后续变更” | — | 各加一句：决策 23、决策 8 中改生效表的 PR 含未切换项目实例化新阶段的 PR；正文不改 | 规则推出（先例 OD-D546 的注记） |
| [0.3 阶段状态](../../projects/koine-0.3.md) | — | “已决定”加 OD-D550；发现登记加 DD-364；DD-363 登记即处置，进“已处置” | 规则推出 |

不改：两份 ADR 的正文；只讲已切换项目的指向页、切换、回退与演练各条；G00/T05 D3 的冻结判据；已决定的提案；`atlas/` 的代码与测试：代码已按“影子项目换阶段时改表”运行，CI 不拒影子行的“阶段”改动，用例 `koine@3162100a:atlas/tests/ledger/reconcile.test.ts:483–495` 即此情形。逐处的普查在项目组工件目录 `doc-governance-2026-11-17/koine-03/shadow-inst-stage/survey.md`。

## 为什么不写 ADR

- 负责人直接定的规则补缺（OD-D550），没有决策任务行；ADR 是决策任务的交付物，同 OD-D543、OD-D546 的计划变更。
- 不改 ADR 决策的含义：ADR-0076 决策 8 与 ADR-0080 决策 23 只列已切换项目的实例化 PR，没有一句说未切换的项目不改；决策 8 把“已切换项目实例化新阶段时的做法”交 G00/T05 D3，未切换的情形两处都没写。补上空缺，照 OD-D546 的先例在 ADR 页首加注记、正文不改。
- 不增改种类、键或枚举值（[ADR-0042](../../../docs/decisions/0042-document-metadata.md) 决策 5），T55 的列与值类型不变；本记录不是 ADR，不写 `relations`。

## 发现

- DD-363（中）：生效表的规则只写已切换项目实例化新阶段的 PR 改“阶段”，没写未切换的项目，而代码按这一格取阶段。本记录登记并当场处置：照 OD-D550 补写“变更”各处（`resolves`）。
- DD-364（中）：导入器只为 koine 读已关闭阶段状态页的上表，其他项目已关闭阶段上表中 OPEN 的发现（含实例化时照“承接任务列”(ii) 移回旧页上表的 DEFERRED 行）进不了台账。承接 `koine/0.3/C01/T01`、`koine/0.3/C01/T03`：两任务开工之前由项目会话写分析、以选择题问负责人；开工次序照回答文件 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261214T1452Z.json`（SHA-256 `61a77277b3ba7d1414404830ac55c3d09bcfa9ad7d918493c218399ac67a6afb`，不登号）第 2 题。

两条的全文与承接任务见[发现登记](../../projects/koine-0.3.md#发现登记)。

## 合并

本 PR 不在 [koine 交付计划](../../../plans/koine.md#任务行与执行)“合并”一条要负责人批准之列（计划变更的内容已由 OD-D550 批准），检查与审查过后由会话合并。

## 旧新对照

无：不改编号，不拆分、不取消任务。

## 核对

经 heavy.sh `--short` 跑 `git diff --check`、typecheck、定向 vitest、`--worktree` 数据包、钉住引用的解析与 merge-tree；读数在 PR 正文，原始输出在同一工件目录的 `checks/` 与 `fix1/checks/`。

## 审查

- 复核 1（未参与编写）看 koine@`44e31342`：改后可合并（高 0、中 1、低 3）；报告 `doc-governance-2026-11-17/koine-03/shadow-inst-stage/rev1/report.md`（SHA-256 `d4cf802cb2aec42a63168611e24e17fb962348e8fd8c770d6b7938144a49ca83`）。
- 改正 1（派单 `doc-governance-2026-11-17/koine-03/takeover-20261206/shadow-inst-stage-fixer-prompt.md`，SHA-256 `dfd1e758bb811bd2bf9ba0aa1eb581e46e1a1dbb81b150eaeac69cdcb390945a`）：中 1、低 1、低 3 照复核所给的新句改；中 1 的状态页新句与复核所给有三处不同：加引 `metadata.md` 的“导入”一条；“解除触发为”改“含”（CD-07、CD-19、CD-20 另有触发）；CD 各行与 UD-04 写成移回上表的才同此（kalyx 拟让 CD-20 留在“已处置”，项目组工件目录 `doc-governance-2026-11-17/koine-03/notices/from-kalyx03-inst-ack-1263.md`）；低 2 改 PR 正文。提交接在 koine@`44e31342` 之后，全号见 PR 正文。
- 核对 1（未参与编写）看 koine@`40e83b58`：通过（高 0、中 0、低 2）；报告 `doc-governance-2026-11-17/koine-03/shadow-inst-stage/ver1/report.md`（SHA-256 `785d8de6372da2c45d64b58e9f311dd3f3403f28ed55ba7ab86dcdf4c74311aa`）。项目会话照低 1 改 PR 正文，照低 2 改“核对”一节。
