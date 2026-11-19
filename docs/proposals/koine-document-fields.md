---
kind: proposal
status: decided
task: koine/0.1/G00/T01
batch: 1
criteria: [D1, D2, D3, D4, D5]
decided_by: [ADR-0057]
---

# koine 四类文档的 YAML 字段：比较提案

- **性质**：`koine/0.1/G00/T01` 批 1 的比较提案（[koine 交付计划](../../plans/koine.md#任务行与执行) 的“决策任务”一条），覆盖判据 D1–D5 的候选、证据与批 2 的检查清单。D2 中研究与目标全集代码的关系交负责人选择（OD-D06，见 [待负责人决定](#待负责人决定)），回答写进批 2 的 ADR；其余取舍是起草时定的设计，随 ADR 审阅，负责人可以逐条否决。本提案不是决定，推荐项是起草建议；它不改语料，不增加任何任务的交付物或判据（TS-01）。
- **决定**：负责人 2026-11-18 的回答与采纳见 [ADR-0057](../decisions/0057-koine-document-fields.md)，规则在 [文档元数据](../governance/metadata.md#研究架构治理与产品)；OD-D06 取第 2 项“进 YAML，与代码表并存”，不是推荐项：目标研究的域文档写 `codes`，检查核对它与正文的代码小节、krepi、kosmo 与 kyto 的代码表，CAS 的 19 份只与正文核对（设计定）。与下文不同的是：`baseline` 只收页首的快照提交，引文的提交留在正文（F6 随之改）；加入日期也读只由合并提交新建的文件（`git log -c`），浅克隆不要求；F3 的反例不再用 `codes`；fixture 选定下文的三份候选，放在 `scripts/fixtures/four-kinds/`。下文照批 1 原样保留。
- **判据与分母**：任务行见 [0.1 阶段计划](../../plans/koine-0.1.md#koine01g00-文档模型决策)；细化与分母见 [开工记录](../../progress/history/koine/2026-11-18-g00-t01-start.md)：D1 为四类目录下的 95 个文件，D3 为研究页首的 189 行，D5 为 3 份 fixture。
- **基线**：koine main@`8ffe3b73`。下文的计数都由项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-01/g00-t01/draft/fields_draft.py` 在这一提交上算出（只用标准库，从 git 读，不读工作区），输出在 `koine-01/g00-t01/out/`；逐文件的项目归属与生命周期的推断取自阶段 0 盘点的 `survey-research-architecture.md` 与其逐文件表（casxi-build `a569d1b`）。
- **用语**：“页首”指 H1 与第一个二级标题之间的文字；“四类文档”照 [0.1 阶段计划](../../plans/koine-0.1.md) 的用语；“回填”指 `koine/0.1/C00/T01`。

## 现状

| 类 | 文件 | 其中冻结 | 页首已有的元数据 |
| --- | --- | --- | --- |
| 研究 | 69 | 3 | 日期行 67、提交 60、“候选研究”声明 62、“状态：”句 2 |
| 架构 | 15 | 0 | 提交 1（`formula-conversion`）、冻结横幅 1（`cas-formal-verification`）、ADR 依据句 7、适用范围句 1 |
| 治理 | 10 | 2 | 冻结横幅 2（两份冻结的 CAS 治理页）、ADR 依据句 7、适用范围句 4 |
| 产品 | 1 | 0 | ADR 式的页首条目：确认日期、依据、参考对象 |

- **没有 YAML 头**：95 个文件都没有。[文档元数据](../governance/metadata.md#哪里必需) 把这四类列为“不用”，`scripts/check_metadata.py` 的 `location()` 把它们归为 `other`，出现 YAML 头即报错。
- **抽取器已经读**：`atlas/extractor/sources/docs.ts` 的 `parseDoc` 对每个 Markdown 文件读 YAML 头、存进文档实体的 `frontMatter`，只对锚点、别名一类被禁的写法给 warning，不按键检查；四类文档加 YAML 头不会让推送程序失败，按字段读取是 `koine/0.1/A02/T00` D2 的事。
- **代码与研究的关系已在计划页**：抽取器的 `plans-scope.ts` 从 krepi 代码目录页的代码格读出它所链接的研究小节（`researchRef`）。

## 种类与位置（D1）

每类一个 `kind`，值与 [文档类别](../governance/documents.md#类别表) 的类别键、抽取器的 `DocKind` 相同；适用的目录就是类别表中这四类的路径规则。冻结清单中的文件不加 YAML 头（[ADR-0055](../decisions/0055-koine-document-categories-lifecycle.md) 决策 5），迁入归档目录之后按原路径判定，仍不加。

| `kind` | 目录 | 文件 | 加 YAML 头 | 本类特有的键 |
| --- | --- | --- | --- | --- |
| `research` | `docs/research/cas-target/` | 19 | 19 | `date`、`baseline` |
| `research` | `docs/research/krepi-target/` | 18 | 18 | 同上 |
| `research` | `docs/research/kosmo-target/` | 13 | 13 | 同上 |
| `research` | `docs/research/kyto-target/` | 8 | 8 | 同上 |
| `research` | `docs/research/` 顶层的 `cas-target-foundations.md`、`krepi-target-foundations.md`、`kosmo-target-foundations.md`、`kyto-target-foundations.md` | 4 | 4 | 同上 |
| `research` | `docs/research/` 顶层的其他文件（专题研究） | 7 | 4（`cas-advanced-functions`、`cas-optimization`、`low-level-proof-feasibility` 冻结） | 同上，加 `projects` |
| `architecture` | `docs/architecture/` | 15 | 15 | `projects` |
| `governance` | `docs/governance/` | 10 | 8（两份 `cas-*.md` 冻结） | `projects` |
| `product` | `docs/product/` | 1 | 1 | `projects` |

- **研究分四个子目录与顶层写**：四个子目录与四份 `*-target-foundations.md` 各属一组目标研究，项目、所展开的计划页与域键都能从目录或文件名得到，不写；顶层的专题研究不属于任何一组，项目要写（`projects`）。
- **不取的做法**：给目标研究与专题研究各设一种 `kind`（如 `target-research`），或设一种 `doc` 再以字段区分类，两者都只是把路径能得到的事实再写一遍（[ADR-0042](../decisions/0042-document-metadata.md) 决策 3）。`kind` 本身也能从路径得到，但块的写法要求它选出字段表（ADR-0042 决策 1），与 ADR 的 `adr`、提案的 `proposal` 同理，检查核对它与目录一致。

## 字段表（D2）

### 能机械填写的字段

| 键 | 适用 | 必填 | 值 | 写法 | 来源与回填 |
| --- | --- | --- | --- | --- | --- |
| `kind` | 四类 | 是 | `research`、`architecture`、`governance` 或 `product`，等于所在目录 | 枚举，不加引号 | 路径；90 份 |
| `date` | 研究 | 是 | 成文日期：页首日期行的日期 | 日期 `YYYY-MM-DD` | 日期行，65 份机械取得（时区写 America/Los_Angeles 62 份，UTC 2 份与未写 1 份照写出的日期）；`cas-target/a-special-functions.md` 没有日期行，写明“整理日期…同第一部分”，按 `a-functions.md` 的日期，由回填按 ADR-0042 决策 14 的做法问负责人确认。写 UTC 的 2 份照写出的日期，与 [引用的写法](../governance/metadata.md#引用的写法) 中日期按 America/Los_Angeles 不同，ADR 写明这一例外 |
| `baseline` | 研究 | 页首写了提交时必填，否则不写 | 页首写到的每个提交 | 提交引用 `仓库@提交`，列表 | 页首；60 份。草稿按同句中最近的仓库名解析 `main@`，245 处全部解析 |

### 要人填写的字段

| 键 | 适用 | 必填 | 值 | 写法 | 来源与回填 |
| --- | --- | --- | --- | --- | --- |
| `lifecycle` | 四类 | 否：只在与类别表的默认生命周期不同时写 | `active`、`reference` 或 `legacy`，不等于默认（研究为 `reference`，其余三类为 `active`） | 枚举 | 架构页与 legacy 文档由 `koine/0.1/G00/T03` 的处置表定（其 D1、D3）；盘点推断 9 份为 `legacy`（[文档模型提案](koine-document-model.md#a五态推荐) 的 A 案），其余 81 份不写 |
| `successor` | 四类 | `lifecycle` 为 `legacy` 时必填，否则不写 | 承接者，一个以上 | 列表，每项是文档（本仓库路径，须存在）、制品（`仓库:路径`，可带 `@` 提交）、任务（完整编号，须有定义）或发现编号 | `koine/0.1/G00/T03` D3 的承接者；承接方在实现仓库、还没有文件时先写对方发现登记中的编号 |
| `projects` | 架构、治理、产品与顶层的专题研究 | 是 | 这一页约束或服务的项目 | 项目键列表，同 ADR 的 `projects` | 盘点 2.3 节的推断，回填时问负责人确认；28 份 |

### 生命周期字段

照 ADR-0055 决策 5、6：四类文档逐文件不同于默认的生命周期由 YAML 字段写出，键名、写法与检查归本任务。

| 候选 | 内容 | 取舍 |
| --- | --- | --- |
| A `lifecycle`，只写与默认不同的（推荐） | 值取 `active`、`reference`、`legacy`；等于类别表默认值的写了是错误；`frozen`、`archived` 不写 | 默认值已由类别表从路径给出，再写是重复（ADR-0042 决策 3）；90 份中只有盘点推断的 9 份要写。键名与 [文档类别与生命周期](../governance/documents.md#生命周期) 的用语相同 |
| B `lifecycle`，四类都写 | 90 份都写，值可以等于默认 | 读者不必查类别表；但 81 份重复类别表，类别默认一改就要改几十份 |
| C 沿用 `status` | 与 ADR、提案共用键名 | 同一个键在 ADR 中是采纳状态、在这里是生命周期，枚举不同；ADR-0055 决策 5 写明 ADR 与提案沿用 `status`、四类文档另设字段。不取 |

`legacy` 一定带 `successor`：[生命周期](../governance/documents.md#生命周期) 一表要求切片与搜索给 `legacy` 的页注明承接者。冻结由冻结清单表达、归档由目录表达，承接方合并之后由 `koine/0.1/C00/T03` 把页写进冻结清单并删去这两个键。

### 不写的事实

| 事实 | 已有的家 |
| --- | --- |
| 标题 | H1 |
| 目标研究所属的项目、域键与所展开的计划页 | 子目录与文件名；四组到计划页的对应（`krepi-target` 到 `plans/krepi-target-codes.md` 一类，共 4 行）写在规则页一次 |
| 代码与版本落点 | 计划页的代码表（OD-D06） |
| 首次加入、最后修改、提交数与字节数 | git |
| 引用的 ADR、IF 编号与页首的“依据”句 | 正文与链接；抽取器建反向链接 |
| 冻结与归档 | 冻结清单与归档目录（ADR-0055 决策 5） |
| 架构页与实现仓库文档以哪处为准 | `koine/0.1/G00/T03` D2，写进 CONTRIBUTING 的信息归属表 |
| kosmo、kyto 研究中 krepi 阶段号的改读 | [ADR-0052](../decisions/0052-krepi-long-term-plan.md) 决策 25、41 |

### 研究与目标全集代码的关系

| 组 | 研究中的代码小节 | 计划页的链接 |
| --- | --- | --- |
| krepi | 412 个（18 份域文档的三级标题） | `plans/krepi-target-codes.md` 431 个链接指向 19 份，其中 412 个落在代码小节的锚点上，与小节一一对应 |
| kosmo | 197 个 | `plans/kosmo-target-scope.md` 212 个链接指向 14 份，其中 197 个落在代码小节上 |
| kyto | 133 个 | `plans/kyto-target-scope.md` 144 个链接指向 9 份，其中 133 个落在代码小节上 |
| CAS | 143 个（子功能 135 个与 X1–X8） | 归档的 `archive/plans/archive/cas-target-scope.md` 只链接文件（20 个）；`plans/kalyx-target-scope.md` 第 3 行以它们为域 A–Q、子功能与 X1–X8 的定义，链接 3 份 |

代码已经在两处：研究正文每个代码一节（标题即代码，[krepi 研究的读法](../research/krepi-target-foundations.md#研究层的读法) 一类的约定），代码表逐个链接这一节、并写名称与落点。三种做法见 [待负责人决定](#待负责人决定)。

### 例子

`docs/research/krepi-target/ap-application-platform-services.md`（目标研究；项目与所展开的计划页由目录给出，生命周期是默认的 `reference`，都不写）：

```yaml
---
kind: research
date: 2026-11-16
baseline: [casxi-build@3b869cb, casxi-build@d09ad4e, casxi-system@ec8305c, krepi@ab35317]
---
```

一个架构页（示意：`legacy` 与承接者的值由 `koine/0.1/G00/T03` 定，本提案不定）：

```yaml
---
kind: architecture
projects: [krepi]
lifecycle: legacy
successor: [krepi:docs/conventions/smp.md]
---
```

## 页首的元数据行（D3）

### 研究

| 行 | 份数（冻结的） | 回填时 | 理由 |
| --- | --- | --- | --- |
| 日期行 | 67（2） | 保留；YAML 的 `date` 照写一份，检查两者相同 | 与 ADR 的 `date` 与“日期”一条同一做法（ADR-0042 决策 3 列出的少数重复）；回填不改正文，ADR-0042 决策 14 的“正文不改”不必另开例外；标签的 5 种写法（整理日期 61、研究日期 3、核对日期 1、调研日期 1、日期 1）与 UTC 的注明都留在正文 |
| 提交 | 60（0） | 保留；YAML 的 `baseline` 列出页首写到的提交，检查两边的提交号集合相同 | 245 处中 129 处是引文的写法（`仓库@提交:路径`），其余写在“实现现状依据…”“行号按…核对”一类句子里，句子说明提交的用途，不能只删提交 |
| “候选研究”声明 | 62（0） | 保留，不设字段 | 它是写给读者的读法，各组措辞不同（kyto 另写“不授权采购、制板”）；机器可读的部分是生命周期 `reference`，研究的默认值，不写 |

冻结的 3 份研究不加 YAML 头，页首照原样（ADR-0055 决策 5）。以后新写的研究：`date` 必填，日期行可以不写，写了就与 `date` 相同；页首写提交就列进 `baseline`。

另两种做法，都不推荐：

- **由 YAML 取代日期行**：回填机械删去页首第一句“整理日期：…（America/Los_Angeles）。”，日期只写一处。代价是 65 份研究的正文要改，要给 ADR-0042 决策 14 开第三个例外，标签与 UTC 的注明丢失；GitHub 把 YAML 头显示在页首，日期仍在原处看得到。
- **不设 `date` 与 `baseline`**：页首照旧，抽取器从正文解析。正文的写法已有 5 种标签与 `main@` 的省略，解析要跟着各组的写法改，这正是 YAML 头要免掉的（ADR-0042 背景 1）。

`date` 与 `baseline` 加进 [文档元数据](../governance/metadata.md#块的写法)“不重复的事实”一条所列、由检查核对的重复中。

### 架构、治理与产品

| 行 | 类与份数 | 回填时 |
| --- | --- | --- |
| 页首的提交 | 架构 1（`formula-conversion` 的 `kalyx@f9ca441`） | 保留；架构页是一处之家、随事实改，不设 `baseline` |
| 冻结横幅 | 架构 1，治理 2 | 治理的两份冻结，不加 YAML 头；`cas-formal-verification` 的去向由 `koine/0.1/G00/T03` 定，横幅保留 |
| ADR 依据句、适用范围句 | 架构 7 与 1，治理 7 与 4 | 保留，链接本身可读 |
| 把当前状态或负责者指向冻结项目的句子 | 架构 10（`koine/0.1/G00/T03` D1 所说的 10 页），治理 1（冻结的 `cas-proof-development`），研究 5（其中 3 份冻结）；产品页的一句指向现行的进度总览，不在此列 | 保留；架构页的改法属 `koine/0.1/G00/T03` D1 与 `koine/0.1/C00/T03` D2，研究不改 |
| 产品的页首条目（确认日期、依据、参考对象） | 产品 1 | 保留；产品页是一处之家，不设 `date` |

### 插入 YAML 头与行号引文

YAML 头插在第 1 行，正文的行号整体后移（连同其后的空行，研究 5–8 行，架构、治理与产品 5–7 行）。开工提交上不带提交、指向四类文档的 `路径:行` 引文 999 处，指向 45 个文件：ADR 380 处、研究 511 处、提案 64 处、历史记录 16 处、状态页与计划 27 处、架构页 1 处。ADR、研究与记录有日期，kosmo 与 kyto 的研究写明“行号按本文所在的提交核对”，ADR-0042 的回填有同样的先例（[ADR-0043](../decisions/0043-kosmo-edit-structure-versions-jobs-events.md) 写明按插入的 19 行平移）；现行页中的 28 处在 HEAD 上会错位。这是回填的后果，不在本任务与回填的判据中，登记为 DD-11；钉住提交的 822 处不受影响。

## 哪里必需与检查（D4）

### ADR-0042 三条决策的改写

批 2 的 ADR 修订下列三条，[文档元数据](../governance/metadata.md) 的对应条文随之改；ADR-0042 的正文不改，“后续变更”一条加注记：

- **决策 6（种类与位置）**：YAML 头可以出现的位置加四类文档（类别表中这四类的路径，冻结清单中的除外），种类加 `research`、`architecture`、`governance`、`product`。“不采纳的方案”中“同时回填 `docs/research/`……研究文档不加 YAML 头”一条由负责人在 ADR-0054 的第 1 批第 3 题推翻，注记写明。
- **决策 11（哪里必需）**：“必须有”一列加“四类文档中加入日期不早于常量的文件”；其余四类文档有就检查，没有不报错，直到回填把要求扩到全部（`koine/0.1/C00/T01` D4）。
- **决策 13（回填的清单与上限）**：加第五项“四类文档”：清单与上限是 `koine/0.1/C00/T01` 的 D1 与预算（≤3 批），做法照它的 D2、D3；本 ADR 不定取代的行，所以回填只插入 YAML 头，决策 14 的“正文不改”照旧。

### 过渡：日期常量

四类文档的文件名没有日期，要另找“新增”的判据：

| 候选 | 内容 | 取舍 |
| --- | --- | --- |
| A 日期常量与 git 的加入日期（推荐） | 常量是 ADR 合并日的次日；一个四类文件没有 YAML 头而“加入日期”不早于常量，或还没有跟踪，即是错误。加入日期是该路径最近一次被加入的提交的作者日期（America/Los_Angeles），检查对四个目录跑一次 `git log --no-renames --diff-filter=A`；测试注入日期，不读 git | 照任务行的“日期常量，同 `REQUIRED_FROM` 的做法”；用作者日期，在途的分支变基之后不变；开工提交上一次运行读出全部 95 项，用时 0.07 秒；CI 的检出带完整历史（`fetch-depth: 0`）。浅克隆中找不到加入的提交时不要求，给 warning |
| B 清单常量 | 同 `PROPOSALS_WITHOUT_METADATA`：常量列出合并时已有的四类文件，不在其中的要求 YAML 头 | 不读 git；但任务行写的是日期常量，改用清单要经计划变更。不取 |
| C 立即全部要求 | 不设过渡 | 回填之前 main 就失败，违反任务行。不取 |

改名移动的文件按新路径算加入：移动一份旧研究之后它要带 YAML 头，与新文件相同。

### `scripts/check_metadata.py` 的规则

1. **位置**：`location()` 加四类：路径命中类别表中这四类的规则、不在冻结清单中；冻结清单中的四类文件出现 YAML 头，报错并指明冻结清单。归档目录中的文件按原路径判定（ADR-0055 决策 16）。类别表与冻结清单用 `scripts/check_documents.py` 的 `load_rules` 读，不另写路径。
2. **种类与键**：`kind` 等于位置；键只能是该种类字段表中的键。
3. **`date`**：研究必填，日期；页首第一个非空行是日期行时两者相同。
4. **`baseline`**：每项是提交引用、不重复；与页首写到的提交号集合相同（页首中 `@` 之后、可带反引号的 7–40 位十六进制）。页首没有提交时不写。
5. **`lifecycle`**：取 `active`、`reference`、`legacy`，不等于该文件类别的默认生命周期。
6. **`successor`**：有且只有 `lifecycle: legacy` 时写；每项是文档、制品、任务或发现的引用，文档须存在（迁入归档目录的按原路径认），任务须有定义。
7. **`projects`**：架构、治理、产品与顶层专题研究必填，目标研究（四个子目录与四份 `*-target-foundations.md`）不写；值是项目键。
8. **哪里必需**：见上节 A。
9. **模板**：批 2 加一份四类文档的模板（`kind: research`，表中列出另三类的键，同批次记录模板的做法），只核对键与版式（现有规则）。

### 测试（`scripts/test_check_metadata.py`）

| 编号 | 用例 | 期望 |
| --- | --- | --- |
| F1 | 四类各一份合法的 YAML 头：目标研究只有 `kind`、`date`、`baseline`；架构带 `projects`、`lifecycle: legacy` 与 `successor`；治理与产品只有 `kind`、`projects` | 通过 |
| F2 | `docs/research/x.md` 写 `kind: architecture`；`docs/notes/x.md` 写 `kind: research` | 错误 |
| F3 | 字段表之外的键（如 `title`、`codes`、`status`） | 错误 |
| F4 | 研究没有 `date`；`date` 不是日期；页首日期行与 `date` 不同 | 错误 |
| F5 | 页首日期行写 UTC，`date` 照写出的日期；没有日期行而有 `date` | 通过 |
| F6 | `baseline` 少一个页首的提交；多一个页首没有的提交；写成 `krepi:ab35317` | 错误 |
| F7 | `lifecycle` 等于默认（研究 `reference`、架构 `active`）；取 `frozen`、`archived` 或未知值 | 错误 |
| F8 | `legacy` 没有 `successor`；有 `successor` 而不是 `legacy`；`successor` 的文档不存在、任务未定义 | 错误 |
| F9 | `successor` 为 `krepi:docs/conventions/smp.md`、`KD-12` 或只在 `archive/` 下以原路径存在的文档 | 通过 |
| F10 | 架构页没有 `projects`；目标研究写 `projects`；项目键未知 | 错误 |
| F11 | 冻结清单中的 `docs/governance/cas-x.md`、`archive/docs/research/cas-optimization.md` 带 YAML 头 | 错误 |
| F12 | 没有 YAML 头的四类文件：加入日期为常量前一天；恰为常量；未跟踪 | 通过；错误；错误 |
| F13 | 加入日期早于常量、带 YAML 头而有错 | 照常报错 |
| F14 | 加入日期读不到（浅克隆） | warning，不报错 |
| F15 | 四类模板的值为占位；为具体日期或提交 | 通过；错误 |

`scripts/test_check_documents.py` 不受影响：类别表与冻结清单不改。

## 显示与正文检查（D5）

- **fixture**：研究、架构、治理各 1 份的副本，加 YAML 头，放在 `scripts/` 下的 fixture 目录，以 `.md` 以外的后缀存放（例如 `.md.txt`），使 check-docs 不把它们当作仓库的文档（否则入口可达、YAML 头的位置与链接都会报错）；类别表给这个目录加路径规则（ADR-0055 允许在加文件的 PR 中加），并由一个入口可达的 Markdown 页（如 [文档元数据](../governance/metadata.md) 的“模板与检查”一节）链接这个目录：非 Markdown 文件不可达，在 `koine/0.1/C00/T03` 关闭之前是警告、之后是错误（ADR-0055 决策 13），check-docs 的 `document_unreachable` 不应因 fixture 增加。候选：研究 `docs/research/cas-target/j-optimization.md`（70,748 字节，页首三种行都有，带数学式），架构 `docs/architecture/formula-conversion.md`（11,124 字节，页首有提交），治理 `docs/governance/submodules.md`（5,918 字节）；批 2 选定后写入批次记录。
- **测试**：把 fixture 复制进临时仓库，补上它所链接的文件与锚点，运行 check-docs：加了 YAML 头仍通过；在正文某行放一处已知错误，报告的行号等于它在文件中的行号（YAML 头被换成空行，行号不变）。
- **GitHub 的显示**：批 2 开一个不合并的预览 PR，只含这 3 份加了 YAML 头的副本，放在仓库中的原位置；由负责人或本机预览核对表格的显示、日期与列表的写法，结果写入批次记录后关闭 PR。语料本身不改。

## ADR 的落点与关系

- **规则的落点**：字段表与“哪里必需”写进 [文档元数据](../governance/metadata.md)，加“研究、架构、治理与产品”一节；[文档类别与生命周期](../governance/documents.md#生命周期) 的取值次序第 3 项写出键名 `lifecycle` 并链接该节；不另建页。
- **关系**：修订 [ADR-0042](../decisions/0042-document-metadata.md) 决策 6、11、13（加注记）；落实 [ADR-0055](../decisions/0055-koine-document-categories-lifecycle.md) 决策 5、6 中生命周期字段的键名与检查；落实 [ADR-0054](../decisions/0054-koine-project.md) 决策 4 中“YAML 头扩到研究、架构、治理与产品文档”的方向。
- **维护记录**：元数据规则要求的维护记录由批 2 的批次记录承担（共用判据 DA）。

## 征询（DA）

送审前把下列写法发给 krepi、kalyx、kosmo、kyto 四线会话：

- 字段表与例子：各线以后新写的研究、架构、治理与产品文档，在常量之后都要带 YAML 头（研究写 `date` 与 `baseline`，其余写 `projects`）；
- 研究的日期行与页首的提交保留，YAML 照写一份并由检查核对；
- OD-D06 的回答：krepi、kosmo、kyto 的代码表与研究小节，kalyx 所依的 CAS 目标研究。

答复写入批 2 的记录。

## 待负责人决定

登记在 [0.1 阶段状态](../../progress/projects/koine-0.1.md#待负责人决定)，以选择题问，推荐在前：

**OD-D06（D2）研究与目标全集代码的关系写在哪里**

1. **只在计划页的代码表（推荐）**：YAML 头不写代码与落点。代码表已逐个链接研究小节（krepi 412、kosmo 197、kyto 133，锚点都对得上），研究正文每个代码一节，抽取器已从 krepi 的代码目录页读这一关系（`plans-scope.ts`；kosmo 与 kyto 的代码表链接现在只读成文件级的一般链接，要按代码读出小节须改抽取器，不在 0.1 的任务行中）；CAS 目标研究的子功能是研究正文的标题，由 `plans/kalyx-target-scope.md` 第 3 行整体引用。不改任何项目的页面。
2. **进 YAML，与代码表并存**：每份目标研究加 `codes`（共 885 个代码，最多一份 26 个），检查核对它与正文的代码小节、代码表的链接一致。研究一侧也能直接查到代码，代价是同一关系写三处、改名或拆分时三处同改；回填多一个机械字段，不改其他页面。
3. **进 YAML，作唯一处**：研究的 `codes` 是关系的唯一写处，代码表去掉指向研究的链接、只写名称与落点。要改 krepi、kosmo、kyto 的代码表并扩大 `koine/0.1/C00/T01` 的范围，须经计划变更；GitHub 上从代码表点不到研究小节。

受影响、合并（批 2）前要告知的线：krepi 0.1（`plans/krepi-target-codes.md` 与 krepi 目标研究）、kosmo 0.1 与 kyto 0.1（各自的目标全集与目标研究）、kalyx 0.2（CAS 目标研究是其目标全集 A–Q 的定义）；koine 的 A 线（`koine/0.1/A02/T00` 读取字段，D6 的候选值命令要不要输出代码）。选第 1 项时各线的页面都不改，经 DA 的征询知道写法即可。
