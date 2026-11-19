# 2026-10-27 CAS 完整检查加速第二轮第一批：按 Lean 的声明范围归属变异的错误，被杀与超时的工具判为工具失败（`declaration_at`、A3）

本批是完整检查加速第二轮（[规划记录](2026-10-27-check-speed-round2-plan.md)）的第一批，在 casxi-cas 的一条叠放分支上实现两项正确性修正：变异构建中的错误改按 Lean 自己记录的声明范围归属到定理（规划中的 `declaration_at` 一项），以及被信号杀掉、超时或中止的工具运行一律判为工具失败、中止时仍写出收据（A3）。两项都不提速：前者使每个目标多一次 `lake env lean`，后者是之后并行化（A7、A8、B2、B4）与结论复用（C5）的前提。

改动的是 cas/0.5/V00/T03 建立的 required 门（[计划](../../../plans/archive/cas-0.5.md#cas05v00-形式化工程与准入流程)），按 2026-10-27 决定 9（检查加速）作为执行记录登记，不新建任务，cas/0.5/V00/T03 的状态不变。代码、测试与 `docs/formal-verification.md` 的改动在 casxi-cas，按其约定用英文、不含计划编号。

- 日期/时区：2026-10-27（America/Los_Angeles）。
- Task / Milestone：cas/0.5/V00/T03 建立的 required 门；不对应新的计划任务。
- 工作状态：COMPLETE（2026-11-02 补做 A3 的故障注入之后，按负责人 2026-11-01 的决定由 IN PROGRESS 改为 COMPLETE，见 [A3 的故障注入（2026-11-02 补做）](#a3-的故障注入2026-11-02-补做)）。原文：IN PROGRESS。已经 casxi-cas PR #61 合并，第一段修复的复核已补做（ACCEPT）；未满足的是 A3 完成标准中的故障注入：合并前没有补做，负责人也没有接受以单元测试代替。
- 验证结果：QUALIFIED（完整检查通过；A3 的故障注入于 2026-11-02 在较新的 runner `746f8bf` 上补做，两次都符合通过标准）。原文：QUALIFIED（完整检查通过；A3 故障注入 NOT RUN）。顶端 `96acdc6` 的完整检查九步通过，门为 `REQUIRED_TARGETS_VERIFIED`，与基线的比较没有未解释的差异；规划要求的两次手工故障注入为 NOT RUN，见 [与规划的差异](#与规划的差异)。
- 依据：规划记录中 [负责人决定](2026-10-27-check-speed-round2-plan.md#负责人决定)、`declaration_at` 与 A3 两节的改动范围、验证方法与通过标准，以及 [完整检查的策略](2026-10-27-check-speed-round2-plan.md#完整检查的策略)；第一轮 [执行记录](2026-10-26-formal-mutant-builds.md) 的 [已知后续问题](2026-10-26-formal-mutant-builds.md#已知后续问题)。

## 范围

| 仓库 | 工作树与分支 | 提交 | 合并 |
| --- | --- | --- | --- |
| casxi-cas | `worktrees/casxi-cas/formal-declaration-ranges`；叠放分支 `fix/formal-declaration-ranges`（自 `main@bac5410`）→ `fix/formal-tool-failures`（叠在 `8a109ff` 上），顶端 `96acdc6` | 17 个，见 [提交](#提交) | [PR #61](https://github.com/erthoaers/casxi-cas/pull/61)，合并提交 `d8839e0` |
| 本仓库 | `worktrees/casxi-build/formal-declaration-ranges`、`docs/cas-formal-declaration-ranges`（自 `main@b672542`） | 本记录、[工作区](../../../../progress/WORKSPACE.md) 一行，以及 [0.5 阶段状态](../../archive/cas-0.5.md) 中的链接、本批 PR 的一句与“下一步”第 8 项 | 经本仓库 PR 合并 |

其余说明：

- 方式：两段各由作者代理实现，每段由独立审查者审查，见 [审查](#审查)。A3 一段的修复交复核者审查，复核意见的修复再经末轮审查，都为 ACCEPT；`declaration_at` 一段的审查 ACCEPT 之后，作者的四个修复提交在 A3 叠上之后、顶端完整检查运行期间才交复核，也为 ACCEPT，见 [与规划的差异](#与规划的差异)。审查者在所审的 head 上重跑测试与 Clippy（`declaration_at` 的审查、A3 的审查与复核另跑文档检查，末轮审查与第一段修复的复核没有跑），在 `git archive` 取出的副本上对新代码做变异测试，不改工作树。代理开工前先查 `git status` 与 `git log`。重任务（`cargo test`、Clippy、`cargo xtask formal run`、`cargo xtask check`、Lean 探针）都经项目组 `artifacts/casxi-cas/locks/heavy.sh` 限流（v1，SHA-256 `4c5a07a90b040926855f9b366090809d82265c2adc41937160041eec61876549`），形式化命令使用固定安装 `artifacts/casxi-cas/formal-tools/20261014T120000Z`。有四次运行（`declaration_at` 一段的第一次审查、A3 的第一次实现与第一次审查、A3 第一轮修复的第一次运行）中途中断、没有结论，按原任务重跑，以重跑的结果为准。
- 材料：设计笔记 `artifacts/casxi-cas/scratch/check-speed/plan2/d1-declaration-at.md`（`declaration_at`）与 `u1-gate-code.md`（A3 等）；各轮作者与审查的日志、脚本与变异测试在 `artifacts/casxi-cas/scratch/check-speed/batch1/` 的 `ranges/`、`review-r1-adv/`、`review-r1-fix/`、`tools/`、`review-tools-r1/`、`review-tools-r1-fix/`、`recheck/`（含 `author-fix/`）、`last-review/` 与 `seg1-tail/`（第一段修复的复核）；完整检查的总日志是同目录的 `full-check-96acdc6.log`，事实摘录与两份收据的 SHA-256 在 `full-check-facts.md` 与 `full-check-hashes.txt`，检查期间的负载采样在 `load-sample-20261027T204356Z.txt`，12 个目标上的 V3、V4 输出在 `ranges/v3v4-full-96acdc6.{out,json}`；比较脚本 `compare_gate.py`、其输入 `batch1-changed-status-96acdc6.txt` 与输出 `batch1-full-96acdc6.out` 在 `artifacts/casxi-cas/scratch/check-speed/compare/`。这些都在本机项目组目录下，不入库。
- 合并：按负责人授权，完整检查通过后由代理自行合并自己的 PR。检查结束时 `origin/main` 仍为 `bac5410`，分支不需要变基，完整检查也不需要重跑。PR #61 用 `gh pr merge 61 --merge --match-head-commit 96acdc6a37075f8314bbb675f919970b13eaf871` 以合并提交的方式合并（不压缩、不变基）；合并提交 `d8839e0` 的两个父提交为 `bac5410` 与 `96acdc6`，树与 `96acdc6` 的树 `1285aaa` 相同，即完整检查所检查的树。

## 负责人决定

本批实现的负责人决定（编号与原文见规划记录的 [负责人决定](2026-10-27-check-speed-round2-plan.md#负责人决定)）：

- **2026-10-26 决定 5（检查加速）**：先修 `declaration_at`。第一段 `fix/formal-declaration-ranges` 即此项；它必须在 C5 之前合并，复用库不能用错误归属的结论播种。
- **2026-10-26 决定 7（检查加速）**：次序为 `declaration_at` → A3、A5、A6、B1、A4 → A7/A8、B2–B4 → C5。A3 是第二组的第一项，叠在 `declaration_at` 之上，不改变次序；第二组其余各项是第二批。
- **2026-10-26 决定 3（检查加速）**：完整检查只在已评审、下一个要合并的 head 上启动，迭代用 `--target`；叠放分支只从顶端开一个 PR，只在顶端跑完整检查。本批的迭代都是目标运行与 `cargo test -p xtask`，完整检查只在顶端 `96acdc6` 上跑了一次（`main` 在检查期间没有前进，不需重跑）。启动时两段的审查、A3 的复核与末轮审查都已 ACCEPT，但第一段的四个修复提交（`5cf61d1`–`8a109ff`）还没有复核，所以启动时这个 head 并未全部经过评审，见 [与规划的差异](#与规划的差异)。复核在完整检查运行期间补做，结论 ACCEPT，5 项次要意见都留作后续问题，不要求改代码，所以不重跑；合并的 head 就是检查过的 `96acdc6`。
- **2026-10-27 决定 9（检查加速）**：`declaration_at`、A3 与第一轮一样作为执行记录登记在 cas/0.5/V00/T03 之下，不新建任务。

规划的 [未决事项](2026-10-27-check-speed-round2-plan.md#未决事项) 第 1 项列出的 `declaration_at` 细节，本批按设计的建议实施，评审时可推翻：只在声明范围之外出错的变异记为 ACCEPTED 并记录 `unattributed_errors`（而不是 INCONCLUSIVE，两者都使门失败）；基础轮失败的消息给位置而不是定理名；不另加登记载入时的静态规则“`fails` 是义务定理的子集”，只在门中检查；两个新字段在 `schema` 1 下增量加入；基础轮也把证明模块中的警告算作证明失败。第 2 项（A3 的时限与模型向量生成器保留的环境变量）由实现定下，见下文；其中低优先级运行下的时限仍待定。2026-10-27 决定 8（检查加速）（带复用的完整检查可作为合并证据）此时尚不适用：门还没有复用，本批以不复用的完整检查为合并证据。

## 提交

`fix/formal-tool-failures` 在 `bac5410` 之上共 17 个提交，只改 `xtask/src/formal/{extract,lean,process,qualify,run,toolchain}.rs` 与 `docs/formal-verification.md`（7 个文件，增 3,181 行、删 574 行）；不改源码、登记、模型、证明与资格用例。

| 段 | 提交 | 标题 | 内容 |
| --- | --- | --- | --- |
| 1 | `1c4f0f9` | refactor(formal): keep the column of errors in the proof modules | `confined_errors` 返回证明模块中错误的 `(模块, 行, 列)`；判定仍只用行号 |
| 1 | `ec82ef1` | fix(formal): count mutant errors against Lean's declaration ranges | 范围打印程序与 `Ranges`、守卫、按范围的判定、登记一致性、基础轮按位置分类；删去 `declaration_at` 与 `failing_theorems`；收据的 `declaration_ranges` 与 `unattributed_errors`；文档 |
| 1 | `5cf61d1` | test(formal): pin the range printer and nested ranges at one start | 打印程序的测试比较整段源码；同起点的嵌套范围（审查意见 1、3） |
| 1 | `9605a3c` | test(formal): decide a mutant's verdict by the column of an error | 列号决定结论的判定测试（意见 2） |
| 1 | `c7bd079` | fix(formal): count warnings in the proof modules as proof failures | 基础轮把证明模块中的警告算作证明失败，消息同时列出警告；文档写明导入处的错误也是证明失败（意见 4 的一部分） |
| 1 | `8a109ff` | docs(formal): limit the full declaration range to declaration commands | 完整范围只对声明命令成立，宏与派生实例的范围更窄；失败表加“变异点名的不是证明模块的顶层定理”（意见 5） |
| 2 | `4b69ea0` | feat(formal): stop tool runs at a time limit and record how they end | `run_logged` 加时限，区分退出码、信号与超时，记录 `timeout_seconds`、`signal`、`timed_out`；超时杀进程树；两个输出流写文件，日志字节不变 |
| 2 | `7367f81` | fix(formal): count killed and timed-out tools as tool failures | 各调用处被杀或超时都判为工具失败；Lean 的 128 加信号、Cargo 的 `(signal: N`、Charon 以 255 退出；ill-typed 构建另要求 Lake 状态 1、Lean 以 1 退出 |
| 2 | `41f2c58` | fix(formal): write a receipt when a run stops on an error | 中止时写出带 `aborted` 的不完整 `TOOL_FAILURE` 收据；资格回归的收据也有 `aborted`；不能安装生成文件的资格用例单独失败 |
| 2 | `216f1d6` | fix(formal): run the model vector generator in a cleared environment | 模型向量生成器经 `run_logged`，日志 `model-vectors.log`，时限 30 min，环境清空 |
| 2 | `7b0f225` | test(formal): cover how a run that stops reaches its receipt | `conclude` 接收 `Result`；`record_qualification` 与 `run_each` 成为有测试的函数（审查意见 1） |
| 2 | `94e4cf3` | test(formal): classify killed Lean steps and audits in tested functions | `step_failure`、`check_audit` 与 `Unprepared::failure` 及其表测试；规格与目标的审计消息统一（意见 1） |
| 2 | `242ffe7` | docs(formal): tell the errors that stop a run from those that do not | 文档区分使运行中止的错误与只使一个目标、变异或用例失败的错误（意见 2） |
| 2 | `26fad9f` | refactor(formal): store the records of a loop before it stops | `run_each` 在返回错误前自己把记录写入上级记录（复核意见 1） |
| 2 | `ddbdd7c` | refactor(formal): run the end of a gate in a tested function | `conclude` 依次运行工作、输入的第二次哈希与安装的第二次核对（复核意见 1） |
| 2 | `1cd2946` | refactor(formal): name the axioms that an audit allows | 允许的公理成为值 `Allowed`（规格用 `STANDARD`，目标用 `Allowed::target`），有表测试（复核意见 2） |
| 2 | `96acdc6` | fix(formal): count an unwritable mutant stage as a tool failure | 安装已审查模型时读写提取与 stage 文件的 I/O 错误判为工具失败并写出文件名（复核意见 4） |

提交信息经 `.githooks/commit-msg` 检查，不含计划编号与署名行。`7b0f225` 与 `94e4cf3` 的类型写作 `test(formal)`，实际也重构了生产代码（复核意见 3，不改写历史，之后的此类提交用 `refactor(formal)`）。`fix/formal-tool-failures` 已推送到 casxi-cas；`fix/formal-declaration-ranges` 只在本地，PR 从顶端开。

## 改动与判定

以下与 `96acdc6` 的代码与 casxi-cas `docs/formal-verification.md` 一致。

### 按声明范围归属变异的错误（第一段）

- **缘由。** 变异判为 REJECTED 的条件是构建在它点名的某个定理中出错。原 `declaration_at` 把错误算到它之前最后一个以 `theorem `、`lemma `、`def ` 或 `private theorem ` 开头的行所声明的名字。Lean 把命令一级的错误（例如 `:= rfl` 的 “Not a definitional equality”、内核错误）放在命令的第一个记号上，即文档注释或属性的开头；它不认识的 `noncomputable def`、`abbrev`、`instance`、单行 `@[simp] theorem` 与 `omit … in` 前缀中的错误同样被算到前一个声明。`bac5410` 上这样被算到某个登记为预期失败的定理、且变异构建中可能出错的行段共 239 处（234 处文档注释起点、2 处 `noncomputable def`、2 处 `abbrev`、1 处 `omit … in`），涉及 235 个不同的预期定理。
- **Lean 如何记录范围。** 对声明命令，Lean 4.31 记录的范围是同一个语法节点：文档注释、属性与修饰符加上声明本身（`addDeclarationRangesForBuiltin` 存 `mkNullNode #[modifiers, declaration]`，`example` 不记），止于最后一个记号、不含其后的空白。命令一级的错误以整条命令为引用位置（`elabCommand` 在 `withRef` 下运行每条命令），因此落在这个节点的第一个记号上。错误的 `行:列` 与范围用同一种 `Position`，列按码点计。导入非 `module` 文件之后，范围可经 `findDeclarationRangesCore?` 读到。宏的范围从关键字 `macro` 开始（其文档注释在范围外），派生实例的范围只是所派生的类名；这些较窄的范围中没有定理，落在其外的错误不算到任何声明，不会算到别的定理。
- **打印与读取。** 目标的基础构建与公理审计之后，`lake env lean` 检查生成的 `Ranges.lean`：它导入目标的证明模块，对 `ModuleData.constNames` 列出、有范围的每个常量打印 `CASXI-RANGE <模块> <起行> <起列> <止行> <止列> <种类> <名字>`（种类为 `theorem`、`definition` 或 `other`，私有名字打印用户名），每个模块以 `CASXI-MODULE <模块> <打印的行数>` 结束；日志为 `declaration-ranges.log`。打印程序不用标识符 `name`，因为 Aeneas 库把它变成了关键字。`lean::Ranges` 只保留每个模块的顶层范围：被别的范围包含的（构造子、结构字段、`where` 函数）算作外层声明，相同的范围合并其名字，恰在终点的位置算在范围内。
- **守卫。** 打印程序以非零状态结束或被杀、输出缺少某个证明模块或重复计数或报告别的模块、计数与打印的行数不符、有格式不对的行、某个范围始于一个顶层范围之内而止于其后（同一顶层范围内两个嵌套范围的部分重叠不查，归属只用顶层范围，不受影响），都是该目标的工具失败，它的变异不再构建。Lean 升级若改变范围的记录方式，会由此大声失败，而不是悄悄归错。
- **判定。** `confined_errors` 返回的每条证明模块错误带上列号，算到包含其位置的顶层声明。只有某个点名定理自己的范围内有错误时才 REJECTED；否则 ACCEPTED，门失败，与之前相同。收据的 `failed_theorems` 列出错误所算到的全部声明（Lean 的名字），范围外错误的位置记入 `unattributed_errors` 并写进 ACCEPTED 的失败消息。不声明任何东西的命令（`variable`、`open … in`、`omit … in`、`section`、`namespace`、`end`、模块文档）与 `example` 中的错误不算到任何定理，从不使变异被拒绝。INCONCLUSIVE 的条件完全不变。
- **登记一致性。** 变异运行之前，每个 `fails` 名字必须是目标顶层范围表中的定理；不是时该变异不构建，记为证明失败（消息 `T/M: not a theorem of the target's proof modules: …`）。`bac5410` 上 341 处 `fails`（244 个不同定理）全部满足。
- **基础轮。** 目标自己的构建以 `--wfail` 运行，只出警告的证明模块（例如 `declaration uses sorry`）也使它失败。构建失败时，Lean 在证明模块文件中（包括导入处）报了带位置的错误或警告即为证明失败，否则为工具失败；取代按名字查找的 `failing_theorems`。与之前相比有三处不同：第一个声明之前的错误（包括导入处的）由工具失败变为证明失败；只因证明模块的警告而失败的构建由工具失败（此前报告为“generated or model code did not build”）变为证明失败；提到证明模块路径与行号、却不是 Lean 对该文件的诊断的 `error:` 行（例如路径为绝对路径，或证明路径出现在别的文件的消息中）不再计入，现在只计 `<严重性>: <文件>:<行>:<列>: ` 形式、文件即证明模块路径（去掉 `./`）的行。Lake 的 `bad import` 一行在路径之后没有行号，此前也不计入。
- **收据。** 每个目标多 `declaration_ranges`（命令、日志、日志摘要、秒数、状态与时限）；变异只在有范围外错误时多 `unattributed_errors`；`schema` 仍为 1。

### 被杀、超时与中止的工具运行（第二段）

- **进程的结束方式。** `process::run_logged` 改为启动进程、把标准输出与标准错误各写一个文件、轮询等待；结果区分退出码、信号与超时。命令记录都有 `timeout_seconds`，进程不是自己退出时另有 `signal` 或 `timed_out`；`status` 仍是退出码或 −1。日志为标准输出接标准错误，与 `Command::output()` 的字节相同（单元测试比较两者），被杀的工具已写出的内容也保留；进程仍不读输入。
- **时限。** 各取此前运行收据（479 份归档收据）中同类命令最长耗时的 10 倍以上，写进收据：

| 命令 | 时限 | 记录到的最长耗时 | 倍数 |
| --- | --- | --- | --- |
| `lake build` | 2 h | 693 s，资格回归的构建（规格 398 s、目标 218 s、变异 105 s、ill-typed 70 s） | 10 |
| `lake env lean`（公理审计、前提项、声明范围、模型核对） | 30 min | 101 s，公理审计 | 18 |
| Charon | 30 min | 47 s（19,351 次） | 38，留出冷构建依赖的余地 |
| Aeneas | 1 h | 254 s（19,351 次） | 14 |
| 模型向量生成器（`cargo run`） | 30 min | 未记录；按周围文件的时间至多 10 s | — |
| 安装步骤 | 4 h | 244 s，opam 导入 | 59；下载可能重试 4 次、每次 30 min |

- **杀进程树。** 超时的进程连同它启动的全部进程被杀：用 `/bin/ps` 按父进程号逐层查找，每找到一层先 `STOP`，使其来不及再启动新进程，找不到新进程后一并 `KILL`。子进程留在调用者的进程组中，终端的 Ctrl-C 仍能到达 Lake 与 Lean。没有 unsafe 代码，没有新依赖。
- **被杀的识别。** Lean 以 128 加信号报告被信号结束的进程：`lake env` 把它作为自己的状态，Lake 构建打印 `error: Lean exited with code N`。Cargo 对 Charon 驱动的编译进程打印 `(signal: N, …)`；Charon 只在信号结束了 Cargo 本身时以 255 退出（它以 `code().unwrap_or(-1)` 退出）。这些都算被杀。
- **各调用处。**

| 步骤 | 被杀或超时，此前 | 现在 |
| --- | --- | --- |
| 资格用例的 Charon 或 Aeneas | 提取不完整，预期“拒绝且无诊断”的用例（如 `static-str-table`）可能匹配 | 用例失败，不比较、不构建 |
| 目标的 Charon 或 Aeneas | 提取不完整，工具失败 | 提取错误，工具失败 |
| 变异的 Charon 或 Aeneas | INCONCLUSIVE，归为 NEGATIVE（`PROOF_FAILURE`） | INCONCLUSIVE，工具失败 |
| 目标的构建 | `error:` 行提到证明模块时为证明失败 | 工具失败 |
| 目标与规格的公理审计 | 不看状态，定理被报告为缺失，证明失败 | 工具失败 |
| 规格的构建、前提项打印 | 证明失败 | 工具失败 |
| 变异的构建 | INCONCLUSIVE，归为 NEGATIVE | INCONCLUSIVE，工具失败 |
| ill-typed 资格构建 | 被杀前打印了类型错误即通过 | 失败；另要求 Lake 以 1 结束、每个失败的 Lean 进程以 1 退出 |
| 声明范围 | —（新步骤） | 工具失败 |
| 模型向量生成器、模型核对 | 资格回归失败，因而也是工具失败，但消息为生成器失败、模型与库不一致或没有拒绝损坏的向量 | 工具失败，消息写明被杀或超时 |

- **不可写的 stage。** 在 stage 中安装已审查模型时，此前所有错误都当作“模型与提取不符”，包括读不到提取的文件或写不进 stage 的文件（例如磁盘满），这样的变异是 INCONCLUSIVE 的 NEGATIVE。现在这些 I/O 错误是工具失败，消息写出文件名；模型缺失、声明了不是生成声明的公理或用了 `sorry` 仍是“不符”，变异仍为 INCONCLUSIVE 的 NEGATIVE；模型存在却读不出是工具失败。目标准备失败不论原因仍是工具失败。
- **中止时写收据。** 使运行中止的错误（Lake 或 Lean 进程无法启动；复制变异、以目标构建播种时写不进文件）之后不再安排新的工作，但仍写出收据：含中止前完成的工作（包括中止的目标及其已构建变异的记录），错误记入 `aborted`，`complete` 为 false，状态 `TOOL_FAILURE`；仍做输入的第二次哈希与安装的第二次核对，输入无法再哈希时收据同样不完整；收据写不出时打印到标准错误。资格回归中止时在自己的收据中也记 `aborted`。目标、变异或资格用例的提取错误（包括 Charon 或 Aeneas 无法启动）与 stage 的错误不使运行中止，只使该目标、变异或用例失败；这样的资格用例在结果中记 `error`，不构建其模块。第一轮记录列为后续问题的“I/O 错误使整个门中止、不写收据”（包括第一轮新增的读取证明源码、种子的哈希与清单、`seed_from` 的克隆与最后的复查）由此解决。
- **模型向量生成器。** 此前资格回归以调用者的全部环境运行 `cargo run`，没有日志与时限，`RUSTUP_TOOLCHAIN`、`CARGO_TARGET_DIR`、`RUSTFLAGS` 等会进入生成器的构建。现在经 `run_logged`，日志 `model-vectors.log`，时限 30 min，环境与固定工具一样清空，只保留：`HOME`、`TMPDIR`、`USER`，固定的区域与 Git 设置，设置了的 `CARGO_HOME` 与 `RUSTUP_HOME`，由调用者找到的 `cargo` 所在目录与系统目录组成的 `PATH`，以及 `CARGO_NET_OFFLINE=true`；仓库的 `rust-toolchain.toml` 选定生产工具链，`rustc --version` 在同一环境中取得（日志 `rustc-version.log`）。模型核对的记录多 `generator`（生成器的命令记录）。这一项随 A3 落地，`RUSTFLAGS`、`CARGO_TARGET_DIR`、`RUSTUP_TOOLCHAIN` 等变量不再继承；但 `CARGO_HOME`（Cargo 仍读其中的 `config.toml`，可设 rustflags 或 target-dir；未设时为 `$HOME/.cargo`）、`RUSTUP_HOME` 与调用者找到的 `cargo` 所在目录仍来自调用者，所以 C5 的资格回归键仍须覆盖它们（例如经宿主工具链的键），规划 A3 一节的条件只部分解除。

### 失败消息的变化

casxi-cas 中没有代码或文档读取这些字符串。

| 失败 | 此前 | 现在 |
| --- | --- | --- |
| 目标构建在证明中失败 | `T: theorems failed: a, b` | `T: the proofs failed at <文件>:<行>:<列>, …: <错误与警告>` |
| 目标构建在别处失败 | `T: generated or model code did not build: <错误行>` | 同上，另列出警告行 |
| 变异没有被拒绝 | `T/M: the mutant was not rejected by …` | 同上，有范围外错误时接 `; errors outside every declaration at <位置>` |
| 变异点名的不是顶层定理 | — | `T/M: not a theorem of the target's proof modules: …` |
| 范围读不出 | — | `T: the declaration ranges of its proofs could not be read: …` |
| 工具被杀或超时 | 读成别的失败 | `<步骤> was ended by signal N`、`<步骤>: Lean was ended by signal N`、`<步骤> ran longer than its limit of N s and was stopped`、`charon exited with 255: a signal ended the Cargo it runs` 或 `charon: Cargo reports a process ended by signal N`；变异为 `T/M: inconclusive, <原因>` |
| 运行中止 | 没有收据 | `the run stopped: <错误>` |
| 规格没有构建 | `specifications did not build: …` | `specifications: the build failed: …` |
| 规格定理的审计 | `specification theorem X was not found`、`specification theorem X depends on A` | `specifications: theorem X was not found`、`specifications: theorem X depends on A` |
| 目标定理的审计 | `T: X depends on A` | `T: theorem X depends on A` |
| stage 文件读写失败 | 操作系统的原始错误 | `cannot <动作> <路径>: …`，动作为 `create`、`copy`、`read` 或 `write` |
| 模型向量生成器失败 | `the model vector generator failed` | 同上，接 `: <原因>`：被杀、超时或 `it ended with status N`（不是被杀的失败也带原因） |
| 模型核对被杀或超时 | `the models disagree with the libraries: …`、`the model check did not reject N corrupted cases` 或 `the model check did not build` | `the model check did not finish: <原因>`；构建被杀为 `the model check did not build: <原因>` |
| 资格回归的 Lean 构建或公理审计被杀 | `Lean build failed: …`；审计为每个定理的 `axiom audit did not report X` | `Lean build: <原因>`、`axiom audit: <原因>` |
| ill-typed 用例不像只有类型错误时那样失败 | —（通过） | `<用例>: Lake ended with status N` 或 `<用例>: Lean exited with code N` |
| 资格用例的生成文件装不上 | 运行中止，没有收据 | `<用例>: cannot install the generated files: …` |
| 资格回归中止 | 没有收据 | `the qualification stopped: <错误>` |
| 安装步骤被杀或超时 | ``setup step `x` failed; see <日志>`` | ``setup step `x`: <原因>; see <日志>`` |
| 输入无法哈希 | 没有收据 | 运行前为 `cannot hash the inputs: …`，运行后为 `cannot hash the inputs after the run: …`（收据不完整） |

### 为何不削弱门

- **归属在两个方向上都得到纠正。** 错误落在预期定理之后的文档注释或不认识的声明（`abbrev`、`noncomputable def`、`instance`）中时，旧规则可能误判 REJECTED（危险的方向），新规则不再这样：错误算到它所在的声明，`abbrev` 与 `noncomputable def` 中的错误算到该定义，而变异只能点名顶层定理，这样的错误从不使变异被拒绝。预期定理自己的文档注释起点上的命令级错误，或单行带属性的预期定理中的错误，旧规则可能算到前一个声明而判 ACCEPTED（安全但错误），新规则算到该定理而判 REJECTED。后者不是放宽：错误确实在该定理自己的、Lean 记录的范围内。新规则下 REJECTED 恰在某个点名定理的范围内有错误时成立，范围来自同一次运行中目标自己的构建（变异只改 Rust 源码，各 stage 复制同一份证明模块）。范围外的错误从不使变异被拒绝。
- **范围读不出即失败。** 守卫的每一项都是工具失败，该目标的变异不再构建。
- **被杀、超时与中止只会变成工具失败。** 它们不再被读成拒绝、ACCEPTED 或资格用例的匹配；资格回归还关闭了一个假通过的口子，与契约“缺工具、静默回退……不能作为……反例”一致。被杀的变异构建由 NEGATIVE 类改为工具类，门仍然失败，状态由 `PROOF_FAILURE` 变为 `TOOL_FAILURE`，与契约“工具失败与证明失败分开”一致。
- **中止的运行不是证据。** 它的收据不完整、状态为 `TOOL_FAILURE`，`cargo xtask formal receipt` 只接受完整的 `REQUIRED_TARGETS_VERIFIED`。
- **其余改判只在工具失败与证明失败之间。** 只出警告的基础构建、导入处的错误与不可写的 stage 改变的是失败的类别；两类都使门失败，在两个方向上都不是证据，通过的树不受影响。

契约不改：CFV-03 的“有意义的变异负例”与“runner 与收据”中“记录变异负例确实使证明失败”，正是 `declaration_at` 这项修正使之成立的内容；“工具失败与证明失败分开”由 A3 在被杀与超时的情形下落实。门的输入（`xtask/src/`）变了，按 [构建与变更纪律](../../../../docs/architecture/cas-formal-verification.md#构建与变更纪律) 须取得绑定当前输入的完整新收据，即 [分支顶端的完整检查](#分支顶端的完整检查)。

### 与规划的差异

- **基础轮计入警告**（`c7bd079`），文档另写明证明模块导入处的错误也是证明失败。规划的“语义与判定的变化”已预告这一差异；它只把工具失败改判为证明失败。审查者建议导入处的错误仍判工具失败，作者没有采纳：位置分不出证明文本的错误与环境问题，工程内模块在每个 stage 中重新构建，Aeneas 与 Mathlib 来自固定安装，运行后再核对。
- **每个模块的结束行记的是打印的范围行数**，不是文件的行数；守卫比较它与实际打印的行数，另拒绝重复计数、别的模块与格式不对的行。
- **登记不一致的变异不构建**：`fails` 中有名字不是顶层定理时，该变异不构建，记为证明失败。没有加登记载入时的静态检查（另一会话可能在改 `registry.rs`）。
- **审计的非零状态不另查。** 规划 A3 一节的改动范围要求审计“另查审计的状态”；实现只把被杀与超时判为工具失败，不是被杀的非零状态不看：固定 Lean 中未声明的名字与导入失败都以 1 结束（修复时的探针 `review-tools-r1-fix/audit-unknown.log` 与 `audit-import.log`），前者是证明失败，状态分不出两者。A3 的审查曾提出这一点，未采纳，理由写在 `check_audit` 的文档注释中，见 [审查](#审查) 与 [后续问题](#后续问题)。
- **时限的取值**：规划举例 Charon 与 Aeneas 30 min、Lake 构建 1–2 h；实现按归档收据的最大值取 Charon 30 min、Aeneas 1 h、Lake 构建 2 h，并为 `lake env lean`、模型向量生成器与安装步骤另设时限（见上表）。杀进程树用 `/bin/ps` 逐层查找并先 `STOP`，没有用 `pkill`。
- **规划之外的判定**：Charon 以 255 退出与 Cargo 的 `(signal: N` 算作被杀；stage 不可写判为工具失败（`96acdc6`）；中止的资格回归在自己的收据中记 `aborted`。
- **新字段多于规划列出的**：除 `declaration_ranges`、`unattributed_errors`、`signal`、`timed_out`、`timeout_seconds` 与 `aborted` 外，还有模型核对的 `generator`、资格用例的 `error`，以及新日志 `declaration-ranges.log`、`model-vectors.log` 与 `rustc-version.log`。
- **故障注入为 NOT RUN。** 规划 A3 一节要求两次手工运行：变异构建中途 `kill -9` 一个 `lake` 进程，得到写出的 `TOOL_FAILURE` 收据；用测试时限覆盖强制超时，得到带 `aborted` 或 `timed_out` 的收据。两次都没有运行：作者为免在共用的机器上杀掉别的工具没有做，审查者因三个重任务槽都被占（约 25 min 的槽）也没有做；实现也没有提供时限覆盖。代替的证据是用替身工具与 1 s 时限的单元测试，以及审查者在固定 Lean 上的 Lake 探针（见 [审查](#审查)）。A3 的完成标准中“故障注入通过”一项因此未满足：合并前没有补做，负责人也没有接受以单元测试代替，见 [规划中仍未决的事项](#规划中仍未决的事项)，本记录的工作状态因此为 IN PROGRESS。
- **第一段的修复在叠上 A3 之后才复核。** 规划要求叠放的每一段单独审查、ACCEPT 后再叠下一段。第一段的审查对 `1c4f0f9`、`ec82ef1` 给出 ACCEPT（5 项次要），其后的四个修复提交 `5cf61d1`、`9605a3c`、`c7bd079` 与 `8a109ff`（其中 `c7bd079` 改变了基础轮的分类）当时没有交独立审查者复核，只由修复者自己对 7 个变异做了核对，A3 就叠了上去；A3 的审查范围是 `8a109ff..216f1d6`，不含它们。复核在顶端完整检查运行期间补做（`batch1/seg1-tail/`），结论 ACCEPT，5 项次要意见都留作后续问题，见 [审查](#审查)。所以启动完整检查时决定 3 要求的“已评审的 head”并未完全满足，合并时已满足。这四个提交是 `28fcad4` 与 `242ffe7` 的祖先，其代码在 prime-field 的两次目标运行 `20261027T154853Z` 与 `20261027T165021Z` 以及完整检查中都在，但 `c7bd079` 改的分类只在目标构建失败时运行，至今没有一次运行走到它。

## 审查

| 审查 | 对象 | 结论 | 发现与处理 |
| --- | --- | --- | --- |
| `declaration_at` 的独立审查 | `bac5410..ec82ef1`（`1c4f0f9`、`ec82ef1`） | ACCEPT | 没有找到错误证明通过、变异在点名定理范围外被拒绝或工具失败被掩盖的路径。审查者对照固定的 Lean 4.31 源码核对了范围的记录、终点与列号的口径；用固定 Lean 编译一个基础模块与一个变异模块并运行原样抽出的打印程序，17 条错误全部归到正确的声明（含 `omit … in`、`set_option … in`、`open … in` 之后、单行 `@[simp]` 定理、`private` 定理、`where` 辅助函数，以及一行非 ASCII 文字中按码点为第 52 列、按字节为第 61 列的错误；`example` 中的错误不归属）；导入全部 Mathlib 与 Aeneas 库编译打印程序以 0 结束，没有记号冲突。重跑 V1（100 项）、V3、V4，数字与作者相同。变异测试 28 个，17 个被测试抓到、2 个不能编译、9 个存活。5 项次要：打印程序的测试只查部分源码；没有判定测试依赖列号；同起点嵌套范围的排序未测；只出警告的基础构建判为工具失败且导入处的错误改判为证明失败；文档对范围的说法过宽、失败表一行过窄。`5cf61d1`、`9605a3c`、`c7bd079`、`8a109ff` 修复前四项与第五项；第四项中导入处一半未采纳并写入文档。修复后 7 个变异（此前存活的 5 个与撤销警告规则的 2 个）都被抓到。修复的复核见下一行 |
| 第一段修复的复核 | `ec82ef1..8a109ff`（`5cf61d1`、`9605a3c`、`c7bd079`、`8a109ff`） | ACCEPT | 在 A3 叠上之后、顶端完整检查运行期间进行（`batch1/seg1-tail/`）。在 `8a109ff` 上重跑 `cargo test -p xtask`（101 项）、Clippy 与 `cargo fmt --check`；用固定 Lean 探查宏、`syntax`、记法与派生实例的范围，以及 `--wfail` 构建对警告与错误打印的行。变异测试 8 个，都被测试抓到；其中 4 个（打印程序以声明名字的起点作范围的起点、同起点嵌套范围的次序、判定不看列号的两种写法）在 `ec82ef1` 上通过测试，即由这些修复补上。5 项次要，均留作后续问题：证明模块导入处的错误的文档措辞；宏与派生实例范围的措辞；规格构建失败的消息只列错误；一个测试夹具的命名空间；两处测试覆盖缺口 |
| A3 的独立审查 | `8a109ff..216f1d6`（`4b69ea0`、`7367f81`、`41f2c58`、`216f1d6`） | ACCEPT | 没有找到正确性缺口：每种被杀、信号与超时都导致失败；被杀的 Charon 或 Aeneas 使 `extract` 返回错误，`static-str-table` 这类用例不再能被匹配。对照固定源码核对了 Charon 的 `exit(code().unwrap_or(-1))` 与 Lake 的 `Lean exited with code N`；固定 Lean 的探针中 `kill -9` 得 137、`kill -6` 得 134，`lake build` 以状态 1 打印 `error: Lean exited with code 137`，`lake env lean` 以 137 退出；Lake 不留锁文件。审查者在更宽的一组归档收据（522 份，Charon 记录 19,682 条）中得到与作者（479 份，19,351 条）相同的各项最大值（opam 导入 243.5 s，审查者记为 243 s，作者记为 244 s），各时限与之相符。变异测试 33 个，抓到 20 个。4 项次要：门交给 `conclude` 的中止与若干被杀检查没有测试；文档关于中止的一段过宽；目标与规格审计的非零状态（不是被杀）不看；prime-field 目标运行用的是 squash 之前的树。`7b0f225`、`94e4cf3`、`242ffe7` 处理第一、二项（资格回归与安装步骤中只改消息的 5 个存活变异未处理）；第三项未采纳：固定 Lean 中未声明的名字与导入失败都以 1 结束，状态分不出来，未声明的定理本是证明失败，理由写入 `check_audit` 的文档注释；第四项在 `242ffe7` 上重跑 prime-field |
| 复核 | `216f1d6..242ffe7`（`7b0f225`、`94e4cf3`、`242ffe7`） | ACCEPT | 行为保持；中止的运行不可能完整或通过。变异测试 18 个：新辅助函数中的 2 个被测试抓到，调用处的 13 个通过全部测试与 Clippy，另 3 个（删去 `?` 或交接）只由 Clippy 的未用值与未用变量检查抓到。4 项次要：调用处的中止路径仍无测试，最坏时停止的变异循环可得完整的 `REQUIRED_TARGETS_VERIFIED`；目标允许的公理是调用处无测试的闭包，改为接受任何公理也通过测试；`94e4cf3` 改了失败文字且类型写作 `test`；`Incomplete` 也承载了 stage 写入的 I/O 错误。`26fad9f`、`ddbdd7c`、`1cd2946`、`96acdc6` 修复第一（部分）、二、四项，第三项不改代码、在 PR 说明中列出 |
| 末轮审查 | `242ffe7..96acdc6`（`26fad9f`、`ddbdd7c`、`1cd2946`、`96acdc6`） | ACCEPT | 没有削弱门的行为变化：`Allowed::allows` 与此前的闭包等价，`STANDARD` 等于此前规格的“不允许其他公理”；`run_each` 在返回错误前保存全部记录；`conclude` 的次序与此前相同；新的工具类只来自提取与 stage 文件的 I/O 错误与读不出的模型。`cargo test --locked -p xtask` 121 项通过。变异测试 24 个，抓到 20 个。4 项次要，均留作后续问题：两处调用点选用哪组允许的公理无测试；`run_each` 的收据键无测试；读模型时除缺失外的错误（如非 UTF-8）都判为工具失败；文档与 `Unprepared::Tool` 的文档注释没有写读不出的提取文件与模型 |

## 验证

### 单元测试与变异测试

- `cargo test --locked -p xtask` 的项数：`bac5410` 与 `1c4f0f9` 为 94，`ec82ef1` 为 100，第一段的修复后为 101，`4b69ea0`、`7367f81`、`41f2c58`、`216f1d6` 依次为 105、111、113、114，`7b0f225`、`94e4cf3` 为 116、119，`96acdc6` 为 121；Clippy（`-D warnings`）在每个提交上通过，`cargo fmt --check` 与 `cargo xtask docs check` 至少在每轮修复的顶端通过，`216f1d6` 另跑了 `xtask` 的 release 测试。日志在 `batch1/ranges/`、`review-r1-fix/`、`tools/`（`v1-per-commit.log`）、`review-tools-r1-fix/` 与 `recheck/author-fix/`。
- V1 要求的测试都在：`Ranges::parse`（哨兵与计数、嵌套与相同范围、拒绝重叠、忽略无关行）、查找（文档注释起点、声明体、`omit … in` 行、`variable` 与 `end`、首个范围之前与最后一个之后、恰在终点）、`verdict`（含列号决定结论的一例）、基础轮、登记一致性、`Ranges.lean` 的全文与 `confined_errors`。查找的夹具是固定 Lean 4.31 对小探针模块打印的范围与错误（`batch1/ranges/probe/`、`smoke/`，`review-r1-fix/probe*/`）。
- A3 的单元测试：`sh -c 'kill -9 $$'` 一类的替身得到被信号 9 结束；启动了子进程、超过 1 s 时限的替身连同子进程被杀；同时写两个流的程序，日志与 `Command::output()` 的字节相同；关闭杀子孙进程后，进程树的测试按预期失败（`tools/c1-mutation-check.log`）；被杀的提取替身返回错误；`run_each`、`conclude` 与 `record_qualification`（中止时保存已有的记录，写出不完整的 `TOOL_FAILURE`）、允许的公理（`Allowed`）、`step_failure`、`check_audit` 与准备失败的分类（`Unprepared::failure`）有表测试。资格回归之后、目标与变异的循环之后把中止传下去的 `?` 没有测试：删去它只由 Clippy 的未用值与未用变量检查抓到，改成 `let _ =` 时测试与 Clippy 都通过，见 [后续问题](#后续问题)。
- 变异测试（审查者在副本上）：`declaration_at` 一段 28 个，修复后此前存活的 5 个测试缺口与 2 个新变异都被抓到，第一段修复的复核另做 8 个，都被抓到；A3 首轮 33 个抓到 20 个，复核 18 个（新辅助函数中的 2 个被测试抓到，调用处的 13 个通过测试与 Clippy，3 个只由 Clippy 抓到），作者最后一轮修复时在副本上自测 26 个、在其后的代码上重测 4 个（`recheck/author-fix/mutations{,2}.log`），末轮 24 个抓到 20 个。仍存活的（包括第一段审查时存活、修复后没有重跑的 4 个）见 [后续问题](#后续问题)。

### 目标运行

都经 `heavy.sh` 运行 `cargo xtask formal run --target …`，收据在工作树被忽略的 `artifacts/formal/runs/` 下。

| 步 | 运行 | 代码 | 结果 |
| --- | --- | --- | --- |
| V2 | `20261027T104929Z` | `ec82ef1`（363 个输入都等于该提交） | `series-summation`、`collection-costs`、`result-states` 为 `TARGET_VERIFIED`；63 个变异全部 REJECTED，没有 `unattributed_errors`；三个目标的 `declaration_ranges` 状态为 0，各 2.8–3.8 s（`result-states` 3.8 s、`series-summation` 3.3 s、`collection-costs` 2.8 s）；`halt-from-caps` 不再列出 `residual_same`，`cost-structure-without-overhead` 不再列出 `add_cost_eq` |
| V2 的第一次尝试 | `20261027T103106Z` | `ec82ef1` 修订之前 | 三个目标都是工具失败：打印程序用了标识符 `name`，在 Aeneas 库的导入下是关键字；守卫按设计大声失败，改名后并入 `ec82ef1` |
| A3 的目标运行 | `20261027T154853Z` | `28fcad4`（squash 之前；与 `216f1d6` 只差注释、文档与 Charon 以 255 退出的规则） | `prime-field` 为 `TARGET_VERIFIED`，资格回归 108 例 QUALIFIED，模型核对 11,815 例 0 不一致，9 个变异全部 REJECTED；248 条命令记录都有 `timeout_seconds`，没有被信号结束或超时的 |
| A3 的目标运行（重跑） | `20261027T165021Z` | `242ffe7`（363 个输入都等于该提交） | `TARGET_VERIFIED`，资格回归 108 例 QUALIFIED，9 个变异全部 REJECTED，`failed_theorems` 与上一次相同 |

- **V3（三个目标）**：`batch1/ranges/scripts/d1_compare_ranges.py` 比较 Lean 打印的范围与 `bac5410` 树上的预测表 `plan2/scripts/d1_static_bac5410.json`（输出 `batch1/ranges/v3v4-compare.{out,json}`）。顶层范围的起止与名字只有 1 处不同：Lean 为 `SeriesSummation.lean:1133–1140` 的 `macro "chain"` 命令（`tacticChain` 及其 `macro_rules`）记了范围，预测表不模拟宏；与定理无关，无害。这三个目标中的 64 处行段，每行都落在其真实声明的范围内，`omit … in` 的行不在任何范围内；解析问题为 0。其余 9 个目标的 175 处行段由完整检查的门运行核对，见下文。
- **V4（三个目标）**：同一脚本用独立的 Python 查找在 63 份变异日志上复现收据的 `failed_theorems`，63/63 一致；旧规则在同一批日志上给出的结论 63/63 相同；名字不同的只有两个变异（`batch1/ranges/v4-name-diffs.{out,json}`），各少一个旧规则错归的名字，都来自已知的文档注释起点（`SeriesSummation:62:0` 归到 `residual_same`，`CollectionCosts:171:0` 归到 `add_cost_eq`）。
- **A3 的目标运行与比较口径**：`20261027T154853Z` 与两次运行比较（脚本与输出在 `batch1/tools/`：`cmp-prime-vs-{A,B}.json`、`logs-prime-vs-{A,B}.json`、`logs-A-vs-B.json`）。A 为 `284edf4` 树上同输入的目标运行 `20261027T012906Z`（归档于 `projects/calculator/archives/disk-cleanup/20261027T060200Z/evidence/casxi-cas/foundation-six-rebase/`），B 为上面的 V2 运行；三者的 `src/`、`verification/` 与 Cargo 文件相同，只有 `xtask/src` 不同。结论、命令状态、`generated_sha256` 与审计出的公理都相同（与 A 比较 124 个字段，与 B 112 个），唯一的新字段是 `timeout_seconds`；`llbc_sha256`（记有运行目录）与 `vectors_sha256`（含时钟读数）在任何两次运行之间都不同。不随运行变化的日志（资格回归、规格与 `prime-field` 的审计，模型核对，损坏向量的核对，前提项）`log_sha256` 逐字节相同；其余日志删去路径、耗时与作业次序之后，与 A 237 份中 236 份相同、与 B 232 份中 231 份相同，唯一的差异是资格用例 `collection-value-instance` 的 `aeneas.log`，它在 A 与 B 之间也以同样的方式不同。模型向量生成器在清空的环境中用 `~/.cargo/bin/cargo` 运行，`rustc --version` 为 `rustc 1.99.0 (b940084d7 2026-09-28)`，与此前的收据相同。
- 最后四个提交（`26fad9f`–`96acdc6`）没有单独的目标运行（当时三个重任务槽都被别的会话占用），由顶端的完整检查覆盖。

### 分支顶端的完整检查

在 `96acdc6` 的干净工作树上，于后台（`nohup`）运行 `heavy.sh cargo xtask check --slow`（`CASXI_CAS_FORMAL_TOOLS` 指向固定安装），2026-10-27T20:36:18Z 取得 `heavy.sh` v1 的槽 3；总日志 `artifacts/casxi-cas/scratch/check-speed/batch1/full-check-96acdc6.log`，末行为 `exit 0`。两份收据在 casxi-cas 工作树 `formal-declaration-ranges` 被忽略的 `artifacts/` 下（工作树移除后在归档中的同一相对路径下，见 [工作树](#工作树)）：

| 收据 | 绝对路径 | SHA-256 | 开始 | 结束 |
| --- | --- | --- | --- | --- |
| 检查摘要 | `/Volumes/Repository/projects/calculator/worktrees/casxi-cas/formal-declaration-ranges/artifacts/validation/20261027T203619Z/summary.json` | `db7a2aeb7713973244489284c9d9612a199d8aa97c9681d2a078fdddc68228a4` | 2026-10-27T20:36:19Z | 2026-10-28T01:08:28Z |
| 门运行 | `/Volumes/Repository/projects/calculator/worktrees/casxi-cas/formal-declaration-ranges/artifacts/formal/runs/20261027T210317Z/receipt.json` | `81833f69831663ab74685645d9f5034b0928f1c7c9e6a0030c682194db610998` | 2026-10-27T21:03:17Z | 2026-10-28T01:08:28Z |

- **结果**：检查摘要的 `result` 为 `pass`，`slow` 为 true，`formal` 为 `RUN`，`git.head` 为 `96acdc6a37075f8314bbb675f919970b13eaf871`、`dirty` 为 false，rustc 1.99.0（`b940084d7` 2026-09-28）、cargo 1.99.0（`5f94df478` 2026-08-27）。九步全部以 0 结束：debug 与 release 各 1,493 项测试（含以 `--include-ignored` 运行的 31 项慢测试，都在 casxi-cas 的 `src/` 与 `tests/` 中，基线也是这 31 项），比基线的 1,466 项多 27 项，都在 xtask（94 项变为 121 项），两者都是 18 个测试二进制、0 项失败、0 项忽略；文档测试 11 项。证明门为 `REQUIRED_TARGETS_VERIFIED`，`complete` 为 true，没有失败；资格回归为 `QUALIFIED`，108 例，模型核对 11,815 例 0 不一致；12 个目标的 241 个变异全部被拒绝。之后（2026-10-28T01:09Z）在同一干净工作树上运行 `cargo xtask formal receipt artifacts/formal/runs/20261027T210317Z/receipt.json`，输出 `receipt: CURRENT`。
- **新字段（V5 的附加要求）**：12 个目标都有 `declaration_ranges`，状态都为 0，时限 1,800 s，耗时（s）：prime-field 6.4、function-registry 3.8、context-budget 5.6、univariate-arithmetic 7.5、result-states 2.9、monomial-orders 3.0、series-summation 3.1、interval-arithmetic 2.7、binary64-eft 3.2、rewrite-matcher 2.7、collection-values 2.6、collection-costs 3.1，合计 46.7 s，低于估计的上限约 88 s；536 条命令记录都有 `timeout_seconds`（基线已有的 523 条，加 12 次范围打印与模型向量生成器的 `generator`，后者以状态 0 结束，0.5 s）；没有 `aborted`，没有带 `signal` 或 `timed_out` 的命令，没有 `unattributed_errors`，也没有带 `error` 的资格用例。
- **V3、V4（12 个目标）**：检查结束后在项目组目录下运行 `python3 -I -B artifacts/casxi-cas/scratch/check-speed/batch1/ranges/scripts/d1_compare_ranges.py worktrees/casxi-cas/formal-declaration-ranges/artifacts/formal/runs/20261027T210317Z bac5410 artifacts/casxi-cas/scratch/check-speed/plan2/scripts/d1_static_bac5410.json artifacts/casxi-cas/scratch/check-speed/plan2/scripts/u1_decl_spans_bac5410.json artifacts/casxi-cas/scratch/check-speed/batch1/ranges/v3v4-full-96acdc6.json`（摘要 `v3v4-full-96acdc6.out`），27 个证明模块即 `bac5410` 的文件：
  - V3a：顶层范围的起止与名字和预测表有 6 处不同，都是预测表不模拟的命令，范围中没有定理：上文 `SeriesSummation.lean:1133–1140` 的 `macro "chain"`（`tacticChain` 及其 `macro_rules`），`IntervalArithmetic.lean:134–143` 的同名 `macro "chain"`，`UnivariateArithmetic/Checks.lean` 中 `syntax "seq_auto"`（107–111，含其文档注释）与其 `macro_rules`（113–129），以及 `FunctionRegistry.lean:68`、`69` 的 `deriving instance DecidableEq for FunctionId` 与 `… for ArgumentRole`（范围只是类名）。无害。
  - V3b：239 处行段（含上文三个目标的 64 处）的每一行都落在其真实声明的范围内，`omit … in` 的行不在任何范围内；打印输出的解析问题为 0。
  - V4a：用独立的 Python 查找在 241 份变异日志上复现收据的 `failed_theorems`，241/241 一致，没有落在所有范围之外的错误。V4b：旧规则在同一批日志上给出的结论 241/241 相同。名字不同的两个变异由比较脚本逐条解释，见 [与基线的比较](#与基线的比较)。
- **槽与负载**：检查开始时另两个槽被 F01–F03 会话占用：`worktrees/casxi-cas/foundation-next` 的完整检查（自 18:59:51Z，门运行自 19:11:56Z）与 `worktrees/casxi-cas/wave7` 的四个目标的运行（`interval-arithmetic`、`monomial-orders`、`univariate-arithmetic`、`function-registry`，自 20:11:38Z 占槽 2，运行目录 `20261027T201146Z`）。检查期间于 20:43:48Z 与 20:43:56Z 做过一次采样（`ps`、`sysctl vm.loadavg` 与 `sysctl vm.swapusage`；当时没有写入文件，命令与输出事后由脚本从启动检查的代理的会话记录原样抄入 `batch1/load-sample-20261027T204356Z.txt`，文件头注明出处）：1、5、15 分钟的平均负载为 149.2、108.8、82.3（10 核），swap 已用 17,950 MiB（共 18,432 MiB，约 17.5 GiB / 18 GiB）；`heavy.sh` v2 的测试套件（`heavy-v2/confirm-r3/suite/tests/test_heavy.sh`）也在运行，不在三个槽的持有者之中，即在锁外。两个槽的起始时刻取自这次采样的 `ps`（本地时间 11:59:51 与 13:11:38）与 wave7 运行的日志 `artifacts/casxi-cas/scratch/L-impl/run9/formal-run.log` 的首行 `heavy.sh: slot 2 acquired 2026-10-27T20:11:38Z`。其余时段没有采样负载；检查期间第二批的开发代理（`cargo test` 与 `formal run --target`）与其他会话的作业一直同时运行。门的最后阶段，`heavy.sh` 于 2026-10-28T00:59Z 换成 v2；本检查占的是 v1 的槽，不受影响。没有被杀或超时的命令。

| 步骤 | 基线 `284edf4`（s） | `96acdc6`（s） |
| --- | --- | --- |
| format | 1.2 | 7.4 |
| clippy | 0.2 | 41.6 |
| clippy-all-features | 0.1 | 16.7 |
| test-debug | 612.2 | 1,138.0 |
| test-doc | 11.3 | 14.6 |
| test-release | 262.1 | 373.8 |
| build-benches | 2.2 | 22.6 |
| docs | 2.1 | 2.3 |
| formal | 8,124.3 | 14,711.4 |
| 合计 | 9,015.8 | 16,328.5 |

两次检查都在共用的机器上运行，负载不同，耗时之比不能当作本批的效果。本批不提速，代码本身只多出范围打印的 46.7 s；合计多出的 7,312.7 s（formal 多 6,587.1 s）来自上述并发负载：门的各部分都变慢，12 个目标合计，提取由 136 s 变为 220 s，目标构建由 319 s 变为 437 s，审计由 42 s 变为 68 s，变异构建由 3,601 s 变为 6,606 s；资格回归的用例提取由 271.6 s 变为 340.3 s，规格构建由 81.3 s 变为 103.2 s（比较输出末尾的耗时表）。

#### 与基线的比较

基线是 `284edf4` 的完整检查（树同 `bac5410`，即本批分支的起点）：检查摘要 `projects/calculator/archives/disk-cleanup/20261027T060200Z/evidence/casxi-cas/foundation-six-rebase/artifacts/validation/20261027T015743Z/summary.json`（SHA-256 `bbc4498e1032848a40aec390ad31c3b3a83e08287d4070727459bb7f65c5361b`），门运行 `…/formal/runs/20261027T021235Z/receipt.json`（SHA-256 `db6f639c65dd5b3ded4dc4b39898589a4cc5e42d95b3d8d081bf0d358b4a8432`），相对 Repository 根。归档没有变异日志，V4 的旧规则重放用本次检查自己的日志。检查结束时 `origin/main` 仍为 `bac5410`，基线不换。

比较按规划 [完整检查的策略](2026-10-27-check-speed-round2-plan.md#完整检查的策略) 的比较口径，用 `compare/compare_gate.py`（推广了第一轮写死基线的 `compare_full.py`）的第一批调用，在项目组目录 `projects/calculator` 下运行；`compare/batch1-changed-status-96acdc6.txt` 是 `git diff --name-status bac5410 96acdc6` 的 7 行，都是 `M`：

```
python3 -I artifacts/casxi-cas/scratch/check-speed/compare/compare_gate.py \
  --base archives/disk-cleanup/20261027T060200Z/evidence/casxi-cas/foundation-six-rebase/artifacts/formal/runs/20261027T021235Z/receipt.json \
  --base-summary archives/disk-cleanup/20261027T060200Z/evidence/casxi-cas/foundation-six-rebase/artifacts/validation/20261027T015743Z/summary.json \
  --expected-inputs @artifacts/casxi-cas/scratch/check-speed/compare/batch1-changed-status-96acdc6.txt \
  --allow-new-fields +generator --batch1 \
  --predicted artifacts/casxi-cas/scratch/check-speed/plan2/scripts/d1_static_bac5410.json \
  worktrees/casxi-cas/formal-declaration-ranges/artifacts/formal/runs/20261027T210317Z/receipt.json \
  worktrees/casxi-cas/formal-declaration-ranges/artifacts/validation/20261027T203619Z/summary.json \
  > artifacts/casxi-cas/scratch/check-speed/compare/batch1-full-96acdc6.out 2>&1
```

`--batch1` 允许 `failed_theorems` 不同，但每处差异须由旧的按行规则在本次运行自己的变异日志上重放、得到基线的名字来解释，每个行段须落在 `--predicted` 预测表的某个声明中，并要求 12 个目标都有状态 0 的 `declaration_ranges`；`--predicted` 另核对 27 个证明模块在 `bac5410` 的 blob 即本次运行读到、收据记录了哈希的文件（27/27 相符）。基线的两份文件以输出开头的 SHA-256 与上文核对，相同。输出 `compare/batch1-full-96acdc6.out`，退出状态 0，末行 `NO PROBLEMS`。路径的归一化除规划的运行目录与工作树外，还把基线经 `/Users/erthoaers/Documents/Repository` 记下的路径读作其指向的 `/Volumes/Repository`：门收据中 15 个必须相等的字段共 525 个值只经此相同（523 个 `argv` 与两个 `tools.prefix`），输出的 NOTES 逐项列出。

| 比较项 | 要求 | 结果 |
| --- | --- | --- |
| 门的 `status` 与 `complete` | 相同（`REQUIRED_TARGETS_VERIFIED`，true） | 相同：`REQUIRED_TARGETS_VERIFIED`，true；`failures` 两次都为 0 个，资格回归的 `failures` 也相同 |
| 目标、变异与 `failures` 的次序 | 相同 | 相同：12 个目标的次序，8 个带键列表（含各目标的变异与提取命令、108 例资格用例及其命令）的次序与成员，`failures` 的次序 |
| 每个变异的 `outcome` | 相同，241/241 | 241/241 相同，全部 `REJECTED` |
| 每个变异的 `failed_theorems` | 相同；差异只能是删去错误归属的名字或换成错误真正所在的声明，每处由行段解释：旧规则在本次运行的日志上重放得到基线的名字，行段落在预测表的某个声明中 | 239/241 相同。`series-summation/halt-from-caps` 删去 `residual_same`：行 `SeriesSummation.lean:62:0` 是 `halt_from` 文档注释的起点，旧规则算到 `residual_same`，Lean 的范围算到 `halt_from`；`collection-costs/cost-structure-without-overhead` 删去 `add_cost_eq`：行 `CollectionCosts.lean:171:0` 是 `container_eq` 文档注释的起点，旧规则算到 `add_cost_eq`，Lean 的范围算到 `container_eq`；都没有新增的名字，两处都是 `prefix-of-recognized:doc`。这两行不在 239 处行段之中：被错归的 `residual_same` 与 `add_cost_eq` 不在任何变异的 `fails` 中，结论不受影响。全部 241 个变异的日志重放：Lean 的范围复现本次的名字 241/241，旧规则复现基线的名字 241/241 |
| 各提取的 `complete`、诊断、外部项与 `generated_sha256` | 相同 | 相同（12 个目标与 108 例资格用例共 120 次提取）：`complete` 120/120，诊断 120/120，外部项 240/240，`generated_sha256` 352/352 |
| 审计出的公理与 `unconstrained_declarations` | 相同 | 相同：公理 3,479/3,479，`unconstrained_declarations` 12/12 |
| 前提记录 | 相同 | 相同：1 条，10 项 |
| 资格用例的诊断、`differences` 与 `matches_expectation`，资格回归的状态，ill-typed 用例的逐例计数 | 相同（108 例，10 例 ill-typed） | 相同：`differences` 与 `matches_expectation` 各 108/108，状态 `QUALIFIED`，10 例 ill-typed 的状态与类型错误计数 40/40（诊断已计在上一行的提取中） |
| 各命令的状态与归一化之后的 `argv` | 相同；本批新增的命令记录（12 次范围打印与模型核对的 `generator`）单列。`rustc --version` 现在也经 `run_logged`（日志 `rustc-version.log`），但其命令记录不入收据，只保留 `model_check.rustc` 的输出 | 状态 523/523、`argv` 523/523 相同；新增的 13 条命令记录都以状态 0 结束 |
| 门收据与资格回归记录的 `kind` 与 `tools` | 相同 | 相同：`kind` 2/2，`tools`（前缀、`toolchain_id`、`installation_sha256`）6/6 |
| 检查摘要的 `git.dirty` 与 `tools`，资格回归的 `model_check.rustc` | 两次都为 false；版本相同 | 相同：`dirty` 两次都为 false，rustc 与 cargo 版本相同，`model_check.rustc` 为 `rustc 1.99.0 (b940084d7 2026-09-28)` |
| `inputs` 与 `inputs_sha256` | 差异恰为 `xtask/src/formal/{extract,lean,process,qualify,run,toolchain}.rs` | 门的输入 363 → 363 个文件，变化的恰为这 6 个（都是 `M`），`inputs_sha256` 因此不同；资格回归的输入 26 个，没有变化；`docs/formal-verification.md` 不在输入的根之下 |
| `schema` | 不变（1） | 1 → 1 |
| 检查摘要的步骤 | 不变（九步） | 九步，次序与成员相同，状态都为 0；`result` 为 `pass` |
| 其余字段 | 按默认规则必须相等 | 3,356 个值，0 个不同 |
| 本批新增的字段 | 不比较；`declaration_ranges` 12 个、状态 0，`timeout_seconds` 在每条命令上，`generator` 在模型核对中；不出现 `signal`、`timed_out`、`aborted`、`unattributed_errors` 与资格用例的 `error` | `declaration_ranges` 12 个，状态都为 0；`timeout_seconds` 536 条；`generator` 1 个；`signal`、`timed_out`、`aborted`、`unattributed_errors` 与资格用例的 `error` 都没有出现 |
| 可以不同而无须解释的字段 | 秒数、`cwd` 与 `log` 的路径、`llbc_sha256`、Lake、Charon 与 Aeneas 日志的 `log_sha256`、`started` 与 `finished`、`git.head`、`seed.manifest_sha256`、`model_check.vectors_sha256` | 不比较 |

合并：检查结束后 `origin/main` 仍为 `bac5410`（`96acdc6` 的祖先），分支不需要合并 `main`；合并提交 `d8839e0` 的树与 `96acdc6` 的树 `1285aaa` 相同（`git rev-parse d8839e0^{tree}`），所以上面的收据就是合并的树的收据，检查后在 `96acdc6` 的干净工作树上 `cargo xtask formal receipt` 为 `CURRENT`。

## 对第一轮记录的取代

本记录的判定规则取代第一轮 [执行记录](2026-10-26-formal-mutant-builds.md) 中 [判定规则](2026-10-26-formal-mutant-builds.md#判定规则) 一节对 `declaration_at` 的描述（证明模块的每条 error 按行号归到之前最后一个以 `theorem ` 等开头的行），并解决其 [已知后续问题](2026-10-26-formal-mutant-builds.md#已知后续问题) 中 `declaration_at` 的归属不精确与“I/O 错误使整个门中止、不写收据”两项；第一轮记录本身不改。本批起点 `bac5410` 上的 239 处行段中，V2 运行 `20261027T104929Z` 用 Lean 打印的范围核对了三个目标的 64 处（含 `ResultStatesTimes` 309–310 的 `omit … in` 一处）：每行都在其真实声明的范围内，`omit … in` 的行不在任何范围内；其余 9 个目标的 175 处由顶端完整检查的门运行 `20261027T210317Z` 核对（V3b）：全部 239 处的每一行都在其真实声明的范围内，`omit … in` 的行不在任何范围内，都归到其真实的声明。第一轮所列的 209 处行段在 `ebb18df` 的树上，那棵树已不是本批的起点，没有单独核对。对第一轮记录 CFV-03 的解释没有影响：本批不跨运行复用任何结果。

## 后续问题

### 审查留下的次要意见（未改）

- **调用处的中止路径没有测试**：记录资格回归之后、`run_each(receipt, "targets", …)` 与 `run_each(record, "mutants", …)` 之后的 `?` 只由 Clippy 的未用值与未用变量检查守住；改成 `let _ =` 时测试与 Clippy 都通过（复核的 C2、C4、C6）。要覆盖须有驱动 `verify` 或 `run_target` 的测试，它们调用真实工具。
- **两处审计调用点选用哪组允许的公理**（规格用 `Allowed::STANDARD`，目标用 `Allowed::target`）与 `run_each` 的收据键 `targets`、`mutants` 没有测试（末轮审查）；`1cd2946` 的提交信息说规格的闭包放宽可被测试发现，只说对了一半。
- **只改类别或消息的存活变异**：资格回归各步与安装步骤中的被杀检查、目标审计被杀后仍继续、调用处提取准备失败的类别、规格构建失败与前提项失败被丢弃；作者最后一轮修复中的 C16e（`prepare` 把安装已审查模型的全部错误都当作“不符”，即 `96acdc6` 之前的分类）也通过测试与 Clippy（`recheck/author-fix/mutations.log`）。门仍然失败。
- **第一段没有重跑的存活变异**：`declaration_at` 一段审查时存活的 9 个中，修复后只重跑了 5 个；`run_target` 范围步骤中的 4 个没有单元测试走到，也没有重跑（`review-r1-adv/mutation.log`）：Lean 以非零状态结束（不是被杀）时仍读取打印的表（表仍须通过其余守卫）；读不出范围判为证明失败而不是工具失败；读不出时换成空表（工具失败照样记下，每个变异再报告点名的不是定理）；不调用 `unknown_failures`。前三者门仍然失败。最后一个不同：去掉这一检查后，点名顶层定义的变异可因该定义范围内的错误而被拒绝（`verdict` 不区分定理与定义）；`bac5410` 的 341 处 `fails` 都是定理，当前登记不受影响。
- **第一段修复的复核留下的 5 项**：证明模块导入处的错误的文档措辞；宏与派生实例范围的措辞；规格构建失败的消息只列错误（目标构建的消息同时列出警告）；一个测试夹具的命名空间；两处测试覆盖缺口（`batch1/seg1-tail/`）。
- **范围重叠的说法过宽**：`docs/formal-verification.md` 与 `Ranges::parse` 的文档注释说两个范围部分重叠即失败；代码只检查始于某个顶层范围之内而止于其后的范围，同一顶层范围内两个嵌套范围的部分重叠不查。归属只用顶层范围，不受影响；文档宜改为实际的条件。
- **公理审计的非零状态**（不是被杀）不看：未声明的定理与导入失败都以 1 结束；可按 Lean 的错误文字识别导入失败并判为工具失败。
- **导入处的错误**判为证明失败；审查者建议判工具失败，未采纳，理由见 [与规划的差异](#与规划的差异)。
- **读不出的模型**：除缺失以外的读模型错误（如非 UTF-8）都是工具失败，可认为是模型本身的问题；`docs/formal-verification.md` 的一句与 `Unprepared::Tool` 的文档注释没有写读不出的提取文件与模型；stage 不可写的变异消息仍以 `inconclusive, extraction failed:` 开头。
- **没有时限或收据的路径**（作者列出）：`cp -cR` 的克隆与杀进程树所用的 `ps`、`kill` 没有时限；单独运行的 `formal qualify` 在后端克隆失败时仍不写收据；无法启动的 ill-typed 构建使部分收据丢掉此前 ill-typed 的记录；杀进程树有 PID 复用的短暂窗口。
- **较窄的范围**：宏关键字之前（其文档注释）与 `deriving instance … for T` 中类名以外的错误不归属；证明模块中没有 `mutual` 块，出现时再加守卫。
- **Charon 以 255 退出**的规则没有端到端的证据：归档的 19,351 次 Charon 运行与本批的运行都以 0 结束。

### 规划中仍未决的事项

- **A3 的时限与低优先级**（规划未决事项 2）：`heavy.sh` v2 让目标运行以 `taskpolicy -c utility` 运行，争用下可能变慢，须按实测核对时限，必要时对低优先级运行放宽。v2 已于 2026-10-28T00:59Z 启用（本批的完整检查占 v1 的槽，不受影响），低优先级运行下的时限尚未核对。
- **A3 的故障注入**（变异构建中途 `kill -9` 一个 `lake` 进程；用时限覆盖强制超时）没有运行，负责人也没有接受以单元测试代替，本记录因此为 IN PROGRESS，见 [与规划的差异](#与规划的差异)。第一段修复的复核已在合并前补做。
- **登记载入时的静态检查**“`fails` 是顶层定理”（规划未决事项 1）：未加，评审时可定。
- **C5 的设计须补上范围表**（规划未决事项 7）：C5-4 复用目标时复制 `declaration-ranges.log`，当前 runner 按本批的守卫重新解析、重做登记一致性检查，再重新判定每个变异。
- **安装器构建 Aeneas 库时是否也关闭构件缓存**（第一轮遗留，规划未决事项 8）仍待决定。同一项中给 `compare_full.py` 加 `--base` 参数与扩展比较一事，实现为新脚本 `compare/compare_gate.py`：它推广 `compare_full.py`，基线由参数给出，补比较前提记录、目标次序、失败的次序与 ill-typed 用例的逐例计数，本批的比较即用它（见 [与基线的比较](#与基线的比较)）。脚本经独立审查：审查者的测试工具第一轮 70 例中 60 例符合预期，10 处漏报经修复，第二轮 71 例全部符合预期（`compare/review/harness.out`、`compare/review-r2/harness.out`）；定稿脚本的自测 88/88 通过（`compare/selftest.out`）。脚本只比较同一棵树，规划的跨树比较规则（第二批与保留副本的比较要用）尚未实现。
- **调研事故留下的** casxi-system 不完整收据目录 `repos/casxi-system/artifacts/validation/20261027T061705Z/` 是否删除（规划未决事项 9），由负责人决定。
- **第一批保留的副本**（规划未决事项 10）在第二批的比较写入其执行记录之后删除，见 [工作树](#工作树)。

## 工作树

- **casxi-cas `formal-declaration-ranges`**：`fix/formal-tool-failures`，HEAD `96acdc6`，工作区干净。
  - 保留副本已建立：按规划 [批次与分支叠放](2026-10-27-check-speed-round2-plan.md#批次与分支叠放) 的要求，完整检查结束后（2026-10-28T01:10Z，合并之前）由 `artifacts/casxi-cas/scratch/check-speed/batch1-retained/retain.py` 把门运行 `20261027T210317Z` 中 12 个目标与 241 个变异的 `extract/` 目录（LLBC、生成的 Lean 定义与 Charon、Aeneas 日志）以及资格用例目录 `qualification/cases/` 以写时复制克隆（`cp -cR`）复制到 `artifacts/casxi-cas/scratch/check-speed/batch1-retained/run/`，共 3,903 个文件、1,709,406,893 字节（约 1.6 GiB），其中 LLBC 361 份（12 个目标、241 个变异与 108 例资格用例各一份）；清单 `batch1-retained/manifest.json` 记录每个文件的路径、字节数与 SHA-256。复核：清单中的每个文件在副本与门运行目录中的 SHA-256 与字节数都与清单相同，副本中没有清单之外的文件。供第二批 A4 的预检与 A4、A6 的比较使用，保留到第二批的比较写入执行记录为止。
  - 尚未归档与移除：合并之后、按磁盘清理规则移除之前，归档检查摘要 `validation/20261027T203619Z/`、门运行目录（收据、范围日志与变异日志），以及目标运行 `20261027T103106Z`、`20261027T104929Z`、`20261027T154853Z` 与 `20261027T165021Z`，附 SHA-256 清单并逐个复核；移除前核对 HEAD 已在 `origin/main`、工作区干净、没有进程打开其中的文件、未占用重任务锁、近期没有写入、没有符号链接指向它。`batch1/ranges/scripts/` 中的核对脚本写死了这个工作树的路径，移除后重跑要先恢复。本地分支 `fix/formal-declaration-ranges` 与 `fix/formal-tool-failures` 合并后都没有未合并的提交，随工作树处理。
- **casxi-cas `formal-batch2`**：第二批的工作树，`perf/formal-qualification-pool` 已自 `96acdc6` 建立，在第一批合并后变基到新的 `main`；不在本记录范围内，见第二批的执行记录。
- **casxi-cas `check-speed-plan`**：游离在 `ebb18df`，第二轮调研只读用，没有分支和产物；目前保留。
- **本仓库 `check-speed-plan`**：`docs/cas-check-speed-plan` 已经本仓库 PR #100 合并（`5d6fe4e`）；工作树目前保留。
- **本仓库本记录的工作树**：`worktrees/casxi-build/formal-declaration-ranges`，分支 `docs/cas-formal-declaration-ranges`（自 `main@b672542`），在本记录合并后移除。

## A3 的故障注入（2026-11-02 补做）

2026-11-02（America/Los_Angeles；运行于 2026-11-03T03:13Z 至 04:12Z）。负责人 2026-11-01 决定按规划补做这两次手工故障注入（第三批合并之后，在一个小的 `--target` 运行上），之后本记录改为 COMPLETE。注入在完整检查加速收尾栈的顶端 `746f8bf` 的 scratch 克隆上进行，目标 `collection-costs`（3 个变异），每次占 1 个槽。A3 的判定此后经过第二、三批与收尾栈的改动，注入检验的是那时的 runner，不是本批的 `96acdc6`。

- **`kill -9`**（运行 `20261103T033716Z`）：变异 `cost-structure-without-overhead` 构建中途杀掉它的 `lake`。该变异 INCONCLUSIVE，构建记录状态 −1、`signal` 9，失败为 `TOOL: collection-costs/cost-structure-without-overhead: inconclusive, lake-build was ended by signal 9`；其余两个变异 REJECTED；状态 `TOOL_FAILURE`，收据写出。
- **强制超时**（运行 `20261103T040719Z`）：runner 没有时限覆盖的选项，只在克隆中把 Lake 构建的时限由 7,200 s 改为 5 s。资格回归、规格与目标的 5 次 Lake 构建都 `timed_out`，`timeout_seconds` 为 5；规格与目标的失败为 `… lake-build ran longer than its limit of 5 s and was stopped`，资格回归记为 `the tool qualification regression failed`；状态 `TOOL_FAILURE`，收据写出（`git.dirty` 为 true）。
- **对照**：同一克隆上的干净运行 `20261103T031409Z` 为 `TARGET_VERIFIED`，3 个变异 REJECTED。

两次都符合规划 A3 的通过标准（被杀得到写出的 `TOOL_FAILURE` 收据；强制超时得到带 `timed_out` 的 `TOOL_FAILURE` 收据），A3 的完成标准因此满足，本记录的工作状态由 IN PROGRESS 改为 COMPLETE。上文写于合并时的 NOT RUN、IN PROGRESS 与“未满足”各处保留原文，只指当时。证据在 `artifacts/casxi-cas/scratch/check-speed/final/inject/`：脚本 `inject.sh`、`inject.out` 与三份运行日志；`evidence/` 中有三次运行的收据与日志，清单 `evidence/manifest.json`（SHA-256 `919fb5d1d3f132c73ac5503c8defaa0082ff014278af968c1299b5972b52c2be`）。详见 [收尾记录](2026-11-02-check-speed-final.md#a3-的故障注入)。低优先级运行下的时限（规划未决事项 2）仍未核对。

## 状态

- 不对应新的计划任务；cas/0.5/V00/T03 保持 COMPLETE / QUALIFIED，cas/0.5/V00 保持 IN PROGRESS / QUALIFIED，当前状态以 [0.5 阶段状态](../../archive/cas-0.5.md) 为准。
- casxi-cas：`fix/formal-declaration-ranges` → `fix/formal-tool-failures` 经 [PR #61](https://github.com/erthoaers/casxi-cas/pull/61) 合并（`d8839e0`）；顶端 `96acdc6` 的完整检查九步通过，门为 `REQUIRED_TARGETS_VERIFIED`，与基线的比较 `NO PROBLEMS`，收据为 CURRENT。本记录为 IN PROGRESS / QUALIFIED，未完成的是 A3 的故障注入。
- 2026-11-02：A3 的故障注入已补做（见 [上文](#a3-的故障注入2026-11-02-补做)），本记录改为 COMPLETE / QUALIFIED；上一条的 IN PROGRESS 是合并时的状态。
- 通知：合并后把合并提交、改动的文件与收据上的变化（`failed_theorems` 只含错误真正落在其范围内的定理；新增 `declaration_ranges`、`unattributed_errors`、`timeout_seconds`、`signal`、`timed_out`、`aborted` 与模型核对的 `generator`；`fails` 必须是顶层定理；基础轮按位置与警告分类；各命令的时限）告知 F01–F03 会话。
- 本记录经本仓库的 PR 合并。未同步 Linear。
