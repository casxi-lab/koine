# 2026-11-05 CAS 完整检查加速：复用路径的修复栈（M2-FAILURE-ERASED 与负责人 2026-11-03 的决定）与 `heavy.sh` 测试套件入库

本记录接 [收尾记录](2026-11-02-check-speed-final.md)。负责人 2026-11-03 对收尾记录 [待负责人决定](2026-11-02-check-speed-final.md#与规划的差异与待负责人决定) 的 9 项都采纳了建议的答案，并同意从 `main` 新开一条栈修复 M2-FAILURE-ERASED。本栈实现其中要改代码的各项：决定 9（M2-FAILURE-ERASED）、决定 3（抽查的失败）、决定 6、4、2（资格回归的 Cargo 目录、`line_shadow` 与锚点），另处理此前各轮审查留下的次要意见。决定 1、5 不改代码；决定 7 是本仓库一个关于 `heavy.sh` 的小 PR；决定 8（V2 与 V5）尚未做。复用仍然关闭：复用库中没有 `reuse-enabled` 标记，`--reuse` 拒绝运行。代码、测试与文档在 casxi-cas，用英文、不含计划编号。

- 日期/时区：2026-11-04（America/Los_Angeles）；以 UTC 计，实现自 2026-11-04T21:20Z 起，两次完整检查在 2026-11-05T02:38Z 至 06:38Z，合并在 07:23Z，记录按 UTC 日期命名。前一会话写了交接 `artifacts/casxi-cas/handoff/2026-11-03-check-speed-5/HANDOFF.md`；接手会话 2026-11-04T22:30Z 因额度暂停，2026-11-05T02:20Z 续做。
- Task / Milestone：cas/0.5/V00/T06。决定 6 也改变 `off` 运行与 `formal qualify`，即 cas/0.5/V00/T03 的 required 门，作为执行记录登记，T03 的状态不变。
- 工作状态：COMPLETE（本栈的范围）。已经 casxi-cas [PR #76](https://github.com/erthoaers/casxi-cas/pull/76) 合并（2026-11-05T07:23:07Z，合并提交 `813b296`，父提交 `26b9eb2` 与 `00240ea`，树与检查过的 `00240ea` 相同，为 `7a9417e`；合并时 `main` 仍为 `26b9eb2`）；`heavy.sh` 的部分经本仓库 [PR #173](https://github.com/erthoaers/casxi-build/pull/173) 合并（`97b6bb7`）。cas/0.5/V00/T06 仍为 IN PROGRESS / QUALIFIED。未同步 Linear。
- 验证结果：QUALIFIED。栈顶 `00240ea` 的第二次完整检查十二步通过，门为 `REQUIRED_TARGETS_VERIFIED`，与 `26b9eb2` 的完整检查比较，判定字段逐项相同；第一次完整检查的各步与全部单元都通过，但共用工具目录中一个文件的修改时间被外部改动，门在收尾的安装复查中失败（见 [完整检查](#完整检查)）。各段的 fmt、Clippy、`cargo test -p xtask` 与 docs check 通过。按负责人 2026-11-02 的决定，没有逐段的完整检查、A/B 与审查者的变异测试；读取路径仍只由单元测试与替身走过；规划 V2 中 `formal plan` 的七项检查与 V5 的手工故障注入按决定 8 在 T06 结案之前补做，本栈没有做。
- 依据：规划记录的 [C5 一节](2026-10-27-check-speed-round2-plan.md#c5证明门的结论复用与按键重跑cas05v00t06) 与 [完整检查的策略](2026-10-27-check-speed-round2-plan.md#完整检查的策略)；[收尾记录](2026-11-02-check-speed-final.md)；[ADR-0014](../../../../docs/decisions/0014-cas-proof-gate-result-reuse.md)；负责人决定的英文清单 `artifacts/casxi-cas/handoff/2026-10-27-check-speed-2/decisions.md`（最后两条：2026-11-02 晚的“复用在证据齐全之前关闭”与 2026-11-03 的 1–9 项）。

## 范围

| 仓库 | 分支 | 提交 | 合并 |
| --- | --- | --- | --- |
| casxi-cas | 工作树 `worktrees/casxi-cas/check-speed-fixes`，分支 `fix/formal-reuse-safety`，自 `main@26b9eb2`（PR #75 的合并），四段线性叠放，已推送 | 19 个；改 22 个文件：`xtask/src` 下 20 个（没有新增）与 `docs/formal-verification.md`、`docs/conventions/testing.md`，增 1,436 行、删 520 行 | [PR #76](https://github.com/erthoaers/casxi-cas/pull/76)，`813b296` |
| 本仓库 | 工作树 `worktrees/casxi-build/heavy-tests`：`chore/heavy-tests`（`1659166`，自 `main@0581d0f`）；`worktrees/casxi-build/check-speed-fixes-record`：`docs/cas-check-speed-fixes`（自 `main@97b6bb7`） | 测试套件收进 [`tools/heavy/`](../../../../tools/heavy/README.md) 的 `tests/`，新增 `SHA256SUMS`，`DEPLOY.md` 加核对一步；本记录，[0.5 阶段状态](../../archive/cas-0.5.md) 的更新时间与执行记录列表、cas/0.5/V00 与 cas/0.5/V00/T06 两行、“下一步”开头一段与第 8 项，[工作区](../../../../progress/WORKSPACE.md) 第二轮一行 | [PR #173](https://github.com/erthoaers/casxi-build/pull/173)，`97b6bb7`；本记录经本仓库 PR 合并 |

## 提交

每段由作者实现，交一名审查者只读 diff；四段都是 ACCEPT，只有次要意见，没有复核轮。每段的 head 上跑了 `cargo fmt --check`、`cargo xtask docs check`，以及经 `heavy.sh --short` 的 `cargo clippy --locked -p xtask --all-targets -- -D warnings` 与 `cargo test --locked -p xtask`：xtask 测试依次 387、390、395 与 397 项通过（`26b9eb2` 上为 386），各 2 项忽略。作者报告与审查在 `artifacts/casxi-cas/scratch/check-speed/fixes/results/`，日志在 `…/fixes/<段名>/`（`heavy.sh` 一段在 `…/fixes/heavy-tests/`），不入库。

- **prepare-again，决定 9**（`d36ddfc`–`45b52df`，3 个）：
  - 作者核对后发现，M2-FAILURE-ERASED 中删除失败日志、当作未命中重来的部分，已随 PR #73（提交 `db6e770`，合并提交 `e367628`）进入 `main`；无主工作树 `worktrees/casxi-cas/formal-m2-failure-retention` 中暂存的 `run.rs` 与 `target_tests.rs` 改动与之相同（审查逐行核对，`run.rs` 只少一个测试）。`26b9eb2` 上剩三处：失败记在 fresh 运行不会写的记录下（结果 `UNBUILT` 与成员 `m2_probe_failure`）；复用层仍把准备失败当作未命中，`formal plan --deep` 对工具失败显示 `MISS mutant_extraction`；`take_partners` 静默跳过提取失败的另一侧。
  - 修改后，重新准备失败时按计算该目标的运行中这一变异轮次的记法结束目标，类别与消息相同，工作目录与日志保留，不再计算该目标或重新准备；另一侧不能提取时记为工具失败；`formal plan` 对不能准备的变异显示 `UNKNOWN`。替身测试与对照项目比较：一次性的 Charon 退出 255 与 1、包无法复制，结果都与计算该目标、遇到同样失败的运行相同。
  - 审查 ACCEPT，4 项次要：两项（失败探查的类型容许可构建的变异、`Reader::target` 处缺说明）在第四段处理，一处折行在第四段重排，另一侧提取失败时收据中没有另一侧的记录一项跳过（见 [与规划的差异](#与规划的差异)）。
- **sample-errors，决定 3**（`7eb53e9`–`b60cb8f`，3 个）：
  - 提取错误分为 `Unfinished`（工具被杀或超时，或被信号中断）与 `Failed`（工具不能启动、文件读写失败、`translation.json` 解析失败、请求无效），消息逐字不变。抽查中提取或暂存的 `Failed` 算不一致：两侧作废，复用库暂停。fresh 运行的收据不变。
  - `b60cb8f` 另把抽查因出错而停止（原来的 STOPPED，例如 Lake 不能启动、文件写不了）和抽查日志读不出来也算作不一致；只有被杀或超时的抽查不说明问题，被信号中断的抽查不判定。这比决定 3 字面的四种（停止、中断、被杀、超时）更严：出错停止的抽查不再“不说明问题”，而是作废两侧并暂停复用库。这在不放过失败的一侧，审查建议保留并在这里写明；负责人若要恢复字面范围，单独回退 `b60cb8f` 即可，前两个提交独立成立。
  - 审查 ACCEPT，3 项次要：上面一项；被杀优先；抽查被中断与超时没有端到端测试（后两项见 [与规划的差异](#与规划的差异)）。
- **anchor-and-shadow，决定 6、4、2**（`4ea8ece`–`2bd1ead`，3 个）：
  - 决定 6：所有运行方式与 `formal qualify` 都在资格目录下的 `cargo-target/qualification-<k>` 中提取，用完即删；`off` 运行与 `formal qualify` 因此每次重建资格回归的依赖，与 `fresh` 运行相同。
  - 决定 4：`line_shadow` 只去掉 `Source:` 行中文件名之后的行列号，跨文件移动的定义不再算“只差位置”。
  - 决定 2：找到锚点后，runner（资格回归的 runner 集合）、工具链、Lake 配置（`verification/lakefile.lean`）或锁文件（`Cargo.lock`、`verification/lake-manifest.json`）与锚点的提交不同，或者 git 答不上来时，`--reuse` 报错并逐个列出文件与类别，什么都不运行，连运行目录都不建；`check --reuse` 在第一步之前同样拒绝。改动取自 `git diff` 与未被忽略的未跟踪文件。没有锚点或复用库暂停时仍改为 `fresh`。
  - 没有做回退实测，“没有这次改动时测试失败”只由推理得出。审查 ACCEPT，5 项次要：一致性测试只抽样（第四段补上）、git 看不到的几种改动（第四段写入文档）、一处折行（第四段重排），`formal plan` 不报告拒绝与旧目录的残留两项跳过。
- **minor-items，次要意见**（`a65d186`–`00240ea`，10 个）：失败的探查在类型上不能再带可构建的变异；键的代码逐字段列出读取或跳过的登记字段；暂停的提示改为“必须一致的结果不一致”；复用库的两处查找补注释；守卫测试要求锚点的每类文件都交给 git、每个工作区成员的清单都在键中；借槽测试不再依赖线程次序；通过的规格记录的 `lean_modules` 有了测试；`docs/formal-verification.md` 中复用库各段的更正与补充（含 git 看不到的改动）；折行。审查 ACCEPT，2 项次要：一处折行；跳过的条目要写入本记录。
- **`heavy.sh`，决定 7**（本仓库 PR #173）：
  - 测试套件由 scratch 收进 `tools/heavy/tests/`，测试上一级目录的 `heavy.sh`；负载采样脚本收为 `tests/sample-load.sh`，`tests/run/` 由 `.gitignore` 排除。新增 `tools/heavy/SHA256SUMS`（`heavy.sh`、`heavy.conf` 与 `README.md`）；`DEPLOY.md` 加一步 `shasum -a 256 -c SHA256SUMS`，结果不全为 OK 时停止部署。`heavy.sh` 与 `heavy.conf` 未改。全套测试经 `heavy.sh --short` 于 2026-11-04T21:26Z 运行，232 项通过、0 项失败（244 s）。审查 ACCEPT，2 项次要：合并后已安装的 `README.md` 与仓库不一致，须按 `DEPLOY.md` 替换；[工作区](../../../../progress/WORKSPACE.md) 中没有新工作树 `heavy-tests`（本记录已写入第二轮一行）。
  - 合并后按 `DEPLOY.md` 替换已安装的 `locks/README.md`：先核对 `SHA256SUMS`，写 `README.md.new`、比对哈希，再 `mv -f`。SHA-256 由 `30d81682…` 变为 `672daede…`，与 `tools/heavy/README.md` 相同；`heavy.sh`（`3bf86af7…`）与 `heavy.conf`（`139f9f72…`）未动，与仓库相同。旧件在 `artifacts/casxi-cas/scratch/check-speed/fixes/readme-deploy-20261105T021340Z/`。
  - `locks/heavy-v1.sh`（SHA-256 `4c5a07a9…`）于 2026-11-04T21:23Z 删除，删前确认没有 heavy 进程、没有 `slot-*` 目录、没有文件引用它；备份与 SHA-256 在 `…/fixes/heavy-v1-removed/`。`locks/heavy-2.0.0.sh` 在 2.0.1 运行几天之后再删。等待遗留进程时收到 TERM、INT 或 HUP 仍继续等，保持现状。

## 完整检查

两次都在栈顶 `00240ea` 的干净工作树上，`heavy.sh --front --need 2 cargo xtask check --slow`，设 `CASXI_CAS_FORMAL_CACHE=/Volumes/Repository/projects/calculator/artifacts/casxi-cas/formal-cache`（运行方式 `fresh`）；第一次开跑前通知了 F01–F03 的接手会话（calculator-a1）。

- **第一次**（日志 `artifacts/casxi-cas/scratch/check-speed/fixes/fullcheck/check-1-tools-touched.log`）：2026-11-05T02:38:35Z 取得槽 1、2。各步与全部单元都通过（20 个目标的 418 个变异 REJECTED，资格回归 112 例 QUALIFIED），门 7,481.2 s 后在收尾的安装复查中失败：共用工具目录 `artifacts/casxi-cas/formal-tools/20261014T120000Z` 中 `aeneas-source/.git/index` 的修改时间变为 03:18:10Z，内容（SHA-256 `b7d28cb7…`）与大小同封存时相同。门判为 `TOOL_FAILURE`，`formal cache: 0 published, 0 held already, 22 withheld`；检查摘要 `20261105T023835Z`，门运行 `20261105T023906Z`，都在该工作树的 `artifacts/` 下，命令以 1 退出。
- **处理**：经用户同意，把该文件的修改时间设回 `installation.json` 封存的纳秒值（2026-10-14T12:02:13Z），前后状态记在 `…/fixes/tools-index-restore/restore.json`；随后全安装 330,399 个文件的大小与修改时间都与 `installation.json` 一致（写本记录时复核仍一致）。来源不明：calculator-a1 核对了自己的命令，xtask 自己的 git 调用只在 checkout 中执行；已请对方不在工具目录中运行会写文件的 git 命令。处理办法留给负责人（见 [后续](#后续)）。
- **第二次**（日志 `…/fixes/fullcheck/check.log`）：2026-11-05T04:47:48Z 取得槽 1、2，06:37:54Z 结束，退出 0，墙钟 6,606 s。磁盘守护 `…/fixes/fullcheck/disk-guard.log`（低于 20 GiB 报警）记下的最低可用空间约 59.6 GiB（05:28Z），没有报警；门收尾的安装复查通过。
  - 十二步都通过（秒）：lint 线 format 1.8、clippy 0.3、clippy-all-features 0.1；debug 线 test-debug 330.5、test-debug-stack 38.1、test-debug-iterator-stack 7.5、test-debug-program-loop-stack 7.7、test-doc 2.6、build-benches 0.2、docs 4.8（04:54:22Z 结束）；release 线 test-release 209.8（04:51:20Z 结束）；formal 线 6,603.9；各步合计 7,207.1 s。cargo 各步沿用第一次运行留下的构建。
  - 测试：debug 2,419 项、release 2,456 项通过（基线 2,408 与 2,445，增加的都是 xtask 测试：386 → 397 与 388 → 399）；三个栈测试各 1 项通过；doc 13 项。
  - 检查摘要 `worktrees/casxi-cas/check-speed-fixes/artifacts/validation/20261105T044748Z/summary.json`（schema 2，`result` 为 pass，`sequential` false，head `00240ea`，工作区干净），SHA-256 `419f5f611b7f4aad361a0acbcf0b759864b2708c343de3e4eb11276cc71ff813`；门运行 `…/artifacts/formal/runs/20261105T044750Z/`（04:47:50Z 至 06:37:51Z），收据 SHA-256 `4a3c040c8f16430917faf00a9505b7e2ac0fea2470812187ac43b71ebebe5711`。
  - 门：`REQUIRED_TARGETS_VERIFIED`，完整、无失败，运行方式 `fresh`（`fresh_conditions`：`cargo_target` 为 run-local，`installation_check` 为 full，`store_reads` 为 false），`jobs` 2；20 个目标的 418/418 个变异 REJECTED；资格回归 112 例 QUALIFIED。
  - 复用库：`formal cache: 22 published, 0 held already, 0 withheld`（资格回归、规格与 20 个目标）；`cache.problems` 与 `store_problems` 为空；`shadow`、`m1_shadow`、`guard_shadow` 与 `line_shadow` 都没有可比较的项；本次运行登记为 `anchors.jsonl` 的第 5 个锚点。

## 与基线的比较

- **基线**：PR #75 在 `a871916` 上的完整检查（树 `6f7479d`，与合并提交 `26b9eb2` 相同）：检查摘要 `20261104T050612Z`（SHA-256 `c92cf308…`），门运行 `20261104T050642Z`（收据 `dbb26890…`）；十二步通过，墙钟 5,844 s，门 5,813.5 s；schema 2，`fresh`，`jobs` 2，20 个目标的 418 个变异 REJECTED，资格回归 112 例 QUALIFIED。两份文件的克隆在 `artifacts/casxi-cas/scratch/check-speed/final/base-26b9eb2/`，按其 `SHA256SUMS` 核对一致。
- **方法**：`compare/compare_gate.py`，`--expected-inputs` 为 `git diff --name-status 26b9eb2 00240ea` 的 22 行；两侧都是 schema 2 与 `jobs` 2，不再需要 `--allow-schema`、`--jobs-may-differ` 或 `--allow-new-fields`。输出 `…/fixes/fullcheck/compare.out`，说明 `compare-notes.md`。
- **判定字段逐项相同**：门的状态与完整性、门与资格回归的失败；变异结论与 `failed_theorems` 418/418；提取的完成与诊断 132/132，外部项 264/264；`generated_sha256` 393/393；审计公理 5,059/5,059；无约束声明 20/20；前提记录 40/40；资格回归的差异与 `matches_expectation` 112/112，状态 QUALIFIED，ill-typed 计数 31/31；工具 12/12；`model_check.rustc` 1/1；命令状态与归一化参数 1,590/1,590；目标与变异的次序相同。门的 `inputs` 722 → 722 个文件，改动的 20 个恰为本栈的 xtask 文件；资格回归的 33 个输入没有改动。
- **脚本以 1 退出，报告的四类都已解释**：
  - 键与影子计数：全局键与 22 个单元的键和 pre-key（45 处），`cache.shadow` 的 compared、agreed、base_rounds 与 mutants（14、14、13、281 → 0），`guard_shadow` 的 eligible 与 equal（227 → 0）。runner 在每个键中，本栈改动 runner，复用库中没有同键的条目，这次什么都没有比较。
  - `git.head`：`a871916` → `00240ea`。
  - `cargo_target`：两侧各 530 处不合脚本预期的布局，即 418 个变异的提取记录都没有这一项（C5-1a 的较小记录），112 例资格回归都在运行内的目录中；两侧相同，是收尾记录中已解释的一类。
  - 检查摘要各步的 `started`、`finished` 与 `offset`，以及 `formal_receipt` 的路径与摘要，每次运行都不同。
  - 默认规则下其余 14,608 个字段中 52 处不同，都是上面前两类。
- **耗时**：门的墙钟 5,811 → 6,601 s，变异构建合计 7,786 → 9,529 s；本栈不改变 `fresh` 运行的判定与记录（各段审查的结论，上面的比较也如此），耗时的差值没有分析；第二次检查的 cargo 各步又沿用了第一次的构建，总耗时不能衡量本栈的改动。

## 影子期

- **此前**：收尾记录预计 V3 自 PR #72 那次检查发布的 17 个条目开始。PR #73（`db6e770`）与 PR #74（`cb679af`）随后都改动了 runner，这 17 个条目没有被比较过。第一次计入 V3 的是上面的基线，即 PR #75 的完整检查，它与 PR #74 的检查在同一 runner 下发布的条目比较：`formal cache: 8 published, 14 held already, 0 withheld`；`cache.shadow` 为 compared 14、agreed 14、没有不一致，base_rounds 13，mutants 281；`guard_shadow` 为 eligible 227、equal 227；`line_shadow` 与 `m1_shadow` 为 0。V3 当时累计 1 次完整检查、281 个变异结论与 13 个基础轮。
- **本栈**：改动了 `xtask/src/formal/cache/**` 与其他 runner 文件，按 V3 的规则计数清零。这次检查没有可比较的条目（影子计数都是 0），它发布的 22 个条目是新的起点。下一次计入的检查是 F01–F03 会话变基到 `813b296` 之后的完整检查；合并后已通知 calculator-a1。
- **阈值**（规划 V3）：同一 runner 摘要、设了 `CASXI_CAS_FORMAL_CACHE` 的完整检查至少 10 次与 2 周，至少 1,000 个比较过的变异结论与 50 个基础轮，至少 3 类合并（源码加证明、只改规格、只改登记），0 处不一致、0 次同键冲突。满足后汇总交负责人；负责人接受之后才手工建立标记，再在几次合并上做 V4。复用库现在没有标记。

## 与规划的差异

- **决定 3 的范围**：`b60cb8f` 比决定 3 字面更严，见 [提交](#提交)。
- **验证**：见文首的验证结果。决定 2、4、6 的测试没有做回退实测。读取路径（复制证据、重新判定、抽查、取用另一侧）仍只由单元测试与替身走过。
- **跳过的条目**（原文在 `…/fixes/results/` 中第四段作者报告的“跳过的条目”与各段审查）：
  - 被杀优先：抽查中只要有工具被杀或超时，整次抽查就不说明问题，即使已有确定的差异或别的失败。决定 3 允许这样，审查列为留给负责人的一项；运行本身仍以 `TOOL_FAILURE` 失败。
  - 抽查失败的文字在暂停原因与失败列表中出现两次（C5-4 复核的次要意见）：两种改法各丢一处信息，需要选择。
  - 另一侧不能提取时，收据中只有带模块名的失败消息，没有另一侧的记录；目标自身的提取失败消息同样不带目标名。两种改法都改动收据或失败文字。
  - `formal plan` 不报告锚点拒绝：与锚点不同的 checkout 上 plan 照常列出命中，真正的 `--reuse` 会拒绝；要先定输出的设计。
  - 锚点拒绝的局限：只比较选中的最新锚点；`.cargo/`、`Cargo.toml` 与 `build.rs` 的改动不触发拒绝（决定 2 没有列出，但它们使全部键失效）；git 看不到的改动（assume-unchanged 或 skip-worktree 的文件、被 clean filter 抵消的改动、被全局 exclude 文件忽略的新文件）已写入 casxi-cas 文档。
  - 抽查被信号中断与超时只有下层的单元测试，没有端到端测试，归 V5。
  - 抽查拿不到第一个工作进程时（`check_samples` 中 `pool.worker(0, ..)` 失败，即其 Lean 后端建立失败）静默返回：不做抽查，也不记失败。只在读取路径上发生，且要第一个工作进程的后端建立失败才触发，几乎不可达；prepare-again 的作者报告把它转给抽查一段，后两段都没有处理，留给 V5 或后续。
  - `slow` 经 `run`、`run_with` 的传递仍无测试：子进程测试分不出 `slow` 与 `sequential`，另一做法要给 `check.rs` 的调用点引入选项结构体。
  - 资格回归一侧的 `lean_modules` 测试：需要真实工具或新的模型检查替身；`746f8bf` 与 `26b9eb2` 的完整检查已显示这一字段。
  - `formal receipt` 重算键时 Lean 模块取自记录、不核对当前文件：判定已经由逐文件的输入比较得出 STALE，补上要新增一条报告。
  - 暂存写不进去时报 `inconclusive, extraction failed:`：改动收据的失败文字，需要决定。
  - `docs/formal-verification.md` 还有两行折行不齐，只影响源码。
- **运维提醒**：已有 checkout 中旧的 `artifacts/formal/cargo-target/qualification-<k>`（每个约百余 MiB）不再被使用，也没有代码删除，可以手工清理。

## 后续

1. 决定 8：T06 结案之前补做规划 V2 中 `formal plan` 在 scratch 分支上的七项检查与 V5 的复用路径故障注入，在小目标上，各占 1 个槽。
2. V3 被动累计，每次检查的影子数字写入那次合并的执行记录；达到阈值后汇总交负责人，负责人接受后手工建立 `reuse-enabled` 标记，然后做 V4。M3 与按行号归一化等影子数据出来后再议。
3. `heavy.sh`：2.0.1 运行几天后删除 `locks/heavy-2.0.0.sh`；约 2026-11-10 按 `locks/log/` 校准内存阈值。
4. 待负责人决定：工具目录被改的处理，把 `formal-tools/` 下的安装设为只读，还是让安装复查忽略易变的文件（如 `.git/index`）。
5. [与规划的差异](#与规划的差异) 中跳过的条目。
6. 三件无主工件按用户 2026-11-04 的选择在本栈合并后归档并删除：`artifacts/casxi-cas/handoff/2026-11-03-qualification-integration/`（[合并条件记录](2026-11-02-parallel-merge-conditions.md#两项合并条件) 引用其中两份文件）、`worktrees/casxi-cas/formal-m2-failure-retention`（分支 `fix/formal-m2-failure-retention`，只暂存、未提交；其 `run.rs` 的改动已随 PR #73 进入 `main`）与 `worktrees/casxi-cas/check-speed-foundation-rehearsal`（游离在 `773f877`）。两个工作树的未提交改动先导出成补丁，与该交接目录一起放进 `archives/disk-cleanup/`。
7. 本线的新工作树 `worktrees/casxi-cas/check-speed-fixes`、`worktrees/casxi-build/heavy-tests` 与 `worktrees/casxi-build/check-speed-fixes-record`，在本记录合并后列清单请用户确认再移除。`check-speed-fixes` 中第二次检查的检查摘要 `20261105T044748Z` 与门运行 `20261105T044750Z` 保留到 F01–F03 会话与之比较之后。
