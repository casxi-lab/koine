---
kind: plan-change
date: 2026-12-13
baseline: [koine@da80469d]
findings: [DD-348]
resolves: [OD-D531, OD-D533, OD-D535]
reviews: [{round: 1, role: review, commit: koine@e12d55d7, verdict: changes, sha256: 8ead3fc7cfd635dce6a8ec7b1a98d3e6763f5934b4d3fcd6926fe6295017e71c}, {round: 1, role: verify, commit: koine@7b2efc94, verdict: pass, sha256: 3ee8e4fd2fb89a07d03775d8fdf32cf4a01775e3ff4834f39ce71546133a05fb}]
---

# 计划变更记录：koine 只登影响计划、范围、规则的回答，合 main 后不另派核对（OD-D531、OD-D533）

- 日期/时区：2026-12-13（America/Los_Angeles；读数写 UTC）。
- 性质：负责人决定的计划变更（[TS-06](../../../docs/governance/task-scoping.md#开工与执行)）：改 [koine 交付计划](../../../plans/koine.md#任务行与执行)的编号表一行与“任务行与执行”的三条、[0.3 阶段计划](../../../plans/koine-0.3.md#组织原则)“决策用选择题”一条，连同 `docs/governance/metadata.md` 回答号一句、四个 skill 与 `tools/archive-offload/README.md`。项目会话做的阶段级变更，不改任务行，不写 `task`、`tasks`（OD-D240 第 4 题的读法）；判据、分母、依赖、推进队列与预算都不变。只记录负责人决定，按 TS-03 不计入任何任务预算。
- 依据：OD-D531、OD-D533（下一节）。同一个 PR 另有合并队列试运行结束的[维护记录](../maintenance/2026-12-13-merge-queue-trial-close.md)（OD-D521）：`koine@da80469d:plans/koine.md:107` 是一整行，两件都改它。
- 批准：OD-D533 的题面写明“合并要你批准”，本 PR 经负责人批准后合并。这一批准既是计划变更的批准，也是改规则页的 PR 的批准，照“负责人的回答”一条登 OD-D 号：OD-D535，负责人以问题工具选“批准合并”，回答文件 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261213T2051Z.json` 第 1 题，SHA-256 `4eddb1eb48c2233072a013ad0cd32e4cd8b3f714cf65cf1cace19ce4cb274762`。
- 基线：koine@`da80469d`（koine#1218 的合并），下文钉行都钉在它上。

## 负责人的决定

- **OD-D531**（回答文件 `doc-governance-2026-11-17/koine-03/owner-answers-od-d531.json`，SHA-256 `02d2dd3cd5ae7fa1c6d13c33b06c5bd030730e9d6773877d5f54404e18e56949`，`answered_before` 2026-12-13T10:46:12Z）：负责人问为什么每次作答都登 OD-D 号、代理数与批数是不是也登，项目会话查实后给两条路，负责人在对话中定：“改成别的项目的写法：开批、代理数、档位这类操作性的回答只留 JSON，不登号；影响计划、范围、规则的才登 OD-D。”
- **OD-D533**（回答文件 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261213T1123Z.json`，SHA-256 `ab8a46bbfa8d2d6486c44dce6546df23da56c5424906b35d9ce8af8019b75ec9`，`answered_before` 2026-12-13T11:23:38Z）：负责人问 koine PR 为什么慢，项目会话答复读数后问一题，选推荐项“先改两条”：合 main 后不再重派核对，只核冲突怎么解，读数以合并队列上的 CI 为准，记录不再写死会随 main 变的读数；核对代理不在本地重跑整套检查，复用 PR 的 CI 结果（另两项为“全套一起改”“先不改”）。题面写明与 OD-D531、OD-D532 一起做、合并要负责人批准。

两条与本 PR 的批准 OD-D535 都由本记录登进 [0.3 阶段状态](../../projects/koine-0.3.md#已决定)的“已决定”，不带任务。OD-D532、OD-D534（已登号的清理）由清理 PR 登。

## 为什么不写 ADR

- 交付计划“任务行与执行”中设计定、随 ADR-0054 审阅的条目，改动照 OD-D461 的[计划变更](2026-12-11-merge-queue-plan-change.md)的先例走计划变更；`metadata.md` 只改 koine 一项回答号的写法，不增改种类、键或枚举值，照 ADR-0042 决策 5（`koine@da80469d:docs/decisions/0042-document-metadata.md:55`）不另写 ADR（先例 OD-D414 的[维护记录](../maintenance/2026-12-10-artifacts-optional-files.md)）。
- [ADR-0080](../../../docs/decisions/0080-koine-ledger-rules.md) 决策 15 的“回答号接各项目原有的序列”（`koine@da80469d:docs/decisions/0080-koine-ledger-rules.md:74`）定的是各项目各接各的序列，写法在规则页（`koine@da80469d:docs/governance/metadata.md:627`），kalyx、kosmo 已是 `<项目键>-<UTC 时刻>`；koine 改用同一种写法，不改这条决策的含义。[ADR-0076](../../../docs/decisions/0076-koine-ledger-task-board.md) 决策 30 本已定代理数的回答记入开批事件、不进记录（`koine@da80469d:docs/decisions/0076-koine-ledger-task-board.md:187`），OD-D531 与它同向。
- `koine@da80469d:plans/koine.md:13` 的“有疑问时按改了含义处理”讲 koine 改别的项目的页，不适用于这里。
- OD-D533 改的“审查”一条（`koine@da80469d:plans/koine.md:110`）不动 [ADR-0084](../../../docs/decisions/0084-koine-agent-model-effort.md) 的角色与档位。

## 变更

| 位置 | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| `koine@da80469d:plans/koine.md:70` 编号表“待负责人决定” | 登记在状态页；编号跨版本接续 | 加“只登影响计划、范围、规则的回答”，链到下一行 | OD-D531 |
| `koine@da80469d:plans/koine.md:102`“决策任务”之后 | — | 新加“负责人的回答”一条，作唯一的权威处：登号的三类与 TS-07 第 8 项、只留回答文件的一类，一次作答只给要登的题登号，兼有两类或拿不准的登号，回答号与 `number` 的写法链 `metadata.md`，记录与 PR 正文怎样引不登号的回答 | OD-D531；细目、拿不准时登号、引法与回答号的写法为设计定 |
| `koine@da80469d:plans/koine.md:107`“共享页面的改动” | 只在冲突或要读 main 上后来的提交时把 main 合进分支 | 其后加“合进之后照‘审查’一条不另派核对”；同一行的过渡句由维护记录删去 | OD-D533 |
| `koine@da80469d:plans/koine.md:110`“审查” | 只写哪些 PR 派 1 名审查 | 加两条：派了审查的 PR 合 main 后不另派核对，各 PR 记录的读数写所据的提交、不写会随 main 失效的；复核与核对读 PR 上的 CI，只跑定向命令；冻结的判据另有要求的照判据 | OD-D533；读法、例子与复核照做为设计定 |
| `koine@da80469d:plans/koine-0.3.md:74`“决策用选择题” | 回答登记为 OD-D | 影响计划、范围、规则的回答登记为 OD-D，链交付计划 | OD-D531 |
| `koine@da80469d:docs/governance/metadata.md:627` | koine 用这次作答登的 `OD-D` 号 | 自 OD-D531 之后的作答起写 `koine-<UTC 时刻>`，此前照旧；登不登号链交付计划 | OD-D531 |
| `koine@da80469d:tools/skills/koine-plan-change/SKILL.md:15`（第 7 步）、`koine@da80469d:tools/skills/koine-record/SKILL.md:43`（第 20 步） | — | 加半句：登不登号照本项目现行规则，koine 链“负责人的回答” | OD-D531 |
| `koine@da80469d:tools/skills/koine-review/SKILL.md:13`（第 4 步）、`koine@da80469d:tools/skills/koine-line/SKILL.md:69`（第 18 步） | — | 加一句、半句：koine 合 main 后不另派核对，复核者与核对者读 PR 上的 CI | OD-D533 |
| `koine@da80469d:tools/archive-offload/README.md:234–235`、`:239`、`:342` 与 `SHA256SUMS` 中 README 一行 | 回答文件 “numbered OD-D”；例子 `"number": ["OD-..."]` | 以 koine 的回答号命名，批准本身不登号，例子 `"number": "-"`；散列随之更新 | OD-D531（改定 OD-D472 的“回答登 OD-D”） |
| [0.3 阶段状态](../../projects/koine-0.3.md) | — | “已决定”加 OD-D531、OD-D533、OD-D535；发现登记加 DD-348；更新时间 | 规则推出 |

不改的：`koine@da80469d:docs/governance/metadata.md:633`（`number` 读作作答时登的号）与 `:648`；`:412` 与 `koine@da80469d:docs/governance/tracking.md:37` 的已清的号由清理 PR 改；`koine@da80469d:docs/governance/metadata.md:586`（`verifying`，各项目通用）、`koine@da80469d:templates/batch-record.md:37`（共用模板）与 ADR-0084 决策 4；`koine@da80469d:tools/archive-offload/DEPLOY.md:190` 只写运营归属（OD-D472），没有登号的话。规则文字直接写出核对的做法，不引 OD-D327。

## 两类的界线

以交付计划那一条为准。细目照 OD-D532 影响调查的分类复核（项目组工件目录 `doc-governance-2026-11-17/koine-03/od-d532-cleanup/verify/report.md` 第 5 节，SHA-256 `2e6fe3359791c52265b5f7891f032c3b82a568928f799e03e8e5dbb82b983d28`）：U1 合并批准、U2 并发上限、U3 档位、U4 清理、U6 承接、U9 部署与安全分到两类，U8 判据、U13 范围、U14 记录形式登号，U5 维持现状（由发现承载的）与 U11 事实值只留回答文件；U12“一行几题整行留”只管已登的行，新作答照“只给该题登号”。阶段门标签的授权照项目会话的默认只留回答文件（检查点记录引路径与 SHA-256）。别的项目只有做法、没有条文（`koine@da80469d:plans/kalyx.md:95`）；引法照 kalyx、kosmo 的记录：文件名与 SHA-256 前缀（`koine@da80469d:progress/history/kalyx/2026-12-07-f02-t01-close.md:70`），或路径与完整 SHA-256（`koine@da80469d:progress/history/kosmo/2026-12-08-f05-t01-plan-change.md:18`）；koine 取后一种，同 `decision.answer` 的 `file` 与 `sha256`。

## 过渡

- 自 OD-D531 之后的作答起（首份为 OD-D532 的 `koine-20261213T1054Z`）照新写法：回答号 `koine-<UTC 时刻>`、文件名 `owner-answers-koine-<UTC 时刻>.json`；`number` 列这次登的 OD-D 号，没有写 `-`；一次作答中有一题要登，只给该题登号。已有的 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261213T1903Z.json`（SHA-256 `ececf30a5ac0e2b6ea947bdcb6198495f92ecbe9b6073b5c8aea5b95a25d8083`）写了 `"number": []`，导入器读法与 `-` 相同（`koine@da80469d:atlas/ledger/import/answers.ts:288`），不重写。OD-D531 自己的文件仍是 `owner-answers-od-d531.json`。
- 此前登的号（含已编号未登的 OD-D513–OD-D530）由清理 PR 照 OD-D532、OD-D534 处理；本 PR 不删任何“已决定”行，开着的 koine#1224、koine#1225、koine#1226 照原样合并。已合并的记录与 ADR 不改（`koine@da80469d:docs/governance/documents.md:98`）。
- OD-D533 自作答起已用在 koine#1224、koine#1225、koine#1226 的复核上（项目组工件目录 `doc-governance-2026-11-17/koine-03/takeover-20261206/review-od-d533-addendum.md`，SHA-256 `85c13be9d8006191788605cdc70d886cc1cdd5384fceedec3acc5e706761cda8`）。
- 以上过渡由项目会话定，负责人批准本 PR 时可改定。

## 对台账与导入的影响

- 切换之前与之后都不改 `atlas/`。导入只为状态页上已决定的号找回答文件（`koine@da80469d:atlas/ledger/import/answers.ts:431`）；不登号的文件不点名任何号，导入不出诊断；回答号的形状导入不核对。
- 对账器核对 `plan-change` 与 `instantiation` 的依据时用的 `hasDecisionBasis`（`koine@da80469d:atlas/ledger/reconcile/reconcile.ts:201`）不认 `koine-<UTC 时刻>`：切换之后，这两种记录不带任务处置发现、正文又只引不登号的回答时，守卫以 `no-basis` 拒绝（`koine@da80469d:atlas/shared/ledger/guards.ts:423–424`）。照新规则这两种记录依据的回答都登 OD 号，登为中级发现，不作切换的前提。
- 本记录是 C01/T00 D2 所计的 koine 记录（`koine@da80469d:progress/history/koine/2026-12-09-c01-t00-start.md:51`）；计划变更在台账中没有对应的操作，试写照 OD-D524 由项目会话做。

## 发现

- DD-348（中）：`hasDecisionBasis` 不认 koine 的回答号形状（`koine@da80469d:atlas/shared/ledger/guards.ts:439–454`），见状态页的发现登记。

## 旧新对照

无：不改编号，不拆分、不取消任务。

## 核对

读数取自 koine@`63863b45`（基点 koine@`da80469d`；定号之前的定向检查取自 koine@`9b7bb8ba`），其后的提交只改本节与两份记录的“审查”一节；命令都经 heavy.sh `--short`，原始输出在项目组工件目录 `doc-governance-2026-11-17/koine-03/rule-change-a/` 的 `runs/` 与 `fix-r1/runs/`。

- 定号之前：`npm run typecheck` 退出 0；定向 vitest（`tests/records`、`tests/lib/metadata.test.ts`、`tests/stages`、`tests/links`、`tests/plans`、`tests/pages`、`tests/documents`、`tests/status`）48 个文件、954 例全过。
- `git diff --check origin/main...HEAD` 无输出。
- `--worktree` 数据包：error 0、warning 0，`gate-*`、`active-slot-mismatch`、`next-step-shape` 0；`finding-bad-id` 2 条为 info（占位留在 koine@`9a3d32d8` 的历史版本中）。填后探针（核对 1、`reviews` 第二项、批准与 `resolves` 填入）同为 0。
- PR 上的 CI：`check` run 〔推送后读〕通过、`e2e-smoke` run 〔推送后读〕通过、`image` run 〔推送后读〕通过。
- 切片字节（main koine@`da80469d` 的数据包 → 本分支）：C00/T02 65,546（丢 1 段）→ 65,450（全留）；C00/T03 57,625 → 57,529；C00/T04 63,849 → 63,753；C01/T00 79,147 不变（留 61,750，丢 24 段）。减少的 96 B 是 SC 第 5 条删去的过渡句。

## 审查

复核 1 由 1 名未参与编写的代理对 koine@`e12d55d7` 做：改后可合并（高 0、中 4、低 9）；报告在项目组工件目录 `doc-governance-2026-11-17/koine-03/rule-change-a/reviewer/report.md`（SHA-256 见 `reviews`）。各条都采纳，照报告的改法改：

- 中 1：“维持现状”只指由发现承载的，规则题答维持现状而没有发现承载的照拿不准的登号。中 2：读数一条管各 PR。中 3：“核对”一节改钉所据的提交，加 CI 三项。中 4：两处测试问题登为 DD-350、DD-351（[维护记录](../maintenance/2026-12-13-merge-queue-trial-close.md#发现)）。
- 低 1：登号的加“让出”的活动位。低 2：改为“自 OD-D531 之后的作答起”。低 3：两个 skill 的半句改为“登不登号照本项目现行规则”，PR 正文与告知同改，也回应 krino 0.1 项目会话对开 PR 告知的同一建议。低 4：DD-348 的现象收窄到守卫以 `no-basis` 拒绝的情形，建议归属加 `spec-json.ts:76`。低 5：取前一种，复核与核对都读 PR 上的 CI，复核照做为设计定，两个 skill 的概括句随改。低 6：改写不写 ADR 的依据。低 7、8：改在维护记录。低 9：回答号的写法只留 `metadata.md`，交付计划改为链接，状态页 OD-D531 一行写明设计定。
- 改正 1：koine@`63863b45`、koine@`7b2efc94`（后者只填读数与“审查”一节；派单在项目组工件目录 `doc-governance-2026-11-17/koine-03/takeover-20261206/rule-change-a-1228-fixer-prompt.md`，SHA-256 `f9fba279`…）。
- 核对 1 由 1 名未参与编写的代理对 koine@`7b2efc94` 做：中 1–4、低 1–9 都已照处置落实，通过（另提低 4 条，项目会话照改）；报告在项目组工件目录 `doc-governance-2026-11-17/koine-03/rule-change-a/verifier/report.md`（SHA-256 见 `reviews`）。

## 告知

本 PR 改共享页面：`docs/governance/metadata.md`、`plans/`、`tools/skills/`、`CONTRIBUTING.md` 与 0.3 状态页。开 PR、进队之前与合并之后，项目会话告知 krepi、kalyx、kosmo、kyto、krino 的项目会话：它们的回答号与登号规则不变，skill 只加了“登不登号照本项目现行规则”一类的半句；合并队列试运行结束，进队的做法不变。不影响别的项目的写法，不征询。

## 后续

- 清理 PR（OD-D532、OD-D534）：删去照新规则不登的行，加号与回答文件的对照表与“已清的号”的规则句。
- 合并之后照 [`tools/skills/README.md`](../../../tools/skills/README.md#更新) 快进 `skills-live`。
