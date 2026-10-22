# CAS-FAST-001：渐近快速算术的规格

- 提案 ID / 当前版本：`CAS-FAST-001` / 1；修改语义时递增版本，并在“版本 N 的差异”中描述。迁移到 casxi-cas 不是新版本。
- casxi-cas 位置（唯一来源）：`docs/domains/cross-cutting/fast-arithmetic/` 的 `requirements.md`、`specification.md`、`proof.md` 与 `contract.md`；Lean 规格 `Casxi.Spec.FastArithmetic`；域索引 `docs/domains/cross-cutting/README.md`。
- 功能 / CAP：`cas.algebra.integers`、`cas.algebra.factorization` 与 `cas.algebra.polynomials` 的快速路径（不单独对应 CAP）；规格模块登记在 `cas.algebra.integers` 下。
- 功能任务 / 证明任务：cas/0.5/F08/T00–T06；cas/0.5/V09/T00–T03（[0.5 阶段计划](../../plans/cas-0.5.md#cas05f08-渐近快速算术) 的 cas/0.5/F08 与 [cas/0.5/V09](../../plans/cas-0.5.md#cas05v09-渐近快速算术)）。任务状态只维护在 [0.5 阶段状态](../../progress/projects/cas-0.5.md)。
- 提案工作状态：IN PROGRESS（版本 1 的规格已交付，登记在 casxi-cas `verification/targets.json` 的 `specifications` 中，由门构建并审计；机器字素域、中国剩余、有理重建、多模方法与稠密/稀疏快速算法的实现属于 cas/0.5/F08，精化证明属于 cas/0.5/V09/T01–T03）。
- 迁移说明：版本 1 的需求、规格设计与证明方案全文，见本文件在 casxi-build 提交 `566c568` 的版本（`git show 566c568:docs/proposals/cas-fast-arithmetic.md`）；自 casxi-cas 合并提交 `__MERGE__` 起，这些内容只在 casxi-cas 维护。
- 流程依据：[CAS 证明驱动开发规范](../governance/cas-proof-development.md) 与 [CAS 形式化验证契约](../architecture/cas-formal-verification.md)；证明工程与固定工具见 casxi-cas 的 `docs/formal-verification.md`。需求依据中留在本仓库的是 [0.5 阶段计划](../../plans/cas-0.5.md#cas05f08-渐近快速算术) 对 cas/0.5/F08 的要求、[横切前置工程](../research/cas-target/x-cross-cutting.md) 与 [ADR-0010](../decisions/0010-cas-foundations-and-formal-verification.md)；功能文档与既有代码的依据见 casxi-cas `requirements.md` 的 Sources。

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
| FA-R08 | `docs/domains/cross-cutting/fast-arithmetic/requirements.md#fa-r08` | cas/0.5/F08/T02（多模 GCD、结式、行列式与线性方程组；坏素数注入测试与 `resources` 用例）；现有 `src/algebra/factorization/modular.rs` | cas/0.5/V09/T00（规格）；cas/0.5/V09/T03 / `multimodular` |
| FA-R09 | `docs/domains/cross-cutting/fast-arithmetic/requirements.md#fa-r09` | cas/0.5/F08/T02（同上） | cas/0.5/V09/T00（规格）；cas/0.5/V09/T03 / `multimodular`（义务 `determinant-resultant-bound` 的承担任务见 [待处理事项](#待处理事项)） |
| FA-R10 | `docs/domains/cross-cutting/fast-arithmetic/requirements.md#fa-r10` | cas/0.5/F08/T01（机器字素域运算）；`src/algebra/factorization/finite.rs` 的 `u32` 域已存在 | cas/0.5/V09/T00（规格）；cas/0.5/V09/T01 的提取资格按计划包含机器字素域运算；本组件没有目标，`finite::Field` 的运算由 cas/0.5/V00 的试点目标 `prime-field`（属于系数域）证明 |
| FA-R11 | `docs/domains/cross-cutting/fast-arithmetic/requirements.md#fa-r11` | cas/0.5/F08/T05（阈值记录格式与来源标注）、cas/0.5/F08/T03（分派）；全回归为 cas/0.5/F08/T06 | cas/0.5/V09/T00（规格）；cas/0.5/V09/T02 / `fast-multiplication`、`fast-division-gcd`；阈值记录只测试 |
| FA-R12 | `docs/domains/cross-cutting/fast-arithmetic/requirements.md#fa-r12` | cas/0.5/F08/T04（堆算法及其性质测试） | 不在 cas/0.5/V09 的证明范围内：只测试，由 cas/0.5/F08/T04 的性质测试验收 |
| FA-R13 | `docs/domains/cross-cutting/fast-arithmetic/requirements.md#fa-r13` | cas/0.5/F08/T01–T04（全部入口的 `resources` 用例） | cas/0.5/V09/T00（规格）；各目标的义务 `charges`：cas/0.5/V09/T02（`fast-crt-reconstruction`、`fast-multiplication`、`fast-division-gcd`）与 cas/0.5/V09/T03（`multimodular`） |

## 证明目标映射

名称是 casxi-cas `proof.md` 的计划目标与义务（front matter 的 `planned`），登记到 `verification/targets.json` 时沿用，不改名；义务所关联的需求、陈述与所精化的定理见 `proof.md` 的同名小节。版本 1 只给出四个目标名；义务名在迁移时按 casxi-cas 的命名写出，承担任务按版本 1 的证明方案（留给 cas/0.5/V09/T02 的义务 (1)–(8) 与留给 cas/0.5/V09/T03 的义务 (1)–(3)）与计划行归属。提取根在 cas/0.5/V09/T01 按实际入口确定。

| 目标或义务（casxi-cas 名称） | 状态 | 承担任务 | 备注 |
| --- | --- | --- | --- |
| 目标 `fast-crt-reconstruction` | planned | cas/0.5/V09/T01（提取资格）、cas/0.5/V09/T02（新增目标与精化证明） | FA-R01、FA-R02、FA-R13 |
| `crt-solution` | planned | cas/0.5/V09/T02 | FA-R01 |
| `reconstruction-reference` | planned | cas/0.5/V09/T02 | FA-R02；版本 1 的义务 (6)：分离条件下扩展欧几里得重建的完备性，以及分离条件不成立时返回定义域错误而非候选 |
| `charges` | planned | cas/0.5/V09/T02 | FA-R13 |
| 目标 `fast-multiplication` | planned | cas/0.5/V09/T02 | FA-R03、FA-R04、FA-R05、FA-R11、FA-R13 |
| `karatsuba-product` | planned | cas/0.5/V09/T02 | FA-R03、FA-R11 |
| `kronecker-product` | planned | cas/0.5/V09/T02 | FA-R04；版本 1 的义务 (2)（装包基大于乘积系数的界）与 (7)（有符号系数） |
| `ntt-product` | planned | cas/0.5/V09/T02 | FA-R05；版本 1 的义务 (8) 中蝶形实现精化到 `intt` 的部分 |
| `ntt-parameters` | planned | cas/0.5/V09/T02 | FA-R05；版本 1 的义务 (1) 与 (8) 中的 $p \nmid n$；常量证明可能需要大量 `norm_num` 计算，版本 1 要求在 cas/0.5/V09/T01 的提取试验中衡量 |
| `charges` | planned | cas/0.5/V09/T02 | FA-R13 |
| 目标 `fast-division-gcd` | planned | cas/0.5/V09/T02 | FA-R06、FA-R07、FA-R11、FA-R13 |
| `newton-division` | planned | cas/0.5/V09/T02 | FA-R06、FA-R11；版本 1 的义务 (3) |
| `half-gcd` | planned | cas/0.5/V09/T02 | FA-R07、FA-R11；版本 1 的义务 (4) |
| `charges` | planned | cas/0.5/V09/T02 | FA-R13 |
| 目标 `multimodular` | planned | cas/0.5/V09/T03 | FA-R08、FA-R09、FA-R13 |
| `method-skeleton` | planned | cas/0.5/V09/T03 | FA-R08 |
| `gcd-verification` | planned | cas/0.5/V09/T03 | FA-R09；版本 1 留给 cas/0.5/V09/T03 的义务 (1)（坏素数理论） |
| `linear-verification` | planned | cas/0.5/V09/T03 | FA-R09；版本 1 留给 cas/0.5/V09/T03 的义务 (2) |
| `determinant-resultant-bound` | planned | 见 [待处理事项](#待处理事项) | FA-R09；版本 1 的义务 (5)，列在 cas/0.5/V09/T02 之下 |
| `charges` | planned | cas/0.5/V09/T03 | FA-R08、FA-R13；版本 1 留给 cas/0.5/V09/T03 的义务 (3)（组合中 `runFrom` 的计费与真实调用者的 `Context` 对应） |
| `proof.md` Mutants 表的 11 个变异 | planned | 所属目标的任务 | 与版本 1 列出的 11 项变异负例逐项对应 |
| 目标 `prime-field` | 已登记，在 required 门中 | cas/0.5/V00（试点目标） | FA-R10；属于系数域，不精化本规格 |
| `num-bigint` 与 `num-rational` 的库模型 | 已登记（可信边界） | cas/0.5/V00/T01 | 全部目标；多模合成经 `num-bigint` 的模型调用 |
| `src/algebra/factorization/modular.rs` 的 Hensel 提升与 `src/linear_algebra/matrix/elimination/integer.rs` 的 Bareiss 内核 | unclosed dependency | 未指派 | 见 [待处理事项](#待处理事项) |
| 稀疏多项式堆算法 | 只有测试（tests only） | cas/0.5/F08/T04 | FA-R12；不在 cas/0.5/V09 的证明范围内 |
| 阈值记录及其来源标注 | 只有测试（tests only） | cas/0.5/F08/T05 | FA-R11；不在 cas/0.5/V09 的证明范围内，由功能验收承担 |

规格模块 `Casxi.Spec.FastArithmetic` 由 cas/0.5/V09/T00 交付（版本 1）；它导入 `Casxi.Spec.Fields` 与 `Casxi.Spec.Polynomials`（CAS-FIELD-001），经前者使用 `Casxi.Spec.Context`（CAS-CTX-001），导入的定义改变时须重新构建并审计本规格。cas/0.5/V09/T00 在其依赖 cas/0.5/V02/T00 按 CAS-FIELD-001 版本 2 结案时随之结案；复用的 `Fraction` 等定义在该版本中经核对未变，本提案没有因此产生新版本（见 [0.5 阶段状态](../../progress/projects/cas-0.5.md)）。

## 版本

| 版本 | 日期 | casxi-cas PR / 合并提交 | 审查结论 | 历史记录 |
| --- | --- | --- | --- | --- |
| 1 | 2026-10-15 | [PR #31](https://github.com/erthoaers/casxi-cas/pull/31) / `b401d4b`；迁移到 `docs/domains/`（不是新版本）：PR #__PR__ / `__MERGE__` | 独立审查（规格忠实性与 Lean 严谨性两种视角）结论为接受，主要修订：有理重建改为三值结果（分数、无分数、定义域外），只在分离条件成立时要求“无分数”可靠，不满足即定义域外；现有 `crt`（接受不互素的模数并返回 `inconsistent` 状态）不再列为 FA-R01 的入口；补上逆变换与数论变换参数的见证。`FastArithmetic.lean` 登记 86 个定理，由门构建并做公理审计 | [地基组件的规格](../../progress/history/cas/2026-10-14-component-specs.md) |

## 待处理事项

- **`determinant-resultant-bound` 的承担任务。** 版本 1 把行列式与结式候选的界（实现若用 Hadamard 界而非规格的界，须证明其界不弱于规格的前提）列为留给 cas/0.5/V09/T02 的义务 (5)，而该义务所在的目标 `multimodular` 由 cas/0.5/V09/T03 新增。登记目标 `multimodular` 时确定由哪个任务闭合它。
- **未指派的未闭合依赖。** casxi-cas `src/algebra/factorization/modular.rs` 的 Hensel 提升与 `src/linear_algebra/matrix/elimination/integer.rs` 的 Bareiss 内核在被证明前是未闭合依赖（casxi-cas `proof.md` 的 Unclosed dependencies）；版本 1 的证明方案没有为它们指派任务。

## 实施结果引用

本提案不是预先填写的 PASS。规格、实现、证明与门控的实际结果只在 [0.5 阶段状态](../../progress/projects/cas-0.5.md) 及其执行记录中维护。
