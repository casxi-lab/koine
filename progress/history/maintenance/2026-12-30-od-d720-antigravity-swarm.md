---
kind: maintenance
date: 2026-12-30
resolves: [OD-D720]
---

# 2026-12-30：Antigravity 的任务会话主动用 swarm（OD-D720）

- 日期/时区：2026-12-30（America/Los_Angeles；时刻写 UTC）。
- 执行：koine 0.4 的项目会话，分支 `docs/koine-0.4-agy-swarm`，基点 koine@`fbd1f2124`。不对应任务行、不占活动位、不计预算；不写计划变更记录与 ADR（不改任务行、判据、分母、预算与推进队列；[ADR-0091](../../../docs/decisions/0091-koine-antigravity-swarm.md) 已写明谁都可以开 swarm、不设额度上限，这里只说什么时候该开）。

## 依据

- 起因：`koine/0.4/A03/T05` 做完之后，各项目开始在 Antigravity 里开任务会话。规则只写了派代理时用 swarm，没有写要不要主动派。
- **负责人的决定 OD-D720**：2026-12-30 他先问开 Antigravity 会话时有没有用 Orchestration 模式与 swarm，会话答都没有真正用上。接着问以后要不要改用 Orchestrator 模式，他 13:26:55Z 之前答“照旧用单个模型”（项目组工件目录 `koine/0.4-line/answers/owner-answers-koine-20261230T1326Z.json` 第 4 题，SHA-256 `5120e3d87f8f4e89ac1c521a48584e8a3691e64ab13eaafe4ea6034761358f09`），13:29:35Z 又说：“但是还是要用 swarm，因为就类似于 ultracode”（`koine/0.4-line/answers/owner-message-koine-20261230T1329Z.json`，SHA-256 `af11465cb4851739b456edd0b5c753b4824bb6187a4f4f179176779c1ea24486`；台账 `decision.open` seq 16730，`decision.answer` seq 16731）。

## 改了什么

- [跟踪约定](../../../docs/governance/tracking.md#一次工作的记录流程) 的“Antigravity 的任务会话怎样开、续、互相发消息”一条加一句：会话照旧用单个模型开，有实质的工作就主动用 swarm 派代理。
- [`koine-line`](../../../tools/skills/koine-line/SKILL.md#antigravity-的任务会话) 第 25、27 步各加一处：开场里写上这一句；会话自己主动派。

由项目会话写明、不是他的原话的：哪些算有实质的工作（写作、复核、核对、大范围的检索）。worker 的模型、额度用完停下报告、作者与审查者不放进同一个 swarm，都照原来的规则，不改。

## 检查

本机只跑 `git diff --check`；其余以 PR 上的 CI 为准。项目会话自审，不另派审查（[koine 交付计划](../../../plans/koine.md#任务行与执行) 的“审查”一条）；改的是共享页面，开 PR 时与合并之前各告知其他七个项目会话一次。合并之后快进 `skills-live`。
