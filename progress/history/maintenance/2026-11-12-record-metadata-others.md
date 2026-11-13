---
kind: maintenance
date: 2026-11-12
---

# 2026-11-12：kosmo、kyto、kyma 与 maintenance 的历史记录和提案的 YAML 头回填

- 日期/时区：2026-11-12（America/Los_Angeles）。
- 依据：[ADR-0042](../../../docs/decisions/0042-document-metadata.md) 决策 13、14 的“现行项目的历史记录与提案”一项：`progress/history/` 下 krepi、kalyx、kosmo、kyto、kyma 与 maintenance 目录中文件名日期早于 `REQUIRED_FROM` 的记录，以及 `docs/proposals/` 中 `cas-*.md` 以外的提案，不超过 3 个 PR（TS-15 的具名清单）。本 PR 是其中之一，回填 kosmo、kyto、kyma 与 maintenance 目录的记录和全部提案；krepi 与 kalyx 目录的记录由另两个 PR 回填。不对应任何任务行，不计入任何预算。
- 执行：代理在负责人本机的 worktree `worktrees/casxi-build/record-metadata-others`（分支 `docs/record-metadata-others`，基点 main@`e4f4c4f`）中执行。值由 casxi-atlas 的抽取器生成（本地 main@`17042c1`，只读，不改），代理再逐份对照正文审阅；抽取器不能确定、审阅后仍有疑问的值列在下文“待负责人确认”，由负责人在 PR 中审阅。
- 工作状态：COMPLETE：本分支的改动与检查已完成。负责人 2026-11-12 批准合并 PR #352，待确认的 8 项都取推荐读法（所选“按推荐批准合并 (Recommended)”）；`artifacts` 经负责人选“产生或改动的文件 (Recommended)”统一为 krepi 回填（#354）的取法，见下文“制品的统一”。合并前已变基到当时的 main@`a668ede`（含 #353、#354、#355）并重跑检查：check-docs PASS（`markdown=737`、`metadata=256`），没有警告；239 个测试 OK；正文差异核对同下文；变基后这些目录中新加的 5 份（kosmo/0.1/F00/T01 的开工与批 1 记录，krepi、kalyx 回填与检查放宽的维护记录）已带 YAML 头，不改。

## 改动

| 文件 | 改动 |
| --- | --- |
| 下表 25 份记录与 17 份提案 | 第 1 行插入 YAML 头，空一行之后是原文；kosmo 的 `2026-11-11-f04-t02-batch1.md` 与 `2026-11-11-f04-t02-close.md` 把判据行由第 3 行（标题之后）移到 YAML 头之后的第一行，文字不变（ADR-0042 决策 14 的例外）；正文的其余部分不改 |
| [文档元数据的维护记录](2026-11-12-document-metadata.md) | “未做”第一条加指向本记录的链接 |

清单中已有 YAML 头的三份不改：[ADR 的 YAML 头回填](2026-11-12-adr-metadata-backfill.md) 与 [文档元数据](2026-11-12-document-metadata.md) 两份维护记录，以及 [kyto/0.1/H00/T00 的开工记录](../kyto/2026-11-12-h00-t00-start.md)。`scripts/check_metadata.py` 不改：要求的范围（`REQUIRED_FROM`、`PROPOSALS_WITHOUT_METADATA`）在三个回填 PR 都合并之后再扩。没有改动规则页、模板、`plans/`、`progress/projects/`、ADR 与其他历史记录；casxi-atlas 与各实现仓库都没有改动。

### 25 份记录与 17 份提案

| 目录 | 文件与 `kind` |
| --- | --- |
| `progress/history/kosmo/`（10） | `2026-11-08-founding` founding；`2026-11-09-display-stack-proposal` plan-change；`2026-11-09-f00-t03-wording` plan-change；`2026-11-09-kalyx-reply` reply；`2026-11-09-long-term-plan` instantiation；`2026-11-11-f04-t02-start` start；`2026-11-11-f04-t02-batch1` batch；`2026-11-11-f04-t02-close` close；`2026-11-11-kyto-two-families` plan-change；`2026-11-12-kyto-adr0041-review` review |
| `progress/history/kyma/`（1） | `2026-11-08-founding` founding |
| `progress/history/kyto/`（9） | `2026-11-10-reinstantiation` plan-change；`2026-11-11-cm5-arrival` sample；`2026-11-11-cm5-unboxing` sample；`2026-11-11-e00-owner-pause` owner-pause；`2026-11-11-form-platform-plan-change` plan-change；`2026-11-11-h01-first-segment-plan-change` plan-change；`2026-11-11-hil-receipt-plan-change` plan-change；`2026-11-11-long-term-plan` plan-change；`2026-11-11-m00-t01-owner-pause` owner-pause |
| `progress/history/maintenance/`（5） | `2026-10-09-reorganization`、`2026-11-08-kamp-krino-kyklo-repositories`、`2026-11-08-kyma-kyto-repositories`、`2026-11-10-kyma-archive`、`2026-11-10-kyto-public`，都是 maintenance |
| `docs/proposals/`（17） | decided：`krepi-device-trust`、`krepi-extraction-blockers`、`krepi-object-abi-vm-execution`、`krepi-posix-baseline`、`krepi-process-posix-linux`、`krepi-proof-gate`、`krepi-storage-boot`、`krepi-threat-model-integrity`、`kyto-prototype-budget`；open：`kosmo-display-stack`；superseded：`activation-admission`、`low-level-proof-pilot`、`object-authority-lifecycle`、`object-wait`、`shared-group-stop`、`shared-thread-cancellation`、`shared-thread-fault` |

## 抽取与审阅

- **抽取。** 项目组工件目录 `/Volumes/Repository/projects/calculator/artifacts/casxi-atlas-scratch/backfill-records-others/`（不入库）中的 `derive.mts` 以 casxi-atlas 的 `createContext` 读 casxi-build 的 `origin/main`（`e4f4c4f`）与各组件仓库的 origin/main，经 `extractRecords` 与 `deriveRecordFrontMatter` 得出每份记录的 YAML 头与各字段的置信度，再以 `buildBundle` 的 join 结果重算：PR 与提及的 PR 分开、合并提交按 git 对齐、登记的发现与 `Finding.sourceRecord` 一致、同一 PR 加入的 ADR；提案取 `parseProposalMeta` 与依据中引用它的 ADR。审阅后的值写成 `final.py`（每处改动带引文），`render.mts` 用 casxi-atlas 的 `renderRecordFrontMatter` 写出记录的块，提案的块按 [功能提案模板](../../../templates/feature-proposal.md) 的键序写；`apply.py` 插入各块并移动判据行，`verify_body.py` 核对正文。
- **审阅的做法。** 42 份逐份通读页首与正文，置信度不是 high 的字段全部核对，high 的字段也全部核对。照 [文档元数据](../../../docs/governance/metadata.md#历史记录) 的字段表：只写该种类可用的键（`baseline` 只给开工记录）；加入本记录的 casxi-build PR 不写（由 git 得到），`prs` 只写实现仓库的 PR 与其他 casxi-build PR；`adrs` 只写本次引入或采纳的；`findings` 只写本记录登记的；`date` 等于文件名的日期；计划变更与负责人暂停的任务都写进 `tasks`。
- **结果。** 抽取器给出记录字段 121 个（high 81、medium 39、low 1）。审阅后：删去非开工记录的 `baseline` 12 份、加入本记录的 casxi-build PR 9 份、只引用的 ADR 1 份（`kyto/2026-11-11-cm5-arrival` 的 ADR-0039）；`kind` 改 2 份（`kosmo/2026-11-12-kyto-adr0041-review` 由 decision 改为 review，`kyto/2026-11-11-long-term-plan` 由 decision 改为 plan-change）；`date` 改 3 份（等于文件名的日期）；`tasks` 补全或由 `task` 移入 10 份；实现仓库的 PR 与合并提交补 3 份（kyto#2、#3、#4），评审记录另写所评审的 casxi-build#339；发现补 2 份（MD-06；MD-08、MD-09）；制品补 2 份（两份新提案；制品统一之后的取法见下一条）。提案：`status` 17 份都由审阅给出（抽取器没有这一项），`decided_by` 照依据中引用它的 ADR，System 提案改为 superseded 并写 ADR-0017；System 提案的 `task` 删去 4 份、改 1 份，`batch` 补 2 份，`criteria` 补 1 份。
- **制品的统一。** 负责人 2026-11-12 选“产生或改动的文件 (Recommended)”：三个回填 PR 的 `artifacts` 统一为 krepi 回填（#354）的取法，列本次工作产生或改动、正文点名、git 核对其自己的合并提交（新建的仓库为其根提交）确实改动过的文件；casxi-build 的文件只列提案与数据文件（同 #353、#354）；开工记录只列分母清单冻结的文件，关闭记录另列为判据冻结 SHA-256 的文件。按此重算 25 份记录，6 份改动，`artifacts` 由 3 份 3 项变为 8 份 86 项：kyto#3、#4、#2 改写、正文点名的 kyto 文档（`kyto/2026-11-11-form-platform-plan-change` 4 项、`kyto/2026-11-11-long-term-plan` 加 3 项、`maintenance/2026-11-10-kyma-archive` 4 项，钉到各自的合并提交）；`kosmo/2026-11-09-long-term-plan` 改了一处引文的显示栈提案 1 项；两份建仓记录“初始内容”一节点名的初始文件（`maintenance/2026-11-08-kamp-krino-kyklo-repositories` 三仓各 15 项、`maintenance/2026-11-08-kyma-kyto-repositories` 两仓各 13 项，钉到各仓唯一的根提交，同 krepi/0.1/F00/T07 的关闭记录；正文写作目录的 `xtask/` 照写目录）。`kosmo/2026-11-11-f04-t02-start` 的分母清单 A、B 引用提案与 krepi 旧编号对照在某一提交上的行，是比较的输入，不是本任务冻结的产物，不列（同 #354 的开工记录）。每个钉住的制品都核对过：在该提交存在，并由该提交相对第一父提交改动（根提交为新增）；casxi-build 的制品在 main 上存在。重算的脚本与核对输出在项目组工件目录 `/Volumes/Repository/projects/calculator/artifacts/casxi-atlas-scratch/backfill-finish/`（不入库）。
- **逐份审阅表** 在项目组工件目录 `/Volumes/Repository/projects/calculator/artifacts/casxi-atlas-scratch/backfill-records-others/review.md`（不入库）：每份一行（kind、日期、任务、批次、判据、PR、合并提交、制品、ADR、发现、解决的事项，抽取值与审阅值），每处改动的引文，以及计数与待确认各条。

## 待负责人确认

推荐的读法已写进本分支；负责人否决的，在合并之前改写。

1. `kyto/2026-11-11-long-term-plan`（ADR-0041 的记录）：`kind` 取 plan-change（与 ADR-0041“随附的计划变更”同一 PR），`tasks` 写 MD-07–MD-10 交给开工记录的 11 个 0.1 任务（0.1 的任务行没有改）。另一选项：instantiation 加 `projects: [kyto]`，不写 `tasks`。
2. `kyto/2026-11-10-reinstantiation` 的 `tasks` 写 kyto 的新编号（12 个）与本记录改了措辞的 5 个其他项目的任务行（`kosmo/0.1/F04/T02`、`krepi/0.1/F00/T04`、`F00/T05`、`F01/T04`、`F01/T05`）；`kyma/2026-11-08-founding` 写它改动的 `krepi/0.1/F01/T04`、`F01/T05`。另一选项：只写本项目的编号，kyma 立项不写 `tasks`。
3. `kosmo/2026-11-12-kyto-adr0041-review`：`kind` 取 review，`prs` 写所评审、载有 kosmo 页改动的 casxi-build#339；`date` 只能写文件名的 2026-11-12（记录写“2026-11-11 至 2026-11-12”）。另一选项：reply，`prs` 不写。
4. 没有改动任务行、但 `tasks` 必填的两份：`kosmo/2026-11-09-display-stack-proposal` 写它所服务的 `krepi/0.1/F01/T04`；`kosmo/2026-11-09-kalyx-reply`（reply，`tasks` 可选）写以它为开工输入的 `kosmo/0.1/F04/T00`。
5. `kosmo/2026-11-11-f04-t02-close` 的 `batch` 为 2（第二个记录 PR；预算按 1 批计）；开工记录不写 `denominators`（清单 A 同时对应 D1、D2，D2 另有清单 B）。
6. `kyto/2026-11-11-form-platform-plan-change`、`kyto/2026-11-11-long-term-plan` 与 `maintenance/2026-11-10-kyma-archive` 补上记录中写明的 kyto PR 与合并提交（#3 `69c5268`、#4 `e372a4f`、#2 `5c3a799`）；这三个 PR 改写的 kyto 文档原不列为制品（当时照先例只列产生的文件）；制品统一之后列出（见“制品的统一”）。
7. System 的 7 份提案取 superseded、`decided_by: [ADR-0017]`（System 计划冻结），`task` 只留 `object-wait` 的 `system/V06/T00`（交付 SYS-WAIT-001 的任务），其余删去（抽取器取的是责任任务）。另一选项：withdrawn，不写 `decided_by`。
8. `kosmo-display-stack` 取 open（krepi 一侧由 `krepi/0.1/F01/T04` 比较），另一选项是 decided 加 ADR-0033；`kyto-prototype-budget` 取 decided 加 ADR-0041，另一选项是 open。

## 检查

| 检查 | 结果 |
| --- | --- |
| `.venv/bin/python -B scripts/check-docs.py`（本 worktree 的 `.venv`：CPython 3.14.8，PyYAML 6.0.3 按 `requirements.txt` 的哈希装入） | PASS（`markdown=731`、`metadata=101`），没有警告；main@`e4f4c4f` 上为 `metadata=58`，同样没有警告 |
| `git diff --check`、暂存后的 `git diff --cached --check` | 无输出 |
| `heavy.sh --short .venv/bin/python -B -m unittest discover -s scripts -p "test_*.py"` | 237 个测试 OK |
| 正文差异核对（`verify_body.py`）：42 份去掉 YAML 头与其后的空行，与 main@`e4f4c4f` 逐字节比较 | 40 份相同；2 份只有判据行与标题互换位置（第 1、3 行），其余相同；文档元数据的维护记录只改“未做”第一条 |
| 反例：临时把 kosmo 批 1 的 `criteria_checked` 改为 D1、D2，并把关闭记录的判据行放回标题之后 | FAIL：`progress/history/kosmo/2026-11-11-f04-t02-batch1.md:12: the criteria line ticks D1, D2, D3 but criteria_checked is ['D1', 'D2']` 与 `progress/history/kosmo/2026-11-11-f04-t02-close.md:9: the front matter is followed by an empty line, the criteria line, an empty line and the title`；恢复后与原文件逐字节相同 |

## 未做

- 合并：须负责人批准；合并之前变基到当时的 main、重跑检查，并按负责人对上列各条的回答改写。
- krepi 与 kalyx 目录的记录（同一项的另两个 PR）；三个 PR 都合并之后，把 `scripts/check_metadata.py` 的要求扩到回填的目录并删去 `PROPOSALS_WITHOUT_METADATA`（ADR-0042 决策 14）；三个 PR 合并之后已在 [要求的扩展](2026-11-12-record-metadata-require.md) 中完成。
- ADR-0042 决策 13 的版本表与登记表两项回填。
