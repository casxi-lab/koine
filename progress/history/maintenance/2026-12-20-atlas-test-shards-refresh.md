---
kind: maintenance
date: 2026-12-20
findings: [DD-432]
---

# 2026-12-20：单元测试分片的用时表照条件 (a) 整表重做（OD-D608 所定的规则）

- 日期/时区：2026-12-20（America/Los_Angeles；读数写 UTC）。
- 执行：写作者代理 2 轮（第 2 轮照项目会话的决定改取 run 50605001533，改写未推送的提交），分支 `koine/maint-test-shards-refresh-1220`，基点 koine@`4e581763`，先用 Skill 工具调用 `koine-line`、`koine-impl-pr` 与 `koine-record`；原始输出在项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-03/maint-shards-refresh-1220/`（不入库，下称工件目录）。

## 依据

- 规则：`atlas/README.md`“Unit test shards”一节的“When to refresh, and who”一条（koine@4e581763:atlas/README.md:1904–1915）与取数法“Refreshing the table”一条（同页 :1890–1903），由负责人 OD-D608 定、koine#1397 写进（[先例记录](2026-12-19-atlas-test-shards-od-d608.md)）；回答文件在项目组工件目录 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261219T1445Z.json`（SHA-256 `ddf03989faabc2a2fb7a942ea08a530d053a610b4f188d0941ba25eeafdd3391`）第 1 题。照这一条由项目会话以本 PR 重做，作为它下一个进队的 PR，不另问。
- 触发的是 (a)：第 2 片的 vitest 秒（vitest 作业“各段的秒数”一步的 `vitest-2/4` 行）在 main 的推送运行 50604719163（koine@`d062fab8`）与 50605001533（koine@`fd7814cf`）上为 412、403 s；两次相邻，其间没有改测试文件（koine#1425 只改 krepi 的记录与状态页）；其后 50606995017（`bb816aaf`）、50608808271（`ce948ae7`）、50609963169（`62cf63d2`）为 424、401、428 s。读数记在台账 DD-391 的 `finding.note` seq 7400（basis OD-D608），其中“koine#1411 加测试文件”一语由 seq 7404 更正（它只改已有的测试文件）。
- 改时限的两个条件都不成立（同页 :1927–1932）：现表（koine#1397，koine@`06419ae4`）之后的两次运行 50558225840、50558791698 最慢一片 359、386 s，都不过 400；现表总和 1423.064 s，四分之一 355.8 s，不过 400。
- 不对应任务行、不占活动位、不计预算，同先例；不写 ADR，规则一句不改，只换用时表。`reviews` 不写（[历史记录](../../../docs/governance/metadata.md#历史记录)的种类表中 `maintenance` 另可用的键为“—”）。DD-391 是追踪这条线的发现，仍 OPEN，本记录不处置；OD-D608 已由先例记录落实；故不写 `resolves`。`findings` 列本 PR 写作中登记的 DD-432（见[发现](#发现)），同先例。

## 用时表

- 取数：run 50605001533（push，koine@`fd7814cf`，attempt 1，success，范围 `full`）；它的 `atlas/` 树与基点 koine@`4e581763` 的相同，故表的文件恰为基点的测试文件。整表替换，178 行；旧表也是 178 行、文件相同：koine@`06419ae4` 以来没有新加或删去测试文件。照 README 的取数法由先例的 `timetable.py`（复制到工件目录 `scripts/`，SHA-256 `f7c97d33d45a7833b422065a225f3faddfb3cd47fb4c6a1c241d818811686646`，与原件相同）读以 GET 取得的四片日志（工件目录 `raw/50605001533-a1/`），核对全过：各片 span 之和比 vitest 打印的 Duration 多 0.009–0.022 s；四片 44、44、45、45 个文件，共 178，恰为 koine@`fd7814cf` 的 `atlas/tests/**/*.test.ts`；每个文件的结果行连成一块，没有 `×` 行；各片的文件数与用例数与 `Test Files`、`Tests` 两行相合。第 2 轮在同一组日志上重算，与第 1 轮备好的表（工件目录 `alt/`）逐字节相同，SHA-256 `beb3d81fdf2dc833401353eaa3b653b083efa4a38d2caf60a8262ab74f787e80`。
- 不取最近一次的理由：取数法只要求“一次全过的完整运行”（同页 :1890–1893），没有要求最近一次；“最近一次”是 OD-D608 所选一项对第一次刷新（koine#1397）的写法，此后的刷新照 README 的规则、在定下它的决定之下办，不另问（同页 :1909–1910）。最近一次 run 50615202477（koine@`4e581763`）的第 4 片在一台较快的 runner 上：该片文件的 span 之和只有旧表中同样文件之和的 0.68 倍（其余三片 1.03、1.11、1.03），从它取的表把这些文件少估约三成，在同树的 50603715055、50604719163、50605001533 上第 3 片为 434.7、429.2、428.6 s。50605001533 是同树七次 main 推送运行中各片此比都不低于 0.8 的最近一次（0.91、1.13、0.98、1.10；工件目录 `cross/vs-old-table.txt`、`cross/runner-factor.txt`）。
- (b) 的读数：该运行中表外文件 0 个，四片各 0 s。
- 估算（工件目录 `alt/estimate-50605001533.txt`）：每个文件取该运行的 span，照 `ci/test-shards.ts` 分片求和；旧表的和逐片等于该运行的 Duration，即复现了 CI 的分法。

| 片 | 旧表（该运行实际，s） | 其中表外文件 | 新表估算 |
| --- | --- | --- | --- |
| 1 | 322.8 | 0 | 365.8 |
| 2 | 403.0 | 0 | 367.0 |
| 3 | 348.2 | 0 | 365.8 |
| 4 | 391.5 | 0 | 367.0 |

- 178 个文件中 140 个换片；总和 1465.6 s，四分之一 366.4 s。
- 同一 `atlas/` 树的七次 main 推送运行（koine@`8a3523a9` 至 `4e581763`，其间 `atlas/` 没有改动；工件目录 `cross/`、`alt/cross-alt.txt`）上的最慢一片：旧表 390.8–426.8 s，7 次中 5 次过 400；新表 350.1–389.9 s，没有过 400 的（从 50615202477 取的表为 325.4–434.7 s，3 次过 400）。估算的限度：每片第一个文件的 span 含启动，文件的用时逐次运行而变。
- 量两次（README“Refreshing the table”一条的末句；“When to refresh, and who”一条所说的其后两次运行）：本 PR 推送后的 CI 一次与它的重跑一次，各片 vitest 秒数取各 vitest 作业“各段的秒数”一步的 `vitest-<i>/4` 行（工件目录 `scripts/shard_seconds.py` 读出），对照所取的 run 50605001533 的 324、403、349、392 s（最慢 ÷ 平均 1.098）与基点的 run 50615202477 的 368、398、368、244 s（1.155）。
  - 运行 1：〔运行 1〕
  - 运行 2：〔运行 2〕

## 发现

- （中）DD-432（写作者第 1 轮报告的发现草稿）：README 的取数法没有防取到 runner 快慢异常的一次。登记于台账（`finding.open` seq 7406），承接空；规则的改动另定，本 PR 不改 README；现象、证据与建议在台账，不复述。

## 检查

日志在工件目录 `checks/<head8>/`，重任务经 `heavy.sh`，`TMPDIR` 在 `/Volumes/Repository/rcT/shards-1220/`。

| 检查 | 结果 |
| --- | --- |
| `git diff --check origin/main...HEAD`、typecheck（koine@`228f1dcd`） | 没有输出；退出 0 |
| `npx vitest run tests/ci/shards.test.ts`（读入库的表，`--short`） | 14 例全过 |
| `ci-extract --rev HEAD`（koine@`228f1dcd`） | 退出 0；warning 5 条 `repo-missing` 与 `extractor-warnings.tsv` 5/5 相合；台账引用 0 问题（origin/ledger `c78c8650`，seq 7408）；本记录没有诊断 |
| `ledger:write pending --rev HEAD`、`id verify --base origin/main` | 本记录没有宣称；新号只有 DD-432，不冲突 |
| `git merge-tree --write-tree` 对 origin/main 与 koine#1432、koine#1433、koine#1434、koine#1435 的 head | 都没有冲突 |
| 完整四片 | 由 CI 跑，见“量两次” |

## 后续

- 量两次由项目会话做，填上两行；两次都有一片超过 400 s 时，照“When the table cannot help”一条（koine@4e581763:atlas/README.md:1927–1932）改 vitest 的时限，不再只为 (a) 重做。
- 本 PR 只改 `atlas/ci/test-shards.tsv` 与本记录，不改 `atlas/` 的代码、测试与 README，也不改共享页面（[用语](../../../plans/koine.md#用语)），不另告知。
