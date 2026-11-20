---
kind: adr
date: 2026-11-19
status: accepted
projects: [koine, build, krepi, kalyx, kosmo, kyto]
relations:
  - {type: implements, adr: ADR-0055, part: "决策 6、10 中由处置表定的 legacy 与承接后冻结"}
  - {type: applies, adr: ADR-0057, part: "决策 4 的 lifecycle 与 successor"}
  - {type: reinterprets, adr: ADR-0005, part: "详细契约见微内核架构"}
  - {type: reinterprets, adr: ADR-0006, part: "实施与验收一节首句：约束与 1/2/4 核验收方法集中在多核设计"}
  - {type: reinterprets, adr: ADR-0008, part: "决策 5 的职责和验收门见内核形式化契约"}
  - {type: consistent-with, adr: ADR-0054, part: "决策 2"}
  - {type: consistent-with, adr: ADR-0041, part: "决策 42"}
  - {type: consistent-with, adr: ADR-0024, part: "决策 14"}
delivers: [koine/0.1/G00/T03#D1, koine/0.1/G00/T03#D2, koine/0.1/G00/T03#D3, koine/0.1/G00/T03#D4, koine/0.1/G00/T03#D5]
concludes: [OD-D08]
basis: [progress/history/koine/2026-11-19-g00-t03-start.md, progress/history/koine/2026-11-19-g00-t03-batch1.md, docs/proposals/koine-architecture-split.md]
---

# ADR-0058：架构页与实现仓库文档的分工

- 日期：2026-11-19（America/Los_Angeles）；负责人的决定作于 2026-11-19。
- 编号：0058。写作时 main（`79756225`，koine#512 的合并提交）上最大的编号是 0057（[ADR-0057](0057-koine-document-fields.md)）；本机各 worktree、本地分支与 origin 的分支中没有占用 0058 的草稿，开着的 PR 0 个。krepi 0.1 线在 `koine/0.1/G00/T01` 的征询中把 0058 记为它的下一个空号（以 main 为准，见该任务的 [关闭记录](../../progress/history/koine/2026-11-18-g00-t01-close.md)）。检查脚本要求编号连续；开 PR 与合并前再查一次，先合并者取号：被占时本 ADR 顺延，同一 PR 替换全部引用（规则页、CONTRIBUTING、ADR-0005、ADR-0006 与 ADR-0008 的注记、记录、状态页、提案与本页的文件名）。
- 状态：已采纳（经负责人批准后合并）。标“负责人已定”的各条直接来自 OD-D08 的回答；标“规则推出”的各条由回答、任务行或现行规则推出；标“设计定，随本 ADR 审阅”的是起草时自定、没有单独提问的取舍（多数取比较提案的推荐），负责人批准本 ADR 即接受，也可以逐条否决。处置与索引的一般规则只在 [文档类别与生命周期](../governance/documents.md#架构页与-legacy-文档的处置)，信息归属只在 [CONTRIBUTING](../../CONTRIBUTING.md#文档信息归属)；承接的现状、发现与待负责人决定以 [koine 0.1 阶段状态](../../progress/projects/koine-0.1.md) 为准。
- 后续变更：暂无。
- 依据：
  1. 负责人 2026-11-19 约 09:45 UTC（批 1 的 koine#512 合并之后）在协调会话中以结构化问题回答 OD-D08（D2）：题面由协调会话按比较提案的 [待负责人决定](../proposals/koine-architecture-split.md#待负责人决定) 一节出（以 krepi 为准、以 koine 为准、分层三个候选，推荐在前），工件目录只记下了回答；回答“以 krepi 为准，koine 两页改为索引 (Recommended)”，是推荐项。
  2. 征询（共用判据 DA）的答复：kosmo 0.1、kyto 0.1 与 kalyx 0.2 的旧会话，krepi 与 kalyx 的正式答复经负责人转交；摘要在 [关闭记录](../../progress/history/koine/2026-11-19-g00-t03-close.md) 的“征询、审查与批准”一节。
  3. 材料在项目组工件目录 `/Volumes/Repository/projects/calculator/artifacts/doc-governance-2026-11-17/koine-01/`（不入库）：回答与答复的原文 `g00-t03-da-replies.md`；征询稿 `g00-t03-consultation.md`；批 1 的草稿脚本与输出 `g00-t03/draft/`、`g00-t03/out/`（逐句的指针在 `out/pointers.tsv`）；批 1 的独立审查 `g00-t03/review.md`（决策 6 的盘点证据、决策 8 的 `overview` 一句与决策 11 出自它第 4 节的第 8、6、7 项）。盘点见 `../phase0/survey-research-architecture.md` 的第 3、4 节。
- 关系：
  - **落实 [ADR-0055](0055-koine-document-categories-lifecycle.md) 决策 6、10。** 哪些页转为 `legacy`、哪些页承接后冻结由本 ADR 的处置表定（决策 6、10、11）；承接方合并之后，`koine/0.1/C00/T03` 按这些决策号把它们写进冻结清单。不加注记。
  - **按 [ADR-0057](0057-koine-document-fields.md) 决策 4 执行。** `legacy` 页的 `lifecycle` 与 `successor`（决策 10–12）。不加注记。
  - **改变 [ADR-0005](0005-rust-microkernel.md) 的读法，正文不改。** “详细保护域、内核对象、启动、通信、恢复、设备和验证契约见微内核架构”读作见 krepi 的 `docs/architecture.md`（决策 1、2）；页首注记随本 PR 加入。
  - **改变 [ADR-0006](0006-required-multicore-parallelism.md) 的读法，正文不改。** “实施与验收”一节中“共享状态、启动、同步、迁移和回收约束以及 1/2/4 核验收方法集中在多核设计”读作见 krepi 的承接者（决策 10）；页首注记随本 PR 加入。
  - **改变 [ADR-0008](0008-kernel-formal-verification.md) 的读法，正文不改。** 决策 5 末句“职责和验收门见内核形式化契约”读作见 krepi 的 `docs/formal-verification.md`，KFV 编号留在索引中（决策 1、2）；页首注记随本 PR 加入。
  - **与 [ADR-0054](0054-koine-project.md) 决策 2、[ADR-0041](0041-kyto-long-term-plan.md) 决策 42 与 [ADR-0024](0024-kalyx-refoundation.md) 决策 14 一致。** koine 在其他项目的页面上只改写法与位置，承接以 DD 交出；CM5 一节仍是一处之家；冻结的 casxi-cas 只作输入。
- 基线：koine main@`662966db`（开工）；写作时 main@`79756225`，两者之间是 koine#510–koine#512（`atlas/` 的修复、`koine/0.1/A02/T01` 批 3 的记录，以及本任务的开工记录、批 1 与比较提案），15 个架构页与 D3 的 9 份都没有改动。不改实现仓库，只读钉住的提交：krepi `1e664ce`、kalyx `146cb00`、kosmo `1079b26`、kyto `2ae223e`、krino `91e00a4`；写作时四个实现仓库 origin 的 main 仍是这些提交。下文“第 n 行”“n#k”指 `662966db` 上该页的第 n 行（第 k 句或第 k 格）。
- 公开性：本 ADR 在私有的 koine 仓库中，不写进公开仓库。交实现仓库承接的内容经 koine 的 DD 与该项目自己的发现登记交出，写进公开仓库的文字由该项目照其英文约定写，不提及也不链接 koine。

## 背景

1. **任务与分母。** 任务行见 [0.1 阶段计划](../../plans/koine-0.1.md#koine01g00-文档模型决策)；[开工记录](../../progress/history/koine/2026-11-19-g00-t03-start.md) 冻结了 D1 的 15 页（其中 11 页 76 句把当前状态或负责者指向 System 或 CAS）与 D3 的 9 份；[批 1](../../progress/history/koine/2026-11-19-g00-t03-batch1.md) 交付 [比较提案](../proposals/koine-architecture-split.md)。
2. **两个家。** 内核的目标架构与形式化组织同时写在 koine 的两页与 krepi 的 `docs/architecture.md`、`docs/formal-verification.md`（提案 [现状](../proposals/koine-architecture-split.md#现状) 的表）；[信息归属](../../CONTRIBUTING.md#文档信息归属) 没有实现仓库文档的行。
3. **计划写进实现仓库。** 点名本仓库自己的 `docs/architecture.md` 或 `docs/formal-verification.md` 的任务行：krepi 0.1 有 21 行（其中 `krepi/0.1/F01/T01`–`krepi/0.1/F01/T05` 写明 ADR 的规则写入 krepi 的 `docs/architecture.md`），kosmo 0.1 有 6 行，kalyx 0.2 有 19 行，kyto 0.1 没有（批 1 独立审查的 `review/r2/scripts/plan_rows.py`）。
4. **漂移与公开仓库。** [krepi 目标全集 0.2](../../plans/krepi-target-v0.2.md) 第 46 行记下 `microkernel.md` 的 IPC 快速路径与 krepi 组件契约写法不一致（ADR-0052 决策 48 的 B2-27）；krepi、kalyx、kosmo、kyto 公开，写进公开仓库的文字不提及也不链接 koine，实现仓库的读者看不到 koine 的页。
5. **legacy 与引用。** D3 的 9 份仍被历史记录与归档之外的 23 个文件以 44 处链接引用（开工记录 D3）；其中 12 处现行链接不在 `koine/0.1/C00/T03` 的判据中，登记为 DD-19。

## 决策

### 内核的家与各仓库的分界（D2）

1. **内核以 krepi 为准（负责人已定，OD-D08）。** 内核的目标架构以 krepi 的 `docs/architecture.md` 为一处之家，形式化验证的组织（证明层次、门、规格与可信边界的组织）以 krepi 的 `docs/formal-verification.md` 为一处之家。以后定下内核规则的 ADR，规则照所属计划的任务行写进 krepi 的这两页（如 `krepi/0.1/F01/T01`–`krepi/0.1/F01/T05` 的写法），koine 的两页不再承接内核规则（规则推出）。
2. **koine 两页改为索引（负责人已定，OD-D08；索引的内容为设计定，随本 ADR 审阅）。** [微内核架构](../architecture/microkernel.md) 与 [内核形式化验证契约](../architecture/kernel-formal-verification.md) 由 `koine/0.1/C00/T03` 照 [索引的写法](../governance/documents.md#架构页与-legacy-文档的处置) 改为索引：留跨项目的分工（各保护域与服务由哪个项目承担，如 kosmo 的显示服务器与 krepi 的显示设备服务）、相关 ADR 与以 `krepi@提交:路径#节` 写的指向。KFV-01–06 的编号留在索引中，各指向承接它的节：ADR-0014、ADR-0023 与 [跟踪约定](../governance/tracking.md) 以这些编号引用，引用照旧可读；`microkernel.md` 的 MK-01–MK-04 与 PERF-01–PERF-03 同样留下编号（跟踪约定、ADR-0052 与 krepi 目标全集以编号引用）。krepi 尚未承接的节，索引以钉住 `koine/0.1/C00/T03` 开工提交的 `koine@提交:路径#节` 指向旧版，不丢内容；承接合并之后改指 krepi。两页仍为 `active`，不转为 `legacy`，不冻结。
3. **独有的内容交 krepi（规则推出：项目边界；清单为设计定，随本 ADR 审阅）。** DD-22 交 krepi：`microkernel.md` 的“GUI 与真实运行时”“性能与故障验收”“研究依据”三节（其余 8 节在 krepi 的 `docs/architecture.md` 有对应的节）；`kernel-formal-verification.md` 的“通用验收门”（KFV-01–06）、“实际代码的推进顺序”“SMP 的证明与实施交接”，以及“证明的校验阶梯”“组合规范中的关键约束”“构建与变更纪律”中 krepi 没有对应的部分（提案 [候选 1](../proposals/koine-architecture-split.md#候选-1以-krepi-为准推荐)）。krepi 逐项决定写进自己的两页或声明不再需要；本任务不改 krepi。
4. **kalyx、kosmo、kyto 的分界（设计定，随本 ADR 审阅；kosmo 一行采纳 kosmo 0.1 征询答复的两处措辞）。** 实现仓库的页写本仓库的设计，koine 的对应页写跨项目契约：

   | 项目 | 实现仓库的页（为准的内容） | koine 的对应页（为准的内容） | 依据 |
   | --- | --- | --- | --- |
   | kalyx | `docs/architecture.md`（组件与验证等级、项表示、系数域、Context API、错误种类）、`docs/formal-verification.md`、`docs/semantics.md`、组件的 `contract.md` | [协同设计](../architecture/cas-system-codesign.md)：CAS 负载对内核、标准库、服务与 UI 的要求（IF-02、IF-21），其中指向冻结的 casxi-cas 的规则之家改写为只作输入（决策 8 的 O4）；[CAS 形式化验证契约](../../archive/docs/architecture/cas-formal-verification.md) 承接后冻结（决策 11） | CONTRIBUTING 已写 CAS 组件语义以 kalyx 的 `contract.md` 为准；kalyx 的 `docs/architecture.md` 9 节都是库内设计，不写内核与标准库的要求 |
   | kosmo | `docs/architecture.md`（编辑结构、版本、宿主作业层、框架、渲染、显示栈）、`docs/scope.md`、`docs/requirements/display-and-devices.md`、`docs/features/`（各功能的 feature 文档，其中 `docs/features/math/formula-conversion.md` 是 IF-03 的 kosmo 一侧） | [应用平台](../architecture/application-platform.md)：应用模型、统一作业契约与 GUI 接入；[IF-03 公式转换约定](../architecture/formula-conversion.md)：两方的分界；[接口清单](../architecture/interfaces.md) 中 IF-23、IF-24 等 ui 参与的行 | `formula-conversion.md` 页首已写两方规则各在自己的仓库、本页只写分界；kosmo 的宿主作业层是 kosmo 一侧的实现 |
   | kyto | 没有 `docs/architecture.md`；`docs/scope.md`（目标范围与规则）、`docs/bench/` 的 `requirements.md`、`contract.md` 与 `formats.md`（实验台工具） | [Pi 5 与 CM5 平台契约](../architecture/hardware-platform.md)：krepi 与 kyto 共用的板级约束，CM5 一节为一处之家；两份 pi5 页承接后冻结（决策 10） | ADR-0041 决策 42；kyto 的 `docs/scope.md` 不写 CM5 的细节 |

5. **以后的新页（规则推出：决策 1、4 与 [CONTRIBUTING](../../CONTRIBUTING.md#文档信息归属) 的新行）。** koine 的 `docs/architecture/` 只新增跨项目契约（约束两个以上项目、或登记为 IF 接口的语义与验收）与索引；只约束一个项目的设计写进该项目的仓库。kamp、krino、kyklo 立项时，分界照决策 4 的表由其立项的 ADR 写定。

### 处置表（D1）

6. **15 页的处置（规则推出：OD-D08 的回答与决策 1–4；各页的理由为设计定，随本 ADR 审阅）。** 保留为一处之家 7 页、改为索引 2 页、承接后冻结 6 页。“入链”是开工提交上指向该页的 Markdown 链接，依次为现行页、计划与 ADR；“指针”是把当前状态或负责者指向 System 或 CAS 的句数（开工记录 D1）；“盘点”指盘点第 3、4 节中该页的一行。

   | 页 | 处置 | 理由与证据 | 冻结之前 |
   | --- | --- | --- | --- |
   | `application-platform` | 保留为一处之家 | 跨项目：krepi 的服务与 kosmo 的应用、GUI 接入共用的应用与作业契约；kosmo 的页只写 kosmo 一侧，krepi 的 runtime-sdk 不含应用模型（盘点 2.3 节为 krepi、kosmo；盘点 4 节：实际验收指向 System 归档）；入链 5、2、5；指针 4 句 | — |
   | `cas-formal-verification` | 承接后冻结（承接已合并） | 页首横幅：只适用于冻结的 casxi-cas，正文不再修改，kalyx 不沿用；承接者 `kalyx@146cb00:docs/formal-verification.md` 与 [kalyx 验证分级](../../plans/kalyx.md#验证分级) 都已存在（盘点 3、4 节），kalyx 0.2 的旧会话确认；候选句 97 句都是历史；入链 1、1、5，归档 40 | `legacy`（决策 11） |
   | `cas-system-codesign` | 保留为一处之家 | 跨项目：CAS 负载对 krepi 的要求（IF-02、IF-21）；kalyx 的页只写库内设计，`resource-profile.md` 只是主机测量（盘点 2.3 节为 krepi、kalyx；盘点 4 节）；入链 10、4、2；指针 12 句 | — |
   | `formula-conversion` | 保留为一处之家 | IF-03 约定，页首写明分界，kalyx 会签（盘点 4 节：唯一写明了分工的架构页）；没有指针 | — |
   | `hardware-platform` | 保留为一处之家 | ADR-0041 决策 42 定 CM5 一节为一处之家；krepi 与 kyto 共用（盘点 4 节），kyto 0.1 确认；入链 132（多为目标研究）、14、7；2 句都已标明历史 | — |
   | `interfaces` | 保留为一处之家 | 接口索引（信息归属：接口页做索引；盘点 4 节）；入链 12、12、14；首表的编号由第 7 行声明为归档编号，“尚待决策”一表 8 格负责指向 System | — |
   | `kernel-formal-verification` | 改为索引 | 决策 1–3；krepi 的页覆盖证明层次、门与可信边界，权威未写明（盘点 4 节）；入链 12、8、6；没有指针 | — |
   | `microkernel` | 改为索引 | 决策 1–3；11 节中 8 节在 krepi 有对应的节，导言把当前状态指向 System（盘点 4 节）；入链 13、1、8；指针 5 句 | — |
   | `multicore` | 承接后冻结 | 决策 10；自 2026-10-09 只改过链接，仍写 system/M08 负责（盘点 3、4 节）；指针 2 句 | `legacy` |
   | `overview` | 保留为一处之家 | 跨项目的总图（软件分工、电子与机械边界），根 README“理解设计”的入口；各实现仓库的 README 与 `docs/scope.md` 只写本仓库（盘点 4 节）；指针 4 句 | — |
   | `pi5-network-boot` | 承接后冻结 | 决策 10；操作步骤调用冻结的 casxi-system 的脚本，现行规则在 kyto 的实验台工具（盘点 3、4 节）；指针 8 句 | `legacy` |
   | `pi5-relay-control` | 承接后冻结 | 同上；指针 3 句 | `legacy` |
   | `runtime-integration` | 承接后冻结 | 决策 10；正文用 `system/M14/T…`，仍被 krepi 目标全集 0.8 引用（盘点 3、4 节）；指针 5 句 | `legacy` |
   | `standard-library-support` | 保留为一处之家 | CAP-22 的平台承诺与验收：提供方 krepi，消费方是 kalyx、kosmo、kamp、krino 等应用项目；krepi 的 `docs/domains/runtime-sdk/README.md` 写 Rust std、C/C++、Go 与 sysroot 的设计，兼容层与应用服务的域页尚未写；组件设计以 krepi 为准，本页不复述（盘点 4 节）；入链 10、1、4；指针 24 句 | — |
   | `system-recovery` | 承接后冻结（承接已合并） | 决策 10；krepi 目标全集 0.6 已承接（盘点 3、4 节）；指针 1 句 | `legacy` |

7. **指针的改法（设计定，随本 ADR 审阅，取比较提案的 7 条）。** 改法只动指针，不动约束与技术陈述（`koine/0.1/C00/T03` D4），照页内已有的写法：
   - **S1**：状态指向冻结记录、事实有现行记录的，改为链接现行负责项目的阶段状态页或计划，不复制状态（照 `kernel-formal-verification` 第 3 行）。
   - **S2**：事实只在冻结记录中（Pi 5 的实物配置、旧树的现状、部署与收据）的，写明记录在已冻结的 System 项目、不再更新（照 `hardware-platform` 第 3 行）。
   - **O1**：负责者在计划中有现行落点的，写“原由 …，现由 …”，“现由”只写计划中已有的落点（照 `hardware-platform` 第 3 行）。
   - **O2**：编号作为负责者、计划中查不到现行落点的，编号前加“原”（照 `interfaces` 第 74 行），或在表前一句声明“本表的 system/… 编号是归档编号，只说明来源”（照 `interfaces` 第 7 行）；约束本身的文字不动。
   - **O3**：system 或 System 作为一方的，在页首或表前一句声明 system 由 krepi 承担（照 `interfaces` 第 7 行、`application-platform` 第 11 行）。
   - **O4**：规则之家指向冻结的 casxi-cas 的，写明冻结的 casxi-cas 只作输入（ADR-0024 决策 14）。
   - **O5**：工具或环境指向冻结的 casxi-system 的，写明它冻结在 `legacy/2026-11-03`，现行的工具见承接者；只用于承接之前仍为 `legacy` 的页。
8. **11 页逐句的改法（设计定，随本 ADR 审阅）。** 逐句的原文与判定在工件目录 `out/pointers.tsv`，随 `koine/0.1/C00/T03` 的开工记录冻结：

   | 页 | 句（判定） | 改法 |
   | --- | --- | --- |
   | `application-platform` | 3#4、127#1、87#2（状态）；49#4（负责） | 3#4、127#1：S1，实现顺序与验收门改指 krepi、kosmo 的目标全集；87#2：S2；49#4：O2（“原 system/M05/T09”） |
   | `cas-system-codesign` | 3#2、65#2（状态）；3#1、124#1、5#3、61#5、70#1、71#1、72#1、74#1、99#1、61#4（负责） | 3#2：S1；65#2：S2；3#1、124#1：O1（krepi、kalyx 的目标全集）；5#3、99#1：O3；61#5、70#1、71#1、72#1、74#1：O3 加 O2；61#4：O4；另有 61#1（判为“其他”）在未标明历史的上下文中写 `cas/0.5/F06`，照 O4 写明它是冻结的 casxi-cas 的路径 |
   | `interfaces` | “尚待决策”一表 63#3、64#2、64#3、68#3、73#3、75#3、76#2、77#3（负责） | O2 的第二种写法：在该表前加一句，说明表中的 system/…、cas/… 编号是归档编号、只说明来源（同第 7 行的声明），system 由 krepi 承担；8 格（含 64#2 的 cas/0.5/V07）都由它覆盖，格内不改 |
   | `microkernel` | 3#4（状态）；102#1、102#2、190#3、197#2（负责） | 改为索引（决策 2），不逐句改：这 5 句随正文移出，索引中不再有指向 System 的状态与负责者 |
   | `multicore` | 25#1（状态）；3#2（负责） | 只在 `koine/0.1/C00/T03` 时仍为 `legacy` 才改（决策 9）：25#1：S1；3#2：O1（krepi 目标全集的 CAP-23 一行与 0.4–0.6 的对应行） |
   | `overview` | 5#1、20#1、97#1（状态）；10#2（负责） | 5#1、20#1：S2；97#1：S1（各项目的阶段状态与计划）；10#2：O1（krepi 的目标全集）。另有 51#1“算法模块先作为 CAS 仓库内部模块”（触发词之外，不计入 76 句）：写明 CAS 由 kalyx 承担，同 O3 |
   | `pi5-network-boot` | 3#2、122#1（状态）；120#1、122#3、131#1、131#2、149#1、151#1（负责） | 只在仍为 `legacy` 时改（决策 9）：3#2、122#1：S2；其余：O5（承接者为 kyto 的实验台工具） |
   | `pi5-relay-control` | 3#2（状态）；37#1、126#2（负责） | 只在仍为 `legacy` 时改：3#2：S2；37#1、126#2：O5 |
   | `runtime-integration` | 3#2、7#2、13#2、15#3、44#2（负责） | 只在仍为 `legacy` 时改：3#2：O1（krepi 目标全集 0.4、0.8 的 Python 与 Lean 各行）；7#2、13#2、15#3：O2；44#2：O3 |
   | `standard-library-support` | 3#5（状态）；3#3、39#2、45#3–51#3、59#3、61#3、62#3、68#1、72#3–77#3、79#1、89#2、99#3、127#1（负责） | 3#5：S1（krepi 0.1 阶段状态）；三张表的交付格：表前一句 O2 加 O3；正文的 3#3、39#2、68#1、79#1、89#2、99#3：O2 或 O3；127#1：O1（krepi 的计划；旧 SL 编号一句照旧） |
   | `system-recovery` | 3#1（状态） | 只在仍为 `legacy` 时改：S2 加 O1（原为 system/M06/T05 的门，现由 krepi 目标全集 0.6 的两行承接） |

9. **承接后冻结的页（设计定，随本 ADR 审阅）。** 6 页中，到 `koine/0.1/C00/T03` 时承接已合并的写进冻结清单并迁入归档，正文不改：冻结并迁入归档的页整页是冻结材料，归档目录即标明历史的上下文（同 `cas-formal-verification` 的页首横幅），其中的句子不计入 `koine/0.1/C00/T03` D2；承接未合并、仍为 `legacy` 的，照决策 8 的改法改指针（`koine/0.1/C00/T03` D3）。

### legacy 的承接（D3）

10. **9 份的承接者与承接后的生命周期（规则推出：任务行 D3 与征询的答复；承接者的认定为设计定，随本 ADR 审阅）。** “冻结之前”一列是 `koine/0.1/C00/T01` 回填的值（决策 12）；路径不带锚点，节写在“承接者”一列。

    | 文件 | 承接者 | 承接状态 | 冻结之前 | 承接后 | 交出 |
    | --- | --- | --- | --- | --- | --- |
    | `archive/docs/architecture/multicore.md` | 实现约束：krepi `docs/architecture.md` 的 Multicore by design 一节与 `docs/conventions/smp.md`；验收规则：[krepi 目标全集](../../plans/krepi-target-scope.md) 的 CAP-23 一行与 0.4–0.6 的并行作业、长时压力与多核收益各行 | 待 krepi 确认：6 条实现约束中 5 条在 krepi 两页有对应，第 6 条（数学核心运行时无关、浮点归约策略）在 `interfaces` 第 44 行与 `cas-system-codesign` 第 49 行；4 条验收规则在上述各行 | `legacy`；`successor`：`krepi:docs/architecture.md`、`krepi:docs/conventions/smp.md`、`plans/krepi-target-scope.md` | krepi 确认覆盖之后 `frozen` | DD-23 交 krepi |
    | `docs/architecture/runtime-integration.md` | 平台适配层的七类边界与必需验收门：krepi 的 `application-services` 域（`docs/domains/README.md` 已列，域页未写）；验收：[krepi 目标全集 0.4](../../plans/krepi-target-v0.4.md) 与 [0.8](../../plans/krepi-target-v0.8.md) 的 Python 与 Lean 各行；Lean/Lake 工作台一侧：`krino@91e00a4:docs/scope.md`（krino 未立项，没有线） | 未合并：域页不存在；两页目标全集仍以本页的“平台适配层”为定义 | `legacy`；`successor`：krepi 的发现编号（未登记时 DD-24）、`plans/krepi-target-v0.4.md`、`plans/krepi-target-v0.8.md`、`krino:docs/scope.md` | krepi 的域页合并之后 `frozen` | DD-24 交 krepi |
    | `archive/docs/architecture/system-recovery.md` | [krepi 目标全集 0.6](../../plans/krepi-target-v0.6.md) 的“存储栈”与“电源、热与生命周期设备”两行（ADR-0052 决策 48 的 B2-37 与 B2-29） | 已合并；两行仍以不钉住提交的链接把本页当依据（DD-19） | `legacy`；`successor`：`plans/krepi-target-v0.6.md` | 两处依据链接按 DD-19 处理之后 `frozen` | 不交实现仓库 |
    | `docs/architecture/pi5-network-boot.md` | kyto 的实验台工具：`docs/bench/` 的 `requirements.md`、`contract.md`、`formats.md` 与 `tools/`；实验台的地址与目录在私有的 ktema 实例配置 | 部分：运行时的发布与判定已在 kyto；“Mac 服务安装与检查”“第一次配置 EEPROM”“故障与维修”三节没有对应，kyto 0.1 答复写进 `docs/bench/` | `legacy`；`successor`：`kyto:docs/bench/requirements.md`、`kyto:docs/bench/contract.md`、`kyto:docs/bench/formats.md`、kyto 的发现编号（未登记时 DD-25） | kyto 合并之后 `frozen` | DD-25 交 kyto |
    | `docs/architecture/pi5-relay-control.md` | kyto `docs/bench/formats.md` 的 `power` 驱动 `lcus-1` 与 `docs/scope.md` 的 Rules every bench follows 一节 | 部分：命令帧与断电确认已在 kyto；“接线与电气边界”“区分两个 USB 串口”两节没有对应，kyto 0.1 答复写进 `docs/bench/` | `legacy`；`successor`：`kyto:docs/bench/formats.md`、`kyto:docs/scope.md`、kyto 的发现编号（未登记时 DD-25） | 同上 | DD-25 交 kyto |
    | `docs/governance/linear.md` | OD-K05 选停用：[跟踪约定](../governance/tracking.md) 写停用的一句；选恢复同步：本页不是 `legacy`，由恢复同步的任务按 krepi 改写 | 未定：OD-K05 是 krepi 0.1 的待负责人决定 | 不写 `lifecycle`（默认 `active`）：`legacy` 必须有承接者，OD-K05 之前没有 | 停用：`frozen`；恢复：`active` | 不交实现仓库（决策 14） |
    | `archive/docs/research/embassy-runtime.md` | [接口清单](../architecture/interfaces.md) 第 44 行（数学核心不依赖特定执行器）；[kyto 键盘研究](../research/kyto-target/k-keyboard.md) 已以 `路径:行` 引用本页第 11 行 | 已合并 | `legacy`；`successor`：`docs/architecture/interfaces.md`、`docs/research/kyto-target/k-keyboard.md` | `repositories.md` 第 54 行按 DD-19 处理之后 `frozen` | 不交实现仓库 |
    | `archive/docs/research/kernel-research-2026-10.md` | `docs/research/krepi-target/` 的 8 份域研究，以 `casxi-build@d09ad4e:` 钉住的引文引用本页 12 处（ADR-0052 决策 21） | 已合并 | `legacy`；`successor`：`docs/research/krepi-target/` 下的 `fv-formal-scope-methods.md`、`ki-ipc-waits-threads.md`、`km-memory-vm.md`、`ko-objects-capabilities.md`、`kp-smp-concurrency.md`、`ks-scheduling-time.md`、`nw-network-tls-companion.md` 与 `sl-security-lifecycle.md` | 根 README 第 24 行与 `microkernel` 的“研究依据”一节按 DD-19、DD-22 处理之后 `frozen` | 不交实现仓库 |
    | `archive/docs/research/kernel-experiments-2026-10.md` | 同上中的 `kp-smp-concurrency` 与 `ks-scheduling-time`（5 处） | 已合并 | `legacy`；`successor`：同一目录下的 `kp-smp-concurrency.md` 与 `ks-scheduling-time.md` | 与上一份互链，同批 `frozen` | 不交实现仓库 |

11. **`cas-formal-verification` 冻结之前（设计定，随本 ADR 审阅；批 1 独立审查第 4 节第 7 项）。** 它同样承接后冻结，承接已合并；`koine/0.1/C00/T01`（推进队列第 14 位）回填在 `koine/0.1/C00/T03`（第 16 位）之前，所以冻结之前写 `lifecycle: legacy`，`successor` 为 `kalyx:docs/formal-verification.md` 与 `plans/kalyx.md`，与决策 10 的已合并各份相同。
12. **`successor` 的取值（规则推出：ADR-0057 决策 4；对方未登记时写 koine 的 DD 为设计定，随本 ADR 审阅）。** 回填时取当时的值：承接方已有文件的写文件；承接方在实现仓库、还没有文件的写对方发现登记中的编号，对方还没有登记时写交出它的 koine DD，对方登记之后改写。写法写进 [文档类别与生命周期](../governance/documents.md#架构页与-legacy-文档的处置)。
13. **交出的 DD（规则推出：项目边界与任务行 D3）。** 本 PR 在 [发现登记](../../progress/projects/koine-0.1.md#发现登记) 登记四条：DD-22（koine 两页独有的内容）、DD-23（`multicore`）、DD-24（`runtime-integration`）交 krepi，DD-25（两份 pi5 页没有对应的五节）交 kyto。“建议归属”写接收的项目与告知；它们只点名项目、不点名对方的任务，承接任务列写“—”（ADR-0056 决策 9）。对方接收时在自己的发现登记中另登一条，koine 的这一条记 TRANSFERRED；对方拒绝又没有别的承接者时，该份的写法交负责人（OD-D），`koine/0.1/C00/T03` 按其 D3 保留该页。
14. **`linear` 等 OD-K05（规则推出：任务行 D3 与 krepi 0.1 的待负责人决定）。** 本任务不处理 OD-K05；`koine/0.1/C00/T03` 按其 D3 保留，注明所等的对象。
15. **现行引用（规则推出：`koine/0.1/C00/T03` 的任务行与 DD-19）。** 架构页之间的引用随处置由 `koine/0.1/C00/T03` D1 改；AGENTS 与 CONTRIBUTING 中的说法由其 D6 改；其余 12 处按 DD-19 由该任务处理。krepi 目标全集中以 legacy 页为依据的 4 处：0.4、0.8 两处在 krepi 的域页合并之后改依据，属 krepi，随 DD-24 告知；0.6 的两处在 `system-recovery` 冻结时照 DD-19 处理，改指 krepi 自己的文档同样属 krepi。

### CONTRIBUTING 的一行（D4）

16. **信息归属表的新行（规则推出：OD-D08 的回答取提案候选 1 的写法；`docs/features/` 与指向规则页为设计定，随本 ADR 审阅）。** [信息归属](../../CONTRIBUTING.md#文档信息归属) 表在“技术语义、约束与验收方法”之后加“实现仓库的架构与形式化文档”一行：唯一维护位置是各实现仓库的 `docs/architecture.md`、`docs/formal-verification.md` 与组件、功能文档（kyto 为 `docs/scope.md` 与 `docs/bench/`），内核以 krepi 的这两页为准；koine 的 `docs/architecture/` 只写跨项目契约与索引，以 `仓库@提交:路径#节` 引用实现仓库的节，不复制其技术正文，实现仓库的文档不提及也不链接 koine。原文以 CONTRIBUTING 为准。相邻一行的“`docs/architecture/` 对应专题”与 AGENTS 中涉及这些页的其余说法由 `koine/0.1/C00/T03` D6 同步改（规则推出：其任务行）。

### 规则页、征询与告知（D5）

17. **落点（设计定，随本 ADR 审阅）。** 处置的一般规则（三种处置的含义、索引的写法、`legacy` 到冻结的步骤与 `successor` 的取值）写进 [文档类别与生命周期](../governance/documents.md) 生命周期一节的“架构页与 legacy 文档的处置”一小节，该页的 `active`、`legacy` 两行与冻结清单的导言改指本 ADR；信息归属写进 CONTRIBUTING；不另设第三处，[文档元数据](../governance/metadata.md) 不改（它写的“架构页的 `legacy` 与承接者由处置表定”照旧成立）。比较提案原写“规则页不改”，本条改为一般规则进规则页，逐页的处置与改法只在本 ADR。本 PR 不增改元数据的种类、键或枚举，不需要维护记录。
18. **征询与告知（规则推出：共用判据 DA）。** 送审前把 D2、D3 的写法发给 krepi、kalyx、kosmo、kyto 四线会话：kosmo、kyto 与 kalyx 0.2 的旧会话无异议，kosmo 的两处措辞采纳在决策 4，kyto 接收 DD-25 的五节；krepi 与 kalyx 现任会话在另一账号，答复经负责人转交。答复写入关闭记录，收齐之前本 PR 不合并；合并前告知受影响的线：krepi 0.1（两页、DD-22–DD-24 与目标全集的依据）、kalyx 0.2、kosmo 0.1、kyto 0.1（分界与 DD-25）。本任务的 PR 都不改架构页正文。

## 不采纳的方案

- **OD-D08 的另两项。** “以 koine 为准”：要 krepi 改计划中把目标规则写进自己两页的任务行与文档范围，公开仓库读不到权威，改完之前两处同步维护照旧。“分层”：每节要判定层次，边界随以后的 ADR 漂移，KFV 门与 krepi 的门运行仍分两处（提案 [内核的家](../proposals/koine-architecture-split.md#内核的家d2)）。
- **索引不留 KFV 编号。** ADR-0014、ADR-0023 与跟踪约定以编号引用，删去之后这些引用无处可读（决策 2）。
- **承接之前不改为索引，或改为索引而不钉旧版。** 前者让两个家维持到 krepi 承接为止；后者在承接之前丢失独有的内容（决策 2）。
- **`cas-formal-verification` 冻结之前保持默认的 `active`。** 回填先于冻结，`active` 会把它标成一处之家，而它的横幅写明不再修改（决策 11）。
- **`system-recovery` 交 krepi 的 DD。** 仍有效的句子已由 krepi 目标全集 0.6 承接（B2-37、B2-29），只剩两处依据链接，由 DD-19 处理（决策 10、15）。
- **`embassy-runtime` 保留为 `reference`；`linear` 直接冻结。** 前者让一份 System 时期的一次性研究继续被 `repositories.md` 当作 CAS 的参考；后者在 OD-K05 未答时替 krepi 作了停用的决定。
- **指针的改法与处置表写进规则页。** 它们只用于开工提交上的这 15 页，是一次性的决定；规则页只写以后仍适用的一般规则（决策 17）。

## 未改变的事项

- 架构页与 legacy 文件的正文（`koine/0.1/C00/T03`）；冻结清单本身（`koine/0.1/C00/T03` 按本 ADR 加入）；`lifecycle` 与 `successor` 的回填（`koine/0.1/C00/T01`）；生命周期与 `successor` 的规则本身（ADR-0055、ADR-0057）。
- 实现仓库的文档、各项目的计划行与 krepi 目标全集的依据（不属于 koine（项目边界），交出的只是 DD）；实现仓库是否、何时承接。
- OD-K05；DD-19 的处置（`koine/0.1/C00/T03`）；AGENTS 与 CONTRIBUTING 中其余涉及这些页的说法（其 D6）；实现仓库文档规范（目标全集 0.3 的 E01）。
- ADR-0005、ADR-0006、ADR-0008 的正文；ADR-0014、ADR-0023、ADR-0051 等以编号或节引用这两页的 ADR：编号与节在索引或钉住的旧版中照旧可读，不改读法。

## 后果与取舍

代价：

- 承接合并之前，索引以钉住的旧版指向 krepi 未承接的节，读者要读旧版；krepi 不承接或迟迟不处置时，旧版一直是这些内容唯一的去处。
- 中文读者改读 krepi 的英文页；koine 中写内核规则的 ADR 不再直接改同一仓库的页，由 krepi 的任务落实。
- krepi 与 kyto 各有承接的工作（DD-22–DD-25）；`koine/0.1/C00/T03` 关闭时，承接未合并的页仍为 `legacy`、要登记所等的对象。

收益：

- 内核的目标架构与形式化组织只有一个家，一项决定只改一处；公开仓库自成一体，krepi 的读者看得到权威。
- koine 的 `docs/architecture/` 收为跨项目契约与索引，信息归属表第一次写明实现仓库文档的位置。
- 76 句指针的改法与 9 份的承接者都写到逐句、逐份，`koine/0.1/C00/T03` 按表执行。

## 复核条件

- 承接方拒绝 DD-22–DD-25 中的一条又没有别的承接者，或一个版本之内没有处置时。
- 内核规则又同时写进 koine 的索引之外与 krepi 的两页时。
- kamp、krino、kyklo 立项，或新建实现仓库时（决策 5）。
- 外部文档那一版（目标全集 0.3 的 E01）改写实现仓库文档规范时。

复核结论写入新的 ADR，不追改本 ADR。

## 执行与证据

本 ADR 随 `koine/0.1/G00/T03` 批 2 的 PR 合入（该任务的最后一批，D1–D5），同一 PR 中：[CONTRIBUTING](../../CONTRIBUTING.md#文档信息归属) 的一行；[文档类别与生命周期](../governance/documents.md#架构页与-legacy-文档的处置) 的一小节与三处改指；ADR-0005、ADR-0006、ADR-0008 的“后续变更”注记；比较提案改为 `decided`；[关闭记录](../../progress/history/koine/2026-11-19-g00-t03-close.md) 与状态页（OD-D08 移入“已决定”，DD-22–DD-25）。计入任务预算的 1 批（≤2 批，用 2）。按共用判据 DA，送审前征询四线会话，由 1 个未参与编写的代理审查，经负责人批准后合并；征询、告知、审查与批准写入关闭记录。合入之后：`koine/0.1/C00/T03` 按决策 2、6–9 与 15 改写，承接方合并之后按决策 10、11 冻结（冻结清单的依据写本 ADR 的决策号）；`koine/0.1/C00/T01` 按决策 10–12 回填 `lifecycle` 与 `successor`；krepi 与 kyto 处置 DD-22–DD-25。
