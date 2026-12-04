# koine 0.3 阶段：当前状态

- 更新时间：2026-12-04（America/Los_Angeles）。
- 范围、依赖、完成判据、阶段门与 [推进队列](../../plans/koine-0.3.md#推进队列) 见 [0.3 阶段计划](../../plans/koine-0.3.md)；项目总则、活动位与会话、TS 规则的读法与护栏见 [koine 交付计划](../../plans/koine.md)；0.4 及以后的版本与代码见 [目标全集](../../plans/koine-target-scope.md)；0.1、0.2 的状态与发现见 [0.1 阶段状态](koine-0.1.md)、[0.2 阶段状态](koine-0.2.md)。
- 规则：状态值的含义见 [跟踪约定](../../docs/governance/tracking.md#工作状态与验证结果)，开工、停止与记录规则见 [任务边界与防扩张规则](../../docs/governance/task-scoping.md)。状态行第 4 列不超过 300 个字符，只写判据勾选、批次、阻塞与链接，不写队列位次（以推进队列为准），叙述放在历史记录。里程碑行的工作状态、验证结果与说明由任务行推出，“下一步”每项只写 Task ID、本批判据与剩余预算，写法见 [文档元数据](../../docs/governance/metadata.md#计划与状态页的表)。

0.3 于 2026-12-03 实例化（[实例化记录](../history/koine/2026-12-03-0.3-instantiation.md)；负责人定设计小组、不写实例化 ADR，OD-D167）；同日经 [计划变更](../history/koine/2026-12-03-ledger-plan-change.md)（[ADR-0076](../../docs/decisions/0076-koine-ledger-task-board.md)）加台账与按项目切换，共 10 个里程碑、32 个任务；同日又经 [计划变更](../history/koine/2026-12-03-flex-line-plan-change.md)（[ADR-0077](../../docs/decisions/0077-koine-flex-line.md)）加第四条线灵活线；2026-12-04 经 [计划变更](../history/koine/2026-12-04-c00-t05-plan-change.md) 加 `koine/0.3/C00/T05`，共 33 个任务；`koine/0.3/G00/T00` 批 2 随附的 [计划变更](../history/koine/2026-12-03-c00-t02-t04-plan-change.md)（[ADR-0078](../../docs/decisions/0078-koine-table-spec.md)）给 `koine/0.3/C00/T02`、`koine/0.3/C00/T04` 各加 1 批；里程碑、任务、预算与链深见 [0.3 阶段计划](../../plans/koine-0.3.md)。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| koine/0.3/G00 | IN PROGRESS | NOT RUN | 规格、字段与台账（决策）；6 个任务；T00、T02 COMPLETE；T05 IN PROGRESS |
| koine/0.3/G01 | COMPLETE | PASS | 组织级的 Actions 设置；1 个任务；T00 COMPLETE |
| koine/0.3/A00 | IN PROGRESS | NOT RUN | 解析层与门；3 个任务；T00 IN PROGRESS |
| koine/0.3/A01 | PLANNED | NOT RUN | 单一解析器；4 个任务 |
| koine/0.3/A02 | PLANNED | NOT RUN | 抽取器按字段读；2 个任务 |
| koine/0.3/A03 | PLANNED | NOT RUN | 写入工具与 skill；2 个任务 |
| koine/0.3/A04 | PLANNED | NOT RUN | 预留；1 个任务 |
| koine/0.3/A05 | PLANNED | NOT RUN | 台账；3 个任务 |
| koine/0.3/C00 | PLANNED | NOT RUN | 存量的机械迁移（git 一侧）；6 个任务 |
| koine/0.3/C01 | PLANNED | NOT RUN | 台账的导入与按项目切换；5 个任务 |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| koine/0.3/G00/T00 | COMPLETE | PASS | D1–D6 勾选；ADR-0078；[开工](../history/koine/2026-12-03-g00-t00-start.md)、[批 1](../history/koine/2026-12-03-g00-t00-batch1.md)、[关闭](../history/koine/2026-12-03-g00-t00-close.md)、[计划变更](../history/koine/2026-12-03-c00-t02-t04-plan-change.md)；0.2 的 DD-148、DD-149、DD-158、DD-159 的规则一侧；登记 DD-186；预算 3 批，用 2 |
| koine/0.3/G00/T05 | IN PROGRESS | NOT RUN | 批 1 勾选 D1，纯等待负责人决定；[开工](../history/koine/2026-12-03-g00-t05-start.md)、[批 1](../history/koine/2026-12-03-g00-t05-batch1.md)；承接 0.2 的 [DD-167](koine-0.2.md#发现登记) 与 0.3 的 [DD-183](#发现登记) 的规则一侧；[计划变更](../history/koine/2026-12-03-ledger-plan-change.md)新增 |
| koine/0.3/G00/T01 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-166、DD-170、DD-172](koine-0.2.md#发现登记) 与 0.1 的 [DD-18](koine-0.1.md#发现登记)；[计划变更](../history/koine/2026-12-03-ledger-plan-change.md)改写 |
| koine/0.3/G00/T02 | COMPLETE | PASS | D1–D6 勾选；ADR-0079；[开工](../history/koine/2026-12-03-g00-t02-start.md)、[批 1](../history/koine/2026-12-03-g00-t02-batch1.md)、[关闭](../history/koine/2026-12-04-g00-t02-close.md)、[计划变更](../history/koine/2026-12-04-g00-t02-plan-change.md)；登记 DD-190、DD-191；预算 3 批，用 2 |
| koine/0.3/G00/T03 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-151](koine-0.2.md#发现登记)；[计划变更](../history/koine/2026-12-03-ledger-plan-change.md)改写 |
| koine/0.3/G00/T04 | PLANNED | NOT RUN | 未开工 |
| koine/0.3/G01/T00 | COMPLETE | PASS | D1–D6 勾选；[开工](../history/koine/2026-12-03-g01-t00-start.md)、[关闭](../history/koine/2026-12-03-g01-t00-close.md)；0.2 的 [DD-178–DD-181](koine-0.2.md#已处置) RESOLVED；预算 1 批，用 1 |
| koine/0.3/A00/T00 | IN PROGRESS | NOT RUN | 批 1 勾选 D1、D4；[开工](../history/koine/2026-12-03-a00-t00-start.md)、[批 1](../history/koine/2026-12-03-a00-t00-batch1.md)；承接 0.2 的 [DD-147、DD-150、DD-157、DD-169、DD-171](koine-0.2.md#发现登记) 与 0.3 的 [DD-187](#已处置)；预算 M，≤3 个 `atlas/` 的 PR，用 1；[D5 的变更](../history/koine/2026-12-03-a00-t00-plan-change.md) |
| koine/0.3/A00/T01 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-163](koine-0.2.md#发现登记) |
| koine/0.3/A00/T02 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-170](koine-0.2.md#发现登记)；[计划变更](../history/koine/2026-12-03-ledger-plan-change.md)改写 |
| koine/0.3/A01/T00 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-149、DD-158、DD-169](koine-0.2.md#发现登记) |
| koine/0.3/A01/T01 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-148、DD-150、DD-151、DD-159、DD-160、DD-169](koine-0.2.md#发现登记)；[计划变更](../history/koine/2026-12-03-ledger-plan-change.md)小改 |
| koine/0.3/A01/T02 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-147、DD-156、DD-169](koine-0.2.md#发现登记)；[计划变更](../history/koine/2026-12-03-ledger-plan-change.md)小改 |
| koine/0.3/A01/T03 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-153、DD-169、DD-182](koine-0.2.md#发现登记) |
| koine/0.3/A02/T00 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-121、DD-166、DD-168](koine-0.2.md#发现登记)、0.1 的 [DD-112](koine-0.1.md#发现登记) 与 0.3 的 [DD-186](#发现登记)；[计划变更](../history/koine/2026-12-03-ledger-plan-change.md)改写 |
| koine/0.3/A02/T01 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-163、DD-166、DD-168](koine-0.2.md#发现登记)、0.1 的 [DD-18、DD-112](koine-0.1.md#发现登记) 与 0.3 的 [DD-186](#发现登记)；[计划变更](../history/koine/2026-12-03-ledger-plan-change.md)改写 |
| koine/0.3/A03/T00 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-162](koine-0.2.md#发现登记)；[计划变更](../history/koine/2026-12-03-ledger-plan-change.md)改写 |
| koine/0.3/A03/T01 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-167](koine-0.2.md#发现登记) 与 0.3 的 [DD-183](#发现登记)；[计划变更](../history/koine/2026-12-03-ledger-plan-change.md)改写 |
| koine/0.3/A04/T00 | PLANNED | NOT RUN | 预留，已处置 2 项，承接 [DD-190](#发现登记)；[开工](../history/koine/2026-12-03-a04-t00-start.md)、[批 1](../history/koine/2026-12-03-a04-t00-batch1.md)（DD-184）、[批 2](../history/koine/2026-12-03-a04-t00-batch2.md)（DD-185）；预算 L，≤8 个 `atlas/` 的 PR，用 2；[计划变更](../history/koine/2026-12-03-ledger-plan-change.md)小改 |
| koine/0.3/A05/T00 | PLANNED | NOT RUN | 未开工；[计划变更](../history/koine/2026-12-03-ledger-plan-change.md)新增 |
| koine/0.3/A05/T01 | PLANNED | NOT RUN | 未开工；[计划变更](../history/koine/2026-12-03-ledger-plan-change.md)新增 |
| koine/0.3/A05/T02 | PLANNED | NOT RUN | 未开工；[计划变更](../history/koine/2026-12-03-ledger-plan-change.md)新增 |
| koine/0.3/C00/T00 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-168](koine-0.2.md#发现登记) 中 koine 的提案头；[计划变更](../history/koine/2026-12-03-ledger-plan-change.md)改写 |
| koine/0.3/C00/T01 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-168](koine-0.2.md#发现登记) 中 kalyx 的提案头；[计划变更](../history/koine/2026-12-03-ledger-plan-change.md)改写 |
| koine/0.3/C00/T02 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-168](koine-0.2.md#发现登记) 中 kyto 的提案头；[计划变更](../history/koine/2026-12-03-ledger-plan-change.md)改写，[计划变更](../history/koine/2026-12-03-c00-t02-t04-plan-change.md)加 1 批 |
| koine/0.3/C00/T03 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-168](koine-0.2.md#发现登记) 中 kosmo 的提案头；[计划变更](../history/koine/2026-12-03-ledger-plan-change.md)改写 |
| koine/0.3/C00/T04 | PLANNED | NOT RUN | 未开工；承接 0.2 的 [DD-168](koine-0.2.md#发现登记) 中 krepi 的提案头；[计划变更](../history/koine/2026-12-03-ledger-plan-change.md)改写，[计划变更](../history/koine/2026-12-03-c00-t02-t04-plan-change.md)加 1 批、并入跨项目条目表 |
| koine/0.3/C00/T05 | PLANNED | NOT RUN | 未开工；[计划变更](../history/koine/2026-12-04-c00-t05-plan-change.md)新增 |
| koine/0.3/C01/T00 | PLANNED | NOT RUN | 未开工；[计划变更](../history/koine/2026-12-03-ledger-plan-change.md)新增，[计划变更](../history/koine/2026-12-04-c00-t05-plan-change.md)加依赖 `koine/0.3/C00/T05` |
| koine/0.3/C01/T01 | PLANNED | NOT RUN | 未开工；[计划变更](../history/koine/2026-12-03-ledger-plan-change.md)新增 |
| koine/0.3/C01/T02 | PLANNED | NOT RUN | 未开工；[计划变更](../history/koine/2026-12-03-ledger-plan-change.md)新增 |
| koine/0.3/C01/T03 | PLANNED | NOT RUN | 未开工；[计划变更](../history/koine/2026-12-03-ledger-plan-change.md)新增 |
| koine/0.3/C01/T04 | PLANNED | NOT RUN | 未开工；[计划变更](../history/koine/2026-12-03-ledger-plan-change.md)新增 |

## 活动位数

| 活动位数 | 决定 | 日期 |
| --- | --- | --- |
| 4 | — | 2026-12-04 |

## 下一步

按 [推进队列](../../plans/koine-0.3.md#推进队列) 与任务边界规则 [读法表](../../docs/governance/task-scoping.md#读法表) koine 一列的 TS-17 一格投影，按线列出（0.3 期间数据线、台账线、G/C 线与灵活线四条）；P0 不是任务，不占活动位，台账线的第一项依赖未满足、不在活动位。

1. `koine/0.3/G00/T05`（G/C 线，纯等待负责人决定）：批 2，D2–D5；剩余预算 M，≤4 批，用 1。
2. `koine/0.3/A04/T00`（数据线，活动，已开工）：批 3，D1–D5；剩余预算 L，≤8 个 `atlas/` 的 PR，用 2。
3. `koine/0.3/C00/T05`（G/C 线，活动，未开工）：本批判据待开工记录；剩余预算 M，≤3 批，用 0。
4. `koine/0.3/A00/T00`（灵活线，活动，已开工）：批 2，D2、D3、D5、D6；剩余预算 M，≤3 个 `atlas/` 的 PR，用 1。

## 待负责人决定

下列事项需要负责人决定；涉及的任务在决定前停在对应判据（TS-07 第 8 项），agent 不调查替代方案。每项附推荐默认值与受影响的判据；决定记入 ADR 或计划变更后，从本表删去该行，在下面的“已决定”子表加一行，不在导言中写一句话（[文档元数据](../../docs/governance/metadata.md#计划与状态页的表)）。编号跨版本接续 0.1、0.2（OD-D01 起），0.3 自 OD-D167 起。

| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |
| --- | --- | --- | --- |

### 已决定

| 编号 | 决定日期 | 结论 | 记入 |
| --- | --- | --- | --- |
| OD-D167 | 2026-12-02 | 0.3 实例化的做法，问题工具三题，都选推荐项：设计小组，同 0.2（两份独立骨架、1 名评委，写作者 1 名、复核 1 名，复核提交改正时加核对 1；另两项为“研究 1 → 问你 → 写作 1 → 复核 1”“会话自己写 + 复核 1”）；ADR-0074 决策 14 的时长以一个探测 PR 量、量完关闭（koine#840；另一项为“只在本机量”）；不写实例化 ADR，只写实例化记录（另一项为“写 ADR”） | [实例化记录](../history/koine/2026-12-03-0.3-instantiation.md#负责人的决定) |
| OD-D168 | 2026-12-03 | 写 PR 之前问四题：第 1 题 31 行发现照处置表批（推荐项；另两项为“只纳入决策 13 一类与 DD-172、DD-18”“照表批，另改几行”）；第 2 题 DD-178–DD-181 写范围 ADR、加代码与任务（不是推荐项；推荐项为“记 DEFERRED，写触发条件”，另一项为“线外收紧设置，不设任务”）；第 3 题本版纳入落点格的文法（不是推荐项；推荐项为“三格作结构列读，格内文法列为例外”，另一项为“四种读法都删去”）；第 4 题 kamp、krino、kyklo 的提交钩子交 kosmo 线一并修（不是推荐项；推荐项为“暂不修，立线时再修”，另一项为“由你另定”） | [实例化记录](../history/koine/2026-12-03-0.3-instantiation.md#负责人的决定)；第 2、3 题另见 [ADR-0075](../../docs/decisions/0075-koine-org-actions-landing-grammar.md) |
| OD-D169 | 2026-12-03 | OD-D168 第 2、3 题的范围改动写一份 ADR、先于实例化合并，实例化 PR 由写作者 1 名写、复核 1 名（改正时加核对 1），选推荐项（另两项为“两份 ADR，先于实例化合并”“实例化先合并，ADR 与计划变更在后”） | [ADR-0075](../../docs/decisions/0075-koine-org-actions-landing-grammar.md) 的依据 3；[实例化记录](../history/koine/2026-12-03-0.3-instantiation.md#负责人的决定) |
| OD-D170 | 2026-12-03 | 两题，都选推荐项：批准合并 koine#843（ADR-0075，head `9c9cc413`；另两项为“先不合并，我先读一遍”“要改某几处”）；ADR-0075 决策 8 中 krepi、kosmo、koine、kyto 的拆分的代码 343 行一并纳入（另一项为“不纳入这 343 行”） | [计划变更记录](../history/koine/2026-12-03-org-actions-landing-grammar.md)；[实例化记录](../history/koine/2026-12-03-0.3-instantiation.md#负责人的决定) |
| OD-D171 | 2026-12-03 | 实例化 PR（koine#845，head `bc89e4b0`）检查通过、CLEAN 之后以问题工具问，选推荐项：批准合并，预算（仓库根 32 批、`atlas/` 的 PR 36 个）、`koine/0.3/G01/T00` 可能早于 S05 取得 G/C 线活动位与阶段门第 9 项的门时回读都照现稿（另两项为“批准，但去掉门第 9 项的门时回读”“先不合并，我先读一遍”） | [实例化记录](../history/koine/2026-12-03-0.3-instantiation.md#负责人的决定) |
| OD-D172 | 2026-12-03 | kyto 线提出 0.1 的 DD-112（站点按落点给 kyto 的代码条目取版本）之后以问题工具问两次，都选推荐项：由 `koine/0.3/A02/T00`（照 kyto 目标全集现行写法读出版本，读法征询 kyto）与 `koine/0.3/A02/T01`（切换后站点取版本、关闭）同承，照改归 (ii) 移回 0.1 上表，并进本 PR，不加判据（第一次只写 A02/T00，协调会话核对判据后更正为两任务同承） | [实例化记录](../history/koine/2026-12-03-0.3-instantiation.md#负责人的决定) |
| OD-D173 | 2026-12-03 | 控制台改为以任务为中心的实时看板，四题：系统算下一步、负责人点一下发起，不自动推进（推荐项；另两项为“规则允许时自动推进”“只要实时看板”）；全部秒级（不是推荐项；推荐项为“PR/CI/批内阶段秒级，治理事实 1–2 分钟”，另一项为“分钟级”）；0.3 补字段、0.4 改为任务看板（推荐项）；设计小组出两版再问（推荐项） | [ADR-0076](../../docs/decisions/0076-koine-ledger-task-board.md) 依据 2 |
| OD-D174 | 2026-12-03 | 四题：git main 仍为唯一权威（推荐项，已被 OD-D177 取代）；合并到看板 p50 ≤10 秒、p95 ≤30 秒（推荐项；另两项为“全部 p95 ≤10 秒”“p95 ≤60 秒”）；GitHub 事件经专用主机名 atlas-hooks 进入（推荐项）；L08、L09 都留在 0.4 末期（不是推荐项；推荐项为“移到 0.4 之后，0.4 先上固定阈值”） | [ADR-0076](../../docs/decisions/0076-koine-ledger-task-board.md) 依据 3 |
| OD-D175 | 2026-12-03 | 两题都选推荐项：ADR 与 0.3 的计划变更一个 PR，写作 1、复核 1，改正时加核对 1（另两项为“两个 PR”“会话自己写 + 复核 1”）；`koine/0.3/G00/T00` 与 `koine/0.3/G01/T00` 等本 PR 合并之后再开工（另两项为“现在就开”“先停在这里”） | [ADR-0076](../../docs/decisions/0076-koine-ledger-task-board.md) 依据 4；[计划变更记录](../history/koine/2026-12-03-ledger-plan-change.md) |
| OD-D176 | 2026-12-03 | 看板嵌进现有页面，新增“会话与用量”一页并另留一页线看板（不是推荐项；推荐项为“嵌进现有页面，先改示意图”，另一项为“直接写 ADR”） | [ADR-0076](../../docs/decisions/0076-koine-ledger-task-board.md) 依据 5 |
| OD-D177 | 2026-12-03 | 数据源拆开：工作态进台账，内容与证据留 git，判据勾选、COMPLETE、处置一类宣称等证据记录经审查合并才生效（推荐项；另两项为“仍以 git 为准，留可切换接口”“只把决定与编号进台账”）；取代 OD-D174 第 1 题 | [ADR-0076](../../docs/decisions/0076-koine-ledger-task-board.md) 依据 6 |
| OD-D178 | 2026-12-03 | 三题都选推荐项：0.3 内依次切换、koine 先（另两项为“0.3 只切 koine”“都影子 14 天再切”）；koine 定护栏 10 的统一写法、随各项目的切换 PR 改（另两项为“G00/T05 一次改齐”“各线自己改”）；0.3 期间 koine 开三条线：数据线、台账线、G/C 线（另一项为“仍 2 条线”） | [ADR-0076](../../docs/decisions/0076-koine-ledger-task-board.md) 依据 7 |
| OD-D179 | 2026-12-03 | 看过第二版示意图之后四题都选推荐项：不可推进时按钮灰掉并写明原因；手机底栏 4 格（总览、待你决定、线看板、更多）；里程碑卡不放总览、留在版本页；开始写 ADR-0076 与 0.3 重划的 PR（另几项见 ADR-0076 依据 8） | [ADR-0076](../../docs/decisions/0076-koine-ledger-task-board.md) 依据 8 |
| OD-D180 | 2026-12-03 | 第二批题与 DD-184，四题都选推荐项：每批的代理数写成规则，开工与开批时问、记入台账的开批事件（另两项为“不写成规则”“写成默认值”）；编号租约由 `koine/0.3/G00/T05` 按各线每周登记量定，起点 DD 5 个、OD 3 个（另两项为“现在定固定值”“不预租”）；低级发现进台账，过渡期的不补导入（另两项为“也补导入”“不进台账”）；登 DD-184 交预留行 `koine/0.3/A04/T00`、先做（另一项为“并进 A00/T00 的判据”） | [ADR-0076](../../docs/decisions/0076-koine-ledger-task-board.md) 依据 11，决策 24、30–32；[计划变更记录](../history/koine/2026-12-03-ledger-plan-change.md) |
| OD-D181 | 2026-12-03 | 第八轮核对之后的收尾，两题都选推荐项：加切换演练闸门再收尾，各项目的切换 PR 合并之前在探测分支上以各类代表 PR 跑 required 作业与抽取器，失败的登记 DD、修好才切换，本轮的高、中级问题在 ADR-0076 的 PR 里修掉，低级问题登记交承接任务（另两项为“继续逐轮核对”“现在就收”）；批准收尾后合并，并确认 ADR-0072 决策 21 不改、webhook 也唤醒对账器为读法、0.4 约 16 个任务、`projects` 写五个项目（另两项为“收尾后先给我看”“暂不合并”） | [ADR-0076](../../docs/decisions/0076-koine-ledger-task-board.md) 依据 12，决策 33；[计划变更记录](../history/koine/2026-12-03-ledger-plan-change.md) |
| OD-D182 | 2026-12-03 | 开工前问代理数，三题：`koine/0.3/G00/T00` 写作 2 + 复核 1（不是推荐项；推荐项为“写作 1 + 复核 1”，另一项为“协调会话自写 + 复核 1”）；`koine/0.3/A04/T00` 写作 1 + 复核 1（推荐项；另两项为“协调会话自写 + 复核 1”“写作 1 + 复核 2”）；两项并行（推荐项；另两项为“先 A04/T00”“先 G00/T00”） | [`koine/0.3/A04/T00` 开工记录](../history/koine/2026-12-03-a04-t00-start.md#负责人的决定) |
| OD-D183 | 2026-12-03 | 负责人要尽快完成 0.3、几天内做出控制台之后以问题工具问四题：控制台不提前，只加快 0.3（不是推荐项；推荐项为“只读看板提前进 0.3”，另一项为“看板连同推进一起提前”）；线数不选所列选项，自由回答“加一条灵活线，可承接任何活动任务”（所列为“4 条：加一条看板线”（推荐项）、“3 条：看板并进台账线”、“5 条：另把数据线拆为两条”）；同时运行的代理至多 6 个，改 OD-D144 的 3 个（推荐项；另两项为“4 个”“不设上限”）；四条线由协调会话统一推进（推荐项；另两项为“看板线另开会话”“每条线各开一个会话”） | [ADR-0077](../../docs/decisions/0077-koine-flex-line.md) 依据，决策 1–9；[计划变更记录](../history/koine/2026-12-03-flex-line-plan-change.md) |
| OD-D184 | 2026-12-03 | ADR-0077 经复核与两轮核对之后以问题工具问两题，都选推荐项：灵活线读作第 4 个活动位、只看位次（另两项为“第 4 个活动位，已开工的优先”“代理池，不另占活动位”）；批准改完低级措辞、CI 通过后合并，并确认代理至多 6 个只在 0.3 期间、两个纯等待决策任务只跳过先到的一个、合并即灵活线取 `koine/0.3/A00/T00`（另两项为“改完后先给我看”“暂不合并”） | [ADR-0077](../../docs/decisions/0077-koine-flex-line.md) 的“状态”一条；[计划变更记录](../history/koine/2026-12-03-flex-line-plan-change.md) |
| OD-D185 | 2026-12-03 | `koine/0.3/G00/T00` 批 1 的比较提案之后以问题工具分四次问 13 题：第 1–5、11、13 题选推荐项（值类型表、枚举照现行两种；总表加每类一张列表；数据文件一种方言、带转义；表头登在数据目录 README 的文件表；台账 JSONL 每行 JCS 规范化；ADR `projects` 不认旧仓库键作别名；状态行按节与表头认）；第 6–10 题都不是推荐项：落点五个项目一种写法（推荐项为“照现行写法定文法”）、实例化编号只写在落点格（推荐项为“照现状两处”）、前提的关系词显式（推荐项为“把现行读法写成规则”）、「名称」引用一律带项目名（推荐项为“所属项目的页内可省项目名”）、kalyx 的落点以代码目录为准（推荐项为“两处并存”）；第 6、8、9 题选 B，第 12 题因此问了（约 675 行：krepi 575、kyto 69、koine 28、kalyx 3，另 kalyx 37 个代码挪位置），选“保留所选，超出的项目加批”（问时列为推荐项；定稿中的推荐项为“改回推荐项，范围不变”） | [比较提案](../../docs/proposals/koine-table-spec.md#待负责人决定)；[批 1 记录](../history/koine/2026-12-03-g00-t00-batch1.md#负责人的决定)；[ADR-0078](../../docs/decisions/0078-koine-table-spec.md) 依据 1 |
| OD-D186 | 2026-12-03 | 开工与开批前问代理数（ADR-0076 决策 30），两题都选推荐项：`koine/0.3/A00/T00` 写作 1 + 复核 1，改正时加核对 1（另两项为“写作 2 + 复核 1”“协调会话自写 + 复核 1”）；`koine/0.3/A04/T00` 修 DD-185 写作 1 + 复核 1（另两项为“协调会话自写 + 复核 1”“写作 1 + 复核 2”） | [`koine/0.3/A00/T00` 开工记录](../history/koine/2026-12-03-a00-t00-start.md#负责人的决定) |
| OD-D187 | 2026-12-03 | `koine/0.3/G00/T00` 批 2 开工前以问题工具问两题，都选推荐项：批 2 写作 1 + 复核 1，改正时加核对 1（另两项为“写作 2 + 复核 1”“写作 1 + 复核 2”）；OD-D185 第 12 题的加批也给 kyto 的 `koine/0.3/C00/T02` 1 批，与机械改写分开（另一项为“不加：69 行并进原来给三格的那 1 批”） | [ADR-0078](../../docs/decisions/0078-koine-table-spec.md) 依据 2；[计划变更记录](../history/koine/2026-12-03-c00-t02-t04-plan-change.md)；[关闭记录](../history/koine/2026-12-03-g00-t00-close.md) |
| OD-D188 | 2026-12-03 | `koine/0.3/G01/T00` 开工前问代理数（ADR-0076 决策 30），选推荐项：写作 1 + 复核 1，改正时加核对 1，写入设置由协调会话在负责人批准后执行（另两项为“协调会话自写 + 复核 1”“暂不开，灵活线空着”） | [`koine/0.3/G01/T00` 开工记录](../history/koine/2026-12-03-g01-t00-start.md#负责人的决定) |
| OD-D189 | 2026-12-03 | ADR-0078 复核与核对之后以问题工具问三题，都选推荐项：批准 ADR-0078，改完低级措辞、CI 通过、告知四线之后合并，题面所列七处设计定照此接受（另两项为“批准，但否决其中几处设计定”“改完后先给我看”）；krepi 跨项目条目表“krepi 落点”格中不带项目名的「名称」27 行加进 `koine/0.3/C00/T04`（另一项为“照现状，只作提及”）；DD-187 并入 `koine/0.3/A00/T00` 的 D5，由该任务的开工记录落实（另两项为“交给预留行 A04/T00”“暂不承接”） | [ADR-0078](../../docs/decisions/0078-koine-table-spec.md) 依据 5；[计划变更记录](../history/koine/2026-12-03-c00-t02-t04-plan-change.md)；[关闭记录](../history/koine/2026-12-03-g00-t00-close.md)；第 3 题见 [`koine/0.3/A00/T00` 的计划变更](../history/koine/2026-12-03-a00-t00-plan-change.md) |
| OD-D190 | 2026-12-03 | `koine/0.3/G01/T00` D2 以问题工具问四题（照复核改过的一份），都选推荐项：组织级只要求 SHA 钉住，`allowed_actions` 仍为 all（另两项为“钉住并改为 selected”“不改，写明理由与口径”）；runner 组 1 改为 selected、不选仓库（另一项为“不改，写明理由与口径”）；动态 workflow 启用前由该仓库的线核对（另两项为“启用前告知 koine 线核对”“不改，写明理由与口径”）；私有仓库的用量每个阶段门汇总一次（另两项为“每月汇总一次”“不改，写明理由与口径”） | [`koine/0.3/G01/T00` 关闭记录](../history/koine/2026-12-03-g01-t00-close.md#负责人的决定)；[koine 交付计划](../../plans/koine.md#仓库与工具) |
| OD-D191 | 2026-12-03 | `koine/0.3/G01/T00` 写入设置之前以问题工具问三题，都选推荐项：批准 koine#860 在 CI 通过后合并（另一项为“先给我看再合并”）；OD-D190 第 3 题推荐项中“没有任务线的 kamp、krino、kyklo 由 koine 线”改为转告负责人（另一项为“保持，作为项目边界例外”）；D4 以本机 erthoaers 账号只读 GET 读一次组织账单（另两项为“我另给只读凭据”“这次不读，记 NOT RUN”） | [`koine/0.3/G01/T00` 关闭记录](../history/koine/2026-12-03-g01-t00-close.md#负责人的决定) |
| OD-D192 | 2026-12-03 | `koine/0.3/G00/T05` 与 `koine/0.3/G00/T02` 开工前问代理数（ADR-0076 决策 30），两题都选推荐项“写作 1 + 复核 1”：写作者写开工记录与比较提案，复核 1 名（未参与编写），改正时加核对 1 名（第 2 题的说明为“同上”）；第 1 题另两项为“写作 2 + 复核 1”“协调会话自写 + 复核 1”，第 2 题另两项为“等 G00/T05 开工记录合并再开”“写作 2 + 复核 1” | [`koine/0.3/G00/T05` 开工记录](../history/koine/2026-12-03-g00-t05-start.md#负责人的决定)；[`koine/0.3/G00/T02` 开工记录](../history/koine/2026-12-03-g00-t02-start.md#负责人的决定) |
| OD-D193 | 2026-12-03 | `koine/0.3/G01/T00` 批 1 复核与核对之后以问题工具问三题，都选推荐项：批准批 1 在 CI 通过后合并，题面同时转告 kamp、krino、kyklo 仓库级 `allowed_actions` 仍为 all、已继承组织的钉住要求（另一项为“先给我看再合并”）；用量的口径为读数时组织中的私有仓库（另一项为“按用量发生时的可见性”）；登记 DD-188，0.3 过门之前以计划变更处置（另一项为“本 PR 随附计划变更直接改”） | [`koine/0.3/G01/T00` 关闭记录](../history/koine/2026-12-03-g01-t00-close.md#负责人的决定) |
| OD-D195 | 2026-12-03 | `koine/0.3/G00/T02` 批 1 之后问第 8、9 题，都选推荐项：进度总览的项目表每个项目一行（另一项为“两张表”）；0.4 起 3 条线（A 线、G/C 线加灵活线），暂定，0.3 过门时以三条或四条线时段的读数复核一次、不复核即回到两条线（另两项为“4 条”“2 条”）；第 9 题经 OD-D206 第 3 题读作 koine 0.4 的活动位数初值 3 | [ADR-0079](../../docs/decisions/0079-koine-plan-page-columns.md) 依据 3，决策 12、13 |
| OD-D196 | 2026-12-03 | 同一批与四线征询之后问第 1–7 题与 C1、C2，都选推荐项：各交付计划一张线表、项目内 ASCII 线键、角色线登在线表（第 1–3 题与 C2 中 krepi 的线表被 OD-D202 取代）；`P` 行移到表前的列表；各阶段计划依赖一节一张前提表；推进队列加“预留”列；预算格首子句一个上限、≤ 照原文；C1 `PR` 释作按该项目读法表 TS-03 一格计入预算的 PR | [ADR-0079](../../docs/decisions/0079-koine-plan-page-columns.md) 依据 2，决策 6–11 |
| OD-D197 | 2026-12-03 | `koine/0.3/G00/T05` 批 1 的比较提案之后以问题工具问三题（“可以先问”的第一组）：第 1 题开工作为待证的宣称（不是推荐项；推荐项为“由开工记录的合并推出”，另一项为“会话开 PR 时写开工”），要改 ADR-0076 决策 1；第 6 题只有会话写台账（推荐项；另两项为“代理也可写”“代理只写批内阶段”）；第 7 题先选“各线现有的原文都认，回答文件存全题”（推荐项），随即更正为“只认回答文件”（不是推荐项；另一项为“只认 Markdown 原文”），四线改存回答文件 | [比较提案](../../docs/proposals/koine-ledger-rules.md#待负责人决定)；第 7 题另见 [计划变更记录](../history/koine/2026-12-04-c00-t05-plan-change.md) |
| OD-D198 | 2026-12-03 | 同一提案的第二组五题：第 8 题台账生效表的三格不进 git、由台账的切换事件给出（不是推荐项；推荐项为“协调会话随即开一个小 PR”，另一项为“下一份记录 PR 顺带补”），要改 ADR-0076 决策 8 的列；第 10 题进度总览中已切换项目一行的工作状态读台账（不是推荐项；推荐项为“照旧，加台账的链接”，另一项为“移出项目表”）；第 11 题记录按台账生效表的目录例外算可达、第 12 题“下一步”加“批 n，不勾判据”、第 16 题 `ledger` 规则集只许部署密钥更新（三题都选推荐项） | [比较提案](../../docs/proposals/koine-ledger-rules.md#待负责人决定) |
| OD-D200 | 2026-12-03 | `koine/0.3/A00/T00` 批 2 与 `koine/0.3/G00/T02` 批 2 开批前问代理数（ADR-0076 决策 30），两题都选推荐项“写作 1 + 复核 1”：写作者实现或写 ADR 与规则页，复核 1 名（未参与编写），改正时加核对 1 名，G00/T02 送审前把与提案不同的写法再发四线（第 1 题另一项为“写作 2 + 复核 1”，第 2 题另一项为“写作 1 + 复核 2”） | [`koine/0.3/G00/T02` 关闭记录](../history/koine/2026-12-04-g00-t02-close.md) 的“做法” |
| OD-D201 | 2026-12-03 | 负责人问“线”是否太死，选“常设线 + 你随时加临时线”（推荐项；另两项为“每个项目一个并行上限”“不改”）；被 OD-D202 取代 | [ADR-0079](../../docs/decisions/0079-koine-plan-page-columns.md) 依据 4 |
| OD-D202 | 2026-12-04 | 改为“任务—会话”推进，两题都选推荐项：采用，写进 ADR-0079，五个项目一并（另两项为“只在 koine 先试”“不改，保留常设线 + 临时线”）；每个项目一个项目会话（另两项为“全局一个协调会话”“任务会话自己做”）；取代 OD-D196 第 1–3 题与 OD-D201 | [ADR-0079](../../docs/decisions/0079-koine-plan-page-columns.md) 依据 1，决策 1–6；[计划变更记录](../history/koine/2026-12-04-g00-t02-plan-change.md) |
| OD-D203 | 2026-12-04 | 四线征询之后问八题：第 2 题等待原因一层 10 值、第 3 题规则要求的告知进台账、第 4 题批内阶段 8 个节点、第 17 题“先停一下”不进台账、第 9 题七节以外留在指向页且 kalyx 的已开工清单由台账推出、第 15 题已合并记录中追加的一节可以作证（六题都选推荐项）；第 13 题护栏 10 五个项目一律写“记录（收据）”（不是推荐项；推荐项为“一句统一，用词照各项目现文”，另一项为“各项目自写，koine 只给要点”）；第 22 题现在就改存回答文件，并转换已有的回答（不是推荐项；推荐项为“各项目切换起改，旧的不转”，另一项为“批 2 的 ADR 合并起就改”）；第 5、14 题按线设计，待 `koine/0.3/G00/T02` 批 2 的 ADR 改为“任务—会话”模型之后再问 | [比较提案](../../docs/proposals/koine-ledger-rules.md#待负责人决定)；第 22 题另见 [计划变更记录](../history/koine/2026-12-04-c00-t05-plan-change.md) |
| OD-D204 | 2026-12-04 | OD-D203 第 22 题的落地，两题都选推荐项：回答文件先用 koine 现行的格式，`koine/0.3/G00/T05` 批 2 的 ADR 再写进规格、有差别时照转（另一项为“等批 2 的 ADR 定了再改”）；已有的 Markdown 回答由 koine 开一个转换任务、各线确认（另一项为“各线自己转自己的”） | [计划变更记录](../history/koine/2026-12-04-c00-t05-plan-change.md) |
| OD-D206 | 2026-12-04 | `koine/0.3/G00/T02` 批 2 以问题工具问五题与一道追问：第 1、3–5 题都选推荐项（同时 IN PROGRESS 不超过 N 加不占活动位的等待任务；koine 0.4 的 N 初值 3；“下一步”不超过 N 加 2 项；ADR-0066 决策 13 不再按版重算、出现冲突时报告）；第 2 题“谁开任务会话”负责人自由作答“调度器根据用量和重置时间创建 claude code 用 rc 模式的会话”（所列三项未取，推荐项为“项目会话报请，你开新会话”）；追问“调度器之前怎样开”选“项目会话派代理代行”（不是推荐项；推荐项为“项目会话报请，你手开 RC 会话”，另一项为“把调度器提前到 0.3”） | [ADR-0079](../../docs/decisions/0079-koine-plan-page-columns.md) 依据 6，决策 3–5、13 |
| OD-D207 | 2026-12-04 | `koine/0.3/G00/T02` 批 2 四个项目会话答复之后以问题工具问四题，都选推荐项：krepi、kalyx、kosmo、kyto 的 N 初值都取 3，同时推进几个任务由项目会话开工、开批前问代理数控制（另两项为“都取 3，同时推进的任务数不超过原线数”“按原线数定 N”）；kyto 交付计划加串行规则，用实验台或要负责人动手的批同时只开一个（另两项为“kyto 的 N 定为 1”“不加规则，开批时问”）；0.4 的调度器分配会话时有可开活动位的项目不能长期分不到会话，写成要求（另两项为“只记本意”“不写”）；换版时实例化 PR 照抄上一版的活动位数，负责人另给数的照所给（另两项为“每版回到 3”“每版实例化时问”） | [ADR-0079](../../docs/decisions/0079-koine-plan-page-columns.md) 依据 9，决策 2、4 |
| OD-D209 | 2026-12-04 | 新增 `koine/0.3/C00/T05` 的计划变更复核与核对之后以问题工具问三题，都选推荐项：批准，改完核对的三处措辞、补“审查与告知”一节、写进第 2、3 题，CI 通过、告知四个项目会话后由协调会话合并（另两项为“改完后先给我看”“暂不合并”）；koine 在过渡格式之前存的回答文件并进该任务一起转，原文件不动，缺的字段标“原文无”，仍为 M、≤3 批（另两项为“导入时照原样读”“不转，只作出处”）；该任务照过渡格式做完就关闭，两种格式的差别由 `koine/0.3/G00/T05` 的 ADR 随附的计划变更指定由哪个任务照转（另两项为“C00/T05 等 ADR 合并后再关闭”“由导入任务 C01/T00 照转”） | [计划变更记录](../history/koine/2026-12-04-c00-t05-plan-change.md) |

## 发现登记

执行中发现、不在当前任务冻结清单内的问题登记在此（TS-08），当前任务不处理；归属任务开工时把相关条目纳入开工记录或拒绝。状态、来源、承接任务与“已处置”子表按 [文档元数据](../../docs/governance/metadata.md#计划与状态页的表) 写：处置过的行移到该子表，不删；预留行 `koine/0.3/A04/T00` 只在本页有一行 OPEN、承接任务列含它时可执行（共用判据 SR），0.1、0.2 状态页上的发现不使它可执行。编号跨版本接续 0.1、0.2（DD-01 起），0.3 自 DD-183 起；实例化时由 0.3 的任务承接的 0.1、0.2 的发现留在 [0.1 阶段状态](koine-0.1.md#发现登记)、[0.2 阶段状态](koine-0.2.md#发现登记)，由承接任务开工时纳入。koine 切换到台账（`koine/0.3/C01/T00`）之后，本节照 `koine/0.3/G00/T03` 的 ADR 改为指向，此前照现行写法。

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
| DD-183 | 2026-12-03 | OPEN | 0.3 [实例化](../history/koine/2026-12-03-0.3-instantiation.md#审查)（krepi 线的告知，koine#844） | （中）[文档元数据](../../docs/governance/metadata.md#计划与状态页的表)“下一步”一项的“本批判据”只有“本批判据待开工记录”“批 n，<判据键>”“<判据键>”三种写法，没有本批不勾判据的形状，而批次记录允许“本批未勾选”（TS-09）；krepi 线 koine#844（`krepi/0.1/F03/T00` 批 2）照旧写“批 2，D1、D6”，勾选另写在状态行 | 补一种形状（如“批 n，不勾判据”），`scripts/check_krepi_stages.py` 的“下一步”检查与测试同改；属状态页的结构列，`koine/0.3/G00/T02`（S02）开工时决定是否纳入；台账的计划变更改归 `koine/0.3/G00/T05`（规则一侧）与 `koine/0.3/A03/T01`（“下一步”函数给出这一形状，关闭）（OD-D177、OD-D179，[计划变更记录](../history/koine/2026-12-03-ledger-plan-change.md)） | `koine/0.3/G00/T05`、`koine/0.3/A03/T01` |
| DD-186 | 2026-12-03 | OPEN | `koine/0.3/G00/T00` [批 1](../history/koine/2026-12-03-g00-t00-batch1.md) | （中）目标全集条目表的前提格中，引用的方向（前提或反向）与种类（前提或参照）由抽取器按分句的措辞以启发式判定（`koine@f04bb6ce:atlas/extractor/sources/plans-scope.ts:623–678`，读出 163 条关系）；它不在实例化冻结的 [推断清单](../data/koine-0.3/instantiation-inferences.tsv) 26 项之内（第 25 项只含落点与实例化），阶段门第 7 项逐项核对的去向与“删去”的 `git grep` 都不覆盖它 | 前提的读法由 `koine/0.3/G00/T00` 的 ADR 照负责人对 [比较提案](../../docs/proposals/koine-table-spec.md#待负责人决定) 第 8 题的回答写进规格（选推荐项时启发式成为写下的规则，选另两项时改读）；抽取器一侧由读三格的文法的 `koine/0.3/A02/T00` 照规格实施，`koine/0.3/A02/T01` 关闭时与推断清单并列写它的去向；把它加进推断清单（扩大冻结的分母）是计划变更，交负责人；不是文档结构变化引起的，不归预留行；不影响推送程序；第 8 题选“关系词显式”，规则一侧由 [ADR-0078](../../docs/decisions/0078-koine-table-spec.md) 决策 13 写定（改读：只认“前提：”与“见”，没有关系词的引用只作提及） | `koine/0.3/A02/T00`、`koine/0.3/A02/T01` |
| DD-188 | 2026-12-03 | OPEN | `koine/0.3/G01/T00` [关闭](../history/koine/2026-12-03-g01-t00-close.md) | （中）[koine 交付计划](../../plans/koine.md#仓库与工具)“组织级的 Actions 设置”一条定私有仓库的用量每个阶段门读一次（OD-D190 第 4 题），而 [0.3 阶段计划](../../plans/koine-0.3.md#阶段门) 的阶段门导言写“只核对已有收据，不另行运行”，例外中没有用量读数，第 9 项只有组织设置的回读 | 0.3 过门之前以一次计划变更把用量读数加进阶段门第 9 项与导言的例外，并写清所读为上一次读数之后的各月；由协调会话做，计划变更经负责人批准（OD-D193 第 3 题）；不是文档结构变化引起的，不归预留行 | — |
| DD-189 | 2026-12-03 | OPEN | `koine/0.3/A00/T00` [批 1](../history/koine/2026-12-03-a00-t00-batch1.md) | （中）解析命令的 `--out` 位于普通文件之下（ENOTDIR）或是链接环（ELOOP）时，前者在 `koine@5a96ea7b:atlas/parse/main.ts:52–62` 的 `real` 中、后者在 `:111` 的写入时抛出未捕获的异常，命令以栈追踪退出（退出码 1）而不是报用法错误（2）；守卫照旧成立，不写进工作树（`koine/0.3/A00/T00` 第二轮核对记为低，照 TS-08 涉及代码至少为中） | 捕获这两种错误，以用法错误退出并写明原因，加两例测试；属解析层的命令行，不在 `koine/0.3/A00/T00` 冻结的判据内（D1 已在批 1 勾选），交下一个 `atlas/` 任务 `koine/0.3/A00/T01` 开工时纳入或拒绝；不是文档结构变化引起的，不归预留行 | `koine/0.3/A00/T01` |
| DD-190 | 2026-12-04 | OPEN | `koine/0.3/G00/T02` [关闭](../history/koine/2026-12-04-g00-t02-close.md)（[ADR-0079](../../docs/decisions/0079-koine-plan-page-columns.md) 决策 16） | （中）抽取器按线算活动位（`koine@51f0d4e4:atlas/extractor/join.ts:370`、`:382`、`:401`），`scripts/check_krepi_stages.py` 的“下一步”检查按线名计项数（`koine@51f0d4e4:scripts/check_krepi_stages.py:253`、`:261`）；ADR-0079 改为每个项目前 N 个可执行条目、N 登在状态页的“活动位数”一节之后，两处都读不出 N，负责人改了 N 就报 `active-slot-mismatch` 或项数错误 | 抽取器从状态页的 `## 活动位数` 一节读 N（没有时取 ADR-0079 决策 2 的初值），删去 `KOINE_FLEX_LINE_STAGES` 与按线的取法；检查脚本的“下一步”项数与注照 ADR-0079 决策 3（注不要求线名；认得活动位之外注“可执行，不在活动位”的条目；两种等待字样只对 koine 跳过），样例另含 kosmo 状态行写了等待、任务仍占位的一种；两处各有在修复前失败的用例；同一 PR 改写 koine 0.3 “下一步”的注；是本版文档结构变化引起的抽取器修复，归预留行（共用判据 SR，koine 交付计划“跨线协调”）；合并之后 N 生效（ADR-0079 决策 14） | `koine/0.3/A04/T00` |
| DD-191 | 2026-12-04 | OPEN | `koine/0.3/G00/T02` [关闭](../history/koine/2026-12-04-g00-t02-close.md)（[ADR-0079](../../docs/decisions/0079-koine-plan-page-columns.md) 决策 16） | （中）五个 skill 中按“线”写的步骤（推进线、交出或接手一条线、“这条线的阶段状态页”“这条线交付计划”等）与 ADR-0079 的任务会话、项目会话不一致；规则页已改，skill 的步骤仍照旧说法 | skill 的步骤与说明改为任务会话与项目会话（koine-line、koine-handoff 及其余提到线的 skill 与续作模板），只改写法，链接照旧；并入 `koine/0.3/A03/T01` D4 对 skill 手写步骤的改写，合并后快进 `skills-live`；在此之前 skill 的步骤以规则页为准 | `koine/0.3/A03/T01` |

### 已处置

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
| DD-184 | 2026-12-03 | RESOLVED | 0.3 的台账 [计划变更](../history/koine/2026-12-03-ledger-plan-change.md)（[ADR-0076](../../docs/decisions/0076-koine-ledger-task-board.md) 决策 24） | （中）抽取器按主线字母分 koine 的线（`koine@158e0551:atlas/extractor/join.ts:1145`：A 主线一条、其余一条），0.3 期间三条线时数据线与台账线只算得出一个活动位；两条线都有可执行条目、其一还未开工时，计算与“下一步”不符，报 `active-slot-mismatch`；`scripts/check_krepi_stages.py` 的“下一步”检查按注中的线名计数，不受影响 | 抽取器按推进队列的“线”列（A1、A2、G/C）分 koine 的线，样例上三条线各算出一个活动位；是本版推进队列结构变化引起的抽取器修复，归预留行（共用判据 SR，koine 交付计划“跨线协调”）；在台账线的第一项 `koine/0.3/A05/T00` 可执行之前合并；负责人定登记本条、交预留行先做（OD-D180 第 4 题）；已由 `koine/0.3/A04/T00` [批 1](../history/koine/2026-12-03-a04-t00-batch1.md) 处置（koine#853，合并 `72e0362c`） | `koine/0.3/A04/T00` |
| DD-185 | 2026-12-03 | RESOLVED | 0.3 的灵活线 [计划变更](../history/koine/2026-12-03-flex-line-plan-change.md)（[ADR-0077](../../docs/decisions/0077-koine-flex-line.md) 决策 10） | （中）抽取器只按主线字母（`koine@f04bb6ce:atlas/extractor/join.ts:1145`；DD-184 修好之后按推进队列的“线”列）算三条固定线，没有灵活线这第 4 个活动位：灵活线取的条目（未开工的，或仅因不在活动位记 BLOCKED 的已开工任务）算不出，“下一步”注为“活动”即报 `active-slot-mismatch`（这次计划变更列的 `koine/0.3/A00/T00` 一条，登在 `extractor-warnings.tsv`） | 抽取器照读法表 koine 一列 TS-17 一格，只用推进队列（含验收依赖）、状态值、已有的等待标记（现行读法）与发现登记的承接任务列算出灵活线的活动位，不新增从叙述格读事实的规则（共用判据 AT），样例上四条线各算出一个活动位；修好的 PR 删去登记表中登在本条名下的行；是本版推进队列结构变化引起的抽取器修复，归预留行（共用判据 SR，koine 交付计划“跨线协调”），排在 DD-184 之后；koine 切换到台账之后活动位由 `koine/0.3/A03/T01` 的函数从台账算出，同样不需要任务归属哪条线的字段（ADR-0077 决策 10、11）；已由 `koine/0.3/A04/T00` [批 2](../history/koine/2026-12-03-a04-t00-batch2.md) 处置（koine#858，合并 `3c2ebc10`） | `koine/0.3/A04/T00` |
| DD-187 | 2026-12-03 | ABSORBED | `koine/0.3/A00/T00` [开工](../history/koine/2026-12-03-a00-t00-start.md#发现) | （中）`atlas/tests/` 中另有 3 例读 koine 仓库的 head（`CASXI_REPOS` 指向真实仓库时才运行），断言之后的合并可能改变的值：`atlas/tests/lib/git.test.ts` 的 “reads the first-parent history oldest first, with PRs and changes”（全部第一父历史的条数、时间单调与读取用时）与 “reads files and blobs through cat-file --batch”（head 上的 `plans/kyto-0.1.md` 以其现行标题开头），`atlas/tests/adrs/adrs.test.ts` 的 “extractAdrs on casxi-build at its head > extracts without errors”（全部 ADR 编号连续、各有日期、决策与项目）；开工时在推送程序的镜像上都通过。与 0.2 的 DD-171 同类，但读的不是组件仓库，不在任务行原 D5 的检索之内 | 改法同该任务的 D5：读钉住的提交，或只断言钉住的提交之前的一段；由负责人定承接：建议以计划变更并入 `koine/0.3/A00/T00` 的 D5，或交 A 线另一任务；不是文档结构变化引起的，不归预留行（同 0.2 的 DD-171）；空的 `CASXI_REPOS` 下跳过，不挡作业 `check` 与推送程序；负责人以 OD-D189 第 3 题定并入 `koine/0.3/A00/T00` 的 D5（推荐项，[计划变更](../history/koine/2026-12-03-a00-t00-plan-change.md)，分母 3 改为 6，批 2 改好），填入承接任务列；已纳入其[开工记录](../history/koine/2026-12-03-a00-t00-start.md#分母清单)：D5 清单第 4–6 例 | `koine/0.3/A00/T00` |
