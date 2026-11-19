# CAS-<主题>-<序号>：<标题>

> **只用于历史记录。** casxi-cas 于 2026-11-05 冻结（[ADR-0024](../../docs/decisions/0024-kalyx-refoundation.md)），本模板不再用于新提案，只说明 `docs/proposals/cas-*.md` 现有记录的格式。kalyx 不写 CAS 提案记录：组件的需求与契约写在 kalyx 各组件的 `contract.md`，决策任务交付附候选表的负责人 ADR（[kalyx 交付计划](../../plans/kalyx.md#任务行与执行)）。

- 提案 ID / 当前版本：`CAS-<主题>-<序号>` / N；修改语义时递增版本，并在“版本 N 的差异”中描述。迁移到 casxi-cas 不是新版本。
- casxi-cas 位置（唯一来源）：`docs/domains/<域>/<组件>/` 的 `requirements.md`、`specification.md`、`proof.md` 与 `contract.md`；Lean 规格 `Casxi.Spec.<模块>`；域索引 `docs/domains/<域>/README.md`。地基组件的域是 `cross-cutting`。
- 功能 / CAP：`cas.<area>.<feature>`（不单独对应 CAP 时写明）。
- 功能任务 / 证明任务：cas/<阶段>/F../T..；cas/<阶段>/V../T..，写完整 ID 并链接计划中的里程碑。任务状态只维护在对应阶段的状态页，例如 [0.5 阶段状态](../progress/archive/cas-0.5.md)。
- 提案工作状态：PLANNED / IN PROGRESS / COMPLETE 取一个值；括注已接受的版本、casxi-cas 合并提交与审查记录的链接，不写任务状态。
- 迁移说明：版本 1–N 的需求、规格设计与证明方案全文，见本文件在 casxi-build 提交 `<sha>` 的版本（`git show <sha>:docs/proposals/<文件>`）；自 casxi-cas 合并提交 `<merge>` 起，这些内容只在 casxi-cas 维护。直接按本模板新建的记录写“不适用：自版本 1 起只在 casxi-cas 维护”。
- 流程依据：[CAS 证明驱动开发规范](../docs/governance/cas-proof-development.md)；适用时另列 [CAS 形式化验证契约](../../docs/architecture/cas-formal-verification.md)、相关 ADR 与计划，以及留在本仓库的需求依据（研究文档、IF 接口需求）。

## 需求索引

需求在 casxi-cas 的 `requirements.md` 中定义，标题只含需求 ID（例如 `### RW-R01`，锚点 `#rw-r01`），编号不重排、不复用；本节只做索引，不复制需求正文。一个记录只用一个需求前缀，按编号排列；撤回的需求保留一行，需求 ID 列只写编号，在“功能任务”与“证明任务 / 目标”列写“撤回（版本 N）”。

| 需求 ID | casxi-cas 位置 | 功能任务 | 证明任务 / 目标 |
| --- | --- | --- | --- |
| `<PFX>-R01` | `docs/domains/<域>/<组件>/requirements.md#<pfx>-r01` | cas/<阶段>/F../T.. | cas/<阶段>/V../T.. / `<目标>` |

## 证明目标映射

名称是 casxi-cas `verification/targets.json` 中的目标、义务与变异；尚未登记的名称与 `proof.md` 中的计划名称一致，登记时不改名。陈述与前提只写在 `proof.md`。状态写已登记（注明是否在 required 门中）、计划、未闭合依赖、只有测试或不能登记之一。

| 目标或义务（casxi-cas 名称） | 状态 | 承担任务 | 备注 |
| --- | --- | --- | --- |
| 目标 `<目标>` | 计划 | cas/<阶段>/V../T.. | 覆盖的需求 ID |

## 版本

每个版本一行，从 1 连续编到当前版本。提交写 7–40 位十六进制；casxi-cas 合并之前写 `__PR__` 与 `__MERGE__`，合并后补上。迁移到 casxi-cas 写在当时版本的行内，不另起一行；迁移的记录可以在表后保留原提案头部的版本摘要。

| 版本 | 日期 | casxi-cas PR / 合并提交 | 审查结论 | 历史记录 |
| --- | --- | --- | --- | --- |
| 1 | 待填写 | PR `__PR__` / `__MERGE__` | 待填写 | 待填写 |

下一个规格版本按以下次序记录：

1. 在 casxi-cas 的分支上修改组件目录、Lean 规格模块与 `verification/targets.json`；casxi-cas 的文档只写当前状态，不带版本号。
2. 对该分支的一个确定提交做独立规格审查，适用时另做范围审查；发现与处理写入 `progress/history/cas/` 下的历史记录。
3. 在本记录中递增版本，追加“版本 N 的差异”及其审查与决定小节；义务移动时更新需求索引与证明目标映射，任务变化时先修改计划，再更新状态页。
4. casxi-cas 合并后，在“版本”表中补上 PR 编号与合并提交。

## 版本 N 的差异

版本 1 没有本节。下表逐项列出相对上一版本的全部变化。类别：语义（定义或陈述改变含义）、范围（删除义务、缩小输入域、新增前提、减弱结论或扩大可信边界，须独立复核）、新增（只增加定义、定理或义务）、文档（只改文字）。每个版本使用自己的标题，例如“版本 3 的差异”“版本 3 的审查”，以免标题重复；旧版本的小节原样保留，新版本的小节追加在后。

| 项 | 版本 N-1 | 版本 N | 理由 | 类别（语义 / 范围 / 新增 / 文档） |
| --- | --- | --- | --- | --- |

### 版本 N 的审查

每轮写日期、审查对象（casxi-cas 的确定提交，含组件目录与 Lean 模块）、结论、发现数与处理；细节链接历史记录，本节只写结论。

### 版本 N 的决定

决定的技术理由写在 casxi-cas `specification.md` 的设计决定中；本表只记录决定的来历。

| 决定 | 依据（用户决定 / 审查裁定） | casxi-cas 位置 |
| --- | --- | --- |

## 待处理事项

未决问题、留给后续任务的义务与跨组件集成项，各写承担任务；没有时写“无”。

## 实施结果引用

本提案不是预先填写的 PASS。规格、实现、证明与门控的实际结果只在阶段状态页及其执行记录中维护。

记录不再包含需求正文、契约对应、独立规格与设计、可证明设计、依赖与证明方案、验收与修复规则，这些内容在 casxi-cas 组件目录中。casxi-cas 的路径写成代码格式，因为本仓库的检查不核对跨仓路径；指向 casxi-cas 的外部链接只用 PR 或固定到提交的永久链接。本模板的链接相对 `templates/`，复制为 `docs/proposals/cas-<主题>.md` 后改为相对该目录。流程见 [CAS 证明驱动开发规范](../docs/governance/cas-proof-development.md)，已迁移的记录可参照 [CAS-CTX-001](../docs/proposals/cas-context-budget.md)。
