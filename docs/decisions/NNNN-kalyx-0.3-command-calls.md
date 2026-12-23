---
kind: adr
date: 2026-12-23
status: proposed
projects: [kalyx]
relations:
  - {type: revises, adr: ADR-0103, part: "规范文法甲的 prog_expr 与乙的 ProgExpr：各加一种，即命令调用"}
  - {type: revises, adr: ADR-0105, part: "D4 专节二的判断规则：加第 9 条，命令调用"}
  - {type: consistent-with, adr: ADR-0038, part: "S1 与 S3：文法只在原来报错的位置上扩展，关键字只按位置取义"}
  - {type: consistent-with, adr: ADR-0102, part: "DP10：用户函数与程序的编码不含源文本"}
concludes: [OD-C103]
---

# {{ADR:command-calls}}：kalyx 0.3 的程序里怎样写命令调用

- 日期：2026-12-23（America/Los_Angeles）；负责人定方向也在同日。
- 编号：{{ADR:command-calls}}，由 kalyx 项目会话从台账领取。写作时 main（`koine@fcbc45c69`）上最大的编号是 0116。
- 状态：草稿。题 1–3 等负责人选，全文另等负责人批准一次（OD-C103 A1 的要求），批准后 `status` 改为 `accepted`。写明“负责人已定”“负责人已否”的直接来自 OD-C103 或 OD-C104；标“待负责人选”的照推荐项写，换选项就改对应的决策；标“设计定”的是写作时的选择，理由写在旁边，随全文一起批准。
- 后续变更：暂无。
- 依据：
  - `artifacts/kalyx/0.3-line/owner-answers-kalyx-20261223T1425Z.json`（SHA-256 `5e92c18e04b289c15f0d5fee297a275b8f2b45537387275f966518899885599c`，不入库），登为 OD-C103。A1 选推荐项“能，先批补充 ADR 再做”。选项说明：“补充 ADR 定写法、开放哪些命令（至少 iter-*、col-*、precision、approx，会改动会话的不开放）、能放的位置。并进程序文法任务 F06/T00 的第一批，PR 上限仍为 4。”A2–A4 与本文无关，由另一个 PR（下称前一个计划变更）承接。
  - `artifacts/kalyx/0.3-line/owner-answers-kalyx-20261223T1431Z.json`（SHA-256 `eb0a3da0f27e1d78d86fad789af1fb3c0538fe916ca80519632f2e2a9b4cf6cc`，不入库），登为 OD-C104。A3 改正 ADR-0105 的规则 1，本文的规则 9 照改正后的读法写。
- 关系：修订 [ADR-0103](0103-kalyx-0.3-grammar.md) 两处、[ADR-0105](0105-kalyx-0.3-session.md) 一处，见 YAML 头。两份的正文不改，页首各加注记，次序见“执行与证据”。
- 基线：`koine@fcbc45c69`、`kalyx@bc0e421d9`、冻结树 `casxi-cas@f2d2fba`。
- 公开性：本文在私有仓库中。写进 kalyx 的文字只写文法与行为，不写本文、决定、发现与任务的编号。

## 背景

1. ADR-0103 的骨架给命令调用留了位置，没有定写法（`koine@fcbc45c69:docs/decisions/0103-kalyx-0.3-grammar.md:303–304`，契约 `kalyx@bc0e421d9:docs/components/syntax/contract.md:910–911`）。它把这件事交给会话决策，ADR-0105 没有提到。
2. 程序离不开命令。`r.field` 不收，读记录字段只有 `col-field` 一条路（`koine@fcbc45c69:docs/decisions/0103-kalyx-0.3-grammar.md:128`）；`for` 的次数要靠 `iter-range`。
3. 旧写法 `iter-range 0; 3` 不能照搬：
   - 分号已经是语句的分隔（ADR-0103 决策 5）。
   - 名字只由字母、数字和下划线组成，`iter-range` 会切成 `iter`、`-`、`range` 三个记号。ADR-0103 不收 `if-zero`，理由之一就是这个。
4. 冻结树有 46 个程序集成测试，31 个在程序里用了命令：22 个只用 0.3 有的命令，9 个用到 0.3 没有的。

## 待负责人选的题

推荐项排在第一。题 4 在评审之后单独问。

**题 1：在程序里调用命令，写成哪种样子？** 例：从 0 数到 2，旧写法是 `iter-range 0; 3`。

- `run iter-range(0, 3)`（推荐，下文的 B）。前面加一个词 `run`，名字与命令行里一样。现有写法的意思都不变，以后多开命令也不变。代价是每处多写一个词。
- `iter-range(0, 3)`（A）。最短，也最像旧写法。代价：连字符也是减号，`iter-list(x)` 现在就能读成 `iter` 减 `list(x)`；多一个空格意思就变；以后每开一个命令，都可能改掉已有程序的意思。
- `iter_range(0, 3)`（C）。不改词法。代价：同一个命令有两个名字；22 个名字（含 `precision`、`approx`）从此不能作函数名，每多开一个就再少一个。

**题 2：第一批开放哪些命令？**

- 22 个（推荐）：12 个 `iter-*`、8 个 `col-*`、`precision`、`approx`。可重放的旧程序测试都够用。以后要加，只加表里的一行，不改文法。
- 再加 `ball` 与 `round`，共 24 个。它们与 `precision` 是一套；旧程序测试没有用到。
- 再加 14 个，共 36 个：凡操作数写得出、又不牵动错误行格式的都开（`ball`、`round`、`simplify`、`alg`、`radical` 等，见决策 3 的表）。每个都要加测试，程序文法与执行机两个任务的 PR 上限可能不够。

**题 3：命令能写在程序的哪些地方？**

- 凡 `call f(…)` 能写的地方（推荐）：`let` 的值、`for` 的来源、单独一句、`return`、`if` 的整个条件、`call` 的参数、另一个命令的操作数。不能写在算式和比较里：`if run col-len(s) == 0` 要先写 `let n = run col-len(s)`，再写 `if n == 0`。
- 算式和比较里也能写。写起来最顺手。代价：求值要能在算式中途停下来跑命令，表达式的结构、编码规格与证明都要改，几个任务的预算要重估。
- 只能作 `let` 的值。执行部分最简单。代价：`for` 和 `if` 里用命令都要多写一句。

**题 4：批准本文。** 前三题选定并改好之后，附评审结论再问。

## 决策

下文“决策 n”指小节，“第 n 条”指小节里连续编号的条。

### 决策 1：写法（待负责人选，题 1）

| 候选 | 对文法与词法的影响 | 与已定的名字、`call f(a, b)` 的关系 | 代价 |
| --- | --- | --- | --- |
| **B（推荐）**：引导词 `run iter-range(0, 3)` | `prog_expr` 多一种开头。只有 `run` 后面那一处把连字符读进名字，别处的 `-` 仍是减号 | 与 `call f(a, b)` 平行：`call` 调用户函数，`run` 调命令。`run` 不是保留名，照样能作变量名和函数名 | 每处多写一个词 |
| A：`iter-range(0, 3)` | 值的开头要先试命令名，再退回减法 | `iter-list(…)`、`iter-map(…)` 与 `list`、`map` 两个构造头相撞；会话里若有函数 `range`，`iter-range(0, 3)` 也有两种读法 | 见下文的原型结果 |
| C：下划线别名 `iter_range(0, 3)` | 词法不变，值位多 22 个调用头 | 禁用的函数名由 5 类变为 6 类，多 22 个；要另写一份别名对照 | 同一命令两个名字；多开命令会使用户已有的同名函数失效 |

1. **取 B，引导词用 `run`。** 与 ADR-0103 去掉 `if-zero` 的理由一致，也只在原来报错的位置上扩展（ADR-0038 的 S1、S3）。
2. **`run` 只按位置取义**（设计定）。它在一个值的开头，后面紧跟名字，而且这个名字不是 `do` 或 `then` 时，才是引导词。所以 `run + 1`、`for x in run do { … }`、`call run(3)` 仍把 `run` 当普通名字。
3. **命令名是一个记号**（设计定）。从 `run` 后面的名字起，遇到连字符且紧接着是字母、数字或下划线就并进来。`run iter - range(0, 3)` 有空格，读到的名字是 `iter`，报错。
4. **不复用 `call`**（设计定）。`precision`、`approx` 没有连字符，`call precision(…)` 分不清是命令还是用户的函数；依赖提取对两者的算法又不同（决策 6）。

同一批旧例子的三种写法：

| 旧写法（冻结树） | B（推荐） | A | C |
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
| `command_name` | `run col-len(s)`；`run precision(40, nearest)` | `run simplify(x)`（`Unsupported`：没有开放）；`run iter - range(0, 3)`（`Unsupported`：名字是 `iter`）；`run 1(2)`（`Syntax`） |
| `command_operand` | `run iter-map(s, inc)`；`run approx(sin(t), call f(8))` | `run col-len({ 1 })`（`Syntax`）；`run col-len(let x = 1)`（`Syntax`） |
| `operand_word` | `run col-field(r, then)`；`run precision(8, down)` | `run col-field(r, "x")`（`Syntax`）；`run precision(8, closest)`（`Syntax`）；`run col-field(r, run col-len(s))`（`Syntax`） |

读入时的错误（设计定）：名字不在开放表中报 `Unsupported`，区间是那个名字，与命令入口对未知操作的种类相同，消息是固定文字，不带用户写的名字；个数不对报 `Syntax`，区间从命令名起到右括号，与 `call` 的元数不符相同。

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
   - 作用域不写，用程序所见的会话假设的只读快照（`kalyx@bc0e421d9:docs/components/program/contract.md:226–228`）。
   - 代入不写，用 `substitute`：`run approx(substitute(sin(t), t = 1/3), P)`。两种做法都给出认证的包络，端点可以不同，所以不保证逐字节相同。
   - 以区间作代入值（`t = [0, 1]`）在程序里写不出，要在命令入口做。旧程序测试与命令行用例里的 `approx` 都写空作用域，没有代入。
9. **与 CD-129 一致**：程序中值操作数的 `lit_expr` 就是 `literal_input` 的那一条。`col-*` 在命令入口的操作数也应当用 `literal_input` 读，同一个操作数在两处的读法才相同。命令入口的文字仍由 CD-129 所列的任务写，本文不处置它。

### 决策 3：开放哪些命令（待负责人选，题 2）

负责人已定下限：`iter-*`、`col-*`、`precision`、`approx`；会改动会话的不开放（OD-C103 A1）。推荐只开这 22 个。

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

10. **开放表是静态的一张表**，每行写名字、个数与各位的种类，放在 `kalyx::syntax`，不进函数注册表。个数照冻结树与命令入口契约；`kalyx/0.3/F05/T04`、`kalyx/0.3/F06/T01` 登记命令时若有不同，在同一批改表。
11. **以后加命令**：操作数只有值与词、又不进嵌套错误类别的，加一行表和测试，走计划变更，不另写 ADR。要新的一种操作数，或要进嵌套错误类别的，另写 ADR；后者还要 krepi 会签。

命令入口契约的操作索引现有 72 个（`kalyx@bc0e421d9:docs/components/command/contract.md:593–664`），开放 2 个，不开放 70 个：

| 不开放的理由 | 数目 | 命令 |
| --- | --- | --- |
| 只在会话中运行，两个会改动会话 | 3 | `session-set`、`session-get`、`session-clear` |
| 会进嵌套错误类别；从程序进去要先送 krepi 会签 | 6 | `alg-at`、`contains`、`rel-and`、`rel-or`、`rel-not`、`field-value` |
| 要读请求的变量字段，程序里没有这种写法 | 27 | `expand`、`diff`、`divrem`、`gcd`、`gcdex`、`resultant`、`discriminant`、`compose`、`squarefree`、`roots`、`count-roots`、`refine`、`factor`、`apart`、`mdiff`、`f-diff`、`rat-diff`、`f-series`、`alg-root`、`minpoly`、`at`、`complex-roots`、`complex-root`、`complex-minpoly`、`complex-at`、`ineq`、`number-field` |
| 操作数是作用域、性质、集合、数域、代入或变量表 | 20 | `fexpr`、`f-refine`、`ask`、`f-ask`、`poly-ring`、`mpoly`、`mdiv`、`mgcd`、`mfactor`、`mp-at`、`msubs`、`f-subs`、`subs`、`interval`、`set`、`set-union`、`set-intersect`、`set-difference`、`set-complement`、`field-element` |
| 写得出，但没有用例要（文法随首个使用者扩展） | 14 | `eval`、`simplify`、`alg`、`radical`、`alg-compare`、`complex`、`conjugate`、`norm2`、`principal-root`、`complex-equal`、`complex-real`、`complex-imag`、`ball`、`round` |

还没有登记的命令：

- `iter-*` 12 个与 `col-*` 8 个开放。
- `col-specialized` 不开放：它读 0.6 的专门化值，0.3 不交付。
- `session-vars`、`assume`、`assumptions`、`fn`、`call` 不开放：只在会话中运行。程序里另有局部 `fn` 与 `call f(…)`。
- `rand-stream`、`rand-fork`、`rand-int`、`rand-permute`、`encode-value`、`decode-value`、`value-digest`、`deps` 不开放：没有用例要。前四个的操作数大多是值，以后可以照第 11 条加。

### 决策 4：能放的位置（待负责人选，题 3）

| 候选 | 做法 | 优点 | 代价 |
| --- | --- | --- | --- |
| **A（推荐）**：`prog_expr` 的第三种 | 与 `call f(…)` 能放的地方相同 | 规则只有一条；表达式的结构不变 | 要用在算式里先写一个 `let` |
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
| **A（选定）**：一种形状 `0x22`，命令名存文本，种类不写 | 哪一位是词由命令名与位置定出 | 同 `call`、`usercall` 的写法；“只有一种可能的字段不写”照旧成立 | 解码要查开放表 |
| B：每个操作数前写一个种类字节 | 结构自己说明种类 | 不查表也能拆开 | 字节重复了表里的信息，解码还得核对两者一致 |
| C：每个命令一种形状代码 | 命令名不占字节 | 编码最短 | 22 种形状，每加一个命令规格就多一节 |

12. **形状表加一行**（`kalyx/0.3/V05/T04`，34 种变 35 种）：

| 项 | 内容 |
| --- | --- |
| 形状与代码 | `commandcall`，`0x22` |
| 自身数据 | 命令名、操作数个数 n、其中的各个词，照源次序 |
| 子结点 | 其中的各个值，照源次序 |
| 费用 | (1, 命令名字节 + 各个词的字节) |
| 边读边查 | 命令名在开放表中；n 是表中允许的个数；词合法，舍入方式是五个之一 |
| 骨架 | `ProgExpr::CommandCall` |
| 立即函数（`=`）的函数体里 | 不能出现（形状表 `core` 一列写“否”） |

13. **没有源文本与区间**。`run`、空白与括号都不进结点；写法不同而结点相同的程序编码相同。解码时查不过的，错误种类与 `usercall` 的名字查不过时相同。
14. **深度与计费**同 `call` 的调用形：
    - 读入时，命令调用算 1 个语法结点、计 1 单位，左圆括号开一层深度；每个词算 1 个语法结点，同 `derivative` 的变量与记录的键；命令名不另算，它的字节在读入时已计。
    - 编译结构里，它算 1 个结点、占一层深度；词只计字节。

### 决策 6：依赖提取与捕获（设计定）

ADR-0105 的 D4 专节加第 9 条。记 $V(c)$ 为命令 $c$ 的值操作数的位置，由开放表写定：

15. **规则 9，命令调用：** $\mathrm{FR}(\text{CommandCall}(c, o_1, \dots, o_n), L) = \bigcup_{i \in V(c)} \mathrm{FR}(o_i, L)$。命令名、引导词 `run` 与各个词都不贡献名字；操作数里的函数名是普通符号，照规则 1 算。

捕获用同一条规则：定义函数时冻结的名字，就是函数体的自由名中当时有绑定的那些。规则 1 照 OD-C104 A3 改正后的读法：看结点的种类，不看名字。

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
| **A（选定）**：直接调命令背后的库函数 | 操作数从左到右求成值，交给库函数；共用程序的那一份 `Context` | 不重读文本；不加错误帧；计费与库调用相同 | 执行机要按命令名分派 |
| B：每个命令走一次 `execute` | 组一个请求再运行 | 复用命令入口 | 值要写成文本再读回；请求自带入口帧，套在程序的帧下面就多一层，要 krepi 会签 |
| C：A，另加一层写着命令名的错误帧 | 出错时看得出是哪个命令 | 好查错 | 嵌套帧的上界由 1 变 2，要 krepi 会签 |

16. **错误**：库函数的错误原样中止程序，会话不变，程序里接不住。错误行只有入口帧，指执行程序或 `call` 的那个操作；编译结构没有区间，所以不指出是第几句。消息是库里的固定文字，不带命令名与用户的文字。
17. **嵌套帧的上界不变**。22 个命令都不进四个嵌套类别，命令调用也不加帧，所以 $d = 1$ 与回退行的上界都不动（`kalyx@bc0e421d9:docs/components/command/contract.md:998–1011`），`kalyx/0.3/F06/T01` 的停止条件 (1) 不触发。命令调用是解析器的一种新写法，照契约只需按契约改动评审（同页 `:134–136`）。
18. **限额与计费**：不另设限额。命令的工作量、结点、字节、取消与截止都算在程序的 `Context` 上；命令调用自己不开帧，不占 `max_frames`。`iter-map`、`iter-filter` 里用户函数的帧照函数调用算。
19. **结果状态**：命令得到状态而不是值时，程序立即以这个状态结束，它就是整个程序的结果。`approx` 的 `NotConverged`、`Undecided`、`IterationLimit`、`NotApplicable` 都这样，与 `if` 遇到 `Unknown` 得 `Undecided` 一致。超出限额仍是错误 `ResourceLimit`，不是状态。
    - 不采纳“变成错误”：旧命令行用例 `approx-reports-the-iteration-limit` 要的就是状态。
    - 不采纳“变成值让程序判断”：0.3 没有装状态的值种类。
20. **真值**：`col-equal` 与 `col-contains` 得到真值；`col-equal` 的 `Unknown` 是普通的值，可以存、可以返回，只有放进 `if` 才使程序以 `Undecided` 结束。
21. **`for` 与迭代器**：来源求值一次，`iter-*` 惰性求值；用户函数作步时，由执行机经 `kalyx/0.3/F03/T03` 的分派接口推进。

### 决策 8：旧测试怎样重放

能重放的 29 个测试，程序文本照 B 改写后都用原型读过。下表的去向：“照写”是只换分隔符、`call` 与命令的写法；“改写”是还要调整语句或换等价写法；“部分”是只有一部分能重放；“推迟”是等所需的命令。

- 只用 0.3 命令的 22 个：照写 12、改写 10，全部能重放。
- 另 9 个：改写 3、部分 4、推迟 2。
- 标 † 的 13 个要靠循环体里的 `let` 改写外层的同名绑定。程序契约没有写清这一点，见“未改变的事项”第 4 条。

`casxi-cas@f2d2fba:tests/environment/program_loops.rs`，14 个：

| 行 | 测试 | 去向 | 改写与差异 |
| --- | --- | --- | --- |
| 47 | `empty_and_finite_loops_return_unit_and_keep_bindings_in_the_program_frame` † | 改写 | 末句去掉循环变量：0.3 的循环变量不外泄，登差异 |
| 69 | `a_loop_reads_specialized_multiplicities_through_an_array_atomically` | 推迟 | `array`、`array-index` 在 0.5，`col-specialized` 在 0.6 |
| 89 | `source_is_evaluated_once_and_only_iterator_values_are_accepted` † | 照写 | 列表与元组作来源，旧版报错，0.3 能迭代，登差异 |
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
| 654 | `failing_programs_report_their_error_and_bind_nothing` | 部分 | 10 条中 6 条去掉 `eval` 后不用命令，与末尾的分支一条都能重放；另 4 条要 `cancel`、`f-solve`、`member`、`promote` |
| 704 | `strings_in_programs_are_data` | 照写 | |
| 741 | `programs_build_and_operate_on_collection_values` | 照写 | 条件未决由错误变为状态，登差异 |
| 807 | `copies_of_collection_values_inside_calls_are_checked_with_the_frames` | 改写 | `simplify s` 写成 `s`；字节数照 0.3 实测 |
| 837 | `captures_bound_in_a_nested_frame_are_checked_with_the_frames` | 照写 | 字节数照 0.3 实测 |
| 878 | `captured_collection_values_count_toward_function_storage` | 照写 | 同上 |
| 987 | `receiving_capture_limits_cancel_and_deadline_roll_back` † | 部分 | 取消与截止两段把 `factorial` 换成长循环；矩阵一段推迟到 0.4 |
| 1044 | `explicit_stack_ceiling_temporary_limits_and_command_nesting` | 部分 | 递归上限能重放；24 层嵌套的 `promote` 与矩阵推迟 |
| 1207 | `field_operand_does_not_capture_its_same_named_binding` | 改写 | 比较里不能放命令，先 `let v = run col-field(r, field)` |
| 1225 | `then_and_else_are_field_data_in_standalone_calculations` | 照写 | |
| 1244 | `new_map_command_heads_are_data_while_operand_names_are_references` | 照写 | |

另有两条命令行用例也能重放：`collections-program-keeps-string-text`（`col-elem`）与 `approx-reports-the-iteration-limit`（`precision` 与 `approx`，结果是状态 `IterationLimit`）。`approx` 的操作数次序由“精度、作用域、表达式”变为“表达式、精度”（与命令入口的契约相同，表达式是 `input`），登一次差异。

### 决策 9：对任务行的影响

计划变更与本文在同一个 PR，另写一份计划变更记录，正文只列下表的旧文与新文。位置照前一个计划变更之后的计划页写。任务数、依赖、队列、PR 上限与完整门都不变：`kalyx/0.3/F06/T00` ≤4 PR，`kalyx/0.3/F06/T01` ≤6，`kalyx/0.3/F06/T02` ≤2，`kalyx/0.3/F06/T04` ≤3，`kalyx/0.3/V05/T04` ≤4 与 2 次完整门。

| 任务 | 判据 | 位置 | 加的文字 |
| --- | --- | --- | --- |
| `kalyx/0.3/F06` 一节 | 导言 | “程序与函数体里能写命令，写法由一份补充 ADR 定，另走一个 PR；……都等它”改为 | “程序与函数体里能写命令，写法照 {{ADR:command-calls}}” |
| `kalyx/0.3/F06/T00` | D1 | “按 `kalyx/0.3/F00/T03` D4 冻结”之后 | “，另含 {{ADR:command-calls}} 的命令调用 4 条，`prog_expr` 照它多一种” |
| | D2 | “（类型清单写进契约）”之后 | “，含命令调用的结点与开放表（{{ADR:command-calls}} 决策 3、5）” |
| | D3 | “不算自由名（各 ≥1 条）”之后 | “；命令名、`run`、字段名与舍入方式也不算（各 ≥1 条）” |
| `kalyx/0.3/F06/T01` | D1 | “冻结的 `machine.rs` 786 行只作参照）”之后 | “，含程序中的命令调用（{{ADR:command-calls}} 决策 7）：开放表的每个命令都在分派表中，操作数的个数与次序相符（1 个测试），每个命令在程序中 ≥1 条正例，错误不加嵌套帧（1 个测试），`approx` 的状态成为程序的结果（1 个测试）” |
| | D5 | “按序重放并不再标为待启用”之后 | “，用到命令的 31 个集成测试照 {{ADR:command-calls}} 决策 8 的表改写、登差异或推迟” |
| `kalyx/0.3/F06/T02` | D1 | “ADR 的算例逐条作测试（不少于 8 条……）”之后 | “，含 {{ADR:command-calls}} 的 3 条” |
| | D3 | “供 krepi 按固定提交登记”之后 | “，其中命令调用 ≥3 条” |
| `kalyx/0.3/F06/T04` | D3 | “（`program` 内的 `approx`）”之内 | “，写法照 {{ADR:command-calls}}” |
| `kalyx/0.3/V05/T04` | D1 | “照文法 ADR 的产生式”改为 | “照文法 ADR 与 {{ADR:command-calls}} 的产生式” |
| | D3 | “捕获值按值编码（捕获即冻结）”之后 | “，函数体与程序中的命令调用照 {{ADR:command-calls}} 决策 5 的形状” |

工作量（估计，不是实测）：

- `kalyx/0.3/F06/T00` 批 1 的生产代码多约 200 行，开工草稿的估计由 1,100 改为约 1,300，停止线（1.5 倍）由 1,650 改为 1,950；批 2、批 3 各多几十行。产生式由 16 条变 20 条，契约的例子由 82 个变 105 个。
- `kalyx/0.3/V05/T04` 的陈述多约 50 行，在 OD-C103 A2 新定的 2,500 行之内；产生式由 56 条变 60 条。
- `kalyx/0.3/F06/T01` 多一处按 22 个名字的分派与它们的测试，放在执行机那一批，用尽预算照 TS-07 停。

kalyx 的文档由各批顺带改：文法契约与 `docs/semantics.md` 的关键字表在批 1；程序契约的骨架在批 2；依赖契约的规则 9 与算例在批 3；程序契约的执行一节在 `kalyx/0.3/F06/T01`。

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
- 能重放的 29 个旧测试与 2 条命令行用例写成 64 段文本，58 段应当读得进，6 段应当报错，三种写法都相符，读得进的三种语法树相同。

## 不采纳的方案

- **各候选表中没有选的各项**，理由在表中。
- **不开放命令，0.3 只靠递归与 `call`**：负责人已否（OD-C103 A1）。
- **等 `kalyx/0.3/F06/T00` 做完再另开一个 PR 加命令**：负责人已否（同上）；编译结构与自由名分析要改两遍。

## 未改变的事项

1. 0.1–0.2 的 7 个解析入口、`literal_input` 与 `parse_with_calls` 不变。
2. 命令在命令入口、一次性 CLI 与 REPL 的写法不变；`run` 只在程序与 `:=` 的函数体里、以及 `call` 的参数里有意义。
3. 执行 `program { … }` 的操作怎样登记，仍照 CD-129 由 `kalyx/0.3/F06/T01` 先送签再写。
4. 本文不定程序契约没有写清的两处，都归 `kalyx/0.3/F06/T01`：循环体里的 `let` 改不改外层的同名绑定（冻结树改，所以循环能累加）；以 `for`、`let` 或局部 `fn` 结尾的块得什么值（冻结树的 `for` 得空元组）。
5. `member` 仍推迟到 0.4，`promote` 仍推迟到 0.7。

## 后果与取舍

- **代价**：程序里的命令比旧写法多一个 `run`；放进算式与比较前要先 `let`；`approx` 在程序里少了作用域与代入两种操作数；`kalyx/0.3/F06/T00` 要等本文批准才能开第一批。
- **收益**：现有写法的意思一个不变；以后开放命令只加一行表；错误行与回退行不动，不要 krepi 会签；依赖提取与捕获仍是一条规则。

## 复核条件

1. `kalyx/0.3/F06/T00` 的实现中，某条 0.1–0.3 已合并的语料或用例因 `run` 改了读法。
2. 要开放的命令需要“值”与“词”以外的操作数，或会进嵌套错误类别。
3. 程序的错误要指出是哪一个命令：那要改嵌套帧的上界。
4. 用户普遍要在算式里直接写命令。

复核结论写入新的 ADR，不追改本文。

## 执行与证据

- 本文与计划变更、计划变更记录、两处页首注记在同一个 koine PR，只记录负责人的决定，照 TS-03 不计入任何任务预算。`concludes` 只能列整号，所以写 OD-C103；本文只管其中的 A1。
- 次序：前一个计划变更（OD-C103 A2–A4 与 OD-C104）先合并。它改 ADR-0105 页首的同一行、`kalyx/0.3/F06` 的导言与几条相同的任务行，本 PR 在它之后接着改。ADR-0105 页首那一行，在它的 OD-C104 一段之后、“正文不改。”之前加：“2026-12-23 {{ADR:command-calls}} 给 D4 专节的判断规则加第 9 条（命令调用：只看值操作数，命令名、`run`、字段名与舍入方式不算名字）与算例 11–13。”
- 核对的命令是 `python3 -I check.py`、`python3 -I ambiguity.py`、`python3 -I examples.py` 与 `python3 -I ops.py`，在上述目录中运行，2026-12-23 四个都以 0 退出。各文件的摘要在同目录的 `SHA256SUMS`（SHA-256 `af48bf27499b22b42394f80976bca3878ceac25a3ba7639260516b77e78d50f9`）。只跑了 Python 原型，没有跑 Rust 或 Lean。
