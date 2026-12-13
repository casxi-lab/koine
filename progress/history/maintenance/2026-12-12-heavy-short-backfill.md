---
kind: maintenance
date: 2026-12-12
resolves: [OD-D510]
---

# 2026-12-12：heavy.sh 2.1.0，`--short` 任务回填队首用不上的空闲普通槽（OD-D510）

- 日期/时区：2026-12-12（America/Los_Angeles）。
- 依据：负责人在对话中要求“short 锁改为在其他槽位空闲时可占用其他槽位”，以 OD-D510 定规则与保护（见[负责人的决定](#负责人的决定)）。维护 PR：不对应任务行，不占活动位，不计预算（先例 OD-D479、OD-D507 的维护 PR）；负责人直接定规则，不写 ADR。OD-D509 不在此登记。
- 执行：写作者 1 名，分支 `koine/maint-heavy-short-backfill`，基点 koine@`672da470`（koine#1199 合并）；派单 `doc-governance-2026-11-17/koine-03/takeover-20261206/maint-heavy-short-backfill-writer-prompt.md`（SHA-256 `3fddf907…`）；先用 Skill 工具调用 `koine-line` 与 `koine-record`。原始输出在项目组工件目录 `doc-governance-2026-11-17/koine-03/maint-heavy-short-backfill/`（不入库，下称工件目录）。

## 问题

- 现装：`artifacts/casxi-cas/locks/` 的 heavy.sh 2.0.1、heavy.conf、README.md 与 koine@`672da470` 的 `tools/heavy/` 逐字节相同（与其 `SHA256SUMS` 相符）；heavy.conf 为 `slots = 3`、`short_slots = 1`、`short_max_seconds = 900`。
- 现在的规则：普通槽只放队首，且只在它一次拿齐 `--need` 时，“no backfilling”（koine@672da470:tools/heavy/README.md:145–148）；short 任务先占 short 槽，short 槽满且自己是队首时才占普通槽（同文件 :178–184；代码 koine@672da470:tools/heavy/heavy.sh:1174–1183）。故队首（`--need 2`、`--front --need 2` 的检查）凑不够槽而 short 槽被占时，后来的 short 任务也用不了空着的普通槽。`short-overrun` 只记 short 车道（koine@672da470:tools/heavy/heavy.sh:1418）。
- 实况（只读）：`--status`（工件目录 `live/status-20261212T215906Z.txt`）4 槽全占、无人排队。脚本 `scripts/count_backfill.py`（SHA-256 `371cceb6…`）按事件重放 11、12 月日志 `locks/log/heavy-2026-1{1,2}.jsonl` 的占槽与排队（v1 不记日志），数 12 月 1–12 日 short 票排队而普通槽空着的时间（`live/count-backfill-dec.txt`）：照 2.1.0 规则可回填的只有 7 段，共 280 s、最长 69 s，都在 12 月 2 日两个 `--need 3` 队首之后；其余几乎都是内存准入在推迟（队首或该票最后的 `defer` 为 `swap-rate`，按等待的 short 票累计约 61,000 s），回填不改它。两个月的 enqueue：short 1 槽 42,958，普通 `--need 2` 13、`--front --need 2` 7、`--need 3` 3，`--short --need 2` 1。

## 负责人的决定

- **OD-D510**：项目会话“Koine 0.3 [03bef1]”以问题工具问两题。第 1 题（头“short 回填”）选推荐项“回填，加保护”：short 任务可以占队首暂时用不上的空闲普通槽；队首是 `--front` 票、或已等满 `short_max_seconds`（900 s）时，不再开始新的回填。长任务因此最多多等约 15 分钟。另一项为“无条件回填”。第 2 题（头“部署”，不另登号）选推荐项“项目会话照 DEPLOY.md 换”：合并后照它换 `heavy.sh` 与 `README.md`，写新文件再 `mv`，不停在跑的任务，读数与证据存档，换前换后告诉负责人（另一项为“我自己换”）。
- 回答文件为项目组工件目录 `doc-governance-2026-11-17/koine-03/owner-answers-od-d510.json`，SHA-256 `5a23fbbede2207733ae1413968645bb8b660caed48abbeaafd83d94bb43c1b01`，`answered_before` 2026-12-12T21:50:26Z；题面导言同目录 `questions-od-d510.md`，SHA-256 `e9b9feba2a884ac53ac4620ab3e6946ff5a2be604908da1c459de0643739be29`，作答后补写。

## 改法

代码与测试改于 koine@`be09dd9d`，复核 1、核对 1 后改于 koine@`bc807ec3`、koine@`3f637768`（见[审查](#审查)）；下文未注明提交的 `heavy.sh` 行号钉在 koine@`be09dd9d`。

| 件 | 改动 |
| --- | --- |
| 回填（`heavy.sh`，`backfill_check` :586–599，等待循环 :1236–1251） | `--short` 票不是队首、照现有规则进不去（short 槽不服务它）时，下列条件都满足即占空闲普通槽：它是队首后第一张 short 票；空闲普通槽够它的 `--need`，而加上回填占着的普通槽仍少于队首的 `--need`（koine@bc807ec3:tools/heavy/heavy.sh:1247–1249、:598；队首能拿齐就不回填，它被内存准入或 v1 等待者推迟时也一样）；队首不是 `--front` 票；队首入队未满 `short_max_seconds`。之后照旧经 v1 等待者的让位与内存准入；short 槽有空时仍先占 short 槽 |
| 队首的等待（`ticket_age` :561–575） | 读队首票的 `since`（各版本都以 `iso_s` 写到秒）算等了多久，不加字段；缺、格式不对、换算回去不等于原文（如 2 月 30 日）或在钟的前面时当作已等满（保守）。换算不加模块，以 `iso_s` 回写核对；1970–2100 年 15,611 个时刻与 `gmtime` 对照全对 |
| short 票之间的次序 | 只有排在最前、未被服务的 short 票可回填，且只在它一次拿齐时；它拿不齐（`--short --need 2` 而只空 1 个）时，后面的也不回填。理由：同队列的规则，一串 1 槽的 short 任务不会饿死要 2 槽的；这种票少，代价小。被 Ctrl-Z 停住、已被越过的票照旧不算 |
| 保护与上界 | 队首是 `--front` 票或已等满时不再开始回填，记 `defer`（`reason` 为 `backfill-head-front` 或 `backfill-head-waited`，带队首票号），已回填的不停。short 任务时长只是约定（超时只记不停）。回填占着的普通槽算作队首的：它们与空闲槽合起来够队首时不再回填。照约定，让队首等着的回填都开始于“没有回填时队首拿到槽”之前，故队首（含 `--front` 队首）至多比没有回填时多等 `short_max_seconds`（15 min）；加上等满规则，让它等着的回填都在它入队后 30 min 内结束；排在被回填推迟的队首之后的队首随之晚开始。依赖：short 任务守约定、`short_max_seconds` 现值、`since` 的秒精度与本机的钟；内存准入与 v1 等待者照旧会推迟队首，回填任务用的内存计入队首的内存准入，停住而被越过的队首再次轮询前不受保护 |
| `short-overrun` | 改为每个 `--short` 任务都记，不论占哪种槽（:1492），带 `lane` 与 `backfill`。取舍：上界靠 short 任务守时，约定属于任务不属于槽，故队首 short 任务占普通槽的现有情形一并记；代价是事件多些 |
| 日志与 `--status` | `admit` 加 `backfill`（当时队首票号）、`head_need`、`head_waited`；`release` 与 `short-overrun` 加 `backfill`；回填的租约目录多一个 `backfill` 文件（:1285；后来的 short 票凭它把这些槽算作队首的），`--status` 在该槽一行标 `[backfill behind L<seq>]`，`--json` 的 holders 带 `backfill` |
| 版本 | 2.1.0（次版本：新增功能，票、租约、槽目录与 `heavy.conf` 的格式不变）。比较版本处：`inline_try` 只分租约锁空（2.0.0）与非空；`--status` 与事件的 `v` 只是打印 |
| `README.md` | 版本与“Changes in 2.1.0”；Scheduling 的 Queue 去掉“no backfilling”，Short lane 改为“Short lane and backfill”（短槽、回填、上界），另 7 节随改；新节“Upgrading from 2.0.1” |
| `DEPLOY.md` | 改为从 2.0.1 换到 2.1.0：预检用 2.0.1 的三个 SHA-256，回退副本 `heavy-2.0.1.sh`，证据存工件目录 `deploy/`，冒烟作业也可经回填；回退与“Afterwards”同改（`AGENTS.md` 的建议见[后续](#后续)）；仍只写新文件再 `mv -f` |
| 测试（`tests/test_heavy.sh`） | 新组 `t_backfill`（基本回填与 `--status`；队首能拿齐或是 `--front` 时不回填；short 票间的次序，含 Ctrl-Z 停住的先来者）、`t_backfill_guard`（等满后不再回填、已回填的不停并记 `short-overrun`；内存准入；队首 short 任务占普通槽超时也记）、`t_backfill_upgrade`（见[混合版本](#混合版本)，用 2.0.1 的逐字节副本 `tests/heavy-2.0.1.sh`）；`t_upgrade` 改读被测脚本的版本；闸门作业 `gatejob` 定各任务何时结束。复核 1 后加 `t_backfill_chain`、`t_backfill_edges`（见[审查](#审查)） |
| `SHA256SUMS` | 照 DEPLOY 的命令重算（koine@`3f637768`）：heavy.sh `ed3c0a4b4799e5ed952a426d06c7c07cec5cab9139f826185685288134725fbc`，heavy.conf 不变，README.md `a5f3f2185b33931bb25c0381b096933a129d6ca4ab02de56b6d05830c07c0f83` |
| [koine 0.3 状态](../../projects/koine-0.3.md) | “已决定”按编号加 OD-D510 一行 |

`heavy.conf` 不改：无新键，`short_max_seconds` 兼作回填的上界。

## 混合版本

部署靠 rename，在跑的 2.0.1 进程照旧跑到结束（README “Upgrading from 2.0.1”）。

- 2.0.1 的队首遇到 2.1.0 的回填：2.1.0 的 short 票凭队首票（两版写法相同：`need`、`rank`、`since`）判断，保护对它也成立；它只见槽被占，能拿齐时照旧放行。
- 2.1.0 读 2.0.1 的票：格式相同。2.0.1 的 short 票从不回填；它是队首后第一张 short 票时，2.1.0 的 short 票也不越过它回填，直到它被服务；只在切换前已排队的 2.0.1 等待者还在时如此。
- 2.0.1 读 2.1.0 的租约与事件：租约锁非空，`nested` 在放行时已建，嵌套调用照旧 inline；租约目录的 `backfill` 文件 2.0.1 不读，随租约删去；回填的槽在它看来是普通占用。它不读日志。
- 回退到 2.0.1 时，已回填的任务占槽到结束；2.1.0 的等待者被放行前仍可回填。

## 检查

代码与测试的提交见[改法](#改法)，其余提交只改本记录与状态页。重任务都经 `heavy.sh`，TMPDIR 在工件目录下，日志在工件目录 `checks/<提交前 8 位>/`（改正的在 `fix-r1/`、`fix-r2/` 下）；x/y 为 passed/failed：

| 检查 | 结果 |
| --- | --- |
| `git diff --check 672da470...HEAD`、`/usr/bin/perl -c tools/heavy/heavy.sh`、`bash -n tools/heavy/tests/test_heavy.sh`、`shasum -a 256 -c SHA256SUMS` | 无输出；syntax OK；通过；三行 OK |
| 全套 `test_heavy.sh`（经活锁 `--short`，在 `tools/heavy/` 下；只用 `tests/run/` 下的私有锁目录，不碰 `locks/`） | koine@`be09dd9d`：256/0，278 s，首跑全过 |
| 修复前失败：新三组在 2.0.1 上（`HEAVY_TEST_SRC=tests/heavy-2.0.1.sh`，只换被测脚本） | 6/18：回填与它的标记、新字段与原因、普通槽中 short 队首的超时、混合版本的回填都败；过的 6 条是“不回填”一侧与收尾 |
| koine@`fb68f865` 的 `--worktree` 数据包 | error、warning、`gate-*`、`active-slot-mismatch`、`next-step-shape` 都为 0；本记录只有 `record-size`（info，13,458 字节）；OD-D510 为 decided，决定者为本记录 |
| `ci-extract --rev 716bf0e3…`（模拟合并，第一父 koine@`672da470`） | 抽取器 exit 0，error 0；5 条 warning 与 `extractor-warnings.tsv` 相符 |
| 第一父的抽取器（本 PR 不改 `atlas/`）与推送程序的生成器 koine@`34e02e4b`（`last-push.json`，只读）以 `--ref` 读 head 与模拟合并 | 四次都 exit 0，各 639 条诊断，都是 info |
| `git merge-tree`：origin/main（koine@`672da470`）、koine#1200、koine#1201、koine#1204、koine#1207 | 与 origin/main 及后三者都不冲突；与 koine#1200 在状态页冲突 2 处，同 origin/main 对它的，合并后 OD-D510 只有一行 |
| 改正 1（koine@`bc807ec3`）：全套；新两组在 koine@`a2e0cd21` 的 heavy.sh 上（只换被测脚本）；复核的探针 p1（`short_max_seconds` 6） | 269/0，304 s，首跑全过；修前 11/2，败的是 `t_backfill_chain` 的两条（`t_backfill_edges` 测已有行为，修前也过）；p1：队首在 A、B 结束后 4.12 s 开始（改前 9.94 s），少于 6 s |
| 改正 2（koine@`3f637768`）：`t_backfill_edges` 连跑 10 次，`t_backfill_chain` 3 次，全套 | 每次 11/0、3/0；270/0，309 s，首跑全过 |

最终 head 的检查与 origin/main 其后的移动见 PR 正文。

## 发现

- （低）先例记录 `2026-12-11-pusher-timeout.md` 的 :12、:67、:73 写了代理的模型与推理等级，与 ADR-0084 决策 21 不合；不在本 PR 改。
- （低）`tools/heavy/README.md` 所引开发材料目录 `artifacts/casxi-cas/scratch/check-speed/` 已不存在（koine@a2e0cd21:tools/heavy/README.md:537 的 `heavy_log_report.py`，另 :19–21、:545）；不在本 PR 改。

## 审查

- 复核 1（看 koine@`a2e0cd21`）：改后可合并，中 3、低 6；中 1 为已回填的槽没算作队首的，回填能接力，本可马上开始的队首会推迟到入队后近 30 分钟，超出 OD-D510 所选项的约 15 分钟，已照推荐改法把它们算作队首的并加回归测试；全套经活锁 256/0。报告为工件目录 `reviewer/report.md`（SHA-256 `426ea7b5…`）。项目会话的处置：
  - 中 1，采纳：只算活的 v2 租约中、目录有 `backfill` 文件的普通槽（见[改法](#改法)）；回归测试 `t_backfill_chain`；README 的上界、Backfill、“Changes in 2.1.0”与代码注释同改，本记录补回所选项说明末句。
  - 中 2，采纳：本记录与 PR 正文不写档位与模型名。
  - 中 3，采纳：新组 `t_backfill_edges` 覆盖其 2–6 种情形，第 1 种随中 1。
  - 低 1–5，采纳：`ticket_age` 的行号；README 全套用时改为约五分钟；README 回退一条补半句；上界的依赖补两点（README 与本记录）；README 与 DEPLOY 写明 `short_max_seconds = 0` 也让 short 任务记 `short-overrun`。
  - 低 6，不采纳：`defer` 照 README 的“on each change of reason”只按原因去重，不改。
  - 改动前就有的两条为文档漂移，照 TS-08 为低级，见[发现](#发现)。
- 改正 1：改正者 1 名（未参与写作与复核），代码、测试、README 与 DEPLOY 改于 koine@`bc807ec3`，本记录改于其后；派单与写作派单同目录（`maint-heavy-short-backfill-fixer-prompt.md`，SHA-256 `7bd9477c…`），报告为工件目录 `fix-r1/fixer-report.md`。
- 核对 1（看 koine@`a9cc2de2`）：不通过，中 1、低 2：`t_backfill_edges` 的 v1 等待者一段有竞态，五次运行败三次；上界“入队后 30 min”一句没算前一个队首传下的推迟；两处列保护时漏了新规则。中 1 的改法核过，p1 多等 4.00 s。报告为工件目录 `verifier/report.md`。
- 改正 2：改正者 1 名，三条都采纳，改于 koine@`3f637768`：槽空出前停住 v1 等待者的 sleep 子进程，记下 `defer` 后才放它轮询，`defer` 另成一条；两条低照核对者的新句。`t_backfill_edges` 连跑 10 次、`t_backfill_chain` 3 次与全套（270/0）都过。派单同上目录（`maint-heavy-short-backfill-fixer2-prompt.md`，SHA-256 `dfb0f3bb…`），报告为工件目录 `fix-r2/fixer-report.md`。
- 核对 2（看 koine@`242d11d9`）：通过（有低级），低 1：[改法](#改法) 表中 README 一行的“其余各节随改”多说了未改的节。v1 等待者停住期间不轮询、仍算在跑，次序固定，逐点核过；`t_backfill_edges` 连跑 6 次、`t_backfill_chain` 3 次与全套（270/0）都过，关掉 v1 让位的变体 9/2。报告为工件目录 `verifier2/report.md`。

## 后续

- 部署（OD-D510 第 2 题）：合并后照 `tools/heavy/DEPLOY.md` 从 2.0.1 换到 2.1.0，证据存工件目录 `deploy/`；本 PR 不部署、不动 `locks/`。旧实例在最后一个 2.0.1 作业结束时结束（DEPLOY 第 4.4 步）。
- 项目组 `AGENTS.md`（仓库外，本 PR 不改）：“重任务”一节短任务一条建议加：short 任务还可占队首暂时用不上的空闲普通槽（回填，受 OD-D510 保护），超过 15 分钟记 `short-overrun`，别人的等待靠它守时；改不改由负责人定。
- 告知：heavy.sh 是本机各会话共用的锁，状态页是共享页。开 PR、进队前与部署后由项目会话告知 krepi、kalyx、kosmo、kyto 与 krino：状态页只加 OD-D510 一行；部署后 `--short` 任务在 `--need 2`、`--need 3` 的任务等槽时可先用空着的普通槽，命令不用改。
- 无高、中级发现；低级两条见[发现](#发现)。
