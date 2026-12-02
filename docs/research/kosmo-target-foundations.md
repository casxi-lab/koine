---
kind: research
date: 2026-11-09
baseline: [kosmo@deecfee]
---

# kosmo 目标研究：共用约定与基础

整理日期：2026-11-09（America/Los_Angeles）。本文是 [kosmo 目标全集](../../plans/kosmo-target-scope.md) 的研究总览，与 `docs/research/kosmo-target/` 下的 13 份域文档同属一组：先写研究层的读法（代码与小节的写法、十项写法、版本落点与锚点的读法、出处与核对标注），再写跨域共同的不变式与出处、共同的理论基础、共同先例与许可状态、桌面环境与 GUI 框架怎样分阶段长出来的案例与教训，最后写各研究之间的分歧及其按方向 4 的读法。本文是候选研究，不代表方案已被采纳或任何功能已验收；负责人已定的事项注明出处，写作“负责人已定（题号）”：“方向 n”指负责人 2026-11-08 在对话中给出的五个方向，“A3 的 (a)”“B11”一类题号指负责人 2026-11-09 对研究问题清单 A 组 13 题与 B 组 74 条的回答（B 组整体按推荐默认接受），“设计 Q1”–“设计 Q3”指设计阶段三题的回答，决定与理由记在 [ADR-0033](../decisions/0033-kosmo-long-term-plan.md)；设计阶段自定、随该 ADR 交负责人审阅的事项标“设计定，随 ADR-0033 审阅”；其余写作“研究的推荐”“研究的判断”的只是推荐或判断。本文不含有约束力的规则：代码、名称与版本落点以目标全集为准，用语、仓库内部布局、护栏与验证分级以 [kosmo 交付计划](../../plans/kosmo.md) 为准，0.1 的任务以 [0.1 阶段计划](../../plans/kosmo-0.1.md) 为准。

内部引用写作 `路径:行`「摘录」：casxi-build 的路径相对仓库根，行号按本文所在的提交核对（本段内部引用的写法与读法只管 2026-11-28 之前已有的引文；此后新写的不论引哪个仓库都逐处钉提交，见下文[出处、题号与核对标注](#出处题号与核对标注)），引的是本次计划变更（ADR-0033）改写之前的原文时写作 `casxi-build@960cc1a:路径:行`；实现仓库写作 `kosmo:路径:行`（kosmo main@`deecfee`），kalyx 写作 `kalyx@f9ca441:路径:行`。外部资料按主题分组列在文末参考文献，写作者、题名、年份与 URL；研究时标“已核对”“检索摘要”“部分核对”“未核对”或“未核实”的，本文照录这一标注，不升级成事实。研究原文、它们的编号与节号都在项目组工件目录中，不入库；本文与各域文档引用研究的结论时只写结论与“研究的推荐”一类的限定。

## 研究层的读法

### 域与代码

- **代码是键。** 子功能用代码标识：域字母加两位序号（如 S01、K10），13 个域共 197 个代码，名称与落点在目标全集的 [代码目录](../../plans/kosmo-target-scope.md#代码目录) 定义：`casxi-build@51cefbdc:plans/kosmo-target-scope.md:10`「代码不复用，含义不改，名称可以润色」。域文档、任务行的“不含”列与覆盖核对都只引代码，不重定义名称；名称照目标全集一字不改。
- **每个代码一节。** 域文档中每个代码一节，标题写作 `### <代码> <名称>`，GitHub 由标题生成锚点（转小写，空格变连字符，去掉多数标点），目标全集的代码目录按这个锚点链接，例如 S01 链到 `s-display-server.md#s01-显示协议-v0-与-wayland-对照表`。改名称时同一提交改目标全集与域文档的标题；标题不含公式，以免锚点改变。
- **域字母。** 字母避开 kosmo 文字中常被引用的其他记号（研究的取舍）：A（验证等级 A0–A4 与 kalyx 的 A 域）、B（kalyx 的 B 域）、D（任务判据 D1–D6）、F、V、P、T（里程碑主线与任务编号）、L、M、O、Q、X（kalyx 常被引用的代码）与 R（R02–R06 阶段）。剩下的字母按记忆取：S 服务器（Server）、K 键（Keys）、W 框架（frameWork）、G 图形与字形（Graphics、Glyphs）、C 控件（Controls）、E 编辑（Editor）、Y 排版（tYpesetting）、U 视图与应用（User-facing）、H 外壳与主屏（sHell、Home）、J 兼容（拼音 jiānróng）、I 集成（Integration）、Z 横切工程（居末，照 kalyx 的 X）；第 13 个域取 N（文档与 Notes）。C、E、G、H、I、J、K、N 与 kalyx 的代码字母相同，但 kalyx 的代码是一位序号、kosmo 是两位序号，跨仓库的 kalyx 代码一律写作“kalyx 0.x 的 Xn”，不会混淆。
- **跨仓库的代码。** kalyx 的代码在 kosmo 的文字中写作“kalyx 0.7 的 P1”“kalyx 0.7 的 O8”，不写裸码；krepi 与 kalyx 的目标全集条目写作“krepi 0.2「设备权限、输入与显示」”。
- **域之间的称呼。** 域文档按域字母称呼其他域（如“Y 域”“Z 域的 Z12”），链接写到 [域文档索引](#域文档索引) 中的文件；跨域的读法、先例与分歧只写在本文，各域文档的“域内共同约定”只写本域的约定。

### 每个代码一节：十项

每个代码一节固定写十项（加粗标签，不另设标题）。研究原文的第九项叫“最早可以承接的时点与建议版本”，入库时改为“版本落点”，照录设计阶段写进目标全集的分配。

| 项 | 写什么 | 写法上的约束 |
| --- | --- | --- |
| 功能描述 | 子功能做什么，输入与输出，边界与退化情形，明确不做什么；与相邻代码的分工 | 已定的规则逐条引原文，不改写（见 [跨域共同的不变式](#跨域共同的不变式)） |
| 示例 | 若干具体场景与期望结果，至少一个负例、退化或被拒的情形 | 例子说明语义，不是判据；进入判据的事件脚本与期望记录由任务冻结 |
| 理论基础 | 所依的模型、算法、协议与安全原理，关键步骤，复杂度与可判定性的边界，文献 | 跨域共同的原理见 [共同的理论基础](#共同的理论基础)，各节只写本代码特有的部分 |
| 实际应用 | 同类产品与开源项目怎么做：计算器与数学软件（NumWorks、TI-Nspire、Casio ClassPad、HP Prime、Desmos、GeoGebra、MathQuill、MathLive、Typst、TeX、Jupyter、Pluto.jl、Observable、Lean infoview），显示服务器、工具包与桌面环境（Wayland 合成器、GTK、Qt、GNOME、KDE，以及 Genode、Fuchsia、SerenityOS、Haiku、Redox、COSMIC） | 只借设计；先例的许可状态见 [共同先例与许可状态](#共同先例与许可状态) |
| 接口与结果 | 拟定的类型、消息、状态与错误、保证等级；哪些是正常状态、哪些是错误 | 名称都是拟定；代码块中的 Rust 形状是研究草图，只说明接口的粒度，不是设计；落实在 kosmo 组件 feature 文档的接口一节 |
| 前置条件 | 依赖的代码、负责人已定的输入、跨项目前提（krepi、kalyx、kyma 的条目、任务或标签）及其出处 | 跨项目前提只写出处，不替对方写判据（TS-01） |
| 工程要点 | 所在工作区与 crate、实现顺序、预算与上界、确定性、已知陷阱、规模预期 | crate 名是暂名，以 kosmo 交付计划的 [仓库内部布局与拆仓触发](../../plans/kosmo.md#仓库内部布局与拆仓触发) 与布局表为准 |
| 验证方法 | 独立答案的来源、金样的层次、事件脚本、性质测试、模糊测试与有界穷举、必须覆盖的负例，以及组件的验证等级 | 等级按 [验证分级](../../plans/kosmo.md#验证分级)；参考系统只作设计对照 |
| 版本落点 | 照录目标全集该代码的版本与部分，注明 0.1 的承接任务；研究推导与设计分配不同之处写明 | 不另定版本；读法见 [版本落点与锚点](#版本落点与锚点) |
| 风险 | 技术、进度、许可与跨项目的风险与缓解 | 研究的判断写作判断 |

每份域文档另有域概览、域内共同约定、域内依赖与建议顺序、未纳入本域的内容与参考文献（按代码分组），结构照 [CAS 目标研究的先例](cas-target-foundations.md)。

### 版本落点与锚点

- **照录，不另定。** 各域文档的“版本落点”照目标全集的 [版本结构](../../plans/kosmo-target-scope.md#版本结构) 与 [拆分的代码](../../plans/kosmo-target-scope.md#拆分的代码) 写；跨版本交付的代码写各部分的落点（部分名照拆分表）。0.1 的部分另注 [0.1 阶段计划](../../plans/kosmo-0.1.md) 的承接任务，例如框架设计 ADR 是 `kosmo/0.1/F00/T02`，显示栈设计 ADR 是 `kosmo/0.1/F00/T03`；0.2 起的版本没有实例化，只写版本与部分，不写任务编号。
- **浮动的两版。** 与 krepi 0.4、kalyx 0.7 配对的两版主题固定、次序按前提到达（负责人已定，B05）：`casxi-build@51cefbdc:plans/kosmo.md:117`「目标全集以主题名“编程与证明版”“结构化数学版”标识它们，对它们内容的引用只写代码，不写版本号。」。域文档的“版本落点”写主题名，必要时加“暂记 0.6”“暂记 0.7”；任务行的“不含”列指向它们时同样只写代码：`casxi-build@51cefbdc:plans/kosmo.md:188`「0.6、0.7 两版次序浮动，指向它们的内容时只写代码，如“目标全集的 U11”。」。
- **1.0 之后。** 写在目标全集“1.0 之后：按使用加深”的部分不分配版本，由 ADR 按使用排入（拖放、中文输入法引擎、原生应用的指点与触摸、设备上的辅助技术与数学内容的无障碍、GPU 路径、Qt QPA、X11 的完整度）。
- **锚点。** 版本边界沿外部事件切，锚点的记号与含义在目标全集的 [锚点](../../plans/kosmo-target-scope.md#锚点) 一节定义（锚 T04、锚 K2、锚 K3、锚 P2、锚 R04、锚 R3–R5、锚 K7、锚 K1.0、锚 HW），本文不复述：`koine@036c1059:plans/kosmo-target-scope.md:29`「它们是先后的锚点，不是日期。」。研究原文写“等某个事件之后”的地方，入库时读作对应的锚点；锚点只挡实例化或某版队尾的内容（交付计划的 [分配规则](../../plans/kosmo.md#分配规则) 第 1、12 条），不表示日期，也不改变对方项目的任务。显示协议 v0 在 0.1 标为暂定，到锚 T04 按复核条件复核（负责人已定，A13 的 (a)）。
- **研究推导与设计分配的差别。** 研究按“最早可以承接的时点”给出建议版本；设计阶段按负责人的回答与分配规则把代码分到各版。两者不同时，域文档在“版本落点”中写明调整与理由。最大的一处是负责人取 A2 的 (b)：显示协议 v0、可信核心纯核心、无头与嵌套的服务器骨架、客户端库与桌面环境策略核心前移进 0.1，原排在显示栈版的其余部分（受信呈现、剪贴板中介、截屏授权的机制、重连、帧调度、输出与配额、威胁模型）留在 0.2，框架交互扩展的一行或机制部分（W03–W06、W09、W10、C01–C03、K08、E15）从数学组件版移到 0.2（设计定，随 ADR-0033 审阅）。

### 出处、题号与核对标注

- **负责人已定的事项**写“负责人 2026-11-09 已定（A3 的 (a)）”“负责人已定（B11）”，或“负责人 2026-11-08 已定（方向 4）”。题号写作“A n”“B nn”，与验证等级 A0–A4 同形的 A1–A4 按上下文区分，写法见 [目标全集](../../plans/kosmo-target-scope.md) 的“记号”一条。
- **设计定的事项**写“设计定，随 ADR-0033 审阅”。负责人审阅 ADR-0033 时可以逐条否决，否决的条目在合并之前改写。
- **研究的推荐与判断**不是决定：写明由哪个决策任务或哪一版的实例化决定；研究给出的候选不超过 3 个。
- **核对标注**照研究时的记录保留：“已核对”指研究时在线读过所引的原文或数据；“检索摘要”指只读到检索结果、镜像或二手转述；“部分核对”指只读到摘要或部分条文；“未核对”指凭通行资料列出；“未核实”指事实本身没有确认。GitHub API 的读数（仓库建立日期、最早提交）只说明“这时已经有了”，不说明“这时才开始”。crates.io 的版本与日期是 2026-11-08 的读数，依赖闭包的包数是按 crates.io API 的估算，不是 cargo 的解析结果。
- **研究编号不入库。** 研究文件中的编号（研究名、子功能与问题的编号）只在工件目录中使用；研究里的问题已经由负责人回答的，入库文字写回答的题号。
- **内部引用**的摘录逐字，省略处写“……”。2026-11-28 起新写的、指向 koine 仓库文件的行号引文钉提交，写作 `koine@<提交>:路径:行`（行段 `:起–止`，koine 的 OD-D93 (a)；所钉提交在仓库改名之前的，照[引用的写法](../governance/metadata.md#引用的写法)“按被引用对象的时间取”写 `casxi-build@<提交>`）；指向实现仓库的同样钉提交，写作 `kosmo@<提交>:路径:行`、`krepi@<提交>:路径:行` 等，各页页首所写的 `仓库:路径:行` 与其所按的提交只管此前已有的引文；核对由脚本按引文所钉的提交读文件，在所引行的前后 3 行内找摘录；所引文字后来被改写时照新提交重钉（行号与摘录一并更新）；没有重钉的仍按所钉的提交成立，只是指旧文。页首“行号按本文所在的提交核对”的读法只管此前已有的引文：它们留在 koine 的已知清单中，不为改写法而改写（改不改由 koine 的 DD-139 交负责人定）；所引文字被改写时，照上文钉提交重写该处。

### 研究的分层

研究把 kosmo 读作 11 层加两个横切域，层号自下而上；这是研究的读法，有约束力的布局（三个产品工作区、工作区内的层、依赖方向与机械检查）在 kosmo 交付计划的 [仓库内部布局与拆仓触发](../../plans/kosmo.md#仓库内部布局与拆仓触发)，层号、目录名与 crate 名都是暂名。域文档写“第 n 层”时按下表读。

| 层 | 内容 | 代码 | 工作区 | GUI 可信基 |
| --- | --- | --- | --- | --- |
| 第 0 层 | krepi 的机制（不属 kosmo）：内核，显示与输入驱动和设备授权，共享缓冲与 IPC，supervisor，应用登记，文档、Job、语言运行时、存储、电源与策略服务 | 无 | krepi 仓库 | 按 krepi 的规则 |
| 第 1 层 | 显示协议与显示服务器：1a 协议；1b 可信核心；1c 服务器的非可信部分（合成、帧调度、呈现反馈、输出、光标、恢复、配额）；1d 策略外壳（窗口与布局策略模块、外壳特权协议） | S01–S18 | `display/` | 1b 是主体，1a 的解码器是入口；1c、1d 不在 |
| 第 2 层 | 输入与焦点：服务器一半（K01–K05）、框架一半（K06–K08）、两边都有（K09、K10） | K01–K10 | `display/`、`framework/` | K04、K05 的服务器一段在可信核心 |
| 第 3 层 | 框架核心、渲染与文字、平台后端 | W01–W17、G01–G06，I01–I05 | `framework/` | 不在 |
| 第 4 层 | 通用控件 | C01–C04 | `framework/` | 不在 |
| 第 5 层 | 数学组件 | E01–E17、Y01–Y14 | `framework/` | 不在 |
| 第 6 层 | 文档与联动 | N07–N13、N17、N18，框架设施 W12、W15 | `framework/`，文档模式的界面在 `desktop/` | 不在 |
| 第 7 层 | 内容控件与视图族 | C05–C13；U02–U05、U07–U09、U11、U15–U18 的视图部分 | `framework/`；`desktop/` 或 kamp、kyklo、krino | 不在 |
| 第 8 层 | 桌面环境与系统界面 | H01–H17 | `desktop/` | 外壳不在；受信部分的状态并入可信核心 |
| 第 9 层 | 第一方应用 | U01、U06、U10、U12–U14、U19–U21；N01–N06、N14–N16 | `desktop/`；kamp、kyklo、krino 在各自仓库 | 不在 |
| 第 10 层 | 第三方应用与 Linux 兼容 | J01–J13 | SDK 门面在 `framework/`；兼容服务在兼容与移植仓库 | 不在 |
| 横切 | 平台适配与 krepi 集成；工程、验证与整机验收 | I01–I12；Z01–Z21 | 各工作区、`xtask/` 与 krepi 的集成入口 | 设备端口在可信核心的边上 |

## 域文档索引

13 份域文档都在 `docs/research/kosmo-target/` 下，每份展开一个域的全部代码。

| 域 | 文档 | 代码 | 主要内容 |
| --- | --- | --- | --- |
| S 显示协议与显示服务器 | [s-display-server.md](kosmo-target/s-display-server.md) | S01–S18（18） | 显示协议 v0 与 Wayland 对照表；服务器进程结构与可信核心分界；会话、缓冲与 surface 生命周期、视图树；合成、帧调度与呈现反馈；输出、光标、截屏授权、剪贴板中介；恢复、可信标示、外壳特权协议、配额；GUI 威胁模型 |
| K 输入、键位与焦点 | [k-input-focus.md](kosmo-target/k-input-focus.md) | K01–K10（10） | 事件形态与事件记录；键位表与多层键；重复与长按；焦点路由与焦点代次；全局键与停止键的两条路径；应用内焦点、事件传播与键到命令的绑定；文本输入与输入法；指点与触摸 |
| W 框架核心与应用模型 | [w-framework-core.md](kosmo-target/w-framework-core.md) | W01–W17（17） | 架构范式与框架路线；状态与版本化结果槽；布局、命令、撤销、主题、帧时钟、无障碍、本地化、剪贴板；多 surface 与区域；应用模型；作业与文档客户端；策略查询；缓存记账；框架必须内建的已定规则 |
| G 渲染、文字与字体 | [g-rendering-text.md](kosmo-target/g-rendering-text.md) | G01–G06（6） | 显示列表与更新区域；CPU 光栅；GPU 判断；文字整形、断行与双向文字；字体与字形缓存；图像 |
| C 通用控件与内容控件 | [c-controls.md](kosmo-target/c-controls.md) | C01–C13（13） | 基础控件、文字框、菜单与对话框、滑杆；表格网格、坐标平面、代码编辑器、终端仿真、输出视图、停止控件、诊断与证明目标视图、受限画布宿主 |
| E 数学编辑组件 | [e-math-editing.md](kosmo-target/e-math-editing.md) | E01–E17（17） | 编辑结构与稳定节点；光标与选区；空位；编辑命令；转换、区间映射与读回；字符集；二维与矩阵；结构化输入；kalyx 升级；模板与目录；编辑器撤销；IF-03 的 kosmo 侧；控件接口 |
| Y 数学排版与结果显示 | [y-math-typesetting.md](kosmo-target/y-math-typesetting.md) | Y01–Y14（14） | 结果显示模型与版本标注；呈现树；二维排版；字符网格；断行；数的格式化与近似；显示设置；截断；单位；化学式；导出；排版控件；逐步推导 |
| N 文档、联动、Notes 与 Scratchpad | [n-documents-linked-values.md](kosmo-target/n-documents-linked-values.md) | N01–N18（18） | Scratchpad 的历史、撤销与临时上下文；计算与绘图的切换；保存为文档；文档结构、页面布局、保存重开；共享值、受控重算、文档级撤销、问题隔离；Notes；IF-12 与 IF-06 的 kosmo 侧 |
| U 视图族与第一方应用 | [u-views-first-party-apps.md](kosmo-target/u-views-first-party-apps.md) | U01–U21（21） | 计算器；图形视图的应用一侧与 kamp、kyklo、krino；几何、证明、数据与金融；编程与交互终端；小组件与实验页；学习活动、电脑端编辑、采集 |
| H 桌面环境与系统界面 | [h-desktop-environment.md](kosmo-target/h-desktop-environment.md) | H01–H17（17） | 外壳与第一屏；窗口模型与布局策略；启动器与任务切换；停止与切换入口的呈现；状态区与通知；设置、设备管理与受限模式界面；会话、安装、文件浏览、系统对话框；生命周期呈现；桌面环境协议；外部窗口集成 |
| J SDK、第三方应用与 Linux 兼容 | [j-sdk-compat.md](kosmo-target/j-sdk-compat.md) | J01–J13（13） | SDK 门面与契约清单；发布与分层稳定承诺；模板与工具；协议绑定与 Go；工具包原生后端；Wayland 兼容服务、X11 桥，兼容路径的缓冲、输入、字体与设置、D-Bus 与 portal、应用组 |
| I 平台适配、主机运行与 krepi 集成 | [i-platform-integration.md](kosmo-target/i-platform-integration.md) | I01–I12（12） | 平台接口与一致性套件；无头、主机窗口与主机终端前端；显示服务器客户端后端；服务器的主机后端；Linux 主机模式；krepi 设备后端；依赖倒置与集成入口；作业与文档的 krepi 后端；kalyx 版本对齐；参与 `krepi/0.1/F01/T04` |
| Z 工程、验证、性能与整机验收 | [z-engineering-verification.md](kosmo-target/z-engineering-verification.md) | Z01–Z21（21） | 布局检查与拆仓触发；依赖、许可与 std 放行表；工具链；验证分级与 V 主线；模糊测试、模型测试与金样；事件脚本与跨主机确定性；追踪与性能门；联合验收输入；R04 与四条整机流程 |

使用方式：决定做哪个域时先读目标全集的版本条目，再读该域文档的域概览与域内依赖；实例化一版时以代码为单位，从“功能描述”“示例”“验证方法”整理判据，从“前置条件”排先后；启动实现时先核对“理论基础”所列文献的原文，再把“接口与结果”中的拟定名称落实到 kosmo 的 feature 文档。域文档与目标全集不一致时以目标全集为准并修正域文档；与实现现状不一致时以 kosmo 的契约与 feature 文档为准。

## 用语

本文与各域文档的用语按 kosmo 交付计划的 [用语](../../plans/kosmo.md#用语) 一节（其中桌面环境与桌面应用、电脑端、控件与小组件为负责人已定，B71，ADR-0033 决策 5；其余各词设计定，随 ADR-0033 审阅，决策 34），本文不另立定义。研究文档中常见、所指以该节为准的词有：桌面环境与桌面应用（设备上的 GUI 环境），电脑端与主机；控件与小组件；外壳与策略外壳；终端的三种所指（主机终端前端、终端视图、终端设备与命令 shell）；显示协议（kosmo 协议）；显示服务器；显示设备服务与输入设备服务；可信核心；兼容服务。研究原文写于用语决定之前的地方（例如把框架构件叫“部件”或 widgets、把电脑一侧叫“桌面”），各域文档入库时已按该节改写。

## 跨域共同的不变式

下列不变式对多个域成立，原文在 `docs/architecture/application-platform.md`、kosmo `docs/scope.md` 的“Rules every view follows”、kosmo 的 `AGENTS.md` 与 kosmo 交付计划；本文逐条引原出处，不改写其规则，只写主要承接的代码与研究的读法。W 域的 [框架必须内建的已定规则](kosmo-target/w-framework-core.md#框架必须内建的已定规则)（R1–R11）是其中写给框架的那部分的落点表；其余各域在自己的“域内共同约定”中引本节，不复述原文。

| 不变式 | 原文 | 主要承接的代码 | 读法 |
| --- | --- | --- | --- |
| 绘制只读视图模型 | `kosmo:docs/scope.md:59–61`「Drawing reads only view models. Rendering never runs a computation; computations are versioned jobs that return typed results」；`casxi-build@51cefbdc:docs/architecture/application-platform.md:93`「UI 绘制函数只消费视图模型。」；`casxi-build@51cefbdc:docs/architecture/microkernel.md:159`「渲染不调用长计算」 | W01、W02、G01、C 域与 Y13 的控件 | 绘制入口在类型上拿不到可变的模型、作业句柄与设备句柄；视图模型是普通数据，可比较、可记录，是金样的第一层 |
| 单向数据流与同一生命周期 | `kosmo:docs/scope.md:62–65`「Data flows from input to the editing model and its commands, to a versioned job, to a backend, to a result for the matching version, to a view model and then to rendering.」；`casxi-build@51cefbdc:docs/architecture/application-platform.md:99`「编辑器、终端、图形页、证明目标/诊断区复用同一生命周期和事件机制。」 | W01、W02、W14、C07、C09、C12、U02 | 框架的更新循环按这个次序组织；终端、图形与证明区域不另设生命周期 |
| 版本化结果 | `kosmo:docs/scope.md:66–67`「A result or diagnostic is shown only against the source version it was computed from.」；`kosmo:AGENTS.md:13–15`「Show a result or diagnostic only against the source, environment and settings versions it was computed from. A late result of an older version never replaces a newer one.」；`casxi-build@51cefbdc:docs/architecture/application-platform.md:107`「计算设置（角度/精确模式/单位等）也参与结果版本」；`casxi-build@51cefbdc:docs/architecture/application-platform.md:111`「旧版诊断不能标注到新版输入上。」 | W02、W14、Y01、Y08、E06、C12、N10、N11、U02、Z15 | 结果带（源、环境、设置）三个版本分量，旧结果在绑定层过滤；理论见 [版本化结果](#版本化结果) |
| UTF-8 字节位置与稳定节点 | `kosmo:docs/scope.md:67–69`「Text diagnostics carry the source file or unit, the source version and a half-open range of UTF-8 bytes; the math editor uses stable node positions, which kosmo maps to the screen.」；`casxi-build@51cefbdc:docs/architecture/application-platform.md:111`「文本诊断携带源文件/单元、源版本及 UTF-8 字节半开区间；数学编辑器使用稳定节点位置，ui 再映射到屏幕。」 | E01、E06、E08、C02、C07、C08、C12、K09 | 文本控件的位置、选区与诊断区间都是 UTF-8 字节的半开区间，数学编辑器用稳定节点标识；字素、字符与显示列宽各用在自己的层，换算只在边界（屏幕映射、无障碍、兼容路径的文本输入）处做；外部来源（如 LSP 的 UTF-16 位置）由产生方换算 |
| 焦点代次与输入归属 | `kosmo:docs/scope.md:73`「Input that belongs to an earlier focus generation never reaches a new view.」；`casxi-build@51cefbdc:docs/architecture/microkernel.md:159`「保证旧焦点代次的输入不送达新视图」；`casxi-build@51cefbdc:docs/architecture/application-platform.md:93`「焦点决定接收者，后台页面不能偷取当前输入」；`casxi-build@51cefbdc:docs/architecture/application-platform.md:41`「代次耗尽退役槽位，不静默回绕」 | K04、K06、K07、W01、W11、W12、S05、S14 | 方向 4 之后，服务器一级的焦点代次由 kosmo 可信核心执行（K04，A2 在 0.5）；框架一级的代次检查在控件与区域的身份上（W01、K06）；服务器重启后代次加一，旧事件被拒 |
| 后端不画屏，受限画布 | `kosmo:docs/scope.md:70–72`「Backends never draw on the screen. A program that needs its own graphics gets a restricted canvas whose size, command count, buffer size and lifetime the service controls.」；`casxi-build@51cefbdc:docs/architecture/application-platform.md:95`「需要自定义图形的程序获得受限画布/绘制目标：它是 kosmo 显示协议中的对象，绘制命令由受信的一方光栅化」 | C13、U15–U18、S01、W11 | 受限画布由 kosmo 的画布宿主光栅化，命令数与缓冲有上限；画布内不能伪造系统徽标 |
| 缓存分账与可丢弃 | `kosmo:docs/scope.md:74–76`「Memory for frames, fonts, images and history caches is accounted apart from computation memory. Caches that can be rebuilt are dropped when memory runs low.」；`casxi-build@51cefbdc:docs/architecture/application-platform.md:85`「与计算内存分开计量；低内存时可丢弃可重建缓存」 | W17、G04、G05、G06、S17 | 帧、字形、图层、图像与历史缓存按类别计量，可重建的先丢 |
| 重启重建 | `kosmo:docs/scope.md:77–79`「After a restart, kosmo rebuilds its views. Documents and jobs never depend on pointers into kosmo's views. Edits that were not committed to the document are not guaranteed to survive.」；`casxi-build@51cefbdc:docs/architecture/microkernel.md:54`「重启需重建 surface、焦点代次和订阅，客户端按新 epoch 重连」 | W01、W13、S14、N09、H01 | 视图是派生状态；“surface 丢失、需要重建”是正常事件，外壳本身也可以重启 |
| 语义编辑 | `casxi-build@51cefbdc:docs/architecture/application-platform.md:107`「可逆图形拖动转为语义编辑，不能绕过文档提交。」；`kosmo:AGENTS.md:16–18`「Send changes to shared values, including drags in graph and geometry views, as semantic edits that the document service commits. Never write another view's objects directly.」 | W15、N10、U05、U07、C04、C06 | 框架改变共享值的出口只有文档服务的语义编辑；控件不直接写共享值 |
| 共用的编辑设施 | `casxi-build@51cefbdc:docs/architecture/application-platform.md:97`「公式、代码、数据表、几何、笔记和终端共用 kosmo GUI 框架的选择、剪贴板、撤销与语义命令机制，同时保留各自专用编辑模型」 | W04、W05、W10、C02、C07、E04、E15 | 命令、撤销、选区与剪贴板是框架的机制，编辑模型归各控件；跨应用的剪贴板经显示服务器中介（S13） |
| 有界与始终可用的停止 | `kosmo:AGENTS.md:19–20`「Keep input, editing and the stop control usable while jobs run. Output, plot points and messages are bounded.」；`casxi-build@51cefbdc:docs/architecture/application-platform.md:84`「拆块、背压或显式截断；保持 GUI 和取消通道可用」 | C10、C11、K05、S17、U12、Z15 | 每个队列、缓存、历史与输出有上限，超限时可区分地拒绝或截断并在视图上标明 |
| 注入时钟 | `casxi-build@51cefbdc:plans/kosmo.md:191`「测试与时间无关。截止时间经注入的时钟读取，作业的先后由可控的测试后端安排，测试不用睡眠或墙钟决定次序（DR45）。」 | W07、W14、K03、S08、Z11、Z12 | 动画、长按、光标闪烁、超时与帧调度都经平台接口的时钟；框架统一帧时钟、测试只注入一个时钟（负责人已定，B51） |
| 跨主机确定性与整数定点 | `casxi-build@51cefbdc:plans/kosmo-0.1.md:209`「布局与光栅的数值表示（整数定点、确定的浮点等，≤3 个候选）写明所选」；先例 `kalyx@f9ca441:Cargo.toml:31`「float_arithmetic = "deny"」 | G01、G02、G04、G05、W03、Y03、Y04、Z12 | 还没有定：数值表示由 0.1 的框架设计 ADR（`kosmo/0.1/F00/T02`，锁定面 L7）在候选中选定；研究推荐布局与版面用整数定点（例如 $1/64$ 像素），渲染、文字与布局路径不调用平台数学库的超越函数，同一输入在托管 runner、开发主机与 Pi 5 上给出逐字节相同的布局与像素；条文与机械检查归 Z12 |
| 受限模式在服务入口执行 | `casxi-build@51cefbdc:docs/architecture/application-platform.md:109`「受限模式必须在服务入口执行，不只隐藏 GUI 菜单」；`kosmo:AGENTS.md:23–24`「Usage restrictions are enforced by krepi services. kosmo shows them; hiding a menu entry is not a restriction.」 | H10、W16、S15 | kosmo 呈现与核对，执行在 krepi；屏幕保留区的标示是 CAP-19 可核对性的依据（负责人已定，A6 子项 (iii) 的 (a)） |
| 身份来自认证端点 | `casxi-build@51cefbdc:docs/architecture/application-platform.md:41`「调用者身份来自认证端点，不能信任消息自报 AppId。」 | S03、S16、H16、J13 | 显示协议与桌面环境协议的每条消息都按会话的认证身份取应用身份 |
| 预览只替换平台适配，一套 UI 栈 | `casxi-build@51cefbdc:docs/architecture/application-platform.md:119`「电脑预览共用真实文档、命令、焦点、作业协议和布局代码，只替换平台适配」；`kosmo:docs/scope.md:55`「The same document, command, focus, job-protocol and layout code running on a host computer, with only the platform adaptation replaced.」；`koine@036c1059:plans/kosmo.md:56`「主机上只有一套 UI 栈：框架只有无头与显示服务器客户端两种后端，主机窗口只经嵌套服务器出现。」；`casxi-build@51cefbdc:docs/architecture/standard-library-support.md:87`「离屏演示或主机预览不能代替设备桌面应用支持。」 | I01–I06、Z10、Z11 | 无头、嵌套与设备三种形态共用视图模型与协议；主机上的通过不等于设备验收 |
| 分阶段不缩范围 | `casxi-build@51cefbdc:docs/architecture/application-platform.md:7`「首版全屏/静态登记允许逐步实现，最终复合文档和完整应用环境范围不缩减。」 | W11、W12、H02、N08 | 多 surface、区域与分屏可以分版本做，API 从一开始就不能堵死 |

**按方向 4 的读法。** kosmo 的现行文字写于方向 4 之前：`kosmo:docs/scope.md:53`「kosmo draws into surfaces that the display service owns and composes.」与 `kosmo:AGENTS.md:3–4`「It runs as a host preview and on krepi through the GUI bridge.」中的“display service”读作 kosmo 自己的显示服务器，“GUI bridge”读作 krepi 的显示与输入设备服务加 kosmo 的显示协议（IF-13 停用，由 IF-23、IF-24 等承接，负责人已定 B26）。这些文字由 `kosmo/0.1/F00/T00` 按新定位改写（kosmo 的文字不写编号）；改写之前，域文档引用它们时按本段读。不变式本身不因方向 4 改变，只是执行它们的组件从“krepi 的显示服务”换成了 kosmo 的显示服务器。

## 共同的理论基础

各域文档的“理论基础”只写本代码特有的部分；下列五项是跨域共同的。

### 机制与策略分离

- **原理。** 一个概念只有在移出内核会妨碍系统所需功能的实现时才留在内核里（Liedtke 1995 的准则，研究时检索摘要，原文未逐字核对）。显示栈上的对应读法来自 Genode 14.08：可信 GUI 服务 nitpicker 只提供视图、输入去向与 X-ray 模式三种机制；窗口管理器实现与 nitpicker 相同的会话接口，客户端分不清自己连的是哪一个；布局器与装饰器是沙箱化的子组件，布局器看不到应用的输入与像素（已核对）。Fuchsia 走了三轮（Modular、session、RFC-0189）才写清“平台给机制（像素上屏、输入路由），产品给策略（谁能显示、显示在哪、怎样得到焦点）”（已核对）。QNX Screen 把窗口管理器上下文定为特权上下文，普通应用上下文看不到其他顶层窗口（已核对）。
- **在 kosmo 的落点。** 方向 4 把机制分成两层：krepi 的设备机制（驱动与设备授权、共享缓冲与 IPC、supervisor 的控制端点）与 kosmo 的显示机制（可信核心）；策略在 kosmo 的策略外壳与桌面环境。分界的形态是负责人已定的设备服务式分界（A5 的 (a)，类比 KMS 与 evdev）。进程结构按 A6 子项 (i) 的 (a)：`casxi-build@51cefbdc:docs/architecture/microkernel.md:44`「窗口与布局策略模块先与服务器同进程（模块边界按可拆分写），可信标示与全局停止和切换入口由服务器自绘」；策略外壳 `koine@036c1059:plans/kosmo.md:14`「可以替换，不进 GUI 可信基」。框架内部同样分机制与策略：命令、撤销、焦点作用域与剪贴板是框架的机制，编辑模型与命令的含义归控件与应用。
- **涉及的域。** S（S02、S16）、K（K04、K05 与 K06 的分工）、H（H01、H02、H05）、W（W04、W05、W10）。

### 可信路径与最小可信基

- **原理。** TCSEC 把可信路径定义为一种让终端前的人直接与可信计算基通信的机制，只能由人或可信计算基启动，不能被不可信软件模仿（DoD 5200.28-STD，1985，研究时读的是非官方文本副本，已核对）。EROS 可信窗口系统以“追溯用户意图”为目标（摘要已核对）；nitpicker 以约 1,500 行实现能标示屏幕区域归属的 GUI 服务（ACSAC 2005，摘要）；Qubes 由 dom0 给每个窗口画上不能由虚拟机伪造的边框颜色，称之为信任的第一线标示（检索摘要）；Windows 的安全注意序列由 Winlogon 首先注册，以防被挂钩（检索摘要）。Genode 20.08 的发布说明写“Code complexity equals risk.”，并以此把驱动改成 GUI 服务的客户端（已核对）。共同点是：输入只交给焦点所在者，屏幕内容默认不可读，特权功能逐项授权，可信的部分小。
- **在 kosmo 的落点。** 可信核心是 `koine@036c1059:plans/kosmo.md:19`「显示服务器中进入 GUI 可信基的部分」，按“纯核心加外壳”写；`casxi-build@51cefbdc:plans/kosmo.md:213`「它的可信核心按 GUI 可信基定级」，依据 `casxi-build@51cefbdc:docs/decisions/0019-krepi-layout-tiers-checkpoints.md:42`「EL0 可信基至少 A2」与 `casxi-build@51cefbdc:plans/krepi.md:188`「等级按组件的角色定，不按所在仓库定。」。负责人已定（A6 的 (a)）：kosmo 自建 Lean 工程、只做到 A2，四个状态机（焦点与输入路由、surface 与缓冲生命周期与视图树、可信标示区与受信界面的状态、剪贴板中介）在 0.5 做到 A2，截屏授权在 0.8。停止键有两条路径（负责人已定，A8 的 (c)）：短按经显示服务器，保留键长按由 krepi 输入驱动识别、直通 root supervisor，服务器无响应时仍有效。受限模式的标示画在可信核心绘制的屏幕保留区，附 krepi 给出的策略摘要短码（A6 子项 (iii) 的 (a)）。GUI 威胁模型与可信基清单另写一份 ADR，补充 ADR-0020 的 GUI 一节，排在 0.2（负责人已定，B54）。
- **涉及的域。** S（S01、S03–S05、S12、S13、S15、S18）、K（K04、K05）、H（H05、H10、H14）、Z（Z06、Z07）。

### 保留式与声明式界面

- **原理。** 界面范式有四类：保留式控件树（框架持有树，按脏标记重新布局与重画）、即时模式（每帧重新调用控件函数）、声明式与反应式（从状态到界面描述的函数，再变成保留式结构；分 Elm 式消息、虚拟树比对与细粒度信号三种）、编译的声明式语言加属性绑定。Elm 架构把应用分成状态、把状态变成界面的方法与按消息更新状态的方法，单向数据流使每次变化都有一条可记录、可重放的消息（已核对）。React 的比对以“类型不同的元素产生不同的树”与开发者给出的 `key` 两条假设把树比对降到线性（已核对）；Flutter 的控件不可变、由元素树保留结构，布局时父节点向子节点只传约束、子节点向父节点只传几何（已核对）；Xilem 的视图树是短命的声明，比对后改动保留式控件树（已核对）。即时模式更容易用，但布局更难，且通常整窗重画；保留式加脏标记天然给出更新区域，适合软件渲染。
- **在 kosmo 的落点。** 研究推荐保留式控件树作核心，加一层声明式视图把视图模型映射到树上（带 key 的比对），应用逻辑用 Elm 式消息与 Effect，细粒度信号作以后的优化；范式与遍数由 0.1 的框架设计 ADR 在负责人已定的自建路线（A3 的 (a)）之内定。保留式与带 key 的比对也是控件稳定身份的来源，焦点代次与重启重建都要它（见上表）。案例显示声明式界面语言与可视化设计器宜晚加，研究建议 0.x 早期不设计它们。
- **涉及的域。** W（W01–W03、W07、W08）、G（G01 的更新区域）、C、E、Y 的控件。

### 版本化结果

- **原理。** 异步计算的结果与发出请求时的输入版本绑定，迟到的旧结果不能覆盖新结果。LSP 给文档带版本号，内容已变时服务端以 `ContentModified` 拒绝过时的请求（LSP 3.17，已核对）；Jupyter 的消息带父消息标识，前端据此把输出归到发出它的单元（已核对）；Pluto.jl 按依赖关系反应式重跑（已核对）。kosmo 的作业契约要求请求携带版本分量：`casxi-build@51cefbdc:docs/architecture/application-platform.md:67`「请求至少携带 JobId、调用者、文档/问题作用域/单元 ID、源版本、环境版本、计算设置版本、操作及输入、资源预算。」；第一个端到端例子就是这条规则：`casxi-build@51cefbdc:docs/architecture/application-platform.md:115`「旧作业可取消，旧结果即使晚到也只能属于旧源版本，不能覆盖新结果。」。
- **在 kosmo 的落点。** 版本判定在框架的结果槽（W02）与作业客户端（W14）里做，显示模型与版本标注在 Y01，显示设置是设置版本的来源（Y08）；共享值的版本由 krepi 文档服务给出（N10、N11）。0.1 的版本规则由 `kosmo/0.1/F00/T01` 的 ADR 写定（锁定面 L2），框架的结果槽只引用它的名称。共用判据 VS 要求每个版本分量各有提前与延后到达的用例。追踪链按 `casxi-build@51cefbdc:docs/architecture/interfaces.md:46`「全链路追踪分别记录排队、计算、传输、版本提交、布局/显示提交和实际呈现」，由 Z13 承接。
- **涉及的域。** W（W02、W14、W15）、Y（Y01、Y08）、E（E06）、C（C10–C12）、N（N10、N11）、U（U02）、Z（Z13、Z15）。

### 依赖倒置与平台端口

- **原理。** 核心定义接口，平台实现接口：上层不依赖下层的具体实现，而是由上层定义端口、下层提供适配器（依赖倒置；端口与适配器，Cockburn 2005，研究时未核对出处）。硬件抽象层是同一思路在计算器上的形态（NumWorks 的 Ion，已核对）；Slint 的平台特质在微控制器上只要求“创建窗口适配器”与“提供时间”两件事（已核对）；Flutter 的嵌入接口是一个带版本号与 `struct_size` 字段的 C 头文件，自称稳定 ABI，框架本身照常演进（已核对）。契约测试让同一份测试清单在端口两侧运行。
- **在 kosmo 的落点。** 负责人已定（B25）：`casxi-build@51cefbdc:plans/kosmo.md:232`「kosmo 不依赖 krepi 的 crate。kosmo 定义设备端口、客户端传输端口、作业与文档端口和一致性套件」；krepi 的集成入口以 submodule 锁定 kosmo 的标签提交、实现这些端口，与 `casxi-build@51cefbdc:docs/governance/submodules.md:30`「依赖保持无环：CAS/UI 不反向引用 system/build」一致；到 krepi 0.4「平台 ABI/SDK v1 稳定契约」时复核是否改由 krepi 发布中立的协议 crate。框架一侧的平台接口（I01）在 0.1 的框架设计 ADR 中以 trait 清单冻结（开工记录冻结，至多 40 项）；平台后端接口与应用模型在 krepi 0.4 冻结为 v1，组件、布局与主题的 API 到 kosmo 1.0 才承诺稳定（负责人已定，B11）。外部依赖只用 crates.io 上精确锁定的包：`koine@036c1059:plans/kosmo.md:35`「不用 git 依赖与仓库外的 path 依赖，不依赖 krepi 的 crate」。
- **涉及的域。** I（I01、I05、I08–I10）、W（W13–W15）、S（S04 的设备一侧）、J（J01、J02）、Z（Z01、Z16）。

## 共同先例与许可状态

kosmo 以 MIT 发布，代码依赖的许可放行集合是 `casxi-build@51cefbdc:plans/kosmo.md:95`「放行集合是 MIT、Apache-2.0、BSD-2-Clause、BSD-3-Clause、ISC、Zlib、Unicode-3.0，其他逐个审查」（负责人已定，B20），字体只用不改动的 OFL-1.1 字体文件（B21）。各域文档反复引用下列先例；“能怎样用”一列是研究的判断。下表的许可是研究时的记录，没有另行在线核对的照录原标注。

| 先例 | 对 kosmo 是什么先例 | 许可状态（研究时的记录） | 能怎样用 |
| --- | --- | --- | --- |
| NumWorks Epsilon（Ion、Kandinsky、Escher、Poincaré） | 计算器上的自建界面框架与数学排版：布局树（rack 与 layout 交替）、光标在 rack 内的下标、框架依赖数学模型 | master 的 README 写“All rights reserved”（已核对）；`version-15` 分支的 README 为 CC BY-NC-SA 4.0（已核对）；LWN 2017 年的报道称当时为 CC BY-NC-ND；许可何时改变未核实 | 不是开源许可，三种都与 MIT 不相容：只参考公开文档描述的设计，不搬代码、测试数据或资源 |
| TI-Nspire、Casio ClassPad、HP Prime | 文档、问题与页面的模型，显示设置，受限模式，分屏 | 专有产品 | 只引手册与帮助页描述的行为；HP Prime 只有论坛资料（未核对） |
| Desmos、GeoGebra | 图形与几何的交互 | 专有或另有许可（研究没有逐项核对） | 只引公开文档与 API 说明；Desmos 使用修改版 MathQuill（部分核对） |
| MathQuill | 公式编辑结构（块与命令交替、光标由左右兄弟确定） | MPL-2.0（已核对） | 网页组件，只参考设计；MPL-2.0 不在放行集合内 |
| MathLive、KaTeX、MathJax | 编辑器的读写格式与无障碍；排版测试方法；断行规则 | MathLive MIT、KaTeX MIT、MathJax Apache-2.0（已核对） | 网页组件，参考设计与测试方法 |
| Typst、ReX | Rust 写的数学排版 | Typst（`typst-layout`）Apache-2.0（已核对）；ReX 为 MIT 与 Apache-2.0、部分类 BSD（已核对 README），未发布到 crates.io | `typst-layout` 为 Typst 的文档模型而写，作参照；ReX 按依赖规则不能以 git 依赖取用 |
| Slint | 自研平台上的工具包：窄平台接口、逐行软件渲染 | GPL-3.0-only，或免版税许可 2.0，或商业许可（已核对）；免版税许可不许用于嵌入式系统，也不许分发暴露其 API 的应用（已核对） | 不作框架的底：对向第三方开放 API 的框架只剩 GPL-3.0 或按设备付费的商业许可，与 kosmo 的 MIT 发布与开放平台目标不相容（研究的判断）；GPLv3 的安装信息义务与 krepi 签名启动的关系没有法律意见 |
| iced、libcosmic | Elm 式工具包；建在工具包上的桌面环境 | iced MIT；libcosmic MPL-2.0（GitHub 识别），不在 crates.io，以 git 子模块钉住 System76 的 iced 分叉 | iced 可作参照；照搬 libcosmic 的代码会引入 MPL-2.0；kosmo 不能用 git 依赖维护软分叉 |
| Masonry、Xilem | 带事件遍与更新遍的保留式控件工具包 | Apache-2.0 | 带 CPU 渲染的版本未发布；负责人已定的复核条件是 Masonry 发布这样的版本时复核控件层是否改用它（A3） |
| smithay、niri、wlcs | Wayland 合成器的积木、合成器先例、协议一致性测试 | smithay MIT；niri GPL-3.0；wlcs GPL | smithay 可以作兼容一侧的依赖；niri 只参考设计；wlcs 只借方法 |
| GTK、Qt | 经典工具包与它们的平台后端（GDK 后端、QPA 插件） | GTK 为 LGPL（版本号未在线核对）；Qt 为 LGPLv3、GPL 或商业许可（各模块的许可未逐个核对） | 负责人已定（A10 的 (a)）：不再作原生移植目标，它们的程序经 kosmo 的 Wayland 兼容服务与 krepi 的 Linux 兼容以未修改的二进制运行；Qt QPA 视需求放在 1.0 之后 |
| SerenityOS LibGUI、Haiku Interface Kit | 自研系统自带工具包与窗口服务 | LibGUI BSD-2-Clause（源码的 SPDX 标识）；Haiku MIT（未在线核对） | 参考设计 |
| Jetpack Compose、Flutter | 框架的分层；窄嵌入接口 | Compose Apache-2.0（未在线核对）；Flutter BSD-3-Clause（未在线核对） | 参考分层与嵌入接口的设计 |
| Genode、Fuchsia、Redox、COSMIC | 显示机制与策略的分界、栈的统一、工具包的更替（见 [分阶段的案例与教训](#分阶段的案例与教训)） | 研究只读了设计文档、发布说明与提交记录，没有记录这些项目的许可 | 只参考设计与时间线 |
| esctest | 终端仿真的一致性测试 | GPL-2.0 及以上（已核对来源） | kosmo 的测试只用 Rust，只借方法 |
| 数学字体 | 数学排版所用的 OpenType MATH 字体 | STIX Two Math、Libertinus Math、Noto Sans Math、Fira Math 为 OFL 1.1；Latin Modern Math 与 New Computer Modern Math 为 GUST 字体许可（已核对） | `casxi-build@51cefbdc:plans/kosmo.md:96`「数学字体的候选因此限于 OFL 字体」；OFL 字体可以捆绑分发，要带版权声明与许可证，不按仓库的 MIT 再许可 |
| 基础构件 crate | 布局、文字、光栅与无障碍的积木（taffy、parley 一系、HarfRust、skrifa、tiny-skia、vello_cpu、AccessKit 等） | 都是放行集合内的许可或其组合（逐个见 G 域与 W01，按 crates.io 的读数） | 经放行表逐个登记；都是 0.x，升级是计划内的工作 |

另两点：NumWorks 2021 年起为考试安全只允许官方软件长驻、非官方软件失去考试指示灯等硬件访问（已核对），说明考试与受限模式会改变平台的开放程度，这一点在 H10 与 J 域的开放程度中考虑；研究把 NumWorks 写作“开源”的旧说法已更正，入库文字不再这样写。

## 分阶段的案例与教训

研究考察了桌面环境与 GUI 框架怎样分阶段长出来：按什么顺序做，在哪里返工，花了多久。每个案例按概况、先后、第一个可用版本、重写与原因、人力与对 kosmo 的教训写；日期取自发布说明、RFC 与仓库历史，凡用 GitHub API 读到的首个提交只说明“这时已经有了”。研究没有构建或运行任何案例的代码。教训中对应 kosmo 的落点按负责人的回答与采用的版本结构（结构甲 9 版，负责人已定 A1 的 (a)；0.1 按 A2 的 (b)）写；研究写于方向 4 之前的读法，在这里按方向 4 改读。

### System76 COSMIC

- **概况。** System76 为 Pop!_OS 写的 Rust 桌面环境，只支持 Wayland；合成器 cosmic-comp 建在 smithay 上，平台工具包 libcosmic 建在 iced 上，桌面由约 30 个组件仓库组成。
- **先后。** 2021-04 时 COSMIC 还是对 GNOME Shell 的一组修改；libcosmic 首个提交在 2021-11-13，起初建在 GTK 上；cosmic-comp 首个提交在 2021-12-15；2022-09 底建立 iced 分叉并在 libcosmic 中加入 iced 示例，10 月初公开改用 iced（转述，检索摘要）；2022-10-18 建立自写的文字栈 cosmic-text；编辑器 2023-02，终端、文件管理器与应用商店 2023-12 至 2024-01；2023-07 的 iced 0.10 加入软件渲染器与运行时回退。顺序是合成器与外壳的小部件先行，工具包换基，文字栈自写，大应用最后；合成器自己的界面元素也用同一套工具包与软件渲染器画。
- **第一个可用版本。** Alpha 1 在 2024-08-08（Wikipedia 正文与信息框的日期不一致），距 libcosmic 首个提交约 33 个月；System76 把 alpha 推迟到“核心应用达到 MVP”，目标日期从 3 月底改到 5 月底、7 月底，最后是 8 月。Epoch 1 在 2025-12-11，又约 16 个月；LWN 的评测称它“a solid and usable desktop”，同时列出不少缺口。
- **重写。** 平铺式 GNOME 扩展难以维护，于是另写；约 10 个月的 GTK 原型之后换到 iced；libcosmic 改基到新版 iced，Epoch 1 之后仍有“Iced rebase”一类的合并（检索摘要），软分叉的改基是持续成本；平铺交互与 Alt+Tab 按用户反馈重做。
- **人力。** 未查到一手数字；资金来自公司的硬件销售。
- **对 kosmo 的教训。** 换工具包要早、用小部件验证：COSMIC 在大应用开工之前换基，损失只限于几个小程序。kosmo 的框架路线已定为自建（A3 的 (a)），框架设计 ADR 用一个同时接入各候选库的对照原型比较光栅库与文字栈（B13）。“建在现有库上”要能改那个库：kosmo 不用 git 依赖，只能用上游的发布版，上游不收的改动只能在自己的 crate 里绕开，这是 A3 的理由之一。文字栈要早定：kosmo 在 0.1 借用成熟的文字 crate。外壳与应用用同一套框架。第一个可用版本按使用者能完成的事来定，而不是按完整度。规模校准：一家公司的团队从首个提交到 1.0 用了四年多，1.0 只覆盖桌面的基本面；kosmo 只有 1 条线，桌面环境按计算器工作站的产品形态收窄（单屏、键盘为主、少数应用）。

### Fuchsia

- **概况。** 图形栈由系统合成器 Scenic、输入管线与无障碍组成，产品界面多用 Flutter；外壳与应用框架反复更替，另有一个小的 Rust 界面框架 Carnelian 用于恢复界面与虚拟控制台。
- **先后。** 2017 年前后的首个外壳 Armadillo 只是一个 Flutter 应用，2018-12 被删除、换成 Ermine；RFC-0092（2021）以 session 追认 Modular 废弃以来的设计；RFC-0162（2021）以 2D 的 Flatland 取代 3D 场景图 API Gfx；2021-05 第一代 Nest Hub 收到 Fuchsia，界面与原来相同（检索摘要）；RFC-0166（2022）统一图形、输入与无障碍栈；RFC-0189 的窗口管理“取代此前所有尝试”；RFC-0220 废弃 workstation 产品，并写明 Wayland 桥不再支持、不提供替代。
- **第一个可用版本。** 真正交到用户手里的是 Nest Hub 的产品界面，它沿用原来的 Flutter 界面、换掉底下的系统；通用的桌面外壳始终停在开发者与实验阶段，最后被废弃。
- **重写。** Gfx 的 3D 场景图让分组不透明度做不到、让只认 2D 矩形图层的显示硬件难以优化，被 Flatland 取代；多套 UI 栈“让人不确定某个产品上到底跑的是哪份代码”，于是分阶段统一，每次迁移用构建开关与集成测试兜底；Modular、session 到 RFC-0189 三轮才把机制与策略分开；虚拟控制台由 C++ 改写为 Rust 的 Carnelian，要求无闪烁、局部更新与 1 MiB 以内的二进制（检索摘要）。
- **人力。** 约 400 人（2023 年裁员报道的二手转述，未核对原文）；更替并不是因为人少。
- **对 kosmo 的教训。** 机制与策略的分界要早写、写准：方向 4 之后分界落在 kosmo 内部（可信核心与策略外壳）与 krepi 的设备服务之间，A2 的 (b) 使显示协议 v0、可信核心纯核心与桌面环境策略核心都在 0.1。只做产品需要的模型：kosmo 的显示模型是 2D 的矩形区域加受限画布，不预留 3D 场景图或自由摆放的窗口特效。一套栈，迁移加开关：主机上只有一套 UI 栈（见 [跨域共同的不变式](#跨域共同的不变式)），后端的替换（作业桩到 krepi 的服务、主机到设备）用开关与同一组集成测试兜底。先做产品界面，桌面兼容最后、可降级：设备首版的外壳只到第一屏（负责人已定，B50），Linux 兼容在 0.8 的最后一个检查点。系统级的小界面可以走窄路径，但不能成为第二个框架：负责人已定的分界中，krepi 0.3 阶段门之前唯一的例外是 krepi 的最小恢复客户端，`casxi-build@51cefbdc:plans/kosmo.md:32`「只显示预渲染位图与状态码」。

### Genode

- **概况。** 基于 capability 的组件化操作系统框架。GUI 从一个极小的可信服务 nitpicker 开始，用了将近十年才把窗口管理拆出来，再过四年才有面向日常使用的 Sculpt OS；2020 年又把显示与输入驱动和 GUI 服务之间的依赖方向整个倒过来。
- **先后。** 2005-12 nitpicker 在 ACSAC 发表，约 1,500 行（摘要）；2014-08 的 14.08 是“新的可扩展 GUI 架构”：nitpicker 只提供三种机制，窗口管理器是 nitpicker 接口的另一种实现，布局器与装饰器是两个沙箱组件，nitpicker 与窗口管理器各在 3,000 行以下（已核对）；2015 年 Norman Feske 把日常计算迁到 Genode，Linux 程序在 VirtualBox 里运行（检索摘要）；2018-02 的 Sculpt for Early Adopters 发布前已被整个团队当日常系统用了数月，核心功能之一是在运行中的系统里安装与部署软件（已核对）；2020-08 的 20.08 重写 GUI 栈：驱动成为 nitpicker 的客户端（Capture 与 Event 会话），服务名改为 Gui，像素格式改为 32 位（已核对）。
- **第一个可用版本。** 作为桌面的第一个可用版本可以算 2018-02 的 Sculpt EA：距 nitpicker 论文约 12 年，距 14.08 约 3.5 年。
- **重写。** 窗口管理从 GUI 服务里拆出，因为 GUI 服务器的处境与内核相似，要保持低复杂度；依赖方向反转，因为可信 GUI 服务不应依赖复杂且可能不可靠的驱动，而且驱动因此可以在运行时启动、终止与更新。两份研究对 20.08 时 nitpicker 的规模读数不同，见 [各研究之间的分歧](#各研究之间的分歧及其按方向-4-的读法)。
- **人力。** 未查到；一家小公司。
- **对 kosmo 的教训。** 可信的显示机制要小，策略放在它外面：按方向 4，nitpicker 对应 kosmo 显示服务器的可信核心，窗口管理器、布局器与装饰器对应窗口策略模块与外壳；kosmo 出错的部分不应能读到别的应用的像素或输入。kosmo 没有取 Genode 式的倒置：负责人已定设备服务式分界（A5 的 (a)），服务器持有 krepi 的显示与输入设备服务，驱动库不依赖 kosmo。“能重建”比“不出错”更现实：surface 丢失、服务器重启都是正常事件。先自用，再叫桌面：研究建议把“项目成员在设备上完成一组固定的日常任务”写成设备版的退出门之一，目标全集 0.5 的门没有这一项，可以在实例化时提出。软件的安装、授权与更新是桌面的核心功能（H12 在 0.5 与 0.8）。节奏：从可信 GUI 服务到可用桌面用了十几年、两次结构性改动，kosmo 的对策是锁定面与暂定标记，以及按触发建立的复核行（交付计划分配规则第 11 条）。

### Redox OS

- **概况。** 用 Rust 写的微内核操作系统；显示服务与窗口管理是 Orbital，客户端库是 orbclient；早期应用用自研工具包 OrbTk 写，2022 年 OrbTk 停止维护，转而采用 iced、Slint 等现成工具包，2024 年把文件管理器、编辑器与终端换成 COSMIC 的应用。
- **先后。** OrbTk 仓库 2015-12 建立，orbclient 2016-02；0.2 到 0.3 大规模重构为实体-组件-系统架构；2022-10 的 RustSec 公告把 orbtk 标为不再维护、替代品写 iced 与 slint（检索摘要）；README 写“OrbTk is Sunsetting”，原作者转向 iced，另一位维护者去做 Slint；2024-09 的 Redox 0.9.0 带 COSMIC 的文件管理器、编辑器与终端，桌面镜像仍是 Orbital 桌面。
- **第一个可用版本。** 2015–2016 年就有图形桌面与一批小应用；作为能用的桌面至今仍以开发与试用为主。
- **重写。** OrbTk 被弃，README 只写维护者转向别的项目；应用被 COSMIC 的应用取代，因为 libcosmic 与 iced 已支持 Redox；Orbital 留了下来，各工具包经 orbclient 或 winit 接上它。
- **人力。** OrbTk 有三位主要维护者；全项目的人数未查。
- **对 kosmo 的教训。** 自研的通用工具包是最容易半途而废的那一层：kosmo 自建框架的范围收在计算器工作站的需要上，控件按第一方应用的需要逐版加，并写明“换成现成库”的条件（Masonry 复核）。能活下来的是显示服务与客户端接口，不是工具包：kosmo 最值得早定、最不该返工的是显示协议与平台接口和显示列表，控件层以后即使换实现，应用与外壳的大部分代码也能保留。借用别人的应用生态要先有对口的框架或兼容层：kosmo 的路径是 0.8 的 Wayland 兼容服务。

### SerenityOS

- **概况。** Andreas Kling 2018 年开始的桌面操作系统，从内核到浏览器都自己写，奉行不收第三方代码的政策；三个月就开出图形界面。
- **先后。** 2018-10-10 的首个提交里就有一个跑在 SDL 上的 GUI 工具包；2019-01-10 第一次启动进入图形界面，最初的窗口服务器跑在内核里（作者自称“a monstrosity”）；2019 年一年里有了字体编辑器、文件管理器、绘图程序、IRC 客户端与浏览器；2020-12 以 GML 取代基于 JSON 的界面描述（检索摘要）；2021-07 改进 TrueType 渲染并把散在各处的设置合成一个应用；2024-06 浏览器 Ladybird 分出为独立项目。
- **重写。** 窗口服务器从内核搬到用户态；界面描述从 JSON 换成更适合手写的 GML，约在控件稳定两年之后；浏览器需要跨平台与第三方库，与政策冲突，于是分出。
- **人力。** 一人起步，第三年有 500 名 GitHub 贡献者。
- **对 kosmo 的教训。** 先在主机上写工具包，平台层薄，搬家只用几个月：kosmo 0.1–0.3 在主机上，框架的平台接口在 0.1 冻结 trait 清单。不要为了快而绕过系统接口：kosmo 在设备上只经 krepi 的设备服务与共享缓冲，应用只经 kosmo 的显示协议，不直接写帧缓冲，哪怕演示更快。应用驱动工具包，界面描述语言最后加。单人主导加单仓是速度的来源，政策过严是离散的来源：kosmo 1 条线、单仓可拆（A9 的 (a)），依赖政策允许 crates.io 上精确锁定的包，不必走“不收第三方代码”的极端。

### Haiku

- **概况。** BeOS 的开源重新实现，R1 的目标是与 BeOS 5 在源码与二进制两级兼容；显示与窗口服务 app_server 从零重写，以 BeOS 的公开 API 为固定目标。
- **先后。** 2001 年起步；2005 年绘制后端 Painter 建在 AGG 上（检索摘要），窗口管理组件完成；窗口与视图的管理重设计为只对窗口原子地计算裁剪、视图的裁剪在各窗口线程中按需计算；2009 alpha 1；2011 年的设计文章写明所有 Painter 画进同一个系统内存中的后备缓冲，改成逐窗口合成是结构性改动；2018 beta 1；2022-12 的 beta 4 以每个应用进程内一个 Wayland 服务端的方式让 GTK3 程序运行（检索摘要）。
- **第一个可用版本。** app_server 约 4 年完成；整个系统 8 年到 alpha、17 年到 beta 1。有固定的目标 API，核心的重写有明确的终点，长尾在驱动、应用与打磨。
- **重写。** 统一的图层树“没有很好地反映需求”，改为窗口与视图分开的模型；合成至今是结构性议题。
- **人力。** 志愿者社区加非营利的 Haiku, Inc.，人数未查到。
- **对 kosmo 的教训。** 有固定目标规格时，重写的核心能按期完成：kosmo 没有外部规格可抄，但应用平台设计已写下视图、焦点、命令与数据流的规则（本文 [跨域共同的不变式](#跨域共同的不变式)），每版的门可以对照它们。“每个区域一块缓冲、由系统合成”要在第一天决定：kosmo 客户端自绘进 surface，由显示服务器合成；框架内部同样按“区域各自绘制到自己的目标、外壳只决定布局”设计。裁剪与线程模型影响多核收益：krepi 0.3 要测四核满载下真实 GUI 的尾延迟，kosmo 的渲染不应依赖一个全局锁串行所有区域；显示服务器至少到 R04 用单线程事件循环加优先队列与分片合成（负责人已定，B30）。外来工具包的程序可以“各带一个服务端”接入：这正是 kosmo 兼容服务的形状，`koine@036c1059:plans/kosmo.md:20`「每个 Linux 应用（或安全上下文）一个实例，是 kosmo 显示协议的普通客户端，不进可信核心」。

### NumWorks

- **概况。** 2017 年上市的图形计算器，固件 Epsilon 在 GitHub 公开（许可见上表）；屏幕 320×240，只有按键，RAM 256 KB。Epsilon 由 Ion（硬件抽象）、Kandinsky（绘图）、Poincaré（解析、排版、化简与近似）、Escher（GUI 工具包）与覆盖高中课程的 11 个应用组成。
- **先后（GitHub API 读数）。** 2015-05 最早的提交是 Flash 构建与 SPI；2015-09 有了 Ion 的模拟器、一个演示应用与 Poincaré 的解析和近似；2015-09-21 前后有了“Proper layout engine”与分式布局，距首个提交约 4.5 个月，早于 GUI 工具包；2016-04-12“Escher: Adding a GUI toolkit”入库；2017-08 仓库公开、产品上市；2022-06 数学引擎的新实现开始，2024-12 至 2025-01 并入主线、专用 CI 撤销。
- **框架与应用的分层。** Escher 的约百个头文件显示它是按计算器裁剪的 UIKit 式结构（响应者、运行循环、视图控制器、可选表格及其数据源、文本框、工具箱、剪贴板、定时器），另有数学专用的 `layout_field.h`；`Escher::LayoutField` 持有 Poincaré 的布局与光标，即框架依赖数学模型，排版树与光标属于数学库。项目不用 `malloc`，用静态分配加一个可重定位、带垃圾回收的表达式节点池；同一套代码可以编译成电脑上的独立程序。研究只读了头文件名与 `layout_field.h`，没有读实现。
- **第一个可用版本。** 第一个提交到产品约 27 个月，GUI 工具包在产品前 16 个月入库；首版是一组固定的课程应用加 Python 的预发布版本。
- **重写。** 数学引擎在产品仓库里与旧实现并行重写约两年半，单独跑 CI，最后并入；公开文档没有写原因。2021 年为考试安全收紧了开放程度。
- **人力。** 公司规模未查到；代理指标是 GitHub 贡献者接口列出的 61 个账号，其中 10 个各有 1,000 次以上提交（2026-11-08 读数）。
- **对 kosmo 的教训。** 数学排版核心可以、也应该先于通用控件长出来，工具包在应用的需要清楚之后抽出：kosmo 0.1 从编辑结构与一行公式转换（E01–E08）和框架上的一行计算器（U01）开始，框架随第一个消费者长出来。框架依赖数学模型，而不是反过来：kosmo 的数学编辑模型与排版是位于控件层之下的 kosmo 自己的库，数学控件是框架组件，各应用组合它们；与 kalyx 的转换只在同仓的适配层 crate（负责人已定，B42）。按产品裁剪的自研框架可以成功，风险主要在“范围变宽”。单线做不了并行重写：kosmo 只有 1 条线，编辑结构与排版树从 0.1 起就按 kalyx 0.7 的结构化输入输出设计（E01、E11、Y02），而不是指望以后并行重写。考试与受限模式会改变平台的开放程度：第三方应用在受限模式下怎样呈现、能否被停用，是桌面环境与 SDK 一起考虑的界面问题（H10、W16、J 域）。

### Slint 与 Flutter 的嵌入接口

- **Slint。** 2020 年春开始，2022-03 移植到 RP2040（264 KB RAM、320×240 的 SPI 屏），2022-09 的 0.3 加入面向微控制器的平台接口与软件渲染器，2023-04 的 1.0 是“三年、50 名贡献者”的结果并承诺 1.x 向后兼容（均已核对）。平台特质只要求创建窗口适配器与提供两帧之间的时间；事件循环可以写成超级循环；`render()` 画整帧，`render_by_line()` 逐行画、只需一行像素的内存；在 Pico 上整场景渲染中经 SPI 送像素（111 ms）多于绘制（59 ms），局部更新是主要优化。许可见上表。
- **Flutter 的嵌入接口。** 引擎与窗口工具包无关，对外是一个没有平台依赖、自称稳定 ABI 的 C 头文件，以版本号与各结构的 `struct_size` 字段演进，渲染器类型含软件渲染，嵌入方提供平台消息、垂直同步与任务运行器的回调（已核对）；Flutter 团队不支持自定义构建，称其不是长期可持续的配置（已核对）；社区的 flutter-pi 不经 X11 或 Wayland、直接走 KMS/DRM，需要硬件 3D 加速（检索摘要）。
- **对 kosmo 的教训。** 平台接口的最小集是“surface、时间、事件”，时间由平台注入，与 kosmo 的注入时钟一致。瓶颈常在像素传输而不在绘制：若产品屏经 SPI 一类低带宽接口连接，逐行渲染与局部更新就是硬需求，所以渲染与合成接口同时允许整帧与按更新区域提交，并测量输入到屏上的端到端时延（G01、S07、Z13；产品屏的选型在 kyma，锚 HW）。稳定承诺来得晚：一家公司、50 名贡献者、三年，kosmo 不在 krepi 0.4 的 ABI/SDK v1 之前对第三方承诺任何控件 API（B11）。“稳定的嵌入接口加演进的框架”是一种可行的分层：平台后端接口与应用模型先冻结，框架内部可以自由改。第三方框架的自定义后端，长期维护落在自己身上，这是不以现有框架为基座的又一个理由。GPU 路径依赖驱动：krepi 近期没有 GPU 驱动，依赖 GPU 的框架都不可行，G03 的 GPU 判断在 1.0 之后。

### Android、Druid 到 Xilem、TI-Nspire 与 Casio ClassPad

- **Android 的 View 系统。** 1.0（2008）用 CPU 绘制（日期为常识，未在线核对）；3.0 为平板加入面向硬件加速的 2D 管线，4.0 起对所有应用默认开启；官方的兼容表显示部分绘制操作到 API 18、23、28、29 才在硬件路径上支持，硬件管线起初只为不缩放的绘制而建（已核对）；2021 年 Jetpack Compose 1.0 作为新的原生界面工具包发布，强调与现有 View 的互操作（检索摘要）。教训：GPU 迁移是多年的事，并且会破坏自定义绘制，软件渲染器应一直作为测试的参照实现，两条路径对同一显示列表比对；应用模型比控件工具包长寿，所以稳定承诺分两层，应用模型与平台后端接口先稳定，控件与布局 API 后稳定（B11）。
- **Druid 到 Xilem。** Druid 仓库建于 2018-11；2022-05 Raph Levien 发表 Xilem 架构；2024-01 的路线图写“Xilem has been perma-experimental since May 2022”，Druid 的主要维护者转去 Xilem 后几乎停止贡献，而 Xilem 仍未追平 Druid，短期重点是 AccessKit（“table stakes, by now”）、以 Taffy 为基础的布局与文档（已核对）；2025-03 的事后总结写一名受资助工程师做一年的计划“wildly optimistic”，大部分时间花在 Masonry 的内部重做（控件存进 arena）（已核对）。教训：继任者没顶上之前，不要放下前任，kosmo 1 条线的任何“重写某一层”都要在旧层仍可用时逐步替换；架构工作的时间不能按冲刺排，kosmo 的框架任务以“某个使用者能完成什么”为判据（共用判据 UC），而不是“某层架构完成”。
- **TI-Nspire 与 Casio ClassPad。** TI-Nspire 的文档由问题组成、问题含页，变量在同一问题内跨应用共享、问题之间隔离；自 OS 3.0 起第三方以 Lua 脚本扩展，以事件回调与 `platform.window:invalidate()` 触发重画（均为检索摘要）。ClassPad 的 eActivity 把文字行、计算行与可以收起和展开的“应用条带”放进同一份文档（检索摘要）。教训：文档与区域的宿主是平台级的，不是某个应用的，`casxi-build@51cefbdc:docs/architecture/application-platform.md:103`「普通变量在同一问题内跨应用共享；问题之间隔离，跨文档复用走显式库导入。」与 TI-Nspire 同构，kosmo 框架提供区域宿主与区域协议（W11、W12），文档服务保存内容（N 域）；第三方扩展可以长期只是一个受限画布加事件回调，CAP-14 的小组件对应这种形态（C13、U15–U18）。

### 跨案例的规律

1. **使用者驱动。** 能按期交付的项目，每一层都由一个当时就要用它的应用拉动；只为架构而做架构的项目长期停在实验状态（Xilem）或中途被弃（OrbTk、Druid）。
2. **软件渲染先行，并长期保留。** 没有一个案例先上 GPU 再补软件路径；有 GPU 路径的项目（Android、iced、Carnelian）也保留软件路径作回退或参照。
3. **平台层薄、有版本。** 成功移植的都有一个窄的平台接口：Ion、Slint 的平台特质、Flutter 的嵌入头文件、orbclient。
4. **可信机制小，策略在外。** Genode 最彻底，Fuchsia 走了三轮才写清。
5. **一套栈。** 外壳、系统界面与应用用同一框架（COSMIC、SerenityOS）；多栈并行是 Fuchsia 主动消除的成本。
6. **晚承诺、分层承诺。** 第一个稳定承诺往往在三年以上之后；先稳定的是嵌入或平台接口，后稳定的是控件与应用模型之上的 API。
7. **文字与无障碍是一等工作量**，常常是别人项目的副产品（cosmic-text、AccessKit）。
8. **兼容最后、可降级。** 兼容外部程序的桥接是最先被放弃（Fuchsia）、最晚做成（Haiku 的 Wayland 层在 beta 4）的部分。
9. **自建的成败取决于范围与主导者。** 窄范围加强主导者成功（NumWorks、SerenityOS、按 BeOS API 重写的 Haiku）；宽范围加志愿者流动失败（OrbTk、Druid）。
10. **结构性重写不可避免，但要串行、可回退。** Genode 的依赖反转、Haiku 的裁剪重设计、NumWorks 的数学引擎重写都在旧实现仍可用时进行，并有自己的测试门。

时间尺度供规模校准：COSMIC 从 libcosmic 首个提交到 Alpha 1 约 33 个月、到 Epoch 1 再约 16 个月；Genode 从 nitpicker 到 Sculpt 13 年；Haiku 8 年到 alpha、17 年到 beta 1；NumWorks 约 27 个月到产品；Slint 三年、50 人到 1.0；Fuchsia 的通用外壳在约 400 人的团队里仍被废弃（团队规模为二手转述）。kosmo 到 1.0 的估计是约 189 个任务、PR 上限约 462（目标全集的推断），由 1 条线执行，每版主题窄、每版有可见的使用者。

### 对 kosmo 分阶段的教训

研究据案例给出过一个 8 版的分阶段读法（0.1 框架地基与一行输入，0.2 数学组件与复合区域，0.3 krepi 后端与第一屏外壳，0.4 桌面环境，0.5 终端与代码视图，0.6 SDK 的分层承诺与第一方应用，0.7 结构化数学与视图族，1.0 联合验收与外部程序进桌面）。负责人取了结构甲 9 版（A1 的 (a)）与 A2 的 (b)；下表写每条教训在采用的结构中的落点，以及与研究读法的差别。

| 教训 | 案例 | 采用的结构中的落点 | 与研究读法的差别 |
| --- | --- | --- | --- |
| 每版有具名的使用者，框架只做使用者用到的部分 | NumWorks、SerenityOS、COSMIC；反例 Xilem、OrbTk | 交付计划分配规则第 4 条“地基贴近调用者”与第 10 条“纵切片”（后者设计定，随 ADR-0033 审阅）；共用判据 UC；0.1 的第一个消费者是框架上的一行计算器（U01） | 一致 |
| 软件渲染先行，并长期保留 | Android、iced、Slint、Haiku、Carnelian | G02 的 CPU 光栅在 0.1；`casxi-build@51cefbdc:plans/kosmo-target-scope.md:685`「渲染路径的 kosmo 一侧是客户端 CPU 软件渲染……GPU 路径到 1.0 之后再判断」 | 一致 |
| 主机先行、平台层薄、尽早上设备 | SerenityOS、NumWorks、Slint、Flutter | 0.1–0.3 是主机期，框架的平台接口在 0.1 冻结 trait 清单；设备首版是 0.4，与 krepi 0.2 配对（锚 P2、锚 R04） | 研究把设备首版放在第三版；采用的结构多一个主机版，因为 A2 的 (b) 把显示栈主体前移进 0.1，0.2 承接显示栈的其余部分与框架交互扩展，0.3 是数学组件 |
| 机制与策略的分界早写、写准 | Genode、Fuchsia | 显示协议 v0（暂定）、可信核心纯核心与桌面环境策略核心在 0.1（A2 的 (b)）；分界、协议路线与停止键路径已由 casxi-build PR #263 登记为 krepi 任务的已定输入（A13 的 (a)）；GUI 威胁模型 ADR 在 0.2（B54） | 研究写于方向 4 之前，把分界放在 kosmo 外壳与 krepi 显示服务之间；按方向 4 改读为 kosmo 内部与 krepi 设备服务之间 |
| 一套栈 | Fuchsia、COSMIC、SerenityOS | 主机上只有一套 UI 栈，主机窗口只经嵌套服务器出现；外壳与系统应用用公开框架写（B48） | 研究的 0.1 只有无头与行模式终端两个主机后端，采用的 0.1 另有显示服务器客户端后端与嵌套服务器，主机窗口库进放行表（A2 的 (b)） |
| 晚承诺、分层承诺 | Slint、Flutter、Android | 平台后端接口与应用模型随 krepi 0.4 冻结为 v1，组件、布局与主题的 API 到 1.0（B11）；SDK 第一层与首次发布在编程与证明版（J01、J02），每次发布由负责人授权 | 研究把 SDK 的分层承诺单列一版；采用的结构并入编程与证明版 |
| 文字与无障碍是一等工作量 | COSMIC、SerenityOS、Xilem | 文字栈、两款固定字体与无障碍栈在 0.1 的框架设计 ADR 中选（借用成熟 crate）；无障碍树（W08）在 0.1，1.0 有外观与无障碍基线；朗读与中文输入法不在 1.0（B59） | 一致 |
| 兼容最后、可降级 | Fuchsia、Haiku、Genode | 0.8 先交开放平台（`v0.8.0-dev.1`），Linux 兼容在 `v0.8.0`，失败时可以降级而不拖住其余内容；Qt、GTK 不再作原生移植目标（A10 的 (a)） | 研究把外部程序进桌面放在 1.0；采用的结构放在 0.8，1.0 只定版 |
| 自建的范围要窄，换成现成库的条件写明 | NumWorks、SerenityOS、Haiku；反例 OrbTk、Druid | 在基础构件 crate 上自建（A3 的 (a)），Masonry 发布带 CPU 渲染的版本时复核控件层；控件层与平台接口、显示列表之间的边界保持干净 | 研究的推荐（自建应用模型与组件，中层与叶子用独立 crate 组装）与 A3 的 (a) 同形 |
| 结构性改动串行、可回退 | Genode 20.08、Haiku、NumWorks、COSMIC 的改基 | 锁定面与暂定标记（交付计划的护栏一节，设计定，随 ADR-0033 审阅）；分配规则第 11 条的复核行；显示协议 v0 暂定、到锚 T04 复核 | 研究建议每版门都设架构复核点；采用的规则改为按触发建复核行，不预建 |
| 外部前提齐了才实例化，单线不空等 | 单线约束本身 | 分配规则第 1 条“按外部锚点切”、第 8 条“主机期的余量与设备版优先”、第 12 条“等锚点的队尾任务” | 一致；研究的“krepi 0.2 迟到时插入一个主机版本”成为第 8 条 |
| 先做产品界面，再叫桌面 | Fuchsia 的 Nest Hub、Genode 的自用阶段、COSMIC 的 alpha 门 | 设备首版的外壳只到第一屏（B50）；设备管理与受限模式界面在 0.5，赶上 krepi 0.3 对 CAP-18、CAP-19 的验收 | 研究另建议以“项目成员在设备上完成一组日常任务”作门的一项，目标全集的门没有这一项 |

### 要避免的做法

研究从案例中整理出下列要避免的做法，各域文档的“风险”一项按需引用：

- **过早定 API**（Fuchsia 的 Gfx 与 Modular）：0.x 期间框架 API 不对第三方承诺，显示协议 v0 标为暂定。
- **过早追求通用性**（OrbTk、Druid 的通用工具包野心，Gfx 的 3D 模型）：每个控件写明使用者；研究建议的“不做”包括触摸手势、自由摆放的窗口、3D 场景图与 0.x 早期的界面描述语言；1.0 的原生应用只用按键（B55）。
- **平行的 UI 栈**（Fuchsia RFC-0166）：无头、嵌套与设备共用视图模型；后端迁移加开关与同一组集成测试。
- **外壳反复更替**（Fuchsia 的 Armadillo、Ermine 到 workstation）：外壳用同一框架，先做产品形态。
- **低估文字、输入法与无障碍**（cosmic-text，SerenityOS 第三年才有 TrueType，Xilem 的“剃牦牛”）：0.1 借用文字栈，中文输入法引擎在 1.0 之后。
- **计划过于乐观**（Xilem 的一年计划，COSMIC alpha 三次改期）：用案例的时间尺度校准规模；版本内 PR 数超出实例化预算 1.5 倍即做计划变更。
- **软分叉与 git 依赖**（COSMIC 钉住 iced 分叉与 smithay 的提交）：kosmo 的依赖规则禁止；选型时把“不能打补丁”计入成本。
- **许可不合**（Slint 的免版税许可不含嵌入式，libcosmic 的 MPL-2.0）：代码依赖限放行集合，字体限不改动的 OFL 字体。
- **可信路径依赖不可靠的组件**（Genode 20.08 之前）：surface 可重建，外壳可重启，紧急停止在 kosmo 之下（A8 的 (c)）。
- **为演示绕过系统接口**（SerenityOS 最初把窗口服务器放进内核）：设备上只经 krepi 的设备服务，不直接写帧缓冲。
- **NIH 过度**（SerenityOS 的政策使浏览器分出）：允许 crates.io 上精确锁定的叶子 crate，经放行表登记。
- **只在预览里好用**：预览只替换平台适配，设备结果由 krepi 的收据证明。
- **单线并行重写**（NumWorks 的数学引擎重写用了两年半与独立 CI）：结构性改动串行进行，早期就把编辑结构与排版树设计成能承受结构化输入输出。

## 各研究之间的分歧及其按方向 4 的读法

研究分两批写成：一批写于方向 4 之前（桌面环境、职责划分与计划影响、应用模型与第一方应用、GUI 平台与外壳、GUI 框架，以及上一节的案例研究），一批写于方向 4 与方向 5 之后（显示协议与显示服务器、兼容与可信验证、crate 布局）。前一批推荐“krepi 显示服务合成、按焦点代次投递，kosmo 外壳持窗口策略”，后一批推荐“显示服务器归 kosmo”。负责人 2026-11-08 已定（方向 4）：kosmo 承接 Linux 中显示协议与显示服务器、GUI 工具包、桌面环境三层的功能，为 krepi 提供显示交互相关的功能和开发框架。读法只是把方向 4 落到各条，不是新的决定；前一批中“机制与策略分开”的论证并不作废，而是落到 kosmo 内部：显示服务器分成可信核心与策略外壳。各域文档引用前一批研究的结论时按下表改读。

| 题目 | 研究之间的分歧 | 按方向 4（或后来的回答）的读法 | 现状 |
| --- | --- | --- | --- |
| 合成、输入投递与焦点代次归谁 | 前一批：krepi 的显示与输入服务合成全部 surface、按焦点代次投递、持保留键与系统层裁剪，kosmo 外壳持窗口管理 capability；后一批：都在 kosmo 显示服务器 | 合成、按焦点代次投递、系统层裁剪与可信层在 kosmo 显示服务器（S05、S07、K04、S15）；“窗口管理 capability”成为外壳与服务器之间的特权协议（S16）；krepi 提供显示设备服务与输入设备服务（IF-24） | 负责人已定（方向 4、A5 的 (a)），已由 casxi-build PR #263 登记为 krepi 任务的已定输入 |
| 显示协议由谁规定 | 前一批：GUI 桥接（IF-13）的系统层由 krepi 规定、kosmo 实现客户端；后一批：kosmo 规定协议并实现服务端 | 显示协议由 kosmo 规定（IF-23，S01），krepi 规定设备服务、共享缓冲与 IPC、应用登记与 supervisor 端点；IF-13 停用、编号保留 | 负责人已定（A4 的 (c)：自有协议加 Wayland 对照表；B26） |
| 框架怎样取得 surface 与事件 | 前一批：框架经 krepi 的 GUI 桥接取得，krepi 后端的归属待定 | 框架经 kosmo 协议连接 kosmo 显示服务器（I05）；krepi 一侧只剩服务器的设备端口与客户端的传输端口（I08、I09） | 负责人已定（B25）：kosmo 定义端口，krepi 的集成入口实现 |
| 驱动与服务器的分界 | 后一批之内：设备服务式（类 KMS 与 evdev）、Genode 式倒置（驱动成为服务器的客户端）与 fbdev 式子集三种；倒置与仓库的依赖规则冲突 | 取设备服务式；krepi 0.2 先做其子集；模式设置与扫描输出的执行在 krepi 驱动，选模式、旋转与亮度的策略在 kosmo | 负责人已定（A5 的 (a)），四条已定输入以 krepi 的 [随 kosmo 显示栈定位的计划变更](../../plans/krepi-id-migration.md#随-kosmo-显示栈定位的计划变更2026-11-09) 为准 |
| 停止键的路径 | 显示服务器研究推荐短按经服务器、保留键长按经 krepi 驱动；兼容与可信验证研究与 GUI 平台研究推荐只经 krepi 驱动、kosmo 正常时只显示状态；桌面环境研究的三级停止（短按取消、长按紧急停止、更长按重启外壳）是前者的细化 | 两条路径兼有：短按的即时反馈与只取消焦点内的作业是它胜出的理由 | 负责人已定（A8 的 (c)）；长按时长与紧急动作在测量之前由负责人定 |
| 可信标示的通道 | 前一批：画在 krepi 显示服务的保留层 | 只剩三种形态：kosmo 可信核心绘制的屏幕保留区附 krepi 的策略摘要短码；另加 krepi 驱动的硬件指示灯；krepi 显示驱动以独立硬件平面合成保留区（产品屏走单平面接口时做不到） | 负责人已定（A6 子项 (iii) 的 (a)）：屏幕保留区加短码 |
| 焦点代次由谁给出 | GUI 工程与验证研究（写于方向 4 之前）：焦点代次由 krepi 给出，kosmo 不另加一层 | 服务器一级的焦点代次是 kosmo 可信核心的义务（K04）；它对客户端一侧的建议（纯核心加外壳、A1）不变 | 随方向 4；等级见下一行 |
| 可信核心的等级与 V 主线 | GUI 工程与验证研究：不设 V 主线，到设备与文档集成版按触发条件复核（前提已被方向 4 改变）；显示服务器研究与兼容与可信验证研究：kosmo 自建 Lean 工程，在与 krepi 0.3 配对的版本把状态机做到 A2 | 前者的推荐对客户端协议核心仍成立，对服务器的可信核心不再成立 | 负责人已定（A6 的 (a)）：四个状态机 A2 在 0.5，截屏授权在 0.8；V 主线照抄与 V00 在 0.4 |
| Linux 桌面程序的显示兼容归谁 | 前一批：归 krepi 的 Linux 兼容层；后一批：归 kosmo | 显示兼容归 kosmo（J07–J13，类比 XWayland），Linux ABI 的机制（AF_UNIX 与描述符传递、共享内存、epoll 等）仍归 krepi 0.5「Linux 兼容」 | 负责人已定（方向 4、A10 的 (a)）；兼容服务在另立的兼容与移植仓库，任务编为 kosmo 当时版本的任务（设计 Q3 的 (a)） |
| Qt、GTK 的原生移植 | 一份研究把它留作 krepi 在移植仓库中的目标；职责划分研究推荐不再作原生移植目标 | kosmo 成为框架之后，成熟框架的程序经兼容服务以未修改的二进制运行 | 负责人已定（A10 的 (a)），ADR-0033 修订 ADR-0007 决策 5 的读法；Qt QPA 视需求在 1.0 之后 |
| 一页多应用的组合方式 | 职责划分研究初稿推荐同进程宿主，核对应用模型研究与 GUI 平台研究后改为跨进程区域；候选另有宿主嵌套视口 | 每个区域是提供方应用自己的 surface，由桌面环境平铺；同进程只用在单个应用内部 | 负责人已定（B45）；跨进程区域在 0.5，嵌入插槽（S06）只在组合方式改为嵌入时需要 |
| 依赖规则 | 写于方向 5 之前的研究引用“不用 git 与 path 依赖” | 工作区成员之间可以用 path 依赖；外部依赖只用 crates.io 上精确锁定的包，不用 git 依赖，不依赖 krepi 的 crate | 负责人已定（方向 5），`koine@036c1059:plans/kosmo.md:35` 已按此改写 |
| 兼容服务的位置 | crate 布局研究：第四个产品工作区、另立仓库或并入框架工作区三个候选；分层综合的原稿推荐第四个工作区并“到拆仓触发时复核”，后改正为另立仓库，因为兼容服务入库时触发即成立 | 首次入库即在另立的兼容与移植仓库 | 负责人已定（A10 子项 (i) 的 (b)）；任务的编号与执行按设计 Q3 的 (a)，仓库在 0.8 实例化时由该版的 ADR 建立 |
| 框架路线 | GUI 框架研究推荐在基础构件上自建；案例研究推荐自建应用模型与组件、中层与叶子用独立 crate 组装；GUI 平台研究比较过含 Slint 在内的现成工具包，Slint 被许可挡住 | 三者的推荐同形 | 负责人已定（A3 的 (a)），复核条件是 Masonry 发布带 CPU 渲染的版本 |
| 第一方应用的仓库与取用方式 | 一份研究推荐 kamp、kyklo、krino 以 submodule 锁定 kosmo 的标签（不需要发布授权）；另几份推荐经 crates.io 发布 | 框架、桌面环境与核心第一方应用在 kosmo；kamp、kyklo、krino 留在各自仓库 | 负责人已定（A9 的 (a)）：经 crates.io 取用，首次发布随 SDK 第一层、每次由负责人授权 |
| 版本骨架 | 案例研究与跨项目时间线研究各给出混合式骨架，版本结构研究给出结构甲、乙、丙 | 采用结构甲 9 版；0.1 的范围按 A2 的 (b) 扩大，结构甲原 0.2 的一部分前移 | 负责人已定（A1 的 (a)、A2 的 (b)），OD-U03 由 ADR-0033 结案 |
| 框架构件的叫法 | crate 布局研究用 `kosmo-widgets`、`kosmo-math-widgets`；职责划分研究建议中文叫控件、英文不叫 widgets | crate 名同样不用 widgets（暂名 `kosmo-controls`、`kosmo-math-controls`） | 负责人已定（B71），见 kosmo 交付计划的 [用语](../../plans/kosmo.md#用语) |
| Genode 20.08 时 nitpicker 的规模 | 案例研究读作“约 3,000 行”，显示服务器研究读作“约 11,000 行”，两者都注明已核对 20.08 的发布说明 | 不影响任何结论（两者都远小于所比较的 12 万行以上的 Intel 帧缓冲驱动） | 未再核对；引用时写“数千行到一万行量级” |
| NumWorks Epsilon 早期的许可 | 案例研究引 LWN 2017 年的报道写 CC BY-NC-ND；编辑结构研究读 `version-15` 分支的 README 写 CC BY-NC-SA 4.0；排版研究称早期许可的说法为二手资料 | 结论相同：都与 MIT 不相容，只能参考设计 | 何时改变未核实 |

另有三处研究自己标明的读法差别，各域文档已经照此写：案例研究写的“krepi 的显示与输入服务对应 nitpicker”按方向 4 读作“kosmo 显示服务器的可信核心对应 nitpicker”；帧时钟的输入在研究原文中写作“krepi 的帧事件”，按方向 4 读作 kosmo 显示服务器的帧事件（B51）；设置的服务落点在研究原文中是“当时归 krepi 的输入服务”，按方向 4 读作输入类设置的权威在 kosmo 显示服务器（B56）。

## 参考文献

**机制与策略分离、可信路径与最小可信基**

- Jochen Liedtke, "On µ-Kernel Construction", SOSP 1995, DOI 10.1145/224056.224075, <https://cgi.cse.unsw.edu.au/~cs9242/22/papers/Liedtke_95.pdf>（检索摘要，原文未逐字核对）。
- Norman Feske, Christian Helmuth, "A Nitpicker's guide to a minimal-complexity secure GUI", ACSAC 2005, <https://acsac.org/2005/abstracts/54.html>（摘要已核对，全文未读）。
- Genode Labs, "Release notes for the Genode OS Framework 14.08", 2014, <https://genode.org/documentation/release-notes/14.08>（已核对）。
- Genode Labs, "Release notes for the Genode OS Framework 20.08", 2020, <https://genode.org/documentation/release-notes/20.08>（已核对）。
- Fuchsia, "RFC-0189: Window Management", <https://fuchsia.googlesource.com/fuchsia/+/HEAD/docs/contribute/governance/rfcs/0189_window_management.md>（已核对，日期未显示）。
- BlackBerry QNX, "Screen context types"（QNX SDP 8.0）, <https://www.qnx.com/developers/docs/8.0/com.qnx.doc.screen/topic/group__screen__contexts_1Screen_Context_Types.html>（已核对）。
- U.S. Department of Defense, "Trusted Computer System Evaluation Criteria"（DoD 5200.28-STD）, 1985, 术语表“Trusted Path”, <https://discmaster.textfiles.com/view/12178/Forum_of_Incident_Response_and_Security_Teams_FIRST_October_1994.iso/papers/criteria/tcsec.txt>（已核对，非官方文本副本）。
- Jonathan S. Shapiro, John Vanderburgh, Eric Northup, David Chizmadia, "Design of the EROS Trusted Window System", USENIX Security 2004, <https://www.usenix.org/legacy/event/sec04/tech/shapiro.html>（摘要已核对）。
- Qubes OS, "QSB-39", 2018, <https://www.qubes-os.org/news/2018/05/08/qsb-39/>；Qubes GUI 虚拟化文档（镜像）, <https://qubes-doc-rst.readthedocs.io/en/latest/developer/system/gui.html>（检索摘要）。
- Microsoft, "Initializing Winlogon", <https://learn.microsoft.com/windows/win32/secauthn/initializing-winlogon>（检索摘要）。

**保留式与声明式界面**

- Evan Czaplicki 等, "The Elm Architecture"（Elm guide）, <https://guide.elm-lang.org/architecture/>（已核对）。
- Meta（React 团队）, "Reconciliation"（旧版文档）, <https://legacy.reactjs.org/docs/reconciliation.html>（已核对）。
- Flutter 团队, "Inside Flutter", <https://docs.flutter.dev/resources/inside-flutter>（已核对）。
- Raph Levien, "Xilem: an architecture for UI in Rust", 2022, <https://raphlinus.github.io/rust/gui/2022/05/07/ui-architecture.html>（框架核心研究记为已核对，案例研究记为检索摘要）。
- Google（Android Developers）, "Jetpack Compose architectural layering", <https://developer.android.com/develop/ui/compose/layering>（已核对）。

**版本化结果**

- Microsoft, "Language Server Protocol Specification 3.17", 2022, <https://microsoft.github.io/language-server-protocol/specifications/lsp/3.17/specification/>（已核对：文档版本、`ContentModified`、`RequestCancelled`）。
- Project Jupyter, "Messaging in Jupyter", <https://jupyter-client.readthedocs.io/en/latest/messaging.html>（已核对）。
- Fons van der Plas 等, Pluto.jl README, <https://github.com/fonsp/Pluto.jl>（已核对：反应式重跑）。

**依赖倒置与平台端口**

- Alistair Cockburn, “端口与适配器”（六边形架构）, 2005（研究时未核对出处）。
- Slint, "Porting Slint to a Microcontroller"（文档）, <https://docs.slint.dev/latest/docs/rust/slint/docs/mcu/>（已核对）。
- Flutter 团队, "Custom Flutter Engine Embedders", <https://github.com/flutter/flutter/blob/main/docs/engine/Custom-Flutter-Engine-Embedders.md>（已核对）；`embedder.h`, <https://raw.githubusercontent.com/flutter/flutter/master/engine/src/flutter/shell/platform/embedder/embedder.h>（已核对，2026-11-08 读取）。
- NumWorks, Epsilon 文档（`epsilon/docs/README.md`）, <https://github.com/numworks/epsilon/tree/master/epsilon/docs>（已核对）。

**共同先例与许可**

- NumWorks, Epsilon 仓库：master 的 README（“All rights reserved”）与 `version-15` 的 README（CC BY-NC-SA 4.0）, <https://github.com/numworks/epsilon>（已核对，2026-11-08 读取）。
- Tom Yates, "The NumWorks graphing calculator"（LWN.net）, 2017, <https://lwn.net/Articles/734766/>（已核对）。
- Léo Solé, "Secure software for exams"（NumWorks 博客）, 2021, <https://www.numworks.com/blog/secure-software-for-exams/>（已核对）。
- MathQuill, <https://github.com/mathquill/mathquill>（已核对：README 的许可与源码注释）。
- MathLive、KaTeX、MathJax、Typst 的仓库与文档（研究时已核对许可；地址见 E 域与 Y 域的参考文献）。
- SixtyFPS GmbH（Slint）, "Terms and Conditions", <https://slint.dev/terms-and-conditions>；"Slint Royalty-free Desktop, Mobile, and Web Applications License v2.0", <https://github.com/slint-ui/slint/blob/master/LICENSES/LicenseRef-Slint-Royalty-free-2.0.md>（均已核对）。
- Free Software Foundation, "GNU General Public License, version 3", 2007, <https://www.gnu.org/licenses/gpl-3.0.en.html>（已核对第 6 节）。
- pop-os, libcosmic README, <https://github.com/pop-os/libcosmic>（已核对）。
- GitHub API 的仓库元数据与 GitHub 识别的许可（iced、xilem、druid、masonry、slint、egui、vello、parley、tiny-skia、smithay、orbtk、orbclient、serenity、haiku、epsilon、flutter-pi）, `gh api repos/<owner>/<repo>`（2026-11-08 读数）。
- SIL International, "SIL Open Font License 1.1" 与 OFL-FAQ（研究时已核对；字体的逐项许可见 Y 域与 G 域的参考文献）。

**分阶段的案例**

- COSMIC：Joe Brockmeier, "Going boldly into the COSMIC desktop environment"（LWN.net）, 2025, <https://lwn.net/Articles/1050268/>（已核对）；System76, "COSMIC: The Road to Alpha", 2024, <https://system76.com/blog/post/cosmic-the-road-to-alpha/>（已核对）；System76, "COSMIC: More Alpha, More Fun!", 2024, <https://system76.com/blog/post/cosmic-more-alpha-more-fun>（已核对）；System76, "COSMIC DE: Tiling redesign and libcosmic rebasing", 2023, <https://system76.com/blog/post/cosmic-de-tiling-redesign-and-libcosmic-rebasing>（已核对）；Carl Richell, "Pop!_OS 24.04 LTS Released: A Letter From Our Founder", 2025, <https://system76.com/blog/post/pop-os-letter-from-our-founder/>（已核对）；Wikipedia, "COSMIC (desktop environment)"（2026-07-13 版）, <https://en.wikipedia.org/wiki/COSMIC_desktop>（已核对，二手汇编）；Phoronix, "System76's Pop!_OS COSMIC Desktop To Make Use Of Iced Rust Toolkit Rather Than GTK", 2022, <https://www.phoronix.com/news/COSMIC-Desktop-Iced-Toolkit>（检索摘要）；Héctor Ramón, "iced 0.10.0 release notes", 2023, <https://github.com/iced-rs/iced/releases/tag/0.10.0>（已核对）；pop-os, cosmic-comp PR #2154 "Iced rebase", 2026, <https://github.com/pop-os/cosmic-comp/pull/2154>（检索摘要）。
- Fuchsia：RFC-0092 "Sessions", 2021, <https://fuchsia.dev/docs/contribute/governance/rfcs/0092_sessions>（已核对）；RFC-0162 "Flatland API", 2021, <https://fuchsia.dev/docs/contribute/governance/rfcs/0162_flatland>（已核对）；RFC-0166 "One UI Stack", 2022, <https://fuchsia.dev/docs/contribute/governance/rfcs/0166_ui_stack>（已核对）；RFC-0220 "The Future of In-Tree Products", <https://fuchsia.googlesource.com/fuchsia/+/HEAD/docs/contribute/governance/rfcs/0220_the_future_of_in_tree_products.md>（已核对）；RFC-0094 "Carnelian Virtcon", 2021, <https://fuchsia.dev/fuchsia-src/contribute/governance/rfcs/0094_carnelian_virtcon>（检索摘要）；Kyle Bradshaw, "Fuchsia's Armadillo UI is gone"（9to5Google）, 2018, <https://9to5google.com/2018/12/26/fuchsia-armadillo-ui-gone/>（已核对）；9to5Google, "Google releases Fuchsia OS for the first-gen Nest Hub", 2021, <https://9to5google.com/2021/05/25/google-releases-fuchsia-os-nest-hub/>（检索摘要）；Fuchsia 团队裁员的报道, 2023, <https://9to5google.com/2023/01/21/fuchsia-area-120-google-layoffs/>（检索摘要，二手）。
- Genode：Genode Labs, "Release notes for the Genode OS Framework 18.02", 2018, <https://genode.org/documentation/release-notes/18.02>（已核对）；Genode Labs, 2015 年通讯（Turmvilla）, <https://genode-labs.com/news/newsletter/newsletter-2015-07>（检索摘要）；另见上文 14.08、20.08 与 ACSAC 2005。
- Redox：Jeremy Soller 等, OrbTk README（“OrbTk is Sunsetting”）, <https://github.com/redox-os/orbtk>（已核对）；RustSec, "RUSTSEC-2022-0060", 2022, <https://rustsec.org/advisories/RUSTSEC-2022-0060.html>（检索摘要）；Redox OS, "Redox OS 0.9.0", 2024, <https://www.redox-os.org/news/release-0.9.0/>（已核对）；"This Month in Redox - May 2024", <https://www.redox-os.org/news/this-month-240531/>（检索摘要）。
- SerenityOS：Andreas Kling, "Happy 1st birthday SerenityOS", 2019, <https://serenityos.org/happy/1st/>（已核对）；"Happy 3rd birthday SerenityOS", 2021, <https://serenityos.org/happy/3rd/>（已核对）；GML(5) 手册页, <https://man.serenityos.org/man5/GML.html>（检索摘要）；Andreas Kling, "I'm forking Ladybird and stepping down as SerenityOS BDFL", 2024, <https://ladybird.org/posts/fork/>（已核对）。
- Haiku：Wikipedia, "Haiku (operating system)", <https://en.wikipedia.org/wiki/Haiku_(operating_system)>（已核对，二手汇编）；Haiku 项目, "Windows and Views in the Haiku app_server", <https://haiku-os.org/documents/dev/windows_and_views_in_the_haiku_app_server>（已核对）；Stephan Aßmus, "How to transform the app_server code to use compositing", 2011, <https://haiku-os.org/blog/stippi/2011-06-15_how_transform_app_server_code_use_compositing>（已核对）；Haiku 的 Wayland 兼容层讨论, 2022, <https://discuss.haiku-os.org/t/my-progress-in-wayland-compatibility-layer/12373>（检索摘要）。
- NumWorks：Poincaré 布局文档（`poincare/doc/layout.md`）, <https://github.com/numworks/epsilon/blob/master/poincare/doc/layout.md>（已核对）；numworks/epsilon 的提交、头文件目录与贡献者统计（GitHub API 读数，2026-11-08）；另见上文的 Epsilon 文档、LWN 与考试软件的博客。
- Slint：Olivier Goffart, "Porting the Slint UI Toolkit to a Microcontroller with 264K RAM", 2022, <https://slint.dev/blog/porting-slint-to-microcontrollers>（已核对）；The Slint Team, "Slint 0.3 Released, with a platform API for Microcontrollers", 2022, <https://slint.dev/blog/slint-0.3-released-with-platform-api-for-mcu>（已核对）；The Slint Team, "Slint 1.0: The Next-Generation Native GUI Toolkit Matures", 2023, <https://slint.dev/blog/announcing-slint-1.0>（已核对）；ardera, flutter-pi README, <https://github.com/ardera/flutter-pi>（检索摘要）。
- Android：Romain Guy, Chet Haase, "Android 4.0 Graphics and Animations", 2011, <https://android-developers.googleblog.com/2011/11/android-40-graphics-and-animations.html>（已核对）；Android Developers, "Hardware acceleration", <https://developer.android.com/topic/performance/hardware-accel>（已核对）；"Jetpack Compose is now 1.0", 2021, <https://android-developers.googleblog.com/2021/07/jetpack-compose-announcement.html>（检索摘要）。
- Druid 与 Xilem：Olivier Faure, "Roadmap for the Xilem backend in 2024", 2024, <https://linebender.org/blog/xilem-backend-roadmap/>（已核对）；Olivier Faure, "Post-mortem for work on Xilem in 2024", 2025, <https://poignardazur.github.io/2025/03/24/plan-for-linebender-post-mortem>（已核对）；Linebender, Druid README, <https://github.com/linebender/druid>（检索摘要）。
- TI-Nspire 与 ClassPad：Texas Instruments, TI-Nspire 的“Using Variables”等电子指南, <https://education.ti.com/html/webhelp/EG_TINspire/EN/content/m_variables/m_variables.HTML>（检索摘要）；TI-Nspire Lua Scripting API Reference Guide, `platform.window:invalidate` 条目, <https://education.ti.com/html/webhelp/EG_TINspireLUA/EN/content/libraries/platformlib/window/invalidate.htm>（检索摘要）；Casio, ClassPad 的 eActivity（fx-CP400 手册第 10 章等）, <https://www.manualslib.com/manual/564468/Casio-Fx-Cp400.html?page=173>（检索摘要）。
