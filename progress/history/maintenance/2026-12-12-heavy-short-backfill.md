---
kind: maintenance
date: 2026-12-12
resolves: [OD-D510]
---

# 2026-12-12：heavy.sh 2.1.0，`--short` 任务回填队首用不上的空闲普通槽（OD-D510）

- 日期/时区：2026-12-12（America/Los_Angeles）。
- 依据：负责人在对话中要求“short 锁改为在其他槽位空闲时可占用其他槽位”，以 OD-D510 定了规则与保护（见[负责人的决定](#负责人的决定)）。维护 PR：不对应任务行，不占活动位，不计入任何预算（先例 OD-D479、OD-D507 的维护 PR）；负责人直接定了规则，不写 ADR。OD-D509 不在本记录登记。
- 执行：写作者 1 名，分支 `koine/maint-heavy-short-backfill`，基点 koine@`672da470`（koine#1199 的合并）；派单 `doc-governance-2026-11-17/koine-03/takeover-20261206/maint-heavy-short-backfill-writer-prompt.md`（SHA-256 `3fddf907…`）；先用 Skill 工具调用 `koine-line` 与 `koine-record`。原始输出在项目组工件目录 `doc-governance-2026-11-17/koine-03/maint-heavy-short-backfill/`（不入库，下称工件目录）。

## 问题

- 装着的版本：`artifacts/casxi-cas/locks/` 的 heavy.sh 2.0.1、heavy.conf、README.md 与 koine@`672da470` 的 `tools/heavy/` 逐字节相同（与其 `SHA256SUMS` 相符）；heavy.conf 为 `slots = 3`、`short_slots = 1`、`short_max_seconds = 900`。
- 现在的规则：普通槽只放队首，且只在它能一次拿齐 `--need` 时放，“no backfilling”（koine@672da470:tools/heavy/README.md:145–148）；short 任务先占 short 槽，只有 short 槽没有空且自己是队首时才占普通槽（同文件 :178–184；代码 koine@672da470:tools/heavy/heavy.sh:1174–1183）。所以队首（`--need 2`、`--front --need 2` 的检查）凑不够槽而 short 槽被占时，后来的 short 任务也不能用那个空着的普通槽。`short-overrun` 只记 short 车道（koine@672da470:tools/heavy/heavy.sh:1418）。
- 实况（只读）：`--status`（工件目录 `live/status-20261212T215906Z.txt`）4 个槽都占着、无人排队。日志（11 月与 12 月的 `locks/log/heavy-2026-1{1,2}.jsonl`）由脚本 `scripts/count_backfill.py`（SHA-256 `371cceb6…`）按事件重放占槽与排队（v1 不记日志，看不到），数 12 月 1 日至 12 日 short 票排队而普通槽空着的时间（`live/count-backfill-dec.txt`）：照 2.1.0 规则可回填的只有 7 段，共 280 s、最长 69 s，都在 12 月 2 日、在两个 `--need 3` 队首之后；余下的几乎都是内存准入在推迟（队首或该 short 票自己的最后一个 `defer` 为 `swap-rate`，按每张等待的 short 票累计约 61,000 s），回填不改它。两个月的 enqueue 中 short 1 槽 42,958 个，`--need 2` 的普通票 13、`--front --need 2` 7、`--need 3` 3，`--short --need 2` 1 个。

## 负责人的决定

- **OD-D510**：项目会话“Koine 0.3 [03bef1]”以问题工具问两题。第 1 题（头“short 回填”）选推荐项“回填，加保护”：short 任务可以占队首暂时用不上的空闲普通槽；队首是 `--front` 票、或已等满 `short_max_seconds`（900 s）时，不再开始新的回填。长任务因此最多多等约 15 分钟。另一项为“无条件回填”。第 2 题（头“部署”，不另登号）选推荐项“项目会话照 DEPLOY.md 换”：合并之后由项目会话照 `tools/heavy/DEPLOY.md` 换 `heavy.sh` 与 `README.md`，写新文件再 `mv`，不停正在跑的任务，读数与证据存档，换前换后告诉负责人（另一项为“我自己换”）。
- 回答文件为项目组工件目录 `doc-governance-2026-11-17/koine-03/owner-answers-od-d510.json`，SHA-256 `5a23fbbede2207733ae1413968645bb8b660caed48abbeaafd83d94bb43c1b01`，`answered_before` 2026-12-12T21:50:26Z；题面导言同目录 `questions-od-d510.md`，SHA-256 `e9b9feba2a884ac53ac4620ab3e6946ff5a2be604908da1c459de0643739be29`，在作答之后补写（先问后写，与此前各题的次序不同）。

## 改法

代码与测试改于 koine@`be09dd9d`，复核 1 之后改于 koine@`bc807ec3`（见[审查](#审查)）；下文 `heavy.sh` 的行号，未注明提交的钉在 koine@`be09dd9d` 上。

| 件 | 改动 |
| --- | --- |
| 回填（`heavy.sh`，`backfill_check` :586–599，等待循环 :1236–1251） | 一张 `--short` 票不是队首、按现有规则进不去（short 槽不服务它），在下列条件都满足时占空闲的普通槽：它是队首之后第一张 short 票；空闲普通槽够它的 `--need`，而它们与回填占着的普通槽合起来少于队首的 `--need`（koine@bc807ec3:tools/heavy/heavy.sh:1247–1249、:598；队首能拿齐就不回填，队首被内存准入或 v1 等待者推迟时也一样）；队首不是 `--front` 票；队首自入队已等了不到 `short_max_seconds`。之后照旧经 v1 等待者的让位与内存准入；short 槽有空时照旧先占 short 槽 |
| 队首的等待（`ticket_age` :561–575） | 读队首票的 `since`（各版本都以 `iso_s` 写到秒）算等了多久，不加票的字段；缺、格式不对、换算回去不等于原文（如 2 月 30 日）或在钟的前面时取保守的一边，当作已等满。换算不加模块，以 `iso_s` 回写核对；1970–2100 年的 15,611 个时刻与 `gmtime` 对照全对 |
| short 票之间的次序 | 只有排在最前、尚未被服务的那张 short 票可以回填，且只在它一次拿齐时；它拿不齐（`--short --need 2` 而只空 1 个）时，后面的 short 票也不回填。理由：同队列本身的规则，一串 1 槽的 short 任务不会饿死要 2 槽的；这种票少，代价小。被 Ctrl-Z 停住、已被越过的票照旧不算 |
| 保护与上界 | 队首是 `--front` 票或已等满时不开始新的回填，记 `defer`（`reason` 为 `backfill-head-front` 或 `backfill-head-waited`，带队首的票号），已回填的任务不停。short 任务的时长只是约定（超时只记不停）。回填占着的普通槽算作队首的：空闲槽与回填占着的槽合起来够队首时，不开始新的回填。照约定，每个让队首等着的回填都开始于“没有回填时队首拿到槽”之前，所以队首（含 `--front` 队首）至多比没有回填时多等 `short_max_seconds`（15 min）；加上等满规则，也不晚于“没有回填时”与“入队后 30 min”中较晚的那个。依赖：short 任务守约定、`short_max_seconds` 的现值、`since` 到秒的精度与本机的钟；内存准入与 v1 等待者照旧另会推迟队首，回填任务自己用的内存计入队首的内存准入，停住而被越过的队首在它再次轮询之前不受保护 |
| `short-overrun` | 改为对每个 `--short` 任务都记，不论占哪种槽（:1492），带 `lane` 与 `backfill`。取舍：上界靠 short 任务守时，约定属于任务而不属于槽，所以队首 short 任务占普通槽的现有情形一并记；代价是事件多一些 |
| 日志与 `--status` | `admit` 加 `backfill`（当时队首的票号）、`head_need`、`head_waited`；`release` 与 `short-overrun` 加 `backfill`；回填的租约目录多一个 `backfill` 文件（:1285；后来的 short 票也凭它把这些槽算作队首的），`--status` 在该槽一行标 `[backfill behind L<seq>]`，`--json` 的 holders 带 `backfill` |
| 版本 | 2.1.0（次版本：新增功能，票、租约、槽目录与 `heavy.conf` 的格式不变）。比较版本的地方：`inline_try` 只分租约锁空（2.0.0）与非空；`--status` 与事件的 `v` 只是打印 |
| `README.md` | 版本与“Changes in 2.1.0”；Usage、Policy、Scheduling（Queue 的“no backfilling”改掉，Short lane 改写为“Short lane and backfill”：短槽、回填、上界）、v1 compatibility、文件表、Event log、Costs、Tests 同改；新节“Upgrading from 2.0.1” |
| `DEPLOY.md` | 改为从 2.0.1 换到 2.1.0：预检用 2.0.1 的三个 SHA-256，回退副本 `heavy-2.0.1.sh`，证据存工件目录 `deploy/`，冒烟作业也可能经回填；回退与“Afterwards”同改（`AGENTS.md` 的建议见[后续](#后续)）；仍只写新文件再 `mv -f` |
| 测试（`tests/test_heavy.sh`） | 新组 `t_backfill`（基本回填与 `--status`；队首能拿齐或是 `--front` 时不回填；short 票之间的次序，含被 Ctrl-Z 停住的先来者）、`t_backfill_guard`（等满之后不再回填、已回填的不停并记 `short-overrun`；内存准入；队首 short 任务占普通槽超时也记）、`t_backfill_upgrade`（见[混合版本](#混合版本)，用 2.0.1 的逐字节副本 `tests/heavy-2.0.1.sh`）；`t_upgrade` 改读被测脚本的版本；以闸门作业（`gatejob`）控制各任务何时结束。复核 1 之后加 `t_backfill_chain`、`t_backfill_edges`（见[审查](#审查)） |
| `SHA256SUMS` | 照 DEPLOY 的命令重算（koine@`bc807ec3`）：heavy.sh `ed3c0a4b4799e5ed952a426d06c7c07cec5cab9139f826185685288134725fbc`，heavy.conf 不变，README.md `a1477cfc99ca84130e8f17f6a636d08c5b4dde685d5caac998acd2ca0a98ad08` |
| [koine 0.3 状态](../../projects/koine-0.3.md) | “已决定”按编号加 OD-D510 一行 |

`heavy.conf` 不改：没有新键，`short_max_seconds` 兼作回填的上界。

## 混合版本

部署靠 rename，正在跑的 2.0.1 进程照旧跑 2.0.1 到结束（README “Upgrading from 2.0.1”）。逐条：

- 2.0.1 的队首遇到 2.1.0 的回填：2.1.0 的 short 票读队首的票（两版写法相同：`need`、`rank`、`since`）判断，保护对 2.0.1 的队首同样成立；2.0.1 的队首只看到槽被占，能拿齐时照旧被放行。
- 2.1.0 读 2.0.1 的票：格式相同。2.0.1 的 short 票从不回填；它是队首之后第一张 short 票时，2.1.0 的 short 票也不越过它回填，直到它照旧被服务；只在切换前已排队的 2.0.1 等待者还在时如此。
- 2.0.1 读 2.1.0 的租约与事件：租约锁非空，`nested` 在放行时已建，嵌套调用照旧 inline；租约目录的 `backfill` 文件 2.0.1 不读，随租约删去；回填的槽在 2.0.1 看来是普通的占用。2.0.1 不读日志。
- 回退到 2.0.1 时，已回填的任务占着槽直到结束；2.1.0 的等待者被放行之前仍可能回填。

## 检查

代码与测试定于 koine@`be09dd9d`，复核 1 之后改于 koine@`bc807ec3`；其余提交只改本记录与状态页。重任务都经 `heavy.sh`，TMPDIR 在工件目录下，日志在工件目录 `checks/<提交前 8 位>/`（改正的在 `fix-r1/checks/` 下）：

| 检查 | 结果 |
| --- | --- |
| `git diff --check 672da470...HEAD`、`/usr/bin/perl -c tools/heavy/heavy.sh`、`bash -n tools/heavy/tests/test_heavy.sh`、`shasum -a 256 -c SHA256SUMS` | 无输出；syntax OK；通过；三行 OK |
| 全套 `test_heavy.sh`（经活锁 `--short`，在 `tools/heavy/` 下；只用它在 `tests/run/` 下自建的私有锁目录，不碰 `locks/`） | koine@`be09dd9d`：passed 256, failed 0，278 s，第一次完整运行，没有组要重跑 |
| 修复前失败：新三组在 2.0.1 上（`HEAVY_TEST_SRC=tests/heavy-2.0.1.sh`，只换被测脚本） | passed 6, failed 18：回填与它的标记、新字段与原因、普通槽中 short 队首的超时、混合版本中的回填都失败；通过的 6 条是“不回填”一侧与收尾 |
| koine@`fb68f865` 的 `--worktree` 数据包 | error、warning、`gate-*`、`active-slot-mismatch`、`next-step-shape` 都为 0；本记录只有 `record-size`（info，13,458 字节）；OD-D510 读作 decided，决定者为本记录 |
| `ci-extract --rev 716bf0e3…`（模拟合并，第一父 koine@`672da470`） | 抽取器 exit 0，error 0；5 条 warning 与 `extractor-warnings.tsv` 相符 |
| 第一父的抽取器（本 PR 不改 `atlas/`）与推送程序的生成器 koine@`34e02e4b`（`last-push.json`，只读）以 `--ref` 读 head 与模拟合并 | 四次都 exit 0，各 639 条诊断，都是 info |
| `git merge-tree`：origin/main（koine@`672da470`）、koine#1200、koine#1201、koine#1204、koine#1207 | 与 origin/main 及 koine#1201、koine#1204、koine#1207 都不冲突；与 koine#1200 在状态页冲突 2 处，与 origin/main 对它的冲突处数相同，合并后 OD-D510 只有一行 |
| 改正（koine@`bc807ec3`）：全套；新两组在 koine@`a2e0cd21` 的 heavy.sh 上（只换被测脚本）；复核的探针 p1（`short_max_seconds` 6） | passed 269, failed 0，304 s，第一次完整运行，没有组要重跑；修前 passed 11, failed 2，败的是 `t_backfill_chain` 的两条（`t_backfill_edges` 测已有的行为，修前也过）；p1：队首在 A、B 结束之后 4.12 s 开始（改前 9.94 s），少于 6 s |

最终 head 上的检查与 origin/main 其后的移动见 PR 正文。

## 发现

- （低）先例记录 `2026-12-11-pusher-timeout.md` 的 :12、:67、:73 写了代理的模型与推理等级，与 ADR-0084 决策 21 不合；不在本 PR 改。
- （低）`tools/heavy/README.md` 所引开发材料的目录 `artifacts/casxi-cas/scratch/check-speed/` 已不存在（koine@a2e0cd21:tools/heavy/README.md:537 的 `heavy_log_report.py`，另 :19–21、:545）；不在本 PR 改。

## 审查

- 复核 1（看 koine@`a2e0cd21`）：改后可合并，中 3、低 6；中 1 为已回填的槽没有算作队首的，回填可以接力，使本可马上开始的队首推迟到入队后近 30 分钟，超出 OD-D510 所选项说明的约 15 分钟，已照推荐改法改为把回填占着的普通槽算作队首的并加回归测试；全套经活锁 passed 256、failed 0。报告为工件目录 `reviewer/report.md`（SHA-256 `426ea7b5…`）。项目会话的处置：
  - 中 1，采纳：只算活的 v2 租约中、目录有 `backfill` 文件的普通槽（见[改法](#改法)）；回归测试 `t_backfill_chain`；README 的上界、Backfill、“Changes in 2.1.0”与代码注释同改，本记录补回所选项说明的末句。
  - 中 2，采纳：本记录与 PR 正文不写档位与模型名。
  - 中 3，采纳：新组 `t_backfill_edges` 覆盖其第 2–6 种情形，第 1 种随中 1。
  - 低 1–5，采纳：`ticket_age` 的行号；README 全套用时改为约五分钟；README 回退一条补半句；上界的依赖补两点（README 与本记录）；README 与 DEPLOY 写明 `short_max_seconds = 0` 也让 short 任务都记 `short-overrun`。
  - 低 6，不采纳：`defer` 照 README 写的“on each change of reason”只按原因去重，保持现状。
  - 改动之前就有的两条为文档漂移，照 TS-08 为低级，见[发现](#发现)。
- 改正：改正者 1 名（未参与写作与复核），代码、测试、README 与 DEPLOY 改于 koine@`bc807ec3`，本记录改于其后的提交；派单与写作派单同目录（`maint-heavy-short-backfill-fixer-prompt.md`，SHA-256 `7bd9477c…`），报告为工件目录 `fix-r1/fixer-report.md`。
- 核对 1：〔待派〕

## 后续

- 部署（OD-D510 第 2 题）：合并之后由项目会话照 `tools/heavy/DEPLOY.md` 从 2.0.1 换到 2.1.0，证据存工件目录 `deploy/`，换前换后告诉负责人；本 PR 不部署、不动 `locks/` 下的任何文件。旧实例在最后一个 2.0.1 作业结束时结束（DEPLOY 第 4.4 步）。
- 项目组 `AGENTS.md`（仓库外，本 PR 不改）：“重任务”一节的短任务一条建议加一句，short 任务还可以占队首暂时用不上的空闲普通槽（回填，有 OD-D510 的保护），超过 15 分钟记 `short-overrun`，别人的等待靠它守时；改不改由负责人定。
- 告知：heavy.sh 是本机各项目会话共用的锁，状态页是共享页面。开 PR、进队之前与部署之后由项目会话告知 krepi、kalyx、kosmo、kyto 与 krino 的项目会话：状态页只加 OD-D510 一行；部署之后 `--short` 任务在 `--need 2`、`--need 3` 的任务等槽时可以先用空着的普通槽，命令都不用改。
- 没有高、中级的发现；低级两条见[发现](#发现)。
