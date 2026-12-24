---
kind: start
date: "待填写"
task: "待填写"
baseline: ["待填写"]
denominators: {Dk: "待填写"}
batches: {1: ["待填写"]}
review_limits: {1: "待填写"}
criteria_checked: ["待填写"]
absorbs: ["待填写"]
rejects: ["待填写"]
defers: ["待填写"]
reviews: [{round: "待填写", role: "待填写", commit: "待填写", verdict: "待填写", sha256: "待填写"}]
answers: ["待填写"]
commands: ["待填写"]
context: ["待填写"]
---

# 开工记录：待填写 Task ID

规模为 S 的任务自 S05 生效之后、且所在项目在台账生效表中为“台账”时，开工与关闭合成一份 [单份记录](single-record.md)（[ADR-0083](../docs/decisions/0083-koine-single-record.md)），不用本模板；开工时任务行已要求提案或 ADR 先合入的决策任务，与合并之前转为两份写法的，照本模板写。

按 [任务边界与防扩张规则](../docs/governance/task-scoping.md) 的 TS-06 填写，放在 `progress/history/<project>/`，并从项目页对应任务行链接；已切换到台账的项目（[台账生效表](../docs/governance/tracking.md#台账生效表)）不改状态页，开工是待证的宣称，本记录合入 main 才生效（[宣称与证据键](../docs/governance/metadata.md#宣称与证据键)）。YAML 头按 [文档元数据](../docs/governance/metadata.md#开工记录) 填写：`date` 是记录日期，与文件名的日期相同；`task` 是完整 Task ID；`baseline` 列出下面“基线”一条中的提交，写作仓库键、`@` 与 7–40 位提交号；`denominators` 写每条计数型判据冻结的条目数，没有计数型判据时删去这一行；`context` 列出开工前要读、而任务切片的必读层不给出的文件或节，至多 20 项：本仓库的文件写仓库内路径，其他仓库的写 `仓库@提交:路径`（提交是 `baseline` 中的一项），都可在之后写 `#` 与标题锚点，或改写行号 `:起–止`（本仓库的文件写行号时写作 `koine@提交:路径:起–止`，提交是 `baseline` 中的一项；切片能读行段之前不展开），没有可列的删去这一行（[写法](../docs/governance/metadata.md#开工记录)）；大的非 Markdown 文件写行段，不整份列出，`progress/data/` 下要整份读的冻结表照下面“分母清单”一节整份列出。另几个键照 [ADR-0081](../docs/decisions/0081-koine-record-fields.md) 与 [文档元数据](../docs/governance/metadata.md#历史记录) 的键表，自 `koine/0.3/A00/T02` 最后一个 PR 合并日的次日起，标“必填”的由门核对：`batches` 写批号到该批预计勾选的判据键（必填；不勾判据的批写 `[]`，余量的批不列，批数未定时写预计的最少批数）；`review_limits` 写批号到该批至多几轮审查，照本项目的评审分级或任务行，超过时“下一步”给“写停止记录”，不写就不判，没有时删去；`criteria_checked` 只列开工时已满足的判据（读作第 0 批），没有时删去；`absorbs` 列完整纳入（ABSORBED）的发现，`rejects` 列开工时拒绝的发现，`defers` 列延后的发现，都只写编号，理由与触发条件写在正文（下面“发现”一条或分母清单），没有时删去；`reviews` 每份审查报告一项（轮次、`review` 或 `verify`、可选的视角 `lens`（合成本轮结论的复核者写 `recheck`）、所看的提交或草稿的 `draft_sha256`、结论 `pass`、`changes` 或 `fail`、报告的 SHA-256），开工记录有则写、不必填，审查之后补，没有审查时删去。`answers` 列本记录所据的负责人回答的回答号，`commands` 列促成它的推进命令的命令编号，都是有则写，没有时删去（[写法](../docs/governance/metadata.md#回答与命令的引用)）。

- Task ID / 日期与时区：待填写
- 基线：实现仓库（键见 [仓库键表](../docs/governance/metadata.md#仓库键表)）@待填写，koine@待填写；用到冻结树或其他仓库时另列；正文的“简称”一行只作引文的缩写，所指要读的文件列进 `context`
- 依赖核对：任务行列出的每个依赖及其状态（全部须为 COMPLETE）
- 审查：审查者、结论、每一轮所看的对象，以及处置写在哪里；所看的对象已提交的写提交号，审的是未提交的草稿时写草稿在项目组工件目录中的路径与 SHA-256。只用于 koine 与 krepi，没有审查时删去这一条；其他项目的开工记录照各自 [读法表](../docs/governance/task-scoping.md#读法表) TS-19 一格，不写这一条

## 冻结判据

照抄任务行的 D1–Dn；可以细化，不能增加、删除或放宽。每条写明怎样判断完成（命令、收据或清单）。

## 分母清单

需要计数的判据对应的清单：文件 @ 提交，共 N 项。冻结后不增加；移出的项写明去向（HANDOFF 到具名任务的判据或“纲要”，或登记为发现）。清单长时写成 `progress/data/<阶段>/` 下的 TSV，逐条的读法与停止条件同样可以，这里写路径、条目数与 SHA-256，并把它列进 `context`（切片才读得到）；整个开工记录超过 8 KiB 给警告、超过 16 KiB 不通过，写法见 [文档元数据](../docs/governance/metadata.md#历史记录) 的“体量”一段（[TS-19](../docs/governance/task-scoping.md#排序与记录)）。

## 不含

照抄任务行；补充本次识别出的相邻工作及其归属任务。

## 预算与批次

PR 上限（以及形式化任务的完整门运行上限）；预计的批次划分（批 1 → D1、D2；批 2 → D3……）。

## 停止条件

TS-07 的通用条件，加上本任务特有的条件。
