# 以证明约束 CAS 开发

本规范适用于 casxi-cas 自 0.5.0 起的新增行为及对既有行为的修改。它沿用 [System 的证明驱动开发规范](proof-development.md) 的阶段、审查与修复原则，并按 CAS 的特点作出调整。决策理由见 [ADR-0010](../decisions/0010-cas-foundations-and-formal-verification.md)，技术范围与可信边界见 [CAS 形式化验证契约](../architecture/cas-formal-verification.md)，工程化任务由 [0.5 阶段计划](../../plans/cas-0.5.md) 的 cas/0.5/V00 管理。本规范是开发要求，不代表证明工程、required 门或 CI 已经部署；实际状态只读 [0.5 阶段状态](../../progress/projects/cas-0.5.md)。地基组件的需求、规格设计、证明路径与契约以 casxi-cas 的 `docs/domains/` 为唯一来源（每个组件一个目录，含 `requirements.md`、`specification.md`、`proof.md` 与 `contract.md`）；本仓库的 CAS 提案是记录，研究文档是背景，理由见 [ADR-0012](../decisions/0012-cas-domain-documents.md)。

## 沿用的部分

- **阶段与退出条件**：提案、独立规格、可证明设计、实现与证明、组合、审查与门控、联合验收七个阶段及其退出条件，与 [System 规范](proof-development.md#功能提案和设计) 相同。CAS 的“提案”阶段产出 casxi-cas 组件目录的 `requirements.md` 与本仓库的提案记录；“独立规格”与“可证明设计”阶段产出 `specification.md`、`proof.md` 与 Lean 规格模块。
- **规格审查与实现审查分开**：审查者核对正例、拒绝行为和反例，不能只读定理名称。新增前提、缩小输入域、减弱结论、删除义务或扩大可信边界，都必须展示语义差异和理由并独立复核。审查对象是 casxi-cas 的一个确定提交（组件目录与 Lean 模块）；审查细节写入历史记录，提案记录只写结论。
- **证明驱动修复**：证明失败先分类，按 [System 规范](proof-development.md#证明驱动修复) 的次序处理：实现违反既定需求时修复生产代码并保留回归，工具问题修工具，规格错误显式修正规格。
- **收据与失效**：已登记目标的生产实现、规格、工具、脚本或依赖变化后，必须取得绑定当前输入的新收据；旧收据不能复用。

## CAS 的调整

### 提案与编号

- 提案记录保存在 `docs/proposals/`，使用 [CAS 提案记录模板](../../templates/cas-proposal-record.md)，编号前缀为 `CAS-`，后接主题与序号，例如 `CAS-CTX-001`。需求、规格设计、证明路径与契约写在 casxi-cas 的 `docs/domains/<域>/<组件>/`；需求使用组件内的独立 R 编号（如 `RW-R01`），在 `requirements.md` 中定义，记录只做索引。规格版本号只出现在记录中，每个版本绑定 casxi-cas 的合并提交；版本差异按语义、范围、新增、文档分类。
- 提案关联对应阶段的功能任务（`cas/<阶段>/F..`）与证明任务（`cas/<阶段>/V..`），不把需求编号变成新的里程碑。首个提案为 [CAS-CTX-001：请求预算的证明准入](../proposals/cas-context-budget.md)；各地基组件的提案记录为 [CAS-FIELD-001](../proposals/cas-coefficient-fields.md)（系数域、单项式序与同态）、[CAS-FUNC-001](../proposals/cas-function-registry.md)（函数注册表）、[CAS-NUM-001](../proposals/cas-numerical-evaluation.md)（数值求值框架）、[CAS-REWRITE-001](../proposals/cas-rewrite-engine.md)（重写引擎）、[CAS-COLL-001](../proposals/cas-collections.md)（集合值与受控迭代）、[CAS-FLOAT-001](../proposals/cas-binary64.md)（机器浮点路径）、[CAS-ENC-001](../proposals/cas-stable-encoding.md)（稳定值编码）与 [CAS-FAST-001](../proposals/cas-fast-arithmetic.md)（渐近快速算术）。
- 过渡：CAS-FIELD-001、CAS-FUNC-001 与 CAS-NUM-001 在 casxi-cas 对应组件目录合并之前仍是完整提案并保持权威，合并后按记录模板收缩。迁移本身不是规格版本。
- 每个地基组件在实现之前完成对应 V 里程碑的规格任务；阶段计划的任务依赖已经体现这一次序。

### 证明对象与语义

- CAS 是普通用户态库，没有特权路径与机器层义务；唯一跨线程共享的量是取消标志，按外部输入建模。特权、并发协议与机器语义不在 CAS 的证明范围内。
- 数学语义以 Mathlib 的定义为准。规格把实现的结果与 Mathlib 中的对象（有理数、多项式、实数与复数函数、区间包含等）联系起来，不另立一套非标准的数学定义。
- 外部 crate 与标准库的行为以登记的 Lean 模型表示：`num-bigint` 与 `num-rational` 的正确性、标准库集合与时钟、原子类型、浮点硬件。每个模型都是可信边界中的一项，必须写明提供者、影响的定理和检测方式，并与实际行为做差分测试。

### 功能验收与形式化验收

- 两者分别记录。功能验收沿用 [CAS 交付计划](../../plans/cas.md#功能验收的共同要求) 的共同要求；形式化验收要求对应 V 任务的规格、精化证明、组合与准入登记全部完成。
- 只有两者都完成的组件，发布声明才可以称为"已验证"。证明因工具限制或工作量没有闭合时，组件仍可按功能门验收，但发布声明必须把它列为未验证，并写明未闭合的义务。
- 不设临时豁免把未验证改写为已验证；工具缺口不能通过改列可信项来关闭。

### 遗留代码

- cas/F00–F40 的既有实现在 cas/0.5/V00/T05 中列入遗留清单。它们的历史功能验收保持原范围，不追认证明。
- 新的证明只能依赖已证明的对象或已登记的可信边界，不能把遗留代码当作可信依赖。
- 地基工作中不改变行为的重构（例如从现有实现提取接口）以差分测试证明行为不变；重构后的新代码按本规范纳入证明，未纳入的旧路径留在遗留清单中。

### 准入

- required 门与功能准入检查在 casxi-cas 中运行，由 cas/0.5/V00/T03 建立。本地门、干净 bootstrap 与 CI 分别记录；尚未配置 CI 不单独阻止合并，也不免除本地证明与审查。
- 对文档、注释等不影响语义的变化，可以给出明确的无影响判定；不能泛化为跳过所有触及文件的证明。

## 记录的归属

组件的需求、规格设计、证明路径与契约，以及 Lean 规格、证明、提取配置、runner、目标登记与收据保存在 casxi-cas；提案记录（ID、版本、版本差异、审查结论、决定归属与任务映射）、计划、决策、当前状态与证据引用保存在本仓库。研究文档是背景，不是需求来源。原始日志与生成的 Lean 定义放在 casxi-cas 的产物目录，不手工修改，也不作为跨仓的隐式依赖。
