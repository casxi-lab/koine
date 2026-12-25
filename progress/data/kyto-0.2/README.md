# kyto 0.2 的数据文件

本目录放 [kyto 0.2 计划](../../../plans/kyto-0.2.md) 中在 koine 维护的数据文件：0.2 [实例化记录](../../history/kyto/2026-12-23-0.2-instantiation.md) 的附表，以及以后各开工记录冻结的长清单与批次记录的附表，由各自的任务加入并在下表登记。

- **性质**：它是数据文件目录，不是历史记录。文件不受记录体量的限制（TS-19，[ADR-0073](../../../docs/decisions/0073-koine-record-size.md)），随所属记录的 PR 合入，按 TS-03 不计入任务预算。kyto 以 atlas 台账为准（[台账生效表](../../../docs/governance/tracking.md#台账生效表)）：发现与决定的现状看台账，这里的表只留实例化时的去向与依据。
- **引用**：记录链接这里的文件，写条数与整个文件的 SHA-256；开工记录与批次记录以“文件 @ 提交，共 N 项”链接它们。
- **写法**：照 [文档元数据](../../../docs/governance/metadata.md#数据文件) 的数据文件方言。位置写作 `路径:行`，相对仓库根，行号在加入该表的提交上；钉住提交的位置写作 `仓库@提交:路径:行`。

| 文件 | 内容 | 列 | 维护 |
| --- | --- | --- | --- |
| [instantiation-derived.tsv](instantiation-derived.tsv) | 0.2 [实例化记录](../../history/kyto/2026-12-23-0.2-instantiation.md) 的附表：随 0.2 的 39 个新任务行与负责人的决定改动或核对的派生处，按 [跟踪约定](../../../docs/governance/tracking.md#编号与变更) 的八类逐处列出 | `location`、`category`、`before`、`after`、`basis` | 随该记录合入，不再改，共 142 行，其中 14 行只核对、不改；同一页里几处同改的合成一行，`location` 写主要的一处，其余行号写在 `after` 末尾的“同改的行”，连续的行写成区间；删去的行，`location` 写它前面的一行；`category` 是八类之一，或 `变更`（变更本身：规则、门与随决定的改写）；`before` 与 `after` 是摘要，不是正文，新加的行与新页 `before` 为 `-`，不改的行 `after` 以“不改”开头；`basis` 是 `规则推出`、负责人的决定、ADR 或发现编号 |
| [code-tasks.tsv](code-tasks.tsv) | 同一记录的附表：目标全集 0.2 一节原有的 90 个部分各由哪些 0.2 的任务承接；目标全集的“落点”与拆分的代码也写任务编号，各任务承担哪一段只在这里 | `code`、`line`、`part`、`task`、`tasks`（列表）、`note` | 随该记录合入，不再改，共 90 行、82 个代码：88 行有任务，另 2 行没有任务，是移到 0.3 的（K11 的横握矩阵注入板、B07 的冷启动耐久），`note` 写去处、依据与代价；`line` 是横握、翻盖、两线共用或共用核心与实验台，因为同一个代码可以分属两线；`part` 是目标全集 0.2 一节原来所写的部分名，不带外层括号；`task` 是主落点，取做出主体的任务；`tasks` 是只承担一部分的次落点，没有为 `-`；`note` 写各自承担的部分，写作“输入：”的任务只提供设计或格式；39 个任务中 35 个作落点，4 个只作输入 |
| [prior-findings.tsv](prior-findings.tsv) | 同一记录的附表：0.1 留下、实例化时还没有处置的 19 条发现（18 条 OPEN、1 条 DEFERRED）在 0.2 的去向 | `id`、`ledger_seq`、`status_before`、`status_after`、`content`、`tasks`（列表）、`disposition`、`trigger`、`before_merge`、`after_merge`、`basis` | 随该记录合入，不再改，共 19 行：由 0.2 承接 12 行，由该记录关闭 5 行，延后 2 行（其中 1 行原已延后）；`ledger_seq` 是核对现状时该条在台账中的最后一个事件，读自 `ledger` 分支 2026-12-24T02:45Z 的导出；`status_after` 是合并后的事件写完之后的状态；`tasks` 只列承接任务；`trigger` 是延后的解除条件；`before_merge` 与 `after_merge` 是合并前后各写什么，没有为 `-` |
| [e00-t00-readings.tsv](e00-t00-readings.tsv) | `kyto/0.2/E00/T00` D1–D6 的细化与读法，含四个 PR 的切法与发现的处置 | `row`、`criterion`、`reading`、`basis` | 开工记录冻结，此后不增；判据的读法不减 |
| [e00-t00-trial-board.tsv](e00-t00-trial-board.tsv) | 同一任务 D4 试画板的冻结清单：板上的内容、五条条件的读法、判定与走哪一支 | `row`、`kind`、`item`、`basis` | 开工记录冻结，此后不增，条件与判定各行不减；`kind` 是 `content`（板上要有的）、`condition-1` 至 `condition-5`（五条条件）、`verdict`（判定与分类）或 `branch`（走哪一支） |
| [e00-t01-readings.tsv](e00-t01-readings.tsv) | `kyto/0.2/E00/T01` D1–D5 的读法：需求表按哪些行过、比较哪几类、金额写在哪里、登记规则与采购范围、矩阵的写法与条目、修订页的例子 | `row`、`criterion`、`reading`、`basis` | 开工记录冻结，此后只减不增 |
| [e00-t01-instrument-sources.tsv](e00-t01-instrument-sources.tsv) | 提案 [`kyto-bench-instruments.md`](../../../docs/proposals/kyto-bench-instruments.md) 的出处表：示波器、电源、热电偶、力计、量具、光电放大器、万用表的数据手册、产品页与供货页，共 115 行 | `source`、`title`、`url`、`date`、`sha256`、`checked` | `kyto/0.2/E00/T01` 批 1 写，随定型号的 ADR 合入后不再改；`source` 是提案方括号里的键，前缀按类分；`date` 是查询日期（UTC）；`sha256` 是取到的文件的，没有取到文件的为 `-`；`checked` 是 `已核对`（读过原文）、`摘要`（只见检索结果或转述）或 `未知`（页面没有可用内容） |
| [e00-t01-compliance-sources.tsv](e00-t01-compliance-sources.tsv) | 两族合规矩阵 v1 [`kyto-compliance-matrix.md`](../../../docs/proposals/kyto-compliance-matrix.md) 的出处表：法规条文、指南、标准目录页与 CM5 模块文件，共 99 行 | `key`、`title`、`url`、`date`、`sha256`、`read` | `kyto/0.2/E00/T01` 批 3 写，矩阵下次更新之前不改；`key` 是矩阵的条目键，一个键可以有几行；`date` 是查询日期（UTC）；`NOTE-SCOPE`、`NOTE-DATES` 是正文里两段不分行的出处；`sha256` 是取到的文件的：eCFR 各行取自它的版本接口；英国条例取自 `data.xht`，SI 2024/696、2025/1244、2026/1053 取自 `/made`；登记 EUR-Lex 网址的欧盟文件，有几份取自出版局的 CELEX 接口或 EUR-Lex 的 HTML 接口；所以散列可能和直接打开网址得到的网页不同；`read` 是读到哪一段 |
| [e00-t02-readings.tsv](e00-t02-readings.tsv) | `kyto/0.2/E00/T02` D1–D3 的读法：参考环境的清单、配置与检查，测量的稳态与重复，安全页的写法，文档改动的范围 | `row`、`criterion`、`reading`、`basis` | 开工记录冻结，共 24 行，此后只减不增 |
| [e00-t02-safety-baseline.tsv](e00-t02-safety-baseline.tsv) | `kyto/0.2/E00/T02` D3 的分母：安全基线的条目，各写适用哪一族、要求与验证方法 | `row`、`item`、`family`、`requirement`、`verification`、`basis` | 开工记录冻结，共 12 行；状态与证据写在 kyto 的安全页，不写在这里 |
| [h00-t00-fields.tsv](h00-t00-fields.tsv) | `kyto/0.2/H00/T00` D1 的分母：收据格式第 2 版的字段清单，底稿 56 项与另加的 20 项，逐项写打算纳入还是拒绝 | `item`、`origin`、`format`、`key`、`decision`、`note`、`source`、`needed_by`、`without_it` | 开工记录冻结，共 76 行；`origin` 是 `baseline`（底稿）或 `added`（另加）；`needed_by` 与 `without_it` 只有另加的行写；取舍后来有变的写在批次记录，这里不改 |
| [h00-t00-receipts.tsv](h00-t00-receipts.tsv) | `kyto/0.2/H00/T00` D4 的分母：`ktema@ea835f57` 上的 39 份第 1 版收据与各自的判定 | `receipt`、`sha256`、`format_version`、`verdict`、`entries`、`cold_boots` | 开工记录冻结，共 39 行，481 次冷启动；`receipt` 是 ktema 中的路径 |
| [h00-t00-readings.tsv](h00-t00-readings.tsv) | `kyto/0.2/H00/T00` D1–D5 的读法 | `row`、`criterion`、`reading`、`basis` | 开工记录冻结，此后只减不增 |
| [h01-t00-items.tsv](h01-t00-items.tsv) | `kyto/0.2/H01/T00` D1 的分母：固件规则 ADR 要逐项作答的 16 项 | `item`、`title`、`question`、`settled_by`、`rule_now` | 开工记录冻结，共 16 行，次序同任务行；`settled_by` 是开工时的打算：`负责人选`（单独出题）、`规则推出` 或 `设计定`（没有现行规则可推），后两种随 ADR 全文批准；`rule_now` 是会受影响的或可以照着写的现行规则，没有为 `-` |
| [h01-t00-readings.tsv](h01-t00-readings.tsv) | `kyto/0.2/H01/T00` D1–D5 的读法，含模糊测试的次数与注入器的内部常量 | `row`、`criterion`、`reading`、`basis` | 开工记录冻结，此后只减不增；R09 的内部常量在实现时改了的，改后的值与理由写在批次记录，这里不改 |
| [h01-t00-evidence.tsv](h01-t00-evidence.tsv) | `kyto/0.2/H01/T00` 关闭时，冻结的判据与分母逐条由哪份证据答 | `criterion`、`item`、`evidence`、`record` | 随关闭记录合入，不再改，共 32 行：D1 16、D2 3、D3 2、D4 5、D5 6；`record` 是勾选那一条的记录，D2 的第 2 行写关闭记录，因为摘要以现在的映像为准 |
| [h01-t00-handover.tsv](h01-t00-handover.tsv) | 同一任务关闭时留给后来任务的事 | `tasks`（列表）、`point`、`basis` | 随关闭记录合入，不再改，共 13 行；`basis` 是出处；发现的现状看台账 |

## 开工要用的底稿

写 0.2 的判据时查过的材料没有入库，放在项目组工件目录 `kyto/0.2-instantiation/`，下面的路径都相对它。39 个任务各用哪几份、哪几节，逐行列在 `research/task-sources.md`。底稿与阶段计划不合时以阶段计划为准。开工最先用到、或判据点了名的几份是：

- **`kyto/0.2/H00/T00`**：收据第 2 版的字段清单，`research/fill-07.md` 第 2、3 节。
- **`kyto/0.2/E00/T00`**：试画板的判据，`research/fill-02.md` 第 6 节；KiCad 升版，`research/fill-22.md`。
- **`kyto/0.2/E00/T01`**：首批仪器的测量需求，`research/r04-measurements.tsv`；候选，`research/r17-ext-mech-bench.md`。
- **`kyto/0.2/E01/T00`**：krepi 定稿的测法，`replies/krepi-2026-12-23/write-command-worst-case-final.md`；台面上的接法，`research/write-test/check-bench.md`。
- **两封信**：给屏卖家的与给电池厂家的，`letters/owner-todo-2026-12-24.md` 第一、二节。
