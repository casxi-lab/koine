---
kind: maintenance
date: 2026-11-13
adrs: [ADR-0042]
---

# 2026-11-13：状态页登记表的结构

- 日期/时区：2026-11-13（America/Los_Angeles）。
- 依据：[ADR-0042](../../../docs/decisions/0042-document-metadata.md) 决策 13、16 的“状态页的登记表”一项（1 个 PR），以及负责人的两个回答：第 2 批第 3 题选“状态页登记表结构”；第 3 批第 2 题“不恢复，网站从 git 还原 (Recommended)”，登记表改写之前已删去的行不恢复。表的写法以 [文档元数据](../../../docs/governance/metadata.md#计划与状态页的表) 为准。不对应任何任务行，不计入任何预算。
- 执行：代理在负责人本机的 worktree `worktrees/casxi-build/register-structure`（分支 `docs/register-structure`，基点 main@`e2452e0`，#361 的合并提交）中执行。值由 casxi-atlas 的数据（本地 main@`e573e7e` 生成的 `public/data/core.json`，读的是 casxi-build main@`75f4dcd`；只读，没有重新生成）、历史记录 YAML 头的 `findings` 与 main 的 first-parent 历史得出，代理再逐行对照建议归属一格与登记它的记录审阅；规则不能确定、审阅后仍有疑问的值列在下文“待负责人确认”，推荐值已写进本分支。
- 工作状态：COMPLETE：本分支的改动与检查已完成。负责人 2026-11-13 批准合并 PR #362，待确认的各条都取推荐读法，并选择立即合并（所选“批准，现在合并 (Recommended)”）；合并前按下文“变基”在当时的 main 上重新生成并重跑检查。

## 改动

| 文件 | 改动 |
| --- | --- |
| [krepi 0.1](../../projects/krepi-0.1.md)、[kalyx 0.1](../../projects/kalyx-0.1.md)、[kalyx 0.2](../../projects/kalyx-0.2.md)、[kosmo 0.1](../../projects/kosmo-0.1.md) 与 [kyto 0.1](../../projects/kyto-0.1.md) 的状态页 | 发现登记：表头改为编号、日期、状态、来源、发现、建议归属六列，每行插入状态与来源两格；状态不是 OPEN 的行按原次序移到其后同列的“已处置”子表；导言首句之后加一句指向规则页。待负责人决定：未决表的表头统一为四列（krepi 与 kalyx 0.1 原为“涉及任务”“决定前的处理”，kyto 原来没有表，在“暂无。”之后加空表），其后加空的“已决定”子表；导言中“决定记入 ADR 或计划变更后，从本表删除该行并在历史记录中注明。”一句换为新的做法。编号、日期、发现与建议归属各格，以及导言中记录过去决定的句子，都不改 |
| [文档元数据的维护记录](2026-11-12-document-metadata.md) | “未做”第一条加指向本记录的链接 |

| 状态页 | 发现登记的行 | 未决表 | “已处置” | 待负责人决定 |
| --- | --- | --- | --- | --- |
| krepi 0.1 | 133 | 130 | 3：KD-118、KD-137、KD-138（ABSORBED） | 4 行，表头统一 |
| kalyx 0.1 | 3 | 0 | 3：CD-01、CD-02、CD-03（ABSORBED） | 空表，表头统一 |
| kalyx 0.2 | 12 | 9 | 3：CD-09（RESOLVED），CD-11、CD-14（DEFERRED） | 空表，表头已是四列 |
| kosmo 0.1 | 43 | 37 | 6：UD-01、UD-07、UD-14、UD-34、UD-35（RESOLVED），UD-25（TRANSFERRED） | 4 行，表头已是四列 |
| kyto 0.1 | 11 | 8 | 3：MD-03、MD-04、MD-09（ABSORBED） | 加空表 |

共 202 行：OPEN 184、ABSORBED 9、RESOLVED 6、DEFERRED 2、TRANSFERRED 1。来源 149 行是登记它的任务（其中 78 行带批次），53 行是加入该行的 casxi-build PR。“已决定”子表都是空的：此前作出的决定照原样留在导言中，此后的决定按规则页加行。没有改动规则页、检查脚本、模板、计划与其他历史记录；casxi-atlas 与各实现仓库都没有改动。

## 抽取与审阅

- **状态。** 由建议归属开头的处置字样推出：“已纳入”为 ABSORBED；“已处置”为 RESOLVED，其首句写纳入某任务的开工记录时为 ABSORBED；“已在…登记为”与“改归”为 TRANSFERRED；“本版不处理”与“0.2 不处理”为 DEFERRED；写“已由某任务的开工记录纳入”的为 ABSORBED；其余为 OPEN。casxi-atlas 的 awaiting-owner（17 行，等负责人决定）不在词表中，写 OPEN。另有 4 行由审阅改定（KD-127、CD-09、MD-03、MD-04）。
- **来源。** 取 YAML 头的 `findings` 列出该编号的历史记录：有 `task` 时写该任务，批次、关闭、停止与决策记录另写“批 n”；没有 `task`（立项、实例化、计划变更、评审、维护）时写把该行加入状态页的 casxi-build PR，由 main 的 first-parent 历史（`git log --first-parent -G`）得出，与 casxi-atlas 的 `addedIn` 逐行一致。另有 7 行由审阅改定（KD-18、KD-21、KD-22、KD-179、CD-06–CD-08）。
- **与 casxi-atlas 的差别。** 12 处：状态 8 行（KD-118、KD-127、KD-137、KD-138 由 OPEN 改为 ABSORBED，CD-09 由 OPEN 改为 RESOLVED，MD-03、MD-04 与 MD-09 由 RESOLVED 改为 ABSORBED），来源 4 行（MD-01–MD-04 写 PR 而不写任务）；其余来源只多了批号（75 行，casxi-atlas 只从正文读批号）。
- **casxi-atlas 数据之后的改动。** casxi-atlas 的数据读 main@`75f4dcd`；其后到本分支基点之间改动过的行按同样的规则重新推导，并逐条重读建议归属：UD-38 的建议归属由 #359 改为“部分处置：…”，其余部分仍有承接者，仍为 OPEN。
- **逐行审阅表** 在项目组工件目录 `/Volumes/Repository/projects/calculator/artifacts/casxi-atlas-scratch/backfill-registers/review.md`（不入库）：每行的 casxi-atlas 值、推导值与最终值，登记它的记录、加入它的 PR 与状态的变化。

## 待负责人确认

推荐的读法已写进本分支；负责人否决的，在合并之前改写。

1. CD-01–CD-03 取 ABSORBED：0.2 实例化时纳入任务行，不是纳入开工记录，问题仍待所纳入的任务交付。另一读法：RESOLVED。
2. MD-03、MD-04 取 ABSORBED：建议归属以“已处置”开头，内容是经计划变更纳入 `kyto/0.1/H00/T00` D4、D5 与 `kyto/0.1/H00/T02` D1、D6，与第 1 条同类。另一读法：RESOLVED。
3. KD-118、KD-127、KD-137、KD-138 取 ABSORBED、移到“已处置”：`krepi/0.1/V00/T07` 的开工记录写明四条纳入，并写合并或关闭后删去；按新规则不删。KD-118 的 ADR 文字部分在该任务关闭时并入 KD-31（仍 OPEN）。另一读法：留 OPEN 到 `krepi/0.1/V00/T07` 关闭。
4. CD-09 取 RESOLVED：负责人 2026-11-10 决定标为误报，告警已关闭，没有承接任务。另一读法：OPEN。
5. DEFERRED 算作处置过的状态：CD-11、CD-14 移到“已处置”。另一读法：DEFERRED 留在未决表中，到承接的版本实例化时再移。
6. KD-65（负责人决定暂时接受现状，不另立任务行）取 OPEN。另一读法：DEFERRED。
7. 来源：MD-01–MD-04 写 `casxi-build#314`（拆分 `krepi/0.1/F00/T04` 的计划变更，不开工任务；发现一格写 PR #314 评审），而不写 `krepi/0.1/F00/T04`；KD-18、KD-21、KD-22 写 `krepi/0.1/F01/T01`（F01 决策记录中该任务一节登记，那次 ADR PR 没有批号），而不写 `casxi-build#179`；CD-06–CD-08 写 `kalyx/0.2/V00/T00` 批 3（发现一格所写，经 #305 的计划变更登记）。

## 变基

状态页几乎每次合并都改，本分支的页面改动由工件目录中的 `restructure.py` 生成，变基时在新的 main 上重新生成，不手工解冲突：`reapply.sh` 从新的 main 建分支，取本分支的维护记录，按同样的规则改写五个状态页并给上一级记录加链接，再运行 `bodycheck.py`（正文核对）与 check-docs；新出现的行、建议归属改过的行与审阅值不同的行逐条列出，须审阅后才提交。

## 检查

| 检查 | 结果 |
| --- | --- |
| `.venv/bin/python -B scripts/check-docs.py`（本 worktree 的 `.venv`：PyYAML 6.0.3 按 `requirements.txt` 的哈希装入） | PASS（`markdown=747`、`metadata=266`），没有警告 |
| `git diff --check`、暂存后的 `git diff --cached --check` | 无输出 |
| `heavy.sh --short .venv/bin/python -B -m unittest discover -s scripts -p "test_*.py"` | 239 个测试 OK（槽 s1，2026-11-13T08:41:49Z UTC 起） |
| 正文核对（`bodycheck.py`）：按与改写独立的逆变换还原五个状态页，与基点逐字节比较 | PASS：每行的编号、日期、发现与建议归属四格相同，每行只在一张表中、表内次序不变，状态在词表中、OPEN 只在未决表，来源是任务（可带“批 n”）或基点上已合并的 casxi-build PR（任务编号是否有定义由 check-docs 核对）；改动的文件只有五个状态页、本记录与上一级记录的一行 |
| 反例：临时把 MD-11 的建议归属删去一个字、把 KD-01（OPEN）移到“已处置”、把 UD-02 的来源改为 `casxi-build#9999` | `bodycheck.py` FAIL：MD-11 报四格与基点不同、逆变换不等，KD-01 报 OPEN 在“已处置”与次序改变，UD-02 报不是基点上已合并的 PR；恢复后逐字节相同，PASS |

## 未做

- 登记表的检查：决策 16 与规则页没有把登记表的结构交给 `scripts/check_metadata.py` 或 `scripts/check_krepi_stages.py`，本 PR 不加检查。现有的 check-docs 只核对各行的格数与任务编号的引用（未定义与取消的编号报错）；状态的词表、“已处置”中不得有 OPEN、来源的写法现在只由工件目录中的 `bodycheck.py` 在本 PR 中核对。是否加进检查脚本由负责人决定，加时按规则页改动的做法另写维护记录。
- `krepi/0.1/V00/T07` 开工记录的 YAML 头没有列出它登记的 KD-179；本 PR 不改历史记录。
- kalyx 0.1 发现登记导言中的“下表三项”现在指“已处置”子表中的三行，文字不改。
