---
kind: governance
projects: [build, krepi, kalyx, kosmo, kyto, koine]
---

# 文档元数据

本页是协调仓库（koine，原 casxi-build）文档中结构化元数据的唯一规则：ADR、提案、历史记录、模板与研究、架构、治理、产品文档开头的 YAML 头（front matter），以及计划与状态页中结构化的表。决策理由见 [ADR-0042](../decisions/0042-document-metadata.md)；研究、架构、治理与产品文档的字段见 [ADR-0057](../decisions/0057-koine-document-fields.md)。YAML 头由 `scripts/check_metadata.py` 检查，它在 `scripts/check-docs.py` 的检查链中运行；本仓库 `atlas/` 中的抽取器（atlas）读取这些数据生成项目追踪网站，生成的索引只在网站的数据包中，不写入仓库的文档（[ADR-0054](../decisions/0054-koine-project.md) 决策 3）。增改种类、键或枚举值时，在同一个 PR 中改本页、模板、检查脚本与测试，并写一份维护记录。文件的类别、生命周期、冻结清单与归档目录不在本页，见 [文档类别与生命周期](documents.md)（[ADR-0055](../decisions/0055-koine-document-categories-lifecycle.md)）。

## 块的写法

- **位置。** 第 1 行是 `---`，到下一个恰为 `---` 的行结束；之前不能有任何内容，没有 BOM，也没有空行。之后空一行写标题；批次、关闭、停止与决策记录先写判据行，见 [批次记录](#批次记录)。
- **解析。** 内容用锁定版本的 PyYAML 安全加载，结果必须是映射；重复的键、字段表之外的键都是错误。`kind` 必填，决定适用的字段表。
- **键与值。** 键是 ASCII 的 `snake_case`。不加引号的值只能是 ASCII 记号：编号、引用、路径、日期、整数与 `true`；其余字符串（中文、含空格的文字）用双引号。列表用流式（`[a, b]`）或块式（每项一行 `  - a`）；流式映射（`{k: v}`）只用在字段表写明的键上。没有内容的键删去，不写空值。
- **不用的写法。** 锚点、别名、标签、指令、多文档、注释、块标量（`|`、`>`）、单引号与嵌套的块映射；`$`、反引号与 Markdown 链接。说明文字放在正文：GitHub 把 YAML 头显示为页首的表，其中的链接不能点。
- **不重复的事实。** 不写 ADR 的编号与标题（以文件名与标题为准）、记录与目标研究所属的项目（以目录为准）、任务的当前状态（以状态页为准），也不写加入该文件的 koine PR、合并提交、合并时间与以后的修改（读取器从 git 得到）。与正文重复的少数值由检查脚本核对：ADR 的 `date` 与“日期”一条、记录的 `date` 与文件名、判据行与判据字段，以及研究的 `date` 与页首的日期行、`baseline` 与页首的快照提交、`codes` 与正文的代码小节和代码表（[研究、架构、治理与产品](#研究架构治理与产品)）。

check-docs 在标题计数、数学式、链接、表宽与编号引用的检查之前把 YAML 头的各行换成空行，正文的行号不变；行尾空格的检查仍覆盖 YAML 头。

## 引用的写法

| 类型 | 写法 | 例 | 检查 |
| --- | --- | --- | --- |
| 任务、里程碑 | 完整编号 | `krepi/0.1/F03/T09`、`kyto/0.1/H00` | 须在阶段计划中有定义；取消的编号只在历史记录与 ADR 中可用；归档的 System 编号须在 System 计划归档中有定义，CAS 编号只在历史记录与 ADR 中可用，作废的 kyma 编号只在 check-docs 已允许的位置可用 |
| 判据 | 任务编号、`#`、判据键 | `krepi/0.1/F01/T00#D3` | 前半须是有定义的任务 |
| ADR | `ADR-` 加四位编号 | `ADR-0036` | 须存在 |
| 发现 | `KD`、`CD`、`UD`、`MD` 或 `DD`，`-`，2–3 位数字 | `KD-65` | 格式 |
| 负责人决定项 | `OD-`，可选的 `K`、`C`、`U`、`M` 或 `D`，2–3 位数字 | `OD-K09`、`OD-D108` | 格式 |
| 稳定提案 ID | `SYS-` 或 `CAS-` 开头、3 位数字结尾 | `SYS-WAIT-001` | 格式 |
| PR | 仓库键、`#`、编号 | `krepi#34`、`casxi-build#319` | 格式 |
| 提交 | 仓库键、`@`、7–40 位小写十六进制 | `krepi@dc973a0` | 格式 |
| 标签 | 仓库键、`@`、标签名 | `kalyx@v0.1.0` | 格式 |
| 制品 | 其他仓库：仓库键、可选的 `@` 提交、`:`、路径；本仓库（koine，原 casxi-build）：仓库内路径 | `krepi@dc973a0:docs/security.md`、`plans/kyto.md` | 本仓库的路径须存在 |
| 文档 | 本仓库（koine，原 casxi-build）内路径 | `progress/history/krepi/2026-11-10-f03-t09-start.md` | 须存在 |
| 行号引文 | 钉提交的制品加 `:行` 或行段 `:起–止`（`-` 也认）：`仓库@提交:路径:行`；同一文件的下一处可只写 `:行`（续引） | `koine@8977aa64:plans/koine-0.2.md:120`、`krepi@dc973a0:docs/security.md:10–12` | 指向本仓库文件而不钉提交的是错误，[已知清单](../../citations-known.tsv) 所列的除外；见下文“行号引文” |
| 上下文条目 | 开工记录 `context` 的一项：本仓库写仓库内路径（含 `atlas/`），其他仓库写仓库键、`@` 提交、`:`、路径；都可在之后写 `#` 与 Markdown 标题的锚点，或写 `:行`、`:起–止`（二者不同时写）；本仓库的条目写行号时写作 `koine@提交:路径:行` | `docs/decisions/0042-document-metadata.md`、`krepi@e099b40:docs/formal-verification.md#test-vectors` | 本仓库的路径须存在；`仓库@提交` 须是 `baseline` 中的一项；见 [开工记录](#开工记录) |
| 日期 | `YYYY-MM-DD`，America/Los_Angeles | `2026-11-10` | 不加引号 |

仓库键：`casxi-build`、`krepi`、`kalyx`、`kosmo`、`kyto`、`kamp`、`krino`、`kyklo`、`kyma`、`ktema`、`casxi-cas`、`casxi-system`、`casxi-atlas`、`koine`。仓库键按被引用对象的时间取：协调仓库转移改名为 `casxi-lab/koine` 之前的 PR 与提交写 `casxi-build`（并入之前的工具写 `casxi-atlas`），之后的写 `koine`；已有记录与 ADR 中的引用不改写（[ADR-0054](../decisions/0054-koine-project.md) 决策 1；[维护记录](../../progress/history/maintenance/2026-11-17-koine-keys.md)）。项目键（`projects` 的值）：`build`（只改协调仓库规则时）、`krepi`、`kalyx`、`kosmo`、`kyto`、`kamp`、`krino`、`kyklo`、`kyma`、`ktema`、`koine`、`system`、`cas`。

**行号引文**（[ADR-0070](../decisions/0070-koine-line-citations.md) 决策 1–12；写法由负责人 2026-11-28 定，OD-D93）：

- **新写的钉提交。** 指向本仓库或其他仓库文件的行号引文写作 `仓库@提交:路径:行`，提交是写作者核对所引各行时所读的提交（通常是当时的 main，或开工记录 `baseline` 中的提交），键照上一段按被引用对象的时间取；不钉提交的 `路径:行`、`仓库:路径:行` 与简称加路径（如 `K:`）不再新写。只指到节的写链接或 `路径#锚点`，不写行号。
- **根目录同名文件。** `README.md`、`AGENTS.md`、`CONTRIBUTING.md` 各仓库都有：行号引文写仓库键与提交，如 `krepi@0b78025:CONTRIBUTING.md:22–28`；不写键的按本仓库的文件判定。
- **页首。** 页首或表头写明“行号按某提交”的一句不代替逐处钉提交；已有的、页首这样写的引文按该提交读。
- **已有的引文。** 历史记录与 ADR 中已有的不钉提交的引文不改写，读法：页首写明行号所按提交的按该提交，开工记录按其 `baseline` 中本仓库的提交，其余按加入该行的提交（`git log` 可得）。现行页中已有的留在已知清单中，由 `koine/0.2/G01/T00` 与 `koine/0.2/C00/T00` 改写：0.1 的 DD-30 所列的，与其余各处（0.2 的 DD-139；负责人 2026-11-28 定，OD-D105，[计划变更](../../progress/history/koine/2026-11-30-dd138-dd139-dd144-dd145-dd154-dd161-plan-change.md)）；旧编号对照中写相对路径的 1 处不改，留在清单中（[ADR-0071](../decisions/0071-koine-krepi-ledger-retirement.md) 决策 3，OD-D118）。
- **检查。** check-docs 读 `atlas/` 之外的 Markdown（YAML 头与围栏代码块跳过，行内代码与表格照读），把紧跟 `:` 与行号（可带 `-` 或 `–` 的行段）的路径样记号认作引文；路径（去掉开头的 `./`）从仓库根、或像链接一样从所在文件的目录解析得到本仓库的文件（含 `atlas/` 下的文件，迁入归档目录的按原路径认），之前既没有紧挨着 `[仓库@]提交:`、也没有紧挨着 `koine`、`casxi-build` 以外的 `词:`（其他仓库的键或简称）的，是不钉提交的本仓库引文，它在已知清单之外是错误；清单与引文按（所在文件、引文原文）计次配对，不看行号，清单中的条目在页上找不到也是错误（过期）。其他仓库的文件不核对（CI 上没有它们的 checkout），由审阅核对。逻辑在 `scripts/check_citations.py`，测试在 `scripts/test_check_citations.py`。
- **已知清单。** [`citations-known.tsv`](../../citations-known.tsv)（仓库根，类别 `repo-config`）：UTF-8 的 TSV，第 1 行是表头，列为 `file`（所在文件）、`cited`（引文原文）、`target`（解析得到的文件）、`group`（`current` 为现行页，`record` 为 ADR、历史记录与冻结或归档的材料）、`dd`（0.1 的 DD-30 或 0.2 的 DD-131 所列的写该编号，否则 `-`）与 `origin`（`g00-t02-d2`：`koine/0.2/G00/T02` 开工时冻结的 [附表](../../progress/data/koine-0.2/g00-t02-d2-known.tsv) 中的行；`od-d87`：随该任务批 2 的计划变更并入的行），不写行号。改写或删去清单中的引文的 PR 同时删去条目；所在文件迁移的 PR 照 [迁移的例外](documents.md#迁移的例外) 同改条目的 `file` 与 `target`；加条目只经负责人批准的计划变更（如 OD-D87）；新写的引文不加进清单。

## ADR

`docs/decisions/` 中编号开头的文件，不含 0008 的历史入口 `0008-native-runtime-providers.md`。新 ADR 用 [ADR 模板](../../templates/adr.md)。

| 键 | 必填 | 值 |
| --- | --- | --- |
| `kind` | 是 | `adr` |
| `date` | 是 | 采纳日期，等于“日期”一条的第一个日期 |
| `status` | 是 | `proposed`、`accepted`、`superseded` 或 `partially-superseded`；合并时为 `accepted`，取代或部分取代它的 PR 改为后两者之一，并在它的“后续变更”一条加注记 |
| `projects` | 是 | 决策约束的项目键列表 |
| `relations` | 否 | 出向关系的列表，每项是流式映射：`type`（下表）、`adr`（被关系的 ADR）与可选的 `part`（被关系的部分，照正文写，带双引号） |
| `delivers` | 否 | 本 ADR 交付的判据（判据引用） |
| `concludes` | 否 | 本 ADR 结案或作出结论的负责人决定项 |
| `basis` | 否 | “依据”中本仓库的记录与提案（文档路径） |

| `type` | 正文中的说法 | 被关系的 ADR 要加注记 |
| --- | --- | --- |
| `revises` | 修订 | 是 |
| `reinterprets` | 改变……的读法，正文不改 | 是 |
| `supersedes` | 取代 | 是 |
| `partially-supersedes` | 部分取代、替代范围 | 是 |
| `supplements` | 补充 | 否 |
| `refines` | 细化、后续细化 | 否 |
| `extends` | 扩展 | 否 |
| `generalizes` | 推广 | 否 |
| `implements` | 落实、执行、写定 | 否 |
| `within` | 在……之内选择 | 否 |
| `applies` | 按……执行、记录或重新确定……的适用 | 否 |
| `consistent-with` | 一致、同向、遵循、延续、并行、共同实施 | 否 |
| `overlaps` | 交叠 | 否 |
| `related` | 关联 | 否 |

“不修订”“不变”“正文不改”一类否定的说法不是关系。要加注记的四种关系，被关系的 ADR 的“后续变更”一条（或“后续变更”一节）须写出关系方的编号，缺少注记是错误（ADR 回填之前只给警告）。

```yaml
---
kind: adr
date: 2026-11-11
status: accepted
projects: [krepi]
relations:
  - {type: revises, adr: ADR-0020, part: "决策 3 的 P2"}
  - {type: within, adr: ADR-0021, part: "OM-2、OM-3、OM-7"}
basis: [progress/history/krepi/2026-11-11-f04-t08-start.md]
---
```

## 提案

`docs/proposals/` 中 `cas-*.md` 以外的文件。功能提案用 [功能提案模板](../../templates/feature-proposal.md)，其他提案照该模板写 YAML 头。

| 键 | 必填 | 值 |
| --- | --- | --- |
| `kind` | 是 | `proposal` |
| `status` | 是 | `open`、`decided`、`superseded` 或 `withdrawn` |
| `id` | 否 | 稳定提案 ID，只在已有时写 |
| `task` | 否 | 提交本提案的任务 |
| `batch` | 否 | 提交本提案的批次，要有 `task` |
| `criteria` | 否 | 本提案服务的判据键列表，要有 `task` |
| `decided_by` | 否 | 决定它的 ADR；`status` 为 `decided` 时必填，只用于 `decided` 与 `superseded` |

## 历史记录

`progress/history/` 下 krepi、kalyx、kosmo、kyto、koine、kyma 与 maintenance 目录中以日期开头的记录。`kind` 是记录的种类：

| `kind` | 记录 | 必填的键（`kind`、`date` 之外） | 另可用的键 | 模板 |
| --- | --- | --- | --- | --- |
| `start` | 开工记录（TS-06） | `task`、`baseline` | `denominators`、`context` | [开工记录](../../templates/task-start.md) |
| `batch` | 批次记录 | `task`、`batch`，`criteria_checked` 与 `criteria_unchecked` 恰有一个 | `criteria_progress` | [批次记录](../../templates/batch-record.md) |
| `close` | 关闭任务的那一批的记录 | 同 `batch`，加 `closes` | `criteria_progress` | 同上 |
| `stop` | 停止记录（TS-07） | 同 `batch` | `criteria_progress` | 同上 |
| `decision` | 任务内的负责人决定 | 同 `batch` | `criteria_progress` | 同上 |
| `plan-change` | 计划变更、拆分与重新实例化 | 改动任务行时 `tasks`（见表下） | `criteria_reopened`（见表下） | [计划变更记录](../../templates/plan-change-record.md) |
| `owner-pause` | 负责人暂停（TS-18） | `tasks` | — | 同上 |
| `founding` | 立项 | `projects` | — | — |
| `instantiation` | 阶段实例化 | `projects` | — | — |
| `checkpoint` | 版本检查点 | `tag`、`commit` | — | — |
| `sample` | 样件的下单、到货与开箱 | `sample`、`event` | — | — |
| `maintenance` | 维护记录，只在 maintenance 目录 | — | — | — |
| `review` | 审查，含规格审查 | — | — | [规格审查](../../templates/krepi-spec-review.md) |
| `reply` | 对其他会话的答复 | — | — | — |
| `directive` | 负责人的临时指令 | — | — | — |
| `step` | 步骤记录 | `task` | — | [步骤记录](../../templates/step-record.md) |
| `integration` | 联合验收记录 | `tasks` | — | [联合验收](../../templates/integration-record.md) |

计划变更记录改动任务或里程碑的任务行（改写、新增、拆分、取消或改号）时写 `tasks`，列出全部改动的编号；只改计划的其他部分（如交付计划的规则与标签）、不改任务行时不写。检查脚本不能判断记录是否改了任务行，只核对写出的编号；负责人暂停总要写 `tasks`（负责人 2026-11-12 的决定，见 [维护记录](../../progress/history/maintenance/2026-11-12-record-metadata-relax.md)）。

计划变更改写已勾选判据的文字、使它们按新文字重开时写 `criteria_reopened`：列表，每项是流式映射 `{task: <tasks 中的一个任务>, after_batch: <变更之前该任务最后一批的批号>, criteria: [Dn, …]}`。批号决定先后，同一天的记录也能排序。检查脚本核对：该任务有 `after_batch` 那一批的记录；所列判据曾由该任务批号不大于 `after_batch` 的记录勾选；该任务有关闭记录时，所列判据都已由批号更大的记录重新勾选。检查脚本不能判断计划变更是否改写了已勾选判据，也不核对 `after_batch` 是否为变更之前的最后一批，不读状态页，只核对写出的项；漏写的项与状态页的勾选在审阅中核对。重开的判据在状态页改为未勾选，直到后面的记录重新勾选（各交付计划的护栏 10；负责人 2026-11-15 的决定，见 [维护记录](../../progress/history/maintenance/2026-11-15-reopened-criteria.md)）。

各种类共用的键：

| 键 | 值 |
| --- | --- |
| `kind` | 必填 |
| `date` | 必填；记录日期，等于文件名的日期 |
| `date_end` | 跨天的记录的最后一天，晚于 `date` |
| `task` | 主任务或里程碑 |
| `tasks` | 记录改动的其他任务或里程碑 |
| `prs` | 实现仓库的 PR，以及加入本记录的 PR 以外的 koine PR |
| `merges` | 实现仓库的合并提交 |
| `artifacts` | 本批产生或改动的文件：组件文件、提案、数据文件，限正文点名、且本批的合并提交（或本记录所在的 PR）确实改动了的；关闭记录另列按判据冻结了 SHA-256 的文件；开工记录只列分母清单冻结的文件（[口径的统一](../../progress/history/maintenance/2026-11-13-artifacts-definition.md)） |
| `adrs` | 本次工作引入或采纳的 ADR，只引用的不列 |
| `findings` | 本记录登记的发现 |
| `resolves` | 本记录解决的发现与负责人决定项 |

各种类另有的键：

| 键 | 种类 | 值 |
| --- | --- | --- |
| `baseline` | `start` | 开工记录固定的提交（提交引用）列表 |
| `denominators` | `start` | 流式映射：计数型判据的键到冻结的条目数（正整数） |
| `context` | `start` | 开工前要读、切片必读层不给出的文件或节（上下文条目）的列表，至多 20 项；没有可列的不写，写法见 [开工记录](#开工记录) |
| `batch` | `batch`、`close`、`stop`、`decision` | 批次号，从 1 起的整数 |
| `criteria_checked` | 同上 | 本批勾选的判据键列表，与判据行一致 |
| `criteria_unchecked` | 同上 | “本批未勾选（第 n 次）”中的 n |
| `criteria_progress` | 同上 | 流式映射：计数型判据的键到“已处置数/分母”，带双引号 |
| `closes` | `close` | `true` |
| `criteria_reopened` | `plan-change` | 列表，每项是流式映射 `{task, after_batch, criteria}`，写法与核对见 [历史记录](#历史记录) 表下 |
| `projects` | `founding`、`instantiation` | 项目键列表 |
| `tag` | `checkpoint` | 标签引用 |
| `commit` | `checkpoint` | 提交引用 |
| `sample` | `sample` | 样件的型号，带双引号 |
| `event` | `sample` | `ordered`、`arrived` 或 `unboxed` |

**体量**（TS-19，[ADR-0073](../decisions/0073-koine-record-size.md) 决策 1–4）。文件名日期不早于 `SIZE_FROM` 的记录按整个文件的字节数（UTF-8，含 YAML 头）核对：超过 8 KiB（8,192）给警告，超过 16 KiB（16,384）是错误；更早的记录不核对、不改写。日期都按 America/Los_Angeles（上文日期一行）。警告只出现在 check-docs 的输出与 CI 日志中，不挡合并。写法：

- 每条判据写一行结论与证据链接（PR、合并提交、收据路径）；逐提交的表、CI 运行编号、标签与时刻留在 PR 与 CI，记录链接 PR。
- 长表与冻结的清单，包括分母清单、逐项的盘点与处置明细、逐条的读法与停止条件，写成 `progress/data/<阶段>/` 下的 TSV、登进该目录的 README，记录写路径、条目数与 SHA-256；数据文件不是记录，不计入。
- 例外：判据、规则页、交付计划、阶段计划或开工记录冻结的读法要求写进记录的项（如运行编号与用时），照写，作该条的一行证据；要求写进记录的长表写成上一条的数据文件、由记录链接，即算照写。

### 开工记录

```yaml
---
kind: start
date: 2026-11-11
task: kalyx/0.2/F03/T00
baseline: [kalyx@0cd7971, casxi-build@7ed97f3, casxi-cas@f2d2fba]
denominators: {D3: 16}
---
```

`context` 列出开工前要读、而任务切片的必读层（`koine/0.1/A01/T01` D1）不给出的文件或节，如 ADR、提案、研究、架构与治理页，以及实现仓库的契约、需求、架构与约定；任务行、状态行与依赖任务的记录由切片给出，不列。没有可列的不写这个键（[ADR-0056](../decisions/0056-koine-context-and-assignees.md) 决策 1–6）：

- **本仓库的文件。** 仓库内路径，含 `atlas/` 下的文件，不以 `/` 开头、不含 `..`；文件须存在，迁入归档目录的按原路径认（[归档目录](documents.md#归档目录)）。不写成 `koine@提交:路径`：开工时本仓库的提交已在 `baseline` 中；只有写行号时写 `koine@提交:路径:行`（下一条）。项目组工件目录中的本机文件不在任何仓库中，不列，照旧在正文写行内路径（[链接的目标](documents.md#链接的目标)）。
- **其他仓库的文件。** `仓库@提交:路径`，`仓库@提交` 须恰是 `baseline` 中的一项：提交只写在 `baseline` 与正文的“基线”一条。检查不核对文件是否存在。
- **锚点与行号。** 路径之后可以写 `#` 与锚点：GitHub 由 Markdown 标题生成的锚点，与正文链接的 `#` 部分相同，只用于 `.md` 文件，检查不核对它存在。含中文的条目整项加双引号。也可以不写锚点而写行号 `:行` 或行段 `:起–止`（含 `–` 的条目整项加双引号），锚点与行号不同时写：其他仓库的条目写在 `仓库@提交:路径` 之后；本仓库的条目写作 `koine@提交:路径:行`，`koine@提交`（转移改名之前的提交写 `casxi-build@提交`）须恰是 `baseline` 中的一项，文件须存在。抽取器与切片读得出行段（0.2 的 DD-145）：写了行段的条目在切片中展开为所钉提交上的那几行，该提交上文件的行数不足时列为指针（[ADR-0070](../decisions/0070-koine-line-citations.md) 决策 4，修订 ADR-0056 决策 2、3）。
- **多少。** 至多 20 项，不重复；大的 Markdown 文件写要读的节，不写整份。要读的字节由切片报告。
- **“简称”一行。** 正文照旧可写，只作正文引文的缩写；它所指、开工前要读的文件列进 `context`。
- **生效。** 文件名日期不早于 `CONTEXT_FROM` 的开工记录按本节写（见 [哪里必需](#哪里必需)）。

```yaml
---
kind: start
date: 2026-11-20
task: krepi/0.1/V02/T00
baseline: [krepi@e099b40, koine@f97ea3e3]
context:
  - docs/decisions/0018-krepi-0.1-plan-change.md
  - "plans/krepi.md#形式化验证的组织"
  - krepi@e099b40:docs/domains/memory/page-tables/contract.md
  - krepi@e099b40:docs/formal-verification.md#specifications
---
```

**开工记录合并之后的计划变更。** 扩大分母、增减或改写判据的计划变更（TS-06）不改已合并的开工记录的 YAML 头，`denominators` 照开工时冻结的值；原有正文也不改写，正文末尾可以追加一节、链接迁移对照，这不算改写。变更后的分母与冻结判定的读法只写在 TS-06 所说的迁移对照，判定以它为准：五个项目都为该次计划变更记录（[读法表](task-scoping.md#读法表) 的 TS-06 一行）；krepi 在 [旧编号对照](../../plans/krepi-id-migration.md) 退役（[ADR-0071](../decisions/0071-koine-krepi-ledger-retirement.md)）之前的变更为对照表中该次的一节，照旧。预留行的分母按同一行 krepi、koine 两格在开工记录中追加冻结，不是计划变更，不在此列；与开工记录同一个 PR 的计划变更照同一行各格写。依据与 krepi 先例的读法见 [ADR-0060](../decisions/0060-koine-process-rules.md) 决策 3、4。

### 批次记录

判据行（TS-09）：批次、关闭、停止与决策记录在 YAML 头之后空一行，第一行写“本批勾选：Dk”（多条用“、”分隔，连续的可写作“D1–D3”）或“本批未勾选（第 n 次）”，之后空一行再写标题。`criteria_checked` 列出同样的判据键，或 `criteria_unchecked` 写同一个 n；检查脚本核对两者一致。ADR-0042 之前写成的记录由回填把判据行移到 YAML 头之后，文字不变；文件名日期早于 `REQUIRED_FROM` 的记录中两种旧写法照旧有效：判据行写作旧式的“本批未勾选判据”，YAML 头写 `criteria_unchecked`（该任务连续未勾选的批数）；停止记录没有判据行、只在页首条目写“已勾选判据：无”，YAML 头同样写 `criteria_unchecked`，YAML 头之后空一行就是标题，检查脚本以这一条目代替判据行（负责人 2026-11-12 的决定，见 [维护记录](../../progress/history/maintenance/2026-11-12-record-metadata-relax.md)）。之后写的记录照常写判据行。

```markdown
---
kind: batch
date: 2026-11-11
task: krepi/0.1/F04/T08
batch: 1
criteria_checked: [D3]
criteria_progress: {D4: "1/2"}
prs: [krepi#43]
merges: [krepi@7b131a5]
---

本批勾选：D3

# 批次记录：krepi/0.1/F04/T08 批 1
```

## 研究、架构、治理与产品

`docs/research/`、`docs/architecture/`、`docs/governance/` 与 `docs/product/` 下的 Markdown，即 [类别表](documents.md#类别表) 中类别为 `research`、`architecture`、`governance` 与 `product` 的文件（[ADR-0057](../decisions/0057-koine-document-fields.md)）。`kind` 就是所在的类别键，检查核对两者相同。[冻结清单](documents.md#冻结清单) 中的文件不加 YAML 头，迁入归档目录之后按原路径判定，同样不加。研究按位置分三种：

| 研究 | 文件 | 项目与代码 |
| --- | --- | --- |
| 目标研究的域文档 | 下表四个目录中的文件 | 项目由目录给出，不写 `projects`；写 `codes` |
| 目标研究的共用约定页 | `docs/research/` 顶层以目录名加 `-foundations.md` 为名的文件，如 `krepi-target-foundations.md` | 项目由文件名给出，不写 `projects` 与 `codes` |
| 专题研究 | `docs/research/` 顶层的其他文件 | 写 `projects`，不写 `codes` |

| 目录 | 项目 | 代码表 |
| --- | --- | --- |
| `docs/research/krepi-target/` | `krepi` | [krepi 代码目录](../../plans/krepi-target-codes.md#代码目录) 一节 |
| `docs/research/kosmo-target/` | `kosmo` | [kosmo 目标全集](../../plans/kosmo-target-scope.md#代码目录) 的“代码目录”一节 |
| `docs/research/kyto-target/` | `kyto` | [kyto 目标全集](../../plans/kyto-target-scope.md#代码目录) 的“代码目录”一节 |
| `docs/research/cas-target/` | `kalyx` | 无逐个代码的表：[kalyx 目标全集](../../plans/kalyx-target-scope.md) 的导言整体引用这些研究与归档的 CAS 目标功能全集，`codes` 只与正文核对 |

`docs/research/` 下的其他子目录不是目标研究的目录，其中的文件是错误；新加一组时先在上表加一行，检查脚本与抽取器都从上表读出各组，不另有常量。

### 能机械填写的字段

| 键 | 适用 | 必填 | 值 |
| --- | --- | --- | --- |
| `kind` | 四类 | 是 | `research`、`architecture`、`governance` 或 `product`，等于所在位置的类别 |
| `date` | 研究 | 是 | 成文日期，即页首日期行的日期 |
| `baseline` | 研究 | 页首写了快照提交时必填，否则不写 | 页首的快照提交，提交引用的列表，不重复 |
| `codes` | 目标研究的域文档 | 是 | 正文的代码小节的代码，按小节在正文中的次序 |

### 要人填写的字段

| 键 | 适用 | 必填 | 值 |
| --- | --- | --- | --- |
| `lifecycle` | 四类 | 否：只在与类别表的默认生命周期不同时写 | `active`、`reference` 或 `legacy`，不等于所在类别的默认值（研究为 `reference`，其余三类为 `active`）；冻结与归档由冻结清单与归档目录表达，不写（[生命周期](documents.md#生命周期)） |
| `successor` | 四类 | `lifecycle` 为 `legacy` 时必填，否则不写 | 承接者的列表，每项是本仓库的文档（路径，须存在，迁入归档目录的按原路径认）、其他仓库的文件（`仓库:路径` 或 `仓库@提交:路径`）、任务（完整编号，须有定义）或发现编号；承接方在实现仓库、还没有文件时先写对方发现登记中的编号 |
| `projects` | 架构、治理、产品与专题研究 | 是 | 这一页约束或服务的项目键列表，同 ADR 的 `projects`；目标研究不写 |

### 页首的行与对应的字段

页首指标题与第一个二级标题之间的文字（代码围栏之外）。页首已有的行都保留，YAML 头只照写其中可核对的值：

- **日期行。** 页首第一个非空行以“……日期：YYYY-MM-DD”开头（整理日期、研究日期等）的，`date` 等于这个日期；日期行写 UTC 的，照写出的日期，是 [引用的写法](#引用的写法) 中日期按 America/Los_Angeles 的例外。没有日期行的研究照样写 `date`；以后新写的研究可以不写日期行，写了就与 `date` 相同。
- **提交。** 页首中 `@` 之后、可带反引号的 7–40 位十六进制是提交。其后紧跟 `:` 的是引文（`仓库@提交:路径`，可带行号），留在正文，不进 `baseline`；其余是快照提交（研究所据的实现或计划的状态，如“实现现状依据 `casxi-cas` 的 `main@d87d2bc5`”）。`baseline` 的提交号集合等于页首快照提交的集合；写作 `main@` 的提交，仓库由正文的上下文定，检查只核对提交号。
- **“候选研究”声明。** 保留，不设字段：它是写给读者的读法，机器可读的部分是生命周期，研究的默认值 `reference` 不写。
- **架构、治理与产品的页首行。** 提交、依据句、适用范围句、冻结横幅与产品页的页首条目都保留，不设字段。

### 代码

- **代码小节。** 正文（代码围栏之外）中以代码开头的二级或三级标题：代码是 1–2 个大写字母加 1–2 位数字（如 `KO01`、`C01`、`A1`、`X8`），其后是空格或行尾。一份域文档中的代码都以文件名第一个 `-` 之前的部分（大写）开头，如 `ko-objects-capabilities.md` 中是 `KO`，`x-cross-cutting.md` 中是 `X`。
- **与正文。** `codes` 与代码小节的代码相同、次序相同、不重复；另一组的代码（如 krepi 的研究中出现 kosmo 的 `C01`）是错误。
- **与代码表。** 有代码表的三组，`codes` 中的每个代码在本组的代码表中恰有一行，该行首格的链接指向本文件中这个代码的小节（锚点同 check-docs 由标题生成的锚点）；代码表中链接到本文件的行，其代码都在 `codes` 中。CAS 的目标研究没有逐个代码的表，只与正文核对。
- **同改。** 加、删、改名或拆分代码时，代码表、研究的代码小节与 `codes` 在同一提交中改：这是负责人 2026-11-18 选“进 YAML，与代码表并存”（OD-D06）时接受的代价（ADR-0057 决策 6）。

```yaml
---
kind: research
date: 2026-11-16
baseline: [casxi-build@3b869cb, krepi@ab35317, casxi-build@d09ad4e]
codes: [AP01, AP02, AP03]
---
```

```yaml
---
kind: architecture
projects: [krepi]
lifecycle: legacy
successor: [krepi:docs/conventions/smp.md]
---
```

第一例是一份 krepi 目标研究的写法（代码只列出前三个），项目、域与所展开的代码表由目录给出，生命周期是默认的 `reference`，都不写；第二例是示意，架构页的 `legacy` 与承接者由 `koine/0.1/G00/T03` 的处置表定。

## 计划与状态页的表

这些表不用 YAML 头。下列结构自 [ADR-0042](../decisions/0042-document-metadata.md) 决策 13 中对应的回填 PR 起生效，在此之前照现有格式。

- **版本表的“配对与外部前提”列。** [krepi 交付计划](../../plans/krepi.md) 的阶段表、[kalyx 交付计划](../../plans/kalyx.md) 与 [kyto 交付计划](../../plans/kyto.md) 的版本表加这一列，与 [kosmo 交付计划](../../plans/kosmo.md#版本) 的同名列相同。子句以“；”分隔，每个子句只写一个其他项目的版本（如“kosmo 0.4”）、标签（如 kalyx 的 `v0.3.0`）或目标全集条目（如 kyto「HIL 的 CM5 板型」），以“与 … 配对”“锁定 …”“前提：…”“门在 … 之后”“… 期间”“… 后段”或“… 门前后”之一引出，后三种写时间位置（[两种时间位置的加入](../../progress/history/maintenance/2026-11-13-version-column-timing.md)）；没有时写“—”。三张表的这一列由 [维护记录](../../progress/history/maintenance/2026-11-13-version-table-relations.md) 回填，各子句的出处、采用的读法与 kosmo 一列的核对见该记录。
- **发现登记。** 列为 `| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |`（末列由 [ADR-0056](../decisions/0056-koine-context-and-assignees.md) 加入）。状态取 OPEN、ABSORBED（纳入某任务的开工记录）、RESOLVED、TRANSFERRED（改归另一项目）或 DEFERRED；来源写登记它的任务（及批次）或 PR；建议归属照旧写文字：建议、理由、拒绝与交负责人决定。处置过的行移到同列的“已处置”子表，不删；两张表中状态与所在的表一致，上表只有 OPEN，“已处置”只有其余四种，解除条件满足、负责人指定了承接任务的 DEFERRED 行移回上表（见“承接任务列”一条的“改归”，[ADR-0070](../decisions/0070-koine-line-citations.md) 决策 14、15）；改写之前已删去的行，负责人 2026-11-13 决定补回“已处置”子表（[补回记录](../../progress/history/maintenance/2026-11-13-disposed-findings-restore.md)）。“日期”一格是有效的 `YYYY-MM-DD`；日期不早于 `SEVERITY_FROM` 的行，“发现”一格以“（高）”或“（中）”开头；低级发现不登记（TS-08，[ADR-0073](../decisions/0073-koine-record-size.md) 决策 6、7）。
- **承接任务列。** 写负责处置该条目的任务（ADR-0056 决策 7–12）：
  - 值是“—”，或一个以上完整的任务编号，各加反引号，以“、”分隔、不加空格；不写里程碑、区间与文字，可以写其他项目的任务。
  - 登记时“建议归属”指定了承接者的，同时写进本列；只作例句、写明不属于或交负责人决定的，写“—”。任务开工时拒绝一条，在同一 PR 中从本列删去自己，理由写在“建议归属”。处置之后行移到“已处置”子表，本列不改（下一条 (ii) 的 DEFERRED 行移回上表时除外）；处置它的任务由处置记录的 `resolves` 给出。
  - 改归（[ADR-0070](../decisions/0070-koine-line-citations.md) 决策 13、14）：(i) OPEN 的发现由登记它的 PR 与开工拒绝之外的 PR（另一任务、实例化或计划变更的 PR，含被指定的任务自己的 PR）改归时，本列写新的承接任务（可以是“—”），行留在上表、仍为 OPEN，“建议归属”末尾加一句写明新的承接任务与依据（OD 编号与改归它的记录的链接），不写 PR 号；(ii) “已处置”中 DEFERRED 的发现在解除条件满足、负责人指定承接任务时移回上表，状态改 OPEN，本列写指定的任务，“建议归属”末尾加“解除条件已满足：由 … 承接（OD 编号，记录的链接）；移回本表”，承接任务开工时照常纳入；指定的是预留行时，它照共用判据 SR 可执行（负责人 2026-11-28 定 (ii) 的写法，OD-D94）。
  - 预留行（各阶段计划“SR：预留任务的规则”一条点名的任务）有归属它、尚未处置的条目，当且仅当本阶段状态页的发现登记中有一行状态为 OPEN、本列含它；不从“建议归属”的文字推断。这只是可执行的必要条件，依赖与 BLOCKED 照 TS-17。koine 0.1 自 ADR-0056 起按本列判定，krepi 0.1 自 `koine/0.1/C00/T02` 给它加列的那一批起，此前照 [ADR-0018](../decisions/0018-krepi-0.1-plan-change.md) 决策 6 的原读法。
  - 旧表头：`scripts/check_krepi_stages.py` 的常量 `LEGACY_FINDING_HEADER` 只列已关闭的 kalyx 0.1 状态页，它新旧表头都认（ADR-0042 的六列，承接任务以完整编号写在“建议归属”中）；其他状态页（含以后新建的）只认新表头。
  - 检查：两张表表头相同；状态与所在的表一致；“日期”一格的写法，以及 `SEVERITY_FROM` 起“发现”一格的分级前缀（ADR-0073）；本列的写法；本项目的编号有定义、没有取消。有新表头的页上，预留行与“下一步”核对：PLANNED 而没有 OPEN 的承接行的，不是“下一步”某项的首个编号；IN PROGRESS 的是；koine 的预留行有 OPEN 的承接行、依赖都 COMPLETE 时也是（它优先取得 A 线的活动位）。
- **待负责人决定。** 未决的表在各项目中都是 `| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |`；决定之后在“已决定”子表加一行 `| 编号 | 决定日期 | 结论 | 记入 |`，不在导言中写一句话。
- **状态行**（`koine/0.2/G01/T00` 的 D2，写法经各线征询，见其 [开工记录](../../progress/history/koine/2026-11-30-g01-t00-start.md#冻结判据)）。当前阶段状态页（[进度总览](../../progress/README.md) 各项目行的第一个链接）的里程碑表与任务表：
  - 任务行的说明不写队列位次（“第 n 位”及其行段与并列写法，可带“队列”“推进队列”），次序以阶段计划的推进队列为准（TS-17）。
  - 里程碑行的工作状态与验证结果由该里程碑在阶段计划中的任务推出（没有状态行的任务按 PLANNED、NOT RUN 计）：任务都 PLANNED 为 PLANNED，都 COMPLETE 为 COMPLETE，其余 IN PROGRESS；验证结果在任务没有都 COMPLETE 时为 NOT RUN，都 COMPLETE 时有 FAILED 为 FAILED（只在 P 主线的性能实验否决候选时出现，同任务行“COMPLETE 要有限定范围的通过”的例外），否则有 QUALIFIED 为 QUALIFIED，否则 PASS。
  - 里程碑行的说明写作 `<名称>；<N> 个任务`，之后按 COMPLETE、IN PROGRESS、BLOCKED 的次序，对有任务处于该状态的各加一段 `；<任务集> <状态>`，PLANNED 不写；此外不写别的（检查点归属、链深、提交、计划变更的链接与各任务的判据在阶段计划、任务行或记录中）。名称取阶段计划里程碑表的“成果”（一般是第一个冒号之前的部分），其中不写队列位次与“N 个任务”；N 是阶段计划中该里程碑的任务数。任务集写任务编号的末段，以“、”分隔：连续 3 个及以上写作 `Ta–Tb`，2 个照写 `Ta、Tb`，单个与区间可以混写（如 `T00、T02–T04`）。例：`复核与写法（决策）；3 个任务；T00–T02 COMPLETE`。
- **“下一步”**（同一任务的 D3）。当前阶段状态页的“下一步”是推进队列的投影（TS-17）：
  - 导言是列表之前的一段，至多一句投影说明（可带链接）；列表之后不再有段落。活动位的变化、负责人指定的经过与各任务的做法写在历史记录与计划页。
  - 每项一行，写作 `` n. `<Task ID>`（<注>）：<本批判据>；剩余预算 <预算>。 ``：注可省，只写线与活动位，以“，”分隔，取“<名>线”“活动”“已开工”“未开工”“纯等待负责人决定”“决定后收尾”；本批判据写“本批判据待开工记录”“批 n，<判据键>”或“<判据键>”，判据键照 [批次记录](#批次记录) 判据行的写法（如“D1–D4”“D1、D3”）；预算写规模、上限与已用，如“M，≤4 批，用 0”。
  - 项数：krepi、kalyx、kosmo 与 kyto 不超过 5 项；koine 按线、每线不超过 2 项（以注中的线名计）。
- **状态行与“下一步”的检查。** `scripts/check_krepi_stages.py` 对当前阶段状态页核对上面两条：任务行说明中的队列位次，里程碑行的工作状态、验证结果与说明（任务集按集合比较，写法不同而集合相同的不报），“下一步”的形状与项数；测试在 `scripts/test_krepi_stages.py`。已关闭阶段的状态页不核对。过渡：常量 `UNREWRITTEN_STATUS_PAGES` 列出还没照这两条改写的页，检查不报它们；`koine/0.2/G01/T00` 批 1 时为 kalyx 0.2、kosmo 0.1、kyto 0.1 与 krepi 0.1，该任务的批 2、3、4 依次改写 kalyx 0.2、kosmo 0.1、kyto 0.1，并在同一 PR 中从常量删去该页；krepi 0.1 由 `koine/0.2/C00/T00` 在拆分的同一批改写并删去。

## 哪里必需

| 位置 | YAML 头 |
| --- | --- |
| `docs/decisions/` 中编号开头的文件（不含 0008 的历史入口） | 必需（`ADR_REQUIRED_FROM` 为 1；ADR 回填之前为 0042，只要求编号不小于它的） |
| `docs/proposals/` 中 `cas-*.md` 以外的文件 | 必需（提案回填之前，ADR-0042 合并时已有的提案可以没有） |
| `progress/history/` 下 krepi、kalyx、kosmo、kyto、koine、kyma 与 maintenance 目录中以日期开头的记录 | 必需（记录回填之前只要求文件名日期不早于 `REQUIRED_FROM` 的，kyma 的可以有） |
| `templates/`（不含 `cas-proposal-record.md`） | 必需 |
| `docs/research/`、`docs/architecture/`、`docs/governance/` 与 `docs/product/`（冻结清单中的除外） | 必需（`koine/0.1/C00/T01` 回填之前只要求加入日期不早于 `FOUR_KINDS_FROM` 的与还没有提交的） |
| 其他 Markdown 文件，包括计划、状态页、冻结的归档、冻结清单中的四类文档与 System、CAS 的历史记录 | 不用 |

`ADR_REQUIRED_FROM` 原为 ADR-0042 的编号，ADR 回填后为 1；`REQUIRED_FROM` 是 ADR-0042 合并日的次日，记录回填之后不再决定哪里必需，只用来区分 ADR-0042 之前写成的记录：文件名日期早于它的记录才可以保留 [批次记录](#批次记录) 所说的两种旧写法。两者都是 `scripts/check_metadata.py` 中的常量；ADR-0042 合并时已有的提案曾列在常量 `PROPOSALS_WITHOUT_METADATA` 中，提案回填后按 ADR-0042 决策 14 删去（[维护记录](../../progress/history/maintenance/2026-11-12-record-metadata-require.md)）。`LATER_CHANGE_ERRORS` 自 ADR 回填起为真，缺少“后续变更”注记是错误。

研究、架构、治理与产品文档的文件名没有日期，回填之前以 git 中的加入日期区分新旧（[ADR-0057](../decisions/0057-koine-document-fields.md) 决策 14、16）：加入日期不早于 `FOUR_KINDS_FROM`（ADR-0057 合并日的次日）的与还没有提交的必需，其余有就检查。`koine/0.1/C00/T01` 回填了此前加入的文件，并把要求扩到这四类中不在冻结清单上的全部文件（其 D4）：`FOUR_KINDS_FROM` 与从 git 读取加入日期的部分随之从 `scripts/check_metadata.py` 删去，已提交、还没有提交与浅克隆中的文件一样检查，浅克隆也不再给警告。

`SIZE_FROM` 与 `scripts/check_krepi_stages.py` 中的 `SEVERITY_FROM` 都是 ADR-0073 合并日的次日，只决定哪些记录核对体量、哪些发现登记行核对分级（[历史记录](#历史记录) 的“体量”一段与 [计划与状态页的表](#计划与状态页的表) 的“发现登记”一条），不要求回填。

开工记录的 `context` 不是必填键（[ADR-0056](../decisions/0056-koine-context-and-assignees.md) 决策 1、16）：同一脚本中的常量 `CONTEXT_FROM` 是 ADR-0056 合并日的次日；文件名日期不早于它的开工记录照 [开工记录](#开工记录) 写，没有可列的不写；早于它的写成于这条规则之前，不回填，有这个键是错误。

## 模板与检查

模板带它所产生的文件的 YAML 头，值是占位（“待填写”）；检查脚本只核对模板的键与版式，值看起来像具体的编号、引用或日期即是错误。复制模板后按本页填写，删去没有内容的键。研究、架构、治理与产品文档共用 [文档模板](../../templates/document.md)。

首次运行先建本仓环境并装 PyYAML，每个 worktree 各一次：

```sh
python3 -m venv .venv
.venv/bin/python -m pip install --require-hashes -r requirements.txt
```

`requirements.txt` 锁定版本，并列出源码包与本机及 Linux 主机所用 wheel 的哈希；升级时版本与全部哈希在同一个 PR 中改。PyYAML 没装而仓库中有 YAML 头时，check-docs 失败并给出上面的安装命令。修改本页的规则或 `scripts/check_metadata.py` 时，另运行 `.venv/bin/python scripts/test_check_metadata.py`。其中研究、架构与治理各一份加了 YAML 头的副本在 [`scripts/fixtures/four-kinds/`](../../scripts/fixtures/four-kinds/)，以 `.md.txt` 为后缀，不算仓库的文档；测试把它们放回原路径，在临时仓库中运行 check-docs，核对 YAML 头被换成空行之后正文的行号不变、检查通过（ADR-0057 决策 20）。
