# CAS-CTX-001：请求预算的证明准入

- 稳定提案 ID / 规格版本：`CAS-CTX-001` / 3；修改语义时递增版本并描述差异。版本 3（2026-10-17）回应版本 2 的独立规格审查（拒绝）与范围复核（修改后批准）：CTX-R09 改为与代码一致，迭代方法的错误或是某次计费报告的请求失败，或是方法自身求值报告的错误，到达上限从不是错误也从不引起错误；`iterate` 推广为每次迭代可计费多次并可报告自身错误，结果由四条与运行绑定的充要定理刻画并被它们唯一确定；内层上限的同字段例外写入需求；补齐第二次读时钟、命令与帧的刻画与见证、按次计费的读取谓词与限定后的 64 次窗口、`ErrorKind` 的形式依据、规格层的不变量保持与需求例子的见证，并更正过时文字与可信边界。差异与理由见 [版本 3 的差异](#版本-3-的差异)。版本 2（2026-10-15）补上计划对 cas/0.5/V01/T00 要求而版本 1 缺少的两部分：调用帧与临时量核算的上界（CTX-R06 的不变量 `FramesFit`），以及迭代上限作为结果状态的划分（新增 CTX-R09）；版本 1 的陈述均未改变。
- 责任仓库 / 支持配置：casxi-cas；64 位主机，一个请求在一个线程上顺序使用上下文，取消标志可由其他线程设置、只作为观测处理。
- 对应 CAP / 功能任务 / 证明任务：功能 `cas.core.context`（不单独对应 CAP）；功能任务 cas/0.5/F00/T00（本提案引起的接口变化写入约定与迁移说明）与 cas/0.5/F00/T01（实现）；证明任务 cas/0.5/V01/T00–T03。本提案同时是 cas/0.5/V00/T04 要求走通提案、规格、实现与证明全流程的首个提案。
- 提案工作状态：IN PROGRESS（版本 2 的规格经独立审查被拒绝，版本 3 的规格待独立再审；实现已随 cas/0.5/F00/T01 合入，`context-budget` 的精化已合入，CTX-R09 的代码精化属于 cas/0.5/V01/T03）；证明与功能验收状态只维护在 [0.5 阶段状态](../../progress/projects/cas-0.5.md)。
- 需求依据 / 相关接口 / 既有行为：casxi-cas 功能文档 `docs/features/core/context.md`（功能 ID `cas.core.context`）记录的既有语义与 `src/context.rs` 的 crate 内部入口；cas/0.5/F00 的接口清理；[ADR-0010](../decisions/0010-cas-foundations-and-formal-verification.md)。把既有功能纳入源码证明，不扩大其历史功能验收。
- 流程依据：[CAS 证明驱动开发规范](../governance/cas-proof-development.md) 与 [CAS 形式化验证契约](../architecture/cas-formal-verification.md)；证明工程、固定工具与门见 casxi-cas 的 `docs/formal-verification.md` 与 `verification/toolchain.json`。

## 用户可观察的需求

| 需求 ID | 可观察行为和判断标准 | 正例 / 反例 | 真实执行入口 | 证明义务 / required target | 运行验证 |
| --- | --- | --- | --- | --- | --- |
| CTX-R01 | 计费在未观测到取消、未观测到截止且已用工作量加本次计费不超过 `max_work` 时成功，工作量恰好增加本次计费量；任何失败都不改变工作量；工作量永不超过 `max_work`。对全部 `u64` 输入成立，包括 `checked_add` 的溢出边界，以 u64 位宽陈述 | 正例：上限 10 时先计 4 再计 6 成功；反例：已用 8 再计 3 失败且仍为 8 | `Context::charge_work`、crate 内部的 `charge` | 规格 `charge_success_adds`、`charge_failure_keeps_work`、`charge_work_bounded`、`charge_valid`，例子见证 `charge_examples`；精化定理由 cas/0.5/V01/T02 登记在目标 `context-budget` | `tests/core/context.rs` 的 ex1、ex2 与 `boundaries` |
| CTX-R02 | 错误优先级：先读取消，观测到即 `Cancelled`；否则有截止且已观测到到期即 `DeadlineExceeded`；否则额度不足时，若有截止且轮询未发现到期，先再读一次时钟，到期则 `DeadlineExceeded` 并记下到期，否则 `ResourceLimit`。错误种类由规格约束；错误携带调用者给出的位置由精化定理陈述（`Reports` 要求 `e.span = span`），规格不建模位置；消息文本不在规格内 | 正例：取消后零计费报 `Cancelled`，到期后的首次计费报 `DeadlineExceeded`，有截止而额度不足时第二次读数到期报 `DeadlineExceeded`；反例：无截止且额度不足只报 `ResourceLimit`，第二次读数未到期也只报 `ResourceLimit` | 同上 | 规格 `charge_cancelled_first`、`charge_expiry_final`、`charge_without_deadline`、`charge_exhausted_with_deadline`、`charge_fails_somewhere`、`charge_exhausted_with_deadline_witness`；精化定理同上 | ex3、ex4 与 `properties` 的优先级用例 |
| CTX-R03 | 时钟读取点：在观测到到期之前，未观测到取消的计费在设置截止后的首次计费、每个零计费检查点与每个不小于 64 单位的计费时先读时钟，并在报告额度耗尽之前再读一次；每次计费所做的读数由读取谓词 `clockReadings` 给出，计费只参考这些读数。截止已设置且未观测到到期时，通过取消检查而不读时钟的连续计费至多 63 次，即任意连续 64 次这样的计费至少读一次时钟；观测到取消的计费不读时钟，也不计入。观测到的到期在再次设置截止（`with_deadline`）之前是终局，之后不再读时钟。每次读取的结果任意 | 正例：设置截止后的首次计费无论大小都读时钟；反例：两次读取之间最多 63 次通过取消检查的计费不读时钟，读时钟后 63 次小额计费加 1 次观测到取消的计费共 64 次都不读时钟，因此窗口只计通过取消检查的计费 | 同上，以及 `with_deadline` | 规格 `withDeadline_reads_clock`、`poll_unread_spends_credit`、`poll_read_resets_credit`、`charge_expiry_final`、`charge_exhausted_with_deadline`、`clockReadings`、`charge_consults_readings`、`charge_credit`、`unread_window`、`unread_window_valid`、`window_needs_qualifier`；读取次数与位置由精化定理以观测序列陈述（`chargeReadings`） | `src/context/deadline_tests.rs` 的注入时钟进度表 |
| CTX-R04 | 每次计费都读取消标志；不陈述跨线程可见的延迟 | 正例：ex3 中克隆令牌的取消在下一次计费被观测 | 同上 | 观测作为规格输入；`charge_cancelled_first` 对全部观测序列成立 | ex3 |
| CTX-R05 | 进入嵌套计算命令先计费 1，计费失败即报告该失败；计费成功后检查嵌套深度小于 `min(max_parse_depth, 8)`，通过则深度加一，否则 `ResourceLimit` 且深度不变；离开后深度恢复为进入前的值，不论命令本身成功与否 | 正例：深度 0 时进入成功；反例：深度达到上限时拒绝且深度不变 | `Context::enter_command` 与 `Context::leave_command`，由命令执行入口 `command::execute` 成对调用 | 规格 `enterCommand_bounded`、`enterCommand_eq_none_iff`、`enterCommand_success`、`enterCommand_failure_keeps_depth`、`enterCommand_witness`；精化中无条件的内容是 `execute_refines`（被拒绝的命令不运行也不离开，被接纳的命令运行后离开）与 `enter_leave_restores`（接纳后离开恢复深度）；`execute_restores_depth`（执行前后深度相等）以内层执行返回所给深度为前提，该前提由程序结构按嵌套归纳满足，论证记在义务 `commands-pairing` 与功能文档中，不是证明 | 命令功能的 `resources` 用例 |
| CTX-R06 | 开始用户调用帧先计费 1，再检查帧数小于 `min(max_call_depth, 64)`，成功压入零成本帧；结束弹出；截断到给定帧数；设置当前帧成本先计费 1，再检查新成本与外层各帧的饱和和不超过节点与字节上限，通过才写入；检查临时量同理。失败不改帧表。饱和和按 `usize` 位宽陈述 | 正例：帧数达到上限时拒绝；反例：帧成本超过上限时帧表不变，单独可容的成本与外层帧合计超限时同样被拒绝 | `begin_call_frame`、`end_call_frame`、`truncate_call_frames`、`set_call_frame_cost`、`check_call_temporary`，调用者为用户函数解释器 | 规格 `beginFrame_bounded`、`beginFrame_eq_none_iff`、`beginFrame_success`、`beginFrame_failure_keeps_frames`、`setFrameCost_failure_keeps_frames`、`setFrameCost_success_writes`、`setFrameCost_eq_none_iff`，见证 `frame_witness`（接纳与到达上限的拒绝、成本写入最内层帧、成本 $(3,0)$ 单独可容而与外层帧 $(3,0)$ 合计超过节点上限 5 时被拒绝且帧表不变）；核算上界：不变量 `FramesFit`（全部活动帧成本的饱和和不超过上限）由 `initial_framesFit` 建立，被 `charge_framesFit`、`beginFrame_framesFit`、`endFrame_framesFit`、`truncateFrames_framesFit`、`setFrameCost_framesFit` 保持；临时量 `checkTemporary_fits`、`checkTemporary_eq_none_iff`（成本在 `usize` 位宽内时为充要条件）；精化定理同上 | 用户函数功能的 `resources` 用例 |
| CTX-R07 | `bits(b)` 在 `b ≤ max_integer_bits` 时成功，否则 `ResourceLimit` | 正例：`b = max_integer_bits` 成功；反例：多一位拒绝 | `Context::bits` | 规格 `bits`、`bits_eq_none_iff`、见证 `bits_witness`；精化定理同上 | 整数功能的 `resources` 用例 |
| CTX-R09 | 迭代上限是结果状态：属于方法或其选项的迭代上限（如 `Precision::max_iterations`、`NonlinearOptions::max_iterations`、`OdeOptions` 的步数上限）到达时返回 `Ok` 与对应状态，从不是错误，也从不引起错误。迭代方法的错误只有两类：某次计费报告的请求失败（额度耗尽为 `ResourceLimit`，取消与截止为 `Cancelled` 与 `DeadlineExceeded`），或方法自身的求值报告的错误（非法输入、定义域、不可判定、不支持的值等；求值不经计费检查的请求限额，如整数位数，按该检查的种类报告）；自身错误可以在循环内、在已经计费之后出现。内层计算到达自己的上限时，外层把它报告为自己结果的状态，不变成错误：内层上限与外层某个自身上限由同一选项字段约束时，补救相同，报告为该自身上限的状态；由其他字段约束时，报告为不同于每个自身上限的状态。`ErrorKind` 没有迭代上限种类 | 正例：数到 3 的方法在上限 10 内完成、在上限 2 时以上限状态返回；每次迭代计费两次、在迭代值 2 处报告定义域错误的方法，上限 2 时以上限状态返回，上限 3 时第三次迭代在计费之后报告自身错误；反例：额度 2 的请求在第三次计费时以 `ResourceLimit` 失败，额度 4 时第二次迭代的第二次计费失败且工作量仍为 4，第一次迭代的第二次计费观测到取消时以 `Cancelled` 失败；把到达上限报告为错误、把请求失败报告为自身错误的变体违反 `characterised_iff` | 各迭代方法（数值求值的保护位循环、非线性求解、ODE 步进与数值矩阵函数），由 cas/0.5/F00/T03 统一 | 规格 `Casxi.Spec.Context` 的形状 `Iteration`、`Step`、`Step.ofPure`、`Run`、`iterate`、`trace`、`Run.report`；与运行绑定的刻画 `iterate_failed_iff`（请求失败当且仅当运行的某次计费在之前的计费都成功后失败，结束于该计费之后的状态）、`iterate_ownError_iff`（自身错误当且仅当某次迭代在运行至此的计费都成功后报告它）、`iterate_done_iff`、`iterate_capped_iff`（上限状态当且仅当每次计费都成功、全部 $\mathit{cap}$ 次迭代都继续），`characterised_iff`（四条刻画只对 `iterate` 成立），`iterate_err`、`iterate_no_err`（无请求失败且无自身错误则无错误）、`iterate_no_err_without_deadline`、`iterate_zero`、`iterate_raise`、`iterate_preserves`、`iterate_work_bounded`，单次计费的特例 `ofPure_err`、`ofPure_no_ownError`，见证 `iterate_witness`、`iterate_ownError_witness`、`trace_witness`；内层上限 `liftInner`、`liftInner_capped`、`liftInner_capped_ownField`、`liftInner_ne_ownCap`、`liftInner_state_iff`、`liftInner_error_iff`、`liftInner_ownError_iff`、`liftInner_witness`，按选项字段区分两种情形的是 `Casxi.Spec.ResultStates` 的 `ContextState`、`contextState_liftInner`、`CapRule.report_ownCap`、`CapRule.report_innerCap`、`bounded_capRule`、`numeric_capRule`；`failure_cases`；`ErrorKind` 没有迭代上限种类由 `context-budget` 的 `errorKind_cases`、`classify_kindOf`、`classify_request_iff`（义务 `error-kinds`，变异 `error-kind-iteration-limit`）陈述。这些形式尚未与迭代方法的代码连接：边界函数（`settle`、`evaluation_stop`、`halt_status`、`matrix_halt`、`inner_stop` 等）对 `Casxi.Spec.ResultStates` 的精化由 cas/0.5/V01/T03 登记，各方法循环的精化由对应组件登记；在此之前约束代码中这一划分的只有这些函数的单元测试与下列回归 | `docs/api-changes.md` 所列迭代上限改动的回归 |
| CTX-R08 | 上述操作在全部类型可表示的输入上返回，不因算术溢出或索引失败而 panic | 不适用 | 整个提取调用闭包 | Aeneas 外层 `Result` 为 `ok`；不以有效状态前提缩小输入域，除非该前提由构造函数建立并被所有操作保持：规格层 `initial_valid`，`charge_valid`、`withDeadline_valid`、`enterCommand_valid`、`leaveCommand_valid`、`beginFrame_valid`、`endFrame_valid`、`truncateFrames_valid`、`setFrameCost_valid`、`iterate_preserves`，`FramesFit` 另由 `withDeadline_framesFit`、`enterCommand_framesFit`、`leaveCommand_framesFit` 与 CTX-R06 所列定理保持；代码层由 `context-budget` 的义务 `accounting-invariant` 与 `frames-invariant` 陈述 | 全部回归 |

活性、时间与性能要求不适用：上下文只做记账，不保证抢占、CPU 时间或内存上限（功能文档的限制部分）。

## 独立规格与设计

规格位于 casxi-cas 的 `verification/Casxi/Spec/Context.lean`，登记在 `verification/targets.json` 的 `specifications` 中，由每次门运行构建并做公理审计（只允许 Lean 标准公理）。它从功能文档与上表写出，不由实现反推。

- 状态：限额、工作量、是否有截止、是否已观测到到期、剩余的小额计费次数（轮询余量）、命令深度与帧成本表。初始状态工作量为 0、余量为 0；设置截止把余量清零并撤销已观测的到期。不变量 `Valid`：工作量不超过 `max_work`、`max_work` 可由 u64 表示、余量小于 64；由构造建立（`initial_valid`）并被每个操作保持（见 CTX-R08）。
- 输入：每次计费的观测是取消标志与至多两次时钟读数，每次读数的值任意；读取谓词 `clockReadings` 给出一次计费实际做的读数（先读取消；未观测到取消时，`readsClock` 成立则先读时钟；有截止、轮询未发现到期且额度不足时再读一次），计费只参考这些读数（`charge_consults_readings`）。计费量与限额量化全部自然数，位宽前提只出现在不变量与饱和和中。
- 操作：`charge`、`bits`、`enterCommand`/`leaveCommand`、`beginFrame`/`endFrame`/`truncateFrames`、`checkTemporary`/`setFrameCost`，各自给出结果与新状态。迭代方法的通用形状 `iterate`：一次迭代（`Iteration`）是它依次做的计费，以及这些计费都成功后的结论：继续到新的迭代值、给出结果或报告方法自身的错误；形状描述只经计费查询上下文的方法，迭代的计费与结论只由迭代值（以及运行中不变的限额与帧）决定，不依赖工作量、轮询状态或观测，除了计费是否成功。运行至多 $\mathit{cap}$ 次迭代，每次计费使用运行的下一个观测，第一个失败的计费结束运行；结果为完成、到达上限、请求失败与自身错误四者之一，`Run.report` 把它们报告为完整答案、上限状态与错误（请求失败与自身错误以 `Failure ⊕ ε` 区分）。内层运行由 `liftInner` 报告：与外层某个自身上限同字段时上限为 `ownCap`，否则为 `innerCap`，错误保持原样。
- 已证明的性质：计费不使工作量越过上限；成功恰好加计费量；失败不改工作量；观测到取消时最先报告且不改状态；观测到的到期在再次设置截止之前为终局；无截止时结果只由工作量决定；有截止而额度不足时先再读时钟，到期报告并记下到期，否则报告额度耗尽；计费只改变工作量与截止轮询状态，并保持是否有截止；未读时钟的计费只能是 1 至 63 单位且消耗一个轮询余量，读时钟后余量重置为 63，截止已设置且未观测到到期时通过取消检查的连续未读计费不超过余量，自有效状态起不超过 63 次；设置截止后的首次计费读时钟；命令进入、帧开始与帧成本写入的成功各有充要条件，成功与失败后的状态都被确定；帧开始成功时帧数不超过上限；被拒绝的帧成本不改帧表；每个操作保持 `Valid`；全部活动帧成本的饱和和始终不超过节点与字节上限，被接纳的临时量与全部活动帧一起不超过上限；迭代方法的运行以请求失败结束当且仅当某次计费失败，以自身错误结束当且仅当某次迭代在计费都成功后报告它，以上限状态结束当且仅当全部计费成功且全部迭代继续，这四条刻画唯一确定 `iterate`；没有请求失败也没有自身错误时不报告错误；提高上限只让停在上限的运行继续；运行不越过工作量上限并保持限额、帧表与不变量；同字段的内层上限在外层是自身上限的状态 `ownCap`，其他字段的是 `innerCap`，都不是错误；以及计费成功与三种失败、第二次读时钟的两种结果、命令与帧的接纳与拒绝、需求例子、迭代的完成、上限、请求失败与自身错误各自可达的见证。
- 精化关系：生成定义的状态（`Context` 结构）到规格状态的映射把 `deadline_charges` 映为余量、`deadline_passed` 映为已观测到期、`call_frames` 映为帧表；观测由不透明的观测者读取方法提供，对每条观测序列陈述精化定理；错误的位置只在精化定理中陈述。
- 可信边界：以目标 `context-budget` 的登记为准。`Error::new` 已被证明（`error_new_spec`），不是可信项。无约束声明 13 项：消息构造（`format!`、`String::from`、两个 `Display::fmt`、`must_use`）、`Arc`、`Atomic` 与 `Align1`、`Instant`、`Environment` 与 `Evaluation` 两个类型，以及由向量模型定义的 `Vec::pop` 与 `Vec::truncate`；向量模型 `Casxi.Models.Vector` 是登记的库模型，依赖它的定理记在 `verification/models.json` 的 `used_by` 中。不透明截断：观测者的 `cancelled` 与 `reached`、`Limits::default`、`CancellationToken::default`、`command::execute_inner`，以及类型 `Environment` 与 `Evaluation`；定理对它们的任意行为成立，其中 `execute_restores_depth` 另需 CTX-R05 所述前提。可信公理 9 项：Aeneas 的 `core::fmt::Formatter` 声明，以及八个入口中 Aeneas 以 `decide +native` 证明字符串字面量长度的公理，理由逐项登记在目标的 `trusted_axioms` 中。`check_call_temporary_refines`、`check_call_temporary_fits`、`set_call_frame_cost_refines`、`set_call_frame_cost_success_fits` 与 `set_call_frame_cost_framesFit` 以 64 位主机（`System.Platform.numBits = 64`）为前提，该前提由 `src/lib.rs` 在非 64 位目标上的 `compile_error!` 满足。版本 2 提到的观测者模型 `Casxi.Models.Observation` 不被任何 Context 证明模块引用，不属于本目标的边界。

## 版本 3 的差异

版本 3 回应版本 2 的独立规格审查与范围复核（[审查记录](../../progress/history/cas/2026-10-16-context-spec-review.md)）。下表列出相对版本 2 的语义变化；版本 1 的陈述均未改变。新增前提、缩小输入域、减弱结论或删除义务的条目标为“范围变更”，与其理由一起独立复核。

| 项 | 版本 2 | 版本 3 | 理由 |
| --- | --- | --- | --- |
| CTX-R09 的需求文字 | 错误只来自请求；非法输入与定义域错误在第一次迭代之前报告 | 错误或是某次计费报告的请求失败，或是方法自身求值报告的错误，后者可在循环内、计费之后出现；删去“在第一次迭代之前”一句；到达上限从不引起错误 | 版本 2 与代码不符：`solve_root` 的循环（`root_iterations`）每次先计费再求 Jacobian，求值错误经 `evaluation_stop` 原样返回；审查重现了 $\sqrt{x}$ 在 1 处上限 0 为上限状态、上限 1 与 2 为定义域错误。这是需求的更正 |
| 迭代形状 | `Step β α := β → β ⊕ α`，每次迭代先计费固定量 `amount`，步不能计费也不能报错；`Run` 与 `Outcome` 只有完成、上限、请求失败三种；观测按迭代编号 | `Iteration ε β α`（计费列表与结论），`Step ε β α := β → Iteration ε β α`；`Run` 增加 `ownError`，`Outcome.err` 携带 `Failure ⊕ ε`；观测按计费编号；版本 2 的方法是 `Step.ofPure amount f`，其中两种编号一致 | 审查证明版本 2 的 `iterate` 在无截止、无取消且额度足够时从不报错，不能表示 CTX-R09 所说的方法。推广扩大了适用域 |
| 形状的适用范围 | 未说明 | 形状只描述只经计费查询上下文的方法：迭代的计费与结论由迭代值决定（限额与帧在运行中不变，步可以依赖它们），不依赖工作量、轮询状态或观测，除了计费是否成功；先检查后判上限的循环（如 `solve_root` 检查最后一次更新后的点）是比更新多一次迭代的运行 | 范围变更（显式的适用条件）。版本 2 的纯函数步是更窄的特例，所以相对版本 2 没有缩小；写出来是为了让精化时逐个方法核对。库中按剩余工作量选择路径的代码（有理矩阵消元的保护路径）不是迭代方法 |
| `iterate_err` | 蕴含：报告 `.err f` 则存在某个状态与观测使一次计费失败，结论与运行无关；把到达上限报告为错误的变体也满足它 | 充要：报告请求失败 `f` 当且仅当运行的计费序列在某处以 `f` 失败；报告自身错误 `e` 当且仅当计费全部成功且某次可达迭代的结论是 `e` | 加强。版本 2 的结论在单次计费的特例中由 `ofPure_err` 原样给出 |
| 与运行绑定的刻画 | 无 | `iterate_failed_iff`、`iterate_ownError_iff`、`iterate_done_iff`、`iterate_capped_iff`（各自给出结束状态），`characterised_iff`、`iterate_no_err`、`iterate_no_err_without_deadline`、`iterate_raise`，以及 `iterate_eq_trace`、`iterate_state`、`chargeAll`、`trace`、`after`、`reached` 的引理 | 审查要求结论与运行绑定并杀死把上限报告为错误、把请求失败报告为自身错误的变体；`characterised_iff` 证明任何不同于 `iterate` 的函数至少违反四条刻画之一 |
| `iterate_zero`、`iterate_preserves`、`iterate_work_bounded`、`iterate_witness`、`failure_cases` | 版本 2 的形状 | 陈述文字不变而适用于推广的形状；`iterate_witness` 的方法写为 `Step.ofPure 1 …`，额度失败报告为 `.err (.inl .resourceLimit)`；新增见证 `iterate_ownError_witness`、`trace_witness` | 只随形状改变类型，不减弱 |
| 内层上限 | 提案：内层上限从不报告为外层自己的上限；模块在版本 2 之后只在注释中加入同字段例外，未记录也未审查；`liftInner` 没有字段参数，没有定义产生 `ownCap`，`liftInner_ne_ownCap` 按构造成立 | 需求写入同字段例外：与外层某个自身上限同一选项字段约束的内层上限，报告为该自身上限的状态。`liftInner ownField` 以布尔参数表示是否同字段，为真时上限为 `ownCap`（`liftInner_capped_ownField`），`liftInner_ne_ownCap` 限于假；`Casxi.Spec.ResultStates.contextState_liftInner` 证明参数恰为“存在同字段的自身上限”时，`liftInner` 报告的状态就是 `ContextState` 判定的状态；`CapRule.report_innerCap` 改用 `liftInner false`，含义不变 | 范围变更（减弱结论）：版本 2 文字中“不报告为外层自己的上限”对同字段的内层上限不再成立。理由是补救相同（提高同一字段）；代码一致：`settle` 把每个 `Cap` 映为 `Bounded::IterationLimit`，`halt_status` 把级数上限映为 `NumericStatus::IterationLimit`，`docs/conventions/public-api.md` 写明了这一例外 |
| 第二次读时钟（CTX-R02、CTX-R03） | 只由定义约束；删去该读数的变体保持全部定理 | `charge_exhausted_with_deadline` 与两种结果的见证 | 审查裁定 |
| 64 次窗口（CTX-R03） | 需求文字为“任意连续 64 次计费至少一次”，规格只有逐步引理，读取协议只在证明模块（`chargeReadings`）中定义 | 读取谓词 `clockReadings`、`charge_consults_readings`、`charge_credit`、`Unread`、`unread_window`、`unread_window_valid`、`window_needs_qualifier`；需求、功能文档、`with_deadline` 的文档注释与 `poll_unread_spends_credit` 的说明限定为“截止已设置且未观测到到期时通过取消检查的计费” | 范围变更（需求文字减弱）：原文字面为假，读时钟后 63 次小额计费加 1 次观测到取消的计费共 64 次都不读时钟（`window_needs_qualifier`）。限定后的界是定理 |
| “到期为终局” | 无条件 | 在再次设置截止之前是终局 | `withDeadline` 撤销已观测的到期，版本 1 的定义即如此；只改文字（`State.expired` 与 `charge` 的说明、CTX-R03、功能文档、`src/context.rs` 的注释） |
| 命令与帧（CTX-R05、CTX-R06） | 只有成功后或失败后的条件性定理，一律拒绝的规格也满足 | `enterCommand_eq_none_iff`、`enterCommand_success`、`enterCommand_failure_keeps_depth`、`beginFrame_eq_none_iff`、`beginFrame_success`、`beginFrame_failure_keeps_frames`、`setFrameCost_success_writes`、`setFrameCost_eq_none_iff`；见证 `enterCommand_witness`、`frame_witness`（含外层帧的拒绝） | 非空性 |
| 需求例子（CTX-R01、CTX-R07） | 无见证 | `charge_examples`、`bits_eq_none_iff`、`bits_witness` | 审查裁定 |
| 规格层的保持（CTX-R08） | 只有部分操作；`State.Valid` 的说明与 CTX-R08 夸大了规格的证明范围 | `charge_hasDeadline`、`withDeadline_valid`、`enterCommand_valid`、`leaveCommand_valid`、`beginFrame_valid`、`endFrame_valid`、`truncateFrames_valid`、`setFrameCost_valid`、`withDeadline_framesFit`、`enterCommand_framesFit`、`leaveCommand_framesFit` | 审查裁定 |
| `ErrorKind` 没有迭代上限种类 | 引用 `failure_cases`，它只枚举规格自己的 `Failure` | `context-budget` 新增义务 `error-kinds`：`errorKind_cases`（提取出的 25 个种类，没有迭代上限）、`classify_kindOf`、`classify_request_iff`，以及变异 `error-kind-iteration-limit` | 审查裁定 |
| `execute_restores_depth` 的前提 | CTX-R05 写成无条件，前提未记录理由 | CTX-R05 的无条件内容是 `execute_refines` 与 `enter_leave_restores`；`execute_restores_depth` 在内层执行返回所给深度的前提下成立，前提由程序结构按嵌套归纳满足，论证记在义务 `commands-pairing` 与功能文档中 | 范围复核裁定；论证不是证明，`execute_inner` 不被提取 |
| 向量模型 | `models.json` 没有写明受影响的定理 | `vector` 模型的 `used_by` 列出 `context-budget` 中依赖它的定理 | 范围复核裁定 |
| 过时文字 | CTX-R05 的入口写为 `Context::with_command`；第 50 行写义务按 CTX-R01–R09 登记；“规格只约束错误种类与位置”；可信边界段落 | 入口为成对的 `enter_command`、`leave_command`；义务按 CTX-R01–R08 登记，另有 `error-kinds`；位置由精化定理陈述；可信边界按目标登记重写 | 审查与范围复核裁定 |

## 可证明设计

资格回归给出了现有结构的三个实际诊断，按契约属于“实际诊断表明必要”的生产结构调整，由 cas/0.5/F00/T01 实现：

1. **观测**：无参的 `Instant::now()` 与经共享引用的原子读取在生成定义中是常量，一次计费中的两次读时钟会被合并。改为由上下文持有的观测字段经 `&mut self` 读取取消与时钟；提取时该字段类型与读取方法不透明，模型为观测序列。生产实现仍读真实时钟与原子标志，行为不变。
2. **嵌套命令**：`with_command(f: impl FnOnce(&mut Self) -> Result<T>)` 的生成定义不能类型检查。改为成对的进入与离开方法，由唯一调用者 `command::execute` 显式调用，保证失败路径同样离开。
3. **组合子**：`Option::filter`、`Option::is_some_and`、迭代器的 `fold` 与切片区间迭代改写为 `match` 与索引循环，避免依赖无库模型的标准库函数。

错误消息经 `format!` 构造，格式化保持为无约束声明；规格只约束错误种类，错误携带的位置由精化定理陈述。`Box<Vec<_>>` 的惰性分配保留。

## 依赖、变更与证明方案

- 影响闭包：`src/context.rs`、`src/error.rs`；调用者 `src/command.rs`（命令进入与离开）与 `src/environment/user/machine.rs`（调用帧）。公开接口不变；命令的进入与离开方法为 crate 内部方法，不属于公开接口。
- 证明目标：在 casxi-cas 的 `verification/targets.json` 新增 `context-budget`，以上述函数为提取根，观测字段的读取方法为不透明截断；义务按 CTX-R01–R08 登记，另有 `ErrorKind` 的义务 `error-kinds`，CTX-R09 其余形式的代码义务属于各迭代方法的目标（见 CTX-R09 行）；精化定理把生成定义与规格连接，并以观测序列量化。变异负例至少包括：取消改为在截止之后检查、去掉耗尽前的第二次读时钟、轮询常量改为 65、命令深度上限去掉 `min`、帧成本检查去掉外层帧，以及给 `ErrorKind` 加一个迭代上限种类。
- 证明完成后，这些函数从遗留清单移出；`Context::charge` 不再作为其他目标的无约束声明出现时，相关定理的前提相应收窄。
- 规格或定理陈述的改变按规范做语义审查；删除义务、缩小输入域、新增前提或扩大可信边界作为范围变更独立评审。

## 验收与修复规则

- 规格审查与实现审查分开记录；规格先于 cas/0.5/F00/T01 的实现评审。
- 功能验收沿用 cas/0.5/F00/T05 的回归、终端交互与资源边界；形式化验收要求 `context-budget` 进入 required 门并取得收据，变异负例全部被拒绝，公理审计只含标准公理、登记的无约束声明与经审查的可信项。
- 证明揭示实现违反本提案时修复生产代码并保留回归；工具问题修工具，不弱化规格。本地门、干净主机与 CI 分别记录。

## 实施结果引用

本提案不是预先填写的 PASS。规格、实现、证明与门控的实际结果只在 [0.5 阶段状态](../../progress/projects/cas-0.5.md) 及其执行记录中维护。
