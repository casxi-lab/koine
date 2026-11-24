---
kind: architecture
projects: [krepi]
---

# 内核形式化验证契约

本页是索引（[ADR-0058](../decisions/0058-koine-architecture-split.md) 决策 1、2）：内核形式化验证的组织以 krepi 的 `docs/formal-verification.md` 为准，各节保留原标题，只写指向（`krepi@5448b88:路径#节`、本仓库的计划，或改写之前的旧版 `koine@ea7f9aa9:docs/architecture/kernel-formal-verification.md#节`）、相关 ADR 与跨项目的分工；KFV-01–KFV-06 的编号留在“通用验收门”一节，各指向承接它的节。决策理由见 [ADR-0008](../decisions/0008-kernel-formal-verification.md)，它对 krepi 的适用方式与 2026-11-03 的计划变更见 [ADR-0018](../decisions/0018-krepi-0.1-plan-change.md)；任务与依赖见 [krepi 交付计划](../../plans/krepi.md) 与 [0.1 阶段计划](../../plans/krepi-0.1.md)，后续阶段的证明范围见 [目标全集](../../plans/krepi-target-scope.md)，实际完成范围只读 [0.1 阶段状态](../../progress/projects/krepi-0.1.md)；本页规则的调研依据见 [已验证内核的开发流程调研](../research/verified-kernel-processes.md)。

## 最终目标与范围

见 `krepi@5448b88:docs/formal-verification.md`。相关 ADR：[ADR-0019](../decisions/0019-krepi-layout-tiers-checkpoints.md)。

## 证明层次

见 `krepi@5448b88:docs/formal-verification.md#proof-layers`。

## 通用验收门

见改写之前的旧版 `koine@ea7f9aa9:docs/architecture/kernel-formal-verification.md#通用验收门`。

本节交 `krepi/0.1/V00/T14`（KD-212）处置：它合并之后，按其关闭记录的对照表改指本节对应的 krepi 锚点，或照写“不承接”及去处；在此之前读上面的指向。

| 门 | 指向 |
| --- | --- |
| KFV-01 目标契约 | `koine@ea7f9aa9:docs/architecture/kernel-formal-verification.md#通用验收门` |
| KFV-02 同源验证输入 | `koine@ea7f9aa9:docs/architecture/kernel-formal-verification.md#通用验收门` |
| KFV-03 证明检查 | `koine@ea7f9aa9:docs/architecture/kernel-formal-verification.md#通用验收门` |
| KFV-04 组合闭包 | `koine@ea7f9aa9:docs/architecture/kernel-formal-verification.md#通用验收门` |
| KFV-05 并发与架构 | `koine@ea7f9aa9:docs/architecture/kernel-formal-verification.md#通用验收门` |
| KFV-06 制品与声明 | `koine@ea7f9aa9:docs/architecture/kernel-formal-verification.md#通用验收门` |

## 证明的校验阶梯

见 [krepi 交付计划的“形式化验证的组织”](../../plans/krepi.md#形式化验证的组织) 与改写之前的旧版 `koine@ea7f9aa9:docs/architecture/kernel-formal-verification.md#证明的校验阶梯`。相关 ADR：[ADR-0023](../decisions/0023-krepi-proof-gate.md)、[ADR-0024](../decisions/0024-kalyx-refoundation.md)。

本节交 `krepi/0.1/V00/T14`（KD-212）处置：它合并之后，按其关闭记录的对照表改指本节对应的 krepi 锚点，或照写“不承接”及去处；在此之前读上面的指向。

## 实际代码的推进顺序

见 [krepi 0.1 阶段计划的“功能与证明的对应”](../../plans/krepi-0.1.md#功能与证明的对应) 与改写之前的旧版 `koine@ea7f9aa9:docs/architecture/kernel-formal-verification.md#实际代码的推进顺序`。相关 ADR：[ADR-0032](../decisions/0032-krepi-kernel-crate-layout.md)。

本节交 `krepi/0.1/V00/T14`（KD-212）处置：它合并之后，按其关闭记录的对照表改指本节对应的 krepi 锚点，或照写“不承接”及去处；在此之前读上面的指向。

## 可证明设计规则

见 `krepi@5448b88:docs/formal-verification.md#code-shapes-and-the-provable-subset`。相关 ADR：[ADR-0020](../decisions/0020-krepi-threat-model-integrity.md)、[ADR-0021](../decisions/0021-krepi-object-abi-vm-execution.md)、[ADR-0022](../decisions/0022-krepi-extraction-blockers.md)。

## Lean 提取资格与状态连接

见 `krepi@5448b88:docs/formal-verification.md#extraction` 与 `krepi@5448b88:docs/formal-verification.md#qualification`。相关 ADR：[ADR-0022](../decisions/0022-krepi-extraction-blockers.md)。

## 组合规范中的关键约束

见改写之前的旧版 `koine@ea7f9aa9:docs/architecture/kernel-formal-verification.md#组合规范中的关键约束`。相关 ADR：[ADR-0020](../decisions/0020-krepi-threat-model-integrity.md)。

本节交 `krepi/0.1/V00/T14`（KD-212）处置：它合并之后，按其关闭记录的对照表改指本节对应的 krepi 锚点，或照写“不承接”及去处；在此之前读上面的指向。

## SMP 的证明与实施交接

见 `krepi@5448b88:docs/conventions/smp.md` 与改写之前的旧版 `koine@ea7f9aa9:docs/architecture/kernel-formal-verification.md#smp-的证明与实施交接`。

本节交 `krepi/0.1/V00/T14`（KD-212）处置：它合并之后，按其关闭记录的对照表改指本节对应的 krepi 锚点，或照写“不承接”及去处；在此之前读上面的指向。

## 构建与变更纪律

见 [krepi 交付计划的“形式化验证的组织”](../../plans/krepi.md#形式化验证的组织) 与改写之前的旧版 `koine@ea7f9aa9:docs/architecture/kernel-formal-verification.md#构建与变更纪律`。

本节交 `krepi/0.1/V00/T14`（KD-212）处置：它合并之后，按其关闭记录的对照表改指本节对应的 krepi 锚点，或照写“不承接”及去处；在此之前读上面的指向。

跨项目的分工：

- 源码、规格、证明、runner 和测试保存在 krepi；计划、决策、当前状态与证据引用保存在 build；Pi 5 的 HIL 收据由固定提交的 kyto HIL 工具运行得到，保存在私有实验室实例库 `casxi-lab/ktema`（[ADR-0036](../decisions/0036-kyma-into-kyto-and-hil.md)）。原始日志及生成模型放各自 artifacts，不能用跨仓任意 checkout 作为隐式依赖。

## 可信边界与关闭条件

见 `krepi@5448b88:docs/formal-verification.md#trusted-boundary`。相关 ADR：[ADR-0021](../decisions/0021-krepi-object-abi-vm-execution.md)、[ADR-0023](../decisions/0023-krepi-proof-gate.md)、[ADR-0035](../decisions/0035-krepi-storage-boot-device-trust.md)。
