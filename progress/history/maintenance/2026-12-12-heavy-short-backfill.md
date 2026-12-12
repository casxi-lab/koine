---
kind: maintenance
date: 2026-12-12
resolves: [OD-D510]
---

# 2026-12-12：heavy.sh 2.1.0，`--short` 任务回填队首用不上的空闲普通槽（OD-D510）

- 日期/时区：2026-12-12（America/Los_Angeles）。
- 依据：负责人在对话中要求“short 锁改为在其他槽位空闲时可占用其他槽位”，以 OD-D510 定了规则与保护（见[负责人的决定](#负责人的决定)）。维护 PR：不对应任务行，不占活动位，不计入任何预算（先例 OD-D479、OD-D507 的维护 PR）；负责人直接定了规则，不写 ADR。OD-D509 不在本记录登记。
- 执行：写作者 1 名（opus，推理等级 xhigh），分支 `koine/maint-heavy-short-backfill`，基点 koine@`672da470`（koine#1199 的合并）；派单 `doc-governance-2026-11-17/koine-03/takeover-20261206/maint-heavy-short-backfill-writer-prompt.md`（SHA-256 `3fddf9073193cee70d023b2fda9f0df57a6207e1e4f9d73b8ac2470f4c720a18`）；先用 Skill 工具调用 `koine-line` 与 `koine-record`。原始输出在项目组工件目录 `doc-governance-2026-11-17/koine-03/maint-heavy-short-backfill/`（不入库，下称工件目录）。

## 问题

- 装着的版本：`artifacts/casxi-cas/locks/` 的 heavy.sh 2.0.1、heavy.conf、README.md 与 koine@`672da470` 的 `tools/heavy/` 逐字节相同（与其 `SHA256SUMS` 相符）；heavy.conf 为 `slots = 3`、`short_slots = 1`、`short_max_seconds = 900`。
- 现在的规则：普通槽只放队首，且只在它能一次拿齐 `--need` 时放，“no backfilling”（koine@672da470:tools/heavy/README.md:145–148）；short 任务先占 short 槽，只有 short 槽没有空且自己是队首时才占普通槽（同文件 :178–184；代码 koine@672da470:tools/heavy/heavy.sh:1174–1183，其后 :1187 起是 v1 等待者的让位，:1205–1206 是内存准入）。所以队首（`--need 2`、`--front --need 2` 的检查）凑不够槽而 short 槽被占时，后来的 short 任务也不能用那个空着的普通槽。`short-overrun` 只记 short 车道（koine@672da470:tools/heavy/heavy.sh:1418）。
- 实况（只读）：`--status`（工件目录 `live/status-20261212T215906Z.txt`）4 个槽都占着、无人排队。日志（11 月与 12 月的 `locks/log/heavy-2026-1{1,2}.jsonl`）由脚本 `scripts/count_backfill.py`（SHA-256 `371cceb624b412cfcf736a6115993c09ecc3966c46cb5cb0546989535481cb6b`）按事件重放占槽与排队（enqueue、admit、release、reclaim、abandon、reclaim-ticket、nested 等；v1 不记日志，看不到；被越过的停住票不另算），数 12 月 1 日至 12 日 short 票排队而普通槽空着的时间（`live/count-backfill-dec.txt`）：照 2.1.0 规则可回填的只有 7 段（每段至少一个轮询 5 s），共 280 s、最长 69 s，都在 12 月 2 日、在两个 `--need 3` 队首之后；余下的几乎都是内存准入在推迟（队首或该 short 票自己的最后一个 `defer` 为 `swap-rate`，按每张等待的 short 票累计约 61,000 s），回填不改它。两个月的 enqueue 中 short 1 槽 42,958 个，`--need 2` 的普通票 13、`--front --need 2` 7、`--need 3` 3，`--short --need 2` 1 个。

## 负责人的决定

- **OD-D510**：项目会话“Koine 0.3 [03bef1]”以问题工具问两题。第 1 题（头“short 回填”）选推荐项“回填，加保护”：short 任务可以占队首暂时用不上的空闲普通槽；队首是 `--front` 票、或已等满 `short_max_seconds`（900 s）时，不再开始新的回填（另一项为“无条件回填”）。第 2 题（头“部署”，不另登号）选推荐项“项目会话照 DEPLOY.md 换”：合并之后由项目会话照 `tools/heavy/DEPLOY.md` 换 `heavy.sh` 与 `README.md`，写新文件再 `mv`，不停正在跑的任务，读数与证据存档，换前换后告诉负责人（另一项为“我自己换”）。
- 回答文件为项目组工件目录 `doc-governance-2026-11-17/koine-03/owner-answers-od-d510.json`，SHA-256 `5a23fbbede2207733ae1413968645bb8b660caed48abbeaafd83d94bb43c1b01`，`answered_before` 2026-12-12T21:50:26Z；题面导言同目录 `questions-od-d510.md`，SHA-256 `e9b9feba2a884ac53ac4620ab3e6946ff5a2be604908da1c459de0643739be29`，在作答之后补写（先问后写，与此前各题的次序不同）。

## 改法

代码与测试改于 koine@`be09dd9d`，下文 `heavy.sh` 的行号钉在它上面。

| 件 | 改动 |
| --- | --- |
| 回填（`heavy.sh`，`backfill_check` :586–599，等待循环 :1236–1251） | 一张 `--short` 票不是队首、按现有规则进不去（short 槽不服务它），在下列条件都满足时占空闲的普通槽：它是队首之后第一张 short 票；空闲普通槽够它的 `--need`、又少于队首的 `--need`（队首能拿齐就不回填，队首被内存准入或 v1 等待者推迟时也一样）；队首不是 `--front` 票；队首自入队已等了不到 `short_max_seconds`。之后照旧经 v1 等待者的让位与内存准入；short 槽有空时照旧先占 short 槽 |
| 队首的等待（`ticket_age` :561–577） | 读队首票的 `since`（各版本都以 `iso_s` 写到秒）算等了多久，不加票的字段；缺、格式不对、换算回去不等于原文（如 2 月 30 日）或在钟的前面时取保守的一边，当作已等满。换算不加模块：按公历算日数，以 `iso_s` 回写核对；1970–2100 年每隔约 3 天抽一个时刻比对 `gmtime`，15,611 个全对 |
| short 票之间的次序 | 只有排在最前、尚未被服务的那张 short 票可以回填，且只在它一次拿齐时；它拿不齐（`--short --need 2` 而只空 1 个）时，后面的 short 票也不回填。理由：同队列本身的规则，一串 1 槽的 short 任务不会饿死要 2 槽的 short 任务；这种票两个月只有 1 张，代价小。被 Ctrl-Z 停住、已被越过的票照旧不算 |
| 保护与上界 | 队首是 `--front` 票或已等满时不开始新的回填，记 `defer`（`reason` 为 `backfill-head-front` 或 `backfill-head-waited`，带队首的票号），已回填的任务不停。short 任务的时长只是约定（超时只记不停）。照约定，队首等着时占槽的回填都开始于它等满 `short_max_seconds` 之前、结束于等满两倍之前，所以队首拿到槽不晚于“没有回填时”与“入队后 2 × `short_max_seconds`（30 min）”中较晚的那个：本来就要等 15 min 以上的队首至多多等 15 min；`--front` 队首只受它到来之前开始的回填影响，也至多多等 15 min。依赖：short 任务守约定（超时的多拖多少由它定）、`short_max_seconds` 的现值、`since` 到秒的精度与本机的钟；内存准入与 v1 等待者照旧另会推迟队首 |
| `short-overrun` | 改为对每个 `--short` 任务都记，不论占哪种槽（:1492），带 `lane` 与 `backfill`。取舍：回填的上界靠 short 任务守时，约定属于任务而不属于槽；队首 short 任务占普通槽的现有情形一并记，日志才是守约的完整读数；代价是这类事件多一些 |
| 日志与 `--status` | `admit` 加 `backfill`（当时队首的票号）、`head_need`、`head_waited`；`release` 与 `short-overrun` 加 `backfill`；回填的租约目录多一个 `backfill` 文件（:1285），`--status` 在该槽一行标 `[backfill behind L<seq>]`，`--json` 的 holders 带 `backfill` |
| 版本 | 2.1.0（语义化版本的次版本：新增功能，票、租约、槽目录与 `heavy.conf` 的格式不变，旧读者不受影响）。比较版本的地方：嵌套调用的 `inline_try` 只分“租约锁为空（2.0.0）”与“非空”，2.1.0 写 `2.1.0`，读法不变；`--status` 与事件的 `v` 只是打印 |
| `README.md` | 版本与“Changes in 2.1.0”；Usage 的 `--short`、`--status` 两行注释；Policy 的 `short_slots`、`short_max_seconds`（0 即关掉回填）；Scheduling 的 Queue（“no backfilling”一句改掉）与 Short lane 改写为“Short lane and backfill”（短槽、回填、上界三条）；v1 compatibility 一句；新节“Upgrading from 2.0.1”；文件表加 `backfill`；Event log 的 `v`、`admit`、`defer`、`release`、`short-overrun`；Costs 一句；Tests 一段 |
| `DEPLOY.md` | 改为从 2.0.1 换到 2.1.0：预检的版本与 2.0.1 的三个 SHA-256、回退副本 `heavy-2.0.1.sh`、`README-2.0.1.md`、证据目录改为工件目录 `deploy/`、冒烟作业也可能经回填占普通槽（`admit` 带 `backfill`），`v` 为 `2.1.0`；回退与“Afterwards”同改：项目组 `AGENTS.md` 的建议（见[后续](#后续)）、告知六个项目会话；结构与“只写新文件再 `mv -f`”不变 |
| 测试（`tests/test_heavy.sh`） | 新组 `t_backfill`（基本回填与 `--status`；队首能拿齐时不回填；队首是 `--front`；`--short --need 2` 在前时后面的不回填；两张 1 槽 short 票先来先回填，先来的被 Ctrl-Z 停住不到越过的时限时后来的也不抢）、`t_backfill_guard`（队首等满之后不再回填、已回填的不停并记 `short-overrun`；内存准入推迟回填，以现有的内存读数注入；队首 short 任务占普通槽超时也记）、`t_backfill_upgrade`（见[混合版本](#混合版本)）；`tests/heavy-2.0.1.sh` 是 2.0.1 的逐字节副本（SHA-256 在测试中核对）；`t_upgrade` 改为读被测脚本的版本，不再写死 `2.0.1`；以闸门作业（`gatejob`）控制各任务何时结束 |
| `SHA256SUMS` | 照 DEPLOY 的命令重算：heavy.sh `256292476ee93a48006c63460495e7cb6d3937d1739cabae24a73125ea6f132b`，heavy.conf 不变，README.md `446e8a7d582817ddcd34ac7150b40a80ce75144256c5bfef0624798d8b5bd9d7` |
| [koine 0.3 状态](../../projects/koine-0.3.md) | “已决定”按编号加 OD-D510 一行 |

`heavy.conf` 不改：没有新键，`short_max_seconds` 兼作回填的上界。

## 混合版本

部署靠 rename，正在跑的 2.0.1 进程照旧跑 2.0.1 到结束（README “Upgrading from 2.0.1”）。逐条：

- 2.0.1 的队首遇到 2.1.0 的回填：2.1.0 的 short 票读队首的票（两版写法相同：`need`、`rank`、`since`）判断，保护对 2.0.1 的队首同样成立；2.0.1 的队首只看到槽被占，能拿齐时照旧被放行。
- 2.1.0 读 2.0.1 的票：格式相同。2.0.1 的 short 票从不回填；它是队首之后第一张 short 票时，2.1.0 的 short 票也不越过它回填，直到它照旧被服务；只在切换前已排队的 2.0.1 等待者还在时如此。
- 2.0.1 读 2.1.0 的租约与事件：租约锁写 `2.1.0`，非空，2.0.1 的 `inline_try` 照旧不建 `nested`，而 2.1.0 在放行时已建，嵌套调用照旧 inline；租约目录的 `backfill` 文件 2.0.1 不读，随租约删去；回填的槽在 2.0.1 看来是普通的占用。2.0.1 不读日志。
- 回退到 2.0.1 时，已回填的任务占着槽直到结束；2.1.0 的等待者被放行之前仍可能回填。

## 检查

代码与测试定于 koine@`be09dd9d`，其后的提交只改本记录与状态页。重任务都经 `heavy.sh`，TMPDIR 在工件目录下，日志在工件目录 `checks/<提交前 8 位>/`：

| 检查 | 结果 |
| --- | --- |
| `git diff --check 672da470...HEAD`、`/usr/bin/perl -c tools/heavy/heavy.sh`、`bash -n tools/heavy/tests/test_heavy.sh`、`shasum -a 256 -c SHA256SUMS` | 无输出；syntax OK；通过；三行 OK |
| 全套 `test_heavy.sh`（经活锁 `--short`，在 `tools/heavy/` 下；只用它在 `tests/run/` 下自建的私有锁目录，不碰 `locks/`） | koine@`be09dd9d` 第一次完整运行即全过：passed 256, failed 0，278 s；新三组各约 15 s、14 s、6 s；没有组要重跑 |
| 修复前失败：新三组在 2.0.1 上（`HEAVY_TEST_SRC=tests/heavy-2.0.1.sh`，只换被测脚本） | passed 6, failed 18：回填本身、`--status` 的标记、`release`、`short-overrun` 与 `defer` 的新字段和原因、队首 short 任务占普通槽的超时、混合版本中的回填都失败；通过的 6 条是“不回填”一侧（2.0.1 本就不回填）与收尾 |
| koine@`fb68f865` 的 `--worktree` 数据包 | error、warning、`gate-*`、`active-slot-mismatch`、`next-step-shape` 都为 0；本记录只有 `record-size`（info，13,458 字节）；OD-D510 读作 decided，决定者为本记录 |
| `ci-extract --rev 716bf0e3…`（模拟合并，第一父 koine@`672da470`） | 抽取器 exit 0，error 0；5 条 warning 与 `extractor-warnings.tsv` 相符 |
| 第一父的抽取器（本 PR 不改 `atlas/`）与推送程序的生成器 koine@`34e02e4b`（`last-push.json`，只读）以 `--ref` 读 head 与模拟合并 | 四次都 exit 0，各 639 条诊断，都是 info |
| `git merge-tree`：origin/main（koine@`672da470`）、koine#1200、koine#1201、koine#1204、koine#1207 | 与 origin/main 及 koine#1201、koine#1204、koine#1207 都不冲突；与 koine#1200 在状态页冲突 2 处，与 origin/main 对它的冲突处数相同，合并后 OD-D510 只有一行 |

最终 head 上的检查与 origin/main 其后的移动（koine#1201 已合并）见 PR 正文。

## 审查

〔待派〕

## 后续

- 部署（OD-D510 第 2 题）：合并之后由项目会话照 `tools/heavy/DEPLOY.md` 从 2.0.1 换到 2.1.0，证据存工件目录 `deploy/`，换前换后告诉负责人；本 PR 不部署、不动 `locks/` 下的任何文件。旧实例在最后一个 2.0.1 作业结束时结束（DEPLOY 第 4.4 步）。
- 项目组 `AGENTS.md`（仓库外，本 PR 不改）：“重任务”一节的短任务一条建议加一句，short 任务还可以占队首暂时用不上的空闲普通槽（回填，有 OD-D510 的保护），超过 15 分钟记 `short-overrun`，别人的等待靠它守时；改不改由负责人定。
- 告知：heavy.sh 是本机各项目会话共用的锁，状态页是共享页面。开 PR、进队之前与部署之后由项目会话告知 krepi、kalyx、kosmo、kyto 与 krino 的项目会话：状态页只加 OD-D510 一行；部署之后 `--short` 任务在 `--need 2`、`--need 3` 的任务等槽时可以先用空着的普通槽，命令都不用改。
- 没有新登记的发现。
