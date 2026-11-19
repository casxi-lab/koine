# 2026-10-15 CAS 共享单变量接口、函数注册表迁移与注册表的证明目标（cas/0.5/F01/T02、cas/0.5/F02/T01、cas/0.5/V03/T01–T02）

用户要求推进 cas/0.5/F01–F03 与 cas/0.5/V02–V04。[上一份记录](2026-10-15-foundation-contracts.md) 交付了三份契约、性质测试工具与代码形状资格。按 [0.5 阶段计划](../../../plans/archive/cas-0.5.md#功能任务与验收依赖)，之后可以开始的实现任务有两项：

- cas/0.5/F01/T02（私有域上下文接口），依赖 cas/0.5/F01/T01 与 cas/0.5/V02/T00；
- cas/0.5/F02/T01（现有函数迁入注册表），依赖 cas/0.5/F02/T00 与 cas/0.5/V03/T00。

注册表合并后，cas/0.5/V03/T01（注册表的提取）随即可以开始，并完成了 cas/0.5/V03/T02 中不依赖记录内容的部分。cas/0.5/F03/T01 还依赖另一会话的 cas/0.5/F00/T03，后者尚未合并，本次不开始。本记录是执行记录；代码、证明、测试与文档改动在 casxi-cas。

## 范围

casxi-cas 的三个 PR 均由代理在检查通过后按用户授权自行合并：

| 内容 | 工作树与分支 | 提交 | PR 与合并提交 |
| --- | --- | --- | --- |
| 注册表迁移 | `worktrees/casxi-cas/function-registry`、`refactor/function-registry`（自 `main@548c4f7`） | `600d038` | [PR #35](https://github.com/erthoaers/casxi-cas/pull/35)，`28ed37c` |
| 注册表的证明目标 | `worktrees/casxi-cas/verify-function-registry`、`verify/function-registry`（自 `28ed37c`） | `be605a8` | [PR #36](https://github.com/erthoaers/casxi-cas/pull/36)，`0a3a116` |
| 共享单变量接口 | `worktrees/casxi-cas/field-interface`、`refactor/field-interface`（变基到 `cde5b75`） | `9020f30`、`3689db0`、`0ee6d98` | [PR #38](https://github.com/erthoaers/casxi-cas/pull/38)，`4fb5e0e` |

其余说明：

- 本仓库：工作树 `worktrees/casxi-build/cas-foundation-groundwork`，分支 `docs/cas-foundation-refactors`（变基到 `main@2c1ae12`），改动为本记录与状态页。
- 并行工作：另一会话的 `iteration-states`（cas/0.5/F00/T03）与 `verify-context`（cas/0.5/V01）仍在进行。该会话另合并了 casxi-cas PR #37 与本仓库 PR #31（GitHub 数学渲染限制的检查）。本次不改它占用的文件：`src/numerical/elementary.rs`、`src/error.rs`、`src/lib.rs`、`src/context.rs`、`src/symbolic/functions/numerical.rs`、数值功能文档、`docs/conventions/public-api.md`、`docs/api-changes.md` 与 `verification/legacy.json`。
- 方式：先由只读侦查代理在 `/tmp` 副本中用固定工具实际提取，确定写法；每项交付由实现代理完成，再由独立审查代理对照代码、契约与旧实现反驳（含注入变异与自行重跑），最后由实现代理修订。提交、完整检查与合并由主会话执行。

## 函数注册表（cas/0.5/F02/T01）

新增 `src/symbolic/functions/registry.rs`，严格采用资格回归认可的记录形状：

- 标识 `FunctionId` 共 11 个，顺序与 `Casxi.Spec.Functions` 的键一致（`sqrt` 与 `rootn` 分开）；参数角色 `ArgumentRole` 为操作数与次数两种。
- 记录 `FunctionRecord` 是 `Copy` 结构：标识、零填充的 8 字节名称与长度、元数、两个参数角色；静态数组 `RECORDS` 每个注册名一条。
- `lookup(name: &[u8])` 以下标循环逐字节比较查找，不计费、不读上下文；`record(id)` 返回副本。模块里没有函数指针、`&'static str`、字符串字面量 `match`、迭代器适配器与 `as` 转换。

解析器在原来的位置调用 `registry::lookup(name.as_bytes())`，未注册名仍在解析参数之前报 `unknown function`，错误位置不变；有次数参数的记录按 `roles` 读取逗号与自然数。调用的显示从记录读名称，`Root(2)` 仍显示为 `sqrt`。私有的调用节点 `Kind::Call(Function, Term)` 不变，节点与记录之间由 `Function::id`、`Function::head` 两个穷举 `match` 互转。

证据：

- 单元测试把记录与手写的规格键逐条对照，检查以下几点：
  - 名称唯一且按零填充；
  - 查找对每个注册名返回其标识；
  - 对 52 个未注册名（空串、前缀、大小写变体、未实现的函数名等）以及特殊形式和保留字返回空；
  - 查找不计费。
- 标为迁移证据的测试模块把注册表与被替换的名称匹配和显示分支的副本对照，并以 25 个来源固定旧代码的 `work_used` 与结果（在 `548c4f7` 上测得）；审查指出最初的迁移证据不含计费，修订时补上。
- `tests/symbolic/functions.rs` 的边界测试以手推的预期值固定调用的显示与报错。
- 实现代理另在仓库外对 2,623 个来源（43 个名称乘 28 种调用形式，另加嵌套与次数组合）比较新旧两份代码，比较项包括显示、定义域、错误种类与消息、位置、`work_used` 以及预算减一时的结果。结果逐字节一致：305 个成功、2,318 个错误。

在 `600d038` 的干净工作树上 `cargo xtask check` 九步通过（收据 `artifacts/validation/20261015T154446Z`），门运行 `20261015T154544Z` 为 `REQUIRED_TARGETS_VERIFIED`。

## 注册表的证明目标（cas/0.5/V03/T01 与 cas/0.5/V03/T02 的一部分）

侦查代理在副本中发现，合并后的注册表不需改动就能提取，并且可以直接写成目标。PR #36 登记了 `function-registry` 目标：

- 提取根是 `lookup`、`record` 与 `Function::id`、`Function::head` 四个函数，而不是整个模块。以模块为根会把派生的 `Clone` 实现也提取为本地函数，而清单里没有它们的键。
- 没有外部项、库模型与受信公理，`unclosed` 与 `unconstrained` 为空；已证明的生产函数由 4 个增至 9 个。
- 名称以 UTF-8 字节与规格的 `String` 键对应，桥接用 Lean 核心的 `String.toByteArray_inj`。

`verification/Casxi/Proofs/FunctionRegistry.lean` 登记了 20 个定理，都陈述提取得到的 `RECORDS` 常量，没有手抄的 Lean 表：

- 表的顺序、名称、长度与元数和规格的键一致，长度不超过 8 字节容量；
- `lookup` 对任意字节串都是全函数，在 UTF-8 名称上精化规格的 `lookup`，对非法 UTF-8 也有精确刻画；逐字节比较的循环已证明；
- 记录的元数恰好给出规格中 `call` 的语法错误；
- `Function::head` 保留 `rootn` 的次数，`sqrt` 是次数为 2 的 `rootn` 调用头；
- 参数角色与名称后的零填充只作为约定固定，规格没有它们的命题形式。

目标带 14 个变异，每个都在所列定理中被拒绝。独立审查另加 6 个变异重跑门，其中一个存活：`Function::head` 截断 `rootn` 次数时只因证明脚本偶然失败而被拒绝。修订后新增 `head_root` 定理与对应变异，又补上 `names_padded`，并把 `named_loop_eq` 列入登记。

`Function::id` 中对 `Root(2)` 的字面量匹配原本不在代码形状表中，为此新增资格用例 `literal-variant-match`。在 `be605a8` 的干净工作树上 `cargo xtask check` 九步通过（收据 `artifacts/validation/20261015T174600Z`），门运行 `20261015T175038Z` 为 `REQUIRED_TARGETS_VERIFIED`，两个目标都通过，只依赖标准公理。

未覆盖的部分：解析器的参数个数与次数字面量、词法分析、显示文本、错误位置、计费、调用的求值，以及六项内容。六项内容尚不是注册表数据，cas/0.5/V03/T02 的事实证明要等 cas/0.5/F02/T02 把它们迁入记录。CAS-FUNC-001 要求的其余 4 个变异负例同样要等到那时，例如把 `log 0` 登记为 0。规格没有命题形式的事实不进入已验证集合，例如割线上取上方极限的值、级数与渐近展开、连接规则。原记录认为 cas/0.5/V03/T01 需要 `str::as_bytes` 的库模型，实际只有 cas/0.5/V03/T03 提取解析器时才需要。

## 共享单变量接口（cas/0.5/F01/T02）

### 接口

PR #38 的第一个提交新增 crate 私有的 `src/algebra/field.rs` 与 `src/algebra/field/univariate.rs`：

- 两个 trait：
  - `CoefficientField` 带关联元素类型与元素运算（零、一、加、减、乘、求逆，除法有默认实现）；
  - `UnivariatePolynomials` 以 `where Self: CoefficientField` 约束，提供多项式访问与实现者钩子。
- 一份共享代码实现乘积、带余除法与只求余数、首一化与数乘、Euclid GCD、带一个或两个余因子的扩展 GCD、二分求幂。共享代码不构造错误、不计费，全部检查、计费与报错都由实现者钩子在被替换代码原来的位置给出；有理数做除法而另两个域乘以逆元，这一差别由“除数形式”钩子吸收。
- 三个实例各在本域的子模块中：
  - 有理数 `RationalPolynomials`；
  - 数域 `NumberFieldPolynomials`；
  - 素域直接为 `finite::Field` 实现，并委托已证明的 `Field::add`、`sub`、`mul`、`inverse`。这四个函数与 prime-field 目标的四个变异模式都保持原文。
- 经共享代码运行的现有方法，调用处无改动，`Field::remainder_in_place` 由共享求余取代后删除：
  - 有理数 `Polynomial`：乘、幂、除、GCD、首一、缩放与扩展 GCD；
  - 数域 `FieldPolynomial`：乘、数乘、幂、带余除法、首一与 GCD；
  - 素域：首一、数乘、乘、除、求余、GCD 与 `inverse_mod`。

唯一的行为变化是契约规定的那一项：素域多项式除以零多项式改报 `DivisionByZero`，消息 `zero finite-field divisor`，仍在任何计费之前检查；公开操作到达不了这条分支，不进 API 变更。

证据：

- 迁移测试把每个被替换的函数体与新代码对照。被替换的函数体从基线提交机械提取，改名为 `reference_` 前缀的逐字副本。对照覆盖从 0 到实测计费加一的每个预算、调低的各项限额、预先取消与已过截止时间的上下文，要求完整的 `Result` 与 `work_used` 相同、输入不变。
- 审查用变异检验迁移测试：
  - 数域 Euclid 步漏计费、有理数零多项式首一漏计费、素域零除数检查挪到计费之后，都被检出；
  - 把数域数乘的结果建在视图的域上时，测试没有失败。这暴露出比较只看域的数据、不看结果携带的域句柄，而句柄经 `NumberField::compatible` 的 `Arc::ptr_eq` 快路径影响后续计费。修订后每个数域比较都同时核对结果句柄，该变异被检出。
- 性质测试框架在三个真实接口实例上重跑（有理数 6 个、数域 6 个、素域 8 个测试），覆盖了此前适配器没有走到的单余因子扩展 GCD 分支。
- 两处与契约规则不一致的实现写入契约的“当前偏差”表并说明为何保留：实现者视图不带变量；数域的移位减法分两步。

### 性能

合并前在 `benches/factorization.rs` 上做了新旧交替运行，结果是计费逐项相同，但耗时几何平均慢约 14%（单项慢 6%–32%）。第二个提交 `3689db0` 由一个剖析与优化代理处理，并经独立审查与修订。剖析的方法有逐操作探针、分配计数、退休指令数与反汇编，找到的开销如下：

- 素域包装函数复制两个操作数；
- 每次乘积与数乘都为全部项建快照，有理数与数域还会克隆每个系数；
- 素域只求余数时仍建立随后丢弃的商；
- 有理数数乘重建系数映射；
- 每步钩子未内联。

改法如下：

- 接口改为借出首项与下一项（`leading_term`、`term_after`），按值接收商系数；
- 素域只求余数时只预留商的长度而不建立它；
- 自有的有理数多项式原地数乘；
- 每步小函数加 `#[inline]`；
- 部分素域包装函数改收 `&Poly`。

结果和计费不变，与基线 `main` 的比较如下（交替运行，至少 21 轮）：

| 基准 | 耗时比 | 退休指令数 |
| --- | --- | --- |
| 因式分解 | 1.008–1.013 | +0.8%–1.0% |
| 有理函数 | 约 1.013 | 约 0% |
| 实根 | 在噪声内 | +0.8% |

第一个提交单独时，因式分解的退休指令数是 +15.7%。

### 可提取性

侦查与审查用固定的 Charon/Aeneas 在副本中实际提取共享算法与三个实例，又发现以下几处不能翻译：

- 循环前持有带析构的值、循环中有两个以上 `?`，会报“循环内提前返回”。`div_rem` 与 `extended_gcd` 原来如此，第二个提交已拆为无此情形的辅助函数。
- 实现在自身上调用本 trait 中保留的默认方法，生成的 Lean 不能类型检查（常量未定义）。素域与数域实例原来如此。
- 函数接收指向带生命周期参数类型的共享引用时，不能含有控制流汇合（任何循环，或分支之后还有代码的 `match`/`if`），否则 Aeneas 内部错误。数域视图的循环与项查找原来如此。
- 闭包会生成清单里没有键的本地函数。

第三个提交 `0ee6d98` 改为直接调用默认方法所调用的元素运算，并把数域视图的循环与项查找移到不接收视图的自由函数中，编译出的机器码与第二个提交逐行相同。之后以 7 个根、按契约列出的 25 个遗留函数切断时：

- Charon 与 Aeneas 无诊断，`lake build --wfail` 无错误、无警告；
- 得到 149 个透明本地函数、52 个外部函数与 12 个外部类型，没有闭包；
- 只为类型检查，切断 14 个即可；但正式登记目标时还须切断两个 `degree` 方法，它们含闭包。

两个提交共新增 13 个资格用例，各自记录失败写法与修正写法：

- `owned-before-loop`、`owned-then-helper`；
- `term-walk`、`map-term-walk`、`carried-term-walk`；
- `default-self-call`、`default-direct-call`；
- `view-map-loop`、`view-map-range`、`view-index-loop`、`view-value-join`、`view-borrowed-helper`、`view-map-helper`。

代码形状表、契约的 Extraction 一节与模块文档随之更新。

### 结果

- 在 `0ee6d98` 的干净工作树上 `cargo xtask check --slow` 九步通过（收据 `artifacts/validation/20261015T202808Z`）。门运行 `20261015T203121Z` 为 `REQUIRED_TARGETS_VERIFIED`，资格回归 69 例 QUALIFIED。工作区测试 983 个通过，另 8 个忽略。
- `cargo xtask formal impact --base cde5b75` 为 `NO_SCOPE_REDUCTION`：110 个新增函数与 23 个改动的遗留函数都未验证，删除 1 个遗留函数（`Field::remainder_in_place`），没有已证明的函数被改动。

## 决定与协调事项

- 依赖未结案：cas/0.5/V02/T00、cas/0.5/V03/T00 因 cas/0.5/V00/T04 未结案仍为 IN PROGRESS，因此 cas/0.5/F01/T02、cas/0.5/F02/T01 与 cas/0.5/V03/T01 记为 IN PROGRESS / PASS。cas/0.5/V03/T02 只完成了身份部分，记为 IN PROGRESS / QUALIFIED。
- 留给 cas/0.5/V02/T01 的工作：
  - `xtask` 的两处登记缺口：默认方法的键名与清单不一致，提取到的派生 `Clone` 实现没有清单键；
  - 登记 `univariate-arithmetic` 目标及其切断表；
  - 补上外部项的库模型：`BTreeMap` 的 `first_key_value`、`range`、迭代与 `entry`，以及 `Ratio`、`BigInt`；
  - 处理跨目标导入的限制：两个生成目标不能在同一 Lean 模块中导入，因此 prime-field 的证明须并入新目标或另行复制；
  - 切断表背后的遗留函数各自有不能翻译的写法，结论限于这些切断点。
- `verification/legacy.json` 由另一会话占用，本次未改：清单仍列出已删除的 `finite.rs#Field::remainder_in_place`（`formal check` 记为“遗留函数不再存在”的提示，不是失败），新增函数也未登记。
- `formal impact` 会把改动过的测试专用文件（`src/test_support.rs`、各 `field_properties` 模块）在基线中的函数列为删除，因为它扫描基线文本时不区分 `#[cfg(test)]` 模块；这些不是生产范围的变化，可在之后修正扫描器。
- 未收敛、留待后续任务的部分：
  - 导数与求值仍按域分别实现；
  - `finite::Field::power_mod` 按模多项式求幂，保留自己的循环；
  - 接口的元素运算还没有判零、取负与整数像 $n \cdot 1$。
- debug 下库单元测试由约 8 秒增至约 28 秒，主要是迁移测试的全预算扫描；最慢的数域 GCD 全对比较已设为慢测试。
- 没有同步 Linear。
