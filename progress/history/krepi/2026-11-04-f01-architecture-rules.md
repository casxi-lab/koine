---
kind: plan-change
date: 2026-11-04
task: krepi/0.1/F01
tasks: [krepi/0.1/F01/T00, krepi/0.1/F01/T01, krepi/0.1/F01/T02, krepi/0.1/F01/T03, krepi/0.1/F01/T04, krepi/0.1/F01/T05, krepi/0.1/F01/T06]
---

# F01 决策结论在 krepi 中的落点（2026-11-04）

- 日期：2026-11-04（America/Los_Angeles）。
- 性质：计划变更记录，改动 krepi/0.1/F01/T00–krepi/0.1/F01/T06 的任务行与护栏 4 的例外名单；不开工任何任务。
- 依据：负责人在讨论 krepi/0.1/F01/T00 的产出位置时，交由代理决定，要求文档组织有条理、克制，加了就要维护，避免文档增多后混乱、重叠。

## 问题

krepi `docs/architecture.md` 的 Open design questions 一节写明：这些问题正在决定，结论规则会写在该页。F01 的决策任务原先只改 casxi-build（比较提案与 ADR），没有任务兑现这句话；krepi 公开后，这一节会一直停在“正在决定”。另一个做法是为威胁模型新建 `docs/security.md`，但它会与该页、`docs/formal-verification.md` 的可信边界表和将来 `security-lifecycle` 域的需求重叠。

## 决定

- 不新建文档。F01 每个决策任务在负责人 ADR 合并后，把 ADR 定下的规则写进 krepi `docs/architecture.md`，取代对应的 Open design questions 条目：英文，从使用者角度，链接已有的约定或域页面，不写任务编号与决策过程。决策记录仍只在 casxi-build（krepi 文档约定的“一处归属”表）。
- krepi/0.1/F01/T06 的两份规范本来就写在 krepi `docs/conventions/`，架构页对应条目改为链接。
- 将来 `docs/domains/security-lifecycle/` 只写组件需求，引用架构页的规则，不复述。

改动的任务行与预算见 [旧编号对照](../../../plans/krepi-id-migration.md#f01-决策结论写入-krepi-架构页2026-11-04)；规则写在 [krepi 交付计划](../../../plans/krepi.md) 的任务行与执行一节与护栏 4。0.1 的 PR 上限合计由 287 增至 293。
