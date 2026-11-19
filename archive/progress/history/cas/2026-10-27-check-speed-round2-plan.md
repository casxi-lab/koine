# 2026-10-27 CAS 完整检查加速第二轮：规划（`declaration_at`、A3–A8、B1–B4、`heavy.sh`、结论复用与合并节奏）

第一轮（[执行记录](2026-10-26-formal-mutant-builds.md)）把 casxi-cas 的完整检查（`cargo xtask check --slow`）由 6.1 h 降到 3.25 h，并列出待负责人决定的问题。负责人 2026-10-26 与 2026-10-27 对这些问题和第二轮的设计作出决定（见 [负责人决定](#负责人决定)）。本记录是第二轮的规划：逐项写出目标、现状、改动、判定的变化、风险、验证与通过标准、收益估计、依赖与完成标准，并给出批次与分支、与 F01–F03 会话的协调、完整检查的策略、总体节省估计、负责人接受的剩余风险与未决事项。同一分支上另有 [ADR-0014](../../../../docs/decisions/0014-cas-proof-gate-result-reuse.md) 与契约、规范、计划和状态的修订。

- 日期/时区：2026-10-27（America/Los_Angeles）。负责人的决定分两次：2026-10-26 晚与 2026-10-27 约 03:00（同一时区）。
- Task / Milestone：`declaration_at`、A3–A8 与 B4 改动 cas/0.5/V00/T03 建立的 required 门；B1–B3 改动 cas/0.5/F11/T01 交付的 `cargo xtask check` 编排，同时涉及 cas/0.5/V00/T03。它们不改变证明门的含义（A4 按 2026-10-26 决定 1（检查加速）收窄一个资格用例的预期诊断，B1 按 2026-10-26 决定 4（检查加速）减少慢测试在 debug 下的覆盖，均由负责人接受），按 2026-10-27 决定 9（检查加速）与第一轮一样作为执行记录登记，不新建任务，cas/0.5/V00/T03 与 cas/0.5/F11/T01 的状态不变。证明门的跨运行结论复用（C5）改变门交付的内容，是新任务 cas/0.5/V00/T06，cas/0.5/V00 因此改回 IN PROGRESS。`heavy.sh` 与完整检查的节奏不对应计划任务。
- 工作状态：PLANNED。本记录只记规划；第一批正在 casxi-cas 实现，结果另写执行记录。
- 验证结果：NOT RUN。
- 依据：第一轮执行记录的 [待决问题](2026-10-26-formal-mutant-builds.md#待决问题)、[下一批无需决定的工作](2026-10-26-formal-mutant-builds.md#下一批无需决定的工作) 与 [已知后续问题](2026-10-26-formal-mutant-builds.md#已知后续问题)；第一轮的分析报告；第二轮的调研与设计笔记（见 [材料与方法](#材料与方法)）；负责人的 11 项决定与默认采纳的设计参数。

## 范围

| 仓库 | 工作树与分支 | 提交 | 合并 |
| --- | --- | --- | --- |
| casxi-cas（只读） | `worktrees/casxi-cas/check-speed-plan`，游离在 `ebb18df` | 无 | 不适用 |
| casxi-cas | `worktrees/casxi-cas/formal-declaration-ranges`，第一批的叠放分支 `fix/formal-declaration-ranges` → `fix/formal-tool-failures`（自 `main@bac5410`） | 实现中，不在本记录范围内 | 另写执行记录 |
| 本仓库 | `worktrees/casxi-build/check-speed-plan`，`docs/cas-check-speed-plan`（自 `main@db9876c` 建立，快进到 `main@cc3f03f`） | 本记录、ADR-0014、契约与规范的修订、cas/0.5/V00/T06 与 cas/0.5/V10/T02 的计划行、状态页（含 CAS 总览）与工作区 | 经本仓库 PR 合并 |

本分支改动的文件：

- 新增 [ADR-0014](../../../../docs/decisions/0014-cas-proof-gate-result-reuse.md) 与本记录。
- [CAS 形式化验证契约](../../../../docs/architecture/cas-formal-verification.md)：开头的关系句、CFV-03 一行、CFV-03 与 KFV-03 的同义说明、可信边界新增“证明门的结论复用”一行、构建与变更纪律中“runner 与收据”“源变化失效”“规格变化的语义审查”“工具失败与证明失败分开”“功能准入”“本地门、干净 bootstrap 与 CI 分别验收”“记录的归属”各一处，以及新的 [结论复用](../../../../docs/architecture/cas-formal-verification.md#结论复用) 一节。
- [CAS 证明驱动开发规范](../../../docs/governance/cas-proof-development.md)：“收据与失效”改写，“准入”新增三条（完整门与 System 的差别、合并到 main 的证据、合并列车），“记录的归属”补一句。[System 规范](../../../../docs/governance/proof-development.md) 不变。
- [CAS 交付计划](../../../plans/archive/cas.md) 的“负例与收据”补一句。
- [0.5 阶段计划](../../../plans/archive/cas-0.5.md)：新增 cas/0.5/V00/T06 一行与其下的说明；cas/0.5/V10/T02（PLANNED）补充候选收据的运行方式，其下加带日期、保留原措辞的说明。
- [0.5 阶段状态](../../archive/cas-0.5.md)：cas/0.5/V00 改为 IN PROGRESS / QUALIFIED 并写明原因，“下一步”第 8 项改写，开头链接本记录。
- [CAS 当前状态](../../archive/cas.md)：更新时间改为 2026-10-27，阶段总览一行改写 cas/0.5/V00 的状态（[跟踪约定](../../../../docs/governance/tracking.md) 要求阶段状态变化时更新总览）。
- [CAS 功能文档与测试约定](../../../docs/governance/cas-documentation-and-testing.md) 的慢测试一条补充 B1 的规则。
- [工作区](../../../../progress/WORKSPACE.md) 新增第二轮一行。

## 材料与方法

调研与设计都在本机项目组目录 `artifacts/casxi-cas/scratch/check-speed/plan2/`（不入库），只读进行；除下述事故外，本规划过程中没有运行重任务。

| 笔记 | 内容 |
| --- | --- |
| `u1-gate-code.md` | `bac5410` 上证明门的代码：`declaration_at`、A3–A8 与 B4 的现状、改法、风险与验证；各段耗时（`scripts/u1_phase_times.py`） |
| `u2-check-tests.md` | `cargo xtask check` 的编排与 Rust 测试：B1–B3 |
| `u3-governance.md` | 与复用冲突的契约与规范条款、ADR 的写法、计划与记录的规则、计划行草稿、决定的引用方式 |
| `u4-cache-impact.md` | 收据与输入、目标的输入闭包、31 次合并的命中率、键的缺口 |
| `u5-heavy-lock.md` | `heavy.sh` 的缺陷、重写原型与测试、低优先级的实测、部署步骤 |
| `d1-declaration-at.md` | `declaration_at` 的修正设计与离线证据 |
| `d-cache-final.md` | 选定的 C5 设计：复用加按键重跑；其第 15 节是契约与 ADR 的草稿，第 16 节剩余风险，第 17 节节省估计，第 18 节步骤，第 19 节验证，第 20 节需负责人确认的事项 |
| `d-cache-sound-first.md`、`d-cache-pragmatic.md`、`d-cache-max-hit.md` | 三份备选设计；两名评审的得分依次为 8 与 6.5、5.5 与 7.5、3.5 与 4。最终设计以第一份为基础，吸收另两份的部分做法，并逐条处理了两名评审的必改项 |

背景是第一轮的分析报告 `artifacts/casxi-cas/scratch/check-speed/final.md` 与第一轮执行记录。脚本与输出在同目录的 `plan2/scripts/`，其中 `d1_replay.py`、`d1_static.py`、`d1_compare_ranges.py`（`declaration_at`）、`dfinal_sim.py`（C5 的节省）与 `u5/heavy-v2/heavy.sh`、`u5/test_heavy_v2.sh`（`heavy.sh` 原型与测试）是本记录的数字来源。调研期间发生过一次事故：一条只读 `grep` 的模式含反引号，被 shell 当作命令替换，在 casxi-system 的主 checkout 中意外启动了 `cargo xtask check`，约两分钟后停止，留下不完整的收据目录 `repos/casxi-system/artifacts/validation/20261027T061705Z/`，checkout 的 `git status` 干净（`u5-heavy-lock.md` 第 7 节）；该目录是否删除由负责人决定。

## 现状与基线

- casxi-cas `main` 为 `bac5410`：F01–F03 会话的 [PR #60](https://github.com/erthoaers/casxi-cas/pull/60)，加入了前提检查；树与 `284edf4` 相同。登记 12 个目标、241 个变异（`univariate-arithmetic` 62 个）、27 个证明模块、341 处 `fails`（244 个不同定理）、一项前提（`prime-field` 使用 `context-budget` 证明的计费定律），资格回归 108 例（10 例 ill-typed），31 个 `#[ignore]` 慢测试。
- 第一轮经 casxi-cas [PR #59](https://github.com/erthoaers/casxi-cas/pull/59) 合并为 `ebb18df`，本仓库经 PR #89 与 #91 合并。
- 机器：10 核（6 个性能核、4 个能效核），16 GiB 内存，swap 已用约 11–14 GB。

| 完整检查 | 总计（s） | 证明门（s） | debug 测试（s） | release 测试（s） | 收据（相对 Repository 根） |
| --- | --- | --- | --- | --- | --- |
| `f83e1ae`（第一轮顶端，213 个变异） | 11,704.0 | 10,925.9 | 484.3 | 246.7 | `projects/calculator/archives/disk-cleanup/20261027T050407Z/evidence/casxi-cas/formal-mutant-builds/artifacts/`，检查摘要 `validation/20261026T214223Z`，门运行 `formal/runs/20261026T215521Z` |
| `284edf4`（PR #60 顶端，树同 `bac5410`，241 个变异） | 9,016（2 h 30 min） | 8,124.3 | 612.2 | 262.1 | `projects/calculator/archives/disk-cleanup/20261027T060200Z/evidence/casxi-cas/foundation-six-rebase/artifacts/`，检查摘要 `validation/20261027T015743Z`（SHA-256 `bbc4498e…5c361b`），门运行 `formal/runs/20261027T021235Z`（SHA-256 `db6f639c…4a8432`） |

两次都是测得，负载不同，不能直接相减。`284edf4` 那次的门收据为 `REQUIRED_TARGETS_VERIFIED`、完整，12 个目标、241 个变异、108 例资格用例；归档只保留了目标的构建日志，变异的日志没有保留。它与 `bac5410` 的树相同，是第一批完整检查的同树基线。`284edf4` 上 debug 与 release 各 1,466 项测试（含 31 项慢测试），文档测试 11 项（按归档日志的 `test result` 行求和）。

`f83e1ae` 那次门运行内部各段（`u1-gate-code.md`，按日志修改时间与收据秒数）：变异阶段 9,480 s，其中各变异的 Lean 构建 5,999 s、准备（复制包、Charon、Aeneas、stage 与种子克隆）3,476 s；12 个目标的基础轮约 812 s；资格回归的用例提取 240 s、主构建 146 s、9 次 ill-typed 构建 69.7 s、审计 10.6 s；规格构建 117 s 与审计 7 s。

## 负责人决定

2026-10-26 晚（America/Los_Angeles），负责人回复第一轮记录的待决问题 1–4（“1. 明白，可以启用 2. 可以修 3. 好的 4. 同意”），并另作三项决定：

1. A4：启用 Aeneas 的 `-sequential`，资格用例 `registry-str-names` 的预期诊断改为顺序模式的输出。
2. `heavy.sh`：先修槽的竞态与 `HEAVY_SLOTS` 的一致；再做按阶段占槽、只跑单个目标的运行与试提取降低优先级、casxi-system 的重任务以及直接运行的 cargo 与 lake 纳入锁、按 swap 判断的内存准入。
3. 完整检查只在已评审、下一个要合并的 head 上启动；迭代用 `--target` 或 `--skip-formal`；两个以上 PR 同时就绪时试行合并列车。
4. B1：`--include-ignored` 只加在 release 测试上；8,191 层深的栈测试留在 debug。
5. 先修 `declaration_at`。
6. 采纳此前不建议的跨运行结果复用：按输入哈希缓存，按影响范围运行。负责人接受已知风险与契约冲突，允许修改契约。
7. 次序：`declaration_at` → A3、A5、A6、B1、A4 → A7/A8、B2–B4 → C5。

2026-10-27 约 03:00（America/Los_Angeles），负责人回答第二轮设计中的问题：

8. 已评审 head 上带复用的完整检查（`REQUIRED_TARGETS_PASSED_WITH_REUSE`）可以作为合并的证据。门强制要求一次新近的不复用完整运行（锚点，至多 7 天与 10 次合并）；发布候选，以及改动 runner、工具链、Lake 配置或依赖锁文件的变化，使用不复用的运行（回答 `d-cache-final.md` 第 20 节第 1 项与 `u3-governance.md` 的 O6）。
9. C5 是一个计划任务 cas/0.5/V00/T06，cas/0.5/V00 改回 IN PROGRESS（保留 QUALIFIED）；契约由 ADR-0014 修改。`declaration_at`、A3–A8 与 B1–B4 与第一轮一样作为执行记录，登记在 cas/0.5/V00/T03 之下，B1–B3 另登记在 cas/0.5/F11/T01 之下（回答 `d-cache-final.md` 第 20 节第 8 项与 `u3-governance.md` 的 O1、O2）。
10. `heavy.sh`：低优先级用 `taskpolicy -c utility`，不用 `nice`，也不用 `-b`；`--front` 让已评审、下一个要合并的 head 的完整检查插到队首，其余严格先来先服务；重任务规则写进项目组的 `AGENTS.md`；另设一个只给 casxi-system 短任务用的槽（回答 `u5-heavy-lock.md` 第 3.5 节的低优先级实测、其待决问题 3（`--front`）与 2（短任务槽），以及 `u3-governance.md` 的 O5）。
11. B1 的栈测试在 `--slow` 下作为单独的一步 `test-debug-stack` 运行，并核对其日志为“1 passed”（回答 `u2-check-tests.md` 第 6 节问题 1）。

设计中其余需确认的事项（`d-cache-final.md` 第 20 节第 2–7、9、10 项），负责人没有另作回答，按会话收到的默认值采纳，可在 PR 评审时推翻。其中两项与设计的建议不同：设计假定有定期的不复用运行（第 10 节、第 20 节第 9 项），这里不设；设计建议 ADR 的日期为 2026-10-26、决定只按那一天引用（第 20 节第 10 项），这里按两个日期引用，ADR-0014 的日期取 2026-10-27，因为它依据的决定 8–11 是那天作出的。默认值如下：

- 状态名 `REQUIRED_TARGETS_PASSED_WITH_REUSE` 与 `TARGET_PASSED_WITH_REUSE`。
- 阈值按设计：条目期限 7 天；锚点至多 7 天与 10 次合并；复用了目标的运行抽查 1 个复用的目标（复用超过 6 个时 2 个）及其 2 个变异；影子期为同一键函数下至少 10 次完整检查与 2 周、至少 1,000 个变异结论与 50 个基础轮、至少 3 类合并，且没有不一致；任何不一致都自动暂停复用。
- `--reuse` 在每次调用时显式请求，默认不复用。
- 复用库在 `/Volumes/Repository/projects/calculator/artifacts/casxi-cas/formal-cache`，由 `CASXI_CAS_FORMAL_CACHE` 选定，权限 0700，容量上限 10 GiB。
- 宿主工具链按 `rustc -vV` 取键，每个 stable 版本全部失效一次，不固定 `rust-toolchain.toml`。
- 变异的文件守卫（设计中的 M3）保持关闭。
- 不另设定期的不复用运行：锚点过期时门自动不复用。
- 引用方式：按日期限定，写作“2026-10-26 决定 N（检查加速）”与“2026-10-27 决定 N（检查加速）”，编号如上；不接续 F04–F06 会话的 1–36 号。英文原文在 `artifacts/casxi-cas/handoff/2026-10-27-check-speed-2/decisions.md`。

决定的落点：2026-10-26 决定 1（检查加速）落在第二批的 A4。2026-10-26 决定 4 与 2026-10-27 决定 11（检查加速）落在第二批的 B1，并在 [测试约定](../../../docs/governance/cas-documentation-and-testing.md#确定性与资源) 的慢测试一条写明 release 与 debug 的分工。2026-10-26 决定 5（检查加速）是第一批。2026-10-26 决定 2 与 2026-10-27 决定 10（检查加速）落在 [`heavy.sh` 的改造](#heavysh-的改造)，其中重任务规则写进项目组 `AGENTS.md`（不在 Git 中，安装 v2 时写入）。2026-10-26 决定 3（检查加速）落在 [CAS 证明驱动开发规范](../../../docs/governance/cas-proof-development.md#准入) 的“合并到 main 的证据”“合并列车”两条与 ADR-0014 的决策 9、10，casxi-cas 的英文说明随第二批修改。2026-10-26 决定 6 与 2026-10-27 决定 8（检查加速）落在 ADR-0014、[契约](../../../../docs/architecture/cas-formal-verification.md#结论复用)、规范的“收据与失效”与“准入”、[CAS 交付计划](../../../plans/archive/cas.md#形式化验收的共同要求) 的“负例与收据”，以及 cas/0.5/V10/T02 的补充（其下保留原措辞）。2026-10-27 决定 9（检查加速）落在 [0.5 阶段计划](../../../plans/archive/cas-0.5.md#cas05v00-形式化工程与准入流程) 新增的 cas/0.5/V00/T06 与其下的说明，以及 [0.5 阶段状态](../../archive/cas-0.5.md) 中 cas/0.5/V00 的状态行与 [CAS 当前状态](../../archive/cas.md) 的阶段总览。2026-10-26 决定 7（检查加速）是下文的 [批次与分支叠放](#批次与分支叠放)。默认采纳的参数写入 ADR-0014 的决策 2–7、11 与 13 和 cas/0.5/V00/T06 的计划行。第一轮记录对 CFV-03 的解释（不跨运行复用任何证明结果）是历史，不改写；对使用 `--reuse` 的运行，以 ADR-0014 为准。

## 批次与分支叠放

每批在 casxi-cas 上是一条自 `main` 的叠放分支，每项一段，按次序叠放；只从顶端开一个 PR，只在顶端跑完整检查，以其中一次作为整批的合并证据（2026-10-26 决定 3（检查加速））；通常只跑一次，第三批为比较另跑一到两次，见下。下一批在上一批合并后从新的 `main` 开始。分支名除第一批外为拟用。

| 批 | 项 | casxi-cas 分支（叠放次序） | 完整检查与基线 | 本仓库 |
| --- | --- | --- | --- | --- |
| 1 | `declaration_at`、A3 | `fix/formal-declaration-ranges` → `fix/formal-tool-failures`，自 `main@bac5410`，实现中 | 顶端一次；基线为 `284edf4` 的门收据 `20261027T021235Z`（同树；合并前 `main` 前进时按 [比较的基线](#完整检查的策略) 更换） | 一份执行记录 |
| 2 | A5、A6、B1、A4 | `perf/formal-qualification-pool` → `perf/charon-non-incremental` → `test/slow-tests-in-release` → `perf/aeneas-sequential` | 顶端一次；基线为绑定 `main` 最近一次合并的完整检查（其间没有别的合并时即第一批的） | 一份执行记录 |
| H | `heavy.sh` v2 | 不在 Git 中；项目组 `artifacts/casxi-cas/locks/` | 不跑完整检查；测试套件、独立审查与安装后的核对 | 一份执行记录（新旧 SHA-256 与回退副本） |
| 3a | A7、A8、B4 | `perf/formal-mutant-pipeline` → `perf/formal-workers` → `perf/formal-qualification-overlap` | 顶端两次：1 个工作进程（合并证据，与基线比较）与 2 个工作进程（与前一次比较）；与 3b 组成列车时见下 | 一份执行记录 |
| 3b | B2、B3 | `perf/check-lanes`（B2 与 B3 同改 `xtask/src/check.rs`，一段或两段） | 顶端两次：默认的分线运行（合并证据）与 `--sequential`；与 3a 同时就绪时作为合并列车 | 并入第三批的记录 |
| 4 | C5 的写入与影子比对（C5-1a、C5-1b、C5-2） | `feat/formal-result-keys` → `feat/formal-result-store` | 顶端一次，不复用（此时也没有可读的条目）；合并后各会话的完整检查都设 `CASXI_CAS_FORMAL_CACHE`，进入影子期 | 一份执行记录；cas/0.5/V00/T06 的状态行在 C5-1a 开始时增加；影子期的比对数写入各次合并的执行记录 |
| 5 | C5 的读取（C5-3、C5-4） | `feat/formal-reuse-qualification` → `feat/formal-reuse-targets` | 影子期满足阈值后；引入复用的合并不复用，之后在同一 head 上再带复用跑一次门（全部命中，只是冒烟测试）；自这次合并起到 V4 齐全为止，任何会话在 casxi-cas 的每次合并都在合并的 head 上先带复用（读取此前合并的条目）、再不复用各跑一次，以不复用的一次为合并证据，其间迭代运行不设复用库；至少 3 次改动类型不同的合并，合起来覆盖混合的运行、按 M2 命中的变异与一侧复用的前提链接（V4） | 一份执行记录；cas/0.5/V00/T06 的状态行随之更新，并汇总 V4 的覆盖；每对运行的计数写入那次合并的执行记录 |

- 叠放的每一段都单独审查（独立审查者给出 ACCEPT 后再叠下一段），完整检查只在顶端跑；顶端检查失败时逐段在目标运行中定位，不部分合并。
- 第一批把 A3 叠在 `declaration_at` 之上：A3 是 2026-10-26 决定 7（检查加速）第二组的第一项，叠放不改变次序；`declaration_at` 一段单独审查，第一轮记录要求的“单独修、单独审查，并跑一次完整的门”由这一段的审查与顶端的完整检查满足。没有工具被杀或超时的运行中，A3 不改变任何结论与 `failed_theorems`，所以顶端的完整检查与基线逐项比较时，`failed_theorems` 的差异只能来自 `declaration_at`（V5）。
- 第三批的完整检查：3a 与 3b 分别合并时各跑上表的两次；组成列车时顶端跑三次：默认设置（分线运行、1 个工作进程，合并证据，与基线比较）、2 个工作进程（与前一次比较）与 `--sequential`（与前一次比较）。负责人确认之前，默认的工作进程数为 1（未决事项 5）。
- 第一批合并后、按磁盘清理规则移除其工作树之前，把顶端完整检查的门运行目录中 12 个目标与 108 例资格用例的 LLBC，以及全部变异的 `extract/` 目录（含 LLBC 与生成的 Lean 定义），以写时复制克隆连同 SHA-256 清单复制到 `artifacts/casxi-cas/scratch/check-speed/batch1-retained/`。归档的门运行不含 LLBC 与变异目录（第一轮与 `284edf4` 的归档都是如此），而 A4 的预检与 A4、A6 对变异生成定义的比较要用它们。第一批合并之后 `main` 上若还有别的合并，这份副本与第二批的起点不同树，用它的比较按 [跨树的比较](#完整检查的策略) 限定，其间新增或改动的单元另做同树比较（见 A6 与 A4 两节）。副本保留到第二批的比较写入执行记录为止，期间不按磁盘清理规则删除。
- 第二批之所以把 A4 放最后：它要先在第一批保留的 LLBC 上（第一批之后新增或改动的单元在第二批的起点上重新提取）重做顺序模式的预检，并修改 `cases.json`；若预检发现 `registry-str-names` 以外的差异，A4 停下请负责人决定，不阻塞前三段。
- `heavy.sh` 与 casxi-cas 的代码无关，可与第一、二批并行；第三批启用 2 个以上工作进程之前，H1 必须已安装，按阶段占槽与内存准入最好也已启用。
- 每批的执行记录在本仓库另开分支；状态页“下一步”第 8 项随之更新。

## 与 F01–F03 会话的协调

PR #60 已合并，F01–F03 会话之后的分支会与第二轮在同几个文件上相遇。约定如下：

- **共同改动的 casxi-cas 文件**：第二轮改 `xtask/src/formal/{run,lean,process,extract,qualify}.rs`、`xtask/src/check.rs`、`verification/qualification/cases.json` 与 `docs/formal-verification.md`；F01–F03 常改登记、证明模块、`premises.rs`、`legacy.rs` 与同一份文档。`declaration_at` 采用 Lean 的声明范围，不动 `premises.rs` 的词法函数，避开了该会话写的代码。后合并的一方变基，冲突由后合并的一方解决；变基之后的完整检查只在下一个要合并的 head 上跑。
- **登记的新约束**：第一批在门中要求每个 `fails` 名字都是目标证明模块中的顶层定理，否则为证明失败。今天 341 处全部满足；该会话新增变异时须遵守，写错名字不再只是“变异存活”。
- **收据的变化**：第一批之后 `failed_theorems` 只含错误真正落在其声明范围内的定理；跨越这次修正比较收据时，预期差异是删去错误归属的名字，或把名字换成错误真正所在的声明（`bac5410` 上可能涉及的行段 239 处）；离线重放中只出现了前一种。目标运行新增 `declaration_ranges` 记录。
- **资格用例**：A4 改 `cases.json` 中 `registry-str-names` 的预期诊断；该会话若新增资格用例，须在顺序模式下取预期诊断，两边对 `cases.json` 的修改按合并先后变基。
- **重任务锁**：两边共用 `heavy.sh` 的 3 个槽。`--front` 只用于已评审、下一个要合并的 head 的完整检查，不论属于哪个会话；目标运行在 v2 中自动低优先级。
- **合并次序与列车**：谁的 PR 先评审完、先跑过顶端的完整检查谁先合并。两个会话的已评审 PR 同时就绪时，可以经双方同意组成合并列车；列车失败时二分定位，不部分合并。
- **C5 之后**：V4 齐全之后，该会话不改 runner 的合并可以用带复用的完整检查作为证据，复用未受影响的结论；第五批合并到 V4 齐全之间按下面“V4 期间”一条。前提的两侧由前提打印文件的键互相覆盖，`prime-field` 与 `context-budget` 任一侧的登记变化使两侧都重跑。
- **复用库**：自第四批（C5-2）合并起，任何会话在 casxi-cas 上运行的完整检查都设 `CASXI_CAS_FORMAL_CACHE=/Volumes/Repository/projects/calculator/artifacts/casxi-cas/formal-cache`。未设时门处于 `off`：不比对、不发布、不登记锚点，下一次合并也没有条目可复用；只有设了它的运行计入影子期的阈值。第四批合并时通知该会话，项目组 `AGENTS.md` 的“重任务”一节同时加这一句。设了复用库的不复用运行每次完整核对工具安装（约 23 GB，耗时未测）。
- **V4 期间**：第二轮自己的合并止于第五批，上线之后的合并多半是该会话的，V4 要在这些合并上做（见 C5 一节的 V4）。自第五批（C5-3、C5-4）合并起到 V4 齐全为止，该会话在 casxi-cas 的每次合并都在合并的 head 上先跑 `cargo xtask check --slow --reuse`，再跑 `cargo xtask check --slow --fresh`，以不复用的一次为合并证据，两次逐项相同才合并，并把 V4 要求的计数写入那次合并的执行记录；使全部键失效的合并（目标与规格的 runner 集合、工具链、Lake 配置或依赖锁文件的改动）只跑不复用的一次。这期间 `formal run --target` 等迭代运行不设 `CASXI_CAS_FORMAL_CACHE`，不为将要合并的 head 预先发布条目。第五批合并时通知该会话，项目组 `AGENTS.md` 的“重任务”一节同时加这一句；V4 齐全时再通知该会话并删去这一句，此后带复用的完整检查才可以单独作为合并证据（2026-10-27 决定 8（检查加速））。第二轮在 cas/0.5/V00/T06 的状态行上汇总 V4 的覆盖。
- **本仓库**：两边都改 `plans/cas-0.5.md`、`progress/projects/cas-0.5.md` 与 `progress/WORKSPACE.md`，行不重叠；合并前变基。
- **通知**：每批合并后，把合并提交、改动的文件与收据上的变化告知该会话，与第一轮相同。
- **基线**：第一批完整检查的同树基线取该会话 PR #60 那次完整检查的归档收据（只读），见 [现状与基线](#现状与基线)。以后每批的基线是绑定 `main` 最近一次合并的完整检查（见 [比较的基线](#完整检查的策略)），该会话的合并落在两批之间时就是该会话的那次检查：请该会话合并后照常归档那次检查的摘要与门运行目录，并把路径与 SHA-256 告诉第二轮（与上一条“通知”对称）。该会话在第一批之后新增或改动的资格用例、目标与变异，由第二批的 A4 与 A6 在第二批的起点上另做同树比较。

## 完整检查的策略

- **只在已评审、下一个要合并的 head 上启动**（2026-10-26 决定 3（检查加速））。迭代用 `cargo xtask formal run --target NAME`（可重复给多个目标，含前提的两侧时比较前提）、`cargo xtask check --skip-formal` 与 `cargo test -p xtask`，都经 `heavy.sh`；它们不是合并证据。
- **叠放分支只从顶端开一个 PR**，只在顶端跑完整检查；合并提交的树须与跑过检查的 head 相同（`git rev-parse <合并提交>^{tree}` 与 head 的树相同），合并后在合并的树上运行 `cargo xtask formal receipt` 为 CURRENT。
- **`main` 在合并前前进**：变基或合并 `main` 之后，须在新的 head 上重跑完整检查；V4 齐全之后，这次重跑通常只重跑受影响的结论。
- **全部步骤通过才合并**：检查的结果是各步的合取，任何一步失败、被取消或被跳过都不合并，这次检查中的门收据也不是合并证据；C5 上线后，带复用的完整检查不算跳过（2026-10-27 决定 8（检查加速）），但发布候选、复用暂停或作废后的第一次合并、引入复用的合并及其后直到 V4 齐全的各次合并（这期间先带复用再不复用各跑一次，见 C5 一节的 V4），以及改动 runner、工具链、Lake 配置或依赖锁文件的合并，须以不复用的运行为证据。第二轮的 A、B 各批都改 `xtask/src`；它们在 C5 上线之前合并，那时没有复用，每次都是完整重跑。
- **比较的基线**：每批顶端检查的基线是绑定 `main` 上最近一次合并的那次完整检查（归档的检查摘要与门运行）。按上面合并树与 head 同树的规则，它跑过的 head 与本批分支的起点同树；本批开始后 `main` 若再前进，本批变基到新的 `main`，基线随之换成那次新合并的检查。两批之间没有别的合并时，基线就是上一批的完整检查；第一批的基线是 `284edf4` 那次（树同 `bac5410`）；两批之间有别的合并（例如 F01–F03 会话的 PR）时，基线是那次合并的检查，不是上一批的。只有那次检查没有归档、无法读取时，才退而用能读到的最近一次绑定合并的检查，这时两棵树不同，按下一条限定。
- **跨树的比较**：基线与本批的起点不同树时（上一条的退路），以及用 [第一批保留的副本](#批次与分支叠放) 的比较（变异的生成定义与 A4 的预检；归档的门运行没有 LLBC 与变异目录，这些比较总是对着第一批的树），结论、`generated_sha256` 与变异生成定义的相同只对两棵树之间关键输入都不变的单元要求。两棵树指基线（或第一批保留的副本）所在的树与本批的起点；本批自身的改动（例如 A4、A6 改 `extract.rs`，A4 改 `cases.json`）不算两棵树之间关键输入的变化，其效果正是这些比较要检验的，按各节的通过标准判定。关键输入：目标为其提取到达的 `src` 文件（`translation.json` 所列）、它在登记中的项与变异列表、它的证明模块及其导入的项目内 Lean 文件，变异另含其目标的这些输入；规格为规格模块及其导入；资格用例为它在 `cases.json` 中的项与资格回归包中它的源码。两棵树之间 `Cargo.lock`、工具链、Lake 工程文件或提取所用的 runner 文件（`extract.rs`、`toolchain.rs`）有变化时，所有单元都算改动。其余单元的每处差异按名字列出，归于两棵树之间的某次合并（写出 PR 号与它改动的、属于该单元关键输入的文件）；不能这样归因的差异视为未解释，停下排查，不合并。两棵树之间新增或改动的单元，在本批的起点上另做同树比较（见 A6 与 A4 两节）。
- **比较**：每次顶端检查都与其基线比较；下文各节说收据“相同”，都指以下的比较口径。须相同的是：门的 `status` 与 `complete`；目标、变异与 `failures` 的次序；每个变异的 `outcome` 与 `failed_theorems`；各提取的 `complete`、诊断、外部项与 `generated_sha256`；审计出的公理与 `unconstrained_declarations`；前提记录；资格用例的诊断、`differences`、`matches_expectation` 与资格回归的状态；各命令的状态，以及把运行目录与工作树路径归一化之后的 `argv`；门收据与资格回归记录的 `kind` 与 `tools`（工具前缀、`toolchain_id` 与 `installation_sha256`）；检查摘要的 `git.dirty`（两次都为 false）与 `tools`（宿主 rustc 与 cargo 的版本；不同说明宿主工具链在两次检查之间变了，执行记录写明），资格回归记录的 `model_check.rustc` 与之同一规则。可以不同而无须解释的是：各命令的秒数、`cwd` 与 `log` 的路径、`llbc_sha256`（每次运行都不同，同一 checkout 中也是）、Lake、Charon 与 Aeneas 日志的 `log_sha256`（这些日志含各模块的耗时、`Finished … in`、`Total execution time` 与绝对路径，`284edf4` 的归档就是如此，而第一批的基线来自另一个工作树）、门收据与检查摘要的 `started` 与 `finished`，检查摘要的 `git.head`，目标的 `seed.manifest_sha256`（种子清单记录 Lake 构建目录中每个文件的修改时间：`284edf4` 树上同输入的两次运行 `20261027T012906Z` 与 `20261027T021235Z` 中，`prime-field` 的 104 项修改时间全部不同，其中 9 个 `setup.json`、10 个 `.trace`，以及 3 个生成模块的 `.olean` 与其 `.olean.hash`，共 25 项的摘要也不同），以及资格回归的 `model_check.vectors_sha256`（模型向量生成器在 `bac5410` 的 `verification/qualification/src/bin/model_vectors.rs:535-544` 写入 `Instant::now()` 的读数，`instant_cmp` 一段每次不同；同一文件 `:20` 的注释说向量每次相同，并不准确）。这两次运行的收据中（比较两次共有的 `prime-field`、`context-budget`、资格回归与规格），除状态与 `complete`（前一次是目标运行）外，只有这两个字段不同而又不在本条已列的类别中（脚本 `plan2/revise-r3/receipt_diff2.py`）。可以不同、但差异须与本批的改动逐项对应的是：门收据与资格回归记录的 `inputs` 与 `inputs_sha256`（差异恰为本批改动的、位于输入根之下的文件，跨树时另加两棵树之间的合并改动的文件）；`schema`（只在本批按计划升级时，例如 B2 的检查摘要与 C5-1a 的门收据）；检查摘要的步骤（B1 增加 `test-debug-stack`）；本批新增的字段（各节写明，例如第一批的 `declaration_ranges`、`unattributed_errors`、`signal`、`timed_out`、`timeout_seconds` 与 `aborted`）。以上没有列出的字段须相同（路径先归一化）。日志字节的保持只在单元测试中证明（同一进程的输出经新旧实现捕获）；跨运行比较日志时先删去计时与路径行。第一轮的比较脚本 `compare_full.py` 写死了基线，第一批之前加 `--base` 参数，按这一口径比较，并补比较前提记录、目标次序、失败的次序与 ill-typed 用例的逐例计数。
- **记录**：执行记录写检查摘要与门运行的路径和 SHA-256、九步（B1 之后十步）的结果与秒数、测试计数（B1 之后 debug 与 release 分开写）、门的状态与 `formal receipt` 的输出、与基线的逐项比较、运行期间的槽与负载；C5 上线后加运行方式、复用与重跑的单元数、来源收据、抽查结果与锚点。
- **合并后**：工作树按磁盘清理的规则移除前，归档门运行目录；C5 上线后，带复用的运行目录中的 `reused/` 也一并归档。

## `declaration_at`：按 Lean 记录的声明范围归属错误

### 目标与理由

变异判为 REJECTED 的条件是构建在登记为预期失败的定理中出错。现有的 `declaration_at` 按行向上找最后一个以 `theorem `、`lemma `、`def ` 或 `private theorem ` 开头的行，而 Lean 把声明一级的错误（例如 `:= rfl` 的 “Not a definitional equality”、内核错误）放在命令的第一个记号上，即文档注释或属性的开头。带文档注释或属性的声明出这类错误时，错误被算到前一个能识别的声明；它不认识的 `noncomputable def`、`abbrev`、`instance`、单行 `@[simp] theorem` 与 `omit … in` 前缀同样如此。前一个声明若是该变异登记的预期失败，变异会被误判为已拒绝，这是危险的方向。`bac5410` 上可能这样出错、且被算到预期失败定理的行段有 239 处（234 处文档注释起点、2 处 `noncomputable def`、2 处 `abbrev`、1 处 `omit … in`），涉及 235 个不同的预期定理。负责人决定先修这一项（2026-10-26 决定 5（检查加速））；它也必须在 C5 之前落地，复用库不能用错误归属的结论播种。它是正确性修正，不提速。

### 现状

均为 casxi-cas `bac5410`：

- `xtask/src/formal/run.rs:341-374` 的 `declaration_at` 按文本跟踪 `namespace` 与 `end`（注释中的也算），越过文件末尾的行返回最后一个声明。
- `run.rs:377-402` 的 `failing_theorems` 决定目标的基础构建失败是证明失败（找到某个名字）还是工具失败；它扫描所有含 `error:` 与模块路径的行，不只是诊断。基础轮在 `run.rs:593-620`。
- `run.rs:419-442` 的 `verdict` 把 `lean::confined_errors`（`xtask/src/formal/lean.rs:341-436`，只取证明模块文件中的错误）给出的 `(模块, 行)` 映射到名字；登记的 `fails` 中任一名字在内即 REJECTED。调用处在变异循环 `run.rs:720-802` 中。
- `lean.rs:317-329` 的 `diagnostic` 解析了列号但丢弃；`confined_errors` 在 `lean.rs:396` 只推入行号。
- 唯一的单元测试 `errors_map_to_their_declaration`（`run.rs:1256-1261`）只覆盖普通定理。
- 证明源码在 `run.rs:688-694` 读入（`proofs`），之后是种子（`run.rs:695-718`）。
- 完整检查中实际遇到两次：`SeriesSummation.lean:62:0`（`halt_from` 的文档注释起点）被算到 `residual_same`，`CollectionCosts.lean:171:0` 被算到 `add_cost_eq`；两个名字都不是该变异的预期失败，结论没有改变。

### 改动范围

采用设计的方案 (a)：让 Lean 报告每个声明的位置，不在 Rust 中写 Lean 的词法分析器。

- **Lean 侧**：目标的基础构建、公理审计与前提项打印之后，`lake env lean` 检查一个生成的 `Ranges.lean`（与审计、前提项打印同一个辅助函数 `lean::check_file`，`lean.rs:194-215`）。它导入目标的证明模块，对每个模块中由 `ModuleData.constNames` 列出、`findDeclarationRangesCore?` 有范围的常量打印一行：起止的行与列、种类（定理、定义或其他）与用户名；每个模块以 `CASXI-MODULE <模块> <行数>` 结束。对 `theorem`、`def`、`abbrev`、`instance` 等声明命令，Lean 记录的范围从声明的文档注释、属性与修饰符到最后一个记号，与声明一级错误的位置是同一个语法节点、同一个 `FileMap`；宏与派生实例的范围更窄（宏从关键字 `macro` 开始，派生实例只是所派生的类名，第一批的 `8a109ff` 据此改写了 casxi-cas 文档的这一句），落在这些较窄范围之外的错误不算到任何定理，不会算到别的定理。
- **`lean.rs`**：`confined_errors` 返回 `(模块, 行, 列)`；新增 `proof_errors`（基础轮用；第一批的 `c7bd079` 改为同时收警告的 `proof_messages`，见下文“基础轮”）、`Ranges`（只保留顶层范围，合并相同的范围，拒绝部分重叠，`at` 与 `theorem` 查询）与 `declaration_ranges`（写出 `Ranges.lean`，日志为 `declaration-ranges.log`）。
- **`run.rs`**：删除 `declaration_at` 与 `failing_theorems`；基础轮改用 `proof_errors`；在原来读 `proofs` 的位置运行范围一步，记入 `declaration_ranges`，做下文的守卫与登记一致性检查；`verdict` 返回带“范围外错误”的 REJECTED 或 ACCEPTED，INCONCLUSIVE 的判定不变。
- **收据**（增量，`schema` 仍为 1）：每个目标多 `declaration_ranges`（命令、日志、日志摘要、秒数、状态）；变异只在有范围外错误时多 `unattributed_errors`；`failed_theorems` 用 Lean 的名字（匿名实例有名字，私有声明用用户名，错误归属的名字消失）。
- **文档**：casxi-cas `docs/formal-verification.md:142-152` 的变异一段加归属规则，`:542-558` 的收据一段加两个字段，相关函数的文档注释；不写计划编号。本仓库：第一批的执行记录说明本规则取代第一轮记录中 `declaration_at` 的描述与其“已知后续问题”一项（历史记录不改）。契约不改：CFV-03 的“有意义的变异负例”与“runner 与收据”中“记录变异负例确实使证明失败”，正是这项修正使之成立的内容。
- **规模**：Rust 约增 150 行、删 70 行，Lean 文本约 30 行，测试约 150 行；不改 `premises.rs`。

### 语义与判定的变化

- 变异：一条错误 `(模块, 行, 列)` 算到包含它的顶层声明范围（终点含在内）；不在任何范围内的错误不算到任何定理，记入 `unattributed_errors` 并在 ACCEPTED 的消息中给出。只有某个 `fails` 定理自己的范围内有错误时才 REJECTED，否则 ACCEPTED，门失败，与今天相同。INCONCLUSIVE 的条件完全不变。
- 基础轮：目标自己的构建失败时，Lean 在证明模块文件中报了带位置的错误或警告（构建把警告当作失败，`sorry` 以警告报告）即为证明失败，否则为工具失败。与今天相比有三点不同：第一个声明之前的错误（包括 Lean 在证明模块的导入处给出位置的错误）由工具失败变为证明失败；只有证明模块中的警告而使构建失败时，由工具失败（今天报告为生成或模型代码没有构建）变为证明失败；只在别的 `error:` 文字中提到证明路径的行（例如 Lake 不带位置的 `bad import` 一行）不再计入。失败消息给出位置而不是定理名，定理名仍在构建日志中。警告一项不在本规划的原设计中，是第一批实现时加入的（`fix/formal-declaration-ranges` 的 `c7bd079`，2026-10-27；同一提交的 casxi-cas 文档另写明导入处的错误也是证明失败）；它只把工具失败改判为证明失败，两者都不是证据，通过的树不受影响，门没有因此变弱。第一批的实现以其执行记录为准，执行记录写明与本节的差异。
- 登记一致性：变异运行之前，每个 `fails` 名字必须是目标顶层范围表中的定理，否则为证明失败。
- 守卫：打印程序非零退出或被杀、某个证明模块没有 `CASXI-MODULE` 行、声明的行数与读到的不符、两个顶层范围部分重叠，都是工具失败，该目标的变异不再运行。Lean 升级若改变范围的记录方式，会由此大声失败，而不是悄悄归错。
- 为何不削弱门：归属在两个方向上都得到纠正。错误落在预期定理之后的文档注释或不认识的声明中时，旧规则可能误判 REJECTED（危险的方向），新规则不再这样；预期定理自己的文档注释起点上的命令级错误，或单行 `@[simp] theorem`、`abbrev`、`noncomputable def` 中的错误，旧规则可能算到前一个声明而误判 ACCEPTED（安全但错误），新规则把它算到该定理而判为 REJECTED。后一种是纠正而不是放宽，因为错误确实在该定理自己的范围内。新规则下 REJECTED 恰在某个 `fails` 定理自己的、Lean 记录的范围内有错误时成立。范围来自同一次运行中目标自己的构建；C5 之后，复用的目标沿用来源运行的范围表，它由证明模块源码与工具链决定，二者都在键中，当前 runner 按上述守卫重新解析并重做登记一致性检查（见 C5 一节）。离线重放所用的范围是 Python 按 Lean 的规则模拟的（打印程序尚未编译），由 V3、V4 以 Lean 实际打印的范围确认：`f83e1ae` 门运行的 213 个变异结论 0 处改变，两份 `failed_theorems` 各少一个错误的名字；11 次运行归档的 410 份变异日志结论 0 处改变，941 条证明模块错误中没有一条落在范围外。

### 风险与对策

- 打印程序尚未编译，导入非 `module` 文件后枚举 `constNames` 的行为未实测：第一批的目标运行先验证（下文 V2、V3）。
- Lean 升级改变 `declRangeExt` 的导出：守卫使之成为工具失败；每次工具链变化重做 V3。
- `mutual` 块中的错误可能落在第一个声明：今天证明模块中没有 `mutual`；出现时再加守卫。
- 共享的 `variable` 或前一个声明引起的连带错误仍算到出错的定理：与今天相同，属于登记审查的问题。
- 每个目标多一次 `lake env lean`：不超过审计的耗时，见下文收益。
- 证明模块将来改为 `module` 文件：范围仍可读（`.server` 级），守卫兜底。
- 打印程序是验证器的一部分：按 [System 规范](../../../../docs/governance/proof-development.md#功能准入与遗留范围) 的要求独立审查。

### 验证方法与通过标准

| 步 | 内容 | 通过标准 |
| --- | --- | --- |
| V1 | `heavy.sh cargo test --locked -p xtask` | `Ranges::parse`（哨兵与计数、嵌套与相同范围、拒绝重叠、忽略无关行）、查找（文档注释起点、声明体、`omit … in` 行、`variable` 与 `end`、首个范围之前与最后一个之后、恰在终点）、`verdict`、基础轮、登记一致性、`Ranges.lean` 文本与 `confined_errors` 的测试全部通过 |
| V2 | `heavy.sh cargo xtask formal run --target series-summation --target collection-costs --target result-states` | 打印程序编译通过，三个目标都进入变异，`declaration-ranges.log` 存在；`halt-from-caps` 与 `cost-structure-without-overhead` 不再列出 `residual_same` 与 `add_cost_eq`；没有 `unattributed_errors` |
| V3 | `d1_compare_ranges.py` 比较 Lean 打印的范围与基线树上的预测表（基线为 `284edf4` 时是 `d1_static_bac5410.json`） | 顶层范围的起止与名字一致（差异须在完整检查前解释）；预测表中每处行段（`bac5410` 上 239 处）的每一行都落在其真实声明的范围内，`omit … in` 的行不在任何范围内；解析问题为 0 |
| V4 | 同一脚本在 V2 与 V5 的全部变异日志上用独立的 Python 查找 | 用 Lean 的范围复现收据的 `failed_theorems`；旧规则在同一批日志上给出相同的结论；旧规则多出而新规则没有的名字都来自上述行段 |
| V5 | 第一批顶端的一次完整检查（含 A3） | `REQUIRED_TARGETS_VERIFIED`；与归档收据 `20261027T021235Z`（同树的基线；第一批合并前 `main` 前进时按 [比较的基线](#完整检查的策略) 换成新的基线）相比全部变异的结论相同（基线为 `284edf4` 时 241/241），`failed_theorems` 的每处差异都来自上述行段，其余按 [比较口径](#完整检查的策略) 相同；新增的字段 `declaration_ranges`、`unattributed_errors` 与 A3 的 `signal`、`timed_out`、`timeout_seconds`、`aborted` 不比较，但 12 个目标都有 `declaration_ranges` 且状态正常，没有 `aborted` 与被信号杀掉或超时的命令，也没有 `unattributed_errors`（出现时须在合并前逐条解释） |
| V6 | 独立审查验证器的改动 | 没有未解决的 CHANGES |

归档收据没有变异日志，旧规则的同日志重放（V4）用 V5 自己的日志；归属不改变构建，所以同日志比较没有运行之间的噪声。基线按 [比较的基线](#完整检查的策略) 更换时（第一批变基到前进了的 `main`），在新基线的树上重跑 `u1_decl_spans.py` 与 `d1_static.py`（都以修订号为参数）得到行段与预测表，V3–V5 改用新表，V5 的结论数取新基线的变异数。

### 预计收益

不提速。成本为每个目标多一次 `lake env lean`，上限约为审计的总耗时：`f83e1ae` 门运行中审计共 87.8 s（门的 0.8%），这是测得的审计时间，打印程序本身未运行，属估计上限。

### 依赖与顺序

第一个做；A3、A7 与 A8 都改 `run_target`，在它之上变基。必须在 C5 的第一批条目之前合并（C5 的键含 runner，旧 runner 的结论不会被命中，但复用库从一开始就只接受修正之后的运行）。

### 完成标准

第一批的 PR 合并，顶端完整检查满足 V5；V1–V4 与 V6 通过；执行记录写明规则、证据、与本规划的差异（例如基础轮也计入警告）与对第一轮记录的取代关系；状态页“下一步”第 8 项更新。cas/0.5/V00/T03 的状态不变。

## A3：被杀、超时与中止的工具运行判为工具失败

### 目标与理由

被信号杀掉或超时的工具今天会被读成“提取不完整”“构建失败”甚至资格用例的“预期拒绝”，例如被杀的 Charon 或 Aeneas 恰好满足 `static-str-table` 预期的“拒绝且无诊断”，形成资格回归的假通过，违反契约中“缺工具、静默回退……不能作为……反例”的要求；用 `?` 传播的 I/O 错误使整个门中止且不写收据。A3 让这些情况都成为工具失败并写出收据。它本身不提速，但是 A7、A8、B2、B4 与 C5 的前提：并行之后进程更可能因内存被杀，C5 的发布条件也要用到“命令是否正常退出”。

### 现状

均为 casxi-cas `bac5410`：

- `xtask/src/formal/process.rs:21-66` 的 `run_logged` 用 `.output()` 阻塞、没有超时，输出为 stdout 之后接 stderr，状态取 `code().unwrap_or(-1)`（`process.rs:44`），信号与“以 −1 退出”无法区分，记录中没有信号与超时字段。
- 各调用处对被杀工具的读法：Charon（`extract.rs:247`）与 Aeneas（`extract.rs:306-307`）读成“不完整”，基础目标为工具失败，变异为 INCONCLUSIVE，资格用例可能匹配“拒绝”；基础构建按 `failing_theorems` 可能判为证明失败；审计不看状态，被杀后变成“定理缺失”的证明失败；规格构建一律证明失败；变异构建为 INCONCLUSIVE 但归为 NEGATIVE，门状态是 `PROOF_FAILURE`；ill-typed 构建（`qualify.rs:348-357`）在打印类型错误后被杀会通过；前提项打印（`run.rs:664-686`）非零即证明失败；模型向量生成器（`qualify.rs:573-589`）继承父进程环境，没有日志与超时。
- `run::run`（`run.rs:1019` 起）只在 `gate` 返回 `Ok` 时写收据。`gate` 中的 `?`：开始的快照（`run.rs:832`）、登记（`:845-846`）、后端克隆（`:847`）、资格回归（`:849`）、规格（`:863`）、目标（`:886`）与结束的快照（`:896`，失去全部工作）；`run_target` 内还有基础构建与审计的错误、第一轮新增的种子读写与哈希、每个变异的复制、读写、`seed_from` 克隆与构建，以及种子复查（`run.rs:804`）；资格回归中每个用例的 `extract::extract` 错误也使整个门中止。

### 改动范围

- **`process.rs`**：`run_logged` 加时限，报告进程如何结束（正常退出、被信号、超时），记录 `signal`、`timed_out` 与 `timeout_seconds`。实现为 `spawn()`，stdout 与 stderr 各写一个文件，`try_wait()` 轮询，到时限后杀掉整个进程树，再按 stdout、stderr 的次序拼出日志，使日志字节与 `log_sha256` 不变。xtask 禁止 unsafe 且没有依赖，杀子孙进程用 `/usr/bin/pkill` 或 `ps` 逐层查找；不把子进程放进新的进程组，否则终端的 Ctrl-C 到不了 Lake 与 Lean。时限按命令种类取观察到的最大值的 10 倍以上（例如 Charon 与 Aeneas 30 min，Lake 构建 1–2 h），写进收据；测试用的时限覆盖只由 xtask 读取。
- **`extract.rs`**：Charon 或 Aeneas 被信号杀掉或超时时返回错误（工具失败），不再给出“不完整的提取”。
- **调用处**：基础构建、审计（另查审计的状态）、规格构建、前提项打印与资格回归的构建，被杀或超时都归为工具失败；变异构建为 INCONCLUSIVE、归为工具失败，非信号的非 1 退出保留第一轮的规则；ill-typed 构建另要求 Lake 状态为 1、Lean 以 1 退出。
- **中止也写收据**：`run_target`、`run_specifications` 与 `qualify_into` 把内部错误记为工具失败，并在记录中写 `aborted: "<阶段>: <错误>"`；第一次中止后 `gate` 不再安排新的工作，仍做结束的快照与工具核对，`complete` 为 false，状态为 `TOOL_FAILURE`，写出收据。资格回归中单个用例的提取错误变为该用例的失败。结束的快照出错时记为 STALE 或工具失败，不再返回错误。
- **模型向量生成器**：经同一时限与日志，以清空后只保留宿主 Cargo 所需变量的环境运行（集合在实现时定）；若这一项不随 A3 落地，C5 的资格回归键须含继承的 `CARGO*`、`RUSTC*`、`RUSTFLAGS*`、`RUSTUP*` 与 `PATH`。
- **文档**：casxi-cas `docs/formal-verification.md` 状态表 `TOOL_FAILURE` 一行（`:565`，加“工具被杀或超时，或运行无法写出文件；收据记录停在何处”）、变异一段（`:144-152`）、收据一段（`:542-558` 的新字段）、`process.rs` 与 `run.rs` 的模块文档。

### 语义与判定的变化

被杀、超时与中止都只会变成工具失败，不会再被读成拒绝、ACCEPTED 或资格用例的匹配；中止的运行写出 `TOOL_FAILURE` 收据，它不是证据。被杀的变异构建由 NEGATIVE 类改为工具类，门仍然失败，只是状态由 `PROOF_FAILURE` 变为 `TOOL_FAILURE`，与契约“工具失败与证明失败分开”一致。工具失败在两个方向上都不是证据，这一条没有放宽，所以门没有被削弱；资格回归还关闭了一个假通过的口子。

### 风险与对策

- 时限使负载下可能出现工具失败：安全的方向；时限取宽并写入收据。
- 杀进程树有 PID 复用的竞态：窗口有限，只影响已超时的运行。
- 拆分 stdout 与 stderr 后须保证字节次序不变，否则 `confined_errors` 对作业块的归属可能改变：单元测试比较新旧实现的日志字节。
- A3 与 A7、A8、B4 改同一批函数：先落地，后者在其上变基。
- 变异的失败类别与消息改变：执行记录写明。

### 验证方法与通过标准

- 单元测试：`sh -c 'kill -9 $$'` 得到被信号 9 杀掉；限时 1 s 的 `sleep 5` 得到超时；同时写两个流的程序，新旧实现的日志字节相同；被信号杀掉的提取桩返回错误。
- 目标运行 `formal run --target prime-field`：与 A3 之前同一棵树上的目标运行按 [比较口径](#完整检查的策略) 相同，只多新字段（`signal`、`timed_out`、`timeout_seconds`）；各命令的日志删去计时与路径行之后相同（日志字节不变由上一条的单元测试证明）。
- 故障注入，各一次手工运行：变异构建中途 `kill -9` 一个 `lake` 进程，得到写出的 `TOOL_FAILURE` 收据；用测试时限覆盖强制超时，得到带 `aborted` 或 `timed_out` 的 `TOOL_FAILURE` 收据。
- 第一批顶端的完整检查：状态 `REQUIRED_TARGETS_VERIFIED`，结论与 `failed_theorems` 与 `declaration_at` 的预期一致，其余按比较口径与基线相同。

### 预计收益

0 s；它是并行化与复用的前提。

### 依赖与顺序

叠在 `declaration_at` 之上，同属第一批；A7、A8、B2、B4 与 C5 依赖它。

### 完成标准

第一批的 PR 合并；上述测试与故障注入通过并写入执行记录；casxi-cas 文档更新；cas/0.5/V00/T03 的状态不变。

## A5：资格回归的提取并行，ill-typed 构建合为一次 Lake 调用

### 目标与理由

资格回归在每次门运行中占约 475–530 s，其中用例提取串行约 240 s，ill-typed 用例逐个构建约 70 s。把提取放到少量工作进程上并行，把 ill-typed 构建合成一次 Lake 调用，可以缩短这一段而不改变任何用例的判定。

### 现状

均为 casxi-cas `bac5410`：`qualify_into`（`xtask/src/formal/qualify.rs:254-458`）在 `:272-333` 逐个用例串行：提取到 `directory/cases/<name>`，所有用例共用 `artifacts/formal/cargo-target/qualification`（`qualify.rs:284`），比较，装入同一个 stage；之后在 `:343-364` 逐个构建 ill-typed 用例，每例一次 `lean::build`（日志 `ill-typed-<name>.log`，`bac5410` 上 10 例）。每例的计数来自 `case_errors`（`:151-158`）与 `errors_in`（`:162-166`）。

### 改动范围

- 只把 `extract::extract` 放到 K 个工作进程上（K 不超过 3），沿用 `process::hash_inventory`（`process.rs:140` 起）的有界队列写法，按用例下标收集结果；每个工作进程用自己的 `artifacts/formal/cargo-target/qualification-<k>`。比较、装入 stage、各列表与失败仍按用例次序串行处理，收据次序不变。
- 每个提取记录增加 `cargo_target`（目标与资格回归都写，增量字段）。
- ill-typed 用例在一次 `lean::build` 中按用例次序构建；逐例要求：本例的错误非空、错误都在其记录的文件中、Lake 的作业列表中本例的模块失败（`lean::job_line` 改为模块内可见）；整体要求 Lake 状态为 1，且 ill-typed 用例目录以外没有 `error:` 或 `warning:`。记录一条命令与逐例的计数。
- 文档：casxi-cas `docs/formal-verification.md` “Code shapes” 的开头（`:649-660`）写明 ill-typed 用例一起构建、每例须在其记录的文件中失败；收据一段写 `lean.ill_typed_builds` 的新形状；`qualify.rs` 的模块文档。

### 语义与判定的变化

每个用例的预期与判定不变；ill-typed 用例的要求更细（还要求本例模块在作业列表中失败），没有放宽。收据中 `lean.ill_typed_builds` 由 N 条命令记录变为 1 条加逐例计数，这是形状的变化，执行记录写明。

### 风险与对策

- 资格回归期间并发的 Charon 与 Aeneas 增加 CPU 与内存：K 不超过 3，运行时记录 swap。
- 新的工作进程目录第一次冷编译依赖：只影响第一次。
- 合并构建的逐例计数须与分别构建相同：Lake 会继续构建互不依赖的失败，各用例在不相交的命名空间；用上一次分别构建的计数核对。
- A5 与 B4 都想藏起资格回归的时间，不能相加：总体估计中只算一次。

### 验证方法与通过标准

与同树的基线（见 [比较的基线](#完整检查的策略)）按 [比较口径](#完整检查的策略) 比较资格回归记录：`cases[*]` 的次序、`generated_sha256`、诊断、外部项、`loop_sources`、`differences` 与 `matches_expectation` 相同，命令的秒数与路径、`llbc_sha256` 与日志摘要可以不同；`lean.build` 的命令与状态相同；10 例 ill-typed 用例的 `type_errors` 与 `type_errors_in_file` 与分别构建时相同；状态 `QUALIFIED`。`formal qualify` 连跑两次结果相同；在 scratch 分支上把一例 ill-typed 用例改成能通过，资格回归只因这一例失败。

### 预计收益

估计 150–270 s（第一轮报告按 F05 负载：提取 240 s，最大的用例约 53 s 在关键路径上，ill-typed 约 70 s）。分项是测得的，节省是估计。

### 依赖与顺序

第二批第一段，在 A3 之后（提取错误改为逐例失败依赖 A3）。

### 完成标准

第二批的 PR 合并，顶端完整检查中资格回归满足上述比较；执行记录写明收据形状的变化。

## A6：Charon 提取关闭增量编译

### 目标与理由

Charon 用 dev profile 编译整个 crate，增量编译开着；每个变异的包路径都是新的，在共用的 `cargo-target/targets` 中留下新的增量会话。第一轮清理时 Charon 的 `cargo-target` 约 99 GiB。关闭增量编译主要省磁盘，时间效果不确定。

### 现状

均为 casxi-cas `bac5410`：`Tools::environment()`（`xtask/src/formal/toolchain.rs:96-120`）构造清空后的环境，也供每次 Lake 调用使用；`extract` 复制它并加 `CARGO_TARGET_DIR`（`extract.rs:196-200`，`:198`），同一环境传给 Charon 与 Aeneas。根 `Cargo.toml` 没有 `[profile.dev]` 的增量设置，只有 `[profile.dev.package.xtask]`。目标与变异的 Charon 目录是 `artifacts/formal/cargo-target/targets`（`run.rs:321`），资格回归另用一个（`qualify.rs:284`）。

### 改动范围

在 `extract.rs` 设 `CARGO_TARGET_DIR` 处另设 `CARGO_INCREMENTAL=0`，不放进 `Tools::environment()`（以免进入 Lake 的环境）；可选地在提取记录中写出提取环境的变量名（不写 `HOME`、`TMPDIR` 的值）。文档：casxi-cas `docs/formal-verification.md` 工具一节（`:64-66`）或可信边界中 Charon 一行加一句“Charon 的 Cargo 构建不使用增量编译”。

### 语义与判定的变化

只改变编译方式；LLBC 与生成定义不应依赖增量与否，以摘要证明。判定不变，门不变弱。

### 风险与对策

- 被编译 crate 的代码生成单元由 256 变为 16（Charon 仍做代码生成），净时间可能变慢：E4 实测，变慢超过收益时只保留磁盘方面的理由或撤回。
- 资格回归共用 `extract()`：一并比较资格用例。

### 验证方法与通过标准

- E4：对几个变异的提取交替计时，并测每个变异使 Cargo 目标目录增长多少。
- 第二批顶端的完整检查：与基线相比，全部目标与翻译成功的资格用例的 `generated_sha256` 相同，结论全部相同，其余按比较口径相同。变异的生成定义与第一批保留的 SHA-256 清单相同（C5-1a 之前收据中没有逐变异的摘要）；第二批的起点与第一批不同树时，按 [跨树的比较](#完整检查的策略) 只要求关键输入不变的变异相同。
- 第一批之后的合并新增或改动的目标与变异（按跨树的比较的关键输入判断）没有保留的数据：在第二批的起点上各做一次关闭与开启增量编译的提取，生成定义逐字节相同。`llbc_sha256` 每次运行都不同，同一 checkout 中也是（`u4-cache-impact.md`：相同输入的 39 对全部不同，其中 32 对在同一个 checkout 中），不作比较。

### 预计收益

时间未测，估计 0–200 s，也可能为负；磁盘每个变异约少 150–240 MB，每次门运行约少 30–50 GB（估计）。

### 依赖与顺序

第二批第二段，在 A5 之后；与 A4 都改提取，先后不影响结果。

### 完成标准

第二批的 PR 合并；E4 的数字与顶端检查的比较写入执行记录。

## B1：慢测试只在 release 中运行，栈深测试留在 debug

### 目标与理由

`--slow` 让 debug 与 release 都跑 31 个 `#[ignore]` 慢测试，debug 下这些大规模扫描很慢。负责人决定只在 release 中跑（2026-10-26 决定 4（检查加速）），8,191 层深的栈测试仍在 debug 中跑，作为单独一步并核对它确实运行（2026-10-27 决定 11（检查加速））。

### 现状

- casxi-cas `bac5410`：`xtask/src/check.rs:19-109` 定义各步，`:44-47` 在 `slow` 时给 debug 与 release 测试都加 `-- --include-ignored`；`:111-157` 按次序运行，第一个失败即停止。
- 栈测试是 `tests/environment/collections.rs:1863-1864` 的 `collections::resources::repeated_definitions_nest_lists_to_the_default_node_budget`（`#[ignore = "8,191 definitions copy a growing value, quadratic in the depth"]`），栈大小 `STACK` 在 `:1676`，按 debug 构建的帧大小标定（`:1671-1675` 的注释）；它对应集合值契约的测试义务：小的固定栈上嵌套到默认节点预算。debug 帧更大，是严格的一侧。
- `bac5410` 上 `#[ignore]` 共 31 个（`git grep`），`src/` 中 `debug_assert` 共 34 处。
- 耗时：`f83e1ae` 上 debug 测试 484 s（lib 二进制 388 s），release 247 s；F05 基线 631 s；`284edf4` 上 612 s。

### 改动范围

- `check.rs`：debug 测试不再加 `--include-ignored`，release 保留；`slow` 时在 debug 测试之后加一步 `test-debug-stack`：`cargo test --locked --workspace --test environment -- --ignored --exact collections::resources::repeated_definitions_nest_lists_to_the_default_node_budget`（与 debug 测试同 profile、同包选择，不重新编译）；这一步之后要求日志含 `test result: ok. 1 passed;`，否则失败并提示“the debug stack test did not run”（防止测试改名后过滤器匹配 0 项仍通过）。为 `steps(true, …)`、`steps(false, …)` 与这一核对加单元测试。带证明门的慢检查由九步变为十步。
- casxi-cas 文档：`docs/conventions/testing.md:28` 与 `:139`、`CONTRIBUTING.md:16-17`、`README.md:194`、`docs/validation.md:6` 改为慢测试在 release 中运行，依赖 debug 栈帧的测试另在 debug 中按名运行。同一段另改 casxi-cas `AGENTS.md:12` 与 `CONTRIBUTING.md:13-21` 中完整检查的时机（迭代用 `--skip-formal` 与 `--target`，完整检查只在要合并的已评审 head 上运行，见 [完整检查的节奏与合并列车](#完整检查的节奏与合并列车)），`CONTRIBUTING.md` 本来就在这一段修改。
- 本仓库：[测试约定](../../../docs/governance/cas-documentation-and-testing.md#确定性与资源) 的慢测试一条已在本分支补充这一分工（用“可以只在 release 中运行……须另在 debug 中按名运行”的写法，B1 落地前后都成立）。第一轮记录“debug 会少 30 项”是当时的估计，不改；以后的记录把 debug 与 release 分开写，例如 `284edf4` 这样的树为“debug 1,435 项（另 31 项标为 ignored）、debug 栈深测试 1 项、release 1,466 项（含 31 项慢测试）”，即 debug 实际少跑 30 项。

### 语义与判定的变化

`--slow` 仍运行每一个慢测试（在 release 中），所以 [2026-10-19 记录](2026-10-19-rewriting-collections-binary64-contracts.md#用户决定) 的第 18 项流程安排与测试约定的慢测试一条仍然满足。代价是：这些大规模扫描不再在 debug 中检查 `debug_assert`（`src/` 34 处，以及依赖中 dev 构建的断言）；release 仍开 `overflow-checks`；默认的 debug 测试预计仍到达这些断言，只是不在大规模输入上（未做覆盖率测量，`u2-check-tests.md` 第 2.5 节）。这是 debug 覆盖的减少，负责人已接受；栈深测试留在 debug，契约要求的严格一侧不变。

### 风险与对策

- 只在 debug 中出现的缺陷在大规模扫描中漏检：接受；`opt-level = 1` 的测试 profile 作为以后的对照实验。
- 栈测试改名或移动：“1 passed”的核对使检查失败。
- 记录中的测试计数与步数改变：执行记录写明。

### 验证方法与通过标准

单元测试通过；第二批顶端的慢检查中，`test-debug` 为 N−31 项通过加 31 项 ignored，`test-debug-stack` 为 1 项通过，`test-release` 为 N 项（含 31 项慢测试），其余步骤与不带 `--slow` 的检查不变；按 `284edf4` 的树，N 为 1,466。

### 预计收益

估计在 `f83e1ae` 的负载下约 300 s，在 F05 的负载下约 400 s，负载重时可达约 1,150 s（依据测得的测试耗时：带 `--slow` 的 debug lib 388–514 s，不带时 107–120 s，加上 `linear_algebra` 约 18 s，减去栈测试约 20 s）。release 不变。

### 依赖与顺序

第二批第三段；与证明门无关。B2、B3 在其后改同一个文件。

### 完成标准

第二批的 PR 合并；上述计数写入执行记录；casxi-cas 文档更新。cas/0.5/F11/T01 与 cas/0.5/V00/T03 的状态不变，F11/T01 的计划行（“依次运行”）是已完成的成果，不改写。

## A4：Aeneas 的顺序模式

### 目标与理由

Aeneas 默认开线程池，在共用的机器上耗时随负载大幅波动。第一轮的 E3 测得顺序模式在三个目标上输出逐字节相同，在两个大目标上快 2.4–3.5 倍（`univariate-arithmetic` 中位 44.41 s 对 12.53 s），在负载下也稳定。唯一的障碍是资格用例 `registry-str-names` 在顺序模式下少两行预期诊断；负责人决定启用并改预期（2026-10-26 决定 1（检查加速））。

### 现状

均为 casxi-cas `bac5410`：Aeneas 的参数在 `xtask/src/formal/extract.rs:253-273` 构造（`-backend lean -namespace CasxiGen.<M> -split-files -subdir <dir> -emit-json -no-progress-bar -dest <out> <llbc>`），同一函数服务目标、变异与资格回归。`verification/qualification/cases.json:863-877` 的 `registry-str-names` 预期 4 行诊断，其中 `[Error] Unreachable` 与 `evaluate` 的 “Could not translate the body …” 两行在顺序模式下不出现：Aeneas 在翻译 `lookup` 时抛出异常，不再走到 `evaluate`。第一轮的预检重做了 468 次提取：生成文件 1,823 个全部相同，只有 3 个资格用例的日志不同，其中只有 `registry-str-names` 的诊断不同。

### 改动范围

- `extract.rs` 在 `-no-progress-bar`（`:265`）之后加 `-sequential`。
- `cases.json` 删去 `registry-str-names` 的上述两行，保留另两行；`expect: "rejected"` 与空的外部项不变。`compare`（`qualify.rs:200-251`）两边排序，次序无关。
- 文档：casxi-cas `docs/formal-verification.md` 工具一节（`:36-72`）加一句：提取以顺序模式运行 Aeneas，资格回归记录的诊断是这一模式的输出；代码形状表中“Aeneas 也以内部异常停止”的一行（`:703`）仍然成立。
- 收据：每个提取记录的 Aeneas 命令多 `-sequential`；三个例外用例与两个日志次序不同的用例的 Aeneas 日志内容改变（日志摘要本来每次运行都因计时而不同，按比较口径不作比较），秒数下降；`registry-str-names` 的诊断由 4 行变为 2 行；`cases.json` 与 `extract.rs` 的输入摘要改变。`llbc_sha256` 之外的提取结果、各用例的其余诊断、`matches_expectation` 与全部结论不变。

### 语义与判定的变化

生成定义不变，所以证明对象不变。资格回归对 `registry-str-names` 的预期变窄（2 行而不是 4 行）：这是负责人对资格预期的决定，用例仍要求 Aeneas 以内部错误拒绝该形状；少掉的两行是并行模式下另一个工作线程继续报告的副产物。没有放宽“拒绝”的要求。

### 风险与对策

- `bac5410` 新增的 8 例资格用例没有做过顺序模式的预检，其中 `generic-into-iterator-loop`、`moving-if-join` 与 `unwrap-in-loop` 是带异常诊断的拒绝，顺序模式下也可能更早停止：先重做预检，`registry-str-names` 以外有任何差异就停下，请负责人决定。
- PR #60 新增的目标代码（扩充的 `univariate-arithmetic` 与 `prime-field` 的计费部分）没有预检：同上，预检含全部 12 个目标与一组变异。
- Charon 的 `-Zthreads` 与 `LEAN_NUM_THREADS` 不在本项范围（未测）。

### 验证方法与通过标准

1. 在第一批保留的 LLBC 上（见 [批次与分支叠放](#批次与分支叠放)）重跑 `a4/bin/drive.py` 与 `compare.py`（1 个槽，几分钟）：第一批的树上的 108 例资格用例、12 个目标与一组变异（含若干 `univariate-arithmetic` 的变异），生成文件逐字节相同，诊断除 `registry-str-names` 外相同。第一批之后的合并新增或改动的资格用例、目标与变异（按 [跨树的比较](#完整检查的策略) 的关键输入判断）没有保留的 LLBC：在第二批的起点上先用 Charon 重新提取，再以默认模式与顺序模式运行 Aeneas，按同一标准比较；它们的诊断若有 `registry-str-names` 以外的差异，同样停下请负责人决定。
2. `formal qualify` 为 `QUALIFIED`。
3. 第二批顶端的完整检查：与基线相比，全部目标与翻译成功的用例的 `generated_sha256` 相同，用例除 `registry-str-names` 的诊断外相同，全部结论相同（第一批的树上为 241 个变异）；变异的生成定义与第一批保留的 SHA-256 清单比较（收据中尚无逐变异的摘要），按 [跨树的比较](#完整检查的策略) 限定；其余按比较口径相同。

### 预计收益

未测。第一轮报告按 F05 负载估计 0–2,500 s，第一轮记录估计“数百到上千秒”；E3 测得的是两个大目标上单次 Aeneas 快 2.4–3.5 倍，`f83e1ae` 门运行中包含 Aeneas 的准备部分共 3,476 s，Aeneas 本身没有单独计时。它同时缩小 A7 的上限。

### 依赖与顺序

第二批最后一段：要用第一批的 LLBC 做预检，并修改 `cases.json`。与 F01–F03 会话对 `cases.json` 的修改按合并先后变基。

### 完成标准

预检没有意外差异（或负责人已对差异作出决定）；第二批的 PR 合并，顶端检查满足上述比较；执行记录写明预检与收据的变化，并说明第一轮待决问题 1 已决定并落地。

## `heavy.sh` 的改造

### 目标与理由

项目组的重任务锁有竞态，槽数由每个调用者自己定，没有次序，管不到 casxi-system 与直接运行的 cargo 和 lake。负责人决定先修竞态与槽数的一致，再加按阶段占槽、低优先级、casxi-system 与直接运行的工具纳入锁、按 swap 的内存准入（2026-10-26 决定 2（检查加速）），并定下低优先级的方式、`--front`、写进项目组 `AGENTS.md` 与短任务槽（2026-10-27 决定 10（检查加速））。它不直接缩短单次检查，而是减少争用、防止两个任务挤进同一个槽，并为第三批的多工作进程提供按阶段占槽。

### 现状

`artifacts/casxi-cas/locks/heavy.sh`（835 字节，2026-10-17，SHA-256 `4c5a07a90b040926855f9b366090809d82265c2adc41937160041eec61876549`，不在 Git 中）：

- `heavy.sh:5-6` 固定锁目录，`N=${HEAVY_SLOTS:-3}` 由每个调用者自己取。
- `heavy.sh:10-12` 回收过期槽是“先查后删”：两个等待者可能拿到同一个槽。调研用私有副本复现了这一点（`plan2/scripts/u5/legacy_race.sh`，在检查与删除之间插入 1 s）：两个等待者都打印取得槽 1，任务完全重叠。
- `:11-12` 只用 `kill -0` 判断存活：PID 被复用时，一个死去的持有者会一直“占着”槽。
- 没有次序：每 20 s（`:22`）按槽号轮询，新来者可能抢在等了几小时的任务之前；需要多个槽的请求不存在。F04–F06 会话记录过重写引擎的提取排队两小时没有取得槽（[记录](2026-10-25-f04-f06-t01.md)）。
- `:16` 的 `trap` 在 bash 中要等前台子进程结束才处理 TERM；`kill` 包装进程既停不了任务也不释放槽。
- 规则只在一条记忆与交接中；casxi-system 的会话在三个槽都被占时于锁外运行短检查与双跑，第一轮完整检查后还看到两个运行了 24 分钟的 casxi-system `xtask record` 进程不在锁下。
- 机器上没有 `flock(1)` 与 `setsid`；`/usr/bin/perl`（核心模块含 `flock`、`POSIX`、`JSON::PP`）、`taskpolicy`、`memory_pressure`、`vm_stat` 都在。

### 改动范围

以调研原型 `plan2/scripts/u5/heavy-v2/heavy.sh`（perl，512 行）为基础，经独立审查后安装。分两步：

- **H1：竞态与槽数一致**（2026-10-26 决定 2（检查加速） 的“先修”）。存活由内核锁判断：每个持有者在 `leases/<id>.lock` 上持有 flock，并由任务继承，持有者死去即刻可知，与 PID 无关；所有状态变化在 `state.lock` 下进行；槽数只在 `heavy.conf` 中设，`HEAVY_SLOTS` 被忽略并警告；等待者按票号严格先来先服务，`--need K` 请求多个槽而不会饿死；信号转发给任务，槽在任务退出时释放；`slot-<i>/` 目录保留 v1 的视图与 stderr 的“slot N acquired”一行，现有的采样脚本与记录写法不变。
- **H2：其余功能**。按阶段占槽：包装进程向任务导出 `HEAVY_LEASE_DIR`，任务写 `want`、包装进程写 `granted`，有人排队时收回额外的槽而不抢占；低优先级用 `taskpolicy -c utility`（`--low`，或按 `heavy.conf` 中的正则自动作用于 `formal run … --target` 与直接的 `charon`、`aeneas`），`heavy.conf` 写 `low_mode = utility`，原型还接受的 `background` 与 `nice` 在安装前删去（2026-10-27 决定 10（检查加速）不用它们）；`--front` 只给已评审、下一个要合并的 head 的完整检查，排在其余任务之前，其余严格先来先服务；另设 1 个短任务槽（`--short`），按同一决定只给 casxi-system 的短任务（几分钟内结束），超过 900 s 记日志；原型的短任务槽对任何短任务开放，安装前改为只接受工作目录在 casxi-system 的 checkout 或工作树之下的请求；第二个及以后的并发租约按内存压力级别、swap 已用量与换出速率准入；事件日志 `log/heavy-YYYY-MM.jsonl` 与 `--status`、`--check`。原型已含这些功能，H2 主要是改 `heavy.conf` 与写规则，具体以评审后的实现为准。
- **部署**：先写 `heavy.conf`；确认没有 v1 的等待者（v1 持有者可以继续运行，v2 尊重其目录）；复制为临时文件、`perl -c`、核对与评审版本的 SHA-256、保留 `heavy-v1.sh` 回退副本后以 `mv` 原子替换；以后改 `heavy.conf` 也只用替换，不原地编辑。回退是把 `heavy-v1.sh` 移回。
- **规则**：项目组 `/Volumes/Repository/projects/calculator/AGENTS.md` 增加“重任务”一节（2026-10-27 决定 10（检查加速）），内容按 `u5-heavy-lock.md` 第 3.8 节的草稿：三个仓库的重任务一律经 `heavy.sh`（列出 cargo 构建测试与 Clippy、`lake` 与 `lean`、Charon 与 Aeneas、casxi-cas 的 `formal run` 与 `formal qualify`、casxi-system 的 `xtask suite`、`xtask record`、镜像与 sysroot 构建、形式化与功能门、Python 主机测试），不需要锁的列出，槽数只在 `heavy.conf`，短任务用 `--short`，`--front` 的用途，`--status` 与不删除锁目录下的文件。该文件不在 Git 中，安装 v2 时写入；记忆 `heavy-jobs-lock` 由主会话更新（含第一轮报告指出的“全量检查约 70 分钟”与实测不符）。第四批合并时这一节加一句：casxi-cas 的完整检查设 `CASXI_CAS_FORMAL_CACHE`；第五批合并时再加 V4 期间的一句：每次合并在合并的 head 上先带复用、再不复用各跑一次完整检查，以不复用的为证据，迭代运行不设复用库，V4 齐全时删去（均见 [与 F01–F03 会话的协调](#与-f01f03-会话的协调)）。
- **casxi-cas**：门从不调用 `heavy.sh`；第三批若使用 `HEAVY_LEASE_DIR`，只读文件协议，未设置时按静态的工作进程数，casxi-cas 的文档写一段“可选的本地调度钩子，不改变任何结果”。
- **本仓库**：执行记录写新旧 SHA-256、回退副本与测试结果。脚本目前没有版本化的位置（本仓库 `scripts/` 只放文档检查），见 [未决事项](#未决事项)。

### 语义与判定的变化

只改变调度，判定的规则不变：工具的环境由 `run_logged` 清空后重建，看不到租约变量；工作进程数与槽事件只影响时间，不进入带摘要的收据字段；C5 的键也不含它们。唯一会改变结果的是低优先级与 A3 时限的组合：`utility` 下争用时一个任务只得到约 0.03 的 CPU 份额，Charon 或 Aeneas 可能超过 A3 的 30 min 时限而成为工具失败。这是安全的方向（工具失败不是证据，也不进入复用），对策见下文风险；低优先级只自动作用于目标运行与试提取，它们不是合并证据。

### 风险与对策

- 原型未经审查：独立审查，并对要安装的那一个文件跑完整的测试套件。
- 部署时有 v1 的进程：按上述前提与次序；v1 与 v1 之间原有的竞态在最后一个 v1 进程结束前仍存在。
- 租约随任务继承，泄漏的子进程会一直占着槽：这是如实计数，`--status` 可见；是否改为只由包装进程持有，见未决事项。
- 严格先来先服务时，需要多个槽的队首任务会让空闲的槽等待：不做回填，因为任务时长未知。
- `utility` 对 I/O 的影响未测：安装后跑一次真实的单目标运行测量。
- `want` 文件可被本机任何进程写：与今天的槽目录同一信任级别。
- 阈值是初值：一周后按日志校准。
- 低优先级运行触发 A3 的时限：结果是工具失败（安全）；以正常优先级重跑；A3 的时限取值（未决事项 2）考虑这一点，必要时对低优先级运行放宽。

### 验证方法与通过标准

原型的测试套件 17 个测试函数、49 项检查已在调研中通过（约 80 s），包括 8 个任务在 2 个槽下最多重叠 2 个、先来先服务与多槽请求不饿死、包装进程或等待者被 `kill -9` 后的回收、40 与 30 个任务且包装进程被随机 `kill -9` 时重叠不超过槽数的压力测试、槽数在线修改、`HEAVY_SLOTS` 被忽略、嵌套调用、与 v1 共存、内存准入、按阶段增减槽、低优先级、短任务槽、v1 持有唯一的槽时安装 v2、日志格式。安装前对评审后的文件重跑全部测试；安装后 `--check` 与 `--status` 正常，第一批真实任务的取得、释放与日志正确；一次 `utility` 下的单目标运行，记录耗时与 I/O。低优先级的实测（调研中，perl 忙循环）：`taskpolicy -c utility` 空闲时不损失吞吐，与 8 个默认进程争用时只得到约 0.03 的份额；`nice -n 10` 与 `-n 20` 份额不变（约 0.5），没有作用；`taskpolicy -b` 即使空闲也只有默认吞吐的 0.29–0.30。

原型的测试套件没有 `--front` 的测试，`low_mode` 也接受 `utility` 以外的取值，短任务槽对任何任务开放。安装前补测试并作为通过标准：`t_front`（`--front` 的票排在先来的普通票之前，`--front` 票之间先来先服务，其余票的相对次序不变）；`heavy.conf` 的 `low_mode` 只接受 `utility`；`--short` 拒绝工作目录不在 casxi-system 之下的请求。安装后的 `utility` 单目标运行：结论与正常优先级的同一运行相同、没有工具失败，在没有其他重任务时耗时不超过正常优先级的 1.1 倍（调研中 `utility` 空闲时不损失吞吐），争用下的耗时与 I/O 写入执行记录。

### 预计收益

不直接缩短单次检查，没有可加的秒数。依据：第一轮报告的回归中，每多一个并发重任务，每个变异约多 25.5 s（95% 置信区间 9.7–41.3 s）；全程独占估计能使门省 5,400–7,200 s，但整机吞吐降低 31–41%，负责人没有选择独占。改造的收益是不再重复发放同一个槽、低优先级任务几乎不拖慢完整检查、排队有序，以及为第三批提供按阶段占槽。

### 依赖与顺序

与 casxi-cas 无代码依赖，可与第一、二批并行；H1 必须在第三批启用 2 个以上工作进程之前安装，H2 的按阶段占槽与内存准入最好也在那之前启用。`--front` 在 H2 之后即可用于下一个要合并的完整检查。

### 完成标准

v2 经独立审查、测试通过后安装；`heavy.conf` 写定；项目组 `AGENTS.md` 有“重任务”一节；执行记录写明新旧 SHA-256、回退副本、测试与安装后的核对；记忆由主会话更新。

## A7、A8：目标内两段流水与有界的工作进程池

### 目标与理由

第一轮之后，门的大头仍是变异阶段（`f83e1ae` 上 9,480 s）：每个变异串行地准备（复制包、Charon、Aeneas、stage、种子克隆）再构建。A7 在构建第 i 个变异时准备第 i+1 个；A8 用 W 个工作进程同时处理不同的目标。两者都不改变每个变异的步骤与判定。A8 的工作单位（一个目标的基础轮加全部变异）也是 C5 的复用单位，它给每个工作进程一个运行内的 Charon 目录，C5 的不复用运行需要这一点。

### 现状

均为 casxi-cas `bac5410`：变异循环 `run.rs:720-802`：每个变异 `copy_package`（`:445`）、读改写变异文件、`prepare`（`:304` 起，Charon 目录 `:321`）、`seed_from`、`lean::build`、`verdict`、记失败与结果；循环之后复查种子（`:804`）。目标循环在 `gate` 的 `:873-887`，前提比较 `premises::gate_checks` 在 `:889-894` 需要两侧的输出。后端克隆每次运行一个（`:847`），链接进每个 stage；Lake 运行中会往后端写（第一轮观察到 `.git/index` 与 Mathlib 的 `.hash`）。失败与结果按执行次序追加；前提项输出放在 `run_target` 填写的 `terms` 映射中。`hash_inventory` 每次用 min(核数, 16) 个线程（`process.rs:148-150`）；`TMPDIR` 继承自父进程（`toolchain.rs:134-138`）；Lake 4.31 没有 `--jobs`，每次构建用满全部核。`f83e1ae` 上各目标的变异阶段 73–2,257 s，`univariate-arithmetic` 现有 62 个变异，按今天每个变异的成本约 3,570 s，是 A8 的下限。

### 改动范围

- **A7**：一个作用域线程准备第 i+1 个变异，主线程构建第 i 个，交接深度为 1；准备的结果（就绪、替换次数错误或提取失败）由主线程按变异次序记失败与结果，收据次序不变；同一时刻最多一个 Charon、一个 Lake 构建，不需要新的共享资源；种子复查仍在最后一个构建之后。
- **A8**：`--jobs W` 或 `CASXI_CAS_FORMAL_JOBS`，默认 1（行为与今天逐字节相同），写入收据的 `jobs`；工作单位是一个目标（基础轮加全部变异），长的先跑；每个工作进程有自己的后端克隆与全新的 Charon 目录（不克隆现有的大目录）；每个单位返回记录、失败与前提项输出，`gate` 按登记次序合并（资格回归、规格、目标、前提、STALE、工具）；可选的运行内 `TMPDIR`（改变工具环境，须过资格回归）；哈希线程按 核数/W 封顶；读 `HEAVY_LEASE_DIR` 按 `granted` 启动额外的单位；每个单位开始前可做 swap 准入；进度行加工作进程编号。默认的 W 与占槽数随 `heavy.sh` 定（第一轮报告建议 W=2、占 2 个槽，在内存采样与一次逐个比较结论的运行之后启用）。
- **文档**：casxi-cas `docs/formal-verification.md` 命令表（`:79`）加 `--jobs`，收据一段加 `jobs`，`run.rs` 模块文档说明并发；A8 若读 `HEAVY_LEASE_DIR`，在测试约定或 `CONTRIBUTING.md` 写一段可选钩子。变异一段（“对每个变异编辑包的副本、重新提取、构建……”）不用改，每个变异的步骤次序不变。

### 语义与判定的变化

每个变异的步骤与判定完全不变，只改变不同变异、不同目标之间的时间重叠；收据按登记次序合并，W=1 时与今天相同。没有新的共享状态被判定读取，门不变弱。

### 风险与对策

- 内存与 swap（16 GiB，swap 已接近满）：先做 E6，采样 `Spec.Polynomials`、`Binary64` 与资格回归构建的内存峰值；`heavy.sh` 的内存准入与按阶段占槽；默认 W=1，测得之后再提高。
- 争用使实际加速低于理想值：第一轮报告在 A1 之前测得 W=2 约 1.3–1.6 倍、W=3 约 1.5–1.95 倍；Charon 与 Aeneas 本身多线程，A4 可以缓解。
- Lake 与 Lean 线程过多：`LEAN_NUM_THREADS` 是唯一的旋钮，未测。
- 尚未发现的共享状态造成不稳定：运行两次比较确定性。
- 一个工作进程中止须停止其他工作进程并仍写收据：A3 先落地。
- 一个槽承担 W 倍的 CPU：按阶段占槽。

### 验证方法与通过标准

1. W=1 与基线按比较口径相同，另多 `jobs` 字段。
2. W=2 逐个变异比较：`outcome` 与 `failed_theorems` 相同；`targets` 与 `mutants` 的次序相同；`failures` 的次序相同；前提记录相同；种子复查通过；`generated_sha256` 与审计出的公理相同。
3. 运行两次检查确定性，记录平均负载、swap 与槽。
4. 先在 `univariate-arithmetic` 与 `interval-arithmetic`（准备最长）上做 A7 的目标运行 A/B，测变异阶段的墙钟时间。
5. 第三批顶端的完整检查以 W=1 与 W=2 各跑一次（`compare_full.py` 的扩展比较）。

### 预计收益

均为估计。A7：按 `f83e1ae` 的门运行，各目标 min(准备, 构建) 之和约 3,340 s，是理想上限，争用下更少，A4 落地后上限也变小。A8：`bac5410` 上目标工作共约 11,600 s，W=2 的理想总时长约 5,800 s，W=3 约 3,900 s；实际加速约 1.3–1.95 倍。A7 与 A8 的节省不能相加；`univariate-arithmetic` 是下限。

### 依赖与顺序

第三批，在 `declaration_at` 与 A3 之后；W 大于 1 需要 H1 已安装、E6 内存采样；A7 先于 A8。B4 在 A8 的结构上做。

### 完成标准

第三批的 PR 合并；W=1 与 W=2 的比较通过；默认 W 与占槽数经负责人确认后写入执行记录与 `heavy.conf` 的规则。

## B2：证明门与 cargo 步骤并发

### 目标与理由

完整检查中 cargo 各步（`f83e1ae` 上共 757 s）与证明门串行。证明门不读 cargo 的产物（门的输入不含 `target/`），可以在格式与 Clippy 通过后与测试并发运行。

### 现状

均为 casxi-cas `bac5410`：`xtask/src/check.rs:111-157` 逐步运行，每步 `.output()` 收进内存后写成 stdout 接 stderr，第一个非零状态即停止；证明门一步是 `cargo run -p xtask -- formal run`（`:93-107`），要取 `target/debug` 的构建锁；资格回归的模型向量用 `cargo run -p casxi-formal-qualification`（`qualify.rs:573-589`），同在 `target/debug`，输出不记日志；`summary.json`（`check.rs:159-172`）没有版本号，也没有每步的起止时间。

### 改动范围

证明门与文档检查改为直接运行已构建的 `target/debug/xtask`（`current_exe`），不再经 `cargo run`；格式与两次 Clippy 仍按次序先跑；之后证明门与测试线同时开始，各步按固定次序记录；任何一步失败即不再启动新步骤，并杀掉正在运行的步骤的整个进程树（与 A3 共用辅助函数，不另建进程组，Ctrl-C 仍能到达），记为已取消；日志直接写文件（stdout 与 stderr 交错）；`summary.json` 改为 schema 2，每步加开始与结束时间、相对偏移、所在的线、结局（通过、失败、取消）与信号；可选 `--sequential` 恢复今天的次序；模型向量生成器的输出写日志并记秒数。文档：casxi-cas `docs/conventions/testing.md:6-7`、`:12`、`:23-24`、`:26-28`，`CONTRIBUTING.md:13-16`，`docs/formal-verification.md:87`。本仓库 [测试约定](../../../docs/governance/cas-documentation-and-testing.md#唯一的测试框架与入口) 中“依次运行”的写法在记录第三批的本仓库 PR 中修改（与 B2 的合并同步；本分支不改）。

### 语义与判定的变化

证据的规则不变：检查的结果是各步的合取，有任何一步失败或被取消的检查，其中的门收据都不是合并证据，与各步的耗时无关。C5 之后带复用的门可能只要几分钟，会在测试失败之前写出通过的收据并发布条目；条目是门自己执行并通过的结果，可以发布，但这次检查仍不是合并证据。测试失败时若门仍在运行，门被取消，不写收据。门的判定与收据不变。检查摘要的格式与日志中两个流的次序改变，它们不是门的证据。

### 风险与对策

- 内存与 CPU：资格回归、debug 测试（10 个测试线程）与 B3 的 release 链接同时运行；有 `--sequential` 作为内存不足时的退路，`heavy.sh` 在头几分钟多占一个槽或按内存准入选择次序运行。
- 被取消的门留下后端克隆（约 8 GB 的写时复制克隆）：由磁盘清理处理，或由检查删除它取消的那次运行的后端。
- cargo 1.99 的构件锁语义未核实：只影响模型向量那一次 `cargo run` 可能等待多久，不会死锁。
- 被取消的工具须归为工具失败：A3 先落地。

### 验证方法与通过标准

单元测试；第三批顶端的慢检查与 `--sequential` 各一次：各步结果相同，门收据按比较口径相同，摘要为 schema 2；故障注入：让一个测试失败，门被取消且不写收据，检查结果为失败；在终端按 Ctrl-C，所有子进程退出。

### 预计收益

估计：单独做约 500–750 s；B1 与 B3 之后约 150–350 s（第一轮报告）。按调研的拆分，B1 之后 cargo 各步约 460 s，B1 加 B3 之后墙钟约 250–300 s，B2 把这一段藏到门之后，减去重叠期间门变慢的部分。

### 依赖与顺序

第三批，在 A3 之后（杀进程树与失败分类）；与 B3 同改 `check.rs`，一起做。

### 完成标准

第三批的 PR 合并；上述比较与故障注入写入执行记录；本仓库测试约定“依次运行”的写法在记录第三批的本仓库 PR 中同步修改。

## B3：debug 与 release 两条测试线并行

### 目标与理由

debug 与 release 各有自己的 profile 目录与 cargo 锁，可以并行，缩短 cargo 段的墙钟时间。

### 现状

均为 casxi-cas `bac5410`：`check.rs` 中 debug 测试、文档测试、基准构建（dev profile）与文档检查都在 `target/debug`，release 测试在 `target/release`，按次序运行；release profile 为 `lto = "thin"`、`overflow-checks = true`（根 `Cargo.toml:74-76`）。

### 改动范围

用 B2 的分线运行器：D 线为 `test-debug` → `test-debug-stack` → `test-doc` → `build-benches` → `docs`，R 线为 `test-release`；两线重叠时给 R 线 `--jobs K` 封顶（cargo 的 `-j` 不改变代码生成），K 取自内存采样。文档同 B2，另加 `docs/conventions/testing.md:17-19`。cas/0.5/F11/T01 的计划行（“依次运行”）是已完成任务的验收文字，不改。

### 语义与判定的变化

命令、profile 与输出都不变，只改变时间重叠；测试计数与结果相同。

### 风险与对策

- thin LTO 链接 18 个测试二进制时的内存：先采样 `cargo test --release --no-run` 单独与和 debug 测试重叠时的内存，再定 K。
- 对时间敏感的测试：伪终端读取在 120 s 超时，截止与取消测试已写成能容忍负载。
- 临时路径冲突：xtask 的测试按 PID 命名临时目录，`tests/`、`src/`、`examples/` 中没有固定的临时路径。

### 验证方法与通过标准

与 B2 一起：两线的测试计数与结果与次序运行相同；记录两线的墙钟时间与内存峰值。

### 预计收益

估计 100–220 s，B1 之后 100–150 s（第一轮报告）；按调研，B1 之后 D 线约 220 s、R 线约 250 s，次序运行约 470 s，理想并行约 250 s。

### 依赖与顺序

与 B2 同一改动。

### 完成标准

同 B2。

## B4：资格回归、规格与目标的重叠

### 目标与理由

目标不读资格回归的任何产物，资格回归失败也只是加一项工具失败，目标照常运行；两者之间是次序而不是依赖。资格回归与规格放到自己的线程与后端上，可以与目标同时进行。

### 现状

均为 casxi-cas `bac5410`：`gate` 在 `run.rs:845-887` 依次登记、克隆后端（`:847`）、资格回归（`:849`，`f83e1ae` 上约 475 s，`bac5410` 有 108 例，会更长）、规格（`:863`，约 123 s）、目标；资格回归不是 `QUALIFIED` 时加一项工具失败（`:850` 起）。casxi-cas 文档 `docs/formal-verification.md:79` 写“qualification, then every target”，`run.rs:3-4` 的模块文档写“re-qualifies the tools, then …”。

### 改动范围

`gate` 开始时在作用域线程上运行 `qualify_into`，用自己的后端克隆（`backend-qualification`）；规格先在主线程上跑或也给一个克隆；目标在主后端或 A8 的工作进程上跑；在前提比较与结束的快照之前汇合；资格回归的记录与失败插在最前面，保持今天的次序。在 A8 的结构中，资格回归就是一个单独的单位。文档：上述两处改为“与目标同时”。

### 语义与判定的变化

资格回归、规格与目标的判定不变，收据中的次序不变；只改变时间重叠。资格回归失败时目标照常运行，与今天相同；是否改为提前失败是政策变化，不在本项。

### 风险与对策

- 内存峰值：资格回归的主构建与提取和目标构建同时运行；按 E6 与内存准入。
- 多一个后端克隆：写时复制，磁盘增加有限。
- 首批 Lake 并发写 `.git/index` 可能碰上 `index.lock`：失败落在安全一侧（工具失败）。
- 与 A5 藏的是同一段时间：总体估计只算一次。

### 验证方法与通过标准

第三批顶端的完整检查与基线比较：资格回归、规格、目标、结论与前提按比较口径相同，`failures` 的次序相同（在 scratch 分支上注入一个资格回归差异，核对其位置），状态不变。

### 预计收益

估计在 A8 之上再省 200–600 s（第一轮报告）；A1 之后能重叠的主要是资格回归约 475–530 s，减去争用。与 A5 不能相加。

### 依赖与顺序

第三批，在 A8 之后（也可作为 A8 的资格回归单位一起做）；A3 之后。

### 完成标准

第三批的 PR 合并，上述比较通过，执行记录写明。

## C5：证明门的结论复用与按键重跑（cas/0.5/V00/T06）

### 目标与理由

今天每次完整检查对每个目标重新构建、审计与运行全部变异，哪怕大多数目标的输入与上一次合并时逐字节相同。负责人采纳此前不建议的跨运行复用（2026-10-26 决定 6（检查加速））：以完整输入清单的摘要为键，复用先前运行中实际执行并通过的工具输出，只重跑键不命中的单元。选定的设计是一个工具输出的缓存，不是证明产物的缓存：复用 Lean 构建、公理审计、前提项打印、变异构建与资格回归的输出与日志，基础提取、分类、前提比较与全部判定每次重新执行，复用的日志由当前 runner 重新判定。它是 cas/0.5/V00/T06（2026-10-27 决定 9（检查加速）），契约由 [ADR-0014](../../../../docs/decisions/0014-cas-proof-gate-result-reuse.md) 修改。所谓“按影响范围运行”就是键不命中的那些单元：没有任何单元因为某个分析说它不受影响而被跳过。

### 现状

均为 casxi-cas `bac5410`：

- 收据的输入根 `INPUT_ROOTS`（`run.rs:30-37`）为 `src`、`verification`、`xtask/src`、`Cargo.toml`、`Cargo.lock`、`rust-toolchain.toml`；不含 `.cargo/`、`build.rs` 与 `xtask/Cargo.toml`。
- `receipt_problems`（`run.rs:938-990`）要求状态等于 `REQUIRED_TARGETS_VERIFIED`（`:953`）；`run` 在 `status.ends_with("VERIFIED")` 时成功（`:1050`）。宿主 rustc 只记在资格回归的模型检查（`qualify.rs:589`）与检查摘要中，从不比较；`host_matches`（`toolchain.rs:154-165`）只查操作系统种类与架构；工具安装在两次完整哈希之间只重新哈希 4 个关键文件。
- 变异的结果不记提取记录，没有逐变异的生成摘要与命令。
- 每次 Lake 调用都设 `LAKE_ARTIFACT_CACHE=false`（`toolchain.rs:118`）；casxi-cas 文档写明运行不使用运行以外的构建产物（`docs/formal-verification.md:154-158`），“只有新的运行能为改动的源码给出证据”（`:555-558`），`formal impact` 的分类“因此由门重证”（`:913-914`），编辑器构建不是证据（`:936`）。
- 前提：只选了一侧的运行把展开项比较记为 `NOT_COMPARED`（`premises.rs:966-984`），前提项打印文件的源文本由 `premises::terms_source` 生成（`premises.rs:1143-1188`）。
- 历史：#30–#60 共 31 次有门可比的合并中，没有一次合并完全不碰门的输入（整门收据的复用命中 0 次）；按目标与规格的 runner 集合，5 次改动了 runner（#31、#42、#49、#59、#60），按资格回归的 runner 集合（ADR-0014 决策 5）另有只改 `qualify.rs` 的 #52，共 6 次；输入相同时生成定义 24/24 与 53/53 相同，LLBC 摘要 39/39 不同（不能作键）；归档的 121 次 `--target` 运行墙钟共 240,335 s，其中资格回归约 23%。

### 改动范围

设计细节见 `d-cache-final.md`，要点如下。

- **单元与复用的内容**：资格回归（整体）、规格（构建与审计）、每个目标（基础轮连同全部变异，整体复用或整体重跑）。复用时把来源的日志、审计输出、前提项输出、声明范围打印的输出（`declaration-ranges.log`）、种子清单与变异构建日志复制到本次运行目录的 `reused/`，由当前 runner 重新判定（构建状态、审计的公理判定、前提项、按第一批的守卫重新解析声明范围表并重做登记一致性检查、每个变异的 `verdict`、资格用例的各项比较）；声明范围表由证明模块源码与工具链决定，二者都在键中。设计第 4 节的证据清单与第 6.3 节写于第一批之前，没有这一项，由 C5-4 的设计补上。从不复用：有失败的单元、INCONCLUSIVE 或 ACCEPTED 的变异、有证明失败、工具失败或 STALE 的运行中的任何单元、有被杀或超时命令的单元、编辑器构建与 `formal qualify`、LLBC、构建目录、抽查的部分重跑。
- **键**：规范 JSON 清单的 SHA-256。全局分量 G：缓存格式与期限、按单元类别的 runner 集合（`xtask/src/formal/**` 中除 `editor.rs`、`legacy.rs`、`legacy/**`、`qualify.rs` 外的全部，加 `xtask/src/util.rs` 与 `xtask/Cargo.toml`；资格回归另加 `qualify.rs`；由三个守卫测试核对文件分类、模块引用与 `main.rs` 只做分派）、宿主（`rustc -vV`、`cargo -V`、`sw_vers`、`uname -m`）、全部工作区清单、`Cargo.lock`、`rust-toolchain.toml`、`.cargo/` 下的文件、`build.rs`、每个上级目录与 `CARGO_HOME` 中的 Cargo 配置、工具安装的身份与 `verification/toolchain.json`、`verification/tooling/**`、Lake 工程文件、工具环境（除 `TMPDIR`）。目标键 T：登记的投影（不含只影响分类或记录的字段）、变异列表、前提打印源文本的摘要、本次提取并装入 stage 的生成定义的摘要、产生结论的那次构建实际编译的 `Casxi.*` 模块及其源码摘要、每个变异的生成摘要。资格回归键 Q 与规格键 S 另含各自的文件与实际编译的模块。生产源码的改动只经本次重新提取的生成定义影响键。
- **变异的提取身份**：M1，整个 `src/` 与工作区和来源相同，不重新提取，沿用来源的提取记录；M2，否则重新提取，要求生成定义逐字节相同；M3（只看变异所改文件）设计并在影子中测量，默认关闭（负责人决定前不启用）。
- **复用库与发布**：`CASXI_CAS_FORMAL_CACHE` 选定（项目组 `artifacts/casxi-cas/formal-cache`，目录 0700、文件 0600，上限 10 GiB）；只有 `formal run`（含经 `cargo xtask check` 调用）写入，且只有状态为通过的运行发布（设计第 4 节前后不一致，这里取其“何时”一段与第 7 节，见未决事项 7）；收据写出之后、工具安装在 24 h 内完整哈希过，才把单元以原子改名发布；同键不同结论即冲突。条目 7 天后不可复用，`formal cache gc` 回收；`distrusted/` 与 `SUSPENDED` 记录作废与暂停；复用库不是证据，可随时清空。
- **运行方式**：`off`（未设复用库，与今天相同）、`fresh`（不读复用库、完整哈希工具安装、运行内的 Charon 目录，与已有条目比对并发布，满足条件时登记为锚点）、`reuse`（`--reuse`，需有锚点且未暂停）。`--reuse` 被拒绝时运行改为 `fresh` 并记录原因。
- **前提的另一侧**：完整运行总有前提的两侧（本次运行或复用），每个链接都比较。`--target X --reuse` 对与 X 有前提关系的每个另一侧只做提取（不构建）并计算其完整的目标键；只有完整命中（含变异，M1 或 M2）时才用其复用的前提项，否则展开项比较记为 `NOT_COMPARED`，与今天只选一侧的运行相同。属于 C5-4。
- **检测**：复用了目标的运行按种子抽查 1 个（复用超过 6 个时 2 个）复用的目标：基础轮重新构建，2 个变异重新提取并构建；复用的资格回归与规格不抽查（抽查它们的成本等于复用省下的时间），只由不复用运行的影子比对检验。不复用的运行做影子比对（含 M1 的确定性与 M3 的守卫命中）；发布时检查同键冲突。任何不一致在复用的运行中是工具失败，并作废两侧来源、暂停复用；查明原因后以 `formal cache resume --reason` 显式恢复。暂停之后的第一次合并必须不复用，它的基底就是 `main`，这次不复用的完整检查兼作对 `main` 的复核，不为此另在不合并的 head 上跑完整检查（2026-10-26 决定 3（检查加速））；本仓库的执行记录列出上一个锚点以来复用了被作废来源的条目的每次合并，以及这些条目所涉单元在这次检查中的结果（与当时复用的结论不同时按 ADR-0014 的复核条件处理）。抽查、影子比对与同键检查比较的是归一化的单元记录：按 [比较口径](#完整检查的策略) 中须相同的字段比较；可以不同而无须解释的字段（秒数、路径、日志与 LLBC 的摘要、种子清单与模型向量的摘要等），以及目标记录中由登记里不在键内的字段决定的部分（如 `description`、`proves` 与每次重新执行的分类），不比较。设计第 4 节与第 6.5 节没有定义这一归一化；若比较种子清单或模型向量的摘要，每次设了复用库的不复用运行都会记一次不一致而暂停复用，V3 的“0 处不一致”无法达到。
- **锚点**：`anchors.jsonl` 中有一次完整、`fresh`、通过的运行位于 HEAD 的祖先上，距今不超过 7 天，`git rev-list --count --merges <锚点>..HEAD` 不超过 10；否则门不复用。不另设定期运行（默认采纳）。
- **收据 schema 2**（增量）：`mode`、`fresh_conditions`、宿主信息、`cache`（键、锚点、抽查、影子、拒绝原因、发布数）、`reuse`（来源、各类单元的复用与重跑数）、每个单元的 `provenance`、每个目标的 `staged_generated_sha256` 与 `lean_modules`、每个变异的提取记录；`INPUT_ROOTS` 增加 `.cargo`、`build.rs`（缺失也记）与 `xtask/Cargo.toml`。`formal receipt` 对复用的单元逐项核对复制的证据、来源收据、按当前树重算的清单、来源的状态与期限并重新判定；`--require-fresh` 只接受 `fresh` 且全部本次运行的收据。
- **状态**：新增 `REQUIRED_TARGETS_PASSED_WITH_REUSE` 与 `TARGET_PASSED_WITH_REUSE`，既不以 `VERIFIED` 结尾，也不以 `REQUIRED_TARGETS_VERIFIED` 开头，旧代码读到时一律拒绝；`run` 的成功判定改为四个通过状态的显式集合。
- **命令**：`cargo xtask formal plan [--target NAME]... [--deep]`（只读，提取后报告每个单元命中或第一个不同的输入）；`cargo xtask formal cache list|verify|gc|resume`；`cargo xtask check [--reuse | --fresh]`，`summary.json` 增加门的运行方式、状态与收据摘要。
- **步骤**：C5-1a 收据中的事实（约 250 行代码、150 行测试，门的含义不变）；C5-1b 键的计算与守卫测试（约 450 与 350 行，不变）；C5-2 复用库、发布、影子与 `formal plan`（约 650 与 350 行，不变，影子期由此开始）；本仓库的治理修订（本分支）；C5-3 资格回归与规格的复用（约 350 与 250 行，改变含义）；C5-4 目标的复用（约 800 与 450 行，改变含义）；C5-5 可选的 M3 开关与按行号归一化，各需负责人另行决定或新的 ADR。合计约 2,500 行代码与 1,550 行测试，逻辑放在 `formal/cache/`，借 A8 把 `run_target` 拆成准备与验证两半。
- **casxi-cas 文档**（英文，不写编号与决定的来历）：`docs/formal-verification.md` 的命令表（`:79`，新增 `formal plan` 与 `formal cache`）、收据一行（`:80`）、`:87-91`、变异与构建两段、收据一段（`:540-558`，含改写“只有新的运行能给出证据”）、状态表（`:560-566`）、`:568-569`、可信边界新增一行、新的 “Result reuse” 一节、`:913-914`、`:936`；`run.rs` 与 `lean.rs` 的模块文档；`AGENTS.md:12`、`CONTRIBUTING.md:17-19`、`README.md:192-196`。
- **本仓库**：本分支已改契约、规范、计划、状态页与 ADR-0014（见 [范围](#范围)）；以后第四批、第五批各一份执行记录（与其他各批相同，每批一份），cas/0.5/V00/T06 的状态行在 C5-1a 开始时增加；影子期内各次完整检查的影子数字与 V4 期间每对运行的计数写入那次合并的执行记录。

### 语义与判定的变化

- 状态：`REQUIRED_TARGETS_VERIFIED` 只表示全部结果由本次运行产生（任何运行方式）；有复用时为 `REQUIRED_TARGETS_PASSED_WITH_REUSE`，覆盖与检查相同，`reuse` 写明每项与来源。全部不命中的 `reuse` 运行仍为 `REQUIRED_TARGETS_VERIFIED`，与今天的门是同样的证据，但不是锚点，也通不过 `--require-fresh`。
- 合并：带复用的完整检查是合并证据（2026-10-27 决定 8（检查加速）），自 V4 齐全起单独使用；发布候选、复用暂停或作废后的第一次合并、引入复用的合并及其后直到 V4 齐全的各次合并（这期间先带复用再不复用，见 V4），以及改动 runner、工具链、Lake 配置或依赖锁文件的合并，以 `--fresh` 为证据，由执行记录中的 `formal receipt --require-fresh` 核对，这次运行同时成为新的锚点并完整哈希工具安装。这里的 runner 是资格回归的 runner 集合（ADR-0014 决策 5）。其中工具链、Lake 配置、依赖锁文件与目标和规格的 runner 集合的改动使全部键失效，请求复用的运行也全部重跑，但不是锚点，也不完整哈希工具安装；`qualify.rs` 只使资格回归不命中；`check.rs`、`main.rs`、编辑器构建、遗留清单与 `xtask/src` 的其他文件不在任何键中（V2 的“改 `check.rs` 全部命中”），守卫测试核对它们不影响门的结果，它们不是 runner。
- 影响范围：重跑的就是键不命中的单元，由内容比较得出，不依赖基线、作者选择或词法分析；重跑的范围不由作者选择，符合 System 规范“不能只看作者选择的目标或文件”的精神；功能准入的检查另行进行，不由它替代（契约“功能准入”一条）。键的分量中含被触及文件的结果一律重跑；生产源码的改动只经本次重新提取的生成定义影响键：改动生产源码而生成定义不变时，基础轮仍可命中，变异走 M2（重新提取并核对）。这与“生成定义相同即证明义务相同”一致，但不是“改动了输入的结果一律重跑”。
- **门在这里确实变弱，直说如下**：一次带复用的完整门不再对每个目标实际重建与审计，被复用的结论来自至多 7 天前、在别的 head 上、键的各分量逐字节相同的运行（生产源码可以不同，只要本次重新提取的生成定义相同）；M1 下变异不重新提取，复用的资格回归不重新提取其用例，提取的确定性与 M1 的读取范围在这里是假设；键只含先前构建实际编译的 Lean 模块，依赖 Lake 闭包的归纳；工具安装在两次完整摘要之间只快速核对 4 个文件；`TMPDIR` 与其他键以外的输入改变工具输出时，只能由抽查、影子比对或同键冲突发现，在一个锚点窗口内可能影响合并；抽查是抽样，只针对复用的目标，复用的资格回归与规格在两次不复用运行之间不被抽查；影子期只检验第一版键函数；复用库与复制的证据是本机未签名的状态，与收据同一信任级别。CFV-03 不再与 KFV-03 完全同义，CAS 偏离 System 规范“重证全部已登记目标”的要求。负责人接受这些（2026-10-26 决定 6（检查加速）），契约按 ADR-0014 修改，剩余风险见 [负责人接受的剩余风险](#负责人接受的剩余风险)。
- 限定这一削弱的措施：键覆盖设计能列出的全部输入并有逐分量的负例；runner 按单元类别在键中，改动判定或复用逻辑的分支，受影响的单元既不复用，也不为别的 runner 提供条目；只发布状态为通过的运行中实际执行的单元，来源链长度为 1；证据复制到运行目录，`formal receipt` 不依赖复用库；每次运行都有检测，任何不一致即暂停；锚点与条目期限；发布候选不复用；读取路径合并之前先有影子期，上线后到 V4 齐全为止合并仍以不复用的运行为证据。

### 风险与对策

见 [负责人接受的剩余风险](#负责人接受的剩余风险)。实现上的对策：读取路径（C5-3、C5-4）合并之前有只写不读的影子期；引入复用的两次合并本身不复用；上线后到 V4 齐全为止，每次合并在同一 head 上先带复用、再不复用各跑一次，以不复用的为证据，至少 3 次改动类型不同的真实合并合起来覆盖混合的运行、按 M2 命中的变异与一侧复用的前提链接（V4）；磁盘清理的规则增加一句“复用库可以清空；带 `reused/` 的运行目录与其他运行证据一样归档”。

### 验证方法与通过标准

- **V0（已做，离线）**：`d_agree.py` 在归档中找到 119 个基础轮与 586 个变异的可命中项，0 处不一致；生成定义的确定性 24/24 与 53/53；`d_mutant_reach` 中 213 个变异没有一个到达基础翻译之外；`dfinal_sim` 给出下文的节省。限制：归档没有逐变异的提取数据，变异的一致只在 M1 下核对。
- **V1（C5-1a、C5-1b、C5-2）**：扩展的 `compare_full.py` 与上一个 `main` 的基线收据比较，按 [比较口径](#完整检查的策略) 相同，另多新字段。
- **V2（C5-1b、C5-2）**：每个清单分量一个负例或正例（证明模块集合内外的 Lean 文件、`Cargo.lock`、每个工作区清单、`.cargo/config.toml`、上级目录与 `CARGO_HOME` 的配置、出现 `build.rs`、每个 runner 文件、`check.rs` 不变、`qualify.rs` 只变 Q、注入的宿主与操作系统字符串、另一侧的前提登记、`description` 等只影响分类的字段不变、`fails` 与 `find` 变化、`TMPDIR` 不变而 `HOME` 变化）；清点测试：`Stage::create`、`copy_package` 复制与 `qualify_into` 读取的每个文件要么在键中，要么列为排除；`formal plan` 在 scratch 分支上的 7 项检查（改一个证明模块只使其目标不命中、改 `Spec/Context.lean` 使导入它的目标与规格不命中、改 `cases.json` 只使 Q 不命中、改 `lean.rs` 使全部不命中、改 `check.rs` 全部命中、新增被导入的未跟踪 `.lean` 使其目标不命中、改闭包外的 `src/` 文件使基础全部命中而变异走 M2）。
- **V3（影子期，C5-2 之后、C5-3 或 C5-4 合并之前）**：同一键函数下至少 10 次完整检查与 2 周，至少 1,000 个比较过的变异结论与 50 个基础轮，至少 3 类合并（源码加证明、只改规格、只改登记），0 处不一致、0 次同键冲突；每次检查的影子数字写入其执行记录。影子期只在同一 runner 摘要、设了 `CASXI_CAS_FORMAL_CACHE` 的完整检查之间累计（未设时不比对，不计数）：改动 `formal/cache/**` 清零，其他 runner 改动暂停计数。阈值针对 C5-2 的键函数；C5-3、C5-4 的读取代码也在 `formal/cache/` 中，合并时计数清零，读取上线时这一 runner 下的影子比对为零，读取路径由 V4 检验，之后对键计算的改动没有影子期（剩余风险 17）。
- **V4（C5-3、C5-4 的 A/B）**：按 2026-10-26 决定 3（检查加速），只在已评审、下一个要合并的 head 上运行，不为 A/B 在不合并的 head 上另跑完整检查。第五批顶端的不复用完整检查（合并证据，同时登记锚点）之后，在同一 head 上再跑一次 `formal run --reuse`（约 6–8 分钟）：不复用的那次刚为这个 head 发布了每个单元，这次全部按 M1 命中，只是复制证据与重新判定的冒烟测试，不经过 M2、不组装本次运行与复用混合的结果、不使用一侧复用的前提链接，也不从带复用的运行发布，不计入下述合并。自第五批合并起到 V4 齐全为止，casxi-cas 的每一次合并，不论属于哪个会话（第二轮自己的合并止于第五批，所以多半是 F01–F03 会话的，见 [与 F01–F03 会话的协调](#与-f01f03-会话的协调)），都在合并的 head 上先跑 `cargo xtask check --slow --reuse`，读取此前各次合并发布的条目，再在同一 head 上跑 `cargo xtask check --slow --fresh`；以不复用的一次为合并证据，两次都通过且逐项相同才合并。这期间没有只凭带复用的检查合并的情形：2026-10-27 决定 8（检查加速）允许的带复用合并证据在 V4 齐全之后才单独使用，与设计第 19 节“先在接下来的几次真实合并上两种都跑，再切换”一致；代价是这几次合并各多一次带复用的检查。使全部键失效的合并（目标与规格的 runner 集合、工具链、Lake 配置或依赖锁文件的改动）带复用也全部重跑，只跑不复用的一次，不计入 V4。为使带复用的一次读到的确实是此前合并的条目，这期间 casxi-cas 的迭代运行（`formal run --target` 等）不设 `CASXI_CAS_FORMAL_CACHE`：设了复用库的目标运行即使不复用，也会为本 head 改动的目标发布条目（`TARGET_VERIFIED` 是可发布的状态，ADR-0014 决策 3），带复用的一次就会按 M1 命中它们，退化为全部命中。计入 V4 覆盖的复用单元只取来源收据的 `git.head` 为此前某次合并的 head 的单元（执行记录逐个写出；同键结果相同时只保留先写入的条目，所以这些单元多半来自那次合并带复用的一次）；来源 head 不是此前合并的 head 的复用单元（例如本 head 自己的，或本 head 变基之前那次完整检查发布的条目）照常比较，但不计入覆盖。不复用的一次把它执行的每个单元与同键条目比对，其中包括带复用的那次刚发布的本次运行的单元，由此也检验从带复用的运行发布的路径。这些合并中至少 3 次改动类型不同，合起来须包含：至少一次混合的运行（有的目标本次运行、有的复用）、至少一个按 M2 命中的变异（生产源码改了而重新提取的生成定义不变）、至少一个一侧复用而另一侧本次运行的前提链接；3 次之后仍缺某一类时，在以后的合并上照此继续，直到齐全（V4 齐全）。每一对运行记录资格回归、规格、目标与变异各类单元本次运行与复用的个数，变异按 M1 与 M2 命中的个数，抽查的目标与变异，以及两次的耗时。比较：每个结论、`failed_theorems`、公理集合、分类、前提记录与资格结果相同，状态只差 `…_PASSED_WITH_REUSE` 与 `…_VERIFIED`。
- **V5（故障注入）**：改集合内的模块只使该目标不命中；改集合外的 `.lean` 不改变任何目标键；篡改复制的日志被摘要拒绝，`formal cache verify` 报告；篡改条目的结论而不改日志，重新判定不同，得到工具失败、作废与暂停；调用闭包外函数的测试变异在该函数改动后走 M2 并重跑；时钟超过 7 天或锚点过期，运行改为不复用并记录原因；runner 中改一个空白，全部不命中；复用库删除后带复用的收据仍为 CURRENT，复制的文件被改后为 STALE，`--require-fresh` 下失败；两个槽中同时运行同一目标，结果相同时只有一个条目，注入不同结果时两侧作废并暂停；发布期间 `kill -9` 不留下可见的残缺条目；篡改复制的 `declaration-ranges.log` 被摘要拒绝，范围表与登记不一致时为证明失败；`--target prime-field --reuse` 时另一侧 `context-budget` 完整命中则使用其复用的前提项，改动 `context-budget` 的一个变异使其不完整命中时，前提的展开项比较记为 `NOT_COMPARED`。
- **V6（持续）**：每月一行写入本仓库：命中率、省下的秒数、抽查结果、复用库大小；连续一个月净节省低于 10% 时按 ADR-0014 复核。

### 预计收益

均为估计（`dfinal_sim.py` 重放 #30–#60 共 31 次合并，每次合并的检查使用上一次合并发布的条目，按 `f83e1ae` 那次门运行的分段成本加权；目标阶段按今天的权重为 10,292 s）。表中的秒数不是脚本的直接输出：取脚本得出的目标成本节省比例（36.8% 与 38.6%），乘以今天 12 个目标的完整成本 10,292 s，加上资格回归（每次 475 s）与规格（每次 123 s）命中的期望，减去 100–250 s 的抽查，再乘 0.9。脚本本身按每次历史合并当时登记的目标计算成本，原始输出为每次净约 1,654 s（31 次合并，`dfinal_sim-0-30.out`）与约 3,041 s（最近 10 次，`dfinal_sim-0-9.out`），同为估计；换算到今天的目标集合，是因为以后的合并面对的是全部 12 个目标：

| 项 | 全部 31 次合并 | 最近 10 次合并 |
| --- | --- | --- |
| 目标成本省下的比例（M1、M2） | 36.8%，约 3,790 s | 38.6%，约 3,970 s |
| 资格回归命中（每次 475 s） | 13/31，约 199 s | 3/10，约 143 s |
| 规格命中（每次 123 s） | 10/31，约 40 s | 0/10 |
| 抽查的成本 | 约 −100 至 −250 s | 约 −100 至 −250 s |
| 锚点：最坏每十次合并有一次不复用 | 乘 0.9 | 乘 0.9 |
| 每次完整检查净省 | 约 3,450 s（门的 32%、完整检查的 29%） | 约 3,550 s |
| 以后若启用 M3 | 约 4,380 s（40%） | 约 4,400 s |

- 分布是两极的：31 次中 6 次不省目标工作（其中 5 次改了 runner），5 次省九成以上；中值 41.5%。
- 未改动的 head 上证明门重跑：全部命中，只付基础提取（约 217 s）、抽查与开销，约 6–8 分钟，而不是约 3 小时；cargo 各步（`f83e1ae` 上约 757 s）另计。
- `--target` 迭代：资格回归在 73%、规格在 34% 的归档运行中命中，每次约省 370–390 s，约为这些运行总时长的 19%。
- 合并列车的成本约为各成员不命中部分的并集。
- 改动 runner 的合并节省为零，所以 A、B 各批落地期间约为零；第五批合并到 V4 齐全之间，合并以不复用的运行为证据，另多一次带复用的检查，节省为负；按 ADR-0014 对 runner 的界定，只改 `qualify.rs` 的合并也须不复用，模拟仍把这样的 #52 计为目标九成以上命中，估计因此略偏高；A8 之后，`univariate-arithmetic` 不命中时墙钟节省小于机器时间的节省；241 个变异比模拟所用的 213 个多，绝对值约大 10–15%；不复用运行完整哈希 23 GB 工具安装的成本未测。

### 依赖与顺序

最后做（2026-10-26 决定 7（检查加速））。前提：`declaration_at`（复用库只接受修正之后的 runner）、A3（发布条件要用“命令正常退出”，资格回归的提取错误不再中止门，模型向量生成器的环境）、A5、A6、B1、A4（A4 改提取与 `cases.json`，键因此全部不命中一次）、A7、A8（复用单位、运行内的 Charon 目录）、B2–B4，以及 `heavy.sh` 的按阶段占槽与低优先级（`formal plan` 与 `--target` 迭代低优先级运行）。治理修订在 C5-3 之前合并（本分支先行）。设计建议 C5-1a 可与 A4 一起落地以便核对逐变异的摘要；负责人的次序把 C5 放在最后，是否提前见未决事项。

### 完成标准

C5-1a 至 C5-4 都已合并，第四批、第五批的执行记录齐全；V1、V2 与 V5 的测试通过；V3 的影子期达到阈值且没有不一致；V4 齐全：上线后的合并都以不复用的一次为证据，两种运行逐项相同，其中至少 3 次改动类型不同，合起来覆盖了混合的运行、按 M2 命中的变异与一侧复用的前提链接，计入的复用单元的来源 head 都是此前合并的 head（第五批顶端全部命中的那次只是冒烟测试）；键与复用逻辑经独立审查给出 ACCEPT；casxi-cas 文档更新。此时 cas/0.5/V00/T06 可以 COMPLETE（结果按实际证据定为 PASS 或 QUALIFIED），cas/0.5/V00 随之可以重新关闭。M3 与按行号归一化不在 T06 的完成条件内。

## 完整检查的节奏与合并列车

### 目标与理由

第一轮报告统计，2026-10-18 以来归档的 `check --slow` 中有 31,772 s（17%）花在最终没有合并的 head 上：例如 PR #47 在 2.25 小时内跑了 3 次，`field-spec-v2` 的 12,120 s 只因 PR #52 先合并而作废。负责人决定只在已评审、下一个要合并的 head 上启动完整检查，迭代用 `--target` 或 `--skip-formal`，两个以上 PR 同时就绪时试行合并列车（2026-10-26 决定 3（检查加速））；带复用的完整检查也可以作为合并证据（2026-10-27 决定 8（检查加速））。这一项减少的是检查的次数与机器时间，不缩短单次检查。

### 现状

- 规则此前只在一份执行记录与不入库的地方：[2026-10-19 记录](2026-10-19-rewriting-collections-binary64-contracts.md#用户决定) 的第 18 项流程安排（叠放分支顶端的一次完整检查作为合并前的门收据）、代理的记忆备忘（不入库）`stacked-branches-one-pr`（只从顶端开一个 PR，只在顶端跑完整检查）、`merge-own-prs-after-checks`（任何检查失败或被跳过都不合并）与 `heavy-jobs-lock`。
- 本仓库的规范此前没有合并节奏的规则；[CAS 证明驱动开发规范](../../../docs/governance/cas-proof-development.md#准入) 只说没有 CI 不单独阻止合并。
- casxi-cas `AGENTS.md:12`（`bac5410`）写“Before committing, run `cargo xtask check` …”，字面上要求每次提交前跑完整门，与 2026-10-26 决定 3（检查加速） 不符；`CONTRIBUTING.md:13-21` 同样只讲完整检查。

### 改动范围

- **本仓库（本分支）**：规范的“准入”新增“完整门与 System 的差别”“合并到 main 的证据”“合并列车”三条；ADR-0014 的决策 9、10。
- **casxi-cas（第二批的 B1 一段）**：`AGENTS.md:12` 与 `CONTRIBUTING.md:13-21` 用英文写操作规则，不写编号与决定的来历，例如：迭代时运行 `cargo xtask check --skip-formal` 与受影响目标的 `cargo xtask formal run --target NAME`；要合并的已评审 head 运行 `cargo xtask check --slow`；一起就绪的几个已评审分支作为一条分支合并，以其 head 通过的检查为证据。C5-4 时再加 `--reuse` 与 `--fresh` 的说明。
- **`heavy.sh`**：`--front` 只给已评审、下一个要合并的 head 的完整检查（H2）。
- **记忆**：`stacked-branches-one-pr`、`merge-own-prs-after-checks`（“被跳过”与带复用的区别）、`heavy-jobs-lock` 与 `check-speedup-work` 由主会话更新。

### 语义与判定的变化

合并仍由合并树上的一次完整检查约束；节奏与合并列车本身不放宽证据，减少的只是不会合并的 head 上的检查。合并列车作为一个 PR 合并，`main` 上不出现没有收据的合并提交。C5 上线后带复用的合并证据弱于今天，削弱之处与限定见上文 C5 一节与契约的 [结论复用](../../../../docs/architecture/cas-formal-verification.md#结论复用)。

### 风险与对策

- 列车中一个失败会把全部成员挡住一次完整检查的时间（今天约 2.5–3 h）：只把已评审、各自的目标运行已通过的 PR 编入；失败时二分定位，C5 之后二分的运行便宜。
- 成员之间的变基冲突：编入列车之前先在本地合成并跑受影响目标。
- 有人误用 `TARGET_*` 收据合并：执行记录逐次写明收据的状态与运行方式，合并前核对；记忆写明新状态。
- 已评审的 head 在等待期间 `main` 前进：重跑完整检查（V4 齐全之后多为复用）。

### 验证方法与通过标准

每次合并的执行记录写明：检查摘要与门运行的路径和 SHA-256、状态与运行方式、合并提交的树与跑过检查的 head 的树相同、合并树上 `formal receipt` 为 CURRENT；列车另写成员 PR 与顶端 head。按月统计未合并 head 上花掉的检查时间，与第一轮报告的 17% 比较。

### 预计收益

- 机器时间：2026-10-18 至 10-26 归档中 31,772 s 花在未合并的 head 上（测得，历史数据）；之后应接近零。
- 合并列车：#46–#58 期间真正的机会只有 {#52, #53} 与 {#57, #58} 两组，8 天合计约 30,000 s（估计）；#56–#58 实际是依次就绪的。
- 不缩短单次检查的墙钟时间。

### 依赖与顺序

立即生效：第一批已按此执行。`--front` 在 `heavy.sh` H2 之后；带复用的合并证据在 C5-3、C5-4 合并且 V4 齐全之后。

### 完成标准

规范与 ADR-0014 合并（本分支）；casxi-cas 的英文说明随第二批合并；记忆更新；第一次合并列车（若出现）的执行记录写明过程与结果。

## 总体节省估计

除标明“测得”的以外都是估计；各项依据不同的负载与流水线，部分互相重叠，不能简单相加。基准：`f83e1ae` 完整检查 11,704 s（测得，213 个变异）；`284edf4` 9,016 s（测得，241 个变异，负载不同）。

| 项 | 节省（s，每次完整检查） | 来源 | 测得或估计 | 说明 |
| --- | --- | --- | --- | --- |
| `declaration_at` | 0，另增至多约 88 | d1 设计，按审计耗时 87.8 s | 估计上限 | 正确性修正 |
| A3 | 0 | — | — | 并行与复用的前提 |
| A5 | 150–270 | 第一轮报告、u1 | 估计（分项测得） | 与 B4 不可相加 |
| A6 | 0–200，可能为负 | 第一轮报告 | 估计（未测） | 磁盘每次门约少 30–50 GB |
| B1 | 约 300（`f83e1ae` 负载）至约 400（F05 负载），重负载可达约 1,150 | u2 | 估计（依据测得的测试耗时） | 只在 `--slow` |
| A4 | 0–2,500 | 第一轮报告；E3 测得两个大目标上 Aeneas 快 2.4–3.5 倍 | 估计 | 缩小 A7 的上限 |
| `heavy.sh` | 无直接的秒数 | 第一轮报告、u5 | — | 减少争用；独占可省 5,400–7,200 但吞吐降 31–41%，未采用 |
| A7 | 至多约 3,340 | u1 | 估计上限 | 与 A8 不可相加 |
| A8 | 目标工作约 11,600：W=2 理想总时长约 5,800（省约一半），W=3 约 3,900；实际加速 W=2 约 1.3–1.6 倍、W=3 约 1.5–1.95 倍 | u1、第一轮报告 | 估计 | 下限是 `univariate-arithmetic` |
| B2 | 500–750；B1 与 B3 之后 150–350 | 第一轮报告、u2 | 估计 | |
| B3 | 100–220；B1 之后 100–150 | 第一轮报告、u2 | 估计 | |
| B4 | A8 之上 200–600 | 第一轮报告、u1 | 估计 | 与 A5 不可相加 |
| C5 | runner 稳定后净约 3,450–3,550；A、B 各批期间约 0；`--target` 每次约 370–390 | `d-cache-final.md` 第 17 节、`dfinal_sim.py` | 估计（31 次合并的重放比例换算到今天 12 个目标的成本；脚本按历史目标集合的原始平均约 1,654 与 3,041） | 按今天的成本；前面各项落地后绝对值变小 |
| 完整检查的节奏 | 不缩短单次检查；减少的机器时间历史上约 17%（31,772 s） | 第一轮报告 | 测得（历史） | |
| 合并列车 | 不缩短单次检查；8 天约 30,000 s 的机会 | 第一轮报告 | 估计 | |

第一轮报告在 A1、A2 之前做过组合估计；那之后的流水线已经改变，本记录不给组合的总数，各批落地后按完整检查实测。

## 负责人接受的剩余风险

负责人在 2026-10-26 决定 6（检查加速）中概括地接受已知风险。下面的清单是此后完成的设计对这些风险的列举（`d-cache-final.md` 第 16 节），负责人 2026-10-27 回答的问题（决定 8–11）出自同一份设计的第 20 节；ADR-0014 的“契约由此变弱”与契约的“削弱之处”指的就是这一组风险。第 3、4、11、13、14 项按第二轮的复核修正或补充，第 17、18 项是复核新增的：

1. **未知输入**：键没有列出的东西（`sw_vers` 以外的操作系统行为、`env_clear` 之后仍被读取的变量、`TMPDIR`）改变了工具输出。只有影子比对、抽查或同键冲突能发现，所以可能在一个锚点窗口（不超过 7 天、10 次合并）内影响合并，前提是有匹配的条目。
2. **工具对相同输入的不确定性**（Charon、Aeneas、Lean 或 Lake）：在结论、生成定义与 `translation.json` 上至今没有见到，705 个可命中项一致，生成定义 24/24 与 53/53，`translation.json` 250/250；同输入的两次运行中，Lake 构建目录的 `.olean`、`.trace` 与 `setup.json` 字节不同（见上文的比较口径），它们不跨运行使用，也不进入键与比较；若发生，表现为影子不一致或同键冲突。A4 的顺序模式减少 Aeneas 这一份。
3. **不重新提取之处假设了提取的确定性**：M1 下的变异与复用的资格用例。M1 下的变异由抽查的重新提取抽样，并由每次不复用运行的 `m1_shadow` 测量；复用的资格用例只由不复用运行的影子比对检验（设计第 16 节说两者都由抽查抽样，与其第 11 节不符，以第 11 节为准）。
4. **抽查只是抽样，且只针对复用的目标**：只影响少数变异的系统性缺口，可能要到下一次不复用运行的影子比对才被发现；复用的资格回归与规格在两次不复用运行之间不被抽查。
5. **Lake 闭包的归纳**：假设模块解析由 lakefile 中两个前缀不相交的库固定，没有其他包提供 `Casxi.*` 或 `CasxiGen.*`。
6. **工具安装在两次完整哈希之间的完整性**只靠 4 个文件的快速核对，发布前至多 24 h；不复用的运行完整哈希。
7. **复用库是本机未签名的状态**：伪造的条目配上相符的日志能通过重新判定。这与今天收据的信任级别相同；其他 runner 的条目永远不会命中。
8. **SHA-256 的抗碰撞性**是假设，写在可信边界一行中。
9. **复用的结论至多 7 天前**：带复用的收据所约束的合并，携带的是别的 head 上键的各分量逐字节相同的运行的证据（生产源码可以不同，只要本次重新提取的生成定义相同）。
10. **契约偏离**：CFV-03 不再与 KFV-03 完全同义，CAS 偏离 [System 规范](../../../../docs/governance/proof-development.md#功能准入与遗留范围) 中完整 required 门“重证全部已登记目标”的要求。需要独立审查并列入 0.5.0 的发布声明；发布证据本身不复用。
11. **节省有限、来得晚且两极**：改动 runner 的合并须不复用，节省为零：按 ADR-0014 决策 5 的 runner 为 31 次中 6 次（#31、#42、#49、#52、#59、#60，含只改 `qualify.rs` 的 #52），按目标与规格的 runner 集合为 5 次；A、B 各批期间约为零；估计只依据 31 次合并与一次运行的成本（213 个变异，`bac5410` 有 241 个）。
12. **宿主工具链取键**：约每 6 周一个 stable 版本使全部失效一次，完整成本的检查会在难以预料的时候出现。
13. **复杂度**：`formal/cache/` 与 `run.rs` 约 2,500 行代码与 1,550 行测试（设计第 16 节写 1,500，按第 18 节各步相加为 1,550），外加治理工作。
14. **流程**：合并证据的规则依靠门的锚点检查与记录；仍可能有人像今天一样凭 `TARGET_*` 收据合并。记忆须写明新状态。只改 `qualify.rs` 的合并须不复用，但键只使资格回归不命中，这一要求只由执行记录中的 `formal receipt --require-fresh` 核对（见未决事项 7）。
15. **磁盘**：不带克隆归档时，每次带复用的完整运行的归档最多多约 100 MB。
16. **若以后启用 M3**：缺口 G1，即一个所有键之外的文件改动只改变了被变异表达式的名称解析时，旧的 REJECTED 会被沿用。
17. **影子期只检验第一版键函数**：C5-3、C5-4 的读取代码在 `formal/cache/` 中，合并时影子计数清零，读取上线时这一 runner 下没有影子比对，读取路径只由 V4 检验：上线后到 V4 齐全为止，每次合并的同一 head 上先带复用（读取此前合并的条目，其间迭代运行不设复用库）、再不复用，以不复用的为合并证据，其中至少 3 次合并合起来须覆盖混合的运行、按 M2 命中的变异与一侧复用的前提链接；第五批顶端全部命中的那次只是冒烟测试；之后对键计算的改动没有影子期，只由测试、审查与下一次不复用运行的比对检验。
18. **沿用提取的读取范围**：M1 假设 Charon 只读取 `src/**`、工作区清单、锁文件与 Cargo 配置；守卫测试列出 `src/` 中全部 `include*!` 与 `#[path]`，对照只用于测试的允许清单。

## 未决事项

1. **`declaration_at` 设计中的细节**，第一批按设计的建议实施，评审时可推翻：只在声明范围之外出错的变异记为 ACCEPTED 并记录 `unattributed_errors`（而不是 INCONCLUSIVE；两者都使门失败，在 410 份归档日志上结论相同）；基础轮失败的消息给位置而不是定理名；是否另加登记时的静态规则“`fails` 是义务定理的子集”（今天 341/341 满足）；两个新字段在 `schema` 1 下增量加入。第一批实现中另把基础构建中证明模块的警告（如 `declaration uses sorry`）算作证明失败（`c7bd079`，见 [语义与判定的变化](#语义与判定的变化)），同样可在评审时推翻，执行记录写明。
2. **A3 的时限取值**与模型向量生成器保留的环境变量集合；时限须考虑 `heavy.sh` 以 `taskpolicy -c utility` 运行的低优先级任务在争用下的变慢，必要时对低优先级运行放宽。
3. **A4 的预检若发现 `registry-str-names` 以外的差异**，须负责人另行决定。
4. **B2、B3**：门失败时是否也取消正在运行的 cargo 线；`--sequential` 是否长期保留；检查是否删除它取消的门运行的后端克隆；R 线的 `--jobs` 上限待内存采样；`summary.json` 升为 schema 2。测试约定中“依次运行”的写法在记录第三批的本仓库 PR 中同步修改。
5. **A8 的默认工作进程数与占槽数**：第一轮报告建议 W=2、占 2 个槽，须在 E6 内存采样与一次逐个比较结论的运行之后由负责人确认。
6. **`heavy.sh`**：租约是否随任务继承（如实计数泄漏的子进程，还是只由包装进程持有）；脚本与规则的版本化位置（项目组目录不在 Git 中，本仓库 `scripts/` 只放文档检查）；项目组 `AGENTS.md` 的“重任务”一节在安装 v2 时写入；记忆 `heavy-jobs-lock` 由主会话更新；`--short` 只接受 casxi-system 任务的判断方式（按工作目录）与 `low_mode` 只接受 `utility`，安装前在评审中定。
7. **C5**：2026-10-27 决定 8（检查加速）中的 runner 取资格回归的 runner 集合（ADR-0014 决策 5）；更宽的读法（`xtask/src` 的全部文件）会使重放的 31 次合并中另有 5 次（#32、#37、#44、#54、#56，改的是 `docs.rs`、`domains.rs`、`main.rs` 或遗留清单）也须不复用，评审时可以改；只改 `qualify.rs` 的 #52 在采纳的读法下已须不复用。只改 `qualify.rs` 的合并（如 #52）键只使资格回归不命中，目前只由执行记录中的 `formal receipt --require-fresh` 核对；门是否在 runner 文件、工具链、Lake 配置或锁文件与锚点的树不同时自动拒绝 `--reuse`，C5-3 设计评审时决定。证明失败的运行是否发布其中通过的单元：设计第 4 节的资格条件只排除工具失败与 STALE，同节“何时”一段与第 7 节对来源状态的要求则排除证明失败；ADR-0014 决策 3 取后者（不发布），设计第 4 节的资格条件随之补一条，评审时可推翻。设计第 4 节的证据清单与第 6.3 节的重新判定写于第一批之前，没有声明范围表；C5-4 的设计须补上：复制 `declaration-ranges.log`，当前 runner 按第一批的守卫重新解析，重做登记一致性检查，再重新判定每个变异。C5-1a 是否提前与 A4 一起落地：设计建议如此，负责人的次序把 C5 放在最后，提前须负责人另行同意。磁盘清理规则加一句复用库可以清空、带 `reused/` 的运行目录照常归档，由规则的负责人确认。M3 的启用与按行号归一化各需另行决定。
8. **第一轮遗留**：安装器构建 Aeneas 库时是否也关闭构件缓存；`compare_full.py` 的 `--base` 参数与按 [比较口径](#完整检查的策略) 的扩展比较在第一批之前完成。
9. **调研中的事故**留下的 casxi-system 不完整收据目录 `repos/casxi-system/artifacts/validation/20261027T061705Z/` 是否删除，由负责人决定。
10. **第一批保留的副本**：`artifacts/casxi-cas/scratch/check-speed/batch1-retained/` 在第二批的比较写入执行记录之后删除，删除前在该记录中写明。

## 状态

- 本记录是规划，工作状态 PLANNED，验证结果 NOT RUN；不授予任何 PASS。
- cas/0.5/V00 由 COMPLETE / QUALIFIED 改为 IN PROGRESS / QUALIFIED（新增 cas/0.5/V00/T06）；cas/0.5/V00/T00–T05、cas/0.5/V00/T03 与 cas/0.5/F11/T01 的状态不变；cas/0.5/V00/T06 尚未开始，开始执行时在状态页增加状态行。当前状态以 [0.5 阶段状态](../../archive/cas-0.5.md) 为准。
- ADR-0014 与契约、规范、计划的修订随本记录经本仓库的 PR 合并；casxi-cas 尚未实现任何复用。
- 未同步 Linear。
