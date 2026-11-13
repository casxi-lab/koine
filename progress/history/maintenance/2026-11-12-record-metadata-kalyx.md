---
kind: maintenance
date: 2026-11-12
---

# 2026-11-12：kalyx 历史记录的 YAML 头回填

- 日期/时区：2026-11-12（America/Los_Angeles）。
- 依据：[ADR-0042](../../../docs/decisions/0042-document-metadata.md) 决策 13、14 的“现行项目的历史记录与提案”一项。按 TS-15 的做法写定的具名清单是 `progress/history/` 下 krepi、kalyx、kosmo、kyto、kyma 与 maintenance 目录中文件名日期早于 `REQUIRED_FROM` 的记录，以及 `docs/proposals/` 中 `cas-*.md` 以外的提案，不超过 3 个 PR；本 PR 是其中之一，只含 `progress/history/kalyx/` 的全部文件，其余目录由另两个 PR 回填，本 PR 不改。不对应任何任务行，不计入任何预算。
- 执行：代理在负责人本机的 worktree `worktrees/casxi-build/record-metadata-kalyx`（分支 `docs/record-metadata-kalyx`，基点 main@`e4f4c4f`，合并前变基到含 #355 的 main@`185eba4`）中执行。值由 casxi-atlas 的抽取器生成（本地 main@`17042c1`，只读，不改），代理再逐份对照记录正文与 git 审阅；抽取器不能确定、审阅后仍有疑问的值列在下文“待负责人确认”，由负责人在 PR 中审阅。
- 工作状态：COMPLETE：本分支的改动与检查已完成。负责人 2026-11-12 批准合并 PR #353，待确认的各项都取推荐读法（所选“按推荐批准合并 (Recommended)”），第 2、3 条取“放宽检查，不改正文 (Recommended)”（#355）。合并前已变基到当时的 main@`e1561e9`（含 #354、#355）并重跑检查：check-docs PASS（`markdown=736`、`metadata=213`），没有警告；239 个测试 OK；正文差异核对同下文。

## 改动

| 文件 | 改动 |
| --- | --- |
| `progress/history/kalyx/` 中的 65 份记录 | 第 1 行插入 YAML 头，空一行之后是原正文；其中 32 份批次与关闭记录的判据行（原在标题之后的第 3 行）逐字移到 YAML 头之后，再空一行写标题（[TS-09](../../../docs/governance/task-scoping.md#开工与执行)，ADR-0042 决策 14 的例外）；两份没有判据行的停止记录不加判据行，按 [检查的放宽](2026-11-12-record-metadata-relax.md) 以页首条目“已勾选判据：无”代替；正文的其余部分不改 |
| 已有 YAML 头的 2 份 | 只改 YAML 头（下文第 8 条）：`2026-11-12-f01-t02-close.md` 的 `findings` 删去 CD-15，`2026-11-12-f03-t02-start.md` 加 `artifacts`（随它在 #349 加入的 5 张 `f03-t02-*.tsv`）；正文不改 |
| [ADR 的 YAML 头回填](2026-11-12-adr-metadata-backfill.md) | “未做”中其余三项回填一条之下加一条，指向本记录 |
| 本记录 | 新增 |

没有改动 `scripts/check_metadata.py`：kalyx 目录的要求在三个回填 PR 都合并之后再扩。`plans/`、`progress/projects/`、规则页、模板与其他目录的记录都没有改动；casxi-atlas 与各实现仓库也没有改动。

### 69 份记录

| 处理 | 种类与份数 | 文件 |
| --- | --- | --- |
| 写入 | `start` 24、`close` 23、`batch` 9、`plan-change` 3、`stop` 2、`checkpoint` 2、`founding` 1、`instantiation` 1，共 65 | 下两行以外的全部文件；其中 [`2026-11-06-f01-t04-stop.md`](../kalyx/2026-11-06-f01-t04-stop.md)、[`2026-11-07-f02-t00-stop.md`](../kalyx/2026-11-07-f02-t00-stop.md) 与 [`2026-11-09-release-each-tag.md`](../kalyx/2026-11-09-release-each-tag.md) 按负责人对第 2、3 条的回答在 [检查的放宽](2026-11-12-record-metadata-relax.md)（#355）合并之后写入 |
| 已有 YAML 头，只改 YAML 头 | `close` 1、`start` 1 | `2026-11-12-f01-t02-close.md`、`2026-11-12-f03-t02-start.md`（第 8 条） |
| 已有 YAML 头，未改 | `close` 1、`plan-change` 1 | `2026-11-12-f01-t01-close.md`、`2026-11-12-f03-t02-plan-change.md` |

## 抽取与审阅

- **抽取。** 项目组工件目录 `/Volumes/Repository/projects/calculator/artifacts/casxi-atlas-scratch/backfill-records-kalyx/`（不入库）中的 `derive.mts` 以 casxi-atlas 的 `createContext` 读 casxi-build 的 `origin/main`（`e4f4c4f`）与各组件仓库的 `origin/main`，照 `extractor/main.ts` 运行全部抽取器与 join，得出每份记录的 `deriveRecordFrontMatter`（各键的置信度）与 join 之后的值：批次的 PR 与合并提交、同一 PR 加入的 ADR、与发现的登记记录一致的 `findings`。审阅后的值写成 `final.json`，`apply.py` 插入各块并移动判据行。
- **审阅的做法。** 逐份通读 69 份记录，对照每个键，置信度低于 high 的全部、high 的也全部核对；合并提交、基线提交与制品另用 git 核对。规则照 [文档元数据](../../../docs/governance/metadata.md#历史记录)：只写该种类字段表中的键；`prs` 不写加入本记录的 casxi-build PR；`artifacts` 只写本记录的 PR 产生或冻结的文件，数据表归加入它的 PR 所加入的记录；`denominators` 写分母清单冻结的条目数，每项的数量不算，几类条目而没有合计的不写。
- **结果。** 写入的 62 份中抽取器给出 436 个键（high 328、medium 108），审阅后保留 393 个，改动 61 处（另 3 份按第 2、3 条的回答写入，块照审阅表的推荐：两份停止记录为 `stop`、`task`、`batch: 1`、`criteria_unchecked: 1` 与各自的 `adrs`，计划变更只有 `kind` 与 `date`）：`artifacts` 16、`prs` 14、`denominators` 13、`findings` 4、`adrs` 3、`tasks` 3、`baseline` 2、`criteria_progress` 2、`kind`、`batch`、`task`、`resolves` 各 1。high 的键中改了 7 个，如 `kalyx/0.1/F00/T01` 开工记录的 D1 分母由 11 改为 58（“合计 58 条”）、`kalyx/0.2/V00/T01` 开工记录的 D1 分母由 77021 改为 49（逐个编译的 49 个文件），以及立项与 0.2 实例化记录中不属其种类的 `baseline`。
- **逐份审阅表** 在同一工件目录的 `review.md`（不入库）：每份记录一节，列各键的抽取值、审阅值与置信度，改动的值附理由与正文引文；另列审阅规则、计数、待确认各条与未写入的 3 份的推荐块。

## 待负责人确认

推荐的读法已写进本分支；负责人否决的，在合并之前改写。负责人 2026-11-12 对第 2、3 条答“放宽检查，不改正文 (Recommended)”，检查的放宽经 #355 合入后 3 份已写入；其余各条与第 8 条的两处改动取推荐读法（所选“按推荐批准合并 (Recommended)”），已改。

1. [`2026-11-06-f00-t02.md`](../kalyx/2026-11-06-f00-t02.md)（“负责人临时指令，同日补登”）记为 `close`、`batch: 1`，判据行移到 YAML 头之后：它有判据行，交付 kalyx #10，是该任务唯一的一批。另一选项：`directive`，不写判据的键，判据行留在标题之后。
2. 两份停止记录没有判据行，只有页首条目“已勾选判据：无。”；决策 14 只许移动判据行。推荐：批准在两份的 YAML 头之后加一行“本批未勾选（第 1 次）”，块为 `stop`、`batch: 1`、`criteria_unchecked: 1` 与各自的 `adrs`（ADR-0026、ADR-0027）。另一选项：另开维护 PR，让检查接受 ADR-0042 之前的停止记录以该条目代替判据行。在此之前，kalyx 目录的要求扩到全部记录时这两份会失败。
3. `2026-11-09-release-each-tag.md` 只改 kalyx 交付计划的标签一条，不改任务与里程碑，而 `plan-change` 要求 `tasks`。推荐：另开维护 PR，把计划变更记录的 `tasks` 改为只在改动任务或里程碑时必填。另一选项：记为 `directive`。
4. [`2026-11-10-v00-t00-batch2.md`](../kalyx/2026-11-10-v00-t00-batch2.md) 的 `criteria_progress` 取照抄清单的计数 `{D1: "91/113"}`；判据行的另一个 D1 计数（`PORTING.md` 的 50 行中 28 行）写不进同一个键。另一选项：不写 `criteria_progress`。
5. 13 处 `denominators` 按“冻结的条目数”改写，如 `kalyx/0.1/F01/T03` 的 D3 取 5 类性质而不取每类的 1,000 组，`kalyx/0.1/F02/T04` 的 D2 取 2 次 CI 运行；几类条目而没有合计的（`kalyx/0.2/F00/T01` 的 D2、`kalyx/0.2/F01/T00` 的 D3 等）不写。另一选项：只保留分母清单中只写一个数的键。
6. 16 处 `artifacts`：开工记录冻结的数据表从批次与关闭记录移回开工记录，删去合并中没有改过的文件（被引用的 `vectors/r02.tsv`、`tests/cli.rs` 等），`kalyx/0.2/F03/T00` 关闭记录的四个文件改钉在实际改动它们的 kalyx `8b44dd5`，抽取为空的三批补上正文以路径写出、git 中改过的文件。另一选项：只删错的，不补。
7. 立项记录写 `tasks`：正文“判据改写”一条改动的 `krepi/0.1/F04/T07`、`krepi/0.1/F05/T01`、`krepi/0.1/F06/T01`；IF-03 的计划变更写里程碑 `kalyx/0.2/F00`。另一选项：立项记录不写 `tasks`。
8. 已有 YAML 头的 4 份未改。其中 `2026-11-12-f01-t02-close.md` 的 `findings` 含 CD-15，而 CD-15 的登记行随开工记录的 PR #337 加入，本 PR 也把它写进开工记录；推荐从关闭记录删去 CD-15。`2026-11-12-f03-t02-start.md` 可补 `artifacts`（随它在 #349 加入的 5 张 `f03-t02-*.tsv`）。负责人同意时在本 PR 合并之前改。

## 检查

| 检查 | 结果 |
| --- | --- |
| `.venv/bin/python -B scripts/check-docs.py`（本 worktree 的 `.venv`：CPython 3.14.8，PyYAML 6.0.3 按 `requirements.txt` 的哈希装入） | PASS（`markdown=731`、`metadata=121`），没有警告；变基到 main@`185eba4` 并写入 3 份之后 PASS（`markdown=735`、`metadata=128`），没有警告 |
| `git diff --check`、暂存后的 `git diff --cached --check` | 无输出 |
| `heavy.sh --short .venv/bin/python -B -m unittest discover -s scripts -p "test_*.py"` | 237 个测试 OK（槽 1，2026-11-13T07:11:27Z UTC 起），与 main 上相同；变基之后 239 个测试 OK（槽 1，2026-11-13T07:35:54Z UTC 起，含 #355 新增的 2 个）；本 PR 没有改测试 |
| 正文差异核对（`verify_body.py`）：逐份对照 main@`e4f4c4f`，去掉 YAML 头与其后的空行后比较 | 62 份中 30 份逐字相同，32 份只有判据行移到标题之前；kalyx 目录以外只有本记录（新增）与 ADR 回填记录新加的一行 |
| 变基到 main@`185eba4` 之后的正文差异核对（项目组工件目录 `backfill-finish/body_compare.py`，对照该提交） | 65 份写入的记录中 33 份逐字相同（含按第 2、3 条写入的 3 份），32 份只有判据行移到标题之前；已有 YAML 头的 2 份只有 YAML 头中的 1 行不同；kalyx 目录以外同上 |
| 反例：临时把 `2026-11-06-f00-t00-batch2.md` 的 `criteria_checked` 改为 `[D2, D3, D4]` | FAIL：`the criteria line ticks D2, D3, D4, D5 but criteria_checked is ['D2', 'D3', 'D4']`；恢复后与原文件逐字节相同 |
| 反例：临时把同一份的判据行放回标题之后 | FAIL：`the front matter is followed by an empty line, the criteria line, an empty line and the title`；恢复后逐字节相同 |
| 反例（变基到含 #355 的 main 之前）：临时给 `2026-11-06-f01-t04-stop.md` 与 `2026-11-09-release-each-tag.md` 加推荐块 | FAIL：分别报缺少判据行与 `missing keys for kind plan-change: tasks`；恢复后逐字节相同 |

## 未做

- 合并：须负责人批准；合并之前变基（状态页与历史记录是各会话常改的文件），重跑检查，并按负责人对上列各条的回答改写。
- 把 `scripts/check_metadata.py` 的要求扩到 kalyx 目录：在三个回填 PR 都合并之后。
