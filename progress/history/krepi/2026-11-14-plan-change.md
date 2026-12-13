---
kind: plan-change
date: 2026-11-14
tasks: [krepi/0.1/V00/T05]
baseline: [casxi-build@ad6f324, krepi@437315b]
findings: [KD-184]
resolves: [OD-K27]
---

# krepi 0.1 计划变更（2026-11-14）：comparator 的放行名单

- 日期：2026-11-14（America/Los_Angeles）。
- 性质：负责人批准的计划变更（TS-06），改写已开工任务 `krepi/0.1/V00/T05` 的 D1；只记录负责人决定，按 TS-03 不计入任何任务预算，不另写 ADR。改动的任务行登记在 [旧编号对照](../../../plans/krepi-id-migration.md#krepi01v00t05-批-3-之前的计划变更2026-11-14)。
- 依据：负责人 2026-11-14 在批 3 开始前以结构化问题作答。第 1 题（挑战写不出的名字与 comparator 名单的关系）选“停下先做计划变更”，不是推荐项（推荐的是名单取写得出的成员并登记发现）；OD-K27（变更的内容）选推荐项“取审计放行的公理，失败即关”，即评审修正后的 R1。同日另两题是批内决定，记入批 3 的记录。
- 基线：casxi-build main@`ad6f324`；krepi main@`437315b`；Lean v4.35.0；Aeneas@`4acbb6d`。
- 检查：`scripts/check-docs.py` PASS（`krepi_stage_tasks=84`、`krepi_stage_depth=16`、`krepi_stage_handoffs=3`）；`git diff --check` 无输出。

## 输入

材料在项目组工件目录 `artifacts/krepi/v00-t05/batch3/` 下，没有入库：批 3 计划 r2（`plan.md`）、调研（`plan-change-research.md`）、候选规则（`plan-change-options.md`）、评审（`plan-change-critique.md`）与负责人的回答（`decisions-2026-11-14.md` 第 1、4 项）。

评审更正了候选的前提：`bv_tac` 也在证明模块中生成原生判定公理。本次重读：

- Aeneas `backends/lean/Aeneas/Tactic/Solver/BvTac/BvTac.lean:104–105`、:114–129：预处理没有证完的目标交给 `bv_decide`。
- Lean `Lean/Meta/Tactic/BVDecide/Main.lean:41–52`、`Prover/Bitblast.lean:39`、`Lean/Meta/Native.lean:75–82`：化简没有证完时经 `nativeEqTrue` 在当前模块加一条公理，每处使用一条；Prop 目标的证明不导出（`Lean/Elab/SyntheticMVars.lean:475–488`），名字是私有的（`Lean/CoreM.lean:123–124`）。
- krepi `docs/formal-verification.md:1745–1746` 已写 `bv_tac` 能通过源文本规则。

起草候选的只读会话在 casxi-build worktree 运行过一次 `git fetch -q`（更新了远程跟踪引用并写入对象，没有提交或推送），偏离了只读的要求，记于此。

## 决定

| 项 | 内容 | 落点 |
| --- | --- | --- |
| a | `permitted_axioms` 取该目标已证定理在同一运行的公理审计中报告并放行的公理，另加 `propext`、`Classical.choice`、`Quot.sound`，`sorryAx` 与证明模块的私有名字除外，是该目标放行集合的子集；挑战写不出的名字不另放行：证明模块中的原生判定（含 `bv_tac` 的 SAT 阶段）判 REJECTED 或工具失败，被用到而只在挑战导入之外声明的受信公理或 `axioms.json` 公理判工具失败；退出码 2、“构建没有成功”与两个负例照旧 | `krepi/0.1/V00/T05` D1 中 comparator 的括号 |
| b | 0.1 中证明模块里的原生判定过不了 comparator，第一个需要它的目标先经计划变更另立 S 级行；“合并前的硬门”的名单按 a 写 | krepi 交付计划护栏 13，“证明的校验阶梯”的“每次门运行”与“合并前的硬门”；0.1 计划“陈述检查点与证明护栏”一条 |
| c | 同 b | 内核形式化契约校验阶梯第 4、5 项 |
| d | G-25 的读法注记，测试列不变 | ADR-0023 页首“后续变更”一条 |
| e | 登记改动的任务行；OD-K27、KD-38、KD-184 | 旧编号对照新的一节；0.1 状态页 |

a 的来由（评审第 3 节）：

- 标准公理总列出：Lake 的公理遍历比 Lean 的宽（`lake/Lake/Check/Util.lean:14–30`），只列审计报告的名字可能误判 REJECTED。
- “或工具失败”：私有名字不列出，判 REJECTED；非私有而形同原生判定的名字（`backward.proofsInPublic` 或元程序 `addDecl`）被列出，挑战没有它，`leanexport` 中止。
- “被用到”：未用到的登记名与模型改成 `def` 的模板声明都不列出。
- `sorryAx` 除外：同时在 comparator 一侧关上 [开工记录](2026-11-13-v00-t05-start.md) :66 所记的缺口。

## 待负责人决定的变化

OD-K27 登记时即由负责人决定，记入 0.1 状态页“已决定”子表；编号接在 OD-K26 之后。

| 编号 | 事项 | 负责人 2026-11-14 的决定 | 落点 |
| --- | --- | --- | --- |
| OD-K27 | comparator 的 `permitted_axioms` 怎样取，挑战写不出的名字怎样结论 | 推荐项（R1，按评审修正），即上表 a；0.1 中第一个需要证明模块原生判定的目标（很可能是 `krepi/0.1/V01/T01` 的 `bv_tac`）先经计划变更另立 S 级行，届时在本题未选的两项“用到已登记原生判定的定理不跑 comparator”与“原生判定只许在陈述侧可信模块”之间选；批 3 照常进行 | 上表 a–e |

## 发现登记

- KD-38：建议归属加一句：库中原生判定经审计放行后 comparator 随之列出；`tcb.json` 中库原生判定项的写法仍等第一个使用者（krepi `docs/formal-verification.md:1644–1645` 把 `file` 定为受跟踪的手写文件，:1749–1751 写尚无登记表放行它们）。KD-38 留在发现登记。
- KD-184 新登记：`bv_tac` 的 SAT 阶段在证明模块中按每处使用生成私有原生判定公理（见“输入”），按 a 过不了 comparator；审计放行它们要每个声明 1 个 `native-decision` 项，OD-K18 没有预计；“其余预期为 0”的各处（内核形式化契约 :47、:151，0.1 计划 :385；:386 作“6 条……之外预期为 0”）对这类使用不成立。建议归属：第一个使用者（很可能是 `krepi/0.1/V01/T01`）开工之前另立 S 级行。

## 核对

- TS-06：D1 改写，判据仍为 6 条（TS-02）；开工记录附录 A 的 G-25.1、G-25.2 不变。G-25.2 由批 3 计划从名单中明确去掉 `propext`，标准公理总列出不影响它。
- 不放宽：审计放行的名字都经 `lean::allows`（krepi `xtask/src/formal/lean.rs:453–478`），三条标准公理在每一种的放行集合中，所以名单是放行集合的子集；Lake 仍独立遍历解答的公理，审计漏报的公理判 `Illegal axiom detected`。
- Lake 的出处重读（工具链 `src/lean/` 下）：`lake/Lake/CLI/Check.lean:524–531`、:394–397，`lake/Lake/Check/Compare.lean:67–87`，`lake/Lake/Check/Axioms.lean:44–50`，`LeanExport/Basic.lean:252–254`：同一张名单两侧导出与比较，名字缺失即中止，解答的公理按名字检查。
- 0.1 计划 :110、:382，交付计划 :128、:228、:229，内核形式化契约 :47、:48，ADR-0023 :16 都在原行内改，行数不变；验收依赖、推进队列、PR 预算与完整门上限合计都不变；OD-K27、KD-184 此前没有用过。

## 前后对比

| 项 | 变更前 | 变更后 |
| --- | --- | --- |
| 任务 | 84 | 84 |
| `krepi/0.1/V00/T05` 的判据与冻结分母 | 6 条；D2 41 项 | 不变 |
| 依赖深度（未完成、含自身） | 16 | 16 |
| comparator 的名单 | 等于放行集合 | 审计报告并放行的公理加三条标准公理，`sorryAx` 除外 |

## 改动的文件

[0.1 阶段计划](../../../plans/krepi-0.1.md)（a，该行其余文字不变；b 的 :110）、[krepi 交付计划](../../../plans/krepi.md)（b）、[内核形式化契约](../../../docs/architecture/kernel-formal-verification.md)（c）、[ADR-0023](../../../docs/decisions/0023-krepi-proof-gate.md)（d）、[旧编号对照](../../../plans/krepi-id-migration.md#krepi01v00t05-批-3-之前的计划变更2026-11-14) 与 [0.1 状态](../../projects/krepi-0.1.md)（e）。

## 预算

- 本 PR 只记录负责人决定，按 TS-03 不计入任何任务预算。
- `krepi/0.1/V00/T05` 仍为 M，≤4 PR，完整门 ≤2 次；批 3 的行数上限由同日第 2 题写定（任务合计 1,350），记入批 3 的记录，本变更不改。

## 未做

- krepi 不改：实现、测试与文档在批 3；批 3 计划 r3 在本变更合入后写。
- 开工记录只在末尾追加“开工后的计划变更（2026-11-14）”一节：其 :231、:312（冻结判据 D1 的逐字引文）、:317 按本变更读；正文不改。
- ADR-0023 正文、OD-K18 对 `bv_tac` 的允许、`krepi/0.1/V00/T10` D1、`krepi/0.1/V00/T04` D3、可信基表与内核形式化契约校验阶梯第 4 项中的“其余预期为 0”都不改（KD-184）；模型差分的 S 级行不受影响。
- Linear 未同步（OD-K05）。
