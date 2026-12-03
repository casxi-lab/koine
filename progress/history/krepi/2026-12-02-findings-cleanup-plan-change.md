---
kind: plan-change
date: 2026-12-02
tasks: [krepi/0.1/V00/T17, krepi/0.1/V00/T18, krepi/0.1/F02/T03, krepi/0.1/F03/T01, krepi/0.1/F03/T02, krepi/0.1/F03/T03, krepi/0.1/F03/T04, krepi/0.1/F03/T05, krepi/0.1/F03/T06, krepi/0.1/F04/T00, krepi/0.1/F04/T01, krepi/0.1/F04/T02, krepi/0.1/F04/T03, krepi/0.1/F04/T04, krepi/0.1/F04/T05, krepi/0.1/F04/T06, krepi/0.1/F04/T07, krepi/0.1/F04/T09, krepi/0.1/F04/T10, krepi/0.1/F05/T00, krepi/0.1/F05/T01, krepi/0.1/F05/T02, krepi/0.1/F06/T00, krepi/0.1/F06/T01]
resolves: [KD-11, KD-21, KD-32, KD-33, KD-47, KD-48, KD-53, KD-59, KD-60, KD-65, KD-81, KD-130, KD-251, KD-289, OD-K56]
artifacts: [progress/data/krepi-0.1/findings-cleanup.tsv, progress/data/krepi-0.1/findings-cleanup-plan-change.tsv]
---

# krepi 0.1 计划变更（2026-12-02）：发现登记清理，新增 krepi/0.1/V00/T17 与 krepi/0.1/V00/T18

- 日期：2026-12-02（America/Los_Angeles；下文时刻为 UTC）。
- 性质：负责人批准的计划变更（TS-06），不属任何任务的批次。它只记录负责人的决定，按 TS-03 不计入任何任务的预算；不写 ADR。“负责人第 n 项”指项目组 `artifacts/krepi/v01-t01/owner-answers.md` 中的编号。扫查的原始结果、提案与核对报告在项目组工件目录 `artifacts/krepi/findings-scan-2026-12-02/`，不入库。
- 基线：koine main@`7c87844c`，krepi main@`ff01f416`（标签 `v0.1.0-dev.1`）。
- 随改的各处按 [跟踪约定](../../../docs/governance/tracking.md#编号与变更) 的八类，列在附表 [`findings-cleanup-plan-change.tsv`](../../data/krepi-0.1/findings-cleanup-plan-change.tsv)。发现登记 166 条的逐条处置在 [`findings-cleanup.tsv`](../../data/krepi-0.1/findings-cleanup.tsv)。

## 依据

- **负责人第 288、289 项（12-02T23:3xZ）。** 负责人要求扫查发现登记中“没有承接任务、或已处置却没标”的条目。扫查选了 8 个扫查代理、1 个核对代理，提案交负责人定，由本会话开这个 PR。本线 23:17Z 已交出，这件事是负责人给本会话的例外。
- **扫查。**
  - 8 个代理各看约 21 条，对照 krepi main 与 koine 记录给出处置与证据。
  - 1 个代理照登记规则核对整份提案，结论“改后接受”，16 条意见都已并入。主要是三类：同类条目被不同组分开处置；处置后的承接任务列写法；要负责人定的题互相重叠。
  - RESOLVED 的证据由本会话逐条复核。
- **负责人第 290–293 项（12-03T00:0xZ，都是推荐项）。**
  - A 组 110 条照提案。其中措辞漂移的行，以本决定作 [ADR-0073](../../../docs/decisions/0073-koine-record-size.md) 决策 8 的“由负责人另定”。
  - B 组 21 条文档漂移，立一条 S 级文档对账行。
  - C 组 14 条形式化工具与门的积压，立一条 S 级工具收尾行。
  - D 组 21 条照各行的推荐。
- **负责人第 294–296 项（12-03T00:2xZ）。**
  - koine 0.2 线已交出，`koine/0.2/C00/T00` 批 2（拆分 krepi 页面）没开 PR。负责人选在当前 main 上先合这次清理（推荐项）。拆分照 Koine 0.2 的答复，由接手方在新基点上重算。
  - 两条新行都归 `v0.1.0`（推荐项）。
  - T17 排在当时三个活动条目之后的第一位（非推荐项；推荐的是排在所属检查点末尾）。
- 这些决定登为状态页“已决定”的 OD-K56。

## 新行

- **`krepi/0.1/V00/T17` 文档对账（S）。**
  - 承接 21 条：provable-subset 一页与资格用例不符、FV 与 `proof.md` 的措辞与引文、域页面缺节或过时、`documentation.md` 的定义，以及 KD-231 的向量测试改名。
  - 这些条目原写“下一个改动该页的任务”，已有几个任务改过这些页，都按 TS-01 不纳入，一直悬着。
  - 没有验收依赖。预算：krepi ≤2 个 PR；完整门 ≤1 次，只在改名 PR 按路径判定受影响时。
- **`krepi/0.1/V00/T18` 形式化工具收尾（M）。**
  - 承接 14 条：`xtask/src/formal/` 的小修与缺失的测试、镜像与金丝雀作业的 workflow 命令停用、guard 的 `spec` 标签规则、门输入纳入 `tools/` 与 `.github/scripts/`，以及 ADR-0023 第 2 节的措辞。
  - 依赖 `krepi/0.1/V00/T11`：两行都改 guard 与门的运行。
  - 预算：krepi ≤3 个 PR，完整门 ≤2 次。
  - 门输入定义与 ADR-0023 的措辞，由本行开工时的计划变更改。
- **判据。**
  - 两行的 D1 都对冻结的条目逐条计数，每条或照“建议归属”改，或由开工记录写明不改的理由，交负责人认可。
  - 其余判据照 `krepi/0.1/V00/T16` 等先例写，由设计定，交审查与负责人。
- **队列与检查点。**
  - 新行排第 65、66 位，原第 65–92 位各加二，共 94 项。两行都属 `v0.1.0`（20 项）。
  - 活动位仍是 `krepi/0.1/F03/T00`、`krepi/0.1/V00/T11`、`krepi/0.1/V08/T00`。T17 是第 4 个可执行条目，有空位时进入。

## 随下一次计划变更改的三条（D 组）

- KD-47：[触发检查](../../../docs/governance/proof-development.md#触发检查) 末尾加第 13 行。快速线的阻塞作业或完整线的非形式化作业超过时限的 80% 时，在负责工程基座的 F 里程碑新建 S 级提速行，并登记发现（先例 `krepi/0.1/F00/T09`）。
- KD-48：[krepi 交付计划](../../../plans/krepi.md)“CI 与实机”一条写明，CodeQL 默认设置跑在 x64 上，是 arm64 一句的例外。
- KD-53：[共用判据](../../../plans/krepi-0.1.md#共用判据) 加 FD（功能文档），22 个尚未开工的 F 行的交付物引用它。哪一份文档由开工记录定，不提供机制的行写明不写，不增判据条数。
- 三条随本记录 RESOLVED。

## 发现登记的处置

| 处置 | 条数 | 去向 |
| --- | --- | --- |
| RESOLVED | 14 | A 组 8（KD-21、33、59、60、81、130、251、289），D 组 6（KD-11、32、47、48、53、65） |
| DEFERRED | 46 | 移入“已处置”。每行写目标全集条目与解除条件，多数是 0.2 实例化 |
| TRANSFERRED | 4 | KD-49、86、87、88，组织级 Actions 设置与账单，交 koine 线登记承接 |
| 改归 | 56 | T17 21 条、T18 14 条、其他 PLANNED 或 IN PROGRESS 的任务 21 条 |
| OPEN，补一句 | 8 | KD-42、313（krepi 维护 PR 修钩子）；KD-189、187、238、252、290、314 |
| 维持 | 38 | 不改 |

- 移入“已处置”的行，“建议归属”末尾都加一句：负责人 2026-12-02 定的状态、OD-K56 与本记录的链接，以及理由或解除条件。承接任务列不改。
- 改归的行，承接任务列写新的任务，“建议归属”末尾写明改归它与依据（ADR-0070 决策 13 情形 (i)）。原承接中已关闭任务的部分已交付的，也写明。
- 处置后，上表 102 条、已处置 212 条。

## 核对与告知

- `check-docs.py`、`check_krepi_stages.py`、`check_metadata.py` 与 `git diff --check` 的结果写在 PR 正文。
- 活动位用改好的 worktree 重做的数据包核对。
- 告知：
  - koine 线：TRANSFERRED 4 条、KD-42 中其余仓库的钩子，以及 `docs/governance/proof-development.md` 的第 13 行。
  - kalyx 0.2、kosmo 0.1：各自页面所引 krepi 位次已顺延。
  - kyto 0.1。

## 不改的

- 其他任务行的判据、依赖与预算。已合并的开工、批次与关闭记录。ADR 正文。
- “下一步”的三个活动条目及其本批判据。
- 已关闭阶段的页面与研究稿中的位次。
