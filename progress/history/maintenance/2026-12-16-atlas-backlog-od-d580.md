---
kind: maintenance
date: 2026-12-16
findings: [DD-396, DD-397]
resolves: [DD-341, DD-347, DD-349, DD-350, DD-351, DD-356, DD-358, DD-360, DD-366, OD-D580]
---

# 2026-12-16：`atlas/` 积压的 9 条发现一并修（OD-D580，DD-341 第 (2) 种、DD-347、DD-349–DD-351、DD-356、DD-358、DD-360、DD-366）

- 日期/时区：2026-12-16（America/Los_Angeles）。

## 依据

- 负责人选推荐项 OD-D580（见[负责人的决定](#负责人的决定)）：0.3 状态页上排给“下一个 `atlas/` 维护 PR”的 9 条 OPEN 发现由一个维护 PR 一并修，与 OD-D578、OD-D579 的小维护 PR 并行派。各行的“建议归属”写了做法的照做；DD-356、DD-358 两行所引的 OD-D327 定的是派的档位，该号已照 OD-D532 清出“已决定”（[od-d532-cleared.tsv](../../data/koine-0.3/od-d532-cleared.tsv) 第 118 行）。
- 不对应任务行、不占活动位、不计预算（同 OD-D522、OD-D576 第 3 题的先例）；不写 ADR：规则页不改，改的是实现与测试，各条的说法只写在 `atlas/README.md` 与代码注释。先例：[OD-D522 的维护记录](2026-12-13-ledger-agent-halfopen-cli-edges.md)（koine#1224，DD-341 第 (1) 种在那里处置）。
- 执行：写作者代理 1 名，分支 `koine/maint-atlas-backlog-od-d580`，基点 koine@`0a6cccff`，先用 Skill 工具调用 `koine-line`、`koine-impl-pr` 与 `koine-record`；原始输出在项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-03/maint-atlas-backlog-od-d580/`（不入库，下称工件目录），重现在 `repro/<DD>/`。

## 问题

9 条都在 [koine 0.3 状态](../../projects/koine-0.3.md)的发现登记（中），各行的钉行到基点都未移（只 DD-349 的 `labels.ts` 因本 PR 移到 `:270`）。逐条在 main 上重现：

- **DD-341 第 (2) 种**（koine@1a1ccc9a:atlas/ledger/agent/socket.ts:103–108）：探针（答复 2 MiB、对端半开不读）在 koine@`9308a20e` 上 3 s 与 32 s 后代理各仍留 1 条连接。
- **DD-347**：在 koine@`9308a20e` 上以 `--diff-list` 读，(a) 类 7 行，其中 3 行是本条的三份 krepi 计划变更（`task` 由正文推出 `krepi/0.1/F01`、`krepi/0.1/F01`、`krepi/0.1/V00/T17`）。
- **DD-349**（koine@da80469d:atlas/extractor/timeline.ts:763、:1199，按日归属 :764，koine@da80469d:atlas/extractor/sources/components.ts:85）：koine#1120–koine#1322 中合并的 200 个 PR，161 个的合并提交时刻早于 GitHub 的合并时间 483–1181 s；跨洛杉矶午夜的 2 个按日归属早一天：koine#1190（提交者 2026-12-12T07:44:34Z，合并 08:00:31Z）、koine#1253（2026-12-14T07:58:43Z，08:17:02Z）。
- **DD-350**（koine@da80469d:atlas/tests/ledger/answers.test.ts:27）：以符号链接作 `TMPDIR`，koine@`9308a20e` 上 2 败 30 过，真实目录 32 过。
- **DD-351、DD-358**：照派单在拆分 `check`（koine#1308）之后的工作流与本机经锁的运行中各看一次，都没有重现：CI 运行 49949879958（koine@`0a6cccff`）中 `agent-process.test.ts:64` 2911 ms、`:97` 1105 ms；本机经锁 2196 ms、875 ms，`slug.test.ts:50` 8749 ms（CI 中没有 casxi-build，跳过）。登记的读数（负载约 57 时 21,262 ms、5,005 与 5,869 ms，`slug` 60,511 ms）作重现。同次失败的另三例在 CI 上为 6695 ms（`ledger-refs`，时限 60 s）、693 ms（`reconcile` no 20，30 s）、5399 ms（`import`，60 s）；`test-service` 的 4 例是 `TMPDIR` 太长（socket 路径过 104 字节，`atlas/README.md` 已写明要短的 `TMPDIR`），不是时限。
- **DD-356**（koine@eb84305a:atlas/ledger/rollback/rollback.ts:200）：新例在基点上败，预留行渲染为 IN PROGRESS（应为 PLANNED）。
- **DD-360**（koine@52bf3f86:atlas/extractor/lib/three-cells.ts:265–271、:302–313）：在 koine@`9308a20e` 上“共用 0.2、0.3：N11”过门。
- **DD-366**（koine@ae74e3ab:atlas/extractor/lib/three-cells.ts:524、:843、:852–863）：在 koine@`9308a20e` 上以“。”连成一句的前提与待决定过门，读法把“前提：”的引用读作提及。

## 负责人的决定

- **OD-D580**：项目会话（Koine 0.3）以问题工具问一题怎样分 PR，选推荐项“两个 PR，现在都派”：小 PR 修 DD-394、补 DD-386 的两处文档、登 OD-D578、OD-D579；本 PR 一并修积压 9 条（另两项为“全部并成一个 PR”“只做小的，积压以后再说”）。回答文件 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261217T0104Z.json`（SHA-256 `60f66b38b9aafd546abd7c2a1d48415fa6bb64446bc456e99d6ee279414b483e`，`answered_before` 2026-12-17T01:04:13Z）。把发现交给维护 PR 的分法与时机，同 OD-D522，照“登不登号”一条登号；本记录把它登进“已决定”。

## 改法

| 条 | 位置（新） | 改动 |
| --- | --- | --- |
| DD-341 (2) | koine@135d97dd:atlas/ledger/agent/socket.ts:117–125 | `endThenClose` 交出答复或拒绝时另起上限计时 `ANSWER_FLUSH_MS`（30 s，`SocketOptions.flushLimitMs` 供测试）：到时没写完也 `destroy`，写完则照旧 1 s 后关。30 s 取最大的正常答复在慢读者上也写得完、又不让不读的对端久占连接 |
| DD-347 | koine@135d97dd:atlas/extractor/sources/records.ts:2011–2018，koine@135d97dd:atlas/extractor/diff-list.ts:242–244 | 生效日（`SPEC_GATE_FROM`）之前、写了 `tasks` 而没写 `task` 的计划变更不推 `task`：回填已给每份属任务的写了 `task`，没写的是跨任务的那种（ADR-0081 决策 5）；差异清单中它的 `task` 由 (a) 改为 (b)；正文读不出任务的不动。只限生效日之前：生效日起门不要 `task`，正文读出的是对的（如 `koine/0.3/A04/T04` 的计划变更）。全库只这 3 份变，`krepi/0.1/F01` 不再挂前两份，`krepi/0.1/V00/T17` 不再挂第三份的两个数据文件 |
| DD-349 | koine@135d97dd:atlas/shared/model.ts:921–926，koine@135d97dd:atlas/src/lib/labels.ts:142–143、:270，koine@135d97dd:atlas/src/views/entity/PrPage.tsx:47 | 读法不改。字段注释写明是合并提交的提交者时刻、经队列为进队时刻、按日归属可能早一天；字段标签改为“合并提交时刻”，PR 页头一项同名并带提示 |
| DD-350 | koine@135d97dd:atlas/tests/ledger/answers.test.ts:28 | `tmp()` 返回 `realpathSync(mkdtempSync(…))` |
| DD-351 | koine@135d97dd:atlas/tests/ledger/agent-process.test.ts:41、:117–129 | `LIMIT` 20 s 改为同文件其余起子进程的例所用的 60 s（理由写在注释）；原来的墙钟上界（`< 5000` ms）改为：fetch 失败（假 git 睡 600 s，只有被杀才结束），且它的进程已不在 |
| DD-356 | koine@135d97dd:atlas/ledger/rollback/rollback.ts:207，koine@135d97dd:atlas/ledger/rollback/main.ts:208、:214 | `RollbackInput` 加可选的 `work`；`rollback/main.ts` 以 `activeSlots(planStage, facts, spec)` 给，`facts` 与 `nextSteps` 共用，取 `--rev` 所在阶段的 N（DD-233，同导出的 T56；改正 1：koine@0c4bc81e:atlas/ledger/rollback/main.ts:205） |
| DD-358 | koine@135d97dd:atlas/tests/lib/slug.test.ts:51 | 该例自带 180 s 时限，理由写在注释 |
| DD-360 | koine@135d97dd:atlas/extractor/lib/three-cells.ts:289–290 | 带部分名的部分其头多于一项时报问题（门报 `spec-cell-value`） |
| DD-366 | koine@135d97dd:atlas/extractor/lib/three-cells.ts:518、:531–544、:864，koine@135d97dd:atlas/extractor/spec-gate.ts:603 | `prerequisiteProblems` 加 `{ pending }`：待决定的分句写了“前提：”或“见”即报问题；门对 L10 给，`readPrerequisites` 照它自己的给 |

另：DD-341 一并给 `atlas/tests/ledger/rollback.test.ts` M-5 一例的末行加地板消息的断言（DD-341 一行的去向）；`atlas/README.md` 各处同改；每条加回归（DD-349 只改注释与标签，没有）。改正 1 给 DD-356 加一例（koine@0c4bc81e:atlas/tests/ledger/rollback.test.ts:191）：切换之后另写 koine 0.2 的 `slots.set`（1 个活动位），`--rev` 的计划把未开工的 A05/T02 排在已开工的 A05/T01 之前，回退页各任务的工作态等于 `ledgerSlots` 给的；另照复核 1 低 7 改 koine@0c4bc81e:atlas/ledger/agent/socket.ts:104–106 的注释（`preview` 逐条带回事件，答复至多约与请求同量）。

## 检查

日志在工件目录 `checks/<head8>/`，重任务经 `heavy.sh`，`TMPDIR` 在 `/Volumes/Repository/rcT/maint-atlas-backlog-od-d580/`；改正 1 的在 `fix1/checks/`（`TMPDIR` 在 `/Volumes/Repository/rcT/backlog-fix1/`；代码与测试在 koine@`0c4bc81e` 上读，其后的提交不改 `atlas/`）；逐项读数与运行号见 PR 正文。

| 检查 | 结果 |
| --- | --- |
| 回归在基点的代码上（克隆中） | DD-341 (2)：`expected false to be true`（5059 ms）；DD-347、DD-356、DD-360、DD-366（4 例）都败；DD-350：符号链接 `TMPDIR` 下 2 败 |
| 回归在 head 上 | 都过 |
| 改正 1 的新例，`rollback/main.ts` 逆向为 koine@`3fdefe98` 的（改正 1 的 worktree 中） | 败（`koine/0.3/A05/T01` 页上为 BLOCKED，T56 为 IN PROGRESS）；还原后过 |
| DD-360、DD-366 的全页扫描（所有判的页，改前与改后） | 没有页新出问题；人为注入“共用 0.1、0.2：电源一份”时改前 0、改后 1 |
| `git diff --check origin/main...HEAD`、typecheck | 没有输出；退出 0 |
| 改到的测试文件，`tests/diff`、`tests/gate`、`tests/plans`、`tests/records`、`tests/stages`、`tests/links`、`tests/ledger`（`--short`） | 64 个文件、1,563 例：1,562 过、1 跳过（`nobody` 一例只在 CI）；照 `atlas/README.md` 起了临时 PostgreSQL 17，没有它时 `rebuild`、`test-service` 的 12 例败；改正 1：1,564 例，1,563 过、1 跳过 |
| 全量 vitest（4 片，`LEDGER_NATIVE_REQUIRED=1`） | koine@`3fdefe98`：第 3 片首跑 2 败，DD-323（`tests/lib/repos.test.ts:70`，本机 main 的头是合并提交）与 `rollback.test.ts` 的 DD-337 一例（fixture 的 `git hash-object` 23,745 ms，被 DD-297 的 20 s 守卫杀掉）；该片重跑只剩 DD-323；171 个文件、3,009 例：3,005 过、3 跳过、1 败；四片 163、256、171、222 s，共 812 s，另加重跑 83 s。改正 1（koine@`0c4bc81e` 加本记录与状态页的改动，临时 PostgreSQL 17）：171 个文件、3,010 例：3,006 过、3 跳过、1 败（DD-323），四片 133、264、147、165 s |
| `--worktree` 数据包与差异清单 | error、warning、`gate-*`、`active-slot-mismatch`、`next-step-shape` 都为 0；状态页没有新诊断，本记录只有 `record-size`（info，超过 8 KiB：9 条各有重现、改法与新旧钉行）；OD-D580 为 decided、决定者为本记录、不带任务，9 条读作 resolved。差异清单 (a) 类：main（koine@`9308a20e`）7 行，本分支 4 行：DD-347 的 3 行改为 (b)，余下 4 行：DD-340 的 no 435、440（承接 `koine/0.3/A02/T01`，开工之前了结）与 krepi F04/T07、F06/T01 的前提两行（DD-339 处置后仍为 (a)，见 DD-396）。改正 1（koine@`0c4bc81e` 加本记录与状态页的改动）：同上，DD-396 为 open、来源为本记录 |
| `ci-extract`（模拟合并）与两个读者 `--ref` | 模拟合并与填了假定审查的一份：抽取器都退出 0，error 0；以本机路径为 origin 的克隆（写作者）多一条 `repo-no-origin`，`ci-extract` 退出 1；以 GitHub 为 origin 的克隆（`--reference` 主 checkout）退出 0，warning 5 条 `repo-missing` 与 `extractor-warnings.tsv` 5/5 相合（复核 1；改正 1 同）。第一父的抽取器（koine@`17c3ed3e`）与推送程序的生成器（koine@`b5c3233f`）各以 `--ref` 读 head、模拟合并与填后的一份，六次都退出 0；改正 1 以 koine@`71ff4272` 与 koine@`b5c3233f` 读 head 与模拟合并，四次都退出 0 |
| `git merge-tree`（改正 1 结束时） | origin/main koine@`10f932c3`（koine#1327、koine#1328、koine#1331、koine#1332 已合，没有别的开着的 koine PR）：只状态页冲突 3 处，照 koine#1327 先合解：“已决定”为 OD-D578、OD-D579、OD-D580，发现登记为 DD-390–DD-393、DD-395、DD-396（DD-394 已移走），“已处置”为 DD-386、DD-394 之后接 9 行；解后的数据包 error、warning 0，(a) 4 行 |

## 审查

- 复核 1（未参与编写）看 koine@`3fdefe98`：改后可合并，意见中 2、低 9。
  - 中 1：回退取 facts 时补上阶段（DD-233），使回退页的工作态与 T56 一致。
  - 中 2：差异清单 krepi F04/T07、F06/T01 两行前提仍为 (a)、没有承接，登记为 DD-396。
  - 9 条逐条把源码逆向重跑，确定性的 6 条改前失败、改后通过；全页扫描与实体差异都没有旁及。
  - 报告为工件目录 `rev1/report.md`，SHA-256 `fe2835cef7a44fac018c5fc6040634c884bb27b19ef3198d7c54532a5316ed37`。
- 改正 1：改正者 1 名（属写作一方，未参与复核），照项目会话的处置改中 1、中 2 与低 1–8（低 9 改 PR 正文；中 2 登为 DD-396，承接 `koine/0.3/A02/T01`）；代码与用例在 koine@`0c4bc81e`，记录与状态页在其后的提交；新例在 `rollback/main.ts` 逆向为 koine@`3fdefe98` 的时败、还原后过；派单 `koine-03/takeover-20261206/maint-atlas-backlog-od-d580-fix1-prompt.md`（SHA-256 `17072868d0114192302e31e4312b13dfd052f1028d3377e4af7c3c56845e4d3c`），报告为工件目录 `fix1/report.md`。
- 核对 1（未参与编写、复核与改正）看 koine@`eee8e340`：通过，中 1、低 4。改正 1 与复核 1 及项目会话的处置相符；新例在 `rollback/main.ts` 逆向为 koine@`3fdefe98` 的时败、还原后过；合并提交两侧各只含对方的改动，状态页与改正 1 的解法逐字节相同；`check`、镜像与 e2e 都通过。中 1 登为 DD-397。报告为工件目录 `ver1/report.md`，SHA-256 `f9784f653cb097b4f7eeeb52d5a18572bee8a8b11494331f91d368cc88434944`。

## 发现

- （中）DD-396（复核 1 中 2）：DD-339 处置之后，差异清单仍以 (a) 列出 krepi 的两行前提（koine@3fdefe98:plans/krepi-0.1-f04.md:33、koine@3fdefe98:plans/krepi-0.1-f06.md:20）：判据原文仍写锁定的版本，前提表的 `#D1` 两行只以 (b) 另列；`koine/0.3/C00/T04` 已关闭，没有承接，阶段门第 13 项要 `koine/0.3/A02/T01` 开工提交上 (a) 类为 0。照项目会话的处置（复核 1 推荐项）交 `koine/0.3/A02/T01`，开工之前与 DD-340 同一时点了结；登记于 [koine 0.3 状态](../../projects/koine-0.3.md#发现登记)。
- （中）DD-397（核对 1 中 1）：影子对照算导出一侧的“下一步”时 facts 不带阶段（koine@eee8e340:atlas/ledger/shadow/main.ts:128），导出的 T56 带（DD-233），与复核 1 中 1 同类；登记于 [koine 0.3 状态](../../projects/koine-0.3.md#发现登记)。
- （低）站点 PR 列表的排序与日期筛选与 PR 页的徽标“未读到合并时间”仍以“合并时间”为名（koine@0a6cccff:atlas/src/views/lists/prs/PrsView.tsx:173、:214–216，koine@3fdefe98:atlas/src/views/entity/PrPage.tsx:114），读的是同一字段；本 PR 照 DD-349 的去向只改字段标签与 PR 页，`e2e` 以“合并时间筛选”找按钮，列表要改名时一并改。

## 后续

- **DD-341 第 (2) 种要随下一次台账代理重装生效**：它改代理的 bundle；本 PR 不建、不装 bundle，不碰已装的代理。
- **DD-347、DD-356 的前提此后满足**：DD-347 是 `koine/0.3/A02/T01` 开工之前（[阶段门](../../../plans/koine-0.3.md#阶段门)第 13 项）；DD-356 是 `koine/0.3/C01/T00` D5 的回退演练之前。差异清单其余 (a) 行由 DD-340 与 DD-396 承接，都在 `koine/0.3/A02/T01` 开工之前了结。
- 本 PR 改 [koine 0.3 状态](../../projects/koine-0.3.md)（共享页面），照“共享页面的改动”由项目会话告知；抽取器诊断的变化（DD-347、DD-360、DD-366）见 PR 正文。
