---
kind: plan-change
date: 2026-12-11
baseline: [koine@4fd8f8db]
resolves: [OD-D460, OD-D461]
---

# 计划变更记录：koine 的 main 改经合并队列合并、关掉 strict（OD-D460、OD-D461）

- 日期/时区：2026-12-11（America/Los_Angeles；读数写 UTC）。
- 性质：负责人决定的计划变更（[TS-06](../../../docs/governance/task-scoping.md#开工与执行)）：改 [koine 交付计划](../../../plans/koine.md#任务行与执行)“共享页面的改动”“合并”两条与 [0.3 阶段计划](../../../plans/koine-0.3.md#共用判据) 共用判据 SC 第 5 条的合并做法，连同 CI 工作流、台账的定时复核与几处说明。项目会话做的阶段级变更，不改任务行，不写 `task`、`tasks`；判据条数、分母、依赖、推进队列与预算都不变。只记录负责人决定，按 TS-03 不计入任何任务预算。不写 ADR（“为什么不写 ADR”一节）。
- 批准：OD-D461 选定了做法；规则集的写入另经负责人批准（“规则集”一节）。本 PR 改 `.github/workflows/check.yml`，属交付计划“合并”一条中的 GitHub 仓库设置（Actions），经负责人批准后合并（读法同 `koine/0.3/A00/T00` 开工记录对 `check.yml` 的一句）。
- 基线：koine@`4fd8f8db`（koine#1141 的合并）。

## 问题

规则集 27544034 的必过检查 `check` 开着“合并前必须跟上 main”（`strict_required_status_checks_policy: true`；2026-12-11 的回读在项目组工件目录 `doc-governance-2026-11-17/koine-03/merge-queue/raw/ruleset-27544034.json`，SHA-256 `cf6e414f0635edada044135fcc2483d846039b5f2e97d504f91b3c26c7d335ee`），流程页照它写：“开出之后把 main 合进分支、不强推，重跑检查再合并”（`koine@4fd8f8db:plans/koine.md:107`，`koine@4fd8f8db:plans/koine-0.3.md:94`）。`check` 自 2026-12-09 起约 15 分钟，每次 main 前进，开着的 PR 都要再合 main、再跑一次。

量度（OD-D460；报告 `koine-03/merge-queue/measure-report.md`，SHA-256 `1e7179edf14d0d159dc3d8816ed7cd961be265fa966a5cb789a647b44c6ae966`；GitHub 只用 GET）：窗口内 420 个合并的 PR，自 12-09T00:42Z 起的 87 个中 28 个（32%）在通过检查之后被迫重跑（13 个两次以上）；追赶运行与因合 main 被取消的运行约 1,143 runner 分钟，占这段 PR 运行分钟的 34%；多等合计 688–1,397 分钟；会话开出 PR 之后手工合 main 155 次；140 次追赶运行失败 0 次。模拟合并队列（并行 3、每组合并 1）：约 1,267 runner 分钟，进队到合并中位约 15.4 分钟、p90 约 17.2 分钟。

## 负责人的决定

- **OD-D460**（回答文件 `koine-03/owner-answers-od-d459.json` 第 2 题，SHA-256 `30c725da72609f3f9a814c7a60e81f4aa9abd3c412b9c96f786d1fb8bc3af969`，`answered_before` 2026-12-11T10:14:33Z；题面导言同目录 `questions-od-d459.md`，SHA-256 `0bf18344ccac27a756de65659c04d42f44431cfcbba6746aa1a0048283503c69`）：问要不要先量“合并前必须跟上 main”的代价再定是否改用合并队列，选推荐项“先量再定”（另两项为“不用量，直接准备改用”“维持现状”）。
- **OD-D461**（回答文件 `koine-03/owner-answers-od-d461.json`，SHA-256 `65b30ae86d07a00ca81df1f3888cd1e122f2f1f38d7936b8fc169a2380e48a7c`，`answered_before` 2026-12-11T10:36:07Z；题面导言同目录 `questions-od-d461.md`，SHA-256 `cc0c220ec32014db8f8dcb3a28edd1777c2ba50b1914489d0a5e6b8b892177ea`）：问 main 怎样处理“合并前必须跟上 main”，选推荐项“改用合并队列并关 strict”，原文：“维护 PR 给 check.yml 加 merge_group 等；规则集加队列（MERGE、并行 3、每组合 1 个）并关 strict，写入前再请你批准；先在少数 PR 上试运行，核对合并提交信息、ci-extract 等。仍保证 main 上每次合并都在‘main 加这个 PR’上测过。”另三项为“只关 strict”“保留 strict，减手工”“维持现状”。

两条都由本记录登进 [0.3 阶段状态](../../projects/koine-0.3.md#已决定)的“已决定”，不带任务。

## 为什么不写 ADR

- 改的是交付计划的执行规则与共用判据 SC 的合并做法，是 TS-06 的计划变更；ADR 是决策任务的交付物，这次没有任务行，做法由负责人以 OD-D461 直接定。
- 先例：OD-D22 以计划变更把 ADR-0054 决策 8 的“变基合并”改为“开出之后把 main 合进分支”，没有写 ADR（[计划变更](2026-11-21-findings-plan-change.md)）；规则集加“须经 PR”时，负责人选的是给 ADR-0076 加注记（OD-D372）。
- [ADR-0086](../../../docs/decisions/0086-koine-single-gate.md) 决策 5 的字面（必过检查只有 `check`）不变。[ADR-0076](../../../docs/decisions/0076-koine-ledger-task-board.md) 决策 8 的“main 的规则集不变”（`koine@4fd8f8db:docs/decisions/0076-koine-ledger-task-board.md:107`）不再成立，照 `koine@4fd8f8db:atlas/deploy/README.md:430`（“gets a note there, or an ADR of its own”）加注记，写法同它对 OD-D375 计划变更的注记；[元数据](../../../docs/governance/metadata.md#adr) 的注记规则只管 ADR 之间，不要求这条。ADR-0086 的注记（决策 4 的作业另在队列中运行）是设计定，审阅可删。

## 变更

| 位置 | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| 交付计划“共享页面的改动”（`koine@4fd8f8db:plans/koine.md:107`） | 开出之后把 main 合进分支、不强推，重跑检查再合并 | 检查与审查都过后（要负责人批准的在批准之后）以 `gh pr merge <n> -R casxi-lab/koine --merge --match-head-commit <head 的完整 SHA>` 进队，队列在 main 加上排在前面的 PR 上再跑 `check`、通过后合并；只在有文本冲突，或 PR 自身的 `check` 要读 main 上后来的提交才能通过时合 main；“合并前”告知读作进队之前；写入并回读之前照旧 | OD-D461；括注与合 main 的第二种情形为设计定 |
| 同页“合并”（`:109`） | PR 照现行做法以合并提交合并 | 仓库设置的 0.3 一项加“OD-D461 的合并队列”；写入并回读之后都经队列，方式为合并提交（MERGE），每组 1 个 | OD-D461 |
| 0.3 阶段计划 SC 第 5 条（`koine@4fd8f8db:plans/koine-0.3.md:94`） | 同第 1 行原文 | 照交付计划那一条经合并队列合并，“合并前再告知”读作进队之前；写入并回读之前照旧 | OD-D461 |
| `koine@4fd8f8db:CONTRIBUTING.md:132`、`koine@4fd8f8db:docs/governance/metadata.md:46` | 作业与门只写 PR 的测试合并提交与推送 | 加队列的合并提交（第一父为 main 的头或排在前面的一项）；CONTRIBUTING 另写进队、队列中也通过才合并，`repo-missing` 时重新进队 | 规则推出 |
| `.github/workflows/check.yml` | 触发 `pull_request`、`push` | 加 `merge_group`（`checks_requested`，`main`）；注释写队列中的读法：并发组按提交、不取消，`git diff --check` 走 `base=HEAD^1`；作业名、runner、时限与步骤不变（ADR-0086） | OD-D461 |
| `koine@4fd8f8db:.github/workflows/atlas-image.yml:7–9` | 每个合并提交都有自己的镜像 | 补：不在队列中运行，每组只合 1 个，每个合并提交仍各有一次推送 | 规则推出 |
| `atlas/ledger/review/review.ts`、其测试与 `atlas/README.md` 复核第 5 项 | 预期 main、ledger 与指向 PR head 的分支 | 另预期名字以 `gh-readonly-queue/` 开头的队列临时分支（常量 `MERGE_QUEUE_PREFIX`，只此前缀） | OD-D461；前缀为项目会话所定 |
| `atlas/ci/main.ts`、`atlas/ci/ledger-refs.ts`、`atlas/extractor/gate.ts`、`atlas/extractor/ledger-quality.ts` 的注释与 `atlas/README.md` 三处 | 只写 PR 的测试合并提交与推送 | 补队列的合并提交；逻辑不改 | 规则推出 |
| ADR-0076、ADR-0086 的“后续变更” | — | 各加一条注记，正文不改 | OD-D461；ADR-0086 一条为设计定 |
| [0.3 阶段状态](../../projects/koine-0.3.md) | — | “已决定”加 OD-D460、OD-D461；更新时间 | 规则推出 |

SC 第 5 条由 `koine/0.3/C00/T00`–`koine/0.3/C00/T04` 的 D6（“按共用判据 SC”）读。五个任务都没有勾 D6，不写 `criteria_reopened`。已合并的 C00/T00、T01、T02 开工记录照 [开工记录合并之后的计划变更](../../../docs/governance/metadata.md#开工记录) 不改，D6 读改后的第 5 条（迁移对照即本表第 3 行）。

## 别处不改

- krepi、kalyx、kosmo、kyto 的规则集同样是 strict（ADR-0029 决策 4），不在本次。
- `koine@4fd8f8db:plans/koine-0.3.md:240`、`:243`、`:244`：前提表中“合并之前把 main 合进分支、在修好的门上重跑”。PR 进队之前，它自己的 `check` 要先过；要读修好的门才能过的，只能合 main 再跑。这正是新句中合 main 的第二种情形。
- 已关闭的 0.1、0.2 阶段计划（`koine@4fd8f8db:plans/koine-0.1.md:61`、`koine@4fd8f8db:plans/koine-0.2.md:61`），以及 `koine@4fd8f8db:docs/governance/metadata.md:317`（规则变了时合 main、重跑，不是为跟上 main）；ADR、提案、历史记录与 `progress/data/` 都只记当时。
- `atlas/deploy/README.md` 部署事项第 5 项：“须经 PR”一条由 `koine/0.3/C01/T00` 批 1 改（OD-D372）；`--match-head-commit` 的用途照旧。
- 从合并提交读 PR 编号的 `MERGE_PR`（`koine@4fd8f8db:atlas/extractor/lib/git.ts:100`）不改，列入试运行。
- `ledger-review.yml`、`atlas-image.yml` 的触发不改；`koine-line` 第 20 步只链接“合并”一条，不改。

## 规则集（不在本 PR）

本 PR 合并之后，由项目会话经负责人批准 `PUT /repos/casxi-lab/koine/rulesets/27544034`，交整个 `rules`：以写入前的回读为准，原有各条原样（2026-12-11 为 `deletion`、`non_fast_forward` 与 `required_status_checks`；若 OD-D372 的 `pull_request` 已写入，同样带上），`required_status_checks` 只把 `strict_required_status_checks_policy` 改为 `false`，再加：

```json
{"type": "merge_queue", "parameters": {"merge_method": "MERGE", "max_entries_to_build": 3, "max_entries_to_merge": 1, "min_entries_to_merge": 1, "min_entries_to_merge_wait_minutes": 0, "grouping_strategy": "ALLGREEN", "check_response_timeout_minutes": 30}}
```

`bypass_actors: []`、`enforcement: active` 与条件不变。回读逐条核对，写进后续记录。

## 过渡与试运行

- 本 PR 合并到规则集写入并回读之间照旧（开出之后合 main、重跑）；`merge_group` 在没有队列时不触发。
- 写入之后的头几个 PR 是试运行，核对：
  1. 队列在 main 上留下的合并提交信息，是否仍是“Merge pull request #N from <owner>/<branch>”、正文首行为 PR 标题，`MERGE_PR` 能否认出；
  2. main 上的提交是否就是队列测过的那个（提交相同，至少 tree 相同）；
  3. `check` 在 `merge_group` 上的运行：读队列的合并提交，`git diff --check` 打印第一父到所读提交，ci-extract 通过、warning 与登记表逐条相符；
  4. `ledger-review` 与推送程序的复核（含本 PR 的镜像上线之后）不再把 `gh-readonly-queue/` 分支报为非预期；
  5. 以 `--match-head-commit` 进队之后 head 又被推时，PR 是否移出队列；
  6. `atlas-image.yml` 与 `check` 的 main 推送运行，每个合并提交各一次；
  7. 推送程序与对账器读 main 无异常，记录 PR 的宣称照常确认。
- 试运行发现问题由项目会话处理，必要时经负责人批准把规则集写回写入前的回读（加回 strict、去掉 `merge_queue`），流程页随后改回。

## 检查

读数取自 koine@`4e409c68`，之后只改了 `atlas/` 中注释与 README 的折行和本记录的“变更”“检查”两节；最终 head 上的全部读数（含全量 vitest 与 ci-extract）写在 PR 正文。重任务都经 `heavy.sh`。

- `git diff --check origin/main...HEAD`：无输出。
- `npm run typecheck` 与 `npx vitest run tests/ledger/review.test.ts`（15 例）：通过。
- 三个工作流以 `atlas/` 的 `yaml` 2.9.1 解析通过（本机没有 PyYAML 与 actionlint）。
- `--worktree` 数据包：error、warning、`gate-*`、`active-slot-mismatch`、`next-step-shape`、`link-*` 为 0；本记录只有 info `record-size`；OD-D460、OD-D461 为 decided、不带任务、决定者为本记录。任务表、依赖与推进队列都不改，护栏 9 的依赖图不变。
- merge-tree：对 origin/main 无冲突；koine 没有开着的 PR；对 `koine/maint-e2e-smoke` 的本地 head koine@`0b022a04`（未推送）在状态页“已决定”冲突一处（它的 OD-D459 对本记录的两行），按编号两边各取。

## 审查

〔待派〕

## 告知

本 PR 改共享页面（交付计划、0.3 阶段计划与状态页、`CONTRIBUTING.md`、`docs/governance/metadata.md`）。开 PR 时与进队之前，项目会话告知 krepi、kalyx、kosmo、kyto、krino 的项目会话：规则集写入之后，它们合 koine PR 的做法改为进队，不再合 main、重跑。

## 旧新对照

无：不改编号，不拆分、不取消任务。
