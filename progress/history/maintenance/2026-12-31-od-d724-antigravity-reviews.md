---
kind: maintenance
date: 2026-12-31
resolves: [OD-D724]
---

# 2026-12-31：Antigravity 的任务会话自己开 Claude Code 会话做普通审查（OD-D724）

- 日期/时区：2026-12-31（America/Los_Angeles；时刻写 UTC）。
- 执行：koine 0.4 的项目会话，分支 `docs/koine-0.4-agy-review`，基点 koine@`b5a43820e`。不对应任务行、不占活动位、不计预算；不写计划变更记录与 ADR（不改任务行、判据、分母、预算与推进队列；[ADR-0091](../../../docs/decisions/0091-koine-antigravity-swarm.md) 页首加一句后续变更，正文不动）。命令先由另一个只动 `atlas/` 的 PR 合并：koine#2218（复核 1 名、核对 1 名，都没有参与编写，结论 `pass`）。

## 依据

- 起因：任务在 Antigravity 里做时，审查一直由 Claude Code 里的项目会话派。负责人 2026-12-31T08:05:42Z 问能不能照 12 月中旬那样，由 Antigravity 开单独的 Claude Code 会话来做；主会话列了三条，他 08:10:58Z 答“好的，同时记得转告 Koine 0.3 评估需不需要写成规则”。三条是：普通审查（级 0 到级 2）与改后的核对由任务会话自己开；规格的陈述审查与要别的项目会签的还由项目会话管，合并前照旧看一遍结论；内存紧，一个任务一次只开一份。
- 评估查到三处要改：跟踪约定照 OD-D720 写着复核、核对主动用 swarm，与新做法相反；Antigravity 的进程带着某个账号的环境变量，不清掉，会话就开错账号；用量统计不认 Claude Code 会话标题里的“审查”，花费只算进“其他”。
- **负责人的决定 OD-D724**：08:24Z 之前以选择题答“写规则，也做命令”（推荐项；项目组工件目录 `koine/0.4-line/answers/owner-answers-koine-20261231T0824Z.json`，SHA-256 `5d61b6a5ac698a1b8783ac2db18e7989695eba5c361f1ed95cc3ac6380daabad`；台账 seq 17040）。

## 改了什么

- [跟踪约定](../../../docs/governance/tracking.md#一次工作的记录流程)：
  - “Antigravity 的任务会话怎样开、续、互相发消息”一条下加“审查谁来派”；同一条里主动用 swarm 的几样去掉复核与核对。
  - “派出代理写明模型与推理等级”一条的“一律用 swarm”写明这个例外；“派到 Antigravity 的会话怎样起标题”一条写明这种会话的标题。
- [`koine-line`](../../../tools/skills/koine-line/SKILL.md#antigravity-的任务会话) 第 25、27 步与 [`koine-review`](../../../tools/skills/koine-review/SKILL.md) 开头一段、第 3 步。

由项目会话写明、不是他的原话的：koine 与 krepi 怎样算普通审查；账号由项目会话写在开场里；额度用完停下，不换账号也不改用 swarm；一个会话一个视角；不算进活动位与每个账号的任务数。眼下用哪个账号、一次只开一份，会随额度与内存变，不写进规则，由各项目会话写在开场里。

写的时候试出来、所以写进规则的：Claude Code 的计划模式不拦写文件的命令，审查会话的 Bash 因此放在沙箱里，只能写临时文件，也没有网络；提交、差异、切片与 CI 的结果要先存在本机。

用量统计分两步：koine#2218 先让网站认得 Claude Code 的审查，数与原来一样；等认得它的镜像上线，再由另一个 PR 让统计程序开始送。在那以前，这种会话的花费仍算在“其他”。

与 [ADR-0084](../../../docs/decisions/0084-koine-agent-model-effort.md) 决策 11、[ADR-0085](../../../docs/decisions/0085-koine-single-view-same-vendor.md) 一致：审查者的档位照旧不低于作者；写作的是 Gemini 时，Claude 的会话就是另一家。

## 检查

本机只跑 `git diff --check`；其余以 PR 上的 CI 为准。项目会话自审，不另派审查（[koine 交付计划](../../../plans/koine.md#任务行与执行) 的“审查”一条）；改的是共享页面，开 PR 时与合并之前各告知其他七个项目会话一次。合并之后快进 `skills-live`，对照表加一行。
