# 2026-11-05 CAS 证明门：结果键中的工具路径规范化

本记录接 [修复栈记录](2026-11-05-check-speed-fixes.md)。修复栈（PR #76）之后的第一次完整检查是 F01–F03 会话为功能域文档第二批第二个 PR（PR #77）跑的检查，它与修复栈的检查在同一 runner 下（两次键清单的 runner 分量相同），却没有比较任何条目：`formal cache: 22 published, 0 held already, 0 withheld`，影子计数都是 0（见 [功能域文档第二批](2026-11-05-domain-docs-batch-2.md#第二个-pr)）。F01–F03 会话核对两次运行的 `keys/*.json` 后发现，键中 `global/env/PATH` 与 `global/env/RUSTUP_HOME` 按字面记下工具路径：那次经 `~/Documents/Repository` 的符号链接写作 `/Users/erthoaers/Documents/Repository/…`，修复栈的检查写作 `/Volumes/Repository/…`，是同一目录。此外线 6 改了 Lean 文档注释，合法地改变了规格键与 13 个目标键；只差路径写法的是资格回归与 7 个目标（collection-values、context-budget、interval-arithmetic、multivariate-division、result-states、rewrite-matcher、rewrite-pattern-cache），写法一致时这 8 个单元可以比较。负责人 2026-11-05 决定在计算键之前把路径解析为真实路径（realpath），而不是要求各会话使用同一种写法；合并之前各会话先统一写 `/Volumes/…`。复用仍然关闭。代码、测试与文档在 casxi-cas，用英文、不含计划编号。

- 日期/时区：2026-11-05（America/Los_Angeles），记录按此命名；以 UTC 计，完整检查在 2026-11-05T22:37Z 至 2026-11-06T00:42Z，合并在 2026-11-06T00:43:55Z。经过记在交接 `artifacts/casxi-cas/handoff/2026-11-03-check-speed-5/HANDOFF.md` 的末尾几条。
- Task / Milestone：cas/0.5/V00/T06。
- 工作状态：COMPLETE（本次修复的范围）。已经 casxi-cas [PR #78](https://github.com/erthoaers/casxi-cas/pull/78) 合并（合并提交 `f2d2fba`，父提交 `e7ffc72` 与 `0c60bd8`，树与检查过的 `0c60bd8` 相同，为 `806df85`；合并时 `main` 仍为 `e7ffc72`）。cas/0.5/V00/T06 仍为 IN PROGRESS / QUALIFIED。
- 验证结果：QUALIFIED。`0c60bd8` 的完整检查十二步通过，门为 `REQUIRED_TARGETS_VERIFIED`，与 PR #77 的完整检查比较，判定字段逐项相同。规划 V2 中 `formal plan` 的七项检查与 V5 的手工故障注入仍按决定 8 在 T06 结案之前补做，本次没有做。
- 依据：负责人决定的英文清单 `artifacts/casxi-cas/handoff/2026-10-27-check-speed-2/decisions.md` 最后一条（2026-11-05 “canonical tool paths in result keys”）；[ADR-0014](../../../../docs/decisions/0014-cas-proof-gate-result-reuse.md)；[修复栈记录的影子期](2026-11-05-check-speed-fixes.md#影子期)。

## 范围

| 仓库 | 分支 | 提交 | 合并 |
| --- | --- | --- | --- |
| casxi-cas | 工作树 `worktrees/casxi-cas/key-canonical-paths`，分支 `fix/formal-key-canonical-paths`，自 `main@e7ffc72`（PR #77 的合并），已推送 | 2 个；改 3 个文件：`xtask/src/formal/cache/key.rs`、`key/tests.rs` 与 `docs/formal-verification.md`，增 264 行、删 13 行 | [PR #78](https://github.com/erthoaers/casxi-cas/pull/78)，`f2d2fba` |
| 本仓库 | 工作树 `worktrees/casxi-build/key-paths-record`：`docs/cas-key-canonical-paths`（自 `main@5fe751c`） | 本记录，[0.5 阶段状态](../../archive/cas-0.5.md) 的执行记录列表、cas/0.5/V00 与 cas/0.5/V00/T06 两行与“下一步”第 8 项，[工作区](../../../../progress/WORKSPACE.md) 第二轮一行 | 经本仓库 PR 合并 |

## 提交

作者实现，一名审查者只读 diff。作者报告、审查与 PR 描述在 `artifacts/casxi-cas/scratch/check-speed/keypaths/`，不入库。

- **`091b015` fix(formal): resolve tool paths before they enter result keys**（`key.rs` 与 `key/tests.rs`）：
  - 解析在 `Facts::global` 中进行，每个键清单的全局分量都由它给出。`PATH` 按 `:` 拆开逐项解析，保留次序、分隔符与空项；其余环境变量中值为绝对路径的整值解析（`RUSTUP_HOME`、`CARGO_HOME`、`HOME`、`GIT_CONFIG_GLOBAL`）；主机事实的 `cargo_home` 与 Cargo 配置文件的路径也解析。
  - 不是绝对路径、指向不存在的位置、或真实路径不是 UTF-8 的路径原样保留，不做部分解析；两个 Cargo 配置路径解析到同一文件时整张表原样保留，因为 Cargo 可能按两条路径各读一次。只改键的视图：工具仍在给定的环境中运行，收据中的主机事实不变；`TMPDIR` 仍不入键。
  - 新增 5 项测试：经符号链接与直接到达同一工具目录时全局键与各单元键相同；两个不同目录的键不同；不能解析的路径原样保留，目录建立后改为真实路径；`PATH` 保留次序；同一 Cargo 配置文件的两条路径原样保留。
- **`0c60bd8` docs(formal): say that result keys hold resolved tool paths**：`docs/formal-verification.md` 中关于键清单的一段。
- 已写 `/Volumes/…` 的运行，解析后的值与原来相同（作者与审查者在本机核对了工具目录、`/usr/bin`、`/bin`、`/usr/sbin`、`/sbin`、`/Users/erthoaers`、`~/.cargo` 与 `/dev/null`），清单只差 runner 分量；`key.rs` 属于 runner，每个清单都列出它，所以全部键改变一次。`FORMAT` 未升。
- 作者在 `833583a`（与 `0c60bd8` 同树）上运行 `cargo fmt --check`、`cargo xtask docs check`，以及经 `heavy.sh --short` 的 `cargo clippy --locked -p xtask --all-targets -- -D warnings` 与 `cargo test --locked -p xtask`（410 项通过、2 项忽略），都以 0 退出。审查者复跑 fmt、docs check 与 `formal::cache` 的 111 项测试，并用作者的模拟脚本复现了“解析后 8 个单元的清单相同、22 个 pre-key 清单都相同”。
- 审查 ACCEPT，3 项次要：第一个提交的 scope 由 `fix(xtask)` 改为 `fix(formal)`，与此前改动 `key.rs` 的提交一致，推送前已改写（`932fe34` → `091b015`，树 `15f8c15` 不变；第二个提交随之由 `833583a` 变为 `0c60bd8`，树 `806df85` 不变）；另两项可选，没有改，见 [后续](#后续)。

## 完整检查

在 `0c60bd8` 的干净工作树上运行 `heavy.sh --front --need 2 cargo xtask check --slow`，设 `CASXI_CAS_FORMAL_CACHE=/Volumes/Repository/projects/calculator/artifacts/casxi-cas/formal-cache`（运行方式 `fresh`），不带 `--reuse`。2026-11-05T22:37:35Z 取得槽 1、2，2026-11-06T00:42:51Z 结束，退出 0，墙钟 7,516 s；日志 `artifacts/casxi-cas/scratch/check-speed/keypaths/fullcheck/check.log`。

- 十二步都通过（秒）：format 1.8、clippy 16.2、clippy-all-features 11.7；test-debug 617.4、test-debug-stack 85.5、test-debug-iterator-stack 101.5、test-debug-program-loop-stack 11.9、test-doc 5.1、build-benches 4.7、docs 12.5；test-release 1,004.6；formal 7,486.6。
- 测试：debug 2,432 项、release 2,469 项通过（PR #77 的检查为 2,427 与 2,464，增加的是 xtask 的 5 项新测试：405 → 410 与 407 → 412）；三个栈测试各 1 项通过；doc 13 项。
- 检查摘要 `worktrees/casxi-cas/key-canonical-paths/artifacts/validation/20261105T223735Z/summary.json`（schema 2，`result` 为 pass，head `0c60bd8`，`dirty` 为 false），SHA-256 `e7d8d07ab4c0efa9ef2bb7fea0bd2f895b3ea75b2fe134b72441b43ffce5a741`；门运行 `…/artifacts/formal/runs/20261105T223805Z/`（22:38:05Z 至 00:42:48Z），收据 SHA-256 `b05c5ce9aef3a3531ccdfb3bb24c261d775ef0152f3d666be95d058b50251355`。
- 门：`REQUIRED_TARGETS_VERIFIED`，完整、无失败，运行方式 `fresh`（`fresh_conditions`：`cargo_target` 为 run-local，`installation_check` 为 full，`store_reads` 为 false），`jobs` 2；20 个目标的 418/418 个变异 REJECTED；资格回归 112 例 QUALIFIED。
- 复用库：`formal cache: 22 published, 0 held already, 0 withheld`（资格回归、规格与 20 个目标）；`cache.problems` 与 `store_problems` 为空；`shadow`、`m1_shadow`、`guard_shadow` 与 `line_shadow` 都没有可比较的项；库中有这 22 个键的条目，本次运行是 `anchors.jsonl` 的第 7 个锚点；库中没有 `reuse-enabled` 标记。

## 与基线的比较

- **基线**：PR #77 在 `383712c` 上的完整检查（树 `455ef5a`，与合并提交 `e7ffc72` 相同）：检查摘要 `20261105T164240Z`（SHA-256 `d750c4e7…`），门运行 `20261105T164245Z`（收据 `3d0b83ea…`）。该工作树已移除，两份文件由 F01–F03 会话归档在 `archives/disk-cleanup/20261105T194340Z-line6-domains-batch2/evidence/casxi-cas/domains-batch2/artifacts/`，SHA-256 核对一致。
- **方法**：`compare/compare_gate.py`，预期输入为 `git diff --name-status e7ffc72 0c60bd8` 的 3 行；输出 `artifacts/casxi-cas/scratch/check-speed/keypaths/fullcheck/compare.out`。基线运行的路径经符号链接写出，脚本把 `/Users/erthoaers/Documents/Repository` 归一化为 `/Volumes/Repository` 后比较命令参数与工具前缀，18 个字段中 1,591 个值只差这一写法。
- **判定字段逐项相同**：门的状态与完整性、门与资格回归的失败；变异结论与 `failed_theorems` 418/418；提取的完成与诊断 132/132，外部项 264/264；`generated_sha256` 393/393；审计公理 5,059/5,059；无约束声明 20/20；前提记录 40/40；资格回归的差异与 `matches_expectation` 112/112，状态 QUALIFIED，ill-typed 计数 31/31；工具 12/12；`model_check.rustc` 1/1；命令状态与归一化参数 1,590/1,590；目标与变异的次序相同。门的 `inputs` 722 → 722 个文件，改动的恰为 `key.rs` 与 `key/tests.rs`（`docs/formal-verification.md` 不在输入根下）；资格回归的 33 个输入没有改动。
- **脚本以 1 退出，报告的四类都已解释**：
  - 键：全局键与 22 个单元的键和 pre-key（45 处）。runner 在每个键中，本次改动 runner；两侧的影子计数都是 0，没有差异。
  - `git.head`：`383712c` → `0c60bd8`。默认规则下 14,608 个字段中 46 处不同，即这一处与上面的 45 处键。
  - `cargo_target`：两侧各 530 处不合脚本预期的布局，即 418 个变异的提取记录都没有这一项，112 例资格回归都在运行内的目录中；两侧相同，是收尾记录中已解释的一类。
  - 检查摘要各步的 `started`、`finished` 与 `offset`，以及 `formal_receipt` 的路径与摘要，每次运行都不同。
- **耗时**：门的墙钟 6,689 → 7,483 s，变异构建合计 9,843 → 10,609 s，cargo 各步也更慢（test-release 234.7 → 1,004.6 s）。本次只改键的计算，差值没有分析。

## 影子期

- **此前**：修复栈记录预计 V3 自 PR #76 那次检查发布的 22 个条目开始，下一次计入的是 F01–F03 会话的检查。PR #77 的检查与之同一 runner，但只因工具路径的写法不同，没有比较任何条目，没有增加比较过的变异结论与基础轮。自 PR #76 清零以来，V3 没有计入任何比较。
- **本次**：`key.rs` 属于 runner，按 V3 的规则计数再次清零。这次检查没有可比较的条目（影子计数都是 0），它发布的 22 个条目是新的起点。下一次计入的是下一次合并的完整检查，由哪个会话运行都可以，路径的写法不再影响键；合并后已通知 F01–F03 会话，统一写 `/Volumes/…` 的临时约定随之解除。
- **阈值**（规划 V3，不变）：同一 runner 摘要、设了 `CASXI_CAS_FORMAL_CACHE` 的完整检查至少 10 次与 2 周，至少 1,000 个比较过的变异结论与 50 个基础轮，至少 3 类合并（源码加证明、只改规格、只改登记），0 处不一致、0 次同键冲突。满足后汇总交负责人；负责人接受之后才手工建立标记，再在几次合并上做 V4。

## 后续

**冻结（2026-11-05，负责人决定）：** casxi-cas 冻结在本记录的合并提交 `f2d2fba`，CAS 改在 casxi-lab/kalyx 从地基重建（决定原文：`artifacts/casxi-cas/handoff/2026-11-05-kalyx-refoundation/owner-decisions.md`，相对 calculator 项目组目录）。冻结后 casxi-cas 不再有合并，下列第 1、2 项不再进行，第 6 项中“下一次合并的比较基线”改为冻结点最后一次通过的完整检查的证据。检查加速会话建议 cas/0.5/V00/T06 以 CANCELLED（被 kalyx 重建取代）结案，已交付且合并的部分（键、写入、影子比对、默认关闭的读取路径、失败保留与锚点拒绝、键中路径的规范化）列明，作为 kalyx 将来做复用时的设计输入，不再补做 V2、V5；该建议已交 F01–F03 会话汇总进 ADR 草案，由负责人决定，T06 的状态在那之前不变。

1. 决定 8：T06 结案之前补做规划 V2 中 `formal plan` 的七项检查与 V5 的复用路径故障注入，在小目标上，各占 1 个槽。
2. V3 被动累计，每次检查的影子数字写入那次合并的执行记录；达到阈值后汇总交负责人，负责人接受后手工建立 `reuse-enabled` 标记，然后做 V4。
3. 本次审查与作者留下的次要项：
   - 整值解析也会跟随最后一层指向文件的符号链接；对按调用名分派的程序（如 rustup 的 `rustc`、`cargo` 链接），两个不同程序会得到同一个键。现在的工具环境只有目录与 `/dev/null`，不受影响；文档注释应写明整值解析只针对目录，或对不是目录的值只解析其父目录。
   - `docs/formal-verification.md` 只说“指向不存在的位置时原样列出”，应改为“不是绝对路径或指向不存在的位置时原样列出”。
   - `realpath` 不解析 macOS 的 firmlink，`/System/Volumes/Data/Users/…` 与 `/Users/…` 仍得到不同的键；两次运行中都没有出现。
4. `heavy.sh`：2.0.1 运行几天后删除 `locks/heavy-2.0.0.sh`；约 2026-11-10 按 `locks/log/` 校准内存阈值。
5. 待负责人决定（[修复栈记录的后续](2026-11-05-check-speed-fixes.md#后续) 第 4 项，仍未定）：共用工具目录中 `.git/index` 的修改时间被改的处理，把 `formal-tools/` 下的安装设为只读，还是让安装复查忽略易变的文件。
6. 工作树：`worktrees/casxi-cas/check-speed-fixes` 不再是比较基线，先归档其中两次检查的收据（检查摘要 `20261105T023835Z`、`20261105T044748Z` 与门运行 `20261105T023906Z`、`20261105T044750Z`），再列清单请用户确认后移除；`worktrees/casxi-cas/key-canonical-paths` 中的检查摘要 `20261105T223735Z` 与门运行 `20261105T223805Z` 是下一次合并的比较基线，保留到那次比较之后；`worktrees/casxi-build/key-paths-record` 在本记录合并后列清单请用户确认再移除。
