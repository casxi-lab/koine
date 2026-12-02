---
kind: adr
date: 2026-11-18
status: accepted
projects: [koine, build]
relations:
  - {type: refines, adr: ADR-0054, part: "决策 5"}
  - {type: applies, adr: ADR-0017, part: "决策 1"}
  - {type: applies, adr: ADR-0024, part: "决策 1"}
  - {type: applies, adr: ADR-0036, part: "决策 2"}
  - {type: consistent-with, adr: ADR-0012, part: "决策 4"}
  - {type: refines, adr: ADR-0042, part: "决策 6、7"}
delivers: [koine/0.1/G00/T00#D1, koine/0.1/G00/T00#D2, koine/0.1/G00/T00#D3, koine/0.1/G00/T00#D4, koine/0.1/G00/T00#D5, koine/0.1/G00/T00#D6]
concludes: [OD-D02, OD-D03, OD-D04]
basis: [progress/history/koine/2026-11-18-g00-t00-start.md, progress/history/koine/2026-11-18-g00-t00-batch1.md, docs/proposals/koine-document-model.md]
---

# ADR-0055：koine 仓库文档的类别、生命周期与归档

- 日期：2026-11-18（America/Los_Angeles）；负责人的决定作于 2026-11-18。
- 编号：0055。写作时 main（`c3c7c028`，koine#481 的合并提交）上最大的编号是 0054（[ADR-0054](0054-koine-project.md)）；本机各 worktree、本地分支与 origin 的分支中没有占用 0055 的草稿，origin 没有开着的 PR（`gh pr list -R casxi-lab/koine --search 0055` 为空）；krepi 0.1 线的本机状态文件把 0055 记为它的下一个空号（以 main 为准）。检查脚本要求编号连续；开 PR 与合并前再查一次，先合并者取号：被占时本 ADR 顺延，同一 PR 替换全部引用（规则页、记录、状态页与本页的文件名）。
- 状态：已采纳（经负责人批准后合并）。标“负责人已定”的各条直接来自下列依据中的回答，写明题号与所选选项；标“规则推出”的各条由回答、任务行或现行规则推出；标“设计定，随本 ADR 审阅”的是起草时自定、没有单独提问的取舍，负责人批准本 ADR 即接受，也可以逐条否决。规则的正文只在 [文档类别与生命周期](../governance/documents.md)；执行状态、发现与待负责人决定以 [koine 0.1 阶段状态](../../progress/projects/koine-0.1.md) 为准。
- 后续变更：2026-11-30 [ADR-0071](0071-koine-krepi-ledger-retirement.md)（krepi 旧编号对照的退役）修订决策 8 中 `plans/krepi-id-migration.md` 一句：该页退役、停止追加，留在原处为 `reference`（不冻结、不迁入归档），规则页类别表 `ledger` 一行的默认生命周期随之改为 `reference`，退役之后的改动由 `scripts/check_krepi_stages.py` 核对（ADR-0071 决策 1–3）；三个候选组、冻结清单与 `frozen` 的定义不变。原文保留决策历史，正文不改。
- 依据：负责人 2026-11-18 在协调会话中以结构化问题作答（标签照提问工具中所选选项的原文录，“(Recommended)”是工具中推荐项的标记，照原样保留）。题面用的是本任务分支上的编号（OD-D01、OD-D02a–c、OD-D03），koine#481 合并时顺延为 main 上的 OD-D02、OD-D03、OD-D04，下文照 main 写：
  1. OD-D02（D2，生命周期词表；约 10:58 UTC）：“五态 (Recommended)”：active、reference、legacy、frozen、archived，archived 由归档目录表达。
  2. OD-D03 第 1 组（D3，CAS 治理页 2 份；约 11:02 UTC）：“冻结归档 (Recommended)”。
  3. OD-D03 第 2 组（D3，System 与 CAS 的旧编号对照 2 份；约 11:02 UTC）：“冻结归档 (Recommended)”。更正（11:15 UTC）：题面把文件名误写成 `archive/plans/id-migration.md` 与 `plans/krepi-id-migration.md`；开工记录冻结的候选组是 `archive/plans/id-migration.md`（System）与 `archive/plans/cas-id-migration.md`（CAS），题面的描述（System 与 CAS、`check_cas_tracks.py` 读它）指的也是这两份，决定按这两份执行；`plans/krepi-id-migration.md` 是现行的登记处，不冻结（kalyx 线约 11:1x UTC 指出）。
  4. OD-D03 第 3 组（D3，CAS 研究 22 份；约 11:02 UTC）：“只归档 2 份专题研究”（**不是推荐项**；推荐“全部冻结归档”）：20 份目标研究按盘点保留为 reference，kalyx 与 kosmo 的引用不动。题面注明尚未征询 kalyx 线、答后告知。
  5. OD-D04（DD-05，另 9 个文件与 `archive/progress/history/roadmap/R01-system-foundation.md`；约 11:02 UTC）：“纳入 9 个与 R01 (Recommended)”：批准计划变更，冻结清单由开工的 397 项增为 397 加 10 项，`koine/0.1/C00/T00` 的迁移范围随之增加，批 2 随本 ADR 带计划变更记录。
  6. kyma 的立项记录（D3，任务行“kyma 的记录”一组；批 2 的独立审查之后）：“保留原位，记为 reference (Recommended)”：`progress/history/kyma/2026-11-08-founding.md` 是 kyma 与 kyto 共用的立项记录，不冻结，留在原处为 reference；经计划变更从任务行的这一组移出，D3 的 407 项不变，冻结 386 项、保留 21 项（DD-07）。
  7. DD-01 与 DD-04 的建议归属：两条都写本任务批 2（[koine 0.1 阶段状态](../../progress/projects/koine-0.1.md#发现登记) 的“建议归属”，由 `koine/0.1/A00/T00` 登记、随 koine#479 合入；不是负责人的指派）。DD-04 一条，负责人 2026-11-18 对那两处链接选“改为行内路径，并登记发现”，没有就检查归哪个任务作答。
  8. 材料在项目组工件目录 `/Volumes/Repository/projects/calculator/artifacts/doc-governance-2026-11-17/koine-01/`（不入库）：回答原文 `owner-answers.md`；批 1 的草稿脚本与输出 `g00-t00/`；批 1 的独立审查 `g00-t00-review.md`；批 2 的独立审查 `g00-batch2-review.md`（第 6 项的问题出自它的未决第 1 项）；续改的独立审查 `g00-batch2-followups-review.md`（决策 16 中归档文件按原路径保持身份一条出自它的未决第 1、2 项）；本批对开工提交的复核 `g00-batch2-scratch/` 中的脚本及其输出。盘点见 `../phase0/`。
- 关系：
  - **细化 [ADR-0054](0054-koine-project.md) 决策 5。** 该决策定下冻结材料迁入归档目录，把布局、候选组与“只改链接路径”的例外留给本任务的 ADR；本 ADR 写定它们（决策 7–12）。ADR-0054 的正文不改，不加注记。
  - **按 [ADR-0017](0017-krepi-refoundation.md) 决策 1、[ADR-0024](0024-kalyx-refoundation.md) 决策 1 与 [ADR-0036](0036-kyma-into-kyto-and-hil.md) 决策 2 执行。** System、CAS 与 kyma 的冻结由这三份 ADR 决定；本 ADR 只把冻结落到文件清单与归档目录，不改冻结本身。ADR-0036 决策 2 写明两项目共用的立项记录原地保留，本 ADR 照此不冻结它（决策 7）。
  - **与 [ADR-0012](0012-cas-domain-documents.md) 决策 4 一致。** 研究文档留在本仓库作背景；20 份 CAS 目标研究保留为 reference（决策 8）。
  - **细化 [ADR-0042](0042-document-metadata.md) 决策 6、7。** 决策 16 让归档目录中的文件按原路径判定 YAML 头的位置（ADR-0042 决策 6），YAML 头中本仓库的路径值所指的文件已按原路径迁入归档目录的也算存在（ADR-0042 决策 7 的“须存在”），这两条因此在迁移前后都适用；“哪里必需”的条文与 YAML 头的种类不变，类别表只与它对照（决策 2）；四类文档的修订由 `koine/0.1/G00/T01` 的 ADR 做。ADR-0042 的正文不改，不加注记。
- 基线：koine main@`3798196a`（开工）；写作时 main@`c3c7c028`。不涉及实现仓库。
- 公开性：本 ADR 在私有的 koine 仓库中；实现仓库的扩展（决策 3）以后写进公开仓库时，照 koine 交付计划的 [公开仓库](../../plans/koine.md#跨项目关系) 一条自成一体，不提及也不链接本仓库。

## 背景

1. **任务与分母。** 任务行见 [0.1 阶段计划](../../plans/koine-0.1.md#koine01g00-文档模型决策)；[开工记录](../../progress/history/koine/2026-11-18-g00-t00-start.md) 冻结了 D1 的 1,057 个文件、D3 的 397 个文件（冻结的 6 组 371 个加三个候选组 26 个）与 D5 的 36 个不可达文件，并登记 DD-05（另 9 个只适用于冻结项目的文件）。
2. **比较提案。** 批 1 的 [比较提案](../proposals/koine-document-model.md) 给出 21 类的类别表草稿、生命周期三案、冻结材料的证据与三个候选组、归档布局与例外、入口可达的规则与结果，以及规则的两个落点；负责人对 OD-D02–OD-D04 的回答见“依据”。
3. **两张现有的表。** [文档元数据](../governance/metadata.md#哪里必需) 的“哪里必需”按位置写出 4 类要求 YAML 头的文件；抽取器 `atlas/extractor/sources/docs.ts` 的 `docKindOf` 按路径分 19 种（`atlas/shared/model.ts` 的 `DocKind`）。两者都不覆盖非 Markdown 文件，也没有生命周期。
4. **入口可达。** [CONTRIBUTING](../../CONTRIBUTING.md#文档信息归属) 写“新增文件必须从入口链可达”；check-docs 只检查 Markdown 之间逐文件的链接，开工提交上不可达的 Markdown 为 0、全部文件中不可达的为 36 个。
5. **两条发现。** DD-01：`tests/test_check_docs.py` 在 main 上 22 项失败（夹具没有随 System 计划迁入 `plans/archive/` 而改），它不在 `scripts/` 下，CI 不运行它。DD-04：check-docs 按本机文件系统解析仓库外的绝对路径链接，本机通过、CI 失败（`koine/0.1/A00/T00` 首次 CI 运行 44291442375）。

## 决策

### 类别（D1）

1. **类别表（规则推出：任务行 D1；表的形式与 21 类为设计定，随本 ADR 审阅）。** 类别是文件的角色，由路径决定。koine 仓库根（`atlas/` 之外）的每个文件恰好命中类别表的一行，表在规则页的 [类别表](../governance/documents.md#类别表)，每行写类别键、名称、路径规则（逐段匹配的 glob）、不含与默认生命周期。归档目录中的文件去掉 `archive/` 前缀再匹配，同一张表在迁移前后都成立。没有命中或命中多于一行都是错误（决策 16）；新增一种文件而表中没有命中的行时，在加文件的同一个 PR 中给表加路径规则或类别。开工提交上的 1,057 个文件（清单 SHA-256 `13b917cf…6f8377`）由本批的检查逐个求类别：未归类 0、多重命中 0，各类的数目见下表，逐文件的结果与批 1 的草稿相同。
2. **与“哪里必需”和抽取器的对照（规则推出：任务行 D1 要求附表）。** 开工提交上：

   | 类别 | 文件 | “哪里必需”的类 | 抽取器的 `docKindOf` |
   | --- | --- | --- | --- |
   | `entry` 入口页 | 3 | 不用 | `readme` 1、`governance` 2 |
   | `overview` 总览与工作区 | 4 | 不用 | `progress` 3、`archive` 1 |
   | `product` 产品 | 1 | 不用 | `product` |
   | `architecture` 架构 | 15 | 不用 | `architecture` |
   | `governance` 治理规则 | 9 | 不用 | `governance` |
   | `research` 研究 | 69 | 不用 | `research` |
   | `decision` 决策 | 55 | ADR 54；历史入口 1 不用 | `adr` |
   | `proposal` 提案 | 32 | 提案 23；`cas-*` 9 不用 | `proposal` |
   | `project-plan` 交付计划 | 8 | 不用 | `project-plan` 5、`archive` 3 |
   | `stage-plan` 阶段计划 | 11 | 不用 | `stage-plan` 6、`archive` 5 |
   | `target-scope` 目标全集 | 19 | 不用 | `target-scope` 16、`archive` 3 |
   | `roadmap` 路线图 | 1 | 不用 | `roadmap` |
   | `ledger` 编号对照 | 3 | 不用 | `migration` |
   | `status` 状态页 | 12 | 不用 | `status` 6、`archive` 6 |
   | `record` 历史记录 | 655 | 历史记录 309；System 223、CAS 120、其余 3 不用 | `record` |
   | `data` 数据表 | 116 | Markdown 3 不用；表 113 | `data` 3；其余不建索引 |
   | `template` 模板 | 9 | 模板 8；`cas-proposal-record.md` 1 不用 | `template` |
   | `check` 检查脚本与测试 | 14 | 不是 Markdown | 不建索引 |
   | `tool` 本机工具 | 14 | Markdown 2 不用 | `readme` 1、`other` 1；其余不建索引 |
   | `repo-config` 仓库配置 | 4 | 不是 Markdown | 不建索引 |
   | `asset` 图像资源 | 3 | 不是 Markdown | 不建索引 |

   “哪里必需”的 4 类都落在同名类别中（ADR 在 `decision`，提案在 `proposal`，历史记录在 `record`，模板在 `template`）；同一类别中不要求 YAML 头的文件只因只用于冻结项目，或是该表写明的个例（ADR-0008 的历史入口、`progress/history/linear.md` 与 `progress/history/roadmap/` 下的 2 份）。“哪里必需”的条文本 ADR 不改。`docKindOf` 的 19 种中 15 种各整体落在同名或同义的一个类别（`progress` 即 `overview`、`adr` 即 `decision`、`migration` 即 `ledger`）；`archive` 是位置不是角色，它的 18 个文件按角色归入五个类别，归档由生命周期表达；`governance` 中的 AGENTS 与 CONTRIBUTING 归 `entry`；`readme` 分归 `entry` 与 `tool`；`other` 只有 `tools/heavy/DEPLOY.md`，归 `tool`。抽取器改读类别表由 `koine/0.1/A02/T00` 做。
3. **实现仓库的扩展只写形式（规则推出：任务行 D1 与目标全集 0.3 的 M05）。** 每个实现仓库在自己的英文约定中写一张同形的表（路径规则、类别键、默认生命周期），`atlas/` 写在 `atlas/README.md` 的规则一节；类别键共用一个词表，本仓库的键之外由各仓库按需要加键；引用写作 `仓库:路径` 时按该仓库的表判定；生命周期的五个状态相同。键表与各仓库的表在 M05 写定，本 ADR 不列；批 1 的提案中为实现仓库预留的 10 个键只是示例。

### 生命周期（D2）

4. **五态（负责人已定，OD-D02“五态 (Recommended)”）。** 生命周期取 `active`（一处之家）、`reference`（有日期的研究、依据与记录）、`legacy`（为冻结项目写成、仍被现行文件引用、等承接）、`frozen`（只适用于冻结项目、等迁入归档）与 `archived`（已迁入归档目录）。每个状态的含义、正文与状态谁可以改、检查查什么、切片与搜索默认读不读写在规则页的 [生命周期](../governance/documents.md#生命周期) 一表（设计定，随本 ADR 审阅；取自提案的 A 案）：`frozen` 与 `archived` 的正文无人可改，只按决策 12 的例外改路径，不进默认切片、搜索默认排除；`legacy` 照常读并注明承接者；`active` 与 `reference` 照常读。
5. **表达方式与取值次序（负责人已定的部分：archived 由归档目录表达；其余为设计定，随本 ADR 审阅）。** 一个文件的生命周期按次序取第一个适用的：在归档目录中为 `archived`；命中冻结清单为 `frozen`（不写字段，冻结材料不另加 YAML 头，已有的照原样保留）；研究、架构、治理与产品四类文档中写了生命周期字段的取该字段（`active`、`reference` 或 `legacy`）；其余取类别表的默认生命周期。ADR 与提案沿用现有的 `status`，不另加字段，它们是 `reference`。
6. **分工（规则推出：各任务行）。** 本 ADR 定词表、各状态的规则、表达方式与次序。生命周期字段的键名、写法与检查归 `koine/0.1/G00/T01`，回填归 `koine/0.1/C00/T01`；切片的必读层与指针层由 `koine/0.1/A01/T01` 按文档种类定，生命周期只做过滤与标注（`koine/0.1/A02/T00` D1）；冻结文件在 main 上被改、现行页不钉住提交地以它为依据的诊断归 `koine/0.1/A02/T00` D4；哪些架构页转为 `legacy` 由 `koine/0.1/G00/T03` 的处置表定。

### 冻结范围（D3）

7. **任务行的 6 组（规则推出：任务行 D3 与“关系”中的三份 ADR；kyma 的记录为负责人已定，见依据第 6 项）。** `progress/history/system/` 223 个、`progress/history/cas/` 120 个、`progress/archive/` 7 个、`plans/archive/` 11 个与 `docs/proposals/cas-*` 9 个，共 370 个文件，冻结归档。“kyma 的记录”一组只有 `progress/history/kyma/2026-11-08-founding.md`：它的 `projects` 为 `[kyma, kyto]`，也是 kyto 的立项记录（kyto 的交付计划、目标全集、0.1 阶段计划与状态页都链接它），ADR-0036 决策 2 写明它原地保留，它也不是只适用于冻结项目的文件。负责人选“保留原位，记为 reference (Recommended)”：它不冻结，留在原处为 `reference`，经计划变更从任务行的这一组移出（决策 17，DD-07）。
8. **三个候选组（负责人已定，OD-D03 三组的回答；理由与证据见提案 [三个候选组](../proposals/koine-document-model.md#三个候选组)）。**
   - CAS 治理页 `archive/docs/governance/cas-documentation-and-testing.md` 与 `cas-proof-development.md`：冻结归档（“冻结归档 (Recommended)”）。
   - System 与 CAS 的旧编号对照 `archive/plans/id-migration.md` 与 `archive/plans/cas-id-migration.md`：冻结归档（“冻结归档 (Recommended)”，按 11:15 UTC 的更正读作这两份）。`plans/krepi-id-migration.md` 不在候选组中，是现行的登记处，类别 `ledger`、生命周期 `active`。读旧编号的入口链接与 `check_cas_tracks.py` 的路径常量在迁移时只改路径（`koine/0.1/C00/T00` D2、D3）。
   - CAS 研究：只冻结归档两份专题研究 `archive/docs/research/cas-advanced-functions.md` 与 `cas-optimization.md`（“只归档 2 份专题研究”，不是推荐项）；20 份目标研究（`docs/research/cas-target/` 19 份与 `cas-target-foundations.md`）留在原处，生命周期 `reference`，仍是 [kalyx 目标全集](../../plans/kalyx-target-scope.md) 的定义来源，kalyx 与 kosmo 对它们的引用不动。
9. **另 10 个文件（负责人已定，OD-D04“纳入 9 个与 R01 (Recommended)”；计划变更见决策 17）。** DD-05 的 9 个文件（System 的 7 份提案 `activation-admission`、`low-level-proof-pilot`、`object-authority-lifecycle`、`object-wait`、`shared-group-stop`、`shared-thread-cancellation`、`shared-thread-fault`，`archive/templates/cas-proposal-record.md` 与 `archive/docs/research/low-level-proof-feasibility.md`）与 `archive/progress/history/roadmap/R01-system-foundation.md` 冻结归档。7 份 System 提案由此属于 0.1 阶段门第 5 项的冻结材料，由 `koine/0.1/C00/T00` 迁移。
10. **冻结清单（设计定，随本 ADR 审阅）。** 冻结材料的全部清单写在规则页的 [冻结清单](../governance/documents.md#冻结清单)，12 组，每组写路径规则与依据（本 ADR 的决策号），检查读它（决策 16）。清单只按决策 ADR 增改，每一项的依据写决策号；承接后冻结的页由 `koine/0.1/G00/T03` 的处置表定，承接方合并之后由 `koine/0.1/C00/T03` 加入并迁入归档（规则推出：其 D1、D3）；解冻只经负责人的 ADR。开工提交上，冻结清单命中 386 个文件（6,658,737 字节，按字节序排列的清单 SHA-256 `61e159b3…c588bca`），加上留在原处、为 `reference` 的 21 项（20 份 CAS 目标研究与 kyma 的立项记录），D3 的 407 项都有处置。

### 归档布局与例外（D4）

11. **归档目录（规则推出：任务行 D4 要求冻结材料之间的相对层级不变；`archive/` 加原路径为设计定，随本 ADR 审阅，取提案的推荐）。** 仓库根下的 `archive/`，冻结材料按原路径放在它下面（`plans/archive/system.md` 移到 `archive/plans/archive/system.md`）；`archive/` 下只有冻结材料，不放索引页或 README；迁移由 `koine/0.1/C00/T00` 按项目分批执行，之前冻结材料留在原处，为 `frozen`。开工提交上的参考值：冻结材料之间的 2,576 处链接因相对位置不变而不改；现行文件指向它们的链接 327 处在 92 个文件，其中历史记录与 ADR 中 98 处在 28 个文件；冻结材料指向不移动文件的链接 488 处；不带提交、指向冻结材料的 `路径:行` 引文 41 处。按项目分目录（`archive/system/` 一类）要改冻结材料之间的链接，不满足任务行，不取。
12. **迁移的例外（规则推出：ADR-0054 决策 5 要求先有例外；`路径:行` 引文只改路径为设计定，随本 ADR 审阅，取提案的推荐）。** 历史记录与 ADR 的正文不改写；与之并列的例外是：迁移冻结材料时，指向被移动文件的链接与反引号路径、不带提交而指向被移动文件的 `路径:行` 引文（行号不变），以及被移动文件中指向不移动文件的链接，只改路径部分，其余文字不动；适用于历史记录、ADR、冻结材料本身与其他文件。钉住提交的引用（`仓库@提交:路径`，盘点 822 处）不改；指向不移动文件的引文不受迁移影响，它们的写法属目标全集 0.2 的 Y05（开工提交上不带提交而指向冻结材料的引文共 41 处；盘点的 997 处是研究文档中这种引文的总数，不按所指的文件区分）。例外写进规则页的 [迁移的例外](../governance/documents.md#迁移的例外)，并在 [跟踪约定](../governance/tracking.md#一次工作的记录流程) 与 [CONTRIBUTING](../../CONTRIBUTING.md#文档信息归属) 中与“历史记录不改写”并列。

### 入口可达与链接的目标（D5）

13. **入口可达（规则推出：任务行 D5；目录链接与 HTML 属性的判定为设计定，随本 ADR 审阅）。** 每个文件都要从根 `README.md` 经链接可达。Markdown 文件仍按 check-docs 原有的逐文件检查判定，不可达是错误，目录链接与 HTML 属性不放宽它；其他文件被可达的 Markdown 文件以链接、引用式链接定义或 HTML 的 `src`、`srcset`、`href` 指向，或其所在目录（仓库根除外）被指向，即为可达，不可达的在 `koine/0.1/C00/T03` 关闭之前是警告（常量 `REACHABILITY_ERRORS`），它关闭时改为错误。本批的检查在开工提交上得出的不可达文件与开工记录冻结的 36 项相同（SHA-256 `b7be53a5…714d86`），每项的处置写在开工记录，由 `koine/0.1/C00/T03` 执行；本任务不改语料。
14. **链接的目标（DD-04 的处置；规则本身为规则推出：本机与 CI 的结果一致；把它放进本任务为设计定，随本 ADR 审阅：任务行没有这一项，DD-04 的建议归属写本批，见依据第 7 项，负责人否决时删去本条与 check-docs 中的这项检查，DD-04 回到 OPEN）。** Markdown 链接与引用式链接定义的路径以 `/` 开头、或相对路径越出仓库根的（中途越出、再经 checkout 目录名回到仓库的也算），check-docs 一律报错；仓库外的本机日志与私有产物照跟踪约定写成行内路径。main 上这样的链接为 0（DD-04 的两处已在 `koine/0.1/A00/T00` 批 1 改为行内路径）。规则写在规则页的 [链接的目标](../governance/documents.md#链接的目标)。

### 规则的落点、检查与计划变更（D6）

15. **规则页与信息归属（设计定，随本 ADR 审阅，取提案的推荐）。** 规则写进新的 [docs/governance/documents.md](../governance/documents.md)（类别表、生命周期、冻结清单、归档目录、迁移的例外、入口可达、链接的目标与实现仓库的扩展），不写进文档元数据，不另建第三处；[文档元数据](../governance/metadata.md) 只管 YAML 头与结构化的表，首段加一句指向规则页。[CONTRIBUTING](../../CONTRIBUTING.md#文档信息归属) 的信息归属表加两行：文件的类别、生命周期、冻结清单与归档规则（规则页）；冻结材料（归档目录，迁移之前在原处）。
16. **检查与测试（规则推出：任务行 D1、D5、D6 与 DD-01、DD-04）。** `scripts/check_documents.py` 读规则页的两张表：每个文件恰好命中一个类别、冻结清单每一行的每个路径规则都命中文件、归档目录中只有冻结材料，否则是错误；非 Markdown 文件的入口可达按决策 13 给警告；判定链接是否越出仓库，check-docs 据此报错（决策 14）。check-docs 运行它。文件是 `atlas/` 之外被跟踪的文件加上没有被忽略的未跟踪文件。测试在 `scripts/test_check_documents.py`（CI 运行 `scripts/` 下的 `test_*.py`）。归档目录中的文件保持原路径的身份（按原路径判定为设计定，随本 ADR 审阅；放进本 PR 为规则推出：koine 交付计划的“决策任务”一条要求 ADR 所定的规则在同一 PR 中落实到检查脚本与测试）：`scripts/check_metadata.py` 按去掉 `archive/` 的原路径判定 YAML 头的位置（ADR-0042 决策 6），YAML 头中本仓库的路径值（`basis` 与 `artifacts`）写原路径，所指文件已迁入归档目录的也认（ADR-0042 决策 7 的“须存在”）；没有迁移的文件结果不变，正反用例在 `scripts/test_check_metadata.py`。现有语料中有 YAML 头的冻结材料只有 7 份 System 提案，指向冻结材料的路径值只有 [ADR-0013](0013-system-rust-test-tooling.md)–[ADR-0016](0016-system-task-scoping.md) `basis` 中的 5 处（续改的独立审查发现）；迁移时两者都不改，迁移的例外（决策 12）不必覆盖 YAML 值。DD-01 按 TS-08 的例外在本 PR 中修复：`tests/test_check_docs.py` 的夹具改为把 System 计划与状态写在 `plans/archive/` 与 `progress/archive/`，并像已隔离的 CAS 编号检查一样隔离 CAS 阶段、YAML 头与类别三种检查（各有 `scripts/` 下的测试）；同一文件加 DD-04 的回归。把 `tests/` 加入 CI 要计划变更，本 ADR 不做。
17. **计划变更（负责人已定：OD-D04 即批准，kyma 的立项记录见依据第 6 项；写法为规则推出）。** 冻结清单比开工记录多 10 项，D3 的分母由 397 增为 407（TS-06），`koine/0.1/C00/T00` D1 的迁移清单随之增加；同一计划变更把 kyma 的立项记录从任务行的“kyma 的记录”一组移出、留在原处（决策 7），分母不变，冻结 386 项、保留 21 项；本 PR 带一份 [计划变更记录](../../progress/history/koine/2026-11-18-g00-t00-plan-change.md)（`tasks` 为 `koine/0.1/G00/T00` 与 `koine/0.1/C00/T00`），改写两行的这两条判据与 [0.1 阶段计划](../../plans/koine-0.1.md) 用语中“冻结材料”一句，使阶段门第 5 项按冻结清单读。判据条数不变，没有已勾选的判据被重开。

## 不采纳的方案

- **B 三态与 C 沿用 ADR 的状态枚举（OD-D02 的其余选项）。** 两案都标不出等承接的 9 页（B 中分在两个值，C 中 8 页与一处之家同为 `accepted`），`koine/0.1/G00/T03` 要另设标记（提案 [生命周期（D2）](../proposals/koine-document-model.md#生命周期d2)）。
- **三个候选组保留在原处（OD-D03 三组的“保留”）。** CAS 治理页与两份旧编号对照只适用于冻结项目，留在现行目录会让冻结材料与现行规则混放。
- **CAS 研究全部冻结归档（OD-D03 第 3 组的推荐项）与全部保留（第三项）。** 负责人取只归档两份专题研究：20 份目标研究仍是 kalyx 目标全集的定义来源，留在原处不动 kalyx 与 kosmo 的引用；两份专题研究只为冻结的 CAS 写成。
- **另 10 个文件不纳入（OD-D04 的另一选项）。** 7 份 System 提案就不算阶段门第 5 项的冻结材料，ADR 要另写例外。
- **kyma 的立项记录照任务行冻结归档（批 2 审查列出的另一处置）。** 要把对 ADR-0036 决策 2 的关系改为 `revises`，并把 kyto 现行页面所链接的立项记录移出现行目录。
- **规则写进文档元数据（提案的另一落点）。** 只有一页，但文档元数据的首段写明它只管结构化元数据，且已有 221 行。
- **按项目分归档目录。** 见决策 11。
- **不带提交的 `路径:行` 引文不改、按所在提交读（提案的另一种处理）。** 不动任何记录，但在 HEAD 上这些路径找不到文件。
- **冻结与生命周期写成每个文件的 YAML 字段。** 冻结材料逐个加 YAML 头要改冻结材料的正文，且冻结的 344 个历史记录（System 223、CAS 120 与 R01）不在“哪里必需”中；由清单与目录表达，改一处即可。

## 未改变的事项

- [文档元数据](../governance/metadata.md) 的“哪里必需”、YAML 头的种类、键与枚举（含 ADR 与提案的 `status`）不变，归档目录中的文件照原路径适用它们（决策 16）；四类文档的字段归 `koine/0.1/G00/T01`。
- 语料不改：本 PR 不移动任何文件，不加链接，不改冻结材料与其他项目的页面；迁移归 `koine/0.1/C00/T00`，不可达文件的处置归 `koine/0.1/C00/T03`。
- `atlas/` 不改；抽取器改读类别表与冻结清单归 `koine/0.1/A02/T00`。
- 任务边界规则的条文与各项目的读法不变；其他项目的任务行、判据、推进队列与状态值不变。
- System、CAS 与 kyma 的冻结本身不变（“关系”中的三份 ADR）；冻结的仓库 casxi-system 与 casxi-cas 不涉及。
- 留给以后：实现仓库的类别键表（目标全集 0.3 的 M05）；不带提交引文的写法（目标全集 0.2 的 Y05）；入口可达改为错误（`koine/0.1/C00/T03` D5）。

## 后果与取舍

代价：

- 类别检查是错误级：任何线加一种表中没有的文件，都要在同一 PR 中改规则页（共享页面），检查才通过。
- 迁移要改现行文件中 327 处链接（其中历史记录与 ADR 中 98 处）与 41 处引文、冻结材料中 488 处外链的路径，改动面大，按项目分批（`koine/0.1/C00/T00` D5）。
- 归档目录中的文件按原路径保持身份，由本批实现（决策 16）：YAML 头的检查多一处与归档目录有关的判定，与类别检查共用 `scripts/check_documents.py` 的归档前缀。不这样做，`scripts/check_metadata.py` 会把 `archive/docs/proposals/…` 判为其他位置、YAML 头一出现就报错，`basis` 所指的文件迁走之后也报不存在。规则写在规则页的 [归档目录](../governance/documents.md#归档目录)。
- `check_cas_tracks.py` 读 `archive/plans/cas-id-migration.md`，抽取器的时间线按 `plans/` 与 `plans/archive/` 认编号对照，迁移之前都要先改（`koine/0.1/C00/T00` D3、D4，共用判据 SC）。
- 20 份 CAS 目标研究留在现行目录，研究目录中仍有为冻结的 CAS 写成的文件；它们的生命周期是 `reference`，切片照常读。

收益：

- 每个文件有机器可读的类别与生命周期，检查与抽取器读同一张表；新文件在 PR 中就被归类。
- 冻结材料有唯一的清单，迁移之后集中在一个目录，默认不进切片与搜索。
- 迁移时 7 份 System 提案的 YAML 头与 ADR-0013–0016 的 5 处 `basis` 都不用改，`koine/0.1/C00/T00` 也不改检查的这一判定（决策 16）。
- 非 Markdown 文件的入口可达有了检查；本机与 CI 对仓库外链接的结果一致。
- `tests/test_check_docs.py` 重新可用。

## 复核条件

- 类别检查在一个月内因新的文件种类挡住其他线的 PR 超过 3 次时，复核路径规则的写法（如改为目录级的默认类别）。
- `koine/0.1/C00/T00` 迁移时发现例外没有覆盖的改动（如需要改冻结材料中的文字）时。
- `koine/0.1/G00/T01` 的字段表与决策 5 的取值次序冲突时。
- kalyx 的目标全集不再以 CAS 目标研究为定义来源时，复核 20 份目标研究的生命周期。
- 抽取器读不了规则页的两张表、需要另一种形式时（`koine/0.1/A02/T00`）。
- 实现仓库的类别与生命周期（目标全集 0.3 的 M05）实例化时，复核决策 3。

复核结论写入新的 ADR，不追改本 ADR。

## 执行与证据

本 ADR 随 `koine/0.1/G00/T00` 批 2 的 PR 合入（该任务的最后一批，D1–D6），同一 PR 中：规则页 [docs/governance/documents.md](../governance/documents.md)；CONTRIBUTING 的信息归属表与例外、跟踪约定的例外、文档元数据首段的一句；`scripts/check_documents.py`、`scripts/check-docs.py` 的接入与链接检查、`scripts/test_check_documents.py`、`scripts/check_metadata.py` 对归档目录的判定与 `scripts/test_check_metadata.py` 的用例、`tests/test_check_docs.py` 的夹具与回归；[计划变更记录](../../progress/history/koine/2026-11-18-g00-t00-plan-change.md) 与两行判据、阶段计划用语的改写；比较提案改为 `decided`；[关闭记录](../../progress/history/koine/2026-11-18-g00-t00-close.md)（文档元数据要求的维护记录由它承担，共用判据 DA）与状态页。计入任务预算的 1 批（≤2 批，用 2）；计划变更记录只记录负责人决定，不计入（TS-03）。按共用判据 DA，送审前把写法发给各线会话征询，由 1 个未参与编写的代理审查，经负责人批准后合并；征询、审查与批准写入关闭记录。合入之后：`koine/0.1/C00/T00` 按决策 11、12 迁移；`koine/0.1/A02/T00` 让抽取器读两张表；`koine/0.1/G00/T01` 加四类文档的生命周期字段；`koine/0.1/C00/T03` 处置 36 项并把入口可达改为错误。
