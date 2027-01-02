---
kind: research
date: 2026-12-23
baseline: [koine@7e52ff95, krepi@d9b5256a, kalyx@afd337d2, kosmo@611f5992, krino@85475c1f, kyto@c454a926, kamp@87dc2ade, kyklo@7c134e1a, koine@33f6fe7c, kalyx@08e233bf, krepi@3ef6caea]
---

# kamp 目标研究：共用约定与基础

整理日期：2026-12-23（America/Los_Angeles）。kamp 是 casξ 的绘图应用与绘图组件：kalyx 算出数据，kamp 把它画成图，并处理图上的交互。本文是 kamp 目标研究的总览，写九份域文档都要用的东西：怎样读，域与域在哪里分界，哪些规则跨域成立，共用的类型与上限定义在哪里。

**这是候选研究。** 负责人 2026-12-23 批准本文作 kamp 以后排计划的依据（P-1，[ADR-0116](../decisions/0116-kamp-project.md)）；文中标研究的推荐的，仍可逐条否决。负责人同日答了 7 道 Q-N，写作“负责人已定（Q-N4，2026-12-23）”；15 条默认整体接受（P-3）；Q-C1 与 Q-C8 的前一半已答，Q-C13 已作废，其余 11 道 Q-C 与 Q-C8 的后一半还没有答。已定的集中在目标全集的[决定事项](../../plans/kamp-target-scope.md#决定事项)。

本文不分配里程碑与任务编号；0.1 的任务编号见 [0.1 阶段计划](../../plans/kamp-0.1.md)，编号与护栏见 [kamp 交付计划](../../plans/kamp.md)。

**三种文档各管一段：**

| 文档 | 管什么 |
| --- | --- |
| [目标全集](../../plans/kamp-target-scope.md) | 版本、每版的门、代码的名称与落点、归属未定的代码、跨项目条目、要定的题 |
| 本文 | 读法、域间边界、跨域的不变式、共用的名字与 crate；后半是共同的理论、先例与教训 |
| `kamp-target/` 下的九份[域文档](#域文档索引) | 每个代码一节：做什么、为什么、怎样做、怎样验证、风险 |

同一件事只写一处。代码的名称与落点以目标全集为准，内容以域文档为准，本文只收跨域的部分并指到定义处。

**快照。** 仓库内容取自这些提交：koine@7e52ff95、krepi@d9b5256a、kalyx@afd337d2、kosmo@611f5992、krino@85475c1f、kyto@c454a926、kamp@87dc2ade、kyklo@7c134e1a。2026-12-23 又对了一次较新的 koine@33f6fe7c、kalyx@08e233bf、krepi@3ef6caea，差别写在[快照之后的变化](#快照之后的变化)；其余五个仓库没有新提交。

## 研究层的读法

### 域与代码

- **代码是键。** 一个子功能用一个代码指代：一个域字母加两位序号，例如 D08。代码不复用，含义不改，名称可以润色；拆开或合并时保留原号，写明去向；新增的取该域下一个序号。
- **九个域**共 111 个代码：M 图形规格与绘图模式，D 绘图数据与作业，F 二维呈现，V 视口与坐标，A 追踪、分析与图上交互，S 三维，O 方向场与相图，L 文档、应用与导出，Z 横切工程。
- **字母的取法。** 二维呈现用 F，不用 R，因为 R 在 koine 里是跨项目阶段的裸码：`koine@7e52ff95:plans/koine-target-scope.md:9`「也避开跨项目阶段的 R」。“R04 例 2”就是 kamp 要参加的一项联合验收，两样混在一起会读错。三维用 S，不用 T，因为 T00 起是任务号。
- **裸写的 F01 只指 kamp 的代码。** 里程碑一律写完整编号，例如 `kosmo/0.3/F02`。kamp 自己的里程碑主线取 C、P、E 三个字母（负责人已定，P-6，2026-12-23），不与九个域字母相撞，例如 `kamp/0.1/C00`。
- **锚点。** 每个代码在域文档里有一节，标题是 `### <代码> <名称>`。GitHub 由标题生成锚点：转小写，空格变连字符，去掉标点。例如 D08 是 `d-data-jobs.md#d08-取消停止与唯一终态`。改名称时，同一提交改目标全集的表、域文档的标题与所有链接。

### 跨项目的写法与区分

kosmo、kalyx、krepi、kyto、krino 也用“一个字母加数字”的代码，读的时候先看属于谁。

| 写法 | 指什么 |
| --- | --- |
| M03、D08，不带项目名 | kamp 的代码 |
| “kosmo 的 C06”；单写的 C04、C06、G04、K08、N05、N10–N12、N16、W07、W12、W14、Y12、E10 | kosmo 目标全集的代码。kamp 没有 C、E、G、H、K、N、U、W、Y 这些域，所以不会撞 |
| “kalyx 0.7 的 Q1”；单写的 Q1–Q5、K1–K8、O8、P1 | kalyx 目标全集的代码。Q1 函数图采样，Q2 参数曲线与隐式曲线，Q3 图形分析，Q4 曲面，Q5 微分方程的绘图数据。写法是一位数，kamp 的是两位数 |
| B20、B68、B69 一类 | koine 的 ADR-0033 里 74 条默认的编号，管的是 kosmo 的计划：`koine@7e52ff95:docs/decisions/0033-kosmo-long-term-plan.md:276`「B 组 74 条（推荐默认，负责人 2026-11-09 整体接受，决定 7）」。kamp 没有 B 域 |
| krepi「应用平台与文档」 | krepi 目标全集里的条目，用全名 |
| IF-12、IF-20、IF-25、IF-26 | koine 登记的跨项目接口：保存格式，渲染与性能场景，视图数据契约，小组件脚本接口 |
| CAP-04 | koine 能力目录的一行“高级图形”，kamp 的产品依据 |
| KX-01 至 KX-29 | 四方分界时要答的 29 道题。题是本研究整理出来的，编号是 kamp 自己的，kalyx 会签分界稿时已看过；汇总在 [Z04](kamp-target/z-engineering.md#z04-分界-adr) |
| KT1 至 KT6 | 与 kyklo（动态几何应用）的六件共同的事，在 [Z14](kamp-target/z-engineering.md#z14-与-kyklo-的共同题) |
| kosmo-7、kalyx-1、krepi-13 一类 | kamp 向那个项目提的请求，清单在目标全集的[跨项目条目](../../plans/kamp-target-scope.md#跨项目条目)，正文在 [Z05](kamp-target/z-engineering.md#z05-给-kosmo-的需求)、[Z06](kamp-target/z-engineering.md#z06-给-kalyx-的需求)、[Z07](kamp-target/z-engineering.md#z07-给-krepi-与-kyto-的需求) |
| Q-N1、P-1、Q-C2、默认-1 | 负责人已答的题、还没有答的题与按惯例先取的默认，见下文 |

三处容易读错：

- F 域的约定写作 C1 至 C7，其中“C6 看得见，也读得出”与 kosmo 的 C06 无关。在别处引 F 域的约定时写“F 域 C6”。
- O 域的约定写作 P1 至 P9，与 kalyx 的 P1、kosmo 主机侧性能里程碑 P00 起无关。引用时写“O 域 P7”。
- D02 的 S1 至 S3 是状态机的性质，不是三维域的代码；三维域的代码是两位数。

本文的不变式另起一个前缀“不变-”，与上面各种编号都不同，对照表在[跨域共同的不变式](#跨域共同的不变式)末尾。

### 每个代码一节：十项

每节固定写十项，用加粗标签：

| 项 | 写什么 |
| --- | --- |
| 功能描述 | 做什么、不做什么；归属未定的先写明主张 |
| 示例 | 一个具体的操作与屏幕上看到的结果，或一段输入与输出 |
| 理论基础 | 用到的数学或算法，写到能照着算 |
| 实际应用 | 别的产品怎样做，有哪些失误 |
| 接口与结果 | 类型、函数、错误与空结果；都是研究草图，名字可以改 |
| 前置条件 | 要别人先有什么；每条标明有没有核实 |
| 工程要点 | 边界情形、上限、取舍；要回答的问题写成“问……答……” |
| 验证方法 | 哪些穷举、哪些金样、哪些负例，在哪里跑 |
| 版本落点 | 照录目标全集的落点；几版各做哪一部分与判据 |
| 风险 | 会出什么事，早期信号是什么，怎样应对 |

每份域文档另有域概览、域内共同约定、域内依赖与建议顺序、本域向别的项目提的请求、未纳入本域的内容与参考文献。

### 版本落点与触发

- **落点只写版本。** 一格用“、”连起几个版本，例如“0.2、0.3、0.5”。67 个代码分几版做，每版做哪一部分写在目标全集的[拆分的代码](../../plans/kamp-target-scope.md#拆分的代码)。
- **七版的主题**：0.1 契约与测量，0.2 主机绘图台，0.3 可靠曲线（主机），0.4 三维与场图，0.5 文档里的交互图形，0.6 产品屏、导出与验收输入，1.0 定版；另有不成版的“1.0 之后”。0.4 与 0.5 的主题固定、次序暂记：哪一版的前提先到就先做哪一版，同时到时文档版在先。0.4 分场图与曲面两段；三维与场图进文档固定在 0.6。
- **触发**是一版可以开工的外部条件，例如 0.3 等 kalyx 的标签 `v0.7.0`；**门**是一版算做完要满足的判据。门里不放还没有到手的前提，所以每版在自己的前提下都做得完。各版的触发与门见目标全集的[版本总表](../../plans/kamp-target-scope.md#版本总表)。
- **浮动**指别的项目的前提到位了才做的内容，列在目标全集的[浮动内容](../../plans/kamp-target-scope.md#浮动内容)。一版实例化时逐条核对：前提已到的转为正式内容，并进门；没有到的留作浮动，不进门。
- **立项**在本文里指批准目标全集并合并立项 PR，从那时起 0.1 才开始。负责人 2026-12-23 已批准立项，先只做 0.1（Q-N1、P-1）；合并立项 PR 另经他批准。

### 出处、题号与核对标注

**引文的格式**是“仓库@提交:路径:行号「逐字摘录」”，省略处用“……”。引文只证明那一处这样写，不证明它有约束力。外部资料写在各文档的参考文献里，标明读过原文还是只见过摘要。

**三个标注**：**已核实**指读过原文或源码，或用脚本算过；**推断**指由已核实的事实推出，没有直接的依据；**未知**指没有查到，或要实测才知道。

**数字的来历只有三种**（[Z 域约定四](kamp-target/z-engineering.md#域内共同约定)）：实测，写明机器、日期与二进制的摘要；推算，写明从哪个实测、按什么式子；起步值，凭判断先定，等测量改。Pi 5 上还没有做过任何测量，所以本文与域文档里关于计算器快慢的数字都是推算或起步值。

**题号。** 题分三组，已答的与默认在目标全集的[决定事项](../../plans/kamp-target-scope.md#决定事项)，没有答的连同推荐与最晚时点在[未决事项](../../plans/kamp-target-scope.md#未决事项)：

- 立项时答完的 7 题：Q-N1 至 Q-N4，Q-N6 至 Q-N8。同日另答的 8 件编作 P-1 至 P-8。Q-N5 的号空着，它问的事改成了默认-14。
- 可以等到某一版开工之前的 14 题：Q-C1 至 Q-C11，Q-C13 至 Q-C15。其中 Q-C1 已在 2026-12-23 答，Q-C8 的前一半（性能要求定多少）已在 2026-12-25 答，Q-C13 已在 2026-12-26 作废（OD-W25）。Q-C12 的号空着，不再用：它问联合验收的图形锁哪个 kalyx，krepi 的计划已经写清。
- 照惯例先取的 15 条：默认-1 至默认-15。负责人整体接受（P-3，2026-12-23），仍可逐条否决。

Q-C 的题正文写“照推荐写（题 Q-…，负责人未定）”，意思是按推荐往下写，答别的时那一处要改；改什么写在同一处。

**Q-C1 已答：两问都能**（负责人 2026-12-23）。窗口变了，或参数、式子、设置变了，都可以先显示旧图，标明是旧的，不参与读数；第二种写明是哪个值算的，新的一幅齐了整幅换上。由旧列推出、对新窗口仍有效的列不算旧图。域文档里写“Q-C1 没有答，按‘不能’做”“负责人未定”的地方都照这一条读，取那里写的“能”的一种做法。另有几处没有写题号，或写了题号仍会读错，一并定在这里：

- D09 的状态表取“能”一栏，`show_late` 的默认值为真。
- “旧图最多再留 2 帧”、安静档、粗图的 28 ms 与 24 ms 两个门槛，都是答“不能”时的退法，不再用。粗图慢了只是落后几个值；快一些仍然更好，但不是必须赶上的数。
- 换窗的一半（V06）从 0.5 做起。在那之前，放大与跳到别处仍清空并写“计算中”；平移与缩小照旧画仍有效的列。
- 示例脚本里 `hold data` 之后右移一步的一行，期望不改成“旧图的样子”：右移以后旧列仍有效，不是旧图。
- 图上的字样现在只有“旧参数”“旧初值”“旧窗口”三种；改写式子与换角度制的两种，由 0.2 写 F13、F15 时补。

### 快照之后的变化

域文档的引文取自第一组快照。2026-12-23 对过 koine、kalyx、krepi 的新提交，没有一处推翻正文。影响 kamp 的有七条。

**一、kosmo 0.3 已经实例化。** 它只在主机上跑，管数学组件、二维编辑与排版：`koine@33f6fe7c:plans/kosmo-0.3.md:3`「0.3 于 2026-12-22 实例化」。影响有三条：

- 控件叶子能由内容报出自己的尺寸，图例行里的公式因此有了来源，写在 [F13](kamp-target/f-render-2d.md#f13-图例与保证等级) 与 [Z05](kamp-target/z-engineering.md#z05-给-kosmo-的需求)。
- 图上的公式排版与二维的公式输入有了确定的来处，[M13](kamp-target/m-spec-modes.md#m13-输入模板与式子检查) 与 [F12](kamp-target/f-render-2d.md#f12-标签摆放与直接标注) 的落点不变。
- 坐标平面提前到位的那条近路开始计时。规则是 `koine@33f6fe7c:plans/kosmo.md:155`「krepi 0.2 实例化之前主机版本已做完时，由计划变更插入一个主机版本」，所以要它带上图形视图的切片，须在 kosmo 0.3 过门之后、krepi 0.2 实例化之前谈成（Z05 的 kosmo-1 与 kosmo-2 之一）。

**二、导出公式与矩阵输入改到了 kosmo 的结构化数学版。** 原来在 0.3 的两样移了过去：`koine@33f6fe7c:plans/kosmo-target-scope.md:475`「LaTeX 与两种 MathML 在结构化数学版」，`koine@33f6fe7c:plans/kosmo-target-scope.md:611`「矩阵与向量的编辑模型与排版语料（E10）」。影响有两条：

- 把读数或曲线的方程复制成 LaTeX、MathML（[A13](kamp-target/a-trace-analysis.md#a13-分析结果的取出与固定标注)），最早随那一版；之前只复制线性文本。
- 坐标平面与图形视图也在那一版，kamp 0.5 等的正是它。那一版更重了，标签多半更晚（**推断**）。kosmo 若先打一个含坐标平面与图层宿主的检查点，kamp 0.5 就不必等整版做完（图层宿主见[用语](#用语)）。

**三、双向文字排到 1.0 之后。** 原文是 `koine@33f6fe7c:plans/kosmo-target-scope.md:475`「双向文字排在 1.0 之后，界面语言含从右到左的文字时由当时的计划变更提前」。[L12](kamp-target/l-document-app.md#l12-本地化消息表) 的首批语言因此不能含从右到左的文字；现在推荐的英文、德文与伪语言不受影响。

**四、没有调用者的控件不提前建。** 原文是 `koine@33f6fe7c:docs/research/kosmo-target/c-controls.md:151`「没有调用者的不在 0.2 建，随首个调用者：开关与单选组随 0.4 的 H08，复选框随 0.5 的 C04，键位提示条随 0.5 的 K08」。渐近线、图层显隐与图例的开关要用这几种控件，kamp 0.5 开工时核对所锁的标签里有没有，没有就先用菜单项。

**五、翻盖机型的屏幕也定了。** `koine@33f6fe7c:docs/decisions/0109-kyto-clamshell-form-decision.md:18`「锁定 6.67″ 20:9」，与横握机型同一幅面，所以[标准窗](#用语)与参考像素的算法两种机型共用。另有两处与键有关：

- 翻盖 1.0 内置指点装置，但 `koine@33f6fe7c:docs/decisions/0109-kyto-clamshell-form-decision.md:79`「原生应用的任何功能都不得依赖指点才能完成」，与[不变-13](#跨域共同的不变式) 相合。
- 同一份决定要 `koine@33f6fe7c:docs/decisions/0109-kyto-clamshell-form-decision.md:86`「反斜杠、Tab 或空格与 `:` `=` `>` `-` `|` `_` `.` 在基本层单键直达」。[A11](kamp-target/a-trace-analysis.md#a11-键位方案与全键盘脚本) 的键入与缩小用到其中的 `=`、`-` 与 `.`；放大用的 `+` 没有点名，要靠给 kyto 的键位需求去要（[Z07](kamp-target/z-engineering.md#z07-给-krepi-与-kyto-的需求) 的 kyto-1）。给不了时，`=` 在图上兼作放大，空的键入框改由 `j` 打开。

**六、kalyx 的命令行能走到每一种操作。** `kalyx@08e233bf:README.md:73-74`「The command-line program `kalyx` reaches every operation of the dispatch table.」[D04](kamp-target/d-data-jobs.md#d04-逐点求值) 在 0.2 用的精确代入因此可以在命令行上手工核对，kamp 的计算进程照旧调用库。列表一类的值能显示了，字面量与编码还没有：`kalyx@08e233bf:docs/components/value/contract.md:44-45`「The literals and the wire encoding of collection values, and controlled iteration remain planned for release 0.3.」数据列（[M12](kamp-target/m-spec-modes.md#m12-数据点列与拟合曲线图层)）要等它们。图形内核（kalyx 0.7 的 Q1–Q5）仍没有代码。

**七、krepi 仍没有应用要的服务。** `krepi@3ef6caea:README.md:161`「Requirements and contracts written; no code yet」说的是进程间通信、等待与系统调用分发。kamp 0.5 要的作业、文档与显示服务都在它们之上，所以仍对着 kosmo 的脚本化替身开发，设备上的收据照写“设备验收：等待”。

行号也动了：域文档引到的 kosmo 目标全集第 593 行以后各处，在新提交里后移四到六行。文字只有一处变了，结构化数学版的门加了“矩阵与向量输入”：`koine@33f6fe7c:plans/kosmo-target-scope.md:603`「矩阵与向量输入、结构化输入输出、单位与显示设置、图形视图（与 kamp）、几何视图（与 kyklo）」。末两项要不要 kamp 与 kyklo 先交图，字面上看不出；照 kosmo 的总则 `koine@7e52ff95:plans/kosmo.md:128`「各自的门只认自己的证据」就不要。kosmo 2026-12-24 已写清：不要（Z05 的 kosmo-2 之二，OD-U158）。

## 域文档索引

| 域 | 文档 | 代码 | 管什么 | 版本 | 主要的 crate |
| --- | --- | --- | --- | --- | --- |
| M | [图形规格与绘图模式](kamp-target/m-spec-modes.md) | M01–M14，14 个 | 一张图里画什么：图层、各种绘图模式的字段与检查、计算设置 | 0.2、0.3、0.5、0.6、1.0 | `kamp-spec`、`kamp-data`、`kamp-worker`、`kamp-app` |
| D | [绘图数据与作业](kamp-target/d-data-jobs.md) | D01–D13，13 个 | 请求怎样变成一批批数据：格式、版本戳、作业的开始与收场、重算的调度、缓存 | 0.1、0.2、0.3、0.4、0.5、0.6、1.0 | `kamp-spec`、`kamp-data`、`kamp-fixture`、`kamp-worker`、`kamp-app` |
| F | [二维呈现](kamp-target/f-render-2d.md) | F01–F15，15 个 | 数据怎样变成平面上的像素：裁剪、线、标记、填充、图例，以及没有画全时的样子 | 0.1、0.2、0.3、0.4、0.5、0.6 | `kamp-render2d`、`kamp-spec`、`kamp-data` |
| V | [视口与坐标](kamp-target/v-viewport.md) | V01–V07，7 个 | 图看的是平面的哪一块：窗口、换窗、自动取窗、空窗的原因 | 0.1、0.2、0.3、0.5、1.0 之后 | `kamp-data`、`kamp-app`、`kamp-render2d`、`kamp-worker` |
| A | [追踪、分析与图上交互](kamp-target/a-trace-analysis.md) | A01–A13，13 个 | 使用者在图上做的事：走光标、求零点与积分、拖动、滑杆、键位 | 0.1、0.2、0.3、0.4、0.5、0.6 | `kamp-data`、`kamp-app`、`kamp-render2d`、`kamp-spec`、`kamp-worker` |
| S | [三维](kamp-target/s-surfaces-3d.md) | S01–S12，12 个 | 曲面：网格、消隐、转动、等高线、三维的快慢 | 0.1、0.4、0.6 | `kamp-render3d`、`kamp-spec`、`kamp-data` |
| O | [方向场与相图](kamp-target/o-fields-phase.md) | O01–O07，7 个 | 微分方程的图：斜率场、方向场、解曲线、相图 | 0.1、0.4、0.6 | `kamp-spec`、`kamp-data`、`kamp-worker`、`kamp-render2d`、`kamp-app` |
| L | [文档、应用与导出](kamp-target/l-document-app.md) | L01–L15，15 个 | 图放进文档之后的事：保存、重建、撤销、受限、无障碍、文字、导出，以及主机绘图台 | 0.1、0.2、0.3、0.4、0.5、0.6、1.0 | `kamp-app`、`kamp-desk`、`kamp-data`、`kamp-render2d`、`kamp-spec` |
| Z | [横切工程](kamp-target/z-engineering.md) | Z01–Z15，15 个 | 仓库、分界、对外的请求、验证、测量、发布 | 0.1、0.2、0.3、0.4、0.5、0.6、1.0 | 只有检查工具与 `cases/`，不装产品代码 |
| 合计 | 九份 | 111 个 | | | |

“版本”一列是该域代码落点的并集，不表示每版都有给使用者的能力；例如 M 域的 1.0 只有保存格式的兼容核对。代码逐个的名称与落点在目标全集的[代码目录](../../plans/kamp-target-scope.md#代码目录)。

### 域间边界

一次画图的路径把九个域串起来。M 域写下要画什么；V 域给出窗口；D 域把两者合成请求，交给 worker（在单独的进程里调用 kalyx 的程序），收回数据；F 域画平面，S 域画曲面，O 域画微分方程的图；A 域处理走光标、分析与拖动；L 域把图放进文档；Z 域管仓库、验证、测量与对外的请求。容易两边都写、或两边都不写的事，照下表分：

| 事 | 归哪里 | 另一边做什么 |
| --- | --- | --- |
| 画什么，与画成什么样 | 规格的字段归 [M01](kamp-target/m-spec-modes.md#m01-图形规格与版本迁移)，图元与样子归 [F01](kamp-target/f-render-2d.md#f01-视图模型与图元映射) | 规格不写像素、颜色的数值与连线方式 |
| 图层的笔号 | 分配归 [M02](kamp-target/m-spec-modes.md#m02-图层列表与编辑)，由笔号得到颜色、线型与标记归 [F11](kamp-target/f-render-2d.md#f11-曲线色板笔与主题) | — |
| 请求与批，与图元 | 从请求到并入视图模型归 D 域，视图模型以后归 F、S、O 三域 | D 域不管颜色与字样；画图的代码不发请求 |
| 旧数据怎样判 | [D02](kamp-target/d-data-jobs.md#d02-版本戳与旧批丢弃) | 换窗后的旧图能不能先画着归 [V06](kamp-target/v-viewport.md#v06-临时重投影)，参数变了的归 [D09](kamp-target/d-data-jobs.md#d09-重采样调度与防饥饿)，别处只引用 |
| 由旧列推出的、对新窗口仍有效的列 | [D11](kamp-target/d-data-jobs.md#d11-编译结果采样缓存与内存上限) | V06 只管不再有效的那些 |
| 点数上限与画图命令的预算 | 样本的点数归 [D05](kamp-target/d-data-jobs.md#d05-kalyx-图形内核适配)，命令与元素归 [F14](kamp-target/f-render-2d.md#f14-命令预算图层缓存与局部重画) | 数列与点列的 4,096 归 [M06](kamp-target/m-spec-modes.md#m06-数列与离散点)，初值点的个数归 [O06](kamp-target/o-fields-phase.md#o06-初值点与多初值) |
| 保证等级的字样，与状态的样子 | 字样总表归 [F13](kamp-target/f-render-2d.md#f13-图例与保证等级)，终态与“计算中”的画法归 [F15](kamp-target/f-render-2d.md#f15-计算中未判定截断与失败的画法) | 别处只报键与参数 |
| 图上空着的原因 | [V04](kamp-target/v-viewport.md#v04-空窗说明) | A 域、F 域引用它的说法 |
| 渐近线 | 竖直的归 [F05](kamp-target/f-render-2d.md#f05-间断端点与渐近线提示)（来自排除点），水平与斜的归 [A03](kamp-target/a-trace-analysis.md#a03-兴趣点与吸附)（来自分析请求） | 极坐标与参数曲线的归各自模式的一节 |
| 式子里没有定义的变量 | [M13](kamp-target/m-spec-modes.md#m13-输入模板与式子检查) | [A09](kamp-target/a-trace-analysis.md#a09-滑杆联动) 只管已有变量的滑杆 |
| 三维的像素 | 深度、消隐与着色归 S 域，像素块交给 [F10](kamp-target/f-render-2d.md#f10-位图通道) | 盒子的线与文字用 F 域的图元 |
| 三维的转动键 | 动作归 [S04](kamp-target/s-surfaces-3d.md#s04-相机与键控转动)，键归 [A11](kamp-target/a-trace-analysis.md#a11-键位方案与全键盘脚本) | — |
| 键位 | 全部写在 A11 一张表里 | 各节只写动作的名字 |
| 撤销一次退多少 | [L06](kamp-target/l-document-app.md#l06-撤销分组与语义编辑) | A、M、O 三域只说自己的动作属于哪一组 |
| 只读显示与占位 | [L04](kamp-target/l-document-app.md#l04-图形区域提供方) | 题面里的图（[L13](kamp-target/l-document-app.md#l13-学习活动里的只读图形)）与受限模式（[L09](kamp-target/l-document-app.md#l09-受限模式)）引用同一个机制 |
| 微分方程的说明文字 | 内容归 [O07](kamp-target/o-fields-phase.md#o07-方法容差与误差说明)，文字表归 F13，译文归 [L12](kamp-target/l-document-app.md#l12-本地化消息表) | — |
| 算例 | 总表与编号归 [Z10](kamp-target/z-engineering.md#z10-算例库与负例) | 各节在“示例”与“验证方法”里引编号 |
| 测量 | 二维归 [Z11](kamp-target/z-engineering.md#z11-二维性能测量与-if-20-场景)，三维归 [S12](kamp-target/s-surfaces-3d.md#s12-三维性能要求与-pi-5-测量) | 各节只写起步值与“由哪一处修订” |
| 向别的项目的请求 | 理由写在认领的代码里，能直接转交的正文在 [Z05](kamp-target/z-engineering.md#z05-给-kosmo-的需求)、[Z06](kamp-target/z-engineering.md#z06-给-kalyx-的需求)、[Z07](kamp-target/z-engineering.md#z07-给-krepi-与-kyto-的需求) | 各域末尾的表只列号与退法 |

与别的项目的界线现在都是 kamp 的主张，要由四方的分界决定来定，草稿归 [Z04](kamp-target/z-engineering.md#z04-分界-adr)：

- **与 kalyx**：图形的数学归 kalyx。判据是[不变-1](#跨域共同的不变式) 里的一句话。
- **与 kosmo**：坐标平面（轴、刻度、网格、平移缩放、窗口的版本）是 kosmo 的 C06，图层、曲线命中与绘图 worker 归 kamp：`koine@7e52ff95:docs/decisions/0033-kosmo-long-term-plan.md:347`「框架提供坐标平面（轴、刻度、网格、平移缩放、视口版本），kosmo 持有视口与坐标轴等装饰；kamp 渲染图层，提供绘图模式、曲线命中测试与绘图 worker」。这是 kosmo 一方登记的立场（B68）。追踪、拖动与图例它没有定：`koine@7e52ff95:plans/kosmo-target-scope.md:607`「追踪、拖动与图例的归属留给分界 ADR」。kamp 的立场是三件都归自己（负责人已定，Q-N4，2026-12-23）；kosmo 已签分界稿，正式的 ADR 还没有合入。
- **与 kyklo**：几何构造、测量与轨迹归 kyklo，方程给出的曲线归 kamp；两边共用坐标平面与六句约定（[Z14](kamp-target/z-engineering.md#z14-与-kyklo-的共同题)）。

### 研究顺序

各版做什么由目标全集定。这里写将来开工时每个域先做什么、为什么。跨域的四条先后最要紧：

1. **连续性判据的请求最先交。** 它要在 kalyx 0.5 实例化之前登记，是所有请求里期限最早的（[Z06](kamp-target/z-engineering.md#z06-给-kalyx-的需求) 的 kalyx-1）。它与另外几条登记给 kalyx 的请求单独做，立项 PR 合并之后就能交，不等分界草稿。没有它，“只连已证明连续的”缺少数据来源。
2. **先定六句共同约定，再写分界草稿，最后写三份需求。** 反过来写，需求要跟着分界改两遍（[Z14](kamp-target/z-engineering.md#z14-与-kyklo-的共同题)、[Z04](kamp-target/z-engineering.md#z04-分界-adr)，然后是 Z05、Z06、Z07）。
3. **保存格式的一节赶在 krepi 0.2 实例化之前补登**（[L01](kamp-target/l-document-app.md#l01-保存格式与-if-12-补登)）。这是硬期限，过了要走变更流程。
4. **三维的光栅器在 0.1 就做原型**（[S02](kamp-target/s-surfaces-3d.md#s02-深度缓冲光栅化与消隐)）。它决定三维能不能在 CPU 上做，不能时越早知道越好；它不等 kalyx，也不等 kosmo。

| 域 | 先做什么 | 为什么 | 最小的可用切片 |
| --- | --- | --- | --- |
| M | [M01](kamp-target/m-spec-modes.md#m01-图形规格与版本迁移) 的往返与不认识内容的保留；0.3 先做 [M14](kamp-target/m-spec-modes.md#m14-显式数值化与计算设置) | 每种模式都往规格里加字段，一开始就有注入测试，加错了当场看见；设置怎样进请求决定每种请求的样子 | M01、M02、M06：能存能读的规格，加一个真实的数列图 |
| D | [D01](kamp-target/d-data-jobs.md#d01-if-25-绘图一份) 的草案；再是 D02、D07、D08 的状态机与穷举，然后 D03、D09 | 草案是两处硬期限的输入；D02、D07、D08、D09 四张转移表互相引用状态，要在同一个人手里一起改 | 0.3 的 D05、D06、D07：一层、一级质量、不缓存、不拆分 |
| F | [F02](kamp-target/f-render-2d.md#f02-裁剪与定点转换)、F03，再是 F01、F05 | 前两个是纯函数，最好测；后两个给出第一份能看的图 | 上面四个： $\tan x$、 $\lfloor x\rfloor$、 $\frac{x^2-1}{x-1}$ 三张金样（存进仓库、逐字节比的标准输出），证明不跨极点连线 |
| V | 0.1 三份需求由同一个人一次写完；0.2 只做 [V01](kamp-target/v-viewport.md#v01-视口接入与图层宿主) | 三份引用同一组窗口；F02 与 D02 都等它的类型 | 视口类型、测试视口、三条换窗命令 |
| A | [A11](kamp-target/a-trace-analysis.md#a11-键位方案与全键盘脚本) 的动作表；再是 A01、A02 | 键位要在 kosmo 与 kyto 的决定之前交出；键盘脚本是验收光标的办法 | 一条脚本化的 $1/x$：能走，走到 0 时写“没有定义” |
| S | S02 的原型；0.4 先接 S01 与 S03，再做 S07 | 没有边界裁剪，圆盘与极点的例子画不对，后面的金样都会返工 | S01–S05、S07，加 S06 的基本光照 |
| O | [O04](kamp-target/o-fields-phase.md#o04-等距流线) 的停止判据需求；0.4 先做 O01 与 O02 | 需求要在 kalyx 0.6 实例化之前交；没有格点与长度规则就画不出场 | 斜率场，加一个键入的初值与它的解曲线 |
| L | L01 的补登；0.2 先做 [L14](kamp-target/l-document-app.md#l14-主机绘图台与示例图形) 的头与截图命令 | 期限最硬；有了绘图台，别的域才有地方看结果 | L04 的状态机，对着同进程的替身显示一张图 |
| Z | [Z01](kamp-target/z-engineering.md#z01-仓库布局依赖与许可)、Z03、Z12；[Z08](kamp-target/z-engineering.md#z08-验证分级与确定性规则) 赶在第一段状态机代码之前 | 有地方放代码、有检查可跑、有标签可打；验证的约定晚定，穷举要倒回去补 | 前三样 |

0.4 分两段，不一起等。场图段用不到三维的性能要求，0.3 过门就能开工；要不要等曲面段是 Q-C7，推荐不等。曲面段另等两样：负责人登记三维性能要求（Q-C8，2026-12-25 已到），kalyx 给出曲面单元的连续标志（KX-08）。kalyx 答“没有”标志时，曲面移出 0.4，0.4 凭场图段过门。

### 未纳入目标研究的内容

域文档各有“未纳入本域的内容”，不做与推后的功能在目标全集的[排除](../../plans/kamp-target-scope.md#排除)与 [1.0 之后](../../plans/kamp-target-scope.md#10-之后)。下面是整个研究没有做的事：

- **没有实测 Pi 5。** 计算器上的快慢都是推算，首次测量是 0.1 的内容。
- **没有请真实使用者试用。** 字样看不看得懂、标记分不分得清，写成了要试的问题，没有结论。
- **没有对专利下法律结论。** 只列事实，要不要请人看是 Q-C4。
- **没有逐任务拆分，也没有日期。** 任务数是每版的估计；别的项目多半没有日期，本文只排先后。
- **不替别的项目写判据或排版本。** 要别人做的写成请求，写明最低要求与没有时怎样退。
- **不写几何与证明的内容。** 视图数据契约的几何一份归 kyklo，证明一份归 krino，本研究只写绘图一份。
- **不做形式证明。** 要紧的规则用有界穷举，做法在 Z08。
- **不另写绘图库，也不收集使用数据。**

## 用语

域文档第一次用到时会再解释。这里只收几个域都用、又容易混的词。

| 词 | 意思 |
| --- | --- |
| 图层 | 一张图里的一条曲线、一个区域或一张曲面，各有自己的模式与笔 |
| 窗口、视口 | 窗口是图上看见的那一块数学平面，写成 $[a,b]\times[c,d]$；窗口加像素尺寸加版本叫视口。kosmo 与 kalyx 的文档也写“视窗” |
| 列 | 绘图区从左数的一列像素。请求里写明有几列，数据照列给 |
| 设备像素、参考像素 | 前者是屏上真实的像素；后者写作 rp，是视角约 0.0213° 的长度，产品屏上 1 rp 是 2 个设备像素（**推断**）。O 域说的“逻辑像素”就是 rp |
| 标准窗 | 打开新图时的窗口。等比、每单位 80 像素：纵向 $\pm6.75$；横向图例在旁时 $\pm12$，不显示图例时 $\pm15$（负责人已定，Q-N8，2026-12-23） |
| worker | kamp 的计算进程，唯一调用 kalyx 的程序；与画图的一侧分开运行 |
| 作业 | worker 执行的一次请求，有唯一的终态 |
| 批、块 | 批是一条消息；块是覆盖同一范围的几批合在一起，画出、丢弃与限速都以块为单位 |
| 戳 | 一组四个版本号：源、环境、设置、视图。写明数据按什么算出 |
| 在途、待发 | 在途是交给了 worker、还没有终态；待发是排在后面的那一个 |
| 信用 | 接收方准许对方再发几块的额度，用来防止堆积 |
| 粗图、细图 | 两级质量。粗图先出，细图随后换上 |
| 段、排除点 | 段是一串排好次序的样本，带一个记号，写明中间有没有证明连续，有证明的才连线；排除点是曲线断开的地方，有极点、跳跃、可去间断、定义域边界与未判定五种 |
| 包络、未解析列 | 包络是一列里函数值的上下界。它比样本的最高与最低多出不到一个像素高时，这一列叫已解析；多出更多的叫未解析，画成竖条纹 |
| 保证等级 | 四级：精确、有误差保证、估计值、仅供参考。英文名是 `Exact`、`Certified`、`Estimated`、`Heuristic` |
| 终态、停止原因 | 终态说一个作业怎样结束；停止原因说一条轨迹为什么到此为止，是正常的结果 |
| 旧图 | 窗口或参数已经变了、按旧的那组算出的图。可以临时显示，标明是旧的（Q-C1） |
| 占位、只读 | 占位是没有图，只有一句话；只读是有图，不能改 |
| 绘图台 | 主机上的一个小程序，开一个窗口显示图、收按键，给 kamp 自己开发与验收用，不发给使用者 |
| 图层宿主 | kosmo 的坐标平面控件收图层的那个入口。没有它之前用测试视口代替 |
| 脚本化数据 | 测试用的假数据，由固定的脚本给出，不调用 kalyx。它在界面上写明 |
| 离散点 | 使用者列出的点，或本来就离散的数列项。它们不需要采样，也不连线 |
| 金样 | 存进仓库的标准输出，新的输出逐字节去比 |
| 标签、锁 | 标签是仓库里不再移动的版本记号；锁是写死自己用的是对方哪一个标签 |
| 托管 CI | GitHub 托管机器上的必过检查，是 kamp 各版的门所认的主要证据。门只认 kamp 自己的证据，别人的收据只引用（默认-14） |
| 分界 ADR | 四方（kalyx、kosmo、kamp、kyklo）各做哪一段的决定，由 kamp 起草（负责人已定，Q-N3 甲，2026-12-23），就是 [ADR-0129](../decisions/0129-kamp-boundary.md)；来历见 [分界稿](../proposals/kamp-boundary.md) |
| 整机流程 1 | casξ 验收的四条整机流程之一：定义参数与函数，图、表与笔记保持同步，动滑杆，撤销，保存重开。kamp 供其中的图 |
| R04 例 2 | krepi 的一项联合验收：绘图的平移与缩放，不跨渐近线连线 |

## 跨域共同的不变式

不变式是任何时候都要成立的规则。下面十七条各被三个以上的域用到，写成能判定对错的话。每条写四样：依据，定义处（细则只在那里改），哪些代码落实，怎样检验。依据引得出已定的决定或 kamp 范围页的，写原文；引不出的写“研究的推荐”。规则为什么成立，写在[共同的理论基础](#共同的理论基础)的命题里，这里只点命题的号。编号前缀“不变-”是新起的，与各域自己的编号对照见本节末尾。

**不变-1 图形的数学归 kalyx，kamp 只做判据准许的加工。** 判据是一句话：

> 输入只有 kalyx 已经返回的值和使用者写下的式子，加工只套用模式定义里写死的公式，不求解、不搜索、不汇总，并且图上的每一条断言要么由 kalyx 的证据带着、要么不看具体数据就恒成立，这样的一步是绘图模式，归 kamp；三条里有一条不满足，它就是图形的数学，归 kalyx。

- 依据：大方向已定，`koine@7e52ff95:docs/decisions/0024-kalyx-refoundation.md:180`「金融、绘图、几何应用只承担交互与渲染」，`kamp@87dc2ade:docs/scope.md:25-26`「kamp does not compute the mathematics of a graph itself」。这一句判据是研究的推荐，要进分界的决定。
- 定义处：[M 域“判据”一节](kamp-target/m-spec-modes.md#判据一步加工算绘图模式还是图形的数学)，附逐例的判断表。
- 落实：M07 的阶梯线、M09 的圆锥参数式、M11 的换坐标、S08 的旋转面、A07 的法线、D11 与 V06 的旧列两两合并、A06 的阴影、V03 的取窗、Z04 的草稿。
- 检验：准许的加工只许放在两个模块里，并登记在一张表上，现在六项，就是“落实”里列的前六样（[Z08](kamp-target/z-engineering.md#z08-验证分级与确定性规则)）。[D05](kamp-target/d-data-jobs.md#d05-kalyx-图形内核适配) 的适配遇到不认识的种类报错，不自己补。
- 三样容易判错。旧列两两合并算准许的加工，因为“新列已解析”对任何数据都成立（命题 3）；判据里的“汇总”指由数据归纳出新断言，两个区间取并不算。A06 的阴影不在表上：它照 kalyx 给的边界或列包络涂色，没有得出新数据。V03 的取窗也不在表上：它得出的是看哪一块，不是图上的断言。

**不变-2 画图时不计算。** 画图的代码只读视图模型，不求值，不发请求，不等结果。

- 依据：`kamp@87dc2ade:docs/scope.md:86`「Drawing reads only view models. Rendering never runs a computation;」。
- 定义处：[Z08](kamp-target/z-engineering.md#z08-验证分级与确定性规则) 的三道检查，与 [Z01](kamp-target/z-engineering.md#z01-仓库布局依赖与许可) 的依赖表。
- 落实：两个渲染 crate 的全部代码，即 F 域与 S 域画图的部分；S04 的转动只重画，不重新采样；O04 的流线布置要反复积分，所以放在 worker，不放在画图的代码里。
- 检验：两个渲染 crate 的依赖闭包里没有 kalyx；渲染的公开函数的参数里，连同内层字段，都不含 `Expr`（图例因此只收小结构 `LegendInput`，见 [F13](kamp-target/f-render-2d.md#f13-图例与保证等级)）；转动曲面的键盘脚本断言作业数为 0（S04）。

**不变-3 只连已经证明连续的。** 两个样本之间能连线，只有一种情形：它们在同一个带着连续证明的段里次序相邻，中间略去的只能是降采样按误差界删掉的样本（[F03](kamp-target/f-render-2d.md#f03-段内降采样)）。段与段之间从不连线。没有证明的样本画成点。按模式定义就该画的线不算样本间的连线，例如蛛网图的阶梯。

带着证明的段里，只有四处可以不画折线：

- 窗口外裁掉的部分；
- 换成竖条纹的未解析列；
- 画图的元素不够用时改画的密带，也就是按列涂的竖直条带（[F04](kamp-target/f-render-2d.md#f04-列包络带与未解析列)、[F14](kamp-target/f-render-2d.md#f14-命令预算图层缓存与局部重画)）；
- 端点隔得太远、裁剪算不准的一般线段，计入未解析（[F02](kamp-target/f-render-2d.md#f02-裁剪与定点转换)）。

- 依据：`kamp@87dc2ade:docs/scope.md:95`「Pieces of a curve or surface are joined only where continuity is proved.」；`koine@7e52ff95:docs/research/cas-target/q-graphics-geometry.md:29`「只有已证明连续的相邻样本才连成一段」；`koine@7e52ff95:docs/research/kosmo-target/u-views-first-party-apps.md:339`「段与段之间从不连线，哪怕两段在屏幕上相距不到一个像素。」点值证明不了连续（命题 5），有证明时连线才对（命题 6 至 9）。
- 定义处：[F 域 C3](kamp-target/f-render-2d.md#域内共同约定)；数据一侧是 [D01](kamp-target/d-data-jobs.md#d01-if-25-绘图一份) 的批体不变式。
- 落实：D01、D05、D10、F01 至 F05、F09、F14、M03 至 M06、M08 至 M11、S01、S03、O03、L08。
- 检验：从 `Points` 批体取折线编译不过； $\tan x$、 $1/x$、 $\lfloor x\rfloor$、 $\sin(1/x)$ 四例的金样；曲面上有顶点无定义的单元不许标“可连”（[S01](kamp-target/s-surfaces-3d.md#s01-曲面网格与单元分类)）。

**不变-4 旧数据不落图，也不参与读数。** 一块数据的四项戳（源、环境、设置、视图）全等于图层当前的戳，才并入图。单点的读数与窗口无关，只比前三项。

- 依据：`kamp@87dc2ade:docs/scope.md:92-94`「Plot data is drawn only against the source, environment and settings versions it was computed from」与同处的「An old view receives no new data.」读数只比三项是研究的推断，理由是求值请求里没有窗口。为什么用“相等”比较：命题 10。
- 定义处：[D02](kamp-target/d-data-jobs.md#d02-版本戳与旧批丢弃)；读数的例外在 [D04](kamp-target/d-data-jobs.md#d04-逐点求值) 与 [A 域约定 4](kamp-target/a-trace-analysis.md#域内共同约定)。
- 落实：D02、D09、D11、F01、F14、V01、V06、A02 至 A05、A07、M09、O06、L03。
- 检验：在写明的范围里走遍改戳、作业与块的任意错序，违例为 0，故意改错规则时要能抓到。
- 例外只有临时显示旧图：标明是旧的，不参与读数（负责人已定，Q-C1，2026-12-23）。

**不变-5 一个作业恰好一个终态；取消先受理，就以取消收场。** 终态之后到的消息一律丢掉。取消走单独的通道，不排在数据后面。

- 依据：`koine@7e52ff95:docs/architecture/application-platform.md:80`「完成与取消竞争必须只发布一个终态」；`koine@7e52ff95:docs/research/kosmo-target/w-framework-core.md:1172`「取消先被受理则终于取消并丢弃结果」；`koine@7e52ff95:docs/research/kosmo-target/u-views-first-party-apps.md:310`「取消走控制通道，不排在数据批之后」。为什么恰好一个、总能结束、不会卡死：命题 11 至 13。
- 定义处：[D08](kamp-target/d-data-jobs.md#d08-取消停止与唯一终态) 的性质 T1 至 T5。
- 落实：D06、D07、D08、M09、O03、O04、F15、A10、L07。
- 时限到了照取消的办法收场，终态写“超限”。时限由计算进程之外的一方计，因为卡住的进程自己报不出来（命题 12）。
- 检验：在写明的范围里走遍块、信用、取消、断开、时限与宽限期的先后，包括计算进程不再应答、路上丢了一块；终态的枚举只有一处，画法直接收它。轨迹的停止原因不是终态，两样分开写（O 域 P8）。

**不变-6 停手之后一定有结果。** 使用者不再改动以后，每个图层最终要么是最新值的细图，要么停在一个写明的终态，要么因为内存压力还在而停在粗图，并写着“内存不够，只有粗图”，压力解除后自动补成细图。三种都不要求他再按一次键。

- 依据：研究的推荐。kosmo 只负责把结果标成过期，重算要由应用提交：`koine@7e52ff95:docs/research/krepi-target/ap-application-platform-services.md:676`「与视口有关的派生数据由应用在收到过期标记后提交」，所以这一条没有别人替 kamp 保证。成立的条件见命题 14。
- 定义处：[D09](kamp-target/d-data-jobs.md#d09-重采样调度与防饥饿) 的性质 G2。
- 落实：D09、D10、D11、A02、A09、A10、O06、F15。内存有压力时先只算粗图，压力解除之后自动补细图（[D11](kamp-target/d-data-jobs.md#d11-编译结果采样缓存与内存上限)），不等使用者再动手。
- 检验：调度的状态图没有环；两张图各两层的穷举里，每个停得住的状态都满足它。开始计算不等“停手 200 ms 后再算”一类定时器；D09 的 100 ms 只管何时换上，不管何时算。

**不变-7 等级不升级，“找全”只对当前窗口说。** kalyx 给的四级保证原样带到界面，一层曲线的等级取各段里最低的。“算完没有”与“有多可靠”是两件事，分开写。

- 依据：`koine@7e52ff95:docs/research/cas-target/q-graphics-geometry.md:28`「等级逐项标注，低等级不升级，结果回显所走的层」；`koine@7e52ff95:docs/research/cas-target/q-graphics-geometry.md:31`「并且只对请求的视窗成立」；`kamp@87dc2ade:docs/scope.md:68`「A result that kalyx marks complete is complete only for the requested window」。
- 定义处：等级的字样在 [F13](kamp-target/f-render-2d.md#f13-图例与保证等级)，“找全”的说法在 [A05](kamp-target/a-trace-analysis.md#a05-多解跳转与完整性说明)。
- 落实：D04、D05、D10、F13、A02、A03、A05、A06、M06、M08、O03、O07、L11。
- 检验：图例的等级不高于任何一段。同一级质量的块陆续到达时，等级只降不升；粗块被细块换掉时，照还留着的各段重新取最低，可以升高。两种情形各写一条测试。界面句子里的“本窗口内”不能省。数值解一律写“估计值”（O 域 P7）。

**不变-8 没有结果就写明，不留没有说明的空白，也不拿旧数顶替。** 在算、没有算完、没有定义、判不出、失败，各有一种样子和一句话。图太复杂、提交被拒时，先看戳：戳没有变，保留上一次的内容并报错；戳变了，清空这一层，写“图太复杂，没有画出来”。

- 依据：`koine@7e52ff95:docs/research/kosmo-target/u-views-first-party-apps.md:478`「读数未到时显示“…”，不显示上一位置的读数」；`kamp@87dc2ade:docs/scope.md:74`「truncated explicitly」。扩大到全部空白是研究的推荐。
- 定义处：终态与“计算中”的总表在 [F15](kamp-target/f-render-2d.md#f15-计算中未判定截断与失败的画法)，窗口空着的原因在 [V04](kamp-target/v-viewport.md#v04-空窗说明)，区域里没有图时的占位在 [L04](kamp-target/l-document-app.md#l04-图形区域提供方)。
- 落实：F04、F14、F15、V01、V04、A02、A05、L03、L04、L09、M02、M13、O05、S01。
- 检验：F15 的总表每行一张金样与一句字样，“失败”的数据留在画面上时测试必须报错；空窗的原因只写查清了的，查不出就写查不出（V04）。

**不变-9 同一输入得到同一字节。** 同一份规格、窗口、倍数与数据，视图模型、显示列表与像素逐字节相同，与线程、机器快慢、缓存在不在都无关。写明的例外有两个：撞上时间上限的作业，以“超限”结束并写明；窗口缩小 2 倍时由旧列合并出的列，与直接算的差不到一个像素高（D11）。

重用旧列与拆开并行都不许添出第三个例外：旧列连花掉的工作量与点数一起存，重用的加新算的超过整窗的预算或点数上限，就丢掉重用、整窗重新请求（D11）；拆不拆、拆几份只看请求，不看历史（D12）。

- 依据：`kosmo@611f5992:docs/architecture.md:2122-2123`「Dropping a cache that can be rebuilt and rebuilding it gives byte-identical pixels.」；`koine@7e52ff95:docs/research/cas-target/k-numerical-differential-equations.md:36`「相同的输入、选项和限额给出相同的结果；本域不使用随机数」；`kosmo@611f5992:framework/render/src/raster.rs:98`「reads no clock and no file」。充分条件见命题 17 至 19。
- 定义处：[Z08](kamp-target/z-engineering.md#z08-验证分级与确定性规则) 的十四条确定性规则，与“哪些逐字节一致、哪些只比性质”的表。
- 落实：F 域全部、S02、S04、O02、O04、D07、D11、D12、L07、L08、L11、Z09。
- 检验：金样不设容差；丢掉缓存重画再比一次。换了 kalyx 的标签，样本只比性质；PNG 比像素，不比文件。

**不变-10 送去计算的是原式与精确的数，舍入只做一次。** kamp 不化简、不约分使用者的式子。窗口边界与光标横坐标是精确数；窗口的舍入只在界面一侧做一次，worker 与 kalyx 照原值用。

- 依据：`koine@7e52ff95:docs/research/cas-target/q-graphics-geometry.md:26`「视窗边界是精确有理数，分辨率是像素列数与行数」；`koine@7e52ff95:docs/research/cas-target/q-graphics-geometry.md:30`「约分消去的因子仍是空洞」；`kamp@87dc2ade:docs/scope.md:68`「shown as mathematical objects, not read off the pixels」。“只舍入一次”是研究的推荐（KX-18）。列边界为什么要写成“起点加整数个列宽”、为什么先减后乘：命题 3、16。
- 定义处：式子在 [M 域“送去计算的是原式”](kamp-target/m-spec-modes.md#送去计算的是原式)，窗口在 [V01](kamp-target/v-viewport.md#v01-视口接入与图层宿主)，光标在 [A 域约定 1](kamp-target/a-trace-analysis.md#域内共同约定)。
- 落实：M03、M13、M14、V01、V02、D04、D05、A02、A04、A13。
- 检验：适配层分开报三样：使用者的原文，代入的参数值，用了哪一种包装。原文与规格逐字节比；包装只许是登记过的几种，例如限域与等式两边相减； $\frac{x^2-1}{x-1}$ 必有空洞；窗口相同、绘图区不窄于 800 像素时，同一段键盘脚本在几种屏宽上走到同一串 $x$（A02）。共享值转成小数会改变图，这一处由 M14 写明，代数数能不能原样送是 Q-C9。

**不变-11 文档里只有源内容、引用与可重建的视图状态。** 样本、网格、轨迹、分析结果、显示列表与快照都是缓存，丢了能重算，不进权威内容。

- 依据：`koine@7e52ff95:docs/architecture/application-platform.md:108`「源内容、引用与可重建视图状态」；`kamp@87dc2ade:docs/scope.md:73`「Computed samples are caches tagged with the engine and input versions; runtime memory is never saved」。
- 定义处：[L 域约定 1、2](kamp-target/l-document-app.md#域内共同约定)，与 [M 域“规格里不放什么”](kamp-target/m-spec-modes.md#规格里不放什么)。
- 落实：M01、L01、L03、D11、A13、S03、V01。
- 检验：随机平移、改值与撤销，用缓存与清空缓存各画一次，视图模型逐字节相同；缩小 2 倍是不变-9 写明的例外（[D11](kamp-target/d-data-jobs.md#d11-编译结果采样缓存与内存上限)）；分批杀掉进程再打开，图逐字节相同（[L03](kamp-target/l-document-app.md#l03-生命周期与重建)）；规格的类型里没有样本与像素字段。使用者钉下的标注存怎样得到它，另存钉住那一刻的值作留底；留底算作者的内容，不是缓存，丢了补不回来（A13）。

**不变-12 改文档只走语义编辑，看图的动作不进撤销。** 平移、缩放、转动、走光标都不改源内容，不进撤销，也不让文档里别的结果过期；它们只写视图状态，随下次保存写进文档（[L01](kamp-target/l-document-app.md#l01-保存格式与-if-12-补登)、L06）。开分析什么也不写。改参数、改式子、加初值点、钉标注是编辑，由文档服务提交，一次动作一组。

- 依据：`kamp@87dc2ade:docs/scope.md:99-100`「A drag on a graph that changes a shared value is sent as a semantic edit that the document service commits.」；视口不进撤销是 kosmo 研究的建议：`koine@7e52ff95:docs/research/kosmo-target/c-controls.md:606`「研究的建议是不进入，另给“返回上一视口”命令」。
- 定义处：[L06](kamp-target/l-document-app.md#l06-撤销分组与语义编辑)。
- 落实：A08、A09、A10、A13、M02、O06、V02、S04、L05、L06。
- 检验：平移 100 次之后，历史长度与规格的字节都不变；随机的动作序列撤销到底，内容与起点相同；一次播放算一个撤销步（默认-7）。

**不变-13 每个动作只用按键就能做完，并且在菜单里找得到。** 指点与触摸只能是另一条路；触摸放在 1.0 之后（默认-15）。1.0 之前只留位，见 [A11](kamp-target/a-trace-analysis.md#a11-键位方案与全键盘脚本)（负责人已定，P-3 的后半，2026-12-23）。

- 依据：`koine@7e52ff95:docs/decisions/0033-kosmo-long-term-plan.md:334`「1.0 的原生应用只用按键」。“菜单里也有”是研究的推荐，防备某个键没有排进键盘的基本层。
- 定义处：[A11](kamp-target/a-trace-analysis.md#a11-键位方案与全键盘脚本)。
- 落实：A01 至 A13、M02、V02、S04、S11、O06、L04、L14。
- 检验：动作表里每个动作都有菜单位置，有键的写着键；“指点”一种触发方式在 1.0 之前全空；走遍按键状态乘动作，同一个键在一个状态下只有一个结果，没有走不出去的状态；只用按键与只用菜单各把 0.5 的全部动作走通一遍。

**不变-14 颜色不是唯一的区分，一种样子只有一个意思。** 曲线之间另用线型与标记区分。实心与空心圆点、竖虚线、点线（旧的）、竖条纹与灰色实块、区域图案各有固定的意思，使用者不能把它们选成普通曲线的样子。散点可以用圆点，但同一层有端点标记时不用。

- 依据：`koine@7e52ff95:docs/research/kosmo-target/u-views-first-party-apps.md:397`「除颜色外再用线型与标记区分，这条约定写进共同的样式规则（W06 的设计记号）」。“一种样子一个意思”是研究的推荐。
- 定义处：[F 域 C4](kamp-target/f-render-2d.md#域内共同约定) 的六种样子，[F11](kamp-target/f-render-2d.md#f11-曲线色板笔与主题) 的 24 支笔。
- 落实：F04 至 F08、F11、F13、A06、S06、O02、O05。
- 检验：24 支笔的（颜色，线型）两两不同；六条曲线的金样转成灰度，线型与标记仍在；每种特殊画法都有一句对应的文字。相图里实心与空心表示平衡点稳不稳定，是唯一写明的例外（[O05](kamp-target/o-fields-phase.md#o05-平衡点零倾线与分界线)）。

**不变-15 界面文字只在消息表里。** 代码里不写死句子；式子与读数的数字不翻译，小数点恒为句点；使用者写的原文照样显示。

- 依据：`kosmo@611f5992:docs/features/framework/localization.md:11-13`「decimal points, operators, variable names, and formatted results stay locale-invariant across every supported locale」。“不写死”用检查强制，是研究的推荐。
- 定义处：[L12](kamp-target/l-document-app.md#l12-本地化消息表)；等级与状态的键在 [F13](kamp-target/f-render-2d.md#f13-图例与保证等级) 的总表。
- 落实：F13、F15、V04、A05、O07、L09 至 L12。
- 检验：用伪语言跑全部键盘脚本，每处文字要么是伪语言的形式，要么是式子、读数或使用者的原文；界面代码直接调用控件的构造函数时检查报错。

**不变-16 先比长度再分配，不认识的不静默丢掉。** 读批、读文档、读脚本都先核对上限。缓存与缓冲也各有上限，到了上限怎样退，写在各自的定义处。批里有不认识的种类，整批拒收，这一层以失败结束，只有写明可以不看的诊断字段例外；文档里有不认识的内容，原样留着，再存时一个字节不少。

- 依据：`kosmo@611f5992:docs/requirements/typed-values.md:243-244`「a reader compares the length with the bound before it allocates」；`kosmo@611f5992:docs/requirements/typed-values.md:14-16`「the representation, the version marks, the size bound and the handling of unknown types」。两种处理不同，是研究的推荐：批可以重算，漏掉一个排除点就会连错线；文档不能重算，丢了就没有了。
- 定义处：批在 [D01](kamp-target/d-data-jobs.md#d01-if-25-绘图一份)，文档在 [L01](kamp-target/l-document-app.md#l01-保存格式与-if-12-补登) 与 [M01](kamp-target/m-spec-modes.md#m01-图形规格与版本迁移)。
- 落实：D01、D03、D05、M01、L01、L02、L14；缓存与缓冲的上限在 D07、D11、S03、F10、F14、L07。
- 检验：每种批体一个负例；给规格注入不认识的字段，读入再写出逐字节相同；超长的输入在分配之前就报错；缓存的总字节在任何时刻不超过上限，上限设为 0 也画得出，只是慢。

**不变-17 被拒绝就等于没有发生。** kamp 的命令被拒绝，或作业失败时，规格、文档与窗口逐字节不变；界面恢复原来的值，并写出原因。

- 依据：研究的推荐。kosmo 的文本缓冲已经这样做：`kosmo@611f5992:docs/requirements/typed-values.md:97-98`「is rejected and leaves the structure, the cursor and the versions unchanged」。
- 定义处：编辑在 [L06](kamp-target/l-document-app.md#l06-撤销分组与语义编辑)，换窗在 [V01](kamp-target/v-viewport.md#v01-视口接入与图层宿主)。
- 落实：V01、V02、M02、O06、A08、L01、L05、L06。
- 检验：随机的命令序列里混进会被拒绝的命令（颠倒的窗口、第 9 个初值点、超过上限的规格），每次拒绝前后比规格、文档与窗口的摘要。

**与各域编号的对照。** 域里的约定被收进本节的，细则仍在域文档；只管一个域的不收：

| 域 | 收进不变式的 | 收进读法、用语或上一节的 | 只管本域的 |
| --- | --- | --- | --- |
| M | 判据 → 不变-1；送去计算的是原式 → 不变-10；规格里不放什么 → 不变-11 | — | 模式是图层的属性；影响数据的字段与只影响画法的字段；每种模式写四样 |
| D | 约定 1 与 D02 的 S1–S3 → 不变-4；约定 3 与 D08 的 T1–T5 → 不变-5；约定 4 → 不变-7、不变-16；约定 5 → 不变-9；D09 的 G2 → 不变-6 | 约定 6 → 数字的来历；约定 7 → Q-C1 | 约定 2 块是完整的；约定 8 模型的数字；D09 的 G1、G3–G6 |
| F | C3 → 不变-3；C4 → 不变-14；C5 → 不变-9；C6 → 不变-8、不变-14 | C1 单位 → 用语；C7 → 题号 | C2 画的次序 |
| V | 约定 2、3 → 不变-10；约定 5 → 不变-12；约定 6 → 不变-17；约定 7 → 不变-8 | — | 约定 1 视口状态只有一份；约定 4 窗口只在使用者要求时换 |
| A | 约定 1、2 → 不变-10；约定 4 → 不变-4；约定 5 → 不变-7；约定 6 → 不变-8；约定 7 → 不变-12；约定 8、9 → 不变-13 | 约定 10 → 共用的名字；约定 11 → 用语 | 约定 3 兴趣点的两个来源 |
| S | 约定三 → 不变-2；约定五 → 不变-9 | — | 约定一 四步坐标；约定二 整数度姿态；约定四 共用节点；约定六 线与文字；约定七 原型 |
| O | P3 → 不变-1、不变-2；P6 → 不变-9；P7 → 不变-7；P8 → 不变-5 | P5 → 用语；P9 → 快照 | P1 名词；P2 方向在屏幕上算；P4 计算域比窗口大 |
| L | 约定 1、2 → 不变-11；约定 3 → 不变-12；约定 4 → 不变-8；约定 6 → 不变-9；约定 7 → 不变-16 | 约定 5 → 用语 | — |
| Z | 约定五 → 不变-9 | 约定三、四 → 核对标注；约定六 → 用语 | 约定一、二 请求怎样写、有哪几种状态 |

O 域 P3 的三处分工、F 域 C2 的画图次序、S 域的四步坐标与整数度姿态、V 域的“窗口只在使用者要求时换”，读别的域时也会碰到，但只有一处在定，所以不收。

## 共用的名字与 crate

类型与函数名都是研究草图，立项后可以改；改名时先改定义处，再在九份域文档里搜旧名，逐个改。只在自己那一节里用、又不放进别的 crate 的名字不列。

**类型。**

| 名字 | 是什么 | 定义处 | crate |
| --- | --- | --- | --- |
| `GraphSpec` | 一张图的规格 | [M01](kamp-target/m-spec-modes.md#m01-图形规格与版本迁移) | `kamp-spec` |
| `LayerSpec` | 一个图层：编号、模式、式子、显隐、样式 | M01 | `kamp-spec` |
| `Expr` | 使用者写下的式子，存原文 | M01 | `kamp-spec` |
| `ParamRef` | 一个参数：局部的值，或共享值的标识 | M01 | `kamp-spec` |
| `LayerId` | 图层编号，用过不再用 | [M02](kamp-target/m-spec-modes.md#m02-图层列表与编辑) | `kamp-spec` |
| `PlotSettings` | 角度制等计算设置，进请求也进戳 | [M14](kamp-target/m-spec-modes.md#m14-显式数值化与计算设置) | `kamp-spec` |
| `Style` | 使用者改过的样子：颜色、线型（F06 的 `LineKind`，四种，里面没有点线）、标记（F07 的 `Shape`） | [F11](kamp-target/f-render-2d.md#f11-曲线色板笔与主题) | `kamp-spec` |
| `BoxChoice` | 三维盒子的比例与网格档 | [S03](kamp-target/s-surfaces-3d.md#s03-图像曲面与参数曲面) | `kamp-spec` |
| `ShadeSpec` | 曲面的着色 | [S06](kamp-target/s-surfaces-3d.md#s06-光照着色与网格线) | `kamp-spec` |
| `InitialPoint` | 微分方程的初值点 | [O06](kamp-target/o-fields-phase.md#o06-初值点与多初值) | `kamp-spec` |
| `AnnotationSpec`、`PinDef` | 钉下的标注：怎样得到它，另存钉住那一刻的值作留底 | [A13](kamp-target/a-trace-analysis.md#a13-分析结果的取出与固定标注) | `kamp-spec` |
| `AnalysisKind` | 分析的种类：零点、极值、积分等九种 | [A03](kamp-target/a-trace-analysis.md#a03-兴趣点与吸附) | `kamp-spec` |
| `ExactValue` | 没有自由变量的常数式子，规范编码至多 256 字节 | [D04](kamp-target/d-data-jobs.md#d04-逐点求值) | `kamp-spec` |
| `Grade` | 保证等级，四级，与 kalyx 的 `Guarantee` 一一对应 | D04 | `kamp-spec` |
| `LegendInput` | 图例要的几样：每层的名字、参数与笔号，不含式子；由 `kamp-app` 从规格里取出 | [F13](kamp-target/f-render-2d.md#f13-图例与保证等级) | `kamp-spec` |
| `Coord`、`PointAt` | 求值的位置：精确，或一个双精度数；一元或二元 | D04 | `kamp-data` |
| `PointValue` | 一点的值：精确、近似、没有定义、判不出 | D04 | `kamp-data` |
| `PlotStamp`、`EnvVer` | 四项版本戳；环境一项分文档的与预取的 | [D02](kamp-target/d-data-jobs.md#d02-版本戳与旧批丢弃) | `kamp-data` |
| `JobSpec` | 五种作业：采样、流线（请求见 O04）、逐点求值、分析、圆锥（请求与带回的 `ConicData` 见 M09） | [D05](kamp-target/d-data-jobs.md#d05-kalyx-图形内核适配) | `kamp-data` |
| `PlotRequest` | 一次采样请求 | D05 | `kamp-data` |
| `PointRequest` | 逐点求值的请求，至多 256 点 | D04 | `kamp-data` |
| `AnalysisRequest` | 一次分析的请求，带区间 | [A04](kamp-target/a-trace-analysis.md#a04-分析命令与定界) | `kamp-data` |
| `OpClass` | 操作的七个类别，受限模式按它拦 | [L09](kamp-target/l-document-app.md#l09-受限模式) | `kamp-data` |
| `WorkBudget` | 计算的预算 | D05 | `kamp-data` |
| `PlotOpen`、`PlotBatch`、`PlotFinal` | 开场、数据、收场三种消息；批体有八种 | [D01](kamp-target/d-data-jobs.md#d01-if-25-绘图一份) | `kamp-data` |
| `AnalysisDone` | 分析结果，单独一种消息 | D01 | `kamp-data` |
| `Quality` | 粗图、细图 | [D10](kamp-target/d-data-jobs.md#d10-两级质量与渐进细化) | `kamp-data` |
| `Terminal` | 六种终态 | [D08](kamp-target/d-data-jobs.md#d08-取消停止与唯一终态) | `kamp-data` |
| `Viewport` | 窗口、像素尺寸、比例与版本 | [V01](kamp-target/v-viewport.md#v01-视口接入与图层宿主) | `kamp-data` |
| `ViewIntent` | 使用者要的窗口，换尺寸时照它重算 | V01 | `kamp-data` |
| `ViewModel`、`LayerView` | 画图只读的模型 | [F01](kamp-target/f-render-2d.md#f01-视图模型与图元映射) | `kamp-render2d` |
| `Primitive` | 图元，八种 | F01 | `kamp-render2d` |
| `Pen`、`PenIndex`、`Palette` | 由笔号与主题得到的画法 | F11 | `kamp-render2d` |
| `PixelBlock` | 一块像素，三维与热力图用它交出 | [F10](kamp-target/f-render-2d.md#f10-位图通道) | `kamp-render2d` |
| `Note` | 状态字样的键与数值，唯一出文字的来源 | [F13](kamp-target/f-render-2d.md#f13-图例与保证等级) | `kamp-data` |
| `LayerNotice` | 一层现在的状态，由终态得出 | [F15](kamp-target/f-render-2d.md#f15-计算中未判定截断与失败的画法) | `kamp-render2d` |
| `DrawBudget` | 画图命令的预算 | [F14](kamp-target/f-render-2d.md#f14-命令预算图层缓存与局部重画) | `kamp-render2d` |
| `TraceCursor`、`Readout` | 光标在哪条曲线的哪个精确位置；读数与它的状态 | [A02](kamp-target/a-trace-analysis.md#a02-追踪与精确读数) | `kamp-data` |
| `Feature` | 兴趣点，带来源与戳 | A03 | `kamp-data` |
| `AnalysisCoverage` | 找全了没有，剩哪几段 | [A05](kamp-target/a-trace-analysis.md#a05-多解跳转与完整性说明) | `kamp-data` |
| `KampAction`、`KeyMode` | 全部动作与按键状态 | [A11](kamp-target/a-trace-analysis.md#a11-键位方案与全键盘脚本) | `kamp-data` |
| `SurfaceMesh` | 拼好的曲面网格 | [S01](kamp-target/s-surfaces-3d.md#s01-曲面网格与单元分类) | `kamp-render3d` |
| `CellClass`、`NodeState`、`NormalState`、`Seam` | 网格批体要用的类型：单元能不能连、节点、法向与接缝的状态 | S01 | `kamp-data` |
| `BorderLine` | 定义域边界的折线 | [S07](kamp-target/s-surfaces-3d.md#s07-定义域边界与盒子裁剪) | `kamp-data` |
| `Camera` | 方位与仰角（整数度）、缩放档、投影方式 | [S04](kamp-target/s-surfaces-3d.md#s04-相机与键控转动) | `kamp-render3d` |
| `Lang` | 界面语言 | [L12](kamp-target/l-document-app.md#l12-本地化消息表) | `kamp-data` |
| `KampMsg`、`MathText`、`UserText` | 界面文字的三种：消息；式子与读数；使用者写的原文 | L12 | `kamp-data` |

还有几个只被一两节用到，改名时一起改：`SurfaceLine`（等高线、截面与求交线的说明，S09 定义，M01 用），`BoxView`（盒子三轴当前的范围，S03 定义，S11、L01 用），`LegendRow`（图例的一行，F13 定义，F15 用），`GraphRecord`（图存进文档的外层，L01 定义，L15 用），`SharedRef`（对共享值的引用，L01 定义，L06 用），`GraphFacts`（图的事实表，由它生成描述，L11 定义，L10 用），`LayerContent`（交给图层宿主的一层内容，V01 定义，放在 `kamp-app`），`ViewCommand`（换窗的命令，V02 定义，V01 用），`PxPoint` 与 `PxRect`（像素坐标的点与矩形，F02 定义，F01、F08 至 F10 用），`LayerStatus`（一层为什么空着，V04 定义，F15 用同一份数据）。

`Rational` 在代码块里常简写成 `Q`，意思是精确有理数。`Grade` 的四级见[用语](#用语)，草图与合并规则在 [D04](kamp-target/d-data-jobs.md#d04-逐点求值)；它放在 `kamp-spec`，因为规格里的标注要存等级（[A13](kamp-target/a-trace-analysis.md#a13-分析结果的取出与固定标注)）。

**几个容易混的名字：**

- `Stale` 有三处。F13 的 `Stale { View, Params }` 是图例上“旧窗口”“旧参数”的标记；D02 的 `judge` 返回的 `Stale` 表示丢掉这一块；图层宿主的 `submit` 返回的 `Stale` 是 kosmo 一方拒收。写的时候带上所在的类型。
- `Coverage`、`Cover` 与 `AnalysisCoverage` 是三样东西：一批数据覆盖的范围（D01），图例里写的“画到哪里”（F15），分析找全了没有（A05）。
- `Quality` 是粗图与细图（D10），与保证等级 `Grade` 无关；导出另有自己的 `ExportQuality`（[L07](kamp-target/l-document-app.md#l07-导出-png)）。
- D05 的 `WorkBudget` 是计算的预算，F14 的 `DrawBudget` 是画图命令的预算。
- 停止原因是轨迹的，终态 `Terminal` 是作业的，见[不变-5](#跨域共同的不变式)。

**常量与上限。** 由 kosmo 或硬件定死的，kamp 只能照用：

| 上限 | 数 | 出处 | 在哪里用 |
| --- | --- | --- | --- |
| 一帧的命令 | 16,384 条 | `kosmo@611f5992:framework/render/src/list.rs:14`「pub const MAX_COMMANDS: usize = 16_384;」 | F14 |
| 一帧的路径元素 | 65,536 个 | `kosmo@611f5992:framework/render/src/list.rs:18`「pub const MAX_ITEMS: usize = 65_536;」 | F14、L08 |
| 一个客户端的活动作业 | 8 个 | `kosmo@611f5992:framework/jobs/src/lib.rs:96`「pub const MAX_LIVE_JOBS: usize = 8;」 | D09 |
| 一块像素缓冲的边长 | 8,192 像素 | `kosmo@611f5992:display/types/src/pixel.rs:14`「pub const MAX_BUFFER_SIDE: u32 = 8_192;」 | F10、L07 |
| 一块像素缓冲的字节 | 64 MiB | `kosmo@611f5992:display/types/src/pixel.rs:22`「pub const MAX_BUFFER_BYTES: u32 = 1 << 26;」 | F10、L07 |
| 屏上坐标的单位 | 1/64 像素 | `kosmo@611f5992:display/types/src/geometry.rs:11-12`「A coordinate or length in units of 1/64 pixel: an `i32` in the 26.6 fixed-point format」 | F02、A01、L08 |

kamp 自己取的。除标准窗（负责人已定，Q-N8）与图例的宽（默认-4）以外，都是推算或起步值，测过以后在定义处改一次：

| 上限 | 取多少 | 定义处 | 还有谁用 |
| --- | --- | --- | --- |
| 一条曲线一次采样的点数 | 8 × 列数，夹在 1,024 与 32,768 之间 | [D05](kamp-target/d-data-jobs.md#d05-kalyx-图形内核适配) | D11、Z11 |
| 数列与点列的项数 | 4,096 | [M06](kamp-target/m-spec-modes.md#m06-数列与离散点) | D05、F14 |
| 区域图的叶单元 | 262,144 个；叶边长 2 像素，折线网格 8 像素 | D05 | M08、F09 |
| 曲面网格 | 三档，每个方向 25、50、100 个单元；批里每个方向至多 200 | [S03](kamp-target/s-surfaces-3d.md#s03-图像曲面与参数曲面) | S01、S02、S10 |
| 初值点 | 每层 8 个 | [O06](kamp-target/o-fields-phase.md#o06-初值点与多初值) | O03 |
| 曲线族 | 12 条 | [M10](kamp-target/m-spec-modes.md#m10-曲线族) | D09、F13 |
| 一张图的竖直渐近线 | 32 条，再多就一条也不画并写明 | [F05](kamp-target/f-render-2d.md#f05-间断端点与渐近线提示) | F13 |
| 规格里的图层 | 64 层 | [M02](kamp-target/m-spec-modes.md#m02-图层列表与编辑) | L01、F14 |
| 存进文档的一张图 | 对方至少容得下 262,144 字节；kamp 自己写出的不超过 64 KiB | [L01](kamp-target/l-document-app.md#l01-保存格式与-if-12-补登) | M01 |
| 一次逐点求值 | 256 点 | [D04](kamp-target/d-data-jobs.md#d04-逐点求值) | M06、A12、S09 |
| 一批 | 64 KiB | [D07](kamp-target/d-data-jobs.md#d07-分块批信用与背压) | D01 |
| 一块 | 函数图每块 80 列，网格每块 8 行 | D07 | D12、S01 |
| 在途的块 | 信用 4；每帧至多并入 8 块 | D07 | D08 |
| 取消的宽限期 | 500 ms，到期强停 | [D08](kamp-target/d-data-jobs.md#d08-取消停止与唯一终态) | D06 |
| 连续改值时的粗图 | 没有硬门槛：上一幅一直留着，粗图慢了只是落后几个值（负责人已定，Q-C1，2026-12-23）。原来的 28 ms、24 ms 与安静档只用于答“不能”，不再用 | [D09](kamp-target/d-data-jobs.md#d09-重采样调度与防饥饿) | A09、D10 |
| 缓存 | 编译结果 32 份；每个文档样本 8 MiB、网格 16 MiB | [D11](kamp-target/d-data-jobs.md#d11-编译结果采样缓存与内存上限) | D06 |
| 笔 | 24 支，之后从头再来；笔号存成 `u16` | [F11](kamp-target/f-render-2d.md#f11-曲线色板笔与主题) | M02、F06、F13 |
| 图上文字 | 30 像素（35 厘米看，下限 27 像素） | [F12](kamp-target/f-render-2d.md#f12-标签摆放与直接标注) | F13 |
| 图例 | 放在图旁，占 480 像素（默认-4） | [F13](kamp-target/f-render-2d.md#f13-图例与保证等级) | V02、A02 |
| 标准窗 | 每单位 80 像素，纵向 $\pm6.75$（负责人已定，Q-N8） | [V02](kamp-target/v-viewport.md#v02-键入取窗与视窗命令需求) | V01、A02、Z10 |
| 撤销把连续改动合成一组 | kamp 的“改参数”一段算一步，不照 kosmo 的 500 ms 停顿断组 | [L06](kamp-target/l-document-app.md#l06-撤销分组与语义编辑) | A09、O06 |

**crate。** 名字是暂名，由 [Z01](kamp-target/z-engineering.md#z01-仓库布局依赖与许可) 定。共八个，分在两个 Cargo 工作区，另有检查工具 `xtask` 自成一个：

| crate | 装什么 | 可以依赖 | 不许依赖 |
| --- | --- | --- | --- |
| `kamp-spec` | 图形规格、图层命令、模板与设置，几个域共用的数据类型 | 第三方小包 | kosmo、kalyx |
| `kamp-data` | 批与编解码、戳、终态、视口类型、各状态机、读数与分析的规则、字样的键与文字 | `kamp-spec` | kosmo、kalyx、线程、时钟、文件 |
| `kamp-render2d` | 视图模型、裁剪、图元、图例内容、画图的预算、SVG 写出、无障碍树 | `kamp-spec`、`kamp-data`，kosmo 的渲染、文字与类型三个 crate | kalyx、kosmo 的控件层与作业层、线程、时钟 |
| `kamp-render3d` | 深度光栅、相机、着色、裁剪、盒子 | 上面三个 | 同上 |
| `kamp-fixture` | 脚本化数据的供给器与夹具 | `kamp-spec`、`kamp-data` | kosmo、kalyx |
| `kamp-desk` | 主机绘图台 | 上面五个，kosmo 的渲染、文字、平台三层与无头后端 | kalyx、kosmo 的控件层 |
| `kamp-app` | 应用与文档里的图形区域 | 前四个，`kosmo-sdk` 与 kosmo 的导出 crate | `kamp-fixture`、`kamp-desk`；kalyx 不得直接出现 |
| `kamp-worker` | 把请求转成 kalyx 的调用，把结果装成批 | `kamp-spec`、`kamp-data`、`kalyx` | kosmo、两个渲染 crate |

依赖只有一个方向：`kamp-spec` ← `kamp-data` ← `kamp-render2d` ← `kamp-render3d`，应用与绘图台在最上面。三条规矩由它得出：

- **只有 `kamp-worker` 依赖 kalyx。** 它放在单独的工作区，有自己的锁文件，因为 kosmo 的数学组件层锁着另一个版本的 kalyx，两份放在一起迟早解不出来（[Z01](kamp-target/z-engineering.md#z01-仓库布局依赖与许可)）。换 kalyx 的版本只改这一处（[Z15](kamp-target/z-engineering.md#z15-kalyx-标签取用与跟进)）。
- **应用与绘图台都不链接 worker。** 两边以 [D01](kamp-target/d-data-jobs.md#d01-if-25-绘图一份) 的字节相通，worker 崩溃时图还在（[D06](kamp-target/d-data-jobs.md#d06-绘图-worker)）。
- **应用不许依赖脚本化数据的供给器**，否则使用者可能看到脚本画的假图。

精确有理数用现成的 `num-rational`，打开它的 `num-bigint` 特性，取 `BigRational`（[Z01](kamp-target/z-engineering.md#z01-仓库布局依赖与许可)）。窗口边界、格距与意图都用它，因为 [V01](kamp-target/v-viewport.md#v01-视口接入与图层宿主) 算出边界最坏约 260 位，等比放宽过的方向约 390 位，`i128` 装不下。边界超过 512 位的命令被拒绝，不截断。`i128` 只装列号与行号。

各域的代码落在哪个 crate，见每份域文档概览里的表。

## 共同的理论基础

本节只写三个以上代码共用的五块。读者拿着它，应当能判断一份实现对不对。每块依次写：结论、定义、命题与成立的条件、算过的例子、怎样看出实现错了。规则本身与它的依据在[不变式](#跨域共同的不变式)一节，这里写规则为什么成立。例子里的数都用脚本重新算过（**已核实**）；标 **推断** 的没有核实。命题连续编号，别处引用时写“命题 n”。

只归一个域的理论写在域文档里，这里不重复：段内降采样在 [F03](kamp-target/f-render-2d.md#f03-段内降采样)，密带在 [F04](kamp-target/f-render-2d.md#f04-列包络带与未解析列)，曲面光栅化的位宽在 [S02](kamp-target/s-surfaces-3d.md#s02-深度缓冲光栅化与消隐)，区域的三值逻辑在 [M08](kamp-target/m-spec-modes.md#m08-关系不等式与区域组合)，刻度步长在 [V05](kamp-target/v-viewport.md#v05-刻度等比与网格需求)，等距流线在 [O04](kamp-target/o-fields-phase.md#o04-等距流线)，标签避让在 [F12](kamp-target/f-render-2d.md#f12-标签摆放与直接标注)。

### 区间包络与像素列

**结论。** 要说“这一列里函数最高到哪里、中间断没断”，只能靠在整列上做的区间求值。取再多的点也说不出来。（D01、D05、D10、D11、D12、F03、F04、V01、V06 共用。）

**定义。**

- 窗口的横向是 $[a,b]$，分成 $W$ 列像素。边界是精确有理数（不变-10），列数由请求给出。第 $i$ 列是 $X_i=[x_i,x_{i+1}]$。
- 区间扩张 $F$ 把一个区间映到一个区间，并且 $F(X)\supseteq\lbrace f(x):x\in X\rbrace$。这条性质叫包含性。
- 一列的**外包络**是在 $X_i$ 上（或把它细分之后）求出的区间；**内估计**是这一列里真实取到的样本的最低与最高。
- 一行像素对应的数学高度记作 $h$。外包络与内估计之差小于 $h$ 时，这一列叫**已解析**：`koine@7e52ff95:docs/research/cas-target/q-graphics-geometry.md:87`「二者之差小于一个像素高度时该列已经解析」。

**命题 1（求值成功就够了）。** 在 $X_i$ 上求值成功，则 $f$ 在 $X_i$ 处处有定义、连续，全部取值都在 $F(X_i)$ 里。依据：`koine@7e52ff95:docs/research/cas-target/q-graphics-geometry.md:78`「对一个像素列求值成功，就同时证明了两件事」。成立要三个条件：

1. 求值器在整个输入区间上检查定义域与连续性，不是只查两端。
2. 端点向外舍入，否则舍入误差会让真值漏到外面。
3. 判定不了时返回“不确定”，不返回一个数。

反过来不成立。求值失败只说明没有证出来，不说明函数有毛病。原因之一是同一个变量出现两次时，区间算术把它们当成互相独立： $x-x$ 在 $[0,1]$ 上得到 $[-1,1]$，同一份文件写着 `koine@7e52ff95:docs/research/cas-target/q-graphics-geometry.md:84`「细分使高估随宽度线性减小」。所以失败的列要再二分；分到宽度阈值还不行，归为“未判定”，照实画出来。

**命题 2（已解析的列，差不到一行）。** 设一列已解析，且样本都在同一个已证连续的段里。那么真实取值的范围，上端超出样本最高点的量与下端低过样本最低点的量，加起来小于 $h$。理由：真实范围夹在内估计与外包络之间。所以按样本画这一列，竖直方向错不到一行。

**命题 3（列要嵌套，旧列才能重用）。** 把列边界写成 $x_i=o+(k+i)u$，其中 $o$、 $u$ 是精确有理数， $k$ 是整数，平移与缩放只改 $k$ 与 $u$（式子见 [V01](kamp-target/v-viewport.md#v01-视口接入与图层宿主)），键入窗口一类的跳窗才重设 $o$ 与 $u$。那么：

- 平移 $n$ 列之后，新的第 $i$ 列就是旧的第 $i+n$ 列。
- 横向缩小 2 倍之后，每个新列恰好是两个相邻旧列的并。
- 以同一列为中心，放大 2 倍再缩小 2 倍， $k$ 与 $u$ 都回到原值。两次的中心不是同一列时， $k$ 不一定还原。

纵横一起缩小 2 倍时，两个已解析的旧列可以合成一个已解析的新列：外包络取并，内估计取并。上端的差不超过两列各自上端差的较大者，下端也一样，各小于 $h$，合起来小于 $2h$，正好是新的一行。只缩横向、不缩纵向时这一步不成立。

**命题 4（列局部性）。** 如果一列的结果，连同它花掉的工作量，只由这一列的边界、式子与选项决定，那么平移后旧列照用、分几份并行再拼起来等于整份、缓存按这几样作键，三件事同时成立。段的编号、整个窗口的完整性、按整个窗口做的预分析和共用的总预算都不满足这个条件，要另外处理，办法在 [D11](kamp-target/d-data-jobs.md#d11-编译结果采样缓存与内存上限) 与 [D12](kamp-target/d-data-jobs.md#d12-区段并行)。

其中总预算最容易漏。重用的旧列这一次不花工作量，从头算却要花，所以不能只看新算的部分有没有超。办法是旧列连花掉的工作量与点数一起存，工作量请 kalyx 随结果给出，每列一个数，给不出就每块一个数（kalyx-7）；重用的加新算的超过整窗的预算或点数上限，就丢掉重用、整窗重新请求。

**算过的例子。**

- *窄峰。* $e^{-10^6(x-1/3)^2}$ 画在 $[0,1]$ 上，100 列。峰的半高宽约 0.0017，是列宽的六分之一。在 101 条列边界上取值，最大只有 $1.5\times10^{-5}$；在 100 个列中点上取值，最大只有 0.062。图上几乎是一条贴着横轴的线。含 $\frac13$ 的是第 33 列，它的包络上界不低于 1，峰逃不掉。
- *外包络不会再变窄的列。* $\sin\frac1x$ 在 $[-1,1]$ 上，2400 列。 $\lvert x\rvert\lt 0.0115$ 时一列里至少走满一个来回，一共 28 列（第 1186 至 1213 列）。其中 26 列的外包络恰好是 $[-1,1]$，这就是正确答案，再细分也不会变窄。它们不是“解析不了”：窗口纵向 $\pm1.5$、1080 行时，把一列反复对半加密（样本数取 $2^m+1$），到 33 至 129 个时，最高与最低离 $\pm1$ 的差合起来就不到一行，算已解析，画成实的密带；预算内没有取到的，仍标未解析。挨着 0 的第 1199、1200 两列不同：函数在 0 处没有定义，求值不会成功，按排除点处理。
- *预算绑住时。* 设普通列花 4 次求值，难列花 256 次，整窗的预算是 24,000 次。旧窗 2400 列里有 57 个难列，共 23,964 次，算得完。右移 240 列，露出的窄条连接头一共 241 列，里面有 5 个难列，只要 2,224 次。但新窗口从头算要 25,224 次，超出预算。只看窄条就拼起来，会写“完成”；清空缓存再画，却写“超限”。照命题 4 的办法，两部分合计超过 24,000，整窗重新请求，两边就相同了。
- *整列平移。* 窗口 $[-15,15]$，2400 列， $u=\frac1{80}$。右移 240 列得 $[-12,18]$，以中心放大得 $[-4.5,10.5]$，再缩小逐位回到 $[-12,18]$。换一种舍入办法就不行：把边界舍到“窗宽的 $2^{-12}$”这种网格上， $[-10,10]$ 右移十分之一，左界成了 $-7.998046875$，图移动了 240.23 列，旧列一条也用不上。

**怎样看出实现错了。** 把求值失败写成“这里没有定义”；外包络用最近舍入；连按任意多次平移与缩放之后，列边界不能再写成 $o+(k+i)u$；预算够用时，拆成 1 份与拆成 5 份的结果不同；清空缓存之后再画，终态变了。五样里有一样，就不对。

### 连续性证据与“不连线”

**结论。** 两个样本之间画不画线，只看有没有“这一段连续”的证明。有证明就连，没有就不连，与两点相距多远、斜率多大都没有关系。（D01、D05、F01、F03、F05、F09、M06、S01 共用。）

**定义。**

- **段**是一串按自变量排好的样本，带一个证据：`Proved`（已证明连续）或 `Unverified`（没有证明）。
- **排除点**是段与段之间的位置，带一个类型：极点、跳跃、可去间断、定义域边界、未判定。约分不能把可去间断留下的空洞消掉（不变-10）。
- 画图的规则是不变-3：只有同一个 `Proved` 段里次序相邻的样本连线，段与段之间从不连线。

**命题 5（点值证明不了连续）。** 任给有限个样本点 $x_1,\dots,x_n$ 和一个连续函数 $f$，取不是样本的一点 $p$，令

```math
g(x)=f(x)+\frac{(x-x_1)(x-x_2)\cdots(x-x_n)}{x-p}.
```

$g$ 在每个样本点上与 $f$ 相同，在 $p$ 处却有极点。所以只看点值的规则一定有画错的时候；加密只让出错少一些，不会让它消失。“相距太远就断开”两头都错：每单位 80 像素的窗口里， $y=100x$ 的相邻两列差 100 像素，却是连续的； $y=\lfloor100x\rfloor/100$ 每次只跳 0.8 像素，却不连续。

**命题 6（有证明时，连线是对的）。** 设 $f$ 在 $[s,t]$ 上已证连续，两端各有样本。由介值定理， $f$ 取遍两个样本值之间的每个高度。所以折线上的每一点，在同一高度、水平距离不超过 $t-s$ 的地方，确有图像经过。每条列边界上都有样本时，这个距离不超过 1 像素；这是降采样之前的数，降采样之后的总误差见 [F03](kamp-target/f-render-2d.md#f03-段内降采样) 与 [F04](kamp-target/f-render-2d.md#f04-列包络带与未解析列)。折线的弯法仍是估计，“连着”不是。参数曲线上只保证连着，不保证这个距离。

**命题 7（跨块接续）。** $f$ 在 $[a,b]$ 与 $[b,c]$ 上各自连续，并且在 $b$ 取同一个值，则在 $[a,c]$ 上连续。所以相邻两块要共用 $b$ 处的样本：列号、列内偏移、纵坐标三个数逐位相同才许接上，不同就当协议错误，不许凭“差不多”接。

**命题 8（隐式曲线的一小段）。** 曲线 $F(x,y)=0$ 在方块 $[x_0,x_1]\times[y_0,y_1]$ 里，横向范围 $[s,t]$ 上可以连成一段，只要三件事都已证明： $F$ 在块上连续可微； $\partial F/\partial y$ 在整块上不为 0；对 $[s,t]$ 里每个 $x$， $F$ 在块的下边与上边符号相反。第二条保证每个 $x$ 至多一个解，第三条保证至少一个，隐函数定理给出连续。少了第三条就会错，见下面的例子。曲面的单元不走这条路，照命题 1：要 kalyx 声明整个闭单元上处处有定义且连续，四角都有值还不够，写在 [S01](kamp-target/s-surfaces-3d.md#s01-曲面网格与单元分类)。

**命题 9（加细不会推翻证明）。** 同一个式子、同一组参数下，粗图里标 `Proved` 的段，细图不会在同一处给出极点、跳跃、可去间断或定义域边界，因为两边说的是同一个函数。真给出了，两边必有一边的证明是错的，这可以直接写成测试。

“未判定”不算矛盾，它只说细图这一次没有证出来。遇到时那一段保留粗图的证据，线照连，所以先画粗图再换细图，已经连上的线不会断。没有证据的粗图没有这个保证，因此只画点。细图整个失败时，这一层撤掉并写原因，那是另一回事（[D10](kamp-target/d-data-jobs.md#d10-两级质量与渐进细化)）。

另请 kalyx 承诺一条：区间求值对包含关系单调，也就是在一个区间上求得成，在它的子区间上也求得成，而且结果不更宽。有了它，只要细图的列是粗图列的细分，预算又够用，细图就不会在粗图证过的地方给出“未判定”。它并在 kalyx-1 里一起请（[Z06](kamp-target/z-engineering.md#z06-给-kalyx-的需求)）。

**算过的例子。**

- *极点两侧。* $\tan x$ 在 $[0,4]$ 上，80 列。极点 $\frac\pi2$ 在第 31 列 $[1.55,1.60]$，两端的值约是 48.1 与 $-34.2$。连起来就是一条假竖线。分成两段、排除点记为极点，就没有这条线。
- *混叠。* 在 $[0,2\pi]$ 上取 95 个等距点， $\sin96x$ 与 $\sin2x$ 在每一点上都相等。只看样本，画出来的是另一个函数。
- *偏导不为 0 还不够。* $F=y+x^2-\frac32$，方块 $[-1,1]\times[0,1]$。 $\partial F/\partial y=1$ 处处不为 0。但 $\lvert x\rvert\lt\sqrt{\frac12}\approx0.707$ 时， $F$ 在上边仍是负的，解 $y=\frac32-x^2$ 大于 1，不在块里。解只在左右两段 $0.707\le\lvert x\rvert\le1$ 上，照“偏导不为 0 就连”会在中间画出一条不存在的线。

**离散点另有规则。** 数列与使用者列出的点，两点之间本来就没有值，所以不连线，也没有证据可谈。kamp 自己不得选点来画函数，规则的原文在 [M06](kamp-target/m-spec-modes.md#m06-数列与离散点)。拿到 kalyx 的结果之后还能加工到哪一步，判据在 M 域的[判据一节](kamp-target/m-spec-modes.md#判据一步加工算绘图模式还是图形的数学)。

**怎样看出实现错了。** 渲染代码里出现“距离”“斜率”“变号”一类的断线条件；产生折线的函数收的不是段，而是点的数组；`Unverified` 的样本画出了线；去掉批里的一个极点，图却没有变化。

### 版本戳与唯一终态的状态机

**结论。** 数据是不是现在的，用“四项全部相等”判断，不比新旧；每个作业恰好结束一次，取消先受理就算取消；停手之后屏上一定落到最新的图、一个写明的结局，或内存不够时写明原因的粗图。（D02、D07、D08、D09、D10、A04、A10、O03、L04 共用。）完整的转移表在 [D02](kamp-target/d-data-jobs.md#d02-版本戳与旧批丢弃)、[D08](kamp-target/d-data-jobs.md#d08-取消停止与唯一终态) 与 [D09](kamp-target/d-data-jobs.md#d09-重采样调度与防饥饿)，这里只写它们为什么成立。

**定义。**

- **戳**有四项：源、环境（参数的值）、设置、视图，每项一个不重用的号。依据是不变-4 与 `kosmo@611f5992:docs/scope.md:150`「Each pan or zoom fixes the expression, parameter environment, viewport and output size as a new version, and older samples can be discarded」。
- **作业**是一次请求，带着戳与一个作业号。**块**是覆盖一段范围的完整结果：`koine@7e52ff95:docs/research/cas-target/q-graphics-geometry.md:35`「已交付的块对它覆盖的子范围是完整结果」。
- **受理取消**是客户端一侧把“这个作业要停”记下来的那一刻，只在一处写，写了不改。时限到了也在这里记，只是终态写“超限”。
- **终态**是作业怎样结束，共六种：完成、到深度上限、截断、取消、超限、失败。
- **信用**是接收方准许发送方再送几块的数目：每送一块用掉一份，收下之后还回来。初始的份数记作 $C$。

**命题 10（图上不混版本）。** 任何时刻，视图模型里当前这一份的每一块，戳都等于这个图层的当前戳。只要守三条：改版本时先把已有的块移出；并入一块之前先比较；换戳时整份一起换。每条都保持这个性质，由归纳得到。

比较必须用“相等”。环境一项有两种号：文档的版本号，与动画预取的号。例如当前是文档号 41，在途的一格是预取号 7。两种号各数各的，比大小没有意义，只能问相不相等。

另行保留的旧图不算在“当前这一份”里。它是单独的一份，有自己的样子，不和当前的图混画（[V06](kamp-target/v-viewport.md#v06-临时重投影)、D09）。旧参数的图留到新的一幅齐了为止（负责人已定，Q-C1，2026-12-23）。

**命题 11（恰好一个终态，块不缺）。** 设三条成立：结束之后的消息一律忽略；取消或时限先受理的，之后到的块一律丢掉，终态照先受理的写；“完成”一类的终态先到、而声明过的块还没有收齐时，先进“收尾”，收齐了才结束。那么每个作业恰好一个终态；受理之后不再并入；写着“完成”时请求的范围一块不缺。前两条就是不变-5，依据写在那里。第三条是 kamp 补的，因为终态走控制通道，会跑到最后几块的前面。

**命题 12（总能结束）。** 设四条成立：

1. 每个作业都带着预算与时间上限。预算由计算进程自己数，花完就以超限结束。
2. 时间上限由计算进程之外的一方计。进程卡在一次长的内部计算里时，自己报不出来。到时照取消办：请它停，过了宽限期就结束进程，终态写“超限”。
3. 取消与失败不等收齐；连接断开时收完已到的就结束。
4. “收尾”过了时限仍没有收齐，以失败结束。声明过的一块因为缺陷没有送到、连接却还开着时，只有这一条能结束它。

那么从任何状态出发，不靠使用者再动手，也能走到终态。少了第 2 条会停在“在算”，少了第 4 条会停在“收尾”。

**命题 13（信用守恒，不会卡死）。** 信用按作业计。一个作业没有结束、连接也没有丢消息时，路上的块、发送方手里的信用、归还途中的信用，三者之和等于 $C$。接收方不论为什么丢弃一块，都要还信用；等信用时要同时等取消。缺了前一条，丢满 $C$ 块，发送方就再也送不出来；缺了后一条，取消到得晚。 $C$ 取一帧里能做出的块数，向上取整：每块 5 ms、每帧 16.7 ms 时约 3.3 块，取 4（起步值，没有在设备上测过）。终态与取消不占信用，Reactive Streams 与 HTTP/2 也是这样分的 [1]、[2]。

**命题 14（停手之后一定出图）。** 设停手之后调度的状态图有限而且没有环，并且每个能停住的状态都是“最新的图已画出”“停在一个写明的终态”或“内存压力还在，停在写明原因的粗图”。那么使用者停手之后，走有限步就到这样的状态。开始计算不靠定时器。（原来的安静档要靠一个定时的事件换上新图；Q-C1 答“能”以后没有安静档。）

连续改值时另说。如果来了新值就取消手上的计算，那么计算加绘制超过改值的间隔时，改值途中一张图也出不来，停手之后才有。只是加上取消才超过时，一次没赶上，以后就都赶不上。所以稳妥的门槛是间隔减去取消与绘制。

**算过的例子。**

- *滑杆走一步。* 当前戳是 $(7,41,3,9)$，作业 12 在途。 $a$ 变了，环境号变成 42，作业 13 带着新戳发出。这时三件事都要处理对。作业 12 的第 3 块晚到： $41\ne42$，丢掉，照还信用。作业 12 报“完成”：取消先受理过，仍写取消。作业 13 的“完成”比它的第 3 块先读到：进收尾，等第 3 块并入之后才结束。
- *一直按住键。* 键的重复间隔是 33 ms：`koine@7e52ff95:docs/decisions/0051-kosmo-display-stack.md:733`「重复延迟 500 ms、间隔 33 ms（约每秒 30 次）」。设取消要 2 ms、绘制要 3 ms，连着来 60 个值。取消的 2 ms 只在手上还有没做完的计算时才付。出图数算上停手之后的那一张：

  | 一张粗图要算多久 | 来了新值就取消，出图几张 | 算完手上的再换最新值，出图几张 |
  | --- | --- | --- |
  | 28 ms | 60 | 60 |
  | 31 ms | 1 | 59 |
  | 60 ms | 1 | 32 |

  $33-2-3=28$ ms 是稳妥的门槛；29、30 ms 只有从不失手才跟得上；31 ms 起，改值途中一张也没有。后一种做法不会饿死，但中间画的是稍旧的参数值；这样画已经准许（负责人已定，Q-C1，2026-12-23），所以取后一种。

**用小范围穷举检查规则，为什么说得通。** 规则只问两个号相等还是不等，给号换一套名字，行为不变。所以要走遍的是“同时出现几个不同的号”，不是“改过多少次”（**推断**，前提是代码只用相等比较）。

照命题 10 至 13 的规则另写了一个小模型，走遍一个图层上的任意先后，时限、宽限期、计算进程不再应答、路上丢了一块都在内。后两样是故障，合起来至多出现一次：

| 改版本 | 每个作业的块 | 信用 | 状态 | 转移 | 反例 |
| --- | --- | --- | --- | --- | --- |
| 1 次 | 2 | 2 | 182,560 | 721,338 | 无 |
| 1 次 | 3 | 2 | 728,298 | 2,912,196 | 无 |
| 2 次 | 1 | 1 | 1,961,910 | 10,165,122 | 无 |

规则改错时它抓得住。去掉“收尾”，立刻出现“写着完成而缺块”；去掉时限，会停在“在算”与“收尾”两处；去掉宽限期，会停在“停止中”。它没有覆盖两级质量、动画的预取与几张图同时算，那几样由 D09 的两个模型走。各代码自己的范围写在 [Z08](kamp-target/z-engineering.md#z08-验证分级与确定性规则) 的表里。

**怎样看出实现错了。** 代码里对版本号用大于、小于或取最大；丢弃的分支没有还信用；有两处能写终态；界面停在“计算中”而没有在途的作业。

### 定点与逐字节可复现

**结论。** 同一份输入要得到逐字节相同的图，办法不是设容差，是让每一步运算只有一个正确结果，并把次序写死。（F02、F03、F14、S02、L07、L08、Z08、Z09 共用。）

**定义。**

- 屏幕坐标交给 kosmo 之前换成 1/64 像素的整数：`kosmo@611f5992:display/types/src/geometry.rs:11-12`「A coordinate or length in units of 1/64 pixel: an `i32` in the 26.6 fixed-point format」。曲面在 kamp 自己的光栅器里用 1/256 像素的整数。
- **逐字节可复现**：同一份输入、同一套代码，不论什么时候、跑几次、缓存在不在，输出的每个字节都相同（不变-9）。

**命题 15（取整的误差）。** 用 $\lfloor64v+\frac12\rfloor$ 取整，每个坐标的误差不超过 $\frac1{128}$ 像素，一点的位移不超过 $\frac{\sqrt2}{128}\approx0.011$ 像素。条件是 $-2^{25}\le v\lt 2^{25}-\frac1{128}$（ $2^{25}=33{,}554{,}432$ 像素），出了这个范围，取整的结果就可能装不进 32 位。

**命题 16（先裁后转，先减后乘）。** 换成定点之前先把线段裁到窗口附近，命题 15 的条件才成立。求像素坐标时先减窗口的左边界，再乘比例；反过来， $x$ 先舍成双精度浮点数再减，误差约是 $\lvert x\rvert\thinspace 2^{-53}\thinspace W/w$ 像素（ $w$ 是窗宽）。要它不到 $\frac1{128}$ 像素，窗宽与 $\lvert x\rvert$ 之比不能小于 $2^{-53}\cdot2400\cdot128\approx3.4\times10^{-11}$。所以窗口边界用有理数，样本存相对列边界的偏移。

**命题 17（可复现的充分条件）。** 输出由有限步运算得出，并且三条都成立：每一步的结果由输入唯一规定；步骤的次序不看时钟、线程、散列次序与内存地址；影响结果的输入全部列了出来。那么输出逐字节相同（对步数归纳）。第一条要逐种运算看：

| 运算 | 结果唯一吗 | 怎么办 |
| --- | --- | --- |
| 整数的加、减、乘、移位、向下取整的除法 | 是 | 优先用它；先证明不溢出 |
| 浮点的加、减、乘、除、开方 | 输入与结果都是有限数时是，规定取最接近的可表示值；非数的内部字节不确定 | 可以用，非数与无穷大在入口拒收；次序写死，因为 $(0.1+0.2)+0.3$ 与 $0.1+(0.2+0.3)$ 最后一位不同 |
| 浮点的取最大、取最小 | 不是。+0 与 −0 比较相等，Rust 文档写明 “either input may be returned non-deterministically” [3] | 入口处把 −0 换成 +0（加 0.0 即可），比较用 `total_cmp` |
| 标准库的正弦、指数一类 | 不是。Rust 文档写明 “The precision of this function is non-deterministic.” [3] | 只用与 kosmo 同版的 `libm`：`kosmo@611f5992:framework/Cargo.toml:50`「libm = { version = "=0.2.16", default-features = false }」 |
| 编译器把一乘一加合成一次舍入 | 不是，与编译选项有关 | 不开这类选项 |
| 几个线程的结果谁先到谁先并 | 不是 | 归约次序固定：`koine@7e52ff95:docs/architecture/cas-system-codesign.md:76`「归约次序固定，结果逐位一致」 |
| 按时间停下的计算 | 不是 | 预算按次数花，不按时间；撞上时间上限的写明“超限” |

**命题 18（相邻图元不漏也不重）。** 两个三角形先统一成同一个绕向，顶点都在同一套整数格点上，边函数用整数算，恰好落在边上的采样点按“左边与上边算在内”归属。那么两个三角形在公共边两侧时，边上除两端以外的每个采样点恰好归一个。理由：绕向统一之后，同一条边在两个三角形里方向相反，恰好一边是“左或上”。落在顶点上的采样点由围着它一圈的三角形分，也恰好归一个；只有两个三角形时，它可能哪个也不归。规则与 Direct3D 相同 [4]，用边函数画三角形出自 Pineda [5]。

规则要求“恰好为 0”是准的，所以 32 位浮点不行，乘积放不下。例如从 $(0,0)$ 到 $(8193,8192)$ 的边与点 $(8192,8191)$，边函数的准确值是 $-1$，32 位浮点算得 0。双精度在 kamp 的坐标范围里是准的（[S02](kamp-target/s-surfaces-3d.md#s02-深度缓冲光栅化与消隐)）。取整数是为了次序无关、写法简单，并且能用 32 位整数加速。

**命题 19（分条带与整幅相同）。** 为省内存而分条带画时，每个图元的起点与位宽只能由图元自己决定，不能由条带的边决定。因为增量累加会带着起点的舍入往下走，起点变了，结果就变。二维一侧由 kosmo 光栅化，它写明 `kosmo@611f5992:docs/architecture.md:1754-1755`「A render context of only the rectangle's size would not give the same bytes」，所以要分条导出与整幅逐字节相同，得等它公开“画出整幅中的一个矩形”的入口；没有时条高固定，只保证两次导出相同，见 [L07](kamp-target/l-document-app.md#l07-导出-png)。

**算过的例子。**

- *不裁就溢出。* $y=\frac1x$，窗口 $[-4,4]^2$，高 1080 像素。 $x=10^{-9}$ 处的纵坐标约是 $-1.35\times10^{11}$ 像素，乘 64 后约 $-8.6\times10^{12}$，32 位的下限是 $-2.1\times10^9$。 $\lvert x\rvert\lt 4.02\times10^{-6}$ 时都会这样。
- *公共边。* 4×4 像素的正方形按对角线分成两个三角形，对角线正好穿过 4 个采样点。照左上规则，两边各盖 10 点与 6 点，合起来 16，没有重叠。
- *起点的舍入。* 每走一步加 $\frac13$ 格，留 8 位二进制小数，步长存成 85。从第 0 步累加到第 100 步是 8500。从第 60 步起算，起点是 5120，再走 40 步是 8520。真值是 8533.3。两个数都够准，但不相同，条带的接缝处就会露出来。

**没有核实的。** 命题 17 说的是同一套代码。换到另一种处理器上仍逐位相同是设计上的主张：必过检查只有 arm64；每版收尾在 x86_64 上手动比一次，结果不同只记录，不挡标签（负责人已定，Q-N6，2026-12-23）。哪些输出逐字节比、哪些只比性质，写在 [Z08](kamp-target/z-engineering.md#z08-验证分级与确定性规则)；kalyx 换了标签之后，它给的样本只比性质。

**怎样看出实现错了。** 测试里出现“允许差几个像素”；同一张图导出两次，文件不同；渲染代码里有标准库的正弦、散列表的遍历或读时钟；曲面的条带高度从 32 行改成 64 行，像素变了。

### 视角与物理尺寸

**结论。** 一条线、一个字看不看得见，由它在眼睛里张开的角度决定。所以与“看得见”有关的大小写成参考像素，由屏幕与距离换算；只有与像素对齐有关的才写设备像素。（F05、F06、F07、F12、V02、L07、A01、O02、Z11 共用。）

**定义。** 一个**参考像素**（写作 rp）是视角约 0.0213° 的长度，取自 CSS 的定义：96 dpi 的一个像素，在 28 英寸处看 [6]。距离为 $D$、像素间距为 $p$ 时，1 rp 合 $s=D\tan0.0213^\circ/p$ 个设备像素。

**命题 20（同一个视角，尺寸与距离成正比）。** $D$ 变成 $\lambda D$，保持视角就要把尺寸乘 $\lambda$。所以图元与画法只写 rp 与倍数 $s$，不把像素数写死；换屏幕、换距离、导出到纸上，都只改 $s$。

**算过的例子。** 已定的屏是 2400×1080：`koine@7e52ff95:docs/decisions/0099-kyto-landscape-screen-decision.md:48`「（计算像素间距 `0.0644 mm`、约 `394.4 ppi`、严格 `1:1` 方形像素）」。35 cm 处 1 rp 合 0.130 mm，即 2.02 像素，取 $s=2$。

| 量 | 设备像素 | 毫米 | 35 cm 处的视角 | 50 cm 处的视角 |
| --- | --- | --- | --- | --- |
| 1 rp（取 $s=2$） | 2 | 0.129 | 0.021° | 0.015° |
| 曲线的线宽 | 4 | 0.258 | 0.042° | 0.030° |
| 30 像素字的小写高 | 15.8 | 1.018 | 0.167° | 0.117° |
| 标准窗的一个单位（负责人已定，Q-N8） | 80 | 5.152 | 0.843° | 0.590° |

三件事由此看出来：

- 视力表的常用标准是能分辨 1 角分（ $\frac1{60}$ 度）[7]，在 35 cm 处是 1.58 像素，50 cm 处是 2.26 像素。隔开两样东西的空隙至少要 2 像素，50 cm 处还不够（**推断**，由几何算出）。
- 阅读研究给出的临界字号，小写高一般在 0.15° 到 0.3° 之间 [8]。30 像素的字在 35 cm 处过了下限；50 cm 处只有 0.117°，要 39 像素才到 0.15°。
- 导出 300 dpi 时像素间距是 0.0847 mm， $s\approx1.54$。屏上 4 像素宽的线在纸上是 3.1 像素，看上去一样粗。

**没有定的。** 35 cm 是默认（默认-2），真实的使用距离**未知**；框架还没有给出 $s$ 这个数。所以 [Z11](kamp-target/z-engineering.md#z11-二维性能测量与-if-20-场景) 在两个距离上都看。

**怎样看出实现错了。** 图元的代码里直接写着像素数，没有乘 $s$；导出图的线比屏上细一半；换了屏幕，要改的地方不止一处。

## 共同先例与许可状态

**结论。** kamp 不取用任何现成绘图软件的代码，也不引入绘图库；从外面拿的只有几个小的 Rust 包、几张许可宽松的色表与算法。不引入绘图库有两条理由：现成的库都自带连线规则，与“只连证明连续的段”相冲突；带原生代码的库还要另过系统的准入（[Z01](kamp-target/z-engineering.md#z01-仓库布局依赖与许可)）。

准许直接用的许可照 kosmo 的放行集合：`koine@7e52ff95:docs/decisions/0033-kosmo-long-term-plan.md:299`「MIT、Apache-2.0、BSD-2-Clause、BSD-3-Clause、ISC、Zlib、Unicode-3.0，其他逐个审查」。这份集合管的是代码；CC0 的数据与 OFL 的字形不在里面，用到时按“其他逐个审查”办。kamp 照用这份集合是默认-1。

下表 54 行，按“取到什么程度”分组。同一件东西在几个代码里用到时只列一行，代码列写主要的几个。“已核对”指读过许可原文、清单文件或所引的段落；“检索摘要”指只看到搜索结果。代码在哪份域文档，看编号的首字母与[域文档索引](#域文档索引)；各条的书目与网址在所列代码的域文档里，本页引到的列在[参考文献](#参考文献)。

| 名称 | 版本或提交 | 许可 | 用什么 | 哪个代码用 | 核对 |
| --- | --- | --- | --- | --- | --- |
| **作依赖或测试依赖（取代码）** | | | | | |
| `num-rational` | 0.4.2 | MIT 或 Apache-2.0 | 精确分数，打开 `num-bigint` 特性；版本照 kalyx 钉的 | [V01](kamp-target/v-viewport.md#v01-视口接入与图层宿主)、Z01 | 已核对 |
| `num-bigint` | 0.4.8 | MIT 或 Apache-2.0 | 任意长的整数，给 `num-rational` 用；另带进 `num-integer` 0.1.47 与 `num-traits` 0.2.19 | V01、Z01 | 已核对 |
| `libm` | 0.2.16 | MIT | 超越函数；版本照 kosmo 钉的 | [Z08](kamp-target/z-engineering.md#z08-验证分级与确定性规则) | 已核对 |
| `vello_cpu` | 0.4.0 | Apache-2.0 或 MIT | 二维光栅化；经 kosmo 间接用，kamp 不直接依赖 | Z01 | 已核对 |
| `png` | 0.18.1 | MIT 或 Apache-2.0 | 候选，只作绘图台的开发依赖 | [L14](kamp-target/l-document-app.md#l14-主机绘图台与示例图形) | 已核对 |
| **取数据** | | | | | |
| viridis 色表 | 作者页，没有版本号 | CC0 | 256 级常量表 | [S06](kamp-target/s-surfaces-3d.md#s06-光照着色与网格线)、Z01 | 已核对 |
| cividis 色表 | 论文附件，2018 | CC0 | viridis 的备选 | S06 | 已核对 |
| OKLab 的换算系数 | 2020-12-23 的文章 | 公有领域，另有 MIT | 选色脚本里的矩阵 | F11 | 已核对 |
| Fira Sans 的字形轮廓 | 4.203，随 kosmo 而来 | OFL 1.1 | 导出 SVG 时把字存成轮廓 | [L08](kamp-target/l-document-app.md#l08-导出-svg) | 已核对 |
| Unicode CLDR 的德文 `numbers.json` | main，2026-12 读 | Unicode-3.0 | 只对照小数点与分隔符，不随产品分发 | [L12](kamp-target/l-document-app.md#l12-本地化消息表) | 已核对 |
| Crameri 科学色图；ColorBrewer | 8.0.1；没有版本号 | MIT；Apache-2.0 | 许可上能取，现在没有用 | Z01 | 已核对 |
| **对照工具（不进产品）** | | | | | |
| mpmath | 没有记版本 | BSD-3-Clause | 算夹具的参照值 | [Z10](kamp-target/z-engineering.md#z10-算例库与负例) | 已核对 |
| resvg | 没有记版本 | Apache-2.0 或 MIT | 把导出的 SVG 画出来比；没有实测 | L08 | 已核对 |
| **只看做法，许可宽松** | | | | | |
| Matplotlib | 提交 f0f561f7、514a5841；v3.10.0；3.11.2 的文档 | PSF 类 | 降采样、流线、三维的缺点、SVG 可复现 | [D01](kamp-target/d-data-jobs.md#d01-if-25-绘图一份)、[F02](kamp-target/f-render-2d.md#f02-裁剪与定点转换)、L08、[O04](kamp-target/o-fields-phase.md#o04-等距流线)、[S02](kamp-target/s-surfaces-3d.md#s02-深度缓冲光栅化与消隐) | 已核对 |
| egui_plot | 0.39.0 | MIT 或 Apache-2.0 | 命中测试、布局缓存 | [A01](kamp-target/a-trace-analysis.md#a01-曲线命中测试)、[F14](kamp-target/f-render-2d.md#f14-命令预算图层缓存与局部重画) | 已核对 |
| graphest | 提交 d73fb28 | MIT | 像素块三分类怎样画 | [F09](kamp-target/f-render-2d.md#f09-像素块合并与隐式曲线核对) | 已核对 |
| kurbo | 0.13.1 | Apache-2.0 或 MIT | 描边怎样处理很短的线段 | [F06](kamp-target/f-render-2d.md#f06-线宽线型与虚线) | 已核对 |
| d3-array；Graphics Gems 的 `Label.c` | v3.2.4；1990 | ISC；作者准许用在任何程序 | 刻度步长 | [V05](kamp-target/v-viewport.md#v05-刻度等比与网格需求) | 已核对 |
| Vega；Vega-Lite | 文档，2026-12 读 | BSD-3-Clause | 标签避让；规格怎样写版本 | [F12](kamp-target/f-render-2d.md#f12-标签摆放与直接标注)、[M01](kamp-target/m-spec-modes.md#m01-图形规格与版本迁移)、[V07](kamp-target/v-viewport.md#v07-对数坐标) | 已核对 |
| Lilaq | 文档，2026-12 读 | MIT | 刻度与对数轴 | V05 | 已核对 |
| Plotly | 文档，2026-12 读 | MIT | 缺口与位图替换的反面例子 | D01、L08 | 已核对 |
| Observable Plot | main，2026-12 读 | ISC | 图的无障碍文字 | [L10](kamp-target/l-document-app.md#l10-无障碍节点与可遍历结构) | 已核对 |
| Makie | stable 文档，2026-12 读 | MIT | 参数怎样成组更新 | M01 | 已核对 |
| Reactive Streams | JVM 规范的 README | MIT No Attribution | 信用与终态怎样分 | [D07](kamp-target/d-data-jobs.md#d07-分块批信用与背压) | 已核对 |
| kotlinx.coroutines | 1.10.2 | Apache-2.0 | 两种丢旧值的策略 | [D02](kamp-target/d-data-jobs.md#d02-版本戳与旧批丢弃)、[D09](kamp-target/d-data-jobs.md#d09-重采样调度与防饥饿) | 已核对 |
| oneTBB 的规范 | oneAPI 1.4 暂定稿 | CC-BY-4.0 | 归约次序固定的做法 | [D12](kamp-target/d-data-jobs.md#d12-区段并行) | 已核对 |
| OpenLayers | 10.11.0 | BSD-2-Clause | 换窗途中显示旧图层 | [V06](kamp-target/v-viewport.md#v06-临时重投影) | 已核对 |
| AccessKit | 0.25.2 | MIT 或 Apache-2.0 | 节点角色的名单 | L10 | 已核对 |
| Excalidraw | 文档，2026-12 读 | MIT | 把可编辑的内容嵌进导出文件 | [L07](kamp-target/l-document-app.md#l07-导出-png) | 已核对 |
| MathWorks 相平面教学仓库 | 2026-12 读 | BSD-3-Clause | 平衡点怎样标 | [O05](kamp-target/o-fields-phase.md#o05-平衡点零倾线与分界线) | 已核对 |
| euc；retrofire-core | 0.5.3；0.4.0 | Apache-2.0 与 MIT；MIT 或 Apache-2.0 | 评过，不作依赖 | S02 | 已核对 |
| **只看做法与现象，不许抄** | | | | | |
| NumWorks Epsilon | 提交 ea4d93ba | 保留所有权利；没有找到开源许可 | 取窗、吸附、步长 | [A02](kamp-target/a-trace-analysis.md#a02-追踪与精确读数)、[A03](kamp-target/a-trace-analysis.md#a03-兴趣点与吸附)、[F05](kamp-target/f-render-2d.md#f05-间断端点与渐近线提示)、[L09](kamp-target/l-document-app.md#l09-受限模式)、V01、[V03](kamp-target/v-viewport.md#v03-自动视窗的-kamp-一半) | 已核对 |
| GeoGebra | 提交 a7d7a2c3 | 源文件头是 EUPL 1.2，整套只许非商用 | 断线规则、解曲线的容差、考试限制 | L07、[O03](kamp-target/o-fields-phase.md#o03-解曲线与相轨迹)、[O07](kamp-target/o-fields-phase.md#o07-方法容差与误差说明)、Z01 | 已核对 |
| gnuplot | 6.0 手册与文档源码 | 自有许可：改过的源码只许以补丁分发 | 虚线、曲面的洞与接缝 | F06、[S01](kamp-target/s-surfaces-3d.md#s01-曲面网格与单元分类)、S02、[S07](kamp-target/s-surfaces-3d.md#s07-定义域边界与盒子裁剪) | 已核对 |
| PGFPlots | 1.18.3 手册 | GPL-3 或更新 | 对照功能 | Z01 | 已核对 |
| ggrepel | 0.9.8.9999（主干） | GPL-3 | 标签避让的反面例子 | F12 | 已核对 |
| cetz-plot | 0.1.4 | LGPL-3.0 或更新 | 对照功能 | Z01 | 已核对 |
| CGAL 的 Stream_lines_2 | 文档，2026-12 读 | GPL | 最远点布流线，只取论文的算法 | O04 | 已核对 |
| Okabe–Ito 与别的现成色板 | 2008 修订等 | 数值的许可**未知** | 量过对比度，不照用 | F11、F12 | 许可没有查到 |
| **手册与帮助页（版权归厂家，只引短句）** | | | | | |
| TI-84 Plus、TI-84 Plus CE | 手册 2010；参考 2017；Apps 2020 | 厂家保留 | 窗口命令、追踪、取窗 | A02、[A10](kamp-target/a-trace-analysis.md#a10-参数动画)、[V02](kamp-target/v-viewport.md#v02-键入取窗与视窗命令需求)、V03 | 已核对 |
| TI-Nspire CX | 学生软件与手持机手册，2021 | 厂家保留 | 兴趣点、三维、场图、测试模式 | A03、L09、[O01](kamp-target/o-fields-phase.md#o01-斜率场与方向场)、[S03](kamp-target/s-surfaces-3d.md#s03-图像曲面与参数曲面) | 已核对 |
| Casio fx-CG50、fx-CG100、ClassPad II | 3.60；2.00；没有版本号 | 厂家保留 | 截面、旋转体、相平面、空窗提示 | [S08](kamp-target/s-surfaces-3d.md#s08-旋转体与立体模板)、[S09](kamp-target/s-surfaces-3d.md#s09-等高线截面与曲面交线)、O05、[V04](kamp-target/v-viewport.md#v04-空窗说明) | 已核对 |
| HP Prime | 2013/2014 合订；2015-07 | 厂家保留 | 8 位深度、面积的正负 | [A06](kamp-target/a-trace-analysis.md#a06-积分面积与阴影)、S02、V03 | 已核对 |
| NumWorks 用户手册与更新说明 | 第 12–26 版，2019–2026 | 厂家保留 | 功能怎样分期长出来 | A03、F05、[M03](kamp-target/m-spec-modes.md#m03-函数限域与分段) | 已核对 |
| Desmos 帮助中心与 API | API v1.12、v1.13；文章 2026 | 厂家保留 | 滑杆、不等式、漏画、文字描述 | [A09](kamp-target/a-trace-analysis.md#a09-滑杆联动)、F09、[L11](kamp-target/l-document-app.md#l11-图形的文字描述)、[M05](kamp-target/m-spec-modes.md#m05-极坐标曲线) | 已核对 |
| Wolfram、Maple 参考页 | 2026-12 读 | 厂家保留 | 间断、质量两档、刻度 | [D10](kamp-target/d-data-jobs.md#d10-两级质量与渐进细化)、S01、V03、V05 | 已核对 |
| **算法论文（只取算法，不取代码）** | | | | | |
| M4，Jugel 等 2014 | PVLDB 7(10) | 论文 | 每列四点；专利见下 | [F03](kamp-target/f-render-2d.md#f03-段内降采样) | 已核对 |
| Tupper 2001 | SIGGRAPH 2001 | 论文 | 像素块三分类 | F09、[M08](kamp-target/m-spec-modes.md#m08-关系不等式与区域组合) | 已核对 |
| Pineda 1988；Giesen 2013 | SIGGRAPH '88；博客 | 论文；博客 | 边函数与左上规则 | S02 | 已核对 |
| Sutherland–Hodgman 1974；Liang–Barsky 1984；Amanatides–Woo 1987 | — | 论文 | 裁剪、逐格步进 | S07、F02、F09 | 检索摘要 |
| Talbot 等 2010；Heckbert 1990 | InfoVis 2010；Graphics Gems | 论文；书 | 刻度步长 | V05 | 前者已核对；书没有读 |
| Jobard–Lefer 1997；Mebarki 等 2005；Turk–Banks 1996 | — | 论文；第三件的代码是公有领域，不取 | 等距流线 | O04 | 已核对 |
| Christensen 等 1995；Kittivorawong 等 2020 | — | 论文 | 标签避让 | F12 | 已核对 |
| Legge–Bigelow 2011；Machado 等 2009 | — | 论文 | 临界字号；色觉缺陷的模拟矩阵 | F11、F12 | 前者已核对；后者检索摘要 |

三条补充：

- **“不许抄”管的是代码，也管照着代码改写。** 前六样的名单与理由写在 Z01。读它们是为了知道别人怎样做、哪里出过错，写进 kamp 的只有现象与自己推出来的规则。
- **色表与系数取用时要留出处。** 许可记录里写来源、版本与取用日期；viridis 按 CC0 不要求署名，照样写。
- **表里没有“未核对就取用”的东西。** 许可写着未知的只有现成色板的数值，所以 [F11](kamp-target/f-render-2d.md#f11-曲线色板笔与主题) 用脚本选出的候选值，由谁定稿是 Q-C5。

### 专利：只列事实

下面是查到的美国专利与页面上写的状态，不是法律意见，也不保证找齐。权利要求由抓取工具转述，没有逐字通读原文；Google Patents 自己注明状态是推定，不是法律结论。访问日期 2026-12-23。

| 专利 | 权利人 | 日期 | 页面写的状态 | 权利要求 1 讲什么 | 与谁有关 |
| --- | --- | --- | --- | --- | --- |
| US10261956B2 [9] | SAP SE | 2014-05-28 申请，2019-04-16 授权 | 有效，预计 2036-01-14 到期 | 按图表的类型改写数据库查询，让查询自己减少数据 | [F03](kamp-target/f-render-2d.md#f03-段内降采样) |
| US11269877B2 [10] | SAP SE | 2017-06-22 申请，2022-03-08 授权 | 有效，预计 2038-09-17 到期 | 不用取整函数，把时间序列查成 $N$ 组，每组带最小与最大 | F03 |
| US11164349B2 [11] | SAP SE | 优先权 2019-12-10，2021-11-02 授权 | 有效，预计 2040-10-22 到期 | 数据源按几档时长预聚合；浏览器选一档，再按像素列取最小、最大、最早、最晚四点画出 | F03 |
| US10346135B2 [12] | Desmos Studio PBC（原 Desmos Inc.） | 优先权 2017-01-27，2019-07-09 授权 | 有效，预计 2037-12-26 到期 | 收下式子、解析、编译、取样、画图，再生成这张图的可听的表示 | [L10](kamp-target/l-document-app.md#l10-无障碍节点与可遍历结构)、[L11](kamp-target/l-document-app.md#l11-图形的文字描述) |
| US4710876；US6084593 | GE；MERL | 1987-12-01、2000-07-04 授权 | 已到期 | Marching cubes；Surface Nets | 没有代码用：kamp 不做隐式曲面 |

- 在本机上按像素列取四点，与第三件的最后一步是同一种计算，前面几步 kamp 没有。受不受影响**未知**。第三件说的“按像素列取四点”，在 2014 年的 M4 论文里已经公开 [13]；这件事有没有法律上的意义，本页不判断。
- kamp 1.0 的设备不发声，L10 与 L11 只产生文字与节点。接朗读之前要再看一次第四件。
- 请不请懂专利的人看、什么时候看，是 Q-C4，负责人没有答。研究的推荐是：0.2 实现 F03 之前看 SAP 的三件，接朗读之前看 Desmos 的一件。

## 分阶段的案例与教训

**结论。** 查过的产品多半先把曲线画出来，再用几年时间补间断、空心端点、不等式的公共区域与考试开关。补得最慢的，多是一开始没有留在数据里的东西（**推断**，从更新说明的次序看出）。所以 kamp 的次序反过来：0.1 先定批的格式、戳与证据，图层的种类以后再加。下面十条，每条先写发生过什么，再写 kamp 因此怎样做。

### 假竖线，改了两代才关得掉

TI 的老机型把相邻两个样本直接连起来。厂家的说明写着，两点落在间断两侧时 “they will be joined by a line, which may look like a vertical asymptote” [14]。TI-84 Plus 到系统 2.30 才加上间断检测，开关却借用了取样间隔：`Xres` 设成 1 就不画那条线，设成 2 又画出来 [15]。彩色机型把它改成单独的命令，参考手册写的检查范围是有理函数的渐近线（“Turns on checks for rational function asymptotes when graphing.”）[16]。中间这些年，教材要另写一节教学生认出假线 [17]。

**kamp 因此：** 批的格式里只有段能连线，每段带证据，从第一版起就这样（[D01](kamp-target/d-data-jobs.md#d01-if-25-绘图一份)、[D05](kamp-target/d-data-jobs.md#d05-kalyx-图形内核适配)）；要不要画渐近线的提示，是另一个开关，样子也与曲线不同（[F05](kamp-target/f-render-2d.md#f05-间断端点与渐近线提示)）。取样的疏密与连不连线是两件事，不许共用一个设置。

### 空心端点晚了两年半，自动取窗改了又改

NumWorks 的更新说明记下了一个绘图 App 怎样分期长出来 [18]，这里只摘有关的几次：

| 时间 | 版本 | 加了什么 |
| --- | --- | --- |
| 2021-01 | 15 | 自动取窗换成新算法 |
| 2022-01 | 17 | 圆锥、不等式；各种图放进一个列表 |
| 2023-01 | 20 | 分段函数、反函数曲线、兴趣点吸附、两条曲线之间的面积 |
| 2025-07 | 24 | 分段函数的空心端点；不等式边界的交点 |
| 2026-01 | 25 | 几个不等式的公共区域 |
| 2026-07 | 26 | 有理函数的空洞，说明只写到 “holes at whole number values” |

两件事值得记。分段函数先有，端点归哪一侧两年半之后才画出来。自动取窗换过算法，2026 年读到的源码里，几个判断阈值旁边仍写着 “TODO Tune” [19]。Desmos 到 2026 年也在帮助页里写着 “Desmos usually can't detect a single missing point, but you can add one yourself.” [20]。

**kamp 因此：**

- 端点归哪一侧、空洞在哪里，由内核作为排除点给出，不靠画图时看出来。五种排除点在批格式的第一版就占好位置（[D01](kamp-target/d-data-jobs.md#d01-if-25-绘图一份)），分段函数与端点标记在同一版做完，不分两期（[M03](kamp-target/m-spec-modes.md#m03-函数限域与分段)、[F05](kamp-target/f-render-2d.md#f05-间断端点与渐近线提示)）。
- 取窗没有唯一正确的答案。规则写成带理由的表，每次都告诉使用者照了哪条曲线、漏了哪条（[V03](kamp-target/v-viewport.md#v03-自动视窗的-kamp-一半)）；使用者没有要求时窗口不动；等不等比一直看得见（[V05](kamp-target/v-viewport.md#v05-刻度等比与网格需求)）。

### 只看点值判断断线，改哪边都会错

GeoGebra 用细分次数、跳变大小与转角估计两点之间断没断。源码里有一条留给后来人的注释：“don't try to increase this to improve discontinuity check in something like ln(x)+sin(x), it could lead to piecewise functions joining up.” [21]。想改好一类函数，就可能弄坏另一类。

**kamp 因此：** 不写这类启发式。命题 5 说明它不可能调对。连不连由 kalyx 的证据决定，证不出来就画点并写明（[D05](kamp-target/d-data-jobs.md#d05-kalyx-图形内核适配)、[F01](kamp-target/f-render-2d.md#f01-视图模型与图元映射)）；需要哪些证据，写成给 kalyx 的需求（[Z06](kamp-target/z-engineering.md#z06-给-kalyx-的需求)）。

### 隐式曲线漏画，而且不说

有人在 2020 年报告 $(x-y)^2(x+y)=0$ 只画出一半。Desmos 的工程师答复，隐式作图只能找到两边之差变号的地方，“so it misses solutions that just “kiss the plane” without passing through it” [22]。2022 年又有人发现 $y^4=0$ 什么也画不出 [23]。同一家产品在细节太多时会写 “This equation contains fine detail and has not been fully resolved.” [24]。这一句值得学。

**kamp 因此：** 折线之外再用像素块核对一遍：块说“可能有解”而折线没有经过的地方，画成灰块并计数（[F09](kamp-target/f-render-2d.md#f09-像素块合并与隐式曲线核对)）；说明的字样统一写（[F15](kamp-target/f-render-2d.md#f15-计算中未判定截断与失败的画法)）；这两个式子都收进算例库（[Z10](kamp-target/z-engineering.md#z10-算例库与负例)）。

### 图悄悄没了，或者悄悄变成直线

2026 年一篇学生文章记录， $\frac{x^{x+1}}{(x+1)^x}$ 在几种软件里画到 $x$ 约 142 就断了：分子分母先后溢出，相除得到“不是数”，曲线直接消失 [25]。真值在 $x=200$ 处约是 73.76（重算）。Casio 论坛上有人报告， $(x-4)^2(x+3)(x-2)^3$ 的图不经过 $(-3,0)$，求根却求得出 [26]（使用者报告，没有厂家确认）。TI-Nspire 的用户组里，有人的 $\sin x$ 画成一条直线；答复的人问是不是设成了角度制，并指出图形与几何两处的默认单位不同 [27]（帖子里没有确认是哪一种原因）。

**kamp 因此：** 空白一定带原因：没有定义、在窗外、没算完、算失败、超出数值范围各有一句（[V04](kamp-target/v-viewport.md#v04-空窗说明)、[F15](kamp-target/f-render-2d.md#f15-计算中未判定截断与失败的画法)、[D08](kamp-target/d-data-jobs.md#d08-取消停止与唯一终态)）；角度单位随请求送出去，也随结果回显，图上看得到（[M14](kamp-target/m-spec-modes.md#m14-显式数值化与计算设置)）。

### 两个加强功能，不能同时开

TI-84 Plus CE 的不等式作图与变换作图是两个 App，都靠改写同一个函数编辑页实现。手册写它们 “cannot run at the same time” [28]。画不等式时就不能拖参数。NumWorks 走的是另一条路：第 17 版把函数、圆锥、极坐标、参数曲线与不等式放进同一个列表，每项选一个模板 [18]。

**kamp 因此：** 绘图模式是图层的属性，不是整个应用的状态，几种图层可以同在一张图上（[M01](kamp-target/m-spec-modes.md#m01-图形规格与版本迁移)、[M02](kamp-target/m-spec-modes.md#m02-图层列表与编辑)、[M13](kamp-target/m-spec-modes.md#m13-输入模板与式子检查)）。

### 三维没有深度缓冲，这个缺点一直没补上

Matplotlib 的三维把每个图元按远近排个次序再画。两个面互相穿过时，次序怎么排都不对。它的常见问题页写着这样的相交 “cannot be rendered properly in matplotlib's 2D rendering engine”，并建议改用别的软件 [29]。

**kamp 因此：** 相交的曲面必须画对，所以 0.1 就做带深度缓冲的光栅化原型，先量过，再定性能要求；负责人 2026-12-25 登记时有开发机上的数，还没有目标板上的（[S02](kamp-target/s-surfaces-3d.md#s02-深度缓冲光栅化与消隐)、[S12](kamp-target/s-surfaces-3d.md#s12-三维性能要求与-pi-5-测量)）；不先做一个按远近排序的版本。

### 同一张图，两次导出不同

Matplotlib 导出 SVG 时，标识符默认来自随机的 UUID，还写入日期；要设固定的盐与 `SOURCE_DATE_EPOCH`，两次导出才相同 [30]。ggrepel 摆标签时用正态随机数，并有一个秒数上限，机器快慢会影响结果 [31]。

**kamp 因此：** 不用随机数，不读时钟，预算按次数花（命题 17，[Z08](kamp-target/z-engineering.md#z08-验证分级与确定性规则)）；标签按写死的次序逐个试位置（[F12](kamp-target/f-render-2d.md#f12-标签摆放与直接标注)）；导出两次逐字节相同是验收的一条（[L07](kamp-target/l-document-app.md#l07-导出-png)、[L08](kamp-target/l-document-app.md#l08-导出-svg)）。

### 参数各自触发更新，只好重写一层

Makie 原来用许多各自通知的变量表示图的参数。它的说明写道，这样 “had problems with synchronous updates (e.g. x and y need to update together, before updating xy = Point.(x, y)) and repeated updates”，后来换成一张统一的计算图 [32]。

**kamp 因此：** 一次修改整层替换规格，只升一次版本号（[M01](kamp-target/m-spec-modes.md#m01-图形规格与版本迁移)、[D02](kamp-target/d-data-jobs.md#d02-版本戳与旧批丢弃)）；依赖同一个参数的几层凑齐了再一起换图（[D09](kamp-target/d-data-jobs.md#d09-重采样调度与防饥饿)）。这样不会出现“一条曲线是新参数、一条是旧参数”的画面，那样的交点是假的。

### 考试开关，一样一样往上加

TI-Nspire 的测试模式把微分方程图、不等式图、三维图、隐式图与圆锥、滑杆各设一个开关 [33]。NumWorks 2022 年 6 月加一个开关，关掉隐式曲线与图形细节；2023 年做成几套预设；2024 年又加一套 [18]。GeoGebra 的源码里，每个地区或考试各写一个类 [21]。规定由考试机构定，产品跟着改。

**kamp 因此：** kamp 不写任何一家考试的名单，只给每个操作标一个类别，由系统在服务入口判断准不准（[L09](kamp-target/l-document-app.md#l09-受限模式)）。类别的主张在 0.1 就交出去，0.5 起每个请求都带着，不等有人要求时再加。

## 各研究之间的分歧及其读法

九个域分开研究，同一件事常有两种写法。下面是定下来的读法，将来的读者多半会再碰到。写法统一是：两种写法是什么，取哪一种，为什么。取舍除写明负责人已定的以外都是研究的推荐；涉及负责人的题时写明题号，没有答复的照推荐写。

**旧图与版本**

1. **旧窗口的图与旧参数的图。** 一种写法把“旧图”当一件事；另一种分成两件：窗口变了、参数没变，与参数变了。取后一种。前者画的仍是正确的函数，只是位置要换算（[V06](kamp-target/v-viewport.md#v06-临时重投影)）；后者画的是另一个函数（[D09](kamp-target/d-data-jobs.md#d09-重采样调度与防饥饿)）。样子相同，都是点线、去掉标记与填充，字样不同。两种都准临时显示（负责人已定，Q-C1，2026-12-23）。
2. **由旧列推出的列，算不算旧图。** 算，就要画成旧图的样子；不算，就盖新戳当作有效数据。取不算，因为列嵌套时推出的列对新窗口同样有证据（命题 3）。只在平移整列与缩小 2 倍时推，4 倍当作连做两次；规则写在 [D11](kamp-target/d-data-jobs.md#d11-编译结果采样缓存与内存上限)，V06 只引用。问 Q-C1 时写明了这一条，负责人照此答的。
3. **播放动画时先换值还是先算好。** 每拍改一次值，图就总在追；先把下一格算好，再连值带图在同一帧换上，图与值总是相符。取后一种（[A10](kamp-target/a-trace-analysis.md#a10-参数动画)）。预取的数据带自己的戳，只在 kamp 内部用；交给坐标平面控件时，仍填文档当前的版本（[D02](kamp-target/d-data-jobs.md#d02-版本戳与旧批丢弃)）。
4. **播放途中写不写文档。** “撤销一次回到播放之前”没有分歧，照默认-7。不同的是途中。kosmo 的滑杆途中就写：`koine@7e52ff95:docs/research/kosmo-target/c-controls.md:369`「连续拖动、按键重复与播放合并提交」，同页的公式与几何图跟着动。kamp 自己的播放倾向途中不写，停下时写一次：好处是当前的戳不变，代价是同页别的区域要到停下才动，而且同一页里两种播放表现不同。取哪一种是 Q-C15，没有答，期限是 0.6 实例化之前（[A10](kamp-target/a-trace-analysis.md#a10-参数动画)、[Z14](kamp-target/z-engineering.md#z14-与-kyklo-的共同题)）。
5. **重算什么时候开始。** 二维图改值时，手上的粗图让它算完，细图取消（Q-C1 答“能”）；转动曲面时，手上的半分辨率帧画完才换。道理相同：取消手上快要好的一张，只会一张也看不到（D09、[S10](kamp-target/s-surfaces-3d.md#s10-两档渲染)）。

**结束与失败**

6. **“停止并保留”是不是另一种终态。** 做成两种终态，计算进程与作业服务都要多认一种；做成一种终态加原因，差别只在接收方留不留已画的部分。取后一种（[D08](kamp-target/d-data-jobs.md#d08-取消停止与唯一终态)）。停止时留下已画的部分，写明没有算完（负责人已定，Q-N7，2026-12-23）；算失败时撤掉。
7. **终态先到、块没收齐时怎样算。** 立刻结束，会出现写着“完成”却缺块的图；进“收尾”等收齐，就不会。取后一种（命题 11）。取消与失败不等，断开时只收完已到的。
8. **分成几份并行，结果与份数有没有关系。** “无关”只在总预算与点数上限够用时成立。预算不够时哪一份先花完会影响停在哪里，所以次序写死，拆不拆、拆几份只看请求，不看上次花了多少；没有算完时在图上写明（[D12](kamp-target/d-data-jobs.md#d12-区段并行)）。

**归谁做**

9. **离散点能不能由 kamp 求值。** 一种写法是“没有可靠采样就不画”，连数列与内核返回的未验证样本也一起禁掉；另一种按点是谁选的来分。取后一种：点集完全由使用者写定的，kamp 可以逐点求值；内核在一次请求里返回的样本，照它的等级画；kamp 自己选点来画函数，不行（[M06](kamp-target/m-spec-modes.md#m06-数列与离散点)）。kalyx 0.7 之前准画哪些是 Q-C2。
10. **加工一步算画法还是算数学。** 一种判据数调用几次内核；另一种看这一步有没有作出新的断言。取后一种，因为同样一次调用之后，配成阶梯线没有新断言，把点连成曲线就有。三问的写法在 M 域的[判据一节](kamp-target/m-spec-modes.md#判据一步加工算绘图模式还是图形的数学)。
11. **圆锥归谁画。** 按图形的种类分，两个应用会各画一套；按从哪里来分就清楚：由方程给出的归 kamp，由焦点、准线一类几何条件作出的归 kyklo，数据都来自 kalyx（[M09](kamp-target/m-spec-modes.md#m09-圆锥曲线与要素)、Z14）。要素与折线由同一个作业算出、一起换，不拆成两个作业，否则会有“旧焦点配新曲线”的画面。
12. **曲线上的点归谁。** 坐标里写着变量的点，例如 $(a,f(a))$，拖它就是改 $a$，归 kamp；没有变量名、只是被约束在曲线上的点，归 kyklo（默认-13，[A08](kamp-target/a-trace-analysis.md#a08-图上拖动转语义编辑)）。
13. **“段”与“排除点”的意思写在哪里。** 写进绘图一份，几何一份就要引用 kamp 的格式；写进 kalyx 的契约，两份都引用它。取后一种，因为含义只有算的一方说得准；批的格式仍主张由 kamp 规定，等分界 ADR 定（[D01](kamp-target/d-data-jobs.md#d01-if-25-绘图一份)、Z14）。
14. **两个视图共用一个窗口时，窗口存在哪里。** 各存一份再同步，或者由文档页存一份。取后一种，只共用范围，不共用图层与版本；文档模型有没有地方放还要问 kosmo（[L01](kamp-target/l-document-app.md#l01-保存格式与-if-12-补登)、[Z05](kamp-target/z-engineering.md#z05-给-kosmo-的需求)）。

**数与单位**

15. **像素是哪一种像素。** 视口、裁剪与列按设备像素写；线宽、标记、间距与字号按参考像素写。场图一域写的“逻辑像素”就是参考像素。凡与看得见有关的取参考像素，因为它随距离走（命题 20）。
16. **换窗后边界怎样舍入。** 坐标平面控件的草案把边界舍到窗宽的 $2^{-m}$；kamp 要求列边界总是起点加整数个列宽。取后一种，因为前者平移一次就对不齐列，旧数据全部作废（[V01](kamp-target/v-viewport.md#v01-视口接入与图层宿主)）。这要向 kosmo 提需求，还没有得到答复。
17. **标准窗取多少。** 课本的 $\pm10\times\pm10$ 在横屏上不等比，斜率 1 的直线只有约 24 度，圆成了椭圆；等比、每单位 80 像素时，全宽是 $\pm15\times\pm6.75$。取后一种（负责人已定，Q-N8，2026-12-23），另给一个不等比的 $\pm10\times\pm10$ 供选用。折中的一种没有选：等比、横向 $\pm10$，但纵向只剩 $\pm4.5$。代码里不许写死 $\pm15$，因为图例在旁时只有 $\pm12$（[V02](kamp-target/v-viewport.md#v02-键入取窗与视窗命令需求)）。
18. **请求里送不送纵向范围。** 送上下边界，纵向一平移，旧列就全部作废；只送一行像素的高度，旧列照用。取后一种（[D05](kamp-target/d-data-jobs.md#d05-kalyx-图形内核适配)、D11）。例外是纵坐标的参照点：纵向平移满一个窗口高，它就换一次，照键不命中，重新请求。
19. **取四点会不会删点，误差是多少。** “每列取四点不删点”只在一列不多于两个样本时成立；多于两个时，水平方向另有不到 1 像素的误差。两种情形的总误差分开写，不合成一个数（[F03](kamp-target/f-render-2d.md#f03-段内降采样)）。

**样子与字样**

20. **严格不等式的边界，点线还是虚线。** Desmos 用点线。kamp 用虚线，因为点线只用来表示“这是旧的”，普通曲线的四种线型里没有它。旧图另外去掉标记与填充，图例写明（[F06](kamp-target/f-render-2d.md#f06-线宽线型与虚线)、[F08](kamp-target/f-render-2d.md#f08-填充图案与叠加)）。
21. **竖条纹、竖虚线与空心圆各是什么意思。** 每种样子只表示一件事：竖条纹与灰色实块是“还不知道”，竖虚线是渐近线提示，空心圆是“取不到”。相图是例外，那里实心与空心表示平衡点稳不稳定，图例里写明（[O05](kamp-target/o-fields-phase.md#o05-平衡点零倾线与分界线)）。总表在 F 域的[共同约定](kamp-target/f-render-2d.md#域内共同约定)。

## 参考文献

只列本页正文引到的外部资料；先例表里别的条目，书目与网址在所列代码的域文档里。标“已核对”的读过所引的段落，“检索摘要”指只看到搜索结果。没有另写的，访问日期都是 2026-12-22，状态都是已核对。没有写许可的只引短句，不取用代码与数据。PDF 的页码指文件的第几页。

1. Reactive Streams，*Reactive Streams Specification for the JVM*，README 的规则 1.7、1.8、2.1，<https://github.com/reactive-streams/reactive-streams-jvm>。MIT No Attribution。
2. IETF，RFC 9113，*HTTP/2*，2022，第 5.2 节，<https://www.rfc-editor.org/rfc/rfc9113.txt>。
3. Rust Project，*std: primitive type f64*，<https://doc.rust-lang.org/std/primitive.f64.html>。加减乘除与开方的语义见 RFC 3514，<https://rust-lang.github.io/rfcs/3514-float-semantics.html>。
4. Microsoft，*Rasterization Rules*（Direct3D 11），2026-09-08 更新，<https://learn.microsoft.com/en-us/windows/win32/direct3d11/d3d10-graphics-programming-guide-rasterizer-stage-rules>。
5. J. Pineda，*A Parallel Algorithm for Polygon Rasterization*，SIGGRAPH '88，Computer Graphics 22(4)，17–20，1988，<https://www.cs.drexel.edu/~deb39/Classes/Papers/comp175-06-pineda.pdf>。访问 2026-12-22。已核对首页。
6. W3C，*CSS Values and Units Module Level 4*，工作草案 2024-03-12，第 6.2 节，<https://www.w3.org/TR/css-values-4/>。
7. EyeWiki（美国眼科学会），*Visual Acuity Testing in Adults*，<https://eyewiki.org/Visual_Acuity_Testing_in_Adults>。访问 2026-12-22。检索摘要。
8. G. E. Legge、C. A. Bigelow，*Does print size matter for reading? A review of findings from vision science and typography*，Journal of Vision 11(5):8，2011，<https://pmc.ncbi.nlm.nih.gov/articles/PMC3428264>。
9. SAP SE，美国专利 US10261956B2，*Pixel-aware query rewriting*，<https://patents.google.com/patent/US10261956B2/en>。访问 2026-12-23。读了页面所写的日期、状态与转述的权利要求 1，没有逐字通读。
10. SAP SE，美国专利 US11269877B2，*Visualization-oriented time series data aggregation*，<https://patents.google.com/patent/US11269877B2/en>。访问 2026-12-23。同上。
11. SAP SE，美国专利 US11164349B2，*Visualizing a time series relation*，<https://patents.google.com/patent/US11164349B2/en>。访问 2026-12-23。同上。
12. Desmos Studio PBC，美国专利 US10346135B2，*Internet-enabled audio-visual graphing calculator*，<https://patents.google.com/patent/US10346135B2/en>。访问 2026-12-23。同上。
13. U. Jugel、Z. Jerzak、G. Hackenbroich、V. Markl，*M4: A Visualization-Oriented Time Series Data Aggregation*，PVLDB 7(10)，797–808，2014，<https://www.vldb.org/pvldb/vol7/p797-jugel.pdf>。
14. Texas Instruments，Knowledge Base，Solution 12093，*Displaying Asymptotes on the TI-89 Family, TI-92 Plus, and Voyage 200 Graphing Calculators*，存档 2024-11-04，<https://education.ti.com/en/customer-support/knowledge-base/other-graphing/product-usage/12093>。
15. Texas Instruments，Knowledge Base，Solution 23250，*Toggling the Discontinuity Detection Setting on the TI-84 Plus Family Graphing Calculator to Show/Hide Asymptotes*，存档 2026-10-05，<https://education.ti.com/en/customer-support/knowledge-base/ti-83-84-plus-family/product-usage/23250>。
16. Texas Instruments，*Reference Guide for the TI-84 Plus CE Graphing Calculator*，2017，PDF 第 33 页，<https://m.media-amazon.com/images/I/91znLIZW9aL.pdf>（第三方存放的官方文件）。
17. J. Stewart，*Essential Calculus: Early Transcendentals* 第 2 版补充主题 “Graphing Calculators and Computers”，<https://www.stewartcalculus.com/data/ESSENTIAL%20CALCULUS%20Early%20Transcendentals%202e/upfiles/topics/2ecet_at_02_gcc_stu.pdf>。
18. NumWorks，更新说明第 12、15–17、19–26 版，2019-11-12 至 2026-07-06，网址都是 <https://www.numworks.com/calculator/update/version-26/> 的样子，末尾换成版本号。
19. NumWorks，Epsilon 源码，提交 `ea4d93bac83ccdf2ab7bc562e994408f3be11d60`，`poincare/include/poincare/numeric_solver/zoom.h`，<https://github.com/numworks/epsilon>。访问 2026-12-23。已核对。保留所有权利，只述现象，不取用。
20. Desmos Help Center，*Is This a Bug? Common Questions About How Desmos Calculates and Graphs*，2026-12-01 更新，<https://help.desmos.com/hc/en-us/articles/50548927376397>。
21. GeoGebra，源码，提交 `a7d7a2c385fb04cf3001d5e5ee79df07bbc21696`，`CurveSegmentPlotter.java` 与 `exam/restrictions` 下的各个类，<https://github.com/geogebra/geogebra>。源文件头是 EUPL 1.2，整套只许非商用；只引注释，不取用。
22. Desmos Classroom 论坛，第 1582 帖，2020-09-27 与 28 日的回复，<https://cl.desmos.com/t/1582>。
23. Desmos Classroom 论坛，第 4130 帖，2022-03，<https://cl.desmos.com/t/4130>。
24. Desmos Classroom 论坛，第 4544 帖，2022-11，<https://cl.desmos.com/t/4544>。使用者转述的产品字样。
25. J. Zhan，*The function that broke every calculator I own*，2026，<https://tomrocksmaths.com/wp-content/uploads/2026/07/new_the_function_that_broke_every_calculator_i_own-jimmy-zhan.pdf>。原文写约 143，本页按双精度的上限重算是 142.2。
26. Universal Casio Forum，*Fx-Cg10 Graphing Bug?*，2016-03-09，<https://community.casiocalc.org/topic/7512-fx-cg10-graphing-bug/>。使用者报告。
27. Google Groups tinspire，*Problem ti-nspire*，2014-07-23，<https://groups.google.com/g/tinspire/c/cRLEkVj4UEo>。使用者报告。
28. Texas Instruments，*Graphing Calculator Apps Guide for the TI-84 Plus CE*，2020，PDF 第 35 页，<https://web.archive.org/web/20211220082958/https://education.ti.com/-/media/86302FBA82C5451680812FC631DA3D7D>。
29. Matplotlib，*mplot3d FAQ*，3.11.2 版文档，<https://matplotlib.org/stable/api/toolkits/mplot3d/faq.html>。
30. Matplotlib 3.10.0，`backend_svg.py`，<https://raw.githubusercontent.com/matplotlib/matplotlib/v3.10.0/lib/matplotlib/backends/backend_svg.py>。PSF 类许可，只参考做法。
31. ggrepel，主干源码，2026-12 读，没有记提交，<https://github.com/slowkow/ggrepel>。GPL-3，只述现象，不取用。
32. Makie，*Compute Pipeline*，stable 文档，<https://docs.makie.org/stable/explanations/compute-pipeline>。MIT，只参考做法。
33. Texas Instruments，*TI-Nspire CX Student Software Guidebook*，2021，PDF 第 494–505 页，<https://web.archive.org/web/20240309184924/https://education.ti.com/-/media/546E4CD326354861996359F4BEDD86BA>。
