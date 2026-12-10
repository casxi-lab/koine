---
kind: maintenance
date: 2026-12-08
resolves: [DD-268, OD-D341]
---

# 2026-12-08：0.3 退出门第 1 项的 `resolves`（DD-268，OD-D341）

- 日期/时区：2026-12-08（America/Los_Angeles）。
- 依据：负责人 OD-D341（见[负责人的决定](#负责人的决定)）：已合并的 koine 关闭记录照“追加的一节”补 `resolves`，一个维护 PR，退出门第 1 项不改。不对应任何任务行，不占活动位，不计入任何任务的预算，不写 ADR；另派复核 1 名（项目会话定）；检查与复核通过之后由协调会话合并（[koine 交付计划](../../../plans/koine.md#任务行与执行)“合并”一条）。
- 执行：协调会话，分支 `koine/maint-dd268`；原始输出在项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-03/maint-dd268/`（不入库）。

## 问题

- **DD-268**（[koine 0.3 状态](../../projects/koine-0.3.md#已处置)，`koine/0.3/A01/T03` 关闭记录登记，复核 1 中 2）：0.3 退出门第 1 项要实例化处置表纳入 0.3 的 28 行“各出现在承接任务某份记录的 `resolves` 中”（koine@221c152e:plans/koine-0.3.md:20），0.3 的开工记录却照 ADR-0081 决策 14 以 `absorbs` 记纳入。逐行对 main 上全部记录的 YAML 头：承接任务都已 COMPLETE 的 0.2 的 DD-147、DD-148、DD-150、DD-151、DD-156、DD-159、DD-160、DD-170 不在任何 `resolves` 中，检查点照字面读第 1 项不过。

## 负责人的决定

- **OD-D341**：项目会话“Koine 0.3 [fe91e0]”以问题工具问一题（`questions-od-d341.md`，SHA-256 `134d702ad7fb8d5ff538341d69aea4efe761d599235c381d6210963ac55a57ee`），DD-268 怎样处置。选项：(1)“改第 1 项读法”（推荐）：计划变更把第 1 项读作“`absorbs` 或 `resolves` 中”，已合并的记录不动。(2)“各关闭记录追加 resolves”：照[文档元数据](../../../docs/governance/metadata.md#历史记录)“追加的一节”在关闭记录末尾补 `resolves`，一个维护 PR，第 1 项不改（原文点名 A00/T00、A00/T02、A01/T01、A01/T02 等约 5 份；逐行对开工记录的 `absorbs`，只有 3 份要补，A00/T00 没有纳入其中任何一条）。(3)“留到检查点再定”。回答选 (2)，不是推荐项；回答文件 `owner-answers-od-d341.json`，SHA-256 `dc9e98db7a554751b5d6932d6a23c27561cd3bab6d40339942c14eae74e02d7b`。

## 改动

每条发现补在纳入它的那个任务的关闭记录中（三份开工记录的 `absorbs` 与 0.2 状态页的承接任务列一致），各在 YAML 头 `resolves` 末尾加项、正文末尾加“追加”一节，原有各行不动：

| 关闭记录 | 补进 `resolves` | 纳入它们的开工记录 |
| --- | --- | --- |
| [`koine/0.3/A01/T01`](../koine/2026-12-06-a01-t01-close.md) | DD-148、DD-150、DD-151、DD-159、DD-160 | [开工](../koine/2026-12-05-a01-t01-start.md) |
| [`koine/0.3/A01/T02`](../koine/2026-12-07-a01-t02-close.md) | DD-147、DD-156（原无 `resolves` 键） | [开工](../koine/2026-12-05-a01-t02-start.md) |
| [`koine/0.3/A00/T02`](../koine/2026-12-08-a00-t02-close.md) | DD-170 | [开工](../koine/2026-12-05-a00-t02-start.md) |

- 0.2 的 DD-153、DD-169、DD-182 已由 [`koine/0.3/A01/T03` 关闭记录](../koine/2026-12-08-a01-t03-close.md) 列进 `resolves`；DD-149、DD-157、DD-158、DD-171、DD-172、DD-178–DD-181 早已在开工或关闭记录的 `resolves` 中。
- 补后逐行核对附表 [`ledger-findings-reassign.tsv`](../../data/koine-0.3/ledger-findings-reassign.tsv) 的 29 行：承接任务都已关闭的 20 行都在某份记录的 `resolves` 中。承接任务还没全部关闭的 9 行中，0.2 的 DD-167 与 0.3 的 DD-183 已由 `koine/0.3/A03/T01` 批 1 列进 `resolves`；其余 0.2 的 DD-121、DD-162、DD-163、DD-166、DD-168 与 0.1 的 DD-18、DD-112，它们的承接任务关闭时，关闭记录照本次的做法把纳入的这几条列进 `resolves`，免得再补。
- 0.3 状态页：DD-268 记 RESOLVED，移入“已处置”；“已决定”加 OD-D341。

## 检查

`--worktree` 数据包、切片、ci-extract 与 merge-tree 见本 PR 正文；补的三份记录在追加之后各约 8.6 KiB，超过 8 KiB 只是 info `record-size`（TS-19），在 16 KiB 之内。

## 审查

复核 1 名（未参与编写）看 koine@`022e2f7d`：可合并（高 0、中 0、低 5），另以自写脚本逐行重核附表 29 行，承接任务都已关闭的 20 行都在纳入它的任务的关闭记录 `resolves` 中；报告 `koine-03/maint-dd268/reviewer/report.md`。低 1–3（本记录的种类、选项原文与“依据”的出处）照改，低 4（PR 正文的时效）在 PR 正文改，低 5（规则页“追加的一节”没有明说新加列表键）不改：门与对账器都接受，本记录与 PR 正文已写明。
