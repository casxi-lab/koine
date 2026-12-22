---
kind: maintenance
date: 2026-12-22
findings: [DD-472]
---

# 2026-12-22：单元测试分片的用时表照条件 (a) 从三次运行的中位数整表重取

- 日期/时区：2026-12-22（America/Los_Angeles；读数与时刻写 UTC）。
- 执行：koine 0.3 项目会话写，分支 `koine/maint-test-shards-refresh-1222`（koine#1512），基点 koine@`dbaa1f13`；原始输出在项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-03/maint-shards-refresh-1222/`（不入库，下称工件目录）。

## 依据

- 规则：`atlas/README.md`“Unit test shards”一节的“When to refresh, and who”（koine@dbaa1f13:atlas/README.md:1921–1936）与“Refreshing the table”（同页 :1896–1920），由负责人 OD-D608、OD-D622、OD-D630–OD-D632 定。照它由项目会话以本 PR 重取，作为下一个进队的 PR，不另问；不对应任务行、不占活动位、不计预算，规则不改，不写 ADR，同[上一次重取](2026-12-20-atlas-test-shards-refresh.md)。
- 触发的是 (a)：同一组测试文件的三次相邻 main 推送运行，每次都有一片的 vitest 秒（vitest 作业“各段的秒数”一步的 `vitest-<i>/4` 行）过 400：

| 运行 | 提交 | 四片（s） | 最慢 ÷ 平均 |
| --- | --- | --- | --- |
| 51063087731 | koine@`9d263beb`（koine#1508 的合并） | 415、401、375、369 | 1.064 |
| 51065674890 | koine@`6357b601`（koine#1510 的合并） | 424、422、400、391 | 1.036 |
| 51070090412 | koine@`dbaa1f13`（koine#1511 的合并） | 292、406、385、339 | 1.142 |

- 三次的 `atlas/` 是同一棵树（`8bd5c29a`）；koine#1508 改了已有的测试文件，所以更早的运行不算同一组文件，没有五次，照 OD-D630 取三次。(b) 没有触发：表外只有 `tests/status/samples.test.ts` 一个文件（koine#1476 加，1.3 s，照哈希在第 3 片）；DD-391 的 seq 8405 误写为没有新的测试文件，由 seq 8413 更正。
- 不改时限（同页 :1948–1954 的两个条件都不成立）：新表总和 1572.620 s，四分之一 393.2 s，不过 400；现表（koine#1437）刷新之后的两次运行最慢一片 375、381 s，都不过 400。
- [ADR-0101](../../../docs/decisions/0101-koine-check-parallel-jobs.md) 决策 7：三次运行的墙钟 482、490、471 s 都过复核线（432 s），过线的都在 vitest 作业，照同页 :1955–1963 由上面几条处理，不另问。上一次重取之后至 koine@`6357b601` 的 70 次推送运行记在 DD-391 的 `finding.note` seq 8405，第三次与更正记在 seq 8413。其中运行 51008649324（koine@`846e1b00`）的作业 `extractor` 用 434 s，过它自己的线，不归这几条管，另登 DD-472、由项目会话问负责人（见[发现](#发现)），不影响本 PR。DD-391 追踪 vitest 这条线，仍 OPEN，本记录不处置，故不写 `resolves`。

## 用时表

- 取数：工件目录 `scripts/timetable.py`（OD-D622 的维护记录中的扩展版，SHA-256 `8a89a779b24fedfbc785f8affc920983c445e0329566606404c1362ffd3dc5a3`，未改），带 `--git`，给上面三次运行（都是第 1 次 attempt，success）。核对全过：每次四片都 success，没有 `×` 行；每个文件的结果行连成一块；各片 span 之和比 vitest 打印的 Duration 多 0.003–0.018 s；文件数与例数同 `Test Files`、`Tests` 两行；179 个文件恰为各次 head 的 `atlas/tests/**/*.test.ts`，三次的路径与内容相同。报告 `timetable.report.txt`，各次单独的表 `raw/<运行>.tsv`。
- 整表替换：179 行（加 `tests/status/samples.test.ts`，没有删去），每行是该文件三次 span 的中位数；SHA-256 `28c60d5ed9686f9ed98a066d389b03b06f6993b65194b9deb8fb3de77e47a68b`。138 个文件换片。总和由 1506.3 s 增为 1572.6 s，多的主要是 `tests/ledger/import.test.ts`（148.6 → 181.4 s）与 `tests/ledger/reconcile.test.ts`（59.4 → 81.2 s）。
- 各次运行各片对新表的系数（照 DD-444 列出）：51063087731 为 1.001、0.983、0.976、1.002；51065674890 为 1.022、1.035、1.041、1.060；51070090412 为 0.705、0.995、1.000、0.920。只有最后一次的第 1 片在快的 runner 上，没有哪一片在多数次中都快，中位数受的影响小：这一片的各行取另两次中较小的一次，合计比另两次的平均低约 1%。
- 估算（`evaluate.txt`，用 `ci/test-shards.ts` 本身分片，每个文件取该次运行的 span）：最慢一片，现表 414.4、423.3、404.9 s，三次都过 400；新表 393.7、412.9、380.4 s，一次过。估算的限度：每片第一个文件的 span 含启动，文件的用时逐次运行而变。
- 余量：四分之一离 400 只有 6.8 s；较慢的一次运行 51065674890 自身的四分之一已是 408.5 s，那样的运行上任何分法都会过 400。总和再多约 27 s（到 1600 s），重取就不再有用，改照同页 :1948–1954 提高 vitest 作业的时限。

## 量两次

新表在 koine#1512 的 head koine@`225847eb`（`atlas/` 与本记录合并时相同）上的 CI 与它的重跑，对照所取的三次运行：

- 运行 1：run 51072090284 第 1 次，395、285、275、383 s，最慢 ÷ 平均 1.181（第 2、3 片在快的 runner 上）。
- 运行 2：同一运行第 2 次（重跑），372、412、390、387 s，1.056。

只有第 2 次有一片过 400，不是两次都过，不改时限（koine@dbaa1f13:atlas/README.md:1948–1954）。读数 `run-new-table.txt`。

## 发现

- （中）DD-472（复核 1 的 R1-1，台账 `finding.open` seq 8412，承接空）：main 的一次推送运行中作业 `extractor` 过了它自己的复核线，照 ADR-0101 决策 7 要问负责人；读数（几处由 seq 8429 更正）、走势与建议在台账，不复述。本 PR 不处理。

## 审查

- 复核 1（对 koine@`1bd112be`，未参与编写；报告 `r1/report.md`，SHA-256 `1b857e9ea913819dca439005ef404e5242e6907e43e4ec3d43b6ff3442b88343`）：changes，中 1、低 1、nit 3，都采纳，改在 koine@`074804c2`。自取三次运行的日志、自写解析器重算，179 行全部相同；触发、取三次、不改时限与不另问的读法都对。R1-1（中）漏登 `extractor` 的过线，见 DD-472；R1-2（低）DD-391 seq 8405 的一语由 seq 8413 更正；其余为行号与措辞。
- 核对 1（对 koine@`e7d8f958`，报告 `v1/report.md`，SHA-256 `671dd87bbc9448f9ed0ac60fe45da8b7a41923130ddcef3e2a1ca3df8278731b`）：changes，低 1、nit 1，都不在本记录与用时表中：DD-472 登记时的几个读数数错，由 `finding.note` seq 8429 更正；PR 正文一句说得过满，照改。

## 检查

日志在工件目录 `checks/<head8>/`，重任务经 `heavy.sh --short`。

| 检查 | 结果 |
| --- | --- |
| `git diff --check origin/main...HEAD`、typecheck | 没有输出；退出 0 |
| `npx vitest run tests/ci/shards.test.ts`（读入库的表） | 14 例全过 |
| `ci-extract --rev HEAD` | 退出 0；warning 只有 5 条 `repo-missing`，与登记表相合；台账引用 0 问题 |
| `ledger:write pending --rev HEAD`、`id verify --base origin/main` | 没有宣称；新号只有 DD-472，没有相撞 |
| 完整四片 | 由 CI 跑，见“量两次” |

## 后续

- `koine/0.3/A04/T07`、`koine/0.3/A05/T10` 的实现 PR 都要加测试；它们合并之后条件 (a) 再触发时，先算新表的总和，过 1600 s 就改时限，不再重取。
- 新表取自三次运行：其后两次若都有一片过 400，等同一组文件有了五次运行再重取一次，不改时限（OD-D632）。
- 本 PR 只改 `atlas/ci/test-shards.tsv` 与本记录，不改 `atlas/` 的代码、测试与 README，也不改共享页面（[用语](../../../plans/koine.md#用语)），不另告知；台账代理不用重装。
