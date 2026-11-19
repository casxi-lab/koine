# 2026-10-15 请求上下文的提取与精化证明

用户要求在 cas/0.5/F00/T01 与 cas/0.5/F00/T03 之后，按提案 [CAS-CTX-001](../../../docs/proposals/cas-context-budget.md) 做 cas/0.5/V01/T01–T03 的提取与精化证明，并批准在完整检查（含证明门）通过后自动合并所产生的 PR。本记录覆盖 cas/0.5/V01/T01（提取资格）与 cas/0.5/V01/T02（精化证明）；接口改动见 [`Limits` 与 `Context` 可扩展化、迭代上限改为结果状态](2026-10-15-context-interface-and-result-states.md)，cas/0.5/V01/T03 另行记录。

## 交付

经 casxi-cas [PR #44](https://github.com/erthoaers/casxi-cas/pull/44) 以合并提交 `bda63ec` 进入 `main`，分五个提交。中途两次因用量上限中断，续作从未提交的工作继续，没有重做。

- `61979e2` 登记目标 `context-budget`：以 `src/context.rs` 的 15 个入口与 `Error::new` 为根，观测者的 `Observer::cancelled` 与 `Observer::reached` 不透明，时钟、原子标志与消息构造为无约束外部项。Aeneas 对 `Vec::pop` 与 `Vec::truncate` 没有模型，目标的外部声明（`verification/externals/Context`）用已有资格比较的 `Casxi.Models.Vector` 定义它们，该模型改为可被生成代码导入的 Lean 模块。`Casxi.Proofs.Context` 给出生成的 `Context` 到规格状态的抽象，以及一次计费读取哪些观测、如何组成规格的观测。提取发现 `leave_command` 在深度为 0 时减法溢出而 panic，违反 CTX-R08，改为饱和减法并补回归测试（`src/context/command_tests.rs`）。
- `e8fbec9` 计费：`Context::charge` 与 `charge_work` 对任意上下文、64 位计费量、位置与不透明观测者的任意行为精化规格的 `charge`。每次返回都恰好按 `chargeReadings` 的顺序读取观测；取消先于到期、到期先于额度耗尽，`u64` 求和溢出时同样成立；额度耗尽路径在有截止时再读一次时钟；只有观测者、工作量与轮询状态改变。`b9de487` 只澄清第二次读时钟的条件，定理不变。
- `e30b65d` 命令与调用帧：`enter_command` 先计费 1 再检查 `min(max_parse_depth, 8)`，允许的命令离开后恢复深度；`command::execute` 以 `execute_inner` 为截断点提取，被拒绝的命令不执行也不离开，其余情况无论内层成败都离开。帧的开始、结束、截断、成本设置与临时量检查各自精化规格，并保持核算不变量 `Valid` 与帧不变量 `FramesFit`。
- `64e9470` 审查后的修改：`Context::default` 与 `CancellationToken::default` 改为手写，使命令行使用的构造函数也有证明；五个帧定理需要 `usize` 为 64 位（提案的支持配置），`src/lib.rs` 以 `compile_error!` 拒绝其他指针宽度，`docs/api-changes.md` 增加“Supported targets”。
- 结果：18 个提取根，21 项义务、70 个登记定理，19 个源码变异全部被拒绝，其中包括提案要求的五个（取消改在截止之后检查、去掉耗尽前的第二次读时钟、轮询常量改为 65、命令深度上限去掉 `min`、帧成本检查去掉外层帧）。`docs/features/core/context.md` 与 `errors.md` 列出定理、已证明的义务、可信边界与未证明部分，`docs/formal-verification.md` 补充 `models` 字段的说明。
- 范围：`cargo xtask formal impact --base 52d4cb1` 报告 13 个无约束项（格式化、`String::from(&str)`、`Arc`、由模型定义的两个 `Vec` 操作、经 `execute_inner` 到达的不透明环境类型、原子量与 `Instant`）与 9 个可信公理（Aeneas 的 `Formatter` 声明，以及错误消息字符串长度的 `decide +native` 公理）。

## 审查与验证

- 三名审查代理分别核对规格忠实度、覆盖面与可信边界，提出 5 处问题，均在 `64e9470` 中修正。这次审查是实现审查；规格本身的独立审查与范围项的独立复核在 [CAS-CTX-001 规格与范围审查](2026-10-16-context-spec-review.md) 中进行。
- 与 `main@164b544` 合并后的干净提交 `a7774ad` 上，`cargo xtask check --slow` 九步通过：debug 与 release 各 1,151 项（含慢测试），文档测试 9 项；证明门 `REQUIRED_TARGETS_VERIFIED`，包含全部登记规格与 `prime-field`、`function-registry`、`univariate-arithmetic`、`context-budget` 四个目标。收据为本机 `projects/calculator/worktrees/casxi-cas/verify-context/artifacts/validation/20261016T040902Z/`。

## 状态

- cas/0.5/V01/T01 与 cas/0.5/V01/T02 的交付物已完成，验证结果 PASS。两者经 cas/0.5/V01/T00 与 cas/0.5/F00/T01 间接依赖 cas/0.5/V00/T04，后者未结案，因此记为 IN PROGRESS / PASS。
- 未覆盖：迭代上限状态化后的调用者满足结果状态规格（cas/0.5/V01/T03）；CTX-R09 尚无精化义务。
- 未同步 Linear。
