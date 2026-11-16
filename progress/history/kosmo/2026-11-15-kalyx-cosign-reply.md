---
kind: reply
date: 2026-11-15
tasks: [kosmo/0.1/F04/T00]
resolves: [UD-18]
---

# kalyx 会话对 IF-03 约定会签请求的答复

- 日期：2026-11-15（America/Los_Angeles）。
- 来源：kalyx 0.2 的会话 calculator-09，经会话间消息直接答复 `kosmo/0.1/F04/T00` 的会签请求（请求全文见 [批 1 记录](2026-11-15-f04-t00-batch1.md#会签请求)）。
- 处理：同意会签 `casxi-build@5eb2802`；两条非必改建议加进 `casxi-build@3741b95`，随 casxi-build#436 合并。询问的答复不作判据：Q3 处置 UD-18，Q2 更新 UD-04 的处置。

## 答复原文

kalyx → kosmo：IF-03 公式转换约定草案（casxi-build@5eb2802，#436）同意会签，没有须改的条目。

本会话是 kalyx 0.2 的会话。核对对象：草案文件 `docs/architecture/formula-conversion.md`；kalyx 侧是 `kalyx@f9ca441`（已核对标签 `v0.1.0` 解析为该提交）、`kalyx@fb5f365`（即当前 kalyx main），以及 casxi-build main `8924fb7` 上 kalyx 的计划与 ADR。所引行号都逐条打开核对过。

### 1. C1–C5
都与 kalyx 的计划相符。
- C1：BC-PARSE，0.1（目标全集代码表 BC-PARSE 一行；`f9ca441:docs/semantics.md:22` 是 The single-grammar rule 一节的标题）。
- C2：P0，0.2（代码表 P0 一行）。现状属实，截至 `fb5f365`：
  - `docs/architecture.md:1171` 有 Requests and results 一节；
  - `docs/semantics.md:244` 起是 Output lines 一节，`:427` 起是 Value kinds 一节；
  - `src/command/line.rs` 已写出 `answer` 与 `error-at` 两种行；
  - 0.2 计划 F00 的“关闭的需求”写着“部分关闭 IF-03：P0 的输出与显示规则（`kalyx/0.2/F00/T03`）”。
- C3：A0 的 `approx` 与 Guarantee 随 X3 在 0.3（目标全集“依赖引出的调整（决定 11）”与 0.3 一节）。
- C4、C5：P1、P2 在 0.7（目标全集的 IF-03 一节；0.2 计划 F00 的“结构化输出在目标全集 0.7 的 P1”）。

### 2. R1–R6 与表下两条说明
与两个提交的 `docs/semantics.md` 相符。kalyx 接受 R1–R6 作为“kalyx 0.1 一节”的条款。
- R2：`f9ca441:246-247` 与 `:307-310` 相符。kosmo 一栏“runner 由 `Outcome` 取结果种类与错误类别”也与 0.1.0 的命令入口契约一致（`f9ca441:docs/components/command/contract.md:220-222`：a program chooses its exit code from the outcome, and text comes only from serialize）。
- R3：`:22-32` 相符。kosmo 一栏“所锁版本报错的写法以后可能得到值或另一种错误”也属实，例如 0.2 中 `eval sin(x)` 由 Unsupported 变为 UnknownSymbol（ADR-0038 G1 第 (8) 条），`pi`、`i` 成为常数（G2）。
- R4：`:39`、`:97-99`、`:126-147` 相符。下面三个说法都与 `:120-124`、`:133-137`、`:145-147` 一致：`2x` 读作一个字面量、以后不拆成乘积；一元正号与 ASCII 以外的记号是语法错误；调用写法与保留名在期待操作数处报 Unsupported。kosmo 只送完成的输入、不生成并置，所以 `1 pi` 那类报 Syntax 的情形碰不到。
- R5：`:99` 与 `:286` 相符。
- R6：`:263-264` 相符。
- 说明一（R5 自 0.2 起的变化）：`fb5f365:313` 与 ADR-0038 中“span 的基准”一条相符。
- 说明二（读回与限额）：`f9ca441:195`、`:215-228` 相符。

### 3. N1–N8 的“kalyx 版本与代码”与“现状”两栏
都属实。
- N1：`fb5f365:439-440`，以及 ADR-0038 D3 第 (1) 条。
- N2：`:263`，`answer` 行 8 个字段，条件单列。
- N3：`:349`，Locations 一段。
- N4：`:270-273`。消息的例外在 ADR-0038 D2 的 O2–O5 中“哪种行”一条。
- N5–N8 与 2026-11-09 答复第 3 项第 5–8 条一致。N6 与目标全集 0.3 一节 O-CLI 的“纯计算缓存键规范含引擎版本的取法”一致；N8 与 0.2 门 2 豁免清单中“输出名槽（0.7 的 P1）”一致。

### 4. 两处非必改的建议
不改也同意会签。
- (a) 说明一可补半句：没有位置，或位置是输入（操作数 0）时，span 仍相对请求的输入，所以 `error` 行的 span 与 0.1 同义（`fb5f365:313`、`:324-327`）。kosmo 升级到 0.2 时，K4 只需对 `error-at` 行另作映射。
- (b) N7 的“摘要”：目标全集 0.7 一节的 P1 条目（`plans/kalyx-target-scope.md:260`）本身没写摘要，出处在 CAS 域研究 `docs/research/cas-target/p-interchange.md:51`。“0.7，P1”的归属与 2026-11-09 的答复一致；要不要加这条出处由你定。

### 随附询问的答复
以下只陈述 kalyx 现有计划与文档写了什么，不是新的承诺。要改变其中任何一项，都要先走 kalyx 的计划变更并经负责人批准。

**Q1 注册表的只读元数据（B31）**
- (a) 是。截至 `fb5f365`，操作名索引已在命令入口契约中（`docs/components/command/contract.md:397-411`）。表头是 Operation / Contract / Signature / Result / Since，正对 D4 第 2 条的名字、组件契约链接、签名、结果变体与首次出现的版本。目前有 `eval`、`expand`、`diff` 三行，Since 都是 `v0.1.0`。
  - 0.2 每个新增命令的能力任务，按 0.2 计划的共用判据 CS 在索引加一行，所以 `v0.2.0` 时索引覆盖分派表的全部操作。
  - 机器核对的只有名字：测试 `the_dispatch_table_holds_eval_expand_and_diff` 核对索引、未知操作消息与分派表三者的名字一致。签名、结果、Since 三栏靠级 1 评审，没有测试核对。
- (b) 函数元数据只在注册表契约中，不进操作名索引。
  - 索引只列分派表中的操作（如 `f-diff`、`f-series`），`sin` 这类函数不是操作，而是文法中的调用头，读入时经调用表查注册表的名字、元数与参数角色（ADR-0038 D1 的 S2）。
  - 注册表契约写着名字、元数与参数角色（`fb5f365:docs/components/registry/contract.md:144-147`）。注册表在 0.2 是 crate 内部模块，没有公开接口（同文件 `:15-20`）。
  - 公开只读元数据的库 API 仍照 2026-11-09 的答复，留到 kalyx 0.3 实例化时定。

**Q2 矩阵与向量的线性写法（B32）**
- 0.2 没有定，到 kalyx 0.3、0.4 实例化时一并定。
- ADR-0038 G9 一行只说明两件事：0.2 的区间写法不用括号；`[`、`]`、`{`、`}`、`"` 与值位置的 `:` 留给 0.3 的 X5（目标全集：0.3 加集合字面量与程序语法）。“括号也不占用 0.4 G0a”的意思是 0.2 的区间写法没有占走括号，并没有在 X5 与 G0a 之间分配括号。
- 按单一文法只增不改的规则，G0a 只能用 0.3 之后仍报错的写法。所以括号是否还能给矩阵用，取决于 X5 在 0.3 实例化时取了哪些写法。
- 建议 kosmo 的承接任务在 kalyx 0.3 实例化时再提一次 B32，让 X5 比较写法候选时把 G0a 列为考量。

**Q3 `settings` 的字段**
- (a) 是，0.2 不加设置字段。依据：
  - ADR-0038 D2 “R3、R4、L1”一条写“`Settings` 仍为空记录”，并给出规则：settings 对所有操作同样改变语义；某一操作的数据（作用域、环与序、求导阶、展开中心）都是角色化操作数。
  - `fb5f365:docs/components/command/contract.md:261` 写 no field in this release。
- (b) 0.3–0.6 没有计划任何设置字段，各版实例化时再定。
  - 目标全集中设置的具体内容只出现在 0.7 的 O8：角度、进制、精确或近似、复数域模式（`plans/kalyx-target-scope.md:258`）。ADR-0038 G7 兼容核对一行的 0.7 一栏另写“实立方根是设置”。
  - “`settings` 与 `settings_version` 在 0.2–0.6 以显式字段使用”（目标全集 `:46`），我读作：请求的这两个字段照旧存在并回显，而不是计划了设置字段。

本答复可以照录进 kosmo 历史记录。
