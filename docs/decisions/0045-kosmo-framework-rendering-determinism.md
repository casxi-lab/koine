---
kind: adr
date: 2026-11-13
status: accepted
projects: [kosmo]
relations:
  - {type: implements, adr: ADR-0033, part: "决策 31 的 L6、L7"}
  - {type: within, adr: ADR-0033, part: "决策 16 的 A3 (a)；决策 33 的 B11、B13、B20、B21、B30、B37、B41、B50、B51、B55、B59、B60"}
  - {type: implements, adr: ADR-0043, part: "决策 7、决策 8 第 5 点、决策 19、决策 20 与锁定面核对对齐第 1 项留给 L6、L7 的各项"}
  - {type: reinterprets, adr: ADR-0043, part: "锁定面核对对齐第 1 项中“框架的事件循环在回报到达时调用作业层的 poll”"}
  - {type: reinterprets, adr: ADR-0043, part: "决策 19 中“经无头框架与无头服务器两处运行的脚本只含按下与释放”"}
  - {type: reinterprets, adr: ADR-0043, part: "决策 21 中“无头后端的输入是 L4 的交付层脚本”"}
  - {type: reinterprets, adr: ADR-0044, part: "决策 2 中“框架的事件循环在回报到达时调用作业层的 poll，这一要求不变”"}
delivers: [kosmo/0.1/F00/T02#D1, kosmo/0.1/F00/T02#D2, kosmo/0.1/F00/T02#D3, kosmo/0.1/F00/T02#D4, kosmo/0.1/F00/T02#D5]
basis: [progress/history/kosmo/2026-11-13-f00-t02-start.md]
---

# ADR-0045：kosmo 0.1 的框架架构与渲染、文字和确定性规则

- 日期：2026-11-13（America/Los_Angeles）；负责人的决定于 2026-11-13 经提问工具作出（Q1–Q35 与另六项确认，见“依据”与文末“负责人的回答”）。
- 编号：0045。起草时 main（`5bb064f`）上最大的编号是 0044，修订时（`f22ef3f`）与定稿时（`3b869cb`）仍是；定稿时核对，本机各 casxi-build worktree、本地分支与 origin 的分支都没有占用 0045 的草稿。检查脚本要求编号连续，开 PR 与合并前再查一次，先合并者取号。
- 状态：accepted；负责人 2026-11-13 经提问工具批准（文末“负责人批准”一行）。标签：
  - “负责人已定”加出处：来自“依据”所列的既有决定或开工记录，不再比较；
  - “负责人已定（Qn，日期）”：负责人对第 n 题的回答；所选候选在候选表加粗、标“（所选）”，未选的列在“不采纳的方案”；同一题各候选共有的规则随该题确认；
  - “负责人已定，Qn 按推荐一并确认（第 m 项）”：已定输入之内、候选差别小的取舍与读法（Q2、Q11、Q18）、只出自研究推荐的项（Q33）与修订补写的细则（Q35），由一并确认题确认（先例：ADR-0043 的 Q16）；
  - “规则推出”：由已定输入、已冻结的任务行或所锁工具链与依赖的文档推出。
  - 修订时新增的五题在协调记录中称 R1–R5，本 ADR 编为 Q31–Q35，与框架规则 R1–R11 无关。
- 后续变更：2026-11-16 [ADR-0052](0052-krepi-long-term-plan.md)（krepi 长期规划）改变按 krepi 现行阶段号写的三处的读法：平台后端接口在“krepi 0.4”冻结为 v1 的两处读作 krepi 0.8（稳定契约）；“krepi 0.3「存储栈」之后”读作该条目所在的 krepi 0.6，只读系统映像在 0.5（ADR-0052 决策 25、39）。其余按 krepi 现行阶段号写的句子照 ADR-0052 决策 25 的通则读。kosmo 的页由 kosmo 的计划变更改写。原文保留决策历史，正文不改。2026-12-08 计划变更（OD-U111，[计划变更](../../progress/history/kosmo/2026-12-08-f05-t01-plan-change.md)，UD-87）：决策 38 与决策 50 的局部重画在实现中采用目标尺寸整帧记录加 `RasterizerSettings::offset` cut-out（`kosmo@aca7fb7:framework/render/src/vello.rs`，逐字节相同、L7 不变），参考帧时间测量留目标全集 0.3 的 Z14，正文不改。2026-12-23 [ADR-0112](0112-kosmo-masonry-review.md) 复核了决策 52 的条件：条件照字面成立，结论是继续自建、不改用 Masonry；决策 52 的“判定”与“不改 ADR-0033 的条件”一句、锁定面核对表 L6 一行中的同一条件、复核条件第 1 条，由该 ADR 决策 5 的新条件替换，“复核的内容”与“何时去查”不变。正文不改。2026-12-23 [ADR-0113](0113-kosmo-two-dimensional-math.md)（kosmo 二维数学与计算流程的补充）修订决策 39 第 2 点的一句“版面不读轮廓”，正文不改：文字的版面仍不读轮廓，只有数学排版读字形的墨迹盒；它只对 26.6 整数取最小与最大，各主机相同（ADR-0113 决策 24）。同一决策第 1 点的“CFF 轮廓转入时按决策 43 第 2 点量化一次”不变，所锁字体库给出的坐标已是 1/64 像素的整数倍，这一次不改变任何值（ADR-0113 决策 10）。2026-12-23 计划变更（OD-U143，[计划变更](../../progress/history/kosmo/2026-12-23-partial-redraw-plan-change.md)）：决策 2 第 6 遍“对更新区域生成显示列表”读作这一遍之内先生成整份显示列表，再与上一份比较得出更新区域，光栅化与呈现仍只限更新区域；现有代码在画面有变化时本来就生成整份列表。八遍的数目与先后、L6 与 L7 的接口都不变，由 `kosmo/0.3/F02/T05` 实现，正文不改。2026-12-23 `kosmo/0.3/F08/T00`（[记录](../../progress/history/kosmo/2026-12-23-f08-t00-close.md)，UD-51）：目标全集 0.3 的 Z04 开工时 `krepi/0.1/F05/T00` 仍为 PLANNED，交叉构建没有做；决策 51、“风险”第 1 条与复核条件第 3 条所指的“目标全集 0.3 的 Z04”改读作目标全集 0.4 的 I08，在它实例化时做一次；失败或要改特性、换包才能构建时复核决策 38、40、45 与放行条目，这一点不变；`krepi/0.1/F05/T00` 在那之前完成也不提前做。正文不改。
- 依据：
  - 负责人 2026-11-13 开始推进本任务（开工记录）。本任务经提问工具的回答，原文在项目组工件目录 `kosmo/0.1-f00-t02/decisions.md`，不入库：平台接口清单「冻结 10 项，按 trait 计 (Recommended)」；Pi 5 测量「原则同意，脚本写好后再确认 (Recommended)」与命令的确认「确认，现在就做 (Recommended)」；本 ADR 35 题的回答与 S6 按钮文字的认可（见“负责人的回答”）。四题取非推荐项：Q19「G2-b vello_cpu 0.4.0」、Q23「再加 Argb8888 预乘」、Q25「改用纯 Rust 实现」、Q28「经平台接口 P8 读取」。
  - 负责人 2026-11-09 的回答（ADR-0033；原文在项目组工件目录 `kosmo-long-term-2026-11-08/decisions.md`，不入库）：A3「(a)」自建路线；B 组「74 条整体接受（推荐默认）。」本 ADR 用到 B11、B13、B20、B21、B30、B37、B41、B50、B51、B55、B59、B60（ADR-0033 决策 33 的表）。
  - 任务行 `kosmo/0.1/F00/T02`（[0.1 阶段计划](../../plans/kosmo-0.1.md) @ `946a28a`）与 [开工记录](../../progress/history/kosmo/2026-11-13-f00-t02-start.md)：D1 分母 21（平台接口 10 项、R1–R11），决策项 A1–A11、G1–G10，候选库，D3 的 6 个场景（数据文件 `progress/data/kosmo-0.1/f00-t02-*.tsv`，下文“开工数据”）；纳入 UD-38 的 L7 一半，拒绝 UD-40，登记 UD-46。
  - 研究：`docs/research/kosmo-target/` 的 w、i、k、g、z、c、s 各域，按“文件 @ 提交”引用，不改研究文档。
  - 起草稿、级 0 评审与修订记录、核对脚本、原型与测量的原始数据在项目组工件目录 `kosmo/0.1-f00-t02/`（下文“工件目录”），不入库。
- 关系：
  - 落实 [ADR-0033](0033-kosmo-long-term-plan.md) 决策 31 的 L6、L7，在决策 16 的 A3 (a) 与所列 B 组各条之内选择；ADR-0033 正文不改，不加注记。
  - 写定 [ADR-0043](0043-kosmo-edit-structure-versions-jobs-events.md) 留给 L6、L7 的各项（背景第 2 条）。
  - 改变读法：ADR-0043 对齐第 1 项与 [ADR-0044](0044-kosmo-host-stub-single-worker.md) 决策 2 的“在回报到达时调用作业层的 `poll`”（决策 15，Q6、Q31）；ADR-0043 决策 19 的“两处运行的脚本只含按下与释放”与决策 21 的“无头后端的输入是 L4 的交付层脚本”（决策 30、28，Q34）。两个 ADR 的正文不改，“后续变更”一条随本 PR 加注记。
  - 交付 `kosmo/0.1/F00/T02` 的 D1–D5（批 1），D6 的 kosmo PR 在批 2。不改其他任务的判据：给下游的事项分为读法、建议与新义务，新义务登记为发现 UD-47–UD-51（Q32，见“执行与证据”）。
- 基线：casxi-build main@`18a0d8e`，行号按它，到定稿时的 origin/main@`3b869cb` 所引文件未变；`progress/projects/kosmo-0.1.md` 的行号按本 PR 的树；任务行冻结在 `946a28a`。kosmo@`145628c`。crates.io 包引作 `包@版本:路径:行`，标准库引作 `rust-src@1.99.0:路径:行`。
- 公开性：本 ADR 在私有的 casxi-build 中。批 2 写进 kosmo `docs/architecture.md` 的文字按 `kosmo@145628c:AGENTS.md`：英文，不写计划、任务、决策、锁定面与代码编号，不写私有仓库名；推送前对每个提交的树与说明做私有仓库名检索，0 命中。

## 背景

1. **为什么先定。** L6 的首个代码在 `kosmo/0.1/F06/T00`、`kosmo/0.1/F06/T04`（`plans/kosmo-0.1.md:93`「`kosmo/0.1/F06/T00`、`kosmo/0.1/F06/T04`」），L7 的在 `kosmo/0.1/F06/T01`、`kosmo/0.1/F06/T02`。锁定之后改动是计划变更或 ADR（`docs/decisions/0033-kosmo-long-term-plan.md:253`「以后改动它是计划变更或 ADR」）；交付计划写作 `plans/kosmo.md:199`「以后改动它经负责人 ADR」，本 ADR 取较严的后者，下文“L6、L7 的改动程序”都指它。
2. **已定输入。**
   - 路线：`docs/decisions/0033-kosmo-long-term-plan.md:154`「kosmo 自写框架核心（控件树与遍数、事件、焦点、命令、撤销、版本化结果槽、单线程事件循环、平台接口与后端、测试库）与控件库」；光栅化「放在 kosmo 自己的接口之后」；带 Masonry 的复核条件。
   - 设备上单线程（B30）；许可集合与构建脚本（B20）；不改动的 OFL-1.1 字体（B21）；不带中日韩字体（B59）；像素金样以托管 CI 为权威（B37）；每项 ≤3 个候选、≤1 个原型、原型不进 kosmo（B13）；Pi 5 的参考数据已授权（B41）。
   - ADR-0043 留给本 ADR 的：坐标的数值表示与无障碍接入点（决策 43、32）、结果槽调用的判定（决策 9）、框架时钟的语义（决策 12–14）、非键盘行与文本格式（决策 30）、`HashMap` 的确定性（X4）、字体的取入方式（决策 48），原文见各决策；ADR-0044 保留的要求见决策 15。
   - 开工记录：平台接口清单 10 项、只减不增（`progress/data/kosmo-0.1/README.md:20`「此后只减不增」）；R1–R11 的出处与核对在 `f00-t02-d1-rules.tsv`；决策项与候选在 `f00-t02-d1-decisions.tsv`、`f00-t02-d2-items.tsv`、`f00-t02-d2-libraries.tsv`；D4 取后一结果。
3. **限制与核对。** 只定 L6、L7。每个决策项都有已定输入之内的候选，每项 ≤3 个（开工数据写 ≤2 个的照办）；原型 1 个。没有决定改 L1–L5、L8–L12、ADR-0033 的已定内容或 29 个 crate；会触发停止条件的非推荐项 A5-(a)、(b)（改 L3，`progress/history/kosmo/2026-11-13-f00-t02-start.md:58`「某决策只能改动他行锁定面或 ADR-0033 的已定内容才能成立。」）与 A4-b（与冻结的 `kosmo/0.1/F06/T06` D4 冲突）都未被选。
4. **测量。** 原型的属性实测（M1–M15）、本机测量与 Pi 5 测量都已在 2026-11-14（UTC）做完：Pi 5 的数字记入决策 50，本机的数字写入批 1 的 [历史记录](../../progress/history/kosmo/2026-11-13-f00-t02-batch1.md)（本机核对），本 ADR 只引用其结论；都只作参考、不进收据（B41）。负责人在数字填入之后回答 Q19、Q26。定稿时以依赖解析补测了 AccessKit 与不开 `text` 的 vello_cpu（决策 34、38）。没有数据的项写“未测”与原因。

## 决策

### D1 架构（L6）

#### A1 范式与遍数

1. **范式：保留式控件树为核心，上加带 key 的声明式视图，应用逻辑用 Elm 式消息与 Effect（负责人已定（Q1，2026-11-13），A1-a；路线负责人已定，A3 (a)）。**
   - 应用是一个模型加两个函数：`update` 按消息次序逐条处理，是唯一改模型之处，输出 Effect（决策 7）与定时请求（决策 13）；`view` 只读模型、返回视图树。两者都拿不到平台接口、执行端口与控件树。
   - 框架持有控件树（决策 5、6）。视图树与上一轮按 key 比对，只以增、删、改作用于控件树；同一父节点下 key 与类型不变的控件保留标识。
   - 控件只持有呈现状态（滚动偏移、光标闪烁的相位一类）；应用状态、编辑结构与结果都在模型中（Q1 题干写明）。编辑结构的实例在 0.1 为 Scratchpad 的当前行（`kosmo/0.1/F03/T00`），公式编辑控件（`kosmo/0.1/F06/T06` D2）把按键变为编辑操作的消息，不自持一份。这取研究 `docs/research/kosmo-target/w-framework-core.md:179`「应用状态不放在控件里；控件只持有呈现状态（滚动位置、悬停），R7 的重建才便宜。」，不取 `docs/research/kosmo-target/w-framework-core.md:76`「未提交的编辑缓冲（编辑结构、文字框，归控件）」。R9 的“编辑模型归各控件”读作类型与操作归各控件族（决策 36）；`kosmo/0.1/F06/T06` 的“包住 `kosmo-math-model`”读作控件依赖并显示编辑结构、发出编辑操作（负责人已定，Q33 按推荐一并确认（第 10 项））。
   - 0.1 不做细粒度信号。即时模式不作候选：`docs/research/kosmo-target/w-framework-core.md:117`「R1“绘制只读视图模型”就无法由类型保证」。

2. **一轮八遍，次序固定（负责人已定，Q2 按推荐一并确认（第 1 项）；依据决策 1 与 `docs/research/kosmo-target/w-framework-core.md:167`「遍数与次序固定：事件、应用的 `update`、视图重建、布局、绘制、无障碍、呈现。」，在 `update` 之后插入 Effect 一遍）。**
   1. 事件：按此次序把本轮取得的输入排进消息队列（发给控件的经分派与控件的事件处理，决策 16）：上一轮 Effect 的回执（决策 7）；输入事件（决策 16、18）；平台的其他事件（焦点、surface 变化，P2）；作业回报（决策 15）；到期的定时器（决策 13）。
   2. 更新：对每条消息按次序调用一次 `update`；作业回报的消息由 `update` 带持有者的状态交给结果槽（决策 9）。
   3. Effect：按产出次序交给执行端口（决策 7、8）。
   4. 视图重建：本轮处理过消息时调用一次 `view` 并比对；只有呈现状态变化时跳过。
   5. 布局：只对脏子树（决策 3）。
   6. 绘制：对更新区域生成显示列表（L7）。
   7. 无障碍：产出树的增量（决策 32、33）。
   8. 呈现：有更新区域时经 P6 提交。
   - 每遍只读前面各遍的产物；本轮 Effect 之后产生的回执、回报与到期定时器排到下一轮。
   - 回执排在最前是推出的：回报若先于它的受理回执处理，L2 的判定会因“最近一次提交”尚未更新而把它判为已被取代。输入排在回报之前是起草时的选择：同一轮里用户的编辑先改源版本，同一轮的结果按改后的版本判定，不会先显示为当前、随即变旧。
   - 首个代码：事件到视图重建在 `kosmo/0.1/F06/T00`；绘制在 `kosmo/0.1/F06/T01`；布局在 `kosmo/0.1/F06/T03`；呈现在 `kosmo/0.1/F06/T04`；无障碍在 `kosmo/0.1/F06/T05`。

3. **布局遍的协议（负责人已定，Q2 按推荐一并确认（第 2 项）；依据 `docs/research/kosmo-target/w-framework-core.md:313`「约束向下、几何向上，父节点决定子节点的位置」与 `plans/kosmo-0.1.md:293`「行、列、滚动与基线对齐」）。** 父节点向子节点传最小与最大尺寸，子节点报尺寸与可选的基线，位置由父节点定；布局只读视图模型、显示参数与文字度量，是纯函数（`plans/kosmo-0.1.md:293`「布局是纯函数」）。只对脏子树重新布局，只依赖父约束就能定尺寸的节点是边界；滚动只改偏移；溢出在布局结果中标明，不静默裁掉。坐标用决策 43 的 26.6，越界时整次布局返回可区分的错误（决策 43 第 2 点）。0.1 只有行、列与滚动，自写，不加通用布局库（`docs/research/kosmo-target/w-framework-core.md:350`「0.1 的第一个消费者只要行、列与滚动」）。

4. **控件层的边界（负责人已定，Q2 按推荐一并确认（第 3 项）；依据 `docs/decisions/0033-kosmo-long-term-plan.md:154`「复核条件：Masonry 发布带 CPU 渲染的版本时，复核通用控件层是否改用 Masonry。」与 `docs/research/kosmo-target/w-framework-core.md:182`「控件层与平台接口、显示列表之间的边界保持干净，使 Masonry 复核成立时可以只换控件层」）。** 控件经上下文只接触事件值、本控件的标识与呈现状态、作为值输出的消息与请求、布局约束与结果、显示列表的构造（L7）与无障碍节点（决策 32），拿不到平台接口、执行端口与模型的可变引用；平台接口与后端只接触 surface、像素缓冲与按值交回的事件，不认识控件；渲染只读显示列表。推论：Masonry 复核评估的改动限于控件层（控件树、控件接口与基础控件），视图层、结果槽、事件循环、平台接口与显示列表不在其内；Masonry 接不到这条边界上本身是复核结论的一部分（决策 52、“复核条件”第 1 条）。

#### A2 控件树

5. **控件存于 `kosmo-ui` 自有的槽位表，标识为（槽位，代次）（负责人已定（Q3，2026-11-13），A2-a）。** 标识（暂名 `WidgetId`）由 `u32` 槽位与 `u32` 代次组成，可无损装入 `u64`（决策 32）。删除控件时槽位代次加 1、放回空闲表，空闲表按后进先出取用，同一操作序列得到相同的标识序列。查找时比较代次，不符即不存在；事件、定时器与无障碍动作指向不存在的控件时丢弃并计数（同决策 18 的口径）。代次将越过上限的槽位退役，不回绕：`docs/research/kosmo-target/w-framework-core.md:79`「代次只增不回绕」。控件标识只在框架内使用，不进应用模型、作业请求与区域状态：`docs/research/kosmo-target/w-framework-core.md:79`「视图模型不含指针或句柄」。

6. **树的结构、遍历与上限（负责人已定，Q2 按推荐一并确认（第 4 项）；依据 `docs/research/kosmo-target/w-framework-core.md:80`「遍历次序固定，只用有序容器」与 `docs/research/kosmo-target/w-framework-core.md:81`「每个队列、缓存、历史、撤销栈与树的规模有上限；超限时可区分地拒绝，或截断并在视图上标明。」）。**
   - 一个根；每个控件记父标识与有序的子标识表，次序即视图树中的次序。布局、绘制与无障碍按先序遍历，不按槽位表；控件树不用散列容器（X4）。
   - 控件数与树深有上限，数值由 `kosmo/0.1/F06/T00` 的开工记录写定；视图重建先算出所需的新槽位数，超限时整轮不改控件树，报可区分的错误，不 panic。
   - 树不变式由 `kosmo/0.1/F06/T00` 的开工记录冻结（`plans/kosmo-0.1.md:290`「开工记录冻结 N 条树不变式」）。建议（不约束该任务）至少含：父子互指一致；无环；每个活控件恰在树中一处；遍历次序与子表一致；旧标识查不到控件；整棵重建与逐轮增量得到同一棵树（R7）。

#### A3 Effect 与版本化结果槽

7. **Effect 是 `update` 的输出值，由事件循环在更新遍之后统一执行（负责人已定（Q4，2026-11-13），A3-a）。**
   - `update` 与控件的事件处理把 Effect 写进输出，事件循环按产出次序交给执行端口（决策 8）；`update`、控件与绘制入口都拿不到执行端口。
   - 0.1 的 Effect 只有提交作业（请求由应用构造，类型是执行端口的关联类型）与取消作业（以受理回执中的提交标识指称），调用者是 `kosmo/0.1/F07/T00` D2 经框架重放的 R04 例 1（`plans/kosmo-0.1.md:308`「R04 例 1 的两种情形（同 `kosmo/0.1/F03/T01` D1）经无头后端运行入库的事件脚本」）。枚举标 `#[non_exhaustive]`，以后的种类（语义编辑、应用发起的退出）经 L6 的改动程序加入。
   - 回执：执行端口对提交同步给出受理（带提交标识）或拒绝（L3 的拒绝种类），事件循环把回执作为消息排在下一轮事件遍之首；区域按 L2 只在受理时更新“最近一次提交”。取消不产生给应用的回执，L3 的受理报告只写进事件处理记录，终态照常经作业回报到达。
   - Effect 与回执逐条写进事件处理记录（`kosmo/0.1/F06/T00` D4）；Scratchpad 的提交怎样接上登记为发现 UD-48（Q32）。

8. **执行端口在 `kosmo-ui`，`kosmo-ui` 不依赖 `kosmo-jobs`（负责人已定，Q2 按推荐一并确认（第 5 项））。**
   - `kosmo-ui` 定义执行端口（暂名 `JobPort`）：提交、取消与取回报，请求、提交标识与回报是关联类型；取回报同时给出经它受理、尚未交出终态的作业数，供决策 15 定截止。`kosmo-ui` 不依赖 `kosmo-jobs` 与 kalyx：控件 crate 建在 `kosmo-ui` 之上，而 `plans/kosmo-0.1.md:296`「`kosmo-math-controls` 不依赖 kalyx 与 `kosmo-jobs`」，ADR-0043 把间接依赖也读作违背（`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:454`「`kosmo-math-controls` 经它间接依赖 `kosmo-jobs`，违背 `kosmo/0.1/F06/T06` D4“不依赖 `kosmo-jobs`”的用意」）。
   - 0.1 中执行端口由装配处在作业层上实现，分别调用 L3 的 `submit`、`cancel` 与 `poll`，不调用 `wait`；所在的 crate 由 `kosmo/0.1/F07/T00` 定（读法：它的装配），预期为 `kosmo-calc`，不得是 `kosmo-ui` 或控件 crate。执行端口不是平台接口，不计入 trait 清单。

9. **结果槽（分界负责人已定，ADR-0043 决策 8 第 5 点：`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:99`「`kosmo-ui` 的结果槽（F1，向下依赖）调用同一个函数，不另写」；接口负责人已定，Q2 按推荐一并确认（第 6 项））。**
   - 结果槽（暂名 `ResultSlot`）在 `kosmo-ui`，对结果值与提交标识泛型，保存至多一个结果及其三种版本与提交标识；一个区域一个槽，0.1 只有计算器的输入区。槽的实例在应用模型中，与区域的持有者并列。
   - 区域的当前版本与最近一次被受理的提交由区域的持有者保存（0.1 预期为 Scratchpad），交付与取显示时传入。读法：`plans/kosmo-0.1.md:290`「结果只在版本等于槽的当前版本时写入」中“槽的当前版本”读作持有者传入的区域当前版本。
   - 交付只在更新遍：`update` 处理作业回报的消息时带持有者的状态调用槽的交付（决策 2），同一轮的受理回执因此总已先更新“最近一次提交”。结果交给 L2 的旧结果判定，“当前”的写入槽并交还调用者写进记录，其余原样交还，按 L2 写进所属提交的记录或计入丢弃数（ADR-0043 决策 9）；交还值标 `#[must_use]`。
   - 显示：结果视图只从槽取显示值（空、当前、旧版本），结果视图控件（`kosmo/0.1/F06/T06` D3）只接受这个值。槽的操作不接受编辑结构与光标的引用（`plans/kosmo-0.1.md:290`「结果写入不改编辑状态（1 例）」）。
   - 槽与 Scratchpad 互不依赖：`kosmo-scratchpad` 先于 `kosmo-ui` 写成，终端路径不经框架（`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:162`「终端路径不产生事件记录，不经共享类型 crate 与框架运行时」），两者在 `kosmo/0.1/F07/T00` 的装配处接上。

10. **改变共享值的出口只留位（负责人已定，Q2 按推荐一并确认（第 7 项）；依据 R10 与 B60 `docs/decisions/0033-kosmo-long-term-plan.md:338`「kosmo 不建自己的内存文档后端，只用脚本化替身开发与测试界面逻辑」）。** 0.1 的 Effect 没有改变共享值的种类，`kosmo-ui` 也不提供写共享值的接口；以后唯一的出口是经文档服务提交语义编辑的一种 Effect（0.4 的 W15），经 L6 的改动程序加入。

#### A4 单线程事件循环与时钟注入

11. **单线程；事件循环分为一轮函数与外壳（单线程负责人已定，B30，`docs/decisions/0033-kosmo-long-term-plan.md:308`「kosmo 的应用在设备上用单线程事件循环，作业经 Job 服务异步进行」；分层负责人已定，Q2 按推荐一并确认（第 8 项））。**
    - 框架只在调用 `run` 的线程上运行，`kosmo-ui` 不建线程（L5）；平台接口与后端不要求线程（`docs/research/kosmo-target/i-platform-integration.md:33`「平台接口与后端都不得要求线程。」），不回调进应用代码（`docs/research/kosmo-target/i-platform-integration.md:68`「等待有截止时间，事件以值交回，后端不回调进应用代码」）。
    - 一轮函数（`kosmo-ui`，首个代码 `kosmo/0.1/F06/T00`）分两步，都不读时钟、不等待、不调用端口。前一步：输入本轮时刻（`MonoTime`）与本轮的事件、回报与回执，执行事件遍与更新遍，输出 Effect。后一步：执行视图重建遍到无障碍遍，输出更新区域、显示列表、各 surface 的无障碍增量、下一个截止时间（决策 13）与事件处理记录。
    - 外壳 `run`（`kosmo-ui`）在第一轮之前经 P8 取字体（决策 48），之后每轮依次：以本轮截止经 P2 等待；读一次 P3；经执行端口取回报；调用前一步；把 Effect 交给执行端口；调用后一步；按 surface 经 P9 推送增量；有更新区域时光栅化（L7）并经 P6 呈现。外壳另给单轮入口（暂名 `run_round`），供驱动方逐轮推动（决策 28、29）。
    - 等待的截止：有待处理的回执或消息时不阻塞；否则取定时器与决策 15 的轮询截止中较早的一个；都没有时无限期阻塞（`docs/research/kosmo-target/w-framework-core.md:637`「没有截止时间也没有帧请求时，事件循环无限期阻塞在平台接口的等待上。」）。
    - 读法：`kosmo/0.1/F06/T00` 的“单线程事件循环与应用骨架”读作一轮函数与应用的 trait，“时钟注入”读作时刻由调用者按轮传入，D4 的脚本由测试逐轮喂给一轮函数。`run` 要用 `kosmo-platform`，不能在先于 `kosmo/0.1/F06/T04` 的 `kosmo/0.1/F06/T00`；`kosmo/0.1/F06/T04` 的任务行又只列 `kosmo-platform`、`kosmo-backend-headless` 与 `kosmo-testkit`，所以谁写 `run` 与单轮入口是新义务，登记为发现 UD-49（Q32）。
    - 持有线程：L3 的持有线程就是 `run` 所在的线程；事件循环只经执行端口调用非阻塞操作，作业运行时输入、编辑与停止仍可用（`kosmo@145628c:AGENTS.md:29`「Keep input, editing and the stop control usable while jobs run.」）。

12. **框架时钟 P3 与作业层的时钟端口是两个 trait，由装配处接到同一来源（负责人已定（Q5，2026-11-13），A4-a；读数类型 `MonoTime` 为 L4 所定，时钟语义归 L6：`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:153`「框架时钟的语义（谁推进、定时与超时）仍归 L6」）。**
    - P3（`kosmo-platform`）只读，读数为 `MonoTime`，只在事件循环的线程上读，不要求 `Send` 与 fork。作业层的时钟端口照 L3 不改：`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:134`「作业层构造时注入一个单调时钟端口（`u64` 纳秒，`Send`，可 fork，单位同 kalyx `Clock`）」。
    - 装配处给两者接同一个来源：无头后端与测试用一个虚拟时刻源，驱动方推进它；显示服务器客户端后端用边界 crate 中构造的同一个真实单调时钟（`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:158`「真实时钟只在边界 crate 中构造」）；设备上接到 krepi 的时间（`docs/research/kosmo-target/w-framework-core.md:631`「设备上的单调时钟来自 krepi 的时间机制，经平台接口交给框架」），形状不在本 ADR。
    - 核对（建议）：一致性套件（`kosmo/0.1/F06/T04` D1）只核对虚拟时刻源推进后与 P3 读数相同，不引用作业层的时钟端口；接上作业层时钟之后读数相同的用例宜放在装配处的测试（`kosmo/0.1/F07/T00` 定）。

13. **定时器与下一个截止时间（负责人已定，Q2 按推荐一并确认（第 9 项）；依据 R8 与 `docs/research/kosmo-target/w-framework-core.md:591`「事件循环知道“下一个截止时间”，据此阻塞等待，空闲时不产生帧」）。**
    - 定时请求与 Effect 一样是输出值，记入事件处理记录，由一轮函数登记在定时表：绝对截止（`MonoTime`）、请求者（控件标识或应用）与标签。只有一次性定时器，周期性的由请求者以“上次截止加周期”再登记。
    - 到期：截止不晚于本轮时刻的全部到期，按（截止，登记序号）变为消息；请求者已失效的丢弃并计数。下一个截止时间是定时表中最早的截止。定时表有界，数值由 `kosmo/0.1/F06/T00` 的开工记录写定，满时登记被可区分地拒绝。
    - 调用者：`kosmo/0.1/F06/T00` D4 要求定时与超时只经注入的时钟，但定时器在 0.1 没有用户可见的调用者（`plans/kosmo.md:141`「公共部件在同一版内至少有一个用户可见的调用者。」）：光标闪烁不在 `kosmo/0.1/F06/T06` 的判据中，`kosmo/0.1/F07/T00` D3 的入口清单也没有定时器。本 ADR 不给这两个任务加功能或核对，只写“有调用者时按本条”，调用者登记为发现 UD-47（Q32）；Q2 第 9 项中“调用者是光标闪烁”一句随之撤回。
    - 不进定时表的：重复与长按（L4、L12）；作业截止（L3）；帧请求（0.2，B51）。

14. **谁推进时钟（负责人已定，Q2 按推荐一并确认（第 9 项）；依据 R8 与 `docs/research/kosmo-target/i-platform-integration.md:243`「后端内没有线程，不睡眠，虚拟时钟只由脚本推进」）。** 一轮函数不读时钟，外壳每轮只读一次 P3，本轮的判定都用这一读数。无头后端的虚拟时钟只由驱动方推进（测试中经 P10，非测试构建的驱动方经固有方法，决策 28），P2 的等待不推进时钟。真实后端的 P3 读平台的单调时钟，任何代码都不推进它；建议把“读数不减”列为一致性需求。框架的定时只用 P3 的读数；事件记录中的 `time`（L4）只记录与转交，两者可能不在同一时钟域（`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:153`「一个输入路径一个单调时钟域」）。

#### A5 作业回报进入事件循环

15. **作业回报经事件循环的轮询取得，平台接口不设唤醒端口（负责人已定（Q6，2026-11-13），A5-(c)；改正后的读法负责人已定（Q31，2026-11-13））。**
    - 已定的要求：`docs/decisions/0044-kosmo-host-stub-single-worker.md:114`「框架的事件循环在回报到达时调用作业层的 `poll`，这一要求不变」；交付只经持有线程上的调用（`docs/decisions/0044-kosmo-host-stub-single-worker.md:86`「结果的交付仍要等持有线程调用 `poll` 或 `wait`。」）；外壳的 API（`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:126`「外壳是持有线程上的 API（submit、cancel、cancel_session、poll、wait、shutdown）与端口的主机实现」）没有通知调用方的入口。
    - 结构：每一轮在读 P3 之后、前一步之前取一次回报（决策 8、11），`poll` 不阻塞；提交在 Effect 遍，本轮已到达的回报总在提交之前取走；有提交时受理回执使下一次等待不阻塞（决策 11），下一轮因此会读到新的未终态数。
    - 截止：执行端口报告的未终态作业数大于 0 时，下一次等待的截止不晚于本轮的 P3 读数加 `JOB_POLL_INTERVAL`；为 0 时只看定时器，都没有就无限期阻塞。`JOB_POLL_INTERVAL = 16 ms`（60 Hz 一帧向下取整）是 `kosmo-ui` 的常数，改动走 L6 的改动程序。
    - 上界（由构造推出）：取回报之后到达的回报在下一轮取走；下一次等待在本轮的布局、绘制、光栅化与呈现做完才开始，截止不晚于本轮读数加 16 ms，已过截止就立即返回；所以从到达到被取走不超过 `JOB_POLL_INTERVAL` 与一轮处理时间（从本轮读 P3 到下一次等待开始）中的较大者，另加主机等待的唤醒误差；有未终态作业时至少每 16 ms 醒一次。整帧可能超过 16.7 ms（决策 38、S5），所以 16 ms 本身不是上界。
    - 读法：上引的 ADR-0044:114 与 kosmo 的同一句 `kosmo@145628c:docs/architecture.md:375–376`「so the framework's event loop calls the job layer's `poll` when reports arrive.」读作“回报到达之后的下一轮调用 `poll`，延迟不超过 `JOB_POLL_INTERVAL` 与一轮处理时间中的较大者（加唤醒误差）”（负责人已定（Q31，2026-11-13），「改正后的读法 (Recommended)」）；Q6 题面的“至多 16 ms 之内”不由构造成立，以本读法为准。开工数据为 P4 写的用途是 `progress/data/kosmo-0.1/f00-t02-d1-platform-traits.tsv:5`「事件循环随即调用作业层的 `poll`，不靠轮询」，所以这是改变读法（“关系”）；kosmo 的这一句在 D6 同步改写（Q34）。
    - 平台接口删去 P4 `LoopWaker`（`progress/data/kosmo-0.1/f00-t02-d1-platform-traits.tsv:5`「A5 取不需要它的候选时删去」），P2 的事件不含唤醒（决策 25）。
    - 不改 L3：只用已有的 `submit` 与 `poll`。排队中被取消的作业受理时已终于 cancelled（`docs/decisions/0044-kosmo-host-stub-single-worker.md:73`「核心受理时已使排队中的作业直接终于 cancelled，这些回报由核心丢弃」），这个终态在取走之前计入未终态数。
    - 无头后端的等待按虚拟时钟返回（决策 28），完成次序由放行计划安排（决策 30）。设备上回报可由平台的等待直接返回，那时按“复核条件”第 6 条改为不轮询。

#### A6 事件传播与命中测试

16. **只有键事件经焦点链分派；分派取目标加冒泡，0.1 分派的是命令（逐点标注）。**
    1. 收件者（规则推出，依据 ADR-0043 决策 19 与 B55）：0.1 的输入只有键盘（`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:152`「主机归一丢弃主机的重复与指点事件；框架不产生重复与长按」；`docs/decisions/0033-kosmo-long-term-plan.md:333`「1.0 的原生应用只用按键，原生应用的指点与触摸列为 1.0 之后」）。键事件过入口核对（决策 18）后按第 2 点分派；其余不经分派：焦点进入与离开交区域的根，surface 的变化交其持有者，定时到期交设定者，作业回报作为消息交给应用，由 `update` 调用结果槽（决策 2、9）。
    2. 阶段（负责人已定（Q7，2026-11-13），A6-(b)）：键事件按命令表解析为命令（决策 21），从焦点控件起分派（目标），未处理的依次交祖先、区域的根与应用（冒泡），第一个处理者结束分派。每个键事件恰有一个结局（丢弃附原因、处理附处理者，或未处理），写进事件处理记录（`plans/kosmo-0.1.md:290`「同一事件脚本两次运行的事件处理记录逐字节相同（1 例）」）。0.1 的控件不接收原始键事件（`plans/kosmo-0.1.md:296`「按键事件经最小键位表变为编辑操作」）；阶段枚举标 `#[non_exhaustive]`，以后的阶段经 L6 的改动程序加入，已有控件对不认识的阶段返回未处理。
    3. 与研究的偏离只在本 ADR 写明（`docs/research/kosmo-target/k-input-focus.md:760`「传播、捕获与冒泡、入口的代次检查与主机鼠标的命中测试都在 0.1 的框架核心中交付」）；`kosmo/0.1/F06/T00` 的“事件传播与命中测试”与“K 个传播与命中用例”按本条与决策 17 读。

17. **0.1 的命中测试只是布局结果上的几何查询（负责人已定，Q33 按推荐一并确认（第 1 项）；依据决策 16 与 `plans/kosmo-0.1.md:290`「开工记录冻结 K 个传播与命中用例」、`plans/kosmo-0.1.md:293`「滚动后命中测试落在期望的控件（2 例）」）。** 给定 surface 与一点，返回从根到命中控件的路径或无，只读布局结果（`docs/research/kosmo-target/k-input-focus.md:747`「命中测试只用布局结果，不在绘制时计算」）：盒按祖先的滚动偏移平移并受全部祖先裁剪，左闭右开、上闭下开；同一点取绘制次序最后的一个（`docs/research/kosmo-target/k-input-focus.md:697`「按布局结果从上到下做命中测试」），没有绘制的不命中；坐标按决策 43。它是纯函数，0.1 只有测试调用；指点的分派随指点的体一起定（ADR-0043 决策 19）。

#### A7 单区域焦点与焦点代次核对

18. **代次在框架入口核对，0.1 只核对平台交来的（epoch，surface 代次）（逐点标注）。**
    1. 位置（负责人已定，Q2 按推荐一并确认（第 10 项），A7-(a)）：取到平台事件之后、分派之前在一处核对，控件与区域不各自核对（`docs/research/kosmo-target/k-input-focus.md:742`「代次检查放在框架入口，不放在各控件里；丢弃的事件计数。」）。不符的丢弃，按原因计数（epoch 不符、surface 代次不符、surface 未持有焦点），写进事件处理记录。
    2. 级数（负责人已定（Q8，2026-11-13），A7-甲）：外层字段的分工是 `docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:149`「焦点代次、epoch 与追踪号由 L6、L9、L8 在外层附加。」，kosmo 的写法 `kosmo@145628c:docs/architecture.md:614–615`「Focus generation, epoch and trace number are added in outer layers by the framework, the trusted core and the display protocol.」。读法：服务器一级焦点代次的取值与改变规则属 L9（`plans/kosmo-0.1.md:322`「每次改变代次严格增大」），epoch 同属 L9；L6 在平台事件的外层带上这两个值，另定框架内的区域一级；显示栈 ADR 不认这一读法时，由 L6 在共享类型中定义焦点代次，服务器照用。框架为每个 surface 记下最近一次焦点进入的（epoch，代次）及是否持有焦点，不符即丢弃。区域一级在 0.1 不写成代码（区域代次恒定），由第一个在框架内改变焦点的代码（0.2）按第 3 点加入。类型（负责人已定，Q35 按推荐一并确认（第 4 项））：焦点代次与 epoch 在共享类型 crate（`plans/kosmo-0.1.md:290`「几何、逻辑时间、焦点代次与 epoch 标识、事件记录」）中各是一个 `u64` 新类型、`Copy`，框架只比较相等；值的产生与耗尽归 L9（显示栈 ADR）；区域代次（0.2 起）同 ADR-0043 决策 8 第 1 点，只增、不回绕，越过上限时拒绝该次焦点改变。
    3. 区域一级的规则（负责人已定，Q33 按推荐一并确认（第 2 项），依据 R4 与研究的两级组合）：三者都等于当前值的事件才分派（`docs/research/kosmo-target/k-input-focus.md:627`「任一级改变都使此前的事件失效」）；键事件记下框架取到它时的区域代次（`docs/research/kosmo-target/k-input-focus.md:621`「事件带它们投递时的值」）；框架内的焦点改变与区域销毁都使区域代次加一（`docs/research/kosmo-target/k-input-focus.md:663`「区域销毁时代次加一」）。由输入引起的焦点改变之后，同一轮中排在后面的键是否改记为新代次，由区域一级的第一个消费者经 L6 的改动程序定。
    4. 与研究的偏离（`docs/research/kosmo-target/k-input-focus.md:681`「焦点、代次检查与失去焦点的处理已经按两级的形状写」）只在本 ADR 写明。

19. **焦点进入与离开；每个 surface 一个区域（第 1 点负责人已定，Q2 按推荐一并确认（第 11 项）；第 2 点规则推出，依据任务行 D1 的“单区域焦点”与 `docs/research/kosmo-target/k-input-focus.md:679`「0.1：单区域焦点；0.2：两级焦点。」）。**
    1. 焦点进入与离开是 P2 的事件，带（epoch，代次）；框架据此更新决策 18 的当前值，再交给区域的根。0.1 中框架不保存按键状态（决策 21），离开焦点时没有要清除的状态。保存按键状态的控件在离开时视全部键为释放（`docs/research/kosmo-target/k-input-focus.md:627`「被离开的区域收到合成的失去焦点，视全部键为释放」），0.1 没有这样的控件。
    2. 0.1 每个 surface 一个区域，焦点控件由应用指定（计算器为输入行），没有区域内的焦点移动（Tab 与空间导航属 0.2 的 K06）。

#### A8 命令表与 `NamedKey` 条目

20. **命令表是编译期的静态表；框架键位表与服务器键位表分工（第 1 点负责人已定（Q9，2026-11-13），A8-(a)；第 2 点规则推出，依据 L12 与 ADR-0043 决策 19）。**
    1. 命令是值（标识加参数），标识是常量、分命名空间（`docs/research/kosmo-target/w-framework-core.md:443`「统一命令由框架登记，应用自定义命令带命名空间」）。绑定表是常量数据，每个上下文可给一张，框架给出最外层的最小键位表（决策 22）。同一张表中一个键义与修饰对应两个命令即失败，由单元测试核对（`docs/research/kosmo-target/k-input-focus.md:826`「键位冲突在构建时检查」）；外壳保留的键由服务器截获，框架不设“保留”结果。每个命令标明是否可重复（`docs/research/kosmo-target/k-input-focus.md:824`「每条命令标明是否可重复：移动与删除可重复；提交、模板与取消不可重复；不可重复的命令收到重复事件时忽略。」）。
    2. 服务器键位表属 L12（首个代码 `kosmo/0.1/F08/T03`），把 HID 用法码与层状态解析为键义并产生重复与长按；框架的最小键位表属 L6（首个代码 `kosmo/0.1/F06/T00`，它的开工记录冻结 J 条绑定），不读物理码（`docs/research/kosmo-target/k-input-focus.md:255`「框架的键到命令绑定（K08）只依赖键义，不依赖物理码」）；`ModSet` 高 8 位不参与匹配。框架脚本直接写键义（`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:155`「框架脚本用交付层」），框架的测试不依赖服务器键位表。

21. **绑定的匹配（负责人已定，Q2 按推荐一并确认（第 12 项））。** 键义：某个命名键、某个字符，或“任一字符”（命令参数取该字符）。修饰：绑定写所需的 Shift、Ctrl、Alt、GUI（`ModSet` 低 8 位，左右不分），事件的修饰须与之相同；字符键义不看 Shift，字符已由服务器解析（`docs/research/kosmo-target/k-input-focus.md:204`「在美式布局的 USB 键盘上按 Shift 加 `2` 给出文字“@”」）。动作：Press 触发；Repeat 只触发可重复的命令；Release（含 `synthetic`）不触发；0.1 没有 LongPress 的绑定。查找：沿焦点链从内到外（`docs/research/kosmo-target/k-input-focus.md:774`「沿焦点链（控件 → 区域 → 页面 → 应用）查找第一条匹配的绑定」），最小键位表在最外层，第一张有匹配的表给出命令。

22. **本 ADR 提出的 `NamedKey` 条目与最小键位表（负责人已定，Q2 按推荐一并确认（第 13 项）；依据 `docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:151`「条目由持有 L6 与 L12 的任务（`kosmo/0.1/F00/T02`、`kosmo/0.1/F00/T03` 及按它们实现的任务）提出。」）。** 只提 0.1 有消费者的条目，名称取研究的草图 `docs/research/kosmo-target/k-input-focus.md:245`「Letter(char), Left, Right, Up, Down, Delete, ForwardDelete, Execute, Cancel,」中的五个。

    | 条目 | 键义 | 命令 | 可重复 | 0.1 的消费者 |
    | --- | --- | --- | --- | --- |
    | `Left` | 光标左移 | `MoveLeft` | 是 | `kosmo/0.1/F06/T06` D2 |
    | `Right` | 光标右移 | `MoveRight` | 是 | `kosmo/0.1/F06/T06` D2 |
    | `Delete` | 向后删除 | `DeleteBackward` | 是 | `kosmo/0.1/F06/T06` D2；`kosmo/0.1/F07/T00` D2，`plans/kosmo-0.1.md:249`「改成 `x^3` 再提交（作业乙）」 |
    | `Execute` | 提交 | `EvaluateSelection` | 否 | `kosmo/0.1/F07/T00` D2：作业甲、乙都以它提交当前行（求导怎样写进请求由该任务定） |
    | `Cancel` | 取消 | `CancelJob` | 否 | `kosmo/0.1/F07/T00` D2 的情形 (a)：`plans/kosmo-0.1.md:249`「(a) 作业甲在调用 kalyx 之前被可控后端停住时取消，终于取消、结果不显示」 |
    | —（`Char(c)`） | 字符 | `InsertText(c)` | 是 | `kosmo/0.1/F06/T06` D2 |

    `EvaluateSelection` 与 `CancelJob` 取统一命令的名称（`docs/architecture/application-platform.md:93`「应用级命令包括 EvaluateSelection、CancelJob、ZoomViewport、RunProgram、CheckProof」）。`Cancel` 是应用一级的取消键，与停止键的服务器一段分开（`kosmo/0.1/F08/T01` D4）；主机键的映射由显示栈 ADR 定。其余条目由实现任务按同一规则提出，编号在写进 `kosmo-types` 时分配。

#### A9 平台接口的 trait 清单与边界

23. **清单是开工记录冻结的 10 个 trait，只减不增（负责人已定：`progress/history/kosmo/2026-11-13-f00-t02-start.md:23`「共 10 项，按 trait 计；剪贴板、文字输入与生命周期 0.1 没有调用者，不列（负责人 2026-11-13）」；上限 `plans/kosmo-0.1.md:208`「平台接口的 trait 清单（开工记录冻结，≤40 项）」）。**
    - 清单：P1 `Platform`、P2 `EventSource`、P3 `Clock`、P4 `LoopWaker`、P5 `SurfacePort`、P6 `Presenter`、P7 `Capabilities`、P8 `ResourceProvider`、P9 `AccessibilitySink`、P10 `PlatformTestHooks`；按已答各题保留 9 项，处置见决策 25。
    - 不在清单内的，按研究的版本落点只作说明：剪贴板，0.2 的 W10（`docs/research/kosmo-target/w-framework-core.md:867`「0.2：应用内与接剪贴板中介」）；文字输入，0.5 的 K09（`docs/research/kosmo-target/k-input-focus.md:929`「0.5：接口（随 Notes 与语言范围）」）；生命周期，0.4 的 W13（`docs/research/kosmo-target/w-framework-core.md:1116`「0.4：krepi 登记、生命周期与重建」）；内存压力，0.4 的 W17（`docs/research/kosmo-target/w-framework-core.md:1403`「0.4：接内存压力信号」）；帧事件与呈现反馈，0.2 的 W07（B51），作为 P2 的新事件种类。冻结的 P6 用途中“帧事件只留位”的做法是 P2 的事件枚举标 `#[non_exhaustive]`（Q11 第 5 项）。
    - 以后加 trait、方法或事件都是 L6 的改动；对第三方的承诺按 B11（`docs/decisions/0033-kosmo-long-term-plan.md:289`「平台后端接口与应用模型在 krepi 0.4」）。

24. **根 trait 以其余端口为父 trait（负责人已定（Q10，2026-11-13），A9-a）。** `Platform`（P1）以保留的 P2、P3、P5–P9 为父 trait，自身只加 `shutdown`；P10 以 `Platform` 为父 trait；一个后端是一个值。外壳 `run` 对 `P: Platform` 泛型（`docs/research/kosmo-target/w-framework-core.md:1083`「pub fn run<A: App>(platform: impl Platform, app: A) -> ExitStatus;」），一致性套件与运行器对 `P: PlatformTestHooks` 泛型。后端只实现接口、不扩展接口（`docs/research/kosmo-target/i-platform-integration.md:84`「后端只实现接口，不扩展接口」）；后端的构造函数与固有方法只给构造它的一方。

25. **各 trait 的方法、0.1 的调用者与处置（方法与事件种类由本 ADR 写定；表中的处置与第 1、5、6 点负责人已定，Q11 按推荐一并确认（第 4、5 项），P8 一行按 Q28；第 2–4 点负责人已定，Q33 按推荐一并确认（第 3–5 项））。**

    | 编号 | 方法（草图，暂名） | 0.1 的调用者 | 处置 |
    | --- | --- | --- | --- |
    | P1 `Platform` | `shutdown(&mut self) -> Result<(), PlatformError>` | 外壳 `run`；驱动方；`kosmo/0.1/F07/T01` D3 的断开 | 保留 |
    | P2 `EventSource` | `wait(&mut self, deadline: Option<MonoTime>, out: &mut Vec<PlatformEvent>) -> Result<WaitEnd, PlatformError>` | 外壳每轮一次；运行器经无头后端；显示服务器后端 | 保留 |
    | P3 `Clock` | `now(&self) -> MonoTime` | 外壳每轮读一次（决策 11、14） | 保留 |
    | P4 `LoopWaker` | 只在 A5-(a)、(b) 下有方法 | 无 | 删去（决策 15） |
    | P5 `SurfacePort` | `create_surface(&mut self, req: SurfaceRequest) -> Result<SurfaceId, PlatformError>`；`destroy_surface(&mut self, s: SurfaceId) -> Result<(), PlatformError>` | 应用骨架建主 surface，`shutdown` 之前销毁 | 保留；“调整尺寸”没有调用者，减去 |
    | P6 `Presenter` | `buffer(&mut self, s: SurfaceId) -> Result<PixelBufferMut<'_>, PlatformError>`；`present(&mut self, s: SurfaceId, damage: &[DamageRect]) -> Result<(), PlatformError>` | 外壳的呈现；`kosmo/0.1/F07/T00` D2 的像素摘要 | 保留 |
    | P7 `Capabilities` | `caps(&self) -> PlatformCaps`，0.1 只有可接受的像素格式与输出尺寸 | 应用骨架选缓冲格式与初始尺寸 | 保留 |
    | P8 `ResourceProvider` | `resource(&self, id: ResourceId) -> Result<&[u8], PlatformError>` | 外壳在第一轮之前取两款字体（决策 48） | 保留（Q28 取 G10-b） |
    | P9 `AccessibilitySink` | `update(&mut self, surface: SurfaceId, update: TreeUpdate) -> Result<(), PlatformError>` | 外壳推送无障碍增量（`kosmo/0.1/F06/T05`）；`kosmo/0.1/F07/T00` D4 的查询 | 保留；“取回动作请求”没有调用者，减去 |
    | P10 `PlatformTestHooks` | 只在测试构建：`inject(&mut self, e: PlatformEvent) -> Result<(), PlatformError>`、`advance_to`、`read_back`、`inject_fault`、`a11y_tree` | 一致性套件（`kosmo/0.1/F06/T04` D1、`kosmo/0.1/F08/T04` D3）；运行器；无障碍查询 | 保留 |

    1. 读法：冻结的 10 项各有处置，数据文件不改；`plans/kosmo-0.1.md:294`「平台接口的 trait 恰为 `kosmo/0.1/F00/T02` 冻结的清单」读作减去本 ADR 删去的项之后的清单，按已答各题为 9 项（P1–P3、P5–P10）。
    2. P2 的事件（0.1）：`Key { surface, stamp, event }`（交付键事件加焦点印记 `FocusStamp`）；`FocusIn`、`FocusOut`（带印记）；`Configure { surface, size }`；`Released { surface }`（缓冲归还：`docs/research/kosmo-target/g-rendering-text.md:154`「平台接口从 0.1 起留出 `FrameHint` 与 `Released`，降低返工。」，`FrameHint` 随 0.2 加入）；不交回生命周期、剪贴板、内存压力与指点；追踪号 0.1 不带。等待结束为 `Events`、`Deadline` 或 `Idle`（只由不阻塞的后端返回）。
    3. 缓冲：`PixelBufferMut { desc: BufferDesc, bytes: &mut [u8] }` 借用 `&mut self`，“交出后不再写”由类型保证；已提交未归还的缓冲不再交出，没有空闲缓冲时返回 `Busy`（`docs/research/kosmo-target/i-platform-integration.md:493`「客户端在“完成”或“释放”之前不重用已提交的缓冲」）。`BufferDesc`、`PixelFormat` 与损伤矩形属 L7（决策 42）。
    4. 错误与退出：`PlatformError` 是 kosmo 自有的 `#[non_exhaustive]` 枚举，0.1 的种类：`Unsupported`、`StaleHandle`、`InvalidArgument`、`Busy`、`Exhausted`、`Disconnected`、`NotFound`（P8 的资源缺失）、`Backend`。0.1 的应用不请求退出：P2 返回 `Disconnected` 时外壳调用 `shutdown` 并返回。
    5. 上限（`kosmo/0.1/F06/T04` 的开工记录冻结）：每次交回的事件数、每次呈现的矩形数、surface 数、P10 注入队列、P9 每个 surface 的节点数。超出时事件留到下次，其余返回 `Exhausted` 且状态不变（`plans/kosmo.md:172`「RB（资源边界）：缓存、队列与输出各有恰在上限与超出上限的用例」）。
    6. P10：`read_back` 交出最近一次提交的缓冲与描述，摘要由 testkit 计算（`progress/data/kosmo-0.1/f00-t02-d1-platform-traits.tsv:11`「读回 surface 的像素摘要」）；`a11y_tree` 依据 `progress/data/kosmo-0.1/f00-t02-d1-platform-traits.tsv:10`「无头后端是否保存树供测试查询由 ADR 定」（决策 35）；`inject_fault` 可注入资源缺失（`docs/research/kosmo-target/i-platform-integration.md:188`「可以注入平台一侧的失败（surface 创建失败、资源缺失、剪贴板不可用）」，决策 48）。

26. **`kosmo-platform` 的位置与核心库边界（逐点标注）。**
    1. 位置（负责人已定）：trait 与值类型都在 `kosmo-platform`（`framework/` F0）：`plans/kosmo-0.1.md:152`「`kosmo-platform`、`kosmo-testkit`（F0）与 `kosmo-backend-headless`（F1，`kosmo/0.1/F06/T04`）」。
    2. 核心库（负责人已定，ADR-0043 决策 20）：按默认为核心库（`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:157`「每个库 crate 默认是核心库」），签名中只有 `MonoTime`、`ResourceId`、`PlatformError` 一类 kosmo 的值，`run` 返回退出状态，退出码只在程序入口。
    3. 依赖（负责人已定，Q33 按推荐一并确认（第 6 项））：只依赖共享类型 crate 与 AccessKit（决策 32）；不依赖 `framework/` 的其他 crate 与暂定的 `kosmo-proto`、`kosmo-client`（`plans/kosmo-0.1.md:107`「可信核心的纯核心（`kosmo-scene`、`kosmo-focus`、`kosmo-surface`）与框架核心不依赖它」）；光栅库与文字库的类型不进平台接口（`docs/research/kosmo-target/g-rendering-text.md:227`「库的类型不出现在共享类型 crate 与平台接口中」）；事件、请求与能力都是普通值（`docs/research/kosmo-target/i-platform-integration.md:157`「事件与请求是普通值（可比较、可记录），不出现主机或 krepi 的类型，不出现回调」）。
    4. 平台句柄只在外壳与驱动方手中（负责人已定，Q11 按推荐一并确认（第 1 项）；依据 R1 与决策 4、11）：`update`、视图与绘制入口拿不到 P1–P10 的句柄；`plans/kosmo-0.1.md:290`「绘制入口在类型上拿不到可变模型、作业句柄与设备句柄」中的“设备句柄”读作平台接口任一端口的句柄。`kosmo/0.1/F06/T00` 的 `compile_fail` 以替身类型核对（读法，`kosmo-platform` 到 `kosmo/0.1/F06/T04` 才建立）；建议之后换成真实端口类型。
    5. 测试钩子（负责人已定，Q11 按推荐一并确认（第 9 项））：P10 与各后端对它的实现只在一个默认关闭的特性下编译，`kosmo-ui`、控件 crate 与程序包都不开（`docs/research/kosmo-target/i-platform-integration.md:159`「注入、推进时钟与读回只在测试构建中可用，生产代码在类型上拿不到它们」）。读法：“生产代码”指应用、框架核心与控件；构造后端的驱动方可用无头后端的固有方法。
    6. 登记与 `unsafe`（负责人已定，Q11 按推荐一并确认（第 2 项））：两个后端不读文件（决策 48），按默认为核心库；`kosmo-testkit` 读脚本文件，预期为边界（`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:159`「预期边界：`kosmo-server-host`、`kosmo-testkit` 与承载主机传输和进程入口的 crate」）；`kosmo-platform` 与两个后端写 `#![forbid(unsafe_code)]`，不标纯核心。

#### A10 无头与显示服务器客户端两种后端

27. **恰为两种后端，通过同一份一致性套件（负责人已定：`plans/kosmo-0.1.md:208`「无头与显示服务器客户端两种后端」；`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:162`「主机窗口只经嵌套服务器出现」）。** 无头后端 `kosmo-backend-headless`（F1，`kosmo/0.1/F06/T04`）与显示服务器后端 `kosmo-backend-display`（F1，`kosmo/0.1/F08/T04`）实现同一组 trait（含 P8），测试构建中都实现 P10，通过同一份套件（`plans/kosmo-0.1.md:325`「`kosmo/0.1/F06/T04` D1 的后端一致性套件对它与无头后端同样通过」）。框架不建主机窗口后端。

28. **无头后端：无线程、从不阻塞，虚拟时钟只由驱动方推进（不起线程、不睡眠为规则推出；驱动方式负责人已定（Q12，2026-11-13），A10-a）。**
    - 依据：`progress/data/kosmo-0.1/f00-t02-d1-decisions.tsv:11`「无头后端的线程与运行器」；P1 用途 `progress/data/kosmo-0.1/f00-t02-d1-platform-traits.tsv:2`「接口与后端都不要求线程」；护栏 8 `plans/kosmo.md:192`「测试不用睡眠或墙钟决定次序」，所以只比较驱动方式。
    1. 不阻塞：有到时的事件就交回（`Events`），否则截止已到为 `Deadline`，否则为 `Idle`（`docs/research/kosmo-target/i-platform-integration.md:243`「`wait` 在没有事件且没有到期的截止时间时立即返回“空闲”」）。
    2. 时钟与输入只来自驱动方：测试中经 P10 的 `advance_to` 与 `inject`，非测试构建经同义的固有方法；后端从不推进时钟。
    3. 驱动方经外壳的单轮入口逐轮推动框架、逐行应用脚本，每到检查点就把框架跑到空闲：后端返回 `Idle`，且没有已放行而未交付的回报。
    4. `present` 记下缓冲与更新区域并立即归还（下一次 `wait` 带 `Released`）；保存 P9 推来的树（决策 35）；P8 交回构造时的资源表（决策 48）；主 surface 建立后排入 `Configure` 与 `FocusIn`，只含按键的脚本不必写焦点行。
    - 读法（负责人已定（Q34，2026-11-13））：`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:162`「无头后端的输入是 L4 的交付层脚本」读作无头前端（运行器加后端）的输入，后端只收注入的事件；kosmo 的 `kosmo@145628c:docs/architecture.md:792`「The headless backend reads scripts of delivered key events, and its tests」同此。这收窄了字面：ADR-0043 的“后续变更”随本 PR 加注记，kosmo 的这一句在 D6 同步改写。

29. **运行器（负责人已定，Q11 按推荐一并确认（第 6 项）；依据层规则与 `kosmo/0.1/F06/T04` 的任务行）。**
    - 位置：`kosmo-testkit`（F0）：`plans/kosmo-0.1.md:294`「运行器回放脚本，输出视图模型记录、显示列表与像素摘要三层（Z11），同一脚本两次运行三层逐字节相同」。
    - 层：testkit 在 F0，无头后端与 `kosmo-ui` 在 F1（`kosmo@145628c:docs/architecture.md:689`「Within a workspace, a crate depends only on crates of lower layers and on」）；运行器对 P10 与一个驱动 trait 泛型；同层边 testkit → `kosmo-platform` 由 `kosmo/0.1/F06/T04` 列明。
    - 无环：testkit 又提供 UC 探针，所以记录与显示列表只经驱动 trait 取得，不依赖 `kosmo-render`；`kosmo-platform` 不加探针；无环由现有的 K5 核对（`kosmo@145628c:docs/architecture.md:691`「dependency graph, dev-dependencies included, has no cycle.」）。
    - 序列化次序固定（`docs/research/kosmo-target/i-platform-integration.md:244`「遍历只用有序容器」）；测试不用睡眠与墙钟（`plans/kosmo-0.1.md:294`「kosmo 测试代码中 `std::thread::sleep` 与 `SystemTime::now` 的调用为 0」）。

30. **事件脚本的非键盘行（种类负责人已定（Q13，2026-11-13），A10-4a；文本格式由 `kosmo/0.1/F06/T04` 定：`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:155`「非键盘行与文本格式由 L6 与 `kosmo/0.1/F06/T04` 定」；第 2、3 点的读法负责人已定，Q11 按推荐一并确认（第 8 项），第 4 点为第 10 项）。**
    1. 最小集：脚本头（格式版本、主 surface 的尺寸与格式）；时间行（推进虚拟时钟，只增；键盘行的时刻同样推进）；焦点行（只用于只经框架的脚本）；检查点行（跑到空闲，输出三层记录）。键盘行属 L4，只经框架的脚本可以写重复行（`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:152`「dev.1 的框架脚本直接写重复行」）。平台一侧的失败只经 P10 注入，不进脚本。
    2. 作业的次序不写进脚本，由测试给 L3 可控后端的放行计划安排，偏离研究 Z11 的示例（`docs/research/kosmo-target/z-engineering-verification.md:871`「backend   hold job=1 before-first-charge」），使两处运行的脚本保持纯输入。读法：`kosmo/0.1/F07/T00` D2 的“入库的事件脚本”运行时，放行计划是同一测试代码的一部分，不另立交付物。放行计划的键（负责人已定，Q35 按推荐一并确认（第 3 项））：只用客户端一侧可见的量，即作业的提交次序、门的位置与放行条件（另一作业到终态，或客户端事件处理记录中第 n 个键事件已处理），不用虚拟时刻（经无头服务器运行时，`kosmo/0.1/F07/T01` D1，服务器一侧的时刻不一定传到客户端的 P3），两处运行的计划由此相同。
    3. 读法：`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:155`「经无头框架与无头服务器两处运行的脚本只含按下与释放」读作键盘行只有按下与释放、不含重复与长按，非键盘行按同段末句由 L6 定；所以两处运行的脚本含按下与释放的键盘行、时间行与检查点行，无头服务器一侧的运行器要能解释后两种（对齐项）。这收窄了字面，不是与字面一致；ADR-0043 的“后续变更”随本 PR 加注记（负责人已定（Q34，2026-11-13））。
    4. 旧印记的键：只经框架的脚本的键盘行可以写明外层印记（属 L6 的格式，不改 `KeyEvent`），P10 的 `inject` 接受带任意印记的事件；`plans/kosmo-0.1.md:290`「旧焦点代次的事件不送达新视图（1 例）」据此构造：离开、以新代次进入，再交来带旧代次的键。

31. **显示服务器客户端后端在 0.1 的范围（P9 的处理负责人已定，Q11 按推荐一并确认（第 3 项）；其余负责人已定，Q33 按推荐一并确认（第 7 项），依据 `kosmo/0.1/F08/T04`、`kosmo/0.1/F07/T01` 的任务行与研究 I05）。**
    - `kosmo-backend-display`（F1）经 `kosmo-client`（F0）与客户端传输端口（L10）实现平台接口，对传输泛型；单线程，`wait` 以同一截止调用传输端口的带截止等待（`docs/research/kosmo-target/i-platform-integration.md:495`「后端把传输事件并入框架的单线程事件循环（W 域的 W13），不另起线程」）。
    - 0.1 含：一个会话与主 surface；提交附更新区域，归还后再写；键事件带焦点印记；旧 epoch 的事件在 `kosmo-client` 中丢弃（`plans/kosmo-0.1.md:325`「旧 epoch 的事件被客户端丢弃（1 例）」）；断开时返回 `Disconnected`、不 panic；P3 交出注入的时钟；P8 交回构造时的资源表；P9 在生产构建中计数后丢弃，只在测试构建中保存并经进程内通道实现 P10（`plans/kosmo-0.1.md:295`「0.1 只建树、不接系统的辅助技术」）；可依赖暂定的协议 crate 与 `kosmo-client`（`docs/research/kosmo-target/i-platform-integration.md:486`「`kosmo-client` 与本后端可以依赖它」），不依赖 `display/` 的服务器 crate。
    - 0.1 不含重连、帧事件、剪贴板、弹出层、生命周期与 krepi 上的传输。交显示栈 ADR：传输端口要有带截止的等待；外壳扩展事件的路径由它与 `kosmo/0.1/F09/T00` 定。

#### A11 无障碍树（AccessKit）的接入点

32. **控件直接产出 AccessKit 的节点，P9 收 AccessKit 的树增量（用 AccessKit 负责人已定：`plans/kosmo-0.1.md:208`「无障碍树（AccessKit）的接入点」；节点模型负责人已定（Q14，2026-11-13），A11-a）。**
    - 已定：`plans/kosmo-0.1.md:295`「0.1 只建树、不接系统的辅助技术」（见决策 31）；`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:88`「无障碍接入点归 L6（`kosmo/0.1/F00/T02`）」；`docs/decisions/0033-kosmo-long-term-plan.md:337`「1.0 的无障碍做到大字体、高对比度、可见焦点与无障碍树」。
    - 节点：控件在无障碍遍产出 AccessKit 的节点，`kosmo-ui` 为每个 surface 持有一棵树，不另设模式（`docs/research/kosmo-target/w-framework-core.md:709`「不为测试另造模式，以 AccessKit 的模式为准，避免树里缺少真实辅助技术需要的属性」）。节点标识由控件标识确定地编成、一一对应、不复用（`docs/research/kosmo-target/w-framework-core.md:710`「节点 ID 与控件 ID 一一对应，随控件的（槽位，代次）身份；增量推送，不每帧重建。」）；边界框由 26.6 精确换成浮点。
    - 类型：`kosmo-platform` 是唯一直接依赖 AccessKit 的 crate 并再导出它，其余 crate 经再导出取用同一版本（决策 34）。

33. **P9：每轮按 surface 推送一次增量（节点数的上限负责人已定，Q11 按推荐一并确认（第 5 项）；其余负责人已定，Q33 按推荐一并确认（第 8 项））。** 无障碍遍之后、呈现之前，每个有变化的 surface 推送一次 AccessKit 的 `TreeUpdate`，第一次含整棵树，焦点随增量给出（`plans/kosmo-0.1.md:295`「焦点移动后无障碍树的焦点节点随之改变（1 例）」）。框架只推增量，完整的树只在平台一侧保存（`docs/research/kosmo-target/w-framework-core.md:674`「推送模式下只有平台适配器需要在内存中保留完整的无障碍树，框架只推送增量。」）。每个 surface 的节点数上限由 `kosmo/0.1/F06/T04` 的开工记录冻结、`kosmo/0.1/F06/T05` 沿用；超出时返回 `Exhausted`、树不变。0.1 没有动作请求（`plans/kosmo-0.1.md:308`「每个控件有角色与名字，测试只经角色与名字查询」）；设备上的辅助技术在 1.0 之后（B59）。

34. **AccessKit 的放行次序（负责人已定（Q15，2026-11-13），R-a）。** 起因：`progress/data/kosmo-0.1/f00-t02-d1-decisions.tsv:12`「P9 由 `kosmo/0.1/F06/T04` 实现，早于 `kosmo/0.1/F06/T05` D3 把 AccessKit 写入放行项」。读法，不改判据：`kosmo/0.1/F06/T04` 把 AccessKit 及其闭包写进 `kosmo-platform` 的放行项与放行清单（B20），版本与特性按决策 49：`=0.25.2`（研究的读数 `docs/research/kosmo-target/w-framework-core.md:680`「AccessKit 0.25.2（MIT OR Apache-2.0）」；定稿时 crates.io 上的最新版，2026-10-25 发布），它没有默认特性，`serde`、`schemars`、`pyo3`、`enumn` 都不开。原型没有接入 P9，定稿时以依赖解析补测：闭包 2 条（accesskit 与 uuid 1.29.2，uuid 不开特性），许可 `MIT OR Apache-2.0` 与 `Apache-2.0 OR MIT`，没有构建脚本、线程与 linux 分支，与放行条目其余各行合起来没有同名多版本（G2 表下）；`kosmo/0.1/F06/T05` D3（`plans/kosmo-0.1.md:295`「AccessKit 的包与许可写入放行项与放行清单」）读作核对已有的那一行，不另加。复核见“复核条件”第 7 条。

35. **测试查询读 P9 一侧保存的树（负责人已定（Q16，2026-11-13），A11-q1）。** 查询在 `kosmo-testkit`（组件表 `docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:178`「| 12 | 无障碍树与测试查询 | `kosmo-ui`、`kosmo-testkit` |」），testkit 在 F0，不能依赖 F1 的框架树。测试经 P10 的 `a11y_tree(surface)` 读后端保存的树，按角色与名字查询，找不到与不唯一给出可区分的失败（`plans/kosmo-0.1.md:295`「找不到与不唯一时给出可区分的失败（各 1 例）」）；测到的就是交给平台的树（`docs/research/kosmo-target/w-framework-core.md:675`「这样测试经无障碍树查询到的就是用户看到的」）。`kosmo/0.1/F06/T05` D1 的“不一致为 0”在何处做由该任务定。

#### R1–R11 的落点

36. **R1–R11 的落点（负责人已定，Q11 按推荐一并确认（第 7 项））。** 规则原文以 `progress/data/kosmo-0.1/f00-t02-d1-rules.tsv` 为准；kosmo 一侧引 `145628c` 的现行句。

    | 规则 | 原文（一处） | 落点 | 0.1 的核对 | 他行与以后 |
    | --- | --- | --- | --- | --- |
    | R1 绘制只读视图模型 | `docs/architecture/application-platform.md:93`「UI 绘制函数只消费视图模型。」 | 决策 1、4、7、8、11、26 | `kosmo/0.1/F06/T00` D5 的 `compile_fail` | — |
    | R2 数据流 | `docs/architecture/application-platform.md:99`「目标数据流：`输入 → 编辑模型/命令 → 版本化作业 → 后端 → 匹配版本的结果 → 视图模型 → 渲染`。」 | 决策 2 的遍序，决策 9 | `kosmo/0.1/F06/T00` D4；`kosmo/0.1/F07/T00` D2 | — |
    | R3 版本 | `docs/architecture/application-platform.md:111`「旧版诊断不能标注到新版输入上。」 | 结果只经槽与 L2 的判定（决策 9） | `kosmo/0.1/F06/T00` D3；`kosmo/0.1/F07/T00` D2 | L2 |
    | R4 焦点代次 | `kosmo@145628c:docs/scope.md:141`「Input that belongs to an earlier focus generation never reaches a new view.」 | 入口核对（决策 18、19） | `kosmo/0.1/F06/T00` D4；`kosmo/0.1/F07/T01` D2（`plans/kosmo-0.1.md:309`「焦点移走后到达的旧代次输入不改编辑结构（1 例）」） | 服务器一级属 L9；两级焦点在 0.2 |
    | R5 受限画布 | `kosmo@145628c:docs/scope.md:138`「Computation backends never draw on the screen. A program that needs its own」 | 计算拿不到 surface 与平台端口（决策 26）；显示列表与缓冲有上限（L7）；宿主的形态不定（`docs/research/kosmo-target/c-controls.md:1216`「宿主是独立进程还是区域所在的应用进程，由 0.6 的设计定」） | `kosmo/0.1/F06/T00` D5；`kosmo/0.1/F06/T01` D6 | 0.6、0.8 的 C13；经 L8 的改动程序 |
    | R6 缓存核算 | `kosmo@145628c:docs/scope.md:142`「Memory for frames, fonts, images and history caches is accounted apart from」 | 缓存在内部计条目与字节、有上限（`docs/research/kosmo-target/w-framework-core.md:1387`「计数在缓存内部做（每个条目知道自己的大小），不靠全局分配器统计」）；可重建的丢弃后像素不变 | `kosmo/0.1/F06/T02` D4（`plans/kosmo-0.1.md:292`「淘汰后重建的像素与未淘汰时逐字节相同（1 例）」）；`kosmo/0.1/F06/T01` D6 | 0.4 的 W17；服务器配额 S17 |
    | R7 重启重建 | `kosmo@145628c:docs/scope.md:145`「After a restart, kosmo rebuilds its views. Documents and jobs never depend」 | 控件树是 `view` 的派生，标识不进模型（决策 1、5、9） | 建议列为树不变式（决策 6） | 重启在 0.4（W13，决策 23） |
    | R8 时间注入 | `plans/kosmo.md:192`「测试与时间无关。截止时间经注入的时钟读取，作业的先后由可控的测试后端安排，测试不用睡眠或墙钟决定次序（DR45）。」 | 决策 11–14 | `kosmo/0.1/F06/T00` D4；`kosmo/0.1/F06/T04` D3 | L3 的时钟端口 |
    | R9 共用的编辑设施 | `docs/architecture/application-platform.md:97`「公式、代码、数据表、几何、笔记和终端共用 kosmo GUI 框架的选择、剪贴板、撤销与语义命令机制，同时保留各自专用编辑模型；跨应用的剪贴板经 kosmo 显示服务器中介。」 | 命令表与分派共用（决策 16、20–22）；编辑模型的类型与操作归控件族、实例在模型中（决策 1）；选区属 L1；0.1 没有剪贴板与撤销 | `kosmo/0.1/F06/T00` D4；`kosmo/0.1/F06/T06` D2 | W10、S13；W05 |
    | R10 语义编辑 | `docs/architecture/application-platform.md:107`「可逆图形拖动转为语义编辑，不能绕过文档提交。」 | 只经 Effect，0.1 不含语义编辑（决策 7、10） | 无 | 0.4 的 W15 |
    | R11 分阶段 | `docs/architecture/application-platform.md:7`「首版全屏/静态登记允许逐步实现，最终复合文档和完整应用环境范围不缩减。」 | surface 可以多个，角色标 `#[non_exhaustive]`；P2、P6、P9 都带 `SurfaceId`；区域一级的规则已写定（决策 18） | “第二个 surface”的正负例由 `kosmo/0.1/F06/T04` 定 | 0.2 的 W11 |

### D2 渲染、文字与确定性（L7）

#### G1 渲染器接口

37. **渲染器接口（逐点标注）。**
    1. 位置与边界（放在 kosmo 自己的接口之后负责人已定，A3 的 (a)：`docs/decisions/0033-kosmo-long-term-plan.md:154`「放在 kosmo 自己的接口之后」；库类型不进导出 crate 为规则推出，A7 的 (b)：`plans/kosmo.md:55`「导出 crate 没有外部依赖」）：渲染器接口是 `kosmo-render`（F0）中的 trait（暂名 `Rasterizer`），光栅库只是一个实现，库的类型不出现在共享类型 crate、平台接口与显示列表中。
    2. 粒度（负责人已定（Q17，2026-11-13），G1-a）：一次调用画一帧（显示列表、更新区域、只读的字形覆盖率与图像，目标是自留的上一帧像素，决策 42 第 6 点），只写更新区域之内；另一个入口把轮廓填成 8 位覆盖率位图；返回确定的工作量计数，错误可区分（超限、不支持的命令、缺字形）。研究的草图即此粒度（`docs/research/kosmo-target/g-rendering-text.md:204`「pub trait Rasterizer {」）。

       ```rust
       pub trait Rasterizer {
           fn render(&mut self, list: &DisplayList, damage: &Damage, glyphs: &dyn GlyphCoverage,
                     images: &ImageStore, target: &mut RenderTarget) -> Result<WorkCount, RenderError>;
           fn fill_coverage(&mut self, outline: &Path, out: &mut CoverageMask) -> Result<(), RenderError>;
       }
       ```

    3. 语义写在一处（负责人已定，Q18 按推荐一并确认（第 1 项））：每种命令的像素语义、裁剪与变换的次序、按更新区域裁剪的规则写在接口文档一处；所选库与逐像素参考实现实现同一个 trait，测试对 trait 泛型：`kosmo/0.1/F06/T01` D1 的局部等价（`plans/kosmo-0.1.md:291`「只重绘损伤区域与整帧重绘逐字节相同（固定种子 1,000 组随机损伤）」）对所选库运行，D2（`plans/kosmo-0.1.md:291`「换成逐像素的参考实现时，开工记录冻结的 M 个场景结果相同」）比较两个实现；参考实现只支持 M 个场景用到的命令，其余返回“不支持”。
    4. 字形经覆盖率缓存，与形状用同一个库光栅化（负责人已定，Q18 按推荐一并确认（第 1 项））：字形命令只带字体、字号、字形标识与 26.6 位置（`docs/research/kosmo-target/g-rendering-text.md:32`「显示列表中保存字形串（字体、字形标识与定点位置），不保存位图」）；覆盖率位图由 `kosmo-text` 的字形缓存持有，经 `fill_coverage` 填出，绘制之前备齐，缺字形返回错误（`docs/research/kosmo-target/g-rendering-text.md:31`「图像的解码与字形的光栅化是绘制之前的资源准备，结果作为只读缓存供绘制读取。」）。覆盖率来源的 trait（暂名 `GlyphCoverage`）定义在 `kosmo-render`、由 `kosmo-text` 实现，同层边 `kosmo-text` → `kosmo-render` 由 `kosmo/0.1/F06/T02` 登记（先例：`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:99`「这条边由 `kosmo/0.1/F02/T01` 建 `kosmo-jobs` 时在布局表登记」）。
    5. 实现不起线程、不读时钟与文件，`kosmo-render` 按默认为核心库（X5）。
    6. 复核：锚 T04 的渲染路径硬件一侧不取 CPU 软件渲染时，复核本决策与决策 42（“复核条件”第 2 条）。

#### G2 光栅库

38. **光栅库取 vello_cpu 0.4.0（候选由任务行点名：`plans/kosmo-0.1.md:208`「渲染器接口与光栅库（tiny-skia、vello_cpu）」；负责人已定（Q19，2026-11-13），G2-b，不是推荐项：按第 2 点的评估，推荐为 G2-a tiny-skia 0.12.0）。**
    1. 条文：`kosmo-render` 的光栅化接在 vello_cpu 0.4.0 上，作渲染器接口（决策 37）的实现；单线程。
       - 特性：关默认特性，开 `u8_pipeline` 与 `libm`，不开 `std`（决策 45，Q26）、`multithreading`（X5）、`png`、`text` 与 `f32_pipeline`；两条流水线至少开一条（`vello_cpu@0.4.0:src/lib.rs:168`「#[cfg(all(not(feature = "u8_pipeline"), not(feature = "f32_pipeline")))]」）。
       - 字形：不开 `text`（glifo），vello_cpu 不读字体；轮廓经 skrifa 读取（决策 39），覆盖率经渲染器接口的 `fill_coverage` 由 vello_cpu 填出，与形状同一个库（决策 37 第 4 点，Q18 第 1 组）。
       - 局部重画：用库的默认画法，只重画更新区域与整帧重画默认逐字节相同（第 3 点 (a)），不需要带 mask 的画法；`kosmo/0.1/F06/T01` D1 的局部等价照常对它运行。
       - SIMD（X3，Q27 的 G9-a）：级别由调用方经 `RenderSettings` 显式给定为目标平台集合共同的基线 Neon，不用默认值的运行时检测（`vello_cpu@0.4.0:src/render.rs:162`「level: Level::try_detect().unwrap_or(Level::baseline()),」）；像素格式转换不调用自行检测级别的函数（`vello_common@0.4.0:src/pixmap.rs:493`「let level = Level::try_detect().unwrap_or(Level::baseline());」），由决策 42 第 5 点的函数做。
       - 许可：闭包中 guillotiere 0.7.0 的旧式写法不是合法的 SPDX 表达式（第 3 点第一步）；它是 vello_common 的必选依赖，关 `text` 也在。`kosmo/0.1/F00/T04` D3 冻结所接受的 SPDX 写法时，按“或”读入这一写法，或把它列入例外表并写理由（读法，不改判据；本 ADR 合并后告知该任务）。
       - 关 `std` 的代价与测量（决策 45、50，只作参考）：关 `std` 在 Pi 5 上慢 0.3%–17.7%，本机慢 5.9%–21.2%；Pi 5 上 S2 按键与 S5 的 p95 为 0.212 与 2.233 ms，S2–S6 比 tiny-skia 快 1.8–3.3 倍，只有 S1 1920×1200 慢（4.974 对 3.555 ms）。
       - 升级：约一月一版（M10）；同一包的升级按 RL-a 单独成 PR，金样按类别批量更新（决策 49，X11）。
    2. 评估框架（第一、二步规则推出，G4 同用；第三步的比较次序是起草时的推荐，Q19 第 1 项写明选它即确认这一次序，负责人取第 2 项，这一次序不作规则）：
       - 属性：六项（`plans/kosmo-0.1.md:208`「每个候选库写依赖闭包条数、许可（B20 的集合）、有无编译 C/C++ 的构建脚本、是否起线程、是否读系统字体、是否依赖 `target_os = "linux"`」）记作 M1–M6（M3 含链接系统库与构建时下载）；另有 M7 库内超越函数的来源、M8 运行时 SIMD 分派、M9 同名多版本、M10 版本状态；字体另有 M11 许可与保留字体名、M12 版本与来源、M13 大小、M14 轮廓与提示、M15 覆盖。M1 对两个目标各求可达集（不含开发依赖）取并集。
       - 第一步，排除：M2 落在 B20 的集合内（`plans/kosmo.md:96`「放行集合是 MIT、Apache-2.0、BSD-2-Clause、BSD-3-Clause、ISC、Zlib、Unicode-3.0，其他逐个审查」）；M3–M6 都没有；M9 与另一类库合起来没有同名多版本（`plans/kosmo-0.1.md:210`「同名多版本即失败（放行清单写明的除外）」）；M8 调用方能固定级别（G9-a）。不满足又不能用特性关掉的不选，除非负责人逐个放行。
       - 第二步，跨主机一致：S1、S4、S6 的末帧与 S3 的整形结果和末帧的 SHA-256 在本机与 Pi 5 上逐字节相同（Pi 5 的 target 与 libc 照 D3 写明）；不一致的不选，都不一致时按 TS-07 停止。
       - 第三步，过关的候选先比 M1，再比 M10，最后看 Pi 5 上 S2、S5 的 p95 对 16.7 ms 的参考线（`docs/research/kosmo-target/z-engineering-verification.md:1105`「60 Hz 时一帧约 16.7 ms，30 Hz 时约 33.3 ms」）。帧时间不设门，只在 G2-a 超出而 G2-b 不超出时改推荐。
    3. 评估结果（数据见 G2 表下的属性表与决策 50，只作参考）：
       - 第一步，两者都过。M2 都在 B20 的集合内，guillotiere 0.7.0 的旧式写法（`guillotiere@0.7.0:Cargo.toml:30`「license = "MIT/Apache-2.0"」）按 `OR` 读在集合内，但不是合法的 SPDX 2 表达式；它是 vello_common 的必选依赖（`vello_common@0.4.0:Cargo.toml:83`「[dependencies.guillotiere]」）。M3–M6 都没有；M9 与 C3 合起来为 0；M8：tiny-skia 只在编译期选，vello_cpu 的级别可经 `RenderSettings` 固定，AArch64 上检测结果与基线都是 Neon。
       - 第二步，两者都过。全部 132 组（两种文字栈、std 与 no-std 两种构建与各变体）的末帧摘要与整形摘要在本机（`aarch64-apple-darwin`）与 Pi 5（`aarch64-unknown-linux-musl`，静态链接 musl）上逐字节相同；默认配置的 44 组各 5 次独立进程也一致（三个变体与 no-std 构建各 1 次）；比对不覆盖 glibc 与 newlib（风险第 9 条）。
       - 第三步，按起草时的次序推荐 G2-a。M1（`cargo tree` 的正常加构建依赖）：tiny-skia 开 `no-std-float` 9 条，vello_cpu 开 `libm`、`text` 39 条，按第 1 点不开 `text` 为 27 条（定稿时补测；`cargo metadata` 的正常依赖为 9 对 38，进二进制 9 对 19）；与 parley 关 `std` 合起来 59 对 68。M10 同向：tiny-skia 0.12.0 发布于 2026-02-02，vello_cpu 0.4.0 于 2026-11-11。Pi 5 上 S2 按键与 S5 的 p95：tiny-skia 默认画法 0.668 与 4.177 ms，带 mask 的整帧坐标画法 1.133 与 8.767 ms（1 次运行），vello_cpu 0.212 与 2.233 ms，都远低于 16.7 ms，帧时间不改推荐。
       - 框架之外的观察（起草时不改推荐，交负责人在 Q19 权衡）：(a) vello_cpu 在 S2、S5、S6 的全部局部重画都与整帧重画逐字节相同；tiny-skia 默认画法在 S2 差 592 个像素（每通道最多差 1），S5 窗口首行最多差 13，S6 相同，两台机器一样；原因是不带 mask 时库把不透明的 SourceOver 化简为 Source、走另一条混合流水线，以及路径越过目标边时按目标边裁剪（原型 `README.md` 第 5 节）。(b) 带 mask 的整帧坐标画法在 Pi 5 上的 p50（1 次运行，括号内为默认画法）：S1 1280×720 7.790 ms（1.941）、1920×1200 16.455 ms（3.555；4.5% 的帧超过 16.7 ms）、S3 只重新断行 38.269 ms（29.446）、S4 11.053 ms（5.343）、S5 8.597 ms（3.960）、S6 10.467 ms（4.716）。(c) Pi 5 上 vello_cpu 在 S2–S6 快 1.8–3.3 倍，S1 只在 1920×1200 慢（光栅化 3.050 对 1.729 ms；本机上仍是 vello_cpu 快）（决策 50）。(d) 每帧分配（两台机器相同）：S3 tiny-skia 172 次、8,289,136 字节，vello_cpu 6 次、34,954 字节。(e) 关 `std` 的代价见决策 45。
       - 负责人的取舍（Q19，2026-11-13，「G2-b vello_cpu 0.4.0」）：把局部重画默认逐字节相同、帧时间与每帧分配放在闭包条数与发布节奏之前；代价见第 1 点与“后果与取舍”。

#### G3 字形光栅、提示与子像素偏移档

39. **字形光栅（第 1 点中“只经 skrifa”为冻结候选共有，其余负责人已定，Q18 按推荐一并确认（第 2 项）；第 2 点负责人已定（Q20，2026-11-13），G3-a；第 3 点规则推出）。**
    1. 共有规则：轮廓只经 skrifa 读取（`progress/data/kosmo-0.1/f00-t02-d2-items.tsv:4`「轮廓都经 skrifa 读取」）；覆盖率是按面积的 8 位灰度、非零绕数，经决策 37 第 4 点填出；不用 LCD 子像素（`docs/research/kosmo-target/g-rendering-text.md:451`「产品屏可能旋转且排列未知，也会破坏确定性，所以不用（判断）」）；不做伽马与笔画加粗；竖直方向 1 档，基线取到整像素；缓存键是（字体资产的摘要、字形标识、字号（26.6）、横向偏移档）（`docs/research/kosmo-target/g-rendering-text.md:438`「按（字体、字形、字号、子像素偏移档）缓存覆盖率位图」）。字号以 26.6 交给 skrifa 时 `ppem = size / 64` 是精确的二进制分数（`skrifa@0.49.0:src/outline/glyf/mod.rs:437`「scale: Fixed::from_bits((ppem * 64.) as i32)」）；TrueType 轮廓缩放后本是 26.6，转入无损；CFF 轮廓转入时按决策 43 第 2 点量化一次；三组字体候选都是 TrueType（决策 41）。
    2. 不提示，横向 4 档（0、1/4、1/2、3/4 像素）：字形原点的 x（26.6 整数）先就近取到 1/4 像素：`q = (x + 8) >> 4`（算术右移），整数像素为 `q >> 2`，偏移档为 `q & 3`。进宽与轮廓无关，版面不读轮廓，字体自带的提示指令不执行（`docs/research/kosmo-target/g-rendering-text.md:513`「是否提示、几个子像素偏移档由框架设计 ADR 定；档数越多缓存越大，金样也要覆盖每一档。」）。
    3. 下游：`kosmo/0.1/F06/T02` D4 的缓存容量按档数计；D2 的字符串使每档至少出现一次是研究的写法，不改判据。

#### G4 文字栈

40. **文字栈取 parley 0.13.0 整套，关 `std`、开 `libm`（parley 一系已定：`plans/kosmo-0.1.md:208`「文字栈（parley 一系，关掉系统字体发现）」；负责人已定（Q21，2026-11-13），G4-a）。**
    - `kosmo-text` 用 parley 0.13.0 整套：整形（经 harfrust）、断行与段落版面（parley_engine）、命中测试与光标几何；fontique 只登记经 P8 取得的两款字体的字节（决策 48）。关默认特性（不开 `system`），开 `libm`、不开 `std` 与 `complex-scripts`：`std` 经 fontique 带入 memmap2（`fontique@0.13.0:Cargo.toml:48`「"dep:memmap2",」，memmap2 在 unix 上依赖 libc）与按路径打开文件的代码（`fontique@0.13.0:src/font.rs:36`「let file = std::fs::File::open(&**path).ok()?;」），关 `std` 时都不进闭包，库内浮点经 core_maths 与 `libm`（与决策 44 的包装同一个）。实测：关 `std` 开 `libm` 在本机与 Pi 5 用的 musl 静态二进制上能构建（`aarch64-unknown-linux-gnu` 只做了依赖解析），闭包 52 条、没有 libc 与 memmap2；两种构建的整形摘要与末帧在 22 组中逐字节相同，本机与 Pi 5 也相同（决策 50）。所以不用 Q21 所选项写明的退路（开 `std`）；以后关 `std` 不能构建才用它，并在“风险”中登记 memmap2 与 libc（传递依赖，不违反 `docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:157`「外部的窗口、终端、异步运行时、`libc` 与系统字体发现包不进核心库的放行项（K6）」的字面）。
    - 轮廓经 skrifa 0.49.0（与 parley_engine 所用的同一版本），由 `kosmo-text` 直接依赖。
    - 版面坐标：parley 用 `f32`（`parley@0.13.0:src/layout/layout.rs:302`「pub fn break_all_lines(&mut self, max_advance: Option<f32>) {」），在 `kosmo-text` 的出口按决策 43 第 3 点取整一次，之后只用 26.6；`quantize` 关闭。0.1 无回退、无双向，段落方向固定从左到右。

#### G5 两款字体

41. **两款字体（已定：`docs/decisions/0033-kosmo-long-term-plan.md:299`「只用不改动的 OFL-1.1 字体文件」，不子集化（`docs/research/kosmo-target/g-rendering-text.md:509`「推荐默认是不子集化，B21 已按此接受」），不带中日韩字体（B59），放在 `kosmo-text` 的资产目录；角色与字体负责人已定（Q22，2026-11-13），G5-b）。**
    - 角色（随 Q22 确认；研究只举例）：一款比例界面字体（标签、结果、状态区）与一款等宽字体（一行输入的可选样式、对齐的数字列）（`docs/research/kosmo-target/g-rendering-text.md:444`「例如一款比例界面字体与一款等宽字体（两款的角色与具体字体由框架设计 ADR 定）」）。0.1 无回退，每款要覆盖它所担角色的全部字符。
    - 条文：Fira Sans 与 Fira Mono 的静态 Regular，取 google/fonts@`29b4ec6` 的副本：`FiraSans-Regular.ttf`（4.203，456,996 字节）、`FiraMono-Regular.ttf`（3.206，174,596 字节），摘要记入资产清单（值在原型的 `assets/fonts/MANIFEST.json`）。不取可变字体（取实例要改写文件）；提示表不执行。
    - 覆盖（暂定的 258 个码位）：Fira Sans 只缺 U+25A1 `□`，Fira Mono 缺 U+2206 `∆` 与 U+22C5 `⋅`。公式编辑控件以矩形图元画空位（随 Q22 确认；`kosmo/0.1/F06/T06` D2 只要求像素金样），`□` 不在界面字符串中；等宽字体的界面字符串不用 `∆`、`⋅`。正式集合由 `kosmo/0.1/F06/T02` D5 冻结。不预定 0.3 的数学字体。

#### G6 像素格式与缓冲描述

42. **像素格式与缓冲描述（逐点标注）。**
    1. 落点（规则推出，依据任务行与 A7 的 (b)）：在 `display/` D0 的共享类型 crate（暂名 `kosmo-types`，`plans/kosmo-0.1.md:290`「`#![no_std]`、`#![forbid(unsafe_code)]`、外部依赖为 0，纯核心检查通过」），服务器的合成与框架的渲染共用（`docs/research/kosmo-target/s-display-server.md:658`「Alpha 按预乘处理，格式与 Alpha 约定由共享类型 crate 定，服务器与框架共用。」）。两个类型定长、`Copy`、不分配（负责人已定，Q18 按推荐一并确认（第 3 项））。
    2. 集合（负责人已定（Q23，2026-11-13），G6-b）：`PixelFormat` 恰有 `Rgba8Premul`、`Xrgb8888`、`Rgb565`、`Argb8888Premul`，标 `#[non_exhaustive]`，增删变体是 L7 的改动（研究的草图是前三种：`docs/research/kosmo-target/g-rendering-text.md:211`「pub enum PixelFormat { Rgba8Premul, Xrgb8888, Rgb565 /* 冻结的集合 */ }」）。读法（负责人已定，Q18 按推荐一并确认（第 3 项））：`kosmo/0.1/F06/T01` D3 的“开工记录冻结 K 种”读作冻结本集合，K = 4；`kosmo/0.1/F08/T02` D3 的转换金样按同一 K。`Argb8888Premul` 为以后的 ARGB 硬件平面预留，0.1 只有转换与金样调用它。
    3. 命名与字节序（负责人已定，Q18 按推荐一并确认（第 3 项））：打包格式按 DRM fourcc 的读法（从高位到低位列分量，小端存储）：`Xrgb8888` 内存中依次为 B、G、R、X；`Argb8888Premul` 依次为 B、G、R、A，颜色分量已乘 A；`Rgb565` 是 16 位字，R 占第 15–11 位、G 第 10–5 位、B 第 4–0 位。以 `8` 结尾的格式按内存字节次序命名：`Rgba8Premul` 依次为 R、G、B、A，颜色分量已乘 A，即两个候选库画出的像素（`tiny-skia@0.12.0:src/pixmap.rs:466`「The `data` is assumed to have premultiplied RGBA pixels (byteorder: RGBA).」）。与主机字节序无关；X 恒写 `0xFF`；颜色都是 sRGB 编码值。
    4. 缓冲描述（负责人已定，Q18 按推荐一并确认（第 3 项））：`BufferDesc { width: u32, height: u32, stride: u32, format: PixelFormat }`，`stride` 以字节计，像素 (x, y) 的首字节在 `y × stride + x × bpp`，第 0 行在上。构造时校验宽、高 ≥ 1，`stride ≥ width × bpp`，`stride × height` 不溢出 `u32` 且不超过 `kosmo/0.1/F06/T01` D6 的上限。旋转不在描述中；损伤区域类型归 `kosmo/0.1/F06/T01` D3。
    5. 转换（负责人已定，Q18 按推荐一并确认（第 3 项）；`Argb8888Premul` 的各对随 Q23 规则推出）：`kosmo-types` 提供一个不分配的转换函数（源描述与字节、源矩形、目标），服务器与 `kosmo-render` 共用它与向量（研究原写可以共用，`docs/research/kosmo-target/g-rendering-text.md:228`「两边可以共用一组转换向量作测试，使客户端转换与服务器转换的规则一致」；本 ADR 写成规则，告知显示栈 ADR）。只用整数运算：两种预乘格式之间只换字节次序；预乘格式到不透明格式直接取预乘后的分量；位数减少时 5 位为 `(c × 31 + 127) / 255`、6 位为 `(c × 63 + 127) / 255`；位数增加时 `(v × 255 + m / 2) / m`（m 为 31 或 63）；不透明格式到预乘格式时 A 取 255；同格式逐行复制。四种格式之间有 12 个有序对。不抖动（X6）。
    6. 渲染一侧的缓冲（规则推出：候选库只画 `Rgba8Premul`，局部重画要上一帧）：`kosmo-render` 保留紧排的 `Rgba8Premul` 上一帧（两个候选库都紧排：`vello_common@0.4.0:src/pixmap.rs:50`「Returns `None` if `buf` is not exactly `width * height * 4` bytes long.」；`tiny-skia@0.12.0:src/pixmap.rs:453`「The data is not aligned, therefore width == stride.」），提交前按损伤矩形转换写入目标缓冲；双缓冲的补画（缓冲年龄）在呈现一侧，可按任意矩形重新转换。所选的 vello_cpu 宽高为 `u16`，上限 65,535，`kosmo/0.1/F06/T01` D6 的缓冲上限须在其内（`vello_cpu@0.4.0:src/render.rs:177`「pub fn new(width: u16, height: u16) -> Self {」）。

#### G7 布局与光栅的数值表示

43. **数值表示（第 1 点负责人已定（Q24，2026-11-13），G7-a；第 2 点负责人已定，Q18 按推荐一并确认（第 4 项）；第 3、4 点规则推出）。**
    1. `i32` 的 26.6 定点（单位 1/64 像素，暂名 `Fx`）贯穿版面坐标、布局、文字位置与字号、显示列表的几何；类型在共享类型 crate（`kosmo/0.1/F06/T00` D1 的“几何”），自写、零依赖；L1 的版面查询用同一表示。研究推荐同此（`docs/research/kosmo-target-foundations.md:116`「研究推荐布局与版面用整数定点（例如 $1/64$ 像素）」）。
    2. 运算、舍入与范围：乘除经 `i64` 中间值；舍入只经共享类型 crate 中的一个函数，规则是“就近，平分时向正无穷”，即 `floor(v + 1/2)`，取到整像素为 `(x + 32) >> 6`；输入为 `f32` 时先取 `floor`、再以精确的小数部分与 1/2 比较；只用决策 44 允许的取整与比较。布局输入（约束、内容尺寸、滚动偏移）的绝对值不超过 2^18 像素（即 2^24 个单位，与第 3 点 `f32` 精确的范围一致），入口拒绝超出的；定点运算检查溢出，越界时整次布局或绘制返回可区分的错误，不 panic（决策 6 所引的“有界”）；`kosmo/0.1/F06/T03` 的开工记录按此写上限（读法）。
    3. 与外部库的交界只在：进光栅库时转为库的坐标类型（`v as f32 / 64.0` 在 |v| ≤ 2^24 时精确，`kosmo/0.1/F06/T01` D6 的缓冲上限须在其内；转 `f64` 总是精确，vello_cpu 的坐标是 kurbo 的 `f64`：`kurbo@0.13.1:src/point.rs:30`「pub x: f64,」）；字形轮廓按决策 39 第 1 点转入；文字库以 `f32` 排版时（`parley_engine@0.13.0:src/glyph.rs:9`「pub x: f32,」）出口乘 64（精确）后按第 2 点取整，入口宽度精确转 `f32`，parley 的像素对齐关闭（`parley@0.13.0:src/context.rs:82`「Set `quantize` as `true` to have the layout coordinates aligned to pixel boundaries.」）；无障碍边界框精确转换（决策 32）。依赖内部的浮点由选型核对（M7），检查管不到（`docs/research/kosmo-target/z-engineering-verification.md:979`「规则只约束 kosmo 自己的代码；依赖内部的浮点与分派要在选型时核对，不能靠检查。」）。
    4. 金样：布局树与显示列表按 26.6 的整数写出，第 2 层金样记的就是交给光栅的数（`docs/research/kosmo-target/z-engineering-verification.md:793`「坐标以 $1/64$ 像素的整数写出」）。

#### G8 超越函数的来源

44. **kosmo 代码中的超越函数只经一个包装模块调用精确锁定的 `libm`（第 1 点规则推出；第 2 点负责人已定（Q25，2026-11-13），G8-b；第 3 点规则推出，其中超越函数之外的禁用负责人已定，Q33 按推荐一并确认（第 9 项））。**
    1. 范围：“确定性路径”指写出版面坐标、布局树、显示列表、字形位置、覆盖率或像素的 kosmo 代码（`plans/kosmo-0.1.md:208`「规则写明在渲染、文字与布局路径中禁用或改用纯 Rust 实现，并由检查核对」）。0.1 中是 `kosmo-types`、`kosmo-ui`、`kosmo-render`、`kosmo-text`、`kosmo-controls`、`kosmo-math-controls` 的全部目标（`src/`、测试与示例）；以后的 crate 按这一定义判断，检查的配置对全仓生效（决策 46），不另给创建它的任务加义务；`display/` 是否纳入由显示栈 ADR 定。
    2. 来源：确定性路径需要超越函数时只经一个包装模块（暂放 `kosmo-render`，暂名 `det_math`），它调用精确锁定的 `libm 0.2.16`（C5），`libm` 进 `kosmo-render` 的放行项（决策 49）；其余代码只用浮点的基本运算（`+`、`-`、`*`、`/`、`%`）、`sqrt`、`mul_add` 与结果唯一确定的操作：取整（`floor`、`ceil`、`round`、`round_ties_even`、`trunc`）、`abs`、`signum`、`copysign`、比较、`div_euclid`、`rem_euclid` 与 `as` 转换；取较小、较大与夹取用显式比较或先转成整数。细则（负责人已定，Q35 按推荐一并确认（第 2 项））：包装的函数只用 `f32`、`f64` 签名，逐个转调 `libm`，不另做近似；0.1 中没有确定性路径的调用者（选定时题面已写明），由单元测试各测一例；`arch` 在 AArch64 上只把六个函数换成硬件指令（`libm@0.2.16:src/math/arch/mod.rs:26–32`「pub use aarch64::{……fma,……fmaf,……rint,……rintf,……sqrt,……sqrtf,」），都是正确舍入的运算，开与不开结果相同（C5 的读码；原型 S4 的点表在两种构建下逐字节相同）；依赖按默认特性依赖 `libm` 时合并特性会打开它（`core_maths@0.1.1:Cargo.toml:36–37`「[dependencies.libm]……version = "0.2"」；所选的 vello_cpu 一侧 kurbo、color、fearless_simd 同样不关默认特性：`kurbo@0.13.1:Cargo.toml:139–141`「[dependencies.libm]……version = "0.2.16"……optional = true」，tiny-skia 一侧同：`tiny-skia-path@0.12.0:Cargo.toml:52–54`「[dependencies.libm]……version = "0.2.16"……optional = true」），放行项写解析后的特性（决策 49 第 5 行）。谁在 0.1 建包装模块是新义务，登记为发现 UD-50（Q32）。数表也可以离线生成为常量并写明生成命令（先例 `progress/data/kosmo-0.1/f00-t02-d3-scenes.tsv:5`「点表在本机生成一次，作为数据文件随原型分发，帧内与 Pi 5 上都不调用超越函数」）。
    3. 检查的规则（依据所锁工具链的标准库文档）：
       - 包装模块之外不直接调用 `libm`、`core_maths` 一类（kosmo 的 crate 中只有 `kosmo-render` 以 `libm` 为直接依赖，K6，`plans/kosmo.md:66`「每个 crate 的直接外部依赖（名称、精确版本与特性）恰为布局表对它的放行项」）。
       - 禁用文档带 “Unspecified precision” 一节的 `f32`、`f64` 方法（`rust-src@1.99.0:library/std/src/num/f32.rs:685`「The precision of this function is non-deterministic. This means it varies by platform, Rust version, and」）。工具链 1.99.0 中稳定的 29 个：`std` 中 `powi`、`powf`、`exp`、`exp2`、`ln`、`log`、`log2`、`log10`、`abs_sub`（已弃用）、`cbrt`、`hypot`、`sin`、`cos`、`tan`、`asin`、`acos`、`atan`、`atan2`、`sin_cos`、`exp_m1`、`ln_1p`、`sinh`、`cosh`、`tanh`、`asinh`、`acosh`、`atanh`，`core` 中 `to_degrees`、`to_radians`；未稳定的 `gamma`、`ln_gamma`、`erf`、`erfc` 先列入。`sqrt` 与 `mul_add` 正确舍入，不在清单（`rust-src@1.99.0:library/std/src/num/f32.rs:194`「The result of this operation is guaranteed to be the rounded」）。
       - 禁用文档写明结果不确定的其他方法：`algebraic_add`、`algebraic_sub`、`algebraic_mul`、`algebraic_div`、`algebraic_rem`（`rust-src@1.99.0:library/core/src/num/f32.rs:1736`「#[stable(feature = "float_algebraic", since = "1.98.0")]」；`rust-src@1.99.0:library/core/src/primitive_docs.rs:1336`「Algebraic operations are non-deterministic.」），以及 `min`、`max`、`clamp`（`rust-src@1.99.0:library/core/src/num/f32.rs:1099`「compare equal (such as for the case of `+0.0` and `-0.0`), either input may be returned」），零的符号会进入逐字节序列化。
       - 方法调用、路径调用与函数指针都按解析出的接收者类型报出，自有类型的同名方法不报；测试中的期望值写成常量；检查不能在源码中逐处关闭（包装模块除外）。负例 6 个（方法调用、路径调用、函数指针、`algebraic_*`、`min`/`max`/`clamp`、包装之外的 `libm`），正例 1 个（自有类型的 `sin`）。清单由工具链的文档生成，升级时重新生成（X11）。`no_std` 代替不了本检查：`core` 的浮点数学将以固有方法稳定（`rust-src@1.99.0:library/core/src/num/f32.rs:1791`「They will be stabilized as inherent methods.」），而 `to_degrees`、`algebraic_*`、`min`、`max` 已在 `core` 中。依赖内部归决策 45。

45. **依赖内部的来源：所选库关 `std`、开 `libm` 一类特性（文字栈负责人已定（Q21，2026-11-13）；光栅库与核对负责人已定（Q26，2026-11-13），D-a）。**
    - 条文：所选光栅库 vello_cpu 也关 `std`、开 `libm`（决策 38），与文字栈同一模式，使 kosmo 代码（决策 44）与依赖内部的超越函数都来自同一个 `libm 0.2.16`（M9 为 0）。工作区内任何包为它们开 `std` 即失败，由特性表（K6）加按解析后特性的核对（负例 1 个）执行。M7 测得 C1、C2、C3 关 `std` 都能构建且都改走 `libm`；以后有库关 `std` 不能构建时，逐库在放行条目表写明，经 L7 的改动程序。
    - 依据：`progress/data/kosmo-0.1/f00-t02-d2-items.tsv:9`「依赖内部：按库关 `std`、开 `libm` 一类特性，是否生效由 ADR 实测」；开 `std` 时走平台数学库（`vello_common@0.4.0:src/lib.rs:23`「At least one of `std` and `libm` is required; `std` overrides `libm`.」；`tiny-skia-path@0.12.0:src/scalar.rs:84`「#[cfg(all(not(feature = "std"), feature = "no-std-float"))]」）；平台数学库的调用影响像素，例如 vello 的描边经 kurbo 用 `atan2` 求圆角连接（`kurbo@0.13.1:src/stroke.rs:492`「let angle = cross.atan2(dot);」），S4 的折线即圆角连接；tiny-skia 一侧（M7）是三次方程求根的 `acos`、`cos`（`tiny-skia@0.12.0:src/path64/cubic64.rs:325`「let theta = (r / q3.sqrt()).bound(-1.0, 1.0).acos();」，tiny-skia-path 的 `src/path_geometry.rs` 同），高精度管线的 gamma（`tiny-skia@0.12.0:src/pipeline/highp.rs:1164`「p.r = p.r.powf(2.2);」）与旋转变换（`tiny-skia-path@0.12.0:src/transform.rs:83–84`「let a = v.cos();……let b = v.sin();」），关 `std` 开 `no-std-float` 时经 `libm`（`tiny-skia-path@0.12.0:src/scalar.rs:110`「libm::sinf(self)」）。三类主机的数学库各不相同：macOS 的系统库，托管 runner 的 glibc（Pi 5 的测量用静态链接的 musl，决策 50），以及 krepi 0.1 的 newlib（`docs/decisions/0034-krepi-process-posix-linux-baseline.md:130`「在 0.1 的初始线程 newlib（newlib 4.6.0.20260123，由 `krepi/0.1/F05/T00` 搬运）之上」）。
    - 测量（M7 与决策 50，只作参考）：三个库 `std` 与 `libm` 同开时都是 `std` 生效（read-fonts 的固有方法优先于 core_maths 的 trait 方法），工作区里一处开 `std` 就切回平台数学库，所以按解析后的特性核对。C1–C3 关 `std` 都能构建。两种构建的末帧与整形摘要在本机、Pi 5 上各 22 组都相同，两台机器之间也相同：这些场景里 macOS 的系统数学库、musl 与 `libm` 没有造成像素差，不能推到 glibc 与 newlib。代价（no-std 1 次对 std 5 次合并的 p50，两个微秒级阶段除外）：Pi 5 上 tiny-skia −1.2% 至 +0.8%，vello_cpu 慢 0.3%–17.7%（S3 只重新断行 10.500 对 8.920 ms）；本机 vello_cpu 慢 5.9%–21.2%，tiny-skia −1.6% 至 +4.0%（历史记录）。

46. **检查的执行方式（建议，不交负责人、不约束下游，留在决策中只为保持编号；执行者见 UD-46：`progress/projects/kosmo-0.1.md:144`「检查与负例的执行者由下一次 kosmo 计划变更定，或由 `kosmo/0.1/F06/T01` 的开工记录把 D5 读作含这项检查（改判据须经负责人批准，TS-06）」）。** 建议 E-a：根 `clippy.toml` 加 `disallowed-methods`（决策 44 第 3 点）与 `disallowed-types`（X4），工作区把两条设为 `deny`；layout 一步拒绝范围内的 `allow`、`expect`（包装模块的一处除外）与根之外的 `clippy.toml`（Clippy 只读最近的一份，`kosmo@145628c:clippy.toml:2`「the nearest clippy.toml at or above a crate's directory.」）；负例是夹具 crate。根配置对全仓生效，比决策 44 第 1 点宽，告知显示栈 ADR。新加的核对若被采纳，照 ADR-0043 决策 20 的先例作为 L7 的登记写成 K 表的新行，经 TS-06。局限：仓库外的配置（如 `CLIPPY_CONF_DIR`）可以改变 Clippy 读到的文件。

#### G9 其余确定性规则

47. **跨主机确定性规则 X1–X12（逐条标注；X3、X4、X6 与 X10 的摘要一点负责人已定（Q27，2026-11-13），全部按推荐；建议 `kosmo/0.1/F06/T01` 开工记录冻结 J = 12，`plans/kosmo-0.1.md:291`「跨主机确定性规则（按框架 ADR，开工记录冻结 J 条）写进 testkit 的规则文档」）。** testkit 的规则文档是 kosmo 的公开文字，只写技术规则。
    - X1 平台数学函数，kosmo 代码：即决策 44（Q25）。X2 依赖内部：即决策 45（Q21、Q26）。
    - X3 SIMD 级别与代码生成（G9-a）：像素与文字路径的 SIMD 级别只由编译目标决定，不在运行时检测；调用光栅库时显式给定（vello_cpu 的 `RenderSettings`，决策 38），取目标平台集合（`kosmo@145628c:layout.toml:49`「targets = ["aarch64-unknown-linux-gnu", "aarch64-apple-darwin"]」）共同的基线 Neon；依赖中按 `neon` 以外目标特性分支的路径在选型时逐库列出（M8：tiny-skia 只按编译期的 `cfg`；vello_cpu 默认经 `Level::try_detect()`，fearless_simd 只在 x86 上检测，AArch64 上即 Neon，原型 `detect` 与 `baseline` 的末帧在 22 组中相同，两个自行检测的像素转换函数不调用（决策 38）；parley 一系没有运行时分派，hashbrown 只按编译期的 `neon`；`libm` 的 `arch` 见决策 44。编译期按其他目标特性的分支未逐库全检，已知 `libm@0.2.16:src/math/arch/mod.rs:35`「#[cfg(all(f16_enabled, target_feature = "fp16"))]」只涉及 `f16` 函数）。构建不加 `-C target-cpu`、`-C target-feature`，不用 `algebraic_*`；rustc 默认不收缩 FMA、不重排加法，只在 `aarch64-apple-darwin` 上核对过，`aarch64-unknown-linux-gnu` 未测（本机工具链没有该目标的标准库，musl 目标上也没做汇编核对），间接证据是 132 组摘要两台机器相同；krepi 用户态 target 的基线不同时按 X12 比较。核对：M8；级别常量的单元测试（建议 1 例）；X12。
    - X4 哈希容器（H-a；`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:157`「默认哈希器的 `HashMap`、`HashSet` 不在清单，确定性归 L7。」）：确定性路径的 kosmo 代码不用 `std::collections::HashMap`、`HashSet` 与 `std::hash::RandomState`（含经再导出取得的），改用有序容器。依赖内部的哈希容器由金样核对（hashbrown 0.17.1 的 `default-hasher`，`hashbrown@0.17.1:src/hasher.rs:4`「foldhash::fast::RandomState,」，种子每次运行不同；测得 S3 与其余各组的整形摘要和末帧摘要在 5 次独立进程之间都相同，本机与 Pi 5 也相同，但依赖内部的遍历未逐处审查）。核对：`disallowed-types`，负例 1 个。
    - X5 线程（设备上单线程负责人已定，B30；库特性一项规则推出）：确定性路径不起线程，所选库不开起线程的特性，放行清单中没有 rayon 与 crossbeam 一族（`docs/research/kosmo-target/g-rendering-text.md:229`「`vello_cpu` 的多线程特性不开」）；以后要多线程光栅，先证明分块合并与线程数无关，经 L7 的改动程序。核对：K16；K6 的特性表（建议负例 1 个）；M4（实测：C1–C5 在所开特性下都不起线程，起线程的代码只在 vello_cpu 的 `multithreading` 与各库的测试中；本机运行原型 S3 时每 0.2 s 数一次线程，最多 1 个）。
    - X6 颜色（C-a）：颜色是 sRGB 编码的 8 位常量，不做色彩管理；合成在 sRGB 编码的预乘值上做，用所选库的管线（vello_cpu 开 `u8_pipeline`，决策 38；对照：tiny-skia 自选 lowp 或 highp，`tiny-skia@0.12.0:src/pipeline/mod.rs:20`「the lowp pipeline will be used. Otherwise, the highp variant will be used.」）；RGB565 只在提交时按决策 42 第 5 点转换，不抖动（`docs/research/kosmo-target/z-engineering-verification.md:946`「不做色彩管理，sRGB 常量；RGB565 的转换若抖动，只用有序抖动」）。核对：`kosmo/0.1/F08/T02` D3 的转换金样；X12。
    - X7 字体来源（负责人已定：B21、ADR-0043 决策 20、任务行的“关掉系统字体发现”）：字体只来自 `kosmo-text` 的资产目录（经 P8，决策 48），系统字体发现关闭。核对：`plans/kosmo-0.1.md:292`「字体只来自资产目录，系统字体发现关闭（放行项特性表的负例 1 个）」；M5（实测：各组合的闭包中没有系统字体发现的包；fontique 的系统后端只在 `system` 下，按路径读字体文件的代码与 memmap2 只在 `std` 下，决策 40 两者都不开；本机运行原型 S3 时 `lsof` 没有字体文件）。
    - X8 与环境无关（规则推出）：只依赖输入，不读区域设置与环境变量，断行数据编进二进制、选项写成常量，记录不写墙钟时间（`docs/research/kosmo-target/z-engineering-verification.md:942`「注入时钟；不读 locale；记录不写时间戳」）。
    - X9 浮点值有限（规则推出）：布局树、显示列表与它们的序列化中不出现 NaN 与无穷，入口检查（`rust-src@1.99.0:library/core/src/primitive_docs.rs:1263`「The result has a non-deterministic sign.」）。建议在 `kosmo/0.1/F06/T01` D6 的拒绝用例中加 NaN 1 例。
    - X10 摘要与渲染方式：像素金样只由 CPU 光栅器产生（规则推出，`docs/research/kosmo-target/z-engineering-verification.md:945`「测试只用 CPU 渲染」）；像素的比较对缓冲描述与原始字节求 SHA-256、不经图像编码，取研究两种做法中的后一种（`docs/research/kosmo-target/z-engineering-verification.md:944`「固定参数、不写元数据，或比较解码后的像素摘要」）；金样文件属金样治理（`kosmo/0.1/F06/T01` D4）。
    - X11 锁定与升级（规则推出）：工具链与所选库精确锁定，升级各用单独的 PR，金样按 `kosmo/0.1/F06/T01` D4 的治理更新，X1 的清单随工具链重新生成（`docs/research/kosmo-target/z-engineering-verification.md:982`「工具链升级可能改变浮点结果（Z05），升级 PR 单独处理金样」）。
    - X12 权威与比较（负责人已定，B37）：托管 CI 为权威；本机与托管 CI 的金样摘要逐个比较，不同即按 TS-07 第 8 项停止（`docs/decisions/0033-kosmo-long-term-plan.md:315`「像素金样容差为 0，托管 CI 为权威；跨主机金样不同即按 TS-07 第 8 项停止」）。
    - 执行者：X1–X5、X9 的检查与负例、X1 清单的重新生成与 dev.1 中框架一侧的格式转换在现行判据中没有执行者，按 UD-46 处理（经负责人按 TS-06 批准）。

#### G10 字体的取入方式

48. **字体经平台接口 P8 取入（L6、L7 共有；负责人已定（Q28，2026-11-13），G10-b；已定：`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:158`「字体与资源只来自所属 crate 的资产目录，取入方式归 L6、L7」；细则负责人已定，Q35 按推荐一并确认（第 1 项））。**
    - P8 `ResourceProvider` 保留：`resource(&self, id: ResourceId) -> Result<&[u8], PlatformError>`；`ResourceId` 是 kosmo 的值类型，0.1 只有两款字体，取资产清单中的文件名。
    - 框架一侧：外壳 `run` 与单轮入口在第一轮之前经 P8 取两款字体，交给 `kosmo-text` 的字体集构造函数；`kosmo-text` 只接受字节，不依赖 `kosmo-platform`、不持平台句柄（决策 26），仍是核心库。
    - 后端一侧：两种后端在构造时由构造方给出资源表（标识 → 字节），自己不读文件。构造方（驱动方、`kosmo/0.1/F07/T00` 的装配处）从资产目录取字节，`include_bytes!` 嵌入或在边界 crate 中读文件由构造它的任务定；`include_bytes!` 的路径须满足 K7（`plans/kosmo.md:67`「符号链接与 `include!` 一类的字面路径不出所在工作区」）；期望摘要是 `kosmo/0.1/F06/T02` D1 的资产清单。
    - 资源缺失：表中没有或经 P10 注入时返回 `NotFound`、状态不变；外壳在启动时遇到即调用 `shutdown` 并返回可区分的退出状态。一致性套件含 P8 的“交回构造时的字节”与“资源缺失”（读法：`kosmo/0.1/F06/T04` D1、`kosmo/0.1/F08/T04` D3）。
    - 依据：研究的草图写字体经平台接口取入（`docs/research/kosmo-target/i-platform-integration.md:127`「fn resources(&self) -> &dyn ResourceProvider;」；`docs/research/kosmo-target/z-engineering-verification.md:325`「字体只来自资产目录、由平台接口提供，不由核心库直接读文件」）；开工数据的 P8 用途 `progress/data/kosmo-0.1/f00-t02-d1-platform-traits.tsv:9`「取入方式与 L7 一起定，改为编译期嵌入时本项删去」，没有改为编译期嵌入，所以保留。以后设备上可从只读系统映像映射字体（`docs/research/kosmo-target/g-rendering-text.md:435`「设备上以后也可以从只读系统映像映射（krepi 0.3「存储栈」之后）」），接口不变。

#### 放行条目

49. **放行条目（写法规则推出；冻结的含义负责人已定（Q29，2026-11-13），RL-a；内容随 Q14、Q15、Q19–Q21、Q25、Q26 的回答）。**
    - 依据：`plans/kosmo-0.1.md:208`「所选库的放行条目（包名、精确版本、特性，共 N 项）冻结，由 `kosmo/0.1/F06` 的承接任务加入放行表」；K6 的第一级（`plans/kosmo.md:66`）；写法 `plans/kosmo.md:35`「`version = "=x.y.z"`，`Cargo.lock` 记校验和」。
    - 写法：每行一个直接外部依赖，末行“共 N 项”；只计放行项，同一包被两个 crate 依赖算两行；放行清单由承接任务从锁文件生成。
    - 冻结的含义（RL-a）：承接任务照表写入；此后同一包换版本或特性是单独的 PR，按依赖检查与金样分类更新处理，不是 L7 的改动；换包或加包才是 L7、L6 的改动（`docs/research/kosmo-target/g-rendering-text.md:405`「精确锁定，升级作为单独的 PR，按类别重审金样」）。本条不改 L11 与评审分级。
    - 表（N = 5；各行的特性名定稿时以 `cargo info` 在 crates.io 上逐个核对，都存在）：

      | # | 包 | 版本 | `default-features` | 所开特性 | 所属 crate | 承接任务 | 来自 |
      | --- | --- | --- | --- | --- | --- | --- | --- |
      | 1 | `vello_cpu` | `=0.4.0` | `false` | `u8_pipeline`、`libm`；不开 `std`、`multithreading`、`png`、`text`、`f32_pipeline` | `kosmo-render` | `kosmo/0.1/F06/T01` D2 | 决策 38、45（Q19、Q26） |
      | 2 | `parley` | `=0.13.0` | `false` | `libm`；不开 `std`、`system`、`complex-scripts`（关 `std` 测得能构建，决策 40） | `kosmo-text` | `kosmo/0.1/F06/T02` D6 | 决策 40（Q21） |
      | 3 | `skrifa` | `=0.49.0` | `false` | `libm`；不开 `std`、`autohint_shaping` | `kosmo-text` | `kosmo/0.1/F06/T02` D6 | 决策 39、40（Q20、Q21） |
      | 4 | `accesskit` | `=0.25.2` | `false`（它没有默认特性） | 不开 `serde`、`schemars`、`pyo3`、`enumn` | `kosmo-platform` | `kosmo/0.1/F06/T04` | 决策 32、34（Q14、Q15） |
      | 5 | `libm` | `=0.2.16` | `false` | 不另开；解析后为 `arch`、`default`（`default` 只含 `arch`；kurbo、color、fearless_simd 与 core_maths 按默认特性依赖 `libm`，决策 44） | `kosmo-render` | `kosmo/0.1/F06/T01` D2（读法） | 决策 44（Q25） |
      | | 共 N 项 | | | | | | N = 5 |

    - 第 4 行起草时未测，定稿时以依赖解析写定（决策 34）；五行一起解析时各包的版本不变。
    - 观察值（不冻结）：五行合起来的可达集按 `cargo tree` 的正常加构建依赖计 70 条（第 1–3、5 行 68 条，加 accesskit 与 uuid），进二进制 57 条，`cargo metadata` 的正常依赖计 73 条（含只因弱依赖特性列出、构建不编译的包）；两个目标逐项相同，同名多版本 0 项（M9）。起草时以 tiny-skia 为第 1 行，第 1–3、5 行为 59 条。

### D3 参考数据

50. **参考数据（任务行 D3 与开工记录；规则推出）。** 场景是 `progress/data/kosmo-0.1/f00-t02-d3-scenes.tsv` 的 S1–S6，帧时间只作参考、不进收据、不作判据；主机测量写入历史记录（本机核对）。Pi 5：`progress/history/kosmo/2026-11-13-f00-t02-start.md:30`「Pi 5 方案负责人原则同意。原型与脚本写出后，实际命令与 SHA-256 再交确认，确认后在 ADR 选渲染器之前测；否则 ADR 写“未在 Pi 5 上测”与原因。」。命令与 SHA-256 已获负责人确认（工件目录 `decisions.md:34`「确认，现在就做 (Recommended)」；预检所需的 `vcgencmd` 改为 `sudo -n` 只读查询，改后的脚本另经确认，`decisions.md:36`「改用 sudo -n vcgencmd 只读查询 (Recommended)」），2026-11-14T04:49:33Z–04:54:42Z 在 Pi 5 上测完，“复核条件”第 4 条因此不适用。
    - Pi 5 的运行：Raspberry Pi 5 Model B Rev 1.1（4 核，8 GB），Raspberry Pi OS Lite 64 位（Debian 13 trixie），内核 6.18.50+rpt-rpi-2712，主动散热；std 与 no-std 两个二进制都是 `aarch64-unknown-linux-musl` 的静态链接（libc 与数学库是 musl，不是系统的 glibc），板上的 SHA-256 与本机构建的相同；每个进程以 `taskset -c 3` 固定在一个核上，调速器 ondemand，2.4 GHz；224 个进程退出码都是 0，温度 35.6–44.4 °C，`get_throttled` 始终为 `0x0`，引导程序版本测前测后相同（`1accd665…`）。矩阵与本机相同：6 个场景（S1 三个尺寸）× 两个光栅库 × 两个文字栈 × 5 次，另有三个画法或级别的变体与 no-std 二进制各 1 次，共 132 组；正文字体为 G5-a Noto Sans 可变字体的默认实例（不是 Q22 所选的 G5-b，帧时间与 S3 的行数随字体变）。原始数据在工件目录 `runs/pi5-20261114T044930Z/`，本机的在 `runs/host-20261114T041324Z/`。
    - 与冻结场景的不同（原型 `README.md` 第 5 节）：S6 的按钮文字由“恢复默认”改为 “Restore defaults”（0.1 不带中日韩字体，B59；改的是冻结内容，负责人 2026-11-13 认可：「认可，ADR 与批次记录写明 (Recommended)」）；S3 分“只重新断行”（主要数字）与“从头整形加断行”（上界）两个阶段；S4 的分段以与帧分开计时的隔离遍为准；各场景都单列冷帧；S3、S6 沿用 S1 的状态区。
    - 下表单位为 ms，“对”前为 tiny-skia、后为 vello_cpu，默认画法，文字栈 parley（S3 另列 lower）；p50、p95 等按最近秩取，样本数等于冻结表。本机的数字写入历史记录（本机核对），末帧与整形摘要、局部重画的比较结果都与 Pi 5 相同，不列在本 ADR。

    | 场景 | 组合 | 记入本 ADR 的指标（冻结的场景表） | Pi 5 |
    | --- | --- | --- | --- |
    | S1 历史页整帧（800×480、1280×720、1920×1200） | C1、C2 各与 C3 | 整帧 p50、p95、最大、最小；冷帧；分段计时；确定计数；末帧 SHA-256 | p50 / p95 / 最大 / 最小：800×480 1.340 / 1.428 / 1.835 / 1.283 对 0.799 / 0.847 / 1.236 / 0.777；1280×720 1.941 / 2.015 / 2.416 / 1.868 对 1.743 / 1.814 / 2.545 / 1.675；1920×1200 3.555 / 3.656 / 4.655 / 3.474 对 4.974 / 5.188 / 6.575 / 4.710。冷帧 r1–r5 的范围，按尺寸：2.198–2.731、3.330–3.428、6.013–6.937 对 1.633–1.681、2.910–3.034、6.210–6.363。分段 p50（布局与整形、光栅化、格式转换），按尺寸：0.058、0.947、0.286，0.061、1.144、0.685，0.064、1.729、1.710 对 0.063、0.402、0.286，0.082、0.905、0.700，0.090、3.050、1.771。确定计数：命令 16、字形 61、触及像素为整帧 |
    | S2 单行编辑的小更新区域 | 同上 | 按键与光标翻转的中位数、p95、最大；与 S1 整帧中位数之比；局部与整帧逐字节相同 | 按键 0.388 / 0.668 / 0.782 对 0.143 / 0.212 / 0.280；光标翻转 0.026 / 0.026 / 0.067 对 0.011 / 0.011 / 0.040；对 S1 1280×720 整帧中位数之比：按键 0.200 对 0.082，光标 0.013 对 0.006；触及像素：按键 39,680，光标 48；局部与整帧：vello_cpu 两个阶段都逐字节相同，tiny-skia 都不同（592 个像素，每通道最多差 1；决策 38 第 3 点） |
    | S3 长段落整形与断行 | C3、C4 × C1、C2 | 整形与断行、光栅化的中位数、p95、最大；整形结果与末帧 SHA-256 | 帧时间 p50 / p95 / 最大：只重新断行 29.446 / 29.849 / 30.672 对 8.920 / 9.102 / 9.788（lower 29.318 / 29.734 / 30.673 对 8.899 / 9.108 / 9.811）；从头整形加断行 30.199 / 30.640 / 31.374 对 9.590 / 9.800 / 10.572。整形与断行（与光栅库无关，取 tiny-skia 一组）：parley 只断行 0.082 / 0.085 / 0.095、从头 0.790 / 0.799 / 0.889，lower 0.016 / 0.016 / 0.025、0.339 / 0.343 / 0.365。光栅化（parley，只断行）27.329 / 27.671 / 28.509 对 6.799 / 6.942 / 7.334。18 行、1,916 个字形 |
    | S4 函数图 | C1、C2 | 中位数、p95、最大；分段计时；末帧 SHA-256 | 5.343 / 5.540 / 6.559 对 2.938 / 3.037 / 3.830；分段 p50（隔离遍）：网格与轴 1.466 对 1.364，折线 2.226 对 1.700，刻度文字 0.481 对 1.212；路径段 1,999、字形 50；两种文字栈的末帧不同（刻度标签按各自报告的宽度居中） |
    | S5 滚动 | C1、C2 | 中位数、p95、最大；16.7 ms 与 33.3 ms 之内的帧比例 | 3.960 / 4.177 / 4.795 对 1.998 / 2.233 / 2.918；16.7 ms 与 33.3 ms 之内的帧比例两者都是 1.000；可见条目 p50 11（每帧 11–12）、末帧字形 211；局部与整帧：vello_cpu 相同，tiny-skia 窗口首行最多差 13 |
    | S6 设置页 | C1、C2 | 整帧与开关的中位数、p95、最大；末帧 SHA-256 | 整帧 4.716 / 4.809 / 5.539 对 2.654 / 2.821 / 3.695；开关 0.038 / 0.042 / 0.058 对 0.016 / 0.016 / 0.056；抗锯齿路径 14、字形 204；开关的局部与整帧两者都相同 |

    - 摘要与帧预算：默认配置每组 5 次独立进程的末帧 RGBA8 摘要、整形摘要与确定计数都一致；全部 132 组的末帧摘要与整形摘要本机与 Pi 5 逐字节相同；同一台机器上 std 与 no-std 两种构建的 22 组也相同。Pi 5 上默认画法的计数帧中，只有 tiny-skia 的 S3 超过 16.7 ms（两个阶段都在 33.3 ms 之内，最慢 31.374 ms），其余都在 16.7 ms 之内。三个变体与 no-std 构建的帧时间见决策 38 第 3 点与决策 45，逐组的数字在 `aggregate.json`。

### D4 交叉构建与复核条件

51. **交叉构建取任务行的后一结果（规则推出）。** 任务行：`plans/kosmo-0.1.md:208`「未 COMPLETE 的，在 ADR 的风险一节登记并指向目标全集 0.3 的 Z04；两种结果都满足本条」；冻结时 `progress/history/kosmo/2026-11-13-f00-t02-start.md:31`「`krepi/0.1/F05/T00` 冻结时为 PLANNED（krepi 状态页），取后一结果，风险一节指向目标全集 0.3 的 Z04。」，到 `18a0d8e` 仍是 PLANNED。本 ADR 不做交叉构建，在“风险”第 1 条登记，补做见“复核条件”第 3 条；原型在本机与 Pi 5 上的构建不替代它（`docs/research/kosmo-target/z-engineering-verification.md:331`「不得仅为让依赖编译而伪装 Linux target。」）。

52. **Masonry 的复核条件（条件负责人已定，ADR-0033 决策 16，原文见决策 4；判定的读法与何时去查负责人已定（Q30，2026-11-13），D4-a）。**
    - 判定：crates.io 上出现一个 masonry 版本（或它拆出、供控件树使用的包，如 masonry_core），存在一组特性使它把控件树画进 CPU 内存中的像素缓冲，且依赖闭包中没有 wgpu；只在源码仓库主分支上出现的不算（`plans/kosmo.md:35`「外部依赖只用 crates.io 上精确锁定的包」）。
    - 复核的内容：通用控件层（`kosmo-controls`，F2）是否改用 Masonry；逐项核对依赖闭包、许可与构建脚本（B20），是否起线程（B30），R1–R11 能否写成它的结构，它的渲染与决策 37、38 能否共存，控件层的边界（决策 4）是否仍干净。
    - 现状（2026-11-13 只读查询 crates.io）：最新是 masonry 0.4.0（2025-10-29），masonry 与 masonry_core 0.4.0 都依赖 `vello ^0.6.0` 的默认特性（`wgpu`、`wgpu_default`），不依赖 vello_cpu；研究提到的 `masonry_imaging` 不在 crates.io 上。条件不成立，与研究一致（`docs/research/kosmo-target/w-framework-core.md:141`「0.4 的渲染要 GPU（Vello 经 wgpu）」）。
    - 何时去查（D4-a）：每次 kosmo 版本实例化的计划变更查一次 crates.io 上 masonry 的最新版本与依赖，记日期与结论；条件成立时由该次计划变更建复核行（`docs/research/kosmo-target/w-framework-core.md:195`「Masonry 复核在条件成立时由当时版本的计划变更建行」），结论写入新的 ADR。这给以后的计划变更加一个检查动作（负责人在 Q30 认可），不改 ADR-0033 的条件。

## 候选表

各表是起草时的比较记录，推荐在第一行；所选的一行加粗、标“（所选）”，所选不是推荐时（Q19、Q23、Q25、Q28）推荐标“（原推荐）”；G5 的推荐在修订时由 G5-a 改为 G5-b。“依据”逐字摘录，已在决策中引过的写“决策 n 所引”，只复述候选名的写“开工数据 X”。下游判据省去前缀 `kosmo/0.1/`。

### D1 架构

**A1 范式（Q1）。** 即时模式不作候选（决策 1）。

| 候选 | 内容 | 依据 | 利 | 弊 |
| --- | --- | --- | --- | --- |
| **A1-a 保留式控件树，加带 key 的声明式视图与 Elm 式消息、Effect（所选）** | 决策 1、2 | `docs/research/kosmo-target/w-framework-core.md:101`「保留式控件树作核心，加一层声明式视图把视图模型映射到树上（带 key 的比对），应用逻辑用 Elm 式消息与 Effect」 | R1 由类型保证；可记录、可重放；比对给出稳定标识（`docs/research/kosmo-target/w-framework-core.md:122`「带 key 的比对因此也是控件稳定身份的来源，R4 的焦点代次与 R7 的重建都要它。」）；脏标记给出更新区域（`docs/research/kosmo-target/w-framework-core.md:125`「保留式加脏标记天然给出更新区域，即时模式通常整窗重画」；Pi 5 上 S2 对 S1 同尺寸整帧中位数之比：按键 0.200（tiny-skia）、0.082（vello_cpu），光标翻转 0.013、0.006，决策 50） | 声明式层要自己设计（`docs/research/kosmo-target/w-framework-core.md:199`「自己设计声明式层是研究型工作」）；有消息的轮重跑整个 `view` |
| A1-b 只有保留式控件树 | 应用经可变接口直接改控件 | `docs/research/kosmo-target/w-framework-core.md:96`「保留式控件树：应用创建控件对象、改它们的属性，框架持有这棵树，按脏标记重新布局与重画。」 | 概念最少，没有比对开销 | 应用状态与控件交织；R2、R7 靠约定 |
| A1-c A1-a 加细粒度信号 | Floem、Vizia 一类 | `docs/research/kosmo-target/w-framework-core.md:101`「细粒度信号作以后的优化（大表格、长 Notes），不作第一版的基础」 | 大表格与长文档只更新变化的部分 | 多一套信号运行时；0.1 没有消费者 |

推荐 A1-a：R1、R2、R7 由类型与遍序保证。下游：F06/T00 D2、D5；F06/T03 D1；F06/T06 D1；F07/T00 D2、D3。

**A2 控件树的存储（Q3）**

| 候选 | 内容 | 依据 | 利 | 弊 |
| --- | --- | --- | --- | --- |
| **A2-a 自有槽位表，标识为（槽位，代次）（所选）** | 决策 5、6 | `docs/research/kosmo-target/w-framework-core.md:79`「控件、区域、surface 与节点有稳定标识，形如（槽位，代次）」；`docs/research/kosmo-target/w-framework-core.md:178`「控件放在 arena 里，不用 `Rc` 与 `RefCell` 的环」 | 常数时间查找；旧标识因代次不符失效；与冻结的 P5 同形（`progress/data/kosmo-0.1/f00-t02-d1-platform-traits.tsv:6`「句柄为（槽位，代次）」）；不加依赖 | 要自写槽位表与退役 |
| A2-b 以递增 `u64` 为键的有序表 | 同 L1 的 `NodeId` | `docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:69`「块与模板带 `NodeId(u64)`，由一个编辑缓冲区递增分配，从不复用」 | 最简单，从不复用 | 对数时间查找；与（槽位，代次）不同形 |
| A2-c 放行外部的槽位表包 | `slotmap` 1.1.1（Zlib） | `docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:226`「`slotmap` 1.1.1（Zlib）或自写」 | 现成实现；Zlib 在放行集合内（`docs/decisions/0033-kosmo-long-term-plan.md:298`「MIT、Apache-2.0、BSD-2-Clause、BSD-3-Clause、ISC、Zlib、Unicode-3.0」） | 核心库多一个外部包；代次与遍历的语义随包 |

推荐 A2-a。下游：F06/T00 D2；F06/T05 D1；F06/T06 D1。

**A3 Effect 的执行（Q4）。** 两个候选共有决策 8、9。

| 候选 | 内容 | 依据 | 利 | 弊 |
| --- | --- | --- | --- | --- |
| **A3-a Effect 是值，在 `update` 之后统一执行（所选）** | 决策 7 | `docs/research/kosmo-target/w-framework-core.md:77`「提交作业、取消、语义编辑、保存、剪贴板与平台请求都是值而不是回调，测试可以拦截全部 Effect，换上可控后端」 | 可记录、可重放；R1、R10 由结构保证 | 受理回执晚一轮到达 |
| A3-b 经上下文直接调用端口 | 提交与取消同步拿到受理结果 | 开工数据 A3 (b) | 受理同步可得；类型少 | `update` 不再是纯函数；R10 靠评审 |

推荐 A3-a。下游：F06/T00 D3–D5；F07/T00 D2；F06/T06 D4（经决策 8）。

**A4 框架时钟与作业层时钟端口（Q5）**

| 候选 | 内容 | 依据 | 利 | 弊 |
| --- | --- | --- | --- | --- |
| **A4-a 两个 trait，接到同一来源（所选）** | 决策 12 | `docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:158`「时间经注入的时钟（作业截止属 L3，框架时钟属 L6）」 | 不改 L3；平台接口不依赖 `kosmo-jobs` | 两个同义的 trait |
| A4-b P3 就是作业层的时钟端口 | 一个 trait、一个来源 | `docs/decisions/0033-kosmo-long-term-plan.md:329`「测试只注入一个时钟」 | 不会接错 | 控件 crate 间接依赖 `kosmo-jobs`，与 F06/T06 D4 相抵；后端时钟须 `Send` 且可 fork；读数与冻结的用途（`progress/data/kosmo-0.1/f00-t02-d1-platform-traits.tsv:4`「读数为 L4 的 `MonoTime`」）不一致 |

推荐 A4-a。下游：F06/T00 D4；F06/T04 D1、D3。

**A5 作业回报进入事件循环（Q6）。** 开工数据把 (c) 记为 `progress/data/kosmo-0.1/f00-t02-d1-decisions.tsv:6`「与研究的不忙等不合，只作对照」；本 ADR 把 (c) 限于有未终态作业的时段，改为推荐是因为 (a)、(b) 都要改 L3（同行「只改 L6 的候选优先；只能改 L3 才成立时按停止条件交负责人」）。

| 候选 | 内容 | 依据 | 利 | 弊 |
| --- | --- | --- | --- | --- |
| **A5-(c) 有未终态作业时按间隔轮询（所选）** | 决策 15 | 决策 15 所引的 ADR-0044:114；`docs/research/kosmo-target/w-framework-core.md:637`「没有截止时间也没有帧请求时，事件循环无限期阻塞」 | 只改 L6；后端不做跨线程唤醒 | 回报在到达后的下一轮交付，延迟不超过 16 ms 与一轮处理时间中的较大者（决策 15）；研究设想作业结果经平台的等待到达（`docs/research/kosmo-target/i-platform-integration.md:124`「输入、生命周期、作业结果、定时」） |
| A5-(a) 平台给唤醒句柄 P4 | 主机桩送出回报后调用唤醒，多次唤醒合并 | `docs/research/kosmo-target/w-framework-core.md:1055`「`run` 按下一个截止时间等待平台事件（输入、生命周期、作业结果、定时器），不要求线程。」 | 回报即时交付；P4 在冻结清单中 | 外壳的 API 没有通知入口（`docs/decisions/0044-kosmo-host-stub-single-worker.md:85`「公开 API 不含线程与通道类型。」），要改 L3；改由框架包住 runner 端口（`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:129`「对 `kosmo-jobs` 中定义的 runner 端口（暂名 `JobRunner`）泛型」）时，`Finished` 在 runner 返回之后才送出（`docs/decisions/0044-kosmo-host-stub-single-worker.md:64`「对每个交来的作业恰好报一次 `Finished`（各请求的报告加请求之间看到的停止）」），唤醒早于回报，仍要 L3 的入口；设备上 P4 没有调用者 |
| A5-(b) 作业层交出就绪源 | 平台的等待一并等待它 | 开工数据 A5 (b) | 设备上与等待 IPC 端点同形 | 同样要改 L3；主机上要线程或系统类型 |

推荐 A5-(c)：代价有上界，只在主机的作业期间。下游：F06/T00 D4；F06/T04 D1；F07/T00 D2；F08/T04 D3。

**A6 分派的阶段（Q7）**

| 候选 | 内容 | 依据 | 利 | 弊 |
| --- | --- | --- | --- | --- |
| **A6-(b) 目标加冒泡，0.1 分派命令（所选）** | 决策 16 第 2 点 | 决策 21 所引的研究第 774 行；决策 16 所引的 `plans/kosmo-0.1.md:296` | 每一部分在 0.1 都有消费者；脚本可以直接写命令（`docs/research/kosmo-target/k-input-focus.md:829`「无头前端的事件脚本可以直接写编辑命令，加入键到命令这一层之后脚本不必改写（编辑命令是值）。」） | 不同于研究写的 0.1 范围（决策 16 第 3 点）；以后加阶段走 L6 的改动程序 |
| A6-(a) 捕获、目标、冒泡（研究 K07） | 原始键事件先传播三段，未处理的再解析为命令 | `docs/research/kosmo-target/k-input-focus.md:696`「沿焦点路径从根到焦点控件（捕获）、在焦点控件处理（目标）、未处理的向祖先冒泡」 | 同研究；便于 `docs/research/kosmo-target/k-input-focus.md:777`「取消的优先路径不经编辑命令层，在编辑器忙时也要生效」 | 0.1 没有处理原始键事件的控件；记录与金样多一层 |

推荐 A6-(b)。下游：F06/T00 D4；F06/T06 D2。

**A7 检查的位置（Q2 第 10 项）与有效代次的组合（Q8）**

| 候选 | 内容 | 依据 | 利 | 弊 |
| --- | --- | --- | --- | --- |
| **A7-(a) 框架入口统一检查（所选）** | 决策 18 第 1 点 | 决策 18 所引的研究第 742 行 | 一处核对 | 入口为每个 surface 存当前值 |
| A7-(b) 区域宿主检查 | 每个宿主各自核对 | 开工数据 A7 (b) | 宿主可按区域处理 | 区域宿主在研究的版本落点之后（`docs/research/kosmo-target/w-framework-core.md:946`「0.2：多 surface 与覆盖层；0.4：同进程区域宿主；0.5：跨进程图层。」） |
| **A7-甲 0.1 只核对（epoch，surface 代次）（所选）** | 决策 18 第 2、3 点 | `plans/kosmo-0.1.md:208`「单区域焦点与焦点代次检查」；决策 19 所引的研究第 679 行 | 不写恒定的区域代次 | 不同于研究的两级形状 |
| A7-乙 0.1 就按两级写（研究 K06） | 区域代次只在区域重建时加一 | `docs/research/kosmo-target/k-input-focus.md:681`「焦点、代次检查与失去焦点的处理已经按两级的形状写」 | 0.2 不改入口检查 | 区域代次恒定，只有测试调用 |

推荐 A7-(a)、A7-甲：没有调用者的部分不写成代码。下游：F06/T00 D4；F07/T01 D2；F09/T01 D1。

**A8 命令表（Q9）**

| 候选 | 内容 | 依据 | 利 | 弊 |
| --- | --- | --- | --- | --- |
| **A8-(a) 编译期的静态表（所选）** | 决策 20 第 1 点 | 决策 20 所引的研究第 443、826 行 | 常量数据，冲突检查是单元测试；结果确定 | 改绑或第三方扩展要加登记入口 |
| A8-(b) 运行时登记 | 启动时登记，冲突时返回错误 | `docs/research/kosmo-target/w-framework-core.md:374`「命令的登记（由应用描述声明、由控件与区域提供）」 | 与以后的应用描述同形 | 0.1 没有使用者；结果依赖登记次序 |

推荐 A8-(a)。下游：F06/T00 D4；F06/T06 D2；F07/T00 D2。

**A9 平台接口的组织（Q10）。** 开工数据只列两个候选。

| 候选 | 内容 | 依据 | 利 | 弊 |
| --- | --- | --- | --- | --- |
| **A9-a 根 trait 以分端口为父 trait（所选）** | 决策 24、25 | `progress/data/kosmo-0.1/f00-t02-d1-platform-traits.tsv:2`「平台接口的根：框架的 `run` 只经它取得其余各端口并请求退出，接口与后端都不要求线程」 | 端口可单独替身；后端仍是一个值 | 生产构建写 8 个 `impl`、测试构建 9 个 |
| A9-b 研究草图的单一 trait | 全部方法放进 `Platform`，清单只剩 P1 与 P10 | `docs/research/kosmo-target/i-platform-integration.md:119`「pub trait Platform {」 | 一处看全；`impl` 少 | 删去 8 项，按 trait 冻结失去意义；不能单独替换端口 |

推荐 A9-a。下游：F06/T04 D1、D5；F08/T04 D3；F07/T00 D3。

**A10 无头后端的驱动方式（Q12）与脚本的非键盘行（Q13）**

| 候选 | 内容 | 依据 | 利 | 弊 |
| --- | --- | --- | --- | --- |
| **A10-a 驱动方推进（所选）** | 决策 28、29 | 决策 14 所引的研究第 243 行；`plans/kosmo-0.1.md:294`「运行器回放脚本」 | 后端最薄；三方的次序在运行器一处安排 | `run` 不在脚本测试的调用链上，要单轮入口；“后端读脚本”要按决策 28 读（Q34） |
| A10-b 后端读脚本 | `wait` 自己推进时钟，检查点返回 `Idle` | 决策 28 所引的 kosmo 文档第 792 行 | 生产与测试同一路径；kosmo 文档按字面成立 | 后端要懂脚本；作业次序只能事先配置；把 A5 的形状绑到无头后端上 |
| **A10-4a 最小集（所选）** | 决策 30 | 决策 30 所引的 ADR-0043:155 | 每种行都有调用者；同一脚本可经两处运行 | 读脚本要同时看放行计划；偏离研究 Z11 的示例；“只含按下与释放”要按决策 30 第 3 点读 |
| A10-4b 加作业门 | 按作业标识扣住、交付与放行的行 | 决策 30 所引的研究第 871 行 | 次序与输入写在一处 | 脚本混入 L3 的测试控制，要跨显示协议转发 |
| A10-4c 研究全集 | 再加输出尺寸行与命令行 | `docs/research/kosmo-target/z-engineering-verification.md:851`「以逻辑时间驱动前端的输入（按下、释放、重复、修饰键、焦点切换、窗口或输出尺寸、命令）」 | 覆盖研究所列的全部输入 | 输出尺寸没有调用者（首个窗口为全屏，B50）；命令行绕过键位表 |

推荐 A10-a、A10-4a：以运行器为回放的主体，脚本保持纯输入。下游：F06/T04 D1–D3；F06/T00 D4；F07/T00 D1–D3；F07/T01 D1；F06/T05 D2；F08/T03 D4。

**A11 节点模型（Q14）、放行次序（Q15）与测试查询（Q16）。** 开工数据限 2 个候选（`progress/data/kosmo-0.1/f00-t02-d1-decisions.tsv:12`「≤2 个候选」）。

| 候选 | 内容 | 依据 | 利 | 弊 |
| --- | --- | --- | --- | --- |
| **A11-a AccessKit 节点（所选）** | 决策 32、33 | 决策 32 所引的研究第 709 行；`plans/kosmo-0.1.md:295`「无障碍树（按框架 ADR 的 AccessKit 节点模型）」 | 不另造模式 | AccessKit（0.x）进平台接口；放行提前；v1 冻结时复核 |
| A11-b kosmo 自有节点 | 在接入点映射为 AccessKit | 开工数据 A11 (b) | 平台接口没有外部类型 | 另造模式，研究不取（`docs/research/kosmo-target/w-framework-core.md:730`「只为测试而建的树容易缺少真实辅助技术需要的属性」） |
| **R-a F06/T04 先放行，F06/T05 D3 读作核对（所选）** | 决策 34 | 决策 34 所引的 `plans/kosmo-0.1.md:295` | 不改判据；一条放行项 | 放行的执行者靠读法 |
| R-b 改判据 | 随本 ADR 改写 F06/T04 D1 与 F06/T05 D3 | `docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:37`「`kosmo/0.1/F06/T00` D5 的措辞在本 PR 中改写，随本 ADR 经负责人批准（TS-06，见“执行与证据”）」 | 执行者写在判据中 | 多改两行判据 |
| **A11-q1 P9 一侧保存的树（所选）** | 决策 35 | 决策 33 所引的研究第 674 行 | 合层规则；查询经过接入点 | 后端要保存树；P10 多一个方法 |
| A11-q2 框架内部的树 | 查询放进 `kosmo-ui` 的测试特性 | 开工数据 A11 的问题 | 后端不必保存树 | 查询不经接入点；与组件表的分工不一致 |

推荐 A11-a、R-a、A11-q1。下游：F06/T04 D1；F06/T05 D1–D3；F07/T00 D3、D4；F08/T04 D3。

### D2 渲染、文字与确定性

**G1 渲染器接口（Q17）**

| 候选 | 内容 | 依据 | 利 | 弊 |
| --- | --- | --- | --- | --- |
| **G1-a 整表接口（所选）** | 决策 37 第 2 点 | 决策 37 所引的研究第 204 行；开工数据 G1-a | 只锁定两个入口；GPU 或服务端绘制只是另一个实现（`docs/research/kosmo-target/g-rendering-text.md:156`「若要求服务端绘制，显示列表要能序列化给服务器」） | 局部等价要对每个实现核对；参考实现要识别全部命令种类 |
| G1-b 逐图元接口 | 遍历、裁剪、变换与更新区域在 `kosmo-render`，trait 只有逐图元的方法加 `fill_coverage` | 开工数据 G1-b | 裁剪语义只有一份；参考实现只写图元 | 锁定约 8 个方法，加图元即改锁定面；缩放与旋转要在 kosmo 中做浮点运算 |

推荐 G1-a：G1-b 的收益可由内部共用的遍历得到而不锁定。S2 的局部与整帧比较：vello_cpu 逐字节相同；tiny-skia 的默认画法每通道最多差 1，每条命令带 mask、在整帧坐标中画时相同（本机与 Pi 5 一样，决策 38 第 3 点），即 G1-a 弊中“局部等价要对每个实现核对”的实例。

**G2 光栅库（Q19）**

| 候选 | 内容 | 依据 | 利 | 弊 |
| --- | --- | --- | --- | --- |
| G2-a tiny-skia 0.12.0（原推荐） | 关默认特性，开 `simd`、`no-std-float`（Q26）；局部重画要每条命令带 mask、在整帧坐标中画才逐字节相同（决策 38 第 3 点） | 决策 38 所引的任务行；`progress/data/kosmo-0.1/f00-t02-d2-libraries.tsv:2`「tiny-skia；另 tiny-skia-path」 | BSD-3-Clause；闭包 9 条；SIMD 按编译期的 `target_feature` 选（`tiny-skia@0.12.0:src/wide/f32x4_t.rs:32`「} else if #[cfg(all(feature = "simd", target_arch = "aarch64", target_feature = "neon"))] {」）；发布慢，金样少变；关 `std` 不变慢；先例 `docs/research/kosmo-target/g-rendering-text.md:193`「Typst 与 iced 的 `iced_tiny_skia` 用它」 | `docs/research/kosmo-target/g-rendering-text.md:193`「自述在 ARM 上比 Skia 慢约 100%–300%」：Pi 5 上 S2–S6 比 vello_cpu 慢 1.8–3.3 倍；逐字节相同的局部重画画法使整帧慢 2.1–4.6 倍、S3 约 38.3 ms；每帧分配多（S3 约 8.3 MB）；不画文字；尚未 1.0 |
| **G2-b vello_cpu 0.4.0（所选）** | 决策 38 第 1 点 | `progress/data/kosmo-0.1/f00-t02-d2-libraries.tsv:3`「vello_cpu；另 vello_common、glifo」 | Apache-2.0 OR MIT；较快：`docs/research/kosmo-target/g-rendering-text.md:194`「2025 年 7 月的初步测量在 Apple M1 Pro 上多数测试排第二（仅次于 Blend2D）」，Pi 5 上 S2–S6 快 1.8–3.3 倍；局部重画默认逐字节相同；每帧分配少（S3 约 35 KB）；fearless_simd 1.2.0 在 aarch64 上只有 Neon 一级（`fearless_simd@1.2.0:src/lib.rs:406-408`「/// The Neon instruction set on 64 bit ARM.……Neon(Neon),」；`:386`「This variant is **absent** on targets that supports a higher baseline」） | 发布快，`docs/research/kosmo-target/g-rendering-text.md:252`「升级要按类别批量更新像素金样」；默认运行时检测 SIMD，另有两个自行检测的像素转换函数（X3）；内部用 `default-hasher`（X4）；闭包 27 条（开 `text` 时 39 条），含旧式许可写法的 guillotiere；关 `std` 在 Pi 5 上慢至多 17.7%；S1 1920×1200 比 tiny-skia 慢 |
| 不设第三个候选 | embedded-graphics、自写最小光栅化、Slint 的软件渲染器 | `docs/research/kosmo-target/g-rendering-text.md:195`「是否抗锯齿未核实」；`:196`「适合作逐像素的参考实现」；`:197`「候选只取宽松许可」 | 自写的最小光栅化本来就是 F06/T01 D2 的参考实现 | 两个候选都不过排除条件时没有替补，按 TS-07 停止 |

起草时推荐 G2-a（决策 38 第 2、3 点）：两者都过排除条件与跨主机一致；第三步先比 M1，9 条对 39 条（不开 `text` 时 27 条），M10 也是 tiny-skia 发布慢，而换库要重做全部金样（`docs/research/kosmo-target/g-rendering-text.md:254`「选定后换库要重做全部像素金样」）；S2、S5 的 p95 两者都远低于 16.7 ms，帧时间不改推荐（`docs/research/kosmo-target/g-rendering-text.md:253`「对计算器分辨率的影响有限（判断）」）。负责人取 G2-b（Q19）：局部重画默认就逐字节相同，S2–S6 快 1.8–3.3 倍、每帧分配少；代价见决策 38 第 1 点。

属性实测（2026-11-14（UTC），任务行 D2 的六项为 M1–M6；两个目标的可达集逐项相同，下表对两者都成立；“开 `std`；关 `std`”指 C1–C3 的两种特性组合；数据在工件目录 `runs/attributes.md`）：

| 属性 | C1 tiny-skia 0.12.0 | C2 vello_cpu 0.4.0 | C3 parley 0.13.0 整套 | C4 harfrust 0.15.0、skrifa 0.49.0、icu_segmenter 2.3.0 | C5 libm 0.2.16 |
| --- | --- | --- | --- | --- | --- |
| 版本状态（M10） | 2026-02-02；未写 `rust-version` | 2026-11-11（vello_common、glifo 0.5.0 同日）；1.89 | 2026-11-12（fontique 同日）；1.88 | harfrust 2026-10-22，skrifa 2026-10-21，icu_segmenter 2026-08-13；取与 C3 共解的版本，不是最新 | 2026-01-24；1.63 |
| M1 闭包条数：`cargo metadata` 正常依赖 / `cargo tree` 正常加构建依赖 / 进二进制 | 开 `std` 8 / 8 / 8；关 `std` 9 / 9 / 9 | 36 / 37 / 26；38 / 39 / 28（开 `text`）；所选配置（关 `std`、不开 `text`）38 / 27 / 19 | 54 / 51 / 41；55 / 52 / 42 | 40 / 37 / 27（只测开 `std`） | 1 / 1 / 1 |
| M2 许可（每个可达包按 SPDX 求值） | 都在 B20 的集合内（另有 BSD-2-Clause、MIT、`MIT OR Apache-2.0`、`Zlib OR Apache-2.0 OR MIT`） | 都在集合内；guillotiere 写作旧式 `MIT/Apache-2.0`（决策 38 第 3 点）；另有 Zlib、Unicode-3.0 | 都在集合内；ICU4X 一系为 Unicode-3.0 | 同 C3 | MIT（`libm@0.2.16:Cargo.toml:36`「license = "MIT"」） |
| M3 构建脚本 | 开 `std` 0 个；关 `std` 1 个（libm，只输出 `cfg`） | 4 个；5 个（num-traits 经 autocfg、proc-macro2、quote、thiserror 只探测 rustc，另加 libm） | 7 个（proc-macro2、quote、ICU4X 的 4 个数据包，另加 libc 或 libm） | 4 个 | 1 个，只输出 `cfg` |
| M4 线程 | 不起线程 | 只在 `multithreading` 下（rayon 等），不开 | 不起线程 | 只在测试中起线程（`skrifa@0.49.0:src/outline/mod.rs:1897`「std::thread::spawn(move」；`harfrust@0.15.0:src/budget.rs:110`「std::thread::scope(」） | `#![no_std]`，不起 |
| M5 系统字体与文件 | 不读；`std::fs` 只在 `png-format` 下 | 不读；只在 `png` 下 | 不读；`system` 带入系统后端，`std` 带入按路径读字体文件的代码与 memmap2，决策 40 都不开 | 不读；ICU4X 数据编译进来 | 不涉及 |
| M6 `target_os = "linux"` | 无 | 无 | 开 `std` 时经 memmap2 带入 libc 与 unix、linux 分支；关 `std` 时无 | 无 | 只在测试中 |
| M7 库内超越函数 | `acos`、`cos`、`powf`、`sin`（决策 45）；`std` 走平台数学库，`no-std-float` 经 libm | kurbo、color、vello_common 的 `atan2`、`sin_cos`、`powf`、`hypot` 等；`std` 走平台数学库，`libm` 经 libm；同开时 `std` 生效 | skrifa、read-fonts 的 `hypot` 与 COLR 的三角函数；`libm` 经 core_maths | 同 C3；harfrust 只用取整 | 自身即实现；默认特性 `arch`（`libm@0.2.16:Cargo.toml.orig:21`「# Enable architecture-specific features such as SIMD or assembly routines.」）在 AArch64 上只换六个正确舍入的函数（决策 44） |
| M8 运行时 SIMD 分派 | 无，只按编译期的 `neon` | 只在 x86 上检测，级别可经 `RenderSettings` 固定；两个像素转换函数自行检测 | 无 | 无 | 无 |
| M9 同名多版本（含与另一类库的组合） | 0 | 0 | 0 | 0 | 0 |
| 关 `std` 的构建 | 能：本机的库与二进制，Pi 5 用的 musl 静态二进制 | 能（同左） | 能（同左） | 未测：冻结的测法只测开 `std` | 不涉及 |
| 跨主机摘要（本机对 Pi 5） | 末帧在全部组相同 | 同左 | 整形摘要在全部组相同 | 同左 | 不涉及（S4 的点表离线生成） |

- M1 的计法：`cargo metadata` 的解析把只因弱依赖特性（`serde?/alloc`）列出的 serde、serde_core、serde_derive 算进 C3、C4（多 3 条），构建并不编译它们；`cargo tree -e normal,build` 与实际构建逐项相同，作冻结与比较之用；“进二进制”再去掉过程宏及其依赖。研究估 C1 约 17、C2 约 40。组合（`cargo tree`）：C1 与 C3 都关 `std` 59 条，C2 与 C3 都关 `std` 69 条，都开 `std` 时 58、68；C1 + C4 44，C2 + C4 56。所选配置（C2 关 `std`、不开 `text`）定稿时补测：`cargo metadata` 仍计 38 条，多出的 glifo 等 12 个包只因 `glifo?/libm` 一类弱依赖特性列出；与 C3 都关 `std` 68 条。
- M3：都不编译 C/C++、不链接系统库、不在构建时下载；原型锁文件的 100 个条目中没有 cc、cmake、bindgen、pkg-config、vcpkg。M4、M5 另有运行时核对：本机运行原型 S3 时线程数最多 1 个，`lsof` 没有字体文件。
- AccessKit 0.25.2（放行条目第 4 行）定稿时补测（依赖解析，不编译；原型没有接入 P9）：M1 为 2 / 2 / 2（accesskit 与 uuid 1.29.2，uuid 不开特性）；M2 `MIT OR Apache-2.0` 与 `Apache-2.0 OR MIT`；M3 两者都 `build = false`；M4 不起线程；M5 不读字体与文件；M6 只有 wasm 目标的 `cfg`；M10 2026-10-25 发布，`rust-version` 1.87；与第 1–3、5 行合起来 M9 为 0。补测的数据在工件目录 `scratch/final/`。

**G3 字形光栅、提示与子像素偏移档（Q20）。** 三个候选共有决策 39 第 1 点。swash 不作候选：swash 0.2.10 要求 skrifa 不高于 0.44，与 skrifa 0.49.0 成为同名多版本。

| 候选 | 内容 | 依据 | 利 | 弊 |
| --- | --- | --- | --- | --- |
| **G3-a 不提示、横向 4 档（所选）** | 决策 39 第 2 点 | 决策 39 所引的研究第 513 行 | 位置误差不超过 1/8 像素；提示代码不在路径上 | 缓存最多为 1 档的 4 倍，金样覆盖 4 档；小字号竖笔偏虚 |
| G3-b 不提示、1 档 | 原点取到整像素 `(x + 32) >> 6` | 开工数据 G3-b | 缓存与金样最少 | 位置误差可达 1/2 像素；等宽字体间距 n 与 n+1 像素交替；插入符可错开半像素 |
| G3-c skrifa 自动提示、1 档 | `Engine::Auto`、`SmoothMode::Light`、`preserve_linear_metrics: true`（`skrifa@0.49.0:src/outline/hint.rs:125`「If true, prevents adjustment of the outline in the horizontal」） | `docs/research/kosmo-target/g-rendering-text.md:451`「小字号在低像素密度屏上要提示（hinting）才清楚」；`skrifa@0.49.0:src/outline/hint.rs:156`「Hinting with a lighter touch, typically meaning less aggressive」 | 低密度小字号下竖笔清楚；进宽不变 | 位置误差同 G3-b；提示代码进入路径（`docs/research/kosmo-target/g-rendering-text.md:540`「提示实现的差异影响确定性（固定库版本）」）；产品屏未定，收益无从核对（`docs/research/kosmo-target/g-rendering-text.md:504`「决定字号、提示与光栅化的取舍」） |

推荐 G3-a：产品屏未选，提示的收益无从核对；4 档的代价量小可测。缓存条目数、字节数与单个字形的填充时间未测：原型没有字形缓存（每帧从字体读轮廓，是上界），矩阵也没有跑 1 档的变体；原型的场景都按 4 档画，Pi 5 与本机的摘要相同（决策 50）。

**G4 文字栈（Q21）**

| 候选 | 内容 | 依据 | 利 | 弊 |
| --- | --- | --- | --- | --- |
| **G4-a parley 0.13.0 整套，关 `std` 开 `libm`（所选）** | 决策 40 | 决策 40 所引的任务行；`progress/data/kosmo-0.1/f00-t02-d2-libraries.tsv:4`「parley；另 parley_engine、parlance、fontique」 | 整形到光标几何都现成；合研究的教训 `docs/research/kosmo-target/g-rendering-text.md:371`「成功的自建都借用成熟的文字管线而不自写」；0.3 的回退与双向在同一个库里 | 版面用 `f32`，要在出口量化；0.x 节奏快（`progress/data/kosmo-0.1/f00-t02-d2-libraries.tsv:4`「研究的读数是 0.12.0（其时已分出 parley_engine 与 parlance）」），`docs/research/kosmo-target/g-rendering-text.md:425`「0.x 库的升级改变度量，导致金样大面积变化」；内部用 `default-hasher`（X4）；关 `std` 的构建与两种模式的摘要已测（决策 40） |
| G4-b 一系的下层，段落版面自写 | harfrust 0.15.0（不开 `icu`，它钉住 `icu_properties =2.2.0`）、skrifa 0.49.0、icu_segmenter 2.3.0（`compiled_data`）；只在断点上贪心排行，坐标一开始就是 26.6 | `progress/data/kosmo-0.1/f00-t02-d2-items.tsv:5`「自写只限在 icu_segmenter 给出的断点上排行，整形、分段与读表仍用一系的包」；`progress/data/kosmo-0.1/f00-t02-d2-libraries.tsv:5`「harfrust、skrifa、icu_segmenter」 | 包更少；版面一开始就用定点（`docs/research/kosmo-target/g-rendering-text.md:361`「字形位置用 $1/64$ 像素的定点」） | 断行、命中测试与光标几何都要自写；0.3 的回退与双向另做 |

推荐 G4-a：任务行与研究都把文字栈当作借用的构件；`f32` 版面的代价是决策 43 第 3 点的一个取整点。

**G5 两款字体（Q22）。** 数据出自原型的 `assets/fonts/MANIFEST.json`：暂定码位 258 个（ASCII 95、Latin-1 补充 96、希腊字母 49、数学运算符与箭头和 `□` 18）；三组的静态 Regular 都是 TrueType 轮廓、带提示表，OFL 都是 1.1、都没有保留字体名。

| 候选 | 内容 | 依据 | 利 | 弊 |
| --- | --- | --- | --- | --- |
| **G5-b Fira Sans 与 Fira Mono（所选）** | google/fonts@`29b4ec6` 的副本（上游 googlefonts/FiraGFVersion）：Sans 4.203，456,996 字节；Mono 3.206，174,596 字节 | 开工数据 G5-b；`docs/research/kosmo-target/g-rendering-text.md:464`「Fira Math」 | 覆盖最全：Sans 只缺 `□`（以图元画），Mono 只缺 `∆`、`⋅`；与 Fira Math 同族；共 631,592 字节 | mozilla/Fira 已归档（最后推送 2020-12-16），所取的是 Google Fonts 的版本；以后缺字只能换字体 |
| G5-a Noto Sans 与 Noto Sans Mono（起草时的推荐） | notofonts/latin-greek-cyrillic 的 `NotoSans-v2.015`、`NotoSansMono-v2.014` 中的静态 Regular：621,572 与 596,428 字节 | 开工数据 G5-a；`docs/research/kosmo-target/g-rendering-text.md:463`「Noto Sans Math」 | 仍在维护；与 Noto Sans Math 同族（`docs/research/kosmo-target/g-rendering-text.md:503`「无衬线的 Noto Sans Math、Fira Math 之一」） | Sans 缺 √ ∞ ∑ ∫ ∂ ∆ ≈ ≠ ≤ ≥ ⋅ ∕、四个箭头与 `□` 共 17 个码位，Mono 缺 ∕ ∑ ∫ ⋅ 与软连字符；共 1,218,000 字节，是另两组的两倍 |
| G5-c Libertinus Sans 与 Libertinus Mono | google/fonts@`29b4ec6` 的副本（上游 googlefonts/libertinus），7.051：460,756 与 153,480 字节 | 开工数据 G5-c；`docs/research/kosmo-target/g-rendering-text.md:462`「Libertinus Math」 | Sans 全覆盖；共 614,236 字节，最小 | Mono 只有 618 个字形，缺全部 49 个希腊字母与 ∕ ∫ ≈ ≠ ≤ ≥ `□` 共 56 个码位 |

修订时推荐 G5-b，负责人取 G5-b（Q22）：0.1 无回退，每款要独自覆盖所担角色的字符。G5-a 的比例字体缺结果区常用的 √、∞、≠、≤、≥，G5-c 的等宽字体缺 π 等希腊字母，G5-b 只缺不靠字形的 `□` 与等宽体少用的 `∆`、`⋅`；原推荐的理由（仍在维护）不抵覆盖的差距。空位以图元画出合判据：`kosmo/0.1/F06/T06` D2 只要求“空位与光标的绘制有像素金样”，`kosmo/0.1/F06/T02` D5 只核对界面字符串的字符；终端路径的 `1/□`（`kosmo/0.1/F03/T00` D2）不经框架的字体。

**G6 像素格式（Q23）。** 三个候选共有决策 42 的第 1、3–6 点。

| 候选 | 内容 | 依据 | 利 | 弊 |
| --- | --- | --- | --- | --- |
| G6-a `Rgba8Premul`、`Xrgb8888`、`Rgb565`（原推荐） | 研究的三种 | 决策 42 所引的研究第 211 行 | 三种在 0.1 都有使用者；预乘 Alpha 落在共享类型 crate（决策 42 所引的研究第 658 行） | 以后硬件平面要 ARGB 时要改锁定面 |
| **G6-b G6-a 加 `Argb8888Premul`（所选）** | 决策 42 第 2 点，K = 4 | `progress/data/kosmo-0.1/f00-t02-d2-items.tsv:7`「G6-b G6-a 加 Argb8888 预乘（带透明度的 surface）」 | 以后 ARGB 平面不必改锁定面 | 0.1 没有使用者；转换有 12 个有序对（G6-a 为 6 个），`kosmo/0.1/F08/T02` D3 多 1 种转换金样 |
| G6-c 只有 `Xrgb8888`、`Rgb565` | 内部格式留在 `kosmo-render` | 开工数据 G6-c | 锁定的集合最小 | 共享 crate 没有带 Alpha 的格式，带透明度的 surface（0.2 的 W11）要改 L7；客户端的转换不能与服务器共用向量 |

起草时推荐 G6-a：研究的集合，含任务行要求的 RGB565（`plans/kosmo-0.1.md:291`「含 RGB565」），`Xrgb8888` 是开发板显示驱动支持的格式（`docs/research/kosmo-target/i-platform-integration.md:621`「支持 XRGB8888、RGB565 等格式」）；负责人取 G6-b。数据：Pi 5 上 S1 中格式转换（RGBA8 预乘 → XRGB8888）的中位数，800×480、1280×720、1920×1200 依次为 0.286、0.685、1.710 ms（tiny-skia 组）与 0.286、0.700、1.771 ms（vello_cpu 组），占整帧中位数的 21%、35%、48% 与 36%、40%、36%（决策 50）；本机的比例见历史记录。原型只测了这一种转换，`Argb8888Premul` 等其余各对未测。

**G7 数值表示（Q24）**

| 候选 | 内容 | 依据 | 利 | 弊 |
| --- | --- | --- | --- | --- |
| **G7-a `i32` 26.6 贯穿（所选）** | 决策 43 | `docs/research/kosmo-target/z-engineering-verification.md:952`「改为 $1/64$ 像素的整数定点（FreeType 的 26.6 记法是常见先例），只在单处量化，两边逐字节相同。」 | 整数加减与累加次序无关；金样就是交给光栅的数；转 `f32` 在 2^24 以内精确；以后的二维版面有分数位置 | 定点类型要自写，乘除要写定舍入；与文字库交界多一次取整 |
| G7-b `f32` 加 G8 的规则，序列化时量化 | 版面、布局与显示列表用 `f32`，金样写出时量化 | `docs/research/kosmo-target/w-framework-core.md:346`「布局用 `f32` 的四则运算时在 IEEE 754 下逐位确定」 | 与各库类型相同，写法最简单 | 结果依赖运算次序；量化后的显示列表相同不保证像素相同；研究写明 FMA 一点未核对（`docs/research/kosmo-target/w-framework-core.md:346`「研究认为 Rust 默认不把乘加融合为 FMA，未在线核对」） |
| G7-c 布局整像素，字形 1/64 | 只有字形位置与字号用 26.6 | 开工数据 G7-c | 矩形边落在像素格上；布局最简单 | 两种单位并存、逐行取整累积误差；大字体与二维版面以后要改 L7 |

推荐 G7-a：只有它同时满足逐位确定、金样即光栅的输入与以后的分数位置。S3 的整形摘要（字形标识与定点位置）在本机 5 次进程之间、本机与 Pi 5 之间逐字节相同，两种文字栈都是；`std` 与 `libm` 两种构建之间也相同（只比了 parley，no-std 二进制不含 C4）（决策 50；摘要按末帧全部字形串的字号、字形标识与 26.6 定点位置求）。

**G8 kosmo 代码中的来源（Q25）**

| 候选 | 内容 | 依据 | 利 | 弊 |
| --- | --- | --- | --- | --- |
| G8-a 禁用（原推荐） | 只用基本运算、`sqrt`、`mul_add` 与结果唯一确定的操作；数表离线生成 | `docs/research/kosmo-target/z-engineering-verification.md:939`「布局、文字与光栅路径只用基本运算、`sqrt` 与 `mul_add`」；`docs/research/kosmo-target/z-engineering-verification.md:952`「规则写成检查：渲染、文字与布局模块中出现 `f32::sin` 一类调用即失败」 | 0.1 没有调用者，不加依赖与包装；检查没有例外 | 以后需要时要经 L7 的改动程序 |
| **G8-b 纯 Rust 实现（所选）** | 决策 44 第 2 点：包装模块调用精确锁定的 `libm 0.2.16`；检查禁止包装之外调用 | `docs/research/kosmo-target/z-engineering-verification.md:939`「需要超越函数时用锁定的纯 Rust 实现或查表」 | 以后需要时已有出口；与依赖内部（D-a）同一个 `libm` | 0.1 中包装与放行项没有调用者（`plans/kosmo.md:141` 的“地基贴近调用者”）；`kosmo-render` 多一项放行；`libm` 不保证正确舍入，升级会改结果；检查多一条 |
| G8-c 自写查表或定点近似 | kosmo 自写一个模块 | 同上一行所引的研究第 939 行（“或查表”） | 不依赖外部包 | 要自证精度与对照向量；0.1 同样没有调用者 |

起草时推荐 G8-a（0.1 没有需要超越函数的地方）；负责人取 G8-b。

**G8 依赖内部的来源（Q26）**

| 候选 | 内容 | 依据 | 利 | 弊 |
| --- | --- | --- | --- | --- |
| **D-a 关 `std`、开 `libm`（所选）** | 文字栈已按 Q21 关 `std`；光栅库也关 `std`、开 `libm`（tiny-skia 为 `no-std-float`）；测不通的库退到 D-b | 决策 45 所引的开工数据第 9 行与 `vello_common` 第 23 行 | 依赖内部不经平台数学库，三类主机的差异从源头去掉；与决策 44 的包装同一个 `libm` | 特性合并脆弱，要多一项解析后特性的核对；`libm` 的代价随库：Pi 5 上 tiny-skia 在 −1.2% 与 +0.8% 之间，vello_cpu 慢 0.3%–17.7%（决策 45） |
| D-b 光栅库保持 `std` | 按 M7 列出光栅库内部经平台数学库的调用；差异由 X12 发现 | 决策 43 所引的研究第 979 行 | 光栅库按默认配置 | 本机与 CI 的摘要可能不同，F06/T01 D5 一开始就停止（推断；本机与 Pi 5 的 musl 在 S1–S6 上没有差，未覆盖 glibc 与 newlib）；kosmo 代码与光栅库用两套数学库 |

推荐并选 D-a（M7 之后写定）：三个库关 `std` 都能构建、都改走 `libm`，两种构建在两台机器上的摘要都相同；D-b 会把差异推迟到 F06/T01 D5 才暴露，那时换库或改特性要重做金样。代价随库：tiny-skia 关 `std` 不变慢，所选的 vello_cpu 在 Pi 5 上慢至多 17.7%（决策 45）。Q26 的第三个选项“全部回到 std”见“不采纳的方案”。

**G8 检查的执行方式（建议，不交负责人；执行者见 UD-46）**

| 候选 | 内容 | 依据 | 利 | 弊 |
| --- | --- | --- | --- | --- |
| E-a Clippy 的 `disallowed-methods` 与 `disallowed-types` | 决策 46 | 本机核对：Clippy 1.99.0 按类型报出 `x.sin()`、`f32::sin(x)`、`<f32>::powi(x, 3)` 与函数指针，不报自有类型的同名方法 | 按类型判断，没有名字误报；X4 用同一机制 | 根配置对全仓生效；包装模块要留一处 `allow`；夹具要运行一次 Clippy |
| E-b layout 一步的静态扫描 | 照 K16 的解析，按方法名与路径报出 | K16 行 `plans/kosmo.md:76`「检查解析源码、展开 `use` 树，按文件与行报出全部命中」 | 与 K16 同一解析器 | 没有类型信息：自有类型不能用这些名字，推断类型的调用看不到 |

建议 E-a：规则以类型为准。

**X3、X4、X6（Q27）**

| 候选 | 内容 | 依据 | 利 | 弊 |
| --- | --- | --- | --- | --- |
| **G9-a SIMD 由编译目标决定，显式给定（所选）** | 决策 47 的 X3 | `progress/data/kosmo-0.1/f00-t02-d2-items.tsv:10`「(1) SIMD：G9-a 显式固定 SIMD 级别、不用运行时检测（vello_cpu 默认运行时检测），G9-b 证明各级别结果相同」；`docs/research/kosmo-target/z-engineering-verification.md:958`「按运行时检测走不同 SIMD 路径的库会使两台机器的像素不同」 | 三台主机走同一级别 | 依赖内的分支靠选型与 X12 |
| G9-b 允许运行时检测，证明各级别相同 | 金样在每个可达级别各跑一遍 | 开工数据 G9-b | 以后可用更高的级别 | 金样次数乘以级别数，证明可能失败 |
| **H-a 只用有序容器（所选）** | 决策 47 的 X4 | `docs/research/kosmo-target/z-engineering-verification.md:941`「输出路径只用有序容器」；决策 6 所引的研究第 80 行 | 检查只禁用类型；遍历次序固定 | 查找为对数时间 |
| H-b 固定种子的哈希器作查找 | `BuildHasherDefault<DefaultHasher>`，遍历影响输出处仍用有序容器 | 开工数据 H-b | 常数时间查找 | “遍历是否影响输出”不能机械判定；哈希算法可能随工具链改变 |
| **C-a 不抖动（所选）** | 按写定的整数公式转换 | `docs/research/kosmo-target/g-rendering-text.md:170`「若做抖动，只用有序抖动」；`docs/research/kosmo-target/g-rendering-text.md:232`「视图不用大面积模糊与阴影一类效果」 | 局部与整帧逐字节相同不需另加条件；0.1 没有渐变 | 以后有渐变时在 RGB565 屏上有色带 |
| C-b 4×4 有序抖动 | 阈值按缓冲的绝对坐标取 | `docs/research/kosmo-target/s-display-server.md:655`「抖动必须确定，这是像素金样的前提」 | 渐变更平滑 | 0.1 没有调用者 |

推荐 G9-a、H-a、C-a。读法补充：C2 的附注写 `progress/data/kosmo-0.1/f00-t02-d2-libraries.tsv:3`「SIMD 级别默认运行时检测，可由调用方给定」；默认值调用 `Level::try_detect()`（`vello_cpu@0.4.0:src/render.rs:162`「level: Level::try_detect().unwrap_or(Level::baseline()),」），而 fearless_simd 1.2.0 只在 x86 上检测（`fearless_simd@1.2.0:src/lib.rs:465`「// targets other than x86 do not perform any runtime detection」），AArch64 上默认值已是基线，显式给定只是不依赖这一细节。X6 的其余部分出自研究（`docs/research/kosmo-target/s-display-server.md:659`「1.0 之前按 sRGB 合成，不做色彩管理与 HDR」）。

**G10 字体的取入方式（Q28）**

| 候选 | 内容 | 依据 | 利 | 弊 |
| --- | --- | --- | --- | --- |
| G10-a 编译期 `include_bytes!`，删去 P8（原推荐） | 字节编进 `kosmo-text`，不经平台接口 | 开工数据 G10-a；决策 48 所引的 P8 用途 | 不读文件、不经平台接口；没有资源缺失；设备上本来就要编进镜像（`docs/research/kosmo-target/g-rendering-text.md:511`「字体随启动包或二进制进镜像，体积计入镜像」）；平台接口少一个 trait | 程序都带字体；以后映射系统映像要加回端口；偏离研究的草图 |
| **G10-b 经平台接口 P8 读取（所选）** | 决策 48 | 开工数据 G10-b；决策 48 所引的研究第 435 行 | 与研究的草图一致；以后映射系统映像或加图像资源不改接口 | 两种后端都要实现 P8，套件加“资源缺失”；构造方要取字节交给后端 |

起草时推荐 G10-a（字体与代码同一提交、同一摘要）；负责人取 G10-b。

**放行条目的冻结含义（Q29）。** 写法是规则推出，不比较。

| 候选 | 内容 | 依据 | 利 | 弊 |
| --- | --- | --- | --- | --- |
| **RL-a 同一包换版本或特性不算 L7 的改动（所选）** | 决策 49 | 决策 49 所引的研究第 405 行；锁定面表 L7 列的是库：`docs/decisions/0033-kosmo-long-term-plan.md:263`「渲染、文字与确定性：渲染器接口、光栅库、像素格式与缓冲描述、数值表示、超越函数的来源、文字栈、两款字体」 | 安全修复与成组升级不必每次经负责人 ADR | 升级只由依赖检查与金样更新把关；评审级别未写明：`plans/kosmo.md:209`「依赖、许可与金样放行规则的改动」属级 2，单纯升级是否在内要另行确认 |
| RL-b 任何版本或特性的变化都是 L7 的改动 | 同一包的升级也经计划变更或负责人 ADR | 背景第 1 条所引的 ADR-0033:253 | 每次变化都有负责人的记录 | 每次升级都要负责人批准，vello_cpu 与 parley 约一月一版 |

**Masonry 何时去查（Q30）**

| 候选 | 内容 | 依据 | 利 | 弊 |
| --- | --- | --- | --- | --- |
| **D4-a 每次 kosmo 版本实例化的计划变更查一次（所选）** | 决策 52 | 决策 52 所引的研究第 195 行 | 至多晚一个版本发现；检查与建行在同一次计划变更 | 给以后的计划变更加一个检查动作 |
| D4-b 不定期检查，发现时登记 | 任何会话发现条件成立时按 TS-08 登记 | `docs/governance/task-scoping.md:35`「写进当前阶段状态页的“发现登记”」 | 没有固定成本 | 没有人负责去查 |

## 锁定面核对（D5）

依据：`plans/kosmo-0.1.md:208`「只定 L6、L7 两行，引用他行只写名称与所在任务；对照表写入 ADR，冲突为 0」。

| 编号 | 锁定面 | 定于本 ADR | 首个代码 | 改动或复核的条件（ADR-0033 决策 31） | 冲突 |
| --- | --- | --- | --- | --- | --- |
| L6 | 框架架构：范式与遍数、事件循环、时钟、结果槽、平台接口清单、无障碍接入点 | 范式与遍数 1–6；事件循环 11、13、15–22；时钟 12–14；结果槽 7–10；平台接口 23–31、48；无障碍 32–35；R1–R11 36 | `kosmo/0.1/F06/T00`、`kosmo/0.1/F06/T04` | `docs/decisions/0033-kosmo-long-term-plan.md:262`「Masonry 发布带 CPU 渲染的版本时（决策 16）」，查法见决策 52；另加复核条件第 6、7 条 | 0 |
| L7 | 渲染、文字与确定性：渲染器接口、光栅库、像素格式与缓冲描述、数值表示、超越函数的来源、文字栈、两款字体 | 渲染器接口 37；光栅库 38、49；像素格式 42；数值表示 43；超越函数 44–46；文字栈 39、40、49；字体 41、48；其余确定性 47（ADR-0043 留下的 `HashMap` 为 X4） | `kosmo/0.1/F06/T01`、`kosmo/0.1/F06/T02` | `docs/decisions/0033-kosmo-long-term-plan.md:263`「锚 T04 的渲染路径硬件一侧不取 CPU 软件渲染时」，执行者待 UD-38（复核条件第 2 条）；另加第 3、5、8 条（第 4 条因 Pi 5 已测而不适用） | 0 |

| 编号 | 锁定面 | 定于 | 本 ADR 引用之处（只写名称） |
| --- | --- | --- | --- |
| L1 | 编辑结构 | `kosmo/0.1/F00/T01` D1（ADR-0043 决策 1–7） | 版面查询的坐标（决策 43）；编辑操作与选区（决策 1、36） |
| L2 | 版本 | `kosmo/0.1/F00/T01` D2（ADR-0043 决策 8–10） | 旧结果判定与“最近一次提交”（决策 7、9） |
| L3 | 作业层 | `kosmo/0.1/F00/T01` D3（ADR-0043 决策 11–18，决策 11 按 ADR-0044） | `submit`、`cancel`、`poll` 与持有线程（决策 8、11、15）；时钟端口（决策 12）；放行计划（决策 30） |
| L4 | 事件记录 | `kosmo/0.1/F00/T01` D4（ADR-0043 决策 19） | `KeyEvent`、`MonoTime`；`NamedKey` 条目（决策 22）；交付层脚本（决策 30） |
| L5 | 平台边界 | `kosmo/0.1/F00/T01` D4（ADR-0043 决策 20、21） | 禁用清单与默认核心库（决策 26、40、48） |
| L8 | 显示协议 v0（暂定） | `kosmo/0.1/F00/T03` D1 | 不含暂定协议的类型（决策 26）；格式名称（决策 42） |
| L9 | 可信核心分界 | `kosmo/0.1/F00/T03` D2 | 焦点代次与 epoch 的值（决策 18）；转换函数与向量（决策 42） |
| L10 | 端口 | `kosmo/0.1/F00/T03` D3 | 传输端口带截止的等待（决策 31） |
| L11 | 仓库布局 | ADR-0033 决策 21 | crate 集合不变；两条同层边由建 crate 的任务列明（决策 29、37）；放行项按 K6（决策 49、46） |
| L12 | 键位、重复与停止键的服务器一段 | 负责人决定，落实于 `kosmo/0.1/F00/T03` D3 | 重复与长按（决策 13）；键位表的分工与主机键的映射（决策 20、22） |

冲突为 0：每条决策只落在 L6、L7 之内；会改他行的非推荐项（A5-(a)、(b)，A4-b）都未选。对齐项（定这些行的 ADR 或任务核对，不一致时按所涉锁定面的改动程序处理）：

1. `kosmo/0.1/F00/T03`（L8–L10、L12）：四种格式的名称、DRM 读法、X 写 0xFF 与共用的转换（决策 42）；传输的带截止等待与外壳扩展事件的路径（决策 31）；时间行与检查点行（决策 30）；主机键位表与 `Cancel`（决策 22）；焦点代次与 epoch（决策 18）；G8 的检查是否覆盖 `display/`（决策 44、46）；`kosmo/0.1/F08/T02` 是否也不抖动（X6）。
2. ADR-0043（L4）的三句：`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:147`「两个类型都在共享类型 crate（暂名 `kosmo-types`，`display/` D0，`no_std`、零依赖、定长、`Copy`、不分配）」读作只说两个事件记录类型，与字面一致；“只含按下与释放”（决策 30）与“无头后端的输入是 L4 的交付层脚本”（决策 28）的读法收窄了字面，ADR-0043 的“后续变更”随本 PR 加注记，kosmo 的同类一句在 D6 同步改写（Q34）。
3. ADR-0043、ADR-0044（L3）：“在回报到达时调用作业层的 `poll`”的读法改变（决策 15，Q31），两个 ADR 的“后续变更”随本 PR 加注记。
4. L11：放行项照决策 49 写入；`kosmo/0.1/F06/T04` D1 的清单按决策 25 读；guillotiere 0.7.0 的旧式许可写法由 `kosmo/0.1/F00/T04` D3 冻结 SPDX 写法时处理或列入例外表（决策 38）。

## 原型（D1、D2、D3）

工件目录的 `prototype/`（crate `f00t02-bench`）：一个原型同时接入全部候选（B13），不进任何仓库；独立的 Cargo 工作区，工具链 1.99.0，依赖都是 crates.io 的精确版本，`Cargo.lock` 随原型保存。特性 `c1-*`–`c5-*` 接 C1–C5，C1–C3 各有开 `std` 与关 `std` 开 `libm`（或 `no-std-float`）两种组合；S4 的点表离线生成；字体的读数在 `assets/fonts/MANIFEST.json`。D1 不用原型。构建与测试经锁运行（`heavy.sh --short cargo build --release --locked`、`heavy.sh --short cargo test --locked` 与各特性组合）；Pi 5 的脚本在 `prototype/pi5/`，命令与 SHA-256 经负责人确认后运行（决策 50）。结果（只作参考）：各特性组合在本机都能构建，`cargo test` 21 个通过；本机与 Pi 5 各 224 个进程、132 组，退出码都是 0，`aggregate` 列出的 11 个问题都是 tiny-skia 的局部重画与整帧重画不同（9 个属默认画法，含 no-std 构建；2 个属 `--ts-clip mask` 变体的 S5）。数据的落点：属性见 G2 表下，字体见决策 41 与 G5 表，Pi 5 见决策 50，局部重画见决策 38 第 3 点，本机见历史记录。

## 不采纳的方案

- 各题未选的候选（候选表保留比较记录）：
  - 决策 1：A1-b（R2、R7 靠评审）、A1-c（没有消费者），Q1 取 A1-a。决策 5：A2-b（对数时间查找）、A2-c（多一个外部包），Q3 取 A2-a。决策 7：A3-b（`update` 不再是纯函数），Q4 取 A3-a。决策 12：A4-b（控件 crate 间接依赖 `kosmo-jobs`），Q5 取 A4-a。
  - 决策 15：A5-(a)、(b)（都要改 L3），Q6 取 A5-(c)。决策 16：A6-(a)（没有处理原始键事件的控件），Q7 取 A6-(b)。决策 18：A7-(b)（没有区域宿主），Q2 第 10 项确认 A7-(a)；A7-乙（区域代次恒定），Q8 取 A7-甲。决策 20：A8-(b)（没有动态命令），Q9 取 A8-(a)。决策 24：A9-b（按 trait 冻结失去意义），Q10 取 A9-a。
  - 决策 28：A10-b（后端要懂脚本），Q12 取 A10-a。决策 30：A10-4b（脚本混入 L3 的测试控制）、A10-4c（没有调用者），Q13 取 A10-4a。决策 32、34、35：A11-b（另造模式）、R-b（读法已足够）、A11-q2（不经接入点），Q14–Q16 取 A11-a、R-a、A11-q1。
  - 决策 37：G1-b（锁定约 8 个方法），Q17 取 G1-a；字形的两种替代路径与越界时“饱和并计数”，Q18 第 1、4 组按推荐确认。决策 39：G3-b（误差可达半像素）、G3-c（提示代码进路径），Q20 取 G3-a。决策 40：G4-b（断行与光标几何要自写），Q21 取 G4-a。
  - 决策 42：G6-a（起草时的推荐；ARGB 平面要改锁定面）、G6-c（没有带 Alpha 的格式），Q23 取 G6-b。决策 43：G7-b（依赖运算次序）、G7-c（两种单位），Q24 取 G7-a。决策 44：G8-a（起草时的推荐；以后要改 L7）、G8-c（要自证精度），Q25 取 G8-b。决策 47：G9-b、H-b、C-b（金样成倍、不能机械检查、没有渐变），Q27 全部按推荐。
  - 决策 48：G10-a（起草时的推荐；映射系统映像要加回端口），Q28 取 G10-b。决策 49：RL-b（每次升级都要负责人批准），Q29 取 RL-a。决策 52：D4-b（没有人负责去查），Q30 取 D4-a。
  - 决策 15 的读法：Q31 的「只写“下一轮”，不写上界」（上界留给读者推）与「不认这一读法」（(a)、(b) 都要先改 L3，本任务按停止条件停下），Q31 取「改正后的读法」。决策 28、30 与 kosmo 文档：Q34 的「加注记，kosmo 两句不改」（公开文档两处说法不一）与「只在本 ADR 写读法」（ADR-0043 的字面与做法之差没有注记），Q34 取「加注记，kosmo 两句同步改」。
  - 决策 38：G2-a tiny-skia 0.12.0（起草时的推荐；闭包 9 条、发布慢，但局部重画要每条命令带 mask、在整帧坐标中画才逐字节相同，Pi 5 上整帧慢 2.1–4.6 倍、S3 约 38 ms），Q19 取 G2-b。决策 41：G5-a（比例字体缺 √、∞、≠、≤、≥ 等 17 个码位，体积两倍）、G5-c（等宽字体缺全部希腊字母），Q22 取 G5-b。决策 45：D-b（光栅库内部的差异要到金样比较才暴露）与“全部回到 std”（撤回 Q21 的关 `std`，memmap2 与 libc 进入 `kosmo-text`），Q26 取 D-a。
  - 新义务：Q32 的「随本 ADR 改判据」（本 PR 要带五处计划行改动，经 TS-06）与「逐项另议」，Q32 取「登记为发现 UD-47–UD-51」。Q33、Q35 的「逐项另议」未取，两题都按推荐一并确认。
- 不作候选的：即时模式（决策 1）；embedded-graphics、自写的最小光栅化（它是 `kosmo/0.1/F06/T01` D2 的参考实现）与 Slint 的软件渲染器（决策 38）；swash（同名多版本，决策 39）；cosmic-text 与 ttf-parser 一系（决策 40）；无头后端起线程或睡眠（护栏 8，决策 28）。
- 起草、核对与评审中换掉的写法（原因见工件目录的合稿与修订记录）：每轮先 `poll` 再处理平台事件；A11 拆成三个候选；AccessKit 在三个 crate 各写放行项；testkit 经 `kosmo-render` 取显示列表；焦点改变后同一轮的键改记为新代次；浮点 `min`、`max` 算作结果唯一确定；共享类型 crate 整体“定长、`Copy`、不分配”；“回报到达后至多 16 ms 交付”；作业回报在事件遍直接交结果槽；定时器的调用者写成光标闪烁；“规则推出”含研究；`kosmo-text` 对 P8 泛型。

## 未改变的事项

- ADR-0033 的正文与锁定面表；L1–L5 与 L8–L12，例外只有“关系”所列的读法；29 个 crate；B13、B20、B21、B30、B37、B41、B59。
- 其他任务的判据：没有改写任何任务行；新义务登记为发现 UD-47–UD-51（Q32）。开工数据文件不改，平台接口清单仍是 10 行，处置在决策 25。
- 研究文档、krepi 与 kalyx；与研究的偏离只在本 ADR 写明（决策 1、16、18、30）。kosmo 仓库在批 1 不改。
- 不在本 ADR：框架的实现；金样治理（`kosmo/0.1/F06/T01`）；显示栈（`kosmo/0.1/F00/T03`）；数学排版与字体（Y03、G05）；回退与双向（G04）；界面语言（B59）；std 接口放行表（Z04）；画布宿主（C13）；两级焦点（K06、W11）。留给以后：焦点改变后同一轮键的代次（决策 18 第 3 点）；核对的执行者（UD-46）；L7 复核条件的执行者（UD-38）；新义务的承接（UD-47–UD-51）。

## 后果与取舍

- **收益。** L6、L7 在首个代码之前写定；R1、R2、R3、R7、R8 由类型与遍序保证；框架与后端不要求线程；平台接口 9 个端口都有调用者；布局与显示列表用整数定点；超越函数只来自同一个精确锁定的 `libm`；字体经 P8 取入，以后映射系统映像不改接口；所选的 vello_cpu 使局部重画默认与整帧重画逐字节相同，Pi 5 上默认画法的各场景都在一帧之内（决策 50）。
- **代价。** 声明式层、槽位表与定点类型要自写；作业回报在下一轮交付（决策 15）；两种后端都实现 P8，缺字体即不能启动；`Argb8888Premul` 与 `libm` 包装在 0.1 没有调用者；缓存与金样按 4 档、转换金样按 4 种格式；AccessKit（0.x）进入平台接口；关 `std` 要多一项特性核对；光栅库 vello_cpu 的闭包较大（放行条目第 1–3、5 行合起来 68 条，取 tiny-skia 时 59 条）、约一月一版（金样随升级批量更新）、关 `std` 在 Pi 5 上慢至多 17.7%，guillotiere 的许可写法要在许可检查中处理（决策 38）；一批核对与新义务在归属任务纳入之前没有执行者（UD-46、UD-47–UD-51）。
- **风险**：
  1. 交叉构建未做（D4，指向 Z04）：可移植性只由 M3–M6 与关 `std` 的构建（本机 `aarch64-apple-darwin` 与 Pi 5 用的 `aarch64-unknown-linux-musl` 都能过；`aarch64-unknown-linux-gnu` 只做了依赖解析）间接核对（`docs/research/kosmo-target/z-engineering-verification.md:349`「开工记录冻结时它尚未 COMPLETE 的，在 ADR 的风险一节登记并指向目标全集 0.3 的 Z04」）；krepi 0.1 的 newlib 未实测。由“复核条件”第 3 条处理。
  2. L7 的复核条件没有执行者（UD-38 的 L7 一半，`progress/history/kosmo/2026-11-13-f00-t02-start.md:36`「纳入 UD-38 的 L7 一半：写进 ADR 的风险与复核条件两节。」）：在 UD-38 的计划变更之前，锚 T04 不取 CPU 软件渲染时没有任务负责复核决策 37、38、42。
  3. Masonry：条件成立而换控件层时，两个控件 crate 要迁移，代价取决于决策 4 的边界。
  4. 0.x 的库：都未到 1.0；升级是单独的 PR，金样按类别更新；共用 skrifa、read-fonts 的包要成组升级；vello_cpu 0.4.0 发布于 2026-11-11、约一月一版，金样更新最频繁。
  5. `f32` 版面：S3 的整形摘要在本机与 Pi 5 上逐字节相同（决策 50），只覆盖这两台 AArch64 主机；parley 退回 `std` 时 memmap2 与读文件的代码进入 `kosmo-text` 的闭包。
  6. 库内的哈希容器（`default-hasher`）：输出若依赖遍历次序会两次不同，按 X4 以跨进程的摘要核对：两台机器上默认配置每组 5 次独立进程的摘要都相同，但依赖内部未逐处审查。
  7. 字体：G5-b 按暂定集合只缺以图元代替的 `□` 与等宽体的 `∆`、`⋅`；正式集合由 `kosmo/0.1/F06/T02` D5 冻结，超出的字符可能缺字，B21 不许自改。
  8. 产品屏未定：字号、提示、偏移档与光栅库的取舍可能要重看（`docs/research/kosmo-target/g-rendering-text.md:539`「产品屏未选导致字号、提示与光栅化方案返工。」），改动经 L7 的改动程序。
  9. Pi 5 的测量用 musl（D3）：二进制是 `aarch64-unknown-linux-musl` 的静态链接，跨主机比对只覆盖 macOS 的系统数学库与 musl，不覆盖托管 runner 的 glibc 与 krepi 的 newlib；Q26 取 D-a，光栅库与文字栈不经平台数学库，这一缺口只在以后有库退回 `std` 时要紧，那时差异到 `kosmo/0.1/F06/T01` D5（X12）才暴露。
  10. 定点类型是自写代码：舍入与溢出的缺陷会进所有金样，由 `kosmo/0.1/F06/T00` D1 的纯核心检查与 `kosmo/0.1/F06/T03` D2 的随机测试覆盖。
  11. 轮询的延迟（决策 15）：作业期间回报在到达后的下一轮交付，延迟可达一轮处理时间，整帧超过 16.7 ms 时随之变长（决策 50）；读法按 Q31 确认，设备上改为不轮询见复核条件第 6 条。
  12. 执行者缺口：决策 47 的核对没有执行者，UD-46 处置之前只靠评审；定时器的调用者、Scratchpad 的两步提交、`run` 与单轮入口、包装模块与提前交叉构建登记为 UD-47–UD-51，归属任务纳入之前没有执行者。
  13. 没有调用者的地基：`Argb8888Premul`（Q23）与 `libm` 包装（Q25）在 0.1 没有用户可见的调用者，与 `plans/kosmo.md:141` 的“地基贴近调用者”不一致（选定时题面已写明），`kosmo/0.1/F07/T00` D3 的调用关系核对不覆盖它们。
  14. 许可写法：`kosmo/0.1/F00/T04` 冻结的 SPDX 写法既不接受 guillotiere 的 `MIT/Apache-2.0`、又不列例外时，deps 一步会因 vello_cpu 失败（决策 38）。

## 复核条件

1. **Masonry（L6）。** 按决策 52 的判定条件成立时，复核通用控件层是否改用 Masonry（`docs/decisions/0033-kosmo-long-term-plan.md:451`「Masonry 发布带 CPU 渲染的版本：复核通用控件层是否改用 Masonry（决策 16）。」），范围按决策 4 的边界。2026-11-13 不成立。
2. **锚 T04 的渲染路径（L7，UD-38 的 L7 一半）。** `krepi/0.1/F01/T04` 的 ADR 在渲染路径硬件一侧不取 CPU 软件渲染时，复核决策 37、38、42 与显示列表能否序列化给服务器（`docs/research/kosmo-target/g-rendering-text.md:311`「复核渲染器接口、像素格式与缓冲描述」；序列化见 G1 表所引的研究第 156 行）。执行者待 UD-38 的计划变更，改判据须经负责人批准（TS-06）；写法同 ADR-0043 复核条件第 4 条。
3. **krepi 用户态 target 上的交叉构建（D4）。** 目标全集 0.3 的 Z04 实例化时，所选库在 krepi 用户态 target 上做一次只作参考的交叉构建；失败或要改特性、换包才能构建时，复核决策 38、40、45 与放行条目。`krepi/0.1/F05/T00` 先 COMPLETE 时是否提前做，交下一次 kosmo 计划变更定（发现 UD-51，Q32），不给其他会话加义务。
4. **Pi 5 未测（不适用）。** D3 已在 Pi 5 上测（决策 50），本条不成立；保留编号，使第 5–8 条的引用不变。
5. **界面语言（B59）。** 首个设备版本之前定下的界面语言含中日韩或从右到左的文字时，复核决策 41、48（`docs/decisions/0033-kosmo-long-term-plan.md:337`「界面语言在首个设备版本之前另定（它决定字体体积与是否要中文输入法）」）。
6. **作业层换成 krepi 的 Job 服务（L6）。** 设备上作业层换成 Job 服务后端（0.4 的 W14、I10）时复核决策 15；回报经平台的等待到达时改为不轮询，属 L6 的改动。
7. **AccessKit 与平台接口 v1（L6）。** 平台后端接口在 krepi 0.4 冻结为 v1（B11）时 AccessKit 仍为 0.x 的，复核 P9 是否改为 kosmo 自有的类型（决策 32、34），经 L6 的改动程序；不改 ADR-0033 锁定面表中 L6 一行。
8. **vello_cpu 的局部重画（L7）。** 升级后的 vello_cpu 使 `kosmo/0.1/F06/T01` D1 的局部等价不再成立、又不能以特性或画法恢复时，复核决策 38（Q19 取它的主要理由）。

复核结论写入新的 ADR，不追改本 ADR。

## 执行与证据

- 本 ADR 是 `kosmo/0.1/F00/T02` 的 PR 1（M，≤2 PR，级 0）。同一 PR：0.1 状态页（F00/T02 一行、导言、下一步；发现登记加 UD-47–UD-51，改写 UD-38、UD-46 的处置）与批 1 的记录，须从 README 可达；ADR-0043、ADR-0044 的“后续变更”注记（ADR-0043 三处：对齐第 1 项按 Q31，决策 19、21 按 Q34；ADR-0044 决策 2 一处，按 Q31）。
- 35 题与另六项确认已写进对应的决策与“负责人的回答”；负责人批准 PR 后合并。
- 给下游的事项不改判据，分三类（决策中逐处标明）：
  - 读法（对现行判据的解释，由各任务的开工记录照冻结）：`kosmo/0.1/F00/T04` D3 所接受的 SPDX 写法与 guillotiere（决策 38）；`kosmo/0.1/F06/T00` 的“槽的当前版本”“事件循环与应用骨架”“时钟注入”、传播与命中用例、“设备句柄”与替身（决策 9、11、16、17、26）；`kosmo/0.1/F06/T01` 与 `kosmo/0.1/F08/T02` 的 K = 4、缓冲上限、J = 12 与 `libm` 的放行项（决策 42、43、47、49，后者按 F00/T02 D2 的“由 F06 的承接任务加入放行表”）；`kosmo/0.1/F06/T02`、`kosmo/0.1/F06/T03` 的缓存容量、资产清单的摘要与 2^18 像素的输入范围（决策 39、43、48）；`kosmo/0.1/F06/T04` 的 9 项清单、AccessKit `=0.25.2` 的放行项、两种后端实现 P8、各项上限与 K5 的无环（决策 25、29、33、48）；`kosmo/0.1/F06/T05` 的 AccessKit 核对（决策 34）；`kosmo/0.1/F06/T06` 的“包住”（决策 1，Q33）与以图元画空位（决策 41）；`kosmo/0.1/F07/T00` 的执行端口、资源表与放行计划（决策 8、30、48）。
  - 建议（不约束下游）：六条树不变式与各上限（决策 6、13）；“读数不减”“资源缺失”两条一致性需求与替身的替换（决策 14、26、48）；作业层时钟与 P3 同源的用例（决策 12）。
  - 新义务（负责人已定（Q32，2026-11-13），「登记为发现 UD-47–UD-51 (Recommended)」）：UD-47 定时器的用户可见调用者（决策 13，`kosmo/0.1/F06/T06`、`kosmo/0.1/F07/T00`）；UD-48 Scratchpad 的两步提交（决策 7，`kosmo/0.1/F03/T00`）；UD-49 `kosmo-ui` 的 `run` 与单轮入口（决策 11，`kosmo/0.1/F06/T04`）；UD-50 `libm` 包装模块（决策 44，`kosmo/0.1/F06/T01`）；UD-51 `krepi/0.1/F05/T00` COMPLETE 后是否提前交叉构建（复核条件第 3 条，下一次 kosmo 计划变更）。条文在 0.1 状态页的发现登记，本 PR 写入；归属任务开工时纳入或拒绝，本 ADR 不改判据。
- 告知（本 ADR 合并后交）：显示栈 ADR（`kosmo/0.1/F00/T03`）的会话，对齐第 1 项各点；`kosmo/0.1/F00/T04` 的会话，guillotiere 的许可写法（决策 38）。
- 批 2（D6）：kosmo 的 PR 把 D1、D2 的规则写进 `docs/architecture.md` 的框架一节与组件表（英文，不写编号），相对链接失效为 0。`kosmo@145628c:docs/architecture.md:174`「The numeric representation of coordinates and the accessibility hook are」一句改写为所选的表示与接入点；作业层一节 `:375–376` 关于 `poll` 的一句与 `:792` 关于无头后端读脚本的一句同步改写为与框架一节一致（负责人已定（Q34，2026-11-13））；R5 的控制方（`kosmo@145628c:docs/scope.md:140`「lifetime kosmo's display server controls.」）与研究的“画布宿主”说法不同，框架一节不提控制方。
- 证据在工件目录 `kosmo/0.1-f00-t02/`：起草稿、评审与修订记录、题面，核对脚本与探针，原型，开工准备，测量的原始数据（`runs/`）与 `decisions.md`。

## 负责人的回答

负责人 2026-11-13 经提问工具回答，原文在工件目录的 `decisions.md`（不入库）。下表照录所选选项的原文，按题号排列，另几项确认列在表末。

| 日期 | 题 | 决策 | 所选（原文） |
| --- | --- | --- | --- |
| 2026-11-13 | Q1 | 1 | A1-a 保留式加声明式视图 (Recommended) |
| 2026-11-13 | Q2 | 2–4、6、8–11、13、14、18、19、21、22 | 按推荐一并确认 (Recommended) |
| 2026-11-13 | Q3 | 5 | A2-a 自有槽位表加代次 (Recommended) |
| 2026-11-13 | Q4 | 7 | A3-a Effect 是输出值 (Recommended) |
| 2026-11-13 | Q5 | 12 | A4-a 两个 trait 同一来源 (Recommended) |
| 2026-11-13 | Q6 | 15 | 有作业时每 16 ms 轮询 (Recommended) |
| 2026-11-13 | Q7 | 16 | 目标加冒泡，只分派命令 (Recommended) |
| 2026-11-13 | Q8 | 18 | 只核对 surface 一级 (Recommended) |
| 2026-11-13 | Q9 | 20 | 编译期静态表 (Recommended) |
| 2026-11-13 | Q10 | 24 | 根 trait 加分端口 (Recommended) |
| 2026-11-13 | Q11 | 25、26、29–31、33、36 | 按推荐一并确认 (Recommended) |
| 2026-11-13 | Q12 | 28 | 驱动方推进 (Recommended) |
| 2026-11-13 | Q13 | 30 | 最小集 (Recommended) |
| 2026-11-13 | Q14 | 32 | AccessKit 节点 (Recommended) |
| 2026-11-13 | Q15 | 34 | F06/T04 先放行，读法 (Recommended) |
| 2026-11-13 | Q16 | 35 | P9 一侧保存的树 (Recommended) |
| 2026-11-13 | Q17 | 37 | 整表接口 G1-a (Recommended) |
| 2026-11-13 | Q18 | 37、39、42、43 | 按草案一并确认 (Recommended) |
| 2026-11-13 | Q19 | 38 | G2-b vello_cpu 0.4.0 |
| 2026-11-13 | Q20 | 39 | 不提示、横向 4 档 G3-a (Recommended) |
| 2026-11-13 | Q21 | 40 | parley 0.13.0 整套，关 std 开 libm (Recommended) |
| 2026-11-13 | Q22 | 41 | G5-b Fira Sans 与 Fira Mono (Recommended) |
| 2026-11-13 | Q23 | 42 | 再加 Argb8888 预乘 |
| 2026-11-13 | Q24 | 43 | i32 的 26.6 定点贯穿 G7-a (Recommended) |
| 2026-11-13 | Q25 | 44 | 改用纯 Rust 实现 |
| 2026-11-13 | Q26 | 45 | 光栅库也关 std、开 libm (Recommended) |
| 2026-11-13 | Q27 | 47 | 全部按推荐确认 (Recommended) |
| 2026-11-13 | Q28 | 48 | 经平台接口 P8 读取 |
| 2026-11-13 | Q29 | 49 | 同一包的升级不算改动 (Recommended) |
| 2026-11-13 | Q30 | 52 | 每次版本实例化时查一次 (Recommended) |
| 2026-11-13 | Q31 | 15 | 改正后的读法 (Recommended) |
| 2026-11-13 | Q32 | 7、11、13、44，复核条件第 3 条 | 登记为发现 UD-47–UD-51 (Recommended) |
| 2026-11-13 | Q33 | 1、17、18、25、26、31、33、44 | 按推荐一并确认 (Recommended) |
| 2026-11-13 | Q34 | 15、28、30 | 加注记，kosmo 两句同步改 (Recommended) |
| 2026-11-13 | Q35 | 18、30、44、48 | 按推荐一并确认 (Recommended) |
| 2026-11-13 | 平台接口清单 | 23 | 冻结 10 项，按 trait 计 (Recommended) |
| 2026-11-13 | Pi 5 测量方案 | 50 | 原则同意，脚本写好后再确认 (Recommended) |
| 2026-11-13 | Pi 5 的命令与 SHA-256 | 50 | 确认，现在就做 (Recommended) |
| 2026-11-13 | 继电器由谁操作 | 50 | 授权我发继电器命令，你在旁 (Recommended) |
| 2026-11-13 | 预检的 vcgencmd | 50 | 改用 sudo -n vcgencmd 只读查询 (Recommended) |
| 2026-11-13 | S6 的按钮文字 | 50 | 认可，ADR 与批次记录写明 (Recommended) |

非推荐项四处：Q19（推荐 G2-a tiny-skia 0.12.0）、Q23（推荐 G6-a）、Q25（推荐 G8-a）、Q28（推荐 G10-a）。

一并确认的各项：Q2 第 1–13 项依次为决策 2、3、4、6、8、9、10、11、13 与 14、18 第 1 点、19 第 1 点、21、22（第 9 项中“调用者是光标闪烁”一句按评审撤回，见决策 13 与 UD-47）；Q11 第 1–10 项依次为决策 26 第 4 点、26 第 6 点、31 的 P9、25 的 P7、25 的处置与上限、29、36、30 第 2–3 点、26 第 5 点、30 第 4 点；Q18 第 1–4 组为决策 37 第 3–4 点、39 第 1 点、42 第 1–5 点、43 第 2 点；Q33 第 1–10 项依次为决策 17、18 第 3 点、25 第 2 点、25 第 3 点、25 第 4 点、26 第 3 点、31（P9 之外）、33（节点数上限之外）、44 第 3 点中超越函数之外的禁用、1 中“包住”的读法；Q35 第 1–4 项依次为决策 48 的细则、44 第 2 点的细则、30 第 2 点放行计划的键、18 第 2 点的类型。

负责人批准：2026-11-13 经提问工具选「批准，合并 (Recommended)」（casxi-build PR #390）。
