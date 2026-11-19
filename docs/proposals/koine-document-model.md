---
kind: proposal
status: decided
task: koine/0.1/G00/T00
batch: 1
criteria: [D1, D2, D3, D4, D5]
decided_by: [ADR-0055]
---

# koine 文档类别与生命周期：比较提案

- **性质**：`koine/0.1/G00/T00` 批 1 的比较提案（[koine 交付计划](../../plans/koine.md#任务行与执行) 的“决策任务”一条），覆盖判据 D1–D5 的候选与草稿；D2 的三案与 D3 的三个候选组交负责人选择（OD-D02–OD-D04，见 [待负责人决定](#待负责人决定)），回答写进批 2 的 ADR。本提案不是决定，推荐项是起草建议；它不改语料，不增加任何任务的交付物或判据（TS-01）。
- **决定**：负责人 2026-11-18 的回答与采纳见 [ADR-0055](../decisions/0055-koine-document-categories-lifecycle.md)，规则在 [文档类别与生命周期](../governance/documents.md)；与下文推荐不同的是 CAS 研究（只归档两份专题研究，20 份目标研究保留为 `reference`）与 kyma 的立项记录（也是 kyto 的立项记录，按 ADR-0036 决策 2 留在原处为 `reference`，ADR-0055 决策 7），另 9 个文件之外还纳入了 `archive/progress/history/roadmap/R01-system-foundation.md`。下文照批 1 原样保留。
- **判据与分母**：任务行见 [0.1 阶段计划](../../plans/koine-0.1.md#koine01g00-文档模型决策)；细化与分母见 [开工记录](../../progress/history/koine/2026-11-18-g00-t00-start.md)：D1 为 1,057 个文件，D3 为 397 个文件，D5 为 36 个文件。
- **基线**：koine main@`3798196a`。下文的计数都由项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-01/g00-t00/draft/doc_model_draft.py` 与同目录的两个查询辅助脚本在这一提交上算出（只用标准库，从 git 读，不读工作区），输出在 `koine-01/g00-t00/out/`；正式的检查在批 2 写进 `scripts/`。研究、架构、治理与产品文档的逐文件证据取自阶段 0 盘点的 `survey-research-architecture.md`（casxi-build `a569d1b`）。

## 类别表（D1）

类别是文件的角色，由路径规则决定；文件在哪里（现行目录树、今天的 `plans/archive/` 与 `progress/archive/`，或迁移之后的归档目录）是它的生命周期，见 [生命周期（D2）](#生命周期d2)。规则匹配去掉归档前缀之后的路径，所以同一张表在迁移前后都成立。草稿有 21 类，开工提交上 1,057 个文件逐个恰好命中一条规则，未归类 0、多重命中 0。

| 类别 | 路径规则 | 文件 | “哪里必需”的类 | 抽取器的 `docKindOf` |
| --- | --- | --- | --- | --- |
| `entry` 入口页 | 根目录的 `README.md`、`AGENTS.md`、`CONTRIBUTING.md` | 3 | 不用 | `readme` 1、`governance` 2 |
| `overview` 总览与工作区 | `progress/` 下的 `README.md`、`WORKSPACE.md`、`linear.md`，`archive/progress/archive/workspace.md` | 4 | 不用 | `progress` 3、`archive` 1 |
| `product` 产品 | `docs/product/*.md` | 1 | 不用 | `product` |
| `architecture` 架构 | `docs/architecture/*.md` | 15 | 不用 | `architecture` |
| `governance` 治理规则 | `docs/governance/*.md` | 9 | 不用 | `governance` |
| `research` 研究 | `docs/research/*.md` 与 `docs/research/<组>/*.md` | 69 | 不用 | `research` |
| `decision` 决策 | `docs/decisions/*.md` | 55 | ADR 54；历史入口 1 不用 | `adr` |
| `proposal` 提案 | `docs/proposals/*.md` | 32 | 提案 23；`cas-*` 9 不用 | `proposal` |
| `project-plan` 交付计划 | `plans/<键>.md`（不含 `roadmap.md`）及其归档 | 8 | 不用 | `project-plan` 5、`archive` 3 |
| `stage-plan` 阶段计划 | `plans/<键>-<版本>.md` 及其归档；CAS 的三份主线计划 `cas-features`、`cas-performance`、`cas-performance-next` | 11 | 不用 | `stage-plan` 6、`archive` 5 |
| `target-scope` 目标全集 | `plans/<键>-target-scope.md`、`-target-codes.md`、`-target-v<版本>.md` 及其归档；`archive/plans/archive/cas-versions.md` | 19 | 不用 | `target-scope` 16、`archive` 3 |
| `roadmap` 路线图 | `plans/roadmap.md` | 1 | 不用 | `roadmap` |
| `ledger` 编号对照 | `plans/*id-migration.md` | 3 | 不用 | `migration` |
| `status` 状态页 | `progress/projects/*.md`；`progress/archive/*.md`（不含 `workspace.md`） | 12 | 不用 | `status` 6、`archive` 6 |
| `record` 历史记录 | `progress/history/*.md` 与 `progress/history/<目录>/*.md` | 655 | 历史记录 309；System 223、CAS 120、`linear.md` 1、`roadmap/` 2 不用 | `record` |
| `data` 数据表 | `progress/data/<键>-<版本>/*` | 116 | Markdown 3 不用；表 113 | `data` 3；其余不建索引 |
| `template` 模板 | `templates/*.md` | 9 | 模板 8；`cas-proposal-record.md` 1 不用 | `template` |
| `check` 检查脚本与测试 | `scripts/*.py`、`tests/*.py` | 14 | 不是 Markdown | 不建索引 |
| `tool` 本机工具 | `tools/<名>/` 下的全部文件 | 14 | Markdown 2 不用 | `readme` 1、`other` 1；其余不建索引 |
| `repo-config` 仓库配置 | `.gitignore`、`.githooks/*`、`requirements.txt`、`.github/workflows/*.yml` | 4 | 不是 Markdown | 不建索引 |
| `asset` 图像资源 | `.github/assets/*` | 3 | 不是 Markdown | 不建索引 |

与两张现有的表对照：

- **“哪里必需”的 4 类**（[文档元数据](../governance/metadata.md#哪里必需)）都落在同名类别中：ADR 在 `decision`，提案在 `proposal`，历史记录在 `record`，模板在 `template`。同一类别中不要求 YAML 头的文件只有两种原因：只用于冻结项目（`cas-*` 提案、System 与 CAS 的记录、CAS 提案记录的模板），或是写明的个例（ADR-0008 的历史入口、`progress/history/linear.md` 与 `progress/history/roadmap/` 下的 2 份）。所以“哪里必需”可以写成“类别加生命周期”的表，要求本身不变；四类文档的要求由 `koine/0.1/G00/T01` 改。
- **`docKindOf` 的 19 种**：15 种各整体落在一个类别中（`progress` 即 `overview`、`adr` 即 `decision`、`migration` 即 `ledger`，其余同名）。不对应的 4 种：`archive` 是位置，不是角色，它的 18 个文件按角色归入 `project-plan`、`stage-plan`、`target-scope`、`status` 与 `overview`，归档由生命周期表达；`governance` 另含 AGENTS 与 CONTRIBUTING，归 `entry`；`readme` 含根 README 与 `tools/heavy/README.md`，分归 `entry` 与 `tool`；`other` 只有 `tools/heavy/DEPLOY.md`，归 `tool`。抽取器不建索引的 146 个非 Markdown 文件归 `data`、`check`、`tool`、`repo-config` 与 `asset`。抽取器怎样改读这张表由 `koine/0.1/A02/T00` 做，本任务不改 `atlas/`。
- **规则的写法**：批 2 的检查对每个文件求命中的规则，未命中或多于一条都是错误；规则写在规则页的一张表中，检查脚本与抽取器都从这一处取（koine 交付计划“检查的唯一来源”一条）。

实现仓库扩展的形式（不归类实现仓库的文件，目标全集 0.3 的 M05）：每个实现仓库在自己的英文约定中写一张同形的表（路径规则 → 类别键），`atlas/` 写在 `atlas/README.md` 的规则一节；类别键共用一个词表，本表的键之外为实现仓库保留 `contract`、`requirements`、`specification`、`proof`、`convention`、`porting`、`feature`、`source`、`test` 与 `fixture`；引用写作 `仓库:路径` 时按该仓库的表判定类别；生命周期的词表与本仓库相同。

## 生命周期（D2）

盘点给出三案，下面每案写每个状态的含义、谁可以改正文与状态、检查查什么、切片与搜索默认读不读。研究、架构、治理与产品 94 份的分布取自盘点的逐文件判断（`survey-research-architecture.tsv` 的三列），其余类别按类别默认（[类别的默认状态](#类别的默认状态)）；盘点把 20 份 CAS 目标研究判为 A 的 `reference`，OD-D03 若定为冻结归档，A 的分布改为 `reference` 43、`frozen` 26（迁移后为 `archived`）。

切片的必读层与指针层由 `koine/0.1/A01/T01` D1、D2 按文档种类定（ADR、架构页、契约与研究列为指针，依赖任务的记录进必读层），生命周期不改变这两层；三案的默认读法都只是过滤与标注（`koine/0.1/A02/T00` D1 的“按生命周期的默认读法过滤”）。下表“切片”一列中的“照常”即按 `koine/0.1/A01/T01` 列出。

### A：五态（推荐）

| 状态 | 含义 | 正文谁可以改 | 状态谁可以改 | 检查 | 切片 | 搜索 | 四类文档 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `active` | 一处之家，事实变了就改 | 信息归属表所列的维护者 | 写成时按类别默认；转 `legacy` 由处置表（架构页为 `koine/0.1/G00/T03`）或定该页的 ADR | 现有检查；字段合法（`koine/0.1/G00/T01` D4） | 照常 | 包含 | 16 |
| `reference` | 有日期的研究、依据或记录，写成后不随时改；与计划不一致时以计划为准 | 内容由所属项目的计划变更或 ADR 跟改（如 ADR-0052 决策 21）；koine 只改写法与位置 | 写成时按类别默认；转 `frozen` 由决策 ADR | 研究的日期与基线（`koine/0.1/G00/T01` D2） | 照常 | 包含 | 63 |
| `legacy` | 为冻结项目写成、仍被现行文件引用，等承接 | 只改过时的指针（`koine/0.1/C00/T03` D2） | 处置表写定；承接方合并后改 `frozen`（`koine/0.1/C00/T03` D1） | 写明承接者（字段由 `koine/0.1/G00/T01` 定） | 照常，注明承接者 | 包含并标注 | 9 |
| `frozen` | 只适用于冻结项目，正文不再改（只按 D4 的例外改链接路径），等迁入归档 | 无 | 本 ADR 的冻结清单与之后的决策 ADR；解冻只经负责人 ADR | main 上正文被改、现行页不钉住提交地以它为依据，各给诊断（`koine/0.1/A02/T00` D4） | 不进默认切片；必读层直接链接时列为指针并注明 | 默认排除，可选包含 | 6 |
| `archived` | 已迁入归档目录的冻结材料 | 同 `frozen` | 只由迁移（`koine/0.1/C00/T00`）在移动时改，由目录表达，不写字段 | 同 `frozen`；归档目录之外不再有冻结材料（0.1 阶段门第 5 项） | 同 `frozen` | 同 `frozen` | 0 |

取舍：能标出等承接的 9 页，`koine/0.1/G00/T03` D3 与 `koine/0.1/C00/T03` D3 直接用这一状态，切片与搜索给它们注明承接者；冻结材料默认不进切片（三案都能做到）。代价是五个值，`frozen` 与 `archived` 的差别只在位置。

### B：三态

| 状态 | 含义 | 谁可以改 | 检查 | 切片 | 搜索 | 四类文档 |
| --- | --- | --- | --- | --- | --- | --- |
| `maintained` | 一处之家，含等承接的页；含旧编号的页另用布尔键 `legacy_ids` 标出 | 同 A 的 `active` | 同 A 的 `active` | 照常 | 包含 | 22 |
| `snapshot` | 有日期的研究、记录、ADR 与提案 | 同 A 的 `reference` | 同 A 的 `reference` | 照常 | 包含 | 66 |
| `frozen` | 冻结材料；在归档目录中即已迁移 | 同 A 的 `frozen`、`archived` | 同 A 的 `frozen` | 不进默认切片 | 默认排除 | 6 |

取舍：最简单。但等承接的 9 页分在 `maintained`（6 页）与 `snapshot`（3 份研究）中，与一处之家或其他研究同值，`legacy_ids` 也标不出它们（现行的 `interfaces.md` 有 63 处 System 编号，却是一处之家），`koine/0.1/G00/T03` 要另设标记。

### C：沿用 ADR 的状态枚举

| 状态 | 含义 | 谁可以改 | 检查 | 切片 | 搜索 | 四类文档 |
| --- | --- | --- | --- | --- | --- | --- |
| `accepted` | 现行：一处之家、研究与等承接的页都在此 | 同 A 的 `active` | 与 ADR 的 `status` 同一枚举 | 照常 | 包含 | 67 |
| `partially-superseded` | 部分被取代（CAS 目标研究 20 份与 `system-recovery`） | 同 A 的 `legacy` | 同上 | 照常，注明部分取代 | 包含 | 21 |
| `superseded` | 被取代或冻结；在归档目录中即已迁移 | 同 A 的 `frozen` | 同上 | 不进默认切片 | 默认排除 | 6 |

取舍：与 ADR、检查脚本和抽取器现有的枚举一致。但架构与治理页没有“提出、采纳”的过程，`accepted` 对它们不准确；等承接的 9 页中 8 页与一处之家同为 `accepted`，标不出承接者；`partially-superseded` 把 20 份 CAS 目标研究与 `system-recovery` 归为一类；`proposed` 没有对象。

### 怎样表达，与 `koine/0.1/G00/T01` 的分工

三案的表达方式相同：

- **按类别默认**：类别表加一列默认状态，大多数文件不写任何标记（见下一节）。
- **YAML 字段**：只有研究、架构、治理与产品四类文档逐文件不同，由 YAML 头的一个字段表达；键名、写法、是否必填写进 `koine/0.1/G00/T01` 的字段表，并由它在 `check_metadata.py` 中检查；值由 `koine/0.1/C00/T01` 回填。
- **目录**：归档目录中的文件即 `archived`（B、C 为 `frozen`、`superseded`），冻结材料不加 YAML 头（`koine/0.1/G00/T01` 的不含列）。
- **ADR 与提案**：沿用现有的 `status`，不另加字段；A、B 中它们的状态是 `reference`、`snapshot`，被取代由 `status` 表达。

本任务定词表、每个状态的含义与规则、检查的内容、默认读法与上面的表达方式，批 2 实现类别表与入口可达的检查（D6）；生命周期字段的检查在 `koine/0.1/G00/T01`，抽取器按默认读法过滤与冻结文件的诊断在 `koine/0.1/A02/T00`。

### 类别的默认状态

按 A 写；B、C 照各自的对应改名。

| 默认状态 | 类别 |
| --- | --- |
| `active` | `entry`、`overview`、`product`、`architecture`、`governance`、现行的 `project-plan`、`stage-plan`、`target-scope` 与 `status`、`roadmap`、`ledger` 中的 krepi 旧编号对照、`template`、`check`、`tool`、`repo-config`、`asset` |
| `reference` | `research`、`decision`、`proposal`、`record`、`data` |
| `frozen` | 冻结材料的 6 组（今天在 `plans/archive/`、`progress/archive/` 与原目录中）与 D3 定为冻结归档的候选组，迁移之前 |
| `archived` | 归档目录中的全部文件，迁移之后 |

四类文档中逐文件不同于默认的，由 YAML 字段写出（如架构页的 `legacy`、`frozen`）。

## 冻结范围（D3）

### 冻结材料的 6 组

| 组 | 规则 | 文件 | 字节 | 现行文档的链接（文件数） | 不带提交的 `路径:行` 引文 | 检查脚本与数据中的路径 |
| --- | --- | --- | --- | --- | --- | --- |
| System 的历史记录 | `progress/history/system/` | 223 | 2,361,844 | 24（13） | 10 | 4 |
| CAS 的历史记录 | `progress/history/cas/` | 120 | 2,259,816 | 19（5） | 1 | 0 |
| kyma 的记录 | `progress/history/kyma/` | 1 | 23,166 | 9（7） | 0 | 1 |
| 状态归档 | `progress/archive/` | 7 | 376,121 | 97（59） | 3 | 14 |
| 计划归档 | `plans/archive/` | 11 | 560,938 | 103（56） | 27 | 18 |
| CAS 提案记录 | `docs/proposals/cas-*` | 9 | 868,861 | 8（3） | 0 | 7 |
| 合计 | | 371 | 6,450,746 | 260 | 41 | 44 |

“现行文档”指 6 组与三个候选组以外的文件；路径的计数是脚本与数据文件中这些目录名出现的次数（检查脚本与测试 10 个、kyto 的数据表 1 个）。

### 三个候选组

**CAS 治理页**（`archive/docs/governance/cas-documentation-and-testing.md`、`cas-proof-development.md`，25,220 字节）

- 冻结的证据：两页的横幅写明只适用于冻结的 casxi-cas、正文不再修改、kalyx 不沿用；AGENTS 中同样写明只适用于冻结的 casxi-cas；盘点三案都判为冻结。
- 谁还读：现行文档的链接 13 处在 9 个文件（ADR 4 份共 7 处、CAS 提案记录的模板 2 处、AGENTS、架构页 `cas-formal-verification`、治理页 `proof-development`、krepi 的 1 份记录）；检查脚本与抽取器都不读。
- 推荐：冻结归档。

**System 与 CAS 的旧编号对照**（`archive/plans/id-migration.md`、`archive/plans/cas-id-migration.md`，89,055 字节）

- 冻结的证据：只记冻结的 System、CAS 编号的去向，不再追加；内容随两个项目冻结。
- 谁还读：现行文档的链接 36 处在 22 个文件，其中 AGENTS、README、跟踪约定（7 处）、总览、工作区与 Linear 对应页把它们当作读旧编号的入口，另有 ADR 8 份共 9 处、kalyx 的交付计划、状态页与 2 份记录。检查脚本：`check_cas_tracks.py` 读 `archive/plans/cas-id-migration.md`，核对的是 CAS 归档自己（M00–M30 的别名指向归档计划中的编号），路径常量随 `koine/0.1/C00/T00` D3 改；`check-docs.py` 与 `check_krepi_stages.py` 按文件名豁免（名字含 `id-migration`），移动后仍有效。抽取器的 `docKindOf` 按文件名认它们；时间线按路径认 `plans/` 与 `plans/archive/` 下的对照，迁到归档目录之前要先改（共用判据 SC，交 `koine/0.1/A02/T01`）。
- 推荐：冻结归档；读旧编号的入口链接只改路径。

**CAS 研究**（`docs/research/cas-target/` 19 份、`cas-target-foundations.md`、`cas-advanced-functions.md`、`cas-optimization.md`，1,753,265 字节）

- 冻结的证据：为冻结的 CAS 写成，ADR-0012 决策 4 定为背景、不是需求来源；域文档的正文自 2026-10-15 起只改过链接路径；正文有 617 处冻结的 `cas/F…` 编号；两份专题研究中 `cas-advanced-functions` 写明是原 v0.5 规划的设计依据，`cas-optimization` 把当前实现与结果指向 CAS 的状态归档，入链除归档与 CAS 的历史记录外只有架构页 `cas-system-codesign` 的一处，盘点判为冻结；20 份目标研究盘点判为 `reference`（A）、`partially-superseded`（C）。
- 谁还读：[kalyx 目标全集](../../plans/kalyx-target-scope.md) 以“归档的 CAS 目标功能全集”与这些研究为域 A–Q、子功能与 X1–X8 的定义，其中目标功能全集已经在 `plans/archive/`；它还在 0.4、0.5 两版的说明中点名代数与数论、线性代数、化简三份研究，供实例化时引用。kalyx 组件的语义以各组件的 `contract.md` 为准（ADR-0024 决策 14）。现行文档的链接 12 处（含一个目录链接）在 7 个文件（kalyx 目标全集 4、kosmo 研究 4、krepi 与 kosmo 的研究总览各 1、架构页 `cas-system-codesign` 1、维护记录 1）；不带提交的 `路径:行` 引文 88 处，86 处在 5 份 kosmo 研究中，按 kosmo 研究的约定以引文所在的提交核对。检查脚本与抽取器都不读。
- 推荐：全部冻结归档，与已归档的目标功能全集同处；kalyx 目标全集的链接只改路径。另两种：只归档两份专题研究、20 份目标研究保留为 `reference`；或全部保留。

### 另有 9 个文件（DD-05）

System 的 7 份提案（`activation-admission`、`low-level-proof-pilot`、`object-authority-lifecycle`、`object-wait`、`shared-group-stop`、`shared-thread-cancellation`、`shared-thread-fault`，都是 `status: superseded`、由 ADR-0017 决定）、`archive/templates/cas-proposal-record.md` 与 `archive/docs/research/low-level-proof-feasibility.md` 只适用于冻结项目，但不在 6 组与候选组中。冻结清单不能由本任务扩大（TS-06）；纳入须随 ADR 做计划变更，由负责人定（OD-D04）。

- 与阶段门的关系：[0.1 阶段计划](../../plans/koine-0.1.md) 的用语把“冻结材料”写作只适用于冻结项目的计划归档、状态归档、历史记录与提案，阶段门第 5 项要求冻结材料都在归档目录中。7 份 System 提案属于这一写法；不纳入时，ADR 要写明它们不算第 5 项的冻结材料（按提案的规则为 `reference`，`status: superseded`），否则第 5 项要另有任务迁移它们。模板与研究不在这四种之内，不纳入时按类别默认留在原处，第 5 项不受影响。
- 纳入时：D3 的分母由 397 增为 406，`koine/0.1/C00/T00` D1 的清单随之增加；批 2 随 ADR 写一份计划变更记录（TS-06 的迁移对照，koine 读作计划变更的历史记录）。

## 归档布局与例外（D4）

**布局**：仓库根下一个归档目录 `archive/`，冻结材料按原路径放在它下面（`progress/history/system/x.md` 移到 `archive/progress/history/system/x.md`，`plans/archive/system.md` 移到 `archive/plans/archive/system.md`）。冻结材料之间的相对位置因此不变，它们之间的链接不改：只移 6 组时为 6 组之间的 2,370 处，三个候选组也移时为 9 组之间的 2,969 处（盘点的约 2,450 处即 6 组之间加候选组指向 6 组的 80 处）；类别表去掉 `archive/` 前缀匹配，类别不变。按项目分目录（`archive/system/` 一类）读起来更集中，但这些链接大多要改，不满足任务行的“相对层级不变”，不取。

改动面（开工提交上；“加候选组”指三个候选组都冻结归档）：

| 项 | 只移 6 组 | 6 组加候选组 |
| --- | --- | --- |
| 现行文档指向被移动文件的链接 | 340 处在 104 个文件 | 320 处在 89 个文件 |
| 其中在历史记录与 ADR 中 | 78 处在 26 个文件 | 99 处在 30 个文件 |
| 被移动文件指向不移动文件的链接（多一级 `../`） | 606 | 506 |
| 不带提交、指向被移动文件的 `路径:行` 引文 | 41 | 129 |
| 钉住提交的引用 | 不改 | 不改 |

**例外的写法**（写进 [跟踪约定](../governance/tracking.md#一次工作的记录流程) 与 CONTRIBUTING，与“历史记录不改写”并列）：迁移冻结材料时，指向被移动文件的链接与 `路径:行` 引文、以及被移动文件中指向其他文件的链接，只改路径部分，其余文字不动；适用于历史记录、ADR 与冻结材料本身；钉住提交的引用不改。

**不带提交的 `路径:行` 引文**：两种处理。推荐与链接一样只改路径：迁移只加前缀、不改文件内容，行号仍然有效。另一种是不改，按引文所在的提交读，归档目录的 README 写明“原路径加 `archive/` 前缀”的对应；它不动任何记录，但在 HEAD 上这些路径找不到文件。

## 入口可达（D5）

**规则**：每个被跟踪文件都要从根 `README.md` 经链接可达；链接包括 Markdown 链接、引用式链接定义，以及 HTML 的 `src`、`srcset` 与 `href`（根 README 的标志图）；链接指向目录时，目录下的文件都算可达。check-docs 现有的检查只认 Markdown 之间逐文件的链接，已对 Markdown 报错，开工提交上不可达的 Markdown 为 0；批 2 把检查扩到全部被跟踪文件，新增的部分在 `koine/0.1/C00/T03` 关闭之前只给警告。目录链接与 HTML 属性只用于判定非 Markdown 文件，Markdown 文件仍按现有检查逐文件判定、报错，不因目录链接放宽；开工提交上的 36 项与此一致。

**开工提交上的结果**：不可达 36 个，都不是 Markdown：检查脚本与测试 14、本机工具 12、仓库配置 4、图像资源 1、krepi 0.1 的数据表 5。清单与每项的处置在 [开工记录](../../progress/history/koine/2026-11-18-g00-t00-start.md#分母清单)，由 `koine/0.1/C00/T03` 执行；其中 28 项用根 README 目录表中的四条目录链接即可处置。另有 6 个现行文件只经冻结材料可达，迁移之后仍经归档可达，不计入。

## 规则的落点

两处候选（任务行：写进文档元数据或其旁的一页，不另建第三处）：

- **推荐：新建 `docs/governance/documents.md`（文档类别与生命周期）**，写类别表、生命周期词表与规则、归档布局、迁移的例外与入口可达；[文档元数据](../governance/metadata.md) 只管 YAML 头与表，在“哪里必需”中按类别键引用这一页。两页各管一件事，文档元数据不再变长（今天 221 行）。
- **另一种：写进文档元数据**，加“类别”“生命周期”两节。只有一页，但文档元数据的首段写明它只管结构化元数据。

CONTRIBUTING 的信息归属表随之加两行：文档的类别、生命周期与归档规则（规则页）；冻结材料（归档目录）。

## 待负责人决定

登记在 [0.1 阶段状态](../../progress/projects/koine-0.1.md#待负责人决定)，以选择题问，推荐在前：

1. **OD-D02（D2）生命周期词表**：A 五态（推荐）；B 三态；C 沿用 ADR 的状态枚举。
2. **OD-D03（D3）三个候选组**，每组二选一（冻结归档，推荐；保留）；CAS 研究另有“只归档两份专题研究”一项。
3. **OD-D04（DD-05）另外 9 个文件**：随 ADR 以计划变更纳入冻结清单（推荐；D3 的分母增为 406）；不纳入，留在原处，7 份 System 提案由 ADR 写明不算阶段门第 5 项的冻结材料（见 [另有 9 个文件](#另有-9-个文件dd-05)）。

其余取舍（类别表、归档布局、例外的写法、引文的处理、规则的落点）是起草时定的设计，随 ADR 审阅，负责人可以逐条否决。
