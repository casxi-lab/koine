---
kind: maintenance
date: 2026-12-26
resolves: [OD-D699]
---

# 2026-12-26：任务会话不交接（OD-D699）

- 日期/时区：2026-12-26（America/Los_Angeles；时刻写 UTC）。
- 执行：koine 0.4 的项目会话，分支 `koine/maint-od-d699`。不对应任务行、不占活动位、不计预算；不写计划变更记录与 ADR（不改任务行、判据、分母、预算与推进队列）。

## 依据

- 负责人 2026-12-27T03:25Z 对试行的主会话说：“加一条规则：任务会话不交接，就在原账号做完。”主会话只能转告，所以 koine 的项目会话在自己的对话里问他要不要写进仓库。
- **负责人的决定 OD-D699**：题面是“是否同意我把 koine 仓库里的规则和交接步骤也改成‘任务会话不交接，额度用完就停着等重置’？”，他 2026-12-27T04:26:44Z 答“同意”（项目组工件目录 `koine/0.4-line/answers/owner-answers-koine-20261227T0426Z.json`，SHA-256 `971a7865ab48c3f6f82b43063c719537812364a43ff1af6e9df3e91bf51e7273`；台账 `decision.open` seq 15451，`decision.answer` seq 15465）。

## 改了什么

- [跟踪约定](../../../docs/governance/tracking.md#一次工作的记录流程) 的“交接说明”一条：开头写明任务会话不交接，其余写法用于项目会话。
- `koine-handoff` 的说明与“交出”一节、`koine-line` 第 24 步、[`AGENTS.md`](../../../AGENTS.md) 与 `tools/skills/README.md` 的索引行同改。
- [koine 交付计划](../../../plans/koine.md#用语) 的“任务会话与项目会话”一条，[ADR-0079](../../../docs/decisions/0079-koine-plan-page-columns.md) 决策 4 的后续变更注记。
- 各项目共用的选账号说明（项目组工件目录 `koine/0.4-line/account-choice.md`，不在仓库中）第 4 条，2026-12-27T03:26Z 改；七个项目会话同时告知。

停之前把续作文件写到能接着做、告诉项目会话停在哪里与何时重置，是项目会话的写法，不在题面里。

不改的：项目会话的交接；`koine/0.4/A03/T01` 的判据 D1、D2（交接命令与提示）。那个任务开工时照本决定读：交接命令用于项目会话，对任务会话只提示何时重置；要动分母就走 [TS-06](../../../docs/governance/task-scoping.md#开工与执行)。

## 检查

本机只跑 `git diff --check`；其余以 PR 上的 CI 为准。项目会话自审，不另派审查（[koine 交付计划](../../../plans/koine.md#任务行与执行) 的“审查”一条）；改的是共享页面，开 PR 时与合并之前各告知其他七个项目会话一次。
