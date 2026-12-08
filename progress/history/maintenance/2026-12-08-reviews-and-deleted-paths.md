---
kind: maintenance
date: 2026-12-08
resolves: [DD-255, DD-256, OD-D321, OD-D329]
---

# 2026-12-08：`reviews` 必填的规则文字与已删路径的写法（DD-255、DD-256，OD-D321、OD-D329）

- 日期/时区：2026-12-08（America/Los_Angeles）。
- 依据：负责人选推荐项 OD-D321 与 OD-D329（见[负责人的决定](#负责人的决定)）：两条发现在一个维护 PR 中改，作者 1 + 复核 1；不对应任何任务行，不占活动位，不计入任何任务的预算，检查与复核通过之后由协调会话合并；不写 ADR。
- 执行：作者代理 1 名，分支 `koine/maint-dd255-dd256`，先用 Skill 工具调用 `koine-line` 与 `koine-record`；原始输出在项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-03/maint-dd255-dd256/`（不入库，下称工件目录）。

## 问题

- **DD-255**（[koine 0.3 状态](../../projects/koine-0.3.md#已处置)，`koine/0.3/A00/T02` 关闭记录登记）：门照 OD-D257 第 3 题核对 `reviews`，规则页只有“新键的生效”一段这样写（koine@6034a4e4:docs/governance/metadata.md:244）。T22 的 `batch` 一行（`:167`；`stop`、`decision` 写“同批次记录”，`:169`–`:170`）、键表 `reviews` 一行（`:229`）、“审查”一段（`:240`）与批次记录模板（koine@6034a4e4:templates/batch-record.md:37）仍写“合并了这一批经审查的 PR 时”必填。
- **DD-256**（同上）：记录合并后删去它在 `artifacts`、`basis` 或 `context` 中所列的文件，再改这三个键时报 `front-matter-path`。这是 OD-D254 定的判点（`:40`），规则页没写已删的路径怎样写。

## 负责人的决定

两组题都由项目会话“Koine 0.3 [fe91e0]”以问题工具问，题面与回答在项目组工件目录 `koine-03/`；同组的其他题由各自的 PR 登记。

- **OD-D321**：第一组第 2 题（`questions-od-d320-d323.md`），问 DD-255、DD-256 由谁改。选项：(1)“开维护 PR 一并改”（推荐）：作者 1（中）+ 复核 1（中）；DD-255 照“新键的生效”改写四处；DD-256 在“须存在的读法”补一句，已删路径写成 `koine@<提交>:路径`；会话合并。(2)“并入 A01/T03 批 2”。(3)“暂不改，登记留着”。回答选 (1)；回答文件 `owner-answers-od-d320-d323.json`，SHA-256 `7df87ef0bd5f6a5ce7af194b9e9eb0da368d3b3426ef2b0517577cefd4926f2f`。
- **OD-D329**：作者核对出 (1) 中那一句只对 `artifacts` 成立（见[门的读法](#门的读法)），按派单停下交回，第三组第 3 题（`questions-od-d327-d330.md`）另问。选项：(1)“只为 artifacts 补一句”（推荐）：`context`、`basis` 中已删的文件改这几个键时从列表删去，同 DD-255 一个维护 PR。(2)“改门，让 context、basis 也认钉提交”。(3)“先不处理”。回答选 (1)；回答文件 `owner-answers-od-d327-d330.json`，SHA-256 `08b1ed8c7b1ae7ee5f8bcf9dee98cfd0c55648e32994d6fd78f5d19a06ff13ca`。

## 门的读法

- **`reviews`**（koine@6034a4e4:atlas/extractor/record-gate.ts）：
  - T22 的“必填的键”格写到 `` `reviews` `` 的种类才判它（`:93`），括号中以“自生效日起另加”开头的子句所列的键自生效日起必填（`:90`）。
  - `batch`、`close`、`single` 缺了就报（`:67`、`:296`）；`stop`、`decision` 在 `merges` 非空或单位为 `批` 时缺了才报（`:74`、`:297`）。
  - 单位由 `taskUnit`（`:249`–`:254`）读：计划页在 `UNMIGRATED_PAGES` 中或不是该项目当前阶段的计划页（koine@6034a4e4:atlas/extractor/spec-gate.ts:102–104）时只看 `merges`。
  - 写了的 `reviews` 不能是空列表（`:159`）。
- **已删的路径**（koine@6034a4e4:atlas/extractor/sources/front-matter.ts）：
  - `artifacts` 认 `koine@<提交>:路径`，不核对文件是否存在（`:868`–`:873`）。
  - `context` 钉提交只用于写行号，不写行号的被拒（`:847`）；写了行号，文件仍须存在（`:855`）。
  - `basis` 只认存在的路径（`:941`）。
  - 在克隆中删去三个文件、改写三个键后跑 `ci-extract`：只有 `artifacts` 一条通过（工件目录 `probe/`）。

## 改动

| 位置 | 改动 |
| --- | --- |
| [文档元数据](../../../docs/governance/metadata.md#历史记录) T22 `batch` 一行 | “合并了这一批经审查的 PR 时加”改为“`reviews` 自生效日起一律必填，见表下‘新键的生效’”，写在“自生效日起另加”子句之外 |
| 同表 `stop`、`decision` 两行 | “同批次记录”改为“自生效日起在 `merges` 非空或预算单位为 `批` 时必填”。两行成了改动行，规格门不读“同上”（`spec-cell-value`），“模板”一格改为链接 |
| 同表 `close`、`single` 两行 | 不改：“同批次记录”现在读作一律必填 |
| 键表 `reviews` 一行、“审查”一段 | 照“新键的生效”写何时必填，并写明写了就不能为空；“审查”一段把何时必填与写哪些报告分开写，记录所在 PR 自身的审查照旧按单位 |
| “新键的生效”一段 | 补上不是该项目当前阶段的计划页同样不读单位，附钉行 |
| [批次记录模板](../../../templates/batch-record.md)“ADR-0081 的键” | 括号中的必填条件照“新键的生效”改写 |
| [引用的写法](../../../docs/governance/metadata.md#引用的写法)“须存在的读法”一段 | 补一句（OD-D329）：`artifacts` 中已删的文件写成 `koine@<提交>:路径`；`context`、`basis` 中的从列表删去，附钉行；“制品”一行的核对格指向该段 |
| [koine 0.3 状态](../../projects/koine-0.3.md) | DD-255、DD-256 改 RESOLVED，移到“已处置”末尾；“已决定”按编号加 OD-D321、OD-D329；更新时间改为 2026-12-08 |

**不改的。** 门、抽取器与它们的测试不改：本 PR 只让文字与现行读法一致，[文档元数据](../../../docs/governance/metadata.md)页首要求同 PR 改的检查脚本与测试因此没有要改的。T22 各格仍写到 `` `reviews` ``，且不在“自生效日起另加”子句中，门读出的种类与键前后相同。[ADR-0081](../../../docs/decisions/0081-koine-record-fields.md) 决策 16（koine@6034a4e4:docs/decisions/0081-koine-record-fields.md:118）是决策原文，仍写旧条件，不改。

（低）T22 `close` 一行的“模板”一格仍写“同上”，以后改这一行时同样要写成链接。

## 检查

在合入 main（koine@`4ed3857e`）并改正之后的提交 〔待填〕 上运行，重任务经 `heavy.sh --short`（工件目录 `checks-<提交>/`）：

| 检查 | 结果 |
| --- | --- |
| check-docs | PASS（`markdown=1543`） |
| `scripts/` 的 4 个 `test_*.py` | 都 OK，共 95 个 |
| `git diff --check origin/main...HEAD` | 无输出 |
| vitest：`tests/gate/record-gate.test.ts`、`tests/records`、`tests/lib/metadata.test.ts` | 225 个都通过，含读 koine 现行页的一例 |
| 门读出的规则，改前与改后 | 相同：判 `reviews` 的种类为 `batch`、`close`、`decision`、`single`、`stop` |
| `--worktree` 数据包 | error、warning、`gate-*`、`active-slot-mismatch` 都为 0；info 只多 2 条 `record-merges-from-git`，来自合入的 main；本记录与所改各页没有新诊断；DD-255、DD-256 为已处置，OD-D321、OD-D329 的决定者为本记录 |
| `ci-extract`：克隆中以 main 的 koine@`4ed3857e` 为第一父合本分支 | 通过，warning 5 条与登记表相符 |

本记录不属任何任务，切片不列它，状态页四行链到它。

## 审查

复核 1 名（未参与编写，以工作流派出）看 koine@`a439fdd0`，结论“改后可合并”：中 1（合 main 与“已决定”的次序）照改；低 6，采纳 3（低-1、2、3），不改 3。报告在项目组工件目录 `koine-03/maint-dd255-dd256/reviewer/report.md`，SHA-256 `54b23754e12e52698eebbdad42346c4e9cf2c81a2d96aa47a700f7b0bdb6bc69`；协调会话的处置在同目录 `disposition.md`。
