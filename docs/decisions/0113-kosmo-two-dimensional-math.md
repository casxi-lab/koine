---
kind: adr
date: 2026-12-23
status: accepted
projects: [kosmo]
relations:
  - {type: revises, adr: ADR-0043, part: "决策 9 的一句、决策 10 第 2、3 点与决策 15–17：只增例外与字段"}
  - {type: revises, adr: ADR-0044, part: "决策 1 所改写的决策 11 第 4 点：会改上下文的作业在排队中被取消时，等后端报完才终止"}
  - {type: refines, adr: ADR-0043, part: "决策 1–4、6–8：二维模板、光标、空位、呈现树与三种版本"}
  - {type: supplements, adr: ADR-0045, part: "L6 的可度量叶子与命令状态；L7 的数学字体、CFF 轮廓与回退次序"}
  - {type: revises, adr: ADR-0045, part: "决策 39 第 2 点的“版面不读轮廓”：收窄到文字的版面，数学排版读字形的墨迹盒"}
  - {type: implements, adr: ADR-0033, part: "决策 31 的 L1、L2、L3、L6、L7"}
  - {type: applies, adr: ADR-0090, part: "复核条件第 5 条（决策 8 的字体许可结论）"}
delivers: ["kosmo/0.3/F00/T01#D1", "kosmo/0.3/F00/T01#D2", "kosmo/0.3/F00/T01#D3", "kosmo/0.3/F00/T01#D4", "kosmo/0.3/F00/T01#D5"]
basis: [progress/history/kosmo/2026-12-23-f00-t01-start.md]
---

# ADR-0113：kosmo 二维数学与计算流程的补充

- 日期：2026-12-23（America/Los_Angeles）；数学字体由负责人同日选定（OD-U141），批准本 ADR 的回答作于 2026-12-23T10:22:46Z 之前（OD-U144）。
- 编号：0113，2026-12-23T08:33:40Z 由 kosmo 项目会话从台账领取。
- 状态：已采纳（经负责人批准后合并，OD-U144）；决策 34 标的“请负责人随本 ADR 确认”随之确认。标签的意思：“负责人已定”直接来自所列决定；“规则推出”由已定输入、任务行或现有代码推出；“设计定”是本 ADR 在已定输入之内作的选择，随本 ADR 批准。
- 后续变更：2026-12-23 计划变更（OD-U146，[计划变更](../../progress/history/kosmo/2026-12-23-adr-0113-wording-plan-change.md)）：从面板插入上标时照决策 16，选中的内容作底、不是一个操作数时加可见的括号，光标进指数；决策 13 的“包住选区时选中的内容进第一个参数槽位”对上标不适用。17 个任务行的字面照本 ADR 改。正文不改。2026-12-23（OD-U148，[关闭记录](../../progress/history/kosmo/2026-12-23-f00-t01-close.md)）：结果区只要还显示某一条的结果，就与历史里的这一条始终一样。补算得到值，或同一组的结果在不再是当前时才到，都以新增的 `ResultSlot::replace` 换掉槽里的值，版本与判定不变；槽里已是别的结果或是空的，不动；这是 ADR-0043 决策 9 首句的例外。负责人的题只问了补算；同一组晚到的结果由所选那项的原话推出，方法与“版本与判定不变”是本任务的设计，没有另送负责人。决策 33 中补算不建条目、不成为“最近一组”照旧。正文不改。2026-12-23（OD-U151，[开工记录](../../progress/history/kosmo/2026-12-23-f01-t00-start.md)）：决策 34 的“精确作业仍用缺省的 100,000”改为 1,000,000，其余八项仍与缺省相同，近似作业的 10,000,000 不变；由 `kosmo/0.3/F01/T00` 与换到 kalyx 0.2.0 同一个 PR 改。正文不改。2026-12-23（OD-U150，[批次记录](../../progress/history/kosmo/2026-12-23-f02-t00-batch1.md)）：决策 30 的 `Measure` 与它的 `Boxes` 再要求 `Send + Sync`，因为布局留着这两样，而 `Shell` 留着布局，要能跨线程移动。`measured` 与 `defer` 的签名不变，行为有三处与决策 21、决策 30 代码注释的字面不同，没有另问负责人。前两处由决策 21 的结论“一次按键不会丢，也不会按过时的位置移动”推出：视图标为要重建时，或上一次重建之后还没有布局时，`measured` 也答 `None`；以标为要重建的视图开始的一轮里，推迟过而排在最前的键可以再等一轮。第三处是“一次按键不会丢”的例外，依据是 kosmo 架构页已有的规则（缓冲的键在区域前进时丢弃、不换戳）：等待期间焦点离开、区域前进或窗口关闭的键，照旧丢弃并计数。正文不改。2026-12-23（OD-U156，[计划变更](../../progress/history/kosmo/2026-12-23-call-arguments-plan-change.md)）：决策 40 表中“决策 4（空位与完成性）”一行的“不变”读作改了三处（调用写法、块内空位、判为无效的写法），“决策 1”一行另加片段不加括号的一种情形，都见 ADR-0043 的同日注记；同一条所说 ADR-0043 决策 1–8“都只细化或不变”，这四处除外，哪些由负责人定、哪些由规则推出见该注记。正文不改。2026-12-24（OD-U159，[计划变更](../../progress/history/kosmo/2026-12-24-late-findings-plan-change.md)）：排版引擎与字面不同的各处，逐条写在 `kosmo/0.3/F02/T02` 各批记录的“字面不同的几处”一节（[批 1](../../progress/history/kosmo/2026-12-24-f02-t02-batch1.md)、[批 2](../../progress/history/kosmo/2026-12-24-f02-t02-batch2.md)、[批 3](../../progress/history/kosmo/2026-12-24-f02-t02-batch3.md)，以后各批照它们自己的记录），都在冻结的读法或审查里定下，没有另问负责人。接线时用得到的有四条：决策 4 的“装不进 `Fx` 时返回 `None`”，引擎改为把长度压到正负 2^18 像素，所以总有答案；同一条的“公式的原点在绘制前取整像素”，改为由画的一方把公式的基线与左边取整（`kosmo/0.3/F02/T04` D1），画出的位置因此与引擎给的上下至多差半个像素，可以越出公式的尺寸；左右两侧的墨迹本来就可以伸出尺寸；决策 23 的深度，引擎在呈现树上数：上标与 `{` 后面的表格照模板数，另外还数下标与前缀的 `¬`；括号只数成对的；条件列表、别的表格、错误标记与没有来源的呈现括号不加层；决策 24 的 `MathConstant` 多 5 个下标用的常数，`MathBoxes` 多一个写金样的公开方法 `text`，徽标、省略与错误标记怎样画照 [读法表](../../progress/data/kosmo-0.3/f02-t02-readings.tsv) `RD-39`。另有两句没有说全（UD-189、UD-192）。决策 14 的“其余是 `Input`”说的是值；本来就不是值的参数各有自己的写法：`derivative` 的变量只能是名字，`union` 的参数只能是区间，`field_element` 的第一个参数只能是域。决策 19 的“例外只有一种”漏了两种：根行多一个右括号，如 `x)` 带上标 2、后面再接 `^3`，写成 `(x)^2)^3`；条件以 `true`、`false` 或本身就是条件的调用打头又带上标，如 `true` 的平方再立方、后面接 `== x`，写成 `(true^2)^3 == x`，这行字符反而是完整的条件。连同原来的一种，这些式子都是没写完或写错的，原式不会送去计算，只影响显示与复制。正文不改。2026-12-24（OD-U159，[批次记录](../../progress/history/kosmo/2026-12-24-f05-t00-batch2.md)）：决策 33 第 8 条“再要位数：取消前一个”读作取消同一条目、同一栏在跑的补算；同一条目的另一栏在跑时不取消，新要的排在队首等它结束。依据是第 6 条按栏计、第 8 条的例子也是同一栏、决策 35 第 4 个条件说的是换掉，由项目会话认可（[读法表](../../progress/data/kosmo-0.3/f05-t00-readings.tsv) `RD-23`），没有另问负责人。另有三处照同样的办法读：决策 33 第 6 条被 `Full` 拒绝的回到它在次序里的位置，不一定是队首；决策 35 第 4 个条件里换掉的不算试过，只指因此被取消的，先自己结束而没有值的照样算；决策 33 第 5 条的写明原因，不管已被换掉的一次。正文不改。2026-12-24（OD-U159，[批次记录](../../progress/history/kosmo/2026-12-24-f02-t04-batch2.md)）：决策 24 的“控件改画一行线性文字，超出宽度的裁掉”只管单独的只读公式控件；计算器的结果视图改为退回会换行的文字，左右不裁，公式比可用宽度宽、深过 64 层或 `layout` 返回 `TooLarge`、整个结果超过节点、命令或项的预算时都这样，因为今天左右看得全的结果改后仍要看得全（[读法表](../../progress/data/kosmo-0.3/f02-t04-readings.tsv) `RD-15`、`RD-16`、`RD-25`，项目会话认可，没有另问负责人）；断行、缩小与省略仍归 `kosmo/0.3/F06/T01`。决策 30 的“画到自己框外的部分被裁掉”，裁剪框随叶子的基线与左边移到整像素，再向外取整，所以叶子至多可以画到自己的盒外 95/64 像素（`kosmo/0.3/F02/T04` D1）。正文不改。2026-12-31（[计划变更](../../progress/history/kosmo/2026-12-31-result-frame-bound-plan-change.md)）：四处补充。决策 17 只写了键入 `)` 与 `,` 会自动离开槽位；`]`、`}` 与列表里的逗号同样自动离开（负责人定，OD-U168）。做法由 `kosmo/0.3/F07/T00` 的 [读法表](../../progress/data/kosmo-0.3/f07-t00-readings.tsv) `RD-28` 写定，没有另问负责人：记录里的逗号同列表；`]` 只由 `[` 接，`}` 只由 `{` 接，遇到根式一类函数模板时继续往外找，不当作关上它，字符照样插入。同一条写了键入运算符不会自动离开，所以离开分母或指数要按一次右键；负责人试用过，照旧（OD-U163）。决策 19 没有写拆开最外一层时照哪一种读法比：照值读，运算树不变；另外，照条件读原来不是无效的，拆开后也不成为无效的（`kosmo/0.3/F03/T02`，[批次记录](../../progress/history/kosmo/2026-12-26-f03-t02-batch2.md)，项目会话同意，没有另问负责人）。决策 26 讲 `approx` 只写了 `precision`，kalyx 的 main（`kalyx@b0399fa69`）上 `scope` 也是必需的；决策 28 说清除变量清不清假设还没有写定，同一提交上已写定为不清。这两处都由 `kosmo/0.3/F07/T00` D2 按 `v0.3.0` 标签重核（同一读法表 `RD-23`）。正文不改。
- 依据：
  - OD-U135：排版、字体与锁定面的补充合成一份 ADR，数学字体的候选放开 CFF 格式；OD-U136：先后次序；OD-U141：数学字体用 Fira Math。
  - OD-U144：负责人批准本 ADR，选“批准（推荐）”，含题稿写明的两处与原计划不同的地方（决策 34 的近似限额，决策 29 的“晚到的取消不撤回定义”）。回答文件在项目组工件目录 `kosmo/owner-answers/owner-answers-kosmo-20261223T1022Z.json`（SHA-256 `f7457c8990964146221d11cc1e423f8a742cf773447b0116249045108d8eef70`）第 1 题。
  - 任务行 `kosmo/0.3/F00/T01`（[0.3 计划](../../plans/kosmo-0.3.md)）与 [开工记录](../../progress/history/kosmo/2026-12-23-f00-t01-start.md)。
  - 核对报告、原型与样张在项目组工件目录 `artifacts/kosmo/0.3-f00-t01/`，不入库。
- 关系：
  - 只增修订 [ADR-0043](0043-kosmo-edit-structure-versions-jobs-events.md) 六处：决策 9 的一句“槽中已有的结果在区域版本或最近一次提交改变之后显示为旧版本”加一个例外（决策 38 第 1 条），决策 10 第 2、3 点与决策 15–17（决策 26、29）。[ADR-0044](0044-kosmo-host-stub-single-worker.md) 决策 1 改写的决策 11 第 4 点里“排队中的作业直接终于 cancelled”，随决策 10 第 2 点加同一个例外。两份正文都不改，页首“后续变更”随本 PR 加注记；其余各条只细化。
  - 补充 [ADR-0045](0045-kosmo-framework-rendering-determinism.md) 的 L6 与 L7，并修订它决策 39 第 2 点的一句“版面不读轮廓”：文字的版面仍不读轮廓，只有数学排版读字形的墨迹盒（决策 24）。正文不改，页首随本 PR 加注记。同一决策第 1 点的“CFF 轮廓转入时量化一次”不变，只是所锁字体库给出的坐标已在 1/64 像素的网格上，这一次不改变任何值（决策 10）。它的决策 41 写“不预定 0.3 的数学字体”，字体集只收 TrueType 是代码与 kosmo 文档的现状，不是那份 ADR 的决定。
  - 落实 [ADR-0033](0033-kosmo-long-term-plan.md) 决策 31；复核 [ADR-0090](0090-kosmo-display-framework-02-supplement.md) 决策 8 一次（决策 12）。
- 基线：koine@`33f6fe7c7`；kosmo@`611f599`（`v0.2.0`）；kalyx 标签 `v0.2.0` 与 main（kalyx@`08e233b`）。kalyx 对五个问题的答复（基线 kalyx@`41e30dca3`）在项目组工件目录 `artifacts/kalyx/0.3-line/consults-20261223/kosmo-reply.md`。取自 kalyx main 的事实都还没有发布，由 `kosmo/0.3/F07/T00` D2 按 `v0.3.0` 标签重核；与标签不同时先按标签改判据，再写代码。
- 公开性：本 ADR 在私有的 koine 仓库中。写进 kosmo 的规则用英文，不带编号与私有仓库名。

## 背景

1. 0.2 的公式是一行字符。0.3 要在屏幕上键入分式、上标、根式、绝对值与分段函数，把结果画成二维，同时给出精确值与近似值，并让变量与函数在一页中保留下来。后面二十多个任务都用这里定的接口。
2. ADR-0043 已经把二维的位置留好：块与模板交替、呈现树、五类版面查询、三种版本。缺的是具体的模板、按键规则、排版规则、字体、近似与会话。
3. 开工核对查到五件与计划原来设想不同的事实：
   - kalyx 缺省的 `max_work` 是 100,000。`sin(1)` 算 6 位要 47,362，算 12 位要 103,222；`-1+i` 的极坐标算 6 位就要 206,640。照缺省值，算到 12 位的 `sin`、`log` 与多数复数都会显示“达到上限”。
   - kalyx 会话中的定义在写输出行之前就已提交，晚到的取消不能撤回它。
   - 会话只接受版本等于当前版本的请求，也没有撤销、快照或事务；函数按值捕获它用到的变量。
   - 所锁字体库给出的 CFF 轮廓坐标已经是 1/64 像素的整数倍。kosmo 文档写的“CFF 轮廓要舍入一次”现在就是错的。
   - kosmo 现在以单个作业标识认“最近一次提交”，同时提交精确与近似两个作业时，先受理的一个会被判为“已被取代”。
4. 用语：**提交组**是一次求值交出的 1 或 2 个作业；**补算**是条目已有结果之后再为它求一次近似；**条目**是历史中一个提交组的记录；**上下文**是一页中已定义的变量与函数，**镜像**是 kosmo 一侧保存的它们的名字与文字。

## 决策

### 引擎与排版（D1）

1. **排版引擎自己写（设计定）。** 新 crate `kosmo-math-layout`（目录 `framework/math-layout`，F0 层，同层依赖只列 `kosmo-math-model`，标 `deterministic`），只依赖 `kosmo-math-model` 与框架的基础 crate，外部包 0 个，坐标是 26.6 定点整数。它与 `kosmo-text` 互不依赖，两者由 `kosmo-math-controls` 接起来（决策 24）。

   | | 自己写 | `formel` 0.5.1 | 依据（K 是 kosmo@`611f599`，F 是 `formel` 0.5.1 的发布包） |
   | --- | --- | --- | --- |
   | 坐标 | `Fx`，`i32`，1/64 像素 | 全程 `f32` | K:`display/types/src/geometry.rs:29`；F:`src/host/geometry.rs:8-54`、`src/typesetting/engine/lbox.rs:8-90` |
   | 外部依赖 | 新增 0 个；MATH 表由已锁的 `read-fonts` 0.46.0 读 | 锁文件多 7 个包，放行表 87 项变 94 项 | K:`framework/Cargo.lock`、`framework/allowlist.toml`；F:`Cargo.toml` |
   | 对已锁字体库 | 不变 | `harfrust` 与 `read-fonts` 各出现两个版本，`std` 关不掉，与 ADR-0045 决策 45 冲突 | K:`framework/Cargo.lock:209`、`:756`；F:`Cargo.toml` |
   | 接口稳定性 | 由 kosmo 定 | 36 天 12 个版本，11 次升级有 7 次改了公开接口；0.5.1 还改了分式的排法 | 逐版比较公开项，工件目录 `research/engine/work/api-diff.txt` |
   | 版面查询、上限、增量重排 | 照 ADR-0043 决策 7 做 | 五类查询都没有；宿主给的树没有深度与节点上限；每次整棵重排 | F:`src/host/output.rs`、`src/typesetting/engine/mod.rs:30-38` |
   | 工作量（估计） | 3,000–5,000 行 | 适配层 1,650–2,800 行，其中没有增量重排 | 工件目录 `research/engine/report.md` 第 5、7 节 |

   唯一的原型在工件目录 `prototype/`：用 kosmo 自己的光栅器排出 `(1/2)^x`、`x^(2^2)`、两层分式等 7 个公式，样张见决策 9。它与规则表有两处小差别：n 次根的次数基线就近取整，定界符的目标高在 26.6 里算；最多差 1 像素，不影响选字体。规则以规则表为准。

2. **14 处规则差别各取一种（设计定）。** 逐条的取法与理由在 [f00-t01-rules.tsv](../../progress/data/kosmo-0.3/f00-t01-rules.tsv) 的 `choice` 与 `reason` 两列，14 行，未定 0 行。规则名就是 kosmo 文档与测试用的名字。概要：
   - 取 MathML Core：`operator_spacing` 的数值，`math_style` 的三个属性（深度封顶 2）。
   - 取 TeX：`script_operator_spacing`、`row_edge_spacing`、`delimiter_size` 的高度、`large_operator_axis`、`radical_excess`。
   - 取 OpenType：`superscript_shift`（条件与 TeX 同）、`script_horizontal_fit`、`accent_placement`、`script_glyph_alternates`。
   - 自定：`minus_form` 由呈现树显式写明，不按位置推断；`missing_font_constants` 不设缺省表；`line_breaking` 在最外层的关系号、加减号、乘号之前断开，每行取放得下的最后一个断点。
   - 14 处中 11 处由排版引擎（`kosmo/0.3/F02/T02`）实现，`line_breaking` 由 `kosmo/0.3/F06/T01` 实现，`large_operator_axis` 与 `accent_placement` 0.3 不画，只定规则、不写代码。
   - 斜体修正只加一次。一行里，除末项外，每一项之后加上它的斜体修正；末项的不加进宽，只作属性带出。上标把底末字形的加在指数之前，把指数末项的加进总宽；分式、根式、表格单元与公式的根也把内容末项的加进宽。照 Core 的字面会加两次。

3. **分式与两段的分段函数（设计定）。** s 是所用字号；`a` 是数学轴高，`t` 是分数线粗；`fx` 见决策 4。
   - 分子上移 = max(ShiftUp, a + t/2 + GapMin + 分子墨迹 descent)；分母下移 = max(ShiftDown, t/2 + GapMin + 分母墨迹 ascent − a)。样式为 normal 时取四个 DisplayStyle 常数，为 compact 时取另外四个。
   - 分数线从 a − t/2 到 a + t/2，宽取分子分母中较宽的，两者各自居中；线两侧各留 0.12 em，即 fx(3, s, 25)。
   - 分段函数两列左对齐，左列是值，右列是条件，最后一行的条件写 `otherwise`；列距 1 em，即 s；`{` 与表之间 3/18 em，即 fx(3, s, 18)。相邻两行基线的距离 = 上一行 descent + 1 ex + 下一行 ascent，向上取整像素；1 ex 是数学字体 `OS/2` 表的 `sxHeight`，照决策 4 换算。整张表以数学轴居中，右边没有定界符。条件列表用同样的行距，左边没有定界符。

4. **设计单位换成 26.6 只有一个式子（设计定）。** d 是设计单位，s 是字号（1/64 像素），u 是每 em 的单位数：

   `fx(d, s, u) = floor((2·d·s + u) / (2·u))`

   中间值用 `i64`，除法用 `div_euclid`，平局向正无穷，与 kosmo 现有的坐标舍入规则相同。例：fx(530, 1024, 1000) = 543（542.72）；平局 fx(1, 500, 1000) = 1（0.5）；负数的平局 fx(−1, 500, 1000) = 0（−0.5）。d 在 `i16` 之内、s 不超过 256 像素时不会溢出；装不进 `Fx` 时返回 `None`。以 em 的分数写的量用同一个式子，u 换成分母。
   - 同一字号的几个设计单位量先加再换一次；含 t/2 的，分子分母同乘 2。这样分数线与减号走同一个算式。
   - 在 y 向上的坐标里换算，最后一次取负成屏幕坐标。
   - 光栅器把字形的基线取到整像素，矩形不取整。所以分子、分母、上标、次数与根号钩的基线位移向上取整像素，定界符与表格的居中位移就近取整像素，公式的原点在绘制前取整像素。
   - 盒与盒相加时饱和到布局坐标上限（2^18 像素），不 panic；超过上限的盒由布局压到上限并裁掉。

5. **伸缩件的拼接（设计定）。** 不用 Core 5.3.1 的有效条件：它要求每个部件两端的连接段都不短于最小重叠，而端帽的外侧按 OpenType 应当写 0，照字面 20 个“字体 × 字形”里 19 个无效。kosmo 只看真正相接的两侧，全部用设计单位的整数算：

   ```text
   部件 p = (start, end, adv, ext)；omin = minConnectorOverlap；T = ceil(目标高 · u / s)
   cap(p,q) = min(p.end, q.start, p.adv, q.adv)     lo(p,q) = min(omin, cap(p,q))
   B  = 各延伸段 (adv − lo(p,p)) 之和
   A0 = 去掉延伸段后的 adv 之和 − 相邻 lo 之和       A1 = 每个部件各一次的 adv 之和 − 相邻 lo 之和
   r  = 0，若有非延伸段且 T ≤ A0；否则 1，若 T ≤ A1；否则 1 + ceil((T − A1)/B)
   rcap = floor((段数上限 − 非延伸段数)/延伸段数)；r > rcap 时 r = rcap，并记 short
   N  = 展开后的部件总数；S0 = 展开后的 adv 之和；o = max(omin, floor((S0 − T)/(N − 1)))，N = 1 时 o = 0
   第 k 个接头重叠 o_k = min(o, cap_k)；y_0 = 0；y_{k+1} = y_k + adv_k − o_k；总高 H = 末件的 y + adv
   ```

   - 有效条件只有一条：有延伸段、每个 adv > 0、B > 0、rcap ≥ 1。不满足时用最大的变体，没有变体用基本字形。
   - **摆放：对齐的是墨迹的底，不是基线。** y_k 是第 k 件墨迹底边离整条底边的高度，所以第 k 件的基线在 fx(y_k, s, u) − 这一件的墨迹底（26.6，墨迹底在基线以下时为负）。整条的宽 = fx(各件步进宽的最大值, s, u)，ascent = fx(H, s, u)，descent = 0；之后照 `delimiter_size` 或 `radical_excess` 放到位。
   - **连接段短于最小重叠（含长度为 0）时照拼**，那个接头重叠 cap，可以是 0。段数上限的数值由 `kosmo/0.3/F02/T02` 的开工记录定，原型取 1,024；`short` 时若不比最大变体长，用最大变体。
   - 绘制：相邻两件在重叠区的中线处裁开（直线与曲线都在这个高度切断，曲线按参数二分），各件合成一条路径，填一次。只合成不裁开，重叠处的抗锯齿边缘会被算两次，竖笔上出现深点；逐件走字形命令，每件的基线各自取整像素，12 像素字号下最多露出 0.53 像素的缝。原型对四款候选字体验证过裁开的做法。
   - 手算小例。A = (0,100,400)、(100,100,300,延伸)、(100,0,400)，omin = 20，此时 A0 = 780、A1 = 1060、B = 280：

     | 输入 | r | o | 总高 |
     | --- | --- | --- | --- |
     | A，T = 1500 | 3 | 50 | 1500；各件的 y 为 0、350、600、850、1100 |
     | A，T = 700 | 0 | 100 | 700 |
     | A，T = 0 | 0 | 800，接头实取 100 | 700 |
     | A，T = 1,000,000，段数上限改为 8 | 6 | 20 | 2460，short |
     | (0,0,500)、(0,0,200,延伸)、(0,0,500)，omin = 50，T = 1500 | 3 | 50，接头实取 0 | 1600 |
     | (0,80,300)、(120,120,200,延伸)、(80,80,500)、(120,120,200,延伸)、(80,0,300)，omin = 40，T = 2000 | 4 | 70 | 2000 |
     | 只有一个延伸段 (50,50,300,延伸)，omin = 20，T = 250 | 1 | 0（N = 1） | 300 |

6. **运算符表自己写（设计定）。** [f00-t01-operators.tsv](../../progress/data/kosmo-0.3/f00-t01-operators.tsv)，25 行：画出来的 23 行，不画的 2 行（函数应用与省略乘号）。不取 Core 的词典（725 项，要带 W3C 的声明）与 Unicode 的 `MathClass.txt`（只有类别，没有间距）。数值与 Core 逐行对过，只有 `⋯` 不同：它代替省掉的项，按普通原子取 0。表里没有的字符按普通原子排，间距 0；编辑中还没有成为模板的 `/`、`^` 与函数名后的括号就是这样画的。

7. **为好看而改写句法的清单（设计定）。** 只有下表，表外的一律不改。它只用于由一行文字生成的树：结果的显示文字，与终端里键入的一行。

   | 改写 | 做不做 | 理由或界限 |
   | --- | --- | --- |
   | `a/b` 画成分式，去掉恰好包住整个分子或分母的一层括号 | 做 | 分数线已经分组；原点仍含那层括号 |
   | `a^b` 画成上标，去掉恰好包住整个指数的一层括号 | 做 | 同上 |
   | `sqrt`、`rootn`、`abs`、`piecewise` 画成根式、竖线与分段表 | 做 | 函数到外形的映射只有这四个加 `/` 与 `^` |
   | 换字符：`*` → ⋅，`-` → −，`==` → `=`，`!=` → ≠，`<=` → ≤，`>=` → ≥，`pi` → π | 做 | 一个记号换一个记号，不改结构 |
   | `and(c, d, …)`、`or(c, d, …)`、`not(c)` 画成 c ∧ d、c ∨ d、¬c | 做 | 条件只有调用写法，画出来是通常的写法。`and`、`or` 的操作数本身是 `and` 或 `or` 时加呈现括号，`not` 的操作数是比较、`and` 或 `or` 时也加：`and(or(a == 0, b == 0), c == 0)` 画成 (a = 0 ∨ b = 0) ∧ c = 0。整行的原点是那次调用，每个 ∧、∨ 的原点是它那里的逗号，¬ 的原点是名字 `not` |
   | 单字母的名字、π 与 i 用数学斜体，两个字母以上的名字用直体 | 做 | 只换字形 |
   | 省略乘号，`2*x` 写成 `2x` | 不做 | kosmo 把键入的 `2x` 判为缺运算符。结果里省掉，用户照着键入就会被拒 |
   | 负指数写成分母，`x^(-1)` 写成 `1/x` | 不做 | 屏上的结构会与复制出的文字、kalyx 报错的位置对不上 |
   | `x^(1/2)` 写成 `√x`；`exp(x)` 写成 `e^x` | 不做 | 同上 |
   | 重排各项、把 `a + (-1)*b` 写成 `a − b`、去掉其他多余的括号 | 不做 | 那是引擎的化简，不是呈现 |

   - **编辑一侧不改写句法。** 二维只来自模板；键入的括号照样画出，槽里的 `(2*a)` 带着括号；字符 `/`、`^` 与 `sqrt(` 照字符画。一个字符对一个字形，只换 `*` → ⋅ 与 `-` → −；`<=`、`==`、`pi`、`and` 一类多字符的换写不做，否则两个字符之间的光标没有地方放。单字母名字的斜体照表。
   - **变换自己加的记号只有三种**：分段表的 `{`、最后一行的 `otherwise`、呈现括号（上标的底外面，决策 16；连接词的操作数外面，上表）。它们在线性文字里没有对应的一段，原点见决策 24。`otherwise` 与函数名一样是数学写法的一部分，固定用英文，不随界面语言变。

### 数学字体（D2、L7）

8. **四款候选的机械准则（规则推出）。** 准则 1 的分母是 [f00-t01-codepoints.tsv](../../progress/data/kosmo-0.3/f00-t01-codepoints.tsv) 的 162 个码位，随本 ADR 冻结。

   | 字体 | 轮廓，字节 | 1 缺字 | 2 MATH 表 | 3 拼到 40 与 200 像素 | 4 许可，保留名 |
   | --- | --- | --- | --- | --- | --- |
   | Fira Math 0.3.4 | CFF，179,840 | 0 | 56 个常数、变体与拼装都有；没有上标紧排，几乎没有小字号字形 | 过 | OFL-1.1，没有 |
   | Lete Sans Math 0.63 | CFF，484,476 | 0 | 都有 | 过 | OFL-1.1，“Lato” |
   | STIX Two Math 2.13 | TrueType，1,518,116（另有 CFF，838,652） | 0 | 都有 | 过 | OFL-1.1，“TM Math” |
   | Noto Sans Math 3.000 | TrueType，1,015,684（另有 CFF，498,408） | 0 | 都有；没有上标紧排 | 竖线要决策 5 的“零长照拼”才过 | OFL-1.1，没有 |

   准则 3 测了左右圆括号、左右花括号、竖线与根号，12 与 24 像素两种字号。覆盖率附表，只作参考：krino 还没有自己的符号清单，暂用上游 Lean 缩写表的 1,276 个码位，这不是 krino 的要求；四款依次有 699、872、1,084、898 个，加上 Fira Sans 回退是 763、1,021、1,102、1,076 个，分块的数在工件目录 `research/fonts/coverage-reference.tsv`。

   筛去 Noto Sans Math：小字号比例是 60% 与 50%，12 像素正文的上标只有 7.2 像素；小字号专用字形明显偏粗，与正文不成一套；竖线的接头长度为 0，上游承认是缺陷而没有发布修正。其余三款各自单独成一个组合，不配随包的回退字体，因为 162 个码位都不缺。

9. **数学字体用 Fira Math 0.3.4（负责人已定，OD-U141）。** 负责人看的样张在工件目录 `specimen/`，三款并排，12、16、24 像素各一张。样张没有计入 8 像素的下限（决策 31），所以 12 像素一档的二级上标在样张里是 6.96 像素，实际是 8 像素。
   - 理由：它与界面字体 Fira Sans 是同一套设计，x 高、大写高与竖笔粗细相同；文件最小；没有保留名。
   - 代价：减号短而略粗，墨迹宽 0.376 em，Lete 是 0.557，STIX 是 0.596。它与自己的加号、等号同宽，也与界面字体现有的减号同宽。字体里没有替换字形；短破折号长 0.456 em，但不在数学轴上，也不与加号同宽，所以不拿它代替，也不另画横线。另外，2020 年之后没有新版；⋮、∖、⊢、⊨、⊤、⊥ 等 0.3 用不到的符号它没有。
   - 字体文件是上游发布附件，逐字节不改；许可文件取自标签 `v0.3.4`，存名统一为 `OFL.txt`，内容不改。

10. **字体集收两种轮廓（规则推出，随决策 9）。** `FontSet` 收 TrueType（`glyf` 与 `loca`）与 CFF（`CFF ` 表）；CFF2、只有位图的字体与字体集合照旧拒绝。
    - 所锁的 skrifa 0.49.0 不开提示时，CFF 坐标在 `read-fonts@0.46.0:src/ps/charstring.rs:1619` 的 `TransformSink::transform` 里先乘比例成 26.6 整数，再左移 10 位放进 16.16，所以交出来的都是 1/64 像素的整数倍，进 26.6 不再舍入。实测一致：四款各自的 CFF 文件，60 个尺寸，43,388,726 个坐标，例外 0 个。
    - 错误名 `NotTrueType` 改为 `UnsupportedOutlines`，适用范围照旧：不是字体文件、是字体集合、没有所收的轮廓、不能登记成恰好一款字体。文字是 “the bytes of font {} are not one font with TrueType or CFF outlines”。新增 `NoMathTable`，用于数学字体没有 MATH 表、表读不出，或 `OS/2` 表没有 `sxHeight`。

11. **回退次序与缺字写死（设计定）。** 公式里的字符先找数学字体，再找已随包的 Fira Sans，都没有时画数学字体的 `.notdef`。不查系统字体，次序不随载入先后变化。伸缩字形、常数与间距只取自数学字体。界面文字的两款字体不变，不参与回退。缺字由字形自己带标记，由用它的一方计数（决策 24 的 `missing_glyphs`）；字体集不计数，否则次数会随重排变。`kosmo/0.3/F02/T01` D4 的“画固定的缺字形并计数”照此读：测试数带标记的字形。

    ```rust
    // kosmo-text
    impl FontSet {
        pub fn new(sans: &[u8], mono: &[u8], math: &[u8]) -> Result<FontSet, FontSetError>;
        pub fn math(&mut self) -> MathFont<'_>;
    }
    pub enum FontSetError { UnsupportedOutlines(FontId), NoMathTable(FontId), SameFamily }

    /// The math font, with the fallback to the sans font. Values are in design units except where `Fx` is written.
    impl MathFont<'_> {
        pub fn constants(&self) -> &MathConstants;                       // all 56 values of the MATH table
        pub fn x_height(&self) -> i32;                                   // `sxHeight` of the OS/2 table
        pub fn glyph(&self, c: char, level: u8) -> FontGlyph;            // the font, the glyph and whether it is missing
        pub fn units_per_em(&self, font: FontId) -> u16;
        pub fn advance(&self, glyph: FontGlyph) -> i32;
        pub fn italics_correction(&self, glyph: FontGlyph) -> i32;
        pub fn kern(&self, glyph: FontGlyph, corner: Corner, height: i32) -> i32;
        pub fn variants(&self, glyph: FontGlyph) -> &[GlyphVariant];
        pub fn assembly(&self, glyph: FontGlyph) -> &[GlyphPart];
        pub fn min_connector_overlap(&self) -> i32;
        pub fn ink(&mut self, glyph: FontGlyph, size: Fx) -> Rect;       // the bounds of the outline, may be cached
        pub fn assembly_path(&mut self, pieces: &[GlyphPiece], size: Fx) -> Path; // each piece cut at its two heights
    }
    ```

    `level` 是脚本级 0、1、2，规则 `script_glyph_alternates` 在这里做。`assembly_path` 的结果交给显示列表现有的 `FillPath`。它要用字体集，所以在度量时就算好，绘制时不再调用（决策 24）。

12. **ADR-0090 决策 8 的复核（规则推出）。** 结论不变。Fira Math 没有保留名，原文件随包、不改字节，决策 8 与 ADR-0033 的 B21 原样适用。以后换成带保留名的字体时：保留名只约束改动过的版本，原文件随包、继续用原名是合规的，但不得子集化、转格式或改表。运行时在内存里缓存的字形掩码不分发，不属于决策 8 所说的可复用位图字形集。

### 编辑结构（D3、L1）

13. **模板表（槽位数为任务行已定，次序为设计定）。** 0.3 有 6 种模板，没有下标输入模板，矩阵留给以后。

    | 模板 | 槽位（参数次序，也是存放次序） | 阅读次序 | 线性写法 |
    | --- | --- | --- | --- |
    | 分式 `Fraction` | 分子、分母 | 同左 | `(分子)/(分母)` |
    | 上标 `Superscript` | 指数 | 指数 | `(底)^(指数)` |
    | 平方根 `SquareRoot` | 被开方 | 被开方 | `sqrt(被开方)` |
    | n 次根 `NthRoot` | 被开方、次数 | 次数、被开方 | `rootn(被开方, 次数)` |
    | 绝对值 `Absolute` | 内容 | 内容 | `abs(内容)` |
    | 分段 `Piecewise` | 条件、值、否则 | 值、条件、否则 | `piecewise(条件, 值, 否则)` |

    - 左右键走阅读次序；插入模板之后光标进第一个空的参数槽位，包住选区时选中的内容进第一个参数槽位。
    - **线性写法里的括号只有两处判法。** 从里向外，把槽位写成字符以后再判：(1) 写成字符的内容不是决策 15 的“一个操作数”时，在它外面写括号；指数的内容带上标时也写；带函数名的四种模板不写，函数自己的括号已经够。(2) 整个模板写出来以后，读回的运算树与原来不同，就在整段外面写括号；怎样比较，以及左边紧邻名字时的例外，见决策 19。例：`2*` 后面的 1/3 写成 `2*(1/3)`；分子是 `a*b` 写成 `(a*b)/c`；底是 1/2 写成 `(1/2)^x`；分母是 1/2 写成 `1/(1/2)`，因为写成字符的 `1/2` 是除法，不是一个操作数；指数是 x² 写成 `x^(x^2)`；分母是 `sqrt(x)` 写成 `1/sqrt(x)`。
    - 上标的底不是槽位，照 ADR-0043 决策 6 由解析得出。

14. **产品代码里只有一个解析器（任务行已定）。** `kosmo-math-model` 的解析器读一个块的子项，连同其中模板的各个槽位，给出一棵运算树；完成性、空位、上标的底、片段要不要加括号、呈现树与转换都读这棵树，不再各自切分。结果的显示文字用同一个解析器。kalyx 自己的解析器属于引擎，不算在内。例：`2*(x+` 的树是乘号，左边是数 2，右边是没有闭合的括号，括号里是加号，左边是名字 x，右边是 `Missing`；完成性是未完成。

    ```rust
    // kosmo-math-model
    pub fn parse(items: &Items<'_>, start: Start) -> OperationTree;
    /// The start symbol: the input line and the operands, a condition, `x = 2`, and the results with a grammar of their own.
    #[non_exhaustive]
    pub enum Start { Input, Condition, Binding, RealSet, NumberField, FieldElement }
    impl OperationTree {
        pub fn root(&self) -> OpId;
        pub fn kind(&self, node: OpId) -> OpKind;
        pub fn name(&self, node: OpId) -> Option<&str>;                  // of a `Name`, a `Call` and a `Binding`
        pub fn children(&self, node: OpId) -> &[OpId];                   // in the order of the arguments
        pub fn origin(&self, node: OpId) -> Origin;
        pub fn completeness(&self) -> Completeness;                      // of the whole tree, slots included
    }
    #[non_exhaustive]
    pub enum OpKind {
        Number, Name,
        Call,                                                            // a name and its arguments; also `and`, `or`, `not`
        Negate,
        Binary(BinaryOp),                                                // Add, Subtract, Multiply, Divide, Power
        Relation(RelationOp),                                            // the six comparisons
        Binding,                                                         // `x = 2`: the name, and the value as the only child
        Group, Template(TemplateKind), Missing, Invalid,
    }
    pub enum Origin { Template(NodeId), Fragment(Fragment), Frame }      // `Frame`: no source, as decision 24 says
    ```

    - 逐个参数的区间就是各子节点的 `origin`。条件的连接词照 kalyx 是调用，参数个数不限：`and(x > 0, y > 0, z > 0)` 是名字为 `and`、有三个子节点的 `Call`；`true` 与 `false` 是 `Name`。`substitute(u, x = 2)` 是有两个子节点的 `Call`，第二个是名字为 `x`、子节点为数 2 的 `Binding`。
    - 模板的槽位与调用的参数各用自己的起始符号：分段的条件槽、`piecewise` 的第一个参数与三个连接词的参数是 `Condition`，`substitute` 从第二个参数起是 `Binding`，其余是 `Input`。所以条件写在值的位置会在那里报错。角色为 `binding` 的操作数整个用 `Binding` 读。页中的赋值与 `fn` 定义用什么起始符号，由 `kosmo/0.3/F07/T02` 加。结果中 `term`、`function-value`、`real-algebraic`、`complex-algebraic` 用 `Input`，另外三种能读回的各用同名的起始符号。
    - 没有写完或写错的式子也给出树。缺操作数是没有子节点的 `Missing`；缺运算符（`2x`、`2(x+1)`、相邻的模板）是有两个子节点的 `Missing`，左右各是一个操作数；读不进去的字符各是一个 `Invalid` 叶子，不影响两侧的内容。

15. **键入 `/`（设计定）。** 收进光标左边紧邻的一个操作数作分子，光标到分母，一次撤销退回原状。“一个操作数”是数、名字、一对括号、一次调用或一个模板，连同它的上标；不含一元负号。恰好包住整个操作数的一层括号去掉；它与光标之间的空格删去。左边没有操作数时两个槽位都空，光标在分子。有选区时选中的内容作分子。

    | 键入 | 得到 |
    | --- | --- |
    | `x+1/` | x + 1/□ |
    | `(x+1)/` | (x+1)/□，分子里没有括号 |
    | `2x/` | 2 与 x/□ 相邻，仍缺运算符 |
    | `-x/` | −(x/□) |
    | `x^2`、右键、`/` | (x²)/□ |
    | 行首 `/` | □/□，光标在分子 |

16. **键入 `^`（设计定）。** 在前面的操作数后插入上标，光标进指数。底是同一块中前面的那个操作数；没有时底是空位。选中的内容不是一个操作数时先加可见的括号：选中 `x+1` 得 (x+1)^□。
    - 底是分式、分段表或本身带上标时，呈现给底加一对括号，编辑结构里没有这对字符。例：`1/2`、右键、`^x` 画成 (1/2)^x，不会被读成 1/(2^x)；`x^a`、右键、`^b` 画成 (x^a)^b，不会被读成 x^(a^b)。底是根式、绝对值、调用、数或名字时不加，它们自己已经分清。

17. **怎样离开槽位（设计定）。** 离开靠光标移动：右键到槽尾后进入阅读次序的下一个槽位，没有下一个就到模板之后；左键对称；上下键按几何位置（决策 21）；行首、行尾到根块两端。键入运算符不会自动离开；只有收尾的 `)` 与 `,` 会，见下。
    - `1/2+1/3` 不按右键：`1/2` 之后的 `+1` 与 `/3` 都留在第一个分母里，得 1/(2 + 1/3) = 3/7。
    - `1/2`、右键、`+1/3`：得 1/2 + 1/3 = 5/6。
    - 粘贴整行 `1/2+1/3`、终端里键入同一行：按线性文法读，得 5/6。
    - 收尾的 `)` 与 `,`：光标在槽尾，槽位里又没有未配对的左括号时，这两个字符留在槽位里必然无效，所以从里向外逐层找第一个能接住它的地方。
      - 这一层是根式、绝对值或分段：`)` 使光标到模板之后，`,` 使光标到参数次序的下一个槽位。都不插入字符，只算光标移动，不加撤销步，不改源版本。
      - 这一层是分式或上标，而它外面那一块里、模板左边有未配对的左括号：光标到模板之后，再插入这个字符。
      - 否则再往外一层，条件是模板正在那一层槽位的末尾。一直找不到，或 `,` 没有下一个槽位时，照常插在原处，由解析判为无效。
      - 例，都是逐键键入、不按右键：`(1/2)^x` 得 (1/2)^x；`sqrt(b^2)` 得 √(b²)，光标在根号之后；`rootn(x/2, 3)` 得被开方 x/2、次数 3；`1/2)` 得分母 `2)`，无效；`(1/)` 得 (1/□)，分母仍是空位，提交时光标回到那里。

18. **函数名加左括号成为模板（任务行已定，细节为设计定）。** 光标左边紧邻的名字恰是 `sqrt`、`rootn`、`abs` 或 `piecewise`，且刚键入了 `(`，就换成模板，光标进第一个参数槽位。这是两步：先插入 `(`，再换成模板；撤销一次留下键入的 `sqrt(`。撤销之后不会自己再变，照字符写完的 `sqrt(4)` 仍能提交。光标右边已有的内容不吸收。名字更长（`absx(`）或不在这四个之内时不变。粘贴与复用走“读成模板”的入口，不走这条。

19. **删除与拆除（设计定）。** 内容从不因为拆除而并在一起：1/2 不会变成 12。
    - 模板之后退格：光标进阅读次序最后一个槽位的末尾，不改内容。模板之前按 Delete：进第一个槽位的开头。
    - 槽首退格与槽尾 Delete 相同，按有内容的槽位数分三种：
      - 全空：删去模板。
      - 恰有一个槽位有内容，而且不是上标，也不是分段的条件槽：拆去模板，内容回到外层块。
      - 其余，包括任何有内容的上标，与只填了条件的分段：换成决策 13 的线性写法的字符，上标写成 `^` 与指数，底照旧在它前面。分段里空着的槽位什么也不写，逗号照写：`piecewise(x > 0, , -x)`。
    - **放回去的内容不改变意思。** 换成字符的那一段（上标连它的底）放回以后，运算树要与原来的相同，只是第二种里模板节点换成了它的内容；不同就在这一段外面加一对可见的括号。比较时不比原点、不计括号，分式等同除号，上标等同乘方，四种函数模板等同同名的调用，空槽位等同缺操作数。

      | 原来 | 做法 | 得到 |
      | --- | --- | --- |
      | 1/2，单独一个 | 分母开头退格 | 字符 `1/2`；再退格一次才得 `12` |
      | `2` 后面接 √3 | 根号里开头退格 | `2(3)`，不是 `23` |
      | `2` 后面接 1/3 | 分母开头退格 | `2(1/3)`，不是 `21/3` |
      | (1/2)^x，底是分式 | 分母开头退格 | `(1/2)` 后面接上标 x |
      | `y-` 后面接 √(x+1) | 根号里开头退格 | `y-(x+1)` |
      | 分段只填了条件 x > 0 | 条件开头退格 | 字符 `piecewise(x > 0, , )` |
      | `x` 后面接 √3 | 根号里开头退格 | `x(3)`，读成调用，见下面的例外 |
      | 1/□ | 空分母里退格 | `1`，光标在它后面 |
      | x² | 指数开头退格 | 字符 `x^2`，光标在 `^` 之后 |

    - **例外只有一种：左边紧邻一个名字。** 名字后面接括号读成调用，所以加不加括号都可能与原来不同。这只出现在名字与模板之间本来就缺运算符的式子里，它原来也不能提交；照加括号，结果在屏幕上看得见，撤销一次就回去。
    - 里层的模板原样保留，连同它们的标识：√(1/2) 拆去根号，得到的仍是分式 1/2。
    - 光标停在原来那个槽位的内容的同一端，在为它加的括号以内；原来的槽位是空的时，照阅读次序停在留下的内容之前或之后。
    - 要变成字符的槽位里有不配对的括号时，这次拆除被拒，提示先补齐或删去那个括号：ADR-0043 决策 6 说这样的槽位没有线性文字。
    - 上标的底不算槽位：指数为空时退格删去上标，底不动。
    - 被拒的编辑不改结构、光标与版本。

20. **跨块的选区扩大到外层（设计定）。** 选区照旧是同一块里的锚点与活动端。活动端要离开槽位时，选区换到外层块，恰好盖住整个模板，锚点在来的那一侧；同方向再按就继续扩大，反方向在外层块里缩小，不回到槽位里。例：光标在 1/2 的分母末尾，按一次扩选右得到选中整个分式；接着按扩选左得到空选区，光标在分式之前。
    - 上标离了底没有意思，所以选区碰到上标时连它的底一起盖住，必要时锚点移到底之前。例：光标在 x² 的指数末尾，扩选右得到选中 x²；光标在 `12` 与它的上标之间，扩选右也选中整个 12²。底是空位时只盖住上标。

21. **上下键先移动，到边界才翻历史（任务行已定）。** 公式先问引擎的几何移动：分子到分母、底到指数一类。连续按上下键时横坐标不变，按别的键后清掉。引擎答“出界”时公式控件返回未处理，计算器把这个键用作历史的上下键，在 0.3 是滚动或选条目，不是把旧式子取回行里。例：式子只有 1/2，光标在分子，按下键到分母；再按一次下键，式子与光标不变，历史收到这个键。
    - 几何移动读上一次布局的盒。本轮在这个键之前已经产生过消息（式子可能已经变了，盒还是旧的），或者这个控件还没有布局过时，`Context::measured` 返回 `None`；控件随即调用 `defer`，这个键与它之后的键推迟到下一轮（决策 30）。所以一次按键不会丢，也不会按过时的位置移动。推迟过的键在下一轮排在最前面，仍要推迟时，说明控件一直没有布局：不再推迟，按公式没有处理它继续，后面的键不会卡住。

22. **撤销恢复原来的标识（设计定）。** 每个结构操作恰一步。撤销放回的是整份快照，块与模板带原来的 `NodeId`，光标与选区同时放回；标识计数器不倒退，源版本照旧加 1。“从不复用”说的是分配：新建的节点永远得到新号。
    - 例一：插入分式得到标识 5–7，撤销，重做；回来的仍是 5–7。
    - 例二：插入分式得到 5–7，撤销，再插入一个分式得到 8–10。这一步照撤销栈现有的规则清空了重做，所以 5–7 不会再回来，也不会再分配。

23. **深度合计 64（任务行已定）。** 一个位置的深度 = 包着它的模板数 + 沿途各块里包着它的括号与一元负号数，上限 64。超过的编辑被拒，不改任何东西，并给出提示。64 层恰好通过，65 层被拒。粘贴与“读成模板”用同一上限。kalyx 自己的 `max_depth` 仍由它判。

24. **呈现树的节点种类（设计定）。** 0.3 有 17 种；以后只增。MathML Core 的元素集里没有列在下表的，0.3 没有对应的节点。

    | 组 | 种类 |
    | --- | --- |
    | 记号 | `Number`、`Identifier`、`Operator`（带 prefix、infix、postfix 与是否伸缩）、`Text` |
    | 结构 | `Row`、`Fraction`、`SquareRoot`、`NthRoot`、`Superscript`、`Subscript`、`SubSuperscript`、`Table`（带行数与列数） |
    | kosmo 自有 | `Hole`、`Ellipsis`、`ConditionList`、`Badge`、`ErrorMark` |

    - `Subscript` 与 `SubSuperscript` 只由引擎的单元测试用，0.3 的变换不产生它们。绝对值、括号与分段用 `Row`、伸缩的 `Operator` 与 `Table` 组成。读不懂的结果是一个 `Text`。
    - 每个节点恰有一个 `Origin`：模板标识，或（块，子项区间）；没有来源的是 `Frame`。一个模板要画成几个节点时（绝对值、分段、带呈现括号的底），最外面的那个取它的来源，里面自己加的部件都是 `Frame`：两条竖线、`{`、`Table`、`otherwise` 与呈现括号。带呈现括号的底，外面的 `Row` 的原点是底在它那一块里的子项区间，里面的分式仍是模板标识。`boxes_of(Frame)` 是空的；点落在 `Frame` 的部件上时，`origin_at` 答包着它的、最近的有来源的节点。
    - 引擎的入口与五类查询：

    ```rust
    // kosmo-math-layout
    /// `previous` is an earlier result for the same place, laid out with the same metrics. What has not changed is
    /// reused; the result does not depend on it.
    pub fn layout(
        tree: &PresentationTree,
        sizes: MathSizes,
        metrics: &mut dyn MathMetrics,
        previous: Option<&MathBoxes>,
    ) -> Result<MathBoxes, TooLarge>;
    /// Points are relative to the top left corner of the formula, y down.
    impl MathBoxes {
        pub fn size(&self) -> Size;
        pub fn baseline(&self) -> Fx;
        pub fn caret(&self, at: Position) -> Option<Rect>;               // exactly one for every cursor position
        pub fn hit(&self, point: Point) -> Position;                     // defined for every point
        pub fn selection(&self, fragment: Fragment) -> Vec<Rect>;
        pub fn vertical(&self, from: Position, x: Fx, up: bool) -> Option<Position>; // `None`: out of the formula
        pub fn boxes_of(&self, origin: &Origin) -> Vec<Rect>;
        pub fn origin_at(&self, point: Point) -> Option<Origin>;
        pub fn draws(&self) -> &[MathDraw];                              // what to draw, in order
        pub fn missing_glyphs(&self) -> usize;                           // the glyphs drawn as `.notdef`
    }
    #[non_exhaustive]
    pub enum MathDraw {
        Glyph { glyph: MathGlyph, size: Fx, origin: Point, ink: Ink },   // `origin` is on the baseline
        Rule { rect: Rect, ink: Ink },                                   // fraction lines, overbars and underlines
        Assembly { pieces: Vec<AssemblyPiece>, size: Fx, ink: Ink },     // one path, filled once
        Hole { rect: Rect },                                             // the frame of an empty slot
    }
    /// One part of a stretched glyph, kept between the two heights.
    pub struct AssemblyPiece { pub glyph: MathGlyph, pub origin: Point, pub top: Fx, pub bottom: Fx }
    pub enum Ink { Text, Secondary, Error }                              // the control maps it to a color token
    /// A glyph as the metrics name it: `font` 0 is the math font, 1 the fallback.
    pub struct MathGlyph { pub font: u8, pub id: u16, pub missing: bool }

    /// Metrics of the math font, in design units. Tests use synthetic metrics.
    pub trait MathMetrics {
        fn units_per_em(&self, font: u8) -> u16;                         // the constants are in those of font 0
        fn constant(&self, constant: MathConstant) -> i32;
        fn x_height(&self) -> i32;
        fn glyph(&self, c: char, level: u8) -> MathGlyph;                // fallback and script alternates applied
        fn advance(&self, glyph: MathGlyph) -> i32;
        fn italics_correction(&self, glyph: MathGlyph) -> i32;
        fn kern(&self, glyph: MathGlyph, corner: Corner, height: i32) -> i32;
        fn variants(&self, glyph: MathGlyph, out: &mut Vec<Variant>);    // replaces what `out` holds
        fn assembly(&self, glyph: MathGlyph, out: &mut Vec<Part>);       // the same
        fn min_connector_overlap(&self) -> i32;
        fn ink(&mut self, glyph: MathGlyph, size: Fx) -> Rect;           // the bounds of the outline, already 26.6
    }
    ```

    - **谁接两边。** `kosmo-math-layout` 不认识字体，`kosmo-text` 不认识公式。`kosmo-math-controls` 用自己的一个类型包住决策 11 的 `MathFont`，由它实现 `MathMetrics`，再把 `MathDraw` 换成显示列表的命令：字形走 `Glyphs`，横线走 `FillRect`，拼装件经 `assembly_path` 走 `FillPath`。绘制时没有字体集可用，所以 `measure` 里就把每个拼装件换成 `Path`，与 `MathBoxes` 一起作叶子的盒，绘制只发命令。引擎的测试用合成度量。
    - **增量重排。** `MathBoxes` 自己留着排它时用的树与字号，据此找出没有变的子树。`previous` 须是用同一份度量排出来的；在此之内，给不给、给哪一份，结果都逐字节相同，测试拿两种结果比。
    - **排不出时画一行文字。** 树的深度超过 64（kalyx 的结果可以到 128）或 `layout` 返回 `TooLarge` 时，控件改画一行线性文字，超出宽度的裁掉；`kosmo/0.3/F06/T01` 把它改成省略。
    - **墨迹盒取自轮廓，只有数学排版读它。** CFF 没有现成的盒，所以由 `kosmo-text` 按该字号、不提示地取一次轮廓，墨迹盒是全部控制点（含曲线的控制点）的最小外接盒。文字的版面照旧只用步进宽与行度量，不读轮廓。
    - **它仍是 26.6 定点，各主机相同。** 所锁字体库给出的控制点都是 1/64 像素的整数倍（决策 10），墨迹盒只对这些整数取最小与最大，不求曲线的极值，不用浮点运算；字体文件、字体库版本与字号相同，结果就逐位相同。引擎经 `MathMetrics` 拿到盒，自己不碰轮廓。
    - `MathConstant` 只列决策 2、3 的规则读到的常数，不是全部 56 个；多一个用不到的常数，合成度量的测试就会查出来。
    - 结果过宽、要整个缩小一级时（`kosmo/0.3/F06/T01`），调用方把 `MathSizes` 的三级换成（一级、二级、二级），引擎的规则不变。

25. **结果的只读字符块（设计定）。** 结果的显示文字直接造成一个只含字符的块，不经编辑缓冲区，不能编辑。

    ```rust
    // kosmo-math-model
    impl DisplayBlock {
        pub fn new(text: &str) -> Result<DisplayBlock, DisplayBlockError>;
        pub fn items(&self) -> Items<'_>;                                // read by the same parser
        pub fn text_of(&self, fragment: Fragment) -> Option<&str>;
    }
    pub enum DisplayBlockError { TooLong { bytes: usize }, Control { byte: usize } }
    pub const MAX_DISPLAY_BYTES: usize = 65_536;
    ```

    - 一个字符一个子项，与显示文字一一对应；原点是（块，子项区间）。
    - 字符集是除控制字符以外的全部 Unicode 字符，不限 ASCII；控制字符指类别 Cc，与 Rust 的 `char::is_control` 相同。kalyx 0.3 的字符串值会原样带非 ASCII 字符，这是有意的。控制字符按契约不会出现，出现就是内部错误。
    - 看不见或会改变显示次序的字符照样占一个子项，画成可见的 `\u{202e}` 一类写法，复制仍取原字符。它们是固定的一张表，即 Unicode 16.0 中类别为 Cf、Zl、Zp 的全部 172 个字符，21 段：U+00AD、U+0600–U+0605、U+061C、U+06DD、U+070F、U+0890–U+0891、U+08E2、U+180E、U+200B–U+200F、U+2028–U+202E、U+2060–U+2064、U+2066–U+206F、U+FEFF、U+FFF9–U+FFFB、U+110BD、U+110CD、U+13430–U+1343F、U+1BCA0–U+1BCA3、U+1D173–U+1D17A、U+E0001、U+E0020–U+E007F。
    - 输出只按字节 `0x0A` 分行，不用会在 U+2028 处断行的函数。
    - 恰 65,536 字节通过，多 1 字节被拒；调用方照旧先截短并写出长度。
    - 能由输入文法读回的 7 种值由这个块解析出运算树，画成二维；其余的整块是一个 `Text`。
    - 构造与期望：

      | 输入 | 期望 |
      | --- | --- |
      | `1/2` | 3 个子项；树是除法，两边是数；分母的原点是（块，2..3），`text_of` 答 `2` |
      | `a`、U+202E、`b` | 3 个子项；第二个画成 `\u{202e}`，`text_of` 仍答原字符 |
      | `a`、制表符、`b` | `Control { byte: 1 }` |
      | 65,536 个 `1`；65,537 个 `1` | 通过；`TooLong { bytes: 65_537 }` |

### 作业层（D4、L3）

以下四条都只增，已有的字段、方法与判定不改名、不改义；0.2 已有的操作，行为一处不变。

26. **请求带有序的操作数表，另加重放与两个标记（设计定）。**

    ```rust
    // kosmo-jobs
    pub struct Operand { /* role, text */ }
    impl Operand {
        pub fn new(role: impl Into<String>, text: impl Into<String>) -> Operand;
        pub fn role(&self) -> &str;                                      // kalyx's name of the operand
        pub fn text(&self) -> &str;
    }
    impl Request {
        pub fn with_operand(self, operand: Operand) -> Request;
        pub fn operands(&self) -> &[Operand];                            // empty for the operations of 0.2
        pub fn restore(steps: Vec<Request>) -> Request;                  // the operation `Restore`, as decision 38 says
        pub fn steps(&self) -> &[Request];                               // empty for every other operation
    }
    impl Operation { pub const fn changes_context(self) -> bool; }       // assign, define, delete a name, clear, restore
    impl Submission { pub fn without_context(self) -> Submission; }      // runs outside the session; the default is inside
    impl JobRequest { pub fn uses_context(&self) -> bool; }
    ```
    - 操作数按加入的次序交给 kalyx，提交后不重排。kalyx 报错的位置编号就是表中的位置：0 是 `input`，k 是第 k 个操作数。提交方据此把错误映射回对应的槽位或命令参数。
    - 近似的位数是角色 `precision` 的操作数，不是新字段。
    - `Operation::name()` 对 `Restore` 答 `restore`。它不是 kalyx 的命令，由 runner 自己执行；这个名字只用在事件记录里。
    - 以后的显式选项（如 0.5 的复数域模式）加在 `Request` 上，作有缺省值的新字段或新的角色；`operation`、`variable`、`input` 与 `operands` 的意思不变。

27. **一次收一组，全收或全拒（设计定）。**

    ```rust
    impl<B: JobBackend> JobLayer<B> {
        /// Accepts every submission, with consecutive identities in the given order, or none.
        pub fn submit_group(&mut self, group: Vec<Submission>) -> Result<Vec<JobId>, Rejected>;
    }
    ```

    先数空位与剩余标识，够了才建作业；拒绝时返回现有的 `Rejected::Full { live }` 或 `Exhausted`，不占标识、不读时钟、不动已有作业。整组只读一次时钟，时限相同的截止也相同。空的一组返回空表。单个 `submit` 与只有一个作业的组行为相同。

28. **会话建在工作线程上（设计定）。** kalyx 的会话不能跨线程，所以由 runner 按 `SessionId` 保存，第一次用到时建。一个 Scratchpad 一个 `SessionId`，两页的名字互相看不见。
    - 关闭：

      ```rust
      impl<B: JobBackend> JobLayer<B> { pub fn close_session(&mut self, session: SessionId) -> CancelCount; }
      pub trait JobBackend { /* … */ fn close_session(&mut self, _session: SessionId) {} }
      pub trait JobRunner<T> { /* … */ fn close_session(&mut self, _session: SessionId) {} }
      ```

      先取消这个会话全部未结束的作业，再让工作线程在它们之后释放会话；之后对它的提交以新增的 `Rejected::Closed` 拒绝。关闭的通知不占活作业的空位，也不阻塞持有线程：通道满时留在持有线程，下次 `poll` 再送。
    - **关闭之后没有人再来取终态，由作业层自己丢弃。** 这个会话的作业不再出现在 `poll` 的返回里，`take` 与 `wait` 答 `None`；每个作业在后端的 `Finished` 到达时释放空位。例：关闭时 G1 在跑、G2 在排队，`close_session` 答“排队 1、要求取消 1”；两个 `Finished` 都到了之后活作业数是 0，提交方没有收到任何终态。应用的端口关会话时，也清掉自己记着的未取终态数，否则框架会一直每 16 毫秒轮询一次。
    - 名字的删除、清除与列出都是作业，经 kalyx 的 `session-clear`（带名字删一个，不带则全清）与 `session-vars`，结果照旧由输出行读回。界面不直接碰会话。“清除变量”清的是绑定，含用 `fn` 定义的函数；它清不清会话里的假设，kalyx 没有写定，kosmo 不依靠它清假设，待 kalyx 定，按标签重核。
    - 一个作业至多放一个会改会话的请求。同一作业的请求共用一组版本，第二个必然过期。
    - runner 给每个会话记两个数：kosmo 的上下文版本与 kalyx 会话自己的版本，执行前换算，回显检查用 kosmo 的那个。撤销会换一个新会话（决策 38），它的版本从头数，kosmo 的版本不能跟着倒退。请求的版本与 runner 所记的不同时不调用 kalyx，按 kalyx 的 `StaleEnvironment` 报告。
    - **标了 `without_context` 的作业不进会话**：runner 走 kalyx 不带会话的求值，不查上下文版本，回显请求自己带的版本。只有补算用它（决策 36）。例：版本 1 时 x 是 2，`sqrt(x^2+1)` 得 `sqrt(5)`；之后 x 改过，版本是 2；对这一条再要 30 位，交的是 `sqrt(5)`、版本仍写 1，照样算得出，不会得到“结果已过期”。
    - 工作线程异常结束时会话随它没有了，此后的提交照旧一律报后端内部错误，直到重建作业层；本 ADR 不加恢复。

29. **报告与终态记录增可选的值（值编码与引擎版本为任务行已定，提交后的上下文版本与停下的步号为设计定）。**

    ```rust
    impl RequestReport {
        pub fn with_encoding(self, encoding: ValueEncoding) -> RequestReport;
        pub fn with_context_after(self, version: ContextVersion) -> RequestReport;
        pub fn with_failed_step(self, step: usize) -> RequestReport;     // `Restore` only: the step that stopped it
    }
    /// The canonical encoding of a value and the version of the engine that wrote it.
    #[non_exhaustive]
    pub struct ValueEncoding { pub bytes: Vec<u8>, pub engine: EngineVersion }
    impl ValueEncoding { pub fn new(bytes: Vec<u8>, engine: EngineVersion) -> ValueEncoding; }
    /// The three version numbers of the engine, as the engine itself gives them.
    pub struct EngineVersion { pub package: String, pub wire_format: u8, pub cache_key_schema: u8 }
    impl TerminalRecord {
        /// One entry for each request that ran, in order; empty for a `cancelled` job.
        pub fn encodings(&self) -> &[Option<ValueEncoding>];
        pub fn context_after(&self) -> Option<ContextVersion>;
        pub fn failed_step(&self) -> Option<usize>;
    }
    ```

    - 编码与引擎版本总是一起出现，只在得到值时有；成功但结果是状态的（如未收敛）没有值，也就没有编码。它们供核对与保存，不用于显示；显示仍只读输出行。编码的字节与行一样计入 `max_output_bytes`，写不下时没有编码，不影响结果。项仍不离开作业线程。这是对 ADR-0043 决策 15 的只增修订。
    - `context_after` 是这次请求改了会话之后的上下文版本，没有改就没有。它在取消时也带：**已经提交的定义不因为晚到的取消而撤回**。作业照旧终于 `cancelled`、不交付行，但终态记录保留 `context_after`，镜像据此推进，条目写“定义已生效，可以撤销”。这是对 ADR-0043 决策 10 第 3 点与决策 16 的只增修订。写输出行失败时同样带它。
    - **会改上下文的作业在排队时被取消，也等后端报完才终止。** 工作线程自己取下一个作业，核心要到 `poll` 才知道它开始了；所以核心记着“排队中”的作业可能已经跑完、已经提交。对 `changes_context` 为真的作业，取消一律答 `Requested`、进入 `cancel_requested`，`Finished` 到了才终于 `cancelled`。每个作业恰有一个 `Finished`，所以不会一直等。别的作业照旧当即终止。这是对 ADR-0043 决策 10 第 2 点的只增修订，只涉及 0.3 新加的操作，0.2 的行为一处不变。
      - 例（已经提交）：`a = 2` 已在工作线程上做完，两份报告还在通道里，核心仍记它为排队中；此时取消，答 `Requested`；下一次 `poll` 之后作业终于 `cancelled`，`context_after` 是 1，镜像推进到 1，之后求值 `a+1` 得 3。
      - 例（还没开始）：同样取消，runner 在第一个请求之前看到标志，`Finished` 不带请求报告；作业终于 `cancelled`，没有 `context_after`，版本仍是 0。
    - 所以分两种：定义在提交之前被取消、超时或超限的，上下文与版本都不变；提交之后才取消、超时或写不下输出行的，定义照旧生效，版本照 `context_after` 推进。`kosmo/0.3/F07/T02` D3 的字面由计划变更对齐。
    - 由命令的结果得到值的公开函数，与引擎版本三项的公开读法，都由 kalyx 0.3.0 提供（kalyx 的 OD-C94），名字待 `kalyx/0.3/F05/T05` 定，按标签重核。三项与 kalyx 的缓存键同一处来源，kosmo 不另写常量；`EngineVersion` 是 `kosmo-jobs` 自己的类型，不带 kalyx 的类型。编码的第一个字节就是线格式版本，测试核对它与 `wire_format` 相等。

### 框架（D4、L6）

30. **可度量叶子（设计定）。** 一个控件的布局可以是一个自己会度量的叶子。内容、度量方法与度量结果绑在一个类型上，`kosmo-ui` 不认识数学。

    ```rust
    // kosmo-ui
    pub trait Measure: Debug + Eq + 'static {
        type Boxes: Debug + Eq + 'static;
        fn measure(&self, size: FontSize, cx: &mut MeasureContext<'_>) -> Measured<Self::Boxes>;
    }
    pub struct Measured<B> { pub size: Size, pub baseline: Fx, pub boxes: B }
    pub struct Leaf { /* a shared, type-erased `Measure` value */ }
    impl Leaf { pub fn new<T: Measure>(content: T) -> Leaf; }            // `==`: the same allocation, or the same type and value
    pub enum Node<'a> { /* … */ Measured { leaf: &'a Leaf, size: FontSize } }

    impl<'a> MeasureContext<'a> {
        pub fn max_width(&self) -> Fx;
        pub fn fonts(&mut self) -> &mut FontSet;
        pub fn font_size(&self, size: FontSize) -> Fx;
        pub fn reduced_size(&self, size: FontSize, step: Reduction) -> Fx;
        /// The leaf that was at this place in the last layout, with its boxes, if it is of the same type and was
        /// measured with the same font set.
        pub fn previous<T: Measure>(&self) -> Option<(&'a T, &'a T::Boxes)>;
    }
    impl<'a, S> DrawContext<'a, S> { pub fn measured<T: Measure>(&self) -> Option<&'a T::Boxes>; }
    impl<A: App, S> Context<'_, A, S> {
        /// The content and the boxes of the last layout. `None` when an earlier key of this round has already
        /// produced a message, so that the boxes may be out of date, or when the control has no layout yet.
        pub fn measured<T: Measure>(&self) -> Option<(&T, &T::Boxes)>;
        /// This key and the later ones wait for the next round. A key that has waited and now comes first is not
        /// put off again: it goes on as one that the control did not handle.
        pub fn defer(&mut self);
    }
    ```

    `Node` 与布局树照旧派生 `Hash`；叶子与盒只把类型写进散列，相等由值判。四件事：
    - **内容标识就是内容的值。** 增量布局比较叶子的值，不相等就重排；没有另设的版本号，所以不会改了内容忘了改号。同一次分配直接判相等，不逐项比。
    - **度量只来自 `MeasureContext`**：可用宽度、字体集与记号表。`measure` 不读时钟、控件状态或应用数据，同样的输入得到同样的盒。`previous` 只用来少算（决策 24 的增量重排），给不给它，结果都逐字节相同。
    - **盒留到绘制。** 布局把 `boxes` 放在这个表面的布局树里，绘制与下一轮的按键处理都从那里取，不再算一次。都不变时整份沿用。盒要能比较相等，因为增量布局的测试拿整棵布局树与从头布局的比。
    - **默认的无障碍节点**是没有名字的 `GenericContainer`。默认映射逐种列出全部布局节点，去掉现有的兜底分支，新增一种而不写映射就编译不过。
    - 返回的尺寸超过布局坐标上限时压到上限；画到自己框外的部分被裁掉。行布局按叶子给的基线对齐。

31. **字号与底色的记号（设计定）。** 数值随决策 9：Fira Math 的两级比例是 72% 与 58%，再取不小于 8 像素，否则小字看不清。

    | 字号档 | Small | Body | Large |
    | --- | --- | --- | --- |
    | 标准，正文 | 12 | 16 | 24 |
    | 标准，一级、二级 | 553、512 | 737、594 | 1106、891 |
    | 125% | 691、557 | 922、742 | 1382、1114 |
    | 150% | 829、668 | 1106、891 | 1659、1336 |
    | 200% | 1106、891 | 1475、1188 | 2212、1782 |

    正文一行的单位是像素，其余是 1/64 像素；算式是 `max(fx(比例, 字号, 100), 512)`，规则表 `math_style` 一行的 s1、s2 同此。下限只在标准档的 Small 二级起作用（6.96 提到 8 像素）。
    - 记号是 `Reduction::{First, Second}`，不带数学的名字。绘制的字号检查只对可度量叶子放行这两级，别的控件照旧只有三个字号。
    - 新增颜色记号 `Selection`：标准主题 `#CCE0FF`，高对比主题 `#003A8C`。选区画在字后面，上面只用 `Text` 与 `TextSecondary`：对比度标准是 12.99 与 5.23，高对比是 10.59 与 8.02。错误色在高对比的选区上只有 4.36，所以选区里的错误只画底线，不换字色。

32. **命令状态带可选的禁用原因（设计定）。**

    ```rust
    pub struct CommandState { /* … */ pub reason: Option<String> }       // `None` in `new`; ignored while enabled
    impl CommandState { pub fn disabled_because(self, reason: impl Into<String>) -> Self; }
    ```

    `disabled_because` 同时把 `enabled` 设为假；可用的命令带了原因也不写出。菜单与面板把它写在第二行，无障碍节点写进 `description`。没有原因时快照的文字一处不变。执行置灰的命令照旧返回 `Disabled`，不带文字。子菜单在 0.3 不带原因。

### 提交组与近似（D5、L2）

例子里 G3 是第 3 个提交组，“近似”“精确”是它的两个作业。版本写作（源，上下文，设置）。

33. **提交组的十一条规则（任务行已定，例子为设计定）。** 条目以提交组号为键；`judge` 的函数体与签名不改，提交标识从作业号换成组号。
    - **组号就是组里第一个作业的 `JobId`**，包成 `kosmo-scratchpad` 的新类型 `GroupId`，不另设计数器。只有一个作业的组，组号与 0.2 的作业号相同；`GroupId` 的 `Debug` 与 `JobId` 写得一样，只有一个作业的组作请求时也与单个 `Submission` 写得一样。所以已有的录制逐字节不变。
    - `kosmo-ui` 的端口不改：一次 `submit` 交出一组，回一个标识。应用把 `JobPort::Submission` 取为 `GroupId`，端口的实现调用 `submit_group`；`cancel` 取消这一组里全部未结束的作业。
    - 补算也是一次提交，有自己的组号，但不建条目，也不成为“最近一组”；条目记着自己那次补算的组号。
    - “未结束”从交出算起，到它的终态被取走为止；已经要求取消的，终态到之前仍算。排队中就被取消的作业当即有终态（决策 29 所说的除外），取走就算结束。它的 `Finished` 以后只由作业层收下，应用看不到；在那之前它仍占一个空位，由作业层数。

    1. **两种角色。** 组里的作业分精确与近似，各写进条目自己的一栏。例：键入 `sqrt(2)` 求值，G1 有两个作业，两份结果都判为当前；键入 `x+1`，组里只有精确。
    2. **能直接近似的先提交近似。** 能直接近似是指：操作是求值，输入不是定义，式子里的名字都是 kalyx 的函数、`pi`、`i` 或镜像里有的名字。例：`sqrt(2)` 按近似、精确的次序交给 `submit_group`，近似的作业号较小；对 `x^2` 求导只提交精确。判断错了没有害处：近似那一栏写出没有得到近似值的原因，精确照常。用户函数能不能写在求值的式子里，如 `f(2)+1`，待 kalyx 定，按标签重核；不能时两个作业都会报错，计算器提示改用 `call f(2)`。
    3. **成对要两个空位。** 上限是 8 个活作业。例：已有 7 个时提交 `sqrt(2)`，得到 `Full { live: 7 }`，两个都不建，历史与“最近一组”不变；已有 6 个时接受。
    4. **先到先显示，终端等齐。** 例：近似在第 5 轮到、精确在第 8 轮到，第 5 轮画近似并标精确为等待中，第 8 轮补上精确；次序反过来，最后的画面相同，精确在上。终端等两个都结束，先写精确行，后写近似行。
    5. **补算不改组的版本，是值才替换。** 例：G4 有 6 位近似，补到 12 位。得到值就整栏替换，不接着旧数字续写；得到未收敛、错误或取消就保留 6 位并写明原因。G4 的组号与版本不变。
    6. **至多一个未结束的补算，其余排队。** 队首的一个等前一个结束再提交；自动补的按条目从新到旧，后来才排进来的也照这个次序插入；用户点名要的排在队首，最后点名的最先。每个条目的每一栏在队里至多一项，再点名就换成新的位数、移到队首。队首在等时，后面的也等。交不进去（`Full`）时留在队首，收到下一个终态时再交；没有终态会来时，即空位全被已经取消、后端还没有报完的作业占着，清空队列，写“没有近似值”，用户可以再要。例：切到“只显示近似”，G7、G8、G9 都没有近似值，先补 G9，再 G8，再 G7；任何时刻只有一个没有结束。
    7. **新提交或显示模式切回时，取消在跑的补算并清空队列。** 次序是先提交新组，被接受之后才取消与清空；被拒时补算与队列都不动。显示模式切回是一类，含从“只显示近似”切回并列，与从极坐标切回直角坐标；切回不提交任何作业。决策 38 的上下文命令也算新提交。新组交出、答复还没有回来时，队首不交。补算在后端报完之前一直占一个空位，第 3 条数空位时把它算在内。
       - 例（接受）：G9 在补、G8 与 G7 在排队时提交新式子，新组 G10 被接受，随后取消 G9 的补算、清空队列；G9、G8 与 G7 写“没有近似值”，在这个模式里不再自动补。
       - 例（被拒）：同样的情形，但已有 7 个活作业，新式子要成对提交，得到 `Full { live: 7 }`；G9 照补，G8 与 G7 照排。
    8. **同一条目再要位数、条目被删除或淘汰、用户取消时也取消它的补算；只编辑不取消。**
       - 再要位数：取消前一个，新要的排在队首，等前一个结束再提交，所以同时没有两个。例：G4 正补到 12 位时要 30 位，先取消 12 位的，它结束之后提交 30 位的，中间旧值一直留着。
       - 条目被删除或淘汰：只取消或撤下这一条的，队列接着走。例：G9 在补、G8 在排队时删除 G9，G9 的结束之后补 G8。
       - 用户取消：在跑的取消，队列清空（第 9 条）。
       - 只编辑：在当前行键入一个字符，补算照跑。
    9. **用户取消先作用于最近一组。** 例：G5 交出之后用户又要 G3 的 30 位，于是 G5 的精确与 G3 的补算都没有结束；第一次取消只取消 G5 里未结束的作业，再按一次取消 G3 的补算并清空队列。全部情形列在决策 38 末尾的表里。
    10. **补算不算“有作业在跑”。** 例：只有补算在跑时，撤销、粘贴、清空与求值都可用。
    11. **补算不放宽限额。** 例：`sin(1)` 首次算 10 位与补到 30 位用同一个 `max_work`；到了上限就保留旧值，写“达到上限”，不抬高、不重试。

34. **近似作业有自己的一个固定限额（设计定，请负责人随本 ADR 确认）。** `max_work` 为 10,000,000，其余八项与缺省相同；首次近似、补算与极坐标都用它，精确作业仍用缺省的 100,000。用缺省值时，`sin(1)` 算 12 位就会“达到上限”（背景第 3 点）。所测的常见式子算到 30 位都不超过 1,610,000。补算与首次近似用同一个数，不因失败抬高，“补算不放宽”就是这个意思。最坏的用时还没有测，由 `kosmo/0.3/F07/T01` D6 量，超过 1 秒的登记并报负责人；那一条的字面由计划变更对齐。

35. **两种显示模式交出的作业相同（设计定）。** 都照决策 33 第 1、2 条提交一个或两个作业，差别只在显示与自动补算：
    - 精确与近似并列（缺省）：精确在上，近似在下。没有近似作业的组不自动补算；用户要位数时才补。
    - 只显示近似：显示近似一栏。得不到近似值的显示精确值，并写“没有近似值”。
    - **自动补算只在两个时刻判一次**：切到“只显示近似”时，对每个条目判；在这个模式里一个组的作业全部结束时，对这一个条目判。四个条件都成立才排队：
      1. 近似一栏没有值；
      2. 决策 36 给得出式子；
      3. 这一栏没有在跑的近似作业，也不在队里；已经要求取消的不算在跑，新的照第 6 条等它结束；
      4. 这一栏没有试过而不成：首次近似或补算曾经以未收敛、达到上限或错误结束的，算试过；被用户取消的也算，从要求取消的那一刻起；被规则 7 取消、从队列清掉，或因规则 8 再要位数而换掉的，不算试过。
    - 用户点名要位数时不看第 4 条，每点名一次就再排一次。首次近似没有结束时，这一项置灰。开着极坐标而值不是实数的条目，要的是极坐标一栏的位数，其余都是近似一栏的。
    - 例（精确先到）：在“只显示近似”下提交 `sqrt(2)`，精确在第 5 轮到，近似还在跑，不排队；近似在第 8 轮到，直接显示。没有多交作业。
    - 例（试过而不成）：G4 的首次近似达到上限，精确值是 `1/3`。切走再切回“只显示近似”，提交的作业数是 0，条目显示 1/3 并写“没有近似值”；用户点名要 12 位，才用 `1/3` 补算一次。
    - 例（清掉的可以再来）：规则 7 第一个例子之后，切到并列再切回“只显示近似”，G10 到 G7 里仍没有近似值的重新照条件判。
    - 首次近似的位数取提交时的位数预设，缺省 10 位。改预设只影响以后的提交，不重算旧条目。
    - 要更多位数时，与现值已证明的位数比较；不多于它就不提交。已证明的位数由输出行的 `bits:` 换算，不数屏上的数字：b 比特是 max(1, ⌊b·log10 2⌋) 位，用整数算作 `max(1, b * 30103 / 100000)`，b 从 1 到 13,300 与原式逐个相等，超过限额的 4,096。例：20、40、50、100 比特是 6、12、15、30 位。

36. **补算用什么式子（设计定）。**
    - 条目有精确值、它的种类能由输入文法读回（`term`、`function-value`、`real-algebraic`、`complex-algebraic`）且不含变量时，用精确值的显示文字，标 `without_context`（决策 28），与上下文无关，所以变量改过之后仍算得出旧条目的近似。
    - 没有这样的精确值时，只有这一条能直接近似（决策 33 第 2 条），而且它的上下文版本仍是当前版本，才用原式，照原来的会话求值，因为不带会话的求值认不出变量与用户函数。会改上下文的作业没有结束时，它在队里等。
      - 例：对 `x^2` 求导得 `2*x`。结果里有变量，操作又不是求值，所以没有式子可用，提交的作业数为 0。拿原式 `x^2` 去算，得到的是原函数的值，不是导数的。
    - 都不成立时不补算，并写原因：不能直接近似的写“这个结果没有近似值”，只是版本变了的写“不能补算：变量已经改过”。
    - 式子在交出时才取，不在排队时取：这时重判以上两点，已经不成立的撤下并写原因，接着看下一个。

37. **极坐标是补算的一种（任务行已定，细节为设计定）。** 一次近似作业求 `abs(z) + log(z) - log(abs(z))`，实部是模，虚部是辐角，单位弧度，z 照决策 36 取。
    - 结果放在条目自己的极坐标一栏，不替换直角坐标的近似值，切回去不用再算。判的时刻与决策 35 相同：切到极坐标时对每个条目判，开着极坐标时一个组的作业全部结束就对这一个条目判。值不是实数、这一栏没有值的，照决策 35 的四个条件（把“近似一栏”读作“极坐标一栏”）排队。例：开着极坐标时提交 `-1+i`，两个作业都结束之后，补一次极坐标。
    - 极坐标与“只显示近似”同时开着时，值不是实数的条目只补极坐标一栏，实数的只补近似一栏，所以一个条目不会排两次。
    - 写作 r·e^(θ i)，不用 ∠。结果没有虚部时是正实数，辐角写 0。
    - 未收敛、`OutsideDomain`（零）或达到上限时退回直角坐标，写明原因，不写辐角。
    - 不是复数的结果，这一项置灰并写原因。

### 上下文版本（D5、L2）

38. **五条规则（任务行已定，例子与第 5 条的做法为设计定）。** 上下文版本由 kosmo 自己数，从 0 起，每接受一次改动加 1，只增不减。会改上下文的作业有两类，由 `Operation::changes_context` 判定：赋值与函数定义，照常有条目；**上下文命令**，即删除一个名字、清除变量、撤销、重做，没有条目，结果只写进镜像。上下文命令在有作业在跑或有一条在等时置灰并写原因，它自己在跑时算“有作业在跑”。
    1. **先判定，再推进，同一次交付里做完。** 例：版本（7，3，0）时提交 `a = 2`。结果到达，先以上下文 3 判为当前，写进条目与结果区，再把上下文推进到 4；条目上标的仍是提交时的 3。
       - 结果区里的这一个结果改记推进后的版本，所以它不会一到就显示为旧版本。`ResultSlot` 为此加一个方法；这是对 ADR-0043 决策 9 一句的只增例外，别的结果照旧在版本改变后显示为旧版本。

         ```rust
         // kosmo-ui: marks the held result as computed for `versions`, if it is the one of `submission`
         impl<T, S> ResultSlot<T, S> { pub fn retag(&mut self, submission: &S, versions: Versions) -> bool; }
         ```
       - 推进只看有没有 `context_after`，不看判定。例：等结果时又键入了一个字符，源版本是 8；结果判为旧版本，只写进条目，结果区不动，上下文照样推进到 4。
    2. **会改上下文的作业没有结束时，后一次提交等它。** 交出而答复还没有回来的也算没有结束。求值的那一刻留下一份快照：式子、操作、源版本、设置版本与位数预设；轮到它时只取当时的上下文版本，照当时的镜像判能不能直接近似，再提交。例：`a = 2` 还在跑时又求值 `a+1`，显示“等待前一条定义”，定义结束后提交，得 3。前一条失败时照样提交。同时至多等一条，再按求值时说明原因、不接受。等着的那一条还没有组号，也不占空位；轮到它时空位不够，照决策 33 第 3 条拒绝。已经提交而得到“结果已过期”的，不自动重发。
       - 例（等的时候又编辑）：`a+1` 在等时再键入 `0`，当前行成了 `a+10`。提交的仍是 `a+1`，配它自己的源版本；结果 3 判为旧版本，只写进 `a+1` 这一条，结果区不动。
       - 前一条结束时，次序是定的：先判定并推进（第 1 条），再交出等着的一条，再对刚结束的条目判自动补算（决策 35）。例：“只显示近似”时 `a = sqrt(2)` 结束，`a+1` 在等。`a` 这一条排进队，随后 `a+1` 被接受，队列照决策 33 第 7 条清空；`a` 写“没有近似值”，没有为它交过作业。
    3. **撤销与清除也使版本变大。** 例：`a = 2`（版本 1）、`a = 5`（版本 2），撤销后 a 是 2，版本是 3，不回到 1；重做后 a 是 5，版本是 4；清除变量后版本是 5。清除历史不改上下文。
    4. **旧条目不重算，只标版本。** 例：版本 1 时 `a+1` 得 3，之后 a 改为 5；条目仍显示 3，标出它的上下文是 1，提交的作业数为 0。
    5. **撤销靠重放，全成或全不成。** 镜像按次序记下每次被接受的赋值、定义、删除与清除，每项记原来的 `Request` 与它之后镜像的样子。撤销去掉最后一项，工作线程在一个新会话里按原次序重放余下的各项，全部成功才换上，然后上下文版本加 1；任何一项失败、超限，或在换上之前被取消，旧会话原样不动，版本不变，撤销不生效，写明停在哪一条。换上之后才取消的，撤销照旧生效，镜像照 `context_after` 推进（决策 29）。
       - 重放是一个作业：`Request::restore(steps)`，`steps` 是余下各项原来的请求，操作与操作数都在里面，可以是空表。每一步各用一份与当初相同的限额，时限是整个作业的。停下时报告带 `failed_step`。重放是确定的，所以成功后镜像取记录里的样子，不读重放的输出。
       - 重做把撤下的那一项照原来的请求再提交一次，成功后版本加 1；不成就仍留着，可以再试。接受了新的改动之后，撤下的各项丢弃。
       - 记录的项数与字节上限由 `kosmo/0.3/F07/T02` 的开工记录定。到上限时，记录里有清除的，丢弃最近一次清除与它之前的各项，此后不能再撤销到那次清除之前；没有清除的，拒绝新的定义与删除单个名字，并说明。清除变量总是接受，接受后照前一句丢弃，所以这时的清除不能撤销，执行前先说明。页中名字的个数与字节另有上限，超出一律拒绝新的定义。
       - 例（中途失败）：清除变量之前有 `a = 2`、`b = 3`、`fn f(x) = x + a`。撤销清除时重放到第三项超时，`failed_step` 是 2（从 0 数）：三个名字都没有回来，上下文仍是清除之后的样子，提示“未能恢复：停在 f 的定义”，可以再撤销一次。
       - 例（捕获过旧值）：`a = 2`，`fn f(x) = x + a`，`a = 5`，删除 f。撤销删除后重放前三项，f 又在 a 等于 2 时定义，`f(1)` 得 3，a 仍是 5。
       - 不用逐个改回旧值：kalyx 没有事务，做到一半会停在两种状态之间，重新定义的函数也会捕获新值。

    **取消键作用于谁。** 从上到下，取第一个成立的；一次只做一行。已经要求取消而还没报完的不再算，所以接连按两次会往下走一行：

    | 当时的情形 | 按一次取消 |
    | --- | --- |
    | 有一条在等前一条会改上下文的作业（第 2 条） | 撤下等着的那一条，不提交；当前行不动，前一条照跑 |
    | 上下文命令没有结束 | 取消它；还没有提交的不生效，已经提交的照 `context_after` 生效，含已经换上新会话的撤销（第 5 条，决策 29） |
    | 最近一组有未结束的作业 | 取消这一组里全部未结束的作业 |
    | 有补算在跑或在排队 | 取消在跑的，清空队列 |
    | 更早的组有未结束的作业 | 取消其中最新一组的全部未结束的作业 |
    | 都没有 | 命令置灰 |

    例：`a = 2` 在跑，`a+1` 在等。第一次取消撤下 `a+1`；第二次取消 `a = 2`。`a = 2` 结束之后，没有任何式子自己发出去。又例：G1 很慢，`a = 2` 排在它后面。第一次取消 `a = 2`，它要等 G1 结束才报完，这时新的提交都在等；第二次取消 G1，两个都很快结束。

### 依赖（D6）

39. **`num-bigint =0.4.8` 改为 framework 的直接依赖（设计定）。** `kosmo-math-model` 用它把精确有理数写成小数、科学记数与工程记数：输入是 kalyx 输出行里的精确整数或分数，可以有上千位，要做整数除法、舍入与进位。写数时舍入取最近、平局取偶；这只用于写数，坐标仍照决策 4。
    - 不自己写：它已经随 kalyx 在锁文件里，版本相同，不多带代码；自己写任意精度的除法与进制转换，要另外测一份同样的东西。
    - 其余外部包新增 0 个。放行表的包数不变，只是下列 5 项的 `crates` 各加 `kosmo-math-model`，`framework/allowlist.toml` 与 `desktop/allowlist.toml` 两份都改：`autocfg`、`libm`、`num-bigint`、`num-integer`、`num-traits`。

### 锁定面对照（D4）

40. **20 行逐条对照，冲突 0（规则推出）。** ADR-0043 决策 1–8 都只细化或不变，停止条件 (2) 没有触发。改到旧条文的都写在“关系”中：L2 与 L3 对 ADR-0043 决策 9、10、15–17 与 ADR-0044 的同一处只增例外与字段，0.2 已有的操作行为不变；L7 收窄 ADR-0045 决策 39 第 2 点的一句。

    | 锁定面 | 结论 | 本 ADR |
    | --- | --- | --- |
    | L1 编辑结构与呈现树 | 细化 | 决策 13–25 |
    | L2 版本 | 细化；ADR-0043 决策 9 的一句加一个例外 | 决策 33–38 |
    | L3 作业层 | 只增：字段、方法，以及会改上下文的作业怎样取消 | 决策 26–29 |
    | L4 事件记录 | 不变 | — |
    | L5 平台边界 | 不变；会话在工作线程上，核心库仍不用线程 | — |
    | L6 框架架构 | 只增 | 决策 21、30–32、38 第 1 条 |
    | L7 渲染、文字与确定性 | 细化：加第三款字体、CFF 与回退次序；ADR-0045 决策 39 第 2 点的“版面不读轮廓”收窄到文字，数学排版读墨迹盒，仍是 26.6 定点、各主机相同 | 决策 4、5、9–12、24 |
    | L8 显示协议 | 不变 | — |
    | L9 可信核心分界 | 不变 | — |
    | L10 端口 | 不变 | — |
    | L11 仓库布局 | 不变；`kosmo-math-layout` 按布局表登记一行，F0 层 | 决策 1 |
    | L12 键位、重复与停止键 | 不变 | — |
    | ADR-0043 决策 1（根块、解析共用） | 细化：一个解析器，给出运算树 | 决策 14 |
    | 决策 2（稳定的节点标识） | 细化：撤销放回原标识，分配仍不复用 | 决策 22 |
    | 决策 3（光标、片段与选区） | 细化：阅读次序、跨块扩大 | 决策 13、17、20、21 |
    | 决策 4（空位与完成性） | 不变；空槽位照旧是显式空位 | — |
    | 决策 5（结果不改编辑结构） | 不变；只读字符块与编辑缓冲区分开 | 决策 25 |
    | 决策 6（二维模板的槽位） | 细化：六种模板 | 决策 13、15、16 |
    | 决策 7（呈现树与版面查询） | 细化：17 种节点；结果一侧的（块，子项区间）取自只读字符块 | 决策 24、25 |
    | 决策 8（三种版本与判定） | 细化：上下文开始变化；提交标识是组号 | 决策 33、38 |

## 不采纳的方案

1. **用 `formel`。** 理由在决策 1 的表。它以后支持定点或 `f64` 坐标、能关掉 `std`、给出版面查询，并且半年内没有不兼容的改动时，可以再看（复核条件第 1 条）。它的 254 个对照 TeX 的数值可以在仓库外作对照。
2. **照字面用 MathML Core。** 上标位移、根号与拼装有效条件三处照字面排出来明显不对，依据在规则表。
3. **键入运算符时自动离开分母或指数。** 能省一次右键，但 1/(2+x) 这样的式子就要先写括号，光标也会在用户没有要求时跳走。`kosmo/0.3/F03/T01` D6 请负责人试用，要改时走计划变更。
4. **拆除分式时把分子分母并在一起。** 1/2 会变成 12，是另一个数。
5. **叶子带版本号，由控件维护。** 忘了加号就画出旧内容，测试很难查到。
6. **补算时逐次抬高限额。** 用时没有上界，同一次操作在不同条目上快慢悬殊。
7. **撤销时逐个改回旧值。** 理由在决策 38 第 5 条。
8. **把已提交的定义在取消时撤回。** kalyx 不支持；由 kosmo 重放来做，则取消一次要重跑整页定义，而且取消与完成仍可能交错。

## 未改变的事项

- ADR-0043 的其余决定、ADR-0045、显示协议与可信核心。
- 0.3 不做：矩阵编辑、程序块、下标输入、LaTeX 与 MathML 导出、双向文字、指点输入。
- 留给实现任务在开工记录写定：引擎的节点数与段数上限、撤销的字节上限、上下文记录的上限、历史操作与上下文命令的按键。
- 各签名定的是名字、职责与单位；实现时可以加私有字段与有缺省实现的方法，改名或改义要登记发现。

## 后果与取舍

**得到的。** 排版逐字节可重现，不带新的外部包；一个解析器取代现有的多处重复切分；布局、绘制与按键用同一份盒；近似与精确互不阻塞；撤销变量要么整个成功，要么什么都没变。

**付出的。**

- 自己维护 3,000–5,000 行排版代码与规则。
- 逐键键入 `1/2+1/3` 要多按一次右键，0.2 的事件脚本要补键。
- 近似作业的工作量上限是精确作业的 100 倍，最坏用时要到 `kosmo/0.3/F07/T01` 才量。
- 撤销一次变量改动要重放整页的定义，定义多而慢时撤销也慢，超时就不能撤销。
- 取消一个还没开始的定义，要等后端报完才显示已取消，比取消求值多等一轮。
- 选定的字体以后缺符号时，要再配回退字体或换字体，带公式的像素金样都要重做。

## 复核条件

1. `formel` 或别的现成引擎满足“不采纳的方案”第 1 条所写的各项时，复核决策 1。
2. 数学字体的上游发布新版，或 0.3 之后要画的字符有字体所缺的，复核决策 9 与 11。
3. kalyx `v0.3.0` 标签上的操作数、会话、近似或值编码与决策 26、28、29、33–38 不同，或标着“待 kalyx 定”的两处有了结果、`kalyx/0.3/F05/T05` 定下名字时，由 `kosmo/0.3/F07/T00` D2 写明，改判据走计划变更。
4. kalyx 有了会话快照或事务，复核决策 38 第 5 条。
5. kosmo 接受 `2x` 这样的并置时，复核决策 7 的省略乘号一行。
6. 负责人试用后要改离开槽位的规则，复核决策 17。
7. 量到近似作业超过 1 秒，复核决策 34 的数值。

复核结论写入新的 ADR，不追改本 ADR。

## 执行与证据

- 本 ADR 随 `kosmo/0.3/F00/T01` 批 1 的 PR 合入，同一 PR 填规则表的 `choice` 与 `reason` 两列，加运算符表，在 ADR-0043 与 ADR-0045 页首各加注记。批 2 把规则与签名写进 kosmo 的 `docs/architecture.md` 与 `docs/scope.md`。
- 工件目录 `artifacts/kosmo/0.3-f00-t01/`：`research/` 是五份核对报告与数据，`prototype/` 是原型，`specimen/` 是样张。重做样张：`heavy.sh --short tools/specimens.sh`；重算决策 4、5、31、35 的数值：`python3 -I tools/numbers.py tools`；穷举次序用两个小模型：`python3 -I tools/order_model.py 16 11`（决策 28、29，11,134 个状态），把决策 29 的排队中取消改回旧规则就有违例，最短的是“定义、工作线程做完、取消”；`python3 -I tools/order_model2.py 12`（决策 33、35–38，含等着的一条、极坐标、上下文命令与取消键，1,283,407 个状态），另以 `--without` 各去掉五条规则之一，每次都有违例；两个模型在规则齐全时违例都是 0；字体准则：`research/fonts/work/` 中的 `criteria.py`、`asm.py`、`cov.py`（都以 `python3 -I <脚本> <该目录>` 运行）与 `probe.sh`（轮廓坐标），结果是 `research/fonts/` 的 `criteria.tsv`、`assembly.tsv`、`files.tsv`、`outline-probe.tsv`。
- 给下游的输入，不改各任务的判据：
  - `kosmo/0.3/F02/T00`：决策 21 的 `Context::measured` 与 `defer`、决策 30–32。
  - `kosmo/0.3/F02/T01`：决策 8–12。`kosmo/0.3/F02/T02`：决策 1–6、24。`kosmo/0.3/F02/T03`：决策 7、14、24、25。`kosmo/0.3/F02/T04`：决策 24 中 `kosmo-math-controls` 接两边的一段。
  - `kosmo/0.3/F03/T00`–`T02`：决策 13–23。
  - `kosmo/0.3/F05/T00`：决策 27、33、35、36，38 末尾的取消表；`kosmo/0.3/F07/T01`：决策 33–37。
  - `kosmo/0.3/F06/T00`：决策 39。`kosmo/0.3/F07/T02`：决策 26、28、29、38。`kosmo/0.3/F07/T04`：决策 29。
