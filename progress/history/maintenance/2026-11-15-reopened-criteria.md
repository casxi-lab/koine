---
kind: maintenance
date: 2026-11-15
resolves: [MD-19]
---

# 2026-11-15：计划变更重开已勾选的判据（MD-19）

- 日期/时区：2026-11-15（America/Los_Angeles）。
- 依据：kyto 0.1 状态页的 MD-19（随 [runner 的计划变更记录](../kyto/2026-11-15-m00-t00-runner-plan-change.md) 登记），与负责人 2026-11-15 经提问的回答“加字段并让检查脚本认它 (Recommended)”。所选标签与读法在项目组工件目录 `kyto/0.1-line/decisions.md` 第 37 批；提问工具中的选项说明原文（不在 decisions.md，在会话的提问记录中）为：“开一个 casxi-build 维护 PR：文档元数据给计划变更记录加可选字段 `criteria_reopened`，检查脚本据此把被重开的判据算作未勾选，直到后面的记录重新勾选；加 1 个测试，并给这次计划变更补上该字段；MD-19 改为已处置。PR 等你批准”。不对应任何任务行，不计入任何预算。
- 执行：Kyto 0.1 会话在负责人本机的 worktree `worktrees/casxi-build/maintenance-reopened-criteria`（分支 `docs/maintenance-reopened-criteria`，基点 main@`6c6c60a`）中执行。
- 工作状态：本分支的改动与检查已完成，PR 等负责人批准（第 37 批）。

## 问题

计划变更改写已勾选判据的文字时（`kyto/0.1/M00/T00` 的 D1、D3、D4 随 ADR-0047 重开），`plan-change` 的 YAML 头没有对应的键。批 1 记录的 `criteria_checked` 照原样保留，所以在重新勾选的批 2 记录合入之前，由记录推出的状态（护栏 10）仍显示这三条已勾选，与状态页不一致。检查脚本此前也不跨记录核对判据的勾选。

## 改动

| 文件 | 改动 |
| --- | --- |
| `scripts/check_metadata.py` | `plan-change` 可写 `criteria_reopened`：列表，每项 `{task, after_batch, criteria}`。另有元数据错误的批次类记录仍计入跨记录核对，以免在原错误之外多报“没有该批”；另有错误的计划变更不作跨记录核对。逐份核对：键齐全，`task` 是 `tasks` 中的任务，`after_batch` 为正整数，`criteria` 为不重复的判据键。跨记录核对（`check_reopened_criteria`）：以 `batch`、`close`、`stop`、`decision` 记录的批号排序；该任务要有 `after_batch` 那一批的记录；所列判据要曾由批号不大于 `after_batch` 的记录勾选；该任务有关闭记录时，所列判据要都已由批号更大的记录重新勾选 |
| `scripts/test_check_metadata.py` | 1 个测试：接受重开；拒绝重开没有勾选过的判据、不存在的批号、不在 `tasks` 中的任务、里程碑、缺键、空列表、`after_batch` 不是正整数、重复或不合式的判据键；批号大于 `after_batch` 的记录（含决策记录）不算重开之前的勾选；关闭而没有重新勾选时拒绝，重新勾选后接受 |
| [文档元数据](../../../docs/governance/metadata.md) | 历史记录种类表的 `plan-change` 一行写另可用的键，表下加一段写法、核对与检查不及之处，链接本记录；“各种类另有的键”表加 `criteria_reopened` 一行 |
| [计划变更记录模板](../../../templates/plan-change-record.md) | YAML 头加 `criteria_reopened` 的占位，说明一句 |
| [runner 的计划变更记录](../kyto/2026-11-15-m00-t00-runner-plan-change.md) | 补 `criteria_reopened: [{task: kyto/0.1/M00/T00, after_batch: 1, criteria: [D1, D3, D4]}]`，正文不改 |
| [kyto 0.1 状态](../../projects/kyto-0.1.md) | MD-19 改为 RESOLVED，移到“已处置” |

批号定先后，不用日期：同一天可有多份记录，`kyto/0.1/M00/T00` 的批 1、计划变更与批 2 都在 2026-11-15。检查脚本仍不解析状态页的文字，“重开的判据在状态页改为未勾选”由规则页约束、在审阅中核对。对现有记录的影响：只有补上字段的这一份计划变更受新核对。批 1 有 D1、D3、D4；`kyto/0.1/M00/T00` 还没有关闭记录，所以关闭时的那一项核对尚不触发；批 2 已重新勾选这三条。

## 未做

- casxi-atlas 的记录读取器还不认 `criteria_reopened`（对未知键给 `record-front-matter-key` 警告），由记录派生的状态在那里仍不把重开的判据算作未勾选；不在本 PR 范围，另由 casxi-atlas 处理。

## 检查

| 检查 | 结果 |
| --- | --- |
| `.venv/bin/python -B scripts/check-docs.py` | PASS（`markdown=828`、`metadata=346`），无警告 |
| `heavy.sh --short .venv/bin/python -B -m unittest discover -s scripts -p "test_*.py"` | 240 个测试 OK（短任务槽 s1，2026-11-16T00:46:00Z 取得） |
| `git diff --check` | 无输出 |
