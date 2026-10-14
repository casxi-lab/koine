# CAS 0.5 阶段：当前状态

更新时间：2026-10-13（America/Los_Angeles）。范围与依赖见 [0.5 阶段计划](../../plans/cas-0.5.md)，技术契约见 [CAS 形式化验证契约](../../docs/architecture/cas-formal-verification.md)，CAS 总览见 [CAS 当前状态](cas.md)。规划经过见 [地基规划记录](../history/cas/2026-10-13-v05-foundation-planning.md)、[按阶段重新编号记录](../history/cas/2026-10-13-stage-milestones.md) 与 [文档与测试约定记录](../history/cas/2026-10-14-documentation-and-testing-conventions.md)。

0.5 阶段目前只完成规划：全部里程碑为 PLANNED / NOT RUN，没有在 casxi-cas 中开始实现、建立证明工程或提取任何代码。状态值与含义遵循 [跟踪约定](../../docs/governance/tracking.md)；任务在开始执行后才增加状态行。

## 功能里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| cas/0.5/F00 | PLANNED | NOT RUN | 0.5.0 地基：公开接口的可扩展化与一致性清理 |
| cas/0.5/F01 | PLANNED | NOT RUN | 0.5.0 地基：系数域抽象 |
| cas/0.5/F02 | PLANNED | NOT RUN | 0.5.0 地基：函数注册表 |
| cas/0.5/F03 | PLANNED | NOT RUN | 0.5.0 地基：特殊函数数值内核 |
| cas/0.5/F04 | PLANNED | NOT RUN | 0.5.0 地基：重写引擎 |
| cas/0.5/F05 | PLANNED | NOT RUN | 0.5.0 地基：集合值与受控迭代 |
| cas/0.5/F06 | PLANNED | NOT RUN | 0.5.0 地基：机器浮点路径 |
| cas/0.5/F07 | PLANNED | NOT RUN | 0.5.0 地基：稳定值编码 |
| cas/0.5/F08 | PLANNED | NOT RUN | 0.5.0 地基：渐近快速算术 |
| cas/0.5/F09 | PLANNED | NOT RUN | 0.5.0 地基：地基综合验收与移交 |
| cas/0.5/F10 | PLANNED | NOT RUN | 功能文档约定与迁移；2026-10-14 按用户决定新增 |
| cas/0.5/F11 | PLANNED | NOT RUN | 测试体系统一；2026-10-14 按用户决定新增 |

## 形式化验证里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| cas/0.5/V00 | PLANNED | NOT RUN | 形式化工程与准入流程；尚未固定工具链或建立证明目录 |
| cas/0.5/V01 | PLANNED | NOT RUN | 请求预算与接口一致性，对应 cas/0.5/F00 |
| cas/0.5/V02 | PLANNED | NOT RUN | 系数域与同态，对应 cas/0.5/F01 |
| cas/0.5/V03 | PLANNED | NOT RUN | 函数注册表，对应 cas/0.5/F02 |
| cas/0.5/V04 | PLANNED | NOT RUN | 数值求值框架的误差界，对应 cas/0.5/F03 |
| cas/0.5/V05 | PLANNED | NOT RUN | 重写引擎的可靠性与终止，对应 cas/0.5/F04 |
| cas/0.5/V06 | PLANNED | NOT RUN | 集合值与受控迭代，对应 cas/0.5/F05 |
| cas/0.5/V07 | PLANNED | NOT RUN | 机器浮点路径，对应 cas/0.5/F06 |
| cas/0.5/V08 | PLANNED | NOT RUN | 稳定值编码，对应 cas/0.5/F07 |
| cas/0.5/V09 | PLANNED | NOT RUN | 渐近快速算术，对应 cas/0.5/F08 |
| cas/0.5/V10 | PLANNED | NOT RUN | 地基证明组合与可信边界审计，对应 cas/0.5/F09 |

## 下一步

0. 先完成 cas/0.5/F10/T00、cas/0.5/F11/T00 与 cas/0.5/F11/T01：两项约定在 casxi-cas 落地并建立 `xtask` 骨架，地基组件的工作以它们为前提。
1. 从 cas/0.5/V00/T00 开始：确认 System 当前固定的 Lean 4、Mathlib、Charon 与 Aeneas 版本能否直接用于 casxi-cas，并记录差异。
2. cas/0.5/V00/T01 先对 `context.rs` 和现有的有理数、数域与机器字素域单变量实现做提取试验，尽早暴露泛型、trait 与外部 crate 的提取限制。
3. 各组件的规格任务（cas/0.5/V01/T00 至 cas/0.5/V09/T00）先于对应功能任务的实现开始。
