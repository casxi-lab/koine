---
kind: adr
date: 2026-11-11
status: accepted
projects: [kalyx, kosmo]
relations:
  - {type: reinterprets, adr: ADR-0025, part: "R-T9 与 R-E7 中“函数调用语法与保留名报 Unsupported”"}
  - {type: implements, adr: ADR-0028, part: "决策 8"}
  - {type: consistent-with, adr: ADR-0028, part: "决策 19"}
  - {type: implements, adr: ADR-0037}
delivers: ["kalyx/0.2/F00/T01#D1", "kalyx/0.2/F00/T01#D2", "kalyx/0.2/F00/T01#D3", "kalyx/0.2/F00/T01#D4"]
basis: [progress/history/kalyx/2026-11-10-f00-t01-start.md, progress/history/kosmo/2026-11-09-kalyx-reply.md]
---

# ADR-0038：kalyx 0.2 的文法扩展、请求与结果形状、输出行与命令入口契约的分工

- 日期：2026-11-11（America/Los_Angeles）；负责人的决定与 krepi 的会签都作于同日。
- 编号：0038。写作时为 ADR-00NN（开工记录：合并时取空号）。本仓库 `docs/decisions/` 的编号各项目共用、检查脚本要求连续；合并基点 `fb89c93` 上最后一号为 0037，按“先合并者取号”本 ADR 取 0038，内容不变；krepi 的协调会话 2026-11-11 已记 0038 归本 ADR，自己从 0039 起编。
- 状态：已采纳（2026-11-11）。下文 `cosign/…`、`final/…` 指工件目录 `/Volumes/Repository/projects/calculator/artifacts/kalyx/0.2-f00-t01/` 下的文件。
  - 负责人 2026-11-11 经提问工具回答了 28 题（`final/QUESTIONS.md`，sha256 `c00a0f6fc87e6be8122569bd7a87e998fb3f6f2ea5306082b08a546268aaf9dc`，下文“Qn”），全部取推荐默认：19 道确认题按推荐一并确认，8 道实质题（Q3、Q4、Q10、Q12、Q16、Q17、Q21、Q22）与确认题 Q27（对 ADR-0028 决策 8 的扩展）逐题作答。krepi 答复后，会签修订另有 3 题，负责人当日都取推荐：R02 的错误消息不在承诺之内；嵌套类别的例子由交付其操作的任务补上，经 `kalyx/0.2/F00/T03` 开工记录写明；接受 Q27 的 3 处实质改变。回答原文见 `/Volumes/Repository/projects/calculator/artifacts/kalyx/0.2-f00-t01/ANSWERS.md`，后 3 题在其第二节。
  - 各决策项写“负责人 2026-11-11 选 X”并注明题号；候选表照旧保留，选定的一行标“负责人选定”，未选的候选不采纳，汇总在“不采纳的方案”；各处“随选定一并确认”的条目都已确认。会签修订使 Q21 的读法按栏收窄（O2–O5），使 Q27 的会签范围与时限扩大、对“已发布请求”的约束收窄（D4 契约的分工），对 Q15、Q23、Q25、Q26、Q28 只是细化（`cosign/RESPONSE.md`“对负责人已答题目的影响”）。
  - krepi 会签：第 1 版请求（发送记录 `cosign/REQUEST.md`，会签稿 `cosign/COUNTERSIGN.md`，sha256 `dae3628b3bc0be32c2d04b43ffcb33ef182d7b1b19fc2a168c6f6e4c19d2913e`）；答复（`cosign/REPLY.md`，sha256 `4f09bdfeef7b1ff1782ebbefb68d8fd5f4598ef81bebb950990f960af5516c5e`：8 项同意，5 处须改，逐条处理见 `cosign/RESPONSE.md`）；第 2 版（`cosign/COUNTERSIGN-v2.md`，sha256 `0c00072929bc6794300bf625c34a24f44dfa4ebe179c7fd877d1799a0fb04710`）；确认（`cosign/CONFIRMATION.md`，sha256 `dbbe33bc21964a7178f387e04f8523a0d3e60c2af936236b9cfe9c0ab669ac56`）。各份的摘要见 `cosign/SHA256SUMS`。结论：会签成立（2026-11-11）。krepi 另附 3 条不影响会签的建议，会签稿据此修订措辞，最终措辞在 `final/COUNTERSIGN.md`（sha256 `a89988c86de74302a0c1cd48b75972bbcb69759298d237dde7d2462217d3c3db`），D4 以它为准。
  - 本 ADR 的文字经负责人批准 PR 后合并。
- 后续变更：2026-12-23 负责人 OD-C98（[计划变更记录](../../progress/history/kalyx/2026-12-23-od-c96-plan-change.md)）改变 D2 中 R3、R4、L1 一段“嵌套操作 → `max_frames`”的读法：`max_frames` 只数操作自己用 `enter_frame` 开的帧，进入嵌套操作不开帧、不计入，以 `v0.2.0` 起已发布的行为为准；用户函数的帧照旧计入，归 `kalyx/0.3/F06`。字段仍为 9 个。命令入口契约中同说法的会签文字由 `kalyx/0.3/F05/T02` 改正，先经 krepi 会签。正文不改。
- 依据：负责人 2026-11-11 的回答与 krepi 的会签（上条）；[0.2 阶段计划](../../plans/kalyx-0.2.md) 中 `kalyx/0.2/F00/T01` 的任务行（@ `cee291c`）与[开工记录](../../progress/history/kalyx/2026-11-10-f00-t01-start.md)（两处疏漏见“关系”末条）；[kalyx 交付计划](../../plans/kalyx.md) 的“决策任务”；[ADR-0025](0025-kalyx-foundation-interfaces.md)；[ADR-0028](0028-kalyx-0.2-instantiation.md) 决策 8（负责人决定 10）、11、14、19；[ADR-0037](0037-kalyx-term-core-extension-and-algebraic-numbers.md)；[目标全集](../../plans/kalyx-target-scope.md) 0.3–0.7 的相关代码与 IF-03 一节；[分派表命令清单](../../progress/data/kalyx-0.2/dispatch-commands.tsv)（65 行）；[kosmo 0.1 计划](../../plans/kosmo-0.1.md)“kosmo 输入的消费方”表中本任务一行（B31 注册表元数据、B32 矩阵与向量写法、显示需求清单，最迟“冻结开工记录之前”）与 kalyx 会话 2026-11-09 的[答复](../../progress/history/kosmo/2026-11-09-kalyx-reply.md)（下文“对 kosmo 的答复”：答复 1 的操作名索引、答复 2 的 G9 考量、答复 3 第 1–4 项的显示与输出行规则，本 ADR 逐项照办）。研究在工件目录，不入任何仓库：`/Volumes/Repository/projects/calculator/artifacts/kalyx/0.2-f00-t01/grammar/NOTES.md`（下文 g）与 `/Volumes/Repository/projects/calculator/artifacts/kalyx/0.2-f00-t01/request/NOTES.md`（下文 r），“§”指节；推导、逐项计数与逐命令核对都在其中。
- 关系：
  - 交付 `kalyx/0.2/F00/T01` 的 D1–D4（批 1）；D5 的 kalyx PR 在批 2。
  - ADR-0025 的 R-T9 与 R-E7 中“函数调用语法与保留名报 Unsupported”只对 0.1 成立，0.2 按本 ADR 给这些输入意义；R-E7 的单个结果映射不变。正文不改。
  - 写定 ADR-0028 决策 8 留给本 ADR 的分工条文（D4）；与决策 19 的“文法”一行一致。落实 ADR-0037 文末与文法须一致的 4 项，ADR-0037 正文不改。
  - 实现不在本任务：请求、结果与输出行在 `kalyx/0.2/F00/T03`；调用、常数与条件在 `kalyx/0.2/F02/T00`；字面量在 `kalyx/0.2/F06/T01`、`kalyx/0.2/F06/T02`、`kalyx/0.2/F06/T03`、`kalyx/0.2/F07/T00`。
  - 开工记录（@ `4906823`）没有写 kosmo 0.1 计划列给本任务的输入（“kosmo 输入的消费方”表中本任务一行）；本 ADR 的依据已含这些输入，以本 ADR 为准。开工记录的停止条件把 ADR-0028 决策 8（负责人决定 10）误写成“决策 10”；以本 ADR 所写的决策 8 为准。
- 基线：kalyx@`2e3b859`（2026-11-11 核对时 main 已到 `fcda051`，即 kalyx #29，所引的文件、行号与测试名未变）；casxi-build@`cee291c`（main 已到 `4906823`；其间 `plans/krepi-0.1.md` 与 `plans/krepi-target-scope.md` 只改 HIL 与 kyto 的行，所引的 krepi 任务行与 CAS 的跨项目行未变，其余所读文件未改）；krepi@`e823ddc`（只有计划行；main 已到 `7c1d4bf`，其间只加 scheduling 域文档；krepi 确认时所据为 `7b131a5`，在 `7c1d4bf` 之后只加了 ipc-waits 契约与 scheduling、capabilities 文档，不涉及 Job 服务与 worker）；冻结树 casxi-cas@`f2d2fba26cbf09474e6df8e59650014ae58dec78`，只读，写作 `cas@f2d2fba:<路径>:<行>`。由本 ADR 写成的 kalyx 文字不写编号。

## 背景

1. **为什么先定。** 里程碑 `kalyx/0.2/F02`、`kalyx/0.2/F06` 的各行与 `kalyx/0.2/F00/T03`、`kalyx/0.2/F04/T02`、`kalyx/0.2/F07/T00` 都按本 ADR 读入、写行或登记值种类。文法只增不改；krepi 锁定 `v0.3.0`（`krepi/0.1/F06/T01`），Job 按字节转发行，并在主机、QEMU、Pi 5 三处逐字节比对同一锁定提交的输出（`krepi/0.1/F06/T01` D2）；kosmo 也读这些行；写定后难改。
2. **冻结树的问题。** `[0,1)`、`empty`、`{x:positive}`、`Q[x,y]:lex` 占用 0.3 集合字面量可能要的括号、冒号与单词；答案把条件与作用域写进同一文本，读不回；代数数显示为证书，“not input syntax”（`cas@f2d2fba:docs/features/algebra/real-algebraic.md:123-126`）；命令行按位置取参数，错配不报错。
3. **限制。** 每项 ≤3 个候选；0.1 已接受的输入含义与规范形不变，并与 0.3、0.5、0.7 各核对一行；0.1 已发布的行种类的字段数与各字段的写法不变（错误消息的措辞照 `docs/semantics.md` 不属接口，R02 的承诺范围见 O2–O5）。D1 没有原型，g 目录的计数脚本只读向量（Q13）。每项都有满足兼容核对的候选，停止条件没有触发。

## 决策项

表的列：候选、做法、优点、代价，D1 另有“读法不同”。推荐默认在第一行，记作 A。负责人 2026-11-11 在每一项都选了推荐默认，选定的一行标“负责人选定”；未选候选的代价就是不采纳的理由。与笔记的出入：g 的 G1 推荐原记作 B，此处重排为 A；G9 的 C、R2a 的 B、R2b 的 B 换成另一键提出的做法，笔记的原候选移入“不采纳的方案”。

### D1 文法扩展总表

**问题。** 任务行 D1 的 9 项（G1–G9），每项核对只增不改，并与 0.3 的 X5、O-PRG，0.5 的 A1，0.7 的 L2 与数字字面量各核对一行。

**跨项的三条结构（负责人已确认，Q13；g §1）。**
- **S1 一个文法，按操作数的角色选开始符号**：`input`（值，0.1 原样）、`condition_input`、`binding_input`、`set_input`、`field_input`、`element_input`，以及 D2 引出的 `scope_input`、`names_input`、`keyword_input`（名称由实现任务定）。
- **S2 读入时查调用表**（G1 的 A）：表由注册表的名字、元数与参数角色（`kalyx/0.2/F01/T01` D4）、三个特殊形式、字面量头与条件头组成；未知头、个数与类别不符在读入时报 Syntax，定义域与数值检查（ADR-0037 的 C3、C4）在建项时；0.1 的“一切语法错误先于建项”不改。
- **S3 保留词按位置**：0.1 中合法的标识符在值位置永远是符号；新意义只在 0.1 报错的位置：名字后跟 `(`、新的开始符号、特殊形式的参数位。

| 词 | 值位置 | 名字后跟 `(` | 条件位置 | 绑定名、变量位 |
| --- | --- | --- | --- | --- |
| `pi`、`i` | 常量 | Syntax | 操作数中为常量 | 绑定名报 InvalidBinding；变量位照 0.1 报 Unsupported |
| `undefined` | 只作 `piecewise` 的整个分支，其余 OutsideDomain | Syntax | — | 同上 |
| 11 个函数名；`piecewise`、`derivative`、`substitute`；`root`、`croot` | 符号 | 调用、特殊形式、字面量 | 同值位置 | 普通名字 |
| `true`、`false` | 符号 | Syntax | 条件开头为真值（保留关键字优先）；比较的操作数中为符号 | 普通名字 |
| `and`、`or`、`not`、`defined`、`is_<名字>` | 符号 | 值位置中 Syntax（未知头） | 后跟 `(` 时为连接词与谓词（`is_` 后不是清单中的性质报 Syntax）；否则为符号 | 普通名字 |
| `field`、`field_element`、区间头、`union`、`reals` | 符号 | 只在各自的开始符号下 | — | 普通名字 |
| `a` | 符号 | — | — | 数域元素位置中为生成元 |
| `e`、`E`、`I`、`Pi`、`inf`、`empty` | 符号，以后也不改成常量 | — | — | 普通名字 |

**计数（g §4）。** `vectors/` 的 6 个文件共 15,321 行，0.2 切片 10,715 行，重放实际比对 4,726 行（要读入答案的 1,893 行）。“读法不同”指输入含与冻结树读法不同的写法，或答案含读不进的写法，写作“输入 / 答案”（比对的切片行，记号流上的计数，不是重放）。冻结答案的 ` where COND`（236 行）、` assuming {…}`（400 行）与冻结请求的 `{x:positive}`、`Q[x,y]:lex`（各 12 行）由重放框架拆为条件栏与 D2 的角色（`kalyx/0.2/F00/T03` D5），不计入任何候选。

#### 文法总表（随选定冻结）

| 项 | 写法 | 读入位置 | 实现任务 |
| --- | --- | --- | --- |
| G1 调用 | `head(arg, …)`，参数按调用表中该位置的角色读入 | 值位置 | `kalyx/0.2/F02/T00` |
| G2 常数 | `pi`、`i` 为常量；`undefined` 只作 `piecewise` 的整个分支 | 值位置 | `kalyx/0.2/F02/T00` |
| G3 条件 | `true`、`false`；`u REL v`（`==`、`!=`、`<`、`<=`、`>`、`>=`，不结合）；`is_<性质>(u)`、`defined(u)`；`not(c)`、`and(c, c, …)`、`or(c, c, …)` | `condition_input`；`piecewise` 第 1 个参数；连接词的参数 | `kalyx/0.2/F02/T00`（谓词随 `kalyx/0.2/F02/T02`，`defined` 随 `kalyx/0.2/F02/T03`） |
| G4 绑定 | `name = value` | `substitute` 第 2 个起的参数；`binding_input` | `kalyx/0.2/F02/T00`、`kalyx/0.2/F02/T02` |
| G5 实代数数 | `root(p, k)` | 值位置 | `kalyx/0.2/F06/T01` |
| G6 复代数数 | `croot(p, k)`；一般复数写 `3 + 4*i` | 值位置 | `kalyx/0.2/F06/T02` |
| G7 主值根 | `sqrt(u)`、`rootn(u, n)`，不另设 | 值位置 | `kalyx/0.2/F06/T02` |
| G8 数域与元素 | `field(p, k)`；元素以 `a` 为生成元；`field_element(field(p, k), e)` | `field_input`；元素位置；`element_input` | `kalyx/0.2/F06/T03` |
| G9 区间与集合 | `Icc(a, b)`、`Ico`、`Ioc`、`Ioo`；`Ici(a)`、`Iic(b)`、`Ioi(a)`、`Iio(b)`；`reals()`；`union(I1, …)`，空集 `union()` | `set_input` | `kalyx/0.2/F07/T00` |

#### 兼容核对（9 项 × 4 行，g §3）

| 项 | 0.1：只增不改 | 0.3：X5 与 O-PRG | 0.5：A1 | 0.7：L2 与数字字面量 |
| --- | --- | --- | --- | --- |
| G1 | 只给 0.1 报 Unsupported 的调用语法意义；并置与调用外的 `,` 照旧 Syntax | 调用形式的集合构造器复用；用户函数并入调用表 | 新角色是调用表的行 | 不引入并置；`f (x)` 照 0.1 是调用 |
| G2 | 只改三个保留名 | 会话名不取保留名 | 新常数只取保留名或 0.1 报错的写法（约束） | 物理常数不能用裸名 `c`、`h`（约束） |
| G3 | 条件位置只在新语法内；值位置的关系符照旧 Syntax | `if` 复用条件；值位置的 `true` 永远是符号；用户函数不取条件头的名字（约束） | 条件可作角色；方程用 `==` | 无中缀关键字 |
| G4 | 顶层 `x=1` 照旧在 1..2 报 Syntax | `let x = e` 同义 | 命名参数可复用；`=` 不作方程，只用于绑定（约束） | 无冲突 |
| G5、G6 | `root(`、`croot(` 原为 Unsupported | 局部符号不受会话影响 | 无冲突 | O8 不改 `i` |
| G7 | `rootn(`、`sqrt(` 原为 Unsupported | 无冲突 | $u^{1/n}$ 的分支约定须与 `rootn` 协调（约束） | 实立方根是设置 |
| G8 | 头原为 Unsupported；`a` 在值位置照旧 | 会话名 `a` 不进入元素 | 无冲突 | 单位 `a` 不进入元素 |
| G9 | 头原为 Unsupported；不用括号、`inf`、`empty` | `[`、`]`、`{`、`}`、`"` 与值位置的 `:` 留给 X5；括号也不占用 0.4 G0a 的矩阵与向量写法（B32，设计考量） | 解集复用 | 不用 `..`；端点可带单位 |

没有冲突格；5 个约束格（G2 的 0.5、0.7，G3 的 0.3，G4 的 0.5，G7 的 0.5，同 g §3）是以后版本须守的规则，不改 0.2 的选择。机械核对（`only_add.py`）：向量中 1,028 个不同输入，0.1 接受的 193 个都不含名字后跟 `(`、保留名或新记号，在值开始符号下读法逐个相同；`r02.tsv` 58 条中 57 条被接受，`1.2.3` 照旧报错。

**附表：D2 引出的开始符号（r §5）。** 按 `kalyx/0.2/F00/T00` D3“写法随请求形状”归 D2，与本表一同冻结。

| 开始符号 | 角色 | 0.1 | 0.3 | 0.5、0.7 |
| --- | --- | --- | --- | --- |
| `scope_input`：`x: positive, y: real` | `scope` | 新角色 | 不用 `{}`；单个标识符不是合法作用域，留给 O-ENV 的存储名；`:` 只在本开始符号下 | 角色名不进表达式；不含数字 |
| `names_input`：`x, y`；空文本即没有变量 | `variables` | 新角色 | 存储的环名另开角色（注意事项） | 同上 |
| `keyword_input`：一个标识符 | `property`、`monomial_order` | 新角色 | 新取值只增 | 同上 |

#### EBNF 草案（g §5）

`expression`、`term`、`unary`、`power`、`number`、`identifier` 与词法规则同 0.1；新记号 `,`、`=`、`==`、`!=`、`<`、`<=`、`>`、`>=`，`:` 只在 `scope_input` 下。

```text
input           = expression ;
condition_input = condition ;
binding_input   = binding ;
set_input       = set ;
field_input     = field ;
element_input   = element ;
scope_input     = fact , { "," , fact } ;
names_input     = [ identifier , { "," , identifier } ] ;
keyword_input   = identifier ;

primary    = number | identifier | call | "(" , expression , ")" ;
call       = head , "(" , [ argument , { "," , argument } ] , ")" ;
head       = ? an identifier that the call table holds for a value position ? ;
argument   = ? the production of the role that the call table gives the
               position: expression, condition, binding or identifier ? ;
condition  = "true" | "false" | predicate | connective | comparison ;
comparison = expression , relation , expression ;
relation   = "==" | "!=" | "<" | "<=" | ">" | ">=" ;
predicate  = predicate_head , "(" , expression , ")" ;
predicate_head = "defined" | property ;
property   = ? "is_" followed by a property name of the assumption system ? ;
connective = "not" , "(" , condition , ")"
           | ( "and" | "or" ) , "(" , condition , "," , condition ,
             { "," , condition } , ")" ;
binding    = identifier , "=" , expression ;
fact       = identifier , ":" , identifier ;
field      = "field" , "(" , expression , "," , expression , ")" ;
element    = "field_element" , "(" , field , "," , expression , ")" ;
set        = interval | "reals" , "(" , ")"
           | "union" , "(" , [ interval , { "," , interval } ] , ")" ;
interval   = ( "Icc" | "Ico" | "Ioc" | "Ioo" ) ,
             "(" , expression , "," , expression , ")"
           | ( "Ici" | "Iic" | "Ioi" | "Iio" ) , "(" , expression , ")" ;
```

调用表的角色：`piecewise`（条件、值、值）、`derivative`（值、变量、值）、`substitute`（值、绑定、{绑定}）、`root` 与 `croot`（多项式、值）；值位置的头还有 11 个注册函数。

**条件开头的读法（两记号前看，与值位置“名字后跟 `(` 才是调用”同一规则）。** 条件的第一个记号决定产生式：
1. `true`、`false` 即真值（保留关键字优先），其后不能再有关系符：`true == x` 报 Syntax。
2. 标识符后跟 `(` 时按两记号前看查条件头：`not`、`and`、`or` 为连接词，`defined` 与 `is_` 开头的名字为谓词，`is_` 后不是性质清单中的名字报 Syntax（span 为名字）；调用表中值位置的头开始一个比较（`sin(x) > 0`）；其余是未知头，报 Syntax，同值位置。条件头与值位置的头不相交。
3. 其他记号开始一个比较；不后跟 `(` 的标识符都是符号，包括 `not`、`defined`、`is_foo`：`is_foo == 1` 比较符号 `is_foo`。

所以以后加条件头（性质清单加名字，或 `kalyx/0.2/F02/T03` 加 `stable(`）只把原先报 Syntax 的 `name(` 变为条件，已接受的条件含义不变，只增不改。**显示与读回：** 比较左侧显示的第一个记号是 `true` 或 `false` 时，整个左侧加括号，如 `(true) == x`、`(true + x) == y`；其他条件头不必加，因为值的显示中它们从不后跟 `(`（值位置中 `not(` 等报 Syntax，构造器不建）。

#### G1 多参数调用（Q1，确认题）

`rootn(u, n)` 二元，`piecewise(c, a, b)`、`derivative(u, x, n)` 三元，`substitute(u, x1 = v1, …)` 不定元，参数类别因位置而异。

| 候选 | 做法 | 优点 | 代价 | 读法不同 |
| --- | --- | --- | --- | --- |
| A 读入时查调用表（推荐，负责人选定） | S2 | 保持 0.1 的次序规则；各位置 LL(1)；同冻结树的结构（`cas@f2d2fba:src/symbolic/functions/parser.rs:285-410`） | 解析器只读依赖注册表；0.3 的用户函数要并入调用表 | 12 / 0：`rootn(x, 0) + foo(y)` 由 OutsideDomain 变为 Syntax |
| B 建项时检查 | 参数按值、比较、绑定的并集读入 | 解析器不依赖注册表 | 0.1 的次序规则要改写；`true` 等要按角色重读 | 12 / 0：`rootn(x, -1) + foo(y)` 由 Syntax 变为 OutsideDomain |
| C 每个名字一条产生式 | EBNF 逐个写出 | 自含 | 每加一个函数就改文法正文 | 同 A |

**负责人 2026-11-11 选 A（即推荐；Q1，确认题）。B、C 不采纳。** 12 行由 OutsideDomain 变为 Syntax，原因是读入次序（语法错误先于建项），不是映射表的一行：预登记的 c2 是“错误种类按映射表改变”，而 kalyx errors 契约的映射表把 OutsideDomain 映到它自己，所以这 12 行不在 c2 之内。两种处理（Q5）：负责人已确认 A，由 `kalyx/0.2/F02/T00`（拥有解析器改动，级 2）在 errors 契约映射表之后的映射说明中加“读入次序”一行（一个输入有两处失败时报读入次序中的第一处；冻结树报了后一处的，种类按此改变），这 12 行再按 c2 逐行接受，以后同因的行也由这一行覆盖；另一做法（Q5 的 C：不改映射说明，12 行登记为发现，由 `kalyx/0.2/F08/T00` D1 交负责人逐项确认）不采纳。**随选定一并确认（负责人已确认，Q5）：** (1) 分隔符 `,`，不许尾随逗号；零个参数只对元数为 0 的头。(2) 名字与 `(` 之间可有空白（0.1 已定）。(3) 未知头报 Syntax，span 为名字；个数不符报 Syntax，span 为整个调用。(4) 次数、阶、下标都是值参数，建项时按规范形检查（`rootn(x, 1+2)` 即 `rootn(x, 3)`）。(5) `derivative` 的变量位只收标识符，保留名照 0.1 报 Unsupported。(6) `substitute` 至少 1 个绑定。(7) 每个参数深一层计入 `max_depth`，语法节点计入 `max_nodes`。(8) 断言调用语法与保留名报 Unsupported 的测试按 0.2 改写，每一例写进 PR，其余照旧通过（g Q1）：`tests/syntax.rs` 的 `function_call_syntax_is_unsupported`、`reserved_names_are_unsupported`，以及 `failures_come_in_reading_order` 的第一组与 `:718` 的 `x(`（`max_nodes` 0 下，0.1 为 Unsupported 0..2，0.2 是未知头，报 Syntax，span 为名字）；`tests/syntax_properties.rs` 的读法模型（`Reading::Unsupported`、`RESERVED`、`check_fault_text` 与约 `:2895-2925` 的字面用例）随 `kalyx/0.2/F02/T00` 按 0.2 改写；`tests/command.rs` 的 `error_lines_carry_the_kind_the_span_and_the_limit` 中 `eval sin(x)` 一例（0.1 为 Unsupported 0..4，0.2 为含自由符号的 UnknownSymbol）同改。

**受影响：** `kalyx/0.2/F02/T00` D1、D3、D5；`kalyx/0.2/F01/T01` D4；`kalyx/0.2/F01/T03` D3（C2 留在构造器）；`kalyx/0.2/F00/T03` D1；`kalyx/0.2/F08/T00` D1。

#### G2 常数与 `undefined`（Q2，确认题）

| 候选 | 做法 | 优点 | 代价 | 读法不同 |
| --- | --- | --- | --- | --- |
| A 三个保留名按 S3（推荐，负责人选定） | `pi`、`i` 是常量；`undefined` 作初级项读入，只在 `piecewise` 的整个分支处接受，其余在建项时报 OutsideDomain | 正合 ADR-0037 D2-b | 冻结树许会话绑定 `i`，kalyx 不许 | 0 / 0 |
| B 文法只在分支位收 `undefined` | 其他位置读入时报 Syntax | 错误早 | 与 D2-b 的 OutsideDomain 冲突 | 0 / 0 |
| C 另加常数 `e`、`inf` | `e` 为自然常数等 | 短 | 0.1 的合法符号改义，违反只增不改 | 0 / 0（13 个会话行把 `e` 当名字） |

**负责人 2026-11-11 选 A（即推荐；Q2，确认题）。B、C 不采纳。随选定一并确认（负责人已确认，Q5）：** `pi(2)` 报 Syntax；`(undefined)` 作分支等同 `undefined`，`-undefined` 报 OutsideDomain；显示 `i*pi`、`2*i`，读回相同；`Pi`、`I`、`undefined_` 仍是符号。**受影响：** `kalyx/0.2/F02/T00` D1、D3；`kalyx/0.2/F01/T03` D1、D3；`kalyx/0.2/F01/T04` D1；`kalyx/0.2/F02/T02` D1。

#### G3 条件子语言与开始符号（Q3、Q4，实质题）

| 候选 | 做法 | 优点 | 代价 | 读法不同 |
| --- | --- | --- | --- | --- |
| A 调用形式的连接词（推荐，负责人选定） | `not(c)`、`and(c, c, …)`、`or(c, c, …)`；一个关系符的比较；谓词 `is_<性质>(u)`、`defined(u)`；不设带括号的条件 | 前看至多两记号；n 元可交换，正合强 Kleene（ADR-0037 D2-i），不暗示求值次序；同冻结树的输入与显示；无中缀关键字 | 显示长：`and(x <= 1, x >= -1)` | 24 / 67 |
| B 中缀连接词 | `c and c`、`not c`，许带括号的条件 | 像数学文字 | `(` 开头时条件与值 `(x + 1) > 0` 难分，要无界前看；`and`、`or` 在多数语言中短路，与强 Kleene 相反；0.7 的并置要另立排除规则 | 24 / 126 |
| C 两种都收，显示用调用形式 | A 与 B 的并 | 输入自由 | 两种写法；B 的前看问题仍在 | 24 / 67 |

开始符号取单独的 `condition_input`（负责人已确认，Q5），由 `ineq`、`rel-and`、`rel-or`、`rel-not` 的关系操作数、条件栏的回读与 `piecewise` 的第 1 个参数选用；另一候选“一个开始符号，顶层出现关系符即为条件”使条件 `true` 无法往返，不采纳。

**负责人 2026-11-11 选 A（即推荐；Q3，逐题作答）。B、C 不采纳。** ADR-0037 D2-i 的例子写作 `piecewise(or(x == 0, 1/x > 1), 1, 2)`。

**`stable`、`offcut`、`continuous`（Q4）。** ADR-0037 D2-a 的形状不含它们，`offcut` 等由 `kalyx/0.2/F02/T03` 定。负责人 2026-11-11 选 0.2 不收（即推荐；Q4，逐题作答）：输入用 `stable(...)` 的 24 行（2 个源 × 2 个作用域 × 6 种请求）由值变为错误，按 ADR-0028 决策 11 逐项确认；含这些头的 67 行答案读不进（65 行属 `kalyx/0.2/F02/T03`）。该任务若加形状，产生式随之加入：按条件开头的读法，只把 0.2 报 Syntax 的 `stable(` 变为条件，不后跟 `(` 的 `stable` 照旧是符号，所以只增不改。另一做法（Q4 的 B：先收 `stable(c, x)`，要另一份 ADR 扩 ADR-0037 的形状清单）不采纳。三个候选在这 88 行上相同。

**随选定一并确认（负责人已确认，Q5）：** (1) `and`、`or` 收 ≥2 个条件，`not` 收 1 个。(2) 比较不结合，`0 < x < 1` 报 Syntax。(3) 条件开头按上文“条件开头的读法”：`true`、`false` 即真值，`true == x` 报 Syntax，`x == true` 比较符号 `true`（g Q4）；连接词与谓词只在标识符后跟 `(` 时成立。(4) 比较的操作数与谓词的参数是值位置。(5) 性质名取 `kalyx/0.2/F01/T04` 冻结的清单；`is_` 开头、后跟 `(` 而不在清单中的报 Syntax，不后跟 `(` 的 `is_foo` 是符号。(6) 显示：关系符两侧各一个空格；比较左侧的第一个记号是 `true` 或 `false` 时整个左侧加括号（`(true) == x`），所以显示总能读回。

**受影响：** `kalyx/0.2/F02/T00` D1、D2、D5、D6；`kalyx/0.2/F02/T02` D1；`kalyx/0.2/F02/T03` D1；`kalyx/0.2/F01/T04` D1；`kalyx/0.2/F07/T00` D2、D3、D5；`kalyx/0.2/F00/T03` D2；`kalyx/0.2/F08/T00` D1。

#### G4 绑定（Q6，确认题）

| 候选 | 做法 | 优点 | 代价 | 读法不同 |
| --- | --- | --- | --- | --- |
| A `name = value`（推荐，负责人选定） | 只在绑定位置；`==` 是比较 | 同冻结树；与 0.3 的 `let x = e` 同义 | `=` 与 `==` 只差一字符 | 0 / 0 |
| B `name -> value` | 规则式 | 不与 `=` 混 | `->` 是冻结树极限显示的写法 | 34 / 22 |
| C `name := value` | 赋值式 | 醒目 | `:=` 与 0.3 的程序定义冲突 | 34 / 22 |

**负责人 2026-11-11 选 A（即推荐；Q6，确认题）。B、C 不采纳。随选定一并确认（负责人已确认，Q6）：** 绑定的形状错误（缺 `=`、名字位不是标识符、保留名、空值、重名）报 InvalidBinding，带操作数下标；非空值内部的错误是值自身的错误（`x = 1/0` 为 DivisionByZero，同冻结树），即 `kalyx/0.2/F02/T02` D1“绑定值解析失败”的读法（g Q5）；显示 `x = v`，按名字排序。**受影响：** `kalyx/0.2/F02/T02` D1；`kalyx/0.2/F02/T00` D1；`kalyx/0.2/F04/T02` D4（`msubs`）；`kalyx/0.2/F00/T03` D1。

#### G5、G6 代数数的字面量（Q7，确认题）

身份为 $(m, k_r)$ 与 $(m, k_c)$，下标从 0 起（ADR-0037 D3-a、D3-b）。

| 候选 | 做法 | 优点 | 代价 | 读法不同 |
| --- | --- | --- | --- | --- |
| A `root(p, k)`、`croot(p, k)`，p 中唯一的符号局部（推荐，负责人选定） | p 为有理系数、恰含一个符号的多项式（不必不可约）；k 为互异实根升序（`croot` 为互异复根的规范次序）中的位置；显示 `root(m, k)`，m 首一最小、以 `x` 书写；不设 `complex(re, im)` | 同冻结树；短 | 带参数的多项式要等以后的显式形式 | G5 0 / 4，G6 0 / 0 |
| B 显式变量 `root(p, x, k)` | 变量位同 `derivative` | 绑定显式 | 冻结的 `root(p, k)` 报个数不符 | 8 / 4 |
| C 新名字 `real_root`、`complex_root` 加 `complex(re, im)` | 名字自释 | 不与证书混 | 冻结的 `root(` 成未知头；复数两种写法 | 8 / 4 |

**负责人 2026-11-11 选 A（即推荐；Q7，确认题）。B、C 不采纳。** 4 行答案是冻结证书（`roots`、`refine`，属 `kalyx/0.2/F06/T00`），任何候选都读不进。读入 `root(x^2-2, 1)` 嵌入为 `sqrt(2)`，与解析出的 `sqrt(2)` 同值同码；`croot(x^2+1, 0)` 只嵌入为 $(-1) \cdot i$（ADR-0037 D3-f）。**随选定一并确认（负责人已确认，Q7）：** p 不合格或 k 越界时的种类由 `kalyx/0.2/F06/T01` 定（建议 OutsideDomain，多余符号为 UnknownSymbol）；显示中多项式按项核心的显示写（`root(1 - 3*x + x^3, 0)`）。**受影响：** `kalyx/0.2/F06/T01` D2；`kalyx/0.2/F06/T02` D3；`kalyx/0.2/F06/T03` D1；`kalyx/0.2/F06/T00` D4；`kalyx/0.2/F07/T00` D1。

#### G7 主值根（Q8，确认题）

| 候选 | 做法 | 优点 | 代价 | 读法不同 |
| --- | --- | --- | --- | --- |
| A 只用 `sqrt`、`rootn`（推荐，负责人选定） | 代数数操作数中，次数为正整数的 `rootn` 求值为主值根；项中照 ADR-0037 D3-e 保持调用 | 一个函数一个名字 | `principal(…)`、`radical(…)` 成未知头 | 2 / 0 |
| B 别名 `principal(u, n)` | 同 `rootn` | 一行读法相同 | 别名归 0.7 的 O4；显示只能用一个名字 | 2 / 0 |
| C 实根函数 `radical(u, n)` | 奇次取实根 | 两行读法相同 | 11 个函数之外的新函数，要计划变更 | 0 / 0 |

**负责人 2026-11-11 选 A（即推荐；Q8，确认题）。B、C 不采纳。** 两行（`contains` 中的 `radical(2,2)`）可逐字映射（Q12）：实 $n$ 次根在 $q \ge 0$ 时为 $\mathrm{rootn}(q, n)$，在 $q \lt 0$、 $n$ 奇时为 $-\mathrm{rootn}(-q, n)$（ $\mathrm{radical}(-8, 3) = -2$，而 $\mathrm{rootn}(-8, 3) = 1 + i\sqrt{3}$）。**受影响：** `kalyx/0.2/F06/T02` D2、D3；`kalyx/0.2/F02/T00` D3。

#### G8 数域与元素（Q9，确认题）

| 候选 | 做法 | 优点 | 代价 | 读法不同 |
| --- | --- | --- | --- | --- |
| A `field(p, k)` 加生成元 `a`，自含写法 `field_element(F, e)`（推荐，负责人选定） | p 不可约，k 为 $\alpha$ 在全部复根中的规范下标；元素操作数以 `a` 为生成元；自含写法中的 `a` 局部，即元素的显示，e 为次数小于 $\deg m$ 的约化多项式 | 同冻结树（`cas@f2d2fba:docs/features/algebra/number-fields.md:205-247`）；单段文本可往返 | 元素位置不能再用符号 `a` | 0 / 0 |
| B 只有（数域，元素）两段 | 不设自含写法 | 最少 | `kalyx/0.2/F06/T03` D4 的往返读作两段 | 0 / 0 |
| C `nf(p, k, e)`，以 p 的符号为生成元 | 不用约定名 | 与 G5 一致 | 冻结的操作数要改写 | 2 / 1 |

**负责人 2026-11-11 选 A（即推荐；Q9，确认题）。B、C 不采纳。随选定一并确认（负责人已确认，Q9）：** p 可约或为常数报 OutsideDomain；e 含 `a` 以外的符号时的种类由 `kalyx/0.2/F06/T03` 定。**受影响：** `kalyx/0.2/F06/T03` D1、D4。

#### G9 区间与集合（Q10，实质题；Q11，确认题）

| 候选 | 做法 | 优点 | 代价 | 读法不同 |
| --- | --- | --- | --- | --- |
| A Mathlib 式区间头（推荐，负责人选定） | `Icc(a, b)`、`Ico`、`Ioc`、`Ioo`（c 闭、o 开，依次为左右端），`Ici(a)`、`Iic(b)`、`Ioi(a)`、`Iio(b)`，`reals()`，`union(I1, …)`，空集 `union()`；一个区间显示它本身，否则 `union(…)` 按下端排序 | 不需无穷与空集的单词；不占括号，不占用将来矩阵与向量写法的括号（0.4 的 G0a，B32；对 kosmo 的答复 2 所列的设计考量，不作判据）；名字取自 Mathlib 的 `Set.Icc` 等 | 名字要学；零参数调用 | 12 / 11 |
| B 同结构的词名 | `closed(a, b)`、`closed_open`、`open_closed`、`open`、`at_least(a)`、`at_most(b)`、`greater(a)`、`less(b)`、`reals()`、`union(…)` | 读得出意思 | 名字长 | 12 / 11 |
| C 以条件写集合 `setof(x, c)` | 如 `setof(x, and(x >= 0, x < 1))` | 复用 G3 | 读入就要解不等式；显示冗长；可能与 0.3 的推导式冲突 | 12 / 11 |

**负责人 2026-11-11 选 A（即推荐；Q10，逐题作答）。B、C 不采纳。** 三个候选的差异行相同（17 个不同的行），冻结写法到 A 是逐字映射（`[a,b)` → `Ico(a, b)`，无穷端 → 射线，`(-inf, inf)` → `reals()`，`empty` → `union()`）；`interval 0 inf []`（闭的无穷端点报 InvalidInterval）写不出，登记为映射不了，另以端点颠倒的负例检验 InvalidInterval。

**随选定一并确认（负责人已确认，Q11）：** (1) 端点的规范形须为实代数数。(2) 下端大于上端报 InvalidInterval。(3) `Icc(a, a)` 为一点；`Ico(a, a)`、`Ioc(a, a)`、`Ioo(a, a)` 得空集（报 InvalidInterval 的另一做法即 Q11 的 B，不采纳）。(4) `interval`、`set`、`contains` 与集合命令的区间操作数读 `set_input`，开闭由头给出。(5) `count-roots` 的 `lower`、`upper` 是可选的值角色，缺省即无界（r Q-G3）。**受影响：** `kalyx/0.2/F07/T00` D1、D2、D3、D5；`kalyx/0.2/F06/T00` D4（`count-roots`）；`kalyx/0.2/F08/T00` D1。

#### D1 的差异合计与写法映射（Q12，实质题）

选定的组合下，比对行中输入读法不同 48 行（G1 12、G3 24、G9 12），答案读不进 82 行（G3 67、G5 4、G9 11），合计 121 个不同的行（比对行的 2.6%）。

| 去向 | 行数 | 来源 |
| --- | --- | --- |
| 写法映射消除 | 16 | G9 与 G7（G7 的 2 行含在 G9 中） |
| 失败次序改变：映射说明加“读入次序”一行后按 c2 接受（Q5 选 A；登记为发现的另一做法不采纳） | 12 | G1 |
| 值变为错误、答案读不进，逐项确认 | 88 | G3（Q4） |
| 证书答案，映射要数根 | 4 | G5 |
| 映射不了，登记发现 | 1 | `interval 0 inf []` |

**写法映射（负责人 2026-11-11 选 A，即推荐；Q12，逐题作答）。** 预登记的 9 个差异类别中没有“写法不照搬”一类。沿 `vectors/README.md` 中作用域写法的先例，由拥有写法的任务（区间归 `kalyx/0.2/F07/T00`，`principal`、`radical` 归 `kalyx/0.2/F06/T02`）在 `vectors/README.md` 加一张逐字的映射表，`tests/slices.rs` 在重放前施加；覆盖的行不算差异，向量不改。另两种做法不采纳：新增一个差异类别（Q12 的 B）；不映射，16 行按“值变为错误”逐项确认（Q12 的 C）。

**D1 其余确认（负责人已确认，Q13）：** (1) S1–S3 与位置表。(2) 重放框架把 ` where ` 后的文本作条件栏、以 `condition_input` 读入，` assuming ` 段与作用域操作数对照（g Q9）。(3) 阶：`derivative` 的阶与 D2 的 `order` 角色读入后，规范形须为 0 到 `max_exponent` 的整数；超过报 ResourceLimit（`max_exponent`），负数、非整数与常量报 OutsideDomain，这一类别划分仿 ADR-0037 C3 对 `rootn` 次数的处理，但有两处不同：0 得原式（ADR-0037 D2-c：`derivative(u, x, 0)` 即 $u$），而 C3 的次数 0 报 OutsideDomain；含符号的阶报 OutsideDomain、不建调用，而 C3 把符号次数建成调用、“次数为正整数”交函数值的条件。理由：`rootn` 是值函数，符号次数的调用有意义；`derivative` 是 Formal 调用，D2-c 要求阶为 1 到 `max_exponent` 的整数，符号阶没有可建的调用，也没有承接这一条件的值。种类写进 `kalyx/0.2/F02/T03` 的契约（g Q11 原推荐非整数报 Syntax，此处取 OutsideDomain，与 C3 的类别一致）。(4) 计数脚本不算原型（同 ADR-0037 `bounds.py` 的先例）。

### D2 请求与结果的形状

#### R1 操作数表（Q14、Q15，确认题）

| 候选 | 做法 | 优点 | 代价 |
| --- | --- | --- | --- |
| A 保留 0.1 字段，另加有序的角色化操作数表（推荐，负责人选定） | `Request` 保留全部 0.1 字段，新增 `operands: Vec<Operand>`；`Operand` 为 `#[non_exhaustive]` 记录 `{ role: String, text: String }`，派生 `Clone`、`Debug`、`PartialEq`、`Eq`（同 `Request`），`Operand::new(role: &str, text: &str)`，`Request::with_operand(self, role: &str, text: &str) -> Self` 追加；下标 0 是 `input`， $k \ge 1$ 是 `operands[k-1]`；每个操作在组件契约中声明签名：各角色必需、可选（写明缺省）或可重复，及其开始符号 | `Request::new` 与 R02 不变；未知、缺失、重复角色都有意义 | 字段与表两种来源并存 |
| B 全部操作数进表 | `variable`、`input` 也是角色 | 一种来源 | 删去两个公开字段；0.1 的检查次序要重写 |
| C 按位置的操作数 | `Vec<String>` | 最省 | 错配不报错；与 `kalyx/0.2/F00/T03` D1 的负例不合 |

**负责人 2026-11-11 选 A（即推荐；Q14，确认题）。B、C 不采纳。检查次序（负责人已确认，Q15；krepi 答复后细化措辞与溢出的写法，次序与计费不变）：**
1. settings（0.1 不变）。
2. 操作名（0.1 不变）。
3. 操作数表逐项按表序：先计 1 个工作单位，再查角色；未知角色报 `Fault(Unsupported)`（同未知操作），不可重复的角色再出现报 `Fault(Syntax)`，都没有 span，位置为该项的下标（`error-at` 行，见 O2–O5）。
4. 签名中的必需表角色（不含 `input`）逐个按签名次序：先计 1 个工作单位，再查是否出现；缺失报 `Fault(Syntax)`，没有 span、没有位置（`error` 行），消息写签名中的角色名。0.1 的三个操作没有表角色，这一步对它们不计费。`input` 为空不在这一步查，而在第 7 步由解析器照 0.1 报错（输入末尾的空 span）。
5. 变量：读它的操作照 0.1，先按符号名规则检查（不计费），再由环计费。
6. 操作数表非空时，入口核对全部文本操作数（`input` 加表中各项）的字节和与 `max_input_bytes`，不是计费点；超过报 `ResourceLimit`（`Field(max_input_bytes)`），没有 span、没有位置（`error` 行的 span 为 `-`），数量为 `Required(字节和)`；字节和用检查加法累计，溢出时数量写 `Bound(u64::MAX)`，在任何 `max_input_bytes` 下都失败（同 context 对超出 `u64` 的数量的写法；饱和加法在 `max_input_bytes` 为 `u64::MAX` 时会放过溢出）。表为空时入口不做这一步，由解析器在读 `input` 之前照 0.1 核对，错误与 0.1 逐字段相同（span 为整个源文本，`Required(长度)`），时机也相同：0.1 的 `expand`、`diff` 先由环计费再核对输入字节。
7. 按签名次序读入各操作数，错误带该操作数的下标。
8. 操作本身。

缺操作数不回退到其他操作；签名之外的表项都是未知角色。表为空、签名中没有必需表角色的请求（含 R02 与 0.1 的三个操作），入口各步的次序与计费同 0.1；解析器查调用表以后整个请求的工作量是否同 0.1，不在此列（工作量不跨版本比较，R02 的重放也不比工作量）。

**受影响：** `kalyx/0.2/F00/T03` D1、D4、D5；`kalyx/0.2/F00/T00` D5（重放框架）；`kalyx/0.2/F08/T00` D3；各能力行的共用判据 CS（逐行见 r §3.1）；阶段门第 6、15 项。

#### R2 作用域、环与序、求导阶、展开中心

**总原则（Q16，实质题）。** 负责人 2026-11-11 选 A（即推荐，逐题作答）：调用者写成文本的都是角色化操作数，由单一文法按角色的开始符号读入；类型化字段只有 0.1 的那些。理由：任务行 R3 要求文本只经单一文法；`kalyx/0.2/F00/T00` D3 写“以字面量作用域操作数传入”；函数值行的作用域一栏本就要写法才能读回；签名外的类型化字段会被静默忽略；错误带下标、成为结果行；0.3 的 O-ENV 只需给同一角色加存储名写法。另一做法（g Q8 的推荐，Q16 的 B）是作用域与环作类型化字段：文法不变，但矛盾与未知性质在调用者处报错，0.3 要另开字段；不采纳。

**R2a 假设作用域（Q17，实质题）。**

| 候选 | 做法 | 优点 | 代价 |
| --- | --- | --- | --- |
| A 角色 `scope`，写作 `x: positive, y: real`（推荐，负责人选定） | 可选，缺省为没有事实；名字按符号名规则，保留名不能作名字；性质名取 `kalyx/0.2/F01/T04` 的清单，未知性质报 Syntax，同一名字的性质交为空报 ContradictoryAssumptions，都带 span | 冻结 ` assuming {x:positive}` 近乎逐字映射；与条件分开 | 多一个记号 `:`（只在 `scope_input` 下）；没有事实的作用域没有写法 |
| B 角色 `scope`，写作性质谓词的合取 | `and(is_positive(x), is_real(y))`，空作用域 `true`，由条件文法的受限开始符号读入 | 复用 G3，不加记号 | 把断言的前提写成条件，与 ADR-0037 D2-e 相混；诱人写 `or`、`not` |
| C 类型化字段 `scope: Scope` | 经假设系统的 API 构造 | 文法不变 | 见总原则 |

**负责人 2026-11-11 选 A（即推荐；Q17，逐题作答）。B、C 不采纳。** g Q8 推荐 C（作文本时 B），r §3.2 推荐 A，本 ADR 取 A；`:` 只在 `scope_input` 下，不碍 X5。**受影响：** `kalyx/0.2/F01/T04` D1、D3；`kalyx/0.2/F02/T00` D2、D3；`kalyx/0.2/F02/T01` D3；`kalyx/0.2/F02/T02` D1、D2；`kalyx/0.2/F02/T03` D1；`kalyx/0.2/F02/T04` D1；`kalyx/0.2/F00/T00` D3；`kalyx/0.2/F08/T00` D1。

**R2b 多元环与单项式序（Q18，确认题）。**

| 候选 | 做法 | 优点 | 代价 |
| --- | --- | --- | --- |
| A 角色 `variables`、`monomial_order`（推荐，负责人选定） | 名字表，可为空（空文本即没有变量的环），重复报 Syntax；序取 `lex`、`grlex`、`grevlex`，未知报 Syntax；两者都必需；系数域在 0.2 只有 $\mathbb{Q}$，0.4 加可选角色 `coefficients` | 各自可扩展；错误带 span；冻结用例 `algebra/mp-at-in-ring-without-variables`（`Q[]:lex`、`1/2` 得 `1/2`，`kalyx/0.2/F04/T02` 的切片）写作空的 `variables` | `Q[x,y]:lex` 由重放框架拆成两项 |
| B 一个角色 `ring`，写作 `ring(lex, x, y)` | 新开始符号 | 一个操作数 | 0.4 的 $\mathbb F_p$、 $\mathbb{Q}(a)$、 $K(t)$ 都要改这一个产生式 |
| C 类型化字段 | `Vec<String>`、`MonomialOrder` | 无解析 | `Request` 依赖多元组件的类型 |

**负责人 2026-11-11 选 A（即推荐；Q18，确认题）。B、C 不采纳。受影响：** `kalyx/0.2/F04/T02` D2、D3、D4；`kalyx/0.2/F03/T06` D3。

**R2c 求导阶与 R2d 展开中心（Q19，确认题）。**

| 候选 | 做法 | 优点 | 代价 |
| --- | --- | --- | --- |
| A 角色 `order`、`center`，按 `input` 读入（推荐，负责人选定） | `order` 在 `f-diff` 中可选、缺省 1，规则同 Q13 (3)，`f-series` 的截断阶同名同规则；`center` 在 `f-series` 中必需，须为不含符号的精确项，可为 `pi/2`，含符号报 UnknownSymbol | 同一文法；中心可取闭式 | 文本 `4` 也要解析 |
| B 类型化字段 `Option<u64>`、`Rational` | 调用者给数 | 无解析 | 中心排除 $\pi/2$ |
| C 并入 `input` | `derivative(u, x, n)` 与级数形式 | 少一个角色 | `f-diff` 先建形式节点；级数形式越出 G1–G9 |

**负责人 2026-11-11 选 A（即推荐；Q19，确认题）。B、C 不采纳。受影响：** `kalyx/0.2/F02/T03` D1、D2；`kalyx/0.2/F02/T04` D1–D3。

**逐命令核对（r §6）。** 65 个命令都能表达（`names_input` 可为空，`mp-at` 在没有变量的环上的冻结用例也写得出），共用 19 个角色名：值 `point`、`order`、`center`、`inner`、`divisor`、`right`、`value`、`lower`、`upper`、`width`、`index`、`degree`、`embedding`；`binding`；`scope`；`variables`；`property`、`monomial_order`；`field`。`ineq`、`rel-*` 的 `input` 与 `right` 读条件，`contains`、`set` 与集合命令的读集合。冻结树的用法错误成为未知、重复或缺失角色的结果行，属预登记的“用法错误”一类。

**R3、R4、L1（核对，都满足）。** 文本操作数都经单一文法读入，`variable` 照 0.1 检查。`Settings` 仍为空记录；规则：settings 对所有操作同样改变语义，操作数是某一操作的数据，所以作用域是操作数。新界落到现有字段：阶、次数与根下标 → `max_exponent`；操作数个数与必需表角色的检查 → `max_work`；文本字节和 → `max_input_bytes`；作用域 → `max_storage_bytes`；嵌套操作 → `max_frames`（错误上的因果帧只是记录，不经 `enter_frame`，不计入）。字段仍为 9 个。

#### O1 结果的形状（Q20，确认题）

| 候选 | 做法 | 优点 | 代价 |
| --- | --- | --- | --- |
| A `Result<Settled<Answer>>`（推荐，负责人选定） | `Answer` 为 `#[non_exhaustive]` 枚举，每个值种类一个变体，`Answer::Term(Term)` 是 0.1 的唯一变体；`Outcome` 仍是结构体（R6），`result()` 返回 `&Result<Settled<Answer>>`；`Answer` 在 `kalyx::command`，不入根（同 `Settings`） | 保持约定 2；表 1 按类别映射，新变体不改表 1 | 点名 `Term` 的调用者要改 |
| B 通用结构记录 | `Answer { kind, parts }` | 一条序列化路径 | 提前做 0.3 X5 的值模型 |
| C `Outcome` 改成枚举 | `Value`、`State`、`Error` | 少一层 | 违反 R6；krepi 的 worker 要改 |

**负责人 2026-11-11 选 A（即推荐；Q20，确认题）。B、C 不采纳。规则：** 各操作返回的变体写在组件契约与操作名索引的“结果”栏；结果状态只有 `MathState`，功能的带数据状态（`Completeness`、`Truth::Unknown`）是答案的一部分；完备性为 Unsolved 仍是 `Ok(Value)`，Job 终态 `completed`。**受影响：** `kalyx/0.2/F00/T03` D2、D4；`kalyx/0.2/F08/T00` D3；阶段门第 15 项。

#### O2–O5 输出行（Q21，实质题）

共同规则不变（UTF-8、制表符分字段、第一个字段定字段数、按字节计费、不出半行）。另守对 kosmo 的答复 3 第 4 项：新的结果种类按名写出；已发布种类的字段数与各字段的写法都不变；新信息以新的行种类或行尾的新字段出现。kosmo 0.1 解析 `error` 行：`kosmo/0.1/F01/T01` D3 把第 6 字段的 span 映射回节点，`kosmo/0.1/F02/T00` D3、D4 按 10 种错误种类显示、字段数不对时显示为内部错误，所以这一行的字段数与第 6 字段的写法都不能改。

| 候选 | 行种类与字段 | 0.1 的行 | 代价 |
| --- | --- | --- | --- |
| A 发布过的行种类冻结，新信息加新种类（推荐，负责人选定） | `value`（5）、`state`（5）、`error`（11）的字段数与写法都不变；新增 `answer`（8），用于项以外的值种类；新增 `error-at`（12），用于下标不为 0 或带嵌套帧的错误，第 2–11 字段同 `error`，第 12 字段 LOCATION | 逐字节不变（会签修订后按栏，见下） | 五种行；读错误的程序要认两种行 |
| B 各种类追加字段 | `value` 成 8 字段，`error` 加 OPERAND、CHAIN 成 13 字段 | 末尾多出 `-` | 0.1 的行字节变了（kosmo 0.1 的字段数核对、脚本）；与对 kosmo 的答复 3 第 4 项“字段数不变”相反 |
| C 一个结果一组行 | 头行后接 `condition`、`frame` 等接续行 | 不变 | 打破“一个请求一行”，表 1、回退与 krepi 的输出队列都要改 |

**负责人 2026-11-11 选 A（即推荐；Q21，逐题作答）。B、C 不采纳。** 会签修订使 Q21 的读法按栏收窄。题面与上表 A 行的“0.1 字节不变”原是相对于 B（追加字段）说的行格式，现写作：已发布种类的字段数与各栏写法不变；R02 的 58 行的结果、行种类、字段数与消息以外的各栏与 `v0.1.0` 写出的相同，9 条错误行不承诺消息（下文“哪种行”；负责人 2026-11-11 接受，`ANSWERS.md` 第二节第 2 题）。LOCATION 的 `decimal` 与帧名字符集按答复写定，属细化。

`answer` 行：1 `answer`；2–4 三个版本；5 KIND，值种类表中的名字；6 TEXT，值的显示；7 CONDITION，G3 写法（函数值的条件为真写 `true`，没有条件部分写 `-`）；8 ASSUMPTIONS，R2a 写法（没有作用域部分或没有事实都写 `-`）。TEXT 按输入文法或该种类写明的显示文法解析（D3 (1)）；CONDITION、ASSUMPTIONS 按 `condition_input`、`scope_input` 读回。

`error-at` 行：1 `error-at`；2–11 与 `error` 行的第 2–11 字段同义、同写法（三个版本、种类、span、限额、范围、允许值、数量、消息），读 `error` 行的程序按同一位置读这 10 栏；12 LOCATION：

```text
location = operand , { ">" , frame } ;
operand  = decimal ;                (* the operand index of frames()[0]; 0 is input *)
frame    = name , "#" , decimal ;   (* frames()[1..]: a nested operation or step, its operand index *)
name     = ? [a-z][a-z0-9-]* : an operation of the dispatch table
             or a name of the fixed list of nested categories ? ;
decimal  = ? ASCII digits without a sign, separators or leading zeros,
             written as the versions are ? ;
```

LOCATION 只含十进制数、`>`、`#` 与库定义的名字，不必转义；0.2 分派表命令清单的 65 个名字都合上面 `name` 的写法：以 ASCII 小写字母开头，只含小写字母、数字与 `-`。

- **哪种行。** 位置为“下标 0、没有嵌套帧”或没有位置的错误照旧写 `error` 行，所以 0.1 的错误行的字段数与各栏写法都不变；其余错误写 `error-at` 行。错误消息的措辞照 `docs/semantics.md` 不属接口：`fcda051` 上提到 “this release” 或 “a later release” 的消息有 5 条（非默认 settings、未知操作、变量为保留名、保留名、函数调用），后 4 条在 0.2 不再成立、要改写（未知操作的消息列举本版本的操作，`pi`、`i` 在 0.2 是常量，调用在 0.2 有意义），所以“0.1 的行逐字节不变”只能按栏限定。R02 的 58 行：结果、行种类、字段数与消息以外的各栏都与 `v0.1.0` 写出的相同（负责人 2026-11-11 已定，`ANSWERS.md` 第二节），证据是 `kalyx/0.2/F00/T03` D1 的现有重放（规范形、错误种类与限额字段），显示文本与 span 由显示规则与 span 规则保证；未采纳的做法是消息也在内，以 `v0.1.0` 写出的 58 行作黄金字节，经 `kalyx/0.2/F00/T03` D5 写成契约需求，并为 R02 在契约的“The answer vectors”一条、Testing obligations 第 5、9 条与 `docs/semantics.md` 的 Messages 一条开例外（R02 的 9 条错误都不经上述 5 条消息）。这是 kalyx 自己的承诺，不是 krepi 的依赖；按答复第 8 项 (2)，其改动仍列为会签项（D4 分工第 4、5 条）。例：第 1 个附加操作数的字节 0..3 处的错误，span 栏 `0..3`、LOCATION `1`；未知角色（第 2 项），span 栏 `-`、LOCATION `2`；`rel-and` 的左关系在 `ineq` 中出错，span 栏 `3..5`、LOCATION `0>ineq#0`。
- **与 `frames()` 的对应。** `Error` 新增 `frames()`，返回 `&[CauseFrame]`，外层在前。第一帧由命令入口加上，记请求的操作与出错操作数的下标（第 3 步的表项、第 7 步读入的操作数，或操作本身归到某一操作数的错误）；与操作数无关的错误（settings、操作名、缺失角色、字节和、变量）没有帧；直接调用库函数的错误没有帧。LOCATION 的 `operand` 即 `frames()[0]` 的下标（它的操作名就是请求的操作，不写出），其余帧是嵌套帧，依次写作 `>name#下标`。帧（入口加的帧与嵌套帧）只是错误上的记录，不经 `enter_frame`，不计费、不占 `max_frames`，0.1 请求的工作量与行字节都不变（会签稿第 2 项）。
- **span 的基准。** `span()` 相对于最内层帧所指操作数的文本；没有帧，或只有下标为 0 的入口帧时，即 0.1 的 `input`。
- **`CauseFrame`。** `#[non_exhaustive]` 记录，只含帧名与操作数下标，放在 errors 组件（`src/error.rs`），见 Q23 (1)。帧名只取分派表中的操作名或库内固定的类别名清单，从不取绑定名、变量、请求中的角色名或 0.3 的用户函数名；帧与消息都不含调用者给的文本（D4 回退步骤）。嵌套类别清单由 `kalyx/0.2/F00/T03` 开工记录冻结（0.2 预计，帧名的来源随注，r §3.6：读第 $k$ 个操作数出错、绑定值出错（`subs`、`f-subs`、`msubs`），若成为类别，取类别名；`rel-and`、`rel-or`、`rel-not` 的关系经 `ineq` 判定，取操作名 `ineq`；`alg-at` 经代数数求值、`field-value` 经复嵌入、`contains` 经成员判定，这三步在分派表命令清单中没有同名操作，预计取类别名，开工记录若把某一步写成对分派表中某个操作的调用，就取那个操作名），清单同时给出嵌套帧的最大个数 $d$，它与输入、与限额都无关，成立条件见 D4 回退步骤。
- 0.3 的 O-CLI 的“span 相对整行”由（下标，偏移）换算。

**受影响：** `kalyx/0.2/F00/T03` D2、D3；`kalyx/0.2/F02/T02` D1；各能力行 CS 的 P0 显示；kosmo 的 `kosmo/0.1/F01/T01` D3、`kosmo/0.1/F02/T00` D3、D4（升级到 0.2 的 kalyx 时多认 `answer`、`error-at` 两种行；0.1 锁定 `v0.1.0`，不受影响）。

#### O6 `eval` 遇到常数与调用（Q22，实质题）

| 候选 | 做法 | 优点 | 代价 |
| --- | --- | --- | --- |
| A 返回不含自由符号的规范项（推荐，负责人选定） | 含自由符号照旧报 UnknownSymbol；否则以规范项作答：`eval i*i` 得 `-1`，`eval i^3` 得 `-i`（ADR-0037 的 R10 只约简 $i^k$），`eval (1+i)^2` 原样得 `(1 + i)^2`（和的幂不展开，同 ADR-0037 D3-e 登记的负例），`eval sqrt(2)`、`eval sin(1)` 原样，`eval piecewise(true, 7, 1/0)` 得 `7`，`eval log(0)` 报 OutsideDomain，`eval true` 报 UnknownSymbol | 精确，不倒置层次；0.1 的结果不变 | `eval sin(1)` 原样返回，用户可能期待一个数；`(1 + i)^2` 不化为 `2*i` |
| B 只给有理数，其余得 Unevaluated | `eval pi` 得 `state` 行 | 字面义 | `2*i` 也得 Unevaluated |
| C 代数的闭式项求为代数数 | `eval sqrt(2)` 得实代数数 | 判等有依据 | 项核心依赖 `kalyx/0.2/F06`，与 ADR-0037 D3-e 相背 |

**负责人 2026-11-11 选 A（即推荐；Q22，逐题作答）。B、C 不采纳。** 闭的形式节点（`substitute(x^2, x = 2)`）在 A 下原样返回，是否改为 Unevaluated 交 `kalyx/0.2/F02/T00`。**受影响：** `kalyx/0.2/F02/T00` D3；`kalyx/0.2/F00/T03` D1、D5；阶段门第 6 项。

#### D2 随附确认（Q23，确认题）

负责人已确认（Q23）；(1)、(6) 按 krepi 的答复细化（`cosign/RESPONSE.md`）。(1) 名字与模块：`Answer`、`Operand` 放在 `kalyx::command`，同 `Settings`，都不入根（根上的命令入口名字只有 `Request`、`Outcome`、`execute`）。因果帧的记录取 kalyx 内唯一的名字 `CauseFrame`：`kalyx::context::Frame`（`src/context.rs:97`，`enter_frame` 返回的令牌）已占 `Frame`，ADR-0025 R6 也把 `Frame` 列为进入 kalyx 时要改成唯一名的通用名。`CauseFrame` 放在 errors 组件（`src/error.rs`）：`Error::frames()` 在那里定义，若返回 `kalyx::command` 的类型，result-states 核心所在、按可证明子集写的模块（`kalyx/0.2/F00/T03` D3）就要依赖命令入口，层次倒置。后果：errors 契约规定根上再导出该组件的每个公开项，所以 `api/root-names.txt` 加 `CauseFrame` 一行，名单测试随之更新（`kalyx/0.2/F00/T03` D4）；`CauseFrame` 只含帧名与下标、只有构造与访问器，与 `Error` 同在 result-states 核心所在的模块，按可证明子集写，子集模块清单不增项。另一做法（Q23 的 C：放在 `kalyx::command`、根名单不变，但接受 errors 依赖 command）不采纳。(2) `max_input_bytes` 读字节和（逐个核对的另一做法即 Q23 的 B，不采纳）。(3) 确定性：结果只经操作数下标与同一可重复角色的次序依赖表序。(4) 交下游、不改本 ADR：`mp-at` 的值个数不符（`kalyx/0.2/F04/T02`，建议 Syntax）；根下标越界（`kalyx/0.2/F06/T01`、`kalyx/0.2/F06/T02`）；`number-field` 的嵌入写法（`kalyx/0.2/F06/T03`）。(5) 0.2 的命令行程序只到达读 `variable` 与 `input` 的命令，README 写明（`kalyx/0.2/F08/T00` D4）。(6) 0.2 的嵌套帧最大个数 $d$ 与输入、与限额都无关（成立条件见 D4 回退步骤），由 `kalyx/0.2/F00/T03` 开工记录冻结，以后增加嵌套类别或改变 $d$ 按 D4 分工第 4 条会签；0.3 的用户函数使帧深度随输入增长时回退行是否仍写得出，登记为 0.3 O-PRG 实例化时复核，改动回退步骤的按 D4 的常设规则会签。

### D3 值种类表的规则（Q24，确认题）

不需选择的规则（r §3.9）：(1) 每行一个值种类：名字（小写 ASCII 与 `-`，即 KIND，不改名、不复用）、层次（答案或项中的形状）、组件、行种类、有无条件与作用域部分、P0 显示测试名，以及“显示文本的读法”一栏，二者必居其一：“输入文法可读回”，写往返测试名；或“显示文法”，写它在 `docs/semantics.md` 或组件契约中的位置与解析测试名（V3 的复合种类 `divrem`、`gcdex`、`root-list` 等没有输入写法，走这一种）。所以每个值种类的显示文本都可解析（对 kosmo 的答复 3 第 1 项）；值模型与编码另在 0.3（X5、X7）。(2) 交付它的任务在同一 PR 中加行（共用判据 CS，级 1，不会签）；`Answer` 的每个变体恰有一行，由测试核对。(3) 起始版本由 `kalyx/0.2/F00/T03` D4 建立：答案 `term`，项的形状数、符号、幂、积、和；收尾由 `kalyx/0.2/F08/T00` D3 以“文件 @ 提交与条数”冻结，即 0.3 的 X5 登记与 X7 编码待办。(4) 公开枚举一律 `#[non_exhaustive]`，例外只有 `ZeroTest`。(5) 显示规则写在组件契约，表中只链接。

| 项 | A（推荐，负责人选定） | B | C |
| --- | --- | --- | --- |
| V1 粒度 | 每个有显示规则的种类一行，标明答案或项中的形状，同 `kalyx/0.2/F02/T00` D5、`kalyx/0.2/F06/T01` D4 的列法 | 只列 `Answer` 的变体 | 按 Rust 类型 |
| V2 位置 | kalyx 文档中一处表（位置由 `kalyx/0.2/F00/T03` 开工记录写定），测试核对 | 另加机读名单 | 只靠审阅 |
| V3 复合结果 | 每种一个种类（`divrem`、`gcdex`、`root-list` 等） | 通用的元组种类（提前做 X5） | — |

**负责人 2026-11-11 在 V1–V3 都选 A（即推荐；Q24，确认题），上列 5 条规则一并确认。B、C 不采纳。** 另：`docs/architecture.md:187` 与 `:289` 的“value kinds”（都指等级 0–6）改称“value classes”（D5），以免与值种类表的“value kind”相混；`:1085`、`:1106` 是值种类本义，不改。**受影响：** `kalyx/0.2/F00/T03` D4；`kalyx/0.2/F08/T00` D3；阶段门第 6、15 项。

### D4 命令入口契约受到的影响与分工

krepi 侧的不变量与逐项影响见 r §1–§2 与会签稿第二节。可能触及 krepi 代码的只有 `result()` 的类型与新行种类；krepi 答复：worker 不点名 `Term`、`Answer` 的变体、带类型参数的 `Settled<…>` 与 `FaultKind` 的变体，不用 glob 导入（问 A），Job 与 worker 只按字节转发行（问 B），所以两者都不触及。下文按 krepi 的答复修订（第 2 版），逐条处理见 `cosign/RESPONSE.md`；krepi 2026-11-11 确认会签成立（`cosign/CONFIRMATION.md`），D4 与会签稿再按其 3 条不影响会签的建议修订了措辞。D4 是会签稿第一节第 4–8 项的缩写，第 1–3 项在 D2 的 R1、O1、O2–O5；D4 的条文以会签稿的最终措辞（`final/COUNTERSIGN.md` 第一节）为准，措辞不一时以它为准。

#### 表 1（Q25，确认题）

| Outcome | 行 | Job 终态 |
| --- | --- | --- |
| `Ok(Settled::Value(answer))`，任一变体 | `value`（项）或 `answer` | `completed`，附行 |
| `Ok(Settled::State(state))` | `state` | `completed`，附状态 |
| `Err`，任一 `Fault(_)`，含以后的故障种类 | `error` 或 `error-at`；剩余工作量或输出不够时在请求自己的 context 下没有 | `failed`，附行 |
| `Err`，`ResourceLimit` | 同上，带限额 | `failed`；不停止 Job |
| `Err`，`Cancelled` | 在请求自己的 context 下没有 | `cancelled`（经 `cancel_requested`） |
| `Err`，`DeadlineExceeded` | 同上 | `resource_exhausted`；已进入 `cancel_requested` 的取 `cancelled` |
| `serialize` 在请求自己的 context 下失败 | `Err` 的回退行；值与状态没有 | 其错误是请求的错误 |

**负责人 2026-11-11 确认（即推荐；Q25，确认题）；表 1 逐变体列出的 B 不采纳。** 与 0.1 的 7 行一一对应，只把“值”一行推广到任一答案、“行”一栏加 `answer` 与 `error-at`。表下的“No other states”“Cancelled requests in krepi”“Forced stop”三段与“Cancellation first”一节原样保留。表 1 要改（级 2、会签）的情形写成可机械核对的条件（问 C）：新增 `ErrorKind` 在 `Fault` 之外的变体，即 `class()` 为 Context 的种类；新增 `Settled` 的变体；改变某个现有类别到终态的映射，如让某个资源限额改为停止 Job；新 `FaultKind` 的 `class()` 不是 Input 或 Internal。所以本意要得到 `resource_exhausted` 的情形（如将来的“内存耗尽”）不能作为 `FaultKind` 加入。新 `Answer` 变体、新 `MathState` 变体与 `class()` 为 Input 或 Internal 的新 `FaultKind` 都落进现有类别，不改表 1。

#### 表 2（Q25，确认题）

**负责人 2026-11-11 确认（即推荐；Q25，确认题）。** 分工不变（9 个字段由 kalyx 执行，真实内存与 CPU 时间由 krepi 的资源作用域，截止与取消两方共同，请求大小由 host 限定）。三处改写：检查点一栏按类别写（如 `max_exponent`“每个指数、次数与阶”），组件的具体检查点写在各自契约；`max_input_bytes` 读全部文本操作数的字节和：操作数表非空时入口在读入第一个文本操作数之前核对，不是计费点；表为空时照 0.1 由解析器核对 `input`，0.1 的请求行为不变（R1 第 6 步，含溢出的写法）；请求字段一行加操作数表（每项计 1 单位，签名中每个必需的表角色在缺失检查之前计 1 单位，角色名至多按最长的角色名比较）。**检查点的位置：** 能力任务新加的检查点须是计费点，或在该请求的第一个计费点之后；不是计费点、又可能早于第一个计费点的检查（如字节和若移到表的计费之前）改动“在第一个计费点之前失败”的清单，属会签清单 B5 组，按级 2 会签。

#### 多请求规则与回退步骤（Q26，确认题）

**负责人 2026-11-11 确认（即推荐；Q26，确认题）。只禁回显操作数文本的 B 不采纳。** krepi 答复后细化了清单的写法与回退论证，两者仍都不改。

- **多请求规则不改。** “在第一个计费点之前失败”的清单不加新项：操作数表的每项先计 1 单位再查角色，签名中每个必需的表角色先计 1 单位再查是否出现（R1 第 3、4 步），角色错误与缺失都在计费点之后，取消已置时报 `Cancelled`。契约“截止与取消”一段把清单按请求类别写：
  - 表为空、签名没有必需表角色（含 R02、0.1 的三个操作，以及只读 `input` 与可选角色的新操作）：照 0.1，即非默认 settings、未知操作、不合法或保留的变量、超过 `max_input_bytes` 的 `input`；空 `input` 照 0.1 在解析器对输入末尾计费之后失败，取消优先；
  - 表非空（第一个计费点是表的第一项），或表为空而签名有必需表角色（第一个计费点是第 4 步的第一次计费）：只有非默认 settings 与未知操作。

  证据写进契约的需求：`a_request_that_fails_before_its_first_charge_reports_its_own_error` 补两例表非空的情形，即表非空、操作未知照旧报 `Unsupported`；表非空、变量不合法时变量在表的第一项计费之后才查，取消已置时报 `Cancelled`。
- **回退步骤不改。** 安全论证改写为五条：
  1. **错误行不含调用者给的文本。** 错误行不含显示文本。错误消息与 `ResourceLimit` 的 `Parameter(name)` 都不得含调用者给的任何文本，即操作名、变量、角色名与操作数文本；指向文本由 span 与 LOCATION 完成；否则未知角色的消息若带出角色名，长度同样无界。`fcda051` 上库内的消息都是固定文本，唯一的拼接是 `ResourceLimit` 的消息后接限额名（`Error::resource_limit`）。参数名可以由调用者传入：`Context::check_parameter(&self, name: &str, allowed: u64, value: u64)` 是公开的；库内还可以绕过它，经 crate 内可见的 `LimitExceeded::new`（`src/error.rs:333`）与 `Error::resource_limit`（`:220`）直接构造参数限额。所以规则落在库内构造 `LimitId::Parameter` 的每一处（经 `check_parameter` 或 `LimitExceeded::new`）：每一处只用一张固定清单中的参数名（以 ASCII 小写字母开头，只含小写字母、数字与 `_`），清单写在命令入口契约的回退一节，随第一处构造建立，由测试或审阅核对。`fcda051` 上库内的非测试代码没有这样的构造：`check_parameter` 只由 `src/command/tests.rs` 与 `tests/context.rs` 调用，`src/error.rs` 的测试 `a_request_parameter_limit_names_the_parameter` 经 `LimitExceeded::new` 直接构造；host 自己调用得到的错误不进 kalyx 的 outcome。
  2. **帧数的界 $d$ 与输入、与限额都无关。** $d$ 是嵌套帧（`frames()[1..]`）的最大个数，由 `kalyx/0.2/F00/T03` 开工记录随嵌套类别清单冻结。它不取 `max_frames`：错误在请求自己的 context 下产生，那里的 `max_frames` 由调用者设定，是任意 `u64`，而回退行在 `Limits::new()` 下写。成立的两个条件写进契约：(i) 嵌套类别沿同一条错误链不重入，所以 $d$ 不超过嵌套类别的个数；(ii) 按语法嵌套的层次不加帧，一个操作数内部的嵌套只由 span 指出，帧只在一个操作经库内固定的步骤进入嵌套类别时加上。0.3 的用户函数若使嵌套随输入递归，(i) 不再成立，按常设规则会签。
  3. **帧名只取库内的名字。** 嵌套的步骤是分派表中的一个操作时，帧名取它的操作名；不是时，取库内固定的类别名清单中的名字；从不取绑定名、变量、请求中的角色名或 0.3 的用户函数名。0.2 预计的类别与各自帧名的来源见 O2–O5 的 `CauseFrame` 一条，会签稿第 7 项第 3 条列成表。类别名清单随嵌套类别清单冻结，写进命令入口契约；类别名不与操作名重名，以后新增的操作也不取类别名。帧名合 O2–O5 中 LOCATION 文法的 `name`：以 ASCII 小写字母开头，只含小写字母、数字与 `-`；下标照版本的写法写十进制。
  4. **字节上界。** 一个 `error-at` 行至多 $B = 181 + K + Q + M + 20 + d \cdot (N + 22)$ 字节，`error` 行更短。181 是第 1 栏 `error-at`（8）、三个版本（各至多 20 位，共 60）、span（至多 42）、范围（至多 9）、允许值（至多 20）、数量（至多 30）与 11 个制表符加 1 个换行（12）； $K$ 是最长的错误种类名； $Q$ 是限额栏的最长写法（`Field(max_storage_bytes)` 24 字节与 `Parameter(` 加最长参数名加 `)` 中的大者）； $M$ 是转义后最长的消息； $20 + d \cdot (N + 22)$ 是 LOCATION， $N$ 为最长的帧名（0.2 分派表命令清单中最长的是 `complex-minpoly`，15 字节）。这与 krepi 答复的式子（固定栏 + $M$ + 20 + $d$ ×（最长分派名 + 22））逐栏相符；固定栏即 $181 + K + Q$，在 0.1 的种类与限额下为 223 字节。契约写出这个式子与各量的当前值，并写明 $B \le$ 65,536（默认 `max_output_bytes`）；回退行每字节计 1 个工作单位，所以也在默认 `max_work` 100,000 之内，新 context 下不报 `Cancelled` 或 `DeadlineExceeded`。能力任务可以加长消息、新增更长的错误种类名、给参数名清单加名字，只要分工第 4 条所列的全部条件（回退步骤第 1 条、条件 (i)、(ii)、帧名的来源与这个不等式）都仍成立，不会签； $B$ 的各量与输入无关，正依赖第 1 条。帧名与 $d$ 随嵌套类别清单冻结，增加嵌套类别要会签（分工第 4 条）。
  5. **证据（写进契约回退一节与随机请求一节的需求）。** 最深的链恰为 $d$ 个嵌套帧；深嵌套的输入（如 1,000 层括号或条件，`max_depth` 调大）嵌套帧不超过 $d$；随机请求测试 `ten_thousand_random_requests_never_panic` 断言每个 `Err` outcome 在 `Context::new(Limits::new(), CancelFlag::new())` 下都写得出一行，嵌套帧不超过 $d$（0.1 的测试只在请求自己的 context 下写不出时才写回退行）；库内每一处构造 `LimitId::Parameter` 的地方（经 `check_parameter` 或 `LimitExceeded::new`）只用清单中的名字。尚未交付的部分按三点补齐，都经契约与 `kalyx/0.2/F00/T03` 开工记录写明，不改任务行（负责人 2026-11-11 已定；三点按 krepi 确认时的建议 2）：嵌套类别所属的操作多在 `kalyx/0.2/F00/T03` 之后交付，交付该操作的任务补上那一类的例子，并把该操作加进随机请求测试的生成器（否则“嵌套帧不超过 $d$”对它是空的），补齐之前契约在“Current deviations”一节列出缺的例子与生成器中缺的操作；“1,000 层条件”一例不属于嵌套类别，在条件文法（`kalyx/0.2/F02/T00`）交付之前同样列入“Current deviations”，由该任务补上；这些偏差在 `v0.3.0` 打出之前清空，未清空时在通知中告知 krepi（见“通知事项”）。

#### 契约的分工（Q27，确认题，逐题作答；负责人决定 10 的条文）

**负责人 2026-11-11 确认对决策 8 的扩展（即推荐；Q27，逐题作答）。B、C 不采纳。** 会签修订改变了 Q27 题面的范围，负责人 2026-11-11 接受（`ANSWERS.md` 第二节第 3 题；`cosign/RESPONSE.md`“对负责人已答题目的影响”）：(1) 第 4 条：题面中级 2、不会签的新开始符号与新 `FaultKind` 加了约束，改变 R02 的结果与承诺范围内的各栏、或改变已发布版本接受的输入的结果与行字节的，要会签；新 `FaultKind` 的 `class()` 限于 Input 或 Internal；新检查点不得早于第一个计费点；增加嵌套类别或改变 $d$ 要会签；加长消息、新增更长的错误种类名、给参数名清单加名字，在第 4 条所列的全部条件下不会签。同时，题面级 1 的“任何已发布请求”收窄为“以已发布版本中已有的操作名发出的请求”，所说的行字节不含错误行的消息栏。(2) 第 5 条：会签清单补入 B 组 6 组与 A 组的 R02 一项。(3) 第 6 条：再会签条件由“0.3 若再改，再会签一次”扩为常设规则。三处都不改决策 8 的分工（kalyx 写契约、krepi 会签、负责人批准），改的是会签的范围与时限。题面“13 个能力行都不必再会签”的结论不变，但成为有条件的结论（第 4 条、“后果”）。

1. 命令入口契约只写：`Request`、`Operand`、`Settings`、`Outcome`、`Answer` 的形状；检查次序与操作数表规则；操作名索引；结果、行（字节在 `docs/semantics.md`）、计费与有界输出、确定性、截止与取消、表 1、取消优先、多请求规则、表 2、回退步骤（含嵌套类别清单、类别名清单与参数名清单）、根名单、分配检查。
2. 操作名索引每个操作一行：名字、组件契约的链接、签名（角色名、必需或可选及缺省、可重复、开始符号；参数个数由签名给出）、结果变体、首次出现的版本（对 kosmo 的答复 1：供 kosmo 的静态表机械对照）。`eval` 指向项核心契约，`expand`、`diff` 指向多项式契约。
3. 各操作的读取、步骤、结果与错误次序写在所属组件的 `contract.md`。
4. 不会签的改动及其约束。级 1、不会签、不经负责人批准：新增操作（索引加一行、组件契约加一节）；改 0.2 新增的、尚未随标签发布的操作的签名或结果；登记新值种类与 `Answer` 变体。决策 8 只给“新增操作只在索引加一行”级 1，后两项是本 ADR 对决策 8 的扩展，负责人 2026-11-11 已确认（Q27）；`eval`、`expand`、`diff` 的签名或结果的改动不在级 1 之内。级 2 评审、不会签：新开始符号或写法（解析器）；新 `FaultKind`，其 `class()` 为 Input 或 Internal。能力任务新加的检查点须是计费点或在第一个计费点之后（表 2）。回退步骤中的量：回退步骤第 1 条（消息与 `Parameter(name)` 不含调用者给的文本，参数名取自固定清单）、条件 (i)、(ii)、帧名的来源与 $B \le$ 65,536 都仍成立时，加长消息、新增更长的错误种类名、给参数名清单加名字、更新契约中 $K$、 $Q$、 $M$ 的当前值，随所在改动的级别评审，不会签；嵌套类别清单（含类别名清单）与 $d$ 由 `kalyx/0.2/F00/T03` 开工记录冻结（Q23 (6)），增加嵌套类别或改变 $d$ 是回退步骤的改动，按第 5 条会签；0.2 预计的类别都在冻结时列入，交付其操作的能力任务只补例子，并把该操作加进随机请求测试的生成器（回退步骤第 5 条）。约束（这里的行字节不含错误行的消息栏，消息的措辞不属接口；R02 的范围见 O2–O5）：这些改动都不得改变 R02 的 58 行的结果与承诺范围内的各栏（一个新 `FaultKind` 可能改变错误行的种类栏，一个新写法可能改变某条输入的读法），也都不得改变已发布版本接受的输入（得到值或状态的请求）的结果与行字节；级 1 的改动还不得改变已发布请求的结果与行字节。“已发布请求”指以已发布版本中已有的操作名发出的请求；不这样限定，级 1 的第一项“新增操作”本身就改变已发布的请求，13 个能力行每加一个操作都要会签，与决策 8 相反。已发布版本中因未知操作报 `Unsupported` 的请求（如操作名为 `simplify` 的请求，消息见 `fcda051` 的 `src/command/dispatch.rs:51`），在加入该操作后得到值或另一种错误，不在此列；未知操作的消息列举本版本的操作，随分派表改变；R02 中没有这类请求。改变其中任一项的，按第 5 条会签。已发布版本报错的输入在新写法下得到值或另一种错误，属 D1 的只增不改，也不在此列（如 `eval sin(x)` 由 `Unsupported` 变为 `UnknownSymbol`，G1 (8)）；krepi 答复照字面要求“任何已发布请求”也约束新写法，那会使 D1 计划中的改义都要会签，所以本条把范围写定；krepi 在确认轮接受（`cosign/CONFIRMATION.md` 第四节第 2 条）。
5. 会签清单，按级 2、经 krepi 会签与负责人批准。A 组：`Request`、`Operand` 的字段，`Outcome` 的访问器（`Outcome` 的字段是私有的），`Answer` 的类别结构；行种类的集合、各种类的字段与 LOCATION 的写法；表 1 的类别；表 2 的分工；多请求规则；回退步骤（含回退步骤第 1 条、条件 (i)、(ii)、帧名的来源、嵌套类别清单（含类别名清单）与 $d$，以及 $B \le$ 65,536；第 4 条所列的量的增改不在此列）；检查次序；R02 的 58 行的结果与承诺范围内的各栏（第 1 版第 4 条已说改变它们要会签，本条第 2 版写入；krepi 不比跨版本字节，所以不是 krepi 的依赖，列入是按答复第 8 项 (2)）。B 组（问 G）：
   1. 行的共同规则：一个请求一行；以制表符分隔，以换行结束；转义；版本写十进制；不出半行；计入的输出恰为行长（`kalyx/0.2/F00/T03` D2 的“输出前估算大小”不改变这一点，见“需要改写的判据措辞”）；同一 outcome 在任何 context 下字节相同。
   2. `execute(&Request, &mut Context) -> Outcome` 与 `serialize(&Outcome, &mut Context) -> Result<Vec<u8>>` 的签名与“库不自建 context”；`Outcome` 的访问器与 `Error::kind()`；host 所用公开名（问 A 所列：`Request::new` 与三个版本修改器，`execute`、`kalyx::command::serialize`，`Context::new`、`with_observers`、`with_deadline`、`with_timeout`，`Limits` 与它的设定方法，`CancelFlag`、`MonotonicClock`、`Clock`、`CancelProbe`）的删除、改名或改签名。`execute` 文档中的 `publish`、`run_job` 示例（`src/command.rs`，契约“The deadline and cancellation”一节同文）保留写法，作为这组名字仍能编译的机械证据。
   3. 确定性规则。
   4. `vectors/r02.tsv`：路径、七栏格式与 58 条的内容（`fcda051` 上与 `f9ca441` 上的文件相同；`kalyx/0.2/F00/T00` D5、`kalyx/0.2/F08/T00` D4 也要求它与 `v0.1.0` 上的逐字节相同）。
   5. 截止与取消：每个计费点先查取消、再查截止、再查工作量；超出上界 $\max(4032, L)$（ $L$ 为 context 契约所定义）；“在第一个计费点之前失败”的清单；`Context::new`、`with_observers`、`with_deadline`、`with_timeout` 的语义与 `MonotonicClock` 的副本共享原点；`Limits` 的 9 个字段与 `Limits::new()` 的默认值。这一组并入本清单，context 契约开头只加一行，指向命令入口契约开头的“Co-signed”一段，即本清单所在之处，不另写条件（D5 的落点第 7 条）；清单本身由 `kalyx/0.2/F00/T03` D5 写进那一段。
   6. `ErrorKind` 在 `Fault` 之外的变体集合；`Settled` 的变体集合；新 `FaultKind` 的 `class()` 只取 Input 或 Internal。
6. 常设规则（问 H）：契约开头的“Co-signed”一段写 0.1 与 0.2 两次会签及日期，列出第 5 条的会签清单，并写“`v0.3.0` 之后，任何版本改动会签清单中的任一项，都要在 krepi 锁定的那个标签打出之前会签”；0.3 在 `v0.3.0` 之前的改动同样在 `v0.3.0` 打出之前会签；kalyx 不预知 krepi 锁定哪个标签，按包含改动的第一个标签执行。

**会签。** 会签稿 8 项：请求形状、结果形状、输出行、表 1、表 2、多请求规则、回退步骤、分工（会签稿第一节）。第 1 版（`cosign/COUNTERSIGN.md`，sha256 `dae3628b…`）在草案交负责人之前发往 krepi 协调会话（`cosign/REQUEST.md`）；答复（`cosign/REPLY.md`）：8 项同意，5 处须改。第 2 版（`cosign/COUNTERSIGN-v2.md`，sha256 `0c000729…`）按答复修订，发一轮确认；krepi 2026-11-11 确认会签成立（`cosign/CONFIRMATION.md`，sha256 `dbbe33bc…`），另附 3 条不影响会签的建议。会签稿按这 3 条修订措辞，不改变会签的内容，最终措辞在 `final/COUNTERSIGN.md`（sha256 `a89988c8…`），所改之处列在它开头的“确认之后的措辞修订”。3 条建议在本 ADR 的落点：建议 1 在回退步骤第 4 条、分工第 4、5 条与“后果”；建议 2 在回退步骤第 5 条、分工第 4 条、“通知事项”与读法表 `kalyx/0.2/F00/T03` D5 一行；建议 3 在 D4 开头与 O2–O5“与 `frames()` 的对应”一条。`kalyx/0.2/F00/T03` D5 按最终措辞逐项对照，不一致时重新会签。

**通知事项（问 I，不是判据）。** kalyx 打 `v0.2.0` 时告知 krepi 会话，并在那时用 `checks/allocation` 的 profile 模式重测一次资源概况，记下 R02 各例的堆峰值与栈峰值，供 krepi 外推 `v0.3.0` 上的增长；0.3 若打 dev 标签也告知。打 `v0.3.0` 时，回退步骤第 5 条所列的偏差仍未清空的，在通知中告知 krepi 会话（krepi 确认时的建议 2）。kalyx 0.2 不为 worker 的映像大小与峰值设上限、不给估计，krepi 由 `krepi/0.1/F04/T07` 开工记录的增长假设与 `krepi/0.1/F06/T01` D1 的停止条件承担（问 I）。

## D5 的落点

批 2 的 kalyx PR 以中性说法写进 `docs/architecture.md`（第 1–6 条），并随带在 context 契约开头加一行指向（第 7 条），不写编号，相对链接失效为 0，私有仓库名 0 命中：

1. 开头的说明（`:3-12`）加一句，指向第 5 条的新一节。
2. “Kinds and order”（`:187`）与“Negative-exponent invariant”（`:289`）：“value kinds”改为“value classes”。
3. “Reserved names”（`:509-527`）：按 S3 写位置规则与位置表。
4. “Conditions”（`:477-507`）：加写法要点（调用形式的连接词、不结合的比较、单独的开始符号、条件开头的两记号前看与比较左侧 `true`、`false` 的括号）。
5. 新一节“Requests and results”，放在“Algebraic numbers”与“Context API”之间：(a) 文法扩展：一个文法、按角色选开始符号、读入时查调用表、条件头的两记号前看、只增不改与五条兼容约束；(b) 请求：操作数表、签名、检查次序、不回退、settings 与操作数之分；(c) 结果与输出行：`Answer` 的类别结构、已发布行种类的字段数与写法不变、新信息以新行种类出现（`answer`、`error-at`）、条件与作用域单列、位置与因果帧（帧名只取库内的名字，嵌套帧个数与输入、与限额都无关）、消息不含调用者给的文本；(d) 值种类表的规则，含每个值种类显示文本的读法一栏。
6. “At the command entry”（`:1368-1380`）：表 1 按类别；“In 0.1 …”一句保留为 0.1 的陈述，另写 0.2 的未知头与缺操作数报 Syntax、未知角色报 Unsupported。
7. context 契约（`docs/components/context/contract.md`）开头只加一行，指向命令入口契约开头的“Co-signed”一段：本契约哪些内容经 krepi 会签、改动时何时要再会签，写在那一段；不另写一份再会签条件，也不在这一行列举条目。这一行不在 `docs/architecture.md`，是同一 PR 的随带改动，不是 D5 判据的读法。“Co-signed”一段在 `fcda051` 上已有（0.1 的会签），会签清单 B5 组由 `kalyx/0.2/F00/T03` D5 修订命令入口契约时写进这一段；这一行只说内容在哪里，不说有哪些，所以在那次修订之前加入也不与命令入口契约矛盾。

## 需要改写的判据措辞

负责人 2026-11-11 选 A（Q28）：任务行一处都不改，本 ADR 的 PR 不带计划变更。会签修订之后仍是这样：嵌套类别的例子与 krepi 建议 2 的三点都经契约与 `kalyx/0.2/F00/T03` 开工记录落实（`ANSWERS.md` 第二节第 1 题）。下表只记读法：

| 判据或文字 | 读法 |
| --- | --- |
| `kalyx/0.2/F02/T00` D1“`tests/syntax.rs` 照旧通过” | 除 G1 (8) 所列断言“留给以后”的测试与用例（`tests/syntax.rs` 的 3 个测试，含 `failures_come_in_reading_order` 中 `:718` 的 `x(`）按 0.2 改写外照旧通过；`tests/syntax_properties.rs` 的读法模型与 `tests/command.rs` 的 `eval sin(x)` 一例随之改写（G1 (8)） |
| `kalyx/0.2/F02/T02` D1“绑定值解析失败” | 绑定的形状错误报 InvalidBinding，值内部的错误按值自身报（G4） |
| `kalyx/0.2/F04/T02` D2“按 ADR 作请求字段” | 角色 `variables` 与 `monomial_order`（R2b） |
| `kalyx/0.2/F00/T00` D3“字面量作用域操作数” | none 不给 `scope`；其余写作 `x: real`、`x: positive`、`x: negative` |
| `kalyx/0.2/F00/T03` D1–D4 | “照旧”指 R02 的 58 条与 0.1 接受的输入（得到值或状态的请求）的结果都不变，行字节按 O2–O5 所定的栏不变（错误行的消息栏除外，负责人 2026-11-11 已定）；0.1 报错、0.2 给义的输入按 D1 的只增不改（如 `eval sin(x)`，G1 (8)）。D1 中 R02 的“结果不变”照现有重放的读法：比规范形、错误种类与限额字段（命令入口契约“The answer vectors”），不比显示文本与消息。R02 的消息不在承诺之内（负责人 2026-11-11 已定），黄金字节的做法未采纳；“条件单列”即 CONDITION 栏；“因果帧”即 `Error::frames()`，“错误行的因果链与带操作数下标的 span”即 `error-at` 行的 LOCATION 与 span 栏；起始的值种类即 `term` 与项的 5 种形状 |
| `kalyx/0.2/F00/T03` D1“增加有序操作数表与类型化字段” | 类型化字段即 0.1 已有的 `operation`、`variable` 等，照旧；按 R2 总原则（Q16 的 A）不加新的类型化字段 |
| `kalyx/0.2/F00/T03` D2“输出前估算大小并按输出字节计费” | 计费按实际输出字节，一行计入的输出恰为它的长度（0.1 契约“Charging and bounded output”照旧，会签清单 B1 组）；估算只在写出之前使用，它可以是确切长度，也可以只用于预留缓冲，但不能因估算偏大使一个按实际字节写得下的行失败，表 1 中“剩余不够时没有行”的边界不变 |
| `kalyx/0.2/F00/T03` D5“与 `kalyx/0.2/F00/T01` 的会签稿逐表一致” | 逐项对照会签稿第一节的最终措辞（`final/COUNTERSIGN.md`；第 2 版经 krepi 确认，确认后按其 3 条建议修订措辞），含其中写进契约需求的证据：第 6 项的两例（`a_request_that_fails_before_its_first_charge_reports_its_own_error` 表非空的情形）、第 7 项的两例（最深的链恰为 $d$ 个嵌套帧；深嵌套输入的嵌套帧不超过 $d$）与随机请求测试的断言；这些是契约需求条目所列的测试，按契约 Testing obligations 第 1 条须有。嵌套类别所属的操作晚于本任务交付，或“1,000 层条件”一例要等条件文法时，见 D4 回退步骤第 5 条（列入“Current deviations”、加进随机请求测试的生成器、在 `v0.3.0` 之前清空）。负责人 2026-11-11 未取 R02 的黄金字节，D5 不含这一比对与相应的契约例外 |
| `kalyx/0.2/F00/T03` D4“没有输入写法的写‘随 0.3 的值编码’” | 另写显示文法的位置与解析测试名（D3 (1)）；值编码仍随 0.3 |
| `kalyx/0.2/F00/T01` D2“`Outcome` 推广为 `#[non_exhaustive]` 的结果枚举”（`kalyx/0.2/F00/T03` 交付栏“`#[non_exhaustive]` 的结果枚举”同） | 结果枚举即 `#[non_exhaustive]` 的 `Answer`，`Outcome` 仍是结构体（R6），`result()` 为 `&Result<Settled<Answer>>`（O1 的 A）；字面读法即 O1 的 C，不采纳 |
| ADR-0037 D2-b、D2-f 的显示例子 `3 where not(x > 0)`、`1 where x != 0` | 读作 `answer` 行的 TEXT 加 CONDITION 栏（`3` 与 `not(x > 0)`，`1` 与 `x != 0`）；kalyx 的显示不含 ` where ` |
| 阶段门第 15 项“目标全集的 `Value`” | 读作 `Answer` |

以后由实现任务改写的 kalyx 文字：`docs/semantics.md` 的 EBNF 与 Output lines、语法契约“calls with several arguments, release 0.5”一句、命令入口契约“request fields … no span”一句，各归其实现任务。负责人 2026-11-11 未取 R02 的黄金字节，所以命令入口契约“The answer vectors”一条、Testing obligations 第 5、9 条与 `docs/semantics.md` 的 Messages 一条都不为 R02 开例外。

## 与 ADR-0037 的一致

(1) 根下标从 0 起，`root(m, k)`、`croot(m, k)` 由原型的临时写法定为正式写法，主值根即调用 `sqrt`、`rootn`（G5–G7）。(2) 性质谓词与 `defined` 进入条件子语言，P0 的显示后再解析适用于条件；`stable` 不收，2 个源的 24 行按“值变为错误”登记（G3，Q4）。(3) 保留名逐个按位置列表（S3），`undefined` 只作分支（G2）。(4) 连接词为调用形式的 n 元写法，构造器排序、去重、展平后的显示就是规范写法，不引入依赖求值次序的写法（G3）。D2-a (5) 的类别不符在读入时报 `Fault(Syntax)`（S2）。

## 不采纳的方案

- **各项未选的候选**：表中 B、C 各行，“代价”即理由；G3 的单一开始符号；Q4 的先收 `stable(c, x)`；写法映射的两种另做法；R2 总原则的类型化字段。随附确认题与 D4 各题的其他选项：Q5、Q11、Q13、Q15、Q23 的 B、C，Q25、Q26、Q28 的 B，Q27 的 B、C（选项见 `final/QUESTIONS.md`）。
- **`error` 行第 6 字段推广为位置**（`1:0..3`、`0>ineq#0:3..5`）：字段数虽不变，但改了已发布字段的写法，与对 kosmo 的答复 3 第 4 项相反，kosmo 0.1 的 span 解析也读不了（O2–O5）。**按 `is_` 前缀而不按后跟 `(` 判定谓词**：性质清单加名字时已接受的比较改义（G3）。**回退行按 `max_frames` 取帧数上界**：该界由调用者设定，不可靠（D4）。**字节和用饱和加法**（krepi 的建议）：饱和后的和在 `max_input_bytes` 为 `u64::MAX` 时会通过核对，改用检查加法，溢出报 `Bound(u64::MAX)`（R1 第 6 步）。**分工第 4 条的“任何已发布请求”照字面约束新写法与新 `FaultKind`**：D1 计划中 0.1 报错的输入改义（如 `eval sin(x)`）都要会签；改为约束 R02 与已发布版本接受的输入（D4）。**R02 的消息也在承诺之内、以 `v0.1.0` 写出的黄金字节比对**（krepi 给的第一种做法；负责人 2026-11-11 未取）：要为 R02 在命令入口契约的三处与 `docs/semantics.md` 的 Messages 一条开例外，而 krepi 与读行的程序都不依赖消息（O2–O5）。**问 G 第 5 组只在 context 契约开头另写再会签条件**（krepi 给的另一做法）：两处条件会分叉，取并入会签清单、context 契约只加一行指向。**嵌套类别的例子写进共用判据 CS 或各能力行**（`cosign/RESPONSE.md`“需负责人决定”第 1 条的 (b)）：要一次计划变更，与 Q28 的选择相反。**`kalyx/0.2/F00/T03` 只测交付时已有的嵌套类别**（同条的 (c)）：其余类别不设例子，只靠随机请求测试的断言，krepi 要的“最深的链恰为 $d$ 个嵌套帧”一例做不到。负责人 2026-11-11 取 (a)：交付该操作的任务补上那一类的例子，经契约与 `kalyx/0.2/F00/T03` 开工记录写明（`ANSWERS.md` 第二节第 1 题；D4 回退步骤第 5 条）。
- **冻结树的写法**：`[0,1)`、`inf`、`empty`；`{x:positive}`（r 的 R2a-B）；`Q[x,y]:lex`（r 的 R2b-B）；答案中的 ` where `、` assuming `；证书作输入；`complex(re, im)`、`principal`、`radical`。
- **`interval(a, b, flags)`**（g 的 G9-C）：被 G9 的 A、B 支配。**一个 `root` 取全部根的下标**（g 的 G6-B）：与 D3-a 的 $k_r$ 不一致。**短路的中缀连接词**：与强 Kleene 相反。

## 复核条件

- 实现时（`kalyx/0.2/F00/T03` D5）契约的修订与会签稿的最终措辞不一致：重新会签；那次会签要求改动 ADR-0028 决策 8 的分工或 ADR-0037 的规则：交负责人。
- `kalyx/0.2/F02/T03` 为 `offcut` 等要调用形式以外的写法：另立 ADR。
- `kalyx/0.2/F08/T00` D1 第 2 轮后，G1 的 12 行、G3 的 88 行或映射覆盖的行仍未接受：重议该项。
- 0.3 实例化时 X5、O-PRG 与 `union`、`=`、`:` 或位置表冲突，或回退行在默认限额下写不出（含 $d$ 的条件 (i)、(ii) 不再成立，或 $B$ 超过 65,536；这些改动另按 D4 的常设规则会签）；0.5 的 $u^{1/n}$ 与 `rootn` 不一致；0.7 要裸名常数：新 ADR 复核。
- ADR 编号冲突：改号，内容不变。

复核结论写入新 ADR，不追改本 ADR。

## 后果

按选定的候选写（都是推荐默认）。

- 代价：调用、连接词、区间都是调用形式，显示长，`Icc` 一类名字要学；88 + 12 行按 ADR-0028 决策 11（负责人决定 8）处理，5 行映射不了；`result()` 的类型改变；多 `answer`、`error-at` 两种行与一个根名 `CauseFrame`；`eval sin(1)`、`eval (1+i)^2` 原样返回；会签清单含 krepi 依赖的 6 组（B 组），另列 R02 一项（按答复第 8 项 (2)），常设规则使 `v0.3.0` 之后改动其中任一项都要在 krepi 锁定的标签之前会签。
- 收益：0.1 接受的输入与规范形不变，已发布行种类的字段数与写法不变，R02 的 58 行的结果与消息以外的各栏不变（消息不在内，负责人 2026-11-11 已定）；一个文法覆盖全部文本操作数，错误带下标；条件可往返且合强 Kleene；不占 0.3 的括号与单词；13 个能力行新增操作、值种类与故障种类，只要不改变 R02 的结果与承诺范围内的各栏、已发布版本接受的输入的结果与行字节、已发布请求（以已发布版本中已有的操作名发出的请求）的结果与行字节，新检查点不早于第一个计费点，消息与参数名照旧不含调用者给的文本，也不增加 `kalyx/0.2/F00/T03` 开工记录冻结之外的嵌套类别，都不必再会签（D4 分工第 4 条）。

## 执行与证据

- 负责人的回答与 krepi 的会签都在 2026-11-11（见“状态”）。定稿把各项的推荐写成负责人的选择，并改写状态、编号、依据与关系，D4 的会签一段与 Q21、Q27 的说明，“需要改写的判据措辞”的首句与复核条件的首条；工件目录的引用改指只读的快照（`cosign/`、`final/`）。候选表、计数与推导不变。按 krepi 的 3 条建议修订的措辞在定稿之前已改入工作稿，与会签稿的最终措辞一致。
- 笔记 g、r 与脚本在工件目录，不入任何仓库。g 目录的 `load.py`、`scan.py`、`only_add.py`、`explore.py` 以 `python3 -I -B` 运行，输出 `counts.txt`，复现命令与 sha256 见 g §4；r 的 `scratch/argshapes.out` 由 `scratch/argshapes.py` 生成。
- 没有运行 cargo、rustc、lake 或 `heavy.sh`；所有仓库只读，只写工件目录。
- 第 2 轮（2026-11-11，按 krepi 答复修订）：逐条核对了 kalyx `fcda051` 的 `src/command.rs`（`Request`、`Settings` 的派生，`execute` 文档中的 `publish`、`run_job`）、`src/error.rs`（`ErrorKind`、`FaultKind::class()`、`ErrorClass`、`Settled`、`LimitAmount`、`Error::resource_limit` 的消息拼接）、`src/context.rs`（`check_parameter` 的签名，库内无调用点；`check_bound_at` 与工作量、输出的检查加法）、`src/context/limits.rs`（9 个字段与默认值）、`api/root-names.txt` 与 `src/lib.rs` 的根导出、`vectors/r02.tsv`（7 栏、58 条，与 `f9ca441` 上的 sha256 相同）、`tests/cli.rs`、`tests/command.rs`、`tests/random_requests.rs` 的 R02 与回退断言、命令入口与 context 契约、`docs/semantics.md` 的 Output lines；casxi-build `4906823` 的 `plans/kalyx-0.2.md`（`kalyx/0.2/F00/T03` 任务行）、`plans/krepi-0.1.md`（所引四个 krepi 任务行与 `cee291c` 上逐行相同）、`plans/krepi-target-scope.md`（R04 锁定不早于 `v0.3.0`）与分派表命令清单（65 个名字都以 ASCII 小写字母开头，只含小写字母、数字与 `-`）。处理表在 `cosign/RESPONSE.md`。
- 第 3 轮（2026-11-11，按评审意见修订第 2 轮）：另核对了 kalyx `fcda051` 的 `src/command/dispatch.rs:51`（未知操作的消息列举本版本的操作）与 `:124`、`src/syntax/parser.rs:217`、`:225`、`src/command.rs:411`（提到 “this release” 或 “a later release” 的其余消息）、`src/term/symbol.rs` 的保留名、`src/error.rs:220`、`:333` 与 `:923-940`（`Error::resource_limit`、`LimitExceeded::new` 为 crate 内可见，测试经后者直接构造参数限额）、`check_parameter` 与 `LimitId::Parameter` 的全部出现处、命令入口契约 `:816-832` 与 `:910-941`（“The answer vectors”与 Testing obligations）、`docs/semantics.md:307-310`（Messages）与 `vectors/r02.tsv` 的 9 条错误；ADR 草案第 1 版 `:339` 与会签稿第 1 版。
- 级 0 评审（1 轮、1 个视角）在草案交负责人之前进行；按答复修订后又经一轮级 0 评审（8 条，全部属实已改，见 `cosign/REQUEST.md`）。差异的最终数目以各能力任务按共用判据 CS 的登记为准。合入时不开工任何任务，不授予 PASS。
