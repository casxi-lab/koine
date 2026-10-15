# CAS-CTX-001：请求预算的证明准入

- 稳定提案 ID / 规格版本：`CAS-CTX-001` / 2；修改语义时递增版本并描述差异。版本 2（2026-10-15）补上计划对 cas/0.5/V01/T00 要求而版本 1 缺少的两部分：调用帧与临时量核算的上界（CTX-R06 的不变量 `FramesFit`），以及迭代上限作为结果状态的划分（新增 CTX-R09）；版本 1 的陈述均未改变。
- 责任仓库 / 支持配置：casxi-cas；64 位主机，一个请求在一个线程上顺序使用上下文，取消标志可由其他线程设置、只作为观测处理。
- 对应 CAP / 功能任务 / 证明任务：功能 `cas.core.context`（不单独对应 CAP）；功能任务 cas/0.5/F00/T00（本提案引起的接口变化写入约定与迁移说明）与 cas/0.5/F00/T01（实现）；证明任务 cas/0.5/V01/T00–T03。本提案同时是 cas/0.5/V00/T04 要求走通提案、规格、实现与证明全流程的首个提案。
- 提案工作状态：IN PROGRESS（提案与独立规格已交付，可证明设计待实现）；证明与功能验收状态只维护在 [0.5 阶段状态](../../progress/projects/cas-0.5.md)。
- 需求依据 / 相关接口 / 既有行为：casxi-cas 功能文档 `docs/features/core/context.md`（功能 ID `cas.core.context`）记录的既有语义与 `src/context.rs` 的 crate 内部入口；cas/0.5/F00 的接口清理；[ADR-0010](../decisions/0010-cas-foundations-and-formal-verification.md)。把既有功能纳入源码证明，不扩大其历史功能验收。
- 流程依据：[CAS 证明驱动开发规范](../governance/cas-proof-development.md) 与 [CAS 形式化验证契约](../architecture/cas-formal-verification.md)；证明工程、固定工具与门见 casxi-cas 的 `docs/formal-verification.md` 与 `verification/toolchain.json`。

## 用户可观察的需求

| 需求 ID | 可观察行为和判断标准 | 正例 / 反例 | 真实执行入口 | 证明义务 / required target | 运行验证 |
| --- | --- | --- | --- | --- | --- |
| CTX-R01 | 计费在未观测到取消、未观测到截止且已用工作量加本次计费不超过 `max_work` 时成功，工作量恰好增加本次计费量；任何失败都不改变工作量；工作量永不超过 `max_work`。对全部 `u64` 输入成立，包括 `checked_add` 的溢出边界，以 u64 位宽陈述 | 正例：上限 10 时先计 4 再计 6 成功；反例：已用 8 再计 3 失败且仍为 8 | `Context::charge_work`、crate 内部的 `charge` | 规格 `charge_success_adds`、`charge_failure_keeps_work`、`charge_work_bounded`、`charge_valid`；精化定理由 cas/0.5/V01/T02 登记在目标 `context-budget` | `tests/core/context.rs` 的 ex1、ex2 与 `boundaries` |
| CTX-R02 | 错误优先级：先读取消，观测到即 `Cancelled`；否则有截止且已观测到到期即 `DeadlineExceeded`；否则额度不足时，若有截止先再读一次时钟，到期则 `DeadlineExceeded`，否则 `ResourceLimit`。错误携带调用者给出的位置；消息文本不在规格内 | 正例：取消后零计费报 `Cancelled`，到期后的首次计费报 `DeadlineExceeded`；反例：无截止且额度不足只报 `ResourceLimit` | 同上 | 规格 `charge_cancelled_first`、`charge_expiry_final`、`charge_without_deadline`、`charge_fails_somewhere`；精化定理同上 | ex3、ex4 与 `properties` 的优先级用例 |
| CTX-R03 | 时钟读取点：设置截止后的首次计费、每个零计费检查点、每个不小于 64 单位的计费之前、任意连续 64 次计费至少一次，以及报告额度耗尽之前。观测到的到期对该上下文是终局，之后不再读时钟。每次读取的结果任意 | 正例：设置截止后的首次计费无论大小都读时钟；反例：两次读取之间最多 63 次小额计费不读时钟 | 同上，以及 `with_deadline` | 规格 `withDeadline_reads_clock`、`poll_unread_spends_credit`、`poll_read_resets_credit`、`charge_expiry_final`；读取次数与位置由精化定理以观测序列陈述 | `src/context/deadline_tests.rs` 的注入时钟进度表 |
| CTX-R04 | 每次计费都读取消标志；不陈述跨线程可见的延迟 | 正例：ex3 中克隆令牌的取消在下一次计费被观测 | 同上 | 观测作为规格输入；`charge_cancelled_first` 对全部观测序列成立 | ex3 |
| CTX-R05 | 进入嵌套计算命令先计费 1，再检查嵌套深度小于 `min(max_parse_depth, 8)`，成功后深度加一；离开后深度恢复为进入前的值，不论命令本身成功与否 | 正例：深度 0 时进入成功；反例：深度达到上限时拒绝且深度不变 | 命令编译的入口（现为 `Context::with_command`） | 规格 `enterCommand_bounded`；成功与失败两条路径都恢复深度由精化定理陈述 | 命令功能的 `resources` 用例 |
| CTX-R06 | 开始用户调用帧先计费 1，再检查帧数小于 `min(max_call_depth, 64)`，成功压入零成本帧；结束弹出；截断到给定帧数；设置当前帧成本先计费 1，再检查新成本与外层各帧的饱和和不超过节点与字节上限，通过才写入；检查临时量同理。失败不改帧表。饱和和按 `usize` 位宽陈述 | 正例：帧数达到上限时拒绝；反例：帧成本超过上限时帧表不变 | `begin_call_frame`、`end_call_frame`、`truncate_call_frames`、`set_call_frame_cost`、`check_call_temporary`，调用者为用户函数解释器 | 规格 `beginFrame_bounded`、`setFrameCost_failure_keeps_frames`；核算上界：不变量 `FramesFit`（全部活动帧成本的饱和和不超过上限）由 `initial_framesFit` 建立，被 `charge_framesFit`、`beginFrame_framesFit`、`endFrame_framesFit`、`truncateFrames_framesFit`、`setFrameCost_framesFit` 保持；临时量 `checkTemporary_fits`、`checkTemporary_eq_none_iff`（成本在 `usize` 位宽内时为充要条件）；精化定理同上 | 用户函数功能的 `resources` 用例 |
| CTX-R07 | `bits(b)` 在 `b ≤ max_integer_bits` 时成功，否则 `ResourceLimit` | 正例：`b = max_integer_bits` 成功；反例：多一位拒绝 | `Context::bits` | 规格 `bits`；精化定理同上 | 整数功能的 `resources` 用例 |
| CTX-R09 | 迭代上限是结果状态：属于方法或其选项的迭代上限（如 `Precision::max_iterations`、`NonlinearOptions::max_iterations`、`OdeOptions` 的步数上限）到达时返回 `Ok` 与对应状态，从不是错误；错误只来自请求：额度耗尽为 `ResourceLimit`，取消与截止为 `Cancelled` 与 `DeadlineExceeded`；内层计算到达自己的上限时，外层把它报告为自己结果的状态，既不变成错误，也不报告为外层自己的上限；`ErrorKind` 没有迭代上限种类 | 正例：数到 3 的方法在上限 10 内完成、在上限 2 时以上限状态返回；反例：额度 2 的请求在第三次计费时以 `ResourceLimit` 失败 | 各迭代方法（数值求值的保护位循环、非线性求解、ODE 步进与数值矩阵函数），由 cas/0.5/F00/T03 统一 | 规格 `Run`、`iterate`、`Run.report`、`iterate_zero`、`iterate_err`（错误只来自计费）、`iterate_preserves`、`iterate_work_bounded`、`liftInner_capped`、`liftInner_ne_ownCap`、`liftInner_error_iff`、`failure_cases`、`iterate_witness`；各方法的精化由 cas/0.5/V01/T03 与对应组件登记 | `docs/api-changes.md` 所列迭代上限改动的回归 |
| CTX-R08 | 上述操作在全部类型可表示的输入上返回，不因算术溢出或索引失败而 panic | 不适用 | 整个提取调用闭包 | Aeneas 外层 `Result` 为 `ok`；不以有效状态前提缩小输入域，除非该前提由构造函数建立并被所有操作保持（规格 `initial_valid`、`charge_valid`） | 全部回归 |

活性、时间与性能要求不适用：上下文只做记账，不保证抢占、CPU 时间或内存上限（功能文档的限制部分）。

## 独立规格与设计

规格位于 casxi-cas 的 `verification/Casxi/Spec/Context.lean`，登记在 `verification/targets.json` 的 `specifications` 中，由每次门运行构建并做公理审计（只允许 Lean 标准公理）。它从功能文档与上表写出，不由实现反推。

- 状态：限额、工作量、是否有截止、是否已观测到到期、剩余的小额计费次数（轮询余量）、命令深度与帧成本表。初始状态工作量为 0、余量为 0；设置截止把余量清零并撤销已观测的到期。不变量 `Valid`：工作量不超过 `max_work`、`max_work` 可由 u64 表示、余量小于 64；由构造建立（`initial_valid`）并被计费保持（`charge_valid`）。
- 输入：每次计费的观测是取消标志与至多两次时钟读数，每次读数的值任意；计费量与限额量化全部自然数，位宽前提只出现在不变量与饱和和中。
- 操作：`charge`、`bits`、`enterCommand`/`leaveCommand`、`beginFrame`/`endFrame`/`truncateFrames`、`checkTemporary`/`setFrameCost`，各自给出结果与新状态；迭代方法的通用形状 `iterate`：至多 $\mathit{cap}$ 次迭代，每次先以该次的观测计费，再执行一步（继续或给出结果），结果为完成、到达上限或计费失败三者之一，`Run.report` 把它们分别报告为完整答案、上限状态与错误。
- 已证明的性质：计费不使工作量越过上限；成功恰好加计费量；失败不改工作量；观测到取消时最先报告且不改状态；观测到的到期为终局；无截止时结果只由工作量决定；计费只改变工作量与截止轮询状态；未读时钟的计费只能是 1 至 63 单位且消耗一个轮询余量，读时钟后余量重置为 63；设置截止后的首次计费读时钟；命令进入成功时深度不超过上限且离开恢复；帧开始成功时帧数不超过上限；被拒绝的帧成本不改帧表；全部活动帧成本的饱和和始终不超过节点与字节上限，被接纳的临时量与全部活动帧一起不超过上限；迭代方法的错误只来自某次计费的失败，到达自己的上限是状态，运行不越过工作量上限并保持限额、帧表与不变量，内层上限在外层是 `innerCap` 状态而不是错误或外层自己的上限；以及计费成功与三种失败、迭代的完成、上限与失败各自可达的见证。
- 精化关系：生成定义的状态（`Context` 结构）到规格状态的映射把 `deadline_charges` 映为余量、`deadline_passed` 映为已观测到期、`call_frames` 映为帧表；观测由不透明的观测者读取方法提供，对每条观测序列陈述精化定理。
- 可信边界：`Error::new` 与 `format!` 的格式化保持为无约束声明；观测者模型（`verification/Casxi/Models/Observation.lean`）为可信项。

## 可证明设计

资格回归给出了现有结构的三个实际诊断，按契约属于“实际诊断表明必要”的生产结构调整，由 cas/0.5/F00/T01 实现：

1. **观测**：无参的 `Instant::now()` 与经共享引用的原子读取在生成定义中是常量，一次计费中的两次读时钟会被合并。改为由上下文持有的观测字段经 `&mut self` 读取取消与时钟；提取时该字段类型与读取方法不透明，模型为观测序列。生产实现仍读真实时钟与原子标志，行为不变。
2. **嵌套命令**：`with_command(f: impl FnOnce(&mut Self) -> Result<T>)` 的生成定义不能类型检查。改为成对的进入与离开方法，由唯一调用者 `command::execute` 显式调用，保证失败路径同样离开。
3. **组合子**：`Option::filter`、`Option::is_some_and`、迭代器的 `fold` 与切片区间迭代改写为 `match` 与索引循环，避免依赖无库模型的标准库函数。

错误消息经 `format!` 构造，格式化保持为无约束声明；规格只约束错误种类与位置。`Box<Vec<_>>` 的惰性分配保留。

## 依赖、变更与证明方案

- 影响闭包：`src/context.rs`、`src/error.rs`；调用者 `src/command.rs`（命令进入与离开）与 `src/environment/user/machine.rs`（调用帧）。公开接口不变；`with_command` 为 crate 内部方法，不属于公开接口。
- 证明目标：在 casxi-cas 的 `verification/targets.json` 新增 `context-budget`，以上述函数为提取根，观测字段的读取方法为不透明截断；义务按 CTX-R01–R09 登记，精化定理把生成定义与规格连接，并以观测序列量化。变异负例至少包括：取消改为在截止之后检查、去掉耗尽前的第二次读时钟、轮询常量改为 65、命令深度上限去掉 `min`、帧成本检查去掉外层帧。
- 证明完成后，这些函数从遗留清单移出；`Context::charge` 不再作为其他目标的无约束声明出现时，相关定理的前提相应收窄。
- 规格或定理陈述的改变按规范做语义审查；删除义务、缩小输入域、新增前提或扩大可信边界作为范围变更独立评审。

## 验收与修复规则

- 规格审查与实现审查分开记录；规格先于 cas/0.5/F00/T01 的实现评审。
- 功能验收沿用 cas/0.5/F00/T05 的回归、终端交互与资源边界；形式化验收要求 `context-budget` 进入 required 门并取得收据，变异负例全部被拒绝，公理审计只含标准公理、登记的无约束声明与经审查的可信项。
- 证明揭示实现违反本提案时修复生产代码并保留回归；工具问题修工具，不弱化规格。本地门、干净主机与 CI 分别记录。

## 实施结果引用

本提案不是预先填写的 PASS。规格、实现、证明与门控的实际结果只在 [0.5 阶段状态](../../progress/projects/cas-0.5.md) 及其执行记录中维护。
