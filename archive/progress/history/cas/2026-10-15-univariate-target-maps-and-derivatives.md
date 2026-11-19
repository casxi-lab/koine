# 2026-10-15 CAS 单变量算术的提取目标、系数映射与注册表的导数和级数（cas/0.5/V02/T01、cas/0.5/F01/T05、cas/0.5/F02/T02 第 3–4 步）

[块消元序与注册表的定义域和特殊值](2026-10-15-block-order-and-registry-items.md) 合并之后，按 [0.5 阶段计划](../../../plans/archive/cas-0.5.md#功能任务与验收依赖) 同时推进三项互不阻塞的任务：

- cas/0.5/V02/T01（私有域上下文接口及三份实现的提取），依赖 cas/0.5/V02/T00、cas/0.5/F01/T02 与 cas/0.5/V00/T01；
- cas/0.5/F01/T05（同态框架），依赖 cas/0.5/F01/T02；
- cas/0.5/F02/T02（逐项内容迁移）的第 3–4 步，接在第 1–2 步之后。

本记录是执行记录；代码、证明、测试与文档改动在 casxi-cas。

## 范围

三项任务从同一提交 `e3e00d2` 分别建立工作树并行实现。合并前依次变基到另一会话合并的 casxi-cas PR #41（cas/0.5/F00/T03，`52d4cb1`）之上，叠成一条分支，经一个 PR 合并：

| 内容 | 工作树与分支 | 叠放后的提交 |
| --- | --- | --- |
| 单变量算术的提取目标 | `worktrees/casxi-cas/verify-univariate`、`verify/univariate-arithmetic` | `335e8de` |
| 系数映射 | `worktrees/casxi-cas/coefficient-maps`、`feat/coefficient-maps` | `b8d0546` |
| 注册表的导数与级数 | `worktrees/casxi-cas/registry-calculus`、`refactor/registry-calculus` | `3c70ec7` |

- 合并：顶端分支 `refactor/registry-calculus` 经 [PR #42](https://github.com/erthoaers/casxi-cas/pull/42) 合并（`d4c8fc4`），由代理在检查通过后按用户授权自行合并。用户要求叠放的分支只合并一个 PR，所以只在顶端分支上跑完整检查。
- 本仓库：工作树 `worktrees/casxi-build/cas-foundation-groundwork`，分支 `docs/cas-foundation-wave-two`（自 `main@952af5c`），改动为本记录与状态页。
- 并行工作：另一会话合并了 cas/0.5/F00/T03，现在做 cas/0.5/V01（`src/context.rs` 的证明）。本次不改它占用的 `src/context.rs`、`verification/Casxi/Proofs/Context*.lean` 与 `verification/legacy.json`。
- 方式：每项任务由一个实现代理完成，再由一个独立审查代理反驳（含注入变异与自行重跑门），最后由实现代理修订；提交、变基、完整检查与合并由主会话执行。合并前清理了本会话代理留在系统盘 `/tmp` 下约 80 GiB 的临时副本，当时系统数据卷只剩 2.5 GiB。

## 单变量算术的提取目标（cas/0.5/V02/T01）

先补 `xtask` 的三处缺口：

- 翻译出的默认方法改按 `Trait::method` 取键，与清单一致；Lean 名称须以 `.{method}.default` 或其循环函数名结尾才按默认方法处理。
- 新增目标字段 `derived`：经 `Clone` 约束到达的派生实现方法（`Polynomial::clone`、`FieldPolynomial::clone`、`NumberField::clone`）登记在这里。运行时只接受派生 trait 的方法名，并报告不再到达的条目；`formal check` 要求同一文件中有对应的 `#[derive(..)]` 且没有同键的手写函数；同一键被多个 Rust 名称到达时报错。
- 公理声明的扫描接受名称写在 `axiom` 下一行的形式。第一次门运行因此误拒了 4 个 `BigInt` 外部声明。

清单扫描器另有一处修正：测试属性在其类型处结束，此前 `#[cfg(test)] struct` 之后的生产项会被当作测试代码。清单输出前后逐行相同。

然后登记 `univariate-arithmetic` 目标：

- 7 个提取根：共享算法模块，以及三个实例对 `CoefficientField` 与 `UnivariatePolynomials` 的实现。
- 25 个切断点按理由分组写在目标说明中：14 个是工具限制（各附诊断），两个 `degree` 方法含闭包，`Context` 的三个方法不在本目标证明，其余是为把提取停在接口而切断的多项式方法。
- 64 个外部项登记为 `unconstrained`。59 个函数列入 `proves`：全部共享算法、8 个默认方法与各实例中每个分支都有定理覆盖的钩子。84 个列入 `unclosed`，其中 `Field::add`、`sub`、`mul`、`inverse` 已由 prime-field 目标证明，但两个生成目标不能在同一 Lean 模块中导入，说明里写明了这一点。
- 6 个受信公理按审计结果登记：格式化器类型，以及 `Field::inverse`、`cells` 与三个 `begin_division` 中字符串字面量的 `decide +native` 前缀。

`verification/Casxi/Proofs/UnivariateArithmetic.lean`（约 1,500 行）登记了 124 个定理，分属 11 项义务。它们只陈述结构：

- 乘积、除法、求余、GCD、首一与数乘、Euclid 轮与求幂中钩子的调用次序；
- 错误与上下文失败的传播；
- 各实例调用了什么，例如素域元素运算等于 `Field::add` 等，素域零除数在任何计费之前报 `DivisionByZero`，数域先比较父结构再判零。

钩子、计费与库函数的结果都作为假设。目标说明与文档写明，这些定理还不说明任何结果在数学上正确；精化到 `Casxi.Spec.Polynomials` 属于 cas/0.5/V02/T02。

12 个变异全部在所列定理中被拒绝，覆盖：除法漏计费、记录与减法换序、只求余时建立商、乘积遍历停滞、GCD 不首一化、求幂在最后一轮平方、Bezout 右余因子交换、素域加法改为减法、素域不查零除数、只求余时记录商、有理数零除数的错误种类、数域先判零后比较父结构。审查在副本中另加 10 个变异，也全部被拒绝。

## 系数映射（cas/0.5/F01/T05）

新增 crate 私有的 `src/algebra/field/map.rs`：

- 映射对象 trait `CoefficientMap`，带关联的源类型、目标类型与“定义域之外”的原因类型；
- 结果状态 `MapResult<T, R>`，有 `Mapped` 与 `NotInDomain` 两种；全映射的原因类型是无值的 `Total`，`total()` 以空 `match` 取出结果，没有不可能发生的不变量错误；
- 逐系数映射：`map_entries` 用于切片、向量与矩阵，`map_terms` 用共享的项遍历写入目标多项式。二者都不构造错误、不计费。

每个映射对象都有生产用途：

- `IntegerResidues`：模约化 `reduce`，取代原来的迭代器链；
- `RationalCoefficients`：有理数多项式嵌入数域多项式（`FieldPolynomial::from_rational_polynomial`）；
- `Narrowing` 与 `RationalValues`：`AlgebraicMatrix::convert` 与 `to_rational` 的收窄，原因 `Outside { Nonreal, Irrational }` 定义在代数矩阵一侧。

侦查原方案是先映射再构造。实现发现那样会改变计费与报错的次序，因为 `from_fn` 把定义域检查与逐项存储核算交错进行。因此新增了接收映射结果的 `Entries` trait，`from_fn` 也改用它，存储核算只保留一份。

公开的收窄在边界上仍报 `OutsideDomain`，结果、错误、消息与计费不变。把它改为返回结果状态是公开接口的变化，要先写入 `docs/api-changes.md`，列为偏差。

证据：

- 迁移测试把每个被替换的函数体（逐字副本）与新代码在每个预算、调低限额、取消与过期上下文下对照，转换的扫描有 6,594 次比较，成功与失败都有。
- 性质测试覆盖以下几点：
  - 全映射满足同态律；
  - 部分映射恰好在定义域之外给出 `NotInDomain`，除上下文与限额失败外不报错；
  - 逐系数映射恰在每个系数都可映射时有定义；
  - 从有理数到复数的直接路径、经实数的路径和经数域的路径交换；
  - $\varphi(f(t)) = (\varphi f)(\varphi t)$。
- 新增资格用例 `coefficient-map` 及其 Lean 证明。审查在副本中注入 9 个变异，全部被检出。唯一存活的是等价变异：有理数映射中计费与常数构造对调，常数构造不计费也不会失败，所以观察不到差别。审查还指出 `MapResult` 与 `Total` 上的派生不在资格用例覆盖之内，修订时改为只在测试中派生。

## 注册表的导数与级数（cas/0.5/F02/T02 第 3–4 步）

`ITEMS` 表新增 6 个无数据枚举字段：导数公式、公式成立的区域、级数展开方式、奇点，以及正负无穷处的极限。`Builder::derivative` 的调用分支、`Jet::analytic` 与 `term_limit` 的调用分支改为读这些字段，构造次序不变：

- 只在实路径上成立的区域先检查实路径再构造公式；
- 对数与根先构造公式；
- 一次根的捷径在公式之前；
- `atan` 在无穷远处先构造 $\pi$ 再构造 $\pm 1/2$。

已证明的身份表与 `function-registry` 目标不变。极限中根的割线检查对任何次数都生效，包括原始的一次根，与原代码一致，列为偏差。

证据：

- 单元测试依规格的 `derivative_*` 与 `real_derivative_*` 手写每条记录的公式与区域，并在区域内对规格语义做差分核对；区域恰好是差商存在且一致的点集。展开方式、奇点与无穷远极限按契约的基线表手写。
- 迁移模块对照导数、级数与极限三处被替换的函数体，按每个预算或超过计费阈值时的抽样预算，在调低的限额（含整数位数与符号字节）、取消与过期上下文下比较；全预算扫描设为慢测试。
- 结果表固定 108 个求导、级数与极限请求在 `e3e00d2` 上测得的结果与计费；审查在另一副本中重放，逐条一致。
- 新的公开接口边界测试，结论都是手推的：
  - 每个函数在正负无穷处的极限；
  - 对数与根在分支点和割线处的行为；
  - 各展开方式给出的 Taylor 系数；
  - 29 个点上的导数是否成立。
- 审查注入 17 个变异：改变结果的都被检出；只改变计费的由迁移模块检出。审查指出“只在实路径成立”的规则在公开测试中没有被固定，修订时补上了精确的形式导数断言。审查还指出全预算慢测试在 debug 下约需 22 分钟，修订后阈值以上改为抽样，降到约 5–8 分钟。

## 结果

在顶端提交 `3c70ec7` 的干净工作树上，`cargo xtask check --slow` 九步通过，收据为 `artifacts/validation/20261016T000002Z`。门运行 `20261016T001714Z` 的状态为 `REQUIRED_TARGETS_VERIFIED`，三个目标均通过：

- prime-field：4 个变异被拒绝；
- function-registry：14 个变异被拒绝；
- univariate-arithmetic：12 个变异被拒绝。

`cargo xtask formal impact` 为 `NO_SCOPE_REDUCTION`。

## 决定与协调事项

- 依赖未结案：cas/0.5/V02/T01、cas/0.5/F01/T05 与 cas/0.5/F02/T02 记为 IN PROGRESS。cas/0.5/V02/T01 的提取与诊断已完成，验证结果记 PASS。
- cas/0.5/V02/T02 的方案由只读侦查给出：
  - 素域的精化放在 `univariate-arithmetic` 目标内，不另建 `coefficient-fields` 目标，因为两个生成目标不能一起导入。这偏离了 CAS-FIELD-001 列出的目标划分，需要记录。
  - 先证明素域的乘积、除法与求余精化到 $(\mathbb{Z}/p)[X]$，再登记 `monomial-orders` 目标。
  - `Vec`、`BTreeMap` 与 `Ratio`/`BigInt` 的库模型还要接入目标。
  - 有理数、数域与多元除法受遗留切断点阻塞。
- cas/0.5/F01/T03 的方案是新增 `ZeroTests` 子 trait 承载三值判零，不扩展 `CoefficientField`，以免改变已登记目标的提取。
- cas/0.5/F03/T01 已解除阻塞。侦查认为改写后的内核应与现有内核逐位相同、计费相同。按 CAS-NUM-001，实现评审之前须完成并记录规格版本 2 的语义审查，提案头仍写着版本 2 待语义审查。
- cas/0.5/F02/T02 第 5 步（数值分派）不与 cas/0.5/F03/T01 改同一文件，可以单独进行。
- 没有同步 Linear。
