# koine 0.3 阶段：当前状态

- 更新时间：2026-12-15（America/Los_Angeles）。
- 范围、依赖、完成判据、阶段门与 [推进队列](../../plans/koine-0.3.md#推进队列) 见 [0.3 阶段计划](../../plans/koine-0.3.md)；项目总则、活动位与会话、TS 规则的读法与护栏见 [koine 交付计划](../../plans/koine.md)；0.4 及以后的版本与代码见 [目标全集](../../plans/koine-target-scope.md)；0.1、0.2 的状态与发现见 [0.1 阶段状态](koine-0.1.md)、[0.2 阶段状态](koine-0.2.md)。
- 规则：状态值的含义见 [跟踪约定](../../docs/governance/tracking.md#工作状态与验证结果)，开工、停止与记录规则见 [任务边界与防扩张规则](../../docs/governance/task-scoping.md)。状态行第 4 列不超过 300 个字符，只写判据勾选、批次、阻塞与链接，不写队列位次（以推进队列为准），叙述放在历史记录。里程碑行的工作状态、验证结果与说明由任务行推出，“下一步”每项只写 Task ID、本批判据与剩余预算，写法见 [文档元数据](../../docs/governance/metadata.md#计划与状态页的表)。

0.3 于 2026-12-03 实例化（[实例化记录](../history/koine/2026-12-03-0.3-instantiation.md)；负责人定设计小组、不写实例化 ADR，OD-D167）；同日经 [计划变更](../history/koine/2026-12-03-ledger-plan-change.md)（[ADR-0076](../../docs/decisions/0076-koine-ledger-task-board.md)）加台账与按项目切换，共 10 个里程碑、32 个任务；同日又经 [计划变更](../history/koine/2026-12-03-flex-line-plan-change.md)（[ADR-0077](../../docs/decisions/0077-koine-flex-line.md)）加第四条线灵活线；2026-12-04 经 [计划变更](../history/koine/2026-12-04-c00-t05-plan-change.md) 加 `koine/0.3/C00/T05`，共 33 个任务；`koine/0.3/G00/T00` 批 2 随附的 [计划变更](../history/koine/2026-12-03-c00-t02-t04-plan-change.md)（[ADR-0078](../../docs/decisions/0078-koine-table-spec.md)）给 `koine/0.3/C00/T02`、`koine/0.3/C00/T04` 各加 1 批；2026-12-05 经 [计划变更](../history/koine/2026-12-05-g02-t00-plan-change.md) 加里程碑 `koine/0.3/G02` 与 `koine/0.3/G02/T00`（派出代理的模型与推理等级，DD-215），共 11 个里程碑、34 个任务；2026-12-08 经 [计划变更](../history/koine/2026-12-08-a02-t02-plan-change.md) 加 `koine/0.3/A02/T02`（`atlas/` 的新项目接入，OD-D342），共 11 个里程碑、35 个任务；2026-12-09 经 [计划变更](../history/koine/2026-12-09-a04-t01-plan-change.md) 加 `koine/0.3/A04/T01`（承接 DD-279，OD-D366），共 11 个里程碑、36 个任务；同日又经 [计划变更](../history/koine/2026-12-09-a05-t03-plan-change.md) 加 `koine/0.3/A05/T03`（koine 切换之前的台账工具修复，承接 DD-277、DD-278，OD-D375、OD-D376），共 11 个里程碑、37 个任务；同日又经 [计划变更](../history/koine/2026-12-09-a04-t02-plan-change.md) 加 `koine/0.3/A04/T02`（作业 `check` 中 vitest 分片的平衡，承接 DD-289，OD-D400），共 11 个里程碑、38 个任务；2026-12-14 经 [计划变更](../history/koine/2026-12-14-a05-t04-plan-change.md) 加 `koine/0.3/A05/T04`（影子项目已关闭阶段页的导入与台账中没有的发现的驳回，承接 DD-364，OD-D554），共 11 个里程碑、39 个任务；2026-12-15 经 [计划变更](../history/koine/2026-12-15-a05-t05-plan-change.md) 加 `koine/0.3/A05/T05`（台账的存储改为 homelab 的 PostgreSQL，[ADR-0098](../../docs/decisions/0098-koine-ledger-postgresql.md)，OD-D560），同一计划变更（OD-D564）加 `koine/0.3/A04/T03`（`koine/0.3/C01/T00` 批 2 的切换演练查出的修复，承接 DD-369–DD-374），共 11 个里程碑、41 个任务；同日又经 [计划变更](../history/koine/2026-12-15-a04-t04-plan-change.md) 加 `koine/0.3/A04/T04`（作业 `check` 拆成并行作业，[ADR-0101](../../docs/decisions/0101-koine-check-parallel-jobs.md)，OD-D567）与 `koine/0.3/A04/T05`（公共搜索索引的分片与按需加载，承接 DD-380，OD-D568），共 11 个里程碑、43 个任务；里程碑、任务、预算与链深见 [0.3 阶段计划](../../plans/koine-0.3.md)。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| koine/0.3/A05 | IN PROGRESS | NOT RUN | 台账；6 个任务；T00–T03、T05 COMPLETE |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| koine/0.3/A05/T01 | COMPLETE | PASS | D1–D6 勾选；[关闭](../history/koine/2026-12-07-a05-t01-close.md)；[DD-208、DD-222](#已处置) ABSORBED，纳入 [DD-204](#发现登记) 的标签一项；登记 [DD-236–DD-238](#发现登记)；计划变更：[D4](../history/koine/2026-12-06-a05-t01-plan-change.md)、[D1](../history/koine/2026-12-06-a05-t01-dd222-plan-change.md)；预算 M，≤3 个 `atlas/` 的 PR，用 3 |
| koine/0.3/A05/T05 | COMPLETE | PASS | D1–D6 勾选；[开工](../history/koine/2026-12-15-a05-t05-start.md)、[关闭](../history/koine/2026-12-15-a05-t05-close.md)；[计划变更](../history/koine/2026-12-15-a05-t05-plan-change.md)新增（[ADR-0098](../../docs/decisions/0098-koine-ledger-postgresql.md)）；登记 DD-379、DD-382、DD-383；预算 M，≤2 个 `atlas/` 的 PR，用 1 |

## 活动位数

| 活动位数 | 决定 | 日期 |
| --- | --- | --- |
| 6 | OD-D274 | 2026-12-05 |

## 下一步

按 [推进队列](../../plans/koine-0.3.md#推进队列) 与任务边界规则 [读法表](../../docs/governance/task-scoping.md#读法表) koine 一列的 TS-17 一格投影，活动位是队列中前 N 个可执行条目（N 见 [活动位数](#活动位数) 一节）；P0 不是任务，其余条目依赖未满足或在前 N 个之后。

1. `koine/0.3/C01/T00`（活动，已开工）：批 2，D2、D3；剩余预算 M，≤3 批，用 1。
2. `koine/0.3/A05/T04`（活动，未开工）：本批判据待开工记录；剩余预算 S，1 个 `atlas/` 的 PR，用 0。
3. `koine/0.3/C01/T01`（活动，未开工）：本批判据待开工记录；剩余预算 S，1 批，用 0。
4. `koine/0.3/C01/T02`（活动，未开工）：本批判据待开工记录；剩余预算 S，1 批，用 0。
5. `koine/0.3/A04/T04`（活动，未开工）：本批判据待开工记录；剩余预算 S，1 个 `atlas/` 的 PR，用 0。
6. `koine/0.3/A04/T05`（活动，未开工）：本批判据待开工记录；剩余预算 M，≤2 个 `atlas/` 的 PR，用 0。

## 待负责人决定

下列事项需要负责人决定；涉及的任务在决定前停在对应判据（TS-07 第 8 项），agent 不调查替代方案。每项附推荐默认值与受影响的判据；决定记入 ADR 或计划变更后，从本表删去该行，在下面的“已决定”子表加一行，不在导言中写一句话（下一段除外）（[文档元数据](../../docs/governance/metadata.md#计划与状态页的表)）。编号跨版本接续 0.1、0.2（OD-D01 起），0.3 自 OD-D167 起。

OD-D532、OD-D534 照 OD-D531 的新规则清理本表：操作性回答的行已删去，号与回答文件的对照见 [od-d532-cleared.tsv](../data/koine-0.3/od-d532-cleared.tsv)。下列号已用过、不再分配，回答只留回答文件，不进本表：OD-D182、OD-D186、OD-D188、OD-D192、OD-D194、OD-D199、OD-D200、OD-D205、OD-D210、OD-D212、OD-D215、OD-D216、OD-D220、OD-D222、OD-D226–OD-D229、OD-D231、OD-D234–OD-D236、OD-D238、OD-D242、OD-D244、OD-D245、OD-D249、OD-D251、OD-D256、OD-D258–OD-D260、OD-D264、OD-D266、OD-D268、OD-D271、OD-D275、OD-D276、OD-D278、OD-D281、OD-D288、OD-D299、OD-D300、OD-D304、OD-D307、OD-D309、OD-D311、OD-D315、OD-D317、OD-D322、OD-D323、OD-D326、OD-D327、OD-D333、OD-D339、OD-D347、OD-D348、OD-D351、OD-D353、OD-D354、OD-D364、OD-D373、OD-D378、OD-D383–OD-D386、OD-D391–OD-D393、OD-D399、OD-D402–OD-D404、OD-D410、OD-D412、OD-D415–OD-D419、OD-D421、OD-D422、OD-D424、OD-D427、OD-D428、OD-D440、OD-D447、OD-D451–OD-D453、OD-D455、OD-D457、OD-D458、OD-D460、OD-D462、OD-D466、OD-D467、OD-D480、OD-D482、OD-D483、OD-D488–OD-D492、OD-D497、OD-D498、OD-D501–OD-D505、OD-D511–OD-D516、OD-D518、OD-D520、OD-D526–OD-D530。

| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |
| --- | --- | --- | --- |

### 已决定

| 编号 | 决定日期 | 结论 | 记入 |
| --- | --- | --- | --- |

## 发现登记

执行中发现、不在当前任务冻结清单内的问题登记在此（TS-08），当前任务不处理；归属任务开工时把相关条目纳入开工记录或拒绝。状态、来源、承接任务与“已处置”子表按 [文档元数据](../../docs/governance/metadata.md#计划与状态页的表) 写：处置过的行移到该子表，不删；预留行 `koine/0.3/A04/T00` 只在本页有一行 OPEN、承接任务列含它时可执行（共用判据 SR），0.1、0.2 状态页上的发现不使它可执行。编号跨版本接续 0.1、0.2（DD-01 起），0.3 自 DD-183 起；实例化时由 0.3 的任务承接的 0.1、0.2 的发现留在 [0.1 阶段状态](koine-0.1.md#发现登记)、[0.2 阶段状态](koine-0.2.md#发现登记)，由承接任务开工时纳入。koine 切换到台账（`koine/0.3/C01/T00`）之后，本节照 `koine/0.3/G00/T03` 的 ADR 改为指向，此前照现行写法。

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |

### 已处置

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
