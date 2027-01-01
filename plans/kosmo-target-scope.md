# kosmo 目标全集

整理日期：2026-11-09（America/Los_Angeles）。本文定义 kosmo 的目标范围：0.1–1.0 各版本交付什么、依赖什么、怎样过门，以及 1.0 之后按使用加深的部分。kosmo 是 krepi 系统的桌面环境与桌面应用的 GUI 开发框架，承接 Linux 中显示协议与显示服务器、GUI 工具包与开发框架、桌面环境三层项目的功能：显示协议与显示服务器、框架与 SDK、桌面环境与系统界面、核心第一方应用，以及 Linux 桌面程序的显示兼容；krepi 保留内核、显示与输入驱动和设备授权、共享缓冲与 IPC，以及文档、Job、语言运行时、存储与使用限制的执行等非显示服务；数学界面是框架上的组件或建在框架上的第一方应用。依据是 [ADR-0033](../docs/decisions/0033-kosmo-long-term-plan.md) 与其中记录的负责人决定（版本结构、0.1 的重新实例化，A 组 13 题与 B 组 74 条的回答），以及 [ADR-0030](../docs/decisions/0030-kosmo-project.md) 中没有被 ADR-0033 修订的立项决定；显示栈的四条已定输入以 [随 kosmo 显示栈定位的计划变更](krepi-id-migration.md#随-kosmo-显示栈定位的计划变更2026-11-09)（casxi-build PR #263，下称 PR #263）为准。OD-U03（0.2 起的版本划分）由 ADR-0033 结案。

本文只定义范围，不分配里程碑与任务编号，也不表示任何条目已经批准实施；已实例化的版本只记下里程碑编号。0.1、0.2、0.3 的里程碑、任务、推进队列与阶段门以 [0.1 阶段计划](kosmo-0.1.md)、[0.2 阶段计划](kosmo-0.2.md)、[0.3 阶段计划](kosmo-0.3.md) 为准，执行状态、发现与待负责人决定以 [0.1 阶段状态](../progress/projects/kosmo-0.1.md)、[0.2 阶段状态](../progress/projects/kosmo-0.2.md)、[0.3 阶段状态](../progress/projects/kosmo-0.3.md) 为准；编号、用语、仓库内部布局、护栏、评审与验证分级以 [kosmo 交付计划](kosmo.md) 为准。子功能的详细描述、理论依据、实际应用、接口、前提、工程要点与验证不在本文复述，以 [各域研究文档](../docs/research/kosmo-target/) 与 [共用约定](../docs/research/kosmo-target-foundations.md) 为准；它们是候选研究，本文与 ADR-0033 写定的才是计划。立项时的范围与过程见 [立项记录](../progress/history/kosmo/2026-11-08-founding.md)，长期规划与 0.1 重新实例化的过程见 [长期规划记录](../progress/history/kosmo/2026-11-09-long-term-plan.md)；本文 2026-11-08 版的 19 个条目的去向见 [覆盖核对](#覆盖核对)。

## 用途与规则

- **记号。** “A1”–“A13”与“B01”–“B74”指 ADR-0033 记录的负责人对 A 组 13 题与 B 组 74 条的回答（B 组整体接受推荐默认，其中以 A2 取 (a) 为前提的条目已按 (b) 改写）；本仓库的入库文件（本文、ADR-0033、kosmo 交付计划、0.1 阶段计划与状态页、研究文档）都这样写，不写“题 A n”“A 组 A n”。与验证等级 A0–A4 同形的 A1–A4 按上下文区分：作题号时带所选候选或子项（如“A2 (b)”“A6 子项 (ii) 的 (a)”），或写在“负责人已定”之后；作验证等级时跟在组件、规格或“做到”之后。“设计 Q1”–“设计 Q3”指设计阶段 3 题的回答，“ADR-0033 决策 n”指该 ADR 的决策。“PR #263 第 n 条”指上引计划变更登记的第 n 条已定输入。“设计定，随 ADR-0033 审阅”标出设计阶段自定、随该 ADR 交负责人审阅的事项，负责人可以随时否决，读法见该 ADR 页首的状态一条。锚点的记号见 [锚点](#锚点)。
- **代码是键。** 子功能用代码标识：域字母加两位序号（如 S01、K10），13 个域共 197 个代码，名称与落点在 [代码目录](#代码目录) 定义。代码不复用，含义不改，名称可以润色；被拆开或合并的代码保留原号并注明去向，号码不再分配；新增的子功能取该域的下一个序号。kalyx 的代码在本文写作“kalyx 0.7 的 P1”，不写裸码；kyto 的代码写作“kyto 目标全集的 C09”，不写裸码（kyto 的 S、K、W、C、N、Z 与本文同字母，B 与 ADR-0033 的 B01–B74 同形，ADR-0041 决策 41）。
- **引用写法。** 当前版本任务的“不含”列指向本文时写“目标全集 0.4 的 S07”；只指一部分时加部分名，如“目标全集 0.2 的 S13 的剪贴板中介的机制部分”。表中的 0.6、0.7 是暂记的版本号：两版主题固定（编程与证明版、结构化数学版），次序按前提到达，实例化时才取号（B05）；指向它们的内容只写代码，如“目标全集的 C07”。
- **版本条目。** 每个版本写主题、地基或首个里程碑、内容、前提、状态、检查点与规模、退出门与范围说明。门是定性的，每条在实例化时细化为可勾选的判据（TS-02），不放宽。每个门都含四类内容：用户能力；组件的验证证据，逐组件写等级；跨项目收据，即接口的登记、会签与对 krepi、kalyx 收据的引用；覆盖型义务核对，即布局表、放行表与资产清单、金样引用、无障碍角色、Wayland 对照表、IF-20 点表等逐项登记的清单，各版按新增内容补充。
- **设备证据（B07）。** 按 kosmo 交付计划分配规则第 5 条与 [护栏](kosmo.md#护栏) 第 4 条。
- **规模。** 版本表的任务数与 PR 上限是推断，实例化时按 TS-03 逐行核定；0.1、0.2 的实际用量是预算的 85%（69/81）与 78%（46/59）；规模指引见 kosmo 交付计划的 [标签与滚动实例化](kosmo.md#标签与滚动实例化)（B02）。0.1 超出指引，是负责人对 A2 的选择；0.3 的预算 84 个 PR 也超出，任务数比指引多 3 个，由负责人认可，用两个检查点控制（负责人 2026-12-22 定，OD-U134；2026-12-23 加 1 行，OD-U143），其中 1 行与 2 个 PR 是项目会话 2026-12-24 照 OD-U159 加的，1 行与 1 个 PR 是 2026-12-27 照 CI 时间的线加的（OD-U137）；0.5、0.8 的估计超出 60 个 PR，实例化时按 B02 把队尾内容移到下一版。
- **需求编号与覆盖（B73）。** 代码通过 CAP、IF 与 R 阶段关联。覆盖核对对照 kosmo `docs/scope.md` 的能力行与 CAP-18、CAP-01–23 的界面部分与接口的 ui 一侧，每一行至少有一个落点；负责组件未定的写“归属待定”与前提，见 [覆盖核对](#覆盖核对)。

### 从全集到版本计划

1. **滚动实例化。** 上一版过门、打标签之后，才实例化下一版：从本文该版的代码与部分建立里程碑与六列任务行，写进 `plans/kosmo-<版本>.md`；同一提交把该版状态改为已实例化并写明里程碑编号，同时更新 [覆盖核对](#覆盖核对) 与 [拆分的代码](#拆分的代码)。规模与 PR 上限按 TS-03 在实例化时写。
2. **先决策，后建造。** 各版“前提”列出的决定排在该版推进队列的前部；本文不作这些决定。
3. **门与标签。** 每版过门时打注释标签；设 dev 检查点的版本另有检查点标签。每个标签在其检查点门满足之后由负责人逐个授权（TS-11）。
4. **止损。** 版本实例化后，PR 数超出实例化预算的 1.5 倍即做计划变更；任务内仍按 TS-03 与 TS-07 处理。
5. **未完成与范围变更。** 版本结束时未完成的范围，在下一版另建里程碑并写明来源，本文相应改写落点。扩大或缩小范围的 ADR 在同一提交里更新本文与覆盖核对（护栏 1）。
6. **浮动的两版（B05）。** 编程与证明版与 krepi 0.8 配对，结构化数学版与 kalyx 0.7 配对；先满足前提的一版先实例化，取下一个版本号，另一版顺延，本文同一提交改写两版的暂记号。
7. **插入与移出主机版本（B04）。** 按交付计划 [分配规则](kosmo.md#分配规则) 第 8 条由计划变更办理：插入的主机版本取后面各版中不等 krepi 协议的部分，移出的任务编号作废、内容回本文；本文在同一提交改写落点与暂记的版本号；kosmo 某一设备版过门而下一版的 krepi 锚未到时照同一条办理（ADR-0053）。

### 锚点

kosmo 的版本边界沿外部事件切。下表的记号只在本文与 kosmo 的计划页中使用；它们是先后的锚点，不是日期。

| 锚点 | 事件 | 在 kosmo 中挡什么 |
| --- | --- | --- |
| 锚 T04 | `krepi/0.1/F01/T04` 的负责人 ADR 合入；该任务只比较 krepi 一侧的部分（开发显示路径、显示与输入驱动的形态、渲染路径的硬件一侧与连接方式），在 PR #263 第 2、3 条的分界之内（PR #263 第 4 条） | 不挡任何版本的实例化。它合入时，或负责人按该任务登记的发现复核分界时，kosmo 复核显示栈设计中暂定的部分：0.1 之内按 ADR-0033 决策 12 的分段，0.1 之后由当时版本建 S 级复核行（交付计划 [分配规则](kosmo.md#分配规则) 第 11 条） |
| 锚 K2 | kalyx `v0.2.0` 发布到 crates.io | 0.3 中 kalyx 0.2 的升级（排在前部，理由见 0.3 一节的“前提”；负责人 2026-12-22 定，OD-U136） |
| 锚 K3 | kalyx `v0.3.0` 发布到 crates.io | 0.3 中 kalyx 0.3 的升级、近似显示与 IF-12 v2（排在队尾，0.3 的门等它）；R04 锁定的 kalyx 不早于 `v0.3.0` |
| 锚 P2 | krepi 0.1 阶段门 → krepi 0.2 前复核的负责人 ADR → krepi 0.2 实例化 | 0.4 的实例化 |
| 锚 R04 | krepi 0.2 的首个版本检查点，以 R04 为目标 | 0.4 的 `v0.4.0-dev.1` 要在它之前，供它锁定 |
| 锚 R3、锚 R4、锚 R5 | krepi 0.6、0.8、0.9 依次实例化（ADR-0052 决策 25、41；锚 R3 不前移，负责人 2026-11-17 定） | 0.5、编程与证明版、0.8 的实例化 |
| 锚 K7 | kalyx `v0.7.0` | 结构化数学版的实例化 |
| 锚 K1.0 | kalyx `v1.0.0` | 1.0 中的 Y14 |
| 锚 HW | kyto 横握的产品屏与产品键盘选型 ADR（`kyto/0.1/E00/T00`、`kyto/0.1/E00/T01`）合入、样件到位（kyto 0.2「样件验收」）；翻盖的同一组 ADR（`kyto/0.1/E00/T03`、`kyto/0.1/E00/T04`）合入、样件到位（kyto 0.2「样件验收」，可移 0.3） | 横握的产品屏与产品键盘的部分（S07、S08、S10、K02、K05、K08、I08 的产品部分）在 0.5，产品屏与产品键盘驱动默认在 krepi 0.6，是浮动内容：krepi 0.2 实例化时样件已在实验台上的在 0.2，此后到位的随到位时 krepi 在做的那一版纳入（`koine@036c1059:plans/krepi-target-v0.6.md:30`；ADR-0052 决策 8）；翻盖的部分（同一组代码的翻盖部分）在翻盖整机进入 krepi 0.8 或更早一版的验收时随编程与证明版，进入 krepi 0.9 时移到 0.8（[ADR-0041](../docs/decisions/0041-kyto-long-term-plan.md) 决策 39，读法见 ADR-0052 决策 25） |

## 版本结构

kosmo 从 0.1 起算，共 9 个版本（A1 (a)，B01）：主机期的 0.1–0.3 只依赖 kosmo 自己定义的接口与 kalyx 的标签；设备期的 0.4、0.5、编程与证明版与 0.8 依次与 krepi 0.2、0.6、0.8、0.9 配对，结构化数学版与 kalyx 0.7 配对；1.0 定版。配对的含义见 [kosmo 交付计划](kosmo.md#版本) 的版本表导言；krepi 0.3、0.4、0.5、0.7 不同 kosmo 的版本配对。

| 版本 | 主题 | 内容 | 在 krepi、kalyx 阶段上的位置 | 检查点 | 规模（任务、PR 上限） |
| --- | --- | --- | --- | --- | --- |
| 0.1 | 主机上的框架地基与一行计算器，再加显示协议 v0（暂定）、无头与嵌套的服务器骨架、客户端库与桌面环境策略核心（A2 的 (b)） | `v0.1.0-dev.1`：编辑结构与一行公式转换（E01–E08）、精确显示与主机作业层（Y01、W14）、Scratchpad 与 R04 例 1 的主机部分（N01、Z17）、行模式终端（I04），自建框架的地基（W01–W04、W06–W08、W13、G01、G02、G04、G05、C01、I01–I03）与框架上的一行计算器（U01）；`v0.1.0`：显示协议 v0（暂定）、可信核心纯核心、无头与嵌套的服务器骨架、客户端库（S01–S05、S07、K01–K05、I05、I06）与桌面环境策略核心（S16、H01–H07、H15）；IF-03、IF-12 v1、显示栈提案、协议 v0 与对 krepi 的需求 v1 的登记。已实例化，见 [0.1 阶段计划](kosmo-0.1.md) | krepi 0.1 期间；`krepi/0.1/F01/T04` 开工之前或期间 | `v0.1.0-dev.1`、`v0.1.0` | 36、77（实例化预算） |
| 0.2 | 显示栈成形与框架的交互扩展（主机） | 受信呈现、剪贴板中介、截屏授权的机制、服务器重连、帧调度与追踪点、逻辑输出、每客户端配额（S06、S08–S10、S12–S17）；GUI 威胁模型与可信基清单（S18）；两级焦点、多 surface 与覆盖层、帧时钟与动画调度（K06、W07、W11、G01）；菜单、对话框与命令面板、文字框、控件本地撤销、主题与本地化的机制、应用内剪贴板（W03–W06、W09、W10、C01–C03、E15）；桌面环境协议（H16）。已实例化，见 [0.2 阶段计划](kosmo-0.2.md) | krepi 0.1 后段 | `v0.2.0` | 22、59（实例化预算） |
| 0.3 | 数学组件、二维编辑与排版、kalyx 0.2 与 0.3 的升级（主机）；主机侧 P | 数学排版与字体的决定；二维编辑结构与模板、二维排版引擎、字符网格版面、断行、数的格式化、近似显示与显示设置的模型、结果的复制（E02、E09、E13–E15、E17、Y01–Y09、Y12、Y13）；kalyx 0.2、0.3 的升级与 IF-03 的两节（E12、E16）；Scratchpad 的回翻与撤销（N01–N04）；IF-12 v2（N17）；std 接口放行表（Z04）；主机侧 P（Z14）。已实例化，见 [0.3 阶段计划](kosmo-0.3.md) | krepi 0.1 后段；门在锚 K3 之后 | `v0.3.0-dev.1`、`v0.3.0` | 33、84（实例化时 30、78） |
| 0.4 | 设备首版：R04（与 krepi 0.2 配对）；V 主线照抄与 V00 | 设备语义：协议 v0 冻结与 krepi 传输、共享缓冲上的撤权与租约、开发显示与 USB 键盘、设备端口的一致性（S01、S03、S04、S07–S10、S13、S14、S17、K01–K05、I08–I11）；作业与文档客户端换成 krepi 的服务（W13–W16）；R04 例 1 的设备部分与例 3 的机制版（C10、C11、U13、Z17、Z21）；设备第一屏外壳与系统界面的设备切片（H01、H03–H08、H11、H13–H15）；V 主线照抄与 V00（Z07） | krepi 0.2，首个检查点 R04 | `v0.4.0-dev.1`（R04 切片，协议 v0 冻结）；`v0.4.0`（其余与 V00） | 约 21、53 |
| 0.5 | 整机一：流程 1 子集、设备管理与受限模式（与 krepi 0.6 配对）；可信核心四个状态机 A2 | 流程 1 子集：文档结构与分屏、共享值与联动、受控重算、文档级撤销、问题隔离、Notes 与数学框、滑杆、化学式（N02、N07–N15、N18、C02、C04、Y11、W05、W11、W12、G06）；设备管理与受限模式界面与系统界面的设备数据（H03、H05–H14、W16）；横握的产品屏与产品键盘；满载（S09、S17、Z15）；四个状态机的 A2 规格（Z07） | krepi 0.6 | `v0.5.0-dev.1`（流程 1 子集与 CAP-18、CAP-19 的界面，供 krepi 0.6 的门锁定）；`v0.5.0` | 约 26、67 |
| 编程与证明版（暂记 0.6） | 编程与证明、SDK 第一层与首次发布（与 krepi 0.8 配对；与结构化数学版的次序按前提到达） | 代码编辑器、诊断、终端仿真、Python 单元、交互终端、编程应用与证明区域（C07–C09、C12、C13、U08、U11–U14、Z21）；SDK 第一层与首次发布（J01、J02、J04、I09）；kyto 翻盖的产品屏与产品键盘、合盖与开盖（S07、S08、S10、K02、K05、K08、I08 的翻盖部分；条件内容，翻盖整机进入 krepi 0.8 或更早一版的验收时随本版，进入 krepi 0.9 时移到 0.8）；入网与开关的界面（H06、H08 的网络部分；条件内容，随 krepi 的无线进入验收的版本，可移 0.8） | krepi 0.8 | 一个早期检查点（第一层冻结之后，以一项用户能力结束，供 krepi 0.8 锁定）；版本标签 | 约 14、37（不含翻盖与入网界面的部分） |
| 结构化数学版（暂记 0.7） | 结构化数学与视图族（与 kalyx 0.7 配对；与编程与证明版的次序按前提到达） | 矩阵与向量输入、结构化输入、kalyx 0.7 的升级、以 P1 为来源的格式化与 O8 设置、单位显示、LaTeX 与两种 MathML 的导出（E10–E12、E14、E16、Y06、Y08、Y10、Y12）；坐标平面、图形视图、几何视图、表格与金融（C05、C06、U01–U07、U09、U10）；计算与绘图的切换、库引用（N05、N13、N16）；跨进程嵌入（S06，条件项） | kalyx 0.7 之后 | 只设版本标签 | 约 18、46 |
| 0.8 | 开放平台与 Linux 兼容（与 krepi 0.9 配对；兼容服务在另立的兼容与移植仓库） | 小组件与实验页、学习活动、电脑端编辑、采集界面（C13、U15–U21、H12）；截屏的采集接口与导出（S12、G06、Y12）；模板工程与开发工具（J03）；Linux 桌面程序的兼容：Wayland 兼容服务、X11 桥、portal、工具包原生后端与 Go 绑定（J05–J13、S11、K10、H17、I07）；1.0 联合验收输入与流程 1 其余、流程 2、3（Z16、Z18–Z20） | krepi 0.9 | `v0.8.0-dev.1`（开放平台）；`v0.8.0`（兼容最后） | 约 25、67 |
| 1.0 | 定版 | 协议 v1、SDK 与框架 API 的稳定承诺、IF-03 冻结、外观与无障碍基线、逐步推导的视图、1.0 计算器（S01、W06、W08、E16、Y14、U01、J02、Z06） | krepi 1.0 门前后 | `v1.0.0` | 约 8、17 |
| 1.0 之后 | 按使用加深 | S13 的拖放、K09 的中文输入法引擎、K10 的原生应用指点与触摸、W08 的设备辅助技术与数学内容无障碍、G03、G04 的双向文字、Y12 的 UnicodeMath、J06 的 Qt QPA、J08 的完整度 | — | — | 按使用由 ADR 排入 |

到 1.0 合计约 203 个任务、PR 上限约 507；按 0.1、0.2 的实际用量（预算的 85% 与 78%）折算，约 395–432 个 PR（推断）。

### 分配规则

版本的分配规则共 12 条，以 kosmo 交付计划的 [分配规则](kosmo.md#分配规则) 为准：按外部锚点切；主机期只做不等 krepi 协议的部分；先决策后建造；地基贴近调用者；设备证据归 krepi（B07）；跨项目登记与参与行到达时建行（B10）；浮动版本（B05）；主机期的余量与设备版优先（B04）；每版的门含四类内容（第 1–4、9 条随 A1 (a) 接受，第 5–8 条为所注的推荐默认）；纵切片；复核行；等锚点的队尾任务（第 10–12 条设计定，随 ADR-0033 审阅）。本文按这些规则把代码分到各版，由 A2 的 (b) 与这些规则推出下列安排：

- **显示栈主体在 0.1。** 显示栈设计 ADR、`display/` 工作区与协议 v0（暂定）、可信核心纯核心、无头与嵌套的服务器骨架、客户端库与桌面环境策略核心都在 0.1；0.2 承接显示栈的其余部分（受信呈现、剪贴板中介、截屏授权、重连、帧调度、输出管理、配额与威胁模型），并承接 0.1 只做了一部分的 W07、G01、H02、S16（承接的取法设计定，随 ADR-0033 审阅）。
- **框架交互扩展在 0.2。** W03、W04、W05、W06、W09、W10、C01、C02、C03、K08 与 E15 的一行或机制部分从数学组件版移到 0.2，它们消费 0.2 的多 surface、覆盖层与剪贴板中介；二维的部分（E15 的二维撤销等）仍随 0.3 的二维编辑（设计定，随 ADR-0033 审阅）。
- **0.2 不以锚 T04 为实例化前提。** 原推荐（B06）以“0.2 是显示栈版”为前提；A2 取 (b) 之后显示栈主体在 0.1，PR #263 又规定 `krepi/0.1/F01/T04` 不改分界，0.2 中等它的只剩设备端口的复核与需求 v2，由复核行承担（交付计划分配规则第 11 条）；0.2、0.3 的互换规则不再需要（设计定，随 ADR-0033 审阅）。
- **设备管理与受限模式界面在 0.5**（B09），赶上 krepi 0.6 的门对 CAP-18、CAP-19 的验收（门第 4 项锁 `v0.5.0-dev.1`）；四份 A2 规格行排在它们之前（A6 子项 (ii) 的 (a)）。
- **跨进程区域在 0.5**（B45），因为流程 1 子集与分屏多区域都在那一版；嵌入插槽（S06）只在一页多应用的组合方式改为嵌入时需要，在结构化数学版为条件项。
- **兼容最后**：0.8 先交开放平台（`v0.8.0-dev.1`），Linux 兼容在 `v0.8.0`，失败时可以降级而不拖住其余内容。
- **跨版本的代码。** 子功能只在下列情况下跨版本：主机期的机制与设备期的语义分开（S、K、I 域的大部分）；随 kalyx 的版本跟随（E12、E16、Y06、Y08 等）；可信核心的 A2 升级（S04、S05、S13、S15、K04、K05 在 0.5，S12 在 0.8）；产品屏与产品键盘的部分（锚 HW）；定版（S01、E16、J02 的冻结与 W06、W08 的 1.0 基线在 1.0）；1.0 之后的加深。各部分见 [拆分的代码](#拆分的代码)。

## 代码目录

13 个域共 197 个代码；“落点”列出代码所在的版本，落在多个版本的是拆分的代码，各部分见 [拆分的代码](#拆分的代码)。每个代码链接到研究文档中同名的一节（标题为“代码 名称”）。工作区、层次与依赖方向见 [kosmo 交付计划](kosmo.md)；研究文档的共同读法见 [共用约定](../docs/research/kosmo-target-foundations.md)。

### S 显示协议与显示服务器

S01–S18，共 18 个。范围：kosmo 原生显示协议；显示服务器的可信核心（会话与身份、缓冲与 surface、视图树、可信标示、剪贴板中介、截屏授权）、非可信部分（合成、帧调度、输出、恢复）与策略外壳模块；GUI 威胁模型。主要工作区：`display/`。研究文档：[s-display-server.md](../docs/research/kosmo-target/s-display-server.md)。

| 代码 | 名称 | 落点 |
| --- | --- | --- |
| [S01](../docs/research/kosmo-target/s-display-server.md#s01-显示协议-v0-与-wayland-对照表) | 显示协议 v0 与 Wayland 对照表 | 0.1、0.4、0.8、1.0 |
| [S02](../docs/research/kosmo-target/s-display-server.md#s02-服务器进程结构与可信核心分界) | 服务器进程结构与可信核心分界 | 0.1 |
| [S03](../docs/research/kosmo-target/s-display-server.md#s03-会话身份与角色授予) | 会话、身份与角色授予 | 0.1、0.4 |
| [S04](../docs/research/kosmo-target/s-display-server.md#s04-surface-与缓冲生命周期) | surface 与缓冲生命周期 | 0.1、0.4、0.5 |
| [S05](../docs/research/kosmo-target/s-display-server.md#s05-视图树栈序与遮挡规则) | 视图树、栈序与遮挡规则 | 0.1、0.5 |
| [S06](../docs/research/kosmo-target/s-display-server.md#s06-跨进程嵌入插槽) | 跨进程嵌入插槽 | 0.2、0.7 |
| [S07](../docs/research/kosmo-target/s-display-server.md#s07-合成与损伤区域) | 合成与损伤区域 | 0.1、0.4、0.5、0.6 |
| [S08](../docs/research/kosmo-target/s-display-server.md#s08-帧调度与同步来源) | 帧调度与同步来源 | 0.2、0.4、0.5、0.6 |
| [S09](../docs/research/kosmo-target/s-display-server.md#s09-呈现反馈与服务器追踪点) | 呈现反馈与服务器追踪点 | 0.2、0.4、0.5 |
| [S10](../docs/research/kosmo-target/s-display-server.md#s10-输出管理与面板电源) | 输出管理与面板电源 | 0.2、0.4、0.5、0.6 |
| [S11](../docs/research/kosmo-target/s-display-server.md#s11-光标) | 光标 | 0.8 |
| [S12](../docs/research/kosmo-target/s-display-server.md#s12-截屏与录屏授权) | 截屏与录屏授权 | 0.2、0.5、0.8 |
| [S13](../docs/research/kosmo-target/s-display-server.md#s13-剪贴板与拖放中介) | 剪贴板与拖放中介 | 0.2、0.4、0.5、0.8、1.0 之后 |
| [S14](../docs/research/kosmo-target/s-display-server.md#s14-服务器崩溃重启与客户端恢复) | 服务器崩溃、重启与客户端恢复 | 0.2、0.4、0.8 |
| [S15](../docs/research/kosmo-target/s-display-server.md#s15-可信标示区与可信路径) | 可信标示区与可信路径 | 0.2、0.5 |
| [S16](../docs/research/kosmo-target/s-display-server.md#s16-外壳特权协议与窗口策略模块) | 外壳特权协议与窗口策略模块 | 0.1、0.2 |
| [S17](../docs/research/kosmo-target/s-display-server.md#s17-内存核算每客户端配额与负载下的公平) | 内存核算、每客户端配额与负载下的公平 | 0.2、0.4、0.5 |
| [S18](../docs/research/kosmo-target/s-display-server.md#s18-gui-威胁模型与可信基清单) | GUI 威胁模型与可信基清单 | 0.2 |

### K 输入、键位与焦点

K01–K10，共 10 个。范围：从驱动交出的事件到“一个命令或一段文字送到焦点目标”为止：事件形态、键位表与多层键、重复与长按、服务器一级的焦点路由与代次、全局键与停止键、框架一级的事件传播与焦点、键到命令的绑定、文本输入与输入法、指点与触摸。主要工作区：`display/`（服务器一半）、`framework/`（客户端一半）。研究文档：[k-input-focus.md](../docs/research/kosmo-target/k-input-focus.md)。

| 代码 | 名称 | 落点 |
| --- | --- | --- |
| [K01](../docs/research/kosmo-target/k-input-focus.md#k01-输入事件形态与事件记录) | 输入事件形态与事件记录 | 0.1、0.4 |
| [K02](../docs/research/kosmo-target/k-input-focus.md#k02-键位表多层键与组合) | 键位表、多层键与组合 | 0.1、0.4、0.5、0.6 |
| [K03](../docs/research/kosmo-target/k-input-focus.md#k03-按键重复长按与去抖) | 按键重复、长按与去抖 | 0.1、0.4 |
| [K04](../docs/research/kosmo-target/k-input-focus.md#k04-焦点路由与焦点代次服务器一级) | 焦点路由与焦点代次（服务器一级） | 0.1、0.4、0.5 |
| [K05](../docs/research/kosmo-target/k-input-focus.md#k05-全局键与停止键的路径) | 全局键与停止键的路径 | 0.1、0.4、0.5、0.6 |
| [K06](../docs/research/kosmo-target/k-input-focus.md#k06-应用内焦点两级焦点与导航) | 应用内焦点、两级焦点与导航 | 0.1、0.2 |
| [K07](../docs/research/kosmo-target/k-input-focus.md#k07-事件传播与命中测试框架一级) | 事件传播与命中测试（框架一级） | 0.1 |
| [K08](../docs/research/kosmo-target/k-input-focus.md#k08-逻辑键到命令的绑定) | 逻辑键到命令的绑定 | 0.1、0.2、0.5、0.6 |
| [K09](../docs/research/kosmo-target/k-input-focus.md#k09-文本输入与输入法) | 文本输入与输入法 | 0.2、0.5、1.0 之后 |
| [K10](../docs/research/kosmo-target/k-input-focus.md#k10-指点与触摸) | 指点与触摸 | 0.2、0.8、1.0 之后 |

### W 框架核心与应用模型

W01–W17，共 17 个。范围：框架的架构范式、状态与版本化结果、布局、命令、撤销、主题、帧时钟、无障碍、本地化、剪贴板 API、多 surface 与区域宿主、区域协议、应用模型、作业与文档客户端、策略状态查询、GUI 缓存记账。主要工作区：`framework/`。研究文档：[w-framework-core.md](../docs/research/kosmo-target/w-framework-core.md)。

| 代码 | 名称 | 落点 |
| --- | --- | --- |
| [W01](../docs/research/kosmo-target/w-framework-core.md#w01-架构范式与框架路线) | 架构范式与框架路线 | 0.1 |
| [W02](../docs/research/kosmo-target/w-framework-core.md#w02-状态管理数据绑定与版本化结果槽) | 状态管理、数据绑定与版本化结果槽 | 0.1 |
| [W03](../docs/research/kosmo-target/w-framework-core.md#w03-布局) | 布局 | 0.1、0.2 |
| [W04](../docs/research/kosmo-target/w-framework-core.md#w04-命令与动作) | 命令与动作 | 0.1、0.2 |
| [W05](../docs/research/kosmo-target/w-framework-core.md#w05-撤销集成) | 撤销集成 | 0.2、0.5 |
| [W06](../docs/research/kosmo-target/w-framework-core.md#w06-主题样式与外观基线) | 主题、样式与外观基线 | 0.1、0.2、1.0 |
| [W07](../docs/research/kosmo-target/w-framework-core.md#w07-动画帧时钟与时间注入) | 动画、帧时钟与时间注入 | 0.1、0.2 |
| [W08](../docs/research/kosmo-target/w-framework-core.md#w08-无障碍树与测试查询) | 无障碍树与测试查询 | 0.1、1.0、1.0 之后 |
| [W09](../docs/research/kosmo-target/w-framework-core.md#w09-本地化与界面语言) | 本地化与界面语言 | 0.1、0.2、0.4 |
| [W10](../docs/research/kosmo-target/w-framework-core.md#w10-剪贴板与拖放应用一侧) | 剪贴板与拖放（应用一侧） | 0.2、0.4 |
| [W11](../docs/research/kosmo-target/w-framework-core.md#w11-多-surface覆盖层与区域宿主-api) | 多 surface、覆盖层与区域宿主 API | 0.2、0.4、0.5 |
| [W12](../docs/research/kosmo-target/w-framework-core.md#w12-区域协议) | 区域协议 | 0.4、0.5 |
| [W13](../docs/research/kosmo-target/w-framework-core.md#w13-应用模型与生命周期) | 应用模型与生命周期 | 0.1、0.4 |
| [W14](../docs/research/kosmo-target/w-framework-core.md#w14-作业客户端与版本化结果) | 作业客户端与版本化结果 | 0.1、0.4 |
| [W15](../docs/research/kosmo-target/w-framework-core.md#w15-文档客户端与共享值绑定) | 文档客户端与共享值绑定 | 0.4 |
| [W16](../docs/research/kosmo-target/w-framework-core.md#w16-策略状态查询) | 策略状态查询 | 0.4、0.5 |
| [W17](../docs/research/kosmo-target/w-framework-core.md#w17-gui-缓存记账与低内存丢弃) | GUI 缓存记账与低内存丢弃 | 0.3、0.4、0.5 |

### G 渲染、文字与字体

G01–G06，共 6 个。范围：显示列表与更新区域、CPU 软件光栅化、GPU 路径的判断、文字整形与布局、字体与字形缓存、图像编解码。主要工作区：`framework/`；像素格式在 `display/`。研究文档：[g-rendering-text.md](../docs/research/kosmo-target/g-rendering-text.md)。

| 代码 | 名称 | 落点 |
| --- | --- | --- |
| [G01](../docs/research/kosmo-target/g-rendering-text.md#g01-显示列表更新区域与渲染管线) | 显示列表、更新区域与渲染管线 | 0.1、0.2 |
| [G02](../docs/research/kosmo-target/g-rendering-text.md#g02-cpu-软件光栅化) | CPU 软件光栅化 | 0.1 |
| [G03](../docs/research/kosmo-target/g-rendering-text.md#g03-gpu-路径判断) | GPU 路径（判断） | 1.0 之后 |
| [G04](../docs/research/kosmo-target/g-rendering-text.md#g04-文字整形断行与双向文字) | 文字整形、断行与双向文字 | 0.1、0.3、1.0 之后 |
| [G05](../docs/research/kosmo-target/g-rendering-text.md#g05-字体字形缓存与字体资产) | 字体、字形缓存与字体资产 | 0.1、0.3 |
| [G06](../docs/research/kosmo-target/g-rendering-text.md#g06-图像解码编码与位图资源) | 图像解码、编码与位图资源 | 0.5、0.8 |

### C 通用控件与内容控件

C01–C13，共 13 个。范围：与内容无关的基础控件、文字框、菜单与对话框、滑杆；可复用的内容控件：表格网格、坐标平面、代码编辑器、终端仿真、输出视图、停止控件、诊断与目标视图、受限画布宿主。主要工作区：`framework/`。研究文档：[c-controls.md](../docs/research/kosmo-target/c-controls.md)。

| 代码 | 名称 | 落点 |
| --- | --- | --- |
| [C01](../docs/research/kosmo-target/c-controls.md#c01-基础控件集) | 基础控件集 | 0.1、0.2 |
| [C02](../docs/research/kosmo-target/c-controls.md#c02-文字框与多行文字区) | 文字框与多行文字区 | 0.2、0.5 |
| [C03](../docs/research/kosmo-target/c-controls.md#c03-菜单对话框弹出层与命令面板) | 菜单、对话框、弹出层与命令面板 | 0.2 |
| [C04](../docs/research/kosmo-target/c-controls.md#c04-滑杆与数值控件) | 滑杆与数值控件 | 0.5 |
| [C05](../docs/research/kosmo-target/c-controls.md#c05-表格网格) | 表格网格 | 0.7 |
| [C06](../docs/research/kosmo-target/c-controls.md#c06-坐标平面与版本化视口) | 坐标平面与版本化视口 | 0.7 |
| [C07](../docs/research/kosmo-target/c-controls.md#c07-代码编辑器内核) | 代码编辑器内核 | 0.6 |
| [C08](../docs/research/kosmo-target/c-controls.md#c08-词法高亮结构与诊断显示) | 词法高亮、结构与诊断显示 | 0.6 |
| [C09](../docs/research/kosmo-target/c-controls.md#c09-终端仿真内核) | 终端仿真内核 | 0.6 |
| [C10](../docs/research/kosmo-target/c-controls.md#c10-作业输出视图与输出有界) | 作业输出视图与输出有界 | 0.4 |
| [C11](../docs/research/kosmo-target/c-controls.md#c11-区域内的停止控件与作业状态) | 区域内的停止控件与作业状态 | 0.4 |
| [C12](../docs/research/kosmo-target/c-controls.md#c12-诊断列表与证明目标视图) | 诊断列表与证明目标视图 | 0.6 |
| [C13](../docs/research/kosmo-target/c-controls.md#c13-受限画布宿主与绘制预算) | 受限画布宿主与绘制预算 | 0.6、0.8 |

### E 数学编辑组件

E01–E17，共 17 个。范围：公式编辑结构、光标、空位、编辑命令、到 kalyx 的转换与读回、二维与矩阵输入、模板与函数目录、编辑器撤销、IF-03 的 kosmo 侧、公式编辑控件的对外接口。主要工作区：`framework/`。研究文档：[e-math-editing.md](../docs/research/kosmo-target/e-math-editing.md)。

| 代码 | 名称 | 落点 |
| --- | --- | --- |
| [E01](../docs/research/kosmo-target/e-math-editing.md#e01-编辑结构与稳定节点标识) | 编辑结构与稳定节点标识 | 0.1 |
| [E02](../docs/research/kosmo-target/e-math-editing.md#e02-光标与选区一行与二维) | 光标与选区（一行与二维） | 0.1、0.3 |
| [E03](../docs/research/kosmo-target/e-math-editing.md#e03-未完成输入与空位) | 未完成输入与空位 | 0.1 |
| [E04](../docs/research/kosmo-target/e-math-editing.md#e04-编辑操作与编辑命令) | 编辑操作与编辑命令 | 0.1 |
| [E05](../docs/research/kosmo-target/e-math-editing.md#e05-完成输入到线性文本的转换) | 完成输入到线性文本的转换 | 0.1 |
| [E06](../docs/research/kosmo-target/e-math-editing.md#e06-错误区间到节点的映射) | 错误区间到节点的映射 | 0.1 |
| [E07](../docs/research/kosmo-target/e-math-editing.md#e07-显示文本读回与往返) | 显示文本读回与往返 | 0.1 |
| [E08](../docs/research/kosmo-target/e-math-editing.md#e08-unicode字符集与标识符规则) | Unicode、字符集与标识符规则 | 0.1 |
| [E09](../docs/research/kosmo-target/e-math-editing.md#e09-二维编辑结构与模板输入侧) | 二维编辑结构与模板（输入侧） | 0.3 |
| [E10](../docs/research/kosmo-target/e-math-editing.md#e10-矩阵与向量输入) | 矩阵与向量输入 | 0.7 |
| [E11](../docs/research/kosmo-target/e-math-editing.md#e11-结构化输入kalyx-07-的-p2的接入) | 结构化输入（kalyx 0.7 的 P2）的接入 | 0.7 |
| [E12](../docs/research/kosmo-target/e-math-editing.md#e12-kalyx-升级与文法扩展的跟随) | kalyx 升级与文法扩展的跟随 | 0.3、0.7 |
| [E13](../docs/research/kosmo-target/e-math-editing.md#e13-公式模板) | 公式模板 | 0.3 |
| [E14](../docs/research/kosmo-target/e-math-editing.md#e14-函数目录与参数帮助) | 函数目录与参数帮助 | 0.3、0.7 |
| [E15](../docs/research/kosmo-target/e-math-editing.md#e15-编辑器内的撤销与重做) | 编辑器内的撤销与重做 | 0.2、0.3 |
| [E16](../docs/research/kosmo-target/e-math-editing.md#e16-if-03-约定的-kosmo-侧输入与显示) | IF-03 约定的 kosmo 侧（输入与显示） | 0.1、0.3、0.7、1.0 |
| [E17](../docs/research/kosmo-target/e-math-editing.md#e17-公式编辑控件的对外接口) | 公式编辑控件的对外接口 | 0.1、0.3 |

### Y 数学排版与结果显示

Y01–Y14，共 14 个。范围：结果显示模型与版本标注、呈现树、二维排版引擎、字符网格版面、断行、数的格式化、近似显示、显示设置、截断与省略、单位、化学式、复制与导出、排版控件与结果视图、推导步骤。主要工作区：`framework/`。研究文档：[y-math-typesetting.md](../docs/research/kosmo-target/y-math-typesetting.md)。

| 代码 | 名称 | 落点 |
| --- | --- | --- |
| [Y01](../docs/research/kosmo-target/y-math-typesetting.md#y01-结果显示模型与版本标注) | 结果显示模型与版本标注 | 0.1、0.3 |
| [Y02](../docs/research/kosmo-target/y-math-typesetting.md#y02-呈现树) | 呈现树 | 0.1、0.3 |
| [Y03](../docs/research/kosmo-target/y-math-typesetting.md#y03-二维排版引擎与-e09-共用) | 二维排版引擎（与 E09 共用） | 0.3 |
| [Y04](../docs/research/kosmo-target/y-math-typesetting.md#y04-字符网格排版与终端中的二维显示) | 字符网格排版与终端中的二维显示 | 0.3 |
| [Y05](../docs/research/kosmo-target/y-math-typesetting.md#y05-显示公式的断行与超宽结果) | 显示公式的断行与超宽结果 | 0.3 |
| [Y06](../docs/research/kosmo-target/y-math-typesetting.md#y06-数的格式化与记数法) | 数的格式化与记数法 | 0.3、0.7 |
| [Y07](../docs/research/kosmo-target/y-math-typesetting.md#y07-近似显示) | 近似显示 | 0.3 |
| [Y08](../docs/research/kosmo-target/y-math-typesetting.md#y08-显示设置与设置版本) | 显示设置与设置版本 | 0.3、0.7 |
| [Y09](../docs/research/kosmo-target/y-math-typesetting.md#y09-超大结果的截断省略与按需展开) | 超大结果的截断、省略与按需展开 | 0.1、0.3 |
| [Y10](../docs/research/kosmo-target/y-math-typesetting.md#y10-单位与量值的显示) | 单位与量值的显示 | 0.7 |
| [Y11](../docs/research/kosmo-target/y-math-typesetting.md#y11-化学式排版只排版) | 化学式排版（只排版） | 0.5 |
| [Y12](../docs/research/kosmo-target/y-math-typesetting.md#y12-复制与导出) | 复制与导出 | 0.3、0.7、0.8、1.0 之后 |
| [Y13](../docs/research/kosmo-target/y-math-typesetting.md#y13-排版控件与结果视图的对外接口) | 排版控件与结果视图的对外接口 | 0.1、0.3 |
| [Y14](../docs/research/kosmo-target/y-math-typesetting.md#y14-逐步推导的视图) | 逐步推导的视图 | 1.0 |

### N 文档、联动、Notes 与 Scratchpad

N01–N18，共 18 个。范围：Scratchpad 的历史、撤销、临时上下文、绘图切换与保存；文档结构、页面布局、保存重开、共享值与联动、受控重算、文档级撤销、问题隔离；Notes 与数学框；IF-12、IF-06 的 kosmo 侧。主要工作区：`framework/`（文档客户端、Scratchpad）、`desktop/`（文档模式、Notes）。研究文档：[n-documents-linked-values.md](../docs/research/kosmo-target/n-documents-linked-values.md)。

| 代码 | 名称 | 落点 |
| --- | --- | --- |
| [N01](../docs/research/kosmo-target/n-documents-linked-values.md#n01-scratchpad-历史与子表达式复用) | Scratchpad 历史与子表达式复用 | 0.1、0.3 |
| [N02](../docs/research/kosmo-target/n-documents-linked-values.md#n02-历史的引用清除回翻与持久) | 历史的引用、清除、回翻与持久 | 0.3、0.5 |
| [N03](../docs/research/kosmo-target/n-documents-linked-values.md#n03-scratchpad-撤销历史级与上下文级) | Scratchpad 撤销（历史级与上下文级） | 0.3 |
| [N04](../docs/research/kosmo-target/n-documents-linked-values.md#n04-临时上下文scratchpad-的变量与函数) | 临时上下文：Scratchpad 的变量与函数 | 0.3、0.4 |
| [N05](../docs/research/kosmo-target/n-documents-linked-values.md#n05-计算与绘图之间的切换) | 计算与绘图之间的切换 | 0.7 |
| [N06](../docs/research/kosmo-target/n-documents-linked-values.md#n06-显式保存为文档与变量冲突) | 显式保存为文档与变量冲突 | 0.4 |
| [N07](../docs/research/kosmo-target/n-documents-linked-values.md#n07-文档结构与文档模式) | 文档结构与文档模式 | 0.4、0.5 |
| [N08](../docs/research/kosmo-target/n-documents-linked-values.md#n08-页面布局与分屏) | 页面布局与分屏 | 0.5 |
| [N09](../docs/research/kosmo-target/n-documents-linked-values.md#n09-保存重开与视图重建) | 保存、重开与视图重建 | 0.4、0.5 |
| [N10](../docs/research/kosmo-target/n-documents-linked-values.md#n10-共享值与联动) | 共享值与联动 | 0.5 |
| [N11](../docs/research/kosmo-target/n-documents-linked-values.md#n11-受控重算与依赖环报告) | 受控重算与依赖环报告 | 0.5 |
| [N12](../docs/research/kosmo-target/n-documents-linked-values.md#n12-文档级撤销与重做) | 文档级撤销与重做 | 0.5 |
| [N13](../docs/research/kosmo-target/n-documents-linked-values.md#n13-问题隔离显式导入与库引用) | 问题隔离、显式导入与库引用 | 0.5、0.7 |
| [N14](../docs/research/kosmo-target/n-documents-linked-values.md#n14-notes富文本批注与图片) | Notes：富文本、批注与图片 | 0.5 |
| [N15](../docs/research/kosmo-target/n-documents-linked-values.md#n15-notes可重算或关闭的数学框) | Notes：可重算或关闭的数学框 | 0.5 |
| [N16](../docs/research/kosmo-target/n-documents-linked-values.md#n16-从选中的表达式打开图形页) | 从选中的表达式打开图形页 | 0.7 |
| [N17](../docs/research/kosmo-target/n-documents-linked-values.md#n17-if-12-值表示需求逐版登记) | IF-12 值表示需求（逐版登记） | 0.1、0.2、0.3 |
| [N18](../docs/research/kosmo-target/n-documents-linked-values.md#n18-if-06-存储的-kosmo-一侧) | IF-06 存储的 kosmo 一侧 | 0.5 |

### U 视图族与第一方应用

U01–U21，共 21 个。范围：计算器应用的装配；图形视图的应用一侧与 kamp、kyklo、krino 的框架需求；几何、证明、数据、金融、编程、终端、小组件、学习活动、电脑端编辑与采集的界面。主要工作区：`desktop/`；kamp、kyklo、krino 各自的仓库。研究文档：[u-views-first-party-apps.md](../docs/research/kosmo-target/u-views-first-party-apps.md)。

| 代码 | 名称 | 落点 |
| --- | --- | --- |
| [U01](../docs/research/kosmo-target/u-views-first-party-apps.md#u01-计算器应用) | 计算器应用 | 0.1、0.3、0.4、0.5、0.7、1.0 |
| [U02](../docs/research/kosmo-target/u-views-first-party-apps.md#u02-绘图数据的接收) | 绘图数据的接收 | 0.7 |
| [U03](../docs/research/kosmo-target/u-views-first-party-apps.md#u03-间断无定义区与保证等级的呈现) | 间断、无定义区与保证等级的呈现 | 0.7 |
| [U04](../docs/research/kosmo-target/u-views-first-party-apps.md#u04-追踪兴趣点与图形分析) | 追踪、兴趣点与图形分析 | 0.7 |
| [U05](../docs/research/kosmo-target/u-views-first-party-apps.md#u05-图上的拖动与滑杆联动) | 图上的拖动与滑杆联动 | 0.7 |
| [U06](../docs/research/kosmo-target/u-views-first-party-apps.md#u06-建在框架上的-kampkyklokrino) | 建在框架上的 kamp、kyklo、krino | 0.7 |
| [U07](../docs/research/kosmo-target/u-views-first-party-apps.md#u07-几何视图的宿主与交互分工) | 几何视图的宿主与交互分工 | 0.7 |
| [U08](../docs/research/kosmo-target/u-views-first-party-apps.md#u08-证明区域与检查记录) | 证明区域与检查记录 | 0.6 |
| [U09](../docs/research/kosmo-target/u-views-first-party-apps.md#u09-数据表视图与数据应用) | 数据表视图与数据应用 | 0.7 |
| [U10](../docs/research/kosmo-target/u-views-first-party-apps.md#u10-金融界面) | 金融界面 | 0.7 |
| [U11](../docs/research/kosmo-target/u-views-first-party-apps.md#u11-python-单元的运行模型) | Python 单元的运行模型 | 0.6 |
| [U12](../docs/research/kosmo-target/u-views-first-party-apps.md#u12-交互终端与作业流控制台) | 交互终端与作业流控制台 | 0.6 |
| [U13](../docs/research/kosmo-target/u-views-first-party-apps.md#u13-编程应用与-r04-例-3-的最小程序区域) | 编程应用与 R04 例 3 的最小程序区域 | 0.4、0.6 |
| [U14](../docs/research/kosmo-target/u-views-first-party-apps.md#u14-python-与-lean-工作进程的界面政策) | Python 与 Lean 工作进程的界面政策 | 0.6 |
| [U15](../docs/research/kosmo-target/u-views-first-party-apps.md#u15-小组件脚本运行时与语言决策项) | 小组件脚本运行时与语言（决策项） | 0.8 |
| [U16](../docs/research/kosmo-target/u-views-first-party-apps.md#u16-小组件的授权事件与变量访问) | 小组件的授权、事件与变量访问 | 0.8 |
| [U17](../docs/research/kosmo-target/u-views-first-party-apps.md#u17-小组件的安装登记保存与恢复) | 小组件的安装登记、保存与恢复 | 0.8 |
| [U18](../docs/research/kosmo-target/u-views-first-party-apps.md#u18-实验与仿真页) | 实验与仿真页 | 0.8 |
| [U19](../docs/research/kosmo-target/u-views-first-party-apps.md#u19-学习活动本地作答与自检) | 学习活动：本地作答与自检 | 0.8 |
| [U20](../docs/research/kosmo-target/u-views-first-party-apps.md#u20-电脑端编辑与预览) | 电脑端编辑与预览 | 0.8 |
| [U21](../docs/research/kosmo-target/u-views-first-party-apps.md#u21-采集与实验数据的界面归属待定) | 采集与实验数据的界面（归属待定） | 0.8 |

### H 桌面环境与系统界面

H01–H17，共 17 个。范围：外壳、窗口模型与布局策略、主屏与启动器、任务切换、全局停止与切换入口的呈现、状态区、通知、设置、设备管理、受限模式、会话、安装、文件浏览、系统对话框、生命周期的呈现、桌面环境协议、外部应用窗口的集成。主要工作区：`desktop/`；受信呈现在 `display/`。研究文档：[h-desktop-environment.md](../docs/research/kosmo-target/h-desktop-environment.md)。

| 代码 | 名称 | 落点 |
| --- | --- | --- |
| [H01](../docs/research/kosmo-target/h-desktop-environment.md#h01-外壳与第一屏外壳) | 外壳与第一屏外壳 | 0.1、0.4 |
| [H02](../docs/research/kosmo-target/h-desktop-environment.md#h02-窗口模型与布局策略) | 窗口模型与布局策略 | 0.1、0.2 |
| [H03](../docs/research/kosmo-target/h-desktop-environment.md#h03-主屏与启动器) | 主屏与启动器 | 0.1、0.4、0.5 |
| [H04](../docs/research/kosmo-target/h-desktop-environment.md#h04-任务切换) | 任务切换 | 0.1、0.4 |
| [H05](../docs/research/kosmo-target/h-desktop-environment.md#h05-全局停止与切换入口的呈现) | 全局停止与切换入口的呈现 | 0.1、0.2、0.4、0.5 |
| [H06](../docs/research/kosmo-target/h-desktop-environment.md#h06-状态区) | 状态区 | 0.1、0.4、0.5、0.6 |
| [H07](../docs/research/kosmo-target/h-desktop-environment.md#h07-通知) | 通知 | 0.1、0.4、0.5、0.8 |
| [H08](../docs/research/kosmo-target/h-desktop-environment.md#h08-设置应用) | 设置应用 | 0.4、0.5、0.6 |
| [H09](../docs/research/kosmo-target/h-desktop-environment.md#h09-设备管理界面cap-18) | 设备管理界面（CAP-18） | 0.5 |
| [H10](../docs/research/kosmo-target/h-desktop-environment.md#h10-受限模式界面cap-19) | 受限模式界面（CAP-19） | 0.5 |
| [H11](../docs/research/kosmo-target/h-desktop-environment.md#h11-会话) | 会话 | 0.4、0.5 |
| [H12](../docs/research/kosmo-target/h-desktop-environment.md#h12-应用的安装与登记界面) | 应用的安装与登记界面 | 0.5、0.8 |
| [H13](../docs/research/kosmo-target/h-desktop-environment.md#h13-文档与文件浏览) | 文档与文件浏览 | 0.4、0.5、0.8 |
| [H14](../docs/research/kosmo-target/h-desktop-environment.md#h14-系统对话框) | 系统对话框 | 0.4、0.5、0.8 |
| [H15](../docs/research/kosmo-target/h-desktop-environment.md#h15-应用启动与生命周期的呈现) | 应用启动与生命周期的呈现 | 0.1、0.4 |
| [H16](../docs/research/kosmo-target/h-desktop-environment.md#h16-桌面环境协议) | 桌面环境协议 | 0.2 |
| [H17](../docs/research/kosmo-target/h-desktop-environment.md#h17-外部与兼容应用窗口的集成) | 外部与兼容应用窗口的集成 | 0.8 |

### J SDK、第三方应用与 Linux 兼容

J01–J13，共 13 个。范围：SDK 门面与发布、模板与开发工具、协议绑定（Rust、C ABI、Go）、工具包原生后端、Wayland 兼容服务、X11 桥与兼容路径的缓冲、输入、数据传输、字体与主题、portal 与应用组。主要工作区：`framework/`（SDK 门面与绑定）；兼容服务与工具包原生后端在兼容与移植仓库。研究文档：[j-sdk-compat.md](../docs/research/kosmo-target/j-sdk-compat.md)。

| 代码 | 名称 | 落点 |
| --- | --- | --- |
| [J01](../docs/research/kosmo-target/j-sdk-compat.md#j01-sdk-门面与契约清单) | SDK 门面与契约清单 | 0.6 |
| [J02](../docs/research/kosmo-target/j-sdk-compat.md#j02-发布与分层稳定承诺) | 发布与分层稳定承诺 | 0.6、1.0 |
| [J03](../docs/research/kosmo-target/j-sdk-compat.md#j03-模板工程开发文档与开发工具) | 模板工程、开发文档与开发工具 | 0.8 |
| [J04](../docs/research/kosmo-target/j-sdk-compat.md#j04-协议接口描述与绑定生成) | 协议接口描述与绑定生成 | 0.6 |
| [J05](../docs/research/kosmo-target/j-sdk-compat.md#j05-go-绑定) | Go 绑定 | 0.8 |
| [J06](../docs/research/kosmo-target/j-sdk-compat.md#j06-工具包原生后端) | 工具包原生后端 | 0.8、1.0 之后 |
| [J07](../docs/research/kosmo-target/j-sdk-compat.md#j07-wayland-兼容服务) | Wayland 兼容服务 | 0.8 |
| [J08](../docs/research/kosmo-target/j-sdk-compat.md#j08-x11-桥) | X11 桥 | 0.8、1.0 之后 |
| [J09](../docs/research/kosmo-target/j-sdk-compat.md#j09-兼容路径的缓冲与渲染) | 兼容路径的缓冲与渲染 | 0.8 |
| [J10](../docs/research/kosmo-target/j-sdk-compat.md#j10-兼容的输入与数据传输桥) | 兼容的输入与数据传输桥 | 0.8 |
| [J11](../docs/research/kosmo-target/j-sdk-compat.md#j11-兼容的字体主题光标与设置) | 兼容的字体、主题、光标与设置 | 0.8 |
| [J12](../docs/research/kosmo-target/j-sdk-compat.md#j12-d-bus-与-portal) | D-Bus 与 portal | 0.8 |
| [J13](../docs/research/kosmo-target/j-sdk-compat.md#j13-兼容应用组的进程命名空间与生命周期) | 兼容应用组的进程、命名空间与生命周期 | 0.8 |

### I 平台适配、主机运行与 krepi 集成

I01–I12，共 12 个。范围：框架的平台接口与一致性套件、无头与主机窗口后端、终端前端、显示服务器客户端后端、服务器的主机后端、可选的 Linux 主机模式、krepi 设备后端、依赖倒置与集成入口、作业与文档的 krepi 后端、kalyx 版本对齐、对 krepi/0.1/F01/T04 的提案与复核。主要工作区：三个产品工作区；设备端口的实现在 krepi 的集成入口。研究文档：[i-platform-integration.md](../docs/research/kosmo-target/i-platform-integration.md)。

| 代码 | 名称 | 落点 |
| --- | --- | --- |
| [I01](../docs/research/kosmo-target/i-platform-integration.md#i01-平台接口与一致性测试套件) | 平台接口与一致性测试套件 | 0.1 |
| [I02](../docs/research/kosmo-target/i-platform-integration.md#i02-无头后端与事件脚本前端) | 无头后端与事件脚本前端 | 0.1 |
| [I03](../docs/research/kosmo-target/i-platform-integration.md#i03-主机窗口后端与主机预览) | 主机窗口后端与主机预览 | 0.1 |
| [I04](../docs/research/kosmo-target/i-platform-integration.md#i04-主机终端前端) | 主机终端前端 | 0.1 |
| [I05](../docs/research/kosmo-target/i-platform-integration.md#i05-显示服务器客户端后端) | 显示服务器客户端后端 | 0.1 |
| [I06](../docs/research/kosmo-target/i-platform-integration.md#i06-服务器的主机嵌套与无头后端) | 服务器的主机嵌套与无头后端 | 0.1 |
| [I07](../docs/research/kosmo-target/i-platform-integration.md#i07-linux-主机上的-drm-合成器与-wayland-前端可选) | Linux 主机上的 DRM 合成器与 Wayland 前端（可选） | 0.3、0.8 |
| [I08](../docs/research/kosmo-target/i-platform-integration.md#i08-krepi-设备后端) | krepi 设备后端 | 0.1、0.2、0.4、0.5、0.6、0.8 |
| [I09](../docs/research/kosmo-target/i-platform-integration.md#i09-依赖倒置与-krepi-集成入口) | 依赖倒置与 krepi 集成入口 | 0.1、0.4、0.6 |
| [I10](../docs/research/kosmo-target/i-platform-integration.md#i10-作业与文档的-krepi-后端) | 作业与文档的 krepi 后端 | 0.4 |
| [I11](../docs/research/kosmo-target/i-platform-integration.md#i11-kalyx-版本对齐ud-03) | kalyx 版本对齐（UD-03） | 0.4 |
| [I12](../docs/research/kosmo-target/i-platform-integration.md#i12-参与-krepi01f01t04) | 参与 krepi/0.1/F01/T04 | 0.1、0.2 |

### Z 工程、验证、性能与整机验收

Z01–Z21，共 21 个。范围：仓库布局与机械检查、拆仓触发、依赖与许可、std 放行表、工具链、验证分级、V 主线、随机与模糊测试、模型测试、金样、事件脚本、跨主机确定性、追踪与性能门、联合验收输入、R04 切片与四条整机流程。主要工作区：`xtask/` 与各工作区。研究文档：[z-engineering-verification.md](../docs/research/kosmo-target/z-engineering-verification.md)。

| 代码 | 名称 | 落点 |
| --- | --- | --- |
| [Z01](../docs/research/kosmo-target/z-engineering-verification.md#z01-仓库布局与依赖方向的机械检查) | 仓库布局与依赖方向的机械检查 | 0.1、0.8 |
| [Z02](../docs/research/kosmo-target/z-engineering-verification.md#z02-拆仓触发与复核登记) | 拆仓触发与复核登记 | 0.1 |
| [Z03](../docs/research/kosmo-target/z-engineering-verification.md#z03-依赖放行许可与供应链) | 依赖放行、许可与供应链 | 0.1 |
| [Z04](../docs/research/kosmo-target/z-engineering-verification.md#z04-std-接口放行表) | std 接口放行表 | 0.3 |
| [Z05](../docs/research/kosmo-target/z-engineering-verification.md#z05-工具链固定) | 工具链固定 | 0.1 |
| [Z06](../docs/research/kosmo-target/z-engineering-verification.md#z06-验证分级) | 验证分级 | 0.1、0.5、1.0 |
| [Z07](../docs/research/kosmo-target/z-engineering-verification.md#z07-v-主线与可信核心的-a2-规格) | V 主线与可信核心的 A2 规格 | 0.4、0.5、0.8 |
| [Z08](../docs/research/kosmo-target/z-engineering-verification.md#z08-随机与模糊测试) | 随机与模糊测试 | 0.1 |
| [Z09](../docs/research/kosmo-target/z-engineering-verification.md#z09-模型测试与有界穷举) | 模型测试与有界穷举 | 0.1、0.2 |
| [Z10](../docs/research/kosmo-target/z-engineering-verification.md#z10-金样分层与治理) | 金样分层与治理 | 0.1 |
| [Z11](../docs/research/kosmo-target/z-engineering-verification.md#z11-确定性事件脚本与可控后端) | 确定性事件脚本与可控后端 | 0.1、0.4 |
| [Z12](../docs/research/kosmo-target/z-engineering-verification.md#z12-跨主机确定性规则) | 跨主机确定性规则 | 0.1 |
| [Z13](../docs/research/kosmo-target/z-engineering-verification.md#z13-if-20-追踪链与输入到呈现时延) | IF-20 追踪链与输入到呈现时延 | 0.2、0.4 |
| [Z14](../docs/research/kosmo-target/z-engineering-verification.md#z14-帧时间与确定性工作量计数门) | 帧时间与确定性工作量计数门 | 0.3、0.5 |
| [Z15](../docs/research/kosmo-target/z-engineering-verification.md#z15-负载下的旧结果拒绝与取消时延) | 负载下的旧结果拒绝与取消时延 | 0.5 |
| [Z16](../docs/research/kosmo-target/z-engineering-verification.md#z16-给-krepi-的联合验收输入) | 给 krepi 的联合验收输入 | 0.1、0.4、0.8 |
| [Z17](../docs/research/kosmo-target/z-engineering-verification.md#z17-r04-的-kosmo-验收切片) | R04 的 kosmo 验收切片 | 0.1、0.4 |
| [Z18](../docs/research/kosmo-target/z-engineering-verification.md#z18-整机流程-1交互数学文档的-kosmo-部分) | 整机流程 1（交互数学文档）的 kosmo 部分 | 0.5、0.8 |
| [Z19](../docs/research/kosmo-target/z-engineering-verification.md#z19-整机流程-2几何探索的-kosmo-部分) | 整机流程 2（几何探索）的 kosmo 部分 | 0.8 |
| [Z20](../docs/research/kosmo-target/z-engineering-verification.md#z20-整机流程-3科学实验的-kosmo-部分) | 整机流程 3（科学实验）的 kosmo 部分 | 0.8 |
| [Z21](../docs/research/kosmo-target/z-engineering-verification.md#z21-整机流程-4编程与证明的-kosmo-部分) | 整机流程 4（编程与证明）的 kosmo 部分 | 0.4、0.6 |

## 各版本的目标内容

### 0.1 主机上的框架地基与一行计算器，显示协议 v0 与桌面环境策略核心

- **主题**：只在主机上。`v0.1.0-dev.1` 交付编辑结构与语义表达式分离的一行输入、到 kalyx 0.1.0 线性文本的转换、精确显示、带版本的主机作业层、Scratchpad、R04 例 1 的主机部分、只用 `std` 的行模式终端，以及自建框架的地基与框架上的一行计算器；`v0.1.0` 交付显示协议 v0（暂定）、可信核心纯核心、无头与嵌套的服务器骨架与客户端库，计算器成为 kosmo 显示服务器的第一个客户端，外壳骨架在服务器上托管两个计算器。同时会签 IF-03，以固定提交登记 IF-12 v1、显示栈提案、显示协议 v0、设备端口的 kosmo 一侧假设与对 krepi 的需求 v1。
- **地基**：仓库规则、三个产品工作区的布局与依赖方向检查、拆仓触发、供应链检查与工具链（Z01–Z03、Z05）；三项设计决策：编辑结构、版本、作业层、事件记录与前端（`kosmo/0.1/F00/T01`），框架设计（`kosmo/0.1/F00/T02`），显示栈设计（`kosmo/0.1/F00/T03`，v0 暂定）。各决策所定的锁定面 L1–L12 与归属见 ADR-0033。
- **内容**（76 个代码或部分）：
  - S：S01（路线与对象模型的决定、v0 规格、编解码与对照表初版（暂定））、S02、S03（主机上的模拟身份）、S04（状态机、主机缓冲与封存）、S05（全部机制）、S07（软件合成与格式转换）、S16（特权扩展 v0（暂定）与窗口策略模块的首个策略）
  - K：K01（事件脚本按 IF-04 的形状、规范化事件记录与主机键鼠归一）、K02（引擎与主机键位表）、K03（全部机制）、K04（全部机制（A1））、K05（短按路径（模拟 supervisor））、K06（单区域焦点）、K07、K08（最小键位表）
  - W：W01、W02、W03（行、列、滚动与基线）、W04（最小命令表）、W06（最小设计记号）、W07（时间注入与单线程事件循环的时钟）、W08（无障碍树与测试查询）、W09（字体覆盖检查）、W13（单线程事件循环与主机应用骨架）、W14（作业层的规则、主机作业层与协议桩）
  - G：G01（显示列表、更新区域与保留式缓存）、G02（光栅库的选型、CPU 光栅的实现）、G04（文字栈的选型、界面文字的最小切片）、G05（两款固定字体的选型、两款固定字体）
  - C：C01（标签、列表与滚动）
  - E：E01（表示的决定、全部）、E02（一行）、E03、E04、E05、E06、E07、E08、E16（0.1 一节）、E17（一维）
  - Y：Y01（kalyx 0.1 的行种类）、Y02（节点种类、原点标记与版面查询接口的规则）、Y09（文本截断）、Y13（最小结果视图）
  - N：N01（显示文本读回的复用）、N17（v1）
  - U：U01（终端中的一行计算器、框架上的一行计算器）
  - H：H01（外壳骨架）、H02（全屏优先、每页一个区域的首个策略）、H03（应用描述显示字段的需求（对 krepi））、H04（模型）、H05（非受信界面的模型）、H06（视图模型（模拟来源））、H07（视图模型）、H15（呈现与故障注入）
  - I：I01、I02、I03、I04（行模式）、I05、I06、I08（端口定义与一致性测试、需求 v1）、I09（对集成入口的需求 v1（含依赖集对齐））、I12（提案与登记）
  - Z：Z01（三个产品工作区、布局与方向规则、纯核心检查）、Z02、Z03（两级放行与许可检查）、Z05、Z06（0.1 的等级表）、Z08、Z09（作业终态与旧结果）、Z10、Z11（全部）、Z12、Z16（形式）、Z17（主机部分）
- **前提**：kalyx `v0.1.0`（已在 crates.io）；ADR-0033 与随附的计划变更（P0），PR #263 已把显示协议的路线、驱动与显示服务器的分界、停止键与 `krepi/0.1/F01/T04` 的范围登记为已定输入（合并提交 `960cc1a`）；显示栈提案的立场清单在 P0 之前以只记录负责人决定的计划变更（P1）合入 [显示栈提案](../docs/proposals/kosmo-display-stack.md)（设计 Q1 的 (b)）；版内三项决策任务的负责人 ADR。没有跨项目阻挡项；锚 T04 只触发暂定部分的复核。
- **状态**：已实例化：`kosmo/0.1/F00`–`kosmo/0.1/F09`（见 [0.1 阶段计划](kosmo-0.1.md)）。
- **检查点与规模**：`v0.1.0-dev.1`「框架上的一行计算器与行模式终端；IF-03、IF-12 v1 与显示栈提案」与 `v0.1.0`「经 kosmo 显示服务器（无头与嵌套）的计算器与外壳骨架；协议 v0（暂定）、设备端口与需求 v1 的登记」；10 个里程碑、39 个任务、实例化预算 81 个 PR，以 0.1 阶段计划为准。

退出门（判据以 0.1 阶段计划的阶段门与版本检查点为准）：

1. **用户能力**：`v0.1.0-dev.1`：在主机终端中逐行计算，看到带版本的精确结果、错误位置与空位；R04 例 1 的两种情形在主机线程上跑通；同一个计算器作为框架应用经无头后端由事件脚本驱动，视图模型记录、显示列表与像素摘要三层记录逐字节相同。`v0.1.0`：计算器作为 kosmo 显示服务器的客户端，在无头服务器上通过端到端、停止键短按（只取消焦点内的作业）与断开的场景，在嵌套后端上经 CI 构建并经替身测试；外壳在服务器上托管两个计算器，切换、停止入口、生命周期与通知的场景通过。
2. **组件证据**：编辑结构、公式转换、作业层、平台接口一致性套件、协议解码（含模糊测试）、视图树、焦点、缓冲生命周期、会话与设备端口、客户端传输与显示服务器后端、外壳特权扩展为 A1，其余为 A0（共享类型与计算器为 A0）；每个检查点都有调用关系判据，证明地基有调用者；ADR-0033 的锁定面 L1–L12 逐行对照 ADR、kosmo `docs/architecture.md` 与所在 crate，不一致为 0。
3. **跨项目收据**：IF-03 约定经 kalyx 会签（没有在线的 kalyx 会话时由负责人代审，B14）并由负责人批准；IF-12 v1、显示栈提案与对 krepi 的需求 v1 以固定提交登记；显示协议 v0（暂定）以固定提交登记，设备端口 v0 作为 IF-24 的 kosmo 一侧消费方假设登记；锚 T04 的复核按 ADR-0033 决策 12 办理。
4. **覆盖型义务**：每个 crate 在布局表登记层、导出、纯核心与暂定标记；每个外部包与字体资产在放行表与资产清单中；每个金样有引用；每个控件有无障碍角色；每个协议对象在 Wayland 对照表中有一行。

范围说明：

- **不含**（ADR-0030 决策 6 的新写法）：设备平台适配（0.4）；二维公式编辑与排版（0.3）；近似显示（0.3，等 kalyx `v0.3.0`）；图形视图（C06、U02–U05）；代码编辑器与终端视图的完整版随整机流程 4（C07–C09、U11、U12），R04 例 3 的机制视图在 0.4；受信呈现、剪贴板、重连、多 surface 与覆盖层、帧时钟与动画调度（0.2）；原始模式终端（0.3，可选）。
- **显示协议 v0 暂定。** 协议路线、驱动与服务器的分界和停止键路径是已定输入（PR #263 第 1–3 条，A4 (c)、A5 (a)、A8 (c)）；暂定的只是 kosmo 自己的对象模型与线格式，以及受 krepi 一侧硬件结论影响的端口细节。协议 v0 只在单独的暂定 crate 中，可信核心的纯核心与框架核心不依赖它，由 `cargo xtask check` 执行；可信核心先于协议实现，协议只把核心的状态投影到线格式。锚 T04 在显示栈 ADR 冻结开工记录之前到达的，受它约束的部分不标暂定；之后到达的按复核条件复核。v0 在 0.4 的 `v0.4.0-dev.1` 冻结。
- **框架路线（A3 (a)）。** 在基础构件 crate 上自建；光栅库、文字栈、确定性规则与两款固定字体由框架设计 ADR 在路线之内定，所选的库在 krepi 的用户态 target 上做一次只作参考、不进收据的交叉构建（`krepi/0.1/F05/T00` 的 SDK 包可用之后；赶不上时登记为风险。0.3 的 Z04 开工时（2026-12-23）仍不可用，已改到 0.4 的 I08 实例化时做，UD-51）。复核条件：通用控件层是否改用 Masonry，照 [ADR-0112](../docs/decisions/0112-kosmo-masonry-review.md) 决策 5、6 的条件与时间复核（2026-12-23 复核过一次，结论是不改用）。B41：框架设计 ADR 选渲染器之前，在负责人的 Pi 5 上做无头软件渲染的参考测量，开工时先把命令与接线状态交负责人确认，数据只作参考、不进收据。
- **A2 的子项**按推荐：二维编辑的表示与空位模型在 0.1 的设计 ADR 中定，用一个原型验证分式、幂与矩阵，不提前交互（子项 (ii) 的 (b)）；排版只定呈现树的节点种类、原点标记与版面查询接口的规则，显示需求清单写进 IF-03 约定（子项 (iii) 的 (a)）；文档模型只在 IF-12 v1 中补三条需求（子项 (iv) 的 (a)）；原始模式终端在 0.3，可选（子项 (v) 的 (a)）；显示栈与 GUI 需求提案是 0.1 推进队列第 1 位的 S 级任务（子项 (i) 的 (a)）。
- **判据细节**：一行编辑结构升为 A1（B35）；作业层的完成与取消竞态取“取消先被受理则终于取消并丢弃结果”，告知 krepi 会话，不作 krepi 的判据（B38）；金样的治理并入首个产生像素金样的任务，像素金样容差为 0，托管 CI 为权威（B37）；每个交付 feature 文档的任务在同一 PR 把 kosmo `docs/scope.md` 的对应行改为 `partial`（B40），范围页按新定位改写并补上设备管理一行（UD-02）由 `kosmo/0.1/F00/T00` 承担。
- **依赖**：kalyx 只由数学适配 crate（`kosmo-math-kalyx`）依赖，框架核心与通用控件不依赖 kalyx（B42）；主机窗口库只在嵌套后端 crate 的放行项中；主机作业桩以后由 krepi 0.4 的主机 OS 后端（「R04 交互闭环」的余部）取代（明知的返工；作业桩多留两版，不挡 kosmo 的门，ADR-0052 决策 37）。
- **交给 `krepi/0.1/F01/T04` 的是显示栈提案（文字）。** 可运行的端口在 0.1 后段登记，服务 krepi 0.2 前复核；负责人选 A2 的 (b) 时所列“交给该任务可运行的端口”一条利因此不兑现，负责人维持这一排法（设计 Q2 的 (a)，理由见 ADR-0033 决策 29）。

### 0.2 显示栈成形与框架的交互扩展（主机）

- **主题**：显示栈在主机上成形：受信呈现、剪贴板中介、截屏授权的机制、重连、帧调度与追踪点、多 surface 与覆盖层；计算器得到菜单、命令面板、撤销与跨客户端复制。
- **首个里程碑**：GUI 威胁模型与可信基清单的决策 ADR（S18，B54），排在推进队列第 2 位；第 1 位留给尚未完成的锚 T04 复核行，没有复核行时它在第 1 位。实例化时没有复核行，负责人定 UD-59 的需求逐版更新一行排第 1 位、本 ADR 排第 2 位（负责人 2026-12-09 定，OD-U116）。
- **内容**（36 个代码或部分）：
  - S：S06（协议预留）、S08（仿真）、S09（协议与仿真）、S10（逻辑输出）、S12（机制与测试（不开放采集接口））、S13（剪贴板中介的机制）、S14（协议、客户端库与杀进程测试）、S15（机制与预渲染位图）、S16（定稿：显隐、层次、焦点转移与报告（随 H16））、S17（有界队列与轮转）、S18
  - K：K06（两级焦点）、K08（主机与设备键位表分开）、K09（协议对象预留）、K10（对象预留）
  - W：W03（网格与字号档）、W04（菜单与命令面板的数据模型）、W05（控件本地撤销）、W06（高对比度与字号档）、W07（统一帧时钟与动画调度（输入是服务器的帧事件，B51））、W09（界面文字外置、区域数据编入与数学记号不本地化的机制）、W10（应用内与接剪贴板中介）、W11（多 surface 与覆盖层）
  - G：G01（客户端的帧调度）
  - C：C01（其余基础控件）、C02（单行文字框）、C03
  - E：E15（一行编辑的撤销与重做）
  - N：N17（逐版登记（保存或交换的内容有变时，B28））
  - H：H02（弹出层与对话框分角色、按键导航、页内分区归文档布局的规则）、H05（受信呈现）、H16
  - I：I08（按锚 T04 的复核（触发时建行））、I12（锚 T04 之后的复核与需求 v2（触发时建行））
  - Z：Z09（焦点代次的交错）、Z13（服务器追踪点）
- **前提**：本版内容按 A2 (b) 由设计调整（ADR-0033 决策 7，设计定，随 ADR-0033 审阅）。`v0.1.0` 已打；GUI 威胁模型 ADR（队首）；不以锚 T04 为实例化前提，锚 T04 到达时由当时版本建复核行，需求 v2 随之（B10；理由见本文 [分配规则](#分配规则)）；没有 kalyx 前提。
- **状态**：已实例化：`kosmo/0.2/F00`–`kosmo/0.2/F08`（见 [0.2 阶段计划](kosmo-0.2.md)）。
- **检查点与规模**：只设 `v0.2.0`；9 个里程碑、22 个任务、实例化预算 59 个 PR，以 0.2 阶段计划为准。

退出门：

1. **用户能力**：计算器与外壳在服务器上：弹出层、菜单与命令面板经两级焦点；结果从一个客户端复制、粘贴到另一个；可信标示区与停止、切换入口的受信呈现不被应用覆盖；杀掉服务器后客户端重连、视图重建；一行编辑可以撤销。
2. **组件证据**：剪贴板中介、截屏授权与可信标示的纯核心为 A1（契约、负例、有界穷举与冻结向量）；重连与 epoch 的一致性测试；每客户端配额的洪泛负例；帧时钟与动画调度空闲时零帧，经注入的时钟逐字节相同。
3. **跨项目收据**：GUI 威胁模型 ADR 已合入；锚 T04 的首次触发已由 ADR-0051 吸收，需求 v1 以它为输入；ADR-0051 复核条件第 1 条再次触发的，设备端口 v0 的复核完成并重新登记，需求 v2 登记，复核按交付计划分配规则第 11 条建行；没有触发的，本版不等；IF-20 的服务器追踪点表（IF-20 加 ui）；IF-12 逐版登记。
4. **覆盖型义务**：每个新协议对象在 Wayland 对照表中有一行；每个可信核心状态机满足纯核心规则；每个服务器追踪点在 IF-20 的点表中；每个新控件有无障碍角色。

范围说明：

- **可信核心的结构**按 A6 子项 (i) 的 (a)：窗口与布局策略模块先与服务器同进程、按可拆分写；可信标示区、全局停止与切换入口的受信呈现由服务器以预渲染位图自绘，其余外壳（启动器、状态区、通知、系统界面）是经外壳特权扩展交互的客户端。剪贴板中介、截屏授权与可信标示的纯核心按 0.1 的视图树、焦点与缓冲生命周期的同一写法：纯核心加外壳，每个状态机写编号需求，有界穷举的输入与结果入库为冻结向量，供 0.5 的 A2 规格重放。
- **GUI 威胁模型与可信基清单**以 koine 的一份新 ADR 补充 ADR-0020 的 GUI 一节，技术规则写进 kosmo 的公开安全文档（B54）；它是 0.5 的 A2 规格的需求来源，也是 krepi 0.6「EL0 可信基可执行规格」是否把 kosmo 的可信核心列为外部对象的输入。
- **桌面环境协议**是显示协议的外壳扩展（H16），不另设接口编号（B26）；外壳特权扩展在本版定稿（S16）。
- **帧时钟与动画调度**（B51）：框架提供统一的帧时钟与动画调度，滑杆播放、几何动画与小组件定时器共用并受统一预算，测试只注入一个时钟；输入是 kosmo 显示服务器的帧事件。
- **只预留的部分**：截屏授权只交机制与测试，不开放采集接口（0.8）；嵌入插槽（S06）、文本输入与输入法（K09）、指点与触摸（K10）只在协议中预留对象。
- **窗口模型**（H02）：弹出层与对话框分角色、按键导航、页内分区归文档布局的规则；首个窗口策略（应用全屏、每页一个区域）已在 0.1。
- **撤销**（B61）：编辑器与控件本地的一层先于文档级的一层；一行编辑的撤销在本版，二维编辑的撤销在 0.3，文档级撤销在 0.5。

### 0.3 数学组件、二维编辑与排版、kalyx 0.2 与 0.3 的升级（主机）

- **主题**：数学组件在框架上成形：二维公式编辑与排版、结果视图、模板与函数目录、Scratchpad 的回翻与撤销；kalyx 0.2、0.3 的新文法与近似显示；终端中的二维结果；主机侧的性能门。
- **首个里程碑**：数学排版与字体的决定：二维排版引擎是否自写（Y03）、数学字体的选型（G05）；字体只用不改动的 OFL-1.1 字体文件，第三方字体放在所属 crate 的资产目录，各带原许可文件与资产清单（B21）；候选也收只有 CFF 轮廓的 OTF（负责人 2026-12-22 定，OD-U135）。实例化时这项决定在首个里程碑 `kosmo/0.3/F00` 中，排在推进队列第 3 位；第 1、2 位是对 krepi 需求的逐版更新与基座（版本号、CI 降时与探针）（随 0.3 的实例化批准，OD-U137）。
- **内容**（31 个代码或部分）：
  - W：W17（主机计量）
  - G：G04（字体回退）、G05（数学字体的选型、数学字体与字形缓存计量）
  - E：E02（二维）、E09、E12（kalyx 0.2、kalyx 0.3）、E13、E14（静态表）、E15（二维编辑的撤销与重做）、E16（0.2 一节、0.3 一节）、E17（二维）
  - Y：Y01（P0 的行种类）、Y02（实现）、Y03（自写与否的决定、全部）、Y04、Y05、Y06（精确有理数）、Y07、Y08（O8 之前的模型）、Y09（结构化省略与展开）、Y12（线性文本的复制）、Y13（完整）
  - N：N01（复制 P3 类型化值）、N02（引用、清除与回翻）、N03、N04（主机桩（O-ENV））、N17（按 P3 的 v2）
  - U：U01（二维输入、结果与历史）
  - I：I07（DRM 会话合成器（可选：负责人要求在 krepi 的产品驱动之前试产品屏时，由计划变更插入锚 HW 之后的任一版））
  - Z：Z04、Z14（主机侧计数门）
- **前提**：`v0.2.0` 已打；数学排版与字体的决定（队首）；锚 K2（只挡 kalyx 0.2 的升级，已于 2026-12-14 到达；这次升级排在前部：标签已到，二维模板要用 kalyx 0.2 的写法，且两者改同一批文件，负责人 2026-12-22 定，OD-U136）；锚 K3（只挡 kalyx 0.3 的升级、近似显示与 IF-12 v2，排在队尾）。kalyx 的标签未发布到 crates.io 时按 TS-07 第 8 项交负责人，不改依赖政策；kalyx 交付计划已写明每个版本标签都发布到 crates.io（B24，casxi-build#270）。
- **状态**：已实例化：`kosmo/0.3/F00`–`kosmo/0.3/F08`、`kosmo/0.3/P00`（见 [0.3 阶段计划](kosmo-0.3.md)）。
- **检查点与规模**：设 `v0.3.0-dev.1`（计算器里能二维输入并看到二维结果，收不等 kalyx 0.3.0 的内容）与 `v0.3.0`（其余内容，门在锚 K3 之后，是交付计划 [分配规则](kosmo.md#分配规则) 第 12 条的例外）；10 个里程碑、33 个任务、预算 84 个 PR，以 0.3 阶段计划为准。预算超出每版 60 个 PR 的指引，任务数比 30 个的指引多 3 个，是负责人认可的偏离（负责人 2026-12-22 定，OD-U134；2026-12-23 定，OD-U143），其中 1 行与 2 个 PR 是项目会话 2026-12-24 照 OD-U159 加的，1 行与 1 个 PR 是 2026-12-27 照 CI 时间的线加的（OD-U137）。

退出门：

1. **用户能力**：二维公式编辑与排版、结果视图、模板与函数目录、Scratchpad 的回翻与撤销；二维编辑可以撤销；kalyx 0.2、0.3 的新文法与近似显示；终端中显示二维结果。
2. **组件证据**：排版引擎的布局树与像素金样；转换与读回对新 kalyx 版本的差分测试与跨版本语料重放；帧时间与确定性工作量计数门（主机侧 P 主线，阈值在测量前定，B12；读作 CI 只对工作量计数设门，帧时间只记录，随 0.3 的实例化批准，OD-U137；Pi 5 上的测量只作参考，负责人 2026-12-22 定，OD-U135）。
3. **跨项目收据**：IF-03 的 0.2、0.3 两节经会签；IF-12 v2 按 kalyx 0.3 的 P3 以固定提交登记，krepi 0.2 已实例化的，按接口变更流程经 krepi 确认（B28）；所锁 kalyx 不早于 `0.3.0`；std 接口放行表作为 IF-21 的需求登记（B23）。
4. **覆盖型义务**：新的值种类与显示项在 IF-03 的对照中各有一行；新界面文字外置；字体与资产的许可清单；主题记号覆盖每个控件；每个新控件有无障碍角色与名字，二维公式与结果另有线性文字（随 0.3 的实例化批准，OD-U137）。

范围说明：

- **kalyx 的升级**（E12）：按 kalyx 文法“单一文法、只增不改”跟随，0.2 的多参数调用、常数与条件，0.3 的集合字面量、赋值 `a = 表达式`、单行函数定义 `fn f(x) = 表达式` 与函数调用；多行程序本版不收，随代码编辑器（C07；负责人 2026-12-22 定，OD-U134），写在一行里的语句块与字符串输入也随代码编辑器（随 0.3 的实例化批准，OD-U137）；升级之后转换与读回对新版本做差分测试，与 krepi 锁定的 kalyx 对齐在 0.4（I11）。
- **近似显示**（B33）：kalyx 0.7 之前，近似值只显示 kalyx P0 的文本，kosmo 不对中点与半径做舍入；精确有理数的十进制呈现可以由 kosmo 做（Y06 的精确有理数部分）。请 kalyx 在 0.3 的 P0 中给出十进制中点与半径一事已有答复：近似值的结果行恒有第 9 栏，写十进制的中点与半径（[ADR-0104](../docs/decisions/0104-kalyx-0.3-numerical-and-random.md) 的 DP01），kosmo 照原文显示。
- **显示设置**（B34）：kalyx 0.7 的 O8 之前不提供角度制等语义设置，界面置灰，近似经显式命令；语义设置计入设置版本，纯呈现选项另记、只重排不重算；位数超过已证明精度时提交补算作业（版本不变、新作业标识），极坐标形式同样以作业求得，本版只给近似的模与辐角（弧度），精确的写法等 kalyx 0.7（随 0.3 的实例化批准，OD-U137）；显示模式为精确与近似并列，另有只显示近似的模式。
- **函数目录与模板**（B31）：kalyx 0.7 之前由 kosmo 维护随锁定版本的静态表，以一致性测试对照 kalyx 的注册表与分派表；kalyx 0.7 起与 P1 的输出名和 O4 的注册表对照（E14 的注册表目录部分）。要第二个操作数的操作（代入、询问性质一类）在本版只有终端命令，计算器里给第二个操作数的输入栏在结构化数学版（E11；随 0.3 的实例化批准，OD-U137）。
- **矩阵与向量**（B32）：线性写法由 kalyx 决定，已有答复：kalyx 0.3 不加，`[[1, 2], [3, 4]]` 读作列表的列表，写法留到 kalyx 0.4 定（[ADR-0103](../docs/decisions/0103-kalyx-0.3-grammar.md) 的 DP09）。本版因此不做矩阵输入（负责人 2026-12-22 定，OD-U134）；编辑模型与转换都在结构化数学版（E10），kosmo 在那之前锁定 kalyx 0.4 或更高的版本时，由当时版本的计划变更提前（随 0.3 的实例化批准，OD-U137）。
- **Scratchpad 的临时上下文**（B47）：Scratchpad 是计算器的无文档模式；外壳给它的全局快捷键移到 0.4（负责人 2026-12-22 定，OD-U135），由 H01 做，须在 `v0.4.0-dev.1` 冻结显示协议之前加入（随 0.3 的实例化批准，OD-U137）；主机上先以进程内 kalyx O-ENV 的桩替代，设备上是文档服务中与文档隔离、不持久的作用域（N04 的 0.4 部分）。
- **IF-12 v2**（N17）：按 kalyx 0.3 的 P3 更新；锚 K3 早于本版到达时，由当前版本的计划变更建行（B10）。
- **复制与文字**：结果只复制线性文本；LaTeX 与两种 MathML 在结构化数学版（Y12；负责人 2026-12-22 定，OD-U135），多种表示（含二维文字）一起复制也在那一版，UnicodeMath 在 1.0 之后（随 0.3 的实例化批准，OD-U137）。双向文字移出本版，本版只做字体回退（G04；负责人 2026-12-22 定，OD-U134）；双向文字排在 1.0 之后，界面语言含从右到左的文字时由当时的计划变更提前（随 0.3 的实例化批准，OD-U137）。
- **只做用得到的外形**（E09、E13、Y03）：本版的二维模板只有分式、上标、平方根、n 次根、绝对值与分段函数。矩阵的排版语料随 E10 在结构化数学版；大运算符、上下限与重音的排版，以及求导、积分与求和的二维模板，随 E12 在结构化数学版的升级；下标输入模板不做，没有排版本；`for`、`if` 的程序模板随代码编辑器（C07）（随 0.3 的实例化批准，OD-U137）。
- **可选内容不计入规模**：原始模式终端（I04）与 Linux 主机上的 DRM 会话合成器（I07），本版都不做（负责人 2026-12-22 定，OD-U134）。I04 的原始模式没有排版本（随 0.3 的实例化批准，OD-U137）；I07 只在负责人要求在 krepi 的产品驱动之前试产品屏时由计划变更插入锚 HW 之后的任一版，要系统 C 库的例外（B53）。

### 0.4 设备首版：R04（与 krepi 0.2 配对）

- **主题**：kosmo 在 krepi 上运行。用户在 Pi 5 的开发显示与 USB 键盘上使用一行计算器、第一屏外壳与 R04 例 1、例 3 机制版的场景；krepi 0.2 的首个检查点锁定 `v0.4.0-dev.1`。本版只写设备语义：协议 v0 冻结、krepi 共享缓冲上的撤权与租约、设备端口的一致性、作业与文档客户端换成 krepi 的服务、第一屏外壳上设备；V 主线照抄与 V00 在 `v0.4.0` 部分。
- **首个里程碑**：对齐：设备端口对照冻结的 IF-24 最小帧缓冲子集，落实依赖集对齐（I08、I11）；协议 v0 冻结与 krepi 传输端口（S01、I09）。
- **内容**（53 个代码或部分）：
  - S：S01（v0 冻结与 krepi 传输）、S03（krepi 认证端点）、S04（krepi 共享缓冲、撤权与租约）、S07（Pi 5 实测）、S08（开发显示的同步来源）、S09（QEMU、Pi 5 与 HIL）、S10（HDMI）、S13（设备上的文字与结构化数学）、S14（接 supervisor）、S17（设备上的洪泛负例）
  - K：K01（USB HID 与 virtio-input）、K02（开发键盘）、K03（设备验证）、K04（设备验证）、K05（紧急路径的 kosmo 一侧（驱动一段在 krepi））
  - W：W09（界面语言（B59：首个设备版本之前另定））、W10（设备上）、W11（同进程区域宿主）、W12（同进程文档区域）、W13（krepi 登记、生命周期与重建）、W14（换 krepi Job 协议）、W15、W16（默认放行的检查点）、W17（接内存压力信号）
  - C：C10、C11
  - N：N04（文档服务中的作用域）、N06、N07（最小结构）、N09（内存后端的保存重开）
  - U：U01（设备上的一行计算器）、U13（最小程序区域）
  - H：H01（设备第一屏、Scratchpad 的全局快捷键与系统键的动作）、H03（静态登记）、H04（设备）、H05（非受信界面与受信呈现的设备切片）、H06（时间与作业）、H07（作业完成）、H08（输入与关于）、H11（外壳重启与视图重建）、H13（文档列表（内存后端））、H14（关闭与强制关闭）、H15（设备）
  - I：I08（krepi 实现的最小帧缓冲子集（kosmo 一侧的一致性））、I09（集成入口）、I10、I11
  - Z：Z07（照抄与 V00）、Z11（交 krepi 的 HIL 重放）、Z13（HIL 整段时延）、Z16（登记）、Z17（设备部分）、Z21（机制版）
- **前提**：`v0.3.0` 已打；锚 P2：krepi 0.2 实例化，其「设备权限、输入与显示」「文档服务与应用平台」（原「文档与 GUI 桥接」）已按 kosmo 的定位改写（ADR-0033 登记的 krepi 0.2 前复核的输入，ADR-0052 已写进条目，见 krepi 目标全集的 [复核输入的去向](krepi-target-scope.md#复核输入的去向)）；IF-24 的最小帧缓冲子集在 krepi 一侧冻结；锚 K3；依赖集对齐（UD-03）：krepi 的集成入口构建 kosmo 的 crate 时，外部包的版本与 kosmo 所锁标签上的 `Cargo.lock` 一致，kalyx 是其中一项；主机 OS 后端所用主机 OS 的负责人 ADR；界面语言在本版之前另定（B59，OD-U06）。OD-K04 已由 [ADR-0034](../docs/decisions/0034-krepi-process-posix-linux-baseline.md) 决策 13 定为 OK-1（krepi 0.2 的线程运行时建在 newlib 上），它只关系 krepi 0.2 的线程化运行时，不挡本版（B30）。只在检查点记录中引用、不作实例化前提的 krepi 一侧内容（B07）：HIL 的注入与采集；输入与取消的时延阈值与长按时长（负责人在测量前定）；保留停止键的驱动一段与前台会话的登记；内存压力信号。
- **状态**：未实例化。
- **检查点与规模**：`v0.4.0-dev.1`：R04 切片，协议 v0 在此冻结，供 krepi 0.2 首个检查点锁定；`v0.4.0`：其余内容与 V00。约 21 个任务、PR 上限约 53。

退出门：

1. **用户能力**：kosmo CI 上，例 1 与例 3 机制版的场景经无头后端与设备端口一致性套件通过；Pi 5 上的同一场景由 krepi 0.2 的 R04 收据证明，kosmo 的门只引用。
2. **组件证据**：协议 v0 冻结；设备端口一致性套件为 A1；krepi 共享缓冲语义下的撤权与租约用例；V00 的门与陈述哈希。
3. **跨项目收据**：`v0.4.0-dev.1` 的固定提交供 krepi 锁定；依赖集对齐（UD-03）；联合验收输入登记（Z16）；IF-12 逐版登记。
4. **覆盖型义务**：IF-20 的追踪点表；IF-11 的应用描述字段；每条设备语义在一致性套件中有正例与负例。

范围说明：

- **R04 的范围**（负责人 2026-11-08 已定的输入）：例 1 的设备部分；例 3 只验机制：一个持续输出或循环的隔离 worker，GUI 保持可编辑，输出有界，先取消、再强杀，文档保留源内容与终态；kosmo 一侧是区域内的停止控件、有界输出视图与最小程序区域（C10、C11、U13），宿主是 kosmo 仓库中的最小程序应用，先用测试 worker，不以语言运行时为前提（B49）。例 2 移出 R04（见结构化数学版的范围说明）。
- **设备端口与集成入口**（B25）：kosmo 定义设备端口、客户端传输与作业、文档后端的端口和一致性测试；krepi 的集成入口以 submodule 锁定 kosmo 的标签提交、实现这些端口，并构建设备上的二进制与主机 OS 后端；kosmo 不依赖 krepi 的 crate。可信核心与驱动交接处的一小段胶水因此在 krepi 仓库、等级按 krepi 的规则；设备端口 trait 与它所对应的 krepi 设备服务接口（IF-24，由 krepi 规定）分为两层。
- **设备上不用线程**（B30）：kosmo 的应用用单线程事件循环，作业经 Job 服务异步进行；显示服务器至少到 R04 用单线程事件循环加优先队列与分片合成，怎样做到“合成慢时丢帧，不拖慢输入与停止”由显示栈设计 ADR 定；R04 因此不以 krepi 的线程化运行时为前提（OD-K04 已由 [ADR-0034](../docs/decisions/0034-krepi-process-posix-linux-baseline.md) 决策 13 定为 OK-1，R04 不推迟）。
- **停止键**（PR #263 第 3 条）：短按经 kosmo 服务器，取消焦点内的作业；输入设备服务的配置中登记的保留停止键的长按由 krepi 输入驱动识别、直通 root supervisor，服务器无响应时仍有效。K05 在本版只做紧急路径的 kosmo 一侧：接收接管通知并呈现状态，服务器被重启后的重连与界面状态恢复；长按时长与紧急动作在测量之前由负责人定。
- **第一屏外壳**（B50）：单应用全屏、应用切换、全局停止与切换入口、状态行；分屏多区域等 krepi 0.4 的文档联动与 krepi 0.6 的流程 1 子集。H01 在本版另有两件事：打开 Scratchpad 的全局快捷键（B47；移到本版由负责人 2026-12-22 定，OD-U135），所需的外壳事件在 `v0.4.0-dev.1` 冻结协议 v0 之前加入；设备登记的系统键现在都只会变成“切换”，在本版改成各键各自的动作（加入的期限与系统键都随 0.3 的实例化批准，OD-U137）。
- **随首个调用者补建的基础控件**（C01，UD-118）：开关与单选组（H08 用）、分隔视图（W12 用）、列表的虚拟化与多选（H13 用）在本版建，不另计代码与部分（随 0.3 的实例化批准，OD-U137）。
- **文档**（B60、B64）：kosmo 不建自己的内存文档后端，只用脚本化替身开发与测试界面逻辑；本版的保存重开与文档列表在 krepi 0.2 的文档服务上，耐久与断电随 krepi 0.6 的存储栈在 0.5，kosmo 0.4 至 0.5 之间设备上的文档不保证耐久（ADR-0052 决策 41；B2-50）。Scratchpad 显式保存为文档（N06）默认存为新问题（新文档或当前文档），按构造无冲突；显式选已有问题时逐名解决，默认改名。
- **V 主线**（A6 子项 (ii) 的 (a)）：在固定的 krepi 提交上照抄形式化工具、建 V00（工程、门与陈述哈希），在 `v0.4.0-dev.1` 之后；形式化作业是单独的、非 required 的托管作业。
- **界面语言**（B59）在本版之前另定，它决定字体体积与是否要中文输入法；在此之前不带中日韩字体。

### 0.5 整机一：流程 1 子集、设备管理与受限模式（与 krepi 0.6 配对）

- **主题**：用户在设备上完成整机流程 1 的子集（定义参数与函数 → 公式与 Notes 同步 → 调整滑杆 → 撤销 → 保存重开，另一问题与 Scratchpad 不受影响），使用设备管理与受限模式界面；满载下输入与停止仍及时。可信核心四个状态机做到 A2，作为 krepi 0.6 的门的输入（只作输入，不作判据）。
- **首个里程碑**：四份 A2 规格（Z07）：焦点与输入路由（含全局键）；surface 与缓冲生命周期与视图树；可信标示区与受信界面的状态；剪贴板中介。规格以 0.4 冻结的设备语义为准，排在设备管理与受限模式界面之前。
- **内容**（53 个代码或部分）：
  - S：S04（A2）、S05（A2）、S07（产品屏格式与局部更新）、S08（产品屏）、S09（满载尾延迟）、S10（产品屏方向与背光策略）、S12（受限模式策略）、S13（受限模式进出、A2）、S15（随受限模式、A2）、S17（满载）
  - K：K02（产品键盘）、K04（A2）、K05（产品键盘的停止键、A2（并入 K04））、K08（产品键盘）、K09（接口（随 Notes 与语言范围））
  - W：W05（文档级撤销）、W11（跨进程图层）、W12（跨进程区域）、W16（受限模式）、W17（设备数值）
  - G：G06（Notes 图片）
  - C：C02（Notes 文字区）、C04
  - Y：Y11
  - N：N02（持久（文档服务））、N07（导航）、N08、N09（耐久与断电）、N10、N11、N12、N13（默认隔离与显式导入）、N14、N15、N18
  - U：U01（文档中的计算区域）
  - H：H03（安装的应用）、H05（受信部分的状态）、H06（电量与受限）、H07（电源与存储）、H08（背光、休眠与持久化）、H09、H10（全部、受信部分的状态）、H11（休眠、恢复与低电保存）、H12（原生应用与库）、H13（文件与持久化）、H14（powerbox 与授权）
  - I：I08（产品屏与背光）
  - Z：Z06（A2 登记）、Z07（四个状态机的 A2 规格）、Z14（设备侧）、Z15、Z18（子集）
- **前提**：`v0.4.0` 已打；锚 R3（krepi 0.6 实例化：存储栈、电源与生命周期设备、安全生命周期、满载交互）；kyto 的电源选型与 `krepi/0.1/F01/T05` 的 ADR；产品屏与产品键盘的样件（锚 HW）；krepi 给出的策略摘要短码（受限模式标示所附，krepi 0.6「安全生命周期」）；若显示服务器在 krepi 0.6 的门的满载交互一项之前要两个执行上下文，krepi 0.2「线程化运行时、熵与挂钟」（OD-K04 已由 [ADR-0034](../docs/decisions/0034-krepi-process-posix-linux-baseline.md) 决策 13 定为 OK-1，建在 newlib 上；B30）。
- **状态**：未实例化。
- **检查点与规模**：设 `v0.5.0-dev.1`（流程 1 子集与 CAP-18、CAP-19 的界面），供 krepi 0.6 的门第 4 项锁定（负责人 2026-11-17 定；设检查点不预先授权标签，标签届时逐个授权）；约 26 个任务、PR 上限约 67，略超每版指引，实例化时按 B02 把队尾内容移到下一版。

退出门：

1. **用户能力**：流程 1 子集的 kosmo 场景；设备管理与受限模式界面；满载下的输入与停止。
2. **组件证据**：焦点与输入路由、surface 与缓冲生命周期与视图树、可信标示、剪贴板中介四个状态机为 A2（重放 0.1 起积累的冻结向量），其余为 A1；满载下的旧结果拒绝与取消时延。
3. **跨项目收据**：四个状态机的 A2 收据与 CAP-18、CAP-19、CAP-23 的 kosmo 部分作为 krepi 0.6 的门的输入（A2 收据与 CAP-23 的 kosmo 部分只作输入；CAP-18、CAP-19 的界面随 `v0.5.0-dev.1` 由门第 4 项锁定）；受限模式进出时剪贴板、通知与截屏的处理按对 krepi 的需求 v1 核对（B58）；krepi 的流程 1 子集收据在检查点记录中引用。
4. **覆盖型义务**：受限模式下每个命令的禁用呈现与被拒原因；系统对话框不能被应用定制的负例；IF-17 的标示与核对。

范围说明：

- **A2 的时点**（A6 子项 (ii) 的 (a)）：A2 规格晚于 krepi 0.6 的门时登记发现交负责人，由负责人到时决定处置。与 krepi 0.6 配对的本版实例化时，本版多于约 30 个任务的，项目会话复核本版的活动位数是否够用，以及是否把可信核心的 A2 规格的任务排进前 N 个；结论由负责人定（A11；[ADR-0079](../docs/decisions/0079-koine-plan-page-columns.md) 决策 15）。
- **受限模式**（CAP-19）：限制由 krepi 在每个服务入口执行，隐藏菜单项不算限制；屏幕保留区由可信核心以预渲染位图绘制，附 krepi 给出的策略摘要短码（A6 子项 (iii) 的 (a)），是 CAP-19 可核对性的依据；进入与退出时都清空系统剪贴板，受限期间抑制应用通知，截屏须策略允许并在图中带标记（B58，作为 krepi 0.6「安全生命周期」中受限模式规格的输入）；受限模式不是锁屏，先不设锁屏与账户（B57）。
- **设置、通知与系统对话框**（B56）：输入类设置（重复、长按、键位表、层状态）的权威在 kosmo 显示服务器；背光的机制与自动休眠的执行在 krepi 电源服务（“电源服务”只表示归 krepi，见决策 18），亮度的策略在 kosmo（S10，PR #263 第 2 条），熄屏的策略也在 kosmo（B56）；持久化走 krepi 文件服务的系统配置区；通知队列与系统对话框由外壳提供；powerbox 用 krepi 已有的 capability 转授。设置、设备管理、文件浏览等是 kosmo 仓库中用公开框架写的第一方应用（B48）。
- **一页多应用**（B45、B46）：每个区域是提供方应用自己的 surface，由桌面环境平铺，附呈现快照与激活，区域协议与传输方式无关；文档与页面的外壳由桌面环境的文档模式承担。跨进程区域与跨进程图层在本版；若 krepi 一侧确认流程 1 子集只用 Notes 一个应用，跨进程区域可以留到结构化数学版。
- **文档与联动**（B61–B63）：文档级撤销是整份文档一条线性历史，撤销命令送焦点区域，撤销历史不随文档持久；计算器区域的条目是快照，Notes 数学框、图形与表格按依赖重算；被拒或成环的定义作为源内容保存并带诊断，反应式定义独占名字；纯计算由文档服务按依赖图调度，与视口有关的派生数据由应用在收到过期标记后提交。Scratchpad 的历史在本版随文档服务持久（N02）；临时上下文的生命周期到显式清除或重启为止，是否跨重启另定（B47）。
- **滑杆**（B65）：作为文档控件（C04）在本版，赶上 krepi 0.6 的流程 1 子集，不留在小组件；不请 krepi 把滑杆移出子集。
- **随首个调用者补建的基础控件**（C01，UD-118）：复选框（C04 用）、键位提示条（K08 用）在本版建，不另计代码与部分（随 0.3 的实例化批准，OD-U137）。
- **化学框**（B66）：输入按 TI 式自动格式，保存为 mhchem 的 `\ce` 子集；只排版，不承诺配平或化学求解。
- **产品屏与产品键盘**（横握）随本版：krepi 的产品屏与产品键盘驱动默认在 krepi 0.6，是浮动内容：krepi 0.2 实例化时样件已在实验台上的在 0.2，此后到位的随到位时 krepi 在做的那一版纳入（`koine@036c1059:plans/krepi-target-v0.6.md:30`；ADR-0052 决策 8）；驱动提前时 kosmo 的产品部分仍按代码目录在本版，要提前到 0.4 的由 0.4 实例化的计划变更纳入（UD-42）。

### 编程与证明版（暂记 0.6，与 krepi 0.8 配对）

- **主题**：编程与证明：代码编辑、Python 运行、交互终端、证明目标与诊断，即整机流程 4 的 kosmo 部分；SDK 第一层冻结并首次发布到 crates.io。与结构化数学版的次序按前提到达（B05）。
- **首个里程碑**：代码编辑器内核、词法高亮与诊断显示、终端仿真内核（C07–C09），供编程应用、交互终端与证明区域使用。
- **内容**（24 个代码或部分）：
  - S：S07（翻盖产品屏的格式与局部更新）、S08（翻盖产品屏）、S10（翻盖产品屏方向与背光策略、翻盖合盖与开盖）
  - K：K02（翻盖产品键盘）、K05（翻盖产品键盘的停止键）、K08（翻盖产品键盘）
  - C：C07、C08、C09、C12、C13（工作进程的内联图像）
  - U：U08、U11、U12、U13（完整编程应用）、U14
  - H：H06（网络状态，条件内容）、H08（网络：入网与开关，条件内容）
  - J：J01（SDK 门面（第一层）与首次发布）、J02（第一层冻结）、J04
  - I：I08（翻盖产品屏与背光）、I09（ABI/SDK v1 时复核）
  - Z：Z21（完整）
- **前提**：上一版已打标签；锚 R4（krepi 0.8 实例化：PTY 与 termios 服务与 shell 是 krepi 0.8「终端、shell 与本机工具链」在 0.7 的先行部分，完整 CPython 生态、Lean 与形式化工作台、平台 ABI/SDK v1 稳定契约在 0.8；CPython 与 Lean 在 0.8 只有原生路径部分，包安装、二进制扩展与官方 Lean 工具链在 0.9）；krino 立项（证明区域）；Python 引擎与 Lean 版本的 ADR；首次发布到 crates.io 的负责人授权（A9）；kyto 翻盖的产品屏与产品键盘的样件（只是翻盖部分的前提，锚 HW；翻盖的显示参数记录与键位表 v1 在 kyto 0.3）；翻盖部分随本版还是移到 0.8，按范围说明“翻盖的设备配置”一条（翻盖整机在 kyto 0.4，进入 krepi 验收的阶段由 krepi 定）；入网与开关的界面（H06 的网络状态、H08 的入网与开关）是条件内容，随 krepi 的无线进入验收的版本：无线进入 krepi 0.8 或更早一版的验收时随本版，进入 krepi 0.9 时移到 0.8；网络配置与状态的接口归 krepi 的网络管理组件（ADR-0052 决策 45 第 5 点；负责人 2026-11-17 定）。
- **状态**：未实例化。
- **检查点与规模**：设一个可供 krepi 0.8 锁定的早期检查点：第一层（平台后端接口与应用模型 v1）冻结之后，以一项用户能力结束，切分随本版实例化（负责人 2026-11-17 定；设检查点不预先授权标签），另有版本标签（供 krepi 0.8 的门第 3 项锁定）；约 14 个任务、PR 上限约 37，低于每版指引的下沿，因为 krepi 0.8 的前提单一，可以接受；翻盖的部分（S07、S08、S10、K02、K05、K08、I08）与入网界面的部分（H06、H08）不在这一估计之内，实例化时按 TS-03 重估。

退出门：

1. **用户能力**：代码编辑、Python 运行、交互终端、证明目标与诊断（整机流程 4 的 kosmo 部分）。
2. **组件证据**：终端解析器与网格的模糊测试；SDK 第一层的 API 差异检查；SDK 门面改为有契约清单的稳定第一层，组件、布局与主题的 API 标为不稳定，到 1.0 为止（B11）。
3. **跨项目收据**：平台接口与应用模型 v1 与 krepi 的 ABI/SDK v1 同步冻结；krepi 的流程 4 收据在检查点记录中引用；首次发布经负责人授权。
4. **覆盖型义务**：每个对外 API 列入稳定清单或标为不稳定。

范围说明：

- **编程应用**（B49、B52）：编程应用留在 kosmo，Python 引擎在 Python 组件；R04 例 3 的完整版落在整机流程 4。文档内的工作进程不开窗口，只经文档区域与受限画布（C13 的内联图像部分）；作为应用运行的程序按应用的权限开窗口。终端视图使用 krepi 的 PTY 与 shell（C09、U12）。
- **证明区域**（U08、C12）以 krino 立项为前提；诊断列表与证明目标视图是框架的内容控件，krino 的界面建在框架上。
- **SDK**（B11、B43、B44，A9）：第一层（平台后端接口与应用模型）与 krepi 0.8 的 ABI/SDK v1 同步冻结为 v1；组件、布局与主题的 API 到 1.0 才承诺稳定。对第三方到 1.0 只给 Rust API，其他语言经协议层的 C ABI 客户端库及其上的绑定接入（J04），控件级的 IPC 界面协议只用于小组件脚本与受限画布。krepi 交付 sysroot、平台 SDK、设备侧安装与联合验收；kosmo 交付框架 SDK 与显示协议的客户端库及一致性测试。首次发布随本版，以后每个版本门之后的发布不是任务、每次由负责人授权；结构化数学版先到而 kamp 要取用框架时，首次发布提前到那一版的门，或 kamp 按 submodule 过渡。依赖倒置的复核（I09，B25）也在本版：是否改为 krepi 发布中立的协议 crate，同 krepi 0.8 实例化时的同一项复核同期（`koine@036c1059:plans/krepi-target-v0.8.md:92`）。
- **翻盖的设备配置**（[ADR-0041](../docs/decisions/0041-kyto-long-term-plan.md) 决策 36、39）：S07、S08、S10、K02、K05、K08、I08 的翻盖部分与 S10 的翻盖合盖与开盖部分是条件内容，随 krepi 一侧翻盖整机的验收：翻盖整机进入 krepi 0.8 或更早一版的验收时随本版；进入 krepi 0.9 的验收时移到 0.8，由本版实例化的计划变更（或更早改动这些代码的计划变更）在同一提交改写代码目录、拆分的代码与两版内容；krepi 0.9 实例化时翻盖仍未接入的，这些翻盖部分的去向由 kosmo 0.8 实例化的计划变更写明（读法见 ADR-0052 决策 25 的翻盖一段）。合盖与开盖的内容见 [与 krepi、kalyx 的接口](#与-krepikalyx-的接口) 的合盖一行，H11 不另加部分；设备上的证据随 krepi「翻盖整机的接入与验收」。

### 结构化数学版（暂记 0.7，与 kalyx 0.7 配对）

- **主题**：结构化数学与视图族：结构化输入输出、单位与显示设置、图形视图（与 kamp）、几何视图（与 kyklo），表格与金融在归属定后。与编程与证明版的次序按前提到达（B05）。
- **首个里程碑**：视图数据契约（IF-25）的主机切片与坐标平面（C06），排在本版队首、分界 ADR 合入之后（B67，设计定，随 ADR-0033 审阅）。
- **内容**（24 个代码或部分）：
  - S：S06（跨进程嵌入，条件是一页多应用的组合方式改为单进程宿主或宿主嵌套视口）
  - C：C05、C06
  - E：E10、E11、E12（0.7）、E14（注册表目录）、E16（0.7 一节）
  - Y：Y06（与 P1 的分界）、Y08（O8）、Y10、Y12（LaTeX、两种 MathML 与多种表示一起复制）
  - N：N05、N13（库引用）、N16
  - U：U01（单位与设置）、U02、U03、U04、U05、U06、U07、U09、U10
- **前提**：上一版已打标签；锚 K7；kamp、kyklo 的分界 ADR（在 kalyx 0.7 实例化之前，kosmo 是分界的一方）；kamp 立项（2026-12-23 已满足，[ADR-0116](../docs/decisions/0116-kamp-project.md)）；数据组件与金融的归属（B69）。kyklo 立项（只挡几何视图，不挡这一版，负责人 2026-12-24 定，OD-U158；2026-12-25 已满足，[ADR-0126](../docs/decisions/0126-kyklo-project.md)，几何视图不因此移后，见范围说明“kyklo 没有立项时”一条）；几何区域的数据草案（`kyklo/0.1/C00/T02` D5）到实例化时还没有交的，几何视图在不在这一版由 kosmo 与负责人定，见 [kyklo 0.1 阶段计划](kyklo-0.1.md)。
- **状态**：未实例化。
- **检查点与规模**：只设版本标签；约 18 个任务、PR 上限约 46（含 0.3 移来的 E10，1 个任务、2 个 PR）。

退出门：

1. **用户能力**：矩阵与向量输入、结构化输入输出、单位与显示设置；坐标平面，以及图形视图与几何视图的 kosmo 一侧，用 kosmo 仓库中的替身图层走通用户场景，不等 kamp、kyklo 先交图（负责人 2026-12-24 定，OD-U158；见范围说明“替身图层”一条）；表格与金融在归属定后。
2. **组件证据**：P1、P2 往返的差分测试；视口版本与旧采样丢弃的有界穷举。
3. **跨项目收据**：IF-03 的 0.7 一节经会签；kamp、kyklo 的分界 ADR 已合入。
4. **覆盖型义务**：每份视图数据契约（IF-25）有版本与负例。

范围说明：

- **以 kalyx 0.7 为前提的部分**：结构化输入（E11，kalyx 0.7 的 P2）与矩阵的转换（E10）；以 kalyx 0.7 的 P1 为来源的格式化（Y06）与 O8 设置（Y08，O8 起角度、进制、精确或近似与复数域模式作为语义设置计入设置版本，B34）；单位与量值的显示（Y10）；内容型 MathML 导出（Y12）；函数目录改与注册表目录对照（E14，B31）；随 kalyx 的升级（E12）补上大运算符、上下限与重音的排版，以及求导、积分与求和的二维模板，排版规则加进 Y03 的引擎（积分与求和的写法 kalyx 0.5 起才有，由本版的升级一并承接；依据见 0.3 的范围说明）。
- **由 0.3 移来、不等 kalyx 0.7 的部分**（依据见 0.3 的范围说明）：矩阵与向量的编辑模型与排版语料（E10）；LaTeX、表现型 MathML 与多种表示一起复制（Y12）。计算器里给第二个操作数的输入栏也在本版做（E11；函数目录（E14）中要第二个操作数的操作用它）。
- **坐标平面与图形视图的分界**（B68，kosmo 在分界 ADR 中的立场）：框架提供坐标平面（轴、刻度、网格、平移缩放、视口版本），kosmo 持有视口与坐标轴等装饰；kamp 渲染图层，提供绘图模式、曲线命中测试与绘图 worker；kyklo 按同一原则；追踪、拖动与图例的归属留给分界 ADR。
- **替身图层**（用替身走通就算完成，照 OD-U158；接口、个数与怎样引用为设计定）：替身图层是 kosmo 仓库中自带的示例图层，经 kamp、kyklo 以后用的同一组接口提交内容，不另写只给替身用的接口；函数图与几何各至少一个，走哪些场景在实例化时写定。它们就是 [分配规则](kosmo.md#分配规则) 第 4 条要的用户可见调用者。过门时，kamp、kyklo 已经有画出图的标签或收据的，在过门的记录里引用；还没有的，写“等待”。两种情形都不挡门。
- **kyklo 没有立项时**（移后照 OD-U158；移哪几样由规则推出）：kyklo 已于 2026-12-25 立项（[ADR-0126](../docs/decisions/0126-kyklo-project.md)），所以这一条现在用不上，几何视图不因此移后；规则留着备查。实例化时 kyklo 还没有立项的，下面四样移到后面的版本：U07、U06 中 kyklo 的一份、IF-25 的几何一份、几何的替身图层。移到哪一版，由实例化的计划变更定，连同用到它们的 Z19（0.8，整机流程 2）一起看。坐标平面（C06，含几何视图要用的等比例视口）、图形视图（U02–U05）与其余内容照开。这时退出门第 1 项不含几何视图，第 4 项不含 IF-25 的几何一份，第 3 项照旧。分界 ADR、锚 K7 与表格、金融的归属（B69）三样前提不变；分界 ADR 中 kyklo 的一份在它立项之前由负责人代看（ADR-0116 决策 14），立项以后没有签的由它的项目会话签（ADR-0126 决策 13）。
- **R04 例 2**（负责人 2026-11-08 已定的输入，B67）：绘图平移与缩放、不跨渐近线连线移出 R04；产品级的最早时点在锁定 kalyx 0.7 之后，完整验收在 krepi 1.0「1.0 联合验收与整机流程」（ADR-0052 决策 46），与 krepi 1.0 对齐；不请 kalyx 把可靠采样前移。
- **数据应用与金融**（B69，OD-U07）：U09、U10 写成“归属待定”，在 kalyx 0.6 实例化或 0.8 实例化之前定；届时若归 kosmo，金融并入数据应用或计算器，统计图由数据应用用坐标平面画，函数与拟合曲线由 kamp 画。
- **kamp、kyklo、krino 取用框架**（A9，U06）：三仓在各自仓库建在 kosmo 框架上，经 crates.io 取用；三仓之一在首次发布之前立项时，按 submodule 锁定 kosmo 的标签提交过渡。
- **跨进程嵌入插槽**（S06）只在一页多应用的组合方式改为单进程宿主或宿主嵌套视口时需要，是条件项，不计入规模。

### 0.8 开放平台与 Linux 兼容（与 krepi 0.9 配对）

- **主题**：开放平台：小组件与实验页、学习活动（本地作答与自检）、电脑端编辑与预览、采集界面、截屏的采集接口与导出、模板工程与开发工具；然后是 Linux 桌面程序的兼容：冻结清单内未修改的 Linux 桌面程序在 kosmo 桌面上运行。兼容服务与工具包原生后端在另立的兼容与移植仓库。
- **首个里程碑**：兼容形态的决定（J07 的决定部分）：同 krepi 0.9 实例化最先问的兼容服务进程形状同一次答，在两边先到的那一次提问时一并问（通常是 krepi 0.9 实例化的计划变更，早于本版实例化），本版首个里程碑照录答复并写成决策记录（负责人 2026-11-17 定，Q3）；受限画布宿主与绘制预算、小组件脚本运行时的适配（C13、U15）；`v0.8.0` 部分之首是 D-Bus 与 portal 范围的决定（J12 的决定部分）。
- **内容**（39 个代码或部分）：
  - S：S01（兼容对照表）、S11、S12（采集接口、CAP-17 导出与 A2）、S13（兼容类型映射）、S14（替 Linux 程序重连）
  - K：K10（兼容路径的指点）
  - G：G06（导出用 PNG）
  - C：C13（小组件）
  - Y：Y12（图像导出）
  - U：U15、U16、U17、U18、U19、U20、U21
  - H：H07（伴侣与采集）、H12（小组件）、H13（导入导出）、H14（第三方框架的文件对话框）、H17
  - J：J03、J05、J06（SDL3 与 winit 的原生后端）、J07（形态的决定、全部）、J08（每个 X11 程序一个 rootless Xwayland（A10 子项 (ii) 已定纳入））、J09、J10、J11、J12（范围的决定、全部）、J13
  - I：I07（Wayland 前端）、I08（显示与输入设备服务其余部分的适配（视需要））
  - Z：Z01（兼容与移植仓库的布局与检查入口）、Z07（截屏授权的 A2）、Z16（联合验收）、Z18（其余）、Z19、Z20
- **前提**：上一版已打标签；锚 R5（krepi 0.9 实例化）；krepi 0.9「Linux 兼容」中兼容所需的内容：AF_UNIX、描述符传递、memfd 与封存（需求 47–50，排在 krepi 0.9 的前部）；Xwayland、D-Bus 守护进程等 Linux 用户态组件由 krepi 打包与审查许可，kosmo 只交兼容服务与 portal（需求 53，已由 ADR-0052 决策 45 第 2 点定下；ADR-0033 决策 23）；krepi 的输入驱动支持 USB 指点设备（A10 子项 (iv)）；小组件脚本语言的选型；CAP-20 产品规格的 ADR（krepi 的会话在承接「本地作答与自检」那一版的队首起草，kosmo、kalyx 会话评审；U19 排在它之后，ADR-0052 决策 45 第 1 点）；电脑端组件立项；兼容与移植仓库的负责人批准（A10 子项 (i)）。
- **状态**：未实例化。
- **检查点与规模**：`v0.8.0-dev.1`：开放平台；`v0.8.0`：Linux 兼容，排在最后，失败时可以降级。约 25 个任务、PR 上限约 67，略超每版指引，实例化时按 B02 把队尾内容移到下一版。

退出门：

1. **用户能力**：小组件与实验页、学习活动、电脑端编辑与预览、采集界面；冻结清单内的 Linux 桌面程序在 kosmo 桌面上运行。
2. **组件证据**：兼容服务为 A1，另加模糊测试；截屏授权为 A2。
3. **跨项目收据**：1.0 联合验收的输入（四条整机流程）登记，供 krepi 1.0；CAP-14–17、CAP-20 本地部分的界面部分登记为 krepi 0.9 的门第 4 项的输入；兼容服务随 `v0.8.0`，供 krepi 0.9 的门第 2 项锁定。
4. **覆盖型义务**：兼容冻结清单（Wayland 子集、X11、D-Bus 与 portal）逐项有测试。

范围说明：

- **兼容的范围**（A10，范围变更）：kosmo 提供独立的 Wayland 兼容服务，每个 Linux 应用或安全上下文一个实例，是 kosmo 原生协议的普通客户端，不进可信核心；X11 经其下的 rootless Xwayland，每个 X11 程序一个（子项 (ii) 的 (a)）；运行未修改的 D-Bus 守护进程，kosmo 实现 Settings、FileChooser、截屏授权等少数 portal（子项 (iii) 的 (b)）；兼容路径支持 USB 指点设备（子项 (iv) 的 (a)，与 B55 互相引用），触摸仍在 1.0 之后。工具包原生后端只写 SDL3 与 winit，Qt 的 QPA 视需求、放在 1.0 之后；Qt、GTK 不再作原生移植目标，其程序经 Linux 兼容以未修改的二进制运行。
- **兼容与移植仓库**（A10 子项 (i) 的 (b)）：首次入库即另立，由本版实例化的 ADR 建立；其中的任务编为 kosmo 当时版本的任务、占 kosmo 的活动位、由任务会话做（设计 Q3 的 (a)；[ADR-0079](../docs/decisions/0079-koine-plan-page-columns.md) 决策 15）。兼容服务经 crates.io 取用 `display/` 的导出 crate 与客户端库，所以首次发布要先于它；SDL3 的视频驱动是 C 代码，放在该仓库、建在 C ABI 客户端库（J04）之上，kosmo 主仓不编译它。Linux 用户态组件（Xwayland、D-Bus 守护进程、fontconfig、软件 GL 等）属 krepi 0.9「Linux 兼容」的固定版本用户态，kosmo 只交兼容服务与 portal（A10 推出的分工，已由 ADR-0052 决策 45 第 2 点定下）。krepi 原生层不提供 epoll，兼容服务若作原生程序就不能直接用 libwayland-server，形态由本版的决策任务定。
- **小组件**（CAP-14）：脚本运行时在 krepi 0.9「采集、外设控制与小组件」；kosmo 交付受限画布宿主与绘制预算、运行时的适配、授权、事件与变量访问、安装登记与保存恢复的界面（C13、U15–U17、H12）；脚本接口为 IF-26；滑杆已在 0.5（C04）。
- **学习活动与电脑端**：本地作答与自检在 kosmo（U19），教师端与课堂在电脑端组件，不归 kosmo；电脑端编辑与预览（U20）以电脑端组件立项为前提；采集与实验数据的界面（U21）归属待定（B69，OD-U07）。
- **Linux 主机上的 Wayland 前端**（I07 的 0.8 部分，B53）：供兼容服务的开发使用，是兼容服务一侧的进程，对 kosmo 服务器是普通客户端，不进可信核心；要系统 C 库的例外或单独的二进制 crate，例外随该任务交负责人。
- **截屏授权**：采集接口、截图与 CAP-17 的导出在本版，截屏授权的状态机做到 A2（Z07 的 0.8 部分）；打印不作为设备 1.0 的交付：设备只导出可打印的格式，打印由电脑端完成（ADR-0052 决策 45 第 3 点；OD-U08 由 ADR-0053 结案）。
- **活动位数**：与 krepi 0.9 配对的本版实例化时，兼容仍是 1.0 必需且本版多于约 30 个任务的，项目会话复核本版的活动位数是否够用，以及是否把兼容的任务排进前 N 个；结论由负责人定（A11；[ADR-0079](../docs/decisions/0079-koine-plan-page-columns.md) 决策 15）。
- **翻盖与网络的设备配置**（[ADR-0041](../docs/decisions/0041-kyto-long-term-plan.md) 决策 39；ADR-0053）：编程与证明版范围说明中“翻盖的设备配置”一条所列的翻盖部分，随翻盖整机进入 krepi 0.9 的验收移到本版；编程与证明版前提所写的入网与开关的界面（H06、H08 的网络部分），随 krepi 的无线进入 krepi 0.9 的验收移到本版；都由当时的计划变更写进本版的内容。krepi 0.9 实例化时翻盖仍未接入或无线仍未进入验收的，这些部分的去向由本版实例化的计划变更写明；规模另计，不在上面的估计之内。

### 1.0 定版

- **主题**：定版：显示协议 v1 冻结与兼容政策、SDK 与框架 API 的稳定承诺、IF-03 约定冻结、外观与无障碍的 1.0 基线、逐步推导的视图、1.0 计算器；等级与覆盖报告。
- **首个里程碑**：1.0 稳定条件与定版政策的决策（J02 的稳定条件的决定部分）。
- **内容**（8 个代码或部分）：
  - S：S01（v1 冻结）
  - W：W06（1.0 外观与无障碍基线）、W08（1.0 基线）
  - E：E16（冻结）
  - Y：Y14
  - U：U01（1.0 计算器）
  - J：J02（稳定条件的决定、组件与主题的稳定承诺）
  - Z：Z06（标签说明的等级）
- **前提**：0.8 与两个浮动版本都已打标签；锚 K1.0（只挡 Y14）；1.0 稳定条件与定版政策的 ADR。
- **状态**：未实例化。
- **检查点与规模**：只设 `v1.0.0`；约 8 个任务、PR 上限约 17，是冻结版本，规模小是正常的。

退出门：

1. **用户能力**：四条整机流程的 kosmo 部分。
2. **组件证据**：显示协议 v1、SDK 与框架 API 冻结；逐组件写等级。
3. **跨项目收据**：krepi 1.0 联合验收的记录在标签说明中引用，不作门（B08）。
4. **覆盖型义务**：代码目录中除 1.0 之后的部分外逐个交付，覆盖报告列出条数。

范围说明：

- **门不以 krepi 1.0 的联合验收为前提**（B08，同 kalyx）：标签说明写明哪些只在主机上验证、设备验收的状态；krepi 一侧的窗口不齐时，联合验收移到 1.x，不推迟 kosmo 定版。
- **无障碍与界面语言**（B59）：1.0 做到大字体、高对比度、可见焦点与无障碍树；朗读与中文输入法不在 1.0。
- **逐步推导的视图**（Y14）以 kalyx `v1.0.0` 的推导数据模型为前提，只挡这一个代码。

### 1.0 之后：按使用加深

不设版本，按实际使用由 ADR 排入：

- S：S13（拖放）
- K：K09（中文输入法引擎）、K10（原生应用的指点与触摸）
- W：W08（设备上的辅助技术与数学内容的无障碍）
- G：G03、G04（双向文字）
- Y：Y12（UnicodeMath）
- J：J06（Qt QPA，视需求）、J08（X11 经 Xwayland 的完整度）

理由：1.0 的原生应用只用按键（B55），指点只在兼容路径（USB 指点设备），触摸在 1.0 之后；朗读与中文输入法不在 1.0（B59）；Qt 的 QPA 视需求（A10）；渲染路径的 kosmo 一侧是客户端 CPU 软件渲染（硬件一侧由 `krepi/0.1/F01/T04` 比较，不取 CPU 软件渲染时按 ADR-0033 决策 12 复核），GPU 路径到 1.0 之后再判断；双向文字现在没有使用者，界面语言含从右到左的文字时由当时的计划变更提前；UnicodeMath 现在没有接收的程序；拖放与 X11 的完整度按使用加深。

## 拆分的代码

99 个代码跨版本交付，各部分的落点如下；“不排”指没有排版本的可选部分（I04 的原始模式）。版本计划指向其中一部分时写部分名；部分在实例化时可以细分，不能合并到别的版本，改落点按 [从全集到版本计划](#从全集到版本计划) 第 5 条办理。0.6 中以“翻盖”起头的部分是条件内容：翻盖整机进入 krepi 0.9 的验收时移到 0.8（见编程与证明版一节的范围说明，ADR-0041 决策 39）；0.6 中以“网络”起头的部分同样是条件内容，随 krepi 的无线进入验收的版本（见编程与证明版一节的前提）；0.5 中写“产品屏”“产品键盘”的部分指横握（锚 HW）。0.1 的部分由 `kosmo/0.1/F00`–`kosmo/0.1/F09` 实例化（见 [0.1 阶段计划](kosmo-0.1.md)）；0.2 的部分由 `kosmo/0.2/F00`–`kosmo/0.2/F08` 实例化（见 [0.2 阶段计划](kosmo-0.2.md)），各代码与部分承接的任务见 [代码与任务的对应](../progress/data/kosmo-0.2/code-tasks.tsv)；0.3 的部分由 `kosmo/0.3/F00`–`kosmo/0.3/F08`、`kosmo/0.3/P00` 实例化（见 [0.3 阶段计划](kosmo-0.3.md)；可选的 I07 不在内），承接的任务见 [0.3 的代码与任务的对应](../progress/data/kosmo-0.3/code-tasks.tsv)。下表的格中不写任务编号。

| 代码 | 名称 | 各部分的落点 |
| --- | --- | --- |
| S01 | 显示协议 v0 与 Wayland 对照表 | 0.1：路线与对象模型的决定、v0 规格、编解码与对照表初版（暂定）；0.4：v0 冻结与 krepi 传输；0.8：兼容对照表；1.0：v1 冻结 |
| S03 | 会话、身份与角色授予 | 0.1：主机上的模拟身份；0.4：krepi 认证端点 |
| S04 | surface 与缓冲生命周期 | 0.1：状态机、主机缓冲与封存；0.4：krepi 共享缓冲、撤权与租约；0.5：A2 |
| S05 | 视图树、栈序与遮挡规则 | 0.1：全部机制；0.5：A2 |
| S06 | 跨进程嵌入插槽 | 0.2：协议预留；0.7：跨进程嵌入，条件是一页多应用的组合方式改为单进程宿主或宿主嵌套视口 |
| S07 | 合成与损伤区域 | 0.1：软件合成与格式转换；0.4：Pi 5 实测；0.5：产品屏格式与局部更新；0.6：翻盖产品屏的格式与局部更新（UD-66：`kyto/0.1/E00/T03` 选定非正方形像素屏时提前于 0.2 复核物理尺寸与按轴补偿） |
| S08 | 帧调度与同步来源 | 0.2：仿真；0.4：开发显示的同步来源；0.5：产品屏；0.6：翻盖产品屏 |
| S09 | 呈现反馈与服务器追踪点 | 0.2：协议与仿真；0.4：QEMU、Pi 5 与 HIL；0.5：满载尾延迟 |
| S10 | 输出管理与面板电源 | 0.2：逻辑输出；0.4：HDMI；0.5：产品屏方向与背光策略；0.6：翻盖产品屏方向与背光策略、翻盖合盖与开盖（合上与打开时的面板电源与熄屏） |
| S12 | 截屏与录屏授权 | 0.2：机制与测试（不开放采集接口）；0.5：受限模式策略；0.8：采集接口、CAP-17 导出与 A2 |
| S13 | 剪贴板与拖放中介 | 0.2：剪贴板中介的机制；0.4：设备上的文字与结构化数学；0.5：受限模式进出、A2；0.8：兼容类型映射；1.0 之后：拖放 |
| S14 | 服务器崩溃、重启与客户端恢复 | 0.2：协议、客户端库与杀进程测试；0.4：接 supervisor；0.8：替 Linux 程序重连 |
| S15 | 可信标示区与可信路径 | 0.2：机制与预渲染位图；0.5：随受限模式、A2 |
| S16 | 外壳特权协议与窗口策略模块 | 0.1：特权扩展 v0（暂定）与窗口策略模块的首个策略；0.2：定稿：显隐、层次、焦点转移与报告（随 H16） |
| S17 | 内存核算、每客户端配额与负载下的公平 | 0.2：有界队列与轮转；0.4：设备上的洪泛负例；0.5：满载 |
| K01 | 输入事件形态与事件记录 | 0.1：事件脚本按 IF-04 的形状、规范化事件记录与主机键鼠归一；0.4：USB HID 与 virtio-input |
| K02 | 键位表、多层键与组合 | 0.1：引擎与主机键位表；0.4：开发键盘；0.5：产品键盘；0.6：翻盖产品键盘 |
| K03 | 按键重复、长按与去抖 | 0.1：全部机制；0.4：设备验证 |
| K04 | 焦点路由与焦点代次（服务器一级） | 0.1：全部机制（A1）；0.4：设备验证；0.5：A2 |
| K05 | 全局键与停止键的路径 | 0.1：短按路径（模拟 supervisor）；0.4：紧急路径的 kosmo 一侧（驱动一段在 krepi）；0.5：产品键盘的停止键、A2（并入 K04）；0.6：翻盖产品键盘的停止键 |
| K06 | 应用内焦点、两级焦点与导航 | 0.1：单区域焦点；0.2：两级焦点 |
| K08 | 逻辑键到命令的绑定 | 0.1：最小键位表；0.2：主机与设备键位表分开；0.5：产品键盘；0.6：翻盖产品键盘 |
| K09 | 文本输入与输入法 | 0.2：协议对象预留；0.5：接口（随 Notes 与语言范围）；1.0 之后：中文输入法引擎 |
| K10 | 指点与触摸 | 0.2：对象预留；0.8：兼容路径的指点；1.0 之后：原生应用的指点与触摸 |
| W03 | 布局 | 0.1：行、列、滚动与基线；0.2：网格与字号档 |
| W04 | 命令与动作 | 0.1：最小命令表；0.2：菜单与命令面板的数据模型 |
| W05 | 撤销集成 | 0.2：控件本地撤销；0.5：文档级撤销 |
| W06 | 主题、样式与外观基线 | 0.1：最小设计记号；0.2：高对比度与字号档；1.0：1.0 外观与无障碍基线 |
| W07 | 动画、帧时钟与时间注入 | 0.1：时间注入与单线程事件循环的时钟；0.2：统一帧时钟与动画调度（输入是服务器的帧事件，B51） |
| W08 | 无障碍树与测试查询 | 0.1：无障碍树与测试查询；1.0：1.0 基线；1.0 之后：设备上的辅助技术与数学内容的无障碍 |
| W09 | 本地化与界面语言 | 0.1：字体覆盖检查；0.2：界面文字外置、区域数据编入与数学记号不本地化的机制；0.4：界面语言（B59：首个设备版本之前另定） |
| W10 | 剪贴板与拖放（应用一侧） | 0.2：应用内与接剪贴板中介；0.4：设备上 |
| W11 | 多 surface、覆盖层与区域宿主 API | 0.2：多 surface 与覆盖层；0.4：同进程区域宿主；0.5：跨进程图层 |
| W12 | 区域协议 | 0.4：同进程文档区域；0.5：跨进程区域 |
| W13 | 应用模型与生命周期 | 0.1：单线程事件循环与主机应用骨架；0.4：krepi 登记、生命周期与重建 |
| W14 | 作业客户端与版本化结果 | 0.1：作业层的规则、主机作业层与协议桩；0.4：换 krepi Job 协议 |
| W16 | 策略状态查询 | 0.4：默认放行的检查点；0.5：受限模式 |
| W17 | GUI 缓存记账与低内存丢弃 | 0.3：主机计量；0.4：接内存压力信号；0.5：设备数值 |
| G01 | 显示列表、更新区域与渲染管线 | 0.1：显示列表、更新区域与保留式缓存；0.2：客户端的帧调度 |
| G04 | 文字整形、断行与双向文字 | 0.1：文字栈的选型、界面文字的最小切片；0.3：字体回退；1.0 之后：双向文字 |
| G05 | 字体、字形缓存与字体资产 | 0.1：两款固定字体的选型、两款固定字体；0.3：数学字体的选型、数学字体与字形缓存计量 |
| G06 | 图像解码、编码与位图资源 | 0.5：Notes 图片；0.8：导出用 PNG |
| C01 | 基础控件集 | 0.1：标签、列表与滚动；0.2：其余基础控件（没有调用者的不在 0.2 建，随首个调用者：开关与单选组随 0.4 的 H08，复选框随 0.5 的 C04，键位提示条随 0.5 的 K08，分隔视图随 W12，列表的虚拟化与多选随 H13，切换按钮没有查到调用者，不排版本；UD-118，随 0.3 的实例化批准，OD-U137） |
| C02 | 文字框与多行文字区 | 0.2：单行文字框；0.5：Notes 文字区 |
| C13 | 受限画布宿主与绘制预算 | 0.6：工作进程的内联图像；0.8：小组件 |
| E02 | 光标与选区（一行与二维） | 0.1：一行；0.3：二维 |
| E12 | kalyx 升级与文法扩展的跟随 | 0.3：kalyx 0.2、kalyx 0.3；0.7：0.7 |
| E14 | 函数目录与参数帮助 | 0.3：静态表；0.7：注册表目录 |
| E15 | 编辑器内的撤销与重做 | 0.2：一行编辑的撤销与重做；0.3：二维编辑的撤销与重做 |
| E16 | IF-03 约定的 kosmo 侧（输入与显示） | 0.1：0.1 一节；0.3：0.2 一节、0.3 一节；0.7：0.7 一节；1.0：冻结 |
| E17 | 公式编辑控件的对外接口 | 0.1：一维（错误位置仅在结果视图以文字显示）；0.3：二维（含编辑控件上的错误标记与金样，UD-101） |
| Y01 | 结果显示模型与版本标注 | 0.1：kalyx 0.1 的行种类；0.3：P0 的行种类 |
| Y02 | 呈现树 | 0.1：节点种类、原点标记与版面查询接口的规则；0.3：实现 |
| Y06 | 数的格式化与记数法 | 0.3：精确有理数；0.7：与 P1 的分界 |
| Y08 | 显示设置与设置版本 | 0.3：O8 之前的模型；0.7：O8 |
| Y09 | 超大结果的截断、省略与按需展开 | 0.1：文本截断；0.3：结构化省略与展开 |
| Y12 | 复制与导出 | 0.3：线性文本的复制；0.7：LaTeX、两种 MathML 与多种表示一起复制；0.8：图像导出；1.0 之后：UnicodeMath |
| Y13 | 排版控件与结果视图的对外接口 | 0.1：最小结果视图；0.3：完整 |
| N01 | Scratchpad 历史与子表达式复用 | 0.1：显示文本读回的复用；0.3：复制 P3 类型化值 |
| N02 | 历史的引用、清除、回翻与持久 | 0.3：引用、清除与回翻；0.5：持久（文档服务） |
| N04 | 临时上下文：Scratchpad 的变量与函数 | 0.3：主机桩（O-ENV）；0.4：文档服务中的作用域 |
| N07 | 文档结构与文档模式 | 0.4：最小结构；0.5：导航 |
| N09 | 保存、重开与视图重建 | 0.4：内存后端的保存重开；0.5：耐久与断电 |
| N13 | 问题隔离、显式导入与库引用 | 0.5：默认隔离与显式导入；0.7：库引用 |
| N17 | IF-12 值表示需求（逐版登记） | 0.1：v1；0.2：逐版登记（保存或交换的内容有变时，B28）；0.3：按 P3 的 v2 |
| U01 | 计算器应用 | 0.1：终端中的一行计算器、框架上的一行计算器；0.3：二维输入、结果与历史；0.4：设备上的一行计算器；0.5：文档中的计算区域；0.7：单位与设置；1.0：1.0 计算器 |
| U13 | 编程应用与 R04 例 3 的最小程序区域 | 0.4：最小程序区域；0.6：完整编程应用 |
| H01 | 外壳与第一屏外壳 | 0.1：外壳骨架；0.4：设备第一屏、Scratchpad 的全局快捷键与系统键的动作（快捷键在 `v0.4.0-dev.1` 之前加入；设备登记的系统键现在都只会变成“切换”，在这一版改） |
| H02 | 窗口模型与布局策略 | 0.1：全屏优先、每页一个区域的首个策略；0.2：弹出层与对话框分角色、按键导航、页内分区归文档布局的规则 |
| H03 | 主屏与启动器 | 0.1：应用描述显示字段的需求（对 krepi）；0.4：静态登记；0.5：安装的应用 |
| H04 | 任务切换 | 0.1：模型；0.4：设备 |
| H05 | 全局停止与切换入口的呈现 | 0.1：非受信界面的模型；0.2：受信呈现；0.4：非受信界面与受信呈现的设备切片；0.5：受信部分的状态 |
| H06 | 状态区 | 0.1：视图模型（模拟来源）；0.4：时间与作业；0.5：电量与受限；0.6：网络状态 |
| H07 | 通知 | 0.1：视图模型；0.4：作业完成；0.5：电源与存储；0.8：伴侣与采集 |
| H08 | 设置应用 | 0.4：输入与关于；0.5：背光、休眠与持久化；0.6：网络：入网与开关 |
| H11 | 会话 | 0.4：外壳重启与视图重建；0.5：休眠、恢复与低电保存 |
| H12 | 应用的安装与登记界面 | 0.5：原生应用与库；0.8：小组件 |
| H13 | 文档与文件浏览 | 0.4：文档列表（内存后端）；0.5：文件与持久化；0.8：导入导出 |
| H14 | 系统对话框 | 0.4：关闭与强制关闭；0.5：powerbox 与授权；0.8：第三方框架的文件对话框 |
| H15 | 应用启动与生命周期的呈现 | 0.1：呈现与故障注入；0.4：设备 |
| J02 | 发布与分层稳定承诺 | 0.6：第一层冻结；1.0：稳定条件的决定、组件与主题的稳定承诺 |
| J06 | 工具包原生后端 | 0.8：SDL3 与 winit 的原生后端；1.0 之后：Qt QPA，视需求 |
| J08 | X11 桥 | 0.8：每个 X11 程序一个 rootless Xwayland（A10 子项 (ii) 已定纳入）；1.0 之后：X11 经 Xwayland 的完整度 |
| I04 | 主机终端前端 | 0.1：行模式；不排：原始模式（可选，0.3 不做，未排版本） |
| I07 | Linux 主机上的 DRM 合成器与 Wayland 前端（可选） | 0.3：DRM 会话合成器（可选：负责人要求在 krepi 的产品驱动之前试产品屏时，由计划变更插入锚 HW 之后的任一版）；0.8：Wayland 前端 |
| I08 | krepi 设备后端 | 0.1：端口定义与一致性测试、需求 v1；0.2：按锚 T04 的复核（触发时建行；后续若再触发 ADR-0033 锁定面表 L4、L7 的复核条件一并由本行承接，UD-38）；0.4：krepi 实现的最小帧缓冲子集（kosmo 一侧的一致性），实例化时另做光栅库与文字栈在 krepi 用户态 target 上的一次交叉构建，只作参考（ADR-0045 复核条件第 3 条，UD-51）；0.5：产品屏与背光；0.6：翻盖产品屏与背光；0.8：显示与输入设备服务其余部分的适配（视需要） |
| I09 | 依赖倒置与 krepi 集成入口 | 0.1：对集成入口的需求 v1（含依赖集对齐）；0.4：集成入口；0.6：ABI/SDK v1 时复核 |
| I12 | 参与 krepi/0.1/F01/T04 | 0.1：提案与登记；0.2：锚 T04 之后的复核与需求 v2（触发时建行） |
| Z01 | 仓库布局与依赖方向的机械检查 | 0.1：三个产品工作区、布局与方向规则、纯核心检查；0.8：兼容与移植仓库的布局与检查入口 |
| Z06 | 验证分级 | 0.1：0.1 的等级表；0.5：A2 登记；1.0：标签说明的等级 |
| Z07 | V 主线与可信核心的 A2 规格 | 0.4：照抄与 V00；0.5：四个状态机的 A2 规格；0.8：截屏授权的 A2 |
| Z09 | 模型测试与有界穷举 | 0.1：作业终态与旧结果；0.2：焦点代次的交错 |
| Z11 | 确定性事件脚本与可控后端 | 0.1：全部；0.4：交 krepi 的 HIL 重放 |
| Z13 | IF-20 追踪链与输入到呈现时延 | 0.2：服务器追踪点；0.4：HIL 整段时延 |
| Z14 | 帧时间与确定性工作量计数门 | 0.3：主机侧计数门；0.5：设备侧 |
| Z16 | 给 krepi 的联合验收输入 | 0.1：形式；0.4：登记；0.8：联合验收 |
| Z17 | R04 的 kosmo 验收切片 | 0.1：主机部分；0.4：设备部分 |
| Z18 | 整机流程 1（交互数学文档）的 kosmo 部分 | 0.5：子集；0.8：其余 |
| Z21 | 整机流程 4（编程与证明）的 kosmo 部分 | 0.4：机制版；0.6：完整 |

## 覆盖核对

### 代码清单

清单共 197 个代码。每个代码恰好落在一处：98 个整体落在一个版本（其中 G03 整体在 1.0 之后），99 个拆分，各部分见 [拆分的代码](#拆分的代码)。2026-11-09 以脚本把 [代码目录](#代码目录)、各版本的内容、下表与拆分的代码表逐项互相比对，没有缺漏，也没有重复；2026-12-22 改 0.3 的落点之后重核一次，结果相同。0.1 的落点由 `kosmo/0.1/F00`–`kosmo/0.1/F09` 实例化，0.2 的落点由 `kosmo/0.2/F00`–`kosmo/0.2/F08` 实例化，0.3 的落点由 `kosmo/0.3/F00`–`kosmo/0.3/F08`、`kosmo/0.3/P00` 实例化（可选的 I07 不在内）。

| 版本 | 代码 | 个数 |
| --- | --- | --- |
| 0.1 | S02、K07、W01、W02、G02、E01、E03、E04、E05、E06、E07、E08、I01、I02、I03、I05、I06、Z02、Z03、Z05、Z08、Z10、Z12 | 23 |
| 0.2 | S18、C03、H16 | 3 |
| 0.3 | E09、E13、Y03、Y04、Y05、Y07、N03、Z04 | 8 |
| 0.4 | W15、C10、C11、N06、I10、I11 | 6 |
| 0.5 | C04、Y11、N08、N10、N11、N12、N14、N15、N18、H09、H10、Z15 | 12 |
| 0.6 | C07、C08、C09、C12、U08、U11、U12、U14、J01、J04 | 10 |
| 0.7 | C05、C06、E10、E11、Y10、N05、N16、U02、U03、U04、U05、U06、U07、U09、U10 | 15 |
| 0.8 | S11、U15、U16、U17、U18、U19、U20、U21、H17、J03、J05、J07、J09、J10、J11、J12、J13、Z19、Z20 | 19 |
| 1.0 | Y14 | 1 |
| 1.0 之后 | G03 | 1 |

### 2026-11-08 版的 19 个条目

本文 2026-11-08 版以「条目名」为引用；改写为代码之后，条目名不再使用，各条目的去向如下（“代码”一列的第一个是主要落点）。

| 条目 | 原状态 | 代码 | 去向 |
| --- | --- | --- | --- |
| 「一行输入与公式转换」 | 已实例化：`kosmo/0.1/F01` | E01–E08、E17、U01 | 拆为 CAS 无关的编辑结构与控件（E01–E04、E08、E17）和与 kalyx 的交换（E05–E07）；0.1 重新实例化，二维在 0.3 |
| 「精确结果显示与主机作业层」 | 已实例化：`kosmo/0.1/F02` | Y01、W02、W14、Y09、Y13 | 作业层改读为框架的作业客户端（W14）；0.1，换 krepi 的 Job 协议在 0.4 |
| 「主机 Scratchpad 与 R04 例 1 的主机部分」 | 已实例化：`kosmo/0.1/F03/T00`、`kosmo/0.1/F03/T01` | N01、I02、Z17 | 无头前端改读为框架的无头后端（I02）；0.1，例 1 的设备部分在 0.4 |
| 「公式转换约定与值表示需求」 | 已实例化：`kosmo/0.1/F04` | E16、N17 | IF-03 的 CAS 侧落点已写进 kalyx 目标全集（UD-01 已处置）；IF-12 逐版登记（N17，B28） |
| 「kalyx 升级与文法扩展」 | 部分实例化：`kosmo/0.3/F01`–`kosmo/0.3/F03`、`kosmo/0.3/F07` | E12、I11、E07、Y02 | 0.3（kalyx 0.2、0.3）与结构化数学版（kalyx 0.7）；与 krepi 锁定的 kalyx 对齐在 0.4 |
| 「近似显示与显示设置」 | 部分实例化：`kosmo/0.3/F05`–`kosmo/0.3/F07` | Y06、Y07、Y08 | 按 kalyx 0.3 与 0.7 两个前提拆开：近似显示与 O8 之前的设置模型在 0.3，O8 设置与 P1 的分界在结构化数学版 |
| 「二维公式编辑」 | 部分实例化：`kosmo/0.3/F00`–`kosmo/0.3/F03`、`kosmo/0.3/F06` | E09、E10、E11、E02、E17、Y02、Y03、Y05、G05 | 字体与排版库的前提移到 0.3 队首的数学排版与字体决定；矩阵与向量输入（E10）与结构化输入在结构化数学版 |
| 「Scratchpad 其余部分」 | 部分实例化：`kosmo/0.3/F03`–`kosmo/0.3/F07` | N02–N05、E13、E14、E15、C03、Y08 | 0.2（菜单与命令面板、一行撤销）、0.3（回翻、撤销、模板与目录）；持久在 0.5，计算与绘图的切换在结构化数学版 |
| 「主机交互前端」 | 部分实例化：`kosmo/0.1/F03/T02` | I03、I04、Y04、W01 | “GUI 工具包以 ≤3 个候选的决策任务决定”改为框架路线（W01，A3 取 (a)，自建）；无头后端、主机预览（主机窗口只经嵌套服务器出现）与主机终端前端分为 I02、I03、I04，都在 0.1；终端的行内编辑（原始模式）可选，0.3 不做，未排版本 |
| 「设备平台适配」 | 未实例化 | I08、I09、I10、I05、I01、I11、I12、K01–K03、K08、S04、S07、S08、S10、Z04、Z17 | surface、合成、焦点与键位由 kosmo 的显示服务器承担，krepi 提供显示与输入设备服务、共享缓冲与 IPC；原写的 kosmo 参与 `krepi/0.1/F01/T04` 的比较，按 PR #263 第 4 条改为以 kosmo 的显示栈提案作该任务的比较输入，该任务只比较 krepi 一侧（I12）；原写的“OD-K04 决定之后”按 krepi 的原文只挡 krepi 0.2 的线程化运行时，OD-K04 已由 [ADR-0034](../docs/decisions/0034-krepi-process-posix-linux-baseline.md) 决策 13 定为 OK-1；设备语义在 0.4 |
| 「焦点、命令与应用生命周期」 | 未实例化 | K04、K05、K06、K07、W04、W05、W10、W13、H02、H04、H05、H15、S13 | 拆成服务器一级的焦点代次与停止键路径（K04、K05），框架的命令、撤销、剪贴板与应用模型（W04、W05、W10、W13），外壳的停止与切换界面、窗口策略与生命周期的呈现（H02、H04、H05、H15），剪贴板中介（S13）；机制在 0.1、0.2，设备在 0.4 |
| 「复合文档、联动与 Notes」 | 未实例化 | N06–N16、W11、W12、W15、S06、C04、Y11 | 滑杆从「小组件界面」移入（C04，B65）；主体在 0.5 |
| 「图形视图」 | 未实例化 | C06、U02、U03、U04、U05、U06 | R04 例 2 已移出 R04；结构化数学版 |
| 「代码编辑器与终端视图」 | 未实例化 | C07–C11、U11–U13 | R04 例 3 只验机制，停止控件、有界输出与最小程序区域（C10、C11、U13）在 0.4，不以语言运行时为前提；完整版在编程与证明版，前提含 krepi 0.8 的完整 CPython 生态（原生路径部分，Linux 路径在 0.9） |
| 「表格、几何与证明视图」 | 未实例化 | C05、C12、U07、U08、U09 | 三个视图的前提不同，拆开：证明在编程与证明版（随 krino），几何与表格在结构化数学版；数据应用归属待定（B69） |
| 「小组件界面」 | 未实例化 | C13、U15–U18、H12 | 滑杆移出；0.8 |
| 「设备管理界面」 | 未实例化 | H09、H13、N18、S10、H11 | 0.5，赶上 krepi 0.6 的门；kosmo `docs/scope.md` 补一行（UD-02） |
| 「受限模式界面」 | 未实例化 | H10、S15、W16、S12、S13 | 可信标示属于 GUI 的可信基（S15）；0.5 |
| 「整机流程中的 kosmo 部分」 | 未实例化 | Z18–Z21、C09、J06、J07、H17 | 终端视图使用 krepi 的 PTY 与 shell（C09、U12）；Linux 桌面程序的显示兼容（J07–J13）与工具包后端（J06）在 kosmo，所需的 Linux ABI 机制在 krepi 0.9；第三方与兼容窗口在外壳中的集成（H17）；krepi 0.6 只验流程 1 的子集（Z18 的子集在 0.5） |

19 个条目都有落点。反过来，71 个代码在 19 个条目中没有对应，是新定位带来的范围：显示协议与服务器的大半（S 域），框架核心（W、G 域），桌面环境（H 域），SDK 与兼容（J 域），工程验证（Z 域），以及框架一级的事件、输入法与指点（K07、K09、K10）、基础控件与文字框（C01、C02）、服务器的主机后端与可选的 Linux 主机模式（I06、I07）、工作进程的界面政策（U14），与单位显示、复制导出、推导步骤、金融、学习活动、电脑端编辑和采集等界面（Y10、Y12、Y14、U10、U19–U21）。

### kosmo 范围页的能力行与 CAP-18

按现行 `kosmo@dc0f347f:docs/scope.md:96-146` 的 5 大类共 27 个能力行（含 CAP-18 对应的 `Device management` 行，2026-12-08 [计划变更](../progress/history/kosmo/2026-12-08-f05-t01-plan-change.md)按 ADR-0053 决策 9 重对照更新，结案 UD-58）：

| 大类与能力行 | 代码 | 备注 |
| --- | --- | --- |
| 显示协议与显示服务器：Display protocol | S01、S03、S06、S16 | 含协议 v0（暂定）与外壳特权扩展 |
| 显示协议与显示服务器：Compositing and screen output | S07、S08、S09、S10、S14、S17、I08、I12 | 含软件合成、帧调度、输出管理、恢复、配额与设备后端接口 |
| 显示协议与显示服务器：Trusted screen areas, focus and clipboard | S02、S04、S05、S12、S13、S15、S18、K04、K05 | 含 GUI 威胁模型、视图树、焦点、缓冲生命周期、受信呈现、剪贴板中介与截屏授权 |
| 显示协议与显示服务器：Keyboard and key maps | K01、K02、K03、K08、K09、K10 | 含事件记录、键位表、多层键、长按与重复（设备键盘由 kyto 供给，驱动在 krepi） |
| 框架与 SDK：Framework runtime and application model | W01、W02、W03、W06、W07、W08、W09、W11、W12、W13、W14、W15、W16、W17、I10 | 含运行时、布局、主题、无障碍、本地化、多 surface、作业与文档客户端 |
| 框架与 SDK：Rendering, text and fonts | G01–G06 | 含显示列表、光栅、文字栈、字体与图像编解码 |
| 框架与 SDK：Controls | C01–C04 | 基础控件、文字框、菜单与对话框、滑杆 |
| 框架与 SDK：Math input and formula editing | E01–E17 | 含一行与二维编辑、转换、区间映射、模板与目录 |
| 框架与 SDK：Result display | Y01–Y14、W02 | 含精确与近似显示、呈现树、二维排版、导出与推导步骤 |
| 框架与 SDK：Focus, navigation and commands | K06、K07、K08、W04、W05、W10 | 应用内焦点、命令与动作、撤销、应用侧剪贴板 |
| 框架与 SDK：SDK and client libraries | J01–J05、I05、I09、I11 | 客户端库、SDK 门面、模板与开发工具、C ABI 绑定与依赖倒置 |
| 框架与 SDK：Host preview | I01–I04、I06、I07、Z01–Z17 | 无头后端、主机终端、嵌套服务器、测试脚本、金样与工程验证 |
| 桌面环境与系统界面：Shell | H01–H07、H11、H14、H16、H17 | 外壳、窗口策略、启动器、切换、停止入口、状态区、通知与桌面环境协议 |
| 桌面环境与系统界面：Application lifecycle | W13、H15、H04 | 生命周期呈现与故障注入 |
| 桌面环境与系统界面：Settings and system screens | H08、H12、H13 | 设置、应用登记与文档浏览界面 |
| 桌面环境与系统界面：Device management | H09、H13、N18、S10、H11 | 对应 CAP-18（`kosmo/0.1/F00/T00` 已补入范围页，原 UD-02） |
| 桌面环境与系统界面：Usage restrictions | H10、S15、W16、S12、S13 | 对应 CAP-19 界面与可信标示 |
| 第一方应用：Calculator | U01 | 终端与框架一行计算器及后续二维计算器 |
| 第一方应用：Scratchpad and discovery | N01–N06、E13、E14、E15、C03、Y08 | 历史、复用、显式保存为文档 |
| 第一方应用：Compound documents and split views | N07、N08、N09、W11、W12、S06、H02 | 文档结构、分屏与保存重开 |
| 第一方应用：Linked values | N10–N13、N17、C04、U05、W15 | 共享值、联动、IF-12 值表示与受控重算 |
| 第一方应用：Notes and scientific typesetting | N14、N15、N16、Y11 | Notes、数学框与化学式 |
| 第一方应用：Graph view | C06、U02–U06 | 主体在 kamp，坐标平面在框架 |
| 第一方应用：Table, geometry and proof views | C05、C12、U07、U08、U09、U10 | 表格与金融归属待定（OD-U07），几何在 kyklo，证明在 krino |
| 第一方应用：Programming | C07–C11、U11–U14 | 代码编辑、终端仿真、Python 单元与工作进程策略 |
| 第一方应用：Interactive widgets | C13、U15–U21、H12 | 受限画布小组件、实验页、学习活动、电脑端编辑与采集界面（框架构件称“控件”，B71） |
| Linux 桌面程序显示兼容：Linux desktop programs | J06–J13、S11、K10、H17、I07、Z18–Z21 | Wayland 兼容服务、X11 桥、工具包原生后端（兼容与移植仓库）与整机流程集成 |

全部 5 大类 27 个能力行均有落点，完整覆盖 13 个域 197 个代码。范围页后续若有新增或拆分能力行，由对应计划变更同步更新本表。

### CAP-01–23 的界面部分

“归属待定”指代码已登记，但由哪个组件或仓库承担未定（B73）。

| CAP | 界面部分 | 代码 | 备注 |
| --- | --- | --- | --- |
| CAP-01 科学计算与 CAS | 数学输入与结果展示；角度、进制与显示模式明确 | E01–E17、Y01–Y09、Y13 | 角度等语义设置等 kalyx 0.7 的 O8（Y08） |
| CAP-02 线性代数与复数 | 矩阵编辑器、矩阵的排版 | E10、Y03 | 矩阵的线性写法由 kalyx 决定（B32）；0.3 不含矩阵编辑与矩阵的排版语料，都在结构化数学版 |
| CAP-03 单位与常数 | 带量纲数值的输入与显示 | Y10、E12 | E12 只指单位字面量（结构化数学版） |
| CAP-04 高级图形 | 图形视图的交互与渲染 | C06、U02–U06 | 主体在 kamp；分界随 kamp、kyklo 的分界 ADR |
| CAP-05 动态几何 | 几何视图的宿主与交互 | U07、C06 | 主体在 kyklo；拖动经 kosmo 显示服务器的焦点与输入路由 |
| CAP-06 列表与电子表格 | 表格、单元格编辑与重算的显示 | C05、U09、N10、N11 | 归属待定（数据组件，B69，OD-U07） |
| CAP-07 概率与统计 | 统计与数据视图、统计图 | U09、C06 | 归属待定（同上） |
| CAP-08 金融计算 | 金融应用的交互与显示 | U10 | 归属待定（同上） |
| CAP-09 复合文档与分屏 | 布局、多视图 | N07、N08、N09、W11、W12、S06、H02 | 首版全屏（0.1 的首个窗口策略），分屏多区域在 0.5 |
| CAP-10 动态联动 | 联动的显示、滑杆、撤销命令 | N10–N13、C04、W05、W15 | — |
| CAP-11 Notes 与科学排版 | 编辑与排版 | N14、N15、N16、Y11、C02 | — |
| CAP-12 快速计算与发现 | Scratchpad 与外壳界面 | N01–N06、E13、E14、E15、C03、Y08、U01 | — |
| CAP-13 编程与用户库 | 编辑、执行、交互终端 | C07–C11、U11–U14 | tkinter 一类只有 X11 后端的程序经 J08（X11 桥已定纳入） |
| CAP-14 交互小组件 | 小组件的宿主、授权、安装界面 | C13、U15–U18、H12 | 脚本运行时在 krepi 0.9；受限画布是 kosmo 协议中的对象 |
| CAP-15 实验数据采集 | 实时曲线、数据列、质量标记、回放 | U21、U09 | 归属待定（采集应用） |
| CAP-16 外设控制与实验编程 | 实验页与脚本界面 | U18、U11 | 归属待定（同上） |
| CAP-17 电脑伴侣与交换 | 电脑端编辑与预览、截图、导出 | U20、S12、Y12、H13 | 打印不作为设备 1.0 的交付，由电脑端完成（OD-U08 结案，ADR-0052 决策 45 第 3 点）；归属待定（电脑端组件） |
| CAP-18 设备管理 | 设备管理的界面 | H09、H13、N18、S10、H11 | 在 krepi 0.6 的门验收 |
| CAP-19 受限使用模式 | 可见、可核对的标示与进出界面 | H10、S15、W16、S12、S13 | 限制由 krepi 在服务入口执行；在 krepi 0.6 的门验收 |
| CAP-20 学习活动与问答 | 本地作答与自检的界面 | U19 | 教师端与课堂在电脑端组件，不归 kosmo |
| CAP-21 形式化工作台 | 源码编辑、目标与诊断 | U08、C07、C08、C12 | 主体在 krino |
| CAP-22 开放应用平台 | 桌面应用框架、SDK、GUI 集成、Linux 桌面程序 | W 域、G 域、J01–J13、S01、I09 | 桌面应用框架由 kosmo 的框架与 SDK 满足；Qt、GTK 不再作原生移植目标（A10） |
| CAP-23 多核与并行计算 | 满载时保留 GUI、输入与停止的预算，交互尾延迟 | S17、Z13、Z15、S02 | 在 krepi 0.6 的门验收 |

### 接口的 ui 一侧

接口编号与参与方以 [接口清单](../docs/architecture/interfaces.md) 为准；ui 指 kosmo 的显示服务器、框架与桌面环境，兼容服务属于 ui（B70）。IF-07、IF-16、IF-18 不加 ui，kosmo 一侧的义务只写在本文（B27）。

| 接口 | ui 一侧的内容 | 代码 |
| --- | --- | --- |
| IF-03 公式转换（ui / cas） | 编辑结构到语义表达式、结果视图、光标与未完成输入、精确与近似显示 | E16、E02、E05、E06、E07、E09、E12、E17、Y01、Y02、Y06、Y07 |
| IF-04 输入 | 键位、按下释放与重复、修饰键与组合、取消响应在服务器一侧的解释；事件形态与键位表的归属见 IF-24 | K01、K02、K03、K05、K08、I08 |
| IF-05 显示 | 合成、帧调度、输出管理、像素格式；背光的机制在 krepi、策略在 kosmo | S07、S08、S10、G02、I08、H08、H09 |
| IF-06 存储 | 保存状态、文件浏览，不直接写文档文件 | N18、H13、N09 |
| IF-07 电源（不加 ui） | 关机准备时外壳请各任务提交，低电保存；kyto 翻盖合上与打开时的面板电源与熄屏策略 | H11、S10 |
| IF-11 应用/作业（加 ui） | 作业客户端、应用描述与生命周期、启动器与生命周期的呈现 | W14、W13、H03、H15、I10 |
| IF-12 文档/语义值 | 值表示需求（逐版登记）、文档客户端、共享值、临时上下文 | N17、W15、N10、N04、N09 |
| IF-13 GUI 桥接 | 停用，编号保留不复用；原六项的 ui 一侧由 IF-23 与 IF-11、IF-12、IF-17 承接 | — |
| IF-16 电脑/资源交换（不加 ui） | 电脑端编辑与预览；电脑端组件立项时复核是否加 ui | U20 |
| IF-17 使用策略 | 可信标示、策略状态查询、进出时的剪贴板与截屏处理 | H10、S15、W16、S13、S12 |
| IF-18 启动与恢复（不加 ui） | 显示服务器的 epoch、死亡与重启、客户端重连；显示服务器成为受 supervisor 管理的服务时复核是否加 ui | S14 |
| IF-19 设备与共享缓冲 | 缓冲四态与封存、设备服务分配的扫描缓冲、配额 | S04、I08、S17 |
| IF-20 性能证据（加 ui） | 服务器与框架的追踪点、呈现反馈、帧时间、负载下的取消 | Z13、S09、K01、Z14、Z15 |
| IF-21 用户态标准库/工具链 | kosmo 作为 Rust `std` 程序在 krepi 上构建、std 放行表、确定性 | Z04、Z05、Z12、I09 |
| IF-22 完整兼容与桌面环境 | PTY 上的终端、Linux 桌面程序的显示兼容、工具包后端 | C09、U12、J06–J13、H17 |
| IF-23 显示协议（ui / 各应用 / system，由 ui 规定） | 会话与身份、角色与配额、surface 与缓冲、视图与嵌入插槽、输入事件与焦点代次、剪贴板与拖放、受限绘制目标、输出与呈现反馈、截屏授权、可信标示区、重连与 epoch、版本协商与错误；外壳扩展；与 Wayland 的对照表 | S01、S03–S06、S09、S12–S16、K01、K04、H16 |
| IF-24 显示与输入设备服务（system / ui，由 system 规定） | kosmo 一侧的消费方假设与设备端口：输出枚举、扫描缓冲、原子提交与更新区域、完成与同步事件、面板电源、热插拔与 epoch；规范化输入事件、设备描述、LED 与保留停止键的配置 | I08、K01、K03、K05、S04、S08、S10 |
| IF-25 视图数据契约（cas / ui / 绘图 / 几何 / 证明；证明一份由 krino 规定、kosmo 会签，v0 在 krino 0.1、v1 在 krino 0.4，krino 1.0 冻结（[ADR-0087](../docs/decisions/0087-krino-project.md) 决策 27）；几何一份由 kyklo 规定、kosmo 会签（ADR-0126 决策 12，正式的分界 ADR 还没有合入）；绘图一份的规定者由 kalyx 0.7 实例化之前的分界 ADR 定，kosmo 的立场是由数据的提供方规定） | 绘图数据、几何区域、证明目标与诊断的形态与版本 | U02、U06、U07、U08、C12 |
| IF-26 小组件脚本接口（system / ui / 小组件，规定者未定） | 受限画布命令、授权的变量读取、事件投递、绘制预算 | C13、U15–U18 |

### 未覆盖与归属待定

kosmo 一侧没有落点或落点不全的部分：

1. **打印**（CAP-17 的“截图、打印或报告导出”）没有代码：打印不作为设备 1.0 的交付，设备只导出可打印的格式（导出有 Y12、截图有 S12），打印由电脑端完成（ADR-0052 决策 45 第 3 点、决策 46 的 CAP-17 一行；OD-U08 由 ADR-0053 结案）。
2. **采集应用与外设控制的界面**（CAP-15、CAP-16）：U21、U18 已登记，承担的组件未定。
3. **数据组件与金融**（CAP-06–08）：U09、U10 已登记，归属在 kalyx 0.6 实例化或 0.8 实例化之前定（B69，OD-U07）。
4. **中文输入法引擎与读屏**：K09、W08 只到接口，引擎与语音合成不在任何计划中，列在 [1.0 之后](#10-之后按使用加深)；读屏所需的音频硬件是 kyto 目标全集的 C09 的声音部分，只登记在 kyto 目标全集的 [1.0 之后](kyto-target-scope.md#10-之后登记)，不在 kyto 的任何版本（[ADR-0041](../docs/decisions/0041-kyto-long-term-plan.md) 决策 11）。
5. **数学内容的无障碍**（公式朗读与导航）：没有研究，W08 的 1.0 之后部分承接。

## 与 krepi、kalyx 的接口

kosmo 与 krepi、kalyx 等项目之间的交付、请求与登记。“登记”一列由 kosmo 的任务写入固定提交（`kosmo@<40 位 SHA>:<路径>`）与条数，kamp、krino 补登的行由它们自己的任务写、写它们仓库的固定提交与条数；需求文档在 kosmo 中只写技术内容，版本与代码的对照只记在本表。

| 需要方 | 内容 | kosmo 落点 | 登记 |
| --- | --- | --- | --- |
| krepi 0.2「文档服务与应用平台」（原「文档与 GUI 桥接」） | IF-12：kosmo 的值表示需求。逐版登记（B28）：每个改变保存或交换内容的 kosmo 版本更新需求文档并在本行之下追加登记行；krepi 0.2 实例化之前自由更新，之后按接口变更流程并经 krepi 确认；kosmo 登记框架与 kosmo 仓库内应用的需求，数据应用在立项时补登；kamp 的补登推后到 `kamp/0.1/C01/T00` D3（[kamp 0.1 阶段计划](kamp-0.1.md)，[ADR-0116](../docs/decisions/0116-kamp-project.md)），krino 的推后到 `krino/0.1/H02/T00` D1（[krino 0.1 阶段计划](krino-0.1.md) 阶段门第 5 项），kyklo 的推后到 `kyklo/0.1/C00/T02` D2（[kyklo 0.1 阶段计划](kyklo-0.1.md)，[ADR-0126](../docs/decisions/0126-kyklo-project.md)），都在 krepi 0.2 实例化之前以固定提交登记在本行之下，并告知 kosmo 的项目会话 | N17：v1 在 `kosmo/0.1/F04/T01`；0.2 起逐版；v2 按 kalyx 0.3 的 P3 在 0.3 | v1：`kosmo@0596d5e7698b199d1791e82ab5c1fdcc0e027f6d:docs/requirements/typed-values.md`，9 条；[“以后”各行](#if-12-值表示需求-v1-的以后各行) |
| 同上（kamp 的补登） | IF-12：图形存进文档的需求：图形区域的内容、对共享值的引用、可重建的视图状态、结果是否还有效、语义编辑与分组、呈现快照、不认识的内容、一列数据作来源、kamp 不存的东西。krepi 0.2 实例化之前自由更新，之后按接口变更流程并经 krepi 确认 | 无；`kamp/0.1/C01/T00` D3 | `kamp@c5f06252a4d7d15c7660464a8d45c6faff41ca0e:docs/requirements/saved-graphs.md`，9 条 |
| 同上（kyklo 的补登） | IF-12：几何值与构造记录的登记：每一类值是不是共享值、谁的编码、多大、没有时怎样。测量值、坐标与参数是数，用 kalyx 现有的编码；几何对象的编码归 kalyx，哪几种有编码由它定，有了编码还要 krepi 的文档服务收下才能作共享值，两步都还没有定；构造记录归 kyklo，由文档保存，不是共享值；只发布精确值（kyklo 的提议，还没有定）；采集来的列由采集一方发布，编码归谁没有定。请 krepi 收下前面说的数、给出单个值的大小上限，并原样存取构造记录，都还没有答应（点、线、圆要到 kalyx 有了编码再收，只是希望）。krepi 0.2 实例化之前自由更新，之后按接口变更流程并经 krepi 确认 | 无；`kyklo/0.1/C00/T02` D2 | `kyklo@99222ef9dfcba0a2267bc6f0f322e4870aa5999c:docs/requirements/shared-values.md`，18 条 |
| krepi 0.2 前复核的 ADR；krepi 0.2「设备权限、输入与显示」 | IF-23 显示协议（ui / 各应用 / system，由 ui 规定）：v0（暂定）以固定提交登记，写明对象与消息的条数（含外壳特权扩展）与复核条件；v0 在 0.4 的 `v0.4.0-dev.1` 冻结，v1 在 1.0 冻结 | S01：`kosmo/0.1/F04/T03` D1 | v0（暂定）：`kosmo@dc0f347fd0343aec3add705134f3be7b240e2fb6:docs/features/display/proto.md`（架构章 `docs/architecture.md` Protocol v0 节，源码 `display/proto/src/`）；核心 6 对象 23 消息（13 请求 + 10 事件/回复）+ 外壳特权扩展（B26）2 对象 11 消息（6 请求 + 5 保留事件）= 共 8 对象 34 消息（另预留 5 核心槽 `7..=11`、15 线错误码、18 一致性需求、Wayland 表 8 行 1 对 1 校验）；复核条件见 [ADR-0051 复核条件](../docs/decisions/0051-kosmo-display-stack.md#复核条件)（18 条；托管 CI `check` `48041594932` 与 `CodeQL` `48041594130` 通过；文档漂移已登 UD-115 归 `kosmo/0.1/F05/T00`）。0.2 再登记 v0（暂定）：`kosmo@4902094cf7e0673df38898dc8e7a3dee6f49d468:docs/features/display/proto.md`（附 `docs/architecture.md` Protocol v0 节、`display/proto/src/`、`display/proto-conformance/src/`）；共 19 对象（11 活跃核心 50 消息〔含 L8-02 `ReadSnapshot` 交付事件 `SnapshotData`、L8-05 创建调用 `RequestFeedback`〕+ 2 外壳扩展 20 消息 + 5 预留 `7..=11` 28 骨架消息 + `17 Capture` 0 消息，含 4 项 v2 扩展形式，合计 34 v1 基线 + 68 v2/预留形态）；与 ADR-0090 D3 L8-01–L8-17 逐项核对不一致为 0；15 线错误码不变、`MAX_FRAME=512` / `MAX_FRAME_V2=8_192 B`、30 项一致性需求、19 行 Wayland 表 1 对 1 校验；复核条件见 [ADR-0051](../docs/decisions/0051-kosmo-display-stack.md#复核条件) 与 [ADR-0090](../docs/decisions/0090-kosmo-display-framework-02-supplement.md)（`kosmo#87`/`#91`，托管 CI `check` `49723979645` 与 `CodeQL` `49723978680` 通过）。0.2 收尾再登记 v0（暂定，保守同步 `kosmo/0.2/F08/T00` D5）：`kosmo@611f5992b2e9629f9796ec74b738554cb7dddada:docs/features/display/proto.md`（附 `docs/architecture.md` Protocol v0 节、`display/proto/src/`、`display/proto-conformance/src/`）；二进制线格式（19 对象、15 线错误码、`MAX_FRAME=512`/`MAX_FRAME_V2=8_192 B`、19 行 Wayland 表）相对 `4902094c` 0 改动；同步 4 类后续细化：`display/proto/src/session.rs` 增 10 行、`Session.Reply.detail` 增 `AddLogicalOutput` `Ok` 返 `assigned_output_id` 及错误码 `detail=13/14`、外壳扩展 9 事件由 must-deliver 改为有界 64 项队列（`MAX_RESERVED_SHELL_EVENTS=64`，`docs/architecture.md` L8 同步修正）、一致性需求由 30 项扩至 36 项；`UD-125` 第 3 项（5 处 `MAX_FRAME`）及 L8 must-deliver 语义矛盾已在 `kosmo@611f5992` 修齐，第 1–2 项（需求 56、59：帧上限按会话版本，普通与外壳会话的 `R` 都是 `B_max + 2`）已在 `kosmo@af96e3ed` 改齐（`kosmo#116`，`kosmo/0.3/F00/T00`），先于 `krepi 0.2` 实例化（`kosmo#115`，托管 CI `check` `51102504480` 与 `CodeQL` `51102504433` 通过〔PR `51098497943`/`51098481978`〕） |
| 同上 | IF-24 显示与输入设备服务（system / ui，由 system 规定）的 kosmo 一侧消费方假设与设备端口 trait，不占 IF-24 的版本：kosmo 的显示服务器是输入设备服务唯一的持有者，也是显示设备服务的持有者；krepi 0.6 的门之前另加 krepi 的最小恢复客户端作为第二持有者；krepi 0.2 先实现最小帧缓冲子集（单平面、固定模式、更新区域列表、完成通知、单一持有者）（casxi-build#263 第 2 条） | I08：`kosmo/0.1/F04/T03` D2；0.4 对照冻结的子集 | 消费方假设与设备端口 v0（不占 IF-24 版本；IF-24 的规格与版本由 krepi 定）：`kosmo@dc0f347fd0343aec3add705134f3be7b240e2fb6:docs/architecture.md`（Device ports 节）与 `kosmo@dc0f347fd0343aec3add705134f3be7b240e2fb6:display/server/src/ports.rs`（附 `docs/features/display/server.md`、`framework/client/src/transport.rs`）；核心设备端口 10 操作（`DisplayDevice` 6 + `InputDevice` 4）、7 事件（`DisplayEvent` 5 + `InputEvent` 2，共用 `DeviceError` 7 变体）；最小帧缓冲子集剖面 11 项（6 必有 + 5 可缺）；同组 L10 关联端口注记：`ServerHost`（2 核心方法 + 9 访问器）、`StopPort`（2 方法、2 回报）、`SessionTransport`（10 方法）、`ClientTransport`（6 方法、`TransportError` 6 变体含 `InvalidMemory`）（文档漂移已登 UD-115 归 `kosmo/0.1/F05/T00`） |
| krepi 0.2 前复核与实例化 | 对 krepi 的显示与设备需求 v1：设备服务的操作与最小帧缓冲子集；共享缓冲上的撤权与租约；应用描述的显示字段（见应用平台设计的应用模型）；停止键路由与前台会话的登记；内存压力信号；策略摘要短码；受限模式进出时剪贴板、通知与截屏的处理（B58）；显示服务器作为受 supervisor 管理的服务的 epoch 与重连；IF-20 的服务器追踪点；USB 指点设备；兼容所需的 krepi 0.9 内容；依赖集对齐（UD-03）。需求 v2 按 ADR-0051 复核条件第 1 条触发；需求 v2 或逐版更新登记时，krepi 一侧照它的目标全集 [kosmo 需求 v1 的去向](krepi-target-scope.md#kosmo-需求-v1-的去向) 做增量核对，不另写 ADR（ADR-0052 决策 53）。下一次逐版更新在 krepi 0.2 实例化之前登记作业回报的等待形式：回报落在可与显示协议的 IPC 端点、定时器一并等待的就绪源上，平台的等待直接返回（作业一面属 IF-11；负责人 2026-11-17 定；UD-59） | I09、I08、H03、W17、H10：`kosmo/0.1/F04/T04`；v2 在 0.2 的 I12 | v1：`kosmo@59a3d6b2c03de5fa46357434b65b50dd38bd81b9:docs/requirements/display-and-devices.md`，64 条；[对照](#对-krepi-的显示与设备需求-v1-的对照)；逐版更新（UD-59，+1 条 / 第 65 条）：`kosmo@26059b191fdfebcfeb06f09d9d01fe5e7b2cf623:docs/requirements/display-and-devices.md`；第二次逐版更新（UD-125，只改第 56、59 条：帧上限按会话版本；`R` 写明算式，普通与外壳会话都是 `B_max + 2`；仍是 65 条，不升版本号，在 krepi 0.2 实例化之前）：`kosmo@af96e3ed22ffc1bc5f392d8d7fb391b6eefc7c1d:docs/requirements/display-and-devices.md` |
| krepi 0.2 前复核与实例化（IF-20 加 ui） | IF-20 服务器追踪点表：输入路由（`server.input_route`）、合成提交（`server.composite_submit`）、呈现反馈（`server.presentation_feedback`），每点写明所用时钟、关联键（驱动侧标识与 `trace: u64`，ADR-0051 决策 8）及线协议载体，与代码常量 `SERVER_TRACE_POINTS` 由单测 1:1 校验 | Z13：`kosmo/0.2/F04/T00` D3 | `kosmo@213f8f298347ed0940a1feb05e219c424b0f8579:docs/features/display/server.md`（`#server-trace-points` 节），3 点（`server.input_route`、`server.composite_submit`、`server.presentation_feedback`；1:1 校验测试 `display/server/tests/d3_loop_and_handover.rs` `server_trace_points_table_matches_docs_one_to_one`；`kosmo#99` 托管 CI `check` `49913704929` 与 `CodeQL` `49913703337` 通过） |
| krepi 的用户态标准库（IF-21） | IF-21 用户态标准库/工具链的 kosmo 一侧需求：std 接口放行表（B23），列出在设备上运行的 crate 用到的 std 接口 | Z04：`kosmo/0.3/F08/T00` D3 | std 接口放行表：`kosmo@a69ca25414206240be69c12fb34f5db7c90b8740:xtask/std-paths.toml`，26 条（68 个路径与 crate 的对），每条写路径、crate、用途与设备上由哪项能力承接；规则在 `kosmo@a69ca25414206240be69c12fb34f5db7c90b8740:docs/architecture.md`（Standard library on the device 节），由 `cargo xtask check` 的 layout 一步守。线程、文件、进程、环境变量、网络、标准流与时钟在设备代码中一律不许，不进表；表中各条在 `core`、`alloc` 里都有同名的，后续改到那些 crate 时逐条去掉 |
| `krepi/0.1/F01/T03`、`krepi/0.1/F01/T04`、`krepi/0.1/F01/T05` | 显示栈提案：PR #263 四条已定输入之内的 kosmo 立场（协议路线、分界形态、模式的策略与执行、事件形态、键位表、重复、扫描缓冲的分配与持有者、服务器不在时的显示、停止键路径、渲染路径的 kosmo 一侧、端口与依赖方向、设备上的线程，亮度的策略在 kosmo；用户活动信号的路径是未定项，由 krepi 定）。提案供 `krepi/0.1/F01/T04` 冻结开工记录时作比较输入（其 D1），对 `krepi/0.1/F01/T03`、`krepi/0.1/F01/T05` 只作参考。`krepi/0.1/F01/T04` 只比较 krepi 一侧（开发显示路径、显示与输入驱动的形态、渲染路径的硬件一侧与连接方式），开工记录冻结时提案已合入的，以其结论为比较输入；显示协议、显示服务器与合成、窗口与外壳、GUI 框架归 kosmo，不在该任务比较。它的 ADR 合入，或负责人按它登记的发现复核分界时，kosmo 复核显示栈设计中暂定的部分 | I12：[显示栈提案](../docs/proposals/kosmo-display-stack.md)（P0 之前合入），`kosmo/0.1/F04/T02` 核对与登记；复核按交付计划 [分配规则](kosmo.md#分配规则) 第 11 条 | 提案的合并提交由 `kosmo/0.1/F04/T02` 写入历史记录 |
| krepi 0.2「R04 交互闭环」 | kosmo 可锁定的固定提交，跑 R04 例 1 与例 3 的机制版（例 2 已移出 R04）；R04 锁定的 kalyx 不早于 `v0.3.0` | Z17：主机部分在 0.1，设备部分在 0.4；例 3 机制版的 C10、C11、U13 与 Z21 在 0.4；锁定点是 `v0.4.0-dev.1` | — |
| `krepi/0.1/F06/T00` | 作业的完成与取消竞态：取消先被受理则终于取消并丢弃结果（B38）；告知 krepi 会话，不作 krepi 的判据 | W14：`kosmo/0.1/F00/T01` D2 | — |
| krepi 的联合验收 | 联合验收输入（B29）：事件脚本、期望记录与区域摘要，作为给 krepi 的接口需要，形式同 IF-12 | Z16：形式在 0.1（`kosmo/0.1/F04/T04` D2），登记在 0.4，四条整机流程的输入在 0.8 | 由 0.4 的 Z16 写入 |
| krepi 0.6 的门；krepi 0.6「EL0 可信基可执行规格」 | 可信核心四个状态机的 A2 收据（门第 8 项，只作输入，不作判据，ADR-0052 决策 40）；CAP-18、CAP-19 的 kosmo 部分（B09；随 `v0.5.0-dev.1`，由门第 4 项锁定），CAP-23 的 kosmo 部分（只作输入，不作判据，晚到时登记发现并写进首个发布声明；设计定，随 ADR-0033 审阅；krepi 一侧已由 ADR-0052 写进 krepi 0.6 一页的“前提”（只作输入的一项）与范围说明“门的读法”其四）；GUI 威胁模型与可信基清单，作为是否把 kosmo 的可信核心列为外部对象的输入 | Z07、H09、H10、Z15 在 0.5；S18 在 0.2 | — |
| krepi 0.8「平台 ABI/SDK v1 稳定契约」 | 平台后端接口与应用模型 v1 同步冻结（B11；krepi 0.8 的门第 4 项，锁编程与证明版的早期检查点）；依赖倒置的复核（B25），同 krepi 0.8 实例化时的同一项复核同期；整机流程 4 的设备收据锁编程与证明版的版本标签（krepi 0.8 的门第 3 项，队尾门项：未到时移到 krepi 0.9 的首个检查点，并在 krepi 1.0 的联合验收里重验） | J02、I09：编程与证明版 | — |
| krepi 0.9「Linux 兼容」「桌面联合验收」「采集、外设控制与小组件」「电脑伴侣与交换」「本地作答与自检」；krepi 1.0「1.0 联合验收与整机流程」 | 兼容服务所需的 AF_UNIX、描述符传递、memfd 与封存，Linux 用户态组件由 krepi 打包与审查许可（已定，ADR-0052 决策 45 第 2 点），输入驱动支持 USB 指点设备（随需求 v1 登记）；IF-26 小组件脚本接口（规定者未定）。两道门分写：krepi 0.9 的门第 4 项以 CAP-14–17、CAP-20 本地部分的界面部分为输入（不作判据），第 2 项（Linux 桌面程序一层）锁 kosmo `v0.8.0` 及其检查点记录所列的兼容与移植仓库的固定提交；四条整机流程的联合验收输入在 krepi 1.0 | J07–J13、C13、U15–U18、Z16、Z18–Z20：0.8 | — |
| kalyx | IF-03 公式转换约定（ui / cas）：CAS 侧为 BC-PARSE（0.1）、P0（0.2）、A0 的 `approx`（0.3）、P1 与 P2（0.7），见 [kalyx 目标全集](kalyx-target-scope.md#if-03-公式转换的分界)；编辑结构、光标与未完成输入归 kosmo。kosmo 侧逐节：0.1 一节在 0.1，0.2、0.3 两节在 0.3，0.7 一节在结构化数学版，1.0 冻结；约定附显示需求清单与两项询问（矩阵与向量的线性写法，B32；注册表的只读元数据，B31） | E16：`kosmo/0.1/F04/T00` | — |
| kalyx | 命令入口契约（kalyx 0.1.0）：主机作业层经协议桩调用命令入口，按契约的表 1 与设计 ADR 判定作业终态；协议桩按 IF-02 的字段编写，kosmo 不是 IF-02 的一方，不关闭 IF-02 | W14：`kosmo/0.1/F02/T01` | — |
| kosmo（对 kalyx 的请求）；kalyx 0.7 实例化 | 每个版本标签都发布到 crates.io（B24，kalyx 交付计划已写明，casxi-build PR #270）；kalyx 0.7 实例化之前与 kamp、kyklo 的分界 ADR，kosmo 是分界的一方 | E12、I11：0.3 起；C06、U06：结构化数学版 | — |
| kamp（2026-12-23 立项，[ADR-0116](../docs/decisions/0116-kamp-project.md)）；kyklo（2026-12-25 立项，[ADR-0126](../docs/decisions/0126-kyklo-project.md)）；krino（2026-12-08 立项，[ADR-0087](../docs/decisions/0087-krino-project.md)） | 框架需求、区域协议与 IF-25 视图数据契约（kosmo 的立场：由数据的提供方规定；证明一份已定由 krino 规定、kosmo 会签，ADR-0087 决策 27；几何一份已定由 kyklo 规定、kosmo 会签，ADR-0126 决策 12）；三仓经 crates.io 取用框架（A9），首次发布之前立项的按 submodule 过渡（kamp 自 0.1 起这样锁 kosmo 的标签提交，ADR-0116 决策 10；kyklo 自 0.2 起同样锁标签提交，ADR-0126 决策 20；krino 0.1 不取用框架，首次取用在 krino 0.4，ADR-0087 决策 40） | U06、U07、C06：结构化数学版；U08、C12：编程与证明版；首次发布随 J01、J02 | — |
| kosmo（kyto 翻盖的合盖与开盖事件） | 合上与打开时的面板电源与熄屏策略（亮度与熄屏的策略在 kosmo，B56）；合盖休眠与唤醒由 krepi 的电源服务处理；开盖不经锁屏（受限模式不是锁屏，先不设锁屏与账户，B57）；输入是 kyto 交付的合盖信号定义（kyto 翻盖 0.3）与上板的整机（kyto 翻盖 0.4），合盖即由硬件关背光，事件经 krepi 的电源服务到达（[ADR-0041](../docs/decisions/0041-kyto-long-term-plan.md) 决策 36） | S10 的翻盖合盖与开盖部分（合上与打开时的面板电源与熄屏）；H11 不另加部分，合盖休眠与唤醒中的会话由 0.5 的 H11（休眠、恢复与低电保存）承接。版本随 krepi 一侧合盖事件的落点：翻盖整机进入 krepi 0.8 或更早一版的验收时为编程与证明版，进入 krepi 0.9 时为 0.8（读法见 ADR-0052 决策 25）；这一部分已与翻盖的产品部分同一提交写进代码目录、拆分的代码与编程与证明版的内容，移到 0.8 时由当时的计划变更在同一提交改写（ADR-0041 决策 36、39） | — |

另有给 kyto 选型的评审意见（键盘固件的按键重复关闭、保留停止键的位置、带触摸的候选记下触摸参数，B55），由 `kosmo/0.1/F04/T02` 发出，不作 kyto 的判据。

### 对 krepi 的显示与设备需求 v1 的对照

需求 v1 由 `kosmo/0.1/F04/T04` 登记在上表。下表逐项写需求文档的编号、开工清单 [f04-t04-d1-needs.tsv](../progress/data/kosmo-0.1/f04-t04-d1-needs.tsv) 的 id、所供的 krepi 目标全集条目与 kosmo 最早需要它的版本与代码，各附依据；依据的行号按 casxi-build `08a9aa2`，原文在开工清单。标“推定”的版本由使用场景推出；“krepi 目标全集尚无条目”的项由 krepi 0.2 前复核决定落点，即 ADR-0052 决策 53，处置在本表逐行注明。“所供的 krepi 目标全集条目”一栏是登记时的读数，只在各行末尾加注 ADR-0052 决策 53 的处置（需求 64 一格改写并注明原写法），以后不再改写；krepi 一侧的落点以 krepi 目标全集 [kosmo 需求 v1 的去向](krepi-target-scope.md#kosmo-需求-v1-的去向) 为准。末两行是联合验收输入中写作“以后”的两项，不计入条数。

| 需求 | 清单 | 所供的 krepi 目标全集条目（登记时的读数） | kosmo 最早需要它的版本与代码 |
| --- | --- | --- | --- |
| 1 | N01 | 0.2「设备权限、输入与显示」：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:385`；`casxi-build@08a9aa2c:plans/krepi-target-scope.md:392` | 0.4 的 I08：`koine@036c1059:plans/kosmo-target-scope.md:783` |
| 2 | N02 | 0.2「设备权限、输入与显示」：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:385` | 0.4 的 S10：`koine@036c1059:plans/kosmo-target-scope.md:705`（HVS 在 HDMI 路径上） |
| 3 | N03 | 0.2「设备权限、输入与显示」：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:385` | 0.4 的 I08：`koine@036c1059:plans/kosmo-target-scope.md:783` |
| 4 | N04 | 0.2「设备权限、输入与显示」：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:385`；`casxi-build@08a9aa2c:docs/architecture/interfaces.md:34` | 0.4 的 I08：`koine@036c1059:plans/kosmo-target-scope.md:783` |
| 5 | N05 | 0.2「设备权限、输入与显示」：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:385` | 0.4 的 S08：`koine@036c1059:plans/kosmo-target-scope.md:703`；0.4 的 I08：`koine@036c1059:plans/kosmo-target-scope.md:783` |
| 6 | N06 | 0.2「设备权限、输入与显示」（经 0.2 前复核的输入）：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:392` | 0.4 的 S09：`koine@036c1059:plans/kosmo-target-scope.md:704`；研究 `casxi-build@08a9aa2c:docs/research/kosmo-target/s-display-server.md:760` |
| 7 | N07 | krepi 目标全集尚无条目：IF-24 整体经 `casxi-build@08a9aa2c:plans/krepi-target-scope.md:392` 登记为 0.2 前复核的输入，0.2「设备权限、输入与显示」只写最小帧缓冲子集；背光的机制在 0.3「电源、热与生命周期设备」（`casxi-build@08a9aa2c:plans/krepi-target-scope.md:314`），不含面板电源；处置：有承接，krepi 0.6（ADR-0052 决策 53） | 0.5 的 S10：`koine@036c1059:plans/kosmo-target-scope.md:705`（推定） |
| 8 | N08 | 0.2「设备权限、输入与显示」：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:385`；`casxi-build@08a9aa2c:plans/krepi-target-scope.md:385` | 0.4 的 I08：`koine@036c1059:plans/kosmo-target-scope.md:783` |
| 9 | N09 | 0.2「设备权限、输入与显示」：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:385` | 0.4 的 I08：`koine@036c1059:plans/kosmo-target-scope.md:783`；`casxi-build@08a9aa2c:plans/kosmo-target-scope.md:944` |
| 10 | N10 | krepi 目标全集尚无条目：IF-24 整体经 `casxi-build@08a9aa2c:plans/krepi-target-scope.md:392` 登记为 0.2 前复核的输入，0.2「设备权限、输入与显示」只写最小帧缓冲子集；处置：没有定，krepi 0.2 实例化时问（ADR-0052 决策 53） | 0.4 的 S10：`koine@036c1059:plans/kosmo-target-scope.md:705`（推定）；`koine@036c1059:docs/proposals/kosmo-display-stack.md:60` |
| 11 | N11 | krepi 目标全集尚无条目：IF-24 整体经 `casxi-build@08a9aa2c:plans/krepi-target-scope.md:392` 登记为 0.2 前复核的输入，0.2「设备权限、输入与显示」只写最小帧缓冲子集；处置：没有定，krepi 0.2 实例化时问（ADR-0052 决策 53） | 0.4 的 S10：`koine@036c1059:plans/kosmo-target-scope.md:705`（推定） |
| 12 | N12 | 0.2「设备权限、输入与显示」：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:385`；处置：有承接，记录格式 krepi 0.2，厂商页的键随产品键盘驱动在 krepi 0.6（ADR-0052 决策 53） | 0.5 的 K02：`koine@036c1059:plans/kosmo-target-scope.md:713`（推定） |
| 13 | N13 | 0.2「设备权限、输入与显示」：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:385` | 0.4 的 K01：`koine@036c1059:plans/kosmo-target-scope.md:712` |
| 14 | N14 | 0.2「设备权限、输入与显示」：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:385` | 0.4 的 K01：`koine@036c1059:plans/kosmo-target-scope.md:712` |
| 15 | N15 | 0.2「设备权限、输入与显示」：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:385` | 0.4 的 K01：`koine@036c1059:plans/kosmo-target-scope.md:712` |
| 16 | N16 | 0.2「设备权限、输入与显示」：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:385`；`casxi-build@08a9aa2c:plans/krepi-target-scope.md:385` | 0.4 的 K02：`koine@036c1059:plans/kosmo-target-scope.md:713`；0.4 的 K05：`koine@036c1059:plans/kosmo-target-scope.md:716` |
| 17 | N17 | 0.2「设备权限、输入与显示」：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:385` | 0.4 的 K01：`koine@036c1059:plans/kosmo-target-scope.md:712` |
| 18 | N18 | krepi 目标全集尚无条目：IF-24 整体经 `casxi-build@08a9aa2c:plans/krepi-target-scope.md:392` 登记为 0.2 前复核的输入，0.2「设备权限、输入与显示」只写最小帧缓冲子集；0.2 的条目写 `casxi-build@08a9aa2c:plans/krepi-target-scope.md:290`，没有写热插拔；处置：待 krepi 0.2 实例化核对（ADR-0052 决策 53） | 0.4 的 K01：`koine@036c1059:plans/kosmo-target-scope.md:712`（推定） |
| 19 | N19 | krepi 目标全集尚无条目：IF-24 整体经 `casxi-build@08a9aa2c:plans/krepi-target-scope.md:392` 登记为 0.2 前复核的输入，0.2「设备权限、输入与显示」只写最小帧缓冲子集；处置：有承接，krepi 0.6（ADR-0052 决策 53） | 0.5 的 K02：`koine@036c1059:plans/kosmo-target-scope.md:713`（推定） |
| 20 | N20 | 0.2「内存对象 v2」：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:286`；撤权与租约经 `casxi-build@08a9aa2c:plans/krepi-target-scope.md:392` 登记为 0.2 前复核的输入 | 0.4 的 S04：`koine@036c1059:plans/kosmo-target-scope.md:699` |
| 21 | N21 | krepi 目标全集尚无指定条目：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:392`；可用的机制之一是 0.2「线程、等待、上调与用户拷贝」的 `casxi-build@08a9aa2c:plans/krepi-target-scope.md:285`；处置：有承接，krepi 0.2（ADR-0052 决策 53） | 0.4 的 S04：`koine@036c1059:plans/kosmo-target-scope.md:699` |
| 22 | N22 | 0.2「文档与 GUI 桥接」：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:384` | 0.4 的 H03：`koine@036c1059:plans/kosmo-target-scope.md:767` |
| 23 | N23 | 0.2「文档与 GUI 桥接」：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:384` | 0.4 的 H03：`koine@036c1059:plans/kosmo-target-scope.md:767` |
| 24 | N24 | 0.2「文档与 GUI 桥接」：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:384` | 0.4 的 H03：`koine@036c1059:plans/kosmo-target-scope.md:767` |
| 25 | N25 | 0.2「文档与 GUI 桥接」：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:384` | 0.4 的 H03：`koine@036c1059:plans/kosmo-target-scope.md:767`；0.4 的 H13：`koine@036c1059:plans/kosmo-target-scope.md:775` |
| 26 | N26 | 0.2「文档与 GUI 桥接」：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:384` | 0.4 的 H03：`koine@036c1059:plans/kosmo-target-scope.md:767`；0.4 的 W12：`koine@036c1059:plans/kosmo-target-scope.md:730` |
| 27 | N27 | 0.2「文档与 GUI 桥接」：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:384`；尚无条目写明名称位图与它的预渲染者；处置：没有定，krepi 0.2 实例化时问（ADR-0052 决策 53） | 0.4 的 H05：`koine@036c1059:plans/kosmo-target-scope.md:769` |
| 28 | N28 | 0.2「设备权限、输入与显示」（驱动一段）：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:385` | 0.4 的 K05：`koine@036c1059:plans/kosmo-target-scope.md:716` |
| 29 | N29 | 0.2「设备权限、输入与显示」（经 0.2 前复核的输入）：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:392` | 0.4 的 K05：`koine@036c1059:plans/kosmo-target-scope.md:716` |
| 30 | N30 | 0.2「文档与 GUI 桥接」（经 0.2 前复核的输入）：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:392` | 0.4 的 K05：`koine@036c1059:plans/kosmo-target-scope.md:716`；0.4 的 I09（集成入口） |
| 31 | N31 | 0.2「文档与 GUI 桥接」（经 0.2 前复核的输入）：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:392` | 0.4 的 K05：`koine@036c1059:plans/kosmo-target-scope.md:716` |
| 32 | N32 | 0.2「文档与 GUI 桥接」（经 0.2 前复核的输入）：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:392` | 0.4 的 K05：`koine@036c1059:plans/kosmo-target-scope.md:716` |
| 33 | N33 | 0.2「文档与 GUI 桥接」（经 0.2 前复核的输入）：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:392` | 0.4 的 K05：`koine@036c1059:plans/kosmo-target-scope.md:716`；`koine@036c1059:docs/decisions/0051-kosmo-display-stack.md:799` |
| 34 | N34 | 0.2「文档与 GUI 桥接」（经 0.2 前复核的输入）：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:392` | 0.4 的 K05：`koine@036c1059:plans/kosmo-target-scope.md:716` |
| 35 | N35 | 0.2「文档与 GUI 桥接」（经 0.2 前复核的输入）：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:392` | 0.4 的 W17：`koine@036c1059:plans/kosmo-target-scope.md:734` |
| 36 | N36 | 0.3「安全生命周期」（经 0.2 前复核的输入）：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:388` | 0.5 的 S15、H10 与 W16：`casxi-build@08a9aa2c:plans/kosmo-target-scope.md:529` |
| 37 | N37 | 0.3「安全生命周期」（经 0.2 前复核的输入）：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:388` | 0.5 的 S13：`koine@036c1059:plans/kosmo-target-scope.md:707`；`casxi-build@08a9aa2c:plans/kosmo-target-scope.md:537` |
| 38 | N38 | 0.3「安全生命周期」（经 0.2 前复核的输入）：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:388` | 0.5 的 H10：`koine@036c1059:plans/kosmo-target-scope.md:526`；`casxi-build@08a9aa2c:plans/kosmo-target-scope.md:537` |
| 39 | N39 | 0.3「安全生命周期」（经 0.2 前复核的输入）：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:388` | 0.5 的 S12：`koine@036c1059:plans/kosmo-target-scope.md:706`；`casxi-build@08a9aa2c:plans/kosmo-target-scope.md:537` |
| 40 | N40 | 0.2「文档与 GUI 桥接」：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:291` | 0.4 的 S14：`koine@036c1059:plans/kosmo-target-scope.md:708` |
| 41 | N41 | 0.2「文档与 GUI 桥接」：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:291` | 0.4 的 S14：`koine@036c1059:plans/kosmo-target-scope.md:708` |
| 42 | N42 | 0.3「EL0 可信基可执行规格」：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:388`；处置：有承接，krepi 0.2（授予与重新授权在 0.2「文档服务与应用平台」，0.6「EL0 可信基可执行规格」只留规格；ADR-0052 决策 53） | 0.4 的 S14：`koine@036c1059:plans/kosmo-target-scope.md:708` |
| 43 | N43 | 0.2「文档与 GUI 桥接」：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:291` | 0.4 的 S14：`koine@036c1059:plans/kosmo-target-scope.md:708` |
| 44 | N44 | 0.2「设备权限、输入与显示」：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:290` | 0.4 的 Z13：`koine@036c1059:plans/kosmo-target-scope.md:791` |
| 45 | N45 | 0.2「设备权限、输入与显示」：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:290`；`casxi-build@08a9aa2c:plans/krepi-target-scope.md:290` | 0.4 的 Z13：`koine@036c1059:plans/kosmo-target-scope.md:791` |
| 46 | N46 | 0.4「原生 POSIX/GNU」或 0.5「Linux 兼容」（经 0.2 前复核的输入）：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:389`；处置：有承接，krepi 0.9（落点最迟 krepi 0.9 实例化时定；ADR-0052 决策 53） | 0.8 的 K10：`koine@036c1059:plans/kosmo-target-scope.md:720` |
| 47 | N47 | 0.5「Linux 兼容」（经 0.2 前复核的输入）：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:389` | 0.8 的 J07–J13：`casxi-build@08a9aa2c:plans/kosmo-target-scope.md:628` |
| 48 | N48 | 0.5「Linux 兼容」（经 0.2 前复核的输入）：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:389` | 0.8 的 J07–J13：`casxi-build@08a9aa2c:plans/kosmo-target-scope.md:628` |
| 49 | N49 | 0.5「Linux 兼容」（经 0.2 前复核的输入）：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:389` | 0.8 的 J07–J13：`casxi-build@08a9aa2c:plans/kosmo-target-scope.md:628` |
| 50 | N50 | 0.5「Linux 兼容」（经 0.2 前复核的输入）：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:389` | 0.8 的 J07–J13：`casxi-build@08a9aa2c:plans/kosmo-target-scope.md:628` |
| 51 | N51 | 0.5「Linux 兼容」（经 0.2 前复核的输入）：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:389` | 0.8 的 J07–J13：`casxi-build@08a9aa2c:plans/kosmo-target-scope.md:628` |
| 52 | N52 | 0.5「Linux 兼容」：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:351`；尚无条目写明原生 IPC 与兼容层同在一个进程；处置：有承接，krepi 0.9，进程形状在 krepi 0.9 实例化时最先问（ADR-0052 决策 52、53） | 0.8 的 J07–J13：`casxi-build@08a9aa2c:plans/kosmo-target-scope.md:628` |
| 53 | N53 | 0.5「Linux 兼容」（经 0.2 前复核的输入）：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:389`……`casxi-build@08a9aa2c:plans/krepi-target-scope.md:389`；已定：krepi 打包并审查许可，kosmo 只交兼容服务与 portal，落在 krepi 0.9「Linux 兼容」（ADR-0052 决策 45 第 2 点） | 0.8 的 J08、J12：`casxi-build@08a9aa2c:plans/kosmo-target-scope.md:628` |
| 54 | N54 | krepi 一侧随 0.2「R04 交互闭环」的实例化由负责人定（经 0.2 前复核的输入中“集成入口与依赖方向”一条）：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:393` | 0.4 的 I11：`casxi-build@08a9aa2c:plans/kosmo-target-scope.md:491` |
| 55 | N55 | 0.2「文档与 GUI 桥接」：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:291` | 0.4 的 S03：`koine@036c1059:plans/kosmo-target-scope.md:698` |
| 56 | N56 | krepi 目标全集尚无条目：0.2 只以 `casxi-build@08a9aa2c:plans/krepi-target-scope.md:387`，krepi 上的传输细节没有落点；处置：有承接，krepi 0.2（ADR-0052 决策 53） | 0.4 的 S01：`koine@036c1059:plans/kosmo-target-scope.md:697` |
| 57 | N57 | krepi 目标全集尚无条目：0.2 只以 `casxi-build@08a9aa2c:plans/krepi-target-scope.md:387`，krepi 上的传输细节没有落点；处置：有承接，krepi 0.2（ADR-0052 决策 53） | 0.4 的 S01：`koine@036c1059:plans/kosmo-target-scope.md:697` |
| 58 | N58 | krepi 目标全集尚无条目：0.2 只以 `casxi-build@08a9aa2c:plans/krepi-target-scope.md:387`，krepi 上的传输细节没有落点；处置：有承接，krepi 0.2（ADR-0052 决策 53） | 0.4 的 S01：`koine@036c1059:plans/kosmo-target-scope.md:697` |
| 59 | N59 | krepi 目标全集尚无条目：0.2 只以 `casxi-build@08a9aa2c:plans/krepi-target-scope.md:387`，krepi 上的传输细节没有落点；处置：有承接，krepi 0.2（ADR-0052 决策 53） | 0.4 的 S01：`koine@036c1059:plans/kosmo-target-scope.md:697` |
| 60 | N60 | 0.2「内存对象 v2」：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:286` | 0.4 的 S01：`koine@036c1059:plans/kosmo-target-scope.md:697`；0.4 的 S04：`koine@036c1059:plans/kosmo-target-scope.md:699` |
| 61 | N61 | krepi 目标全集尚无条目：0.2 只以 `casxi-build@08a9aa2c:plans/krepi-target-scope.md:387`，krepi 上的传输细节没有落点；处置：没有定，krepi 0.2 实例化时问（ADR-0052 决策 53） | 0.4 的 S01：`koine@036c1059:plans/kosmo-target-scope.md:697` |
| 62 | N62 | 经 0.2 前复核的输入登记（`casxi-build@08a9aa2c:plans/krepi-target-scope.md:392`），尚无指定条目；已定：协议 krepi 0.4、文件服务一侧 0.5、持久化与授权 0.6（ADR-0052 决策 53 第 5 段；负责人答 N62） | 0.5 的 H08：`casxi-build@08a9aa2c:plans/kosmo-target-scope.md:772` |
| 63 | N63 | 0.2「文档与 GUI 桥接」：`casxi-build@08a9aa2c:plans/krepi-target-scope.md:384` | 0.4 的 S03：`koine@036c1059:plans/kosmo-target-scope.md:698` |
| 64 | N64 | krepi 0.9 的门第 4 项（登记时写作现行 0.5 的阶段门）：kosmo 的界面部分只作输入，不作判据（ADR-0052 决策 53） | 0.8：`casxi-build@08a9aa2c:plans/kosmo-target-scope.md:952` |
| 期望记录（联合验收输入，以后） | — | — | Z16：0.4 登记，0.8 联合验收（`koine@036c1059:plans/kosmo-target-scope.md:793`） |
| 区域摘要（联合验收输入，以后） | — | — | Z16：0.4 登记，0.8 联合验收（`koine@036c1059:plans/kosmo-target-scope.md:793`） |

### IF-12 值表示需求 v1 的“以后”各行

需求 v1 由 `kosmo/0.1/F04/T01` 登记在上表；逐版登记的规则见上表 IF-12 一行。以后各版的登记行写版次、固定提交（`kosmo@<40 位 SHA>:<路径>`）、条数与相对上一版的增删改。下表是需求文档 “Later content” 一节的各行，不编号、不计入条数，由开工清单 [f04-t01-d2-later.tsv](../progress/data/kosmo-0.1/f04-t01-d2-later.tsv) 生成；依据的行号按 koine `38147935`，原文在清单；L03、L06 两行的版本与代码随 0.3 的实例化改过，L07 一行的定义者随 ADR-0126 改过，以本表为准。

| 需求文档中的一行 | 目标全集的版本与代码 | 定义者 | 依据 |
| --- | --- | --- | --- |
| Approximate values（L01） | 0.3 的 Y07（近似显示）；编码随 0.3 的 N17（IF-12 v2，按 kalyx 0.3 的 P3） | kalyx | `koine@036c1059:plans/kosmo-target-scope.md:213`；`koine@036c1059:plans/kosmo-target-scope.md:474` |
| Quantities with units（L02） | 结构化数学版的 Y10（单位与量值的显示）与 U01（单位与设置） | kalyx（L 域） | `koine@036c1059:plans/kosmo-target-scope.md:216`；`koine@036c1059:plans/kosmo-target-scope.md:592`；`koine@036c1059:plans/kalyx-target-scope.md:311`；`koine@38147935:plans/krepi-target-scope.md:42` |
| Vectors and matrices（L03） | 结构化数学版的 E10（矩阵与向量输入） | kalyx（G0a 在 kalyx 0.4） | `koine@036c1059:plans/kosmo-target-scope.md:743`；`koine@38147935:docs/research/kosmo-target/e-math-editing.md:1078`；`kosmo@3b77fc2:docs/architecture.md:156` |
| Table columns（L04） | 结构化数学版的 U09（数据表视图与数据应用）与 C05（表格网格） | 数据组件：表格组件 kanabo 或 kosmo 的数据应用，归属待定（OD-U07） | `koine@036c1059:plans/kosmo-target-scope.md:261`；`koine@036c1059:plans/kosmo-target-scope.md:881`；`koine@38147935:plans/krepi-target-scope.md:45` |
| Sample sequences（L05） | 结构化数学版的 U02（绘图数据的接收）与 C06（坐标平面与版本化视口）；视图数据契约 IF-25 | 绘图数据的提供方（IF-25 绘图一份的规定者由分界 ADR 定）；krepi 一侧随 krepi 0.9 的 IF-15 规格 | `koine@036c1059:plans/kosmo-target-scope.md:254`；`koine@036c1059:plans/kosmo-target-scope.md:923`；`koine@38147935:plans/krepi-target-scope.md:606`；`kosmo@3b77fc2:docs/scope.md:121` |
| Complex numbers（L06） | 0.3 的 E12（随 kalyx 0.2 的升级）、N17（IF-12 v2，按 P3 的编码）与 Y07、Y08（极坐标只给近似的模与辐角，弧度）；结构化数学版的 Y06（与 P1 的分界）与 Y08（O8：复数域模式与精确的极坐标写法；复数的显示形式是纯呈现选项） | kalyx | `koine@38147935:docs/architecture/application-platform.md:107`；`koine@036c1059:plans/kalyx-target-scope.md:87`；`koine@036c1059:plans/kosmo-target-scope.md:449`；`koine@036c1059:plans/kosmo-target-scope.md:590`；`koine@38147935:docs/research/kosmo-target/y-math-typesetting.md:777` |
| Geometric objects（L07） | 结构化数学版的 U07（几何视图的宿主与交互分工）与 C06；视图数据契约 IF-25 | 几何对象的值由 kalyx 定义，构造记录由 kyklo 定义（ADR-0126 决策 11） | `koine@036c1059:plans/kosmo-target-scope.md:259`；`koine@036c1059:plans/kosmo-target-scope.md:880`；`koine@38147935:plans/krepi-target-scope.md:44`；`koine@38147935:docs/research/kosmo-target/n-documents-linked-values.md:1438` |
| Proof objects（L08） | 编程与证明版的 U08（证明区域与检查记录）与 C12（诊断列表与证明目标视图）；视图数据契约 IF-25 | krino | `koine@036c1059:plans/kosmo-target-scope.md:260`；`koine@036c1059:plans/kosmo-target-scope.md:896`；`koine@38147935:docs/research/kosmo-target/u-views-first-party-apps.md:796` |
| Document structure（L09） | 0.4 的 N07（最小结构）；0.5 的 N07（导航） | krepi 的文档服务 | `koine@036c1059:plans/kosmo-target-scope.md:759`；`koine@38147935:docs/research/kosmo-target/n-documents-linked-values.md:1421` |
| Commit history（L10） | 0.5 的 N12（文档级撤销与重做） | krepi 的文档服务 | `koine@036c1059:plans/kosmo-target-scope.md:239`；`koine@38147935:docs/research/kosmo-target/n-documents-linked-values.md:1422` |
| Copying from the Scratchpad（L11） | 0.4 的 N06（显式保存为文档与变量冲突） | kosmo（复制计划）；krepi 的文档服务（提交） | `koine@036c1059:plans/kosmo-target-scope.md:233`；`koine@38147935:docs/research/kosmo-target/n-documents-linked-values.md:1421` |
| Settings hierarchy（L12） | 0.3 的 Y08（O8 之前的单区域模型）；0.5 的逐版登记（设置的作用域层次，含 N15 的每框设置；没有专属代码）；结构化数学版的 Y08（O8） | kosmo（层次与持有者）；kalyx（O8 的语义设置） | `koine@036c1059:plans/kosmo-target-scope.md:752`；`koine@38147935:docs/research/kosmo-target/y-math-typesetting.md:783`；`koine@38147935:docs/research/kosmo-target/n-documents-linked-values.md:1277` |

## 决定与边界

决定的理由见 ADR-0033；下面只写各项对范围的约束。

### 显示栈：协议、分界与停止键

- **已定输入（A4 (c)、A5 (a)、A8 (c)，PR #263 第 1–3 条）。** 显示协议由 kosmo 规定，基于 krepi 的 capability 与 IPC，附与 Wayland 的对照表；Linux 桌面程序经 kosmo 的兼容服务接入，Linux ABI 的机制仍在 krepi。krepi 的显示驱动以显示设备服务、输入驱动以输入设备服务提供；kosmo 的显示服务器是输入设备服务唯一的持有者，也是显示设备服务的持有者；模式的策略在 kosmo、执行在驱动；键位表、多层键、长按（保留停止键的长按除外）与按键重复在 kosmo 服务器，服务器同时下发物理码与键义；扫描缓冲由显示设备服务分配。停止键短按经 kosmo 服务器，保留停止键的长按由 krepi 输入驱动识别、直通 root supervisor。
- **最小恢复客户端**是 krepi 的明示例外（PR #263 第 2 条）：krepi 0.6 的门之前另加，作为显示设备服务的第二持有者，只显示预渲染位图与状态码，不接输入、不做排版，范围只到该条所列；它不是 kosmo 的代码，落点在 krepi 0.2「设备权限、输入与显示」与 0.6「安全生命周期」（ADR-0052 写进条目，见 krepi 目标全集的 [复核输入的去向](krepi-target-scope.md#复核输入的去向)）。
- **`krepi/0.1/F01/T04`**（PR #263 第 4 条）只比较 krepi 一侧的部分；显示协议、显示服务器与合成、窗口与外壳、GUI 框架归 kosmo。ADR-0030 决策 10 与复核条件第 1 条由 ADR-0033 写明已被这一条取代。I12 的“参与”指以显示栈提案作该任务的比较输入，并在它的 ADR 合入时复核。
- **接口编号（B26、B27）。** IF-13 停用，编号保留不复用，由 IF-23 显示协议、IF-24 显示与输入设备服务、IF-26 小组件脚本接口与 IF-11、IF-12、IF-17 承接；桌面环境协议是 IF-23 的外壳扩展，不另设编号；另设 IF-25 视图数据契约与 IF-26 小组件脚本接口；GUI 框架 API 不设编号，第一个外部消费者立项时再议。IF-03 的参与方是 ui / cas，IF-11 与 IF-20 加 ui。

### 可信核心与验证等级（A6）

- **结构**：可信基只含 `display/` 中的可信核心（纯核心与服务器中可信核心的外层）；窗口与布局策略模块与服务器同进程、按可拆分写，不进可信基；可信标示区、全局停止与切换入口的受信呈现由服务器自绘，非受信界面在外壳（H05 分为受信呈现与非受信界面两部分）。可信核心从第一行起按“纯核心加外壳”写，`display/` 的纯核心与导出 crate 零外部依赖，服务器中纯核心之外的部分与主机后端按 crate 放行（A7 的子项）。
- **等级与时点**：kosmo 自建 Lean 工程，在固定的 krepi 提交上照抄形式化工具、只做到 A2（同 kalyx 的先例）；可信核心 0.1–0.4 为 A1，照抄与 V00 在 0.4，四个状态机的 A2 规格在 0.5，截屏授权的 A2 在 0.8。可信核心与驱动交接处的胶水在 krepi 的集成入口，等级由 krepi 按组件的角色定。
- **受限模式的标示通道**：屏幕保留区由可信核心以预渲染位图绘制，附 krepi 给出的策略摘要短码；不加硬件指示灯，不要求独立的硬件平面。

### 框架、应用与仓库

- **框架路线（A3 (a)）**：在基础构件 crate 上自建，复核条件见 [0.1](#01-主机上的框架地基与一行计算器显示协议-v0-与桌面环境策略核心) 的范围说明。数学组件中 CAS 无关的编辑结构、控件与排版进框架、对第三方开放，与 kalyx 的转换放在唯一依赖 kalyx 的适配 crate（B42）。
- **仓库（A7、A9）**：kosmo 单仓、内部可拆，三个产品工作区 `display/`、`framework/`、`desktop/`（规则见 [kosmo 交付计划](kosmo.md)）；框架、桌面环境与核心第一方应用（计算器含 Scratchpad、Notes 与文档、编程与终端视图、系统应用）在 kosmo；kamp、kyklo、krino 在各自仓库建在框架上，经 crates.io 取用；兼容服务与工具包原生后端在另立的兼容与移植仓库（A10 子项 (i)）。
- **线数（A11）**：见 kosmo 交付计划的 [任务行与执行](kosmo.md#任务行与执行)。

### Linux 兼容的范围（A10）

- **决定**：1.0 含 Linux 桌面程序的显示兼容（Wayland 兼容服务，X11 经 rootless Xwayland，少数 portal，兼容路径的 USB 指点设备）；Qt、GTK 不再作原生移植目标，工具包原生后端只写 SDL3 与 winit，Qt 的 QPA 视需求、在 1.0 之后。CAP-22 的“桌面应用框架”由 kosmo 的框架与 SDK 满足，成熟框架的程序经 Linux 兼容以未修改的二进制运行。
- **范围变更**：这是范围变更，ADR-0033 修订 ADR-0007 决策 5 的读法；kosmo 与系统映像不链接 Qt、GTK，以后若预装依赖 Qt、GTK 的 Linux 程序，许可审查仍要做。

### 视图族、文档与第一方应用

- **R04 的三个例子**（负责人 2026-11-08 已定的输入）：例 1 在 0.1（主机）与 0.4（设备）；例 3 在 R04 只验机制（0.4），完整版随整机流程 4；例 2 移出 R04，落在结构化数学版。
- **滑杆**（B65）是文档控件，在 0.5；**小组件**只留受限画布宿主、运行时的适配、授权与安装界面，在 0.8。
- **数据应用与金融**（B69）归属待定（OD-U07）；**采集界面**与**电脑端编辑**以各自组件的立项为前提。
- **视图数据契约的主机切片**排在结构化数学版的队首（B67，设计定，随 ADR-0033 审阅）：当时 kamp、kyklo 都没有 Project，切片没有调用者；kamp 已于 2026-12-23 立项（[ADR-0116](../docs/decisions/0116-kamp-project.md)），并请 kosmo 把切片放进插入的主机版本、由它 0.2 的主机绘图台作首个调用者（[kamp 目标全集](kamp-target-scope.md) 的 kosmo-2 之一，还没有定）；kyklo 也已于 2026-12-25 立项（[ADR-0126](../docs/decisions/0126-kyklo-project.md)）。切片在结构化数学版的排位不变；主机期有余量时，按交付计划分配规则第 8 条插入的主机版本可以把它列为内容之一。

### 设计定的事项（随 ADR-0033 审阅）

- 0.2 不以锚 T04 为实例化前提，0.2、0.3 的互换规则取消（见 [分配规则](#分配规则)）。
- 框架交互扩展（W03–W06、W09、W10、C01–C03、K08、E15 的一行或机制部分）在 0.2。
- 交付计划分配规则第 10–12 条（纵切片、复核行、等锚点的队尾任务）。
- 视图数据契约的主机切片在结构化数学版的队首。
- 0.2 承接 0.1 只做了一部分的 W07、G01、H02、S16 的取法（ADR-0033 决策 7）。
