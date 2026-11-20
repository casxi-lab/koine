---
kind: adr
date: 2026-10-19
status: accepted
projects: [cas, kalyx]
relations:
  - {type: supplements, adr: ADR-0011}
---

# ADR-0012：CAS 组件文档以 casxi-cas 的领域目录为唯一来源

- 日期：2026-10-19（America/Los_Angeles）。
- 状态：已采纳；分两批落地，实际迁移与校验结果以历史记录和 [0.5 阶段状态](../../archive/progress/archive/cas-0.5.md) 为准。
- 依据：用户于 2026-10-19 决定重新安排 CAS 的文档：每个组件的需求、规格、证明路径与契约放在 casxi-cas 中按研究域划分的目录，本仓库的 CAS 提案收缩为记录，研究文档保留为背景；随后回答了设计中的三个问题：保留组件内的需求编号，为没有约定页的三个组件写完整契约，把契约中的规格对应移入规格页。
- 关系：[ADR-0010](0010-cas-foundations-and-formal-verification.md) 规定的“提案、独立规格、实现、证明”次序不变，本决策只改变各阶段产物的位置；[ADR-0011](0011-cas-documentation-and-testing-conventions.md) 规定的功能文档（`docs/features/`）不变，本决策在其旁增加 `docs/domains/`。规则见 [CAS 证明驱动开发规范](../../archive/docs/governance/cas-proof-development.md) 与 [CAS 功能文档与测试约定](../../archive/docs/governance/cas-documentation-and-testing.md)。

## 背景

- ADR-0010 规定新组件按提案、独立规格、实现、证明的次序开发。按当时的规范，需求、规格设计与证明方案都写在本仓库的中文提案中。
- ADR-0011 定下 casxi-cas 的文档布局：每个功能一份英文功能文档，跨功能的规则写在 `docs/conventions/`。地基组件的契约（例如重写引擎、集合值与机器浮点路径）因此写在 casxi-cas，而它们的需求与规格设计仍在本仓库的提案中。
- 提案于是重复了 casxi-cas 的契约与 Lean 规格模块，两边分别修改后出现漂移。例如 casxi-cas 合并机器浮点契约之后，[CAS 形式化验证契约](../../archive/docs/architecture/cas-formal-verification.md) 的地基组件表仍写着没有硬件融合乘加的目标会退回平台实现，而契约规定这样的构建在编译期没有该路径；集合值一行引用的 `Value` 变体数也已过时。每次审查都要在两种语言、两个仓库之间对照同一份内容。
- casxi-cas 也没有对各目标域完整功能集的描述；这些内容只在本仓库的中文研究文档中，casxi-cas 的文档与代码无法引用。

## 决策

1. **领域目录**：casxi-cas 的 `docs/domains/<域>/` 为 CAS 目标范围的每个研究域建一个目录，目录名是研究文件名去掉字母前缀；函数库与特殊函数一域因公式渲染上限分为 `functions/` 与 `special-functions/`，共 19 个目录。每个域有 `README.md`，由本仓库 `docs/research/cas-target/` 中对应的研究文件（例如 `b-simplification.md`）整理而来，作为该域完整功能集的描述，不使用“现状”一类措辞。
2. **组件目录**：每个组件一个子目录，含 `requirements.md`（需求）、`specification.md`（规格设计与 Lean 对应）、`proof.md`（证明路径：目标、义务与可信边界）与 `contract.md`（现行约定页）。`docs/features/` 不变。这些文档遵循 casxi-cas 的规则：英文，不出现规划编号。
3. **地基组件的位置**：九个地基组件都放在 `docs/domains/cross-cutting/<组件>/`，目录名取 casxi-cas 中契约的名称；各用户域的 `README.md` 从它所服务的子功能链接到这些组件。
4. **唯一来源**：casxi-cas 是组件需求、规格与证明路径的唯一来源。本仓库的 CAS 提案收缩为记录，只保存提案 ID、版本、版本差异、审查结论与任务映射，规划编号只出现在这里，并链接 casxi-cas 的组件目录。研究文档留在本仓库作背景，不是需求来源。两个仓库的治理规则相应修改。
5. **需求编号**：`RW-R01`、`COL-R03` 一类需求编号保留在 casxi-cas 中，作为组件内的标签，不是规划编号，不重排、不复用。
6. **新写的契约**：请求预算、稳定值编码与渐近快速算术没有现行约定页，第一批为它们写出完整的 `contract.md`，并各做一次独立的语义审查。请求上下文参数、错误与结果状态，以及存储成本，仍留在全仓约定 `public-api.md` 中。
7. **规格对应**：每份契约的“Specification correspondence”一节移入该组件的 `specification.md`；契约只保留约束代码与测试的规则，并链接规格页。
8. **两批迁移**：迁移在 cas/0.5/F04–F06 的契约合并之后进行。第一批是 19 个域的功能索引，以及请求预算、重写引擎、集合值与受控迭代、机器浮点路径、稳定值编码、渐近快速算术六个组件；第二批是系数域、函数注册表与数值求值框架，在当时修改这三个组件规格的分支合并之后进行。

## 后果

- **提案记录**：记录使用 [CAS 提案记录模板](../../archive/templates/cas-proposal-record.md)，保留原路径与原标题，所以历史记录中的链接继续有效；历史记录本身不修改。记录用“需求索引”与“证明目标映射”把需求 ID、目标与义务对应到任务，用“版本”表把每个规格版本绑定到 casxi-cas 的合并提交，用“迁移说明”固定最后保存全文的 casxi-build 提交。需求正文、契约对应、独立规格与设计、可证明设计、依赖与证明方案、验收与修复规则从记录中删除；版本差异、审查、决定与待处理事项原样保留。
- **规格版本**：迁移本身不是规格版本。下一个规格版本先在 casxi-cas 的分支上修改组件目录、Lean 模块与目标登记，对确定的提交做独立审查，再在记录中递增版本并写出差异；casxi-cas 的文档只写当前状态，版本号只出现在记录中。
- **治理与入口**：[CAS 证明驱动开发规范](../../archive/docs/governance/cas-proof-development.md)、[CAS 形式化验证契约](../../archive/docs/architecture/cas-formal-verification.md)、[CAS 功能文档与测试约定](../../archive/docs/governance/cas-documentation-and-testing.md)、[工作约定](../../AGENTS.md)、[开发约定](../../CONTRIBUTING.md) 与 [README](../../README.md) 改为指向 casxi-cas 的组件目录；casxi-cas 的约定同时增加领域文档的规则。
- **检查**：casxi-cas 的 `cargo xtask docs check` 检查 `docs/domains/` 的目录结构、组件元数据、需求编号与功能文档的覆盖，并在全部受检 Markdown 中检查规划编号；规划编号的检查还覆盖 `src/`、`tests/` 与 `benches/` 中 Rust 源码的注释、`verification/` 中 Lean 文件的注释与 `verification/targets.json` 的 `description` 字段，这些注释与字段中写出的 `docs/` 下 Markdown 路径必须存在；`verification/targets.json` 登记的每个规格模块与每个目标都恰由一个组件的元数据列出（规格模块列在 `specification.md`，目标列在 `proof.md`）。本仓库的 `scripts/check_cas_records.py` 检查记录的头部、编号、版本表与已删除的章节，并要求直接位于 `docs/proposals/` 的每份 `cas-*.md` 都是记录。两边都不检查对方仓库中的文件是否存在。
- **不留重定向页**：迁出的 casxi-cas 契约路径不保留指向新位置的页面；本仓库更新自己的非历史引用，历史记录中的旧路径、提案记录原样保留的版本差异、审查与决定小节中的旧路径，以及提案记录中固定到提交或写明“当时”的旧路径，是当时提交的事实。
- **过渡**：第二批之前，CAS-FIELD-001、CAS-FUNC-001 与 CAS-NUM-001 仍是完整提案并保持权威，对应的三份契约仍在 casxi-cas 的 `docs/conventions/`。第二批迁移时删除各治理文件中的过渡说明。
- **代价**：大量中文需求与规格设计要译成英文，可能遗漏或改变含义；第一批因此对每个组件做双语的忠实性审查，对每个域做范围审查，对三份新契约做语义审查。记录的需求索引与 casxi-cas 的需求标题需要人工保持一致，跨仓检查不覆盖这一点。

## 替代方案

- **保留提案为权威**：casxi-cas 只放契约与 Lean 模块，需求与规格设计仍写在本仓库。不采纳：提案仍是第二个来源，已经出现的漂移会继续发生。
- **把组件放进用户域**：例如把重写引擎放在化简改写一域。不采纳：地基组件被多个域使用，放进其中一个域会使其他域依赖该域，依赖方向倒置。
- **在旧路径留重定向页**：不采纳：重定向页使过时的引用继续通过检查，掩盖了应当更新的位置。
- **去掉 casxi-cas 中的需求编号**：需求标题改用英文短语，编号与锚点的对照只保存在本仓库。不采纳：历史记录多处引用这些编号，编号也为记录提供稳定的锚点。
- **为三个组件先写简短的指向页**：完整契约留到以后。不采纳：`contract.md` 是约束代码与测试的现行约定，指向页不能承担这一职责。
- **规格对应留在契约中**：不改动已经审查的契约页。不采纳：每个组件会有两处 Lean 对应，与规格页的职责重叠。

## 复核条件

以下情况需要复核：记录与 casxi-cas 之间的需求编号或目标名称反复不一致，需要由 casxi-cas 的登记生成记录的索引；域页面在英文下超出公式渲染上限，需要改变按研究域划分的目录；第二批组件的规格修改使它们无法按同样方式迁移。复核结论写入新的 ADR 或治理规则，不追改本 ADR。

## 执行与证据

迁移的分工、次序与审查按批次记录在历史记录中，任务状态只读 [0.5 阶段状态](../../archive/progress/archive/cas-0.5.md)。本 ADR 不授予任何未执行项 PASS，也不授权推送、合并或修改其他工作的分支。
