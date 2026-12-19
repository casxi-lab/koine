---
kind: maintenance
date: 2026-12-19
findings: [DD-422, DD-423]
resolves: [DD-419, DD-420, OD-D608, OD-D609, DD-422, DD-423, OD-D612, OD-D613, OD-D614, OD-D615]
---

# 2026-12-19：单元测试分片的用时表整表刷新并写定刷新与改时限的时机与归属，`atlas/` 的目录规则改为编号可作出处（OD-D608、OD-D609、OD-D612、OD-D613、OD-D614、OD-D615，DD-419、DD-420、DD-422、DD-423）

- 日期/时区：2026-12-19（America/Los_Angeles；读数写 UTC）。
- 执行：写作者代理 1 名，分支 `koine/maint-test-shards-od-d608`，基点 koine@`7fed0431`，先用 Skill 工具调用 `koine-line`、`koine-impl-pr` 与 `koine-record`；原始输出在项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-03/maint-test-shards-od-d608/`（不入库，下称工件目录）。

## 依据

- 负责人 OD-D608、OD-D609（见[负责人的决定](#负责人的决定)）：DD-419 由一个 `atlas/` 维护 PR 承接，`koine/0.3/A03/T00` 批 3 之前做；DD-420 改约定，并入同一 PR。
- 不对应任务行、不占活动位、不计预算，同 [OD-D580 的维护记录](2026-12-16-atlas-backlog-od-d580.md)（koine#1330）；不写 ADR：规则页不改，改的是 `atlas/README.md` 两处与用时表。`reviews` 不写（[历史记录](../../../docs/governance/metadata.md#历史记录)的种类表中 `maintenance` 另可用的键为“—”，同先例）。
- koine 0.3 为“台账”：决定不登页，记入处由本记录的 `resolves` 推出（[T57](../../../docs/governance/metadata.md#t57-台账快照决定) 的 `recorded_in`），切换之后的先例为 koine#1392 的 OD-D604、OD-D607；OD-D608、OD-D609、OD-D612、OD-D613、OD-D614、OD-D615 都由本 PR 落实，故列入。DD-419、DD-420 在 ledger@`03800241`（导出至 seq 6961）、DD-422、DD-423 在其后的导出（seq 6963、6964 起）的 `findings.tsv` 中 OPEN、承接为空，维护记录可以处置；本记录登记的 DD-422、DD-423 同时列入 `resolves`，照[发现](../../../docs/governance/metadata.md#发现)的“处置”一条，现象、证据与建议在台账，不复述。

## 负责人的决定

回答文件在项目组工件目录 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261219T1445Z.json`（SHA-256 `ddf03989faabc2a2fb7a942ea08a530d053a610b4f188d0941ba25eeafdd3391`，`answered_before` 2026-12-19T14:45:45Z）；台账 `decision.open` seq 6951、6952，`decision.answer` seq 6955、6956，补记 `finding.note` DD-419 seq 6959、DD-420 seq 6960。

- **OD-D608**（第 1 题）：项目会话在 A03/T00 批 2 合并之后以问题工具问 DD-419 交给谁，负责人选推荐项“维护 PR”：以 main 上最近一次全过的完整 `check` 整表替换、量两次，并在 README“Unit test shards”写定刷新的时机与归属（另两项为“并入 A05/T07”“承接‘—’，再超时再修”）。
- **OD-D609**（第 2 题）：负责人选推荐项“改约定，并入维护 PR”：任务编号可作出处写在注释与 README 中（只作出处，不写经过），只改一句（另两项为“照约定删去编号”“留到 0.4”）。
- 同一文件的第 3、4 题（OD-D610、OD-D611）与本 PR 无关，不列。

第二份回答文件 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261219T2135Z.json`（SHA-256 `2160425312b3572a2cd8c469d42a2f911f4b856d40ea4ef01ff356d6c7f24887`；问于 2026-12-19T15:52:52Z，回答在 21:35:32Z 之前读到）；台账 `decision.open` seq 6966、6967，`decision.answer` seq 7012、7013，补记 `finding.note` DD-422 seq 7014、DD-423 seq 7015。两题问的是本 PR 写作与复核 1 中登记的两条发现：

- **OD-D612**（第 1 题，DD-422）：负责人选推荐项“预先授权，触发时维护 PR”：四分之一总和超过 400 s，或刷新之后两次运行仍有一片超过 400 s，由项目会话照 ADR-0101 决策 6 的算法改 vitest 的时限（不超过 20 分钟），以维护 PR 办、不另问，到 20 分钟仍不够再问片数；这一句在本 PR 合并之前并入（另两项为“现在就改为 5 片”“承接‘—’，触发时再问”）。
- **OD-D613**（第 2 题，DD-423）：负责人选推荐项“放宽，并入 koine#1397”：任务、发现、决定与 ADR 的编号可作出处写在 `atlas/` 的注释、README、设计文档、测试名与报错文字中（只作出处，不写经过）（另两项为“只放宽编号，删去其余”“留到 0.4”）。
- 同一文件第 3 题（下一次重装的时机，不登号）与本 PR 无关。

第三份回答文件 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261219T2205Z.json`（SHA-256 `8eae8dd29392405a851b2edc132e8968d5349c3b20ea54a13fbc72dce935d1ba`；问于 21:56:14Z，`answered_before` 22:05:43Z）；`decision.open` seq 7018、7019，`decision.answer` seq 7020、7021，补记 `finding.note` DD-391 seq 7022、7023。两题由核对 2 的中 1 引起：

- **OD-D614**：负责人选推荐项“README 先行，其余照决策 7”：vitest 作业引起的 ADR-0101 决策 7 过线照 README 的 (a)(b) 与第三条办、不另问，写进那份维护记录；三条都没有触发的单次过线只在 DD-391 补记；其他作业的过线与片数照决策 7 问负责人；第三条触发时 DD-391 上“维持 9 分钟”的回答由 OD-D612 取代（另两项为“README 先行，单次过线也问”“决策 7 优先，README 为推荐项”）。
- **OD-D615**：2026-12-19 main 上 push 运行 12 次中 7 次过决策 7 的线（最高 run 50497704597 墙钟 476 s、`vitest 2/4` 作业 452 s；工件目录 `v2/main-push-runs/all-summary.txt`），负责人选推荐项“以 koine#1397 的新表回应”（调整划分），合并后读接着的 main push 运行（另三项为“现在提时限”“加片”“更大的 runner”）。

## 用时表（DD-419）

- 取数：run 50497704597（push，koine@`7fed0431`，attempt 1，success），开工时 `gh run list -R casxi-lab/koine --branch main --event push --workflow check` 所列最新的一次；整表替换为 178 行（旧表 169 行，koine@`50128c9f` 之后新加的 9 个文件，没有删去的）。照 README 的做法由 `koine/0.3/A04/T04` 批 1 的 `timetable.py`（工件目录 `scripts/`，SHA-256 `f7c97d33d45a7833b422065a225f3faddfb3cd47fb4c6a1c241d818811686646`）以 GET 读四片日志，脚本的核对全过（各片 span 之和与 Duration 差不过 0.05 s，文件恰为 koine@`7fed0431` 的测试文件）。
- 估算（工件目录 `estimate.txt`）：每个文件取该运行的 span，照 `ci/test-shards.ts` 分片求和；旧表的和逐片等于该运行的 Duration，即复现了 CI 的分法。

| 片 | 旧表（该运行实际，s） | 其中表外文件 | 新表估算 |
| --- | --- | --- | --- |
| 1 | 343.5 | 56.5（`record-readback-extractor.test.ts` 53.5） | 355.8 |
| 2 | 409.7 | 6.2 | 355.8 |
| 3 | 318.7 | 1.5 | 355.8 |
| 4 | 351.1 | 17.0 | 355.8 |

- 178 个文件中 140 个换片。新表放到同一 `atlas/` 树的另两次 main 运行上：run 50491149928（koine@`5a07fd0c`）旧表最慢 391.7 s，新表 345.3、339.8、333.6、376.6 s；run 50493833847（koine@`d0246cd2`）旧表最慢 364.1 s，新表 260.4、304.2、286.2、340.0 s。三次总和 1395.2、1190.8、1423.1 s（koine@`50128c9f` 的表取数时为 1173.6 s）。估算的限度：每片第一个文件的 span 含启动，文件的用时逐次运行而变。
- 量两次（README“Refreshing the table”一条的末句）：本 PR 推送后的 CI 一次与它的重跑一次，各片 vitest 秒数取各 vitest 作业“各段的秒数”一步的 `vitest-<i>/4` 行（工件目录 `scripts/shard_seconds.py` 读出），对照 run 50497704597 的 344、411、320、352 s（最慢 ÷ 平均 1.152）。
  - 运行 1：run 50503482599 attempt 1（head 800cc038）：348、352、360、399 s，最慢 399 s，最慢 ÷ 平均 1.094
  - 运行 2：run 50503482599 attempt 2（head 800cc038）：337、356、350、366 s，最慢 366 s，最慢 ÷ 平均 1.039
  - 两次都没有一片超过 (a)；较慢的一次最慢一片 399 s，离 400 s 只差 1 s，同一树上逐次运行之差即在此量级（DD-422；工件目录 `run12-shards.txt`）。

## 刷新的时机与归属（DD-419）

写进“Unit test shards”四条（koine@0a354916:atlas/README.md:1890–1926）：项目会话读 main 的 push 运行；(a) 某片 vitest 在同一组文件的两次完整运行上都超过 400 s，或 (b) 一次运行中表外文件在一片中合计超过 40 s，以只做这件事的 PR 刷新、作为下一个进队的 PR、不另问、写维护记录；刷新之后两次运行都有一片超过 (a) 的表不只为 (a) 再刷新；加测试文件的 PR 的作者写明 span 超过 30 s 的新文件。第三条（OD-D612）：照 ADR-0101 决策 6 的算法以维护 PR 改 vitest 的时限、不另问，20 分钟不够时片数交负责人。第四条（OD-D614）：与决策 7 的衔接。(a) 要两次、(b) 只由项目会话读、刷新 PR 的记录与不另问是复核 1 之后改的，“同一组文件”与 span 是核对 1 之后改的，第四条与第三条写作 (a)、写明哪两次运行是核对 2 之后改的（见“审查”）。依据（工件目录 `raw/prep.txt`、`estimate.txt`）：

- 作业时限 9 分钟（koine@7fed0431:.github/workflows/check.yml:218），上述三次运行 12 个 vitest 作业的作业秒数减 vitest 一步为 34–44 s，取 45 s，vitest 可用约 495 s；(a) 留约五分之一给逐次运行之差（同一树三次总和差约五分之一）与刷新合并之前新加的测试。
- (b)：一次运行取的表放到另一次运行上，最慢一片比四分之一总和多 27.8 s、42.3 s；四分之一总和加上这个差、再加 (b)，仍在 495 s 之下（取表那次 356 + 42 + 40 = 438 s）。30 s 为 (b) 的四分之三。
- 刷新只能拉平、不能缩短：四分之一总和超过 400 s 时只有改片数或时限，README 写明。
- 可选的“计时一步超过阈值报 warning”没有做：要改仓库根的 `.github/workflows/check.yml`，阈值也会写在两处；留作建议。

## 目录规则（DD-420）

koine@7fed0431:atlas/README.md:26–27 的一句，原文“keep project tracking, task IDs and work narratives out of these files (they belong in the coordination documents outside `atlas/`)”，改为（koine@0a354916:atlas/README.md:26–29）“keep project tracking and work narratives out of these files (they belong in the coordination documents outside `atlas/`); task, finding, decision and ADR IDs may stand in this directory's comments, READMEs, design notes, test names and error texts as the source of a rule or a choice, without the story of the work”。先照 OD-D609 只放开任务编号在注释与 README 中（koine@`b01f5cba`、koine@`527e4668`），复核 1 指出其余几处之后登为 DD-423，负责人定 OD-D613 放宽到上面的写法。不删任何现有的编号。

范围：DD-420 所说的现状与 DD-423 所列的几处，即报错与提示文字（如 koine@527e4668:atlas/ledger/write/record.ts:175）、测试名（约 80 行，按 `describe(`、`it(` 开头且含任务编号的行数，如 koine@527e4668:atlas/tests/ci/changes.test.ts:112）、`atlas/docs/design.md` 中 3 行，以及 README 中的发现、决定与 ADR 编号，都在新句之内。DD-420、DD-423 都由本记录了结。

## 检查

日志在工件目录 `checks/<head8>/`，重任务经 `heavy.sh`，`TMPDIR` 在 `/Volumes/Repository/rcT/maint-shards-od-d608/`。

| 检查 | 结果 |
| --- | --- |
| `git diff --check origin/main...HEAD`、typecheck（koine@`b01f5cba`） | 没有输出；退出 0 |
| `npx vitest run tests/ci/shards.test.ts`（读入库的表，`--short`） | 14 例全过 |
| `--worktree` 数据包与差异清单（koine@`c0176d9c`） | 退出 0；error、warning 0；本记录没有诊断；差异清单 (a) 类 4 行，没有本记录的行 |
| `ci-extract --rev HEAD`（koine@`c0176d9c`） | 退出 0；warning 5 条 `repo-missing` 与 `extractor-warnings.tsv` 5/5 相合；台账引用 0 问题（origin/ledger `03800241`，seq 6961） |
| `ci-extract --rev HEAD`（koine@`abf72436`，复核 1 之后） | 退出 0；warning 5/5 相合；台账引用 0 问题（origin/ledger `473c98f6`，seq 6963）；本记录 12,016 字节，只有 info 级 `record-size` |
| `ci-extract --rev HEAD`、`id verify`（koine@`bedcd0af`，核对 1 之后） | 退出 0；台账引用 0 问题（origin/ledger `3a50ebec`，seq 7015）；没有撞号 |
| 完整四片 | 由 CI 跑，见“量两次” |

## 审查

- 复核 1（对 koine@`474fe8a4`，未参与编写的复核者 1 名；报告为工件目录 `r1/report.md`，SHA-256 `0dbba5cdafa77e2b30b0b2762033e95050607a9906d477c79a241e953d1a0e12`）：changes，中 2、低 4、nit 3。用时表（自写解析器重取 run 50497704597，177 行相同、1 行差 1 ms 的舍入）、估算、两次运行、YAML 头与 `resolves`、钉行、DD-422 的登记、CI 与本机 `ci-extract` 都相符。
  - 中 1：(a) 只看一次运行会反复要求刷新；照改为两次运行都成立，刚刷新的表其后两次都超过的不再只为 (a) 刷新。
  - 中 2：DD-420 的新句只放开“注释与本 README”。照改为本目录的 README；其余几处超出 OD-D609，登为 DD-423。
  - 低 1（阈值依据的“两项”说不清）、低 2（(b) 要 PR 作者逐文件算 span）、低 3（刷新 PR 的记录与是否另问）：照改；低 4（DD-422 的增长读法）：补记 finding.note。
  - nit 1（PR 正文的记录字节数与诊断）改正文；nit 2（测试注释，条件句仍成立）、nit 3（舍入）不改。
- 核对 1（对 koine@`abf72436`，核对者 1 名；报告为工件目录 `v1/report.md`，SHA-256 `e88b654eebdad82a4807d926edfd327bf88505c06c113e0dd52898394d15eff3`）：pass，低 1、nit 4。低 1：PR 作者要读“vitest 该文件的结果行”，CI 的 verbose 日志中没有按文件的一行，照改为该文件的 span。nit：PR 正文的记录字节数（11,925 应为 12,016）改正文；测试名的计数写明方法、改为约 80 行；“main 上相邻两次运行”加“其间没有改测试文件”；检查表补 head 一行。
- 核对 2（对 koine@`bedcd0af`，核对者 1 名；报告为工件目录 `v2/report.md`，SHA-256 `dc571cad350af2a30ee8cc258d52f730dd52d5ead4e84c5d1d002ecfce1261c0`）：changes，中 1、低 1、nit 5。OD-D612、OD-D613 两句与回答相符。中 1：第三条与 ADR-0101 决策 7、DD-391 上的回答不衔接，并告 main 上已过线；问负责人，定 OD-D614、OD-D615（见上），README 加第四条。低 1（第一份回答文件第 3、4 题一行错位）与 nit 1–5（写作 (a)、哪两次运行、依据只引“处置”、PR 正文 Summary、核对 1 报告的 SHA-256）照改。
- 其后由核对 3 核对。

## 发现

- （中）DD-422（写作者报告第 11 节）：四片 vitest 的总和在增长（run 49788290335 的 1173.6 s 到 run 50497704597 的 1423.1 s），新表四片各约 355.8 s，离 (a) 只剩约 44 s；四分之一总和超过 400 s 之后，只有改 vitest 的时限或片数，何时、由谁、按什么改没有规定。登记于台账（finding.open seq 6963）；负责人定 OD-D612，第三条写进 README，由本记录了结；“三天多了约 21%”是两次单独运行的比较，同一树上的读数范围与新文件的约 81 s 补记于台账（finding.note seq 6965，复核 1 的低 4）。
- （中）DD-423（复核 1 的中 2）：DD-420 的新句只及注释与本目录的 README，报错与提示文字、测试名与 `atlas/docs/design.md` 中的任务编号仍与规则不符，发现、决定与 ADR 编号是否属 project tracking 也没有说；超出 OD-D609 的字面；登记于台账（finding.open seq 6964）；负责人定 OD-D613 放宽，由本记录了结。

## 后续

- 量两次已由项目会话做（见“量两次”），两次都没有一片超过 400 s；合并后照 OD-D615 与新写的四条读 main 的 push 运行。
- 本 PR 不改 `atlas/` 的代码与测试，也不改共享页面（[用语](../../../plans/koine.md#用语)，`atlas/README.md` 不在其列），不另告知。
