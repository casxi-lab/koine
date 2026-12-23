---
kind: adr
date: 2026-12-23
status: accepted
projects: [kalyx]
relations:
  - {type: revises, adr: ADR-0103, part: "规范文法甲的 prog_expr、乙的 ProgExpr、D2 专表甲的记号表与乙的关键字位置表：各加命令调用一种"}
  - {type: revises, adr: ADR-0105, part: "D4 专节：二的判断规则加第 9 条（命令调用），三的算例加 11–13"}
  - {type: consistent-with, adr: ADR-0038, part: "S1 与 S3：文法只在原来报错的位置上扩展，关键字只按位置取义"}
  - {type: consistent-with, adr: ADR-0102, part: "DP10：用户函数与程序的编码不含源文本"}
concludes: [OD-C103, OD-C106, OD-C109]
---

# {{ADR:command-calls}}：kalyx 0.3 的程序里怎样写命令调用

- 日期：2026-12-23（America/Los_Angeles）；负责人定方向也在同日。
- 编号：{{ADR:command-calls}}，由 kalyx 项目会话从台账领取。写作时 main（`koine@6b21c62dd`）上最大的编号是 0117。
- 状态：已采纳。写法、开放哪些命令、能放哪里三题，负责人已定（OD-C106 A1–A3）；负责人 2026-12-23（UTC）批准全文与随附的计划变更（决策 9），登为 OD-C109。写明“负责人已定”“负责人未选”“负责人已否”的直接来自 OD-C103、OD-C104 或 OD-C106；标“设计定”的是写作时的选择，理由写在旁边，随全文一起批准。
- 后续变更：暂无。
- 依据：
  - `artifacts/kalyx/0.3-line/owner-answers-kalyx-20261223T1425Z.json`（SHA-256 `5e92c18e04b289c15f0d5fee297a275b8f2b45537387275f966518899885599c`，不入库），登为 OD-C103。A1 选推荐项“能，先批补充 ADR 再做”。选项说明：“补充 ADR 定写法、开放哪些命令（至少 iter-*、col-*、precision、approx，会改动会话的不开放）、能放的位置。并进程序文法任务 F06/T00 的第一批，PR 上限仍为 4。代价：F06/T00 要等 ADR 批准，执行机任务 F06/T01 的工作量增加，值编码规格多一种形状。”A2–A4 与本文无关，由另一个 PR（koine#1651）承接。
  - `artifacts/kalyx/0.3-line/owner-answers-kalyx-20261223T1431Z.json`（SHA-256 `eb0a3da0f27e1d78d86fad789af1fb3c0538fe916ca80519632f2e2a9b4cf6cc`，不入库），登为 OD-C104。A3 改正 ADR-0105 的规则 1，本文的规则 9 照改正后的读法写。
  - `artifacts/kalyx/0.3-line/owner-answers-kalyx-20261223T1614Z.json`（SHA-256 `3fb6d2556b5966aef24712715092a0ac3c1aa999ab3425345af2aa08db67fe80`，不入库），登为 OD-C106。三题都选推荐项：A1 写法，A2 开放 22 个，A3 能放的位置。
  - `artifacts/kalyx/0.3-line/owner-answers-kalyx-20261223T1645Z.json`（SHA-256 `34346573fb9d82a8e0ab4ea7ccce954d4155509b247365f8ed2c1701841882bd`，不入库），登为 OD-C109：批准本文（题 4）。
- 关系：修订 [ADR-0103](0103-kalyx-0.3-grammar.md) 四处、[ADR-0105](0105-kalyx-0.3-session.md) 两处（规则 9 与算例 11–13），见 YAML 头。两份的正文不改，页首各有注记。
- 基线：`koine@6b21c62dd`；`kalyx@bc0e421d9`；冻结树 `casxi-cas@f2d2fba`。
- 公开性：本文在私有仓库中。写进 kalyx 的文字只写文法与行为，不写本文、决定、发现与任务的编号。

## 背景

1. ADR-0103 的骨架给命令调用留了位置，没有定写法（`koine@fcbc45c69:docs/decisions/0103-kalyx-0.3-grammar.md:303–304`，契约 `kalyx@bc0e421d9:docs/components/syntax/contract.md:910–911`）。它把这件事交给会话决策，ADR-0105 没有提到。
2. 程序离不开命令。`r.field` 不收，读记录字段只有 `col-field` 一条路（`koine@fcbc45c69:docs/decisions/0103-kalyx-0.3-grammar.md:128`）；`for` 的次数要靠 `iter-range`。
3. 旧写法 `iter-range 0; 3` 不能照搬：
   - 分号已经是语句的分隔（ADR-0103 决策 5）。
   - 名字只由字母、数字和下划线组成，`iter-range` 会切成 `iter`、`-`、`range` 三个记号。ADR-0103 不收 `if-zero`，理由之一就是不愿给减号开特例（`koine@fcbc45c69:docs/decisions/0103-kalyx-0.3-grammar.md:97`、`:332`）。
4. 冻结树的 `program_loops.rs` 与 `user_functions.rs` 有 46 个集成测试，31 个在程序或函数体里用了命令：22 个只用 0.3 有的命令，9 个用到 0.3 没有的。另有 6 个这样的测试在别的两个文件里，见决策 8。

## 问负责人的题

题 1–3 在 2026-12-23 问过，都选推荐项（OD-C106）。没有选的候选写在“不采纳的方案”。题 4 另问，负责人已批准（OD-C109）。

| 题 | 负责人选的 | 选项写明的代价与限制 | 写进 |
| --- | --- | --- | --- |
| 题 1（A1）：在程序里调用命令，写成哪种样子？ | `run iter-range(0, 3)`：前面加一个词 `run`，命令名与命令行里一样。已有写法的意思都不变，以后多开命令也不变 | 每处多写一个词；词法要给 `run` 后面的连字符开一处特例 | 决策 1 |
| 题 2（A2）：程序里第一批开放哪些命令？ | 22 个：12 个 `iter-*`、8 个 `col-*`、`precision`、`approx`。可重放的旧程序测试都够用 | `approx` 在程序里只有表达式与精度两个操作数，不能写作用域、代入和区间；`col-specialized` 不开放，它读 0.6 才有的值 | 决策 2、3 |
| 题 3（A3）：命令能写在程序的哪些地方？ | 凡 `call f(…)` 能写的地方：`let` 的值、`for` 的来源、单独一句、`return`、`if` 的整个条件、`call` 的参数、另一个命令的操作数 | 不能写在算式和比较里：要先写 `let n = run col-len(s)`，再写 `if n == 0` | 决策 4 |

题 2 的题干另写明：以后要加操作数简单的命令，加一行表、接上执行、补测试就行，文法、字节格式与证明都不改；别的命令要另写一份决定。“操作数简单”的准确意思见第 11 条。

**题 4（负责人已批准，OD-C109）：批准本文。** 批准包括两样附带的东西：

- 决策 9 的计划变更。新增的判据主要在 `kalyx/0.3/F06/T01` D1（3 个测试，每个命令 ≥1 条正例）；`kalyx/0.3/F05/T04`、`kalyx/0.3/F06/T00`、`kalyx/0.3/F06/T02`、`kalyx/0.3/F06/T04` 与 `kalyx/0.3/V05/T04` 各补一两句。任务数、依赖与 PR 上限不变。
- 命令入口契约加两句英文（第 10 条）。命令入口契约的改动要负责人批准（`plans/kalyx.md`“合并”一条），批准本文就包括这两句，写进 kalyx 时文字不变就不再问。

## 决策

下文“决策 n”指小节，“第 n 条”指小节里连续编号的条。

### 决策 1：写法（负责人已定，OD-C106 A1）

| 候选 | 对文法与词法的影响 | 与已定的名字、`call f(a, b)` 的关系 | 代价 |
| --- | --- | --- | --- |
| **B（选定）**：引导词 `run iter-range(0, 3)` | `prog_expr` 多一种开头。词法仍要给 `-` 开特例，但只有 `run` 后面那一处；别处的 `-` 仍是减号 | 与 `call f(a, b)` 平行：`call` 调用户函数，`run` 调命令。`run` 不是保留名，照样能作变量名和函数名 | 每处多写一个词 |
| A：`iter-range(0, 3)` | 值的开头要先试命令名，再退回减法 | `iter-list(…)`、`iter-map(…)` 与 `list`、`map` 两个构造头相撞；会话里若有函数 `range`，`iter-range(0, 3)` 也有两种读法 | 见下文的原型结果 |
| C：下划线别名 `iter_range(0, 3)` | 词法不变，值位多 22 个调用头 | 禁用的函数名由 5 类变为 6 类，多 22 个；要另写一份别名对照 | 同一命令两个名字；多开命令会使用户已有的同名函数失效 |

1. **取 B，引导词用 `run`。** 它只在原来报错的位置上扩展（ADR-0038 的 S1、S3）。ADR-0103 去掉 `if-zero`，是不愿给减号开特例；这里仍要开一处，但前面有 `run` 挡着，别处的 `-` 都不变。
2. **`run` 只按位置取义**（设计定）。在 `prog_expr` 的开头，`run` 后面是一个命令名、再后面是左括号，它才是引导词。不然它就是普通名字，照没有命令调用时读。
   - 命令名在这里只看写法（第 3 条），在不在开放表中都算。
   - 往后看只看字节，跳过空白，不读记号，所以不会在这一步报错，也不另计费。每个字节至多因此多看一次。
   - `run + 1`、`for x in run do { … }`、`if run then { … }`、`call run(3)` 里的 `run` 都是普通名字。
   - 括起来的式子与列表元素，开头都不是 `prog_expr` 的开头，`(run f(1))` 与 `[run f(1)]` 照旧报 `Syntax`。
   - `call` 同理：在 `if call then { … }` 与 `for x in call do { … }` 里它也应当是普通名字，`then`、`do` 后面不是左括号，照 ADR-0103 的产生式推不出 `call_form`。程序文法的开工草稿现在把它读成 `call` 形再报错。这一处不属本文，由 `kalyx/0.3/F06/T00` 定稿时改。
3. **命令名是一个记号**（设计定）。从 `run` 后面的名字起，遇到连字符且紧接着是字母、数字或下划线就并进来。`run iter - range(0, 3)` 有空格，名字只读到 `iter`，后面不是左括号，照旧报 `Syntax`。
4. **不复用 `call`**（设计定）。`precision`、`approx` 没有连字符，`call precision(…)` 分不清是命令还是用户的函数；依赖提取对两者的算法又不同（决策 6）。

同一批旧例子的三种写法：

| 旧写法（冻结树） | B（选定） | A | C |
| --- | --- | --- | --- |
| `for x in iter-range 0; 3 do { x }` | `for x in run iter-range(0, 3) do { x }` | `for x in iter-range(0, 3) do { x }` | `for x in iter_range(0, 3) do { x }` |
| `let chain = iter-map chain; inc` | `let chain = run iter-map(chain, inc)` | `let chain = iter-map(chain, inc)` | `let chain = iter_map(chain, inc)` |
| `col-field r; then` | `run col-field(r, then)` | `col-field(r, then)` | `col_field(r, then)` |
| `if col-equal a; b then { … }` | `if run col-equal(a, b) then { … }` | `if col-equal(a, b) then { … }` | `if col_equal(a, b) then { … }` |
| `let P = precision 40; nearest` | `let P = run precision(40, nearest)` | `let P = precision(40, nearest)` | `let P = precision(40, nearest)` |
| `approx P; {}; sin(t)` | `run approx(sin(t), P)` | `approx(sin(t), P)` | `approx(sin(t), P)` |

新产生式（写进 kalyx 时随 ADR-0103 的一节，其余产生式不变）：

```text
prog_expr       = call_form | command_form | lit_expr ;
command_form    = "run" , command_name , "(" , [ command_operand , { "," , command_operand } ] , ")" ;
command_name    = ? 开放表（决策 3）中的一个名字，整个是一个记号 ? ;
command_operand = prog_expr | operand_word ;     (* 每一位是哪一种，由开放表写定 *)
operand_word    = identifier ;                   (* 数据，不是名字 *)
```

正例与负例（10 条正、13 条负，原型逐条通过）：

| 产生式 | 正例 | 负例 |
| --- | --- | --- |
| `prog_expr`（多一种） | `{ return run col-len(s) }` | `{ return (run col-len(s)) }`（`Syntax`：圆括号里是 `lit_expr`） |
| `command_form` | `run iter-range(0, 3)`；`run col-elem(run iter-collect(s), 0)`；`run iter-product()` | `run iter-range 0; 3`（`Syntax`）；`run iter-range(0,)`（`Syntax`：尾逗号）；`run iter-range(0)`（`Syntax`：个数不对）；`1 + run col-len(s)`（`Syntax`：不能在算式里） |
| `command_name` | `run col-len(s)`；`run precision(40, nearest)` | `run simplify(x)`（`Unsupported`：没有开放）；`run iter - range(0, 3)`（`Syntax`：名字只读到 `iter`）；`run 1(2)`（`Syntax`） |
| `command_operand` | `run iter-map(s, inc)`；`run approx(sin(t), call f(8))` | `run col-len({ 1 })`（`Syntax`）；`run col-len(let x = 1)`（`Syntax`） |
| `operand_word` | `run col-field(r, then)`；`run precision(8, down)` | `run col-field(r, "x")`（`Syntax`）；`run precision(8, closest)`（`Syntax`）；`run col-field(r, run col-len(s))`（`Syntax`） |

读入时的错误（设计定）：

- `run` 是引导词而名字不在开放表中：报 `Unsupported`，区间是那个名字。这与命令入口对未知操作的种类相同，消息是固定文字，不带用户写的名字。`for x in run do (…)` 一类原来就错的文本，因此由 `Syntax` 变为 `Unsupported`。
- `run` 不是引导词：错误的种类与位置同没有命令调用时一样。`{ run x }`、缺左括号的 `{ run iter-range 0; 3 }`、两句之间漏了分号的 `{ let a = run⏎let b = 1 }`，都在后面那个名字的第一段报 `Syntax`。
- 词位上不是标识符，或者不是这一位可用的词：报 `Syntax`，区间是那个记号。
- 个数不对：报 `Syntax`，区间从命令名起到右括号，与 `call` 的元数不符相同。

ADR-0103 的 D2 专表各多一行（正文不改，写进 kalyx 时照加）：

| 表 | 多的一行 |
| --- | --- |
| 甲，记号与词法分域 | 命令名，如 `iter-range`：0.1–0.2 切成几个记号；只在 `Extended` 域、只在引导词 `run` 之后是一个记号；既有的 7 个入口不变 |
| 乙，关键字位置 | `run`：`input` 值位、`condition_input` 与 `literal_input` 中是普通符号；后跟 `(` 时同 `call`（`input` 报 `Syntax`，除非在 `UserCallTable`）；`program_input`、`fn_input` 的 `:=` 函数体与 `call_input` 的参数中，只在 `prog_expr` 的开头照第 2 条取义；作符号、绑定、参数与 `fn` 名都是普通名 |

所以契约中 `LexMode::Extended` 不再加记号的一句（`kalyx@bc0e421d9:docs/components/syntax/contract.md:752–753`）也要改。

### 决策 2：操作数（设计定）

| 候选 | 做法 | 优点 | 代价 |
| --- | --- | --- | --- |
| **A（选定）**：按位置，只收“值”与“词”两种 | 值是 `prog_expr`；词是一个标识符，作数据用 | 22 个命令都写得出；不用新的起始符号 | `approx` 的作用域与代入要换写法 |
| B：按角色名，如 `approx(sin(t), precision: P)` | 角色名照命令入口的操作数表 | 可选的操作数不靠位置 | 多一套角色名的读法与规范次序；只有 `precision` 与 `approx` 用得上 |
| C：各种操作数都收，写成字符串再读，如 `"x: real"` | 运行时照命令入口的起始符号读 | 能开放的命令最多 | 编译结构里留下源文本，违反 ADR-0102 的 DP10；依赖提取看不见字符串里的名字 |

5. **值**：任何 `prog_expr`，所以可以嵌套 `run` 与 `call`。位置、个数、精度位数与容差都是值，运行时再查种类。
6. **词**只有两处：`col-field` 的第二位是字段名，任何标识符都行，包括 `then`、`true`、`pi`；`precision` 的第二位是 `nearest`、`down`、`up`、`zero`、`away` 之一。词不求值，会话里有同名绑定也不读。字段名要算出来时，用映射与 `col-lookup`。
7. **现有的其他几种不收**：条件、作用域、集合、数域、代入（`NAME = EXPR`）、性质名、变量表。开放的 22 个命令都不需要。
8. **`approx` 只有两个操作数**：表达式与精度。精度是 `precision` 得到的值，或正整数位数。
   - 作用域不写，用程序所见的会话假设的只读快照（`kalyx@bc0e421d9:docs/components/program/contract.md:226–228`）。函数体与迭代器的步里也一样：用运行它的那个请求的会话假设，不在定义函数时冻结。
   - 代入不写，用 `substitute`：`run approx(substitute(sin(t), t = 1/3), P)`。两种做法都给出认证的包络，端点可以不同，所以不保证逐字节相同。
   - 以区间作代入值（`t = [0, 1]`）在程序里写不出，要在命令入口做。旧程序测试与命令行用例里的 `approx` 都写空作用域，没有代入。
9. **与 CD-129 一致**：程序中值操作数的 `lit_expr` 就是 `literal_input` 的那一条。`col-*` 在命令入口的操作数也应当用 `literal_input` 读，同一个操作数在两处的读法才相同。命令入口的文字仍由 CD-129 所列的任务写，本文不处置它。

### 决策 3：开放哪些命令（负责人已定，OD-C106 A2）

负责人先定了下限：`iter-*`、`col-*`、`precision`、`approx`，会改动会话的不开放（OD-C103 A1）。后来定第一批只开这 22 个（OD-C106 A2）。下面的操作数与开放表的做法是设计定。

| 命令 | 操作数个数 | 说明 |
| --- | --- | --- |
| `iter-range` | 2 或 3 | 起、止、步长 |
| `iter-counter` | 1 或 2 | 起、步长 |
| `iter-repeat`、`iter-list`、`iter-collect`、`iter-step` | 1 | |
| `iter-map`、`iter-filter` | 2 | 第二位是值为用户函数的表达式，通常就是函数名 |
| `iter-zip`、`iter-permutations`、`iter-combinations` | 2 | |
| `iter-product` | 任意个，可为 0 | |
| `col-len` | 1 | |
| `col-elem`、`col-concat`、`col-equal`、`col-lookup`、`col-contains` | 2 | |
| `col-slice` | 3 | |
| `col-field` | 2 | 第二位是词 |
| `precision` | 2、4、6 或 7 | 第二位是词；次序同命令入口 |
| `approx` | 2 | 表达式、精度 |

10. **开放表是一张清单，不登记操作**。它只有一个家，就是文法契约与 `kalyx::syntax`，不进函数注册表。
    - 每个命令写四样：名字；允许的操作数个数，可以是任意个；每一位是值还是词；每个词位可用的词，或是任何标识符（`col-field` 的第二位），或是写定的几个词（`precision` 的第二位）。
    - 操作的登记与按名字查找仍只在命令入口的分派表（`kalyx@bc0e421d9:docs/components/command/contract.md:577–580`）。执行机拿命令名到分派表得到操作，再调这个操作背后的库函数，不另建一张按名字查的表。
    - `kalyx/0.3/F06/T00` 照上面的表建这张表，不等命令登记：`kalyx/0.3/F05/T04` 不是它的验收依赖，`iter-map`、`iter-filter` 要到 `kalyx/0.3/F06/T01` 才登记。“开放表的每个命令都在分派表中、个数与次序相符”由 `kalyx/0.3/F06/T01` 测，有不同就在同一批改表。
    - 命令入口契约那一句说别处不登记操作、也不按名字查找。读者会问开放表算不算，所以 `kalyx/0.3/F06/T00` 批 1 在它后面加两句：“The syntax contract also lists operations by name: the commands that a program may run. That list states how a program writes their operands, and it registers nothing: a program runs the operation that this table holds under the same name, and a command without one cannot run.”
    - 批 1 写进去之后不用再改：`iter-map`、`iter-filter` 登记之前，照末一句它们还不能运行；执行机还没有实现，由程序契约的 Status 说明（`kalyx@bc0e421d9:docs/components/program/contract.md`）。
    - 这一段不在会签清单中，不要 krepi 会签；照级 2 评审。krepi 会话 2026-12-23 看过草案，意思无异议，建议换一种文字（不作条件），上面就是换过的。写进 kalyx 时文字不变，只给 “syntax contract” 加链接。
11. **以后加命令**：操作数只有值与词、又不进嵌套错误类别的，在开放表加一行，在执行机接上它的库函数，补测试，走计划变更，不另写 ADR。文法、字节格式、规格与证明都不改（第 13 条）。要新的一种操作数，或要进嵌套错误类别的，另写 ADR；后者还要 krepi 会签。

命令入口契约的操作索引现有 72 个（`kalyx@bc0e421d9:docs/components/command/contract.md:593–664`），开放 2 个，不开放 70 个：

| 不开放的理由 | 数目 | 命令 |
| --- | --- | --- |
| 只在会话中运行，两个会改动会话 | 3 | `session-set`、`session-get`、`session-clear` |
| 会进嵌套错误类别；从程序进去要先送 krepi 会签 | 6 | `alg-at`、`contains`、`rel-and`、`rel-or`、`rel-not`、`field-value` |
| 要读请求的变量字段，程序里没有这种写法 | 27 | `expand`、`diff`、`divrem`、`gcd`、`gcdex`、`resultant`、`discriminant`、`compose`、`squarefree`、`roots`、`count-roots`、`refine`、`factor`、`apart`、`mdiff`、`f-diff`、`rat-diff`、`f-series`、`alg-root`、`minpoly`、`at`、`complex-roots`、`complex-root`、`complex-minpoly`、`complex-at`、`ineq`、`number-field` |
| 操作数是作用域、性质、集合、数域、代入或变量表 | 20 | `fexpr`、`f-refine`、`ask`、`f-ask`、`poly-ring`、`mpoly`、`mdiv`、`mgcd`、`mfactor`、`mp-at`、`msubs`、`f-subs`、`subs`、`interval`、`set`、`set-union`、`set-intersect`、`set-difference`、`set-complement`、`field-element` |
| 操作数只有值与词，但旧用例去掉它们也能重放（文法随首个使用者扩展） | 14 | `eval`、`simplify`、`alg`、`radical`、`alg-compare`、`complex`、`conjugate`、`norm2`、`principal-root`、`complex-equal`、`complex-real`、`complex-imag`、`ball`、`round` |

还没有登记的命令：

- `iter-*` 12 个与 `col-*` 8 个开放。
- `col-specialized` 不开放：它读 0.6 的专门化值，0.3 不交付。
- `session-vars`、`assume`、`assumptions`、`fn`、`call` 不开放：只在会话中运行。程序里另有局部 `fn` 与 `call f(…)`。
- `rand-stream`、`rand-fork`、`rand-int`、`rand-permute`、`encode-value`、`decode-value`、`value-digest`、`deps` 不开放：没有用例要。前四个的操作数大多是值，以后可以照第 11 条加。

### 决策 4：能放的位置（负责人已定，OD-C106 A3）

| 候选 | 做法 | 优点 | 代价 |
| --- | --- | --- | --- |
| **A（选定）**：`prog_expr` 的第三种 | 与 `call f(…)` 能放的地方相同 | 规则只有一条；表达式的结构不变 | 要用在算式里先写一个 `let` |
| B：只能作 `let` 的值 | 其他位置都先 `let` | 执行机最简单 | `for x in iter-range(…)`、`if col-equal(…)` 都要多一句 |
| C：算式、比较与集合元素里也能放 | `lit_expr` 多一种开头 | 写起来最顺手 | `lit_expr` 与集合字面量共用，要分成两份；表达式的结构、编码与证明都要改 |

| 位置 | 能不能 | 说明 |
| --- | --- | --- |
| `let` 的值 | 能 | |
| `for` 的来源 | 能 | 只求值一次；结果要能迭代 |
| 单独一句 | 能 | 在块尾时是块的结果 |
| `return` 的值 | 能 | |
| `if` 的整个条件 | 能 | 结果要是真值，如 `run col-equal(a, b)` |
| `call f(…)` 的参数 | 能 | 命令入口的 `call` 操作用同一条产生式，也能 |
| 另一个命令的值操作数 | 能 | |
| 算式、比较、`and`/`or`/`not` 里 | 不能 | 先 `let` |
| 列表、元组、记录、映射的元素 | 不能 | 先 `let` |
| `fn f(x) = EXPR` 的 `EXPR` | 不能 | 那里是 0.1–0.2 的 `expression`；要用命令就写 `:=` |

### 决策 5：编译结点 `CommandCall`（设计定）

```text
ProgExpr := Lit(LiteralExpr) | Call { name, args } | CommandCall { command, operands: Vec<Operand> }
Operand  := Value(ProgExpr) | Word(Ident)
```

| 候选 | 做法 | 优点 | 代价 |
| --- | --- | --- | --- |
| **A（选定）**：一种形状 `0x22`，命令名存文本，每个操作数前写一个种类字节 | 字节自己说明哪一位是词；开放表是规格的参数，最后才查 | 不看表也能把整个结点读完；以后加命令，字节格式、规格与证明都不改 | 每个操作数多 1 字节；种类与表重复，读完要核对两者一致 |
| B：同 A，但不写种类 | 哪一位是词由命令名与位置定出 | 每个操作数省 1 字节 | 拆字节就要表，22 个名字与它们的词位都进已证的规格，每加一个命令都要改规格与证明 |
| C：每个命令一种形状代码 | 命令名不占字节 | 编码最短 | 22 种形状，每加一个命令规格就多一节 |

12. **形状表加一行**（`kalyx/0.3/V05/T04`，34 种变 35 种）：

| 项 | 内容 |
| --- | --- |
| 形状与代码 | `commandcall`，`0x22` |
| 自身数据 | 命令名、操作数个数 n；然后照源次序，每个操作数一个种类字节：`0x00` 是值，`0x01` 是词，词的文本跟在这个字节后面 |
| 子结点 | 其中的各个值，照源次序 |
| 费用 | 命令 (1, 命令名字节)；每个词另计 (1, 词的字节)，同函数的参数名 |
| 边读边查 | 命令名的拼写：一个标识符，后面可以有若干段连字符加字母、数字或下划线；n 不超过剩余的结点数；种类字节是两种之一；词是合法标识符 |
| 最后查 | 命令名在开放表中，n 是表中允许的个数，每一位的种类与表相符，每个词是表中这一位可用的词。与 `usercall` 查内置名在同一步，不符报 `InvalidEncoding` |
| 骨架 | `ProgExpr::CommandCall` |
| 分类 | 程序表达式，形状表 `core` 一列写 `-`，同 `usercall`；立即函数（`=`）的函数体里没有程序表达式，所以不会出现 |

例：`run col-field(r, then)` 是 `22`、`09 FF` 与 `col-field`、`02 FF`、`00`、`01`、`04 FF` 与 `then`，最后是符号 `r` 的 `03`、`01 FF`、`r`。

13. **开放表是规格的参数**（设计定）。`kalyx/0.3/V05/T04` 的陈述对任何一张开放表都成立，只要表里的名字与词都合“边读边查”一行的拼写；它不列 22 个名字，也不列五个舍入方式。规格里已有这种写法（`kalyx@bc0e421d9:verification/Kalyx/Spec/Encoding/Values.lean` 的 `Reval`、`verification/Kalyx/Spec/Terms/Call.lean` 的 `RegistryRules`）。理由有两条：
    - 以后加命令不动已证的东西。照 B 就做不到：规格要认得每个名字，才知道哪一位是词。
    - 编码契约的公共规则 7 已有先例：`call` 的参数个数由注册表定死，仍然写出来，好让字节不看注册表也能读，相符与否最后查（`kalyx@bc0e421d9:docs/components/encoding/contract.md:460–472`）。种类字节同理，是这条规则的又一处例外。
14. **没有源文本与区间**。`run`、空白与括号都不进结点；写法不同而结点相同的程序编码相同。
15. **深度与计费**：
    - 读入时同 `call` 的调用形：命令调用算 1 个语法结点、计 1 单位，左圆括号开一层深度；每个词算 1 个语法结点，同 `derivative` 的变量与记录的键；命令名不另算，它的字节在读入时已计。
    - 编译结构里，它算 1 个结点、占一层深度；每个词也算 1 个结点，不加深度。这样每个操作数至少花 1 个结点，读字节时拿 n 与剩余的结点数比就够了（`kalyx@bc0e421d9:docs/components/encoding/contract.md:708–709`）。
16. **显示**。函数与程序的规范显示由编译结构写出（`kalyx@bc0e421d9:docs/components/program/contract.md:194–212`），命令调用写作 `run 命令名(o1, o2)`：
    - 操作数之间是逗号加一个空格；没有操作数时写 `run iter-product()`。
    - 词照原样写，值用它自己的显示。
    - 显示的文本再读一遍，得到相同的结点。

### 决策 6：依赖提取与捕获（设计定）

ADR-0105 的 D4 专节加第 9 条。记 $V$ 为其中是值、不是词的那些操作数的位置，编译结点里已经写明：

17. **规则 9，命令调用：** $\mathrm{FR}(\text{CommandCall}(c, o_1, \dots, o_n), L) = \bigcup_{i \in V} \mathrm{FR}(o_i, L)$。命令名、引导词 `run` 与各个词都不贡献名字；操作数里的函数名是普通符号，照规则 1 算。

捕获用同一条规则：定义函数时冻结的名字，就是函数体的自由名中当时有绑定的那些。规则 1 照 OD-C104 A3 改正后的读法：看结点的种类，不看名字。

提取只报名字。`approx` 用到的会话假设不在其中，它在缓存键里另有字段 `F4`（ADR-0105 的 D3 专节）。

| 编号 | 编译输入 | 会话绑定名 | 输出 | 说明 |
| --- | --- | --- | --- | --- |
| Ex 11 | `program { let n = run col-len(xs); run iter-range(0, n) }` | `{"col", "len", "n", "run", "xs"}` | `["xs"]` | 命令名与 `run` 不算；`n` 是局部名 |
| Ex 12 | `fn read() := { run col-field(r, field) }` | `{"field", "r"}` | `["r"]` | 字段名是数据，不捕获同名的绑定 |
| Ex 13 | `program { fn dec(x) = x - k; let s = run iter-map(xs, inc); run iter-map(s, dec) }` | `{"dec", "inc", "k", "xs"}` | `["inc", "k", "xs"]` | `inc` 是会话里的函数，算；`dec` 是局部函数，不算，它的函数体读 `k` |

不采纳：把命令名也记成依赖（命令不随会话变，记了只会多出假依赖）；把字段名当名字（会捕获同名绑定，冻结树有测试专门防这一点）。

### 决策 7：执行语义（设计定）

只定行为，实现归 `kalyx/0.3/F06/T01`。

| 候选 | 做法 | 优点 | 代价 |
| --- | --- | --- | --- |
| **A（选定）**：直接调命令背后的库函数 | 操作数从左到右求成值，由分派表找到操作，再把值交给它的库函数；共用程序的那一份 `Context` | 不重读文本；不加错误帧；计费与库调用相同 | 每个命令要有一个直接收值的库函数；出错时不指出是哪个命令 |
| B：每个命令走一次 `execute` | 组一个请求再运行 | 复用命令入口 | 值要写成文本再读回；请求自带入口帧，套在程序的帧下面就多一层，要 krepi 会签 |
| C：A，另加一层写着命令名的错误帧 | 出错时看得出是哪个命令 | 好查错 | 嵌套帧的上界由 1 变 2，要 krepi 会签 |

18. **错误**：库函数的错误原样中止程序，会话不变，程序里接不住。错误行只有入口帧，指执行程序或 `call` 的那个操作；编译结构没有区间，所以不指出是哪个命令、哪一句。消息是库里的固定文字，不带命令名与用户的文字。
19. **嵌套帧的上界不变**。22 个命令都不进四个嵌套类别，命令调用也不加帧，所以 $d = 1$ 不变，回退行的上界不因命令调用而变（`kalyx@bc0e421d9:docs/components/command/contract.md:998–1011`），`kalyx/0.3/F06/T01` 的停止条件 (1) 不触发。命令调用是解析器的一种新写法，照契约只需按契约改动评审（同页 `:134–136`）。
    - 这只对命令调用这一项成立。`iter-*` 与 `col-*` 登记进分派表之后，“未知操作”的消息变长，$M$ 与 $B$ 的当前值（现在是 757 与 1,048，同页 `:1043–1047`）要在登记的那一批照实改：`kalyx/0.3/F05/T04` 与 `kalyx/0.3/F06/T01`。会签的条件不变，$B$ 仍远小于 65,536，不要会签（同页 `:140–146`）。
20. **限额与计费**：不另设限额。命令的工作量、结点、字节、取消与截止都算在程序的 `Context` 上；命令调用自己不开帧，不占 `max_frames`。`iter-map`、`iter-filter` 里用户函数的帧照函数调用算。
21. **结果状态**：命令得到状态而不是值时，程序立即以这个状态结束，它就是整个程序的结果。`approx` 的 `NotConverged`、`Undecided`、`IterationLimit`、`NotApplicable` 都这样，与 `if` 遇到 `Unknown` 得 `Undecided` 一致。超出限额仍是错误 `ResourceLimit`，不是状态。
    - 隔着一层也一样：`call` 调的用户函数、`iter-map` 与 `iter-filter` 的步得到状态时，正在进行的 `for`、`iter-collect` 或 `iter-step` 停下，整个程序以这个状态结束。
    - `iter-filter` 的谓词未决时得 `Undecided`，谓词不是真值时报 `Unsupported`，值契约已经写定（`kalyx@bc0e421d9:docs/components/value/contract.md:249–253`），本文不另定。`kalyx/0.3/F06/T01` D3 中“二选一”的一句照它选状态。
    - 不采纳“变成错误”：旧命令行用例 `approx-reports-the-iteration-limit` 要的就是状态。
    - 不采纳“变成值让程序判断”：0.3 没有装状态的值种类。
22. **真值**：`col-equal` 与 `col-contains` 得到真值；`col-equal` 的 `Unknown` 是普通的值，可以存、可以返回，只有放进 `if` 才使程序以 `Undecided` 结束。
23. **`for` 与迭代器**：来源求值一次，`iter-*` 惰性求值；用户函数作步时，由执行机经 `kalyx/0.3/F03/T03` 的分派接口推进。

### 决策 8：旧测试怎样重放

能重放的 29 个测试，程序文本照 B 改写后都用原型读过。下表的去向：“照写”是只换分隔符、`call` 与命令的写法，并去掉 `eval`；“改写”是还要调整语句或换等价写法；“部分”是只有一部分能重放；“推迟”是等所需的命令。

- 只用 0.3 命令的 22 个：照写 12、改写 10，全部能重放。
- 另 9 个：改写 3、部分 4、推迟 2。
- 标 † 的 13 个要靠循环体里的 `let` 改写外层的同名绑定。程序契约没有写清这一点，见“未改变的事项”第 4 条。

`casxi-cas@f2d2fba:tests/environment/program_loops.rs`，14 个：

| 行 | 测试 | 去向 | 改写与差异 |
| --- | --- | --- | --- |
| 47 | `empty_and_finite_loops_return_unit_and_keep_bindings_in_the_program_frame` † | 改写 | 末句去掉循环变量：0.3 的循环变量不外泄，登差异 |
| 69 | `a_loop_reads_specialized_multiplicities_through_an_array_atomically` | 推迟 | `array`、`array-index` 在 0.5，`col-specialized` 在 0.6 |
| 89 | `source_is_evaluated_once_and_only_iterator_values_are_accepted` † | 照写 | 列表与元组作来源，旧版报错，0.3 能迭代，登差异；数与字符串作来源仍报错 |
| 107 | `nested_loops_share_the_frame_and_return_remains_block_local` † | 改写 | 不读外泄的循环变量；分支里的 `let` 不外泄，改用 `piecewise` 累加 |
| 114 | `functions_branches_pending_arguments_and_iterator_callbacks_share_the_vm` † | 改写 | 参数里不能放 `program { … }`，改成嵌套的命令；局部函数在循环里调用 |
| 140 | `iterator_skip_rounds_do_not_run_the_body` † | 照写 | |
| 162 | `infinite_yields_and_infinite_skips_fail_with_the_request_budget` | 照写 | |
| 207 | `exact_success_budget_includes_the_last_round_and_outer_commit` † | 照写 | 工作量照 0.3 实测 |
| 230 | `loops_do_not_allocate_call_frames_or_native_frames_per_iteration` † | 改写 | 用外层变量记下最后一个值 |
| 264 | `growing_accumulators_and_recursive_calls_keep_resource_errors_uncatchable` † | 照写 | |
| 294 | `loop_keywords_inside_strings_and_nested_blocks_are_data` † | 改写 | 同上一处；5 条语法负例照写 |
| 317 | `program_loop_builds_steps_materializes_copies_and_drops_100000_maps` † | 照写 | 旧版标 ignore，`kalyx/0.3/F06/T01` D3 要求不标 |
| 345 | `map_accumulator_preserves_aliases_and_stricter_receiving_checks` † | 改写 | 循环变量 `i` 是保留名，改名 |
| 365 | `map_replacements_keep_closure_captures_and_distinct_source_bindings` † | 改写 | 同上；循环后要读的名字先在循环外 `let` |

`casxi-cas@f2d2fba:tests/environment/user_functions.rs`，17 个：

| 行 | 测试 | 去向 | 改写与差异 |
| --- | --- | --- | --- |
| 292 | `delayed_locals_closures_higher_order_and_timing` | 改写 | `contains [0,0]; x` 写成 `and(0 <= x, x <= 0)`；`f-ask {}; z; positive` 写成 `is_positive(z)`；条件未决由错误变为状态，登差异 |
| 353 | `composed_analysis_integer_ode_numeric_and_independent_sessions` | 部分 | `approx` 与独立会话两段能重放；积分、二项式系数、微分方程推迟 |
| 469 | `captures_and_returned_closures_match_exact_polynomial_values` | 改写 | 去掉末尾的 `promote`，值不变 |
| 492 | `recursion_higher_order_calls_and_hygiene_match_exact_answers` | 改写 | 去掉 `promote` 与 `fexpr`；`f-subs` 写成 `substitute` |
| 519 | `members_analysis_and_ode_programs_match_exact_answers` | 推迟 | 要 `member`、积分与微分方程 |
| 558 | `a_captured_precision_decides_the_enclosure_width` | 改写 | 函数返回近似球，端点由测试从结果里读，不用 `member` |
| 654 | `failing_programs_report_their_error_and_bind_nothing` | 部分 | 10 条中 6 条去掉 `eval` 后不用命令，与末尾的分支一条都能重放；另 4 条要 `cancel`、`f-solve`、`member`、`promote`。局部函数的参数个数不符，读入时不查，运行时才报错；0.3 的错误种类由 `kalyx/0.3/F06/T01` 定，不是 `InvalidBinding` 时登差异 |
| 704 | `strings_in_programs_are_data` | 照写 | 函数体的显示由 `{ col-concat "a\|"; s }` 变为 `{ run col-concat("a\|", s) }`，登差异 |
| 741 | `programs_build_and_operate_on_collection_values` | 照写 | 条件未决由错误变为状态，登差异 |
| 807 | `copies_of_collection_values_inside_calls_are_checked_with_the_frames` | 改写 | `simplify s` 写成 `s`；字节数照 0.3 实测 |
| 837 | `captures_bound_in_a_nested_frame_are_checked_with_the_frames` | 照写 | 字节数照 0.3 实测 |
| 878 | `captured_collection_values_count_toward_function_storage` | 照写 | 同上；函数体的显示由 `{ col-len L }` 变为 `{ run col-len(L) }`，登差异 |
| 987 | `receiving_capture_limits_cancel_and_deadline_roll_back` † | 部分 | 取消与截止两段把 `factorial` 换成长循环；矩阵一段推迟到 0.4 |
| 1044 | `explicit_stack_ceiling_temporary_limits_and_command_nesting` | 部分 | 递归上限能重放；24 层嵌套的 `promote` 与矩阵推迟 |
| 1207 | `field_operand_does_not_capture_its_same_named_binding` | 改写 | 比较里不能放命令，先 `let v = run col-field(r, field)` |
| 1225 | `then_and_else_are_field_data_in_standalone_calculations` | 照写 | |
| 1244 | `new_map_command_heads_are_data_while_operand_names_are_references` | 照写 | |

这 46 个之外，另有 6 个测试在程序或函数体里用 0.3 的命令，都能重放：照写 5、改写 1。它们用到用户函数或程序，都归 `kalyx/0.3/F06/T01` D3。前三个以用户函数为步，计划里本来就在那里；后三个原在 `kalyx/0.3/F05/T04` 的切片里，那时还没有用户函数与程序，要移过去。

| 位置（`casxi-cas@f2d2fba:tests/environment/`） | 测试 | 去向 | 改写与差异 |
| --- | --- | --- | --- |
| `iterators_commands.rs:198` | `map_and_filter_call_owned_user_functions_with_their_captures` | 照写 | |
| `iterators_commands.rs:251` | `zip_keeps_the_left_value_across_right_skips_and_does_not_consult_after_done` | 照写 | |
| `iterators_commands.rs:323` | `collection_errors_propagate_without_committing_a_partial_list` | 改写 | 谓词 `f-ask {}; z; positive` 写成 `run col-equal(z, 1)`；谓词未决由错误变为状态，谓词得到数由 `Indeterminate` 变为 `Unsupported`，都登差异 |
| `collections.rs:1500` | `concatenations_inside_calls_count_the_active_frames` | 照写 | 字节数照 0.3 实测 |
| `collections.rs:1540` | `pending_values_inside_calls_count_toward_the_totals` | 照写 | 字节数照 0.3 实测 |
| `collections.rs:2245` | `keyed_literals_escape_keys_and_round_trip_nested_kinds` | 照写 | 只有末尾一段用程序，前面的显示往返不等它 |

`collections.rs:906` 的 `every_error_row_names_its_operation` 不在程序里用命令，但要先定义一个用户函数，这一条也随后三个移过去。

另有两条命令行用例也能重放：`collections-program-keeps-string-text`（`col-elem`）与 `approx-reports-the-iteration-limit`（`precision` 与 `approx`，结果是状态 `IterationLimit`）。`approx` 的操作数次序由“精度、作用域、表达式”变为“表达式、精度”（与命令入口的契约相同，表达式是 `input`），登一次差异。

### 决策 9：对任务行的影响

计划变更与本文在同一个 PR，另写一份计划变更记录，正文只列下表的旧文与新文。位置照本文基线的计划页写。任务数、依赖、队列、PR 上限与完整门都不变：`kalyx/0.3/F06/T00` ≤4 PR，`kalyx/0.3/F06/T01` ≤6，`kalyx/0.3/F06/T02` ≤2，`kalyx/0.3/F06/T04` ≤3，`kalyx/0.3/F05/T04` ≤4，`kalyx/0.3/V05/T04` ≤4 与 2 次完整门。

| 任务 | 判据 | 位置 | 加的文字 |
| --- | --- | --- | --- |
| “组织原则” | “负责人的事集中列出” | “批准 ADR 5 次（实例化 ADR 与四份决策）”改为 | “批准 ADR 7 次（实例化 ADR、四份决策、ADR-0108 与 {{ADR:command-calls}}；实例化时为 5 次）” |
| | | “批准命令入口契约的级 2 改动至多 8 批（……）”之后 | “，另有 `kalyx/0.3/F06/T00` 批 1 的两句说明，随 {{ADR:command-calls}} 一起批准” |
| `kalyx/0.3/F06` | 里程碑表的一行 | “（文法、编译结构、”改为 | “（文法、命令调用、编译结构、” |
| `kalyx/0.3/F05/T04` | D3 | “其中以用户函数为步的行”改为 | “其中以用户函数为步、要定义用户函数或运行程序的行” |
| `kalyx/0.3/F06` 一节 | 导言 | “程序与函数体里能写命令，写法由一份补充 ADR 定，另走一个 PR；……都等它”改为 | “程序与函数体里能写命令，写法照 {{ADR:command-calls}}（OD-C103、OD-C106）” |
| `kalyx/0.3/F06/T00` | D1 | “按 `kalyx/0.3/F00/T03` D4 冻结”之后 | “，另含 {{ADR:command-calls}} 的命令调用 4 条，`prog_expr` 照它多一种” |
| | D2 | “（类型清单写进契约）”之后 | “，含命令调用的结点与开放表（{{ADR:command-calls}} 决策 3、5）” |
| | D3 | “不算自由名（各 ≥1 条）”之后 | “；命令名、`run`、字段名与舍入方式也不算（各 ≥1 条）” |
| `kalyx/0.3/F06/T01` | D1 | “冻结的 `machine.rs` 786 行只作参照）”之后 | “，含程序中的命令调用（{{ADR:command-calls}} 决策 7）：开放表的每个命令都在分派表中，操作数的个数与次序相符（1 个测试），每个命令在程序中 ≥1 条正例，错误不加嵌套帧（1 个测试），`approx` 的状态成为程序的结果（1 个测试）” |
| | D4 | “有 P0 显示”之后 | “（其中命令调用的显示照 {{ADR:command-calls}} 决策 5）” |
| | D5 | “由 `kalyx/0.3/F06/T04` D3 启用）”之后 | “，用到命令的 31 个集成测试照 {{ADR:command-calls}} 决策 8 的表改写、登差异或推迟” |
| `kalyx/0.3/F06/T02` | D1 | “ADR 的算例逐条作测试（不少于 8 条……）”之后 | “，含 {{ADR:command-calls}} 的 3 条” |
| | D3 | “供 krepi 按固定提交登记”之后 | “，其中命令调用 ≥3 条” |
| `kalyx/0.3/F06/T04` | D3 | “（`program` 内的 `approx`）”之内 | “，写法照 {{ADR:command-calls}}” |
| `kalyx/0.3/V05/T04` | D1 | “照文法 ADR 的产生式”改为 | “照文法 ADR 与 {{ADR:command-calls}} 的产生式” |
| | D3 | “捕获值按值编码（捕获即冻结）”之后 | “，函数体与程序中的命令调用照 {{ADR:command-calls}} 决策 5 的形状，陈述以开放表为参数，不列命令名” |
| | 停止条件 (1) | “以文法 ADR 为准裁定”改为 | “以文法 ADR 与 {{ADR:command-calls}} 为准裁定” |

ADR 的次数由 5 改为 7：本文算一次，ADR-0108 在 OD-C79 批准时这一行没有改，一并补上。ADR-0096 决策 18 的次数是实例化时的数，不改，照前例（`progress/data/kalyx-0.3/od-c96-plan-change.tsv` 第 50 条）。

工作量（估计，不是实测）：

- `kalyx/0.3/F06/T00` 批 1 的生产代码多约 200 行，开工草稿的估计由 1,100 改为约 1,300，停止线（1.5 倍）由 1,650 改为 1,950；批 2、批 3 各多几十行。产生式由 16 条变 20 条，契约的例子由 82 个变 105 个。
- `kalyx/0.3/V05/T04` 的陈述多约 80 行（形状一行、开放表作参数、最后查的一步）。OD-C103 A2 新定的 2,500 行没有算命令调用，加上约为 2,580 行，超过估计，仍在 3,750 行的拆版线之内；估计数由它的开工记录复核后冻结。产生式由 56 条变 60 条。证明侧没有另估，由它的开工复核一并算。
- `kalyx/0.3/F06/T01` 多一处由操作到库函数的分派与它们的测试，放在执行机那一批，用尽预算照 TS-07 停。

kalyx 的文档由各批顺带改（行号为 `kalyx@bc0e421d9`）：

| 哪一批 | 改哪里 |
| --- | --- |
| `kalyx/0.3/F06/T00` 批 1 | 文法契约的产生式、记号与关键字两张表、`LexMode::Extended` 一句，另加开放表；`docs/semantics.md` 的产生式、记号表、关键字表与说明（`:340–475`）；命令入口契约的两句（第 10 条） |
| 批 2 | 两处骨架中的 `ProgExpr`（文法契约 `:899–913`、`docs/semantics.md:481–494`）；程序契约的编译结构一节（`:68–88`） |
| 批 3 | 依赖契约的规则 9 与算例 11–13，写着十个算例的三处（`:194`、`:196`、`:291`）一起改；程序契约的捕获一段（`:113–119`）写明命令名、`run` 与词不捕获 |
| `kalyx/0.3/F06/T01` | 程序契约的执行与显示两节 |
| `kalyx/0.3/V05/T04` 的陈述 PR | 编码契约中用户函数与程序两条（`:288–297`）、公共规则 7 的例外 |

## 原型结果

抛弃式脚本，不入库，在 `artifacts/kalyx/0.3-command-calls/proto/`。它在文法决策用过的解析器原型上加三种写法。

| 核对 | A | B | C |
| --- | --- | --- | --- |
| 0.1–0.2 语料的 28,971 个操作数，读入结果变了的 | 0 | 0 | 0 |
| 语料中 21,337 个表达式放进 `let`，读法变了的 | 0 | 0 | 0 |
| 程序文法开工草稿的 243 条解析用例，读法变了的 | 0 | 0 | 0 |
| 200,000 个随机程序中原来就合法的 193,298 个，意思变了的 | 29 | 0 | 0 |
| 含命令的随机程序中能推导的，有两种以上推导的（A 15,299 个，B 15,264 个） | 7,165 | 0 | 未测 |

- A 的反例如 `{ iter-list(x) }`：它现在的意思是 `iter` 减 `list(x)`。会话里有函数 `len` 时，`{ col-len(then) }` 也变。操作索引里以现有调用头结尾的还有 `alg-root`、`complex-root`、`principal-root`，以后开放时会同样相撞。
- 倒数第二行的随机程序故意多用 `run`、`iter`、`range`、`list` 这类名字，比例不代表真实的程序。
- 最后一行不看解析器尝试的次序，直接照产生式数推导的个数。C 没有新的记号组合，它的问题是名字，不是歧义。
- 能重放的 29 个旧测试与 2 条命令行用例写成 64 段文本，58 段应当读得进，6 段应当报错，三种写法都相符，读得进的三种语法树相同。另外 6 个测试写成 15 段，都读得进。
- 第 2 条：810 段文本，`run` 后面有名字而名字后面不是左括号，结果全部同没有命令调用时一样，错误的种类与位置在内。其中有 `{ run x @ }` 一类，名字后面的字符不成记号。
- 决策 5 的字节格式：60,000 棵随机的树（28,267 种）编码后都读得回来，不同的树字节不同；随机改过的字节，凡读得进的，重新编码都得到原来的字节；结点限额恰好够就通过，少一个就失败。表外的命令与表外的词不看表也能整个读完，只在最后一步被拒；换一张更大的表就读得进，`round` 就是这样试的。
- 显示（第 16 条）：100,000 棵随机的树写成文本再读回，67 棵不符，都是 `for a in call do { … }` 一类，即第 2 条末尾所说 `call` 的旧读法。
- 两轮评审各写了一个不看解析器、只照产生式数推导的程序。解析器改成第 2 条的读法之后，两个都重跑过：
  - 第一个：不超过 5 个记号的 100,683 段文本全部相符。17,116 段随机文本有 2 段不符，都是 `if true*for then …` 一类，解析器原型本来就这样读条件开头的 `true`，与命令调用无关。
  - 第二个：476,049 段短文本，有两种以上推导的 0 段，原有程序改了意思的 0 段，与解析器不符的 0 段。
  - 含 `call then`、`call do` 的（11,242 段、1,458 段与 4,132 段）没有比合法与否，原因见第 2 条。

## 不采纳的方案

- **负责人未选的写法**（OD-C106 A1）：
  - `iter-range(0, 3)`（决策 1 的 A）：最短，也最像旧写法。连字符也是减号，`iter-list(x)` 现在就能读成 `iter` 减 `list(x)`；多一个空格意思就变；以后每开一个命令，都可能改掉已有程序的意思。
  - `iter_range(0, 3)`（决策 1 的 C）：不改词法。同一个命令有两个名字；22 个名字（含 `precision`、`approx`）从此不能作函数名，每多开一个就再少一个。
- **负责人未选的开放范围**（OD-C106 A2）：
  - 24 个，再加 `ball` 与 `round`：它们与 `precision` 是一套，但旧程序测试没有用到。
  - 36 个，在 22 个之上加 14 个，含 `ball` 与 `round`：操作数只有“值”和“词”、又不牵动错误行格式的都开（决策 3 中不开放的 70 个，表的最后一行）。每个都要加测试，程序文法与执行机两个任务的 PR 上限可能不够。
- **负责人未选的位置**（OD-C106 A3）：
  - 算式和比较里也能写（决策 4 的 C）：写起来最顺手。求值要能在算式中途停下来跑命令，表达式的结构、编码规格与证明都要改，几个任务的预算要重估。
  - 只能作 `let` 的值（决策 4 的 B）：执行部分最简单。`for` 和 `if` 里用命令都要多写一句。
- **决策 2、5、7 的候选表中没有选的各项**，理由在表中。
- **不开放命令，0.3 只靠递归与 `call`**：负责人已否（OD-C103 A1）。
- **等 `kalyx/0.3/F06/T00` 做完再另开一个 PR 加命令**：负责人已否（同上）；编译结构与自由名分析要改两遍。

## 未改变的事项

1. 0.1–0.2 的 7 个解析入口、`literal_input` 与 `parse_with_calls` 不变。
2. 命令在命令入口、一次性 CLI 与 REPL 的写法不变；`run` 只在程序与 `:=` 的函数体里、以及 `call` 的参数里有意义。
3. 执行 `program { … }` 的操作怎样登记，仍照 CD-129 由 `kalyx/0.3/F06/T01` 先送签再写。
4. 本文不定程序契约没有写清的两处，都归 `kalyx/0.3/F06/T01`：循环体里的 `let` 改不改外层的同名绑定（冻结树改，所以循环能累加）；以 `for`、`let` 或局部 `fn` 结尾的块得什么值（冻结树的 `for` 得空元组）。
5. `member` 仍推迟到 0.4，`promote` 仍推迟到 0.7。
6. 现在不按命令的能力类别限制能跑什么：目标全集只登记了 CAP-19 的能力集合与分派表的能力类别槽，不预占版本（[带入的条目](../../plans/kalyx-target-scope.md#带入的条目)）。以后要做时，执行机从分派表取操作的地方（第 10 条）也要加同样的判断，不然会漏掉程序里的命令。

## 后果与取舍

- **代价**：程序里的命令比旧写法多一个 `run`；放进算式与比较前要先 `let`；`approx` 在程序里少了作用域与代入两种操作数；程序里的命令出错时，错误不指出是哪个命令、哪一句；`kalyx/0.3/F06/T00` 要等本文批准才能开第一批。
- **收益**：现有写法的意思一个不变；以后开放操作数只有值与词的命令，只改开放表与执行机，文法、字节格式与证明不动；命令调用不改错误行的格式，也不加嵌套帧，不要 krepi 会签；依赖提取与捕获仍是一条规则。

## 复核条件

1. `kalyx/0.3/F06/T00` 的实现中，某条 0.1–0.3 已合并的语料或用例因 `run` 改了读法。
2. 要开放的命令需要“值”与“词”以外的操作数，或会进嵌套错误类别。
3. 程序的错误要指出是哪一个命令：那要改嵌套帧的上界。
4. 用户普遍要在算式里直接写命令。

复核结论写入新的 ADR，不追改本文。

## 执行与证据

- 本文与计划变更、计划变更记录、两处页首注记在同一个 koine PR。OD-C105 A4 定的目标全集登记（Kamp 的六条请求）也随这个 PR 合（`artifacts/kalyx/0.3-line/owner-answers-kalyx-20261223T1540Z.json`，SHA-256 `f4868a7f2b78c22d715683850cfb5929a87d1a852cb20a98d777b7ef3a8f27da`，不入库）。这个 PR 只记录负责人的决定，照 TS-03 不计入任何任务预算。
- `concludes` 只能列整号：OD-C103 中本文只管 A1。题 4 的回答登为 OD-C109。
- 次序：本文接着 koine#1651（OD-C103 A2–A4 与 OD-C104）与 koine#1656（OD-C105 A2）改相同的任务行，两个都已在基线中。
- 核对的命令是 `python3 -I check.py`、`python3 -I ambiguity.py`、`python3 -I examples.py`、`python3 -I codec.py` 与 `python3 -I ops.py`，在“原型结果”一节所写的目录中运行，2026-12-23 五个都以 0 退出。各文件的摘要在那个目录的 `SHA256SUMS`（SHA-256 `61c5a66ee4fc3d2c2c9b6116ab799619537045255da7ef199bb266831a0414a0`）；重跑评审的程序的日志是其中的 `r3-*.log`，程序在 `review-r1-grammar/` 与 `review-r2-grammar/`。只跑了 Python 原型，没有跑 Rust 或 Lean。
