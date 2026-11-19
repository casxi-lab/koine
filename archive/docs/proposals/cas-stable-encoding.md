# CAS-ENC-001：稳定值编码的规格

- 提案 ID / 当前版本：`CAS-ENC-001` / 3；修改语义时递增版本，并在“版本 N 的差异”中描述。迁移到 casxi-cas 不是新版本。差异见 [版本 3 的差异](#版本-3-的差异) 与 [版本 2 的差异](#版本-2-的差异)；审查见 [版本 3 的审查](#版本-3-的审查) 与 [版本 2 的再审与修改](#版本-2-的再审与修改)，决定的来历见 [版本 3 的决定](#版本-3-的决定) 与 [版本 2 的决定](#版本-2-的决定)。
- casxi-cas 位置（唯一来源）：`docs/domains/cross-cutting/stable-encoding/` 的 `requirements.md`、`specification.md`、`proof.md` 与 `contract.md`；Lean 规格 `Casxi.Spec.Encoding`；域索引 `docs/domains/cross-cutting/README.md`（使用者一侧见 `docs/domains/interchange/README.md` 的 Stable value encoding 一节）。
- 功能 / CAP：`cas.environment.sessions`、`cas.core.exact-arithmetic`、`cas.algebra.polynomials` 与 `cas.linear-algebra.exact-matrices`；稳定编码本身由 cas/0.5/F07 新增，不单独对应 CAP。
- 功能任务 / 证明任务：cas/0.5/F07/T00–T08；cas/0.5/V08/T00–T03（[0.5 阶段计划](../../plans/archive/cas-0.5.md#cas05f07-稳定值编码) 的 cas/0.5/F07 与 [cas/0.5/V08](../../plans/archive/cas-0.5.md#cas05v08-稳定值编码)）；嵌套值的释放、复制与显示不依赖原生递归深度另属 cas/0.5/F05/T01。编码器、解码器、内容摘要与快照格式的实现属于 cas/0.5/F07，提取与精化证明属于 cas/0.5/V08/T01–T03（原子在 T01–T02，存储值的结果类别与快照在 T03）。验收依赖 cas/0.5/V02/T00（有理数、位宽与计费）与 cas/0.5/V06/T00（字符串、列表、成本与环境）。任务状态只维护在 [0.5 阶段状态](../../progress/archive/cas-0.5.md)。
- 提案工作状态：IN PROGRESS（版本 3 已接受：按用户决定 8 修订原子成本，在 casxi-cas 分支 `verify/encoding-name-measure` 上提出并审查，与 cas/0.5/F05/T01 一起经 [PR #58](https://github.com/erthoaers/casxi-cas/pull/58) 合并（`e4449b6`），见 [版本 3 的差异](#版本-3-的差异)、[版本 3 的审查](#版本-3-的审查) 与 [执行记录](../../progress/history/cas/2026-10-25-f04-f06-t01.md#cas-enc-001-版本-3-的审查)；版本 2 经 [PR #51](https://github.com/erthoaers/casxi-cas/pull/51) 合并（`9c108ee`），审查见 [CAS-ENC-001 版本 2](../../progress/history/cas/2026-10-18-stable-encoding-spec-v2.md)）。
- 迁移说明：版本 1–2 的需求、规格设计与证明方案全文，见本文件在 casxi-build 提交 `566c568` 的版本（`git show 566c568:docs/proposals/cas-stable-encoding.md`，为版本 2 的全文；版本 1 的最后全文在提交 `77efee0`）；自 casxi-cas 合并提交 `f2450a6` 起，这些内容只在 casxi-cas 维护。
- 流程依据：[CAS 证明驱动开发规范](../governance/cas-proof-development.md) 与 [CAS 形式化验证契约](../../../docs/architecture/cas-formal-verification.md)；证明工程与固定工具见 casxi-cas 的 `docs/formal-verification.md`。需求依据中留在本仓库的是 [0.5 阶段计划](../../plans/archive/cas-0.5.md#cas05f07-稳定值编码) 对 cas/0.5/F07 与 cas/0.5/V08 的要求与 [ADR-0010](../../../docs/decisions/0010-cas-foundations-and-formal-verification.md)；所依赖规格的记录为 [CAS-COLL-001](cas-collections.md)（`Casxi.Spec.Collections`）与 [CAS-FIELD-001](cas-coefficient-fields.md)（`Casxi.Spec.Fields`，只复用分数及其解释、`ratBits` 与 `chargeMany`）。

## 需求索引

需求在 casxi-cas 的 `docs/domains/cross-cutting/stable-encoding/requirements.md` 中定义，编号不重排、不复用；本节只做索引。Lean 对应见 `specification.md` 的同名小节，证明路径见 `proof.md`。各需求的 Lean 陈述由 cas/0.5/V08/T00 交付；下表列出实现、测试与证明的承担任务，各义务见 [证明目标映射](#证明目标映射)。功能验收为 cas/0.5/F07/T08。库自 cas/0.5/F05/T01 起有字符串与列表的集合值类型 `Text` 与 `List`，它们的编码器、解码器与精化仍为计划，随 cas/0.5/F07/T05 与 cas/0.5/V08/T03 加入（casxi-cas `requirements.md` 写作 “Their encoder, decoder and refinement (planned) follow the collection-value types `Text` and `List`”）。需求范围之外的部分（casxi-cas `requirements.md#scope`）的承担任务：其余数据型与结果型为 cas/0.5/F07/T05，版本兼容规则为 cas/0.5/F07/T02；具体计费量随实现确定，规格只要求计费表不依赖 `maxWork`；解码器计费的线性上界由 cas/0.5/F07/T04 写入模式文档，其中数据值解码器计费的线性上界由 cas/0.5/V08/T02 证明，存储值与快照解码器的上界以及编码器计费的上界见 [待处理事项](#待处理事项)；摘要的抗碰撞性列入可信边界。

| 需求 ID | casxi-cas 位置 | 功能任务 | 证明任务 / 目标 |
| --- | --- | --- | --- |
| ENC-R01 | `docs/domains/cross-cutting/stable-encoding/requirements.md#enc-r01` | cas/0.5/F07/T00（分类表）、cas/0.5/F07/T01（规范形修正）、cas/0.5/F07/T05（其余类型的扩展）、cas/0.5/F07/T08（每类往返测试与固定向量） | cas/0.5/V08/T01–T02 / `stable-encoding`（原子）；cas/0.5/V08/T03（存储值的结果类别） |
| ENC-R02 | `docs/domains/cross-cutting/stable-encoding/requirements.md#enc-r02` | cas/0.5/F07/T03（编码器）、cas/0.5/F07/T08（固定向量） | cas/0.5/V08/T01–T02 / `stable-encoding`（原子）；cas/0.5/V08/T03（存储值） |
| ENC-R03 | `docs/domains/cross-cutting/stable-encoding/requirements.md#enc-r03` | cas/0.5/F07/T02（模式文档与版本规则）、cas/0.5/F07/T04（解码器）、cas/0.5/F07/T08（固定向量） | cas/0.5/V08/T01–T02 / `stable-encoding`（数据值）；cas/0.5/V08/T03（存储值与快照） |
| ENC-R04 | `docs/domains/cross-cutting/stable-encoding/requirements.md#enc-r04` | cas/0.5/F07/T03、cas/0.5/F07/T04、cas/0.5/F07/T08（每类往返测试） | cas/0.5/V08/T01–T02 / `stable-encoding` |
| ENC-R05 | `docs/domains/cross-cutting/stable-encoding/requirements.md#enc-r05` | cas/0.5/F07/T04（解码器）、cas/0.5/F07/T08（固定向量与负例） | cas/0.5/V08/T02 / `stable-encoding` |
| ENC-R06 | `docs/domains/cross-cutting/stable-encoding/requirements.md#enc-r06` | cas/0.5/F07/T04（解码器、多项式的受检构造器与模糊测试）、cas/0.5/F07/T08（负例与深嵌套测试）；不依赖原生递归深度另见 cas/0.5/F07/T03、cas/0.5/F07/T07 与 cas/0.5/F05/T01 | cas/0.5/V08/T02 / `stable-encoding`；不依赖原生递归深度只有测试（`no-native-recursion`） |
| ENC-R07 | `docs/domains/cross-cutting/stable-encoding/requirements.md#enc-r07` | cas/0.5/F07/T04（解码器）、cas/0.5/F07/T08（新限额与资源用例） | cas/0.5/V08/T02 / `stable-encoding` |
| ENC-R08 | `docs/domains/cross-cutting/stable-encoding/requirements.md#enc-r08` | cas/0.5/F07/T05（各域的验证器与每类测试） | cas/0.5/V08/T03 / `stable-encoding` |
| ENC-R09 | `docs/domains/cross-cutting/stable-encoding/requirements.md#enc-r09` | cas/0.5/F07/T06（摘要与缓存键、标准测试向量） | cas/0.5/V08/T03 / `stable-encoding` |
| ENC-R10 | `docs/domains/cross-cutting/stable-encoding/requirements.md#enc-r10` | cas/0.5/F07/T07（快照格式、快照编码器与受检恢复入口、名称字节序的用例与快照测试） | cas/0.5/V08/T03 / `stable-encoding` |
| ENC-R11 | `docs/domains/cross-cutting/stable-encoding/requirements.md#enc-r11` | cas/0.5/F07/T03（`encodeChecked`、`encodeStoredChecked`）、cas/0.5/F07/T04（计费的线性上界常数）、cas/0.5/F07/T07（`encodeSnapshotChecked`）、cas/0.5/F07/T08（资源用例） | cas/0.5/V08/T02 / `stable-encoding`（数据值的入口）；cas/0.5/V08/T03（存储值与快照的入口） |
| ENC-R12 | `docs/domains/cross-cutting/stable-encoding/requirements.md#enc-r12` | cas/0.5/F07/T02（新增的错误种类）、cas/0.5/F07/T04（拒绝的种类与次序）、cas/0.5/F07/T08（错误种类用例） | cas/0.5/V08/T02 / `stable-encoding`；cas/0.5/V08/T03（存储值与快照） |

## 证明目标映射

规格 `Casxi.Spec.Encoding` 由 cas/0.5/V08/T00 交付（版本 1–3），登记在 casxi-cas `verification/targets.json` 的 `specifications` 中；它导入 `Casxi.Spec.Context`、`Casxi.Spec.Fields`（CAS-FIELD-001）与 `Casxi.Spec.Collections`（CAS-COLL-001），导入的定义改变时须重新构建并审计本规格。目标与全部义务名是 casxi-cas `proof.md` 中的计划名，迁移时由版本 2 的“证明目标”与“本规格之外的义务”按 casxi-cas 的命名写出；备注中的“义务 N”是 `566c568` 全文“本规格之外的义务”的编号，下文的历史各节按这一编号引用。义务 2 与义务 6 成为 casxi-cas `requirements.md#scope` 与 `contract.md#scope` 中“不在规格内、每次加入都改变规格”的范围，义务 8 成为 `contract.md#current-deviations` 的一行，义务 13 留在本记录（见 [待处理事项](#待处理事项)）。形式化验收要求目标 `stable-encoding` 进入 required 门并取得收据，变异负例全部被拒绝，公理审计只含标准公理、登记的无约束声明与经审查的可信项。

| 目标或义务（casxi-cas 名称） | 状态 | 承担任务 | 备注 |
| --- | --- | --- | --- |
| 目标 `stable-encoding` | 计划 | cas/0.5/V08/T01（登记与提取资格，在 cas/0.5/F07/T03 与 cas/0.5/F07/T04 之后）、cas/0.5/V08/T02（原子的精化）、cas/0.5/V08/T03（存储值的结果类别、快照与逐类型扩展） | ENC-R01 至 ENC-R12；先以原子的编码器与解码器模块为提取根，快照编码器、其受检入口与受检恢复入口随 cas/0.5/V08/T03 加入 |
| `atom-encoder` | 计划 | cas/0.5/V08/T02 | ENC-R01 至 ENC-R04 中关于原子的部分；编码器由 cas/0.5/F07/T03 交付 |
| `atom-decoder` | 计划 | cas/0.5/V08/T02 | ENC-R01、ENC-R03 至 ENC-R07 与 ENC-R12 中关于原子的部分；解码器由 cas/0.5/F07/T04 交付 |
| `atom-digest` | 计划 | cas/0.5/V08/T03 | ENC-R09；摘要由 cas/0.5/F07/T06 交付。原提案把关于原子的部分整体归 cas/0.5/V08/T02，计划行把“内容摘要只依赖规范编码”列在 cas/0.5/V08/T03，摘要的实现也不在 cas/0.5/V08/T01 的提取范围内 |
| `atom-context-forms` | 计划 | cas/0.5/V08/T02 | ENC-R11 中数据值的上下文入口与受检编码器；`Schedule` 的 `work_independent` 在精化时证明 |
| `error-kind-mapping` | 计划 | cas/0.5/V08/T02 | 义务 1；新增 `InvalidEncoding` 与 `VerificationFailure` 并在模式文档中写明映射属于 cas/0.5/F07/T02 |
| `charge-linear-bound` | 计划 | cas/0.5/V08/T02（数据值解码器）；存储值与快照解码器见 [待处理事项](#待处理事项) | 义务 5；线性上界常数由 cas/0.5/F07/T04 写入模式文档。“在分配之前计费”由代码审查与测试检查，不由精化检查 |
| `machine-word-arithmetic` | 计划 | cas/0.5/V08/T02 | 义务 7；以 `Limits.WordSized` 对应 |
| `context-limits-abstraction` | 计划 | cas/0.5/V08/T02 | 义务 9 |
| `field-polynomial-agreement` | 计划 | cas/0.5/V08/T02 或后续任务（原提案未逐项指派） | 义务 11；复用名称的复核已在 cas/0.5/V02/T00 结案后完成（见 [0.5 阶段状态](../../progress/archive/cas-0.5.md) 的 cas/0.5/V08/T00 一行），`termsPoly` 与库多项式解释的一致仍待证明 |
| `stable-snapshots` | 计划 | cas/0.5/V08/T03（在 cas/0.5/F07/T07 与 cas/0.5/F07/T08 之后） | 存储值与快照（含两阶段恢复）的精化，覆盖 ENC-R01 至 ENC-R03、ENC-R08、ENC-R10 至 ENC-R12 的相应部分；陈述见 casxi-cas `proof.md` |
| 字符串与列表的编码、解码与精化 | 计划 | cas/0.5/F07/T05；cas/0.5/V08/T03 | 义务 12；库自 cas/0.5/F05/T01 起有集合值类型 `Text` 与 `List`，编码器、解码器与精化仍为计划；casxi-cas `proof.md` 写作 “The encoder and decoder of strings and lists follow the collection-value types `Text` and `List` of the library”（`efc4fc6`）与 “The encoder, decoder and refinement of strings and lists extend the obligations type by type, over the library's `Text` and `List`”（`6fc9df4`） |
| `verifier-correctness` | 计划 | cas/0.5/V08/T03 | 义务 3；验证器随 cas/0.5/F07/T05 逐类加入，断言由各域的规格陈述 |
| `canonical-form-correction` | 计划 | cas/0.5/F07/T01（修正）；证明由对应域的规格承担，原提案未指派证明任务 | 义务 4 |
| `no-native-recursion` | 只有测试 | cas/0.5/F07/T03、cas/0.5/F07/T04、cas/0.5/F07/T07、cas/0.5/F07/T08（深嵌套测试）、cas/0.5/F05/T01（释放、复制与显示） | 义务 10；栈溢出不在精化的覆盖范围内，由测试与代码审查检查 |
| 前提 `Limits.WordSized` | 计划 | cas/0.5/V08/T02 | 精化模块中的前提（尚未定义）；内容见 casxi-cas `proof.md#stable-encoding` |
| `proof.md` Mutants 表的 49 个变异 | 计划 | 所属义务的承担任务 | 原提案的 47 项变异负例写在 cas/0.5/V08/T02 之下；迁移后每个变异归属一个义务，其中 13 个属于 `stable-snapshots`、1 个属于 `atom-digest`，随上表在 cas/0.5/V08/T03。版本 3 增加 `constant-name-uncounted` 与 `name-charged-at-read`，都属于 `atom-decoder`（cas/0.5/V08/T02），上述 13 个与 1 个不变 |
| `proof.md` Unclosed dependencies 的 10 项 | 未闭合依赖 | 多项式的受检构造器 cas/0.5/F07/T04；受检恢复入口 cas/0.5/F07/T07；验证器与 `NumberField::new` 随 cas/0.5/F07/T05 逐类加入 | 原提案的“遗留依赖”1–10；计划行 cas/0.5/V08/T00 要求解码所调用的遗留受检构造器随本组件一起证明，或登记为未闭合依赖 |
| 摘要函数的抗碰撞性 | 计划 | cas/0.5/V08/T03 | 可信假设，随摘要列入可信边界 |

## 版本

| 版本 | 日期 | casxi-cas PR / 合并提交 | 审查结论 | 历史记录 |
| --- | --- | --- | --- | --- |
| 1 | 2026-10-15 | [PR #31](https://github.com/erthoaers/casxi-cas/pull/31) / `b401d4b` | 首次独立审查（规格忠实性与 Lean 严谨性两种视角）不接受，修订后随地基组件规格合并，修订没有再审；2026-10-18 的独立再审 REJECT（阻塞 2 项、主要 6 项、次要 7 项） | [地基组件的规格](../../progress/history/cas/2026-10-14-component-specs.md)、[V02、V03 与 V08 规格的独立再审](../../progress/history/cas/2026-10-18-component-spec-rereview.md#v08稳定值编码) |
| 2 | 2026-10-19 | [PR #51](https://github.com/erthoaers/casxi-cas/pull/51) / `9c108ee`；迁移到 `docs/domains/`（不是新版本）：[PR #54](https://github.com/erthoaers/casxi-cas/pull/54) / `f2450a6` | 独立再审 ACCEPT WITH CHANGES（11 项次要裁定）；修改复核 ACCEPT WITH CHANGES（4 项次要意见）；最终核查 ACCEPT WITH CHANGES；所要求的修改都已写入，登记 197 个定理 | [CAS-ENC-001 版本 2](../../progress/history/cas/2026-10-18-stable-encoding-spec-v2.md)；设计阶段的决定见 [V08 版本 2 的设计决定](../../progress/history/cas/2026-10-18-component-spec-rereview.md#v08-版本-2-的设计决定)；迁移：[功能域文档第一批](../../progress/history/cas/2026-10-22-domain-docs-batch-1.md) |
| 3 | 2026-10-22 | [PR #58](https://github.com/erthoaers/casxi-cas/pull/58) / `e4449b6`（casxi-cas 分支 `verify/encoding-name-measure` 的 `ff185c0`（其提交说明由 `98a5d09` 的提交说明改正）、`fe4762f`、`98a5d09` 与 `ad6ae9f`，经 `70362f4` 并入 cas/0.5/F05/T01 的分支，与之在同一 PR 中合并） | 规格语义审查与范围评审（2026-10-22 至 2026-10-23）：首次审查的对象为 `fe4762f`，之后各轮复核的对象为 `ad6ae9f`（Lean 源与 `98a5d09` 相同）。首次审查 ACCEPT WITH CHANGES：主要 1 项（范围变更及其理由没有记录），次要 3 项（“每个多项式只计一次”的措辞、项的最小成本、名称的计费点没有见证）。之后经五轮修改与复核，各轮复核都为 ACCEPT WITH CHANGES：`98a5d09` 与 `ad6ae9f` 解决 3 项次要意见，`98a5d09` 的提交说明改正 `ff185c0` 关于定理“陈述与名称不变”的说法；复核另指出本记录草稿中两处定理分类不确切，已改正。余下的一项（主要）是把版本 3 写入本记录：由 casxi-build `e1443ea` 写入，2026-10-24 的记录复核确认已解决，结论 ACCEPT WITH CHANGES（次要 5 项）；2026-10-25 对 `691d52d` 的记录再复核 ACCEPT WITH CHANGES：5 项中不依赖 casxi-cas 合并的部分已解决，其余合并后写入，新增次要 2 项已改正；同日对 `5e7c9b0` 的第 2 轮记录再复核 ACCEPT WITH CHANGES：这 2 项已解决，依赖合并的部分仍延后，新增次要 2 项已改正；同日对 `aa8a761` 的第 3 轮记录再复核 ACCEPT WITH CHANGES：这 2 项已解决，依赖合并的部分仍延后，没有新增意见；同日对 `32908b1` 的第 4 轮记录再复核 ACCEPT WITH CHANGES：第 3 轮的一行与 `Casxi.Spec.Collections` 的说明已解决，依赖合并的部分（PR 与合并提交、执行记录与用户决定 28 的链接、截至线顶 `808b4cf` 重列的清单（已在合并提交 `e4449b6` 上复核，清单不变）、字符串与列表的写法）与该轮的一行一起写入，没有新增意见（见 [版本 3 的审查](#版本-3-的审查)）；登记 198 个定理 | [语法匹配器、字符串列表与元组、无误差变换及其提取目标](../../progress/history/cas/2026-10-25-f04-f06-t01.md#cas-enc-001-版本-3-的审查) |

原提案头部的版本摘要：版本 1（`Encoding.lean`，97 个登记定理）经 2026-10-18 独立再审为不接受；版本 2 逐条回应再审的 15 项裁定，差异见下文“版本 2 的差异”。版本 2 的独立再审（同日）结论为接受附修改，11 项次要裁定所要求的修改已写入，修改复核要求的四处修改也已写入，见“版本 2 的再审与修改”。版本 1 的需求为 ENC-R01–R11，ENC-R12（错误种类与检查次序）自版本 2 起。原提案“独立规格与设计”中的计数与可行性说明只记录在本仓库：版本 2 登记 197 个定理，即模块中以 `theorem` 声明的全部公开定理，按源文件次序登记（Lean 自动生成的声明与 `Prop` 结构的字段不计）；`private` 辅助引理 253 个；规格写出前以编译通过的探针核对了分类型的字段读取、两阶段快照解码、多项式项的往返、单调性与上下文的成功条件。

下文历史各节按 `566c568` 全文引用其小节与编号。“需求与非目标”与需求表的内容现在在 casxi-cas `requirements.md`；头部“需求依据”中的 casxi-cas 部分与“责任仓库 / 支持配置”在 `requirements.md#sources` 与 `requirements.md#configurations`（计划与 ADR-0010 留在本记录的流程依据）；“复用的定义”在 `specification.md#dependencies`；“数学语义”“值分类”“接收限额与度量”“编码格式”与“字段读取”在 `specification.md#model`，其中的规则在 `contract.md`；“解码器与检查次序”在 `contract.md#per-class-checks`、`contract.md#decoder-budget` 与 `contract.md#check-order`；“错误与状态”在 `contract.md#error-mapping`、`contract.md#charges-and-bounds`、`specification.md#context-forms` 与 `specification.md#the-codec-and-the-value-decoders`；“修改集合”在 `contract.md#effects`；“位宽”在 `contract.md#machine-words` 与 `specification.md#widths-and-quantifiers`，`Limits.WordSized` 在 `proof.md#stable-encoding` 的前提中；“可证明设计与提取风险”在 `proof.md#qualification` 与 `contract.md#extractability`；“影响闭包”“证明目标”与“变异负例”在 `proof.md#stable-encoding` 与 `proof.md#mutants`；“遗留依赖”在 `proof.md#unclosed-dependencies`；“本规格之外的义务”的编号与 casxi-cas 名称的对应见 [证明目标映射](#证明目标映射)。

## 版本 2 的差异

版本 2 改写 `Encoding.lean` 的大部分定义与陈述，须作为新规格整体再审。下表逐条对应 2026-10-18 再审复核者的裁定（阻塞 2 项、主要 6 项、次要 7 项）。

| 再审裁定 | 严重度 | 版本 2 的改动 | 涉及的定义与定理 |
| --- | --- | --- | --- |
| R1 `decode`/`decodeStored` 没有按值的字节总量 | 阻塞 | 解码器带节点与字节两项预算，字节预算像节点预算一样传给后续成员、项与绑定。<br>- 按值的字节上限为 `maxSymbolicBytes`（R2 引入），字符串与列表另受环境总量约束。<br>- 字节度量是 V06 的 `Collections.cost`（R7），并进入 `Fits`。<br>- 已知标签先查最小成本；乘以最小成本的预检以除法形式实现（义务 7）。<br>- 证明往返、可靠性、消耗的预算恰等于成本（`decodeValue_sound`）与 `decode_cost`。<br>- 见证：字符串列表在字节总量处对任意后缀被拒，在总量内被接受。<br>- `max_symbolic_bytes` 进入限额对应。<br>- 字节度量是库的逻辑估计，不计没有正次数项的多项式的变量名。矩阵维数在 $2^{64} - 1$ 以内时，被接受的值与快照的编码长度因此只以约两倍的成本加 `maxNodes`·`maxInputBytes`（快照为 `maxEnvironmentNodes`·`maxInputBytes`）为界，见“接收限额与度量”；这一条按版本 2 再审的裁定只改文档。 | `Budget`、`charge`、`minCost`、`Value.cost`、`topBudget`、`Fits`、`decodeValue`、`decodeManyWith`、`decodeBinding`、`decode_cost`、`decode_collection_cost`、`decodeValue_budget_exhausted`、`bytes_total_witness` |
| R2 文档规定的按项接收限额被环境总量取代 | 阻塞 | 新增限额记录 `Limits extends Context.Limits`，含八个字段与默认值。<br>- `classFits` 逐项就是库的接收检查：有理数用 `number::validate`；多项式用 `check_input`（变量名、次数、项数、系数位宽，指数与零常数只计成本）；矩阵用 `Matrix::validate`（维数、格数不超过 `max_matrix_cells` 与分配上限中较小者、显示估计）。<br>- 往返与可靠性对这些限额的确切合取陈述。<br>- 见证：默认限额下 $x^{255}$、 $x^{256}$ 接受， $x^{257}$ 拒绝； $256 \times 0$ 接受， $257 \times 0$ 与 $0 \times 257$ 拒绝；每值节点上限独立于环境总量；版本 200 下 129 个绑定拒绝；3 位下 $x^8$ 接受。<br>- 文档的接收限额都在解码器内。`maxParseDepth` 不再用于值的嵌套，见下文嵌套深度一段。<br>- 其余字段不属于第一批数据型的接收检查：`max_exponent`、`max_symbolic_depth`、`max_domain_conditions` 与各类 scratch 限额。`Value::check` 对数、多项式与矩阵只调用 `number::validate`、`check_input` 与 `storage_cost`（`encode.rs:315-415`），scratch 限额只在计算时适用（`sessions.md:346-347`）。<br>- 原义务 8 关闭，余下部分见义务 7 与 9。 | `Limits`、`Limits.default`、`allocCells`、`Atom.classFits`、`decodeValue_*_over`、`decodeTerms_degree_over`、`decodeEntries_text_over`、`decodeSnapshot_count_over`、`default_edges`、`decode_limits` |
| R3 整数限额是 255 进制数位数 | 主要 | `NatFits B n := n.size ≤ B`；`FractionFits` 以 V02 的 `ratBits` 陈述，并证明等价于分子与分母的位长。<br>- 解码先以 $\lceil B/7 \rceil$ 封顶数位数，再装配并精确比较。<br>- 见证： $2^{4094}$ 与 $2^{4096} - 1$ 在 4,096 位下接受， $2^{4096}$ 拒绝；3 位下 2 接受。这些见证以一般的位长引理实例化，不用 `set_option`。<br>- 删除 ENC-R07 中借用字面量预检的理由。 | `NatFits`、`natFits_iff`、`bitCap`、`digitCount_le_bitCap`、`readCapped`、`decodeInt`、`decodeFraction`、`FractionFits`、`fractionFits_iff`、`ratBits_interpret`、`decodeFraction_digits_over`、`decodeValue_rat_digits_over`、`default_edges` |
| R4 快照字节量不是文档的总量 | 主要 | 删除整段输入的长度检查。<br>- 快照的聚合量定义为 V06 的 `Env.cost`，原子成本取库的估计（见 R7）；绑定数对照 `maxEnvironmentBindings`。<br>- `EnvWithin` 的每一条注明依据，并证明空环境、V06 `assign` 加会话的逐绑定检查、以及 `remove` 与 `clear` 保持它。<br>- 证明在 L 内的 V06 环境的快照（值规范化后）在 L 下被接受并解码回该环境，以及其逆。<br>- 改正 ENC-R10 与原义务 8 中“更严格”的说法。 | `Snapshot.cost`、`Snapshot.Fits`、`EnvWithin`、`Snapshot.ofEnv`、`decodeSnapshot_aggregate`、`decodeSnapshot_ofEnv`、`ofEnv_toEnv`、`ofEnv_lookup`、`cost_ofEnv`、`toEnv_within`、`envWithin_empty`、`envWithin_assign`、`envWithin_sublist`、`env_witness`、`snapshot_measure_witness` |
| R5 没有错误种类与检查次序 | 主要 | 解码器返回 `Except Rejection`，区分 `invalid`、`resourceLimit` 与 `unverified`。<br>- 次序写入 ENC-R12：自左向右的第一个失败检查；字段内格式、规范性先于限额；数位上限是唯一的例外，以字段自身的种类拒绝；已知标签先查最小成本；声明大小先于元素；验证在全部格式与限额检查之后。<br>- 以定理陈述：<br>（1）规范编码从不 `invalid`，超限的规范值是 `ResourceLimit`；<br>（2）单调性：不是 `ResourceLimit` 的结果在更大的限额下不变，`invalid` 因此在任何限额下都不被接受，`ResourceLimit` 在更小的限额下保持；<br>（3）超限的声明对任意后缀是 `ResourceLimit`；<br>（4）未知格式字节在任何限额下 `invalid`。<br>- （1）（2）（4）对 `decode`、`decodeStored`、`decodeSnapshot` 都有定理；（3）只在值级（`decodeValue` 一级对任意后缀陈述，经 `decode` 即可实例化）与快照级陈述，没有存储值级的定理。快照的（1）要求快照良构（`decodeSnapshot_encode_ne_invalid` 带前提 `s.WF`）；存储值与快照的“`ResourceLimit` 在更小的限额下保持”是 `decodeStored_mono` 与 `decodeSnapshot_mono` 的直接推论，以不登记的辅助引理证明。<br>- 上下文形式把限额拒绝报告为 `failure resourceLimit`，排在上下文失败之后。<br>- 每种拒绝与次序各有见证；改写“错误与状态”与原义务 1。 | `Rejection`、`readDigits`、`readField`、`decode_encode_ne_invalid`、`decode_encode_over`、`decode_mono`、`decode_invalid_everywhere`、`decode_resourceLimit_anti`、`decodeStored_mono`、`decodeStored_invalid_everywhere`、`decodeSnapshot_mono`、`decodeSnapshot_invalid_everywhere`、`Outcome`、`runIn_ofDec`、`kinds_witness` |
| R6 快照绑定只带普通值 | 主要 | 快照绑定改为名称加 `Stored`（类别字节加载荷）。<br>- `decodeSnapshot` 接收验证器，分两个阶段：第一阶段 `readSnapshot` 完成全部绑定与多余字节的格式与限额检查，通过之后才重验全部可验证绑定。<br>- 对良构、规范的快照，结果恰为“在限额内且通过验证为该快照，在限额内但验证失败为 `unverified`，否则为 `ResourceLimit`”，`_over` 与 `_unverified` 是它的推论。<br>- 结果只是快照，未验证绑定的名称由 `Snapshot.unverified` 给出。<br>- 见证含验证失败而被拒的快照，以及验证失败在前、超限绑定在后时结果为 `ResourceLimit` 的快照。 | `Snapshot`、`encodeBinding`、`decodeBinding`、`readSnapshot`、`decodeSnapshot`、`Snapshot.Verified`、`Snapshot.unverified`、`decodeSnapshot_encodeSnapshot`、`decodeSnapshot_over`、`decodeSnapshot_unverified`、`snapshot_witness` |
| R7 未使用 V06 依赖 | 主要 | 字符串与列表就是 V06 `Collections.Value` 的构造：`Value.toCollections` 单射，`Value.ofCollections` 为逆，像良构。<br>- 原子类型改名为 `Atom`，即 V06 的参数 α；`Value.ofCollections` 对元组、记录、关联表与数组给出“无”。<br>- 字符串是 `List Char`，编码为其 UTF-8，并以已验证的校验拒绝非法序列。<br>- 成本定义为 V06 的 `Collections.cost` 在 `atomCosting` 下的值。<br>- 快照对应 V06 的 `Env`（名称为 `String`，版本为 `u64`），并证明 L 内的 V06 环境往返（与 R4 一起）。<br>- 字符串与列表的规则只以 V06 与 `sessions.md` 为依据，其实现与精化见义务 12。<br>- 删除原义务 3（UTF-8 留给 F05）与原义务 6（标识符语法）。 | `Atom`、`Value.toCollections`、`ofCollections_toCollections`、`toCollections_ofCollections`、`toCollections_injective`、`wellFormed_toCollections`、`atomCosting`、`cost_str`、`cost_list`、`decodeUtf8`、`utf8_witness`、`Snapshot.toEnv`、`decodeSnapshot_ofEnv` |
| R8 同值没有联系到 Mathlib 对象 | 主要 | 新增 `Meaning` 与 `Value.interp`：<br>- 有理数到 $\mathbb{Q}$；<br>- 多项式到变量名与 `Polynomial ℚ`；<br>- 矩阵到形状与 `Matrix (Fin r) (Fin c) ℚ`；<br>- 字符串与列表如 R7。<br><br>`Same` 改为解释相等，并证明它等价于规范形相等、规范化保持解释、解释在规范值上单射且满射。<br>多项式改为稀疏项表（与库只存非零系数一致，成本按项而不是按次数增长），并在本提案记录这一选择。与 V02 多项式解释的连接见义务 11。 | `Meaning`、`termsPoly`、`matInterp`、`Value.interp`、`Same`、`interp_canonicalize`、`interp_injective`、`same_iff_canonicalize`、`exists_canonical`、`meaning_witness` |
| R9 快照编码也能作为数据值与存储值解码 | 次要 | 快照格式字节 `32`，与标签 `0`–`4` 和类别字节 `16`–`18` 不相交。证明三个解码器两两拒绝对方的输出，并更新快照的固定向量。 | `formatSnapshot`、`decode_encodeSnapshot`、`decodeStored_encodeSnapshot`、`decodeSnapshot_encode`、`decodeSnapshot_encodeStored` |
| R10 “读元素之前检查”只对列表头对任意后缀陈述 | 次要 | 对每个声明的大小给出一般定理：超出限额时对任意后缀为 `ResourceLimit`。值级的定理对任何剩余预算成立，不以该类的最小成本已通过为前提。<br>- 覆盖：项数、次数、矩阵维数、格数与显示估计（框架与逐项累计）、成员数、字符串与名称长度、整数数位数（字段级与值级）、已知标签的最小成本、快照绑定数及其最小成本、绑定名称长度。<br>- 环境版本与绑定数超出时对任意后缀为 `invalid`。<br>- 快照不再有整段长度检查（R4）。 | `readCapped_encodeNat`、`readField_encodeNat`、`decodeFraction_digits_over`、`decodeValue_rat_digits_over`、`decodeValue_budget_exhausted`、`decodeValue_str_length_over`、`decodeValue_list_count_over`、`decodeValue_poly_name_over`、`decodeValue_poly_terms_over`、`decodeTerms_degree_over`、`decodeValue_matrix_dimension_over`、`decodeValue_matrix_cells_over`、`decodeValue_matrix_text_over`、`decodeEntries_text_over`、`decodeSnapshot_version_unreachable`、`decodeSnapshot_count_unreachable`、`decodeSnapshot_count_over`、`decodeSnapshot_count_budget`、`decodeBinding_name_over` |
| R11 接受不可达的快照状态 | 次要 | 采用不变量：`Snapshot.WF` 与 `decodeSnapshot` 要求绑定数不超过版本号。<br>- 绑定数以 `readField .invalid 版本号` 读取，大于版本号时，不论数位多少，在读任何绑定之前即为 `invalid`；环境版本同样以 `invalid` 对照 $2^{64} - 1$。<br>- 证明 V06 的 `assign` 保持该不变量。<br>- `snapshot_witness` 改用版本 2，并加入版本 1 带两个绑定与版本 0 带一个绑定的拒绝；`default_edges` 的 129 个绑定用版本 200。 | `Snapshot.WF`、`readField`、`decodeSnapshot_count_unreachable`、`decodeSnapshot_version_unreachable`、`assign_length_le`、`snapshot_witness` |
| R12 编码器的成本预检与计费 | 次要 | 新增 `encodeChecked`、`encodeStoredChecked`、`encodeSnapshotChecked`：先规范化，再对接收方限额预检，超出为 `ResourceLimit`；快照编码器对名称次序与可达性为 `invalid`。<br>- 三种编码器与三种解码器都有上下文形式，共用 `runIn` 及其安全定理：工作量不超过上限、限额不变、上下文失败优先。<br>- 计费表 `Schedule` 不依赖 `maxWork`。这一条与 `runIn_quiet` 给出成功条件，并使结果不随 `maxWork` 改变（`runIn_maxWork`，以及六个入口各自的 `*_maxWork` 定理）。<br>- 它们不排除“总是耗尽额度”的计费表：规格允许任意计费量，包括零计费表，以及对每个输入计费 $2^{64}$、在每个合法状态下都失败的计费表。排除后者的只有义务 5 的线性上界，它在本模块之外，由 V08/T02 证明。<br>- 受检编码器写出的字节在同一限额下解码为规范形；`context_kinds_witness` 给出上下文形式的 `unverified` 与 `invalid`。<br>- 计费量仍不在规格内，理由与线性上界见义务 5。 | `Schedule`、`encodeChecked_*`、`decodeStored_encodeStoredChecked`、`decodeSnapshot_encodeSnapshotChecked`、`encodeSnapshotChecked_error`、`runIn_*`、`encodeIn_value`、`encodeStoredIn_value`、`encodeSnapshotIn_value`、`decodeIn_value`、`decodeStoredIn_value`、`decodeSnapshotIn_value`、`context_kinds_witness` |
| R13 遗留受检构造器未列举，承诺的见证缺失 | 次要 | “遗留依赖”逐项列出解码器调用的构造器与检查、它们对应的规格谓词，写明规范性在任何规范化构造之前检查。<br>- 包括 `Matrix::validate` 与 `Value::check`。<br>- 新增多项式受检构造器与环境恢复入口，列为 F07/T04 与 F07/T07 的范围。<br>- 补 ENC-R01 的形状见证，以及 `decodeStored` 与 `decodeSnapshot` 的未知版本定理。<br>- `NumberField::new`（会做因式分解）：版本 1 把它列为现在就未闭合的依赖；版本 2 把它的证明或登记延后到 F07/T05，随数域元素的编码加入（遗留依赖 10）。这不是范围变更：V08/T00 的条款只涉及解码所调用的构造器，版本 1 与版本 2 的解码器都不解码数域元素，不调用它。 | `shape_witness`、`decodeStored_unknown_version`、`decodeSnapshot_unknown_version` |
| R14 “不需要溢出前提”漏了矩阵两维之积 | 次要 | “位宽”逐项列出预检中的乘积与和及其机器字形式：格数用 `checked_mul`；乘以最小成本的预检用除法形式；累计用 `checked_add`；不依靠饱和加法。<br>- 分配上限进入 `classFits`。<br>- `Limits.WordSized` 只含字段类型的范围，移到精化模块，不是调用者前提。<br>- `size_of::<Rational>() = 64` 由编译期断言固定（义务 7）。 | `allocCells`、`Atom.classFits`、`decodeValue_matrix_cells_over` |
| R15 没有“编码器只写出字节”的定理，版本兼容的延后未记录 | 次要 | 新增三种编码器写出的数都小于 256 的定理；记录版本兼容规则留给 F07/T02（义务 6）。 | `encode_lt_256`、`encodeStored_lt_256`、`encodeSnapshot_lt_256` |

再审认为成立的部分保留，并有所扩展：
- 声明的大小在读元素之前对照预算检查，且对任意后缀成立：现在同时覆盖节点与字节，并推广到全部声明的大小。
- 多项式值带变量名，现为 `Ident`。
- 规范化不越过限额（`fits_canonicalize`）：成本与逐项限额都不增加。
- 存储值与快照的成功与失败见证：已扩充。
- 由往返与可靠性唯一确定 `decode` 的接受集合（`decode_eq_ok_iff`）：以“在限额内为值、否则为 `ResourceLimit`”的形式加强，并以单调性定理约束拒绝的种类。

其他语义变化与理由：

- **嵌套深度（范围变更）**
  - 变化：版本 1 以 `maxParseDepth` 限制列表的嵌套，版本 2 去掉这一限制，递归以节点预算为燃料。这一变化扩大了接受集合，需在再审中单独确认；版本 2 的再审确认它正确且已记录。
  - 理由：功能文档与 V06 都只以成本约束集合值，没有嵌套深度的限额（`sessions.md:324-328`、CAS-COLL-001 COL-R08–R09）。保留它会使 L 内的 V06 环境在 L 下无法恢复，与 R4、R7 的要求冲突。
  - 界限：每个值至少一个节点，嵌套深度以节点预算为界。调用者可以把 `max_nodes` 设得很大，所以不 panic 要求解码器与解码值上的每个递归操作都不依赖原生递归深度（义务 10）。只有显式栈解码是不够的：解码器在深值之后的多余字节处与 `unverified` 快照处须丢弃已建成的深值。
- **两阶段验证**：快照先完成全部格式与限额检查再验证，使限额检查先于验证的次序在整个快照上成立，并使结果种类不依赖绑定的先后。恢复入口须采用同样的次序（遗留依赖 9）。
- **接收时不检查指数位宽**：多项式的接收检查以 `check_input` 为准。`Arena::polynomial` 对指数与零常数的位宽检查发生在定义与使用时，不是接收检查。默认限额下二者没有区别：次数不超过 256，其位长不超过 9。
- **规范化**：三种编码器与 `Snapshot.ofEnv` 都先规范化。快照编码器只对名称次序、可达性与版本范围返回 `invalid`。
- **多项式改为稀疏项表**：编码、成本、固定向量 `encode_poly` 与 `same_witness` 随之改变；`stripZeros` 一族删除，规范化只删去零系数项。
- **名称与变量名改为 `Ident`**：空名与非标识符在解码时为 `invalid`，原义务 6 关闭。
- **实现对设计的偏离**：`Encoding.lean` 按设计写出，以下几处与设计不同。
  - `exists_fits`：设计的陈述“`Canonical v → ∃ L, Fits L v`”不成立。`Atom.classFits` 要求格数不超过 `allocCells`，这是任何限额都不能放宽的常数，所以格数超过 $2^{57} - 1$ 的规范矩阵（例如 $2^{32} \times 2^{32}$）不在任何限额内。现陈述为精确刻画 `(∃ L, Fits L v) ↔ WithinAlloc v`，新增谓词 `Atom.WithinAlloc` 与 `WithinAlloc`。`encode_injective` 仍不带限额前提，改由编码的前缀无关性证明（见“接收限额与度量”），ENC-R02 没有变弱。
  - `decodeSnapshot_encode_ne_invalid` 带前提 `s.WF`：不带前提的陈述不成立，因为有些不良构快照的编码是 `invalid`。不可达的绑定数或版本在任何限额下都是 `invalid`；名称次序错误或重名只在其前没有绑定的检查失败时才是 `invalid`，否则是先失败的检查的种类（例如 ENC-R12 中先超出整数限额的快照为 `ResourceLimit`）。受检快照编码器对每个不良构的快照报告 `invalid`（`encodeSnapshotChecked_error`）。前提下的陈述对每个良构快照成立，不要求规范，对任何限额与验证器成立。`decodeStored_encode_ne_invalid` 不带前提。
  - 快照解码写成第一阶段 `readSnapshot` 加验证阶段，行为与设计中的单个函数相同；绑定解码按名称的字节比较次序（`afterName`），`Snapshot.WF` 仍按名称的序陈述，由 `Ident.lt_iff_bytes` 联系。
  - 数据型解码器从不返回 `unverified`，由辅助引理证明，供 `decode_mono` 使用；它取代设计中计划的、关于 `unverified` 的单调性辅助引理。版本 2 再审之后，`decode` 的这一性质登记为 `decode_ne_unverified`，存储值与快照解码器返回 `unverified` 的输入登记为 `decodeStored_unverified_iff` 与 `decodeSnapshot_unverified_iff`；主体解码器 `decodeBody` 与第一阶段 `readSnapshot` 的同一性质仍只是辅助引理。
  - 值级的前缀拒绝定理对任何剩余预算成立，不以该类的最小成本已通过为前提，比设计强。
  - 见证：`decode_limits` 以“`maxParseDepth` 为 0 时，3 个节点的嵌套列表在节点上限 3 下被接受”代替版本 1 的嵌套深度条款；见证限额 `witnessLimits` 为 `Limits.generous 64`，因为字节预算下 8 不足以接受 `[1/2, "ab"]`（24 字节）与 $1 \times 2$ 矩阵（显示估计 18）；`kinds_witness` 另含“上限之内的尾随零数位是 `invalid`”；`stored_witness`、`snapshot_witness`、`env_witness` 与 `snapshot_measure_witness` 比设计多出若干条（例如 `env_witness` 也给出同一赋值在环境字节上限 4 下失败，以及所得快照在该上限下为 `ResourceLimit`）。版本 2 再审之后另有上下文形式的 `context_kinds_witness`。
  - 设计未定的陈述形式：
    - `decodeValue_matrix_cells_over` 有两条：格数超过 `maxMatrixCells` 与 `allocCells` 中较小者；以及显示估计的框架在限额内时，格数按每项最小成本 $(1, 3)$ 超出扣除 $(1, 16)$ 后的剩余预算。
    - `decodeTerms_degree_over` 有两条：次数的数位多于上限，不论数位；次数在前一次数之后且超过 `maxDegree`。`decodeValue_rat_digits_over` 同时覆盖分子与分母。
    - `decode_encode_ne_invalid` 与 `decode_encode_over` 经 `canonicalize` 对任何值陈述；`decodeStored_over` 对任何类别与验证器陈述。
    - `decodeStored_sound` 与 `decodeStored_eq_ok_iff` 另给出“可验证则 `verify` 为真”；三个 `*_invalid_everywhere` 对任何限额与验证器量化。
    - `decodeSnapshot_version_unreachable` 与 `decodeSnapshot_count_unreachable` 各有两条：超出上界的值，以及数位多于上限的数位串，对任意后缀、限额与验证器都是 `invalid`。`decodeSnapshot_count_budget` 假定绑定数既不超过版本号，也不超过 `maxEnvironmentBindings`。
    - `ofEnv_lookup`：一个名称在前后同时未绑定，绑定时两边的值互为同值。`envWithin_assign` 把标识符检查与名称的字节上界作为两个前提。
    - `runIn_quiet` 同时给出结果与工作量；六个 `*_value` 推论给出纯结果的完整刻画，比“纯结果为该值”强。
    - `bytes_total_witness` 的第二条包含第三个成员的标签字节：没有标签时输入是截断的，为 `invalid`。
  - 辅助引理以 `private` 声明。设计列出的辅助引理 `decodeManyWith_forall` 没有重新引入，其内容包含在 `decodeManyWith_sound` 中；版本 1 的名字 `readSize_encodeNat` 不再出现，对应的辅助引理名为 `readSize_encode`。另有不登记的推论：`decodeStored_resourceLimit_anti` 与 `decodeSnapshot_resourceLimit_anti`；`decode_congr`、`decodeStored_congr`、`decodeSnapshot_congr`、`encodeChecked_congr`、`encodeStoredChecked_congr` 与 `encodeSnapshotChecked_congr`，即在接收检查读取的 11 个字段上相同的限额给出相同的结果；`Schedule.amounts_maxWork` 与 `Limits.withContext_maxWork_le`。版本 2 首次交付时 `decodeIn_maxWork` 也是辅助引理，其余五个入口没有这一陈述；再审之后 `decodeIn_maxWork` 改为公开并登记，陈述不变，其余五个入口的同一陈述也已登记（`encodeIn_maxWork`、`encodeStoredIn_maxWork`、`encodeSnapshotIn_maxWork`、`decodeStoredIn_maxWork`、`decodeSnapshotIn_maxWork`），都经上述辅助引理与 `runIn_maxWork` 证明。
- **登记定理的变化**：版本 1 的 97 个登记定理在版本 2 中的去向如下，casxi-cas 的审查说明逐一列出新旧陈述。
  - 陈述形式不变的 27 个：只把 `Option` 换成 `Except`，`Same` 与 `Fits` 的含义随新定义改变。
  - 保留名称但改变陈述的 22 个。
  - 改名且改变陈述的 7 个：`decodeInt_encodeInt`、`decodeFraction_encodeFraction`、`readSize_encodeNat`、`readSize_sound`、`decodeValue_encodeValue`、`decodeBody_encodeValue`、`decodeBinding_encodeBinding`，依次成为 `decodeInt_encode`、`decodeFraction_encode`、`readField_encodeNat`、`readField_sound`、`decodeValue_encode`、`decodeBody_encode`、`decodeBinding_encode`。
  - 改为不登记的私有辅助引理的 6 个：`readDigits_spec`、`readDigits_encode`、`canonicalizeAll_eq`、`canonical_canonicalizeAll`、`encodeValues_eq`、`exists_common_bound`。
  - 删除的 35 个，由上表中的新定理取代：`decodeManyWith_forall`（其内容包含在 `decodeManyWith_sound` 的谓词中）、`readNat_encodeNat`、`readNat_sound`、`NatFits.lt`、`decodeNat_encodeNat`、`decodeNat_sound`、`nodesAll_eq`、`Value.one_le_nodes`、`length_le_sum`、`trailingOk_stripZeros`、`stripZeros_of_trailingOk`、`stripZeros_prefix`、`stripZeros_length_le`、`mem_of_mem_stripZeros`、`nodes_canonicalize`、`nodesAll_canonicalizeAll`、`fitsAt_canonicalize`、`decodeByte_encodeByte`、`decodeByte_sound`、`length_flatMap_encodeByte`、`decodeMany_encode`、`decodeMany_sound`、`decodeMany_forall`、`decode_nodes`、`FitsAt.mono`、`NatFits.generous_mono`、`FractionFits.generous_mono`、`FitsAt.generous_mono`、`fraction_fits_generous`、`Snapshot.bytes_le`、`decodeIn_state`、`decodeIn_valid`、`decodeIn_work_bounded`、`decodeIn_limits`、`decodeIn_failure`。
  - 版本 2 首次交付时登记 181 个定理：保留或改名的 56 个，新增的 125 个。再审之后共登记 195 个：新增 13 个，另把辅助引理 `decodeIn_maxWork` 改为公开并登记；修改复核之后把 `decodeStored_unknown_class` 与 `decodeSnapshot_unknown_format` 改为公开并登记，共 197 个。原有 181 个的相对次序不变，其中只有 `env_witness` 的陈述加强了一个合取项（见“版本 2 的再审与修改”）。

### 版本 1 的义务与版本 2 的范围变更

版本 1 的八项义务在版本 2 中的去向：

| 版本 1 义务 | 版本 2 |
| --- | --- |
| 1 错误种类的区分 | 规格内（`Rejection`、ENC-R12）；余下的 `ErrorKind` 映射为义务 1 |
| 2 其余数据型 | 义务 2（扩充为每类的成本与占位定义的替换） |
| 3 字符串的 UTF-8 有效性 | 关闭：规格内的 `decodeUtf8`（ENC-R06） |
| 4 验证器的正确性 | 义务 3 |
| 5 规范形修正 | 义务 4 |
| 6 标识符语法 | 关闭：`Ident`（ENC-R06、R10） |
| 7 计费点与计费量 | 义务 5（规格内增加 `Schedule` 与成功定理） |
| 8 限额字段的对应 | 规格内（`Limits` 的八个字段，ENC-R07）；余下的抽象前提为义务 9，机器字运算为义务 7 |

规格或定理陈述的改变按规范做语义审查；删除义务、缩小输入域、新增前提或扩大可信边界作为范围变更独立评审。版本 2 中的范围变更只有一项，见“版本 2 的差异”中嵌套深度一段。另有两处陈述按实现修正，因为设计中的陈述不成立：`exists_fits` 改为精确刻画，`decodeSnapshot_encode_ne_invalid` 带前提 `s.WF`；见“版本 2 的差异”中“实现对设计的偏离”一段。版本 2 的再审确认了这一范围变更与这两处修正（见“版本 2 的再审与修改”）。`Limits.WordSized` 不是新增前提：它只表达字段类型的范围，由抽象函数自动成立，在精化模块中定义（尚未定义）。

### 版本 2 的再审与修改

版本 2 的独立规格再审（2026-10-18）由三名审查者分别从需求与忠实性、数据编解码的 Lean 严格性、存储值与快照及上下文形式三个视角审查，复核者交叉核对。审查对象是 casxi-cas `verify/encoding-spec-v2` 的 `12f082f`、本提案当时的文本与 `sessions.md` 的 Verification 一节。审查者的 26 个探针与复核者的 5 个探针都重新编译通过，只用标准公理。结论为接受附修改（ACCEPT WITH CHANGES）：
- 版本 1 再审的 15 项裁定全部解决；
- 去掉嵌套深度限额是正确的，并已记录；它带来的保障（义务 10）不完整，见下表第 2 项；
- 两处对设计的偏离（`exists_fits` 的精确刻画与 `decodeSnapshot_encode_ne_invalid` 的前提 `s.WF`）都成立；
- 没有阻塞或主要意见；合并重复后有 11 项次要裁定。

所要求的修改都不改变已有定义或已登记陈述的含义，规格版本仍为 2；只有第 1 项的另一方案会改变 `atomCosting`，没有采用。`Encoding.lean` 的改动只有新增定理与辅助引理、把 `decodeIn_maxWork` 改为公开、加强 `env_witness`，以及相应的文档注释。修改如下：

| 再审裁定 | 修改 | 位置 |
| --- | --- | --- |
| 1 字节总量不计没有正次数项的多项式的变量名，含列表的值与快照的编码可远超 `maxSymbolicBytes` 与 `maxEnvironmentBytes`（B-1、X3） | 只改文档（再审的方案 (a)）：写明字节总量是库的逻辑估计、不计这类变量名，并由模块的度量推导被接受的值与快照的编码长度上界；F07/T08 增加资源用例；集合值计算所得的列表共用这一度量 | ENC-R07；“接收限额与度量”；R1 行；义务 13 |
| 2 义务 10 只覆盖解码器的递归（B-2、X2） | 义务 10 扩展到解码值上的每个递归操作：解码器在拒绝时与 `unverified` 快照之后释放部分与完整的值、编码器、规范化、成本与限额计算、可达之处的复制与显示；各须有迭代或显式栈的形式，或写明实现的深度上界；分派给 F07/T03、F07/T04、F07/T07、F07/T08 与 F05/T01；列出深嵌套测试 | ENC-R06；“可证明设计与提取风险”；栈溢出一段；嵌套深度一段；义务 10、13 |
| 3 R12 行关于计费表的说法过度，计费先于增长没有陈述，V08/T02 缺线性上界的证明（F1、C-1） | 改写 R12 行与 ENC-R11：不依赖 `maxWork` 与 `runIn_quiet` 给出成功条件与 `maxWork` 无关性；只有义务 5 的线性上界（本模块之外）排除总是耗尽额度的计费表；规格允许零计费表。义务 5：计费先于增长由代码审查与测试检查，不由精化检查；V08/T02 证明线性上界。没有新增可选的 `Schedule.Bounded` | ENC-R11；“错误与状态”；R12 行；义务 5、13 |
| 4 受数位上限约束的字段在机器字中组装（X-1） | 这类字段以受检运算在不窄于其限额的类型中组装，溢出以字段的种类报告；变异负例增加环绕的累加器 | “位宽”；变异负例；义务 7、13 |
| 5 没有写明新增的错误种类与互异的映射（F2） | 写明 `InvalidEncoding` 与 `VerificationFailure`，并要求三种拒绝映到三个互不相同的 `ErrorKind`，`resourceLimit` 映到 `ResourceLimit` | 义务 1、13 |
| 6 任务分派与计划不一致（F3） | 目标登记与原子的精化属于 V08/T01–T02，存储值的结果类别与快照的精化属于 V08/T03（在 F07/T07 与 F07/T08 之后）；快照编码器与其受检入口移到 F07/T07；V08/T01 增加对 F07/T04 的依赖，与计划的修订一致 | ENC-R01；“证明目标”；义务 13 |
| 7 入口的 `maxWork` 无关性与“从不 `unverified`”只有私有引理（C-2、F5(e)） | 登记六个入口的 `*_maxWork`（`decodeIn_maxWork` 由私有改为公开，陈述不变）、`decode_ne_unverified`、`decodeStored_unverified_iff` 与 `decodeSnapshot_unverified_iff`；写明主体解码器与快照第一阶段从不 `unverified`、存储值与快照的 `*_resourceLimit_anti` 仍只是辅助引理 | ENC-R08、R10、R11、R12；“错误与状态”；偏离一段 |
| 8 `s.WF` 前提的说明过度（C-3） | 改写：不带前提的陈述因有些不良构快照的编码是 `invalid` 而不成立；不可达的绑定数或版本在任何限额下 `invalid`；次序错误或重名只在其前的绑定检查都通过时 `invalid`；受检快照编码器对每个不良构的快照报告 `invalid` | ENC-R12；偏离一段 |
| 9 受检编码器的往返未登记，上下文形式的见证只有 `decodeIn`（C-4） | 登记 `decodeStored_encodeStoredChecked`、`decodeSnapshot_encodeSnapshotChecked` 与 `context_kinds_witness`（`decodeStoredIn` 与 `decodeSnapshotIn` 的 `unverified`，`encodeSnapshotIn` 的成功与 `invalid`）；`env_witness` 加上所得快照在环境字节上限 4 下为 `ResourceLimit` | ENC-R11；R12 行；偏离一段 |
| 10 若干说法多于模块的陈述（F5(a)–(d)） | （a）登记 `encodeStored_eq_iff_same` 与 `encodeStored_injective`，ENC-R02 的“存储值同理”写明三条；（b）R5 行的（3）收窄到值级与快照级；（c）复用列表改为模块实际使用的名称：删去 `usizeMax`、`ratBits_le_iff` 与 `chargeMany_work`，补上 `fitsLimits_mono`、`Env.empty`、`findField`、`findField_mem`、`assign_ok`、`AllWellFormed`、`poll` 与 `poll_limits`；（d）默认值的行号改为 `src/context.rs:55-84` | ENC-R02、R07；“复用的定义”；“接收限额与度量”；R5 行；需求依据 |
| 11 差异表缺少 `NumberField::new`（F4） | R13 行增加一条：证明或登记延后到 F07/T05，不是范围变更，因为解码器不调用它 | R13 行；遗留依赖 10 |

登记定理由 181 个变为 195 个，辅助引理由 251 个变为 255 个（新增五个 `*_congr`，`decodeIn_maxWork` 改为公开）。新增与改为公开的定理只依赖 `propext`、`Classical.choice` 与 `Quot.sound`。`sessions.md` 的陈述没有因这些修改而改变。修改复核见下。

修改复核由两名审查者（文档与计划、Lean）与一名复核者进行，对象是 `83ba817`、修改后的本提案与计划的修订。11 项裁定全部解决；Lean 一方没有意见：已有定义与登记陈述的含义都没有改变（只有 `env_witness` 加强），新登记的 14 个定理都成立、不空真，复核者另构造了满足各前提的实例。结论为接受附修改，确认四项次要意见，都只改文本或登记，不改变定义与已登记陈述：

| 复核意见 | 修改 |
| --- | --- |
| 手工推导的编码长度上界漏了两个前提：矩阵两维不超过 $2^{64} - 1$（ $255^{31} \times 0$ 的矩阵编码 36 字节，超过上界 34），以及一般形式中的常数应为 $\nu(\mathit{maxInputBytes})$ 而不是默认限额下的 3 | “接收限额与度量”、ENC-R07 与 R1 行写明维数前提，一般形式改用 $\nu(\mathit{maxInputBytes})$；空列表的 2 字节由列表自身的 $(1, 8)$ 支付 |
| 计划行 cas/0.5/F07/T07 没有本提案分派给它的“不依赖原生递归深度” | 计划修订补上：快照编码器、其受检入口与恢复入口在拒绝与 `unverified` 时释放已读绑定，都不依赖原生递归深度 |
| R5 行与 ENC-R03、R12 称三个解码器的未知类别与格式字节都有定理，而存储值的类别字节与快照的格式字节只有私有引理 | 把 `decodeStored_unknown_class` 与 `decodeSnapshot_unknown_format` 改为公开并登记，陈述不变，ENC-R03 引用 |
| 上表第 9 项的位置多列了 ENC-R10，第 1、2 项漏列合并的意见编号 | 改正上表；“提案工作状态”中的分派写明原子与存储值、快照各属哪项任务 |

登记定理因此为 197 个，辅助引理 253 个。复核者驳回了一项（模块说明中“相同的载荷”按模块对“同值”的定义并不过度）。

### 版本 2 的决定

设计阶段的待决问题由用户决定，均采纳推荐方案（[V08 版本 2 的设计决定](../../progress/history/cas/2026-10-18-component-spec-rereview.md#v08-版本-2-的设计决定)）；再审与修改复核的裁定见上一节与 [CAS-ENC-001 版本 2](../../progress/history/cas/2026-10-18-stable-encoding-spec-v2.md)。技术理由以现在时写在 casxi-cas `specification.md#design-decisions`。

| 决定 | 依据（用户决定 / 审查裁定） | casxi-cas 位置 |
| --- | --- | --- |
| 去掉嵌套深度上限，嵌套只以节点预算为界；解码器以显式栈实现并补深嵌套测试。这是版本 2 唯一的范围变更 | 用户决定（2026-10-18 设计阶段）；版本 2 的独立再审确认它正确且已记录，并按第 2 项把不依赖原生递归深度扩展到解码值上的每个递归操作 | `specification.md#design-decisions`、`contract.md#traversals-without-native-recursion` |
| 新增公开错误种类（`InvalidEncoding`、`VerificationFailure`），规格区分非法输入、`ResourceLimit` 与验证失败 | 用户决定（同上）；版本 2 再审第 5 项要求三种拒绝映到三个互不相同的 `ErrorKind` | `contract.md#error-mapping` |
| 成本常数取代码的取值；接收时的多项式检查与 `check_input` 一致；多项式为按次数排序的非零项表；整数数位上限取 $\lceil B/7 \rceil$；计费总量有线性上界；分配上限依赖支持配置中的标量大小；结果型的同值与成本是临时定义，逐类替换并递增规格版本；拒绝不可达的快照状态；矩阵显示估计与分配上限属于接收检查；字符串没有超出按值字节的单独上限；只复用 CAS-FIELD-001 的分数及其解释、`ratBits` 与 `chargeMany` | 用户决定（同上）：其余待决问题按推荐方案 | `specification.md#design-decisions`；`contract.md#costs`、`contract.md#per-class-checks`、`contract.md#decoder-budget`、`contract.md#charges-and-bounds`、`contract.md#snapshots` 与 `contract.md#scope`；`requirements.md#configurations`、`contract.md#machine-words` 与 `specification.md#dependencies` |
| 字节总量取库的逻辑估计，不计没有正次数项的多项式的变量名，只改文档并推导编码长度上界 | 版本 2 再审第 1 项，方案 (a)；之后由用户决定 8 改为计入一次变量名（见 [待处理事项](#待处理事项)） | `specification.md#design-decisions`、`contract.md#current-deviations` |
| 计划修订：设计阶段修订 cas/0.5/F07/T02–T05、cas/0.5/F07/T07 与 cas/0.5/V08/T03；再审与修改复核之后修订 cas/0.5/F05/T01、cas/0.5/F07/T03、cas/0.5/F07/T04、cas/0.5/F07/T07、cas/0.5/F07/T08 与 cas/0.5/V08/T01–T03 | 用户决定（同上）；版本 2 再审第 1、2、3、4、6 项与修改复核（[计划调整](../../progress/history/cas/2026-10-18-stable-encoding-spec-v2.md#计划调整)） | —（计划只在本仓库） |

## 版本 3 的差异

版本 3 按用户决定 8 修订原子的字节度量，范围由决定 28 限定：凡存有变量名而其算术编码不写出符号的值，名称计一次。在本规格的原子中，这样的值只有没有正次数项的多项式，即零多项式与常数多项式；决定 28 列出的其余种类（带商与余式的除法、有理函数、因式分解与无平方分解）不是本规格的原子：库的存储估计在同一 PR 中一并计入它们的名称（见 [版本 3 的范围变更（收窄）](#版本-3-的范围变更收窄) 的库一侧一项），规格中的对应由 cas/0.5/F07/T05 之后的逐类型扩展承接。下列每一项的依据都是决定 8（经决定 28 限定）。

### 版本 3 的语义变更

- **原子、值与快照的成本。** `Atom.cost` 的多项式分支由 `polyCost ℓ ts` 改为 `polyCost ℓ ts + nameCost ℓ ts`，其中 `nameCost ℓ ts` 在没有正次数项时为 $(0, \ell)$，否则为 $0$。`atomCosting`、`Value.cost` 与 `Snapshot.cost` 的定义文本不变，含义随 `Atom.cost` 改变。正次数项仍在其运算符（`opCost`）中计名称，所以有 $k$ 个正次数项的多项式计名称 $k$ 次，没有正次数项的多项式计一次（例：`abc` 上 $x + x^2$ 的成本为 $(9, 38)$，其中名称的 3 字节计两次；`abc` 的零多项式为 $(1, 7)$，常数 3 为 $(1, 9)$）。
  - 理由：`Arena::polynomial` 只为正次数项写出变量；不计名称时，零或常数多项式的名称（至多 `maxInputBytes` 字节）不进字节预算，编码长度也不以成本的倍数为界。“每个多项式只计一次”无法按项表达，因为正次数项已经计过名称。
- **解码器的计费点。** `decodePoly` 在读完各项之后、调用受检构造器 `polyOf` 之前计 `nameCost`；读到名称时仍只对照 `maxInputBytes` 检查，不计费。契约 Decoder budget 的“字段读完即计费”因此有一条例外。
  - 理由：零多项式在读到项数时即可判定，常数多项式要读完唯一一项才能判定；统一放在各项之后，规格与解码器都只有一个计费点。
  - 可观察的后果：没有正次数项的多项式的非法项在名称计费之前报告。字节上限 4 下，`abc` 的唯一零次项系数为零的输入是 `invalid`；若在读名称时计费，余下 $(64, 1)$，项数检查 $4 \cdot 1 \le 1$ 失败，结果为 `resourceLimit`（`name_measure_witness`）。
- **编码长度上界**（`specification.md` 手工推导，不是登记定理）：原附加项 $\sum (\ell_p + \nu(\ell_p))$ 消失。一个值的编码不超过 $2(n + b)$，快照不超过 $2(N + B) + c + 22$；默认限额下分别为 540,672 字节与 2,228,374 字节。

### 版本 3 的范围变更（收窄）

须独立范围评审。

- **解码器的接受集合变小。** `decode`、`decodeStored` 与 `decodeSnapshot` 的接受集合变小：含零或常数多项式的值、存储值与快照，在字节预算不足以再容纳其名称时，由接受变为 `resourceLimit`。例：`threeAbc` 在 `maxSymbolicBytes := 8` 下版本 2 接受（成本 $(1, 6)$），版本 3 为 `resourceLimit`（成本 $(1, 9)$，`name_measure_witness`）。
- **`Fits`、`Snapshot.Fits` 与 `EnvWithin` 变强。** 三者经 `Value.cost` 与 `Snapshot.cost` 依赖原子成本，同一限额下成立的值、快照与环境更少。以下 49 个登记定理的陈述与名称不变，但其类型经定义用到这三个谓词之一（由 Lean 对每个登记定理的类型求经定义可达的常量得出），内容随之改变：

  `fits_canonicalize`、`Fits.mono`、`exists_fits`、`decodeBody_encode`、`decodeBody_sound`、`decode_encode_if`、`decode_encode`、`decode_encode_canonicalize`、`decode_sound`、`decode_eq_ok_iff`、`decode_fits`、`decode_trailing`、`encode_injective_of_fits`、`decode_encode_over`、`decodeStored_encodeStored`、`decodeStored_sound`、`decodeStored_eq_ok_iff`、`decodeStored_over`、`decodeStored_unverified`、`decodeStored_unverified_iff`、`decodeSnapshot_encodeSnapshot`、`decodeSnapshot_sound`、`decodeSnapshot_eq_ok_iff`、`decodeSnapshot_over`、`decodeSnapshot_unverified`、`decodeSnapshot_unverified_iff`、`decodeSnapshot_ofEnv`、`toEnv_within`、`envWithin_empty`、`envWithin_assign`、`envWithin_sublist`、`encodeIn_maxWork`、`encodeStoredIn_maxWork`、`encodeSnapshotIn_maxWork`、`encodeChecked_eq_ok_iff`、`decode_encodeChecked`、`encodeChecked_error`、`encodeStoredChecked_eq_ok_iff`、`decodeStored_encodeStoredChecked`、`encodeSnapshotChecked_eq_ok_iff`、`decodeSnapshot_encodeSnapshotChecked`、`encodeSnapshotChecked_error`、`encodeIn_value`、`encodeStoredIn_value`、`encodeSnapshotIn_value`、`decodeIn_value`、`decodeStoredIn_value`、`decodeSnapshotIn_value`、`context_kinds_witness`。

  - 以这些谓词为前提的往返、可靠性与保持定理（如 `decode_encode`、`decodeStored_encodeStored`、`decodeSnapshot_encodeSnapshot`、`decodeSnapshot_ofEnv`、`envWithin_assign`、`decode_encodeChecked`）对更少的值、快照与环境成立；
  - 等价刻画（`decode_eq_ok_iff`、`decodeStored_eq_ok_iff`、`decodeSnapshot_eq_ok_iff`、三个 `encode*Checked_eq_ok_iff` 与六个 `*In_value`）的接受一侧变小；
  - 以其否定为前提的定理（`decode_encode_over`、`decodeStored_over`、`decodeSnapshot_over`、`encodeChecked_error`、`encodeSnapshotChecked_error`）对更多的输入给出 `resourceLimit`：受检编码器 `encodeChecked`、`encodeStoredChecked`、`encodeSnapshotChecked` 与六个上下文形式更常报告 `resourceLimit`。

  另有 19 个登记定理不经这三个谓词，但陈述用到成本：类型中有常量在 `decodePoly` 与 `decodeBinding` 不展开时仍经定义到达 `Value.cost`、`Atom.cost` 或 `nameCost`。

  - 其中 15 个陈述值、原子或快照的成本，文本不变而成本的含义改变：`cost_atom`、`cost_str`、`cost_list`、`one_four_le_cost`、`length_le_cost`、`cost_canonicalize`、`decodeValue_encode`、`decodeValue_sound`、`decode_cost`、`decode_collection_cost`、`decodeSnapshot_aggregate`、`cost_ofEnv`、`env_witness`、`snapshot_measure_witness` 与新增的 `name_measure_witness`。
  - 另 4 个是绑定的往返与可靠性定理 `decodeBinding_encode`、`decodeBinding_sound`、`decodeBindings_encode` 与 `decodeBindings_sound`。它们的陈述经 `BindingFits` 与 `bindingCost` 用到载荷的 `Value.cost`：`BindingFits` 是 `Snapshot.Fits` 中每个绑定的合取项，含载荷成本不超过 `(maxNodes, maxSymbolicBytes)`；`bindingCost` 是名称的字节 $(0, \ell)$ 加载荷的成本。与上面的 49 个一样，它们对更少的绑定成立：往返定理的条件 `BindingFits L b ∧ bindingCost b ≤ e`（多个绑定时为每个绑定的 `BindingFits` 与成本之和不超过 `e`）对更少的绑定成立，其余的绑定得到 `resourceLimit`；可靠性定理断言被接受的绑定满足更强的 `BindingFits`，用去的环境预算是新度量下的 `bindingCost`（载荷含零或常数多项式时更大）。

  198 个登记定理中共有 120 个的类型经定义可达 `nameCost`：上面的 49 个与 19 个，以及下列 52 个。这 52 个的类型不到达 `Fits`、`Snapshot.Fits` 或 `EnvWithin`，在 `decodePoly` 与 `decodeBinding` 不展开时也不到达 `nameCost`；它们只经解码器的这两个计费点与新度量相关，陈述与名称不变。解码器的单调性定理（`decode_mono`、`decodeStored_mono`、`decodeSnapshot_mono`、三个 `*_invalid_everywhere` 与 `decode_resourceLimit_anti`）属于这一类；`Fits.mono` 以 `Fits` 为前提与结论，属于上面的 49 个。

  - 37 个只经 `decodePoly` 在各项之后的 `nameCost` 计费（不展开 `decodePoly` 时即不到达 `nameCost`）：`decode_unknown_version`、`decode_nil`、`decodeValue_unknown_tag`、`digest_decode`、`decode_ne_unverified`、`decode_mono`、`decode_encode_ne_invalid`、`decode_invalid_everywhere`、`decode_resourceLimit_anti`、`decodeValue_budget_exhausted`、`decodeValue_rat_digits_over`、`decodeValue_str_length_over`、`decodeValue_list_count_over`、`decodeValue_poly_name_over`、`decodeValue_poly_terms_over`、`decodeValue_matrix_dimension_over`、`decodeValue_matrix_cells_over`、`decodeValue_matrix_text_over`、`decodeStored_encode_ne_invalid`、`decodeStored_mono`、`decodeStored_invalid_everywhere`、`decodeStored_unknown_version`、`decodeStored_unknown_class`、`decode_encodeStored`、`decodeStored_encode`、`decode_encodeSnapshot`、`decodeStored_encodeSnapshot`、`decodeIn_maxWork`、`decodeStoredIn_maxWork`、`decode_accepts`、`decode_rejects`、`utf8_witness`、`decode_limits`、`bytes_total_witness`、`kinds_witness`、`stored_witness`、`decodeIn_witness`。
  - 15 个快照与绑定的解码定理及见证，除 `decodePoly` 的计费外，还经 `decodeBinding` 的环境计费：`decodeBinding` 读完载荷后从环境预算中减去 $(0, \ell)$ 加载荷的 `Value.cost`，后者经 `atomCosting` 与 `Atom.cost` 含 `nameCost`（不展开 `decodePoly` 时仍到达 `nameCost`，`decodeBinding` 也不展开时不再到达）：`decodeSnapshot_encode_ne_invalid`、`decodeSnapshot_mono`、`decodeSnapshot_invalid_everywhere`、`decodeSnapshot_version_unreachable`、`decodeSnapshot_count_unreachable`、`decodeSnapshot_count_over`、`decodeSnapshot_count_budget`、`decodeBinding_name_over`、`decodeSnapshot_unknown_version`、`decodeSnapshot_unknown_format`、`decodeSnapshot_encode`、`decodeSnapshot_encodeStored`、`decodeSnapshotIn_maxWork`、`default_edges`、`snapshot_witness`。

  其余 78 个登记定理的类型不到达 `nameCost`。
- **固定限额下拒绝的种类改变。**
  - 一些原先被接受的输入变为 `resourceLimit`（上一条）。
  - 一些原先 `invalid` 的输入变为 `resourceLimit`：在零或常数多项式之后的非法列表成员或非法绑定，因为名称先用去了预算，其后的类下界或声明大小检查先于非法字段失败。例：输入 `version :: tagList :: (encodeNat 2 ++ (encodeValue threeAbc ++ [tagRat, 2]))` 在 `{witnessLimits with maxSymbolicBytes := 18}` 下为 `resourceLimit`，在 21 下为 `invalid`（以 `decide` 核对，并登记为 `name_measure_witness` 的合取项）。18 字节下，列表的 $(1, 8)$ 与 `threeAbc` 的新成本 $(1, 9)$ 只剩 1 字节，第二个标签的类下界检查失败；版本 2 下 `threeAbc` 成本 $(1, 6)$，剩 4 字节，读到非法符号字节 2，输入为 `invalid`。
  - 这不违反单调性定理（`decode_mono`、`decode_invalid_everywhere`、`decode_resourceLimit_anti` 及存储值与快照的同类定理）：它们比较的是同一规格在不同限额下的结果，版本 3 中仍然成立并已重证。它们没有 `Fits`、`Snapshot.Fits` 或 `EnvWithin` 前提，也不陈述成本，内容只经解码器的计费改变（上一条的 52 个）：`decode_mono`、`decodeStored_mono`、`decode_invalid_everywhere`、`decodeStored_invalid_everywhere` 与 `decode_resourceLimit_anti` 只经 `decodePoly` 在各项之后的 `nameCost` 计费；快照形式 `decodeSnapshot_mono` 与 `decodeSnapshot_invalid_everywhere` 还经 `decodeBinding` 对环境预算按载荷 `Value.cost` 的计费。
- **`minCost 1` 成为严格下界。** 多项式标签的类下界保持 $(1, 4)$，措辞改为“各类成本的下界”；它现在低于最便宜的多项式（单字节变量的零多项式）的成本 $(1, 5)$，所以标签处的检查不再拒绝每个放不下多项式的预算：预算为 $(1, 4)$ 时，多项式在标签之后才被拒绝。
  - 理由（casxi-cas `specification.md` 设计决定 “The class bound of polynomials stays $(1, 4)$”）：改为 $(1, 5)$ 会在标签处把极小预算下部分非法输入（例如四字节预算下的空名称）的拒绝种类从 `invalid` 变为 `resourceLimit`。`one_four_le_cost` 仍然成立。
- **库一侧（cas/0.5/F05/T01）使会话更严格。** 按决定 28，`Value::environment_cost` 对每个存有变量名而其算术编码不写出符号的值，加一次名称的 $(0, \ell)$（不计节点），并按名称的每个字节计一个单位的工作量。这样的值是：没有正次数项的多项式；商与余式都没有正次数项的除法；分子、分母与全部条件都没有正次数项的有理函数；没有因子的因式分解与无平方分解。其中多项式一项与 `Atom.cost` 一致，使恢复与 `Environment::check` 在同一限额下判断相同。同一估计约束存储值及其在接收上下文下的重验、捕获的值、调用帧、用户程序的待处理值与用户函数的存储，所以在同样的限额下，一些原先可以定义、通过 `Environment::check`、被捕获或作为待处理值保存的值变为 `ResourceLimit`；单个值的字节总量也对照 `max_symbolic_bytes` 检查，接近这一上限的值同样可能变为 `ResourceLimit`（例：`expand 3 --var abc` 的成本由 6 字节变为 9 字节，绑定到 `p` 所需的环境字节由 7 变为 10，`expand 0 --var abc` 由 5 变为 8）。这一项是库的改动（casxi-cas 分支 `feat/collection-values` 的 `261aba8`），与版本 3 在同一 PR 中合并，并写入 casxi-cas `docs/api-changes.md` 的 Storage estimate of constant polynomials 一节。

### 版本 3 的增加

- 新登记定理 `name_measure_witness`（登记定理由 197 个增至 198 个，按源文件次序位于 `bytes_total_witness` 之后）：
  - `abc` 的零多项式成本 $(1, 7)$，常数 3 成本 $(1, 9)$，`x` 成本 $(3, 10)$（名称只在一次项中计），绑定 `a` 到常数 3 的快照成本 $(1, 10)$；
  - 常数 3 在 9 个符号字节下被接受，在 8 个下于项之后以 `resourceLimit` 拒绝（项读完后余 2 字节，不足 3 字节的名称）；
  - 计费点：4 个符号字节下，`abc` 的唯一零次项系数为零的输入为 `invalid`；
  - 种类随限额改变：上文的列表输入在 18 个符号字节下为 `resourceLimit`，在 21 个下为 `invalid`。
- 新定义 `nameCost` 与见证数据 `varAbc`、`zeroAbc`、`threeAbc`；不登记的私有辅助引理 `name_le_termCost`、`one_four_le_polyCost`、`joinSum_add_name_le`、`polyCost_add_name_le`、`polyNameCost_sublist`（`cost_canonicalize` 的新证明：删去的正次数零系数项本身已付过不少于 $\ell$ 的字节）。
- `proof.md` 的计划变异 `constant-name-uncounted`（解码器不对没有正次数项的多项式计名称）与 `name-charged-at-read`（解码器在读名称时计费，而不是在这类多项式的各项之后），都须使 `atom-decoder` 失败。
- 没有删除或改名的登记定理；`formal impact` 只报告新增的 `name_measure_witness`。

### 版本 3 的文档修改

- 需求编号与范围不变。随上述语义变更改写文本与例子的需求是 ENC-R07 与 ENC-R12：
  - ENC-R07：字节总量一段；解码器预算中名称的计费点一条；正例增加 `abc` 上的常数 3 在 9 个符号字节下被接受，负例增加它在 8 个下于项之后被拒绝，以及 4 个下唯一零次项系数为零的输入为 `invalid`；证据中的资源用例改为计入一次变量名。
  - ENC-R12：增加上文在 18 与 21 个符号字节下的列表例。
- 随语义变更改写的其他小节：契约的 Decoder budget、Check order 的 Polynomial 一行（各项之后计名称）、Costs、Testing obligations 第 3–4 条与 Current deviations；规格文档的 Measures、The codec and the value decoders、Witness data and witnesses、Design decisions（新增三行，字节总量一行的理由随之改写）、Contract correspondence 以及 ENC-R07 与 ENC-R12 的对应。
- 只改文字：
  - 契约 Terms 区分项、条目与绑定的最小成本（解码器乘以声明数量的下界：项 $(1, 4)$，低于最便宜的项的 $(1, 5)$；条目 $(1, 3)$；绑定 $(1, 5)$）与各类的类下界（标签之后检查的下界），对应首次审查的 F3；
  - 契约 Check order 的 Any 一行、需求 ENC-R07 解码器预算中标签之后的类下界一条与 ENC-R12 检查次序第 4 条，以及 `proof.md` 变异 `tag-without-least-cost` 的说明，随之把 least cost 改称 class bound；
  - `Casxi.Spec.Encoding` 的文档注释同样把最小成本改称下界或类下界：模块说明中已知标签的检查一句，`minCost`、`decodePoly`、`decodeValue`、`decodeValue_budget_exhausted` 与 `decodeValue_poly_terms_over` 的说明，以及私有辅助引理 `one_four_le_stepCost`、`minCost_ite`、`minCost_ite_le` 与 `minCost_le_cost` 的说明；其中模块说明、`minCost` 与 `decodePoly` 的说明另有随语义变更增加的文字（名称的计数与计费点、多项式的类下界低于最便宜的多项式）；
  - `Casxi.Spec.Collections` 的模块说明改为稳定编码以其原子成本（即库的存储估计）实例化标量成本，其中没有正次数项的多项式计一次变量名，删去“目前不计、待修订”的说法。

### 版本 3 未决定的事项

[待处理事项](#待处理事项) 中另外三项原写“由下一个规格版本或负责人决定”，版本 3 不处理：

- 编码器计费的线性上界及其度量：cas/0.5/F07/T03 之前决定；
- 内容摘要的上下文形式：cas/0.5/F07/T06 之前决定；
- 快照恢复的提交语义：cas/0.5/F07/T07 之前决定。

措辞改为“由以后的规格版本或负责人在对应任务实施之前决定”。三项都不是 cas/0.5/V08/T00 的结案条件。

### 版本 3 的审查

规格语义审查与范围评审由一名审查者进行，各轮修改由独立的复核者核对。审查对象是 casxi-cas 分支 `verify/encoding-name-measure` 的确定提交（组件目录 `docs/domains/cross-cutting/stable-encoding/`、`Casxi.Spec.Encoding`、`Casxi.Spec.Collections` 的模块说明与 `verification/targets.json`），以及本记录的草稿与写入的文本。细节见 [执行记录](../../progress/history/cas/2026-10-25-f04-f06-t01.md#cas-enc-001-版本-3-的审查)。

| 轮次 | 日期 | 审查对象 | 结论 | 发现与处理 |
| --- | --- | --- | --- | --- |
| 首次审查 | 2026-10-22 | `fe4762f` | ACCEPT WITH CHANGES | 主要 1 项：F1，范围变更及其理由没有记录。次要 3 项：F2，“每个多项式只计一次”的措辞；F3，契约把项的最小成本定义为最便宜的项的成本，却写作 $(1, 4)$，而最便宜的项为 $(1, 5)$；F4，名称的计费点没有见证。F2–F4 由 `98a5d09` 与 `ad6ae9f` 改正，`98a5d09` 的提交说明另改正 `ff185c0` 关于定理“陈述与名称不变”的说法；F1 中记录的部分（F1-residual）留给本记录 |
| 修改与复核，第 1–5 轮 | 2026-10-22 至 2026-10-23 | `ad6ae9f`（Lean 源与 `98a5d09` 相同）与本记录的草稿 | 各轮 ACCEPT WITH CHANGES | 第 1 轮确认 F2–F4 已解决。第 2 轮复核指出草稿称其余 56 个定理不陈述成本、只经 `decodePoly` 的计费，其中 19 个不是（4 个绑定定理陈述成本，15 个快照与绑定定理还经 `decodeBinding` 的计费），草稿改为 49、19 与 52 的划分；第 3 轮复核指出草稿称单调性定理都不在 49 个之中，而 `Fits.mono` 在，草稿改为只说解码器的单调性定理。F1-residual 在各轮都作为合理的延后保留，casxi-cas 分支在 `ad6ae9f` 之后没有再改 |
| 记录复核 | 2026-10-24 | casxi-build `e1443ea` | ACCEPT WITH CHANGES | F1-residual 由 `e1443ea` 解决。次要 5 项：R1，库一侧一项只写了多项式，未写决定 28 的其余种类、名称字节的工作量计费与单值的字节上限；R2，证明目标映射仍写 47 个变异；R3，缺少本小节与下一小节，也没有列出改写文本的需求与只改文字的修改；R4，执行记录须如实写明记录写入与合并的次序；R5，版本表与证明目标映射中两处文字在合并后会陈旧。R1 已改正；R2 的计数、R3 中除执行记录链接以外的部分与 R5 中版本表一处已改正；R2 中“版本 1–3”、R3 的执行记录链接、R4 与 R5 中证明目标映射一处依赖 casxi-cas 合并，届时写入 |
| 记录再复核 | 2026-10-25 | casxi-build `691d52d` | ACCEPT WITH CHANGES | R1 已解决；R2、R3 与 R5 除依赖合并的部分外已解决；R4 延后到执行记录。依赖 casxi-cas 合并、届时写入的部分：R2 中“版本 1–3”；R3 中执行记录的链接（本小节与版本表）与用户决定 28 的链接（[版本 3 的决定](#版本-3-的决定)）；R4 的次序说明，按合并的提交重新列出并入后改动稳定编码文档的提交，含 `6fc9df4`；R5 中证明目标映射字符串与列表一行，以及需求索引中同样的说法，按合并时 casxi-cas 的写法改写。次要 2 项：N1，表下的次序说明漏列 `6fc9df4`（同样改写 `proof.md` 中字符串与列表的一句）；N2，[版本 3 的文档修改](#版本-3-的文档修改) 把契约 Terms 与 Check order 的 Any 一行列为随语义改写，而二者只改文字，只改文字一项也漏列 `Casxi.Spec.Encoding` 文档注释中最小成本的改称。N1 与 N2 已改正 |
| 记录再复核，第 2 轮 | 2026-10-25 | casxi-build `5e7c9b0` | ACCEPT WITH CHANGES | N1 与 N2 已解决。上一行所列依赖 casxi-cas 合并的部分仍延后，届时与版本表的 PR 和合并提交一并写入；R4 的次序说明按合并的提交重新列出并入后改动稳定编码文档与 `Casxi.Spec.Encoding`、`Casxi.Spec.Collections`、`verification/targets.json` 的提交，至少含 `261aba8`、`efc4fc6` 与 `6fc9df4`。次要 2 项：N3，上一行原把用户决定 28 的链接也写在本小节与版本表，而这一链接属于 [版本 3 的决定](#版本-3-的决定)；N4，[版本 3 的文档修改](#版本-3-的文档修改) 仍把需求 ENC-R07 解码器预算中标签之后的类下界一条与 ENC-R12 检查次序第 4 条列为随语义改写，而二者与契约 Check order 的 Any 一行一样只把 least cost 改称 class bound。N3 与 N4 已改正 |
| 记录再复核，第 3 轮 | 2026-10-25 | casxi-build `aa8a761` | ACCEPT WITH CHANGES | N3 与 N4 已解决。前两行所列依赖 casxi-cas 合并的部分仍延后（复核时 casxi-cas 尚未开 PR，`feat/collection-values` 仍在 `491bd33`），届时与版本表的 PR 和合并提交一并写入；R4 的次序说明另须写明 `Casxi.Spec.Collections` 是否改变，表下的说明已补写截至 `491bd33` 它没有改变。没有新增意见 |
| 记录再复核，第 4 轮 | 2026-10-25 | casxi-build `32908b1` | ACCEPT WITH CHANGES | 第 3 轮的一行与表下说明中 `Casxi.Spec.Collections` 一句已解决。依赖 casxi-cas 合并的部分（D1 第 1–5 项）与本行一起写入：证明目标映射的“版本 1–3”，执行记录的链接（本小节与版本表）与用户决定 28 的链接（[版本 3 的决定](#版本-3-的决定)），表下说明截至线顶 `808b4cf` 重写（已在合并提交 `e4449b6` 上复核，清单不变），需求索引与证明目标映射中字符串与列表的写法，以及版本表的 PR 与合并提交。没有新增意见 |

表中与版本表中的 casxi-build 提交是复核时（变基前）的提交；分支 2026-10-26 变基到 `main@43f7609` 后依次为 `a521d1e`、`4381310`、`639527a`、`441e6b4`、`51653d2`，对本文件的改动逐字相同。F1-residual 要求本记录在 B（`verify/encoding-name-measure`）并入 cas/0.5/F05/T01 的分支之前写入，实际次序不同：B 于 `70362f4`（2026-10-23）并入，库提交 `261aba8` 同日完成，当时这一项仍作为合理的延后未结；本记录 `e1443ea` 于 2026-10-24 写入，并在 casxi-cas 开 PR 之前复核。截至线顶 `808b4cf` 重新列出（已在合并提交 `e4449b6` 上复核：此后在这些路径上新增的只有其他线经 `verification/targets.json` 的提交与合并 `main` 的提交，本规格与 `Casxi.Spec.Collections` 的条目、两份 Lean 规格与稳定编码文档都没有变化，清单不变）：并入之后 `Casxi.Spec.Encoding` 与 `Casxi.Spec.Collections` 没有改变；`verification/targets.json` 中本规格的条目没有改变，只由 cas/0.5/V06/T01 的 `79b34f8` 与 `d3404f8` 新增目标 `collection-values` 与 `collection-costs`；稳定编码的文档只随库的改动改写 Costs 一段、删去 Current deviations 中库的一行并改写字节总量一项设计决定的理由（`261aba8`），以及把字符串与列表改称库的 `Text` 与 `List`（`efc4fc6` 改写契约、需求与 `proof.md` 的总述，`6fc9df4` 改写 `proof.md` 中字符串与列表的义务逐类型扩展一句）。复核者认为在合并之前写入即可（R4）。

### 版本 3 的决定

技术理由以现在时写在 casxi-cas `specification.md#design-decisions`；用户决定 8 见 [用户决定](../../progress/history/cas/2026-10-19-rewriting-collections-binary64-contracts.md#用户决定)，用户决定 28 见 [执行记录](../../progress/history/cas/2026-10-25-f04-f06-t01.md#负责人决定)。

| 决定 | 依据（用户决定 / 审查裁定） | casxi-cas 位置 |
| --- | --- | --- |
| 没有正次数项的多项式计入一次变量名（`nameCost`），库的存储估计同时计入 | 用户决定 8（2026-10-19），范围由用户决定 28（2026-10-22）限定：凡存有变量名而其算术编码不写出符号的值，名称计一次；在本规格的原子中只有零与常数多项式 | `specification.md#design-decisions`、`contract.md#costs` |
| 名称在各项之后、构造之前计费，读到名称时只对照 `maxInputBytes` 检查 | [待处理事项](#待处理事项) 中“三点”的第一点，由版本 3 的设计决定确定；首次审查接受并要求见证（F4），由 `name_measure_witness` 的计费点合取项与计划变异 `name-charged-at-read` 落实 | `specification.md#design-decisions`、`contract.md#decoder-budget` |
| 多项式的类下界保持 $(1, 4)$ | “三点”的第二点，由版本 3 的设计决定确定；首次审查接受，并按 F3 把项的最小成本写成下界 | `specification.md#design-decisions`、`contract.md#decoder-budget` |
| 编码长度上界改为一个值不超过 $2(n + b)$、快照不超过 $2(N + B) + c + 22$ | “三点”的第三点，由新度量推导，不是登记定理；首次审查重新核算默认限额下的 540,672 与 2,228,374 字节 | `specification.md#measures`、`contract.md#costs` |

## 待处理事项

- **原子成本的度量（用户决定 8），已结项。** 承担任务：cas/0.5/V08/T00（规格修订，曾是其结案前余下的条件，已随版本 3 满足，见 [0.5 阶段状态](../../progress/archive/cas-0.5.md)）与 cas/0.5/F05/T01（库的存储估计）。没有正次数项的多项式计入一次变量名：本规格修订 `opCost`/`atomCosting`、`Value.cost` 与 `Snapshot.cost`，cas/0.5/F05/T01 同时修改 `Environment::check` 所用的存储估计，使恢复与 `Environment::check` 在相同限额下判断一致。这一修订改变语义，递增规格版本，在 cas/0.5/V08/T00 结案之前进行；计划行 cas/0.5/F07/T08 的资源测试已改为“计入一次变量名”。它改变版本 2 按再审方案 (a) 只记录这一度量的做法（[版本 2 的再审与修改](#版本-2-的再审与修改) 第 1 项）。在此之前 casxi-cas 契约把现状列为当前偏差并写明上界（`docs/domains/cross-cutting/stable-encoding/contract.md#current-deviations`）；集合值计算所得的列表共用这一度量，原提案提请 cas/0.5/V06 与 cas/0.5/F05 的负责方注意。见 [执行记录](../../progress/history/cas/2026-10-19-rewriting-collections-binary64-contracts.md#待处理事项)。版本 3 即这一修订（见 [版本 3 的差异](#版本-3-的差异)），库的存储估计随 cas/0.5/F05/T01 修改（`261aba8`，范围按用户决定 28），两者经 PR #58 一起合并（`e4449b6`），本项结项。
- **实施任务的剩余范围（原义务 13）。** 承担任务见各条。规格已确定以下行为，实现与精化都还没有开始。括号中的“义务 N”“遗留依赖 N”与引号中的小节名指 `566c568` 全文，对应的 casxi-cas 名称见 [证明目标映射](#证明目标映射) 与 [版本](#版本) 一节末段。
  - F07/T02：模式文档，含错误种类映射（义务 1：新增公开错误种类 `InvalidEncoding` 与 `VerificationFailure`，三种拒绝映到三个互不相同的 `ErrorKind`，`resourceLimit` 映到 `ResourceLimit`）、版本规则（义务 6）与成本常数（义务 8）。
  - F07/T03：数据值与存储值的编码器与受检编码器（`encodeChecked`、`encodeStoredChecked`）：先规范化，再对接收方限额预检，超出为 `ResourceLimit` 且不产生字节；编码、规范化、成本与限额计算不依赖原生递归深度（义务 10）。
  - F07/T04：解码器按“解码器与检查次序”的表与数位上限实现，以显式栈解码嵌套值，拒绝时与丢弃已建成的深嵌套值时不递归（义务 10），以 `Ratio::new_raw` 与新增的多项式受检构造器产生值（遗留依赖 1、3），机器字运算按义务 7，受数位上限约束的字段以不窄于其限额的类型做受检组装；数据型解码器的拒绝只有非法输入与 `ResourceLimit` 两种；模式文档记录计费的线性上界常数（义务 5）。
  - F07/T06：摘要只对 `encode` 的输出计算（`digest`）。
  - F07/T07：快照格式、快照编码器与其受检编码入口（`encodeSnapshotChecked`，对不良构的快照为 `invalid`，`encodeSnapshotChecked_error`），以及受检恢复入口：名称按字节比较，`readSnapshot` 的全部格式与限额检查通过之后才验证（遗留依赖 9）；拒绝与 `unverified` 时释放已持有的深绑定不递归（义务 10）。
  - F07/T05 与 F07/T08：其余类型与验证器（义务 2、3），以及以模块的固定向量（`encode_half`、`encode_poly`、`encode_vectors`）为准的往返测试、负例与资源用例。F07/T08 另有深嵌套测试（义务 10：往返、深值之后的多余字节、`unverified` 快照、释放），以及没有正次数项的多项式的变量名不计入字节总量的资源用例（“接收限额与度量”）。
  - F05/T01（已完成，随 PR #58 合并）：`Value` 的释放、复制与显示不依赖原生递归深度（嵌套列表，义务 10）；集合值的释放、复制、相等、`Debug`、显示、成本与检查都是手写的工作表或显式栈。
  - V08/T01（依赖 F07/T03 与 F07/T04）：登记目标 `stable-encoding`，提取原子的编码器与解码器。V08/T02：原子的精化，义务按 ENC-R01–R12 中关于原子的部分登记，并带上文的变异负例；义务 1、5（证明计费总量不超过模式文档中的线性上界）、7、9 与 `Limits.WordSized`。V08/T03（在 F07/T07 与 F07/T08 之后）：存储值的结果类别与环境快照（含两阶段恢复）的精化；义务 3 与义务 12 的逐类型扩展。

  其中 F07/T08 关于变量名“不计入字节总量”的资源用例，已按用户决定 8 随计划行改为“计入一次变量名”（见第一项）。

- **编码器计费的线性上界（cas/0.5/F07/T03、cas/0.5/F07/T07、cas/0.5/V08/T02 与 cas/0.5/V08/T03）。** casxi-cas `docs/domains/cross-cutting/stable-encoding/contract.md` 的 Charges and bounds 与 `proof.md` 的义务 `charge-linear-bound` 以输入的字节数 $m$ 陈述上界 $k (m + 1)$，而只有解码器的输入是字节；三种编码器（含受检快照编码器）的输入是值、存储值与快照，没有来源为它们给出上界或度量，原提案的义务 5 也只把上界交给解码器任务 cas/0.5/F07/T04。规格允许任意计费表，所以目前没有什么排除总是耗尽工作上限的编码器计费表。由以后的规格版本或负责人在 cas/0.5/F07/T03 实施之前决定编码器计费的线性上界及其度量（例如值的成本或写出的编码长度），版本 3 不处理；在此之前，审查建议 casxi-cas 契约写明这一上界只覆盖解码器。按 [证明目标映射](#证明目标映射) 的分工，数据值编码器的上界由 cas/0.5/V08/T02 证明，存储值与快照编码器的上界由 cas/0.5/V08/T03 证明（义务 `stable-snapshots`）。
- **存储值与快照解码器计费的线性上界（cas/0.5/V08/T02 与 cas/0.5/V08/T03）。** 原提案的义务 5 与计划行 cas/0.5/V08/T02 把计费的线性上界整体交给 cas/0.5/V08/T02 证明（上文“实施任务的剩余范围”一项按原义务 13 照录）；casxi-cas `docs/domains/cross-cutting/stable-encoding/contract.md` 的 Charges and bounds 与 `proof.md` 的义务 `charge-linear-bound` 对任意 $m$ 字节的输入陈述这一上界，因而覆盖全部解码器。cas/0.5/V08/T02 只依赖 cas/0.5/V08/T01，后者提取 cas/0.5/F07/T03 与 cas/0.5/F07/T04 中原子的编码器与解码器（“先覆盖标量、多项式与矩阵”）；存储值与快照的解码器（`decodeStoredIn`、`decodeSnapshotIn` 与 cas/0.5/F07/T07 交付的受检恢复入口）由 cas/0.5/V08/T03 精化（义务 `stable-snapshots`），而 cas/0.5/V08/T02 的依赖不含 cas/0.5/F07/T07。所以这些解码器的上界只能在 cas/0.5/V08/T03 证明，与上一项编码器上界的分工相同。本记录据此把 [需求索引](#需求索引) 与 [证明目标映射](#证明目标映射) 中 cas/0.5/V08/T02 承担的上界限于数据值解码器；是否修订计划行 cas/0.5/V08/T02 与 cas/0.5/V08/T03，由计划负责人决定。
- **内容摘要的上下文形式（cas/0.5/F07/T06）。** 摘要 `digest` 是遍历值的公开函数，casxi-cas `docs/conventions/public-api.md` 要求这样的函数接受请求上下文；规格却没有给它上下文形式、计费表与上下文失败的次序，六个上下文入口不含它。casxi-cas `docs/domains/cross-cutting/stable-encoding/contract.md` 的 Effects 还写了存储值与快照的摘要，而规格只对数据值定义 `digest`，原提案的 ENC-R09 也只说数据型编码的摘要。由以后的规格版本或负责人在 cas/0.5/F07/T06 实施之前决定摘要的上下文形式、计费与上下文失败的次序，版本 3 不处理；在此之前，审查建议把 Effects 限于数据值的摘要。
- **用户决定 8 的修订须一并确定的三点（cas/0.5/V08/T00），已结项。** 第一项的修订只对没有正次数项的多项式计入变量名，而解码器读完最后一项才知道这一点，所以不能在读到名称时计费。casxi-cas `docs/domains/cross-cutting/stable-encoding/contract.md`（Costs、Decoder budget 与 Current deviations）与规格（`minCost`、`decodePoly`、`decodeTerm`）没有确定以下三点：
  - 解码器在何处计这笔费用：在名称处对照剩余预算计费（这会改变拒绝的位置与种类），还是在各项之后；
  - 多项式的最小成本是否改为 $(1, 5)$；
  - 编码长度上界及其默认数值（一个值 537,436,160 字节，快照约 $4.3 \cdot 10^9$ 字节）如何改变。

  由下一个规格版本（即第一项的修订）或负责人把这三点与 `atomCosting` 和 `Value::environment_cost` 的修改一起确定。版本 3 确定了这三点：在各项之后计费，最小成本保持 $(1, 4)$，编码长度上界见 [版本 3 的语义变更](#版本-3-的语义变更)；来历见 [版本 3 的决定](#版本-3-的决定)；版本 3 合并（`e4449b6`），本项结项。
- **快照恢复的提交语义（cas/0.5/F07/T07）。** casxi-cas `docs/domains/cross-cutting/stable-encoding/contract.md` 的 Snapshots 与 Effects 把提交与恢复环境留给会话，而 casxi-cas `docs/features/environment/sessions.md` 没有恢复的语义。未决的是：受检恢复入口新建一个 `Environment` 还是替换已有的环境；结果带哪个版本（快照的版本，`decodeSnapshot_ofEnv` 保持同一版本）；这与会话的“版本是单调的计数器”如何一致；是否检查过时的版本。由以后的规格版本或负责人在 cas/0.5/F07/T07 实施之前为会话决定恢复入口的提交语义、版本及其与版本单调性的关系，版本 3 不处理；决定之后，Snapshots 的可达性论证（现在只列 `define`、`remove` 与 `clear`）须扩展到恢复。

## 实施结果引用

本提案不是预先填写的 PASS。规格、实现、证明与门控的实际结果只在 [0.5 阶段状态](../../progress/archive/cas-0.5.md) 及其执行记录中维护；版本 1 的再审结论见 [规格再审](../../progress/history/cas/2026-10-18-component-spec-rereview.md)。
