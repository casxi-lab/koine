---
kind: proposal
status: decided
task: koine/0.1/G00/T03
batch: 1
criteria: [D1, D2, D3, D4]
decided_by: [ADR-0058]
---

# koine 架构页与实现仓库文档的分工：比较提案

- **性质**：`koine/0.1/G00/T03` 批 1 的比较提案（[koine 交付计划](../../plans/koine.md#任务行与执行) 的“决策任务”一条），覆盖判据 D1–D4 的候选与证据。D2 中内核目标架构的家交负责人选择（OD-D08，见 [待负责人决定](#待负责人决定)），回答写进批 2 的 ADR；其余取舍是起草时定的设计，随 ADR 审阅，负责人可以逐条否决。本提案不是决定，推荐项是起草建议；它不改语料与实现仓库，不增加任何任务的交付物或判据（TS-01）。
- **决定**：负责人 2026-11-19 的回答与采纳见 [ADR-0058](../decisions/0058-koine-architecture-split.md)，一般规则在 [文档类别与生命周期](../governance/documents.md#架构页与-legacy-文档的处置)，信息归属的新行在 [CONTRIBUTING](../../CONTRIBUTING.md#文档信息归属)；OD-D08 取第 1 项“以 krepi 为准，koine 两页改为索引”，是推荐项，处置表、指针的改法与 legacy 的承接照下文候选 1 的写法定稿。与下文不同的是：kosmo 一行的实现仓库页加 `docs/features/`，koine 一格写作“IF-23、IF-24 等 ui 参与的行”（kosmo 0.1 的征询答复）；`interfaces` 的 8 格取表前一句的写法；两份 pi5 页没有对应的五节由 kyto 写进 `docs/bench/`（kyto 0.1 的答复）；交出的是 DD-22–DD-25，三条交 krepi（候选 1 的一条、`multicore` 与 `runtime-integration`），一条交 kyto；`cas-formal-verification` 冻结之前同样为 `legacy`，`linear` 在 OD-K05 之前不写 `lifecycle`；处置的一般规则写进规则页，不再是“规则页不改”。下文照批 1 原样保留。
- **判据与分母**：任务行见 [0.1 阶段计划](../../plans/koine-0.1.md#koine01g00-文档模型决策)；细化与分母见 [开工记录](../../progress/history/koine/2026-11-19-g00-t03-start.md)：D1 为 `docs/architecture/` 下的 15 页（其中 11 页有 76 句把当前状态或负责者指向 System 或 CAS），D3 为任务行点名的 9 份。
- **基线**：koine main@`662966db`；实现仓库只读，钉在 krepi `1e664ce`、kalyx `146cb00`、kosmo `1079b26`、kyto `2ae223e`、krino `91e00a4`。下文页、句、链接与提交的计数由项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-01/g00-t03/draft/g00t03_draft.py` 在这些提交上算出（只用标准库，从 git 读，不读工作区），输出在 `koine-01/g00-t03/out/`；计划任务行的计数由独立审查的 `koine-01/g00-t03/review/r2/scripts/plan_rows.py` 算出（逐行清单在 `review/r2/out/662966db/plan-rows.tsv`），ADR 与研究中的引用数是开工提交上的 `git grep` 计数；逐文件的推断取自阶段 0 盘点的 `survey-research-architecture.md` 第 3、4 节与其逐文件表（casxi-build `a569d1b`）。下文“第 n 行”“n#k”指 `662966db` 上该页的第 n 行（第 k 句或第 k 格）。
- **用语**：“实现仓库的文档”指 krepi、kalyx、kosmo、kyto 的 `docs/` 与 README；“跨项目契约”指约束两个以上项目、或登记为 IF 接口的技术语义与验收；“承接”指仍有效的规则或事实在承接者处有了一处之家；三种处置照任务行 D1，legacy 等生命周期状态的含义照 [文档类别与生命周期](../governance/documents.md#生命周期)。

## 现状

- **两个家。** 内核的目标架构与形式化组织同时写在两处，CONTRIBUTING 的 [信息归属](../../CONTRIBUTING.md#文档信息归属) 只写了 koine 一处（“技术语义、约束与验收方法”在 `docs/architecture/` 对应专题），没有实现仓库文档的行：

  | 主题 | koine 页 | 实现仓库的页 |
  | --- | --- | --- |
  | 内核目标架构 | [微内核架构](../architecture/microkernel.md)：34,345 字节，11 节，12 次提交（2026-11-03 起 10 次，其中 8 次随 krepi、kosmo、kyto 的 ADR，另 2 次是重新立项与 `koine/0.1/C00/T00` 的路径改动） | `krepi@1e664ce:docs/architecture.md`：102,000 字节，18 节，31 次提交；导言写“describes the target architecture of krepi” |
  | 形式化组织 | [内核形式化验证契约](../architecture/kernel-formal-verification.md)：36,758 字节，11 节，15 次提交（2026-11-03 起 13 次，都随 krepi 等项目的 ADR、计划变更与立项）；定义 KFV-01–06 | `krepi@1e664ce:docs/formal-verification.md`：251,999 字节，18 节，62 次提交；KFV 编号 0 处 |

- **计划写进实现仓库。** 各阶段计划的任务行把规则与门的事实写进实现仓库自己的 `docs/architecture.md` 或 `docs/formal-verification.md`（任务行点名其一即计）：krepi 0.1 有 21 行，其中 `krepi/0.1/F01/T01`–`krepi/0.1/F01/T05` 5 行写明“ADR 定下的规则写入 krepi `docs/architecture.md` 的对应条目”，`krepi/0.1/V00/T00` 等把门的事实写进 `docs/formal-verification.md`；kosmo 0.1 有 6 行，其中 4 行写明规则写进 kosmo 的 `docs/architecture.md`；kalyx 0.2 有 19 行（如 `kalyx/0.2/F00/T01` 的交付物“kalyx 的 `docs/architecture.md`（规则）”）；kyto 0.1 没有。`krepi/0.1/F01/T01` 的 D5 同时要在同一提交改写 koine `microkernel.md` 的内核栈说明，D6 再把规则写进 krepi 的 `docs/architecture.md`：一项决定改两处。
- **已有的漂移。** `plans/krepi-target-v0.2.md` 第 46 行记下 `microkernel.md` 第 108 行的 IPC 快速路径与 krepi 组件契约的写法不一致、“几处文字先统一”（ADR-0052 决策 48 的 B2-27）。盘点第 4 节抽查没有发现事实矛盾，不一致都是指针过时。
- **公开仓库。** krepi、kalyx、kosmo、kyto 公开（[接口清单](../architecture/interfaces.md#尚待决策) 的“远程托管与许可”一行），写进公开仓库的文字不提及也不链接 koine（[koine 交付计划](../../plans/koine.md#跨项目关系)）：实现仓库的读者看不到 koine 页，koine 页可以用 `仓库@提交:路径` 引实现仓库。
- **过时的指针。** 15 页中 11 页有 76 句把当前状态或负责者指向 System 或 CAS（状态 15、负责 61）；`hardware-platform` 与 `kernel-formal-verification` 的相关句都已标明历史，`cas-formal-verification` 的页首横幅标明全页只用于阅读冻结前的记录，`formula-conversion` 没有这类句子。逐页的改法见 [指针的改法](#指针的改法)。

## 内核的家（D2）

三个候选都只定“哪处为准”与 koine 两页的处置；不改任何实现仓库，实现仓库要承接的内容按 [项目边界](../../plans/koine.md#项目边界) 以 koine 的 DD 交该项目。

### 候选 1：以 krepi 为准（推荐）

krepi 的 `docs/architecture.md` 与 `docs/formal-verification.md` 是内核目标架构与形式化组织的一处之家；koine 两页改为索引，只留跨项目的分工（各保护域由哪个项目承担）、相关 ADR，以及以 `krepi@提交:路径#节` 写的指向。

- **证据**：krepi 的计划已按这一处写（见 [现状](#现状) 的“计划写进实现仓库”）；krepi 的页更全（`microkernel.md` 11 节中 8 节在 krepi 有对应的节：保护域、内核对象、启动、IPC、调度、地址空间与设备、存储、诊断与可信边界；没有的 3 节是“GUI 与真实运行时”“性能与故障验收”“研究依据”）；公开仓库读不到 koine，koine 为准时 krepi 的读者看不到权威；两处同步维护已出现漂移。
- **代价**：koine 两页独有的内容先交 krepi 承接（交 krepi 的 DD，批 2 登记）：`microkernel.md` 的上述 3 节；`kernel-formal-verification.md` 的 KFV-01–06 通用验收门（ADR-0014、ADR-0023 与 [跟踪约定](../governance/tracking.md) 引用这些编号）、“实际代码的推进顺序”“SMP 的证明与实施交接”两节，以及“证明的校验阶梯”“组合规范中的关键约束”“构建与变更纪律”中 krepi 没有对应的部分。承接合并之前，索引以 `koine@662966db:` 钉住的旧版指向未承接的节，`koine/0.1/C00/T03` 照常改为索引，不丢内容。中文读者改读英文页；ADR-0005、ADR-0008 指定的契约之家随之改读（见 [ADR 的落点与关系](#adr-的落点与关系)）。

### 候选 2：以 koine 为准

koine 两页仍是一处之家，krepi 两页只写已实现的设计与本仓库的组织。

- **证据**：AGENTS 第 13 行与 ADR-0005、ADR-0008 现在都把 koine 两页当契约；ADR 的决定直接写进同一仓库的页，中文可读。
- **代价**：要 krepi 不再把目标规则写进自己的两页，即改 krepi 计划中这样写的任务行（如 `krepi/0.1/F01/T01`–`krepi/0.1/F01/T05`）与 krepi 文档的范围，属于 krepi（koine 只登记 DD）；krepi 公开页不能引用权威，读者要两仓对照；在 krepi 改完之前，两处同步维护照旧。

### 候选 3：分层

koine 两页只写跨项目的约束与验收：保护域与职责的分工、GUI 与真实运行时、性能与故障验收、KFV-01–06 与形式化的最终目标与范围；内核的技术设计与证明的组织以 krepi 两页为准，koine 页中与之重叠的节改为指向 krepi 的链接。

- **证据**：koine 页中跨项目的内容（kosmo 显示服务器与 krepi 设备服务的分工，ADR-0051 引用 `microkernel.md` 16 处）与 krepi 计划写进 krepi 页的内核规则可以按节分开。
- **代价**：每一节要判定属哪一层，边界随以后的 ADR 漂移；同一页一部分是一处之家、一部分是索引，`koine/0.1/C00/T03` 的 D1 要按节读“改为索引”；KFV 门与 krepi 的门运行仍分在两处。

### kalyx、kosmo、kyto 的分界

三个仓库的页与 koine 对应页本来就分属“本仓库的设计”与“跨项目契约”，三个候选下相同（设计定，随 ADR 审阅）：

| 项目 | 实现仓库的页（为准的内容） | koine 的对应页（为准的内容） | 依据 |
| --- | --- | --- | --- |
| kalyx | `docs/architecture.md`（组件与验证等级、项表示、系数域、Context API、错误种类）、`docs/formal-verification.md`、`docs/semantics.md`、组件的 `contract.md` | [协同设计](../architecture/cas-system-codesign.md)：CAS 负载对内核、标准库、服务与 UI 的要求（IF-02、IF-21）；[CAS 形式化验证契约](../../archive/docs/architecture/cas-formal-verification.md) 冻结 | CONTRIBUTING 已写 CAS 组件语义以 kalyx 的 `contract.md` 为准；kalyx 的 `docs/architecture.md` 不写内核与标准库的要求（9 节都是库内设计） |
| kosmo | `docs/architecture.md`（编辑结构、版本、宿主作业层、框架、渲染、显示栈）、`docs/scope.md`、`docs/requirements/display-and-devices.md` | [应用平台](../architecture/application-platform.md)：应用模型、统一作业契约与 GUI 接入；[IF-03 公式转换约定](../architecture/formula-conversion.md)；[接口清单](../architecture/interfaces.md) 的 IF-23、IF-24 | `formula-conversion.md` 页首已写两方规则各在自己的仓库，本页只写分界；kosmo 的宿主作业层是 kosmo 一侧的实现 |
| kyto | 没有 `docs/architecture.md`；`docs/scope.md`（目标范围与规则）、`docs/bench/` 的需求、契约与格式（实验台工具） | [Pi 5 与 CM5 平台契约](../architecture/hardware-platform.md)：krepi 与 kyto 共用的板级约束，CM5 一节为一处之家；两份 pi5 页冻结 | ADR-0041 决策 42 定 CM5 一节为一处之家；kyto 的 `docs/scope.md` 不写 CM5 的细节 |

## 处置表（D1）

15 页每页一行。“入链”是开工提交上指向该页的 Markdown 链接，分现行页（不含计划、ADR、提案、历史与归档）、计划与 ADR；“指针”是把当前状态或负责者指向 System 或 CAS 的句数。

| 页 | 处置（候选 1） | 理由与证据 | 候选 2、3 |
| --- | --- | --- | --- |
| `application-platform` | 保留为一处之家 | 跨项目：krepi 的服务与 kosmo 的应用、GUI 接入共用的应用与作业契约（盘点 2.3 节：krepi、kosmo）；kosmo 的页只写 kosmo 一侧，krepi 的 runtime-sdk 不含应用模型；入链 5、2、5；指针 4 句 | 同 |
| `cas-formal-verification` | 承接后冻结（承接已合并） | 页首横幅：只适用于冻结的 casxi-cas、正文不再修改、kalyx 不沿用；横幅点名的承接者 `kalyx@146cb00:docs/formal-verification.md` 与 [kalyx 验证分级](../../plans/kalyx.md#验证分级) 都已存在；候选句 97 句都是历史；入链 1、1、5，归档 40 | 同 |
| `cas-system-codesign` | 保留为一处之家 | 跨项目：CAS 负载对 krepi 的要求（IF-02、IF-21）；kalyx 的页只写库内设计，`resource-profile.md` 只是主机测量；入链 10、4、2；指针 12 句；另有第 130 行以不钉住提交的链接把归档的 CAS 研究当依据（`koine/0.1/A02/T00` D4 的诊断） | 同 |
| `formula-conversion` | 保留为一处之家 | IF-03 约定，页首写明分界，kalyx 会签；没有指向 System 或 CAS 的句子 | 同 |
| `hardware-platform` | 保留为一处之家 | ADR-0041 决策 42 定 CM5 一节为一处之家；krepi 与 kyto 共用；入链 132（多为目标研究）、14、7；2 句都已标明历史 | 同 |
| `interfaces` | 保留为一处之家 | 接口索引（信息归属：接口页做索引）；入链 12、12、14；首表的编号由第 7 行声明为归档编号，“尚待决策”一表有 8 格负责指向 System | 同 |
| `kernel-formal-verification` | 改为索引 | 见候选 1；入链 12、8、6；没有指针（相关 6 句中 4 句标明历史，2 句是技术说法） | 2：保留；3：保留，收窄为最终目标、范围与 KFV 门，其余节索引化 |
| `microkernel` | 改为索引 | 见候选 1；入链 13、1、8；指针 5 句 | 2：保留；3：保留，收窄为保护域分工、GUI 与真实运行时、性能与故障验收，其余节索引化 |
| `multicore` | 承接后冻结 | 见 D3 | 同 |
| `overview` | 保留为一处之家 | 跨项目的总图（软件分工、电子与机械边界），根 README“理解设计”的入口；各实现仓库的 README 与 `docs/scope.md` 只写本仓库；指针 4 句 | 同 |
| `pi5-network-boot` | 承接后冻结 | 见 D3 | 同 |
| `pi5-relay-control` | 承接后冻结 | 见 D3 | 同 |
| `runtime-integration` | 承接后冻结 | 见 D3 | 同 |
| `standard-library-support` | 保留为一处之家 | CAP-22 的平台承诺与验收：提供方 krepi，消费方是 kalyx、kosmo、kamp、krino 等应用项目；krepi 的 `docs/domains/runtime-sdk/README.md` 写 Rust std、C/C++、Go 与 sysroot 的设计，兼容层与应用服务的域页尚未写；组件设计以 krepi 为准，本页不复述；入链 10、1、4；指针 24 句 | 同 |
| `system-recovery` | 承接后冻结 | 见 D3 | 同 |

候选 1 下保留 7 页、改为索引 2 页、承接后冻结 6 页；候选 2、3 下保留 9 页、冻结 6 页。

### 指针的改法

`koine/0.1/C00/T03` D2 要求下列 11 页中这样的句子为 0。改法只动指针，不动约束与技术陈述（其 D4）；规则照页内已有的写法：

- **S1**：状态指向冻结记录、事实有现行记录的，改为链接现行负责项目的阶段状态页或计划，不复制状态（照 `kernel-formal-verification` 第 3 行“实际完成范围只读 0.1 阶段状态”）。
- **S2**：事实只在冻结记录中（Pi 5 的实物配置、旧树的现状、部署与收据），照 `hardware-platform` 第 3 行写明记录在已冻结的 System 项目、不再更新。
- **O1**：负责者在 koine 的计划中有现行落点的，照 `hardware-platform` 第 3 行写“原由 …，现由 …”，“现由”只写计划中已有的落点。
- **O2**：编号作为负责者、计划中查不到现行落点的，编号前加“原”（照 `interfaces` 第 74 行），或在表前一句声明“本表的 system/… 编号是归档编号，只说明来源”（照 `interfaces` 第 7 行）；约束本身的文字不动。
- **O3**：system 或 System 作为一方的，在页首或表前一句声明“system 由 krepi 承担”（照 `interfaces` 第 7 行、`application-platform` 第 11 行的“system（krepi）”）。
- **O4**：规则之家指向冻结的 casxi-cas 的，照 ADR-0024 决策 14 写明冻结的 casxi-cas 只作输入。
- **O5**：工具或环境指向冻结的 casxi-system 的，写明它冻结在 `legacy/2026-11-03`，现行的工具见承接者；只用于承接之前仍为 legacy 的页。

| 页 | 句（判定） | 改法 |
| --- | --- | --- |
| `application-platform` | 3#4、127#1（状态）；87#2（状态）；49#4（负责） | 3#4、127#1：S1，实现顺序与验收门改指 krepi、kosmo 的目标全集；87#2：S2；49#4：O2（“原 system/M05/T09”） |
| `cas-system-codesign` | 3#2（状态）、65#2（状态）；3#1、124#1；5#3、61#5、70#1、71#1、72#1、74#1、99#1；61#4（负责） | 3#2：S1；65#2：S2；3#1、124#1：O1（krepi、kalyx 的目标全集）；5#3、99#1：O3；61#5、70#1、71#1、72#1、74#1：O3 加 O2（System 一方与 cas/0.5、system/… 编号）；61#4：O4；另有 61#1（判为“其他”，技术描述）在未标明历史的上下文中写 `cas/0.5/F06`，`koine/0.1/C00/T03` D2 后半要求编号只在标明历史的上下文中，照 O4 写明它是冻结的 casxi-cas 的路径 |
| `interfaces` | “尚待决策”一表 63#3、64#2、64#3、68#3、73#3、75#3、76#2、77#3（负责） | O2：逐格加“原”，或把第 7 行的声明扩到这一表；同格已写 krepi 落点的（73#3）只加“原” |
| `microkernel` | 3#4（状态）；102#1、102#2、190#3、197#2（负责） | 候选 1 下改为索引，不逐句改；候选 2、3：3#4 S1（krepi 0.1 阶段状态），其余 O2 |
| `multicore` | 25#1（状态）；3#2（负责） | 冻结前仍为 legacy 时：25#1 S1；3#2 O1（krepi 目标全集的 CAP-23 一行与 0.4–0.6 的对应行） |
| `overview` | 5#1、20#1、97#1（状态）；10#2（负责） | 5#1、20#1：S2；97#1：S1（各项目的阶段状态与计划）；10#2：O1（krepi 的目标全集） |
| `pi5-network-boot` | 3#2、122#1（状态）；120#1、122#3、131#1、131#2、149#1、151#1（负责） | 冻结前：3#2、122#1 S2；其余 O5（承接者为 kyto 的实验台工具） |
| `pi5-relay-control` | 3#2（状态）；37#1、126#2（负责） | 冻结前：3#2 S2；37#1、126#2 O5 |
| `runtime-integration` | 3#2、7#2、13#2、15#3、44#2（负责） | 冻结前：3#2 O1（krepi 目标全集 0.4、0.8 的 Python 与 Lean 各行）；7#2、13#2、15#3 O2；44#2 O3 |
| `standard-library-support` | 3#5（状态）；3#3、39#2、45#3–51#3、59#3、61#3、62#3、68#1、72#3–77#3、79#1、89#2、99#3、127#1（负责） | 3#5：S1（krepi 0.1 阶段状态）；三张表的交付格：表前一句 O2 加 O3；正文的 3#3、39#2、68#1、79#1、89#2、99#3：O2 或 O3；127#1：O1（krepi 的计划；旧 SL 编号一句照旧） |
| `system-recovery` | 3#1（状态） | 冻结前：S2 加 O1（原为 system/M06/T05 的门，现由 krepi 目标全集 0.6 的两行承接） |

逐句的原文、判定与说明在工件目录 `out/pointers.tsv`；批 2 把本表写进 ADR，逐句的清单随 `koine/0.1/C00/T03` 的开工记录冻结。

## legacy 的承接（D3）

“现行引用”只列不移动的现行页；架构页之间的引用由 `koine/0.1/C00/T03` D1 随处置改，AGENTS 与 CONTRIBUTING 的由其 D6 改，其余的登记为 DD-19。ADR、提案与历史中的链接在迁移时只改路径。

| 文件 | 承接者 | 开工提交上的承接状态 | 承接后的生命周期 | 现行引用 | 交出 |
| --- | --- | --- | --- | --- | --- |
| `multicore` | 实现约束：`krepi@1e664ce:docs/architecture.md#multicore-by-design` 与 `docs/conventions/smp.md`；验收规则：[krepi 目标全集](../../plans/krepi-target-scope.md) 的 CAP-23 一行与 `krepi-target-v0.4`–`v0.6` 的并行作业、长时压力与多核收益各行 | 待 krepi 确认；抽查：6 条实现约束中 5 条在 krepi 两页有对应（状态分类、次核入口与 BSS、发布契约、本核屏蔽 IRQ 不是跨核同步、迁移与回收等待确认），第 6 条（数学核心运行时无关、浮点归约策略）在 [接口清单](../architecture/interfaces.md) 第 44 行与 `cas-system-codesign` 第 49 行；4 条验收规则在上述各行；krepi 的 `multicore` 域页未写 | frozen | AGENTS 第 16 行；`application-platform`、`microkernel`、`overview` | 交 krepi 的 DD：确认覆盖，未覆盖的句子由 krepi 决定是否写进自己的文档；确认合并后冻结 |
| `runtime-integration` | 平台一侧：krepi 的 `application-services` 域（`docs/domains/README.md` 已列，页面未写）；验收：`krepi-target-v0.4`、`v0.8` 的 Python 与 Lean 各行；Lean/Lake 工作台一侧：`krino@91e00a4:docs/scope.md`（krino 未立项） | 未合并：域页不存在；v0.4 第 39 行与 v0.8 第 47 行仍以本页的“平台适配层”为七类边界的定义 | 承接后 frozen | DD-19（krepi 目标全集两处）；`application-platform`、`kernel-formal-verification`、`microkernel`、`overview`、`standard-library-support` | 交 krepi 的 DD：平台适配层与必需验收门写进 krepi 的域页，之后改两行的依据；krino 无线，记入同一条 |
| `system-recovery` | [krepi 目标全集 0.6](../../plans/krepi-target-v0.6.md) 的“存储栈”与“电源、热与生命周期设备”两行：第 45 行把仍有效的句子确认为 krepi 的要求（ADR-0052 决策 48 的 B2-37），第 46 行照本页的形状写出关机协议（B2-29） | 已合并；两行仍以不钉住提交的链接把本页当依据 | frozen | DD-19（v0.6 两处） | 不交实现仓库；两处依据链接按 DD-19 处理之后冻结 |
| `pi5-network-boot` | kyto 的实验台工具：`kyto@2ae223e:docs/bench/requirements.md`、`contract.md`、`formats.md`（TFTP 目录的发布、网络启动的固件标记、板描述）与 `tools/`；实验台的地址与目录在私有的 ktema 实例配置 | 部分：运行时的发布与判定已在 kyto；Mac 上 TFTP 服务的安装与检查（第 32–94 行）、首次配置 EEPROM（第 95–117 行）与故障维修一节，kyto 的文档中没有对应（`launchctl` 与 `rpi-eeprom-config` 都不出现）；发布步骤调用冻结的 casxi-system 的脚本 | frozen | DD-19（根 README 第 21 行）；`hardware-platform`、`overview`、`pi5-relay-control` | 交 kyto 的 DD：没有对应的三段由 kyto 决定写进实验台文档或声明不再需要 |
| `pi5-relay-control` | `kyto@2ae223e:docs/bench/formats.md` 的 `power` 驱动 `lcus-1`（串口、波特率、帧）与 `docs/scope.md` 的“Rules every bench follows”（断电确认不依赖继电器的回复） | 部分：命令帧与断电确认已在 kyto；“接线与电气边界”与“区分两个 USB 串口”两节抽查未见对应（kyto 的实例配置只写串口路径） | frozen | DD-19（根 README 第 21 行）；`hardware-platform`、`overview`、`pi5-network-boot` | 交 kyto 的 DD，同上 |
| `linear` | OD-K05 选停用时：[跟踪约定](../governance/tracking.md) 写停用的一句；选恢复同步时本页不是 legacy，回到 active，由恢复同步的任务按 krepi 改写 | 未定：OD-K05 是 krepi 0.1 的待负责人决定，未答 | 停用：frozen；恢复：active | AGENTS 第 23 行；DD-19（`tracking.md` 第 61 行，`progress/linear.md` 第 45、63 行） | 不交实现仓库；`koine/0.1/C00/T03` 按其 D3 保留，注明等 OD-K05 |
| `embassy-runtime` | 运行时无关：[接口清单](../architecture/interfaces.md) 第 44 行（数学核心不依赖特定执行器）；`embassy-rp` 作外设协处理器固件候选：[kyto 键盘研究](../research/kyto-target/k-keyboard.md) 已以 `路径:行` 引用本页第 11 行 | 已合并 | frozen | DD-19（`repositories.md` 第 54 行） | 不交实现仓库 |
| `kernel-research-2026-10` | `docs/research/krepi-target/` 的域研究（8 份以 `casxi-build@d09ad4e:` 钉住的引文 17 处引用这两份，ADR-0052 决策 21） | 已合并 | frozen | DD-19（根 README 第 24 行）；`microkernel` 的 [研究依据](../architecture/microkernel.md#研究依据) 一节 | 不交实现仓库 |
| `kernel-experiments-2026-10` | 同上 | 已合并 | frozen | 同上；与上一份互链，同批冻结 | 不交实现仓库 |

- **生命周期的写法**：批 2 的 ADR 写定之后，9 份在冻结之前为 `legacy`，`successor` 写上表的承接者；承接方还没有文件的，先写对方发现登记中的编号（[要人填写的字段](../governance/metadata.md#要人填写的字段)）。值由 `koine/0.1/C00/T01` 回填。
- **冻结的执行**：承接方合并之后由 `koine/0.1/C00/T03` 加入 [冻结清单](../governance/documents.md#冻结清单) 并迁入归档（ADR-0055 决策 10）；承接已合并的是 `cas-formal-verification`、`system-recovery`、`embassy-runtime` 与两份内核研究（后四份的现行引用先按 DD-19 处理），`multicore`、`runtime-integration` 与两份 pi5 页等承接，`linear` 等 OD-K05。
- **交出的方式**：交 krepi 的两条（`multicore`、`runtime-integration`）与交 kyto 的一条（两份 pi5 页），批 2 登记为 koine 的 DD，建议归属写该项目，告知该线会话；该项目接收时在自己的发现登记中另登一条，koine 的这一条记 TRANSFERRED（[项目边界](../../plans/koine.md#项目边界)）。候选 1 另有交 krepi 的一条（koine 两页独有的内容）。

## CONTRIBUTING 的一行（D4）

[信息归属](../../CONTRIBUTING.md#文档信息归属) 表在“技术语义、约束与验收方法”之后加一行。候选 1 的写法：

| 信息 | 唯一维护位置 | 其他文件怎么引用 |
| --- | --- | --- |
| 实现仓库的架构与形式化文档 | 各实现仓库的 `docs/architecture.md`、`docs/formal-verification.md` 与组件文档（kyto 为 `docs/scope.md` 与 `docs/bench/`）：本仓库组件的目标架构、设计规则与验证的组织；内核的目标架构与形式化组织以 krepi 的这两页为准 | koine 的 `docs/architecture/` 只写跨项目契约（接口、协同设计、应用与标准库平台、硬件平台与总图）与索引，以 `仓库@提交:路径#节` 引用实现仓库的节，不复制其技术正文；实现仓库的文档不提及也不链接 koine |

- **候选 2**：第 2 格改为“……本仓库已实现的设计与本仓库的组织；内核的目标架构与形式化契约以 koine 的 `microkernel.md` 与 `kernel-formal-verification.md` 为准”，第 3 格改为“koine 的架构页是目标架构的一处之家；实现仓库的页不复述目标规则”。
- **候选 3**：第 2 格的末句改为“内核的技术设计与证明组织以 krepi 的这两页为准，跨项目的约束与验收（保护域的分工、KFV 门、性能与故障验收）以 koine 的两页为准”。
- **相邻的一行**：“技术语义、约束与验收方法”一行的“`docs/architecture/` 对应专题”与新行一起读作跨项目的专题；该行与 AGENTS 中涉及这些页的其余说法由 `koine/0.1/C00/T03` D6 同步改，本任务只加一行。

## ADR 的落点与关系

- **落点**：处置表、指针的改法、内核的家与各仓库的分界、legacy 的承接写进 ADR；CONTRIBUTING 加一行；规则页不改（生命周期与冻结的规则已在 [文档类别与生命周期](../governance/documents.md)，`lifecycle` 与 `successor` 的写法已在 [文档元数据](../governance/metadata.md#要人填写的字段)）。本任务的 PR 不改架构页正文（任务行 D5）。
- **关系**：落实 [ADR-0055](../decisions/0055-koine-document-categories-lifecycle.md) 决策 6、10（哪些页转为 legacy、承接后冻结的页由本处置表定）；按 [ADR-0057](../decisions/0057-koine-document-fields.md) 决策 4 写 `lifecycle` 与 `successor`；与 [ADR-0054](../decisions/0054-koine-project.md) 决策 2（只改写法与位置）、[ADR-0041](../decisions/0041-kyto-long-term-plan.md) 决策 42（CM5 一节）一致。候选 1 下改变 [ADR-0005](../decisions/0005-rust-microkernel.md)（“详细契约见微内核架构”）与 [ADR-0008](../decisions/0008-kernel-formal-verification.md)（“职责和验收门见内核形式化契约”）的读法；三个候选下都改变 [ADR-0006](../decisions/0006-required-multicore-parallelism.md)（“1/2/4 核验收方法集中在多核设计”）的读法；这几份的“后续变更”在批 2 加注记，正文不改。
- **维护记录**：本任务不增改元数据的种类、键或枚举，不需要维护记录。

## 征询（DA）

送审前把 D2、D3 的写法发给 krepi、kalyx、kosmo、kyto 四线会话：

- krepi：三个候选与 OD-D08 的回答；候选 1 下 koine 两页独有内容的承接；`multicore`、`runtime-integration` 的承接者与交出的 DD，`system-recovery` 由 krepi 目标全集 0.6 承接的认定；DD-19 中 krepi 目标全集的四处引用。
- kalyx：`cas-system-codesign` 与 kalyx 文档的分界；`cas-formal-verification` 冻结。
- kosmo：`application-platform`、`formula-conversion` 与 kosmo 文档的分界。
- kyto：`hardware-platform` 与 kyto 文档的分界；两份 pi5 页的承接者与没有对应的各段。

答复写入批 2 的记录。

## 待负责人决定

登记在 [0.1 阶段状态](../../progress/projects/koine-0.1.md#待负责人决定)，以选择题问，推荐在前：

**OD-D08（D2）内核目标架构与形式化组织以哪处为准**

1. **以 krepi 为准（推荐）**：krepi 的 `docs/architecture.md` 与 `docs/formal-verification.md` 为一处之家，koine 两页在交 krepi 承接独有内容之后改为索引。依据：krepi 0.1 计划有 21 行点名这两页，其中 5 行写明 ADR 定下的规则写入 krepi 的 `docs/architecture.md`；koine 两页 2026-11-03 起也随 ADR、计划变更与立项改了 9、13 次，两处同步维护，已有漂移；krepi 公开，不能链接 koine。代价：koine 两页独有的内容（`microkernel.md` 的 3 节、KFV-01–06 等）先交 krepi 承接；中文读者改读英文页；ADR-0005、ADR-0008 指定的契约之家随之改读。
2. **以 koine 为准**：koine 两页仍为一处之家，krepi 两页只写已实现的设计。依据：AGENTS 与 ADR-0005、ADR-0008 现在都以 koine 两页为契约，ADR 的决定直接写进同一仓库，中文可读。代价：要 krepi 改计划中把目标规则写进这两页的任务行与文档范围（属 krepi）；公开仓库读不到权威，改完之前两处同步维护照旧。
3. **分层**：koine 两页只写跨项目的约束与验收（保护域分工、性能与故障验收、KFV 门），内核技术设计与证明组织以 krepi 为准，重叠的节改为链接。依据：跨项目的内容（如 ADR-0051 引用 `microkernel.md` 16 处的显示与设备分工）与内核规则可以按节分开。代价：每节要判定层次，边界随 ADR 漂移；KFV 门与 krepi 的门运行仍分两处。

kalyx、kosmo、kyto 的分界在三个候选下相同（[上表](#kalyxkosmokyto-的分界)）。受影响、合并（批 2）前要告知的线：krepi 0.1（三个候选都涉及它的两页与三份 legacy 的承接），kalyx 0.2、kosmo 0.1、kyto 0.1（分界与承接）。
