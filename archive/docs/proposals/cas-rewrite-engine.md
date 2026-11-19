# CAS-REWRITE-001：重写引擎的规格

- 提案 ID / 当前版本：`CAS-REWRITE-001` / 3（已按固定组件提交独审登记，合并绑定见版本表）；修改语义时递增版本，并在“版本 N 的差异”中描述。迁移到 casxi-cas 不是新版本。
- casxi-cas 位置（唯一来源）：`docs/domains/cross-cutting/rewriting/` 的 `requirements.md`、`specification.md`、`proof.md` 与 `contract.md`；Lean 规格 `Casxi.Spec.Rewriting`；域索引 `docs/domains/cross-cutting/README.md`。
- 功能 / CAP：`cas.symbolic.expressions` 与 `cas.symbolic.functions`（不单独对应 CAP）。
- 功能任务 / 证明任务：cas/0.5/F04/T00–T08；cas/0.5/V05/T00–T03（[0.5 阶段计划](../../plans/archive/cas-0.5.md#cas05f04-重写引擎) 的 cas/0.5/F04 与 [cas/0.5/V05](../../plans/archive/cas-0.5.md#cas05v05-重写引擎的可靠性与终止)）。任务状态只维护在 [0.5 阶段状态](../../progress/archive/cas-0.5.md)。
- 提案工作状态：IN PROGRESS。版本 3 的 Fixpoint 语义与范围已通过非作者审查。固定提交与合并条件见[版本 3 的差异](#版本-3-的差异)。版本 2 已接受，规格与契约经 casxi-cas [PR #52](https://github.com/erthoaers/casxi-cas/pull/52) 合并（`17b4b19`），审查与门见 [执行记录](../../progress/history/cas/2026-10-19-rewriting-collections-binary64-contracts.md#审查与验证)；模式语言、匹配器、规则对象、规则集与策略、代价选优的实现属于 cas/0.5/F04，提取、精化与内置规则的逐条证明属于 cas/0.5/V05/T01–T03。语法匹配器（cas/0.5/F04/T01）与目标 `rewrite-matcher`（cas/0.5/V05/T01 的第一个目标）经 casxi-cas [PR #57](https://github.com/erthoaers/casxi-cas/pull/57) 合并（`35b91a5`），不改变规格版本；其间的负责人决定见 [实现阶段的负责人决定](#实现阶段的负责人决定)，审查与门见 [执行记录](../../progress/history/cas/2026-10-25-f04-f06-t01.md#重写引擎)。匹配器随 cas/0.5/F02/T03 的适配经 casxi-cas [PR #60](https://github.com/erthoaers/casxi-cas/pull/60) 合并（`bac5410`），不改变规格版本。因提案的负责会话（F04–F06）联系不上，本记录中随 PR #60 过时的事实（目标 `rewrite-matcher`、`matcher-steps` 与已登记变异三行，[版本](#版本) 一节的说明，S10 的差异一行与 S9、S10 的设计决定一行）由 F01–F03 的会话按负责人 2026-10-26 把第六批其余未决事项交由该会话处理的授权于 2026-10-27 代为更正；S10 已由负责人 2026-10-27 决定解除，见 [版本 2 的差异](#版本-2-的差异) 的 S10 一行；授权、联系与依据见 [第七批记录](../../progress/history/cas/2026-10-27-wave-seven.md#代为更正重写组件的状态行与提案记录)。
- 迁移说明：版本 1–2 的需求、规格设计与证明方案全文，见本文件在 casxi-build 提交 `566c568` 的版本（`git show 566c568:docs/proposals/cas-rewrite-engine.md`；版本 1 的原文见 `e92160b`，版本 1 的最后全文（含 CAS-FUNC-001 版本 2 增加的“注册表的项”，即版本 1 部分的再审所审的 80 个定理）在提交 `3de36e5`）；自 casxi-cas 合并提交 `f2450a6` 起，这些内容只在 casxi-cas 维护。
- 流程依据：[CAS 证明驱动开发规范](../governance/cas-proof-development.md) 与 [CAS 形式化验证契约](../../../docs/architecture/cas-formal-verification.md)；决策见 [ADR-0010](../../../docs/decisions/0010-cas-foundations-and-formal-verification.md)。

## 需求索引

需求在 casxi-cas 的 `docs/domains/cross-cutting/rewriting/requirements.md` 中定义，编号不重排、不复用；本节只做索引。各需求的契约由 cas/0.5/F04/T00 写出，Lean 陈述由 cas/0.5/V05/T00 写出；下表列出实现与证明的承担任务，各目标的义务见 [证明目标映射](#证明目标映射)。功能验收为 cas/0.5/F04/T07。

| 需求 ID | casxi-cas 位置 | 功能任务 | 证明任务 / 目标 |
| --- | --- | --- | --- |
| RW-R01 | `docs/domains/cross-cutting/rewriting/requirements.md#rw-r01` | 项、定义域与假设是现有代码；匹配不进入不透明节点属 cas/0.5/F04/T01–T02，遍不进入不透明节点属 cas/0.5/F04/T04 | cas/0.5/V05/T01–T02 / `rewrite-matcher`、`rewrite-strategy` |
| RW-R02 | `docs/domains/cross-cutting/rewriting/requirements.md#rw-r02` | cas/0.5/F04/T02 | cas/0.5/V05/T01–T02 / `rewrite-matcher` |
| RW-R03 | `docs/domains/cross-cutting/rewriting/requirements.md#rw-r03` | cas/0.5/F04/T01–T02 | cas/0.5/V05/T01–T02 / `rewrite-matcher` |
| RW-R04 | `docs/domains/cross-cutting/rewriting/requirements.md#rw-r04` | cas/0.5/F04/T01–T02、cas/0.5/F04/T04、cas/0.5/F04/T06 | cas/0.5/V05/T01–T02 / `rewrite-matcher`、`rewrite-strategy` |
| RW-R05 | `docs/domains/cross-cutting/rewriting/requirements.md#rw-r05` | cas/0.5/F04/T03、cas/0.5/F04/T05 | cas/0.5/V05/T01–T03 / `rewrite-step` |
| RW-R06 | `docs/domains/cross-cutting/rewriting/requirements.md#rw-r06` | cas/0.5/F04/T03 | cas/0.5/V05/T01–T02 / `rewrite-step`、`rewrite-strategy` |
| RW-R07 | `docs/domains/cross-cutting/rewriting/requirements.md#rw-r07` | cas/0.5/F04/T03 | cas/0.5/V05/T01–T02 / `rewrite-step`、`rewrite-strategy` |
| RW-R08 | `docs/domains/cross-cutting/rewriting/requirements.md#rw-r08` | cas/0.5/F04/T01（匹配器的计费）、cas/0.5/F04/T04、cas/0.5/F04/T07 | cas/0.5/V05/T01–T02 / `rewrite-matcher`、`rewrite-strategy` |
| RW-R09 | `docs/domains/cross-cutting/rewriting/requirements.md#rw-r09` | cas/0.5/F04/T06 | cas/0.5/V05/T01–T03 / `rewrite-strategy` |
| RW-R10 | `docs/domains/cross-cutting/rewriting/requirements.md#rw-r10` | cas/0.5/F04/T05 | cas/0.5/V05/T01–T03 / `rewrite-step` |
| RW-R11 | `docs/domains/cross-cutting/rewriting/requirements.md#rw-r11` | 现有构造器 `src/symbolic/functions/builder.rs` | cas/0.5/V05/T01–T02 / `rewrite-step`；构造器的规范化未证明时在 cas/0.5/V05/T03 登记为未闭合依赖 |

## 证明目标映射

规格 `Casxi.Spec.Rewriting` 由 cas/0.5/V05/T00 交付，登记在 casxi-cas `verification/targets.json` 的 `specifications` 中；它导入 `Casxi.Spec.Context`（CAS-CTX-001）、`Casxi.Spec.Fields`（CAS-FIELD-001）与 `Casxi.Spec.Functions`（CAS-FUNC-001），导入的定义改变时须重新构建并审计本规格。三个目标由 cas/0.5/V05/T01 随提取资格登记：`rewrite-matcher` 已以语法匹配器为范围登记，带两项结构义务；交换结合匹配随 cas/0.5/F04/T02 加入同一目标，`rewrite-step` 与 `rewrite-strategy` 在 cas/0.5/F04/T03、cas/0.5/F04/T04 与 cas/0.5/F04/T06 之后登记（计划行 cas/0.5/V05/T01 的依赖按用户决定 29 补全）。精化义务由 cas/0.5/V05/T02 证明，内置规则的逐条证明与准入由 cas/0.5/V05/T03 完成；形式化验收要求三个目标进入 required 门并取得收据，变异负例全部被拒绝，公理审计只含标准公理、登记的无约束声明与经审查的可信项。目标、义务与变异的陈述见 casxi-cas 的 `docs/domains/cross-cutting/rewriting/proof.md`。

| 目标或义务（casxi-cas 名称） | 状态 | 承担任务 | 备注 |
| --- | --- | --- | --- |
| 目标 `rewrite-matcher` | 已登记（在 required 门中） | cas/0.5/V05/T01–T02 | RW-R01–R04、RW-R08；cas/0.5/V05/T01 以语法匹配器为范围登记（casxi-cas `c0a1b25`、`f95b8a6`）：提取根为 `search` 及其消费者接口、`same` 与 `Pattern::new`，`proves` 是 `matcher.rs` 中除被切的 `same_opaque` 之外的 21 个函数，`pattern.rs` 的函数为 `unclosed`；切掉 `Context::charge`、`limit`、`limits` 与 `same_opaque`，以及不透明节点的载荷类型与形式代换的绑定类型 `FormalBindings`（`1e48722` 把绑定表移入这一 crate 私有类型，行为不变）；38 个无约束项（其中 `Arc` 及其 `clone`、`deref` 由结构模型定义）；安装 `Arc` 的单字段结构模型 `Casxi.Models.Arc`（`b85a0d5`），模型唯一的公理 `ptrEq_sound` 不出现在任何登记定理的公理审计中，作为可信边界的变化按 `proof.md#trusted-boundary` 所列条件经独立审查接受；交换结合匹配随 cas/0.5/F04/T02 加入。义务以两条为前提：每个序列通配在左端只出现一次（S12），`rootn` 的次数是字面量（S10）。S10 原以 cas/0.5/F02/T03 为解除条件；该任务已结案，规范化的调用节点以整数字面量参数保存 `rootn` 的次数（casxi-cas `c63199a`，[PR #60](https://github.com/erthoaers/casxi-cas/pull/60) 的合并提交为 `bac5410`），casxi-cas 的组件文档随之删去这一条件；S10 已由负责人 2026-10-27 决定解除，见 [版本 2 的差异](#版本-2-的差异) 的 S10 一行 |
| `opaque-subterms` | 计划 | cas/0.5/V05/T02 | RW-R01 |
| `matcher-correct` | 计划 | cas/0.5/V05/T02 | RW-R02、RW-R03 |
| `matcher-wildcard-kinds` | 计划 | cas/0.5/V05/T02 | RW-R02、RW-R03；零操作数与默认值通配不在范围内（S9） |
| `matcher-minimal` | 计划 | cas/0.5/V05/T02 | RW-R03 |
| `matcher-enumeration` | 计划 | cas/0.5/V05/T02 | RW-R04 |
| `matcher-failures` | 计划 | cas/0.5/V05/T02 | RW-R04；变更检查 A-2 与最终核查之后加入 |
| `matcher-steps` | 已登记（在 required 门中） | cas/0.5/V05/T01 | RW-R01、RW-R03；76 个定理，逐分支陈述生成代码中搜索、结构相等、子节点与目标栈的每一步；结构义务，不陈述规格中的读法，以模式节点、字面量与槽位按下标读取成功为前提。第六批随 cas/0.5/F02/T03 适配匹配器（casxi-cas `65813f0`，[PR #60](https://github.com/erthoaers/casxi-cas/pull/60) 的合并提交为 `bac5410`）：删去 `same_head_root`，新增 `match_goal_root`、`match_goal_root_degree`、`match_goal_root_head` 与 `match_goal_root_other`，改写七个定理；删去定理是范围变更，范围审查与对抗审查都接受，见 [第六批记录](../../progress/history/cas/2026-10-25-hypergeometric-spec-charge-laws-field-extraction-and-call-arguments.md#匹配器的适配与-rewrite-matcher-的范围变更) |
| `matcher-charges` | 已登记（在 required 门中） | cas/0.5/V05/T01 | RW-R04、RW-R08；4 个定理：搜索每轮先计费 1，结构相等每比较一对先计费 1，比较同类的两个不透明节点之前计费两者缓存的节点数之和，计费失败时以其错误结束；按用户决定 31 作为代码层义务陈述 |
| 目标 `rewrite-step` | 计划 | cas/0.5/V05/T01–T03 | RW-R05–R07、RW-R10、RW-R11；同样安装 `Arc` 的结构模型 |
| `guard-decisions` | 计划 | cas/0.5/V05/T02 | RW-R05；前提 `Tri.Sound` 由假设推理建立（cas/0.5/F02/T02、cas/0.5/V03），此前与函数注册表的事实（CAS-FUNC-001）一样是未闭合依赖 |
| `residual-equivalence` | 计划 | cas/0.5/V05/T02 | RW-R07、RW-R11；不是界的推论，直接证明（变更检查 A-1） |
| `step-refines` | 计划 | cas/0.5/V05/T02 | RW-R06、RW-R07、RW-R11；构造器的规范化随本组件证明，或在 cas/0.5/V05/T03 登记为未闭合依赖 |
| `step-bounded` | 计划 | cas/0.5/V05/T02 | RW-R07、RW-R11；构造器的规范化同上 |
| `rule-snapshots` | 计划 | cas/0.5/V05/T02–T03 | RW-R05、RW-R10；构造检查 5 与带快照内置规则的准入陈述 `Rule.SoundWithScope` |
| `builtin-rules-sound` | 计划 | cas/0.5/V05/T03 | RW-R10；逐条证明，未证明的规则不进入默认集；守卫（连同快照）与左端实例有定义从不同时成立的规则由 cas/0.5/F04/T05 的可靠性测试 1 拒绝 |
| 目标 `rewrite-strategy` | 计划 | cas/0.5/V05/T01–T03 | RW-R01、RW-R04、RW-R06–R09；同样安装 `Arc` 的结构模型；计费语义取 CAS-CTX-001 |
| `run-trace` | 计划 | cas/0.5/V05/T02 | RW-R08 |
| `steps-charged` | 计划 | cas/0.5/V05/T02 | RW-R08；`run_steps_bounded` 的前提 |
| `storage-checks` | 计划 | cas/0.5/V05/T02 | RW-R08；含最后一步之后的检查 `Trace.CheckedLast`（审查 F04-A5） |
| `strategy-traces` | 计划 | cas/0.5/V05/T02 | RW-R06–R08；`TopDown` 与 `BottomUp` 在输入的每个节点至多触发一次（审查 F04-A3） |
| `opaque-positions` | 计划 | cas/0.5/V05/T02 | RW-R01；策略访问的位置不在不透明节点之内，规则不在其下重写（组件审查后由 `opaque-subterms` 分出） |
| `builder-errors` | 计划 | cas/0.5/V05/T02 | RW-R08（审查 B-10） |
| `run-failures` | 计划 | cas/0.5/V05/T02 | RW-R08；版本 1 部分的再审加入（LA-1、B-V1-5） |
| `run-deterministic` | 计划 | cas/0.5/V05/T02 | RW-R04；计划 cas/0.5/F04/T06 的“相同输入与限额给出相同结果” |
| `cost-selection` | 计划 | cas/0.5/V05/T02–T03 | RW-R09；候选只来自已准入规则 |
| 变异 `wildcard-rebinds`、`general-power-takes-integer-exponent`、`opaque-compared-by-kind`、`root-degree-ignored`、`call-arguments-not-walked`、`search-without-charges`、`pair-without-charge`、`opaque-charge-one-side` | 已登记（在 required 门中） | cas/0.5/V05/T01 | 前五个属 `matcher-steps`，后三个属 `matcher-charges`（用户决定 31）；8 个都使所点名的定理失败，全部被拒绝；`call-arguments-not-walked` 由第六批的匹配器适配加入，`root-degree-ignored` 随之改为删去根模式对次数的比较，两者合起来覆盖原变异的两半 |
| `proof.md` Mutants 表的其余 15 个变异 | 计划 | cas/0.5/V05/T01–T03（随所属义务） | 每个变异须使所列义务的某条定理失败，随目标进入 required 门；其中 `run-fails-without-cause` 与 `charges-depend-on-budget` 由版本 1 部分的再审加入 |
| 变异 `false-condition-recorded`、`false-condition-errors`、`unguarded-sqrt-square-admitted` | 不能登记 | cas/0.5/V05/T01（`rewrite-step` 与 `rewrite-strategy` 登记时） | 按现有义务不使任何定理失败；按用户决定 31 在这两个目标登记时决定，见 [待处理事项](#待处理事项) |

## 版本

| 版本 | 日期 | casxi-cas PR / 合并提交 | 审查结论 | 历史记录 |
| --- | --- | --- | --- | --- |
| 1 | 2026-10-15 | [PR #31](https://github.com/erthoaers/casxi-cas/pull/31) / `b401d4b` | 独立审查（规格忠实性与 Lean 严谨性两个视角）后修订并接受；版本 1 部分于 2026-10-19 另经再审，附修改接受（见 [版本 1 部分的再审](#版本-1-部分的再审)） | [CAS 地基组件的规格](../../progress/history/cas/2026-10-14-component-specs.md) |
| 2 | 2026-10-19 | [PR #52](https://github.com/erthoaers/casxi-cas/pull/52) / `17b4b19`；版本 1 部分的再审与迁移：[PR #54](https://github.com/erthoaers/casxi-cas/pull/54) / `f2450a6` | 第一次审查 REJECT；变更检查与最终核查 ACCEPT WITH CHANGES，所要求的修改并入后接受（见 [版本 2 的审查](#版本-2-的审查)） | [重写引擎、集合值与机器浮点的契约及规格版本 2](../../progress/history/cas/2026-10-19-rewriting-collections-binary64-contracts.md)；版本 1 部分的再审与迁移：[功能域文档第一批](../../progress/history/cas/2026-10-22-domain-docs-batch-1.md) |
| 3 | 2026-10-31 | [PR #70](https://github.com/erthoaers/casxi-cas/pull/70) / `47f789d`（原组件独审提交 `7b59da3e`） | Fixpoint 语义与范围独审 ACCEPT，登记 158 项规格声明 | [固定提交审查](../../progress/history/cas/2026-10-27-f04-f06-next.md#重写规格版本-3-的固定提交审查)；[本批合并与收据](../../progress/history/cas/2026-11-02-rewrite-collections-six-tasks.md) |

版本 1 由 casxi-build `e92160b` 记录。其后 CAS-FUNC-001 版本 2（casxi-build `3de36e5`，casxi-cas [PR #50](https://github.com/erthoaers/casxi-cas/pull/50) / `a45d9bc`）在本规格中只增加了“注册表的项”一节（11 个定理），没有改变本提案的版本（[CAS-FUNC-001 版本 2](../../progress/history/cas/2026-10-18-function-registry-spec-v2.md)）。迁移到 casxi-cas 与版本 1 部分的再审都不改变定义与陈述，不是新版本。2026-10-22 的负责人决定 31、32、35 与 cas/0.5/V05/T01 的目标登记同样不改变定义与陈述，不是新版本，见 [实现阶段的负责人决定](#实现阶段的负责人决定)。cas/0.5/F02/T03 的提交 `c63199a`（casxi-cas [PR #60](https://github.com/erthoaers/casxi-cas/pull/60) / `bac5410`）改写了 `Casxi.Spec.Rewriting` 的三处文档注释（删去 S10 的解除条件与次数不计节点的说法），去掉注释后模块不变，定义与陈述不变，不是新版本。

## 版本 3 的差异

| 条款 | 版本 2 | 版本 3 |
| --- | --- | --- |
| Fixpoint 的调用界 | 要求迭代到子策略不再产生改写，同时以初始度量 $m$ 作为总调用上界 | 完成且产生改写的子调用都须使度量严格下降，最多 $m$ 次。再计入一次无改写停止探测或一次失败尝试，总数最多 $m+1$。一次子调用可以产生多次改写 |
| 停止与失败 | 成功停止与末次调用的收费没有区分到零度量和首次未匹配的边界 | 正常停止探测以正数收费开始。首次未改写返回 `NoMatch`，此前有有效改写则返回 `NormalForm`。上下文允许时，度量为零仍须尝试一次。发生改写而度量未下降时报 `InvalidBinding`。预算、取消及错误保留已收取的工作量，失败时保持调用者输入并丢弃临时结果和轨迹 |

组件提交 `7b59da3e39420d43102cfc879bd1e63ecf9c696b` 保留父提交的 138 项规格声明，增加 20 项，合计 158 项。新增定理的公理审计只用既有标准公理。非作者于 2026-10-31 接受上述语义与范围。实际子策略调用、度量、计费和失败回滚到规格的完整精化归 cas/0.5/V05/T02。本批合并与受审源码、主线树及完整门的绑定见[合并记录](../../progress/history/cas/2026-11-02-rewrite-collections-six-tasks.md)。[固定提交审查](../../progress/history/cas/2026-10-27-f04-f06-next.md#重写规格版本-3-的固定提交审查)

## 版本 2 的差异

版本 2 与重写引擎契约一起提出。下表列出相对版本 1 的全部变化，按规范做语义审查；类别中“语义变更”表示定义或陈述改变含义（“语义变更（精化的读法）”表示 Lean 定义不变，而精化对库的读法改变），“范围变更”表示删除义务、缩小输入域或新增前提（须另行独立评审），“纯增加”表示只增加定义或定理，“文档”表示只改文档字符串。编号 S1–S11 与变更清单 `F04-spec-changes.md` 一致；S12 与标有“审查后”的行是第一次审查之后的修订，见 [第一次审查与修订](#第一次审查与修订)；标有“变更检查后”的行是变更检查之后的修订，见 [变更检查与修订](#变更检查与修订)。

| 项 | 版本 1 | 版本 2 | 理由 | 类别 |
| --- | --- | --- | --- | --- |
| S1 存储的度量（RW-R08） | `runAux`、`run` 取节点限额 `maxNodes : ℕ`，每步检查 `next.term.nodes ≤ maxNodes`；文档称库的检查“至少在规格的检查失败处失败”，包含关系在精化中陈述 | 新增 `Storage`（节点、深度、字节）、`StorageLimits`（`max_nodes`、`max_symbolic_depth` 与 128 中的较小者、`max_symbolic_bytes`）、`Storage.Fits` 及其可判定实例；`runAux`、`run` 取 `StorageLimits`，只比较轨迹中 `check` 事件记录的存储，超限为 `resourceLimit`；删除包含关系的说法，改为精化义务：记录的每个存储是库对该处所检查的值或节点的度量，每遍结束的值与最后一步之后的结果都被检查 | `Expr.nodes` 把 $n$ 个操作数的和计为 $n - 1$ 个二元节点，并把 `rootn` 的次数计为节点；库每个和只计 1 个节点、次数不计节点，另计定义域与快照。反例：五个符号的和、定义域 `true`、空快照，库 6 + 1 + 1 = 8 个节点（项 6、定义域 1、快照 `Assumptions::storage_cost` 即 `masks.len() + 1` = 1），规格 9 个；`max_nodes = 8` 时库成功而规格的 `run` 失败，所以包含关系不成立（第一次审查指出原先“四个符号、库 6 个节点”的算法漏计了快照：四个符号时库与规格都是 7），`run_nodes_bounded` 与原子性不能转移到库。改为按扁平列表计数要改 `Expr`、`ACEq`、`Replaces` 与“注册表的项”一节，所以改为记录度量 | 语义变更 |
| S1 节点定理 | `runAux_nodes`、`run_nodes_bounded`：输入项的节点在限额内时，成功运行的结果项的节点在限额内 | 删除；由 `runAux_fits`、`run_fits` 取代：成功运行记录的每个存储都在限额内。结果的存储由“最后一步之后检查结果”的精化义务、`run_fits` 与 `run_success_value` 共同给出，审查后该义务写成 `Trace.CheckedLast` 与 `run_result_fits`（见“S1 结果的检查”）。版本 1 的 `runAux` 每步检查结果项；版本 2 中一遍中间步的值不再做整体检查，构造器检查它建立的每个节点 | 规格不再计算值的存储；版本 1 的度量既不是库的度量，也与之没有序关系（`zpow` 的计数方向相反），所以版本 1 的定理本来就不能转移到库 | 范围变更（删除义务；第一次审查确认合理；`formal impact` 会把删除的定理报告为丢失） |
| S1 节点见证 | `run_witness_nodeLimit`：节点限额 1 时一步的结果超限 | 删除；由 `run_witness_check_failure` 取代：节点限额 4 时记录的 5 个节点超限，以 `resourceLimit` 失败，保留已计的 1 单位，返回输入 | 同上 | 范围变更（随节点定理删除） |
| S1 `Expr.nodes` | 文档称“节点限额所约束的项的规模” | 定义不变；文档改为“二元和积下的项的规模，用作选优见证的代价，不是库的节点数” | 同上；`select_witness` 仍以它为代价 | 文档 |
| S1 结果的检查（RW-R08，审查后） | 无 | 新增 `Trace.CheckedLast μ v t`（最后一步之后，轨迹检查 `μ` 给出的结果的存储；没有步时结果是输入）与 `run_result_fits`（成功运行且满足 `Trace.CheckedLast` 时，结果的存储在限额内）；见证 `checkedLast_witness`：`sinTrace` 满足，只在最后一步之前检查与从不检查的轨迹不满足，没有检查时运行在存储限额 0 下也成功 | 审查 F04-A5：“最后一步之后检查结果”原来只是文字义务，没有它时运行在限额 0 下也成功；写成 Lean 陈述后，RW-R08 的可观察标准“成功运行的结果在存储限额内”由 `run_fits`、`run_success_value` 与该义务给出 | 纯增加 |
| S2 轨迹（RW-R08） | `Trace := List (ℕ × Observations × Value)`：每个条目是一次计费加一步 | `Event` 有三种：`charge amount o`（一次计费）、`check size`（存储检查，值不变）、`step next`（一次触发）；`Trace := List Event`；新增 `Trace.charges`（按序的计费）、`Trace.values`（按序的步值） | 版本 1 无法表达：搜索无果时的计费与预算失败、计费而不重写的匹配尝试、由多次计费组成的一步（匹配器、守卫判定、构造器）、步之间的存储检查 | 语义变更 |
| S2 `runAux`、`run` | 每个条目先计费，再检查结果项的节点，再前进 | 逐个事件：计费失败按 `charge` 的优先级报告；记录的存储超限为 `resourceLimit`；步替换当前值；`run` 的形状不变（失败时返回输入） | 同上 | 语义变更 |
| S2 `runAux_cons_cases` | 一个条目的三种结果 | 一个事件的五种结果：计费失败、计费成功、存储在限额内、存储超限、步 | 同上 | 语义变更（同名重述） |
| S2 上下文性质 | `runAux_valid`、`runAux_limits`、`runAux_preserves`、`runAux_work_bounded`、`run_valid`、`run_preserves`、`run_work_bounded`、`run_failure_keeps_input`、`run_nil` | 陈述不变，只把 `m : ℕ` 换成 `l : StorageLimits`、条目换成事件；`run_nil` 的文档改为“不做工作也不应用规则” | 类型改变 | 语义变更（同名重述，内容不减） |
| S2 失败时的值 | `runAux_failure_value`：失败时的值是输入或轨迹中记录的值 | 失败时的值是输入或 `Trace.values t` 中的某一步的值 | 只有步改变值 | 语义变更（同名重述，内容不减） |
| S2 步数上界 | `runAux_steps_bounded`、`run_steps_bounded`：前提“每个条目计费至少 1”，结论 `s.work + t.length ≤ maxWork` | 新增谓词 `Trace.StepsChargedFrom`、`Trace.StepsCharged`（每一步之前，自开始或上一步以来至少有一次正计费）；前提换为 `Trace.StepsCharged t`，结论换为 `s.work + (Trace.values t).length ≤ maxWork`；见证 `stepsCharged_witness` 含正例、两个反例，以及没有计费的两步在额度 0 下成功（说明前提不可去） | 一步可由多次计费组成，计费也可以不跟着步；把版本 1 的条目 $(a, o, v)$ 写成事件 `charge a o`、`step v`，版本 1 的前提蕴含 `StepsCharged`，版本 1 运行成功蕴含该轨迹运行成功，故版本 1 的结论是版本 2 的特例，没有减弱 | 语义变更（同名重述） |
| S2 计费 | `runAux_success_chargeMany`、`run_success_charges`：成功时上下文等于 `chargeMany` 作用于全部条目的计费 | 成功时上下文等于 `chargeMany s (Trace.charges t)` | 类型改变 | 语义变更（同名重述，内容不减） |
| S2 成功时的值 | 无 | 新增 `runAux_success_value`、`run_success_value`：成功运行返回最后一步的值，没有步时返回输入 | 把存储义务与确定性联系到结果 | 纯增加 |
| S2 见证 | `traceValid_witness`、`run_witness_success`、`run_witness_failure` 用一个条目的轨迹 | 改用事件轨迹 `sinTrace`（计费 1、步、存储检查）；新增 `run_witness_search_only`（只有计费的搜索成功、计费 3、返回输入）与 `run_witness_search_failure`（额度 2 时第二次计费失败，保留已计的 1，返回输入）；变更清单的“额度 0 时单次计费失败”已由 `run_witness_failure` 覆盖 | 同上 | 语义变更（同名重述）与纯增加 |
| S3 步可以加条件（RW-R07、RW-R11） | `TraceValid` 要求每个条目恰是某条规则在可靠判定下的 `ValueStep` | 计费与存储检查不受约束；步事件 `step next` 要求存在 `next₀` 使 `ValueStep R σ t v next₀` 且 `next₀.Refines next`；`runAux_refines`、`run_refines` 陈述不变（前提变弱，定理变强）；新增 `TraceValid.of_valueStep`（恰为 `ValueStep` 结果的步有效）、`Value.Refines.of_cond`（同项同快照、条件更强即精化）、`ValueStep.defined`（`ValueStep` 结果的条件蕴含其项有定义，合取有定义性不改变条件）、见证 `traceValid_added_condition`（审查后改称宽松性见证：它加的 $x \ne 0$ 与一般幂无关，不是构造器在零底处的收窄）与反例 `traceValid_dropped_condition`（丢掉 `unknown` 写回条件的步无效） | 库的结果条件是输入条件、残余、右端实例的定义域与重建祖先的定义域的合取。在 `Rule.Sound` 与 `Value.Wf` 下，这些定义域在规格的项有定义处成立（`ValueStep.defined`），只有一般幂例外：指数不是有理字面量时库要求底非零，规格定义 $0^y = 0$（新发现 G17，调查 G16 的“等价”只在此之外成立）。此外 `Value.Refines` 允许步值的项与规格的项不同而在条件成立处同解释，`TraceValid` 因此也接纳构造器对右端与祖先的规范化（RW-R11） | 语义变更；范围变更（实现须产生的轨迹集合变大：在 `yes` 与 `unknown` 下一步都可以加任意条件，直到 `false`，保持可靠性但不保持有定义性；第一次审查确认了这一点，由下面的有界形式约束），须独立评审 |
| S3 有界形式（RW-R07、RW-R11，审查后） | 无 | 新增 `StepBounded next₀ next`（在 `next₀` 的快照与条件成立、且其项中指数不是有理字面量的一般幂底非零处，`next.cond` 成立）与 `TraceValidBounded`（同 `TraceValid`，另对每一步施加该界，不论判定为 `yes` 还是 `unknown`）；`StepBounded.refl`、`TraceValidBounded.valid`（有界形式蕴含 `TraceValid`）、`TraceValidBounded.of_valueStep`；证明用 `PowFree`、`PowFreeArgs`、`powFreeArgs_append`、`ACEq.powFree_iff`、`Replaces.powFree`、`Step.powFree`、`powBasesNonzero_of_powFree`、`powBasesNonzeroArgs_of_powFreeArgs`；见证 `traceValidBounded_witness`、`traceValidBounded_zero_base`（一般幂零底处加底非零条件的正例）、`traceValid_false_condition`（宽松形式在 `yes` 与 `unknown` 下都接纳条件为 `False` 的步，运行结果处处无值，而输入处处有值）、`not_traceValidBounded_false_condition`（对任意代换、判定与 `next₀` 都拒绝该步）、`not_traceValidBounded_added_condition`（拒绝 `sinNarrowed`）；`TraceValid` 的定义不变，仍是 `runAux_refines`、`run_refines` 的前提 | 审查 F04-A1、B-1、B-6：宽松的 `TraceValid` 可由退化的选择满足；构造器只在一般幂零底处窄于规格（S3 的理由），所以理由只支持这一种条件。技术裁决 Q2：保留宽松形式作为语义保持定理的前提，另加纯增加的界；严格的 `TraceValid` 会把库的有定义性与项的规范化放进可靠性的前提，被否决 | 纯增加 |
| S3 守卫的库读法（RW-R05、RW-R11，审查后） | 守卫是任意命题；见证守卫 `nonzeroGuard`、`nonnegRealGuard` 以 `interp` 读绑定 | 新增 `PowBasesNonzero`、`PowBasesNonzeroArgs`（项中指数不是有理字面量的一般幂底非零）、`libraryInterp`（库的有定义性：另在这样的一般幂零底处无定义）、`guardValue`（守卫项的实例按库的有定义性求值）；定理 `libraryInterp_extends`（库的读法更窄）、`libraryInterp_eq`、`guardValue_eq_valueOf`；见证 `guardValue_zero_base`（零底处 `a ^ b` 的实例按 `interp` 为 0、按库无值，库的 `no` 判定可靠）；`valueOf`、`nonzeroGuard`、`nonnegRealGuard` 不变；契约与 `Guard` 的文档改为按 `libraryInterp` 而不是 `interp` 读库的守卫形式 | 审查（复核者）：守卫若按 `interp` 的有定义性读，零底处新建的一般幂上的守卫成立，带构造器 `Nonzero(base)` 的残余既不能等于该守卫，也不能满足界；按库的读法，界可由库满足，残余与守卫等价，`no` 判定也可靠（F04-A7） | 纯增加（Lean）；语义变更（精化的读法：库的守卫形式改按库的有定义性读，零底处 `is_nonnegative(?a^?b)` 一类形式的真假与哪些 `no` 判定可靠随之改变；Lean 定义不变） |
| S3 文档（审查后） | `TraceValid` 的文档说步“可能加条件，例如一般幂零底” | 写明例外只在一般幂零底处，并说明本定义宽松，由 `TraceValidBounded` 约束；`sinNarrowed`、`traceValid_added_condition` 的陈述不变，文档改为宽松性见证 | 审查 F04-A1：原文是开放式的，而本提案说“只在” | 文档 |
| S4 不透明节点（RW-R01） | “Terms”一节列出 `piecewise`、`undefined`、`derivative`、`substitute`，不给含义；提案说精化把它们读作不透明叶子，而 `Expr` 没有这样的构造子 | 补上代数常数与两种根和形式，共七类；写明读法：每个结构不同的不透明子项读作库中符号不可能取的名字的 `sym`，结构相等者读作同一符号，值的快照另要求该符号在子项有定义处取子项的值；它是叶子，匹配不进入，`Replaces` 不在其内部重写；没有定义改变 | `Kind::Algebraic`、`RootLogSum`、`RootLogPhase` 既不是项，也不在不透明清单中；用新构造子表示要改 `Expr`，而“注册表的项”一节依赖 `Expr` | 文档（扩大精化覆盖的库项） |
| S4 读法跨运行一致（RW-R01，审查后） | 版本 2 原文：每个结构不同的不透明子项“在一次运行中”读作一个符号 | 符号的名字只取决于子项本身（例如由其规范编码导出），读法在每次运行、每个候选中相同；只改文档 | 审查 F04-A9：`select_refines` 对来自不同运行的候选用同一个输入值，`Value.Refines` 要求快照相同；构造器在运行中也会新建不透明子项 | 语义变更（精化的读法：由每次运行的读法改为全局读法；Lean 定义不变，只改文档） |
| 项的文档（RW-R02，审查后） | 库把和与积存为扁平的操作数列表 | 改为构造器一般会展平，但不总是；本身是和或积的操作数读作嵌套项 | 审查 F04-A2：构造器把积中收集的底取幂后不再规范化，`√(ab)·√(ab)·c` 存为 `(ab)·c`，`√x·√x·x` 存为 `x·x` | 文档（扩大精化覆盖的库项：非扁平的操作数列表读作嵌套项；Lean 定义不变） |
| S5 规则快照（RW-R05） | `Rule` 没有快照；`Value.Refines` 要求快照不变，规则的事实不能进入结果快照 | 新增 `Rule.withScope R scope`（守卫与快照的合取）、`Rule.withScope_sound`、`Rule.withScope_closed`；见证：对符号 $x$ 的 `abs(x) -> x`（`ruleAbsSelf`）不可靠（`ruleAbsSelf_unsound`），在快照“ $x$ 非负实”（`nonnegX`）下可靠（`ruleAbsSelf_withScope_sound`） | 契约把规则快照读作在主体快照下判定的守卫合取项，不并入结果快照 | 纯增加 |
| S5 带快照规则的准入（RW-R05、RW-R10，审查后） | 无 | 新增 `Rule.SoundWithScope R scope`（快照下可靠，且有赋值满足快照）；见证 `ruleAbsSelf_soundWithScope`（`x = 0` 满足快照“ $x$ 非负实”）、`withScope_unsatisfiable_sound`（不可满足的快照使不可靠的 `abs(x) -> x` 可靠，但不满足 `Rule.SoundWithScope`） | 审查 B-11：不可满足的规则快照使任何规则可靠；`AddConditions` 下这样的合取项还可写回为空条件，而有界形式不排除它，因为此时 `next₀.cond` 为假。契约在构造时拒绝不可满足的快照（`ContradictoryAssumptions`）。快照可满足只排除处处不成立的快照，并不使准入陈述非空洞：守卫（连同快照）与左端实例有定义从不同时成立的规则仍空洞地满足 `Rule.Sound` 与 `Rule.SoundWithScope`（如快照 $x = 0$ 下的 `log(x) -> 42`），构造检查不能发现，由可靠性测试 1 拒绝（版本 1 部分的再审）。这一纯增加超出了审查对规格的要求；变更检查裁定保留：它是裁决 B-11 所要求的准入陈述的 Lean 形式，契约引用它，两个见证都不空 | 纯增加 |
| S6 运行的确定性（RW-R04） | 只有匹配器的 `DeterministicEnumeration` | 新增 `DeterministicRun`：对取存储限额与上下文、返回（失败、状态、值、步值序列）的实现，两次成功运行的值与步值序列相同，与限额、状态和观察无关；`DeterministicRun.lift`（不计费的实现）、`DeterministicRun.of_trace`（步值不依赖观察的轨迹，经参考 `run` 是确定的）；反例 `budgetRun_not_deterministic` | 计划 cas/0.5/F04/T06 要求“相同输入与限额给出相同结果”，契约 §Determinism 要求每个预算下的成功运行给出相同结果 | 纯增加（`rewrite-strategy` 精化的新义务） |
| S7 枚举的前缀性（RW-R04） | `Matcher.enumerate` 只给完整列表 | 新增消费者类型 `Consumer`（已报告的匹配 → 是否继续）、`PrefixEnumeration M impl`（无论消费者、状态与观察，报告的匹配是 `M.enumerate p e` 的前缀）、`reportTo`（逐个报告直到消费者停止）、`PrefixEnumeration.lift`（不计费的实现按消费者报告时有前缀性，消费者从不停止时报告完整枚举）；反例 `foreignMatch_not_prefix` | 契约 §Enumeration order 规定消费者停止前报告的是枚举的前缀 | 纯增加 |
| S7 枚举的精确性（RW-R04，审查后） | `PrefixEnumeration` 的文档暗示报告到消费者停止为止 | 新增 `ExactEnumeration M impl`（成功的调用报告 `reportTo k [] (M.enumerate p e)`）、`ExactEnumeration.lift`、`ExactEnumeration.deterministic`（精确的实现对每个消费者 `k` 满足 `DeterministicEnumeration (impl k)`）；反例 `silentMatch_not_exact`（什么都不报告的实现有前缀性、也确定，但不精确）；`PrefixEnumeration` 的定义不变，文档改为只承诺前缀，成功与失败都适用 | 审查 F04-A4、B-2（次要）：前缀性可由什么都不报告的匹配器满足。裁决给出两种做法，采用第一种，即纯增加精确形式，而不是只在未覆盖条款中列出“报告到消费者停止为止” | 纯增加 |
| `ExactEnumeration` 的文档（RW-R04，变更检查后） | 两个谓词“一起陈述匹配器报告什么” | 写明两者只陈述一次调用报告什么，不陈述何时可以失败；调用只在上下文的某次计费失败时失败、并以该失败结束，是匹配器精化的义务，列入契约的未覆盖条款 | 变更检查 A-2、F04-CB-1：每次调用都失败且什么都不报告的匹配器满足 `PrefixEnumeration`、`ExactEnumeration` 与对每个消费者的确定性；原文邀请把两者读作匹配器的全部义务 | 文档 |
| S8 代换的最小性（RW-R03） | 提案把最小性留给匹配器的精化，规格无定义 | 新增 `Pattern.occurrences`、`Pattern.occurrencesArgs`（前序的通配出现）、`Pattern.wildcards`（按首次出现去重）、`Substitution.Minimal`（代换的名字序列恰为 `Pattern.wildcards`）；见证 `wildcards_witness` 含正例与反例 | 让精化可以陈述最小性；`Matches` 仍接受多余绑定 | 纯增加 |
| S9 不支持零操作数与默认值通配（RW-R03） | `Pattern` 的文档只说通配作为和或积的操作数可以绑定多个操作数的和或积 | Lean 不变；文档写明序列通配绑定一个或多个操作数，读作非空列表的 `sumOf`/`prodOf`，没有零操作数与默认值通配，`ACEq` 没有单位律；以后需要时给 `ACEq` 加单位律（可靠），作为语义变更 | 用户决定 3；相对计划 cas/0.5/F04/T02 的“序列通配”与研究 B10（零个或多个操作数、单位绑定、默认值）是范围缩小，相对 Lean 不是（Lean 从未有这一功能） | 范围变更；第一次审查已确认：`ACEq` 保持头部构造子、没有单位律，`?c*?x` 从不匹配 $x$，序列读作一个或多个操作数仍成立；理由成立 |
| S10 `rootn` 次数只能是字面量（RW-R03） | `Pattern.app` 接受任意参数模式，`app rootn [p, wild "n"]` 是合法模式 | Lean 不变；文档与本提案写明匹配器的精化只覆盖次数参数为整数字面量 `const n`、 $n \ge 3$ 的模式（精化的前提；次数 2 读作 `sqrt`，次数 1 被构造器去掉；审查 B-12 后由“正整数字面量”改为此措辞），直到调用节点把次数作为参数（cas/0.5/F02/T03）。2026-10-27 补注：cas/0.5/F02/T03 已结案，casxi-cas `c63199a` 删去这一条件，`Casxi.Spec.Rewriting` 的文档注释随之改写，定义与陈述不变，不是新版本；负责人 2026-10-27 决定解除这一收窄（规格本已接纳次数通配），这一决定由续作重写组件的会话记录与实现 | 用户决定 3；库的调用节点把次数放在头部（2026-10-27 补注：用户决定 3 的原文是“在多参数调用节点之前”；这是当时的布局，cas/0.5/F02/T03 之后次数是调用节点的参数） | 范围变更（精化新增前提）；第一次审查已确认：规格的模式接纳次数通配，所以这只是精化的前提，理由成立，只需改措辞 |
| S12 序列通配在左端只出现一次（RW-R03，审查后） | `Matches` 接纳重复的通配；契约要求每个序列通配在左端只出现一次，提案只在设计决定表中记录 | Lean 不变；`Pattern` 的文档写明每个序列通配在库的左端只出现一次（同一和或积中可以有多个不同的序列通配），这是匹配器精化的前提；新增见证 `repeatedWildcard_match`：`s * u + s * v` 以 `s ↦ a * b` 匹配 $abx + aby$ 的读法，规格本身接纳重复通配，以后放开是纯扩展 | 用户决定 7（审查 B-4、技术裁决 Q3a 与对用户的提问）。匹配重复的序列通配要比较按存储次序建立的绑定，这是不完备的，还要先在操作数子集上搜索。失去的是共享系数含多个因子的公因子规则，例如 `??a*?x + ??a*?y -> ??a*(?x+?y)`。相对研究 B10 的匹配语义（重复通配按结构相等匹配）是范围缩小，相对 Lean 不是 | 范围变更（精化新增前提），须审查确认 |
| 删除 `calm`（审查后） | 版本 2 原有 `Rewriting.calm`，与 `Context.calm` 重复 | 删除；所有引用解析为 `Context.calm`，两者 rfl 相等，见证含义不变 | 审查 F04-A12、B-7：同时打开两个命名空间时 `calm` 有歧义 | 定义删除（未登记，不改变任何定理） |
| 计费、存储与失败的文档（RW-R08，审查后） | — | 轨迹一节写明规格只约束每步之前的计费（`Trace.StepsCharged`），一遍中间步的值不做整体检查；`run` 的文档写明构造器的错误不是轨迹事件，以它失败时保持输入、相同输入与限额给出相同错误，都是精化的义务 | 审查 F04-A8、F04-A5、B-10 | 文档 |
| S11 不变部分 | — | “注册表的项”一节及其 11 个定理、`select` 及其定理、`Expr`、`interp`、`ACEq`、`Pattern`、`instantiate`、`Matches`、`Matcher`、`Rule`、`Rule.Sound`、`Rule.Closed`、`Replaces`、`Step`、`Value`、`Value.Refines`、`ValueStep` 的定义都不变；`ValueStep.unknown` 仍写回 `R.guard σ`，规则快照现在是守卫的一部分；审查后的修订也不改变这些定义，`TraceValid`、`PrefixEnumeration`、`valueOf`、`nonzeroGuard`、`nonnegRealGuard` 的定义同样不变，注册表的项一节与 815b6d5 逐字节相同 | — | 无 |
| 模块文档 | “每步之前向请求上下文计费”；需求依据只列功能文档与提案 | “每单位工作之前计费”；列出枚举前缀、快照、存储检查、确定性与无果搜索；需求依据加入契约 `docs/conventions/rewriting.md`；说明构造器规范化经 `Value.Refines` 进入运行；审查后加入枚举的精确性、守卫的库读法与所加条件的界 | 同上 | 文档 |

版本 2 删除定理 3 个（`runAux_nodes`、`run_nodes_bounded`、`run_witness_nodeLimit`），新增 49 个，同名重述 20 个，定理总数由 80 增至 126。其中审查后的修订新增 26 个，没有删除，也没有同名重述；变更检查后的修订只改 `ExactEnumeration` 的文档字符串；另有两条 `private theorem`（`sinValue_cond`、`sinValue_bounded_cond`）只是见证的辅助引理，按 CAS-ENC-001 的先例不登记。

- 审查前新增的 23 个：`PrefixEnumeration.lift`、`Rule.withScope_sound`、`Rule.withScope_closed`、`Value.Refines.of_cond`、`ValueStep.defined`、`runAux_fits`、`runAux_success_value`、`run_fits`、`run_success_value`、`TraceValid.of_valueStep`、`DeterministicRun.lift`、`DeterministicRun.of_trace`、`ruleAbsSelf_unsound`、`ruleAbsSelf_withScope_sound`、`wildcards_witness`、`foreignMatch_not_prefix`、`traceValid_added_condition`、`traceValid_dropped_condition`、`run_witness_check_failure`、`run_witness_search_only`、`run_witness_search_failure`、`stepsCharged_witness`、`budgetRun_not_deterministic`。
- 审查后新增的 26 个（按源码次序）：`ExactEnumeration.lift`、`ExactEnumeration.deterministic`、`libraryInterp_extends`、`libraryInterp_eq`、`guardValue_eq_valueOf`、`powFreeArgs_append`、`ACEq.powFree_iff`、`Replaces.powFree`、`Step.powFree`、`powBasesNonzero_of_powFree`、`powBasesNonzeroArgs_of_powFreeArgs`、`run_result_fits`、`StepBounded.refl`、`TraceValidBounded.valid`、`TraceValidBounded.of_valueStep`、`ruleAbsSelf_soundWithScope`、`withScope_unsatisfiable_sound`、`repeatedWildcard_match`、`silentMatch_not_exact`、`traceValidBounded_witness`、`traceValid_false_condition`、`not_traceValidBounded_false_condition`、`not_traceValidBounded_added_condition`、`traceValidBounded_zero_base`、`guardValue_zero_base`、`checkedLast_witness`。
- 同名重述的 20 个：`runAux_cons_cases`、`runAux_valid`、`runAux_limits`、`runAux_preserves`、`runAux_failure_value`、`runAux_work_bounded`、`runAux_steps_bounded`、`runAux_success_chargeMany`、`runAux_refines`、`run_failure_keeps_input`、`run_nil`、`run_valid`、`run_preserves`、`run_work_bounded`、`run_steps_bounded`、`run_success_charges`、`run_refines`、`traceValid_witness`、`run_witness_success`、`run_witness_failure`。
- 新增定义：`Storage`、`StorageLimits`、`Storage.Fits`、`Event`、`Trace.charges`、`Trace.values`、`Trace.StepsChargedFrom`、`Trace.StepsCharged`、`TraceValid` 的新形式、`Rule.withScope`、`DeterministicRun`、`Consumer`、`PrefixEnumeration`、`reportTo`、`Pattern.occurrences`、`Pattern.occurrencesArgs`、`Pattern.wildcards`、`Substitution.Minimal`，以及见证用的 `ruleAbsSelf`、`nonnegX`、`sinStorage`、`sinLimits`、`sinTrace`、`sinNarrowed`、`absValue`；审查后新增 `ExactEnumeration`、`Rule.SoundWithScope`、`PowBasesNonzero`、`PowBasesNonzeroArgs`、`libraryInterp`、`guardValue`、`PowFree`、`PowFreeArgs`、`Trace.CheckedLast`、`StepBounded`、`TraceValidBounded`，以及见证用的 `falseValue`、`powInput`、`powValue`、`powNext`、`powNarrowed`。审查前的见证定义 `calm` 已删除，见证改用 `Context.calm`。
- 相对变更清单的取舍：
  - `Storage.Fits` 的参数次序为 `(z : Storage) (l : StorageLimits)`，写作 `z.Fits l`，含义同清单。
  - S3 采用清单的宽松写法。第一次审查裁定保留宽松写法作为语义保持定理的前提，另加纯增加的界（“S3 有界形式”），拒绝严格写法。
  - S6–S8 全部采用：`DeterministicRun` 另对存储限额量化；前缀性带显式消费者。
  - 清单以外另加了 `runAux_success_value`、`run_success_value`、`TraceValid.of_valueStep`、`DeterministicRun.of_trace` 与各新形式的正反见证。
  - `run_witness_search_failure` 用“额度 2、第二次计费失败”代替清单的“额度 0、单次计费失败”，后者已由 `run_witness_failure` 覆盖。
  - 清单中没有不成立或无法证明的项。

### 版本 2 的审查

版本 2 随 cas/0.5/F04/T00 的契约写在 casxi-cas 分支 `docs/rewrite-pattern-contract`（基于 `main@9c108ee`）：规格 `544ef64`、契约 `815b6d5`；按第一次审查所作的修订为规格 `b0abc98` 与契约、资格用例和 xtask `aa29537`；按变更检查所作的修订为 `6422483`（`ExactEnumeration` 的文档字符串）与 `4fa2d2a`（契约）；按最终核查所作的措辞修改为 `7e5a217`（契约）。该分支合入 cas/0.5/F05/T00 的契约分支（`a01745e`），后者再合入 cas/0.5/F06/T00 的契约分支（`088a9ca`），三条分支从顶端经 [PR #52](https://github.com/erthoaers/casxi-cas/pull/52) 合并（`17b4b19`）。各轮的细节见下面三节与 [执行记录](../../progress/history/cas/2026-10-19-rewriting-collections-binary64-contracts.md#审查与验证)。cas/0.5/F04/T00 的资格试验在审查前为 84 例 QUALIFIED（casxi-cas worktree 内收据 `artifacts/formal/qualification/20261019T111733Z/receipt.json`），审查后加入 `match-machine-arc`，为 85 例（`20261019T162207Z`）。

| 轮次 | 日期 | 对象 | 结论 | 发现与处理 |
| --- | --- | --- | --- | --- |
| 第一次独立语义审查（需求视角与 Lean 差异视角的两名审查者互不可见，另有一名复核者） | 2026-10-19 | 规格 `544ef64`、契约 `815b6d5` | 规格与契约都是 REJECT（有主要发现即 REJECT） | 两项主要发现（宽松的 `TraceValid` 可由退化的选择满足；`TopDown` 进入自己替换出的节点）与 15 项次要发现；唯一需要用户的问题由用户决定 7 回答；按裁决修订为 `b0abc98`、`aa29537`，登记定理由 100 个变为 126 个；见 [第一次审查与修订](#第一次审查与修订) |
| 聚焦的独立变更检查 | 2026-10-19 | `git diff 815b6d5 aa29537` | 规格与契约都是 ACCEPT WITH CHANGES | 两项主要裁决已解决；六项次要发现中五项按裁决修订（`6422483`、`4fa2d2a`），门收据一项按决定 18 由合并前的完整检查取得；没有需要用户的问题；见 [变更检查与修订](#变更检查与修订) |
| 最终核查（一名未参与审查的代理） | 2026-10-19 | 按变更检查修订后的分支 | ACCEPT WITH CHANGES | 除门收据一项外，变更检查的各项都已改正；它指出的措辞问题已改正：被匹配项在存储限额之内时，匹配器的调用才只在计费失败时失败，额度足够时的成功另要求未取消、未超过截止时间（`7e5a217`；当时提案的 RW-R04、契约对应、设计决定与 T02 义务同步）；见 [执行记录](../../progress/history/cas/2026-10-19-rewriting-collections-binary64-contracts.md#最终核查) |
| 门（决定 18） | 2026-10-19 | 叠放分支顶端 `088a9ca` | 通过 | 合并前的完整检查 `cargo xtask check --slow`（含 `cargo xtask formal run`）通过，证明门 `REQUIRED_TARGETS_VERIFIED`，145 个变异全部被拒绝；这次检查同时是三项规格变更的门收据；见 [执行记录](../../progress/history/cas/2026-10-19-rewriting-collections-binary64-contracts.md#门) |
| 版本 1 部分的再审 | 2026-10-19 | `9c108ee` 的版本 1 部分，对照 `7e5a217` | ACCEPT WITH CHANGES | 六项次要裁决，只改文字；可选的纯增加未做；见 [版本 1 部分的再审](#版本-1-部分的再审) |

范围变更 S1、S3、S9、S10、S12 经审查确认：第一次审查确认了 S1、S9、S10 的范围审查，S3 另由有界形式约束；S9、S10 是用户 2026-10-19 的决定 3 接受的范围缩小，S12 是用户在审查后以决定 7 接受的范围缩小；变更检查确认了 S3 的有界形式与 S12 的记录。cas/0.5/V05/T00 的版本 2 随合并接受，cas/0.5/F04/T01 的实现评审在其后进行。

### 第一次审查与修订

2026-10-19，版本 2（规格 `544ef64`、契约 `815b6d5`，基于 `main@9c108ee`）经过第一次独立语义审查。需求视角的审查者（发现 F04-A1–A12）与 Lean 差异视角的审查者（发现 B-1–B-12）互不可见；复核者重编译了双方全部 21 个探针，另写 5 个（C1–C5），全部以 `-DwarningAsError=true` 编译，只用 `propext`、`Classical.choice`、`Quot.sound`。

**结论。** 两名审查者都答 ACCEPT WITH CHANGES，但都报告了主要发现；按本次审查“有主要发现即 REJECT”的规则，规格与契约都是 REJECT。
- 规格：宽松的 `TraceValid` 可由退化的选择满足。在 `yes` 与 `unknown` 下，一步都可以记录条件为 `False` 的值，运行成功并返回处处无值的值，而输入处处有值。界本身可以纯增加地陈述，并对任意规则、代换、判定与 `next₀` 拒绝这样的轨迹。
- 契约：用文字承诺了同一个界，却没有 Lean 陈述；`TopDown` 访问自己替换出的节点，与契约的终止论证矛盾：可靠且封闭的扩张规则 `exp(?u) -> exp(1/2*?u)^2` 在每个替换之下再次触发，一遍只能靠预算结束，待重建的祖先链远在预算用完之前就超过 128 层。

**复核确认的部分。** 登记的 100 条正是模块的 100 条 `theorem`；注册表的项一节与 v1 逐字节相同；`Expr`、`interp`、`ACEq`、`Pattern`、`instantiate`、`Rule`、`Rule.Sound`、`Rule.Closed`、`Replaces`、`Step`、`Value`、`Value.Refines`、`ValueStep`、`select` 没有改动的行；模块中没有 `sorry`、`admit`、`native_decide`、`axiom`；S2 使版本 1 成为特例；S9、S10 的范围审查成立；S1 的删除合理，但须改记为范围变更；`Arc` 结构模型的手工核对可以重现。

**严重度调整与驳回。** 规范形（F04-A2）、`PrefixEnumeration`（B-2）、S1 的反例（B-3）降为次要。B-4 所说“只有恒等式规则”不是 F04 范围的缩小，被驳回。审查之外另加两点：界须同样约束 `unknown` 的步；守卫须按库的方式读守卫实例的有定义性，这同时使 `no` 判定可靠（F04-A7），并使界内的守卫在 `next₀` 的项中一般幂底非零处蕴含残余。B 提出的残余等价义务不是界的推论（变更检查 A-1、F04-CB-2 更正了原来的这一说法：同一个界内的记录条件可以分解为不同的残余），仍由 T02 直接证明。

**用户决定。** 审查只提出一个需要用户的问题，用户以决定 7 接受“每个序列通配在左端只出现一次”（同一和或积中仍可有多个不同的序列通配）为范围变更 S12，记录其理由与失去的规则，以后可作为纯扩展放开。决定 3 下，S9 不必改，S10 只改措辞。

**按裁决所作的修订。**

| 裁决 | 对象 | 修订 |
| --- | --- | --- |
| F04-A1、B-1、B-6 与 F04-A11 的 RW-R11 部分（主要） | 规格、契约、提案 | 规格纯增加 `StepBounded`、`TraceValidBounded` 及其蕴含与见证，以及守卫的库读法 `PowBasesNonzero`、`libraryInterp`、`guardValue`；`TraceValid` 不变，文档写明例外只在一般幂零底处；`sinNarrowed`、`traceValid_added_condition` 改称宽松性见证。契约写明策略产生界内的有效轨迹、守卫按库的有定义性读、残余在快照与输入条件成立处与守卫等价，对应表加入新名字。提案改 S3 行、RW-R05、RW-R07、RW-R08、RW-R11、义务与变异负例 |
| F04-A3（主要） | 契约 | `TopDown` 在输入的每个节点至多触发一次，不进入本遍的替换（做法 (b)）；改写 §Passes、§Termination 与 §Accounting，保留每遍结束的存储检查；测试义务 8：扩张规则在 `TopDown` 下一遍内结束 |
| F04-A2 | 契约、规格文档 | §Normal forms 改为构造器实际保证的性质与两种例外，匹配的可靠性不依赖这些性质，完备性只依赖扁平与互异；例外列为当前偏差，构造器修正另行处理；匹配测试含非扁平与有相等操作数的被匹配项；规格的项文档不再说操作数列表总是展平的 |
| F04-A4、B-2 | 规格、契约、提案 | 采用第一种做法：纯增加 `ExactEnumeration` 与反例 `silentMatch_not_exact`；改正 `PrefixEnumeration` 的文档、契约的对应行、RW-R04 与义务 |
| F04-A5、B-3、B-5 | 提案、交接文件、规格 | 反例改为五个操作数（库 8、规格 9、`max_nodes = 8`）；S1 的定理与见证行改记范围变更，列入状态行；写明一遍中间步的值不再整体检查；RW-R08 保留“成功运行的结果在存储限额内”的可观察标准；按建议纯增加 `Trace.CheckedLast`、`run_result_fits` |
| F04-A12、B-7 | 规格 | 删除 `Rewriting.calm`，改用 `Context.calm` |
| B-4（部分确认） | 提案、规格 | 序列通配只出现一次记为范围变更 S12（用户决定 7），写明理由与失去的规则；规格加见证 `repeatedWildcard_match`；研究 B10 的替换规则推迟，不作范围记录 |
| F04-A7 | 契约 | 经守卫的库读法，`yes` 与 `no` 判定都可靠 |
| F04-A6 | 契约 | 恒等式清单条目成为可靠规则的条件改为充分条件，引用 `pow_identity_not_extends` |
| F04-A8 | 契约 | “每单位工作之前计费”只对应步之前的 `Trace.StepsCharged`；其余计费列入未覆盖条款，由资源测试 7 与变异负例“搜索无果时不计费”检查 |
| F04-A9 | 规格文档、契约 | 不透明子项的读法跨运行、跨候选一致；契约定义不透明节点上的结构相等及其计费 |
| F04-A10、B-8、B-9 | 资格工具与用例、`docs/formal-verification.md`、契约 | 接受 `qualify.rs` 的放宽（决定 14）；每个 ill-typed 用例记录其类型错误所在的生成文件（`type_errors_in`）；新增资格用例 `match-machine-arc`，安装 `Arc` 的结构模型，使匹配机的 `Funs` 留在回归中；改正 `docs/formal-verification.md` 的三处文字；契约禁止观察共享的 `Arc` 操作，写明引用计数溢出不在模型内；类型登记、`used_by` 与 `ptrEq_sound` 的改写留给 cas/0.5/V05/T01 |
| B-10 | 规格文档、契约 | 构造器错误时的原子性与错误的确定性列为精化义务 |
| B-11 | 契约、规格 | 构造检查 5 拒绝不可满足的快照（`ContradictoryAssumptions`）；准入陈述 `Rule.SoundWithScope`（纯增加，超出审查对规格的要求） |
| B-12 | 规格文档、提案 | `rootn` 次数写作 $n \ge 3$（次数 2 读作 `sqrt`，次数 1 被构造器去掉） |
| F04-A11 | 提案 | §Construction checks 对应 RW-R05（检查 3 的 `Rule.Closed`）与 RW-R03（检查 4 的规范形形状）；状态行写明提交 |
| A-open-question-3 | 契约 | 结果条件被构造器判为假时不触发，继续下一个匹配或规则，不以 `OutsideDomain` 结束运行；新增测试 |

**技术裁决。** Q1：接受 `qualify.rs` 的放宽，并为每个 ill-typed 用例记录期望的出错文件。Q2：保留宽松的 `TraceValid` 作为语义保持定理的前提，另加纯增加的界，拒绝严格写法。Q3a：序列通配只出现一次在技术上成立，须记为范围变更（决定 7）。Q3b：每遍结束才整体检查存储，只在 `TopDown` 改为 (b) 时接受。`TopDown` 的语义不是用户决定，而是 cas/0.5/F04/T00 内不改变需求的技术修正，采用 (b)。结果条件判为假时不以 `OutsideDomain` 结束运行。`Arc` 的单字段结构模型原则上接受，作为可信边界的变化在 cas/0.5/V05/T01 评审。cas/0.5/F04/T00 保持 IN PROGRESS，直到修订完成且聚焦的独立复查通过。F04、F05、F06 的三条契约分支改同一句 `CONTRIBUTING.md` 与 `docs/architecture.md`，以及资格文件与 `docs/formal-verification.md`，须叠成一条或依次变基，从最上面合并。

**修订后的检查。** 规格：`lake build --wfail Casxi.Spec.Rewriting`（经锁）通过；`lake env lean -DwarningAsError=true` 通过；126 条定理的公理审计只含 `propext`、`Classical.choice`、`Quot.sound` 的子集，没有 `sorryAx`；登记表与模块的公开定理一致且按源码次序；没有 `sorry`、`admit`、`native_decide`、`axiom`、`opaque`；`cargo xtask formal check` 为 METADATA_ONLY。资格：xtask 的单元测试通过，完整资格回归 85 例 QUALIFIED（casxi-cas worktree 内收据 `artifacts/formal/qualification/20261019T162207Z/receipt.json`），8 个 ill-typed 用例的类型错误都在各自记录的文件中，`match-machine-arc` 的生成代码通过类型检查。文档：契约中对应表与正文的 188 个 Lean 名字都能解析；`cargo xtask docs check` 与 `git diff --check` 通过。复核者的旧探针 ProbeA1、P03、P07、C3、C5 只因 `Rewriting.calm` 删除而不再编译，换成 `Context.calm` 后都通过，其余原样通过。`cargo xtask formal run` 与 `cargo xtask check` 没有在提交 `b0abc98`、`aa29537` 之前运行（变更检查 A-5、F04-CB-4）；按决定 18，三项规格变更的门收据来自合并前在叠放分支顶端运行的一次完整检查（`cargo xtask check --slow`，含 `cargo xtask formal run`），结果与收据路径见 [执行记录](../../progress/history/cas/2026-10-19-rewriting-collections-binary64-contracts.md#门)。

**下一步。** 聚焦的独立变更检查已完成，见下节。合并前在叠放分支顶端运行完整检查取得门收据（决定 18）；之后 cas/0.5/F04/T00 才能记 COMPLETE，cas/0.5/V05/T00 的版本 2 才算接受。

### 变更检查与修订

2026-10-19，聚焦的独立变更检查以 `git diff 815b6d5 aa29537` 核对按第一次审查所作的修订（规格 `b0abc98`，契约、资格用例与 xtask `aa29537`），只读，只编译探针。

**结论。** 规格与契约都是 ACCEPT WITH CHANGES；没有需要用户的问题。
- 两项主要裁决都已解决：S3 的界是登记的陈述（`StepBounded`、`TraceValidBounded`、`TraceValidBounded.valid` 与见证，可证明等同于复核者的 `Tight`），守卫的库读法与契约文字一致；`TopDown` 按做法 (b) 改写，没有残留的旧说法。
- 用户决定 7 与 14 已实施；决定 9 与 15 的计划修改，旧文本与 casxi-build `plans/cas-0.5.md`（`8cb596f`）一致；决定 8、10–13 不涉及 F04。
- 机械检查：登记 126 条，正是模块的公开定理且按源码次序，两条 `private theorem` 不登记；126 条的公理审计只含标准公理，没有 `sorryAx`；去注释的声明差异为 0 改、1 删（`calm`）、44 增；注册表的项一节在 `9c108ee`、`815b6d5` 与 `aa29537` 的 SHA 相同；新增的 casxi-cas 行没有中文与计划编号；资格收据 `20261019T162207Z` 的 23 个输入摘要等于 HEAD。

**发现与修订。** 六项发现都是次要的。

| 发现 | 对象 | 修订 |
| --- | --- | --- |
| A-2、F04-CB-1：没有什么把匹配器调用的失败与计费的失败联系起来；每次调用都失败且什么都不报告的匹配器满足 `PrefixEnumeration`、`ExactEnumeration` 与对每个消费者的确定性 | 契约、规格文档、提案 | 契约 §Enumeration order 写明搜索只在某次计费失败时失败、以上下文返回的错误结束，额度足够且未取消、未超时则成功；未覆盖条款新增“Failures of the matcher”，列为匹配器精化的义务（`4fa2d2a`）。`ExactEnumeration` 的文档改为两者只陈述一次调用报告什么、不陈述何时可以失败（`6422483`，定义不变）。提案改 RW-R04、契约对应、T02 义务与差异表，并加变异负例“匹配器在没有计费失败时报告失败” |
| A-1、F04-CB-2：提案说残余的等价是 `StepBounded` 的推论 | 提案 | 改“严重度调整与驳回”一段与 T02 的写回条件义务：界只给出守卫在 `next₀` 的项中一般幂底非零处蕴含残余；残余在快照与输入条件成立处与守卫等价是 T02 直接证明的义务 |
| A-3、F04-CB-4（状态部分）、F04-A11（状态行） | 提案、交接说明 | 提案状态行与交接说明的来源行、资格试验标题写明提交 `b0abc98`、`aa29537` 与其后的 `6422483`、`4fa2d2a` |
| A-5、F04-CB-4（门运行部分）：规格变更提交前没有 `cargo xtask formal run` 收据，也没有 `cargo xtask check` | 规格（流程） | 按决定 18，不在本分支单独运行；门收据来自合并前在叠放分支顶端运行的一次完整检查（`cargo xtask check --slow`，含 `cargo xtask formal run`），结果与收据路径记在 [执行记录](../../progress/history/cas/2026-10-19-rewriting-collections-binary64-contracts.md#门)；状态行写明这一点 |
| A-4、原问题 5：删除 `Rule.SoundWithScope` 后应为 124 条而不是 123 条 | 提案 | 裁定保留 `Rule.SoundWithScope`：差异表与“待审查的问题”删去删除选项与 123 条的计数，问题 5 记为保留 |
| F04-CB-3：两行改变精化读法的差异被标为“纯增加”与“文档” | 提案 | “S3 守卫的库读法”改标“纯增加（Lean）；语义变更（精化的读法）”，“S4 读法跨运行一致”改标“语义变更（精化的读法）”；按可选建议，“项的文档”一行按 S4 原行的写法加注“扩大精化覆盖的库项”；类别说明加入“语义变更（精化的读法）” |

可选的措辞建议也已采用：契约 §Opaque subterms 写明快照对每个不透明子项（不只值中的）都有约束，因而 `Value.Refines` 要求的快照不变也覆盖构造器新建的不透明子项（`4fa2d2a`）。

**用户决定 16–18。** 决定 16（迭代器步骤调用的函数看不到循环体记录的帧成本，记为 0.5 的范围缩小）属于 F05 线，决定 17（`Guarantee` 在每台 64 位主机上编译）属于 F06 线，两者都不涉及本提案、契约与规格。决定 18 规定门收据的来源（见上），并把 `docs/conventions/function-registry.md` 的槽位指针留给函数注册表的维护者；本分支不改该文件。

**修订后的检查。** 规格只改文档字符串：`lake build --wfail Casxi.Spec.Rewriting`（经锁）通过；`lake env lean -DwarningAsError=true` 通过；登记 126 条，与模块的公开定理一致且按源码次序；126 条的 `#print axioms` 中 102 条为 `propext`、`Classical.choice`、`Quot.sound`，9 条为 `propext`、`Quot.sound`，8 条为 `propext`，7 条不依赖公理，没有 `sorryAx`；没有别的模块导入本模块；`cargo xtask formal check` 为 METADATA_ONLY。`cargo xtask docs check` 与 `git diff --check` 通过。按决定 18 没有运行 `cargo xtask formal run` 与 `cargo xtask check`。

### 版本 1 部分的再审

2026-10-19，在版本 2 合并之后，规格的版本 1 部分经过一次部分再审。执行记录把这一缺口列为待处理事项：F04 的审查以版本 2 的改动与新增为对象，没有声明覆盖版本 1 原有的定理（[版本 1 修订的复核](../../progress/history/cas/2026-10-19-rewriting-collections-binary64-contracts.md#版本-1-修订的复核)）。

**对象与方法。** 对象是 `9c108ee` 的版本 1 部分，即 80 个登记定理（含 CAS-FUNC-001 版本 2 增加的“注册表的项”一节的 11 个）及其定义；其中 77 个在 `7e5a217` 仍存在，另 3 个由 S1 删除。对照版本 1 与版本 2 的提案、契约、计划行 cas/0.5/F04/T00–T07 与 cas/0.5/V05/T00–T03 以及 `builder.rs` 等代码。需求忠实视角（发现 LA-1–LA-5）与 Lean 严格性视角（发现 B-V1-1–B-V1-5）的两名审查者互不可见，另有一名复核者；只读，探针都以 `lake env lean -DwarningAsError=true` 编译。审查者的 13 个探针与复核者的 4 个探针都通过，只用标准公理，没有 `sorryAx`。复核者逐一比较了版本 1 的声明体（不计文档字符串）：109 个不变，24 个改变，恰为版本 2 差异表 S1–S3 的各行；`interp`、`ACEq`、`Pattern`、`instantiate`、`Matches`、`Matcher`、`Rule.Sound`、`Rule.Closed`、`Replaces`、`Step`、`Value`、`Value.Refines`、`ValueStep` 与 `select` 不变。

**结论。** 两名审查者与复核者都是 ACCEPT WITH CHANGES，没有阻塞或主要发现。六项裁决都是次要的，只改文字，不改任何定义或陈述，所以不是规格版本的改变，当前版本仍为 2。复核者驳回了“`interp` 使用 Mathlib 在定义域外的约定值”的说法：正实数 $y$ 处的 $0^y = 0$ 是连续延拓，与功能文档第二条规定的值相同，`interp` 在零底处排除了 `cpow` 的全部约定值点，剩下的只是措辞不准。复核者把死守卫一项收窄为准入陈述的空洞性：值变空不是死守卫特有的，已准入的活规则 `ruleAbsNonneg` 在条件与守卫矛盾的值上也是如此，这正是第一次审查已接受的情形。“已计工作量不退还”在版本 2 中已有见证（`run_witness_check_failure`、`run_witness_search_failure`），直接由已有定理与定义得出的两个例子不另列。运行没有成功义务一项仍为次要：失败保留输入，匹配器的同一缺口也已由变更检查 A-2 裁定为次要并以文字处理。

**修订与落点。** casxi-cas 提交 `0ba1779`（契约，当时的 `docs/conventions/rewriting.md`，与 `verification/Casxi/Spec/Rewriting.lean` 的文档字符串）与 `7b69e5d`（一次独立最终核查之后的措辞改正）在分支 `docs/rewriting-v1-recheck` 上，自 `17b4b19` 起；两者现已并入 `docs/domains` 分支，不单独开 PR，随迁移合并（`f2450a6`；复核经过见 [功能域文档第一批](../../progress/history/cas/2026-10-22-domain-docs-batch-1.md#cas-rewrite-001-版本-1-部分的复核)）。当时提案中需求表、契约对应、变异负例与留给 T02 的义务的相应改动，随迁移只写在 casxi-cas 的组件目录中，`566c568` 的全文不含它们；落在本记录保留部分的两处改动，即版本 2 差异表 S5 行与版本 2 设计决定 B-11 行的理由，已直接改入。下表中的文件都在 casxi-cas 的 `docs/domains/cross-cutting/rewriting/`。

| 裁决（发现） | 内容 | casxi-cas 落点 |
| --- | --- | --- |
| LA-2、B-V1-1（合并并收窄） | `Rule.Sound` 与 `Rule.SoundWithScope` 对守卫（连同快照）与左端实例有定义从不同时成立的规则是空洞的；构造检查不能发现，可靠性测试 1 是关口；快照可满足只排除处处不成立的快照 | `contract.md#rule-snapshots`、`contract.md#built-in-rules-and-admission`、`contract.md#soundness-testing-obligations`；`specification.md#guards-and-rules`、`specification.md#clauses-the-specification-does-not-cover`（“Rule objects”）；`requirements.md#rw-r05`、`requirements.md#rw-r10`；`proof.md#rewrite-step`、`proof.md#mutants`；本记录 S5 行与 B-11 行 |
| LA-1、B-V1-5（合并） | 运行没有成功义务：从不触发、或第一次计费就超过任何额度的引擎满足全部运行陈述 | `specification.md#clauses-the-specification-does-not-cover`（“Failures of a run”）；`requirements.md#rw-r08`；`proof.md#rewrite-strategy`（`run-failures`）与 `proof.md#mutants`（`run-fails-without-cause`、`charges-depend-on-budget`） |
| LA-3、B-V1-3 与 B-V1-5 的 `wildMatcher` 部分（合并） | 正例规则 `u * 1 -> u`、`u + 0 -> u`、`exp(log(u)) -> u` 的左端被构造检查 4 拒绝，步的被匹配项不是规范形，带余项的步与可构造左端上的匹配器没有见证 | `specification.md#contract-correspondence`（步一行）、`specification.md#witnesses`、`specification.md#clauses-the-specification-does-not-cover`（“Completeness”与“Rule objects”）、`specification.md#rw-r03`、`specification.md#rw-r06`、`specification.md#rw-r10`；`requirements.md#rw-r05`、`requirements.md#rw-r06`、`requirements.md#rw-r10` |
| LA-4、B-V1-4（部分确认） | 部分例子只以文字陈述，或只在一个实例上有见证 | `specification.md#requirement-correspondence` 及各需求的 Witnesses |
| B-V1-2 与 LA-4 的幂定义域部分（措辞不准成立，约定值的说法驳回） | 幂的定义域不是操作数定义域的合取；第三条规定在零底处放宽，左端含一般幂的规则可能需要底非零的守卫才满足 `Rule.Sound` | `contract.md#soundness`（`?u^pi -> exp(pi*log(?u))`）；`specification.md#semantics`、`specification.md#rw-r01`、`specification.md#rw-r05`；`requirements.md#rw-r01`、`requirements.md#rw-r05` |
| LA-5 | `runAux_failure_value` 的文档说多了；RW-R08 与 `run_preserves` 的修改集措辞不准 | `specification.md#strategies-accounting-and-termination`、`specification.md#rw-r08`；`requirements.md#rw-r08`；`proof.md#rewrite-strategy`（`run-trace`） |

**未做的可选纯增加。** 复核者认为纯增加都是可选的，可在以后的版本登记，本次没有做：`Rule.Admissible` 及其正反见证、`runAux_success_iff` 与“轨迹计费不依赖状态”的实现谓词、`rulePyth` 及带余项的步、可构造左端上的匹配器见证、`mulOne_not_matches_sum`、不封闭规则的反例、`neg_rat_literal_zero_base`、`select_first`、`budgetEnumeration_not_deterministic`、`run_work_mono`、`runAux_failure_value` 的前缀形式与含 `hasDeadline` 的保持引理。

## 版本 2 的设计决定

以下决定随重写引擎契约一起作出，收窄或调整了 [研究方案](../../../docs/research/cas-target/x-cross-cutting.md) 与计划，或补足了它们没有规定的情形，随版本 2 一起审查；标有“审查后”的是按第一次审查所作的修订。除 S9、S10、S12 外，它们约束 cas/0.5/F04 的实现，不改变规格的定理。

| 决定 | 契约章节 | 与研究及计划的关系 | 理由 |
| --- | --- | --- | --- |
| 不支持零操作数与默认值通配；`rootn` 次数在模式中只能是字面量（S9、S10） | §Scope、§Patterns | 研究 B10 要零个或多个操作数与默认值；计划 cas/0.5/F04/T02 要序列通配 | 用户决定 3；`ACEq` 没有单位律；调用节点改变（cas/0.5/F02/T03）后再放开次数（2026-10-27 补注：cas/0.5/F02/T03 已结案，casxi-cas 的规格设计决定改以“规范化的 `rootn` 调用节点以整数字面量参数保存次数，模式的字面次数与之匹配”为理由，不再写放开的时间；S10 已由负责人 2026-10-27 决定解除，见 [版本 2 的差异](#版本-2-的差异) 的 S10 一行） |
| 序列通配在左端只出现一次，同一和或积中可以有多个不同的序列通配（范围变更 S12，用户决定 7） | §Scope、§Wildcards and substitutions、§Construction checks | 调查建议未限定出现次数；研究 B10 要求重复通配按结构相等匹配 | 匹配重复的序列通配要比较按存储次序建立的绑定，这是不完备的，还要先在操作数子集上搜索；失去共享系数含多个因子的公因子规则，如 `??a*?x + ??a*?y -> ??a*(?x+?y)`；规格接纳重复通配，以后放开是纯扩展 |
| 只有恒等式规则；研究 B10 中不是恒等式的“替换”规则推迟（审查后） | §Scope | 研究 B10（`b-simplification.md` 的替换规则）不在 0.5 计划内 | 第一次审查：X4 研究给每条规则一个恒等式类别，V05/T00 以守卫下的相等定义可靠性，所以这不是 F04 范围的缩小，不作范围记录 |
| 左端规范形检查：把通配换成规则未提及的新符号，在空快照下交给构造器，结果不变（不计操作数次序）才接受，否则 `InvalidBinding` | §Construction checks | 调查 G11 只要求拒绝 `u*1`、`u+0` 一类死左端 | 用一个检查代替逐条列举 |
| 存储检查：构造器逐节点检查，另在每遍结束与最终结果处检查整体存储；一遍中间步的值不做整体检查，越界量以一遍的输入与限额为界 | §Accounting, limits and failure | 调查建议每步之后检查 | 遍内延迟重建时中间值不物化；规格以 `check` 事件陈述，位置由精化义务给出（结果的检查为 `Trace.CheckedLast`）。第一次审查只在 `TopDown` 改为每个输入节点至多触发一次的前提下接受（技术裁决 Q3b） |
| 引擎没有原生递归，全部遍历是显式栈上的单循环；模式与策略存为按下标引用子节点的可复制节点向量 | §Extractability、§Representation | 调查建议“原生递归只按项深度” | 资格试验：经循环的递归无法通过类型检查（`strategy-loop`），按下标递归的原生栈随宽度增长（`strategy-recursive`）；跨轮不能携带借用（`carried-term-walk`） |
| 遍的语义（审查后修订）：`TopDown` 先尝试触发，触发后不进入替换，否则访问子节点再重建；`BottomUp` 先子节点再重建再触发；两者都在输入的每个节点至多触发一次，一遍至多访问输入的节点，待重建的祖先不超过输入的深度；工作项给轨迹路径定址，轨迹条目带遍号；构造器的错误同样结束运行，构造器把结果条件判为假则不是错误，按被拒绝的判定处理 | §Passes、§Termination、§Traces and replay、§Accounting, limits and failure | 研究 B10 要求每个位置至多一次；计划 cas/0.5/F04/T04 要求终止度量 | 轨迹与重放需要确定的位置。审查 F04-A3：原来的 `TopDown` 访问替换后的子节点，可靠且封闭的扩张规则使一遍只能靠预算结束，与终止论证矛盾。审查 A-open-question-3：以错误结束有效输入比不应用规则更糟，且与“未应用规则是结果状态”矛盾 |
| 守卫中项的实例按库的有定义性读；未知判定的残余在快照与输入条件成立处与守卫等价（审查后） | §Guard language、§Decisions、§Specification correspondence | 研究与计划未规定 | 第一次审查：这样读，界可由库满足，`no` 判定在零底处也可靠（F04-A7） |
| 被匹配项在存储限额之内时，匹配器的搜索只在某次计费失败时失败，并以该失败结束；额度足够且未取消、未超时则成功（变更检查后；更大的被匹配项在构造序列通配的绑定时还可能报 `ResourceLimit`） | §Enumeration order、§Specification correspondence | 研究与计划未规定 | 变更检查 A-2：前缀性与精确性只约束调用报告什么，每次都失败的匹配器满足两者；这是活性与精度的缺口，不影响可靠性，因为失败保留输入 |
| 规则快照须可满足：构造检查 5，否则 `ContradictoryAssumptions`；带快照规则的准入为 `Rule.SoundWithScope`（审查后） | §Rule snapshots、§Construction checks、§Built-in rules and admission | 研究与计划未规定 | 审查 B-11：不可满足的快照使任何规则可靠；快照可满足只排除处处不成立的快照，守卫（连同快照）与左端实例有定义从不同时成立的规则由可靠性测试 1 拒绝（版本 1 部分的再审） |
| 规范形的例外：构造器把积中收集的底取幂后不再收集，可能留下嵌套的积或相等的操作数；匹配的可靠性不依赖规范形性质，完备性只依赖扁平与互异；例外列为当前偏差，构造器修正另行处理（审查后） | §Normal forms、§Matching、§Current deviations | 功能文档 `functions.md` 的规范化写的是扁平的和与积 | 审查 F04-A2 |
| 不透明子项的读法只取决于子项本身；结构相等把不透明节点按库的节点相等整体比较，计费两节点的缓存节点数（审查后） | §Opaque subterms、§Wildcards and substitutions | 研究与计划未规定 | 审查 F04-A9：候选来自不同运行，构造器在运行中新建不透明子项 |
| 引擎代码不调用观察共享的 `Arc` 操作（`strong_count`、`get_mut`、`make_mut`、`try_unwrap`、`into_inner`、`as_ptr`、`ptr_eq`）；`clone` 的引用计数溢出不在模型内；资格用例 `match-machine-arc` 安装 `Arc` 的结构模型（审查后） | §Extractability | 计划 cas/0.5/V05/T01 的提取资格 | 审查 F04-A10：结构模型只描述值，不描述指针与计数 |
| 未知守卫默认 `ProvedOnly`，`AddConditions` 可选；`Repeat` 上限是状态，请求限额是错误，不新增 `Limits` 字段；平局取先到者；可靠性测试不用外部 CAS | §Steps and write-back、§Statuses、§Cost and selection、§Soundness-testing obligations | 研究 G7、G12、G8、G13 | 与公开接口约定、`select` 和测试约定一致 |

## 实现阶段的负责人决定

本节记录 cas/0.5/F04/T01 与 cas/0.5/V05/T01 实施期间负责人 2026-10-22 的决定（编号接 2026-10-19 的决定 1–26，全文见 [执行记录](../../progress/history/cas/2026-10-25-f04-f06-t01.md#负责人决定)）。它们不改变 `Casxi.Spec.Rewriting` 的定义与陈述，不是规格版本；技术理由写在 casxi-cas 的组件文档中，本表只记录决定的来历。

| 决定 | 依据（用户决定 / 审查裁定） | casxi-cas 位置 |
| --- | --- | --- |
| 匹配器的计费现在作为 `rewrite-matcher` 的代码层义务 `matcher-charges` 陈述，变异 `search-without-charges`、`pair-without-charge` 与 `opaque-charge-one-side` 随之登记；`false-condition-recorded`、`false-condition-errors` 与 `unguarded-sqrt-square-admitted` 在 `rewrite-step` 与 `rewrite-strategy` 登记时决定 | 用户决定 31，回答原待处理事项“目标登记的变异负例”中匹配器的部分；作为负责人决定记录，不是规格版本；casxi-cas `c0a1b25`、`f95b8a6` | `proof.md#rewrite-matcher`、`proof.md#mutants`、`specification.md#clauses-the-specification-does-not-cover`（“Charges other than those before steps”）、`requirements.md#rw-r08` |
| 构造检查 3 由两个需求共有：RW-R03（序列通配的位置与唯一出现、左端不是裸通配、每个名字一种通配）与 RW-R05（封闭性，`Rule.Closed`） | 用户决定 32，回答原待处理事项“构造检查 3 的需求归属”（组件审查 RW-F10）；casxi-cas `70e936e` | `requirements.md#contract-sections-without-a-requirement`、`requirements.md#rw-r03` |
| 迁移只改链接的例外扩展到移入的契约文字中的自指（“this page”“these rules”）：规格页 Contract correspondence 的 “the rules on this page apply to the code” 改为 “the rules of the contract apply to the code”（“contract” 链接到 `contract.md`），未覆盖条款中的两处 “these rules” 改为 “the contract”；其后的 “unchanged by these rules” 回指前句的契约规则，保持原样 | 用户决定 35，回答原待处理事项“移入的规格对应的措辞”（组件审查 RW-F11）；各组件第一个实现任务（cas/0.5/F04/T01、cas/0.5/F05/T01、cas/0.5/F06/T01）的分支按本记录准备的措辞改正本组件，[CAS-COLL-001](cas-collections.md#实现阶段的负责人决定) 与 [CAS-FLOAT-001](cas-binary64.md#实现阶段的负责人决定) 同；casxi-cas `70e936e`，实现审查裁定两处 “these rules” 的改动在决定范围内 | `specification.md#contract-correspondence`、`specification.md#clauses-the-specification-does-not-cover` |

cas/0.5/F04/T01 的契约修订（`70e936e`）还改正了原待处理事项“契约 §Scope 的快照措辞”（审查 RW-RC2-3）：§Scope 现在写作引擎 “only extends domain conditions and keeps the snapshot of its input”，与 §Rule snapshots、§Steps and write-back 及规格的 `Value.Refines` 一致。

### 2026-10-27 恢复根次数通配

负责人在本轮续作中明确选择“按原计划解除限制（推荐）”：S10 只在多参数调用节点交付前接受，cas/0.5/F02/T03 已随 `bac5410` 结案，不能在未重新取得决定时把字面量限制长期化。本次按原计划解除，承担任务为新增的 cas/0.5/F04/T08，列入 cas/0.5/F04/T07 与 cas/0.5/V05/T01 的依赖；cas/0.5/F04/T01 的原交付不重开。规格已经接纳次数通配；若实际修订只扩展库侧表示与对应关系，不改变 Lean 定义或陈述，则不递增规格版本；任何进一步语义差异仍须按规范独立审查。

决定不等于实现验收。构造检查、固定 head 匹配、重复变量与 typed 形状检查的具体变化由 casxi-cas 的组件文档承载，实施与审查状态见 [续作记录](../../progress/history/cas/2026-10-27-f04-f06-next.md#负责人决定恢复根次数通配)。规则构造器尚未交付，模式/匹配入口的扩展不表示规则准入已通过。

## 待处理事项

### Fixpoint 调用上界的修订

负责人于 2026-10-31 选择允许最后一次计费的停止检查。初始自然数度量 $m$ 界定产生改写的子策略调用数，总调用数的上界为 $m+1$。这项语义变更涉及 cas/0.5/F04/T04 与 cas/0.5/V05/T02。版本 3 已按独审接受的 `7b59da3e` 登记，剩余条件为组件合并提交与整栈收据绑定。决定、零度量边界与验证范围见[执行记录](../../progress/history/cas/2026-10-27-f04-f06-next.md#fixpoint-的末次停止检查)。

第一次审查已回答原来的四个问题（见 [第一次审查与修订](#第一次审查与修订)）：S3 保留宽松写法并另加纯增加的界；S1 的删除合理，记为范围变更，结果的检查写成 `Trace.CheckedLast`；S9、S10 的范围审查成立，序列通配只出现一次由用户决定 7 接受为 S12，每遍结束的存储检查只与 `TopDown` 的修正一起接受；`Arc` 的结构模型原则上接受，在 cas/0.5/V05/T01 按所列条件评审。

聚焦的变更检查（见 [变更检查与修订](#变更检查与修订)）已回答以下五个问题：

1. **S3 的界。** `StepBounded`、`TraceValidBounded` 及其见证是否达到裁决的要求：对每一步施加，不论判定；相对 `next₀.cond` 与 `next₀.term` 中一般幂的非零底；蕴含 `TraceValid`；对任意规则、代换、判定与 `next₀` 拒绝条件为 `False` 的步，接纳一般幂零底处的收窄。已确认。
2. **守卫的库读法。** `PowBasesNonzero`、`libraryInterp`、`guardValue` 与契约 §Guard language、§Decisions 与 §Specification correspondence 的文字是否一致，残余的等价义务是否写明。已确认；提案原来把这一等价说成界的推论，已更正（A-1）。
3. **`TopDown` 的修正。** 契约 §Passes、§Termination 与 §Accounting 是否按做法 (b) 改写，并加入扩张规则的测试义务。已确认。
4. **次要修改。** 各条次要裁决的修订，以及 S12 的记录。已确认，另有六项次要发现：五项已按裁决修订，门收据一项由合并前的完整检查取得（决定 18）。
5. **超出要求的纯增加。** `Rule.SoundWithScope` 及其两个见证超出了审查对规格的要求；变更检查裁定保留：它是裁决 B-11 所要求的准入陈述的 Lean 形式，契约引用它，两个见证都不空。问题关闭。

仍待处理：

- **登记时尚未决定的三个变异负例（cas/0.5/V05/T01 登记 `rewrite-step` 与 `rewrite-strategy` 时；内置规则一项另涉 cas/0.5/V05/T03）。** 按用户决定 31，`false-condition-recorded`（构造器把结果条件判为假时仍记录一步）、`false-condition-errors`（构造器把结果条件判为假时以错误结束运行）与 `unguarded-sqrt-square-admitted`（无守卫的 `sqrt(u^2) -> u` 进入默认集）在这两个目标登记时决定：陈述候选义务（`condition-policy` 与关于内置规则表的可靠性定理；需要规格新增定义时按规范做语义审查并递增版本），或只留在测试中（步测试 6 与可靠性测试 1、2）。在此之前 casxi-cas 的 `docs/domains/cross-cutting/rewriting/proof.md` 在 Mutants 中把它们列为在有对应义务之前不能登记。版本 1 部分的再审加入的变异负例“守卫（连同快照）与左端实例有定义从不同时成立的规则进入默认集”同样不使任何定理失败，因为这样的规则可靠，由可靠性测试 1 拒绝。`proof.md` 中 `builtin-rules-sound` 的陈述（“Every built-in rule of the default set has its admission theorem”）读起来像是 `unguarded-sqrt-square-admitted` 会使之失败的定理，与 Mutants 中“不能登记”的说法不一致，决定时一并改齐（组件审查 RW-F9）。
- **`rewrite-matcher` 之外与之后的范围（cas/0.5/V05/T01–T02）。** 已登记的 `matcher-steps` 与 `matcher-charges` 是生成代码的结构陈述，不陈述 `Casxi.Spec.Rewriting` 中的读法；匹配的正确性、通配的种类、最小性、枚举与失败（`opaque-subterms`、`matcher-correct`、`matcher-wildcard-kinds`、`matcher-minimal`、`matcher-enumeration`、`matcher-failures`）由 cas/0.5/V05/T02 精化。`Pattern::new` 的布局与编号保证每次按下标读取都成功，这一点没有证明：`pattern.rs` 的函数为 `unclosed`，定理以读取成功为前提。交换结合匹配与序列通配（cas/0.5/F04/T02）实现后扩展同一目标；规则应用（cas/0.5/F04/T03）、策略与轨迹（cas/0.5/F04/T04）和代价选优（cas/0.5/F04/T06）实现后登记 `rewrite-step` 与 `rewrite-strategy`；计划行 cas/0.5/V05/T01 按用户决定 29 依赖这四项任务。

## 实施结果引用

本提案不是预先填写的 PASS。规格、实现、证明与门控的实际结果只在 [0.5 阶段状态](../../progress/archive/cas-0.5.md) 及其执行记录中维护。
