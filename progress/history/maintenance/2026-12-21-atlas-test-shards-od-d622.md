---
kind: maintenance
date: 2026-12-21
resolves: [DD-432, OD-D622, OD-D630, OD-D631, OD-D632]
findings: [DD-444, DD-446]
---

# 2026-12-21：单元测试分片的用时表改取最近五次（不足时三次）运行的每文件中位用时（DD-432、OD-D622、OD-D630、OD-D631、OD-D632）

- 日期/时区：2026-12-21（America/Los_Angeles；读数与时刻写 UTC）。
- 执行：写作者代理写，照 OD-D630、OD-D631 的回答与照复核 1、OD-D632 各由改正者改一轮，分支 `docs/koine-od-d622-shard-table-median`，基点 koine@`cc7e4ea4`，先用 Skill 工具调用 `koine-line`、`koine-record` 与 `koine-plan-change`；原始输出在项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-03/maint-od-d622/`（不入库，下称工件目录）。

## 依据

- 负责人 OD-D622（见[负责人的决定](#负责人的决定)）：DD-432 的办法定为 (A)，由项目会话随一个维护 PR 改 `atlas/README.md`“Unit test shards”一节的“Refreshing the table”一条并扩 `timetable.py`。
- 维护 PR：不对应任务行、不占活动位、不计预算，同 [OD-D608 的维护记录](2026-12-19-atlas-test-shards-od-d608.md)（koine#1397）。`reviews` 不写（[历史记录](../../../docs/governance/metadata.md#历史记录)的种类表中 `maintenance` 另可用的键为“—”，同先例）。
- 不写 ADR 与计划变更记录：改的是 OD-D608 写进 README 的刷新做法，不改任务行、判据、预算与推进队列。[ADR-0101](../../../docs/decisions/0101-koine-check-parallel-jobs.md) 决策 4 讲实施它的 PR 那一次重测、此后取 main 上的运行，正文不改、不加注记（“后续变更”的注记只在 ADR 之间的四种关系时必需，[ADR](../../../docs/governance/metadata.md#adr)；OD-D608 等改同一节时也没有加，koine@cc7e4ea4:docs/decisions/0101-koine-check-parallel-jobs.md:22）。
- 只改文字：表照旧要求非负整数的毫秒（koine@cc7e4ea4:atlas/ci/test-shards.ts:35–37），五次或三次的中位数是其中一次实测的 span，仍是整数；`atlas/` 的代码与测试不读 README 的这一节，不改。本 PR 不刷新 `atlas/ci/test-shards.tsv`，台账代理不用重装。
- koine 0.3 为“台账”：OD-D622、OD-D630、OD-D631、OD-D632 不登页，记入处由本记录的 `resolves` 推出。DD-432（finding.open seq 7406，补记 seq 7412、7469）在 origin/ledger `b3fc14f3` 的快照中 OPEN、承接为空，维护记录可以处置（[发现](../../../docs/governance/metadata.md#发现)的“处置”一条）；现象、证据与建议在台账，不复述。

## 负责人的决定

回答文件都在项目组工件目录 `doc-governance-2026-11-17/koine-03/`。

- **OD-D622**：`owner-answers-koine-20261220T1247Z.json`（SHA-256 `b83707ebf3ca1e446af01b55a6270543fa97b8afce2bd33b08447159e29a253d`）第 4 题（出自 koine#1437 复核 1 的 owner_items 第 1 条）；`decision.open` seq 7464，`decision.answer` seq 7466。负责人选推荐项 (A)“近 3–5 次每文件中位用时”：以后刷新取最近 3–5 次同一组测试文件、单元测试全过的 main 推送运行，每个文件取中位用时。
- OD-D622 没定的两处由负责人另答（题面与读数在工件目录 `questions.md`），`owner-answers-koine-20261221T1047Z.json`（SHA-256 `fb636ea213e32bfb392863766d414330d8ceae4fd4e7ff13b5f20f1ca99bc5f9`）：
  - **OD-D630**（取几次；seq 7802、7804）：负责人选“5 次，不足时取 3 次”（只取奇数次），不是推荐项“总是最近 5 次，不足就等”；题面中取三次的读数有误，见 OD-D632。README 中分三层：
    - 所选的字面：有 5 次同一组文件的运行取最近 5 次，不足 5 次取最近 3 次。
    - 推出的读法：取 main 的推送运行，一次运行连同重跑只算一次（重跑是同一运行的另一个 attempt）；不足 3 次时等（由 OD-D622 的下限 3 推出）。
    - 设计定：一次运行取它最新一个四片都通过的 attempt（每次运行要有确定的一份读数，回答没有定）。
  - **OD-D631**（同一组文件；seq 7803、7805）：负责人选推荐项“同 (a)：没有增删改”：所取各次 head 的测试文件路径与内容都相同。
- **OD-D632**（更正 OD-D630 的题面并重问）：`owner-answers-koine-20261221T1127Z.json`（SHA-256 `302dfc1f3e51b087674a7e4438955f4765bb4506378d7176cbf3d7d84154f983`）；`decision.open` seq 7812，`decision.answer` seq 7813。OD-D630 的题面把回放中取三次的表过 400 s 的窗口写成 5 个中 2 个，实为 3 个（读数见[取数脚本](#取数脚本)）；复核 1 查出后，项目会话向负责人更正，补上题面没写的后果（取三次的表其后两跑都过 (a) 会被判“表帮不上”而改时限）后重问。负责人选推荐项“维持，另加一句”：OD-D630 维持；取三次的表其后两跑都过 (a) 时不判“表帮不上”，等 5 次同一组文件的运行齐了再刷新一次（取五次）；五次的表其后两跑仍都过，才照该句改时限。归档的 `questions.md`、`w1-report.md` 不改。

## 改法

`atlas/README.md`“Unit test shards”一节五处，行号为基点 koine@cc7e4ea4，逐句的原文与新文在 PR 正文：

| 位置 | 原来 | 改为 |
| --- | --- | --- |
| The time table（:1873） | 表中的毫秒是“一次运行”中该片作业所用的 | 是取表所据各次运行的中位数 |
| Refreshing the table（:1890–1903） | 取一次全过的完整运行，整表替换，不混用运行；四片之和等于 Duration；新表跑两次，与 the run before 比 | 取 main 上单元测试全过、同一组文件的推送运行（都为 `full`），有五次取最近五次，否则最近三次；重跑不另算，不足三次时等；每个文件取各次 span 的中位数；每次核对四片之和与 Duration，各次一起核对读到同样的文件、各次 head 的测试文件路径与内容相同；表的各片之和不必等于任何一次的 Duration，改为核对每行是中位数；跑两次，与所据各次运行比；注 OD-D622、OD-D630 |
| When to refresh, and who（:1908–1913） | 写明所取的那一次运行；刷新后两跑都过 (a) 的表改时限 | 写明所据的各次运行；加 OD-D632 的例外：取三次的表先等五次齐了再刷新一次，五次的表其后两跑仍都过才改时限 |
| The thresholds' basis（:1920–1923） | (b) 的依据是“取自一次运行的表”的散布 | 改为定下 (b) 时取自一次运行的表的散布，数不变 |
| When the table cannot help（:1927–1928） | 刷新后两跑都过 (a) 即改时限 | 括注取三次的表先照上一条再刷新一次 |

同节其余各句不依赖“一次运行”：(a) 的“two complete runs of the same files”与加测试文件的 PR 所写的 span 照旧；新写法的“the same files”引用 (a) 的定义，重跑在 (a) 中仍算另一次运行，取表时不算，README 写明这一区别。等运行补足期间，刷新 PR 仍是项目会话下一个进队的 PR（“as the next pull request it queues”），README 不改；照 OD-D630、OD-D632 有三次即可取，等待通常在 0.1–1.8 h 内（第 3 次推送运行到来的间隔，问题草稿第 1 题）。

## 取数脚本

`timetable.py` 不入库（`koine/0.3/A04/T04` 批 1 的工件）。扩展版在工件目录 `scripts/timetable.py`（SHA-256 `8a89a779b24fedfbc785f8affc920983c445e0329566606404c1362ffd3dc5a3`），从现版本（SHA-256 `f7c97d33d45a7833b422065a225f3faddfb3cd47fb4c6a1c241d818811686646`，原样留作 `scripts/timetable.orig.py`）复制再改，只用标准库，读日志的 `runlib.py` 原样复制（SHA-256 `42e15eea85b76c7aa2e648d38ebaaaaccc61a0bfbb0d9e3bd62d5da7942a747d`）：

- 接受多次运行，每次照现版本的各项核对（各片 span 之和与 Duration 差不过 0.5 s、结果行连成一块、没有 `×` 行等）；各次读到的文件与片数须相同，同一运行不得给两次；带 `--git` 时各次 head 的测试文件路径与内容（blob）须相同（`--same paths` 只比路径）。
- 每行取中位数：奇数次为中间一次；偶数次取中间两数的平均、四舍五入到毫秒。偶数次、次数不是五或三、不是 main 的推送运行、整次结论不是 success、多次而不带 `--git`、带 `--git` 而某次缺 `head_sha` 时只提示、不报错；不写 `:attempt` 取最新一个 attempt（docstring）。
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

OD-D622 题面的读数（七次中位表 371.1、385.1 s，先取的表 394.2、405.4 s）复现。七次中相邻的三次与五次各作一表（`validation/windows/`）：三次的 5 个窗口中 3 个的表在七次上有一片过 400（w3-1 即最近三次 3/7，w3-2 3/7，w3-3 2/7，w3-4、w3-5 为 0；`validation/iii/in-sample.txt`）；样本外，在 koine#1437 的 CI 上 5 个中 4 个至少一跑过 400，2 个（w3-1、w3-2）在 run 50622033759 的两跑都过（`validation/iii/out-of-sample.txt`）；五次的 3 个窗口在两处都没有过 400。三次的表偏低：刷新之前一片的文件每次同在一台 runner 上，最近三次中第 3 片有两次在快 runner 上，中位数取的是快的一次（各片系数见 `validation/ii/median3.report.txt`）。这是问题草稿第 1 题推荐“总是五次”的依据（OD-D630 题面误为 2/5，见 OD-D632）。照复核 1 改了脚本之后重跑，表与 (iii) 的读数不变，报告只差“table: total”一行。

## 发现

- （中）DD-444（写作者报告的发现草稿，台账 `finding.open` seq 7808，承接空）：每文件中位用时消不掉一片在多数次运行中都碰上快 runner 的偏差，取五次只减小它，OD-D630 许可的取三次时更大；取三次的表其后两跑都过 (a) 时照 OD-D632 再取五次刷新，不判“表帮不上”。读数见上表与工件目录 `validation/ii/`、`validation/iii/`，现象与建议在台账，不复述。本 PR 不处理。
- （低）DD-446（台账 seq 7814，承接空）：已合并两份记录写了代理档位或每批代理数，见“审查”R1-5；本 PR 不改。
- 发现：DD-444（中）、DD-446（低）。

## 别处不改

1. `atlas/` 的代码与测试、`atlas/ci/test-shards.tsv`：见“依据”；下一次刷新照新写法。
2. 工作流（koine@cc7e4ea4:.github/workflows/check.yml:354）、`atlas/vitest.config.ts` 与 `atlas/ci/test-shards.ts` 的注释只指向这一节，不写取数法。
3. ADR-0101 决策 4 与 `progress/data/koine-0.3/a04-t04-design.tsv` 第 17 行讲 `koine/0.3/A04/T04` 当时的重测，是已合并的决策与冻结的数据；两份先例维护记录不改写。

## 检查

日志在工件目录 `checks/<head8>/`；重任务经 `heavy.sh --short`，都不设台账 socket。下表各行在照复核 1 与 OD-D632 改正后的 koine@`39a1d731` 上运行，其后只改本记录的提交上重跑 `ci-extract`、`pending` 与 `id verify`，结论相同（`ci-extract` 因基点落后多 1 条未登记的 warning、退出 1，与 main 的临时合并上退出 0）；此前各 head 上的同样检查也都通过。

| 检查 | 结果 |
| --- | --- |
| `git diff --check origin/main...HEAD` | 没有输出 |
| `ci-extract --rev HEAD` | 退出 0；warning 只有 5 条 `repo-missing`，与 `extractor-warnings.tsv` 相合；台账引用 0 问题（origin/ledger `14d87665`，seq 7814）；本记录 16,339 字节 |
| `ledger:write pending --rev HEAD --json`（`--pr 1473` 读已推送的 head）；`id verify --rev HEAD --base origin/main` | 宣称只有处置 DD-432，没有待证与不合；新号 5 个（OD-D630–OD-D632、DD-444、DD-446，台账已登），没有撞号 |
| `git merge-tree --write-tree`（11:42Z）对 origin/main 与开着的 PR | 只有 koine#1450、koine#1459 在它们本与 main 冲突的文件上冲突 |
| 完整四片 | 由 CI 跑；koine@`ea3831ce` 上 run 50787369771 为 success |

## 审查

- 复核 1（对 koine@`ea3831ce`，未参与编写的复核者；报告为工件目录 `r1/report.md`，SHA-256 `5cf7f8a2f66b832914b414c561f36da4f24ecd5f33e4065635e9cdb683d88bb4`）：changes，高 1、中 1、低 4、nit 3，全采纳；(i)–(iii) 的读数、回答文件与台账、钉行与 CI 都相符。改正第 1 轮逐条处置，台账的事由项目会话做：
  - R1-1（高）：相邻三次窗口过 400 的个数为 3/5，记录与 OD-D630 题面误为 2/5。照改并补样本外读数；项目会话更正后重问，定 OD-D632。
  - R1-2（中）：取三次的表会被误判“表帮不上”。由 OD-D632 解决：README 加例外，DD-444 一行补半句。
  - R1-5（低）：“执行”删去档位（ADR-0084 决策 21）；同类写法见 DD-446。
  - R1-3、R1-4、R1-6（低）与 R1-7–R1-9（nit）：README、记录与脚本的措辞与提示，逐条照改，处置见 PR 正文。
- 核对 1（对 koine@`47912bcd`，报告 `v1/report.md`，SHA-256 `87b7417da33c6d1e0b970d51d83d79b4f1da2b2794cc1defa23ba451311dd592`）：changes，低 1、nit 1，都采纳，由项目会话改，处置见 PR 正文；另照 ADR-0076 决策 30 删去代理人数。
- 核对 2（对 koine@`e0be9b5e`，报告 `v2/report.md`，SHA-256 `aba97923817d6f68172641c8aa2e8a9831e2ee804f1d9f55a3820642e8af69b2`）：changes，低 3、nit 2，照改，处置见 PR 正文。
- 核对 3（对 koine@`e377ad7a`，报告 `v3/report.md`，SHA-256 `c61e886e37def795935fce96f46601fdf3019c33b41a57c2ce074df66b76b30d`）：changes，低 1、nit 1，照改；其后会话自审（[交付计划](../../../plans/koine.md#任务行与执行)“审查”一条）。

## 告知与合并

- `atlas/README.md` 不在共享页面之列（[用语](../../../plans/koine.md#用语)），不另告知，同两份先例；影响只及 koine 项目会话以后的刷新。
- 合并不在[交付计划](../../../plans/koine.md#任务行与执行)“合并”一条要负责人批准的各类之中：检查与审查过后由项目会话进队合并。README 与本记录已照 OD-D630–OD-D632 改。

## 后续

- 下一次刷新照新写法取最近五次（不足五次时三次）运行，用工件目录的 `scripts/timetable.py`，带 `--git`；PR 与记录照“When to refresh, and who”写明所据各次运行与其后两次运行。
- DD-432 由本记录了结。
