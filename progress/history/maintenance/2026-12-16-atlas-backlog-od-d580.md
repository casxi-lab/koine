---
kind: maintenance
date: 2026-12-16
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

- **OD-D580**：项目会话（Koine 0.3）以问题工具问一题怎样分 PR，选推荐项“两个 PR，现在都派”：小 PR 修 DD-394、补 DD-386 的两处文档、登 OD-D578、OD-D579；本 PR 一并修积压 9 条（另两项为“全部并成一个 PR”“只做小的，积压以后再说”）。回答文件 `koine-03/owner-answers-koine-20261217T0104Z.json`（SHA-256 `60f66b38b9aafd546abd7c2a1d48415fa6bb64446bc456e99d6ee279414b483e`，`answered_before` 2026-12-17T01:04:13Z）。把发现交给维护 PR 的分法与时机，同 OD-D522，照“登不登号”一条登号；本记录把它登进“已决定”。

## 改法

| 条 | 位置（新） | 改动 |
| --- | --- | --- |
| DD-341 (2) | koine@135d97dd:atlas/ledger/agent/socket.ts:117–125 | `endThenClose` 交出答复或拒绝时另起上限计时 `ANSWER_FLUSH_MS`（30 s，`SocketOptions.flushLimitMs` 供测试）：到时没写完也 `destroy`，写完则照旧 1 s 后关。30 s 取最大的正常答复在慢读者上也写得完、又不让不读的对端久占连接 |
| DD-347 | koine@135d97dd:atlas/extractor/sources/records.ts:2011–2018，koine@135d97dd:atlas/extractor/diff-list.ts:242–244 | 生效日（`SPEC_GATE_FROM`）之前、写了 `tasks` 而没写 `task` 的计划变更不推 `task`：回填已给每份属任务的写了 `task`，没写的是跨任务的那种（ADR-0081 决策 5）；差异清单中它的 `task` 由 (a) 改为 (b)；正文读不出任务的不动。只限生效日之前：生效日起门不要 `task`，正文读出的是对的（如 `koine/0.3/A04/T04` 的计划变更）。全库只这 3 份变，`krepi/0.1/F01` 不再挂前两份，`krepi/0.1/V00/T17` 不再挂第三份的两个数据文件 |
| DD-349 | koine@135d97dd:atlas/shared/model.ts:921–926，koine@135d97dd:atlas/src/lib/labels.ts:142–143、:270，koine@135d97dd:atlas/src/views/entity/PrPage.tsx:47 | 读法不改。字段注释写明是合并提交的提交者时刻、经队列为进队时刻、按日归属可能早一天；字段标签改为“合并提交时刻”，PR 页头一项同名并带提示 |
| DD-350 | koine@135d97dd:atlas/tests/ledger/answers.test.ts:28 | `tmp()` 返回 `realpathSync(mkdtempSync(…))` |
| DD-351 | koine@135d97dd:atlas/tests/ledger/agent-process.test.ts:41、:117–129 | `LIMIT` 20 s 改为同文件其余起子进程的例所用的 60 s（理由写在注释）；原来的墙钟上界（`< 5000` ms）改为：fetch 失败（假 git 睡 600 s，只有被杀才结束），且它的进程已不在 |
| DD-356 | koine@135d97dd:atlas/ledger/rollback/rollback.ts:207，koine@135d97dd:atlas/ledger/rollback/main.ts:208、:214 | `RollbackInput` 加可选的 `work`；`rollback/main.ts` 以 `activeSlots(planStage, facts, spec)` 给，`facts` 与 `nextSteps` 共用 |
| DD-358 | koine@135d97dd:atlas/tests/lib/slug.test.ts:51 | 该例自带 180 s 时限，理由写在注释 |
| DD-360 | koine@135d97dd:atlas/extractor/lib/three-cells.ts:289–290 | 带部分名的部分其头多于一项时报问题（门报 `spec-cell-value`） |
| DD-366 | koine@135d97dd:atlas/extractor/lib/three-cells.ts:518、:531–544、:864，koine@135d97dd:atlas/extractor/spec-gate.ts:603 | `prerequisiteProblems` 加 `{ pending }`：待决定的分句写了“前提：”或“见”即报问题；门对 L10 给，`readPrerequisites` 照它自己的给 |

另：DD-341 一并给 `atlas/tests/ledger/rollback.test.ts` M-5 一例的末行加地板消息的断言（DD-341 一行的去向）；`atlas/README.md` 各处同改；每条加回归（DD-349 只改注释与标签，没有）。

## 检查

日志在工件目录 `checks/<head8>/`，重任务经 `heavy.sh`，`TMPDIR` 在 `/Volumes/Repository/rcT/maint-atlas-backlog-od-d580/`；逐项读数与运行号见 PR 正文。

| 检查 | 结果 |
| --- | --- |
| 回归在基点的代码上（克隆中） | DD-341 (2)：`expected false to be true`（5059 ms）；DD-347、DD-356、DD-360、DD-366（4 例）都败；DD-350：符号链接 `TMPDIR` 下 2 败 |
| 回归在 head 上 | 都过 |
| DD-360、DD-366 的全页扫描（所有判的页，改前与改后） | 没有页新出问题；人为注入“共用 0.1、0.2：电源一份”时改前 0、改后 1 |
| `git diff --check origin/main...HEAD`、typecheck | 没有输出；退出 0 |
| 改到的测试文件，`tests/diff`、`tests/gate`、`tests/plans`、`tests/records`、`tests/stages`、`tests/links`、`tests/ledger`（`--short`） | 64 个文件、1,563 例：1,562 过、1 跳过（`nobody` 一例只在 CI）；照 `atlas/README.md` 起了临时 PostgreSQL 17，没有它时 `rebuild`、`test-service` 的 12 例败 |
| 全量 vitest（4 片，`LEDGER_NATIVE_REQUIRED=1`） | 171 个文件、3,009 例：3,005 过、3 跳过、1 败，只 `tests/lib/repos.test.ts:70`（DD-323，本机 main 的头是合并提交）；四片共 527 s |
| `--worktree` 数据包与差异清单 | error、warning、`gate-*`、`active-slot-mismatch`、`next-step-shape` 都为 0；状态页没有新诊断，本记录只有 `record-size`（info，超过 8 KiB：9 条各有重现、改法与新旧钉行）；OD-D580 为 decided、决定者为本记录、不带任务，9 条读作 resolved。差异清单 (a) 类：main（koine@`9308a20e`）7 行，本分支 4 行：DD-347 的 3 行改为 (b)，余下是 DD-340 的 no 435、440 与 krepi F04/T07、F06/T01 的前提两行（都归 `koine/0.3/C00/T04`） |
| `ci-extract`（模拟合并）与两个读者 `--ref` | 模拟合并与填了假定审查的一份：抽取器都退出 0，error 0；warning 6 条，登记过的 5 条 `repo-missing` 之外是克隆的 origin 为本机路径引起的 `repo-no-origin`（CI 的检出没有这条），只它与 `extractor-warnings.tsv` 不合，`ci-extract` 因此退出 1。第一父的抽取器（koine@`17c3ed3e`）与推送程序的生成器（koine@`b5c3233f`）各以 `--ref` 读 head、模拟合并与填后的一份，六次都退出 0 |
| `git merge-tree` | origin/main 干净；koine#1327：状态页两处冲突，都是“已决定”“已处置”表尾的相邻插入，两边都留、按编号排 |

## 审查

〔推送后由项目会话填〕

## 发现

- （低）站点 PR 列表的排序与日期筛选仍以“合并时间”为名（koine@0a6cccff:atlas/src/views/lists/prs/PrsView.tsx:173、:214–216），读的是同一字段；本 PR 照 DD-349 的去向只改字段标签与 PR 页，`e2e` 以“合并时间筛选”找按钮，列表要改名时一并改。

## 后续

- **DD-341 第 (2) 种要随下一次台账代理重装生效**：它改代理的 bundle；本 PR 不建、不装 bundle，不碰已装的代理。
- **DD-347、DD-356 的前提此后满足**：DD-347 是 `koine/0.3/A02/T01` 开工之前（[阶段门](../../../plans/koine-0.3.md#阶段门)第 13 项）；DD-356 是 `koine/0.3/C01/T00` D5 的回退演练之前。差异清单其余 (a) 行见[检查](#检查)。
- 本 PR 改 [koine 0.3 状态](../../projects/koine-0.3.md)（共享页面），照“共享页面的改动”由项目会话告知；抽取器诊断的变化（DD-347、DD-360、DD-366）见 PR 正文。
