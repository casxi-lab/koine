# 2026-10-18 结果状态边界的精化证明

本记录覆盖 cas/0.5/V01/T03（组合与准入登记）：以把内部通道 `Run<T> = Result<T, Halt>` 转成公开结局的边界函数为根，登记证明目标 `result-states`，证明它们精化 [CAS-CTX-001](../../../docs/proposals/cas-context-budget.md) 的结果状态规格 `Casxi.Spec.ResultStates`，并进入 required 门。规格补充部分的审查与本次的生产修正另记在 [CAS-CTX-001 规格与范围审查](2026-10-16-context-spec-review.md#结果状态规格的补充与审查)；本记录是实现审查的记录，与规格审查分开。

## 交付

在 casxi-cas `verify/result-states` 分支完成，起点为 `main@f946630`，共 14 个提交（`148cf63`..`8e15d85`），经 [PR #48](https://github.com/erthoaers/casxi-cas/pull/48) 以合并提交 `b3cb469` 进入 `main`。

- **生产代码**：
  - `148cf63`：为证明提取无循环的边界函数，行为不变：最小范数解的状态 `minimum_norm_status`、根盒认证的结束 `certification_end`、动态拟合的结束 `fit_end`、积分步连续性检查的分类 `continuity_rejects`；`check_output_times` 改为按下标遍历，区间判断不再用 `min` 与 `max`。诊断：这些转换原先写在 `numerical_minimum_norm`、`root_box_evidence`、`fit` 与 `continuous_model` 的函数体内，只能连同各自的循环与求值一起提取，无法让周围的计算保持不透明；`check_output_times` 在循环中携带对前一时刻的借用，`min` 与 `max` 又会引入 `Ord` 的另外两个外部项。
  - `f5650b1`：提取 `fit_end` 时误把它插在 `inner_stop` 的文档注释与函数之间，移回。
  - `4997a22`：灵敏度积分在初值触限时先检查增广系统的容差，再检查输出时刻，与积分本身一致（规格审查的主要意见，见规格审查记录）。
  - 受影响的测试：库测试 249 项（另 12 项忽略），release 下的 nonlinear 199 项（含慢测试）、linear_algebra 137 项、interface 21 项，均通过。
- **证明目标**：`result-states` 以 14 个函数为根提取，`Context::charge` 截断为不透明，消息构造、有理数比较与 `num-bigint` 运算等 33 项为无约束外部项。三个证明模块：
  - `Casxi.Proofs.ResultStates`：抽象函数，`settle`、`evaluation_stop`、`Cap::message`、`From<Error> for Halt`、`halt_status`、`defined`、`matrix_halt`、`minimum_norm_status`、三个错误分类、`certification_end`、`inner_stop`、`fit_end` 与 `invalid` 的精化，以及代码层面的请求上下文规则（CTX-R09）：迭代模型方法与积分把触限的求值报告在外层状态 `innerCap`，返回 `Bounded` 的方法把同一上界的内层上限报告在 `ownCap`。
  - `Casxi.Proofs.ResultStatesTimes`：输出时刻检查是对时刻的循环，比较以“对本次调用的起点、终点与各时刻构成线性序”为前提（`ComparesAs`），扣费可以有任意行为。每次返回都是三种结局之一：全部扣费成功且时刻有序时为 `Ok`；在第一个不合条件的时刻报无效输出时刻，消息由规格消息的 UTF-8 字节构成；或第一个失败扣费的错误原样返回。每种结局另有精确定理；精化定理只假设从给定上下文起每个输出时刻的一次扣费成功。
  - `Casxi.Proofs.ResultStatesModel`：已限定的有理数模型在分母为正时按值比较，因而满足 `ComparesAs`。
- **登记**：9 项义务、42 个登记定理、29 个源码变异；简报要求的五个变异（`settle` 把上限报为错误、`halt_status` 把上限报为其他状态、内层步数上限报为积分失败、认证结束把触限报为错误、输出时刻方向检查互换）均在其中。5 个可信公理模式：Aeneas 的 `Formatter` 类型与四类字符串字面量长度的 `decide +native` 公理。证明的 `trial_domain`、`unresolved`、`in_range`、`invalid` 移出 `verification/legacy.json`。
- **文档**：`docs/features/core/errors.md` 列出定理与未证明部分；数值求值、数值矩阵、模型、局部求根、优化、根盒、拟合、积分与灵敏度九份功能文档写明各自哪些边界已证明。

## 计划调整

按 [跟踪约定](../../../../docs/governance/tracking.md) 中“改变交付范围时先修改计划”的规定，[0.5 阶段计划](../../../plans/archive/cas-0.5.md) 中 cas/0.5/V01/T03 的“必须验证的行为”改为与 [CAS-CTX-001](../../../docs/proposals/cas-context-budget.md) 的 CTX-R09 及本任务的交接简报一致：

- **旧**：迭代上限状态化后的调用者满足结果状态规格；目标进入 required 门并取得收据。
- **新**：迭代上限状态化后，把内部通道转成公开结局的边界函数精化结果状态规格，并在代码层面陈述请求上下文的规则；各方法循环的精化由对应组件承接；目标进入 required 门并取得收据。
- **理由**：CTX-R09 自版本 3 起写明“边界函数……的精化由 cas/0.5/V01/T03 登记，各方法循环的精化由对应组件登记”，交接简报也把方法循环排除在本目标之外；计划原文没有同步。
- **尚未承接的责任**：调用这些边界的方法循环，即 `solve_root`、`RootResult::refine`、`LeastSquaresModel::fit`、`FunctionModel::minimize`、`DynamicFitModel::fit`（含噪声细化）的迭代，ODE 步进，根盒的认证与搜索，`numerical_root` 的二分，以及 `SensitivityModel::integrate` 的初值触限分支。它们都是遗留代码，仍在 casxi-cas 的 `verification/legacy.json` 中，0.5 阶段的计划没有任务承接，保持未验证；纳入证明时由相应组件的 V 任务承接。

## 规格与代码的对应及偏差

- 规格点名而代码没有无循环对应的边界：噪声细化的结束（是循环）；`trialStep` 的转换写在各求解器的循环内，只证明了分类谓词。
- 代码中转换 `Halt` 而不在本目标内的位置：数值求根二分循环中的内联匹配、根盒认证循环中的 `unresolved` 分支、灵敏度积分的初值触限分支（规格写作 `sensitivityCapped`，未证明）。
- `certification_end` 只在“运行不是使根盒未决的错误”的前提下精化 `certifyStep`。`certify` 只对盒的求值与输出、导数的实值求值用 `unresolved` 分类；中心点与角点求值等其他步骤把错误原样传出，未决种类的错误因而使认证失败，这一遗留行为不在本目标内。
- `inner_stop` 的消息由 `format!` 生成，在规格 `integrationIncomplete` 的消息后附加停止原因，记为偏差；`fit_end` 在另一点求值时的消息规格未规定。两者只证明种类与位置。

## 审查与验证

### 实现审查

- **对象**：casxi-cas `8f10e61`。三名审查者分别核对忠实度、覆盖面与可信边界（含 `cargo xtask formal impact --base f946630` 报告的 38 个范围项），复核者逐条反驳，重编全部探针并在生成代码上模拟变异。
- **结论**：REJECT。38 个范围项全部接受（33 个无约束项恰为提取到的外部项，5 个可信模式各有用处，理由中一处字节数 76 应为 75）。主要意见 3 条：
  1. 输出时刻精化的前提 `ChargesSucceed` 要求任何上下文上的扣费都成功；复核者用 `context-budget` 的提取证明真实的 `Context::charge` 使它不可满足，因而该定理对真实运行没有内容。
  2. 首次之后的扣费失败没有约束：一个把后续取消改成成功的变体满足三条输出时刻定理。
  3. 规格规定的两条消息（`missingEvaluation`、`invalidOutputTimes`）没有证明，而文档写成已覆盖。
- 次要意见：`halt_status`、`defined` 的“原样保留”只在抽象层成立；`certification_end` 前提的理由写成了事实，而 `certify` 的中心点与角点求值并不分类；变异的失败清单含不会失败的定理、只靠辅助引理拒绝；错误传递等行为没有变异探测；数值矩阵一句与 `ComparesAs` 的措辞不准；`impact` 不报告不透明截断点（既有工具缺口，在 PR 说明中列出）。`used_by` 一条被驳回。

### 修改与复审

- `76921f2`：删除 `ChargesSucceed`，改为对扣费任意行为的刻画与按调用的前提 `Charged`；任意位置的扣费失败都原样返回；两条消息按 UTF-8 字节证明；新增 `halt_status_keeps`、`defined_keeps`；`fit_end` 不再经由复述代码的辅助引理；认证结束一节写明哪些步骤分类；7 个新变异。此前未审的 `7e6a1cc`（代码层面的请求上下文规则定理与 3 个变异）一并送审。
- **复审**（两名审查者与复核者）：ACCEPT WITH CHANGES。三项主要意见全部解决：复核者证明真实上下文在额度充足、无截止、未取消时满足 `Charged`，额度用尽时不满足；后续扣费的变体与换字面量的副本都被登记陈述否定；`76921f2` 上的单目标运行 `TARGET_VERIFIED`（40 个定理、27 个变异全部被拒绝，收据输入与提交一致）。次要意见 9 条，在 `b0ba8b2` 修正：一处失败清单；返回性一句缺扣费条件；`check_output_times_cases` 第二种结局未指明第一个被拒时刻；`inner_stop` 的消息在规格消息后附加了停止原因，应记为偏差；ivp.md 缺扣费条件；请求上下文规则的义务说明超出所证范围，且引用了仓库中不存在的计划编号；入口方向与循环出口只由未登记的辅助定理覆盖（现登记并各加一个变异）；精化前提的措辞。

### 最终核查

- `b0ba8b2` 的修正经两名审查者与复核者核查：ACCEPT WITH CHANGES，9 条中 8 条解决。复核者证明 `check_output_times_cases` 的三种结局两两互斥，满足六条登记陈述的函数在每个返回结果上都与代码一致；29 个变异在生成代码上逐个模拟，失败的定理与登记的清单一致。剩余 4 条措辞问题（精化前提、返回性一句、`inner_stop` 偏差的写法、“消息只由测试检查”一句）在 `ee7cb82` 修正，经一名未参与审查的代理复核为 ACCEPT。
- 尚存两处可选的小问题，不影响正确性，未改：几处改写后的行宽不齐；errors.md 与模块说明列出精化前提时只写了扣费一项，没有写 `String::from` 返回（义务说明中有）。
- 规格补充的 4 条次要修正另经复核，`8e15d85` 改正对应关系一节的措辞，见规格审查记录。
- 审查原始结果保存在本机交接目录 `handoff/2026-10-16-context-spec/rs-impl-review.json`、`rs-impl-change-check.json` 与 `rs-impl-final-check.json`，不入库。

### 门

- 单目标运行：`76921f2` 上 `cargo xtask formal run --target result-states` 为 `TARGET_VERIFIED`（40 个定理、27 个变异全部被拒绝，收据 `20261018T082008Z`），复审核对了收据的输入与该提交一致。
- 完整检查：干净工作树上的最终提交 `8e15d85` 上 `cargo xtask check --slow` 九步通过，debug 与 release 各 1,153 项（含慢测试），文档测试 10 项；证明门 `REQUIRED_TARGETS_VERIFIED`，包含全部登记规格与 `prime-field`、`function-registry`、`context-budget`、`univariate-arithmetic`、`result-states` 五个目标，79 个变异全部被拒绝；`cargo xtask formal receipt` 判定收据为 `CURRENT`。收据为本机 `projects/calculator/worktrees/casxi-cas/verify-result-states/artifacts/validation/20261018T104309Z/`（证明门 `artifacts/formal/runs/20261018T105137Z/`）。
- 第一次正式运行因封存的工具目录多出两个 cargo 缓存标记文件而判为 TOOL_FAILURE。两个文件是本任务早先一版试提取脚本把 `CARGO_HOME` 指向工具目录时写入的；经用户批准删除后，工具目录与封存一致（`cargo xtask formal tools` 复核通过）。
- PR 说明中写明：`formal impact` 不报告不透明截断点，本目标截断了 `Context::charge`，与 `prime-field`、`univariate-arithmetic` 相同。

## 状态

- cas/0.5/V01/T03：COMPLETE / QUALIFIED。通过条件按调整后的计划：边界函数精化结果状态规格，代码层面陈述请求上下文的规则，目标进入 required 门并取得收据。未覆盖：见“规格与代码的对应及偏差”与“计划调整”中尚未承接的方法循环。
- 随之结案的任务与里程碑见 [0.5 阶段状态](../../archive/cas-0.5.md)；未同步 Linear。
