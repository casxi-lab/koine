---
kind: governance
projects: [build, krepi, kalyx, kosmo, kyto, kamp, krino, kyklo, koine]
---

# 文档元数据

本页是协调仓库（koine，原 casxi-build）文档中结构化元数据的唯一规则：ADR、提案、历史记录、模板与研究、架构、治理、产品文档开头的 YAML 头（front matter），以及计划与状态页中结构化的表。决策理由见 [ADR-0042](../decisions/0042-document-metadata.md)；研究、架构、治理与产品文档的字段见 [ADR-0057](../decisions/0057-koine-document-fields.md)。YAML 头由本仓库 `atlas/` 中的抽取器（atlas）检查（`atlas/extractor/sources/front-matter.ts`，[ADR-0086](../decisions/0086-koine-single-gate.md)）；抽取器也读取这些数据生成项目追踪网站，生成的索引只在网站的数据包中，不写入仓库的文档（[ADR-0054](../decisions/0054-koine-project.md) 决策 3）。增改种类、键或枚举值时，在同一个 PR 中改本页、模板、抽取器的检查与测试，并写一份维护记录。文件的类别、生命周期、冻结清单与归档目录不在本页，见 [文档类别与生命周期](documents.md)（[ADR-0055](../decisions/0055-koine-document-categories-lifecycle.md)）。

## 块的写法

- **位置。** 第 1 行是 `---`，到下一个恰为 `---` 的行结束；之前不能有任何内容，没有 BOM，也没有空行。之后空一行写标题；批次、关闭、停止、决策记录与单份记录先写判据行，见 [批次记录](#批次记录)。
- **解析。** 内容由抽取器的解析层（`atlas/parse/frontmatter.ts`，用 `atlas/package-lock.json` 锁定版本的 `yaml` 包）按 YAML 1.2 读，结果必须是映射；重复的键、字段表之外的键都是错误。`kind` 必填，决定适用的字段表。不加引号、合法的 `YYYY-MM-DD` 在 YAML 1.1 中是日期、在 1.2 中是字符串，解析层仍认作日期（另记下这些键），加引号的是字符串；`yes`、`no` 是字符串，以 `0` 开头的整数按十进制读（YAML 1.1 读作布尔值与八进制）。
- **键与值。** 键是 ASCII 的 `snake_case`。不加引号的值只能是 ASCII 记号：编号、引用、路径、日期、整数与 `true`；其余字符串（中文、含空格的文字）用双引号。列表用流式（`[a, b]`）或块式（每项一行 `  - a`）；流式映射（`{k: v}`）只用在字段表写明的键上。没有内容的键删去，不写空值。带 YAML 头的记录缺某键，即该事实为“无”：读取器与检查不从正文推断它；正文读法只留给无头的冻结记录与迁移之前的提交（缺键即无，[ADR-0081](../decisions/0081-koine-record-fields.md) 决策 1）。
- **不用的写法。** 锚点、别名、标签、指令、多文档、注释、块标量（`|`、`>`）、单引号与嵌套的块映射；`$`、反引号与 Markdown 链接。说明文字放在正文：GitHub 把 YAML 头显示为页首的表，其中的链接不能点。
- **不重复的事实。** 不写 ADR 的编号与标题（以文件名与标题为准）、记录与目标研究所属的项目（以目录为准）、任务的当前状态（以状态页为准），也不写加入该文件的 koine PR、合并提交、合并时间与以后的修改（读取器从 git 得到）。与正文重复的少数值由检查脚本核对：ADR 的 `date` 与“日期”一条、记录的 `date` 与文件名、判据行与判据字段，以及研究的 `date` 与页首的日期行、`baseline` 与页首的快照提交、`codes` 与正文的代码小节和代码表（[研究、架构、治理与产品](#研究架构治理与产品)）。

抽取器的标题计数、数学式、链接、表宽与编号引用的检查都只读 YAML 头之后的正文，行号照文件（解析层与 `atlas/extractor/lib/prose.ts`）；行尾空格的检查仍覆盖 YAML 头。

## 引用的写法

| 类型 | 写法 | 例 | 检查 |
| --- | --- | --- | --- |
| 任务、里程碑 | 完整编号 | `krepi/0.1/F03/T09`、`kyto/0.1/H00` | 须在阶段计划中有定义；取消的编号只在历史记录与 ADR 中可用；归档的 System 编号须在 System 计划归档中有定义，CAS 编号只在历史记录与 ADR 中可用，作废的 kyma 编号只在历史记录、决策、归档、研究与提案目录（现行的 kyto 提案除外）与编号迁移对照中可用（抽取器的 `stage-retired`） |
| 判据 | 任务编号、`#`、判据键 | `krepi/0.1/F01/T00#D3` | 前半须是有定义的任务 |
| ADR | `ADR-` 加四位编号 | `ADR-0036` | 须存在 |
| 发现 | [项目键表](#项目键表)“发现编号的前缀”一列的前缀：`KD`、`CD`、`UD`、`MD`、`WD`、`FD`、`YD`、`DD`，以及冻结项目的 `ED`、`DS`；`-`，2–4 位数字 | `KD-65`、`DD-1000` | 格式 |
| 负责人决定项 | `OD-`，可选的 `K`、`C`、`U`、`M`、`W`、`F`、`Y` 或 `D`，2–4 位数字 | `OD-K09`、`OD-D108`、`OD-D1000` | 格式 |
| 稳定提案 ID | `SYS-` 或 `CAS-` 开头、3 位数字结尾 | `SYS-WAIT-001` | 格式 |
| PR | 仓库键、`#`、编号 | `krepi#34`、`casxi-build#319` | 格式 |
| 提交 | 仓库键、`@`、7–40 位小写十六进制 | `krepi@dc973a0` | 格式 |
| 标签 | 仓库键、`@`、标签名 | `kalyx@v0.1.0` | 格式 |
| 制品 | 其他仓库：仓库键、可选的 `@` 提交、`:`、路径；本仓库（koine，原 casxi-build）：仓库内路径 | `krepi@dc973a0:docs/security.md`、`plans/kyto.md` | 本仓库的路径须存在，已删的怎样写，照下文“须存在的读法” |
| 文档 | 本仓库（koine，原 casxi-build）内路径 | `progress/history/krepi/2026-11-10-f03-t09-start.md` | 须存在，ADR 的 `basis` 照下文“须存在的读法” |
| 行号引文 | 钉提交的制品加 `:行` 或行段 `:起–止`（`-` 也认）：`仓库@提交:路径:行`；同一文件的下一处可只写 `:行`（续引） | `koine@8977aa64:plans/koine-0.2.md:120`、`krepi@dc973a0:docs/security.md:10–12` | 指向本仓库文件而不钉提交的是错误，[已知清单](../../citations-known.tsv) 所列的除外；见下文“行号引文” |
| 上下文条目 | 开工记录 `context` 的一项：本仓库写仓库内路径（含 `atlas/`），其他仓库写仓库键、`@` 提交、`:`、路径；都可在之后写 `#` 与 Markdown 标题的锚点，或写 `:行`、`:起–止`（二者不同时写）；本仓库的条目写行号时写作 `koine@提交:路径:行` | `docs/decisions/0042-document-metadata.md`、`krepi@e099b40:docs/formal-verification.md#test-vectors` | 本仓库的路径须存在，照下文“须存在的读法”；`仓库@提交` 须是 `baseline` 中的一项；见 [开工记录](#开工记录) |
| 日期 | `YYYY-MM-DD`，America/Los_Angeles | `2026-11-10` | 不加引号 |
| 台账事实 | 有编号的写编号；没有编号的写 `台账#<seq>`；钉原文写 `koine@<ledger 分支的提交>:events/<UTC 日期>.jsonl:<行>` 或渲染页的 `koine@<提交>:snapshot/<项目>-<阶段>/<文件>:<行>`；记录的 YAML 头只写编号，不写 seq （ADR-0076 决策 8，[ADR-0080](../decisions/0080-koine-ledger-rules.md) 决策 28） | `台账#1024` | 格式；自 `koine/0.3/A05/T02` 起由抽取器解析 |
| 负责人的回答 | 回答号：项目键、`-`、该项目的序列（[回答与命令的引用](#回答与命令的引用)） | `krepi-544`、`koine-20261224T0435Z` | 形状；签名的另核台账 |
| 签名的命令 | 命令编号：`cmd-`、签发的 UTC 时刻到秒、`-`、命令的 SHA-256 的前 8 位 | `cmd-20270115T083012Z-1a2b3c4d` | 形状，另核台账 |

**须存在的读法**（0.3 的 DD-194，`koine/0.3/A01/T00` 批 3；判点由负责人 2026-12-05 定，OD-D254，[计划变更](../../progress/history/koine/2026-12-05-a01-t00-plan-change.md)）。记录的 `artifacts`、ADR 的 `basis` 与开工记录 `context` 中本仓库的路径，在已提交的记录与 ADR 中按所读提交的第一父链上最后改动这三个键之一的提交判断：三个键都没改过的即加入该文件的提交；只改别的键（如 ADR 被取代时改 `status`、回填 `criteria_checked`）不改变判点；文件改过名或迁入归档目录的，沿改名追到原路径。这三个键还没有提交或与 HEAD 不同的按工作树判断。所以记录合并之后删去或改名的文件不使它出错；之后再改这三个键时，所列路径照改的那次核对。这时已删的文件（负责人 2026-12-08 定，OD-D329）：`artifacts` 中写成 `koine@<提交>:路径`，提交取文件还在的一个，抽取器不核对钉了提交的本仓库文件（`koine@6034a4e4:atlas/extractor/sources/front-matter.ts:868–873`）；`context` 与 `basis` 中已删的文件没有可用的写法（`context` 钉提交只用于写行号，文件仍须存在，`:847`、`:855`；`basis` 只认存在的路径，`:941`），从列表删去。四类文档的 `successor` 是现行页的值，仍按工作树判断；迁入归档目录的文件照旧按原路径认。

仓库键与项目键（`projects` 的值）是本节末尾的 [仓库键表](#仓库键表) 与 [项目键表](#项目键表) 首列的值（[ADR-0078](../decisions/0078-koine-table-spec.md) 决策 5）。仓库键按被引用对象的时间取：协调仓库转移改名为 `casxi-lab/koine` 之前的 PR 与提交写 `casxi-build`（并入之前的工具写 `casxi-atlas`），之后的写 `koine`；已有记录与 ADR 中的引用不改写（[ADR-0054](../decisions/0054-koine-project.md) 决策 1；[维护记录](../../progress/history/maintenance/2026-11-17-koine-keys.md)）。已有文字中写作“仓库名 main@提交”的照读，指前面那个仓库的提交，站点上仍是链接；新写的一律用 `仓库键@提交`。

**裸引用**（PR 只认上表的 `仓库键#编号`，提交只认 `仓库键@提交`，前面写了仓库名而不是这两种写法的也算裸：负责人 2026-12-04 定，OD-D218 第 2 题；由门核对，自生效日起）：

- **核对什么。** 抽取器的门（`atlas/extractor/gate.ts`；诊断代码与用法见 [atlas/README.md](../../atlas/README.md#use)）读所读提交对其第一父新增与改动的行（PR 上为 GitHub 建的测试合并提交对 main，合并队列中为队列建的合并提交对 main 或队列中排在前面的一项（OD-D461），推送时为合并提交对前一个 main 提交），只读 `atlas/` 之外的 Markdown，表格照读。报 `gate-bare-pr` 的有两种：前面没有仓库名（`RE_PR_REPO` 不认）的 `#编号`，即 `#` 加数字，数字之后不紧挨 ASCII 字母、数字或 `_`，`#` 之前不紧挨 ASCII 字母、数字、`_`、`-`、`/`、`#` 或 `&`（`PR #编号` 算，`PR#编号`、`homelab#编号`、HTML 实体不算）；站点与抽取器读作某仓库 PR（`RE_PR_REPO` 认出：仓库名或 `build`、`system` 之后紧接 `#编号`，或隔“ PR”、空格或二者）而不是 `仓库键#编号` 的写法。`main@` 加 7–40 位小写十六进制（可在反引号中）报 `gate-bare-main`，不论前面写了什么仓库名：门不从前文推断仓库。两种都是 error，作业 `check`（required）的抽取器一步因之失败。
- **例外。** YAML 头、代码块（围栏与缩进）与引用块（`>`）在任意深度都不读；链接目标、引用式定义与网址不读，链接文字照读；“「」”中的引文照读。整个写在一个行内代码段中、站点与抽取器不读作 PR 的 `#编号` 不报（如提交标题与汇编立即数）；读作 PR 的写法与 `main@` 在行内代码中照报。写在行内代码之外的不是 PR 的编号照报：版本检查点表的位次列写成行内代码（如 `#1–#16`），其余改写（如“意见 13–15”）或放进行内代码（负责人 2026-12-04 定，OD-D230 第 1 题）。原样移动的行不报：同一次改动中删去的行与新增的行按整行文字逐字配对（跨文件，一行删去几次至多配几个新增的行，新增的行按路径与行号次序先配）。回退提交恢复的页不判（`koine/0.3/A04/T07` D3，0.3 的 DD-467）：第一父上 [台账生效表](tracking.md#台账生效表) 中某项目为“台账”、所读提交上为“已回退”时，该项目该阶段的状态页（拆页的阶段含各里程碑页）由回退命令从台账渲染回来，这些页上新增的行都不报；同一改动中别的页与别的项目的页照报，此后的提交照报。
- **生效日。** 门所在模块中的常量 `BARE_REFS_FROM`，是门所在 PR 合并日的次日：提交日期早于它的提交不判（读工作树时没有这一条），文件名日期早于它的历史记录（含移入归档的）不读。已有的裸引用不改写，存量由 `koine/0.3/A02/T01` 处置。

**行号引文**（[ADR-0070](../decisions/0070-koine-line-citations.md) 决策 1–12；写法由负责人 2026-11-28 定，OD-D93）：

- **新写的钉提交。** 指向本仓库或其他仓库文件的行号引文写作 `仓库@提交:路径:行`，提交是写作者核对所引各行时所读的提交（通常是当时的 main，或开工记录 `baseline` 中的提交），键照上一段按被引用对象的时间取；不钉提交的 `路径:行`、`仓库:路径:行` 与简称加路径（如 `K:`）不再新写。只指到节的写链接或 `路径#锚点`，不写行号。
- **根目录同名文件。** `README.md`、`AGENTS.md`、`CONTRIBUTING.md` 各仓库都有：行号引文写仓库键与提交，如 `krepi@0b78025:CONTRIBUTING.md:22–28`；不写键的按本仓库的文件判定。
- **页首。** 页首或表头写明“行号按某提交”的一句不代替逐处钉提交；已有的、页首这样写的引文按该提交读。
- **已有的引文。** 历史记录与 ADR 中已有的不钉提交的引文不改写，读法：页首写明行号所按提交的按该提交，开工记录按其 `baseline` 中本仓库的提交，其余按加入该行的提交（`git log` 可得）。现行页中已有的留在已知清单中，由 `koine/0.2/G01/T00` 与 `koine/0.2/C00/T00` 改写：0.1 的 DD-30 所列的，与其余各处（0.2 的 DD-139；负责人 2026-11-28 定，OD-D105，[计划变更](../../progress/history/koine/2026-11-30-dd138-dd139-dd144-dd145-dd154-dd161-plan-change.md)）；旧编号对照中写相对路径的 1 处不改，留在清单中（[ADR-0071](../decisions/0071-koine-krepi-ledger-retirement.md) 决策 3，OD-D118）。
- **检查。** 抽取器（`atlas/extractor/sources/citations.ts`，作业 `check` 的抽取器一步；`koine/0.3/A01/T02` 批 3 从 check-docs 移入）读 `atlas/` 之外的 Markdown（YAML 头与围栏代码块跳过，行内代码与表格照读），把紧跟 `:` 与行号（可带 `-` 或 `–` 的行段）的路径样记号认作引文，记号可以 `./`、`../` 段起，其后可以一个 `.` 起（如 `.github/workflows/check.yml`，0.2 的 DD-156）；路径（去掉开头的 `./`）从仓库根、或像链接一样从所在文件的目录解析得到本仓库的文件（含 `atlas/` 下的文件，迁入归档目录的按原路径认），之前既没有紧挨着 `[仓库@]提交:`、也没有紧挨着 `koine`、`casxi-build` 以外的 `词:`（其他仓库的键或简称）的，是不钉提交的本仓库引文，它在已知清单之外是错误；清单与引文按（所在文件、引文原文）计次配对，不看行号，清单中的条目在页上找不到也是错误（过期）。其他仓库的文件不核对（CI 上没有它们的 checkout），由审阅核对。诊断代码（`citation-unpinned`、`citations-known`、`citation-known-stale`）见 [atlas/README.md](../../atlas/README.md#use)，用例在 `atlas/tests/citations/citations.test.ts`。
- **已知清单。** [`citations-known.tsv`](../../citations-known.tsv)（仓库根，类别 `repo-config`）：UTF-8 的 TSV，第 1 行是表头，列为 `file`（所在文件）、`cited`（引文原文）、`target`（解析得到的文件）、`group`（`current` 为现行页，`record` 为 ADR、历史记录与冻结或归档的材料）、`dd`（0.1 的 DD-30、0.2 的 DD-131 或 DD-156 所列的写该编号，否则 `-`）与 `origin`（`g00-t02-d2`：`koine/0.2/G00/T02` 开工时冻结的 [附表](../../progress/data/koine-0.2/g00-t02-d2-known.tsv) 中的行；`od-d87`：随该任务批 2 的计划变更并入的行；`a01-t02-d2`：`koine/0.3/A01/T02` 照任务行 D2（0.3 实例化，OD-D168 第 1 题）与开工记录 D2 并入的行，即以“.”开头的路径照规格认之后、开工提交上新认的 2 处），不写行号。改写或删去清单中的引文的 PR 同时删去条目；所在文件迁移的 PR 照 [迁移的例外](documents.md#迁移的例外) 同改条目的 `file` 与 `target`；加条目只经负责人批准的计划变更（如 OD-D87）；新写的引文不加进清单。


### 仓库键表

| 仓库键 | 仓库 | 用于 |
| --- | --- | --- |
| `casxi-build` | `erthoaers/casxi-build` | 协调仓库转移改名为 `casxi-lab/koine` 之前的 PR 与提交 |
| `krepi` | `casxi-lab/krepi` | — |
| `kalyx` | `casxi-lab/kalyx` | — |
| `kosmo` | `casxi-lab/kosmo` | — |
| `kyto` | `casxi-lab/kyto` | — |
| `kamp` | `casxi-lab/kamp` | — |
| `krino` | `casxi-lab/krino` | — |
| `kyklo` | `casxi-lab/kyklo` | — |
| `kyma` | `casxi-lab/kyma` | 已归档 |
| `ktema` | `casxi-lab/ktema` | — |
| `casxi-cas` | `erthoaers/casxi-cas` | 已冻结 |
| `casxi-system` | `erthoaers/casxi-system` | 已冻结 |
| `casxi-atlas` | `erthoaers/casxi-atlas` | 并入 `atlas/` 之前的工具 |
| `koine` | `casxi-lab/koine` | 协调仓库转移改名之后的 PR 与提交 |

### 项目键表

ADR 与四类文档的 `projects` 只取本表首列的值，不认旧仓库键作别名（OD-D185 第 11 题，DD-149）。“代码的形状”是该项目目标全集代码目录与目标研究的代码所用的正则，几种以“、”分隔。

| 项目键 | 项目 | 发现编号的前缀 | 决定编号的字母 | 主线字母 | 代码的形状 | 依赖可跨项目 |
| --- | --- | --- | --- | --- | --- | --- |
| `build` | 协调仓库的规则（只改协调仓库规则时） | — | — | — | — | — |
| `krepi` | krepi | `KD` | `K` | `F`、`P`、`V` | `[A-Z]{2}[0-9]{2}` | 是 |
| `kalyx` | kalyx | `CD` | `C` | `F`、`P`、`V` | `[A-Z]{1}[0-9]{1,2}`、`[A-Z]{1}[0-9]{1}[a-z]{1}`、`[A-Z0-9]+(-[A-Z0-9]+)+` | 是 |
| `kosmo` | kosmo | `UD` | `U` | `F`、`P`、`V` | `[A-Z]{1}[0-9]{2}` | 是 |
| `kyto` | kyto | `MD` | `M` | `E`、`M`、`H` | `[A-Z]{1}[0-9]{2}` | 否 |
| `kamp` | kamp | `WD` | `W` | `C`、`P`、`E` | `[A-Z]{1}[0-9]{2}` | 否 |
| `krino` | krino | `FD` | `F` | `E`、`C`、`H` | `[A-Z]{1}[0-9]{2}` | 否 |
| `kyklo` | kyklo | `YD` | `Y` | `C`、`M`、`P`、`B` | `[A-Z]{1}[0-9]{2}` | 否 |
| `kyma` | kyma（已并入 kyto） | `ED` | — | — | — | — |
| `ktema` | ktema | — | — | — | — | — |
| `koine` | koine | `DD` | `D` | `G`、`C`、`A`、`X` | `[A-Z]{1}[0-9]{2}` | 否 |
| `system` | System（已冻结） | `DS` | — | — | — | — |
| `cas` | CAS（已冻结） | — | — | — | — | — |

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

**决策的来源标签。** 决策加粗标题后的括注写来源标签，取“负责人已定”“规则推出”“设计定”“推荐默认”之一，后面可以接题号或依据，如“规则推出：任务行 D3”；同一组的决策可以写在 `###` 标题的括注，条目自己的括注写了标签的以它为准。写了几种的取最先出现的一种，都没有写的没有标签（OD-D666）。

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

`progress/history/` 下 krepi、kalyx、kosmo、kyto、kamp、krino、kyklo、koine、kyma 与 maintenance 目录中以日期开头的记录。`kind` 是记录的种类，以它为准，不按 H1、“性质/类型”一条、目录或文件名推断（[ADR-0081](../decisions/0081-koine-record-fields.md) 决策 2；抽取器的切换同上）：表中“必填的键”一列括注之外的是现行检查核对的，括注中的与下文键表中标“自生效日起必填”的，由门自生效日起核对（见表下“新键的生效”）；“另可用的键”与下文两张键表逐种一致。

| `kind` | 记录 | 必填的键（`kind`、`date` 之外） | 另可用的键 | 模板 |
| --- | --- | --- | --- | --- |
| `start` | 开工记录（TS-06） | `task`、`baseline`（自生效日起另加 `batches`） | `denominators`、`context`、`batches`、`review_limits`、`criteria_checked`、`absorbs`、`rejects`、`defers`、`reviews` | [开工记录](../../templates/task-start.md) |
| `batch` | 批次记录 | `task`、`batch`，`criteria_checked` 与 `criteria_unchecked` 恰有一个（自生效日起另加 `budget_used`；`reviews` 自生效日起一律必填，见表下“新键的生效”） | `criteria_progress`、`criteria_others`、`baseline`、`denominators`、`batches`、`review_limits`、`budget_used`、`budget_prs`、`gate_runs_used`、`reviews`、`defers` | [批次记录](../../templates/batch-record.md) |
| `close` | 关闭任务的那一批的记录 | `task`、`batch`，`criteria_checked` 与 `criteria_unchecked` 恰有一个，加 `closes`（自生效日起另加 `budget_used`、`result`；`reviews` 同批次记录） | `criteria_progress`、`criteria_others`、`baseline`、`denominators`、`budget_used`、`budget_prs`、`gate_runs_used`、`reviews`、`defers`、`result` | [批次记录](../../templates/batch-record.md) |
| `stop` | 停止记录（TS-07） | `task`、`batch`，`criteria_checked` 与 `criteria_unchecked` 恰有一个（`reviews` 自生效日起在 `merges` 非空或预算单位为 `批` 时必填，见表下“新键的生效”） | `criteria_progress`、`criteria_others`、`baseline`、`denominators`、`batches`、`review_limits`、`budget_used`、`budget_prs`、`gate_runs_used`、`reviews` | [批次记录](../../templates/batch-record.md) |
| `decision` | 任务内的负责人决定 | `task`、`batch`，`criteria_checked` 与 `criteria_unchecked` 恰有一个（`reviews` 自生效日起在 `merges` 非空或预算单位为 `批` 时必填，见表下“新键的生效”） | `criteria_progress`、`criteria_others`、`baseline`、`denominators`、`batches`、`review_limits`、`budget_used`、`budget_prs`、`gate_runs_used`、`reviews`、`defers` | [批次记录](../../templates/batch-record.md) |
| `single` | S 级任务的单份记录：开工与关闭合成一份（[ADR-0083](../decisions/0083-koine-single-record.md)，见 [单份记录](#单份记录)） | `task`、`baseline`、`frozen`、`batch`、`criteria_checked`，加 `closes`（自生效日起另加 `budget_used`、`result`；`reviews` 同批次记录） | `denominators`、`context`、`absorbs`、`rejects`、`defers`、`criteria_progress`、`criteria_others`、`budget_used`、`budget_prs`、`gate_runs_used`、`reviews`、`result` | [单份记录](../../templates/single-record.md) |
| `plan-change` | 计划变更、拆分与重新实例化 | 改动任务行时 `tasks`（见表下） | `criteria_reopened`（见表下）、`baseline`、`denominators`、`batches`、`review_limits`、`criteria_others`、`absorbs`、`defers`、`reviews` | [计划变更记录](../../templates/plan-change-record.md) |
| `owner-pause` | 负责人暂停（TS-18） | `tasks` | — | [计划变更记录](../../templates/plan-change-record.md) |
| `founding` | 立项 | `projects` | — | — |
| `instantiation` | 阶段实例化 | `projects` | — | — |
| `checkpoint` | 版本检查点 | `tag`、`commit` | — | — |
| `sample` | 样件的下单、到货与开箱 | `sample`、`event` | — | — |
| `maintenance` | 维护记录，只在 maintenance 目录 | — | — | — |
| `review` | 审查，含规格审查 | — | `baseline` | [规格审查](../../templates/krepi-spec-review.md) |
| `reply` | 对其他会话的答复 | — | — | — |
| `directive` | 负责人的临时指令 | — | — | — |
| `step` | 步骤记录 | `task` | — | [步骤记录](../../templates/step-record.md) |
| `integration` | 联合验收记录 | `tasks` | — | [联合验收](../../templates/integration-record.md) |

计划变更记录改动任务或里程碑的任务行（改写、新增、拆分、取消或改号）时写 `tasks`，列出全部改动的编号；只改计划的其他部分（如交付计划的规则与标签）、不改任务行时不写。检查脚本不能判断记录是否改了任务行，只核对写出的编号；负责人暂停总要写 `tasks`（负责人 2026-11-12 的决定，见 [维护记录](../../progress/history/maintenance/2026-11-12-record-metadata-relax.md)）。计划变更属于某个任务时写 `task`（主任务）：改了任务行的，`task` 须是 `tasks` 中的一项；只改该任务开工记录冻结的表、不写 `tasks` 的，可以单独写 `task`；项目会话做的阶段级、跨任务的计划变更不写 `task`（负责人 2026-12-04 定，OD-D240 第 4 题；[ADR-0081](../decisions/0081-koine-record-fields.md) 决策 5）。

**本记录所在的 PR 是否计入预算**（[ADR-0081](../decisions/0081-koine-record-fields.md) 决策 3）由预算单位与记录种类推出，不设键：预算单位为 `批` 的任务，加入它的批次、关闭或停止记录，或做了本批工作的决定记录的 PR 就是这一批，计入预算；单位为 `PR` 或 `atlas/ 的 PR` 的，记录 PR 不另计（读法表 TS-03 末句）。开工记录、计划变更与只记录负责人决定的决定记录的 PR 不计（TS-03）。

计划变更改写已勾选判据的文字、使它们按新文字重开时写 `criteria_reopened`：列表，每项是流式映射 `{task: <tasks 中的一个任务>, after_batch: <变更之前该任务最后一批的批号>, criteria: [Dn, …]}`。批号决定先后，同一天的记录也能排序。检查脚本核对：该任务有 `after_batch` 那一批的记录；所列判据曾由该任务批号不大于 `after_batch` 的记录勾选；该任务有关闭记录时，所列判据都已由批号更大的记录重新勾选。检查脚本不能判断计划变更是否改写了已勾选判据，也不核对 `after_batch` 是否为变更之前的最后一批，不读状态页，只核对写出的项；漏写的项与状态页的勾选在审阅中核对。重开的判据在状态页改为未勾选，直到后面的记录重新勾选（各交付计划的护栏 10；负责人 2026-11-15 的决定，见 [维护记录](../../progress/history/maintenance/2026-11-15-reopened-criteria.md)）。项目切换到台账之后，重开由对账器从计划变更记录推出（ADR-0076 决策 1），状态页是指向页、不再改；本键的写法与核对照旧（[ADR-0080](../decisions/0080-koine-ledger-rules.md) 决策 27）。

各种类共用的键：

| 键 | 值 |
| --- | --- |
| `kind` | 必填 |
| `date` | 必填；记录日期，等于文件名的日期 |
| `date_end` | 跨天的记录的最后一天，晚于 `date` |
| `task` | 主任务或里程碑；计划变更的写法见表上 |
| `tasks` | 记录改动的其他任务或里程碑 |
| `prs` | 实现仓库的 PR，以及加入本记录的 PR 以外的 koine PR；可含不计入预算的 PR（计入的见 `budget_prs`）。正文中其余的 PR 是提及：提及的 PR 是正文引用减去字段值（[ADR-0081](../decisions/0081-koine-record-fields.md) 决策 4） |
| `merges` | 实现仓库的合并提交 |
| `artifacts` | 本批产生或改动的文件，限正文点名、且本批的合并提交（或本记录所在的 PR）确实改动了的：其中的组件文件、提案与数据文件必列，其余的（如规则页、计划、模板、代码与数据目录的 README）可列，不列不算缺（负责人 2026-12-10 定，OD-D414，[维护记录](../../progress/history/maintenance/2026-12-10-artifacts-optional-files.md)）；关闭记录另列按判据冻结了 SHA-256 的文件；开工记录只列分母清单冻结的文件（[口径的统一](../../progress/history/maintenance/2026-11-13-artifacts-definition.md)）；条目数与 SHA-256 的声明写在 `artifact_rows`、`artifact_sha256` |
| `adrs` | 本次工作引入或采纳的 ADR，只引用的不列；正文中其余的 ADR 是提及 |
| `findings` | 本记录登记的发现；已合并的记录追加一节时，本键与 `resolves` 都可在末尾增项（见表下“追加的一节”） |
| `resolves` | 本记录解决的发现与负责人决定项 |
| `artifact_rows` | 流式映射：koine 仓库内的数据文件路径到数据行数（不含表头，整数）；路径须在 `artifacts` 中；其他仓库的产物、收据与项目组工件目录中的文件照旧写在正文，缺键不读作没有收据（负责人 2026-12-04 定，OD-D241 第 1 题；[ADR-0081](../decisions/0081-koine-record-fields.md) 决策 13） |
| `artifact_sha256` | 流式映射：同上的路径到整个文件的 SHA-256（64 位小写十六进制）；门在该记录合并时的文件上核对 |
| `answers` | 本记录所据的负责人回答：回答号的列表，转录的与签名的都列，按作答先后；有则写（[回答与命令的引用](#回答与命令的引用)；[ADR-0081](../decisions/0081-koine-record-fields.md) 决策 18） |
| `commands` | 促成本记录或这一批的推进命令：命令编号的列表，按签发先后；有则写（同上） |

各种类另有的键：

| 键 | 种类 | 值 |
| --- | --- | --- |
| `baseline` | `start`、`batch`、`close`、`stop`、`decision`、`plan-change`、`review`、`single` | 提交引用的列表：开工记录与单份记录固定的提交（必填）；其余种类为这一批的读数、改动或审查所据的提交，有则写 |
| `frozen` | `single` | 提交引用：单份记录的冻结一节所在、开工获准时的那个提交（必填）；自它起冻结一节、开工一侧的键与冻结的数据文件都不改，门在合并时比对（[ADR-0083](../decisions/0083-koine-single-record.md) 决策 3、6） |
| `denominators` | `start`、`batch`、`close`、`stop`、`decision`、`plan-change`、`single` | 流式映射：计数型判据的键到冻结的条目数（正整数）。开工记录与单份记录写开工时冻结的；开工之后才冻结或追加冻结的（规格 PR 中冻结、预留行追加的条目）写在冻结它的那一批的记录（负责人 2026-12-04 定，OD-D241 第 4 题）；计划变更改分母时写变更之后的（只指开工记录冻结之后），键为本记录 `task` 的判据键，其他任务的写判据引用（判据引用作键要改抽取器的核对，登记 DD-205、承接 `koine/0.3/A02/T00`，自该修复合并起认，此前照旧写在正文的迁移对照）；宣称的分母取最近一份写了它的记录（[ADR-0081](../decisions/0081-koine-record-fields.md) 决策 7） |
| `context` | `start`、`single` | 开工前要读、切片必读层不给出的文件或节（上下文条目）的列表，至多 20 项；没有可列的不写，写法见 [开工记录](#开工记录) |
| `batches` | `start`、`batch`、`stop`、`decision`、`plan-change` | 流式映射：批号到该批预计勾选的判据键列表；计划不勾判据的批写 `[]`，余量与备用的批不列，批数未定时写预计的最少批数；开工记录自生效日起必填，之后的记录可写此后尚未合并的批，以最近合并的一份为准（[ADR-0081](../decisions/0081-koine-record-fields.md) 决策 15）；其后的批漏勾了判据的，照下面两条读，不必为此重写。停止批（停止记录之后没有同一批号的批次或关闭记录）：没有勾上的由下一批接着勾，之后各批依次后移一批（负责人 2026-12-21 定，OD-D637，0.3 的 DD-411）。普通批：没有勾上、也没有列在之后任何一批的，并进下一批（没有下一批的自成一批），其余各批不动。一批勾上了哪几条，只算下一批的批次、关闭或停止记录合并之前合并的记录，其中的决定记录不论写哪个批号都算；只有决定记录或没有记录的批号按普通批读。停止之后没有照后移的计划做的，在记录里重写 `batches`；重写时不再列已经用过的批号（只有决定记录的也算；停止之后照原批号接着做的除外），没有勾上的写进以后的批（普通批与算到哪里为设计定，`koine/0.4/A01/T01`，0.3 的 DD-459） |
| `review_limits` | `start`、`batch`、`stop`、`decision`、`plan-change` | 流式映射：批号到该批至多几轮审查（正整数），如 `{1: 3, 2: 2}`；有则写，不写就不判；之后的记录可以改写，以最近合并的一份为准；怎样算见表下的“审查轮数的上限”（设计定，`koine/0.4/A01/T01`，0.3 的 DD-232） |
| `batch` | `batch`、`close`、`stop`、`decision`、`single` | 批次号，从 1 起的整数；单份记录恒为 1 |
| `criteria_checked` | `start`、`batch`、`close`、`stop`、`decision`、`single` | 本批勾选的判据键列表，与判据行一致；单份记录列全部判据；开工记录列开工时已满足的判据，读作第 0 批，没有判据行（[ADR-0081](../decisions/0081-koine-record-fields.md) 决策 8） |
| `criteria_unchecked` | `batch`、`close`、`stop`、`decision` | “本批未勾选（第 n 次）”中的 n |
| `criteria_progress` | `batch`、`close`、`stop`、`decision`、`single` | 流式映射：计数型判据的键到“已处置数/分母”，带双引号；其他任务的计数以判据引用作键，自 DD-205 的修复合并起认，此前写在正文（[ADR-0081](../decisions/0081-koine-record-fields.md) 决策 9） |
| `criteria_others` | `batch`、`close`、`stop`、`decision`、`plan-change`、`single` | 本记录勾选的其他任务的判据（判据引用的列表）；生效日之前只在正文的勾选按差异清单回填时，没有 `task` 的计划变更也可写（[ADR-0081](../decisions/0081-koine-record-fields.md) 决策 9、27） |
| `closes` | `close`、`single` | `true` |
| `result` | `close`、`single` | `PASS`、`FAILED` 或 `QUALIFIED`：关闭时的验证结果，NOT RUN 不能关闭（TS-11）；自生效日起必填（[ADR-0081](../decisions/0081-koine-record-fields.md) 决策 17） |
| `budget_used` | `batch`、`close`、`stop`、`decision`、`single` | 这一批之后该任务已用的预算量（整数），单位即任务行预算格首子句的预算单位；批次、关闭记录与单份记录自生效日起必填，停止与决定记录有则写；任务的用量取最近一份写了它的记录；已关闭的任务不回填（[ADR-0081](../decisions/0081-koine-record-fields.md) 决策 10） |
| `budget_prs` | 同上 | 这一批计入预算的各仓库 PR（PR 引用的列表，可含计入的 koine、ktema 的 PR）；本记录所在的 PR 由预算单位推出、不列；不是 PR 的提交不列；不核对项数等于 `budget_used`；已关闭的任务不回填（[ADR-0081](../decisions/0081-koine-record-fields.md) 决策 11） |
| `gate_runs_used` | 同上 | 这一批之后该任务已用的完整门次数（整数），有则写，只用于预算格写了完整门上限的任务（负责人 2026-12-04 定，OD-D241 第 2 题） |
| `reviews` | `start`、`batch`、`close`、`stop`、`decision`、`plan-change`、`single` | 列表，每份审查报告一项，写了就不能为空，流式映射，`role` 为值类型“审查角色”、`verdict` 为“审查结论”；写法见表下“审查”；自生效日起批次、关闭记录与单份记录一律必填，停止与决定记录在 `merges` 非空或预算单位为 `批` 时必填，开工与计划变更记录有则写（[ADR-0081](../decisions/0081-koine-record-fields.md) 决策 16，何时必填照表下“新键的生效”，OD-D257 第 3 题） |
| `absorbs` | `start`、`plan-change`、`single` | 完整纳入（ABSORBED）的发现编号列表；理由写在正文；部分处置、知悉、不触发的不写键（[ADR-0081](../decisions/0081-koine-record-fields.md) 决策 14） |
| `rejects` | `start`、`single` | 开工时拒绝的发现编号列表；理由写在正文；计划变更中的“不纳入”是改归，不写本键 |
| `defers` | `start`、`batch`、`close`、`decision`、`plan-change`、`single` | 延后（DEFERRED）的发现编号列表；触发条件写在正文 |
| `criteria_reopened` | `plan-change` | 列表，每项是流式映射 `{task, after_batch, criteria}`，写法与核对见 [历史记录](#历史记录) 表下 |
| `projects` | `founding`、`instantiation` | 项目键列表 |
| `tag` | `checkpoint` | 标签引用 |
| `commit` | `checkpoint` | 提交引用 |
| `sample` | `sample` | 样件的型号，带双引号 |
| `event` | `sample` | `ordered`、`arrived` 或 `unboxed` |

**审查**（`reviews`，负责人 2026-12-04 定，OD-D240 第 1–3 题，轮结论 2026-12-05 定，OD-D246；[ADR-0081](../decisions/0081-koine-record-fields.md) 决策 16）。每份审查报告一项：`round`（轮次，整数）、`role`（值类型“审查角色”：`review` 或 `verify`）、可选的 `lens`（视角名；保留值 `recheck` 标出合成本轮结论的复核者）、`commit`（所看的提交，写“仓库键@提交”；审未提交的草稿时不写，改写 `draft_sha256`，即所看草稿的 SHA-256；所看的本地提交在首次推送前被压缩、不在远端历史中的，仍写所看的那个提交（远端可能取不到），压缩后进入远端历史的提交写在正文）、`verdict`（值类型“审查结论”：`pass`、`changes` 或 `fail`）、`sha256`（该份报告的 SHA-256；一份报告由几个文件组成时写其 `SHA256SUMS` 的）与可选的 `pr`（所审的 PR，轮次按 PR 计时写）。每个视角一项，不另写合成项。轮结论只有一个来源：一轮有复核者（合成者）时取它那一项（`lens: recheck`）；没有的取该轮 `role: review` 各项中最严的（`fail` 严于 `changes`，`changes` 严于 `pass`）；都不含 `verify` 项。复核（确认改正）写 `role: verify`，`round` 同所确认的那一轮，不计入轮数上限；改正是否确认看同轮的 `verify` 项。kyto 评审分级中的“另加 1 次复核”审修订后的整个 head、会提新意见，不是确认改正：写 `role: review`（[ADR-0084](../decisions/0084-koine-agent-model-effort.md) 决策 4）；`lens` 借用保留值 `recheck`，`round` 同末轮，那一轮的结论取它，不另算一轮（kyto 的[先例](../../progress/history/kyto/2026-12-10-e00-t01-stop.md)）。台账的批内阶段照旧记 `verifying`（[批内阶段](#批内阶段)）。何时必填照下文“新键的生效”（OD-D257 第 3 题）：自生效日起批次、关闭记录与单份记录一律必填，停止与决定记录在 `merges` 非空或预算单位为 `批` 时必填，开工与计划变更记录有则写；写了就不能为空列表。写哪些报告：这一批合并的、经过审查的 PR 的报告都写；记录所在的 PR 自身的审查，预算单位为 `批` 时也写，单位为 `PR` 或 `atlas/ 的 PR` 时有则写、写时带 `pr`（同“本记录所在的 PR 是否计入预算”一段）。不记代理数；审查的时长、单点变异的杀死与存活数写在正文。`review` 种类的记录不写本键。各项目结论与角色的对照见 [ADR-0081](../decisions/0081-koine-record-fields.md) 附表 A。

**审查轮数的上限**（`review_limits`）。把本项目评审分级或任务行所定的“至多几轮”抄一份给“下一步”函数读：

- **怎样算。** 台账里这一批最近一次写的审查轮号（`batch.phase` 的 `round`）大于上限，即开始了第“上限＋1”轮，“下一步”就给“写停止记录”（[TS-07](task-scoping.md#开工与执行)）；最后一轮与其后的改正、核对不算用完。到了等批准、可以合并、写记录，或任务的判据都已生效，不再叫停。比的是轮号，不数 `reviews` 的项数；`role: verify` 与合成本轮结论的 `lens: recheck` 都不加轮，轮号同所确认的那一轮。
- **只管交付物所在的 PR 的审查。** 实现仓库的 PR 与交付物本身在 koine 的 PR（规则页、比较提案、规格稿）都算；记录 PR、开工记录、计划变更，与只记录负责人决定的 ADR PR，它们自己的审查不在内。一批有几个这样的 PR 的，各从第 1 轮编，不相加，写其中最大的上限；级别较低的 PR 超了自己的上限，由会话与审查者看。一个 PR 分几部分按不同级审、轮号连着编的，写各级上限之和，或不写。
- **后来有变。** 以最近合并的一份为准，整份替换：要写，就把后面各批的一并写上。停止批使各批后移时，上限跟着后移（下一批取停止批的），之后的记录照后移的计划重写 `batches`，也不必再写上限；重写的 `batches` 没有照停止后移的，或批号另有变动的，上限一并重写。停止之后在下一批接着审同一个 PR：轮号接着编的不用改；从第 1 轮重编的，停止记录或续做的记录把那一批写成剩下的轮数。停止批原定不勾判据（`[]`）或没有列在 `batches` 里的，各批不后移，下一批的上限要写。
- **只是提示。** 不拒绝写入。负责人准了加轮的，把新数写进带 `task` 的计划变更记录。那份记录合并之前，审查中的这一批仍显示“写停止记录”。审查还没过时不写进决定记录：它带批号，合并后这一批会被读作已做完（0.4 的 DD-565，修好之前照此）。
- **单份记录不写**，S 级不判。

**追加的一节**（ADR-0080 决策 4；[ADR-0081](../decisions/0081-koine-record-fields.md) 决策 19）。已合并的记录（如每周运行记录）后来追加一节时，正文只在末尾加一节，原有各行不动；`findings`、`resolves` 这类列表键只在末尾加项，不删、不改次序；标量键不改。追加的值以追加 PR 的合并提交确认，追加不触发新的必填。每周运行记录追加之后将超过 16 KiB 时，另开一份以该次查看日期命名的记录，范围写“接上一份”。

**新键的生效**（任务行 `koine/0.3/G00/T01` D4；[ADR-0081](../decisions/0081-koine-record-fields.md) 决策 26、27）。上面两张键表中由 ADR-0081 新设或扩大种类的键，标“自生效日起必填”的，对文件名日期不早于生效日（`koine/0.3/A00/T02` 最后一个 PR 合并日的次日，即 `atlas/extractor/spec-gate.ts` 中的常量 `SPEC_GATE_FROM`）的记录，在新增或改动时由门核对（`atlas/extractor/record-gate.ts`，A00/T02 D2）；其中 `reviews` 照 OD-D257 第 3 题读：批次、关闭记录与单份记录一律必填（单份记录照 [ADR-0083](../decisions/0083-koine-single-record.md) 决策 2），停止与决定记录在 `merges` 非空或任务行预算格首子句的单位为 `批` 时必填（任务所在的计划页还在过渡常量 `UNMIGRATED_PAGES` 中，或不是该项目当前阶段的计划页时不读单位，只看 `merges`：`koine@6034a4e4:atlas/extractor/record-gate.ts:249–254` 照 `structureOnly` 判，`koine@6034a4e4:atlas/extractor/spec-gate.ts:102–104`、`:258–263`）；此前有则写，现行检查（含 `koine/0.3/A01/T00` 移进抽取器的部分）对新键只核对它是键表中的键，已有键（如 `baseline`、`denominators`、`criteria_checked`）照旧核对值的形状。更早的带头记录由 `koine/0.3/C00/T00`–`koine/0.3/C00/T04` 按差异清单只回填头、不改正文，冻结项目 kyma 与 maintenance 目录中的随 koine 一批；已关闭的任务不回填 `budget_used`、`budget_prs`。回填的旧记录不产生新宣称，生效日之前只在正文的判据勾选除外：它回填进头的 PR 合并时由对账器确认，可以晚于导入（负责人 2026-12-04 定，OD-D241 第 3 题，经 OD-D243 落实）。

`answers` 的写法与 `commands` 一键自 [ADR-0122](../decisions/0122-koine-signed-references.md) 合并日的次日起用，有则写，已写成的记录不补；怎样核对见 [回答与命令的引用](#回答与命令的引用)。

**体量**（TS-19，[ADR-0073](../decisions/0073-koine-record-size.md) 决策 1–4）。文件名日期不早于 `SIZE_FROM` 的记录按整个文件的字节数（UTF-8，含 YAML 头）核对：超过 8 KiB（8,192）给警告，超过 16 KiB（16,384）是错误；更早的记录不核对、不改写。日期都按 America/Los_Angeles（上文日期一行）。警告（抽取器的 info 级诊断 `record-size`）只出现在抽取器的输出与 CI 日志中，不挡合并。写法：

- 每条判据写一行结论与证据链接（PR、合并提交、收据路径）；逐提交的表、CI 运行编号、标签与时刻留在 PR 与 CI，记录链接 PR。
- 长表与冻结的清单，包括分母清单、逐项的盘点与处置明细、逐条的读法与停止条件，写成 `progress/data/<阶段>/` 下的 TSV、登进该目录的 README，记录写路径、条目数与 SHA-256；数据文件不是记录，不计入。
- 例外：判据、规则页、交付计划、阶段计划或开工记录冻结的读法要求写进记录的项（如运行编号与用时），照写，作该条的一行证据；要求写进记录的长表写成上一条的数据文件、由记录链接，即算照写。
- 单份记录分节计（[ADR-0083](../decisions/0083-koine-single-record.md) 决策 17，对单份记录修订 ADR-0073 决策 1）：冻结一节（从它的标题起，到下一个同级标题之前）与其余部分（YAML 头、判据行与其余标题计入这一部分）各计，各自超过 8 KiB 给警告、超过 16 KiB 是错误。kalyx、kosmo、kyto 精简规则中的上限对单份记录怎样计，见 ADR-0083 决策 16；kamp、krino、kyklo 的精简规则同 kalyx（[kamp 交付计划](../../plans/kamp.md#精简规则)；[ADR-0116](../decisions/0116-kamp-project.md) 决策 1；[krino 交付计划](../../plans/krino.md#精简规则)；[ADR-0087](../decisions/0087-krino-project.md) 决策 34；[kyklo 交付计划](../../plans/kyklo.md#精简规则)；[ADR-0126](../decisions/0126-kyklo-project.md) 决策 1）。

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

- **本仓库的文件。** 仓库内路径，含 `atlas/` 下的文件，不以 `/` 开头、不含 `..`；文件须存在，照 [引用的写法](#引用的写法) 中“须存在的读法”按最后改动这份记录 `context` 等三个键的提交判断，迁入归档目录的按原路径认（[归档目录](documents.md#归档目录)）。不写成 `koine@提交:路径`：开工时本仓库的提交已在 `baseline` 中；只有写行号时写 `koine@提交:路径:行`（下一条）。项目组工件目录中的本机文件不在任何仓库中，不列，照旧在正文写行内路径（[链接的目标](documents.md#链接的目标)）。
- **其他仓库的文件。** `仓库@提交:路径`，`仓库@提交` 须恰是 `baseline` 中的一项：提交只写在 `baseline` 与正文的“基线”一条。检查不核对文件是否存在。
- **锚点与行号。** 路径之后可以写 `#` 与锚点：GitHub 由 Markdown 标题生成的锚点，与正文链接的 `#` 部分相同，只用于 `.md` 文件，检查不核对它存在。含中文的条目整项加双引号。也可以不写锚点而写行号 `:行` 或行段 `:起–止`（含 `–` 的条目整项加双引号），锚点与行号不同时写：其他仓库的条目写在 `仓库@提交:路径` 之后；本仓库的条目写作 `koine@提交:路径:行`，`koine@提交`（转移改名之前的提交写 `casxi-build@提交`）须恰是 `baseline` 中的一项，文件须存在（读法同上一条）。抽取器与切片读得出行段（0.2 的 DD-145）：写了行段的条目在切片中展开为所钉提交上的那几行，该提交上文件的行数不足时列为指针（[ADR-0070](../decisions/0070-koine-line-citations.md) 决策 4，修订 ADR-0056 决策 2、3）。
- **多少。** 至多 20 项，不重复；大的 Markdown 文件写要读的节，不写整份。要读的字节由切片报告。
- **行段的写法。** 大的非 Markdown 文件（源码、CI 工作流、配置等）写行段，不整份列出；`progress/data/` 下要整份读的冻结表照分母清单一节整份列出。只是建议，不核对（负责人 2026-12-04 定，OD-D239 第 1 题；[ADR-0081](../decisions/0081-koine-record-fields.md) 决策 23）。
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

**开工记录合并之后的计划变更。** 扩大分母、增减或改写判据的计划变更（TS-06）不改已合并的开工记录的 YAML 头，`denominators` 照开工时冻结的值；原有正文也不改写，正文末尾可以追加一节、链接迁移对照，这不算改写。变更后的分母与冻结判定的读法只写在 TS-06 所说的迁移对照，判定以它为准，变更之后的分母另写进该次计划变更记录的 `denominators`（[ADR-0081](../decisions/0081-koine-record-fields.md) 决策 7）：各项目都为该次计划变更记录（[读法表](task-scoping.md#读法表) 的 TS-06 一行）；krepi 在 [旧编号对照](../../plans/krepi-id-migration.md) 退役（[ADR-0071](../decisions/0071-koine-krepi-ledger-retirement.md)）之前的变更为对照表中该次的一节，照旧。预留行的分母按同一行 krepi、koine 两格在开工记录中追加冻结，不是计划变更，不在此列；与开工记录同一个 PR 的计划变更照同一行各格写。依据与 krepi 先例的读法见 [ADR-0060](../decisions/0060-koine-process-rules.md) 决策 3、4。

### 批次记录

判据行（TS-09）：批次、关闭、停止与决策记录，以及单份记录，在 YAML 头之后空一行，第一行写“本批勾选：Dk”（多条用“、”分隔，连续的可写作“D1–D3”）或“本批未勾选（第 n 次）”，之后空一行再写标题。`criteria_checked` 列出同样的判据键，或 `criteria_unchecked` 写同一个 n；检查脚本核对两者一致。ADR-0042 之前写成的记录由回填把判据行移到 YAML 头之后，文字不变；文件名日期早于 `REQUIRED_FROM` 的记录中两种旧写法照旧有效：判据行写作旧式的“本批未勾选判据”，YAML 头写 `criteria_unchecked`（该任务连续未勾选的批数）；停止记录没有判据行、只在页首条目写“已勾选判据：无”，YAML 头同样写 `criteria_unchecked`，YAML 头之后空一行就是标题，检查脚本以这一条目代替判据行（负责人 2026-11-12 的决定，见 [维护记录](../../progress/history/maintenance/2026-11-12-record-metadata-relax.md)）。之后写的记录照常写判据行。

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

这一批有签名的命令或据以写成的负责人回答时，头里另有 `commands` 与 `answers` 两行，样例见 [回答与命令的引用](#回答与命令的引用)。

### 单份记录

规模为 S 的任务开工与关闭合成一份记录，`kind: single`，用 [单份记录模板](../../templates/single-record.md)（[ADR-0083](../decisions/0083-koine-single-record.md)，目标全集 S05）。M、L 级任务照旧写开工、批次与关闭记录。

- **适用**：自生效日 2026-12-20（`atlas/shared/single.ts` 的 `SINGLE_FROM`）起、且 [台账生效表](tracking.md#台账生效表) 中该项目为“台账”时（决策 13、20）；不是“台账”的项目（含尚未切换、影子期与“已回退”）照旧写两份。生效日照决策 20 原是 `koine/0.3/A03/T00` 最后一个 PR（koine#1411，2026-12-20 合并）合并日的次日，这一次由负责人改为合并当日，不是次日（2026-12-20 定，OD-D618，[维护记录](../../progress/history/maintenance/2026-12-20-single-from-od-d618.md)）；同日开工的 `koine/0.3/C01/T03` 作例外，照旧写开工与关闭两份（OD-D619）。开工时任务行已要求 koine 的提案或 ADR 先于实现 PR 合入 main 的决策任务不写单份记录，开工就写开工记录（决策 10）。生效日之前已开工的照旧写完两份。
- **冻结与草稿 PR**（决策 3、6、7、8）：开工时在 koine 开一个草稿 PR，只放冻结一节（照开工记录模板的各项）；开工审查可以对其中的提交或未提交的草稿做；改入之后开工获准时的提交即 `frozen`，写进草稿 PR 正文。自 `frozen` 起，冻结一节的正文、开工一侧的键（`baseline`、`denominators`、`context`、`absorbs`、`rejects`、`defers`）与冻结的数据文件（列进 `artifacts` 与 `artifact_sha256`）都不改，门在合并时比对；值事后要更正的，在第二节写更正。草稿阶段门只查开工一侧，改为可审之后查 `frozen` 与关闭一侧的必填键。实现 PR 合并之后，在同一 PR 补完第二节（照批次记录模板）、改为可审，用合并提交合并，不压缩。规则变了时把 main 合进草稿 PR、重跑检查。
- **日期与文件名**：文件名 `<日期>-<任务短名>-single.md`，日期是冻结日，从冻结到合并不改名；第二节写成之日与它不同时写 `date_end`（America/Los_Angeles）。
- **宣称**（决策 4、5）：草稿 PR 开出时提出待证的开工；第 1 批的开批守卫免去“开工已生效”（待证即可）与“上一份记录已合并”；合入 main 时开工、勾选与 COMPLETE 一起生效；合并时开工守卫只再核验收依赖，不再核活动位。
- **审查**（决策 6）：开工审查与记录审查在同一个草稿 PR 上时，轮次连续编，开工审查在前，正文写明哪几轮是开工审查；负责人的批准不写进 `reviews`，写在第二节。各项目的开工审查放在哪里，见 [读法表](task-scoping.md#读法表) TS-06 各格。
- **转为两份写法**（决策 9）：合并之前要写单份记录以外的记录（停止、负责人决定、第二个 PR 的批次记录、开工之后的计划变更）时，把冻结一节原样改为开工记录先合并：只改 `kind`（`start`）、标题与文件名（`-start`），删去 `frozen`，另加 `batches`（冻结一节“预算与停止条件”写了批次划分的取所写，没写的取批 1 = 全部判据；开工记录自 [ADR-0081](../decisions/0081-koine-record-fields.md) 的生效日起必填它，单份记录的头中没有；负责人 2026-12-19 定另加，OD-D617，补决策 9 所列的改动；取值 2026-12-20 定，OD-D627；[维护记录](../../progress/history/maintenance/2026-12-20-single-conversion-batches.md)）；冻结一节的文字除“基线”一条加冻结的提交外不改，开工审查继续有效；之后照两份写法。`kind: review` 的记录不触发转换。项目回退到“已回退”时，在途的草稿 PR 同样转换。
- **开工时的计划变更**（决策 12）：另写计划变更记录，另开 PR、经负责人批准，先于草稿 PR 合并；冻结一节的 `baseline` 不早于它的合并提交。
- **实现就是 koine PR 的**（决策 11）：只改仓库根的，实现与单份记录同一个草稿 PR；改 `atlas/` 的，记录另开。
- **读法**（决策 14、15）：只有冻结一节、仍是草稿的 PR 不算“开着的 koine 记录 PR”；任务行中“写入关闭记录”读作第二节起，“开工记录冻结”“开工记录选定”读作冻结一节。

### 回答与命令的引用

负责人的回答与签名的命令在记录中怎样引用（[ADR-0122](../decisions/0122-koine-signed-references.md)）。两个键都写在 YAML 头，有则写，不是必填：

```yaml
answers: [krepi-544, krepi-20270115T083012Z]
commands: [cmd-20270115T081500Z-1a2b3c4d]
```

- **回答号的形状。** 项目键、`-`、该项目的序列。
  - 转录的回答（会话写成 [回答文件](#负责人的回答文件) 的）照各项目原有的序列：krepi、kyto、krino 是数字，如 `krepi-544`；其余项目是 UTC 时刻，写到分或写到秒都可，如 `koine-20261224T0435Z`、`koine-20261224T043638Z`。koine 在 OD-D531 之前的作答没有这样的号，不列进 `answers`，照旧引决定编号。
  - 签名的回答（负责人在站点上以通行密钥作的）不分项目，一律是 UTC 时刻到秒，如 `krepi-20270115T083012Z`。取那条回答命令的签发时刻，由程序给，不占各项目的数字序列。同一项目同一秒到了第二份的，验签器拒绝后到的一份，请负责人重签。
- **命令编号的形状。** `cmd-`、签发的 UTC 时刻到秒、`-`、整条命令的 SHA-256（即签名的挑战，[ADR-0072](../decisions/0072-koine-atlas-control-console.md) 决策 9）的前 8 位小写十六进制。编号由命令自己算得出，不用分配：同一条命令重发，编号不变，台账只记一次；编号相同而 SHA-256 不同的，验签器拒绝后到的一条。
- **`answers` 列哪些。** 这份记录的内容以负责人的哪几次回答为依据，就列哪几个回答号：转录的、签名的，登了决定编号的、没有登的，都列；一次作答只列一次。一个决定分几轮问完的，几轮都列。不列的有两种：只讲代理数与档位的回答，它记在 `batch.open` 的 `note`（[跟踪约定](tracking.md#一次工作的记录流程) 的“开工与开批问代理数与档位”一条；同一次作答里还有别的题是本记录所据的，或记录改动的内容正是以它为据的，如把它写进交付计划的计划变更，照列）；批准合并本记录所在 PR 的回答，它在记录写成之后才有。
- **`commands` 列哪些。** 只列促成这份记录或这一批的推进命令，照命令的动作。推进命令有两种：`advance`（[ADR-0076](../decisions/0076-koine-ledger-task-board.md) 决策 18）与派工 `dispatch`；派工只有“开工”一个动作，引法同“开工”的 `advance`：
  - 开工记录列“开工”，批次记录列“开第 k 批”，关闭记录列最后一批的“开第 k 批”与“写关闭记录”，单份记录三种都列。
  - 停止记录列这一批的“开第 k 批”与“写停止记录”，做了本批工作的决定记录同批次记录；计划变更记录列“写计划变更”，阶段门的检查点记录列“核对阶段门”。
  - “告知各线”“解除阻塞与恢复”不促成记录，不列；撤销的、作废的、被拒的不列；消息、“先停一下”、“继续”、停止与重启不是推进命令，不列；签名的回答只写进 `answers`，不再写它的命令编号。
- **正文怎样写。** 转录的照旧写回答文件在项目组工件目录中的路径与完整的 SHA-256；签名的写所选项的原文与回答号，原文以台账中那一条为准，不另写路径与 SHA-256。
- **怎样写进头里。** `record new` 以 `--answers` 与 `--commands` 写（0.3 的 DD-539，`koine/0.4/A02/T00`），值以逗号分隔；单份记录在 `--complete` 时给。形状不对的，命令报用法错，不写文件。
- **怎样核对。** PR 上的作业 `extractor` 核对：“形状”一条与“`maintenance` 目录的记录不写 `commands`”由记录的门看；“命令”“回答”两条的其余各项由“台账引用”一步对照台账看，只看本次改动新加的编号；改了 `task` 的，`commands` 全部重看（代码见 [atlas/README.md](../../atlas/README.md#use)）。应接受与应拒绝的例子逐条列在 [用例表](../../progress/data/koine-0.4/g00-t00-reference-cases.tsv)。
  - 形状：每一项合上面的写法，项目键是 [项目键表](#项目键表) 首列的值（别的项目的回答也可以是依据），数字序列只用于 krepi、kyto、krino，时刻是真有的时刻；列表不为空，同一列表中不重复。列的先后、“开第 k 批”的 k 与记录的 `batch` 是否相同、动作与记录的种类是否相配，门不核，由审查看。
  - 命令：台账中有这个编号、验过签、没有撤销也没有作废的一条，种类是推进命令（`advance` 或 `dispatch`）；它的对象与本记录相符，有 `task` 的记录是同一个任务，没有 `task` 的是同一个项目。项目取记录所在的历史目录 `progress/history/<项目键>/`；`maintenance` 目录的记录不由推进命令促成，不写 `commands`。
  - 回答：krepi、kyto、krino 的 UTC 时刻回答号只会是签名的，台账中须有验过签的一条。其余项目只看形状分不出两种：台账中有签名的一条时照它读；没有时读作转录的，由审查核对回答文件在不在，正文所写的 SHA-256 是不是那个文件的。

## 研究、架构、治理与产品

`docs/research/`、`docs/architecture/`、`docs/governance/` 与 `docs/product/` 下的 Markdown，即 [类别表](documents.md#类别表) 中类别为 `research`、`architecture`、`governance` 与 `product` 的文件（[ADR-0057](../decisions/0057-koine-document-fields.md)）。`kind` 就是所在的类别键，检查核对两者相同。[冻结清单](documents.md#冻结清单) 中的文件不加 YAML 头，迁入归档目录之后按原路径判定，同样不加。研究按位置分三种：

| 研究 | 文件 | 项目与代码 |
| --- | --- | --- |
| 目标研究的域文档 | 下表七个目录中的文件 | 项目由目录给出，不写 `projects`；写 `codes` |
| 目标研究的共用约定页 | `docs/research/` 顶层以目录名加 `-foundations.md` 为名的文件，如 `krepi-target-foundations.md` | 项目由文件名给出，不写 `projects` 与 `codes` |
| 专题研究 | `docs/research/` 顶层的其他文件 | 写 `projects`，不写 `codes` |

| 目录 | 项目 | 代码表 |
| --- | --- | --- |
| `docs/research/krepi-target/` | `krepi` | [krepi 代码目录](../../plans/krepi-target-codes.md#代码目录) 一节 |
| `docs/research/kosmo-target/` | `kosmo` | [kosmo 目标全集](../../plans/kosmo-target-scope.md#代码目录) 的“代码目录”一节 |
| `docs/research/kyto-target/` | `kyto` | [kyto 目标全集](../../plans/kyto-target-scope.md#代码目录) 的“代码目录”一节 |
| `docs/research/kamp-target/` | `kamp` | [kamp 目标全集](../../plans/kamp-target-scope.md#代码目录) 的“代码目录”一节 |
| `docs/research/krino-target/` | `krino` | [krino 目标全集](../../plans/krino-target-scope.md#代码目录) 的“代码目录”一节 |
| `docs/research/kyklo-target/` | `kyklo` | [kyklo 目标全集](../../plans/kyklo-target-scope.md#代码目录) 的“代码目录”一节 |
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
- **提交。** 页首中 `@` 之后、可带反引号的 7–40 位十六进制是提交。其后紧跟 `:` 的是引文（`仓库@提交:路径`，可带行号），留在正文，不进 `baseline`；其余是快照提交（研究所据的实现或计划的状态，如“实现现状依据 `casxi-cas@d87d2bc5`”）。`baseline` 的提交号集合等于页首快照提交的集合；已有的页中写作 `main@` 的提交，仓库由正文的上下文定，检查只核对提交号（新写的照 [引用的写法](#引用的写法) 写仓库键）。
- **“候选研究”声明。** 保留，不设字段：它是写给读者的读法，机器可读的部分是生命周期，研究的默认值 `reference` 不写。
- **架构、治理与产品的页首行。** 提交、依据句、适用范围句、冻结横幅与产品页的页首条目都保留，不设字段。

### 代码

- **代码小节。** 正文（代码围栏之外）中以代码开头的二级或三级标题：代码是 1–2 个大写字母加 1–2 位数字（如 `KO01`、`C01`、`A1`、`X8`），其后是空格或行尾。一份域文档中的代码都以文件名第一个 `-` 之前的部分（大写）开头，如 `ko-objects-capabilities.md` 中是 `KO`，`x-cross-cutting.md` 中是 `X`。
- **与正文。** `codes` 与代码小节的代码相同、次序相同、不重复；另一组的代码（如 krepi 的研究中出现 kosmo 的 `C01`）是错误。
- **与代码表。** 有代码表的三组，`codes` 中的每个代码在本组的代码表中恰有一行，该行首格的链接指向本文件中这个代码的小节（锚点为解析层由标题生成的锚点）；代码表中链接到本文件的行，其代码都在 `codes` 中。CAS 的目标研究没有逐个代码的表，只与正文核对。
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

- **版本表的“配对与外部前提”列。** [krepi 交付计划](../../plans/krepi.md) 的阶段表、[kalyx 交付计划](../../plans/kalyx.md) 与 [kyto 交付计划](../../plans/kyto.md) 的版本表加这一列，与 [kosmo 交付计划](../../plans/kosmo.md#版本) 的同名列相同；[kamp 交付计划](../../plans/kamp.md#版本)、[krino 交付计划](../../plans/krino.md#版本) 与 [kyklo 交付计划](../../plans/kyklo.md#版本) 的版本表自立项起有这一列（[ADR-0116](../decisions/0116-kamp-project.md)、[ADR-0087](../decisions/0087-krino-project.md)、[ADR-0126](../decisions/0126-kyklo-project.md)）。子句以“；”分隔，每个子句只写一个其他项目的版本（如“kosmo 0.4”）、标签（如 kalyx 的 `v0.3.0`）或目标全集条目（如 kyto「HIL 的 CM5 板型」），以“与 … 配对”“锁定 …”“前提：…”“门在 … 之后”“… 期间”“… 后段”或“… 门前后”之一引出，后三种写时间位置（[两种时间位置的加入](../../progress/history/maintenance/2026-11-13-version-column-timing.md)）；没有时写“—”。三张表的这一列由 [维护记录](../../progress/history/maintenance/2026-11-13-version-table-relations.md) 回填，各子句的出处、采用的读法与 kosmo 一列的核对见该记录。
- **发现登记。** 列见 [T14](#t14-状态页发现登记与已处置)（末列由 [ADR-0056](../decisions/0056-koine-context-and-assignees.md) 加入）。状态的值见 [值类型](#值类型) 的“发现状态”：ABSORBED 指纳入某任务的开工记录，TRANSFERRED 指改归另一项目；来源写登记它的任务（及批次）或 PR；建议归属照旧写文字：建议、理由、拒绝与交负责人决定。处置过的行移到同列的“已处置”子表，不删；两张表中状态与所在的表一致，上表只有 OPEN，“已处置”只有其余四种，解除条件满足、负责人指定了承接任务的 DEFERRED 行移回上表（见“承接任务列”一条的“改归”，[ADR-0070](../decisions/0070-koine-line-citations.md) 决策 14、15）；改写之前已删去的行，负责人 2026-11-13 决定补回“已处置”子表（[补回记录](../../progress/history/maintenance/2026-11-13-disposed-findings-restore.md)）。“日期”一格是有效的 `YYYY-MM-DD`；日期不早于 `SEVERITY_FROM` 的行，“发现”一格以“（高）”或“（中）”开头；低级发现不登记（TS-08 的过渡做法，[ADR-0082](../decisions/0082-koine-findings-ledger.md) 决策 20，取代 [ADR-0073](../decisions/0073-koine-record-size.md) 决策 6、7；项目回退之后，恢复的页上切换期间登记的低级行照留，检查怎样认见“承接任务列”中“检查”一条）。项目切换到台账之后见 [发现](#发现)，切换之前照本条（[ADR-0080](../decisions/0080-koine-ledger-rules.md)、[ADR-0082](../decisions/0082-koine-findings-ledger.md)）。
- **承接任务列。** 写负责处置该条目的任务（ADR-0056 决策 7–12）：
  - 值的写法照 [T14](#t14-状态页发现登记与已处置) 的“承接任务”列（不写里程碑、区间与文字），切换之前可以写其他项目的任务；项目切换之后承接任务是台账中发现的属性，只写本项目的任务（[ADR-0082](../decisions/0082-koine-findings-ledger.md) 决策 6、22）。
  - 登记时“建议归属”指定了承接者的，同时写进本列；只作例句、写明不属于或交负责人决定的，写“—”。任务开工时拒绝一条，在同一 PR 中从本列删去自己，理由写在“建议归属”。处置之后行移到“已处置”子表，本列不改（下一条 (ii) 的 DEFERRED 行移回上表时除外）；处置它的任务由处置记录的 `resolves` 给出。
  - 改归（[ADR-0070](../decisions/0070-koine-line-citations.md) 决策 13、14）：(i) OPEN 的发现由登记它的 PR 与开工拒绝之外的 PR（另一任务、实例化或计划变更的 PR，含被指定的任务自己的 PR）改归时，本列写新的承接任务（可以是“—”），行留在上表、仍为 OPEN，“建议归属”末尾加一句写明新的承接任务与依据（OD 编号与改归它的记录的链接），不写 PR 号；(ii) “已处置”中 DEFERRED 的发现在解除条件满足、负责人指定承接任务时移回上表，状态改 OPEN，本列写指定的任务，“建议归属”末尾加“解除条件已满足：由 … 承接（OD 编号，记录的链接）；移回本表”，承接任务开工时照常纳入；指定的是预留行时，它照共用判据 SR 可执行（负责人 2026-11-28 定 (ii) 的写法，OD-D94）。
  - 预留行（阶段计划推进队列“预留”列为 `是` 的任务，见下文“推进队列的列与表前的计划变更”一条，[ADR-0079](../decisions/0079-koine-plan-page-columns.md) 决策 9；迁移之前的阶段为该阶段计划“SR：预留任务的规则”一条点名的任务）有归属它、尚未处置的条目，当且仅当本阶段状态页的发现登记中有一行状态为 OPEN、本列含它；不从“建议归属”的文字推断。这只是可执行的必要条件，依赖与 BLOCKED 照 TS-17。koine 0.1 自 ADR-0056 起按本列判定，krepi 0.1 自 `koine/0.1/C00/T02` 给它加列的那一批起，此前照 [ADR-0018](../decisions/0018-krepi-0.1-plan-change.md) 决策 6 的原读法。
  - 旧表头：`atlas/extractor/sources/stage-pages.ts` 的常量 `LEGACY_FINDING_HEADER` 只列已关闭的 kalyx 0.1 状态页，它新旧表头都认（ADR-0042 的六列，承接任务以完整编号写在“建议归属”中）；其他状态页（含以后新建的）只认新表头。
  - 检查（抽取器的 error 级诊断，`atlas/extractor/sources/stage-pages.ts`；`koine/0.3/A01/T01` 批 2 移自 `scripts/check_krepi_stages.py`）：两张表表头相同；状态与所在的表一致；“日期”一格的写法，以及 `SEVERITY_FROM` 起“发现”一格的分级前缀（ADR-0073；台账生效表中为“已回退”的项目，切换期间在台账中登记、台账中最后一次的级别为低的发现，在两张表中都不判，切换前登记的与回退之后在 git 上新登的照判：`koine/0.3/A04/T07` D3，0.3 的 DD-376）；本列的写法；本项目的编号有定义、没有取消。有新表头的页上，预留行与“下一步”核对：PLANNED 而没有 OPEN 的承接行的，不是“下一步”某项的首个编号；IN PROGRESS 的是；koine 的预留行有 OPEN 的承接行、依赖都 COMPLETE 时也是（它优先取得活动位；DD-190 的修复合并之前为 A 线的活动位）。
- **待负责人决定。** 未决的表（[T12](#t12-状态页待负责人决定未决)）与“已决定”子表（[T13](#t13-状态页已决定)）只在状态页的“待负责人决定”一节；决定之后在“已决定”子表加一行，不在导言中写一句话；例外是 koine 0.1–0.3 状态页导言之后的一段，列出 OD-D532 清理时删去与未登的号（[koine 交付计划](../../plans/koine.md#编号与文件) 中“已清的号”一条）。项目切换到台账之后见 [台账](#台账)，切换之前照本条（[ADR-0080](../decisions/0080-koine-ledger-rules.md)）。
- **状态行**（`koine/0.2/G01/T00` 的 D2，写法经各线征询，见其 [开工记录](../../progress/history/koine/2026-11-30-g01-t00-start.md#冻结判据)）。当前阶段状态页（[进度总览](../../progress/README.md) 各项目行的第一个链接）的里程碑表与任务表（认法见 [T08](#t08-状态页里程碑的状态行)、[T09](#t09-状态页任务的状态行)；项目切换到台账之后状态行退役，见 [台账](#台账)，切换之前照本条）：
  - 任务行的说明不写队列位次（“第 n 位”及其行段与并列写法，可带“队列”“推进队列”），次序以阶段计划的推进队列为准（TS-17）。
  - 里程碑行的工作状态与验证结果由该里程碑在阶段计划中的任务推出（没有状态行的任务按 PLANNED、NOT RUN 计）：任务都 PLANNED 为 PLANNED，都 COMPLETE 为 COMPLETE，其余 IN PROGRESS；验证结果在任务没有都 COMPLETE 时为 NOT RUN，都 COMPLETE 时有 FAILED 为 FAILED（只在 P 主线的性能实验否决候选时出现，同任务行“COMPLETE 要有限定范围的通过”的例外），否则有 QUALIFIED 为 QUALIFIED，否则 PASS。
  - 里程碑行的说明写作 `<名称>；<N> 个任务`，之后按 COMPLETE、IN PROGRESS、BLOCKED 的次序，对有任务处于该状态的各加一段 `；<任务集> <状态>`，PLANNED 不写；此外不写别的（检查点归属、链深、提交、计划变更的链接与各任务的判据在阶段计划、任务行或记录中）。名称取阶段计划里程碑表的“成果”（一般是第一个冒号之前的部分），其中不写队列位次与“N 个任务”；N 是阶段计划中该里程碑的任务数。任务集写任务编号的末段，以“、”分隔：连续 3 个及以上写作 `Ta–Tb`，2 个照写 `Ta、Tb`，单个与区间可以混写（如 `T00、T02–T04`）。例：`复核与写法（决策）；3 个任务；T00–T02 COMPLETE`。
- **“下一步”**（同一任务的 D3）。当前阶段状态页的“下一步”是推进队列的投影（TS-17；各段的值类型见 [T10](#t10-状态页下一步)；项目切换到台账之后由 `koine/0.3/A03/T01` 的函数从台账与计划页算出，见 [台账](#台账)，切换之前照本条）：
  - 导言是列表之前的一段，至多一句投影说明（可带链接）；列表之后不再有段落。活动位的变化、负责人指定的经过与各任务的做法写在历史记录与计划页。
  - 每项一行，写作 `` n. `<Task ID>`（<注>）：<本批判据>；剩余预算 <预算>。 ``：注可省，以“，”分隔，取“活动”“已开工”“未开工”“可执行”“不在活动位”“纯等待负责人决定”“决定后收尾”（DD-190 的修复合并之前 koine 另写“<名>线”，[ADR-0079](../decisions/0079-koine-plan-page-columns.md) 决策 3、14）；“纯等待负责人决定”“决定后收尾”两种字样（注与状态行）只用于 koine 计算活动位时跳过的那 1 个决策任务，其余项目等待中的任务注“活动，已开工”，等的是什么写在状态行，不用这两种字样；活动位之外的条目注“可执行，不在活动位”；本批判据写“本批判据待开工记录”“批 n，<判据键>”“批 n，不勾判据”（本批开了、不勾判据，批次记录写“本批未勾选（第 n 次）”；负责人 2026-12-03 定，OD-D198 第 12 题，0.3 的 DD-183，[ADR-0080](../decisions/0080-koine-ledger-rules.md) 决策 29）或“<判据键>”，判据键照 [批次记录](#批次记录) 判据行的写法（如“D1–D4”“D1、D3”）；预算写规模、上限与已用，如“M，≤4 批，用 0”。
  - 项数：列出活动位上的任务与计算时跳过的决策任务，不超过活动位数加 2 项；krepi、kalyx、kosmo、kyto、kamp、krino、kyklo 没有跳过的任务，另外的 2 项可以是活动位之外、位次最靠前的可执行条目，注“可执行，不在活动位”（ADR-0079 决策 3）；DD-190 的修复合并之前照现行：krepi、kalyx、kosmo、kyto、kamp 与 krino 不超过 5 项，koine 按线、每线不超过 2 项（以注中的线名计）。
- **活动位数**（`koine/0.3/G00/T02` 的 D2，[ADR-0079](../decisions/0079-koine-plan-page-columns.md) 决策 1–5，负责人已定，OD-D202）。每个项目的活动位是推进队列中前 N 个可执行条目（TS-17 原文的取法，各项目的等待与预留照读法表），N 由负责人随时以一条决定定，不走计划变更；决定照常登进“已决定”，同一 PR 改该项目当前阶段状态页的 `## 活动位数` 一节（放在 `## 下一步` 之前，一张一行的表，列见 [T54](#t54-状态页活动位数)）；没有该节的项目取 ADR-0079 决策 2 的初值。每个任务由一个任务会话做到关闭，跨任务的事由该项目的项目会话做；没有“线”，推进队列不设“线”列，“下一步”的注不写线名。项目切换到台账之后，N 的改变是台账事件（种类与载荷由 `koine/0.3/G00/T05` 定），本节随状态页改为指向。生效：N 自 DD-190 的修复合并起用于计算活动位，在此之前各项目照读法表 `koine@51f0d4e4:docs/governance/task-scoping.md:90–91` 中各格（ADR-0079 决策 14）。
- **推进队列的列与表前的计划变更**（D2、D3）。推进队列表只有任务行，列见 [T04](#t04-阶段计划推进队列)：设预留行的阶段加“预留”列，预留行写 `是`、其余写“—”，共用判据 SR 一条只留规则、不再点名；不设“线”列（koine 0.3 现有的线列由 `koine/0.3/C00/T00` 删去）。非任务的计划变更写在表前的一段列表，每项以 `P<n>：` 开头，文字照原文。
- **里程碑一节的两个标签**。阶段计划的里程碑一节在任务表之前，各起一行写“**退出条件：**”与“**关闭的需求：**”；没有关闭的需求时不写后一行。“关闭的需求”可以在这一行之后接一个列表。第一个标签之前的各行是引言，与其余的说明一样只给人读（OD-D666）。
- **前提表**（D3）。跨项目前提与锁定写在阶段计划 `## 依赖` 一节的前提表，列见 [T06](#t06-阶段计划前提表)；判据格中原来的前提句改为指向前提表，前提照旧不进验收依赖列（TS-18）；项目内的判据级前提（kyto、kamp、krino、kyklo）写在同一张表；没有前提的阶段不设表。
- **预算格的首子句**（D3）。任务表预算格的首子句写规模、一个上限与单位：`<规模>，<上限> <单位>`，上限照原文写 `≤N` 或 `N`，单位取值类型“预算单位”；按仓库或 PR 种类的构成写在紧跟的括注；其后以“；”分隔的子句（完整门、审查轮次、评审级、不计入的说明、停止句）只给人读（[T02](#t02-阶段计划任务表)）。
- **项目表**（D4）。进度总览的项目表每个项目一行，进行中、只建仓、归档与冻结的都在，列见 [T16](#t16-进度总览项目表)；冻结、并入归档与只建仓的说法不再写在表后。
- **结构列的生效**（ADR-0079 决策 14）。推进队列的列与表前的计划变更、前提表、预算格的首子句与项目表，各页自 S12 中该项目的迁移一批（`koine/0.3/C00/T00`–`koine/0.3/C00/T04`）起照写，表与单元格的门由 `koine/0.3/A00/T02` 实施；迁移之前各页照现行。
- **状态行与“下一步”的检查。** 抽取器（`atlas/extractor/sources/stage-pages.ts`；`koine/0.3/A01/T01` 批 2 移自 `scripts/check_krepi_stages.py`）对当前阶段状态页核对上面两条，报 error 级诊断：任务行说明中的队列位次，里程碑行的工作状态、验证结果与说明（任务集按集合比较，写法不同而集合相同的不报），“下一步”的形状与项数；测试在 `atlas/tests/stages/status-pages.test.ts`。已关闭阶段的状态页不核对。过渡：常量 `UNREWRITTEN_STATUS_PAGES` 列出还没照这两条改写的页，检查不报它们；`koine/0.2/G01/T00` 批 1 时为 kalyx 0.2、kosmo 0.1、kyto 0.1 与 krepi 0.1，该任务的批 2、3、4 依次改写 kalyx 0.2、kosmo 0.1、kyto 0.1，并在同一 PR 中从常量删去该页；krepi 0.1 由 `koine/0.2/C00/T00` 在拆分的同一批改写并删去。

## 台账

本节是工作态事实在台账中的规则（[ADR-0076](../decisions/0076-koine-ledger-task-board.md) 决策 1–14、30–33；细则与来源见 [ADR-0080](../decisions/0080-koine-ledger-rules.md)）。“台账”“宣称”“证据闸门”“指向页”与“台账生效表”照 [koine 交付计划](../../plans/koine.md#用语)，“项目会话”“任务会话”照 [ADR-0079](../decisions/0079-koine-plan-page-columns.md) 决策 4、5。

- **生效。** 某项目照不照本节，以 [台账生效表](tracking.md#台账生效表) 为准：表中没有它、或状态为“影子”“已回退”的，照现行写法以 git 的状态页为准，本节只约束台账的代码与影子期的试写；状态为“台账”的，自它的切换 PR 合并起照本节（[从立项起就用台账](#切换回退与演练) 的，自立项 PR 合并起）。[负责人的回答文件](#负责人的回答文件) 一条例外，自 ADR-0080 合并起对五个项目都适用，对此后立项的项目自立项起适用（kamp 为 [ADR-0116](../decisions/0116-kamp-project.md) 决策 1，krino 为 [ADR-0087](../decisions/0087-krino-project.md) 决策 34）。
- **实施。** 本节的判定由 `koine/0.3/A05/T00`–`koine/0.3/A05/T11`、`koine/0.4/A05/T02` 与 `koine/0.3/A03/T01` 实施，状态转移的守卫只在 `atlas/shared` 的一份代码中（ADR-0076 决策 4），不进 `scripts/`（ADR-0074 决策 5）；它们合并之前本节只是规则文字。导出文件的方言见 [台账导出的文件](#台账导出的文件)，快照与台账生效表的列见 [T55](#t55-跟踪约定台账生效表)–[T61](#t61-台账快照发现)。

### 事实的家

ADR-0076 决策 1 的三类事实落到页与节（ADR-0080 决策 1）：

| 切换之前的位置 | 事实 | 切换之后 |
| --- | --- | --- |
| 状态页 `## 里程碑`（T08） | 里程碑的工作状态与验证结果 | 由台账中任务的状态推出 |
| 状态页 `## 任务`（T09；krepi 另在里程碑页） | 开工；停止与解除、暂停与恢复、等待；批次与批内阶段；勾选与 COMPLETE 的复述 | 开工、勾选与 COMPLETE 是宣称（[宣称与证据键](#宣称与证据键)），其余是事件（[事件](#事件)）；状态行退役 |
| 状态页 `## 活动位数`（T54） | 活动位数 N | 事件 `slots.set` |
| 状态页 `## 下一步`（T10） | 活动位、本批判据与剩余预算 | `koine/0.3/A03/T01` 的函数从台账与计划页算出 |
| 状态页 `## 待负责人决定` 与 `### 已决定`（T12、T13） | 待决、回答、涉及的任务与判据 | 决定的事件；记入何处由 ADR 的 `concludes` 与记录的 `resolves` 推出 |
| 状态页 `## 发现登记` 与 `### 已处置`（T14） | 发现的登记、分级、改归、转移与处置 | 事件见 [发现](#发现)，处置是宣称 |
| 停止与暂停记录 | 停止的原因与处置选项、暂停的指令 | 记录照旧写；停止与暂停另是事件 |
| 记录中的“告知”一节 | 告知了谁、对方的答复 | 规则要求的告知与回执是事件（[告知与回执](#告知与回执)）；记录照旧可写这一节 |
| 记录的 YAML 头 | 勾选、计数与处置的证据键 | 照旧，是宣称的证据 |
| 页首、`## 版本检查点`、`## 样件登记` | 内容与证据的索引 | 留在指向页（[指向页](#指向页)） |

切换之前，状态页的决定两表不加列；涉及的任务与判据在切换之后是 `decision.open` 的 `tasks` 与 `criteria`（T12 的“结构列”一句由此定）。

### 事件

每个事件是 [台账导出的文件](#台账导出的文件) 所说 JSONL 的一行；只追加，更正一律是带 `corrects` 的新事件（ADR-0076 决策 4）。键（ADR-0080 决策 5）：

| 键 | 值 | 谁填 |
| --- | --- | --- |
| `seq`、`prev`、`hash` | 递增、不复用的整数；前一事件的 `hash`；本事件的摘要 | 服务端 |
| `id` | 来源生成的幂等标识 | 写入工具或台账代理 |
| `type` | 下表的种类 | 写入者 |
| `project` | 项目键：台账代理按工作目录认出的项目（[写入者](#写入者)） | 台账代理 |
| `subject` | 主体：任务编号、发现编号、决定编号、命令编号、编号前缀或项目键 | 写入者 |
| `expect` | 写入者所见该主体最后一个事件的 `seq`，没有时为 0；过时即拒 | 写入者 |
| `mode` | `derived`、`shadow` 或 `ledger`（[三种模式](#三种模式)） | 台账代理 |
| `source` | `session`、`importer`、`reconciler`、`exporter`、`transcribed` 或 `signed`（由验签器写入，见表后“签名的事件”） | 台账代理 |
| `actor` | 对象：`session`（`project` 或 `task`）、`label`（会话名），可选的 `role`（`proof`） | 写入工具 |
| `at` | UTC 时刻 | 写入工具 |
| `payload` | 下表各种类的载荷 | 写入者 |
| `note` | 可选；给人读的说明，不超过 300 个字符 | 写入者 |
| `corrects` | 被更正事件的 `seq`，只在更正时 | 写入者 |
| `sig` | Ed25519 签名，对 JCS 规范化的其余键（`seq`、`prev`、`hash` 除外） | 台账代理 |

种类（ADR-0080 决策 6；守卫的代码由 `koine/0.3/A05/T00`、`koine/0.3/A03/T01` 写）：

| `type` | 主体 | 载荷 | 守卫的要点 |
| --- | --- | --- | --- |
| `batch.open` | 任务 | `batch`、`criteria`（本批要勾的判据键）、可选的 `agents`（`writers`、`reviewers`、`verifiers` 三个整数，或只写总数 `total`，ADR-0076 决策 30；是预计数，不是上限）与可选的 `tiers`（各角色的档位：键同为 `writers`、`reviewers`、`verifiers`，至少写一个，值为值类型“档位”；同一角色几名档位不同的写最高的一档，派 0 名的角色不写；没有写的角色读作不知道，不替它填默认；不写模型名，ADR-0084 决策 16）与可选的 `command`（照哪一条签名的“开第 k 批”开的，写它的命令编号）；`note` 写所照那份回答的回答号，照交付计划做的写那一条的名称（[跟踪约定](tracking.md#一次工作的记录流程) 的“开工与开批问代理数与档位”一条） | 开工已生效；上一份记录已合并；批号连续；在活动位上（单份记录的任务开第 1 批时，开工待证即可，免去上一份记录已合并，[ADR-0083](../decisions/0083-koine-single-record.md) 决策 4）；带 `command` 的：台账中有那条命令，没有撤销、作废，也没有开过批，任务、批号、`agents` 与 `tiers` 和命令中的相同 |
| `batch.phase` | 任务 | `batch`、`phase`（[批内阶段](#批内阶段)），可选的 `round` 与 `edge`（`out` 派出、`back` 收回） | 批已开 |
| `task.stop`、`task.resume` | 任务 | 停止：`rule`（TS-07 的第几项）、`record`（停止记录的路径）、`until`；解除：`basis` | 停止时开工已生效、未 COMPLETE |
| `task.pause`、`task.unpause` | 任务 | `decision`（负责人的决定编号，没有时为回答文件的路径与 SHA-256）、`record`（负责人暂停记录的路径） | — |
| `wait.set`、`wait.clear` | 任务 | `reason`（[等待原因](#等待原因) 中由会话写的 7 个值之一）、`criteria`、`on`、`until` | 同一任务同时只有一个等待原因 |
| `slots.set` | 项目 | `slots`（N，正整数）、`decision`、`date`、`stage`（N 所属的阶段：实例化的下一阶段从 TS-17 的初值起，负责人 2026-12-07 定，OD-D295 第 3 题） | 决定已回答（ADR-0079 决策 2） |
| `slot.assign`、`slot.release` | 任务 | `decision`（负责人另行指定的决定编号） | 只记负责人另行指定与让出；照 TS-17 算出的活动位不写事件；让出只撤销此前的指定，之后照 TS-17 算（OD-D293 第 1 题） |
| `decision.open` | 决定编号 | `question`、`options`（推荐在前）、`tasks`、`criteria`（两者可以为空，如只涉及目标全集或工具的决定）、`asked_by`，可选的 `earlier`（分几轮问的，前几轮的回答号）；`question` 与 `options` 是格中文字，照 [发现](#发现) 一节的“格中文字”一条写 | 不带 `corrects` 时号不能已登记过（未决、已答与导入的都算），不合的以 `decision-exists` 拒绝，写明已登记的 seq 与内容是否相同（同一个 `id` 重发不算第二次登记，答已经写过）；号在本项目的租约中；手写的号照 [引用的写法](#引用的写法)，一位数补成两位、其余不补零，不合的以 `number-form` 拒绝；更正（带 `corrects`，如补 `tasks`、`criteria`）不取号、不查租约，`corrects` 是该决定现行登记的 seq（原问、上一次更正或导入的行），且它仍未回答，仍只由项目会话写；任务会话登记自己任务的题，另照 [写入者](#写入者) 的“任务会话的提问”一条 |
| `decision.answer` | 决定编号 | 转录的：`answer`、`answered_by`、`file`（回答文件在项目组工件目录中的路径）、`sha256`（该文件的 SHA-256）；`answer` 是格中文字，照 [发现](#发现) 一节的“格中文字”一条写。签名的：`answer`、`answered_by`、`number`（回答号）与 `command`、`digest`、`key`（同下一行），没有 `file` 与 `sha256` | 只对已提问的号；`source` 为 `transcribed`，签名的为 `signed`，且题面与签的时候相同；任务会话登记的题，转录只由项目会话写（[写入者](#写入者) 的“任务会话的提问”一条） |
| `owner.command` | 命令编号 | 签名的推进或撤销：`command`（命令全文）、`digest`（它的 SHA-256）、`key`（签它的通行密钥的名字）。自动作废：被作废的推进的 `digest` 与 `key`，加 `void`（值为 `key-revoked`） | 只由验签器写，`source` 为 `signed`；撤销只对还没有开过批的推进；作废只对台账看得出还没有做的推进 |
| `id.lease`、`id.return`、`id.void` | 编号前缀 | `from`、`to` | 见 [编号与租约](#编号与租约) |
| `finding.open`、`finding.grade`、`finding.assign`、`finding.transfer`、`finding.reopen`、`finding.note` | 发现编号 | 见 [发现](#发现) | 同左 |
| `notice.send`、`notice.ack` | 任务或项目键 | 告知：`to`（项目键的列表）、`about`（PR、页或任务）、`kind`；回执：`notice`（所回告知的 `seq`）、`from`（项目键）、`summary` | 回执只对已有的告知 |
| `cutover`、`rollback` | 项目键 | `stage`、`commit`（切换或回退 PR 的合并提交；从立项起就用台账的项目为立项 PR 的）；`cutover` 另有 `deadline`（回退截止日，合并日加 30 天；从立项起就用台账的项目不设回退，写合并日） | 照台账生效表 |
| `genesis` | 项目键 | 导入的事实与出处 `koine@<提交>:<路径>:<行>`（ADR-0076 决策 11） | 只由导入器写 |
| `claim.propose`、`claim.confirm`、`claim.reject` | 任务或发现编号 | `claim`（下一小节的宣称种类）、`record`（记录的路径）与所宣称的键值；确认另有 `commit`（合并提交），驳回另有 `reason` | 确认与驳回只由对账器写 |
| `record.merged` | 记录的路径 | `commit` | 只由对账器写 |

**签名的事件**（`koine/0.4/A02/T00`）。`source` 为 `signed` 的意思是“由验签器写入”，会话写不出。

- 签名的 `decision.answer` 与带 `command` 的 `owner.command`，各是负责人以通行密钥签的一条命令，`id` 是它的命令编号。
- 带 `void` 的 `owner.command` 不是负责人签的，也不带命令：签那条推进的钥匙撤掉了，推进自动作废，`id` 是命令编号加 `-void`。数负责人签了几条时不算它。
- 做过的推进不作废：开工已生效或待证，那一批或更后的批已经开过（照不照这条命令开的都算），停止记录已写、还没有解除，关闭已生效或待证。撤钥匙时看一次；待证的开工或关闭后来被拒，不再补写作废。台账看不出做没做的（阶段门、计划变更、通知、解除阻塞，与任务没有停着的“写停止记录”），与已回退的项目的，台账里也不写作废，只在验签器那台 Mac 上作废，页面会写明是这一种。
- 台账是公开的：事件里有命令全文，没有签名，也没有任务说明。

**从什么时候起写。** `batch.open` 的 `tiers` 与 `command`、`decision.open` 的 `earlier`，都要等 [部署事项](../../atlas/deploy/README.md#deployment-items) 第 27 项做完才写，由 koine 的项目会话告知。在那之前照旧不写它们，档位写在 `note` 里：台账代理重装之前，写了会被拒；重装之后写得进，但服务端从此退不回旧镜像。

`notice.ack` 的主体（收方写本项目键，还是所回告知的主体）与 `id.return` 交还的号能否再分配，由 `koine/0.3/A05/T00` 写定。“切换的合并提交、切换时的 seq 与回退截止日”是 `cutover` 事件的 `commit`、它自己的 `seq` 与 `deadline`，不写进台账生效表（ADR-0080 决策 23）。

### 三种模式

模式取台账生效表中该项目的状态（ADR-0076 决策 4、11）：没有该行时写入工具只预演；“影子”与“已回退”为 `shadow`，写入的事件带 `mode: shadow`，投影与看板分开显示，试写的租号不占号、切换时丢弃；“台账”为 `ledger`。导入器对未切换的项目连续镜像 git，写 `mode: derived` 的事件。

### 宣称与证据键

宣称有三态：待证（`claim.propose`）、生效（`claim.confirm`，或对账器从记录推出）、驳回（`claim.reject`）。证据是记录 YAML 头的键（ADR-0080 决策 2–4；键名、值类型与必填见 [历史记录](#历史记录) 的两张键表，[ADR-0081](../decisions/0081-koine-record-fields.md) 决策 21）：

| 宣称（`claim`） | 证据 | 生效的条件 |
| --- | --- | --- |
| `start` 开工 | 开工记录（`kind: start` 与 `task`），或单份记录（`kind: single` 与 `task`） | 开工记录或单份记录合入 main；守卫（验收依赖都已生效 COMPLETE、在活动位上）在提出时核对，合并时再核对一次；单份记录与由它转成的开工记录合并时只再核验收依赖（[ADR-0083](../decisions/0083-koine-single-record.md) 决策 5） |
| `checked` 判据勾选 | `criteria_checked`（开工记录的读作第 0 批）与 `criteria_others` | 记录合入 main，`task`、`batch` 与待证的宣称一致 |
| `unchecked` 本批未勾选 | `criteria_unchecked` | 同上 |
| `progress` 计数进度 | `criteria_progress` | 同上；分母取最近一份写了该判据 `denominators` 的记录（开工记录、冻结它的那一批或计划变更记录） |
| `close` COMPLETE 与验证结果 | `closes: true` 与 `result` | 关闭记录或单份记录合入 main，每条判据都已生效（单份记录的勾选与开工同时生效） |
| `finding` 发现的处置 | `resolves`、`absorbs`、`rejects`、`defers` | 记录合入 main；照 [发现](#发现) 一节的守卫（带 `task` 的只能处置分给本任务的发现） |
| `merged` 某份记录已合并 | 记录的路径与合并提交 | 对账器读 main 的第一父历史；由对账器以 `record.merged` 记，不由会话提出 |

- **由记录推出、不立宣称的**：判据重开（计划变更记录的 `criteria_reopened`）、决定记入何处、预算用量（`budget_used`、`budget_prs`、`gate_runs_used`）。一批可以有几份记录，各以自己的键为证；批号不保证合并次序（对账照 `koine/0.3/A05/T01` D1，开批的守卫照 `koine/0.3/A03/T01` D1）。
- **以记录为准。** 键与待证的宣称不一致时驳回原宣称、照记录推出一条生效；记录载有宣称而台账里没有（手写的记录、云端会话、没用写入工具的会话）时同样推出并生效；PR 关闭未合并则驳回（ADR-0076 决策 3）。
- **开工。** 会话开出开工记录的 PR 时提出待证的开工（`claim: start`），看板显示“开工待证”，开工记录的 PR 要负责人批准合并的，批准之前同样显示它；开工记录合入 main 才生效，任务这时才是 IN PROGRESS，开批要等它生效。没有开工记录不开工（TS-06）照旧。单份记录的任务在草稿 PR 开出时提出待证的开工，开第 1 批不等它生效，单份记录合入 main 时开工、勾选与 COMPLETE 一起生效，草稿 PR 关闭未合并则驳回（[单份记录](#单份记录)，[ADR-0083](../decisions/0083-koine-single-record.md) 决策 4）。合并时守卫不过而被驳回的，任务回到可开工之后，会话在同一份记录上再提出，对账器照合并时的守卫再核：过了即生效，证据仍是当初合并该记录的提交，没过就留着待证（自台账代理装上 koine#1594 起，0.3 的 DD-498；此前被驳回的以接续的开工记录带出，如 koine#1586）。
- **追加的一节。** 已合并的记录后来追加一节、在 YAML 头的列表键中加了项（如每周运行记录的 `findings`、`resolves`）的，对账器以追加它的 PR 的合并提交确认这一次新增的值，已确认的旧值不重复确认；新增的 `findings` 照 [编号与租约](#编号与租约) 核对（负责人 2026-12-04 定，OD-D203 第 15 题）。
- **切换之前的记录**（ADR-0076 决策 11）：没有对应证据键的宣称（验证结果；发现的 ABSORBED、DEFERRED 与开工时拒绝之分）由导入器照钉住提交上状态页的对应格读出，作 `source: importer` 的已生效宣称、出处写行；开工、勾选与 COMPLETE 照记录重放。对账器只对导入范围内的任务与发现推出宣称；回填的旧记录（加 YAML 头、改链接一类）不产生新宣称，生效日之前只在正文的判据勾选除外：它回填进头的 PR 合并时由对账器确认，可以晚于导入（[ADR-0081](../decisions/0081-koine-record-fields.md) 决策 27，修订 ADR-0080 决策 4）。

### 发现

发现在台账中的规则（[ADR-0082](../decisions/0082-koine-findings-ledger.md)；S04）。各项目自它切换起照本节，此前照 [计划与状态页的表](#计划与状态页的表) 的“发现登记”“承接任务列”两条与 TS-08 的过渡做法（高、中两级登在状态页，低级只在记录中写一行、不编号）。

- **属性**（决策 1）：编号、项目、阶段、日期、严重度、状态、来源、发现（文字）、建议归属、承接任务（任务编号的列表，可空），转出时另有转出到的项目与对方的新号，接收的一条另有转自的原编号。状态与承接任务就地改，不在两表之间移动；开工时拒绝是承接任务的改动，不是状态。快照见 [T61](#t61-台账快照发现)。
- **严重度**（决策 10）：高为阻断某任务的判据，或实现、证明的正确性缺陷；低只指文档之间措辞、引文、行号与对账的漂移，不改任何交付物、判据、依赖或规则的含义，也不涉及代码、证明与测试；其余为中；拿不准的按中；为登记抽取器 warning 而登的发现至少为中。`未分级` 只由导入器写（日期早于 `SEVERITY_FROM` 而无分级前缀的行），导入后保持，需要时写 `finding.grade`；导入器不读“建议归属”中的级别字样（决策 11）。
- **事件**（决策 2–5、8）：都即时生效，由持有租约的项目会话写，任务会话与代理只起草；更正是同种事件加 `corrects`。

| `type` | 载荷 | 守卫 |
| --- | --- | --- |
| `finding.open` | `stage`、`date`、`severity`、`origin`（来源：任务与批次、PR 或记录）、`text`、`suggestion`、`assignees`（可空）；接收时另有 `from` | 号在本项目的租约中；手写的号照 [`decision.open`](#事件) 的写法，不合的以 `number-form` 拒绝；`severity` 不是 `未分级`；`assignees` 的任务在计划中有定义、属本项目；带 `from` 时：源项目已切换的，`from` 是转给本项目、待接收的发现，源项目未切换的，`from` 是源项目已导入的 OPEN 发现 |
| `finding.grade` | `severity`、`basis` | 未处置；不改为 `未分级` |
| `finding.assign` | `assignees`、`basis`（决定编号、[回答号](#负责人的回答文件) 或改归它的记录） | 状态为 OPEN；`assignees` 的任务在计划中有定义、属本项目 |
| `finding.transfer` | `to`（项目键，一转多时为列表）、`basis`；补录对方新号时另有 `to_id` | 状态为 OPEN；`to` 不是本项目；`to_id` 中的号照 [`decision.open`](#事件) 的写法，不合的以 `number-form` 拒绝 |
| `finding.reopen` | `assignees`、`decision`（负责人指定承接任务的决定编号） | 状态为 DEFERRED；该决定已回答；`assignees` 可以是本项目下一阶段的任务，`stage` 不变 |
| `finding.note` | `text`、`basis`（决定编号、回答号、记录路径或 `仓库键#编号` 的 PR） | 状态为 OPEN 或 DEFERRED；不改状态与承接任务；投影中接在建议归属之后，写作“；补记（<日期>，<依据>）：<文字>”，日期为 `at` 的 America/Los_Angeles 日 |

- **格中文字**（`koine/0.3/A05/T06` D4，DD-407；`koine/0.4/A05/T01` D1）：发现的 `origin`、`text`、`suggestion`，`finding.note` 的 `text`，决定的问题、选项与回答，会写进状态页表格的格中（导出的渲染页与回退渲染的状态页），所以照页的规则写：
  - 写成一行，不换行。负责人的原话带换行时，转录写成一行、换行改为空格，原样留在回答文件里。
  - 行号引文钉提交（[引用的写法](#引用的写法)）。
  - 链到本仓库文件的链接写根形式（`/<路径>`），只链 main 上已有的文件；还没有合并的记录写它所在的 PR（如 `koine#1369`），不链路径。
  - 竖线照写，渲染表格时转义为 `\|`（已转义的照所写保留，先例 KD-239）。
  - `origin` 写登记它的任务与批次、PR 或记录；记录合并之前登记的发现，合并之后不必更正 `origin`（记录的 `findings` 列出它）。
- **格中文字的核对**：会话写的，台账代理在预演（worktree 之中与之外）、写入、从 worktree 之外排队之前、排队的草稿签名之前都核对；代理自己写的（导入、对账、导出）不核对。只在写入时核对：已存的事件不重判，导出、重建与重放都不核。读法与抽取器对 git 页的检查相同，不合的拒绝，指明哪一格、哪一项：
  - 换行：`cell-newline`；未钉提交的行号引文：`cell-citation`。
  - 链到 main 上没有的文件：`origin` 为 `cell-origin`，其余各格为 `cell-link`，拒绝时写明所读的 main 提交。只看链接解析到的路径是不是 main 上的文件，不核对是不是根形式；外部网址、只带锚点的链接与代码里的文字不核对。
  - 排队的整批中有一条不合，就都不排；签名之前不合的从队列中去掉，下一次应答时告知。
  - 会被读作分列的竖线不拒绝，预演示出转义后的格。
- **转移与接收**（决策 5）：源项目写 `finding.transfer`，原条仍 OPEN、标“待接收”；对方以带 `from` 的 `finding.open` 接收，原条这时改为 TRANSFERRED、记下新号。对方未切换时，对方照现行另登、回执新号，源项目以更正事件补录 `to_id`，原条这时改为 TRANSFERRED；源项目未切换时，源项目在原页留 OPEN、写“已告知 <项目>，待接收”，对方接收之后才在原页记 TRANSFERRED，由连续镜像带入。部分转出不写 `finding.transfer`，对方不带 `from` 另登，原条留 OPEN；一转多时最后一个接收方登记之后原条才记 TRANSFERRED；拒收由源项目更正转出事件。
- **处置**（决策 3、6、7）：纳入（`absorbs`，开工记录或计划变更）、开工时拒绝（`rejects`，开工记录）、延后（`defers`）与处置（`resolves`，可作用于 OPEN 与 DEFERRED，重复列出不生效、不报错）是宣称（[宣称与证据键](#宣称与证据键)）。守卫在提出与合并时各核对一次：
  - 带 `task` 的记录只能处置承接任务含该任务的发现；`step` 不能处置。
  - 不带 `task` 的记录只能处置本项目的发现（项目按记录所在的历史目录定；维护记录只处置一个项目的发现，项目由编号前缀定，同一份中前缀须相同）：`plan-change` 与 `instantiation` 须在正文写负责人的决定编号为据；`review`、`reply`、`maintenance` 与 `checkpoint` 只能处置承接任务为空的、或本记录（含追加的一节）自己登记的发现，有承接任务的须先改归；`review` 另可作补记录，为切换之前状态页上已是 RESOLVED、而没有任何记录列出的发现补证，正文逐条写处置它的 PR 或提交；其余种类不能处置。
  - 跨项目不能处置；koine 不关闭其他项目的发现。
  - 决定编号认本项目的 OD 号与回答文件的编号（如 `kyto-150`）；“第 N 批”“负责人第 n 项”这类自由写法不认。
  - 守卫只核对切换之后合并的记录；切换之前合并的记录照 [宣称与证据键](#宣称与证据键) 的“切换之前的记录”与下文“导入”一条推出宣称，不套本条。
- **新建任务行又挂发现**（决策 8）：计划变更新建任务行、同时把发现交给它时，PR 合并之后由项目会话补写 `finding.open` 或 `finding.assign`。
- **延后与移回**（决策 14）：`defers` 的触发条件写在记录正文，长时写进记录链接的数据文件；移回写 `finding.reopen`。
- **低级发现**（决策 12）：也取号、登记一行，承接任务可空；记录的 `findings` 列它，正文写作“（低）<编号>：……”，汇总一条写“发现：<编号>（中）、<编号>（低）”；当场判定不改的，登记时承接写本任务、同一份记录 `resolves` 也列它，正文写“不改（理由）”。确认者判为属实的审查意见不是漂移，不取号。过渡期只写在记录中的低级不补导入。
- **集中处置**（决策 13）：各项目自它切换之日起每 14 天一次，由项目会话发起，处置本项目 OPEN 的低级与措辞类发现（含措辞类的未分级），修不了的关闭；不是任务，不进推进队列、不占活动位、不计预算。一次一份 `kind: review` 的记录（`<日期>-findings-triage.md`，放在该项目的历史目录），`resolves` 列关闭的发现，正文逐条写“已改（PR）”或“修不了，关闭（理由）”，长时写成该阶段数据目录下的 `<日期>-findings-triage.tsv`；该次没有可处置的发现时不写记录；`review` 不写 `defers`，要延后的走计划变更。
- **导入**（决策 15–18 与 [ADR-0082](../decisions/0082-koine-findings-ledger.md) 的页首注记；`koine/0.3/A05/T02`、`koine/0.3/A05/T04`）：当前各阶段状态页两表的全部行，与已关闭的 koine 0.1、0.2 上表中 OPEN 的发现（原号导入，`stage` 写原阶段，台账条目标“来自已关闭阶段”，站点渲染旧页时在该行旁标“在台账”）；koine 以外、在同一提交的 [台账生效表](tracking.md#台账生效表) 中为“影子”或“已回退”的项目，已关闭阶段状态页上表的行与“已处置”中的 DEFERRED 同样原号导入、`stage` 写原阶段、标“来自已关闭阶段”（站点的“在台账”标记仍只在已关闭的 koine 阶段页上），这些 DEFERRED 解除时以 `finding.reopen` 移回、`stage` 不变（OD-D554）；照导入器钉住的提交读；状态照状态页，ABSORBED、DEFERRED 与开工时拒绝之分照页读出，RESOLVED 由对账器重放记录的 `resolves` 推出；页上不是 RESOLVED 而写在旧 `resolves` 中的照页取状态、不推出 RESOLVED，页上是 RESOLVED 而没有记录列出的等补记录，补记录合并之前停在 OPEN，候选表“需人看的原因”写“等补记录”，渲染页与原页对照中的差异以此为去向；候选表每行带出处、取值来源与“需人看的原因”，只照列取值，`from_id`、`to_id` 取经该项目确认的值；行内的相对链接按原页位置改基。已关闭 koine 阶段的 DEFERRED 不导入，解除时由 koine 的项目会话新登记一条，来源写原编号与决定编号。
- **锚点**（决策 19）：指向两节的引用不改写；指向页保留两节的标题与锚点（[指向页](#指向页)）；站点把链接文字含发现编号、目标是已切换项目指向页这两节的链接改链到台账中该编号的条目。

### 等待原因

一层 10 个值，每个值的活动位语义写定（负责人 2026-12-04 定，OD-D203 第 2 题；ADR-0080 决策 8）：

| 值 | 含义 | 占活动位 | 记 BLOCKED | 解除条件 | 怎样记 |
| --- | --- | --- | --- | --- | --- |
| `owner-decision` | 在 ADR 判据或决策判据上等负责人决定 | 占；koine 照读法表 TS-17 一格跳过先到的一个 | 否 | 回答登记（`decision.answer`） | `wait.set` |
| `after-decision` | 决定后收尾，只用于 koine | koine 跳过，同上 | 否 | 收尾一批合并 | `wait.set` |
| `counterpart` | 等对方答复：会签、参与、跨项目的征询与草案、证明会话 | 占 | 否 | 对方答复，或负责人代审 | `wait.set` |
| `not-in-slot` | 已开工、不在活动位（TS-18） | 不占 | 是 | 回到活动位 | 由活动位函数推出，不写 |
| `owner-pause` | 负责人暂停（TS-18） | 不占 | 是 | 负责人恢复 | 随 `task.pause`，不另写 |
| `stopped` | TS-07 停止 | 不占 | 是 | 停止记录写的解除条件 | 随 `task.stop`，不另写 |
| `not-run` | TS-11：实机、执行人或外部授权不可用 | 不占 | 是 | 所需的设备、执行人或授权到位 | `wait.set` |
| `prerequisite` | 判据级前提（跨项目或项目内，写在前提表；迁移之前写在判据里） | 不占 | 是 | 所等的提案、ADR 合入或标签发布 | `wait.set` |
| `merge` | 这一批已完成、等合并（含等负责人批准合并、排在别的记录 PR 之后） | 占 | 否 | 合并 | `wait.set` |
| `ci` | 等 CI | 占 | 否 | CI 结果 | `wait.set` |

- `on` 写所等的对象：任务编号、PR、ADR、决定编号、对方的项目键（即对方的项目会话），或 `<项目键>:proof`（该项目的证明会话）；`until` 写解除条件。读法要求写停止记录的等待（各项目 [读法表](task-scoping.md#读法表) TS-18 一格写明判据级前提记停止记录的，现为 kosmo、kyto、krino、kamp、kyklo），停止记录照旧写，台账只记 `wait.set`，不写 `task.stop`。会签之后等负责人批准合并记 `merge`，批内阶段为 `awaiting-owner`；对方的项目会话不在线、由负责人代审时，`on` 仍写对方的项目键，代审是负责人作答，照回答文件写（kosmo 的答复）。
- 各项目的映射写在 [读法表](task-scoping.md#读法表) 各项目 TS-07 第 8 项与 TS-18 两格，只改写法，含义照现文（ADR-0076 决策 14）。
- 活动位只读台账的等待原因与活动位的指定，“下一步”的注由台账推出，不从说明文字猜（0.2 的 DD-167）；切换之前的页照“计划与状态页的表”中“下一步”一条的字样。
- 负责人说“先停一下”（[跟踪约定](tracking.md#一次工作的记录流程) 的同名一条）不进台账：不写等待、不改状态，任务照旧占活动位（负责人 2026-12-04 定，OD-D203 第 17 题）。0.4 起它是任务会话上的运行标记（ADR-0076 决策 17、18，`koine/0.4/A02/T01`）；叫停久了，负责人可以改为正式的暂停。

### 批内阶段

8 个节点（负责人 2026-12-04 定，OD-D203 第 4 题；写的时机另照 kosmo 的答复）：

| `phase` | 节点 | 何时写 |
| --- | --- | --- |
| `opened` | 开批 | 随 `batch.open`，不另写 |
| `implementing` | 实现 | 第一次派出实现的代理时写一条；几个实现代理依次做不另写 |
| `review` | 第 n 轮审查 | 派出（`edge: out`）与收回（`edge: back`）审查者时各一条，带 `round`；同一轮因额度中断重跑，仍记第 n 轮；开批之前就派出的，开批之后补写（[跟踪约定](tracking.md#一次工作的记录流程) 的“一份记录合并后再开下一批”一条） |
| `fixing` | 改正 | 派出改正时写，以 SendMessage 续用同一个修改代理也算派出；会话自己改时，开始改时写一条 |
| `verifying` | 核对 | 派出与收回核对者时各写一条；评审级另加的一次复核与变基之后的复核也记 `verifying`，不记第 n+1 轮；会话自己核对不写 |
| `awaiting-owner` | 等负责人批准合并 | 只在要负责人批准合并的 PR，会话请负责人批准合并时写 |
| `ready` | 可以合并 | CI 与审查都过时由会话写，要负责人批准合并的在批准之后写 |
| `recording` | 写记录 | 实现 PR 合并时写，到记录 PR 合并为止；其间派出与收回记录的审查者不另写阶段 |

记录 PR 的合并由对账器推出（`record.merged`），不写。目标全集 L15 所列的阶段中，上表没有的三步不加节点，看板从别处读：检查、PR 与 CI 取运行表，告知取台账的 `notice.send` 与 `notice.ack`，合并取 `record.merged`（实现 PR 的合并取运行表）。koine 仓库根的批没有实现 PR，跳过 `implementing` 与 `recording`；`atlas/` 的任务照写。

### 告知与回执

规则或判据要求的告知进台账（负责人 2026-12-04 定，OD-D203 第 3 题）：会话发出时写 `notice.send`，`kind` 取 `shared-page`（共享页面的改动）、`pre-merge`（合并前告知，含改其他项目页面的 PR）、`consult`（征询）、`cutover`（切换与回退）、`prerequisite`（跨项目前提的转告）或 `criterion`（判据要求的其他告知，如 kosmo 只要求告知对方的登记判据）；收方的项目会话答复时写 `notice.ack`，0.3 中可由发方转录。任务会话经调度程序发给任务会话的通知，进台账的只能是 `prerequisite` 与 `criterion` 两种，别的只在网站上；收到的任务会话可以写 `notice.ack`，只表示读到了：不算它的项目答复，也不算同意；另外四种照旧由项目会话答（`koine/0.4/A02/T02`）。告知的对象是各项目会话（ADR-0079 决策 5）。SendMessage 仍是渠道，台账只记发了什么、谁回了；发给 Antigravity 中的会话用 `agy-session send`，最后一行印出 `read` 才算送达（[用法](../../atlas/deploy/README.md#sessions-in-antigravity)）；此前写的“`agentapi send-message` 返回的 `recipientId` 与所写的编号逐字相同才算送达”不成立，它不管收方在不在都报成功，并原样返回所写的编号（0.3 的 DD-362，由 `koine/0.4/A03/T05` 查清）；其余往来（如 kyto 用实验台与改 ktema 设置之前告知 krepi 的约定）照旧只走消息。

### 共享页面

多个项目的会话都常改的页面（[ADR-0122](../decisions/0122-koine-signed-references.md)；原在 koine 交付计划的“用语”）。改到其中任何一页的 PR 要告知各项目，时机与合并照 [koine 交付计划](../../plans/koine.md#任务行与执行) 的“共享页面的改动”一条。路径规则的写法同 [类别表](documents.md#类别表)；列与值类型见 [T62](#t62-文档元数据共享页面表)。

| 页面 | 路径规则 | 不含 | 说明 |
| --- | --- | --- | --- |
| 入口页 | `README.md`、`AGENTS.md`、`CONTRIBUTING.md` | — | — |
| 总览与工作区 | `progress/README.md`、`progress/WORKSPACE.md` | — | — |
| 规则页 | `docs/governance/*.md` | — | — |
| 交付计划 | `plans/*.md` | `plans/*-*.md`、`plans/roadmap.md` | 随 [ADR-0122](../decisions/0122-koine-signed-references.md) 列入，此前已照样告知 |
| 阶段计划 | `plans/*-[0-9]*.md` | — | — |
| 状态页 | `progress/projects/*.md` | — | 只算还没有切换到台账的项目当前阶段的；已切换的是指向页（[ADR-0080](../decisions/0080-koine-ledger-rules.md) 决策 33） |
| 模板 | `templates/*.md` | — | 随 [ADR-0122](../decisions/0122-koine-signed-references.md) 列入，此前已照样告知 |
| 工作流 skill | `tools/skills/**` | — | 同上 |

### 编号与租约

- **持有者。** 台账原子分配编号；租约由各项目的项目会话持有，一个项目一个持有者，任务会话与代理要新号向它要（负责人 2026-12-04 定，OD-D214 第 2 题；ADR-0076 决策 7 的“每条线”由此改）；网站开的任务会话提问时，决定编号由程序取（[写入者](#写入者) 的“任务会话的提问”一条）。代理起草的记录中要新登的号写占位，由项目会话在提交之前从租约中取号填入，代理不自取号（krepi 的答复）。证明会话不领号（OD-D214 第 4 题）。
- **先给任务会话几个号**（[ADR-0122](../decisions/0122-koine-signed-references.md)；六个项目征询过）。项目会话派工或开批时，可以先用 `take` 取几个发现号与决定号交给任务会话；任务会话把号直接写进记录与草稿，不用写占位再等人填。
  - 给几个由项目会话按手上的号段定，可以是 0；不够时再要。没有给号的，照上一条写占位。
  - 用一个发现号之前，任务会话先查本项目快照的 `findings.tsv`，看同一件事有没有登过。
  - 登记仍由项目会话做：任务会话交发现与提问的草稿，草稿中写已给的号；用 `ask` 问的题不用先给号，也不交草稿。写了新号的提交，等这些号登记进台账、导出写进快照之后才推送：引用快照中还没有的号，作业 `extractor` 不通过。
  - 给了哪几个号、给了谁，由项目会话记在续作文件里，交接时写进交接说明。没用完的，在任务关闭或交接时报给项目会话，由它给别的任务用；不写 `id.return`，不作废，任务会话之间不自己转手。
  - 不会撞号：号都由 `take` 逐个发出，台账代理记得哪些发出去了还没有用到。任务会话派出的代理照旧不取号，由任务会话把号写进它的提示或稿子。
  - ADR 号不先给：写 ADR 时才要 1 个。
- **大小**（负责人 2026-12-04 定，OD-D214 第 3 题）：每次领的号数按前缀的单日最大分两档，每版过门时以上一版的读数复核（切换之后读台账中按项目的登记量），单日满 20 个的每次领 10 个（ADR-0080 决策 12）。

| 前缀 | 每次领 | 依据（切换以来的单日最大，2026-12-24 重取） |
| --- | --- | --- |
| `KD`、`UD`、`DD`、`OD-D`、`CD`、`OD-K`、`OD-C` | 10 | 44、52、38、26、62、42、35 |
| `MD`、`FD` | 5（发现类的起点） | 8、7 |
| `OD-U`、`OD-M`、`OD-F` | 3（决定类的起点） | 18、16、8 |
| `ADR`（共用） | 1（写 ADR 时在线领，不预租、不补足、不交还） | —（负责人 2026-12-07 定，OD-D301 第 2 题） |

表中没有列名的前缀照起点：发现类每次 5 个，决定类每次 3 个，只给已立项的项目（[项目键表](#项目键表) 中填了主线字母的）；冻结的项目没有大小，领不了号（设计定，`koine/0.4/A05/T02`；新项目立项不改本表，每版过门复核时要改才加行）。

- **补足与成批。** 剩 1 个且在线时补领一段（ADR-0076 决策 31），先给出去的号算已经用掉；成批登记之前，项目会话在线一次领足所需的数（krepi 的答复）。租约用尽而 homelab 不可达时，写入工具报“租约用尽”、不登记，等恢复；不设本地应急加租（ADR-0076 决策 7）。
- **作废。** 未用的号只能在该项目的阶段关闭（阶段门的关闭记录合并之后，项目会话写 `id.void`）或回退时作废：阶段关闭时不是必须作废，可以留到下一版接着用；关闭记录指标签为 `v<阶段>.0` 的检查点记录，过门不写检查点记录的项目（现为 kyto），指结论为该阶段关闭的过门记录：`kind: review`、不写 `task`、放在该项目的历史目录、文件名为 `<日期>-stage-gate-<阶段>-review.md`，守卫从文件名取阶段，它合进 main 之前仍答 `void-too-early`，别的 `review` 记录不放行；从文件名判不出结论，由写 `id.void` 的项目会话负责核对（`koine/0.4/A05/T01`，DD-532）；回退时未用的都作废（[切换、回退与演练](#切换回退与演练)）；任务关闭与项目会话的交接不收回租约（交接说明写租约的状态；任务会话手里没用完的号照“先给任务会话几个号”一条报给项目会话，也不作废）；作废的号不再分配，不自动收回（ADR-0080 决策 11，修订 ADR-0076 决策 7 的“在任务关闭时”）。回退之后（台账中该项目最近一次切换为 `rollback`），项目会话写的 `id.void` 虽因台账生效表该行读“已回退”而为 shadow 模式，凡落在该项目正式租约中仍在租的号段的，都作用于正式的租约（T58 显示作废），回退时写的与此后阶段关闭时写的都是；试写的租号作废仍只在影子中（负责人 2026-12-07 定，OD-D303）。台账已租出 ADR 号之后的回退，另把该项目领取的 ADR 号中 main 上没有文件的（已领、未合并）作废（负责人 2026-12-08 定，OD-D331）。
- **下限。** 某项目导入时，各前缀以该项目各页（含已关闭阶段）、记录、ADR 与数据文件中提及的最大号为下限（不只看表：DD-187 只在 ADR 与记录中）；取的是文中提到的最大号，别的项目的记录与数据文件中提到的、举例用的大号也算，只会多跳过几个号、不会撞号（负责人 2026-12-18 定接受跳号，OD-D596；`koine/0.4/A05/T01` 照旧，0.3 的 DD-410），再导入之前先看一眼导入报告里的下限（`events.jsonl` 中 `id.floor` 各条，带出处）；影子期的连续镜像随时更新；回退之后以台账中分配过的最大号（含作废）为下限（ADR-0076 决策 13）。从立项起就用台账的项目没有导入、没有下限，号从 1 起。ADR 号照 ADR-0076 决策 7：五个项目都为“台账”之前照现行规则在 git 上取；之后以最后一个项目切换时 main 上 `docs/decisions/` 的最大号为下限，由导入器在那次切换导入时写 `id.floor`（前缀 `ADR`）（负责人 2026-12-07 定，OD-D301 第 4 题）。之后有项目回退时，各项目都回到 git 取 ADR 号，下限取台账中分配过的最大 ADR 号（含作废）与 main 上 `docs/decisions/` 的最大号中较大的一个，写在回退项目状态页的下限一行（负责人 2026-12-08 定，OD-D331）。本节讲 ADR 号的各条中，“五个项目”指 koine、kalyx、kosmo、kyto 与 krepi，“有项目回退”只数这五个：krino 有没有切换、回不回退，都不改这五个项目怎样取 ADR 号；krino 切换之前与回退之后，其余项目照旧在线领号，krino 的 ADR 号由 koine 的项目会话代领（写法见下面“没有租约的项目的 ADR”一条），它的下限一行不写 ADR 号的下限；krino 回退时，它自己领取、还没有合并的 ADR 号照“作废”一条作废（负责人 2026-12-22 定，OD-D661）。
- **新分配的号与引用。** 新分配的号指此前在 git 与台账中都没有分配过的号，含 `findings`、`resolves` 中首次出现的号（五个项目都为“台账”时另含新 ADR 的号）：已切换项目的记录中，它须已租给本项目，并验租约的签名。引用已分配的号只核对它已在台账中，或不大于该前缀导入时的下限（ADR 号为上一条的下限）；引用别的项目的号照同一条，不要求属本项目（ADR-0076 决策 7、10）；台账生效表中还没有行的项目（kamp 已由 `koine/0.4/C00/T00` 加行，现在没有这样的项目），号只在 git 中，这两样核对都不核它（`koine/0.4/A05/T02`）。新 ADR 的号（负责人 2026-12-07 定，OD-D301 第 2、3 题）：共用前缀 `ADR`，哪个项目写 ADR 就由它的项目会话在线领 1 个号（不预租、不补足、不交还），号记在领取的项目名下，租约用尽而 homelab 不可达时报“租约用尽”、等恢复；PR 新加的 `docs/decisions/<nnnn>-*.md`，号须已租给它 YAML 头 `projects` 所列项目之一，并验租约的签名，号被作废的仍报 `adr-numbering`。`adr-numbering` 要求的连续（main 上的 ADR 号与占位合起来从 0001 起不缺号）以台账中在租的 ADR 号与作废的号都为占位：已领、未合并的号（含后领的号先合并时），领了不用、还没作废的号，都不算缺号；CI 入口、推送程序与 `npm run sync -- --worktree` 读得到 `ledger` 分支就读这些号、不看台账生效表（最后一个读“台账”的项目也回退之后照读），没读到时照实写明没读与原因（负责人 2026-12-08 定，OD-D338）。核对由 `koine/0.3/A05/T01` 实施，ADR 号一侧由 `koine/0.3/A03/T01` 接上。
- **没有租约的项目的 ADR**（0.3 的 DD-466，`koine/0.3/A04/T07`）：ADR 号从台账领时，没有切换到台账（不在台账生效表中，或为“影子”；立项 PR 还没有合并的新项目同样）、没有租约的项目（现在没有：krino 已由 `koine/0.3/C01/T05`、kamp 已由 `koine/0.4/C00/T00` 切换）与 `projects` 只写 `build` 的 ADR，写不了 `id.lease`，它的 ADR 由 koine 的项目会话代领 1 个号，ADR 的 YAML 头 `projects` 另写 `koine`，号即合上一条“租给 `projects` 所列项目之一”的核对。

### 写入者

- **只有会话写**（负责人 2026-12-03 定，OD-D197 第 6 题）：写入工具只由会话调用，即各项目的项目会话（koine 的协调会话即其项目会话），与调度器上线之后的任务会话（只写自己任务的事件与宣称，不写取新号的事件；自己任务的提问除外，见下文“任务会话的提问”一条）。会话派出的代理与工作流（含调度器上线之前代行任务的代理）只起草：交回写入工具的预演输出或事件草稿，会话核对后写。
- **取新号的事件**（发现的登记、`decision.open`、`id.lease`）只由持有租约的项目会话写（OD-D214 第 2 题），只有下一条一个例外；号可以先给任务会话写进记录与草稿（[编号与租约](#编号与租约) 的“先给任务会话几个号”一条）。
- **任务会话的提问**（负责人 2027-01-01 定，OD-D732；细目为设计定，`koine/0.4/A02/T03`）。网站开的任务会话有事要问负责人，用它的工具 `ask` 问；程序替它取号、写 `decision.open`，不经项目会话。
  - 只限自己任务的新题：`tasks` 恰好是它自己那一个任务，`asked_by` 与 `actor.label` 都是由任务推出的会话名（如 `Koine 0.4 A02/T03`）。发现、更正、ADR 号照旧只由项目会话写。
  - 守卫另核四样，不合即拒：题面至多 600 个字，选项 2 至 6 项、每项至多 300 个字；认得出样子的密钥、邮箱、本机路径、只在内部用的地址与主机名不收；每个任务每 24 小时至多 12 题；同时没有答的至多 8 题。不用再问的题，请项目会话了结。
  - 回答只收两种：负责人在网站上签的，或项目会话照回答文件转录的。任务会话不能转录自己登记的题。
  - 租约里的号不够时，台账代理自己补领：`id.lease` 的 `actor` 写 `session` 为 `project`、`label` 为 `ledger-agent`。这不是项目会话领的，也不表示任务会话能写 `id.lease`。
  - 守卫照写入者自报的会话种类判，分不出会话是网站开的还是在 App 里开的。在 App 与 Antigravity 里开的任务会话，怎样问照各项目原来的做法；要登的号，仍由项目会话登记，不用写入工具自己登：登了，回答也送不回去。
  - **从什么时候起。** 新的台账代理装好、由 koine 的项目会话告知之后。在那之前照旧由项目会话登记，任务会话写了会以 `not-project-session` 被拒。
- **证明会话**不写台账、不领号；与它有关的事件（它那一批的批内阶段、等它时 `counterpart` 的 `on`）由项目会话代写，`actor.role` 写 `proof`（负责人 2026-12-04 定，OD-D214 第 4 题）。云端会话只写记录（ADR-0076 决策 5）。
- **认项目**（ADR-0076 决策 5 的细则）：台账代理按对端进程的工作目录认项目。实现仓库在 `worktrees/<仓库>/` 下的 worktree 归该仓库的项目；koine 的 worktree，目录名以项目键加 `-` 开头的归该项目（如 `kalyx-0.2-cd57`、`kosmo-f08-t01-b2`），其余归 koine（如 `0.3-g00-t05-b2`）；主 checkout（`repos/<仓库>`）、`/Volumes/Repository`、`Calculator/` 等不在 worktree 中的目录拒绝，每次调用回到开工目录（`/Volumes/Repository` 或 `Calculator/`）的会话要先进入 worktree；从 `tools/skills/` 或 `skills-live` 运行即拒；`actor` 与认出的项目不同、或写别的项目的主体，拒绝。项目会话不在任何 worktree 中时（如两批之间 worktree 已清理），不属任务的事件（如 `decision.open`、`decision.answer`、`id.lease`、`id.void`、项目级的 `notice.send`、`notice.ack`、`slots.set`）先进台账代理的待发队列、这时不认项目也不签名，队列按条目声明的项目分开；会话下一次在 worktree 中运行写入工具时，台账代理只补交声明的项目与该 worktree 认出的项目相同的条目，照该 worktree 认项目、签名，补交前照离线待发重算守卫，其余留在队列；不另设长期的 worktree（kosmo 的答复，所提两种的第二种）。
- **签名**照 ADR-0076 决策 6：会话、对账器、导入器与导出器的事件由台账代理签名；负责人的回答 0.3 由项目会话转录（`decision.answer`，`source: transcribed`），原文只认 [负责人的回答文件](#负责人的回答文件)；负责人在站点上签名的回答，原文是台账中验过签的那一条（事件的种类与载荷由 `koine/0.4/A02/T00` 加）。
- **离线待发。** homelab 不可达时，台账代理把签好的事件连同 `expect` 存进本机的待发队列，恢复后按写入次序补交；补交前在 `atlas/shared` 的守卫上按台账当时的状态重算，不合的驳回并通知会话，不静默改写；租约内的号离线照常使用。

### 负责人的回答文件

会话转录的负责人回答只以回答文件为原文，本节的文件只管这一种（负责人 2026-12-03 定，OD-D197 第 7 题的更正；2026-12-04 定现在就改，OD-D203 第 22 题）。格式是 2026-12-04 起各项目所用的过渡格式（项目组工件目录 `doc-governance-2026-11-17/koine-03/answer-files/format-interim.md`，SHA-256 以 `7d257e5c` 开头；OD-D204 第 1 题），键与含义不变，另加转换出的文件的出处（ADR-0080 决策 15）：

- **何时、放在哪里。** 每次作答（一轮问题工具，或负责人在对话中说的一个决定）之后立即写一个文件，一次作答一个文件；放在本项目的项目组工件目录（不入库），文件名 `owner-answers-<回答号>.json`。回答号在项目内唯一，接各项目原有的序列：krepi 接 `owner-answers.md` 的项号（`krepi-<n>`），kyto 接 `decisions.md` 的批号（`kyto-<N>`），krino 接 `decisions.md` 的题号（`krino-<n>`；立项之前的第 1–40 题留在 `decisions.md`），kalyx、kosmo、kamp 与此后立项的项目写 `<项目键>-<UTC 时刻>`（如 `kalyx-20261204T0915Z`），koine 自 OD-D531 之后的作答起（首份为 `koine-20261213T1054Z`）同写 `koine-<UTC 时刻>`、此前用这次作答登的 `OD-D` 号（登不登号见下文“登不登号”一条）；转换出的文件照 `koine/0.3/C00/T05` 开工记录所写的回答号。UTC 时刻写到分或写到秒都可。
- **签名的回答不写文件。** 负责人在站点上以通行密钥签名作的回答，原文是台账中验过签的那一条，不写本节所说的文件；它的回答号各项目（含 koine 与此后立项的）一律是项目键加 UTC 时刻到秒，由程序给（[回答与命令的引用](#回答与命令的引用)）。
- **内容。** UTF-8 的 JSON 对象，键如下表：

| 字段 | 必填 | 值 |
| --- | --- | --- |
| `answer_id` | 是 | 回答号 |
| `number` | 是 | 这次作答登进的决定编号的列表；没有为 `-` |
| `task` | 是 | 任务编号，只写一个，不写列表；不属任务的写 `-`；一次作答涉及几个任务的，`task` 写主任务，各题所涉的写进该题的 `tasks` |
| `batch` | 否 | 批号（整数） |
| `tool` | 是 | `AskUserQuestion` 或 `对话` |
| `asked_by` | 是 | 提问的会话名 |
| `answered_before` | 是 | 写文件时读的 UTC 时刻（`date -u`，不估） |
| `answered_at` | 否 | 确切的作答时刻 |
| `context` | 否 | 负责人提出问题时的原话等背景 |
| `questions_source` | 否 | 题目草稿的路径与 SHA-256 |
| `answers` | 是 | 列表，每题一项：`header`、`question`、`options`（列表，每项 `label` 与 `description`，照问时原文与次序，推荐项照原文带 `(Recommended)`）、`answer`（所选的标签原文，自由作答照原话），可选的 `no`、`note`、`tasks`（这一题所涉的任务编号的列表；不写时同顶层的 `task`（2026-12-24 及以前写成的文件不这样推，看它的 `context`），顶层写了任务而这一题不属任务的写 `[]`）；更正时另有 `first_answer` 与 `correction` |
| `source` | 否 | 只在 `koine/0.3/C00/T05` 转换出的文件：对象，`path`（原文在项目组工件目录中的路径）、`locator`（节标题、项号、题号或表格行）、`sha256`（该段原文的 SHA-256），三个键都要有且非空；缺了的不算转换出的文件：缺哪个键算一处不合，其余照新写的文件核 |

- **原文没有的值。** 转换出的文件中，原文没有的必填字符串写 `原文无`（选项只有标签的，`description` 写 `原文无`；没有选项的，`options` 写 `[]`）；时刻照原文，原文没有的同样写 `原文无`，不以转换时的时刻充作。会话新写的文件不写 `原文无`：选项问时没有说明的，`description` 写空串 `""`。
- **更正。** 负责人说选错、重问时不改原值：在该题加 `first_answer`（原选）与 `correction`（重问的时刻与说明），`answer` 写新选，文件其余不动。转录之后才更正的，另写一条带 `corrects` 的 `decision.answer`，记更正后的 SHA-256；旧事件的 SHA-256 不再与文件相符，以更正事件为准。
- **负责人主动说的话。** 没有提问、负责人自己说的决定，同样写一份，上表中必填的键一个不少：`tool` 只写 `对话`，`asked_by` 写收到这句话的会话名；一次说了几个决定的写在同一份，`answers` 一个决定一项，`header` 写短标题，`question` 写 `（负责人主动说的话，没有提问）`，`options` 写 `[]`，`answer` 照原话。背景写进 `context`，会话怎样理解写进该项的 `note`。样例（内容是编的）：`atlas/tests/fixtures/ledger/owner-answers-owner-message.json`。
- **转录。** `decision.answer` 的 `file` 写回答文件在项目组工件目录中的路径，`sha256` 是该文件全部字节的 SHA-256；原文不入库。写入工具在预演时照上表核对必填的键，不合的不写，说明是第几题、哪个键、该写什么；台账已登的旧文件照旧，不重写。
- **一个决定分几轮问完**（0.3 的 DD-286，[ADR-0122](../decisions/0122-koine-signed-references.md)）。每轮照上文各写一个文件，各有一个回答号。全部答完才转录一次 `decision.answer`：`file` 与 `sha256` 写最后一轮的；`answer` 写各轮合起来的答复，末尾写“前几轮：”与其余各轮的回答号，以“、”分隔。最后一轮要负责人在站点上签的，提问时以 `earlier` 列出前几轮的回答号（`decision.open … --earlier …`，已经提过的以 `--corrects` 更正）：负责人看得见，签的内容也包括它们。这一轮没有文件，“前几轮：”由程序写进 `answer`。记录的 `answers` 把几轮都列上。快照的 `answer_file`（T57）因此只指最后一轮，其余几轮从 `answer` 的末尾查。各题能各自成立的，不算分几轮：可以一题一个决定编号，答到一题转录一题，不必等同一批的都答完。以前的决定不补。
- **转给别的会话。** 项目会话替任务会话问的，把答复转过去时附回答文件的路径与完整的 SHA-256；任务会话核对文件之后才照做，没有附的只当消息，不当授权（由“只以回答文件为原文”推出）。签名的回答附回答号，照台账核对。
- **状态页。** 切换之前，“已决定”一行照各项目现行写法登记，“记入”可另写回答文件的路径；登不登决定编号照下一条。
- **登不登号**（各项目共用；负责人 2026-12-13 定，OD-D543、OD-D544，引法由 OD-D545 定，[计划变更](../../progress/history/koine/2026-12-13-answer-numbering-shared-plan-change.md)；细目取自 koine 原有的一条，其细目与拿不准时登号为设计定，随 OD-D531 的 [计划变更](../../progress/history/koine/2026-12-13-answer-numbering-review-plan-change.md) 审阅，“照那一项登号”一句为设计定，随本条的计划变更审阅）：每次作答照上文写回答文件，登不登号都写（OD-D544）；只有影响计划、范围、规则的回答登决定编号，其余只留回答文件、不登号：不进状态页的“已决定”，台账中也不写 `decision.open`、`decision.answer`（事件的载荷照旧引它的不在此限，如 `batch.open` 的代理数、`task.pause` 的 `decision`）。登号的：计划，即任务行、判据与判据的读法（含一次性的放宽、验证的做法与加前提；碰到停止条件时负责人只对本批认可、不做计划变更的例外与读法也在此列，如把冻结清单之外的改动计入某项、只管本批的一条读法）、分母、推进队列、预算、批次的划分、拆分、取消、实例化，把发现并入或交给某个任务（含从 DEFERRED 移回），活动位数 N 与负责人另行指定、让出的活动位，计划变更、实例化与 ADR 的批准（含批准的方式）；范围，即目标全集、版本的内外、计划外功能的做法与产品的口径；规则，即规则页、模板、skill 与 ADR 的决策，组织与仓库的设置，长期的部署设计、权限与凭据（含接受残余风险的取舍），长期的上限、授权、读法与派法（如同时运行的代理数、“以后同类照做”、档位的对照表），被反复照用而规则页上没有的记录形式；另有 [TS-07](task-scoping.md#开工与执行) 第 8 项的选型。只留回答文件的：开工与开批的时机，这几批的代理数与派法，照默认或只为几批定的档位，任何 PR 的合并批准（含改规则页或仓库设置的 PR），单次的清理、实机步骤与标签的授权，作业的先后与一个窗口内的并行，额度与用量，本机的操作，征询与告知的时机，事实值的确认，只登记、承接写“—”、留到下一版或转交别的项目的发现处置，以及由发现承载的维持现状（对计划、范围、规则的题答维持现状而没有发现承载的，照下句拿不准的登号）。一次作答中有一题要登，只给该题登号；一题兼有两类，或拿不准属哪一类的，登号。合并批准同时是计划变更、实例化或 ADR 的批准时，照那一项登号（登的是内容的批准，不是合并）；组织与仓库的设置本身的取值仍属规则一类。各项目的编号前缀（各交付计划的编号表）与登在哪里照旧：切换之前登进当前阶段状态页的“已决定”，切换之后为台账中的 `decision.open` 与 `decision.answer`；本条统一登不登与引法。网站开的任务会话用 `ask` 问的一律登号，只留回答文件的那几类（如合并的批准）也一样（由 `koine/0.4/A02/T03` 的 D1 与 OD-D732 推出：题要进台账为待决，就要有号；[写入者](#写入者) 的“任务会话的提问”一条）；这样登的号，由该任务下一份记录的 `resolves` 列上，与别的决定一样，不列的，快照的“记入”一直空着。记录与 PR 正文引不登号的回答，写回答文件在项目组工件目录中的路径与完整的 SHA-256（同 `decision.answer` 的 `file` 与 `sha256`），不列进 `resolves`；登不登号，回答号都列进记录的 `answers`（[回答与命令的引用](#回答与命令的引用)）；签名的回答没有回答文件，登不登号照本条分，引用照该节；已合并的记录不改引法。本条自 OD-D543 的计划变更合并起适用于此后登记的回答（含此前作答而尚未登记的）；此前已登的行（含当时在途 PR 中已写的）照留、不回收。

### 导出、对账与重建

- **`ledger` 分支**（ADR-0076 决策 8）：`events/<UTC 日期>.jsonl`（只追加）、`snapshot/<项目>-<阶段>/` 下的快照（[T56](#t56-台账快照任务)–[T61](#t61-台账快照发现)）与同格式渲染的状态页（页首写“由台账生成，非权威”；项目已切换、同一次导出写出 T56 时，里程碑表照 T08 由 T56 中任务的状态推出，任务表每个 T56 任务一行、说明一格写已勾的判据、批次与批内阶段和最新合并的记录的链接，页首另写“里程碑与任务由台账推出”一行；抽取器以同一次导出的 T56 核对带这一行的页的里程碑行，不带这一行的页只给 info（`koine/0.3/A05/T06`，0.3 的 DD-408）；被检提交的计划没有定义或已取消、而同一次导出的 T56 列出的任务（里程碑为 T56 列出其任务的），其行在带这一行的页上的 `stage-status-undefined`、`stage-status-cancelled` 与 `join-status-unknown` 只给 info（同一行的其余诊断照报），T56 没有的照报（`koine/0.3/A05/T07`，0.3 的 DD-417、DD-409））、`HEAD.json`（`seq`、`hash`、`reconciled_through` 与导出时刻）；有新事件时 ≤30 秒一批、一个提交；快照只在变化时重写；推送它不触发工作流。
- **旧阶段的快照**（0.3 的 DD-214，OD-D285 第 1 题；`koine/0.3/A05/T02`）：项目换阶段之后，旧阶段 `snapshot/<项目>-<阶段>/` 下的快照照导出保留，不删、不再重写；读导出的一侧（抽取器、切片与回放）在分支头上只读 [台账生效表](tracking.md#台账生效表)“阶段”所指阶段的目录，读的提交上该表写旧阶段时读旧阶段的目录；切换之后关闭的旧阶段，抽取器只取各任务的状态与决定、发现的定义，供推进队列、链深与“引用有没有定义”使用，不判它们的页（`koine/0.3/A04/T07` D2，OD-D641，0.3 的 DD-461、DD-378）：导出已写出新阶段的渲染页时，取 `events/` 重放得到的投影与登记各条的事件（含切换时导入的行），不读旧目录；导出还没有新阶段的渲染页时（实例化 PR，与它合并之后、导出写出新阶段之前的 PR），读导出中该项目最近一个有渲染页的旧阶段的目录（早于新阶段、不早于切换时所在的阶段；导出中没有 `cutover` 事件的不设这一下限），更早的照前一种取，不看第一父上该表写什么（取代 `koine/0.3/A04/T03` 的第一父读法，OD-D564、OD-D565）；分支列出而 git 读不出的快照文件报 error 并写明路径，不当作还没有写出（0.3 的 DD-463）；门只核对当前阶段的目录。
- **规则集**（负责人 2026-12-03 定，OD-D198 第 16 题）：目标 `refs/heads/ledger`，禁止删除与非快进，限制创建与更新，绕过名单只有“部署密钥”一类（始终），`enforcement` 为 `active`；只有导出一把可写的部署密钥，另有台账代理克隆 koine 用的一把只读部署密钥（负责人 2026-12-09 定，OD-D377；只读密钥推送不了，绕过名单对它不起作用），加别的部署密钥要负责人批准。写入与回读的做法见 ADR-0080 决策 19。
- **以谁为准**（ADR-0076 决策 9）：顺序与实时以服务端的 `seq` 为准；已导出的事件以 `ledger` 分支上验过的为准，服务端与它不一致时从它重建；宣称以 main 上合并的记录为准；计划内容以 git 为准。

### 指向页

- **格式。** 已切换项目当前阶段的状态页保留 `## 里程碑`、`## 任务`、`## 活动位数`、`## 下一步`、`## 待负责人决定`（含 `### 已决定`）、`## 发现登记`（含 `### 已处置`）的标题与锚点，每节一句“本节的内容在 atlas 台账”，链接 atlas 的对应页与 `ledger` 分支上的渲染页；页首只留标题、一句说明与项目的链接（规则、计划、目标全集），“更新时间”一行删去。krepi 的索引指向页另链接各里程碑指向页，里程碑页只留标题与一句。
- **例外节**（负责人 2026-12-04 定，OD-D203 第 9 题）：下列内容留在指向页、由所列的 PR 改；“不改”的核对（`koine/0.3/A05/T01` D3）把它们列为例外，渲染页不复制它们，渲染页的核对（`koine/0.3/A05/T02` D3）跳过它们：

| 项目 | 内容 | 由谁改 |
| --- | --- | --- |
| krepi | `## 版本检查点`；页首“每周运行：最新一份记录”一行 | krepi 的检查点记录与每周运行记录的 PR |
| kalyx | `## 版本检查点`，含检查点表之后的“krepi 到达预警”一段（只留预警条件、两个 krepi 编号的位次与“截至……未触发”或“已触发”一句；“已开工”清单在 kalyx 的切换 PR 中删去，由台账中生效的开工给出） | kalyx 的检查点记录的 PR；改位次的 krepi 计划变更 PR |
| kosmo | `## 版本检查点` | kosmo 的检查点记录的 PR |
| kyto | `## 样件登记` | kyto 的样件记录的 PR，只改当前阶段的页；新阶段的实例化 PR 把上一阶段的页上仍在用的行照原顺序抄到新页，上一阶段的页此后不改（[T15](#t15-状态页样件登记)；负责人 2026-12-21 定，OD-D633） |
| krino | `## 版本检查点` | krino 的检查点记录的 PR（负责人 2026-12-22 定，OD-D661） |

表中没有列名的项目，例外节是 `## 版本检查点`，由它的检查点记录的 PR 改（设计定，`koine/0.4/A05/T02`）；koine 没有例外节。要别的例外节，立项时在表中加一行，代码随之加。

- **进度总览。** 已切换项目在 [进度总览](../../progress/README.md) 项目表中的“工作状态”一格写 `见台账`，由台账推出，现行检查不核对该格；“当前权威记录”的第一个链接仍是指向页（负责人 2026-12-03 定，OD-D198 第 10 题；T16）。
- **可达。** 已切换项目的记录与指向页照 [入口可达](documents.md#入口可达) 中已切换项目的一条算可达（OD-D198 第 11 题）。

### 切换、回退与演练

- **切换之前登号**（0.3 的 DD-403，OD-D650）：切换 PR 不登所切换项目的新号。镜像在它的合并提交上对该项目只读号的下限与记录、不读状态页的表，在它里面才登的决定与发现进不了台账；租约从下限之上取，已写进 git 的号合并之后也不能照原号补登。准备切换期间该项目的决定与新查出的发现，先由切换 PR 之外的 PR（该项目的记录 PR，或一个维护 PR，[先例](../../progress/history/maintenance/2026-12-17-c01-t00-b2-registrations.md)）登进状态页，等镜像导入、`ledger` 分支上读得到，再把 main 合进切换 PR 的分支；切换 PR 的记录要记入这些决定的，只以 `resolves` 写，`findings` 不列该项目的新号（别的已切换项目从租约取的号照常列）。赶不上的等 `cutover` 之后从租约取号再登记，取号之前不把号写进 git；合并之后才看到有号写进了 git 而没有进台账的，从租约另取新号登记，发现在 `origin`、决定在 `question` 中写明原号，原号算用过、不再分配（“赶不上的”起为设计定，随[维护记录](../../progress/history/maintenance/2026-12-22-key-names-and-cutover-numbers.md)审阅）。回退之后再次切换的同样。
- **切换**（ADR-0076 决策 12）：切换 PR 把该项目当前阶段的状态页改为指向页，改进度总览一行与台账生效表一行（状态改为“台账”），照 ADR-0080 决策 32 改该项目的护栏 10 与依赖状态页的句子；合并之后写 `cutover` 事件，写入工具对该项目改为 `ledger` 模式，导入器停止镜像它。切换时仍未决的决定，项目会话在切换 PR 合并之后以更正事件补写 `tasks` 与 `criteria`（导入器不从文字读）。
- **从立项起就用台账**（负责人 2026-12-23 定，OD-D676；`koine/0.4/A05/T02`，[实例化记录](../../progress/history/koine/2026-12-23-0.4-instantiation.md)）：OD-D676 之后立项的项目不先手写、后切换（此前立项的 kamp 不在内，照本节其余各条由 `koine/0.4/C00/T00` 切换，OD-D674）。立项 PR 在 [台账生效表](tracking.md#台账生效表) 直接加一行“台账”，当前阶段的状态页一开始就是 [指向页](#指向页)，进度总览写 `见台账`，[项目键表](#项目键表) 一行填全前缀、决定字母、主线字母、代码的形状与“依赖可跨项目”，交付计划“护栏”一节末尾有链深上限的小表（[T63](#t63-交付计划链深上限)），项目键只用小写字母（阶段页、计划视图与认项目都照这个写法读），交付计划的护栏 10 与讲工作态在哪里的句子照已切换的写法。它没有“影子”、导入、影子对照、切换演练与切换 PR；各规则页中“已切换的项目”都含它，“自切换 PR 合并起”对它读作自立项 PR 合并起。
  - **合并之后**，该项目的项目会话依次写：`cutover`（`stage` 为立项的阶段，`commit` 为立项 PR 的合并提交，`deadline` 写它的合并日）；两种前缀的 `id.lease`；立项 PR 中用过的号照原号登记（`decision.open` 与 `decision.answer`，`finding.open`）；`slots.set`。`ledger` 分支上读得到之后，才开本项目的下一个 PR；在那之前别的项目也不引它的号。
  - **编号。** 立项 PR 中的发现与决定从 01 起自己编：该项目没有导入，也就没有下限，租约从 1 起给号；登记完立项的号，才取新号。“切换之前登号”一条不适用。立项记录的 `resolves` 要列全立项 ADR `concludes` 的号。立项 PR 不带任务的开工记录：那时台账中还没有这个项目，对账器不确认它带来的记录所写的宣称，只从中读出各个决定记入何处。
  - **不设回退。** 没有切换之前的手写页可以退回，也没有 30 天的窗口；真要改回手写时另做计划变更，以 `ledger` 分支上的渲染页作底稿，页首与各节导言手工改（同 OD-D643 的口径）。立项 PR 合并之后要撤回的：还没有写过该项目的台账事件时，直接撤回，再立项时 `cutover` 的 `commit` 写后一次的合并提交；写过事件的，不删生效表与项目键表的行，先告诉 koine 的项目会话，另做计划变更。
- **回退**（ADR-0076 决策 13）：自 `koine/0.3/A02/T01` 收口的 PR（koine#1693）合并起，抽取器不再以旧读法读已切换项目切换之后的手写状态页，台账生效表写“已回退”即报 error；要退回，先以单独一个 PR 撤掉它，再照本条做（负责人 2026-12-22 定，OD-D653；撤的时候留下什么、镜像何时换，见 [atlas/README.md](../../atlas/README.md#rollback)）。以下是撤掉之后的步骤：回退 PR 把台账生效表中该行改为“已回退”、状态页渲染回现行格式；台账写 `rollback`，该项目未用的租约作废；回退之后取号以台账中分配过的最大号（含作废）为下限。koine 回退之后再次切换的任务行含影子、切换与试点（≥3 天，驳回为 0 或都已登记 DD）三条；`koine/0.3/C01/T01`–`koine/0.3/C01/T04` 的合并条件“koine 试点合格”读作最近一次切换的试点；`koine/0.3/C01/T00` 已关闭时不重开，回退时尚未关闭的，同一份计划变更把它未勾的切换与试点判据移到新任务行，新任务行在推进队列中排在 `koine/0.3/C01/T00` 之后、`koine/0.3/C01/T01` 之前。回退 PR 的检查有三种读法（`koine/0.3/A04/T07` D3）：恢复的状态页与里程碑页上新增的行不判 [裸引用](#引用的写法)；切换期间登记的低级行不判分级前缀（[计划与状态页的表](#计划与状态页的表) 中“检查”一条）；命令写出的“下一步”，剩余预算只写规模、第一段的上限（不带括注）与已用（[T10](#t10-状态页下一步)）。回退 PR 的记录链接切换期间新写、状态页又不链接的维护记录（0.3 的 DD-377）：最后一个“台账”项目回退之后，[入口可达](documents.md#入口可达) 不再把 `progress/history/maintenance/` 下的维护记录算作可达；该记录自己也要由恢复的状态页链接：“已决定”的“记入”没有指到它时（切换期间没有要由这份记录记入的答复），在页首手工加一处。切换之后已实例化下一阶段的项目不支持以命令退回；真要退时另做计划变更，并补代码或手工改页（负责人 2026-12-21 定，OD-D643，0.3 的 DD-400）。
- **演练**（ADR-0076 决策 33）：代表 PR 的清单每个项目一份，在演练提交上冻结：每种带键的记录各一份（开工、批次、关闭、停止、决定、计划变更（含新任务行与 `criteria_reopened`）、负责人暂停，该项目用过的 `review` 与 `reply`），新阶段的实例化（新状态页直接是指向页），连同其后的两步：实例化合并之后、导出写出新阶段之前读再下一个 PR，导出写出新阶段之后再读一次（`koine/0.3/A04/T07` D4），发现的登记与处置，跨项目的引用，旧记录的回填，该项目例外节的改动，检查点记录或样件记录。探测分支以 main 加该项目的切换改动为基，代表 PR 以探测分支为基，在本机以 required 作业 `check` 的同一组命令（抽取器一步为 `npm run -s ci-extract -- --rev <提交> --work <新目录>`，见 [提交前检查](../../CONTRIBUTING.md#提交前检查)）逐个运行，或在测试仓库上跑；“台账引用”一步用测试服务导出的 `ledger` 分支与测试公钥（同 `koine/0.3/A05/T01` D5）。演练报告写清单 @ 演练提交、各 PR 的结果与输出的 SHA-256。回退演练在切换之后的提交上跑回退命令的第 1 步（[atlas/README.md](../../atlas/README.md#rollback)；提交已含 `koine/0.3/A02/T01` 收口的 PR 的，先在同一个本地分支上撤掉它），手写的部分照补，提交留在本地、不推送；清单另有抽取器一步：以同一条 `ci-extract` 读这个提交，error 逐条写明原因（`koine/0.3/A04/T07` D4）。从立项起就用台账的项目不做切换演练，由 `koine/0.4/A05/T02` 的入库用例代替。

## 表类型

本节是 koine 文档中有机器读者的表与数据文件的规格（[ADR-0078](../decisions/0078-koine-table-spec.md)；比较提案 [`koine-table-spec.md`](../proposals/koine-table-spec.md)，盘点 [`g00-t00-table-types.tsv`](../../progress/data/koine-0.3/g00-t00-table-types.tsv)）。抽取器自 `koine/0.3/A01/T00` 起读本节，`atlas/` 中重复本节的常量随之删去；表与单元格（含三格）的门由 `koine/0.3/A00/T02` 实施（`atlas/extractor/spec-gate.ts`；诊断代码与用法见 [atlas/README.md](../../atlas/README.md#use)），自它最后一个 PR 合并日的次日，即该模块中的常量 `SPEC_GATE_FROM`，起只挡新写的内容与改动的行：提交日期早于它的不判（读工作树时没有这一条）；还没迁移的页与其中的类型列在过渡常量 `UNMIGRATED_PAGES` 中，只核对表头与每行格数，`koine/0.3/C00` 每迁一批，同一 PR 从中删去迁过的页。`ledger` 分支的快照（T56–T61）不经 PR，不限新写的行：自 `SPEC_GATE_FROM`（按 CI 运行之日）起，CI 入口读运行时 `origin/ledger` 的头，核对各项目当前阶段目录中已有的快照文件，其中的编号只核对形状与项目（OD-D269 第 2 题）。生效日之前本节只是规则文字，现行检查照旧。盘点中不入规格的表（没有机器读者的，冻结与归档材料，记录与 ADR 的正文）不受本节约束。

### 通则

- **找表。** 每类表在总表所写的页与节中，以表头认：表头去掉反引号之后逐格等于该类的列（列表的行序即表头的次序），或等于该类写出的变体。同一页中，节外与它表头相同的表是错误，不读。
- **行与格。** 每行的格数等于表头的格数；每格照该列的值类型写；“必填”为“否”的列没有值时写“—”。
- **值类型。** 列的值类型取下面的值类型表；“文字”只给人读，机器不从中读事实（ADR-0074 决策 4），其中的编号、链接与条目引用只作提及。
- **列表与句子。** “下一步”是编号列表，照所写的文法；仓库键与项目键自本节起写在表中。
- **规则的含义。** 各类所在的规则页写规则的含义；本节写形状，两处不重复（ADR-0074 决策 6）。

### 值类型

| 值类型 | 写法 | 例 | 说明 |
| --- | --- | --- | --- |
| 任务编号 | 照 [引用的写法](#引用的写法) “任务、里程碑”一行，末段为 `T` 加两位数字；表格中可加反引号 | `koine/0.3/G00/T00` | 须在阶段计划中有定义 |
| 里程碑编号 | 同上，没有 `/T` 一段 | `kyto/0.1/H00` | 同上 |
| 编号列表 | 任务或里程碑编号，各加反引号，以“、”分隔、不加空格；同一里程碑中相连的任务可写作 `Ta–Tb` 的区间；没有时写“—” | `koine/0.3/G00/T00`、`koine/0.3/G00/T05` | 里程碑编号代表其全部任务；可带括注的说明 |
| 判据键 | `D` 加正整数 | `D3` | 照 [批次记录](#批次记录) 判据行的写法列出几条 |
| 判据引用 | 照 [引用的写法](#引用的写法) “判据”一行 | `krepi/0.1/F01/T00#D3` | — |
| 发现编号 | 照 [引用的写法](#引用的写法) “发现”一行，前缀取 [项目键表](#项目键表) 的“发现编号的前缀” | `DD-186` | — |
| 决定编号 | 照 [引用的写法](#引用的写法) “负责人决定项”一行，字母取项目键表的“决定编号的字母” | `OD-D185` | — |
| 日期 | 照 [引用的写法](#引用的写法) “日期”一行 | 2026-12-03 | — |
| 标签 | `v<x.y>.0` 或 `v<x.y>.0-dev.<n>`，可加反引号 | `v0.3.0` | 版本检查点的次序见对应的表类型 |
| 版本 | 数字、点、数字，须是该项目版本表的一行（kosmo 暂记的版本照其版本表） | 0.3 | 三格中另有范围、“之后”与“起”的写法，见 [三格的文法](#三格的文法)。版本表的“版本”列另有以下写法：“x.y 起”与“x.y 之后”指自该版起、该版之后不再分版的一行；还没有定号的写“名称（暂记 x.y）”，次序未定的写“名称（暂记 x.y，次序浮动）”（OD-D666） |
| 位次 | 正整数；`P` 加数字的行不是任务，不进活动位 | 12 | 迁移之后 `P` 行写在推进队列表前的列表，表中只有任务行（ADR-0079 决策 7） |
| 整数 | 非负的十进制整数 | 14 | — |
| 路径 | 仓库内路径，可加反引号 | `plans/koine-0.3.md` | — |
| 路径规则 | 反引号中的路径规则，以“、”分隔；规则照 [文档类别与生命周期](documents.md#类别表) | `plans/*-[0-9]*.md` | — |
| 链接 | Markdown 链接 | [跟踪约定](tracking.md#工作状态与验证结果) | 格中第一个链接有含义时，所在的表类型写明 |
| 文字 | 给人读的文字，机器不从中读事实；其中的编号、链接与条目引用另作提及 | — | ADR-0074 决策 4 |
| 代码 | 形状取 [项目键表](#项目键表) 的“代码的形状”；代码目录中可写成链接到研究小节的代码 | `KM09`、`S01`、`ENG-VEC` | — |
| 代码列表 | 代码以“、”分隔 | KO02、KO08 | — |
| 工作状态 | `PLANNED`、`IN PROGRESS`、`BLOCKED` 或 `COMPLETE` | `IN PROGRESS` | 含义见 [跟踪约定](tracking.md#工作状态与验证结果)；进度总览只取前两个 |
| 验证结果 | `NOT RUN`、`PASS`、`FAILED` 或 `QUALIFIED` | `NOT RUN` | 同上 |
| 发现状态 | `OPEN`、`ABSORBED`、`RESOLVED`、`TRANSFERRED` 或 `DEFERRED` | `OPEN` | 含义见 [计划与状态页的表](#计划与状态页的表) 的“发现登记”一条 |
| 严重度 | `高`、`中`、`低` 或 `未分级` | `中` | 界定见 [发现](#发现)；`未分级` 只由导入器写（[ADR-0082](../decisions/0082-koine-findings-ledger.md) 决策 10） |
| 样件状态 | `已授权未下单`、`已下单`、`已到货` 或 `已开箱` | `已到货` | 只在 kyto |
| 预算单位 | `PR`、`批` 或 `atlas/ 的 PR` | `批` | `PR` 指按该项目读法表 TS-03 一格计入预算的 PR，默认是实现仓库的 PR，含 koine 或其他仓库时构成写在括注（ADR-0079 决策 11）；`批` 是 koine 的批，`atlas/ 的 PR` 是 koine 中 `atlas/` 的 PR；S01 的记录键与 S02 的预算列都用它 |
| 线名 | `A1`、`A2` 或 `G/C` | `G/C` | 只在 koine 0.3 的推进队列，退出：DD-190 的修复合并之后不用于取活动位，由 `koine/0.3/C00/T00` 删去该列（ADR-0079 决策 1、14） |
| 项目状态 | `进行`、`只建仓`、`归档` 或 `冻结` | `冻结` | 进度总览的项目表（ADR-0079 决策 12） |
| 台账状态 | `影子`、`台账` 或 `已回退` | `影子` | 台账生效表（[ADR-0080](../decisions/0080-koine-ledger-rules.md) 决策 23） |
| 前提关系 | `前提` 或 `锁定` | `锁定` | 前提表；锁定指锁定其他项目的标签 |
| 审查角色 | `review` 或 `verify` | `verify` | 记录 `reviews` 每项的 `role`：`verify` 是确认改正的复核（[ADR-0081](../decisions/0081-koine-record-fields.md) 决策 16） |
| 审查结论 | `pass`、`changes` 或 `fail` | `changes` | 记录 `reviews` 每项的 `verdict`；各项目结论的对照见 [ADR-0081](../decisions/0081-koine-record-fields.md) 附表 A |
| 档位 | `轻`、`中` 或 `强` | `中` | 代理的模型与推理等级分的三档，含义见 [ADR-0084](../decisions/0084-koine-agent-model-effort.md) 决策 7；用在 `batch.open` 的 `tiers` |
| 引用列表 | 任务、里程碑、判据或标签的引用（照 [引用的写法](#引用的写法)）与条目引用（照 [三格的文法](#三格的文法)），以“、”分隔 | `krepi/0.1/F01/T04#D4`、`kalyx@v0.1.0` | — |
| 是否 | `是` 或 `否` | `是` | — |
| 键名 | 反引号中的 ASCII 小写字母、数字、`_` 与 `-`，同一列中不重复 | `criteria_checked`、`plan-change` | YAML 头的键另照 [块的写法](#块的写法) 为 `snake_case` |
| 仓库键 | [仓库键表](#仓库键表) 首列的值 | `koine` | — |
| 项目键 | [项目键表](#项目键表) 首列的值 | `kalyx` | — |
| 类别键 | [类别表](documents.md#类别表) 首列的值 | `stage-plan` | — |
| 生命周期 | `active`、`reference` 或 `legacy` | `reference` | 同四类文档的 `lifecycle` |
| 列名列表 | 反引号中的列名，按次序以“、”分隔；列表列在列名之后紧接“（列表）” | `id`、`tasks`（列表）、`basis` | 见 [数据文件](#数据文件) |
| 落点 | 见 [三格的文法](#三格的文法) | 0.1、0.4 | — |
| 实例化状态 | `未实例化`、`已实例化` 或 `部分实例化` | `未实例化` | 编号写在落点所在的格，见三格的文法 |
| 前提 | 见 [三格的文法](#三格的文法) | 前提：kyto「CM5 载板首版」 | — |
| 条目引用 | 见 [三格的文法](#三格的文法) | krepi「存储栈」 | — |

枚举写在“写法”格的开头，作反引号列举（`a`、`b` 或 `c`），与本页键表的值格同一读法；值另是一张一值一行的表的首列的，写“<表> 的首列”。状态值的含义仍在 [跟踪约定](tracking.md#工作状态与验证结果) 与本页“计划与状态页的表”一节，门核对两处的值相同（OD-D185 第 1 题）。

### 总表

每类一行（OD-D185 第 2 题）；各类的列在其后的小节中，行序即表头。编号同盘点表的 `id`。

| 编号 | 表类型 | 所在页 | 节 | 子表与允许的状态 | 行的键 |
| --- | --- | --- | --- | --- | --- |
| [T01](#t01-阶段计划里程碑表) | 阶段计划：里程碑表 | 阶段计划 | `## 里程碑`（krepi 0.1、kalyx 为“功能里程碑”“形式化验证里程碑”两节） | — | ID |
| [T02](#t02-阶段计划任务表) | 阶段计划：任务表 | 阶段计划 `plans/<p>-<x.y>.md` 与里程碑页 `plans/<p>-<x.y>-<m>.md` | 各里程碑一节（`### <ID> <名称>`） | — | Task ID |
| [T03](#t03-阶段计划版本检查点表) | 阶段计划：版本检查点表 | 阶段计划（krepi、kalyx、kosmo、kamp、krino、kyklo） | `## 版本检查点` | — | 版本（标签） |
| [T04](#t04-阶段计划推进队列) | 阶段计划：推进队列 | 阶段计划 | `## 推进队列` | — | 位次 |
| [T05](#t05-阶段计划取消的任务) | 阶段计划：取消的任务 | 阶段计划 | `## 取消的任务` | — | 取消的 ID |
| [T06](#t06-阶段计划前提表) | 阶段计划：前提表 | 阶段计划（迁移之前只有 `plans/kyto-0.1.md` 与 `plans/krino-0.1.md`，krino 自立项起用迁移后的表头） | `## 依赖` | — | 等待的判据 |
| [T07](#t07-阶段计划跨项目的最迟时点) | 阶段计划：跨项目的最迟时点 | `plans/kosmo-0.1.md` | `### 跨项目时点与排序原则` | — | 消费方 |
| [T08](#t08-状态页里程碑的状态行) | 状态页：里程碑的状态行 | 当前阶段状态页 `progress/projects/<p>-<x.y>.md` | `## 里程碑` | — | ID |
| [T09](#t09-状态页任务的状态行) | 状态页：任务的状态行 | 当前阶段状态页 `progress/projects/<p>-<x.y>.md` 与里程碑页 `progress/projects/<p>-<x.y>-<m>.md` | `## 任务`；里程碑页为页首的表 | — | ID |
| [T10](#t10-状态页下一步) | 状态页：“下一步” | 当前阶段状态页 | `## 下一步` | — | Task ID |
| [T11](#t11-状态页版本检查点表) | 状态页：版本检查点表 | 当前阶段状态页（krepi、kalyx、kosmo、kamp、krino、kyklo） | `## 版本检查点` | — | 版本（标签） |
| [T12](#t12-状态页待负责人决定未决) | 状态页：待负责人决定（未决） | 当前阶段状态页 | `## 待负责人决定` | — | 编号 |
| [T13](#t13-状态页已决定) | 状态页：已决定 | 当前阶段状态页 | `## 待负责人决定` 下的 `### 已决定` | — | 编号 |
| [T14](#t14-状态页发现登记与已处置) | 状态页：发现登记与已处置 | 当前阶段状态页 | `## 发现登记` | 上表只有 `OPEN`；`### 已处置` 只有 `ABSORBED`、`RESOLVED`、`TRANSFERRED` 与 `DEFERRED` | 编号 |
| [T15](#t15-状态页样件登记) | 状态页：样件登记 | kyto 当前阶段状态页 `progress/projects/kyto-<x.y>.md` | `## 样件登记` | — | 样件（型号） |
| [T16](#t16-进度总览项目表) | 进度总览：项目表 | `progress/README.md` | `## 已启动项目` | — | Project |
| [T17](#t17-进度总览跨项目阶段) | 进度总览：跨项目阶段 | `progress/README.md` | `## 跨项目阶段` | — | 阶段 |
| [T18](#t18-交付计划版本表) | 交付计划：版本表 | 交付计划 `plans/<p>.md` | `## 版本`（krepi 为 `## 阶段`） | — | 版本 |
| [T19](#t19-文档元数据adr-的键表) | 文档元数据：ADR 的键表 | `docs/governance/metadata.md` | `## ADR` | — | 键 |
| [T20](#t20-文档元数据提案的键表) | 文档元数据：提案的键表 | `docs/governance/metadata.md` | `## 提案` | — | 键 |
| [T21](#t21-文档元数据adr-的关系种类表) | 文档元数据：ADR 的关系种类表 | `docs/governance/metadata.md` | `## ADR` | — | `type` |
| [T22](#t22-文档元数据记录的种类表) | 文档元数据：记录的种类表 | `docs/governance/metadata.md` | `## 历史记录` | — | `kind` |
| [T23](#t23-文档元数据记录的共用键表) | 文档元数据：记录的共用键表 | `docs/governance/metadata.md` | `## 历史记录` | — | 键 |
| [T24](#t24-文档元数据各种类另有的键) | 文档元数据：各种类另有的键 | `docs/governance/metadata.md` | `## 历史记录` | — | 键 |
| [T25](#t25-文档元数据四类文档的字段表两张) | 文档元数据：四类文档的字段表（两张） | `docs/governance/metadata.md` | `## 研究、架构、治理与产品` | — | 键 |
| [T26](#t26-文档元数据目标研究的组表) | 文档元数据：目标研究的组表 | `docs/governance/metadata.md` | `## 研究、架构、治理与产品` | — | 目录 |
| [T27](#t27-文档元数据仓库键表与项目键表) | 文档元数据：仓库键表与项目键表 | `docs/governance/metadata.md` | `## 引用的写法` | — | 仓库键；项目键 |
| [T28](#t28-文档类别与生命周期类别表) | 文档类别与生命周期：类别表 | `docs/governance/documents.md` | `## 类别表` | — | 类别 |
| [T29](#t29-文档类别与生命周期冻结清单) | 文档类别与生命周期：冻结清单 | `docs/governance/documents.md` | `## 冻结清单` | — | 组 |
| [T30](#t30-任务边界规则读法表) | 任务边界规则：读法表 | `docs/governance/task-scoping.md` | `## 读法表` | — | 规则 |
| [T31](#t31-仓库地图产品名表) | 仓库地图：产品名表 | `docs/governance/repositories.md` | `## 产品名` | — | 产品名 |
| [T32](#t32-仓库地图仓库表) | 仓库地图：仓库表 | `docs/governance/repositories.md` | `## 仓库` | — | 仓库 |
| [T33](#t33-路线图阶段表) | 路线图：阶段表 | `plans/roadmap.md` | 页首（没有节） | — | 阶段 |
| [T34](#t34-产品能力表) | 产品：能力表 | `docs/product/capabilities.md` | 三个能力组各一节 | — | ID / 能力 |
| [T35](#t35-架构初始接口清单) | 架构：初始接口清单 | `docs/architecture/interfaces.md` | `## 初始接口清单` | — | ID |
| [T36](#t36-目标全集krepi-的跨项目条目) | 目标全集：krepi 的跨项目条目 | `plans/krepi-target-scope.md` | `### 跨项目条目` | — | 条目 |
| [T37](#t37-目标全集krepi-的代码清单) | 目标全集：krepi 的代码清单 | `plans/krepi-target-codes.md` | `## 代码清单` | — | 版本 |
| [T38](#t38-数据文件) | 数据文件 | `progress/data/<阶段>/*.tsv` | — | — | 各文件自定 |
| [T39](#t39-数据目录的文件表) | 数据目录的文件表 | `progress/data/<阶段>/README.md` | 文件表（页中唯一的表） | — | 文件 |
| [T40](#t40-已知清单) | 已知清单 | `citations-known.tsv` | — | — | — |
| [T41](#t41-warning-登记表) | warning 登记表 | `extractor-warnings.tsv` | — | — | — |
| [T54](#t54-状态页活动位数) | 状态页：活动位数 | 当前阶段状态页 | `## 活动位数` | — | — |
| [T55](#t55-跟踪约定台账生效表) | 跟踪约定：台账生效表 | `docs/governance/tracking.md` | `## 台账生效表` | — | 项目 |
| [T56](#t56-台账快照任务) | 台账快照：任务 | `ledger` 分支 `snapshot/<项目>-<阶段>/tasks.tsv` | — | — | `task` |
| [T57](#t57-台账快照决定) | 台账快照：决定 | `ledger` 分支 `snapshot/<项目>-<阶段>/decisions.tsv` | — | — | `id` |
| [T58](#t58-台账快照租约) | 台账快照：租约 | `ledger` 分支 `snapshot/<项目>-<阶段>/leases.tsv` | — | — | `prefix`、`from` |
| [T59](#t59-台账快照告知) | 台账快照：告知 | `ledger` 分支 `snapshot/<项目>-<阶段>/notices.tsv` | — | — | `seq` |
| [T60](#t60-台账快照活动位数) | 台账快照：活动位数 | `ledger` 分支 `snapshot/<项目>-<阶段>/slots.tsv` | — | — | — |
| [T61](#t61-台账快照发现) | 台账快照：发现 | `ledger` 分支 `snapshot/<项目>-<阶段>/findings.tsv` | — | — | `id` |
| [T62](#t62-文档元数据共享页面表) | 文档元数据：共享页面表 | `docs/governance/metadata.md` | `### 共享页面` | — | 页面 |
| [T63](#t63-交付计划链深上限) | 交付计划：链深上限 | 交付计划 `plans/<p>.md` | `#### 链深上限` | — | — |
| [L01](#l01-目标全集krepi-的代码目录) | 目标全集：krepi 的代码目录 | `plans/krepi-target-codes.md` | `## 代码目录` 下 17 个域各一节 | — | 代码 |
| [L02](#l02-目标全集代码目录kosmo-与没有专用表类型的项目) | 目标全集：代码目录（kosmo 与没有专用表类型的项目） | `plans/<项目>-target-scope.md`（krepi、kalyx、koine、kyto 的代码目录另有表类型：L01、L03–L06） | `## 代码目录` 下各域一节 | — | 代码 |
| [L03](#l03-目标全集koine-的代码目录) | 目标全集：koine 的代码目录 | `plans/koine-target-scope.md` | `## 代码目录` 下各域一节 | — | 代码 |
| [L04](#l04-目标全集kyto-的代码目录) | 目标全集：kyto 的代码目录 | `plans/kyto-target-scope.md` | `## 代码目录` 下各域一节 | — | 代码 |
| [L05](#l05-目标全集kalyx-的旧项) | 目标全集：kalyx 的旧项 | `plans/kalyx-target-scope.md` | `### 旧项` | — | 代码 |
| [L06](#l06-目标全集kalyx-的地基组件) | 目标全集：kalyx 的地基组件 | `plans/kalyx-target-scope.md` | `### 地基组件` | — | 代码 |
| [L07](#l07-目标全集拆分的代码kalyx-之外的项目) | 目标全集：拆分的代码（kalyx 之外的项目） | `plans/<项目>-target-scope.md`、`plans/krepi-target-codes.md`（krepi 的在代码目录页；kalyx 的拆分的代码为 L08） | `## 拆分的代码`（或“覆盖核对”下同名一节） | — | 代码 |
| [L08](#l08-目标全集kalyx-的拆分的代码) | 目标全集：kalyx 的拆分的代码 | `plans/kalyx-target-scope.md` | `### 拆分的代码` | — | 代码 |
| [L09](#l09-目标全集kalyx-的整体落点) | 目标全集：kalyx 的整体落点 | `plans/kalyx-target-scope.md` | `### 整体落点` | — | 版本 |
| [L10](#l10-目标全集krepi-的条目表) | 目标全集：krepi 的条目表 | `plans/krepi-target-v<x.y>.md` 与 `plans/krepi-target-scope.md` | “本版的条目”与“翻盖接入 HIL 之后的第一次实例化” | — | 条目 |
| [L11](#l11-目标全集kyto-的条目表) | 目标全集：kyto 的条目表 | `plans/kyto-target-scope.md` | `## 条目` | — | 条目 |

### 数据文件

koine 仓库 `progress/data/<阶段>/` 下的 TSV（ADR-0073 决策 3 的长表）、仓库根的 `citations-known.tsv` 与 `extractor-warnings.tsv`；实现仓库自己的 TSV 不在此列（OD-D185 第 3、4 题）。

- **方言。** UTF-8，没有 BOM；行以 LF 结束，文件以 LF 结束；第 1 行是表头，没有注释行与空行；以制表符分列，每行的列数等于表头。
- **空值与转义。** 空值写 `-`；字面上恰为 `-` 的值写 `\-`。字段中的反斜杠、制表符、换行与回车写作 `\\`、`\t`、`\n`、`\r`，列表项中的 `;` 写作 `\;`；其他反斜杠序列是错误。“—”是值，不是空。
- **列表列。** 各项以 `;` 分隔，不加空格；新文件即使沿用旧文件的列名，也照本方言（kosmo 线的答复）。
- **表头的登记。** 表头是 ASCII 的 `snake_case`，一个文件中不重复；各数据目录 `README.md` 的文件表（T39）为登记：“列”格以反引号列名按次序写全，列表列在列名之后紧接“（列表）”，门核对它与文件第 1 行逐列相同（OD-D185 第 4 题）。
- **通用列名。** 下列列名在任何数据文件中照所列的值类型：`task` 任务编号，`tasks` 任务编号的列表，`id` 发现编号或决定编号，`date` 日期，`sha256` 64 位小写十六进制，`path` 路径，`location` 写作 `路径:行` 或 `仓库@提交:路径:行`，`count` 与 `rows` 整数；其余列名为文字。
- **已有文件。** 是冻结的证据，不迁、不改写（0.3 计划的“不含”）。
- **由门核对。** 自 `SPEC_GATE_FROM`（见 [表类型](#表类型) 页首）起由门核对（`atlas/extractor/record-gate.ts`，`koine/0.3/A00/T02` D3），未改动的文件不核对：新增的文件整份核对，含通用列名的值类型（`task`、`tasks`、`id` 的编号须有定义）；改动的已有文件只核对表头与新增、改动的行的方言，不核对通用列名的值类型（负责人 2026-12-06 定，OD-D280）；文件表（T39）的行新增或改动时与所指文件的第 1 行对照；文件名日期不早于它的记录中 `artifact_rows`、`artifact_sha256` 的行新增或改动时与所指文件对照（行数不含表头，SHA-256 为整个文件的）。

### 台账导出的文件

`ledger` 分支的 `events/<UTC 日期>.jsonl` 与 `snapshot/<项目>-<阶段>/` 下的 TSV（ADR-0076 决策 8）；事件的键见 [台账](#事件)，快照各表的列见 T56–T61（[ADR-0080](../decisions/0080-koine-ledger-rules.md) 决策 5、24；发现的快照为 [ADR-0082](../decisions/0082-koine-findings-ledger.md) 决策 9）。

- **事件 JSONL**（OD-D185 第 5 题）：UTF-8，没有 BOM；每行一个 JSON 对象（RFC 8259），行以 LF 结束，文件以 LF 结束，没有空行；每行是该对象按 RFC 8785（JCS）规范化的序列化：键按 UTF-16 码元排序，没有多余空白，字符串只转义必须转义的字符；数只用 ±2⁵³ 以内的整数，键不含 U+FFFF 以上的字符。签名、哈希与导出用同一种规范化。
- **快照 TSV**：照上一节的方言，表头在第 1 行。

### 三格的文法

各项目目标全集中落点、实例化状态与前提三格与条目引用的格内文法（ADR-0075 决策 7、8；负责人选五个项目一种写法，OD-D185 第 6–10 题）。适用 L01–L11 与 T36 的“krepi 落点”格；迁移只改写法，代码的落点、条目的状态与前提的含义不改（ADR-0075 决策 9）。

| 记号 | 写法 | 读出 |
| --- | --- | --- |
| 版本 | `0.3`：该项目版本表的一行 | 版本 |
| 版本范围 | `0.2–0.4`（EN DASH，两侧可有空格） | 按版本表的次序展开 |
| 之后 | `1.0 之后` | 登记，不分配版本；版本表有这一行时读作该行 |
| 起 | `0.3 起` | 该版与以后各版 |
| 落点词 | 落点词表中的词 | 照该词的含义 |
| 位置词 | 版本之后接位置词表中的词 | 版本，另记版内的位置 |
| 并入 | `并入 ST09、AP13` | 并入的代码（关系） |
| 无 | `—` | 没有落点 |

- **落点格。** 一格是以“、”分隔的项（版本、范围、之后、起、落点词、带位置词的版本、并入），或以“；”分隔的部分。部分写作“（线 ）头：部分名（括注）”：头是一项；线只在 kyto（线表）；部分名是文字，其中的括号属于部分名、只作说明；部分名之后的括注以“、”分隔，每项是一个实例化编号（里程碑或任务编号；区间写作 `<首个编号>–<末段>`，限同一里程碑的任务或同一阶段同一字母的里程碑；负责人 2026-12-09 定，OD-D362）或“前提：”加代码或条目引用，只有这样的括号读作括注；krepi 拆分的代码中，部分名之后另有所挂条目的括号，是以“；”分隔的条目引用、各带相对位置（本版、先行、余部、浮动、待定），照“条目引用”一条读，其中“浮动”“待定”是落点词，指该条目在条目表代码格中以同一落点词作段头的段（负责人 2026-12-14 定，OD-D552）；krepi 的部分之后可标“〔表外〕”。不写“部分名 版本”、没有头的部分、部分名之外的说明括注与链接；说明与准入条件写进同一行的内容一类的格（OD-D185 第 6 题）；括注中编号之后的说明由迁移移到同一行的内容或组件格（设计定，随 ADR-0078 审阅）。
- **代码目录与拆分的代码。** 代码目录的落点只列版本；有拆分行的代码，各部分的版本在拆分的代码中，代码的版本是各部分版本的并集，门核对代码目录所列的是它的子集（krepi 只列规模所计的版本，〔表外〕部分只在拆分的代码）。kalyx 的代码目录中的代码以代码目录为准，不再写进整体落点与拆分的代码；后两表只含归档全集的子功能（OD-D185 第 10 题）。
- **条目表的落点。** krepi 条目表的代码格按相对位置分段，段以“。”分隔，段头为“本版”“先行部分”“余部”或落点词，段内照落点格写，部分名是代码列表，代码之后的括注是该代码在这一段的部分名；一个代码既带部分名又带实例化编号时写两个括注，部分名在前、编号在后，如 `KO08（转授两种情形的复核）（<编号>）`，〔表外〕仍在最后（负责人 2026-12-09 定，OD-D363）；kyto 条目表的落点格依次为横握、翻盖、共用三段，每段从以线名开头的分句起、到下一个以线名开头的分句为止（段内的几个部分同样以“；”分隔），段内照落点格写，没有时写“—”，条件与下限写在内容格（kyto 线的答复）。
- **实例化编号**（OD-D185 第 7 题）。只写在落点所在的格：代码目录、拆分的代码与 kyto 条目表的落点格，kalyx 整体落点的代码格（各代码之后，同现行），krepi 条目表的代码格；写在对应的版本、部分或代码之后的括注中。条目表的状态格只写实例化状态；没有逐行编号的代码，实例化由版本推出。
- **前提**（OD-D185 第 8 题）。条目表的前提格是“—”或以“；”分隔的分句，分句可带“第一段：”一类标签。作前提的引用写在“前提：”之后，作参照的写在“见”之后；没有关系词的引用只作提及，不成关系；“以本条目为前提”的引用是反向的前提。判据级前提与所等的 ADR、授权写“前提：”，只为说明出处的写“见”（kyto 线的读法）。krepi 的“前提与待决定”格中，“…时问：”“…之内问：”“要不要提问由…决定”的分句是待决定，不写关系词。
- **条目引用**（OD-D185 第 9 题）。写作“项目（ 目标全集）（ 版本）「名称」”，项目名必写，最短为“krepi「名称」”；连写的“「名称」「名称」”共用前缀；部分与相对位置写在其后（“的翻盖部分”“本版”“余部”）；条目格中的“（原名「X」）”登记别名。版本是写成时的归属，不核对。站点的反向链接只读这种写法。

**前提格的写法例**（只举写法，含义照上面“前提”一条；条目名是假设的）

| 情形 | 写法 | 说明 |
| --- | --- | --- |
| 引用带线名 | 两族的形态 ADR（横握 前提：`kyto/0.1/M00/T01`，翻盖 前提：`kyto/0.1/M00/T02`） | 每个引用各写“前提：”，以“，”分隔；“前提：”与引用之间不写线名 |
| 引用之后接说明 | 连接方式 ADR（前提：`krepi/0.1/F01/T04`） | 说明写在前面，任务与里程碑编号之后不接文字；条目引用之后可以接“的翻盖部分”一类文字 |
| 反向 | krepi「甲条目」以本条目为前提 | 只有“以本条目为前提”读作反向；“是…的前提”只作提及 |
| 正向的“以…为前提” | 乙部分另有前提：krepi 0.4「甲条目」 | 写成“前提：”；“以…为前提”只作提及 |
| “依赖” | 乙部分：前提：krepi「甲条目」的余部 | 写成“前提：”；“依赖”不是关系词，只作提及 |
| 两个引用并列 | 前提：krepi 0.4「甲条目」、krepi 0.6「丙条目」 | 以“、”分隔；写“与”时，其后的条目读不出 |
| 前提与待决定同在一格 | 前提：krepi「甲条目」的授权对象；0.2 实例化时问：首个中断配置 | 以“；”分成两个分句；待决定的分句不写关系词 |
| 指向本页的一处 | 首次启动之前写一次（参见本行内容格） | 写“参见”；“见”之后只写引用、路径或链接 |
| 一段编号 | 规格测试的记录（前提：`krepi/0.1/V01`、`krepi/0.1/V02`、`krepi/0.1/V03`） | 逐个写出；区间只用于实例化编号的括注 |

**落点词表**（合成一张，同词同义；“浮动”照 krepi 的说法，两线商定）

| 落点词 | 含义 | 用于 |
| --- | --- | --- |
| 浮动 | 外部前提到位才进当时在做的版本，不进任何一版的门 | krepi、kyto |
| 待定 | 落点由实例化时的题定 | krepi |
| 不排 | 不排进任何版本 | krepi、kosmo |
| 每版门 | 0.2–1.1 每个版本门的复核项 | kyto |
| 规则 | 只写进交付计划“分配规则”、不落在任何版本的部分 | kyto |
| 不承接 | 不由本项目承接 | kyto（只用于 Z09） |

**线表**：kyto 的 `横握`、`翻盖`、`共用` 与 `采集盒`。**位置词表**：`队首`、`首个里程碑` 与 `门冻结`（kalyx、kyto），只写在版本之后，表示版内的位置，不是部分。

### T01 阶段计划：里程碑表

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| ID | 里程碑编号 | 是 | 本阶段的里程碑 |
| 成果 | 文字 | 是 | 写作“名称：内容”；名称是第一个冒号之前的部分，状态页里程碑行的说明取它 |
| 关闭条件 | 文字 | 是 | 写“N 个任务全部 COMPLETE”时 N 等于该里程碑一节的任务数（抽取器核对） |

### T02 阶段计划：任务表

表头与各列的规则在 [任务边界规则](task-scoping.md#任务行)，本类只写值类型。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| Task ID | 任务编号 | 是 | 本里程碑的任务 |
| 交付物 | 文字 | 是 | — |
| 验收依赖 | 编号列表 | 是 | 本项目的编号；能不能写其他项目的编号，照 [项目键表](#项目键表) 的“依赖可跨项目”一列；可带括注说明 |
| 完成判据 | 文字 | 是 | 以 `D1：` 起，各条以 `<br>` 分隔；判据键由读者取出 |
| 不含 | 文字 | 是 | 其中的编号读作跨里程碑移交 |
| 预算 | 文字 | 是 | 首子句写作 `<规模>，<上限> <单位>`：规模 `S`、`M` 或 `L`，上限照原文 `≤N` 或 `N`，单位取预算单位，构成写在紧跟的括注；其后以“；”分隔的子句只给人读；迁移之前首子句只写规模（[计划与状态页的表](#计划与状态页的表) 的“预算格的首子句”一条，ADR-0079 决策 10） |

### T03 阶段计划：版本检查点表

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 版本（标签） | 标签 | 是 | 依次为 `v<x.y>.0-dev.1` 至 `v<x.y>.0` |
| 标题 | 文字 | 是 | — |
| 任务 | 编号列表 | 是 | 可以“；”分组、带括注 |
| 队列位次 | 文字 | 是 | 写作 `#a–#b`，几段以“、”分隔，等于所列任务的推进队列位次 |
| 检查点门之外的要求 | 文字 | 是 | — |

### T04 阶段计划：推进队列

表头的变体：`位次|Task ID|目标`；设预留行的阶段为 `位次|Task ID|预留|目标`；kosmo 为 `位次|Task ID|检查点|目标`。迁移之前照现行：koine 0.3 为 `位次|Task ID|线|目标`，表中可有 `P` 行；迁移之后 `P` 行写在表前的列表（[计划与状态页的表](#计划与状态页的表) 的“推进队列的列与表前的计划变更”一条，ADR-0079 决策 7、9）。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 位次 | 位次 | 是 | 从 1 起连续 |
| Task ID | 任务编号 | 是 | 迁移之前 `P` 行写“—” |
| 预留 | 是否 | 否 | 只在设预留行的阶段；预留行写 `是`，其余写“—” |
| 检查点 | 标签 | 否 | 只在 kosmo |
| 线 | 线名 | 否 | 只在迁移之前的 koine 0.3；`P` 行写“—”；退出，见值类型“线名” |
| 目标 | 文字 | 是 | — |

### T05 阶段计划：取消的任务

没有取消的阶段写“无”、不设表。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 取消的 ID | 任务编号 | 是 | 本阶段的任务，不再定义、依赖或排队 |
| 取消日期 | 日期 | 是 | — |
| 原范围 | 文字 | 是 | — |
| 继任 | 编号列表 | 是 | — |

### T06 阶段计划：前提表

表头 `等待的判据|前提|关系|未满足时`；变体：迁移之前 kyto 0.1 的 `等待的判据|前提|未满足时`（“等待的判据”与“前提”是文字，可写“同上”）。没有前提的阶段不设表（ADR-0079 决策 8）。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 等待的判据 | 引用列表 | 是 | 本阶段任务的判据引用；不写“同上” |
| 前提 | 引用列表 | 是 | 其他项目或本项目的工作编号、判据引用、标签或条目引用；项目内的判据级前提（kyto、kamp、krino、kyklo）同写 |
| 关系 | 前提关系 | 是 | — |
| 未满足时 | 文字 | 是 | — |

### T07 阶段计划：跨项目的最迟时点

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 消费方 | 文字 | 是 | — |
| 要 kosmo 的什么 | 文字 | 是 | — |
| 最迟时点 | 文字 | 是 | 其中的编号读作时点 |
| 0.1 的落点 | 文字 | 是 | 其中的编号读作落点 |

### T08 状态页：里程碑的状态行

“状态行”只指本类与 T09 的行：`## 里程碑`、`## 任务` 两节与里程碑页页首那张表中表头恰为本类表头的表的行，首格是该阶段的里程碑或任务编号；同一编号只有一行，两行是错误；页上其他首格为编号的表（如依赖表）不算（DD-148，OD-D185 第 13 题）。 本类照现状写，只供各项目切换到台账之前的门与导入读取（ADR-0076 决策 11）。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| ID | 里程碑编号 | 是 | — |
| 工作状态 | 工作状态 | 是 | 由任务推出（[计划与状态页的表](#计划与状态页的表) 的“状态行”一条） |
| 验证结果 | 验证结果 | 是 | 同上 |
| 说明 | 文字 | 是 | 写作 `<名称>；<N> 个任务` 加各状态的任务集，同上一条 |

### T09 状态页：任务的状态行

认法同 T08。本类照现状写，只供各项目切换到台账之前的门与导入读取（ADR-0076 决策 11）。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| ID | 任务编号 | 是 | — |
| 工作状态 | 工作状态 | 是 | — |
| 验证结果 | 验证结果 | 是 | `COMPLETE` 时为 `PASS` 或 `QUALIFIED`（P 主线的否决除外） |
| 说明 | 文字 | 是 | 不超过 300 个字符，不写队列位次（TS-19、TS-17） |

### T10 状态页：“下一步”

不是表，是编号列表；每项的文法照 [计划与状态页的表](#计划与状态页的表) 的“下一步”一条，本类只列各段的值类型；已切换到台账的项目由 `koine/0.3/A03/T01` 的函数算出。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| Task ID | 任务编号 | 是 | 每项的首个编号 |
| 注 | 文字 | 否 | “活动”“已开工”“未开工”“可执行”“不在活动位”“纯等待负责人决定”“决定后收尾”，以“，”分隔；后两种只用于 koine 计算时跳过的决策任务；DD-190 的修复合并之前 koine 另写线名（ADR-0079 决策 3、14） |
| 本批判据 | 文字 | 是 | “本批判据待开工记录”“批 n，<判据键>”“批 n，不勾判据”或“<判据键>”；停止批之后，批 n 的判据照[键表](#历史记录)的 `batches` 一行顺延（OD-D637），普通批漏勾的照同一行并进下一批 |
| 剩余预算 | 文字 | 是 | 规模、上限与已用；单位照预算单位 |

### T11 状态页：版本检查点表

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 版本（标签） | 标签 | 是 | 与阶段计划的版本检查点表相同 |
| 标签 | 文字 | 是 | “未打”，或标签、标签对象与所指的提交 |
| 收据 | 链接 | 否 | 检查点记录 |

### T12 状态页：待负责人决定（未决）

只在该节中，节外同表头的表与编号不合决定编号的行是错误（DD-159）。本类照现状写（ADR-0076 决策 11）。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 编号 | 决定编号 | 是 | — |
| 待决定事项 | 文字 | 是 | — |
| 涉及的任务与判据 | 文字 | 是 | 不加结构列：项目切换到台账之后是 `decision.open` 的 `tasks` 与 `criteria`（[ADR-0080](../decisions/0080-koine-ledger-rules.md) 决策 1；原属 S02 的状态页一侧并入 S13，ADR-0076 决策 23） |
| 推荐默认值与决定前的处理 | 文字 | 是 | — |

### T13 状态页：已决定

同 T12（DD-159）。本类照现状写（ADR-0076 决策 11）。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 编号 | 决定编号 | 是 | — |
| 决定日期 | 日期 | 是 | — |
| 结论 | 文字 | 是 | — |
| 记入 | 链接 | 是 | ADR 或记录 |

### T14 状态页：发现登记与已处置

表头的变体：已关闭的 kalyx 0.1 的六列（没有“承接任务”）。本类照现状写，只供各项目切换之前的门与导入读取；切换之后当前阶段的两节为指向，发现在台账中（[发现](#发现)），已关闭阶段的页不改写（[ADR-0082](../decisions/0082-koine-findings-ledger.md) 决策 15、20）。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 编号 | 发现编号 | 是 | 本项目的前缀 |
| 日期 | 日期 | 是 | — |
| 状态 | 发现状态 | 是 | 与所在子表一致 |
| 来源 | 文字 | 是 | 登记它的任务（及批次）或 PR |
| 发现 | 文字 | 是 | 日期不早于 `SEVERITY_FROM` 的以“（高）”或“（中）”开头 |
| 建议归属 | 文字 | 是 | — |
| 承接任务 | 编号列表 | 是 | 只写任务编号，不写里程碑、区间与文字（不带括注）；可写其他项目的任务 |

### T15 状态页：样件登记

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 样件（型号） | 文字 | 是 | — |
| 依据 | 文字 | 是 | — |
| 数量 | 文字 | 是 | — |
| 状态 | 样件状态 | 是 | — |
| 记录 | 链接 | 否 | — |

每个项目只读当前阶段状态页上的这张表，即 [进度总览](../../progress/README.md) 中该项目一行的第一个链接所指的页（已切换的项目为该指向页的例外节，[指向页](#指向页)）；负责人 2026-12-21 定，OD-D633（`koine/0.3/A04/T06`）：

- **承接。** 新阶段的实例化 PR 把上一阶段的页上仍在用的行照原顺序抄到新阶段的页，新的样件接在后面；不再用的行不抄。上一阶段的页此后不改，样件记录的 PR 只改当前阶段的页。
- **编号。** 抽取器给样件的编号为 `sample:<项目>:<n>`，`n` 是该行在当前阶段的页上的行序；删行或调序时其后的编号随之改变，编号不承诺跨退役保留。
- **已结束阶段的页。** 其上的行不作为样件（不成为实体），仍照现行逐行检查（DD-450）；有行的页给一条 info `sample-closed-stage`。

### T16 进度总览：项目表

表头 `Project|状态|工作状态|日期|继任|仓库|当前权威记录`，每个项目一行（ADR-0079 决策 12）；变体：迁移（`koine/0.3/C00/T00`）之前的 `Project|工作状态|当前权威记录`，只有进行中的项目。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| Project | 文字 | 是 | 写作 `casξ · <项目>`；冻结的 System、CAS 照原名写 `casxi · <项目>` |
| 状态 | 项目状态 | 是 | 迁移之前的表没有本列 |
| 工作状态 | 工作状态 | 否 | 状态为 `进行` 的行必填，只取 `PLANNED` 或 `IN PROGRESS`，由第一个链接所指的页推出（[跟踪约定](tracking.md#工作状态与验证结果)）；台账生效表中状态为“台账”的项目写 `见台账`，由台账推出（负责人 2026-12-03 定，OD-D198 第 10 题，[ADR-0080](../decisions/0080-koine-ledger-rules.md) 决策 21）；其余写“—” |
| 日期 | 日期 | 是 | 进入当前状态之日：立项、建仓、并入或冻结 |
| 继任 | 项目键 | 否 | 继任的项目，没有写“—” |
| 仓库 | 文字 | 是 | 仓库键，几个以“、”分隔；仓库自己的状态在仓库地图的仓库表 |
| 当前权威记录 | 链接 | 是 | 状态为 `进行` 的行，第一个链接是当前阶段状态页；其余写归档页、立项记录或仓库地图的链接；状态为 `冻结`、`归档` 的行在归档页之后另写冻结或并入的 ADR 的链接（负责人 2026-12-07 定，OD-D310） |

### T17 进度总览：跨项目阶段

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 阶段 | 文字 | 是 | `R0n` 加名称 |
| 工作状态 | 工作状态 | 是 | — |
| 验证结果 | 验证结果 | 是 | — |
| 范围与证据入口 | 文字 | 是 | — |

### T18 交付计划：版本表

表头的变体：kalyx、kyto、kamp、krino、kyklo 为 `版本|主题|内容|配对与外部前提|计划与状态`；koine、kosmo 为 `版本|主题|要点|配对与外部前提|计划与状态`；krepi 为 `阶段|主题|对应跨项目阶段|阶段门|配对与外部前提|计划与状态`。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 版本（krepi 为“阶段”） | 版本 | 是 | 写法见 [值类型](#值类型) 的“版本”一行 |
| 主题 | 文字 | 是 | — |
| 内容（或“要点”） | 文字 | 是 | krepi 无此列 |
| 对应跨项目阶段 | 文字 | 否 | 只在 krepi |
| 阶段门 | 文字 | 否 | 只在 krepi |
| 配对与外部前提 | 文字 | 是 | 子句的文法见 [计划与状态页的表](#计划与状态页的表) 的“版本表的‘配对与外部前提’列”一条 |
| 计划与状态 | 链接 | 是 | 每行写全文，不写“同上” |

### T19 文档元数据：ADR 的键表

本页的规则表，同时是抽取器的规格来源（Y04）。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 键 | 键名 | 是 | — |
| 必填 | 文字 | 是 | `是`、`否` 或条件 |
| 值 | 文字 | 是 | 枚举写在开头（反引号列举） |

### T20 文档元数据：提案的键表

本页的规则表，同时是抽取器的规格来源（Y04）。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 键 | 键名 | 是 | — |
| 必填 | 文字 | 是 | 同上 |
| 值 | 文字 | 是 | 同上 |

### T21 文档元数据：ADR 的关系种类表

本页的规则表，同时是抽取器的规格来源（Y04）。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `type` | 键名 | 是 | 关系种类 |
| 正文中的说法 | 文字 | 是 | — |
| 被关系的 ADR 要加注记 | 是否 | 是 | — |

### T22 文档元数据：记录的种类表

本页的规则表，同时是抽取器的规格来源（Y04）。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `kind` | 键名 | 是 | 记录种类 |
| 记录 | 文字 | 是 | — |
| 必填的键（`kind`、`date` 之外） | 文字 | 是 | 子句写作反引号的键，或“同 `<kind>`”“加 …”“恰有一个”“… 时” |
| 另可用的键 | 文字 | 是 | 反引号的键或“—” |
| 模板 | 链接 | 是 | 或“—” |

### T23 文档元数据：记录的共用键表

本页的规则表，同时是抽取器的规格来源（Y04）。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 键 | 键名 | 是 | — |
| 值 | 文字 | 是 | — |

### T24 文档元数据：各种类另有的键

本页的规则表，同时是抽取器的规格来源（Y04）。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 键 | 键名 | 是 | — |
| 种类 | 文字 | 是 | 反引号的 `kind` 列表，或“同上” |
| 值 | 文字 | 是 | 枚举写在开头 |

### T25 文档元数据：四类文档的字段表（两张）

本页的规则表，同时是抽取器的规格来源（Y04）。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 键 | 键名 | 是 | — |
| 适用 | 文字 | 是 | “四类”“研究”“目标研究的域文档”“专题研究”“架构”“治理”“产品”，以“、”或“与”连接 |
| 必填 | 文字 | 是 | `是`、`否` 或条件 |
| 值 | 文字 | 是 | 枚举写在开头 |

### T26 文档元数据：目标研究的组表

本页的规则表，同时是抽取器的规格来源（Y04）。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 目录 | 路径 | 是 | `docs/research/<目录>/` |
| 项目 | 项目键 | 是 | — |
| 代码表 | 链接 | 是 | 第一个指向节的链接是代码表的位置，或写“无逐个代码的表”（DD-158） |

### T27 文档元数据：仓库键表与项目键表

两张表见 [仓库键表](#仓库键表) 与 [项目键表](#项目键表)。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 仓库键 | 键名 | 是 | 仓库键表 |
| 仓库 | 文字 | 是 | 同上 |
| 用于 | 文字 | 是 | 同上 |
| 项目键 | 键名 | 是 | 项目键表 |
| 项目 | 文字 | 是 | 同上 |
| 发现编号的前缀 | 文字 | 是 | 两个大写字母，或“—” |
| 决定编号的字母 | 文字 | 是 | 一个大写字母，或“—” |
| 主线字母 | 文字 | 是 | 以“、”分隔的大写字母，或“—” |
| 代码的形状 | 文字 | 是 | 反引号中的正则，几种以“、”分隔，或“—” |
| 依赖可跨项目 | 是否 | 否 | 项目键表：阶段计划“验收依赖”一格能不能写其他项目的编号；没有立项或没有阶段计划的写“—”，读作 `否` |

### T28 文档类别与生命周期：类别表

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 类别 | 类别键 | 是 | — |
| 名称 | 文字 | 是 | — |
| 路径规则 | 路径规则 | 是 | — |
| 不含 | 路径规则 | 是 | 或“—” |
| 默认生命周期 | 生命周期 | 是 | — |

### T29 文档类别与生命周期：冻结清单

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 组 | 文字 | 是 | — |
| 路径规则 | 路径规则 | 是 | — |
| 依据 | 文字 | 是 | — |

### T30 任务边界规则：读法表

行标签与次序固定（TS-01 至 TS-19 与几个子项）；本类只核对形状。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 规则 | 文字 | 是 | 行标签 |
| krepi | 文字 | 是 | 不空 |
| kalyx | 文字 | 是 | 不空 |
| kosmo | 文字 | 是 | 不空 |
| kyto | 文字 | 是 | 不空 |
| kamp | 文字 | 是 | 不空 |
| krino | 文字 | 是 | 不空 |
| kyklo | 文字 | 是 | 不空 |
| koine | 文字 | 是 | 不空 |

### T31 仓库地图：产品名表

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 产品名 | 文字 | 是 | — |
| 是什么 | 文字 | 是 | — |
| 仓库 | 文字 | 是 | — |
| 登记方式 | 文字 | 是 | — |

### T32 仓库地图：仓库表

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 仓库 | 文字 | 是 | — |
| 职责 | 文字 | 是 | — |
| 本仓测试/验证 | 文字 | 是 | — |
| 创建触发点 | 文字 | 是 | — |
| 创建状态 | 文字 | 是 | 冻结的写 `仓库键@<提交>`（已有的 `main@<提交>` 照读） |

### T33 路线图：阶段表

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 阶段 | 文字 | 是 | `R00`–`R06` 加名称 |
| 交付目标 | 文字 | 是 | — |
| 仓库启动/依赖 | 文字 | 是 | — |
| 验收边界 | 文字 | 是 | — |

### T34 产品：能力表

表头的变体：第三列为“验收落点与归属”或“依赖与验收落点”。另有以列表项写的 CAP，抽取器也读。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| ID / 能力 | 文字 | 是 | `CAP-nn` 加名称，编号自 01 连续 |
| casxi 最终目标 | 文字 | 是 | — |
| 验收落点与归属（或“依赖与验收落点”） | 文字 | 是 | — |

### T35 架构：初始接口清单

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| ID | 文字 | 是 | `IF-nn` 加名称，编号自 01 连续 |
| 参与项目 | 文字 | 是 | — |
| 需要明确的约定 | 文字 | 是 | — |
| 最迟确定阶段 | 文字 | 是 | — |

### T36 目标全集：krepi 的跨项目条目

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 项目 | 文字 | 是 | 其他项目名 |
| 条目 | 文字 | 是 | 该项目的条目名 |
| krepi 需要的内容 | 文字 | 是 | — |
| krepi 落点 | 文字 | 是 | 其中的条目引用照 [三格的文法](#三格的文法) 读 |
| 时间与决定 | 文字 | 是 | 其中的编号与条目引用读作关系 |

### T37 目标全集：krepi 的代码清单

由落点推出，抽取器核对与落点一致。kosmo、kyto 的同表头表不入规格（没有机器读者）。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 版本 | 版本 | 是 | — |
| 代码 | 代码列表 | 是 | — |
| 个数 | 整数 | 是 | 等于所列代码数 |

### T38 数据文件

方言、表头与通用列名见 [数据文件](#数据文件)。

### T39 数据目录的文件表

是数据文件表头的登记（OD-D185 第 4 题），见 [数据文件](#数据文件)。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 文件 | 链接 | 是 | 指向本目录的一个 TSV |
| 内容 | 文字 | 是 | — |
| 列 | 列名列表 | 是 | 与文件第 1 行逐列相同，列表列标出 |
| 维护 | 文字 | 是 | — |

### T40 已知清单

仓库根的 TSV，照 [数据文件](#数据文件) 的方言（现有的行不含要转义的字符）；规则见 [引用的写法](#引用的写法) 的“已知清单”一条。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| file | 路径 | 是 | — |
| cited | 文字 | 是 | 引文原文 |
| target | 路径 | 是 | — |
| group | 文字 | 是 | `current` 或 `record` |
| dd | 文字 | 是 | 发现编号或 `-` |
| origin | 文字 | 是 | 小写记号 |

### T41 warning 登记表

仓库根的 TSV，同上；认定与比较见 `atlas/README.md` 的 Use 一节。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| code | 文字 | 是 | 诊断码 |
| source | 文字 | 是 | `<仓库键>:<路径>` 或 `-` |
| message | 文字 | 是 | 工作目录写作 `<work>`、每段数字写作 `#` |
| finding | 发现编号 | 是 | — |
| date | 日期 | 是 | — |

### T54 状态页：活动位数

只在该节中，一张表、一行；没有该节的项目取 [ADR-0079](../decisions/0079-koine-plan-page-columns.md) 决策 2 的初值。负责人改活动位数时同一 PR 改这一行，决定登在“已决定”（[计划与状态页的表](#计划与状态页的表) 的“活动位数”一条）。项目切换到台账之后改为指向，活动位数是台账事件 `slots.set`（[ADR-0080](../decisions/0080-koine-ledger-rules.md) 决策 6）。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 活动位数 | 整数 | 是 | 正整数 |
| 决定 | 决定编号 | 否 | 定这个数的决定；照初值写“—” |
| 日期 | 日期 | 是 | 决定或初值生效之日 |

### T55 跟踪约定：台账生效表

只在该节中；立项、导入、切换、回退与实例化新阶段的 PR 改它（已切换与未切换的项目都改“阶段”，未切换的写法见 [跟踪约定](tracking.md#台账生效表)，负责人 2026-12-14 定，OD-D550），切换的合并提交、切换时的 seq 与回退截止日在台账的 `cutover` 事件中、不在本表（负责人 2026-12-03 定，OD-D198 第 8 题；[ADR-0080](../decisions/0080-koine-ledger-rules.md) 决策 23）。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 项目 | 项目键 | 是 | 一个项目一行 |
| 阶段 | 版本 | 是 | 当前阶段；实例化新阶段的 PR 改它，已切换与未切换的项目都改（OD-D550） |
| 状态 | 台账状态 | 是 | — |

### T56 台账快照：任务

导出文件，照 [数据文件](#数据文件) 的方言；本节到 T61 的六类都由台账代理导出，不经 PR（[ADR-0080](../decisions/0080-koine-ledger-rules.md) 决策 24）。一个任务一行，含计划中有、台账中还没有事件的任务（读作 PLANNED、NOT RUN）。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `task` | 任务编号 | 是 | — |
| `work_state` | 工作状态 | 是 | — |
| `verdict` | 验证结果 | 是 | — |
| `start` | 文字 | 是 | `待证`、`生效` 或 `-` |
| `batch` | 整数 | 否 | 当前或最近一批 |
| `phase` | 文字 | 否 | [批内阶段](#批内阶段) 的值 |
| `round` | 整数 | 否 | 审查的轮次 |
| `wait` | 文字 | 否 | [等待原因](#等待原因) 的值 |
| `wait_on` | 文字 | 否 | 等待的 `on` |
| `until` | 文字 | 否 | 解除条件 |
| `slot` | 是否 | 是 | 是否在活动位上 |
| `criteria_checked` | 判据键 | 否 | 已生效的勾选，列表 |
| `criteria_pending` | 判据键 | 否 | 待证的勾选，列表 |
| `seq` | 整数 | 是 | 本行所依的最后一个事件 |

### T57 台账快照：决定

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | 决定编号 | 是 | — |
| `state` | 文字 | 是 | `待决` 或 `已决定` |
| `asked_at` | 文字 | 否 | UTC 时刻 |
| `answered_at` | 文字 | 否 | UTC 时刻 |
| `tasks` | 任务编号 | 否 | 列表 |
| `criteria` | 判据引用 | 否 | 列表 |
| `answer_file` | 路径 | 否 | 回答文件在项目组工件目录中的路径；签名的回答没有文件，原文与回答号在它的事件里 |
| `sha256` | 文字 | 否 | 回答文件的 SHA-256 |
| `recorded_in` | 路径 | 否 | 由 ADR 的 `concludes` 或记录的 `resolves` 推出 |
| `seq` | 整数 | 是 | — |

### T58 台账快照：租约

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `prefix` | 文字 | 是 | 发现编号的前缀或 `OD-` 加决定编号的字母 |
| `from` | 整数 | 是 | — |
| `to` | 整数 | 是 | — |
| `next` | 整数 | 否 | 下一个可取的号；用尽为 `-` |
| `state` | 文字 | 是 | `在用`、`用尽`、`交还` 或 `作废` |
| `seq` | 整数 | 是 | — |

### T59 台账快照：告知

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `seq` | 整数 | 是 | `notice.send` 的 `seq` |
| `kind` | 文字 | 是 | [告知与回执](#告知与回执) 的种类 |
| `about` | 文字 | 是 | PR、页或任务 |
| `to` | 项目键 | 是 | 列表 |
| `acked` | 项目键 | 否 | 已回执的项目，列表；`prerequisite` 与 `criterion` 两种可能只是任务会话读到了，是不是项目的答复看那条事件的 `actor.session` |

### T60 台账快照：活动位数

一行。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `slots` | 整数 | 是 | 活动位数 N |
| `decision` | 决定编号 | 否 | 照初值为 `-` |
| `date` | 日期 | 是 | — |
| `seq` | 整数 | 否 | 照初值为 `-` |

### T61 台账快照：发现

一条发现一行；阶段取该项目的当前阶段，已关闭阶段导入的行也在其中（[ADR-0082](../decisions/0082-koine-findings-ledger.md) 决策 9）。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `id` | 发现编号 | 是 | — |
| `stage` | 文字 | 是 | 登记它的阶段：项目键、`/` 与版本，如 `koine/0.2` |
| `date` | 日期 | 是 | — |
| `severity` | 严重度 | 是 | — |
| `state` | 发现状态 | 是 | — |
| `origin` | 文字 | 是 | 来源 |
| `assignees` | 任务编号 | 否 | 列表 |
| `to_project` | 项目键 | 否 | 转出到的项目，列表 |
| `to_id` | 发现编号 | 否 | 对方接收后的新号，列表，与 `to_project` 同序，未接收的写 `-` |
| `from_id` | 发现编号 | 否 | 本条接收自的原编号 |
| `pending` | 文字 | 否 | 待证的处置：证据键与记录的路径 |
| `text` | 文字 | 是 | 发现 |
| `suggestion` | 文字 | 否 | 建议归属，含补记（写法见 [发现](#发现) 的 `finding.note` 一行） |
| `seq` | 整数 | 是 | 本行所依的最后一个事件 |

### T62 文档元数据：共享页面表

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 页面 | 文字 | 是 | — |
| 路径规则 | 路径规则 | 是 | 命中其中一项、且不命中“不含”的文件是共享页面 |
| 不含 | 路径规则 | 否 | — |
| 说明 | 文字 | 否 | 只算其中一部分文件时写明哪些 |

### T63 交付计划：链深上限

只在“护栏”一节末尾的“链深上限”小节中，一张表、一行；是护栏 9 所说的链深上限，抽取器只读这里（DD-538）。改数照护栏 9 经负责人批准的计划变更，只改这一行。护栏 9 的句子不写这个数，指向本表，讲怎样计链深的话留着；句子写了“链深上限为 N”而与本表不同、没有本表、不是恰好一行或格中不是正整数，抽取器都报 error。小表前后各空一行，不缩进。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 链深上限 | 整数 | 是 | 正整数 |
| 说明 | 文字 | 否 | 暂时调高的写明为什么、什么时候改回 |

### L01 目标全集：krepi 的代码目录

三格的写法见 [三格的文法](#三格的文法)。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 代码 | 代码 | 是 | 链接到研究小节 |
| 名称 | 文字 | 是 | — |
| 所挂条目 | 条目引用 | 是 | 或四种特殊值：每版例行（…）、不挂条目（…）、写进 ADR-nnnn 决策 n、并入 代码 |
| 验证等级 | 文字 | 是 | — |
| 落点 | 落点 | 是 | 代码目录的落点只列版本 |

### L02 目标全集：代码目录（kosmo 与没有专用表类型的项目）

三格的写法见 [三格的文法](#三格的文法)。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 代码 | 代码 | 是 | 有目标研究目录的项目（如 kosmo）链接到研究小节，没有的只写代码 |
| 名称 | 文字 | 是 | — |
| 落点 | 落点 | 是 | 同上 |

### L03 目标全集：koine 的代码目录

三格的写法见 [三格的文法](#三格的文法)。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 代码 | 代码 | 是 | — |
| 名称 | 文字 | 是 | — |
| 内容 | 文字 | 是 | — |
| 落点 | 落点 | 是 | 实例化编号写在括注中 |

### L04 目标全集：kyto 的代码目录

三格的写法见 [三格的文法](#三格的文法)。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 代码 | 代码 | 是 | 链接到研究小节 |
| 名称 | 文字 | 是 | — |
| 归属 | 文字 | 是 | 六种归属之一，括号内是注 |
| 落点 | 落点 | 是 | 代码目录的落点只列版本 |

### L05 目标全集：kalyx 的旧项

三格的写法见 [三格的文法](#三格的文法)。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 代码 | 代码 | 是 | — |
| 冻结树中的能力 | 文字 | 是 | — |
| 落点 | 落点 | 是 | 以本格为准（OD-D185 第 10 题） |

### L06 目标全集：kalyx 的地基组件

三格的写法见 [三格的文法](#三格的文法)。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 代码 | 代码 | 是 | — |
| 组件 | 文字 | 是 | 说明与准入条件写在这里 |
| 落点 | 落点 | 是 | 以本格为准（OD-D185 第 10 题） |
| 计划的首个生产调用者 | 文字 | 是 | — |

### L07 目标全集：拆分的代码（kalyx 之外的项目）

三格的写法见 [三格的文法](#三格的文法)。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 代码 | 代码 | 是 | — |
| 名称 | 文字 | 是 | — |
| 各部分的落点 | 落点 | 是 | 按部分写；krepi 的部分后可带所挂条目与相对位置 |

### L08 目标全集：kalyx 的拆分的代码

三格的写法见 [三格的文法](#三格的文法)。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 代码 | 代码 | 是 | 只含归档全集的子功能（OD-D185 第 10 题） |
| 各部分的落点 | 落点 | 是 | 按部分写 |

### L09 目标全集：kalyx 的整体落点

kalyx 的这张表是代码落点的家；krepi、kosmo、kyto 同表头的代码清单是派生表（T37，及不入规格的两张）。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 版本 | 版本 | 是 | — |
| 代码 | 代码列表 | 是 | 各代码之后可带实例化编号的括注（同现行）；只含归档全集的子功能（OD-D185 第 10 题）；没有代码的版本不设行（ADR-0078 决策 11） |
| 个数 | 整数 | 是 | 等于所列代码数 |

### L10 目标全集：krepi 的条目表

三格的写法见 [三格的文法](#三格的文法)。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 条目 | 文字 | 是 | 条目名，可带“（原名「X」）” |
| 内容 | 文字 | 是 | — |
| 代码 | 落点 | 是 | 条目表的代码格：按相对位置分部分，实例化编号写在这里 |
| 覆盖需求 | 文字 | 是 | — |
| 承接的旧任务 | 文字 | 是 | — |
| 前提与待决定 | 前提 | 是 | 待决定分句另认 |
| 状态 | 实例化状态 | 是 | — |

### L11 目标全集：kyto 的条目表

三格的写法见 [三格的文法](#三格的文法)。

| 列 | 值类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| 条目 | 文字 | 是 | 条目名 |
| 内容 | 文字 | 是 | 条件与下限写在这里 |
| 代码 | 代码列表 | 是 | 承接的主要代码 |
| 需求编号 | 文字 | 是 | — |
| 前提 | 前提 | 是 | — |
| 落点（横握；翻盖；共用） | 落点 | 是 | 三段，实例化编号写在这里 |
| 状态 | 实例化状态 | 是 | — |

## 哪里必需

| 位置 | YAML 头 |
| --- | --- |
| `docs/decisions/` 中编号开头的文件（不含 0008 的历史入口） | 必需（`ADR_REQUIRED_FROM` 为 1；ADR 回填之前为 0042，只要求编号不小于它的） |
| `docs/proposals/` 中 `cas-*.md` 以外的文件 | 必需（提案回填之前，ADR-0042 合并时已有的提案可以没有） |
| `progress/history/` 下 krepi、kalyx、kosmo、kyto、kamp、krino、kyklo、koine、kyma 与 maintenance 目录中以日期开头的记录 | 必需（记录回填之前只要求文件名日期不早于 `REQUIRED_FROM` 的，kyma 的可以有） |
| `templates/`（不含 `cas-proposal-record.md`） | 必需 |
| `docs/research/`、`docs/architecture/`、`docs/governance/` 与 `docs/product/`（冻结清单中的除外） | 必需（`koine/0.1/C00/T01` 回填之前只要求加入日期不早于 `FOUR_KINDS_FROM` 的与还没有提交的） |
| 其他 Markdown 文件，包括计划、状态页、冻结的归档、冻结清单中的四类文档与 System、CAS 的历史记录 | 不用 |

`ADR_REQUIRED_FROM` 原为 ADR-0042 的编号，ADR 回填后为 1；`REQUIRED_FROM` 是 ADR-0042 合并日的次日，记录回填之后不再决定哪里必需，只用来区分 ADR-0042 之前写成的记录：文件名日期早于它的记录才可以保留 [批次记录](#批次记录) 所说的两种旧写法。两者都是抽取器（`atlas/extractor/sources/front-matter.ts`）中的常量；ADR-0042 合并时已有的提案曾列在常量 `PROPOSALS_WITHOUT_METADATA` 中，提案回填后按 ADR-0042 决策 14 删去（[维护记录](../../progress/history/maintenance/2026-11-12-record-metadata-require.md)）。自 ADR 回填起，缺少“后续变更”注记是错误（抽取器的诊断 `adr-later-change`，在 `atlas/extractor/sources/front-matter.ts`）。

研究、架构、治理与产品文档的文件名没有日期，回填之前以 git 中的加入日期区分新旧（[ADR-0057](../decisions/0057-koine-document-fields.md) 决策 14、16）：加入日期不早于 `FOUR_KINDS_FROM`（ADR-0057 合并日的次日）的与还没有提交的必需，其余有就检查。`koine/0.1/C00/T01` 回填了此前加入的文件，并把要求扩到这四类中不在冻结清单上的全部文件（其 D4）：`FOUR_KINDS_FROM` 与从 git 读取加入日期的部分随之从当时的检查脚本删去，已提交、还没有提交与浅克隆中的文件一样检查，浅克隆也不再给警告。

`SIZE_FROM` 与 `atlas/extractor/sources/stage-pages.ts` 中的 `SEVERITY_FROM` 都是 ADR-0073 合并日的次日，只决定哪些记录核对体量、哪些发现登记行核对分级（[历史记录](#历史记录) 的“体量”一段与 [计划与状态页的表](#计划与状态页的表) 的“发现登记”一条），不要求回填。

开工记录的 `context` 不是必填键（[ADR-0056](../decisions/0056-koine-context-and-assignees.md) 决策 1、16）：同一脚本中的常量 `CONTEXT_FROM` 是 ADR-0056 合并日的次日；文件名日期不早于它的开工记录照 [开工记录](#开工记录) 写，没有可列的不写；早于它的写成于这条规则之前，不回填，有这个键是错误。

## 模板与检查

模板带它所产生的文件的 YAML 头，值是占位（“待填写”）；检查脚本只核对模板的键与版式，值看起来像具体的编号、引用或日期即是错误。复制模板后按本页填写，删去没有内容的键。研究、架构、治理与产品文档共用 [文档模板](../../templates/document.md)。

修改本页的规则或 YAML 头的检查（`atlas/extractor/sources/front-matter.ts`）时，由 PR 上 CI 的单元测试核对，复现时在 `atlas/` 中单跑 `npx vitest run tests/records tests/lib/metadata.test.ts`。其中研究、架构与治理各一份加了 YAML 头的副本在 [`atlas/tests/fixtures/four-kinds/`](../../atlas/tests/fixtures/four-kinds/)（`koine/0.3/A01/T00` 批 3 从 `scripts/fixtures/four-kinds/` 移来），以 `.md.txt` 为后缀，不算仓库的文档；抽取器的测试（`atlas/tests/records/front-matter.test.ts`）把它们放回原路径，核对 YAML 头通过检查，块中埋下的问题报在文件的那一行（行号照文件，ADR-0057 决策 20）。
