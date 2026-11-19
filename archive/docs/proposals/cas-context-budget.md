# CAS-CTX-001：请求预算的证明准入

- 提案 ID / 当前版本：`CAS-CTX-001` / 3；修改语义时递增版本，并在“版本 N 的差异”中描述。迁移到 casxi-cas 不是新版本。
- casxi-cas 位置（唯一来源）：`docs/domains/cross-cutting/context-budget/` 的 `requirements.md`、`specification.md`、`proof.md` 与 `contract.md`；Lean 规格 `Casxi.Spec.Context` 与 `Casxi.Spec.ResultStates`；域索引 `docs/domains/cross-cutting/README.md`。
- 功能 / CAP：`cas.core.context` 与 `cas.core.errors`（不单独对应 CAP）。
- 功能任务 / 证明任务：cas/0.5/F00/T00（本提案引起的接口变化写入约定与迁移说明）、cas/0.5/F00/T01（实现）与 cas/0.5/F00/T03（迭代上限改为结果状态）；cas/0.5/V01/T00–T03（[0.5 阶段计划](../../plans/archive/cas-0.5.md#cas05f00-公开接口的可扩展化与一致性清理) 的 cas/0.5/F00、[cas/0.5/V01](../../plans/archive/cas-0.5.md#cas05v01-请求预算与接口一致性) 与 [cas/0.5/V00](../../plans/archive/cas-0.5.md#cas05v00-形式化工程与准入流程)）。本提案同时是 cas/0.5/V00/T04 要求走通提案、规格、实现与证明全流程的首个提案。任务状态只维护在 [0.5 阶段状态](../../progress/archive/cas-0.5.md)。
- 提案工作状态：COMPLETE（版本 2 的规格经独立审查被拒绝；版本 3 的规格经两轮独立再审与一次修改复核后通过，经 casxi-cas [PR #47](https://github.com/erthoaers/casxi-cas/pull/47) 合并（`f946630`），见 [审查记录](../../progress/history/cas/2026-10-16-context-spec-review.md)；实现随 cas/0.5/F00/T01 与 cas/0.5/F00/T03 合入；`context-budget` 的精化随 cas/0.5/V01/T01–T02 合入；CTX-R09 的边界函数精化随 cas/0.5/V01/T03 的目标 `result-states` 合入，见 [结果状态边界的精化证明](../../progress/history/cas/2026-10-18-result-states-proofs.md)；除级数求和器（cas/0.5/V04/T01 的目标 `series-summation`）外，各方法循环的精化在 0.5 阶段没有任务承接）。
- 迁移说明：版本 1–3 的需求、规格设计与证明方案全文，见本文件在 casxi-build 提交 `566c568` 的版本（`git show 566c568:docs/proposals/cas-context-budget.md`，为版本 3 的全文；版本 1 与版本 2 的最后全文分别在提交 `a8248df` 与 `77efee0`）；自 casxi-cas 合并提交 `f2450a6` 起，这些内容只在 casxi-cas 维护。
- 流程依据：[CAS 证明驱动开发规范](../governance/cas-proof-development.md) 与 [CAS 形式化验证契约](../../../docs/architecture/cas-formal-verification.md)；证明工程、固定工具与门见 casxi-cas 的 `docs/formal-verification.md` 与 `verification/toolchain.json`。需求依据中留在本仓库的是 cas/0.5/F00 的接口清理与 [ADR-0010](../../../docs/decisions/0010-cas-foundations-and-formal-verification.md)；本提案把既有功能纳入源码证明，不扩大其历史功能验收。

## 需求索引

需求的可观察行为、例子、入口与运行验证见 casxi-cas 的 `requirements.md`，Lean 对应见 `specification.md` 的同名小节，证明路径见 `proof.md`。

| 需求 ID | casxi-cas 位置 | 功能任务 | 证明任务 / 目标 |
| --- | --- | --- | --- |
| CTX-R01 | `docs/domains/cross-cutting/context-budget/requirements.md#ctx-r01` | cas/0.5/F00/T01 | cas/0.5/V01/T00（规格）；cas/0.5/V01/T01–T02 / `context-budget` |
| CTX-R02 | `docs/domains/cross-cutting/context-budget/requirements.md#ctx-r02` | cas/0.5/F00/T01 | cas/0.5/V01/T00（规格）；cas/0.5/V01/T01–T02 / `context-budget` |
| CTX-R03 | `docs/domains/cross-cutting/context-budget/requirements.md#ctx-r03` | cas/0.5/F00/T01 | cas/0.5/V01/T00（规格）；cas/0.5/V01/T01–T02 / `context-budget` |
| CTX-R04 | `docs/domains/cross-cutting/context-budget/requirements.md#ctx-r04` | cas/0.5/F00/T01 | cas/0.5/V01/T00（规格）；cas/0.5/V01/T01–T02 / `context-budget` |
| CTX-R05 | `docs/domains/cross-cutting/context-budget/requirements.md#ctx-r05` | cas/0.5/F00/T01 | cas/0.5/V01/T00（规格）；cas/0.5/V01/T01–T02 / `context-budget` |
| CTX-R06 | `docs/domains/cross-cutting/context-budget/requirements.md#ctx-r06` | cas/0.5/F00/T01 | cas/0.5/V01/T00（规格）；cas/0.5/V01/T01–T02 / `context-budget` |
| CTX-R07 | `docs/domains/cross-cutting/context-budget/requirements.md#ctx-r07` | cas/0.5/F00/T01 | cas/0.5/V01/T00（规格）；cas/0.5/V01/T01–T02 / `context-budget` |
| CTX-R08 | `docs/domains/cross-cutting/context-budget/requirements.md#ctx-r08` | cas/0.5/F00/T01 | cas/0.5/V01/T00（规格）；cas/0.5/V01/T01–T02 / `context-budget` |
| CTX-R09 | `docs/domains/cross-cutting/context-budget/requirements.md#ctx-r09` | cas/0.5/F00/T00（约定）、cas/0.5/F00/T03 | cas/0.5/V01/T00（规格）；cas/0.5/V01/T03 / `result-states`（边界函数）；cas/0.5/V01/T02 / `context-budget`（义务 `error-kinds` 与 `errors`）；级数求和器的循环由 cas/0.5/V04/T01 / `series-summation` 精化，其余方法循环没有任务承接 |

## 证明目标映射

名称是 casxi-cas `verification/targets.json` 中的目标与义务，义务所关联的需求与陈述见 casxi-cas `proof.md` 的 `context-budget` 与 `result-states` 两节。

当前保留成本扩展：`Casxi.Spec.ContextReservations` 在原 `Casxi.Spec.Context` 版本 3 之外显式包装 `reserved_temporaries`，帧合计、临时量检查与帧成本连接完整保留成本状态，零预留退化为原行为。`reserve_temporaries`、重借用与 Drop 的源码范围及本批实际门见[本批合并与收据](../../progress/history/cas/2026-11-02-rewrite-collections-six-tasks.md)。原版本 3 的定义、审查与结案记录保持，完整解释器/环境事务组合仍归 V06；CTX-R09 其余方法循环的未闭合范围保持。

| 目标或义务（casxi-cas 名称） | 状态 | 承担任务 | 备注 |
| --- | --- | --- | --- |
| 目标 `context-budget` | 已登记，在 required 门中 | cas/0.5/V01/T01（提取资格）、cas/0.5/V01/T02（精化证明） | CTX-R01 至 CTX-R08，以及 CTX-R09 中 `ErrorKind` 没有迭代上限种类与 `Error::new` 保持错误的种类和位置；经 PR #44 合并，规格版本 3 后随 PR #47 重证 |
| `reservation-admission` | 已登记，本批收据见执行记录 | cas/0.5/V01/T02，集合组合归 cas/0.5/V06/T02–T03 | CTX-R06、CTX-R08；检查嵌套字大小加法、正预留的聚合准入、失败保持与零预留恒等；`Casxi.Spec.ContextReservations.reserve` |
| `reservation-scope` | 已登记，本批收据见执行记录 | cas/0.5/V01/T02，集合组合归 cas/0.5/V06/T02–T03 | CTX-R06、CTX-R08；真实重借用、Drop 与后向延续恢复保存的预留，保留主体返回的其他上下文字段及返回值；嵌套按LIFO恢复 |
| `reservation-invariants` | 已登记，本批收据见执行记录 | cas/0.5/V01/T02，集合组合归 cas/0.5/V06/T02–T03 | CTX-R06、CTX-R08；完整保留成本状态与聚合不变量，原核心及帧不变量仍保留 |
| `constructors` | 已登记 | cas/0.5/V01/T02 | CTX-R03、CTX-R08 |
| `readers` | 已登记 | cas/0.5/V01/T02 | CTX-R01、CTX-R06 |
| `charge` | 已登记 | cas/0.5/V01/T02 | CTX-R01、CTX-R02、CTX-R03、CTX-R04 |
| `charge-exhaustion` | 已登记 | cas/0.5/V01/T02 | CTX-R02、CTX-R03 |
| `charge-accounting` | 已登记 | cas/0.5/V01/T02 | CTX-R01 |
| `charge-returns` | 已登记 | cas/0.5/V01/T02 | CTX-R08 |
| `errors` | 已登记 | cas/0.5/V01/T02 | CTX-R02、CTX-R09 |
| `error-kinds` | 已登记 | cas/0.5/V01/T02 | CTX-R09；版本 3 新增，变异 `error-kind-iteration-limit` |
| `integer-bits` | 已登记 | cas/0.5/V01/T02 | CTX-R07、CTX-R08 |
| `commands-enter` | 已登记 | cas/0.5/V01/T02 | CTX-R03、CTX-R05 |
| `commands-leave` | 已登记 | cas/0.5/V01/T02 | CTX-R05 |
| `commands-pairing` | 已登记 | cas/0.5/V01/T02 | CTX-R05；`execute_restores_depth` 的前提只有论证，见 [待处理事项](#待处理事项) |
| `commands-returns` | 已登记 | cas/0.5/V01/T02 | CTX-R05、CTX-R08 |
| `frames-open` | 已登记 | cas/0.5/V01/T02 | CTX-R03、CTX-R06 |
| `frames-close` | 已登记 | cas/0.5/V01/T02 | CTX-R06 |
| `frames-totals` | 已登记 | cas/0.5/V01/T02 | CTX-R06、CTX-R08 |
| `frames-temporary` | 已登记 | cas/0.5/V01/T02 | CTX-R06 |
| `frames-cost` | 已登记 | cas/0.5/V01/T02 | CTX-R03、CTX-R06 |
| `frames-returns` | 已登记 | cas/0.5/V01/T02 | CTX-R06、CTX-R08 |
| `accounting-invariant` | 已登记 | cas/0.5/V01/T02 | CTX-R01、CTX-R08 |
| `frames-invariant` | 已登记 | cas/0.5/V01/T02 | CTX-R06、CTX-R08 |
| `polling-constants` | 已登记 | cas/0.5/V01/T02 | CTX-R03 |
| 目标 `result-states` | 已登记，在 required 门中 | cas/0.5/V01/T03 | CTX-R09 的边界函数；经 PR #48 合并 |
| `settle` | 已登记 | cas/0.5/V01/T03 | CTX-R09 |
| `request-context-rule` | 已登记 | cas/0.5/V01/T03 | CTX-R09；在代码层面陈述内层上限的两种外层状态 |
| `numerical-evaluation` | 已登记 | cas/0.5/V01/T03 | CTX-R09 |
| `numeric-matrices` | 已登记 | cas/0.5/V01/T03 | CTX-R09 |
| `classifications` | 已登记 | cas/0.5/V01/T03 | CTX-R09 |
| `certification-end` | 已登记 | cas/0.5/V01/T03 | CTX-R09 |
| `dynamic-fit` | 已登记 | cas/0.5/V01/T03 | CTX-R09 |
| `invalid-requests` | 已登记 | cas/0.5/V01/T03 | CTX-R09 |
| `output-times` | 已登记 | cas/0.5/V01/T03 | CTX-R09 |
| 目标 `series-summation`（级数求和器 `sum_series` 的循环，CAS-NUM-001） | 已登记，在 required 门中 | cas/0.5/V04/T01 | CTX-R09：求和器到达级数上限时停止，按 `Casxi.Spec.Context.iterate` 的约定精化 `Casxi.Spec.Enclosures` 的求和；见 casxi-cas `proof.md` 的 Not proved |
| 各迭代方法的循环（级数求和器除外） | 只有测试（tests only） | 0.5 阶段没有任务承接 | CTX-R09；见 [待处理事项](#待处理事项) |

规格模块 `Casxi.Spec.Context` 由 cas/0.5/V01/T00 交付（版本 1–3）。`Casxi.Spec.ResultStates` 由 cas/0.5/F00/T03 先行交付并经两名审查者审查，cas/0.5/V01/T03 又补充了积分的输出时刻与初值触限的灵敏度积分，补充部分的审查见 [结果状态规格的补充与审查](../../progress/history/cas/2026-10-16-context-spec-review.md#结果状态规格的补充与审查)；这次补充没有作为本提案的新版本。

原提案的验收规则：规格审查与实现审查分开记录；规格先于 cas/0.5/F00/T01 的实现评审。功能验收沿用 cas/0.5/F00/T05 的回归、终端交互与资源边界；形式化验收要求 `context-budget` 进入 required 门并取得收据，变异负例全部被拒绝，公理审计只含标准公理、登记的无约束声明与经审查的可信项。

## 版本

| 版本 | 日期 | casxi-cas PR / 合并提交 | 审查结论 | 历史记录 |
| --- | --- | --- | --- | --- |
| 1 | 2026-10-14 | [PR #29](https://github.com/erthoaers/casxi-cas/pull/29) / `5406650` | 随形式化工程合并，没有记录独立的规格审查 | [形式化工程起步](../../progress/history/cas/2026-10-14-formal-engineering.md) |
| 2 | 2026-10-15 | [PR #31](https://github.com/erthoaers/casxi-cas/pull/31) / `b401d4b` | 随地基组件规格合并；此后的独立规格审查拒绝（阻断项在 CTX-R09），范围复核修改后批准 | [地基组件的规格](../../progress/history/cas/2026-10-14-component-specs.md)、[规格与范围审查](../../progress/history/cas/2026-10-16-context-spec-review.md#结论) |
| 3 | 2026-10-17 | [PR #47](https://github.com/erthoaers/casxi-cas/pull/47) / `f946630`；迁移到 `docs/domains/`（不是新版本）：[PR #54](https://github.com/erthoaers/casxi-cas/pull/54) / `f2450a6` | 第一轮再审规格 REJECT、范围 ACCEPT WITH CHANGES；第二轮再审规格与范围 ACCEPT WITH CHANGES；第二轮修改经独立复核 ACCEPT WITH CHANGES 后通过 | [版本 3 的审查](../../progress/history/cas/2026-10-16-context-spec-review.md#版本-3-的审查)；迁移：[功能域文档第一批](../../progress/history/cas/2026-10-22-domain-docs-batch-1.md) |

原提案头部的版本摘要：版本 3（2026-10-17）回应版本 2 的独立规格审查（拒绝）与范围复核（修改后批准）：CTX-R09 改为与代码一致，迭代方法的错误或是某次计费报告的请求失败，或是方法自身求值报告的错误，到达上限从不是错误也从不引起错误；`iterate` 推广为每次迭代可计费多次并可报告自身错误，结果由四条与运行绑定的充要定理刻画并被它们唯一确定；内层上限的同字段例外写入需求；补齐第二次读时钟、命令与帧的刻画与见证、按次计费的读取谓词与限定后的 64 次窗口、`ErrorKind` 的形式依据、规格层的不变量保持与需求例子的见证，并更正过时文字与可信边界。差异与理由见 [版本 3 的差异](#版本-3-的差异)。版本 2（2026-10-15）补上计划对 cas/0.5/V01/T00 要求而版本 1 缺少的两部分：调用帧与临时量核算的上界（CTX-R06 的不变量 `FramesFit`），以及迭代上限作为结果状态的划分（新增 CTX-R09）；版本 1 的陈述均未改变。

## 版本 3 的差异

版本 3 回应版本 2 的独立规格审查与范围复核（[审查记录](../../progress/history/cas/2026-10-16-context-spec-review.md)）。下表列出相对版本 2 的语义变化；版本 1 的陈述均未改变。新增前提、缩小输入域、减弱结论或删除义务的条目标为“范围变更”，与其理由一起独立复核。

| 项 | 版本 2 | 版本 3 | 理由 |
| --- | --- | --- | --- |
| CTX-R09 的需求文字 | 错误只来自请求；非法输入与定义域错误在第一次迭代之前报告 | 错误或是某次计费报告的请求失败，或是方法自身求值报告的错误，后者可在循环内、计费之后出现；删去“在第一次迭代之前”一句；到达上限从不引起错误 | 版本 2 与代码不符：`solve_root` 的循环（`root_iterations`）每次先计费再求 Jacobian，求值错误经 `evaluation_stop` 原样返回；审查重现了 $\sqrt{x}$ 在 1 处上限 0 为上限状态、上限 1 与 2 为不可判定错误（`Indeterminate`）。范围变更（减弱结论）：版本 2 的“错误只来自请求”改为两类错误的析取；这是需求对代码的更正 |
| 迭代形状 | `Step β α := β → β ⊕ α`，每次迭代先计费固定量 `amount`，步不能计费也不能报错；`Run` 与 `Outcome` 只有完成、上限、请求失败三种；观测按迭代编号 | `Iteration ε β α`（计费列表与结论），`Step ε β α := β → Iteration ε β α`；`Run` 增加 `ownError`，`Outcome.err` 携带 `Failure ⊕ ε`；观测按计费编号；版本 2 的方法是 `Step.ofPure amount f`，其中两种编号一致 | 审查证明版本 2 的 `iterate` 在无截止、无取消且额度足够时从不报错，不能表示 CTX-R09 所说的方法。推广扩大了适用域 |
| 形状的适用范围 | 未说明 | 形状只描述只经计费查询上下文的方法：迭代的计费与结论由迭代值决定（限额与帧在运行中不变，步可以依赖它们），不依赖工作量、轮询状态或观测，失败的计费以该失败原样结束方法；先检查后判上限的循环（如 `solve_root` 检查最后一次更新后的点）是比更新多一次迭代的运行；运行的上限是约束迭代次数的自身上限，同一次迭代检查的其他自身上限是步的结论。在迭代中运行库外代码的方法（如以调用方实现的算子运行的 `solve_sparse_iterative`）只有在该代码所算的结果除经计费外不依赖已用工作量、轮询状态与取消标志（可以依赖限额），并原样返回失败计费的错误时，才属于这一形状，此时请求失败都是计费的失败；迭代上限是结果状态这一点不依赖该前提，由 `solve_sparse_iterative` 自己设定。这一前提写入 `SparseLinearOperator` 的文档注释与稀疏功能文档 | 范围变更（显式的适用条件与对库外代码的前提）。版本 2 的纯函数步是更窄的特例，所以相对版本 2 没有缩小；写出来是为了让精化时逐个方法核对。库中读取剩余工作量的代码（有理矩阵消元的保护路径与多元方程组的候选数检查）不是迭代方法；库中没有代码捕获请求失败后继续 |
| `iterate_err` | 蕴含：报告 `.err f` 则存在某个状态与观测使一次计费失败，结论与运行无关；把到达上限报告为错误的变体也满足它 | 充要：报告请求失败 `f` 当且仅当运行的计费序列在某处以 `f` 失败；报告自身错误 `e` 当且仅当计费全部成功且某次可达迭代的结论是 `e` | 加强。版本 2 的结论在单次计费的特例中由 `ofPure_err` 原样给出 |
| 与运行绑定的刻画 | 无 | `iterate_failed_iff`、`iterate_ownError_iff`、`iterate_done_iff`、`iterate_capped_iff`（各自给出结束状态），`characterised_iff`、`iterate_no_err`、`iterate_no_failure_without_deadline`、`iterate_no_err_without_deadline`、`iterate_raise`，以及 `iterate_eq_trace`、`iterate_state`、`chargeAll`、`trace`、`after`、`reached` 的引理 | 审查要求结论与运行绑定并杀死把上限报告为错误、把请求失败报告为自身错误的变体；`characterised_iff` 证明任何不同于 `iterate` 的函数至少违反四条刻画之一 |
| `iterate_zero`、`iterate_preserves`、`iterate_work_bounded`、`iterate_witness`、`failure_cases` | 版本 2 的形状 | 陈述文字不变而适用于推广的形状；`iterate_witness` 的方法写为 `Step.ofPure 1 …`，额度失败报告为 `.err (.inl .resourceLimit)`；新增见证 `iterate_ownError_witness`、`trace_witness` | 只随形状改变类型，不减弱 |
| 内层上限 | 提案：内层上限从不报告为外层自己的上限；模块在版本 2 之后只在注释中加入同字段例外，未记录也未审查；`liftInner` 没有字段参数，没有定义产生 `ownCap`，`liftInner_ne_ownCap` 按构造成立 | 需求写入同字段例外：与外层某个自身上限同一选项字段约束的内层上限，报告为该自身上限的状态。`liftInner ownField` 以布尔参数表示是否同字段，为真时上限为 `ownCap`（`liftInner_capped_ownField`），`liftInner_ne_ownCap` 限于假；`Casxi.Spec.ResultStates.contextState_liftInner` 证明参数恰为“存在同字段的自身上限”时，`liftInner` 报告的状态就是 `ContextState` 判定的状态；`liftInner_error_iff` 对两种参数成立，请求失败为 `.error (.inl f)`，另有自身错误的 `liftInner_ownError_iff`，它只描述不分类自身错误的边界；外层边界可以把内层的自身错误分类为外层计算的值（`liftInnerWith`，如 `trial_domain`、`halt_status`、`matrix_halt`、`defined`），而请求失败不受分类影响、只有上限成为外层状态（`liftInnerWith_failed_iff`、`liftInnerWith_state_iff`），`liftInner` 是不分类的特例（`liftInner_eq_liftInnerWith`）；`CapRule.report_innerCap` 改用 `liftInner false`，含义不变 | 范围变更（减弱结论）：版本 2 文字中“不报告为外层自己的上限”对同字段的内层上限不再成立。理由是补救相同（提高同一字段）。自身错误的分类不是减弱：版本 2 的 `liftInner` 只有请求失败一种错误，版本 3 初稿一度写成“自身错误保持原样”，与 `Casxi.Spec.ResultStates` 的边界函数矛盾，已按审查更正。代码一致：`settle` 把每个 `Cap` 映为 `Bounded::IterationLimit`，`halt_status` 把级数上限映为 `NumericStatus::IterationLimit`，`docs/conventions/public-api.md` 写明了这一例外 |
| 第二次读时钟（CTX-R02、CTX-R03） | 只由定义约束；删去该读数的变体保持全部定理 | `charge_exhausted_with_deadline` 与两种结果的见证 | 审查裁定 |
| 64 次窗口（CTX-R03） | 需求文字为“任意连续 64 次计费至少一次”，规格只有逐步引理，读取协议只在证明模块（`chargeReadings`）中定义 | 读取谓词 `clockReadings`、`charge_consults_readings`、`clockReadings_first_consulted`、`clockReadings_second_consulted`、`charge_credit`、`Unread`、`unread_window`、`unread_window_valid`，夹有取消计费的形式 `UnreadSkipping`、`unread_window_skipping`、`unread_window_skipping_valid`，窗口谓词的等价 `unread_iff`、`unreadSkipping_iff`，满足全部前提的见证 `unread_window_witness`、`window_skipping_witness`，`window_needs_qualifier`，命令与帧按一次计费轮询的 `enterCommand_state`、`beginFrame_state`、`setFrameCost_state`、`enterCommand_charge_failure`、`beginFrame_charge_failure`、`setFrameCost_charge_failure`，以及 `context-budget` 的 `chargeReadings_clockReadings`（代码的读数恰为 `clockReadings` 的读数）；需求、功能文档、`with_deadline` 的文档注释与 `poll_unread_spends_credit` 的说明限定为“截止已设置且未观测到到期时通过取消检查的计费” | 范围变更（需求文字减弱）：原文字面为假，读时钟后 63 次小额计费加 1 次观测到取消的计费共 64 次都不读时钟（`window_needs_qualifier`）。限定后的界是定理 |
| “到期为终局” | 无条件 | 在再次设置截止之前是终局 | 范围变更（需求文字减弱）。`withDeadline` 撤销已观测的到期，版本 1 的定义即如此；只改文字（`State.expired` 与 `charge` 的说明、CTX-R03、功能文档、`src/context.rs` 的注释） |
| CTX-R03 的读取点 | 设置截止后的首次计费、零计费、不小于 64 单位的计费与报告耗尽之前都读时钟，没有条件 | 这些读取点只对未观测到取消、且在观测到到期之前的计费成立 | 范围变更（需求文字减弱）。版本 1 起的定义即如此：观测到取消的计费不读时钟（`clockReadings` 的第一个分支、`charge_cancelled_first`），观测到到期后不再读（`charge_expiry_final`）；版本 2 的文字对这两种计费为假 |
| 命令与帧（CTX-R05、CTX-R06） | 只有成功后或失败后的条件性定理，一律拒绝的规格也满足 | `enterCommand_eq_none_iff`、`enterCommand_success`、`enterCommand_failure_keeps_depth`、`beginFrame_eq_none_iff`、`beginFrame_success`、`beginFrame_failure_keeps_frames`、`setFrameCost_success_writes`、`setFrameCost_eq_none_iff`；拒绝的种类 `enterCommand_rejects_at_cap`、`beginFrame_rejects_at_cap`、`setFrameCost_rejects_misfit`、`checkTemporary_eq_some_iff`、`bits_eq_some_iff`；见证 `enterCommand_witness`、`frame_witness`（含外层帧的拒绝） | 非空性；拒绝的种类原先只由定义给出 |
| 需求例子（CTX-R01、CTX-R07） | 无见证 | `charge_examples`、`bits_eq_none_iff`、`bits_witness` | 审查裁定 |
| 规格层的保持（CTX-R08） | 只有部分操作；`State.Valid` 的说明与 CTX-R08 夸大了规格的证明范围 | `charge_hasDeadline`、`withDeadline_valid`、`enterCommand_valid`、`leaveCommand_valid`、`beginFrame_valid`、`endFrame_valid`、`truncateFrames_valid`、`setFrameCost_valid`、`withDeadline_framesFit`、`enterCommand_framesFit`、`leaveCommand_framesFit` | 审查裁定 |
| `ErrorKind` 没有迭代上限种类 | 引用 `failure_cases`，它只枚举规格自己的 `Failure` | `context-budget` 新增义务 `error-kinds`：`errorKind_cases`（提取出的 25 个种类，没有迭代上限）、`classify_kindOf`、`classify_request_iff`，以及变异 `error-kind-iteration-limit` | 审查裁定 |
| `execute_restores_depth` 的前提 | CTX-R05 写成无条件，前提未记录理由 | CTX-R05 的无条件内容是 `execute_refines` 与 `enter_leave_restores`；`execute_restores_depth` 在内层执行返回所给深度的前提下成立，前提由程序结构按嵌套归纳满足，论证记在义务 `commands-pairing` 与功能文档中 | 范围变更（无条件的说法改为有条件）。范围复核裁定；论证不是证明，`execute_inner` 不被提取 |
| 向量模型 | `models.json` 没有写明受影响的定理 | `vector` 模型的 `used_by` 列出 `context-budget` 中依赖它的定理 | 范围复核裁定 |
| 过时文字 | CTX-R05 的入口写为 `Context::with_command`；第 50 行写义务按 CTX-R01–R09 登记；“规格只约束错误种类与位置”；可信边界段落 | 入口为成对的 `enter_command`、`leave_command`；义务按 CTX-R01–R08 登记，另有 `error-kinds`；位置由精化定理陈述；可信边界按目标登记重写 | 审查与范围复核裁定 |

## 待处理事项

- 除级数求和器（cas/0.5/V04/T01 的目标 `series-summation`）外，各迭代方法循环中结果状态划分的精化（CTX-R09）在 0.5 阶段没有任务承接。原提案写为“各方法循环的精化由对应组件登记，在此之前约束方法循环中这一划分的只有其单元测试与下列回归”，回归指 casxi-cas `docs/api-changes.md` 所列迭代上限改动的回归；初值触限的灵敏度积分（`sensitivityCapped`）等调用点同样没有任务承接（见 [0.5 阶段状态](../../progress/archive/cas-0.5.md) 中 cas/0.5/V01 的未覆盖范围）。
- `command::execute` 前后深度相等（`execute_restores_depth`）以内层执行返回所给深度为前提，该前提由程序结构按嵌套归纳满足，论证记在义务 `commands-pairing` 中，不是证明；`command::execute_inner` 不被提取；没有任务承接（见 [0.5 阶段状态](../../progress/archive/cas-0.5.md) 中 cas/0.5/V01 的未覆盖范围）。
- `inner_stop` 对终点、上限以及步数、拒绝与事件限额之外的停止，报告的消息是 `dynamic fit inner integration incomplete` 后接 `: ` 与停止的 `Debug` 名，偏离规格所定的消息；目标 `result-states` 只证明这一错误的种类与位置。偏差记在 casxi-cas `contract.md` 的 Current deviations；修正代码没有任务承接（见 [0.5 阶段状态](../../progress/archive/cas-0.5.md) 中 cas/0.5/V01/T03 的未覆盖范围）。
- 上一项偏差记在何处尚未决定。casxi-cas 组件审查后的修改把它列入 `contract.md` 的 Current deviations，而 `docs/features/core/errors.md` 仍写明偏差记在该文件，`verification/targets.json` 中义务 `dynamic-fit` 的陈述也写明偏差记在 `docs/features/core/errors.md`，`proof.md` 的 Not proved 另有说明。它作为契约的当前偏差（随之移出 `errors.md`），还是只作为规格层面的说明留在 `proof.md`，由后续规格版本或所有者决定，不默默改动，0.5 阶段没有任务承接。
- 截止之后的超出工作量的界尚未决定。casxi-cas `contract.md` 的 Polling window（Overshoot）与功能文档 `docs/features/core/context.md` 的 Theory 都写为至多 63 次小额计费加一次基本运算；但组件审查指出，大额计费在它所付的工作之前读时钟，截止恰在这次读数之后到达时，这次计费所付的全部工作都在观测到到期之前完成，之后还可有至多 63 次小额计费，所以这个界只在最后一次读时钟的计费只付一次基本运算时成立。规格不覆盖超出量（`specification.md` 中规格不覆盖的条款）。界的取法（例如最后一次读时钟的计费所付的工作、至多 63 次小额计费与正在进行的一次基本运算之和）以及 `context.md` 与契约的对齐，由后续规格版本或所有者决定，0.5 阶段没有任务承接。
- `tests/core/context.rs` 中的 `expired_deadline_takes_priority_over_an_exhausted_budget` 把截止设在 20 ms 之后并解包首次计费，而首次计费读时钟，主机到达这次计费超过 20 ms 时测试失败，不满足契约测试义务 2 与 4 中截止测试不依赖时钟速度的要求。偏差记在 casxi-cas `contract.md` 的 Current deviations；修正测试没有任务承接。
- `tests/environment/user_functions.rs` 中用户函数的 `resources` 测试只有一个触及活动函数的环境限额，它只检查消息含 `active function`，而帧限额与临时量限额的消息都含这一短语，所以至多表明其中之一被触及，不能区分两者，不满足契约测试义务 6。偏差记在 casxi-cas `contract.md` 的 Current deviations 与 `requirements.md` 中 CTX-R06 的 Evidence；补充区分两种限额的测试没有任务承接。

## 实施结果引用

本提案不是预先填写的 PASS。规格、实现、证明与门控的实际结果只在 [0.5 阶段状态](../../progress/archive/cas-0.5.md) 及其执行记录中维护。
