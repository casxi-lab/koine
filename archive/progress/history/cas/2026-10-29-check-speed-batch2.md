# 2026-10-29 CAS 完整检查加速第二轮第二批：资格回归的提取并行、Charon 关闭增量编译、慢测试只在 release 中运行与 Aeneas 的顺序模式（A5、A6、B1、A4）

本批是完整检查加速第二轮（[规划记录](2026-10-27-check-speed-round2-plan.md)）的第二批，在 casxi-cas 的一条叠放分支上实现四项：资格回归的用例提取放到三个工作进程上并行，ill-typed 用例合为一次 Lake 构建（A5）；Charon 的提取关闭增量编译（A6）；`--slow` 的慢测试只在 release 中运行，8,191 层深的栈测试作为单独的一步在 debug 中按名运行（B1）；Aeneas 以顺序模式运行，资格用例 `registry-str-names` 的预期诊断随之改为顺序模式的输出（A4）。四项都不应改变任何目标、变异或资格用例的结论与生成定义，各段的验证与顶端完整检查的比较检验这一点；A4 收窄一个资格用例的预期诊断，B1 减少慢测试在 debug 下的覆盖，两者都由负责人决定。本批开始后 `main` 先因 PR #62 前进到 `b40ca97`，又因 F01–F03 会话 L 线的 PR #63 前进到 `ab003f6`；本批两次变基，比较的基线最终是 PR #63 的完整检查。

A5、A6 与 A4 改动 cas/0.5/V00/T03 建立的 required 门，B1 改动 cas/0.5/F11/T01 交付的 `cargo xtask check` 编排，同时涉及 cas/0.5/V00/T03（[计划](../../../plans/archive/cas-0.5.md#cas05v00-形式化工程与准入流程)）。按 2026-10-27 决定 9（检查加速）作为执行记录登记，不新建任务，cas/0.5/V00/T03 与 cas/0.5/F11/T01 的状态不变。代码、测试与文档的改动在 casxi-cas，按其约定用英文、不含计划编号。

- 日期/时区：2026-10-29（America/Los_Angeles）；实现与审查自 2026-10-27 起，跨两个会话（上一会话的额度于 2026-10-28T06:05Z 用尽，见 [范围](#范围) 的“材料”）。
- Task / Milestone：cas/0.5/V00/T03 建立的 required 门与 cas/0.5/F11/T01 的检查编排；不对应新的计划任务。
- 工作状态：COMPLETE。已经 casxi-cas PR #64 合并（`095ceee`，树与检查过的 `63f58b1` 相同）；四段都经独立审查 ACCEPT，第二次变基经独立审查（唯一的必改项是 A4 的提交信息，改后复核 ACCEPT），两次变基后的验证都通过，顶端的完整检查十步通过，与基线的比较和两项生成定义的比较都没有未解释的差异。规划中 A5、A6、B1、A4 四节的完成标准都满足（第一批未满足的是 A3 完成标准中的故障注入）；A6 验证方法中对新增与改动单元的单独开关提取为 NOT RUN，不在完成标准中，见下一行验证结果。第一批的 A3 故障注入属于第一批的记录，仍未完成，见 [规划中仍未决的事项](#规划中仍未决的事项)。
- 验证结果：QUALIFIED（完整检查通过；A6 对新增与改动单元的单独开关提取 NOT RUN，以同树比较代替）。顶端 `63f58b1` 的完整检查十步通过，门为 `REQUIRED_TARGETS_VERIFIED`，与基线（PR #63 的完整检查）的比较 `NO PROBLEMS`，13 个目标、304 个变异与 109 例的生成定义与基线逐字节相同，收据为 CURRENT；各段的单元测试、目标运行、资格回归、A4 的三次预检与两次变基后的验证都通过，变异测试中存活的变异除与原代码等价、无实际影响或预期存活的以外列为 [后续问题](#后续问题)。限定条件一项：A6 没有对第一批之后新增或改动的单元（到 `ab003f6` 为全部单元）单独做开关增量编译的提取，由顶端检查与基线（开启增量编译、默认模式）的同树比较和 A4 的同树预检 3 合起来代替（见 [与规划的差异](#与规划的差异)）。第一次变基时的另一项限定（PR #62 那次检查的摘要 `dirty` 为 true）随基线换成 PR #63 的检查而不再适用。
- 依据：规划记录的 [负责人决定](2026-10-27-check-speed-round2-plan.md#负责人决定)、[A5](2026-10-27-check-speed-round2-plan.md#a5资格回归的提取并行ill-typed-构建合为一次-lake-调用)、[A6](2026-10-27-check-speed-round2-plan.md#a6charon-提取关闭增量编译)、[B1](2026-10-27-check-speed-round2-plan.md#b1慢测试只在-release-中运行栈深测试留在-debug) 与 [A4](2026-10-27-check-speed-round2-plan.md#a4aeneas-的顺序模式) 四节的改动范围、验证方法与完成标准，[批次与分支叠放](2026-10-27-check-speed-round2-plan.md#批次与分支叠放)、[与 F01–F03 会话的协调](2026-10-27-check-speed-round2-plan.md#与-f01f03-会话的协调) 与 [完整检查的策略](2026-10-27-check-speed-round2-plan.md#完整检查的策略)；第一轮执行记录的 [待决问题](2026-10-26-formal-mutant-builds.md#待决问题) 第 1、4 项；[第一批执行记录](2026-10-27-formal-declaration-ranges-and-tool-failures.md)。

## 范围

| 仓库 | 工作树与分支 | 提交 | 合并 |
| --- | --- | --- | --- |
| casxi-cas | `worktrees/casxi-cas/formal-batch2`；叠放分支 `perf/formal-qualification-pool`（A5）→ `perf/charon-non-incremental`（A6）→ `test/slow-tests-in-release`（B1）→ `perf/aeneas-sequential`（A4），自 `96acdc6`（第一批顶端，`main@d8839e0` 的第二父提交）建立，合并前两次变基：先到 `main@b40ca97`（PR #62），再到 `main@ab003f6`（PR #63）；各分支顶端 `e64630d`、`fdcf452`、`637138d` 与 `63f58b1`（树 `29becb4`） | 15 个，见 [提交](#提交) | [PR #64](https://github.com/erthoaers/casxi-cas/pull/64)，合并提交 `095ceee` |
| 本仓库 | `worktrees/casxi-build/check-speed-batch2`、`docs/cas-check-speed-batch2`（自 `main@8ace8dc`，提交前变基到 `main@58bc0be`） | 本记录；[工作区](../../../../progress/WORKSPACE.md) 的更新时间、第二轮一行、System 两行注明工作树已移除、四行注明 `work/` 已删除，以及三段清理说明（第二轮第一批的工作树、casxi-system 的工作树与 `foundation-next` 的 Charon 构建缓存）；[0.5 阶段状态](../../archive/cas-0.5.md) 的更新时间与链接、本批 PR 的一句与“下一步”第 8 项 | 经本仓库 PR 合并 |

其余说明：

- 方式：每段由作者代理实现，由独立审查者审查；审查后的修改再交复核，ACCEPT 后才叠下一段，见 [审查](#审查)。审查者在 `git archive` 或克隆出的 scratch 副本上重跑测试与 Clippy、做变异测试，不改工作树。A5 的第一次实现留下未提交、不能编译的改动，其审查测试发现合并构建中“Lake 以状态 0 结束时每例都通过”的漏洞，那次工作流随后中断；第二次实现保留这些改动，修复编译错误与这一漏洞后提交。A4 的作者与比较工具的作者各有一次因额度中断，A4 的作者在中断前已提交并完成全部验证，比较工具在下一轮工作流中完成并接受审查。第一次变基由 A4 的审查者一并核对；第二次变基另经一次独立审查，唯一的必改项（A4 的提交信息）改后交复核。重任务都经项目组 `artifacts/casxi-cas/locks/heavy.sh` 限流（2026-10-28T00:59Z 起为 2.0.0，短任务用 `--short`），形式化命令使用固定安装 `artifacts/casxi-cas/formal-tools/20261014T120000Z`。
- 材料：交接 `artifacts/casxi-cas/handoff/2026-10-28-check-speed-3/HANDOFF.md`（含接手会话的进度）与负责人决定的英文清单 `artifacts/casxi-cas/handoff/2026-10-27-check-speed-2/decisions.md`；各段的日志、脚本与变异测试在 `artifacts/casxi-cas/scratch/check-speed/batch2/` 的 `a5/`、`A5-review/`（第一次实现的审查，中断）、`A5-review-r1/`、`a5f/`、`A5f-review/`、`a6/`、`A6-review/`、`b1/`、`B1-review/`、`a4/`（预检 1）、`a4-main/`（预检 2）、`a4-L/`（预检 3）、`a4-impl/`、`A4-review-r1/`、`rebase/`（第一次变基后的验证）、`rebase2/`（第二次变基与其后的验证）、`rebase2-review/`（第二次变基的审查）、`fullcheck/`（撤下的一次完整检查）、`fullcheck2/`（顶端的完整检查）与 `final-compare/`（顶端检查之后的比较脚本 `run.sh`、四份输出与 PR 描述 `pr-body.md`），各轮作者与审查的结论原文在 `batch2-finish-result.json` 与本机会话的工作流日志中（A4 的审查与比较工具：`wf_ffe95052-345`；中断的 A4 作者：`wf_18c007e9-612`；中断的比较工具作者：`wf_ac0fe419-768`；第二次变基的审查：`wf_feed1126-a9e`；A4 提交信息的复核：`wf_033a9179-53c`）；基线的克隆在 `batch2/baseL/`（PR #63 的检查，最终的基线）与 `batch2/base62/`（PR #62 的检查，第一次变基时的基线），关键输入的分类在 `batch2/keyinputs/`；比较脚本在 `artifacts/casxi-cas/scratch/check-speed/compare/`，其真实数据的输出与审查在 `batch2/compare-tools/`；撰写本记录时的核对与统计在 `batch2/record/`：顶端检查之前以 baseL 代替顶端试跑的比较，以及顶端检查之后的耗时与槽占用统计（`qual-timing.py`、`mutant-extract-times.py`、`gate-breakdown.py`、`slot-occupancy.py` 及其 `.out`，都只读、以 `python3 -I` 运行；`cargo-target-du.txt` 是 `du -sk` 的读数）。这些都在本机项目组目录下，不入库。
- 合并：按负责人授权，完整检查通过后由代理自行合并自己的 PR，以合并提交的方式（不压缩、不变基）。检查结束时与开 PR 前 `origin/main` 仍为 `ab003f6`，分支不需要再变基，完整检查也不需要重跑。2026-10-29T17:33:54Z 只推送顶端分支 `perf/aeneas-sequential` 并开 [PR #64](https://github.com/erthoaers/casxi-cas/pull/64)（描述 `batch2/final-compare/pr-body.md`），用 `gh pr merge 64 --merge --match-head-commit 63f58b13ae48ade1ff07dc90d2275c4c24214ec6` 于 17:34:13Z 合并；合并提交 `095ceee` 的两个父提交为 `ab003f6` 与 `63f58b1`，树与 `63f58b1` 的树 `29becb4` 相同，即完整检查所检查的树。

## 负责人决定

本批实现的负责人决定（编号与原文见规划记录的 [负责人决定](2026-10-27-check-speed-round2-plan.md#负责人决定)）：

- **2026-10-26 决定 1（检查加速）**：启用 Aeneas 的 `-sequential`，`registry-str-names` 的预期诊断改为顺序模式的输出。即 A4 一段，回答第一轮记录的 [待决问题](2026-10-26-formal-mutant-builds.md#待决问题) 第 1 项，随本批落地。
- **2026-10-26 决定 4 与 2026-10-27 决定 11（检查加速）**：`--include-ignored` 只加在 release 测试上，8,191 层深的栈测试在 `--slow` 下作为单独的一步 `test-debug-stack` 在 debug 中运行，并核对其日志为“1 passed”。即 B1 一段，回答第一轮记录的待决问题第 4 项，随本批落地。
- **2026-10-26 决定 7（检查加速）**：第二组 A3、A5、A6、B1、A4 中，A3 随第一批合并，其余四项是本批，按此次序叠放。
- **2026-10-26 决定 3（检查加速）**：完整检查只在已评审、下一个要合并的 head 上启动，迭代用 `--target`、`--skip-formal` 与 `cargo test -p xtask`；叠放分支只从顶端开一个 PR，只在顶端跑完整检查。本批的迭代都是这三类运行与 `formal qualify`，以及经 `heavy.sh` 运行的预检（A4 的三次，以 `drive.py` 直接运行 Aeneas）与 E4 计时脚本（A6）；完整检查只在顶端跑，以 `heavy.sh --front` 排在队首（2026-10-27 决定 10（检查加速））。2026-10-29T08:19:54Z 在 `95c696d` 上排入的一次在取得槽之前撤下：F01–F03 会话 L 线的完整检查已先开始，它的 head 才是下一个要合并的（见 [基线的更换](#基线的更换)）。第二次变基并经审查之后，完整检查只在顶端 `63f58b1` 上跑了一次（2026-10-29T13:15:42Z 起），`main` 在检查期间没有前进，不需重跑；合并的 head 就是检查过的 `63f58b1`。
- **2026-10-27 决定 9（检查加速）**：A5、A6、A4 登记在 cas/0.5/V00/T03 之下，B1 另登记在 cas/0.5/F11/T01 之下，不新建任务。

B1 的作者另提出一处设计：输出核对失败的步骤在检查摘要中多一个 `error` 键，`status` 仍是命令的退出码。这不是负责人决定，审查者接受，评审时可推翻，见 [收据与检查摘要的变化](#收据与检查摘要的变化)。

## 基线的更换

第一批合并之后、本批完成之前，`main` 前进了两次。按规划 [比较的基线](2026-10-27-check-speed-round2-plan.md#完整检查的策略) 一条，本批每次都变基到新的 `main`，基线随之换成那次合并的完整检查，不再是第一批的；最终的基线是 PR #63 的完整检查，PR #62 的一段作为第一次变基的经过保留。

### 第一次变基：PR #62

- **`main` 的第一次前进。** `feat/foundation-next` 经 [PR #62](https://github.com/erthoaers/casxi-cas/pull/62) 于 2026-10-28T21:42:44Z 合并为 `b40ca97`（F04–F06 各线的整合交付，见 [0.5 阶段状态](../../archive/cas-0.5.md)）：门登记 13 个目标（新增 `binary64-interval`）、300 个变异、109 例资格用例（新增 `str_from`，ill-typed 仍为 10 例）与 1 项前提，门的输入 409 个文件，资格回归的输入 28 个。本批变基到 `b40ca97`，基线换成 PR #62 的完整检查。
- **PR #62 的检查。** 原件在 `worktrees/casxi-cas/foundation-next/artifacts/` 下（该工作树不属于本会话，有未提交的改动），已以 APFS 克隆存到 `artifacts/casxi-cas/scratch/check-speed/batch2/base62/`，附 `MANIFEST.sha256`：

| 收据 | 路径（`batch2/base62/` 下） | SHA-256 | 开始 | 结束 |
| --- | --- | --- | --- | --- |
| 检查摘要 | `validation/20261028T182616Z/summary.json` | `9f58bd20909e001bbb7e988c9d145694ebe11d4d738e94f555d622d08467b7ad` | 2026-10-28T18:26:16Z | 2026-10-28T21:03:22Z |
| 门运行 | `formal/runs/20261028T183911Z/receipt.json` | `d6d200528ec759606cc493bc0a011a07e78f64337d3345ec1d5fa23b2247b3c2` | 2026-10-28T18:39:11Z | 2026-10-28T21:03:22Z |

- **那次检查的内容与偏差。** 检查摘要的 `result` 为 `pass`，`slow` 为 true，九步都以 0 结束：debug 与 release 各 1,658 项测试（含以 `--include-ignored` 运行的 33 项慢测试），都是 18 个测试二进制、0 项失败，文档测试 11 项；合计 9,425.4 s，其中 formal 8,650.2 s。门为 `REQUIRED_TARGETS_VERIFIED`，300 个变异全部被拒绝，资格回归 `QUALIFIED`。摘要的 `git.head` 为 `7530638`、`dirty` 为 true：那次检查带着未提交的改动运行，这些改动随后提交为 `1cd77e3`（`b40ca97` 的第二父提交，树与 `b40ca97` 相同）。门收据的 409 个输入与 `b40ca97` 在输入根下被跟踪的文件逐个相同（`base62/inputs-vs-b40ca97.txt`），测试步骤的 1,658 项与 `b40ca97` 上 `#[test]` 的个数相同（按 `git grep` 计）；规划要求两次检查的 `dirty` 都为 false，当时准备以 `--base-dirty-note` 记为偏差。
- **`96acdc6` 与 `b40ca97` 之间的关键输入。** 用 `batch2/keyinputs/keyinputs.py` 按 [跨树的比较](2026-10-27-check-speed-round2-plan.md#完整检查的策略) 的关键输入分类（`keyinputs-96acdc6-b40ca97.json`）：全局输入（`Cargo.lock`、工具链、Lake 工程文件、`extract.rs`、`toolchain.rs`）不变；目标改动 10 个、新增 1 个，未改的只有 `function-registry` 与 `monomial-orders`；变异改动 200 个、新增 59 个、未改 41 个；规格中 `Rewriting` 与 `Binary64` 改动，其余 12 个未改；资格用例 108 例全部改动、新增 1 例，因为资格回归包的 `lib.rs` 加入了 `str_from`，其后各例的行号后移，生成文件带有这些行号（脚本把整个 `lib.rs` 算作每例的关键输入，比规划写的“该用例的源码”更保守）。
- **第一次变基。** 四段在 `96acdc6` 上实现与审查完毕后变基到 `b40ca97`，没有冲突（此前 `git merge-tree` 试合并 B1 顶端与 `origin/main` 也没有冲突）。`git range-diff` 中只有 B1 的 `ccbab80` 与 `a3c9e3f` 两个提交里 `docs/conventions/testing.md` 的上下文行不同（PR #62 改了相邻段落）；按 A4 审查者的核对，两个基础上的批次补丁按 `git diff -U0` 去掉 hunk 头后完全相同。变基前的各分支顶端记在 `batch2/pre-rebase-tips.txt`：`1bf3990`、`1eb01bb`、`21594d5`、`efd59ec`。
- **第一次变基后的验证**（`batch2/rebase/`，`78f312d`，树同 `95c696d`）：`cargo fmt --check` 与 `cargo xtask docs check` 通过；经 `heavy.sh` 的 `cargo clippy --locked --workspace --all-targets -- -D warnings` 通过，`cargo test --locked -p xtask` 136 项通过（比变基前多的 2 项是 PR #62 的测试），`cargo xtask formal qualify` 为 `QUALIFIED`（`artifacts/formal/qualification/20261029T073548Z`，424 s）。这条资格回归记录与 base62 门收据的资格部分用 `compare_gate.py --qualification --batch2` 比较，`NO PROBLEMS`（`compare-tools/rebased-qual-vs-base62-qual.out`，审查者另跑 `A4-review-r1/qual-vs-base62.out` 与逐字段的 `qual_diff.py`）；109 例的生成文件与 base62 逐字节相同（730 个文件，`compare-tools/generated-base62-vs-rebased-qualify.txt`）。同树的 A4 预检 2 在 PR #62 的门运行上进行，见 [A4 的三次预检](#a4-的三次预检)。
- **为何最终没有用这个基线。** 2026-10-29T08:19:54Z，`95c696d`（`78f312d` 只改提交信息的结果）上的完整检查以 `heavy.sh --front cargo xtask check --slow` 入队；此时 F01–F03 会话 L 线 `verify/legacy-tools` 的顶端 `245d8b0`（基于 `b40ca97`）的完整检查（`wave7` 工作树，同样 `--front`）已于 07:13:04Z 取得槽 1，会先结束、先合并。按规划 [与 F01–F03 会话的协调](2026-10-27-check-speed-round2-plan.md#与-f01f03-会话的协调)，后合并的一方变基并在新 head 上重跑，`--front` 只给下一个要合并的 head，所以本批的检查于 08:26:29Z 以 TERM 撤下：排队 395.5 s，没有取得槽，没有运行任何步骤，`fullcheck/check.log` 只有 `exit 143`（`heavy.sh` 事件日志的 `enqueue` 与 `abandon` 两条）。L 合并后 `b40ca97` 不再是 `main` 的顶端，PR #62 的检查与它的 `dirty` 偏差都不再用于最终的比较。

### 第二次变基：以 PR #63 的完整检查为基线

- **`main` 的第二次前进。** L 线经 [PR #63](https://github.com/erthoaers/casxi-cas/pull/63) 于 2026-10-29T12:12:41Z 合并为 `ab003f6`，两个父提交为 `b40ca97` 与 `245d8b0`，树与 `245d8b0` 的树 `29894dd` 相同。L 在 `b40ca97` 之上 8 个提交，改 28 个文件：`src/algebra/factorization/finite.rs`（另把 `finite_storage_tests.rs` 移为 `finite/storage_tests.rs`）、`verification/targets.json` 与 `legacy.json`、4 个证明模块（`IntervalArithmetic`、`MonomialOrders`、`SeriesSummation`、`UnivariateArithmetic`）、`xtask/src/formal/{inventory,lean,legacy,premises,registry}.rs` 与 `legacy/impact_tests.rs`，以及 `docs/formal-verification.md` 与另外 13 份文档；不改 `process.rs`、`qualify.rs`、`extract.rs` 与 `check.rs`。门登记 13 个目标、304 个变异（新增 4 个）、109 例资格用例与 1 项前提，门的输入仍为 409 个文件，资格回归的 28 个。
- **基线的收据。** PR #63 的完整检查的原件在 F01–F03 会话的 `worktrees/casxi-cas/wave7/artifacts/` 下，该会话保留其门运行目录，直到本批告知比较已做完；已以 APFS 克隆存到 `artifacts/casxi-cas/scratch/check-speed/batch2/baseL/`，附 `MANIFEST.sha256`：

| 收据 | 路径（`batch2/baseL/` 下） | SHA-256 | 开始 | 结束 |
| --- | --- | --- | --- | --- |
| 检查摘要 | `validation/20261029T071304Z/summary.json` | `642c6011877565f5e9a834d4a347e8ea0902b18f906291df9abcf2a39f237e3a` | 2026-10-29T07:13:04Z | 2026-10-29T11:38:21Z |
| 门运行 | `formal/runs/20261029T073536Z/receipt.json` | `a0b1166237b8833b78609431eaf647bc380e8ede62780690860da2c1c266f713` | 2026-10-29T07:35:36Z | 2026-10-29T11:38:21Z |

- **基线的内容。** 检查摘要的 `result` 为 `pass`，`slow` 为 true，`git.head` 为 `245d8b0`、`dirty` 为 false，宿主工具为 rustc 1.99.0（`b940084d7` 2026-09-28）与 cargo 1.99.0（`5f94df478` 2026-08-27），与 PR #62 的检查相同。九步都以 0 结束：debug 与 release 各 1,662 项测试（含以 `--include-ignored` 运行的 33 项慢测试），都是 18 个测试二进制、0 项失败，文档测试 11 项；合计 15,917.4 s，其中 formal 14,565.7 s。1,662 与 `ab003f6` 上 `#[test]` 的个数相同（按 `git grep` 计；xtask 比 `b40ca97` 多 4 项，都是 L 的测试）。门为 `REQUIRED_TARGETS_VERIFIED`，`complete` 为 true，`failures` 为空，304 个变异全部被拒绝，资格回归 `QUALIFIED`（109 例）。这次检查以此前的默认方式运行（Charon 开启增量编译，Aeneas 以线程池运行），并且在负载与磁盘告急之中跑完（见 [与规划的差异](#与规划的差异) 的磁盘一条）。
- **与本批的起点同树。** 门收据的 409 个输入与 `ab003f6` 在输入根下被跟踪的文件逐个相同，没有多也没有少，409 个 SHA-256 都相符（`baseL/inputs-vs-ab003f6.txt`）。摘要的 `dirty` 为 false，规划要求两次检查的 `dirty` 都为 false 可以照原文满足，比较时不用 `--base-dirty-note`。收据中的路径经 `/Users/erthoaers/Documents/Repository`（指向 `/Volumes/Repository` 的链接）记录，比较脚本把它归一化后比较（资格部分有 114 个值只经此相同，见 `rebase2-review/qual-vs-baseL.out`）。
- **`b40ca97` 与 `ab003f6` 之间的关键输入**（`keyinputs-b40ca97-ab003f6.json`）：全局输入不变；目标改动 6 个（`function-registry`、`interval-arithmetic`、`monomial-orders`、`prime-field`、`series-summation`、`univariate-arithmetic`），未改 7 个；变异改动 175 个、新增 4 个（`interval-arithmetic` 的 3 个与 `monomial-orders` 的 1 个）、未改 125 个；14 个规格与 109 例资格用例都未改。这些单元都由预检 3 在 L 的门运行上覆盖（见 [A4 的三次预检](#a4-的三次预检)）。
- **`96acdc6` 与 `ab003f6` 之间的关键输入**（`keyinputs-96acdc6-ab003f6.json`，`96acdc6` 是第一批保留的副本所在的树）：第一批的单元全部改动或新增：目标改动 12 个、新增 1 个，变异改动 241 个、新增 63 个，资格用例改动 108 例、新增 1 例，规格 `Rewriting` 与 `Binary64` 改动、其余 12 个未改，全局输入不变。第一次变基时还未改的 `function-registry`、`monomial-orders` 及其 41 个变异，被 PR #63 改了登记项（两者）与证明模块（后者）。所以与第一批保留副本的跨树比较不约束任何单元，全部豁免，可归到 PR #62 与 #63；对生成定义的约束全部落在与 baseL 的同树比较上（见 [生成定义的比较](#生成定义的比较)）。
- **第二次变基。** 变基到 `ab003f6` 时只有 `docs/formal-verification.md` 的一段冲突，出现在 A5 的两个提交中（`980981b` 与 `ecc704b`，第一次变基后为 `14227ed` 与 `6b78a76`）：L 在收据的一段前加了“under `premises`”，A5 在同一段加资格回归收据的说明。冲突由 `batch2/rebase2/resolve.py` 解决：它只接受这一处冲突，以 A5 的文字加上 L 的前缀，按 79 列重排，其余情形一律拒绝。`git range-diff b40ca97..95c696d ab003f6..c82effd`（`rebase2/range-diff.txt`；审查者重新生成，逐字相同）中 13 个提交为 `=`，只有这两个提交在这一段不同；文档之外，两次变基后的批次补丁逐行相同，只差 `lean.rs` 的 blob 编号与一处 hunk 的偏移（−337 → −340，L 在 `lean.rs` 的模块注释中加了 3 行；`rebase2/nondoc-patch.diff`）。变基前的各分支顶端记在 `batch2/pre-rebase2-tips.txt`：`861bcf1`、`7e19972`、`9a19531`、`95c696d`；变基后为 `e64630d`、`fdcf452`、`637138d` 与 `c82effd`，审查之后 `c82effd` 只改提交信息成为 `63f58b1`（树 `29becb4` 不变，见 [提交](#提交)）。
- **第二次变基后的验证**（`batch2/rebase2/`，`c82effd`，树同 `63f58b1`）：`cargo fmt --check` 与 `cargo xtask docs check` 通过；经 `heavy.sh`（2026-10-29T12:19:59Z 取得槽 2）的 `cargo clippy --locked --workspace --all-targets -- -D warnings` 通过，`cargo test --locked -p xtask` 140 项通过（`ab003f6` 为 127 项），`cargo xtask formal qualify` 为 `QUALIFIED`（`artifacts/formal/qualification/20261029T122037Z`，311 s）。这条资格回归记录与 baseL 门收据的资格部分用 `compare_gate.py --qualification --batch2 --expected-inputs @rebase2-review/changed-ab003f6-c82effd.txt` 比较，`NO PROBLEMS`（`rebase2-review/qual-vs-baseL.out`），只有规划的差异：109 条 Aeneas 命令都只多一个紧跟 `-no-progress-bar` 的 `-sequential`，`registry-str-names` 的诊断由 4 行变为 2 行，10 次 ill-typed 构建合为一次、逐例计数相同，`cargo_target` 分在 3 个工作进程上（38、33、38 例）；109 个 `complete`、312 个 `generated_sha256`、218 个外部项、76 条审计出的公理与 223 条命令的状态都相同，其余 1,337 个值没有不同，输入只有 `cases.json` 变化。109 例的生成文件与 baseL 逐字节相同（730 个文件，`batch2/record/generated-baseL-vs-rebase2-qualify.txt`）。第二次变基的审查见 [审查](#审查)。

## 提交

`perf/aeneas-sequential` 在 `ab003f6` 之上共 15 个提交，改 13 个文件（增 1,276 行、删 186 行；第一次变基后在 `b40ca97` 之上为增 1,279 行、删 189 行，差别全在 `docs/formal-verification.md` 冲突的那一段）：`xtask/src/check.rs`、`xtask/src/formal/{extract,lean,process,qualify}.rs`、`verification/qualification/cases.json`、`tests/environment/collections.rs`（一段文档注释）与 `AGENTS.md`、`CONTRIBUTING.md`、`README.md`、`docs/conventions/testing.md`、`docs/formal-verification.md`、`docs/validation.md`；不改源码、登记、模型与证明。

表中括号里依次是第一次变基后（`b40ca97` 之上）与变基前（`96acdc6` 之上）的提交。A4 的 `63f58b1` 是第二次变基后的 `c82effd` 只改提交信息的结果，第一次变基后的 `95c696d` 同样是 `78f312d` 只改提交信息的结果。

| 段 | 提交（第一次变基后；变基前） | 标题 | 内容 |
| --- | --- | --- | --- |
| A5 | `51b24e1`（`916ab67`；`7ef1056`） | refactor(formal): run the inventory hashing on a reusable worker pool | `process::on_workers`：在至多 K 个线程上处理切片，按项的次序返回结果，同一编号的工作进程不同时运行；`hash_inventory` 改用它 |
| A5 | `d60c6d3`（`19a6a64`；`9a08926`） | feat(formal): record the Cargo target directory of an extraction | 每个提取记录（目标与资格用例）记 `cargo_target` |
| A5 | `980981b`（`14227ed`；`b168a27`） | perf(formal): extract the qualification cases on three workers | 资格用例的提取在 3 个工作进程上运行，各用 `artifacts/formal/cargo-target/qualification-<k>`；比较、装入 stage 与收集失败仍按 `cases.json` 的次序 |
| A5 | `ecc704b`（`6b78a76`；`5561357`） | perf(formal): build the ill-typed qualification cases together | ill-typed 用例在一次 Lake 构建中按次序构建，日志 `ill-typed.log`；整体与逐例的判定；收据 `lean.ill_typed_build`；`lean::job_line` 公开；文档 |
| A5 | `63c6b5d`（`2be1370`；`3467130`） | refactor(formal): check that a worker pool returns every result | `on_workers` 断言结果数等于项数，加单项的测试（首轮审查意见 2 的前一半） |
| A5 | `e64630d`（`861bcf1`；`1bf3990`） | test(formal): cover the ill-typed build of a whole qualification | 用工具替身跑一次完整的资格回归，核对 ill-typed 用例按次序交给它们的一次构建（首轮审查意见 1） |
| A6 | `cdd9571`（`2466d5f`；`cc99859` → `4a3f43a`） | perf(formal): extract without incremental compilation | 提取的环境在 `CARGO_TARGET_DIR` 旁设 `CARGO_INCREMENTAL=0`，工具环境（Lake 共用）不变；文档；测试用 Charon 替身报告 Cargo 读到的变量 |
| A6 | `fdcf452`（`7e19972`；`1eb01bb`） | docs(formal): say that extractions reuse their dependency builds | 更正文档与注释：Charon 的新包装只使被提取的 crate 重新编译，依赖的构建仍复用；更正上一提交信息中的磁盘数字 |
| B1 | `ceec985`（`ccbab80`；`5b2bbaa`） | build(xtask): run slow tests in release and the stack test in debug | `--include-ignored` 只给 `test-release`；`--slow` 下在 `test-debug` 之后加 `test-debug-stack`，日志须含 `test result: ok. 1 passed;`；文档 |
| B1 | `57cc42a`（`c86c8a3`；`0824cf8`） | docs: run the full check only on the reviewed head to be merged | `AGENTS.md` 与 `CONTRIBUTING.md`：迭代用 `--skip-formal` 与 `--target`，完整检查只在要合并的已评审 head 上运行，同时就绪的分支合为一个 |
| B1 | `0432882`（`adeb841`；`52d8088`） | refactor(xtask): judge each check step in a tested function | `Step::failure` 与 `Step::record` 及其测试（首轮审查的主要意见） |
| B1 | `5d1d219`（`a3c9e3f`；`d032130`） | docs: say where the full check and the slow tests run | `CONTRIBUTING.md` 的安装段改为 `--skip-formal`；`testing.md` 与 `AGENTS.md` 的措辞；`error` 键（首轮的三项次要意见） |
| B1 | `73f006a`（`349b669`；`5086168`） | refactor(xtask): run the check steps through a tested function | 步骤循环成为 `run_steps`，以替换的执行函数测试“输出缺少要求的文字时停止” |
| B1 | `637138d`（`9a19531`；`21594d5`） | test(xtask): name the debug stack test once in the check tests | 测试中的测试名取自常量 `DEBUG_STACK_TEST` |
| A4 | `63f58b1`（`95c696d`；`efd59ec`） | perf(formal): run Aeneas on one thread | Aeneas 的参数在 `-no-progress-bar` 之后加 `-sequential`；`cases.json` 删去 `registry-str-names` 的两行诊断；文档；测试 `aeneas_translates_on_one_thread` 核对命令行 |

提交信息经 `.githooks/commit-msg` 检查，不含计划编号与署名行。提交信息的修正：`cdd9571`（第一次变基后为 `2466d5f`）的正文说那 342 个增量会话约 53 GB，实为约 83 GiB（86,811,592 KiB），改写这个提交的操作被会话的权限检查拒绝，按 casxi-cas 保留历史的约定由 `fdcf452`（原 `7e19972`）的正文更正；A4 的提交信息改写两次，都只改信息、树不变。第一次是 `78f312d` → `95c696d`（树 `be6a0f9`，A4 审查意见 1），把只描述第一批树的预检数字改为两次预检的数字。第二次是 `c82effd` → `63f58b1`（树 `29becb4`）：第二次变基的审查发现它仍把 `b40ca97` 上的数字（300 个变异；两种模式都跑的 122 个单元，顺序 287 s、默认 472 s）说成“这一改动所落的树”的数字，改为 `ab003f6` 上的 13 个目标、304 个变异与 109 例中的 108 例、122 个单元顺序 314 s 对默认 624 s，并列出两次较早的预检（300 个变异时的 287 s 与 472 s；第一批的树上 315 次提取的 1,455 s 与 4,029 s）；复核者从三份预检报告逐项核对了这些数字，并以 `.githooks/commit-msg` 检查通过。完整检查跑在 `63f58b1` 上。合并前只推送了顶端分支 `perf/aeneas-sequential`（2026-10-29T17:33Z，随即开 PR #64），下面三个分支都包含在其中，只在本地。

## 改动与判定

以下与 `63f58b1` 的代码与 casxi-cas `docs/formal-verification.md`、`docs/conventions/testing.md` 一致。

### A5：资格回归的提取并行，ill-typed 用例一起构建

- **提取的工作进程。** `qualify_into` 把各用例的 `extract::extract` 交给 `on_workers`，工作进程数 `EXTRACTION_WORKERS` 为 3，第 k 个用自己的 Cargo 目标目录 `artifacts/formal/cargo-target/qualification-<k>`（同一目标目录中 Cargo 一次只运行一个构建），目录跨运行保留，只有第一次运行在其中构建资格回归包的依赖。提取之后的比较、装入 stage、收集要构建的模块与失败，仍按 `cases.json` 的次序串行，收据列出用例的次序与内容不变，只多 `cargo_target`。`on_workers` 断言每项恰有一个结果（调用处把结果与项 `zip` 起来，少一个会悄悄丢掉一例）。
- **ill-typed 用例的一次构建。** 主构建之后，全部 ill-typed 用例在一次 `lake build --no-cache --wfail` 中按 `cases.json` 的次序构建。整体要求：Lake 以状态 1 结束，每个失败的 Lean 进程以 1 退出，ill-typed 用例的生成文件之外没有 `error:` 或 `warning:` 行，也没有失败或带警告的作业；被杀的构建对任何用例都不作判断；以状态 0 结束的构建使每一例都失败，不论日志写了什么。逐例要求：本例的生成文件中有类型错误，全部在它记录的文件中，并且 Lake 的作业列表把该文件的模块标为失败（`lean::job_line` 因此公开）。一个用例的文件只算其目录下直接的文件，别的用例（包括嵌套目录中的）的错误不算给它。
- **判定。** 每个用例的预期与判定不变；对 ill-typed 用例的要求比逐例构建时更细（多了“模块被标为失败”与用例目录之外的检查），没有放宽。

### A6：Charon 的提取关闭增量编译

- **缘由。** Charon 每次运行给 Cargo 一个新的 `RUSTC_WORKSPACE_WRAPPER`，使被提取的 crate 每次都作为新的单元重新编译（依赖的构建复用），它的增量会话以后不会被读取：第一批的工作树在五次门运行之后，目标的 Cargo 目录中有 342 个这样的会话，约 83 GiB，恰为这五次运行的提取数（3+0、3+63、1+9、1+9、12+241）。
- **改动。** `extract.rs` 在设 `CARGO_TARGET_DIR` 处另设 `CARGO_INCREMENTAL=0`，不放进 `Tools::environment()`；Lake 的调用（`lean.rs` 与资格回归的模型核对）用后者，看不到这个变量。提取的环境同时交给 Charon 与 Aeneas，Aeneas 不读任何环境变量。文档的工具一节写明 Charon 的 Cargo 构建不做增量编译、依赖的构建复用。规划可选的“在提取记录中写出提取环境的变量名”没有做，收据仍不记录命令的环境。
- **判定。** 只改变编译方式；Charon 以 `mir_opt_level=0` 运行，关闭增量编译也不会改变内联。生成定义与此前逐字节相同（见 [A6 的 E4 与目标运行](#a6-的-e4-与目标运行)），判定不变。

### B1：慢测试只在 release 中运行，栈深测试留在 debug

- **步骤。** `--slow` 时 `test-release` 仍带 `-- --include-ignored`，`test-debug` 不再带；`test-debug` 之后新增一步 `test-debug-stack`：`cargo test --locked --workspace --test environment -- --ignored --exact collections::resources::repeated_definitions_nest_lists_to_the_default_node_budget`，与 debug 测试同 profile、同包选择，不重新编译。这一步的日志不含 `test result: ok. 1 passed;` 时失败，日志末尾加 `error: the debug stack test did not run`，错误为“step `test-debug-stack` failed: the debug stack test did not run”。带证明门的慢检查由九步变为十步，`--skip-formal --slow` 为九步，不带 `--slow` 的检查不变。
- **可测试的结构。** 每步是否失败及其摘要记录由 `Step::failure` 与 `Step::record` 决定，步骤循环为 `run_steps`（以执行函数为参数），都有单元测试：栈测试通过、输出缺少那一行、各步非零状态、无要求的步骤，以及循环在栈测试一步停止、全部通过时每步都运行、非零状态停止而记录中没有 `error`。
- **文档。** casxi-cas 的 `docs/conventions/testing.md`（步骤列表、收据一段与慢测试一条）、`CONTRIBUTING.md`、`README.md` 与 `docs/validation.md` 改为慢测试都在 release 中运行，依赖 debug 栈帧的那一项另在 debug 中按名运行；`AGENTS.md` 与 `CONTRIBUTING.md` 另写完整检查的时机（迭代用 `--skip-formal` 与 `formal run --target`，完整检查只在要合并的已评审 head 上运行），安装段的命令改为 `cargo xtask check --skip-formal`。`tests/environment/collections.rs` 中该测试前加两行文档注释（`tests/` 不在门的输入根之下）。本仓库 [测试约定](../../../docs/governance/cas-documentation-and-testing.md#确定性与资源) 的慢测试一条已在规划分支补充这一分工，F11/T01 的计划行（“依次运行”）是已完成的成果，不改写。
- **判定。** `--slow` 仍运行每一个慢测试（在 release 中），测试约定的慢测试一条仍然满足；这些大规模扫描不再在 debug 中检查 `debug_assert`，负责人已接受（2026-10-26 决定 4（检查加速））；栈深测试的严格一侧（debug 的较大栈帧）不变。

### A4：Aeneas 的顺序模式

- **改动。** `extract.rs` 构造 Aeneas 参数的唯一一处在 `-no-progress-bar` 之后加 `-sequential`，目标、变异与资格用例都经这一函数；`cases.json` 的 `registry-str-names` 删去 `[Error] Unreachable` 与 `evaluate` 的“Could not translate the body …”两行，保留断言失败与 `lookup` 的一行，`expect: "rejected"` 与空的外部项不变；文档的工具一节写明 Aeneas 以单线程运行、资格回归记录的诊断是这一模式的输出。
- **判定。** 顺序模式下 Aeneas 在翻译 `lookup` 时抛出内部异常后停止，不再报告线程池中其他工作的错误；生成定义在全部单元上与默认模式相同（见 [A4 的三次预检](#a4-的三次预检)），证明对象不变。资格回归的 `compare` 要求两边的诊断集合完全相等，删去这两行是必需的，不是放宽；用例仍要求 Aeneas 以内部错误拒绝该形状。

### 收据与检查摘要的变化

| 位置 | 此前（`ab003f6`） | 现在 |
| --- | --- | --- |
| 提取记录（目标与资格用例） | Charon 与 Aeneas 的命令记录 | 另有 `cargo_target`：目标为工作树的 `artifacts/formal/cargo-target/targets`，资格用例为 `…/qualification-<k>`（k 为 0–2，每次运行按完成的先后分配，两次运行之间会不同）；变异没有提取记录 |
| ill-typed 构建 | `lean.ill_typed_builds`：每例一条命令记录，日志 `ill-typed-<用例>.log` | `lean.ill_typed_build`：一条命令记录（`lake build --no-cache --wfail` 加各例模块），状态 1，日志 `ill-typed.log`，`cases` 下逐例记 `case`、`type_errors`、`type_errors_in` 与 `type_errors_in_file`；没有 ill-typed 用例时不写这个键（此前写空列表）。规划写的键名是 `ill_typed_builds`，实现改为单数 |
| Aeneas 命令 | `… -emit-json -no-progress-bar -dest …` | `-no-progress-bar` 之后多 `-sequential` |
| `registry-str-names` 的诊断 | 4 行 | 2 行 |
| Aeneas 日志 | — | `registry-str-names`、`const-str-names` 与 `static-str-table` 的 OCaml 回溯帧，以及 `function-pointers` 与 `collection-value-instance` 的行序改变；日志摘要本就不比较 |
| 门与资格回归的输入 | 门 409 个文件，资格回归 28 个 | 个数不变；门的输入中变化的恰为 `verification/qualification/cases.json`、`xtask/src/check.rs` 与 `xtask/src/formal/{extract,lean,process,qualify}.rs`，资格回归的只有 `cases.json` |
| 检查摘要的步骤 | 带证明门的慢检查九步，`test-debug` 带 `-- --include-ignored` | 十步：`test-debug` 不带 `-- --include-ignored`，其后为 `test-debug-stack` |
| 检查摘要的步骤记录 | `name`、`command`、`status`、`seconds`、`log` | 输出核对失败的步骤另有 `error`，`status` 仍为命令的退出码，`result` 为 `fail`；通过的检查没有这个键 |
| `schema` | 1 | 不变 |

casxi-cas 中没有代码读取检查摘要。资格回归的旧共享目录 `artifacts/formal/cargo-target/qualification` 不再使用（约 2 GB）；三个工作进程的目录合计约 5.7 GB（A5 审查时）与 6.8 GiB（A6 审查时）；它们 2026-10-29T08:30Z 前后随整个 `cargo-target` 删除，由第二次变基后的资格回归重建，顶端完整检查之后合计 2,373,516 KiB（约 2.3 GiB，`batch2/record/cargo-target-du.txt`）。

### 为何不削弱门

- **结论与生成定义都不变。** A5 只改变提取的并发与 ill-typed 构建的次数，A6 只改变编译方式，A4 只改变 Aeneas 的线程数；三者都由逐字节比较生成定义来检验（同树的 E4、目标运行、三次预检与顶端检查的比较），结论由与基线的逐项比较检验。
- **判定只变严。** ill-typed 用例多了模块被标为失败与用例目录之外的检查；状态 0 的构建使每例失败；被杀的构建不判任何用例。B1 的栈测试一步防止过滤器匹配 0 项时仍然通过。
- **预期与覆盖的收窄由负责人决定。** `registry-str-names` 少两行预期诊断（2026-10-26 决定 1（检查加速）），仍要求拒绝；慢测试的大规模扫描不再在 debug 中运行（2026-10-26 决定 4（检查加速）），每个慢测试仍运行。

契约不改。门的输入（`xtask/src/` 与 `cases.json`）变了，按 [构建与变更纪律](../../../../docs/architecture/cas-formal-verification.md#构建与变更纪律) 须取得绑定当前输入的完整新收据，即 [分支顶端的完整检查](#分支顶端的完整检查)。

## 审查

| 审查 | 对象 | 结论 | 发现与处理 |
| --- | --- | --- | --- |
| A5 的独立审查 | `96acdc6..5561357`（4 个提交） | ACCEPT | 判定没有放宽。在 scratch 副本上逐个提交重跑 fmt、Clippy 与 xtask 测试（123/123/123/124 项），重跑作者的 26 个变异（都被抓到），另做 20 个，存活 7 个（其中 N16、N23 与原代码等价，N05 无实际影响，其余见下面第 1、2 项）；三个审查测试用真实的合并构建日志核对逐例判定。用独立的比较脚本核对作者的两次资格回归与同树基线（第一批门运行 `20261027T210317Z`，SHA-256 `81833f69…0998`）除 `cargo_target` 外相同，10 例的计数为 2/2/47/1/1/8/12/10/1/2，两次之间只有 64 例的 `cargo_target` 不同。补跑了规划的故障运行（见 [验证](#验证)）。6 项次要：调用处把 ill-typed 用例交给合并构建没有测试（变异“传空切片”存活）；`on_workers` 不核对结果数，核对各工作进程目标目录互不相同的测试依赖调度（变异 N09 存活）；`cargo_target` 每次运行不同，比较口径要放行；收据键改名与无 ill-typed 用例时不写；执行记录要引用故障运行；旧目标目录与新目录的磁盘占用。第 1 项由 `861bcf1`（现 `e64630d`）修复；第 2 项的前一半由 `2be1370`（现 `63c6b5d`）修复，后一半没有处理，列为 [后续问题](#后续问题)；第 3、4 项由比较脚本的 `--batch2` 与本记录处理，第 5、6 项见本记录 |
| A5 修复的复核 | `5561357..1bf3990`（`3467130`、`1bf3990`）与 A6 的变基（`cc99859` → `4a3f43a`） | ACCEPT | 变基只多出 A5 的修复（`range-diff` 为 `=`）。`1bf3990` 上 126 项、`4a3f43a` 上 127 项测试，中间提交 `3467130` 上 125 项，都通过 Clippy，相关测试重复 5 次没有不稳定。作者的 N01–N04 与审查者的 R02–R15 共 18 个变异都被抓到，只有预期存活的 R01（去掉断言）存活。2 项次要，留作后续问题：断言上方的注释读起来像已经发生过 panic；整个资格回归的测试没有断言 `aborted` 的内容 |
| A6 的独立审查 | `4a3f43a` | CHANGES | 代码正确，符合规划：变量只在提取的环境中，Lake 看不到，Aeneas 不读环境变量。5 个变异都被新测试抓到。开关增量编译各提取 `collection-costs`、`monomial-orders` 两个目标与 `arithmetic`、`registry-str-names` 两例资格用例，状态、诊断与生成文件相同，也与本分支的目标运行和第一批保留的副本相同；关闭时每次提取约增长 137 MiB，开启时约 340 MiB。抽查作者的证据与 E4 的数字相符。必改 1 项：文档说新包装使“没有构建被复用”，对依赖不对，且与 A5 写的一段矛盾；另：提交信息的“53 GB”不对；变量也到达 Aeneas（无影响）；完整检查前磁盘不够（运维，不改 A6） |
| A6 的复核 | `4a3f43a..1eb01bb` | ACCEPT | `1eb01bb` 更正文档与注释，非注释的 Rust 行不变；重测 127 项与 5 个变异；在 `arithmetic` 与 `monomial-orders` 上再做一次开关比较，生成文件相同；工作树的目标 Cargo 目录中 0 个增量会话，资格回归工作进程的会话都早于 A6 的门运行。2 项次要：`4a3f43a` 的提交信息仍写 53 GB（改写被拒绝，由 `1eb01bb` 更正，可接受）；完整检查前须腾出磁盘 |
| B1 的独立审查 | `1eb01bb..0824cf8` | CHANGES | 符合规划 B1 一节与两项决定；作者的 `--skip-formal --slow` 收据中 debug 31 项 ignored 恰为 31 个 `#[ignore]`，在 release 中都通过，栈测试一步与 `test-debug` 用同一个测试二进制，没有重新编译。15 个变异抓到 13 个；主要 1 项：没有测试保证输出核对失败时检查确实失败（变异 M6、M7 存活）。5 项次要：`CONTRIBUTING.md` 安装段；`testing.md` 的两处措辞；`AGENTS.md` 的歧义；比较脚本须放行 `test-debug` 命令的变化；`error` 键可接受、须写入执行记录 |
| B1 的复核 | `0824cf8..21594d5`（4 个提交） | ACCEPT | 主要意见由 `52d8088` 与 `5086168` 修复（作者的 27 个变异全部被抓到，其中中间一轮 22 个抓到 21 个，存活的 M22 促成 `5086168`），三项文档意见由 `d032130` 修复。审查者另做 19 个变异，抓到 10 个；重构前后两次检查的摘要在归一化之后逐字相同。4 项次要，留作后续问题：`execute` 返回错误的情形没有测试（R9）；`test-debug` 的参数只核对前三项（R10、R10b、R10c）；`run` 中原本就没有测试的部分（R5–R8、R18），B2、B3 改写时应一并抽出；比较时 `test-debug` 命令的变化与 `error` 键须说明 |
| A4 的独立审查（含预检 1、2 与第一次变基） | `efd59ec`，第一次变基后为 `78f312d` | ACCEPT | 改动符合规划与决定 1；三种变异（删去、移到末尾、多一个选项）都使 `aeneas_translates_on_one_thread` 失败。用 `check_jobs.py` 独立核对两次预检的作业覆盖、argv 与 LLBC；用顶端的 `cases.json` 重跑两次比较。核对第一次变基与其后的验证，见 [基线的更换](#基线的更换)。3 项次要：提交信息的数字只来自第一批的树（已改写为 `95c696d`，树不变）；预检 1 的 `compare.out` 以相对路径调用，日志注记无效，另 `lean_files_seq_vs_gate` 是恒为 0 的死指标（本记录引用 `p1-compare-abs.out`）；两份 `compare.out` 的 `qual_expected_mismatch` 用的是基础树的 `cases.json`（本记录引用 `p1-compare-head.out`、`p2-compare-head.out`） |
| 比较工具的审查 | `compare/compare_gate.py`、`compare/compare_generated.py` | ACCEPT | 自测 195/195 与 52/52 复现；审查者另用真实收据做 52 种、检查摘要 23 种、生成定义 16 种近似错误，都按预期报出；默认与 `--batch1` 的路径与第一批的版本逐段比过，没有变弱；各条 `--batch2` 规则对照 `b40ca97` 与 `78f312d` 的源码推导。7 项次要，留作后续问题，见 [后续问题](#后续问题)；其中两条用于本记录：顶端检查的 k 是 33 而不是 31，B1 的计数要手算核对；两边都已带 `cargo_target` 的记录之间还没有比较模式 |
| 第二次变基的独立审查 | `ab003f6..c82effd`（15 个提交）、冲突的解决、L 与本批的交互、变基后的验证与预检 3 | CHANGES | 重新生成 `range-diff`，与 `rebase2/range-diff.txt` 逐字相同；`git diff 95c696d c82effd` 除 `lean.rs` 的索引行与冲突的一段外等于 `git diff b40ca97 ab003f6`（28 个文件，增 754 行、删 418 行），L 的改动没有丢失；解决后的一段保留 L 的“under `premises`”与 `premise_terms` 一句，与 `c82effd` 的代码相符，各行不超过 79 列。L 不改 `process.rs`、`qualify.rs`、`extract.rs` 与 `check.rs`，没有新增哈希或线程，`on_workers` 仍是唯一的并行哈希路径；L 的 `inventory.rs` 是生产函数的清单，与文件哈希无关；B1 的 `DEBUG_STACK_TEST` 仍存在，L 移动的 `finite/storage_tests.rs` 没有被忽略的测试。15 个提交逐个以 `git archive` 导出，在副本上经 `heavy.sh --low` 跑 fmt、`cargo test -p xtask` 与 docs check，全部通过，测试数 129–140 与各提交的 `#[test]` 个数相同（`rebase2-review/per-commit.out`）。用 `check_coverage.py` 核对预检 3 的 426 个作业（默认模式 122 个）与收据一致（`coverage.out`），抽查 L 改动的目标、新增的 4 个变异等在顺序、默认与门三种运行中逐字节相同（`spot-1.out`、`spot-2.out`）。必改 1 项：A4 的提交信息仍是 `b40ca97` 上的数字；2 项次要，见 [后续问题](#后续问题) |
| A4 提交信息的复核 | `c82effd` → `63f58b1` | ACCEPT | `git diff c82effd 63f58b1` 为空，两者的树都是 `29becb4`，`63f58b1` 的父提交为 `637138d`，`perf/aeneas-sequential` 的 reflog 在第二次变基之后只有这一次 amend；四个分支的顶端如上。信息中的数字由三份预检报告逐项核对：`ab003f6` 上 13 个目标、304 个变异与 108 例相同，两种模式都跑的 122 个单元顺序 314.193 s、默认 624.356 s；`b40ca97` 上同一组 122 个单元 286.539 s 与 472.194 s；第一批的树上两种模式都跑的 315 次提取 1,455.174 s 与 4,028.505 s。`.githooks/commit-msg` 通过，不含计划编号与署名行。1 条不阻塞的说明，见 [后续问题](#后续问题) |

## 验证

### 单元测试与变异测试

- `cargo test --locked -p xtask` 的项数：`96acdc6` 为 121，`7ef1056`、`9a08926`、`b168a27` 为 123，`5561357` 为 124，`3467130`、`1bf3990` 为 125、126，`4a3f43a` 与 `1eb01bb` 为 127，`0824cf8` 为 130，`21594d5` 为 133，`efd59ec` 为 134；第一次变基后 `78f312d`（树同 `95c696d`）为 136（`b40ca97` 为 123）；第二次变基后 `51b24e1`、`d60c6d3`、`980981b` 为 129，`ecc704b` 130，`63c6b5d` 131，`e64630d` 132，`cdd9571` 与 `fdcf452` 133，`ceec985` 与 `57cc42a` 136，`0432882` 与 `5d1d219` 138，`73f006a` 与 `637138d` 139，`c82effd`（树同 `63f58b1`）140（`ab003f6` 为 127），由第二次变基的审查者逐个提交在副本上运行，fmt 与 docs check 也都通过。Clippy（`-D warnings`）在每段的各提交与修复的顶端以及两次变基后的顶端通过，`cargo fmt --check` 与 `cargo xtask docs check` 在每段的顶端通过。日志在 `batch2/a5/`、`a5f/validate.log`、`a6/validate.log` 与 `validate-fix1.log`、`b1/`、`a4-impl/`、`rebase/`、`rebase2/` 与 `rebase2-review/per-commit/`。
- 变异测试（作者与审查者，在副本上）：A5 作者 26 个全部被抓到，首轮审查者 20 个存活 7 个，修复后作者的 4 个与复核者的 14 个都被抓到；A6 作者的 2 个与审查者的 5 个（两轮各跑一次）都被抓到；B1 首轮 15 个抓到 13 个，修复后作者的 27 个全部抓到，复核者 19 个抓到 10 个；A4 的 3 个都被抓到。两次变基都没有改代码，没有重做变异测试。仍存活的变异中，与原代码等价、无实际影响或预期存活的（A5 首轮的 N16、N23 与 N05，A5 复核的 R01）不再列出，其余（A5 首轮的 N09，B1 复核的 R5–R10、R10b、R10c 与 R18）见 [后续问题](#后续问题)。

### 资格回归、目标运行与 `--skip-formal --slow`

都经 `heavy.sh` 运行，收据在 `formal-batch2` 工作树被忽略的 `artifacts/` 下（审查者的故障运行在其 scratch 副本中）。

| 运行 | 代码 | 结果 |
| --- | --- | --- |
| 资格回归 `20261028T011850Z`、`20261028T012719Z` | `5561357`（A5 顶端，树基于 `96acdc6`） | 都为 `QUALIFIED`（508 s、576 s，前者冷构建工作进程目录）；与第一批门运行的资格部分按比较口径相同（`a5/compare-run1.txt`、`compare-run2.txt`），10 例 ill-typed 的计数相同；两次之间路径归一化后只有 64 例的 `cargo_target` 不同。ill-typed 构建由 90.8 s（10 次）变为 17.9 s 与 17.2 s（1 次）。两次运行期间 1 分钟负载 23–96，swap 已用约 15.9–17.4 GB（`a5/qualify-swap.log`），提取的墙钟（341 s 对 296 s、386 s）不能当作收益 |
| 故障运行 `20261028T015359Z`（审查者） | 同上，scratch 副本中把 `default-self-call` 改成能通过 | `FAILED`，唯一的失败是 `default-self-call: generated code was expected not to type-check`；其余用例、计数与 Lean 步骤不变（`A5-review-r1/fault-run.log`、`data/fault/receipt.json`）。这是规划 A5 一节要求的故障运行，由审查者在副本中而不是作者在 scratch 分支上完成 |
| 目标运行 `20261028T030259Z` | `cc99859`（A6，修复与变基之前，代码与 `cdd9571` 相同） | `series-summation`、`collection-costs`、`monomial-orders` 为 `TARGET_VERIFIED`（5,892 s）；与第一批门收据比较只有 ill-typed 键的改名（当时的比较脚本还不认识它，`a6/compare/gate-target-run.out`）；43 个变异的生成文件与结论都相同（`compare/mutants.out`）；与第一批保留的副本相比，3 个目标、43 个变异与 105 例资格用例的生成文件全部相同，共 1,097 个文件，另 3 例两边都没有生成文件（`compare/retained.out`）；资格回归与 A5 的记录相同（`compare/qualification.out`） |
| `--skip-formal --slow` 收据 `20261028T221151Z` | `0824cf8`（B1 第一版，树基于 `96acdc6`） | 九步通过，`dirty` 为 false：`test-debug` 1,471 项通过、31 项 ignored，`test-debug-stack` 1 项通过、没有编译，`test-release` 1,502 项通过、0 项 ignored；debug 加栈测试 163.8 s，release 220.2 s |
| `--skip-formal --slow` 收据 `20261028T225159Z` | `21594d5`（B1 顶端，树基于 `96acdc6`） | 九步通过，`dirty` 为 false，摘要 SHA-256 `c4364d1c…9b99`：debug 1,474 项通过、31 项 ignored，栈测试 1 项，release 1,505 项；N 为 1,505（xtask 多 3 项） |
| 故障运行 `20261028T222143Z`、`20261028T225643Z` | 两次 B1 各在不干净的树上改名（前者改 `check.rs` 中的测试名，后者改测试函数名） | 都在 `test-debug-stack` 停止，退出状态 1，记录保留状态 0 并带 `error`，`result` 为 `fail`；手工以改名的过滤器运行栈测试的命令以 0 结束、“0 passed”（`b1/renamed-filter.log`），所以核对是必需的 |
| 资格回归 `20261029T035336Z` | `efd59ec`（A4，变基前） | `QUALIFIED`（435 s）；与 A5 的记录比较 0 个问题：输入只有 `cases.json` 变化，`registry-str-names` 的诊断恰少那两行，108 例的 Aeneas 命令都只多 `-sequential`（`a4-impl/compare-qual.out`） |
| 目标运行 `20261029T040036Z` | `efd59ec` | `prime-field` 与 `univariate-arithmetic` 为 `TARGET_VERIFIED`（6,365 s）；用 `compare_gate.py --target-run --batch2` 与第一批门收据比较 `NO PROBLEMS`：71 个变异的 `outcome` 与 `failed_theorems` 相同，110 条 Aeneas 命令都只多 `-sequential`，`cargo_target` 在 2 个目标与 108 例上齐全，ill-typed 由 10 次构建合为 1 次、逐例计数相同，门的输入恰变了本批的 6 个文件（`compare-tools/a4-target-run-vs-batch1.out`）；2 个目标、71 个变异与 108 例的生成文件与第一批保留的副本相同，共 1,380 个文件 |
| 资格回归 `20261029T073548Z` | `78f312d`（第一次变基后） | 见 [基线的更换](#基线的更换) |
| 资格回归 `20261029T122037Z` | `c82effd`（第二次变基后，树同 `63f58b1`） | 见 [基线的更换](#基线的更换) |

### A6 的 E4 与目标运行

E4 按规划在第一批的树上交替计时（`a6/e4.py`、`e4q.py` 与第二轮的 `e4b.py`、`e4qb.py`，每种模式各用一个新的 Cargo 目标目录，首次提取预热、单列）：

| 轮 | 单元 | 关闭增量编译 | 开启增量编译 | 生成定义 |
| --- | --- | --- | --- | --- |
| 第二轮（`e4-r2.log`） | 10 个变异（`series-summation`、`collection-costs`、`monomial-orders`，另 1 个预热） | Charon 中位 8.73 s，目标目录增长中位 138 MiB | 中位 11.32 s，增长中位 341 MiB | 与第一批相同 10/10 |
| 第二轮 | 11 例资格用例（另 1 例预热） | Charon 中位 0.97 s，增长中位 10 MiB | 中位 1.21 s，增长中位 27 MiB | 与第一批相同 11/11 |
| 第一轮（`e4.log`、`e4q.log`） | 同上 | 变异 Charon 平均 13.52 s、增长平均 141 MiB；用例平均 12.48 s、10.5 MiB | 变异平均 43.35 s、338 MiB；用例平均 16.37 s、26.9 MiB | 10/10、11/11 |

第二轮中关闭增量编译在 10/10 对变异上更快（差的中位 −2.40 s，合计 −41.3 s，1 分钟负载 37.7–94.5），在 8/11 对用例上更快（中位 −0.21 s）。两轮都在每对中交替两种模式，第二轮每对的先后与第一轮相反，并每 15 s 采样负载（`e4-r2-load.log`）；第一轮没有记录负载，只作参考。磁盘方面，每次提取仍留下一个不再使用的单元（约 137 MiB），只是不再另留约 200 MiB 的增量会话。顶端完整检查的门运行实测了这一点：`cargo-target/targets` 在这次运行中新建（2026-10-29T13:30:06Z），运行之后为 46,366,672 KiB（约 44.2 GiB），其中 `build/casxi-cas/` 下恰为 317 个单元（13 个目标与 304 个变异各一次提取），共 46,288,508 KiB，平均约 143 MiB，增量会话的目录为空（`batch2/record/cargo-target-du.txt`）；此前按 317 次提取估计约 42 GiB。

### A4 的三次预检

三次都用 `bin/drive.py`（`a4/`、`a4-main/` 与 `a4-L/` 各一份）一个进程接一个进程地以顺序模式运行 Aeneas，再用 `bin/compare.py` 与门运行的生成文件、诊断和默认模式的对照比较。预检 1 在第一批保留的副本上（规划的第 1 步）；预检 2 在 PR #62 的门运行上，预检 3 在 PR #63 的门运行上，各与当时的起点同树，代替规划“对新增或改动的单元先用 Charon 重新提取”的做法，覆盖全部单元。预检 1、2 由 A4 的审查者用 `A4-review-r1/check_jobs.py` 核对作业恰覆盖门运行的全部单元、argv 只换了 LLBC 与 `-dest`、LLBC 与收据或保留副本的清单一致（预检 1 的 676 次运行、预检 2 的 544 次运行）；预检 3 由第二次变基的审查者用 `rebase2-review/check_coverage.py` 核对收据与作业一致（`coverage.out`：0 个问题），每个目标与用例的 Aeneas argv、`generated_sha256`、诊断与 `complete` 与收据相同，保留的 LLBC 与 `llbc_sha256` 相符。

| | 预检 1（`a4/`，`96acdc6` 的树） | 预检 2（`a4-main/`，`b40ca97` 的树） | 预检 3（`a4-L/`，`ab003f6` 的树） |
| --- | --- | --- | --- |
| 作业 | 361：12 个目标、241 个变异、108 例 | 422：13 个目标、300 个变异、109 例 | 426：13 个目标、304 个变异、109 例 |
| 顺序模式与门运行的结果 | 360 相同，1 不同；1,589/1,589 个文件相同，核对 352 个 `generated_sha256` | 421 相同，1 不同；1,842/1,842 个文件相同，核对 358 个 `generated_sha256`；新用例 `str_from` 相同 | 425 相同，1 不同；1,860/1,860 个文件相同，核对 358 个 `generated_sha256`；L 改动的 6 个目标与新增的 4 个变异都相同 |
| 唯一的不同 | `registry-str-names` 的诊断少 `[Error] Unreachable` 与 `evaluate` 一行 | 同左 | 同左 |
| 默认模式的对照 | 315 个重跑，与门运行 315/315 相同 | 122 个（13 个目标与 109 例）重跑，122/122 相同 | 122 个重跑，122/122 相同；顺序与默认模式 477/477 个文件相同；各单元在两种模式下的退出状态相同 |
| 与顶端 `cases.json` 的预期 | `qual_expected_mismatch` 为空（`A4-review-r1/p1-compare-head.out`） | 为空（`p2-compare-head.out`） | 为空（`rebase2-review/compare-95c696d.out`；`95c696d` 与 `63f58b1` 的 `cases.json` 相同）；以 `ab003f6` 的 `cases.json` 比较时只有 `registry-str-names` 不符（`compare-ab003f6.out`） |
| 日志注记 | 只有已知的 5 例（`A4-review-r1/p1-compare-abs.out`；原 `a4/compare.out` 以相对路径调用，注记无效） | 同左（`a4-main/compare.out`） | 同左（`rebase2-review/compare-ab003f6.out`） |
| Aeneas 耗时（两种模式都跑的） | 顺序 1,455.2 s，默认 4,028.5 s（315 次） | 顺序 286.5 s，默认 472.2 s（122 次）；顺序模式 422 次共 2,604.2 s | 顺序 314.2 s，默认 624.4 s（122 次）；顺序模式 426 次共 2,508.8 s |
| 运行 | 2026-10-29T01:42:27Z 取得槽 3（此前 2026-10-28T23:51Z 以相对路径启动的一次，每个作业都在 0.2 s 内以状态 1 结束，作废） | 2026-10-29T05:59:09Z 取得槽 3 | 2026-10-29T12:18:44Z 取得槽 1，13:11:00Z 结束；与第二次变基后的资格回归及其他会话的重任务重叠（swap 约 16 GB），耗时在负载下测得 |

三次都只有规划已知的差异，A4 不需停下请负责人决定（规划 [未决事项](2026-10-27-check-speed-round2-plan.md#未决事项) 第 3 项因此不发生）。单个作业的 Aeneas 在顺序模式下最长约 54 s（预检 3 为 52.3 s），远低于 3,600 s 的时限。三份比较输出中的 `lean_files_seq_vs_gate` 恒为 0，不作证据。

### 比较工具

第一批写的 `compare/compare_gate.py` 为本批扩展，另写 `compare/compare_generated.py`，都只读，经独立审查（见 [审查](#审查)）：

- `compare_gate.py --batch2` 恰放行本批的变化，并要求它们出现：`cargo_target` 不比较，但每个有提取的单元都须有、且位于各自工作树的 `targets` 或 `qualification-<k>`（k < 3）；`ill_typed_builds` 到 `ill_typed_build` 的形状（同样的命令键、各例模块按旧次序、逐例计数与旧记录相同）；Aeneas 的 argv 只多一个紧跟 `-no-progress-bar` 的 `-sequential`；`registry-str-names` 恰少那两行；收据若记录环境，Charon 的命令只可多 `CARGO_INCREMENTAL=0`；检查摘要中 `test-debug-stack` 紧跟 `test-debug`、命令与日志符合 `check.rs`，`test-debug` 恰少 `-- --include-ignored`。各条规则的常量由自测从 `b40ca97` 与 `78f312d` 的源码重新推导核对。`--base-dirty-note` 把基线不干净记为偏差（基线干净时给出也是问题），`--qualification` 比较资格回归记录。
- `compare_generated.py` 逐单元比较门运行的生成定义（目标与资格用例的 `generated/`、`aeneas/`，变异的 `extract/`）：同树时逐字节、单元与文件不多不少；跨树时由关键输入的分类限定，豁免的单元逐个写出原因并归到两树之间改动该文件的 PR（`--repo`），两边收据的输入须与对应修订的被跟踪文件相同，本批自身的改动经 `--own-changes` 除外。
- 自测：`compare_gate.py` 195/195（第一批 V2 运行的 6 项因工作树已移除而跳过），`compare_generated.py` 52/52。真实数据的比较都可由 `batch2/compare-tools/run-real-data.sh` 重跑，退出状态记在 `real-data.status`，全部为 0：base62 对第一批保留副本的跨树生成定义（`function-registry`、`monomial-orders` 与 41 个变异的 215 个文件相同，其余 379 个单元按名豁免、全部归到 PR #62）、A4 的目标运行与资格回归、第一次变基后的资格回归，以及 base62 与自身。
- 换成 baseL 之后、顶端检查之前，用同两个脚本核对（`batch2/record/`，都以 `python3 -I` 运行，退出状态 0、`NO PROBLEMS`）：`compare_gate.py` 把 baseL 的收据与检查摘要和自身比较（`baseL-identity.out`，下文基线一列的秒数取自其耗时表）；`compare_generated.py` 把 baseL 与自身比较（`generated-baseL-vs-baseL.txt`，13 个目标、304 个变异与 109 例共 3,297 个文件），把第二次变基后的资格回归与 baseL 比较（`generated-baseL-vs-rebase2-qualify.txt`），并以 baseL 代替顶端试跑与第一批保留副本的跨树比较（`generated-batch1retained-vs-baseL.txt`，见 [生成定义的比较](#生成定义的比较)）。顶端检查之后的四项（门与检查摘要的比较、两项生成定义的比较与 `formal receipt`）由 `batch2/final-compare/run.sh` 一次运行，退出状态都为 0（`final-compare/status.txt`），见下文。

### 分支顶端的完整检查

在 `63f58b1` 的干净工作树上于后台（`nohup`）运行 `heavy.sh --front cargo xtask check --slow`（`CASXI_CAS_FORMAL_TOOLS` 指向固定安装 `formal-tools/20261014T120000Z`；启动前核对 `origin/main` 为 `ab003f6`、HEAD 为 `63f58b1`（记在 `fullcheck2/head.txt`）、工作区干净），2026-10-29T13:15:42Z 入队后立即取得 `heavy.sh` 2.0.0 的槽 3（排队 0 s，准入时 swap 已用 16,344 MiB），检查摘要的目录为 `validation/20261029T131543Z`。此前在 `95c696d` 上的一次于 08:19:54Z 入队、08:26:29Z 撤下，没有取得槽（见 [基线的更换](#基线的更换)）。总日志 `artifacts/casxi-cas/scratch/check-speed/batch2/fullcheck2/check.log`，首行 `heavy.sh: slot 3 acquired 2026-10-29T13:15:42Z`，末行 `exit 0`；`heavy.sh` 于 15:31:49Z 释放槽，状态 0，8,166.2 s。磁盘守护日志 `fullcheck2/disk-guard.log`（每 2 分钟记一次可用空间与当前步骤，可用空间低于 30 GiB 时报警并结束守护循环，不中止检查；开始前可用 589,034,908 KiB，约 562 GiB，`fullcheck2/free_before.txt`）自 13:15:52Z 记到 15:13:54Z，共 60 条，没有报警，最低是最后一条的 520,280,324 KiB（约 496 GiB）；守护循环作为会话的后台命令运行，15:15:52Z 到达两小时的时限而停止，检查最后约 18 分钟没有记录。

检查之前为腾出磁盘删除过工作树的 `artifacts/formal/cargo-target`（26 GB，其中每次提取在 `build/casxi-cas/` 留下约 137 MiB 的单元）、A6 实验的构建目录（日志保留）与工作树的 `target/`；`target/` 由第二次变基后的验证（12:19Z 起）重建了 Clippy 与 xtask 测试用到的部分，`cargo-target` 中只有资格回归 `20261029T122037Z` 建立的三个工作进程目录。步骤日志显示重新构建的实际耗时不大：`test-debug` 编译 60 个单元，`Finished … in 27.11s`（基线 2 个，26.40 s）；`test-release` 编译 73 个，3 min 07 s（基线 3 个，4 min 18 s）；`test-debug-stack` 没有编译；门的第一次目标提取（`prime-field`）先构建 5 个依赖再编译 crate，Cargo 7.26 s，Charon 7.5 s，其余 12 个目标的 Charon 为 4.1–5.0 s。两份收据在 casxi-cas 工作树 `formal-batch2` 被忽略的 `artifacts/` 下：

| 收据 | 绝对路径 | SHA-256 | 开始 | 结束 |
| --- | --- | --- | --- | --- |
| 检查摘要 | `/Volumes/Repository/projects/calculator/worktrees/casxi-cas/formal-batch2/artifacts/validation/20261029T131543Z/summary.json` | `1f3569c1997d6a8296952dd00067a254c7afd111d622d58fbe92479207cd7495` | 2026-10-29T13:15:43Z | 2026-10-29T15:31:49Z |
| 门运行 | `/Volumes/Repository/projects/calculator/worktrees/casxi-cas/formal-batch2/artifacts/formal/runs/20261029T132508Z/receipt.json` | `2ac1547e98f1f69786212ba28c39ef38888d5f4f944a1e551bc407631da707e5` | 2026-10-29T13:25:08Z | 2026-10-29T15:31:49Z |

- **结果**：检查摘要的 `result` 为 `pass`，`slow` 为 true，`formal` 为 `RUN`，`git.head` 为 `63f58b13ae48ade1ff07dc90d2275c4c24214ec6`、`dirty` 为 false，rustc 1.99.0（`b940084d7` 2026-09-28）、cargo 1.99.0（`5f94df478` 2026-08-27），与基线相同。十步全部以 0 结束，步骤记录都没有 `error` 键。
- **测试计数**（B1 之后 debug 与 release 分开写；预期由树算出：`63f58b1` 上 `#[test]` 1,675 个、`src` 与 `tests` 中 `#[ignore` 33 个，`ab003f6` 上分别为 1,662 与 33，所以 N 预期为 1,675，k 为 33 而不是规划按 `bac5410` 写的 31）：`test-debug` 1,642 项通过、33 项 ignored、0 项失败，18 个测试二进制（ignored 的 33 项：`casxi_cas` 库 28 项，`environment`、`linear_algebra` 各 1 项，`nonlinear` 3 项）；`test-debug-stack` 1 项通过（`test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 114 filtered out`，测试本身 26.00 s），没有 `Compiling`，与 `test-debug` 用同一个测试二进制；`test-release` 1,675 项通过、0 项 ignored、0 项失败，18 个测试二进制；文档测试 11 项（基线 11）。核对：debug 的通过数加 ignored 数 1,642 + 33 = 1,675，等于 release 的通过数 N；k = 33，等于树上 `#[ignore` 的个数；比基线的 1,662 项多 13 项，都在 xtask（127 项变为 140 项）。规划 B1 一节的形式（`test-debug` 为 N−k 项通过加 k 项 ignored，`test-debug-stack` 1 项，`test-release` N 项）以 N = 1,675、k = 33 成立；比较脚本对这几项只报告、不判定（见 [后续问题](#后续问题) 比较工具第 3 项），以上由各步日志手算核对。
- **证明门**：门为 `REQUIRED_TARGETS_VERIFIED`，`complete` 为 true，`failures` 为空；资格回归为 `QUALIFIED`，109 例（10 例 ill-typed），`failures` 为空，模型核对 12,256 例 0 不一致；13 个目标的 304 个变异全部 `REJECTED`；登记的 14 个规格一起构建与审计，状态都为 0；前提记录 1 条（`prime-field` 引用 `context-budget` 的计费定律，文字与展开都为 `SAME`）。之后（2026-10-29T17:32Z）在同一干净工作树上以 `cargo run --quiet --locked --package xtask -- formal receipt artifacts/formal/runs/20261029T132508Z/receipt.json`（即 `cargo xtask formal receipt`，经 `final-compare/run.sh`，以绝对路径）核对，输出 `receipt: CURRENT`（`final-compare/formal-receipt.out`）。
- **新字段**：`cargo_target` 在 13 个目标与 109 例上齐全：目标都在工作树的 `artifacts/formal/cargo-target/targets`，用例分在 `qualification-0`、`qualification-1` 与 `qualification-2`（33、37、39 例）；`lean.ill_typed_build` 一条，状态 1，12.9 s，`cases` 为 10 例，日志 `qualification/ill-typed.log`；122 条 Aeneas 命令（13 个目标与 109 例）都在 `-no-progress-bar` 之后带一个 `-sequential`。第一批加入的字段照常：13 个目标都有状态 0 的 `declaration_ranges`，597 条命令记录带 `timeout_seconds`，没有 `aborted`，没有带 `signal` 或 `timed_out` 的命令，也没有 `unattributed_errors`。
- **槽与负载**：检查准入时另外三个槽都有持有者（`artifacts/casxi-cas/locks/log/heavy-2026-10.jsonl` 中这次 `admit` 的 `occupied_before` 为 3）：槽 1 是另一会话的审查脚本（`scratch/S2-review-numerics-1/tools`，13:14:11Z 起），槽 2 是 `worktrees/casxi-cas/multivariate-division` 的目标运行（低优先级，12:48:39Z 起，14:08:08Z 结束），短任务槽 s1 是另一会话的脚本（`scratch/S2-review-shape-1`，13:12:43Z 起）。13:31:01Z 之前，其他会话又在槽 1 与 s1 上先后运行了 23 个作业（`cargo test` 的过滤运行、`cargo doc` 与单个 Lean 模块的构建等，各不超过 3 分钟）；14:08:08Z 之后到检查结束，本检查是唯一持槽的任务。按事件日志以时间加权，检查期间其他任务平均占 0.48 个槽（门运行期间 0.35），基线那次检查期间平均占 2.63 个（门运行期间 2.70）。负载没有采样（见 [与规划的差异](#与规划的差异)）；事件日志只在准入时记录内存：检查期间各次准入时 swap 已用 16,336–16,344 MiB，内存压力等级 1–2。本检查的进程树 RSS 峰值 9,898,640 KiB（约 9.4 GiB）。没有被杀或超时的命令：`heavy.sh` 的释放记录没有 `signal`，收据中没有 `signal` 与 `timed_out`，窗口内其他任务的释放也都没有 `signal`。统计脚本与输出为 `batch2/record/slot-occupancy.py` 与 `slot-occupancy.out`。

| 步骤 | 基线 PR #63（s） | `63f58b1`（s） |
| --- | --- | --- |
| format | 1.6 | 1.6 |
| clippy | 0.3 | 0.3 |
| clippy-all-features | 0.1 | 9.5 |
| test-debug | 862.5（含 33 项慢测试） | 228.7 |
| test-debug-stack | —（新步骤） | 26.1 |
| test-doc | 12.1 | 12.7 |
| test-release | 429.4 | 266.0 |
| build-benches | 42.3 | 17.6 |
| docs | 3.4 | 2.4 |
| formal | 14,565.7 | 7,601.1 |
| 合计 | 15,917.4 | 8,166.1 |

门的各部分（前十一行是命令秒数之和，与最后一行门的墙钟都取自比较输出末尾的耗时表：本次一列取自 `final-compare/gate-vs-baseL.out`，基线一列取自 `batch2/record/baseL-identity.out`；其余各行两份输出中的基线值相同，声明范围一行前者只列本次的值，基线的值只在后者中；变异逐个构建。资格回归的两行墙钟与变异提取一行由 `batch2/record/` 的 `qual-timing.py` 与 `mutant-extract-times.py` 从日志算出，输出在同名的 `.out` 中）：

| 部分 | 基线 PR #63（s） | `63f58b1`（s） |
| --- | --- | --- |
| 13 个目标的提取 | 250 | 148 |
| 目标构建 | 621 | 354 |
| 声明范围 | 65.7 | 34.9 |
| 公理审计 | 81 | 36 |
| 变异构建 | 5,585 | 3,422 |
| 资格用例的提取（Charon / Aeneas） | 554.4（195.4 / 359.0） | 244.5（82.0 / 162.5） |
| 目标的提取（Charon / Aeneas） | 96.7 / 153.7 | 59.8 / 88.7（第一次提取含依赖的构建，见上） |
| 资格回归的主构建 | 112.7 | 86.9 |
| ill-typed 构建 | 61.9（10 次） | 12.9（1 次） |
| 资格回归的审计 / 模型核对 | 6.0 / 8.1 | 4.5 / 6.6 |
| 规格构建 / 审计 | 74.0 / 6.7 | 63.3 / 5.3 |
| 资格用例提取的墙钟（首次提取开始到最后一次结束） | 555.3 | 88.5 |
| 资格回归的墙钟（首次提取开始到模型核对结束） | 750.1 | 204.5 |
| 304 个变异的提取（日志：Aeneas 的 `Total execution time` / Charon 下 Cargo 的 `Finished … in`） | 4,856.1 / 2,029.9 | 1,843.6 / 1,297.5 |
| 门的墙钟 | 14,565 | 7,601 |

收据不记录变异的提取命令，所以变异的两项取自各变异 `extract/` 中的日志；同样的读法在 13 个目标上比收据的命令秒数少 1.7–3.0 s（Aeneas 150.8 对 153.7、85.7 对 88.7，Cargo 93.9 对 Charon 96.7、58.1 对 59.8）。门的墙钟中，收据记录了秒数的部分（目标的提取、构建、范围、审计与前提，变异构建，规格，以及资格回归的墙钟）基线为 7,451.9 s、本次为 4,274.4 s，其余 7,113.1 s 与 3,326.6 s 没有记录，其中变异提取的上述两项合计 6,886.1 s 与 3,141.1 s（`batch2/record/gate-breakdown.py`）。

两次检查都在共用的机器上运行，负载不同，耗时之比不能直接当作本批的效果：基线那次检查运行在磁盘告急与几个会话的并发清理之中，其他任务平均占 2.63 个 `heavy.sh` 槽，formal 一步比 PR #62 的检查（8,650.2 s，300 个变异）长约 5,900 s；本次检查期间其他任务平均只占 0.48 个槽，14:08Z 之后只有它持有槽（见上文槽与负载）。本批不改变异的 Lake 构建与目标构建，它们也由 5,585 s 变为 3,422 s、由 621 s 变为 354 s，可见合计由 15,917.4 s 变为 8,166.1 s 的差别大部分来自负载。与规划的估计对照，测得的部分如下，都受负载影响，只作参考：

- **A5**（估计 150–270 s）：资格用例提取的墙钟由 555.3 s（逐例运行，墙钟约等于命令秒数之和 554.4 s）变为 88.5 s（3 个工作进程，命令秒数之和 244.5 s），ill-typed 构建由 61.9 s（10 次）变为 12.9 s（1 次），资格回归自首次提取到模型核对结束由 750.1 s 变为 204.5 s。提取命令本身也因 A4、A6 与负载变快，这 545.6 s 不全是 A5 的效果。
- **A6**（估计 0–200 s，可能为负）：Charon 在 13 个目标上由 96.7 s 变为 59.8 s，在资格用例上由 195.4 s 变为 82.0 s，304 个变异的 Cargo 编译由 2,029.9 s 变为 1,297.5 s；这些与负载分不开，较可信的是 E4 的成对测量（10/10 对变异更快，差的中位 −2.40 s）。磁盘上，这次门运行之后 Charon 的目标目录约 44.2 GiB、没有增量会话（见 [A6 的 E4 与目标运行](#a6-的-e4-与目标运行)）。
- **B1**（估计约 300–1,150 s）：`test-debug` 由 862.5 s 变为 228.7 s，加上新的 `test-debug-stack` 26.1 s，合计少 607.7 s；`test-release` 本批不改（仍运行全部测试），由 429.4 s 变为 266.0 s 只是负载与编译的差别。
- **A4**（估计 0–2,500 s）：Aeneas 在 13 个目标上由 153.7 s 变为 88.7 s，在资格用例上由 359.0 s 变为 162.5 s，在 304 个变异上由 4,856.1 s 变为 1,843.6 s，合计由 5,368.8 s 变为 2,094.8 s。同一时段、同一批 LLBC 上两种模式的对照是预检 3：122 个单元顺序 314.2 s、默认 624.4 s（见 [A4 的三次预检](#a4-的三次预检)）。

#### 与基线的比较

基线是 PR #63 的完整检查（见 [基线的更换](#基线的更换)），与本批的起点 `ab003f6` 同树，两次检查的摘要都应 `dirty` 为 false。比较按规划 [完整检查的策略](2026-10-27-check-speed-round2-plan.md#完整检查的策略) 的比较口径，用 `compare/compare_gate.py --batch2`，不加 `--base-dirty-note`。`batch2/final-compare/run.sh` 以绝对路径运行，先在主库 `repos/casxi-cas` 中以 `git diff --name-status ab003f6 63f58b1` 写出 `changed-ab003f6-63f58b1.txt`（13 行，都是 `M`，与顶端检查之前写在 `batch2/record/` 的同名文件、与 `rebase2-review/changed-ab003f6-c82effd.txt` 都逐字节相同），门的比较等价于在项目组目录 `projects/calculator` 下运行：

```
python3 -I artifacts/casxi-cas/scratch/check-speed/compare/compare_gate.py --batch2 \
  --expected-inputs @artifacts/casxi-cas/scratch/check-speed/batch2/final-compare/changed-ab003f6-63f58b1.txt \
  --base artifacts/casxi-cas/scratch/check-speed/batch2/baseL/formal/runs/20261029T073536Z/receipt.json \
  --base-summary artifacts/casxi-cas/scratch/check-speed/batch2/baseL/validation/20261029T071304Z/summary.json \
  worktrees/casxi-cas/formal-batch2/artifacts/formal/runs/20261029T132508Z/receipt.json \
  worktrees/casxi-cas/formal-batch2/artifacts/validation/20261029T131543Z/summary.json \
  > artifacts/casxi-cas/scratch/check-speed/batch2/final-compare/gate-vs-baseL.out 2>&1
```

输出 `final-compare/gate-vs-baseL.out`，退出状态 0，末行 `NO PROBLEMS`，没有 DEVIATIONS 一节；输出开头基线两份文件的 SHA-256 与上文相同。路径的归一化除运行目录与工作树外，还把基线经 `/Users/erthoaers/Documents/Repository` 记下的路径读作其指向的 `/Volumes/Repository`：门收据中 15 个必须相等的字段共 475 个值只经此相同：473 条命令的 `argv`（资格用例的 Charon 命令 109 条、资格回归的 Lean 命令 4 条、规格 2 条，目标的构建、审计、范围打印与 Charon 各 13 条，变异构建 304 条，前提 2 条）与两个 `tools.prefix`，输出的 NOTES 逐项列出。

| 比较项 | 要求 | 结果 |
| --- | --- | --- |
| 门的 `status` 与 `complete` | 相同（`REQUIRED_TARGETS_VERIFIED`，true） | 相同：`REQUIRED_TARGETS_VERIFIED`，true；`failures` 两次都为 0 个，资格回归的 `failures` 也相同 |
| 目标、变异与 `failures` 的次序 | 相同（13 个目标、304 个变异，前提 1 条） | 相同：13 个目标的次序，7 个带键列表（前提、规格、目标及其提取命令与变异、109 例资格用例及其命令）的次序与成员，`failures` 的次序 |
| 每个变异的 `outcome` 与 `failed_theorems` | 304/304 相同 | `outcome` 304/304 相同，全部 `REJECTED`；`failed_theorems` 304/304 相同 |
| 各提取的 `complete`、诊断、外部项与 `generated_sha256` | 相同（13 个目标与 109 例），`registry-str-names` 的诊断除外 | 122 次提取：`complete` 122/122，诊断 121/122（另 1 处即下一行），外部项 244/244，`generated_sha256` 358/358 |
| `registry-str-names` 的诊断 | 恰少 `[Error] Unreachable` 与 `evaluate` 的一行，次序不变；`matches_expectation` 仍为 true，`differences` 相同 | 4 行变为 2 行，恰为删去这两行；`matches_expectation` 两次都为 true，`differences` 两次都为空；其他用例的诊断 0 处不同 |
| 审计出的公理、`unconstrained_declarations` 与前提记录 | 相同 | 相同：公理 3,676/3,676，`unconstrained_declarations` 13/13，前提记录 1 条、10 项 |
| 资格用例的 `differences`、`matches_expectation` 与资格回归的状态 | 相同（109 例，`QUALIFIED`） | 相同：`differences` 与 `matches_expectation` 各 109/109，状态 `QUALIFIED` |
| ill-typed 构建 | 10 次构建合为一次：状态 1，argv 为旧的公共前缀接各例模块（旧次序），`cases` 恰为旧的 10 例、计数与旧记录相同 | 10 次构建合为 1 次，状态 1，日志 `ill-typed.log`，argv 为 `lake build --no-cache --wfail` 接 10 例的模块（旧次序）；10 例的 `type_errors`、`type_errors_in`、`type_errors_in_file` 都与基线相同（例如 `rationals` 47 处、`match-machine` 12 处） |
| 各命令的状态与归一化之后的 `argv` | 相同；Aeneas 的 argv 只多 `-sequential`（13 个目标与 109 例） | 状态 596/596 相同；`argv` 474/596 相同，其余 122 条恰为 Aeneas 的命令，都只在 `-no-progress-bar` 之后多一个 `-sequential`（122 条合乎计划，0 条不合） |
| `cargo_target` | 不比较；每个有提取的单元都有，位于 `targets` 或 `qualification-<k>`（k < 3） | 13/13 个目标与 109/109 例都有；用例的工作进程为 0、1、2 各 33、37、39 例；不在本工作树 `cargo-target` 之下的 0 个 |
| 门收据与资格回归记录的 `kind` 与 `tools` | 相同（基线经 `/Users/erthoaers/Documents/Repository` 记录的路径归一化之后） | 相同：`kind` 2/2，`tools`（前缀、`toolchain_id`、`installation_sha256`）6/6 |
| 检查摘要的 `git.dirty` 与 `tools`，资格回归的 `model_check.rustc` | 两次的 `dirty` 都为 false；版本相同（基线为 rustc 1.99.0 与 cargo 1.99.0） | 相同：`dirty` 两次都为 false，rustc 与 cargo 版本相同，`model_check.rustc` 为 `rustc 1.99.0 (b940084d7 2026-09-28)` |
| `inputs` 与 `inputs_sha256` | 门的输入 409 个，变化的恰为 `cases.json`、`check.rs` 与 `xtask/src/formal/{extract,lean,process,qualify}.rs`；资格回归的 28 个只有 `cases.json` | 门的输入 409 → 409 个文件，变化的恰为这 6 个（都是 `M`），`inputs_sha256` 因此不同；资格回归 28 → 28 个，只有 `cases.json` 变化；本批另外 7 个改动的文件不在输入根之下 |
| `schema` | 不变（1） | 1 → 1 |
| 检查摘要的步骤 | 十步：`test-debug-stack` 紧跟 `test-debug`，状态 0、命令符合 `check.rs`、日志含“1 passed”、记录没有 `error`；`test-debug` 恰少 `-- --include-ignored`；其余步骤不变；`result` 为 `pass` | 符合：`test-debug-stack` 状态 0、命令与 `check.rs` 相同、日志含 `test result: ok. 1 passed;`；`test-debug` 的命令恰少 `-- --include-ignored`，`test-release` 不变；其余步骤的次序与成员相同、状态都为 0；`result` 两次都为 `pass` |
| 其余字段 | 按默认规则必须相等 | 4,331 个值，0 个不同 |
| 可以不同而无须解释的字段 | 秒数、`cwd` 与 `log` 的路径、`llbc_sha256`、Lake、Charon 与 Aeneas 日志的 `log_sha256`、`started` 与 `finished`、`git.head`、`seed.manifest_sha256`、`model_check.vectors_sha256` | 不比较 |

#### 生成定义的比较

A6 与 A4 要求变异的生成定义也不变，而收据中没有逐变异的摘要（C5-1a 之前），所以另用 `compare/compare_generated.py` 逐文件比较：

- **同树，与 baseL**：`python3 -I …/compare_generated.py …/batch2/baseL/formal/runs/20261029T073536Z worktrees/casxi-cas/formal-batch2/artifacts/formal/runs/20261029T132508Z --base-receipt <基线>/receipt.json --new-receipt <顶端>/receipt.json --json generated-same-tree.json`（`final-compare/run.sh`）。基线开启增量编译、以默认模式运行 Aeneas，顶端关闭增量编译、以顺序模式运行；两者在全部单元上相同，加上预检 3 在 baseL 的同一批 LLBC 上两种模式相同，即说明 A6 与 A4 各自都不改变生成定义。`96acdc6` 与 `ab003f6` 之间全部单元都改动或新增（见 [基线的更换](#基线的更换)），所以 A6、A4 两节对生成定义的要求都由这一项承担。输出 `final-compare/generated-same-tree.txt`，退出状态 0，`NO PROBLEMS`：两边都是 13 个目标、304 个变异与 109 例，各 3,297 个生成文件，3,297 个必须相同的文件全部逐字节相同（目标 13、变异 304、用例 109 个单元都相同），两边各有 122 个单元的 `generated/` 与收据相符；`const-str-names`、`registry-str-names` 与 `static-str-table` 3 例两边都没有生成文件。
- **跨树，与第一批保留的副本**：`python3 -I …/compare_generated.py …/batch1-retained/run worktrees/casxi-cas/formal-batch2/artifacts/formal/runs/20261029T132508Z --base-manifest …/batch1-retained/manifest.json --base-receipt archives/disk-cleanup/20261028T030438Z/evidence/casxi-cas/formal-declaration-ranges/artifacts/formal/runs/20261027T210317Z/receipt.json --new-receipt <顶端>/receipt.json --keyinputs …/batch2/keyinputs/keyinputs-96acdc6-ab003f6.json --repo repos/casxi-cas --own-changes @changed-ab003f6-63f58b1.txt --json generated-cross-tree.json`（`final-compare/run.sh`）。按 [跨树的比较](2026-10-27-check-speed-round2-plan.md#完整检查的策略)，只要求两棵树之间关键输入不变的单元逐字节相同；`96acdc6` 与 `ab003f6` 之间没有这样的单元，所以这一项不约束任何单元，它核对的是两边收据的输入与各自修订的被跟踪文件相同，以及每个单元的差异都能按名归到 PR #62 或 #63。输出 `final-compare/generated-cross-tree.txt`，退出状态 0，`NO PROBLEMS`：保留副本的 2,820 个文件都与其清单的 SHA-256 相符；基线收据的 363 个输入与 `96acdc6`、顶端收据的 409 个输入中的 403 个与 `ab003f6` 被跟踪的文件相同（另 6 个是本批自身的改动，即上文门的输入中变化的 6 个）；必须相同的文件 0 个，13 个目标、304 个变异与 109 例共 426 个单元全部豁免，归因为 PR #62 的 426 个与 PR #63 的 265 个（一个单元可归到两次合并）。作记录的比较中，`function-registry`、`monomial-orders` 与其 41 个变异（只是登记项与证明模块改动）仍逐字节相同，另 3 例两边都没有生成文件；其余 10 个目标、200 个变异与 105 例不同，1 个目标、63 个变异与 1 例只在顶端。逐单元的结果与顶端检查之前以 baseL 代替顶端的试跑（`batch2/record/generated-batch1retained-vs-baseL.txt`）相同。

合并：检查结束后 `origin/main` 仍为 `ab003f6`（`63f58b1` 的祖先），分支不需要再变基；合并提交 `095ceee` 的树与 `63f58b1` 的树 `29becb4` 相同（`git rev-parse 095ceee^{tree}`），所以上面的收据就是合并的树的收据，检查后在 `63f58b1` 的干净工作树上 `cargo xtask formal receipt` 为 `CURRENT`。这次 `formal receipt` 运行于合并（17:34:13Z）之前的 17:32Z，规划写的是合并后在合并的树上运行；两棵树相同，所以两者等价，第一批也是这样做的。

## 与规划的差异

- **`main` 两次前进，基线两次更换。** 规划的批次表写第二批的基线“其间没有别的合并时即第一批的”；本批开始后 PR #62 与 PR #63 先后合并，按“比较的基线”一条两次变基，最终以 PR #63 的完整检查为基线。顶端在 `b40ca97` 之上时排入的完整检查，因 F01–F03 会话 L 线的检查先开始、会先合并，在取得槽之前撤下，没有在那个 head 上跑完整检查；完整检查只在第二次变基并经审查之后的顶端 `63f58b1` 上跑了一次。四段的审查都在第一次变基前的提交上进行；第一次变基后只有 `range-diff`、批次补丁的核对与变基后的验证（由 A4 的审查者复核），第二次变基另经一次独立审查（含 15 个提交的逐个核对、L 与本批的交互与预检 3），都没有逐段重审。
- **PR #62 的检查摘要不干净一项不再适用。** 第一次变基时基线的摘要 `dirty` 为 true，曾准备以门输入的逐个核对与测试计数代替，比较时记为偏差；最终的基线 `dirty` 为 false，规划的口径照原文满足，见 [基线的更换](#基线的更换)。
- **k 为 33，N 不同。** 规划按 `bac5410` 写 31 个 `#[ignore]` 与 N=1,466；本批的树上 `#[ignore` 为 33 个（`git grep` 在 `src` 与 `tests` 中，`b40ca97`、`ab003f6` 与 `63f58b1` 相同；`docs/conventions/testing.md` 中另有一处是文字，不计），N 预期为 1,675（`63f58b1` 上 `#[test]` 的个数；`ab003f6` 上为 1,662，与 PR #63 检查的计数相同）。变基前 B1 的 `--skip-formal --slow` 在 `96acdc6` 的树上得 N=1,502（`0824cf8`）与 1,505（`21594d5`），k=31。变基后的树上没有单独跑 `--skip-formal --slow`，计数只来自顶端的完整检查。
- **比较工具。** 规划只要求给第一轮的 `compare_full.py` 加 `--base`；第一批写了 `compare_gate.py`，本批为它加 `--batch2`、`--base-dirty-note` 与 `--qualification`，并新写 `compare_generated.py` 实现生成定义的同树与跨树比较（规划的跨树规则此前没有实现）。比较工具本身经独立审查，未编码的部分见 [后续问题](#后续问题)。最终的比较不再用 `--base-dirty-note`。
- **磁盘与依赖构建。** 外置盘几次告急。08:30Z 前后，为第一次排入的完整检查删除了工作树的 `artifacts/formal/cargo-target` 与 A6 实验的构建目录。L 线的检查运行期间，外置盘于 10:46Z 降到 18 GiB 可用（99%）：F01–F03 会话与本会话各自清理了自己的可重建产物（本会话删除了自己旧目标运行中可重建的构建输出与工作树的 `target/`），可用空间回到约 92 GiB；随后经用户批准，删除了 `foundation-next` 工作树（不属于本会话，属主会话联系不上）的 Charon 构建缓存 `artifacts/formal/cargo-target`（448 GB，可重建，不含收据、日志或生成代码，没有归档；源码、暂存的改动、`target/` 与运行目录没有动），之后可用 565,300,612 KiB（约 539 GiB），入口为 `projects/calculator/archives/disk-cleanup/20261029T105152Z/README.md`（相对 Repository 根）。所以顶端检查的测试步骤与门的第一次目标提取都要先构建，实际只多出少量编译（见 [分支顶端的完整检查](#分支顶端的完整检查)）；基线那次检查也是在磁盘告急与并发清理中跑完的。顶端检查期间磁盘守护日志记下的可用空间不低于 520,280,324 KiB（约 496 GiB），最后约 18 分钟没有记录。
- **顶端检查期间没有采样负载。** 规划 [完整检查的策略](2026-10-27-check-speed-round2-plan.md#完整检查的策略) 的“记录”一条要求写运行期间的槽与负载；第一批在检查期间以 `sysctl vm.loadavg` 采过一次，本次从头到尾没有采样负载（load average）。能读到的只有 `heavy.sh` 在检查窗口内 24 次准入（本检查 1 次、其他任务 23 次）时记录的 swap 已用 16,336–16,344 MiB 与内存压力等级 1–2，以及按事件日志算出的槽占用（其他任务平均 0.48 个槽，见 [分支顶端的完整检查](#分支顶端的完整检查) 的槽与负载一条）；磁盘守护日志也缺最后约 18 分钟。所以两次检查耗时的对照只作参考。
- **A4 的预检 2、3 覆盖全部单元。** 规划要求第一批之后新增或改动的单元在第二批的起点上“先用 Charon 重新提取，再以默认模式与顺序模式运行 Aeneas”；预检 2 与预检 3 分别直接用 PR #62 与 PR #63 门运行（各与当时的起点同树）的 LLBC，覆盖全部 422 与 426 个单元，而不只是改动的，不重新运行 Charon。到最终的起点 `ab003f6`，第一批的树之后全部单元都改动或新增，规划第 1 步的后一半由预检 3 承担。预检 1 按规划在第一批保留的副本上进行。
- **A6 没有单独做新增与改动单元的开关提取。** 规划要求第一批之后新增或改动的目标与变异在第二批的起点上各做一次关闭与开启增量编译的提取，到 `ab003f6` 这已是全部单元；没有做，由顶端检查与 baseL 的同树比较（基线开启增量编译、默认模式，顶端关闭增量编译、顺序模式，全部 426 个单元）与预检 3（baseL 的同一批 LLBC 上两种 Aeneas 模式的生成定义相同）合起来代替：两者都相同时，A6 单独也不改变生成定义。另外，A6、A4 两节要求的“变异的生成定义与第一批保留的 SHA-256 清单相同”经跨树的限定后不约束任何单元（见 [生成定义的比较](#生成定义的比较)），实际由同树比较满足。这是验证结果为 QUALIFIED 的原因。
- **A5 的故障运行由审查者完成。** 规划写“在 scratch 分支上把一例 ill-typed 用例改成能通过”；作者因机器过载没有跑，审查者在 scratch 副本中跑了，结果符合预期。
- **A5 的细节。** 工作进程数取上限 3；收据键为单数 `ill_typed_build`，没有 ill-typed 用例时不写；旧的共享目标目录不再使用。
- **A6 的细节。** 可选的提取环境变量名没有写进记录，收据中看不到 `CARGO_INCREMENTAL=0`，只由生成定义不变间接证明；变量也到达 Aeneas（不读环境变量，无影响）；`cdd9571`（原 `2466d5f`）的提交信息中的磁盘数字有误，由 `fdcf452`（原 `7e19972`）更正。
- **B1 规划之外的部分。** 检查摘要的 `error` 键；`Step::failure`、`Step::record` 与 `run_steps` 三处重构及其测试（审查要求或为杀死存活的变异而加）；`CONTRIBUTING.md` 安装段的命令改为 `--skip-formal`；`tests/environment/collections.rs` 的文档注释。
- **A4 的提交信息在审查后改写两次**（树都不变）：`78f312d` → `95c696d`，`c82effd` → `63f58b1`；完整检查跑在 `63f58b1` 上。
- **`formal receipt` 在合并前运行。** 规划 [完整检查的策略](2026-10-27-check-speed-round2-plan.md#完整检查的策略) 写合并后在合并的树上运行 `cargo xtask formal receipt`；本批于合并（17:34:13Z）之前的 17:32Z 在 `63f58b1` 的干净工作树上运行，合并提交 `095ceee` 的树与 `63f58b1` 的树相同，两者等价，第一批也是这样做的（见 [生成定义的比较](#生成定义的比较) 之后的合并一段）。
- **收益只在顶端检查中测得一部分。** 规划各项的节省都是估计；本批测得的是 ill-typed 构建由约 91 s 变为约 17 s（第一批的树）、由 62.4 s 变为 24.4 s（第一次变基后，重负载下）、由 61.9 s 变为 15.2 s（第二次变基后，对 baseL 的资格部分）；第二次变基后资格用例的提取命令秒数之和由 554.4 s 变为 302.4 s（Charon 195.4 s 变为 111.7 s，Aeneas 359.0 s 变为 190.7 s，两次的负载不同）；三次预检中一个进程接一个进程的 Aeneas 耗时，以及 E4 的提取耗时与磁盘增长；顶端完整检查与基线相比，资格用例提取的墙钟由 555.3 s 变为 88.5 s，ill-typed 构建由 61.9 s 变为 12.9 s，`test-debug` 加栈测试一步少 607.7 s，Aeneas 在目标、资格用例与变异上合计由 5,368.8 s 变为 2,094.8 s，一次门运行在 Charon 的目标目录中留下约 44.2 GiB、没有增量会话（见 [分支顶端的完整检查](#分支顶端的完整检查) 的耗时一节）。这些都受当时的负载影响，两次完整检查的负载相差很大，不能把差值当作各项的节省。

## 与 F01–F03 会话的协调

- 已通知该会话本批的范围；双方同意按规划，后合并的一方变基，冲突由后合并的一方解决。该会话的 L 线（PR #63）改 `docs/formal-verification.md`、`xtask/src/formal/{inventory,lean,legacy,premises,registry}.rs`、登记与证明模块和 `src/algebra/factorization/finite.rs`，不改 `qualify.rs`、`extract.rs`、`process.rs` 与 `check.rs`；本批第二次变基只在 `docs/formal-verification.md` 的一段冲突（见 [基线的更换](#基线的更换)）。它的下一个叠放会新增资格用例 `series-parameters`（预期翻译成功、没有诊断），按协调约定在顺序模式下取预期诊断，两边对 `cases.json` 的修改按合并先后变基。
- 两边共用 `heavy.sh` 的槽；`--front` 只用于已评审、下一个要合并的 head 的完整检查，不论属于哪个会话。L 线的检查于 07:13:04Z 先取得槽，本批 08:19:54Z 排入的一次因此撤下；L 合并后由本批变基、在新的 head 上重跑。
- L 合并后，该会话保留其门运行目录 `worktrees/casxi-cas/wave7/artifacts/formal/runs/20261029T073536Z`，直到本批告知比较已做完；本批已把检查摘要与门运行克隆到 `batch2/baseL/`。2026-10-29T17:34:38Z 合并后的通知（下一条）中告知比较已做完，`wave7` 中的这次运行目录可以清理。
- 合并后，于 2026-10-29T17:34:38Z 以本机的会话间消息告知该会话：合并提交 `095ceee`（父提交 `ab003f6` 与 `63f58b1`，树同 `63f58b1`），请其变基；本批的完整检查即其下一次合并的基线（两份收据的路径与 SHA-256，`dirty` 为 false，十步与门的结果；`formal-batch2` 中这两个目录保留到该会话说用完）；改动的文件；收据与检查摘要的变化（每条提取记录的 `cargo_target` 与资格回归的三个工作进程目录；`ill_typed_build` 取代 `ill_typed_builds`，日志 `ill-typed.log`；Aeneas 的 `-sequential` 与 `registry-str-names` 的诊断由 4 行变为 2 行；提取环境的 `CARGO_INCREMENTAL=0` 在收据中看不到；检查摘要的十步与 `test-debug-stack`，以及与这次检查比较时 debug 1,642 项通过、33 项 ignored，release 1,675 项）；与 L 的检查比较的结果；新增资格用例 `series-parameters` 须在顺序模式下取预期诊断。消息没有提到检查摘要的 `error` 键（只在输出核对失败时出现），见 [收据与检查摘要的变化](#收据与检查摘要的变化)。
- PR #62 不属于 F01–F03 会话；其完整检查由本批从其工作树克隆为第一次变基时的基线（见 [基线的更换](#基线的更换)），该工作树的源码与运行目录没有动，其 Charon 构建缓存经用户批准删除（见 [与规划的差异](#与规划的差异) 的磁盘一条）。

## 后续问题

### 审查留下的次要意见

- **A5（首轮留下 1 项，复核留下 2 项）**：首轮意见 2 的后半没有处理：`a_qualification_that_stops_keeps_its_receipt` 核对三个工作进程的目标目录互不相同时只比较 `cases[1]` 与 `cases[2]`，结果依赖调度，变异 N09（`cargo_target(root, worker % 2)`）在提交的测试与审查测试下都存活（`A5-review-r1/mutations-review.txt`），A5 修复的复核没有重跑它；可加断言，要求 k < `EXTRACTION_WORKERS` 时各 `cargo_target(root, k)` 互不相同。复核留下的两项：`on_workers` 断言上方的注释写成“A panic in `work` has reached the caller through the scope”，读起来像已经发生过 panic，宜改为假设语气；整个资格回归的测试只断言失败恰为“the qualification stopped: …”，没有检查 `aborted` 的内容，停止点只是间接钉住，以后在 ill-typed 构建与模型核对之间加入会中止的步骤时察觉不到。首轮的 6 项除第 2 项的后半外已按 [审查](#审查) 一表处理；其中旧的共享目录 `cargo-target/qualification` 在别的工作树中可按磁盘清理规则删除（`formal-batch2` 中已随整个 `cargo-target` 删除）。
- **A6**：`cdd9571`（原 `2466d5f`）的提交信息仍写“about 53 GB”，以 `fdcf452`（原 `7e19972`）的正文（约 83 GiB、342 个会话）为准；每次提取在 Cargo 目标目录中留下一个以后不用的单元（约 137–143 MiB），顶端完整检查的一次门运行留下 317 个、约 44.2 GiB，可在提取完成后删除该单元，在 A6 之外另做；在此之前，每次完整检查前须确认磁盘足够或清空工作树的 `cargo-target`。
- **B1（复核留下 4 项）**：`run_steps` 中 `execute` 返回错误的情形没有测试（R9：换成默认值时，无法启动的程序被当作通过，不带 `--slow` 时每步都会悄悄通过）；两个步骤测试只核对 `test-debug` 参数的前三项（R10、R10b、R10c：debug 测试改为 release、去掉 `--tests` 或加 `--all-features` 都不被发现）；`run` 中原本没有测试的部分（`result` 与返回值的对应、`slow` 的传递、被信号结束时的 `unwrap_or(-1)`、标准错误并入日志，R5–R8 与 R18），B2、B3 改写 `run` 时应像 `run_steps` 一样抽成纯函数并测试；比较时 `steps[test-debug].command` 的变化与 `error` 键须说明（已由 `--batch2` 与本记录处理）。
- **A4（3 项）**：都已处理：提交信息已改写（`95c696d`，第二次变基后又改写为 `63f58b1`）；预检 1 的日志注记以 `p1-compare-abs.out` 为准，`lean_files_seq_vs_gate` 不引用；预期的核对以 `p1-compare-head.out`、`p2-compare-head.out` 为准。若以后再用这套预检脚本，须先修 `compare.py` 的相对路径归一化与死指标。
- **第二次变基的审查（2 项次要）与复核（1 条说明）**：`compare.py`（`a4-main/` 与 `a4-L/` 的同一脚本）的 `lean_files_seq_vs_gate` 以空的 `range(0)` 求和，恒为 0，看似 Lean 文件的计数却不含信息，不能当作证据（本记录不引用；可删去或改为真正计数，属 scratch 工具）；L 的 `formal impact`（`xtask/src/formal/legacy.rs`）对基础修订的整个 `src/` 逐个文件调用 `git show`（约 270 个进程，一个接一个），既不用 A5 的 `on_workers` 也不批量读取，不在检查与门的路径上、不是正确性问题，变慢时可改用 `git cat-file --batch` 或 `process::on_workers`，在本批之外另做（属 L 的代码）。复核者另说明：A4 的提交信息说两种模式“都在每次提取的 LLBC 上运行”，后面又只把 122 个单元算作“两种模式都跑的”，把门运行本身算作变异的默认模式运行时才准确；这一措辞在第一次审查的版本中就有，没有改。
- **比较工具（7 项）**：
  1. 没有模式能比较两条都在 A5 之后的记录：默认规则把每例的 `cargo_target` 报为问题，`--batch2` 又要求 A4 的变化出现；第三批以本批的完整检查为基线时就会遇到，须加一个选项（或在两边都记录 `cargo_target` 时自动放行并保留形状检查）。作者说“`formal qualify` 连跑两次”可用 `--qualification` 比较，目前做不到。
  2. 只允许 Charon 的命令多 `CARGO_INCREMENTAL=0`；提取的环境也交给 Aeneas，收据一旦记录环境就会误报。今天收据不记录环境，这段代码不运行。
  3. B1 的计数关系只报告、不判定：k 不与树上的 `#[ignore` 个数比较，release 的计数不与基线比较，少一个测试二进制不会被报出；本记录手算核对（见上文测试计数）。可改为判定“栈测试 1 项、release 0 项 ignored、debug 通过加 ignored 等于 release 通过”。
  4. `compare_generated.py --own-changes` 列出的路径在新一侧的树核对中整个跳过，不与顶端修订的内容比较；可加 `--own-rev`，或写明只由 `compare_gate.py --expected-inputs` 核对。
  5. 没有防止 BASE 与 NEW 是同一目录（`generated-base62-vs-base62.txt` 就是这样的自比较）；`aeneas/` 或 `generated/` 下的符号链接目录会被悄悄跳过。
  6. 自测第 6 节的第一批 V2 测试因 `formal-declaration-ranges` 已移除而跳过（6 项）；可改指归档 `archives/disk-cleanup/20261028T030438Z/` 中的运行。
  7. 两处措辞：一句哨兵文字写成 `96acdc6` 的树（应为基线的，当时即 `b40ca97`）；`compare_generated.py` 文档字符串引用的 `extract.rs` 行号范围过时。

  另有作者列出的未编码部分：`compare_gate.py` 只做同树比较；Lake、Charon 与 Aeneas 日志去掉计时与路径之后的跨运行内容比较没有做；A5 的“ill-typed 用例之外没有 `error:` 与 `warning:`”由门自己判定，比较脚本不重读 `ill-typed.log`。

### 规划中仍未决的事项

- **第一批的 A3 故障注入**（规划 A3 一节要求的两次手工运行：变异构建中途 `kill -9` 一个 `lake` 进程，得到写出的 `TOOL_FAILURE` 收据；用测试时限覆盖强制超时，得到带 `aborted` 或 `timed_out` 的收据）仍没有运行，[第一批执行记录](2026-10-27-formal-declaration-ranges-and-tool-failures.md) 因此仍为 IN PROGRESS，补做这两次后才能改为 COMPLETE；以别的做法（例如在 `--target` 运行中杀掉真实的 Charon 与 Lake）代替其中一次须负责人决定。第一批的次要后续（两处审计调用点选用的允许公理与收据键 `targets`、`mutants` 没有测试；读模型时的 `InvalidData` 判为工具失败；导入处的错误与宏、派生实例范围的文档措辞；规格构建失败的消息只列错误）见其 [后续问题](2026-10-27-formal-declaration-ranges-and-tool-failures.md#后续问题)。
- **A3 的时限与低优先级**（规划未决事项 2）：`heavy.sh` 2.0.0 以 `taskpolicy -c utility` 运行目标运行与试提取，低优先级下的时限仍未按实测核对。
- **`heavy.sh` 2.0.1**：2.0.0 的确认审查留下 6 项次要问题，都不影响互斥：卡住的 `state.lock` 下对 TERM 的响应延迟；租约轮询取锁没有时限；`nested-lost` 之后的 guardian 边界；释放的次序；高争用时出现 `state-lock-stuck`；文档。中断的修正版没有审查，不能直接部署；改完要独立复审，再按部署步骤以新文件加 `mv` 原子替换。内存阈值在运行一周后按 `locks/log/` 校准；`heavy-v1.sh` 在所有 v1 进程结束、v2 运行几天后删除。
- **第三批**：3a 为 A7、A8 与 B4（`perf/formal-mutant-pipeline` → `perf/formal-workers` → `perf/formal-qualification-overlap`），3b 为 B2 与 B3（`perf/check-lanes`），基线是本批合并的完整检查（其间没有别的合并时）；负责人确认之前工作进程数默认为 1（规划未决事项 5）；B2、B3 改写 `run` 时一并处理 B1 留下的测试缺口；比较前须先给比较工具加两边都带 `cargo_target` 的模式。
- **第四、五批**：C5 的写入、影子比对与读取（cas/0.5/V00/T06），以及读取上线后到 V4 齐全期间每次合并的双跑规则，按规划进行。
- **安装器构建 Aeneas 库时是否也关闭构件缓存**（第一轮遗留，规划未决事项 8）仍待负责人决定。
- **调研事故留下的** casxi-system 不完整收据目录 `repos/casxi-system/artifacts/validation/20261027T061705Z/`（规划未决事项 9）仍由负责人决定。
- **第一批保留的副本**（规划未决事项 10）：本批用到它的比较都已写入本记录（A6 的目标运行与 E4、A4 的预检 1、`compare_generated.py` 的跨树比较），按规划在本记录合并后删除，见 [工作树](#工作树)。

## 工作树

- **casxi-cas `formal-batch2`**：`perf/aeneas-sequential`，HEAD `63f58b1`（已在 `origin/main` 中，经 PR #64 合并），工作区干净；本地分支 `perf/formal-qualification-pool`（`e64630d`）、`perf/charon-non-incremental`（`fdcf452`）、`test/slow-tests-in-release`（`637138d`）与 `perf/aeneas-sequential`（`63f58b1`），远端只有最后一个（合并后未删除）。被忽略的 `artifacts/` 中有本批的资格回归记录 `20261028T011850Z`、`20261028T012719Z`、`20261029T035336Z`、`20261029T073548Z` 与 `20261029T122037Z`，目标运行 `20261028T030259Z` 与 `20261029T040036Z`（2026-10-29 为腾出磁盘删去了其中可重建的 `backend`、`stage`、`package` 与 `.lake`，收据、日志与生成代码仍在），`--skip-formal --slow` 收据 `20261028T221151Z`、`20261028T224055Z`（`d032130`，B1 修复的中间提交）、`20261028T225159Z` 与两次故障运行的收据 `20261028T222143Z`、`20261028T225643Z`，以及顶端完整检查的检查摘要 `validation/20261029T131543Z/` 与门运行 `formal/runs/20261029T132508Z/`（约 30 GiB）。后两者是 F01–F03 会话下一次合并的比较基线，按通知保留到该会话说用完；之后、按磁盘清理规则移除之前，归档顶端完整检查的检查摘要与门运行目录（含变异日志）和上述运行，附 SHA-256 清单并逐个复核；移除前核对 HEAD 已在 `origin/main`、工作区干净、没有进程打开其中的文件、未占用重任务槽。Charon 的构建缓存 `artifacts/formal/cargo-target`（约 46 GiB，见 [A6 的 E4 与目标运行](#a6-的-e4-与目标运行)）可重建，不归档，磁盘紧张时可以先删。本地分支随工作树处理。
- **第一批保留的副本** `artifacts/casxi-cas/scratch/check-speed/batch1-retained/`（3,903 个文件，约 1.6 GiB，清单 `manifest.json`）：按规划未决事项 10，本记录写明它在本批的比较中的用途之后删除，删除在本记录合并之后进行；撰写时仍在。
- **基线的克隆** `artifacts/casxi-cas/scratch/check-speed/batch2/baseL/`（最终的基线）与 `batch2/base62/`（第一次变基时的基线）：都是 APFS 克隆，保留到本记录合并之后。baseL 的原件在 F01–F03 会话的 `wave7` 工作树中，合并后已告知该会话可以清理；base62 的原件所在的 `foundation-next` 工作树不属于本会话，是否清理由其会话与用户决定。
- **casxi-cas `formal-declaration-ranges`**：第一批的工作树已于 2026-10-29 移除（A6 的同树比较做完之后；A4 预检 1 只读保留的副本），归档与恢复入口 `projects/calculator/archives/disk-cleanup/20261028T030438Z/README.md`（相对 Repository 根）：第一批完整检查的检查摘要 `validation/20261027T203619Z/` 与门运行 `formal/runs/20261027T210317Z/`（含变异日志）以及此前四次目标运行，共 8,850 个文件、217,077,757 字节，在 `evidence/casxi-cas/formal-declaration-ranges/artifacts/` 下，SHA-256 与第一批记录相同；移除使外置盘可用空间增加约 133 GiB；本地分支 `fix/formal-declaration-ranges` 与 `fix/formal-tool-failures` 已删除，远端分支未改动。第一批记录中按工作树路径写的收据，现以归档中的同一相对路径为准。
- **casxi-cas `check-speed-plan`**（游离在 `ebb18df`），**本仓库 `check-speed-plan` 与 `formal-declaration-ranges`**：按用户的选择保留。
- **本仓库本记录的工作树**：`worktrees/casxi-build/check-speed-batch2`，分支 `docs/cas-check-speed-batch2`（自 `main@8ace8dc`，提交前变基到 `main@58bc0be`），在本记录合并后移除。

## 状态

- 不对应新的计划任务；cas/0.5/V00/T03 保持 COMPLETE / QUALIFIED，cas/0.5/F11/T01 保持 COMPLETE / PASS，cas/0.5/V00 保持 IN PROGRESS / QUALIFIED，当前状态以 [0.5 阶段状态](../../archive/cas-0.5.md) 为准。
- casxi-cas：`perf/formal-qualification-pool` → `perf/charon-non-incremental` → `test/slow-tests-in-release` → `perf/aeneas-sequential` 经 [PR #64](https://github.com/erthoaers/casxi-cas/pull/64) 合并（`095ceee`）；顶端 `63f58b1` 的完整检查十步通过，门为 `REQUIRED_TARGETS_VERIFIED`，与基线（PR #63 的检查）的比较 `NO PROBLEMS`，13 个目标、304 个变异与 109 例的生成定义与基线同树逐字节相同，与第一批保留副本的跨树比较全部豁免并逐个归到 PR #62 与 #63，收据为 CURRENT。本记录为 COMPLETE / QUALIFIED，限定条件是 A6 对新增与改动单元的单独开关提取由同树比较与预检 3 代替；第一批的 A3 故障注入仍是第一批记录的未完成项。
- 通知：合并后已按 [与 F01–F03 会话的协调](#与-f01f03-会话的协调) 告知该会话（2026-10-29T17:34:38Z），并告知 L 的门运行目录可以清理。
- 本记录经本仓库的 PR 合并。未同步 Linear。
