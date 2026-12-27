---
kind: single
date: "待填写"
date_end: "待填写"
task: "待填写"
baseline: ["待填写"]
frozen: "待填写"
denominators: {Dk: "待填写"}
context: ["待填写"]
absorbs: ["待填写"]
rejects: ["待填写"]
defers: ["待填写"]
batch: 1
criteria_checked: ["待填写"]
criteria_progress: {Dk: "待填写"}
criteria_others: ["待填写"]
closes: true
result: "待填写"
budget_used: "待填写"
budget_prs: ["待填写"]
gate_runs_used: "待填写"
prs: ["待填写"]
merges: ["待填写"]
artifacts: []
artifact_rows: {"待填写": "待填写"}
artifact_sha256: {"待填写": "待填写"}
adrs: []
findings: []
resolves: []
reviews: [{round: "待填写", role: "待填写", commit: "待填写", verdict: "待填写", sha256: "待填写"}]
answers: ["待填写"]
commands: ["待填写"]
---

本批勾选：待填写

# 单份记录：待填写 Task ID

规模为 S 的任务把开工与关闭合成一份记录（[单份记录](../docs/governance/metadata.md#单份记录)，[ADR-0083](../docs/decisions/0083-koine-single-record.md)），放在 `progress/history/<project>/`，文件名 `<日期>-<任务短名>-single.md`，日期是冻结日。本模板的链接相对 `templates/`，复制后改为相对历史目录。

- **何时用。** 自生效日 2026-12-20（`atlas/shared/single.ts` 的 `SINGLE_FROM`；原定与例外见 [单份记录](../docs/governance/metadata.md#单份记录) 的“适用”一条）起、且 [台账生效表](../docs/governance/tracking.md#台账生效表) 中该项目为“台账”时。开工时任务行已要求 koine 的提案或 ADR 先于实现 PR 合入 main 的决策任务不用本模板，开工就写 [开工记录](task-start.md)。
- **两步写。**
  - 开工时在 koine 开一个草稿 PR，只放 YAML 头的开工一侧（`task`、`baseline`、`denominators`、`context`、`absorbs`、`rejects`、`defers`）与“冻结”一节。开工审查改入之后、开工获准时的提交即 `frozen`，写进草稿 PR 正文。
  - 实现 PR 合并之后，在同一 PR 补完判据行、关闭一侧的键与第二节起的各节，头里写 `frozen`，改为可审，用合并提交合并。
  - 自 `frozen` 起，冻结一节、开工一侧的键与冻结的数据文件都不改；值要更正的，在第二节写更正。
- **键。** 照 [文档元数据](../docs/governance/metadata.md#历史记录) 的种类表与键表：
  - `batch` 恒为 1；`criteria_checked` 列全部判据，与判据行一致；`closes: true`；`result` 为 `PASS`、`FAILED` 或 `QUALIFIED`。
  - `date_end` 写第二节写成之日，与 `date` 相同时删去。
  - 冻结的数据文件列进 `artifacts` 与 `artifact_sha256`，`artifact_rows` 写行数（只写 koine 仓库内的数据文件）；`criteria_progress`、`criteria_others`、`gate_runs_used` 与 `adrs` 照 [批次记录](batch-record.md) 模板。
  - `answers` 列本记录所据的负责人回答的回答号，`commands` 列促成它的推进命令的命令编号，都是有则写，没有时删去（[写法](../docs/governance/metadata.md#回答与命令的引用)）；在 `--complete` 时以 `--answers`、`--commands` 给出。
  - 没有内容的键删去，缺键即无。
- **审查。** `reviews` 每份报告一项：开工审查在前、记录审查接着编轮次，正文写明哪几轮是开工审查。负责人的批准写在第二节，不写进 `reviews`。各项目的开工审查放在哪里，见 [读法表](../docs/governance/task-scoping.md#读法表) TS-06 各格。
- **转为两份写法。** 合并之前要写本记录以外的记录（停止、负责人决定、第二个 PR 的批次记录、开工之后的计划变更）时，把冻结一节原样改为开工记录先合并：
  - `kind` 改为 `start`；
  - 标题改为“开工记录：Task ID”；
  - 文件名结尾改为 `-start.md`；
  - 删去 `frozen`，冻结的提交写进“基线”一条；
  - 另加 `batches`：冻结一节“预算与停止条件”写了批次划分的取所写，没写的取批 1 = 全部判据（开工记录必填，见 [单份记录](../docs/governance/metadata.md#单份记录) 的“转为两份写法”一条）；
  - 之后照 [批次记录](batch-record.md) 模板写。
- **体量。** 冻结一节（从它的标题起，到下一个同级标题之前）与其余部分各计，见 [文档元数据](../docs/governance/metadata.md#历史记录) 的“体量”一段。

## 冻结

照 [开工记录模板](task-start.md) 的各项写，自 `frozen` 所指的提交起不改；值要更正的写在“关闭”一节。

- Task ID / 日期与时区：待填写
- 基线：待填写
- 依赖核对：任务行列出的每个依赖及其状态（全部须为 COMPLETE）
- 开工审查：审查者、结论与所看的提交或草稿的 SHA-256（`frozen` 写在草稿 PR 正文，补完时写进 YAML 头）

### 冻结判据

照抄任务行的 D1–Dn；可以细化，不能增加、删除或放宽。每条写明怎样判断完成。

### 分母清单

需要计数的判据对应的清单：文件 @ 提交，共 N 项；长时写成 `progress/data/<阶段>/` 下的 TSV。

### 不含

照抄任务行；补充本次识别出的相邻工作及其归属任务。

### 预算与停止条件

预算照任务行；TS-07 的通用条件，加上本任务特有的条件。

## 本批的改动

- 日期：待填写（America/Los_Angeles）
- 交付：实现仓库 PR 与合并提交，与 YAML 头的 `prs`、`merges` 一致
- 判据：每条判据一行结论与证据
- 检查：本批运行的检查与结论
- 审查：审查者、结论与处置；负责人的批准
- 发现：本批登记的发现编号，没有时写“无”

## 关闭

任务 COMPLETE 的依据与验证结果；冻结一节中要更正的值写在这里。
