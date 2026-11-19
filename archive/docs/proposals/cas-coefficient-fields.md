# CAS-FIELD-001：系数域、单项式序与同态的规格

- 提案 ID / 当前版本：`CAS-FIELD-001` / 4；修改语义时递增版本，并在“版本 N 的差异”中描述。迁移到 casxi-cas 不是新版本。差异与理由见 [版本 4 的差异](#版本-4-的差异)、[版本 3 的差异](#版本-3-的差异) 与 [版本 2 的差异](#版本-2-的差异)，迁移中改写契约文字与放置内容的决定见 [迁移中的决定](#迁移中的决定)。
- casxi-cas 位置（唯一来源）：`docs/domains/cross-cutting/coefficient-fields/` 的 `requirements.md`、`specification.md`、`proof.md` 与 `contract.md`；Lean 规格 `Casxi.Spec.Fields`、`Casxi.Spec.Monomials`、`Casxi.Spec.Polynomials`、`Casxi.Spec.AlgebraicNumbers`、`Casxi.Spec.IntegerRings`、`Casxi.Spec.FiniteFields`、`Casxi.Spec.FieldExtensions` 与 `Casxi.Spec.DifferentialTowers`；域索引 `docs/domains/cross-cutting/README.md`。
- 功能 / CAP：`cas.core.exact-arithmetic`、`cas.algebra.polynomials`、`cas.algebra.rational-functions`、`cas.algebra.number-fields`、`cas.algebra.multivariate`、`cas.algebra.real-algebraic`、`cas.algebra.complex-algebraic`、`cas.algebra.factorization`（机器字素域）与 `cas.linear-algebra.matrix-domains`（映射对象 `Narrowing`、`RationalValues`），版本 4 另有 `cas.algebra.integers`（整数与剩余类环）；不单独对应 CAP。
- 功能任务 / 证明任务：cas/0.5/F01/T00–T09；cas/0.5/V02/T00–T05（[0.5 阶段计划](../../plans/archive/cas-0.5.md#cas05f01-系数域抽象) 的 cas/0.5/F01 与 [cas/0.5/V02](../../plans/archive/cas-0.5.md#cas05v02-系数域与同态)）。私有域接口、消元骨架、多元环基础、同态框架、分式域与公共扩域、新系数域矩阵与整数矩阵、微分域塔的实现属于 cas/0.5/F01；版本 1–3 的提取与精化属于 cas/0.5/V02/T01–T02，代数数的提取与精化属于 cas/0.5/V02/T05；版本 4 由 cas/0.5/V02/T04 写出，经独立规格审查后是 cas/0.5/F01/T06–T08 与 cas/0.5/V02/T03 的验收依赖，它的义务由实现任务精化（整数 cas/0.5/F01/T07，分式域与公共扩域 cas/0.5/F01/T06，微分域塔 cas/0.5/F01/T08），组合义务与准入登记属于 cas/0.5/V02/T03。任务状态只维护在 [0.5 阶段状态](../../progress/archive/cas-0.5.md)。
- 提案工作状态：IN PROGRESS（版本 4 已接受：首轮独立规格审查不接受，其后六次复核，第六次复核的需求与 Lean 严格性两种视角都接受，没有阻塞项与应改项，见 [版本 4 的审查](#版本-4-的审查)；随第二列车经 casxi-cas [PR #68](https://github.com/erthoaers/casxi-cas/pull/68) 合并（`9e4f430`），见 [第二列车](#第二列车)；版本 3 经 [PR #60](https://github.com/erthoaers/casxi-cas/pull/60) 合并（`bac5410`），见 [版本 3 的审查](#版本-3-的审查)；版本 2 经 [PR #53](https://github.com/erthoaers/casxi-cas/pull/53) 合并（`882e1c9`），见 [再审与复核](#再审与复核) 与 [版本 2 的修订记录](../../progress/history/cas/2026-10-18-field-spec-v2-revision.md)；版本 4 留给后续版本的各项见 [待处理事项](#待处理事项)）。
- 迁移说明：版本 1–4 的需求、规格设计与证明方案全文，见本文件在 casxi-build 提交 `0581d0f` 的版本（`git show 0581d0f:docs/proposals/cas-coefficient-fields.md`，为版本 4 的全文；版本 1–3 的最后全文分别在提交 `6ac719c`、`566c568` 与 `218b56d`；版本 4 合并时的契约原文见 casxi-cas `9e4f430` 的 `docs/conventions/coefficient-fields.md`，迁移前的最后文本在 `bc5e9de`）；契约、需求与规格设计自 casxi-cas 合并提交 `26b9eb2`（[PR #75](https://github.com/erthoaers/casxi-cas/pull/75)）起、证明路径自 casxi-cas 合并提交 `e7ffc72`（[PR #77](https://github.com/erthoaers/casxi-cas/pull/77)）起只在 casxi-cas 维护。
- 流程依据：[CAS 证明驱动开发规范](../governance/cas-proof-development.md) 与 [CAS 形式化验证契约](../../../docs/architecture/cas-formal-verification.md)；证明工程与固定工具见 casxi-cas 的 `docs/formal-verification.md`。需求依据中留在本仓库的是 [0.5 阶段计划](../../plans/archive/cas-0.5.md#cas05f01-系数域抽象) 对 cas/0.5/F01 的要求与 [ADR-0010](../../../docs/decisions/0010-cas-foundations-and-formal-verification.md)；剩余类环与有限扩域的后续范围见 [目标范围](../../plans/archive/cas-target-scope.md#f-代数结构与数论) F 域的 F1 与 F2。

## 需求索引

需求在 casxi-cas 的 `docs/domains/cross-cutting/coefficient-fields/requirements.md` 中定义，编号不重排、不复用；本节只做索引。可观察行为、例子、入口与运行验证见该文件，Lean 对应见 `specification.md` 的同名小节，证明路径见 `proof.md`，每个需求由哪些目标与义务证明见 `requirements.md` 各需求的 Proof path。FLD-R01–R13 的 Lean 陈述由 cas/0.5/V02/T00 写出（FLD-R13 自版本 2 起；版本 3 只改 FLD-R08 的素域部分，是 cas/0.5/V02/T02 的规格前提），契约最初由 cas/0.5/F01/T00 写出；FLD-R14–R20 的需求、契约与 Lean 陈述由 cas/0.5/V02/T04 写出（版本 4）。下表列出实现与证明的承担任务，各目标、义务与变异见 [证明目标映射](#证明目标映射)。功能联合验收为 cas/0.5/F01/T09。

| 需求 ID | casxi-cas 位置 | 功能任务 | 证明任务 / 目标 |
| --- | --- | --- | --- |
| FLD-R01 | `docs/domains/cross-cutting/coefficient-fields/requirements.md#fld-r01` | 三份单变量实现与多元环的存储表示是现有代码；契约为 cas/0.5/F01/T00，对照独立模型的规范形测试为 cas/0.5/F01/T01 | cas/0.5/V00 / `prime-field`（义务 `add`、`sub`、`mul`）；cas/0.5/V02/T01–T02 / `univariate-arithmetic`、`multivariate-division`、`monomial-orders`；存储条目的不变式是 cas/0.5/V02/T02 精化的表示不变式 |
| FLD-R02 | `docs/domains/cross-cutting/coefficient-fields/requirements.md#fld-r02` | cas/0.5/F01/T02（共享接口；素域零除数改报 `DivisionByZero`） | cas/0.5/V00 与 cas/0.5/V02/T01–T02 / `prime-field`、`univariate-arithmetic`；代数数为 cas/0.5/V02/T05 / `algebraic-numbers` |
| FLD-R03 | `docs/domains/cross-cutting/coefficient-fields/requirements.md#fld-r03` | 有理数与实代数数的幂是现有代码 | cas/0.5/V02/T02 / `univariate-arithmetic`；代数数为 cas/0.5/V02/T05 / `algebraic-numbers` |
| FLD-R04 | `docs/domains/cross-cutting/coefficient-fields/requirements.md#fld-r04` | cas/0.5/F01/T03（三值判零 `ZeroTest` 与 `ZeroTests`） | cas/0.5/V02/T02 / `univariate-arithmetic`（有理数、数域与素域）；代数数为 cas/0.5/V02/T05 / `algebraic-numbers` |
| FLD-R05 | `docs/domains/cross-cutting/coefficient-fields/requirements.md#fld-r05` | 数域的相容性是现有代码 | cas/0.5/V02/T01–T02 / `univariate-arithmetic` |
| FLD-R06 | `docs/domains/cross-cutting/coefficient-fields/requirements.md#fld-r06` | cas/0.5/F01/T04（块消元序） | cas/0.5/V02/T02 / `monomial-orders` |
| FLD-R07 | `docs/domains/cross-cutting/coefficient-fields/requirements.md#fld-r07` | 有序除法是现有代码；多元环基础为 cas/0.5/F01/T04 | cas/0.5/V02/T01 / `multivariate-division`（提取）；精化属 cas/0.5/V02/T02，计划在同一目标 |
| FLD-R08 | `docs/domains/cross-cutting/coefficient-fields/requirements.md#fld-r08` | cas/0.5/F01/T02（共享的带余除法） | cas/0.5/V02/T01–T02 / `univariate-arithmetic`（素域已精化，有理数与数域计划） |
| FLD-R09 | `docs/domains/cross-cutting/coefficient-fields/requirements.md#fld-r09` | cas/0.5/F01/T02（共享的 Euclid GCD 与首一化）；多元 GCD 是现有代码 | cas/0.5/V02/T01–T02 / `univariate-arithmetic`、`multivariate-division`（含 cas/0.5/V02/T02 的多元因式分解路径提取） |
| FLD-R10 | `docs/domains/cross-cutting/coefficient-fields/requirements.md#fld-r10` | `RationalFunction` 与多元受限有理函数是现有代码；cas/0.5/F01/T06 把分式域与它们对齐 | cas/0.5/V02/T02 / `univariate-arithmetic`（单变量）；多元有理函数的精化尚无目标名，见 [待处理事项](#待处理事项) |
| FLD-R11 | `docs/domains/cross-cutting/coefficient-fields/requirements.md#fld-r11` | cas/0.5/F01/T05（映射框架） | cas/0.5/V02/T01–T02 / `univariate-arithmetic`（映射框架，`coefficient-maps`）；cas/0.5/V02/T01 / `multivariate-division`（常数映射 `MultiPolynomial::constant` 的逐个调用陈述，`multivariate-terms`）；多元环常数映射的精化尚无目标名，见 [待处理事项](#待处理事项) |
| FLD-R12 | `docs/domains/cross-cutting/coefficient-fields/requirements.md#fld-r12` | cas/0.5/F01/T02（实现的钩子给出检查、计费与报错）；其余是现有代码 | cas/0.5/V02/T01–T02 / `prime-field`（义务 `inverse-implements`）、`univariate-arithmetic`、`multivariate-division`；代数数为 cas/0.5/V02/T05 / `algebraic-numbers`；多元环常数映射的精化尚无目标名，见 [待处理事项](#待处理事项) |
| FLD-R13 | `docs/domains/cross-cutting/coefficient-fields/requirements.md#fld-r13` | `RealAlgebraic` 与 `ComplexAlgebraic` 是现有代码；代数矩阵经 cas/0.5/F01/T03 的消元骨架约化 | cas/0.5/V02/T05 / `algebraic-numbers`；登记之前代数数的运算是未闭合依赖 |
| FLD-R14 | `docs/domains/cross-cutting/coefficient-fields/requirements.md#fld-r14` | cas/0.5/F01/T07 | cas/0.5/V02/T04（规格）；cas/0.5/F01/T07 / `integer-ring`；准入属 cas/0.5/V02/T03 |
| FLD-R15 | `docs/domains/cross-cutting/coefficient-fields/requirements.md#fld-r15` | cas/0.5 中没有实现任务（目标范围 F 域的 F2） | cas/0.5/V02/T04（规格）/ `residue-rings`，cas/0.5 中没有任务 |
| FLD-R16 | `docs/domains/cross-cutting/coefficient-fields/requirements.md#fld-r16` | cas/0.5 中没有实现任务（目标范围 F 域的 F1） | cas/0.5/V02/T04（规格）/ `extension-fields`，cas/0.5 中没有任务 |
| FLD-R17 | `docs/domains/cross-cutting/coefficient-fields/requirements.md#fld-r17` | cas/0.5/F01/T06；微分域塔的各层由 cas/0.5/F01/T08 使用；父结构身份的编码属 cas/0.5/F07/T05 | cas/0.5/V02/T04（规格）；cas/0.5/F01/T06 / `fraction-fields`；组合与准入属 cas/0.5/V02/T03（已有调用者经分式域满足 `FieldExtensions.FracImplements`） |
| FLD-R18 | `docs/domains/cross-cutting/coefficient-fields/requirements.md#fld-r18` | cas/0.5/F01/T06 | cas/0.5/V02/T04（规格）；cas/0.5/F01/T06 / `common-extensions`；准入属 cas/0.5/V02/T03 |
| FLD-R19 | `docs/domains/cross-cutting/coefficient-fields/requirements.md#fld-r19` | cas/0.5/F01/T08 | cas/0.5/V02/T04（规格）；cas/0.5/F01/T08 / `differential-towers`；准入属 cas/0.5/V02/T03 |
| FLD-R20 | `docs/domains/cross-cutting/coefficient-fields/requirements.md#fld-r20` | 新边随各域的实现（cas/0.5/F01/T05–T08）；交换测试按 cas/0.5/F01/T01 的性质测试义务运行；父结构身份的编码属 cas/0.5/F07/T05 | cas/0.5/V02/T04（规格中的交换定理）；组合属 cas/0.5/V02/T03，不起目标名 |

## 证明目标映射

名称是 casxi-cas `verification/targets.json` 中的规格模块、目标、义务与变异；尚未登记的名称与 casxi-cas `proof.md` 中的计划名称一致（迁移之前于 2026-11-01 经负责人确认），登记时不改名。陈述、前提与证明状态以 `proof.md` 为准；每个需求的证明路径见 `requirements.md` 各需求的 Proof path。计数按 casxi-cas `26b9eb2`。目标与义务各行所列的需求编号（备注开头的编号，或写明某项义务属某需求）与 casxi-cas `proof.md` 目标表和各目标义务表的 Requirements 一栏相同（按合并提交 `e7ffc72` 核对）。

| 目标或义务（casxi-cas 名称） | 状态 | 承担任务 | 备注 |
| --- | --- | --- | --- |
| 规格 `Casxi.Spec.Fields` | 已登记（`specifications` 中的规格模块，每次门运行以警告为错误构建并审计；190 个定理） | cas/0.5/V02/T00 | 版本 1–2，版本 3 与 4 不改。其他规格导入它并使用的 `chargeMany`、`chargeMany_valid`、`chargeMany_limits`、`chargeMany_work_bounded`、`Tri`（及 `Tri.Sound`）与 `Fraction`，名称与含义在版本 2 及其第二至四轮修订中都不变；CAS-ENC-001 复用的分数及其解释、`ratBits` 与 `chargeMany` 在版本 2 中也不变 |
| 规格 `Casxi.Spec.Monomials` | 已登记（同上；98 个定理） | cas/0.5/V02/T00 | 版本 1–2，版本 3 与 4 不改；各个序的名称与含义在版本 2 中不变；`monomial-orders` 经 `Casxi.Proofs.MonomialKeys` 导入它 |
| 规格 `Casxi.Spec.Polynomials` | 已登记（同上；192 个定理） | cas/0.5/V02/T00；版本 3 是 cas/0.5/V02/T02 的规格前提 | 版本 1–3，版本 4 不改；`divRemOp` 与 `densePrime` 的名称与含义在版本 2 中不变；`univariate-arithmetic` 经 `Casxi.Proofs.DenseLists` 导入它。版本 3 只改 `primeDivRemCheck` 与 `primeDivRemCheck_not_rejects`，新增 `PrimeDivWords` 与四条定理（由 188 个变为 192 个），并补上 `primeDivRem_witness` 的证明，精化证明不使用这些名称 |
| 规格 `Casxi.Spec.AlgebraicNumbers` | 已登记（同上；229 个定理） | cas/0.5/V02/T00 | 版本 2 新增（FLD-R13），版本 3 与 4 不改 |
| 规格 `Casxi.Spec.IntegerRings` | 已登记（同上；115 个定理） | cas/0.5/V02/T04 | 版本 4（FLD-R14、FLD-R15）。四个版本 4 的模块各只导入 `Casxi.Spec.Polynomials` 与 Mathlib，彼此不导入，没有登记的目标导入它们 |
| 规格 `Casxi.Spec.FiniteFields` | 已登记（同上；135 个定理） | cas/0.5/V02/T04 | 版本 4（FLD-R16） |
| 规格 `Casxi.Spec.FieldExtensions` | 已登记（同上；126 个定理） | cas/0.5/V02/T04 | 版本 4（FLD-R17、FLD-R18） |
| 规格 `Casxi.Spec.DifferentialTowers` | 已登记（同上；113 个定理） | cas/0.5/V02/T04 | 版本 4（FLD-R19）；FLD-R20 的交换定理分在四个模块中 |
| 目标 `prime-field` | 已登记（在 required 门中） | cas/0.5/V00 的试点目标；义务 `inverse-implements` 由 cas/0.5/V02/T02 加入 | FLD-R01、FLD-R02、FLD-R12；机器字素域的 `Field::add`、`sub`、`mul` 与 `inverse`，5 项义务、27 个定理、9 个变异；`inverse-implements` 以 `context-budget` 证明的计费定律为登记的前提。需重证：版本 2 第三轮的集成提交 casxi-cas `8d1941a` 上为 TARGET_VERIFIED（收据 `20261019T092620Z`，见 [版本 2 的修订记录](../../progress/history/cas/2026-10-18-field-spec-v2-revision.md)），它的证明不导入系数域规格，第四轮没有重跑；版本 4 不改已登记的规格模块，前提不变，`34b7644`（变基后为 `3d3ba19`，见 [第六次复核之后的修订](#第六次复核之后的修订)）上的门运行为 TARGET_VERIFIED |
| `add`、`sub`、`mul` | 已登记（在 required 门中） | cas/0.5/V00 | FLD-R01；素域元素的加、减、乘，在剩余类上是 `ZMod p` 的运算 |
| `inverse` | 已登记（在 required 门中） | cas/0.5/V00 | FLD-R02；零操作数不计费地报错，素数模数下返回逆元 |
| `inverse-implements` | 已登记（在 required 门中） | cas/0.5/V02/T02 | FLD-R02、FLD-R12；求逆精化 `Fields.PrimeInverseImplements` |
| 目标 `univariate-arithmetic` | 已登记（在 required 门中） | cas/0.5/V02/T01（提取与结构义务）、cas/0.5/V02/T02（精化） | FLD-R01–R05 与 FLD-R08–R12；共享的单变量算法、私有域接口的三份实现及其上的数域元素运算、数域上多项式的带余除法与 GCD、映射框架与有理数的检查原语，25 项义务、308 个定理、67 个变异。素域部分已精化到 $(\mathbb{Z}/p)[X]$ 的稠密规范形，素域判零的精化仍是计划；有理数与数域实现的精化计划扩展本目标，不另起名，因为两个目标的生成代码不能导入同一个 Lean 模块。需重证：版本 2 改变了已登记陈述的含义，素域稠密表示的精化（`Casxi.Proofs.UnivariateArithmetic.Dense` 与 `Casxi.Proofs.DenseLists`）按新陈述复核，各轮修订之后的单目标门运行都为 TARGET_VERIFIED；版本 3 修订之后的单目标门（收据 `20261025T071629Z`）为 TARGET_VERIFIED，规格模块的构建与公理审计都通过；版本 4 不改已登记的规格模块，不重做精化 |
| `term-walks`、`product`、`division`、`gcd`、`monic-and-scaling`、`extended-gcd`、`power`、`defaults` | 已登记（在 required 门中） | cas/0.5/V02/T01 | 共享算法与接口的默认方法按源码次序调用钩子的结构义务；`term-walks` 属 FLD-R08，`product` 与 `power` 属 FLD-R12，`division` 属 FLD-R08 与 FLD-R12，`gcd` 与 `monic-and-scaling` 属 FLD-R09 与 FLD-R12，`extended-gcd` 属 FLD-R02 与 FLD-R12，`defaults` 属 FLD-R02 与 FLD-R09 |
| `prime-field`、`rationals`、`number-fields` | 已登记（在 required 门中） | cas/0.5/V02/T01 | 三份实现的结构义务；三项都属 FLD-R02（`prime-field` 的素域例外，`rationals` 与 `number-fields` 的有理数与数域上多项式除法的零除数）与 FLD-R08，`prime-field` 还属 FLD-R12，`number-fields` 还属 FLD-R05 |
| `rational-checks`、`rational-arithmetic`、`rational-primitives`、`number-field-elements`、`number-field-polynomials`、`coefficient-maps` | 已登记（在 required 门中） | cas/0.5/V02/T01 | 第六批扩充提取的结构义务：有理数与数域多项式的输入与存储检查、有理数的检查原语、数域元素与域的存储和比较、映射框架；`coefficient-maps` 属 FLD-R11，其余五项都属 FLD-R12，其中 `rational-arithmetic` 还属 FLD-R01，`rational-primitives` 还属 FLD-R02，`number-field-elements` 还属 FLD-R02 与 FLD-R05，`number-field-polynomials` 还属 FLD-R08 与 FLD-R09 |
| `prime-dense-forms`、`prime-product`、`prime-division` | 已登记（在 required 门中） | cas/0.5/V02/T02 | 素域的稠密形式、乘积、带余除法与求余在返回时精化到 $(\mathbb{Z}/p)[X]$；`prime-dense-forms` 与 `prime-product` 属 FLD-R01，`prime-division` 属 FLD-R08 |
| `prime-scaling`、`prime-monic`、`prime-gcd`、`prime-power` | 已登记（在 required 门中） | cas/0.5/V02/T02 | 素域数乘、首一化、Euclid GCD 与二分求幂的部分正确性；`prime-scaling` 属 FLD-R01 与 FLD-R09，`prime-monic` 与 `prime-gcd` 属 FLD-R09，`prime-power` 属 FLD-R01 |
| `prime-division-context` | 已登记（在 required 门中） | cas/0.5/V02/T02 | FLD-R02、FLD-R08、FLD-R12；素域带余除法与求余以正向模拟精化 `Polynomials.PrimeDivRemImplements`，以三个登记的计费前提为条件，与版本 3 要求的长度守卫一同落地 |
| 目标 `monomial-orders` | 已登记（在 required 门中） | cas/0.5/V02/T02 | FLD-R06，以及 FLD-R01 中键的比较；`Monomial::cmp` 及其六个辅助函数，9 项义务、49 个定理、10 个变异，没有外部项与受信公理；在键不变式下证明比较，不证明存储的键满足它们。需重证：版本 2 之后按新陈述复核，各轮修订之后的单目标门运行都为 TARGET_VERIFIED；版本 3 修订之后的单目标门（收据 `20261023T082416Z`）为 TARGET_VERIFIED；版本 4 不改其前提，`34b7644`（变基后为 `3d3ba19`）上的门运行为 TARGET_VERIFIED |
| `compare-lex`、`compare-reverse`、`compare-reverse-range`、`partial-degree`、`compare-graded-reverse`、`compare-blocks` | 已登记（在 required 门中） | cas/0.5/V02/T02 | FLD-R06；辅助函数的比较与部分次数 |
| `cmp-returns`、`cmp-order`、`cmp-refines` | 已登记（在 required 门中） | cas/0.5/V02/T02 | FLD-R06；`Monomial::cmp` 的返回、全序与对规格四个序的精化；`cmp-order` 也属 FLD-R01 |
| 目标 `multivariate-division` | 已登记（在 required 门中） | cas/0.5/V02/T01（提取与结构义务）；精化与多元因式分解路径的提取属 cas/0.5/V02/T02 | FLD-R01、FLD-R07、FLD-R09、FLD-R11 与 FLD-R12 的多元部分；`MultiPolynomial::divide` 与 `gcd` 连同其存储、变量名与系数位数检查，5 项义务、132 个定理、34 个变异；在 `MultiPolynomial::factor` 处切断（负责人 2026-10-28 的决定 1，见 [第七批记录](../../progress/history/cas/2026-10-27-wave-seven.md#2026-10-28-的决定)）；随第二列车合并 |
| `multivariate-storage`、`multivariate-terms`、`multivariate-arithmetic`、`ordered-division`、`multivariate-gcd` | 已登记（在 required 门中） | cas/0.5/V02/T01 | 逐个调用陈述提取的函数，不陈述结果的数学正确性；`ordered-division` 连同它所用的 `multivariate-storage`、`multivariate-terms` 与 `multivariate-arithmetic` 属 FLD-R07（精化所对照的代码一侧），`multivariate-gcd` 属 FLD-R09，`multivariate-storage` 还属 FLD-R12，`multivariate-terms` 还属 FLD-R01（`MultiPolynomial::monomial` 所建的键）与 FLD-R11（常数映射） |
| 有理数与数域实现的精化 | 计划（扩展 `univariate-arithmetic`，不另起名） | cas/0.5/V02/T02 | FLD-R01–R05 与 FLD-R08–R12 中的有理数与数域（包括 GCD、映射对象与 `Arc::ptr_eq` 快路径的计费差异），以及 FLD-R04 中素域的判零 |
| 多元有序除法与 GCD 的精化，多元因式分解路径的提取 | 计划（扩展 `multivariate-division`，不另起名） | cas/0.5/V02/T02 | FLD-R07 与 FLD-R09，FLD-R12 中多元有序除法与 GCD 的计费与陈述的检查，以及 FLD-R01 中多元多项式存储的键满足条目不变式；分解路径 `MultiPolynomial::factor`（Kronecker 编码与解码、组合搜索、`MultiFactorization`）是 `Polynomials.mvFactorEstimate` 的前置（负责人 2026-10-28 的决定 1） |
| 多元有理函数的约分，多元环的常数映射 | 计划（没有目标名） | cas/0.5/V02/T02（常数映射在计划行中；多元有理函数的承担任务没有写明） | FLD-R10、FLD-R11、FLD-R12；见 [待处理事项](#待处理事项) |
| 目标 `algebraic-numbers` | 计划 | cas/0.5/V02/T05 | FLD-R13，以及 FLD-R02–R04 与 FLD-R12 的代数数情形：实、复代数数的运算、判零、比较、细化与最小多项式，`FieldElement::evaluate_embedding`，代数数的 `ZeroTests` 实现与映射对象 `Narrowing`、`RationalValues` |
| 目标 `integer-ring` | 计划 | cas/0.5/F01/T07；准入属 cas/0.5/V02/T03 | FLD-R14；整数作为系数环与整数矩阵的环层 |
| 目标 `residue-rings` | 计划 | cas/0.5 中没有任务 | FLD-R15；剩余类环没有实现，留到目标范围 F 域的 F2 |
| 目标 `extension-fields` | 计划 | cas/0.5 中没有任务 | FLD-R16；有限扩域没有实现，留到目标范围 F 域的 F1 |
| 目标 `fraction-fields` | 计划 | cas/0.5/F01/T06；准入属 cas/0.5/V02/T03 | FLD-R17；分式域作为系数域的实现须满足 `FieldExtensions.FracImplements`，现有的 `RationalFunction` 不是它的实现 |
| 目标 `common-extensions` | 计划 | cas/0.5/F01/T06；准入属 cas/0.5/V02/T03 | FLD-R18；cas/0.5/F01/T06 声明公共扩域构造界的绑定，验收之前经评审（[版本 4 的决定](#版本-4-的决定) 第 5 行） |
| 目标 `differential-towers` | 计划 | cas/0.5/F01/T08；准入属 cas/0.5/V02/T03 | FLD-R19；验收另要求的判定见计划行 cas/0.5/F01/T08 与 [版本 4 的决定](#版本-4-的决定) 第 4 行 |
| 组合与准入 | 计划（不起目标名） | cas/0.5/V02/T03 | FLD-R20 与各域接入后的组合义务：消元骨架（主元的次序与计费在内）、分式域、整数矩阵与微分域塔经新接口时的组合，已有调用者经新接口满足同一规格，目标进入 required 门 |
| `Polynomial::factor` | 未闭合依赖（尚无登记的目标列出它） | cas/0.5/V02/T05 | 数域构造的不可约检查与多元 GCD 分解路径所用的一元分解；cas/0.5/V02/T02 在 cas/0.5/V02/T05 证明它之前把它列为未闭合依赖 |
| `ComplexAlgebraic::mathematically_equals`、`ComplexAlgebraic::storage_cost` 与 `RealAlgebraic::from_rational` | 未闭合依赖（`univariate-arithmetic` 的切断点） | cas/0.5/V02/T05 | FLD-R05；数域相容性与分别构造的域所用的嵌入比较、嵌入的存储与有理数的嵌入；`univariate-arithmetic` 关于数域运算的定理对它们的每种行为成立 |
| `RealAlgebraic` 与 `ComplexAlgebraic` 的运算（结式、插值、区间与根隔离） | 未闭合依赖（尚无登记的目标列出它们） | cas/0.5/V02/T05 | FLD-R13；规格已为它们检查的每个中间量陈述度量，cas/0.5/V02/T02 与 cas/0.5/V02/T05 须证明陈述的度量覆盖这些检查 |
| 类 (ii) 的必须返回见证 | 只有测试（实现任务的验收测试） | cas/0.5/F01/T06–T08 | FLD-R14 与 FLD-R17–R19；在陈述上限下运行本域每个登记的必须返回见证，被拒绝是实现缺陷，除非规格经修订（[版本 4 的决定](#版本-4-的决定) 第 3 行）；类 (i) 已在库上按陈述上限运行，见 [v4 的见证与库](#v4-的见证与库) |
| 类 (iii) 的见证 | 只有测试（尚未运行） | cas/0.5 中没有任务（目标范围 F 域的 F1 与 F2） | FLD-R15 与 FLD-R16：剩余类环的非单位因子、零的规则与不相容，以及有限扩域的全部见证 |
| 现有边的交换与同态图的结构 | 只有测试 | cas/0.5/F01/T01 | 现有的其余边、无环与现有平行路径的交换由性质测试检验；新边及其平行路径的交换定理属 FLD-R20 |
| 规格不能检出的变异 | 只有测试 | — | 计费过多的实现只由工作量测试检出，跳过陈述为估计的中间检查的实现只由上限测试检出；其余各项（固定过大证书、在粗界区域或机器字区域内过度拒绝、退化的上限与参数）见 [规格不能检出的变异](#规格不能检出的变异)（版本 2 的原文；现见 casxi-cas `docs/domains/cross-cutting/coefficient-fields/proof.md#not-proved`） |
| 变异：`prime-field` 的 9 个、`univariate-arithmetic` 的 67 个、`monomial-orders` 的 10 个与 `multivariate-division` 的 34 个 | 已登记（在 required 门中） | 所属目标的任务 | 共 120 个，都使所点名的定理失败，casxi-cas `26b9eb2` 合并依据的完整检查中全部被拒绝。原提案列出的变异负例中已登记的：`grevlex` 决胜方向反转为 `compare-reverse-swapped` 与 `reverse-range-swapped`，`grlex` 不比总次数为 `graded-lex-without-degree`，GCD 不首一化为 `gcd-not-monic` 与 `gcd-answer-not-monic`，数域除法先判零除数再判相容性为 `number-field-zero-before-pair`；带余除法不检查除数为零只有素域的 `prime-zero-divisor-unchecked`；有序除法忽略未使用的零除子对应 `zero-divisor-accepted`，它把零除子的检查整个取反，比原文更强，原文所说的错误本身没有登记 |
| 变异 `binary-validates-left-operand`、`coefficient-product-validates-left-operand`、`preflight-sum-bound-plus-two` | 已登记（在 required 门中；结构性） | cas/0.5/V02/T01；经 `Fields.Implements` 检出属 cas/0.5/V02/T02 | 原提案的“返回超出 `maxIntegerBits` 的有理数结果”与“在预检估计不超过 `maxIntegerBits` 时报告 `ResourceLimit`”：登记的变异改的是所核对的操作数或预检的界，原文所说的经见证检出要等精化 |
| 计划变异 `rational-zero-divisor-unchecked`、`number-field-zero-divisor-unchecked` | 计划 | cas/0.5/V02/T02 | 有理数与数域上的带余除法不检查除数为零；随 `univariate-arithmetic` 的精化登记 |
| 计划变异 `compatible-without-embedding` | 计划 | cas/0.5/V02/T02 | 数域相容性去掉嵌入比较；嵌入比较现在被切断，提取之后随 `univariate-arithmetic` 中数域运算的精化登记 |
| 计划变异 `partial-map-outside-zero`、`partial-map-outside-error` | 计划 | cas/0.5/V02/T05 | 部分同态在定义域外返回零或报告错误；随计划目标 `algebraic-numbers` 中映射对象 `Narrowing` 与 `RationalValues` 的精化登记，确认的名单记在 cas/0.5/V02/T02 名下，见 [迁移中的决定](#迁移中的决定)；已登记的 `map-entries-past-outside` 只是结构性的 |
| 计划变异 `divisors-reversed` | 计划 | cas/0.5/V02/T02 | 有序除法反转除子次序，`multivariate-division` 精化之后由 ex2 的等式检出 |
| 计划变异 `is-zero-rational-false`、`compare-lower-endpoints-only`、`equals-by-certificate`、`reciprocal-zero-returns-zero`、`divide-without-zero-check`、`from-real-nonzero-imaginary` | 计划 | cas/0.5/V02/T05 | `algebraic-numbers` 的六项：`is_zero` 对有理数 $0$ 答 false，`compare` 只比较下端点，`mathematically_equals` 按证书结构比较，零的倒数返回零，`divide` 不检查零除数，`from_real` 的虚部不是 $0$ |

原提案的验收规则：规格审查与实现审查分开记录；规格先于 cas/0.5/F01/T02 的实现评审。修订后的版本 2 经独立再审通过之前 cas/0.5/V02/T00 不能结案，见 [再审与复核](#再审与复核)。功能验收沿用 cas/0.5/F01/T09；形式化验收要求上述目标进入 required 门并取得收据，变异负例全部被拒绝，公理审计只含标准公理、登记的无约束声明与经审查的可信项。证明揭示实现违反本提案时修复生产代码并保留回归；工具问题修工具，不弱化规格。本地门、干净主机与 CI 分别记录。

## 版本

| 版本 | 日期 | casxi-cas PR / 合并提交 | 审查结论 | 历史记录 |
| --- | --- | --- | --- | --- |
| 1 | 2026-10-15 | [PR #31](https://github.com/erthoaers/casxi-cas/pull/31) / `b401d4b` | 与 [CAS-FUNC-001](cas-function-registry.md) 版本 1 一起事后补做的独立审查（规格忠实性与 Lean 严谨性两种视角）不接受（两者共 3 个阻塞问题，属本提案的 1 个：缺少计划要求的多元多项式分式域），修订后随地基组件规格合并（FLD-R01–R12；`Fields`、`Monomials` 与 `Polynomials` 登记 90、41 与 49 个定理）；2026-10-18 的独立再审不接受 | [地基组件的规格](../../progress/history/cas/2026-10-14-component-specs.md)、[规格再审](../../progress/history/cas/2026-10-18-component-spec-rereview.md) |
| 2 | 2026-10-18 至 2026-10-19 | [PR #53](https://github.com/erthoaers/casxi-cas/pull/53) / `882e1c9` | 首次与第二次独立再审不接受；第三次独立再审附次要意见接受（ACCEPT WITH MINOR），第四轮修订经修改复核接受（见 [再审与复核](#再审与复核)） | [CAS-FIELD-001 版本 2 的修订](../../progress/history/cas/2026-10-18-field-spec-v2-revision.md) |
| 3 | 2026-10-22 | [PR #60](https://github.com/erthoaers/casxi-cas/pull/60) / `bac5410` | 首轮独立审查（2026-10-23）的两种视角都附修改意见接受，没有阻塞意见；修订后的确定提交 `61fd8c9`（合并分支中为 `e63715c`）经修改复核（2026-10-25）接受（见 [版本 3 的审查](#版本-3-的审查)） | [第六批记录](../../progress/history/cas/2026-10-25-hypergeometric-spec-charge-laws-field-extraction-and-call-arguments.md#素域除法的机器字区域) |
| 4 | 2026-10-28 至 2026-11-01 | [PR #68](https://github.com/erthoaers/casxi-cas/pull/68) / `9e4f430`；迁移到 `docs/domains/`（不是新版本）：[PR #75](https://github.com/erthoaers/casxi-cas/pull/75) / `26b9eb2`（契约、需求与规格设计）与 [PR #77](https://github.com/erthoaers/casxi-cas/pull/77) / `e7ffc72`（证明路径） | 首轮独立规格审查不接受（需求视角 2 个、Lean 严格性视角 1 个阻塞项）；其后六次复核，第六次复核的需求与 Lean 严格性两种视角都接受，没有阻塞项与应改项；问题 1–8 由负责人回答或确认（见 [版本 4 的审查](#版本-4-的审查) 与 [版本 4 的决定](#版本-4-的决定)） | 版本 4 的审查与修订记在本记录的 [版本 4 的差异](#版本-4-的差异)，叠放与合并见 [第七批记录](../../progress/history/cas/2026-10-27-wave-seven.md#第二列车线-4-与线-3)；迁移：[第二批记录](../../progress/history/cas/2026-11-05-domain-docs-batch-2.md) |

迁移到 casxi-cas 分两个 PR，见 [迁移中的决定](#迁移中的决定)；两者都不改变定义与陈述，不是新版本。版本 3 要求的 `begin_division` 长度守卫与 `PrimeDivRemImplements` 的精化由 cas/0.5/V02/T02 一同落地，随第七批的合并列车经 [PR #67](https://github.com/erthoaers/casxi-cas/pull/67) 合并（`c80f526`，见 [第七批记录](../../progress/history/cas/2026-10-27-wave-seven.md#线-1素域带余除法的请求上下文精化与长度守卫)），不改变规格版本。

原提案头部的版本摘要：版本 4（2026-10-28 至 2026-10-29）由 cas/0.5/V02/T04 写出，在实现之前规定后续系数域：整数作为系数环、剩余类环、素域的有限扩域、系数域上的分式域、数域的公共扩域与微分域塔（FLD-R14–R20，FLD-R01–R13 的文字不变），规格是四个新的 Lean 模块，已登记的模块逐字节不变；问题 1–3 由负责人于 2026-10-28 按默认回答，内容在审查之后有改变的问题 4 与 5 于 2026-10-29 回答（问题 5 接受当时唯一的例外，即第一处例外，并加补偿），问题 6 与 7 按默认编写，负责人于 2026-10-31 确认（同日澄清问题 6：特征上没有机器字区域，素性区域保留，归为计算的陈述界）；首轮独立规格审查（2026-10-29，需求视角、Lean 严格性视角与微分代数和嵌入一项）不接受，按其意见的修订见 [首轮审查之后的修订](#首轮审查之后的修订)；同日的复核中三种视角都附修改意见接受，没有阻塞项，按其应改项的第二轮修订见 [复核之后的修订](#复核之后的修订)；再次复核（同日）中需求视角与微分代数和嵌入一项附修改意见接受，Lean 严格性视角因 1 个阻塞项不接受，第三轮修订见 [再次复核之后的修订](#再次复核之后的修订)；第三次复核中三种视角各有 1 个阻塞项，第四轮修订见 [第三次复核之后的修订](#第三次复核之后的修订)；第四次复核（2026-10-31 至 11-01）中三种视角都附修改意见接受、没有阻塞项，第五轮修订见 [第四次复核之后的修订](#第四次复核之后的修订)；第五次复核（2026-10-31 至 11-01）中三种视角都接受、没有阻塞项（需求视角附 3 个应改项），第六轮修订见 [第五次复核之后的修订](#第五次复核之后的修订)；第六次复核（2026-10-31 至 11-01，需求视角与 Lean 严格性视角）中两种视角都接受，没有阻塞项与应改项，只有细项，第七轮修订与两个分支的变基见 [第六次复核之后的修订](#第六次复核之后的修订)；按负责人 2026-11-01 的决定 19，版本 4 的分支与多元有序除法与首一 GCD 的提取（线 3，cas/0.5/V02/T01）叠成第二列车，版本 4 在下，从顶端开一个 PR、跑一次完整检查，顶端的完整检查通过后经 casxi-cas [PR #68](https://github.com/erthoaers/casxi-cas/pull/68) 合并（`9e4f430`），见 [第二列车](#第二列车)；第四次复核之后新增的问题 8（含嵌入不是实数的成员的族不要求结果）由负责人于 2026-10-31 回答，接受为对版本 2 决定 (a) 的第二处记明的偏离，同时把 cas/0.5/F01/T06 绑定的下限改为文档构造在库上的实测值，见 [版本 4 的决定](#版本-4-的决定)。版本 3（2026-10-22）只改素域上的带余除法：被除式或除式的系数超过 $2^{32}$ 个、次数不再是 `u32` 时，陈述的检查可以拒绝每个值（机器字区域 `Polynomials.PrimeDivWords`，与多元 GCD 和代数数的机器字区域写法相同），不给义务加缩小输入域的前提；库在这一区域还会 panic、返回错误的值或反复做步骤直到计费失败，须补上长度检查，见 [版本 3 的差异](#版本-3-的差异)；首轮独立审查（2026-10-23）的两种视角都附修改意见接受，没有阻塞意见；修订后的确定提交（casxi-cas `61fd8c9`）经修改复核（2026-10-25）接受，经变基与拣选进入合并分支 `verify/foundation-six`（基于 `main@ebb18df`，其中为 `e63715c`），经 [PR #60](https://github.com/erthoaers/casxi-cas/pull/60) 合并（`bac5410`），见 [版本 3 的审查](#版本-3-的审查)。版本 2（2026-10-18 至 2026-10-19，共四轮修订）回应版本 1 的独立再审（不接受，见 [规格再审](../../progress/history/cas/2026-10-18-component-spec-rereview.md)）：域运算在请求上下文下陈述并有成功义务；大小检查由陈述的度量构成（操作数、文档计算所形成的每个值的估计与结果，包括库检查的存储与变量名，对 `maxIntegerBits` 与尺寸上限的记录 `Fields.SizeLimits` 比较），只在其中之一超过上限、或计算的机器字界不成立时才可以报告 `ResourceLimit`，在不低于全部度量的上限下值必须返回；库所做的每个检查都有陈述的度量，没有操作数闭式的量以由操作数的度量算出的粗而可靠的界陈述，粗界与库的阈值见 [粗界与库阈值](#粗界与库阈值)；计费不依赖上限，计费量不受规格约束；有序除法改为文档算法的确定函数，并证明结果依赖除子次序；新增代数数（FLD-R13），运算的证书在任何状态与上限之前固定，`compare` 与 `mathematically_equals` 有成功义务；部分同态由域推广到交换环；补上多元首一 GCD、各 GCD 与数域上多项式的带余除法在请求上下文下的检查、各精确域判零的精确性、规范形的唯一与完备定理以及 FLD-R06、FLD-R10 的见证；删去 FLD-R01、FLD-R04、FLD-R11、FLD-R12 与设计说明中多于陈述的文字。版本 2 的首次独立再审（同日）不接受：有理数以外的大小检查是自由参数，代数数的证书在每个状态中另选；按其意见所做的第二轮修订见 [首次再审之后的修订](#首次再审之后的修订)。第二次独立再审（同日）也不接受：代数数与数域除法的义务强制了库不给出的结果；负责人决定按方案 (a) 为库检查的每个中间量陈述度量（容许粗而可靠的界，在差异表中列出），并且不作范围变更（`compare` 与 `mathematically_equals` 有请求上下文下的成功义务，消元次数精确）；第三轮修订见 [第二次再审之后的修订](#第二次再审之后的修订)。第三次独立再审（2026-10-19）附次要意见接受：负责人接受并记明高于默认上限的粗阈值（文档的例子与无理部分上的复运算），其余次要意见与细项由第四轮修订处理（分别构造的数域的义务 `Polynomials.SeparateImplements`、映射对象与 `from_rational` 的陈述检查、无理部分上的复运算的见证），见 [第三次再审之后的修订](#第三次再审之后的修订)。逐项的新旧含义、新增义务与删去的说法见 [版本 2 的差异](#版本-2-的差异)。版本 1 是首版及首次独立审查后的修订（[地基组件的规格](../../progress/history/cas/2026-10-14-component-specs.md)）。其他系数域上的多项式环与最小整数矩阵类型的运算仍是计划中的域，由本提案的后续版本规定。

下文历史各节按 `0581d0f` 的全文引用其小节与编号。原提案各节的去处：“用户可观察的需求”的需求表在 casxi-cas `requirements.md`（每个需求一个 `### FLD-Rnn` 小节，含例子、入口、契约、规格与证明路径的指引和运行验证），其中的 Lean 名称在 `specification.md#requirement-correspondence` 的同名小节，Lean 名称前缀的说明在 `specification.md` 的引言，活性一句在 `requirements.md#liveness-time-and-performance`；头部“需求依据”中的 casxi-cas 部分与“责任仓库 / 支持配置”在 `requirements.md#sources` 与 `requirements.md#configurations`，位宽在 `specification.md#widths-and-quantifiers`，计划与 ADR-0010 留在本记录的流程依据。“契约对应”一表的各行现为 `requirements.md` 中各需求的 Contract 一项；表后契约中没有对应需求的部分在 `requirements.md#scope` 与 `requirements.md#contract-sections-without-a-requirement`，其条款在 `specification.md#clauses-the-specification-does-not-cover`，各项的承担任务见 [证明目标映射](#证明目标映射) 与 [待处理事项](#待处理事项)。“独立规格与设计”在 `specification.md#model`（按模块）与 `specification.md#design-decisions`，导入关系在 `specification.md#dependencies`，其中“可证明设计与提取风险”一条在 `proof.md#qualification`，可提取写法的规则在 `contract.md#extractability`。“依赖、变更和证明方案”中的影响闭包、证明目标与变异负例在 `proof.md#targets` 的各目标小节与 `proof.md#mutants`，规格本身已检出的变异在 `specification.md#requirement-correspondence` 各需求的反例见证，规格不能检出的变异在 `proof.md#not-proved`，遗留依赖在 `proof.md#unclosed-dependencies` 与 `proof.md#trusted-boundary`；任务划分、需重证的证明与计划变异的 ID 见 [证明目标映射](#证明目标映射)，规格修改的审查规则见 [CAS 证明驱动开发规范](../governance/cas-proof-development.md)。“验收与修复规则”见 [证明目标映射](#证明目标映射) 表后“原提案的验收规则”一段。

## 版本 2 的差异

版本 2 回应版本 1 的独立再审（[规格再审](../../progress/history/cas/2026-10-18-component-spec-rereview.md)）。下表列出相对版本 1 的语义变化、新增的义务与删去的说法；未列出的已登记定义与定理的陈述文字和含义都不变（部分文档注释的措辞另有修改，见表中“只改文档注释”一行与 [第三次再审之后的修订](#第三次再审之后的修订)），例如 `Fields.chargeMany` 及其定理、`Tri`、`Fraction`、`Canonical`、`rationals`、`primeField`、`NumberField` 及其运算、`ratDivOp`、`ratInvOp`、`ratPowOp`，单项式序及 `Casxi.Proofs.MonomialKeys` 与 `Casxi.Proofs.MonomialOrders` 用到的全部名称，`Monomials.IsOrderedDivision` 与 `division_exists`，`Polynomials.divRem`、`divRemOp`、`densePrime`、`denseInterpret`、`monicGcd`、`sparsePoly`、`sparseMvPoly`、`ReducedFraction` 与三个分式域、`MapResult` 与 `intReductionSeven`。新增前提、缩小输入域、减弱结论或删除义务的条目标为“范围变更”，与其理由一起由再审独立复核；第三轮为与库的检查一致而减弱的成功义务在 [第二次再审之后的修订](#第二次再审之后的修订) 中逐项标为“减弱成功义务”。表中“版本 2”一列是四轮修订之后的结果；第二、三、四轮相对此前所审文本的变化另见 [首次再审之后的修订](#首次再审之后的修订)、[第二次再审之后的修订](#第二次再审之后的修订) 与 [第三次再审之后的修订](#第三次再审之后的修订)。

已登记定理的数目：`Casxi.Spec.Fields` 由 90 条变为 190 条（删 6 条、增 106 条），`Casxi.Spec.Monomials` 由 41 条变为 98 条，`Casxi.Spec.Polynomials` 由 49 条变为 188 条，新模块 `Casxi.Spec.AlgebraicNumbers` 有 229 条；四个模块共 705 条（首次再审时为 435 条，第二次再审时为 547 条，第三次再审时为 679 条），casxi-cas `5d17630` 上全部 13 个规格模块共 1839 条，都只依赖 `propext`、`Classical.choice` 与 `Quot.sound`。版本 2 新增定理的文档注释都以 `Feature: <功能 ID>.` 开头。

| 项 | 版本 1 | 版本 2 | 理由 |
| --- | --- | --- | --- |
| 请求上下文下的运算（`Fields`） | `SizeChecked s r out`：定义域错误原样传出；值 $q$ 可以作为 `checkBits s q` 的结果返回，也可以一律报告 `ResourceLimit`；计费只由 `chargeMany` 单独陈述，与运算的结果无关 | 删去 `SizeChecked` 及其六条定理，代之以 `OpError`、`SizeCheck`、`SizeCheck.Rejects`、`ChargedOutcome`：先计费，第一次失败的计费即为结果；计费都成功后为操作层的结果，`ResourceLimit` 只在 `SizeCheck.Rejects` 成立时可以代替它（操作数超过上限、陈述的预检估计超过上限或结果超过上限），结果大小检查不取代定义域错误。有理数以 `RatOp.Outcome` 实例化，`RatOp.check` 使用 `src/number.rs` 预检的闭式估计 `RatOp.estimate`。返回值另要求没有操作数超过检查的上限。检查由陈述的度量构成：尺寸上限的记录 `SizeLimits`、度量 `Size` 与 `SizeCheck.ofSizes`，对 `maxIntegerBits` 与尺寸上限比较，只在操作数、陈述的估计或结果的度量超过上限时拒绝，在不低于全部度量的上限下不拒绝（`SizeCheck.ofSizes_rejects_iff`、`SizeCheck.ofSizes_not_rejects`）；各运算的检查见 FLD-R03、FLD-R05、FLD-R07、FLD-R08、FLD-R09、FLD-R11 与 FLD-R13；检查另度量库检查的存储与变量名（`SizeLimits.maxInputBytes`、`Size.names`、`ratPolyStorage`、`Size.combine`），定义域检验之前另行检查的值以 `SizeCheck.before` 陈述，只由机器字限定的区域以 `SizeCheck.orAbove` 陈述 | 再审裁定：版本 1 被一律报告 `ResourceLimit` 的实现满足，计费量不受约束，而 `DivideContract`、`divRemOp`、`applyOp`/`mapPolyOp` 与带标签的数域运算又排除了代码确有的上下文失败，精化没有既可证又非空真的关系。新关系对成功有义务（`ChargedOutcome.eq_of_within`、`RatOp.outcome_of_within`），并能表示计费失败。版本 2 的首次再审裁定：检查若为自由参数，一律报告 `ResourceLimit` 的实现仍满足义务，所以检查改为由陈述的度量构成，操作数超过上限时也不再容许返回值。第二次再审裁定：度量仍漏了库检查的中间量与存储，义务因而强制库会拒绝的结果；负责人决定为每个中间量陈述度量（容许粗界）并且不作范围变更 |
| 实现的义务 | 无；契约的“计费不依赖上限”列为未覆盖，没有理由 | `Implements amounts check domain run`：计费量在任何状态之前给出；每个状态与观测下的结果满足 `ChargedOutcome`；工作量 $w$ 的成功在每个不小于 $w$ 的预算下是同一成功（`chargeMany_budget`、`ChargedOutcome.budget`、`Implements.eq_of_within`、`Implements.eq_of_calm`、`charged_implements`；有理数 `RatOp.run_implements`）；在由度量构成的检查下，`Implements.eq_of_sizes` 强制返回，`Implements.not_alwaysRejects` 在覆盖陈述度量（操作数、估计与结果）的尺寸上限下（如默认尺寸上限）排除总报 `ResourceLimit` 的实现；计费量由实现给出，规格不给上界，成功只在预算覆盖它们时才有保证；有多个结果的契约（代数数）以 `AlgebraicNumbers.ImplementsContract` 在任何状态与上限之前固定结果；素域求逆与带余除法另有义务 `Fields.PrimeInverseImplements` 与 `Polynomials.PrimeDivRemImplements` | 新增义务；契约 Accounting 的 Determinism 规则由未覆盖改为陈述；计费量无界按首次再审的意见写明，计费过多的实现规格不能检出 |
| `SizeChecked.ok_within` | 返回值是精确结果且不超过 `maxIntegerBits` | 删去；`RatOp.outcome_ok` 给出同一结论，`ChargedOutcome.ok` 另给出全部计费成功与最终工作量 | 结论不减弱 |
| `SizeChecked.domain_first` | 在任何状态下，定义域错误原样传出 | 删去；`ChargedOutcome.domain_first`：定义域错误在计费之后原样传出，只有计费失败或操作数复核的 `ResourceLimit` 可以在其前，结果大小检查从不取代它 | 范围变更（减弱结论）。版本 1 与代码不符：有理数除法在判零之前计费 1 单位，`Polynomial::div_rem` 先复核输入；再审证明 `sizeChecked_ratDivOp_zero` 在 `maxWork = 0` 时也成立，而代码此时第一次计费就失败 |
| `SizeChecked.oversized` | 超过上限的结果恰为 `ResourceLimit` | 删去；`RatOp.outcome_oversized`：超过上限的结果是 `ResourceLimit` 或上下文失败 | 范围变更（减弱结论，加入计费失败），理由同上 |
| `sizeChecked_bind` | 只检查结果的实现满足契约 | 删去；可满足性由 `charged_outcome`（结果关系对每个状态、计费、检查与操作层结果可满足）、`charged_implements` 与 `RatOp.run_implements` 给出 | 可满足性保留，并扩到实现的义务 |
| `sizeChecked_ratDivOp_zero` | $a/0$ 在任何状态下恰为 `DivisionByZero`，包括 `maxWork = 0` | 删去；`ratDiv_zero_outcome_witness`：计费 1 单位、工作量上限 10 时恰为计费之后的 `DivisionByZero`，即使 `maxIntegerBits = 0`；工作量上限为 0 时恰为计费失败的 `ResourceLimit`，状态不变 | 范围变更（减弱结论）。版本 1 对代码为假，FLD-R12 的反例同样改写 |
| `sizeChecked_witness` | `maxIntegerBits = 1` 时结果 $2$ 只能是 `ResourceLimit`， $2$ 位时可以返回 | 删去；`ratDiv_outcome_witness`：商 $1/2$ 在 $3$ 位时必须返回； $2$ 位时返回与 `ResourceLimit` 都被接受，因为估计为 $3$ 位； $1$ 位时只能是 `ResourceLimit`。`ratDiv_run_witness`：按文档次序的实现在 $3$ 位时返回 $1/2$，在 $2$ 位时报告 `ResourceLimit` | 加强：成功路径有强制值的见证。再审简报建议的“ $2$ 位时恰为 $1/2$”与 `src/number.rs` 矛盾（ $1/2$ 的估计为 $3$ 位），登记的见证用 $3$ 位 |
| 整数幂的大小检查 | 无 | `ratPowEstimate`（ $\lvert n \rvert \cdot \mathit{bits}(a) + 1$）、`ratPowCheck`（指数上限为参数，在求逆之前复核）、`ratBits_pow_le`、`ratPowCheck_not_rejects`、`ratPow_outcome_of_within`；指数超过上限时不返回值（`ratPow_large_exponent_not_returned`），精化把指数上限绑定到 `SizeLimits.maxExponent`；见证 `ratPow_two_thirds`、`ratPow_returned_witness`、`ratPow_exponent_limit_witness`、`ratPow_estimate_witness` | 新增义务；平方步骤的检查只在该估计之上拒绝是精化的义务 |
| 带标签的数域运算 | `NumberField.Tagged.*_eq_error_iff` 只陈述操作层 | 这些陈述不变；新增请求上下文下的 `NumberField.Tagged.add_charged_error`、`NumberField.Tagged.sub_charged_error`、`NumberField.Tagged.mul_charged_error`、`NumberField.Tagged.div_charged_error`、`NumberField.Tagged.charged_mismatch_first`、`NumberField.Tagged.mul_charged_same` 与见证 `sqrtTwo_mismatch_charged`、`sqrtTwo_square_charged`，它们对每个检查成立；陈述的检查 `Polynomials.taggedSumCheck`、`taggedMulCheck`、`taggedDivCheck`（四条不拒绝定理）与见证 `Polynomials.sqrtTwo_square_stated_witness`；第三轮起检查另度量操作数连同其域的存储、扩展 Euclid 求逆的每一步与未约化乘积的存储，分别构造的域以 `Polynomials.taggedSeparateCheck` 度量嵌入的比较，见证另有 `Polynomials.sqrtTwo_div_stated_witness`、`sqrtTwo_unreduced_storage_witness` 与 `sqrtTwo_separate_square_witness`；第四轮起分别构造的域的义务是 `Polynomials.SeparateImplements`（`TaggedOp`、`TaggedOp.apply`、`TaggedOp.estimate`，可满足性 `separateImplements_satisfiable`），对每对所存嵌入证书成立，见证另有 `sqrtTwo_separate_sum_witness` | 新增，不改变旧陈述 |
| 素域的“判零先于计费” | 契约的规则，规格没有陈述 | `ChargedOutcome.uncharged`（没有计费的路径在任何状态下恰为操作层的结果）、`primeInverseOp_zero_uncharged`、`primeInverse_zero_uncharged_witness`、`Polynomials.divRemOutcome_zero_uncharged`、`Polynomials.divRemOutcome_prime_zero_witness`；实现的义务 `Fields.PrimeInverseImplements` 与 `Polynomials.PrimeDivRemImplements`：零操作数与零除数不计费（推论 `Fields.PrimeInverseImplements.zero` 与 `Polynomials.PrimeDivRemImplements.zero_divisor`，可满足性 `Fields.primeInverseImplements_witness` 与 `Polynomials.primeDivRemImplements_witness`，`Fields.primeInverseImplements_excludes_charge_first`） | 新增；规则成为义务是首次再审的意见 |
| 判零的精确性 | 只登记可靠性 `ratIsZero_sound`、`primeIsZero_sound`、`NumberField.isZero_sound`，一律答 `unknown` 的判零也满足 | 新增 `ratIsZero_exact`、`ratIsZero_ne_unknown`、`primeIsZero_exact`、`primeIsZero_ne_unknown`、`NumberField.isZero_exact`、`NumberField.isZero_ne_unknown`；精化的义务是等于这些精确判零 | 加强登记的义务；定义不变 |
| 规范形的定理形式 | `rationals`、`NumberField.canonical`、`densePrime`、`reducedFractions`、`rationalFunctions`、`mvRationalFunctions` 与 `ReducedFraction.interpret` 不被任何登记定理用到，因而不在门的公理审计之内 | 登记 `rationals_unique`、`rationals_complete`、`primeField_complete`、`NumberField.canonical_unique`、`NumberField.canonical_complete`、`Polynomials.densePrime_unique`、`densePrime_complete`、`reducedFractions_unique`、`reducedFractions_complete`、`rationalFunctions_unique`、`rationalFunctions_complete`、`mvRationalFunctions_unique`、`mvRationalFunctions_complete`、`ReducedFraction.interpret_eq_div`、`ReducedFraction.interpret_eq_iff` | 含义不变；这些定义进入公理审计 |
| `Monomials.DivideContract` | 非零除子时，结果是任一满足 `IsOrderedDivision` 的商与余式 | 非零除子时，结果恰为 `orderedDivision m f g`；`σ`、`m`、`K`、`[Field K]` 与 `s` 改为节变量，参数次序不变 | 加强。版本 1 接受置换或交换次序的答案、 $x \div [x, x]$ 的商 $[2, -1]$，以及 $0 \div [1, 1]$ 的 $([1, -1], 0)$；新契约是函数（`divideContract_iff`），它接受的结果版本 1 都接受（`divideContract_isOrderedDivision`） |
| `divideContract_exists`、`divideContract_zero_divisor`、`divideContract_empty` | 基于版本 1 的定义；`divideContract_exists` 的证明取 Mathlib 的 `MonomialOrder.div` | 文本不变，基于新定义：`divideContract_exists` 因而更强（唯一的结果是 `divideOp m f g`），证明不再用 `MonomialOrder.div`；后两条含义不变 | 加强或不变 |
| 有序除法的算法与请求上下文 | 无 | `firstDivisor`、`quotientTerm`、`workSize`、`divisionLoop`、`orderedDivision`、`divide`、`divideOp` 及其定理；`DivideOutcome` 及其定理；陈述的检查 `divideCheck`（`mvSize`、`divisionSteps`、`divideEstimate`）；见证（FLD-R07 所列，含 `divide_ex2_witness`） | 新增 |
| `DivideContract` 与 `division_witness` 的文档注释 | `DivideContract`：“结果不唯一：它依赖除子顺序，不是模理想的标准形”，对版本 1 的契约为假；`division_witness`：“给出商 $y$ 与 $0$ 及余式 $y$” | `DivideContract`：结果是文档算法 `orderedDivision` 的结果，它是有序除法（`divideContract_isOrderedDivision`）而不是模理想的标准形，依赖除子次序（`orderedDivision_depends_on_order`）；`division_witness`：文档的结果满足有序除法的条件，除法恰好返回它由 `orderedDivision_ex2` 陈述 | 再审裁定：文档注释与陈述一致；只改文档注释 |
| 块消元序的见证 | 无 | `Monomials.block_leading_witness` | 新增 |
| `Polynomials.PartialHom` 与命名空间 `PartialHom` 的节变量 | `[Field K] [Field L]` | `[CommRing K] [CommRing L]`；受影响的定义为 `PartialHom.apply`、`PartialHom.ι`、`PartialHom.mapPoly`、`PartialHom.ofRingHom`、`PartialHom.applyOp`、`PartialHom.mapPolyOp`，17 条登记定理的结论文字不变而前提更弱 | 推广：包含生产中的 `IntegerResidues`（ $\mathbb Z \to \mathbb F_p$）与 `MultiPolynomial::constant`；每条新陈述蕴含旧陈述 |
| `PartialHom.applyOp`、`PartialHom.mapPolyOp`、`PartialHom.applyOp_ne_error`、`PartialHom.mapPolyOp_ne_error` 的文档注释 | “应用部分同态从不是错误”“映射多项式从不是错误” | 任何元素或多项式都不使映射成为错误，定义域外是结果状态；陈述只涉及映射本身的结果，不涉及请求上下文的失败 | 陈述不变；请求上下文下由 `mapCheck`、`PartialHom.applyOutcome_*` 与 `PartialHom.mapPolyOutcome_*` 陈述 |
| 全同态的像与生产中的边 | 无 | `PartialHom.ofRingHom_apply`、`PartialHom.ofRingHom_mapPoly_eq`、`PartialHom.ofRingHom_applyOp`、`PartialHom.ofRingHom_mapPolyOp`；`intResidues`、`mvConstants` 及其见证；第四轮另有 `ratCoefficients`（`RationalCoefficients`）、`narrowingOp` 与 `rationalValuesOp`（`Narrowing`、`RationalValues`）、它们的检查 `ratCoefficientsCheck`、`narrowingCheck` 与 `rationalValuesCheck`（各有不拒绝定理）与必须返回的见证 | 新增 |
| 单变量带余除法在请求上下文下 | `divRemOp` 只陈述操作层 | `divRemOp` 不变；新增 `DivRemOutcome` 及其定理与见证；文档长除法 `longDivide` 与陈述的检查 `ratDivRemCheck`、`primeDivRemCheck`、`fieldDivRemCheck`（数域上的多项式），见证 `ratDivRem_witness`、`primeDivRem_witness`、`fieldDivRem_stated_witness` | 新增 |
| 多元首一 GCD 与请求上下文下的 GCD | 无，也没有列为未覆盖 | `mvMonic`、`mvMonicGcd`、`MvGcdContract` 及其定理与见证；请求上下文下有理数、数域上多项式与多元 GCD 的检查 `ratGcdCheck`、`fieldGcdCheck`、`mvGcdCheck`（分解路径以 `mvFactorEstimate` 度量，`MvGcdWords` 的机器字区域可以拒绝每个值）及其见证 | 新增 |
| 分式域 | 没有见证 | 零为 $0/1$（`rationalFunctions_zero`、`mvRationalFunctions_zero`）、约分的形式（`isRelPrime_cofactors`、`mvRationalFunctions_cancel`、`mvRationalFunctions_one_div`）与 FLD-R10 的见证 | 新增 |
| 多元存储形式的首项 | 无 | `sparseMvPoly_leading` | 新增；存储形式的含义不变 |
| 模块依赖 | `Polynomials` 不导入 `Monomials` | `Polynomials` 导入 `Monomials`（见证用到 `Monomials.lex` 与 `Monomials.grlex`）与 `AlgebraicNumbers`（分别构造的数域的检查用到 `ComplexCert` 与 `AlgebraicLimits`），`Monomials` 不得导入 `Polynomials`，`AlgebraicNumbers` 只导入 `Fields` | 依赖变化 |
| 代数数 | 没有规格；提案以“证书不唯一”把它列为未覆盖 | 新模块 `Casxi.Spec.AlgebraicNumbers` 与新需求 FLD-R13：运算的义务 `AlgebraicNumbers.ImplementsContract` 在任何状态与上限之前固定证书，`AlgebraicNumbers.ChargedContract` 是它在单个状态下的推论；尺寸检查 `AlgebraicNumbers.algCheck` 由陈述的度量构成，库检查的每个中间量都有度量（有理路径精确，无理路径为粗界）；`compare` 与 `mathematically_equals` 有请求上下文下的成功义务（蕴含部分正确性），最小多项式以族形式陈述，求值对每个所存嵌入证书陈述，判零满足 `Fields.Implements`，`from_rational` 在 `RealCert.fromRationalCheck` 与 `ComplexCert.fromRationalCheck` 下满足 `Fields.Implements`（第四轮）；复数最小多项式、数域元素的求值与细化有契约 | 负责人决定在本版本规定；“证书不唯一”只排除 `Canonical`，不妨碍以 $\mathbb R$ 与 $\mathbb C$ 中的值解释；义务的形式按首次再审的意见确定，度量按第二次再审之后负责人的决定写出 |
| 其余计划中的系数域 | 无理由地列为 cas/0.5/F01 后续任务的约束 | 由 cas/0.5/V02/T04（本提案的后续版本）规定，是 cas/0.5/F01/T06–T08 与 cas/0.5/V02/T03 的验收依赖 | 负责人决定；计划已登记 |
| 只改文档注释 | — | `Fields`：模块文档注释（三层运算，不含提案编号）、`FieldError`、“Errors of the operation layer”与“Accounting”两节、`NumberField.Tagged.*_eq_error_iff` 与 `NumberField.Tagged.div_mismatch_first`（写明“在操作层”）、请求上下文一节的引言，以及原先把有序除法称为有多种结果的契约的一节说明（改为代数数）；`Monomials`：模块文档注释；`Polynomials`：`PartialHom.ofRingHom`（“整个域”改为“整个环”）、部分同态一节的说明（交换环，请求上下文经 `Fields.ChargedOutcome` 进入）、`mvRationalFunctions`（引用见证）、存储表示一节的说明（条目不变式是精化的表示不变式）与模块文档注释；`Fields` 另新增导入 `Mathlib.Data.Nat.Size` | 陈述不变 |
| FLD-R01 的存储表示 | 以 `sparsePoly`、`sparseMvPoly` 为 `BTreeMap` 形式唯一性的规格 | `BTreeMap` 形式的条目不变式写入需求，是精化的表示不变式，列为规格未覆盖 | 范围变更（删去规格未陈述的覆盖）。两者的规范谓词为 `True`，不陈述条目不变式 |
| FLD-R04 的主元句 | “主元选取只使用答案为 no 的元素”，引 `Tri.pivot_ne_zero` | 只说答案为 no 的元素非零，主元的选取规则不属于本需求；新增判零的精确性 | 范围变更（删去未陈述的声明）。`Tri.pivot_ne_zero` 不约束主元的选取；主元规则留在契约，骨架的组合由 cas/0.5/V02/T03 承担 |
| FLD-R11 | “操作层的 `applyOp` 与 `mapPolyOp` 从不报告错误”；部分同态要求域 | 定义域外的元素从不是错误；请求上下文下只有计费失败与映射陈述的检查可以失败；部分同态在交换环之间 | 范围变更（需求文字减弱）：与代码一致，映射对象返回 `Result<MapResult>`，计费与容器的检查可以失败 |
| FLD-R12 | 保守预检“可以对本可容纳的结果提前报告 `ResourceLimit`”，没有限制；反例“ $a/0$ 在任何上限下都报告 `DivisionByZero`”；表后的“FLD-R12 的澄清”一段 | 只在陈述的估计超过上限时可以提前报告，给出有理数的估计；反例分为工作量充足与无剩余工作量两种情形；计费不依赖上限写入需求；澄清一段删去，内容并入本表 `SizeChecked.domain_first` 与 `sizeChecked_ratDivOp_zero` 两行；检查由陈述的度量构成，操作数超过上限时不返回值；计费量不受规格约束，成功只在预算覆盖它们时才有保证；检查另度量库检查的存储与变量名，库所做的每个检查都有陈述的度量（没有闭式的以粗界陈述），只在度量超过上限或机器字界不成立时可以拒绝；第二轮写入的“度量没有覆盖的存储不容许 `ResourceLimit`，精化以前提陈述它们在上限内”在第三轮删去 | 预检的限制与计费不依赖上限是加强；反例的改写是范围变更（需求文字减弱）：版本 1 的反例在工作量耗尽时为假，`src/number.rs` 在判零之前计费 |
| FLD-R06、FLD-R07、FLD-R09、FLD-R10 | FLD-R07 以 `division_witness` 为结果依赖次序的见证；FLD-R06、FLD-R10 的例子没有登记的见证；FLD-R09 只有单变量 | 引用新的见证与多元 GCD；FLD-R07 由等式见证两个除子次序 | 再审裁定 |
| 设计说明中 `BTreeMap` 模型的前提 | “以 `Monomials.total` 与 `antisymm` 为前提，这两条已在规格中证明而不是假设” | 两者讲的是 Mathlib 的序；`Monomial::cmp` 只在键不变式成立时与之一致；`monomial-orders` 以不变式为假设，精化须对存储的键建立它们 | 删去多于陈述的说法 |
| 未覆盖部分 | 含 Algebraic numbers、“确定性与计费不依赖上限”与“输入复核”，各项没有理由 | 删去这三项（已陈述）；新增“存储条目”“检查的参数”“粗界”与代数数的其余部分；第二轮曾新增的“陈述度量之外的存储”与代数数中间对象没有度量的缺口在第三轮删去（都已陈述）；保留以外的复最小多项式不再列为未覆盖；每项给出理由或承担的任务 | 再审裁定 |
| 变异负例 | 没有除子次序的变异 | 增加反转除子次序、在估计不超过上限时报告 `ResourceLimit`、陈述检查下总报 `ResourceLimit`（包括数域除法、分别构造的数域的积与和、各 GCD、`FieldPolynomial` 的带余除法、映射对象、`from_rational`、求值与无理部分上的复运算）、返回指数超过上限的幂、素域先计费再判零、按状态或预算选取代数数证书、总是失败的比较与代数数的其余变异；规格不能检出的变异（固定过大证书、计费过多、粗界区域内的过度拒绝、跳过陈述为估计的检查、机器字区域、退化的上限与参数、没有陈述的运算）列明，见 [规格不能检出的变异](#规格不能检出的变异) | 再审裁定；跳过未约化乘积的存储检查在第三次再审之后改列为不能检出 |
| 第二次再审列为范围变更的五项 | — | 陈述度量之外的存储、`FieldPolynomial` 带余除法没有检查、GCD 没有请求上下文的陈述、`compare` 与 `mathematically_equals` 只有部分正确性、复数消元次数为上界：都已陈述，不作范围变更 | 负责人决定（第二次再审之后） |
| 粗界 | — | 没有操作数闭式的量以由操作数的度量算出的界陈述，比库容许更多的 `ResourceLimit`（[粗界与库阈值](#粗界与库阈值)，含有序除法与长除法的步骤合并项数的过度近似）；其中 $\sqrt 2 + \sqrt 3$（ $19591$ 位，库自 $18$ 位）与 $3 + 4i$ 的最小多项式（ $5037$ 位，库自 $7$ 位）这两个文档的例子，以及无理部分上的复运算 $1/(\sqrt 2 + i)$（ $4649$ 位，库自 $14$ 位）与 $(\sqrt 2 + i) + (\sqrt 2 + i)$（ $19591$ 位，库自 $10$ 位）的阈值高于默认的 `max_integer_bits`（ $4096$ 位），默认上限下义务不强制这些结果 | 范围说明：负责人决定容许粗而可靠的界并在本表列出；第三次再审之后负责人另接受粗阈值高于默认上限，包括文档的例子与无理部分上的复运算，收紧留给 cas/0.5/V02/T05；在库阈值与粗界之间报告 `ResourceLimit` 的实现满足义务，规格不能检出 |
| 陈述为估计的检查 | — | 估计超过上限只容许 `ResourceLimit`，不禁止返回值，跳过陈述为估计一部分的中间检查（数域乘积未约化的存储、分解单元、Sturm 链）的实现满足义务，在库报告 `ResourceLimit` 处返回值 | 范围说明：负责人决定（第三次再审之后）列为规格不能检出的变异，结果关系不变 |

casxi-cas 的契约 `docs/conventions/coefficient-fields.md` 随版本 2 改了这些规则：Ordered division 写出文档算法；Error priorities 第 3 条与 Accounting 的 Size limits 写明保守预检只在陈述的估计超过上限时可以拒绝放得下的结果，给出有理数与整数幂的估计以及多项式、数域与代数数运算的估计，并写明操作数超过上限时不返回值；Error priorities 第 1 条写明素域实现对零操作数与零除数不计费；Accounting 的 Determinism 写明代数数在所有上限、预算与观测下返回同一证书，Amounts 写明契约不给计费量上界；Algebraic numbers 写出证书的有效性，并新增 Minimal polynomial、Evaluation、Request context 与 Stored size。Domains 表给出 `AlgebraicNumbers.RealCert` 与 `AlgebraicNumbers.ComplexCert`（不是规范形）；Specification correspondence 的引言写出由度量构成的检查与 `AlgebraicNumbers.ImplementsContract`，各行覆盖四个模块与三层运算，新增请求上下文下的运算、确定性、有理数结果大小、素域例外、代数数各行与代数数的尺寸检查一行；未覆盖部分新增 Stored entries、Storage that the measures leave out 与代数数的其余部分（含中间对象的缺口），删去确定性、输入复核、关于 `SizeChecked` 文档注释的说明与保留之外的复最小多项式。第三轮另改了这些规则：Accounting 的 Size limits 写出存储（节点、字节与变量名）、扩展 Euclid 的步骤、未约化乘积的存储、代数数与分别构造的域的度量以及机器字界；Algebraic numbers 新增 Refinement，改写 Not canonical、Evaluation、Request context 与 Stored size（每个中间量的度量与粗界的例子）；Specification correspondence 的引言写出 `Fields.SizeCheck.before` 与唯一结果的族形式，数域、带余除法、数域上的带余除法与 GCD、GCD、有序除法、映射与代数数各行补上新的定义与定理；未覆盖部分以 Parameters of the checks 与 Coarse stated bounds 取代 Storage that the measures leave out，Algebraic numbers beyond their values 删去中间对象的缺口，新增固定过大证书的说明。第四轮另改了这些规则：Algebraic numbers 的 Minimal polynomial 写明 $3 + 4i$ 的例子在默认上限下不被强制，Request context 标出高于默认上限的阈值并写出 `from_rational` 的检查；Error priorities 第 1 条写出复数倒数与商的例外，第 3 条引用它；Accounting 的 Size limits 给出默认尺寸上限内达到机器字区域的例子；Map objects 点名 `Narrowing`、`RationalValues` 与 `RationalCoefficients` 的规格名与检查；Specification correspondence 的引言写出 `Polynomials.SeparateImplements` 与“估计不禁止返回值”，映射与代数数各行补上新的定义与定理；未覆盖部分的 Algebraic numbers beyond their values 点名 `ComplexAlgebraic::new`、`from_real` 与 `evaluate_complex`、`evaluate_algebraic` 各入口，The homomorphism graph 点名新的映射见证，Parameters of the checks 说明分别构造的域所存的证书不是参数并给出机器字区域的例子，Coarse stated bounds 标出高于默认上限的阈值、补上 $\sqrt 2 + i$ 的两个运算与除法步骤合并项数的过度近似、把 `FieldPolynomial` 的数改为证明中的上界并删去集成者样本的比值，新增 Checks stated as estimates。

### 已登记定义的新旧文字

`Casxi.Spec.Fields`，版本 1 的大小契约（删去）：

```lean
def SizeChecked (s : State) (r out : Except FieldError ℚ) : Prop :=
  match r with
  | .error e => out = .error e
  | .ok q => out = checkBits s q ∨ out = .error .resourceLimit
```

版本 2 的结果关系与实现的义务：

```lean
inductive OpError where
  | context (failure : Failure)
  | field (error : FieldError)
  deriving DecidableEq, Repr

structure SizeCheck (α : Type*) where
  inputsAbove : Prop
  estimateAbove : Prop
  above : α → Prop

def SizeCheck.Rejects {α : Type*} (c : SizeCheck α) : Except FieldError α → Prop
  | .error _ => c.inputsAbove
  | .ok a => c.inputsAbove ∨ c.estimateAbove ∨ c.above a

def ChargedOutcome {α : Type*} (s : State) (charges : List (ℕ × Observations))
    (check : SizeCheck α) (domain : Except FieldError α) : Except OpError α × State → Prop
  | (.ok a, t) =>
    domain = .ok a ∧ ¬check.inputsAbove ∧ ¬check.above a ∧ chargeMany s charges = (none, t)
  | (.error (.field e), t) =>
    (domain = .error e ∧ chargeMany s charges = (none, t)) ∨
      (e = .resourceLimit ∧ check.Rejects domain ∧
        ∃ pre, pre <+: charges ∧ chargeMany s pre = (none, t))
  | (.error (.context f), t) => chargeMany s charges = (some f, t)

def Implements (amounts : List ℕ) (check : Limits → SizeCheck α) (domain : Except FieldError α)
    (run : State → (ℕ → Observations) → Except OpError α × State) : Prop :=
  (∀ s obs, ChargedOutcome s (chargesOf obs amounts 0) (check s.limits) domain (run s obs)) ∧
    ∀ s obs a t W, run s obs = (.ok a, t) → t.work ≤ W →
      run (withBudget s W) obs = (.ok a, withBudget t W)
```

有理数的检查是 `RatOp.check op l a b := ⟨False, l.maxIntegerBits < op.estimate a b, fun q => l.maxIntegerBits < ratBits q⟩`，`RatOp.Outcome op s charges a b := ChargedOutcome s charges (op.check s.limits a b) (op.exact a b)`。删去的六条定理与替代如下：

```lean
-- 版本 1
theorem SizeChecked.ok_within {s : State} {r : Except FieldError ℚ} {q : ℚ}
    (h : SizeChecked s r (.ok q)) : r = .ok q ∧ ratBits q ≤ s.limits.maxIntegerBits
theorem SizeChecked.domain_first (s : State) (e : FieldError) (out : Except FieldError ℚ) :
    SizeChecked s (.error e) out ↔ out = .error e
theorem SizeChecked.oversized (s : State) (q : ℚ) (out : Except FieldError ℚ)
    (h : s.limits.maxIntegerBits < ratBits q) :
    SizeChecked s (.ok q) out ↔ out = .error .resourceLimit
theorem sizeChecked_bind (s : State) (r : Except FieldError ℚ) :
    SizeChecked s r (r.bind (checkBits s))
theorem sizeChecked_ratDivOp_zero (s : State) (a : ℚ) (out : Except FieldError ℚ) :
    SizeChecked s (ratDivOp a 0) out ↔ out = .error .divisionByZero
theorem sizeChecked_witness :
    (∀ out, SizeChecked (initial ⟨10, 1, 0, 0, 0, 0⟩ false) (.ok 2) out ↔
      out = .error .resourceLimit) ∧
      SizeChecked (initial ⟨10, 2, 0, 0, 0, 0⟩ false) (.ok 2) (.ok 2)

-- 版本 2
theorem RatOp.outcome_ok {op : RatOp} {s t : State} {charges : List (ℕ × Observations)}
    {a b c : ℚ} (h : op.Outcome s charges a b (.ok c, t)) :
    op.exact a b = .ok c ∧ ratBits c ≤ s.limits.maxIntegerBits
theorem ChargedOutcome.domain_first {e : FieldError} {out : Except OpError α}
    (he : domain = .error e) (h : ChargedOutcome s charges check domain (out, t)) :
    (out = .error (.field e) ∧ chargeMany s charges = (none, t)) ∨
      (∃ f, out = .error (.context f)) ∨
      (check.inputsAbove ∧ out = .error (.field .resourceLimit))
theorem RatOp.outcome_oversized {op : RatOp} {s t : State} {charges : List (ℕ × Observations)}
    {a b c : ℚ} {out : Except OpError ℚ} (he : op.exact a b = .ok c)
    (hb : s.limits.maxIntegerBits < ratBits c) (h : op.Outcome s charges a b (out, t)) :
    out = .error (.field .resourceLimit) ∨ ∃ f, out = .error (.context f)
theorem charged_outcome (s : State) (charges : List (ℕ × Observations)) (check : SizeCheck α)
    (domain : Except FieldError α) :
    ChargedOutcome s charges check domain (charged s charges check domain)
-- 以及 charged_implements、RatOp.run_implements；
-- ratDiv_zero_outcome_witness 与 ratDiv_outcome_witness、ratDiv_run_witness 的陈述见上表
```

`Casxi.Spec.Monomials`，有序除法的契约：

```lean
-- 版本 1
def DivideContract {K : Type*} [Field K] {s : ℕ} (f : MvPolynomial σ K)
    (g : Fin s → MvPolynomial σ K)
    (result : Except Fields.FieldError ((Fin s → MvPolynomial σ K) × MvPolynomial σ K)) :
    Prop :=
  ((∃ i, g i = 0) → result = .error .divisionByZero) ∧
    ((∀ i, g i ≠ 0) → ∃ q r, result = .ok (q, r) ∧ IsOrderedDivision m f g q r)

-- 版本 2（σ、m、K、[Field K] 与 s 为节变量）
def DivideContract (f : MvPolynomial σ K) (g : Fin s → MvPolynomial σ K)
    (result : Except Fields.FieldError ((Fin s → MvPolynomial σ K) × MvPolynomial σ K)) :
    Prop :=
  ((∃ i, g i = 0) → result = .error .divisionByZero) ∧
    ((∀ i, g i ≠ 0) → result = .ok (orderedDivision m f g))

noncomputable def divisionLoop (g : Fin s → MvPolynomial σ K) (q : Fin s → MvPolynomial σ K)
    (r w : MvPolynomial σ K) : (Fin s → MvPolynomial σ K) × MvPolynomial σ K :=
  open Classical in
  if w = 0 then (q, r)
  else
    match hi : firstDivisor m g (m.degree w) with
    | .some i =>
      divisionLoop g (q + Pi.single i (quotientTerm m w (g i))) r
        (w - quotientTerm m w (g i) * g i)
    | .none => divisionLoop g q (r + m.leadingTerm w) (w - m.leadingTerm w)
termination_by WellFounded.wrap (wellFounded_lt (α := WithBot m.syn)) (workSize m w)

noncomputable def orderedDivision (f : MvPolynomial σ K) (g : Fin s → MvPolynomial σ K) :
    (Fin s → MvPolynomial σ K) × MvPolynomial σ K :=
  divisionLoop m g 0 0 f
```

其中 `firstDivisor m g d` 是 `Fin.find?` 找到的第一个满足 `g i ≠ 0 ∧ m.degree (g i) ≤ d` 的下标，`quotientTerm m w b := monomial (m.degree w - m.degree b) (m.leadingCoeff w / m.leadingCoeff b)`。

`Casxi.Spec.Polynomials`，部分同态：

```lean
-- 版本 1
structure PartialHom (K L : Type*) [Field K] [Field L] where
  domain : Subring K
  map : domain →+* L
variable {K L : Type*} [Field K] [Field L] (φ : PartialHom K L)

-- 版本 2
structure PartialHom (K L : Type*) [CommRing K] [CommRing L] where
  domain : Subring K
  map : domain →+* L
variable {K L : Type*} [CommRing K] [CommRing L] (φ : PartialHom K L)
```

前提变弱而结论文字不变的 17 条登记定理是 `Polynomials.PartialHom.apply_none_iff`、`PartialHom.apply_zero`、`PartialHom.apply_one`、`PartialHom.apply_add`、`PartialHom.apply_mul`、`PartialHom.mem_rangeS_iff`、`PartialHom.mapPoly_none_iff`、`PartialHom.mapPoly_eq_some_iff`、`PartialHom.mapPoly_add`、`PartialHom.mapPoly_mul`、`PartialHom.ofRingHom_mapPoly`、`PartialHom.applyOp_ne_error`、`PartialHom.applyOp_eq_notInDomain_iff`、`PartialHom.applyOp_eq_mapped_iff`、`PartialHom.mapPolyOp_ne_error`、`PartialHom.mapPolyOp_eq_notInDomain_iff` 与 `PartialHom.mapPolyOp_eq_mapped_iff`。请求上下文下的包装都是新定义，不改变旧陈述：

```lean
-- Casxi.Spec.Monomials
def DivideOutcome (f : MvPolynomial σ K) (g : Fin s → MvPolynomial σ K) (st : State)
    (charges : List (ℕ × Observations))
    (check : SizeCheck ((Fin s → MvPolynomial σ K) × MvPolynomial σ K)) :
    Except OpError ((Fin s → MvPolynomial σ K) × MvPolynomial σ K) × State → Prop :=
  ChargedOutcome st charges check (divideOp m f g)

-- Casxi.Spec.Polynomials
def DivRemOutcome (a b : K[X]) (s : State) (charges : List (ℕ × Observations))
    (check : SizeCheck (K[X] × K[X])) : Except OpError (K[X] × K[X]) × State → Prop :=
  ChargedOutcome s charges check (divRemOp a b)

def mapCheck {α : Type*} (l : Casxi.Spec.Context.Limits) (sl : Fields.SizeLimits)
    (input : Fields.Size) (image : α → Fields.Size) : Fields.SizeCheck (MapResult α) :=
  Fields.SizeCheck.ofSizes l sl input ⊥ (MapResult.size image)

-- Casxi.Spec.AlgebraicNumbers
def ChargedContract {C : Type*} (contract : Except FieldError C → Prop) (s : State)
    (charges : List (ℕ × Observations)) (check : SizeCheck C) (out : Except OpError C × State) :
    Prop :=
  ∃ r, contract r ∧ ChargedOutcome s charges check r out

def ImplementsContract {C ι : Type*} (contract : Except FieldError C → Prop) (amounts : List ℕ)
    (check : ι → Limits → SizeCheck C)
    (run : ι → State → (ℕ → Observations) → Except OpError C × State) : Prop :=
  ∃ r, contract r ∧ ∀ x, Implements amounts (check x) r (run x)
```

本节中 `ChargedOutcome` 的返回值分支与 `mapCheck` 是第二轮修订的文字，`ImplementsContract` 是第三轮把上限的索引推广到任意类型之后的文字；此前的文字见下两节。

### 首次再审之后的修订

本节记录第二轮修订（casxi-cas `abc7d44`，本提案 `12d893b`）。其中“度量没有覆盖的存储与代数数的中间对象是记明的例外”等说法与当时的代数数检查已由第三轮修订取代，见 [第二次再审之后的修订](#第二次再审之后的修订)。

版本 2 的首次独立再审（2026-10-18，需求视角与 Lean 严格性视角各一名审查者，复核者交叉核对）审查 casxi-cas `verify/field-spec-v2` 的 `1a07f20` 与本提案当时的文本，结论为不接受。两项主要意见：有理数与有理数整数幂以外，每个请求上下文关系的大小检查都是精化选定的自由参数，有序除法、带余除法、映射、带标签的数域运算与代数数因而都被总报 `ResourceLimit` 的实现满足；`AlgebraicNumbers.ChargedContract` 在每个状态中另选证书，在检查结果证书时对每个无理值都容许 `ResourceLimit`，代数数也没有确定性的义务。次要意见：素域判零先于计费不是义务；`inputsAbove` 容许返回值；请求上下文下没有整数幂的见证；复数最小多项式与 `evaluate_embedding` 没有契约；计费量无界而 `Implements` 的文档注释说得更多；计划行与状态页过时；细项是判零与比较在 Rust 中计费而在规格中是纯函数。修订采用复核者给出的方案：检查由陈述的度量构成，而不是把自由的检查记为范围变更；代数数的义务在任何状态之前固定结果，而不是只在每个被证明的结果都被拒绝时才容许 `ResourceLimit`。

修订后的已登记定理：`Casxi.Spec.Fields` 由 145 条变为 176 条，`Casxi.Spec.Monomials` 由 84 条变为 93 条，`Casxi.Spec.Polynomials` 由 116 条变为 144 条，`Casxi.Spec.AlgebraicNumbers` 由 90 条变为 134 条；四个模块由 435 条变为 547 条（新增 112 条：`Fields` 31 条、`Monomials` 9 条、`Polynomials` 28 条、`AlgebraicNumbers` 44 条，其中 16 条是代数数各检查的不拒绝定理），全部 13 个规格模块由 1491 条变为 1603 条。没有删去声明，也没有删去或减弱登记定理；新增定理的文档注释都以 `Feature: <功能 ID>.` 开头，只依赖 `propext`、`Classical.choice` 与 `Quot.sound`。其他规格与证明用到的名称（`Fields.chargeMany`、`chargeMany_valid`、`chargeMany_limits`、`chargeMany_work_bounded`、`Tri` 与 `Tri.Sound`、`Fraction`、`Polynomials.divRemOp`、`densePrime` 与 `Monomials` 的各个序）的文字与含义不变。

| 项 | 首次再审时 | 修订后 | 性质 |
| --- | --- | --- | --- |
| `Fields.ChargedOutcome` 的返回值分支 | `domain = .ok a ∧ ¬check.above a ∧ chargeMany s charges = (none, t)` | 另要求 `¬check.inputsAbove`：操作数超过检查的上限时不返回值；错误分支不变 | 含义改变，容许的结果更少。建立在它之上的关系文字不变而容许的结果随之更少：`Fields.Implements`、`Fields.RatOp.Outcome`、`Monomials.DivideOutcome`、`Polynomials.DivRemOutcome`、映射的结果关系、`Fields.NumberField.Tagged` 的 `*_charged` 关系与 `AlgebraicNumbers.ChargedContract`。`RatOp.check` 的 `inputsAbove` 为 `False`，有理数的登记陈述不变；以这些关系为前提的登记定理文字不变而仍成立，对实现的约束因此不减弱 |
| `Fields.charged` | 返回值在 `check.above a` 时改报 `ResourceLimit` | 在 `check.inputsAbove ∨ check.above a` 时改报 | 随结果关系改变，`charged_outcome` 仍成立 |
| `Polynomials.mapCheck` | 参数是任意命题 `inputsAbove` 与 `above`，没有估计 | 参数是上限 `l`、尺寸上限 `sl`、输入的度量 `input` 与像的度量 `image`，定义为 `Fields.SizeCheck.ofSizes l sl input ⊥ (MapResult.size image)` | 含义改变：自由的命题改为陈述的度量 |
| `Fields.ChargedOutcome.ok` | 结论为操作层的结果、不超过上限、计费成功与最终工作量 | 结论末尾另加 `¬check.inputsAbove` | 加强 |
| `Polynomials.PartialHom.applyOutcome_notInDomain`、`PartialHom.mapPolyOutcome_notInDomain` | 对 `mapCheck inputsAbove above` 陈述，第三种情形为 `inputsAbove` 且结果是 `ResourceLimit` | 对 `mapCheck l sl input image` 陈述，第三种情形为 `¬input.Within l sl` 且结果是 `ResourceLimit` | 随 `mapCheck` 改写，其余情形不变 |
| `Polynomials.intReductionSeven_outside_charged` | 对任意 `above : ZMod 7 → Prop` 以 `mapCheck False above` 陈述 | 对任意 `l`、`sl` 与 `image : ZMod 7 → Size` 以 `mapCheck l sl ⊥ image` 陈述，两个等价不变 | 随 `mapCheck` 改写 |
| `AlgebraicNumbers.chargedContract_certifies_ok` | 结论为证书有效、值为期望值、不超过上限与计费成功 | 结论末尾另加 `¬check.inputsAbove` | 加强 |
| 代数数运算的义务 | 单个状态下的关系 `ChargedContract`，即 `∃ r, contract r ∧ ChargedOutcome s charges check r out`，结果在每个状态中另选 | `AlgebraicNumbers.ImplementsContract`：结果在任何状态与任何尺寸上限之前固定，在每组尺寸上限下满足 `Fields.Implements`；`ChargedContract` 只是推论（`ImplementsContract.chargedContract`），它与 `chargedContract_certifies_of_within` 的文档注释如此说明，陈述不变；登记 `ImplementsContract.budget`、`ImplementsContract.ok_eq`、`ImplementsContract.eq_of_calm`、`ImplementsContract.eq_of_sizes`、`ImplementsContract.not_alwaysRejects`、可满足性 `implementsContract_charged`，以及无理结果在证书度量的检查下必须返回的见证 `sqrtTwo_reciprocal_must_return` | 义务加强（Lean 文字没有改变旧陈述） |
| 有理数以外的大小检查 | 每个运算的检查是精化选定的自由参数 | 由 `Fields.SizeCheck.ofSizes` 从陈述的度量构成：`Monomials.divideCheck`；`Polynomials.ratDivRemCheck`、`primeDivRemCheck`、`intResiduesCheck`、`mvConstantsCheck`、`taggedSumCheck`、`taggedMulCheck`、`taggedDivCheck` 与新的 `mapCheck`；代数数各入口的检查（FLD-R13 所列）；每个检查有不拒绝定理，每类运算有非平凡检查下必须返回的见证 | 义务加强。通用关系 `DivideOutcome`、`DivRemOutcome` 与 `NumberField.Tagged` 的 `*_charged` 关系保留检查参数，它们的定理对每个检查成立；运算的义务是陈述的检查。度量没有覆盖的存储与代数数的中间对象是记明的例外 |
| 素域判零先于计费 | 只有关于没有计费的路径（`charges = []`）的定理 | 义务 `Fields.PrimeInverseImplements` 与 `Polynomials.PrimeDivRemImplements`：零操作数与零除数不计费，`primeDivRemCheck x l a 0` 为 `Fields.SizeCheck.unbounded`；推论在任何状态下都是 `invariant` 或 `DivisionByZero` | 义务加强 |
| 整数幂在请求上下文下的见证 | 只有操作层的 `fraction_witness` | `Fields.ratPow_two_thirds`、`ratPow_returned_witness`、`ratPow_exponent_limit_witness`、`ratPow_estimate_witness`、`ratPow_large_exponent_not_returned`；精化把 `ratPowCheck` 的指数上限绑定到 `SizeLimits.maxExponent` | 新增 |
| 复数最小多项式与求值 | 保留之外的复最小多项式列为未覆盖；`evaluate_embedding` 只有存在性定理 | `AlgebraicNumbers.ComplexCert.minimalPolynomial`（保留的多项式，否则为值的 `minpoly ℚ`）与 `NumberFieldEmbedding.EvaluateContract`，及其定理与见证 | 新增 |
| 判零与比较在请求上下文下 | 纯函数，没有精化义务 | 判零满足 `Fields.Implements`，检查为 `AlgebraicNumbers.testCheck`；`compare` 与 `mathematically_equals` 满足部分正确性 `AlgebraicNumbers.PartialAnswer` | 新增义务；比较只陈述部分正确性，因为细化区间的检查没有陈述度量 |
| 计费量的说明 | `Implements` 的文档注释说总是失败的运算不满足它 | 删去这句；`Implements` 与 `ImplementsContract` 的文档注释和契约写明计费量由实现给出、规格不给上界，成功只在预算覆盖它们时才有保证，计费过多的实现满足义务而从不返回 | 只改文档注释，删去多于陈述的说法 |
| 只改文档注释 | — | `Fields`：模块文档注释、请求上下文一节（有多个结果的契约写成 `∃ r, contract r ∧ ∀ x, Implements amounts (check x) r (run x)` 并引用 `AlgebraicNumbers.ImplementsContract`）、`SizeCheck`、`ChargedOutcome.ok`、`charged`、`Implements`，以及有理数、素域与数域各节的引言；`Monomials` 与 `Polynomials`：模块文档注释、各节引言与 `intReductionSeven_outside_charged` 的文档注释（陈述的改变见上）；`AlgebraicNumbers`：模块文档注释、请求上下文一节、`ChargedContract`、`chargedContract_certifies_ok`、`chargedContract_certifies_of_within`，以及引用各检查定理的尺寸一节 | 陈述不变 |

改变的已登记文字，首次再审时与修订后：

```lean
-- Casxi.Spec.Fields，ChargedOutcome 的返回值分支（错误分支不变）
  | (.ok a, t) => domain = .ok a ∧ ¬check.above a ∧ chargeMany s charges = (none, t)
-- 修订后
  | (.ok a, t) =>
    domain = .ok a ∧ ¬check.inputsAbove ∧ ¬check.above a ∧ chargeMany s charges = (none, t)

-- Casxi.Spec.Fields，charged 的返回值情形
    | .ok a => if check.above a then (.error (.field .resourceLimit), t) else (.ok a, t)
-- 修订后
    | .ok a =>
      if check.inputsAbove ∨ check.above a then (.error (.field .resourceLimit), t) else (.ok a, t)

-- Casxi.Spec.Fields
theorem ChargedOutcome.ok {a : α} (h : ChargedOutcome s charges check domain (.ok a, t)) :
    domain = .ok a ∧ ¬check.above a ∧ chargeMany s charges = (none, t) ∧
      t.work = s.work + (charges.map Prod.fst).sum
-- 修订后
theorem ChargedOutcome.ok {a : α} (h : ChargedOutcome s charges check domain (.ok a, t)) :
    domain = .ok a ∧ ¬check.above a ∧ chargeMany s charges = (none, t) ∧
      t.work = s.work + (charges.map Prod.fst).sum ∧ ¬check.inputsAbove

-- Casxi.Spec.Polynomials
def mapCheck {α : Type*} (inputsAbove : Prop) (above : α → Prop) :
    Fields.SizeCheck (MapResult α) where
  inputsAbove := inputsAbove
  estimateAbove := False
  above
    | .mapped a => above a
    | .notInDomain => False
-- 修订后
def mapCheck {α : Type*} (l : Casxi.Spec.Context.Limits) (sl : Fields.SizeLimits)
    (input : Fields.Size) (image : α → Fields.Size) : Fields.SizeCheck (MapResult α) :=
  Fields.SizeCheck.ofSizes l sl input ⊥ (MapResult.size image)

-- Casxi.Spec.Polynomials（PartialHom.mapPolyOutcome_notInDomain 同样改写，
-- 以 image : L[X] → Size 与前提 hp : ∃ n, p.coeff n ∉ φ.domain 陈述 φ.mapPolyOp p）
theorem applyOutcome_notInDomain {inputsAbove : Prop} {above : L → Prop} {x : K}
    (hx : x ∉ φ.domain) {out : Except OpError (MapResult L)}
    (h : ChargedOutcome s charges (mapCheck inputsAbove above) (φ.applyOp x) (out, t)) :
    (out = .ok .notInDomain ∧ chargeMany s charges = (none, t)) ∨
      (∃ f, out = .error (.context f) ∧ chargeMany s charges = (some f, t)) ∨
      (inputsAbove ∧ out = .error (.field .resourceLimit))
-- 修订后
theorem applyOutcome_notInDomain {l : Limits} {sl : SizeLimits} {input : Size}
    {image : L → Size} {x : K} (hx : x ∉ φ.domain) {out : Except OpError (MapResult L)}
    (h : ChargedOutcome s charges (mapCheck l sl input image) (φ.applyOp x) (out, t)) :
    (out = .ok .notInDomain ∧ chargeMany s charges = (none, t)) ∨
      (∃ f, out = .error (.context f) ∧ chargeMany s charges = (some f, t)) ∨
      (¬input.Within l sl ∧ out = .error (.field .resourceLimit))

-- Casxi.Spec.Polynomials
theorem intReductionSeven_outside_charged (above : ZMod 7 → Prop) :
    (∀ out, ChargedOutcome (initial ⟨10, 0, 0, 0, 0, 0⟩ false) [(1, ⟨false, false, false⟩)]
        (mapCheck False above) (intReductionSeven.applyOp (1 / 7)) out ↔
      out = (.ok .notInDomain, { initial ⟨10, 0, 0, 0, 0, 0⟩ false with work := 1 })) ∧
      ∀ out, ChargedOutcome (initial ⟨0, 0, 0, 0, 0, 0⟩ false) [(1, ⟨false, false, false⟩)]
        (mapCheck False above) (intReductionSeven.applyOp (1 / 7)) out ↔
      out = (.error (.context .resourceLimit), initial ⟨0, 0, 0, 0, 0, 0⟩ false)
-- 修订后：参数为 (l : Limits) (sl : SizeLimits) (image : ZMod 7 → Size)，
-- 两处 mapCheck False above 改为 mapCheck l sl ⊥ image，其余不变

-- Casxi.Spec.AlgebraicNumbers
theorem chargedContract_certifies_ok {c : C}
    (h : ChargedContract (Certifies valid value expected) s charges check (.ok c, t)) :
    valid c ∧ expected = .ok (value c) ∧ ¬check.above c ∧ chargeMany s charges = (none, t)
-- 修订后
theorem chargedContract_certifies_ok {c : C}
    (h : ChargedContract (Certifies valid value expected) s charges check (.ok c, t)) :
    valid c ∧ expected = .ok (value c) ∧ ¬check.above c ∧
      chargeMany s charges = (none, t) ∧ ¬check.inputsAbove
```

新增的主要定义（文档注释从略；命名空间内的定义按全名书写）：

```lean
-- Casxi.Spec.Fields
structure SizeLimits where
  maxExponent : ℕ
  maxDegree : ℕ
  maxTerms : ℕ
  maxNodes : ℕ
  maxBytes : ℕ
  maxFactorCells : ℕ
  deriving DecidableEq, Repr

@[ext] structure Size where
  bits : ℕ := 0
  exponent : ℕ := 0
  degree : ℕ := 0
  terms : ℕ := 0
  nodes : ℕ := 0
  bytes : ℕ := 0
  cells : ℕ := 0
  deriving DecidableEq, Repr

def Size.bound (l : Limits) (x : SizeLimits) : Size :=
  ⟨l.maxIntegerBits, x.maxExponent, x.maxDegree, x.maxTerms, x.maxNodes, x.maxBytes,
    x.maxFactorCells⟩

def Size.Within (l : Limits) (x : SizeLimits) (z : Size) : Prop := z ≤ bound l x

def SizeCheck.ofSizes (l : Limits) (x : SizeLimits) (inputs estimate : Size)
    (result : α → Size) : SizeCheck α where
  inputsAbove := ¬inputs.Within l x
  estimateAbove := ¬estimate.Within l x
  above a := ¬(result a).Within l x

def PrimeInverseImplements (p : ℕ) [Fact p.Prime] (amounts : ZMod p → List ℕ)
    (run : ZMod p → State → (ℕ → Observations) → Except OpError (ZMod p) × State) : Prop :=
  (∀ a, Implements (amounts a) (fun _ => SizeCheck.unbounded) (primeInverseOp p a) (run a)) ∧
    amounts 0 = []

-- Casxi.Spec.Polynomials
def PrimeDivRemImplements (p : ℕ) [Fact p.Prime] (x : SizeLimits)
    (amounts : (ZMod p)[X] → (ZMod p)[X] → List ℕ)
    (run : (ZMod p)[X] → (ZMod p)[X] → State → (ℕ → Observations) →
      Except OpError ((ZMod p)[X] × (ZMod p)[X]) × State) : Prop :=
  (∀ a b, Implements (amounts a b) (fun l => primeDivRemCheck x l a b) (divRemOp a b) (run a b)) ∧
    ∀ a, amounts a 0 = []

-- Casxi.Spec.AlgebraicNumbers
def PartialAnswer {α : Type*} (answer : α)
    (run : State → (ℕ → Observations) → Except OpError α × State) : Prop :=
  ∀ s obs, match (run s obs).1 with
    | .ok a => a = answer
    | .error (.field e) => e = .resourceLimit
    | .error (.context _) => True

noncomputable def ComplexCert.minimalPolynomial (z : ComplexCert) : ℚ[X] :=
  match z.minimal with
  | some p => p
  | none => minpoly ℚ z.value

def NumberFieldEmbedding.EvaluateContract (F : NumberField) (e : F.Element)
    (out : Except FieldError ComplexCert) : Prop :=
  ComplexCert.Certifies (.ok (embed F e.interpret)) out
```

各运算的陈述检查（`Monomials.divideCheck`、`Polynomials.ratDivRemCheck`、`primeDivRemCheck`、`intResiduesCheck`、`mvConstantsCheck`、`taggedSumCheck`、`taggedMulCheck`、`taggedDivCheck`，以及 `AlgebraicNumbers` 的十五个入口检查与通用的 `ComplexCert.check`）都是 `Fields.SizeCheck.ofSizes` 的实例，度量与估计见 FLD-R05、FLD-R07、FLD-R08、FLD-R11 与 FLD-R13 及 casxi-cas 的契约。

### 第二次再审之后的修订

本节记录第三轮修订。版本 2 的第二次独立再审（2026-10-18，需求视角与 Lean 严格性视角各一名审查者，复核者交叉核对）审查 casxi-cas `verify/field-spec-v2` 的 `abc7d44` 与本提案当时的文本 `12d893b`，结论为不接受：需求视角不接受，Lean 严格性视角附次要修改接受，复核者确认并扩大了需求视角的主要意见。主要意见：前两轮去掉了空真，义务却偏到另一面，对代数数与数域除法强制了库不给出的结果与错误种类，而契约与功能文档容许库拒绝它们。在陈述度量附近，库对每个被测的无理运算与复数有理部分的运算都拒绝，包括 FLD-R13 自己登记的必须返回见证： $i \cdot i$ 在 $1$ 位被强制而库自 $3$ 位返回， $3 + 4i$ 的最小多项式在 $5$ 位被强制而库自 $7$ 位， $1/\sqrt 2$ 的库证书在 $4$ 位被强制而库自 $9$ 位， $\sqrt 2 \cdot \sqrt 2$ 与 $-\sqrt 2$ 在 $2$ 位被强制而库自 $5$ 与 $7$ 位； $1/(0 + 0i)$ 在 $1$ 位被强制为 `DivisionByZero`，而库先计算范数并报告 `ResourceLimit`；数域中 $1/(1 + a)$ 在 $3$ 位被强制而库自 $4$ 位，原因是扩展 Euclid 的步骤没有度量。次要意见：陈述度量之外的存储、`FieldPolynomial` 带余除法没有陈述的检查、GCD 没有请求上下文的陈述、`compare` 与 `mathematically_equals` 只有部分正确性、复数消元次数为上界，这些是真正的范围变更，却没有标为范围变更，也没有负责人的接受；规格不能检出的若干变异没有列出（固定过大有效证书、总是失败的比较、总报 `ResourceLimit` 的数域多项式除法与存储检查）。细项：固定尺寸上限的义务只在上限覆盖操作数时排除总报 `ResourceLimit` 的实现；求值检查的嵌入证书是无约束的参数；契约称消元次数对 `max_terms` 检查，而代码只检查 `max_degree` 与 `max_nodes`；状态页的 V02/T00 行仍描述版本 1。

负责人的决定（2026-10-18）：

- **主要意见按方案 (a) 完整处理**：为库检查的每个中间量陈述度量；没有操作数闭式的量可以用由运算对象的度量算出的粗而可靠的界陈述，粗界须在差异表中列出（见 [粗界与库阈值](#粗界与库阈值)）；然后重新推导每个必须返回的见证，并在库上恰以所述上限运行核对。
- **次要意见不作范围变更**：存储、`FieldPolynomial` 的带余除法与各 GCD 都陈述检查；`compare` 与 `mathematically_equals` 得到请求上下文下的成功义务；复数运算的消元次数改为精确。
- **粗阈值可以高于默认上限**（2026-10-19，第三次再审之后补充）：负责人接受文档的例子 $\sqrt 2 + \sqrt 3$（ $19591$ 位，库自 $18$ 位）与 $3 + 4i$ 的最小多项式（ $5037$ 位，库自 $7$ 位），以及无理部分上的复运算 $1/(\sqrt 2 + i)$（ $4649$ 位，库自 $14$ 位）与 $(\sqrt 2 + i) + (\sqrt 2 + i)$（ $19591$ 位，库自 $10$ 位）的粗阈值高于默认的 `max_integer_bits`（ $4096$ 位）：默认上限下义务不强制这些结果，收紧留给 cas/0.5/V02/T05。

第三轮修订在 casxi-cas `verify/field-spec-v2` 上分三部分完成，集成时连同前两轮的 13 个提交一起变基到 `main@a45d9bc`（CAS-FUNC-001 版本 2 合并之后；括号中为变基后的提交）：

1. **与决定无关的修正**（`2e74e4f`、`445dfbc`，即 `0141757`、`d793df8`）：数域除法的扩展 Euclid 步骤；以节点与字节计的存储与变量名（`Fields.Size.names`、`Fields.SizeLimits.maxInputBytes`、`Fields.ratPolyStorage`、`Monomials.mvStorage`），数域检查另度量操作数所在的域与结果的存储；`FieldPolynomial` 的带余除法与 GCD、有理数与多元 GCD 的检查；细项（排除总报 `ResourceLimit` 的说法限于覆盖操作数的尺寸上限，`AlgebraicNumbers.NumberFieldEmbedding.StoredEmbedding`，契约的消元次数检查）。它的独立核查不接受。阻塞意见：数域乘法与除法的陈述检查漏了库对未约化乘积的存储检查（`FieldElement` 的二元运算经 `NumberField::element` 重绑定乘积），规格在 `max_symbolic_bytes = 277` 时强制 $(2^{40} + 2^{40} a)^2$ 返回，而库自 $296$ 字节起才返回。应改意见：代数数的度量把变量名记为 $0$，而库对证书多项式的变量名检查 `max_input_bytes`，例如 $1/\sqrt 2$ 在 `max_input_bytes = 0` 时被强制而库拒绝。细项：分别构造的域的条件义务没有陈述的前提，`AlgebraicNumbers.NumberFieldEmbedding.StoredEmbedding` 不是求值义务的前提，粗界须列为范围说明，多元 GCD 的分解路径可以拒绝每个值。
2. **代数数的度量**（实部 `c3c44b3`、复部 `f6df407`，即 `e08205e`、`4e596d2`，建立在 `abc7d44` 之上）：按负责人的决定为实与复代数数的运算和数域元素在嵌入处的求值陈述库检查的每个中间量，给出 `compare` 与 `mathematically_equals` 的成功义务、精确的消元次数、在判零之前检查的复数除数范数与细化的契约。每个必须返回的见证都在库上恰以所述上限运行过；实部另扫描 $1676$ 个案例，复部的有理部分扫描 $1088$ 个案例，都没有违例。
3. **集成**（`19fd41a`、`dc767b8`、`8d1941a`）：合入两部分并去掉重复的定义（`AlgebraicNumbers.storagePair` 改用 `Fields.Size.combine`，删去与 `sqrtTwo_embedding_size` 重复的 `ofReal_sqrtTwo_size`），处理核查的全部意见：数域乘积与商检查未约化乘积的存储；代数数的每个多项式有一个字节的变量名，必须返回的见证假设 `max_input_bytes` 至少为 $1$；求值的义务对每个所存嵌入证书成立；最小多项式的义务改为族形式；消元因子 else 分支有见证；多元 GCD 的分解路径以粗界度量，只留机器字区域；分别构造的数域以 `Fields.SizeCheck.before` 陈述嵌入的比较，删去第三轮中途引入的 `Fields.ImplementsWhere`。对库的扫描另发现一处不可靠的输入：复数倒数与商把非零除数的粗范数界也当作操作数度量，禁止了库返回的值（如 $1/(\sqrt 2 + i)$ 自 $14$ 位），由 `AlgebraicNumbers.ComplexCert.zeroPre` 改正，只有零除数的范数是精确的操作数度量。集成的独立核查接受 `8d1941a`，只有三个细项（见 [再审与复核](#再审与复核)）。

第三轮之后的登记定理：`Casxi.Spec.Fields` 由 176 条变为 190 条，`Casxi.Spec.Monomials` 由 93 条变为 97 条，`Casxi.Spec.Polynomials` 由 144 条变为 175 条，`Casxi.Spec.AlgebraicNumbers` 由 134 条变为 217 条；四个模块由 547 条变为 679 条（增 135 条、删 3 条），`8d1941a` 上全部 13 个规格模块共 1813 条，其中 `Functions` 与 `Rewriting` 的 78 条增量来自同期合并的 CAS-FUNC-001 版本 2。删去的登记定理是 `AlgebraicNumbers.ComplexCert.check_not_rejects`、`RealCert.binaryCheck_not_rejects` 与 `complexMinimalPolynomial_charged_witness`；第三轮中途登记、集成时又删去的有 `Fields.Implements.implementsWhere`、`ImplementsWhere.eq_of_sizes`、`ImplementsWhere.field_error`、`ImplementsWhere.ok`、`implementsWhere_iff` 与 `Polynomials.mvGcdCheck_factors`。新增定理的文档注释都以 `Feature: <功能 ID>.` 开头，四个模块的 679 条只依赖 `propext`、`Classical.choice` 与 `Quot.sound`。其他规格与证明用到的名称（`Fields.chargeMany`、`chargeMany_valid`、`chargeMany_limits`、`chargeMany_work_bounded`、`Tri` 与 `Tri.Sound`、`Fraction`、`ratBits`、`Polynomials.divRemOp`、`densePrime` 与 `Monomials` 的各个序）的文字与含义不变；仓库中没有其他使用者受影响，调用已改签名的外部探针（`ratDivRemCheck x l`、`divideCheck m x l`、`taggedMulCheck sl l`、`taggedDivCheck sl l`、`mvConstantsCheck σ sl l`、六个字段的 `SizeLimits` 字面量与以 `SizeLimits` 为索引的代数数检查）须补上新的参数。

#### 已登记定义与陈述的改变

下表列出第二次再审所审的 `abc7d44` 与 `8d1941a` 之间改变或删去的全部已登记定义与定理（机械比较去掉注释后为 70 个改变、7 个删去、698 个新增的声明），以及新增的主要定义与义务。加入的度量都是库确实检查的量：它们使检查在更多情形下容许 `ResourceLimit`，成功义务只在更大的上限下生效。第二次再审时的陈述因此强制了库会拒绝的结果；这些改变是负责人按方案 (a) 决定的修正，逐项标为“减弱成功义务”并给出理由。另一方面，求值、最小多项式、`compare` 与 `mathematically_equals` 的义务加强（对每个所存证书、对全部上限、新增成功义务）。

| 项 | 第二次再审时（`abc7d44`） | 第三轮之后（`8d1941a`） | 性质 |
| --- | --- | --- | --- |
| `Fields.SizeLimits`、`Fields.SizeLimits.default`、`Fields.SizeLimits.Le` | 六个字段 `maxExponent`、`maxDegree`、`maxTerms`、`maxNodes`、`maxBytes`、`maxFactorCells`；默认值 `⟨4096, 256, 257, 8192, 262144, 65536⟩` | 另有字段 `maxInputBytes`（请求的 `max_input_bytes`），默认值 `⟨4096, 256, 257, 8192, 262144, 65536, 65536⟩`，`Le` 多一个合取项 | 定义扩展；陈述变量名的检查因而多比较一个上限 |
| `Fields.Size`、`Fields.Size.bound`、`Fields.Size.le_def`、`Fields.Size.sup_def`、`Fields.Size.within_iff` | 七个分量 `bits`、`exponent`、`degree`、`terms`、`nodes`、`bytes`、`cells` | 另有分量 `names`（变量名的字节，对 `maxInputBytes`），序、`⊔` 与 `⊥` 随之扩展；三条定理的文字多一个分量 | 定义扩展；不陈述变量名的度量 `names` 为 $0$，效果不变 |
| `Monomials.divideCheck`、`divideCheck_not_rejects`、`divideCheck_implements`、`divide_ex2_witness` | `divideCheck m x l f g`：操作数、`divideEstimate` 与结果，不含存储 | `divideCheck m x r l f g`，多一个环形状参数 `r : RingShape`；操作数与结果另加精确的存储 `mvCost r`，估计另加各步的存储界 `divideStorage m r f g`；两条定理的前提与结论随之改写；见证取 `⟨2, 2⟩`（两个一字节变量名），结论不变（自 $3$ 位返回， $0$ 位不返回） | 减弱成功义务：所加的是库检查的存储；见证的阈值不变 |
| `Polynomials.ratDivRemCheck`、`ratDivRemCheck_not_rejects`、`ratDivRem_witness` | `ratDivRemCheck x l a b` | `ratDivRemCheck x v l a b`：操作数另加 $v$ 字节的变量名；见证取 $v = 1$，结论不变 | 减弱成功义务：库检查变量名 |
| `Polynomials.taggedSumCheck`、`taggedMulCheck`、`taggedDivCheck`、`taggedSumCheck_add_not_rejects`、`taggedSumCheck_sub_not_rejects`、`taggedMulCheck_not_rejects`、`taggedDivCheck_not_rejects` | `taggedSumCheck sl l x y` 等：操作数与结果为 `taggedSize`；商的估计为 `ratPolySize (fieldInverse x.1 y.2.poly) ⊔ fieldMulEstimate x.1 x.2.poly (fieldInverse x.1 y.2.poly)` | 多一个参数 `emb`（所存嵌入证书的度量）；操作数与结果另加连同其域的存储 `taggedStorage emb`；积的估计另加未约化乘积的存储 `ratPolyStorage 1 (x.2.poly * y.2.poly)`；商的估计为 `fieldInverseEstimate x.1 y.2.poly ⊔ fieldMulEstimate x.1 x.2.poly (fieldInverse x.1 y.2.poly) ⊔ ratPolyStorage 1 (x.2.poly * fieldInverse x.1 y.2.poly)`，其中 `fieldInverseEstimate` 含旧的逆元度量，另加扩展 Euclid 的每一步（`ratBezoutEstimate`）、左余因子的约化与逆元的存储；四条定理的前提随之延长 | 减弱成功义务：所加的都是库检查的量（Euclid 步骤的位数、存储、未约化乘积） |
| `Polynomials.sqrtTwo_square_stated_witness` | 用 `taggedMulCheck SizeLimits.default l a a` | 另加 `{emb}` 与 `hemb : emb ≤ sqrtTwoEmbeddingSize`，用 `taggedMulCheck SizeLimits.default emb l a a`；结论不变（自 $5$ 位返回 $2$， $1$ 位不返回） | 随定义改写 |
| `Polynomials.mvConstantsCheck`、`mvConstantsCheck_not_rejects`、`mvConstants_stated_witness` | `mvConstantsCheck σ sl l c := mapCheck l sl (ratSize c) mvSize` | `mvConstantsCheck σ sl r l c := mapCheck l sl (ratSize c ⊔ mvStorage r 0) (fun p => mvSize p ⊔ mvStorage r p)`；见证取 `⟨2, 2⟩`，结论不变 | 减弱成功义务：库检查环的存储 |
| `AlgebraicNumbers.ImplementsContract`、`ImplementsContract.budget`、`ImplementsContract.chargedContract`、`ImplementsContract.eq_of_calm`、`ImplementsContract.ok_eq`、`implementsContract_charged` | 上限的索引固定为 `SizeLimits` | 上限的索引是任意类型 `ι`（代数数运算取 `AlgebraicLimits`，实数最小多项式取 `SizeLimits`）；对索引 `SizeLimits` 含义不变 | 推广 |
| `AlgebraicNumbers.ImplementsContract.eq_of_sizes`、`ImplementsContract.not_alwaysRejects` | 隐式的 `run` | 只多一个显式的 `run` 绑定，索引仍为 `SizeLimits` | 含义不变 |
| `AlgebraicNumbers.RealCert.size`、`storedPolySize`、`sizeLimitsOf`、`sqrtTwo_size_witness` | 带多项式的证书与存储的多项式不计变量名；`sizeLimitsOf` 只有六个字段 | 带多项式时 `names := 1`；`sizeLimitsOf` 另取 `names`；见证的字面量另有 `names := 1` | 减弱成功义务：库对证书多项式的变量名检查 `max_input_bytes` |
| 删去 `AlgebraicNumbers.RealCert.binaryCheck` 与登记定理 `RealCert.binaryCheck_not_rejects` | 实数加减乘除共用一个检查：操作数度量之和（项数相加）、消元次数的上界 `eliminationSize (c.degree * d.degree)` 与两个有理操作数的预检 | 每个运算一个检查 `RealCert.addCheck`、`RealCert.subtractCheck`、`RealCert.multiplyCheck`、`RealCert.divideCheck`（`algCheck l y (pairSize c d) (addEstimate c d) size` 等），各有不拒绝定理；两个操作数一起的度量 `RealCert.pairSize` 是库的存储之和，不再相加项数 | 义务改变：陈述每个中间量；无理路径减弱成功义务（粗界），有理路径精确 |
| `AlgebraicNumbers.RealCert.negateCheck`、`RealCert.reciprocalCheck`、`RealCert.powCheck` 与 `RealCert.negateCheck_not_rejects`、`RealCert.reciprocalCheck_not_rejects`、`RealCert.powCheck_not_rejects` | `SizeCheck.ofSizes l x … (eliminationSize …)`；有理底的幂用 `ratPowEstimate` | `algCheck l y … (negateEstimate c) size` 等，在 `AlgebraicLimits` 下；`negate` 不再有消元次数检查（库没有）；有理底的幂用精确的 `ratPowPreflight`， $(2/3)^{-5}$ 由 $11$ 位改为 $9$ 位强制返回；无理底的幂陈述 $x^k \bmod m$ 的各次乘积 | 无理路径减弱成功义务（粗界）；有理路径加强 |
| `AlgebraicNumbers.RealCert.minimalPolynomialCheck`、`RealCert.minimalPolynomialCheck_not_rejects` | 结果按 `storedPolySize` 检查 | 有理值 $q$ 的 $x - q$ 按 `ratPolySize` 检查，不检查存储（与库相同），否则按 `storedPolySize` | 加强（精确化） |
| 删去 `AlgebraicNumbers.eliminationSize`、`ComplexCert.partDegree`、`ComplexCert.check` 与登记定理 `ComplexCert.check_not_rejects` | 复运算共用的检查：操作数之和与以部分次数之积为上界的消元次数 | 删去，复运算各有检查 | 义务改变 |
| `AlgebraicNumbers.ComplexCert.addCheck`、`ComplexCert.multiplyCheck`、`ComplexCert.negateCheck`、`ComplexCert.normSquaredCheck`、`ComplexCert.reciprocalCheck`、`ComplexCert.divideCheck`、`ComplexCert.powCheck`、`ComplexCert.minimalPolynomialCheck` 与它们的八条不拒绝定理 | `check x l (z.size.merge w.size) e`，`e` 为部分次数之积、其平方或乘积；`add` 与 `subtract`、`negate` 与 `conjugate` 共用检查；最小多项式以 `eliminationSize (2 * z.partDegree) 0` 与 `storedPolySize` 检查 | `algCheck l y (z.pairSize w) (z.addEstimate w) size` 等，在 `AlgebraicLimits` 下陈述分量实运算的每个中间量与所形成复数值的存储，消元次数精确；另有 `ComplexCert.subtractCheck` 与 `ComplexCert.conjugateCheck`；倒数的操作数为 `z.size ⊔ z.zeroPre`，商的为 `z.pairSize w ⊔ w.zeroPre`；最小多项式的估计与结果为 `ComplexCert.minimalPolynomialEstimate` 与 `ComplexCert.minimalPolynomialSize` | 有理部分精确；无理部分减弱成功义务（粗界）；零除数的范数在定义域检验之前复核（库亦然） |
| `AlgebraicNumbers.NumberFieldEmbedding.evaluateCheck`、`NumberFieldEmbedding.evaluateCheck_not_rejects` | `ComplexCert.check x l ((storedPolySize e.poly).merge embedding.size) (embedding.partDegree ^ 2)` | `algCheck l y (elementSize F embedding e) (evaluateEstimate embedding e) ComplexCert.size`：元素连同其域与所存嵌入，实无理嵌入下的多项式像，非实嵌入下 `polynomial_parts` 的 Horner 求值与最后的乘积 | 嵌入的实部与虚部都是有理数时精确（如 $\mathbb Q(i)$），无理实嵌入下减弱成功义务（粗界） |
| `AlgebraicNumbers.sqrtTwo_reciprocal_implementsContract`、`sqrtTwo_reciprocal_must_return`、`sqrtTwo_reciprocal_charged_witness`、`sqrtTwo_reciprocal_not_alwaysRejects` | 在 `SizeLimits` 下；不低于 $2$ 位、指数 $1$、次数 $2$、 $3$ 项、 $6$ 节点与 $29$ 字节且覆盖固定证书时必须返回；按文档次序的实现在 $2$ 位返回 | 在 `AlgebraicLimits` 下；必须返回的上限为 $3065$ 位、指数 $1$、次数 $2$、 $3$ 项、 $15$ 节点、 $151$ 字节、 $9$ 个分解单元、 $6$ 个 Sturm 链单元与 $1$ 个输入字节；该实现在默认代数数上限与 $3065$ 位返回， $1$ 位时检查拒绝每个结果 | 减弱成功义务（粗界）：旧见证在库会拒绝的上限下强制返回（库自 $9$ 位返回它的证书） |
| `AlgebraicNumbers.iCert_multiply_must_return` | 上限覆盖操作数之和、`eliminationSize` 与结果证书时必须返回 | 自 $3$ 位、重数 $1$、次数 $1$、 $14$ 节点与 $44$ 字节起必须返回，少于 $3$ 位时检查拒绝每个值，与库相同 | 强制区域改为库的阈值（旧见证在 $1$ 位强制，库自 $3$ 位） |
| `AlgebraicNumbers.sqrtTwo_evaluate_must_return` | 前提为一个固定嵌入证书下的 `ImplementsContract`；上限覆盖元素、嵌入与 `eliminationSize` 时必须返回 | 前提为 `NumberFieldEmbedding.EvaluateImplements`（对每个所存嵌入证书），结论在所存证书 `ComplexCert.ofReal sqrtTwoCert` 处：自 $4021$ 位、指数 $2$、次数 $2$、 $3$ 项、 $15$ 节点、 $242$ 字节、 $9$ 个分解单元、 $6$ 个 Sturm 链单元与 $1$ 个输入字节起必须返回 | 义务对每个所存证书成立（加强）；强制区域减弱为粗界（库自 $7$ 位） |
| 删去登记定理 `AlgebraicNumbers.complexMinimalPolynomial_charged_witness` | $3 + 4i$ 的最小多项式在上限覆盖操作数、`eliminationSize 2 0` 与多项式时必须返回 | 由 `complexMinimalPolynomial_must_return` 取代：族形式，自 $5037$ 位起必须返回，高于默认的 $4096$ 位（库自 $7$ 位） | 减弱成功义务（粗界）：旧见证在库会拒绝的上限下强制返回 |
| `AlgebraicNumbers.PartialAnswer` 的文档注释 | 称 `mathematically_equals` 的检查没有陈述度量，只有部分正确性 | `compare` 与 `mathematically_equals` 有陈述的度量与更强的义务，它们蕴含 `PartialAnswer` | 只改文档注释 |
| 新增（`Fields`） | — | `Size.combine`、`Size.combineList`、`ratPolyStorage`（库的 `polynomial_cost`，精确）；`SizeCheck.orAbove`（机器字区域）与 `SizeCheck.before`（定义域检验之前另行检查的值），各有定理 | 新增 |
| 新增（`Monomials`） | 存储不在度量之内 | `RingShape`、`mvStorage`（库的 `storage_cost`，精确）、`mvCost`、`mvStorageBound`、`mvStepStorage`、`divideStorage`；`divide_ex2_storage_rejects`：不超过 $24$ 个节点或 $59$ 字节时可以拒绝 ex2，库恰自 $25$ 与 $60$ 起返回 | 新增；第二次再审列为范围变更的存储一项不再是范围变更 |
| 新增（`Polynomials`，数域） | 数域除法没有 Euclid 步骤的度量；分别构造的域只有文档中的前提 | 扩展 Euclid 算法 `EuclidStep`、`euclidSteps`、`euclidEnd`（`euclidEnd_bezout`）与其度量 `ratCofactorSize`、`ratEuclidStepSize`、`bezoutLeft`、`ratBezoutEstimate`、`fieldInverseEstimate`；存储 `fieldStorage`、`taggedStorage` 与 `sqrtTwoEmbeddingSize`；估计 `taggedSumEstimate`、`taggedMulEstimate`、`taggedDivEstimate`；分别构造的域的检查 `taggedSeparateCheck`；见证 `sqrtTwo_div_stated_witness`（自 $5$ 位）、`sqrtTwo_div_check_rejects`、`sqrtTwo_unreduced_storage_witness`（ $295$ 与 $296$ 字节）、`sqrtTwo_separate_square_witness`（自 $993$ 位） | 新增义务 |
| 新增（`Polynomials`，带余除法与 GCD） | `FieldPolynomial` 的带余除法没有陈述的检查，GCD 只在运算层陈述 | `fieldDivRemCheck`（`coeffPoly`、`fieldPolySize`、`fieldPolyStorage`、`fieldLongStepSize`、`fieldDivRemEstimate`）、`ratGcdCheck`（`gcdOp`、`ratGcdEstimate`）、`fieldGcdCheck`（`fieldMonicEstimate`、`fieldGcdEstimate`）与 `mvGcdCheck`（`mvGcdOp`、`MvGcdFactors`、`mvMonicEstimate`，分解路径的 `mvFactorEstimate` 与 `MvGcdWords`），各有不拒绝定理与必须返回的见证 | 新增义务；第二次再审列为范围变更的这两项不再是范围变更 |
| 新增（`AlgebraicNumbers`） | `compare` 与 `mathematically_equals` 只有 `PartialAnswer`；细化没有规格；复数消元次数为上界 | 代数数上限 `AlgebraicLimits`、度量 `AlgSize` 与检查 `algCheck`；实数据 `RealData`、消元 `Elimination`、复运算的项 `RealTerm` 与 `ComplexTerm`，各运算的精确消元次数与估计；`RealCert.compareCheck` 与 `ComplexCert.equalsCheck` 下的成功义务（`RealCert.compare_of_implements`、`ComplexCert.mathematicallyEquals_of_implements`，蕴含 `PartialAnswer`）；细化 `RealCert.RefineContract` 与 `RealCert.refineCheck`；`ComplexCert.zeroPre`；族形式 `implementsContract_eq_iff`；求值的义务 `NumberFieldEmbedding.EvaluateImplements` 与 `NumberFieldEmbedding.StoredEmbedding`；else 分支的见证 `minimalPolynomial_factorTests_witness`；各运算的必须返回见证 | 新增义务；第二次再审列为范围变更的比较与消元次数两项不再是范围变更 |
| 模块依赖 | `Polynomials` 导入 `Fields` 与 `Monomials` | 另导入 `AlgebraicNumbers`（`taggedSeparateCheck` 用到 `ComplexCert` 与 `AlgebraicLimits`）；`AlgebraicNumbers` 只导入 `Fields` | 依赖变化 |

第三轮之内，集成相对第一部分 `445dfbc` 与代数数部分 `f6df407` 又改了以下名称，第三轮的核查与代数数部分的报告用的是改动之前的形式；其中相对 `abc7d44` 为新增的名称不在上表中，其余在上表中以最终的形式列出：

- 删去 `Fields.PartialOutcome`、`Fields.ImplementsWhere` 与登记定理 `Fields.implementsWhere_iff`、`Fields.Implements.implementsWhere`、`Fields.ImplementsWhere.ok`、`Fields.ImplementsWhere.field_error`、`Fields.ImplementsWhere.eq_of_sizes`：它们为分别构造的数域给出条件义务（前提之外只有部分正确性），而前提没有定义；代之以陈述的检查 `Polynomials.taggedSeparateCheck`。
- `Polynomials.taggedMulCheck` 与 `taggedDivCheck` 的估计另加未约化乘积的存储，两条不拒绝定理的前提随之延长；`Polynomials.sqrtTwoEmbeddingSize` 另有 `names := 1`。
- `Polynomials.mvGcdCheck` 由任意变量类型收窄到 `Fin n`（库的环与全部见证都用 `Fin n`），估计另加分解路径的 `mvFactorEstimate`，`Fields.SizeCheck.orAbove` 的条件由 `MvGcdFactors a b` 收窄为 `MvGcdFactors a b ∧ MvGcdWords a`；`Polynomials.mvGcdCheck_not_rejects` 随之收窄到 `Fin n`；登记定理 `Polynomials.mvGcdCheck_factors`（分解路径上每个值都可以被拒绝）删去，代之以 `mvGcdCheck_factors_words`（只在机器字区域）、`mvGcdCheck_factors_not_rejects`、`mvGcdCheck_factors_not_alwaysRejects` 与 `mvGcd_factors_witness`。
- `AlgebraicNumbers.storedPolySize_eq` 由 `storedPolySize p = { ratPolySize p ⊔ ratPolyStorage 1 p with names := 0 }` 改为 `storedPolySize p = ratPolySize p ⊔ ratPolyStorage 1 p`；`storedPolySize_X`、`storedPolySize_X_sub_C`、`storedPolySize_X_sq_sub_two`、`storedPolySize_X_sq_add_one` 与 `storedPolySize_X_sq_sub_six` 的字面量另有 `names := 1`；`RealData.size` 对无理值、`RealData.rebound`、`Elimination.roots`、`Elimination.newton`、`Elimination.factorization`、`RealData.sumSamples`、`RealData.productSamples` 与 `RealData.sturmCompare` 另有 `names := 1`。
- `AlgebraicNumbers.RealData.pairSize` 与 `RealCert.pairSize` 改用 `Fields.Size.combine`，定义上相等；未登记的重复定义 `AlgebraicNumbers.storagePair` 与 `ofReal_sqrtTwo_size` 删去。
- `AlgebraicNumbers.ComplexCert.reciprocalCheck` 与 `ComplexCert.divideCheck` 的操作数由 `ComplexCert.normPre` 改为 `ComplexCert.zeroPre`，两条不拒绝定理的前提随之改写（理由见上）。
- 必须返回的见证另加前提 `1 ≤ maxInputBytes`：`AlgebraicNumbers.sqrtTwo_reciprocal_must_return`、`sqrtTwo_negate_must_return`、`sqrtTwo_square_must_return`、`sqrtTwo_pow_two_must_return`、`sqrtTwo_add_sqrtThree_must_return`、`sqrtTwo_compare_sqrtThree_must_return`、`sqrtTwo_refine_must_return`、`sqrtTwo_divide_zero_must_fail`、`iCert_mathematicallyEquals_must_return` 以及下两项的见证；`sqrtTwo_size_witness`、`sqrtThree_data`、`iRoot_size`、`sqrtTwo_embedding_size`、`sqrtTwo_reciprocal_estimate`、`complexMinimalPolynomial_estimate` 与 `evaluate_estimate_witness` 的字面量另有 `names := 1`。
- 最小多项式的见证 `AlgebraicNumbers.sqrtTwo_minimalPolynomial_must_return`、`iRoot_minimalPolynomial_must_return`、`iCert_minimalPolynomial_must_return` 与 `complexMinimalPolynomial_must_return` 由固定上限下的 `Fields.Implements` 改为族形式 `ImplementsContract (fun r => r = .ok _)`，上限显式量化；新增 `AlgebraicNumbers.implementsContract_eq_iff`。
- 求值的见证 `AlgebraicNumbers.sqrtTwo_evaluate_must_return` 与 `iField_evaluate_must_return` 改为在 `NumberFieldEmbedding.EvaluateImplements` 之下，计费量与实现以所存证书为参数，结论在所存证书处；新增 `NumberFieldEmbedding.EvaluateImplements`、`NumberFieldEmbedding.evaluateImplements_satisfiable` 与 `iField_storedEmbedding`。
- 新增 `AlgebraicNumbers.onePlusSqrtTwoCert`、`onePlusSqrtTwoCert_valid`、`sqrtTwoMixedCert` 与 `minimalPolynomial_factorTests_witness`：对 $\sqrt 2 + (1 + \sqrt 2) i$，消元次数为 $8$，最小多项式的次数不超过 $4$，因子检验是全部消元因子的检验，最小多项式是其中之一。

改变的已登记文字，第二次再审时与第三轮之后（节选；全部 77 个改变或删去的声明的逐字新旧文字保存在本机交接目录 `handoff/2026-10-18-field-spec-v2/round3-integrate-probes/stmtdiff-round3.txt`，不入库）：

```lean
-- Casxi.Spec.Fields，第二次再审时
structure SizeLimits where
  maxExponent : ℕ
  maxDegree : ℕ
  maxTerms : ℕ
  maxNodes : ℕ
  maxBytes : ℕ
  maxFactorCells : ℕ
  deriving DecidableEq, Repr
-- 第三轮之后：maxFactorCells 之后另有字段 maxInputBytes : ℕ；
-- Size 在 cells : ℕ := 0 之后另有 names : ℕ := 0，Size.bound 末尾另取 x.maxInputBytes

-- Casxi.Spec.Fields，第三轮新增
def SizeCheck.orAbove (c : SizeCheck α) (P : Prop) : SizeCheck α :=
  { c with estimateAbove := c.estimateAbove ∨ P }

def SizeCheck.before (c : SizeCheck α) (exact bound fails : Prop) : SizeCheck α :=
  { c with inputsAbove := c.inputsAbove ∨ exact ∨ (fails ∧ bound)
           estimateAbove := c.estimateAbove ∨ bound }

-- Casxi.Spec.Polynomials，第二次再审时
noncomputable def taggedMulCheck (sl : SizeLimits) (l : Limits) (x y : NumberField.Tagged) :
    SizeCheck NumberField.Tagged :=
  SizeCheck.ofSizes l sl (taggedSize x ⊔ taggedSize y) (fieldMulEstimate x.1 x.2.poly y.2.poly)
    taggedSize

noncomputable def taggedDivCheck (sl : SizeLimits) (l : Limits) (x y : NumberField.Tagged) :
    SizeCheck NumberField.Tagged :=
  SizeCheck.ofSizes l sl (taggedSize x ⊔ taggedSize y)
    (ratPolySize (fieldInverse x.1 y.2.poly) ⊔
      fieldMulEstimate x.1 x.2.poly (fieldInverse x.1 y.2.poly))
    taggedSize
-- 第三轮之后
noncomputable def taggedMulCheck (sl : SizeLimits) (emb : Size) (l : Limits)
    (x y : NumberField.Tagged) : SizeCheck NumberField.Tagged :=
  SizeCheck.ofSizes l sl (taggedSize x ⊔ taggedSize y ⊔ taggedStorage emb x ⊔ taggedStorage emb y)
    (fieldMulEstimate x.1 x.2.poly y.2.poly ⊔ ratPolyStorage 1 (x.2.poly * y.2.poly))
    fun r => taggedSize r ⊔ taggedStorage emb r

noncomputable def taggedDivCheck (sl : SizeLimits) (emb : Size) (l : Limits)
    (x y : NumberField.Tagged) : SizeCheck NumberField.Tagged :=
  SizeCheck.ofSizes l sl (taggedSize x ⊔ taggedSize y ⊔ taggedStorage emb x ⊔ taggedStorage emb y)
    (fieldInverseEstimate x.1 y.2.poly ⊔
      fieldMulEstimate x.1 x.2.poly (fieldInverse x.1 y.2.poly) ⊔
      ratPolyStorage 1 (x.2.poly * fieldInverse x.1 y.2.poly))
    fun r => taggedSize r ⊔ taggedStorage emb r

-- Casxi.Spec.Polynomials，第三轮新增
noncomputable def taggedSeparateCheck (y : AlgebraicLimits) (l : Limits) (z w : ComplexCert)
    (x x' : NumberField.Tagged) (estimate : Size) (domain : Except FieldError NumberField.Tagged) :
    SizeCheck NumberField.Tagged :=
  (SizeCheck.ofSizes l y.size
      (taggedSize x ⊔ taggedSize x' ⊔ taggedStorage z.size x ⊔ taggedStorage w.size x') estimate
      fun r => taggedSize r ⊔ taggedStorage z.size r).before
    (x.1.minimal = x'.1.minimal ∧ ¬(z.pairSize w).Within l y.size)
    (x.1.minimal = x'.1.minimal ∧ ¬(z.equalsEstimate w).Within l y)
    (∃ e, domain = .error e)

noncomputable def mvGcdCheck (x : SizeLimits) (r : RingShape) (l : Limits)
    (a b : MvPolynomial (Fin n) ℚ) : SizeCheck (MvPolynomial (Fin n) ℚ) :=
  (SizeCheck.ofSizes l x (mvSize a ⊔ mvSize b ⊔ mvCost r [a, b])
    (mvMonicEstimate m r a ⊔ mvMonicEstimate m r b ⊔ mvSize (1 : MvPolynomial (Fin n) ℚ) ⊔
      mvStorage r (1 : MvPolynomial (Fin n) ℚ) ⊔
      (if MvGcdFactors a b then mvFactorEstimate m r a b else ⊥))
    fun g => mvSize g ⊔ mvStorage r g).orAbove (MvGcdFactors a b ∧ MvGcdWords a)

def MvGcdWords (a : MvPolynomial (Fin n) ℚ) : Prop :=
  AlgebraicNumbers.wordPrimes < kronProduct a ∨
    AlgebraicNumbers.wordPrimes ≤ (kronElimination a).factorization.prime

-- Casxi.Spec.AlgebraicNumbers，第二次再审时
def ImplementsContract {C : Type*} (contract : Except FieldError C → Prop) (amounts : List ℕ)
    (check : SizeLimits → Limits → SizeCheck C)
    (run : SizeLimits → State → (ℕ → Observations) → Except OpError C × State) : Prop :=
  ∃ r, contract r ∧ ∀ x, Implements amounts (check x) r (run x)

noncomputable def ComplexCert.reciprocalCheck (x : SizeLimits) (l : Limits) (z : ComplexCert) :
    SizeCheck ComplexCert :=
  check x l z.size (z.partDegree ^ 2)
-- 第三轮之后
def ImplementsContract {C ι : Type*} (contract : Except FieldError C → Prop) (amounts : List ℕ)
    (check : ι → Limits → SizeCheck C)
    (run : ι → State → (ℕ → Observations) → Except OpError C × State) : Prop :=
  ∃ r, contract r ∧ ∀ x, Implements amounts (check x) r (run x)

structure AlgebraicLimits where
  size : SizeLimits
  maxRootCells : ℕ
  deriving DecidableEq, Repr

def algCheck {α : Type*} (l : Limits) (y : AlgebraicLimits) (inputs : Size) (estimate : AlgSize)
    (result : α → Size) : SizeCheck α where
  inputsAbove := ¬inputs.Within l y.size
  estimateAbove := ¬estimate.Within l y
  above a := ¬(result a).Within l y.size

noncomputable def ComplexCert.reciprocalCheck (y : AlgebraicLimits) (l : Limits) (z : ComplexCert) :
    SizeCheck ComplexCert :=
  algCheck l y (z.size ⊔ z.zeroPre) z.reciprocalEstimate size

noncomputable def ComplexCert.zeroPre (z : ComplexCert) : Size := if z.isZero then z.normPre else ⊥

def NumberFieldEmbedding.StoredEmbedding (F : NumberField) (z : ComplexCert) : Prop :=
  z.Valid ∧ z.value = F.embedding

def NumberFieldEmbedding.EvaluateImplements (F : NumberField) (e : F.Element)
    (amounts : ComplexCert → List ℕ)
    (run : ComplexCert → AlgebraicLimits → State → (ℕ → Observations) →
      Except OpError ComplexCert × State) : Prop :=
  ∀ z, StoredEmbedding F z →
    ImplementsContract (EvaluateContract F e) (amounts z) (fun y l => evaluateCheck y l z e) (run z)

theorem implementsContract_eq_iff {r : Except FieldError C} :
    ImplementsContract (fun r' => r' = r) amounts check run ↔
      ∀ x, Implements amounts (check x) r (run x)
```

#### 粗界与库阈值

没有操作数闭式的量以界陈述：实与复代数数的无理路径用由经典不等式得到的界，多项式与数域运算用有理系数运算的 $2b + 1$ 位估计与部分状态的存储界，多元 GCD 的分解路径用 `Polynomials.mvFactorEstimate`。下表列出登记见证的强制阈值与库的最小值（其余上限取默认值）。库在每个陈述的阈值都返回所述结果，这由集成的库运行、集成的独立核查、第三次再审与第四轮的库运行复核；高于默认 `max_integer_bits`（ $4096$ 位）的阈值在表中标出，默认上限下义务不强制这些结果，负责人在第三次再审之后接受这一点，收紧留给 cas/0.5/V02/T05；粗界比库容许更多的 `ResourceLimit`，是记明的过度近似，不是冲突，在库的阈值与粗界之间报告 `ResourceLimit` 的实现满足义务。

| 运算 | 见证 | 陈述的强制阈值 | 库的最小值 |
| --- | --- | --- | --- |
| $1/\sqrt 2$ | `AlgebraicNumbers.sqrtTwo_reciprocal_must_return` | $3065$ 位、 $3$ 项、 $15$ 节点、 $151$ 字节、 $9$ 个分解单元、 $6$ 个 Sturm 链单元 | $9$ 位、 $2$ 项、 $13$ 节点、 $59$ 字节、 $4$ 个分解单元、 $4$ 个 Sturm 链单元 |
| $-\sqrt 2$ | `AlgebraicNumbers.sqrtTwo_negate_must_return` | $3005$ 位，其余同上 | $7$ 位，其余同上 |
| $\sqrt 2 \cdot \sqrt 2 = 2$ | `AlgebraicNumbers.sqrtTwo_square_must_return` | $993$ 位、 $3$ 项、 $160$ 字节、 $6$ 个 Sturm 链单元 | $5$ 位、 $2$ 项、 $78$ 字节、 $4$ 个 Sturm 链单元 |
| $(\sqrt 2)^2 = 2$ | `AlgebraicNumbers.sqrtTwo_pow_two_must_return` | $49$ 位、 $3$ 项、 $9$ 节点、 $160$ 字节 | $4$ 位、 $2$ 项、 $7$ 节点、 $78$ 字节 |
| $\sqrt 2 + \sqrt 3$ | `AlgebraicNumbers.sqrtTwo_add_sqrtThree_must_return` | $19591$ 位（高于默认的 $4096$ 位，默认上限下不强制）、指数 $4$、 $5$ 项、 $37$ 节点、 $981$ 字节、 $25$ 个分解单元、 $15$ 个 Sturm 链单元 | $18$ 位、指数 $1$、 $4$ 项、 $29$ 节点、 $161$ 字节、 $16$ 个分解单元、 $9$ 个 Sturm 链单元 |
| `compare` 比较 $\sqrt 2$ 与 $\sqrt 3$ | `AlgebraicNumbers.sqrtTwo_compare_sqrtThree_must_return` | $1133$ 位、 $3$ 项、 $6$ 个 Sturm 链单元 | $11$ 位、 $2$ 项、 $0$ 个 Sturm 链单元 |
| 细化 $\sqrt 2$ 到宽度 $1/4$ | `AlgebraicNumbers.sqrtTwo_refine_must_return` | $89$ 位 | $7$ 位 |
| $i$ 的最小多项式 | `AlgebraicNumbers.iCert_minimalPolynomial_must_return` | $2497$ 位、 $3$ 项、 $15$ 节点、 $131$ 字节、 $9$ 个分解单元 | $5$ 位、 $2$ 项、 $7$ 节点、 $45$ 字节、 $4$ 个分解单元 |
| $3 + 4i$ 的最小多项式 | `AlgebraicNumbers.complexMinimalPolynomial_must_return` | $5037$ 位（高于默认上限，默认上限下不强制）、 $15$ 节点、 $266$ 字节、 $9$ 个分解单元 | $7$ 位、 $10$ 节点、 $140$ 字节、 $4$ 个分解单元 |
| `field(x^2-2,1)` 生成元在嵌入处的求值 | `AlgebraicNumbers.sqrtTwo_evaluate_must_return` | $4021$ 位、 $3$ 项、 $242$ 字节、 $9$ 个分解单元、 $6$ 个 Sturm 链单元 | $7$ 位、 $2$ 项、 $96$ 字节、 $4$ 个分解单元、 $4$ 个 Sturm 链单元 |
| $1/(\sqrt 2 + i)$ | `AlgebraicNumbers.sqrtTwoPlusI_reciprocal_must_return`（估计 `sqrtTwoPlusI_reciprocal_estimate`） | $4649$ 位（高于默认上限，默认上限下不强制）、指数 $2$、次数 $2$、 $3$ 项、 $15$ 节点、 $254$ 字节、 $9$ 个分解单元、 $1$ 个输入字节、 $6$ 个 Sturm 链单元（同时取这些值） | $14$ 位、指数 $2$、次数 $2$、 $2$ 项、 $13$ 节点、 $115$ 字节、 $4$ 个分解单元、 $1$ 个输入字节、 $4$ 个 Sturm 链单元 |
| $(\sqrt 2 + i) + (\sqrt 2 + i)$ | `AlgebraicNumbers.sqrtTwoPlusI_add_must_return`（估计 `sqrtTwoPlusI_add_estimate`） | $19591$ 位（高于默认上限，默认上限下不强制）、指数 $4$、次数 $4$、 $5$ 项、 $37$ 节点、 $981$ 字节、 $25$ 个分解单元、 $1$ 个输入字节、 $15$ 个 Sturm 链单元（同时取这些值） | $10$ 位、指数 $2$、次数 $4$、 $4$ 项、 $20$ 节点、 $143$ 字节、 $4$ 个分解单元、 $1$ 个输入字节、 $4$ 个 Sturm 链单元 |
| 两个分别构造的 `field(x^2-2,1)` 中生成元之积 | `Polynomials.sqrtTwo_separate_square_witness` | $993$ 位、 $6$ 个 Sturm 链单元 | $5$ 位、 $4$ 个 Sturm 链单元 |
| 两个分别构造的 `field(x^2-2,1)` 中生成元之和 | `Polynomials.sqrtTwo_separate_sum_witness`（义务 `Polynomials.SeparateImplements`） | 默认代数数上限下 $993$ 位 | $5$ 位、指数 $1$、次数 $2$、 $2$ 项、 $20$ 节点、 $97$ 字节、 $1$ 个输入字节、 $4$ 个 Sturm 链单元 |
| $\mathbb Q(\sqrt 2)$ 中 $a \cdot a$ 与 $1/(1 + a)$ | `Polynomials.sqrtTwo_square_stated_witness`、`Polynomials.sqrtTwo_div_stated_witness` | $5$ 位 | $4$ 位 |
| $(2^{40} + 2^{40} a)^2$ | `Polynomials.sqrtTwo_unreduced_storage_witness` | $165$ 位；字节精确，为 $296$ | $84$ 位、 $296$ 字节 |
| $\mathbb Q(\sqrt 2)$ 上 $x^2 \div (x - 1)$ | `Polynomials.fieldDivRem_stated_witness` | 默认尺寸上限下 $5$ 位；见证的证明把陈述的估计界在 $42$ 节点、 $366$ 字节之内（证明中的上界 `fpBig`，不是阈值） | $4$ 位、 $18$ 节点、 $116$ 字节（ $17$ 节点或 $115$ 字节时失败；库在 $42$ 节点、 $366$ 字节也返回） |
| 有序除法 ex2：`lex` 下 $x y^2$ 除以 $x y - 1$ 与 $y^2 - 1$ | `Monomials.divide_ex2_terms_witness` | 估计至少 $3$ 项（第一步合并 $x y^2$ 与 $y (x y - 1)$，项数相加）；操作数与结果至多 $2$ 项，`max_terms` 为 $2$ 时检查可以拒绝每个值 | $2$ 项（ $1$ 项时失败） |
| 有理数上 $x^2 \div (x - 1)$ | `Polynomials.ratDivRemEstimate_terms_witness` | 估计至少 $3$ 项（合并 $x^2$ 与 $x^2 - x$） | $2$ 项（ $1$ 项时失败） |
| $\mathbb Q(\sqrt 2)$ 上 $\gcd(x^2 - 1, x - 1)$ | `Polynomials.fieldGcd_stated_witness` | $5$ 位 | $4$ 位 |
| `grlex` 下 $\gcd(x^2 + 2 y^3, 0)$ | `Polynomials.mvGcd_stated_witness` | $5$ 位 | $3$ 位 |
| `grlex` 下 $\gcd(x + 1, x)$，分解路径 | `Polynomials.mvGcd_factors_witness` | $1039$ 位；证明中的因子估计上界（私有的 `gw_W`，不是估计本身）为指数 $2$、次数 $2$、 $4$ 项、 $152$ 节点、 $376$ 字节、 $4$ 个分解单元与 $2$ 个变量名字节 | $3$ 位；指数 $1$、次数 $1$、 $2$ 项、 $19$ 节点、 $47$ 字节、 $0$ 个分解单元与 $2$ 个变量名字节 |
| 有理数 $(2/3)^{-5}$（`Fields.ratPowCheck` 的估计 $\lvert n \rvert \cdot \mathit{bits}(a) + 1$，版本 2 第一轮起） | `Fields.ratPow_returned_witness` | $11$ 位 | $9$ 位 |

无理部分上的复运算：上表的 $1/(\sqrt 2 + i)$ 与 $(\sqrt 2 + i) + (\sqrt 2 + i)$ 是登记的见证，库恰在所列的联合上限下返回 $\sqrt 2/3 - i/3$ 与 $2 \sqrt 2 + 2i$ 的证书。第三次再审的复核者另以全部上限取陈述阈值运行了 $\sqrt 2 + i$ 的取负、共轭、`norm_squared`、与 $i$ 之积、减 $i$ 与 `mathematically_equals`，库都返回，但它们没有登记的见证。无理部分上的商与幂、带无理部分的值的最小多项式，以及非实且带无理部分的嵌入下的求值，既没有见证，也没有在陈述阈值上运行，由 cas/0.5/V02/T05 核对与收紧。多元 GCD 分解路径的界对样本的比值只是观察，不是一般结论：集成者的 $309$ 对二元操作数中，陈述的位数至少是库的 $300$ 倍，项数、节点与字节至少是 $4/3$、 $2.1$ 与 $1.8$ 倍；集成核查的 $401$ 个样本中，位数之比低至 $24.5$ 倍（一元）与 $141$ 倍（二元），项数之比低至 $1.25$ 倍，而陈述的度量在每个分量都不低于库。契约的 Coarse stated bounds 不再写样本比值，只保留 `grlex` 下 $\gcd(x + 1, x)$ 自 $1039$ 位（库自 $3$ 位）的例子。

精确的度量（陈述等于库）：有理路径与捷径（实代数数的 $(2/3)^{-5}$ 自 $9$ 位， $\sqrt 2/0$ 的 `DivisionByZero`， $\sqrt 2$ 的最小多项式）、复数的有理部分（ $i \cdot i$、 $i + i$、 $i^2$、 $1/i$、 $(1 + 2i)/(3 - 4i)$）、保留多项式的根 $i$ 的最小多项式、 $\mathbb Q(i)$ 中的求值、`mathematically_equals` 比较 $i$ 与根 $i$、零除数、全部变量名检查（集成扫描 $440$ 个案例）、数域乘积与商的存储（ $672$ 个案例的节点与字节都精确）、有理数 GCD（ $3$ 位），`from_rational`（第四轮扫描的 $14$ 个案例：以陈述的度量为联合上限时返回，任一度量少一时失败）、映射对象 `Narrowing`、`RationalValues` 与 `RationalCoefficients` 的位数阈值（ $28$ 个案例）与 `Narrowing`、`RationalValues` 的输入字节阈值（ $24$ 个案例；`RationalCoefficients` 经组合入口多出的一个输入字节属于组合入口），以及存储的下界见证 `Monomials.divide_ex2_storage_rejects` 与 `Polynomials.mvGcd_storage_rejects`（库恰在其上一个值返回）。

#### 规格不能检出的变异

下列实现满足全部陈述的义务，而行为与库不同，规格不能检出：

1. 固定一个过大有效证书的代数数实现（实与复）：契约只经结果检查约束返回的证书，必须返回的见证假设证书的度量在上限内；只有检查返回证书的测试能检出。
2. 计费过多的实现：规格不给计费量上界，计费超过预算的实现从不返回而满足义务；只有 `work_used` 的测试能检出。
3. 在粗界区域内过度拒绝的实现：在库的阈值与陈述的粗界之间报告 `ResourceLimit`，例如 $\sqrt 2 + \sqrt 3$ 在 $18$ 与 $19590$ 位之间、 $3 + 4i$ 的最小多项式在 $5037$ 位以下（包括默认上限）、 $1/(\sqrt 2 + i)$ 在 $14$ 与 $4648$ 位之间、 $\gcd(x + 1, x)$ 在 $1039$ 位以下、ex2 与有理数上的 $x^2 \div (x - 1)$ 在 `max_terms` 为 $2$ 时。
4. 机器字区域：陈述的（粗）素数界或代换进制之积不低于 $2^{32}$ 时（多元 GCD 分解路径的 `Polynomials.MvGcdWords`，代数数分解的素数界 `AlgebraicNumbers.wordPrimes`），检查可以拒绝每个值，那里总报 `ResourceLimit` 的实现不能检出，只陈述返回值的部分正确性。默认尺寸上限内的操作数可以达到这个区域，而库所试的素数远小于这个界：`Polynomials.mvGcdWords_dense_witness` 的第一操作数在两个变量中各为 $15$ 次、系数 $6$ 位（ $256$ 项，像的次数为 $255$），陈述素数界为 $4856697400$。
5. 跳过陈述为估计的检查的实现：估计超过上限只容许 `ResourceLimit`，不禁止返回值，所以跳过数域乘积未约化的存储、分解单元、Sturm 链等陈述为估计一部分的中间检查的实现满足义务，在库报告 `ResourceLimit` 处返回值，例如 $(2^{40} + 2^{40} a)^2$ 在 $277$ 至 $295$ 字节（库需要 $296$ 字节；第三次再审复核者的 `X4UnreducedSkip`）；只有上限测试能检出。负责人决定列明而不改结果关系。
6. 退化的尺寸上限与参数：尺寸上限与检查的参数由精化绑定；在低于见证的上限下（如 `max_input_bytes = 0`，这时库也拒绝每个带名字的多项式）总报 `ResourceLimit` 的实现无法区分。
7. 没有陈述的运算：`ComplexAlgebraic::refine`、`nth_root`，`ComplexAlgebraic::new` 与 `from_real` 的构造检查，带排除条件的代数点求值（`evaluate_complex` 与 `evaluate_algebraic` 各入口），作为公开运算的 `Polynomial::extended_gcd` 与素域 GCD，以及宽度不为正的细化。

第三轮起能检出、此前不能检出的变异：多元 GCD 分解路径上总报 `ResourceLimit` 的实现（`Polynomials.mvGcd_factors_witness`、`Polynomials.mvGcdCheck_factors_not_alwaysRejects`）、分别构造的数域上总报 `ResourceLimit` 的积（`Polynomials.sqrtTwo_separate_square_witness`，此前只有前提）、对某个所存嵌入总报 `ResourceLimit` 的求值（`AlgebraicNumbers.NumberFieldEmbedding.EvaluateImplements`）、在某组上限下总报 `ResourceLimit` 的最小多项式（族形式），以及总是失败的 `compare` 与 `mathematically_equals`；总报 `ResourceLimit` 的数域除法、`FieldPolynomial` 带余除法与各 GCD（分解路径之外）在覆盖陈述度量（操作数、估计与结果）的尺寸上限下（如默认尺寸上限）也被排除。第三轮曾把跳过未约化乘积检查的实现列为已检出，这不成立：`Polynomials.sqrtTwo_unreduced_storage_witness` 只说 $295$ 字节时检查可以拒绝，见上面第 5 项。第四轮起另能检出：分别构造的数域上总报 `ResourceLimit` 的和（`Polynomials.sqrtTwo_separate_sum_witness`，义务 `Polynomials.SeparateImplements`；差与商的义务已陈述，但没有登记的见证），总报 `ResourceLimit` 的映射对象 `Narrowing`、`RationalValues`、`RationalCoefficients` 与 `from_rational`（各自的必须返回见证），以及在无理部分上的复运算 $1/(\sqrt 2 + i)$ 与 $(\sqrt 2 + i) + (\sqrt 2 + i)$ 总报 `ResourceLimit` 的实现（自 $4649$ 与 $19591$ 位起，高于默认上限）。

### 第三次再审之后的修订

本节记录第四轮修订（casxi-cas `62755a3` 与 `5d17630`，在 `8d1941a` 之上，没有变基）。版本 2 的第三次独立再审（2026-10-19，需求视角与 Lean 严格性视角各一名审查者，复核者交叉核对）审查 casxi-cas `verify/field-spec-v2` 的 `8d1941a` 与本提案当时的文本 `b8bb62b`，两名审查者与复核者都附次要意见接受（ACCEPT WITH MINOR），没有阻塞或主要意见。成立的部分：四个模块的 679 条登记定理都存在、都是定理、只用三条标准公理，收据 `20261019T083313Z`、`20261019T091645Z` 与 `20261019T092620Z` 的 309 个输入与 `8d1941a` 逐字节相同；第二次再审的主要意见已按负责人的方案 (a) 解决，它的强制探针在 `8d1941a` 上被驳倒，35 个登记的见证在库上恰以所述上限成立；复核者另以全部上限取陈述阈值运行了 $\sqrt 2 + i$ 上的八个复运算，库都返回；第二次再审的次要意见所列各项都已陈述，没有范围变更。

次要意见（按复核者的编号）：

1. 分别构造的数域的义务只写在文档注释中：`Polynomials.taggedSeparateCheck` 的所存证书、估计与定义域结果都是自由参数，只有积有见证，`taggedSumEstimate` 与 `taggedDivEstimate` 不在登记定理的闭包中；本提案只说 `z` 与 `w` 由文档注释约束，又把分别构造的数域上总报 `ResourceLimit` 的实现一概列为已检出。
2. FLD-R12 与 FLD-R13 的入口列称映射对象 `Narrowing`、`RationalValues`、`RationalCoefficients` 与 `RealAlgebraic::from_rational`、`ComplexAlgebraic::from_rational` 有陈述的检查，而规格没有，它们也没有列为未覆盖；契约的代数数未覆盖一条没有点名 `new`、`from_real` 与 `evaluate_complex_*`。
3. 估计超过上限只容许 `ResourceLimit`、不禁止返回值，所以跳过陈述为估计一部分的检查的实现满足义务（复核者的新发现 `X4UnreducedSkip`：跳过未约化乘积存储检查的实现在 $277$ 至 $295$ 字节返回 $(2^{40} + 2^{40} a)^2$，而库报告 `ResourceLimit`），本提案却把这个变异列为已检出。
4. 若干粗阈值高于默认的 `max_integer_bits`（ $4096$ 位）：文档的例子 $\sqrt 2 + \sqrt 3$（ $19591$ 位）与 $3 + 4i$ 的最小多项式（ $5037$ 位），以及 $1/(\sqrt 2 + i)$（ $4649$ 位）与 $(\sqrt 2 + i) + (\sqrt 2 + i)$（ $19591$ 位），默认上限下义务不强制它们，而负责人的决定段没有记录对此的接受。
5. 粗界表不全：有序除法与长除法的步骤合并工作多项式与倍式、项数相加，ex2 与有理数上的 $x^2 \div (x - 1)$ 都陈述为至少 $3$ 项（库自 $2$ 项），没有列出；表中 `FieldPolynomial` 除法的 $32$ 节点、 $194$ 字节不在任何 Lean 陈述中（见证固定默认尺寸上限，其证明只把估计界在 $42$ 节点、 $366$ 字节之内），多元 GCD 的“因子估计”是证明中的私有上界 `gw_W`，不是估计。
6. 无理部分上的复运算没有登记的必须返回见证；本提案所引的抽查阈值出自为 `4e596d2` 写的 `R3IrrationalSpot` 与 `R3IrrationalEval`，它们在 `8d1941a` 上不再能编译（复核者以 `X1IrrationalSpot` 重述）。

细项：FLD-R07、FLD-R12 与变异一节把“覆盖操作数的尺寸上限”当作排除总报 `ResourceLimit` 的充分条件（`max_terms` 为 $2$ 时 ex2 是反例）；FLD-R09 与变异第 4 项把机器字区域说成所试素数或进制超出机器字的区域，而 Lean 中是陈述的粗素数界不低于 $2^{32}$ 的区域，默认尺寸上限内的输入可以达到；所引的 `R3AlgebraicFixed` 在 `8d1941a` 上不再能编译；契约仍把集成者样本的最小比值写成一般结论；契约的 Error priorities 没有复数倒数与商的例外；FLD-R13 把 $i$ 与 $3 + 4i$ 的最小多项式归入“无理路径”。驳回一项：需求视角把 $i$ 的最小多项式（ $2497$ 位）列为高于默认上限，而 $2497 \lt 4096$。

负责人的决定（2026-10-19）：

- **高于默认上限的粗阈值**：接受并记明，见 [第二次再审之后的修订](#第二次再审之后的修订) 的决定段与差异表的“粗界”一行；收紧留给 cas/0.5/V02/T05。
- **分别构造的数域**：像 `AlgebraicNumbers.NumberFieldEmbedding.EvaluateImplements` 那样在 Lean 中定义义务，并为和或商登记在库上核对的见证。
- **映射对象与 `from_rational`**：陈述检查，各有不拒绝定理与一个在库上核对的必须返回见证，不作范围变更。
- **跳过陈述为估计的检查**：列为规格不能检出的变异，结果关系不变。
- **除法步骤的项数**：列出合并项数的过度近似，表中的数证明或改标为证明中的上界。
- **无理部分上的复运算**：登记 $1/(\sqrt 2 + i)$ 的必须返回见证并在库上核对，记明其余没有核对的运算。
- 细项都按要求改。

第四轮修订分两个提交：`62755a3` 改 Lean 与登记表，`5d17630` 改契约与两份代数数功能文档。

1. **分别构造的数域**：新增 `Polynomials.TaggedOp`（加、减、乘、除）、`TaggedOp.apply`（`Fields.NumberField.Tagged` 的四个运算）与 `TaggedOp.estimate`（和与差为 `taggedSumEstimate`，积为 `taggedMulEstimate`，商为 `taggedDivEstimate`）。义务 `Polynomials.SeparateImplements` 对两个域满足 `AlgebraicNumbers.NumberFieldEmbedding.StoredEmbedding` 的每对所存证书 `z`、`w` 要求以 `taggedSeparateCheck`、该运算的估计与定义域结果满足 `Fields.Implements`。登记 `separateImplements_satisfiable`（每个运算、任何计费量）与 `sqrtTwo_separate_sum_witness`：两个分别构造的 `field(x^2-2,1)` 的生成元之和在默认代数数上限下自 $993$ 位起必须返回 $2a$，库自 $5$ 位返回。三个估计都进入登记定理的闭包。差与商的义务已陈述，没有登记的见证；库对 $a/a'$ 自 $5$ 位返回，另 $16$ 个分别构造的域上的运算在 $993$ 位返回。
2. **映射对象与 `from_rational`**：`Polynomials.MatrixDomain`（有理、实、复）与 `MatrixDomain.contains`；`narrowingOp`（`Narrowing`）与 `rationalValuesOp`（`RationalValues`）及其检查 `narrowingCheck`、`rationalValuesCheck`：复核值的度量 `AlgebraicNumbers.ComplexCert.size`，它覆盖虚部的判零（`AlgebraicNumbers.ComplexCert.parts_size_le`），像不再检查。`ratCoefficients`（`RationalCoefficients`，有理数到数域的全同态，`toElement_of_rat`）及其检查 `ratCoefficientsCheck`：有理数的位数与像的常数多项式。`AlgebraicNumbers.RealCert.fromRationalCheck` 与 `ComplexCert.fromRationalCheck`：有理数的位数与结果证书 `ofRat q` 的度量（`ComplexCert.ofRat_size_bounds`：它覆盖库所复核的 $q$ 与 $0$ 的实证书）。五个检查都有不拒绝定理；值的引理 `narrowingOp_real_iff` 与 `rationalValuesOp_mapped_iff`；必须返回的见证 `narrowing_stated_witness`（ $\sqrt 2$ 收窄到实数域，自 $2$ 位）、`rationalValues_stated_witness`（ $1/2$，自 $2$ 位）、`ratCoefficients_stated_witness`（ $1/2$ 映入 $\mathbb Q(\sqrt 2)$，自 $2$ 位）、`AlgebraicNumbers.realFromRational_must_return`（ $2$ 位、重数 $1$、次数 $1$、 $3$ 节点、 $12$ 字节）与 `complexFromRational_must_return`（ $7$ 节点、 $22$ 字节），都恰为库的最小上限。与代码的核对：`outside()` 先调用 `storage_cost` 再判虚部为零，两者都由值的度量界定，像不再检查；`RationalCoefficients::apply` 计费一单位后把 $q$ 作为 $a$ 的多项式的常数项插入，检查 $q$ 的位数与项数；实代数数的 `from_rational` 复核有理数后检查证书；`ComplexAlgebraic::from_rational` 检查 $q$ 与 $0$ 的实证书与结果，都不超过 `ofRat q` 的度量。契约的 Algebraic numbers beyond their values 现在点名 `ComplexAlgebraic::new` 与 `from_real` 的构造检查和 `evaluate_complex`、`evaluate_algebraic` 各入口。
3. **无理部分上的复运算**：登记 `AlgebraicNumbers.sqrtTwoPlusI_valid`、`sqrtTwoPlusI_size`、`sqrtTwoPlusI_reciprocal_estimate`、`sqrtTwoPlusI_reciprocal_must_return`、`sqrtTwoPlusI_add_estimate` 与 `sqrtTwoPlusI_add_must_return`。 $1/(\sqrt 2 + i)$ 在 $4649$ 位、指数 $2$、次数 $2$、 $3$ 项、 $15$ 节点、 $254$ 字节、 $9$ 个分解单元、 $1$ 个输入字节与 $6$ 个 Sturm 链单元（素数界 $1480$）同时成立的上限下必须返回， $(\sqrt 2 + i) + (\sqrt 2 + i)$ 在 $19591$ 位、指数 $4$、次数 $4$、 $5$ 项、 $37$ 节点、 $981$ 字节、 $25$ 个分解单元、 $1$ 个输入字节与 $15$ 个 Sturm 链单元（素数界 $3880$）同时成立的上限下必须返回；库恰在这些联合上限下返回 $\sqrt 2/3 - i/3$ 与 $2 \sqrt 2 + 2i$ 的证书，其余上限取这些值时自 $14$ 位与 $10$ 位返回。其余没有核对的运算见 [粗界与库阈值](#粗界与库阈值)。
4. **粗界与变异**：契约的 Minimal polynomial 例子、Request context 与 Coarse stated bounds，以及两份代数数功能文档，写明 $\sqrt 2 + \sqrt 3$、 $3 + 4i$ 的最小多项式、 $1/(\sqrt 2 + i)$ 与 $(\sqrt 2 + i) + (\sqrt 2 + i)$ 的阈值高于默认上限、默认上限下不被强制。登记 `Monomials.divide_ex2_terms_witness` 与 `Polynomials.ratDivRemEstimate_terms_witness`：陈述的估计至少 $3$ 项；ex2 的操作数与结果至多 $2$ 项，`max_terms` 为 $2$ 时检查可以拒绝每个值，而库从 `max_terms` 为 $2$ 起返回两者。契约不再写 $32$ 节点与 $194$ 字节，改为默认尺寸上限下强制、见证的证明把估计界在 $42$ 节点与 $366$ 字节之内（库自 $18$ 节点、 $116$ 字节）。新增契约条款 Checks stated as estimates（例子是 $(2^{40} + 2^{40} a)^2$ 在 $295$ 字节，库需要 $296$），Specification correspondence 的引言另有一句；结果关系不变。
5. **措辞**：`Monomials` 有序除法一节与契约引言改为“覆盖陈述的度量（操作数、估计与结果）的尺寸上限，如默认尺寸上限”；`Polynomials.MvGcdWords`、`mvGcdCheck` 与三条 `mvGcdCheck_factors_*` 的文档注释改为“进制之积或陈述的（粗）素数界不低于 $2^{32}$”，例子登记为 `Polynomials.mvGcdWords_dense_witness`（两个变量各为 $15$ 次、系数 $6$ 位、 $256$ 项的稠密第一操作数，像的次数为 $255$，陈述素数界 $4856697400$）；契约删去集成者样本比值的一句，只留 `grlex` 下 $\gcd(x + 1, x)$ 自 $1039$ 位（库自 $3$ 位）的例子；Error priorities 第 1 条写出 `ComplexAlgebraic::reciprocal` 与 `divide` 的例外（ $1/(0 + 0i)$ 在 $1$ 位或重数上限为 $1$ 时是 `ResourceLimit`，自 $2$ 位且重数上限为 $2$ 起是 `DivisionByZero`），第 3 条引用它。casxi-cas 中不引用探针；第三次再审的探针 `X1`、`X4`、`M1`、`M2`、`M4`、`M5`、`M6`、`P2`、`P5` 与 `P7` 在 `5d17630` 上都能编译，只用三条标准公理。

在库上的核对（以第四轮工作树构建的运行器，release 构建）：新的必须返回见证都恰在所述上限下成立，没有失败；`from_rational` 的度量在 $14$ 个案例中都精确（以陈述的度量为联合上限时返回，任一度量少一时失败）；映射对象的位数阈值在 $28$ 个案例中、`Narrowing` 与 `RationalValues` 的输入字节阈值在 $24$ 个案例中都等于陈述值；四个分别构造的域上的运算在 $4$ 位失败、自 $5$ 位返回；`max_terms` 为 $1$、 $2$、 $3$ 时 ex2 与 $x^2 \div (x - 1)$ 依次失败、返回、返回；`FieldPolynomial` 的除法在 $42$ 节点、 $366$ 字节与 $18$ 节点、 $116$ 字节都返回，在 $17$ 节点或 $115$ 字节失败。映射对象的核对经公开的组合入口（`AlgebraicMatrix::convert` 与 `to_rational`、`FieldPolynomial::from_rational_polynomial`），映射本身的检查与组合入口的检查没有分开，阈值在每个抽样中一致。

第四轮之后的登记定理：`Casxi.Spec.Fields` 仍为 190 条，`Casxi.Spec.Monomials` 由 97 条变为 98 条，`Casxi.Spec.Polynomials` 由 175 条变为 188 条，`Casxi.Spec.AlgebraicNumbers` 由 217 条变为 229 条；四个模块由 679 条变为 705 条（增 26 条、删 0 条），`5d17630` 上全部 13 个规格模块共 1839 条（第三次再审时 1813 条）。新增定理的文档注释都以 `Feature: <功能 ID>.` 开头（`Narrowing` 与 `RationalValues` 的六条为 `cas.linear-algebra.matrix-domains`），705 条只依赖 `propext`、`Classical.choice` 与 `Quot.sound`。其他规格与证明用到的名称（`Fields.chargeMany`、`chargeMany_valid`、`chargeMany_limits`、`chargeMany_work_bounded`、`Tri` 与 `Tri.Sound`、`Fraction`、`ratBits`、`Polynomials.divRemOp`、`densePrime`、`denseInterpret` 与 `Monomials` 的各个序）不变。`univariate-arithmetic` 与 `monomial-orders` 在 `5d17630` 上以单目标门复核，都为 TARGET_VERIFIED（运行 `20261020T002052Z` 与 `20261020T013727Z`）；`prime-field` 的证明不导入系数域规格，没有重跑。

#### 第四轮的已登记定义与陈述

对四个模块去掉注释的机械比较：相对 `8d1941a` 新增 53 个声明（按完整名比较；`RealCert` 与 `ComplexCert` 下各有两对同名声明），改变 0 个、删去 0 个；登记表增 26 条、删 0 条。因此第四轮没有改变任何已登记定义或定理的含义，也没有减弱的陈述。只改文档注释（陈述不变）的有：

- `Polynomials.MvGcdWords`：另加一句，说明陈述的素数界是粗的，随像的次数与高度增长，而不随库所试的素数增长，并给出 `mvGcdWords_dense_witness` 的例子。
- `Polynomials.mvGcdCheck`：“编码或素数超出机器字之处”改为“进制之积或陈述的（粗）素数界不低于 `2 ^ 32` 之处”；`mvGcdCheck_factors_not_rejects`、`mvGcdCheck_factors_words` 与 `mvGcdCheck_factors_not_alwaysRejects` 同样改写。
- `Polynomials.taggedSeparateCheck`：最后一句原先以文字定义义务（“实现 `run` 的义务是 `Fields.Implements amounts (fun l => taggedSeparateCheck y l z w x x' (estimate x x') (op x x')) (op x x') run`”），改为“实现的义务是 `SeparateImplements`，它固定运算的估计与定义域结果，并对两个域可能存储的证书 `z` 与 `w` 量化”。
- 节与模块注释：`Monomials` 有序除法一节的“覆盖操作数的尺寸上限”改为“覆盖陈述度量（操作数、估计与结果）的尺寸上限”，并加上 `maxTerms` 为 $2$ 的情形；`Polynomials` 的模块注释点名映射对象，数域一节点名 `SeparateImplements`，多元 GCD 一节说明 `MvGcdWords`；`AlgebraicNumbers` 的模块注释与尺寸检查一节点名 `from_rational` 的检查。

新增的定义（文档注释从略；命名空间内的定义按全名书写；另有私有的辅助定义与未登记的公开辅助定理 `ratBits_half`、`ratBytes_half`）：

```lean
-- Casxi.Spec.Polynomials
inductive TaggedOp
  | add
  | sub
  | mul
  | div

def TaggedOp.apply : TaggedOp → NumberField.Tagged → NumberField.Tagged →
    Except FieldError NumberField.Tagged
  | .add => NumberField.Tagged.add
  | .sub => NumberField.Tagged.sub
  | .mul => NumberField.Tagged.mul
  | .div => NumberField.Tagged.div

noncomputable def TaggedOp.estimate : TaggedOp → NumberField.Tagged → NumberField.Tagged → Size
  | .add => taggedSumEstimate
  | .sub => taggedSumEstimate
  | .mul => taggedMulEstimate
  | .div => taggedDivEstimate

def SeparateImplements (y : AlgebraicLimits) (op : TaggedOp) (x x' : NumberField.Tagged)
    (amounts : ComplexCert → ComplexCert → List ℕ)
    (run : ComplexCert → ComplexCert → State → (ℕ → Observations) →
      Except OpError NumberField.Tagged × State) : Prop :=
  ∀ z w, NumberFieldEmbedding.StoredEmbedding x.1 z → NumberFieldEmbedding.StoredEmbedding x'.1 w →
    Implements (amounts z w)
      (fun l => taggedSeparateCheck y l z w x x' (op.estimate x x') (op.apply x x'))
      (op.apply x x') (run z w)

inductive MatrixDomain
  | rational
  | real
  | complex

def MatrixDomain.contains : MatrixDomain → ComplexCert → Bool
  | .complex, _ => true
  | .real, z => z.isReal
  | .rational, z => z.isRational

def narrowingOp (d : MatrixDomain) (z : ComplexCert) : Except FieldError (MapResult ComplexCert) :=
  .ok (if d.contains z then .mapped z else .notInDomain)

def rationalValuesOp (z : ComplexCert) : Except FieldError (MapResult ℚ) :=
  .ok (if z.isRational then .mapped z.real.lower else .notInDomain)

noncomputable def narrowingCheck (sl : SizeLimits) (l : Limits) (z : ComplexCert) :
    SizeCheck (MapResult ComplexCert) :=
  mapCheck l sl z.size fun _ => ⊥

noncomputable def rationalValuesCheck (sl : SizeLimits) (l : Limits) (z : ComplexCert) :
    SizeCheck (MapResult ℚ) :=
  mapCheck l sl z.size fun _ => ⊥

noncomputable def ratCoefficients (F : NumberField) : PartialHom ℚ F.Carrier :=
  PartialHom.ofRingHom (AdjoinRoot.of F.minimal)

noncomputable def ratCoefficientsCheck (F : NumberField) (sl : SizeLimits) (l : Limits) (q : ℚ) :
    SizeCheck (MapResult F.Carrier) :=
  mapCheck l sl (ratSize q) fun e => ratPolySize (F.toElement e).poly

-- Casxi.Spec.AlgebraicNumbers
noncomputable def RealCert.fromRationalCheck (x : SizeLimits) (l : Limits) (q : ℚ) :
    SizeCheck RealCert :=
  SizeCheck.ofSizes l x (ratSize q) ⊥ RealCert.size

noncomputable def ComplexCert.fromRationalCheck (x : SizeLimits) (l : Limits) (q : ℚ) :
    SizeCheck ComplexCert :=
  SizeCheck.ofSizes l x (ratSize q) ⊥ ComplexCert.size
```

### 首次审查的九个细项

首次独立审查（2026-10-15，覆盖 cas/0.5/V02 与 cas/0.5/V03 的四个模块）的九个细项在 [地基组件的规格](../../progress/history/cas/2026-10-14-component-specs.md) 中只记了数目。它们出自该审查的报告，逐项及其在版本 2 中的处理如下；只涉及 `Casxi.Spec.Functions` 的部分属于 [CAS-FUNC-001](cas-function-registry.md)，在那里处理，这里不判定。

| 细项 | 内容 | 本提案范围内的处理 |
| --- | --- | --- |
| N1 | 带撇号的登记定理：`NumberField.one_ne_zero'`、`Monomials.zero_le'`，另有 `Functions` 的三个 | 已改名，四个模块中没有带撇号的定理名；`Functions` 的名称属于 CAS-FUNC-001 |
| N2 | 约 95 个声明缺文档注释，包括数域元素的解释与运算 | 四个模块的每个定义与定理都有文档注释，版本 2 新增的定理以 `Feature:` 开头 |
| N3 | 见证退化或缺失：`fraction_witness` 不体现约分；见证数域的次数为 1，没有 $\mathbb Q(\sqrt 2)$ 与两根不相容的见证；ex1 的 `lex`、`grlex` 首项没有见证；另有 `Functions` 的查找与 `asin` 见证 | 已由 `Fields.fraction_reduction_witness`、`sqrtTwo` 的见证（`sqrtTwo_inverse_generator`、`sqrtTwo_not_compatible`、`sqrtTwo_mismatch`）与 `Monomials.lex_leading_witness`、`grlex_leading_witness` 解决；版本 2 另加请求上下文下的见证 |
| N4 | 规格模块中的全局实例：`Fact (Nat.Prime 7)` 与 `α ×ₗ β` 的有序可消加法幺半群实例对每个导入者可见 | 两者都改为 `scoped` 实例 |
| N5 | `WordModulus` 未被使用，模数小于 $2^{32}$ 的前提不约束任何东西 | `wordModulus_mul_lt` 说明两个小于字模数的代表之积小于 $2^{64}$ |
| N6 | `ratPow_zero_neg` 只覆盖指数 $-1$ | `ratPow_zero_of_neg` 覆盖每个负指数 |
| N7 | 文档注释的说法没有定理：部分同态一节把有理数到 `ZMod p` 的约化称为嵌入；另有 `Functions` 的两处 | 措辞已改；版本 2 的部分同态一节说明交换环与请求上下文 |
| N8 | 提案的未覆盖列表不全（`tan`、反三角函数的特殊点、`abs`、 $i^n$、`rootn` 的导数） | 只涉及 `Functions`，属于 CAS-FUNC-001 |
| N9 | FLD-R02 不对称：素域与数域没有除法，有理数没有求逆 | `Fields.primeDivOp`、`NumberField.divOp`、`ratInvOp` 及其定理（FLD-R02 所列） |

### 再审与复核

版本 2 改变了已登记定义与陈述的含义，须经独立规格再审：需求视角（对照本提案、计划、功能文档、契约与代码）与 Lean 严格性视角（空真与不可满足的前提、一律拒绝的变体、见证、公理与登记）各一名审查者，由复核者交叉核对。再审在本仓库单独记录，与任何实现审查分开；再审通过之前 cas/0.5/V02/T00 不能结案，casxi-cas 合并版本 2 之前变基到最新的 `main` 并运行完整检查。上表中标为范围变更的条目与第三轮标为“减弱成功义务”的条目连同理由由再审独立复核。版本 2 的首次独立再审（2026-10-18）不接受，意见与修订见 [首次再审之后的修订](#首次再审之后的修订)；第二次独立再审（同日）也不接受，负责人的决定、意见与第三轮修订见 [第二次再审之后的修订](#第二次再审之后的修订)。第三轮修订另经两次独立核查：与决定无关的修正 `445dfbc` 不接受（阻塞意见是未约化乘积的存储），集成提交 `8d1941a` 接受，只有三个细项：契约 Coarse stated bounds 一条把集成者 $309$ 对样本中的最小比值写成一般结论；`Polynomials.taggedSeparateCheck` 的两个所存嵌入证书 `z` 与 `w` 只在文档注释中约束，契约的参数一条没有点名它们；集成报告记错了四个遗留警告的来源（不涉及仓库）。前两项已在第四轮改正：契约只保留 $\gcd(x + 1, x)$ 的例子，`Polynomials.SeparateImplements` 对所存证书全称量化。第三次独立再审（2026-10-19，同样两种视角的审查者与复核者）审查 casxi-cas `8d1941a` 与本提案 `b8bb62b`，结论为附次要意见接受，意见、负责人的决定与第四轮修订见 [第三次再审之后的修订](#第三次再审之后的修订)。它重新编译了前两次再审与第三轮核查的探针（第三轮核查的探针包括 `V3StorageGap`、`V3AlwaysLimit` 与 `V4Probes`），逐项说明意见已解决或残留为何仍成立：通用关系保留的检查参数、检查的参数、粗界、机器字区域与 [规格不能检出的变异](#规格不能检出的变异)。第二次再审中因签名改变而不再能编译的探针，由第三次再审的 `M1Restated`（Lean 严格性视角）与 `P2RoundTwoRestated`（需求视角）按 `8d1941a` 的定义重述，两者在 `8d1941a` 与第四轮的 `5d17630` 上都能编译；为 `f6df407` 写的 `R3AlgebraicFixed` 与集成者为 `4e596d2` 写的抽查探针 `R3IrrationalSpot`、`R3IrrationalEval` 在 `8d1941a` 上不再能编译，不再引用，抽查的阈值已登记为 `AlgebraicNumbers.sqrtTwoPlusI_reciprocal_estimate` 与 `sqrtTwoPlusI_add_estimate`。第四轮的修改须经修改复核：复核时重新编译第三次再审的探针，逐项说明意见已解决。

建立在版本 1 上的精化证明须按版本 2 的陈述复核：目标 `univariate-arithmetic` 中素域稠密表示的精化（`Casxi.Proofs.UnivariateArithmetic.Dense` 与 `Casxi.Proofs.DenseLists`，用到 `Polynomials.divRemOp`、`densePrime`、`denseInterpret`），以及目标 `monomial-orders`（`Casxi.Proofs.MonomialKeys` 与 `Casxi.Proofs.MonomialOrders`，用到 `Monomials` 的各个序）。这些名称的文字与含义在版本 2 中不变，`Polynomials` 新导入 `Monomials` 与 `AlgebraicNumbers` 只扩大了导入闭包，第二至四轮修订也没有改变它们。每轮修订之后都以绑定修订输入的单目标门运行复核，结果都为 TARGET_VERIFIED，见 [版本 2 的修订记录](../../progress/history/cas/2026-10-18-field-spec-v2-revision.md)；合并之前的完整门以变基后的提交为准。

## 版本 3 的差异

版本 3（2026-10-22）只改素域上的带余除法。版本 2 的 `Polynomials.PrimeDivRemImplements` 对一切被除式与除式量化，而库以 `u32` 表示稠密形式的次数（长度减一），也不对任何上限检查除式的长度，所以对系数超过 $2^{32}$ 个的操作数，这一义务对库不成立（[第五批记录的待决定事项](../../progress/history/cas/2026-10-22-interval-target-registry-items-and-prime-gcd.md#待决定事项) 中的 D3，负责人的决定见 [第六批记录](../../progress/history/cas/2026-10-25-hypergeometric-spec-charge-laws-field-extraction-and-call-arguments.md#负责人的决定)）。负责人决定修订规格：在陈述的机器字区域内容许 `ResourceLimit`，写法与规格已有的机器字区域相同（`Fields.SizeCheck.orAbove`，如 `Polynomials.MvGcdWords` 与 `AlgebraicNumbers.wordPrimes`），不给义务加缩小输入域的前提。下表逐项列出相对版本 2 的变化，包括陈述文字不变、含义随 `primeDivRemCheck` 改变的名称（`PrimeDivRemImplements` 及以它为前提或结论的定理）。未列出的已登记定义与定理，陈述文字和含义都不变，包括 `Casxi.Spec.Fields` 的全部名称、`Polynomials.divRemOp`、`denseLength`、`densePrime`、`denseInterpret`、`DivRemOutcome` 及其定理（它们对每个检查成立）、`intResiduesCheck`，以及 `primeDivRemCheck_zero`（零除数的分支没有改变）。

已登记定理的数目：`Casxi.Spec.Polynomials` 由 188 条变为 192 条（增 4 条，不删），casxi-cas 全部 13 个规格模块由 2428 条变为 2432 条。新定理的文档注释以 `Feature: cas.algebra.factorization.` 开头。

| 项 | 版本 2 | 版本 3 | 理由 | 类别 |
| --- | --- | --- | --- | --- |
| `Polynomials.primeDivRemCheck` | 非零除数时为 `SizeCheck.ofSizes`：被除式的稠密长度超过 `maxFactorCells` 时可以拒绝每个结果，商的长度超过它时可以拒绝每个值，此外不拒绝 | 同一检查再经 `SizeCheck.orAbove (PrimeDivWords a b)`：被除式或除式的系数超过 $2^{32}$ 个时也可以拒绝每个值；`inputsAbove` 不变，零除数仍为 `SizeCheck.unbounded` | 库的次数是长度减一转为 `u32`，即对 $2^{32}$ 取模（`interface.rs` 的 `degree`、`leading_term` 与 `begin_division` 中除式的次数；生成的 Lean 的次数引理见 `Casxi.Proofs.UnivariateArithmetic.Dense`），除式长度又不对任何上限检查。版本 2 在默认尺寸上限下、工作量覆盖计费时要求 $1 \div x^{2^{32}}$ 返回 $q = 0$、 $r = 1$，库却报告 `ResourceLimit`（见 [库在机器字区域的行为](#库在机器字区域的行为)）。按负责人的决定，区域内与 `MvGcdWords` 一样只陈述返回值的部分正确性：可以报告 `ResourceLimit`，返回的值仍须是商与余式 | 范围（减弱成功义务） |
| `Polynomials.PrimeDivWords` | 无 | 新增定义：`AlgebraicNumbers.wordPrimes < denseLength a ∨ AlgebraicNumbers.wordPrimes < denseLength b` | 系数不超过 $2^{32}$ 个的形式，次数至多 $2^{32} - 1$，正是 `u32` 能表示的次数；界沿用 `wordPrimes`，`MvGcdWords` 对进制之积也用它。区域含被除式，因为暂存单元上限可以调到任意 `usize`，上限高于 $2^{32}$ 时更长的被除式通过预留，库返回错误的值，或者（如 $x^{2^{32} + 1}$ 对 $x$ 求余：库在每个所试预算下都用尽预算，步骤不止这一点由代码推出）反复做步骤直到计费失败 | 新增（属于上一行的范围变更） |
| `Polynomials.primeDivRemCheck_not_rejects` | 前提：被除式的稠密长度与商的长度不超过 `maxFactorCells` | 另加前提：被除式与除式的稠密长度都不超过 `AlgebraicNumbers.wordPrimes` | 区域之外结论不变，区域之内见下一行 | 范围（新增前提） |
| `Polynomials.primeDivRemCheck_words` | 无 | 新增：除式非零且在区域内时，在任何上限下检查对每个值都可以拒绝 | 区域的含义 | 新增 |
| `Polynomials.primeDivRem_boundary_witness` | 无 | 新增：在 $\mathbb F_7$ 上，对 $1 \div x^{2^{32} - 1}$（除式有 $2^{32}$ 个系数，次数是最大的 `u32`），新的上下文中没有截止与取消、有全部计费的工作量、暂存单元上限至少为 $1$（ $1$ 的稠密长度）时，每个实现都返回 $q = 0$、 $r = 1$；上限为 $0$ 时不返回值 | 区域之外、紧靠边界的必须返回见证，已在库上按陈述的上限核对（见下文） | 新增 |
| `Polynomials.primeDivRem_words_witness` | 无 | 新增：在 $\mathbb F_7$ 上， $1 \div x^{2^{32}}$（除式有 $2^{32} + 1$ 个系数）与 $x^{2^{32}} \div x$ 都在区域内，在任何上限下检查都可以拒绝它们的商与余式；前者陈述的暂存单元（被除式与商各一个）在默认尺寸上限内，暂存单元上限不小于 $1$ 时不含区域的检查（`SizeCheck.ofSizes` 一项，即版本 2 的检查）不拒绝它，所以只有区域容许拒绝；实现若返回值，前者仍是 $q = 0$、 $r = 1$，后者仍是 $q = x^{2^{32} - 1}$、 $r = 0$ | 区域之内的见证：区域不空，不被暂存单元的检查覆盖，区域内仍不容许错误的值；后者正是库返回错误值的一侧（[库在机器字区域的行为](#库在机器字区域的行为) 中 $x^{2^{32}}$ 对 $x$ 求余得 $x^{2^{32}}$） | 新增 |
| `Polynomials.primeDivRemImplements_guarded_witness` | 无 | 新增：除式非零且在区域内时在任何计费之前报告 `ResourceLimit`、状态不变，其余与 `primeDivRemImplements_witness` 的结果相同的实现，对任何尺寸上限满足 `PrimeDivRemImplements` | 下文提出的代码守卫正是这一结果，精化将证明的就是它；区域容许它这一点由定理而不是文字陈述 | 新增 |
| `Polynomials.PrimeDivRemImplements` | 定义文字：每对操作数以 `primeDivRemCheck` 满足 `Fields.Implements`，零除数不计费 | 定义文字不变；含义随 `primeDivRemCheck` 减弱：区域内可以报告 `ResourceLimit` | 同第一行 | 范围（随第一行减弱成功义务） |
| `Polynomials.primeDivRemImplements_witness` | 陈述：计费为零除数时无、否则一个单位的 `charged` 结果满足 `PrimeDivRemImplements` | 陈述文字不变；结论是版本 3 的较弱义务，只证明它可以满足，不再证明版本 2 的义务可以满足；实现与版本 2 外延相同，因为 `charged` 只读 `inputsAbove` 与 `above`，不读区域所在的 `estimateAbove` | 随 `PrimeDivRemImplements` | 语义（随第一行） |
| `Polynomials.PrimeDivRemImplements.zero_divisor` 与 `primeDivRem_witness` | 陈述：满足 `PrimeDivRemImplements` 的实现对零除数报告 `DivisionByZero`，对 $x^2 \div (x - 1)$ 必须返回 | 陈述文字不变；前提减弱，定理变强，照旧成立：零除数的检查不变， $x^2$ 与 $x - 1$ 在区域之外；`primeDivRem_witness` 的证明补上两个操作数都不超过 $2^{32}$ 个系数 | 随 `PrimeDivRemImplements` | 语义（随第一行） |
| FLD-R08 及其契约对应 | 素域上只检查暂存单元；素域上的正例与反例只有 $x^2 \div (x - 1)$ 与除以零多项式 | 加上区域的条款，正例 $1 \div x^{2^{32} - 1}$ 在暂存单元上限不小于 $1$ 时必须返回，反例 $1 \div x^{2^{32}}$ 在任何上限下都可以拒绝而返回的值仍须正确；契约对应一行加上 Accounting 的 Size limits 与 Parameters of the checks（Current deviations 版本 2 已列出） | 同第一行 | 范围（随第一行） |
| 契约 `docs/conventions/coefficient-fields.md` 与功能文档 `docs/features/algebra/factorization.md` | 契约只在精化定理的说明中提到不超过 $2^{32}$ 个系数的前提；功能文档的 Limitations 只说乘积 | 契约：Univariate polynomials 写明素域的次数是 `u32`，被除式或除式超过 $2^{32}$ 个系数时带余除法与单独求余可以报告 `ResourceLimit`，此外与任何操作数一样只有两种结果：所有计费之后正确的商与余式（单独求余只返回余式），或某次计费处的上下文失败，计费量由操作数确定、不随上限变化，也不 panic；Accounting 的 Size limits 在机器字界中加上素域带余除法中被除式与除式的次数；Specification correspondence 的带余除法一行与 Parameters of the checks 一条加上区域、其见证与守卫的见证；Current deviations 新增一行（见 [库在机器字区域的行为](#库在机器字区域的行为)），标题与 Univariate polynomials 的结果一致，并引用守卫的见证；Shared univariate interface 中精化定理的说明写明，不超过 $2^{32}$ 个系数的前提就是区域的补，代码尚未检查。功能文档的 Limitations 补上除法在区域内的现状（panic、`ResourceLimit`、反复做步骤与错误的值）与规格容许的结果（任何操作数的结果之外再加 `ResourceLimit`） | 与规格一致 | 文档 |

### 其他素域义务与请求上下文关系

- `Fields.PrimeInverseImplements`：操作数是小于 $p$ 的元素（ $p \lt 2^{32}$），求逆按 $p - 2$ 的二进制位循环，没有长度，不需要区域，不变。
- 乘积、首一化、缩放、Euclid GCD 与求幂：规格对素域上的这些运算没有请求上下文的陈述（契约的 Clauses the specification does not cover），没有要修订的义务。代码对超过 $2^{32}$ 个系数的第一因子或被缩放的形式有同样的截断（乘积少走项，功能文档的 Limitations 已列出），只在暂存单元上限高于 $2^{32}$ 时到达；精化定理保留各自不超过 $2^{32}$ 个系数的前提。以后的版本若给它们请求上下文的陈述，应使用同样的区域，代码相应地在 `begin_product` 与 `begin_scale` 中对超过 $2^{32}$ 的长度报告 `ResourceLimit`。
- 单独求余：与带余除法共用 `begin_division` 与 `reduce`，规格没有单独的义务，区域与下文的守卫同样适用于它。Euclid GCD、扩展 GCD（`inverse_mod`）与模幂（`power_mod`）的每一步求余也经这一钩子，守卫使它们在区域内同样报告 `ResourceLimit`。共享 Euclid GCD 的精化定理是部分正确性，带不超过 $2^{32}$ 个系数的前提，陈述不受影响，证明随重新提取覆盖新的分支；`inverse_mod` 与 `power_mod` 没有精化定理，共享的扩展 GCD 只有结构定理。
- `Polynomials.intResiduesCheck`：整数多项式的约化按 `usize` 下标遍历（`map_entries`），不经过 `u32` 次数，不变。

### 库在机器字区域的行为

在 casxi-cas `395baf2` 的临时导出（不在任何检出中，用后删除）里，一个临时单元测试按陈述的上限直接调用共享算法 `univariate::div_rem` 与 `univariate::remainder`，都在 $\mathbb F_7$ 上，未列出的上限取默认值；长的操作数以清零的分配建立，只写入最后一个系数，未写入的页不占内存。

| 运算 | 上限 | 库的结果 | 工作量 | 版本 3 |
| --- | --- | --- | --- | --- |
| $x^2 \div (x - 1)$ | 暂存单元 $3$；暂存单元 $2$ | `([1, 1], [1])`；`ResourceLimit` | $14$； $0$ | 必须返回；不返回值（`primeDivRem_witness`） |
| $1 \div x^{2^{32} - 1}$，及单独求余 | 暂存单元 $1$、工作量 $5$（库的全部计费）；暂存单元 $1$、工作量 $4$；暂存单元 $0$ | `([], [1])` 与 `[1]`；`ResourceLimit`；`ResourceLimit` | $5$； $4$； $0$ | 必须返回；计费失败；不返回值（`primeDivRem_boundary_witness`） |
| $1 \div x^{2^{32}}$，及单独求余 | 默认 | `ResourceLimit`，在 `subtract_shifted` 预留 $2^{32} + 1$ 个单元时 | $6$ | 可以拒绝；版本 2 要求返回 |
| $x$ 对 $x^{2^{32}}$ 单独求余 | 默认 | `ResourceLimit`，在 `subtract_shifted` 预留 $2^{32} + 2$ 个单元时 | $7$ | 可以拒绝；版本 2 要求返回 $x$ |
| $x \div x^{2^{32}}$ | 默认 | panic：`record_quotient` 的下标越界（长度 $1$，下标 $1$） | 无结果 | 两个版本都不容许 |
| $1 \div x^{2^{32} + 1}$ | 默认 | `([], [1])`，正确 | $5$ | 可以返回，也可以拒绝 |
| $x^{2^{32}}$ 对 $x$ 单独求余 | 默认 | `ResourceLimit`，被除式超过暂存单元上限 | $0$ | 不返回值 |
| $x^{2^{32}}$ 对 $x$ 单独求余 | 暂存单元 $2^{33}$、工作量 $2^{33} + 4$ | 返回 $x^{2^{32}}$ 本身，应为 $0$ | $2^{33} + 4$ | 两个版本都不容许 |
| $x^{2^{32}} \div x^{2^{32} - 1}$ | 暂存单元 $2^{33}$、工作量 $2^{32} + 6$ | 商为 $0$、余式为 $x^{2^{32}}$，应为 $q = x$、 $r = 0$ | $2^{32} + 6$ | 两个版本都不容许 |
| $x^{2^{32} + 1}$ 对 $x$ 单独求余 | 暂存单元 $2^{33}$、工作量 $2^{33} + 6 + k$， $k$ 取 $0$、 $30$、 $300$、 $3000$ | `ResourceLimit`，用尽预算：两次预留与求逆之后每步计 $3$ 个单位，步骤一直进行 | $2^{33} + 6 + k$ | 两个版本都不容许（计费随预算增长） |

上表倒数第三行在暂存单元为 $2^{33}$ 或 $2^{32} + 1$ 时都是工作量 $2^{33} + 4$ 下返回 $x^{2^{32}}$ 本身、工作量 $2^{33} + 3$ 下报告 `ResourceLimit`，所以那一行的工作量恰为库的全部计费；暂存单元为 $2^{32}$ 时被除式的预留失败，在零工作量处报告 `ResourceLimit`。

原因：截断后的次数参与 `reducible` 的比较与 `shift` 的计算。除式的次数截断为小值时，长除法对次数低于除式的余式继续做步骤：商的下标超出预留长度时 panic，不保留商时 `subtract_shifted` 预留 `b.len() + shift` 个单元而报告 `ResourceLimit`。暂存单元上限高于 $2^{32}$ 时这一预留通过，由代码推出（未运行，每一轮要写入约 16 GiB）： $1 \div x^{2^{32}}$ 的余式在 $1$ 与 $1 - x^{2^{32}}$ 之间往复，步骤一直进行到某次计费失败，计费量随预算增长，不满足 `Fields.Implements`（计费量在任何状态之前给出）。被除式的次数截断后低于除式的次数时，循环一步不做，返回原被除式；不低于时，步骤在截断的位置减去倍式，真正的首项从不消去，同样反复到某次计费失败（上表最后一行）。

所以版本 3 容许的只是其中的 `ResourceLimit`；panic、错误的值与随预算增长的计费违反两个版本，代码修正之前 `PrimeDivRemImplements` 的精化不能成立。最小的代码守卫（本版本不实现，由实现任务承担，另作实现审查）：在 `src/algebra/factorization/finite/interface.rs` 的 `begin_division` 中，零除数检验之后、`cells(a.len(), context)` 之前，当 `a.len()` 或 `b.len()` 大于 $2^{32}$ 时返回 `context.limit(..)` 的 `ResourceLimit`，例如

```rust
if a.len() as u64 > u64::from(u32::MAX) + 1 || b.len() as u64 > u64::from(u32::MAX) + 1 {
    return Err(context.limit("factor scratch cells", None));
}
```

守卫不计费，所以零除数仍在任何计费之前判出且不计费；它在计费量的空前缀处报告 `ResourceLimit`，状态不变，正是区域容许的结果：`Polynomials.primeDivRemImplements_guarded_witness` 证明这样的实现对任何尺寸上限满足 `PrimeDivRemImplements`；单独求余经同一个钩子得到同样的守卫。在同一导出中加上这段守卫后重跑：上表区域内的各例（包括 panic 的 $x \div x^{2^{32}}$ 与原本正确的 $1 \div x^{2^{32} + 1}$）都在零工作量处报告 `ResourceLimit`，前两行的结果与工作量不变，`cargo test --lib factorization` 与 `--lib field` 不含临时探针的 36 与 80 个测试都通过；修改复核在自己加了守卫的副本中重跑两组测试，结果相同，另有 1 与 4 个忽略的测试，其中素域的定律测试 `every_polynomial_pair_of_a_larger_degree_satisfies_the_laws` 在守卫下也通过。守卫只改变区域内操作数上私有函数的结果。公开运算在任何上限下都不以区域内的操作数调用素域除法（由代码推出，未运行），所以守卫不改变公开行为，不需要 API 变更的记录：素域的稠密运算只在有理多项式的模分解（`modular::factor`）中使用；`Polynomial` 的指数是 `u32`，输入至多 $2^{32}$ 个系数，只有乘积可能更长。次数为 $d$ 时，`power_mod`、Berlekamp 矩阵的各列与 Hensel 提升中被求余的乘积至多 $2d$ 个系数， $d \le 2^{31}$ 时不超过 $2^{32}$ 个。 $d \gt 2^{31}$ 时，Berlekamp 分解在这些乘积之前预留 $d^2$ 个暂存单元的矩阵：暂存单元上限或工作量低于 $d^2$ 时报告 `ResourceLimit`，都不低于时 `vec![0; d * d]` 超过可分配的容量而 panic。后者是上限调高时的另一处偏差，与本版本无关，没有规格陈述（规格对分解没有请求上下文的义务）。

守卫与 `PrimeDivRemImplements` 的精化一同落地（cas/0.5/V02/T02）：契约删去 Current deviations 的对应行，目标 `univariate-arithmetic` 按新代码重新提取，证明覆盖守卫的分支（结果即 `primeDivRemImplements_guarded_witness` 的结果）。变异至少有三个：删去守卫，以及在 $2^{32}$ 与 $2^{32} + 1$ 个系数之间两个方向上差一的守卫：拒绝的最小长度由 $2^{32} + 1$ 改为 $2^{32}$，从而拒绝区域之外、必须返回的 $1 \div x^{2^{32} - 1}$；或改为 $2^{32} + 2$，从而放过恰有 $2^{32} + 1$ 个系数的除式，如照旧 panic 的 $x \div x^{2^{32}}$。回归测试覆盖上表区域内的各例，以及边界 $1 \div x^{2^{32} - 1}$ 在陈述的上限下的三种结果，带余除法与单独求余各一：暂存单元 $1$、工作量 $5$ 时返回 `([], [1])` 与 `[1]`，工作量 $4$ 时与暂存单元 $0$ 时报告 `ResourceLimit`。长的操作数以清零的分配建立，只写入最后一页。

规格不能检出的变异另有一例：区域内总报 `ResourceLimit` 的素域除法满足义务（`primeDivRemImplements_guarded_witness`），例如对 $1 \div x^{2^{32} + 1}$ 拒绝的实现（现在的库返回正确结果，加上守卫后也拒绝），与 [规格不能检出的变异](#规格不能检出的变异) 的第 4 项同类。被除式一侧紧靠边界的必须返回见证没有陈述：系数为 $2^{32}$ 个的被除式至少要做一步长除法，`subtract_row` 遍历除式、写入余式，或者末尾的 `trim` 逐个读回清零的系数，在库上核对它至少触及 16 GiB 内存，等于本机的全部内存；区域之外的一般情形由 `primeDivRemCheck_not_rejects` 陈述，被除式一侧的边界也由它强制（Lean 严格性视角的审查以探针核对：暂存单元上限不小于 $2^{32}$ 时，检查不拒绝 $x^{2^{32} - 1} \div 1$），除式一侧的边界由 `primeDivRem_boundary_witness` 见证。

### 版本 3 的审查

版本 3 改变了已登记定义 `Polynomials.primeDivRemCheck` 的含义，减弱了 `PrimeDivRemImplements` 的成功义务，并给 `primeDivRemCheck_not_rejects` 加了前提，属于范围变更，须经独立规格再审（需求视角与 Lean 严格性视角），范围变更的语义差异与理由须经独立复核；本版本由首轮两名审查者按规范逐项核对范围变更，没有另设单独的范围复核（见下文）。首轮审查的对象是未提交的修订稿，修改复核的对象是 casxi-cas 上含本修订的确定提交，结论写入本节。代码守卫是对实现的修正，另作实现审查，不与规格审查合并。

首轮独立审查（2026-10-23）以 casxi-cas 与本仓库中尚未提交的修订稿为对象，需求视角与 Lean 严格性视角各一名审查者，结论都是附修改意见接受，没有阻塞意见。需求视角的审查者在 `395baf2` 的临时导出上重现了 [库在机器字区域的行为](#库在机器字区域的行为) 的各行，Lean 严格性视角的审查者由代码重新推出了各行的结果与工作量；后者另以五个探针核对：区域容许守卫的结果，区域内库的错误值被排除，版本 2 的检查对 $1 \div x^{2^{32}}$ 不拒绝，反复做步骤不满足义务，被除式一侧的边界同样被强制。审查细节写入历史记录。按审查意见的修订：

- 设计说明补上区域；差异表补上 FLD-R08 一行，并逐项列出陈述文字不变而含义改变的名称（`PrimeDivRemImplements`、`primeDivRemImplements_witness`、`PrimeDivRemImplements.zero_divisor` 与 `primeDivRem_witness`）。
- 规格把两项说法写成定理：`primeDivRem_words_witness` 增加两项，即暂存单元上限不小于 $1$ 时不含区域的检查不拒绝 $1 \div x^{2^{32}}$，以及 $x^{2^{32}} \div x$ 返回的值须是 $x^{2^{32} - 1}$ 与 $0$；新增 `primeDivRemImplements_guarded_witness`，证明守卫的结果满足义务。`Casxi.Spec.Polynomials` 的登记由 191 条变为 192 条。
- 实现任务补上边界 $1 \div x^{2^{32} - 1}$ 在陈述上限下的回归测试，以及在 $2^{32}$ 与 $2^{32} + 1$ 个系数之间两个方向上差一的守卫变异；守卫与 `PrimeDivRemImplements` 的精化一同落地。
- 契约与功能文档写明区域内仍容许的其他结果：正确的结果，或计费处的上下文失败，计费量不随上限变化。
- 公开路径的说明由默认上限下的结论改为任何上限下的结论（见 [库在机器字区域的行为](#库在机器字区域的行为)）。
- 守卫的决定写明依据与承担的任务（见下节）。

需求视角举出的公开路径（上限调高后，分解的 `power_mod` 以超过 $2^{32}$ 个系数的乘积求余）由代码推出到不了：次数超过 $2^{31}$ 时 Berlekamp 矩阵在这些乘积之前预留，所以守卫不需要 API 变更的记录（同上节）。修订后又在 `395baf2` 的临时导出上按陈述的上限重新核对两个必须返回见证（ $x^2 \div (x - 1)$ 与 $1 \div x^{2^{32} - 1}$，带余除法与单独求余），结果与工作量与上表相同，并核对了上表倒数第三行在三种暂存单元上限下的结果与工作量（见表后的说明）。修订后的规格模块重新以两个单目标门复核（见 [证明目标映射](#证明目标映射)）。

修改复核（2026-10-25）以 casxi-cas 的确定提交 `61fd8c9` 与本提案当时的文本为对象，结论是接受，没有阻塞意见。范围变更（区域减弱成功义务、`primeDivRemCheck_not_rejects` 新增的两个前提）由首轮两名审查者按规范逐项核对：义务的输入域不缩小，新前提由 `primeDivRemCheck_words` 证明是必要的，区域与 `u32` 能表示的次数恰好一致；没有另设单独的范围复核。修改复核确认首轮两种视角的应修项与细节项都已处理，差异表如实列出范围变更与含义随检查改变的名称；在 `395baf2` 的临时导出上重现了 [库在机器字区域的行为](#库在机器字区域的行为) 的各行（包括两个必须返回见证），加上守卫后区域内的各例都在零工作量处报告 `ResourceLimit`、边界各行不变，两个方向上差一的守卫分别拒绝必须返回的边界与放过 panic 的 $x \div x^{2^{32}}$；重算单目标收据 `20261025T071629Z`（`univariate-arithmetic`）与 `20261023T082416Z`（`monomial-orders`）的全部输入摘要，都与当时的文件一致。首轮 Lean 严格性视角的探针源文件随其临时副本删除，不能重新编译：其中三项（区域容许守卫的结果、版本 2 的检查不拒绝 $1 \div x^{2^{32}}$，以及 $x^{2^{32}} \div x$ 的错误值被排除）现在是登记的定理，由形式化运行覆盖；其余各项（ $x^{2^{32}} \div x^{2^{32} - 1}$ 的错误值被排除及其单独求余的形式、反复做步骤不满足义务、被除式一侧的边界）与一个差一守卫的检查由复核在其证据中重述（`handoff/2026-10-24-wave6/E-recheck-evidence/ERecheckProbes.lean`），因重任务槽位一直被占用而没有编译。复核的一条应修与六条细节意见都只涉及本提案的文字，已在本版改正：首轮审查的证据来源、守卫下的测试数、FLD-R08 一行的两个单元格、契约一行漏列的精化说明、反复做步骤一例的依据、其他素域义务中精化定理的范围，以及本段关于探针的说法。审查细节见 [第六批记录](../../progress/history/cas/2026-10-25-hypergeometric-spec-charge-laws-field-extraction-and-call-arguments.md#素域除法的机器字区域)。

### 版本 3 的决定

| 决定 | 依据 | casxi-cas 位置 |
| --- | --- | --- |
| 以机器字区域容许 `ResourceLimit`，不给义务加缩小输入域的前提 | [负责人决定](../../progress/history/cas/2026-10-25-hypergeometric-spec-charge-laws-field-extraction-and-call-arguments.md#负责人的决定)（2026-10-22，D3） | `verification/Casxi/Spec/Polynomials.lean` 的 `PrimeDivWords` 与 `primeDivRemCheck` |
| `begin_division` 在零除数检验之后检查两个长度 | D3 所选方案“修订规格并在代码中加守卫”中代码的一半；位置与条件由本版本提出，由 cas/0.5/V02/T02 在素域除法的精化之前实现，另作实现审查 | `docs/conventions/coefficient-fields.md` 的 Current deviations；`verification/Casxi/Spec/Polynomials.lean` 的 `primeDivRemImplements_guarded_witness` |

## 版本 4 的差异

版本 4（2026-10-28 至 2026-10-29）由 cas/0.5/V02/T04 编写，在实现之前规定后续系数域：新增需求 FLD-R14–R20 及其契约对应，FLD-R01–R13 的文字不变。规格是四个新的 Lean 模块 `Casxi.Spec.IntegerRings`、`Casxi.Spec.FiniteFields`、`Casxi.Spec.FieldExtensions` 与 `Casxi.Spec.DifferentialTowers`，各只导入 `Casxi.Spec.Polynomials` 与 Mathlib，彼此不导入，已登记的模块也不导入它们。已登记的 `Context`、`Fields`、`Monomials`、`Polynomials` 与 `AlgebraicNumbers` 五个规格模块相对变基基点逐字节不变（原为 casxi-cas `245d8b0`；2026-11-01 变基之后为合并列车的顶端 `12b279a`，其间只改了 `Polynomials` 的两段文档注释，这一改动来自合并列车（线 1 的 `29ae6c5`），随列车经 PR #67 进入主线（`c80f526`，树与 `12b279a` 相同）），没有一个已登记的声明改变文字或含义；新模块不在 Mathlib 的类型上声明实例，也不改 Mathlib 声明的属性（见 [实例与导入](#实例与导入)）。按规格先行的次序，需求行与契约正文（casxi-cas `docs/conventions/coefficient-fields.md`，`208b8d4`）先写，四个模块随后（`b0f4ed1`、`6317ace`、`fb7bcc9`、`feb7aeb`），再登记（`5882550`）；类 (i) 见证的首轮库上运行发现分式域的求逆与整数幂没有陈述约化结果的 GCD，修正为 `0110297`，契约随之对齐（`34b7644`，见 [v4 的见证与库](#v4-的见证与库)）。这些提交在 casxi-cas 的 `verify/field-spec-v4` 上（变基之后各自的提交见 [第六次复核之后的修订](#第六次复核之后的修订)），随第二列车合并（见 [第二列车](#第二列车)）；审查与修订见 [版本 4 的审查](#版本-4-的审查)。

已登记定理的数目：新增四个规格条目，`Casxi.Spec.IntegerRings` 115 条（文档注释以 `Feature: cas.algebra.integers.` 开头）、`Casxi.Spec.FiniteFields` 135 条（`cas.algebra.factorization`）、`Casxi.Spec.FieldExtensions` 126 条（`cas.algebra.rational-functions` 75 条、`cas.algebra.number-fields` 50 条、`cas.algebra.multivariate` 1 条）与 `Casxi.Spec.DifferentialTowers` 113 条（`cas.algebra.rational-functions`）；casxi-cas 的规格由 14 个模块、2599 条定理变为 18 个模块、3088 条（变基到 `12b279a` 之后由 2611 条变为 3100 条，主线在 `Casxi.Spec.Rewriting` 新增 12 条），原有 14 个条目与全部目标条目不变（首轮审查之前为 112、132、104 与 112 条，共 3059 条；首轮审查之后的修订新增 12 条，复核之后的修订新增 2 条，再次复核之后的修订新增 6 条，第三次复核之后的修订新增 6 条，第四次复核之后的修订新增 3 条，不删不改名）。首稿（`34b7644`）在草稿区的阶段中，18 个模块以 `lake build --no-cache --wfail` 构建，没有警告；当时 460 条新定理的 `#print axioms` 只含 `propext`、`Classical.choice` 与 `Quot.sound`，每条都是其模块的顶层定理，文档注释以 `Feature: ` 开头；`cargo xtask formal impact --base 245d8b0` 报告 `NO_SCOPE_REDUCTION`，`cargo xtask docs check` 通过，casxi-cas 的差异中没有计划编号与版本号。在 `34b7644` 上经 `heavy.sh` 运行的门 `cargo xtask formal run --target prime-field --target monomial-orders`（草稿区的分离检出，2026-10-29，收据 `20261029T085957Z`，SHA-256 `d160ef1d9b4d58581be4e077f9099fbcd077118ef0e9104e43f6a3b39fb31648`）为 TARGET_VERIFIED：两个目标都通过，`prime-field` 的 9 个与 `monomial-orders` 的 10 个变异全部被拒绝，18 个规格模块以 `lake build --no-cache --wfail` 构建（没有警告），3059 条已登记定理的公理审计只含标准公理，其中包括四个新模块的 460 条。

| 项 | 版本 3 | 版本 4 | 理由 | 类别 | 库上核对 |
| --- | --- | --- | --- | --- | --- |
| FLD-R14–FLD-R20 | 无 | 七个新行，各有正例与反例、真实入口（或计划中的任务与现有对应）、义务与见证类别；FLD-R01–R13 的文字不变（第二列车的记录审查只去掉其中 `\sqrt` 与 `\mathbb` 单字符参数的花括号，渲染不变） | cas/0.5/V02/T04 的范围；cas/0.5/F01/T06–T08 的验收依赖 | 新增 | 类 (i) 的结果见 [v4 的见证与库](#v4-的见证与库)，类 (ii) 与 (iii) 列在同节 |
| 契约对应（迁移后为 casxi-cas `docs/domains/cross-cutting/coefficient-fields/requirements.md` 中各需求的 Contract 一项） | 13 行 | 20 行，每个新需求一行 | 每个需求一行 | 文档 | - |
| 契约对应之后的 Planned domains 一条 | 交给 cas/0.5/V02/T04 的五个域 | 三项：其他系数域上的多项式环、最小整数矩阵类型的运算与作为系数域的多元分式域 $\mathbb Q(t_1, \ldots, t_k)$（后者首轮审查之后加入，见下面多元分式域一行）；有限扩域与其他未规定的部分另列一条 | 其余已规定 | 文档 | - |
| 契约 Domains 与 Planned domains | 11 行已实现的域；Planned domains 7 行 | 新增 6 行 specified, not implemented（整数、剩余类环、有限扩域、分式域、公共扩域、微分域塔），各带 Lean 解释，不写 Rust 类型名；分式域一行只是单变量的 $K(t)$；Planned domains 三行：整数矩阵、其他系数域上的多项式环与作为系数域的多元分式域（后者首轮审查之后加入，带预先确定的规则） | 规格先于实现 | 文档 | - |
| 作为系数域的多元分式域 $\mathbb Q(t_1, \ldots, t_k)$（首轮审查之后） | 计划中的域（交给 cas/0.5/V02/T04） | 首稿（casxi-cas `208b8d4` 至 `34b7644`，本提案 `a6990db` 至 `15fad27`）的 Domains 一行与 FLD-R17 声明它已规定，而 Lean 中只有 $K(t)$；首轮审查之后收窄为计划中的域：版本 4 只有规范形（已登记的 `Polynomials.mvRationalFunctions`）与一元对齐 `FieldExtensions.mvRationalFunctions_univariate`，运算、判零、映射与检查由 cas/0.5/V02/T04 在 cas/0.5/F01/T06 的实现评审之前以后续版本规定；契约的 Rational functions 与 Domains and operations not specified 两条列为未覆盖 | 首轮需求视角的阻塞项 2 | 范围（相对首稿收窄；相对版本 3 仍是计划中的域，不缩小已规定的内容） | - |
| 剩余类环的计划规则（契约原 Planned domains 一行；casxi-cas `docs/domains/cross-cutting/README.md` 的 Interface outcomes 一条，首轮审查之后随改） | 没有逆元的元素是结果状态，可以带模数的因子 | 非零的非单位是结果状态 `nonUnit`，带真因子 $\gcd(a, n)$；模数大于 1 时零的逆、以零为除数与零的负幂是 `DivisionByZero`（问题 2，负责人 2026-10-28 按默认回答） | 原文与 Zero and unit conventions 及 README 的零主元之别冲突 | 语义（计划中的规则） | 类 (i)：`modular_inverse` 对非单位给出 `None`；类 (iii)：因子与零的规则 |
| Zero and unit conventions | 域与多项式环的单位；首一 GCD；指数对 `max_exponent` 检查 | 另有整数的单位与非负 GCD、剩余类环的单位与零的规则；剩余类环与有限扩域的指数按位数对 `max_integer_bits` 检查 | 负责人的默认；对应函数 `modular_power` 按位数复核指数 | 语义（只涉及计划中的规则） | 类 (i)：`max_exponent` 为 0 时 `modular_power(2, 100000, 1000003)` 返回 |
| Errors 与 Error priorities | 第 1 条，素域是例外 | 第 1 条适用于每个新域，不加例外：先计费并复核操作数，再判零除数；无效的定义数据在构造时为 `OutsideDomain`；整数函数 `modular_inverse` 与 `modular_power` 不是剩余类环的运算 | 对应函数先计费（`integer.rs` 的 `cost` 在判零之前） | 文档 | 类 (i)：各对应函数在低于陈述上限时先报告 `ResourceLimit` |
| Parent structures and equality | 有理数、素域、数域、多项式、有理函数与代数数 | 新增整数、剩余类环、有限扩域（次数为 1 的扩域不是机器字素域）、分式域、公共扩域与塔的层，以及构造拒绝的定义数据；塔的层的比较不陈述 | FLD-R20 | 文档 | - |
| Homomorphism graph 与 Parallel paths | 三条计划中的边 | 以 Lean 名称写出的边，另有分式域与塔的边及新的交换定理 | 图的第 3 条规则 | 新增 / 文档 | 类 (ii)/(iii)：交换测试由实现任务运行 |
| Accounting | Determinism 只涉及域与多项式运算 | 新域的文档算法与度量；剩余类环运算的计费不依赖上限（`integer::multiply_mod` 的回退不是这一算法）；逆的估计为模数位长加 2 位、6 个节点与相应的字节；分式域的每个结果以首一 GCD 约化；首轮审查之后另有：分式域运算的估计陈述形成各值的文档多项式算法（积、和或差、首一 GCD、除法与数乘），覆盖每个系数积与和的有理数预检；有限扩域的每个系数积先模 $p$ 约化再加减；塔的层按下层上 $K(t)$ 的度量计 | 需求视角的探针；逆的扫描；类 (i) 的首轮运行；首轮审查 | 文档 | 类 (i)：逆的扫描；`modular_power(3, 5, 7)` 的上限依赖 |
| Specification correspondence 与 Clauses not covered | 4 个系数域模块；Planned domains 一条 | 8 个模块；新的对应行；实例说明；Witnesses and the library 一段（复核之后注明 `RationalFunction` 只对没有条件的值对照，再次复核之后改为没有排除条件的操作数）；Clauses not covered 新增：作为系数域的多元分式域（Rational functions 与 Domains and operations not specified）、塔层元素在请求上下文下的导子（再次复核之后单列为 Derivation of tower elements）、有限扩域构造的检验只以界陈述与公共扩域的构造只以精化绑定的界陈述（Construction of parents）、构造与验证公共扩域的检查是唯一没有陈述度量的检查（Parameters of the checks，复核之后；第四次复核之后改为只有 `NumberField::new` 没有陈述度量，构造公共扩域的检查共用精化绑定的界，含嵌入不是实数的成员的族是另一处不以陈述度量或机器字界拒绝的条件；第五次复核之后改为：构造公共扩域的检查共用精化绑定的界，其中 `NumberField::new`、`ComplexAlgebraic::from_real` 与域上多项式的共享乘积、求幂与求值没有陈述度量，有限扩域的素性区域与机器字界同列为计算的陈述界；第六次复核之后，没有陈述度量的是尝试的域上多项式的算术，即形成 GCD 另一运算对象的常数、和、差、积与幂和复合各像的求值，Clauses not covered 另列数域上多项式的常数、和与差）、塔的一步可以总是 `undecided` 与公共扩域可以是任一有效结果（Outcomes that the specification leaves open） | 规格对应规则；首轮审查与复核 | 文档 | - |
| `verification/targets.json` 的 specifications | 14 个模块，2599 条定理（变基到 casxi-cas `12b279a` 之后为 2611 条，主线在 `Casxi.Spec.Rewriting` 新增 12 条） | 18 个模块，3088 条，变基之后 3100 条（新增 489 条，其中首轮审查之后的修订 12 条，复核之后的修订 2 条，再次复核之后的修订 6 条，第三次复核之后的修订 6 条，第四次复核之后的修订 3 条） | 登记 | 新增 | - |
| 公共扩域的区域（再次复核与第三次复核之后；第四次复核之后分为机器字部分与非实部分） | 无（计划中的域） | 区域 `FieldExtensions.CommonWords` 只由成员陈述：次数之积不低于机器字界，或文档构造实数算术各消元的陈述界 `commonSumElimination` 的分解素数界不低于机器字界，或有成员的嵌入不是实数（`NonRealMember`）；`CommonMeasures.build_prime` 只在区域之外；`not_commonWords_bounds`、`commonElimination_prime_le`、`not_commonWords_sqrtTwo_sqrtThree`、`not_commonWords_empty`、`commonWords_quadratic_witness`、`commonWords_nine_quadratic_witness`、`commonWords_nonReal_witness` 与 `commonWords_iField_sqrtTwo`；文档构造改为以域上的 GCD 给出各像，不比较嵌入；第四次复核之后：区域分为机器字部分与不是机器字界的非实部分（对版本 2 决定 (a) 的第二处偏离，负责人 2026-10-31 接受，问题 8），新增 `prime_le_commonElimination`、`sumElimination_prime_le` 与 `productElimination_prime_le`，在运算对象数据的 Vieta 界之下证明文档构造各分解的陈述素数界至多为 `commonSumElimination` 的，文档构造写明自有理数域开始与尝试整数的次序 | 构造的模分解只试机器字素数，用尽时在一切上限下报告 `ResourceLimit`；复核之后的 `build_prime` 在这里强制成功（再次复核的 Lean 阻塞项，修订稿只以本原元的消元陈述区域）；第三次复核指出这一消元只界定确切数据，不界定文档构造所调用运算的陈述度量（九个二次域），也不界定非实嵌入的成员所需的实部与虚部算术，规格因而会在陈述度量允许拒绝之处强制成功（三种视角的阻塞项）；第四次复核指出文字所引的定理不陈述较小次数上的这一比较（Lean 与微分视角的应改项），非实部分不是机器字界而是又一处偏离（需求视角的应改项） | 语义（新模块之内，不改已登记的定义） | 区域之外的必须返回见证属类 (ii)；区域的例子由 Lean 证明 |
| 已登记的 `Context`、`Fields`、`Monomials`、`Polynomials` 与 `AlgebraicNumbers` | - | 文字与含义都不变；不在 Mathlib 的类型上增加实例或属性 | 保留 cas/0.5/V02/T02 的精化与前提 | 无变化（陈述） | - |
| 计划 cas/0.5/F01/T06–T08、cas/0.5/V02/T03 与 cas/0.5/V02/T04，状态页 | 没有见证条款 | 验收条款（问题 3，负责人 2026-10-28 决定）：在陈述上限下运行本域每个登记的必须返回见证，被拒绝是实现缺陷，除非规格经修订；cas/0.5/F01/T08 另有问题 4（负责人 2026-10-29 回答）的判定条款（三个 `dependent` 步，复核之后加上 $\log x$ 与 $\exp x$ 为 `built`），cas/0.5/F01/T06 复核之后另有问题 5（负责人 2026-10-29 回答）的绑定条款（声明公共扩域构造界的绑定，再次复核之后列出各分量的下限，第四次复核之后改为文档构造的各分量，负责人 2026-10-31 以之为下限，第五次复核之后评审另核对 Vieta 界的证明，验收之前经评审，在绑定与默认上限下运行，默认上限下拒绝即验收失败）并注明分式域实现满足 `FracImplements`，cas/0.5/F01/T07 记整数矩阵运算由后续版本规定；cas/0.5/V02/T04 注明版本 4 的范围与后续版本的各项（多元分式域、整数矩阵类型的运算、塔层元素的导子；第三次复核之后加上公共扩域构造界的数值；第六次复核之后加上含嵌入不是实数的成员的公共扩域的度量，cas/0.5/F01/T06 与状态页同此），再次复核之后 cas/0.5/F01/T06 与 cas/0.5/F01/T08 也注明各自由后续版本规定的项；cas/0.5/V02/T03 注明已有 `RationalFunction` 调用者经新接口时满足的规格；状态页增加 cas/0.5/V02/T04 的状态行 | 未实现的域的见证规则（决定 3）；首轮审查的微分视角应改项 2 与需求视角应改项 8；复核的需求视角应改项 1–3 与微分视角应改项 2；再次复核的需求视角应改项与细项 | 文档（计划） | - |
| 契约的六个新域小节（Integers、Residue rings、Extension fields of prime fields、Fraction fields as coefficient fields、Common extension fields、Differential field towers） | 无 | 新增，各列父结构、元素、判零、运算、映射、度量、文档计算与对应函数 | FLD-R14–R20 | 新增 | - |
| casxi-cas `docs/domains/cross-cutting/README.md` 的 Coefficient fields 一节 | 规格对应的指引只列版本 2 的模块 | 指引加上四个新模块；Interface outcomes 的剩余类环一条见上 | README 是需求的唯一来源 | 文档 | - |

### 实例与导入

四个新模块只在自己的类型及其投影上声明实例：`FiniteFields` 的两个 `Fact` 实例在 `FiniteExtension` 的投影上，`DifferentialTowers` 的 `Level.field`、`Level.diff`、`Level.stepAlgebra` 与 `Level.differentialAlgebra` 在 `Level` 上，其余是派生的 `DecidableEq`、`Repr` 与 `SizeOf`；它们不改 Mathlib 声明的属性，也不设置选项。`DifferentialTowers` 唯一的局部实例优先级 `attribute [local instance 1100] Ring.toIntAlgebra in` 只作用于 `extend` 与 `extend_unique` 两个声明，模块的文档注释写明。卫生探针（草稿区，不提交）在六组导入下比较 30 余项实例搜索的结果：只导入 `Casxi.Spec.Polynomials`，各只导入一个新模块，以及导入全部四个。只有导入 `FiniteFields` 或 `FieldExtensions`（它们经 Mathlib 导入 `Mathlib.Algebra.CharP.Algebra`）时有差别：`CharZero (FractionRing ℚ[X])` 经 `IsFractionRing.charZero` 可得（只导入 `Casxi.Spec.Polynomials` 时找不到），`Algebra ℚ (FractionRing ℚ[X])` 解析为 `DivisionRing.toRatAlgebra` 而不是 `OreLocalization.instAlgebra`，两者由已登记的 `FieldExtensions.ratAlgebra_eq` 相连，新陈述经 `algebraMap` 写有理常数。其余各项在六组导入下相同，例如 `Algebra ℤ (FractionRing ℚ[X])` 为 `OreLocalization.instAlgebra`，`Algebra ℤ (ZMod n)` 为 `Ring.toIntAlgebra`，`Algebra ℚ F.Carrier` 为 `AdjoinRoot.instAlgebra`，`Algebra ℚ ℂ` 为 `DivisionRing.toRatAlgebra`。只导入 `IntegerRings` 或 `DifferentialTowers` 时没有差别；`Differential` 类只随 `DifferentialTowers` 进入作用域，有理数、其多项式与分式以及数域的载体上都没有它的实例。

### v4 的见证与库

见证按决定 3 的默认分为三类（见 [版本 4 的决定](#版本-4-的决定)）：(i) 有库的对应函数，现在按陈述上限运行；(ii) 由实现本域的 cas/0.5 任务在陈述上限下作为验收测试运行；(iii) 没有 cas/0.5 的任务，留到目标范围 F 域的 F1 与 F2。类 (i) 在 casxi-cas `245d8b0` 的分离检出上运行（Rust 源码与 `34b7644` 相同；外部 crate 依赖该检出，opt-level 1、无调试信息，目标目录与临时文件在草稿区，经 `heavy.sh --short`，2026-10-29）。每例报告：恰为陈述上限、其余上限取默认时的结果与工作量；陈述上限不变、其余每个上限取其最小值且工作量预算恰为工作量时的结果；见证说不返回值的设置下的结果；每个上限单独的最小值，以及全部同时取最小值时的结果。表中“返回”指这些运行都给出陈述的结果；分式域的见证固定默认尺寸上限，所以只有位数与工作量是变量。

| 见证 | 对应调用 | 陈述的上限 | 库在陈述上限下（工作量） | 库的最小上限 | 结论 |
| --- | --- | --- | --- | --- | --- |
| `IntegerRings.gcd_must_return` | `integer::gcd(-12, 18)`；`integer::gcd(0, 0)` | 5 位、2 个节点、18 字节；0 位、2 个节点、16 字节 | `6`（6）；`0`（3） | 5 位、2 个节点、18 字节；2 个节点、16 字节 | 返回；4 位、1 个节点或 17 字节时 `ResourceLimit`，与“不返回值”一致 |
| `IntegerRings.gcd_context_witness` 与 `gcd_budget_witness` | `integer::gcd(-12, 18)`，陈述的上限 | 同上 | 已取消：`Cancelled`；截止时间已到：`DeadlineExceeded`；预算 0：`ResourceLimit`（0）；预算恰为 6 与 10 亿时都是 `6`（6），预算 5 时 `ResourceLimit` | - | 一致 |
| `IntegerRings.lcm_must_return` | `integer::lcm(4, 6)` | 5 位、2 个节点、18 字节 | `12`（10） | 5 位、2 个节点、18 字节 | 返回；2 位时 `ResourceLimit` |
| `IntegerRings.intResidues_must_return` | `Congruence::new(-3, 5)` | 3 位、2 个节点、18 字节 | `2 mod 5`（5） | 3 位、2 个节点、18 字节 | 返回；2 位时 `ResourceLimit` |
| `IntegerRings.intRationals_must_return` | `Rational::from_integer(-12)`；`evaluate(-12)` | 4 位、1 个节点、9 字节 | 前者不带上下文，总是返回；后者 `ResourceLimit`（0） | 后者 4 位、2 个节点 | 没有带检查的对应函数：转换不作检查，求值的节点检查数的是表达式的两个节点（字面量与取负），不是值的存储；首轮审查之后归入类 (ii)，由 cas/0.5/F01/T07 运行 |
| `IntegerRings.intOp_must_return`（类 (ii)，部分对应） | `evaluate(-12 + 18)`、`evaluate(-12 - 18)`、`evaluate(-12 * 18)` | 7、7、9 位 | `6`、`-30`、`-216`（各 5） | 7、7、9 位；表达式的 4 个节点 | 位数恰为陈述的有理数预检估计；4 位时 `ResourceLimit` |
| `IntegerRings.residueInverse_must_return` | `integer::modular_inverse(3, 7)` | 5 位、6 个节点、54 字节 | `Some(5)`（55） | 5 位、6 个节点、53 字节 | 返回；2 位时 `ResourceLimit` |
| `IntegerRings.residueInverse_limit_witness` | `integer::modular_inverse(3, 7)` | 4 位、6 个节点、54 字节 | `ResourceLimit`（41） | - | 规格容许值与 `ResourceLimit`，库给出后者 |
| `IntegerRings.residueInverse_nonUnit_must_return`（只核对没有逆元） | `integer::modular_inverse(4, 6)`；`integer::modular_inverse(6, 9)` | 5 位与 6 位，6 个节点、54 字节 | `None`（52）；`None`（52） | 各为 4 位、6 个节点、53 字节 | 返回没有逆元；所带的因子属类 (iii) |
| `IntegerRings.residueInverse_zero_witness` 的 `ZMod 1` 部分 | `integer::modular_inverse(0, 1)` | 1 位、2 个节点、17 字节 | `Some(0)`（5） | 1 位、2 个节点、17 字节 | 返回；整数函数对未约化的 `(5, 1)` 需要 3 位与 18 字节，剩余类环的元素是约化后的 0 |
| `IntegerRings.residuePow_must_return` | `integer::modular_power(3, -2, 11)`；`integer::modular_power(0, 0, 9)` | 8 位、6 个节点、54 字节；4 位、3 个节点、25 字节 | `5`（86）；`1`（13） | 6 位、6 个节点、54 字节；4 位、3 个节点、25 字节 | 返回；前者的陈述以每个积两倍的模数位长估计，比库粗 |
| `IntegerRings.residuePow_exponent_bits_witness` | `integer::modular_power(2, 100000, 1000003)`，`max_exponent` 为 0 | 40 位、3 个节点、31 字节 | `491079`（52） | 20 位、3 个节点、31 字节 | 返回：指数只按位数检查 |
| 剩余类环积的单一路径（`integer::multiply_mod` 不是剩余类环的运算） | `integer::modular_power(3, 5, 7)` | 默认 | `5`（20） | 单独各为 3 位、3 个节点、27 字节；三者同取最小、预算 20 时 `ResourceLimit` | 计费随位数上限变化，规格的剩余类环积只有一条路径 |
| `FieldExtensions.ratFrac_div_must_return`、`ratFrac_mul_must_return`、`ratFrac_sub_must_return`、`ratFrac_add_must_return` | `RationalFunction::from_expression`：`(x^2 - 1)/(x - 1)`、`(x^2 - 1)*(1/(x - 1))`、`x - x`、`x + (-x)` | 默认尺寸上限、3 位 | `x + 1`（97）、`x + 1`（143）、`0`（15）、`0`（17） | 各 3 位 | 返回；0 位时 `ResourceLimit`；条件 `x - 1` 另存 |
| `FieldExtensions.ratFrac_inverse_must_return`、`ratFrac_pow_must_return`、`ratFrac_pow_neg_must_return` | `RationalFunction::from_expression`：`1/(x - 1)`、`x^2`、`x^(-1)`；`RationalFunction::from_polynomials`：`(1, x - 1)`、`(1, x)` | 默认尺寸上限、3 位 | `(1)/(x - 1)`（61）、`x^2`（13）、`(1)/(x)`（37）；`(1)/(x - 1)`（40）、`(1)/(x)`（31） | 各 3 位 | 修正后返回（首轮见下文）；0 位时 `ResourceLimit` |
| `FieldExtensions.ratConstants_must_return`、`ratPolynomials_must_return` | `RationalFunction::from_expression(-1)`；`RationalFunction::from_polynomials(x - 1, 1)` | 默认尺寸上限、1 位 | `-1`（3）；`x - 1`（7） | 各 1 位 | 返回；0 位时 `ResourceLimit` |
| `FieldExtensions.ratFrac_zero_witness` | `RationalFunction::from_expression`：`1/0`、`0^(-1)`、`0^(-2)`、`0^0` | 默认 | `DivisionByZero`（5、7、7）；`1`（5） | 1、1、2、1 位 | 一致 |
| `FieldExtensions.ratFrac_sub_cancel_witness`、`ratFrac_mul_cancel_witness`（首轮审查之后） | `RationalFunction::from_expression`：`16 - 15`、`16*0.0625` | 默认尺寸上限、11 位；5 至 10 位时值与 `ResourceLimit` 都容许 | `1`（15）；`1`（11） | 7 位；6 位（5 与 6 位、5 位时 `ResourceLimit`） | 返回；容许区间内库在 5、6 位与 5 位报告 `ResourceLimit`，其上返回，都在容许之内；操作数 `16`、`0.0625` 自 5 位返回 |
| `FieldExtensions.ratFrac_add_result_witness`（类 (ii)，只作对照） | `RationalFunction::from_expression(x + 1)`，3 位，3 至 6 个节点 | 默认尺寸上限改为 5 个节点、自 3 位：规格要求计费成功后报告 `ResourceLimit` | `x + 1`（15），每个节点上限都返回 | - | `RationalFunction` 以 `max_nodes` 检查分子、分母与所留条件的项数之和（ $t + 1$ 为 3 项），不检查字节，也不计分式的节点；它不是 `FracImplements` 的实现（见 FLD-R17），所以不是这一见证的对应函数；由 cas/0.5/F01/T06 的分式域实现按陈述的存储运行 |
| `RationalFunction` 的排除条件（复核之后，只作对照） | `RationalFunction::from_expression`：64 与 65 个 `(x - i)/(x - i)` 之和（ $i$ 自 1 起）；`64 + 1` | 默认尺寸上限 | `64`，带 64 个条件（15886）；`ResourceLimit`（`domain conditions`，16091）；`65`（15） | - | `RationalFunction` 以 `max_domain_conditions` 检查条件数，陈述的检查没有这一度量；所以它只对没有排除条件的操作数（结果所留的条件在 `max_domain_conditions` 与 `max_nodes` 之内）作 $\mathbb Q(t)$ 的对应函数 |
| `FieldExtensions.ratFrac_mismatch_witness` 中两个变量的部分 | `relate(==)`：变量 `x` 中的 1 与变量 `s` 中的 0 | 默认 | `VariableMismatch`（12） | 1 位 | 变量不相容先于任何运算（库没有不同变量的有理函数之间的除法，`relate` 先比较父结构再形成差，所以不涉及零除数） |
| `FieldExtensions.sqrtTwoPair_witness` 的数据 | `NumberField::new(a^2 - 2, sqrt2)` 与 `(a^2 - 2, -sqrt2)`； $\mathbb Q(\sqrt 2)$ 中 `(-a)^2 - 2` 判零；`-a` 的嵌入 | 默认 | 次数 2（各 310）；`true`（203）；等于 `-sqrt2`（906） | 5 位、13 个节点、77 字节、4 个单元；4 位、15 个节点、97 字节；7 位、20 个节点、96 字节 | 数据被接受；构造属类 (ii) |
| `FieldExtensions.sqrtTwo_negImage_invalid`（首轮审查之后） | $\mathbb Q(\sqrt 2)$ 中 `-a` 的嵌入等于 `sqrt2` | 默认 | `false`（818） | 7 位、20 个节点、96 字节 | 一致：反例的像无效 |
| `FieldExtensions.sqrtTwo_sqrtThree_must_return` 的数据 | `NumberField::new(a^4 - 10a^2 + 1, sqrt2 + sqrt3)`；两个像的平方减 2 与减 3 判零；两个像的嵌入 | 默认 | 次数 4（2417）；`true`（各 278）；等于 `sqrt2` 与 `sqrt3`（1376、1967） | 18 位、15 个节点、105 字节、16 个分解单元；11 位、18 个节点、147 字节、次数 6；11 位与 19 位、20 个节点、162 与 164 字节、4 项、指数 2、4 个根单元 | 数据被接受；构造属类 (ii)。首轮审查之后的义务只在不低于构造界（精化绑定的 `CommonMeasures.build`）的上限下强制成功：以 `NumberField::new` 构造结果并以平方与嵌入验证两个像的实现须至少绑定到上列各最少上限的最大者，各上限单独、其余取默认：19 位、次数 6、4 项、指数 2、20 个节点、164 字节、16 个分解单元与 4 个根单元（复核时 Lean 视角写的 147 字节是两个平方的，嵌入 $\sqrt 3$ 需要 164 字节；再次复核指出复核之后的文字漏列了次数、项数、指数与根单元）；库在 4、5、11 与 17 位报告 `ResourceLimit`，18 位返回（2417），这样绑定时这些上限都在容许之内；见证本身没有数值阈值；文档构造不以嵌入验证像，其最少上限见下一行（第四次复核之后），上列各数不是它的下限 |
| `FieldExtensions.sqrtTwo_sqrtThree_must_return` 的文档构造（第四次复核之后重测） | 自有理数域与本原元 0 开始，按 0、1、-1……尝试整数：`RealAlgebraic::multiply` 与 `RealAlgebraic::add` 形成 $\theta + c \theta_i$，`NumberField::new` 构造其域，域上成员最小多项式与 $m_\theta(a - c x)$ 的 GCD，像由一次 GCD 的根与复合给出，不比较嵌入；全程在一个上下文中，成员的解析与根在另一个上下文中 | 默认 | `sqrt2`： $c = 0$ 时 GCD 为二次， $c = 1$ 时为一次；`sqrt3`： $c = 0$ 时 GCD 为二次， $c = 1$ 时最小多项式 `x^4 - 10*x^2 + 1`，GCD 为一次；修订的探针（不在第一次尝试之前以 `NumberField::new` 构造 $\mathbb Q$，以 `FieldPolynomial::evaluate` 复合先前的像）中四次尝试之后的累计工作量为 774、4375、6764 与 19152；像为 `1/2*a^3 - 9/2*a` 与 `-1/2*a^3 + 11/2*a`（共 20367；工作量依实现而异，第五次复核中另两个实现为 20192 与 20445，最少上限相同）；在度量的上下文之外核对：两个像的平方为 2 与 3，嵌入为 `sqrt2` 与 `sqrt3` | 各上限单独、其余取默认：18 位、次数 6、4 项、指数 1、29 个节点、204 字节、16 个分解单元、9 个根单元、深度 0 与 1 个输入字节，低一时分别以整数位数、多项式次数、多项式项数、根的重数、实根结果存储、数域存储、分解暂存单元、Sturm 链系数单元与多项式输入拒绝；前八项同时取这些值时返回（20367）；以前所列的 19 位、次数 6、4 项、指数 2、20 个节点、164 字节、16 个分解单元与 4 个根单元同时取值时以 Sturm 链系数单元拒绝（10706） | 文档构造在默认上限与上列最少上限下返回；构造属类 (ii)；第三次复核之后所记的 3080、14064 与 16601 是每次尝试新建上下文、自第一个成员的生成元开始、计入最小多项式的重新解析与像的嵌入求值的数字，不是在一个上下文中运行文档构造的工作量 |
| `FieldExtensions.commonWords_nonReal_witness` 的步骤：嵌入为 $\omega \sqrt[3] 2$ 与 $\omega \sqrt[3] 3$ 的两个三次域 | 两个成员的 `NumberField::new`；嵌入的 `ComplexAlgebraic::add`；和的 `ComplexAlgebraic::minimal_polynomial` | 默认；工作量 4000000000、其余默认；另加 1048576 位 | 成员都返回次数 3；和在默认上限下以工作量拒绝（99969），工作量提高后返回（478708），`max_degree` 为 35 时以消元次数拒绝、36 时返回；最小多项式在工作量提高后以整数位数拒绝（30203），另加位数、`max_degree` 为 161 时以消元次数拒绝 | 和：次数 36 | 区域见证，区域之内容许拒绝，不作为验收测试运行 |
| `FieldExtensions.commonWords_iField_sqrtTwo` 的步骤 | `i + sqrt2` 的 `ComplexAlgebraic::add` 与 `minimal_polynomial`，结果的 `NumberField::new` | 默认 | 和（28）；最小多项式 `x^4 - 2*x^2 + 9`（19339）；域次数 4（18671） | 未测 | 区域见证：区域容许拒绝，库在这里并不拒绝 |
| `FieldExtensions.commonWords_iField_sqrtTwo` 与单个非实成员的文档构造（第五次复核之后） | 同 `sqrtTwo_sqrtThree_must_return` 的文档构造一行，以 `ComplexAlgebraic` 的算术（`NumberField::new` 直接取和的嵌入）；修订的探针，全程在一个上下文中 | 默认；工作量 `1e9` | $\mathbb Q(i)$、 $\mathbb Q(\sqrt 2)$：两个成员都取 $c = 1$，最小多项式 `x^4 - 2*x^2 + 9`，像 `1/6*a^3 + 1/6*a` 与 `-1/6*a^3 + 5/6*a`（工作量 50837）； $\mathbb Q(\sqrt 2)$、 $\mathbb Q(i)$：同一最小多项式（50935）；只有 $\mathbb Q(i)$：`x^2 + 1`，像 `a`（4056）；只有 $\mathbb Q(\omega \sqrt[3] 2)$：默认上限下在第二次尝试中以工作量拒绝，工作量为 `1e9` 时 $c = 1$、`x^3 - 2`、像 `a`（144715）；在度量的上下文之外核对：每个像是成员最小多项式的根，其嵌入等于成员的嵌入 | 未测（区域之中） | 区域见证：文档构造在默认上限下返回 $\mathbb Q(i)$、 $\mathbb Q(\sqrt 2)$ 的公共扩域与只有 $\mathbb Q(i)$ 的族的公共扩域，问题 8 的后果按此陈述；只有 $\mathbb Q(\omega \sqrt[3] 2)$ 时须提高工作量；工作量依实现而异（第五次复核中另一实现为 50804 与 4191） |
| `DifferentialTowers.levelX_inv_deriv`（不陈述上限） | `RationalFunction(1/x).derivative()` | - | `(-1)/(x^2)`（45） | 3 位、3 个节点、次数 2 | 值一致 |

首轮运行（同日，修正之前）：上表求逆与整数幂一行的三个见证当时陈述自 1 位起必须返回，库在 1 位与 2 位都报告 `ResourceLimit`。`RationalFunction` 对每个结果以首一 GCD 约化（新分母为 1 时除外），积的各步按 $2b + 1$ 位预检，所以 $(t - 1)^{-1}$、 $t^2$ 与 $t^{-1}$ 都需要 3 位。契约写明分式域的每个运算都经首一 GCD 约化，模块的求逆与整数幂的检查却没有陈述它。修正（casxi-cas `0110297`）在 `FieldExtensions.fracInverseCheck` 与 `fracPowCheck` 的估计中加上约化的 GCD（交换后的分子分母，以及分子分母的幂，`FieldExtensions.powGcdEstimate`）；有理数上的三个见证改为自 3 位起，即陈述的 GCD 估计的位数， $\mathbb Q(\sqrt 2)(t)$ 上的 `FieldExtensions.sqrtTwoFrac_inverse_must_return`（类 (ii)）改为以 1 与 $t - a$ 的 GCD 的陈述估计在上限之内为条件。分式域运算中多项式乘积各步的预检（如 `Polynomials.ratProductEstimate` 的 $2b + 1$）当时没有单独陈述，在登记的见证中 GCD 的估计覆盖了它；首轮审查以相消的差与积为反例（见 [首轮审查之后的修订](#首轮审查之后的修订)），修订后估计陈述每个系数积与和的预检。

首轮审查之后的修订重跑全部类 (i) 见证（同一库源码，草稿区的分离检出，`heavy.sh --short`，2026-10-29）：类 (i) 的 39 个调用在陈述上限下都给出陈述的结果，其余上限取最小值且预算恰为工作量时亦然，说不返回值的设置都不返回；四项扫描（逆 81780 例、幂 22120 例、GCD 与 LCM 6561 对、映入剩余类环 4840 例）没有一例在陈述的度量下不返回。复核之后的修订（casxi-cas `2e9cf1c`，Rust 源码仍与 `245d8b0` 相同）再次重跑同一套运行（`heavy.sh --short`，2026-10-29）：39 个调用都给出与上一次相同的陈述结果，扫描没有失败，输出与上一次逐行相同；上表的排除条件一行与 $t + 1$ 的节点一行出自同一次运行。

逆的估计另以扫描重新核对（同一检出，`heavy.sh --short`）： $2 \le n \le 400$ 的每个代表（80199 例）、300 对相邻 Fibonacci 数与 640 个 33 至 512 位的伪随机模数，库所需的最少位数比模数的位长多 0 至 2 位（最多 2 位），最少节点至多 6 个，最少字节不超过陈述的界（ $a = 3$、 $n = 5$ 时恰为 54），阈值都单调；三者同时取陈述的估计（模数位长加 2 位、6 个节点与相应的字节）时，全部 81139 例都给出默认结果。需求视角的审查者重跑上表与扫描。

类 (ii)，由实现任务在陈述上限下作为验收测试运行，在那里被拒绝是实现缺陷，除非规格经修订：

- cas/0.5/F01/T07（整数）：`IntegerRings.intOp_must_return`、`intOp_limit_witness`、`intNeg_must_return`、`exactDiv_must_return`、`exactDiv_zero_witness`、`exactDiv_limit_witness` 与 `intRationals_must_return`（到有理数的映射；整数矩阵逐项映到有理矩阵时用到它）。
- cas/0.5/F01/T06（分式域与公共扩域）：`FieldExtensions.sqrtTwoFrac_inverse_must_return`、`mapFraction_notInDomain_witness`、`mapFraction_sqrtTwo_witness`、`ratFrac_mismatch_witness` 中 $\mathbb Q(t)$ 与 $\mathbb Q(\sqrt 2)(t)$ 的部分、`sqrtTwoPair_witness`、`sqrtTwoTrivial_witness`、`emptyExtension_witness`、`empty_must_return`、`sqrtTwo_sqrtThree_must_return`、`commonCheck_word_witness`、`sqrtTwoPair_transport_witness` 与 `sqrtTwoPair_transport_must_return`、结果检查的 `ratFrac_add_result_witness`（分式域实现上另运行本域其余的必须返回见证，因为 `RationalFunction` 不是 `FracImplements` 的实现），以及一般形式的 `CommonImplements.must_return`、`TransportImplements.must_return`、`MapFractionImplements.mapped` 与 `FracImplements.context_failure`。
- cas/0.5/F01/T08（微分域塔）：`DifferentialTowers.levelX_built`、`logTwo_dependent`、`logTwo_not_built`、`logTwo_implements_dependent`、`logTwo_not_built_implements`、`logTwo_must_return`、`logSquare_dependent`、`expTwo_dependent`、`logZero_rejected`、`logZero_must_return`、`logZero_not_returned`、`logZero_context_witness`、`stepImplements_undecided` 与 `levelX_inclusion_witness`。结构见证（`levelX_built` 与三个 `dependent` 步）没有上限，作为测试核对生成元的导子与每个所报告状态的可靠性；问题 4 由负责人 2026-10-29 回答，验收另要求实现把这三步判为 `dependent` 并带可靠的常数，并把 $\mathbb Q(x)$ 上的 $\log x$ 与 $\exp x$ 判为 `built`（规格不证明；没有这一条，只答 `dependent` 或 `undecided` 的实现可以被接受，而它的塔不能用于判零；这两步的深度为 1，深度 2 及以上的塔不在验收之内）；处处答 `undecided` 的实现满足契约，但不通过这一验收。首轮审查之后层的度量与 $K(t)$ 相同，阈值改为 `logZero_must_return` 4 个节点、19 字节与 1 个输入字节，`logTwo_must_return` 5 个节点、38 字节与 1 个输入字节，`levelX_inclusion_witness` 13 个节点、75 字节与 1 个输入字节（这些阈值假定 `x` 与生成元的名各为一个字节；一座塔的各层以其最长的生成元名计）。

其中 `sqrtTwo_sqrtThree_must_return` 与 `empty_must_return` 以实现所固定的结果及其构造界的度量为条件，构造界由精化绑定，所以这两个见证没有数值阈值，验收测试在 cas/0.5/F01/T06 声明、验收之前经评审的绑定与默认上限下运行，默认上限下拒绝其一即验收失败（负责人 2026-10-29 对问题 5 所定的补偿）；`logTwo_must_return` 以所固定的结果的度量为条件，`sqrtTwoFrac_inverse_must_return` 以约化（GCD、除法与数乘）的陈述估计为条件，验收测试在不低于这些度量的上限下运行。

区域见证 `commonWords_quadratic_witness`、`commonWords_nine_quadratic_witness`、`commonWords_nonReal_witness` 与 `commonWords_iField_sqrtTwo` 只说区域之内每个结果都可以被拒绝，不作为验收测试运行（`commonCheck_word_witness` 仍属类 (ii)，验收时核对所返回的结果是公共扩域）；含非实嵌入成员的两个区域见证，其文档构造的步骤已在库上按默认上限与提高的工作量运行（见上表）；`not_commonWords_sqrtTwo_sqrtThree`、`not_commonWords_empty` 与 `not_commonWords_bounds` 是两个必须返回见证的前提，由 Lean 证明，不运行。

类 (iii)，没有实现与对应函数，留到目标范围的 F 域：

- 剩余类环（F2）：`IntegerRings.residueModulus_must_return`（由模数构造）、`residueOp_must_return`（和、差与积）、`residueNeg_must_return`、`residueDiv_must_return`、`residueInverse_nonUnit_must_return` 所带的因子、`residueInverse_zero_witness` 的 `ZMod 9` 部分（零的规则）、`residueTagged_witness` 与 `residueTagged_mismatch_must_report`（不同模数）。
- 有限扩域（F1）：`Casxi.Spec.FiniteFields` 的全部见证，如 `field4_inverse_must_return`、`field4_mul_must_return`、`field4_pow_must_return`、`field4_mismatch_must_return`、`build_must_return` 与 `isoOfRoot_must_return`；其中 $\mathbb F_4$ 中求逆与除法的节点与字节阈值（18 个节点、162 字节）是陈述估计的充分界，不是最小值；首轮审查之后构造的见证另含检验的界，阈值为 6 位、18 个节点、162 字节与 4 个单元；复核之后新增 `build16_must_return`： $\mathbb F_{16} = \mathbb F_2[x]/(x^4 + x + 1)$ 的构造在 4 位、次数 4、30 个节点、270 字节与 8 个单元下必须返回，文档检验以四次平方形成各幂，不以 5 位的指数 16 求幂。

### 版本 4 的审查

版本 4 新增四个模块，不改已登记的陈述，按规范须经独立规格审查：需求视角核对 FLD-R14–R20 与 cas/0.5/F01/T06–T08、cas/0.5/V02/T03 与 cas/0.5/F07/T05 的需要、契约的计划规则与 README 的需求，正例、反例与结果状态的选择与负责人的回答，重跑类 (i) 见证与逆的扫描，核对类 (ii) 与 (iii) 完整且有承担者；Lean 严格性视角核对已登记模块逐字节不变与导入，义务可满足（文档次序与必须返回见证），见证的强度，规范形的唯一与完备，`Fields.Implements` 与 `AlgebraicNumbers.ImplementsContract` 的用法，陈述的度量覆盖文档算法（模数位长加 2 位的余因子论证、存储、分式域的约化 GCD 与乘积的预检），没有零优先的合取项，实例卫生（重跑卫生探针）与局部优先级的作用域，`--wfail` 下没有弃用名，公理审计；微分代数与嵌入一项（在 Lean 视角之内或由第三名审查者）核对以“没有新常数”为独立性判据、导子扩张的存在与唯一、`log` 与 `exp` 的规则与 `dependent` 所带的常数、`containConstants_trans` 与全部为 `built` 的归纳、平面视图的同构，以及公共扩域的嵌入相容与 `AlgebraicNumbers.NumberFieldEmbedding.embed` 和 `inclusion_unique` 的关系。差异表中的语义（计划中的规则）各行由两种视角对照负责人的回答核对；没有改变已登记的陈述，所以不安排范围复核，若要求改变已登记的定义，另作独立审查。两种视角审查同一确定提交，修订以新提交给出，之后复核：重复类 (i) 运行、逆的扫描、卫生探针与公理审计，确认已登记模块逐字节不变、差异表与提交一致。审查结论写入本节，细节写入历史记录。

首轮审查（2026-10-29，确定提交 casxi-cas `34b7644` 与本提案 `15fad27`）：需求视角不接受（2 个阻塞项、8 个应改项、5 个细项），Lean 严格性视角不接受（1 个阻塞项、6 个应改项、6 个细项），微分代数和嵌入一项附修改意见接受（4 个应改项、8 个细项）。三种视角都确认五个已登记模块逐字节不变、新模块只导入 `Casxi.Spec.Polynomials` 与 Mathlib、公理只含标准公理、没有 `sorry` 与选项；需求视角在库上重跑类 (i) 见证与四项扫描，全部通过。阻塞项：(1) 分式域运算的估计没有陈述系数积与和的有理数预检，相消时义务在库拒绝之处强制成功（ $\mathbb Q(t)$ 中 $16 - 15$ 自 5 位被强制，库需要 7 位）；(2) $\mathbb Q(t_1, \ldots, t_k)$ 声明为已规定，Lean 中只有 $K(t)$；(3) 公共扩域的义务不计结果的嵌入证书、数域构造的检查、各像的嵌入比较与消元， $\mathbb Q(\sqrt 2 + \sqrt 3)$ 约自 5 位被强制，`NumberField::new` 需要 18 位。修订见 [首轮审查之后的修订](#首轮审查之后的修订)，尚待两种视角复核。

复核（2026-10-29，确定提交 casxi-cas `541b879` 与本提案 `8c4ce52`）：需求视角附修改意见接受（0 个阻塞项、3 个应改项、4 个细项），Lean 严格性视角附修改意见接受（0 个阻塞项、2 个应改项、4 个细项），微分代数和嵌入一项附修改意见接受（0 个阻塞项、2 个应改项、4 个细项）。首轮的三个阻塞项都已解决，其中公共扩域一项按允许的方式收窄；三种视角确认已登记的五个模块逐字节不变、新模块只导入 `Casxi.Spec.Polynomials` 与 Mathlib、公理只含标准公理；需求视角在库上重跑类 (i) 见证与四项扫描，并以 9790 例分式域运算核对陈述的位数估计，Lean 严格性视角另以 5396 例核对，库所需的位数都不超过陈述的阈值。没有模块因阻塞项须按切分规则移到版本 5。应改项的处理见 [复核之后的修订](#复核之后的修订)，尚待再次复核。

再次复核（2026-10-29，确定提交 casxi-cas `2e9cf1c` 与本提案 `394d168`）：需求视角附修改意见接受（0 个阻塞项、1 个应改项、7 个细项），Lean 严格性视角不接受（1 个阻塞项、1 个应改项、4 个细项），微分代数和嵌入一项附修改意见接受（6 个细项，其中 1 项可选）。阻塞项：复核之后的 `CommonMeasures.build_prime` 修正过度，次数之积低于机器字界的每个成员族都被强制返回某个结果，而构造的模分解只试机器字素数，可能用尽，库此时在一切上限下报告 `ResourceLimit`（`src/algebra/factorization/modular.rs` 的素数搜索）；例如被开方数约有三十亿位的两个二次域，或已登记的陈述素数界为 5639897128 的十二个二次域。应改项：Lean 视角要求列出 $\mathbb Q(\theta)$ 的最少绑定的每个分量；需求视角指出问题 5 已偏离版本 2 的明确决定 (a)，须在合并之前向负责人提问，并写明默认上限下拒绝即验收失败。三种视角都确认五个已登记模块逐字节不变、新模块只导入 `Casxi.Spec.Polynomials` 与 Mathlib、公理只含标准公理；需求视角与 Lean 视角在库上重跑类 (i) 见证与四项扫描，全部通过。负责人于同日回答问题 4 与 5（见 [版本 4 的决定](#版本-4-的决定)）。修订见 [再次复核之后的修订](#再次复核之后的修订)，尚待第三次复核。

第三次复核（2026-10-29，确定提交 casxi-cas `5c31b08` 与本提案 `a46bfa8`）：三种视角都不接受，各有 1 个阻塞项；需求视角另有 7 个细项，Lean 严格性视角另有 1 个应改项，微分代数和嵌入一项另有 2 个细项。三个阻塞项是同一个问题：再次复核之后的区域只以本原元消元的确切数据陈述，而文档构造所调用的运算有更粗的陈述度量。实数成员时，`RealAlgebraic::add` 读取部分本原元最小多项式的 Cauchy 界（九个二次域在区域之外，第八步之和的陈述素数界却不是机器字），`FieldElement::evaluate_embedding` 读取像的系数；成员的嵌入不是实数时，实部与虚部的算术、复代数数的最小多项式与 `NumberField::new` 的根检验分解次数高于次数之积的消元（四个域 $\mathbb Q(\omega \sqrt[3] p)$， $p = 2, 3, 5, 7$）。规格因而会在陈述度量允许一切上限下拒绝之处强制成功。应改项：区域之外实现绑定的素数分量须由确切数据证明时，文档与评审要写明。三种视角都确认已登记的五个模块逐字节不变、公理只含标准公理，变更局限于 `FieldExtensions` 及其文字，不须按切分规则移到版本 5。修订见 [第三次复核之后的修订](#第三次复核之后的修订)，尚待第四次复核。

第四次复核（2026-10-31 至 2026-11-01，确定提交 casxi-cas `a0b2197` 与本提案 `7c3e11b`）：三种视角都附修改意见接受，没有阻塞项；需求视角有 3 个应改项与 4 个细项，Lean 严格性视角有 2 个应改项与 1 个细项，微分代数和嵌入一项有 1 个应改项与 1 个细项。第三次复核的阻塞项已解决：实数成员时 `commonSumElimination` 界定文档构造所组合运算的陈述消元（三种视角都按已登记的定义核对 Vieta 论证，Lean 视角在库上对 19 个实数族、微分视角对 16 个实数族逐步核对，没有反例），含嵌入不是实数的成员的族都在区域之中。应改项：(1) 非实部分不是机器字界，而是对版本 2 决定 (a) 的第二处偏离，库在默认上限下构造的 $\mathbb Q(i)$ 与 $\mathbb Q(\sqrt 2)$ 也可被拒绝，FLD-R18 与决定表却仍称“唯一的例外”，须向负责人提问（需求视角）；(2) 文字与计划行所引的最少绑定属于以嵌入验证像的旧构造，文档构造在库上须 18 位、指数 1、29 个节点、204 字节与 9 个根单元（需求与 Lean 视角）；(3) 域上的 GCD 有陈述的检查 `Polynomials.fieldGcdCheck`，文字却说没有（需求视角）；(4) 区域在较小次数上的比较没有登记的定理，文字所引的 `not_commonWords_bounds` 与 `commonElimination_prime_le` 不陈述它（Lean 与微分视角）。细项：文档构造的尝试次序与起点、见证表中工作量的测法、本提案开头与状态页下一步的状态、“构造与验证”的说法，以及非实部分也包含单个成员的族。三种视角确认已登记的五个模块逐字节不变、公理只含标准公理，变更局限于 `FieldExtensions` 及其文字，不须按切分规则移到版本 5。修订见 [第四次复核之后的修订](#第四次复核之后的修订)，尚待第五次复核；问题 8 须在合并之前由负责人回答（负责人于 2026-10-31 回答，见 [版本 4 的决定](#版本-4-的决定)）。

第五次复核（2026-10-31 至 2026-11-01，确定提交 casxi-cas `5266829` 与本提案 `451aa94`）：三种视角都接受，没有阻塞项；需求视角附修改意见接受，有 3 个应改项与 4 个细项，Lean 严格性视角有 3 个细项，微分代数和嵌入一项有 2 个细项。第四次复核的应改项都已解决：三条新定理陈述区域所需的比较，三种视角都按已登记的定义把其前提与文档构造的运算对象逐项核对（微分视角在库上对 19 个实数族与 27 个接近机器字界的族逐步核对，没有违反前提或超过 `commonSumElimination` 素数界的步骤）；文档构造的最少绑定由 Lean 视角与微分视角各自的实现在库上重现；需求视角在一个上下文中以复代数数算术运行文档构造，默认上限下返回 $\mathbb Q(i)$ 与 $\mathbb Q(\sqrt 2)$ 的公共扩域，证实问题 8 所述的后果。应改项（需求视角）：(1) 第五轮修订所写的只有 `NumberField::new` 没有陈述的度量不对：文档构造还以域上多项式的共享乘积、求幂与求值形成 GCD 的运算对象并复合各像，实数成员时还调用 `ComplexAlgebraic::from_real`，契约的未覆盖条款把它们都列为没有请求上下文的陈述；(2) 契约 Parameters of the checks 称公共扩域是检查不以陈述度量或机器字界拒绝的两处，漏掉了有限扩域在特征不小于 `provenPrimes` 时的素性区域，须为它归类；(3) 本提案契约对应中“检查的参数”一条没有随契约改写，仍说构造与验证，也没有提非实部分与问题 8。细项：FLD-R18 的 Lean 列、契约对应的 FLD-R18 行与计划行仍以机器字区域称整个区域，Lean 列没有列出三条新定理；“唯一的例外”的三处概述；单个非实成员不需要算术的说法（文档构造照样做尝试，只有 $\mathbb Q(\omega \sqrt[3] 2)$ 时超过默认工作量）；计划行的评审条款没有写核对 Vieta 界的证明；`CommonWords` 的文档对最小多项式的确切数据只引 `prime_le_commonElimination`；见证表的工作量是修订的探针的数字，依实现而异。三种视角确认已登记的五个模块逐字节不变，`IntegerRings`、`FiniteFields` 与 `DifferentialTowers` 自第四轮修订以来不变，公理只含标准公理，不须按切分规则把模块移到版本 5。负责人于 2026-10-31 回答问题 8 并确认问题 6 与 7 的默认（见 [版本 4 的决定](#版本-4-的决定)）。修订见 [第五次复核之后的修订](#第五次复核之后的修订)，尚待第六次复核。

第六次复核（2026-10-31 至 2026-11-01，确定提交 casxi-cas `af3abda` 与本提案 `e452a52`，需求视角与 Lean 严格性视角）：两种视角都接受，没有阻塞项与应改项；需求视角有 4 个细项，Lean 严格性视角有 2 个细项。第五次复核的三个应改项与全部细项都已解决：Lean 的节文档、`CommonMeasures` 的文档、契约、FLD-R18 与契约对应的“检查的参数”一条分开三类步骤（有陈述检查 `Polynomials.fieldGcdCheck` 的 GCD、陈述度量读取只有绑定才界定的证书的代数数算术、没有陈述度量的其余步骤）；有限扩域的素性区域归为计算的陈述界；负责人 2026-10-31 的回答在每处记录中都已写明，没有一处仍称待回答。需求视角在一个上下文中以复代数数算术重跑文档构造：默认上限下返回只有 $\mathbb Q(i)$ 的族的公共扩域（工作量 4056）与 $\mathbb Q(i)$、 $\mathbb Q(\sqrt 2)$ 的公共扩域（50837），只有 $\mathbb Q(\omega \sqrt[3] 2)$ 时默认上限下以工作量拒绝，工作量为 `1e9` 时返回（144715），都与第六轮修订所记相同。Lean 视角在 `af3abda` 本身的 `git archive` 副本上从源码重建 18 个规格模块（127 秒，没有警告），审计与卫生探针的输出与第六轮修订逐字节相同，新的探针读出各文档注释的新文字。两种视角都确认 `FieldExtensions` 去掉注释之后与 `5266829` 相同，已登记的五个模块逐字节不变，登记表、`src` 与 `xtask` 不变，数学单位不变。细项：(1) 没有陈述度量的步骤漏了尝试的域上多项式的和与差（形成 GCD 的另一运算对象还要常数、和与差），这一缺口来自需求视角第五次复核的建议（需求视角）；(2) 计划行 cas/0.5/V02/T04 与状态页所列后续版本的各项没有负责人所说的“后续版本再补度量”，决定表第 8 行 (a) 仍说“可以”，差异表计划一行仍说后续版本的三项（需求视角）；(3) 问题 6 的记录在负责人的回答之外加了“机器字”，并把负责人的确认接在第六轮修订才写下的归类之后，`FiniteFields` 的模块文档与 `CharRegion` 的文档也仍说特征上不设区域，而 `buildCheck` 保留素性区域（需求视角与 Lean 视角）；(4) “返回只有 $\mathbb Q(i)$ 的族”应为返回其公共扩域，差异表一行的标签仍以机器字区域称整个区域（需求视角）；`CommonMeasures` 的文档说该 GCD 的各运算对象，节文档与契约说另一运算对象（Lean 视角）。不须按切分规则把模块移到版本 5。负责人于 2026-10-31 澄清问题 6 的回答（见 [版本 4 的决定](#版本-4-的决定)）。修订与变基见 [第六次复核之后的修订](#第六次复核之后的修订)。

### 首轮审查之后的修订

修订以新提交给出（casxi-cas `b6c56eb` 改规格与登记，`541b879` 改契约与 README；已登记的五个模块仍逐字节不变，登记新增 12 条定理，不删不改名）。逐项处理如下，差异表与见证表已随之更新。

- 分式域的预检（需求阻塞项 1）：`FieldExtensions.FracMeasures` 增加乘积、和、除法与数乘的陈述估计，`FracOp.arith` 与 `reduceEstimate` 陈述每个运算的文档多项式算法，求逆、整数幂与逐系数映射的约化同用 `reduceEstimate`，整数幂另陈述二进制乘方的各积；有理数上为 `Polynomials.ratProductEstimate`、合并操作数的步估计与 `ratDivRemEstimate`。见证 `ratFrac_sub_cancel_witness` 与 `ratFrac_mul_cancel_witness`：5 至 10 位时值与 `ResourceLimit` 都容许，自 11 位起必须返回；库在 11 位返回，5 与 6 位（积为 5 位）报告 `ResourceLimit`。登记的有理数见证仍自 3 位返回。
- 多元分式域（需求阻塞项 2）：契约的 Domains 一行与 FLD-R17 收窄为单变量 $K(t)$；多元情形移入契约的 Planned domains（预先确定的规则），列在 Clauses the specification does not cover，承担者为 cas/0.5/V02/T04（在 cas/0.5/F01/T06 的实现评审之前以后续版本规定）。
- 公共扩域（Lean 阻塞项）：选择收窄义务，不给 `NumberField::new` 的检查写闭式（其不可约检验是规格的前提，调用未证明的 `Polynomial::factor`；复核指出这一理由不准确，`Polynomial::factor` 有已登记的度量 `AlgebraicNumbers.Elimination.factorization`，订正后的理由见 [复核之后的修订](#复核之后的修订)）。`FieldExtensions.CommonMeasures` 由精化绑定：`cert` 是结果所带嵌入证书的存储度量，计入结果的度量；`build` 是构造与验证结果的检查之界，计入估计，只容许 `ResourceLimit`，不禁止结果（`commonCheck_build_rejects`）。`CommonImplements` 仍在任何状态与上限之前固定结果，检查依赖所固定的结果；`CommonImplements.ok_eq` 补上返回的结果不依赖上限与状态。必须返回的见证另以构造界为条件；库在 17 位以下拒绝 $\mathbb Q(\theta)$，义务在这些上限下不再强制成功。
- 有限扩域的构造（需求应改项 2、Lean 应改项 1）：`FiniteExtension.testBound` 陈述素性与不可约检验的界，`PrimalityRegion` 在特征不小于整数函数证明素性的界 `provenPrimes` 时容许拒绝，`buildCheck_tests_reject`；`build_must_return` 的阈值相应提高（类 (iii)）。系数运算的 $2 \mathit{bits}(p)$：文档算法写明每个系数积先模 $p$ 约化再加减，途中的和不超过 $2p$，所以界成立，没有改定义（Lean 视角给出的两种修法之一）。
- 塔层的度量（微分应改项 3）：`DifferentialTowers.polySize`、`fracSize` 与 `Level.size` 改为与 `FieldExtensions.polyMeasure`、`fracMeasure` 相同（分式一个节点、生成元名的字节数为参数 `name`），见证阈值随之改变（见类 (ii) 列表）。
- 不同模数的剩余类元素（Lean 应改项 6）：`IntegerRings.residueTaggedDivCheck`、`ResidueTaggedDivImplements` 与见证 `residueTagged_mismatch_must_report`（ $3 \bmod 5$ 除以 $0 \bmod 7$ 在计费之后报告 `VariableMismatch`，类 (iii)）。
- 分式域的见证种类（Lean 应改项 5）：估计一项由两个相消见证给出，结果一项为 `ratFrac_add_result_witness`（5 个节点下 $t + 1$ 的存储为 6 个节点，计费成功即报告 `ResourceLimit`；`RationalFunction` 不数陈述的存储，此见证归类 (ii)；复核之后写明 `RationalFunction` 不是 `FracImplements` 的实现，见 [复核之后的修订](#复核之后的修订)），上下文与预算为一般形式的 `FracImplements.context_failure`。
- 实例（Lean 应改项 2）：模块文档与契约的 Instances 一段补记有理数的数乘、`Module` 与 `IsScalarTower ℚ ℚ[X] (FractionRing ℚ[X])` 的差别，新增桥接定理 `FieldExtensions.ratSmul_eq`；重跑卫生探针，除新结构 `CommonMeasures` 派生的 `SizeOf` 实例与常量数外，与首轮结果相同。
- `built` 的见证（需求应改项 3、Lean 应改项 3、微分应改项 1）：不证明 $\log x$ 的 `built`，改写契约、模块文档、FLD-R19 与问题 4 的说明：`built` 只在第 0 层（不是表项）得到证明。
- 处处 `undecided` 的实现（微分应改项 2）：问题 4 的默认下，cas/0.5/F01/T08 的验收另要求实现判定所列三步为 `dependent` 并带可靠的常数（plan D18 的补偿），并说明结构见证作为测试核对什么；在决定表中写明处处 `undecided` 的实现满足契约。
- 形式层（微分应改项 4）与层元素的导子（需求应改项 4）：契约新增 Formal levels 一条；导子在请求上下文下列为未覆盖，承担者 cas/0.5/V02/T04（在 cas/0.5/F01/T08 的实现评审之前）。
- 决定表（需求应改项 5、Lean 应改项 4）：每个问题列出回答不同时须重述的定理，并写明合并之后再改答案是登记名称的语义改变，须单独审查。
- README（需求应改项 6）：Interface outcomes 改为非零的不可逆元带真因子，零的逆为 `DivisionByZero`。
- 素域的边（需求应改项 7）：扩域的包含从 $\mathbb Z/p$ 出发，它就是任意大小的素域；机器字素域没有到扩域的边，整数到扩域是经 $\mathbb Z/p$ 的复合，同态图补上这一行。
- 计划与状态（需求应改项 8）：计划行 cas/0.5/V02/T04 注明分式域与后续版本的两项，cas/0.5/F01/T07 记整数矩阵运算由后续版本规定，状态页增加 cas/0.5/V02/T04 的状态行。
- `intRationals_must_return` 的类别（需求应改项 1）：类 (ii)，由 cas/0.5/F01/T07 运行。
- 细项：`gcd` 改用 LaTeX；两个变量的不相容见证的结论改写；差异表补上六个新小节与 README 两行；FLD-R19 写明“没有新常数”与构造时独立性检查的等价（Bronstein 定理 5.1.1 与 5.1.2；复核指出所给的理由不对，已改写，见 [复核之后的修订](#复核之后的修订)）；FLD-R18 的反例登记为 `sqrtTwo_negImage_invalid`；`sqrtTwo_sqrtThree_must_return` 的文档改为次数至多为 4；模块文档改为“不在 Mathlib 的类型上声明实例”；`containConstants_trans` 的说明改为归纳证明；`exp_dependent` 注明是充分条件；公共扩域写明作为数据不唯一、其域在与嵌入相容的同构下唯一（未陈述）；逐系数映射作用于分母首一的既约分式及其定义域；平面视图的变量次序与“作为域、不带导子”；`genericMeasures` 的绑定尚未确定。

不改的细项及理由： $\mathbb F_4$ 求逆与除法阈值的精确估计（Lean 细项 2）只收紧类 (iii) 的阈值，证明代价高，阈值已注明是充分界；`sqrtTwoFrac_inverse_must_return` 的数值阈值（Lean 细项 3）须展开数域 GCD 的估计，验收测试按陈述估计运行；`levelX.K` 与 `FractionRing ℚ[X]` 的环同构（Lean 细项 5，可选）留给 cas/0.5/F01/T08 的精化证明；`mapFraction` 的乘法与加法引理（微分细项）在同态图不依赖它们之前不加； $\mathbb Q(\sqrt 2)(\sqrt 3)$ 的次数恰为 4 与公共扩域在同构下唯一（微分细项）只改文字，不加定理。

修订后的核对（草稿区，`heavy.sh --short`，2026-10-29）：18 个规格模块全部从源码以 `lake build --wfail` 重建（151 秒，没有警告）；四个新模块的 472 条登记定理都是带 `Feature: ` 文档注释的顶层定理，与登记表一致，`#print axioms` 只含 `propext`、`Classical.choice` 与 `Quot.sound`；类 (i) 见证与四项扫描在库上重跑全部通过（见 [v4 的见证与库](#v4-的见证与库)）；卫生探针与首轮相同；`cargo xtask formal impact --base 245d8b0` 为 `NO_SCOPE_REDUCTION`，`cargo xtask docs check` 通过。门 `cargo xtask formal run` 没有在修订后的提交上重跑（`34b7644` 上为 TARGET_VERIFIED；已登记模块与目标没有改变），留到复核或合并之前。

### 复核之后的修订

第二轮修订以新提交给出（casxi-cas `1db99d4` 改规格与登记，`2e9cf1c` 改契约；已登记的五个模块仍逐字节不变，登记新增 2 条定理，不删不改名），处理复核的七个应改项；细项（三种视角共 12 项）不在本轮之内，留待再次复核时一并处理。逐项如下，差异表、见证表与决定表已随之更新。

- 公共扩域的构造界（需求应改项 1）：保留精化绑定的构造界，不为结果中依赖输出的部分写闭式（审查者给出的两种修法之二）。首轮的理由订正为：数域构造的分解有已登记的度量 `AlgebraicNumbers.Elimination.factorization`，像的嵌入比较有 `AlgebraicNumbers.NumberFieldEmbedding.evaluateEstimate` 与 `AlgebraicNumbers.ComplexCert.equalsEstimate`，但比较依赖结果所存与求值所形成的证书，它们由实现选取，规格只以存储度量，消元又依赖方法，界中只要有一部分留给精化，见证就没有数值阈值，所以部分闭式不能给出阈值。契约与 FLD-R18 写明：这是版本 2 的决定 (a) 唯一的例外（契约 Parameters of the checks 一条随改），必须返回见证没有自己的阈值，规格不要求默认上限下返回 $\mathbb Q(\sqrt 2)$ 与 $\mathbb Q(\sqrt 3)$ 的公共扩域，也检不出绑定过大而过度拒绝的实现；作为补偿，计划行 cas/0.5/F01/T06 要求声明绑定、验收之前经评审，验收测试在这一绑定与默认上限下运行。决定表第 5 行写明内容的实质改变与须向负责人说明的偏离。库上（同一检出）以 `NumberField::new` 构造 $\mathbb Q(\theta)$ 并以平方与嵌入验证两个像，各上限单独至少须为 19 位与 164 字节（第二个像的嵌入；两个平方为 147 字节）、20 个节点与 16 个分解单元（构造），所以这样构造的实现的绑定至少如此。
- 绑定的素数界（Lean 应改项 1）：`FieldExtensions.CommonMeasures` 增加字段 `build_prime`，要求构造界的素数界低于 `AlgebraicNumbers.wordPrimes`；`CommonImplements.not_alwaysRejects` 去掉相应的前提 `hq`。Lean 视角的探针 `Vacuity.lean`（素数界为 $2^{32}$ 的绑定下总是拒绝的实现满足义务）不再能构造这一绑定（构造子缺少字段，草稿区重跑以错误退出）；新的探针证明，对每个绑定与次数之积低于机器字的每个成员族，计费之后总报 `ResourceLimit` 的实现都不满足义务，只用标准公理。
- `RationalFunction` 与 $\mathbb Q(t)$（需求应改项 2）：选第二种修法。义务 `FieldExtensions.FracImplements` 属于分式域作为系数域的实现（有理数上的 $\mathbb Q(t)$ 在内），由 cas/0.5/F01/T06 给出；`RationalFunction` 不是它的实现：它带排除条件，以 `max_nodes` 检查分子、分母与所留条件的项数之和，不检查字节、不计分式的节点，并以 `max_domain_conditions` 检查条件数。契约的 Counterparts 一条与 Witnesses and the library 一段改为：`RationalFunction` 只对没有条件的值按位数与工作量对照（再次复核之后订正为没有排除条件的操作数，见 [再次复核之后的修订](#再次复核之后的修订)），类 (i) 的见证固定默认尺寸上限；`ratFrac_add_result_witness` 仍属类 (ii)，由 cas/0.5/F01/T06 的分式域实现按陈述的存储运行，计划行 cas/0.5/F01/T06 写明分式域实现满足 `FracImplements`，cas/0.5/V02/T03 写明已有调用者经新接口时满足同一规格。因为契约不再声称 `RationalFunction` 实现分式域的义务，Current deviations 不加行。库上的依据见见证表中 `ratFrac_add_result_witness` 与排除条件两行。
- 有限扩域的不可约检验（Lean 应改项 2）：选第一种修法，`FiniteFields.FiniteExtension.testBound` 不变。模块文档、`testBound` 的文档与契约写明文档检验逐次取前一个幂的 $p$ 次幂（以二进制乘方）形成各幂 $x^{p^i}$，途中的指数只有特征本身的位数，不超过界的位数，与次数无关。`build_must_return` 复核：特征 2 的检验只以平方形成各幂，指数 2 只有 2 位，阈值不变。新增类 (iii) 见证 `FiniteFields.build16_must_return`（及次数引理 `natDegree_F16`）：审查者的反例 $\mathbb F_{16}$ 的构造在 4 位、次数 4、30 个节点、270 字节与 8 个单元下必须返回其结果（模多项式的不可约性不在 Lean 中证明，所以见证只说返回构造的结果）；以四次平方形成 $x^{16}$ 在 4 位之内，而指数 16 本身有 5 位。
- 塔一步的判据（微分应改项 1）：契约的 Construction 一条与 FLD-R19 改写为对数与指数两种表项各自的 `built` 判据（见 FLD-R19），即不加新常数地加入的生成元在下层上超越的条件（Bronstein 定理 5.1.1 与 5.1.2），所以在固定常数域上的代数无关性检查就是 `built` 与 `dependent` 的判定；另写明只看超越性不能判定一步（形式层的生成元总是超越的，常数的对数在第 0 层上超越却是新常数），以及规格证明的是 `dependent` 一侧（`DifferentialTowers.log_dependent` 与 `exp_dependent`）。Lean 模块的文档没有原来那句话，不改。
- `built` 的判定（微分应改项 2）：选第一种修法。问题 4 的默认下，计划行 cas/0.5/F01/T08 的验收另要求把 $\mathbb Q(x)$ 上的 $\log x$ 与 $\exp x$ 判为 `built`，理由见 FLD-R19（第 0 层中非零元的对数导数在无穷远处趋于零，不是非零整数）。规格不证明这两步为 `built`（约 150 行的证明仍按决定表第 4 行不做）。契约的 Not specified 一条、FLD-R19 与决定表第 4 行写明后果：没有这一条款时，只答 `dependent` 或 `undecided` 的实现可以被接受，却从不报告 `built`，它的塔在第 0 层以上都不能用于判零；这须随问题 4 告知负责人。
- 差异表（需求应改项 3）：契约对应之后的 Planned domains 与契约 Domains 两行改为三个计划中的域；新增多元分式域一行（范围：相对首稿收窄）；Accounting 一行补上分式域的积与和的预检、有限扩域先约化再加减与塔层按 $K(t)$ 计；Specification correspondence 与 Clauses not covered 一行补上新增的未覆盖条目；计划一行补上 cas/0.5/V02/T04、cas/0.5/V02/T03 与状态行，以及本轮的两条验收条款；登记数目改为 3073 条。

修订后的核对（草稿区，`heavy.sh --short`，2026-10-29）：18 个规格模块以 `lake build --wfail` 增量构建（改动的 `FiniteFields` 与 `FieldExtensions` 从源码重建，没有警告）；四个新模块的 474 条登记定理都是带 `Feature: ` 文档注释的顶层定理，与登记表一致（`IntegerRings` 115、`FiniteFields` 135、`FieldExtensions` 112、`DifferentialTowers` 112），`#print axioms` 只含 `propext`、`Classical.choice` 与 `Quot.sound`（424 条用三者，35 条用 `Quot.sound` 与 `propext`，8 条只用 `propext`，1 条用 `Classical.choice` 与 `propext`，6 条不用公理）；类 (i) 见证与四项扫描在库上重跑，输出与首轮修订之后的运行逐行相同；`cargo xtask formal impact --base 245d8b0` 为 `NO_SCOPE_REDUCTION`，`cargo xtask docs check` 通过。门 `cargo xtask formal run` 仍没有在修订后的提交上重跑（已登记模块与目标没有改变），留到合并之前。

### 再次复核之后的修订

第三轮修订以新提交给出（casxi-cas `0e12952` 改规格与登记，`5c31b08` 改契约；已登记的五个模块仍逐字节不变，登记新增 6 条定理，不删不改名），处理再次复核的阻塞项、两个应改项与三种视角的细项，并记下负责人 2026-10-29 对问题 4 与 5 的回答。逐项如下，差异表、见证表与决定表已随之更新。

- 公共扩域的机器字区域（Lean 阻塞项）：按审查者给出的修法，区域只由成员陈述，不依赖实现所固定的结果。新定义 `FieldExtensions.commonElimination` 是本原元的陈述消元：次数与根的重数为次数之积，根界为成员最小多项式根的最大 Cauchy 界（`Nat.size (RealCert.coeffBound m)`）加上次数之积与成员数之和的位数，分母为各成员最小多项式公分母的位数之和；文档构造按绝对值递增尝试整数时，在把次数为 $d$ 的成员加到次数至多为 $D'$ 的元素上的一步至多有 $D' (d - 1)$ 个整数失败，这些数之和小于次数之积，所以各系数绝对值之和小于次数之积与成员数之和。`FieldExtensions.CommonWords` 为次数之积或这一消元的 `Elimination.factorization` 素数界不低于机器字界（同 `Polynomials.MvGcdWords` 的写法），`commonCheck` 以它为 `orAbove` 的区域；`CommonMeasures.build_prime` 改为只在区域之外要求机器字的素数界，`commonCheck_not_rejects`、`commonCheck_word_rejects`、`CommonImplements.must_return` 与 `CommonImplements.not_alwaysRejects` 改以区域为前提，非空性保留（区域之外总拒绝的实现不满足义务）。新增见证 `not_commonWords_sqrtTwo_sqrtThree`（陈述素数界 5416）、`not_commonWords_empty`（232）与 `commonWords_quadratic_witness`（任意十二个二次成员，次数之积 4096，陈述素数界至少 11277041704，检查可以拒绝每个结果）；两个必须返回见证改用前两者，陈述不变。审查者的复核要求都满足：十二个二次域在区域之内；`sqrtTwo_sqrtThree_must_return` 的成员在区域之外；复核时的探针 `Vacuity.lean` 不再能构造（构造子有 3 个字段），`Vacuity2.lean` 因 `build_prime` 改为以区域为前提而不再通过，改写的探针证明区域之外总拒绝的实现对每个绑定都不满足义务、素数界不是机器字的绑定在区域之外被排除，而在区域之内这样的绑定存在、总拒绝的实现满足义务；另一探针证明根界有 $2^{23}$ 位的两个二次成员（被开方数约 $2^{24}$ 位，审查者的例子）也在区域之内。契约的 Request context、Parameters of the checks 与对应表、FLD-R18 与决定表第 5 行随改。
- 最少绑定的各分量（Lean 应改项、需求细项）：两处 Lean 文档、契约、FLD-R18、见证表与计划行 cas/0.5/F01/T06 都写为各上限单独、其余取默认：19 位、次数 6、4 项、指数 2、20 个节点、164 字节、16 个分解单元与 4 个根单元；契约与计划行写明评审逐个分量对照构造所做每项检查的最低上限。
- 问题 5 与验收失败（需求应改项）：负责人于 2026-10-29 回答（决定表第 5 行）。契约的验收一句、见证一段、FLD-R18、类 (ii) 一段与计划行 cas/0.5/F01/T06 写明默认上限下拒绝 `sqrtTwo_sqrtThree_must_return` 或 `empty_must_return` 即验收失败；计划行另写明实现定下方法之后由后续版本补上数值。状态页与下一步不再写“须向负责人提问”。
- 问题 4 与深度（微分细项 1）：负责人于同日回答，`built` 的验收条款按负责人的答案只含 $\mathbb Q(x)$ 上的两步，不再加深度 2 的一步；契约的 Not specified、FLD-R19、类 (ii) 一段、决定表第 4 行与计划行 cas/0.5/F01/T08 写明这两步的深度为 1，只把它们判为 `built` 的实现通过验收，而它深度 2 及以上的塔仍不能用于判零。
- 细项：Lean 模块文档与 Measures 一节、契约 Measures 一条写明 `genericMeasures` 只用于运算只检查所形成的值的系数域，素域、有限扩域与塔层由精化绑定到自己运算的陈述估计（Lean 细项 1）；`FieldExtensions` 的模块文档列出 `FracMeasures` 的全部参数，并改正见证没有阈值的原因（Lean 细项 2）；塔层的名长由 `Tower.size` 文档、契约 Element 一条、FLD-R19 与类 (ii) 一段写明一座塔的各层都以最长的生成元名计、阈值假定一字节的名（Lean 细项 3、微分细项 3）；460 条注明为首稿（`34b7644`）的数目（Lean 细项 4、需求细项 7）；`RationalFunction` 的对照范围改为没有排除条件的操作数，结果所留条件在 `max_domain_conditions` 与 `max_nodes` 之内（需求细项 1，契约两处、FLD-R17、见证表与复核之后的修订一条）；差异一段不再写“尚待独立规格审查”（需求细项 3）；决定表第 6 行改为对特征不设机器字区域、构造在特征不小于 `provenPrimes` 时可以拒绝每个结果（需求细项 4）；计划行 cas/0.5/F01/T06 与 cas/0.5/F01/T08 注明由后续版本规定的多元分式域与塔层元素的导子（需求细项 5）；计划行 cas/0.5/V02/T04 的 $\mathbb Z$ 与 $\mathbb Q$ 改用 LaTeX（需求细项 6）；“只沿 `built` 的步一致”改为只有沿 `built` 的步才保证一致（契约 Formal levels、两处 Lean 文档与 FLD-R19，微分细项 2）；契约 Parallel paths 的塔一条写明直接路径之后把变量改名为后面的变量（`Tower.flat_incl`，微分细项 4）；塔层元素的导子在 Clauses not covered 中单列为 Derivation of tower elements，FLD-R19 的对应行随改（微分细项 5）；可选的微分细项 6 照做：登记 `DifferentialTowers.expPow_dependent`（每个正整数 $n$ 的 `dependent` 一侧）与 `FieldExtensions.CommonExtension.range_embed`、`CommonExtension.field_unique`（公共扩域的域在与嵌入相容的同构下唯一），契约删去“with $n = 1$”与“which the specification does not state”。
- 未改的：需求细项 1 所列的复核之后的修订一条只加订正的注记，不改写记录；深度 2 的 `built` 验收步（微分细项 1 的第一种修法）不加，因为负责人对问题 4 的答案只定了 $\mathbb Q(x)$ 上的两步。

修订后的核对（草稿区，`heavy.sh --short`，2026-10-29）：在确定提交 casxi-cas `5c31b08` 的分离检出上删去 Casxi 的构建产物，18 个规格模块以 `lake build --no-cache --wfail` 从源码重建（112 秒，没有警告）；四个新模块的 480 条登记定理都是带 `Feature: ` 文档注释的顶层定理，与登记表一致（`IntegerRings` 115、`FiniteFields` 135、`FieldExtensions` 117、`DifferentialTowers` 113），`#print axioms` 只含 `propext`、`Classical.choice` 与 `Quot.sound`（430 条用三者，35 条用 `Quot.sound` 与 `propext`，8 条只用 `propext`，1 条用 `Classical.choice` 与 `propext`，6 条不用公理）；上述探针以警告为错误运行，只用标准公理；六个卫生探针的表与实例列表和再次复核时相同，只有常数的个数增加；类 (i) 见证与四项扫描在库上重跑（库源码与 `245d8b0` 相同），39 个判定全部通过，输出与第二轮修订之后的运行逐行相同；`cargo xtask docs check` 通过。门 `cargo xtask formal run` 仍没有在修订后的提交上重跑（已登记模块与目标没有改变），留到合并之前。

### 第三次复核之后的修订

第四轮修订以新提交给出（casxi-cas `b18ffa3` 改规格与登记，`a0b2197` 改契约；已登记的五个模块仍逐字节不变，登记新增 6 条定理，不删不改名），处理第三次复核的三个阻塞项、Lean 应改项与两种视角的细项。上一轮修订者在额度用尽时留下 `FieldExtensions.lean` 的未提交半成品（文档构造改为域上的 GCD，另加一个为实部与虚部算术陈述的复数消元），本轮保留其文档构造，不用其复数消元（它对实部与虚部算术之陈述度量的界未经核对），改为下列做法。

- 公共扩域的机器字区域（三种视角的阻塞项）：选审查者给出的第二种修法加上实数情形的粗界。新定义 `FieldExtensions.commonSumElimination` 是实数成员时文档构造所调用的 `RealAlgebraic::multiply` 与 `RealAlgebraic::add` 各消元的陈述界：次数为次数之积，根界为本原元陈述消元的高度加一，分母位数为次数之积加一乘以其分母位数；文档说明它为何界定这两个运算的陈述消元（运算对象最小多项式的 Cauchy 界按 Vieta 公式至多为那一高度，公分母整除成员公分母之积的次数之积次幂，生成元的整数倍只乘系数）。新定义 `NonRealMember` 表示有成员的嵌入不是实数；区域 `CommonWords` 改为次数之积、`commonSumElimination` 的陈述素数界或 `NonRealMember`。新定理 `degreeProduct_pos`、`commonElimination_prime_le`（前者的素数界不超过后者）与 `not_commonWords_bounds`（区域之外两个素数界都是机器字，成员嵌入都是实数）。含非实成员的族都在区域之中，必须返回的义务只对实嵌入的成员成立；这是义务的收窄，记入 FLD-R18 与决定表第 5 行，须告知负责人。
- 文档构造：Lean 文档与契约的 Documented construction 一条改为逐个成员按绝对值递增尝试整数，以代数数算术形成和的嵌入与最小多项式，以 `NumberField::new` 构造其域，取第一个使域上 GCD 为一次的整数，像由 GCD 的根与复合给出，不比较嵌入；只提到两个分解的句子（Lean 的节文档、`commonElimination`、`CommonWords` 与 `CommonMeasures` 的文档、契约 Request context、FLD-R18 与差异表一行）都改写为文档构造实际运行的分解及其陈述度量。
- 区域见证：`commonWords_nine_quadratic_witness`（任意九个二次域在区域之中，陈述素数界至少 70904979496，审查者的九个二次域在内）、`commonWords_nonReal_witness`（含非实嵌入成员的每个族）与 `commonWords_iField_sqrtTwo`；`not_commonWords_sqrtTwo_sqrtThree` 与 `not_commonWords_empty` 另给出 `commonSumElimination` 的素数界 21544 与 376，非空性保持（`sqrtTwo_sqrtThree_must_return` 与 `empty_must_return` 的陈述不变）。库上运行见 [v4 的见证与库](#v4-的见证与库) 的三行：两个实二次域的文档构造在默认上限下返回； $\mathbb Q(\omega \sqrt[3] 2)$ 与 $\mathbb Q(\omega \sqrt[3] 3)$ 的族的成员可以构造，和在默认上限下被拒绝，提高工作量后和的最小多项式仍被拒绝；`i + sqrt2` 的和、最小多项式与域在默认上限下返回，说明区域在这里是粗的。
- 区域之外以确切数据证明素数分量（Lean 应改项、需求细项 1）：Lean 节文档、`CommonMeasures` 的文档、契约与 FLD-R18 写明，实现若运行区域界定不了其陈述度量的运算（如以嵌入的求值验证像），须由每个分解的确切数据证明其绑定的素数分量，像的求值所分解的多项式以成员生成元的共轭为根，由本原元的陈述消元界定；绑定的评审核对这一证明（契约验收一句与计划行 cas/0.5/F01/T06）；“如文档构造所试的素数”一句已删去。
- 细项：FLD-R17 第一列末句与第三列按需求细项 2 改写；计划行 cas/0.5/V02/T04 与状态行写明公共扩域构造界的数值由后续版本在 cas/0.5/F01/T06 定下方法之后规定（需求细项 3）；区域见证在类 (ii) 一段之后单独说明，`not_commonWords` 两条与 `not_commonWords_bounds` 记为两个必须返回见证的前提（需求细项 4、微分细项 2）；差异表一行的版本 3 一列改为“无（计划中的域）”，草稿的历史移入理由一列（需求细项 5）；契约 Outcomes 一条写明默认上限下的验收测试也能检出过度拒绝（需求细项 6）；“有限扩域与其他未规定的部分”一条改为问题 4 与 5 已由负责人回答（微分细项 1）；本提案没有新增公式，数学单位不增加（需求细项 7）。

修订后的核对（草稿区，`heavy.sh --short`，2026-10-31）：在确定提交 casxi-cas `a0b2197` 的分离检出上删去 Casxi 的构建产物，18 个规格模块以 `lake build --no-cache --wfail` 从源码重建（136 秒，没有警告）；四个新模块的 486 条登记定理都是带 `Feature: ` 文档注释的顶层定理，与登记表一致（`IntegerRings` 115、`FiniteFields` 135、`FieldExtensions` 123、`DifferentialTowers` 113），`#print axioms` 只含 `propext`、`Classical.choice` 与 `Quot.sound`；已登记的五个模块对 `245d8b0` 的差异为零字节，`src` 与 `xtask` 不变，登记表的目标与原有 14 个规格条目不变；空洞性探针照旧（两个构造越界的探针按预期失败，区域之外总拒绝的实现不满足义务，区域之内总拒绝满足义务），区域探针证明九个二次域、根界为 1048577 位的三个二次域与上一轮的两个二次域在区域之中，两个实二次域与空族在区域之外，区域之外成员的嵌入都是实数；卫生探针的结果表与第三轮相同，实例清单不变；库上运行见上面见证表的三行；`check-docs.py` 通过，本提案、计划与状态页的数学单位与修订前相同。

### 第四次复核之后的修订

第五轮修订以新提交给出（casxi-cas `510b9ff` 改规格与登记，`5266829` 改契约；已登记的五个模块仍逐字节不变，登记新增 3 条定理，不删不改名），处理第四次复核的六个应改项与三种视角的细项。逐项如下，差异表、见证表与决定表已随之更新。

- 非实部分与第二处偏离（需求应改项 1、微分细项）：Lean 的模块与节文档，`NonRealMember`、`CommonWords`、`commonWords_nonReal_witness` 与 `commonWords_iField_sqrtTwo` 的文档，契约的 Request context、Parameters of the checks 与 Outcomes that the specification leaves open，FLD-R18 与决定表第 5 行都把区域分为机器字部分与不是机器字界的非实部分，写明后者不论大小、单个成员在内都不要求结果，是对版本 2 决定 (a) 的第二处偏离；契约 Parameters of the checks 不再把它列在只由机器字界定的条件之中；FLD-R18 与决定表第 5 行的“唯一的例外”改为第一处例外；决定表新增问题 8（推荐的答案及其后果、另两种答案与回答不同时改动的位置），本提案开头、状态行与状态页写明它待负责人在合并之前回答。Lean 的定义与陈述不变。
- 文档构造的最少绑定（需求应改项 2、Lean 应改项 1）：在库上按契约的文档构造在一个上下文中运行 $\mathbb Q(\sqrt 2)$ 与 $\mathbb Q(\sqrt 3)$（见 [v4 的见证与库](#v4-的见证与库) 的文档构造一行）：各上限单独、其余取默认时最少为 18 位、次数 6、4 项、指数 1、29 个节点、204 字节、16 个分解单元与 9 个根单元，低一即拒绝，高一照样返回；这些同时取值时返回；以前所列的数同时取值时以 Sturm 链系数单元拒绝。Lean 的节文档与 `sqrtTwo_sqrtThree_must_return` 的文档、契约、FLD-R18、见证表与计划行 cas/0.5/F01/T06 写出这些数，并写明以前的数属于由给定数据构造并以平方与嵌入验证像的构造，不是文档构造的下限，绑定在每个分量上至少是其构造所做每一步的最低上限；决定表第 5 行注明负责人回答所引的下限按实际运行的构造取，须与问题 8 一并告知负责人。
- 域上 GCD 的陈述检查（需求应改项 3）：Lean 节文档、契约与 FLD-R18 改为 `NumberField::new` 没有陈述的度量，每次尝试在其域上的 GCD 有陈述的检查 `Polynomials.fieldGcdCheck`，其估计依赖实现为该域形成的嵌入证书的存储度量，只有绑定给出；契约 Parameters of the checks 改为只有 `NumberField::new` 没有陈述的度量，构造公共扩域的检查共用精化绑定的界。
- 较小次数上的比较（Lean 应改项 2、微分应改项、需求细项 1）：选登记定理的修法。私有引理 `fe_prime_le` 推广到次数不等的消元；新定理 `prime_le_commonElimination`（次数至多为次数之积、根界与分母至多为 `commonElimination` 的消元，陈述素数界至多为后者的）、`sumElimination_prime_le`（`AlgebraicNumbers.RealData.sumElimination` 的运算对象次数之积至多为次数之积、根界都至多为 `commonElimination` 的高度、分母位数分别至多为次数之积乘其分母位数与其分母位数时，陈述素数界至多为 `commonSumElimination` 的）与 `productElimination_prime_le`（`AlgebraicNumbers.RealData.productElimination` 的根界之和与分母位数之和都至多为 `commonElimination` 的时亦然）。Vieta 一步仍是 `commonSumElimination` 文档中的论证（另补上整数倍的生成元的分母位数至多为该生成元的）；各处文字写明规格证明这些比较，绑定素数分量的精化为其构造的运算对象证明数据的界，绑定的评审核对这一证明；`not_commonWords_bounds` 只引作两个闭式的素数界与实嵌入。草稿区的探针把三条定理用于 $\mathbb Q(\sqrt 2)$ 与 $\mathbb Q(\sqrt 3)$ 的各步：和的陈述素数界 3880、积 1096、域的确切数据 3112，都不超过 21544 与 5416；根界为 100 位而不满足前提的数据，结论不成立。
- 细项：文档构造写明自有理数域与本原元 0 开始、按 0、1、-1、2、-2……的次序尝试整数，FLD-R18 改为加入下一个成员的写法（需求细项 2）；见证表的文档构造一行改为一个上下文中的工作量，并说明第三次复核之后所记数字的测法（需求细项 3）；本提案开头与状态页下一步更新到第四次复核（需求细项 4）；Lean 文档与契约中“构造与验证”的界改为“构造”的界（Lean 细项）；指整个区域时“机器字区域”改为“区域”，只在指其机器字部分时保留。
- 未改的：微分细项的可选修法（把单个成员的族移出非实部分）须改非空性与见证，按审查者的意见只记录，并写进问题 8 的后果；区域的非实部分本身由问题 8 的回答决定，本轮不改其定义。

修订后的核对（草稿区，`heavy.sh --short`，2026-11-01）：在确定提交 casxi-cas `5266829` 的 `git archive` 副本上（`verification`、`docs`、`src` 与 `xtask` 与该提交逐文件相同）删去 Casxi 的构建产物，18 个规格模块以 `lake build --no-cache --wfail` 从源码重建（114 秒，没有警告）；四个新模块的 489 条登记定理都是带 `Feature: ` 文档注释的顶层定理，与登记表一致（`IntegerRings` 115、`FiniteFields` 135、`FieldExtensions` 126、`DifferentialTowers` 113），`#print axioms` 只含 `propext`、`Classical.choice` 与 `Quot.sound`；已登记的五个模块对 `245d8b0` 的差异为零字节，`IntegerRings`、`FiniteFields` 与 `DifferentialTowers` 对 `a0b2197` 的差异为零字节，`src`、`xtask`、`Cargo.toml` 与 `Cargo.lock` 不变，登记表的目标与原有 14 个规格条目不变，没有重复；空洞性探针照旧（两个构造越界的探针以与上一轮相同的错误失败，区域之外总拒绝的实现不满足义务，区域之内总拒绝满足义务），区域探针照旧通过；比较探针（三条新定理用于 $\mathbb Q(\sqrt 2)$ 与 $\mathbb Q(\sqrt 3)$ 的各步，及不满足前提的反例）以警告为错误通过，只含标准公理；卫生探针的结果表与上一轮相同，实例清单不变（`FieldExtensions` 668 个常量、7 个实例）；`cargo xtask docs check` 通过；库上运行见见证表的文档构造一行（`src` 与 `245d8b0` 相同）；`check-docs.py` 通过，本提案、计划与状态页的数学单位与修订前相同。

### 第五次复核之后的修订

第六轮修订以新提交给出（casxi-cas `c5efcbb` 改 `FieldExtensions` 的文档注释，`af3abda` 改契约；Lean 的定义与陈述不变，登记不变，已登记的五个模块与 `IntegerRings`、`FiniteFields`、`DifferentialTowers` 都逐字节不变），处理第五次复核的三个应改项与三种视角的全部细项，并记录负责人 2026-10-31 的回答。逐项如下，差异表、见证表与决定表已随之更新。

- 没有陈述度量的步骤（需求应改项 1）：Lean 的节文档与 `CommonMeasures` 的文档、契约的 Request context 改为：代数数算术的陈述度量读取规格只以存储度量的证书，每次尝试在其域上的 GCD 有陈述的检查 `Polynomials.fieldGcdCheck`，而 `NumberField::new`、`ComplexAlgebraic::from_real` 与形成该 GCD 的另一运算对象并复合先前各像的、域上多项式的共享乘积、求幂与求值都没有陈述的度量；契约 Parameters of the checks 改为：库在请求上下文下陈述的运算中所做的每个检查都有陈述的度量，构造公共扩域所做的检查除外，它们共用一个由精化绑定的界，其中上列各步没有陈述的度量，其余检查的陈述度量读取只有绑定才界定的证书；FLD-R18、差异表与本提案契约对应的“检查的参数”一条随之改写。
- 有限扩域的素性区域（需求应改项 2）：按审查者所说的自然读法，归入计算的陈述界：特征不小于整数函数的素性检验能证明素性的界时构造可以拒绝每个结果，这是只由操作数陈述的、文档计算的固定界，与机器字界同类，不是对版本 2 决定 (a) 的偏离，所以非实部分仍是第二处偏离。契约 Parameters of the checks 把它列在只由机器字界定的条件之后（`FiniteFields.FiniteExtension.provenPrimes` 与 `FiniteFields.FiniteExtension.PrimalityRegion`），并改为：构造公共扩域的界与非实部分是检查不因陈述度量超过上限、也不因计算的陈述界（机器字界或这一素性界）不成立而报告 `ResourceLimit` 的两处；FLD-R16、决定表第 6 行与契约对应的“检查的参数”一条写明这一归类。`FiniteFields` 不改。
- 契约对应的“检查的参数”一条（需求应改项 3）：按契约改写，不加公式：构造公共扩域的检查共用精化绑定的界（第一处例外，问题 5）；区域的机器字部分与只由机器字界定的条件并列；有限扩域的素性区域是同类的陈述界；含嵌入不是实数的成员的族是第二处偏离（问题 8）。
- 细项：FLD-R18 的 Lean 列、契约对应的 FLD-R18 行与计划行 cas/0.5/F01/T06 以“区域 `CommonWords`”称整个区域，只在指其机器字部分时说机器字，Lean 列补上 `prime_le_commonElimination`、`sumElimination_prime_le` 与 `productElimination_prime_le`（需求细项 1、Lean 细项 2）；本提案开头、决定表引言与计划行的“唯一的例外”改为当时唯一的、即第一处例外，决定表第 5 行注明所引是回答的原意（需求细项 2）；单个非实成员改为其公共扩域就是它自己，实现可以不做算术就返回，而文档构造照样做尝试，修订的探针在一个上下文中、默认上限下返回只有 $\mathbb Q(i)$ 的族的公共扩域与 $\mathbb Q(i)$、 $\mathbb Q(\sqrt 2)$ 的公共扩域，只有 $\mathbb Q(\omega \sqrt[3] 2)$ 时以工作量拒绝、提高工作量后返回，见见证表新增的一行（需求细项 3、微分细项 1；Lean 的节文档与 `NonRealMember`、`CommonWords`、`commonWords_iField_sqrtTwo` 的文档，契约 Request context，FLD-R18 与问题 8 的后果）；计划行 cas/0.5/F01/T06 与 FLD-R18 的评审条款补上按文档构造时另核对精化为运算对象数据（Vieta 界）给出的证明（需求细项 4）；`CommonWords` 的文档对各域最小多项式的确切数据同时引 `prime_le_commonElimination` 与 `commonElimination_prime_le`（Lean 细项 1）；见证表的工作量写明是修订的探针的数字（不在第一次尝试之前构造 $\mathbb Q$，以 `FieldPolynomial::evaluate` 复合先前的像），依实现而异，第五次复核中另两个实现在默认上限下为 20192 与 20445，最少上限相同；第三次复核之后所记的数字改称不是在一个上下文中运行文档构造的工作量（Lean 细项 3、微分细项 2）。上一节“细项”中见证表一条所说的文档构造的工作量，应读作修订的探针的工作量。
- 负责人的回答（2026-10-31）：问题 8 采用 (a)，`NonRealMember` 是对版本 2 决定 (a) 的第二处记明的偏离，后续版本再补度量；问题 5 补偿中 cas/0.5/F01/T06 绑定的下限改为文档构造在库上实测的各分量（18 位、次数 6、4 项、指数 1、29 个节点、204 字节、16 个分解单元与 9 个根单元，各自单独），补偿的其余部分不变；问题 6 与 7 的默认经确认。本提案开头、状态行、FLD-R16、FLD-R18、差异表、决定表引言与第 5–8 行、计划行 cas/0.5/F01/T06 与 cas/0.5/F01/T07 以及状态页随之更新，问题 8 不再标为待回答；Lean 与契约不因回答而改（决定表第 8 行：(a) 不改）。

修订后的核对（草稿区，`heavy.sh --short`，2026-11-01）：在 casxi-cas 的 `git archive` 副本上（`verification`、`src` 与 `xtask` 与确定提交 `af3abda` 逐文件相同；契约其后又改一句措辞，在工作树上重跑 `cargo xtask docs check` 通过）删去 Casxi 的构建产物，18 个规格模块以 `lake build --no-cache --wfail` 从源码重建（212 秒，没有警告）；四个新模块的 489 条登记定理都是带 `Feature: ` 文档注释的顶层定理，与登记表一致（`IntegerRings` 115、`FiniteFields` 135、`FieldExtensions` 126、`DifferentialTowers` 113），`#print axioms` 只含 `propext`、`Classical.choice` 与 `Quot.sound`；`FieldExtensions` 去掉注释之后与 `5266829` 逐字相同，登记表不变，已登记的五个模块对 `245d8b0`、`IntegerRings`、`FiniteFields` 与 `DifferentialTowers` 对 `a0b2197` 的差异为零字节，`src`、`xtask`、`Cargo.toml` 与 `Cargo.lock` 不变；空洞性、区域与比较探针的输出与上一轮相同（两个构造越界的探针以相同的错误失败，其余通过，只含标准公理），卫生探针的结果表与实例清单也相同（`FieldExtensions` 668 个常量、7 个实例）；库上运行（`src` 与 `245d8b0` 相同）见见证表的文档构造两行；`check-docs.py` 通过，本提案、计划与状态页的数学单位与修订前相同（1985、51 与 22）。

### 第六次复核之后的修订

第七轮修订以新提交给出（casxi-cas `07d5aa3` 改 `FieldExtensions` 与 `FiniteFields` 的文档注释，`d8cebf8` 改契约；Lean 的定义与陈述不变，登记不变），处理第六次复核两种视角的全部细项，并按负责人 2026-10-31 对问题 6 的澄清改正记录。逐项如下，差异表、见证表与决定表已随之更新。

- 没有陈述度量的步骤（需求细项 1、Lean 细项 2）：Lean 的节文档、契约的 Request context 与 Parameters of the checks 改为：尝试的域上多项式的算术，即形成该 GCD 的另一运算对象的常数、和、差、积与幂，以及复合先前各像的求值，都没有陈述的度量；`CommonMeasures` 的文档改称该 GCD 的另一运算对象；契约的未覆盖条款在没有请求上下文陈述的运算中补上数域上多项式的常数、和与差。FLD-R18、契约对应的“检查的参数”一条与差异表随之改写。
- 后续版本补上的度量（需求细项 2）：计划行 cas/0.5/V02/T04 与状态页把含嵌入不是实数的成员的公共扩域的度量（负责人 2026-10-31，问题 8）列入后续版本的各项，计划行 cas/0.5/F01/T06 在第二处偏离之后注明其度量由后续版本补上；决定表第 8 行 (a) 改为后续版本补上，并注明提问时写作“可以”；差异表计划一行改为当前所列的各项。
- 问题 6 的记录（需求细项 3、Lean 细项 1）：负责人 2026-10-31 澄清，对每个素数陈述、特征上不设区域，指的是特征上没有机器字区域；`FiniteFields` 中特征不小于 `provenPrimes` 的素性区域保留，归为陈述的计算界（与机器字界同类），不是对版本 2 决定 (a) 的例外，记录按此措辞改正。决定表第 6 行的状态改为负责人的回答与澄清，FLD-R16、契约对应的“检查的参数”一条、本提案开头、状态行与决定表引言把这一归类记为负责人的确认。`FiniteFields` 的模块文档与 `CharRegion` 的文档改为特征上没有机器字区域，模块文档、`CharRegion` 与 `PrimalityRegion` 的文档写明素性区域是计算的陈述界，契约 Extension fields of prime fields 的 Parent 一条同此；`FiniteFields` 的代码不变。
- 措辞（需求细项 4）：FLD-R18、决定表第 8 行、见证表一行与上一节细项一条改为返回只有 $\mathbb Q(i)$ 的族的公共扩域（以及 $\mathbb Q(i)$、 $\mathbb Q(\sqrt 2)$ 的公共扩域）；差异表一行的标签改为公共扩域的区域，注明第四次复核之后分为机器字部分与非实部分。

变基（2026-11-01）：casxi-cas 的 `verify/field-spec-v4` 由 `245d8b0` 变基到合并列车的顶端 `12b279a`（`feat/impact-scope`，基于 `main@9ad8a6c`，列车将以这一历史的合并提交合并），旧的顶端保留为本地分支 `verify/field-spec-v4-af3abda`。20 个提交依次为 `208b8d4` → `cefb455`、`b0f4ed1` → `e084c63`、`6317ace` → `7354695`、`fb7bcc9` → `852c043`、`feb7aeb` → `b919a20`、`5882550` → `a73b800`、`0110297` → `80ddf52`、`34b7644` → `3d3ba19`、`b6c56eb` → `7134573`、`541b879` → `738d3b8`、`1db99d4` → `794004b`、`2e9cf1c` → `9a3b4d0`、`0e12952` → `2223b48`、`5c31b08` → `437519c`、`b18ffa3` → `4d937f0`、`a0b2197` → `07c79d2`、`510b9ff` → `ea081c4`、`5266829` → `240264f`、`c5efcbb` → `b31846f`、`af3abda` → `71d4670`。`git range-diff` 显示其中 12 个逐字相同，改契约的 8 个只在差异的上下文上不同。唯一的文本冲突在第一个提交（`208b8d4`），契约 Accounting 的 Size limits 一条的末句（素域除法的机器字区域）：合并列车在其后新增的半句（线 1 的 `29ae6c5`：库在这一区域先于任何计费报告 `ResourceLimit`）与本线在其后新增的 Specified domains 一条都保留。`verification/targets.json` 自动合并，每个改它的提交都与 `merge_targets.py` 按条目合并的结果逐字节相同（规范的 ASCII 形式）：上游只改 `context-budget`、`univariate-arithmetic` 与 `binary64-eft` 三个目标和 `Casxi.Spec.Rewriting` 一个规格条目（前两个由合并列车改动，后两个来自 `main@9ad8a6c`），本线只新增四个规格条目。`cargo xtask docs index` 重新生成的 `docs/features/README.md` 没有变化。已登记的五个模块对 `12b279a` 逐字节不变（其间只有合并列车的 `29ae6c5` 改了 `Polynomials` 的两段文档注释），四个新模块与 `af3abda` 相同。本提案所在的 casxi-build 分支由 `6954105` 变基到 `main@20591cf`，旧的顶端保留为本地分支 `docs/field-spec-v4-e452a52`，8 个提交依次为 `a6990db` → `bf2ca43`、`15fad27` → `3960d2b`、`8c4ce52` → `603b037`、`394d168` → `98796c9`、`a46bfa8` → `3892471`、`7c3e11b` → `0c80ad5`、`451aa94` → `7421268`、`e452a52` → `76c353f`；本提案与计划自动合并，状态页的冲突按两侧的当前事实解决：主线的各行保留，本线的 cas/0.5/V02/T04 状态行与下一步中 cas/0.5/F01/T06 一条取本线的文字，主线下一步中线 4 的一条在本轮改为当前的状态。本提案此前所引的提交号都是变基之前的。

修订后的核对（草稿区，`heavy.sh --short`，2026-11-01）：在 casxi-cas 顶端 `d8cebf8` 的 `git archive` 副本上（`verification`、`docs`、`src` 与 `xtask` 与该提交逐文件相同）删去 Casxi 的构建产物，18 个规格模块以 `lake build --no-cache --wfail` 从源码重建（152 秒，没有警告）；四个新模块的 489 条登记定理都是带 `Feature: ` 文档注释的顶层定理，与登记表一致（`IntegerRings` 115、`FiniteFields` 135、`FieldExtensions` 126、`DifferentialTowers` 113），`#print axioms` 只含 `propext`、`Classical.choice` 与 `Quot.sound`；审计、比较、空洞性、区域与卫生探针的输出除路径与耗时外都与第六轮修订相同（两个构造越界的探针以相同的错误失败，其余通过），卫生探针的结果表逐字节相同。`FieldExtensions` 与 `FiniteFields` 去掉注释之后与 `af3abda` 逐字相同，`IntegerRings` 与 `DifferentialTowers` 逐字节相同。在 casxi-cas 的工作树上，`cargo fmt --check` 与 `cargo xtask docs check` 通过；`cargo xtask formal check` 为 METADATA_ONLY（18 个规格，已证明、遗留与没有证明的新函数为 328、2400 与 683 个，与合并列车的顶端相同，本线不改 `src`）；`cargo xtask formal impact --base 12b279a` 为 NO_SCOPE_REDUCTION，只报四个新规格模块的证明源码改动须语义审查，即本线新增的四个规格条目。没有运行 `cargo xtask formal run` 与完整检查。`check-docs.py` 通过；本轮修订不改本提案、计划与状态页的数学单位（1985、54 与 27，计划与状态页在变基时随主线由 51、22 变为 54、27）。

### 第二列车

本节写于 2026-11-01（America/Los_Angeles），在第二列车的完整检查之前；顶端、检查与合并的结果在同日 casxi-cas 合并之后补填。

负责人 2026-11-01 的决定 19：合并列车（线 1、线 2 与线 5）合并之后，本线（版本 4，cas/0.5/V02/T04）与线 3（目标 `multivariate-division`，cas/0.5/V02/T01）叠成第二列车，本线在下、线 3 在上，从顶端开一个 PR、跑一次完整检查，代替原定的两次分别合并；两条线在本仓库的记录各自写明（见 [第七批记录](../../progress/history/cas/2026-10-27-wave-seven.md#2026-11-01-的决定)）。本线的记录是本提案，线 3 的记录在第七批记录的 [第二列车](../../progress/history/cas/2026-10-27-wave-seven.md#第二列车线-4-与线-3) 一节。

- casxi-cas：合并列车经 [PR #67](https://github.com/erthoaers/casxi-cas/pull/67) 合并为 `c80f526`，父提交为 `9ad8a6c` 与 `12b279a`，树与 `12b279a` 的树相同。本线的 22 个提交已在 `12b279a` 之上（见上一节），`12b279a` 是 `c80f526` 的祖先，所以不再变基，上一节所引的变基之后的提交号（`cefb455` 至 `71d4670`，以及 `07d5aa3` 与 `d8cebf8`）都不变。叠放时在 `d8cebf8` 之上加一个提交 `baf7689`，只改两段文档注释，处理第七轮修订之后独立核验的两个细项：`FieldExtensions` 中构造公共扩域的一节把 $\theta$ 的极小多项式在生成元减 $c x$ 处的值写成该 GCD 另一运算对象的同位语，放在括号中，不再读作所列的第三步；`FiniteFields.CharRegion` 的文档把与固定界 `FiniteExtension.provenPrimes` 对照的“它陈述的界”改为点名 `FiniteExtension.testBound`。Lean 的定义与陈述不变，登记不变。线 3 的 7 个提交由 `12b279a` 移到 `baf7689` 之上，顶端为 `954a343`（叠放之前的顶端 `dbef6db` 保留为本地分支 `verify/multivariate-division-dbef6db`，各提交的对应见第七批记录的 [第二列车的分支与提交](../../progress/history/cas/2026-10-27-wave-seven.md#第二列车的分支与提交)）；叠放的独立核验没有发现问题。
- 合并：线 3 的顶端 `954a343` 的完整检查（`heavy.sh --front cargo xtask check --slow`，2026-11-01T17:04:36Z 至 2026-11-02T00:30:39Z；检查摘要 `artifacts/validation/20261101T170436Z/summary.json`，门运行 `artifacts/formal/runs/20261101T171209Z`，收据 SHA-256 `72c0c130a90110428bb4c348d3610d95c1ad62773acdd445f0ee0604e9884204`）通过：门为 REQUIRED_TARGETS_VERIFIED，18 个规格模块（含本版本的四个）以 `lake build --no-cache --wfail` 构建，3100 条登记定理的公理审计只含标准公理；门运行重证全部 14 个目标，其中包括本线此前以单目标门复核的 `prime-field` 与 `monomial-orders`，351 个变异全部被拒绝。之后从这一顶端开出的 casxi-cas [PR #68](https://github.com/erthoaers/casxi-cas/pull/68) 合并，合并提交 `9e4f430`（父提交为 `c80f526` 与 `954a343`，树与 `954a343` 的相同）；检查的细节见第七批记录的 [第二列车的合并](../../progress/history/cas/2026-10-27-wave-seven.md#第二列车的合并)。
- casxi-build：本提案所在的分支 `docs/field-spec-v4` 由 `main@20591cf` 变基到 `main@218b56d`（合并列车的记录，本仓库 PR #133），旧的顶端保留为本地分支 `docs/field-spec-v4-4eaea4b`；9 个提交依次为 `bf2ca43` → `ed80504`、`3960d2b` → `72e7bd0`、`603b037` → `6dd1072`、`98796c9` → `16e6895`、`3892471` → `b200319`、`0c80ad5` → `7c50890`、`7421268` → `1033219`、`76c353f` → `df7da64`、`4eaea4b` → `60e5745`。冲突都在合并列车的记录也改过的位置，与上一次变基时的预计相同，按两侧的当前事实解决：
  - 本提案的状态行（第 2 至 9 个提交）：合并列车的记录在长度守卫与 `PrimeDivRemImplements` 的精化一句之后加上随合并列车经 PR #67 合并的一句，本线改写这一行；取本线的文字，在同一位置加上那一句。
  - 状态页（第 3 至 9 个提交）：合并列车的记录改写了 cas/0.5/V02/T02 一行与“下一步”第 1 项的各条，本线在 V02/T02 一行之后加 cas/0.5/V02/T04 一行、改写 cas/0.5/F01/T06 一条，最后一个提交另改写线 4 一条；取主线的页面，加上本线的 V02/T04 一行；cas/0.5/F01/T06 一条取本线的文字，开头保留主线的“在线 6 合并之前不开工”；线 4 一条保留主线的文字（指向第七批记录的其余决定），接上本线的复核与变基状态。
  - 计划自动合并。脚本核对每个提交的增删行与变基之前相同，只差上述两处合并。
- casxi-build 的再次变基（合并之后补填时，2026-11-01）：本分支由 `main@218b56d` 变基到 `main@0eebf67`（其间是 F04–F06 会话的本仓库 PR #134 至 PR #141），旧的顶端保留为本地分支 `docs/field-spec-v4-f38cb28`；12 个提交依次为 `ed80504` → `8cccd33`、`72e7bd0` → `ff8cbcf`、`6dd1072` → `b32e6aa`、`16e6895` → `6fc9c77`、`b200319` → `58e40ae`、`7c50890` → `cc60c08`、`1033219` → `6f82631`、`df7da64` → `cc18bdc`、`60e5745` → `e001e04`、`1443fe5` → `d41f14f`、`7e6ca1d` → `f88234a`、`f38cb28` → `0533b90`。唯一的冲突在 [CAS 当前状态](../../progress/archive/cas.md) 的 0.5 阶段一格（第 10 与第 11 个提交）：主线改写 cas/0.5/F04–F06 的一句，本线改写形式化验证的一句，两边都保留；本提案、计划、状态页与第七批记录自动合并，脚本核对每个提交的增删行与变基之前相同，只差这一格。本提案此前所引的本仓库提交号都是这次变基之前的。
- 改正（第七轮修订之后独立核验的细项）：上一节变基一段与 [版本 4 的差异](#版本-4-的差异) 原把 `Polynomials` 两段文档注释的改动、契约 Size limits 一条末尾新增的半句，以及 `context-budget` 与 `univariate-arithmetic` 两个目标的改动记为主线的；它们都来自合并列车（线 1，文档注释与契约的半句在 `29ae6c5`），随列车经 PR #67 进入主线，本轮改正这几处的归属；`binary64-eft` 与 `Casxi.Spec.Rewriting` 的改动来自 `main@9ad8a6c`，原文不变。
- 状态页：cas/0.5/V02/T04 一行与“下一步”中线 4 与 cas/0.5/F01/T06–T08 两条写明第二列车及其合并（核验的另一细项）；版本 4 合并之后，cas/0.5/F01/T06–T08 仍按负责人 2026-10-29 的决定 5 在线 6 合并之前不开工。[CAS 当前状态](../../progress/archive/cas.md) 的 0.5 阶段一格写明 CAS-FIELD-001 已到版本 4。写出本节的提交不改本提案、计划与状态页的数学单位（1985、54 与 31；状态页在变基时随主线由 27 变为 31），本提案的单位由下一条的修订改变。
- 记录的审查（2026-11-01，事实视角与规则视角都接受；规则视角有 2 个应修项，按其修订）：
  - 记号（规则视角应修项 1）：版本 4 新写的文字在 FLD-R18、见证表、版本 4 的审查各节与决定表第 8 行把几个数域、本原三次单位根与有理数域写成普通文本，共 52 处；见证表中文档构造的两行把本原元的和、GCD 的另一运算对象与所试的整数写成代码格式，另两行把二次域写成代码格式，共 10 处。本轮都改为 LaTeX，并在 FLD-R18 中注明单位根。这样多出 66 个公式，本提案会超过 GitHub 每份文档 2000 的公式预算，所以同时去掉全文 `\sqrt` 与 `\mathbb` 单字符参数的花括号，共 144 处，如 `\sqrt{2}` 写作 `\sqrt 2`、`\mathbb{Q}` 写作 `\mathbb Q`：TeX 读到的是同一个记号，渲染不变，文档中原已有 186 处这样写。本提案由 1985 个单位（1617 个公式）变为 1907 个（1683 个），没有改其他文字；去掉花括号的 45 行包括 FLD-R01–R13 中的九行与版本 1–3 的各节。
  - 验证结果（规则视角应修项 2）：状态页 cas/0.5/V02/T04 一行由 IN PROGRESS / NOT RUN 改为 IN PROGRESS / QUALIFIED，列出通过的部分（四个模块以警告为错误构建并通过公理审计，类 (i) 见证在库上按陈述上限运行，第六次复核接受）与未覆盖项（类 (ii) 与 (iii) 的见证、义务的精化与留给后续版本的各项）。
  - 其余细项的处理见第七批记录的 [第二列车记录的检查](../../progress/history/cas/2026-10-27-wave-seven.md#第二列车记录的检查)。
- 合并之后补填（2026-11-01）：占位按合并的结果补填（顶端 `baf7689` 与 `954a343`、[PR #68](https://github.com/erthoaers/casxi-cas/pull/68)、`9e4f430`、检查摘要、门运行与收据），本提案开头、提案工作状态与本节写明第二列车已合并。第二轮记录审查（事实视角与规则视角都接受）的应修项是上面 casxi-cas 一条把本原元与所减的项写成代码格式，已改为 LaTeX；细项中 [版本 4 的差异](#版本-4-的差异) 的 FLD-R01–R13 一句写明源码只去掉了花括号，依赖、变更和证明方案的任务划分（迁移后见 [证明目标映射](#证明目标映射)）补上 `multivariate-division` 与负责人 2026-10-28 的决定 1。本提案现为 1909 个单位，离 GitHub 每份文档 2000 的公式预算还剩 91 个；正文去掉花括号的写法与记号表（casxi-cas `docs/conventions/documentation.md`）不同，线 6 把本提案缩为记录时应恢复记号表的写法，或保持在预算之内。
- 核对：`check-docs.py` 在本节的提交、其后线 3 的记录提交、按记录审查修订的提交与合并之后补填的提交上都通过；Python 主机测试与其余检查见第七批记录的 [第二列车记录的检查](../../progress/history/cas/2026-10-27-wave-seven.md#第二列车记录的检查)。

### 版本 4 的决定

七个问题于 2026-10-28 列出，问题 8 于第四次复核之后（2026-10-31）列出。问题 1–3 由负责人于 2026-10-28 回答，都采用默认；问题 4 与 5 的内容在审查之后有改变，于再次复核之后连同各行所列的后果向负责人提问，负责人于 2026-10-29 回答，都采用推荐的答案（问题 5 接受当时唯一的例外，即第一处例外，并加补偿）；问题 6 与 7 按默认编写，第五次复核之后向负责人确认，负责人于 2026-10-31 确认默认，并于同日澄清问题 6 的回答（第 6 行）；问题 8（公共扩域中嵌入不是实数的成员）是对版本 2 决定 (a) 的第二处偏离，第五次复核之后连同其后果向负责人提问，同时告知问题 5 的回答所引的下限属于以嵌入验证像的构造，负责人于 2026-10-31 回答：采用推荐的答案 (a)，并把下限改为文档构造在库上的实测值（第 5 行）。每项选择的定义只落在一处，但已登记的定理按所选的答案陈述：下表末列另列出回答不同时须重述的已登记定理。版本 4 合并之后再改答案，是这些登记名称的语义改变，须单独审查。

| 问题 | 采用的答案 | 状态 | 回答不同时改动的位置 |
| --- | --- | --- | --- |
| 1. 版本划分 | 一个版本 4 包含四个模块与 FLD-R14–R20，在同一确定提交上评审，计划不变；预定的切分规则：复核之后仍有阻塞项的模块可以移到版本 5，其余作为版本 4 合并，届时哪些 cas/0.5/F01 任务可以开始须告知负责人 | 负责人 2026-10-28 回答：采用默认，计划行不改 | 四个模块互不导入，切分不改设计；改本节与 [0.5 阶段计划](../../plans/archive/cas-0.5.md) 中受影响任务的依赖标注；不须重述已登记的定理 |
| 2. 剩余类环中零的逆、以零为除数与零的负幂（模数大于 1） | `DivisionByZero`，在计费与输入复核之后判出；非零的非单位为 `nonUnit d`， $1 \lt d \lt n$；整数函数 `modular_power` 照旧报告 `OutsideDomain` | 负责人 2026-10-28 回答：采用默认；计划中的规则由“没有逆元的元素”改为“没有逆元的非零元素” | `IntegerRings.residueZeroInverse` 一处定义；契约 Residue rings 的 Inverse, division and negative powers 一条与 casxi-cas README 的 Interface outcomes 一条；FLD-R15；须重述 `IntegerRings.residueInverseOp_eq_nonUnit_iff`、`residueInverseOp_zero`、`residueInverseOp_eq_error_iff`、`residueInverseOp_witness`、`residueDivOp_eq_error_iff`、`residuePowOp_eq_error_iff`、`residueDivPow_witness`、`residues_agree_primeField`、`residueInverse_zero_witness` 与 `residueDiv_must_return` |
| 3. 未实现的域的见证 | 三类，逐个见证记录：(i) 有库的对应函数，现在按陈述上限运行，需求视角的审查者重跑；(ii) 没有对应函数而有 0.5 的实现任务，由该任务（cas/0.5/F01/T06–T08）在陈述上限下作为验收测试运行，在那里被拒绝是实现缺陷，除非负责人批准按范围变更审查的规格修订；(iii) 没有 0.5 的任务，留到目标范围 F 域的 F1 与 F2；计划中 cas/0.5/F01/T06–T08 加上“在陈述上限下运行本域每个登记的必须返回见证” | 负责人 2026-10-28 回答：采用默认，计划行 cas/0.5/F01/T06–T08 加上验收条款 | FLD-R14–R20 的运行验证列；契约 Specification correspondence 的 Witnesses and the library 一段；计划行 cas/0.5/F01/T06–T08；不须重述已登记的定理 |
| 4. 塔的构造检查 | 只要求可靠：`undecided` 处处容许，处处答 `undecided` 的实现满足契约；`built` 只在第 0 层（ $\mathbb Q(x)$ 在 $\mathbb Q$ 上，不是表项）得到证明，`dependent` 由三个表项步证明；不要求 $\mathbb Q(x)$ 以上的 `built` 见证（如 $\log x$，约 150 行）；作为补偿，cas/0.5/F01/T08 的验收要求实现把所列三步判为 `dependent` 并带可靠的常数，复核之后另要求把 $\mathbb Q(x)$ 上的 $\log x$ 与 $\exp x$ 判为 `built`（规格不证明）。已告知负责人的后果：只答 `dependent` 或 `undecided` 的实现满足契约，没有 `built` 的验收条款时它可以被接受，却从不报告 `built`，它的塔在第 0 层以上都不能用于判零（契约 Formal levels：用于判零的塔须全部为 `built`）；`built` 的验收条款只有深度 1 的两步，只把它们判为 `built` 的实现通过验收，它深度 2 及以上的塔仍不能用于判零 | 负责人 2026-10-29 回答：规格只要求构造检查可靠，总允许 `undecided`；cas/0.5/F01/T08 验收时必须把上述两步判为 `built`（验收测试，不在规格中证明） | `DifferentialTowers.StepOutcome.Sound` 与 `StepContract`；契约 Differential field towers 的 Construction 与 Not specified 两条；计划行 cas/0.5/F01/T08；要求判定时须重述 `DifferentialTowers.stepImplements_undecided`、`undecidedResult_contract` 与 `logTwo_must_return` |
| 5. 公共扩域的结果 | 在任何状态与上限之前固定的任一有效公共扩域（`AlgebraicNumbers.ImplementsContract` 的形式，检查依赖所固定的结果），必须返回见证以结果及其构造界的度量为条件，构造界由精化绑定；本原元构造作为文档算法记载，不是义务；不写 $\mathbb Q(\sqrt 2 + \sqrt 3)$ 的显式 Lean 例子，以抽象见证加库上运行其数据代替。首轮审查之后有实质改变：构造与验证结果的检查（分解、像的嵌入比较与消元）没有闭式，由精化绑定（`CommonMeasures.build`；再次复核之后，素数界在只由成员陈述的机器字区域 `CommonWords` 之外须为机器字；第三次复核之后，区域以文档构造实数算术各消元的陈述界给出；含嵌入不是实数的成员的族也在区域之中，那是另一处偏离，见第 8 行），这是对版本 2 的决定 (a)（为库检查的每个中间量陈述度量）的第一处例外；所以必须返回见证没有数值阈值，规格不要求默认上限下返回 $\mathbb Q(\sqrt 2)$ 与 $\mathbb Q(\sqrt 3)$ 的公共扩域，也检不出绑定过大而过度拒绝的实现；作为补偿，cas/0.5/F01/T06 须声明它的绑定，验收之前经评审，验收测试在这一绑定与默认上限下运行 | 负责人 2026-10-29 回答（当时只有这一处例外，以下是回答的原意）：接受构造界由精化绑定这一对版本 2 决定 (a) 的唯一例外，并加补偿：cas/0.5/F01/T06 声明其绑定（下限按再次复核给出的各分量：至少 19 位、次数 6、4 项、指数 2、20 个节点、164 字节、16 个分解单元与 4 个根单元，各自单独、其余为默认），验收之前经评审；必须返回见证在这一绑定与默认上限下都运行，默认上限下拒绝即验收失败；实现定下方法之后，在后续版本补上数值。第四次复核之后：回答所引的下限是由给定数据以 `NumberField::new` 构造并以平方与嵌入验证像的数字，文档构造（以域上的 GCD 给出像，不比较嵌入）各上限单独、其余为默认时须 18 位、次数 6、4 项、指数 1、29 个节点、204 字节、16 个分解单元与 9 个根单元，这些同时取值时也返回；负责人 2026-10-31 回答（与问题 8 一并）：补偿中 cas/0.5/F01/T06 绑定的下限改用文档构造在库上实测的值，至少 18 位、次数 6、4 项、指数 1、29 个节点、204 字节、16 个分解单元与 9 个根单元，各自单独、其余为默认；补偿的其余部分不变；旧值（19 位、次数 6、4 项、指数 2、20 个节点、164 字节、16 个分解单元与 4 个根单元）属于以嵌入验证像的构造；计划行 cas/0.5/F01/T06 随改 | `FieldExtensions.CommonContract`、`CommonImplements` 与 `CommonMeasures`；固定文档构造时可以给构造界写闭式而不再由精化绑定；契约 Common extension fields 的 Request context 与 Documented construction 两条；固定文档构造时须重述 `commonImplements_satisfiable`、`CommonImplements.must_return`、`sqrtTwo_sqrtThree_must_return` 与 `empty_must_return` |
| 6. 有限扩域的特征 | 每个素数，对特征不设机器字区域；构造在特征不小于 `provenPrimes`（整数函数证明素性的界）时可以拒绝每个结果（素性检验的区域），所以复用整数函数的实现可以满足义务；以后若先实现机器字特征，以特征不小于 $2^{32}$ 的区域容许拒绝，不缩小定义域；素性检验的区域是只由特征陈述的、文档计算的固定界，与机器字界同类，归入计算的陈述界，不是对版本 2 决定 (a) 的偏离（第五次复核之后写明，负责人 2026-10-31 澄清时确认） | 默认；负责人 2026-10-31 确认，回答为有限扩域对每个素数特征陈述、特征上不设区域；同日澄清：这指特征上没有机器字区域（`FiniteFields.CharRegion`），特征不小于 `provenPrimes` 的素性区域保留，归为计算的陈述界（与机器字界同类），不是对版本 2 决定 (a) 的例外，记录按此措辞改正（第六次复核之后） | `FiniteFields.CharRegion` 一处定义；契约 Extension fields of prime fields 的 Parent 一条；设机器字区域时须重述 `not_charRegion` 与不带区域前提的 `inverseCheck_not_rejects`、`powCheck_not_rejects`、`taggedCheck_not_rejects`、`buildCheck_not_rejects`、`inclusionCheck_not_rejects`、`isoCheck_not_rejects`、`isoMapCheck_not_rejects` |
| 7. 整数矩阵 | 只规定环层与逐项映射和行列式的交换；最小整数矩阵类型的运算在 cas/0.5/F01/T07 确定运算表之后、实现评审之前由 cas/0.5/V02/T04 以后续版本规定 | 默认；负责人 2026-10-31 确认 | `IntegerRings.det_map`；契约 Planned domains 的 Integer matrices 一行；本提案契约对应之后的 Planned domains 一条（迁移后为 casxi-cas `docs/domains/cross-cutting/coefficient-fields/requirements.md` 的 Scope）；计划行 cas/0.5/F01/T07；不须重述已登记的定理 |
| 8. 公共扩域中嵌入不是实数的成员（第四次复核之后列出） | (a)（推荐，负责人采用）：接受区域的非实部分 `FieldExtensions.NonRealMember` 作为对版本 2 决定 (a) 的第二处、记明的偏离：含嵌入不是实数的成员的族，不论大小、单个成员也在内（其公共扩域就是它自己，实现可以不做算术就返回；文档构造照样做尝试，在库上默认上限下返回只有 $\mathbb Q(i)$ 的族的公共扩域，只有 $\mathbb Q(\omega \sqrt[3] 2)$ 时却超过默认工作量），可以拒绝每个值，必须返回的义务只对成员嵌入都是实数的族成立；后果：cas/0.5/F01/T06 的实现拒绝所有这样的公共扩域仍满足规格并通过验收，例如 $\mathbb Q(i)$ 与 $\mathbb Q(\sqrt 2)$，其次数之积为 4，与必须返回见证的两个实二次域相同，文档构造在库上于一个上下文中、默认上限下返回它（最小多项式 `x^4 - 2*x^2 + 9`，见 [v4 的见证与库](#v4-的见证与库)）；后续版本在 cas/0.5/F01/T06 定下方法之后为实部与虚部的算术写出由成员陈述的粗界，收窄这一部分（提问时写作“可以”，负责人回答时定为后续版本再补度量）。其他答案：(b) 现在为复代数数的算术写出由成员陈述的粗闭式（例如次数为次数之积四次方的两倍，根界与分母由成员给出），保留 $\mathbb Q(i)$ 与 $\mathbb Q(\sqrt 2)$ 这类小的非实族的必须返回见证，须新的定义、库上见证与再一轮复核；(c) 按切分规则把含嵌入不是实数的成员的公共扩域移到版本 5，版本 4 的 Lean 陈述不变，FLD-R18 与契约写明这一部分的义务由版本 5 规定 | 负责人 2026-10-31 回答：采用 (a)，接受 `NonRealMember` 为对版本 2 决定 (a) 的第二处记明的偏离：含非实嵌入成员的公共扩域族（任意大小，单个成员也算）划入允许 `ResourceLimit` 的区域，规格不要求必须返回，后续版本再补度量；FLD-R18、契约、Lean 文档与本表第 5 行写明这是第二处偏离 | (a)：不改；(b)：`FieldExtensions.CommonWords` 去掉 `NonRealMember`，新增复数算术各消元的陈述界并以其素数界扩大机器字部分，重述 `not_commonWords_bounds`、`commonWords_nonReal_witness` 与 `commonWords_iField_sqrtTwo`，新增 $\mathbb Q(i)$ 与 $\mathbb Q(\sqrt 2)$ 的必须返回见证；(c)：FLD-R18、契约 Common extension fields 一节与第 1 行的版本划分，不须重述已登记的定理 |

## 迁移中的决定

本节记录功能域文档第二批迁移（本提案的需求、规格设计、证明路径与契约迁到 casxi-cas）中与本组件有关的决定（负责人决定的编号接第七批记录的 [负责人的决定](../../progress/history/cas/2026-10-27-wave-seven.md#负责人的决定)，第 20 项见其中的 [2026-11-01 的决定](../../progress/history/cas/2026-10-27-wave-seven.md#2026-11-01-的决定)，第 8–13 与 21–24 项的全文与执行见 [第二批记录](../../progress/history/cas/2026-11-05-domain-docs-batch-2.md#负责人的决定)；用户决定 35 是 2026-10-22 的决定，全文见 [执行记录](../../progress/history/cas/2026-10-25-f04-f06-t01.md#负责人决定)）。它们不改变头部所列八个 Lean 规格模块的定义与陈述，不是规格版本；本表只记录决定的来历。

| 决定 | 依据（用户决定 / 审查裁定） | casxi-cas 位置 |
| --- | --- | --- |
| 契约的 Specification correspondence 一节连同其下的 Clauses the specification does not cover 移入规格页，成为 Contract correspondence；其中讲证明目标的内容移到证明路径：Theorems 一栏只列证明定理的九行连同表头与分隔行的字节副本移到四个已登记目标的小节，Clauses the specification does not cover 中混有目标的三条按句拆开（Stored entries 讲 `monomial-orders` 与 `multivariate-division` 所证的两句移到各自的目标小节，The shared interface 讲 `univariate-arithmetic` 所证的两句移到该目标小节，Integer powers outside the rationals 末尾哪个 GCD 有精化证明的一句移到 Not proved）；规格页 Contract correspondence 开头的命名说明复制到证明路径的 Targets 开头，复本以链接点名规格的命名空间并去掉写全名的从句，原句留在规格页 | 负责人决定 8（2026-10-29）；检查点 K1 的执行决定（按句拆分与命名说明的上下文复制；负责人决定 20，2026-11-01）；casxi-cas `e71214e`、`97b17f6`、`c615e58` | `specification.md#contract-correspondence`、`specification.md#clauses-the-specification-does-not-cover`、`proof.md#targets`、`proof.md#not-proved` |
| 契约 Extraction 一节中各证明目标的叙述按源次序移到证明路径的目标小节：`univariate-arithmetic` 的登记与翻译范围、改写清单、切断点与定理、`decide +native` 公理与素域实现的精化，`prime-field` 的素域求逆精化，`multivariate-division` 的登记、改写清单、迁移测试、切断点与定理；Extraction 只留资格用例与可提取的写法。移走的叙述中两条迁移测试的规则是契约的测试义务，按句移回契约，成为 Property-testing obligations 末尾的新小节 Migration tests，各点名所覆盖的函数，范围不变；叙述中库在规格见证上运行的两句移到规格页 Contract correspondence 的 Witnesses and the library 一条。给出改写理由的七处 Rust 注释与 `verification/targets.json` 中 `univariate-arithmetic` 的说明改指证明路径的 “univariate-arithmetic” 一节 | 负责人决定 12（2026-10-29）；检查点 K1 对两份改写清单一并移走选 (A)（负责人决定 20）；casxi-cas `4c23061`、`c615e58` | `proof.md#univariate-arithmetic`、`proof.md#prime-field`、`proof.md#multivariate-division`、`contract.md#migration-tests`、`specification.md#contract-correspondence` |
| 契约按 `contract.md` 的结构规则重排：只含规则的 Extraction 移出 Shared univariate interface，放在 Property-testing obligations 之后、Current deviations 之前，升为二级并改名 `## Extractability`，末尾加一句指向契约另外三处资格用例（映射对象一处、消元骨架两处），不增加规则；Property-testing obligations 仍是测试义务一节，标题不变；引言改为其他组件契约的写法，规格对应的链接读作规格页的 contract correspondence，请求上下文功能文档的指针改为上下文预算契约，并新增一句链接需求与证明路径；指向改名或移走各节的引用按所指改写：契约中指向规格页的两处链接读 “contract correspondence”，指向证明路径目标小节的两处读 “proof path”，多元功能文档的两处标签读 “coefficient-field proof path”，引用可提取写法规则的两处 Rust 注释改引 “Extractability”，单变量共享算法的模块注释按所指分引 “univariate-arithmetic” 与 “Extractability” | 负责人决定 9（2026-10-29）；检查点 K1 的执行决定（Property-testing obligations 保留原标题、节的次序；负责人决定 20）；引言中请求上下文的指针是第一批记录 [待处理事项](../../progress/history/cas/2026-10-22-domain-docs-batch-1.md#待处理事项) 第 3 项；casxi-cas `55d451b`、`52ba7c6` | `contract.md#extractability`、`contract.md#property-testing-obligations`、`contract.md` 的引言 |
| 迁移只改链接的例外扩展到移入规格页的契约文字中的自指：Contract correspondence 中 “the rules on this page apply to the code” 改为 “the rules of the contract apply to the code”（“contract” 链接到 `contract.md`）。同一提交中另两处因所指移走而点名所指，不属于自指：Extractability 开头的 “translate the interface in the form above” 因该节已不在 Shared univariate interface 之下，改为 “translate the interface that Shared univariate interface describes”（链接到该节）；证明路径 `univariate-arithmetic` 叙述开头的 “With these forms” 因所指的写法留在契约，改为 “With the forms of Extractability”（链接到 `contract.md#extractability`） | 用户决定 35，与 [CAS-REWRITE-001](cas-rewrite-engine.md#实现阶段的负责人决定)、[CAS-COLL-001](cas-collections.md#实现阶段的负责人决定)、[CAS-FLOAT-001](cas-binary64.md#实现阶段的负责人决定) 同；后两处按负责人决定 9 与 12（重排与移走时同步改相关文字）；casxi-cas `19180ab` | `specification.md#contract-correspondence`、`contract.md#extractability`、`proof.md#univariate-arithmetic` |
| 计划名：计划目标 `algebraic-numbers`、`integer-ring`、`residue-rings`、`extension-fields`、`fraction-fields`、`common-extensions` 与 `differential-towers`；有理数与数域实现的精化并入 `univariate-arithmetic`，多元因式分解路径的提取并入 `multivariate-division`，组合与准入（cas/0.5/V02/T03）不起目标名；原提案证明方案计划的目标 `coefficient-fields` 撤回；版本 1–4 证明方案中尚未登记的变异负例取 12 个计划 ID（见 [证明目标映射](#证明目标映射)），其中两个的归属与确认的名单不同，见下一行 | 负责人 2026-11-01 确认（决定 20，检查点 K1），名称自第二批写入名称的第一步（casxi-cas `56adce0`）起冻结；12 个计划 ID 由 casxi-cas `75598bf` 写入证明路径的 Mutants | `proof.md#targets`、`proof.md#mutants` |
| 确认的名单把计划变异 `partial-map-outside-zero` 与 `partial-map-outside-error` 记在 cas/0.5/V02/T02 名下，不点名目标。两者改的是 `src/linear_algebra/algebraic_matrix/maps.rs` 的部分映射对象 `Narrowing` 与 `RationalValues`，这两个对象的提取与精化（检查 `Polynomials.narrowingCheck` 与 `Polynomials.rationalValuesCheck`）属于计划行 cas/0.5/V02/T05，证明路径也把它们归入计划目标 `algebraic-numbers`；因此 ID 照名单不变，归属改为 `algebraic-numbers` 中这两个映射对象的精化，承担任务为 cas/0.5/V02/T05 | 执行中的决定，按事实偏离决定 20 所确认名单的目标一栏：cas/0.5/V02/T02 的计划行列出的映射对象是 `IntegerResidues`、`RationalCoefficients` 与多元环的常数；由第二个 PR 的单元审查提出、集成审查列为应改项，与 [CAS-NUM-001](cas-numerical-evaluation.md) 记录的三个计划变异的偏离同类；尚未经负责人确认，第二批的历史记录写明；casxi-cas `75598bf` | `proof.md#algebraic-numbers`、`proof.md#mutants` |
| 迁移分两次合并：PR #75 在写完 `requirements.md` 与 `specification.md` 之后合并，`proof.md` 中尚未写的部分以 “To be written.” 占位，由下一个 PR（[PR #77](https://github.com/erthoaers/casxi-cas/pull/77)，合并提交 `e7ffc72`）写出 | 负责人 2026-11-03 的决定 21 与 22 | `proof.md` |

## 待处理事项

- **版本 4 留给后续版本的各项（cas/0.5/V02/T04）。** 由 cas/0.5/V02/T04 以后续版本在 casxi-cas 的分支上写出并经独立规格审查：作为系数域的多元分式域 $\mathbb{Q}(t_1, \ldots, t_k)$ 的运算、判零、映射与请求上下文下的检查，在 cas/0.5/F01/T06 的实现评审之前；最小整数矩阵类型的运算，在 cas/0.5/F01/T07 定出运算表之后、实现评审之前；塔层元素在请求上下文下的导子，在 cas/0.5/F01/T08 的实现评审之前；公共扩域构造界的数值，在 cas/0.5/F01/T06 定下方法之后；含嵌入不是实数的成员的公共扩域的度量（问题 8），在 cas/0.5/F01/T06 定下方法之后为实部与虚部的算术写出由成员陈述的粗界。其他系数域上的多项式环同样在实现之前由后续版本规定，计划中没有承接的任务。casxi-cas `requirements.md` 的 Scope 与 FLD-R18 写明这些范围；见 [版本 4 的差异](#版本-4-的差异) 与 [版本 4 的决定](#版本-4-的决定)。
- **版本 4 的问题 6 与 7 已经确认。** 两题按默认编写：有限扩域对每个素数特征陈述，特征上不设机器字区域；整数矩阵在版本 4 只陈述环一层与逐项映射对行列式的交换。负责人 2026-10-31 确认了这两个默认，并于同日澄清问题 6 的回答：特征不小于 `FiniteFields.FiniteExtension.provenPrimes` 的素性区域保留，归为计算的陈述界，不是对版本 2 决定 (a) 的例外（见 [版本 4 的决定](#版本-4-的决定) 第 6、7 行）。迁移时没有待答的问题；再改答案是已登记名称的语义改变，须作为新版本在 casxi-cas 中写出并单独审查。
- **粗界的收紧（cas/0.5/V02/T05）。** 负责人接受的高于默认上限的粗阈值（文档的例子与无理部分上的复运算）由 cas/0.5/V02/T05 收紧，无理部分上尚没有见证的复运算由它在陈述阈值上核对，规格的修改按规范做语义审查（见 [粗界与库阈值](#粗界与库阈值) 与计划行 cas/0.5/V02/T05）。
- **两项精化尚无目标名（迁移时发现）。** casxi-cas `requirements.md` 的证明路径没有为两项精化指定目标：多元有理函数 `MultiRationalFunction` 的约分（FLD-R10，经 FLD-R09 的多元 GCD）与多元环的常数映射 `MultiPolynomial::constant`（FLD-R11、FLD-R12，只由 `multivariate-division` 的义务 `multivariate-terms` 逐个调用陈述）。按两个目标的生成代码不能导入同一个 Lean 模块的规则，常数映射的精化只能放在 `multivariate-division`；多元有理函数所在的 `src/algebra/multivariate/rational.rs` 没有目标提取。负责人的决定没有指定两者；常数映射在计划行 cas/0.5/V02/T02 之中，多元有理函数的承担任务没有写明，由 cas/0.5/V02/T02 登记时提出，或由负责人决定。
- **两个计划变异的归属待负责人确认（迁移中的决定）。** `partial-map-outside-zero` 与 `partial-map-outside-error` 的承担任务由确认的名单所写的 cas/0.5/V02/T02 改为计划目标 `algebraic-numbers` 所属的 cas/0.5/V02/T05（见 [迁移中的决定](#迁移中的决定)）。这是执行中的决定，负责人确认之前照此记录；负责人另有决定时，casxi-cas `proof.md` 的 Mutants 与本记录的 [证明目标映射](#证明目标映射) 随之改写。
- **契约中叙述证明目标的三句（契约结构的后续事项）。** casxi-cas 系数域契约的规则节中还有三处叙述证明目标：Multivariate polynomials 的 Orders 一条中 “The `monomial-orders` proof target proves …” 一句，同节 Ordered division 一条中 “The `multivariate-division` proof target extracts …” 一句，以及 Shared univariate interface 的 Proof shape 一条末尾 “The proved target, its source digests and its mutation patterns therefore remain valid.”。它们不在负责人对迁移的两项决定（规格对应中的证明目标内容与 Extraction 一节的目标叙述移到 `proof.md`）的范围之内，迁移时没有移动，前两句的链接已指向 `proof.md`。是否把它们移到 `proof.md` 的目标小节，在下一次修订该组件的文档时决定，没有任务承接。

## 实施结果引用

本提案不是预先填写的 PASS。规格、实现、证明与门控的实际结果只在 [0.5 阶段状态](../../progress/archive/cas-0.5.md) 及其执行记录中维护。
