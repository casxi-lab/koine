# krino 目标全集

整理日期：2026-12-08（America/Los_Angeles）。本文定义 krino 的目标范围：0.1–1.0 各版交付什么、依赖什么、怎样过门，以及与 krepi、kosmo、kalyx、kyto 的往来。krino 是 casξ 的形式化工作台：在设备上编辑 Lean 源码、看目标与诊断、展开、检查证明、编译运行程序，并记录每个结果依赖什么；Lean 引擎的移植（含运行库与 Lake）也在 krino（负责人已定，krino 第 3 题，2026-12-08）。

依据是立项 ADR [ADR-0087](../docs/decisions/0087-krino-project.md) 与其中记录的负责人 2026-12-08 在规划讨论中回答的决定（第 1–12 题与第 16–29 题，共 26 项，下文写作“负责人已定（krino 第 n 题，2026-12-08）”，简写“第 n 题”）；负责人 2026-12-08 批准立项与本文（第 31 题）。

本文只定义范围，不分配里程碑与任务编号，也不表示 0.2 起的任何条目已经批准实施。0.1 随立项实例化：里程碑、任务、推进队列与阶段门以 [0.1 阶段计划](krino-0.1.md) 为准，执行状态、发现与待负责人决定以 [0.1 阶段状态](../progress/projects/krino-0.1.md) 为准；编号、用语、仓库内部布局、护栏、评审与验证分级以 [krino 交付计划](krino.md) 为准。子功能的描述、理论基础、实际应用、接口、前置条件、工程要点、验证与风险不在本文复述，以 [各域研究文档](../docs/research/krino-target/) 与 [共用约定](../docs/research/krino-target-foundations.md) 为准；它们是候选研究，本文与 ADR-0087 写定的才是计划。立项的范围与过程见 [立项记录](../progress/history/krino/2026-12-08-founding.md)。

快照提交：koine@5e653aa1、krino@cfb0019、kosmo@dc0f347、kalyx@f7b1fcc、krepi@77b1360。引用写法见 [读法与引用写法](#读法与引用写法)。

## 读法与引用写法

- **记号。** “第 n 题”指 ADR-0087 所列负责人回答的题号（第 1–12、16–29 题是本文所依的决定；第 13–15 题与第 30 题是研究与修订的安排，第 35、38 题是立项 PR 起草与修正的安排，不进本文；第 31 题批准立项；第 32 题答复负责人那块 Pi 5 整板的内存（8 GB，第 28 题的前提）；第 33、34、36 题定编号（第 36 题改定第 33 题的发现前缀与决定字母），第 37 题定 krino 的合并，见 [krino 交付计划](krino.md)）。选项文字是负责人所选选项的原文，引用时注明“选项文字”。“第 5 题的展开”指第 5 题选项文字之外的细节（0.1 的输入在 krepi 0.2 实例化之前交、L1 可先在 krepi 0.6、L0–L7 各层的分配、流程 4 收据即 krepi 0.8 门第 3 项、1.0 冻结记录格式与 IF-25 与验收策略），负责人已定（krino 第 19 题，2026-12-08）：全部确认。“推荐默认”指 [立项 ADR 的“默认”表](#立项-adr-的默认表) 中负责人已接受的 24 项（第 29 题），以后仍可逐条否决。“研究的推荐”只是推荐，由写明的任务、实例化或立项 ADR 决定。
- **代码是键。** 子功能用代码标识：域字母加两位序号，8 个域共 116 个代码，名称与落点在 [代码目录](#代码目录) 定义。代码不复用，含义不改，名称可以润色；拆开或合并的代码保留原号并注明去向；新增的子功能取该域的下一个序号。krino 的代码在别的项目与 koine 的文字中一律写作“krino 的 E09”“krino 目标全集 0.4 的 S10”，不写裸码，因为 kosmo、kyto、koine 的代码与 krino 同形；kosmo 的代码在本文写作“kosmo 的 C12”，kalyx 写作“kalyx 0.4 的 P7”，krepi 的条目写作 krepi「名称」或其代码（LG15、AP11）。
- **落点。** 照 [三格的文法](../docs/governance/metadata.md#三格的文法)：代码目录的落点只列版本；[拆分的代码](#拆分的代码) 的一格是以“；”分隔的部分，部分写作“版本：部分名”，几版各有一份同名部分的写作版本范围（如“0.2–1.0：逐版例行部分”）。当前任务的“不含”列指向本文时写“目标全集 0.4 的 S10”，只指一部分时加部分名。
- **版本条目。** 每版写主题、配对与外部前提、内容、不含、门、范围说明、实例化时要问的题与规模。门是定性的，实例化时细化为可勾选的判据（TS-02），不放宽。每个门含四类内容：用户能力；组件证据（逐组件写等级，Z04）；跨项目收据（接口的登记、会签与对 krepi 收据的引用）；覆盖型义务（逐项登记的清单）。
- **设备证据与主机证据。** krino 的门只认托管 CI（`ubuntu-24.04-arm`）上 required 检查的收据与 krino 自己的组件测试；本机与 Pi 5 上的运行写“本机核对”或“参考测量”。设备上的结果由 krepi 的 CI 与 HIL 收据证明，在 krino 的检查点记录中引用，不作 krino 门的判据；对方没有到位的平台能力作浮动内容，收据未到时标签说明写“设备验收：等待”（负责人已定，krino 第 18 题，2026-12-08；同 kosmo 的 B07、B08）。主机上任何路径都不出现“Proof passed”（I02）。
- **规模。** 任务数与 PR 上限是推断，实例化时按 TS-03 逐行核定；S 为 1 个 PR，M 不超过 4 个，L 不超过 8 个（`koine@5e653aa1:docs/governance/task-scoping.md:24`）。
- **出处。** 仓库内引文钉提交：`koine@5e653aa1:路径:行`、`krino@cfb0019:路径:行`（“krino 范围页 :n”指 `krino@cfb0019:docs/scope.md:n`）。外部资料只在研究中引用，本文不另引。结论标“已核实”“推断”“未知”。

### 从全集到版本计划

1. **滚动实例化。** 上一版过门、打标签之后才实例化下一版：从本文该版的代码与部分建立里程碑与任务行，写进 `plans/krino-<版本>.md`；同一提交把该版状态改为已实例化，并更新覆盖核对。0.1 随立项实例化。
2. **先决策，后建造。** 各版“实例化时要问的题”排在该版推进队列的前部；本文不作这些决定。
3. **对外的表态按对方的决定点交，不按 krino 的版本。** 给 krepi 的表态与计划变更请求分三批（Z14）：首批在 krepi 0.2 实例化之前，凡 krepi 在 0.6 及以前要决定的事项都并入首批作为需求；第二批在 krepi 0.5–0.7 实例化之前；第三批在 krepi 0.8、0.9 实例化之前。krepi 某版实例化早于 krino 相应版本时，由 krino 的项目会话按清单单独交。给 kosmo、kalyx、kyto 的输入同理，见 [跨项目条目](#跨项目条目)。
4. **配对的读法。** 0.2–1.0 都配对在 krepi（0.4 另配 kosmo 编程与证明版）的版本上。配对表示“该版的设备内容等对方那一版到位”，不表示日期，也不改变对方的任务。对方没有到位的平台能力，在 krino 一侧写作浮动内容，不进门；对方的收据只引用。
5. **门与标签。** 每版过门时在 `main` 上 CI 通过的合并提交打注释标签 `v0.y.0`，设检查点的另打 `v0.y.0-dev.N`；每个标签由负责人逐个授权（TS-11），立项与实例化的 ADR 不预先授权（Z06）。
6. **止损。** 版本实例化后，PR 数超出实例化预算的 1.5 倍即做计划变更（照 kosmo、kalyx 的先例）。
7. **未完成与范围变更。** 版本结束时未完成的范围在下一版另建里程碑并写明来源，本文相应改写落点；扩大或缩小范围的 ADR 在同一提交里更新本文与覆盖核对。
8. **上游跟进与换锁。** 每月在主机上把补丁序列重定基到新稳定版并跑主机子集与中立性检查（E19），补丁版必跟；换 Lean 次版本（换锁）在每个检查点评估，锁龄不超过 6 个月，换次版本经计划变更；krepi 0.2 的应用一侧 Lean 以 krino 的锁为输入（W11；负责人已定，krino 第 22 题，2026-12-08）。补丁一律格式中立，githash 保持上游值；做不到中立的补丁走计划变更（E01；负责人已定，krino 第 21 题，2026-12-08）。

## 版本总表

负责人已定（krino 第 5 题，2026-12-08）六版，选项文字为“0.1 主机检查台 → 0.2 运行库端口（krepi 0.4）→ 0.3 设备前端与检查器（krepi 0.7）→ 0.4 设备工作台（krepi 0.8 + kosmo 编程与证明版）→ 0.5 与 krepi 0.9 配对（Linux 路径与桌面联合）→ 1.0 只配 krepi 1.0”。选项文字之外的展开由第 19 题确认。下表“门”与“首要验收”两列是要点，实例化时细化为判据，按第 18 题只认 krino 自己的组件证据；L0–L7 的分层见共用约定页的“研究的分层”。

| 版本 | 主题 | 配对与外部前提 | 门（要点） | 首要验收 | 规模估计 |
| --- | --- | --- | --- | --- | --- |
| 0.1 | 主机检查台 | 无配对。立项 PR 合并（含 atlas 前置改动）；首个任务后按第 16 题的次序转公开（第 6、16 题），写主机代码的任务在转公开之后开工（ADR-0087 决策 36）；给 krepi 0.2 与 kosmo 的输入在 krepi 0.2 实例化之前交（第 5 题的展开，第 19 题已确认；IF-12 的自由更新期另有依据） | 主机上展开、取目标、导出、双检查器、分析器与陈述对照、记录与策略 v0、编译与运行、停止；负例全部按预期；IF-12 补登合并、IF-25 v0 经 kosmo 会签；Z14 首批送达；Pi 5 8 GB 参考测量（Pi 5 整板主测、CM5 8 GB 复测，第 28 题） | 冻结样例在托管 CI 上走完检查链，记录与策略结论按显示表出现，主机上不出现“Proof passed” | 18 个任务，PR 上限约 72；1 个 dev 检查点 `v0.1.0-dev.1`（第 17 题） |
| 0.2 | 运行库端口（L0） | krepi 0.4「并行作业，Python 与 Lean 首样例」实例化；krepi 0.2 的 PAL、sysroot 与 Job；Q-066；worker 接口的 C 头文件（krepi AP07） | L0 程序经主机交叉编译、静态链接运行库，在 krepi 开发镜像上经 Job 运行、可取消、可强杀、有内存画像（krino 一侧的组件证据）；运行库组件测试子集；con-ron 组件测试；krepi 0.4 门第 1 项的收据只引用 | 首样例程序与期望记录登记，krino 的组件测试在开发镜像上通过 | 约 10 个任务，PR 上限约 30 |
| 0.3 | 设备上的前端与检查器（L1、L1′、L1″、L4） | krepi 0.7（进程与管道、glibc 与动态装载）；Z14 第二批；“L1 可先在 krepi 0.6”（第 5 题的展开，第 19 题已确认）；≥47 位用户地址空间的请求随 Z14 首批交（第 20 题） | 设备上的 `lean`、语言服务器与 con-ron 的组件证据（开发镜像，`.olean` 走 `malloc` 退回路径，内存超标是已知限制）；官方内核的设备部分是浮动内容；E17 的支持范围声明写明已知限制 | 冻结样例在开发镜像上展开、取目标、由两个检查器检查（官方内核视探针结果） | 约 14 个任务，PR 上限约 45 |
| 0.4 | 设备工作台（L2、L3、L5，L6 以 krepi worker 代替） | krepi 0.8 实例化（LG14、LG15、LG16、AP11、KM02、SL04 的 0.8 部分）；kosmo 编程与证明版的早期检查点或标签（C07–C13、U08）；形式化系统 ADR（krepi 0.8 队首）；Z14 第三批 | PF-C、PF-R、PF-K 接 krepi 的 worker 与文档服务；冻结 Lake 工程在设备上构建、运行、检查与离线重建；证明区域与证明工作台应用；“证明通过”按 I02 的三个条件出现，“相对于所列假设成立”永不显示为证明通过（第 25 题）；IF-25 v1 经会签；流程 4 的 krino 部分输入已登记；krepi 0.8 门第 3 项的收据只引用 | 整机流程 4 的 krino 部分在设备上走通（krino 一侧的组件证据） | 约 24 个任务，PR 上限约 75；2 个 dev 检查点 |
| 0.5 | Linux 路径与桌面联合（L7） | krepi 0.9 实例化（LG23、Q-107）；kosmo 0.8（U19 学习活动）；krepi 0.9 的桌面联合验收是否含 krino 由 krepi 0.9 实例化定 | 官方工具链经兼容层并存，`.olean` 不混用；Linux 路径导出经文件交接进原生 PF-K（J13）；学习活动的限制；krepi 0.9 门第 3 项的收据只引用 | 官方 linux_aarch64 包在设备上与原生端口并存，记录写明所走路径 | 约 7 个任务，PR 上限约 20 |
| 1.0 | 定版 | krepi 1.0 | 记录格式、IF-25 证明一份、验收策略、措辞与状态词汇冻结（第 5 题的展开，第 19 题已确认）；流程 4 随 krepi 1.0 的联合验收重验；验证分级复核 | 冻结的格式与契约有兼容测试；联合验收的收据引用 | 约 8 个任务，PR 上限约 20 |

到 1.0 合计约 81 个任务、PR 上限约 262；按七成的实际用量约 180 个 PR（推断）。0.2 与 0.3 之间、0.3 与 0.4 之间按 krepi 的进度可能有长的间隔，这段时间只有 E19 的按月跟进与 Z14 的表态，不虚设版本（研究的判断）。

各版的代码由 [拆分的代码](#拆分的代码) 与代码目录的落点读出（一个代码的几个部分分在几版时每版各列一次）：

| 版本 | 代码 | 个数 |
| --- | --- | --- |
| 0.1 | E01、E09、E17–E19；S01–S14；J01–J08、J12；G01–G11、G13；Y01–Y07、Y09；W01–W04、W07、W09–W15；I01–I04、I06、I08、I10；Z01–Z08、Z11–Z16 | 81 |
| 0.2 | E01–E08、E13、E17–E19、E21；J04–J06、J10；Y06、Y10、Y11；W11；Z01、Z03、Z06、Z09、Z14、Z16 | 27 |
| 0.3 | E01–E14、E17–E19、E21；S01、S04、S05；J06；G08、G09、G12；Y02；W05、W11；I01；Z01、Z03、Z06、Z14、Z16 | 34 |
| 0.4 | E01、E02、E04、E15–E19、E21；S01–S05、S07–S10、S12–S14；J01–J12；G01–G06、G09–G13；Y01、Y03–Y11；W01–W15；I02–I13；Z01–Z03、Z06、Z08–Z12、Z16 | 91 |
| 0.5 | E17、E19、E20；J13；W09、W11、W15；I11、I13；Z03、Z06、Z09、Z16 | 13 |
| 1.0 | E17、E19；S06、S09–S12；G03；Y03；W11、W12；I02–I04；Z02–Z04、Z06、Z08–Z10、Z16 | 22 |

0.1 的 81 个代码或部分多为规则、需求、声明与主机实现；它们分组成 18 个任务，见 [0.1 主机检查台](#01-主机检查台)。

## 各版本的目标内容

### 0.1 主机检查台

- **主题**：主机上的检查台。在 aarch64 Linux 主机上，对冻结样例展开、取光标处目标与诊断、导出并封存、由 con-ron 与官方内核各检查一次、分析公理与未完成项并对照陈述、产出检查记录与验收策略 v0 的结论、编译并运行程序、停止作业，全部经行模式前端（第 1、4、9 题）。同时交给 krepi 0.2、kosmo、kalyx、kyto 的输入，并在 Pi 5 8 GB 上做参考测量（第 8 题）。
- **配对与外部前提**：无配对。立项 PR 合并，atlas 认识 krino（立项的先后步骤见 [立项记录](../progress/history/krino/2026-12-08-founding.md)）；转公开照第 16 题的次序：0.1 首个任务删 README:86 的私有仓库一行并加 CONTRIBUTING 的私有仓库一节，正式检索模式加 gitleaks 查全部可达提交，负责人接受 krino#1、krino#2 引用中只透露“存在 kyklo 仓库”的残留，再转公开并开 secret scanning、push protection 与 fork PR 审批（all_external_contributors）、回读（第 6、16 题，Z07、Z16）；IF-12 补登要在 krepi 0.2 实例化之前合并（`koine@5e653aa1:plans/kosmo-target-scope.md:953`「krepi 0.2 实例化之前自由更新，之后按接口变更流程并经 krepi 确认」）。
- **内容**（81 个代码或部分，按任务分组，任务表见 [0.1 阶段计划](krino-0.1.md)）：
  - 仓库与政策：Z16 的复核部分、Z07、W11 的政策部分、S06 的规则部分与钉住表、Z05、Z15、E19 的主机演练部分、E01 的目录与补丁规则部分（格式中立规则、保留上游 githash 的做法与中立性检查，第 21 题）。
  - 作业与进程（主机模拟）：J01–J05、J07、J08、J12 的主机部分。
  - 源码、目标与诊断：G01 的文件部分（一个问题的单元组成一个虚拟模块，导入与选项放问题头，第 24 题）、G02 的表示与主机部分、G04–G11 的主机部分。
  - 封存与检查：S01–S14 的 0.1 部分（导出、闭包与陈述侧、封存、两个检查器、合成规则、分析器、陈述对照、验收策略 v0、记录 v0、状态模型、可信基声明 v0、陈旧规则、`.olean` 只作缓存的规则）。
  - 编译与运行：Y01–Y07 的主机与声明部分，Y09 的入口清单部分。
  - Lake 工程主机版：W01–W04、W07、W13、W14 的主机部分，W09、W10、W12 的政策与规则部分，W15 的立场与尺寸部分。
  - 行模式与显示：I01 的主机部分、I02 的主机措辞、I03 的词汇、I10 的行模式部分。
  - 语料、分级与安全：Z03 的首批、Z04 的分级、Z08 的 v0。
  - 给 kosmo：G03 的需求登记部分（IF-12 补登）、I04 v0（IF-25 证明一份）、G13 首包（含语义记号与悬停的录制）、I06 的录制部分、Z11 的告知与复核部分。
  - 给 krepi：Z14 首批、E09 的需求部分、E17 的定义部分、E18 的需求包 v1。
  - 测量：Z01 的 Pi 5 8 GB 参考部分（Pi 5 整板主测，CM5 8 GB 加 CM5IO 复测，第 28 题）、J06 的参考部分、Z02 的参考部分。
  - 给 kalyx、kyto：Z12 的需求部分、Z13、I08 的缩写表与需求部分。
  - 收尾：Z06 的 0.1 标签说明。
- **不含**：图形界面（第 9 题，等 kosmo 编程与证明版）；设备上的任何内容（引擎端口代码从 0.2 起）；文档内的证明单元（G01 的文档部分在 0.4）；以 Mathlib 为门内样例（第 8 题）；kalyx 证书的消费；Lake 工程中共享库、插件与脚本三类进门（W13 主机版只作参照）；隔离（主机只模拟次序与状态，J01）。
- **检查点与规模**：1 个 dev 检查点 `v0.1.0-dev.1`，在主机检查链、记录 v0 与给 kosmo、krepi 的输入完成之后，供 krepi 0.2 实例化之前锁定一个提交交出 IF-12、IF-25 v0 与需求包 v1；然后 `v0.1.0`。18 个任务，PR 上限约 72（S 4 个、M 11 个、L 3 个），按七成约 50 个 PR。负责人已定（krino 第 17 题，2026-12-08）：18 个任务加 `v0.1.0-dev.1`；第 1 题选项文字的“约 12–16 任务”由此改定。

退出门：

1. **用户能力（主机）**：在托管 CI 上，对冻结样例跑完展开、取目标、检查（导出、两个检查器、分析器、陈述对照、记录）、编译、运行与停止；检查结论与验收结论按 I03 的显示表出现；主机上任何路径都不出现“Proof passed”，策略满足时用“策略满足（未经文档服务核对）”一类措辞（I02）。
2. **组件证据**：Z03 首批负例全部按预期——改封存导出的一个字节、`sorry`、自定义 `axiom`、`native_decide`、证明侧换陈述、依赖中注入未检查的声明、不认识的导出格式版本、PF-K 收到 `.olean`、程序返回 `true`、不终止的作业被停止且终态唯一；导出逐字节确定性的测量结论；作业状态机的性质测试；UTF-8 与 UTF-16 换算的性质测试；逐组件的等级按 Z04 登记（到 1.0 只用 A0–A1，推荐默认，第 29 题）。
3. **跨项目收据**：IF-12 补登合并（krepi 0.2 实例化之前）；IF-25 证明一份 v0 经 kosmo 会签；满足 UD-20 的解除条件并告知 kosmo 的项目会话（关闭由 kosmo 登记）；Z14 首批送达并登记（含 ≥47 位用户地址空间的请求，第 20 题；GMP 进 krepi 依赖与许可分析的请求，第 21 题；应用一侧 Lean 以 krino 的锁为输入，第 22 题）；给 kalyx（导出目标）与 kyto（内存档、eMMC 与键盘）的意见送达；ADR-0033:456 的复核结论写进立项 ADR。
4. **覆盖型义务**：范围页每一能力行写明状态与主机、设备的分界（Z16，引 E17 的主表）；标签说明按 Z06；Pi 5 8 GB 参考测量的记录（Pi 5 整板与 CM5 8 GB 加 CM5IO 两板各写明，模拟档注明，第 28 题）；依赖放行表与第三方数据的许可登记（Z15）；补丁登记表（E01，0.1 时为空表、格式中立规则与中立性检查的主机演示：照第 21 题的做法构建的上游源码，`lean --githash` 等于上游提交，`.olean` 头与官方发行包逐字节相同）。

范围说明：

- **主机结果只作开发证据**（第 1 题；krino 范围页 :120–:127）。主机上没有文档服务与预绑定的检查端点，所以 0.1 永不显示“证明通过”；记录 v0 与策略 v0 是数据与规则的版本，不是设备验收。
- **检查器立场**（第 4 题）：封存的是 Lean 官方 NDJSON 导出；con-ron 与官方内核都接受才算接受；官方内核取 `LeanChecker` 程序的 `--from-export` 模式、构建取 `leanchecker-paranoid`（研究的读法）；因资源而拒绝作答判为不满足、可在更大预算下重试，永不放宽为单检查器接受；`.olean` 只在 PF-C 内作缓存。两个检查器都不读导出首行，版本核对、摘要核对、合成、分析器、陈述对照与策略判定是 krino 自己的可信代码，放一个 crate 单独审查（S12）。
- **给 krepi 的需求是文字，不是代码。** E09、E17、E18、Y09 的 0.1 部分与 W15 的立场都是需求文档与表态，随 Z14 首批交；端口代码从 0.2 起。
- **Lean 版本**：研究按 v4.36.0（`611c117b`）核对源码；0.1 的锁取实例化时的最新稳定版，若比 v4.36.0 新，重核研究引用的上游源码行与 S01 的版本头白名单；首次 E19 演练在所锁的标签上以空的补丁序列做（`krino/0.1/E00/T00` D5），不含从 v4.36.0 的重定基，也不含导出格式 3.2.0：后者由换到 v4.38 或更新版本的计划变更安排。锁龄不超过 6 个月（第 22 题）。

实例化时要问的题：

1. 0.1 锁哪个 Lean 稳定版，随包钉住哪一组检查器（W11、S06）；导出格式白名单。
2. 主机取目标与诊断的通道（G08）：语言服务器加 RPC（研究的推荐）或 REPL。
3. 主机演示格式中立的基线（E01、E19）：所锁版本的官方 linux_aarch64 发行包作对照，中立性检查的受影响模块集怎样从补丁序列算出。
4. 缩写表所取的上游提交（I08、Z15）：来源与许可照推荐默认（第 29 题），实例化时只定所钉的提交。

以下原列为实例化的题，现为负责人已接受的推荐默认（第 29 题），实例化时照用、不再问，除非负责人否决：CI 中 Lean 步骤的位置（Z05）、两个检查器的调度（J06、S06）、IF-25 目标快照的形态（G04、I04，随会签）、主机措辞（I02）、陈述侧导出的办法（S02）。

### 0.2 运行库端口

- **主题**：L0。主机把 Lean 程序编成 C，交叉编译并静态链接 krino 端口的运行库，在 krepi 上经 Job 运行；作为 krepi 0.4「并行作业，Python 与 Lean 首样例」中 Lean 一侧的提供方。
- **配对与外部前提**：krepi 0.4（第 5 题）。krepi 0.2 的 PAL、sysroot 与 Job 接口；krepi 0.4 的 worker 接口 C 头文件（AP07 在 0.4，协作取消要它）；Q-066 的回答（`koine@5e653aa1:plans/krepi-target-v0.4.md:67`，按第 21 题加 GMP 一项）；Z14 首批中 LG04 两条负例与“首样例用内建大数”的改写请求得到处置；GMP 6.3.0 在 krepi 目标上的移植只要 C 库与 `abort`（E05）。Q-065 的两个上限同时有效，先到者约束（`koine@5e653aa1:plans/krepi-target-v0.2.md:104`；ADR-0052 决策 44）：krepi 0.2 的去 OpenSSL 试构建若先落下 Lean 补丁，按 E01 迁入 krino 的补丁序列；立项 ADR 写明 krino 0.2 可为此提前实例化 E02–E05 的相应部分。
- **内容**（27 个代码或部分）：E01 的运行库补丁部分；E02 的运行库静态库部分；E03 的异常、线程原语与 C locale 流的切片部分；E04 的初始化与文件元数据部分；E05 的 GMP 移植与 L0 部分；E06；E07 的软件栈深部分；E08；E13 的 con-ron 组件测试与官方内核静态构建探针部分；E17、E18、E19 的逐版部分；E21 的运行库子集部分；J04 的经 krepi Job 部分；J05、J06 的首样例部分；J10 的 L0 程序部分；Y06 的 L0 程序部分；Y10 的首样例部分；Y11 的准入记录部分；W11 的逐版锁定部分；Z01 的首样例部分；Z03、Z06、Z16 的逐版部分；Z09 的 L0 样例与期望的登记；Z14 的第二批请求部分。
- **不含**：设备上的 `lean` 前端（0.3）；语言服务器（0.3）；本机编译（0.4）；执行权的授予（krepi 0.4 的 SL04 全部不授予，首样例程序随启动包或镜像装入，Y11）；检查器的正式启用（0.3）。
- **检查点与规模**：只设版本标签；约 10 个任务，PR 上限约 30。

退出门：

1. **用户能力**：一个 L0 样例程序（大整数运算与字符串处理）在 krepi 开发镜像上经 Job 运行，输出与主机参考相同；超出预算的样例先取消、宽限后强杀，终态唯一；有内存画像（krino 一侧的组件证据，在 QEMU 或 Pi 5 上取得）。
2. **组件证据**：上游测试集在端口上的运行库子集与通过率（E21）；con-ron 在设备上的组件测试；官方内核静态构建探针的结论（成功或失败，决定 S05 的设备部分在 0.3 还是 0.4）；补丁登记表与许可核对；GMP 的测试集在 krepi 开发镜像上通过，汇编档与通用 C 档输出逐字节相同；端口构件的 githash 等于上游提交、`.olean` 头的 GMP 标志与官方相同，中立性检查通过（E01、E05，第 21 题）。
3. **跨项目收据**：样例、期望记录与内存画像测量项已交 krepi（Z09）；krepi 0.4 门第 1 项的收据（`koine@5e653aa1:plans/krepi-target-v0.4.md:45`）到了就引用，未到时标签说明写“设备验收：等待”（第 18 题）；Z14 第二批送达。
4. **覆盖型义务**：E17 的支持范围声明更新（0.2 的已知限制：只有软件栈深检查、`--memory` 软上限在缺少用量查询时不可用、无执行权）；构件清单与 release 附 GMP 的许可（LGPLv3）与对应源码的提供方式（E05、Z06）；krepi 对 LGPLv3 安装信息义务的答复未到时，release 只作开发者下载，不声明设备预装合规。

范围说明：

- **主机交叉编译不是 CAP-21 的证据**（krino 范围页 :120–:127，Y10）：它只用于开发期与 krepi 0.4 的首样例。
- **首样例的两条负例**：krepi LG04 的负例二要求栈溢出被保护页抓住并报告，负例一要求数组越界以确定的退出码结束（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:342`）；而 0.2 只有软件栈深检查，Lean 的 panic 默认打印后继续。经 Z14 首批请 krepi 改写这两条（研究倾向）；krepi 不改时，E07 的保护页部分提前到 0.2。
- **可取消**：L0 程序经 `@[extern]` 读 krepi worker 接口的取消标志；头文件晚到时，请 krepi 把门第 1 项的“可取消”读作“经 Job 取消，宽限后强杀”（J04、J10）。

实例化时要问的题：

1. GMP 的发布档（E05）：`mpn/arm64` 汇编档（研究的推荐，以测试与基准复核）或通用 C 档；大数实现本身已定为 GMP，githash 保持上游值、发布构建开 `CHECK_OLEAN_VERSION`（第 21 题，E01）。
2. 保护页是否提前（E07），取决于 krepi 对 LG04 负例的处置。
3. mimalloc 关闭、默认线程数与 `LEAN_STACK_SIZE_KB` 的取值（E05、E06）。
4. 是否把 con-ron 与官方内核的探针结果作为 0.3 门的前提（E13、S05）。

### 0.3 设备上的前端与检查器

- **主题**：L1、L1′、L1″、L4。设备上的 `lean`（解析、展开、内核检查、写 `.olean` 与 `.ilean`、`#eval`、`lean --run`）、语言服务器、两个独立检查器与插件装载，在 krepi 开发镜像上作为组件证据；krepi 的 shell 上沿用行模式前端。
- **配对与外部前提**：krepi 0.7（第 5 题）：进程与管道、「glibc 与动态装载」。地址空间（KM02）的重定在 krepi 0.8（`koine@5e653aa1:plans/krepi-target-codes.md:558`），原生 Lean 工具链 LG14 与文档级 checker 绑定 AP11 也在 0.8，所以 krepi 0.8 之前的 L1 只能走 `.olean` 的 `malloc` 退回路径：`import Init` 每个进程约 349 MiB 私有内存（E09）。“L1 可先在 krepi 0.6”是第 5 题的展开，负责人已定（krino 第 19 题，2026-12-08）；krepi 0.6 上的 L1 只能是开发镜像上的组件证据。≥47 位用户地址空间随 Z14 首批请 krepi 提供、作 KM02 重排的输入（负责人已定，krino 第 20 题，2026-12-08）；Z14 第二批请 krepi 评估把 KM02 的映射语义与 LG02 的 Lean 部分前移。
- **内容**（34 个代码或部分）：E01 的前端与插件补丁部分；E02 的设备 lean 与检查器部分；E03 的完整部分；E04 的事件循环、定时器与信号部分；E05 的库的一致重建部分；E06–E08；E09 的设备部分；E10–E12；E13 的两个检查器部分；E14；E17–E19 的逐版部分；E21 的前端与检查器部分；S01、S04 的设备部分；S05 的设备部分（浮动）；J06 的退回路径的设备画像部分；G08、G09 的设备部分；G12 的设备取数部分；Y02 的设备部分；W05 的设备插件部分；W11；I01 的设备 shell 部分；Z01、Z03、Z06、Z16 的逐版部分；Z14 的第三批请求部分。
- **不含**：本机编译与 Lake（0.4）；分析器、陈述对照与验收在设备上的运行（S07–S09 没有 0.3 部分，设备上只有两个检查器的检查结论，E17 写作已知限制）；与文档服务的接合与“证明通过”（0.4）；第三方插件的正式支持（等 krepi 0.8 的 SL04、LG21，E14）。
- **检查点与规模**：只设版本标签；约 14 个任务，PR 上限约 45。

退出门：

1. **用户能力**：在 krepi 开发镜像的 shell 上，对冻结样例展开、取光标处目标与诊断（经设备上的语言服务器）、导出、由 con-ron 检查（官方内核视 0.2 探针的结论，浮动）；`lean --run` 运行一个程序（krino 一侧的组件证据）。
2. **组件证据**：前端与检查器的上游测试子集（E21）；退回路径下的内存画像（J06，表中注明所走路径，数字不作 0.4 的预算）；随包库的 `dlopen` 测试（E14）。
3. **跨项目收据**：Z14 第三批送达（krepi 0.8 实例化之前）；krepi 0.7 一侧没有点名 krino 的门项，不引用收据。
4. **覆盖型义务**：E17 的支持范围声明逐层写明 0.3 的已知限制（退回路径的内存、设备上没有验收结论、第三方插件未支持、官方内核是否在设备上）。

范围说明：

- **小检查器能跑不是完整支持**：`krino 范围页 :124–:125`「A small checker that runs, or a matching CPU architecture, is no evidence of full Lean support.」0.3 的通过只说明 L1、L1′、L1″、L4 各层，E17 逐层写明。
- **核心库 `.olean` 属工具链**：设备上的 `lean` 用主机按同一配置生成的 `Init`、`Std`、`Lean` 的 `.olean`；使用者的源码与工程依赖必须在设备上编译（krino 范围页 :120–:127 的读法，立项 ADR 写明，与 W10 的大型库缓存分开）。

实例化时要问的题：

1. krepi 对 ≥47 位用户地址空间请求（第 20 题，Z14 首批）的回答与 KM02 重排、前移评估的结果；按结果定 E09 的设备部分是否仍走退回路径。
2. 官方内核的设备部分是否进门（S05，取决于 0.2 的探针）。
3. 语言服务器打开文件时一律 `dependencyBuildMode = never`（J01、G09，研究的推荐）。

### 0.4 设备工作台

- **主题**：设备工作台：L2 本机编译、L3 Lake、L5 外部依赖（L6 以 krepi 的受限 worker 代替上游沙箱）；PF-C、PF-R、PF-K 接 krepi 的 worker 与文档服务；证明区域（krino 作区域提供方，kosmo 给控件与可信徽标）与证明工作台应用；整机流程 4 的 krino 部分。
- **配对与外部前提**：krepi 0.8 与 kosmo 编程与证明版（第 5 题）。krepi 0.8 实例化：「Lean 与形式化工作台」（`koine@5e653aa1:plans/krepi-target-v0.8.md:48`）、LG14 的平台一侧、LG15、LG16、AP11（文档级调用与 checker 绑定）、KM02 的取值、SL04 的 0.8 部分；krepi 0.8 队首的形式化系统与版本 ADR（krino 参与，Z14 第三批）；kosmo 编程与证明版的早期检查点或标签（C07–C13、U08、W12、W14）；IF-25 v1 的会签；krepi LG15 已按 Z14 首批改写（PF-K 读封存的导出，不读 `.olean`）。
- **内容**（91 个代码或部分）：见 [各版的代码](#版本总表) 一表 0.4 一行；主要是 E15、E16；S01–S05、S07–S10、S12–S14 的设备与文档部分；J01–J12 的设备部分；G01–G06、G09–G13 的文档部分；Y01、Y03–Y11 的设备部分；W01–W15 的设备部分；I02–I13；Z08–Z12 的设备部分。
- **不含**：官方 Linux 工具链（0.5）；Mathlib 进门（第 8 题；Mathlib 只作条件能力，W09）；学习活动的限制（0.5）；绘制命令形式的受限画布（等 IF-26 定形，Y08 先交图像结果）。
- **检查点与规模**：2 个 dev 检查点——`v0.4.0-dev.1`：三类 worker、本机编译与 Lake 工程在设备上（不含界面）；`v0.4.0-dev.2`：证明区域、证明工作台应用与流程 4 的 krino 部分（供 krepi 0.8 门第 3 项锁定）；约 24 个任务，PR 上限约 75。

退出门：

1. **用户能力**：在设备的文档中运行证明作业、读带版本的诊断与目标、超限时停止、界面保持可编辑、保存源内容与明确的结果状态（流程 4 的 krino 部分，krino 范围页 :149–:153）；“证明通过”只在显式策略满足、记录经文档服务核对且不陈旧时出现（I02）；“相对于所列假设成立”只在官方内核接受、con-ron 因非标准公理拒绝作答、分析器列全假设时给出，永不显示为证明通过，受限模式可关掉（S09、S11，第 25 题）。
2. **组件证据**：冻结 Lake 工程（库导入、外部 git 依赖、外部 C 库、共享库目标、动态插件、调子进程的脚本，加摘要核对）在设备上构建、运行、检查与离线重建（W13）；三类进程的权限负例（PF-K 不装用户原生代码、不持可执行内存权；PF-R 只运行准许的产物；文档内证明单元的 PF-C 遇插件报 `NeedsExecRight`，第 27 题）；Z03 的设备负例。
3. **跨项目收据**：IF-25 v1 经 kosmo 会签；Z09 的流程 4 场景、冻结工程与检查样例已交 krepi；krepi 0.8 门第 2、3 项的收据到了就引用，第 3 项移到 krepi 0.9 首个检查点时照样引用，未到时标签说明写“设备验收：等待”（第 18 题；`koine@5e653aa1:plans/krepi-target-v0.8.md:29`、`:55`）。
4. **覆盖型义务**：E17、Z04 的逐组件状态；受限模式入口表（Y09）与 krepi 的入口一致：关 PF-R、本机编译、插件与 Lake 脚本，PF-C 拒绝 `#eval` 一类命令作辅助，展开期的执行保留并在声明中如实写明（第 26 题）；证明区域类型已登记在应用描述中（I05）。

范围说明：

- **krepi 与 krino 的分界**（第 3 题的后果，立项 ADR 与 krepi 的计划变更同时写）：krepi 交 worker 类别、权限配置、不可变交付的机制、PAL、镜像配方与联合测试；krino 交 worker 里运行的程序（`lean`、`leanexport`、两个检查器、协调进程）、每个作业的角色声明与绑定的内容、引擎补丁与构建配方。
- **认证端点**：预绑定的端点是 krino 的 PF-K 会话，记录列出两个检查器的二进制摘要与钉住表；绑定分两步：开作业时登记作用域与源版本，封存后补登导出摘要（J09；经 Z14 第三批请 krepi 写进 AP11 的协议）。
- **执行权**：文档内证明单元的 PF-C 默认不持执行权，只在编程与证明工作区的 Lake 工程中授予；需要执行权的作业报 `NeedsExecRight`，与 krepi SL04 的策略表一致，只影响带插件的工程；PF-K 永不授予（J01、Y11；负责人已定，krino 第 27 题，2026-12-08）。
- **证明区域与 U08**：kosmo 负责控件、徽标的可信绘制与状态样式；krino 作为区域提供方，负责装配、数据、IF-25 与验收策略（推荐默认，第 29 题；作为 kosmo 编程与证明版实例化的输入，不单独改 kosmo 的计划）。

实例化时要问的题：

1. Mathlib 的条件能力怎样验收（W09，随 krepi 的 Q-108）；大型库缓存照收窄读法（第 23 题：krino 主机流水线按端口同一配置构建，krepi 按签名包分发，只用于 PF-C，PF-K 仍检查整个依赖闭包的导出），实例化时定流水线的缓存与官方缓存逐文件对照的范围（W10，第 21 题）。
2. 工具链放 A/B 槽内还是槽外（W15，随 krepi 的 Q-081）。
3. 检查记录的封存件怎样随文档保存（S03：导出确定时只存摘要与可重产输入）。

受限画布的交付程度（Y08）与“检查证明”命令的默认范围（I12）原列为实例化的题，现照推荐默认（第 29 题），不再问。

### 0.5 Linux 路径与桌面联合

- **主题**：L7。官方 linux_aarch64 发行包经 krepi 兼容层运行，与原生端口并存；Linux 路径上产出的导出经文件交接进原生 PF-K；学习活动中的限制；证明工作台应用参与桌面联合（研究的建议）。
- **配对与外部前提**：krepi 0.9（第 5 题）：LG23、门第 3 项（官方 Lean 经 Linux 路径，`koine@5e653aa1:plans/krepi-target-v0.9.md:63`）、Q-107（Linux 进程不给文档与 Job 通路时的做法，`koine@5e653aa1:plans/krepi-target-v0.8.md:82`）；kosmo 0.8 的 U19（学习活动）。krepi 0.9 的门不点名 krino，“桌面联合验收”只写两个真实桌面应用（`koine@5e653aa1:plans/krepi-target-v0.9.md:53`）；是否含 krino 由 krepi 0.9 实例化定，经 Z14 第三批提请。
- **内容**（13 个代码或部分）：E17、E19 的逐版部分；E20；J13；W09 的 Linux 路径部分；W11；W15 的 Linux 路径部分；I11 的学习活动部分；I13 的桌面联合部分；Z03、Z06、Z09、Z16 的逐版部分。
- **不含**：在 Linux 路径上显示“证明通过”（没有文档服务的核对时只用“策略满足（未经文档服务核对）”一类措辞，I02）；把官方工具链的 `.olean` 与原生端口混用（端口补丁格式中立、开 GMP，两者的 githash 与大数标志相同，装载器不会拒绝，所以按 E20 以安装目录与构件清单分开，第 21 题）。
- **检查点与规模**：只设版本标签；约 7 个任务，PR 上限约 20。

退出门：

1. **用户能力**：在设备上用官方工具链（Linux 路径）展开与构建一个冻结工程，产出的导出经文件交接由原生 PF-K 检查，记录写明“Linux 路径导出”（J13）。
2. **组件证据**：并存的安装与隔离测试（E20）；交接的负例（篡改的导出、版本头不在白名单）。
3. **跨项目收据**：krepi 0.9 门第 3 项的 Linux 路径收据到了就引用；桌面联合验收的收据只在 krepi 0.9 实例化纳入 krino 时引用。
4. **覆盖型义务**：E17 声明中 L7 一层的结果；学习活动中“参考答案、评分不是形式证明”的措辞检查（I11）。

实例化时要问的题：

1. Linux 路径导出交原生 PF-K，是否可以满足默认策略、怎样措辞（J13；研究的推荐：接受，原生 PF-C 从文档中的陈述源做陈述对照，措辞注明“Linux 路径导出”）。
2. 学习活动中“定义空位”一类作业的审核规则（I11）。

### 1.0 定版

- **主题**：冻结记录格式、IF-25 证明一份、验收策略、措辞与状态词汇（第 5 题的展开，负责人已定，krino 第 19 题，2026-12-08）；流程 4 随 krepi 1.0 的联合验收重验；验证分级复核。
- **配对与外部前提**：krepi 1.0（第 5 题）。krepi 1.0 的门在 `koine@5e653aa1:plans/krepi-target-v1.0.md:38`–`:41`；`:22` 写 krino 等六样组件“不是本版前提”。
- **内容**（22 个代码或部分）：E17、E19；S06、S09–S12 的冻结部分；G03、Y03、W11、W12 的冻结部分；I02–I04 的冻结部分；Z02–Z04、Z06、Z08–Z10、Z16 的 1.0 部分。
- **不含**：模块化的陈旧判定（S13，1.0 之前绑定整个依赖闭包；模块化只在定理对内核不透明进入稳定版之后另议）；对 krepi 1.1 限定关闭余项的承诺（krino 不设 1.1 版）。
- **检查点与规模**：只设版本标签；约 8 个任务，PR 上限约 20。

退出门：

1. **用户能力**：流程 4 的 krino 部分随 krepi 1.0 的联合验收重验（krino 一侧的输入与期望不变或按记录更新）。
2. **组件证据**：冻结格式与契约的兼容测试（旧记录可读、新消费者读旧次版本）；验证分级复核（Z04）。
3. **跨项目收据**：IF-25 证明一份冻结经 kosmo 会签；krepi 1.0 联合验收的收据到了就引用。
4. **覆盖型义务**：范围页每一能力行的最终状态；钉住表与支持范围声明的冻结版本。

### 1.0 之后：按使用加深

研究提到、1.0 之前不设代码的：模块化的检查与陈旧判定（S13，要逐模块的 NDJSON 导出加记录树，或负责人另立 ADR）；第三方插件的完整支持（E14 的口径随 krepi）；补全一类的编辑器功能（kosmo 目标全集不做补全）；远程计算（范围页写“至多是以后的选项”，:126–:127）；TI-Nspire `.tns` 的读写（范围页写明不是计划功能）。

## 代码目录

8 个域共 116 个代码；“落点”列出代码所在的版本，代码的几个部分分在几版的，各部分见 [拆分的代码](#拆分的代码)。每个代码链接到研究文档中同名的一节（标题为“代码 名称”）。目录名与 crate 名都是暂名，以 [krino 交付计划](krino.md) 的布局为准（Z15）；Lean 工具链与 Mathlib 不进仓库。研究文档的共同读法见 [共用约定](../docs/research/krino-target-foundations.md)。

### E 引擎端口

E01–E21，共 21 个。**范围**：Lean 引擎的移植，含运行库与 Lake（负责人已定，krino 第 3 题，2026-12-08，对 krepi 的 Q-065 提前作答）：上游基线与补丁集、交叉构建配方、C++ 运行库、libuv、GMP（负责人已定，krino 第 21 题：开 GMP）、线程与栈、信号与故障上报、小接口、`.olean` 映射与地址空间、IR 解释器的符号查找、设备上的前端与内核、语言服务器、独立检查器的设备构建、插件与动态装载、本机编译链与 Lake 程序的引擎一侧、L0–L7 分层与支持范围、与 krepi PAL 的接口、按月跟进与升级演练、Linux 路径上官方工具链的并存、引擎的组件测试。**不含**：krepi 的平台适配层本身、镜像配方与联合测试（krepi 交付，`krino@cfb0019:docs/scope.md:35`–`:47`）；检查的语义（S 域）；编译产物的语义（Y 域）；Lake 工程的语义与版本政策（W 域）；krepi 自己的证明工具链（`krepi@77b1360:verification/lean-toolchain`，与 krino 无关）。**主要目录**：`engine/`。**研究文档**：[e-engine-port.md](../docs/research/krino-target/e-engine-port.md)。

| 代码 | 名称 | 落点 |
| --- | --- | --- |
| [E01](../docs/research/krino-target/e-engine-port.md#e01-端口仓库布局上游基线与补丁集) | 端口仓库布局、上游基线与补丁集 | 0.1、0.2、0.3、0.4 |
| [E02](../docs/research/krino-target/e-engine-port.md#e02-主机交叉构建配方与自举阶段) | 主机交叉构建配方与自举阶段 | 0.2、0.3、0.4 |
| [E03](../docs/research/krino-target/e-engine-port.md#e03-c-运行库与异常展开) | C++ 运行库与异常展开 | 0.2、0.3 |
| [E04](../docs/research/krino-target/e-engine-port.md#e04-libuv-的处置与事件循环) | libuv 的处置与事件循环 | 0.2、0.3、0.4 |
| [E05](../docs/research/krino-target/e-engine-port.md#e05-第三方库配置-gmpopensslmimalloc-与-cadical) | 第三方库配置 GMP、OpenSSL、mimalloc 与 CaDiCaL | 0.2、0.3 |
| [E06](../docs/research/krino-target/e-engine-port.md#e06-线程栈与线程局部存储) | 线程、栈与线程局部存储 | 0.2、0.3 |
| [E07](../docs/research/krino-target/e-engine-port.md#e07-信号栈溢出与故障上报) | 信号、栈溢出与故障上报 | 0.2、0.3 |
| [E08](../docs/research/krino-target/e-engine-port.md#e08-自身路径时钟随机数与用量等小接口) | 自身路径、时钟、随机数与用量等小接口 | 0.2、0.3 |
| [E09](../docs/research/krino-target/e-engine-port.md#e09-olean-映射与用户地址空间) | .olean 映射与用户地址空间 | 0.1、0.3 |
| [E10](../docs/research/krino-target/e-engine-port.md#e10-ir-解释器的符号查找) | IR 解释器的符号查找 | 0.3 |
| [E11](../docs/research/krino-target/e-engine-port.md#e11-设备上的前端与内核) | 设备上的前端与内核 | 0.3 |
| [E12](../docs/research/krino-target/e-engine-port.md#e12-设备上的语言服务器) | 设备上的语言服务器 | 0.3 |
| [E13](../docs/research/krino-target/e-engine-port.md#e13-独立检查器的设备构建) | 独立检查器的设备构建 | 0.2、0.3 |
| [E14](../docs/research/krino-target/e-engine-port.md#e14-插件共享库目标与动态装载) | 插件、共享库目标与动态装载 | 0.3 |
| [E15](../docs/research/krino-target/e-engine-port.md#e15-设备本机编译链的引擎一侧) | 设备本机编译链的引擎一侧 | 0.4 |
| [E16](../docs/research/krino-target/e-engine-port.md#e16-lake-可执行程序的移植) | Lake 可执行程序的移植 | 0.4 |
| [E17](../docs/research/krino-target/e-engine-port.md#e17-分层能力矩阵与支持范围声明) | 分层能力矩阵与支持范围声明 | 0.1、0.2、0.3、0.4、0.5、1.0 |
| [E18](../docs/research/krino-target/e-engine-port.md#e18-与-krepi-pal-的接口与平台需求包) | 与 krepi PAL 的接口与平台需求包 | 0.1、0.2、0.3、0.4 |
| [E19](../docs/research/krino-target/e-engine-port.md#e19-按月跟进上游与升级演练) | 按月跟进上游与升级演练 | 0.1、0.2、0.3、0.4、0.5、1.0 |
| [E20](../docs/research/krino-target/e-engine-port.md#e20-linux-路径上官方工具链的并存) | Linux 路径上官方工具链的并存 | 0.5 |
| [E21](../docs/research/krino-target/e-engine-port.md#e21-引擎的组件测试与上游测试集) | 引擎的组件测试与上游测试集 | 0.2、0.3、0.4 |

### S 封存、检查与可信基

S01–S14，共 14 个。**范围**：负责人已定的检查器立场（krino 第 4 题，2026-12-08）：封存 Lean 官方 NDJSON 导出；con-ron 与官方内核（`leanchecker --from-export`）都接受才算；另有公理、`sorryAx` 与 `_native` 的分析器与陈述对照；`.olean` 只作缓存；默认验收策略只认三条标准公理。“`leanchecker --from-export`”“只在 PF-C 一侧”是研究对第 4 题的读法。导出与封存、两个检查器的运行与合成、分析器、陈述对照、验收策略、检查记录、结论的状态模型、可信基声明、记录的陈旧判定。**不含**：检查器二进制的设备构建（E13）；进程的权限与认证端点（J01、J09）；状态与“证明通过”的措辞与显示（I02、I03）；krepi 自己的证明门的检查器选型（`koine@5e653aa1:plans/krepi.md:263`–`:266`，与 krino 分别验收，`krino@cfb0019:docs/scope.md:28`–`:33`）。**主要目录**：`crates/krino-check/`。**研究文档**：[s-sealing-checking.md](../docs/research/krino-target/s-sealing-checking.md)。

| 代码 | 名称 | 落点 |
| --- | --- | --- |
| [S01](../docs/research/krino-target/s-sealing-checking.md#s01-ndjson-导出与版本头) | NDJSON 导出与版本头 | 0.1、0.3、0.4 |
| [S02](../docs/research/krino-target/s-sealing-checking.md#s02-依赖闭包与陈述侧导出) | 依赖闭包与陈述侧导出 | 0.1、0.4 |
| [S03](../docs/research/krino-target/s-sealing-checking.md#s03-封存与摘要) | 封存与摘要 | 0.1、0.4 |
| [S04](../docs/research/krino-target/s-sealing-checking.md#s04-指定检查器-con-ron) | 指定检查器 con-ron | 0.1、0.3、0.4 |
| [S05](../docs/research/krino-target/s-sealing-checking.md#s05-指定检查器官方内核) | 指定检查器官方内核 | 0.1、0.3、0.4 |
| [S06](../docs/research/krino-target/s-sealing-checking.md#s06-双检查器的组合钉住与合成规则) | 双检查器的组合、钉住与合成规则 | 0.1、1.0 |
| [S07](../docs/research/krino-target/s-sealing-checking.md#s07-公理sorryax-与-_native-分析器) | 公理、sorryAx 与 _native 分析器 | 0.1、0.4 |
| [S08](../docs/research/krino-target/s-sealing-checking.md#s08-陈述对照) | 陈述对照 | 0.1、0.4 |
| [S09](../docs/research/krino-target/s-sealing-checking.md#s09-验收策略) | 验收策略 | 0.1、0.4、1.0 |
| [S10](../docs/research/krino-target/s-sealing-checking.md#s10-检查记录的字段与绑定) | 检查记录的字段与绑定 | 0.1、0.4、1.0 |
| [S11](../docs/research/krino-target/s-sealing-checking.md#s11-检查结论与验收结论的状态模型) | 检查结论与验收结论的状态模型 | 0.1、1.0 |
| [S12](../docs/research/krino-target/s-sealing-checking.md#s12-可信基声明) | 可信基声明 | 0.1、0.4、1.0 |
| [S13](../docs/research/krino-target/s-sealing-checking.md#s13-检查记录的陈旧判定) | 检查记录的陈旧判定 | 0.1、0.4 |
| [S14](../docs/research/krino-target/s-sealing-checking.md#s14-olean-只作-pf-c-一侧的缓存) | .olean 只作 PF-C 一侧的缓存 | 0.1、0.4 |

### J 作业与进程

J01–J13，共 13 个。**范围**：PF-C、PF-R、PF-K 三类进程的分权，作业种类与模型，唯一终态，取消与强杀，预算与额度，内存预算来自实测，有界输出，只读快照与私有暂存，认证的检查端点，与 krepi Job 服务和文档服务的接合，并行作业与可拆分工作，Linux 路径产物的交接。**不含**：每类作业产出的语义（检查在 S、目标与诊断在 G、编译与运行在 Y、Lake 在 W）；停止控制的界面（I10）；测量方法（Z01）；krepi 的 Job 服务、隔离 worker 与执行权机制本身（krepi 交付）。**主要目录**：`crates/krino-job/`。**研究文档**：[j-jobs-processes.md](../docs/research/krino-target/j-jobs-processes.md)。

| 代码 | 名称 | 落点 |
| --- | --- | --- |
| [J01](../docs/research/krino-target/j-jobs-processes.md#j01-三类工作进程的分权) | 三类工作进程的分权 | 0.1、0.4 |
| [J02](../docs/research/krino-target/j-jobs-processes.md#j02-作业种类与作业模型) | 作业种类与作业模型 | 0.1、0.4 |
| [J03](../docs/research/krino-target/j-jobs-processes.md#j03-作业状态机与唯一终态) | 作业状态机与唯一终态 | 0.1、0.4 |
| [J04](../docs/research/krino-target/j-jobs-processes.md#j04-取消强杀与停止) | 取消、强杀与停止 | 0.1、0.2、0.4 |
| [J05](../docs/research/krino-target/j-jobs-processes.md#j05-预算与额度) | 预算与额度 | 0.1、0.2、0.4 |
| [J06](../docs/research/krino-target/j-jobs-processes.md#j06-内存预算来自实测) | 内存预算来自实测 | 0.1、0.2、0.3、0.4 |
| [J07](../docs/research/krino-target/j-jobs-processes.md#j07-有界输出进度与消息) | 有界输出、进度与消息 | 0.1、0.4 |
| [J08](../docs/research/krino-target/j-jobs-processes.md#j08-只读快照版本绑定与私有暂存) | 只读快照、版本绑定与私有暂存 | 0.1、0.4 |
| [J09](../docs/research/krino-target/j-jobs-processes.md#j09-认证的检查端点与结论提交) | 认证的检查端点与结论提交 | 0.4 |
| [J10](../docs/research/krino-target/j-jobs-processes.md#j10-与-krepi-job-服务的接合) | 与 krepi Job 服务的接合 | 0.2、0.4 |
| [J11](../docs/research/krino-target/j-jobs-processes.md#j11-与-krepi-文档服务的接合) | 与 krepi 文档服务的接合 | 0.4 |
| [J12](../docs/research/krino-target/j-jobs-processes.md#j12-并行作业与可拆分工作) | 并行作业与可拆分工作 | 0.1、0.4 |
| [J13](../docs/research/krino-target/j-jobs-processes.md#j13-linux-路径产物的交接) | Linux 路径产物的交接 | 0.5 |

### G 源码、目标与诊断

G01–G13，共 13 个。**范围**：证明单元作为文档的源内容、问题内的逻辑上下文、IF-12 的证明对象值表示、目标与诊断作为类型化结果、源版本绑定与旧诊断过滤、UTF-8 半开字节区间与 LSP 的 UTF-16 换算、取结果的通道、增量展开与语言服务器的使用、展开进度、库变更导致的陈旧、语义记号与悬停的数据、录制的 Lean 输出。**不含**：IF-25 证明一份的契约本身（I04）；视图的绘制与交互（kosmo 的 C08、C12，I06）；检查记录的内容（S10）；语言服务器的移植（E12）。**主要目录**：`crates/krino-source/`。**研究文档**：[g-source-goals-diagnostics.md](../docs/research/krino-target/g-source-goals-diagnostics.md)。

| 代码 | 名称 | 落点 |
| --- | --- | --- |
| [G01](../docs/research/krino-target/g-source-goals-diagnostics.md#g01-证明单元作为文档的源内容) | 证明单元作为文档的源内容 | 0.1、0.4 |
| [G02](../docs/research/krino-target/g-source-goals-diagnostics.md#g02-问题内的逻辑上下文) | 问题内的逻辑上下文 | 0.1、0.4 |
| [G03](../docs/research/krino-target/g-source-goals-diagnostics.md#g03-证明对象与结果的值表示) | 证明对象与结果的值表示 | 0.1、0.4、1.0 |
| [G04](../docs/research/krino-target/g-source-goals-diagnostics.md#g04-目标状态的类型化结果) | 目标状态的类型化结果 | 0.1、0.4 |
| [G05](../docs/research/krino-target/g-source-goals-diagnostics.md#g05-诊断的类型化结果) | 诊断的类型化结果 | 0.1、0.4 |
| [G06](../docs/research/krino-target/g-source-goals-diagnostics.md#g06-源版本绑定与旧诊断过滤) | 源版本绑定与旧诊断过滤 | 0.1、0.4 |
| [G07](../docs/research/krino-target/g-source-goals-diagnostics.md#g07-utf-8-字节区间与-utf-16-位置的换算) | UTF-8 字节区间与 UTF-16 位置的换算 | 0.1 |
| [G08](../docs/research/krino-target/g-source-goals-diagnostics.md#g08-取结果的通道) | 取结果的通道 | 0.1、0.3 |
| [G09](../docs/research/krino-target/g-source-goals-diagnostics.md#g09-增量展开与语言服务器的使用) | 增量展开与语言服务器的使用 | 0.1、0.3、0.4 |
| [G10](../docs/research/krino-target/g-source-goals-diagnostics.md#g10-展开进度) | 展开进度 | 0.1、0.4 |
| [G11](../docs/research/krino-target/g-source-goals-diagnostics.md#g11-依赖与库变更导致的陈旧) | 依赖与库变更导致的陈旧 | 0.1、0.4 |
| [G12](../docs/research/krino-target/g-source-goals-diagnostics.md#g12-语义记号悬停与补全的数据) | 语义记号、悬停与补全的数据 | 0.3、0.4 |
| [G13](../docs/research/krino-target/g-source-goals-diagnostics.md#g13-录制的-lean-输出包) | 录制的 Lean 输出包 | 0.1、0.4 |

### Y 编译、运行与产物

Y01–Y11，共 11 个。**范围**：编译路线（生成 C 再经本机工具链编译链接）与 IR 解释执行，产物格式与语义，产物与源码和工具链版本的绑定，编译错误的定位，运行的输入输出与退出原因，证明与程序的标签分离，受限画布，受限模式禁止运行，主机交叉编译与设备本机编译的分工，运行的执行权。**不含**：`leanc` 与运行库在设备上的移植（E15、E03–E08）；Lake 工程（W 域）；作业机制（J 域）；输出的呈现（I09）。**主要目录**：`crates/krino-build/`。**研究文档**：[y-compile-run.md](../docs/research/krino-target/y-compile-run.md)。

| 代码 | 名称 | 落点 |
| --- | --- | --- |
| [Y01](../docs/research/krino-target/y-compile-run.md#y01-生成-c-与本机编译链接) | 生成 C 与本机编译链接 | 0.1、0.4 |
| [Y02](../docs/research/krino-target/y-compile-run.md#y02-ir-解释执行) | IR 解释执行 | 0.1、0.3 |
| [Y03](../docs/research/krino-target/y-compile-run.md#y03-产物格式与语义声明) | 产物格式与语义声明 | 0.1、0.4、1.0 |
| [Y04](../docs/research/krino-target/y-compile-run.md#y04-产物与源码工具链版本的绑定) | 产物与源码、工具链版本的绑定 | 0.1、0.4 |
| [Y05](../docs/research/krino-target/y-compile-run.md#y05-编译错误的定位) | 编译错误的定位 | 0.1、0.4 |
| [Y06](../docs/research/krino-target/y-compile-run.md#y06-运行的输入输出与退出原因) | 运行的输入、输出与退出原因 | 0.1、0.2、0.4 |
| [Y07](../docs/research/krino-target/y-compile-run.md#y07-证明与程序的标签分离) | 证明与程序的标签分离 | 0.1、0.4 |
| [Y08](../docs/research/krino-target/y-compile-run.md#y08-受限画布) | 受限画布 | 0.4 |
| [Y09](../docs/research/krino-target/y-compile-run.md#y09-受限模式下禁止运行) | 受限模式下禁止运行 | 0.1、0.4 |
| [Y10](../docs/research/krino-target/y-compile-run.md#y10-主机交叉编译与设备本机编译的分工) | 主机交叉编译与设备本机编译的分工 | 0.2、0.4 |
| [Y11](../docs/research/krino-target/y-compile-run.md#y11-运行的执行权与产物准入) | 运行的执行权与产物准入 | 0.2、0.4 |

### W Lake 工程、库集与版本政策

W01–W15，共 15 个。**范围**：Lake 工程按 krino 范围页 :68 的六种形态（krepi 0.8 条目的五类：外部 git 依赖、extern C 库、共享库目标、动态插件、调子进程的脚本，加库导入）与锁定摘要、离线重建、网络与 TLS 错误；Mathlib 的处理；预编译结果与缓存的规则；Lean 版本政策；库集的选择；冻结工程集；`lake check` 与 `lake comparator` 的取用；工具链的分发与安装位置。**不含**：`lake` 程序的移植（E16）；补丁重定基与升级演练（E19）；检查的语义（S 域）；Lake 依赖的威胁模型（Z08，W03 只写核对办法）。**主要目录**：`crates/krino-lake/`。**研究文档**：[w-lake-libraries-versions.md](../docs/research/krino-target/w-lake-libraries-versions.md)。

| 代码 | 名称 | 落点 |
| --- | --- | --- |
| [W01](../docs/research/krino-target/w-lake-libraries-versions.md#w01-lake-工程作为证明作业) | Lake 工程作为证明作业 | 0.1、0.4 |
| [W02](../docs/research/krino-target/w-lake-libraries-versions.md#w02-库导入与本地依赖) | 库导入与本地依赖 | 0.1、0.4 |
| [W03](../docs/research/krino-target/w-lake-libraries-versions.md#w03-外部-git-依赖与锁定摘要) | 外部 git 依赖与锁定摘要 | 0.1、0.4 |
| [W04](../docs/research/krino-target/w-lake-libraries-versions.md#w04-外部-c-库) | 外部 C 库 | 0.1、0.4 |
| [W05](../docs/research/krino-target/w-lake-libraries-versions.md#w05-共享库目标与动态插件) | 共享库目标与动态插件 | 0.3、0.4 |
| [W06](../docs/research/krino-target/w-lake-libraries-versions.md#w06-lake-脚本与子进程) | Lake 脚本与子进程 | 0.4 |
| [W07](../docs/research/krino-target/w-lake-libraries-versions.md#w07-离线重建与可复现) | 离线重建与可复现 | 0.1、0.4 |
| [W08](../docs/research/krino-target/w-lake-libraries-versions.md#w08-网络与-tls-错误) | 网络与 TLS 错误 | 0.4 |
| [W09](../docs/research/krino-target/w-lake-libraries-versions.md#w09-mathlib-与大型库) | Mathlib 与大型库 | 0.1、0.4、0.5 |
| [W10](../docs/research/krino-target/w-lake-libraries-versions.md#w10-预编译结果与构建缓存的规则) | 预编译结果与构建缓存的规则 | 0.1、0.4 |
| [W11](../docs/research/krino-target/w-lake-libraries-versions.md#w11-lean-版本政策) | Lean 版本政策 | 0.1、0.2、0.3、0.4、0.5、1.0 |
| [W12](../docs/research/krino-target/w-lake-libraries-versions.md#w12-库集的选择) | 库集的选择 | 0.1、0.4、1.0 |
| [W13](../docs/research/krino-target/w-lake-libraries-versions.md#w13-冻结工程集) | 冻结工程集 | 0.1、0.4 |
| [W14](../docs/research/krino-target/w-lake-libraries-versions.md#w14-lake-check-与-lake-comparator-的取用与替代) | lake check 与 lake comparator 的取用与替代 | 0.1、0.4 |
| [W15](../docs/research/krino-target/w-lake-libraries-versions.md#w15-工具链的分发与设备上的安装) | 工具链的分发与设备上的安装 | 0.1、0.4、0.5 |

### I 界面与交互

I01–I13，共 13 个。**范围**：主机期的行模式前端与命令（负责人已定，krino 第 9 题），“证明通过”的显示规则与主机措辞，状态词汇，IF-25 证明一份（负责人已定，krino 第 10 题：krino 规定、kosmo 会签），设备上建在 kosmo 控件上的证明区域（krino 作区域提供方），目标视图与诊断列表的交互数据，检查记录面板与可信徽标的数据，Unicode 缩写表与展开钩子（负责人已定，krino 第 12 题），终端与运行输出，停止控制，学习活动与考试模式中的限制，检查证明命令，证明工作台应用。**不含**：kosmo 的控件、徽标的绘制与输入法本身（kosmo 的 C07–C13、U08、K09、H05、H10）；目标与诊断的数据类型（G 域）；验收策略的语义（S09）；kosmo 框架的取用机制（Z11）。**主要目录**：`crates/krino-cli/`、`crates/krino-view/`，0.4 起 `crates/krino-region/`、`crates/krino-app/`。**研究文档**：[i-interface.md](../docs/research/krino-target/i-interface.md)。

| 代码 | 名称 | 落点 |
| --- | --- | --- |
| [I01](../docs/research/krino-target/i-interface.md#i01-主机行模式前端与命令) | 主机行模式前端与命令 | 0.1、0.3 |
| [I02](../docs/research/krino-target/i-interface.md#i02-证明通过的显示规则与主机措辞) | 证明通过的显示规则与主机措辞 | 0.1、0.4、1.0 |
| [I03](../docs/research/krino-target/i-interface.md#i03-状态词汇与显示表) | 状态词汇与显示表 | 0.1、0.4、1.0 |
| [I04](../docs/research/krino-target/i-interface.md#i04-if-25-证明一份) | IF-25 证明一份 | 0.1、0.4、1.0 |
| [I05](../docs/research/krino-target/i-interface.md#i05-证明区域的提供方) | 证明区域的提供方 | 0.4 |
| [I06](../docs/research/krino-target/i-interface.md#i06-目标视图与诊断列表的交互数据) | 目标视图与诊断列表的交互数据 | 0.1、0.4 |
| [I07](../docs/research/krino-target/i-interface.md#i07-检查记录面板与可信徽标的数据) | 检查记录面板与可信徽标的数据 | 0.4 |
| [I08](../docs/research/krino-target/i-interface.md#i08-unicode-缩写表与展开钩子) | Unicode 缩写表与展开钩子 | 0.1、0.4 |
| [I09](../docs/research/krino-target/i-interface.md#i09-终端与运行输出的呈现) | 终端与运行输出的呈现 | 0.4 |
| [I10](../docs/research/krino-target/i-interface.md#i10-停止控制) | 停止控制 | 0.1、0.4 |
| [I11](../docs/research/krino-target/i-interface.md#i11-学习活动与考试模式中的限制) | 学习活动与考试模式中的限制 | 0.4、0.5 |
| [I12](../docs/research/krino-target/i-interface.md#i12-检查证明命令与焦点分派) | 检查证明命令与焦点分派 | 0.4 |
| [I13](../docs/research/krino-target/i-interface.md#i13-证明工作台应用) | 证明工作台应用 | 0.4、0.5 |

### Z 横切工程、验证与跨项目衔接

Z01–Z16，共 16 个。**范围**：主机与 Pi 5 的实测方法，性能、存储与时延预算，负例与金样语料，验证分级，CI 与重任务，发布与标签，公开仓库的暴露复核，威胁模型与安全，krepi 的联合测试与收据，整机流程 4 的 krino 部分，kosmo 框架的取用，kalyx 证书的导出目标，kyto 的内存档与键盘意见，对 krepi 的表态与计划变更请求，仓库布局与依赖政策，范围页与 README 的状态。**不含**：各域子功能本身；krepi、kosmo、kalyx、kyto 的判据（照 TS-01 只写出处）。**主要目录**：`xtask/`、`corpus/`、`docs/`。**研究文档**：[z-engineering.md](../docs/research/krino-target/z-engineering.md)。

| 代码 | 名称 | 落点 |
| --- | --- | --- |
| [Z01](../docs/research/krino-target/z-engineering.md#z01-主机与-pi-5-的实测方法) | 主机与 Pi 5 的实测方法 | 0.1、0.2、0.3、0.4 |
| [Z02](../docs/research/krino-target/z-engineering.md#z02-性能存储与时延预算) | 性能、存储与时延预算 | 0.1、0.4、1.0 |
| [Z03](../docs/research/krino-target/z-engineering.md#z03-负例与金样语料) | 负例与金样语料 | 0.1、0.2、0.3、0.4、0.5、1.0 |
| [Z04](../docs/research/krino-target/z-engineering.md#z04-验证分级) | 验证分级 | 0.1、1.0 |
| [Z05](../docs/research/krino-target/z-engineering.md#z05-ci-与重任务) | CI 与重任务 | 0.1 |
| [Z06](../docs/research/krino-target/z-engineering.md#z06-发布标签与标签说明) | 发布、标签与标签说明 | 0.1、0.2、0.3、0.4、0.5、1.0 |
| [Z07](../docs/research/krino-target/z-engineering.md#z07-公开仓库的暴露复核) | 公开仓库的暴露复核 | 0.1 |
| [Z08](../docs/research/krino-target/z-engineering.md#z08-威胁模型与安全) | 威胁模型与安全 | 0.1、0.4、1.0 |
| [Z09](../docs/research/krino-target/z-engineering.md#z09-krepi-的联合测试与收据) | krepi 的联合测试与收据 | 0.2、0.4、0.5、1.0 |
| [Z10](../docs/research/krino-target/z-engineering.md#z10-整机流程-4-的-krino-部分) | 整机流程 4 的 krino 部分 | 0.4、1.0 |
| [Z11](../docs/research/krino-target/z-engineering.md#z11-kosmo-框架的取用) | kosmo 框架的取用 | 0.1、0.4 |
| [Z12](../docs/research/krino-target/z-engineering.md#z12-kalyx-证书的导出目标) | kalyx 证书的导出目标 | 0.1、0.4 |
| [Z13](../docs/research/krino-target/z-engineering.md#z13-kyto-的内存档与键盘意见) | kyto 的内存档与键盘意见 | 0.1 |
| [Z14](../docs/research/krino-target/z-engineering.md#z14-对-krepi-的表态与计划变更请求) | 对 krepi 的表态与计划变更请求 | 0.1、0.2、0.3 |
| [Z15](../docs/research/krino-target/z-engineering.md#z15-仓库布局依赖政策与工具链固定) | 仓库布局、依赖政策与工具链固定 | 0.1 |
| [Z16](../docs/research/krino-target/z-engineering.md#z16-范围页readme-与功能文档的状态) | 范围页、README 与功能文档的状态 | 0.1、0.2、0.3、0.4、0.5、1.0 |

## 拆分的代码

下列代码的几个部分分在几版交付，各部分的落点如下；代码目录的落点是各部分版本的并集。本表的列照 [文档元数据](../docs/governance/metadata.md) 的 L07 表，代码目录的列照 L02 表（ADR-0087 决策 1）。版本计划指向其中一部分时写部分名（如“目标全集 0.4 的 S10 的经文档服务核对部分”）；部分在实例化时可以细分，不能合并到别的版本，改落点按 [从全集到版本计划](#从全集到版本计划) 第 7 条办理。落在几版而没有写部分名的代码（如 J02 的 0.1、0.4）不列在本表，各版做什么见 [各版本的目标内容](#各版本的目标内容) 与研究文档的“版本落点”一项。

S05 的 0.3 部分是浮动内容：E13 在 0.2 的官方内核静态构建探针成功，才进 0.3 的门，否则移到 0.4（同 0.3 一节的“实例化时要问的题”第 2 条）。J06 的 0.1 部分照第 28 题：Pi 5 整板主测，CM5 8 GB 加 CM5IO 复测。0.1 的部分由 [0.1 阶段计划](krino-0.1.md) 的任务实例化。

| 代码 | 名称 | 各部分的落点 |
| --- | --- | --- |
| E01 | 端口仓库布局、上游基线与补丁集 | 0.1：目录与补丁规则部分；0.2：运行库补丁部分；0.3：前端与插件补丁部分；0.4：编译链与 Lake 补丁部分 |
| E02 | 主机交叉构建配方与自举阶段 | 0.2：运行库静态库部分；0.3：设备 lean 与检查器部分；0.4：leanc 与 lake 部分 |
| E03 | C++ 运行库与异常展开 | 0.2：异常、线程原语与 C locale 流的切片部分；0.3：完整部分 |
| E04 | libuv 的处置与事件循环 | 0.2：初始化与文件元数据部分；0.3：事件循环、定时器与信号部分；0.4：网络部分 |
| E05 | 第三方库配置 GMP、OpenSSL、mimalloc 与 CaDiCaL | 0.2：GMP 移植与 L0 部分；0.3：库的一致重建部分 |
| E07 | 信号、栈溢出与故障上报 | 0.2：软件栈深部分；0.3：保护页与故障上报部分 |
| E09 | .olean 映射与用户地址空间 | 0.1：需求部分；0.3：设备部分 |
| E13 | 独立检查器的设备构建 | 0.2：con-ron 组件测试与官方内核静态构建探针部分；0.3：两个检查器部分 |
| E17 | 分层能力矩阵与支持范围声明 | 0.1：定义部分；0.2–0.5：逐版更新部分；1.0：冻结部分 |
| E18 | 与 krepi PAL 的接口与平台需求包 | 0.1：需求 v1 部分；0.2：首样例部分；0.3–0.4：更新部分 |
| E19 | 按月跟进上游与升级演练 | 0.1：主机演练部分；0.2–1.0：逐版例行部分 |
| E21 | 引擎的组件测试与上游测试集 | 0.2：运行库子集部分；0.3：前端与检查器部分；0.4：编译链与 Lake 部分 |
| S01 | NDJSON 导出与版本头 | 0.1：主机部分；0.3：设备部分；0.4：编译 worker 部分 |
| S03 | 封存与摘要 | 0.1：主机部分；0.4：文档附件部分 |
| S04 | 指定检查器 con-ron | 0.1：主机部分；0.3：设备部分；0.4：检查 worker 部分 |
| S05 | 指定检查器官方内核 | 0.1：主机部分；0.3：设备部分（前提：E13）；0.4：检查 worker 部分 |
| S06 | 双检查器的组合、钉住与合成规则 | 0.1：规则部分；1.0：冻结部分 |
| S09 | 验收策略 | 0.1：默认策略 v0 部分；0.4：文档与受限模式部分；1.0：冻结部分 |
| S10 | 检查记录的字段与绑定 | 0.1：记录 v0 部分；0.4：经文档服务核对部分；1.0：冻结部分 |
| S11 | 检查结论与验收结论的状态模型 | 0.1：模型部分；1.0：冻结部分 |
| S12 | 可信基声明 | 0.1：声明 v0 部分；0.4：设备部分；1.0：冻结部分 |
| S13 | 检查记录的陈旧判定 | 0.1：规则部分；0.4：文档部分 |
| S14 | .olean 只作 PF-C 一侧的缓存 | 0.1：规则部分；0.4：设备部分 |
| J01 | 三类工作进程的分权 | 0.1：主机模拟部分；0.4：krepi worker 部分 |
| J04 | 取消、强杀与停止 | 0.1：主机部分；0.2：经 krepi Job 部分；0.4：设备部分 |
| J05 | 预算与额度 | 0.1：主机部分；0.2：首样例部分；0.4：设备部分 |
| J06 | 内存预算来自实测 | 0.1：Pi 5 8 GB 参考部分；0.2：首样例画像部分；0.3：退回路径的设备画像部分；0.4：设备部分 |
| J08 | 只读快照、版本绑定与私有暂存 | 0.1：主机部分；0.4：设备部分 |
| J10 | 与 krepi Job 服务的接合 | 0.2：L0 程序部分；0.4：三类 worker 部分 |
| J12 | 并行作业与可拆分工作 | 0.1：主机部分；0.4：设备部分 |
| G01 | 证明单元作为文档的源内容 | 0.1：文件部分；0.4：文档部分 |
| G02 | 问题内的逻辑上下文 | 0.1：表示与主机部分；0.4：文档部分 |
| G03 | 证明对象与结果的值表示 | 0.1：需求登记部分；0.4：实现部分；1.0：冻结部分 |
| G08 | 取结果的通道 | 0.1：主机比较部分；0.3：设备部分 |
| G09 | 增量展开与语言服务器的使用 | 0.1：主机部分；0.3：设备部分；0.4：文档部分 |
| G12 | 语义记号、悬停与补全的数据 | 0.3：设备取数部分；0.4：交 kosmo 部分 |
| G13 | 录制的 Lean 输出包 | 0.1：首包部分；0.4：更新部分 |
| Y01 | 生成 C 与本机编译链接 | 0.1：主机部分；0.4：设备部分 |
| Y02 | IR 解释执行 | 0.1：主机部分；0.3：设备部分 |
| Y03 | 产物格式与语义声明 | 0.1：声明部分；0.4：设备部分；1.0：冻结部分 |
| Y06 | 运行的输入、输出与退出原因 | 0.1：主机部分；0.2：经 krepi Job 的 L0 程序部分；0.4：设备部分 |
| Y09 | 受限模式下禁止运行 | 0.1：入口清单部分；0.4：设备部分 |
| Y10 | 主机交叉编译与设备本机编译的分工 | 0.2：首样例部分；0.4：设备部分 |
| Y11 | 运行的执行权与产物准入 | 0.2：准入记录部分；0.4：设备部分 |
| W01 | Lake 工程作为证明作业 | 0.1：主机部分；0.4：设备部分 |
| W02 | 库导入与本地依赖 | 0.1：主机部分；0.4：设备部分 |
| W03 | 外部 git 依赖与锁定摘要 | 0.1：主机部分；0.4：设备部分 |
| W04 | 外部 C 库 | 0.1：主机部分；0.4：设备部分 |
| W05 | 共享库目标与动态插件 | 0.3：设备插件部分；0.4：Lake 工程部分 |
| W07 | 离线重建与可复现 | 0.1：主机配方部分；0.4：设备部分 |
| W09 | Mathlib 与大型库 | 0.1：政策与测量部分；0.4：条件能力部分；0.5：Linux 路径部分 |
| W10 | 预编译结果与构建缓存的规则 | 0.1：规则部分；0.4：设备部分 |
| W11 | Lean 版本政策 | 0.1：政策部分；0.2–0.5：逐版锁定部分；1.0：冻结部分 |
| W12 | 库集的选择 | 0.1：主机部分；0.4：设备部分；1.0：冻结部分 |
| W14 | lake check 与 lake comparator 的取用与替代 | 0.1：主机部分；0.4：设备部分 |
| W15 | 工具链的分发与设备上的安装 | 0.1：立场与尺寸部分；0.4：设备部分；0.5：Linux 路径部分 |
| I01 | 主机行模式前端与命令 | 0.1：主机部分；0.3：设备 shell 部分 |
| I02 | 证明通过的显示规则与主机措辞 | 0.1：主机措辞部分；0.4：设备部分；1.0：冻结部分 |
| I03 | 状态词汇与显示表 | 0.1：词汇部分；0.4：kosmo 显示部分；1.0：冻结部分 |
| I04 | IF-25 证明一份 | 0.1：v0 部分；0.4：v1 部分；1.0：冻结部分 |
| I06 | 目标视图与诊断列表的交互数据 | 0.1：录制部分；0.4：设备部分 |
| I08 | Unicode 缩写表与展开钩子 | 0.1：缩写表与需求部分；0.4：设备部分 |
| I10 | 停止控制 | 0.1：行模式部分；0.4：设备部分 |
| I11 | 学习活动与考试模式中的限制 | 0.4：受限模式部分；0.5：学习活动部分 |
| I13 | 证明工作台应用 | 0.4：应用部分；0.5：桌面联合部分 |
| Z01 | 主机与 Pi 5 的实测方法 | 0.1：Pi 5 8 GB 的 Linux 参考部分；0.2：首样例部分；0.3–0.4：设备部分 |
| Z02 | 性能、存储与时延预算 | 0.1：参考部分；0.4：设备预算部分；1.0：冻结部分 |
| Z03 | 负例与金样语料 | 0.1：首批部分；0.2–1.0：逐版补充部分 |
| Z04 | 验证分级 | 0.1：分级部分；1.0：复核部分 |
| Z08 | 威胁模型与安全 | 0.1：v0 部分；0.4：设备部分；1.0：冻结部分 |
| Z10 | 整机流程 4 的 krino 部分 | 0.4：设备收据部分；1.0：重验部分 |
| Z11 | kosmo 框架的取用 | 0.1：登记与复核部分；0.4：取用部分 |
| Z12 | kalyx 证书的导出目标 | 0.1：需求部分；0.4：设备上按普通证明作业检查部分 |
| Z14 | 对 krepi 的表态与计划变更请求 | 0.1：首批请求部分；0.2：第二批请求部分；0.3：第三批请求部分 |
| Z16 | 范围页、README 与功能文档的状态 | 0.1：复核部分；0.2–1.0：逐版状态部分 |

## 跨项目条目

本节列出每个相关项目给 krino 的与要 krino 给的东西、出处与时点。对方的判据只写出处，不替对方写（TS-01）。“首批”“第二批”“第三批”指 Z14 的三批（[从全集到版本计划](#从全集到版本计划) 第 3 条）。

### krepi

| 方向 | 内容 | 出处 | 时点 | krino 的代码 |
| --- | --- | --- | --- | --- |
| krepi 给 krino | PAL、sysroot 与 Job 服务（预算、取消、隔离 worker、终态） | `koine@5e653aa1:plans/krepi-target-scope.md:793`；krepi AP04–AP07 | krepi 0.2、0.4 | J10、E18 |
| krepi 给 krino | Lean 首样例的平台一侧与门第 1 项的收据 | `koine@5e653aa1:plans/krepi-target-v0.4.md:45` | krepi 0.4 | Z09、Y06、J04 |
| krepi 给 krino | 进程与管道、glibc 与动态装载 | krepi 0.7 的相应条目 | krepi 0.7 | E12、E14 |
| krepi 给 krino | 三类 worker、执行权策略、文档级 checker 绑定、KM02 的地址空间、原生 Lean 工具链的平台一侧、本机 clang 与 lld | `koine@5e653aa1:plans/krepi-target-v0.8.md:48`；`koine@5e653aa1:plans/krepi-target-codes.md:558`、`:620`；LG14、LG15、LG18、SL04 | krepi 0.8 | J01、J09、J11、E09、E15 |
| krepi 给 krino | 官方 Lean 经 Linux 路径的兼容层与收据；Q-107 的答复 | `koine@5e653aa1:plans/krepi-target-v0.9.md:63`；`koine@5e653aa1:plans/krepi-target-v0.8.md:82` | krepi 0.9 | E20、J13 |
| krino 给 krepi | Q-065 的答复：引擎端口（含运行库与 Lake）在 krino；端口与配方的分界；请改写“归属待定”一行 | `koine@5e653aa1:plans/krepi-target-v0.2.md:104`；`koine@5e653aa1:plans/krepi-target-scope.md:744`、`:793`；第 3 题 | 立项 ADR 合入即告知；首批 | E01、Z14 |
| krino 给 krepi | 平台需求包 v1（≥47 位用户地址空间，作 KM02 重排的输入，第 20 题；栈与故障、C++ 运行库切片、用量查询、协作取消的接口、不可变交付的普通文件语义、文件后备页的记账） | E18 的内容；KM02、KM14、KO-QB14 | 首批（krepi 0.2 实例化之前），之后逐批更新 | E18、E09、E08、S03、J06 |
| krino 给 krepi | LG15 的改写：PF-K 读封存的 NDJSON 导出与清单，不读 `.olean`；负例一改为“改掉封存导出的一个字节”，另加“PF-K 收到 `.olean`，拒绝”；交付物一句的分界 | `koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:951`、`:967`；第 4 题 | 首批 | S14、J01 |
| krino 给 krepi | LG04 首样例两条负例的改写；“可取消”的读法；首样例改用 GMP（LG04 原推荐内建大数），Q-066 的运行库依赖加 GMP 一项 | `koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:342`；`koine@5e653aa1:plans/krepi-target-v0.4.md:45`、`:67`；第 21 题 | 首批 | E07、E05、Y06、J04 |
| krino 给 krepi | GMP（LGPLv3，静态链接进 `lean` 与 L0 程序）的许可：请列进 SL23 的许可分析，并在签名包设计中给使用者安装自建构件的途径（LGPLv3 第 4 条 (e)） | ADR-0023 G-04（`koine@5e653aa1:docs/decisions/0023-krepi-proof-gate.md:119`）；SL23；第 21 题 | 首批 | E05、Z15、Z06 |
| krino 给 krepi | 版本线与缓存的前提：krepi 0.2 的应用一侧 Lean 版本以 krino 的锁为输入（第 22 题）；原生路径的 Mathlib 缓存由 krino 主机流水线按端口的同一配置构建、krepi 按签名包分发、只用于 PF-C（第 23 题），因端口格式中立、开 GMP，可与官方缓存对照（第 21 题）；版本刷新加“krino 的锁变化”一触发 | LG-QB1（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:206`）、LG-QB17（`:1087`）、LG24 | 首批 | W10、W11 |
| krino 给 krepi | PF-C 与运行的定义（LG-QB18 的答复三点） | `koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:983` | 首批 | Y01、Y02 |
| krino 给 krepi | 受限模式的入口清单与执行需求表（关 PF-R、本机编译、插件与 Lake 脚本；krino 另在 PF-C 拒绝 `#eval` 一类命令；展开期执行保留并如实声明，第 26 题；撤回执行授权截不住 IR 解释执行；文档内证明单元的 PF-C 默认不授执行权，第 27 题） | SL04（`koine@5e653aa1:docs/research/krepi-target/sl-security-lifecycle.md:347`）、SL17（`:998`） | 首批作为需求，第二批（krepi 0.6 实例化之前）修订 | Y09、Y11、J01（第 26、27 题） |
| krino 给 krepi | Q-081 的立场：工具链放槽外的签名已安装包，至多两版并存（推荐默认，第 29 题）；尺寸参考值 | `koine@5e653aa1:plans/krepi-target-v0.5.md:63` | 首批；第二批（krepi 0.5 实例化之前）更新 | W15、Z02 |
| krino 给 krepi | krino 怎样进镜像（AP-QB19）：submodule 锁 krino 版本标签所指的固定提交 | `koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:799` | 首批 | W15 |
| krino 给 krepi | “L1 可先在 krepi 0.6”所需平台能力（KM02 的映射语义、LG02 的 Lean 部分）前移的评估请求 | `koine@5e653aa1:plans/krepi-target-codes.md:558` | 第二批 | E09、E11 |
| krino 给 krepi | Q-098（原生 Lean 要哪些部分：底线 L1 加 L1″，流程 4 另要 L2 与语言服务器）、Q-107、Q-108、形式化系统 ADR 的参与、0.8 实例化第 13 与第 15 题、AP11 的预绑定端点与两步绑定 | `koine@5e653aa1:plans/krepi-target-v0.8.md:7`、`:77`–`:90`；`koine@5e653aa1:docs/research/krepi-target/ap-application-platform-services.md:768` | 第三批（krepi 0.8 实例化之前） | E17、J13、W09、W12、Z10、J09 |
| krino 给 krepi | 联合测试的输入：L0 样例与期望（krepi 0.4）、流程 4 场景与冻结工程（krepi 0.8）、Linux 路径的期望（krepi 0.9）；桌面联合验收是否含 krino 的提请 | `koine@5e653aa1:plans/krepi-target-v0.8.md:29`、`:55`、`:90`；`koine@5e653aa1:plans/krepi-target-v0.9.md:53` | krino 0.2、0.4、0.5；提请随第三批 | Z09、Z10、I13 |

### kosmo

| 方向 | 内容 | 出处 | 时点 | krino 的代码 |
| --- | --- | --- | --- | --- |
| kosmo 给 krino | 代码编辑器、诊断显示、终端、输出视图、停止控件、诊断列表与目标视图、受限画布宿主；证明区域与检查记录（U08）；区域协议与作业、文档客户端 | kosmo 的 C07–C13、U08、U14、W12、W14；`koine@5e653aa1:plans/kosmo-target-scope.md:551` 一节 | kosmo 编程与证明版（与 krepi 0.8 配对）的早期检查点 | I05、I06、I09、I10、I12 |
| kosmo 给 krino | 框架的取用：首次发布之前按 submodule 锁 kosmo 的标签提交，之后经 crates.io | `koine@5e653aa1:plans/kosmo-target-scope.md:967`；ADR-0033:456 | krino 首次取用框架时（0.4） | Z11 |
| kosmo 给 krino | 展开钩子（编辑器或输入法） | kosmo 的 C07、K09（`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:230`）；第 12 题 | kosmo 编程与证明版实例化的输入 | I08 |
| krino 给 kosmo | IF-12 补登（证明对象的值表示，含问题头的上下文，源内容只用 LF） | `koine@5e653aa1:plans/kosmo-target-scope.md:953` | krepi 0.2 实例化之前（krino 0.1） | G03、G02 |
| krino 给 kosmo | IF-25 证明一份 v0（目标快照、诊断、进度、检查记录与状态），krino 规定、kosmo 会签；`koine@5e653aa1:docs/architecture/interfaces.md:40` 的规定方一句随立项 PR 改写（ADR-0087 决策 27），kosmo 的会签待 kosmo 的项目会话答复；与 kosmo 结构化数学版队首的 IF-25 主机切片对齐 | `koine@5e653aa1:docs/architecture/interfaces.md:40`；`koine@5e653aa1:plans/kosmo-target-scope.md:585`；第 10 题 | v0 在 krino 0.1；v1 在 0.4；冻结在 1.0 | I04 |
| krino 给 kosmo | 录制的 Lean 输出包（目标、诊断、进度、语义记号与悬停），只作测试数据 | `koine@5e653aa1:docs/research/kosmo-target/c-controls.md:1135`、`:1142` | krino 0.1 首包；换锁时重录 | G13、I06 |
| krino 给 kosmo | UD-20（诊断位置用 UTF-8 字节半开区间，krino 换算）与 UD-26（README 与范围页）的解除条件已满足，告知；关闭由 kosmo 登记 | `koine@5e653aa1:progress/projects/kosmo-0.1.md:285`、`:290` | krino 0.1 | G07、Z16、Z11 |
| krino 给 kosmo | 证明区域类型与 U08 的分工（kosmo 绘制控件与徽标，krino 作区域提供方）；Y08 要求把证明一方列入 IF-26 的参与方 | `koine@5e653aa1:docs/research/kosmo-target/w-framework-core.md:990`；`koine@5e653aa1:docs/architecture/interfaces.md:41` | kosmo 编程与证明版实例化的输入 | I05、Y08 |
| krino 给 kosmo | ADR-0033:456 的复核结论（krino 0.1 不取用框架，首次取用在 0.4，按 submodule 过渡） | `koine@5e653aa1:docs/decisions/0033-kosmo-long-term-plan.md:456` | 立项 ADR | Z11 |
| krino 给 kosmo | 缩写表（krino 给表，kosmo 给钩子） | 第 12 题 | krino 0.1 | I08 |

### kalyx

| 方向 | 内容 | 出处 | 时点 | krino 的代码 |
| --- | --- | --- | --- | --- |
| krino 给 kalyx | 导出目标需求：Lean 4、版本跟随 krino 的锁、尽量只用核心库；允许附一个钉住版本、自包含、无自定义公理的支持库，作为依赖闭包的一部分检查；依赖 Mathlib 的导出只作条件能力 | `koine@5e653aa1:plans/kalyx-target-scope.md:176`；第 11 题 | kalyx 0.4 实例化之前（krino 0.1） | Z12 |
| kalyx 给 krino | P7 证书导出的 Lean 文件；krino 当普通证明作业检查，不专设版本 | 同上 | kalyx 0.4 之后；设备上随 krino 0.4 | Z12 |

### kyto

| 方向 | 内容 | 出处 | 时点 | krino 的代码 |
| --- | --- | --- | --- | --- |
| krino 给 kyto | 内存档意见：请把 CM5 16 GB 列为候选，附 8 GB 的测量（Pi 5 整板主测、CM5 8 GB 复测，第 28 题）与可做、不可做的工作；一并请看 eMMC 容量（工具链解包 3,126 MiB，CM5 现为 32 GB eMMC） | ADR-0041 决策 21（kyto 0.3 队首的 CM5 变体比较）；`koine@5e653aa1:docs/decisions/0039-kyto-form-families-and-cm5-platform.md:64`；第 8 题 | kyto 0.3 实例化之前；测量排在 krino 0.1 前部 | Z13、Z01、Z02 |
| krino 给 kyto | 键盘意见：符号由编辑器的缩写展开，键盘只需 ASCII 高效（反斜杠、Tab、常用记号单键可达） | `kyto/0.1/E00/T01`（正在进行，`koine@5e653aa1:progress/projects/kyto-0.1.md:29`）；第 12 题 | 立项 ADR 合入后立即交 | Z13、I08 |
| kyto 给 krino | 8 GB 参考板：Pi 5 整板主测，已购的 CM5 8 GB 加 CM5IO 复测（第 28 题；前提 Pi 5 整板为 8 GB，第 32 题已答） | ADR-0039:64 | krino 0.1，赶在 kyto 0.3 比较内存档之前 | Z01 |

## 覆盖核对

### CAP-21 与整机流程 4

| 来源 | 代码 | 版本 |
| --- | --- | --- |
| CAP-21 形式化工作台（原生路径） | 八域全部；设备上的主体在 E11–E16、S、J、I05、I13 | 0.4（krepi 0.8 门第 2 项部分关闭 CAP-21） |
| CAP-21 形式化工作台（官方工具链经 Linux 路径） | E20、J13 | 0.5（krepi 0.9 整项关闭） |
| 整机流程 4（编程与证明）的 krino 部分：在文档中运行证明作业、读带版本的诊断、超限时停止、界面保持可编辑、保存源内容与明确的结果状态（krino 范围页 :149–:153） | Z10、J02–J04、G05、G06、G10、I05、I10、I12、S10 | 0.4；1.0 重验 |
| CAP-13 与 Python 并行、文档级调用 | J10–J12 | 0.2、0.4 |
| CAP-19 受限使用模式 | Y09、I11、S09 | 0.1（入口清单）、0.4 |
| CAP-20 学习活动与问答 | I11 | 0.5 |

### krino 范围页的能力

| 能力行（krino 范围页） | 代码 | 首个版本 | 设备版本 |
| --- | --- | --- | --- |
| Formal source in documents（:61） | G01、G02、G03 | 0.1（文件与表示） | 0.4（文档） |
| Goals and diagnostics（:62） | G04–G07、G10、I04、I06 | 0.1 | 0.3（设备取数）、0.4 |
| Elaboration（:63） | E11、E12、G08、G09、Y07 | 0.1（主机） | 0.3 |
| Proof checking（:64） | S01–S08、S12、J01、E13 | 0.1（主机） | 0.3（检查器）、0.4（PF-K） |
| Check records（:65） | S09–S11、I02、I07 | 0.1（v0） | 0.4（经文档服务核对）；1.0 冻结 |
| Compiling（:66） | Y01、Y02、Y03、Y05、E15 | 0.1（主机） | 0.2（交叉，非证据）、0.4（本机） |
| Running（:67） | Y04、Y06、Y07、Y09、Y11 | 0.1（主机） | 0.2（L0）、0.4 |
| Lean and Lake projects（:68） | W01–W10、W14、E16 | 0.1（主机） | 0.4；0.5（Linux 路径） |
| Proof jobs in documents（:69） | J02–J04、J07、J08、J11、I12 | 0.1（主机模拟） | 0.4 |
| Parallel jobs（:70） | J12 | 0.1（主机） | 0.4 |

范围页的规则、整机流程与开放问题逐条的落点见下一节；TI-Nspire 兼容不设代码。

### 范围页的规则、整机流程与开放问题

范围页的规则（:74–:145）、整机流程（:149–:153）与开放问题（:157–:188）逐条的落点。

| 来源 | 代码 |
| --- | --- |
| 规则：四种能力分开、各记支持范围与测试结果（:74–:83） | I03、S11、Y07、E17 |
| 规则：三类 worker 的分权（:85–:92） | J01、J08、J05 |
| 规则：检查器独立受限、认证端点（:93–:95） | J01、J09 |
| 规则：检查进程不装插件、不持执行权；原生求值属可信基（:96–:100） | J01、S07、S12、E13 |
| 规则：只有认证会话提交、文档服务核对（:101–:107） | J09、S10、S03 |
| 规则：“Proof passed”只在策略满足时（:108–:114） | S09、I02、I03、I11 |
| 规则：检查器内核是可信基、不是 casξ 内核（:115–:116） | S12 |
| 规则：阶段合并要如实记录（:117–:119） | S12 |
| 规则：整条链在设备上，主机辅助只用于开发（:120–:127） | Y10、E17、W10、E02 |
| 规则：受限模式关程序执行（:128–:130） | Y09、I11 |
| 规则：结果按源版本显示、带版本、不是序列化内存、库变更即陈旧（:131–:135） | G06、G03、S14、S13、G11 |
| 规则：不阻塞界面、受限画布、有界输出、停止可用、预算来自实测（:136–:142） | I05、Y08、J07、I10、J06 |
| 规则：Lake 依赖是工作区代码（:143–:145） | W03、Z08 |
| 整机流程：Programming and proof（:149–:153） | Z10、J04、G06 |
| 未决：形式化系统、版本与库集（:157–:159） | W11、W12 |
| 未决：产物格式与可信基（:160–:164） | Y03、S12 |
| 未决：端口所在仓库（:165–:170） | E01（负责人已定，krino 第 3 题） |
| 未决：kalyx 证书（:171–:174） | Z12（负责人已定，krino 第 11 题） |
| 未决：GUI、显示与输入栈（:175–:177） | I05、Z11、Z16 |
| 未决：屏幕、键盘与形态（:178） | I08、Z13 |
| 未决：响应时间与预算（:179–:182） | Z02、J06 |
| 未决：TI-Nspire 兼容（:183–） | 不设代码：`.tns` 读写不是计划功能（范围页原文）；“排版式证明模板不是机检证明”由 I02 覆盖 |

### 能力目录

| 来源 | 代码 |
| --- | --- |
| CAP-21 形式化工作台 | 全部八域；主体在 krino（`koine@5e653aa1:plans/kosmo-target-scope.md:907`）；原生路径 0.4、Linux 路径 0.5（E20、J13） |
| CAP-13 编程与用户库（与 Python 并行、文档级调用） | J12、J10、J11 |
| CAP-19 受限使用模式 | Y09、I11、S09 |
| CAP-20 学习活动与问答（参考答案与评分不是证明） | I11 |

### krepi 计划中点名 Lean、Lake 或 krino 的条目与代码

| 来源 | 代码 |
| --- | --- |
| 0.4「并行作业，Python 与 Lean 首样例」；门第 1 项（`koine@5e653aa1:plans/krepi-target-v0.4.md:45`） | E02–E08、Y06、Y10、J04、J10、Z09 |
| 0.8「Lean 与形式化工作台」（`koine@5e653aa1:plans/krepi-target-v0.8.md:48`） | J01、W01–W08、W13、S01–S14 |
| 0.8 门第 2 项（CAP-21 原生路径）、门第 3 项（流程 4 收据，`:29`、`:55`） | Z09、Z10、I13 |
| 0.9 门第 3 项（官方 Lean 经 Linux 路径，`koine@5e653aa1:plans/krepi-target-v0.9.md:63`） | E20、J13、Z09 |
| 1.0 联合验收（`koine@5e653aa1:plans/krepi-target-v1.0.md:22`） | Z09、Z10 |
| 1.1 限定关闭的余项 | Z09（缺到 1.0 的部分由 krepi 限定关闭，krino 不设 1.1 版） |
| LG01 引擎选型、版本基线与组件归属 | E01、W11、W12 |
| LG02 平台适配层与运行时准入 | E18、E07、E08、J10 |
| LG04 Lean 首样例与运行库依赖 | E02–E08、Y10 |
| LG14 原生 Lean 工具链的移植 | E10–E13、E15、E21、Z14 |
| LG15 证明三门与证明进程的分权 | J01、S01、S07、S14、Z03 |
| LG16 Lake 工程的设备上构建与离线重建 | W01–W08、E16 |
| LG17 大型证明库的预编译缓存 | W09、W10 |
| LG18 设备本机 C/C++ 工具链 | E15、Y01 |
| LG19 构建工具闭包 | W06 |
| LG21 运行时生成代码与执行权 | E10、E14、Y11 |
| LG23 Linux 路径上的语言生态验收 | E20 |
| LG24 上游跟进、许可核对与支持范围声明 | E17、E19、W11、E01 |
| AP06、AP07 Job 的预算与并行 | J05、J12 |
| AP11 语言运行时与文档、Job 的接合 | J09、J10、J11、S03、S10 |
| KM02 容量重定与大内存布局 | E09 |
| KM16、KM24 内存耗尽与内存画像 | J06、Z01 |
| KS03、KS06、KS13、KO17 记账、额度与并行度 | J05、J12 |
| NW16 语言生态的联网接线 | W08 |
| RT05 线程化与静态 TLS | E06 |
| SL04 执行授权策略 | Y11、J01、E14 |
| IF-14 运行时准入 | E18、J10 |
| Q-065 端口与配方的仓库 | E01、Z14 |
| Q-066 首样例的三项运行库依赖 | E03、E04、E05 |
| Q-081 大件内容的存放 | W15、Z02 |
| Q-098 原生 Go 与原生 Lean 的复核 | Z14、E17 |
| Q-107 Linux 进程的通路 | J13、Z14 |
| Q-108 Mathlib 的验收 | W09、W10、Z14 |
| LG-QB1 两条 Lean 版本线；LG-QB18 PF-C 的定义；AP-QB19 怎样进镜像（krepi 0.2 实例化时的 B 组） | W11、Y01、W15 |
| ADR-0020 决策 7（PF-K 不持可执行内存权）、决策 11 的 X6 | J01、E13、Y11、W03、Z08 |
| 0.8 队首的形式化系统 ADR（`koine@5e653aa1:plans/krepi-target-v0.8.md:7`） | W11、W12、Z14 |
| 跨项目条目：证明工作台 krino（`koine@5e653aa1:plans/krepi-target-scope.md:827`） | I13、Z09 |

### kosmo 中点名 krino 的代码与条目

kosmo 的代码在本节写裸码（来源一列），指 kosmo 目标全集的代码。

| 来源 | 代码 |
| --- | --- |
| C07 代码编辑器内核 | G01、I08、G12 |
| C08 词法高亮、结构与诊断显示 | G05、G06、G07、G12 |
| C09、C10 终端仿真与作业输出视图 | I09、J07 |
| C11 区域内的停止控件与作业状态 | I10、J04 |
| C12 诊断列表与证明目标视图 | G04、G05、G13、I06 |
| C13 受限画布宿主 | Y08 |
| U06 建在框架上的 kamp、kyklo、krino | I13、Z11 |
| U08 证明区域与检查记录 | I05、I07、I02、S10、I04 |
| U12、U13 交互终端与编程应用 | I09 |
| U14 Python 与 Lean 工作进程的界面政策 | I07、Y08 |
| U19 学习活动 | I11 |
| W12 区域协议；W14、W15 作业与文档客户端 | I05、I12、J02、J03 |
| K09 文本输入与输入法 | I08 |
| H05 全局停止；H10 受限模式界面 | I10、Y09 |
| N13 问题隔离、显式导入与库引用；N17 IF-12 | G02、G03 |
| J01、J02 SDK 与首次发布 | Z11 |
| Z21 流程 4 的 kosmo 部分 | Z10 |
| IF-12 值表示需求（krino 立项时补登，`koine@5e653aa1:plans/kosmo-target-scope.md:953`） | G03 |
| IF-25 视图数据契约（`koine@5e653aa1:plans/kosmo-target-scope.md:967`） | I04 |
| UD-20 诊断位置的单位 | G07 |
| UD-26 三仓 README 与范围页 | Z16 |
| ADR-0033 复核条件（首次发布之前立项） | Z11 |
| 编程与证明版的前提“krino 立项”（`koine@5e653aa1:plans/kosmo-target-scope.md:564`、`:578`） | I05、Z11 |

### kalyx 与 kyto 的条目

| 来源 | 代码 |
| --- | --- |
| kalyx 0.4 的 P7 证书与导出 | Z12 |
| kyto 的 CM5 内存档 | Z13、W09 |
| kyto 的横握产品键盘选型 | I08、Z13 |

研究列出的风险与探针各在研究文档相应代码的“风险”与“验证方法”两项，本文不另列。

## 决定事项

负责人已定（2026-12-08），引用写作“负责人已定（krino 第 n 题，2026-12-08）”；全部题号与原话见 [ADR-0087](../docs/decisions/0087-krino-project.md)。第 13–15 题与第 30 题是研究与修订的安排，不进本文；第 32 题答复负责人那块 Pi 5 整板为 8 GB，是第 28 题的前提，记在第 28 题一行；第 31、33–38 题批准立项、定编号、合并与立项 PR 的安排，见 ADR-0087 与 [krino 交付计划](krino.md)。

| 题 | 决定（选项原话见 ADR-0087） | 落在 |
| --- | --- | --- |
| 1 | 现在立项并做主机检查台；0.1 写代码 | 0.1 一节；I01、Z06 |
| 2 | 立项即定完整版本结构（照 kalyx ADR-0024） | 立项 ADR 写六版的门；本文的版本总表与各版一节；不进代码 |
| 3 | Lean 引擎移植（含运行库与 Lake）放进 krino，对 krepi Q-065 提前作答；选项文字“krino 要承担按月跟进补丁” | E01–E21、Z14；端口与配方的分界 |
| 4 | 导出加双检查器加分析器：封存 NDJSON 导出；con-ron 与官方内核都要接受；分析公理、`sorry`、`_native` 并对照陈述；`.olean` 只作缓存；默认只认三条标准公理 | S01–S14；J01、J09；研究的读法见 0.1 的范围说明 |
| 5 | 六版：0.1 主机检查台、0.2 运行库端口（krepi 0.4）、0.3 设备前端与检查器（krepi 0.7）、0.4 设备工作台（krepi 0.8 加 kosmo 编程与证明版）、0.5 Linux 路径与桌面联合（krepi 0.9）、1.0 只配 krepi 1.0 | 版本总表；选项文字之外的展开见第 19 题 |
| 6 | 立项时就转公开 | Z07、Z16；次序见第 16 题 |
| 7 | N=2，本会话作项目会话；不设证明角色 | Z04；立项 ADR |
| 8 | 门不依赖整库 Mathlib，实测后再议 16 GB；0.1 在 Pi 5 8 GB 实测；请 kyto 把 CM5 16 GB 列为候选 | W09、W13、J06、Z01、Z13 |
| 9 | 主机期只做行模式，GUI 等 kosmo 编程与证明版 | I01、I05 |
| 10 | IF-25 的证明一份由 krino 规定、kosmo 会签 | I04 |
| 11 | kalyx 证书：表态导出目标，当普通证明作业检查，不专设版本 | Z12 |
| 12 | Unicode 符号用缩写展开：krino 给表、kosmo 给钩子，并作为意见提给 kyto 的键盘选型 | I08、Z13 |
| 16 | 转公开：0.1 首个任务删 README:86 并加 CONTRIBUTING 的私有仓库一节；正式检索模式加 gitleaks 查全部可达提交；负责人接受 krino#1、krino#2 引用中只透露“存在 kyklo 仓库”的残留；再转公开，开 secret scanning、push protection 与 fork PR 审批，回读 | Z07、Z16；0.1 的配对与外部前提；0.1 阶段计划的首两个任务 |
| 17 | 0.1 是 18 个任务加检查点 `v0.1.0-dev.1`（PR 上限约 72；检查点在主机检查链、记录 v0 与给 kosmo、krepi 的输入之后，供 krepi 0.2 实例化前锁定） | 0.1 一节；Z06 |
| 18 | 各版的门只认 krino 组件证据；缺的平台能力作浮动内容，krepi 收据只引用，未到写“设备验收：等待” | 读法一节；各版的门；Z06、Z09、Z10、E17 |
| 19 | 第 5 题的展开全部确认：0.1 的输入在 krepi 0.2 实例化前交；L1 可先在 krepi 0.6；L0–L7 各层的分配；流程 4 收据即 krepi 0.8 门第 3 项；1.0 冻结记录格式、IF-25 与验收策略 | 版本总表；0.3、1.0 两节；E11、Z09、Z10 |
| 20 | 请 krepi 提供 ≥47 位用户地址空间，随首批需求交，作 KM02 重排的输入；不动 `.olean` 格式 | E09、E18、Z14 首批；0.3 的配对 |
| 21 | 只用格式中立的补丁并开 GMP：保留上游 githash，可复用官方缓存（负责人没有选研究的推荐“补丁后提交作 githash，发布构建开检查，设备用内建大数”） | E01、E02、E05、E13、E19、E20、S12、S14、W10、Z06、Z14、Z15；0.2 一节 |
| 22 | 每月在主机上重定基并跑子集，补丁版必跟；每个检查点评估换锁，锁龄≤6 个月，换次版本经计划变更；krepi 0.2 的应用一侧 Lean 以 krino 的锁为输入 | E19、W11、Z14；“从全集到版本计划”第 8 条 |
| 23 | 大型库缓存的收窄读法：工程自己的文件在本机构建；大型库缓存由 krino 主机流水线按端口同一配置构建、krepi 按签名包分发，只用于 PF-C；PF-K 仍检查整个依赖闭包的导出 | W09、W10；0.4 的实例化题 |
| 24 | 一个问题的证明单元按文档次序组成一个虚拟模块，导入与选项放问题头；编辑时只重新展开改动处及其后 | G01–G03（IF-12 补登） |
| 25 | 设“相对于所列假设成立”：只在官方内核接受、con-ron 因非标准公理拒绝作答、分析器列全假设时给出；永不显示为证明通过；受限模式可关掉 | S09、S11、I02、I03 |
| 26 | 受限模式关 PF-R、本机编译、插件与 Lake 脚本（krepi 在服务入口关；krino 另在 PF-C 拒绝 `#eval` 一类命令作辅助）；展开期的执行保留并如实声明 | Y09、I11、S12 |
| 27 | 文档内证明单元的 PF-C 默认不授执行权，只在 Lake 工程中授予；需要的报 `NeedsExecRight`，与 krepi SL04 策略表一致 | J01、Y11 |
| 28 | 0.1 的 8 GB 参考实测：Pi 5 整板主测，CM5 8 GB（加 CM5IO）复测；要赶在 kyto 0.3 比较内存档之前；前提“Pi 5 整板为 8 GB”由第 32 题答复（8 GB） | Z01、J06、Z13 |
| 29 | 24 项推荐默认写进立项 ADR 的“默认”表，以后仍可逐条否决；大数一项改为 GMP | 下表；立项 ADR |

### 立项 ADR 的“默认”表

负责人已定（krino 第 29 题，2026-12-08）：下列 24 项写进立项 ADR（[ADR-0087](../docs/decisions/0087-krino-project.md)）的“默认”表，以后仍可逐条否决；“设备大数”一项照第 21 题改为 GMP（选项原话为“接受，大数一项改 GMP”）。

| 事项 | 默认 | 代码 |
| --- | --- | --- |
| 官方内核的二进制 | `leanchecker-paranoid`（同一程序，静态链接） | S05、E13 |
| 因资源拒绝作答 | 判为不满足，可在更大预算下重试，永不放宽为单检查器接受 | S06 |
| 没有可用的 con-ron 时 | 不升级 Lean；替补检查器只经负责人批准的策略变更；锁龄到 6 个月（第 22 题）仍没有可用组合时，在该检查点经计划变更交负责人定 | S06、W11 |
| 验收策略由谁定义 | krino 定义默认策略与一组更严的命名策略，文档从中选，受限模式加严，取最严 | S09 |
| 记录的陈旧 | 1.0 之前绑定整个依赖闭包 | S13 |
| 作业粒度 | 一次用户请求一个父作业；交互展开会话单列为长寿作业 | J02 |
| 两个检查器的调度 | 默认串行且两个都跑完 | J06、S06 |
| 被新版本取代的作业 | `cancelled`，原因 Superseded，不新设终态 | J03 |
| PF-R 的解释运行 | 驱动程序导入 PF-C 的模块并调 `Lean.runMain`，0.1 做原型 | Y02 |
| panic 的默认 | 照 Lean 的本义继续并计数，可选“panic 即终止” | Y06 |
| 受限画布 | 0.4 先交图像结果，绘制命令等 IF-26 定形 | Y08 |
| IF-25 目标快照 | 结构骨架加纯文本叶子，标注预留 | G04、I04 |
| G12 的补全 | 只交语义记号与悬停，补全只作可选数据登记 | G12 |
| “检查证明”的默认范围 | 光标处的顶层声明及其依赖闭包，另设“检查整个单元” | I12 |
| 主机措辞 | “Policy met (host check, no document service)” 一类，不出现 verified | I02 |
| 缩写表 | 以上游表为基础、按提交锁定、保留 Apache-2.0 许可与来源，另加 krino 的补充 | I08、Z15 |
| U08 的执行分工 | kosmo 负责控件与徽标的可信绘制；krino 作区域提供方，负责装配、数据、IF-25 与验收策略 | I05 |
| Q-081 的立场 | 槽外的签名已安装包，至多当前与上一版两版并存 | W15 |
| CI | 核心库小语料进 required 检查（目标 10 min、上限 20 min），大语料与端口构建放周期作业 | Z05 |
| 验证分级 | 到 1.0 只用 A0–A1，1.0 时复核 | Z04 |
| 第 8 题的读法 | 门的冻结工程完全不依赖 Mathlib，部分导入只作测量与条件能力 | W09、W13 |
| 设备大数 | GMP（第 21 题）：GMP 6.3.0 为 krepi 目标交叉构建，默认 `mpn/arm64` 汇编档、通用 C 档作对照；静态链接，履行 LGPLv3 的义务 | E05 |
| 陈述侧导出的办法 | 源码改写：PF-C 报告证明体区间，可信代码换成 `sorry`，另起一个不装插件、不预编译的作业展开并导出；单独的陈述单元在 0.5 学习活动中另加 | S02、S08 |
| E19 的深度 | 每月在主机上重定基、构建、跑主机子集与中立性检查；只在换锁时重验设备 | E19 |

## 未决事项

本节没有交负责人的题，只有两类：实测才能回答的未知，以及要别的项目决定的事。各版“实例化时要问的题”另在各版一节。

### 实测才能回答的未知

研究结束时仍为“未知”的承重事实，在所写的任务或版本中实测：

1. 导出是否逐字节确定，用户定理闭包的大小（S03、Z01；0.1）。
2. Pi 5 8 GB 上导入核心库与语言服务器的内存峰值（Z01、J06；0.1）。第 28 题的前提“Pi 5 整板为 8 GB”已由第 32 题答复；测量记录仍记下板上读到的内存档。
3. 第 21 题的 githash 做法在所锁版本上是否成立：照上游标签的工作树加补丁序列构建，`lean --githash` 等于上游提交，`.olean` 头与官方 linux_aarch64 发行包逐字节相同（E01、E19；0.1 主机演示）；每个补丁是否格式中立（每月演练复核）。
4. `leanchecker-paranoid` 能否按 L0 路线静态构建到 krepi 目标（E13；0.2）。
5. GMP 6.3.0 的 `config.sub` 是否认得 krepi 的目标名，`mpn/arm64` 汇编在 krepi 上是否与通用 C 档结果一致，静态链入后 L0 样例的体积增量（E05；0.2）。
6. IR 解释运行能否从导入的环境调 `Lean.runMain`（Y02；0.1）。
7. con-ron 随包修订 `cb54c9a` 的退出码与 `--compare` 行为（S04；0.1）。
8. 主机流水线构建的大型库缓存与官方缓存逐文件是否相同（W10；0.4，第 21、23 题）。

### 要别的项目决定的事

- **krepi 的计划变更**（由 krepi 的项目会话起草、负责人批准；Z14 汇总，逐处见 ADR-0087）：Q-065 一行与分界、LG14 的拆分、LG15 的措辞与交付物、LG04 的两条负例与“首样例用内建大数”改为 GMP（第 21 题）、Q-066 的依赖加 GMP、KM02 的 ≥47 位用户地址空间（第 20 题，KM02 重排的输入）、LG-QB1 与 LG-QB17 的前提（应用一侧 Lean 以 krino 的锁为输入，第 22 题；大型库缓存的收窄读法，第 23 题）、LG-QB18 的答复、AP11 的预绑定端点与两步绑定、受限模式入口与执行权（第 26、27 题）、`koine@5e653aa1:plans/krepi-target-scope.md:827` 的 krino 一行与 `koine@5e653aa1:plans/krepi-target-v0.8.md:29`“它的计划在它自己立项时才有”的着落。
- **krepi 的许可分析**：GMP 以 LGPLv3 静态链接进 `lean` 与 L0 程序，第 4 条 (e) 的安装信息义务与 krepi 签名包、不可变交付的关系，请 krepi 列进 SL23（E05、Z15；第 21 题的后果）。答复之前，krino 的 release 只作开发者下载。
- **kosmo**：IF-25 v0 的会签（`koine@5e653aa1:docs/architecture/interfaces.md:40` 的规定方一句已随立项 PR 改写，ADR-0087 决策 27）；证明区域类型与 U08 分工、展开钩子、IF-26 的参与方，作为编程与证明版实例化的输入；kosmo 研究中可更新之处（C12 的旧配对、语义记号与 UTF-8 协商的核对结论）随会签附上，由 kosmo 自行决定。
- **kalyx**：导出目标需求在 kalyx 0.4 实例化之前。
- **kyto**：键盘意见立即；内存档与 eMMC 意见在 kyto 0.3 实例化之前，附 Pi 5 整板与 CM5 8 GB 两板的测量（第 28 题）。

### 实例化时问的

各版一节的“实例化时要问的题”。
