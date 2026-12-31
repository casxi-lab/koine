---
kind: plan-change
date: 2026-12-31
baseline: [koine@b5a43820e]
answers: [kyklo-20261225T1057Z, kyklo-20261226T2330Z, koine-20261227T0152Z, kyklo-20261227T0756Z]
resolves: [OD-Y06, OD-Y07, OD-Y08, YD-02, YD-03]
reviews: [{round: 1, role: review, commit: koine@dc72d4695, verdict: changes, sha256: 8f2bed1c614c78b266844889356fbeba319bf66fedcf80ea04d8af19a5670d4e}, {round: 1, role: verify, commit: koine@d3c6d31b5, verdict: pass, sha256: ea6e3f4591045aa2bc83afc737d6338e00656cdf238f53466cae28da6fca51f2}]
---

# 计划变更记录：把负责人已定的四件写进计划，关闭两条发现

- 日期/时区：2026-12-31（America/Los_Angeles；时刻都是 UTC）；负责人的决定作于 2026-12-25 至 2026-12-26。
- 性质：负责人批准的计划变更，项目会话做，单独一个 koine PR，按 TS-03 不计入任何任务预算。只把他已定的写进计划：任务行、判据、分母、依赖、推进队列、预算与阶段门都不变。
- 依据：
  - **OD-Y07**：过门时没有了结的跨项目硬期限怎样跟，选“跟 kamp 一样改（推荐）”。同一次的第二题“换账号”答“换过去”，不登号。回答文件 `artifacts/kyklo/owner-answers/owner-answers-kyklo-20261226T2330Z.json`，SHA-256 `0e396e9fd7305202a2095db16797a841a6fe1795193a2db3d3a5397cdc1b2154`。
  - **OD-Y08**：0.1 各批派几名代理，他自己写“任务会话自行决定”。题面写明管 0.1 整版，审查人数与档位照计划，要多派或换更强的档位时再问。回答文件 `artifacts/kyklo/owner-answers/owner-answers-kyklo-20261227T0756Z.json`，SHA-256 `50ce41c26d68d3918b7aa287ef099d1d035a88963e232083fd4a74119e05759b`。
  - **OD-D698**（koine）：合并与清理不逐个问负责人；范围写在 [跟踪约定](../../../docs/governance/tracking.md#一次工作的记录流程) 的“合并与清理不逐个问负责人”一条，那里点名 kyklo 的 OD-Y04 照它改。回答文件 `artifacts/koine/0.4-line/answers/owner-answers-koine-20261227T0152Z.json`，SHA-256 `6a0a5d2cda0f8423dd90d3ebf37023d14402af4cc42a1b907128f30dc07263e5`。
  - **OD-Y06**：批准合并立项 PR（koine#1679），选“批准，等自检通过再合并（推荐）”。PR 已照此合并，没有要改的文字，由本记录记入。回答文件 `artifacts/kyklo/owner-answers/owner-answers-kyklo-20261225T1057Z.json`，SHA-256 `ff845c33c94c7d61d4ccc116078cf362f3ddedab38801bac0a5e999de1e235d6`。
- 基线：koine@b5a43820e。

## 变更

| 位置 | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| [交付计划](../../../plans/kyklo.md#标签与滚动实例化) 的“过门时交代期限” | 由计划变更各建一个 S 级任务 | 由计划变更登成延后的发现，写明解除条件与最晚何时，不建任务，由项目会话跟，到期不自动提醒；怎样承接与了结同 kamp | OD-Y07 |
| 交付计划的“活动位与会话”，项目会话 | “Kyklo 目标全集研究” [fe1ea9] | “Kyklo 0.1” [6feaea]，2026-12-26 接手 | `kyklo-20261226T2330Z` 第二题 |
| 同一条，代理数 | 每批问代理数与各角色的档位 | 0.1 不逐批问：写作与核对派几名由任务会话自行决定；审查人数与档位照“精简规则”，审查多派人或换更强的档位先问 | OD-Y08 |
| 交付计划的“合并” | 计划变更、ADR、转公开、标签与改别的项目页面仍经负责人 | 审查与 CI 都过的 PR 由 kyklo 的会话合并；仍先问他的照跟踪约定列出 | OD-D698 |
| [0.1 阶段计划](../../../plans/kyklo-0.1.md) 的“负责人审批” | IF-12 登记 PR 的合并与 0.1 过门之后的计划变更要他批准 | 两样都由 kyklo 的会话合并；另写明 0.2 的实例化仍先问他 | OD-D698 |
| [ADR-0126](../../../docs/decisions/0126-kyklo-project.md) 页首“后续变更” | 暂无 | 写上以上四件；正文不改 | 随以上各项 |

交付计划“对外的请求”一条里，正式的分界 ADR 合并之前负责人再批准一次，这句不动。它是他答 kamp 时定的（`kamp-20261224T0016Z`），早于 OD-D698；留着是因为稿子里有他没有逐条定过的内容（[分界稿](../../../docs/proposals/kamp-boundary.md) 的“送批时写明”一段），照 OD-D698 也仍先问他。

## 关闭的两条发现

两条都由立项带出（OD-Y02、OD-Y06，[ADR-0126](../../../docs/decisions/0126-kyklo-project.md)）：请别的项目把写着“没有立项”的旧话改掉。2026-12-31 在 koine@b5a43820e 上逐处看过，都已改好。

- **YD-02**（kosmo）：koine#2040（koine@33f6987b1，[记录](../kosmo/2026-12-26-slots-and-kyklo-plan-change.md)）改了目标全集的各处，并复核了 ADR-0033 的发布次序，结论是不变。需求文档里讲几何对象的一句还没有改，由 kosmo 自己的 UD-220 跟（低，承接 `kosmo/0.3/F07/T04`）。
- **YD-03**（kamp）：koine#2009（koine@6a59df9c4）改了交付计划、目标全集与 0.1 阶段计划的各处；剩下写着“没有立项”的几句，都是标明已了结的旧事。触摸一条（ADR-0116 决策 19）还没有复核，由 kamp 自己的 WD-06 跟（中，0.2 实例化时问负责人，推荐不改）。

YD-01（krepi 的计划文字）、YD-04 与 YD-05（都等 0.2 实例化）仍开着。

## 旧新对照

无：不改编号，不拆分、不取消任务。

## 核对

- 没有新增、改写或取消任务行，依赖图、活动位、预算与止损线不受影响。
- 改动由脚本写，每处原文先核对恰好出现一次；四个 SHA-256 与文件核对相符。
- 审查：级 0，1 轮 1 个视角，对准 koine@dc72d4695，结论是要改，没有高级，中 3、低 5、nit 2，逐条核实后都已采纳。最要紧的三条：漏列 OD-D698 的回答；“合并”一条没有写明改判据与分母仍要他批准；YD-03 漏写触摸的复核还没有做。改正另由 1 人核对（koine@d3c6d31b5），通过。
- 抽取器与其余检查以本 PR 的 CI 为准。
