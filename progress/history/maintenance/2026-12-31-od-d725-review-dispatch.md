---
kind: maintenance
date: 2026-12-31
resolves: [OD-D725]
---

# 2026-12-31：审查由任务会话派，项目会话不派代理（OD-D725）

- 日期/时区：2026-12-31（America/Los_Angeles；时刻写 UTC）。
- 执行：koine 0.4 的项目会话，分支 `docs/koine-0.4-review-dispatch`，基点 koine@`09a32f67f`。不对应任务行、不占活动位、不计预算；不写计划变更记录与 ADR（不改任务行、判据、分母、预算与推进队列；[ADR-0079](../../../docs/decisions/0079-koine-plan-page-columns.md) 页首加一句后续变更，正文不动）。

## 依据

- 起因：八个项目会话与主会话在同一个 Claude 账号里。主会话 2026-12-31T10:24Z 查用量，照当时的用法，这个账号可能撑不到它每周重置的时刻；用完的话，各项目没有人合并、也没有人答。近 24 小时约一半是项目会话派的代理用的。
- 主会话列的一条：审查、核对、重算都由任务会话在自己的账号里派代理做；项目会话不派代理，只看结论、答复和合并；规格的陈述审查、会签、计划变更和给负责人备题，仍由项目会话管，可以照旧派。它问能不能照这条做到这次重置为止。
- **负责人的决定 OD-D725**：2026-12-31T10:30:58Z 答“作为规则落实”（项目组工件目录 `koine/0.4-line/answers/owner-message-koine-20261231T1030Z.json`，SHA-256 `6c74f8ddee353beae2ce71051254cf10ca1f5bda353042f4c2e93063e1f3f588`；台账 seq 17138、17139）。原话由 koine 的项目会话从主会话的记录里核过。读法：准这一条，并且写成规则、长期有效，不只到这次重置。
- 与 [OD-D724](2026-12-31-od-d724-antigravity-reviews.md) 的关系：那一条只管在 Antigravity 里做的任务，这一条管全部任务；Antigravity 里怎样开审查会话，照旧用那一条。

## 改了什么

- [跟踪约定](../../../docs/governance/tracking.md#一次工作的记录流程)：加“审查由任务会话派，项目会话不派代理”一条；“审查谁来派”里与它重复的半句改成指向它。
- [`koine-line`](../../../tools/skills/koine-line/SKILL.md) “按手上的事转到别的 skill”一节开头一句；[`koine-review`](../../../tools/skills/koine-review/SKILL.md) 第 3、5 步。

由项目会话写明、不是他的原话的：

- 换镜像、安装、上线后的读回与项目会话自己做的小维护不算例外，由它自己做、自己核。他列的例外只有四种，这几样平时用脚本读回，不需要代理。
- 审查怎样保持独立、报告怎样存、合并之前看哪四样、任务会话的额度用完时怎样办。审查者本来就由任务会话派的项目，做法没有变。
- ADR-0079 决策 4、5 与 kosmo 交付计划里“由项目会话派代理代行任务”的话不再用。各项目现在都是另开任务会话做；kosmo 那一页由它的会话下次改计划时顺手删。

审查的人数、轮数、视角、换家与档位都不变（[ADR-0084](../../../docs/decisions/0084-koine-agent-model-effort.md)、[ADR-0085](../../../docs/decisions/0085-koine-single-view-same-vendor.md)）；[ADR-0091](../../../docs/decisions/0091-koine-antigravity-swarm.md) 只讲 Antigravity 里怎样派，也不用改。

## 检查

本机只跑 `git diff --check`；其余以 PR 上的 CI 为准。项目会话自审，没有派代理（[koine 交付计划](../../../plans/koine.md#任务行与执行) 的“审查”一条，也照这一条新规则）；改的是共享页面，开 PR 时与合并之前各告知其他七个项目会话一次。合并之后快进 `skills-live`。
