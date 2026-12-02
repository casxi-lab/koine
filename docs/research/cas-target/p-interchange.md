---
kind: research
date: 2026-10-13
baseline: [casxi-cas@d87d2bc5]
codes: [P1, P2, P3, P4, P5, P6, P7, P8]
---

# CAS 目标域 P：表达序列化与互操作

整理日期：2026-10-13（America/Los_Angeles）。本文展开 [CAS 目标功能全集](../../../archive/plans/archive/cas-target-scope.md#p-表达序列化与互操作) 中 P 域的每个子功能：功能描述、示例、理论基础、实际应用、接口与结果、前置条件、工程要点和验证方法。纳入范围以全集文档为准；本文是候选研究，不代表算法已被采纳或任何功能已验收。文献按作者、题名和年份给出，整理时没有逐一在线核对版本与链接。实现现状依据 `casxi-cas` 的 `main@d87d2bc5`。

## 域概览

本域解决数学对象怎样不失真地进出数学核心：向人呈现（LaTeX 与 MathML）、从编辑器接收（公式树）、向存储和缓存提供稳定的字节（值编码）、在进程之间传递（协议）、让其他语言调用（Python 与 C ABI）、把表达式变成可以反复执行的求值程序或源码、把结果的依据交给外部检查器（证书）、与外部数据文件互换（数值与表）。

对用户，本域决定结果能否被正确地排版、复制到别处、保存后原样取回、在 Python 中使用、被独立工具复核。对库内其他域，本域是三类能力的前提：O 域的持久化、检查点和模块摘要依赖稳定编码；Q 域的采样和各数值域的反复求值依赖编译求值；C、F、J 等域产生的证据经本域的证书格式才能离开结果对象。

当前基础如下，均出自实现仓库。

- 文本显示是确定的，但多份契约声明它是呈现格式而不是序列化协议（`docs/features/linear-algebra/exact-matrices.md`、`docs/features/symbolic/functions.md`）；`docs/architecture.md` 规定显示文本从不被重新解析来传递值。
- 环境内部有把值编码为私有表达式节点的路径，`docs/features/environment/sessions.md` 明确它不是序列化接口。
- `docs/features/environment/sessions.md` 写明没有稳定的 IPC 或 C ABI，包版本不是协商出的线上协议；库是同步的进程内 API。`Rational` 目前直接再导出 `BigRational`，`docs/architecture.md` 说明稳定的跨进程 ABI 必须先定义自己的表示与所有权。
- 库与 REPL 共用同一个命令编译入口 `command::execute`（`docs/features/environment/user-functions.md`、`src/command.rs`）。输入只有文本解析器，文法要求显式乘号，隐式乘法是语法错误（`docs/features/core/parsing.md`）。
- 求值是逐请求的：解析得到私有的后序节点数组，用请求内的栈求值（`docs/features/core/parsing.md`）。
- 证据留在结果对象内部：分解可以精确重组，实根带隔离区间，区间根证书保存 Krawczyk 包含的各项并可重放，但契约说明重放不是对实现的形式化证明（`docs/features/nonlinear/root-boxes.md`、`docs/features/algebra/integers.md`）。
- crate 根声明 `#![forbid(unsafe_code)]`（`src/lib.rs`）。

本域是跨组件的。编辑器、排版与渲染、传输机制、进程管理、权限、文件系统和电脑伴侣软件属于 UI 和 System。协调仓库的 `docs/architecture/interfaces.md` 把相关边界登记为 IF-02（求值）、IF-12（文档与语义值）和 IF-21（用户态标准库与工具链），并要求共同遵守 `docs/architecture/cas-system-codesign.md`：跨域不传 Rust 对象指针，描述符使用类型与模式版本、句柄与代次、偏移与长度；小结果复制，大结果授权共享。因此本文只写需要数学核心提供的部分：各种格式的语义、编码与解码函数、消息的内容与生命周期、绑定的语义规则、求值程序与证书的内容。产品层的对应条目是 `docs/product/capabilities.md` 中的 CAP-13（编程与用户库）、CAP-17（电脑伴侣与交换）、CAP-21（形式化工作台）和 CAP-22（开放应用平台）。

与相邻域的分工：会话、作业、设置的语义归 O 域（见 [语言集合类型与工作流](o-language-workflow.md)）；稳定编码的内部设计归横切工程 X7，机器浮点路径归 X6（见 [横切前置工程](x-cross-cutting.md)）；数值方法本身归 I 域（见 [数值逼近求积与变换](i-numerical-approximation.md)）；证书所依据的算法归各自的域，例如求和归 C 域（见 [符号微积分](c-symbolic-calculus.md)），理想与素性归 F 域（见 [代数结构与数论](f-algebra-number-theory.md)）。各域共同的工程经验见 [研究总览](../cas-target-foundations.md)。

## 域内共同约定

- **显示不是序列化**：只有规范线性形式和稳定编码承诺往返，各自带版本号。LaTeX 与表现型 MathML 只用于呈现。
- **表现型与内容型分开**：表现型标记描述外观，有歧义，不能读回；内容型标记描述含义，可以读回。往返只承诺给内容型标记和规范线性形式。
- **输出只呈现**：输出函数不化简、不求值、不省略定义域条件。
- **编码是值的纯函数**：不含环境指针和任何运行期状态；解码只经受检构造器，并由接收方按自身限额重验。
- **外部输入一律不可信**：字节、标记、数据文件、其他语言传入的对象都按不可信输入处理，解析有界并带 `Context`。
- **精确与近似跨边界保持**：精确值不被悄悄转成浮点数，近似值不被悄悄当作精确值；保证等级随值一起传递，低等级不升级。
- **错误与数学状态跨边界保持**：数学状态在结果值内部传递，错误以错误的形式传递；任何边界都不把错误变成空结果。
- **所有权与预算**：跨边界传递的是拥有式值或带显式释放的句柄；所有跨边界调用携带预算与取消句柄。
- **证书不等于证明**：证书由外部检查器验证；库不把"已导出证书"表述为"已证明"。
- **版本**：每种格式、每条协议、每份证书都带版本；遇到未知版本报错，不猜测。新增的公开枚举标注 `#[non_exhaustive]`。

## 子功能

### P1 结构化输出

**功能描述**

四种输出形式，面向两类用途。

- 用于呈现：LaTeX 与表现型 MathML。它们描述外观，带输出选项：分数样式、乘号的写法（点、叉或省略）、近似值的位数与记数法、整数的显示进制与角度的显示单位（来自 O8）、复数的直角或极坐标形式、矩阵的定界符。表现型输出是确定的，但有歧义，不承诺能读回。
- 用于交换：内容型 MathML 与规范线性形式。它们描述含义。内容型输出使用严格内容型子集，运算与函数由内容词典中的符号标识。规范线性形式是纯文本，没有影响内容的选项：同一个值总是给出同一个字符串，重新解析得到结构相等的值。

规范线性形式覆盖能由输入语法写出的值：数、符号表达式、函数表达式、多项式、有理函数、矩阵与集合字面量、区间与关系。带证据的结构化结果（隔离区间表示的根、分解对象、证书）是否有字面量形式逐类型写入契约；没有的类型请求线性形式时返回 `UnsupportedValue`，它们的往返由稳定编码（P3）承担。

输出函数只呈现：保持未展开的结构，保持条件。输出中出现的位置（矩阵的行列位置、成员序号、切片端点）与 O1 的约定相同，从 0 开始，输出层不做换算。B11 给出的推导步骤序列用同样的四种格式逐步呈现；步骤的选择与生成不属于本域（全集决定事项第 1 条）。结果是结构化的，由主体、单列的定义域条件、状态与保证等级的说明组成，交给 UI 组合；任何格式都不省略条件。输出有字节上限并计费；超过上限时可以请求摘要（按深度或项数省略并加省略标记），摘要明确标为不可往返。

不做的事：排版、断行、字体与像素布局属于 UI。

**示例**

```text
值 1/3 → LaTeX：\frac{1}{3}；表现型：mfrac(mn 1, mn 3)；内容型：rational(1, 3)；线性形式：1/3
函数作用 f(x + 1) 与乘积 f·(x + 1) → 内容型分别是 apply(f, plus(x, 1)) 与 times(f, plus(x, 1))；在省略乘号的选项下二者的表现型外观相同，所以表现型不承诺往返
约分得到的 x + 1（带条件 x − 1 ≠ 0）→ 主体 x + 1，条件 x - 1 != 0 单列；四种格式都不省略条件
(−x)^2 与 −x^2 → 线性形式分别是 (-x)^2 与 -x^2；重新解析得到原来的两棵不同的树
矩阵 [[1, 2], [3, 4]] → LaTeX：\begin{pmatrix}1&2\\3&4\end{pmatrix}；线性形式：[[1, 2], [3, 4]]
由隔离区间表示的代数数，在该类型没有字面量形式时请求线性形式 → UnsupportedValue；改用稳定编码
```

**理论基础**

MathML 3（W3C, 2010；第二版 2014）区分表现型与内容型标记。表现型标记编码二维布局，同一布局可以对应不同的含义：并置可以是乘法或函数作用，上标可以是幂、反函数或导数阶数，竖线可以是绝对值、行列式或整除。Unicode 提供不可见运算符（U+2061 函数作用、U+2062 不可见乘号），表现型输出写入它们以记录意图，但消费方可以丢弃，所以仍不能据此承诺往返。内容型标记的严格子集与 OpenMath 对象一一对应（OpenMath Standard 2.0, 2004），符号的含义由内容词典给出，例如 `arith1` 的加、乘、幂，`transc1` 的初等超越函数，`nums1` 的有理数与常数。库内特有的概念（带条件的值、三值分段）需要自己的内容词典。

线性形式的往返依赖两点。其一，值有规范表示（多项式按次数排列并去掉零系数，有理数既约，条件有序去重），所以打印是值的函数。其二，括号按运算符的优先级与结合性最少化地加入：子表达式的优先级低于上下文要求时加括号，优先级相同且位于非结合一侧时也加。带前缀运算符的文法需要特别处理（Ramsey, "Unparsing Expressions With Prefix and Postfix Operators", 1998）：现有文法中 `-2^2` 是 $-4$，`2^3^2` 右结合（`docs/features/core/parsing.md`）。"解析打印的结果等于原值"可以对结构归纳证明，也可以对小规模的树穷举验证。近似值输出球的中点与半径；需要十进制显示时按请求的位数舍入，并把舍入误差并入半径。

**实际应用**

- UI 用表现型 MathML 或 LaTeX 排版结果。`docs/architecture/cas-system-codesign.md` 要求 UI 接收有大小上限的结构化结果并按需展开，字符串化也要有预算与取消检查。
- 把结果复制为 LaTeX 写作业和报告（CAP-17 的报告导出）；读屏软件读取 MathML。
- 规范线性形式用于设备与电脑之间的复制粘贴、历史记录中的输入回显（O6）、测试夹具。
- 内容型 MathML 用于与其他支持 OpenMath 的系统交换。
- 库内支撑：P2 回显解释结果；P5 的 Python 对象用线性形式作文本表示。

**接口与结果**

以下名称均为拟定。

- `render(value: &Value, format: OutputFormat, options: &OutputOptions, c: &mut Context) -> Result<RenderedOutput>`。
- `OutputFormat::{Latex, PresentationMathMl, ContentMathMl, Linear}`，标注 `#[non_exhaustive]`。
- `RenderedOutput` 含主体、条件列表、状态说明、格式版本、是否可往返、是否为摘要。
- 环境入口 `Operation::Render`，结果是 O1 的字符串值。
- 错误：该类型没有所请求的形式是 `UnsupportedValue`；输出超限是 `ResourceLimit`。本子功能没有数学状态。

**前置条件**

cas/F01、cas/F16（表达式与函数表达式的结构）；X2（每个函数的 LaTeX 名、MathML 元素与内容词典符号登记在注册表中）；O1（字符串值）、O8（进制与角度）。A 域的新函数随各自交付补齐四种输出。

**工程要点**

- 四种输出共用一张由 X2 元数据驱动的表，并用测试强制每个函数四项齐全，避免某个函数能计算却不能输出。
- 线性形式与文本解析器必须出自同一份文法定义，否则二者会漂移。
- 遍历不在宿主栈上递归，沿用现有的显式栈做法（`docs/features/core/parsing.md`）。
- 转义：标识符允许下划线（`docs/features/core/parsing.md`），而下划线在 LaTeX 中是特殊字符；MathML 中要转义小于号与和号；嵌入输出的用户字符串（O1）必须完全转义，防止注入 LaTeX 命令。
- 输出前先估算大小再生成，沿用现有"保守的显示大小估计"；生成过程逐节点计费并轮询取消。
- 负数、一元负号、嵌套幂、分式套分式是括号规则的高发错误区，要逐一有用例。

**验证方法**

- 往返：对随机生成的值，解析线性形式的输出得到结构相等的值；对深度不超过三层、覆盖全部运算符的树做穷举。
- 内容型：用独立实现的小型求值器读取内容型输出，在随机点上与库内求值比较。
- 表现型：用 W3C 发布的 MathML 3 模式校验；LaTeX 用真实的 TeX 引擎编译，确认没有语法错误。
- 输出不化简：保持形式的输入其输出保持同样的结构；带条件的值在四种格式中条件都在。
- 必须覆盖的反例：含下划线和特殊字符的标识符与字符串、超限输出、摘要被误当作可往返、没有字面量形式的类型。

### P2 结构化输入

**功能描述**

由编辑器的公式树直接构造表达式，不经过文本。核心定义输入树的数据类型，节点种类为：数字面量（数字串、小数点位置、进制）、标识符、显式运算、函数作用、模板（种类加槽位）、并置序列、分组。每个节点带编辑器的节点标识，诊断定位到节点而不是字节偏移。

- 模板的语义映射：每种模板对应唯一的操作。分式是除法，上标是幂，根号是主值根，绝对值线是 `abs`，矩阵模板是矩阵字面量，分段模板是分段表达式，积分、求和、求导模板对应 C 域的操作，其中的积分变量与求和指标是局部变量，不读取环境中的同名绑定。下标固定为名字的一部分，不是索引。取元素与切片用单独的索引模板表达，其中的位置保持从 0 开始，与现有实现一致（全集决定事项第 11 条）；解释器只做范围检查，不做换算。
- 并置与隐式乘法：相邻而没有运算符的项组成并置序列，由解释器消解。能由环境与注册表决定的按确定规则处理：`f` 是登记的函数、已绑定的可调用值或已声明的形式函数时，`f` 后接括号是函数作用，否则是乘积。标识符的切分由编辑器负责，核心不猜测 `xy` 是一个名字还是两个。
- 歧义的显式消解：规则无法决定时不做选择，返回歧义报告：每个歧义点列出候选解释，每个候选都是完全显式的树；调用方选定后重新提交。无论有无歧义，结果都回显最终解释的规范线性形式，乘号与括号全部写出。
- 内容型 MathML 的读入与编辑器树共用同一条受检构造路径，是 P1 往返承诺的输入一侧。

解释依赖环境快照：名字是函数还是数取决于当时的绑定。解释结果是冻结的，之后环境变化不改变已构造的表达式。

不做的事：编辑器本身、光标与模板面板、手写识别；LaTeX 与表现型 MathML 不作为输入格式；自然语言输入不在全集内。

**示例**

```text
分式模板（分子 1，分母为并置 2 x）→ 1/(2*x)，回显中乘号与括号都写出；分母槽位为空 → 错误：输入不完整，定位到该编辑器节点
并置 f (x + 1)：f 是已定义的一元函数 → 函数作用 f(x + 1)；f 未绑定也未登记 → 乘积 f*(x + 1)
同一槽位内的 1 / 2 x（没有分式模板）→ 状态"有歧义"，候选为 (1/2)*x 与 1/(2*x)
上标模板（底 f，指数 −1）后接 (x)，f 是用户函数 → 状态"有歧义"，候选为 1/f(x) 与反函数作用，不自动选择
积分模板（下限 0，上限 1，被积式 x^2，积分变量 x）→ 定积分操作，结果 1/3；模板里的 x 是局部变量
索引模板（对象 [10, 20, 30]，位置 0）→ 结果 10；位置 3 → 错误：越界
```

**理论基础**

结构化编辑直接操作抽象语法而不是字符序列（Teitelbaum 与 Reps, "The Cornell Program Synthesizer: A Syntax-Directed Programming Environment", 1981）。二维模板已经包含文本形式中缺失的分组信息，例如分式模板的分子与分母范围，所以 `1/2x` 这类文本歧义在模板输入中不会出现。

剩余的歧义来自数学记法本身。并置的两种读法（乘法与函数作用）在表现层无法区分，Unicode 为此定义了不可见运算符；隐含乘法与显式除法的相对优先级没有公认约定，不同的计算器对同一串按键会给出不同的结果。因此规则必须写明，并通过回显让用户看到实际采用的解释。

并置序列的解析可以用运算符优先级方法（Pratt, "Top Down Operator Precedence", 1973），把并置当作有固定优先级的二元运算。难点是函数作用与乘法的选择依赖符号表，即解析依赖上下文。这里把依赖显式化：解释的输入包含环境快照，输出记录每个名字被当作了什么。歧义点各自独立报告，而不是报告全部组合： $k$ 个二选一的歧义点对应 $2^k$ 种整体解释，但只需要 $k$ 次选择。

**实际应用**

- 设备上的二维公式编辑器与公式模板（CAP-12）：学生按课本的写法输入，分式和根号的范围由模板决定。
- 输入 `2x`、`3(x+1)` 这类省略乘号的写法时，界面显示库实际采用的解释。
- 从电脑端或其他工具粘贴内容型 MathML。
- Python 绑定从对象树构造表达式，而不是拼接字符串（P5）。
- 库内支撑：使"不存在只能通过文本到达的功能"这条约定在输入一侧成立。

**接口与结果**

以下名称均为拟定。

- `InputTree`：受检构造，带节点数与深度上限。
- `interpret(tree: &InputTree, environment: &Environment, settings: &Settings, c: &mut Context) -> Result<Interpretation>`。
- `Interpretation` 含状态 `InterpretationStatus::{Unique, Ambiguous}`、已确定时的编译结果、歧义点列表（每点的候选与说明）、回显的线性形式。
- `resolve(tree, choices, environment, settings, c)` 按选择重新解释。
- 有歧义是结果状态。槽位为空、未登记的函数名、规模超限是错误，定位为节点标识。

**前置条件**

cas/F00、cas/F01（解析器与表达式节点）、cas/F16（函数表达式）；X2（函数名的登记）；A11（形式函数必须显式声明）；O8（设置参与编译）；P1（回显）。编辑器一侧的树格式与 UI 约定。

**工程要点**

- 文本解析器与树解释器共用同一个后端：二者都经受检的构建器产生同一种内部节点，避免出现两套语义。
- 顺序建议：先支持没有并置的显式树，再加模板，最后加并置消解与歧义报告。
- 模板中的约束变量遮蔽环境中的同名绑定，沿用现有求解变量的遮蔽规则（`docs/features/equations/parametric-equations.md`）。
- 现有标识符只允许 ASCII（`docs/features/core/parsing.md`）；希腊字母等符号到名字的映射要有一张固定的表。
- 深度与节点数沿用解析的限额（默认嵌套 128、节点 8,192），每个节点计费。
- 解释结果记录它所依赖的名字，供 O5 的依赖图使用。

**验证方法**

- 等价：能同时用文本和树表达的输入，两条路径得到结构相等的结果。
- 往返：把 P1 线性形式的输出转成树再解释，得到原值。
- 歧义语料：收集经典的歧义输入，逐条核对报告的候选；任何一条都不允许被悄悄决定。
- 稳定性：解释完成后改变环境，已得到的表达式不变。
- 模糊测试：随机的树（含空槽位、超深嵌套）不导致崩溃。
- 覆盖：每种模板既有语义映射，也有 P1 的输出形式。

### P3 稳定值编码

**功能描述**

每一种 `Value` 都有版本化的规范二进制编码。内部布局由横切工程 X7 负责；这里规定对外的语义。

- 规范性：结构相等的两个值编码逐字节相同，不同的值编码不同。"同值"指结构相等，不是数学相等： $(x+1)^2$ 与它的展开式是两个值，编码不同；同一个代数数用宽度不同的隔离区间表示时也是两个值。把编码用作缓存键时，这只会造成漏命中，不会造成错命中。
- 严格解码：解码只经受检构造器。不合不变量的内容被拒绝，非规范的写法（未约分的分数、未排序的键、带前导零的整数、被存下来的零系数）同样被拒绝。于是合法的字节串与值一一对应。
- 版本化：编码带格式版本与类型标签，不需要外部模式就能解码。同一格式版本内，一个值的编码永不改变；某个类型的规范表示变化时提升版本，旧版本仍可读入。未知的版本或标签是错误。
- 接收方重验：解码带 `Context`，接收方按自身限额检查规模；发送方合法的值在接收方可能超限。
- 永不编码的内容：`Context`、预算与工作量计数、取消令牌、截止时间、计算中的临时存储、借用引用、环境指针、内存地址与布局、线程标识、时间戳。显示文本不作为任何值的必需字段。
- 摘要：规范编码的密码学摘要是值的内容地址。纯计算的缓存键是操作、各操作数、设置和引擎版本的编码的摘要。

用途是持久化（O6）、缓存键、内容寻址和跨进程载荷（P4）。闭包可以编码：它的源文本、参数与捕获都是拥有式值，捕获中不含指向自身的指针（`docs/features/environment/user-functions.md`）。

**示例**

```text
有理数 1/3 与由 2/6 约分得到的 1/3 → 编码逐字节相同
人为构造的"分子 2、分母 6"的字节串 → 解码错误：非规范编码；不会在约分后被接受
记录 {b: 2, a: 1} 与 {a: 1, b: 2} → 编码相同（字段按名称的规范序）
符号表达式 (x+1)^2 与 x^2 + 2·x + 1 → 编码不同：编码判定的是结构相等，不是数学相等
发送方限额下合法的 300×300 矩阵，在维度上限为 256 的接收方解码 → 错误：ResourceLimit
版本号高于接收方支持范围的编码 → 错误：不支持的版本
```

**理论基础**

规范编码的先例是 ASN.1 的 DER（ITU-T X.690）与 CBOR 的确定性编码规则（RFC 8949 第 4.2 节）：整数用最短形式，长度确定，映射的键按字节序排序。它们的共同点是从一种有多种写法的格式中选出唯一的写法，并要求解码方拒绝其余写法；只在编码一侧保证唯一是不够的。

规范性可以对值的结构归纳证明。每种类型的编码由类型标签与各字段的编码依次连接而成，字段顺序确定，变长内容带长度，因此编码可以唯一地切分，编码是单射；解码拒绝一切非规范写法，因此解码也是单射，二者互逆。这要求每个类型先有规范表示。现有类型大多已有：有理数既约且分母为正，多项式只存非零系数。也有需要先处理的：有理函数的条件列表在重算后可能含冗余项（`docs/features/environment/sessions.md`），逻辑上相同的值会有不同的结构。

用编码的摘要标识值，相当于全局的散列一致化（Filliâtre 与 Conchon, "Type-Safe Modular Hash-Consing", 2006）；用摘要组织数据是内容寻址存储的基础（Merkle, "A Digital Signature Based on a Conventional Encryption Function", 1987）。摘要采用抗碰撞的散列（如 FIPS 180-4 的 SHA-256）时，不同的值得到相同缓存键的概率可以忽略。"先完整识别输入、再处理"的原则见 Sassaman、Patterson、Bratus 与 Locasto, "Security Applications of Formal Language Theory", 2013。

**实际应用**

- 保存与恢复环境（O6），撤销快照（O5）。
- 纯计算缓存：`docs/architecture/cas-system-codesign.md` 要求缓存键包含源与依赖、假设、精确或近似模式、精度与角度等设置及引擎版本。
- 设备与电脑之间交换文档和变量（CAP-17），要求双端格式版本协调与往返一致。
- Python 对象的序列化（P5）、证书的载荷（P7）、作业的检查点（O7）。
- 测试：把期望结果保存为编码，直接比较字节。

**接口与结果**

以下名称均为拟定。

- `encode(value: &Value, c: &mut Context) -> Result<EncodedValue>`；`decode(bytes: &[u8], c: &mut Context) -> Result<Value>`。
- `EncodedValue` 的访问器 `as_bytes()`、`digest()`、`format_version()`。
- 编码前的成本预检沿用各类型的 `storage_cost`；它的可见性目前不统一，先确定定位是全集改动清单第 6 项。
- 错误：`InvalidEncoding`（损坏、非规范、未知标签；新的 `ErrorKind` 变体）、不支持的版本、`ResourceLimit`。本子功能没有数学状态。

**前置条件**

横切工程 X7，本子功能是它的对外面；每个 `Value` 类型有写入契约的规范不变量；O1（集合的规范顺序）。

**工程要点**

- 编码的是规范形的不变量，不是内存布局。`Rational` 目前是 `BigRational` 的再导出（`docs/architecture.md`），整数的编码必须自行定义，不依赖该库的内部表示。
- 覆盖全部变体：`Value` 枚举现有九十多个变体（`src/environment.rs`），用穷尽匹配保证新增变体时编译失败，而不是漏掉编码。
- 任何带散列表的内部结构都不得把遍历顺序带进编码；环境本身用有序映射（`src/environment.rs`）。
- 选项类型里的机器浮点字段按位模式编码，并规定 NaN 的规范形式与正负零的区分。
- 解码防御：长度字段先与剩余输入和限额比较再分配；解码器不在宿主栈上递归；每个节点计费。
- 版本策略：冻结的测试向量随仓库保存；提升版本时旧向量继续通过解码测试。摘要算法的标识进入缓存键，以便日后更换。

**验证方法**

- 往返：对每个变体的随机值，解码编码的结果与原值结构相等。
- 规范性：对解码器接受的任意字节串，重新编码得到相同的字节。这一条用模糊测试执行，专门捕捉"接受了非规范写法"。
- 路径无关：由不同计算路径得到的相等值编码相同。
- 独立实现：按格式说明而不是按 Rust 代码，用另一种语言写解码器，与库互相校验。
- 变异：对合法编码做比特翻转和截断，结果只能是被拒绝或另一个合法的值，不能崩溃。
- 必须覆盖的反例：接收限额更小、未知版本、未知标签、冗余条件、宽度不同的隔离区间。

### P4 跨进程协议

**功能描述**

核心定义消息的内容与请求的生命周期；传输机制、端点与权限、共享缓冲、作业标识与进程管理属于 System（IF-02、IF-11、IF-12）。消息种类如下。

- 握手：双方各自支持的协议版本范围、编码版本范围、引擎标识与特性集合。
- 请求：请求标识、输入版本、期望的环境版本、设置及其版本、操作（操作数是值的编码或句柄）、预算描述（工作量与各结构限额）、相对的截止时间、是否流式。
- 响应：请求标识、回显的各版本、结果值或其句柄、提交后的环境版本（如有）。数学状态在结果值内部。
- 错误：请求标识、稳定的错误码与名称、消息文本、位置。
- 取消：请求标识。取消是请求，不是保证。
- 进度与数据块：O7 的事件与块，带序号。
- 释放：句柄的显式释放。

规则如下。

- 唯一终态：每个请求在若干进度或数据块之后恰有一个终态消息，是响应或错误；终态之后不再有该请求的消息。取消到达时请求已经提交的，终态仍是成功响应，取消不回滚，这与现有契约一致（`docs/features/environment/sessions.md`）。
- 类型化变量交换：按名读取、写入、列出、删除变量，值以 P3 的编码传递；写入经受检解码、接收方限额和原子提交，并带期望的环境版本。
- 版本协商：取双方范围的交集中最高的协议版本，交集为空则拒绝连接。对端发来本端不认识的枚举值时报告"未知"，不映射为任何已知值。
- 预算跨边界：请求携带预算，服务端以它与本地策略中较严的一个建立 `Context`。
- 重试：赋值请求带期望的环境版本，重发已经提交的赋值得到 `StaleEnvironment`，不会重复生效。

不做的事：传输细节、认证、配额记账、进程的创建与销毁。

**示例**

```text
协商：客户端支持协议 1–2，服务端支持 2–3 → 选 2；客户端只支持 1，服务端支持 2–3 → 拒绝连接，双方各自报告范围
请求 #7（输入版本 12，环境版本 5，分解 x^4 − 1）→ 若干进度事件 → 唯一终态：响应 #7（分解对象的编码，环境版本 5，无提交版本）
请求 #8 给 a 赋值，期望环境版本 5，而服务端已是 6 → 终态：错误 StaleEnvironment；环境不变
请求 #9 运行中收到取消 #9 → 终态：错误 Cancelled；若取消到达时 #9 已经提交 → 终态仍是成功响应
把变量 M 写为 300×300 矩阵的编码，服务端维度上限为 256 → 错误 ResourceLimit；M 的原值不变
响应中出现接收方不认识的状态枚举值（对端版本更新）→ 接收方报告"未知状态"，不映射为已知状态
```

**理论基础**

消息可能丢失或重复时，无法保证恰好一次的投递（两军问题，见 Gray, "Notes on Data Base Operating Systems", 1978）；实用的做法是至少一次加幂等。这里的幂等来自版本：修改性请求以期望的环境版本为前提，是乐观并发控制在协议层的形式（Kung 与 Robinson, "On Optimistic Methods for Concurrency Control", 1981）。

请求、取消、进度三者并存的协议有成熟的先例：Language Server Protocol 用 `$/cancelRequest` 与 `$/progress` 两种通知配合请求标识，取消同样只是请求，被取消的请求仍要返回一个终态。请求的生命周期是一个小的状态机：已发送、运行中（可以收到进度与数据块）、终态。规范以状态机而不是文字给出，就可以对小规模的消息交错穷举验证"恰有一个终态"。

句柄只是名字，不带权限；访问权限来自能力（Dennis 与 Van Horn, "Programming Semantics for Multiprogrammed Computations", 1966）。`docs/architecture/interfaces.md` 相应地要求标识与提示不授予权限，必须绑定已认证的进程与能力。模式演进的规则是：新增字段必须可选，枚举可扩展，未知的必需内容导致拒绝而不是忽略。

**实际应用**

- 设备上界面进程与计算进程分离：无法协作停止的计算运行在可以整体销毁的进程中（`docs/architecture/cas-system-codesign.md`），界面保持可响应。
- 同一问题内的图形、表格、笔记通过类型化变量交换共享数据（CAP-10、IF-12）。
- 电脑伴侣与设备之间传输文档与变量（CAP-17），用版本协商处理两端版本不一致。
- Python 运行时作为独立进程时通过协议调用计算服务（CAP-13）；第三方应用经 SDK 使用同一协议（CAP-22）。
- 全链路追踪以请求标识关联输入、计算、传输与呈现。

**接口与结果**

以下名称均为拟定。

- `Message` 枚举（`#[non_exhaustive]`）：`Hello`、`Request`、`Response`、`ErrorReply`、`Cancel`、`Progress`、`Chunk`、`Release`。
- `encode_message(message: &Message, c: &mut Context) -> Result<Vec<u8>>`；`decode_message(bytes: &[u8], c: &mut Context) -> Result<Message>`。
- `Session::handle(message, c: &mut Context) -> Result<Vec<Message>>`：同步的分发函数，由 System 一侧的服务循环调用；核心不创建线程，不打开端点。
- `ErrorCode`：`ErrorKind` 到稳定数值码的映射。
- 协议层的错误（未知版本、畸形消息、未知请求标识）以错误消息返回；数学状态只出现在结果值内。

**前置条件**

P3（载荷）；O7（进度与数据块）、O8（设置）；cas/F03（版本与取消的契约）；System 侧的 IF-02、IF-11、IF-12 与协同设计文档。

**工程要点**

- 核心保持同步且与传输无关：提供"字节到消息、消息到字节"的纯函数和一个分发函数。
- 消息中不出现 Rust 特有的细节：枚举判别值、`usize` 的宽度都换成显式的定宽字段。
- 错误的消息文本不是稳定接口，错误码才是；`ErrorKind` 已是可扩展枚举，旧客户端要能把新类别当作"未知错误"处理。
- 取消必须能在计算进行时生效：传输层在另一线程触发 `CancellationToken`；它是原子标志，本来就为跨线程使用设计（`docs/architecture.md`）。
- 截止时间用相对时长或共同的单调时钟，不用墙钟；库内用 `std::time::Instant`（`docs/features/core/context.md`）。
- 大值经句柄与分块或共享缓冲传递，小值直接复制；分界由 System 按实测确定。会话结束时句柄全部失效，代次防止旧句柄指向新对象。
- 操作中携带的位置（成员序号、行列位置）与用户层、库 API 是同一种从 0 开始的基数，协议不做换算；数据块的序号是协议内部的计数，不是集合索引。

**验证方法**

- 一致性向量：冻结的消息字节样例，双向核对。
- 状态机：对请求、取消、进度的随机交错做性质测试，并对小规模交错穷举，确认每个请求恰有一个终态。
- 协商矩阵：两端版本范围的全部组合。
- 独立客户端：按协议说明用另一种语言写客户端，与库内分发函数对接。
- 重试与过期：重发已提交的赋值得到 `StaleEnvironment`，环境不被修改两次。
- 模糊测试消息解码；超限的变量写入不改变原值；未知枚举值不被映射为已知值。

### P5 语言绑定

**功能描述**

以 CPython 扩展模块为主，其他语言经 C ABI。Python 引擎由 System 侧选定，目前仍待定（全集决定事项第 13 条）；下列语义规则不依赖具体引擎。

- 对象生命周期：每个 Python 包装对象持有对一个不可变核心值的引用计数句柄，Python 对象销毁时释放。核心值内部不引用任何 Python 对象，所以不存在跨边界的引用循环，包装对象不必参与循环垃圾回收。为保持这一点，Python 回调只在一次调用期间被借用，不存入核心值。
- 相等与散列：`==` 是结构相等，散列取自规范编码的摘要；数学相等是带上下文的显式方法，返回三值，三值结果不能隐式转成布尔值。
- 解释器锁：长计算期间释放解释器锁；计算只读不可变的核心值，不接触 Python 对象。同一个环境不能被两个线程同时修改，绑定为每个环境加互斥或在冲突时报错，不依赖解释器锁来保证这一点。
- 键盘中断：计算期间绑定按工作量间隔短暂取回解释器锁并检查挂起的信号；发现键盘中断时触发取消令牌，核心在下一个检查点以 `Cancelled` 返回，绑定随后抛出 `KeyboardInterrupt` 本身。环境保持未修改。
- 异常映射：`ResourceLimit` 与 `DeadlineExceeded` 映射到专门的预算异常类型，显式取消映射到专门的取消异常，都不与 `ValueError` 或空结果混用。除以零、域错误、语法错误、版本过期各有对应的类型。数学状态不是异常，而是返回对象上的状态字段。
- 数值互转：规则见下表。精确类型之间自动互转，浮点类型只做显式转换；核心值与 `float` 混合运算抛出 `TypeError`。
- 索引基数：包装对象的下标从 0 开始，与库的用户层相同（全集决定事项第 11 条），也与 Python 的习惯相同，不存在两套基数，绑定不做换算。切片按 O1 拟定的半开区间，与 Python 的切片语义一致。Python 的负数下标由绑定层按 Python 的规则折算为非负位置后再交给库，库本身不接受负数位置（拟定）。
- C ABI：不透明句柄加显式释放函数；每个函数接收上下文句柄（预算与取消）并返回状态码，错误详情另行查询；字符串以 UTF-8 指针加长度传递并写明所有权；不暴露任何 Rust 类型；恐慌不得越过边界。

| Python 类型 | 进入库内 | 从库内转出 | 无损的范围 |
| --- | --- | --- | --- |
| `int` | 精确整数 | 分母为 1 的有理数转为 `int` | 双向无损，任意位数 |
| `fractions.Fraction` | 精确有理数 | 分母不为 1 的有理数转为 `Fraction` | 值无损；`Fraction(3, 1)` 往返后类型变为 `int` |
| `decimal.Decimal` | 有限值按 $m \cdot 10^e$ 精确转为有理数 | 分母只含因子 2 与 5 时精确，否则必须给出精度与舍入方式 | 值无损；尾随零与负零的表示信息不保留；NaN 与无穷被拒绝 |
| `float` | 仅显式转换：有限值按 $m \cdot 2^e$ 精确转为有理数，或标为近似值 | 仅显式转换：正确舍入到 binary64，并报告是否精确 | 有限非零值无损；负零转为精确的 0；NaN 与无穷被拒绝 |
| `complex` | 仅显式转换，实部与虚部各按 `float` 的规则 | 仅显式转换，两个分量各自正确舍入 | 同 `float`；带符号零在割线上的方向信息不保留 |
| `bool` | 布尔值，不当作整数 | 布尔值 | 双向无损 |

**示例**

```text
Python 的 2**200 → 库内精确整数 → 转回 int，与原值相等
Fraction(1, 3) 加库内的 1/6 → 库内 1/2 → 转回得到 Fraction(1, 2)；库内整数值 3 转回得到 int 3
库内 1/3 与 float 0.5 直接相加 → TypeError；把 0.5 显式精确转换为 1/2 后相加 → 5/6
float 0.1 的显式精确转换 → 3602879701896397/36028797018963968，不是 1/10；Decimal("0.1") → 1/10
库内 1/3 转 Decimal：没有有限的十进制展开，必须给出精度与舍入方式；1/8 → Decimal("0.125")，精确
长计算中按下中断键 → 取消令牌被触发，计算在下一个检查点停止，Python 一侧抛出 KeyboardInterrupt，环境未被修改；工作量上限耗尽 → 抛出专门的预算异常
```

**理论基础**

CPython 用引用计数管理对象，循环由附加的回收器处理；扩展类型若可能参与循环，就必须实现遍历接口。核心值不可变且不持有 Python 对象，从结构上排除了循环。

CPython 的信号处理分两步：C 层的处理函数只置位标志，Python 层的处理函数要等解释器回到主线程的字节码循环才执行。因此纯 C 实现的长计算在返回之前不会被键盘中断打断，除非扩展自己周期性地调用 `PyErr_CheckSignals`。把这一检查接到取消令牌上，协作取消才与 Python 的中断语义对接。自由线程构建（PEP 703）去掉了全局解释器锁，所以绑定的线程安全不能建立在锁的存在上。稳定 ABI（PEP 384）可以让一个二进制适用于多个 Python 版本。

数值互转的依据是各类型的精确定义。每个有限的 binary64 值都是整数乘以 2 的幂，所以到有理数的转换是精确的；但它恢复不出用户本来想写的十进制数（`docs/features/numerics/evaluation.md`），`0.1` 对应的不是 1/10。`Decimal` 的有限值是整数乘以 10 的幂，与本库把小数字面量当作精确有理数的约定一致（`docs/features/core/exact-arithmetic.md`），所以它是十进制输入在 Python 一侧的忠实对应物。有理数能写成有限小数，当且仅当既约分母只含因子 2 与 5。Python 自身的规则是不对称的：`Fraction` 与 `float` 运算得到 `float`，`Decimal` 与 `float` 运算抛出 `TypeError`；本绑定采用后一种严格做法。数值类型的层次见 PEP 3141。

Python 要求相等的对象散列相同。若包装对象可以与 `int`、`Fraction` 比较相等，它的散列必须采用 Python 对有理数规定的算法（64 位平台以素数 $2^{61} - 1$ 为模）；否则就规定包装对象与 Python 数永不相等。两种做法必须二选一并写入契约。

**实际应用**

- CAP-13 要求设备上有 Python：学生在 Python 中调用精确分数、因式分解和方程求解，并与浮点结果比较。
- 电脑端在笔记本环境中使用同一个核心，对象用 LaTeX 显示（P1）。
- 本项目自己的独立参考脚本用 Python 的 `Fraction` 与 SymPy 编写（`docs/validation.md`）；有了绑定，性质测试可以直接在 Python 中驱动核心。
- C ABI 供开放应用平台上的 C、C++ 与 Go 程序调用（CAP-22）。

**接口与结果**

以下名称均为拟定。

- Python 模块 `casxi`：`Context`、`Environment`、`Settings`、各值类型、三值类型、异常层次。
- 转换：`casxi.exact(obj)`、`casxi.exact_from_float(x)`、`value.to_int()`、`value.to_fraction()`、`value.to_decimal(context)`、`value.to_float(rounding)`。
- 异常：基类 `CasxiError`；`BudgetError` 及其子类（资源超限、超时）；`CancelledError`；域错误、语法错误、版本过期各一类。
- C ABI：`casxi_context_new`、`casxi_value_release`、`casxi_evaluate` 等，以 P4 的消息字节作请求与响应。
- 没有模块级的默认上下文：每次调用显式给出上下文，或为该次调用新建一个默认限额的上下文。

**前置条件**

P3（序列化与 C ABI 的载荷）、P4（请求与响应的消息形式）、P1（文本与 LaTeX 表示）；O7（按工作量间隔的回调，用于信号检查）、O8（设置对象）；System 侧的 IF-21（libc、FFI 的 ABI 与所有权、Python 运行时的移植）与引擎选型（全集改动清单第 13 项）。

**工程要点**

- 核心 crate 禁用不安全代码（`src/lib.rs`），而 FFI 必然需要不安全代码，所以绑定是独立的 crate，核心保持不变。
- 整数互转走字节数组接口，不经十进制字符串：字符串转换是平方复杂度，而且 Python 自 3.11 起默认限制整数与字符串互转的位数（4300 位）。
- 先判断 `bool` 再判断 `int`，因为 Python 的 `bool` 是 `int` 的子类。
- 计算期间不持有解释器锁，也不从计算线程调用 Python；信号检查只在主线程有效。
- 边界上捕获恐慌并转成错误；Rust 的分配失败可能直接终止进程，这一点如实写入文档（`docs/semantics.md`）。
- 被 Python 代码捕获的预算异常不会让同一个计算继续：请求已经结束，上下文保留已消耗的工作量（`docs/semantics.md`），环境未被修改。
- 序列化（pickle）经 P3 的编码实现，解码照常重验。

**验证方法**

- 性质测试：`int`、`Fraction`、`Decimal` 与显式 `float` 转换的往返；算术结果与 Python 的 `Fraction` 逐项比较。
- 相等与散列的一致性按契约选定的方案测试。
- 引用泄漏：重复创建与销毁对象后引用计数与内存不增长；在内存检查工具下运行。
- 中断：子进程在长计算中收到中断信号，确认抛出 `KeyboardInterrupt`、延迟有界、环境未变。
- 解释器锁：长计算进行时另一个 Python 线程能继续运行；两个线程同时修改同一环境得到确定的错误或被串行化。
- 异常映射表：每个 `ErrorKind` 对应指定的异常类，未知的新类别落到基类。
- 索引：包装对象的下标与经命令文本传入的同一位置取到同一元素；半开切片与 Python 列表上的同一切片结果一致；负数下标的折算与 Python 列表一致。
- 边界值：负零、NaN、无穷、最小的次正规数 $2^{-1074}$、十万位的整数。

### P6 编译求值与代码生成

**功能描述**

把表达式或模型编译一次，得到可以在许多点上重复执行的求值程序。有三个求值目标。

| 目标 | 输入与输出 | 保证等级 |
| --- | --- | --- |
| 区间 | 输入是区间或球，输出是包络 | `Certified`：输入盒内每一点的真值都在包络内 |
| binary64 | 输入输出都是机器浮点数 | 默认 `Heuristic`；附带运行误差估计时为 `Estimated`；从不为 `Certified` |
| 批量 | 输入是点的数组，逐点使用前两种之一 | 与所用的标量目标相同 |

- 区间目标：定义域条件在整个输入盒上判定。除数的区间含零、对数的自变量区间触及非正数时，该次求值的状态是"可能未定义"，不返回包络，与现有"在整个盒上无法判定的条件保持未知"的规则一致（`docs/features/nonlinear/root-boxes.md`）。分段表达式的条件在盒上未决时，取两个分支包络的并，前提是两个分支都有定义。
- binary64 目标：运算次序固定，不做重结合，不把乘加合并成融合乘加，除非选项显式允许并在结果中回显。常数在编译时一次性正确舍入。
- 批量目标：逐元素的结果与逐点单独求值逐位相同。每个点有自己的状态，一个点出域不使整批失败。按块执行，块之间检查取消。

目标平台不适合即时编译：生成机器码需要可写又可执行的内存和指令缓存刷新，需要不安全代码，并且把由不可信表达式驱动的代码生成器放进可信范围；`docs/architecture/cas-system-codesign.md` 把即时编译列为只有证明了瓶颈与收益才单独提出的变更。因此求值程序采用字节码或闭包树。字节码是虚拟寄存器上的线性指令序列，可以编码、缓存和跨进程传递，执行前可以整体校验；闭包树实现简单，但不能序列化。收益主要来自消除重复的解析与环境解析，以及公共子表达式只算一次。

代码生成把同一个中间形式导出为源码，目标语言逐一写入契约（候选为 C 与 Python）。生成的代码是 binary64 语义，等级为 `Heuristic`；文件头注明来源表达式、定义域条件、设置与版本。以改写表达式来减小舍入误差是可选的、显式开启的步骤，每条改写必须是声明定义域上的恒等式，并记录在输出里。

不做的事：运行时生成机器码、自动并行；精确域上的求值仍走树求值。

**示例**

```text
f(x) = x^2 − 2 的区间目标在 [7/5, 3/2] 上 → 包络 [−1/25, 1/4]，等级 Certified；包络含 0，不能据此排除根
同一程序的 binary64 目标在 x = 1.5 → 0.25，等级 Heuristic
g(x) = (x^2 + 1)/(x^2 + 2)：公共子表达式 x^2 只算一次；批量目标在 1000 个点上的结果与逐点单独求值逐位相同
h(x) = 1/x 的区间目标在 [−1, 1] 上 → 状态"可能未定义"，不返回包络；在 [1, 2] 上 → [1/2, 1]
k(x) = log(x) 的批量 binary64 目标在点 −1、1、2 上 → 逐点状态为出域、正常、正常，值为无、0、0.6931471805599453
导出 p(x) = 3·x^2 + 2·x + 1 的源码（Horner 形式）→ 函数体 (3*x + 2)*x + 1，文件头注明来源表达式、版本与"binary64，无误差保证"
```

**理论基础**

区间求值的依据是区间算术的基本定理：把表达式中的每个运算换成对应的区间运算，得到的结果包含函数在输入盒上的值域（Moore《Interval Analysis》, 1966；Moore、Kearfott 与 Cloud《Introduction to Interval Analysis》, 2009）。包络可能偏宽，因为同一变量的多次出现被当作独立的量： $x (1 - x)$ 在 $[0, 1]$ 上按朴素区间求值得到 $[0, 1]$，真实值域是 $[0, 1/4]$。包络仍然正确，只是不紧。

公共子表达式消除通过值编号实现：结构相同的子表达式得到同一个编号，只计算一次（Cocke, "Global Common Subexpression Elimination", 1970）。它不改变每个值的计算方式，所以开启与否结果逐位相同。

不用即时编译时，解释开销靠两种办法降低。其一是指令格式：寄存器式指令比栈式指令执行的条数少（Shi、Casey、Ertl 与 Gregg, "Virtual Machine Showdown: Stack Versus Registers", 2008），闭包树则用间接调用代替指令分派（Feeley 与 Lapalme, "Using Closures for Code Generation", 1987）。其二是批量：每条指令对整列数据执行一次，分派开销被摊到整列上，这是向量化解释执行的思想（Boncz、Zukowski 与 Nes, "MonetDB/X100: Hyper-Pipelining Query Execution", 2005）。

浮点结果的误差分析见 Higham《Accuracy and Stability of Numerical Algorithms》, 2002，其中给出了 Horner 求值的运行误差界，可以随求值一起计算，是 `Estimated` 等级的来源。以改写提高精度的代表工作是 Herbie（Panchekha、Sanchez-Stern、Wilcox 与 Tatlock, "Automatically Improving Accuracy for Floating Point Expressions", 2015）。源码中的常数用十六进制浮点字面量或最短可往返的十进制写法（Steele 与 White, "How to Print Floating-Point Numbers Accurately", 1990），避免目标编译器再次舍入。

**实际应用**

- 绘图：一条曲线需要成千上万次求值，按像素列的区间包络用于可靠采样；Q 域把本子功能列为前提。
- 数值求解：非线性求根、拟合、优化和数值初值问题反复计算残差与 Jacobian；现有模型逐请求求值。
- 数据拟合与 Monte Carlo：同一模型在大量数据点或样本上求值。
- 导出 C 源码用于实验室的单片机程序，导出 Python 用于报告中的可运行附录；教学中展示表达式如何变成程序。
- 区间目标支撑根的存在性证明与全局优化的定界（I4、J5）。

**接口与结果**

以下名称均为拟定。

- `compile(source, target: EvaluationTarget, options: &CompileOptions, c: &mut Context) -> Result<CompiledFunction>`；`Value::Compiled`。
- `evaluate_interval(&self, inputs, precision, c) -> Result<IntervalEvaluation>`；`evaluate_f64(&self, inputs, c) -> Result<FloatEvaluation>`；`evaluate_batch(&self, columns, c) -> Result<BatchEvaluation>`。
- 各结果带 `guarantee()` 与逐点的 `PointStatus::{Defined, OutsideDomain, PossiblyUndefined, Overflow}`（`#[non_exhaustive]`）。三种等级的结果类型互不隐式转换。
- `export_source(&self, language: SourceLanguage, options, c) -> Result<GeneratedSource>`。
- 逐点的出域与溢出是状态；某个函数在所选目标上没有求值器是 `UnsupportedValue`；规模超限、取消、超时是错误。

**前置条件**

cas/F16（函数表达式）、cas/F18（区间上的初等函数求值）、cas/F32（模型的变量与参数次序、符号导数）；X6（binary64 与向外舍入的区间后端；按全集决定事项第 3 条放在 `casxi-cas` 内，浮点结果类型与区间路径分开）；X2、X3（各函数在各目标上的求值器）；O1 或 H4、M1（批量输入的容器）；P3（程序的编码）。导数程序来自现有的符号求导或 I3 的自动微分。

**工程要点**

- 顺序建议：先做中间形式、公共子表达式消除和复用现有有理区间算术的区间目标，与现有树求值做差分；再做 binary64 标量目标（依赖 X6）；然后批量；最后源码导出。
- 编译不得做超出规范形的代数化简。现有语义是先求值两个操作数再运算，`0*(1/0)` 仍是错误（`docs/features/core/exact-arithmetic.md`）；编译后的程序必须保留这一点和全部定义域条件。
- 跨平台逐位一致只有在初等函数也可重现时才成立；各平台数学库的初等函数通常不是正确舍入的，这归 X6 与 IF-21。
- 标准 Rust 没有可移植的舍入方向控制，binary64 区间的向外舍入要靠无误差变换或逐运算的末位补偿（X6）。
- 从另一进程收到的字节码必须先校验：寄存器编号在范围内、类型一致、没有越界跳转；不执行未经校验的程序。
- 批量输出的数组计入元素与字节限额；每块（例如 1024 个点）之后检查取消。
- 整数幂用反复平方实现时，结果与调用通用的幂函数不同；采用哪一种要固定并写明。

**验证方法**

- 差分：编译后的区间目标与现有树求值给出相同的包络。
- 包含性：对输入盒内随机取的点，用精确有理算术算出的函数值（多项式与有理函数）落在包络内。
- 逐位一致：批量结果与逐点结果相同；开关公共子表达式消除结果相同。
- binary64 的参考：与高精度参考值比较；`Estimated` 的误差界必须覆盖实际误差。
- 生成的 C 源码在持续集成中真实编译运行：只含加减乘除与平方根的表达式要求与库内 binary64 目标逐位相同，含初等函数的按末位单位数的容差比较。
- 必须覆盖的反例：除以含零的区间、对数的零与负自变量、溢出到无穷、次正规数、条件未决的分段、被误删的 `0*(1/0)`。

### P7 可检查证书

**功能描述**

证书是不可变的拥有式值，由陈述（要证明的命题，连同原问题本身）、证据（供检查的数据）和格式版本组成。证书自包含：原问题以值的形式写在证书里，不引用环境。检查器是独立的程序，只做简单的精确运算。六类证书如下。

| 证书类别 | 证书内容 | 检查器的验证 | 不能由此推出的结论 |
| --- | --- | --- | --- |
| 分解重组 | 单位、各因子与重数 | 把因子乘开，与输入逐系数比较 | 各因子不可约（需另附证据） |
| 根隔离 | 无平方因子的 Bezout 系数、各隔离区间、区间之外的无根划分 | 端点处符号相反；区间内唯一；其余区间无根 | 超出区间宽度的根的数值 |
| 理想成员 | 余因子 $h_i$ | 验证 $f$ 等于各 $h_i g_i$ 之和 | 非成员（需要已验证的 Groebner 基与非零范式） |
| 求和递推 | 递推系数 $a_j(n)$ 与有理函数 $R(n, k)$ | 一个有理函数恒等式；边界项； $R$ 在求和范围内无极点 | 闭式（还需初值与首项系数非零） |
| 线性规划 | 原始解与对偶解，或 Farkas 向量，或可行点加无界方向 | 可行性不等式与目标值相等，或 Farkas 条件 | 最优解唯一 |
| 区间根 | 盒、中心点、预条件矩阵 | 重新做区间求值，验证 Krawczyk 像包含于盒且收缩界小于 1 | 盒外没有其他根 |

- 分解重组。多项式分解与整数分解的证书都是因子表。重组只证明乘积恒等；不可约性是另一个命题，证据可以是模某个素数约化后不可约且次数不降，或对平移后的多项式使用 Eisenstein 判别。没有廉价证据时，证书把不可约性标为"声称，未附证据"。整数分解中各因子的素性由 F6 的素性证书承担，装在同一容器里。
- 根隔离。对无平方因子的有理系数多项式 $p$，证书给出使 $u p + v p'$ 等于非零常数的 $u$ 与 $v$，检查器乘开即可确认无平方因子。每个区间 $(a, b)$ 满足 $p(a) p(b) \lt 0$，保证至少一个根；唯一性由 $p'$ 在区间上不变号的区间求值，或由 Descartes 符号法则的变号数为 1 给出。完整性由余下各区间上变号数为 0、且各端点处 $p$ 不为零给出。
- 理想成员。 $f$ 属于 $g_1, \ldots, g_m$ 生成的理想的证书是余因子，检查器只做多项式乘法与加法。特例是常数 1 的表示，它证明方程组在复数上无公共零点。非成员的证书重得多：给出 Groebner 基、它与原生成元互相表示的余因子、全部 S-多项式约化到零的记录，以及 $f$ 的非零范式。
- 求和递推。对 $k$ 求和的超几何项 $F(n, k)$，证书是多项式 $a_0(n), \ldots, a_J(n)$ 与有理函数 $R(n, k)$，使各 $a_j(n) F(n + j, k)$ 之和等于 $G(n, k + 1) - G(n, k)$，其中 $G = R F$。两边除以 $F$ 后是有理函数恒等式。检查器还要验证伸缩后的边界项，以及 $R$ 在求和范围内没有极点。
- 线性规划。标准形（最小化 $c \cdot x$，约束 $A x = b$、 $x \ge 0$）下，最优性证书是原始可行解 $x$ 与对偶可行解 $y$（ $A$ 的转置乘 $y$ 不超过 $c$），且 $c \cdot x$ 等于 $b \cdot y$。不可行证书是 Farkas 向量 $y$： $A$ 的转置乘 $y$ 不超过 0，而 $b \cdot y$ 大于 0。无界证书是一个可行点和一个方向 $d$： $A d = 0$、 $d \ge 0$、 $c \cdot d \lt 0$。
- 区间根。证书是盒 $X$、有理的中心点 $x$ 与预条件矩阵 $C$。检查器用自己的区间算术计算 $F(x)$ 与 Jacobian 在 $X$ 上的包络 $J(X)$，构造 $K(X) = x - C F(x) + (I - C J(X)) (X - x)$，验证 $K(X)$ 包含于 $X$ 且 $I - C J(X)$ 的无穷范数小于 1，与现有证书保存的各项一致（`docs/features/nonlinear/root-boxes.md`）。

"导出证书"不等于"已证明"。库只导出陈述与证据；结论由检查器给出，并且只及于陈述本身。库的结果类型里没有由库自己置位的"已证明"字段。现有的重放是用同一实现重算，契约已说明它不是形式化证明（`docs/features/nonlinear/root-boxes.md`）。向形式化工具导出，是把证书翻译成该工具中的命题和证明脚本；证明是否成立由该工具的内核检查决定。形式化工具的具体系统在能力目录中保持待定（CAP-21），不在全集的决定事项之内。

**示例**

```text
分解：x^4 − 1 = (x − 1)(x + 1)(x^2 + 1)。检查器乘开三个因子并与输入比较。x^2 + 1 的不可约性另附证据：模 3 约化后仍是二次，且在 F_3 中无根。x^4 + 1 模任何素数都可约，不能用这种证据；它可以用平移 x → x + 1 之后对素数 2 的 Eisenstein 判别
根隔离：p = x^2 − 2。无平方因子：(1/4)·x·p′ − (1/2)·p = 1。区间 (1, 2)：p(1) = −1，p(2) = 2；p′ = 2x 在其上为正，根唯一。区间 (−2, −1) 同理。次数为 2，至多两个根，故完整
理想成员：g_1 = x^2 + y^2 − 1，g_2 = x − y，f = 2·y^2 − 1。余因子 h_1 = 1，h_2 = −(x + y)：g_1 − (x + y)(x − y) = 2·y^2 − 1。又如 1 = 1·x − 1·(x − 1) 证明 x = 0 与 x − 1 = 0 无公共解
求和：C(n, k) 对 k 求和等于 2^n。取 F = C(n, k)/2^n，证书 R = −k/(2(n − k + 1))。检查器验证 (n + 1)/(2(n − k + 1)) − 1 = −1/2 + k/(2(n − k + 1))，两边都等于 (2k − n − 1)/(2(n − k + 1))
线性规划：最小化 x_1 + x_2，约束 x_1 + 2·x_2 ≥ 2、2·x_1 + x_2 ≥ 2、x ≥ 0。原始解 (2/3, 2/3)，对偶解 (1/3, 1/3)，两个目标值都是 4/3。不可行的例子：x_1 + x_2 ≤ 1 与 x_1 + x_2 ≥ 2，把前者与后者的相反式相加得 0 ≤ −1
区间根：F(x) = x^2 − 2，X = [7/5, 3/2]，中心 29/20，C = 10/29。F(29/20) = 41/400，J(X) = [14/5, 3]，1 − C·J(X) = [−1/29, 1/29]，K(X) = [1639/1160, 1643/1160]，约为 [1.4129, 1.4164]，包含于 X，收缩界 1/29 小于 1
```

**理论基础**

带证书的算法在给出结果的同时给出一个见证，使简单的检查器可以确认结果正确；检查器应当简单到可以被验证，或一望而知其正确（McConnell、Mehlhorn、Näher 与 Schweitzer, "Certifying Algorithms", 2011）。把这一思想用于计算机代数与证明助手的结合，就是"怀疑式"方法：不可信的 CAS 负责寻找，证明助手只负责检查（Harrison 与 Théry, "A Skeptic's Approach to Combining HOL and Maple", 1998）。它的价值在于寻找与检查的难度不对称：分解多项式很难，乘开因子很容易。

各类证书背后的定理如下。

- 根隔离：连续函数的介值定理给出存在性。Descartes 符号法则断言正根个数不超过系数序列的变号数，且与之奇偶相同，故变号数为 0 时无正根，为 1 时恰有一个；区间 $(a, b)$ 经分式线性变换化为正半轴（Collins 与 Akritas, "Polynomial Real Root Isolation Using Descartes' Rule of Signs", 1976）。
- 理想成员：余因子的次数在最坏情形下关于变量数是双指数的（Mayr 与 Meyer, "The Complexity of the Word Problems for Commutative Semigroups and Polynomial Ideals", 1982），所以证书必须有规模上限。一组多项式是否为 Groebner 基用 Buchberger 准则判定：全部 S-多项式约化到零。
- 求和：Wilf 与 Zeilberger, "Rational Functions Certify Combinatorial Identities", 1990；教材见 Petkovšek、Wilf 与 Zeilberger《A = B》, 1996。恒等式的证明被压缩成一个有理函数。
- 线性规划：弱对偶性使任何对偶可行解的目标值都是原始目标值的下界，所以二者相等就同时证明了双方最优；不可行性由 Farkas 引理刻画（Farkas, "Theorie der einfachen Ungleichungen", 1902；Schrijver《Theory of Linear and Integer Programming》, 1986）。
- 区间根：Krawczyk 算子把盒映入自身且满足收缩条件时，盒内存在唯一的根（Krawczyk, "Newton-Algorithmen zur Bestimmung von Nullstellen mit Fehlerschranken", 1969；Moore, "A Test for Existence of Solutions to Nonlinear Systems", 1977；Rump, "Verification Methods: Rigorous Results Using Floating-Point Arithmetic", 2010）。

向证明助手导出有现成的范例：素性的 Pratt 证书（Pratt, "Every Prime Has a Succinct Certificate", 1975）及其在类型论中的检查（Grégoire、Théry 与 Werner, "A Computational Approach to Pocklington Certificates in Type Theory", 2006）；由外部求解器给出系数、在证明助手内验证的算术策略（Besson, "Fast Reflexive Arithmetic Tactics: The Linear Case and Beyond", 2006；Harrison, "Verifying Nonlinear Real Formulas via Sums of Squares", 2007）。

**实际应用**

- CAP-21 的形式化工作台：用户在证明助手中证明引理时，把多项式恒等式、理想成员、线性不等式、素性交给 CAS 求出系数，再由证明助手检查。能力目录要求保存检查器、逻辑、公理与假设、库版本和资源结果。
- 本项目自身的回归测试：独立检查器比"与参考系统比较输出"更强，且不依赖参考系统的约定。
- 需要留痕的工程计算：结果连同证书存档，日后可以用独立工具复核；缓存的结果在跨版本使用前用证书廉价地重新确认。
- 库内支撑：C5 的创造性伸缩返回递推与有理证书；J3 的精确线性规划返回对偶与 Farkas 证书；F3 的成员判定；F6 的素性证书；Q7 的几何定理证明输出带非退化条件的理想成员证书。

**接口与结果**

以下名称均为拟定。

- `Value::Certificate`；`Certificate` 的访问器 `kind()`、`statement()`、`evidence()`、`format_version()`。
- `CertificateKind`（`#[non_exhaustive]`）：`Recomposition`、`RootIsolation`、`IdealMembership`、`SummationRecurrence`、`LinearProgram`、`IntervalRoot`。
- `export_certificate(result, options, c: &mut Context) -> Result<CertificateExport>`，状态 `CertificateAvailability::{Available, PartialClaims, TooLarge, NotSupported}`；`PartialClaims` 表示陈述的一部分（如不可约性）没有证据。
- `export_formal(certificate, target: FormalTarget, c: &mut Context) -> Result<FormalScript>`：只生成文本，不含任何"已证明"字段。
- 参考检查器是独立的程序，不与求解代码共用实现；它的结论（接受或拒绝）由调用方连同检查器的标识与版本一起保存。
- 证书过大或该类结果不支持证书是状态；非法输入与资源超限是错误。

**前置条件**

P3（证书的编码）。现有的证据来源：cas/F04（分解）、cas/F05（实根隔离）、cas/F15 与 cas/F17（Groebner 基）、cas/F20（整数分解与素性证据）、cas/F34（Krawczyk 证书）。新的证据来源：C5、F3、F6、J3。形式化工具的选型见 CAP-21。

**工程要点**

- 格式以独立检查器容易验证为目标：重组恒等式、区间包含关系、线性组合系数的检查都比重放算法简单得多。
- 证据必须在计算过程中记录，不能事后重跑得到。理想成员的余因子要求 Buchberger 过程跟踪每个基元素关于原生成元的表示，内存开销大，因此是显式开启的模式。
- 陈述绑定：检查器必须确认证书的陈述就是用户提出的问题。证书含原问题的摘要，检查的第一步是比较摘要。
- 证书里只有精确数：有理数或二进分数，没有机器浮点数。证书有规模上限，超限时返回 `TooLarge`，结果本身不受影响。
- 顺序建议：分解重组、根隔离、线性规划在先（证据已在手或很便宜）；求和证书随 C5 自然产生；理想成员需要余因子跟踪；区间根需要一个独立的区间求值器。
- 证书证明的命题常常弱于结果声称的：重组不证不可约，符号变化不证完整，对偶相等不证解唯一，Krawczyk 只管盒内。导出时逐项标明哪些声称有证据。
- 约定要固定：线性规划的标准形与 Farkas 向量的符号、根隔离区间的开闭、求和的范围。
- 导出按规模计费并可取消；翻译成证明脚本的输出必须确定。

**验证方法**

- 独立检查器：按格式说明用另一种语言（Python 加 `Fraction`）实现，不参考求解代码。
- 检查器的可靠性用变异测试：改动证书中的任意一个系数、端点或符号，检查器必须拒绝。
- 库产出的证书必须全部被接受，经 P3 往返后仍被接受。
- 形式化导出：在持续集成中用固定版本的证明助手处理一组导出的脚本，全部通过；一组故意错误的陈述全部失败。
- 与现有内部证据交叉核对：区间根的重放与整数分解的重组（`docs/features/nonlinear/root-boxes.md`、`docs/features/algebra/integers.md`）。
- 必须覆盖的反例：有重根的输入（须先取无平方部分）、模任何素数都可约的不可约多项式、退化与无界的线性规划、 $R$ 在求和范围内有极点的超几何项、重根处 Krawczyk 判定为未知而不产生证书。

### P8 外部数据

**功能描述**

把外部文本数据读成值，把值写成外部文本数据。核心只处理调用方交来的内容，不读写文件，不访问设备或网络；外部数据是显式的输入对象。首要格式是分隔文本（逗号或制表符分隔），其余格式逐一写入契约。

数值解析规则是显式参数，没有随地区设置变化的隐含默认：

- 小数点字符与千分位分隔符（无、逗号、句点、空格类字符）。`1,234` 在不同约定下是一千二百三十四或一点二三四，库不猜测。
- 是否允许指数记法、百分号、分数写法、进制前缀；接受哪些负号字符。
- 目标数值类型，三选一：精确（十进制串按字面成为有理数，`0.1` 是 1/10）；本征不确定度（按末位半个单位给出区间，`1.50` 是 3/2 加减 1/200）；binary64（正确舍入到最近的机器数，并标为近似）。
- 特殊记号：空单元、NA、NaN、无穷各自按规则成为缺失值或错误。

表的结构规则包括分隔符、引号字符、是否有表头行、行尾、字节顺序标记的处理；文本必须是 UTF-8。列类型由调用方声明；类型推断只在显式开启时进行，并回显每列的推断结果与不合规单元的数量。行的字段数不一致时按规则报错或记为缺失。日期只按显式给出的格式解析（N6）。结果的目标类型由调用方指定：M1 的类型化表、记录的列表或矩阵。

导出是对称的：有理数写成分数（可无损重读），或按给定位数与舍入规则写成小数（标为有损）；binary64 写成最短的可往返十进制；带误差的值写成中点与半径两列。字段的引号与转义遵循分隔文本的通行规则。

结果回显所用的全部规则，以及行数、列数、缺失数。诊断中的行号与列号是文本文件中的位置，按文本位置的通行习惯从 1 开始计；它们不是集合索引，读入后的表与列表仍按 O1 的约定从 0 开始索引。超出规模上限是资源错误，不截断；出错时不产生部分的表。

不做的事：文件系统与设备采集、电子表格的二进制格式、数据库连接、汇率等随时间变化的数据源。

**示例**

```text
规则{小数点: 句点, 千分位: 无, 目标: 精确}，文本 0.1 → 有理数 1/10；规则{目标: binary64} → 最近的机器数 0x1.999999999999ap-4，标为近似
规则{小数点: 逗号, 千分位: 句点}，文本 1.234,5 → 2469/2；同一文本在规则{小数点: 句点, 千分位: 逗号}下 → 错误：文件第 1 行第 1 列不合规则
规则{目标: 本征不确定度}，文本 1.50 → 中点 3/2、半径 1/200；文本 1.5 → 中点 3/2、半径 1/20
文本 1e3：规则不允许指数记法 → 错误；允许时精确目标得到 1000
三列的表，文件第 2 行只有两个字段：规则{缺列: 报错} → 错误并指出行号；规则{缺列: 记为缺失} → 该单元为缺失值，回显缺失数 1
导出 [1/3, 1/8]：规则{有理数: 分数} → 1/3,1/8；规则{有理数: 4 位小数, 舍入: 四舍六入五成双} → 0.3333,0.1250，并标为有损
```

**理论基础**

分隔文本的通行规则见 RFC 4180（2005）：含分隔符、引号或换行的字段用引号括起，字段内的引号写两遍。实际文件的方言差异很大，所以把方言作为显式的描述对象，这也是 W3C《Model for Tabular Data and Metadata on the Web》（2015）的做法。

十进制到二进制的正确舍入不是简单的逐位累乘：接近两个机器数中点的输入需要任意精度的比较才能决定舍入方向（Clinger, "How to Read Floating Point Numbers Accurately", 1990；Gay, "Correctly Rounded Binary-Decimal and Decimal-Binary Conversions", 1990；快速算法见 Lemire, "Number Parsing at a Gigabyte per Second", 2021）。本库有精确有理算术，先得到精确有理数再做一次正确舍入即可，现有的二进制舍入已经支持（`docs/features/numerics/evaluation.md`）。反方向上，任何 binary64 值用 17 位有效十进制数字足以唯一确定；最短的可往返写法由 Steele 与 White（"How to Print Floating-Point Numbers Accurately", 1990）提出，后来有更快的算法（Adams, "Ryū: Fast Float-to-String Conversion", 2018）。

"末位半个单位"的区间是读数修约造成的最坏情形界，与《测量不确定度表示指南》（JCGM 100:2008）中的标准不确定度是两个概念；后者归 L6。

不做类型猜测有实证依据：电子表格软件把基因名自动转成日期，在已发表论文的附件中造成了大量错误（Ziemann、Eren 与 El-Osta, "Gene Name Errors Are Widespread in the Scientific Literature", 2016）。数字分组与小数点的地区差异见 Unicode CLDR，例如法语习惯用窄不换行空格作千分位分隔。

**实际应用**

- 把传感器或数据记录仪导出的测量数据读入做回归（M8）；数据中的小数位数决定本征不确定度。
- 从电脑端的电子表格导入数据，把结果表导出到报告（CAP-17）。
- 欧洲地区用逗号作小数点的数据文件。
- 银行导出的现金流用于净现值与内部收益率（N2）；金额按精确小数读入，避免浮点误差。
- 矩阵数据的导入导出；本项目自己的测试夹具就是制表符分隔的文件（`docs/features/linear-algebra/exact-matrices.md`）。

**接口与结果**

以下名称均为拟定。

- `NumericParseRules`、`TableImportRules`、`TableExportRules`：拥有式的选项类型；小数点字符与目标数值类型没有默认值，必须给出。
- `parse_number(text: &str, rules: &NumericParseRules, c: &mut Context) -> Result<ParsedNumber>`。
- `import_table(text: &str, rules: &TableImportRules, c: &mut Context) -> Result<ImportResult>`；`ImportResult` 含值、规则回显、行列数、缺失数、逐列报告。
- `export_table(value: &Value, rules: &TableExportRules, c: &mut Context) -> Result<ExportResult>`；`ExportResult` 含文本与是否有损的标志。
- 环境入口 `Operation::Data(DataOperation)`。
- 不合规则的单元是带行列位置的非法输入错误，除非规则指定记为缺失；规模超限是 `ResourceLimit`。binary64 目标下的溢出是该单元的状态。

**前置条件**

X5 与 O1（字符串、列表、记录）；M1（类型化的列与表、缺失值）；cas/F18（二进制舍入与本征不确定度输入）；X6（binary64 值）；P1（数的格式化规则与输出共用）。带单位的列（L 域）与日期列（N6）在各自完成后接入。

**工程要点**

- 数的扫描器由规则驱动，在文法重合的部分与表达式词法器共用实现。
- 数据导入有自己的限额：总字节数、行数、列数、单元数。表达式输入的默认上限是 65,536 字节（`docs/semantics.md`），对数据文件太小。
- 逐行流式解析，每字节与每单元计费，行之间轮询取消。
- 指数的防御：精确目标下 `1e999999999` 会构造出巨大的整数，必须在构造之前按指数大小和整数位数限额拒绝（默认限额见 `docs/semantics.md`）。
- 容易出错的细节：字节顺序标记、引号字段内的换行、行尾多余的分隔符、重复的表头名（记录的字段名必须唯一）、Unicode 负号、带前导零的编号列。
- 导出文本字段时，以等号、加号、减号或 @ 开头的内容会被电子表格软件当作公式；提供中和这类内容的选项，只作用于文本字段。
- 导出的行尾与数字格式固定，使输出确定。

**验证方法**

- 往返：用无损的规则导出再导入，得到相同的值；binary64 的最短输出重新读入后逐位相同，覆盖次正规数、最大有限值和 2 的幂两侧。
- 正确舍入：与 Python 的 `float` 和 `Fraction` 比较，并使用专门的中点难例语料。
- 精确目标：与 Python 的 `Fraction` 和 `Decimal` 对十进制串的解释比较。
- 方言：用 Python 的 `csv` 模块生成与读取各种方言的文件，互相核对。
- 歧义语料：`1,234`、`1.234,5`、`01/02/03` 等输入在未给出规则时必须报错。
- 模糊测试：随机字节只导致错误或合法结果；超限时不产生部分的表。

## 域内依赖与建议顺序

子功能之间的依赖如下。

- P1 与 P2 互为往返的两侧：P2 用 P1 的线性形式回显解释结果，P1 的往返承诺靠 P2 与文本解析器读回。二者只依赖现有实现和 X2。
- P3 依赖 X7，是 P4、P5、P7 以及 O 域持久化的共同前提。
- P4 依赖 P3 与 O7、O8。
- P5 依赖 P3、P4、P1，并依赖 System 侧的 IF-21。
- P6 的区间目标只依赖现有的区间算术；binary64 与批量目标依赖 X6；程序的缓存与跨进程传递依赖 P3。
- P7 依赖 P3，并依赖各域的证据来源。
- P8 依赖 O1 与 M1；数的格式化规则与 P1 共用。

建议的实现顺序：

1. P1 的规范线性形式与 LaTeX，然后是两种 MathML。
2. P2，与 P1 共用文法和后端。
3. P3，随横切工程 X7 交付。
4. P6 的中间形式与区间目标；X6 可用后再做 binary64 与批量目标。
5. P4。
6. P8，在 O1 与 M1 可用之后。
7. P5。
8. P7：先做证据已在结果对象内的三类，其余随各域的算法交付。

全集文档把"结构化输出"放在只依赖现有实现和横切工程的一层，把"语言绑定与证书导出"放在依赖前两层的一层，上述顺序与之一致。

## 未纳入本域的内容

- 排版、断行与渲染，编辑器与手写识别：属于 UI。
- 传输与 IPC 机制、进程与作业管理、认证与权限、文件系统与设备访问：属于 System，接口约定见 IF-02、IF-11、IF-12、IF-21。
- 电脑伴侣软件及其连接方式：属于 CAP-17 的后期组件；本域只提供双端共用的格式与协议内容。
- LaTeX 与表现型 MathML 作为输入格式：有歧义，不承诺读回。自然语言输入不在全集内。
- 运行时生成机器码的即时编译、自动并行与显卡计算。
- 证明助手本身及其内核，以及对本库 Rust 实现的形式化证明：证书只针对单个结果的陈述。
- 电子表格的二进制格式、数据库连接、传感器数据采集。
- 供动态链接使用的稳定 Rust ABI：跨语言只经 C ABI 与协议。
- 逐步推导的步骤选择与生成：归 B 域的 B11；本域只负责把给定的步骤序列按 P1 的输出格式呈现。

## 参考文献

**标记、输出与输入**

- W3C, Mathematical Markup Language (MathML) Version 3.0, 2010；第二版 2014。
- OpenMath Society, The OpenMath Standard, Version 2.0, 2004。
- Pratt, "Top Down Operator Precedence", 1973。
- Teitelbaum 与 Reps, "The Cornell Program Synthesizer: A Syntax-Directed Programming Environment", 1981。
- Ramsey, "Unparsing Expressions With Prefix and Postfix Operators", 1998。

**编码与协议**

- ITU-T X.690，ASN.1 编码规则（含 DER）。
- RFC 8949, Concise Binary Object Representation (CBOR)，其中的确定性编码规则。
- FIPS 180-4, Secure Hash Standard。
- Merkle, "A Digital Signature Based on a Conventional Encryption Function", 1987。
- Filliâtre 与 Conchon, "Type-Safe Modular Hash-Consing", 2006。
- Sassaman、Patterson、Bratus 与 Locasto, "Security Applications of Formal Language Theory", 2013。
- Dennis 与 Van Horn, "Programming Semantics for Multiprogrammed Computations", 1966。
- Gray, "Notes on Data Base Operating Systems", 1978。
- Kung 与 Robinson, "On Optimistic Methods for Concurrency Control", 1981。
- Language Server Protocol 规范（请求、取消与进度的约定）。

**语言绑定**

- PEP 384, Defining a Stable ABI。
- PEP 703, Making the Global Interpreter Lock Optional in CPython。
- PEP 3141, A Type Hierarchy for Numbers。
- Python 标准库文档：`signal`、`fractions`、`decimal` 模块。
- IEEE 754 浮点算术标准。

**编译求值与浮点**

- Moore《Interval Analysis》, 1966。
- Moore、Kearfott 与 Cloud《Introduction to Interval Analysis》, 2009。
- Cocke, "Global Common Subexpression Elimination", 1970。
- Feeley 与 Lapalme, "Using Closures for Code Generation", 1987。
- Steele 与 White, "How to Print Floating-Point Numbers Accurately", 1990。
- Higham《Accuracy and Stability of Numerical Algorithms》, 2002。
- Boncz、Zukowski 与 Nes, "MonetDB/X100: Hyper-Pipelining Query Execution", 2005。
- Shi、Casey、Ertl 与 Gregg, "Virtual Machine Showdown: Stack Versus Registers", 2008。
- Panchekha、Sanchez-Stern、Wilcox 与 Tatlock, "Automatically Improving Accuracy for Floating Point Expressions", 2015。

**证书与证明检查**

- Farkas, "Theorie der einfachen Ungleichungen", 1902。
- Krawczyk, "Newton-Algorithmen zur Bestimmung von Nullstellen mit Fehlerschranken", 1969。
- Pratt, "Every Prime Has a Succinct Certificate", 1975。
- Collins 与 Akritas, "Polynomial Real Root Isolation Using Descartes' Rule of Signs", 1976。
- Moore, "A Test for Existence of Solutions to Nonlinear Systems", 1977。
- Mayr 与 Meyer, "The Complexity of the Word Problems for Commutative Semigroups and Polynomial Ideals", 1982。
- Schrijver《Theory of Linear and Integer Programming》, 1986。
- Wilf 与 Zeilberger, "Rational Functions Certify Combinatorial Identities", 1990。
- Petkovšek、Wilf 与 Zeilberger《A = B》, 1996。
- Harrison 与 Théry, "A Skeptic's Approach to Combining HOL and Maple", 1998。
- Besson, "Fast Reflexive Arithmetic Tactics: The Linear Case and Beyond", 2006。
- Grégoire、Théry 与 Werner, "A Computational Approach to Pocklington Certificates in Type Theory", 2006。
- Harrison, "Verifying Nonlinear Real Formulas via Sums of Squares", 2007。
- Rump, "Verification Methods: Rigorous Results Using Floating-Point Arithmetic", 2010。
- McConnell、Mehlhorn、Näher 与 Schweitzer, "Certifying Algorithms", 2011。

**外部数据**

- RFC 4180, Common Format and MIME Type for Comma-Separated Values (CSV) Files, 2005。
- W3C, Model for Tabular Data and Metadata on the Web, 2015。
- Clinger, "How to Read Floating Point Numbers Accurately", 1990。
- Gay, "Correctly Rounded Binary-Decimal and Decimal-Binary Conversions", 1990。
- Adams, "Ryū: Fast Float-to-String Conversion", 2018。
- Lemire, "Number Parsing at a Gigabyte per Second", 2021。
- JCGM 100:2008《测量不确定度表示指南》。
- Ziemann、Eren 与 El-Osta, "Gene Name Errors Are Widespread in the Scientific Literature", 2016。
- Unicode CLDR（各地区的数字格式数据）。
