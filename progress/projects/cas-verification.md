# CAS 形式化验证主线：当前状态

更新时间：2026-10-13（America/Los_Angeles）。范围与依赖见 [形式化验证计划](../../plans/cas-verification.md)，技术契约见 [CAS 形式化验证契约](../../docs/architecture/cas-formal-verification.md)，CAS 总览见 [CAS 当前状态](cas.md)。

主线于 2026-10-13 按用户决定建立，首批里程碑服务 0.5.0 的横切地基，见 [规划记录](../history/cas/2026-10-13-v05-foundation-planning.md)。目前只完成规划，没有任何证明工程、提取或证明在 casxi-cas 中执行。状态值与含义遵循 [跟踪约定](../../docs/governance/tracking.md)；任务在开始执行后才增加状态行。

## 里程碑状态

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| cas/V00 | PLANNED | NOT RUN | 形式化工程与准入流程；尚未固定工具链或建立证明目录 |
| cas/V01 | PLANNED | NOT RUN | 请求预算与接口一致性，对应 cas/F41 |
| cas/V02 | PLANNED | NOT RUN | 系数域与同态，对应 cas/F42 |
| cas/V03 | PLANNED | NOT RUN | 函数注册表，对应 cas/F43 |
| cas/V04 | PLANNED | NOT RUN | 数值求值框架的误差界，对应 cas/F44 |
| cas/V05 | PLANNED | NOT RUN | 重写引擎的可靠性与终止，对应 cas/F45 |
| cas/V06 | PLANNED | NOT RUN | 集合值与受控迭代，对应 cas/F46 |
| cas/V07 | PLANNED | NOT RUN | 机器浮点路径，对应 cas/F47 |
| cas/V08 | PLANNED | NOT RUN | 稳定值编码，对应 cas/F48 |
| cas/V09 | PLANNED | NOT RUN | 渐近快速算术，对应 cas/F49 |
| cas/V10 | PLANNED | NOT RUN | 地基证明组合与可信边界审计，对应 cas/F50 |

## 下一步

1. 从 cas/V00/T00 开始：确认 System 当前固定的 Lean 4、Mathlib、Charon 与 Aeneas 版本能否直接用于 casxi-cas，并记录差异。
2. cas/V00/T01 先对 `context.rs` 和现有的有理数、数域与机器字素域单变量实现做提取试验，尽早暴露泛型、trait 与外部 crate 的提取限制。
3. 各组件的规格任务（cas/V01/T00 至 cas/V09/T00）先于对应功能任务的实现开始。
