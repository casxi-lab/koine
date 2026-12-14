# kalyx 交付计划

项目键 `kalyx`，显示名 `casξ · kalyx`，实现仓库 `casxi-lab/kalyx`。kalyx（κάλυξ，花萼）是 casξ 的 CAS 库：普通 Rust `std` 库与同名命令行程序 `kalyx`，在主机上开发，作为普通 EL0 程序在 krepi 上运行。负责人于 2026-11-05 至 11-06 决定 CAS 在 kalyx 从地基重建（[ADR-0024](../docs/decisions/0024-kalyx-refoundation.md)，过程见 [立项记录](../progress/history/kalyx/2026-11-06-refoundation.md)）：casxi-cas 冻结，只搬地基，功能在新地基上逐个算法重建；cas 的计划与状态页移入 [归档](../archive/plans/archive/cas.md)，cas/… 编号的去向见 [CAS 迁移表](../archive/plans/cas-id-migration.md#2026-11-05-冻结与-kalyx-重建)。当前状态从 [0.2 阶段状态](../progress/projects/kalyx-0.2.md) 进入，0.1 见 [0.1 阶段状态](../progress/projects/kalyx-0.1.md)。

本页只写与 [krepi 交付计划](krepi.md) 不同的规则。没有写到的，即编号与依赖的一般规则、任务行与执行、依赖、目标全集与里程碑实例化、功能验收的共同要求与形式化验证的组织，都按 krepi 交付计划执行，读时把 krepi 换成 kalyx。[任务边界与防扩张规则](../docs/governance/task-scoping.md) 的 TS-01–TS-19 适用于 kalyx 的全部任务。下文的“冻结树”指 casxi-cas 的提交 `f2d2fba26cbf09474e6df8e59650014ae58dec78`（标签 `legacy/2026-11-05`），在公开仓库中写作 `cas-project@f2d2fba26cbf09474e6df8e59650014ae58dec78`。

## 项目边界

- **交付范围**：CAS 的数学内核与 CAS 侧接口。即底层概念（表达式与项核心、解析器、上下文与预算、错误与结果状态）、地基 X1–X8，以及 [能力目录](../docs/product/capabilities.md) 中归 CAS 的子功能；入口是库 API 与 `kalyx` 的命令行和会话。N（利率、日计数）、Q（可靠采样、精确几何）与 X6 的数学内核属于 kalyx，金融、绘图与几何应用只承担交互与渲染。
- **不含**：O5 只做依赖提取、纯性检查与纯计算缓存键，依赖图、事务与撤销归 krepi 的文档服务；P5 在 1.0 只交付不依赖引擎的语义规则与契约测试，绑定实现与引擎归 System 侧与候选的 Python 应用仓库；交互与显示归 kosmo。分工见 [仓库责任](../docs/governance/repositories.md)。
- **仓库**：`casxi-lab/kalyx` 公开，许可证 MIT，版权行 `Copyright (c) 2026 The casξ Authors`，沿用现有的 LICENSE 与 AUTHORS。kalyx 从干净提交开始，不带 casxi-cas 的历史；casxi-cas 保持私有。现有的 AGENTS.md、README.md、CONTRIBUTING.md 由 `kalyx/0.1/F00/T00` 改写为接受库代码的规则。
- **公开仓库的写法**：沿用 krepi 交付计划“文档语言与角度”一条（[项目边界](krepi.md#项目边界)），推送前对每个提交做 0 命中检索。另有四条：
  - 每个组件只写一份 `contract.md`，需求以带编号的列表写在其中，需求编号可以出现；
  - 里程碑、任务、提案与决策编号，过程与审查史，都不出现；
  - 移植记录只写在 `PORTING.md`：每个搬运文件一行（模块的测试文件写在模块那一行，夹具目录、资格 crate 与外部声明目录各一行），写来源、改动类别（含“修正偏差”）与不带入的测试，不写叙述；来源写作 `cas-project@<完整 SHA>:<路径>`（冻结树）或 `krepi@<完整 SHA>:<路径>`（照抄的形式化工具，见 [跨项目关系](#跨项目关系)）；
  - `contract.md` 与文档只写实际实现的方法与表示，类型名与表示不符时在首段写明。
- **CI**：只用托管 runner `ubuntu-24.04-arm`，required 检查是 `cargo xtask check`；`check.yml` 的作业名与规则集由 `krepi/0.1/F00/T02` 设定，kalyx 的任务不改；0.2 起另有单独的、非 required 的托管形式化作业（`kalyx/0.2/V00/T00` D3，[ADR-0028](../docs/decisions/0028-kalyx-0.2-instantiation.md)）。kalyx 没有 HIL。

## 编号与文件

kalyx 的阶段就是版本（0.1、0.2 … 1.0），下文统称版本；编号规则同 krepi 交付计划的 [里程碑编号](krepi.md#里程碑编号)。

| 层次 | 形式 | 例子 | 说明 |
| --- | --- | --- | --- |
| 版本里程碑 | `kalyx/<版本>/<主线><序号>` | `kalyx/0.1/F00` | 主线 F 为功能、V 为形式化验证、P 为性能；0.1 只有 F，0.2 起有 V |
| 版本任务 | `kalyx/<版本>/<主线><序号>/T<序号>` | `kalyx/0.1/F01/T02` | 每个里程碑内从 T00 编号 |
| 发现登记 | CD-01 起 | CD-01 | 登记在当前版本状态页的 [发现登记](../progress/projects/kalyx-0.2.md#发现登记)；编号跨版本接续 |
| 待负责人决定 | OD-C01 起 | OD-C01 | 登记在当前版本状态页的 [待负责人决定](../progress/projects/kalyx-0.2.md#待负责人决定)；编号跨版本接续 |
| 冻结编号 | cas/… | — | 只用于引用历史，去向见 [CAS 迁移表](../archive/plans/cas-id-migration.md) |

- **文件**：项目总则为本页；版本计划为 `plans/kalyx-<版本>.md`，状态页为 `progress/projects/kalyx-<版本>.md`；[目标全集](kalyx-target-scope.md) 不分配编号；历史记录在 `progress/history/kalyx/`。编号、依赖、推进队列与状态值由文档检查脚本校验，规则同 krepi。
- **计划变更的登记**：kalyx 不设旧编号对照。TS-06 所说的迁移对照，读作该次计划变更的历史记录；作废的编号只登记在版本计划的“取消的任务”一节。

## 版本

kalyx 从 0.1 起算；casxi-cas 的版本序列止于 v0.4.0。0.1 对应路线图的 [R02](roadmap.md)，0.3 为 krepi 的 R03 提供锁定提交（见 [跨项目关系](#跨项目关系)）。0.1、0.2 已实例化，计划与状态见下表；0.3–1.0 只写进 [目标全集](kalyx-target-scope.md)，不分配编号，各版的门逐条写在那里。下表“内容”只列主要条目，以目标全集为准；域与子功能代码见 [归档的 CAS 目标全集](../archive/plans/archive/cas-target-scope.md)。

| 版本 | 主题 | 内容 | 配对与外部前提 | 计划与状态 |
| --- | --- | --- | --- | --- |
| 0.1 | 底层概念与 R02 切片 | 3 个里程碑、15 个任务（含 2026-11-06 补登的 `kalyx/0.1/F00/T02`，2026-11-07 补登的 `kalyx/0.1/F00/T03` 与 `kalyx/0.1/F02/T04`）；标签 `v0.1.0` 即 R02 锁定 | — | [0.1 阶段计划](kalyx-0.1.md)、[0.1 阶段状态](../progress/projects/kalyx-0.1.md) |
| 0.2 | 地基一：系数域、函数注册表与项核心扩展 | 13 个里程碑、40 个任务；冻结树向量全量导出（队首）；X1（ $\mathbb{Q}[x]$ 以外）；X2（一次定下全部槽）；项核心扩展；Completeness、Evidence 与 Truth；照抄 krepi 的形式化工具与四份 A2 规格，五个 A3 目标记 OPEN、承接 0.3。地基用户面：A0（近似求值除外）、F0，F2、D3、C4、C7 的基础部分，P0 显示规则 | — | [0.2 阶段计划](kalyx-0.2.md)、[0.2 阶段状态](../progress/projects/kalyx-0.2.md) |
| 0.3 | 地基二：数值内核、集合值、值编码与会话 | X3 与 Guarantee；数值求值入口与 A0 的 `approx`；X5 集合值、受控迭代与值模型；X6 标量；X7 值编码与摘要；M5 随机流核心；0.2 记 OPEN 的五个 A3 目标。会话面：O-ENV、O-CLI、O-REPL、O-PRG、O1、P3，O5 的依赖提取。标签 `v0.3.0` 即 R03 锁定 | — | [目标全集](kalyx-target-scope.md)，未实例化 |
| 0.4 | 代数与数论 | 首个里程碑交付 X1-EXT 与 X8；F 全域、G0a–G0c、B1、B4、B9、B8 前两层、D2、D4、P7 的格式、独立检查器与代数证据源 | — | 同上 |
| 0.5 | 函数、化简、分析与方程 | 首个里程碑交付 X3-EVAL 与 X4；A1–A11、B2、B3、B5–B7、B8 其余部分、B10、C 全域、D1、D3 限定部分、D5、D6、G0d、G1–G4、G7、E 全域、H 的符号部分、P7 的求和递推证据源 | — | 同上 |
| 0.6 | 数值计算 | 首个里程碑交付 X6-MAT；I、J、K、M 全域，G5、G6、G8，P6 | — | 同上 |
| 0.7 | 应用内核与用户语言 | L、N、Q 全域（只做数学内核）；O2–O4、O5 的纯性检查、O8；P1、P2 | 与 kosmo 结构化数学版配对 | 同上 |
| 1.0 | 工作流、集成与定版 | 首个里程碑交付 X7-SNAP；O6、O7、P4、P5 的语义规则、P8、B11；公开 API、命令名、编码与协议版本冻结，兼容契约开始承诺 | — | 同上 |
| 1.0 之后 | 按使用加深 | C1 代数情形、D3 完整 CAD 与量词消去、E3 Kovacic 的加深；E 域推导步骤；P5 绑定实现与引擎（不在 kalyx） | — | 同上 |

- **地基分配**：共用地基在 0.2、0.3 两个地基版本关闭；专用地基作为消费它的版本的首个里程碑（X1-EXT、X8 在 0.4，X3-EVAL、X4 在 0.5，X6-MAT 在 0.6，X7-SNAP 在 1.0）。kalyx `docs/architecture.md` 的组件表有“首个生产调用者”一列；当前视界内没有消费者的部分不提前交付，例外登记在目标全集，X2 一次定下全部槽是第一项，块消元序随单项式序是第二项。
- **X6 的拆分**：标量在 0.3，与 X5 值模型、X7 编码和四个标量 A3 目标同批，只有库 API，逐位夹具交 krepi；首个生产调用者是锁定 `v0.3.0` 的 `krepi/0.1/F06/T01`（负责人决定 22，见 [跨项目关系](#跨项目关系)）。X6-MAT 在 0.6 开头。
- **O5 的拆分**：依赖提取在 0.3，与 O-PRG 的自由名分析、P3 类型化值同版，纯计算缓存键已在 0.3 的 O-CLI；纯性检查依赖 O3 的纯性标注，在 0.7（负责人决定 24）。

### 标签与滚动实例化

- **标签**：每个版本过门时，在 main 上 CI 通过的合并提交打注释标签 `v<版本>.0`（`v0.1.0` … `v0.7.0`、`v1.0.0`）。标签说明就是发布说明：逐组件写明 [验证等级](#验证分级) 与 OPEN 数，不写“已验证”。`v0.1.0` 由 ADR-0024 授权，以后的标签由负责人逐个批准。已打的标签不移动、不删除；换提交时另给新标签。每个版本标签打好之后建 GitHub release（正文同标签说明），并在标签提交的干净检出上发布到 crates.io（先 `cargo publish --dry-run --locked`，再 `cargo publish --locked`，用负责人在本机 `cargo login` 保存的凭据）；这两步同核对与打标签一样不是任务，由负责人逐个批准，结果写进检查点记录（负责人 2026-11-09 同意，[记录](../progress/history/kalyx/2026-11-09-release-each-tag.md)）。
- **版本号跟随标签**：打标签的提交上 `Cargo.toml` 与 `kalyx --version` 都等于标签；标签之后的第一个合并改为下一版本的 `-dev.1`，如 `0.2.0-dev.1`。
- **检查点**：版本门就是该版的检查点。门的核对、检查点记录与“核对和打标签不是任务”的规则同 krepi 交付计划的 [版本检查点](krepi.md#版本检查点)；检查点记录不超过 8 KB。
- **滚动实例化**：上一版过门之后才实例化下一版，做法同 krepi 交付计划的 [目标全集与里程碑实例化](krepi.md#目标全集与里程碑实例化)。实例化时按 TS-03 写定每个任务的规模与 PR 上限，其和即该版的实例化预算，写在版本计划的推进队列一节。0.3 起每版实例化时对照 krepi main 同步一次照抄的形式化工具（0.2 的照抄基线在 `kalyx/0.2/V00/T00` 开工时冻结，见 [跨项目关系](#跨项目关系)）；是否恢复性能节奏在 0.4 实例化时决定。

## 规则

### 任务行与执行

同 krepi 交付计划的 [任务行与执行](krepi.md#任务行与执行)，下列各项不同：

- **预算**：规模与 PR 上限按 TS-03，用尽按 TS-07 停止；不设任务时限，也不按有效日计预算。版本实例化后，PR 数超出实例化预算的 1.5 倍即做计划变更。0.1 另有 R02 止损，见 [0.1 阶段门](kalyx-0.1.md#阶段门)。
- **决策任务**：交付附候选表的负责人 ADR（每项 ≤3 个候选、≤1 个原型，原型不进 kalyx），不另写比较提案；ADR 定下的规则由同一任务写进 kalyx 的 `docs/architecture.md` 或 `docs/conventions/`，这个 kalyx PR 计入预算。
- **不设预留行**：0.1、0.2 不设预留行（0.1 也不设 V 里程碑）。地基缺陷登记为发现（TS-08），需要修复时按 TS-16 新建 S 级任务行，由负责人排入推进队列。
- **活动位与会话**：活动位是推进队列中前 N 个可执行条目，N 登在当前阶段状态页的“活动位数”一节，没有该节时为 3，由负责人随时定；每个任务由一个任务会话做到关闭，跨任务的事由项目会话做；取法见 [读法表](../docs/governance/task-scoping.md#读法表) kalyx 一列的 TS-17 一格（[ADR-0079](../docs/decisions/0079-koine-plan-page-columns.md) 决策 2–5）。原先的线数与“krepi 至少保留 1 条”由此取代，后者的本意由调度器的要求承接（决策 4、15）。
- **角色**：`PF`（证明作者，A2 规格行的证明；规格作者可以就是任务会话，不另登），见 [ADR-0079](../docs/decisions/0079-koine-plan-page-columns.md) 决策 6。
- **活动位核对**：改了阶段状态页的“下一步”之后，在改好的 koine worktree 上以 `atlas/` 的抽取器重做数据包（[用法](../atlas/README.md#use)），看诊断 `active-slot-mismatch` 中有没有 kalyx 的条目（消息以 `kalyx/` 开头；其他项目的条目不归 kalyx 处理）。有 kalyx 的条目时按 [读法表](../docs/governance/task-scoping.md#读法表) kalyx 一列 TS-17 一格核对：“下一步”写错的，改好后重做数据包，直到没有 kalyx 的条目才合并；“下一步”无误、抽取器算错的，登记为发现并告知 koine 会话，记录写明那条诊断与发现编号，然后照常合并（负责人 2026-11-21，[计划变更](../progress/history/kalyx/2026-11-21-slot-check-plan-change.md)）。
- **合并**：负责人只批准 ADR（立项与决策任务的）、命令入口契约与标签；能力任务只在命令入口契约的操作名索引加一行，不算契约改动（[ADR-0028](../docs/decisions/0028-kalyx-0.2-instantiation.md)）。其余 PR 在 CI 通过、按所属级别审完之后，由会话以 noreply 身份在本机 `--no-ff` 合并；负责人可以随时收回这项授权。一个 PR 对应一个 Task ID，与判据无关的改动不超过改动行数的 20%（TS-15）。
- **条文对应**：TS 规则中指向 System 或 krepi 的部分与 kalyx 对各条的读法，见 [任务边界规则](../docs/governance/task-scoping.md#读法表) 读法表的 kalyx 一列，现行读法以该表为准（[ADR-0059](../docs/decisions/0059-koine-ts-reading-table.md)）。

### 护栏

krepi 交付计划的 [护栏](krepi.md#护栏) 中，kalyx 适用下列各条（编号沿用 krepi）；第 12、13 条自首个 A3 目标登记起生效，第 5、7 条不适用。

- **护栏 1**：扩张范围的 ADR 在同一次提交里更新 [目标全集](kalyx-target-scope.md)；没有落点的需求不合入。
- **护栏 2**：一个任务收到的跨里程碑移交不超过 3 项，计数同 krepi。“不含”列除 krepi 的四类去处外，另认第五类：跨项目任务（`krepi/…`）。这类条目不改变被指向的 krepi 任务行（TS-01），不计入它的移交数。指向目标全集时写版本与代码，如“目标全集 0.5 的 C1”（[引用写法](kalyx-target-scope.md#用途与规则)）。
- **护栏 3**：每个里程碑的退出门写明关闭或部分关闭的需求编号：CAP、IF、R 阶段，以及组件需求编号（如 CTX-R01）。
- **护栏 4**：只认托管 CI 的收据，即 `ubuntu-24.04-arm` 上的 required 检查 `cargo xtask check`，自 0.2 起另有托管形式化作业的 fresh 运行。本机运行（含经 `heavy.sh` 的原型与导出）只用于迭代，只记“本机核对”。只改 koine 的决策与计划工作以合并提交与历史记录关闭。
- **护栏 6**：进入证明目标的模块（[验证分级](#验证分级) 中 A2、A3 的组件）用 krepi 的可证明 Rust 子集与可证明设计规则（krepi `docs/conventions/provable-subset.md`），自该模块的第一个 PR 起生效。机械检查（`krepi/0.1/V00/T09` D4 的子集机械检查，即照抄的 `subset` 步骤）0.2 起随照抄的门取用，对证明目标模块启用；检查覆盖不到的条目由 PR 附核对表、审查核对。
- **护栏 8**：测试与时间无关。截止时间与超时经注入的时钟读取，测试用假时钟（DR45）。
- **护栏 9**：每次计划变更由脚本检查依赖图的环、链深与跨里程碑移交（每个任务不超过 3 项），并报告每个 BLOCKED 任务的传递下游数量。链深只计未完成任务、含自身，链深上限为 12；经负责人批准的计划变更可以调整这个数值，同一变更在历史记录中说明理由。
- **护栏 10**：状态从收据派生。状态页只写判据勾选、批次与收据链接；计划只写范围与顺序。
- **护栏 11**（改写）：搬运的组件可以先搬实现、后出规格，规格行是精化行的验收依赖；新写的 A2 组件仍是规格行先于实现行。

### 精简规则

- **规格规模**：规格每版的行数上限为实例化时估计的 2.5 倍，超过 1.5 倍即拆版；每个组件每个版本最多出一个规格新版本。
- **PR 规模**：生产代码超过约 3,000 行的 PR 先拆分。
- **记录长度**：状态行第 4 列不超过 300 字符；每批历史记录不超过 8 KB（TS-19）；开工记录不超过 3 KB，只写冻结清单（文件 @ 提交与条数）、预算与本任务特有的停止条件，引用任务行，不复述。
- **负责人问题**：负责人的决定，登号的只写进 ADR 与决策表，不登号的只留回答文件（登不登号照 [文档元数据](../docs/governance/metadata.md#负责人的回答文件) 中各项目共用的“登不登号”一条）；每个问题附推荐默认值与受影响的判据；只有登记的事项能阻塞任务。
- **去向**：削减或推迟的内容进目标全集并标明版本；执行中的新发现进发现登记，不留“未指派”。
- **评审分级**：评审按风险分级，各级设轮数与视角上限；超出即按 TS-07 停下交负责人，不追加轮次。历史记录只写审查结论、轮数、视角数与链接，审查报告全文不入库。

| 级别 | 范围 | 上限 |
| --- | --- | --- |
| 级 0 | 记录、计划行、文档与 ADR 草稿 | 1 轮、1 个视角；计划变更另由脚本检查（护栏 9） |
| 级 1 | 有测试且不碰可信边界的代码：向量、 $\mathbb{Q}[x]$、展开、求导、CLI、显示、guard 与依赖规则、移植记录；能力任务在命令入口契约的操作名索引加的一行；照抄的形式化工具中逐字照抄与只改名字的文件（审查只核对与改名后的 krepi 文件差异为 0） | 2 轮、2 个视角，另加 1 次复核；变基后不另审，冲突落在已审代码上时再复核 1 次 |
| 级 2 | 公开 API 与可信边界：命令入口契约（操作名索引的新增行除外）、`ErrorKind`、`Context` 计费、`num-*` 包装与解析器；照抄的形式化工具中 `Layout`、根包核对、门输入、提取配置、guard 源码路径、契约路径、OPEN 的最晚阶段与覆盖棘轮、子集检查的范围的改写，以及删去不搬部分的注册（首个 A3 目标登记时复核这一级别） | 3 轮、3 个视角；命令入口契约的草案先发 krepi 会话 |
| A2 规格（0.2 起） | 带 `spec` 标签的规格 PR；照抄的 `formal guard` 要求的字段按 0.2 计划的 [共用判据 SP](kalyx-0.2.md#共用判据) 写齐，其中 `Review`、`Approval` 都填这份 A2 审查记录的编号，`Approved-Statement-Hash` 填它所批的陈述哈希（CD-05） | 一名未参与编写的审查者从需求出发，先审性质层，3 轮，负责人抽查，不逐个批准 |
| A3 陈述 PR（0.2 起） | 精化与组合的陈述 PR | 同 krepi：两名审查者、一名复核者、负责人批准，3 轮 |

## 验证分级

等级 A0–A4 的定义见 krepi 交付计划的 [验证分级](krepi.md#验证分级)（ADR-0019 决策 2），按组件的角色定级。kalyx 的规则：

- 功能一律按 A0–A1 关闭，依据是测试与冻结向量重放，不以任何证明为前提；证明只落在地基上。
- 等级写在 kalyx `docs/architecture.md` 的组件表与每个标签说明中；A2 写“规格已检查”，不写“已验证”。
- A2 只在 kalyx 的 PR 上运行照抄的 `formal guard`（陈述哈希与 `spec` 标签）之后登记，之前的 Lean 草稿按 A1 计。
- A3 是关闭之后的升级，只给已有证明、代码基本不变的纯核心；沿用 krepi 的陈述 PR、证明 PR、四项硬门与 [门的运行与成本](krepi.md#门的运行与成本)，每目标超出预算时拆分，不调高预算。
- OPEN 写明承接者，承接版本不晚于下一版本；推迟 A3 的唯一理由是“krepi 工具未就位”，即 kalyx 所同步的 krepi 提交上尚未实现的门功能。kalyx 不在副本中自补通用门功能，也不请 krepi 前移任务。
- 覆盖棘轮（0.2 起随照抄的门取用）只清点证明目标模块（A2、A3 的组件所在的模块），功能模块不进棘轮，模块清单受 `formal guard` 保护（只拦删除与缩小，新建的证明目标模块由新建它的任务在同一 PR 加入）；`models.json` 的 `used_by` 在工具能重算之前不写。
- 不开结果库，也不复用结论。0.1 只有 A0 与 A1，不建 Lean 工程，不设形式化门。

| 等级 | kalyx 的组件 | 达到的版本 |
| --- | --- | --- |
| A0 测试 | 工程基座、答案向量、精确数、 $\mathbb{Q}[x]$、展开与求导、CLI | 交付时 |
| A1 契约 | 错误与结果状态、上下文与预算、项核心、解析器、命令入口；求值框架、X6 矩阵、X8 除 CRT 与有理重建以外的部分 | 交付时 |
| A2 可执行规格 | 项核心规范形；X1 新接口与 $\mathbb{Q}[x]$；X3 包含性；X4；X5 值模型；X7；X8 的 CRT 与有理重建 | 项核心与 X1 在 0.2；X3、X5 值模型与 X7 在 0.3；X8 在 0.4；X4 在 0.5 |
| A3 精化 | context-budget、result-states 核心、function-registry、prime-field、monomial-orders；collection tree/text、series summer；binary64-eft、binary64-interval、binary64-double-double、binary64-positive-normalization；binary64-entries | 前五个在 0.2 记 OPEN（krepi 工具未就位），承接 0.3（目标全集 0.3 的 ENG-FORMAL）；collection tree/text、series summer 与四个 binary64 标量目标在 0.3；binary64-entries 随 X6-MAT 在 0.6 |

冻结树的 univariate-arithmetic 不作 A3 目标： $\mathbb{Q}[x]$ 在 0.1 新写，属 A2。A4 在 kalyx 尚未登记。

## 地基搬运分类

冻结树按地基与功能分类（ADR-0024）。功能代码不搬，包括代数算法、符号微积分、线性代数、方程、非线性、ODE、编程环境、命令层、CLI 与 REPL，只能逐个算法参照，不整模块搬入。下表的路径都在冻结树中，`PORTING.md` 的来源写作 `cas-project@f2d2fba26cbf09474e6df8e59650014ae58dec78:<路径>`；“首个落点”写已实例化版本（0.1、0.2）的任务，或目标全集中的版本与代码。

| 类别 | 冻结树中的范围 | 做法 | 首个落点 |
| --- | --- | --- | --- |
| 搬运 | `src/error.rs` | 代码连同测试按 kalyx 的约定改写后搬入 | `kalyx/0.1/F01/T01` |
| 搬运 | `src/context.rs`、`src/context/reservation.rs`、`src/context/cancellation_probe.rs`、`src/context/deadline_probe.rs` | 同上 | `kalyx/0.1/F01/T02` |
| 搬运 | `src/number.rs`（`src/number/migration.rs` 不带入） | 同上 | `kalyx/0.1/F01/T03` |
| 搬运 | `src/algebra/integer.rs` 的整数核：gcd、lcm、extended_gcd、modular_inverse、modular_power、crt | 同上 | `kalyx/0.2/F03/T00` |
| 搬运 | `src/algebra/factorization/finite.rs` 的素域运算 | 同上 | `kalyx/0.2/F03/T02` |
| 搬运 | `src/algebra/field/elimination.rs`（消元骨架） | 同上 | `kalyx/0.2/F03/T03` |
| 搬运 | `src/algebra/multivariate.rs` 的 `Monomial::cmp` 与六个比较辅助函数 | 同上 | `kalyx/0.2/F03/T06` |
| 搬运 | `src/algebra/field_properties.rs` 及其子模块（性质测试工具）与各域适配器 | 按新的系数域接口改写 | `kalyx/0.2/F03/T01` |
| 搬运 | `src/symbolic/functions/registry.rs` | 同第一行 | `kalyx/0.2/F01/T01` |
| 搬运 | `src/numerical/interval.rs`、`src/numerical/elementary.rs`、`src/numerical/summer.rs`、`src/numerical/result.rs` | 同第一行 | 0.3 的 X3 |
| 搬运 | `src/numerical/hypergeometric.rs` | 同第一行 | 0.5 的 X3-EVAL |
| 搬运 | `src/environment/collection.rs` 与 `src/environment/collection/`（集合与受控迭代） | 同第一行 | 0.3 的 X5 |
| 搬运 | `src/numerical/binary64.rs` 与 `src/numerical/binary64/` 的标量部分 | 同第一行 | 0.3 的 X6 |
| 搬运 | `src/numerical/binary64/matrix/` | 分批按需搬 | 0.6 的 X6-MAT |
| 搬运 | `src/test_support.rs` 及其子模块 | 同第一行 | `kalyx/0.2/F03/T01` |
| 重新设计 | 接口约定、命令入口与库根、项核心与规范形（含假设系统）、解析器、X1 系数域（上列搬运各行除外）、X3 求值框架、X4 重写引擎、X5 值模型 | 保留需求、规则与向量，代码新写 | 0.1 起，按上文版本表 |
| 新建 | 工程基座与答案向量、形式化工程接入（工具照抄自 krepi，见 [跨项目关系](#跨项目关系)）、X7 稳定编码、X8 快速算术 | 冻结树只有规格或没有对应物 | 0.1 起，按上文版本表 |
| 退役 | 全部 `*migration*.rs`、`domain_probe`、`virtual_output` 与 `virtual_validation`、`heads.rs`、`*trial_tests.rs`、`legacy.json`；冻结树 xtask 的 `check.rs`、`docs.rs`、`domains.rs`；冻结树 `xtask/src/formal` 的 `cache/`、toolchain、process、workers、json、sha256（照抄自 krepi 的同名文件不在此列，见 [跨项目关系](#跨项目关系)） | 不搬 | — |

- **搬运即清偏差**：旧 `contract.md` 中的每条 Current deviation，要么修正并配负例，要么登记为发现并写明承接者，不原样带入；搬运组件的 `contract.md` 写 Current deviations 0 处，负例名写在 `contract.md`，发现编号只写在 koine。
- **测试**：搬运组件的测试随代码一起搬，不带入的每项在 `PORTING.md` 写一行；重写的组件不逐项追溯旧测试。
- **未列出的区域**在第一次取用时分类。

## 向量与差异

- **神谕**：冻结树只作参考与差分神谕。冻结树的测试、证明、变异结论与完整检查收据都不是 kalyx 的证据；搬运的模块在 kalyx 重新测试，需要证明的重新证明。冻结树的 5 个已知缺陷写成负例，不带过去。
- **0.1**：只机械转换 `fixtures/workloads.tsv` 与 `fixtures/profiles.tsv` 的 58 条（`kalyx/0.1/F00/T01`），不运行旧代码。
- **0.2 队首**：在冻结树上经 `heavy.sh` 一次导出全量向量：402 个 CLI 用例、968 个集成测试（导出为清单，不抽取断言值）、12,573 项库观察（驱动带到冻结树上重跑，条数以实测冻结）、终端会话与 `root_calls.tsv`，每条标注旧功能编号、所用命令与目标全集代码；标注表留在 koine，公开的向量文件只写命令与 `cas-project@` 出处。此后只作各版本、各域的差分神谕，不设对等门。
- **比较什么**：只比答案（解析后按规范形结构相等）、结果状态与错误种类，不比显示文本与工作量；兼容契约也只含这三项，R02 的输出字节格式只对锁定提交有效。涉及限额的向量写明显式限额；映射不了的条目登记为发现，不改向量。
- **差异接受**：版本门登记差异，按类别批量接受，答案改变的逐项确认，每版至多两轮。答案改变只指值变为不同的值与值变为错误；冻结树因文法或值域限制报 Syntax、NonIntegerExponent、UnsupportedSymbolic 而 kalyx 给出值的，作为一个类别批量接受；错误种类的改变按 errors 契约的映射表逐行接受（ADR-0028）。冻结树的四处结构性低效在首次出现的版本按新算法重写：F0 复代数数的存储与 F2 的多元 GCD 在 0.2，X5 的存储核算在 0.3，重复求导在 0.6。
- **旧命令名**：命令名在分派表中原样保留、按名重放；`simplify` 保持规范化语义，通用化简 B7 用新的命令名。

## 跨项目关系

- **R02 锁定**：`krepi/0.1/F04/T07` 以 submodule 锁定 `v0.1.0` 所指的提交，R02 清单为 `vectors/r02.tsv @ <SHA>，58 条`。锁定提交满足的契约由 [0.1 阶段门](kalyx-0.1.md#阶段门) 核对，R02 锁定不要求任何证明。
- **R03 锁定**：`krepi/0.1/F06/T01` 改锁 `v0.3.0` 所指的提交（负责人决定 22），按其 D1 重做 `krepi/0.1/F04/T07` D1 的测量；D4 的 std 基线与 D5 的 FMADD、FSQRT 反汇编都在 `v0.3.0` 上执行。`v0.3.0` 的锁定契约同 `v0.1.0`，其中两项放宽：只走精确计算一项限于 R02 算例的路径；std 接口一项改为限于 `krepi/0.1/F05/T01` D1 的放行表，加上 X6 标量用到的 `f64::mul_add` 与 `f64::sqrt`（由 `krepi/0.1/F06/T01` D4 对照 `krepi/0.1/F05/T00` 的 SDK 核对）；另加 X6 标量的可重现路径不调用 libm，也不用库 fma，由 [目标全集 0.3 的门](kalyx-target-scope.md#03-地基二数值内核集合值值编码与会话) 核对。
- **形式化工具**：krepi 的证明门按需求清单在 krepi 中渐进实现，CAS 项目的代码只作参考与照抄来源（[ADR-0023](../docs/decisions/0023-krepi-proof-gate.md)）。OD-C01 取照抄（[ADR-0028](../docs/decisions/0028-kalyx-0.2-instantiation.md)）：kalyx 在固定的 krepi 提交上照抄 krepi 的 `xtask/src/formal` 及其编译与运行闭包，只改 `Layout` 与 kalyx 专属部分，`PORTING.md` 逐文件写来源 `krepi@<完整 SHA>:<路径>`。0.2 的基线是 `kalyx/0.2/V00/T00` 开工记录冻结的 krepi main 提交，不早于 `0abb7e3`（见 [0.2 阶段计划](kalyx-0.2.md)）；此后每版实例化时对照 krepi main 同步一次，版本内不再同步。所同步的提交上尚未实现的门功能按“krepi 工具未就位”记 OPEN；kalyx 不在副本中自补通用门功能，也不请 krepi 前移或新增任务，krepi 的任务与队列不因 kalyx 改变。封存运行镜像按摘要取自 krepi（ADR-0024 决策 13），kalyx 不构建也不发布镜像，“读时把 krepi 换成 kalyx”不适用于 krepi 交付计划中镜像的构建与发布。git 依赖与拆出共享工具仓都没有采用，krepi 的 [拆仓触发](krepi.md#仓库内部布局与拆仓触发) 第 5 条不触发。
- **随附变更与询问**：立项与 0.2 的实例化都随附改了 krepi 的计划，登记在 [krepi 旧编号对照](krepi-id-migration.md) 的相应两节；给 krepi 会话的四项询问已答复，答复与负责人决定 22–24 记在 [外部答复](../progress/projects/kalyx-0.1.md#外部答复)。krepi 0.4「并行作业，Python 与 Lean 首样例」要求的具名可拆分作业类型与库内并行接口不由 kalyx 提供，O7 维持在 1.0（负责人决定 23）。
