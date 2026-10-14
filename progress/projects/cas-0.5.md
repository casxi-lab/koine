# CAS 0.5 阶段：当前状态

更新时间：2026-10-14（America/Los_Angeles）。范围与依赖见 [0.5 阶段计划](../../plans/cas-0.5.md)，技术契约见 [CAS 形式化验证契约](../../docs/architecture/cas-formal-verification.md)，CAS 总览见 [CAS 当前状态](cas.md)。规划经过见 [地基规划记录](../history/cas/2026-10-13-v05-foundation-planning.md)、[按阶段重新编号记录](../history/cas/2026-10-13-stage-milestones.md) 与 [文档与测试约定记录](../history/cas/2026-10-14-documentation-and-testing-conventions.md)；执行记录见 [约定落地与试点](../history/cas/2026-10-14-conventions-pilot.md) 、[algebra 测试迁移](../history/cas/2026-10-14-algebra-test-crate.md)、[源码按大类分组](../history/cas/2026-10-14-source-layout.md) 与 [公开接口清理](../history/cas/2026-10-14-public-api-cleanup.md)。

0.5 阶段已开始执行文档与测试约定（cas/0.5/F10、cas/0.5/F11）：两项约定、`xtask` 骨架、两个功能的试点、与 `validate.py` 的对照以及旧文档的迁移映射已在 casxi-cas 完成并通过检查，经 [PR #11](https://github.com/erthoaers/casxi-cas/pull/11) 合并到 `main`（`45c34a4`）；algebra 大类的测试迁移经 [PR #12](https://github.com/erthoaers/casxi-cas/pull/12) 合并（`2e43e6c`）；源码按大类分组经 [PR #13](https://github.com/erthoaers/casxi-cas/pull/13) 合并（`4fdd242`）。公开接口清理（cas/0.5/F00）的约定、可扩展类型与关键字解析已在 casxi-cas 的 `refactor/public-api` 分支本地提交并通过检查，尚未推送与合并。其余里程碑仍为 PLANNED / NOT RUN，尚未建立证明工程或提取任何代码。状态值与含义遵循 [跟踪约定](../../docs/governance/tracking.md)；任务在开始执行后才增加状态行。

## 功能里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| cas/0.5/F00 | IN PROGRESS | NOT RUN | 公开接口的可扩展化与一致性清理；T00、T02、T04 已本地提交，T01、T03 等待 cas/0.5/V01/T00 的规格 |
| cas/0.5/F01 | PLANNED | NOT RUN | 0.5.0 地基：系数域抽象 |
| cas/0.5/F02 | PLANNED | NOT RUN | 0.5.0 地基：函数注册表 |
| cas/0.5/F03 | PLANNED | NOT RUN | 0.5.0 地基：特殊函数数值内核 |
| cas/0.5/F04 | PLANNED | NOT RUN | 0.5.0 地基：重写引擎 |
| cas/0.5/F05 | PLANNED | NOT RUN | 0.5.0 地基：集合值与受控迭代 |
| cas/0.5/F06 | PLANNED | NOT RUN | 0.5.0 地基：机器浮点路径 |
| cas/0.5/F07 | PLANNED | NOT RUN | 0.5.0 地基：稳定值编码 |
| cas/0.5/F08 | PLANNED | NOT RUN | 0.5.0 地基：渐近快速算术 |
| cas/0.5/F09 | PLANNED | NOT RUN | 0.5.0 地基：地基综合验收与移交 |
| cas/0.5/F10 | IN PROGRESS | NOT RUN | 功能文档约定与迁移；T00–T03 与 T06 已完成，见下方任务表 |
| cas/0.5/F11 | IN PROGRESS | NOT RUN | 测试体系统一；T00–T02 已完成，见下方任务表 |

## 已执行任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| cas/0.5/F00/T00 | IN PROGRESS | PASS | `docs/conventions/public-api.md` 与 `docs/api-changes.md`：参数名、错误与结果状态、可扩展枚举（七个闭合枚举除外）与记录类型、`Limits` 构造、`parse` 与关键字 `FromStr`、内部存储成本、现存偏差与 CLI/REPL 不变范围；提交 `2c79d47`，待推送与审阅合并 |
| cas/0.5/F00/T02 | IN PROGRESS | PASS | 99 个枚举与 13 个记录类型标注可扩展，4 个请求记录新增构造函数，仓库内其他 crate 改用构造函数与通配分支；提交 `64c0242`，干净工作树 `cargo xtask check` 通过，测试数不变 |
| cas/0.5/F00/T04 | IN PROGRESS | PASS | `Rounding`、`Property`、`Relation` 改为 `FromStr`；105 个 `storage_cost` 统一为 crate 内部签名，环境逐值成本改名 `environment_cost`；提交 `e5c877f`，干净工作树 `cargo xtask check` 通过（497 项） |
| cas/0.5/F10/T00 | COMPLETE | PASS | `docs/conventions/documentation.md`：九个大类、功能 ID、元数据字段（不含里程碑）、九个固定章节、`//! Feature:` 反向标注 |
| cas/0.5/F10/T01 | COMPLETE | PASS | `cargo xtask docs check`、`index`、`find`；人为制造的未知公开项与命令、章节错序、用例无测试、失效链接均被拒绝 |
| cas/0.5/F10/T02 | COMPLETE | PASS | 试点 `cas.core.context` 与 `cas.algebra.factorization`：两份功能文档、5 个源码文件标注、`tests/core` 与 `tests/algebra` 各 11 项测试 |
| cas/0.5/F10/T03 | COMPLETE | PASS | `docs/conventions/feature-migration.md`：53 份旧文档逐份给出去处，拟定 48 个功能 ID 及主要模块，13 份性能、发布与参考文档随工具归档；缺口与重复列明；所引源码路径均存在 |
| cas/0.5/F10/T06 | COMPLETE | PASS | 整模块移入 `algebra/`、`equations/`、`linear_algebra/`，`functions` 并入 `symbolic`，`model` 与 `certified_roots` 并入 `nonlinear`，core 与 interface 留在顶层；公开接口 280 项前后一致；86 个文件均识别为改名；`cargo xtask check` 与 `validate.py --functional-only` 通过；本仓库 102 处源码路径同步 |
| cas/0.5/F11/T00 | COMPLETE | PASS | `docs/conventions/testing.md`：目录结构、六个测试类别、独立答案来源、确定性规则；开发依赖暂为空 |
| cas/0.5/F11/T01 | COMPLETE | PASS | 在 `a0b300b` 的干净工作树上 `cargo xtask check`（八步）与 `validate.py --functional-only` 均通过；Rust 测试数逐项对应，Python 独有的步骤分别归入 F11/T03、T04、T06 |
| cas/0.5/F11/T02 | COMPLETE | PASS | algebra 大类 9 个测试文件（60 项）并入 `tests/algebra`，每个功能一个模块、模块内按类别分组；共享辅助代码 `tests/support/mod.rs`；测试函数体逐项比对不变；debug 与 release 均 494 项通过；构建时间对比见记录 |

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

0. 按迁移映射开始 cas/0.5/F10/T04 的批量迁移，并继续 cas/0.5/F11/T03 的命令行与终端用例。
1. 从 cas/0.5/V00/T00 开始：确认 System 当前固定的 Lean 4、Mathlib、Charon 与 Aeneas 版本能否直接用于 casxi-cas，并记录差异。
2. cas/0.5/V00/T01 先对 `context.rs` 和现有的有理数、数域与机器字素域单变量实现做提取试验，尽早暴露泛型、trait 与外部 crate 的提取限制。
3. 各组件的规格任务（cas/0.5/V01/T00 至 cas/0.5/V09/T00）先于对应功能任务的实现开始。
