---
kind: plan-change
date: 2026-11-05
task: krepi/0.1/F01/T00
tasks: [krepi/0.1/F01/T00]
findings: [KD-25]
resolves: [KD-15]
---

# F01/T00 的规则单独成页（2026-11-05）

- 日期：2026-11-05（America/Los_Angeles）。
- 性质：计划变更记录，改动 `krepi/0.1/F01/T00` 的交付物与 D6、共用判据 CT 及四个契约行中非确定登记的指向；不开工、不关闭任何任务。本 casxi-build PR 只记录负责人决定与随附的计划行改动，按 TS-03 不计入任务预算；`krepi/0.1/F01/T00` 的 casxi-build 名额已由批 1（PR #175）用掉，仍剩 krepi 1 个 PR（#4）。
- 依据：负责人审阅 krepi PR #4 时问到“为什么不能新建文件”，听了说明后决定“单独成一页吧，在 #4 里完成就好”。
- 检查：`scripts/check-docs.py` PASS，依赖图未变（krepi_stage_depth=18、krepi_stage_handoffs=3、krepi_stage_blocked=0）；`git diff --check` 无输出。

## 问题

2026-11-04 的 [落点决定](2026-11-04-f01-architecture-rules.md) 让 F01 各决策任务把规则写进 krepi `docs/architecture.md`、不新建文件，目的是防止文档重叠。[ADR-0020](../../../docs/decisions/0020-krepi-threat-model-integrity.md) 的规则写成英文约 400 行，放进架构页后该页约 700 行，与其余各节的篇幅不相称。单列一页时规则只在新页维护：架构页留一段指向它的概述，形式化验证页的可信边界表由新页链接，将来的域页面引用新页的规则，同样不会重叠。

## 决定与改动

- krepi：#4 新增 `docs/security.md`（威胁模型、安全性质、内部选择规则、可观察输出、允许的非确定登记 ND-01–ND-03、完整性策略）；`docs/architecture.md` 删去 Open design questions 第一条，新增一节指向新页的概述，IPC 一节的 Calls 条在竞争等待的结果中补上撤权并链接新页（TS-15 的随带改动）；README 的文档表加一行。仍是 1 个 krepi PR，`cargo xtask check` 通过。
- 分工：将来 `docs/domains/security-lifecycle/` 只写组件需求，引用 `docs/security.md` 的规则，不复述；落点决定中“引用架构页的规则”一句按此读。krepi 的文档约定与域索引还没有指向新页，登记为发现 KD-25。
- casxi-build：改写的任务行与文字见 [旧编号对照](../../../plans/krepi-id-migration.md#f01t00-的规则单独成页2026-11-05)；`krepi/0.1/F01/T00` 的 [开工记录](2026-11-04-f01-t00-start.md#开工后的计划变更2026-11-05) 追加计划变更（D6、D6 的改写位置、登记表的落点与停止条件第 3 项）；ADR-0020 加一条“后续变更”，写明落点与登记条目标题层级的变化，决策内容不变。
- 发现：KD-15（总则与 `krepi/0.1/F01/T06` 的任务行不一致）随总则的改写处理，从状态页的发现登记删去。KD-08、KD-23、KD-24 的建议归属也是“下一次计划变更”，不在负责人这次批准的范围内，仍留待下一次计划变更。
