---
kind: maintenance
date: 2026-12-11
---

# 2026-12-11：合并队列的进队命令改用 `enqueuePullRequest`（OD-D461 试运行第 12 项）

- 日期/时区：2026-12-11（America/Los_Angeles）。
- 依据：OD-D461 的[计划变更](../koine/2026-12-11-merge-queue-plan-change.md)写明“试运行发现问题由项目会话处理”（koine@07734d2a:progress/history/koine/2026-12-11-merge-queue-plan-change.md:88），本记录是其中一件。维护 PR，照 OD-D327 派复核 1；不对应任务行，不占活动位，不计入任何预算，检查与审查都过之后由项目会话经合并队列合并；不写 ADR，不改仓库设置。
- 执行：项目会话“Koine 0.3 [3feee0]”自己改，分支 `koine/maint-enqueue-command`，基点 koine@`07734d2a`（koine#1154 的合并）；原始输出在项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-03/maint-enqueue/`（不入库，下称工件目录）。

## 问题

- 规则集 27544034 于 2026-12-11T20:16:15Z 写入合并队列（OD-D475，回答文件为项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-03/owner-answers-od-d475.json`，SHA-256 `fd1edf13b2b09285dab0c24ec14d9b509c7e29832caa43a2777518109b09d3b9`；在状态页“已决定”的登记由试运行结束的后续记录做）之后，`plans/koine.md`“共享页面的改动”一条写的进队命令是 `gh pr merge <n> -R casxi-lab/koine --merge --match-head-commit <head 的完整 SHA>`（koine@07734d2a:plans/koine.md:107）。
- krepi 的项目会话照它让 koine#1160 进队（试运行第 12 项，koine@07734d2a:progress/history/koine/2026-12-11-merge-queue-plan-change.md:87）：gh 2.102.0 先打出 “! The merge strategy for main is set by the merge queue”，再报 “GraphQL: Auto merge is not allowed for this repository (enablePullRequestAutoMerge)”，以 1 退出，PR 没有进队。这一版 gh 在要求队列的分支上走 auto-merge 的接口；koine 的 `autoMergeAllowed` 为 `false`（项目会话 2026-12-11T20:42Z 以 GraphQL 读到）。
- 同一会话改用 GraphQL 的 `enqueuePullRequest`（`pullRequestId`、`expectedHeadOid`）进队，koine#1160 于 20:41:54Z 进队，位置 2；kalyx 的 koine#1159 已于 20:36:52Z 进队，位置 1。两项都是 `AWAITING_CHECKS`，origin 上出现了临时分支 `gh-readonly-queue/main/pr-1160-8d984088c710a6c24a2e692878e0d1e29d80c1cc`。除 `clientMutationId` 外，`EnqueuePullRequestInput` 的字段为 `pullRequestId: ID!`、`jump`、`expectedHeadOid: GitObjectID`，`DequeuePullRequestInput` 为 `id: ID!`（项目会话以内省读到）。

## 处置

- 项目会话定：不开 “Allow auto-merge”（那是 GitHub 仓库设置，照[交付计划](../../../plans/koine.md#任务行与执行)“合并”一条要负责人批准），改写进队命令。`enqueuePullRequest` 带 `expectedHeadOid`，与 `--match-head-commit` 一样钉住 head；合并方式由队列定（`MERGE`）。
- 2026-12-11T20:43Z 已把新命令、移出与查看队列的命令告知 krepi、kalyx、kosmo、kyto、krino 的项目会话（项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-03/notices/2026-12-11-merge-queue-enqueue-command.md`，SHA-256 `1a22029e…`），本 PR 合并之前就照它做。

## 改法

| 位置 | 改动 |
| --- | --- |
| `plans/koine.md`“共享页面的改动” | 进队命令由 `gh pr merge … --merge --match-head-commit …` 改为 `gh api graphql` 调 `enqueuePullRequest`，`expectedHeadOid` 写 head 的完整 SHA；补一句节点 id 怎样取，以及 `gh pr merge` 为什么不行，链到本记录。移出队列一句（Remove from queue 或 `dequeuePullRequest`）不改 |
| 不改的 | 规则集、仓库设置；`plans/koine-0.3.md` SC 第 5 条与 `CONTRIBUTING.md` 不写命令，不改；OD-D461 计划变更记录的表与试运行清单是历史，不改；试运行的其余各项由试运行结束的记录收。另有三处写着 `--match-head-commit`、讲 koine PR 怎样合并：`atlas/deploy/README.md` 部署事项第 5 项（导出密钥的缓解，koine@07734d2a:atlas/deploy/README.md:426–427）、0.3 状态页 OD-D371（koine@07734d2a:progress/projects/koine-0.3.md:298）与 `koine/0.3/C01/T00` 开工冻结的清单（koine@07734d2a:progress/data/koine-0.3/c01-t00-inventory.tsv:16）。三处都不改（负责人决定与冻结数据照原文；部署说明改了要重建镜像），自写入合并队列起都读作：`--match-head-commit` 即 `enqueuePullRequest` 的 `expectedHeadOid`，同样钉住 head，合并方式由队列定为 MERGE |

## 检查

在 koine@`7dd1036c` 上运行，重任务经 `heavy.sh --short`，日志在工件目录 `checks/`：

| 检查 | 结果 |
| --- | --- |
| `git diff --check origin/main...HEAD` | 无输出 |
| `ci-extract --rev 7dd1036c…`（第一父 koine@`07734d2a`） | 抽取器 exit 0，error 0；5 条 warning 与登记表相符 |
| vitest `tests/stages tests/links tests/records tests/math` | 24 个文件、496 个通过 |
| `--worktree` 数据包，查所改两个文件 | 都没有诊断 |

其后的提交只改本记录与 `plans/koine.md` 那一句中取节点 id 的命令（复核 1 的 R3）；复核 1 在 koine@`9104f2af` 上重跑 ci-extract，通过。

## 审查

复核 1 名（opus，推理等级 high，未参与编写，以工作流派出）看 koine@`9104f2af`，结论“改后可合并”：高 0、中 1、低 5（报告结论一节写低 6，所列为 R2–R6 五条）；以 GraphQL 内省与只读查询核了命令的字段、选择集、`autoMergeAllowed`、队列配置、规则集回读、进队时刻与临时分支，都与本记录相符；没有执行任何 mutation。报告在工件目录 `reviewer/report.md`，SHA-256 `6d9176ab676014b345bfda092ee6ad1361cddbf21bc7ba40e27ecbfb600ec2fd`。处置：中 1（还有三处写着 `--match-head-commit`）照改法在“不改的”一行补上三处与读法，不改那三处；低 1 补 OD-D475 的回答文件与登记去处；低 2 取节点 id 的命令补 `--jq .id`；低 3 在[检查](#检查)一节补一句其后的提交；低 4 写明内省字段除 `clientMutationId` 外；低 5 改 PR 正文的“item 88”为“line 88”；都照改。

## 告知

本 PR 改共享页面 `plans/koine.md`。照“共享页面的改动”一条，开 PR 时与进队之前告知 krepi、kalyx、kosmo、kyto 与 krino 的项目会话；新命令已先行告知。
