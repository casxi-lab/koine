# 2026-10-15 CAS `Limits` 与 `Context` 可扩展化、迭代上限改为结果状态

用户要求按提案 [CAS-CTX-001](../../../docs/proposals/cas-context-budget.md) 实现 cas/0.5/F00/T01 与 cas/0.5/F00/T03（`src/context.rs`、`src/command.rs` 与用户函数解释器的接口改动），再做 cas/0.5/V01/T01–T03 的提取与精化证明，并批准在完整检查（含证明门）通过后自动合并所产生的 PR。本记录覆盖 F00/T01 与 F00/T03；V01 的提取与证明另行记录。

## cas/0.5/F00/T01：`Limits` 与 `Context` 的可扩展化

经 casxi-cas [PR #30](https://github.com/erthoaers/casxi-cas/pull/30) 以合并提交 `79f2281` 进入 `main`，分三个提交：

- `3206bc5` 可证明设计：取消标志与时钟改由私有观测者经 `&mut self` 逐次读取（`Observer::cancelled`、`Observer::reached`），额度不足时仍先再读一次时钟；带闭包的 `with_command` 拆为成对的 `enter_command` 与 `leave_command`，`command::execute` 无论成败都调用后者；计费、调用帧与临时量核算中的 `Option::filter`、`is_some_and`、`map_or`、`get_or_insert_with`、迭代器 `fold` 与切片区间迭代改写为 `match` 与索引循环。行为不变。
- `5ae0139` `Limits` 标注 `#[non_exhaustive]`，24 个字段各有 `#[must_use]` 的 `with_<字段>` 方法，默认值不变；测试、基准与示例中的 467 处结构体表达式由脚本改写为构造方法链，一处带注释的手改。
- `5572469` 参数名统一：1,089 个参数、92 个闭包参数与 2 个结构体字段由 `c` 改名为 `context`。签名只在函数体未使用 `context` 时改名，函数体内的引用按编译器报告的解析位置替换，闭包参数先临时标注 `&mut Context` 由编译器确认类型；与改名前逐词元比较，除 `c` 改为 `context`（8,668 处）和格式化外没有其他差异。
- 验证：`5572469` 的干净工作树上 `cargo xtask check` 九步（含证明门）通过，debug 与 release 各 883 项、4 项慢测试按约定忽略、文档测试 8 项，收据为本机 `projects/calculator/worktrees/casxi-cas/feature-carve/artifacts/validation/20261014T204606Z/`。`docs/api-changes.md`、约定的偏差表与 `cas.core.context` 功能文档同步。

后续 V01 的提取发现 `leave_command` 在深度为 0 时会因减法溢出而 panic，违反 CTX-R08；改为饱和减法并补回归测试，随 V01 的 PR 交付。

## cas/0.5/F00/T03：迭代上限改为结果状态

经 casxi-cas [PR #41](https://github.com/erthoaers/casxi-cas/pull/41) 以合并提交 `52d4cb1` 进入 `main`。

- 设计：四个代理分组梳理 `ErrorKind::IterationLimit` 的全部产生、传播与匹配位置及命令行表现，三个代理分别从最少改动、统一表示与可证明性给出方案，评审代理逐项对照代码打分并综合。待决问题中，用户 2026-10-14 决定：可能缺值的 21 个访问器改为 `Option`；根盒搜索遇到证书求值触限时继续搜索其他盒；环境中触限的点求值绑定为新值 `Value::IterationLimit`；两处与 `IterationLimit` 无关的既有内层上限偏差（动态拟合把内层步数、拒绝、事件上限与噪声细化上限报为积分失败；`numerical_minimum_norm` 把伪逆的迭代上限报为精度不足）在本任务一并修正。其余按约定决定：约定中“内层上限”规则补一句“与方法自身上限同一选项字段的上限是同一状态”，以保持 `approx`、`nroot`、`nquad` 与 `nmat-*` 的输出不变；内核现有的优先级特性保留，留待后续任务。
- 规格先行：`verification/Casxi/Spec/ResultStates.lean`（`35351c1`）写出结果的划分（请求限额、取消与截止是错误，方法或其选项的上限是状态，内层上限作为外层结果的状态传播，同一选项字段的上限是同一状态）与按方法族的新旧一一对应，含可达性见证；两名审查者独立审查提出 16 条意见，其中 7 条重要意见归并为 4 个缺陷并修正（`eb92b29`）。合并 `main` 时增加与 `Casxi.Spec.Context` 的 `liftInner` 相衔接的定理。
- 实现：公开类型 `Bounded<T>`（`Complete`、`IterationLimit`）；17 个带迭代上界的 `RealBall`、`ComplexBall` 内核与 `LogRootSum::enclosure`、`phase_enclosure` 返回 `Result<Bounded<_>>`（`6b79b8a`）；crate 内部以 `Halt`/`Run` 通道携带上限，且没有转回 `Error` 的转换，求值顺序、错误优先级与工作量计费与 0.4 相同。模型求值与结果上的点求值同样返回 `Bounded`（合计 29 个签名）；求解、积分与动态拟合在首次触限时以 `NonlinearStop::EvaluationLimit` 或 `OdeStop::EvaluationLimit` 结束并保留最后接受的点或步，根盒以 `RootBoxReason::EvaluationLimit` 报告，根盒搜索把触限的盒作为终端叶并报告 `evaluation_limited()`（`dabd573`）；两处既有偏差改为 `NonlinearStop::IntegrationLimit` 与迭代上限状态（`ee157a1`、`dabd573`）。`ErrorKind::IterationLimit` 删除。
- 命令行：按 `docs/api-changes.md` 允许的唯一例外，原先报迭代错误并以 1 退出的命令改为打印带状态的结果并以 0 退出；新增 25 个命令行用例固定每个改变的输出（`51bac81` 等）。`docs/api-changes.md` 给出全部改变的签名与访问器、按方法族的新旧对照与迁移示例；约定的偏差表清空后删除。
- 审查：三名审查者分别核对每条旧错误路径的映射、公开接口与文档、测试与形式化登记，共 12 处问题全部修正（`ead3056`、`271f120`、`b0b8b7e`），其中补测了起点、新接受点与停滞后重算三处触限的部分求值状态。
- 验证：每个提交在干净工作树上通过 `cargo xtask check`；与 `main@ceb17b9` 合并后的 `4ec15a2` 上 `cargo xtask check --slow` 九步通过，debug 与 release 各 1,051 项（含慢测试）、文档测试 9 项，证明门 `REQUIRED_TARGETS_VERIFIED`（含 `Casxi.Spec.ResultStates`），收据为本机 `projects/calculator/worktrees/casxi-cas/iteration-states/artifacts/validation/20261015T215430Z/`。

## 未覆盖项

- 边界辅助函数 `settle`、`halt_status`、`defined`、`matrix_halt`、`evaluation_stop`、`check_output_times` 与 `Cap::message` 已有规格，尚无精化证明；调用者满足结果状态规格的证明属于 cas/0.5/V01/T03。
- cas/0.5/F00/T05 的清理验收未做。
- 未同步 Linear。
