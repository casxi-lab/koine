---
kind: maintenance
date: 2026-12-19
resolves: [KD-189, OD-K94]
---

# 2026-12-19：有效豁免期间的每周 fresh 运行不另登记发现（krepi 的 KD-189，OD-K94）

- 日期/时区：2026-12-19（America/Los_Angeles）。
- 依据：负责人选推荐项 OD-K94（见[负责人的决定](#负责人的决定)），落实 OD-K56 对 KD-189 的决定：在 krepi main 写入第一条豁免之前，由执行 krepi 线的会话以负责人批准的维护记录或计划变更改写 [证明驱动开发规范](../../../docs/governance/proof-development.md#常设重验豁免与金丝雀)（下称 PD）“金丝雀与校准”的处理一条（[krepi 0.1 状态](../../projects/krepi-0.1.md#已处置) 中 KD-189 一行）。不对应任务行，不占活动位，不计入任何预算：KD-189 写明写入豁免的任务不承担这项改动。不写 ADR：只改 krepi 一条查看规则的处理，不增改种类、键、检查或测试。
- 执行：Krepi 0.1 项目会话写，复核 1 名（opus + xhigh）；分支 `docs/krepi-pd-waived-fresh`，基点 koine@`0ee988e4`。原始输出在项目组工件目录 `artifacts/krepi/pd-waived-fresh/`（不入库）。

## 问题

PD 的处理一条要求“校准或 fresh 运行重跑后仍不是 VERIFIED 时，同样登记发现并写明修复归属”（koine@0ee988e4:docs/governance/proof-development.md:129）。而 krepi 的门对用了豁免的运行：

- 合并通过，但结论是 `REJECTED`，不会是 `VERIFIED`（krepi@694dc76:docs/formal-verification.md:1595–1598、:1612–1616）；
- `formal receipt` 至多称它 `WAIVED`，带 `--require-fresh` 时拒绝任何持有豁免的记录（同文件 :1630–1634、:1668–1673）。

所以豁免有效期间，main 每周的 fresh 运行都不是 VERIFIED。照字面，每周都要另登一条发现，与承接这项豁免的条目或任务重复。这种结论也不是可重跑的基础设施故障（PD :128）。

krepi main 至今没有豁免（krepi@694dc76:verification/waivers.json 的 `waivers` 为空）。第一条将由 `krepi/0.1/F03/T01` 批 1（objects 源码 PR）写入，由同一任务的批 3（证明 PR）撤去，不转 `krepi/0.1/V00/T08`（koine#1417 中该任务的计划变更记录第 6 点）。KD-189 的例句只说了已由 `krepi/0.1/V00/T08` 条目承接的豁免，没有覆盖这种由写入它的任务以后续批撤去的豁免。

## 负责人的决定

- **OD-K94**：本会话以问题工具问一题（回答于 2026-12-20T03:47Z 之前，UTC）。题面：F03/T01 批 1 会在 krepi main 写入第一条 FV 豁免，照 OD-K56 之前要改写 PD 的处理一条；有豁免时每周 fresh 运行必为 REJECTED，照字面每周都要再登一条重复发现，怎样改？选项：
  1. “豁免期内记运行 ID、不另登记”（推荐）：加一句，fresh 运行只因所用的有效豁免而不是 VERIFIED 时，不重跑、不另登记，每周运行记录写运行 ID、所用豁免与承接者（`krepi/0.1/V00/T08` 条目，或写入豁免、以后续批撤去它的任务与批次）；豁免过期或承接者关闭时仍有豁免，照原句登记。维护记录 1 份，本会话写，复核 1 名 opus xhigh，告知各项目后合并；不计任务预算，现在就做。
  2. “只照 KD-189 例句，限 V00/T08 承接的”：F03/T01 批 1 的 objects 豁免照原句每周登记发现。
  3. “先不改，等 F03/T01 批 1 要合并时再说”。
- 回答选 (1)；回答文件 `artifacts/krepi/answers/owner-answers-krepi-525.json`（项目组工件目录，不入库），SHA-256 `ec610e9adf0261e0282fd904360076f27cc7b1f8b51e407095ab0ba13c14dd7c`。

## 改动

| 位置 | 改动 |
| --- | --- |
| PD“金丝雀与校准”的处理一条 | 末尾加一句：fresh 运行的记录只因有效的豁免而不是 VERIFIED 时（`formal merge` 通过，用了运行当日有效的豁免，豁免之外没有失败或 `SCOPED` 的单元），不重跑，也不另登记发现。每周运行记录写运行 ID、所用的豁免与承接者：已由 `krepi/0.1/V00/T08` 条目承接的写该条目；由写入豁免的任务以后续批撤去的，写该任务与撤去它的批次。豁免过期仍未撤去，或承接者关闭时豁免仍在，照前句登记发现。附 OD-K94 与本记录 |
| [krepi 0.1 状态](../../projects/krepi-0.1.md) | KD-189 改 RESOLVED，移到“已处置”末尾，“建议归属”末尾写处置；“已决定”加 OD-K94 |

括注中的三个条件照 krepi 门的说法写：`formal merge` 越过的只是运行当日有效豁免所覆盖的单元；豁免不覆盖资格单元、`base`、只因导入而被留下的 `SCOPED` 单元、lane 的 `comparator/lane/<name>` 单元与 `leanchecker` 的重放（krepi@694dc76:docs/formal-verification.md:1607–1628）。这几类失败仍照前句登记。

## 不改的

- **处理一条的前几句**，以及查看者、结论的来源、重跑三条：不变。BROKEN、DEFECT、FAILED 照旧登记；豁免之外还有失败的 fresh 运行，照前句登记。
- **豁免一条与常设重验一条**：不变。有豁免时结论仍是 REJECTED，豁免只放行合并；阶段关闭提交不得有有效豁免。
- **记录为 VERIFIED、只因持有豁免而被 `--require-fresh` 拒绝的运行**（豁免有效但没有用上）：结论的来源一条取 `formal merge` 的记录，它是 VERIFIED，本来就不登记，不另写。
- **krepi 仓库**：`docs/formal-verification.md` 与 `docs/formal-upgrade.md` 的分诊不改。
- **已合并的每周运行记录**：不改。至今没有豁免，没有哪一周要照新句改写。
- **门与检查**：抽取器不读这一条的文字，不改检查与测试。

## 检查

在本分支上运行，重任务经 `heavy.sh --short`（工件目录 `checks-<head>/`）：

| 检查 | 结果 |
| --- | --- |
| `git diff --check origin/main...HEAD` | {{diff-check}} |
| `npm run sync -- --worktree ..` | {{sync}} |
| `ci-extract`：以 main 为第一父合本分支的临时提交 | {{ci}} |

本记录不属任何任务，切片不列它；状态页的 KD-189 与 OD-K94 两行链到它。

## 审查

{{review}}
