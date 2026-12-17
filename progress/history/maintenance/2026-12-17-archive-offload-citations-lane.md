---
kind: maintenance
date: 2026-12-17
findings: [DD-399, DD-401, DD-402]
resolves: [DD-399]
---

# 2026-12-17：archive-offload 的引用扫描按规模选 heavy.sh 通道（DD-399）

- 日期/时区：2026-12-17（America/Los_Angeles）。

## 依据

- OD-D530 批准的金丝雀（第 1 波 `disk-cleanup/20261027T060200Z`）停在第 1 步引用扫描：`plan` 把 `_citations` 一律交 `heavy.sh --short`，两次都跑过 15 分钟（见[问题](#问题)）。负责人 2026-12-17 的回答定先开本维护 PR、金丝雀不往下走（见[负责人的决定](#负责人的决定)），与 [`DEPLOY.md`](../../../tools/archive-offload/DEPLOY.md) 第 4 节末段原有的做法一致。
- 维护 PR：不对应任务行、不占活动位、不计预算（同 OD-D522、OD-D576 第 3 题的先例），由项目会话（OD-D472）合并；不写 ADR，规则与 CI 不改；强档（ADR-0084），写作 1、复核 1，改正后核对 1。写法照 [koine#1185](2026-12-11-archive-offload-w0fix.md) 与 [koine#1179](2026-12-11-archive-offload-dd316.md) 的维护记录。
- 执行：写作者 1 名（opus，推理等级 xhigh），先用 Skill 工具调用 `koine-line`、`koine-impl-pr` 与 `koine-record`；分支 `koine/maint-archive-offload-citations-lane`，基点 koine@`e142c185`；派单 `doc-governance-2026-11-17/koine-03/takeover-20261206/maint-archive-offload-citations-lane-writer-prompt.md`（SHA-256 `6df55e8ee74b61311edce7af02ce5f296f9d525951c41c92c3c87a5c99d453c5`）。原始输出在项目组工件目录 `doc-governance-2026-11-17/koine-03/archive-offload/`（不入库，下称工件目录）的 `canary/` 与 `maint-citations-lane/`。

## 问题

`cmd_plan` 不看规模，`_citations` 一律 `short=True`（koine@e142c185:tools/archive-offload/archive-offload.py:3760–3761），同一函数中 `_plan` 却按批次的文件数与字节数选通道（同文件 :3768–3770）；短通道只给约 15 分钟内结束的任务（[`tools/heavy/README.md`](../../../tools/heavy/README.md#usage)）。

| 次 | 读数（工件目录 `canary/`，heavy.sh 事件日志） |
| --- | --- |
| 2026-12-13 | 10:41:48Z 起（`plan-start.txt`）；`class` short，10:42:54Z 由回填取普通槽 2，10:57:55Z 记 `short-overrun`，11:41:48Z 被会话的时限停下（TERM，3534.2 s，峰值 RSS 619,328 KiB）；没有引用文件（事件抄在 `maint-citations-lane/repro/plan1-heavy-events.jsonl`） |
| 2026-12-17 | 09:10:59Z 起，09:11:00Z 取短任务槽 s1，09:26:01Z 记 `short-overrun`，10:07:42Z 由项目会话停下（TERM，3402.5 s，峰值 RSS 557,520 KiB）；没有引用文件，批次状态不变（`plan2-stopped.md`，SHA-256 `d5a47f3207f6b5fd087bdd7c4945c1092af8b473170f58b4775d56ab729b41b0`；`plan2-heavy-events.jsonl`，`4cb1e2d8…`） |

规模：照 1.0.1 的扫描根与跳过规则只 stat、不读内容地数一遍（工件目录 `maint-citations-lane/repro/`，`SHA256SUMS` 的 SHA-256 `3338e40af16d2842d8971df3795ba27a0fd325212b5150020ec90616dbc340bf`），经 `heavy.sh --short`，138.3 s 数完，没有到 15 分钟：

| 根 | 扫描要读的文件（≤ 16 MiB） | 字节 |
| --- | --- | --- |
| `projects/calculator/artifacts` | 4,087,868 | 289.54 GiB |
| `projects/code/artifacts` | 222,807 | 6.60 GiB |
| `projects/cryptography/artifacts` | 0 | 0 |
| 记忆目录（32 个） | 602 | 2.3 MiB |
| 20 个仓库的 `origin/main`（`git ls-tree -l`） | 20,534 | 0.53 GiB |

文件系统一侧合计 4,311,277 个、296.14 GiB；另有 2,208 个文件大于 16 MiB、不读。上面两次扫描就是重现，没有再跑完整扫描。

## 负责人的决定

负责人 2026-12-17 在对话中答“恢复”（未经问题工具）：现在接上，照 OD-D530 恢复金丝雀，先处置失效的锁，从第 1 步引用扫描重跑；上传（`run --deep`）与删除本地负载之前照 `DEPLOY.md:4` 再给负责人看命令与收据、逐步批准；breakglass 演练之前不删任何本地负载。题面写明扫描超过 15 分钟就按原定先开维护 PR、改按大小选通道，不往下走。操作性的回答，不登号，接续 OD-D530：回答文件 `doc-governance-2026-11-17/koine-03/archive-offload/answers/owner-answers-koine-20261217T0909Z.json`（照键表重写，旧件为同目录的 `.v1.json`），SHA-256 `572c12c6c60c85b6510f6ec2d8801063fa136c84fffd9a3e5d4b09676592aef9`，`answered_before` 2026-12-17T09:09:57Z。

## 改法

工具、配置与测试改于 koine@`37adc36f`，`README.md`、`DEPLOY.md` 与 `SHA256SUMS` 改于 koine@`bc0782e6`，复核 1 之后测试改于 koine@`ed1f0523`，文档与 `SHA256SUMS` 改于 koine@`39b43045`（见[审查](#审查)）；行号钉在 koine@bc0782e6:tools/archive-offload/archive-offload.py。扫描的语义不变：扫哪些根、跳过哪些（`skip_paths`、`skip_dir_names`、仓库快照）、`max_text_mib` 与读法都不动。

| 件 | 改动 |
| --- | --- |
| 通道 | `cmd_plan` 先以 `citations_short` 定通道（:3780）：在 `limits.short_max_files` 与 `limits.plan_short_max_gib` 之内走 `--short`，超出走普通槽，印出读数与所选通道（:3888–3904） |
| 量法 | `citation_scan_size`（:3837–3885）只 stat：扫描要读的文件（与 `scan_tree` 同一个遍历），加各仓库 fetch 之前的 `origin/main` 的文件（`git ls-tree -r -l`，不读内容）；任一项超过上限即停数 |
| 量不到 | 仓库没有 `origin/main`、git 失败或超时、约 60 s（`SCAN_SIZE_BUDGET_S`，:69）内没数完，都走普通槽并印出原因 |
| 共用遍历 | 扫描的根（`roots`，:1484–1499）与遍历（`text_files`，:1501–1525）从原 `run`、`scan_tree` 中拆出，两者照原次序调用（:1527–1548、:1588–1594）；读文件与 `scan_text` 不改 |
| 版本与文档 | `VERSION` 1.0.2（只修，取补丁号）；README“The pipeline”V0 一条写规则、量法与约 60 s 的期限；`DEPLOY.md` 第 4 节末段改为记下通道与时长、`short-overrun` 即停，调低上限或给扫描另设上限；`archive-offload.toml` 两行注释；`SHA256SUMS` 照 DEPLOY 第 0 节第 2 条重算 |
| 测试 | `TestCitationsLane` 4 例：规模之内走短通道；`short_max_files` 为 1 时走普通槽，另验字节超限即停数；有仓库没有 `origin/main` 时走普通槽；没有仓库可数、时钟在数到第一个文件后越过期限时报量不到（文件遍历自己查期限）。假 heavy.sh 另把每次调用的通道写进 `heavy-lanes.log` |

取舍：
- 上限用现有两项、不另加：扫描与 V0 同是把文件读一遍，这两项本就是 `plan` 的短通道上限；另加一项要扫描的计时读数，现在没有。两项与 `_plan` 共用（`short_max_files` 还定 `_remove` 的通道），为扫描调低会一并推它们到普通槽，所以 DEPLOY 第 4 节也写可给扫描另设上限。
- 仓库的文件一并计数：`git grep` 读 `origin/main` 的整棵树，只数文件系统会少算；多算偏向普通槽，是安全一侧。
- 量这一步不经 heavy.sh：在顶层的 `plan` 进程中、取锁槽之前做，同 V0 的 `quick_size`；数到超出上限的第一个文件即停，约 60 s 为限（每数到一个文件与每个仓库之前查，README 写 about 60 seconds）。本机读数（`maint-citations-lane/repro/lane-probe-bc0782e6.log`，探针本身经 `heavy.sh --short`）：数到 50,001 个文件、2.95 GiB 停下，3.17 s（再一次 1.41 s），选普通槽。

## 检查

日志在工件目录 `maint-citations-lane/checks/<head8>/`；重任务都经 heavy.sh，`TMPDIR` 在 `/Volumes/Repository/rcT/maint-archive-offload-citations-lane/`（vitest 用较短的 `/Volumes/Repository/rcT/mcl/`：socket 路径限 104 字节）。

| 检查 | 结果 |
| --- | --- |
| `git diff --check origin/main...HEAD` | 无输出（koine@`ada3693c`，main koine@`b4ed8846`；写作时 koine@`ae007d99` 同） |
| 新测试在改前的代码上（koine@`e142c185` 的工具与配置，加 koine@`39b43045` 的测试与假 heavy.sh） | 4 例都败：超出、量不到两例得 `['short']`（应为 `['normal']`）；规模之内一例通道为 short（改前恒为 short），败在新印的一行；期限一例改前没有 `SizeUnknown`（ERROR）。改后 4 例都过（`checks/39b43045/lane-base.log`、`lane-head.log`） |
| 工具测试全跑：heavy.sh 普通槽，`-W default`，koine@`39b43045` 的导出 | 106 例全过（原有 102、新加 4），672.2 s，无跳过、无 `ResourceWarning`（`checks/39b43045/tests-full.log`；写作时 koine@`bc0782e6` 105 例全过） |
| 变异体，各去掉一处修复：写作的 4 个（量不到走短通道、不看字节、不数仓库、恢复 `short=True`）与复核 1 的 6 个，都在 koine@`39b43045` 上照原样重做 | 写作的 4 个都被杀；复核 1 的 m4（去掉文件遍历中的期限）原先存活，现被杀，它的原目录配新测试也被杀；只剩边界 m5 存活（见[审查](#审查)；`checks/39b43045/lane-summary.txt`） |
| `--worktree` 数据包（`heavy.sh --short`）与本记录、状态页、工具 README、DEPLOY 的诊断，koine@`ada3693c` | error、warning 0，没有 `gate-*`、`active-slot-mismatch`、`next-step-shape`，各诊断的计数与写作时相同；本记录只有 info `record-size`（超过 8 KiB：两次读数、规模表、逐条钉行与审查的处置），状态页只有原有的 `doc-shard-oversized`，README、DEPLOY 无诊断；DD-399 读作 resolved，DD-401、DD-402 读作 open，来源都是本记录（`checks/ada3693c/diagnostics.txt`） |
| `ci-extract`（`heavy.sh --short`），以 GitHub 为 origin 的克隆中的模拟合并 koine@`e45cfe76`（第一父 main koine@`b4ed8846`，第二父 koine@`ada3693c`） | 退出 0；error 0；warning 5 条 `repo-missing`，与 `extractor-warnings.tsv` 相符；没有项目读台账（`checks/ada3693c/ci-extract-sim.log`） |
| vitest 4 片（heavy.sh 普通槽，`LEDGER_NATIVE_REQUIRED=1`，临时 PostgreSQL 17），koine@`ae007d99`；其后不改 `atlas/` | 171 个文件、3,013 例：3,009 过、3 跳过、1 败，四片 139、255、219、233 s；败的是 DD-323（`tests/lib/repos.test.ts:70`，本机 git 2.50 的 `%cI` 写 `Z`，main 上同样失败），不修（`checks/ae007d99/vitest-*.log`） |
| 提交说明 | 经 `.githooks/commit-msg` 都退出 0；没有 AI 署名（`checks/ada3693c/commit-msg-check.txt`） |
| merge-tree（koine@`ada3693c`） | main、koine#1339、koine#1340 干净；koine#1336（`19031d7b`）只在状态页冲突两处：发现登记表尾（对方移走 DD-397、加 DD-400，本 PR 加 DD-401、DD-402）与“已处置”表尾（对方 DD-397、DD-398，本 PR DD-399），编号不重，解法两边都留（`checks/ada3693c/merge-tree.log`） |

## 审查

- 复核 1（强档，opus，推理等级 xhigh，未参与写作）：看 koine@`0661b135`，结论 ok（可合并），nit 3、观察 1；改法正确、扫描语义不变，三种情形的回归改前败、改后过，检查读数都复现，变异体 6 个存活 2 个（m4，及与 `_plan` 同向的边界 m5，不作发现）。报告为工件目录 `maint-citations-lane/review1/report.md`，SHA-256 `6c15557967ccc97fd279ad14287bcb8f3dd3e42776dcd3026b370cbe9682f97f`。项目会话的处置（都采纳）：
  - N1：文件遍历中的 60 s 期限没有测试（去掉它，仓库一支报同样的消息，m4 存活）。另加一例：没有仓库可数，时钟在数到第一个文件后越过期限；m4 现被杀。
  - N2：期限只在数到文件时查，60 s 不是硬上界。README 改写 about 60 seconds 并写明何时查；不按目录另查：那要改 `scan_tree` 共用的 `text_files` 或另走一遍，背离“与扫描同一个遍历”，本机 2–5 s 就数到上限，不触发。
  - N3：DEPLOY 第 4 节的补救改为 “lower them, or give the scan its own limit”，写明两项上限与 `_plan`、`_remove` 共用；取舍一条同补。
  - 观察（工作树名正则的成本随名数增长，量法不计）：写进 DD-402 的建议，本 PR 不改。
- 改正 1：改正者 1 名（强档，opus，推理等级 xhigh，未参与写作与复核），照上面的处置改，号 DD-401、DD-402 由项目会话给：测试 koine@`ed1f0523`，README、DEPLOY 与 `SHA256SUMS` koine@`39b43045`，本记录与状态页其后的提交；报告为工件目录 `maint-citations-lane/fix1/report.md`，SHA-256 `8b8456d2231e166d3ae03dcb4d40d721bd80b0f866d0608e8224c70e889c6d93`。
- 核对 1（强档，未参与写作、复核与改正）：看 koine@`7191216c`，结论 ok，nit 1、观察 2；N1–N3、两条号、回答文件的新 SHA-256 都核过，工具测试、数据包、ci-extract（与 main koine@`1fef4722` 的模拟合并）与 merge-tree 重跑都相符。报告为工件目录 `maint-citations-lane/verify1/report.md`，SHA-256 `8c081a6b06999c65719dfc0fa68bfe448258711b602ee56cc2264805fc8ba285`。处置：nit（新例不分“每个文件查”与“每个根查”）与观察（仓库一支的期限检查无测试，去掉它行为不变）都不改，README 已写“about”。

## 发现

- DD-399（中，RESOLVED）：见[问题](#问题)；本 PR 照[改法](#改法)修，登记于 [koine 0.3 状态](../../projects/koine-0.3.md#已处置)。
- DD-401（中，OPEN）：完整扫描另两处调用没有按规模选通道。`run --approval` 的删除步 `_remove` 在冻结核对中再跑完整扫描（koine@bc0782e6:tools/archive-offload/archive-offload.py:3226），其通道只看负载的文件数（同文件 :4072–4073），本机会同 DD-399 在短通道上跑过一小时；`audit --citations` 在顶层进程中跑完整扫描（:4345、:4402），不经 heavy.sh，与 README“heavy.sh”一节不合。建议：下一个 archive-offload 维护 PR，在金丝雀的 `run --approval` 与 `audit --citations` 之前了结。登记于 [koine 0.3 状态](../../projects/koine-0.3.md#发现登记)。
- DD-402（中，OPEN）：扫描把每个不大于 `max_text_mib` 的文件整个读入（:1534–1539，`data += b` 逐块拼接），读完才以前 8 KiB 有无 NUL 判二进制而丢掉（:1544）；本机要读 296.14 GiB。建议：另开维护 PR，先读前 8 KiB、文本再读全；会改扫描的耗时，不改所认的引用。另：`scan_text` 的工作树名正则每字节的成本随名数增长（复核 1 的读数：1 个名 111 MiB/s，300 个 10.2 MiB/s，4 GiB 时约 400 s），通道的量法只计文件与字节；改读法时一并计时，必要时量法另计名数。登记于 [koine 0.3 状态](../../projects/koine-0.3.md#发现登记)。

## 后续

- 合并后由项目会话照 `DEPLOY.md` 第 2 节重装 `bin/`（“An update repeats this step with the new reviewed files”），`--version` 读 1.0.2，再跑 `doctor --offline`。
- 从第 1 步引用扫描重跑金丝雀（`plan --batch calculator:disk-cleanup/20261027T060200Z`），留下 `plan` 印的通道一行，从 heavy 事件日志读 `_citations` 的 `class` 与 `release` 的 `seconds`（`DEPLOY.md` 第 4 节末段），写进采用记录。
- 上传（`run --deep all`）与删除本地负载之前，仍照 `DEPLOY.md:4` 逐步请负责人批准；breakglass 演练之前不删任何本地负载。
- 本 PR 改共享页面 [koine 0.3 状态](../../projects/koine-0.3.md)（“已处置”加 DD-399，“发现登记”加 DD-401、DD-402），照 [koine 交付计划](../../../plans/koine.md#任务行与执行)“共享页面的改动”由项目会话告知：规则不变。
