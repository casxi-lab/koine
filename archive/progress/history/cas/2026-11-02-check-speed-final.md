# 2026-11-02 CAS 完整检查加速第二轮收尾：结论复用（C5-1a 至 C5-4）、后续修正、`heavy.sh` 2.0.1 与第一批的故障注入

本记录是完整检查加速第二轮（[规划记录](2026-10-27-check-speed-round2-plan.md)）的最后一份执行记录。负责人 2026-11-02 决定，第三批合并后剩下的既定任务在一条栈上做完，最后只跑一轮测试：栈顶的一次完整检查，加上第一批 A3 的两次手工故障注入。栈上是第三批的后续修正与 C5 的五步（C5-1a 至 C5-4，四个分支），即规划的第四批（C5-1a、C5-1b、C5-2）与第五批（C5-3、C5-4），合为一个 PR 与本记录。读取路径随本栈合并，复用仍然关闭：复用库中没有手工放置的 `reuse-enabled` 标记时，`--reuse` 拒绝运行；标记在负责人接受影子期（V3）的证据之后才建立，两种运行的对照（V4）在其后。

C5 是 cas/0.5/V00/T06（2026-10-27 决定 9（检查加速）），本栈合并后仍为 IN PROGRESS。后续修正改动 cas/0.5/V00/T03 建立的 required 门与 cas/0.5/F11/T01 的检查编排，作为执行记录登记，两项任务的状态不变。代码、测试与文档在 casxi-cas，用英文、不含计划编号。

- 日期/时区：2026-11-02（America/Los_Angeles）；实现与审查跨两个会话，第一个会话因额度中断（交接 `artifacts/casxi-cas/handoff/2026-11-02-check-speed-4/HANDOFF.md`）；故障注入与完整检查自 2026-11-03T03:13Z（UTC）起。
- Task / Milestone：cas/0.5/V00/T06；后续修正登记在 cas/0.5/V00/T03 与 cas/0.5/F11/T01 之下，不新建任务。
- 工作状态：COMPLETE（本栈的范围）。已经 casxi-cas [PR #72](https://github.com/erthoaers/casxi-cas/pull/72) 合并（2026-11-03T06:02:13Z，合并提交 `29226d1`，父提交 `773f877` 与 `746f8bf`，树与检查过的 `746f8bf` 相同，为 `22e4a67`；合并时 `main` 仍为 `773f877`）。cas/0.5/V00/T06 仍为 IN PROGRESS，结果由 NOT RUN 改为 QUALIFIED：复用关闭；V3 自这次检查发布的 17 个条目开始；V4 未开始；读取路径中有一项另一会话审查指出、尚未修复的必改缺陷（M2-FAILURE-ERASED，见 [与规划的差异与待负责人决定](#与规划的差异与待负责人决定)）。
- 验证结果：QUALIFIED。栈顶 `746f8bf` 的完整检查十二步通过，门为 `REQUIRED_TARGETS_VERIFIED`，与基线的判定字段逐项相同（见 [完整检查](#完整检查)）。各步的单元测试、Clippy、fmt 与 docs check 通过；A3 的两次故障注入符合规划的通过标准。按负责人 2026-11-02 停止验证重任务的决定，本次没有运行：各步的目标运行与 A/B、审查者的变异测试、内存采样，以及规划 V2 中 `formal plan` 在 scratch 分支上的七项检查与 V5 的手工故障注入（暂以单元测试与替身代替；该决定没有点名后两项，T06 结案之前是否补做见 [待负责人决定](#与规划的差异与待负责人决定) 第 8 项）。QUALIFIED 另限定于：读取路径的必改缺陷 M2-FAILURE-ERASED 随合并进入 `main`，没有修复；它只在带 `--reuse` 且有标记的运行中可达，这次检查没有走到。
- 依据：规划记录的 [C5 一节](2026-10-27-check-speed-round2-plan.md#c5证明门的结论复用与按键重跑cas05v00t06)、[批次与分支叠放](2026-10-27-check-speed-round2-plan.md#批次与分支叠放) 与 [完整检查的策略](2026-10-27-check-speed-round2-plan.md#完整检查的策略)；[ADR-0014](../../../../docs/decisions/0014-cas-proof-gate-result-reuse.md)；设计 `artifacts/casxi-cas/scratch/check-speed/plan2/d-cache-final.md`；负责人决定的英文清单 `artifacts/casxi-cas/handoff/2026-10-27-check-speed-2/decisions.md`。

## 范围

| 仓库 | 分支 | 提交 | 合并 |
| --- | --- | --- | --- |
| casxi-cas | 工作树 `worktrees/casxi-cas/check-speed-final`，一条线性栈，自 `main@7ba5791`：<br>`fix/check-speed-followups`（后续修正，`a8d613a`）→ `feat/formal-result-keys`（C5-1a 到 `2ce657d`；`755dffe` 合并 `main@773f877`；C5-1b 到 `6f0c5e6`）→ `feat/formal-result-store`（C5-2，`565b32c`）→ `feat/formal-reuse-qualification`（C5-3，`6bff9cc`）→ `feat/formal-reuse-targets`（C5-4，顶端 `746f8bf`，树 `22e4a67`）；各分支已推送 | 49 个，另有一个合并提交；相对 `773f877` 改 36 个文件（`xtask/src` 下 31 个，其中新增 19 个），增 15,099 行、删 607 行 | [PR #72](https://github.com/erthoaers/casxi-cas/pull/72)，`29226d1` |
| 本仓库 | 工作树 `worktrees/casxi-build/check-speed-final`：`docs/cas-check-speed-final`（PR #153，`0185b40`：收录 `tools/heavy/`，增加 cas/0.5/V00/T06 的状态行）；`docs/cas-check-speed-final-record`（自 `main@0185b40`，快进到 `main@28a9f5b`） | 本记录；[第一批记录](2026-10-27-formal-declaration-ranges-and-tool-failures.md) 的状态与补做的故障注入，并删去其中遗留的草稿说明；[0.5 阶段状态](../../archive/cas-0.5.md) 的 cas/0.5/V00 里程碑一行、cas/0.5/V00/T06 一行、记录列表、“下一步”中随本仓库 PR #154 加入的合并条件一段与第 8 项；[工作区](../../../../progress/WORKSPACE.md) 第二轮一行 | 经本仓库 PR 合并 |

## 负责人决定

本栈实现的负责人决定（编号与原文见规划记录的 [负责人决定](2026-10-27-check-speed-round2-plan.md#负责人决定) 与英文清单）：

- **2026-10-26 决定 6、7 与 2026-10-27 决定 8、9（检查加速）**：采纳跨运行复用，C5 最后做，是 cas/0.5/V00/T06；带复用的完整检查可作合并证据，但门要求一次新近的不复用运行作锚点，实现为 `anchors.jsonl` 中位于 HEAD 祖先上、不超过 7 天与 10 次合并的通过运行。默认采纳的参数（复用库的路径、0700 权限与 10 GiB 上限，条目 7 天，抽查 1 个、复用超过 6 个时 2 个目标各 2 个变异，M3 关闭）都按规划实现。
- **2026-10-26 决定 3（检查加速）**：只从栈顶开一个 PR，只在已评审的栈顶跑完整检查。
- **负责人 2026-11-01（第三批的后续与 C5 的选项）**：M3 与按行号归一化保持关闭，C5-2 只在影子中测量（`guard_shadow` 与 `line_shadow`）。
- **负责人 2026-11-01（未决的几点）**：第一批的手工故障注入按规划补做，之后第一批记录改为 COMPLETE（见 [A3 的故障注入](#a3-的故障注入)）；`heavy.sh` 的短任务槽对所有 `--short` 任务开放（修订 2026-10-27 决定 10）；作业留下的进程仍持有租约锁时继续占槽，随 2.0.1 审查与部署；`heavy.sh`、`heavy.conf` 与 README 收进本仓库 `tools/heavy/`；不做门专用的 Lake 模块缓存，直接做复用。
- **负责人 2026-11-02（停止验证开销）**：剩下的既定任务在一条栈上做完，不对每项改动跑完整检查与 A/B，最后只跑一轮测试；审查只读 diff，只在判定是否正确取决于测试时经 `heavy.sh --short` 跑少量单元测试；不做审查者的变异测试、内存采样与信号实验。
- **负责人 2026-11-02 在本会话中另加的约束**（英文清单的最后一条）：读取路径现在合并，复用保持关闭，见 [复用的开关](#复用的开关)。

## 各步与审查

每步由作者代理实现，交一名独立审查者读 diff；有必改项时修改后复核一次。每步最终的 head 上都跑了 `cargo fmt --check`、`cargo clippy -p xtask --all-targets -- -D warnings`、`cargo test -p xtask` 与 `cargo xtask docs check`（重任务经 `heavy.sh --short`）；xtask 测试依次为 213、221、255、293、333 与 362 项通过，各 2 项忽略。各轮的报告与审查结论在 `artifacts/casxi-cas/scratch/check-speed/final/result.json` 与 `c5-result.json`，日志在同目录各步的子目录中，不入库。

- **后续修正**（`cc78ddf`–`a8d613a`，18 个）：
  - 第三批记录中的孤儿 `sleep` 来自信号修复阶段一个未提交的测试草稿；新增测试守卫 `TestSleep`，测试结束或 panic 时杀掉它启动的 `sleep` 与 shell（`cc78ddf`）。
  - 补上 B1 的测试缺口：`test-debug` 与带门时 `test-release` 的完整参数列表，以及经 `run_under` 跑整个 check 的测试（`51f13e2`、`500852a`）。
  - 处理前三批审查的一批次要意见（测试与文档；规格构建失败的消息也列出警告；停止的 check 同时杀各条线）。需要负责人决定、改变语义或需要真实工具的项跳过，清单在 `result.json` 的 `cas.followups.a.report`。
  - 审查 ACCEPT，3 项次要：`slow` 经 `run`、`run_with` 的传递仍无测试；交还借用槽位的测试依赖线程次序；两处文档折行。
- **C5-1a，收据中的事实**（`148005b`–`2ce657d`，4 个）：输入增加 `xtask/Cargo.toml`、`.cargo/` 与 `build.rs`；门收据升为 schema 2，记录 `git` 与宿主（`rustc -vV`、`cargo -V`、`sw_vers`、`uname -m` 与 Cargo 配置的摘要），`formal receipt` 比较宿主；每个目标记录 `staged_generated_sha256` 与 `lean_modules`，每个变异记录其提取。审查 ACCEPT，3 项次要：规格与资格回归的 `lean_modules` 没有单元测试；作者列出的三处偏离；变异包与 checkout 根之间的 `.cargo/` 检查留给 C5-1b。
- **合并 `main`**（`755dffe`）：本栈开发期间 `main` 经 PR #70、#71 前进到 `773f877`。栈合并 `main` 而不是变基，已推送、已审查的提交不变；`xtask/src/check.rs` 有冲突，手工解决。
- **C5-1b，键**（`b78b6fa`–`6f0c5e6`，3 个）：规范 JSON；全局分量 G 与资格回归、规格、目标的键 Q、S、T，去掉 `lean` 与变异提取的 pre-key，`src_tree` 记在键旁；runner 分类表 21 个文件；变异包与 checkout 根之间不许有别的 `.cargo/`；运行结束时写出 `keys/*.json` 与收据的 `cache`，键只写不读，失败只记入 `cache.problems`；守卫测试 7 个。审查 ACCEPT，2 项次要。
- **C5-2，复用库、发布与影子**（`3c5345f`–`1355e9e`，修改 `a9c1b76`–`565b32c`，共 8 个）：
  - 设了 `CASXI_CAS_FORMAL_CACHE` 的运行为 `fresh`：完整哈希工具安装，资格回归的 Charon 用运行内的目录；收据写出之后把通过的单元以原子改名发布；与同键条目比对，记录 `shadow`、`m1_shadow`、`guard_shadow` 与 `line_shadow`；不一致时两侧作废并暂停（`SUSPENDED`）；登记锚点；`formal cache list|verify|gc|resume` 与只读的 `formal plan`。
  - 第一轮审查 CHANGES，3 项必改：M1 的差异只计数、不算不一致；按行号归一化没有测量；运行结束时的回收会当场删掉不一致双方的条目。修改后复核 ACCEPT，2 项次要：提示文字仍写“同键”；`resume` 之后须先 `gc`，`publishable` 会多算被占住的键。
- **C5-3，资格回归与规格的复用**（`a486bd2`–`6bff9cc`，6 个）：`formal run` 与 `check` 的 `--reuse`、`--fresh`；运行方式与 [复用的开关](#复用的开关)；复用时把证据逐个核对摘要地复制到 `reused/`，由当前 runner 重新判定；新状态 `REQUIRED_TARGETS_PASSED_WITH_REUSE` 与 `TARGET_PASSED_WITH_REUSE`；`formal receipt` 复核复用的单元，另有 `--require-fresh`；`summary.json` 记录门的运行方式、状态与收据摘要。审查 ACCEPT，3 项次要；审查者另在基线的门运行 `20261102T192554Z` 的真实日志上探查，资格回归与规格的重新判定都没有误报。
- **C5-4，目标的复用**（`155f042`–`0f0d67e`，修改 `5504d5f`–`746f8bf`，共 10 个）：按 pre-key 查找，以 M1（`src/` 相同，沿用提取）或 M2（重新准备变异，生成定义逐字节相同）命中，目标连同全部变异整体复用或整体计算；重新判定构建、审计、前提项、种子清单、由复制的 `declaration-ranges.log` 重新解析的范围表、登记一致性与每个变异；`--target --reuse` 取用前提的另一侧；按种子抽查；调度提示；`formal plan --deep`；文档与 `AGENTS.md`、`CONTRIBUTING.md`、`README.md`。第一轮审查 CHANGES，2 项必改：抽查的工具失败从不暂停复用库；取用的另一侧不影响状态，`formal receipt` 也不复核它。修改后，被杀、超时、被停止或中断的抽查，以及提取时工具不能启动、文件读写失败或 `translation.json` 解析失败的抽查，不说明问题（范围待负责人决定，见 [待负责人决定](#与规划的差异与待负责人决定) 第 3 项）；其余都与条目比较，不同即不一致；取用的另一侧记入收据并复核，状态为带复用。复核 ACCEPT，3 项次要。

## 复用的开关

- **实现**（`a486bd2`）：未设复用库为 `off`，与以前相同；设了而不带旗标为 `fresh`，只比对与发布。`--reuse` 要求复用库根有 `reuse-enabled` 文件，否则报错、什么都不运行，连运行目录都不建；有标记时，复用库格式不符、暂停或没有锚点则改为 `fresh`，原因记入 `cache.reuse_refused`。xtask 中没有代码创建这个文件，发布、回收与 `resume` 之后它都不存在，有测试核对；casxi-cas 文档写明由维护者在影子期的证据被接受之后手工创建。标记不在仓库中，不进入任何键。
- **ADR-0014 的次序仍成立**：决策 13 要求读取之前先经过只比对、不复用的影子期；读取上线后到 V4 齐全为止，每次合并先带复用、再不复用，以不复用的为证据（决策 5）。这里的读取指运行从复用库取用结果。标记建立之前没有运行能取用，所以影子期仍在读取之前；V4 从标记建立之后的合并开始，标记建立后在同一 head 上第一次带复用的运行就是规划中的冒烟测试。读取代码与写入代码都在 runner 集合（`xtask/src/formal/cache/**`）中，随本栈一起合并，影子期累计时的 runner 就是以后读取时的 runner；规划 V3 一条与剩余风险 17 所说“读取代码合并时计数清零，读取上线时这一 runner 下没有影子比对”在这里不发生，前提是标记建立之前 runner 不再改动。这一前提已不成立：读取路径已知缺陷（M2-FAILURE-ERASED，见 [与规划的差异与待负责人决定](#与规划的差异与待负责人决定)）的修复改动 `xtask/src/formal/run.rs`，它在 `xtask/src/formal/cache/key.rs` 的 `RUNNER_FILES` 中属门，在每个单元的全局键中。修复合并之前设了复用库的完整检查仍可与这 17 个条目比较；修复合并之后，它们与新的运行不再同键，按 V3 的规则计数暂停，比较只能从修复后的 runner 下发布的条目开始。
- **与规划的不同**：规划的第五批在影子期满足阈值之后才合并，这里与第四批一起合并（负责人 2026-11-02 的决定与本会话的约束）。标记建立之前，2026-10-27 决定 8（检查加速）允许的带复用合并证据不可用，合并仍以不复用的完整检查为证据。

## `heavy.sh` 2.0.1

- **内容**：修 2.0.0 确认审查留下的 6 项次要问题；作业退出后，它留下的进程仍持有租约锁时继续占槽（负责人 2026-11-01）；短任务槽对所有 `--short` 开放（代码已如此，只改文档）；升级期间 2.0.0 租约中的嵌套调用不会自锁。
- **审查**：第一轮 CHANGES，必改项是测试套件没有与外层租约隔离，在锁内运行会写入外层的租约；修改后复核 CHANGES，只剩测试注释与 `DEPLOY.md` 第 0.3 步的措辞；改后再复核 ACCEPT。完整测试套件经 `heavy.sh --short` 在锁内运行，232 项通过、0 项失败。
- **部署**：2026-11-03T03:11Z 按 `DEPLOY.md` 整体替换 `artifacts/casxi-cas/locks/heavy.sh`（SHA-256 `3bf86af7…`），`heavy.conf`（`139f9f72…`）不变，2.0.0 的回退副本为 `locks/heavy-2.0.0.sh`（`bec6986d…`）。替换时三个槽都由别的会话的 2.0.0 租约占着，替换后照常运行；冒烟任务 `--short /usr/bin/true` 取得 `s1`，日志版本为 2.0.1。证据在 `artifacts/casxi-cas/scratch/check-speed/final/heavy/deploy-20261103T031119Z/`。
- **入库**：本仓库 PR #153（`0185b40`）把 `heavy.sh`、`heavy.conf`、`README.md` 与 `DEPLOY.md` 收进 [`tools/heavy/`](../../../../tools/heavy/README.md)，与安装的文件逐字节相同；项目组 `AGENTS.md`（不在 Git 中）同时改为短任务槽对所有 `--short` 开放、遗留进程继续占槽。

## A3 的故障注入

按负责人 2026-11-01 的决定补做第一批 A3 的两次手工故障注入。在 `746f8bf` 的 scratch 克隆上，目标 `collection-costs`（3 个变异），各经 `heavy.sh cargo xtask formal run --target` 占 1 个槽依次运行（脚本 `inject.sh`）：

| 运行 | 做法 | 结果 |
| --- | --- | --- |
| `20261103T031409Z` | 干净运行，设一个临时复用库（`fresh`） | `TARGET_VERIFIED`，资格回归 QUALIFIED，3 个变异 REJECTED；算出键，发布 3 个条目（资格回归、规格与目标） |
| `20261103T033716Z` | 变异 `cost-structure-without-overhead` 构建中途 `kill -9` 它的 `lake`（04:01:40Z） | 该变异 INCONCLUSIVE，构建记录状态 −1、信号 9，失败为 `TOOL: collection-costs/cost-structure-without-overhead: inconclusive, lake-build was ended by signal 9`；另两个变异 REJECTED；状态 `TOOL_FAILURE`，收据写出，命令以 1 退出 |
| `20261103T040719Z` | 只在克隆中把 Lake 构建的时限 `BUILD_LIMIT` 由 7,200 s 改为 5 s | 资格回归、规格与目标的 5 次 Lake 构建都 `timed_out`，`timeout_seconds` 为 5；规格与目标的失败为 `… lake-build ran longer than its limit of 5 s and was stopped`，资格回归记为 `the tool qualification regression failed`；状态 `TOOL_FAILURE`，收据写出（`git.dirty` 为 true） |

- 两项都符合规划 A3 的通过标准：被杀得到写出的 `TOOL_FAILURE` 收据，强制超时得到带 `timed_out` 的 `TOOL_FAILURE` 收据。runner 没有时限覆盖的选项，超时以改常量的克隆代替；注入跑的是栈顶的 runner，A3 的判定在其中经过了第二、三批与本栈的改动。
- 干净运行与被杀的运行在同一棵干净的树上算出的全局键与 Q、S、T 键相同；改了时限的运行 runner 不同，全局键随之不同。这是键在真实运行上的第一份证据。
- 证据：`artifacts/casxi-cas/scratch/check-speed/final/inject/`（`inject.sh`、`inject.out` 与三份运行日志）；`evidence/` 下复制了三次运行的收据、键与日志，共 3,883 个文件，清单 `evidence/manifest.json`（SHA-256 `919fb5d1d3f132c73ac5503c8defaa0082ff014278af968c1299b5972b52c2be`）；三份收据的 SHA-256 依次为 `43ce96f1…`、`716dd464…` 与 `6e09de54…`。
- 第一批记录随之改为 COMPLETE，见其 [A3 的故障注入（2026-11-02 补做）](2026-10-27-formal-declaration-ranges-and-tool-failures.md#a3-的故障注入2026-11-02-补做)。

## 完整检查

- **运行**：栈顶 `746f8bf` 的干净工作树上，`heavy.sh --front --need 2 cargo xtask check --slow`，设 `CASXI_CAS_FORMAL_CACHE=/Volumes/Repository/projects/calculator/artifacts/casxi-cas/formal-cache`（运行方式 `fresh`：比对并发布；开始时复用库为空），2026-11-03T04:14:10Z 取得槽 2、3；总日志 `artifacts/casxi-cas/scratch/check-speed/final/full-check-746f8bf.log`。
- **基线**：本栈合并了 `main@773f877`，基线是 PR #71 在 `860cff5` 上的完整检查（树 `575c8bc`，与 `773f877` 相同）：检查摘要 `20261102T192115Z`（SHA-256 `2c30d9a5…`），门运行 `20261102T192554Z`（收据 SHA-256 `f04db0cd…`）；十二步通过，墙钟 8,392 s，其中门 8,112.6 s（以 `--sequential` 运行，`jobs` 1）；`REQUIRED_TARGETS_VERIFIED`，15 个目标的 388 个变异全部 REJECTED，资格回归 111 例 QUALIFIED。以 SHA-256 核对的克隆在 `artifacts/casxi-cas/scratch/check-speed/final/base-860cff5/`。
- **结果**：2026-11-03T05:57:15Z 结束，退出 0，墙钟 6,185 s；检查摘要 `result` 为 pass，`sequential` false，head `746f8bf`，工作区干净。
  - 十二步都通过（秒）：lint 线 format 1.7、clippy 16.5、clippy-all-features 13.0；其后三条线在 04:14:42Z 同时开始，debug 线 test-debug 510.7、test-debug-stack 88.7、test-debug-iterator-stack 76.8、test-debug-program-loop-stack 9.1、test-doc 3.6、build-benches 5.0、docs 8.6（04:26:24Z 结束），release 线 test-release 846.8（04:28:49Z 结束），formal 线 6,153.0；各步合计 7,733.3 s。
  - 测试：debug 2,155 项、release 2,192 项通过（基线 2,004 与 2,041，增加的都是 xtask 测试：211 → 362 与 213 → 364）；三个栈测试各 1 项通过；doc 11 项。
  - 检查摘要 `worktrees/casxi-cas/check-speed-final/artifacts/validation/20261103T041410Z/summary.json`（schema 2），SHA-256 `c91867bcb35b74cc149c1082b1d783a7841b3013351c5355a8d0fa1637a4b77d`；门运行 `…/artifacts/formal/runs/20261103T041442Z/`（04:14:42Z 至 05:57:13Z，6,151 s），收据 SHA-256 `b427ed52a4681e6bce9905ac1716f9b44c088875ee8e295f9ad15f3c609047b4`。
  - 门：`REQUIRED_TARGETS_VERIFIED`，完整、无失败，运行方式 `fresh`，`jobs` 2；15 个目标的 388/388 个变异 REJECTED；资格回归 111 例 QUALIFIED。`formal receipt <收据> --require-fresh`：`receipt: CURRENT (fresh)`。
  - 复用库：`formal cache: 17 published, 0 held already, 0 withheld`（资格回归、规格与 15 个目标）；`cache.problems` 与 `store_problems` 为空；`shadow`、`m1_shadow`、`guard_shadow` 与 `line_shadow` 都没有可比较的项；本次运行是 `anchors.jsonl` 的第一个锚点。
- **与基线的比较**：按规划 [完整检查的策略](2026-10-27-check-speed-round2-plan.md#完整检查的策略) 的比较口径，用 `compare/compare_gate.py`，带 `--expected-inputs`、`--jobs-may-differ`、`--allow-schema formal-gate` 与列出下述新字段的 `--allow-new-fields`；预期输入清单 `expected-inputs-746f8bf.txt` 与输出 `compare-746f8bf.out` 都在 `artifacts/casxi-cas/scratch/check-speed/final/`。
  - 判定字段逐项相同：变异结论与 `failed_theorems` 388/388；提取的完成与诊断 126/126，外部项 252/252；`generated_sha256` 373/373；审计公理 4,659/4,659；无约束声明 15/15；前提记录 40/40；资格回归的差异与 `matches_expectation` 111/111，状态 QUALIFIED；ill-typed 计数 31/31；工具 6/6；`model_check.rustc` 1/1；命令状态与归一化参数 696/696；其余 5,233 个字段，0 处不同。
  - 预期的差异：收据 schema 1 → 2，`jobs` 1 → 2；新字段 `git`、`tools.host`、`staged_generated_sha256`、`lean_modules`、变异的 `extraction`、`cache`、`mode`、`fresh_conditions`、`tools.installation_check`、各单元的 `provenance`、资格用例的 `loop_sources` 与 `lean.declarations`，检查摘要的 `formal_mode`、`formal_status`、`formal_receipt` 与 `formal_receipt_sha256`；`inputs` 由 533 个文件变为 554 个，改动的 33 个恰为预期清单中的 `xtask/Cargo.toml`、`.cargo/config.toml` 与本栈改动的 `xtask/src` 文件。
  - 脚本仍以 1 退出，报告的三类都已解释：（a）`cargo_target` 499 处：变异的提取记录没有它（388 个；C5-1a 的提取记录较小，不含这一项，脚本要求每个提取记录都有，基线没有变异的提取记录），资格回归各用例的 `cargo_target` 由共用的 `artifacts/formal/cargo-target/qualification-<k>` 改为运行内的目录（111 个；`fresh` 运行用自己的 Cargo 目录）；（b）检查摘要的 `sequential` true → false 与 `test-release` 增加的 `--jobs 4`：基线以 `--sequential` 运行，本次各条线并行，证明门在旁边运行时 release 线限为 4 个作业（负责人 2026-11-01）；（c）各步的 `started`、`finished` 与 `offset`，每次运行都不同。
  - 耗时：基线以 `--sequential` 在一个工作进程上、在已有构建的工作树中运行（各步合计 8,391.5 s，与墙钟 8,392 s 相同，门 8,113 s）；本次 2 个工作进程、分线并行、从冷构建开始。两次条件不同，总耗时不能衡量本栈的改动。

## 影子期

- 本次检查开始时复用库为空，自己没有可比的条目；它发布了 17 个条目，影子期自这些条目开始；读取路径已知缺陷的修复会改动 runner，之后的比较从修复后发布的条目开始（见 [复用的开关](#复用的开关)）。按规划 V3，只在同一 runner 摘要、设了 `CASXI_CAS_FORMAL_CACHE` 的完整检查之间累计；改动 `xtask/src/formal/cache/**` 清零，其他 runner 改动暂停计数。阈值：至少 10 次完整检查与 2 周，至少 1,000 个比较过的变异结论与 50 个基础轮，至少 3 类合并（源码加证明、只改规格、只改登记），0 处不一致、0 次同键冲突。
- 合并后已通知 F01–F03 会话。合并后项目组 `AGENTS.md` 的“重任务”一节已加一句：任何会话在 casxi-cas 上的完整检查都设 `CASXI_CAS_FORMAL_CACHE`，不加 `--reuse`，也不创建 `reuse-enabled` 标记（规划 [与 F01–F03 会话的协调](2026-10-27-check-speed-round2-plan.md#与-f01f03-会话的协调)）。每次检查的影子数字写入那次合并的执行记录，cas/0.5/V00/T06 一行汇总。
- 阈值满足后由负责人决定是否接受；接受后才建立标记，之后按 V4 在合并上先带复用、再不复用。

## 与规划的差异与待负责人决定

- **合为一条栈**：第四、五批合为一个 PR 与一份记录，读取路径在影子期之前合并，由标记关住（见 [复用的开关](#复用的开关)）。cas/0.5/V00/T06 的状态行没有在 C5-1a 开始时增加，而是随本仓库 PR #153 增加。
- **合并 `main` 而不是变基**：`755dffe` 中 `xtask/src/check.rs` 的冲突解决没有单独送审，由栈顶完整检查检验。
- **验证**：见文首的验证结果。读取路径（复制证据、重新判定、抽查、取用另一侧）只由单元测试与替身走过，没有在真实运行上走过；C5-3 的审查者只在真实日志上核对了重新判定。另一会话对其中目标复用的静态审查找到一项必改缺陷，见下一项。
- **已知缺陷 M2-FAILURE-ERASED（未修复）**：另一会话对 C5-3、C5-4 的独立静态审查（`artifacts/casxi-cas/handoff/2026-11-03-reuse-two-batches-review/review.json` 与 `reuse-safety-review.json`，结论 CHANGES_REQUIRED，2026-11-03T02:48Z 写出，早于 PR #72 在 06:02Z 合并）列为必改：`xtask/src/formal/run.rs` 的 `prepare_again` 为按 M2 比较重新准备变异时，工具失败、IO 错误与 inconclusive 的结果都变成 `None`，运行把它当作未命中，删掉变异工作目录连同第一次失败的日志，再把该变异当作新的计算重新准备；第二次成功时，第一次失败不留在失败列表与收据中。审查对象是 C5-4 第一轮审查修改前的 `0f0d67e`，这一处在 `746f8bf` 中没有改动，随 PR #72 进入 `main`（`29226d1`），没有修复。它在读取路径上：只有带 `--reuse` 且复用库有标记的运行才建 `Reader`，才会走到 `prepare_again`，现在复用关闭，`off` 与 `fresh` 运行不受影响。须在建立 `reuse-enabled` 标记之前修复。修复正在 `worktrees/casxi-cas/formal-m2-failure-retention`（分支 `fix/formal-m2-failure-retention`，自 `746f8bf`）中编写，改动 `run.rs`；`run.rs` 是 runner 中属门的文件，修复合并时按 V3 的规则暂停计数，[复用的开关](#复用的开关) 中“标记建立之前 runner 不再改动”的前提因此不成立。这一缺陷就是 [合并条件记录](2026-11-02-parallel-merge-conditions.md#两项合并条件) 的第 1 项。
- **作者列出、审查接受的设计偏离**（原文在两份结果 JSON 的 `open` 中）：
  - C5-1a：只记录实际存在的 Cargo 配置（设计要把缺失的记为 absent）；变异的提取记录较小；`formal receipt` 拒绝 schema 不是 2 的收据。
  - C5-1b：资格回归的键另含 `verification/.cargo/`，不含生成器环境的后备项；义务的 `id` 不进键。
  - C5-2：条目直接在复用库的 `tmp/` 中组装；收据记 `cache.publishable` 与 `withheld`，不记实际发布数；有不一致的运行整个不发布；作废的条目留到 `gc` 并占住它的键；锚点另要求 `git.dirty` 为 false。`line_shadow` 去掉整行 `Source:` 一条审查没有接受，留给负责人（下文第 4 项）。
  - C5-3：复制时摘要不符算未命中（设计第 8 节写作工具失败，按规划 V5 处理）；发布时才发现的同键冲突使命令失败，收据不变；`formal receipt` 按当前环境重算键，换了 `HOME` 或 `USER` 后带复用的收据为 STALE。
  - C5-4：范围表与登记不一致判为证明失败，不作废；抽查另提取一次基础轮；另一侧与抽查在第一个工作进程上顺序进行；设计第 14 节按缺失单元借槽没有实现。
- **待负责人决定**：
  1. C5-1a 的前两处偏离。
  2. runner、工具链、Lake 配置或锁文件与锚点的树不同时，门是否自动拒绝 `--reuse`（规划未决事项 7、ADR-0014 决策 5）。现在不拒绝；只改 `qualify.rs` 的合并靠执行记录中的 `formal receipt --require-fresh` 核对。
  3. 抽查中“不说明问题”的范围：现在除被停止、中断、被杀与超时外，还含提取时工具不能启动、文件读写失败与 `translation.json` 解析失败，比审查意见要求的宽；是否收窄到前四种，收窄需要给提取加带类型的错误（复核审查留给负责人）。
  4. `line_shadow` 是否只去掉行列号、保留文件名（现在去掉整行 `Source:`，文件名一起去掉，跨文件移动也算在内；启用按行号归一化时再定）。
  5. `kill_tree` 保持先 `child.kill()` 根进程，还是一次 `/bin/kill` 整棵树。
  6. 资格回归的 Cargo 目录 `cargo-target/qualification-<k>` 在 `off` 运行中跨运行积累（`fresh` 运行已改用运行内的目录）。
  7. `heavy.sh`：等待遗留进程时收到 TERM、INT 或 HUP 仍继续等（现状，已写入项目组 `AGENTS.md`），还是以 128+n 退出、把槽交给守护进程；测试套件是否也收进 `tools/heavy/`（`DEPLOY.md` 第 0.3 步用 scratch 中的套件，且没有一步执行 `shasum -c`）；是否从 `locks/` 删除 `heavy-v1.sh`。
  8. T06 结案之前，规划 V2 中 `formal plan` 在 scratch 分支上的七项检查与 V5 的手工故障注入是补做，还是接受单元测试与替身代替。负责人 2026-11-02 的决定点名的只是 A/B、内存采样、信号实验与审查者的变异测试；第一批的先例是负责人没有接受以单元测试代替时，记录保持 IN PROGRESS。
  9. 合并条件记录第 1 项（`prepare_again` 传播第一次实际失败，即上述已知缺陷）的时限：读取路径关闭，所以至迟在建立标记之前；是否还须在重写线叠合合并之前满足。该记录把两项都写作合并条件，但第 1 项是本栈提交中的缺陷，修复分支自 `746f8bf`，不在重写线上；只有第 2 项来自与 `8bb1790` 的合并。这一范围尚无人决定。
- **其余次要意见**（多为测试覆盖与措辞）原文在两份结果 JSON 中，不影响判定。
- **与另一会话的协调**：另一会话在 `artifacts/casxi-cas/handoff/2026-11-03-qualification-integration/` 准备了把其 `8bb1790` 与本栈 `746f8bf` 合在一起的候选（`xtask/src/formal/qualify.rs` 有冲突）。本栈先合并，按约定由后合并的一方变基并解决冲突。该会话记下的两项合并条件见 [合并条件记录](2026-11-02-parallel-merge-conditions.md#两项合并条件)：第 1 项（`prepare_again` 传播第一次实际失败）在本栈合并时没有满足，缺陷随之进入 `main`，在关闭的读取路径中，修复正在进行（见上文已知缺陷一项）；第 2 项（复用资格结果时逐用例审计公理）适用于重写线叠合本栈合并时。第 1 项须在建立标记之前还是在重写线合并之前满足，见第 9 项。

## 工作树

- 用户确认后，本线余下的工作树已于 2026-11-03 移除：casxi-cas `check-speed-final`（`feat/formal-reuse-targets`，`746f8bf`）与 `check-speed-plan`（游离在 `ebb18df`），本仓库 `check-speed-final`、`check-speed-plan` 与 `formal-declaration-ranges`。收尾栈的五条本地分支与本仓库的两条记录分支都已在 main 中，已删除；远端分支保留。移除前按磁盘清理规则核对并归档：最终完整检查的检查摘要 `20261103T041410Z` 与门运行 `20261103T041442Z`（收据、日志、种子清单与生成代码，5,848 个文件，附 SHA-256 清单；两份收据的摘要与上文相同）归档在 `projects/calculator/archives/disk-cleanup/20261103T062031Z-check-speed-final/`（相对 Repository 根），恢复步骤见其 `README.md`，实际结果以同目录的 `cleanup-result.json` 为准。
- 未动：复用库 `artifacts/casxi-cas/formal-cache`（影子期的条目）；scratch `artifacts/casxi-cas/scratch/check-speed/final/`（结果 JSON、`inject/` 的证据副本与临时复用库、基线克隆 `base-860cff5/`、`heavy/` 的 2.0.1 材料）；不是本会话建的 `worktrees/casxi-cas/check-speed-foundation-rehearsal`。
- 第三批的工作树已于 2026-11-02 归档并移除（`archives/disk-cleanup/20261102T101111Z-batch3-worktrees/README.md`）。

## 状态

- 本栈：COMPLETE / QUALIFIED，经 casxi-cas [PR #72](https://github.com/erthoaers/casxi-cas/pull/72) 合并（`29226d1`）。
- cas/0.5/V00/T06：IN PROGRESS / QUALIFIED（由 NOT RUN 改来）；复用关闭；V3 自这次检查发布的 17 个条目开始，读取路径缺陷的修复改动 runner 后从修复后发布的条目开始；V4 在标记建立之后；已知缺陷 M2-FAILURE-ERASED 未修复，标记建立之前须修复。cas/0.5/V00/T03 与 cas/0.5/F11/T01 的状态不变。当前状态以 [0.5 阶段状态](../../archive/cas-0.5.md) 为准。
- 第一批记录改为 COMPLETE / QUALIFIED。
- 未同步 Linear。
