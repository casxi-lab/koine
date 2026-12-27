---
kind: adr
date: 2026-11-06
status: accepted
projects: [kalyx]
relations:
  - {type: within, adr: ADR-0024, part: "决策 5–9"}
  - {type: applies, adr: ADR-0019, part: "决策 2 的 A0–A4"}
  - {type: applies, adr: ADR-0024, part: "决策 6"}
delivers: ["kalyx/0.1/F01/T00#D2", "kalyx/0.1/F01/T00#D3"]
basis: [progress/history/kalyx/2026-11-06-f01-t00-start.md]
---

# ADR-0025：kalyx 地基接口的四项决定：项表示、系数域、上下文与错误种类

- 日期：2026-11-06（America/Los_Angeles）。
- 编号：暂定 0025，合并时与 krepi 核对。
- 状态：已采纳（负责人 2026-11-06 选 ① A、② A、③ B、④ C，确认各项“随选定一并确认”的条目，其中 ③ 的第 (4)–(12) 项是选 B 后新出现的，同日按推荐确认；同日批准合并）。四项决定的候选表照旧保留，“规则”小节与核对行按选定的候选写。对 kalyx 的使用者以 kalyx `docs/architecture.md` 与 `docs/conventions/public-api.md` 为准。
- 后续变更：2026-11-06 [ADR-0026](0026-kalyx-sum-rules.md) 修订 ① 的 R-T5、R-T6 与“随选定一并确认”第 (1) 项。2026-11-07 [ADR-0027](0027-kalyx-coefficient-measure.md) 修订 ② 的 trait 草图与 R-C6，并把确认 (1)、(5) 中“0.2、0.3 加必备方法（如 `measure`）”的时间提前到 0.1。2026-11-08 [ADR-0028](0028-kalyx-0.2-instantiation.md) 改变 ③ 确认项 (7)、(12) 与 R4 一行的读法，以及复核条件第 1、2、6 条在 0.2 的读法。2026-11-10 [ADR-0037](0037-kalyx-term-core-extension-and-algebraic-numbers.md) 改变 ① 的三处读法：R-T3、R-T6 对等级 1 常量底的例外，R-T9 的 `undefined` 只作 `piecewise` 分支的保留名，确认 (3) 的三种见证不增加。2026-11-11 [ADR-0038](0038-kalyx-grammar-requests-and-output-lines.md) 改变 R-T9 与 R-E7 的读法：“函数调用语法与保留名报 Unsupported”只对 0.1 成立。2026-12-14 [ADR-0096](0096-kalyx-0.3-instantiation.md)（kalyx 0.3 的实例化）改变复核条件第 2、6 条与 ③ 确认项 (12) 在 0.3 的读法：0.3 不补“不透明类型中含 dyn”的资格用例与库模型，条件不触发，`models.json` 保持为空，到 0.4 实例化同步时再定（ADR-0096 决策 8）。2026-12-23 负责人 OD-C98（[计划变更记录](../../progress/history/kalyx/2026-12-23-od-c96-plan-change.md)）改变 ③ 的 R-X1 中“嵌套命令与用户调用取 `max_frames`”与“需求的分工”中 CTX-R05 一句的读法，以及各处“命令嵌套的 `min(8)` 并入 `max_frames`”的读法：嵌套命令不开帧、不计入 `max_frames`，它只数操作自己开的帧与用户函数的帧。2026-12-26 负责人 OD-C141、OD-C143（[计划变更记录](../../progress/history/kalyx/2026-12-26-od-c143-plan-change.md)）改变 ① 的 R-T4、R-T6 与确认 (3) 的读法：消掉的部分里，带负次幂的 `piecewise`、目标带负次幂的 `substitute` 与第一个操作数里含这两种之一的 `derivative` 整个留作见证（零积与和的见证单项里写调用本身，零次幂里写它的 0 次幂），不再从里面拆出底，调用里的底也不再盖住外面相同的底；三种见证的形状、按最大元取最小见证集、见证的整数次幂合并与 $N(\mathrm{in}) \subseteq N(\mathrm{out})$ 不变；由 `kalyx/0.3/F08/T00` 实现。原文保留决策历史，正文不改。
- 依据：[0.1 计划](../../plans/kalyx-0.1.md) 中 `kalyx/0.1/F01/T00` 的 D2、D3；[开工记录](../../progress/history/kalyx/2026-11-06-f01-t00-start.md)；[ADR-0024](0024-kalyx-refoundation.md) 决策 5、6、8、9、15–19；`impl-reconcile-full.json` 的 `final.adjustments` 中经决定 8、9 批准的 0.1 增项（接口约定 12–15、两类结构化限额标识、`Error::new` 的限制、截止上界、有界输出、负指数规则）。原型在项目组工件目录 `/Volumes/Repository/projects/calculator/artifacts/casxi-cas/scratch/kalyx-f01-t00/prototypes/`，不入库。
- 关系：交付 `kalyx/0.1/F01/T00` D2、D3（批 1）；D1、D4 在批 2 的 kalyx PR。在 ADR-0024 决策 5–9 之内选择，不改它。等级按 [ADR-0019](0019-krepi-layout-tiers-checkpoints.md) 决策 2 的 A0–A4 与 ADR-0024 决策 6：四个组件在 0.1 为 A0/A1；项核心规范形与 X1 新接口在 0.2 为 A2，error 与 context 的核心是 0.2 的 A3 升级候选，所以 ①、③ 的原型与 ②、④ 的草图都按可证明子集核对。
- 基线：kalyx@`182fa26`（guard 规则、`guard/std-paths.txt`、`guard/crates.txt`）；casxi-build@`6031596`；冻结树 casxi-cas@`f2d2fba26cbf09474e6df8e59650014ae58dec78`，引用写作 `cas-project@<完整 SHA>:<路径>:<行>`；krepi main 的 `docs/conventions/provable-subset.md`（下称可证明子集，R1–R7 与设计规则 1–9 按它编号）。
- 公开性：本 ADR 在私有的 casxi-build 中。由它写成的 kalyx 文档用中性说法：不写 casxi-cas 的名称，不写里程碑、任务、ADR 与 OD 编号，冻结树写作 `cas-project@<完整 SHA>`；需求编号（CTX-R、FLD-R 等）可以出现。

## 背景

`kalyx/0.1/F01/T01` 至 `kalyx/0.1/F02/T03` 按这四项决定实现，`kalyx/0.1/F02/T01` 的命令入口契约草案发给 krepi 之前，锁定后难改的形状要先定下。冻结树在这四处都有结构问题：表达式有三种表示、三套规范化；多元环只有 $\mathbb{Q}$ 系数，域抽象是后加在 $\mathbb{Q}$ 结构之下的；`Limits` 有 24 个字段，非测试代码中对字段取 `.min(常量)` 的隐藏上限有 22 处；25 种 `ErrorKind` 把请求失败与数学状态混在一起，`Error::new` 能伪造请求失败，资源名是 408 个自由文本。每项决定不超过 3 个候选，①、③ 各有 1 个原型，原型只在工件目录中。

## 决定

### ① 项表示

**问题。** 项（数、符号、和、积、整数幂，0.2 起加函数调用）用什么单一、不可变的表示，才能做到：遍历与 Drop 的栈用量不随深度增长；调用节点的形状及其在全序与规范形规则中的位置先写定，0.2 加入调用后 0.1 的项的规范形不变；数值子项严格求值；规范化不缩小以负指数出现的底的集合。

| 候选 | 做法 | 优点 | 缺点 |
| --- | --- | --- | --- |
| A 共享不可变树（推荐，负责人选定） | `Term(Rc<Node>)`，字段私有；`Node` 含种类、子项 `Vec<Term>`，并缓存树规模、深度与“是否含负指数幂”；遍历用显式栈；`Drop for Node` 把子项移到自有栈，逐个 `Rc::try_unwrap`；相等与全序按结构比较，不用 `Rc::ptr_eq`；没有 intern 表与哈希容器 | 项是独立的值，可以直接进入 0.3 的 X5 值、会话环境与 X7 编码；克隆 O(1)，子项可共享；节点数按树规模在构造前检查，共享绕不过 `max_nodes`；数据与 Drop 的形状同冻结树已过资格用例的 collection tree；`std::rc` 已在放行表中 | Aeneas 没有 `Rc` 模型，冻结树的 `Arc` 节点布局要装上单字段结构的模型才能翻译（`cas-project@f2d2fba26cbf09474e6df8e59650014ae58dec78:docs/formal-verification.md:1550`），0.2 的 ENG-FORMAL 要先核对；共享 DAG 上的遍历按树规模计费，比按 DAG 计贵，由 `max_nodes` 封顶；`Rc` 不是 `Send`，以后跨线程时换 `Arc`，只改私有内部 |
| B 请求内 arena | 每个请求一个 `TermStore { nodes: Vec<Node> }`，项是带存储代号的 `u32` 索引，节点只追加；Drop 只释放一个 Vec | 没有递归类型，提取风险最低；Drop 与深度无关；同一存储内可以按索引记忆化 | 所有 API 都要带存储，项不是独立的值：X5、会话与 X7 要么给存储长生命周期并做回收，要么把项拷出成独立形式，后者就是 A；存储只增不减；跨存储句柄每次都要查代号并返回错误 |
| C 哈希合并 | 在 B 的存储上加唯一表 `BTreeMap<(种类, 子项 id…), id>`，结构相同的节点只建一次，相等即比 id | 相等 O(1)；重复子结构自动去重；可以按 id 缓存派生量 | 继承 B 的生命周期问题，另多一张只增不减的表；每次构造查表 O(log n)；计费随 intern 历史变化，与确定性要求有张力；id 依赖构造次序，全序仍要结构比较 |

**负责人选定 A（即推荐）。** 只有 A 让项成为独立的值，X5、X7 与会话不必背上存储的生命周期；深度问题由显式栈与迭代 Drop 解决，原型在 2 MiB 栈上处理了深度约 100,000 的项，去掉迭代 Drop 的对照运行在同一测试中栈溢出；B、C 在提取上的好处可以以后再取，A 与已过资格的形状只差一个 `Rc` 模型。

**规则。** F01/T04 的 `contract.md` 以不变式形式照写。

- R-T1 种类与等级：数 0，常量 1（预留给 $\pi$、 $i$ 与代数数），符号 2，调用 3，幂 4，积 5，和 6。新增种类只占新的等级，不改变已有种类的相对次序。
- R-T2 全序：先比等级。等级相同时，数按值；符号按 UTF-8 字节；调用依次比头名字节、头类别、参数（逐项）、参数个数；幂先比底再比指数；积依次比因子（逐项）、因子个数、系数；和依次比单项（逐项，先比核心再比系数）、单项个数、常数。比较是结构比较，每步计费。
- R-T3 积：嵌套的积展平；数值系数严格相乘；因子按（底，指数符号）归并，同号指数相加，异号不合并；因子按键排序；积中不含数与积；系数为 1 且只剩一个因子时，结果就是该因子。
- R-T4 幂：数底严格求值，先查指数上限再算值； $0^0 = 1$，零的负幂得 DivisionByZero；指数为 1 时返回底；整数幂对积分配，即 $(c \prod f)^k = c^k \prod f^k$；幂的幂 $(b^j)^k$ 只在 $jk \lt 0$、 $j, k \ge 0$ 或 $j = 0$ 时合并为 $b^{jk}$； $j = 0$ 时底是见证 $(c^{-1})^0$，见证的任何整数次幂都等于见证自身，所以 $((x^{-1})^0)^{-1} = (x^{-1})^0$，不多出以负指数出现的底；和的幂不展开。
- R-T5 和：嵌套的和展平；系数变成 1 的和核心反复展平，直到没有为止（展平一层可能让下一层的系数变成 1），不变式为“和的单项核心不是系数为 1 的和”；同核心的系数相加；数值标量不对和分配， $2(x+y)$ 是一个单项，展开由 expand 负责。
- R-T6 负指数见证：记 $N(t)$ 为 $t$ 中以负指数出现的底的集合，其中不在别的元素内部以负指数出现的元素记为 $\max N(t)$。系数为 0 的积得 $0 \cdot \prod b^{-1}$，其中 $b$ 取遍 $\max N$，集合为空时就是数 0； $N(t)$ 不空时 $t^0$ 得 $\prod (b^{-1})^0$；和中消成 0 的单项只把其余单项没有覆盖的底留在一个系数为 0 的见证单项中；积中指数为 0 的见证因子在其余因子已覆盖其底时消去。不变式： $N(\mathrm{in}) \subseteq N(\mathrm{out})$。由此 $x^2 x^{-1}$、 $x x^{-1}$、 $(x^{-1})^{-1}$、 $0 \cdot x^{-1}$、 $(x^{-1})^0$ 都保持原式， $x^{-1} x^{-2} = x^{-3}$。
- R-T7 调用节点：`Call(Head { name, class }, args)`，`class` 取 Registered 或 Formal，标 `#[non_exhaustive]`；参数是有序的规范项，不排序。调用在和、积、幂规则中是原子：可作底与单项核心，不被展开。0.2 中与调用有关的化简只放在调用构造器里，或以调用头为触发条件，产生的因子与单项回到同一个归并工作表；按条件消去负指数是显式操作，不进构造器。0.1 的构造器在不含调用的输入上不产生调用，所以不含调用的项的规范形与次序与调用规则无关。
- R-T8 计量：节点数按树规模计，共享子项每出现一次计一次；节点另缓存逻辑字节，按 ③ R-X3 的项公式计，同样按出现次数累加。构造前以新项的成本（树规模，逻辑字节）调用 ③ 的 `check_storage`（范围 `LimitScope::Value`），即开着的帧的代价、预留的临时量与新成本之和不超过 `max_nodes` 与 `max_storage_bytes`，超出得 `LimitId::Field(Nodes)` 或 `LimitId::Field(StorageBytes)`，两者都超出时报 Nodes；单个值的成本是保留总量的特例，不另设单值上限。新节点的深度为 1 加子项深度的最大值，在分配前与 `max_depth` 比较，超出得 `LimitId::Field(Depth)`；深度测试按约定 15 把 `max_depth` 设为不小于所测深度。每一步向 `Context` 计费，重扫与收集循环按扫过的单项计费；没有隐藏上限；内部不变式失效返回 Internal，不 panic。
- R-T9 保留名：`pi`、`i`、`undefined` 是以后的常量名（目标全集 0.2 的 A0；冻结树的解析器把它们读作常量，`cas-project@f2d2fba26cbf09474e6df8e59650014ae58dec78:src/symbolic/functions/parser.rs:207-209`），0.1 的解析器与 `Term::symbol` 遇到它们报 Unsupported，与函数调用语法同类（R-E7）。这样 0.1 接受的输入在 0.2 加入常量后含义与规范形都不变，否则 $i \cdot i$ 会由 $i^2$ 变成 $-1$，`pi` 的等级会由 2 变成 1。F01/T05 在 `docs/semantics.md` 的文法中列出保留名；以后新增的常量名只取自这份清单，或者用在 0.1 中报错的写法。

| 任务行要点 | 选定下的落点 |
| --- | --- |
| 单一、不可变 | 只有一种 `Term`，节点建成后不改；parse、规范化、展开与求导都产出它（冻结树有解析 arena、`SymbolicExpression` 与函数表达式三种） |
| 栈用量不随深度增长 | compare、display、负指数底集合与重建都是一个循环加堆上的栈；Drop 迭代释放（R-T8） |
| 调用节点的形状与位置先写定 | R-T1、R-T2、R-T7；按头名而不按注册表序号排序，增加注册函数不改变已有调用的次序 |
| 数值子项严格求值 | R-T4： $1/0$ 在构造时失败，所以 $0 \cdot (1/0)$ 与 $(1/0)^0$ 得 DivisionByZero；默认限额下 $x / x^{2^{32}}$ 得 ResourceLimit |
| 负指数不变式与同一条判定 | R-T3 的异号不合并、R-T4 的合并条件、R-T6 的见证共同保证 $N(\mathrm{in}) \subseteq N(\mathrm{out})$； $0 \cdot t$、 $t^0$、 $(t^k)^m$ 都按“会丢底就不合并”；见证的幂合并为见证本身，保持最小见证集 |
| 构造顺序无关、幂等、无全局表 | 结合律与交换律下显示字节相同，重建后结构相等；没有全局状态与哈希容器 |

**原型。** `/Volumes/Repository/projects/calculator/artifacts/casxi-cas/scratch/kalyx-f01-t00/prototypes/term/`：候选 A 的 Rust crate，只依赖 std、num-bigint 0.4.8、num-rational 0.4.2、num-traits 0.2.19，lint 集同 kalyx@`182fa26`，`target/` 在 crate 内。`src/term.rs` 实现 R-T1 至 R-T8 与仅测试可构造的 `reserved_call`；`src/context.rs` 是 ③、④ 的最小替身（写于 ③ 选定之前），其中 `max_nodes` 按单个项的规模检查、深度只缓存不检查、不计逻辑字节，与 R-T8 的统一（节点缓存逻辑字节，经 `check_storage` 与 `max_depth` 检查）留给 F01/T04 实现；`src/tests.rs` 共 27 个测试：严格求值与负指数的逐例测试，含见证的整数次幂、保留名与和核心反复展平各 1 例；结合律、交换律、底集合包含、幂等与结构不变式各 1,000 组、构造顺序 200 组的固定种子性质测试；深度约 100,000 的两种链（ $t_{i+1} = x t_i + 1$ 与嵌套负幂）在 2 MiB 线程栈上比较、显示、重建与释放；共享翻倍被 `max_nodes` 拦住；工作量耗尽得 ResourceLimit。

**测试结果。** 经 `heavy.sh --short`，Rust 1.99.0，debug：`cargo test --offline --locked` 27 passed、0 failed；`cargo clippy --offline --locked --all-targets -- -D warnings` 与 `cargo fmt --check` 都通过。首轮发现系数变成 1 的和核心没有再展平、破坏幂等，加上 R-T5 的反复展平后通过。反向对照：临时停用 `Drop for Node`，深负幂测试以 stack overflow（SIGABRT）中止，还原后全部通过。评审后的修改：compare 与 display 改为不带生命周期的帧（见下表）；见证的幂按 R-T4 合并；和核心的重扫与收集循环计费；`pi`、`i`、`undefined` 报 Unsupported。改后 27 个测试全部通过，固定的显示字节不变。

| 可证明子集条目 | 结论 | 说明 |
| --- | --- | --- |
| R1 函数项作值 | 符合 | 只在测试中出现 |
| R2 `Iterator::any`、R3 `Iterator::flatten` | 符合 | 查找用索引循环，展平用显式工作栈 |
| R4 闭包作回调 | 符合 | 非测试代码没有闭包与组合子回调 |
| R5 停止路径上的借用合并 | 待试提取 | 按形状核对：`get_mut` 加 match，两分支各自返回；0.1 不跑工具 |
| R6 跨目标的枚举名 | 偏离，改名即可 | `Kind`、`Comparison`、`Piece`、`Frame` 等通用名进入 kalyx 时改为 `TermKind` 一类的唯一名 |
| R7 Lean 私有枚举 | 不适用 | 没有 Lean |
| 循环形状 | 偏离，可局部改写 | 4 类：`Term::add` 两个循环；`rebuild_node` 与 `rebuild_step` 的循环在 match 分支内（loop-in-branch）；`insert_factor` 持有 owned 的 `Term` 时在含两个 `?` 的循环之前用了 `?`（owned-before-loop）；`take_unit_sums` 与 `split_zero` 中两处 Vec 的 for 循环，评审后循环体内多了计费的 `?`。都能拆成辅助函数或索引循环，不触发开工记录的停止条件。`while let … = merge_step(..)?` 是 while 条件中的 `?`，可接受（`cas-project@f2d2fba26cbf09474e6df8e59650014ae58dec78:docs/formal-verification.md:1617-1618`） |
| 遍历帧 | 起草时偏离，已改写 | 起草时 compare 与 display 的帧是带生命周期的枚举 `Pending<'a>`、`Piece<'a>`，辅助函数把借用的子项压入 `&mut Vec<…<'a>>`，冻结树资格用例记为 Rejected（`cas-project@f2d2fba26cbf09474e6df8e59650014ae58dec78:docs/formal-verification.md:1558-1559`）。已改为不带生命周期的帧：持有 owned 的 `Term`（克隆只增加 `Rc` 计数）与 Copy 标量，系数、头名等节点内字段在弹出持有两个父节点的帧时再取。全序是 0.2 规范形 A2 规格的核心，F01/T04 照此写 |
| 递归数据经 Vec 嵌套、Drop 移入自有栈 | 待试提取 | 数据与 Drop 的形状同 collection tree，子项是 `Rc<Node>`；需要 `Rc` 的单字段结构模型，否则同冻结树 `Arc` 布局一样 ill-typed。遍历不是 collection tree 的“借用切片加位置”元组，而是上一行的 owned 帧 |
| 整数转换 | 偏离 | `check_exponent` 与 `q_pow` 用了 `unsigned_abs`、`u128::from`、`u32::try_from`，都是外部声明（`cas-project@f2d2fba26cbf09474e6df8e59650014ae58dec78:docs/formal-verification.md:1661-1667`）；F01/T04 改为界检查加 `as` 转换，幅值用翻译算术计算 |
| 设计规则 1 先检查后执行 | 符合 | 先算结果形状并查限额，再分配；计费在工作之前 |
| 设计规则 2、3 | 不适用（内核专用） | 堆分配前按 `max_nodes` 与 `max_storage_bytes` 检查并计费；字面满足规则 3 的是候选 B |
| 设计规则 4 每个入口的工作有界 | 符合 | 每步计费，受 `max_work` 约束；见证规则最坏二次，由预算封顶 |
| 设计规则 5 抽象信息落在具体字段 | 符合 | 规模、深度、是否含负指数幂是节点字段；逻辑字节由 F01/T04 加为节点字段（R-T8） |
| 设计规则 6 编译期守卫 | 符合 | 字段私有，只经模块内构造；kalyx 可加 const 断言守住 `Term` 不实现 `Send` |
| 设计规则 7 不用改变形状的 cfg | 符合 | 只有 `#[cfg(test)]` 的预留调用与检查模块 |
| 设计规则 8 没有内部可变性 | 符合（附注） | 没有 Cell 与 RefCell；`Rc` 计数只在 Drop 的 `try_unwrap` 中可见，模型按值语义处理 |
| 设计规则 9 unsafe 位点 | 符合 | `#![forbid(unsafe_code)]` |

**随选定一并确认（负责人已确认）。** (1) 数值标量不对和分配（R-T5），与冻结树 `cas-project@f2d2fba26cbf09474e6df8e59650014ae58dec78:src/symbolic/normalize.rs:130-143` 不同，R02 的 58 条不受影响，0.2 全量向量的差异按类别接受。(2) 异号不合并比任务行字面更严：字面允许 $x \cdot x^{-3} = x^{-2}$，但那样 $(x \cdot x^{-2}) \cdot x^2$ 与 $x \cdot (x^{-2} \cdot x^2)$ 的规范形不同，F01/T04 D4 会失败。(3) 三种见证形状、“按 max 取最小见证集”与“见证的整数次幂合并为见证本身”打 `v0.1.0` 后不再改；这一条比任务行的字面合并条件多出 $j = 0$ 一种情形，结果指数为 0、仍由见证保留底，不缩小底集合。(4) 用 `Rc`，以后需要 `Send` 时换 `Arc`。(5) `pi`、`i`、`undefined` 在 0.1 报 Unsupported（R-T9），用这三个名字作变量的输入在 0.1 不被接受；R02 的 58 条不用这三个名字。0.2 的形式节点与条件项（BC-TERMX）、见证计算是否缓存与显示次序（F01/T04 契约）、指数类型 i64 与 `max_exponent` 的有效范围（契约写明）留给承接任务。

### ② 系数域 trait

**问题。** 系数域 trait 取什么形状，使 $\mathbb{Q}$ 成为 0.1 唯一的实现、 $\mathbb{Q}[x]$ 建在它上面作为 X1 的第一个切片，判零是必备部分，运算经请求上下文计费，并且 $\mathbb F_p$、 $\mathbb{Z}$、 $\mathbb{Q}(a)$、 $\mathbb{Q}(t)$、数域与以后的扩张都能按同一形状实现，对除零与非域有确定的处理；同时避开冻结树“多元环只有 $\mathbb{Q}$”与“域抽象加在 $\mathbb{Q}$ 结构之下”两处问题。

| 候选 | 做法 | 优点 | 缺点 |
| --- | --- | --- | --- |
| A 父结构 trait（推荐，负责人选定） | trait 由父结构值实现（ $\mathbb{Q}$ 是零大小类型 `Rationals`），元素是关联类型；分 `CoefficientRing` 与 `CoefficientField` 两层；运算取 `&self` 与最后一个参数 `&mut Context`，返回 `Result`；判零是必备方法，“无法判定”的原因是关联类型，精确域取 `Infallible`；trait 封闭 | 带运行期定义数据的域（模、极小多项式、 $K(t)$ 的变量）同一形状实现，元素不重复携带父结构；非域在编译期调不到除法算法；`Polynomial<K = Rationals>` 让 0.1 的公开类型就是以后扩展用的类型；同冻结树已过资格的 `field-interface` 形状 | 泛型代码单态化；0.3 的 X5-VM 要在运行期混放不同 K 的多项式，需要类型擦除，trait 对象能否提取未验证；数域的 `same_parent` 要计费比较定义数据，没有指针捷径 |
| B 元素 trait | 元素自带父结构，运算以元素为接收者，二元运算先比父结构，不同得 VariableMismatch | 元素能说明自己属于哪个域，X5 原子与 X7 编码可直接读出；混用不同域在运算时发现 | 父结构在每个系数里重复；每次运算比较父结构，约定 14 禁止指针捷径后成为固定开销；`zero`、`one` 与零多项式仍要另存父结构；“判零精确的 K”难在类型上表达 |
| C 闭合枚举 | `#[non_exhaustive]` 的域枚举加元素枚举，用 match 分派；`Polynomial` 不泛型 | 公开类型天然不变；值层与编码的类型擦除免费；没有 trait，提取最简单 | 每加一个域都改中心枚举与全部分支，这正是冻结树 `Coefficients` 卡在 $\mathbb{Q}$ 的形状（`cas-project@f2d2fba26cbf09474e6df8e59650014ae58dec78:src/algebra/multivariate.rs:55-58`）；非法组合可表示，要运行期排除；环与域只在运行期区分 |

**负责人选定 A（即推荐）。** 冻结树的问题不在有没有 trait，而在 trait 被放在具体的 $\mathbb{Q}$ 结构之下：`Polynomial` 写死为 `BTreeMap<u32, Rational>`（`cas-project@f2d2fba26cbf09474e6df8e59650014ae58dec78:src/algebra/polynomial.rs:36-38`），接口是 crate 私有视图，性质测试另起了一套 `Field` trait 补上取负、n·1 与判零。A 让公开的多项式类型从 0.1 起对 K 泛型，生产代码与性质测试共用一个 trait。B 的父结构比较成本落在每次运算上，C 恢复了中心枚举。

**规则。**

```rust
pub enum ZeroTest<U> { Zero, Nonzero, Undecided(U) }
pub trait CoefficientRing: sealed::Sealed {
    type Element: Clone;   // 不要求 Eq：非规范证书也能实现
    type Undecided;        // 精确域取 std::convert::Infallible
    fn same_parent(&self, other: &Self, context: &mut Context) -> Result<bool>;
    fn zero(&self, context: &mut Context) -> Result<Self::Element>;
    fn one(&self, context: &mut Context) -> Result<Self::Element>;
    fn from_integer(&self, n: &Integer, context: &mut Context) -> Result<Self::Element>;
    fn negate(&self, a: &Self::Element, context: &mut Context) -> Result<Self::Element>;
    fn add(&self, a: &Self::Element, b: &Self::Element, context: &mut Context) -> Result<Self::Element>;
    // subtract、multiply 与 add 同形
    fn zero_test(&self, a: &Self::Element, context: &mut Context) -> Result<ZeroTest<Self::Undecided>>;
}
pub trait CoefficientField: CoefficientRing {
    // 零得 DivisionByZero；divide 必须实现，没有默认方法
    fn inverse(&self, a: &Self::Element, context: &mut Context) -> Result<Self::Element>;
    fn divide(&self, a: &Self::Element, b: &Self::Element, context: &mut Context) -> Result<Self::Element>;
}
pub struct PolynomialRing<K: CoefficientRing = Rationals> { /* 私有：coefficients: K、variable */ }
pub struct Polynomial<K: CoefficientRing = Rationals> { /* 私有：只有项，不存 K 与变量 */ }
```

- R-C1 计费：元素运算自行做位数预检并计费；共享算法（乘法、平方求幂、求导、求值，以后的带余除法、GCD、power_mod）只为自己的循环步计费；计费量只依赖操作数（FLD-R12）。不沿用冻结树“共享算法从不计费、由实现者钩子计费”的模式（`cas-project@f2d2fba26cbf09474e6df8e59650014ae58dec78:src/algebra/field.rs:17-22`），工作量不作兼容契约。
- R-C2 除零：所有域的 `inverse`、`divide` 遇零得 DivisionByZero；结构判零的域在本运算的任何计费之前判零除数，判零本身要计费的域先付判零费。冻结树素域逆零得 `invariant`，在 0.2 X1 按“修正偏差”改为 DivisionByZero。
- R-C3 非域： $\mathbb{Z}$、 $\mathbb{Z}/n$ 只实现 `CoefficientRing`，另加结果状态子 trait（`ExactDivision` 返回 `Quotient` 或 `Inexact`，`UnitInverse` 返回 `Inverse` 或 `NonUnit(d)`，FLD-R14、FLD-R15）；带余除法与 GCD 以 `CoefficientField` 为界。
- R-C4 各域的形状： $\mathbb F_p$ 为 `PrimeField { modulus }`，构造器检查素性；数域与 $\mathbb{Q}(a)$ 为 `NumberField(Arc<…>)`，`same_parent` 按定义数据比较并计费；有理函数域为 `FractionField<K>`，界为 `K: CoefficientField<Undecided = Infallible>`（FLD-R17）；多元环为 `MultivariateRing<K>`；多项式环自身实现 `CoefficientRing`；域间映射另设以两个父结构为参数的 trait，越出定义域返回 NotInDomain 状态（FLD-R11）。
- R-C5 共享实现：求导、求值、幂与 power_mod 各一份，以 trait 为界；共享代码只经 n·1 取整数，不除以整数，特征 $p$ 下仍然正确。
- R-C6 0.1 只交付两层 trait、`Rationals`、`PolynomialRing<Rationals>` 及其固有方法与 `Polynomial<K = Rationals>`；其余子 trait 与域、`PolynomialRing<K>` 对 `CoefficientRing` 的实现，随首个消费者在 0.2 起加入。
- R-C7 提取形状：关联类型加 `&self` 方法；实现中不在 self 上调用本 trait 的默认方法；父结构不带生命周期参数；不用闭包回调（R4）。
- R-C8 父结构是接收者：多项式运算以 `PolynomialRing<K> { coefficients: K, variable }` 为接收者，`Polynomial<K>` 不存 K，也不存变量；`PolynomialRing<K>` 以后实现 `CoefficientRing`，其 `Element = Polynomial<K>`（R-C4）。trait 层与 `PolynomialRing` 的方法以“元素属于 self”为前提，元素类型对外不透明、只由父结构的方法产生。跨父结构的组合只在成对保存（父结构，元素）的层检查 `same_parent` 并报 VariableMismatch（FLD-R05），这些层是项与多项式的互转、命令入口，以及 0.3 起 X5 的类型列。这样 $\mathbb F_p$ 一类运行期参数化、Rust 类型相同的父结构在 0.2 加入时不改签名，每次多项式运算也不做 `same_parent`。0.1 公开的入口是 `PolynomialRing<Rationals>`，F02/T00 按此写 contract。

| 任务行要点 | 选定下的落点 |
| --- | --- |
| $\mathbb{Q}$ 是第一个也是 0.1 唯一的实现 | `Rationals` 实现两层，元素是 number 模块的受控 `Rational`；F01/T03 D3 的性质测试对两层 trait 泛型地写，0.2 的 $\mathbb F_p$ 复用 |
| $\mathbb{Q}[x]$ 建在 trait 上，就是以后扩展的类型 | `PolynomialRing<K>` 与 `Polynomial<K: CoefficientRing = Rationals>`，运算以父结构为接收者（R-C8），系数只经 trait 访问（F02/T00 D5） |
| 判零是必备部分 | `zero_test` 在基础 trait 中，不设可选的判零子 trait |
| 经上下文计费 | 每个方法以 `&mut Context` 作最后一个参数，R-C1 |
| 各域能按同一形状实现、除零与非域 | R-C2 至 R-C4 |

**原型。** 不要求（任务行只给 ①、③ 原型）。对草图的设计期预检，未编译、未提取：R1–R4 符合（不以闭包或函数项作参数，共享算法按冻结树已过资格的单循环形状写）；规避冻结树已知的两个提取问题，即默认方法在 self 上自调用与带生命周期的借用视图（`cas-project@f2d2fba26cbf09474e6df8e59650014ae58dec78:docs/domains/cross-cutting/coefficient-fields/contract.md:1757-1784`）；设计规则 8 符合；`ZeroTest` 的名字在实现时按 R6 核对。

**随选定一并确认（负责人已确认）。** (1) trait 封闭到 1.0，以便 0.2、0.3 加必备方法（如 `measure`）而不破坏外部调用者，代价是 1.0 之前用户不能自定义系数域。(2) 名字取 `CoefficientRing` 与 `CoefficientField` 两层。(3) R-C2 的“结构判零的域先判零除数、零除数不计费”写定为 kalyx 规则。(4) `ZeroTest` 的三值在数学上封闭，作为约定 3 的登记例外，不标 `#[non_exhaustive]`。(5) 多项式的变量与系数域放在父结构 `PolynomialRing` 中，运算以它为接收者（R-C8），值 `Polynomial<K>` 只有项。`measure` 的单位随 ③，即 R-X3 的（节点，逻辑字节）对 `Storage`，各域元素的公式由实现它的任务冻结；非精确域的原因类型复用 0.2 的 Evidence；X5-VM 的类型擦除与 X3 的求值目标 trait 留给 0.3。

### ③ 上下文 API

**问题。** `Context` 与 `Limits` 取什么形状，才能做到：字段不超过 10 个且都有默认值；一个字段只约束一种量，功能的规模上限只由通用字段推导或作为请求参数；不设隐藏上限；计费确定；时钟可注入；在计费点轮询取消；不少于 64 单位的大额计费在所付工作之前读钟，截止之后超出的工作量有上界；有界输出按字节计费；只保留通用的帧核算；settings 与进度接收器不进 Context；并写明是否设独立的元素数与输出字节上限，为 CAP-23 的确定性子预算留出后路。

| 候选 | 做法 | 优点 | 缺点 |
| --- | --- | --- | --- |
| A 8 个通用字段（推荐，未选） | 8 个通用字段，留 2 个空位；功能上限一律推导或作请求参数；读钟时机固定，大额计费之后的下一次计费也读钟；帧核算只记帧数与保留节点数，保留节点按检查点标范围；子额度 `allot`、`settle` 的形状经原型验证，随目标全集 0.7 的“采样的区段接口”交付 | 每个字段只对应一种量；没有取 min 的隐藏上限，截止上界收紧为 $\max(4032, L)$；核心不分配、没有内部可变性；子额度可以确定地预分配，对应“采样的区段接口”的子预算与 `remaining_work`；测试改用注入的假时钟 | X1、X5、X7 的（节点，字节）成本中字节一项在 0.1 没有字段，0.2 的 X1 要定折算或启用空位；默认次数上限从冻结树的 256 放宽到 4096；`Box<dyn Clock>` 放在不透明适配器中，需要 krepi 补一个资格用例；帧与保留节点是成对调用的令牌，不结束请求的退出路径要靠 `mark`、`restore` 归还 |
| B 9 个字段加帧表（负责人选定） | A 的字段加逻辑存储字节 `max_storage_bytes`；帧表沿用冻结树的 `Box<Vec<(nodes, bytes)>>`；子计算顺序共用父 Context，不预分配 | COL-R08、ENC-R07 的（节点，字节）可以直接对应字段；搬运改动最小 | 两个存储上限约束重叠的量，各值种类的字节公式要冻结进契约；只剩 1 个空位；没有确定的子额度，并行时计费顺序随调度变化；帧表在运行时分配 |
| C 5 个字段按比例 | work、input_bytes、output_bytes、depth、nodes；整数位数按 limb 折算成节点，指数与次数改为各操作的参数，帧数并入深度；子预算按剩余额度的比例划分 | 字段最少，内存代理只用节点 | 项构造的指数检查没有通用字段，每个构造器都得带参数；r02 的 degree、bit 限额例难以映射；帧数与深度混为一个字段；份额依赖划分顺序，脆弱 |

**负责人选定 B（推荐的是 A，未选）。** B 可行。9 个字段覆盖 0.1 的全部检查，留 1 个空位；功能专属上限照样改为推导或请求参数，代码里没有 min；计费、读钟、注入与输出的规则与 A 相同，截止上界同为 $\max(4032, L)$。B 比 A 多的是逻辑存储字节：COL-R08、ENC-R07 与 FLD-R05、FLD-R12 的（节点，字节）成本直接对应 `max_nodes` 与 `max_storage_bytes`，0.2 的 X1 与 0.3 的 X5、X7 不必再定字节的去向；帧表沿用冻结树按帧记代价的形状，搬运 `context.rs` 与 `reservation.rs` 的改动最小。B 的四项缺点在规则中这样处理：
- 两个存储上限：报告次序固定为先 Nodes；各值种类的公式在首个承接任务的契约中冻结（R-X2、R-X3）。
- 空位只剩 1 个：新增上限先用它，再多就按复核条件重议。
- 子额度：子计算按固定顺序共用父 Context，结果确定；0.7 之前不并行运行共用 Context 的子计算。CAP-23 的子额度在 0.7 加在 B 之上，不改字段（R-X9）。
- 帧表在运行时分配：这偏离可证明子集设计规则 2，记为已知偏离；context 升到 A3 时要为 `Vec` 与 `Box` 补库模型（复核条件）。

原型 `context-b` 实现了这些规则，只有两处不同：帧令牌的代数号与节点按树规模计，见下文。

**规则。** F01/T02 的 `contract.md` 照写；字节公式按 R-X3 的分工由各承接任务的契约写定。

| 字段 | 约束的量 | 默认值 | 冻结树对应 |
| --- | --- | --- | --- |
| `max_work` | 工作单位 | 100000 | 同名 |
| `max_input_bytes` | 一次请求输入的字节数 | 65536 | 同名 |
| `max_output_bytes` | 一次请求累计输出的字节数，即该请求全部显示与序列化之和 | 65536 | 无（新增） |
| `max_depth` | 语法、项与值的嵌套深度 | 128 | 合并 `max_parse_depth` 与 `max_symbolic_depth` |
| `max_nodes` | 同一时刻保留的节点数：帧表中各帧的代价、预留的临时量与正在接纳的值之和；单个值的规模是它的特例，不另设单值上限 | 8192 | `max_nodes`；冻结树 `max_environment_nodes`（65536）的帧与临时量检查也落在本字段，以范围区分（R-E3）；默认取 8192，所以帧与临时量的节点总量默认从 65536 收紧到 8192 |
| `max_storage_bytes` | 同一时刻保留的逻辑存储字节数，所计的部分同 `max_nodes`，每部分按其值种类的字节公式计（R-X3） | 262144 | 合并 `max_symbolic_bytes`（单个值，262144）与 `max_environment_bytes`（帧与临时量的总量，1048576）；默认取前者，所以默认总量小于冻结树 |
| `max_integer_bits` | 一个整数的位数 | 4096 | 同名 |
| `max_exponent` | 一个整数指数的绝对值，也约束次数与求导阶数 | 4096 | 同名，吸收 `max_degree`（256） |
| `max_frames` | 同时开着的帧数 | 32 | 取代 `max_call_depth` 的 `min(64)` 与命令嵌套的 `min(8)` |

- R-X1 上限：字段数由编译期断言 `LimitField::ALL.len() <= 10` 固定，新增上限只作为带默认值的新字段，0.1 之后只剩 1 个空位。推导写进契约，不写成常量：
  - 次数、阶数与幂次取 `max_exponent`；
  - 项数、集合元素、矩阵单元与临时数组取 `max_nodes`（每个元素至少 1 个节点）：元素数经 `check_storage(Storage::new(元素数, 0), Value)` 核对，值种类有公式时用它的成本，所以开着的帧与临时量一并计入，超限时 `scope` 为 `Value`；
  - 一个值、帧代价与临时量的逻辑字节取 `max_storage_bytes`（冻结树 `max_symbolic_bytes` 的单值检查是总量检查的特例）；
  - 工作精度的位数取 `max_integer_bits`；
  - 嵌套命令与用户调用取 `max_frames`。

  迭代上限是方法参数，到达即结果状态（约定 7）。无元素的矩阵维数、会话总量等规模参数超出时得 ResourceLimit，标识给参数名。冻结树的 `4096.min(max_nodes)`（`cas-project@f2d2fba26cbf09474e6df8e59650014ae58dec78:src/numerical.rs:126`）改为请求参数，给多少用多少。
- R-X2 三项上限的取舍：
  - 不设独立的元素数上限。元素数由 `max_nodes` 约束（COL-R08：容器的元素不多于节点）。
  - 设独立的 `max_output_bytes`。输出是固定的字节格式，无法从节点推出；默认值不大于 `max_work` 的默认值，使默认限额下输出先触到本字段，而不是工作量。
  - 设 `max_storage_bytes`。它与 `max_nodes` 约束同一组保留部分（帧代价、临时量、正在接纳的值），是这组部分的另一种度量：节点数与逻辑字节。每个字段仍只约束一种量。哪个先触发取决于值种类的字节公式，所以公式是契约的一部分（R-X3）。两者都超出时报 Nodes。
  - 逻辑字节按位数计，不是值实际占用的内存。真实内存的上限由 krepi 的资源作用域执行（F02/T01 D5 的字段表）。
- R-X3 字节公式：
  - **接口。** 值的成本是 `Storage { nodes, bytes }`。`Storage` 的饱和加减只用于公式内部与报告量；存储核对与存入的合计（帧代价之和与临时量）都用 checked 加法，溢出按超限处理，报 `Field(Nodes)` 或 `Field(StorageBytes)`，`amount` 记为 `Bound`（R-X7）。各值种类实现 `StorageCost`，给出这个对。`Context` 只接收算好的成本，不计算公式，也不调用回调。
  - **公式的性质。** 每个值种类只有一个公式，只取决于值本身，不取决于平台与内存布局。设 $\lvert x \rvert$ 为 $x$ 的位长：有理数无论出现在哪里都计 $(1, \lvert n \rvert + \lvert d \rvert + 3)$，取冻结编码的 Costs 小节与 `Arena::number`（`cas-project@f2d2fba26cbf09474e6df8e59650014ae58dec78:docs/domains/cross-cutting/stable-encoding/contract.md:359-389`）。冻结树另有两套有理数字节公式与一套项公式，都不带入：`integer::cost` 计 $\lceil \mathit{bits}/8 \rceil + 8$；`Matrix::storage_cost` 每项计 $\lceil \lvert n \rvert/8 \rceil + \lceil \lvert d \rvert/8 \rceil + 2$，另加 16；项的接纳检查（`cas-project@f2d2fba26cbf09474e6df8e59650014ae58dec78:src/symbolic.rs:386-460`）每条边加 5，幂计 13，积的系数总要计入。
  - **冻结位置。**
    - F01/T02 交付 `Storage` 与 `StorageCost`，不含公式。
    - F01/T04 的 `contract.md` 冻结项的公式。节点分量就是 R-T8 的树规模；节点内联的系数、常数与指数不计节点。字节分量等于冻结编码对该项规范二叉渲染所计的字节：数计 $\lvert n\rvert+\lvert d\rvert+3$，符号计 $\ell$，加、乘、幂各计 4。渲染规则：积的系数为 1 时不写，不为 1 时作为一个因子；和的常数为 0 时不写，不为 0 时作为一个被加数；单项的系数为 1 时只写核心，否则写成系数与核心之积； $m$ 个操作数的和或积计 $m-1$ 个运算符；幂的操作数是底与指数两个。按此， $c x^k$（ $c \ne 1$， $k \ge 2$）为 $\mathrm{rb}(c)+\ell+\lvert k\rvert+12$， $xy$ 为 $\ell_x+\ell_y+4$，与冻结编码相同。
    - 多项式由 F02/T00 的 `contract.md` 冻结，取冻结的 `Arena::polynomial`（FLD-R05、FLD-R12）：零多项式为 $(1, 4)$，零次项为 $(1, \mathrm{rb}(c))$，一次项为 $(3, \mathrm{rb}(c)+\ell+4)$， $k \ge 2$ 次项为 $(5, \mathrm{rb}(c)+\ell+\lvert k \rvert+12)$，项与项之间每次加法 $(1, 4)$，没有正次项时变量名另计一次 $(0, \ell)$；变量名取自父结构 `PolynomialRing`（R-C8）。F02/T00 以多项式的成本经 `check_storage`（`Value`）核对，项数上限就是成本的节点分量。
    - 整数结果与数域元素由 0.2 X1 的首个任务冻结（FLD-R05、FLD-R12）。
    - 字符串、列表、记录与会话绑定由 0.3 X5 的首个任务按 COL-R08 冻结；X7 按 ENC-R07 沿用同一组公式。
    - 矩阵由 0.4 G0a 的首个任务冻结。
  - **兼容性。** 公式随所在组件的 `v0.x.0` 标签成为兼容契约。改公式会改变哪个上限先触发，所以要按向量差异处理，并另立 ADR。
- R-X4 计费：数额只取决于操作数，不读限额，也不读剩余额度。每次计费依次轮询取消、轮询截止、核对工作量，全部通过才写入；失败只改变轮询状态。
- R-X5 读钟：
  - 以下计费读钟：截止时间设定后的第一次计费；零额计费；不少于 64 单位的大额计费（在工作开始前读）；大额计费之后的下一次计费；连续 63 次小额计费之后的那一次。
  - 工作量耗尽时再读一次，截止优先于耗尽。
  - 截止之后超出的工作量不超过 $\max(4032, L)$ 单位，再加一个正在运行的原语。其中 $L$ 是截止前最后一次读钟的大额计费的数额， $L \le$ `max_work`。
  - 这改写 CTX-R03。F01/T02 的契约写入这些规则，并通知引用 CTX-R03 的 NUM-R10 与 COL-R11。
- R-X6 注入：
  - `Clock::now()` 返回 u64 纳秒；`CancelProbe::is_cancelled()` 在每次计费时最先轮询。
  - 两个 trait 都保留 `fork()`，为 R-X9 的子额度留后路。0.1 的 `Observer` 适配器不提供 fork。
  - 默认实现是基于 `Instant` 的 `MonotonicClock` 与基于 `Arc<AtomicBool>` 的 `CancelFlag`，装在不透明的 `Observer` 适配器中，由提取截断。
  - 测试只用假时钟与假探针，不在 charge 内放 `#[cfg(test)]` 钩子。
- R-X7 帧表与临时量（通用帧核算）：
  - **帧表的形状。** `Context` 有一张帧表，沿用冻结树的 `Option<Box<Vec<…>>>`，第一帧时分配，每个开着的帧一个条目。另有两个具体字段：各帧代价之和 `frames_total: Storage` 与预留临时量的合计 `Storage`。契约写明两条不变式：`frames_total` 等于帧表中各帧代价之和；`frames_total` 与临时量合计之和逐分量不超过 `max_nodes` 与 `max_storage_bytes`，所以二者相加不会溢出。
  - **`enter_frame`。** 计 1 单位，核对 `max_frames`，压入代价为零的帧。超限得 `LimitId::Field(Frames)`，`scope` 为 None。
  - **`set_frame_cost(&frame, cost)`。** 计 1 单位，以“`frames_total` 减该帧旧代价，加临时量与 `cost`”核对，范围为 `Frame`；通过后写入该帧，并把 `frames_total` 同步改为减旧代价、加新代价。重记代价是替换，不是累加；可以给任何一个开着的帧记代价，不限最内层。
  - **`reserve(cost)`。** 以“`frames_total`、临时量与 `cost` 之和”核对，范围为 `Temporary`。它不计费、不读钟，不是计费点；零额预留不做检查（规格陈述：每次写入之前都先核对，保留量从不超过上限，所以这一点从 API 外部观测不到）。
  - **其余入口。**
    - `release` 归还预留。
    - `leave_frame(frame)` 关闭该帧与其后开的所有帧（截断），并从 `frames_total` 中逐个减去被关闭的帧的代价。
    - `check_storage(cost, scope)` 以“`frames_total`、临时量与 `cost` 之和”核对，不改状态，供 `Value` 范围的接纳检查（R-T8）与 COL-R14 的预测核对使用。
    - `retained()` 读出 `frames_total` 与临时量之和。
  - **超限的报告。** 存储核对依次比较 `max_nodes` 与 `max_storage_bytes`，超出的分别得 `Field(Nodes)` 与 `Field(StorageBytes)`。和用 checked 加法求得，`u64` 溢出也按该分量超限报告，`amount` 记为 `Bound`（饱和值）。
  - **先查后写。** 所有入口先读钟、计费核对与存储核对，最后才写入。被拒的帧与帧代价不计费，帧表与 `frames_total` 不变；失败只改变轮询状态。
  - **工作量的界。** `check_storage`、`reserve`、`set_frame_cost` 与 `retained` 的核对与读出都是 O(1)，不随开着的帧数增长，所以工作量预算仍以常数倍约束实际工作，冻结契约的“两次检查之间的代价受为它所计的工作约束”照旧成立。`leave_frame` 是唯一的循环，循环次数不超过被关闭的帧数，而这些帧在 `enter_frame` 时各计过 1 单位。契约写明这个界。
  - **令牌。** `Frame` 与 `Reserved` 不可 Clone。`Frame` 记下标，以及进入时的代数号（每次 `enter_frame` 加 1 的 u64 计数，存于帧表条目）。代数号不符的令牌按“帧已不开着”处理：`set_frame_cost` 计 1 单位、不写入，`leave_frame` 不截断。这样外层帧离开后再进入新帧时，陈旧的内层令牌不会指向新帧（ABA）。
  - **不结束请求的退出路径。** 这类路径必须归还令牌。`Context` 提供可复制的 `mark()`，记下帧数、代数号与临时量合计，以及 `restore(mark)`，像 `leave_frame` 一样截断帧表并从 `frames_total` 中减去被关闭的帧的代价，再恢复临时量合计。crate 内把 `Halt::Stop` 变成状态的 `settle`（R-E5）接收进入方法时的 mark 并恢复；只有 Err 一侧的请求失败可以不归还。`mark`、`restore` 随第一个在方法内持有令牌、又可能以 Stop 退出的方法交付，不晚于 0.3 的 X3 与 O-PRG。交付时加 1 个测试：方法内预留临时量后以 Stop 退出，同一请求随后的 `reserve` 不受影响。0.1 的契约写明这条不变式。
  - **与冻结 CTX-R06 的差别。** 被拒的帧代价不计费，冻结树是先计 1 单位再检查；帧数已达 `max_frames` 时，被拒的 `enter_frame` 不计费，冻结树的 `begin_call_frame` 与 `enter_command` 先计 1 单位再拒绝（`cas-project@f2d2fba26cbf09474e6df8e59650014ae58dec78:src/context.rs:436-455`）；帧代价之和存在 `frames_total` 中，冻结树每次核对都逐帧相加，靠 `max_call_depth.min(64)` 把帧数限在 64 以内；帧数的 `min(64)` 与命令嵌套的 `min(8)` 并入 `max_frames`；总量上限改为 `max_nodes` 与 `max_storage_bytes`；临时量用令牌，不用冻结树带证明的 Drop 守卫 `reserve_temporaries`。
  - **需求的分工。** 通用部分由 F01/T02 的契约写定。CTX-R06 中用户函数的帧语义随 0.3 的 O-PRG，届时按本条改写措辞。CTX-R05 并入通用帧，嵌套命令随 0.3 的 O-CLI、O-PRG。CTX-R01、R02、R04、R07、R08 带入 F01/T02。
- R-X8 有界输出：`charge_output(bytes)` 先核对 `max_output_bytes`（请求累计），再按每字节 1 个工作单位计费。调用方在全部计费成功后才写出字节，所以不产生部分输出。
- R-X9 子计算与 CAP-23 的后路：
  - **0.1 的做法。** 子计算按冻结树的做法拿同一个 `&mut Context` 依次计费：“需要共同预算的嵌套请求用同一个上下文”（`cas-project@f2d2fba26cbf09474e6df8e59650014ae58dec78:docs/domains/cross-cutting/context-budget/requirements.md:359-364`）。0.1 不提供 `allot`、归账与 `remaining_work()`。
  - **确定性。** 总工作量等于各段之和。只要段的顺序固定，结果就确定；但失败落在哪一段取决于顺序：原型中同一组段、同一额度，换一个顺序，失败的段就从 20 变成 30。
  - **0.1 保持的不变式。** 计费只依赖操作数（R-X4）；`Context` 没有共享的可变状态；`Clock` 与 `CancelProbe` 保留 `fork`（R-X6）；在子额度交付之前，不并行运行共用同一 Context 的子计算，核心也不建线程（guard 拒绝 `std::thread`）。
  - **0.7 的子额度。** 子额度随目标全集 0.7 Q1 的“采样的区段接口”交付（ADR-0024 决策 15 的首个消费者规则），加在 B 之上，不改字段：
    - 新增 `allot(work, nodes, bytes)` 与 `remaining_work()` 访问器（目标全集 0.7 Q1 要求）。`allot` 花 1 个单位，从剩余量中划出额度，额度只取自具名的请求参数或操作数，被拒时不计费。
    - 子 Context 复制父的 `Limits`，把 `max_work`、`max_nodes`、`max_storage_bytes` 设为额度，`max_frames` 设为父的 `max_frames` 减去父开着的帧数，`max_output_bytes` 设为 0；帧表从空开始，代数号接着父的计数；截止、时钟与取消共用。这样一个请求同时开着的帧数仍不超过 `max_frames`，嵌套额度也不叠加；父的 `Frame` 令牌不会与子的某一帧对上。
    - 子 Context 用尽额度时报 `LimitId::Parameter(额度参数名)`，作为请求失败传播（R-E4）。
    - 归账方法采用以下规则（论证）：计入 $\min(q, w + a)$，其中 $q$ 是额度， $w$ 是子上下文已计费的工作量， $a$ 是它未归账的孙额度，所以请求总量不超过 `max_work`；兄弟额度按任意顺序归账，结果相同；设了截止时，归账之后的下一次计费读钟。子上下文结束时仍保留的（节点，字节）作为临时量计入父上下文。
    - 候选 A 写定的四条约束照用：额度不取自 `remaining_work()` 或任何限额；用尽额度是请求失败；“某段未算完”由该段的方法以结果状态表示；Cancelled 与 DeadlineExceeded 一律传播。
    - 归账方法定名时避开 ④ 的 `settle`。在上下文模块中构造子 Context，是命令入口之外唯一构造 Context 的位置，交付时在 guard 中为它登记例外，不改写成 `Self { .. }` 来绕过检查。
  - **尚未验证的部分。** 以上 0.7 部分只是论证，没有在 B 原型中实现或测试，0.7 的承接任务要在 B 的帧表上做原型。如果负责人要在 0.1 交付子额度，须按决策 15 在 `architecture.md` 中登记例外，并写明理由。
- R-X10 不进 Context：settings 与 `settings_version` 是请求的输入；进度接收器是流式入口的单独参数（约定 13）。只有命令入口与 bin 构造 `Context`（kalyx guard 已检查）。按参数检查的 `check_parameter` 与按字段检查的 `check` 是 `&self` 方法，功能模块不写 `Context::` 开头的路径，否则 guard 会拒绝。`check` 对 Nodes 等价于 `check_storage(Storage::new(value, 0), LimitScope::Value)`，对 StorageBytes 等价于 `check_storage(Storage::new(0, value), LimitScope::Value)`，开着的帧与临时量一并计入，超限时 `scope` 为 `Value`；其余 7 个字段只比单个值，`scope` 为 None。这样经 `check` 核对的节点数与字节数同 R-E3 一致，单个值的规模仍是保留总量的特例。

| 任务行要点 | 选定下的落点 |
| --- | --- |
| 字段不超过 10 个，都有默认值 | 9 个字段，`Limits::new()` 与 `Default` 给出全部默认值，`with_*` 逐字段设定；编译期断言不超过 10（R-X1） |
| 一个字段只约束一种量；功能上限只由通用字段推导或作请求参数 | R-X1 的推导表；`max_nodes` 与 `max_storage_bytes` 是同一组保留部分的两种度量，各约束一种量（R-X2） |
| 写明是否设独立的元素数上限与输出字节上限 | R-X2：不设元素数上限；设 `max_output_bytes`；另设 `max_storage_bytes` |
| 不设隐藏上限 | 代码里没有对字段取 min；`min(64)`、`min(8)` 并入 `max_frames`；原型以 9、65、129、257、1000 与 $2^{40}$ 检验（F01/T02 D1） |
| 计费确定 | R-X4；子计算按固定顺序共用 Context（R-X9） |
| 时钟可注入，有取消探针 | R-X6；每次计费先轮询取消（R-X4） |
| 大额计费读钟，截止之后的超出量有上界 | R-X5： $\max(4032, L)$ 加一个原语 |
| 有界输出按字节计费 | R-X8 |
| 只保留通用的帧核算 | R-X7：帧数、各帧代价与临时量；用户函数的帧语义留给 O-PRG |
| settings 与进度接收器不进 Context | R-X10 |
| CAP-23 的确定性子预算留出后路 | R-X9 的不变式与 0.7 的子额度（未经原型） |

**原型。** 选定的原型是 `/Volumes/Repository/projects/calculator/artifacts/casxi-cas/scratch/kalyx-f01-t00/prototypes/context-b/`。它是候选 B 的独立 crate，从 `prototypes/context/` 复制而来（不含 `target/`），包名 `kalyx-context-b-prototype`，没有依赖包，lint 集同 kalyx，release 打开 overflow-checks。各文件的内容：
- `src/limits.rs`：9 个字段、默认值与字段数断言。
- `src/storage.rs`：`Storage`、`bit_length`、有理数、符号与运算符的公式，以及 `StorageCost` trait。
- `src/context.rs`：计费、读钟与输出同 A；帧表 `frames: Option<Box<Vec<Storage>>>`（`#[allow(clippy::box_collection)]` 带理由），各帧代价之和 `frames_total` 与临时量合计，存储核对与读出都是 O(1)，合计用 checked 加法；`check` 对 Nodes、StorageBytes 转到 `check_storage`（`Value`）；入口有 `enter_frame`、`set_frame_cost`、`leave_frame`、`reserve`、`release`、`check_storage`、`retained`、`frame_cost`，没有 `allot`、`settle` 与 `remaining_work`。
- `src/error.rs`：④ 的替身。
- `src/observer.rs`：时钟与探针；trait 中的 `fork` 保留，`Observer::fork` 去掉。

原型与本节规则有两处不同，由 F01/T02、F01/T04 按规则实现：
- 原型的 `Frame` 只记下标，没有代数号；规则 R-X7 加了代数号。
- 原型的 `Storage::operators(k)` 把运算符也计为节点，这与冻结编码的二叉形状一致；规则 R-X3 的节点分量按 R-T8 的树规模计，一个 $k$ 元节点只计 1 个，使 `max_nodes` 在项上只有一种计数。字节分量两者相同：原型的 `Toy` 按给定的二叉形状计字节，R-X3 的渲染规则决定项的二叉形状；`Toy` 的多项式例子按 `Arena::polynomial` 总写系数，那是多项式的公式，不是项的公式。

`tests/context.rs` 共 24 个测试，用脚本化的假时钟与计数探针，内容如下：
- 公式与字段：字节公式还原冻结的多项式成本；9 个字段与默认值；默认 `max_output_bytes` 不大于 `max_work`。
- 没有隐藏上限：帧数与深度取 9、65、129、257、1000，越过冻结树的 8、64、128、256；其余字段取 $2^{40}$；257 个开着的帧各记 $2^{30}$。经 `check` 核对 Nodes 与 StorageBytes 时与 `check_storage`（`Value`）的结果相同，`scope` 为 `Value`，并计入开着的帧与临时量（单值 3 通过、4 超限，因为帧与临时量已占 7）；其余 7 个字段 `scope` 为 None。
- 计费与确定性：计费恰为所计数额，失败不改工作量；两次运行的结果、工作量、读钟次数、探针轮询次数与保留量相同；额度不小于 w 时结果不变，w−1 时得 ResourceLimit；推导上限给字段名，请求参数给参数名。
- 取消：取消在下一个计费点被观测到，`charge`、零额 `charge`、`enter_frame`、`set_frame_cost`、`charge_output` 都得 Cancelled，状态不变、不读钟；`reserve` 不是计费点；子计算经共用的 Context 观测到取消。
- 读钟与截止：读钟时机固定，帧操作按 1 单位的计费参与读钟窗口（读钟之后交替做 63 次 `enter_frame` 与 `set_frame_cost` 不读钟，第 64 次读钟）；截止恰在一次读钟之后到达、之后只做 `enter_frame` 与 `leave_frame` 时，第 64 次帧操作得 DeadlineExceeded，超出量 64 不超过 `overrun_bound`；截止恰在大额计费读钟之后到达时，超出量等于 $L$（取 64、1000、50000），小额时为 4032；截止优先于耗尽。
- 输出：输出超限时没有部分输出。
- 帧与临时量：
  - 帧代价与临时量在节点与字节两种情形下字段相同，范围分别为 `Frame` 与 `Temporary`。
  - 被拒的帧代价不计费、不改帧表；帧数超限为 `Frames`，范围为 None。
  - 存储字节可在节点远未超限时单独触发，例如 $\mathrm{rational}(64, 64) = (1, 131)$ 对上限 100；节点也可单独触发；两者都超出时报 Nodes。
  - 帧与临时量合并核对，取冻结 reservation 测试的数值 $(3,5)+(2,7)+(4,11)$。
  - 重记代价是替换；离开外层帧会截断内层帧，保留总量随之减去被关闭的帧的代价，陈旧令牌计 1 单位、不写入；零额预留在保留量恰为上限时成功（“零额预留不做检查”是规格陈述，从 API 外部观测不到，不列为原型已测试的性质）。
  - 合计是精确的：两个上限都取 `u64::MAX` 时，先预留 $(2^{64}-2, 0)$，再预留 $(10, 0)$ 得 `Field(Nodes)`、范围 `Temporary`，帧代价与字节的溢出同样报超限；归还之后保留量仍正确。
- 子计算：按顺序共用父 Context 时，总工作量等于各段之和；没有子额度时失败的段随顺序变化：[30,10,20] 中 20 失败，[20,10,30] 中 30 失败，[30,20,10] 中 20 与 10 都失败，报出的都是 `Field(Work)`。

③ 只以 `context-b` 为原型。`prototypes/context/` 是选定之前为推荐的候选 A 做的评估记录，未改动，不作本 ADR 的依据；R-X9 中 0.7 的子额度与归账规则只是论证，由 0.7 的承接任务在 B 上做原型。

**测试结果。** 都经 `heavy.sh --short` 在原型目录内运行，`target/` 在 crate 内：
- `cargo test --offline --locked`（debug）24 passed；`cargo test --release --offline --locked`（overflow-checks 打开）24 passed；`cargo clippy --offline --locked --all-targets -- -D warnings` 与 `cargo fmt --check` 通过。
- 评审前的变异与负例在临时副本中做，副本已删除：
  - 给 `Frame` 加 `derive(Clone)`，`cargo check` 以 E0283 失败。
  - 把 `set_frame_cost` 的范围改成 `Temporary`，2 个测试失败。
  - 改回冻结树的轮询（大额计费后补满读钟额度，下一次计费不读钟），大额截止与读钟时机 2 个测试失败。
  - 帧代价合计不算临时量，4 个测试失败。
- 评审后的变异在原型目录内就地做，每次从备份还原，之后备份已删除：
  - M2：`enter_frame` 与 `set_frame_cost` 改为按零额读钟（每次都读钟），读钟时机与帧操作截止 2 个测试失败。
  - M3：两者只检查取消与已观测到的到期，从不花读钟额度、从不读钟，同样 2 个测试失败（只做帧操作的循环观测不到截止）。
  - M4：`check` 对 Nodes、StorageBytes 不转到 `check_storage`，`no_hidden_caps_on_scalar_fields` 失败。
  - M5：存储核对的和改回饱和加法，`retained_sums_are_exact_at_the_maximum_limits` 失败。
- 还原后 24 个全部通过（还原的文件与备份逐字节相同）。

| 可证明子集条目 | 结论 | 说明 |
| --- | --- | --- |
| R1、R2、R3 | 符合 | 核心没有函数项值与迭代器；闭包只在测试中 |
| R4 闭包作回调 | 核心符合，适配器需核实 | 时钟与探针用 `Box<dyn …>` 放在不透明的 `Observer` 中，需要 krepi 补“不透明类型中含 dyn”的资格用例，退路是 `Context<O>` 泛型；字节公式经 `StorageCost` trait，`Context` 只接收算好的 `Storage`，不调用回调 |
| R5 停止路径上的借用合并 | 符合（未经工具） | `set_frame_cost`（`context-b/src/context.rs:458`）先以共享借用读旧代价并核对，写入放在辅助函数 `write_frame_cost`（`:474`）中；`push_frame` 两个 match 分支都结束函数；用了 `if let … && …` 的 let-chain，没有资格用例 |
| R6 跨目标的枚举名 | 符合 | `LimitField`、`LimitId`、`LimitScope`、`ContextErrorKind`；`Storage` 是结构体 |
| R7 | 不适用 | 没有 Lean |
| 循环形状 | 符合 | 唯一的循环在 `without_frames`（`:442`）：`leave_frame` 截断时减去被关闭的帧的代价，函数内一个顶层循环，按下标遍历，循环内没有 `?` 与早退；存储核对不再逐帧相加。冻结树的 `frame_totals` 把逐帧求和的循环放在 `if let` 里，每次核对都执行 |
| 设计规则 1 先查后写 | 符合 | `enter_frame`（`:400`）与 `set_frame_cost` 依次读取、核对工作量与帧数或存储，最后才写入；被拒时不计费、不改帧表与 `frames_total`；`reserve` 先查后写；失败只改轮询状态 |
| 设计规则 2 运行时不分配 | 不符合（启动期容量与域配额的说法内核专用，不适用） | 帧表在第一帧时 `Box::new(Vec::new())`，`push` 可能扩容（`:417`）；`max_frames` 不设上限，帧表无法改为定长，按 `max_frames` 预分配又会按用户给的上限分配内存。这是 B 列出的缺点，记为已知偏离。context 核心是 0.2 的 A3 升级候选，所以按实质核对；① 的项本身是堆上的值，那里按内核专用处理 |
| 设计规则 3 扁平关系与单一根 | 部分符合（“内核根”与 (pool, slot, generation) 的写法内核专用，按实质核对） | `Context` 是唯一的可变根，令牌不含指针；原型的 `Frame` 只记下标，有 ABA，R-X7 加代数号后按实质符合 |
| 设计规则 4 每个入口的工作有界 | 符合 | charge 类入口、`check`、`check_storage`、`reserve`、`set_frame_cost`、`retained` 都是 O(1)；`leave_frame` 的循环次数不超过被关闭的帧数，每帧在进入时计过 1 单位（R-X7）；截止开销见 R-X5 |
| 设计规则 5 抽象信息落在具体字段 | 部分符合 | 帧代价逐帧落在帧表中，其和落在 `frames_total`，不变式写进契约；`Reserved` 记下自身代价；配对仍靠调用方的结构，代数号只能发现陈旧令牌 |
| 设计规则 6 编译期守卫 | 符合 | 字段数断言；`Frame`、`Reserved`、`Context` 的非 Clone 守卫，负例已验证（E0283） |
| 设计规则 7 不用改变形状的 cfg | 符合（改进） | 源码中没有 cfg，取代冻结树 `cas-project@f2d2fba26cbf09474e6df8e59650014ae58dec78:src/context.rs:384` 的测试钩子 |
| 设计规则 8 没有内部可变性 | 核心符合 | `AtomicBool` 只在适配器 `CancelFlag` 中 |
| 设计规则 9 unsafe 位点 | 符合 | `#![forbid(unsafe_code)]` |
| 外部声明 | 需核实 | `Vec::push`、`Vec::truncate`、`Box::new`、`Box<Vec>` 解引用为切片、`u64::leading_zeros`（`bit_length`）需要库模型或资格用例；A 的核心不涉及这些 |
| 枚举变体带 `&'static str` | 需核实 | 原型的 `LimitId::Parameter(&'static str)` 没有资格用例，④ 改用拥有所有权的字符串或参数名枚举 |

**随选定一并确认。** 下面前三项是随问题给出的确认点，负责人已确认，与 B 不矛盾，予以保留；第 (3) 项的含义有变化。其余各项是选 B 后新出现的，或原来是 A 的确认项、B 照用，负责人 2026-11-06 都按推荐确认：(4) 两项默认总量收紧；(5) 字节公式统一到编码口径；(8)(9) 用令牌加代数号；(6)(7)(10)(11)(12) 一并确认。
- **已确认，保留。**
  - (1) `max_output_bytes` 默认 65536，与 `max_input_bytes` 相同，不大于 `max_work` 的默认值。与 B 不矛盾。
  - (2) `max_exponent` 默认 4096，次数的默认上限因此从 256 放宽；R02 向量写的是显式限额，不受影响。与 B 不矛盾。
  - (3) 子额度推迟到 0.7，随“采样的区段接口”交付。这与 B 不矛盾，但含义变了：在 B 下 0.1 没有子额度，0.7 要在 B 之上新加（R-X9）；交付时的形状不再是“按 A 原型”：R-X9 只给出论证（含子 Context 的帧数上限与代数号），选定前对 A 的评估记录不作依据，B 上的形状要由 0.7 做原型。
- **选 B 后新出现、已确认。**
  - (4) 两项默认总量的收紧。`max_storage_bytes` 默认 262144：冻结树的单值上限与总量上限（1 MiB）合成一个总量字段，字节总量的默认值因此从 1 MiB 收紧到 262144。`max_nodes` 默认 8192：冻结树帧与临时量的检查比较的是 `max_environment_nodes`（65536），并入 `max_nodes` 后，帧与临时量的节点总量默认从 65536 收紧到 8192。
  - (5) 字节公式按 R-X3：有理数处处取 $(1, \lvert n \rvert+\lvert d \rvert+3)$，冻结树的另两套有理数公式与 `src/symbolic.rs` 的项公式不带入；项的字节分量等于冻结编码对规范二叉渲染所计的字节，渲染规则见 R-X3；项的节点分量按 R-T8 的树规模计，不按原型的二叉运算符计；多项式取 `Arena::polynomial`，由 0.1 的 F02/T00 冻结；其余值种类的公式由 R-X3 所列的任务冻结。
  - (6) `max_depth` 把语法深度与项深度当作同一种量（原 A 的确认项，B 照用）。
  - (7) 时钟与探针先走 `Box<dyn …>` 加资格用例这条路（原 A 的确认项，B 照用）。krepi 的资格用例清单冻结在 `krepi/0.1/V00/T00` 的开工记录中（112 项），0.1 期间只有 krepi 自己按新代码形状新增用例；kalyx 需要的“不透明类型中含 dyn”用例，按 [ADR-0023](0023-krepi-proof-gate.md) 第 5 节风险 10 的写法，经 OD-C01 的计划变更提前，不加进 krepi 现有的任务行（krepi 会话 2026-11-06 答复）。
  - (8) 临时量与帧用成对令牌，不搬冻结树带证明的 Drop 守卫 `reserve_temporaries`（原 A 的确认项）。选 B 的理由之一是搬运改动最小，这一项与那条理由相反，所以单独请负责人确认。
  - (9) `Frame` 令牌带代数号（R-X7）。另一个做法是契约规定严格 LIFO、令牌只记下标；那样省掉代数号，但陈旧令牌无法发现。
  - (10) 与冻结 CTX-R06 的差别（R-X7）：被拒的帧代价不计费；帧数已达 `max_frames` 时，被拒的 `enter_frame` 不计费，冻结树的 `begin_call_frame` 与 `enter_command` 先计 1 单位再拒绝；帧代价之和存在 `frames_total` 中，核对为 O(1)；`min(64)` 与 `min(8)` 并入 `max_frames`；可以给任意开着的帧记代价。
  - (11) `charge_output` 每字节计 1 个工作单位（原 A 的确认项，B 照用）。
  - (12) 接受设计规则 2 的偏离：context 核心在运行时分配帧表；context 在 0.2 升 A3 时，要为 `Vec` 与 `Box` 补库模型。这有前置成本：krepi 0.1 的 `models.json` 必须为空，门在交付模型差分之前拒绝非空的 `models.json`（ADR-0023 的 G-29、G-35 与 N-17）；启用库模型要先按 [触发检查](../governance/proof-development.md#触发检查) 第 5 行另立一个 S 级任务行，补上模型差分。所以 context 的 A3 升级依赖这一行，由 OD-C01 一并决定它的归属与时点（krepi 会话 2026-11-06 答复）。

### ④ 错误种类

**问题。** 错误与结果状态取什么形状，才能做到：地基种类加上以 `#[non_exhaustive]` 扩展的功能种类；请求失败（限额耗尽、取消、截止、非法输入）与数学状态（不收敛、未求值、方法不适用、不可判定、到达迭代上限）分开；ResourceLimit 携带两类结构化限额标识（`Limits` 字段或请求参数名）并附允许值与所需量或已用量；`Error::new` 不能构造 Cancelled、DeadlineExceeded 与 ResourceLimit；在 0.1 写定“共享结果类型”的规则而不写代码；冻结树的 25 种 `ErrorKind` 各有去处。

| 候选 | 做法 | 优点 | 缺点 |
| --- | --- | --- | --- |
| A 平铺 ErrorKind | 沿用单一 `Error` 与平铺的 `ErrorKind`，加入五种数学状态作为种类，`class()` 分类；`Error::new` 在运行时拒绝请求类种类，返回 `Option` | 搬运改动最小，`?` 一条路径传播全部非值结果 | 违反约定 2、7 与 F01/T01 D2 的“两个类型”；带数据的状态（包围区间、因子 $d$）放不进 Err；`Error::new` 只能运行时拒绝 |
| B Err 侧双类型 | `Result<T, Stop>`，`Stop` 为 `Failed(RequestError)` 或 `State(MathState)`，即把冻结树内部的 `Halt` 公开 | 形式上是两个类型，`?` 一并传播；`Error::new` 的限制可在类型层做到 | 状态仍走错误通道，`?` 会把“到达迭代上限”当失败抛出；带数据的状态仍要另立类型；冻结树刻意不提供 `Halt` 到 `Error` 的转换（`cas-project@f2d2fba26cbf09474e6df8e59650014ae58dec78:src/error.rs:204-205`） |
| C Error 加 Settled（推荐，负责人选定） | Err 一侧只放请求失败；数学状态经 `Settled<T>` 放在 Ok 一侧；请求类种类只由 `Context` 构造 | 满足任务行全部要求；`Error::new` 的限制在类型层成立，负例是 `compile_fail` 文档测试，不需要新包；延续冻结树已证明的划分（`cas-project@f2d2fba26cbf09474e6df8e59650014ae58dec78:verification/Casxi/Spec/ResultStates.lean:91-95`）；结构化标识取代自由文本资源名 | 嵌套的 `Fault(FaultKind::…)` 写起来更长；有状态的方法签名为 `Result<Settled<T>>`；0.1 的 R02 切片没有公开路径产生 MathState；`LimitField` 依赖 ③ 的字段表 |

**负责人选定 C（即推荐）。** 只有 C 同时满足任务行的五项要求。它延续冻结树 `Bounded`、`Halt`、`settle` 的边界规则，同时修正三处缺陷：`Error::new` 能伪造请求失败且与上下文的错误相等；资源名只在消息文本里，110 处测试断言消息原文；未判定先作为 `Indeterminate` 错误、再在边界转回状态。

**规则。**

- R-E1 失败类型：`Error` 字段私有，访问器为 `kind()`、`span()`、`message()`、`exceeded()`，种类为 ResourceLimit 时 `exceeded()` 恰为 Some。`ErrorKind` 为 `ResourceLimit`、`Cancelled`、`DeadlineExceeded`、`Fault(FaultKind)`，前三种没有公开构造路径。`FaultKind` 在 0.1 冻结 7 个地基种类：Syntax、UnknownSymbol、DivisionByZero、NonIntegerExponent、NotPolynomial、Unsupported、Internal。两个枚举都 `#[non_exhaustive]`；`class()` 给出 Context、Input、Internal 三类。`Error` 不派生 `PartialEq`、`Eq`、`Hash`（约定 14：派生相等只用于规范表示，而 `Error` 含消息文本）；`LimitExceeded` 是结构化数据，派生 `PartialEq`、`Eq`。测试只比较 `kind()`、`span()` 与 `exceeded()`；冻结树按种类、Span 与消息比较整个错误的断言（`cas-project@f2d2fba26cbf09474e6df8e59650014ae58dec78:src/error.rs:42-48`，`cas-project@f2d2fba26cbf09474e6df8e59650014ae58dec78:tests/core/errors.rs:121`、`:142`）不带入，F01/T01 在 PORTING.md 中记一行。
- R-E2 构造：`Error::new(kind: FaultKind, span, message)`，`Error::new(ErrorKind::Cancelled, ..)` 编译不过，负例写成带错误码的 rustdoc `compile_fail,E0308`（类型不匹配；F01/T01 按实际错误码填写），别的编译错误不能让它通过。
- R-E3 限额标识：`LimitExceeded { id, scope, allowed: u64, amount }`，`#[non_exhaustive]`、字段私有、无公开构造器。`id` 为 `LimitId::Field(LimitField)` 或 `LimitId::Parameter(参数名)`，`LimitField` 的 9 个变体与 ③ 的 9 个字段一一对应（Work、InputBytes、OutputBytes、Depth、Nodes、StorageBytes、IntegerBits、Exponent、Frames），推导出的上限写源字段，参数名为拥有所有权的字符串。`amount` 为 `Used`（检查失败时的累计量）、`Required`（精确所需量）或 `Bound`（越过允许值的可靠上界估计，超出 u64 时饱和并记为 Bound）。`scope: Option<LimitScope>` 在 0.1 就定下：`LimitScope` 标 `#[non_exhaustive]`，0.1 有 `Value`（构造或接纳一个值，经 ③ 的 `check_storage`，如项构造）、`Frame`（帧表中一帧的代价，经 `set_frame_cost`）与 `Temporary`（预留的临时量，经 `reserve`）三个值；`Nodes` 或 `StorageBytes` 超限时记下范围，其他字段为 None。冻结树的帧限额（`active function frames`）与临时量限额（`active function temporaries`）是同一组节点与字节总量在两个检查点上的检查（`cas-project@f2d2fba26cbf09474e6df8e59650014ae58dec78:src/context.rs:498-521`），不是帧数之分，所以在 kalyx 中按超出的度量标 `LimitId::Field(Nodes)` 或 `LimitId::Field(StorageBytes)`（两者都超出时报 Nodes），靠 `scope` 区分，满足 F01/T01 D3 的“可区分”；帧数上限（冻结树的 `function call depth`，`:451-455`）是另一个字段 `Frames`，`scope` 为 None。F02/T01 D2 的错误行格式给 scope 留一列，因为 `v0.1.0` 之后再加字段就是格式变更。
- R-E4 实现宽度：机器宽度一类的上限写成支配它的字段或参数，`allowed` 取实际生效的上界，宽度写进契约；没有字段或参数支配的上限不报 ResourceLimit，改报 `MathState::NotApplicable`（方法放弃）或 Internal（不可达的计数溢出）。因此 ResourceLimit 总能通过改一个具名的字段或参数解除。
- R-E5 数学状态：`MathState` 为 NotConverged、Unevaluated、NotApplicable、Undecided、IterationLimit，标 `#[non_exhaustive]`（约定 3 的登记例外只有 `ZeroTest`）；`Settled<T>` 为 `Value(T)` 或 `State(MathState)`，`#[non_exhaustive]`、`#[must_use]`，取代 `Bounded<T>`。crate 内的 `Halt` 改为 `Error(Error)` 或 `Stop(MathState, Cap)`，仍不提供到 `Error` 的转换，`settle` 在方法边界把 Stop 变成状态。同一计费点同时满足多个请求失败时按取消、截止、工作量的顺序报告；请求失败在 Err 一侧，类型上就优先于任何状态（NUM-R10）。
- R-E6 共享结果类型（写入 kalyx `docs/architecture.md`，0.1 不写代码）：Guarantee、Completeness、Evidence 在 crate 级各只定义一次，由首个使用者定义，Completeness 与 Evidence 在 0.2（RT-SHARED），Guarantee 在 0.3 随 X3；以后只扩展，不在域内另建同义类型，三者都 `#[non_exhaustive]`；Guarantee 的变体为 Exact、Certified、Estimated、Heuristic，Evidence 的最小变体为 Proved、Refuted、NumericEvidence、Unknown；组合不升级保证等级，数值证据不升级为 Proved 或 True，三值相等的 Unknown 不升级；证据字段要么实算，要么不设；每个公开状态至少有一个能触发它的测试；状态是值，不表示请求失败；状态带数据或有更细状态表时可设功能自有的状态枚举（如 X1 的 NotInDomain、X3 的 NumericStatus），须写明细化哪个 MathState 类别；变体名是兼容契约的一部分，不改不复用，X7 首次编码时分配固定代码。
- R-E7 命令入口（F02/T01 D5 的 Outcome 到 Job 映射）：Cancelled、DeadlineExceeded 按 krepi 会签的终态；ResourceLimit 与 Fault 为 failed；`Settled::State` 为 completed 并附状态。0.1 的函数调用语法、保留名 `pi`、`i`、`undefined`（R-T9）、未知操作与 settings 非默认值报 Unsupported，缺操作数报 Syntax。

| 冻结树种类 | 去向 | 首个产生者 |
| --- | --- | --- |
| ResourceLimit、Cancelled、DeadlineExceeded | `ErrorKind` 同名（请求类），ResourceLimit 附 `LimitExceeded` | 0.1 的 `Context` |
| Syntax、DivisionByZero、UnknownSymbol、NotPolynomial、NonIntegerExponent | `FaultKind` 同名（地基） | 0.1 的解析器、number、项核心、 $\mathbb{Q}[x]$ |
| UnsupportedSymbolic、UnsupportedValue | 并入 `FaultKind::Unsupported`；0.3 的 X5 可按需另设更细的功能种类 | 0.1 的解析器与命令入口 |
| NonConstantExponent | 并入 NonIntegerExponent，含义为“指数不是整数常量” | 0.1 的项核心 |
| ContradictoryAssumptions、InvalidBinding、VariableMismatch、OutsideDomain、InvalidInterval | 功能种类，同名追加 | 0.2：BC-TERMX、A0、X1、F0 与 D3 |
| StaleEnvironment、DimensionMismatch | 功能种类，同名追加 | 0.3：O-ENV、X5 数组 |
| InvalidMatrix、SingularMatrix | 功能种类，同名追加 | 0.4：G0a |
| FactorizationFailure、RootIsolationFailure | Internal（自检失败）；方法合法放弃时为 `MathState::NotApplicable` | 0.2：F2、F0 |
| InfiniteRoots | OutsideDomain；F0 若以 Completeness 表示“全体”则改为值 | 0.2：F0 |
| Indeterminate | `MathState::Undecided`，消除 NUM-R02 登记的偏差 | 0.3：X3 |
| IntegrationFailure | 精确原函数校验失败为 Internal，数值积分未达容差为 NotConverged | 0.5：C 域 |

**原型。** 不要求（任务行只给 ①、③ 原型）。冻结树的 `src/error.rs`、`tests/core/errors.rs`、`src/context.rs` 与 Lean 的 ResultStates 规格已足以比较各候选；类型层的 `Error::new` 负例与 error 核心 4 个函数的可证明子集实测留给 F01/T01（D3、D5）。设计期预检：`settle`、`ErrorKind::class` 与 `Error::new` 只用 match 与构造，符合 R1、R4；枚举名避开冻结 Lean 中多处重名的 `Kind`、`State`、`Outcome`，所以载体名取 `Settled`、限额类型都带 `Limit` 前缀（R6）；没有遍历与借用合并，R2、R3、R5 不适用。

**随选定一并确认（负责人已确认）。** (1) `ErrorKind` 用嵌套的 `Fault(FaultKind)`，不用平铺加可构造子集。(2) 0.1 带齐 MathState 的五个变体，由 crate 内 `settle` 的单元测试触发，公开产生者随 0.2、0.3 出现。(3) `Bounded` 改名 `Settled`，在 PORTING.md 记一行。(4) R-E4 下 FLD-R18 的素数用尽归 NotApplicable，COL-R10 的版本 u64 溢出归 Internal，措辞在承接组件的首个任务改写。(5) Completeness 与 Evidence 落在 0.2，按 ADR-0024 决策 4 与目标全集 RT-SHARED 行，取代 impl-reconcile 写的 0.4。(6) 上表的种类合并影响 0.2 全量向量的种类映射，映射确定，差异按类别接受。(7) 函数调用语法与保留名在 0.1 报 Unsupported 而不是 Syntax。(8) `LimitScope` 的三个值与“帧限额、临时量限额以范围区分”（R-E3）；③ 选 B 后范围同样作用于 `StorageBytes`，确认的内容不变。r02 的 4 条限额例的 `LimitField` 名与允许值由 F00/T01 D2 按 ③ 填入。

## 不堵后路核对

对照文档都在 `cas-project@f2d2fba26cbf09474e6df8e59650014ae58dec78:docs/domains/cross-cutting/` 下，各取 `requirements.md`：X1 为 `coefficient-fields/`，X2 为 `function-registry/`，X3 为 `numerical-evaluators/`，X5 为 `collections/`，X7 为 `stable-encoding/`。结论按选定的候选写（① A、② A、③ B、④ C），括号中注明其他候选的差别。

| 决定 | 对照 | 核对 | 结论 |
| --- | --- | --- | --- |
| ① | X1：FLD-R01–R04、R11–R13、R17 | 数叶、严格求值、计费序列、证书与 $K(t)$ 能否承接 | 不堵。数叶是 $\mathbb{Q}$ 的规范形；严格求值与 FLD-R02、R03 一致，先查指数再求值；构造器是遇第一次失败即停的计费序列；以后的系数以等级 1 的规范常量入项，非规范证书先规范化或走带 Context 的相等；负指数按条件约去只在转到 $K(t)$ 或 A0 的显式操作中，以后的孔洞负例（如 $\frac{x^2-1}{x-1}$ 在 $x = 1$ 处）不回改 0.1 的规范形（B、C 同样不堵，但每次转换带着存储） |
| ① | X2：FUN-R01、R02、R04–R06 | 调用节点能否承接按名查找、按位置的参数与导数、恒等式的项 | 不堵，对 0.2 有一条约束。头名对应按名查找，排序与注册表序号无关；参数有序不排序；FUN-R06 的项可一一映射；约束：调用规则只在调用构造器中或以调用头触发，产生的因子回到归并工作表，修正冻结树“取幂后不再归并”的缺陷（`cas-project@f2d2fba26cbf09474e6df8e59650014ae58dec78:src/symbolic/functions/builder/term_algebra.rs:174-183`）（B、C 无差别） |
| ① | X3：NUM-R02、R06、R07、R10 | 项的数值求值能否看到奇点并逐步计费 | 不堵。求值是后序显式栈遍历，每个节点计费；规范形保留 $x^{-1}$ 一类的负幂，求值器能给出 indeterminate_domain（B、C 可在存储内按索引记忆化，A 要按结构键建有序表，代价更高但不阻碍） |
| ① | X5：COL-R01、R02、R08、R09、R11、R12 | 项作为集合中的原子值 | 不堵（B、C 会堵）。相等与全序是结构比较，没有身份语义；树规模与逻辑字节缓存在节点里，COL-R08 的原子成本（节点，字节）O(1) 可得，先查后分配；共享子项每出现一次计一次，与 X7 码长口径一致。B、C 的项是存储索引，进入集合值或会话绑定时会被绑在存储的生命周期上 |
| ① | X7：ENC-R01、R02、R05–R07、R09、R11 | 规范码、唯一拼写与深值丢弃 | 不堵。规范形唯一、等级稳定、调用头按名编码，共享结构不进码；解码后经构造器重建再比较即 ENC-R05 的规范性检查；ENC-R06 要求丢弃深值不依赖原生递归，正是迭代 Drop；`max_nodes` 与 `max_storage_bytes` 可直接作接收限额，项的字节分量与编码的成本口径相同，节点分量按树规模计（R-X3，接收结果的变化见 ③ 的 X7 行）（C 的 id 依赖构造历史，不能参与编码） |
| ② | X1：FLD-R01–R20 | 0.2 的 X1 其余部分与 0.4 的 X1-EXT 能否按同一 trait 承载 | 不堵。R-C2 对应 FLD-R02、R03；`zero_test` 三值对应 FLD-R04；`same_parent` 对应 FLD-R05、R20，只在成对保存（父结构，元素）的层检查（R-C8）；`MultivariateRing<K>` 与以域为界的除法、GCD 对应 FLD-R06–R10；映射 trait 对应 FLD-R11；R-C1 对应 FLD-R12；结果状态子 trait 对应 FLD-R14、R15；`FractionField` 的界对应 FLD-R17；扩域与塔是新的父结构类型。专用尺寸上限在 ③ 下重新推导，FLD-R05、R12 的存储字节检查对应 `max_storage_bytes`（B 把 FLD-R05 的检查放到每次运算；C 每加一个域都改中心枚举） |
| ② | X2：FUN-R01–R07 | trait 是否把函数知识带进系数域 | 不堵。trait 只有环与域的运算、判零与父结构比较；特殊值与恒等式是项，不是系数元素；Taylor 系数与函数表达式求导用同一个 `Polynomial<K>` 与唯一的共享求导；函数表达式是映射的目标，不实现 `CoefficientRing`（各候选无实质差别） |
| ② | X3：NUM-R01、R02、R07、R10 | 数值内核能否与系数域衔接而不让区间实现环 trait | 不堵，带一条约束。区间运算不满足环公理，球不得实现 `CoefficientRing`，只作映射目标；0.3 的 X3 定义求值目标 trait 并对 `CoefficientRing` 作统括实现，保证求值只有一份；计费规则与 NUM-R10 一致（C 容易诱导把球加为枚举变体） |
| ② | X5：COL-R01、R08、R09、R11、R16 | 系数与多项式作为集合原子 | 不堵，类型擦除由 0.3 设计。原子的 Unknown 对应 `Undecided`，精确域不产生 Unknown；封闭 trait 可在 0.3 加必备的 `measure`；类型列只存一份父结构。X5-VM 混放不同 K 的类型擦除与 trait 对象能否提取，在 0.3 决定（B 在每个单元格重复父结构；C 的擦除免费，但要靠中心枚举） |
| ② | X7：ENC-R01、R02、R07、R08、R11 | 编码能否从 $\mathbb{Q}[X]$ 扩到其他系数域 | 不堵。编码先写父结构标签与定义数据，再写各元素的规范形；非规范的代数数证书属 ENC-R08 的可复验结果，不进数据值；编码 trait 随 X7 单独加（B 要先去重父结构；C 的标签表每加一个域都要变） |
| ③ | X1：FLD-R02、R03、R12 | 计费单调、尺寸检查、指数上限 | 不堵。计费不读限额，原型检验了计费恰为所计数额、失败不改工作量；`max_degree`、`max_terms`、`max_factor_cells` 等改为对 `max_exponent`、`max_nodes` 的推导，0.2 的 X1 重新绑定字段名；FLD-R05、R12 中与 `max_symbolic_bytes` 比较的存储字节检查直接对应 `max_storage_bytes`（范围 `Value`）；多项式的公式由 0.1 的 F02/T00 冻结，取 `Arena::polynomial`，0.1 起多项式就经 `check_storage` 同时受两个字段约束，0.2 X1 沿用，接纳结果不变；整数结果与数域元素的字节公式由 0.2 X1 的首个任务按 R-X3 冻结；冻结树的单值字节上限变为总量的特例，同一默认值下有帧或临时量时更早触发，是 0.2 X1 要登记的行为变化；FLD-R03 的两个字段原样保留（A 要由 0.2 X1 先定字节的去向；C 要把位数改成 limb、指数改成参数） |
| ③ | X2：FUN-R01、R02、R05 | 构建调用时的上限与取消语义 | 不堵。查找不需要 Context；FUN-R02 中次数受 `max_exponent`、数值根核受 `max_degree` 两个上限，在 B 中合为 `max_exponent`（A 同），是 0.2 的 X2 要登记的行为变化；取消语义同冻结树（C 的根次数要改成请求参数） |
| ③ | X3：NUM-R05–R10 | 级数上界、精度循环与轮询规则 | 不堵。NUM-R06 改用 `max_exponent`，NUM-R05 的级数上界是请求参数；`4096.min(max_nodes)` 去掉，大于 4096 的迭代上限如数采用；NUM-R10 继承收紧后的读钟规则（R-X5）；已计费的工作不退还，与“失败不退还”一致，0.7 的子额度归账也只退未用的额度（R-X9）（A 同；C 的级数上界同为请求参数） |
| ③ | X5：COL-R08–R14、R19 | （节点，字节）成本、先查后分配、帧与总量核对 | 不堵，直接对应。COL-R08 的（节点，字节）成本就是 `Storage`，两个分量分别受 `max_nodes` 与 `max_storage_bytes` 约束；字符串、列表、记录与会话绑定的公式由 0.3 X5 的首个任务按 COL-R08 冻结（R-X3），“容器的元素不多于节点”照旧成立；`check_storage` 不改状态，可作 COL-R14 的预测核对；帧表的逐帧代价与 `reserve` 完成帧与临时量的总量核对；两字段取 min 的规则消失，环境总量改为会话参数（A 的字节分量要等 0.2 X1 定去向；C 同 A，空位更多） |
| ③ | X7：ENC-R03、R04、R06、R07、R11 | 上下文不入码，接收限额取自 `Limits` | 不堵。Context 只有核算状态；接收限额改为 `max_integer_bits`、`max_exponent`、`max_nodes`、`max_storage_bytes`（取代 `max_symbolic_bytes`）、`max_input_bytes`、`max_depth`，ENC-R07 的成本与 X5 用同一组公式；项的节点分量由编码的二叉形状改为树规模，ENC-R07 对项的接收结果随之改变，由 0.3 X7 登记差异；无元素的矩阵维数只受 u64 约束，256×0 的例子照样往返；编码输出经 `charge_output` 计费（A 要等字节分量的去向定下才能写出字节一项的接收限额） |
| ④ | X1：FLD-R02、R11、R12、R14、R15、R18、R19 | 域错误、计费检查与域内结果状态 | 不堵，FLD-R18 的措辞在 0.4 X1-EXT 首个任务改写。DivisionByZero 是地基种类；“只有陈述的度量超限才报 ResourceLimit”对应 `LimitId::Field`，粗估对应 `Bound`；NotInDomain、Inexact、NonUnit 是带数据的域内状态，放在 Ok 一侧；素数用尽没有支配字段，按 R-E4 改为 NotApplicable（A、B 把这些状态放在 Err 一侧，与 FLD-R11、R14、R15 的“不是错误”冲突） |
| ④ | X2：FUN-R01、R02、R07 | 调用错误的种类与顺序、未求值的特殊值 | 不堵。参数个数不符报 Syntax，先于定义域；定义域外报 OutsideDomain（0.2 追加）；类别判定不了的情形可报 Unsupported 或由 A0 改为 Undecided，都在 ④ 之内；结构化标识能区分 `max_exponent` 与推导出的根次数上限；未求值的调用在项层是值，需要报告时对应 Unevaluated（各候选无实质差别） |
| ④ | X3：NUM-R02、R05、R07、R10、R14、R16 | 结果状态表、请求失败优先、迭代上限 | 不堵，并消除 NUM-R02 的偏差。NUM-R07 的状态表由 X3 自有的 NumericStatus 承载，写明细化的 MathState；它写明“资源、取消与截止总是错误”，正是 C 的划分；`maximum` 超限标识为参数名（A 保留 Indeterminate 错误；B 让 insufficient_precision 失去包围区间） |
| ④ | X5：COL-R01、R09–R14 | 集合不新增种类、三值相等、循环中请求失败不可捕获 | 不堵，COL-R10、COL-R12、COL-R13 的措辞在 0.3 首个任务改写。Truth 是值，Unknown 不升级；COL-R10 的三种 ResourceLimit 以字段区分；版本 u64 溢出没有支配字段，改为 Internal；请求失败的 `class()` 为 Context，用户程序不能捕获；未判定谓词经 `Halt` 作为 Undecided 状态传播（A 把 Unknown 一类放进 Err） |
| ④ | X7：ENC-R01、R07、R08、R11、R12 | 解码器的三种拒绝、接收限额与单调性 | 不堵。invalid 与 unverified 是 0.3 追加的功能种类，ResourceLimit 照旧；接收限额都是 `Limits` 字段，位数上限由 `max_integer_bits` 推导并记 `Bound`；单调性只针对种类陈述；R-E6 第 8 条为 MathState 与共享类型的编码留出位置（各候选无实质差别） |
| ③ | CAP-23（[能力清单](../product/capabilities.md)）；目标全集 0.7 的“采样的区段接口” | 额度能否确定地预分配给子计算并归账 | B 在 0.1 不能，后路不堵，有条件。0.1 的子计算按固定顺序共用父 Context，结果确定，但失败落在哪一段随顺序变化（原型：20 或 30），也没有子额度。后路靠 0.1 保持的不变式：计费只依赖操作数，`Context` 没有共享的可变状态，`Clock` 与 `CancelProbe` 保留 `fork`。条件是子额度交付之前，不并行运行共用同一 Context 的子计算；一旦并行，就要加锁，计费顺序随调度变化，那会堵住这条路。0.7 在 B 之上新增 `allot(work, nodes, bytes)`、`remaining_work()` 与归账方法，不改字段：子 Context 复制 `Limits`、把三项设为额度、`max_frames` 设为父的上限减去父开着的帧数、帧表从空开始、代数号接着父的计数，归账规则见 R-X9。这一部分只是论证，没有在 B 原型中实现，0.7 要在帧表上做原型（A 的形状在选定前的评估记录中实现过，不作依据；C 能，但份额依赖划分顺序，且随剩余额度变化） |
| ③ | 元素数与字节上限的取舍（0.1 增项） | 是否设独立的元素数上限、输出字节上限与存储字节上限 | 不设独立的元素数上限，由 `max_nodes` 约束，另设字段会让一种量受两个字段约束。设 `max_output_bytes`，按请求累计：输出字节确定，且无法从节点推出（一个 4096 位整数约 1234 个十进制字节）；默认 65536 不大于 `max_work` 的默认值，默认限额下这个字段先起作用。设存储字节上限 `max_storage_bytes`（B）：它是逻辑字节，按位数计，不是内存量，所以仍然确定；它与 `max_nodes` 度量同一组保留部分，哪个先触发取决于值种类的字节公式，因此公式冻结进契约（R-X3），两者都超出时报 Nodes；冻结树的单值字节上限与总量字节上限合为一个总量字段。代价是只剩 1 个空位，逻辑字节与“节点数乘位数”的推导有重叠（A 不设，留 2 个空位，由 0.2 X1 决定；C 只用节点） |

## 接口约定的落点

15 条接口约定写进 kalyx 的 `docs/conventions/public-api.md`（批 2，D1），每条附 1 个冻结树反例，本 ADR 不重复条文。四项决定与约定的关系：约定 1（上下文作最后一个参数）、4（`Limits` 的构造）、6（不设隐藏上限）、9（没有全局状态）、10（有界输出）、13（请求输入与进度）由 ③ 落实；约定 2（错误与结果状态分开）、7（迭代上限是结果状态）、12（不 panic）由 ④ 落实；约定 3（可扩展）由 ②、④ 落实，`ZeroTest` 是登记的例外；约定 8（确定性）、11（没有未受检的构造器）、14（规范表示与相等）、15（深度）由 ①、② 落实；约定 5（统一的 `parse` 签名）由 F01/T05 落实。`public-api.md` 中的规则以本 ADR 选定的形状为准，二者不一致时改约定的例句，不改决定。

## 下游引用

| 任务 | 引用 |
| --- | --- |
| `kalyx/0.1/F00/T01` | ③ 的 9 个字段名（D2 的 4 条限额例）；④ 的种类表（结果列） |
| `kalyx/0.1/F01/T01` | ④ 全部；③ 的 `LimitField`（9 个变体，含 `StorageBytes`）；R-E3 的 `LimitScope`（`Value`、`Frame`、`Temporary`） |
| `kalyx/0.1/F01/T02` | ③ 的 R-X1 至 R-X8 与 R-X10：`Limits` 共 9 个字段，字段数断言为不超过 10；帧表与 `frames_total`、`reserve`、`set_frame_cost`、`check_storage`、`check`（Nodes 与 StorageBytes 转到 `check_storage`）、`Storage` 与 `StorageCost`（不含各值种类的公式），合计用 checked 加法；R-X9 只取 0.1 的顺序共用与它要求保持的不变式；④ 的 R-E3、R-E5 |
| `kalyx/0.1/F01/T03` | ② 的 R-C1、R-C2、R-C6、R-C7 |
| `kalyx/0.1/F01/T04` | ① 全部；③ 的 `check_storage` 与 `max_depth`（R-T8），以及 R-X3 中项的字节公式（节点分量为树规模） |
| `kalyx/0.1/F01/T05` | ① 的项构造与 R-T9 保留名；③ 的三项上限：深度取 `max_depth`，语法节点数经 `check_storage`（`Value`）核对，输入字节取 `max_input_bytes`；④ 的 R-E7（函数调用语法与保留名报 Unsupported） |
| `kalyx/0.1/F02/T00` | ② 全部，含 R-C8 的 `PolynomialRing<Rationals>` 入口；次数上限取 `max_exponent`；多项式的成本公式（`Arena::polynomial`）写进 `contract.md`，项数上限经 `check_storage`（`Value`）核对，就是成本的节点分量（③ R-X1、R-X3） |
| `kalyx/0.1/F02/T01` | ③ 的 R-X2（请求累计的输出字节；`max_storage_bytes` 是 kalyx 检查点执行的逻辑量，不是 krepi 的内存配额，写进 D5 的字段表）、R-X8、R-X10；④ 的 R-E3（错误行的 scope 列）、R-E7 |
| `kalyx/0.1/F02/T03` | ④ 的 R-E3（按标识断言） |

## 不采纳的方案

- ① B 请求内 arena：项不是独立的值，0.3 的 X5、会话与 X7 要为存储做跨请求回收或拷出，拷出就是 A。C 哈希合并：继承 B 的生命周期问题，计费随 intern 历史变化，全序仍要结构比较。
- ② B 元素 trait：父结构在每个系数里重复，每次运算比较父结构，在禁止指针捷径后成为数域上的固定开销。C 闭合枚举：恢复冻结树的中心枚举，环与域只在运行期区分。
- ③ A 8 个通用字段（推荐，未采纳）：负责人选了 B。取舍如下。A 少一个字段、留 2 个空位，核心不分配，子额度的预分配与归账在选定前的评估记录中实现过。B 换来三点：（节点，字节）成本直接对应 COL-R08、ENC-R07 与 FLD-R05、FLD-R12，不必在 0.2 再定字节的去向；帧表逐帧记代价；搬运冻结树的帧与临时量改动最小。B 付出的代价是：两个存储上限约束同一组保留部分，各值种类的字节公式成为兼容契约；只剩 1 个空位；帧表在运行时分配，偏离设计规则 2；0.1 没有子额度，0.7 要在 B 上做子额度的原型。选定前为 A 做的 `prototypes/context/` 只是评估记录，不作依据。C 5 个字段：项构造的指数检查没有通用字段，帧数与深度混为一个字段，比例划分依赖顺序。
- ④ A 平铺 ErrorKind：数学状态进入错误通道，违反约定 2、7。B Err 侧双类型：状态仍走错误通道，`?` 会把状态当失败抛出，带数据的状态放不进去。

## 复核条件

- 0.2 的 ENG-FORMAL 核对 `Rc` 模型不通过：先改用已有模型的 `Arc`；仍不通过时重议 ①。
- krepi 的“不透明类型中含 dyn”资格用例不通过：③ 改用 `Context<O>` 泛型，规则不变。
- 0.3 的 X5-VM 用 trait 对象擦除 `Polynomial<K>` 不能提取：重议 ② 的值层接法，trait 形状不变。
- 某个功能需要的上限没有支配它的字段或参数：先用剩下的 1 个空位加字段；超过 10 个字段，或要改已有字段约束的量，重议 ③。
- 某个值种类的字节公式写不出只取决于值本身的形式，或已冻结的公式要改：在新 ADR 中定，向量差异按类别接受；若因此要放弃逻辑字节，重议 ③。
- context 在 0.2 升 A3 时，`Vec::push`、`Vec::truncate`、`Box::new` 与切片解引用的库模型或资格用例不可得，包括 krepi 的模型差分那一行（③ 确认项 (12)）在 OD-C01 中没有落点：重议 ③ 的帧表形状，字段与 R-X7 的可观测行为不变。
- 0.7 不能在 B 之上不改字段地实现确定的子额度，或者在此之前就需要并行运行共用 Context 的子计算：重议 ③。
- 与 krepi 的 ADR 编号冲突：合并前改号，内容不变。

复核结论写入新的 ADR，不追改本 ADR。

## 后果

- 代价：
  - 项在共享 DAG 上的遍历按树规模计费；`Polynomial` 与系数算法单态化。
  - 默认行为与冻结树不同：次数的默认上限从 256 放宽到 4096；字节总量的默认值从 1 MiB 收紧到 262144，帧与临时量的节点总量从 65536 收紧到 8192。
  - 有状态的方法签名为 `Result<Settled<T>>`。
  - 各值种类的字节公式成为兼容契约，由 R-X3 所列的任务逐个冻结。
  - `Limits` 只剩 1 个空位。
  - context 核心在运行时分配帧表，偏离设计规则 2，升 A3 时要补 `Vec` 与 `Box` 的库模型。
  - 0.1 没有子额度，0.7 要在 B 上做子额度的原型，在此之前不并行运行共用 Context 的子计算。
  - 0.2、0.3 要在承接组件的首个任务改写 CTX-R03、CTX-R06、FLD-R18、COL-R10、COL-R12、COL-R13 的措辞，并做 `Rc` 与 dyn 适配器的两项资格核对。
- 收益：
  - 一种项表示、一个系数 trait、9 个通用限额字段与一套错误划分。0.2 起的功能都在其上扩展，不改中心类型。
  - X1、X5、X7 的（节点，字节）成本从 0.1 起就有对应字段，帧与临时量的核对沿用冻结树的结构。
  - 没有隐藏上限，ResourceLimit 总能指出要改的字段或参数。
  - CAP-23 的后路由 0.1 保持的不变式留出，子额度在 0.7 加入，不改字段。
  - 四项形状在 `kalyx/0.1/F02/T01` 的契约草案发给 krepi 之前定下。
