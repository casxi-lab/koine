---
kind: maintenance
date: 2026-12-21
resolves: [DD-432, OD-D622]
---

# 2026-12-21：单元测试分片的用时表改取最近五次运行的每文件中位用时（OD-D622，DD-432）

- 日期/时区：2026-12-21（America/Los_Angeles；读数与时刻写 UTC）。
- 执行：写作者代理 1 名（强档），分支 `docs/koine-od-d622-shard-table-median`，基点 koine@`cc7e4ea4`，先用 Skill 工具调用 `koine-line`、`koine-record` 与 `koine-plan-change`；原始输出在项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-03/maint-od-d622/`（不入库，下称工件目录）。

## 依据

- 负责人 OD-D622（见[负责人的决定](#负责人的决定)）：DD-432 的办法定为 (A)，由项目会话随一个维护 PR 改 `atlas/README.md`“Unit test shards”一节的“Refreshing the table”一条并扩 `timetable.py`。
- 维护 PR：不对应任务行、不占活动位、不计预算，同 [OD-D608 的维护记录](2026-12-19-atlas-test-shards-od-d608.md)（koine#1397）。`reviews` 不写（[历史记录](../../../docs/governance/metadata.md#历史记录)的种类表中 `maintenance` 另可用的键为“—”，同先例）。
- 不写 ADR 与计划变更记录：改的是 OD-D608 写进 README 的刷新做法，不改任务行、判据、预算与推进队列。[ADR-0101](../../../docs/decisions/0101-koine-check-parallel-jobs.md) 决策 4 定的是实施它的 PR 以一次运行重测、此后取 main 上的运行，正文不改、不加注记：“后续变更”的注记只在 ADR 之间的四种关系时必需（[ADR](../../../docs/governance/metadata.md#adr)），OD-D608、OD-D612、OD-D614 改同一节时也没有加（koine@cc7e4ea4:docs/decisions/0101-koine-check-parallel-jobs.md:22）。
- 只改文字：表照旧要求非负整数的毫秒（koine@cc7e4ea4:atlas/ci/test-shards.ts:35–37），五次的中位数是其中一次实测的 span，仍是整数；`atlas/` 的代码与测试不读 README 的这一节，不改；`koine-plan-change` 第 16 步所说的检查脚本与测试不涉及。本 PR 不刷新 `atlas/ci/test-shards.tsv`，台账代理不用重装。
- koine 0.3 为“台账”：OD-D622 不登页，记入处由本记录的 `resolves` 推出。DD-432（finding.open seq 7406，补记 seq 7412、7469）在 origin/ledger `b3fc14f3` 的快照中 OPEN、承接为空，维护记录可以处置（[发现](../../../docs/governance/metadata.md#发现)的“处置”一条）；现象、证据与建议在台账，不复述。

## 负责人的决定

- **OD-D622**：回答文件在项目组工件目录 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261220T1247Z.json`（SHA-256 `b83707ebf3ca1e446af01b55a6270543fa97b8afce2bd33b08447159e29a253d`）第 4 题（出自 koine#1437 复核 1 的 owner_items 第 1 条）；台账 `decision.open` seq 7464，`decision.answer` seq 7466。负责人选推荐项 (A)“近 3–5 次每文件中位用时”：以后刷新取最近 3–5 次同一组测试文件、单元测试全过的 main 推送运行，每个文件取中位用时；另两项为 (B)“一次运行，各片须在 ±5% 内”与 (C)“维持现状”。
- OD-D622 没定、又必须定的两处，README 照问题草稿的推荐项写，等负责人定（题面、选项与读数在工件目录 `questions.md`）：取几次（推荐总是最近五次：不足五次时等 main 上的推送运行，一次运行连同重跑只算一次）；“同一组测试文件”的读法（推荐同 (a) 的 the same files：其间没有增、删、改测试文件）。回答登号之后由项目会话补进本节与 `resolves`，选了别的项时 README 同改。

## 改法

`atlas/README.md`“Unit test shards”一节四处，行号为基点 koine@cc7e4ea4，逐句的原文与新文在 PR 正文：

| 位置 | 原来 | 改为 |
| --- | --- | --- |
| The time table（:1873） | 表中的毫秒是“一次运行”中该片作业所用的 | 是取表所据各次运行的中位数 |
| Refreshing the table（:1890–1903） | 取一次全过的完整运行，整表替换，不混用运行；四片之和等于 Duration；新表跑两次，与 the run before 比 | 取 main 上最近五次单元测试全过、同一组文件的推送运行（都为 `full`）；一次运行连同重跑只算一次，不足五次时等、不重跑凑数；每个文件取五次 span 的中位数（中间一次）；span 的读法不变；每次各自核对四片之和与 Duration，五次核对读到同样的文件，表改为核对每行是该文件五次 span 的中位数；跑两次，与所据各次运行比；注 OD-D622 与此前取一次运行 |
| When to refresh, and who（:1908–1911） | 刷新的 PR 与维护记录写明所取的那一次运行 | 写明所据的各次运行 |
| The thresholds' basis（:1920–1923） | (b) 的依据是“取自一次运行的表”的散布 | 改为定下 (b) 时取自一次运行的表的散布，数不变 |

同节其余各句不依赖“一次运行”：(a) 的“two complete runs of the same files”与加测试文件的 PR 所写的 span 照旧；新写法的“the same files”引用 (a) 的定义，重跑在 (a) 中仍算另一次运行，取表时不算，README 写明这一区别。

## 取数脚本

`timetable.py` 不入库（`koine/0.3/A04/T04` 批 1 的工件）。扩展版在工件目录 `scripts/timetable.py`（SHA-256 `1d4f504ed5d7afea556b4ec2b69b253f169251d6d1d20577794f923d11a07bf9`），从现版本（SHA-256 `f7c97d33d45a7833b422065a225f3faddfb3cd47fb4c6a1c241d818811686646`，原样留作 `scripts/timetable.orig.py`）复制再改，只用标准库，读日志的 `runlib.py` 原样复制（SHA-256 `42e15eea85b76c7aa2e648d38ebaaaaccc61a0bfbb0d9e3bd62d5da7942a747d`）：

- 接受多次运行，每次照现版本核对（各片 span 之和与 Duration 差不过 0.5 s、每个文件的结果行连成一块、没有 `×` 行、文件数与用例数同汇总行、带 `--git` 时文件恰为该次 head 的测试文件）；各次读到的文件与片数须相同，同一运行不得给两次；带 `--git` 时各次 head 的测试文件路径与内容（blob）须相同（`--same paths` 只比路径，内容不同只提示）。
- 每行取中位数：奇数次为中间一次；偶数次取中间两数的平均、四舍五入到毫秒，并提示。次数不是五次、不是 main 的推送运行、整次运行的结论不是 success（分片作业照旧核对）都只提示：README 只要求单元测试全过，现版本对整次运行的结论报错。
- 报告另给每次运行各片对新表的系数（该次在这一片中各文件 span 之和 ÷ 同样文件的表值之和，约 1 为照常的 runner）。只读分片作业的日志，只存了分片日志的运行也能离线读。

验证（工件目录 `validation/`，由 `validation/run-all.sh` 离线重跑全部输出，SHA-256 在 `SHA256SUMS`）用 koine#1437 存下的七次 main 推送运行（koine@`8a3523a9` 至 `4e581763`，同一 `atlas/` 树）与该 PR 上 CI 的两个运行各两跑：

1. 只给 run 50604719163：表与 `maint-shards-refresh-1220/alt/test-shards.from-50604719163.tsv`（main 现表）逐字节相同，SHA-256 `78d49f5ea24b4747dd0cdb8230ef1738cbfbac25a1e903ef474cd418fbc9a76c`；报告与现版本的逐字节相同。七次单独读出的表与先例 `cross/<run>.tsv` 逐字节相同。
2. 七次、最近五次、最近三次各出一表（SHA-256 前 8 位 `bc329643`、`0752075e`、`dbb0c6c3`）：与另写的脚本从先例 `cross/<run>.tsv` 取每文件中位数的结果逐字节相同；七次的各片系数与 koine#1437 复核 1 的读数（`r1/analyze.out`）到三位小数相同，七次中位表总和 1486.098 s 同 `r1/comp.out`。
3. 照 `atlas/ci/test-shards.ts` 本身分片（`scripts/evaluate.mts`，SHA-256 `1e7f66b1cd77f7c790e8704aa623cc85a1613c63ec99a6c99b7ffb27786b4e17`），各表的最慢一片（s）：

| 表 | 七次上（过 400 的次数，最慢） | run 50622033759 两跑 | run 50627307150 两跑 |
| --- | --- | --- | --- |
| 七次中位 | 0，381.5 | 371.1、385.1 | 366.8、370.4 |
| 最近五次中位 | 0，398.1 | 382.9、394.0 | 367.7、383.7 |
| 最近三次中位 | 3，422.9 | 408.1、420.5 | 357.9、403.8 |
| 一次：50605001533（koine#1437 先取） | 0，389.9 | 394.2、405.4 | 369.3、360.8 |
| 一次：50604719163（main 现表） | 0，384.6 | 371.3、383.1 | 374.9、379.9 |
| 一次：50615202477（最近一次） | 3，434.7 | 418.8、429.4 | 376.2、417.2 |

OD-D622 题面的读数（七次中位表 371.1、385.1 s，先取的表 394.2、405.4 s）复现。七次中相邻的三次与五次各作一表：三次的 5 个窗口中 2 个的表在七次上有一片过 400，五次的 3 个窗口都没有。三次不够的原因：刷新之前各次运行照同一张表分片，一片的文件每次同在一台 runner 上；最近三次中第 3 片有两次在快 runner 上，中位数取的就是快的一次（各片系数见 `validation/ii/median3.report.txt`）。这是问题草稿第 1 题推荐五次的依据。

## 别处不改

1. `atlas/` 的代码与测试、`atlas/ci/test-shards.tsv`：见“依据”；下一次刷新照新写法。
2. 工作流（koine@cc7e4ea4:.github/workflows/check.yml:354）、`atlas/vitest.config.ts` 与 `atlas/ci/test-shards.ts` 的注释只指向这一节，不写取数法。
3. ADR-0101 决策 4 与 `progress/data/koine-0.3/a04-t04-design.tsv` 第 17 行讲 `koine/0.3/A04/T04` 当时的重测，是已合并的决策与冻结的数据；两份先例维护记录不改写。

## 检查

日志在工件目录 `checks/<head8>/`；重任务经 `heavy.sh --short`，`TMPDIR` 在工件目录 `tmp/`，都不设台账 socket。下表各行在 koine@`2d118332`（本记录的上一版，与本行所在提交只差本表与“取数脚本”一节的一句措辞）上运行。

| 检查 | 结果 |
| --- | --- |
| `git diff --check origin/main...HEAD`；`npx vitest run tests/ci/shards.test.ts` | 没有输出；14 例全过 |
| `ci-extract --rev HEAD` | 退出 0；warning 5 条 `repo-missing` 与 `extractor-warnings.tsv` 5/5 相合；台账引用 0 问题（origin/ledger `b3fc14f3`，seq 7801）；本记录 10,541 字节，没有 error 与 warning |
| `ledger:write pending --rev HEAD --json`；`id verify --rev HEAD --base origin/main` | 本记录宣称处置 DD-432（`resolves`），没有待证与不合，新号 0 个；没有撞号 |
| `git merge-tree --write-tree`（2026-12-21T10:36Z）对 origin/main koine@`cc7e4ea4`、开着的 koine#1450（`b64e79ca`）、koine#1456（`a427215a`）、koine#1459（`631d49c2`）与在写的 `koine/0.3/A04/T06`（`44a15e53`）、`koine/0.3/A05/T08`（`7b956d1f`）开工分支的 head | 对 main、koine#1456（它改 `atlas/README.md` 的 Import 一带）与两个开工分支没有冲突；koine#1450、koine#1459 只在它们与 main 本身就冲突的文件上冲突（`progress/data/koine-0.3/README.md`；`docs/governance/tracking.md`、`progress/README.md`），本 PR 不改这些文件 |
| 完整四片 | 由 CI 跑 |

## 审查

待填：复核与核对的人数、档位、所看的提交、结论、报告的 SHA-256 与处置。

## 告知与合并

- `atlas/README.md` 不在共享页面之列（[用语](../../../plans/koine.md#用语)），不另告知，同两份先例；影响只及 koine 项目会话以后的刷新。
- 合并不在[交付计划](../../../plans/koine.md#任务行与执行)“合并”一条要负责人批准的各类之中：检查与审查过后由项目会话进队合并。问题草稿的两题回答之前不进队。

## 后续

- 下一次刷新照新写法取五次运行，用工件目录的 `scripts/timetable.py`，带 `--git`；PR 与记录照“When to refresh, and who”写明五次运行与其后两次运行。
- DD-432 由本记录了结。
