---
kind: plan-change
date: 2026-12-22
tasks: [kalyx/0.3/F05/T02, kalyx/0.3/F05/T00, kalyx/0.3/V04/T01]
baseline: [koine@457c01218, kalyx@afd337d21]
findings: [CD-127, CD-128, CD-129]
resolves: [OD-C77, OD-C78]
---

# 计划变更记录：kalyx 0.3 的 RolePresence 加第四种取值，命令入口契约由 F05/T02 先改成实况，V04/T01 的拆法随证明 PR 补写（OD-C77、OD-C78 第 2 题）

- 日期/时区：2026-12-22（America/Los_Angeles）。
- 性质：负责人批准的计划变更（TS-06），按 TS-03 不计入任务预算。
- 依据：OD-C77 的两题与 OD-C78 的第 2 题，都选推荐项；依次是回答文件的第 1、2、4 题。回答文件 `artifacts/kalyx/0.3-line/owner-answers-kalyx-20261223T0248Z.json`（不入库），SHA-256 `5c7e3c9dfebddc883f38f4cee0cb045c9b08ae33c8c6ac1338ae3c713aa1aa18`。
- 基线：见 YAML 头，行号都在这两个提交上取。

## 变更

| 位置 | 原来（节略） | 改为 | 批准 |
| --- | --- | --- | --- |
| [ADR-0105](../../../docs/decisions/0105-kalyx-0.3-session.md) 页首“后续变更”第 (1) 项，正文不改 | 决策 10 的 `RolePresence` 有 `Required`、`Optional`、`Repeatable` 三种取值 | 加第四种 `RequiredRepeatable`（至少一项、可以多项）；“缺必需角色”含 `Required` 与它两种，命令行与 REPL 契约同改。由 `kalyx/0.3/F05/T02` 批 2 落地 | OD-C77 A1 |
| 同上，第 (2) 项 | D2 专节第 4 条末尾：命令入口契约的 `Status` 与 `Current deviations` 由 `kalyx/0.3/F05/T00` 更新 | `kalyx/0.3/F05/T02` 批 3 先改成实况，会话一项写明还没有实现；`kalyx/0.3/F05/T00` 做完再更新 | OD-C77 A2 |
| [`kalyx/0.3/F05/T02`](../../../plans/kalyx-0.3.md) D2 | 退出码表写进命令入口契约 | 同一批另补 Interface 一节的公开名字清单，并把上述两处改成实况；已会签的文字不动 | OD-C77 A2 |
| [`kalyx/0.3/F05/T00`](../../../plans/kalyx-0.3.md) D6 | 契约中受本行影响的各项与已会签的草案一致 | 同一批另更新 `Status` 与 `Current deviations` 中的会话一项 | OD-C77 A2 |
| [`kalyx/0.3/V04/T01`](../../../plans/kalyx-0.3.md) D3 | 拆法在陈述 PR 中冻结 | 加注：一次性的例外，由证明 PR 补写进 binary64 契约，经独立审查后勾选。判据的其余文字与分母（45）不变 | OD-C78 A2 |

## 说明

- **第四种取值。** 公开的四种与内部枚举 `Presence` 一一对应（`kalyx@afd337d21:src/command/operands.rs:29–39`）。现在用到第四种的只有 `subs` 的 `binding`（`kalyx@afd337d21:src/command/dispatch.rs:494–499`）。
  - 两份契约要改三处，都由 `kalyx/0.3/F05/T02` 批 2 改：命令行契约（`kalyx@afd337d21:docs/components/cli/contract.md:170–171`）与 REPL 契约（`kalyx@afd337d21:docs/components/repl/contract.md:158`）只把 `RolePresence::Required` 算作必需，改为含第四种；命令行契约 201–207 行的枚举加一个取值。
  - 命令入口契约的退出码表写的是签名中标 required 的角色，操作索引把 `binding` 写作 required repeatable（`kalyx@afd337d21:docs/components/command/contract.md:1405`、`:609`），与四种取值相合；会签的文字不改，不必再送 krepi。
  - 计划页不为这一题改：`kalyx/0.3/F05/T02` D3 只写照 ADR 的结论做，没有列出取值。
  - 冻结的[读法表](../../data/kalyx-0.3/f05-t02-readings.tsv)改两条读法：R21 写“只有三种取值，怎样表达交负责人”，改读作用第四种取值表达；R26 写 `start_symbol` 的 8 个读法名字随给 kosmo 的补充告知写明，改读作批 2 落地时另告知一次。数据文件不改，D3 的分母仍为 69。
  - 给 kosmo 的补充告知只写第四种取值：`artifacts/kalyx/0.3-od-c77/kosmo-notice.md`，SHA-256 `eebde6b23d114f4a1d6316d540cd574489fe05bb21c43cf56fe72b59ee8f024f`，由负责人转交。
- **契约的三处。** 名字清单在 Interface 一节（`kalyx@afd337d21:docs/components/command/contract.md:275–279`），缺 5 个：`OperationMeta`、`RoleMeta`、`RolePresence`、`operations`、`operation`。Status（207–218 行）仍说本版操作不读角色，Current deviations（1978–1980 行）写没有偏差。批次照[开工记录](2026-12-22-f05-t02-start.md)，仍是批 3 勾 D2。这几处不计入 D2 冻结的分母（21 条退出码条件），由批 3 的记录逐处写证据。
- **拆法。** 陈述 PR `kalyx#172`（合并为 `kalyx@bba527fd2`）没有写拆法，[批 1 记录](2026-12-22-v04-t01-batch1.md)因此没有勾 D3。分法在开工时已由[变异表](../../data/kalyx-0.3/v04-t01-interval-mutants.tsv)定好（21 个与 24 个），不改。补写的位置是证明 PR `kalyx#179`（写作时还没有合并）中 binary64 契约的 “Planned refinement targets for directed rounding and intervals” 一节。
- **两个决定编号怎样计入。** `resolves` 写决定编号，不能只写其中一题（[文档元数据](../../../docs/governance/metadata.md#历史记录)）。本记录列 OD-C78 只指第 2 题；第 1 题由另写的 ADR 作结，它的 `concludes` 也列 OD-C78。两处都列时，台账的“记入”取 main 上先列出它的一份（[`atlas/README.md`](../../../atlas/README.md) 中 “Where a decision is recorded” 一条）。先例是 OD-C63：ADR-0105 只解决三题中的第 3 题，照列。

## 发现

- （中）CD-128：会话中 `eval`、`expand`、`diff` 一类读 `input` 的操作能不能含用户函数调用，契约没有写明，字面也不一致。会话契约说操作数的解析对着 `UserCallTable` 的只读视图进行（`kalyx@afd337d21:docs/components/session/contract.md:176–180`）；命令入口契约说各操作都用 `parse` 读（`kalyx@afd337d21:docs/components/command/contract.md:690–694`），而 `parse` 传空表。归 `kalyx/0.3/F05/T00`（解析留成可带函数表）、`kalyx/0.3/F06/T00`（交付 `parse_with_calls`）、`kalyx/0.3/F06/T01`（接进会话的求值，补正例与负例）。
- （中）CD-129：集合字面量与程序由哪个操作、哪个起始符号读，契约没有写明：单独一行 `[1, 2]` 与 `col-*` 的操作数；`session-set` 所包的请求用哪个操作读集合字面量（`kalyx@afd337d21:docs/components/session/contract.md:134–138` 只说带着该请求的各字段）；执行 `program { … }` 的操作叫什么（`kalyx@afd337d21:docs/components/program/contract.md:226–228` 没有给名字，会话操作的闭合清单中也没有，`kalyx@afd337d21:docs/components/command/contract.md:649–672`）。归 `kalyx/0.3/F05/T00`、`kalyx/0.3/F05/T04`、`kalyx/0.3/F06/T01`。
- 以上两项是核对 kosmo 0.3 的询问时看到的，不在本次批准之内，只登记；要改会签的文字时先送签。
- （低）CD-127：命令入口契约还没有实现的几项，写进 Current deviations（1978–1980 行）之后由谁删去，计划没有写；CD-120 只说了会话一项由 `kalyx/0.3/F05/T00` 更新。建议由实现它们的任务各自更新：
  - 行模式的第 5 个字段（`kalyx@afd337d21:docs/components/command/contract.md:1405`）由 `kalyx/0.3/F05/T03`，REPL 的退出码（同一行）由 `kalyx/0.3/F06/T03`；
  - 会话操作中 `kalyx/0.3/F05/T00` 做完仍没有的四个（同页 662–671 行）：`assume`、`assumptions` 由 `kalyx/0.3/F05/T01`，`fn`、`call` 由 `kalyx/0.3/F06/T01`。
  - 只有 `kalyx/0.3/F05/T03` 的预算列了命令入口契约的一批，其余三行开工时定。
- CD-118、CD-120 等 `kalyx/0.3/F05/T02` 批 2、批 3 改完再处置。

## 旧新对照

没有新增、拆分、取消或改号，分母与批次的划分都不变。改动的三条判据都还没有勾选，不写 `criteria_reopened`，本记录因此要先于 `kalyx/0.3/V04/T01` 的关闭记录与 `kalyx/0.3/F05/T02` 批 2、批 3 的记录合并。

## 核对

- 算出来的数都不变。脚本 `artifacts/kalyx/0.3-od-c75/scripts/check_plan.py` 对改动前后的计划各跑一次（输出在 `artifacts/kalyx/0.3-od-c77/draft-checks.txt`），都是 ALL OK：63 个任务，214 个 PR，完整门 54 次，1.5 倍线 321，19 个任务行含级 2 改动，队列第 1–63 位，链深 11。
- 四处都在原行内改，两页的行号不变。
- 审查：级 0，两轮，每轮一名没有参与起草的代理。第 1 轮看草稿，changes（报告 `draft-review-od-c77.md`，SHA-256 `b5439bce71ff7bfa241423805553e21bb0bc9dbbcc9e48c09766b1a6f85518dd`）；第 2 轮看 `koine@56a136547`，changes（中 1、低 3，`review-r2.md`，SHA-256 `e0c4f16528531114c2d0a622d11adb2f740b38abb3ee12c32c5ac7b9bd819ed5`）；意见都已改入。两份在 `artifacts/kalyx/0.3-od-c77/`，不入库。
