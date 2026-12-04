---
kind: batch
date: "待填写"
task: "待填写"
batch: "待填写"
criteria_checked: ["待填写"]
criteria_unchecked: "待填写"
criteria_progress: {Dk: "待填写"}
prs: ["待填写"]
merges: ["待填写"]
artifacts: []
adrs: []
findings: []
resolves: []
---

本批勾选：待填写

# 批次记录：待填写 Task ID 批 n

批次、关闭、停止与决策记录都用本模板，放在 `progress/history/<project>/`，从阶段状态页对应任务行链接；本模板的链接相对 `templates/`，复制后改为相对历史目录。一批是一个 PR，对应一个 Task ID（[TS-09](../docs/governance/task-scoping.md#开工与执行)）。已切换到台账的项目（[台账生效表](../docs/governance/tracking.md#台账生效表)）不改状态页，开批、批内阶段与等待由会话以写入工具写进台账，本记录的 YAML 头是宣称的证据（[台账](../docs/governance/metadata.md#台账)）。YAML 头按 [文档元数据](../docs/governance/metadata.md#批次记录) 填写：

- **判据行。** YAML 头之后空一行，第一行写“本批勾选：Dk”（多条用“、”分隔，连续的可写作“D1–D3”），或“本批未勾选（第 n 次）”；YAML 头中 `criteria_checked` 列出同样的判据键，或 `criteria_unchecked` 写同一个 n，两个键只留一个。判据行之后空一行，再写标题。检查脚本核对判据行与 YAML 头一致。
- **其余的键。** `batch` 是批次号（从 1 起的整数）；`criteria_progress` 写本批推进的计数型判据，如“已处置数/开工记录冻结的分母”，没有时删去；`prs` 与 `merges` 是实现仓库的 PR 与合并提交，加上本记录所在 PR 以外的协调仓库 PR（迁移之后写 `koine#…`，之前写 `casxi-build#…`）；`artifacts` 是本批产生或改动的文件（正文点名、且本批的合并提交确实改动了的），关闭记录另列按判据冻结了 SHA-256 的文件；`adrs` 是本批引入或采纳的 ADR，只引用的不列；`findings` 是本批登记的发现，`resolves` 是本批解决的发现与负责人决定项。没有内容的键删去。

- **体量。** 整个文件超过 8 KiB 给警告、超过 16 KiB 不通过（[TS-19](../docs/governance/task-scoping.md#排序与记录)）；每条判据写一行结论与证据，长表放进数据文件，写法与例外见 [文档元数据](../docs/governance/metadata.md#历史记录) 的“体量”一段。

| 记录 | `kind` | 文件名结尾 | 标题 | 另加的键 |
| --- | --- | --- | --- | --- |
| 批次记录 | `batch` | `-batch<n>.md` | 批次记录：Task ID 批 n | 无 |
| 关闭记录（关闭任务的那一批） | `close` | `-close.md` | 关闭记录：Task ID | `closes: true` |
| 停止记录（TS-07） | `stop` | `-stop.md` | 停止记录：Task ID 批 n | 无 |
| 决策记录（任务内的负责人决定） | `decision` | `-decision.md` | 决策记录：Task ID 批 n | `adrs` 写这次决定的 ADR |

- 日期：待填写（America/Los_Angeles）；开工记录的链接
- 交付：实现仓库 PR（分支，基点提交），合并为 main 的提交；与 YAML 头的 `prs`、`merges` 一致
- 判据：本批处置的判据与计数型判据的进度，与判据行和 `criteria_progress` 一致
- 检查：本批运行的检查与结论（[TS-10](../docs/governance/task-scoping.md#开工与执行)）；运行编号与时刻留在 PR（例外见上面“体量”一条）
- 审查：审查者、结论与处置
- 发现：本批登记的高、中级发现编号，与 `findings` 一致；低级发现每条一行、以“（低）”开头，不编号（[TS-08](../docs/governance/task-scoping.md#开工与执行)；其他种类的记录同样在正文写一行）；没有时写“无”

## 本批的改动

逐项写本批交付了什么、对应哪条判据；原始输出留在实现仓库，这里写提交与路径，不逐提交列表。

## 剩余判据与下一批

未勾选的判据、下一批的计划与剩余预算。关闭记录写任务 COMPLETE 的依据与验证结果；停止记录按 [TS-07](../docs/governance/task-scoping.md#开工与执行) 写已勾选判据、剩余判据、阻断原因与不超过 3 个处置选项。
