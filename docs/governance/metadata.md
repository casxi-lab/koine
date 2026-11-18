# 文档元数据

本页是协调仓库（koine，原 casxi-build）文档中结构化元数据的唯一规则：ADR、提案、历史记录与模板开头的 YAML 头（front matter），以及计划与状态页中结构化的表。决策理由见 [ADR-0042](../decisions/0042-document-metadata.md)。YAML 头由 `scripts/check_metadata.py` 检查，它在 `scripts/check-docs.py` 的检查链中运行；本仓库 `atlas/` 中的抽取器（atlas）读取这些数据生成项目追踪网站，生成的索引只在网站的数据包中，不写入仓库的文档（[ADR-0054](../decisions/0054-koine-project.md) 决策 3）。增改种类、键或枚举值时，在同一个 PR 中改本页、模板、检查脚本与测试，并写一份维护记录。文件的类别、生命周期、冻结清单与归档目录不在本页，见 [文档类别与生命周期](documents.md)（[ADR-0055](../decisions/0055-koine-document-categories-lifecycle.md)）。

## 块的写法

- **位置。** 第 1 行是 `---`，到下一个恰为 `---` 的行结束；之前不能有任何内容，没有 BOM，也没有空行。之后空一行写标题；批次、关闭、停止与决策记录先写判据行，见 [批次记录](#批次记录)。
- **解析。** 内容用锁定版本的 PyYAML 安全加载，结果必须是映射；重复的键、字段表之外的键都是错误。`kind` 必填，决定适用的字段表。
- **键与值。** 键是 ASCII 的 `snake_case`。不加引号的值只能是 ASCII 记号：编号、引用、路径、日期、整数与 `true`；其余字符串（中文、含空格的文字）用双引号。列表用流式（`[a, b]`）或块式（每项一行 `  - a`）；流式映射（`{k: v}`）只用在字段表写明的键上。没有内容的键删去，不写空值。
- **不用的写法。** 锚点、别名、标签、指令、多文档、注释、块标量（`|`、`>`）、单引号与嵌套的块映射；`$`、反引号与 Markdown 链接。说明文字放在正文：GitHub 把 YAML 头显示为页首的表，其中的链接不能点。
- **不重复的事实。** 不写 ADR 的编号与标题（以文件名与标题为准）、记录所属的项目（以目录为准）、任务的当前状态（以状态页为准），也不写加入该文件的 koine PR、合并提交、合并时间与以后的修改（读取器从 git 得到）。与正文重复的少数值由检查脚本核对：ADR 的 `date` 与“日期”一条、记录的 `date` 与文件名、判据行与判据字段。

check-docs 在标题计数、数学式、链接、表宽与编号引用的检查之前把 YAML 头的各行换成空行，正文的行号不变；行尾空格的检查仍覆盖 YAML 头。

## 引用的写法

| 类型 | 写法 | 例 | 检查 |
| --- | --- | --- | --- |
| 任务、里程碑 | 完整编号 | `krepi/0.1/F03/T09`、`kyto/0.1/H00` | 须在阶段计划中有定义；取消的编号只在历史记录与 ADR 中可用；归档的 System 编号须在 System 计划归档中有定义，CAS 编号只在历史记录与 ADR 中可用，作废的 kyma 编号只在 check-docs 已允许的位置可用 |
| 判据 | 任务编号、`#`、判据键 | `krepi/0.1/F01/T00#D3` | 前半须是有定义的任务 |
| ADR | `ADR-` 加四位编号 | `ADR-0036` | 须存在 |
| 发现 | `KD`、`CD`、`UD`、`MD` 或 `DD`，`-`，2–3 位数字 | `KD-65` | 格式 |
| 负责人决定项 | `OD-`，可选的 `K`、`C`、`U`、`M` 或 `D`，2 位数字 | `OD-K09` | 格式 |
| 稳定提案 ID | `SYS-` 或 `CAS-` 开头、3 位数字结尾 | `SYS-WAIT-001` | 格式 |
| PR | 仓库键、`#`、编号 | `krepi#34`、`casxi-build#319` | 格式 |
| 提交 | 仓库键、`@`、7–40 位小写十六进制 | `krepi@dc973a0` | 格式 |
| 标签 | 仓库键、`@`、标签名 | `kalyx@v0.1.0` | 格式 |
| 制品 | 其他仓库：仓库键、可选的 `@` 提交、`:`、路径；本仓库（koine，原 casxi-build）：仓库内路径 | `krepi@dc973a0:docs/security.md`、`plans/kyto.md` | 本仓库的路径须存在 |
| 文档 | 本仓库（koine，原 casxi-build）内路径 | `progress/history/krepi/2026-11-10-f03-t09-start.md` | 须存在 |
| 上下文条目 | 开工记录 `context` 的一项：本仓库写仓库内路径（含 `atlas/`），其他仓库写仓库键、`@` 提交、`:`、路径；都可在之后写 `#` 与 Markdown 标题的锚点，不写行号 | `docs/decisions/0042-document-metadata.md`、`krepi@e099b40:docs/formal-verification.md#test-vectors` | 本仓库的路径须存在；其他仓库的 `仓库@提交` 须是 `baseline` 中的一项；见 [开工记录](#开工记录) |
| 日期 | `YYYY-MM-DD`，America/Los_Angeles | `2026-11-10` | 不加引号 |

仓库键：`casxi-build`、`krepi`、`kalyx`、`kosmo`、`kyto`、`kamp`、`krino`、`kyklo`、`kyma`、`ktema`、`casxi-cas`、`casxi-system`、`casxi-atlas`、`koine`。仓库键按被引用对象的时间取：协调仓库转移改名为 `casxi-lab/koine` 之前的 PR 与提交写 `casxi-build`（并入之前的工具写 `casxi-atlas`），之后的写 `koine`；已有记录与 ADR 中的引用不改写（[ADR-0054](../decisions/0054-koine-project.md) 决策 1；[维护记录](../../progress/history/maintenance/2026-11-17-koine-keys.md)）。项目键（`projects` 的值）：`build`（只改协调仓库规则时）、`krepi`、`kalyx`、`kosmo`、`kyto`、`kamp`、`krino`、`kyklo`、`kyma`、`ktema`、`koine`、`system`、`cas`。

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

- **本仓库的文件。** 仓库内路径，含 `atlas/` 下的文件，不以 `/` 开头、不含 `..`；文件须存在，迁入归档目录的按原路径认（[归档目录](documents.md#归档目录)）。不写成 `koine@提交:路径`：开工时本仓库的提交已在 `baseline` 中。项目组工件目录中的本机文件不在任何仓库中，不列，照旧在正文写行内路径（[链接的目标](documents.md#链接的目标)）。
- **其他仓库的文件。** `仓库@提交:路径`，`仓库@提交` 须恰是 `baseline` 中的一项：提交只写在 `baseline` 与正文的“基线”一条。检查不核对文件是否存在。
- **锚点与行号。** 路径之后可以写 `#` 与锚点：GitHub 由 Markdown 标题生成的锚点，与正文链接的 `#` 部分相同，只用于 `.md` 文件，检查不核对它存在。含中文的条目整项加双引号。不写行号。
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

## 计划与状态页的表

这些表不用 YAML 头。下列结构自 [ADR-0042](../decisions/0042-document-metadata.md) 决策 13 中对应的回填 PR 起生效，在此之前照现有格式。

- **版本表的“配对与外部前提”列。** [krepi 交付计划](../../plans/krepi.md) 的阶段表、[kalyx 交付计划](../../plans/kalyx.md) 与 [kyto 交付计划](../../plans/kyto.md) 的版本表加这一列，与 [kosmo 交付计划](../../plans/kosmo.md#版本) 的同名列相同。子句以“；”分隔，每个子句只写一个其他项目的版本（如“kosmo 0.4”）、标签（如 kalyx 的 `v0.3.0`）或目标全集条目（如 kyto「HIL 的 CM5 板型」），以“与 … 配对”“锁定 …”“前提：…”“门在 … 之后”“… 期间”“… 后段”或“… 门前后”之一引出，后三种写时间位置（[两种时间位置的加入](../../progress/history/maintenance/2026-11-13-version-column-timing.md)）；没有时写“—”。三张表的这一列由 [维护记录](../../progress/history/maintenance/2026-11-13-version-table-relations.md) 回填，各子句的出处、采用的读法与 kosmo 一列的核对见该记录。
- **发现登记。** 列为 `| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |`（末列由 [ADR-0056](../decisions/0056-koine-context-and-assignees.md) 加入）。状态取 OPEN、ABSORBED（纳入某任务的开工记录）、RESOLVED、TRANSFERRED（改归另一项目）或 DEFERRED；来源写登记它的任务（及批次）或 PR；建议归属照旧写文字：建议、理由、拒绝与交负责人决定。处置过的行移到同列的“已处置”子表，不删；改写之前已删去的行，负责人 2026-11-13 决定补回“已处置”子表（[补回记录](../../progress/history/maintenance/2026-11-13-disposed-findings-restore.md)）。
- **承接任务列。** 写负责处置该条目的任务（ADR-0056 决策 7–12）：
  - 值是“—”，或一个以上完整的任务编号，各加反引号，以“、”分隔、不加空格；不写里程碑、区间与文字，可以写其他项目的任务。
  - 登记时“建议归属”指定了承接者的，同时写进本列；只作例句、写明不属于或交负责人决定的，写“—”。任务开工时拒绝一条，在同一 PR 中从本列删去自己，理由写在“建议归属”。处置之后行移到“已处置”子表，本列不改；处置它的任务由处置记录的 `resolves` 给出。
  - 预留行（各阶段计划“SR：预留任务的规则”一条点名的任务）有归属它、尚未处置的条目，当且仅当本阶段状态页的发现登记中有一行状态为 OPEN、本列含它；不从“建议归属”的文字推断。这只是可执行的必要条件，依赖与 BLOCKED 照 TS-17。koine 0.1 自 ADR-0056 起按本列判定，krepi 0.1 自 `koine/0.1/C00/T02` 给它加列的那一批起，此前照 [ADR-0018](../decisions/0018-krepi-0.1-plan-change.md) 决策 6 的原读法。
  - 过渡：`scripts/check_krepi_stages.py` 的常量 `LEGACY_FINDING_HEADER` 所列的页（krepi 0.1、kalyx 0.2、kosmo 0.1、kyto 0.1 与已关闭的 kalyx 0.1）新旧表头都认，`koine/0.1/C00/T02` 回填一页就在同一 PR 中把它删去；这些页加列之前，承接任务照旧以完整编号写在“建议归属”中。其他状态页（含以后新建的）只认新表头。
  - 检查：两张表表头相同；本列的写法；本项目的编号有定义、没有取消。有新表头的页上，预留行与“下一步”核对：PLANNED 而没有 OPEN 的承接行的，不是“下一步”某项的首个编号；IN PROGRESS 的是；koine 的预留行有 OPEN 的承接行、依赖都 COMPLETE 时也是（它优先取得 A 线的活动位）。
- **待负责人决定。** 未决的表在各项目中都是 `| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |`；决定之后在“已决定”子表加一行 `| 编号 | 决定日期 | 结论 | 记入 |`，不在导言中写一句话。

## 哪里必需

| 位置 | YAML 头 |
| --- | --- |
| `docs/decisions/` 中编号开头的文件（不含 0008 的历史入口） | 必需（`ADR_REQUIRED_FROM` 为 1；ADR 回填之前为 0042，只要求编号不小于它的） |
| `docs/proposals/` 中 `cas-*.md` 以外的文件 | 必需（提案回填之前，ADR-0042 合并时已有的提案可以没有） |
| `progress/history/` 下 krepi、kalyx、kosmo、kyto、koine、kyma 与 maintenance 目录中以日期开头的记录 | 必需（记录回填之前只要求文件名日期不早于 `REQUIRED_FROM` 的，kyma 的可以有） |
| `templates/`（不含 `cas-proposal-record.md`） | 必需 |
| 其他 Markdown 文件，包括计划、状态页、研究、架构、冻结的归档与 System、CAS 的历史记录 | 不用 |

`ADR_REQUIRED_FROM` 原为 ADR-0042 的编号，ADR 回填后为 1；`REQUIRED_FROM` 是 ADR-0042 合并日的次日，记录回填之后不再决定哪里必需，只用来区分 ADR-0042 之前写成的记录：文件名日期早于它的记录才可以保留 [批次记录](#批次记录) 所说的两种旧写法。两者都是 `scripts/check_metadata.py` 中的常量；ADR-0042 合并时已有的提案曾列在常量 `PROPOSALS_WITHOUT_METADATA` 中，提案回填后按 ADR-0042 决策 14 删去（[维护记录](../../progress/history/maintenance/2026-11-12-record-metadata-require.md)）。`LATER_CHANGE_ERRORS` 自 ADR 回填起为真，缺少“后续变更”注记是错误。

开工记录的 `context` 不是必填键（[ADR-0056](../decisions/0056-koine-context-and-assignees.md) 决策 1、16）：同一脚本中的常量 `CONTEXT_FROM` 是 ADR-0056 合并日的次日；文件名日期不早于它的开工记录照 [开工记录](#开工记录) 写，没有可列的不写；早于它的写成于这条规则之前，不回填，有这个键是错误。

## 模板与检查

模板带它所产生的文件的 YAML 头，值是占位（“待填写”）；检查脚本只核对模板的键与版式，值看起来像具体的编号、引用或日期即是错误。复制模板后按本页填写，删去没有内容的键。

首次运行先建本仓环境并装 PyYAML，每个 worktree 各一次：

```sh
python3 -m venv .venv
.venv/bin/python -m pip install --require-hashes -r requirements.txt
```

`requirements.txt` 锁定版本，并列出源码包与本机及 Linux 主机所用 wheel 的哈希；升级时版本与全部哈希在同一个 PR 中改。PyYAML 没装而仓库中有 YAML 头时，check-docs 失败并给出上面的安装命令。修改本页的规则或 `scripts/check_metadata.py` 时，另运行 `.venv/bin/python scripts/test_check_metadata.py`。
