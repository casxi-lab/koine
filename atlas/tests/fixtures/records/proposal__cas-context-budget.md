# CAS-CTX-001：请求预算的证明准入

- 提案 ID / 当前版本：`CAS-CTX-001` / 3；修改语义时递增版本，并在“版本 N 的差异”中描述。迁移到 casxi-cas 不是新版本。
- casxi-cas 位置（唯一来源）：`docs/domains/cross-cutting/context-budget/` 的 `requirements.md`、`specification.md`、`proof.md` 与 `contract.md`；Lean 规格 `Casxi.Spec.Context` 与 `Casxi.Spec.ResultStates`；域索引 `docs/domains/cross-cutting/README.md`。
- 功能 / CAP：`cas.core.context` 与 `cas.core.errors`（不单独对应 CAP）。
- 功能任务 / 证明任务：cas/0.5/F00/T00（本提案引起的接口变化写入约定与迁移说明）、cas/0.5/F00/T01（实现）与 cas/0.5/F00/T03（迭代上限改为结果状态）；cas/0.5/V01/T00–T03（[0.5 阶段计划](../../plans/archive/cas-0.5.md#cas05f00-公开接口的可扩展化与一致性清理) 的 cas/0.5/F00、[cas/0.5/V01](../../plans/archive/cas-0.5.md#cas05v01-请求预算与接口一致性) 与 [cas/0.5/V00](../../plans/archive/cas-0.5.md#cas05v00-形式化工程与准入流程)）。本提案同时是 cas/0.5/V00/T04 要求走通提案、规格、实现与证明全流程的首个提案。任务状态只维护在 [0.5 阶段状态](../../progress/archive/cas-0.5.md)。
- 提案工作状态：COMPLETE（版本 2 的规格经独立审查被拒绝；版本 3 的规格经两轮独立再审与一次修改复核后通过，经 casxi-cas [PR #47](https://github.com/erthoaers/casxi-cas/pull/47) 合并（`f946630`），见 [审查记录](../../progress/history/cas/2026-10-16-context-spec-review.md)；实现随 cas/0.5/F00/T01 与 cas/0.5/F00/T03 合入；`context-budget` 的精化随 cas/0.5/V01/T01–T02 合入；CTX-R09 的边界函数精化随 cas/0.5/V01/T03 的目标 `result-states` 合入，见 [结果状态边界的精化证明](../../progress/history/cas/2026-10-18-result-states-proofs.md)；除级数求和器（cas/0.5/V04/T01 的目标 `series-summation`）外，各方法循环的精化在 0.5 阶段没有任务承接）。
- 迁移说明：版本 1–3 的需求、规格设计与证明方案全文，见本文件在 casxi-build 提交 `566c568` 的版本（`git show 566c568:docs/proposals/cas-context-budget.md`，为版本 3 的全文；版本 1 与版本 2 的最后全文分别在提交 `a8248df` 与 `77efee0`）；自 casxi-cas 合并提交 `f2450a6` 起，这些内容只在 casxi-cas 维护。
- 流程依据：[CAS 证明驱动开发规范](../governance/cas-proof-development.md) 与 [CAS 形式化验证契约](../architecture/cas-formal-verification.md)；证明工程、固定工具与门见 casxi-cas 的 `docs/formal-verification.md` 与 `verification/toolchain.json`。需求依据中留在本仓库的是 cas/0.5/F00 的接口清理与 [ADR-0010](../decisions/0010-cas-foundations-and-formal-verification.md)；本提案把既有功能纳入源码证明，不扩大其历史功能验收。

## 需求索引

