# 2026-10-14 CAS 公开接口清理：约定、可扩展类型与关键字解析

用户要求继续 CAS 0.5.0 开发。cas/0.5/F00/T00 的验收依赖（cas/F40、cas/0.5/F10/T00、cas/0.5/F11/T01）均已完成，代理先写出公开接口约定与迁移说明，再完成只依赖 T00 的 cas/0.5/F00/T02 与 cas/0.5/F00/T04。依赖 cas/0.5/V01/T00 规格的 T01（`Limits` 与 `Context` 参数名）与 T03（迭代上限状态化）未开始。本记录是执行记录；约定正文在 casxi-cas 的 `docs/conventions/public-api.md`，迁移说明在 `docs/api-changes.md`。

## 范围

- 仓库与分支：casxi-cas 的 `refactor/public-api`，基于 `main` 的 `4fdd242`，工作树 `projects/calculator/worktrees/casxi-cas/public-api`。提交 `2c79d47`（T00）、`64c0242`（T02）、`e5c877f`（T04）。用户随后要求自动推进并批准合并所产生的全部 PR；分支推送后经 [PR #14](https://github.com/erthoaers/casxi-cas/pull/14) 以合并提交 `faa5c53` 进入 `main`。仓库没有启用的 PR 检查（性能工作流已手动停用），验收以下述本地收据为准。
- 盘点（以 `main@4fdd242` 为准）：rustdoc 列出 279 个公开条目，其中 112 个枚举只有 `ErrorKind` 标注 `#[non_exhaustive]`；15 个带公开字段的结构体；`Context` 参数约 1,090 处名为 `c`、约 290 处名为 `context`，公开函数中 Context 均为最后一个参数，只有 47 个内部函数把诊断位置或回调放在其后；17 个 `parse` 中 `Rounding` 与 `Property` 返回 `Option`、`Relation` 不带 `Context`；105 个 `storage_cost` 中 101 个为 `pub(crate)`，另有 `pub(super)`、私有和内部类型上的 `pub`，环境的逐值成本另用 `Cost` 结构体；`ErrorKind::IterationLimit` 由带迭代上限参数的 `RealBall`、`ComplexBall` 初等函数产生，`FunctionExpression` 的数值方法与数值矩阵函数已改报状态，但 `LogRootSum` 的包络、模型求值及求值模型的非线性方法会把它作为错误传出。
- T00（约定与迁移说明）：`Context` 参数统一名为 `context` 并位于公开函数最后；迭代上限一律是结果状态，内层计算到达上限由外层结果以自身状态报告，`ErrorKind` 不再有迭代上限；除七个闭合枚举（`Truth`、`Relation`、`Endpoint`、`LimitDirection`、`OdeEventDirection`、`ActiveBound`、`MatrixOrder`，各附注释说明理由）外，公开枚举一律可扩展，库内匹配保持穷尽，仓库内其他 crate（二进制、测试、基准、示例）按外部调用者处理；带公开字段的记录类型可扩展，配置与请求记录提供构造函数与 `with_` 方法；`Limits` 以 `Limits::default().with_max_work(..)` 构造；`parse` 一律返回 `Result` 且 `context` 在最后，固定关键字改为 `FromStr`；存储成本是 crate 内部记账。迁移说明列出 0.5.0 的破坏性变更、改写示例，以及 CLI/REPL 不变的范围：唯一例外是原先以迭代上限错误退出（状态 1）的命令改为输出带状态的结果并以 0 退出。`CONTRIBUTING.md` 指向两页。
- T02（公开类型可扩展）：99 个枚举新增 `#[non_exhaustive]`（宏生成的 5 个敏感度操作数枚举在宏内标注），七个闭合枚举加注释；13 个记录类型标注可扩展，其中 `Request`、`OdeRequest`、`SensitivityRequest`、`DynamicObservations` 新增构造函数，`OdeRequest` 与 `SensitivityRequest` 的可选字段新增 `with_` 方法。二进制、测试、基准、示例与环境文档测试中的 110 处结构体表达式改用构造函数，13 处函数式更新改为构造函数或先复制再赋值，2 处借用临时值的请求改为先绑定局部变量，`tests/certified_roots.rs` 的一处匹配补通配分支。
- T04（`parse` 与成本定位）：`Rounding`、`Property`、`Relation` 改为实现 `FromStr`，错误为不带位置的 `Syntax`，消息与原调用方一致，删除原有的固有 `parse`；8 处调用方改写，3 个新单元测试覆盖往返与拒绝。105 个 `storage_cost` 统一为 `pub(crate) fn storage_cost(&self, ..) -> Result<(usize, usize)>`；环境把 `Value` 换算为自身记账结构的方法改名为 `Value::environment_cost`（`pub(super)`，24 处调用按编译器定位改写），存储成本不进入公开接口。
- 计划同步：T02 的成果由"公开枚举可扩展"扩为"公开枚举与记录类型可扩展"，`Limits` 仍归 T01；本仓库的 [0.5 阶段计划](../../../plans/archive/cas-0.5.md#cas05f00-公开接口的可扩展化与一致性清理) 已相应修改。

## 结果

- 公开条目：rustdoc 的 `all.html` 在 `4fdd242` 与 `e5c877f` 都是 279 个条目；新增的构造函数、`with_` 方法与 `FromStr` 实现不是独立条目，删除的三个 `parse` 是固有方法。rustdoc 警告前后都是原有的 2 条。
- 在 `64c0242` 的干净工作树上 `cargo xtask check` 八步通过，收据为本机 `artifacts/validation/20261014T105103Z/`，debug 与 release 各 494 项、文档测试 8 项，与迁移前相同。首次在未提交状态运行时环境模块的文档测试仍用结构体表达式而失败，改写后通过；失败的那次不作为证据。
- 在 `e5c877f` 的干净工作树上 `cargo xtask check` 八步通过，收据为本机 `artifacts/validation/20261014T110012Z/`，debug 与 release 各 497 项（新增 3 项单元测试）、文档测试 8 项。
- 在 `e5c877f` 的干净工作树上 `validate.py --functional-only` 35 步全部通过且 `source_unchanged` 为真，收据为本机 `artifacts/validation/20261014T110710.773143Z/`；debug 测试 503 项（原 500 项加 3 项新单元测试），包括 debug 与 release 的矩阵 PTY 会话。

## 未覆盖项

- T01（`Limits` 可扩展构造与 `Context` 参数名）与 T03（迭代上限状态化）依赖 cas/0.5/V01/T00 的规格，未开始；迁移说明中对应条目标为 planned。T05 的清理验收在 T01–T04 完成后进行。
- 未同步 Linear。
- 公开接口仍是实验性的；本次只统一约定与类型形状，不改变数学行为。
