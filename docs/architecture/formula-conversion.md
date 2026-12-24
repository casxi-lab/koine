---
kind: architecture
projects: [kalyx, kosmo]
---

# IF-03 公式转换约定

本页是 [接口清单](interfaces.md) 中 IF-03 的约定，参与方是 kosmo（ui）与 kalyx（cas）。它覆盖四件事：编辑结构到 kalyx 输入文本的转换，结果的读取与显示，光标与未完成输入，精确与近似显示。

两方的规则各写在自己的仓库：kosmo 一侧在 kosmo 的 `docs/architecture.md`，逐条的对照表与测试名在 kosmo 的 `docs/features/math/formula-conversion.md`；kalyx 一侧在 kalyx 的 `docs/semantics.md` 与命令入口契约 `docs/components/command/contract.md`。本页只写分界、交换规则与 kosmo 对 kalyx 输出的需求。CAS 侧的内容引用按提交钉住的 kalyx 文档，以及 koine 中 kalyx 的计划与 ADR，只写对接所需的要点。

- **约束力**：只有 [交换规则](#交换规则) R1–R18 是约束两方的条款。[落点](#落点) 是两方承接各部分的索引，[显示需求](#显示需求) 不约束两方。
  - R1–R6 构成“kalyx 0.1 一节”，对 kosmo 0.1 与 0.2 所锁的 crates.io 上的 `kalyx 0.1.0`（`kalyx@v0.1.0`，即 `kalyx@f9ca441`）成立。
  - R7–R18 构成“kalyx 0.2 一节”，对锁定 crates.io 上的 `kalyx 0.2.0`（`kalyx@v0.2.0`，即 `kalyx@6678fef`）的 kosmo 成立；R1–R6 在它之下哪些照旧、哪些改了，写在该节开头。
- **分节与修订**：
  - 交换规则按 kalyx 版本分节，每节写明适用的版本：0.1 一节的各条自 kalyx 0.1 起成立；0.2 一节只对 0.2.0 成立，开头写明 R1–R6 在它之下照旧还是改了。
  - kosmo 升级所锁的 kalyx 版本时，由承接的任务加节或修订：0.2 一节由 `kosmo/0.3/F01/T03` 加，0.3 一节由 `kosmo/0.3/F07/T03` 加（两节都是 [kosmo 目标全集](../../plans/kosmo-target-scope.md) 0.3 的 E16），0.7 一节随目标全集 0.7 的 E16。下文的 E、Y 代码都是 kosmo 目标全集的代码。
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

截至 `kalyx@fb5f365`，C2 的规则已由 `kalyx/0.2/F00/T01` 定下（ADR-0038，写进 kalyx `docs/architecture.md` 的 Requests and results 一节），由 `kalyx/0.2/F00/T03` 实现并写进 `docs/semantics.md` 的 Output lines 与 Value kinds 两节；kalyx 0.2 计划据此部分关闭 IF-03（见上文 kalyx 0.2 阶段计划中 F00 的“关闭的需求”）。C2 已随 `kalyx 0.2.0`（`kalyx@6678fef`）发布。

### kosmo 侧

| 编号 | 内容 | kosmo 的落点 | 出处 |
| --- | --- | --- | --- |
| K1 | 编辑结构：块与模板交替的树，与 kalyx 的表达式分开，不含 kalyx 的类型 | `kosmo/0.1/F01/T00`（`kosmo-math-model`）；二维模板中，分式与上标由 `kosmo/0.3/F03/T00` 交付，另外四种由 `kosmo/0.3/F03/T02` 交付 | [ADR-0043](../decisions/0043-kosmo-edit-structure-versions-jobs-events.md) 决策 1、2；[0.3 阶段计划](../../plans/kosmo-0.3.md) 的这两行 |
| K2 | 光标与未完成输入：块内的空位由解析推导，模板的空槽位是显式空位；每个状态恰为完成、未完成、无效之一 | `kosmo/0.1/F01/T00`；调用的参数、比较、条件与绑定由 `kosmo/0.3/F01/T01` 交付（R8、R9） | ADR-0043 决策 3、4；0.3 阶段计划的 `kosmo/0.3/F01/T01` 一行 |
| K3 | 转换：完成的编辑结构转成所锁 kalyx 版本文法的线性文本 | `kosmo/0.1/F01/T01`（`kosmo-math-kalyx`，唯一直接依赖 kalyx 的 crate）；kalyx 0.2 的写法由 `kosmo/0.3/F01/T01` 交付，模板的线性文本由 `kosmo/0.3/F03/T00` 与 `kosmo/0.3/F03/T02` 交付（R16），kalyx 0.3 的写法由 `kosmo/0.3/F07/T00` 交付，其中赋值与函数定义由 `kosmo/0.3/F07/T02` 交付；结构化输入在目标全集 0.7 的 E11 | [0.1 阶段计划](../../plans/kosmo-0.1.md) 的 `kosmo/0.1/F01/T01` 一行；0.3 阶段计划的所列各行 |
| K4 | 区间映射：kalyx 错误行的 span 映射回编辑结构中的位置；span 为 `-` 时映射到整行 | `kosmo/0.1/F01/T01` D3；操作数中的错误由 `kosmo/0.3/F01/T01` D3 交付（R11） | 0.1 与 0.3 阶段计划的这两行 |
| K5 | 结果显示与读回：由输出行建立显示模型；值的显示文本读回编辑结构 | `kosmo/0.1/F02/T00`（精确显示）；读回在 `kosmo/0.1/F01/T01` D4；kalyx 0.2 的五种行、条件与假设、五个新错误种类与 23 种值由 `kosmo/0.3/F01/T02` 交付（R12–R15），按种类读回由 `kosmo/0.3/F01/T01` D4 交付（R15）；近似显示在目标全集 0.3 的 Y07 | 0.1 阶段计划的 `kosmo/0.1/F02/T00` 与 `kosmo/0.1/F01/T01` 两行；0.3 阶段计划的 `kosmo/0.3/F01/T01` 与 `kosmo/0.3/F01/T02` 两行 |

## 交换规则

### kalyx 0.1 一节

下列六条都自 kalyx 0.1 起成立。

| 编号 | 规则 | kosmo 一侧 | kalyx 一侧 | 出处 |
| --- | --- | --- | --- | --- |
| R1 | 只转换完成的输入 | 未完成与无效的结构不产生文本、不提交作业，只返回空位或无效的位置；`□` 只在界面上出现，从不送给 kalyx | — | ADR-0043 决策 4；`kosmo@147918b:docs/architecture.md:99-117`；0.1 阶段计划的 `kosmo/0.1/F01/T01` 一行（D2） |
| R2 | 只经输出行读取结果 | 提交方只经输出行得到结果，由显示模型解析；kalyx 的项与 `Outcome` 只留在 `kosmo-math-kalyx` 的 kalyx runner 所在的作业线程上，runner 由 `Outcome` 取结果种类与错误类别；不用 kalyx 的调试显示 | 输出行是库唯一的输出格式；错误消息一栏的措辞不属接口，程序读其余各栏 | `kalyx@f9ca441:docs/semantics.md:246`、`:307-310`；ADR-0043 决策 15、16；[kosmo 交付计划](../../plans/kosmo.md#跨项目关系)；0.1 阶段计划的组织原则“只读输出行” |
| R3 | 文法扩展只增不改 | 所锁版本接受的文本，在以后的 kalyx 版本中读法不变；所锁版本报错的写法（调用写法、保留名，见 R4）以后可能得到值或另一种错误，kosmo 升级所锁版本时随新的一节重判 | 单一文法：扩展只给原先被拒绝的输入加产生式，已接受的输入的含义与规范形都不变 | `kalyx@f9ca441:docs/semantics.md:22-32`；kalyx 目标全集的“文法与分派表”一条 |
| R4 | 按所锁版本的文法转换 | 只生成所锁版本文法中的写法：不生成并置，也不生成数字紧接名字的写法（如 `2x`；kosmo 判为并置，kalyx 读作一个不合法的数字字面量，以后也不读作乘积），不生成一元正号与 ASCII 以外的记号；`.5`、`1.` 规范化为 `0.5`、`1`。调用写法与保留名例外，照原样交给 kalyx，由它报 `Unsupported`（自 kalyx 0.2 一节起改照 R8，见下面的说明） | 0.1.0 的文法，以及它不含的写法 | `kalyx@f9ca441:docs/semantics.md:39`、`:97-99`、`:126-147`；ADR-0043 决策 1、4；0.1 阶段计划的 `kosmo/0.1/F01/T01` 一行 |
| R5 | span 是线性文本的字节半开区间 | 把 span 映射回编辑结构中的位置（K4）；空区间对应子项之间的一个位置 | `start..end`，是对请求输入文本的字节偏移，可以为空区间（`start` 等于 `end`）；没有 span 时写 `-` | `kalyx@f9ca441:docs/semantics.md:99`、`:286`；ADR-0043 决策 2、3 |
| R6 | 版本由请求回显 | 回显的三种版本先与请求核对，不符且未进入 `cancel_requested` 的终于 failed；结果是不是当前结果，由三种版本与所属提交共同判定 | 输出行第 2–4 字段回显请求的输入版本、上下文版本与设置版本 | `kalyx@f9ca441:docs/semantics.md:263-264`；ADR-0043 决策 8、16 |

说明：

- **R4 的例外在 kalyx 0.2 起的变化**：调用写法进了 0.2.0 的文法。kosmo 认识的调用头，参数写对的照常转换，写错的由 kosmo 当场指出、不提交；不认识的调用头仍照原样交给 kalyx，由它报 `Syntax`，不再是 `Unsupported`。`pi`、`i` 成为常量，`undefined` 求值时报 `OutsideDomain`；保留名写在求导变量或 `substitute` 的绑定名处，仍报 `Unsupported`。规则见 [R8](#r8-调用与保留名)。
- **R5 在 kalyx 0.2 起的变化**：0.2 的 span 相对最内层帧所指操作数的文本（`kalyx@6678fef:docs/semantics.md:504`；ADR-0038 的 D2 中“span 的基准”一条）。没有位置，或位置是输入（操作数 0）而没有嵌套帧时，span 仍相对请求的输入，所以 `error` 行的 span 与 0.1 同义，只有 `error-at` 行要另作映射（`:560-561`），规则见 [R11](#r11-位置的基准)。
- **读回**：kalyx 0.1.0 中每个值的显示文本都是 kalyx 0.1.0 输入文法的输入，读回得到同一个项（`kalyx@f9ca441:docs/semantics.md:195`）。读回与其他输入一样受请求的限额约束，接近限额的项只能在更大的限额下读回（`:215-228`）。kalyx 0.2 起按值的种类读回，见 [R15](#r15-按值种类读回)。

### kalyx 0.2 一节

下列十二条对锁定 crates.io 上的 `kalyx 0.2.0`（`kalyx@v0.2.0`，即 `kalyx@6678fef`）的 kosmo 成立。kosmo 自 `kosmo@7143702` 起锁 0.2.0；kosmo 一侧各条以 `kosmo@3150bf0b` 已经交付的为准，自那时起成立，还没有交付的写明由哪个任务交付。每条先写两方共同的规则，再写两侧各自的规则与出处。

“kalyx 一侧”写的是 0.2.0 的文档与行为，不限制 kalyx 以后的版本。所引文字自己讲到以后版本的除外，以那里的原文为准，如 R7 的文法只增不改、R12 的已有栏不改。R17 提到 `kalyx/0.3/F05/T03`，只指出待补的文字由谁写，不是它的判据。`CD-`、`UD-` 开头的编号是 kalyx 与 kosmo 的发现，见 `ledger` 分支上两个项目 0.3 快照的 `findings.tsv`。

R1–R6 在 kalyx 0.2 之下：

- R1、R3、R6 照旧。R1 对请求中的每一段公式文本各成立一次，R6 的源版本取输入那一段的（R10）；R3 说的是读法与规范形，不含限额造成的变化（R17）。
- R2 照旧，补三点（R12）：另有 `answer` 与 `error-at` 两种行；留在作业线程上的不只是项，是 23 种值；写输出行失败时，错误类别取自 `serialize` 的错误，不取自 `Outcome`。
- R4 中“只生成所锁版本文法中的写法”照旧，它的例外由 R8 代替，0.2.0 新增的写法见 R9。
- R5 对 `error` 行照旧，`error-at` 行由 R11 规定。

“公开对照表”指 `kosmo@3150bf0b:docs/features/math/formula-conversion.md` 中的五张表：“What a line can say to kalyx” 一张，“What a result shows” 四张。下表写出每条规则对应的行；核对那一行的测试写在它的末栏；规则中其余内容的测试，见同一页的 Requirements 一节与各功能页，本页不重复。R16、R18 两行还没有测试名，由下表所列的任务补上。R12–R15 各有一张表，与后四张逐行对应。

| 编号 | 题目 | 公开对照表的行 | 与 0.1 一节的关系 | kosmo 的交付 |
| --- | --- | --- | --- | --- |
| R7 | 适用版本 | Applicable version | 承接 R3、R4 中的“所锁版本” | 已交付 |
| R8 | 调用与保留名 | Calls and reserved names | 代替 R4 的例外 | 已交付 |
| R9 | 生成的写法 | Generated writing | 推广 R4 | 已交付 |
| R10 | 操作数表与起始符号 | Operand table and start symbols | 把 R1、R4 推广到每个操作数 | 已交付 |
| R11 | 位置的基准 | Base of positions | R5 只管 `error` 行，本条加 `error-at` 行 | 已交付 |
| R12 | 五种行 | Output lines（整张表） | R2 照旧，加两种行 | 已交付 |
| R13 | 条件与假设单列 | Display items（整张表） | 新增 | 已交付 |
| R14 | 五个新错误种类 | Error kinds with an explanation（整张表） | 新增 | 已交付 |
| R15 | 按值种类读回 | Reading back by kind of value；Value kinds（整张表） | 推广 0.1 一节的“读回”说明 | 已交付 |
| R16 | 模板的线性目标 | Linear targets of templates | 新增 | 由 `kosmo/0.3/F03/T00`、`kosmo/0.3/F03/T02` 交付 |
| R17 | 限额 | Limits | 新增；写明 R3 不管限额 | 已交付 |
| R18 | 静态函数与操作表 | Static tables of functions and operations | 新增 | 由 `kosmo/0.3/F04/T00` 交付 |

#### R7 适用版本

- **规则**：本节只对 kalyx 0.2.0 成立。kosmo 换到下一版 kalyx 时逐条重核，随新的一节写出不同。0.2.0 的文法拒绝而 kosmo 照样提交的写法有两种：不认识的调用头，写在变量位置的保留名（R8）；它们以后可能得到值或另一种错误，那时重判。kalyx 以后给已有的调用头加参数形式时，kosmo 也要到换版、重核头表之后才提交新的形式。
- **kosmo 一侧**：`framework` 工作区精确锁定 `=0.2.0`，`framework` 与 `desktop` 两份锁文件锁的是 crates.io 上同一个包；只有 `kosmo-math-kalyx` 直接依赖 kalyx（`kosmo@3150bf0b:framework/Cargo.toml:33`；`kosmo@3150bf0b:docs/architecture.md:1930-1932`）。换锁定版本时，头表（R8）没有重核，或旧语料的输出有未登记的变化，测试都不通过。
- **kalyx 一侧**：早先版本接受的输入，以后每个版本读法相同；扩展只给原先拒绝的输入加产生式（`kalyx@6678fef:docs/semantics.md:40-49`）。0.2.0 的契约中有没更新的旧文字，如命令入口契约的 Status、Scope 两段与第 4 步中“三种操作”一句（`kalyx@6678fef:docs/components/command/contract.md:177-182`、`:186-214`、`:365-367`），读时以操作索引、`docs/semantics.md`、各组件契约与源码为准。这三处登记在 CD-120、CD-141，在 `kalyx@6259a6eab` 中已经改好，0.2.0 的文字不再改；别处的同类文字登记在 CD-105、CD-179、CD-190。

#### R8 调用与保留名

- **规则**：kosmo 认识的调用头，参数写错时由 kosmo 当场指出、不提交。kosmo 不认识的调用头照原样提交，由 kalyx 在名字处报错。保留名 `pi`、`i`、`undefined` 照原样提交，由 kalyx 判。
- **kosmo 一侧**：
  - 认识的头是一张随所锁版本核对的头表：值的位置有 `sin`、`cos`、`tan`、`asin`、`acos`、`atan`、`exp`、`log`、`sqrt`、`abs`、`rootn`、`root`、`croot`、`piecewise`、`derivative`、`substitute`，条件的位置有 `not`、`and`、`or`、`defined` 与九个 `is_` 开头的性质（`kosmo@3150bf0b:docs/features/math/one-line-editing.md:187-201`）。
  - 参数不够、该写条件的位置只写了一个值、该写绑定的位置只写了名字，是未完成；参数多了、比较或条件头的调用写在值的位置、求导变量或绑定的左边写了单个名字以外的东西、`=` 写错位置、同一次 `substitute` 里重名，都是无效。两种都不提交（[ADR-0043](../decisions/0043-kosmo-edit-structure-versions-jobs-events.md) 决策 4，照该页页首 2026-12-23 的注记读，OD-U156；`kosmo@3150bf0b:docs/features/math/one-line-editing.md:241-280`）。
  - 终端当场写出种类与位置。计算器在未完成的行里画出空位；无效的行现在只写不能求值的原因（`kosmo@3150bf0b:docs/features/desktop/calculator.md:227-229`、`:402`），在式子上标出无效的位置由 `kosmo/0.3/F03/T02` 交付。
  - 不在表中的头，只要至少有一个参数、各参数都是完成的值，就算完成，单独写在条件的位置时也一样。所以拼错的性质（如 `is_even(x)`）也照样提交，由 kalyx 在名字处报错。保留名作调用头也按这一条处理。
  - kosmo 不另设保留名清单，保留名在各处都当普通名字照写（`kosmo@3150bf0b:docs/architecture.md:862-875`）。
- **kalyx 一侧**：
  - `pi`、`i` 是常量。`undefined` 没有值，求值时报 `OutsideDomain`，span 是这个名字（`kalyx@6678fef:docs/semantics.md:199-209`、`:344-350`；`kalyx@6678fef:docs/components/syntax/contract.md:306`）。
  - 不认识的调用头报 `Syntax`，span 只含名字，保留名作调用头也一样（`kalyx@6678fef:docs/semantics.md:206-207`、`:222-223`）。已知的头，各参数都读得通而个数不对时，span 是整个调用；末尾的逗号标在右括号处（`:223-225`）。这两种 kosmo 不会提交。
  - 保留名写在求导变量或 `substitute` 的绑定名处，报 `Unsupported`，span 是名字（`:203-206`）。写在操作数 `binding` 的左边，报 `InvalidBinding`，span 也是名字（`kalyx@6678fef:docs/components/functions/contract.md:953-970`）。写在请求的变量字段，操作又读变量的，报 `Unsupported`，没有 span（`:981-984`；`kalyx@6678fef:docs/semantics.md:521-525`）。
  - `piecewise` 的条件在建项时化为 `true` 或 `false` 的，不建没有选中的一支，所以那一支写 `undefined` 不报错（`kalyx@6678fef:docs/semantics.md:322-329`）。建项时能使条件化为 `true` 或 `false` 的，只有 `not`、`and`、`or` 对这两个值的归约；比较、`is_` 开头的性质与 `defined` 都不化，所以 `1 < 2` 也算没有定下来，`eval` 的 `piecewise(1 < 2, 1, undefined)` 报 `OutsideDomain`（用 crates.io 上 0.2.0 的程序实跑，2026-12-23）。
  - 条件没有定下来时，`eval` 一类的操作照样求 `undefined` 的值，报 `OutsideDomain`。函数值操作（kosmo 提交的只有 `fexpr`）在恰有一支整支是 `undefined`（可以带括号）时取另一支，并把条件并入结果的条件；前一支是 `undefined` 时，并入的是条件的否定（`kalyx@6678fef:docs/components/functions/contract.md:178-187`）。
  - 函数值操作遇到下面三种，仍报 `OutsideDomain`（`:178-187`、`:215-218`；`kalyx@6678fef:src/functions/build.rs:842-847`、`:862-867`）：
    1. 条件没有定下来，同一个 `piecewise` 的两支都是 `undefined`，span 是整个 `piecewise`。
    2. 被求值的 `undefined` 不是条件没有定下来的 `piecewise` 的整支，span 是这个名字，如 `1 + undefined`；条件已经定下来、选中的一支是 `undefined` 的也算，如 `piecewise(true, undefined, 1)`（用 0.2.0 的程序实跑，2026-12-24）。
    3. 这样丢掉一支的 `piecewise` 写在 `derivative`（阶数至少 1）的式子、`substitute` 的目标、`defined` 的参数或 `root`、`croot` 的多项式之内，span 是整个这一调用。没有选中的一支里的不算；已化为 `false` 的 `and`、已化为 `true` 的 `or` 的参数里的也不算。
  - 0.2.0 的 `docs/semantics.md` 没有写函数值操作的这些规则，`kalyx@6259a6eab` 起已经补写（`kalyx@6259a6eab:docs/semantics.md:706-726`），行为没有变。

#### R9 生成的写法

- **规则**：除 R8 的两种例外（不认识的调用头、写在变量位置的保留名）以外，kosmo 只生成 kalyx 0.2.0 文法中的写法。
- **kosmo 一侧**：
  - 没有模板的一行（有模板的见 R16），生成的文本就是这一行的字符，空格也在内；只改数的两种写法，`.5` 写成 `0.5`，`1.` 写成 `1`。不增、不减、不换次序。
  - 多参数的调用、比较、条件与绑定都能写，各只在文法允许的位置才算完成：条件只在 `piecewise` 的第一个参数与 `not`、`and`、`or` 的参数中，绑定只在 `substitute` 从第二个起的参数中。操作数 `binding` 整个是一个绑定；从 `condition_input` 读的整段文本是一个条件，现在提交的操作还没有这样读的（R10）。
  - R4 的禁止项（并置、数字紧接名字、一元正号、ASCII 以外的记号）照旧。加括号的条件、比较链与末尾的逗号都不算完成，不转换。
  - 在条件的位置，开头的裸 `true`、`false`（后面不接左括号）与条件头的调用，各自就是整个条件，这个条件里后面再接任何记号都是无效，如 `true + 1`、`true == x`、`defined(x) + 1`；kosmo 不替用户改写成 `(true) == x`。在别处（值的位置、条件里不在开头的地方、求导变量与绑定的左边），裸的 `true`、`false` 是普通名字，所以公式行里的 `true + 1`、条件里的 `sin(x) > true` 都是完成的，照样提交。后面接左括号的 `true`、`false`，在值与条件的位置都是不认识的调用头（`kosmo@3150bf0b:docs/features/math/one-line-editing.md:205-207`、`:275`）。
  - `:` 还键入不了，所以锁 0.2.0 期间写不出假设，也不提交；它随 `kosmo/0.3/F07/T00` 换到 kalyx 0.3 之后交付，规则写在 0.3 一节。集合、数域与域元素的写法键入得出，但终端与计算器在锁 0.2.0 期间提交的操作都不从它们的起始符号读，带参数的写在值的位置只是不认识的调用（R8），没有参数的 `reals()` 与 `union()` 在那里缺操作数，是未完成。
- **kalyx 一侧**：0.2.0 的文法（`kalyx@6678fef:docs/semantics.md:62-123`）；比较不结合，没有一元正号，值与条件分开（`:141`、`:153-164`）；数的写法（`:178-191`）；文法不含的写法（`:246-268`）。

#### R10 操作数表与起始符号

- **规则**：除版本与设置以外，请求由操作名、变量、`input` 与一张有次序的操作数表组成。表的每一项是角色名与一段文本；第 k 项的序号是 k，`input` 的序号是 0。一段文本怎样读，由操作与角色决定：多数从文法的一个起始符号读，`property`、`variables`、`monomial_order` 与 `binding` 由 kalyx 的命令层自己读。
- **kosmo 一侧**：
  - 现在提交九种操作：`eval`、`simplify`、`fexpr`、`subs`、`expand`、`diff`、`at`、`roots`、`factor`，后五种读变量。`subs` 带至少一个 `binding`，`at` 带恰一个 `point`，其余没有操作数。`fexpr` 在 kalyx 中还能带假设（角色 `scope`），kosmo 在锁 0.2.0 期间不提交（R9）。
  - 判断一段文本是不是完成时，`input` 与操作数 `point` 照起始符号 `input` 读，操作数 `binding` 照起始符号 `binding_input` 读（`kosmo@3150bf0b:framework/math-kalyx/src/request_lines.rs:38-46`、`:181-194`）。
  - 每一段文本由自己的快照转换，各守 R1、R8、R9；有一段没有完成，整个请求不提交。请求的源版本取输入那一段的。
  - 表项照加入的次序交给 kalyx，不重排。操作收不收这些操作数、几个 `binding` 重不重名、绑定的左边是不是保留名，kosmo 的库都不查，由 kalyx 报（`kosmo@3150bf0b:docs/features/math/formula-conversion.md:174-178`）。终端的命令写法自己定了操作数的个数，个数不对时当场指出。
  - 性质名、区间宽度这两种操作数与从条件读的 `input`，随 `:ask`、`:refine`、`:ineq` 由 `kosmo/0.3/F02/T03` 交付。
- **kalyx 一侧**：
  - 请求的字段与序号（`kalyx@6678fef:docs/components/command/contract.md:237-261`）。操作索引共 65 行（`:446-512`），写明 `input` 与各角色是必需、可选还是可重复，以及怎样读。由命令层自己读的四种见 `:466-468`、`:474`（另见 CD-190），其中 `variables` 与 `monomial_order` 的读法只写在 `poly-ring` 一行，这一行不读 `input`。同名角色的读法可以随操作不同，如 `right`（`:452`、`:502`、`:507`）。
  - 不认识的角色报 `Unsupported`，不可重复的角色出现第二次报 `Syntax`，两者都没有 span，位置是那一项的序号。缺必需的角色报 `Syntax`，没有 span 也没有位置（`:355-365`）。
  - `subs` 的 `binding` 由命令层在第一个 `=` 处切开。限额以外，它接受的文本与 `binding_input` 相同，但错误的种类不同：左边或形状有错、绑定保留名、右边为空、重名都报 `InvalidBinding`，右边的其他错误保留自己的种类（`kalyx@6678fef:docs/components/functions/contract.md:953-970`；`kalyx@6678fef:src/command/bindings.rs:56-205`）。各个绑定同时生效，`x = y` 与 `y = x` 互换两个名字（`kalyx@6678fef:docs/components/functions/contract.md:655-660`）。

#### R11 位置的基准

- **规则**：有 span 时，span 是一段文本的字节半开区间。`error` 行的这段文本是 `input`；`error-at` 行的是位置栏最内层帧所指操作数的文本，没有嵌套帧时就是第一个序号所指的那一段。
- **kosmo 一侧**（`kosmo@3150bf0b:framework/math-kalyx/src/request_lines.rs:216-252`）：
  - `error` 行照 R5 映射到输入那一行。span 为 `-` 时标输入的整行。这样的错误也可能属于整个请求，或起因在别的操作数的值，如 `subs`、`at` 代入极点；输出行分不出这几种，kosmo 的显示也不加区分。
  - `error-at` 行的位置栏没有嵌套帧，或各嵌套帧的序号都是 0 时，第一个数 k 所指的文本就是出错的文本：span 映射到那一段提交时的快照，`-` 标那一段的整行。后一种靠的是 0.2.0 中带 span 的嵌套帧都原样读外层操作数的整段文本（见下面 kalyx 一侧），换版时照 R7 重判。
  - 有一个嵌套帧的序号不是 0 时，输出行没有说那是哪一段文本。kosmo 不标在任何一行上，位置与 span 原样显示。
  - k 超出操作数表、位置栏写法不合（没有嵌套帧的 `0` 也算，它该是 `error` 行），或 span 越出那段文本时，整行显示为内部错误。
- **kalyx 一侧**：
  - span 的基准，以及 span 为 `-` 的各种错误（`kalyx@6678fef:docs/semantics.md:504`、`:515-532`）；位置栏的文法，位置恰为 `0` 而没有嵌套帧时写 `error` 行（`:540-561`）。`at` 代入极点时，错误记在 `input` 上，没有 span（`kalyx@6678fef:docs/components/functions/contract.md:997-1000`）。
  - 嵌套至多一层，帧名只有 `ineq`、`algebraic-evaluation`、`complex-embedding`、`membership`（`kalyx@6678fef:docs/components/command/contract.md:771-787`）。只有 `ineq` 帧可能带 span，它的序号总是 0，所读的就是第一个数所指的整段文本；另三种从不带 span，因为帧是在各段文本读完之后才加的（`kalyx@6678fef:src/command/dispatch.rs:2052-2074`、`:1298-1303`、`:1804-1809`、`:1953-1959`；`kalyx@6678fef:docs/components/real-sets/contract.md:264-278`）。
  - kosmo 现在提交的九种操作都不进入嵌套计算，所以它们的 `error-at` 行只有单个序号。

#### R12 五种行

- **规则**：一个请求至多写一行。第一栏是行的种类，种类定下栏数：

  | 行 | 栏数 | 三种版本之后的各栏 |
  | --- | --- | --- |
  | `value` | 5 | 值的文本，种类是 `term` |
  | `state` | 5 | 数学状态的名字 |
  | `error` | 11 | 种类、span、限额四栏、消息 |
  | `answer` | 8 | 值的种类、文本、条件、假设 |
  | `error-at` | 12 | 同 `error` 行，末尾加位置 |

- **kosmo 一侧**：
  - 第一栏或值的种类认不出、栏数不符、某一栏写法不合、不是 UTF-8、行中回显的版本与请求不同，整行都显示为内部错误并写明原因，不丢掉，也不当作结果（`kosmo@3150bf0b:framework/math-kalyx/src/output.rs:74-164`）。`answer` 行的种类写 `term` 的也算，它该是 `value` 行。消息一栏不读；认不出的错误种类，限额四栏也不读（R14）。错误种类与状态的名字不限于 0.2.0 已有的，只由 ASCII 字母与数字组成的都照名字显示（R14）。
  - 值或状态的行在限额内写不下，请求没有输出行；作业没有中途停止时，终于 `failed`。错误的行写失败（如写不下、到了期限或被取消），kosmo 照 kalyx 规定的步骤把同一个错误再写一次，不重算，仍失败才没有输出行（`kosmo@3150bf0b:framework/math-kalyx/src/runner.rs:199-247`）。
  - 作业被取消时，终于 `cancelled`，一行也不交付，再写成的错误行也在内（`kosmo@3150bf0b:docs/features/framework/job-layer.md:224-241`）。
  - 结果种类与三种回显的版本取自 `Outcome`；错误类别也取自它，写输出行失败时改取 `serialize` 的错误。`Outcome` 回显的版本与请求不同的，照 R6 作业终于 `failed`，一行也不交付。
- **kalyx 一侧**：
  - 各行的栏与写法（`kalyx@6678fef:docs/semantics.md:437-457`、`:474-510`）。`Answer::Term` 写 `value` 行，其余 22 种值写 `answer` 行。
  - `value`、`state`、`error` 三种行的各栏同 0.1。新信息只以新的行种类或行尾的新栏出现，已发布的行种类不改已有的栏（`:454-457`），0.2.0 起也包括 `answer` 与 `error-at`。行尾加了栏，kosmo 会先把整行当作内部错误，所以换版本时要随 R7 重核。
  - 0.2.0 中只有 `factor` 与 `apart` 会以状态结束，状态是 `NotApplicable`（`:474-477`）；kosmo 只提交前一种。
  - 宿主怎样写行由命令入口契约规定：错误的行写失败时，在缺省限额、新的取消标志、没有期限的上下文中再写一次；值与状态的行不再写（`kalyx@6678fef:docs/components/command/contract.md:704-721`）。

#### R13 条件与假设单列

- **规则**：值的文本从不含它的条件部分与假设部分（哪些种类有，见 R15 的表），两者各是 `answer` 行的一栏。`relation` 没有条件部分，它的定义域与没有解出的条件写在值的文本里（`domain=`、`residual=`）。kosmo 显示或复制一个值时，不平凡的条件与假设跟值在一起：

  | 项 | `answer` 行的栏 | 不显示的取值 |
  | --- | --- | --- |
  | `condition` | 第 7 栏 | `-`、`true` |
  | `assumptions` | 第 8 栏 | `-` |

- **kosmo 一侧**：
  - 条件与假设在值之下各占一行，照 kalyx 的原文写。计算器的结果与历史、终端的输出与历史、复制出去的文字都带这两行（`kosmo@3150bf0b:docs/features/math/formula-conversion.md:190-196`；`kosmo@3150bf0b:docs/features/desktop/calculator.md:276-290`）。
  - 只按整栏的文字判断显示不显示，不看值的种类，也不作数学判断：`1 > 0` 这样恒真的条件照样显示。文字太长、要按字节数截断时，条件与假设各留下开头并写出全长，不会被值挤掉。
  - 计算器的结果视图不滚动（UD-188，由 `kosmo/0.3/F02/T04` 处理）：值折行之后比窗口高时，底下的条件与假设会被裁掉，这时复制出去的文字里仍有它们（`kosmo@3150bf0b:docs/features/desktop/calculator.md:554-558`），但连同它们超过 4,096 字节的不能复制（`:293-294`）。
  - 把旧结果放回公式行时只取值的文本，条件与假设留在原来的条目里（R15）。历史条目的放回命令由 `kosmo/0.3/F05/T01` 交付；现在可以复制再粘贴，带条件或假设的值粘贴不进公式行（`:287-290`）。
  - 锁 0.2.0 期间 kosmo 不提交 `scope`（R9），所以用户得到的结果中，假设一栏总是 `-`。
- **kalyx 一侧**：
  - 条件栏照条件的写法写，能由 `condition_input` 读回：有条件部分的种类，条件平凡时写 `true`；没有条件部分的写 `-`。假设栏照角色 `scope` 的写法写，没有时写 `-`（`kalyx@6678fef:docs/semantics.md:493-494`）。哪些种类有条件部分、假设部分，见 R15 的表。
  - 条件是 kalyx 记下的条件，不是完整的定义域。`function-value` 中，留在值里的负次幂不另记条件，所以 `fexpr` 的 `1/x` 条件是 `true`（`kalyx@6678fef:docs/components/functions/contract.md:237-241`）。别的种类各有自己的规则：`apart` 的 `1/x` 得 `partial-fractions`，条件是 `x != 0`（0.2.0 的程序实跑，2026-12-24）。
  - `value` 行没有条件栏，不等于值没有条件：`simplify` 的 `log(x) - log(x)` 得 `0`，`fexpr` 得 `0` 与条件 `x != 0`（`kalyx@6678fef:docs/components/functions/contract.md:161-166`；0.2.0 的程序实跑，2026-12-23）。

#### R14 五个新错误种类

- **规则**：kalyx 0.2 的错误种类是 0.1.0 的十种再加五种。以后新增的种类按名写出，kosmo 照名字显示：

  | 种类 | 含义 |
  | --- | --- |
  | `OutsideDomain` | 参数在操作的定义域之外 |
  | `VariableMismatch` | 应属同一父结构的值属于不同的父结构 |
  | `InvalidInterval` | 区间的端点颠倒、细化的宽度不为正，或要一个区间的地方给了几个不相连的 |
  | `ContradictoryAssumptions` | 同一符号的事实互相矛盾，或两份假设对它的说法互相矛盾 |
  | `InvalidBinding` | 代入的绑定写错或重复 |

- **kosmo 一侧**：
  - 五种各有自己的说明文字，英文与德文各一份。计算器的结果在错误之下用界面语言写这一句；终端与历史条目只写种类名（`kosmo@3150bf0b:docs/features/math/formula-conversion.md:278-290`）。
  - 0.2.0 的十五种中，除 `ResourceLimit` 以外，限额四栏不是 `-` 的，整行算内部错误；认不出的种类不读这四栏，也没有说明。
  - 作业没有中途停止时，含这种请求的终于 `failed`，错误行照常显示，与 0.1.0 已有的计算错误相同。
- **kalyx 一侧**：
  - 五种的含义（`kalyx@6678fef:docs/components/errors/contract.md:215-227`；几个不相连的区间，`kalyx@6678fef:docs/components/real-sets/contract.md:258-263`；`subs` 的绑定，`kalyx@6678fef:docs/components/functions/contract.md:963-965`）；以后的种类按名写出（`kalyx@6678fef:docs/semantics.md:512-514`）。
  - 0.2.0 中没有请求会得到 `VariableMismatch`（`kalyx@6678fef:src/error.rs:131-132`；另见 CD-105），kosmo 用构造的行核对它的显示。

#### R15 按值种类读回

- **规则**：一种值有没有读回的写法、从哪个起始符号读，只由种类决定；文本碰巧能当作式子读，也不算能读回。有读回写法的，还受下面两侧的上限约束。读回只取值的文本，不带条件与假设。23 种值如下：

  | 种类 | 读回的起始符号 | 条件部分 | 假设部分 |
  | --- | --- | --- | --- |
  | `term` | `input` | 无 | 无 |
  | `divrem` | 只能看与复制 | 无 | 无 |
  | `gcdex` | 只能看与复制 | 无 | 无 |
  | `squarefree` | 只能看与复制 | 无 | 无 |
  | `roots` | 只能看与复制 | 无 | 无 |
  | `root-count` | 只能看与复制 | 无 | 无 |
  | `function-value` | `input` | 有 | 有 |
  | `factorization` | 只能看与复制 | 无 | 无 |
  | `partial-fractions` | 只能看与复制 | 有 | 无 |
  | `rational-function` | 只能看与复制 | 有 | 无 |
  | `query` | 只能看与复制 | 只有 `f-ask` 的有 | 有 |
  | `multivariate-ring` | 只能看与复制 | 无 | 无 |
  | `multivariate-polynomial` | 只能看与复制 | 无 | 无 |
  | `multivariate-division` | 只能看与复制 | 无 | 无 |
  | `multivariate-factorization` | 只能看与复制 | 无 | 无 |
  | `series` | 只能看与复制 | 有 | 有 |
  | `real-algebraic` | `input` | 无 | 无 |
  | `complex-algebraic` | `input` | 无 | 无 |
  | `complex-roots` | 只能看与复制 | 无 | 无 |
  | `real-set` | `set_input` | 无 | 无 |
  | `relation` | 只能看与复制 | 无 | 无 |
  | `number-field` | `field_input` | 无 | 无 |
  | `field-element` | `element_input` | 无 | 无 |

- **kosmo 一侧**（`kosmo@3150bf0b:docs/features/math/formula-conversion.md:294-315`）：
  - 读回是把显示文本作为一次插入键入新的一行，从该种类的起始符号读，须是完成的一行；再转换得到的文本与显示文本逐字节相同。
  - 从 `input` 读的四种可以放回公式行（怎样放回见 R13）。`real-set`、`number-field`、`field-element` 能读回，但不进公式行，现在只有库函数读它们。
  - 读回受编辑结构的上限约束：一次插入至多 4,096 字节，一行至多 4,096 个子项，括号与一元负号嵌套至多 64 层（`:326-333`）。超过时什么也不放进公式行，并说明原因。
  - 把结果画成二维不走读回：能读回的七种由显示文本直接解析，字节上限是 65,536（另有节点数的上限），不是上一条的 4,096。终端的由 `kosmo/0.3/F02/T03` 交付，计算器当前结果的由 `kosmo/0.3/F02/T04` 交付，历史条目的由 `kosmo/0.3/F05/T01` 交付。
- **kalyx 一侧**：
  - 值种类表（`kalyx@6678fef:docs/semantics.md:638-660`）；种类的名字以后不改，也不改作他用（`:491`）。标明由输入文法读回的七种，显示文本由各自的起始符号读回同一个值，其中 `function-value` 读回的是它的项，不含条件与假设（`:63-69`、`:353-395`）；其余 16 种的文本只有显示文法。
  - 显示文本与其他输入一样在请求的限额下读，接近限额的只能在更大的限额下读回（`:397-410`）。
  - 读回的是同一个值，不保证再次求值时写法与种类都不变：代数数 `root(-2 + x^2, 1)` 用 `eval` 求值，得到的是 `term` 的 `sqrt(2)`（用 crates.io 上 0.2.0 的程序实跑，2026-12-23）。

#### R16 模板的线性目标

- **规则**：二维模板只是写法。每种模板恰转成一种线性文本，槽位照参数的次序写出：

  | 模板 | 线性文本 | 交付 |
  | --- | --- | --- |
  | 分式 | `(分子)/(分母)` | `kosmo/0.3/F03/T00` |
  | 上标 | `(底)^(指数)` | `kosmo/0.3/F03/T00` |
  | 平方根 | `sqrt(被开方式)` | `kosmo/0.3/F03/T02` |
  | n 次根 | `rootn(被开方式, 次数)` | `kosmo/0.3/F03/T02` |
  | 绝对值 | `abs(内容)` | `kosmo/0.3/F03/T02` |
  | 分段 | `piecewise(条件, 值, 否则)` | `kosmo/0.3/F03/T02` |

- **kosmo 一侧**（`kosmo@3150bf0b:docs/architecture.md:215-269`、`:347-348`、`:429-435`；[ADR-0113](../decisions/0113-kosmo-two-dimensional-math.md#编辑结构d3l1) 决策 13、15、16、19）：
  - `kosmo@3150bf0b` 中还没有模板，下面几条随上表的任务交付，测试名届时补进公开对照表。
  - 上标只有指数一个槽位，底是它前面的操作数。
  - 前两种的括号只有两处判法，从最里面的模板向外逐个判，槽位写成字符以后再看：
    1. 槽位的内容不是单个操作数，或指数自己带上标，给这一段内容加括号，如 `(a*b)/c`、`(-x)/2`、`1/(1/2)`、`x^(x^2)`。单个操作数是数、名字、一对括号或一次调用，可以连同它的上标（写成字符后是 `^` 与指数），不含一元负号。
    2. 整个模板写成字符之后，读回的运算树与原来不同，给这一段加括号；上标的这一段连同它的底。例如 `2*(1/3)`，底是 1/2 时的 `(1/2)^x`，底自己带上标时的 `(x^a)^b`。比较时不计括号，分式等同除号，上标等同乘方，另外四种等同同名的调用。
  - 条件里的模板照 R9 判：以模板开头、写成字符后以 `true` 或 `false` 打头的，照判法 2 加括号，如 `(true/2) == x`；开头的裸 `true` 后面直接接上标，与键入 `true^2 == x` 一样是无效。
  - 槽位里的字符照 R9 写，只改数的两种写法。有空槽位的行不算完成，没有无效的部分时是未完成；槽位里括号不配对的，没有线性文本，也不提交。分段的条件槽位照条件读，其余槽位照值读。
  - 前两种模板的转换另有 27 个冻结的例子，实现照它逐条测（[f03-t00-cases.tsv](../../progress/data/kosmo-0.3/f03-t00-cases.tsv) 的 C207–C233）。
  - `x^(1/2)` 不改写成根式。求导没有模板，键入 `derivative(u, x, 1)`；要算出导数，对 `u` 用 `diff`。
- **kalyx 一侧**：
  - `rootn` 的第一个参数是被开方式，第二个是次数（`kalyx@6678fef:docs/components/registry/contract.md:144-145`）。次数是 0、负整数、不是整数的有理数、`pi` 或 `i` 时报 `OutsideDomain`（`kalyx@6678fef:docs/components/terms/contract.md:752-763`）。
  - 指数须是整数常数，否则报 `NonIntegerExponent`，所以 `x^(1/2)` 没有值（`kalyx@6678fef:docs/semantics.md:330-337`）。
  - `derivative(u, x, n)` 的 n 为正时保留为形式节点，不算出导数（`kalyx@6678fef:docs/components/terms/contract.md:895-899`）。
  - `diff` 只收所给变量的多项式，判的是建项化简之后的项，不是键入的文本：对 `x` 求导，`i*i*x` 得 `-1`，`sqrt(4)*x` 得 `2`（用 crates.io 上 0.2.0 的程序实跑，2026-12-23）。化简之后仍含别的符号的报 `UnknownSymbol`，仍含负次幂、函数调用、`pi` 或 `i` 的报 `NotPolynomial`；两种都有时，报先走到的一个。所以 kosmo 不预先拦（`kalyx@6678fef:docs/components/polynomials/contract.md:634-639`、`:644-653`、`:655-663`、`:845-852`）。

#### R17 限额

- **规则**：请求带 kalyx 的九项限额，超过任何一项就没有值，kosmo 不换更大的限额重算。同一个输入在 0.1.0 有值、在 0.2.0 超限，或反过来，都不违反 R3。
- **kosmo 一侧**：
  - 缺省限额中 `max_work` 是 1,000,000，其余八项与 kalyx 0.2.0 的缺省值相同（`kosmo@3150bf0b:framework/jobs/src/request.rs:273-283`）。作业的每个请求各用一份。
  - `input` 与各操作数转换之后的文本合起来受 `max_input_bytes`（65,536）约束，角色名、操作名与变量不计。这由 kalyx 查，kosmo 不预先查。
  - 超限有两种样子：有 `ResourceLimit` 的错误行，写明哪一项、允许多少，以及当时的累计、所需的数或它的上界；或值已算出而输出行写不下，没有输出行，kosmo 显示“结果放不进作业的限额”一类的内部错误。
  - 从 0.1.0 换到 0.2.0 时，以语料各行的限额（没有写明的取 0.1.0 的缺省值）重放冻结的 479 行：原来有值的输入中，6 行不再有值。在 kosmo 自己的缺省限额下只剩 1 行（`kosmo@3150bf0b:framework/math-kalyx/tests/data/README.md:55-60`、`:108-114`）。
- **kalyx 一侧**：
  - 九项的缺省值与 0.1.0 相同（`kalyx@6678fef:src/context/limits.rs:57-68`；`kalyx@f9ca441:src/context/limits.rs:56-67`）。
  - 操作数表不空时，由命令层查各段文本的字节和，超过时报 `ResourceLimit`，没有 span 也没有位置；表为空时由解析器查 `input`，span 是整个输入（`kalyx@6678fef:docs/components/command/contract.md:372-385`）。
  - 0.1.0 有值而 0.2.0 超限，已知的原因有三个：长整数的乘除照机器字数之积计费（`kalyx@6678fef:docs/components/numbers/contract.md:322-333`），整数次乘方的每一步同样计费（`:352-369`），数乘一个和时相乘的次序也变了（`kalyx@6678fef:docs/components/terms/contract.md:434-469`）。反过来的也有：`0*2^(-4095)` 在 0.1.0 报 `max_integer_bits` 超限，在 0.2.0 得 `0`，因为系数是 0 时只查另一个数的位数（`:1034`）。工作量不作跨版本比较（`kalyx@6678fef:docs/components/command/contract.md:395-398`）。
  - 0.2.0 的命令入口契约讲不必会签的改动时写“None changes the result or the line bytes of an input that a released version accepts”（`:117-127`），没有写明在什么限额之下。限额造成的变化怎样算，由 `kalyx/0.3/F05/T03` 写进契约（CD-177、CD-191）；本条的规则不依赖它。

#### R18 静态函数与操作表

- **规则**：kalyx 0.2.0 没有能由程序查询的函数与操作清单，所以 kosmo 的目录是对准所锁版本的一张静态表。多一条或少一条都使测试失败，每换一个版本都重对。
- **kosmo 一侧**：
  - 目录由 `kosmo/0.3/F04/T00` 交付：11 个函数、5 个其他调用头（`piecewise`、`derivative`、`substitute`、`root`、`croot`）、2 个常量与 65 个操作各一条，0.3 中没有入口的操作写明不能运行。操作名与操作索引的 65 行逐个比对；函数的写法逐条交给所锁的 kalyx 试读，参数个数不对的须被拒。
  - 已经交付的头表（R8）是解析用的，只记参数的个数与读法，不是目录。
- **kalyx 一侧**：
  - 函数的名单与参数个数（`kalyx@6678fef:docs/components/registry/contract.md:82-87`、`:144`）；注册表是库内部的模块，没有公开接口（`:15-18`）。
  - 操作索引（`kalyx@6678fef:docs/components/command/contract.md:441-512`）随包发布，操作的名字与次序由 kalyx 的测试对照分派表（`kalyx@6678fef:src/command/tests.rs:93-239`）。
  - 报未知操作的错误消息里也列出操作名，但消息的措辞不属接口（`kalyx@6678fef:docs/semantics.md:535-538`），kosmo 不从中取名单。

## 显示需求

下表是 kosmo 的呈现树与结果视图对 kalyx 输出的需求。它们只是需求，不改 kalyx 的计划，也不作 kalyx 任何任务的判据。

- kalyx 的兼容契约只含答案、结果状态与错误种类。依赖显示字节的需求只对所锁的 kalyx 版本成立（kalyx 会话 2026-11-09 的 [答复](../../progress/history/kosmo/2026-11-09-kalyx-reply.md)）。
- “现状”一栏写 2026-11-09 的答复，以及截至 `kalyx@fb5f365` 的情形。N1–N3 三行改写 kalyx 0.2.0（`kalyx@6678fef`）的情形与 kosmo 0.3 中交付它们的任务；N5、N6 两行另写 kalyx 0.3 实例化（[ADR-0096](../decisions/0096-kalyx-0.3-instantiation.md)）时的处置（决策号见各行）。

| 编号 | 需求 | kalyx 版本与代码 | 现状 | kosmo 的消费者 |
| --- | --- | --- | --- | --- |
| N1 | 每个值种类的显示文本可解析：要么输入文法能读回，要么有写进语义文档的显示文法；值种类表注明是哪一种 | 0.2，P0 | 已接受，kalyx 0.2.0 已交付：值种类表每行在两种读法中选一种，显示文法写在 `docs/semantics.md` 或组件契约中，由该行指出（ADR-0038 的 D3 第 (1) 条；`kalyx@6678fef:docs/semantics.md:618-660`）。kosmo 一侧由 `kosmo/0.3/F01/T01` D4（按种类读回）与 `kosmo/0.3/F01/T02` D2（23 种值）交付，见 R15 | 目标全集的 Y01、Y02 |
| N2 | 条件单列的格式可解析：条件作为单独的字段或可解析的列表，次序确定，不嵌在主体的文本中 | 0.2，P0 | 已接受，kalyx 0.2.0 已交付：`answer` 行有单独的条件字段（`kalyx@6678fef:docs/semantics.md:493-494`）。kosmo 一侧由 `kosmo/0.3/F01/T02` D3 交付，见 R13 | Y01、Y12 |
| N3 | 因果链与带操作数下标的 span 可解析：帧的格式写定 | 0.2，P0 | 已接受，kalyx 0.2.0 已交付：`error-at` 行由因果帧写出位置（`kalyx@6678fef:docs/semantics.md:540-561`）。kosmo 一侧由 `kosmo/0.3/F01/T02` D1（读入这种行）与 `kosmo/0.3/F01/T01` D3（映射回操作数）交付，见 R11、R12 | Y01（经 E06） |
| N4 | 扩展只加不改：新的结果种类按名写出；已有种类的字段数不变；新信息以新的行种类或行尾的新字段出现 | 各版的 P0；0.1.0 的错误行已写“以后的种类按名写出”（`kalyx@f9ca441:docs/semantics.md:293-295`） | 已接受。0.2 的 `value`、`state`、`error` 三种行的字段与各栏写法同 0.1，错误消息的措辞除外（见 R2）；新信息放在新增的两种行（`kalyx@fb5f365:docs/semantics.md:270-271`；消息的例外见 ADR-0038 的 D2 中“哪种行”一条） | Y01 |
| N5 | 近似值的显示：十进制中点与半径，或写明精度的有理端点，带保证等级与数学状态 | 0.3，P0 与 A0 的 `approx` | 负责人 2026-12-14 定两样都给（OD-C38 A4）：输出行在写明精度的有理端点包络与保证等级之外，另带十进制近似的行尾字段；字段的规则（位数、舍入、可否读回、输出行的最大字节数，只用整数运算与有理端点算出）由 `kalyx/0.3/F00/T04` 定、经 krepi 会签，由 `kalyx/0.3/F02/T02` 实现（[kalyx 0.3 阶段计划](../../plans/kalyx-0.3.md#kalyx03f00-共用类型与决策)；[ADR-0096](../decisions/0096-kalyx-0.3-instantiation.md) 决策 14）。kosmo 已按 B33 提的非判据意见作该任务候选表的输入；IF-03 的 0.3 一节仍由目标全集 0.3 的 E16 在 `v0.3.0` 之后起草，不是 kalyx 0.3 任务的前提 | Y07 |
| N6 | 引擎版本可确定：作业结果能确定是哪个 kalyx 版本产生的 | 0.3 的 O-CLI（其缓存键规范含引擎版本的取法，由 `kalyx/0.3/F00/T05` 定，由 `kalyx/0.3/F05/T05` 实现） | kalyx 一侧由会话决策任务 `kalyx/0.3/F00/T05` 的 ADR 定引擎版本的取法（键中可同时带会话版本），结论告知 kosmo（[ADR-0096](../decisions/0096-kalyx-0.3-instantiation.md) 决策 11、20）；Job 协议怎样携带归 krepi | Y01 |
| N7 | 摘要：P1 的摘要以深度或项数为参数，标为不可往返 | 0.7，P1（摘要的出处是 CAS 域研究 `casxi-build@c0168637:docs/research/cas-target/p-interchange.md:51`） | 留到 kalyx 0.7 实例化 | Y09、Y12 |
| N8 | 函数的输出名：P1 的输出名槽登记后，与 kosmo 在 0.7 之前自维护的映射对照 | 0.7，P1 | 留到 kalyx 0.7 实例化 | Y02、Y12 |
