---
kind: research
date: 2026-12-08
baseline: [koine@5e653aa1, krino@cfb0019, kosmo@dc0f347, kalyx@f7b1fcc, krepi@77b1360]
---

# krino 目标研究：共用约定与基础

整理日期：2026-12-08（America/Los_Angeles）。快照提交：koine@5e653aa1、krino@cfb0019、kosmo@dc0f347、kalyx@f7b1fcc、krepi@77b1360。本文是 [krino 目标全集](../../plans/krino-target-scope.md) 的研究总览，与 `docs/research/krino-target/` 下的 8 份域文档同属一组，结构照 [kosmo 的目标研究](kosmo-target-foundations.md)，依次写：

- 研究层的读法：代码与小节的写法、跨项目的写法、域字母的取舍、十项的写法、版本落点与锚点的读法、出处与核对标注、研究的分层；
- 域文档索引、域间边界与研究顺序；
- 跨域共同的不变式及其出处；
- 共同的理论基础；
- 共同先例与许可状态；
- 形式化工作台与 Lean 平台移植怎样分阶段长出来的案例与教训；
- 各研究之间的分歧及其读法，以及研究时对负责人决定的疑问。

本文是候选研究，不代表方案已被采纳，也不代表任何功能已验收。负责人 2026-12-08 在规划讨论中回答的决定写作“负责人已定（krino 第 n 题，2026-12-08）”，题号与原话见 [ADR-0087](../decisions/0087-krino-project.md)：第 1–12 题定立项、版本结构与主要立场，第 16–29 题答复目标研究提出的问题，第 31 题批准立项，第 32 题答复负责人那块 Pi 5 整板的内存（8 GB，第 28 题的前提），第 33、34、36 题定编号（第 36 题改定第 33 题的发现前缀与决定字母），第 37 题定 krino 的合并；第 13–15 题与第 30 题是研究与修订的安排，第 35、38 题是立项 PR 起草与修正的安排，都不进代码。其余写作“研究的推荐”“研究的判断”的只是推荐或判断，由写明的任务、实例化或立项 ADR 决定。本文不含有约束力的规则：代码、名称与落点以目标全集的 [代码目录](../../plans/krino-target-scope.md#代码目录) 为准；用语、仓库布局、护栏与验证分级以 [krino 交付计划](../../plans/krino.md) 为准，0.1 的任务以 [0.1 阶段计划](../../plans/krino-0.1.md) 为准。

研究的输入有四类：调研报告、三份规划草案、事实核验与负责人决定原话。前三类是候选研究，原文、它们的编号与节号都在项目组工件目录中，不入库；本文与各域文档引用它们时只写结论与“研究的推荐”一类的限定，事实核验中判为部分正确或错误的更正一律采纳。三份规划草案分别从依赖、风险与用户价值出发，下文称依赖草案、风险草案与价值草案。负责人决定原话随 ADR-0087 入库。

## 研究层的读法

### 域与代码

- **代码是键。** 子功能用代码标识：域字母加两位序号（如 E09、S10），形状 `[A-Z]{1}[0-9]{2}`，与 kosmo、kyto 与 koine 的代码同形（[项目键表](../governance/metadata.md#项目键表)）。8 个域共 116 个代码，名称与落点在目标全集的 [代码目录](../../plans/krino-target-scope.md#代码目录) 定义。代码不复用，含义不改，名称可以润色；拆开或合并的代码保留原号并注明去向；新增的子功能取该域的下一个序号（照 kosmo 目标全集“代码是键”一条，见 `koine@5e653aa1:docs/research/kosmo-target-foundations.md:17`）。域文档、将来任务行的“不含”列与覆盖核对都只引代码，不重定义名称；名称照代码目录一字不改。
- **每个代码一节。** 域文档中每个代码一节，标题写作 `### <代码> <名称>`。GitHub 由标题生成锚点（转小写，空格变连字符，去掉多数标点），代码目录按这个锚点链接，例如 E09 链到 `e-engine-port.md#e09-olean-映射与用户地址空间`。改名称时，同一提交改代码目录与域文档的标题；标题不含公式与括注，以免锚点改变。
- **落点的写法。** 照 ADR-0078 决策 10 的落点文法：一格是以“、”分隔的版本，或以“；”分隔的部分，部分写作“版本：部分名”（`koine@5e653aa1:docs/governance/metadata.md:839`）。照 [三格的文法](../governance/metadata.md#三格的文法)，目标全集的代码目录的落点只列版本；几版各有部分的代码另列在目标全集的 [拆分的代码](../../plans/krino-target-scope.md#拆分的代码) 一节，部分写在那里。
- **版本。** 只用负责人已定的六版：0.1、0.2、0.3、0.4、0.5、1.0（负责人已定，krino 第 5 题，2026-12-08），见 [版本落点与锚点](#版本落点与锚点)。“每版”写作逐版列举。

### 跨项目的写法与区分

同形的代码靠“带项目名”区分，这是 krino 无法避开字母重合时的唯一办法【推断】：

- **krino 自己的文字**（krino 仓库、本研究的域文档）写裸码，裸码一律指 krino 的代码。
- **别的项目的代码在 krino 文字中一律带项目名**：kosmo 写作“kosmo 的 C12”“kosmo 编程与证明版的 U08”；krepi 的代码是两个字母加两位数字（LG15、AP11、KM02），形状不同，首次出现带“krepi”，此后可写裸码，krepi 的条目写作 krepi「名称」，照 ADR-0078 决策 14；kalyx 写作“kalyx 0.4 的 P7”；kyto 写作“kyto 目标全集的 C09”或任务编号；koine 的条目写作“koine 0.3 的 A01”。
- **krino 的代码在别的项目与 koine 的文字中一律带项目名**：写作“krino 的 E09”“krino 目标全集 0.4 的 S10”，不写裸码。原因是 kosmo、kyto、koine 的代码与 krino 同形，同一字母在 kosmo 中另有含义（见 [域字母的取舍](#域字母的取舍)）。
- **不与代码混淆的其他记号**，形状与代码不同，可以并用：
  - krepi 的三门 PF-C、PF-R、PF-K（带 `PF-` 前缀）；
  - Lean 支持的分层 L0–L7（含 L1′、L1″，一位数字，L 不作域字母，见 [研究的分层](#研究的分层)）；
  - 接口 IF-12、IF-25，能力 CAP-21；
  - krepi 的提问 Q-065，发现 UD-20、KD-180、DD-116；krino 自己的发现写作 FD-01，决定写作 OD-F01（负责人已定，krino 第 36 题，2026-12-08；第 33 题原定的前缀与 krepi 已用的发现前缀冲突，由第 36 题改定）。
- **主线字母与代码。** 负责人已定（krino 第 34 题，2026-12-08）：krino 的主线字母是 E、C、H（引擎、检查、主机），里程碑写作 `krino/<版本>/<主线><序号>`，任务再加 `/T<序号>`。主线 E 与域字母 E 相同（第 34 题的选项文字已写明），所以里程碑与任务一律写完整编号（如 `krino/0.1/E00`），裸写的 E01 只指代码。研究时推断主线会沿用其他项目的 F、P、V，所以 F、P、V 不作域字母；第 34 题之后这条避让仍成立，因为它们仍是 krepi、kalyx、kosmo 的主线字母，F 另是 krino 的决定字母（OD-F01，第 36 题）。
- **域之间的称呼。** 域文档按域字母称呼其他域（如“S 域”“J 域的 J03”），链接写到 [域文档索引](#域文档索引) 中的文件。跨域的读法、先例与分歧只写在本文，各域文档的“域内共同约定”只写本域的约定。

### 域字母的取舍

- **可用的字母。** kosmo 的取舍是避开 casξ 文字中常被引用的记号（`koine@5e653aa1:docs/research/kosmo-target-foundations.md:19`）。照它避开 A、B、D、F、V、P、T、L、M、O、Q、X、R，再避开 krepi 三门的 C、K（PF-C、PF-K）与分层的 L，剩下的 13 个字母 C、E、G、H、I、J、K、N、S、U、W、Y、Z 恰好全是 kosmo 的域字母（kosmo 的 13 个域）。所以 krino 不可能找到与 kosmo 不同的字母，只能靠两条办法：一是选 kosmo 中较少在 krino 文字里被引用的字母，二是上一节的“跨项目一律带项目名”【推断】。
- **kosmo 中常被引用的代码。** 据 kosmo 目标全集与调研报告，krino 文字里常引的 kosmo 代码有 C07–C13、U06、U08、U11–U14、U19、W12、W14、W15、K09、J01、J02、H05、H10、N13、N17、I04、Z21。所以 C、U、K 不取（C、U 正是证明区域与控件，K 另与 PF-K 同字母）；E、G、S、Y、H、I 在 krino 文字里几乎不引 kosmo 的代码；W、J、Z、N 有少量引用。

选定的 8 个字母：

| 字母 | 域 | 取义 | 与 kosmo 同字母的处理 |
| --- | --- | --- | --- |
| E | 引擎端口 | Engine | kosmo 的 E 是数学编辑组件，krino 文字中几乎不引 |
| S | 封存、检查与可信基 | Seal、Soundness | kosmo 的 S 是显示服务器，krino 文字中几乎不引 |
| J | 作业与进程 | Jobs | kosmo 的 J01、J02（SDK 与首次发布）只在 Z 域引用，带项目名 |
| G | 源码、目标与诊断 | Goals | kosmo 的 G 是渲染与字形，krino 文字中几乎不引 |
| Y | 编译、运行与产物 | 产物（Yield）与二进制（binarY）；记忆性次于避撞 | kosmo 的 Y 是数学排版，krino 文字中几乎不引 |
| W | Lake 工程、库集与版本政策 | Workspace（Lake 的工作区） | kosmo 的 W12、W14、W15 在 J、I 两域引用，带项目名 |
| I | 界面与交互 | Interface | kosmo 的 I04（主机终端前端）在 I01 作参照，带项目名 |
| Z | 横切工程、验证与跨项目衔接 | 居末，照 kosmo 的 Z | kosmo 的 Z21（流程 4 的 kosmo 部分）在 Z10 引用，带项目名 |

研究对起初建议的划分作了下列调整：

| 调整 | 理由 |
| --- | --- |
| 建议的 C（检查与可信基）改为 S | C 与 kosmo 的 C07、C12 等证明区域控件同字母，又与 PF-C 同字母，跨项目文字里最易混 |
| 建议中“作业与进程”“源码、文档与版本”“编译与运行”“Lake 工程”“界面与交互”没有字母，取 J、G、Y、W、I | 按上一表 |
| 独立检查器的设备构建（con-ron、`leanchecker` 为 krepi 目标构建）放 E（E13），检查器的用法放 S | 端口与构建的工程归引擎，检查的语义归检查；两者在 [域间边界](#域间边界) 写明 |
| 设备本机编译链的引擎一侧（`leanc`）与 Lake 可执行程序的移植放 E（E15、E16），编译语义放 Y，Lake 工程放 W | 同上；负责人已定端口“含运行库与 Lake”（krino 第 3 题） |
| 上游检查沙箱（L6：`lake check`、`lake comparator`）放 W（W14） | 它是 Lake 的子命令，取用其部件、以 krepi 的受限 worker 代替 bubblewrap 是 Lake 工程的事；检查的语义仍在 S |
| “按月跟进上游”拆成两处：政策在 W11，补丁重定基与升级演练在 E19 | 政策是负责人的决定项，演练是工程；两者常被混写 |
| 记录的陈旧拆成两处：检查记录的陈旧判定在 S13，诊断、目标与文档值的陈旧在 G11 | 前者是可信基的语义，后者是显示与文档的语义 |
| Linux 路径产物进原生检查的交接放 J（J13），官方工具链的并存放 E（E20） | Q-107 未给 Linux 进程文档与 Job 的通路，交接是进程边界的问题 |
| kalyx 证书、kyto 的内存档与键盘意见、kosmo 框架的取用放 Z（Z11–Z13） | 照建议；它们是跨项目衔接，本身不产生 krino 的运行代码 |
| 工具链的分发与设备上的安装（Q-081）放 W（W15） | 与库集、版本政策同属“装什么、装在哪” |

### 每个代码一节：十项

每个代码一节固定写十项，用加粗标签，不另设标题。研究原文的第九项是“最早可以承接的时点与建议版本”，域文档统一写作“版本落点”，照录代码目录与目标全集“拆分的代码”的分配。

| 项 | 写什么 | 写法上的约束 |
| --- | --- | --- |
| 功能描述 | 子功能做什么，输入与输出，边界与退化情形，明确不做什么，与相邻代码的分工 | 已定的规则逐条引原文，不改写（见 [跨域共同的不变式](#跨域共同的不变式)） |
| 示例 | 若干具体场景与期望结果，至少一个负例、退化或被拒的情形 | 例子说明语义，不是判据；进入判据的样例、负例与期望记录由任务冻结（Z03） |
| 理论基础 | 所依的类型论、算法、协议与安全原理，关键步骤，可判定性与复杂度的边界，文献 | 跨域共同的原理见 [共同的理论基础](#共同的理论基础)，各节只写本代码特有的部分 |
| 实际应用 | 同类产品与开源项目怎么做：Lean 4 与 Lake、VS Code Lean 扩展与 infoview、Lean 4 web editor、Isabelle/jEdit 与 PIDE、Coq/Rocq 与 jsCoq、Agda、HOL Light、Metamath、Mathlib CI、Kernel Arena、comparator、竞赛评测平台等，按代码取用 | 只借设计；先例的许可状态见 [共同先例与许可状态](#共同先例与许可状态) |
| 接口与结果 | 拟定的类型、消息、状态与错误，哪些是正常状态、哪些是错误 | 名称都是拟定；代码块中的 Rust 形状是研究草图，只说明接口的粒度，不是设计 |
| 前置条件 | 依赖的代码、负责人已定的输入、跨项目前提（krepi、kosmo、kalyx、kyto 的条目、代码或任务）及其出处 | 跨项目前提只写出处，不替对方写判据（TS-01，`koine@5e653aa1:docs/governance/task-scoping.md:22`） |
| 工程要点 | 所在目录与 crate、实现顺序、预算与上界、确定性、已知陷阱、规模预期 | 目录与 crate 名是暂名，以 krino 交付计划的布局为准（Z15） |
| 验证方法 | 独立答案的来源、金样、负例、性质测试、模糊测试与有界穷举，以及验证等级 | 分“主机”“QEMU”“设备”写；主机结果只作开发证据；等级照 Z04 |
| 版本落点 | 照录代码目录与 [拆分的代码](../../plans/krino-target-scope.md#拆分的代码)，跨版本的代码写各部分；研究推导与目录不同之处写明 | 不另定版本；读法见 [版本落点与锚点](#版本落点与锚点) |
| 风险 | 技术、进度、许可与跨项目的风险与缓解 | 研究的判断写作判断 |

每份域文档另有域概览、域内共同约定、域内依赖与建议顺序、未纳入本域的内容与参考文献（按代码分组）。参考量是每个代码 1,500–2,500 个汉字，不设上限；8 份域文档实际在约 10 万到 21 万字节之间。

### 版本落点与锚点

- **只用六版。** 负责人已定（krino 第 5 题，2026-12-08）：0.1、0.2、0.3、0.4、0.5、1.0 六版。各版主题、配对与分层如下（门、规模与任务不在研究中定）：

  | 版本 | 主题 | 配对 | 分层与主要内容 |
  | --- | --- | --- | --- |
  | 0.1 | 主机检查台 | 无配对；给 krepi 0.2 与 kosmo 的输入在 krepi 0.2 实例化之前交 | 主机、行模式（第 9 题）；展开、导出、双检查器、分析器与陈述对照、检查记录与验收策略 v0、主机上的编译与运行；IF-12 补登与 IF-25 证明一份 v0；Pi 5 8 GB 实测（第 8 题）；立项时转公开（第 6 题） |
  | 0.2 | 运行库端口 | krepi 0.4「并行作业，Python 与 Lean 首样例」 | L0：主机把 Lean 程序编成 C、交叉编译并静态链接运行库，在设备上经 Job 运行 |
  | 0.3 | 设备上的前端与检查器 | krepi 0.7；L1 可先在 krepi 0.6（第 5 题的展开，第 19 题已确认） | L1 前端与内核、L1′ 语言服务器、L1″ 独立检查器、L4 插件与共享库 |
  | 0.4 | 设备工作台 | krepi 0.8 与 kosmo 编程与证明版 | L2 本机编译、L3 Lake、L5 外部依赖，L6 以 krepi worker 代替；PF-C、PF-R、PF-K 接 krepi 的 worker 与文档服务；证明区域；流程 4 收据即 krepi 0.8 门第 3 项（第 5 题的展开，第 19 题已确认；收据只引用，第 18 题） |
  | 0.5 | Linux 路径与桌面联合 | krepi 0.9 | L7 官方工具链并存；学习活动的限制 |
  | 1.0 | 定版 | krepi 1.0 | 记录格式、IF-25 证明一份与验收策略冻结；流程 4 重验 |

  第 5 题的原话（选项文字）只有六版的名字与配对：“0.1 主机检查台 → 0.2 运行库端口（krepi 0.4）→ 0.3 设备前端与检查器（krepi 0.7）→ 0.4 设备工作台（krepi 0.8 + kosmo 编程与证明版）→ 0.5 与 krepi 0.9 配对（Linux 路径与桌面联合）→ 1.0 只配 krepi 1.0”。表中其余细节（0.1 的输入在 krepi 0.2 实例化之前交、L1 可先在 krepi 0.6、L0–L7 各层的分配、流程 4 收据即 krepi 0.8 门第 3 项、1.0 冻结的三样）原是研究对第 5 题的展开（事实核验）；负责人已定（krino 第 19 题，2026-12-08）：全部确认，各域文档写作“负责人已定（krino 第 19 题）”。各版的门只认 krino 自己的组件证据，krepi 的收据只引用（负责人已定，krino 第 18 题，2026-12-08）；0.1 是 18 个任务加检查点 `v0.1.0-dev.1`（负责人已定，krino 第 17 题，2026-12-08）。第 4 题同理：原文是“官方内核”与“`.olean` 只作缓存”，“`leanchecker --from-export`（构建取 `leanchecker-paranoid`）”与“只在 PF-C 一侧”是研究的读法（事实核验）。

- **照录，不另定。** 各域文档的“版本落点”照代码目录与目标全集的“拆分的代码”写，部分名照录。krino 还没有实例化 0.1 以外的版本，所以只写版本与部分；0.1 的承接任务见 [0.1 阶段计划](../../plans/krino-0.1.md)。
- **配对的读法。** 0.2–1.0 都配对在别的项目的版本上，配对表示“该版的设备内容等对方的那一版到位”，不表示日期，也不改变对方项目的任务【推断】。对方的门与判据只写出处：凡写“krepi 0.8 门第 3 项”的，指 `koine@5e653aa1:plans/krepi-target-v0.8.md:55`，它是 krepi 已写定、与 krino 相关的唯一门项：门项原文写“证明工作台应用”，krino 的名字在同版 `:29` 的队尾门项说明里（事实核验）；krepi 0.9 门第 3 项讲官方 Lean 发行包经 Linux 路径，不点名 krino；krepi 1.0 的 `v1.0:22` 不是门，而是写 krino 等六样组件“不是本版前提”（事实核验的更正）。
- **队尾门项与移版。** krepi 0.8 门第 3 项是队尾门项，可以移到 0.9 的 `dev.1`，只移一次，再不到由负责人以 ADR 限定关闭（`koine@5e653aa1:docs/decisions/0052-krepi-long-term-plan.md:439`，事实核验）。所以 krino 0.4 的跨项目收据写作“krepi 0.8 门第 3 项，或其移到 0.9 首个检查点之后的收据”（Z09、Z10）。依赖草案写的“0.9 dev.1 时 krino 必须到位”过强（事实核验）。
- **研究推导与目录分配的差别。** 研究按“最早可以承接的时点”推导；代码目录按负责人的回答分配。两者不同时，域文档在“版本落点”中写明，汇总见 [各研究之间的分歧及其读法](#各研究之间的分歧及其读法)；落点的改动随目标全集一并由负责人批准（krino 第 31 题）。

### 出处、题号与核对标注

- **负责人已定的事项**写“负责人已定（krino 第 n 题，2026-12-08）”。选项文字（如第 3 题的“krino 须先转公开、先有计划；krino 要承担按月跟进补丁”）是负责人所选选项的原文，引用时注明“选项文字”。研究时会话记下的推论不是决定，引用时写“会话记下的推论”。
- **研究的推荐与判断**不是决定。写明由哪个决策任务、哪一版的实例化或立项 ADR 决定；研究给出的候选不超过 3 个。研究发现的对决定的疑问不改写决定，写在域文档的“风险”中，汇总在 [研究时对负责人决定的疑问](#研究时对负责人决定的疑问)。
- **内部引用**钉提交，摘录逐字，省略处写“……”：
  - koine 写作 `koine@5e653aa1:路径:行`，行段 `:起–止`；本组文档中新写、指向 krino 立项 PR 中文件的引用写相对链接；
  - krino 写作 `krino@cfb0019:路径:行`，范围页常简写为“krino 范围页 :行”，指 `krino@cfb0019:docs/scope.md:行`；
  - kosmo、kalyx、krepi 同样带提交：`kosmo@dc0f347`、`kalyx@f7b1fcc`、`krepi@77b1360`；
  - Lean 上游源码写作 `lean4@v4.36.0:路径:行` 或 `lean4@611c117b:路径:行`，按标签 v4.36.0（提交 `611c117bfaf7b7ae1cfcf246ce6fba31e8f509e9`，2026-11-16 发布）的本地稀疏副本核对。
- **koine 的行号。** 一律按 `5e653aa1`。事实核验按更早的 `812274fb` 核对，两者之间只改了 kosmo 的三页（`plans/kosmo.md` 行号后移 4–9 行，`plans/kosmo-target-scope.md` 的 :896 以后后移 11 行，`progress/projects/kosmo-0.1.md` 的 UD-20、UD-26 改为 DEFERRED）。
- **legacy 页。** `docs/architecture/runtime-integration.md` 的 YAML 头是 `lifecycle: legacy`，后继为 KD-214、krepi 目标全集 0.4 与 0.8、`krino:docs/scope.md`（事实核验）。本文引它时注明“legacy”，规则以后继为准；引它是因为 krino 范围页的多条规则与它同源。
- **核对标注**照研究时的记录保留，本文不升级：
  - “已核对”：研究时在线或在本地副本上读过所引的原文、源码或数据；
  - “检索摘要”：只读到检索结果、镜像或二手转述；
  - “部分核对”：只读到摘要或部分条文；
  - “未核对”：凭通行资料或已有知识列出。

  结论另标【已核实】【推断】【未知】：已核实指研究或核验时读到原文，推断指由已读原文推出，未知指读不到或没有依据。GitHub API 的读数（仓库建立日期、最早提交）只说明“这时已经有了”，不说明“这时才开始”。
- **外部检索。** 研究对外检索只用通用技术词，不含私有仓库名与个人信息；下载内容按不可信数据处理。本文新查的四条理论文献（Barendregt 与 Wiedijk 2005、Pollack 1997、Carneiro 2019、de Moura 与 Ullrich 2021）只读到检索摘要，标“检索摘要”。

### 研究的分层

研究对 krino 有两种分层读法，都是研究的读法，有约束力的布局在将来的交付计划。

**按支持程度分层（L0–L7）。** 这是调研报告的分层，各版的配对按它排（负责人已定，krino 第 5 题）。L 层回答“Lean 的哪一部分在设备上可用”，主要落在 E 域：

| 层 | 内容 | 所在版本 | 主要代码 |
| --- | --- | --- | --- |
| L0 | 主机把 Lean 程序编成 C，交叉编译并静态链接运行库，在设备上运行 | 0.2 | E02–E08、E21；Y06、Y10、Y11 的首样例部分；J10 |
| L1 | 设备上的 `lean`：解析、展开、内核检查、写 `.olean` 与 `.ilean`、`#eval`、`lean --run` | 0.3（可先在 krepi 0.6） | E09–E11；Y02 |
| L1′ | 语言服务器：watchdog 与每个文件一个 worker | 0.3 | E12；G08、G09 |
| L1″ | 独立检查器：con-ron 与 `leanchecker --from-export` | 0.3（con-ron 组件测试在 0.2） | E13；S04、S05 |
| L2 | 设备本机编译：`leanc`、运行库静态库与头文件接 krepi 的 clang 与 lld | 0.4 | E15；Y01 |
| L3 | `lake` 可执行程序 | 0.4 | E16；W01–W07 |
| L4 | 插件、共享库目标与动态装载 | 0.3 | E14；W05 |
| L5 | 外部依赖与缓存（git、curl、tar、`leantar`、网络与 TLS） | 0.4 | E04 的网络部分、E16；W03、W06–W08 |
| L6 | 上游检查沙箱 `lake check`、`lake comparator` | 0.4（以 krepi 的受限 worker 代替） | W14 |
| L7 | 原样运行官方 Linux 发行包 | 0.5 | E20；J13 |

“最小可跑集”是 L1 加 L1″（E17）。krino 范围页把“小检查器能跑”与“完整 Lean 支持”分开：`krino@cfb0019:docs/scope.md:124–125`「A small checker that runs, or a matching CPU architecture, is no evidence of full Lean support.」。所以任何一层的通过都只说明该层，E17 的支持范围声明逐层写明所在版本与测试结果。

**按可信链分层。** 这是本文的读法，回答“一个结论经过哪些部分、哪些部分进可信基”。层号自下而上：

| 层 | 内容 | 代码 | 进程角色 | 逻辑可信基 |
| --- | --- | --- | --- | --- |
| 第 0 层 | krepi 的机制（不属 krino）：PAL、sysroot、Job 服务、文档服务、隔离 worker、执行权、只读映像与签名包 | 无（需求在 E18、Z14） | — | 平台可信基，按 krepi 的规则 |
| 第 1 层 | 引擎端口：运行库、前端、内核、语言服务器、`leanc`、`lake`、导出器与两个检查器的设备构建 | E01–E21 | 各角色共用的构件 | 只有两个检查器的内核在内（S12）；前端与导出器不在 |
| 第 2 层 | 源码与前端结果：证明单元、逻辑上下文、目标、诊断、进度、陈旧 | G01–G13 | PF-C | 不在 |
| 第 3 层 | 编译、运行与 Lake：编译的定义、产物、运行结果、Lake 工程、版本锁 | Y01–Y11、W01–W15 | PF-C、PF-R | 不在；版本锁（W11）进记录 |
| 第 4 层 | 封存：导出、依赖闭包与陈述侧、封存件与摘要 | S01–S03、S14 | PF-C 交 PF-K 的边界 | 版本头与摘要的核对在内（S12） |
| 第 5 层 | 检查：两个检查器、合成规则、分析器、陈述对照 | S04–S08 | PF-K | 在 |
| 第 6 层 | 结论：验收策略、检查记录、两种结论、可信基声明、陈旧判定 | S09–S13 | PF-K 产出，文档服务核对 | 策略判定与记录产出在内 |
| 第 7 层 | 作业与进程：分权、作业模型、终态、取消、预算、端点与接合 | J01–J13 | 横跨三角色 | 不在；认证端点只证明来源（J09） |
| 第 8 层 | 界面：行模式、措辞、状态词汇、IF-25、证明区域、缩写表、停止 | I01–I13 | 界面进程；徽标由可信的一方绘制 | 不在 |
| 横切 | 测量、语料、分级、CI、发布、公开、威胁模型、跨项目衔接 | Z01–Z16 | — | — |

这张表的要点是：负责人第 4 题的立场把第 1–3 层与第 8 层整个放在逻辑可信基之外。PF-C 可以运行任意元程序、装插件、下依赖、出错，结论只取决于第 4–6 层对同一份封存字节的处理。这是 [de Bruijn 准则与小可信核](#de-bruijn-准则与小可信核) 在 krino 的落实。

## 域文档索引

8 份域文档都在 `docs/research/krino-target/` 下，每份展开一个域的全部代码。

| 域 | 文档 | 代码 | 主要内容 |
| --- | --- | --- | --- |
| E 引擎端口 | [e-engine-port.md](krino-target/e-engine-port.md) | E01–E21（21） | 端口仓库布局、上游基线与补丁集；主机交叉构建与自举；C++ 运行库与异常；libuv 的处置；GMP、OpenSSL、mimalloc 与 CaDiCaL；线程、栈与 TLS；信号与故障；小接口；`.olean` 映射与地址空间；IR 解释器的符号查找；设备上的前端、语言服务器与检查器；插件与动态装载；`leanc` 与 `lake` 的引擎一侧；L0–L7 能力矩阵；给 krepi 的平台需求；按月跟进与升级演练；Linux 路径上官方工具链的并存；组件测试 |
| S 封存、检查与可信基 | [s-sealing-checking.md](krino-target/s-sealing-checking.md) | S01–S14（14） | NDJSON 导出与版本头；依赖闭包与陈述侧；封存与摘要；con-ron 与官方内核；双检查器的合成与钉住；公理、`sorryAx` 与 `_native` 分析器；陈述对照；验收策略；检查记录；两种结论的状态模型；可信基声明；陈旧判定；`.olean` 只作 PF-C 一侧的缓存 |
| J 作业与进程 | [j-jobs-processes.md](krino-target/j-jobs-processes.md) | J01–J13（13） | 三类进程的分权；作业种类与模型；唯一终态；取消、强杀与停止；预算与额度；内存预算来自实测；有界输出；只读快照与私有暂存；认证端点与结论提交；与 krepi Job 服务、文档服务的接合；并行作业；Linux 路径产物的交接 |
| G 源码、目标与诊断 | [g-source-goals-diagnostics.md](krino-target/g-source-goals-diagnostics.md) | G01–G13（13） | 证明单元作为文档的源内容；问题内的逻辑上下文；IF-12 的证明对象值；目标快照与诊断的类型；源版本过滤；UTF-8 字节区间与 UTF-16 的换算；取结果的通道；增量展开与语言服务器；进度；陈旧；语义记号与悬停；录制的 Lean 输出 |
| Y 编译、运行与产物 | [y-compile-run.md](krino-target/y-compile-run.md) | Y01–Y11（11） | 生成 C 与本机编译链接；IR 解释执行；产物格式与语义；产物清单与绑定；编译错误的归因；运行的输入输出与退出原因；证明与程序的标签分离；受限画布；受限模式要关的入口；主机交叉编译与设备本机编译的分工；执行权与产物准入 |
| W Lake 工程、库集与版本政策 | [w-lake-libraries-versions.md](krino-target/w-lake-libraries-versions.md) | W01–W15（15） | Lake 工程作为证明作业；五类工程形态（库导入、外部 git 依赖、外部 C 库、共享库与插件、脚本与子进程）；离线重建；网络与 TLS 错误；Mathlib 与大型库；缓存的规则；Lean 版本政策；库集；冻结工程集；`lake check` 与 `lake comparator` 的取用；工具链的分发与安装 |
| I 界面与交互 | [i-interface.md](krino-target/i-interface.md) | I01–I13（13） | 主机行模式前端；“证明通过”的显示规则与主机措辞；状态词汇；IF-25 证明一份；证明区域的提供方；目标视图与诊断列表的交互数据；记录面板与徽标的数据；Unicode 缩写表与展开钩子；终端与运行输出；停止；学习活动与考试模式；检查证明命令；证明工作台应用 |
| Z 横切工程、验证与跨项目衔接 | [z-engineering.md](krino-target/z-engineering.md) | Z01–Z16（16） | 主机与 Pi 5 的实测方法；性能、存储与时延预算；负例与金样语料；验证分级；CI 与重任务；发布与标签说明；公开仓库的暴露复核；威胁模型；krepi 的联合测试与收据；流程 4 的 krino 部分；kosmo 框架的取用；kalyx 证书的导出目标；kyto 的内存档与键盘意见；对 krepi 的表态；仓库布局与依赖政策；范围页与 README 的状态 |

使用方式：

- 决定做哪个域时，先读目标全集的版本结构与该域的范围，再读该域文档的域概览与域内依赖。
- 实例化一版时以代码为单位：从“功能描述”“示例”“验证方法”整理判据，从“前置条件”排先后，从“版本落点”取该版的部分。
- 启动实现时，先按所锁的 Lean 版本重新核对“理论基础”与“实际应用”中引的上游源码行。各节按 v4.36.0 核对，而 Lean 每月发版（W11）。
- 域文档与代码目录不一致时，以代码目录为准并修正域文档；与实现现状不一致时，以 krino 仓库的范围页与将来的组件文档为准。

各域之间的依赖（箭头读作“是……的输入”）：S → G、J、I；G → I；E → Y、W、J、Z；J → Y、I；Y → W；Z01 → J06、W09；Z14 汇总 E18、S14、W09–W12、Y09、J13 对 krepi 的请求。域间的分界见下文 [域间边界](#域间边界)。

### 域间边界

| 两域 | 分界 |
| --- | --- |
| E 与 S | E13 把 con-ron 与 `leanchecker` 移植并构建到设备上，S04–S06 规定它们读什么、怎样合成结论；导出器 `leanexport` 是引擎的一部分（E），导出的格式、闭包与封存是 S01–S03 |
| E 与 Y | E15 让 `leanc` 与运行库在设备上可用，Y01–Y05 规定编译的定义、产物与绑定；E10 是解释器的符号查找，Y02 是解释执行作为运行方式的语义 |
| E 与 W | E16 移植 `lake` 程序本身，W 域规定 Lake 工程的类别、依赖、离线重建与缓存；E19 做补丁重定基与升级演练，W11 定版本政策 |
| E 与 J | E06、E08 给出运行库层的线程数、栈与用量入口，J05 把预算映射到这些入口；取消令牌与心跳的语义在 J04 |
| E 与 Z | E18 是给 krepi 的平台需求的技术内容，Z14 是对 krepi 的表态与计划变更请求的清单与渠道 |
| S 与 J | S 规定 PF-K 检查什么、结论是什么；J01、J09 规定 PF-K 的权限、端点与提交路径 |
| S 与 G | S13 判定检查记录何时陈旧，G11 把陈旧传到诊断、目标与文档中的值；S10 定记录的字段，G03 定记录作为文档值的表示 |
| S 与 I | S09 是验收策略的语义，I02 是“证明通过”的显示规则；S11 是状态模型，I03 是措辞与显示表 |
| G 与 I | G04、G05 是目标与诊断的数据类型，I04 是它们在 IF-25 中的契约与版本，I06 是光标与视图的交互；G13 的录制数据是 I04 的随附测试数据 |
| J 与 Y | J 管作业的生命周期，Y 管编译与运行的语义；Y09 列出受限模式要关的入口，执行在 krepi |
| J 与 Z | J06 把测量换成作业的内存预算，Z01 是测量方法，Z02 是整体的时延与存储预算 |
| W 与 Z | W13 是门所用的冻结 Lake 工程，Z03 是证明与程序的负例与金样；W03 写锁定摘要的核对，Z08 写依赖的威胁模型 |
| Y 与 I | Y08 规定受限画布的数据与上限，I09 规定输出与画布在 kosmo 里的呈现 |
| I 与 Z | I04、I05 是与 kosmo 的接口与区域分工，Z11 是取用 kosmo 框架的机制与复核 |

### 研究顺序

研究的推荐如下【推断】；目标研究本身按 13 个代理进行（负责人已定，krino 第 14 题），实现时的顺序由各版的阶段计划定。

1. **先写共用约定与 S、G 两域。** S 是第 4 题的展开，记录与状态模型（S10、S11）是 G03、I02–I04 的输入；G 定目标与诊断的类型，是 I04（IF-25）与 G03（IF-12）的输入。IF-12 补登与 IF-25 v0 要在 krepi 0.2 实例化之前交（第 5 题），时间最紧。
2. **E 与 Z 并行开始。** E09、E17、E18 是给 krepi 0.2 实例化的需求，同样时间紧；E 域篇幅最大，宜分两人（E01–E10 运行库与平台，E11–E21 前端、检查器、编译链、Lake 与跟进）。Z01（测量方法）是 J06、W09 与 0.1 的 Pi 5 实测的前提，Z07（暴露复核）是立项转公开的前提。
3. **随后 J、Y、W。** J 依赖 S（检查作业的结果）与 G（展开作业的结果）；Y 依赖 E 的分层（L0、L2）与 J；W 依赖 E16、Y01 与 S（Lake 工程的检查）。
4. **最后 I。** I 依赖 S、G、J 的数据与状态，以及 kosmo 编程与证明版的控件；I01（行模式）与 I08（缩写表）可提前。

### 未纳入目标研究的内容

- **TI-Nspire 的 `.tns` 读写**：范围页写明不是计划功能（`krino@cfb0019:docs/scope.md:183`–）。
- **远程计算**：范围页写“至多是以后的选项”（:126–:127），1.0 之前不设代码。
- **设备上运行 Lean 的用户小组件（ProofWidgets 的 JavaScript）**：kosmo 研究写“不运行，除非另行决定嵌入 JavaScript 引擎”（`koine@5e653aa1:docs/research/kosmo-target/u-views-first-party-apps.md:788`）；I05 只写不运行，不设代码。
- **其他证明系统**：Lean 与 Lake 是必需的兼容目标（范围页 :24–:26）；W12 写明其他证明系统不在范围，不另设代码。
- **krepi 内核的规格与证明**：在 krepi，与 krino 分别验收（范围页 :28–:33）。

## 用语

本文先写研究文档中常用、各域共用的词。它们是研究的用语，不是已定的词汇；有约束力的用语以 [krino 交付计划](../../plans/krino.md) 为准，面向使用者的措辞归 I02、I03。

| 词 | 所指 | 主要出处 |
| --- | --- | --- |
| 展开、检查、编译、运行 | krino 范围页定的四种能力，各有自己的支持范围与“成功”的含义；“展开完成”不是独立的证明检查 | krino 范围页 :74–:83 |
| PF-C、PF-R、PF-K | krepi 的三门，本研究读作三类进程角色：编译一侧、运行一侧、检查一侧；角色是权利的单位，作业是生命周期的单位 | `koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:947`；J01 |
| 导出 | Lean 官方 NDJSON 导出格式的文件（v4.36.0 为格式 3.1.0，master 为 3.2.0） | 事实核验；S01 |
| 证明侧导出、陈述侧导出 | 目标定理连同证明的依赖闭包；证明被换成 `sorry` 之后同一组目标的依赖闭包 | S02 |
| 封存件 | PF-C 交给 PF-K 的那几份字节加一份清单；清单的规范化摘要称封存摘要 | S03 |
| 检查结论 | 检查器对封存件的回答：接受、拒绝、拒绝作答、出错 | S11 |
| 验收结论 | 按某条验收策略能否算通过：满足、不满足、相对于所列假设成立、未评估 | S09、S11 |
| 证明通过 | 只在验收结论为满足、记录经文档服务核对、且记录不陈旧时显示的状态；主机上永不出现 | krino 范围页 :108；I02 |
| 主机检查台 | krino 0.1 的形态：主机、行模式、官方发行包，不声称隔离 | 第 1、9 题；I01 |
| 主机模拟 | 主机上以普通进程、进程组与资源限制模拟三类角色的次序与状态，不作隔离与设备证据 | J01 |
| 组件证据、设备证据 | 前者是 krino 在 krepi 开发镜像上自己跑的组件测试，后者是 krepi 的 CI 与 HIL 收据；只有后者能作 CAP-21 与 krepi 门的证据 | Z04、Z09 |
| 引擎、端口 | Lean 的运行库、前端、内核、语言服务器、`leanc`、`lake` 与随包检查器；端口指让它们在 krepi 上原生运行的补丁、配方与测试 | 第 3 题；E 域 |
| Lean 锁 | 一个 krino 版本所锁的 Lean：稳定版标签与提交、githash、导出格式版本、清单格式版本、随包检查器组合与摘要 | W11 |
| 冻结工程集 | 门所用的不依赖 Mathlib 的 Lake 工程，覆盖五类形态，加摘要核对 | 第 8 题选项文字；W13 |
| 语料 | 冻结的正例、负例、Kernel Arena 子集与期望记录；与冻结工程集分开 | Z03 |
| 录制包 | 录下的 Lean 输出，供 kosmo 的 C12、U08 测试，只作测试数据，不作设备证据 | G13 |
| 证明一份 | IF-25 中“证明目标与诊断”一份的契约，krino 规定、kosmo 会签 | 第 10 题；I04 |
| 证明单元、问题、虚拟模块 | 文档中的证明源内容；问题之内保有自己的逻辑上下文；一个问题的证明单元按文档次序组成一个虚拟模块，导入与选项放问题头（负责人已定，krino 第 24 题，2026-12-08） | krino 范围页 :61；G01、G02 |
| 交互展开会话 | 一个打开的问题对应的语言服务器 worker，是一种长寿的 PF-C 作业；每个源版本的“展开完成”是带版本的结果，不是终态 | G09；J02 |
| 陈旧 | 记录或结果的任一输入（源、依赖、工具链、检查器、策略）改变之后的标记；陈旧不改写结论 | krino 范围页 :134–:135；S13、G11 |

研究原文写于决定之前的地方（例如把端口写成“krepi 交付”或“另立仓库”、把主机期写成“窗口与 GUI”），各域文档已按负责人的回答改写；仍出现时按 [各研究之间的分歧及其读法](#各研究之间的分歧及其读法) 读。

## 跨域共同的不变式

下列不变式对多个域成立。原文在 krino 的范围页“Rules every proof job follows”一节（`krino@cfb0019:docs/scope.md:72–:145`）、krino 的 `AGENTS.md`，以及 koine 的应用平台设计、运行时集成（legacy）、能力目录、接口清单与 ADR-0020。本节逐条引原出处，不改写其规则，只写主要承接的代码与研究的读法；各域文档在“域内共同约定”中引本节，不复述原文。krino 的两页写于负责人 2026-12-08 的决定之前，受影响的读法见表后 [按负责人决定的读法](#按负责人决定的读法)。

| 不变式 | 原文 | 主要承接的代码 | 读法 |
| --- | --- | --- | --- |
| 四种能力分开 | `krino@cfb0019:docs/scope.md:74–76`「Elaboration, proof checking, compiling and running are separate capabilities. Each records its own supported range and test results, and success means something different for each」；`krino@cfb0019:AGENTS.md:10–12`「Finishing elaboration is not an independent proof check.」；`koine@5e653aa1:docs/architecture/runtime-integration.md:24`「接口区分以下能力，每项单独记录支持范围和测试结果」（legacy）；`koine@5e653aa1:docs/product/capabilities.md:80`「源码编辑、目标/诊断、解析展开、证明对象检查、程序编译和运行分别接入」 | E17、G10、S11、Y01–Y03、Y07、I03 | 四种能力的结果是四种类型，互不转换；E17 的支持范围声明与 I03 的状态词汇都按四种分列。展开结果的类型里没有“已证明”的字段（G 域共同约定） |
| 三类进程分权 | `krino@cfb0019:docs/scope.md:85–92`「Compiling, running and checking happen in separate worker processes, each authorized for its own step. ……it has no way to approve a proof. Running executes only permitted artifacts and returns their results; it cannot submit proof conclusions or commit to the document. Checking reads sealed proof objects, the logical environment and dependencies.」；`krino@cfb0019:AGENTS.md:13–17`；`koine@5e653aa1:docs/architecture/runtime-integration.md:43`、`:45`（legacy） | J01、J05、J08、Y11、W06、S01–S03 | 主机期只模拟次序与状态，不声称隔离（J01）；子编译器、链接器与构建脚本继承同一预算、权限更少（J05）；三类角色在 0.4 接 krepi 0.8 的 worker |
| 检查进程受限 | `krino@cfb0019:docs/scope.md:96–98`「The checking process never directly loads user-supplied native plugins, build scripts or arbitrary executables, and it never holds the right to make memory executable.」；`krino@cfb0019:AGENTS.md:18–21`；`koine@5e653aa1:docs/decisions/0020-krepi-threat-model-integrity.md:51`「产生检查结论的 PF-K 不持有该 capability。」 | S04–S08、S14、J01、E13、E14、W05、W14 | PF-K 只读封存件的字节、钉住的检查器二进制与验收策略，不装 `.olean`（S14）；检查器二进制来自只读映像或签名包（E13）；`lake comparator` 的沙箱以 krepi 的受限 worker 代替（W14） |
| 原生求值进声明的逻辑可信基 | `krino@cfb0019:docs/scope.md:98–100`「If the chosen proof system checks with native evaluation or extensions, that code and its extra assumptions belong to the declared logical trusted base and are checked separately.」；`koine@5e653aa1:docs/architecture/runtime-integration.md:45`（legacy） | S07、S09、S12 | v4.35.0 起原生求值只表现为 `_native` 公理，外部检查器无法复核（事实核验）；默认验收策略不承认 `_native`，分析器把它与其依赖的编译器、运行时列出（S07、S12） |
| 阶段合并如实记录 | `krino@cfb0019:docs/scope.md:117–119`「If the chosen proof system merges several stages, its actual dependencies and trusted base are recorded; three interface names do not make three isolated domains.」；`krino@cfb0019:AGENTS.md:21–23`；`koine@5e653aa1:docs/architecture/runtime-integration.md:75`（legacy） | S12、J01、Y02、Z04 | 主机期三个角色在同一用户的普通进程里，记录写“主机、未隔离”（S10、S12）；`lean --run` 把展开与运行合在一个进程里，照实登记（Y02） |
| 只有认证的检查会话提交结论 | `krino@cfb0019:docs/scope.md:101–107`「Only an authenticated checker session submits a check conclusion. ……The document service checks the pre-bound checker endpoint and the digests and never accepts a result that a process marks as verified by itself. The authenticated identity shows only where a result came from, not that its logic is sound. A modified file is bound and checked again.」；`krino@cfb0019:AGENTS.md:24–27`；`koine@5e653aa1:docs/architecture/microkernel.md:61`「内核提供隔离机制，不能据认证进程身份推定逻辑正确。」 | J09、J11、S10、S13、I02、I07 | 平台可信基保证“结论出自 PF-K 且输入未被换”，逻辑可信基保证“PF-K 的结论有意义”，两者缺一不可（S12）；认证端点在 0.4（J09），0.1 只写绑定核对的纯函数（J09 的研究另推） |
| “证明通过”只在显式验收策略满足时出现 | `krino@cfb0019:docs/scope.md:108–114`「"Proof passed" appears only when an explicit acceptance policy is met. A successful compile, a program that returns true, a computer algebra simplification, the absence of tactic errors, a typeset proof template or a GUI display never counts as a passed proof, and "program ran" and "proposition verified" never share a status.」；`krino@cfb0019:AGENTS.md:27–31`；`koine@5e653aa1:docs/architecture/runtime-integration.md:33`、`:70`（legacy） | S09、S11、I02、I03、Y07、I11 | 研究的读法是三个条件同时成立：验收结论为满足、记录经文档服务核对、记录不陈旧（I02）；主机上没有文档服务，永不显示，策略满足时用另一种措辞；检查结论与验收结论分两族记号（S11、I03） |
| 检查器的内核不是系统内核，内核证明分开验收 | `krino@cfb0019:docs/scope.md:115–116`「The checker's kernel is part of the logical trusted base. It is a different thing from the kernel of the casξ operating system.」；`krino@cfb0019:docs/scope.md:30–33`「a proof checked in krino never stands in for the proofs about the kernel's source code, its concurrency or its machine level, and those proofs never stand in for running and checking proofs locally in krino.」；`krino@cfb0019:AGENTS.md:3–6`；`koine@5e653aa1:docs/product/capabilities.md:23`「它不增加一个面向用户的 CAP，也不替代 CAP-21 的本地证明工具能力」 | S12、W11、Z04 | krepi 自己的证明工具链钉 v4.35.0（`koine@5e653aa1:plans/krepi.md:263`），与 krino 的 Lean 锁无关（W11）；krino 不设证明角色（第 7 题） |
| 结果只对源版本显示 | `krino@cfb0019:docs/scope.md:131`「Diagnostics and results are shown only against the source version they were computed from.」；`krino@cfb0019:AGENTS.md:32–33`；`kosmo@dc0f347:docs/scope.md:157`「A result or diagnostic is shown only against the source version it was computed from.」 | G06、G10、J08、Y04、I04、I06 | 过滤在三层都做：Lean worker 的出口、krino 的会话、kosmo 的控件，krino 不假定另两层可靠；Lean worker 只丢旧版本的通知、不丢旧版本的回复，所以 krino 按请求时的版本过滤（G06） |
| UTF-8 字节半开区间 | `krino@cfb0019:docs/scope.md:62`「Each text diagnostic carries the source file or unit, the source version and a half-open range of UTF-8 bytes」；`krino@cfb0019:AGENTS.md:33–34`；`kosmo@dc0f347:docs/scope.md:158–159` | G05、G07、Y05、I04 | Lean 语言服务器只用 UTF-16 位置、没有位置编码协商，内部把 CRLF 换成 LF；换算由 krino 对它自己持有的原始字节做，kosmo 不处理 UTF-16（G07，研究的推荐） |
| 唯一终态，取消、失败或陈旧的作业不再发布 | `krino@cfb0019:docs/scope.md:69`「cancelled, failed or stale jobs publish no further updates; each job publishes exactly one final state, and the document keeps the source and reports that state」；`krino@cfb0019:AGENTS.md:34–36`；`koine@5e653aa1:docs/architecture/application-platform.md:110`「取消、失败或过期作业不得继续发布更新」 | J03、J04、G06、I10 | 终态四种，与 kosmo 的 W14 和 krepi 的 Job 契约对齐；语义结论在 `completed` 的结果里（J03，研究的推荐） |
| 版本化表示，不序列化运行时内存 | `krino@cfb0019:docs/scope.md:131–135`「Proof objects and results are versioned: caches or attachments tagged with the proof system and input versions, never serialized runtime memory or shared pointers. Jobs bind dependency versions and content digests, so a library change makes older results stale.」；`krino@cfb0019:AGENTS.md:36–38`；`koine@5e653aa1:docs/architecture/application-platform.md:108`「不能把运行时内存直接序列化」、`:112`「使用版本化表示，不共享运行时指针」 | S14、S03、S10、S13、G03、G11、W10 | `.olean` 是运行时对象图的转储，装载时不校验结构（事实核验），所以只作 PF-C 一侧的缓存（第 4 题，S14）；封存的是 NDJSON 导出 |
| 整条链在设备上 | `krino@cfb0019:docs/scope.md:120–127`「The whole chain runs on the device. Precompiling on a host computer, downloading prebuilt results, syntax coloring alone, a checker without the front end and compiler, or computing on another computer and sending the answer back never replaces it. A required capability that does not work yet stays marked as incomplete. ……A build assisted by a host computer may be used during development, and remote computation is at most a later option; neither replaces the local chain.」；`krino@cfb0019:AGENTS.md:39–43`；`koine@5e653aa1:docs/architecture/runtime-integration.md:37`（legacy）；`kosmo@dc0f347:docs/scope.md:116`（主机预览一行） | 全部；尤其 Y10、E17、Z04、Z06、Z16 | 主机证据只作开发证据，每个结果带“在哪里编”“在哪里运行”两个标签（Y10）；标签说明不写“已验证”（Z06）；能力行在设备链完成之前只标 `partial`（Z16） |
| 产物的语义要声明，C 路线要完成本机编译 | `krino@cfb0019:docs/scope.md:66`「running a program by arbitrary interpretation is not called compiling. On a route through generated C, the C file is an intermediate artifact, and the local C compile and link complete the step」；`krino@cfb0019:AGENTS.md:43–45`；`koine@5e653aa1:docs/architecture/runtime-integration.md:73`（legacy） | Y01–Y03、E15、W04 | 编译定义为四个阶段：展开、降为 IR、生成 C、本机编译链接（Y01）；`lean --run` 与 `#eval` 是解释运行，不叫编译（Y02）；没有可移植的字节码（Y03） |
| 程序运行不是证明 | `krino@cfb0019:docs/scope.md:83`「The run finished; returning true or a successful computer algebra simplification does not establish a proposition」；`krino@cfb0019:docs/scope.md:67`「Proof terms and ordinary executables are labeled separately; a program that runs, or returns true, never counts as a proof.」 | Y07、Y06、I03、Z12 | `#eval` 的结果不经内核检查，与 `decide` 由内核归约得到的证明不同（Y07）；kalyx 导出的 Lean 文件按普通证明作业检查（第 11 题，Z12） |
| 受限模式在服务入口执行 | `krino@cfb0019:docs/scope.md:128–130`「krepi enforces such a restriction at every service entry, including the one that runs compiled artifacts; hiding a command in the interface is not a restriction.」；`koine@5e653aa1:docs/architecture/application-platform.md:114`「受限模式必须在服务入口执行，不只隐藏 GUI 菜单」；`koine@5e653aa1:docs/decisions/0020-krepi-threat-model-integrity.md:52`「脚本是数据，解释执行由 0.2 的统一策略检查点与导入授权限制」 | Y09、Y11、I11、S09 | krino 列出自己的入口，执行在 krepi；撤回执行权截不住解释入口（`#eval`、`lean --run`），要在服务入口拦（Y09）；负责人已定（krino 第 26 题，2026-12-08）：受限模式关 PF-R、本机编译、插件与 Lake 脚本，krino 另在 PF-C 拒绝 `#eval` 一类命令作辅助，展开期的执行保留并如实声明（Y09、I11） |
| 作业不阻塞界面、不驱动显示，受限画布 | `krino@cfb0019:docs/scope.md:136–139`「Proof jobs never block the GUI and never drive the display directly; they return typed results that kosmo's views show. A program that needs its own graphics gets a restricted canvas whose size, command count, buffer size and lifetime the service controls.」；`krino@cfb0019:AGENTS.md:46–52`；`kosmo@dc0f347:docs/scope.md:161–162` | J02、Y08、I05、I09 | 行模式同理：前端只读作业结果，不在前端线程里展开或检查（I 域共同约定） |
| 有界输出与始终可用的停止 | `krino@cfb0019:docs/scope.md:139–140`「Output, progress and messages are bounded, and the stop control stays usable.」；`krino@cfb0019:docs/scope.md:69`「stop first requests cancellation and ends the isolated worker when the job exceeds its limit」；`koine@5e653aa1:docs/architecture/application-platform.md:122` | J04、J07、G05、G10、I09、I10 | 每个结果有上限，超限截断并标明“截断，原有 n”；上限的数值在 0.1 的开工记录写定（G、J 域共同约定） |
| 内存预算来自测量 | `krino@cfb0019:docs/scope.md:140–142`「Memory budgets are set from measurements on real samples; the proof compiler never gets the board's whole nominal memory.」；`krino@cfb0019:docs/scope.md:179–182`；`krino@cfb0019:AGENTS.md:52–54`；`koine@5e653aa1:docs/architecture/application-platform.md:92`「不硬编码未经验证的应用可用容量或把标称容量全部交给证明编译器」 | J06、Z01、Z02、W09 | 0.1 在 Pi 5 8 GB 实测（第 8 题）；文件页与匿名页分开换算，`.olean` 映射退回 `malloc` 时的代价要计入（J06、E09）；研究不写任何数值阈值 |
| Lake 依赖是工作区代码 | `krino@cfb0019:docs/scope.md:143–145`「Dependencies that Lake fetches are workspace code: their sources are checked against locked digests, and they run under the platform's rule for executable code.」；`krino@cfb0019:AGENTS.md:55–57`；`koine@5e653aa1:docs/decisions/0020-krepi-threat-model-integrity.md:59`「X6：wheel 与 Lake 依赖是工作区代码，执行按决策 7」 | W03、W05–W08、Z08 | 依赖、`lakefile.lean`、脚本、插件与外部 C 源码只在 PF-C 或 PF-R 中执行，永不进 PF-K；取依赖是唯一联网的一步（W 域共同约定） |
| 下载的预编译结果不代替本机构建 | `krino@cfb0019:docs/scope.md:68`「downloaded prebuilt results never replace it」；`koine@5e653aa1:docs/architecture/runtime-integration.md:79`「下载预编译结果不能代替本地编译」（legacy） | W10、W09、E05 | Lake 默认会自动下载 Reservoir 或 GitHub 的预编译归档，krino 的环境模板设 `LAKE_NO_CACHE`（W10）；大型库缓存作为依赖分发形式照收窄读法：负责人已定（krino 第 23 题，2026-12-08），工程自己的文件在本机构建，大型库缓存由 krino 主机流水线按端口同一配置构建、krepi 按签名包分发、只用于 PF-C，PF-K 仍检查整个依赖闭包的导出（W10，事实核验） |
| 并行作业与可拆分工作 | `krino@cfb0019:docs/scope.md:70`「Independent compilation units are one kind of work that can be split; krino states which work it splits and tests that the split results are correct」 | J12、J05 | Lake 没有作业数选项，并行度经 `LEAN_NUM_THREADS` 取自作业预算（W 域共同约定、J05） |
| 公开文字不写编号与私有名 | `krino@cfb0019:AGENTS.md:64–68`「Keep milestone, task, proposal and decision numbers, capability and interface codes, stage codes, agent narratives, review histories and evidence ledgers in the project's coordination records outside this repository.」；`koine@5e653aa1:docs/decisions/0029-kamp-krino-kyklo-repositories.md:38`「三个仓库不提私有仓库」 | Z07、Z16、E01、I04 | 立项时转公开（第 6 题）；补丁、配方、契约文字与测试向量都是公开文字；补丁头可以写上游的议题号与 PR 号（E 域共同约定） |

### 按负责人决定的读法

krino 的范围页与 `AGENTS.md` 写于 2026-12-08 的决定之前，有几处要按决定改读。读法只是把决定落到各条，不是新的决定。这些文字由立项后的第一个 krino 任务改写（Z16；`koine@5e653aa1:docs/decisions/0029-kamp-krino-kyklo-repositories.md:57` 的复核条件；kosmo 的 UD-26，现为 DEFERRED，事实核验）。改写之前，域文档引用它们时按下表读。

| 原文 | 原意 | 按决定的读法 |
| --- | --- | --- |
| `krino@cfb0019:docs/scope.md:22–24`「The port of the proof system itself and its component tests belong to the engine's own component, whose repository is an open question below.」与 `:165–170` | 端口归引擎的组件，仓库未定 | 负责人已定（krino 第 3 题）：Lean 引擎移植（含运行库与 Lake）放进 krino；引擎的组件就在 krino 仓库的 `engine/` 下（E01、Z15）。krepi 仍交付平台适配层、sysroot、镜像配方与联合测试，krepi LG14 随之一分为二（E 域概览，研究的推荐） |
| `krino@cfb0019:docs/scope.md:37–40` 与 `krino@cfb0019:AGENTS.md:6–9`：krepi 提供“the build recipes for language engines” | 引擎的构建配方归 krepi | 引擎自己的构建配方（产出对 krepi sysroot 编译链接好的构件）在 krino（E02）；把构件装进只读映像或包的镜像配方在 krepi。分界要写进立项 ADR 并经 Z14 请 krepi 改写计划（[研究时的疑问](#研究时对负责人决定的疑问) 第 3 条） |
| `krino@cfb0019:docs/scope.md:44`、`:50–51`：“the GUI bridge”“reaches the focused region through krepi's GUI bridge” | krepi 的 GUI 桥接 | 按 kosmo 的方向 4，GUI 桥接（IF-13）停用，读作 krepi 的显示与输入设备服务加 kosmo 的显示协议；检查证明命令经 kosmo 的焦点分派到焦点区域，再作为服务请求交 krepi（I12；读法见 `koine@5e653aa1:docs/research/kosmo-target-foundations.md:128`） |
| `krino@cfb0019:docs/scope.md:48`：kosmo 是“the user interface and shell” | 旧称呼 | 读作 kosmo 的显示服务器、GUI 框架与桌面环境（ADR-0033）；krino 0.4 在 kosmo 控件上做证明区域（第 9 题选项文字） |
| `krino@cfb0019:docs/scope.md:52–55`、`:171–174`：kalyx 证书是否使用未定 | 开放问题 | 负责人已定（krino 第 11 题）：krino 在 kalyx 0.4 实例化前表态导出目标；导出的 Lean 文件当普通证明作业检查，不专设版本（Z12） |
| `krino@cfb0019:docs/scope.md:157–159`：Lean 版本、库集与其他证明系统未定 | 开放问题 | 每个 krino 版本锁一个 Lean 稳定版，每个检查点评估换锁，锁龄不超过 6 个月，换次版本经计划变更（负责人已定，krino 第 22 题，2026-12-08；W11）；设备上的形式化系统与版本仍由负责人在 krepi 0.8 队首的 ADR 定（`koine@5e653aa1:plans/krepi-target-v0.8.md:7`）；其他证明系统不在范围（W12） |
| `krino@cfb0019:docs/scope.md:160–164`：产物格式与可信基未定 | 开放问题 | 研究的答案草稿：Y01–Y03 的产物声明与 S12 的可信基声明，1.0 冻结 |
| `krino@cfb0019:docs/scope.md:175–178`：GUI 栈与屏幕键盘未定 | 开放问题 | GUI 栈已由 ADR-0033 定在 kosmo；屏幕与键盘在 kyto（第 12 题的键盘意见经 Z13 交 kyto） |
| `krino@cfb0019:docs/scope.md:153`：流程 4 中 krino 的部分 | 设备流程 | 收据即 krepi 0.8 门第 3 项（第 5 题的展开，负责人已定，krino 第 19 题），由 krepi 编排；收据只引用，不作 krino 门的判据（第 18 题；Z09、Z10） |
| `krino@cfb0019:README.md:86`：写了私有仓库 kyklo 的名字（5 个提交里都有，krino#1、krino#2 的引用指向其中两个） | 公开文字不提私有仓库（ADR-0029:38） | 负责人已定（krino 第 16 题，2026-12-08）：0.1 首个任务删这一行并加 CONTRIBUTING 的私有仓库一节；正式检索模式加 gitleaks 查全部可达提交；负责人接受 PR 引用中只透露“存在 kyklo 仓库”的残留；再转公开并开设置、回读（Z07、Z16） |
| `krino@cfb0019:docs/scope.md:61`：形式化源码是文档中证明单元的源内容 | 单元与 Lean 模块的对应未定 | 负责人已定（krino 第 24 题，2026-12-08）：一个问题的证明单元按文档次序组成一个虚拟模块，导入与选项放问题头（G01–G03） |
| `krino@cfb0019:docs/scope.md:65`、`:78–83`：检查记录与验收 | 只有满足与不满足 | 负责人已定（krino 第 25 题，2026-12-08）：另设“相对于所列假设成立”，只在官方内核接受、con-ron 因非标准公理拒绝作答、分析器列全假设时给出，永不显示为证明通过，受限模式可关掉（S09、S11、I02） |
| `krino@cfb0019:docs/scope.md:67`、`:128–130`：受限模式可以关掉程序执行 | 程序执行的范围未写 | 负责人已定（krino 第 26 题，2026-12-08）：关 PF-R、本机编译、插件与 Lake 脚本；展开期保留并如实声明（Y09、I11） |
| `krino@cfb0019:docs/scope.md:68`：下载的预编译结果不代替本机构建 | 不接受下载的缓存 | 负责人已定（krino 第 23 题，2026-12-08）：收窄读法，见上表“下载的预编译结果不代替本机构建”一行（W10） |
| `krino@cfb0019:docs/scope.md:85–100`：PF-C 的权限 | 执行权的默认未写 | 负责人已定（krino 第 27 题，2026-12-08）：文档内证明单元的 PF-C 默认不授执行权，只在 Lake 工程中授予，需要的报 `NeedsExecRight`（J01、Y11） |
| `koine@5e653aa1:docs/architecture/interfaces.md:40`：IF-25 的规定者由 kalyx 0.7 实例化之前的分界 ADR 定 | 规定者未定 | 负责人已定（krino 第 10 题）：证明一份由 krino 规定、kosmo 会签；同时改 `interfaces.md` 的规定方一句（事实核验）。分界 ADR 的参与方不含 krino，这一句不改就与现行规定冲突 |

不变式本身不因这些决定改变，只是执行者与位置换了。

## 共同的理论基础

各域文档的“理论基础”只写本代码特有的部分；下列六项是跨域共同的。

### 依值类型论与 Lean 内核

- **原理。** Lean 4 的逻辑是带宇宙层级、归纳类型、商类型与定义上的证明无关性的依值类型论；命题即类型，证明即项，“检查一个证明”就是检查一个项的类型等于所述命题。de Moura 与 Ullrich 的系统说明把 Lean 4 写成用 Lean 自己重新实现的定理证明器与编程语言，带生成 C 代码的新编译器（CADE 2021，检索摘要）。内核只做类型检查与定义相等的判定；展开器、策略、元程序与类型类推导都在内核之外，产出的项最终交内核检查。
- **可判定性的边界。** Carneiro 的论文区分“理想的”定义相等（传递、满足主语归约、不可判定）与实现所用的“算法的”定义相等（可判定、不传递），并证明理想的类型检查不可判定（M.S. 论文，CMU，2019；检索摘要，原文未读）。实践中的含义是：两个独立的检查器在病态输入上可能给出不同的回答，或因资源上限拒绝作答，而不是“必有一方出错”。上游 2026-08-31 起的内核逻辑翻新（lean4#14977，2026-12-08 仍 open）以“可判定且传递的定义相等”为目标之一（调研报告，已核实）。
- **在 krino 的落点。**
  - 检查结论至少四值（接受、拒绝、拒绝作答、出错），不能压成布尔（S11、I03）。
  - 两个检查器结论相反时按拒绝处理并登记一条发现（S06，研究的推荐），因为不一致本身是值得追查的事实。
  - 资源上限下的“拒绝作答”与“拒绝”分开，资源错误不是“未通过”（J 域共同约定，引 `koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:986`）。
  - 内核逻辑每月可能变化，导出格式随之升版（3.1.0 到 3.2.0，事实核验）；版本钉住与升级演练是常规工作（W11、E19、S06）。
- **公理。** Lean 的标准公理是 `propext`、`Classical.choice`、`Quot.sound`；`sorryAx` 表示未完成；名字含 `_native` 的公理表示原生求值（调研报告，已核实）。默认验收策略只认三条标准公理（第 4 题）。`#print axioms` 对导入的声明读 `.olean` 里预先算好的清单，不能作验收证据（事实核验），所以公理分析在 PF-K 中对导出重新计算（S07）。
- **涉及的域。** S（S04–S09、S11）、G（G04、G05 的“展开不是检查”）、W（W11）、E（E19）。

### de Bruijn 准则与小可信核

- **原理。** 一个证明系统若能把证明以完整的低层形式保存下来，交给一个小的独立程序检查，就说它满足 de Bruijn 准则（Barendregt 与 Wiedijk 2005 的表述，检索摘要；Paulson 2022 的博文把它与 LCF 架构对照，检索摘要）。Pollack 1997 的论证是：相信一个机器检查的证明，可以归结为相信检查器的实现，以及它读到的就是那个证明（检索摘要）。这条准则使前端、策略与元程序都可以很大、可以出错，只要最后那个小检查器是对的。
- **在 krino 的落点。** 负责人第 4 题的立场就是这条准则在系统层的落实：
  - 证明对象是官方 NDJSON 导出，不是前端的内存表示（S01、S14）；
  - 两个来源不同的检查器读同一份封存字节，都接受才算（S04–S06）；
  - 分析器与陈述对照也读同一份字节，不信 PF-C 的自述（S07、S08）；
  - PF-C 运行用户与依赖的元程序，能用 `debug.skipKernelTC` 或 `addDeclWithoutChecking` 不经内核加声明（调研报告，已核对源码），所以 PF-C 的任何“已检查”都只是待核对的声明（S 域共同约定）。

  krino 自己写进逻辑可信基的代码（版本头与摘要核对、合成、分析器、陈述对照、策略判定、记录产出）研究推荐放在一个 crate 中、控制在数千行以内并单独审查（S12）。
- **两个检查器为什么比一个好。** v4.32.2 修复的内核可靠性问题“即使用 comparator 也能利用”（`koine@5e653aa1:plans/krepi.md:263`），而 nanoda 不受影响（调研报告，已核实）：前端与官方内核共有的缺陷，只有异源的检查器能挡。con-ron 经 Aeneas 证明精化 con-leche 的纯检查器，con-leche 有集合论模型的一致性证明（事实核验）；这降低了 con-ron 新且由 AI 编写的风险，但不消除它。
- **准则挡不住的。** 准则保证“检查的是这个项、它有这个类型”，不保证“这个类型就是使用者想证的命题”。陈述对照（S08）挡得住“证明侧换了命题”，挡不住“陈述本身写错”；后者只能靠人读陈述，记录中写出检查器从导出渲染的命题文本供核对。
- **涉及的域。** S（全部）、J（J01、J09）、W（W05、W14）、Y（Y07）、Z（Z03、Z08）。

### LCF 风格

- **原理。** LCF 架构把定理做成一个抽象类型，只有内核中的少数推理规则能构造它的值，因而任何证明程序（策略）都不能伪造定理；它不保存证明对象，可信性来自类型系统的封装（Edinburgh LCF，Gordon、Milner 与 Wadsworth 1979，未核对；HOL Light 是这一路线的代表，内核很小，未核对）。Paulson 认为 LCF 架构是 de Bruijn 准则之外的另一种选择，而不是它的实现（2022 博文，检索摘要）。
- **对 krino 的意义。** Lean 不是 LCF 式的：它保存证明项，内核独立检查。所以 krino 能做“导出后由别的程序重查”，LCF 式系统一般做不到（它们要么另做证明记录，要么信任运行时的类型封装）。反过来，LCF 的教训仍适用于 krino 自己的代码：
  - 结论的类型只能由一个地方构造。研究的推荐是“满足”的验收结论只能由策略判定函数产出，非法组合（如“出错且满足”）在类型上排除（S11）。
  - 认证端点之外的任何进程都不能产出可提交的结论（J09）。
  - 状态词汇由 krino 定义，kosmo 只给样式，“证明通过”的样式不能由工作进程的数据触发（I02、I07）。
- **涉及的域。** S（S09–S11）、J（J09）、I（I02、I03、I07）。

### 证明对象的独立检查

- **原理。** 独立检查要三件事：一种与前端内存表示无关的证明对象格式；读这种格式的检查器；以及把“检查的是哪一份”固定下来的手段。Coq/Rocq 的 `coqchk`、HOL Light 的证明记录与 Metamath 的 `.mm` 文件都是“检查器读一种与前端内存表示无关的文本或文件格式”的先例；Metamath 的格式本身就是规范，最接近“格式即证明对象”（S01 所引，检索摘要）。
- **Lean 的现状。** v4.35.0 起工具链随包附带导出器 `leanexport`、`leanchecker --from-export` 与外部检查器，并新增 `lake check`、`lake comparator`（事实核验）。NDJSON 导出有规范文件，首行是 `meta` 版本头，但它不是语言规范的一部分；两个检查器都不读版本头，“不认识的格式版本就拒绝”只能由 krino 自己做（S 域共同约定，已核实）。`leanchecker --from-export` 不限制公理，`axiom bad : False` 也会被接受，必须靠分析器挡住（S05，已核实，依源码）。
- **在 krino 的落点。**
  - 封存对象取 PF-C 交给 PF-K 的那份字节本身，记 SHA-256，PF-K 入口流式重算（S03）；
  - 只导目标声明及其依赖闭包，另导陈述侧，供陈述对照（S02、S08）；
  - 检查记录绑定检查器的名字、版本与二进制摘要、导出格式与导出摘要、命题、依赖与锁定摘要、公理、未完成项与策略（S10）；
  - 记录 v0 的规范化，研究推荐 JSON 加 RFC 8785（JCS），与 koine 台账导出所用的规范化相同（S10；`koine@5e653aa1:docs/decisions/0078-koine-table-spec.md` 决策 9）。
- **涉及的域。** S（S01–S03、S07、S08、S10）、E（E13）、W（W14）、Z（Z03）。

### 可复现构建与内容寻址

- **原理。** 可复现构建指同样的源、构建环境与步骤，任何一方都能重建出逐位相同的产物；三个条件是输入固定、工具固定、过程不取不受控的环境（reproducible-builds.org 的定义，未核对原文；W07 所引）。内容寻址用抗碰撞散列的摘要指称字节序列，摘要相同即视为同一对象，绑定只需传摘要，验证只需重算（S03）。“结果是输入的函数，任一输入的摘要改变则结果作废”是构建系统（Lake、Bazel、Nix）判定是否重建的同一原理（S13）。
- **在 krino 的落点。**
  - **上游基线写全。** 标签加 40 位提交，并记源码包的 SHA-256；标签可以移动，`.olean` 头记的是提交（E 域共同约定、Z15）。
  - **githash 保持上游值，身份另记。** Lean 的 `githash` 取自构建树 git 的 HEAD，不看未提交的改动（`src/cmake/Modules/GetGitRevisionDescription.cmake:84`，已核对源码）。负责人已定（krino 第 21 题，2026-12-08）：只用格式中立的补丁，githash 保持上游值、可复用官方缓存。所以端口在上游标签的克隆上把补丁序列应用到工作树而不提交，产物的 githash 等于上游提交；端口构件与官方构件的区分不靠 githash，而靠构件清单的摘要（补丁序列摘要、构建档、sysroot 与 GMP 的摘要，E01、E02）。研究起初推荐“逐个提交、githash 可辨”，负责人第 21 题没有采纳（E 域共同约定）。
  - **离线与锁定。** 取依赖是唯一联网的一步；构建、导出、运行与检查都不联网；Lake 作业加 `--rehash`，不信残留的 `.hash` 文件；依赖另记一个 SHA-256 的源树摘要，不替换 Lake 的锁定（W 域共同约定、W03、W07）。
  - **陈旧按摘要判定。** 检查记录绑定整个依赖闭包，任一输入改变即陈旧；模块化的陈旧（只在导入的陈述改变时）在 1.0 之前不做（S13，研究的推荐）。陈旧不改写结论，重算只由显式命令触发（G11）。
  - **未知。** `.olean` 与导出是否逐字节确定，研究没有测【未知】，S03 与 Z01 的测量项里有它。
- **涉及的域。** E（E01、E02、E19）、S（S03、S10、S13）、W（W03、W07、W10、W11）、G（G01、G11）、Y（Y04）、Z（Z15）。

### 能力与最小权限

- **原理。** 最小权限原则要求每个程序只持完成任务所需的最少权利（Saltzer 与 Schroeder 1975，未核对）。把一条逻辑上的信任界线变成操作系统的进程界线，是权限分离的通常做法；krepi 的研究把这条话写成：`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:955`「把编译、运行、检查分成三个进程是把这条逻辑上的界线变成操作系统上的界线」。在 capability 系统中，子进程能做什么由它拿到的能力决定，而不是由它自称要做什么决定（W06 所写）。
- **在 krino 的落点。** 机制全在 krepi，krino 只写它要什么：
  - **执行权。** ADR-0020 决策 7：只有带执行权的内存对象能映射为可执行；可写文件、匿名内存与 JIT 的执行权由 supervisor 按会话、工作区或作业授予，受限模式撤回；产生检查结论的 PF-K 不持有可执行内存 capability（`koine@5e653aa1:docs/decisions/0020-krepi-threat-model-integrity.md:51`）。krepi SL04 的策略表把“文档内作业”列为不授予、“编程与证明工作区的编译与运行作业”列为授予、“证明检查”列为永不授予（`koine@5e653aa1:docs/research/krepi-target/sl-security-lifecycle.md:347`）。
  - **PF-C 两档。** 负责人已定（krino 第 27 题，2026-12-08）：文档内证明单元的 PF-C 默认不持执行权，遇到需要执行权的工程（插件、`precompileModules`、构建时运行刚编出的可执行文件）报 `NeedsExecRight`；只在 Lake 工程（编程与证明工作区）中授予（J01）。IR 解释执行不做运行时代码生成，不需要执行权，但仍执行使用者的程序，受限模式要在服务入口拦（Y02、Y09）。
  - **PF-K 布局。** 研究推荐由一个很小的协调进程持提交权，两个检查器与分析器各在一个无执行权的子进程里读导出；单个子进程被攻破不能单独造成“接受”（J01）。
  - **认证不等于正确。** 认证端点只说明结论来自哪个进程（J09、S12）。
- **主机期。** 主机上没有这些机制，三类角色只模拟次序与状态，所有记录写“主机、未隔离”；这是负责人第 1、9 题下的必然，不是缺陷，但不能写成安全声明（J01、Y 域共同约定）。
- **涉及的域。** J（J01、J05、J08、J09）、Y（Y09、Y11）、E（E13、E14）、W（W05、W06）、S（S04、S05、S12）、Z（Z08）。

## 共同先例与许可状态

krino 以 MIT 发布（`krino@cfb0019:LICENSE`，版权行“Copyright (c) 2026 The casξ Authors”），立项时转公开（负责人已定，krino 第 6 题）。krino 还没有自己的依赖放行规则：现在只有 `xtask/` 一个独立工作区，依赖两个精确锁定的包（Z15，已核实）。研究的推荐是 Z15 照 kosmo、krepi 的做法写一张放行清单，每个依赖写许可与允许使用它的 crate；`krino-check` 的依赖最少，原则上只许序列化与摘要（Z15）。

krino 与 kosmo 不同的地方是它要**分发**大量非 MIT 的上游代码：Lean 的端口（补丁、构建配方与构件）在 krino 仓库里（第 3 题），检查器二进制随只读映像或签名包交付（E13）。所以下表“能怎样用”一列除“只借设计”外，还有“照许可修改与再分发”。下表的许可是研究时的记录，没有另行在线核对的照录原标注；“能怎样用”一列是研究的判断，不是法律意见。

| 先例或组件 | 对 krino 是什么 | 许可状态（研究时的记录） | 能怎样用 |
| --- | --- | --- | --- |
| Lean 4（运行库、前端、内核、编译器、`leanc`） | 端口的对象（E 域）；PF-C 的前端；官方内核 | Apache-2.0（调研报告的仓库元数据，已核实） | 照许可修改并再分发；被改的文件要写明改动（Apache-2.0 第 4 条 (b)，E 域共同约定，未核对条文）；补丁按可上游化的方式写，逐个登记许可（E01） |
| Lake | `lake` 程序的移植（E16）与 Lake 工程的语义（W 域） | 随 Lean 仓库，Apache-2.0（同上） | 同上 |
| `leanexport`、`leanchecker`、`leanchecker-paranoid`、`lake check` 与 `lake comparator` | 导出器、官方内核检查器、上游的检查沙箱 | Apache-2.0；独立的 lean4export、lean4checker、comparator 仓库已写弃用或迁移说明（调研报告，已核实） | 主机期取钉住发行包中的二进制；设备上由 E13 构建；`lake comparator` 只取部件，以 krepi 的受限 worker 代替 bubblewrap（W14） |
| con-ron | 指定检查器之一（第 4 题） | Apache-2.0；2026-09-13 建仓；代码由 AI 在 Lean FRO 的人员监督下编写；经 Aeneas 证明精化 con-leche 的纯检查器（事实核验、调研报告，已核实） | 主机期用发行包中的二进制；设备构建关 mimalloc（`--no-default-features`），依赖离线 vendor（E13）；不把上游源码复制进 krino（Z15） |
| con-leche、con-agua | con-ron 精化的规格实现；经验证编译器产生的汇编检查器 | Apache-2.0（调研报告，已核实）；con-agua 只在 Kernel Arena 登记、不随包附带 | 不是指定检查器；con-leche 只作 S06 讨论中“检查器落后时”的参照，研究不推荐它作替补 |
| nanoda、lean4lean | 另两个外部检查器 | Apache-2.0（调研报告，已核实）；v4.36.0 随包附带，2026-11-30 起 master 暂停附带（lean4#16903，事实核验） | S06 的替补候选；Mathlib 每天用 nanoda 检查整个 Mathlib 的导出（调研报告，已核实） |
| Lean Kernel Arena | 检查器的公开测试集与结果 | Apache-2.0（调研报告，已核实）；`results.json` 的运行在 amd64 的 8 核 16 GB runner 上（事实核验） | 测试集的子集进 Z03 的语料；性能数据只作量级参考，不能搬到 Pi 5 上作预算 |
| SafeVerify | 比较两个 `.olean` 的验证工具，只许三条标准公理、不许 `partial` 与 `unsafe` | Apache-2.0（调研报告，已核实） | 只借策略的设计（S09）；它读 `.olean`，与第 4 题不同 |
| Mathlib、Batteries、Aesop、Qq、Plausible | 大型库与其依赖；W09 的测量对象 | Apache-2.0（W12，GitHub API 2026-12-08，已核对） | 各版的门不依赖整库 Mathlib（第 8 题）；只作条件能力与测量对象；不进仓库（Z15） |
| libuv | Lean 运行库自 v4.12.0 起的硬依赖（E04） | MIT（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1459` 转引，已核对） | 研究的推荐是补丁路线：只单独编入它的错误名与文字表（几百行），不链接整个 libuv（E04）；保留版权声明 |
| GMP | 大数实现的选项之一（E05） | LGPLv3 或 GPLv2，由接受者选（同上，已核对） | 负责人已定（krino 第 21 题，2026-12-08）：开 GMP，与官方发行包相同（官方包静态链入 GMP 并附 `lib/libgmp.a`，`LICENSES` 第 1176 行写 LGPLv3）。静态链接进分发的二进制要满足 LGPLv3 第 4 条的可重链接与安装信息义务，经 Z14 首批请 krepi 列进 SL23 的许可分析（E05、Z15）；GPLv2 一支与 Lean 的 Apache-2.0 不相容，只取 LGPLv3 |
| OpenSSL 3 | v4.32.0 起的构建期硬要求，master 将链入 libcrypto（E05） | Apache-2.0（同上，已核对） | v4.36.0 只满足构建期；上游改为运行时依赖时与 krepi 的 TLS 库共用（E05、E19） |
| mimalloc、CaDiCaL | 分配器（默认开）与 `bv_decide` 所用的 SAT 求解器 | MIT（E05，凭已有知识，未核对） | 研究推荐设备上关 mimalloc（两个 BSD 移植都关）；CaDiCaL 照编，裁掉要在 E17 声明 |
| libc++、libc++abi、libunwind | Lean 的 C++ 运行库切片（E03） | LLVM 的许可（Apache-2.0 加 LLVM 例外，凭已有知识，未核对） | 0.4 起研究推荐改用 krepi 的 C++ 运行库，不再自带（E03） |
| leantar | Lake 与 Mathlib 缓存的打包工具，构建时下载预编译二进制（调研报告，已核实） | 研究没有记录许可 | 只影响缓存功能；krino 设 `LAKE_NO_CACHE`，设备上要从源码构建或不带（E02、W10） |
| VS Code 的 Lean 4 扩展与 infoview | 交互取数、目标视图与缩写输入的先例 | Apache-2.0（I08，已核对 `leanprover/vscode-lean4@1ff3e6b8`） | 缩写表数据（1,865 项）可以照许可取用：单独放数据目录，附上游许可文本与来源提交（I08，研究的推荐）；界面只借设计 |
| Lean 4 web editor（lean4web） | 服务端运行 Lean、浏览器显示的先例 | 研究没有记录许可 | 只借设计；它是“远程计算”，krino 范围页不以它代替本地链 |
| FreeBSD ports 与 NetBSD pkgsrc 的 `math/lean4` | Lean 4 树外移植的补丁先例（每个稳定版都跟进） | 研究没有记录许可 | 只作补丁的参照与规模校准；krino 的补丁自写（E01） |
| Isabelle/jEdit 与 PIDE、Coq/Rocq 与 jsCoq、Agda、HOL Light、Metamath | 异步文档模型、句子级文档、交互模式、LCF 内核、格式即规范等设计先例 | 研究没有记录这些项目的许可 | 只借设计 |
| DOMjudge、Codeforces、AtCoder 一类评测平台 | 编译、运行与评测分开，结论由评测机提交 | 专有或另有许可，研究没有逐项核对 | 只借设计 |

另几点：

- **随映像分发的二进制要带许可文本。** 检查器、`lean`、`lake` 与运行库以二进制形式进只读映像或签名包，Apache-2.0 与 LGPL 的分发义务（许可文本、NOTICE、可重链接）落在打包一方；krino 的构建配方要产出许可清单，镜像配方在 krepi（E01、E02，研究的推荐）。
- **AI 写的检查器。** con-ron 与 con-leche 都由 AI 在人员监督下编写（事实核验）。这不影响许可，但影响信任：它是负责人第 4 题要求两个检查器都接受的背景之一，也是 S06 钉住表与升级演练的理由。
- **上游工具快速并入核心。** lean4checker、lean4export 与独立的 comparator 在 2026 年内先后并入 Lean 核心并归档或写弃用说明（调研报告，已核实）。krino 一律取钉住发行包中的工具，不依赖这些独立仓库。

## 分阶段的案例与教训

研究考察了形式化工作台、证明检查流水线与 Lean 平台移植怎样分阶段长出来：按什么顺序做，在哪里返工，什么被放弃。案例取自 8 份域文档与调研报告的“实际应用”，核对标注照录；研究没有构建或运行任何案例的代码。教训中对应 krino 的落点按负责人已定的六版（第 5 题）与各项决定（第 1–12、16–29 题）写。

### Lean 4 web editor

- **概况。** 浏览器中的 Monaco 编辑器加 infoview；一个编辑缓冲对应服务器上的一个文件，Lean 服务端在服务器上以 bubblewrap 启动（lean4web README，2026-12-08 读，已核对；G01 所引）。
- **做法。** 计算在远端，客户端只显示。不受信任的代码由服务器一侧的沙箱关住。
- **对 krino 的教训。** 它正是 krino 范围页排除的形态：`krino@cfb0019:docs/scope.md:122–123`「computing on another computer and sending the answer back never replaces it」。可借的是“服务端运行不受信任的代码时先关进沙箱”：上游语言服务器明写假定编辑器中打开的代码可信（`lean4@v4.36.0:src/Lean/Server/README.md:38`，G 域已核对），所以 krino 的交互展开会话是 PF-C 作业，带预算与取消（G09、J02）。主机期的行模式与录制包（I01、G13）也只是开发辅助，不是“远程计算”的替代。

### VS Code 的 Lean 扩展与 infoview

- **概况。** 官方编辑器扩展，经语言服务器取诊断与目标，infoview 显示光标处的目标；结构化目标经 RPC `Lean.Widget.getInteractiveGoals` 取得，`$/lean/plainGoal` 只给排版好的字符串（G04，已核对源码）。缩写输入以 `\` 为引导，默认急切替换唯一确定的缩写（I08，已核对）。
- **做法。** 结论只在编辑器进程内显示，没有提交与核对的环节；编辑器的勾号只说明前端没有报错。
- **对 krino 的教训。**
  - 目标与诊断的取数以 LSP 为主（含 RPC），前端 API 作备用（G08，研究的推荐）。
  - 位置是 UTF-16、没有协商，换算必须由 krino 做（G07）；kosmo 的 UD-20 可据此满足解除条件，关闭由 kosmo 登记（事实核验）。
  - 打开文件时 worker 会调 `lake setup-file` 现场编译依赖，krino 以 `dependencyBuildMode` 设为 never 关掉（G08、G09，研究的推荐）。
  - 勾号不是检查。Lean 参考手册的梯子把“编辑器勾号”放在最低一级，最高一级是可信挑战加 `lake comparator --paranoid`（调研报告，已核实）；krino 的默认策略对应梯子的顶层，但以 krepi 的受限 worker 代替沙箱（S09）。
  - 数据形态。infoview 的结构化目标说明骨架（情形名、假设组、结论）不用从字符串里解析（G04）。

### jsCoq 与 Coq/Rocq

- **概况。** jsCoq 把 Coq 编进浏览器在本地算（凭通行资料，未核对）；Coq/Rocq 另有离线检查器 `coqchk`（S01 所引，检索摘要）。
- **对 krino 的教训。** 与 lean4web 相反，jsCoq 是“在本地算”的先例：把证明助手搬到一个新的运行环境，是完整移植前端与运行时，而不是只搬检查器。Lean 官方 v4.16.0 起停发 WebAssembly 版本（调研报告，已核实），说明连上游也不维持一种可移植的执行形式（Y03）。krino 把“前端在设备上”（L1）与“检查器在设备上”（L1″）分开登记，两者都要，前者不能用后者代替（E17）。

### Isabelle/jEdit 与 PIDE

- **概况。** PIDE 把证明文档建模为一组命名节点，每个节点是一列可编辑的命令，带异步的执行；证明器在后台持续处理文档的各个版本，前端只显示与当前版本相符的结果；PIDE 同时服务 jEdit 与 VS Code 前端（Wenzel，ITP 2014，检索摘要）。Isabelle 另把展开结果存成 session heap（未核对细节）。
- **做法。** Wenzel 的论文主张以面向文档的异步模型取代证明助手的读入-求值-打印循环；编辑不锁源文本，慢的工具可以等（检索摘要）。
- **对 krino 的教训。**
  - “结果只对源版本显示”与 PIDE 同构；Lean 的语言服务器走的就是这条路线，REPL 是旧路线，所以交互取数选语言服务器（G08）。
  - 研究推荐的“一个问题的证明单元拼成一个虚拟模块、命令是展开的单位、单元是保存的单位”与 PIDE 的命令列同构（G01）。它决定证明单元在文档中的语义，负责人已定（krino 第 24 题，2026-12-08）：一个问题的单元组成一个虚拟模块。
  - session heap 与 `.olean` 都是缓存而不是可交换的值（G03），这与第 4 题“`.olean` 只作 PF-C 一侧的缓存”一致。
  - PIDE 不分权，结论只在编辑器进程内显示（J01 所引）。krino 多出的分权与提交一层来自文档要保存“明确的结果状态”（krino 范围页 :153）。

### Agda

- **概况。** 编辑器经交互模式与 Agda 进程通信，高亮信息由进程在类型检查后给出（未核对）；程序经 GHC 后端译成 Haskell 再调用 `ghc`，另有 JavaScript 后端（Agda 文档，检索摘要）。
- **对 krino 的教训。** 语义高亮由证明器给出，而不是靠词法着色：Lean 的语法可以扩展，纯词法高亮不够，语义记号由服务端给出（G12）。程序生成走“生成另一种源语言、再交外部编译器”，与 Lean 的 C 路线同构；krino 范围页要求 C 路线完成本机编译链接（Y01）。

### Metamath

- **概况。** 证明文件的格式本身就是规范，有多个独立实现的验证器（metamath.exe、mmverify.py 等）互相印证（S04 所引，检索摘要）。
- **对 krino 的教训。** “一种格式加多个检查器”是老做法，前提是格式有独立于实现的规范。Lean 的 NDJSON 导出有规范文件，但不是语言规范的一部分，且两个检查器都不读版本头；所以 krino 要自己按钉住表核对版本头（S01），并在每次换锁时由升级演练重核（E19、S06）。

### HOL Light

- **概况。** LCF 式的定理证明器，以小内核著称（凭通行资料，未核对）。
- **对 krino 的教训。** 小内核是可信性的一种来源，独立检查是另一种（见 [LCF 风格](#lcf-风格)）。krino 自己写进逻辑可信基的那部分代码要像 LCF 内核一样小而集中（S12，研究的推荐）；结论类型只能由策略判定函数构造（S11）。

### Mathlib CI

- **概况。** Mathlib 禁用 `native_decide`，并有提醒用的 linter，注释写明 CI 中的 lean4checker 才是兜底；每天 00:00 UTC 跑 `leanchecker --fresh Mathlib` 与 `Batteries`，并用 nanoda 检查整个 Mathlib 的导出；构建在 landrun 网络隔离下进行，CI 先用 curl 验证隔离有效（mathlib4@`6ac5f8c0` 的 `daily.yml`、`build_template.yml`，调研报告，已核实）。
- **做法。** 增量构建在每个 PR 上做，整库的独立检查每天单独做；两个检查器是独立的 CI 作业，没有合成规则（S06 所引）。
- **对 krino 的教训。**
  - “先导出、再由外部检查器读”是上游日常在用的流水线，不是研究的设想（S01）。
  - 整库检查是数据中心级的作业：Mathlib 的导出 5.89 GiB（Arena 写 MB，实为二进制单位，事实核验），官方内核在 Arena 上 2234.4 s、9.90 GiB，con-ron 171.6 s、4.10 GiB（事实核验，amd64 runner）。这是负责人第 8 题“门不依赖整库 Mathlib”的背景；krino 的大语料与端口构建放进周期作业，托管 CI 的每个 PR 只跑小语料（Z05，研究的推荐）。
  - 网络隔离要先验证有效再构建，krino 的“取依赖是唯一联网的一步”同理（W 域共同约定）。
  - 两个检查器在 Mathlib 中只是并列的作业；krino 要写出合成规则（S06）。

### 竞赛评测平台与 comparator

- **概况。** `lake comparator`（原独立的 comparator）为 AIMO 一类竞赛设计：题面由出题方给出，挑战文件固定陈述，判定只检查提交的证明是否证明了同一陈述且只用允许的公理（调研报告，已核实）。它的前提写作“Lean 内核是对的；有 `external_kernels` 时，可降为至少一个内核是对的”，`--paranoid` 用随包的全部检查器、全部接受才算（S06 所引，已核对）。一般的程序评测平台把编译错误、答案错误、超时、超内存、运行错误分开，结论由评测机提交，被评测的程序没有写权（J、Y 域所引，凭通行资料，未核对）；AtCoder 2025-10 的评测系统更新加入了 Lean（检索摘要）。
- **对 krino 的教训。**
  - 陈述对照与“题面由谁写”是两件事：krino 的陈述侧导出挡得住“证明侧换了命题”，挡不住陈述本身写错（S08）；学习活动中的参考答案或评分不是形式证明（krino 范围页 :112–:114，I11）。
  - krino 的规则与 `--paranoid` 同构，但只用两个检查器（第 4 题），不按多数表决，任一方的“接受”压不过另一方的“拒绝”（S06）。
  - 资源结局与语义结局分开：超时、超内存、被停止不是“未通过”（J03、J05）；编译错误是与运行结果分开的结论（Y05、Y06）。
  - 结论由评测机提交、选手程序无写权，对应 PF-R 无提交权、只有认证的检查会话提交（J01、J09）。

### Kernel Arena 与随包检查器的更替

- **概况。** v4.35.0（2026-10-12）随包附带 lean4lean、nanoda、con-leche、con-ron、`leanchecker-paranoid`，并新增 `lake check`、`lake comparator` 与 `--from-export`；v4.34.0 还没有 LeanExport；2026-11-30 合并的 lean4#16903 因 nanoda 与 lean4lean 没跟上内核翻新而暂停在 master 上附带它们（事实核验）。Kernel Arena 2026-01-06 建仓、每日运行（调研报告，已核实）。
- **对 krino 的教训。** 检查器生态在几个月内大变：新检查器出现、旧检查器暂停、独立工具并入核心。所以：
  - 每个 krino 版本钉住所锁 Lean 版本随包的检查器组合，换锁时一起换（S06、W11）；
  - 检查器落后时要有退路，研究写了替补与“拒绝作答如实记录、不降级为通过”的规则（S06）；
  - 按月的升级演练要看三件事：补丁前移、导出格式是否升版、随包检查器是否变化（E19、W11）。

### Lean 到新平台的移植：WebAssembly、musl、BSD 与 Windows

- **WebAssembly（Emscripten）。** 运行库保留 `LEAN_EMSCRIPTEN` 分支：libuv 只编译不初始化、线程号为 0、栈信息用 Emscripten API、`dlsym` 靠 `MAIN_MODULE=2`；发行在 v4.16.0 起停止，CI 作业注释掉（调研报告，已核实）。被注释掉的交叉作业“stage0 用主机编译器、按目标的字长与大数配置（`-m32`、`USE_GMP=OFF`、`MMAP=OFF`）构建，以保证 `.olean` 兼容”（调研报告，已核实）。
- **musl 与 Alpine。** 上游 RFC lean4#2931“release musl binaries”于 2024-10-25 以 not planned 关闭，理由是平台清单已长、改运行库时逐平台验证费时，且 libuv 在 musl 上只是 Tier 2；2025-09 维护者建议社区自建，2026-04 社区尝试卡在构建错误（调研报告，已核实）。Alpine 上 `lake new` 曾失败（2023 Zulip，检索摘要）。
- **FreeBSD 与 NetBSD。** 树外移植各带十几个补丁、长期跟进：FreeBSD ports 当天跟到 4.36.0，`files/` 下 21 个文件，4,568 个测试中 2 个失败，mimalloc 默认关；NetBSD pkgsrc 到 4.35.0，8 个补丁，含“在 fork 之前构造好环境”；上游的 NetBSD 修补 PR 四个多月未合（调研报告，已核实）。
- **Windows。** 上游维护的唯一非 Unix 平台（调研报告，已核实）。
- **先例的空白。** 没有找到把 Lean 4 移植到非 Unix 内核、自研 libc 或无 libc 环境的先例（调研报告，未知或未找到）。
- **对 krino 的教训。**
  - 平台分支宜仿 Windows 与 Emscripten 加一个平台宏，不改 Linux 分支（E01、E02）。
  - 格式相关的补丁（大数编码、`.olean` 基址）必须同时进主机 stage1 与目标运行库，平台补丁只进目标；混淆两类是交叉构建最常见的错误来源（E 域共同约定，推断）。
  - 上游不急于合平台补丁，跟进按月发生：“跟进本身不贵，贵在第一次”（W11 所引 FreeBSD 的节奏）。负责人第 3 题的选项文字写明“krino 要承担按月跟进补丁”，E19 把它做成例行演练并记账。
  - 没有先例意味着规模未知：E 域的每个补丁规模都标【未知】，风险草案的移植规模风险由 E17 的逐层声明与 E02–E10 的试构建降级，不能先承诺。
  - 官方只支持 glibc Linux、macOS、Windows（调研报告，已核实），krepi 的原生路径不在其中；所以 L7（官方 Linux 发行包经 krepi 的兼容层运行，E20）是一条独立的、成本不同的路线，两条路线的 `.olean` 不混用；第 21 题之后两者的 githash 与大数标志相同，装载器不会拒绝，所以靠安装目录与构件清单分开（E20）。

### 跨案例的规律

1. **证明对象外置，检查器独立。** 从 Metamath、`coqchk` 到 Mathlib CI 与 comparator，能被外人复核的结论都靠一种与前端内存表示无关的格式加独立检查器；只在编辑器里显示的结论（infoview、PIDE）没有提交与核对。
2. **多检查器要有合成规则。** comparator 的 `--paranoid` 写了“全部接受才算”；Mathlib 的两个检查器只是并列的作业。规则不写，两个检查器就只是两份日志。
3. **上游工具链变得快。** Lean 每月发版，次版本都有破坏性变更（事实核验的更正）；检查器、导出格式与检查命令在 2026 年内都变过。钉住加演练是唯一稳妥的跟法。
4. **远程计算与本地计算是两种产品。** lean4web 与 jsCoq 代表两极；krino 范围页选了后者，代价是整套引擎的移植。
5. **平台移植的成本在跟进，不在第一次构建之后的某一刻结束。** BSD 移植每个稳定版都要更新，上游不急于合平台补丁；WebAssembly 版连上游也停了。
6. **资源结局与语义结局分开。** 评测平台与外部检查器（拒绝作答是第三值）都分开它们，把资源上限压成“拒绝”会误导。
7. **结论的写权在评测一方。** 评测平台、comparator 的沙箱、krepi 的 PF-K 都是“被检查者不能写结论”。

### 对 krino 分阶段的教训

三份草案各给过一种版本结构：依赖草案四版（0.1 只写文档与表态）、风险草案七版加 1.0（先探针，L1 前移）、价值草案六版（0.2 是主机上的 kosmo 窗口，0.3 可选）。负责人取了六版（第 5 题），与三者都不同：0.2 是运行库端口配 krepi 0.4，0.3 是设备上的前端与检查器配 krepi 0.7。下表写每条教训在采用的结构中的落点，以及与草案读法的差别。

| 教训 | 案例 | 采用的六版中的落点 | 与草案读法的差别 |
| --- | --- | --- | --- |
| 先在主机上把检查链做对，再上设备 | Mathlib CI、comparator、lean4web 的反面 | 0.1 主机检查台：展开、导出、双检查器、分析器、陈述对照、记录与策略 v0（第 1 题） | 依赖草案的 0.1 只写文档、0.2 才做主机检查链；价值草案与采用的一致 |
| 平台移植从最小可跑的一层开始 | Emscripten 的交叉作业、BSD 移植 | 0.2 只做 L0（主机生成 C、交叉编译、静态链接），配 krepi 0.4 的 Lean 首样例 | 三份草案都推荐端口不进 krino，因而没有“运行库端口”这一版；负责人取端口进 krino（第 3 题） |
| 前端与检查器分开登记，都要 | jsCoq、Lean 的 WebAssembly 停发 | 0.3 交 L1、L1′、L1″、L4；con-ron 的组件测试可先在 0.2 | 风险草案推荐把 L1 前移到 krepi 0.7 或更早，与第 5 题的展开“L1 可先在 krepi 0.6”（负责人已定，krino 第 19 题）同向 |
| 界面晚于数据契约 | VS Code 扩展与 infoview（契约是 LSP 与 RPC） | 主机期只做行模式，GUI 等 kosmo 编程与证明版的控件（第 9 题）；IF-25 证明一份 v0 在 0.1，录制包供 kosmo 先用 | 价值草案的 0.2 要 kosmo 把它的 C07、C08、C12 提前并插入主机版本，与第 9 题不符；kosmo 交付计划第 8 条也不适用于 krino（事实核验） |
| 钉住加演练，按月跟进 | Lean 的发版节奏、BSD 移植、随包检查器的更替 | W11 每版一个锁、补丁版跟进；E19 每月演练；S06 钉住表随锁更新 | 依赖草案认为在 krepi 0.8 冻结版本之前的选择都只是暂定，主张推迟立项；采用的结构立项即锁，跟进成本记账 |
| 跨项目收据由对方编排 | 评测平台的结论在评测机一方 | 设备证据由 krepi 的 CI 与 HIL 收据证明；krino 0.4 的收据即 krepi 0.8 门第 3 项（Z09、Z10） | 草案把 krepi 0.9 的桌面联合验收当作含 krino；核验指出原文不点名 krino（事实核验），Z09 改为“经 Z14 提请” |
| 大库不进门，先测量 | Mathlib 的整库检查规模 | 第 8 题：门不依赖整库 Mathlib；0.1 在 Pi 5 8 GB 实测（Z01、W09） | 风险草案引的“24–35 个处理器小时”应为 24–26（事实核验）；社区“8 GB 不够可靠地 import Mathlib”是 2025-10 的情况，引用要带时间（事实核验） |
| 公开要早 | BSD 补丁、上游的可上游化要求 | 立项时转公开（第 6 题），先做暴露复核（Z07） | 依赖草案推出最晚在 krepi 把 krino 构建进镜像之前；价值草案推荐最晚在 krepi 0.8 实例化之前；风险草案让 krino 继续私有、端口放公开仓库 |
| 定版在最后，冻结的是格式与契约 | 上游的格式升版（3.1.0 到 3.2.0） | 1.0 冻结记录格式、IF-25 证明一份与验收策略，与 krepi 1.0 的文档格式冻结对齐 | 一致 |

### 要避免的做法

研究从案例与域文档的风险中整理出下列要避免的做法，各域文档的“风险”一项按需引用：

- **把前端的勾号当检查。** 编辑器勾号、`#print axioms` 与“展开没有错误”都不是检查结论（krino 范围页 :108–:112；事实核验）。
- **封存 `.olean`。** 它是运行时对象图的转储，装载时不校验结构（事实核验）；krepi LG15 的现行文字要经 Z14 请 krepi 改写（S14）。
- **只用一个检查器，或用多数表决。** 前者挡不住前端与官方内核共有的缺陷（v4.32.2 的先例），后者让一方的“接受”压过另一方的“拒绝”（S06）。
- **信任导出的版本头或检查器的默认放行。** 两个检查器都不读版本头，官方内核不限制公理（S01、S05）。
- **在主机上显示“证明通过”，或把主机结果写成设备能力。** 主机没有文档服务与认证端点（I02）；标签说明不写“已验证”（Z06）。
- **把资源上限折成“拒绝”或“未通过”。** 资源错误是作业的结局，不是检查结论（J03、J05）。
- **用 githash 区分端口与官方构件。** 第 21 题之后两者的 githash 相同（补丁应用到工作树而不提交）；区分只看构件清单的摘要，记录与安装目录写明所走的路径（E01、E20）。反过来，若有人在补丁后提交再构建，githash 就变成补丁提交，官方缓存装不进端口——这是要挡住的错误，构建配方核对 `lean --githash` 等于上游提交（E01）。
- **混淆格式相关补丁与平台补丁。** 主机 stage1 与目标运行库的格式配置不一致，`.olean` 与生成的 C 不兼容（E02、E05）。第 21 题之后补丁一律格式中立，改 `.olean` 格式、githash 或头部标志的补丁不进补丁序列，要走计划变更（E01）。
- **让 Lake 自动下载预编译缓存。** Lake 默认会下载，必须设 `LAKE_NO_CACHE`（W10）。第 21 题之后端口格式中立、开 GMP，官方 Mathlib 缓存在原生路径上装得进去，所以这一条更要紧：缓存照收窄读法由 krino 主机流水线构建、krepi 按签名包分发（第 23 题），官方缓存只用于逐文件对照（W10）。
- **在同一进程里导出陈述侧与证明侧并装插件。** 插件可以同时改动两侧的导出，陈述侧宜在不装插件的单独作业中导出（W05、S02）。
- **硬编码预算。** 内存、时延与输出的数值都要在测量之后定，并在门的测量运行之前登记（Z02）。
- **替别的项目写判据。** krino 交需求、输入与意见，对方用不用、怎样用由对方的任务行定（TS-01）。
- **在公开仓库写私有名与计划编号。** 立项即公开，补丁、配方与契约文字都是公开文字（Z07）。

## 各研究之间的分歧及其读法

研究分三层写成：

- 调研报告与三份规划草案写于负责人第 1–12 题之前；
- 事实核验逐条核对了三份草案；
- 8 份域文档写于决定之后，以代码目录为准。

所以分歧有三类：域文档之间、域文档与代码目录之间、域文档与三份草案之间。下面逐类列出，并给研究的读法。读法只是把已定的事项与核实的事实落到各条，不是新的决定；标“谁定”的由所写的任务、实例化或负责人决定。事实核验中判为部分正确或错误的更正已在各域文档中采纳，这里只列影响读法的几条。

研究时的代码目录草稿（在项目组工件目录中，不入库）比入库的代码目录多一列“内容”，写各代码的一句话定义；入库的代码目录照 [文档元数据](../governance/metadata.md) 的 L02 表只有代码、名称、落点三列。下文与各域文档提到“草稿的内容一列”的，指那份草稿；研究复核时照读法改过的定义，入库后写在域文档该代码一节的“功能描述”中，以那里为准。

### 域文档之间

| 题目 | 分歧 | 研究的读法 | 谁定 |
| --- | --- | --- | --- |
| 官方内核在发行包中的二进制 | E13 写“官方包里的 `leanchecker` 静态链 Lean 库，9.5 MiB”（转引调研报告）；S05 读 v4.36.0 发行包的 ELF 动态段：`bin/leanchecker` 只有 71,320 字节、动态链接 `libleanshared.so`（261,790,080 字节）等，`bin/leanchecker-paranoid` 10,003,552 字节、只依赖 `libc` 一类系统库，Lean 运行库与内核静态链接并带 `MI_SECURE=3` 的 mimalloc | 以 S05 为准。研究时在发行包的文件清单上复核了两个文件的大小，与 S05 一致【已核实】；调研报告把两者写在一格里，“9.5 MiB”是 `leanchecker-paranoid` 的大小。设备上的官方内核按“静态链接的同一程序”构建；E05 推荐设备上关 mimalloc，所以设备变体不是发行包里那个 `MI_SECURE` 的 paranoid 版，记录要写构建变体（照 S04 对 con-ron 的写法） | E13、S05 的 0.3 部分；构建变体随 S06 的钉住表登记 |
| 官方内核什么时候上设备 | E13 推断 `--from-export` 不装 `.olean`，不需要 E09 的映射与 E10 的符号表，可走 L0 路线早于 L1 上设备，建议作 0.2 的可选组件测试；S05 写若做不到，设备部分实际落在 0.4（配 krepi 0.8 的 LG14） | 两者是同一个未知从两头读：剩下的未知是 `libLean` 在没有 `.olean` 时的初始化是否全部可用，以及 E03 的完整 C++ 切片。E13 的 0.2 可选测试回答它，结果决定 S05 的设备部分在 0.3 还是 0.4 | 0.2 实例化时定是否做可选测试 |
| 检查器出错与资源耗尽的结局 | J03 的负例写“检查器崩溃，终态 `failed`，记录写明，验收不满足”；J05 写超内存的作业终于 `resource_exhausted`、检查结论字段为空；S11 把“检查器被杀、超时、内存耗尽”归入检查结论“出错”，验收结论“未评估” | 分两级读。作业级：整个作业的预算耗尽或基础设施失败，作业终于 `resource_exhausted` 或 `failed`，不产出记录（同 S11 第 5 条“取消的作业不产出记录”）。PF-K 内部：协调进程仍在、只是某个检查器子进程在它自己的子上限内出错或被杀，作业 `completed`，记录的检查结论为“出错”、验收结论为“未评估”。J03 负例中的“验收不满足”读作“未评估” | J03、S11 的 0.1 部分 |
| 版本头的核对在哪一侧 | S01 在 PF-C 一侧读出并核对首行，不符即“不进入 PF-K”；S12 把“S01 的版本头核对”列入 krino 的可信代码；S 域共同约定要求“不信 PF-C 的自述”；J01 推荐的 PF-K 协调进程“自己不解析导出” | PF-C 一侧的核对只为尽早报错，不进可信基；进可信基的那一次在 PF-K 入口，与 S03 的摘要重算同时做，由读导出的子进程（分析器或一个有界的首行读取器）做，结果交协调进程。S12 的可信代码清单写这一处 | S01、S03、J01 的 0.1 部分 |
| 生成 C 的 ABI 由哪些配置决定 | E05 读 `lean.h` 的条件编译：配置宏只有 `LEAN_MIMALLOC`，没有 GMP 与多线程的宏【已核实】；Y04 照调研报告写大数、mimalloc、多线程都是生成代码 ABI 的一部分 | 以 E05 的源码事实为准：生成的 C 与运行库链接时的 ABI 只依赖 mimalloc 开关。Y04 的产物清单仍记全部三项，但分栏：mimalloc 是链接 ABI；大数标志是 `.olean` 格式标志（标志不同即拒绝装载）与运行库行为；多线程是运行库配置 | Y04、E05 的 0.1 与 0.2 部分 |
| 目标的数据形态 | G04 推荐“结构骨架加纯文本叶子，标注预留”（骨架来自 RPC 的结构化目标）；I04 照 kosmo 研究的 (c)“先交排版好的纯文本，接口为结构化文本预留字段”，纯文本可直接来自 `$/lean/plainGoal` | G04 的做法是 (c) 的细化，krino 是证明一份的规定方（第 10 题），研究的读法是 IF-25 v0 取 G04 的形态，经 kosmo 会签。它要求 0.1 的取数通道含 RPC（G08 的默认通道本就是 LSP 加 RPC） | I04 的 v0 部分，kosmo 会签 |
| “证明通过”的条件 | 研究时代码目录草稿的内容一列给 I02 写两条（显式策略满足、记录经文档服务核对）；I02 写三条，另加“记录不陈旧”；S11 把陈旧作为叠加在两种结论上的第三个维度 | 三条，与 S11、S13 一致：陈旧不改写结论，但陈旧的记录不显示“证明通过”。已照此写进 I02 一节的功能描述 | 已改（研究复核） |
| UD-20 的关闭 | G07 写“经 I04 写进证明一份，由 kosmo 会签后关闭 UD-20”；I04 与 Z11 写“满足解除条件，关闭由 kosmo 登记，krino 只告知” | 照 事实核验：UD-20 是 kosmo 的发现，现为 DEFERRED，关闭由 kosmo 登记；krino 的 0.1 门只写“满足 UD-20 的解除条件，并告知 kosmo 的项目会话” | 0.1 实例化 |
| 对 krepi 请求的批次与时点 | Z14 排两批：首批在 krepi 0.2 实例化之前，第二批在 krepi 0.8 实例化之前（krino 0.3 期间）；Y09 的受限入口清单宜在 krepi 0.6「安全生命周期」实例化之前交；E14 的执行权口径与 krepi SL04 在 0.6 定稿相关；E09 要 krepi 在 0.2 的结构修改里放大地址窗口 | 凡对方在 krepi 0.6 及以前决定的，都并入首批作为需求，第二批只补更新；Z14 的清单加一列“对方的决定点”，按它排，而不是按 krino 的版本排 | Z14 的首批，立项时 |
| 按月跟进的深度 | E19 每月演练：补丁前移、导出格式与内核逻辑的变化、跟进成本记账；W11 的锁只随补丁版前移，次版本不动，换次版本走计划变更；第 3 题的选项文字写“krino 要承担按月跟进补丁” | 研究读“按月跟进补丁”为每月把补丁序列前移到新稳定版并演练、记成本（E19），不是每月换锁（W11）。负责人已定（krino 第 22 题，2026-12-08）：照研究的读法，每月主机演练、补丁版必跟，每个检查点评估换锁，锁龄不超过 6 个月，换次版本经计划变更 | 已解（第 22 题） |
| `maxHeartbeats` | 研究时代码目录草稿的内容一列给 J05 写“`maxHeartbeats` 的映射”；J05 推荐只记录、不从资源预算推出 | 以 J05 为准：`maxHeartbeats` 耗尽是展开的语义结果（一条诊断），不是资源结局，从预算推出会让同一源码在不同设备上得到不同的诊断。已照此写进 J05 一节的功能描述：`maxHeartbeats` 只记录 | 已改（研究复核） |
| 大数实现、githash 与官方缓存 | 研究起初：E05 推荐 0.2、0.3 取 `USE_GMP=OFF`，并要求端口的 githash 与官方可辨；W10 写打过补丁或关掉 GMP 的端口装不了官方 Mathlib 缓存；W09 把 Mathlib 在设备上列为 0.4 的条件能力 | 研究起初读作不矛盾、相互约束：照当时的推荐，原生路径上的官方缓存用不上，设备上的 Mathlib 只有两条路，一是按端口同一配置在主机上构建缓存、按已安装包签名分发（对 krino 范围页 :68 的收窄读法，事实核验），二是 Linux 路径（W09 的 0.5 部分）。大数与 githash 的选择要连同这一后果一起定。负责人已定（krino 第 21 题，2026-12-08）：只用格式中立的补丁并开 GMP，githash 保持上游值——端口与官方的 `.olean` 兼容键相同，官方缓存在原生路径上可装，所以 E05 原推荐与 W10 原写法都已改；负责人已定（krino 第 23 题）：接受收窄读法，缓存仍由 krino 主机流水线构建、krepi 按签名包分发，官方缓存只用于逐文件对照 | 已解（第 21、23 题） |
| 展开期求值与受限模式 | Y09 把“展开期求值”列为开放问题（全部关、只关 `#eval` 一类、或不关）；I11 同问；J01 的 PF-C 两档只管执行权，管不到解释执行 | 是同一道题，答案同时用于 Y09 与 I11：撤回执行权截不住 IR 解释执行，只能在服务入口按命令拦；只关 `#eval` 一类命令可以在语法层识别，但用户的策略仍在展开时执行（推断）。负责人已定（krino 第 26 题，2026-12-08）：关 PF-R、本机编译、插件与 Lake 脚本，krino 另在 PF-C 拒绝 `#eval` 一类命令作辅助，展开期保留并如实声明 | 已解（第 26 题） |
| PF-K 的进程布局 | J01 推荐一个小的协调进程持提交权，两个检查器与分析器各在一个无执行权的子进程里；S04、S05 只写“在受限进程中运行”；S12 推荐 krino 的可信代码放在一个 crate | 相容：crate 是一个，进程是几个。S12 的可信基声明按 J01 的布局写出协调进程与各子进程，合成规则只信子进程的有界结构化报告 | S12、J01 的 0.1 部分 |
| 目录与 crate 的暂名 | Z15 的布局表有 `krino-check`（含记录）、`krino-job`、`krino-source`、`krino-build`、`krino-lake`、`krino-cli`、`krino-region`；S 另提 `krino-record`；I 另提 `krino-view`、`krino-app` 与 `data/abbreviations/` | 都是暂名，不在研究中定；crate 随首个任务的第一份代码出现，不预建（J 域共同约定）。Z15 的布局检查在第一个程序包的任务中吸收各域的提议 | Z15 的 0.1 部分 |
| 冻结工程的类数 | W13 写冻结工程“覆盖范围页列出的六种形态，外加摘要核对”（库导入、外部 git 依赖、外部 C 库、共享库目标、动态插件、调用子进程的脚本）；代码目录的 W13 与 事实核验照 krepi 0.8 的条目写“五类加摘要核对”，事实核验把风险草案的“六类”判为与 `v0.8:48` 不符 | 两种数法都对，对象不同：krino 范围页 :68 多列了“库导入”，krepi 0.8 条目列的五类不含它。W13 覆盖范围页的六种，其中五类对应 krepi 0.8 条目，引用对方时照对方原文写五类 | W13 的 0.1 部分 |
| 研究基线与 0.1 的锁 | 各域按 v4.36.0（`611c117b`）核对源码行；W11 推荐 0.1 的锁取实例化当时的最新稳定版，按节奏 v4.37.0 可能在 12 月中旬发布，导出格式可能是 3.2.0 | v4.36.0 只是研究基线，不是版本决定。0.1 实例化时若锁更新的版本，先做一次 E19 的演练，重核各域引用的上游源码行与 S 域的版本头接受表 | 0.1 实例化 |
| PF-K 的进程布局与可信基（研究复核时统一） | S12 原写“分析器与对照在 PF-K 的驱动进程中”，J01 推荐分析器在子进程 | 以 J01 为准，S12 已改为引用 J01：协调进程持提交权、不解析导出，两个检查器与分析器各在无执行权的子进程 | 已改（研究复核） |
| LG15 改写请求的批次（研究复核时统一） | S14 写随 Z14 第二批，Z14 列在首批 | 首批（krepi 0.2 实例化时 LG15 的负例一就会被引用），与 LG15 交付物一句的分界合成一次计划变更请求 | 已改（研究复核） |
| 受限模式入口清单（研究复核时统一） | Y09、I11 各有一张入口表，Y09 要在 krepi 0.6 之前交，Z14 原无对应批次 | 入口表只在 Y09；Y09 加 0.1 部分，初稿随 Z14 首批、修订随第二批 | 已改（研究复核） |
| 陈旧的两个键（研究复核时写明） | G11 用导入闭包的内容摘要，S13 用依赖锁定摘要 | 两键分工：G11 管目标、诊断与文档值的显示，S13 管可信结论；同一单元可“目标不陈旧、记录陈旧”，此时“证明通过”消失、目标照常显示 | 已改（研究复核） |
| 规范化、主表与归属（研究复核时统一） | Y04、G、Z03 各写规范化；E17、Z04、Z06、Z16 各登记主机与设备状态；AP-QB19 在 W15 与 Z09、Z14 两处；检查器二进制在 E13、S06、Z15 三处 | 规范化只照 S10（JCS）；状态主表是 E17；AP-QB19 归 W15（submodule 锁版本标签所指的固定提交）；构建归 E13、钉住表归 S06、来源政策归 Z15 | 已改（研究复核） |
| 作业终态与显示记号（研究复核时写明） | J03 四种终态，I03 另有 `job.cancelled_forced`、`job.budget_exceeded` | I03 加 J03 终态加原因到显示记号的映射，`job.*` 只是显示记号 | 已改（研究复核） |

### 域文档与代码目录

各域文档的“版本落点”都照录代码目录，研究推导的差别写在该项中。下表汇总；“读法”一列是研究的建议，落点随目标全集一并由负责人批准。研究复核时已按“读法”一列改了代码目录草稿的内容一列、部分名与五处落点（G02、W15、Y09 加 0.1 部分，Z14 加 0.2 部分，I01 加 0.3 部分），下表保留作推导记录；落点的改动随目标全集一并批准（krino 第 31 题）。表中第二列是研究时代码目录草稿的写法。

研究推导与代码目录不同、研究时留待项目会话定的三码（W05、W06、I07）也列在下表。它们的读法一致：维持代码目录的落点，差异在承接的 0.1 任务开工时复核，由 [0.1 阶段状态](../../progress/projects/krino-0.1.md#发现登记) 的发现登记承接（W05 为 FD-02，W06 为 FD-03，I07 为 FD-04），不改目标全集。

| 代码 | 研究时的代码目录草稿 | 研究推导 | 读法 |
| --- | --- | --- | --- |
| E01 | 0.1：目录与补丁规则；0.2：运行库补丁；0.3、0.4 各一部分 | krepi 0.4 的 Q-066 写“试构建仍在 0.2 做”（`koine@5e653aa1:plans/krepi-target-v0.4.md:67`）；端口在 krino 时这次试构建的补丁也落在 krino，可能早于 krino 0.2 | 0.1 的“目录与补丁规则”部分给它去处；立项 ADR 写明 krepi 0.2 要试构建时 E02–E05 的相应部分可提前（[研究时的疑问](#研究时对负责人决定的疑问) 第 1 条） |
| E03 | 0.2：异常切片；0.3：完整 | 按源码证据，0.2 的切片应读作“异常、线程原语与只用 C locale 的流”；0.4 起推荐改用 krepi 的 LG05 | 部分名照此写；落点不变 |
| E04 | 0.2：初始化与文件元数据；0.3：子进程与管道；0.4：网络 | Lean 的子进程不经 libuv（归 E12），0.3 的部分应读作“事件循环、定时器与信号” | 部分名照此改，定义写进 E04 一节的功能描述 |
| E07 | 0.2：软件栈深；0.3：保护页与故障上报 | krepi LG04 的负例二要求首样例的栈溢出被保护页抓住并报告；若 krepi 0.4 的门要求它，保护页部分要提前到 0.2（前提是 krepi 的 KI06 在 0.2 可用）；Y06 的 0.2 部分同样依赖它 | 经 Z14 首批问 krepi；E07 与 Y06 一起改或一起不改 |
| E09、E11 | E09 0.1：需求；0.3：设备；E11 0.3 | 第 5 题的展开“L1 可先在 krepi 0.6”（负责人已定，krino 第 19 题），而 krepi KM02 的取值重定在 0.8；`.olean` 基址按名哈希取在约 47 位范围内，落在 256 GiB 窗口内的概率约 0.2%，放不下时退回 `malloc` 加指针修正（不是致命错误，代价是内存与装载时间，事实核验）。若 krepi 不在 0.2 的结构修改中放大窗口，0.6 与 0.3 的 L1 只能走退回路径或改 Lean 的基址取法 | krepi 0.6 上的 L1 只能是开发镜像上的组件证据；负责人已定（krino 第 20 题，2026-12-08）：请 krepi 提供 ≥47 位用户地址空间，随 Z14 首批交、作 KM02 重排的输入 |
| E13 | 0.2：con-ron 组件测试；0.3：两个检查器 | `leanchecker --from-export` 可能早于 L1 上设备（见上文“官方内核什么时候上设备”） | 0.2 的可选组件测试，不进门 |
| E14 | 0.3 | 插件要执行权；krino 0.3 配 krepi 0.7 时，执行权机制（krepi 0.4）与策略表（0.6）已在，但“原生生态消费者”的复核在 krepi 0.8 | 0.3 在开发镜像上以工作区授权验证，正式口径等 krepi 0.8 |
| S05 | 0.1、0.3、0.4 各一部分 | 设备部分可能落到 0.4 | 见上文 |
| S06、S11、S13 | 规则或模型在 0.1，冻结在 1.0 | S06 的钉住表随每版的锁更新（数据，不改规则）；S11 的 0.4 显示部分在 I03、I04；S13 的模块化陈旧不进 1.0 之前的任何版本 | 一致，只是补充 |
| J01、J09 | J01 0.1、0.4；J09 0.4 | PF-C 两档执行权的规则文字在 0.1 写定；绑定核对的纯函数作为 S10 记录 v0 的内容在 0.1 写出并测试 | 不改落点，写进 0.1 相应任务的范围 |
| G02 | 0.4 | 上下文的表示是 0.1 的 G03 登记与 G01 组装都要用的 | 改为“0.1：表示与主机部分；0.4：文档部分”，或在 G03 的需求登记部分写明 |
| G12 | 0.3：设备取数；0.4：交 kosmo | 主机上的取数与录制在 0.1 就可做（随 G13 的首包） | 在 G13 首包写明含语义记号与悬停，或给 G12 加“0.1：主机录制部分” |
| I01 | 0.1 | 0.2 与 0.3 没有 krino 自己的图形界面，设备上的 L1 经 krepi 的 shell 运行，行模式前端在这两版仍是唯一的前端 | 0.3 在设备 shell 上沿用它单列一部分：代码目录已加“0.3：设备 shell 部分” |
| I03 | 草稿的内容一列写“检查完成（满足、不满足、拒绝作答）” | 混了检查结论与验收结论，漏了“相对于所列假设成立”与“出错”；照 S11 应分两族 | 已照此写进 I03 一节的功能描述 |
| I07 | 0.4 | 0.1 的行模式 `show <job>` 打印与记录面板同样的字段与次序（I01），所以次序表实际在 0.1 就要定 | 维持代码目录的落点；0.1 的行模式怎样排记录的字段、要不要先定次序表，在承接行模式的 `krino/0.1/H01/T02` 开工时复核，由 FD-04 承接 |
| W05、W06 | W05 0.3：设备插件；0.4：Lake 工程。W06 0.4 | 主机上 FP-05、FP-06（共享库目标、预编译策略库）与 FP-07（调用子进程的脚本）在 0.1 就能跑，W13 主机版要覆盖这三类；研究提出给两码补“0.1：主机部分”，或在 W13 主机版中注明它们只作参照 | 维持代码目录的落点，取后者：三类在 0.1 只作参照工程、不进门（W13 的版本落点；目标全集 0.1 一节的“不含”）；差异在承接 W13 主机版的 `krino/0.1/E01/T01` 开工时复核，由 FD-02（W05）与 FD-03（W06）承接 |
| Y06 | 0.1、0.2、0.4 各一部分 | 0.2 部分的栈溢出一类依赖 E07 的保护页 | 同 E07 |
| Y09 | 0.4 | 入口清单宜作为需求在 krepi 0.6 实例化之前交 | 见上文“对 krepi 请求的批次与时点” |
| Y11 | 0.2：首样例；0.4：设备 | krepi 0.4 的策略表只有“全部不授予”一行，首样例程序随启动包或测试镜像装入、由提供者给执行权；0.2 部分实为“准入记录” | 部分名改为“准入记录部分” |
| Y04 | 草稿的内容一列写大数、mimalloc、线程是生成代码 ABI 的一部分 | 只有 mimalloc 是（E05） | 见上文“生成 C 的 ABI” |
| J05 | 草稿的内容一列写 `maxHeartbeats` 的映射 | 只记录 | 见上文 |

其余代码（Z 域全部，W、S、J、G、I、Y 各域的其余）研究推导与代码目录一致。

### 域文档与三份草案

三份草案写于负责人决定之前，各自代表一种视角（依赖、风险、用户价值）。负责人的决定（第 1–12 题，以及第 16–29 题）在大多数分歧上已经作答；域文档照决定写。下表列出主要分歧、负责人怎样答、以及核验对草案的更正。“采用与读法”一列中的“第 n 题”指负责人已定（krino 第 n 题，2026-12-08）。

| 题目 | 依赖草案 | 风险草案 | 价值草案 | 采用与读法 |
| --- | --- | --- | --- | --- |
| 立项时机 | 不在今天开工，设触发点（krepi 0.1 打 `v0.1.0-dev.4`，最迟其阶段门） | 现在“轻立项”，版本细节后补 | 现在开工立项，立项与 0.1 同一个 PR | 第 1 题：现在立项并做主机检查台；第 2 题：立项即写定完整版本结构（照 kalyx ADR-0024） |
| 版本结构 | 四版：0.1 表态与接口 v0、0.2 主机检查链与实测、0.3 设备工作台、1.0 | 七版加 1.0：探针、契约与主机后端、设备组件（krepi 0.4）、接入 kosmo（krepi 0.6）、L1（krepi 0.7）、工作台（krepi 0.8）、Linux 路径（krepi 0.9） | 六版：0.2 是 kosmo 主机窗口，0.3 设备接合可选 | 第 5 题：六版，0.2 运行库端口、0.3 设备前端与检查器；风险草案的“L1 前移”与“L1 可先在 krepi 0.6”同向；价值草案的 0.2 主机窗口与第 9 题不符 |
| 0.1 写不写代码 | 只写文档与决定，8–10 个任务 | 主机与 Pi 5 上的风险探针 | 写代码，12–16 个任务 | 第 1 题：0.1 写代码；风险草案的探针并入各域的 0.1 部分与 Z01 的测量 |
| 引擎端口放在哪里 | 不进 krino，倾向公开的移植与配方仓库 | 公开的移植与配方仓库，Lean 部分的任务由 krino 执行 | 不进 krino，支持公开的移植与配方仓库 | 第 3 题：放进 krino。核验指出 LG 推荐的第二种原文还写“Lean 端口的仓库日后立项时，引擎本身的移植源码按 ADR-0007 决策 6 移过去”，即预见了端口移进 krino（事实核验）；风险草案的“原生 Lean 没有承担者”过强，LG14 本是 krepi 0.8 的代码，没定的只是仓库（事实核验） |
| 检查器路线 | 选项 3 为方向、选项 2 为后备；具体检查器不宜在 0.1 定死 | 选项 3 | 选项 3 | 第 4 题：选项 3，con-ron 与官方内核都接受才算。依赖草案的顾虑由 S06 的钉住表与“检查器落后时的退路”承接 |
| 检查器与形式化系统的 ADR 由谁出 | krepi 起草 0.8 的形式化系统 ADR，krino 交需求附件并评审 | 检查器 ADR 由 krino 出 | 立项 ADR 记录对 LG15 的偏离及理由 | 研究的读法：立项 ADR 记录第 4 题的立场；设备上的形式化系统与版本仍由 krepi 0.8 队首的负责人 ADR 定，krino 交需求并评审；LG15 的改写经 Z14 请 krepi（S14）。分工要写明，否则与 krepi 的 LG15、LG-QB18 重叠（事实核验） |
| IF-25 证明一份的规定方 | krino 立项 ADR 定 | krino 规定、kosmo 会签 | krino 规定 | 第 10 题：krino 规定、kosmo 会签，并改 `interfaces.md:40` 的规定方一句（事实核验） |
| UD-20 | 0.1 门写“UD-20 已落地” | 0.2 门写“UD-20 关闭” | 立项时了结 | UD-20、UD-26 已于 2026-12-08 改为 DEFERRED；关闭由 kosmo 登记，krino 写“满足解除条件并告知”（事实核验、0.2 节） |
| 转公开 | 最晚在 krepi 把 krino 构建进镜像之前（落在其 0.3，设备工作台版） | krino 可继续私有，端口放公开仓库 | 推荐最晚在 krino 0.4、即 krepi 0.8 实例化之前；“立项时即转公开”是备选 | 第 6 题：立项时就转公开，先做 ADR-0029 决策 3 的暴露复核（Z07） |
| 线数与角色 | — | — | 开一个项目会话，N=2 | 第 7 题：N=2，不设证明角色；价值草案写的“新项目 N 初值 3”没有依据，ADR-0079 只给五个已有项目定了初值（事实核验） |
| kalyx 证书 | 只就导出目标表态，接入留到 1.0 之后 | 表态 | 原则上接，作业类型放在 0.5 | 第 11 题：在 kalyx 0.4 实例化前表态导出目标，导出的 Lean 文件当普通证明作业检查，不专设版本（Z12）；kalyx 0.4 的门只写“P7 证书由独立检查器重验，并可导出给形式化工具”，CI 用固定版本的证明助手是研究的验证方法，不是门（事实核验） |
| Mathlib | 不进设备上的门，只作经测量的限定支持 | 8 GB 风险；LG17 的主机构建缓存当作可用路线 | 视 Q-108，0.5 可用缓存 | 第 8 题：门不依赖整库 Mathlib，0.1 在 Pi 5 8 GB 实测。LG17 的主机构建缓存照收窄读法，负责人已定（krino 第 23 题，2026-12-08；事实核验，W10）；社区“8 GB 不够可靠地 import Mathlib”是 2025-10 的情况，同帖说模块系统已有帮助（事实核验）；设备上从源码构建 Mathlib 约 24–26 个处理器小时，风险草案一处写 24–35（事实核验） |
| 主机期的界面 | 主机（文档） | 0.4 接入 kosmo 框架 | 0.2 主机工作台窗口，要 kosmo 插入主机版本 | 第 9 题：主机期只做行模式，GUI 等 kosmo 编程与证明版；kosmo 交付计划第 8 条是 kosmo 对自己版本的规则，不适用于 krino（事实核验） |
| krepi 0.9 的桌面联合验收 | 1.0 含“0.9 桌面联合测试的 krino 部分” | 0.7 配 AP14 (f) 的联合测试 | 0.5 的收据含 AP14 (f) | 原文只写“两个真实桌面应用”，不点名 krino；含 krino 的联合测试只在研究 AP14 的说明里（事实核验）。Z09 写“是否进 krepi 0.9 的联合验收由 krepi 0.9 实例化定，经 Z14 提请” |
| 地址空间 | 是 KM02 的输入 | 建议“≥1 TiB 可提示窗口” | 列为风险 | 1 TiB 窗口只容纳哈希基址的约 0.8%，不改 Lean 大多数模块仍走退回路径（事实核验）；E09 按 256 GiB 算约 0.2%；负责人已定（krino 第 20 题，2026-12-08）：请 krepi 提供 ≥47 位用户地址空间 |
| Lean 的发版 | 没有 LTS，每月一版 | “补丁版只出在当前线” | 每版都有破坏性变更 | “没有 LTS”只是没找到声明，记【未知】；2026-04 没有新的次版本；破坏性变更在三个次版本中有、补丁版 v4.33.1 中没有（“只对次版本成立”是归纳的推断，事实核验）；v4.28.1 在 4.29.0 之后发布，与风险草案的说法相反（事实核验） |
| 检查器的事实 | con-ron 很新，nanoda 与 lean4lean 暂停 | 同 | con-ron 遇 `sorryAx` “拒绝”；Arena 是“2026-12-08 一轮”的数据 | `sorryAx` 是公理，按说明是拒绝作答，不是拒绝（事实核验）；Arena 的两次运行在 2026-11-22 与 11-30，runner 是 amd64（事实核验）；con-ron 对 con-leche 的精化证明是降低误判风险的事实，价值草案没有提（事实核验） |
| Q-065 的期限 | ADR-0052 放宽到 0.4 首样例开工 | 同 | 同 | 两个上限同时有效：“最晚在第一批上游补丁入库之前”与“0.4 的首样例开工”，先到者约束（事实核验）；端口在 krino 之后，第一批上游补丁就是 krino 的补丁 |

### 研究时对负责人决定的疑问

研究不改写决定。下列 7 条是研究时为代码目录写给负责人的证据与建议，保留作推导记录【推断，证据已核实处注明】。处置：第 1、3、5 条并入立项 ADR 的分界与 Z14 首批；第 2、6 条由负责人已定（krino 第 18 题，2026-12-08）的“只认 krino 组件证据，收据只引用”与 0.3 的浮动内容承接；第 4 条由负责人已定（krino 第 25 题，2026-12-08）答复；第 7 条中第 10、12 题对 kosmo 的改动按建议作为 kosmo 编程与证明版实例化的输入提交，不是负责人的题。现在这里没有待负责人定的疑问。

1. **0.2 的配对晚于 Q-065 较早的上限。** 第 5 题把运行库端口（0.2）配 krepi 0.4 的 Lean 首样例；但 Q-065 的“最晚在第一批上游补丁入库之前”（`koine@5e653aa1:plans/krepi-target-v0.2.md:104`）与 ADR-0052 决策 44 放宽后的“0.4 首样例开工”两个上限同时有效，先到者约束（事实核验，已核实）；Q-066 又写“去掉 OpenSSL 的试构建仍在 0.2 做”（`koine@5e653aa1:plans/krepi-target-v0.4.md:67`，已核实）。端口在 krino（第 3 题）时，这次试构建的补丁就落在 krino，可能早于 krino 0.2。建议：E01 的目录与补丁规则在 0.1 交（代码目录已这样分），并在立项 ADR 写明“krepi 0.2 要试构建时，krino 0.2 可提前实例化其中 E02–E05 的部分”，或把试构建作为 0.1 的一个主机任务。
2. **0.3 配 krepi 0.7，但 krepi 计划在 0.7 没有 Lean 的条目。** L1 要的 47 位地址与按提示映射（KM02 的取值重定在 0.8，`koine@5e653aa1:plans/krepi-target-codes.md:558`）、原生 Lean 工具链（LG14，0.8）与文档级 checker 绑定（AP11，0.8）都在 krepi 0.8（已核实）；事实核验也指出 krino 0.3 的门依赖 krepi 计划里没有的交付（已核实）。建议：krino 0.3 的门只写 krino 一侧的组件证据（在 krepi 0.7 的开发镜像上运行，记录退回路径的内存代价），设备上缺的平台能力写作“krepi 到位才进门”的浮动内容；同时经 Z14 请 krepi 在 0.8 实例化之前评估把 KM02 的映射语义与 LG02 的 Lean 部分前移到 0.7。
3. **端口在 krino 与“krepi 交付平台适配与构建配方”的分工要写明。** krino 范围页 :165–:170 与 krepi 目标全集 :744、:793 都写 krepi 交付“平台适配、构建配方与联合验收”（已核实）。第 3 题把端口（含运行库与 Lake）放进 krino 之后，引擎一侧的补丁与引擎的构建配方在 krino，PAL、镜像配方与联合测试在 krepi；LG14（原生 Lean 工具链的移植，krepi 0.8 的代码）的内容随之一分为二。建议立项 ADR 与 krepi 的计划变更同时写这条分界（E01、E02、E18、Z14），并改写 krino 范围页的这一句。
4. **第 4 题的“都接受才算”与“相对于假设成立”的状态。** con-ron 遇非标准公理拒绝作答（事实核验，已核实）；`partial`、`unsafe` 的处理未知（事实核验）。所以凡用了自定义公理的证明，双检查器的合成必然不是“都接受”。这与默认策略只认三条标准公理不冲突，但“相对于所列假设成立”的状态（调研报告的推荐）只能由官方内核加分析器得出。建议在立项 ADR 中写明：“都接受才算”只用于证明通过；“相对于假设成立”另设状态，由官方内核接受、con-ron 拒绝作答、分析器列出假设三者共同得出，永不显示为证明通过（S06、S11）。
5. **第 4 题与 krepi LG15 的负例一冲突，需要 krepi 的计划变更。** LG15 写“PF-K 的 worker 只读封存的 `.olean`”与“把 `.olean` 的一个字节改掉，PF-K 拒绝”（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:951`，已核实）。这不是决定本身的问题，但须经 Z14 请 krepi 在 0.8 实例化之前改为封存导出（S14）。
6. **第 5 题 0.5 配 krepi 0.9，但 krepi 0.9 的门不点名 krino。** 只有 krepi 0.8 门第 3 项点名 krino（事实核验，已核实）；0.9 的“桌面联合验收”只写两个真实桌面应用，含 krino 的联合测试只在研究 AP14 的说明里（事实核验）。建议 krino 0.5 的跨项目收据写作“引用 krepi 0.9 门第 3 项的 Linux 路径收据”，是否进 krepi 0.9 的联合验收由 krepi 0.9 实例化定，经 Z14 提请。
7. **第 10、12 题要 kosmo 的计划改动。** 第 10 题要同时修订 `koine@5e653aa1:docs/architecture/interfaces.md:40` 的规定方一句并经 kosmo 会签（事实核验，已核实）；第 12 题的展开钩子要写进 kosmo 的 C07 或 K09（K09 的输入法接口在 kosmo 0.5，`koine@5e653aa1:docs/research/kosmo-target/c-controls.md:230`，已核实）。第 9 题的选项文字写“不增加 kosmo 的计划变更”，与第 12 题的钩子有张力。建议在立项时把钩子作为 kosmo 编程与证明版实例化的输入提交（不单独改 kosmo 计划），I08 只交缩写表与需求。

### 各域提出的题与答复

各域把对决定的疑问与要负责人定的题交回研究的汇总，代码目录研究时另收了 7 条（见上一节）。这些题合并去重之后交负责人，负责人 2026-12-08 逐题作答（第 16–29 题）。下面按代码列出各题与答复，每题的证据与候选仍在所列代码的节中。现在这里没有待负责人定的题。

1. **证明单元与 Lean 模块的对应**（G01、G02）：负责人已定（krino 第 24 题）：一个问题的单元组成一个虚拟模块，导入与选项放问题头。
2. **“相对于所列假设成立”是否设为一种验收结论**（S11、I03；代码目录疑问第 4 条）：负责人已定（krino 第 25 题）：设立，永不显示为证明通过，受限模式可关掉。
3. **文档内证明单元的 PF-C 执行权**（J01）：负责人已定（krino 第 27 题）：默认不授，只在 Lake 工程中授予，需要的报 `NeedsExecRight`。
4. **受限模式下展开期求值怎么算**（Y09、I11）：负责人已定（krino 第 26 题）：关 PF-R、本机编译、插件与 Lake 脚本，展开期保留并如实声明。
5. **大型库缓存作为依赖分发形式的收窄读法**（W09、W10），连同大数实现与 githash 政策（E05、E01）：负责人已定（krino 第 23 题）接受收窄读法；（krino 第 21 题）只用格式中立的补丁并开 GMP，githash 保持上游值。
6. **应用一侧 Lean 版本谁先定**（W11）：负责人已定（krino 第 22 题）：krepi 0.2 的应用一侧 Lean 以 krino 的锁为输入。
7. **按月跟进的深度与换锁节奏**（E19、W11）：负责人已定（krino 第 22 题）：每月演练，检查点评估换锁，锁龄不超过 6 个月。
8. **第 8 题的读法**（W09、W13）：推荐默认“门的冻结工程完全不依赖 Mathlib，部分导入只作测量与条件能力”，负责人已接受（krino 第 29 题）。
9. **地址空间路线**（E09）：负责人已定（krino 第 20 题）：请 krepi 提供 ≥47 位用户地址空间，随首批需求交，作 KM02 重排的输入。
10. **补全的数据**（G12）：推荐默认“只交语义记号与悬停，补全只作可选数据登记”，负责人已接受（krino 第 29 题）。
11. **缩写表的取用**（I08）：推荐默认“以上游表为基础、按提交锁定、保留 Apache-2.0 许可与来源”，负责人已接受（krino 第 29 题）。
12. **受限画布的命令形状**（Y08）：推荐默认“0.4 先交图像结果，绘制命令等 IF-26 定形”，负责人已接受（krino 第 29 题）；IF-26 的规定者仍由 kosmo 与 krepi 的分界定，不是 krino 的题。

另有三题由立项提案直接提出：0.1 的规模与检查点（第 17 题）、门与 krepi 收据的关系（第 18 题）、8 GB 参考实测的板（第 28 题）；转公开的次序（第 16 题）由 Z07 的暴露复核提出；第 32 题答复第 28 题的前提（负责人那块 Pi 5 整板为 8 GB）。

## 参考文献

**依值类型论、Lean 内核与小可信核**

- Leonardo de Moura, Sebastian Ullrich, "The Lean 4 Theorem Prover and Programming Language", CADE 2021, LNAI 12699, pp. 625–635, DOI 10.1007/978-3-030-79876-5_37, <https://lean-lang.org/papers/lean4.pdf>（检索摘要，2026-12-08）。
- Mario Carneiro, "The Type Theory of Lean", M.S. thesis, Carnegie Mellon University, 2019（检索摘要，原文未读；Zulip 存档转述其“理想”与“算法”两种定义相等的区分）。
- Mario Carneiro, "Lean4Lean: Towards a Verified Typechecker for Lean, in Lean", arXiv:2403.14064, <https://arxiv.org/abs/2403.14064>（检索摘要）。
- Henk Barendregt, Freek Wiedijk, "The challenge of computer mathematics", Phil. Trans. R. Soc. A 363(1835):2351–2375, 2005（检索摘要：de Bruijn 准则的表述）。
- Robert Pollack, "How to Believe a Machine-Checked Proof", BRICS RS-97-18, 1997, <https://www.brics.dk/RS/97/18/BRICS-RS-97-18.pdf>；收入 Sambin、Smith 编 *Twenty Five Years of Constructive Type Theory*, OUP, 1998（检索摘要）。
- Lawrence C. Paulson, "The de Bruijn criterion vs the LCF architecture", 2022, <https://lawrencecpaulson.github.io/2022/01/05/LCF.html>（检索摘要）。
- M. Gordon, R. Milner, C. Wadsworth, *Edinburgh LCF*, LNCS 78, 1979（未核对）。
- Lean 上游：lean4#14977（内核逻辑翻新，2026-12-08 仍 open）、lean4#14953（删除 `reduceBool` 等，原生求值只表现为 `_native` 公理）、lean4#16903（暂停随包附带 nanoda 与 lean4lean）；`src/Lean/Util/CollectAxioms.lean`（`#print axioms` 读预先算好的清单）（事实核验，已核实）。

**证明对象的独立检查与检查器**

- Lean 参考手册 4.36.0, "Validating Proofs" 与 "External Kernels" 两章, <https://lean-lang.org/doc/reference/latest/ValidatingProofs/>（已核对，调研报告、事实核验）。
- `src/LeanExport/Basic.lean`（v4.36.0 格式 3.1.0、master 3.2.0）与 `src/LeanExport/Parse.lean:511–512`（读掉首行而不看内容）, <https://github.com/leanprover/lean4/blob/v4.36.0/src/LeanExport/Parse.lean>（S 域，已核对）。
- leanprover/con-ron、leanprover/con-leche、leanprover/con-agua、ammkrn/nanoda_lib、digama0/lean4lean、GasStationManager/SafeVerify、leanprover/lean-kernel-arena 的仓库元数据与说明（调研报告，`gh api`，2026-12-08，已核实）；con-ron `OVERVIEW.md` §2、§6.2（`74a7683f`，S 域，已核对）。
- Lean Kernel Arena, `results.json`（meta 2026-12-08 19:58:36 UTC，revision `0dd08822`）, <https://arena.lean-lang.org/results.json>（事实核验，已核实）。
- v4.36.0 linux_aarch64 发行包的文件清单与 ELF 动态段（研究时下载，只读，没有运行；S 域与本文，已核对）。

**可复现构建、内容寻址与最小权限**

- Reproducible Builds 项目的定义与 `SOURCE_DATE_EPOCH` 规范, <https://reproducible-builds.org/>（未核对原文）。
- RFC 8785, JSON Canonicalization Scheme, <https://www.rfc-editor.org/rfc/rfc8785>（未核对，通行资料）；koine ADR-0078 决策 9（规范化的先例）。
- J. H. Saltzer, M. D. Schroeder, "The Protection of Information in Computer Systems", 1975（未核对）。
- koine ADR-0020 决策 7、决策 11 的 X6（`koine@5e653aa1:docs/decisions/0020-krepi-threat-model-integrity.md:51`、`:59`）；krepi SL04 的策略表（`koine@5e653aa1:docs/research/krepi-target/sl-security-lifecycle.md:347`）；krepi LG15（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:951`、`:955`）。

**先例与许可**

- Lean 4、Lake、Mathlib 与其依赖的许可（GitHub API，2026-12-08，调研报告与 W 域，已核对）。
- libuv、GMP、OpenSSL 的许可（`koine@5e653aa1:docs/research/krepi-target/lg-language-platforms.md:1459` 转引，已核对）；mimalloc、CaDiCaL、LLVM 运行库的许可（凭已有知识，未核对）。
- leanprover/vscode-lean4（master@`1ff3e6b8`，`lean4-unicode-input/src/abbreviations.json`，`LICENSE` Apache-2.0；I 域，已核对）。
- leanprover-community/lean4web README（G 域，2026-12-08 读，已核对）。

**分阶段的案例**

- Makarius Wenzel, "Asynchronous User Interaction and Tool Integration in Isabelle/PIDE", ITP 2014, <https://www21.in.tum.de/~wenzelm/papers/itp-pide.pdf>（检索摘要）。
- Agda 文档, "Compilers", <https://agda.readthedocs.io/en/stable/tools/compilers.html>（检索摘要）。
- leanprover-community/mathlib4@`6ac5f8c0`：`.github/workflows/daily.yml`、`.github/workflows/build_template.yml`、`Mathlib/Tactic/Linter/DeprecatedSyntaxLinter.lean`（调研报告，2026-12-08 读，已核实）。
- AtCoder 2025-10 评测系统更新的 Lean 配置, <https://img.atcoder.jp/file/language-update/2025-10/065-4-13-0_lean.toml>（检索摘要）。
- Lean 发行与平台：GitHub releases API（v4.36.0 2026-11-16、v4.35.0 2026-10-12、v4.32.2 2026-07-28、v4.28.1 2026-04-14）；<https://leanprover-community.github.io/contribute/tags_and_branches.html>（事实核验，已核实）；lean4#2931（musl RFC）、PR lean4#14543 与 issue lean4#14587（NetBSD）（调研报告，已核实）。
- FreeBSD ports `math/lean4`, <https://github.com/freebsd/freebsd-ports/tree/main/math/lean4>（4.36.0，2026-11-16 提交）；NetBSD pkgsrc `math/lean4`, <https://github.com/NetBSD/pkgsrc/tree/trunk/math/lean4>（Makefile 1.12，2026-10-17）（调研报告，已核实）。
- Lean v4.36.0 源码：`src/runtime/io.cpp`、`src/runtime/thread.cpp`、`src/library/module.cpp`、`src/library/ir_interpreter.cpp`、`src/CMakeLists.txt`、`.github/workflows/ci.yml`（E 域与 事实核验，已核实或转引调研报告）。
- Zulip 存档, "desktop processors for using lean and other proof assistants"（2025-12-23 的帖子）, <https://leanprover-community.github.io/archive/stream/113488-general/topic/desktop.20processors.20for.20using.20lean.20and.20other.20proof.20assistants.html>（事实核验，已核实）。
