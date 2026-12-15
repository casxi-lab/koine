---
kind: architecture
projects: [kalyx, kosmo]
---

# IF-03 公式转换约定

本页是 [接口清单](interfaces.md) 中 IF-03 的约定，参与方是 kosmo（ui）与 kalyx（cas）。它覆盖四件事：编辑结构到 kalyx 输入文本的转换，结果的读取与显示，光标与未完成输入，精确与近似显示。

两方的规则各写在自己的仓库：kosmo 一侧在 kosmo 的 `docs/architecture.md`；kalyx 一侧在 kalyx 的 `docs/semantics.md` 与命令入口契约 `docs/components/command/contract.md`。本页只写分界、交换规则与 kosmo 对 kalyx 输出的需求。CAS 侧的内容引用按提交钉住的 kalyx 文档，以及 koine 中 kalyx 的计划与 ADR，只写对接所需的要点。

- **约束力**：只有 [交换规则](#交换规则) R1–R6 是约束两方的条款，它们构成“kalyx 0.1 一节”，对 kosmo 0.1 所锁的 crates.io 上的 `kalyx 0.1.0`（`kalyx@v0.1.0`，即 `kalyx@f9ca441`）成立。[落点](#落点) 是两方承接各部分的索引，[显示需求](#显示需求) 不约束两方。
- **分节与修订**：
  - 交换规则按 kalyx 版本分节，每条写明自哪个 kalyx 版本起成立。
  - kosmo 升级所锁的 kalyx 版本时，由承接的任务加节或修订：0.2、0.3 两节随 [kosmo 目标全集](../../plans/kosmo-target-scope.md) 0.3 的 E16，0.7 一节随目标全集 0.7 的 E16。下文的 E、Y 代码都是 kosmo 目标全集的代码。
  - 每次修订都先送 kalyx 会签，没有在线的 kalyx 会话时由负责人代审（OD-U05），再经负责人批准（[kosmo 交付计划](../../plans/kosmo.md#跨项目关系)；ADR-0030 决策 11；ADR-0033 的 B14）。
- **kalyx 一侧的计划文字**：在 [kalyx 目标全集](../../plans/kalyx-target-scope.md#if-03-公式转换的分界) 的 IF-03 一节，以及 [kalyx 0.2 阶段计划](../../plans/kalyx-0.2.md#kalyx02f00-基座全量向量两项决策与输出规则) 中 F00 的“关闭的需求”（UD-01 的处置，[记录](../../progress/history/kalyx/2026-11-08-if-03-plan-change.md)）。本页链接它们，不改写。

## 落点

### CAS 侧

| 编号 | 内容 | kalyx 版本与代码 | 出处 |
| --- | --- | --- | --- |
| C1 | 单一文法与解析（规则见 R3） | 0.1，BC-PARSE | [kalyx 目标全集](../../plans/kalyx-target-scope.md#if-03-公式转换的分界)；[ADR-0030](../decisions/0030-kosmo-project.md) 中 IF-03 的落点一节；`kalyx@f9ca441:docs/semantics.md:22` |
| C2 | 确定的文本显示与输出规则：结果行与错误行、条件单列、带操作数下标的 span 与因果帧 | 0.2，P0 | kalyx 目标全集的 P0 一行；[ADR-0038](../decisions/0038-kalyx-grammar-requests-and-output-lines.md) 的 D2、D3 |
| C3 | 近似值 | 0.3，A0 的 `approx`；保证等级是 RT-SHARED 的 Guarantee，随 X3 在 0.3；输出在有理端点包络与保证等级之外另带十进制近似的行尾字段（负责人 2026-12-14，OD-C38 A4） | kalyx 目标全集的 IF-03 一节与 0.3 一节 |
| C4 | 结构化输出 | 0.7，P1 | kalyx 目标全集的 IF-03 一节 |
| C5 | 结构化输入 | 0.7，P2 | 同上 |

截至 `kalyx@fb5f365`，C2 的规则已由 `kalyx/0.2/F00/T01` 定下（ADR-0038，写进 kalyx `docs/architecture.md` 的 Requests and results 一节），由 `kalyx/0.2/F00/T03` 实现并写进 `docs/semantics.md` 的 Output lines 与 Value kinds 两节；kalyx 0.2 计划据此部分关闭 IF-03（见上文 kalyx 0.2 阶段计划中 F00 的“关闭的需求”）。

### kosmo 侧

| 编号 | 内容 | kosmo 的落点 | 出处 |
| --- | --- | --- | --- |
| K1 | 编辑结构：块与模板交替的树，与 kalyx 的表达式分开，不含 kalyx 的类型 | `kosmo/0.1/F01/T00`（`kosmo-math-model`）；二维在目标全集 0.3 的 E09 | [ADR-0043](../decisions/0043-kosmo-edit-structure-versions-jobs-events.md) 决策 1、2 |
| K2 | 光标与未完成输入：空位由解析推导，每个状态恰为完成、未完成、无效之一 | `kosmo/0.1/F01/T00` | ADR-0043 决策 3、4 |
| K3 | 转换：完成的编辑结构转成所锁 kalyx 版本文法的线性文本 | `kosmo/0.1/F01/T01`（`kosmo-math-kalyx`，唯一依赖 kalyx 的 crate）；kalyx 0.2、0.3 的写法在目标全集 0.3 的 E12；结构化输入在目标全集 0.7 的 E11 | [0.1 阶段计划](../../plans/kosmo-0.1.md) 的 `kosmo/0.1/F01/T01` 一行 |
| K4 | 区间映射：kalyx 错误行的 span 映射回编辑结构中的位置；span 为 `-` 时映射到整行 | `kosmo/0.1/F01/T01` D3 | 同上 |
| K5 | 结果显示与读回：由输出行建立显示模型；值的显示文本读回编辑结构 | `kosmo/0.1/F02/T00`（精确显示）；读回在 `kosmo/0.1/F01/T01` D4；近似显示在目标全集 0.3 的 Y07 | 0.1 阶段计划的 `kosmo/0.1/F02/T00` 与 `kosmo/0.1/F01/T01` 两行 |

## 交换规则

### kalyx 0.1 一节

下列六条都自 kalyx 0.1 起成立。

| 编号 | 规则 | kosmo 一侧 | kalyx 一侧 | 出处 |
| --- | --- | --- | --- | --- |
| R1 | 只转换完成的输入 | 未完成与无效的结构不产生文本、不提交作业，只返回空位或无效的位置；`□` 只在界面上出现，从不送给 kalyx | — | ADR-0043 决策 4；`kosmo@147918b:docs/architecture.md:99-117`；0.1 阶段计划的 `kosmo/0.1/F01/T01` 一行（D2） |
| R2 | 只经输出行读取结果 | 提交方只经输出行得到结果，由显示模型解析；kalyx 的项与 `Outcome` 只留在 `kosmo-math-kalyx` 的 kalyx runner 所在的作业线程上，runner 由 `Outcome` 取结果种类与错误类别；不用 kalyx 的调试显示 | 输出行是库唯一的输出格式；错误消息一栏的措辞不属接口，程序读其余各栏 | `kalyx@f9ca441:docs/semantics.md:246`、`:307-310`；ADR-0043 决策 15、16；[kosmo 交付计划](../../plans/kosmo.md#跨项目关系)；0.1 阶段计划的组织原则“只读输出行” |
| R3 | 文法扩展只增不改 | 所锁版本接受的文本，在以后的 kalyx 版本中读法不变；所锁版本报错的写法（调用写法、保留名，见 R4）以后可能得到值或另一种错误，kosmo 升级所锁版本时随新的一节重判 | 单一文法：扩展只给原先被拒绝的输入加产生式，已接受的输入的含义与规范形都不变 | `kalyx@f9ca441:docs/semantics.md:22-32`；kalyx 目标全集的“文法与分派表”一条 |
| R4 | 按所锁版本的文法转换 | 只生成所锁版本文法中的写法：不生成并置，也不生成数字紧接名字的写法（如 `2x`；kosmo 判为并置，kalyx 读作一个不合法的数字字面量，以后也不读作乘积），不生成一元正号与 ASCII 以外的记号；`.5`、`1.` 规范化为 `0.5`、`1`。调用写法与保留名例外，照原样交给 kalyx，由它报 `Unsupported` | 0.1.0 的文法，以及它不含的写法 | `kalyx@f9ca441:docs/semantics.md:39`、`:97-99`、`:126-147`；ADR-0043 决策 1、4；0.1 阶段计划的 `kosmo/0.1/F01/T01` 一行 |
| R5 | span 是线性文本的字节半开区间 | 把 span 映射回编辑结构中的位置（K4）；空区间对应子项之间的一个位置 | `start..end`，是对请求输入文本的字节偏移，可以为空区间（`start` 等于 `end`）；没有 span 时写 `-` | `kalyx@f9ca441:docs/semantics.md:99`、`:286`；ADR-0043 决策 2、3 |
| R6 | 版本由请求回显 | 回显的三种版本先与请求核对，不符且未进入 `cancel_requested` 的终于 failed；结果是不是当前结果，由三种版本与所属提交共同判定 | 输出行第 2–4 字段回显请求的输入版本、上下文版本与设置版本 | `kalyx@f9ca441:docs/semantics.md:263-264`；ADR-0043 决策 8、16 |

说明：

- **R5 在 kalyx 0.2 起的变化**：0.2 的 span 相对最内层帧所指操作数的文本（`kalyx@fb5f365:docs/semantics.md:313`；ADR-0038 的 D2 中“span 的基准”一条）。没有位置，或位置是输入（操作数 0）时，span 仍相对请求的输入，所以 `error` 行的 span 与 0.1 同义，只有 `error-at` 行要另作映射（`:324-327`）。随 kalyx 0.2 一节写入。
- **读回**：kalyx 0.1.0 中每个值的显示文本都是 kalyx 0.1.0 输入文法的输入，读回得到同一个项（`kalyx@f9ca441:docs/semantics.md:195`）。读回与其他输入一样受请求的限额约束，接近限额的项只能在更大的限额下读回（`:215-228`）。

## 显示需求

下表是 kosmo 的呈现树与结果视图对 kalyx 输出的需求。它们只是需求，不改 kalyx 的计划，也不作 kalyx 任何任务的判据。

- kalyx 的兼容契约只含答案、结果状态与错误种类。依赖显示字节的需求只对所锁的 kalyx 版本成立（kalyx 会话 2026-11-09 的 [答复](../../progress/history/kosmo/2026-11-09-kalyx-reply.md)）。
- “现状”一栏写 2026-11-09 的答复，以及截至 `kalyx@fb5f365` 的情形；N5、N6 两行另写 kalyx 0.3 实例化（[ADR-0096](../decisions/0096-kalyx-0.3-instantiation.md)）时的处置（决策号见各行）。

| 编号 | 需求 | kalyx 版本与代码 | 现状 | kosmo 的消费者 |
| --- | --- | --- | --- | --- |
| N1 | 每个值种类的显示文本可解析：要么输入文法能读回，要么有写进语义文档的显示文法；值种类表注明是哪一种 | 0.2，P0 | 已接受。值种类表每行在两种读法中选一种，显示文法写在 `docs/semantics.md` 或组件契约中，由该行指出（ADR-0038 的 D3 第 (1) 条；`kalyx@fb5f365:docs/semantics.md:439-440`） | 目标全集的 Y01、Y02 |
| N2 | 条件单列的格式可解析：条件作为单独的字段或可解析的列表，次序确定，不嵌在主体的文本中 | 0.2，P0 | 已接受。0.2 的 `answer` 行有单独的条件字段（`kalyx@fb5f365:docs/semantics.md:263`） | Y01、Y12 |
| N3 | 因果链与带操作数下标的 span 可解析：帧的格式写定 | 0.2，P0 | 已接受。0.2 的 `error-at` 行由因果帧写出位置（`kalyx@fb5f365:docs/semantics.md:349`） | Y01（经 E06） |
| N4 | 扩展只加不改：新的结果种类按名写出；已有种类的字段数不变；新信息以新的行种类或行尾的新字段出现 | 各版的 P0；0.1.0 的错误行已写“以后的种类按名写出”（`kalyx@f9ca441:docs/semantics.md:293-295`） | 已接受。0.2 的 `value`、`state`、`error` 三种行的字段与各栏写法同 0.1，错误消息的措辞除外（见 R2）；新信息放在新增的两种行（`kalyx@fb5f365:docs/semantics.md:270-271`；消息的例外见 ADR-0038 的 D2 中“哪种行”一条） | Y01 |
| N5 | 近似值的显示：十进制中点与半径，或写明精度的有理端点，带保证等级与数学状态 | 0.3，P0 与 A0 的 `approx` | 负责人 2026-12-14 定两样都给（OD-C38 A4）：输出行在写明精度的有理端点包络与保证等级之外，另带十进制近似的行尾字段；字段的规则（位数、舍入、可否读回、输出行的最大字节数，只用整数运算与有理端点算出）由 `kalyx/0.3/F00/T04` 定、经 krepi 会签，由 `kalyx/0.3/F02/T02` 实现（[kalyx 0.3 阶段计划](../../plans/kalyx-0.3.md#kalyx03f00-共用类型与决策)；[ADR-0096](../decisions/0096-kalyx-0.3-instantiation.md) 决策 14）。kosmo 已按 B33 提的非判据意见作该任务候选表的输入；IF-03 的 0.3 一节仍由目标全集 0.3 的 E16 在 `v0.3.0` 之后起草，不是 kalyx 0.3 任务的前提 | Y07 |
| N6 | 引擎版本可确定：作业结果能确定是哪个 kalyx 版本产生的 | 0.3 的 O-CLI（其缓存键规范含引擎版本的取法，由 `kalyx/0.3/F00/T05` 定，由 `kalyx/0.3/F05/T05` 实现） | kalyx 一侧由会话决策任务 `kalyx/0.3/F00/T05` 的 ADR 定引擎版本的取法（键中可同时带会话版本），结论告知 kosmo（[ADR-0096](../decisions/0096-kalyx-0.3-instantiation.md) 决策 11、20）；Job 协议怎样携带归 krepi | Y01 |
| N7 | 摘要：P1 的摘要以深度或项数为参数，标为不可往返 | 0.7，P1（摘要的出处是 CAS 域研究 `casxi-build@c0168637:docs/research/cas-target/p-interchange.md:51`） | 留到 kalyx 0.7 实例化 | Y09、Y12 |
| N8 | 函数的输出名：P1 的输出名槽登记后，与 kosmo 在 0.7 之前自维护的映射对照 | 0.7，P1 | 留到 kalyx 0.7 实例化 | Y02、Y12 |
