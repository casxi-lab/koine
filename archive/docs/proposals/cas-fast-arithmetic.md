# CAS-FAST-001：渐近快速算术的规格

- 提案 ID / 当前版本：`CAS-FAST-001` / 1；修改语义时递增版本，并在“版本 N 的差异”中描述。迁移到 casxi-cas 不是新版本。
- casxi-cas 位置（唯一来源）：`docs/domains/cross-cutting/fast-arithmetic/` 的 `requirements.md`、`specification.md`、`proof.md` 与 `contract.md`；Lean 规格 `Casxi.Spec.FastArithmetic`；域索引 `docs/domains/cross-cutting/README.md`。
- 功能 / CAP：`cas.algebra.integers`、`cas.algebra.factorization` 与 `cas.algebra.polynomials` 的快速路径（不单独对应 CAP）；规格模块登记在 `cas.algebra.integers` 下。是否另列 `cas.linear-algebra.linear-systems` 见 [待处理事项](#待处理事项)。
- 功能任务 / 证明任务：cas/0.5/F08/T00–T06；cas/0.5/V09/T00–T03（[0.5 阶段计划](../../plans/archive/cas-0.5.md#cas05f08-渐近快速算术) 的 cas/0.5/F08 与 [cas/0.5/V09](../../plans/archive/cas-0.5.md#cas05v09-渐近快速算术)）。任务状态只维护在 [0.5 阶段状态](../../progress/archive/cas-0.5.md)。
- 提案工作状态：IN PROGRESS（版本 1 已接受，规格经 casxi-cas [PR #31](https://github.com/erthoaers/casxi-cas/pull/31) 合并（`b401d4b`），审查见 [地基组件的规格](../../progress/history/cas/2026-10-14-component-specs.md)；规格模块登记在 casxi-cas `verification/targets.json` 的 `specifications` 中，由门构建并审计；机器字素域、中国剩余、有理重建、多模方法与稠密/稀疏快速算法的实现属于 cas/0.5/F08，提取资格与精化证明属于 cas/0.5/V09/T01–T03）。
- 迁移说明：版本 1 的需求、规格设计与证明方案全文，见本文件在 casxi-build 提交 `566c568` 的版本（`git show 566c568:docs/proposals/cas-fast-arithmetic.md`）；自 casxi-cas 合并提交 `f2450a6` 起，这些内容只在 casxi-cas 维护。
- 流程依据：[CAS 证明驱动开发规范](../governance/cas-proof-development.md) 与 [CAS 形式化验证契约](../../../docs/architecture/cas-formal-verification.md)；证明工程与固定工具见 casxi-cas 的 `docs/formal-verification.md`。需求依据中留在本仓库的是 [0.5 阶段计划](../../plans/archive/cas-0.5.md#cas05f08-渐近快速算术) 对 cas/0.5/F08 的要求、[横切前置工程](../../../docs/research/cas-target/x-cross-cutting.md) 与 [ADR-0010](../../../docs/decisions/0010-cas-foundations-and-formal-verification.md)；功能文档与既有代码的依据见 casxi-cas `requirements.md` 的 Sources。

## 需求索引

需求在 casxi-cas 的 `docs/domains/cross-cutting/fast-arithmetic/requirements.md` 中定义，编号不重排、不复用；本节只做索引。可观察行为、例子、入口与运行验证见该文件，Lean 对应见 `specification.md` 的同名小节，证明路径见 `proof.md`。casxi-cas 把尚未建立的入口写为 planned，下表列出承担实现、测试与证明的任务；各目标的义务见 [证明目标映射](#证明目标映射)。规模画像与快速路径的采用约定（0.5.0 内使用保守默认阈值并标为临时）属于 cas/0.5/F08/T00，需求文件中衡量渐近优势的规模画像由它给出；功能联合验收为 cas/0.5/F08/T06（启用快速路径时现有分解、GCD 与消元结果不变；资源与取消边界）。

| 需求 ID | casxi-cas 位置 | 功能任务 | 证明任务 / 目标 |
| --- | --- | --- | --- |
| FA-R01 | `docs/domains/cross-cutting/fast-arithmetic/requirements.md#fa-r01` | cas/0.5/F08/T01（多模合成的中国剩余入口及其性质测试） | cas/0.5/V09/T00（规格）；cas/0.5/V09/T01–T02 / `fast-crt-reconstruction` |
| FA-R02 | `docs/domains/cross-cutting/fast-arithmetic/requirements.md#fa-r02` | cas/0.5/F08/T01（有理重建入口及其性质测试） | cas/0.5/V09/T00（规格）；cas/0.5/V09/T01–T02 / `fast-crt-reconstruction` |
| FA-R03 | `docs/domains/cross-cutting/fast-arithmetic/requirements.md#fa-r03` | cas/0.5/F08/T03（稠密乘法分派与“与直接算法一致”的性质测试） | cas/0.5/V09/T00（规格）；cas/0.5/V09/T02 / `fast-multiplication` |
| FA-R04 | `docs/domains/cross-cutting/fast-arithmetic/requirements.md#fa-r04` | cas/0.5/F08/T03（Kronecker 乘法） | cas/0.5/V09/T00（规格）；cas/0.5/V09/T02 / `fast-multiplication` |
| FA-R05 | `docs/domains/cross-cutting/fast-arithmetic/requirements.md#fa-r05` | cas/0.5/F08/T03（数论变换乘法） | cas/0.5/V09/T00（规格）；cas/0.5/V09/T02 / `fast-multiplication`（生产常量的前提是义务 `ntt-parameters`） |
| FA-R06 | `docs/domains/cross-cutting/fast-arithmetic/requirements.md#fa-r06` | cas/0.5/F08/T03（快速除法）；现有 `Polynomial::div_rem` | cas/0.5/V09/T00（规格）；cas/0.5/V09/T02 / `fast-division-gcd` |
| FA-R07 | `docs/domains/cross-cutting/fast-arithmetic/requirements.md#fa-r07` | cas/0.5/F08/T03（半 GCD）；现有 `Polynomial::gcd` | cas/0.5/V09/T00（规格）；cas/0.5/V09/T02 / `fast-division-gcd` |
| FA-R08 | `docs/domains/cross-cutting/fast-arithmetic/requirements.md#fa-r08` | cas/0.5/F08/T02（多模 GCD、结式、行列式与线性方程组；坏素数注入测试与 `resources` 用例）；现有 `src/algebra/factorization/modular.rs`（多模规则对它的适用与当前偏差见 [待处理事项](#待处理事项)） | cas/0.5/V09/T00（规格）；cas/0.5/V09/T03 / `multimodular` |
| FA-R09 | `docs/domains/cross-cutting/fast-arithmetic/requirements.md#fa-r09` | cas/0.5/F08/T02（同上） | cas/0.5/V09/T00（规格）；cas/0.5/V09/T03 / `multimodular`（义务 `determinant-resultant-bound` 的承担任务见 [待处理事项](#待处理事项)） |
| FA-R10 | `docs/domains/cross-cutting/fast-arithmetic/requirements.md#fa-r10` | cas/0.5/F08/T01（机器字素域运算）；`src/algebra/factorization/finite.rs` 的 `u32` 域已存在 | cas/0.5/V09/T00（规格）；cas/0.5/V09/T01 的提取资格按计划包含机器字素域运算；本组件没有目标，`finite::Field` 的运算由 cas/0.5/V00 的试点目标 `prime-field`（属于系数域）证明 |
| FA-R11 | `docs/domains/cross-cutting/fast-arithmetic/requirements.md#fa-r11` | cas/0.5/F08/T05（阈值记录格式与来源标注）、cas/0.5/F08/T03（分派）；全回归为 cas/0.5/F08/T06 | cas/0.5/V09/T00（规格）；cas/0.5/V09/T02 / `fast-multiplication`、`fast-division-gcd`；阈值记录只测试 |
| FA-R12 | `docs/domains/cross-cutting/fast-arithmetic/requirements.md#fa-r12` | cas/0.5/F08/T04（堆算法及其性质测试） | 不在 cas/0.5/V09 的证明范围内：只测试，由 cas/0.5/F08/T04 的性质测试验收 |
| FA-R13 | `docs/domains/cross-cutting/fast-arithmetic/requirements.md#fa-r13` | cas/0.5/F08/T01–T04（全部入口的 `resources` 用例） | cas/0.5/V09/T00（规格）；各目标的义务 `charges`：cas/0.5/V09/T02（`fast-crt-reconstruction`、`fast-multiplication`、`fast-division-gcd`）与 cas/0.5/V09/T03（`multimodular`） |

## 证明目标映射

名称是 casxi-cas `proof.md` 的计划名：目标名列在 front matter 的 `planned`，义务名列在各目标小节的表中；登记到 `verification/targets.json` 时沿用，不改名。义务所关联的需求、陈述与所精化的定理见 `proof.md` 中所属目标的小节。状态按模板取值，casxi-cas 的 planned 写作“计划”。版本 1 只给出四个目标名；义务名在迁移时按 casxi-cas 的命名写出，承担任务按版本 1 的证明方案（留给 cas/0.5/V09/T02 的义务 (1)–(8) 与留给 cas/0.5/V09/T03 的义务 (1)–(3)）与计划行归属。提取根在 cas/0.5/V09/T01 按实际入口确定。

| 目标或义务（casxi-cas 名称） | 状态 | 承担任务 | 备注 |
| --- | --- | --- | --- |
| 目标 `fast-crt-reconstruction` | 计划 | cas/0.5/V09/T01（提取资格）、cas/0.5/V09/T02（新增目标与精化证明） | FA-R01、FA-R02、FA-R13 |
| `crt-solution` | 计划 | cas/0.5/V09/T02 | FA-R01 |
| `reconstruction-reference` | 计划 | cas/0.5/V09/T02 | FA-R02；版本 1 的义务 (6)：分离条件下扩展欧几里得重建的完备性，以及分离条件不成立时返回定义域错误而非候选 |
| `charges` | 计划 | cas/0.5/V09/T02 | FA-R13 |
| 目标 `fast-multiplication` | 计划 | cas/0.5/V09/T02 | FA-R03、FA-R04、FA-R05、FA-R11、FA-R13 |
| `karatsuba-product` | 计划 | cas/0.5/V09/T02 | FA-R03、FA-R11 |
| `kronecker-product` | 计划 | cas/0.5/V09/T02 | FA-R04、FA-R11；版本 1 的义务 (2)（装包基大于乘积系数的界）与 (7)（有符号系数） |
| `ntt-product` | 计划 | cas/0.5/V09/T02 | FA-R05、FA-R11；版本 1 的义务 (8) 中蝶形实现精化到 `intt` 的部分 |
| `ntt-parameters` | 计划 | cas/0.5/V09/T02 | FA-R05；版本 1 的义务 (1) 与 (8) 中的 $p \nmid n$；常量证明可能需要大量 `norm_num` 计算，版本 1 要求在 cas/0.5/V09/T01 的提取试验中衡量 |
| `charges` | 计划 | cas/0.5/V09/T02 | FA-R13 |
| 目标 `fast-division-gcd` | 计划 | cas/0.5/V09/T02 | FA-R06、FA-R07、FA-R11、FA-R13 |
| `newton-division` | 计划 | cas/0.5/V09/T02 | FA-R06、FA-R11；版本 1 的义务 (3) |
| `half-gcd` | 计划 | cas/0.5/V09/T02 | FA-R07、FA-R11；版本 1 的义务 (4) |
| `charges` | 计划 | cas/0.5/V09/T02 | FA-R13 |
| 目标 `multimodular` | 计划 | cas/0.5/V09/T03 | FA-R08、FA-R09、FA-R13 |
| `method-skeleton` | 计划 | cas/0.5/V09/T03 | FA-R08 |
| `gcd-verification` | 计划 | cas/0.5/V09/T03 | FA-R09；版本 1 留给 cas/0.5/V09/T03 的义务 (1)（坏素数理论） |
| `linear-verification` | 计划 | cas/0.5/V09/T03 | FA-R09；版本 1 留给 cas/0.5/V09/T03 的义务 (2) |
| `determinant-resultant-bound` | 计划 | 见 [待处理事项](#待处理事项) | FA-R09；版本 1 的义务 (5)，列在 cas/0.5/V09/T02 之下 |
| `charges` | 计划 | cas/0.5/V09/T03 | FA-R08、FA-R13；版本 1 留给 cas/0.5/V09/T03 的义务 (3)（组合中 `runFrom` 的计费与真实调用者的 `Context` 对应） |
| `proof.md` Mutants 表的 11 个变异 | 计划 | 所属目标的任务 | 与版本 1 列出的 11 项变异负例逐项对应 |
| 目标 `prime-field` | 已登记（在 required 门中） | cas/0.5/V00（试点目标） | FA-R10；属于系数域，不精化本规格 |
| `num-bigint` 与 `num-rational` 的库模型 | 已登记（可信边界，不是 required 门的目标） | cas/0.5/V00/T01 | 全部目标；多模合成经 `num-bigint` 的模型调用 |
| `src/algebra/factorization/modular.rs` 的 Hensel 提升与 `src/linear_algebra/matrix/elimination/integer.rs` 的 Bareiss 内核 | 未闭合依赖 | 未指派 | 见 [待处理事项](#待处理事项) |
| 稀疏多项式堆算法 | 只有测试 | cas/0.5/F08/T04 | FA-R12；不在 cas/0.5/V09 的证明范围内 |
| 阈值记录及其来源标注 | 只有测试 | cas/0.5/F08/T05 | FA-R11；不在 cas/0.5/V09 的证明范围内，由功能验收承担 |

规格模块 `Casxi.Spec.FastArithmetic` 由 cas/0.5/V09/T00 交付（版本 1）；它导入 `Casxi.Spec.Fields` 与 `Casxi.Spec.Polynomials`（CAS-FIELD-001），经前者使用 `Casxi.Spec.Context`（CAS-CTX-001），导入的定义改变时须重新构建并审计本规格。cas/0.5/V09/T00 在其依赖 cas/0.5/V02/T00 按 CAS-FIELD-001 版本 2 结案时随之结案；复用的 `Fraction` 等定义在该版本中经核对未变，本提案没有因此产生新版本（见 [0.5 阶段状态](../../progress/archive/cas-0.5.md)）。

## 版本

| 版本 | 日期 | casxi-cas PR / 合并提交 | 审查结论 | 历史记录 |
| --- | --- | --- | --- | --- |
| 1 | 2026-10-15 | [PR #31](https://github.com/erthoaers/casxi-cas/pull/31) / `b401d4b`；迁移到 `docs/domains/`（不是新版本）：[PR #54](https://github.com/erthoaers/casxi-cas/pull/54) / `f2450a6` | 独立审查（规格忠实性与 Lean 严谨性两种视角）结论为接受，主要修订：有理重建改为三值结果（分数、无分数、定义域外），只在分离条件成立时要求“无分数”可靠，不满足即定义域外；现有 `crt`（接受不互素的模数并返回 `inconsistent` 状态）不再列为 FA-R01 的入口；补上逆变换与数论变换参数的见证。`FastArithmetic.lean` 登记 86 个定理，由门构建并做公理审计 | [地基组件的规格](../../progress/history/cas/2026-10-14-component-specs.md)；迁移：[功能域文档第一批](../../progress/history/cas/2026-10-22-domain-docs-batch-1.md) |

## 待处理事项

- **`determinant-resultant-bound` 的承担任务（负责人在登记目标 `multimodular` 时决定）。** 版本 1 把行列式与结式候选的界（实现若用 Hadamard 界而非规格的界，须证明其界不弱于规格的前提）列为留给 cas/0.5/V09/T02 的义务 (5)，而 casxi-cas `docs/domains/cross-cutting/fast-arithmetic/proof.md` 把它列为目标 `multimodular` 的计划义务 `determinant-resultant-bound`，该目标由 cas/0.5/V09/T03 新增。由负责人在登记目标 `multimodular` 时决定由 cas/0.5/V09/T02 还是 cas/0.5/V09/T03 闭合它，并相应修改上文 [证明目标映射](#证明目标映射) 中的这一行。
- **现有模分解的多模规则与当前偏差（未指派）。** casxi-cas `docs/domains/cross-cutting/fast-arithmetic/requirements.md` 的 FA-R08 把 `src/algebra/factorization/modular.rs` 列为多模方法的现有入口；`docs/domains/cross-cutting/fast-arithmetic/contract.md#current-deviations` 写明 Attempts 1、2、5，坏素数的 Attempts 3，Attempts 7 与 Extractability 中关于素数的规则约束它，并留下三点：(a) 它的哪一项检查是最终验证尚未决定，因而失败验证的 Attempts 3、Attempts 4 与 Final verification 是否约束它也未决定，它的完备性来自提升界与因子的穷举重组，而不是最终验证；(b) `reduction` 在代码中固定素数序列（从 2 起依次尝试），与 Attempts 7 及 Extractability 中关于素数的规则冲突，素数序列须作为代码的输入，测试才能注入坏素数、证明才能对素数的每种选择成立；(c) `lift` 把最终 Hensel 积的检查失败报告为不变量错误（`final Hensel product`），不转到下一个素数，若 (a) 把这一检查定为它的验证，这与 Attempts 3 冲突。(a) 由下一个规格版本或负责人决定，决定后使 `contract.md` 的引言、Multimodular methods 与 Current deviations 一致；若验证规则约束它，再在 `proof.md` 中为它补上义务。计划行 cas/0.5/F08/T02 只列 GCD、结式、行列式与线性方程组，cas/0.5/V09/T03 的证明范围也不含分解，所以三点都没有计划行承担：由负责人决定是否把消除 (b) 与 (c) 并入 cas/0.5/F08/T02（分解结果不变由 cas/0.5/F08/T06 的联合验收检查），把 (a) 决定后产生的义务并入 cas/0.5/V09/T03，并先修改计划。在此之前，上文需求索引 FA-R08 一行列出的现有入口不表示 cas/0.5/F08/T02 承担这三点。
- **未指派的未闭合依赖。** casxi-cas `src/algebra/factorization/modular.rs` 的 Hensel 提升与 `src/linear_algebra/matrix/elimination/integer.rs` 的 Bareiss 内核在被证明前是未闭合依赖（casxi-cas `proof.md` 的 Unclosed dependencies）；版本 1 的证明方案没有为它们指派任务。
- **线性方程组功能是否属于本组件（负责人决定，未指派）。** 多模行列式与线性方程组（FA-R08、FA-R09）、需求所引的 Bareiss 内核与奇异矩阵的处理都属于 `cas.linear-algebra.linear-systems`，casxi-cas `docs/domains/cross-cutting/fast-arithmetic/requirements.md` 的 Scope 与 `contract.md` 也链接它的 Semantics；但 `requirements.md` 的 front matter `features` 与 Sources 只列整数、分解与多项式，版本 1 的功能与需求依据同样没有它。由负责人决定它是否是本组件的功能：若是，随下一个规格版本修改 `requirements.md` 的 front matter 与 Sources，以及本记录头部的“功能 / CAP”；若不是，在本记录中写明理由。没有计划任务承担。
- **`kronecker_witness` 文档串中的乘积（下一个规格版本，文档类，未指派）。** casxi-cas `verification/Casxi/Spec/FastArithmetic.lean` 中定理 `kronecker_witness` 的文档串写“the integer product `123 · 456`”，而定理陈述的是 `pack 100 [1, 2, 3]` 与 `pack 100 [4, 5, 6]` 之积，即 $30201 \cdot 60504$；按基 $100$ 展开， $123 \cdot 456 = 56088$ 的第 2 位是 5，不是 28。`requirements.md` 的 FA-R04 写的是正确的乘积。本批迁移不改 Lean 模块；由下一个规格版本把文档串改为“the integer product `30201 · 60504`”，在其差异表中归为文档类。没有计划任务承担。
- **GCD 的最终验证与 Attempts 4（在 cas/0.5/F08/T02 的实现审查之前决定；证明一侧为 cas/0.5/V09/T03）。** casxi-cas `docs/domains/cross-cutting/fast-arithmetic/contract.md` 的 Attempts 4 写正确性只依赖最终验证、与素数选取无关，Final verification 的 GCD 一条却写次数不在运行时检查。运行时的检查（首一且整除两个输入）接受任何首一公因式，包括常数 $1$；结果正确还依赖于只用不整除两个首项系数的素数以及候选的来源。`proof.md` 的义务 `gcd-verification` 写验证在 `runFrom_correct` 中蕴含正确性，而 `runFrom_correct` 要求每个通过验证的值都正确，运行时的 GCD 检查不满足这一前提。由下一个规格版本或负责人在两者中选择：(a) 运行时的验证检查到足以蕴含正确性，例如余因式互素或次数比较；(b) 限定 Attempts 4 与 `requirements.md` 的 FA-R08，写明正确性依赖验证与对整除首项系数的素数的排除，证明经 `runFrom_value_verified` 加关于候选次数的引理，而不经 `runFrom_correct`。决定后使 `contract.md`、`requirements.md` 与 `proof.md` 一致，相应的义务由 cas/0.5/V09/T03 承担。
- **多模方法的尝试由什么界定（cas/0.5/F08/T02）。** casxi-cas `docs/domains/cross-cutting/fast-arithmetic/contract.md` 的 Attempts 5 与 Errors and result states 中的一行，以及 `requirements.md` 的 FA-R08，把尝试耗尽映射为 `ResourceLimit`，却没有写明尝试由什么界定。`docs/conventions/public-api.md` 只把 `Limits` 中请求限额的耗尽定为 `ResourceLimit`，属于方法自身的上限返回带状态的 `Ok`、从不是错误，上下文预算契约对迭代方法的自身上限也这样规定；后者还规定消息只供人读、不由规则固定，而 Attempts 5 靠消息区分尝试耗尽与工作预算耗尽。由下一个规格版本或负责人决定：尝试由机器字素数的供给界定（与分解的 `factor prime search` 一样属于机器字界，因而是 `ResourceLimit`），还是由方法自身的上限界定（按 `public-api.md` 是结果状态）；以及不靠消息时如何区分素数供给耗尽与工作预算耗尽。决定后使 FA-R08、错误表与 Attempts 5 一致，实现由 cas/0.5/F08/T02 承担。
- **快速路径中间量的规模限额（cas/0.5/F08/T03 与 cas/0.5/F08/T04，采用约定属于 cas/0.5/F08/T00）。** casxi-cas `docs/domains/cross-cutting/fast-arithmetic/contract.md` 的 Accounting 只约束计费，不约束快速路径所形成的中间量的规模；Sparse polynomials 写堆算法的中间量受请求上下文的预算约束，却没有指名限额。功能文档按限额检查每个中间量，上下文预算契约要求每个功能写明它检查哪些值，而 Kronecker 装包的整数的位数随次数与系数的界增长，适中的操作数即超过 `max_integer_bits` 的默认值 4096； $\mathbb Q$ 上的稠密快速路径引入次数规模的临时数组，而多项式功能文档写明没有这样的数组。由下一个规格版本或负责人决定：装包整数按 `max_integer_bits`、稠密临时数组与堆的规模各按哪个具名限额检查；一个分支能否在另一分支成功时以 `ResourceLimit` 失败（这与 Adoption 2 “阈值只改变运行哪个分支”相抵触），还是分派须考虑限额。决定后补上更严格规模限额下的 `resources` 用例。
- **数论变换分支的系数域（cas/0.5/F08/T03；新增的义务属于 cas/0.5/V09/T02）。** casxi-cas `docs/domains/cross-cutting/fast-arithmetic/contract.md` 的 Number-theoretic transform 只在变换素数的 $\mathbb F_p$ 中陈述乘积；Kronecker 代换有化归有符号与有理系数的规则，变换没有。契约没有写明变换分支只服务于素数恰为变换素数的域，还是也服务于 $\mathbb Z$、 $\mathbb Q$ 或其他 $\mathbb F_q$（例如分解所用的小素数）上的乘积；后者需要小于 $p/2$ 的系数界加对称提升，或在多个变换素数上做中国剩余，没有规则或义务覆盖这一步，`proof.md` 的义务 `ntt-product` 也不含它。由下一个规格版本或负责人决定：把变换分支限定在其常量素数的 $\mathbb F_p$ 并写明，或者陈述从 $\mathbb Z$、 $\mathbb Q$ 与 $\mathbb F_q$ 的化归（系数界与对称提升，或多素数中国剩余及其界）并新增相应义务。
- **快速分支的错误类别、位置与相对计费的次序（cas/0.5/F08/T03；稀疏除法另见 cas/0.5/F08/T04）。** casxi-cas `docs/domains/cross-cutting/fast-arithmetic/contract.md` 的 Adoption 1 只固定快速分支的值，Errors and result states 一表只规定失败的计费优先于结果状态。契约没有写明快速分支是否以与所替代的经典运算相同的类别与位置（span）报告其定义域错误（`DivisionByZero`、`OutsideDomain`），以及相对第一次计费的次序是否相同；现有经典除法并不一致：有理数上的多项式除法在报告 `DivisionByZero` 之前计费一个单位，机器字素域上的多项式除法在任何计费或预留之前报告。由下一个规格版本或负责人决定，并写入 Adoption 与错误表。
- **阈值记录的位置与字段（cas/0.5/F08/T05）。** casxi-cas `docs/domains/cross-cutting/fast-arithmetic/contract.md` 的 Dispatch thresholds 要求阈值记录列出每个阈值的值与来源，却没有写明记录在哪里、有哪些字段、来源与临时标记怎样写，测试与审查因而没有可核对的对象。计划把记录格式留给 cas/0.5/F08/T05：由它确定记录的位置与字段（阈值、代码位置、值、来源即实测或保守默认值，以及临时标记），再由下一个规格版本或负责人写入 Dispatch thresholds。
- **分派能否读取限额或剩余工作量（cas/0.5/F08/T00 与 cas/0.5/F08/T03）。** casxi-cas `docs/domains/cross-cutting/fast-arithmetic/contract.md` 的 Terms 把尺寸分派定义为只按操作数规模选择分支，Scope 把 `Matrix::determinant` 在 Bareiss 内核与有理消元之间的选择排除在分派阈值之外。但多模行列式加入行列式的内核选择后，这一选择依赖请求限额与剩余工作量；系数域契约把它排除在确定性规则之外，上下文预算契约禁止迭代方法按工作计数作决定。契约仍没有写明快速路径的分派能否读取限额或剩余工作量。由下一个规格版本或负责人决定；采用约定属于 cas/0.5/F08/T00，分派的实现属于 cas/0.5/F08/T03，多模行列式（cas/0.5/F08/T02）加入内核选择时遵循同一决定。
- **半 GCD 的余因式（cas/0.5/F08/T03）。** casxi-cas `docs/domains/cross-cutting/fast-arithmetic/contract.md` 的 Division and GCD 与 Adoption 1 只确定首一 GCD。半 GCD 自然给出 Bézout 余因式，而多项式的扩展 GCD 返回欧几里得算法的余因式（多项式功能文档写明它们确定但在数学上不唯一），Hensel 提升所用的 `inverse_mod` 也经扩展欧几里得算法计算；若半 GCD 服务这些运算，“返回相同数学对象”的规则不能确定余因式。由下一个规格版本或负责人决定半 GCD 能否服务 `extended_gcd` 与 `inverse_mod`；若能，它返回欧几里得算法的余因式，还是由次数界唯一确定的余因式。
- **横切域索引中快速算术的两处旧文字（域索引的维护者，第一批迁移的集成）。** casxi-cas `docs/domains/cross-cutting/README.md` 的 Fast arithmetic 一节写“a zero modulus, or moduli with a common factor, on the fast path of Chinese remaindering is `OutsideDomain`”，而 `docs/domains/cross-cutting/fast-arithmetic/contract.md` 的错误表写“A modulus that is not positive”；同一节的描述把稀疏多项式的堆算法写成只求“products and quotients”，而契约的 Sparse polynomials 写乘积、商与余式。这只改索引的文字，不改规格：由负责人（域索引的维护者）在第一批迁移的集成中把前者改为“a modulus that is not positive”，并可把后者改为“products, quotients and remainders”；没有计划任务承担。

## 实施结果引用

本提案不是预先填写的 PASS。规格、实现、证明与门控的实际结果只在 [0.5 阶段状态](../../progress/archive/cas-0.5.md) 及其执行记录中维护。
