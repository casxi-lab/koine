---
kind: plan-change
date: "待填写"
task: "待填写"
tasks: ["待填写"]
baseline: ["待填写"]
denominators: {Dk: "待填写"}
batches: {2: ["待填写"]}
review_limits: {2: "待填写"}
criteria_others: ["待填写"]
absorbs: ["待填写"]
defers: ["待填写"]
reviews: [{round: "待填写", role: "待填写", commit: "待填写", verdict: "待填写", sha256: "待填写"}]
answers: ["待填写"]
commands: ["待填写"]
criteria_reopened: [{task: "待填写", after_batch: "待填写", criteria: ["待填写"]}]
adrs: []
prs: []
---

# 计划变更记录：待填写

负责人批准的计划变更、拆分与重新实例化用本模板，放在 `progress/history/<project>/`，从阶段状态页对应任务行与阶段计划链接；本模板的链接相对 `templates/`，复制后改为相对历史目录。变更的规则见 [跟踪约定](../docs/governance/tracking.md#编号与变更) 与 [TS-06](../docs/governance/task-scoping.md#开工与执行)。开工时的计划变更（与开工记录同一个 PR）要不要另写本记录、迁移对照在哪里，照 [读法表](../docs/governance/task-scoping.md#读法表) 的 TS-06 一行（krepi 另写本记录，与开工记录同一个 PR；旧编号对照已退役，见 [ADR-0071](../docs/decisions/0071-koine-krepi-ledger-retirement.md)）。YAML 头按 [文档元数据](../docs/governance/metadata.md#历史记录) 填写：`task` 只在计划变更属于某个任务时写（改了任务行的须是 `tasks` 中的一项；项目会话做的阶段级、跨任务的变更删去这一行，[ADR-0081](../docs/decisions/0081-koine-record-fields.md) 决策 5）；`tasks` 列出变更的任务与里程碑的完整 ID，只改计划的其他部分、不改任务行时删去该行；`baseline` 写这次变更所据的提交（下面“基线”一条中的提交），没有时删去；`denominators` 写开工记录冻结之后改了的分母（键为本记录 `task` 的判据键），没有时删去；`batches` 写变更之后此后尚未合并的批（批号到该批预计勾选的判据键，以最近合并的一份为准，[ADR-0081](../docs/decisions/0081-koine-record-fields.md) 决策 15），批次划分不变时删去；`review_limits` 写变更之后各批至多几轮审查（批号到轮数，以最近合并的一份为准、整份替换，后面各批的一并写上；负责人准了加轮的写在这里），上限与批号都不变时删去；`criteria_others` 列本记录勾选的其他任务的判据（判据引用的列表；生效日之前只在正文的勾选按差异清单回填时，没有 `task` 的计划变更也可写，ADR-0081 决策 9、27），没有时删去；`absorbs`、`defers` 列这次变更纳入或延后的发现编号，理由写在正文，没有时删去；`reviews` 照批次模板写这次变更的审查，有则写、不必填，没有审查时删去；`criteria_reopened` 列出改写文字而重开的已勾选判据（任务、变更之前最后一批的批号与判据键），没有时删去；`adrs` 列出本次引入的 ADR，没有 ADR 的变更删去该行；`prs` 写本记录所在 PR 以外的 PR，没有时删去。`answers` 列本记录所据的负责人回答的回答号，`commands` 列促成它的推进命令的命令编号，都是有则写，没有时删去（[写法](../docs/governance/metadata.md#回答与命令的引用)）。负责人暂停（[TS-18](../docs/governance/task-scoping.md#排序与记录)）也用本模板，`kind` 写 `owner-pause`，只需 `tasks`。

- 日期/时区：待填写（America/Los_Angeles）
- 性质：负责人批准的计划变更（TS-06）；只记录负责人决定，按 TS-03 不计入任何任务预算
- 依据：负责人的决定（原话、题号与所选选项），或 ADR 的链接与决策号
- 基线：koine@`待填写`

## 变更

| 位置 | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| 待填写 | 待填写 | 待填写 | 待填写 |

## 旧新对照

改变编号、拆分或取消任务时写旧新编号与尚未完成的责任；krepi 也只写在这里，[krepi 旧编号对照](../plans/krepi-id-migration.md) 已退役、不再登记（ADR-0071）。没有时写“无”。

## 核对

检查脚本的结果与人工核对的项。新增任务行时，要跟着改的各处照 [跟踪约定](../docs/governance/tracking.md#编号与变更) 的八类逐处列进附表。
