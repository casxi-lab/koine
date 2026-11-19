# 2026-11-02 CAS 完整检查加速第二轮第三批：变异流水、工作进程池、资格回归与目标重叠、检查分线与信号停止（A7、A8、B4、B2、B3）

本批是完整检查加速第二轮（[规划记录](2026-10-27-check-speed-round2-plan.md)）的第三批。前两批缩短的是每个单元的耗时，本批让工作并行起来：
- 目标内，构建一个变异时同时准备下一个（A7）；
- 证明目标在工作进程池上运行，默认 2 个（A8）；
- 资格回归与规格作为池中的一个单元，与目标同时运行（B4）；
- `cargo xtask check` 让证明门与 cargo 各步并发，debug 与 release 两条测试线并行（B2、B3）。

实现中发现 `formal run` 与 `check` 不处理信号：按 pid 发 TERM 时工具进程树成为孤儿，在锁外继续运行。经负责人批准，信号停止并入本批。改动登记在 cas/0.5/V00/T03 建立的 required 门之下，B2、B3 另登记在 cas/0.5/F11/T01 的检查编排之下（2026-10-27 决定 9（检查加速）），不新建任务，两项任务的状态不变。代码、测试与文档在 casxi-cas，用英文、不含计划编号。

- 日期/时区：2026-11-02（America/Los_Angeles）；实现与审查自 2026-10-29 起，跨两个会话，第一个会话因额度中断。
- Task / Milestone：cas/0.5/V00/T03 的 required 门与 cas/0.5/F11/T01 的检查编排；不对应新的计划任务。
- 工作状态：COMPLETE。已经 casxi-cas [PR #69](https://github.com/erthoaers/casxi-cas/pull/69) 合并（合并提交 `7ba5791`，父提交 `9e4f430` 与 `58d028e`，树与检查过的 `58d028e` 相同）。
- 验证结果：QUALIFIED。顶端 `58d028e` 的完整检查十步通过，门为 `REQUIRED_TARGETS_VERIFIED`，与基线（PR #68 的完整检查）比较，判定字段逐项相同。按负责人 2026-11-01 与 2026-11-02 的决定，规划或审查要求的以下验证没有运行，见 [与规划的差异](#与规划的差异)：
  - `--sequential` 对照；
  - 同一棵树上 W=1 与 W=2 的比较；
  - B4 的 A/B；
  - 顶端检查的内存采样；
  - 生成定义的跨树比较。
- 依据：规划记录的 A7、A8、B2、B3、B4 各节，[批次与分支叠放](2026-10-27-check-speed-round2-plan.md#批次与分支叠放) 与 [完整检查的策略](2026-10-27-check-speed-round2-plan.md#完整检查的策略)；负责人决定的英文清单 `artifacts/casxi-cas/handoff/2026-10-27-check-speed-2/decisions.md`（2026-10-31 至 2026-11-02 各条）。

## 范围

| 仓库 | 分支 | 提交 | 合并 |
| --- | --- | --- | --- |
| casxi-cas | 一条线性栈，自 `095ceee` 建立：<br>`perf/formal-mutant-pipeline`（A7）→ `perf/formal-workers`、`perf/formal-workers-next`（A8，含审查修改与默认 W=2）→ `perf/formal-qualification-overlap`（B4）→ `fix/formal-stop-on-signal`（信号停止）→ `perf/check-lanes`（B2、B3，check 的信号部分与栈顶四项）<br>合并前整条栈变基到 `main@9e4f430`，成为 `perf/check-speed-batch3`，顶端 `58d028e` | 50 个，见下 | PR #69，`7ba5791` |
| 本仓库 | `docs/cas-check-speed-batch3`（自 `main@a946cab`） | 本记录；[工作区](../../../../progress/WORKSPACE.md) 第二轮一行（路径与说明）；[0.5 阶段状态](../../archive/cas-0.5.md) 的更新时间、记录列表、本批 PR 的一句与“下一步”第 8 项；[文档与测试约定](../../../docs/governance/cas-documentation-and-testing.md) 中 `cargo xtask check` 的运行顺序（规划 B2 的完成标准要求在本批记录的 PR 中修改） | 经本仓库 PR 合并 |

提交（变基后的编号）：
- A7：`62c26d0`–`3b70f72`；
- A8：`65f0cb7`–`0093887`，其中 `c7a2dfd` 把默认改为 2；
- B4：`7b03bf8`–`923d869`；
- 信号停止的 formal 部分：`1c4bed8`–`32282cd`；
- B2、B3：`47371e2`、`51cbecf`；
- check 的信号部分：`6f413cc`–`e8b3613`；
- 栈顶四项：`ce37d0d`、`36b06f5`、`4690a81`、`58d028e`。

每段先由作者代理实现，再交独立审查者审查，审查后的修改再交复核；变基另做一次只读 diff 的审查。B2、B3 与 check 的信号部分的 ACCEPT 针对 `perf/check-lanes@ad5be7b`；栈顶四项（变基前在 `perf/check-lanes@ce594b7`）另经一次审查 ACCEPT。各轮的结论原文在本机会话的工作流日志与 `artifacts/casxi-cas/scratch/check-speed/batch3/` 中，不入库。

## 改动

- **A7，变异流水**：目标内，构建变异 i 时由另一个线程准备变异 i+1，交接深度为 1。结果由主线程按变异次序记录，同一时刻最多一个 Charon、一个 Lake。
- **A8，工作进程池**：
  - `cargo xtask formal run --jobs W`（或 `CASXI_CAS_FORMAL_JOBS`），默认 2（负责人 2026-10-31）；
  - 每个工作进程有自己的后端克隆，每个目标有自己的 Cargo 目录，目标结束时删除；
  - 收据与失败按登记次序合并，与 W 无关；收据记录 `jobs`；
  - 超出已占槽位的工作进程只在锁借出槽时运行，锁收回时立即归还。
- **B4，资格回归与目标重叠**：资格回归连同其后的登记规格是池中的一个单元。资格回归失败时，门的失败方式与以前相同。
- **B2、B3，检查分线**：
  - fmt 与两次 clippy 之后，证明门与 cargo 各步并发，debug、release 两条测试线并行；
  - release 线只在与门并行时用 `--jobs 4`；
  - 门与 docs check 直接运行已构建的 `target/debug/xtask`；
  - 任一步失败即取消其余各步、杀掉其进程树；被取消的门不写收据，删除它的后端克隆；
  - `summary.json` 升为 schema 2，每步记录起止、偏移、线、结果与信号；
  - `--sequential` 保留原来的顺序。
- **信号停止**（负责人 2026-11-01 批准 signal-hook 0.4.6，只用安全 API，`unsafe_code = "forbid"` 不变）：
  - `formal run` 与 `check` 收到 TERM 或 INT 时，杀掉全部工具进程树，不再启动新工作；
  - 写出标为中断的收据或摘要，以 128+n 退出；
  - HUP 保持继承的处置。
  - 审查中修正了两处：
    - 停止路径上的输出在 stderr 管道关闭时会 panic；
    - macOS 上发给刚启动进程的 STOP 可能丢失（改为重发 STOP、先杀根、等进程结束）。
- **栈顶四项**（负责人 2026-11-01）：
  - release 线只在有门时封顶；
  - 删除被取消的门的后端克隆；
  - 只跑指定目标的运行占 1 个槽、空闲时借第二个，完整检查占 2 个（`heavy.sh --front --need 2`）；
  - 安装器的 Lake 调用也关闭构件缓存（`LAKE_ARTIFACT_CACHE=false`）。
- **为何不削弱门**：各项只改变工作的并发与次序，每个单元的提取、构建、判定与审计照旧。收据的判定字段与次序与 W 无关，单元测试与顶端检查的比较检验这一点。

## 基线

本批开始时 `main` 为 `095ceee`，之后经 PR #65、#66 与 F01–F03 会话的两列合并列车 PR #67（`c80f526`）、PR #68（`9e4f430`）前进。按规划，后合并的一方变基；本批变基到 `9e4f430`，基线换成 PR #68 的完整检查：
- 检查摘要 `20261101T170436Z`，SHA-256 `a3529aad…`，head `954a343`，dirty false；
- 门运行 `20261101T171209Z`，收据 SHA-256 `72c0c130…`；
- 收据的 438 个输入与 `9e4f430` 被跟踪的文件逐个相同；
- 以 APFS 克隆存在 `artifacts/casxi-cas/scratch/check-speed/batch3/baseT2/`。

## 验证

- **变基后**（`58d028e`）：fmt、docs check、两次 clippy、xtask 测试（211 项通过、2 项忽略）、`formal check` 都通过；`formal qualify` 为 QUALIFIED，与基线的资格回归比较 `NO PROBLEMS`。
- **顶端完整检查**：`heavy.sh --front --need 2 cargo xtask check --slow`，2026-11-02T03:53:56Z 至 07:22:00Z，墙钟 12,484 s，十步通过。

  | 步骤 | 线 | 秒 |
  | --- | --- | --- |
  | test-debug | debug | 624.9 |
  | test-debug-stack | debug | 73.6 |
  | test-doc | debug | 22.4 |
  | build-benches | debug | 50.1 |
  | test-release | release | 1,091.2 |
  | formal | formal | 12,481.4 |

  - cargo 各步都藏在门的时间之内。
  - 门为 `REQUIRED_TARGETS_VERIFIED`，`jobs` 2：14 个目标，351/351 个变异 REJECTED，111 个资格用例 QUALIFIED；新目标 multivariate-division 的 34 个变异与 4 个新规格都在收据中；`formal receipt` 为 CURRENT。
  - 检查摘要 `check-lanes/artifacts/validation/20261102T035356Z/summary.json`，SHA-256 `39e17c95…`；门运行 `…/artifacts/formal/runs/20261102T035358Z`，收据 SHA-256 `76825293…`。
- **B2、B3 的故障注入、中断与内存**（`artifacts/casxi-cas/scratch/check-speed/batch3/b23/results.md` 与 `fault-logs/`）：这些运行在早期独立的 B2、B3 分支上，即 `095ceee` 之上两个提交的 `d742528`（r5–r7 在行为相同的 `e8fe47a` 与 `0900820` 上），不含 A7、A8、B4、信号停止与栈顶四项；故障注入 f1 在 `d742528` 上加一个只在 debug 中失败的测试。最终代码中没有门的检查不再给 release 线封顶。
  - 故障注入 f1（带门）：`test-debug` 在 +267.10 s 失败，`test-release` 与门在 0.06 s 与 0.12 s 后被取消（信号 9），没有写出 `receipt.json`，检查结果为 fail，644 个进程无一存活；峰值占用 3.56 GiB。
  - 终端 Ctrl-C c1（带门）：10 个进程在 0.29 s 内全部结束，退出状态 130。
  - 内存（整棵进程树的物理占用，`--skip-formal --slow`）：分线、K=4 峰值 3.00 / 2.98 GiB（debug 与 release 构建重叠时）；不封顶 3.79 GiB；依次运行 3.08 GiB。冷启动的 cargo 部分：依次 535 s，分线 461 s。
  - B1 审查留下的测试缺口（第二批记录的后续问题）部分补上：不能启动的命令（R9）由 `a_command_that_cannot_start_fails_its_step_and_cancels_the_others`，被信号结束的步骤记为状态 −1 由 `a_command_that_a_signal_ends_fails_its_step`，标准错误写入步骤日志由 `a_step_log_holds_both_output_streams_in_the_order_written`，结果的映射由 `Ending::of` 的断言覆盖；`test-debug` 的完整参数列表（R10、R10b、R10c）与 `slow` 经 `run` 的传递仍没有测试，列在后续问题中。
- **耗时**：基线检查墙钟 26,763 s，其中门 26,311 s。两次负载不同（本次检查期间 swap 一度到 42 GiB），不能直接相除。
- **与基线的比较**（`compare_gate.py`，归一化运行路径与 `~/Documents/Repository` 别名）：
  - 相同的项：变异结论与 `failed_theorems` 351/351，生成文件摘要 370/370，审计公理 4,355/4,355，资格回归 111/111，命令状态与归一化参数 654/654；测试数除新增的 65 项 xtask 测试外不变，无失败。
  - 计划内的差异：收据新增 `jobs`；检查摘要的 schema 2 字段；三步命令的变化，即 release 测试的 `--jobs 4`，以及 docs 与 formal 改为运行已构建的 xtask。比较脚本没有表达后者的选项，这三处为人工核对。输出在 `batch3/fullcheck/compare-final.out`。

## 与规划的差异

- **完整检查的次数**：规划为 3a、3b 各跑两次（组成列车时三次）；按负责人 2026-11-01 的决定计为四次（W=1、W=2、分线、`--sequential`），随即改为两次，2026-11-02 再改为一次（默认 W=2），因为本条线的验证已成为全机最大的负载：2026-11-01 一天 225 个重任务，18.6 个槽·小时。所以没有 `--sequential` 对照，也没有同树的 W=1 与 W=2 比较；它们的语义由单元测试覆盖。
- **B4 的 A/B**：按负责人 2026-11-01 的决定撤掉，只跑完了故障注入一段与最终 A8 一段，B4 的效果由顶端检查体现。
- **内存采样**：B4 的审查建议在 E6 采样器下跑顶端检查，按 2026-11-02 的决定没有做；各线的内存见上文 [验证](#验证) 中 B2、B3 一条。
- **跨树比较**：生成定义的跨树比较没有做；变基后基线与本批的起点 `9e4f430` 同树，规划只在两者不同树时才要求它。
- **栈中的过程**：A8 第一轮审查要求修改（借用的槽空占、默认 W 未改、Cargo 目录跨运行、安全接线无测试），修改后第二轮 ACCEPT。`058e4e0`（变基后 `d0bb6ae`）单独不能编译测试，由下一个提交补上导入，历史保留。

## 后续问题

- **信号测试会漏掉子进程**：清理时发现 7 个父进程为 1 的孤儿 `sleep`（每个睡约 38 小时），来自信号修复阶段的测试运行，已结束。需要找出是哪个测试或哪次变异运行留下的。
- **审查留下的次要意见**：A7 7 条，A8 5 条，默认 W=2 8 条，B4 6 条，B2/B3 10 条，信号停止 4 条，变基 3 条；原文在 `batch3/` 各审查目录与工作流日志中。
- **B1 的测试缺口中仍开放的两项**：`test-debug` 的完整参数列表没有断言（只检查不含 `--` 与前三个参数），`slow` 经 `run` / `run_with` 的传递没有测试。
- **第一批 A3 的手工故障注入**（负责人 2026-11-01 决定按规划补做）：本批合并后在一个小目标上做，之后第一批记录改为 COMPLETE。
- **heavy.sh 2.0.1**：任务的子进程仍持有租约锁时继续占槽；脚本与配置收进本仓库 `tools/heavy/`；短任务槽对所有 `--short` 开放（修订 2026-10-27 决定 10）。
- **比较脚本仍只在 scratch 中**，没有收进 Git。
- **与 F01–F03 会话的协调**：本批合并后已把合并提交、改动的文件、收据与摘要的变化及新用法告知该会话；其第 6 线（契约迁移）将变基到 `7ba5791`，试合并没有冲突。
- **项目组规则**：`AGENTS.md`（项目组目录，不在 Git 中）已改为完整检查用 `--front --need 2`、只跑指定目标时占 1 个槽、停止运行改用 TERM。

## 工作树

casxi-cas 的 `worktrees/casxi-cas/` 下：
- `formal-batch3`：旧的 A8 分支，A/B 用过；
- `formal-batch3-dev`：A8 的审查修改、B4 与信号停止；
- `check-lanes`：B2、B3 与变基后的顶端，顶端检查在其中运行；
- `batch3-base`：游离在 `095ceee`，只读对照。

本仓库的 `worktrees/casxi-build/check-speed-batch3`。

这些在本记录合并后列清单请用户确认，再按磁盘清理规则先归档、后删除。第二批保留的 `formal-batch2` 已不再是 F01–F03 的基线，一并列入。第三批的可重建数据已于 2026-11-02 清理，约 383 GiB，归档在 `archives/disk-cleanup/` 下以 `-batch3` 结尾的目录。

## 状态

- 第三批：COMPLETE / QUALIFIED。
- 下一步：C5（第四、五批，cas/0.5/V00/T06）。负责人 2026-11-02 决定，剩下的既定任务一口气做完，不再对每项改动跑完整检查与 A/B，最后只跑一轮测试。M3 与按行号归一化保持关闭，只在影子中测量。不做门专用的 Lake 模块缓存。
- 未同步 Linear。
