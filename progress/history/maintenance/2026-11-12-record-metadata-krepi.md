---
kind: maintenance
date: 2026-11-12
---

# 2026-11-12：krepi 历史记录的 YAML 头回填

- 日期/时区：2026-11-12（America/Los_Angeles）。
- 依据：[ADR-0042](../../../docs/decisions/0042-document-metadata.md) 决策 13、14 的“现行项目的历史记录与提案”一项：`progress/history/` 下 krepi、kalyx、kosmo、kyto、kyma 与 maintenance 目录中文件名日期早于 `REQUIRED_FROM` 的记录，以及 `docs/proposals/` 中 `cas-*.md` 以外的提案，不超过 3 个 PR（TS-15 的具名清单）。本 PR 是其中之一，回填 `progress/history/krepi/` 的全部记录；kalyx 目录与其余目录、提案由另两个 PR 回填。不对应任何任务行，不计入任何预算。
- 执行：代理在负责人本机的 worktree `worktrees/casxi-build/record-metadata-krepi`（分支 `docs/record-metadata-krepi`，基点 main@`e4f4c4f`）中执行。值由 casxi-atlas 的抽取器生成（本地 main@`17042c1`，只读，不改），代理再逐份对照正文审阅；抽取器不能确定、审阅后仍有疑问的值列在下文“待负责人确认”，由负责人在 PR 中审阅。
- 工作状态：COMPLETE：本分支的改动与检查已完成。负责人 2026-11-12 批准合并 PR #354，待确认的 10 项都取推荐读法（所选“按推荐批准合并 (Recommended)”）；第 5 条 `artifacts` 的取法另经负责人选“产生或改动的文件 (Recommended)”，三个回填 PR 统一为本 PR 的取法。合并前已变基到当时的 main@`185eba4` 并重跑检查：check-docs PASS（`markdown=735`、`metadata=147`），没有警告；239 个测试 OK；正文差异核对同下文。

## 改动

| 文件 | 改动 |
| --- | --- |
| 下表 84 份记录 | 第 1 行插入 YAML 头，空一行之后是原文；29 份批次、关闭与决策记录的判据行由第 3 行（标题之后）移到 YAML 头之后的第一行，文字不变（ADR-0042 决策 14 的例外）；正文的其余部分不改 |
| [ADR 的 YAML 头回填](2026-11-12-adr-metadata-backfill.md) | “未做”第二条加指向本记录的链接 |

目录中已有 YAML 头的 [krepi/0.1/V00/T07 的开工记录](../krepi/2026-11-12-v00-t07-start.md) 不改。`scripts/check_metadata.py` 不改：要求的范围（`REQUIRED_FROM`）在三个回填 PR 都合并之后再扩。没有改动规则页、模板、`plans/`、`progress/projects/`、ADR 与其他目录的记录；casxi-atlas 与各实现仓库都没有改动。

### 84 份记录

| `kind` | 文件 |
| --- | --- |
| `start`（21） | `2026-11-03-f00-t00-start`、`2026-11-04-f00-t01-start`、`2026-11-04-f00-t07-start`、`2026-11-04-f01-t00-start`、`2026-11-04-f01-t01-start`、`2026-11-04-f01-t06-start`、`2026-11-05-f00-t02-start`、`2026-11-05-f00-t03-start`、`2026-11-05-v00-t00-start`、`2026-11-07-v00-t09-start`、`2026-11-08-f00-t06-start`、`2026-11-08-f01-t02-start`、`2026-11-08-f02-t00-start`、`2026-11-09-f00-t08-start`、`2026-11-09-f01-t03-start`、`2026-11-09-f02-t04-start`、`2026-11-10-f03-t07-start`、`2026-11-10-f03-t08-start`、`2026-11-10-f03-t09-start`、`2026-11-10-v00-t06-start`、`2026-11-11-f04-t08-start` |
| `batch`（31） | `2026-11-05-f00-t03-batch1`、`2026-11-05-f01-t00-batch1`、`2026-11-05-f01-t01-batch1`、`2026-11-05-f01-t06-batch1`、`2026-11-06-f00-t03-batch2`、`2026-11-06-v00-t00-batch1`、`2026-11-06-v00-t00-batch2`、`2026-11-06-v00-t00-batch3`、`2026-11-07-v00-t00-batch4`、`2026-11-07-v00-t00-batch5`、`2026-11-07-v00-t00-batch6`、`2026-11-07-v00-t09-batch1`、`2026-11-08-f00-t06-batch1`、`2026-11-08-f01-t02-batch1`、`2026-11-08-f02-t00-batch1`、`2026-11-08-v00-t09-batch2`、`2026-11-09-f00-t06-batch2`、`2026-11-09-f00-t06-batch3`、`2026-11-09-f00-t08-batch1`、`2026-11-09-f01-t02-batch2`、`2026-11-09-f01-t03-batch1`、`2026-11-09-f01-t03-batch2`、`2026-11-09-f02-t00-batch2`、`2026-11-09-f02-t04-batch1`、`2026-11-10-f03-t07-batch1`、`2026-11-10-f03-t09-batch1`、`2026-11-10-v00-t06-batch1`、`2026-11-10-v00-t06-batch2`、`2026-11-11-f03-t08-batch1`、`2026-11-11-f04-t08-batch1`、`2026-11-12-f04-t08-batch2` |
| `close`（21） | `2026-11-03-f00-t00-close`、`2026-11-04-f00-t01-close`、`2026-11-04-f00-t07-close`、`2026-11-05-f00-t02-close`、`2026-11-05-f01-t00-close`、`2026-11-05-f01-t01-close`、`2026-11-05-f01-t06-close`、`2026-11-06-f00-t03-close`、`2026-11-07-v00-t00-close`、`2026-11-08-v00-t09-close`、`2026-11-09-f00-t06-close`、`2026-11-09-f01-t02-close`、`2026-11-09-f02-t00-close`、`2026-11-10-f00-t08-close`、`2026-11-10-f01-t03-close`、`2026-11-10-f02-t04-close`、`2026-11-10-f03-t07-close`、`2026-11-10-f03-t09-close`、`2026-11-10-v00-t06-close`、`2026-11-11-f03-t08-close`、`2026-11-12-f04-t08-close` |
| `decision`（2） | `2026-11-09-f01-t02-decisions`、`2026-11-09-f01-t03-decisions` |
| `plan-change`（8） | `2026-11-03-layout-tiers-checkpoints`、`2026-11-03-plan-change`、`2026-11-04-f01-architecture-rules`、`2026-11-05-f01-decisions`、`2026-11-05-f01-t00-security-page`、`2026-11-05-proof-gate-plan-change`、`2026-11-08-plan-change`、`2026-11-10-f00-t04-split` |
| `founding`（1） | `2026-11-03-refoundation` |

判据行原在第 1 行的 25 份照旧在 YAML 头之后的第一行；原在第 3 行的 29 份移位。判据行写作旧式“本批未勾选判据”的 4 份原样移动，`criteria_unchecked` 见下文第 8 条。

## 抽取与审阅

- **抽取。** 项目组工件目录 `/Volumes/Repository/projects/calculator/artifacts/casxi-atlas-scratch/backfill-records-krepi/`（不入库）中的 `derive.mts` 以 casxi-atlas 的 `createContext` 读 casxi-build 的 `origin/main`（`e4f4c4f`）与各组件仓库的 origin/main，照 `extractor/main.ts` 的 `buildBundle` 运行全部抽取器与 join，得出每份记录的 `deriveRecordFrontMatter`（带各字段的置信度）与 join 之后的值；`candidate.py` 取 join 改正的值（批次自己的 PR 与合并提交、与 `Finding.sourceRecord` 一致的登记、同一 PR 加入的 ADR），去掉加入本记录的 casxi-build PR 与字段表之外的键；`final.py` 写入审阅的结果，`render.mts` 用 casxi-atlas 的 `renderRecordFrontMatter` 写出各块，`apply.py` 插入各块并移动判据行。
- **审阅的做法。** 84 份逐份读页首、判据行与相关段落，所有字段都对照正文（置信度不是 high 的全部核对，high 的也全部核对）；`prs`、`merges`、`baseline` 另用 git 与 GitHub 核对（每个提交在所写的仓库中存在，每个 PR 的合并提交在 `merges` 中），钉住的制品核对在该提交存在、并与合并的改动对照。照 [文档元数据](../../../docs/governance/metadata.md#历史记录) 的字段表：只写该种类可用的键（`baseline` 与 `denominators` 只给开工记录）；`prs` 只写实现仓库的 PR 与其他 casxi-build PR；`adrs` 只写本次引入或采纳的；`findings` 只写本记录登记的，`resolves` 只写本记录删去或处置完的；`date` 等于文件名的日期；计划变更的任务都写进 `tasks`。
- **结果。** 抽取器给出 84 份共 700 个字段（high 436、medium 246、low 18）。审阅后 27 份照抽取，57 份共改 114 处：去掉加入本记录的 casxi-build PR 27 份、非开工记录的 `baseline` 12 份；`kind` 改 2 份（两份规划记录由 decision 改为 plan-change）；计划变更的 `tasks` 补全 6 份，去掉里程碑或主任务的 `task` 4 份；开工记录的计划产物删去 11 份，F00/T00 冻结的文件补全，另有 4 份批次与关闭记录补上正文点名的产物、1 份删去未合并的探测改动；探测 PR 与冻结说明的 PR 补 4 份（含 1 个合并提交）；`adrs` 由 join 补 3 份（同一 PR 加入的 ADR-0017、0018、0020–0022），删去只引用的 1 份；`findings` 照 join 改 3 份；`resolves` 中将来时或只改写的处置删去 5 份，补 OD-K17–OD-K20 1 份；`denominators` 改 11 份，`criteria_progress` 改 16 份；`date` 改 1 份（`2026-11-08-v00-t09-batch2`）；开工记录基线中误记仓库的提交改正 1 处（`krepi@ec8305c` → `casxi-system@ec8305c`）。join 补给 `2026-11-07-v00-t00-close` 的 KD-44 不写（KD-44 的登记行由后来的提交加入，来源格只引用该记录）。
- **逐份审阅表** 在项目组工件目录 `/Volumes/Repository/projects/calculator/artifacts/casxi-atlas-scratch/backfill-records-krepi/review.md`（不入库）：每份一行（kind、任务、批次、判据、PR、合并提交、制品、ADR、发现、解决的事项，抽取值与审阅值），每处改动的引文，以及判据行的移位与给 casxi-atlas 的抽取问题。

## 待负责人确认

推荐的读法已写进本分支；负责人否决的，在合并之前改写。

1. **开工记录的 `artifacts`。** 抽取器给 12 份开工记录列出制品；其中 11 份是“交付位置”一条或分母清单中的计划产物（未钉提交），删去，由交付它们的批次与关闭记录列出（规则页：“本次产生或冻结的文件”）；只有 `2026-11-03-f00-t00-start` 保留分母清单按提交冻结的 26 个文件（抽取器 22 个，补全）。另一选项：保留计划产物。
2. **两份规划记录改为 plan-change。** `2026-11-03-layout-tiers-checkpoints`（ADR-0019）与 `2026-11-05-f01-decisions`（ADR-0020–0022）抽取为 decision，但没有主任务、批次号与判据行（后者写明“不是批次记录”，一份对应三个任务），不合 decision 的字段表；改为 plan-change，`tasks` 写改写的任务行。F01 决策记录各任务一节的“ADR PR 勾选：D3、D4、D5”在 plan-change 中没有字段。另一选项：review 或 directive。
3. **计划变更的 `tasks` 写到多细。** 写正文点名的改写、新增与作废的编号：`2026-11-03-plan-change` 37 项（新增 23 个任务、`krepi/0.1/V01`–`V11` 11 个里程碑、作废 `V00/T01`–`T03`），`2026-11-05-proof-gate-plan-change` 14 项（“11 个规格行”“11 个精化行”未点名，不写），`2026-11-08-plan-change` 9 项。另一选项：大范围的重排只写里程碑。
4. **未合并的探测 PR 写进 `prs`。** krepi/0.1/F00/T02 的 krepi#7、kosmo#4、kalyx#4（D4 的分母“D4 探测 PR 3 个”）、F00/T06 批 2、批 3 的 krepi#24、#29、F00/T08 关闭的 kosmo#6、kalyx#21（都已关闭、未合并；预算不计）。join 把 #24、#29 记为提及。另一选项：只写合并的 PR。
5. **`artifacts` 的取法。** 本 PR 照抽取器：本批产生或改动、正文点名的文件（含改写的 `docs/architecture.md` 等，F01 各任务的交付物就是改写架构页），钉到本批的合并提交；关闭记录按 D4、D6 一类判据冻结 SHA-256 的文件也列（如 F03/T09 关闭的 4 份）。并行的 #352 的维护记录写“制品照先例只列产生的文件”，两个 PR 的取法不同，三个回填 PR 合并之前宜统一为一种。推荐本 PR 的取法。
6. **`denominators` 与 `criteria_progress`。** 一个判据在开工记录中有多个计数时不写分母（抽取器取第一个数，如 F01/T03 D1 取了候选上限 3），只保留批次按其计数或只有一个计数的键；进度只写与保留的分母对应的 `k/n`（如 F04/T08 D5 “21/28、3/4”只写 21/28）。改了 11 份开工记录的分母与 16 份批次记录的进度。另一选项：照抽取器保留第一个计数。
7. **`2026-11-05-f00-t03-start` 的 D2 分母写 128。** 分母清单写 134 项，开工后的计划变更减为 128 项，批 1、2 都按 /128 计。另一选项：开工时冻结的 134。
8. **旧式判据行“本批未勾选判据”的次数。** F00/T03 批 1、批 2 与 V00/T00 批 1、批 2 的 `criteria_unchecked` 按连续未勾选的批数写 1、2、1、2（V00/T00 批 3 自写“第 3 次”，与之一致）。
9. **`2026-11-03-f00-t00-close` 的 `prs` 写 casxi-system#56。** 关闭记录的“仓库/提交”一条列出冻结标签与 PR #56（README 与 AGENTS 的冻结说明），合并提交 b832507 写进 `merges`；三个实现仓库是直接推送的根提交，没有 PR 与合并提交。另一选项：不写。
10. **`2026-11-08-plan-change` 的 `resolves` 补 OD-K17–OD-K20。** 这四项“登记时即由负责人作出决定，不进状态页的表”。另一选项：没有在表中出现过的不写。

## 注意

- 4 份记录（krepi/0.1/F00/T03 批 1、批 2，krepi/0.1/V00/T00 批 1、批 2）的判据行是旧式的“本批未勾选判据”，`scripts/check_metadata.py` 只在该记录不要求 YAML 头时放行（`LEGACY_UNCHECKED`）。三个回填 PR 合并后把要求扩到这些目录时，这一放行要保留给回填过的记录，否则这 4 份报错。

## 检查

| 检查 | 结果 |
| --- | --- |
| `.venv/bin/python -B scripts/check-docs.py`（本 worktree 的 `.venv`：CPython 3.14.8，PyYAML 6.0.3 按 `requirements.txt` 的哈希装入） | PASS（`markdown=731`、`metadata=143`），没有警告；main@`e4f4c4f` 上为 `markdown=730`、`metadata=58`，同样没有警告 |
| `git diff --check`、暂存后的 `git diff --cached --check` | 无输出 |
| `heavy.sh --short .venv/bin/python -B -m unittest discover -s scripts -p "test_*.py"` | 237 个测试 OK |
| 正文差异核对（`body_check.py`）：84 份去掉 YAML 头与其后的空行，与 main@`e4f4c4f` 逐字节比较 | 55 份相同；29 份只有判据行与标题互换位置（第 1、3 行），其余相同 |
| 反例：临时把 `2026-11-12-f04-t08-batch2.md` 的 `criteria_checked` 改为 `[D2]`；另改它正文的一个日期 | check-docs FAIL：`progress/history/krepi/2026-11-12-f04-t08-batch2.md:15: the criteria line ticks D2, D4 but criteria_checked is ['D2']`；`body_check.py` 报 `body differs`；恢复后与原文件逐字节相同 |

## 未做

- 合并：须负责人批准；合并之前变基到当时的 main（状态页与历史记录由并行会话常改）、重跑检查，并按负责人对上列各条的回答改写。
- kalyx 目录，以及 kosmo、kyto、kyma、maintenance 目录的记录与提案（同一项的另两个 PR）；三个 PR 都合并之后，把 `scripts/check_metadata.py` 的要求扩到回填的目录（见上文“注意”）。
- ADR-0042 决策 13 的版本表与登记表两项回填。
