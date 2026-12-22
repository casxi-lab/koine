---
kind: governance
projects: [build, koine]
---

# 文档类别与生命周期

本页是 koine 仓库根（`atlas/` 之外）文件的类别、生命周期、冻结清单、归档目录、迁移的例外、入口可达与链接目标的唯一规则，决策理由见 [ADR-0055](../decisions/0055-koine-document-categories-lifecycle.md)。YAML 头与计划、状态页中结构化的表见 [文档元数据](metadata.md)；`atlas/` 照实现仓库的规则，不在本页。[类别表](#类别表) 与 [冻结清单](#冻结清单) 两张表由 `atlas/` 的抽取器直接读取（`atlas/extractor/lib/documents.ts`），检查在作业 `check` 的抽取器一步中运行（见 [检查](#检查)），规则的文字只在本页。改两张表的列或路径规则的写法时，在同一个 PR 中改本页、抽取器与它的测试。

## 类别表

类别是文件的角色，由路径决定。每个文件恰好命中一行：命中“路径规则”中的一项、且不命中“不含”中的任何一项。路径规则是逐段匹配的 glob：`*` 匹配一段路径中的任意字符（不跨 `/`），`**` 匹配任意多段（含零段），`[0-9]` 匹配一个字符。[归档目录](#归档目录) 中的文件去掉开头的 `archive/` 之后匹配，所以同一张表在迁移前后都成立。没有命中或命中多于一行都是错误；新增一种文件而本表没有命中的行时，在加文件的同一个 PR 中给本表加路径规则或类别。“默认生命周期”的含义见 [生命周期](#生命周期)。

| 类别 | 名称 | 路径规则 | 不含 | 默认生命周期 |
| --- | --- | --- | --- | --- |
| `entry` | 入口页 | `README.md`、`AGENTS.md`、`CONTRIBUTING.md` | — | `active` |
| `overview` | 总览与工作区 | `progress/README.md`、`progress/WORKSPACE.md`、`progress/linear.md`、`progress/archive/workspace.md` | — | `active` |
| `product` | 产品 | `docs/product/*.md` | — | `active` |
| `architecture` | 架构 | `docs/architecture/*.md` | — | `active` |
| `governance` | 治理规则 | `docs/governance/*.md` | — | `active` |
| `research` | 研究 | `docs/research/*.md`、`docs/research/*/*.md` | — | `reference` |
| `decision` | 决策 | `docs/decisions/*.md` | — | `reference` |
| `proposal` | 提案 | `docs/proposals/*.md`、`docs/proposals/*/*.svg` | — | `reference` |
| `project-plan` | 交付计划 | `plans/*.md`、`plans/archive/*.md` | `plans/*-*.md`、`plans/archive/*-*.md`、`plans/roadmap.md` | `active` |
| `stage-plan` | 阶段计划 | `plans/*-[0-9]*.md`、`plans/archive/*-[0-9]*.md`、`plans/archive/cas-features.md`、`plans/archive/cas-performance.md`、`plans/archive/cas-performance-next.md` | — | `active` |
| `target-scope` | 目标全集 | `plans/*-target-*.md`、`plans/archive/*-target-*.md`、`plans/archive/cas-versions.md` | — | `active` |
| `roadmap` | 路线图 | `plans/roadmap.md` | — | `active` |
| `ledger` | 编号对照 | `plans/*id-migration.md` | — | `reference` |
| `status` | 状态页 | `progress/projects/*.md`、`progress/archive/*.md` | `progress/archive/workspace.md` | `active` |
| `record` | 历史记录 | `progress/history/*.md`、`progress/history/*/*.md` | — | `reference` |
| `data` | 数据表 | `progress/data/*/*` | — | `reference` |
| `template` | 模板 | `templates/*.md` | — | `active` |
| `tool` | 本机工具 | `tools/*/**` | — | `active` |
| `repo-config` | 仓库配置 | `.gitignore`、`.githooks/*`、`extractor-warnings.tsv`、`citations-known.tsv`、`.github/workflows/*.yml` | — | `active` |
| `asset` | 图像资源 | `.github/assets/*` | — | `active` |

- **与“哪里必需”的关系。** [文档元数据](metadata.md#哪里必需) 中带 YAML 头的各类都在同名类别中：ADR 在 `decision`，提案在 `proposal`，历史记录在 `record`，模板在 `template`，研究、架构、治理与产品文档在 `research`、`architecture`、`governance` 与 `product`（它们的 `kind` 就是类别键，[ADR-0057](../decisions/0057-koine-document-fields.md)）；同一类别中不要求 YAML 头的文件只因只用于冻结项目，或是该表写明的个例；`proposal` 中的布局图（`docs/proposals/*/*.svg`）不是 Markdown，不带 YAML 头。“哪里必需”的条文不由本页改。
- **与抽取器的关系。** 抽取器的文档种类（`atlas/shared/model.ts` 的 `DocKind`）中 `archive` 是位置，不是角色，它的文件按本表归入各类别，归档由生命周期表达；`governance` 中的 AGENTS 与 CONTRIBUTING 归 `entry`；`readme` 与 `other` 中 `tools/heavy/` 下的两页归 `tool`。抽取器改读本表由 `koine/0.1/A02/T00` 做。逐类的对照见 ADR-0055 决策 2。

## 生命周期

每个文件有五个生命周期状态之一。切片的必读层与指针层由 `koine/0.1/A01/T01` 按文档种类定，生命周期不改变这两层；下表“切片与搜索”一列是默认读法的过滤与标注（`koine/0.1/A02/T00`），“照常”即按 `koine/0.1/A01/T01` 列出。

| 状态 | 含义 | 正文谁可以改 | 状态谁可以改 | 检查 | 切片与搜索 |
| --- | --- | --- | --- | --- | --- |
| `active` | 一处之家：事实变了就改 | [信息归属](../../CONTRIBUTING.md#文档信息归属) 所列的维护者 | 默认由类别定；四类文档逐文件不同的由 YAML 字段写出；转为 `legacy` 由处置表（架构页与 legacy 文档为 [ADR-0058](../decisions/0058-koine-architecture-split.md) 决策 6、10、11）或定该页的 ADR | 现有检查；四类文档的字段（`koine/0.1/G00/T01`） | 照常；搜索包含 |
| `reference` | 有日期的研究、依据或记录，写成之后不随时改；与计划不一致时以计划为准 | 内容由所属项目的计划变更或 ADR 跟着改；koine 只改写法与位置 | 同 `active`；转为 `frozen` 由决策 ADR 写进冻结清单 | 现有检查；研究的日期与基线（`koine/0.1/G00/T01`） | 照常；搜索包含 |
| `legacy` | 为冻结项目写成、仍被现行文件引用，等承接 | 只改过时的指针（`koine/0.1/C00/T03`） | 处置表写定（ADR-0058 决策 6、10、11，见 [架构页与 legacy 文档的处置](#架构页与-legacy-文档的处置)）；承接方合并之后由 `koine/0.1/C00/T03` 按处置表写进冻结清单（其 D1、D3） | 现有检查；承接者的写法随四类文档的字段（`koine/0.1/G00/T01`） | 照常，注明承接者；搜索包含并标注 |
| `frozen` | 只适用于冻结项目，正文不再改，只按 [迁移的例外](#迁移的例外) 改路径；等迁入归档目录 | 无 | 冻结清单按决策 ADR 增改；解冻只经负责人的 ADR | 冻结清单的每个路径规则都有文件（[检查](#检查)）；main 上被改、现行页不钉住提交地以它为依据，各有诊断（`koine/0.1/A02/T00`） | 不进默认切片，必读层直接链接时列为指针并注明；搜索默认排除，可选包含 |
| `archived` | 已迁入归档目录的冻结材料 | 无 | 只由迁移在移动时改（`koine/0.1/C00/T00`；承接后冻结的页为 `koine/0.1/C00/T03`） | 同 `frozen`；归档目录中只有冻结材料（[检查](#检查)）；归档目录之外不再有冻结材料（0.1 阶段门第 5 项） | 同 `frozen` |

一个文件的生命周期按下列次序取第一个适用的：

1. 在归档目录中：`archived`，由目录表达，不写字段。
2. 命中 [冻结清单](#冻结清单)：`frozen`。冻结只由冻结清单表达，不写字段；冻结材料不另加 YAML 头，已有的 YAML 头（7 份 System 提案）照原样保留，迁入归档目录之后按原路径判定位置（[归档目录](#归档目录)）。
3. 研究、架构、治理与产品四类文档中写了生命周期字段的：该字段的值，取 `active`、`reference` 或 `legacy`。字段的键名是 `lifecycle`，只在与本表的默认生命周期不同时写，写法与检查见 [文档元数据](metadata.md#研究架构治理与产品)（[ADR-0057](../decisions/0057-koine-document-fields.md)）；值由 `koine/0.1/C00/T01` 回填。
4. 其余：类别表的默认生命周期。ADR 与提案沿用现有的 `status`，不另加生命周期字段：它们是 `reference`，被取代由 `status` 表达。

### 架构页与 legacy 文档的处置

架构页与为冻结项目写成、仍被现行文件引用的文档，各取下列三种处置之一。逐页的处置、指针的改法与承接者写在 [ADR-0058](../decisions/0058-koine-architecture-split.md) 决策 6–11，执行是 `koine/0.1/C00/T03`，承接的现状读交出它们的发现（[koine 0.1 阶段状态](../../progress/projects/koine-0.1.md#发现登记)）；架构页与实现仓库文档的分工见 [信息归属](../../CONTRIBUTING.md#文档信息归属)。

- **保留为一处之家。** 跨项目的契约：约束两个以上项目、或登记为 IF 接口的语义与验收；`active`。只约束一个项目的设计写在该项目的仓库，不在本仓库另写一份。
- **改为索引。** 一处之家在实现仓库的页：只留跨项目的分工、相关 ADR 与以 `仓库@提交:路径#节` 写的指向，不复制实现仓库的技术正文，仍为 `active`。被其他文件以编号引用的条目留下编号，各指向承接它的节。实现仓库尚未承接的节，以钉住改写任务开工提交的 `koine@提交:路径#节` 指向改写之前的旧版，承接合并之后改指实现仓库。
- **承接后冻结。** 只适用于冻结项目、仍有效的内容另有承接者的页：冻结之前为 `legacy`，正文只改过时的指针；`successor` 写承接者，承接方在实现仓库、还没有文件的写对方发现登记中的编号，对方还没有登记时写交出它的 koine 发现编号，对方登记之后改写（[要人填写的字段](metadata.md#要人填写的字段)）。承接方合并之后写进 [冻结清单](#冻结清单)，按 [归档目录](#归档目录) 迁入，正文不改；承接未合并的保留为 `legacy`，注明所等的对象。要实现仓库承接的内容以 koine 的发现交给该项目，该项目接收时在自己的发现登记中另登一条（[项目边界](../../plans/koine.md#项目边界)）。

## 冻结清单

冻结材料是只适用于冻结或归档项目（System、CAS、kyma）的文件。下表是全部冻结材料：路径规则与类别表的写法相同，指迁移之前的原路径；迁入归档目录之后，同一规则指 `archive/` 下的同名路径。冻结清单只按决策 ADR 增改，每一项的依据写在“依据”一列，写决策 ADR 的决策号；承接后冻结的页由 [ADR-0058](../decisions/0058-koine-architecture-split.md) 的处置表定（决策 6、10、11），承接方合并之后由 `koine/0.1/C00/T03` 加入（其 D1、D3），依据写这几条决策号。

| 组 | 路径规则 | 依据 |
| --- | --- | --- |
| System 的历史记录 | `progress/history/system/**` | ADR-0055 决策 7 |
| CAS 的历史记录 | `progress/history/cas/**` | ADR-0055 决策 7 |
| 状态归档 | `progress/archive/**` | ADR-0055 决策 7 |
| 计划归档 | `plans/archive/**` | ADR-0055 决策 7 |
| CAS 提案记录 | `docs/proposals/cas-*.md` | ADR-0055 决策 7 |
| CAS 治理页 | `docs/governance/cas-*.md` | ADR-0055 决策 8 |
| System 与 CAS 的旧编号对照 | `plans/id-migration.md`、`plans/cas-id-migration.md` | ADR-0055 决策 8 |
| CAS 的两份专题研究 | `docs/research/cas-advanced-functions.md`、`docs/research/cas-optimization.md` | ADR-0055 决策 8 |
| System 的提案 | `docs/proposals/activation-admission.md`、`docs/proposals/low-level-proof-pilot.md`、`docs/proposals/object-authority-lifecycle.md`、`docs/proposals/object-wait.md`、`docs/proposals/shared-group-stop.md`、`docs/proposals/shared-thread-cancellation.md`、`docs/proposals/shared-thread-fault.md` | ADR-0055 决策 9 |
| CAS 提案记录的模板 | `templates/cas-proposal-record.md` | ADR-0055 决策 9 |
| System 的底层证明研究 | `docs/research/low-level-proof-feasibility.md` | ADR-0055 决策 9 |
| System 的路线图记录 | `progress/history/roadmap/R01-system-foundation.md` | ADR-0055 决策 9 |
| 承接后冻结的页 | `docs/architecture/cas-formal-verification.md`、`docs/architecture/multicore.md`、`docs/architecture/system-recovery.md`、`docs/research/embassy-runtime.md`、`docs/research/kernel-experiments-2026-10.md`、`docs/research/kernel-research-2026-10.md` | ADR-0058 决策 6、10、11 |

不冻结的相关文件：CAS 目标研究（`docs/research/cas-target/` 与 `docs/research/cas-target-foundations.md`）是 `reference`，它们仍是 [kalyx 目标全集](../../plans/kalyx-target-scope.md) 的定义来源，kalyx 与 kosmo 对它们的引用不动；[krepi 旧编号对照](../../plans/krepi-id-migration.md) 自 [ADR-0071](../decisions/0071-koine-krepi-ledger-retirement.md) 起退役、停止追加，留在原处为 `reference`（类别表 `ledger` 一行），退役之后只许 [迁移的例外](#迁移的例外) 与只改写法的改动，由 `atlas/` 的抽取器核对（error 级诊断 `ledger-place`、`ledger-retired`，`atlas/extractor/sources/id-ledger.ts`；`koine/0.3/A01/T01` 批 3 移自 `scripts/check_krepi_stages.py`，判法与常量不改；ADR-0071 决策 1–3，修订 ADR-0055 决策 8）；kyma 与 kyto 共用的 [立项记录](../../progress/history/kyma/2026-11-08-founding.md) 也是 kyto 的立项记录，按 [ADR-0036](../decisions/0036-kyma-into-kyto-and-hil.md) 决策 2 留在原处，为 `reference`（ADR-0055 决策 7）。

## 归档目录

- **布局。** 仓库根下的 `archive/`。冻结材料按原路径放在它下面：`progress/history/system/x.md` 移到 `archive/progress/history/system/x.md`，`plans/archive/system.md` 移到 `archive/plans/archive/system.md`。冻结材料之间的相对位置因此不变，它们之间的链接不改。
- **内容。** `archive/` 下只有按原路径迁入的冻结材料，不放索引页、README 或其他文件。
- **迁移。** 由 `koine/0.1/C00/T00` 按项目分批执行，承接后冻结的页由 `koine/0.1/C00/T03` 迁入（其 D1）；迁移之前冻结材料留在原处，生命周期为 `frozen`。
- **YAML 头。** 迁入的文件保持原路径的身份。[文档元数据](metadata.md#哪里必需) 按位置判定 YAML 头是否必需、是哪一种，其他位置出现 YAML 头是错误（[ADR-0042](../decisions/0042-document-metadata.md) 决策 6）：归档目录中的文件按去掉 `archive/` 的原路径判定，与类别表相同。YAML 头中本仓库的路径值（`basis` 与 `artifacts`）照旧写原路径，所指文件迁入归档目录之后也算存在（ADR-0042 决策 7）。所以已有 YAML 头的冻结材料（7 份 System 提案）与指向冻结材料的路径值（ADR-0013–0016 `basis` 中的 5 处）迁移时都不改（ADR-0055 决策 16）。

## 迁移的例外

历史记录与 ADR 的正文不改写（[跟踪约定](tracking.md#一次工作的记录流程)、[CONTRIBUTING](../../CONTRIBUTING.md#文档信息归属)）；与之并列的例外是：迁移冻结材料时，下列三种文字只改路径部分，其余文字不动。它们出现在历史记录、ADR、冻结材料本身与其他文件中都适用：

1. 指向被移动文件的链接与反引号中的路径；
2. 不带提交、指向被移动文件的 `路径:行` 引文：只改路径，行号不变（迁移只移动文件，不改内容）；
3. 被移动文件中指向不移动文件的链接（相对路径多一级 `../`）。

冻结材料之间的链接因相对位置不变而不改；钉住提交的引用（`仓库@提交:路径`）指当时的文件，不改。指向不移动文件的引文不受迁移影响；行号引文的写法与检查读的已知清单见 [引用的写法](metadata.md#引用的写法)（[ADR-0070](../decisions/0070-koine-line-citations.md)），第 2 项所说的引文在清单中有条目的，迁移的 PR 同改条目的路径。YAML 头中的路径值不在例外之内，迁移时不改（[归档目录](#归档目录)）。

另一项例外只用于按里程碑拆 krepi 0.1 的阶段计划与状态页的那一批（[ADR-0066](../decisions/0066-koine-page-split-review.md) 决策 6，krepi 线的要求）：

4. krepi 的开工记录与在途记录（实施任务开工时经 krepi 线确认后冻结的清单）中，不带提交、指向 `plans/krepi-0.1.md` 或 `progress/projects/krepi-0.1.md` 的 `路径:行` 引文，所引的行移到里程碑页或在索引页上换了行号的，只改路径与行号，其余文字不动。

钉住提交的引用与 YAML 头中的路径值同样不改；其他历史记录、ADR 与现行页中的这类引文不改。

## 入口可达

每个文件都要从根 `README.md` 经链接可达：

- **Markdown 文件。** 经 Markdown 之间逐个文件的链接（Markdown 链接与引用式链接定义）可达；不可达是错误（抽取器的 `doc-unreachable`，移自 check-docs）。目录链接与 HTML 属性不放宽它。
- **已切换到台账的项目。** [台账生效表](tracking.md#台账生效表) 中状态为“台账”的项目，`progress/history/<项目>/` 下的记录与当前阶段的指向页（含 krepi 拆分阶段的里程碑指向页）算可达，生效表的这一行是入口：状态页改为指向页之后不再链接每份记录（负责人 2026-12-03 定，OD-D198 第 11 题；[ADR-0080](../decisions/0080-koine-ledger-rules.md) 决策 22）。核对由 `koine/0.3/A01/T02` D3 与 `koine/0.3/A05/T01` 实施；此前没有项目切换，现行检查照旧。生效表中有状态为“台账”的项目时，`progress/history/maintenance/` 下的维护记录也算可达；没有时照旧，由现行页链接（负责人 2026-12-15 定，OD-D564；`koine/0.3/A04/T03` 实施）。
- **其他文件。** 一个可达的 Markdown 文件以 Markdown 链接、引用式链接定义或 HTML 的 `src`、`srcset`、`href` 指向它，或指向包含它的目录（仓库根本身除外），即为可达。不可达的在 `koine/0.1/C00/T03` 关闭之前是警告，它关闭时改为错误（其 D5）。

`koine/0.1/G00/T00` 开工时不可达的 36 个文件及各自的处置写在其 [开工记录](../../progress/history/koine/2026-11-18-g00-t00-start.md#分母清单)，由 `koine/0.1/C00/T03` 处置。

## 链接的目标

Markdown 链接与引用式链接定义只指向仓库之内：路径以 `/` 开头的链接，以及相对路径越出仓库根的链接（中途越出、再经 checkout 目录名回到仓库的也算，如 `../koine/README.md`），都是错误。这样的链接按本机的文件系统解析，在一个 checkout 中通过、在另一个 checkout 或 CI 中失败；仓库之外的本机日志与私有产物照 [跟踪约定](tracking.md#一次工作的记录流程) 写成行内路径。

## 实现仓库的扩展

本节只写形式，键表与各仓库的表属目标全集 0.5 的 M05，到时由该任务写定：

- 每个实现仓库在自己的英文约定中写一张同形的表（路径规则、类别键、默认生命周期），`atlas/` 写在 [`atlas/README.md`](../../atlas/README.md) 的规则一节；
- 类别键共用一个词表：本页的键之外由各仓库按需要加键（如契约、需求、规格、证明一类，只是示例）；
- 引用写作 `仓库:路径` 时按该仓库的表判定类别；
- 生命周期的五个状态与本页相同。

## 检查

- **类别、冻结清单与归档目录。** `atlas/` 的抽取器（`atlas/extractor/sources/documents.ts`）读本页的两张表：每个文件恰好命中类别表的一行，否则是错误（`doc-category-count`）；冻结清单每一行的每个路径规则至少命中一个文件（原路径或 `archive/` 下的同名路径），归档目录中的每个文件都命中冻结清单，否则是错误（`documents-frozen-unmatched`、`doc-archive-frozen`）；两张表缺了或行的写法不对也是错误（`documents-table`）。文件是所读提交中 `atlas/` 之外的文件；以 `--worktree` 读工作树时是它索引中的文件（已暂存的新文件也算，未跟踪的不算）。
- **入口可达。** 同一模块按 [入口可达](#入口可达) 判定 Markdown 文件与其他文件，不可达是错误（`doc-unreachable`）；已切换项目的记录与指向页照该节第二条从 [台账生效表](tracking.md#台账生效表) 读出。
- **链接的目标。** `atlas/` 的抽取器按 [链接的目标](#链接的目标) 报 error `link-outside`（`atlas/extractor/sources/links.ts`）。
- **YAML 头。** 抽取器（`atlas/extractor/sources/front-matter.ts`）按 [归档目录](#归档目录) 的“YAML 头”一条判定归档目录中的文件与路径值，测试在 `atlas/tests/records/`。
- **测试。** `atlas/tests/documents/documents.test.ts`；改本页两张表的列或路径规则的写法、或改这些检查时，由 PR 上 CI 的单元测试核对，复现时在 `atlas/` 中单跑 `npx vitest run tests/documents`。本页的改动由作业 `check` 中的抽取器照上面各条判定。
