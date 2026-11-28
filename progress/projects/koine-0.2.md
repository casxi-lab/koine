# koine 0.2 阶段：当前状态

- 更新时间：2026-11-28（America/Los_Angeles）。
- 范围、依赖、完成判据、阶段门与 [推进队列](../../plans/koine-0.2.md#推进队列) 见 [0.2 阶段计划](../../plans/koine-0.2.md)；项目总则、线数、TS 规则的读法与护栏见 [koine 交付计划](../../plans/koine.md)；0.3 及以后的版本与代码见 [目标全集](../../plans/koine-target-scope.md)；0.1 的状态与发现见 [0.1 阶段状态](koine-0.1.md)。
- 规则：状态值的含义见 [跟踪约定](../../docs/governance/tracking.md#工作状态与验证结果)，开工、停止与记录规则见 [任务边界与防扩张规则](../../docs/governance/task-scoping.md)。状态行第 4 列不超过 300 个字符，只写判据勾选、批次、阻塞与链接，不写队列位次（以推进队列为准），叙述放在历史记录。里程碑行的 IN PROGRESS 表示已有任务开工或结案、尚未全部完成。

0.2 于 2026-11-24 实例化（[实例化记录](../history/koine/2026-11-24-0.2-instantiation.md)；负责人定不写 ADR，OD-D69）；里程碑、任务、预算与链深见 [0.2 阶段计划](../../plans/koine-0.2.md)。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| koine/0.2/G00 | IN PROGRESS | NOT RUN | 复核与写法（决策）；3 个任务；T00 COMPLETE，T02 已开工 |
| koine/0.2/G01 | PLANNED | NOT RUN | 状态页的去重与引文的改指；1 个任务 |
| koine/0.2/A00 | IN PROGRESS | NOT RUN | 门；2 个任务；T00 COMPLETE，T01 已开工 |
| koine/0.2/A01 | PLANNED | NOT RUN | 修复与预留；4 个任务（T02 为预留行，T03 由[计划变更](../history/koine/2026-11-25-dd117-plan-change.md)新建） |
| koine/0.2/C00 | PLANNED | NOT RUN | 大页面的拆分；1 个任务（[计划变更](../history/koine/2026-11-25-g00-t00-plan-change.md)新建） |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| koine/0.2/G00/T00 | COMPLETE | PASS | D1–D6 勾选；ADR-0066；[开工](../history/koine/2026-11-25-g00-t00-start.md)（纳入 0.1 的 DD-29）、[批 1](../history/koine/2026-11-25-g00-t00-batch1.md)、[关闭](../history/koine/2026-11-25-g00-t00-close.md)、[计划变更](../history/koine/2026-11-25-g00-t00-plan-change.md)；登记 DD-120、DD-121、DD-130、DD-131；预算 2 批，用 2 |
| koine/0.2/G00/T01 | PLANNED | NOT RUN | 未开工；承接 0.1 的 [DD-103、DD-106](koine-0.1.md#发现登记) 与本页的 DD-115 |
| koine/0.2/G00/T02 | IN PROGRESS | NOT RUN | [开工](../history/koine/2026-11-25-g00-t02-start.md)（纳入 0.1 的 [DD-09、DD-107](koine-0.1.md#已处置) 与本页的 DD-120；登记 DD-138、DD-139）；判据未勾选；预算 ≤2 批，用 0 |
| koine/0.2/G01/T00 | PLANNED | NOT RUN | 未开工；承接 0.1 的 [DD-30、DD-39](koine-0.1.md#发现登记)；krepi 0.1 的页改由 `koine/0.2/C00/T00`（[计划变更](../history/koine/2026-11-25-g00-t00-plan-change.md)） |
| koine/0.2/A00/T00 | COMPLETE | PASS | [开工](../history/koine/2026-11-25-a00-t00-start.md)（纳入 0.1 的 [DD-02、DD-93](koine-0.1.md#已处置)）；[批 1](../history/koine/2026-11-25-a00-t00-batch1.md) 勾选 D1、D4、D6；[关闭](../history/koine/2026-11-25-a00-t00-close.md) 勾选 D2、D3、D5；预算 ≤2 个 `atlas/` 的 PR，用 1 |
| koine/0.2/A00/T01 | IN PROGRESS | NOT RUN | [开工](../history/koine/2026-11-28-a00-t01-start.md)（纳入 0.1 的 [DD-99、DD-102、DD-110、DD-113](koine-0.1.md#已处置)；登记 DD-141–DD-143）；判据未勾选；预算 ≤3 个 `atlas/` 的 PR，用 0 |
| koine/0.2/A01/T00 | PLANNED | NOT RUN | 未开工；承接 0.1 的 [DD-21、DD-85、DD-92、DD-101、DD-104、DD-105、DD-111](koine-0.1.md#发现登记) |
| koine/0.2/A01/T01 | PLANNED | NOT RUN | 未开工；承接 0.1 的 [DD-96、DD-108、DD-109](koine-0.1.md#发现登记) |
| koine/0.2/A01/T02 | PLANNED | NOT RUN | 预留，已处置 0 项 |
| koine/0.2/A01/T03 | PLANNED | NOT RUN | 未开工；[计划变更](../history/koine/2026-11-25-dd117-plan-change.md)新建（OD-D79）；承接本页的 DD-117 |
| koine/0.2/C00/T00 | PLANNED | NOT RUN | 未开工；[计划变更](../history/koine/2026-11-25-g00-t00-plan-change.md)新建（[ADR-0066](../../docs/decisions/0066-koine-page-split-review.md)）；承接 0.1 的 [DD-30](koine-0.1.md#发现登记) 中 krepi 的 7 处 |

## 下一步

按 [推进队列](../../plans/koine-0.2.md#推进队列) 与任务边界规则 [读法表](../../docs/governance/task-scoping.md#读法表) koine 一列的 TS-17 一格投影，按线列出；P0（实例化 PR）不是任务，不占活动位。

1. `koine/0.2/A00/T01`（A 线，活动，已开工）：批 1（已知差异的修复与键表），D3、D4；剩余预算 M，≤3 个 `atlas/` 的 PR，用 0。
2. `koine/0.2/G00/T02`（G/C 线，活动，已开工）：批 1（比较提案：D1、D2、D4 的候选），不勾选判据；剩余预算 M，≤2 批，用 0。

## 待负责人决定

下列事项需要负责人决定；涉及的任务在决定前停在对应判据（TS-07 第 8 项），agent 不调查替代方案。每项附推荐默认值与受影响的判据；决定记入 ADR 或计划变更后，从本表删去该行，在下面的“已决定”子表加一行，不在导言中写一句话（[文档元数据](../../docs/governance/metadata.md#计划与状态页的表)）。编号跨版本接续 0.1（OD-D01 起）。

| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |
| --- | --- | --- | --- |

### 已决定

| 编号 | 决定日期 | 结论 | 记入 |
| --- | --- | --- | --- |
| OD-D69 | 2026-11-24 | 0.2 实例化的做法，问题工具三题：设计小组（2 份独立骨架、1 名评委、写作、复核；负责人选“设计小组：2 份独立骨架 + 1 评委 + 写作 + 复核”，不是推荐项，推荐项为“研究 1 → 问你 → 写作 1 → 复核 1”，另一项为“会话自己写 + 复核 1”）；0.1 状态页 OPEN 的发现逐条提处置、负责人一次批（选推荐项，另一项为“只纳入与 0.2 代码直接相关的”）；不写 ADR，只写实例化记录（选推荐项，另一项为“写 ADR（同 kalyx 0.2 的 ADR-0028）”） | [实例化记录](../history/koine/2026-11-24-0.2-instantiation.md#负责人的决定) |
| OD-D70 | 2026-11-24 | 写 PR 之前问四题，都选推荐项：0.1 状态页 OPEN 的 29 条与“已处置”子表中解除条件为 0.2 实例化的 7 条照两张处置表批（DD-21 的含义、DD-96 的改法与 DD-110 改归 A 线取表中的推荐）；阶段门“用户能力”取 1,310,720 字节，在门所在的提交上对 krepi 活动位上的条目量，`koine/0.2/A01/T01` 给回放加选项；线数的复核放进 `koine/0.2/G00/T00` 的 ADR，实例化照 2 条线写；`koine/0.2/G01/T00` 等 D05 的拆分决定（依赖 `koine/0.2/G00/T00`） | [实例化记录](../history/koine/2026-11-24-0.2-instantiation.md#负责人的决定) |
| OD-D71 | 2026-11-25 | 实例化 PR（koine#670）检查通过之后问一题，选推荐项：批准合并，含写作者加的 `koine/0.2/G00/T02` 写 ADR-0056 复核条件第 4 条的结论（负责人选“批准合并，含 ADR-0056 第 4 条那一处 (Recommended)”，另两项为“批准，但去掉 ADR-0056 第 4 条那一处”“先不合并”） | [实例化记录](../history/koine/2026-11-24-0.2-instantiation.md#负责人的决定) |
| OD-D72 | 2026-11-25 | `koine/0.2/G00/T00` 开工之前问两题，都选推荐项：先开 `koine/0.2/G00/T00`（另两项为“两条线依次都开”“先开 `koine/0.2/A00/T00`”）；开工记录用作者 1 + 复核 1，复核提交改正时另加 1 名核对（另两项为“会话自己写 + 复核 1”“作者 1 + 复核 2”） | [开工记录](../history/koine/2026-11-25-g00-t00-start.md#负责人的决定) |
| OD-D73 | 2026-11-25 | `koine/0.2/G00/T00` 批 1 之前问两题，都选推荐项：该批用数据 1 + 写作 1 + 复核 1，复核提交改正时另加 1 名核对（另两项为“作者 1 + 复核 1”“数据 1 + 2 份独立提案 + 评委 1 + 复核 1”）；`koine/0.2/A00/T00` 的开工记录在该批的工作流运行时同时写，作者 1 + 复核 1，复核提交改正时另加 1 名核对（另两项为“等 G00/T00 批 1 合并之后”“先不开 A 线”） | [开工记录](../history/koine/2026-11-25-a00-t00-start.md#负责人的决定) |
| OD-D74 | 2026-11-25 | `koine/0.2/G00/T00` 批 1 之后问 D3（拆分），选推荐项：krepi 0.1 的阶段计划与状态页按里程碑拆，原路径留作索引页，编号与锚点不变，实施由计划变更新建 C 主线任务（负责人选“krepi 0.1 两页按里程碑拆 (Recommended)”，另两项为“‘已处置’子表移出常读文档”“不拆”） | [ADR-0066](../../docs/decisions/0066-koine-page-split-review.md) 决策 1–11 |
| OD-D75 | 2026-11-25 | 同一次问 D4（线数），选推荐项：维持至多 2 条线，读法表 koine 一列 TS-17 一格不改，下一版以同法再复核（负责人选“维持至多 2 条线 (Recommended)”，另一项为“改为 1 条线”） | [ADR-0066](../../docs/decisions/0066-koine-page-split-review.md) 决策 12、13 |
| OD-D76 | 2026-11-25 | 同一次问 D5（`context`，0.1 的 DD-29），选推荐项：20 项上限、节锚点与截断次序都不改，`koine/0.2/A01/T01` 照默认改法，DD-120 交 `koine/0.2/G00/T02`（负责人选“不改 (Recommended)”，另两项为“截断次序改为 context 先于组件与依赖”“大的 Markdown 文件只以节锚点列入并加检查”） | [ADR-0066](../../docs/decisions/0066-koine-page-split-review.md) 决策 14–16 |
| OD-D77 | 2026-11-25 | `koine/0.2/A00/T00` 批 1 开 PR 之前问一题（D4，0.1 的 DD-93），选推荐项：`doc-frozen-basis` 维持整行判定，同 OD-D29，接受 DD-93 所举 2 行的漏报；判定不改，没有批 2（另两项为“只看链接文字与两侧”“整行判定，给‘旧’加前后文排除”） | [批 1](../history/koine/2026-11-25-a00-t00-batch1.md#负责人的决定) |
| OD-D78 | 2026-11-25 | `koine/0.2/A00/T00` 批 1 之前问两题，都选推荐项：该批用作者 1 + 复核 1，复核提交改正时另加 1 名核对（另两项为“作者 1 + 复核 2”“会话自己写 + 复核 1”）；该批的 PR 合并之前经负责人批准，同 0.1 的 OD-D65（另一项为“检查通过后由会话合并”） | [批 1](../history/koine/2026-11-25-a00-t00-batch1.md#负责人的决定) |
| OD-D79 | 2026-11-25 | 与 OD-D74–OD-D76 同一次问 DD-116、DD-117 的处置：选“现在为 DD-117 加任务行”，不是推荐项（推荐项为“维持 OPEN，到 0.3 实例化时处置 (Recommended)”，另一项为“为 DD-116 给 CI 读私有仓库的凭据”）；DD-117 的任务行（A 线）由之后的计划变更新建，DD-116 维持 OPEN | [关闭记录](../history/koine/2026-11-25-g00-t00-close.md#负责人的决定) |
| OD-D80 | 2026-11-25 | 批 2 之前问三题，都选推荐项：批 2 用作者 1 + 审查 1，审查提交改正时再加 1 名核对（另两项为“作者 1 + 审查 2”“会话自己写 + 审查 1”）；DD-117 的计划变更在批 2 合并之后再写（另两项为“与批 2 同时写”“并进批 2 随附的同一份计划变更”）；那份计划变更用作者 1 + 复核 1，复核提交改正时再加 1 名核对（另两项为“会话自己写 + 复核 1”“作者 1，会话自审”） | [关闭记录](../history/koine/2026-11-25-g00-t00-close.md#负责人的决定) |
| OD-D81 | 2026-11-25 | `koine/0.2/A00/T00` 批 1 合并之前问三题，都选推荐项：批准写入 D5 的 Actions 设置（写入后回读、重跑 koine#686 的检查，都过了才合并；以后升级任一 action 都要再经批准改设置；另一项为“暂不写入”）；批准合并 koine#686（另一项为“先不合并”）；koine#686 正文“执行者定”的 7 条都接受，同 0.1 的 OD-D65 第 2 题（另一项为“去掉 design.md 那一行的改写”） | [关闭记录](../history/koine/2026-11-25-a00-t00-close.md#负责人的决定) |
| OD-D82 | 2026-11-25 | `koine/0.2/A00/T00` 关闭之前问一题，选推荐项：关闭这一批用作者 1 + 复核 1，复核提交改正时另加 1 名核对；探测 PR 由会话推送与关闭（另两项为“会话自己写 + 复核 1”“作者 1，会话自审”） | [关闭记录](../history/koine/2026-11-25-a00-t00-close.md#负责人的决定) |
| OD-D83 | 2026-11-25 | 批 2（koine#688）检查通过之后问一题，选推荐项：批准合并 ADR-0066 与随附的计划变更，含设计定各条（文件名、索引页的留法、读法 (i)、`koine/0.2/C00/T00` 排在 `koine/0.2/G01/T00` 之后并与 krepi 状态页的改写并成一批、S 规模、推送程序的核对）与开工记录 D6 文件清单的读法（另两项为“批准，但拆分排在 G01/T00 之前”“先不合并”） | [关闭记录](../history/koine/2026-11-25-g00-t00-close.md) |
| OD-D84 | 2026-11-25 | `koine/0.2/G00/T02` 开工之前问一题，选推荐项：现在开工，开工记录用作者 1 + 复核 1，复核提交改正时另加 1 名核对，与 `koine/0.2/A00/T00` 的关闭、DD-117 的计划变更并行（另两项为“等 A00/T00 关闭与 DD-117 计划变更合并之后再开”“本窗口到此”） | [开工记录](../history/koine/2026-11-25-g00-t02-start.md#负责人的决定) |
| OD-D85 | 2026-11-25 | `koine/0.2/A00/T01` 开工之前问一题，选推荐项：现在开工，开工记录用作者 1 + 复核 1，复核提交改正时另加 1 名核对，与在跑的两个工作流并行（另两项为“等 DD-117 的计划变更合并之后再开”“本窗口到此”）；2026-11-26 “先停一下”时作者在跑、没有提交，2026-11-28 恢复后在 main `5efab769` 上重写 | [开工记录](../history/koine/2026-11-28-a00-t01-start.md#负责人的决定) |
| OD-D86 | 2026-11-25 | DD-117 的计划变更（koine#691）检查通过之后问一题，选推荐项：批准合并，新建 `koine/0.2/A01/T03`（S，1 个 `atlas/` 的 PR，推进队列第 10 位），含设计定各条（另两项为“批准，但排在 A01/T00 之前（第 6 位）”“先不合并”） | [计划变更记录](../history/koine/2026-11-25-dd117-plan-change.md) |
| OD-D87 | 2026-11-28 | `koine/0.2/G00/T02` 开工 PR 的复核之后问一题，选推荐项：开工之后 main 上的历史记录与 ADR 中新加、不能改写的不钉提交的“路径:行”引文，由批 2 的 ADR PR 随附计划变更逐处并入检查读的已知清单，不进分母 3,247，也不算“第 3,248 处”；开工记录“停止条件”第 2 条的前半照此改，后半（某线不同意改它页上的引文时停止）保留（另两项为“合并前在新 main 上重新冻结”“维持现状，批 2 停了再定”） | [开工记录](../history/koine/2026-11-25-g00-t02-start.md#负责人的决定) |

## 发现登记

执行中发现、不在当前任务冻结清单内的问题登记在此（TS-08），当前任务不处理；归属任务开工时把相关条目纳入开工记录或拒绝。状态、来源、承接任务与“已处置”子表按 [文档元数据](../../docs/governance/metadata.md#计划与状态页的表) 写：处置过的行移到该子表，不删；预留行 `koine/0.2/A01/T02` 只在本页有一行 OPEN、承接任务列含它时可执行（共用判据 SR），0.1 状态页上的发现不使它可执行。编号跨版本接续 0.1（DD-01 起），0.2 自 DD-115 起；实例化时由 0.2 的任务承接的 0.1 的发现留在 [0.1 阶段状态](koine-0.1.md#发现登记)，由承接任务开工时纳入。

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
| DD-115 | 2026-11-24 | OPEN | koine 0.2 [实例化](../history/koine/2026-11-24-0.2-instantiation.md) | `tools/skills/` 中仍以 0.1 为当前版本的几处：`koine-plan-change` 第 9、12、14 步分别链接 [0.1 阶段计划](../../plans/koine-0.1.md) 的“计划变更的检查”、共用判据 DA 与组织原则的“决策用选择题”；`koine-line` 第 10 步写切片已知的限制是 0.1 的 DD-29（`koine/0.2/G00/T00` 处置 DD-29 之后过时）。实例化之后当前版本是 0.2；`tools/skills/README.md` 第 20 行（新发现登在哪一页）已在实例化 PR 中改为当前版本状态页。`koine-review` 第 2、4–6 步链接 0.1 的 DD-88、DD-100，两条留在 0.1 页、仍有效，不在本条 | `koine/0.2/G00/T01` 的 skill 批（它因 D06 要改 skill；同类的 DD-106 由负责人 2026-11-23 定由下一个改 `tools/skills/` 的 G 线任务承接，OD-D49，本条照此）；不影响推送程序 | `koine/0.2/G00/T01` |
| DD-116 | 2026-11-25 | OPEN | `koine/0.2/A00/T00` [开工](../history/koine/2026-11-25-a00-t00-start.md#发现) | 作业 `extractor` 不读私有的 kamp、krino、kyklo、casxi-cas 与 casxi-system（`koine/0.1/A00/T01` 只匿名克隆四个公开仓库，OD-D64 第 1 题），每个仓库每次一条 warning `repo-missing`（`repository <键> not found at <work>/repos/<键>`）；开工提交 `cc2f78e2` 上 5 条，即 0.1 的 warning 基线第 1–5 条；没有发现编号 | 作为登记表 `extractor-warnings.tsv` 前 5 行的依据（`koine/0.2/A00/T00` D1）；是 CI 只读公开仓库的结果，不是缺陷；CI 改读私有仓库要另加凭据，交负责人决定，不属于 0.2 的任务；某个仓库改为公开并加入克隆时，同一 PR 删去它的登记行；不影响推送程序（本机读 10 个仓库）。负责人 2026-11-25 没有选给 CI 凭据（OD-D79，[关闭记录](../history/koine/2026-11-25-g00-t00-close.md#负责人的决定)），本条维持 OPEN | — |
| DD-117 | 2026-11-25 | OPEN | `koine/0.2/A00/T00` [开工](../history/koine/2026-11-25-a00-t00-start.md#发现) | 抽取器的 `search.json` 超出预算：开工提交 `cc2f78e2` 上 3,740,268 字节，预算 2,450,000 字节（`atlas/extractor/search.ts` 的 `SEARCH_BUDGET`），历史记录的搜索文本已在下限 1,024 字节，于是给 warning `search-budget`；即 0.1 的 warning 基线第 6 条（当时 3,672,132 字节）；没有发现编号 | 作为登记表 `extractor-warnings.tsv` 第 6 行的依据（`koine/0.2/A00/T00` D1）；修法（预算、搜索文本的取法或站点的加载）是新的工具工作，不是文档结构变化引起的，不归预留行 `koine/0.2/A01/T02`，也不在 0.2 其他任务的判据之内，交负责人排；修好、warning 消失的 PR 同时删去登记行；warning 级，不挡推送程序。负责人 2026-11-25 定现在加任务行（OD-D79，不是推荐项）：以计划变更在 0.2 新建一个 A 线任务（改预算、搜索文本的取法或站点的加载，消掉 `search-budget`），那份计划变更在 `koine/0.2/G00/T00` 批 2 合并之后另写（OD-D80，[关闭记录](../history/koine/2026-11-25-g00-t00-close.md#负责人的决定)）；2026-11-25 的 [计划变更](../history/koine/2026-11-25-dd117-plan-change.md) 新建 `koine/0.2/A01/T03`，填入承接任务列 | `koine/0.2/A01/T03` |
| DD-121 | 2026-11-25 | OPEN | `koine/0.2/G00/T00` [批 1](../history/koine/2026-11-25-g00-t00-batch1.md)（协调会话合 main 之后的 `--worktree` 数据包） | 以 `--worktree` 读一个把 main 合进来的分支时，抽取器把分支上的提交按行合并到重放的状态页上（`atlas/README.md` Use 一节 `--worktree` 一条），两侧在同一处各加的行全保留、提交一侧在前：批 1 的分支先在 `DD-115` 之后加 `DD-120`，合 main（`DD-116`、`DD-117`）时取两边、`DD-120` 排在最后（合并提交 `74d96bfa`），重放出的页上 `DD-120` 有两行，给 warning `finding-duplicate`（`progress/projects/koine-0.2.md:69`，页上实际只有一行）。复现：本分支 `9fcde741` 上 `npm run -s sync -- --worktree ..`；读同一内容的提交（`--ref`）不重放分支，不出现 | 不影响 CI 与 main（作业 `extractor` 以 `--ref` 读 PR 的测试合并提交与 main 的第一父链）与推送程序，只影响本机以 `--worktree` 核对的读数；`koine/0.2/A00/T00` 的门启用之后，本机核对会把它当作未登记的 warning。建议：A 线的抽取器修复（同一行两侧都加时去重），归预留行还是另定由负责人定；在此之前，合 main 时把两侧加的行按重放的次序排 | — |
| DD-130 | 2026-11-25 | OPEN | `koine/0.2/G00/T00` [关闭](../history/koine/2026-11-25-g00-t00-close.md#发现) | 交付计划 [任务行与执行](../../plans/koine.md#任务行与执行) 的“跨线协调”一条写 C 主线任务的抽取器改动“先登记归属当前版本预留行的发现，由 A 线修好并上线之后，C 线的这一批才合并”，没有写判据本身要求解析器与拆页同批改的情形（`koine/0.2/G00/T00` 任务行 D3、目标全集 D05，krepi 的要求 (b)）；`koine/0.2/C00/T00` 照 [ADR-0066](../../docs/decisions/0066-koine-page-split-review.md) 决策 8 在同一 PR 改 `atlas/`，以 PR 基点上的抽取器读 head 代替“上线之后再合并”。正文与任务行不一致，以任务行为准（TS-01） | 下一个改 koine 交付计划规则的 G 线任务在该条写明这一情形（只改说法，含义照 ADR-0066 决策 8），或由负责人另定；`koine/0.2/G00/T00` 的 D6 不改交付计划的规则，不处理；不影响推送程序 | — |
| DD-131 | 2026-11-25 | OPEN | `koine/0.2/G00/T00` [关闭](../history/koine/2026-11-25-g00-t00-close.md#发现) | 不带提交、指向 `plans/krepi-0.1.md` 或 `progress/projects/krepi-0.1.md` 的 `路径:行` 引文，除 krepi 的开工记录与在途记录之外，在 `koine/0.2/C00/T00` 拆分之后行号不再指原文：写作时 main `1ce5c39a` 上现行页 135 处（krepi 0.1 状态页 44、旧编号对照 56、kyto 0.1 状态页 2、kosmo 与 kyto 的目标研究 14、提案 19），kyto 的开工记录 2 处、koine 的 `koine/0.1/C00/T02` 关闭记录 1 处，ADR-0033 与 ADR-0060 各 1 处；[ADR-0066](../../docs/decisions/0066-koine-page-split-review.md) 决策 6 的例外只许改 krepi 的两类记录。kosmo 目标研究的 [共用约定](../../docs/research/kosmo-target-foundations.md) 要求改写所引文字的提交同时更新引用，拆分只移动文字 | 不改写：这两页每次编辑这些行号本来就会漂移；写法属 Y05，由 `koine/0.2/G00/T02` 的 D2 在其开工提交上列为已知；kosmo 研究的 9 处是否随拆分改，由 `koine/0.2/C00/T00` 照共用判据 SC 告知 kosmo 线时问，要改的另作决定；不影响推送程序；Kyto 0.1 2026-11-26 指出：两份 kyto 提案（`kyto-screen-landscape.md`、`kyto-keyboard-landscape.md`）的 10 处在页首写明了行号所按的基线提交（main@`211815f`、main@`d1e1034`），按页首读不失准，Y05 定写法时一并定这种写法算不算带提交 | — |
| DD-138 | 2026-11-25 | OPEN | `koine/0.2/G00/T02` [开工](../history/koine/2026-11-25-g00-t02-start.md#发现) | 不带提交、写作 kyma 计划旧路径 `plans/kyma-0.1.md` 的 7 处引文：kosmo 目标研究的 [c-controls](../../docs/research/kosmo-target/c-controls.md)（1 处）、[h-desktop-environment](../../docs/research/kosmo-target/h-desktop-environment.md)（2 处）与 [k-input-focus](../../docs/research/kosmo-target/k-input-focus.md)（3 处）引其第 61 行（键盘选型），[krepi 旧编号对照](../../plans/krepi-id-migration.md)引其第 60 行（产品屏选型）。kyto 重新实例化（casxi-build#304）把该页移到 `plans/archive/`，`koine/0.1/C00/T00` 批 1（koine#505）再迁入 `archive/plans/archive/kyma-0.1.md`，两次都没有改这 7 处的路径（[迁移的例外](../../docs/governance/documents.md#迁移的例外)第 2 项；后一次按被移动文件的路径找引文，找不到旧路径）；所引的两行现在在归档文件的第 63、62 行。开工提交 `287e5dad` 上这个路径不存在，`koine/0.2/G00/T02` D2 的识别不认，不在已知清单中，批 2 的检查也不会报 | 只改写法与位置，不改所引文字：照 Y05 所选的写法改（钉住归档之前的提交，或改指归档的路径与行）。kosmo 研究的 6 处与 0.1 的 DD-30 的 kosmo 引文同在这三份研究中，建议由 `koine/0.2/G01/T00` 的 kosmo 一批开工时纳入或拒绝；旧编号对照的 1 处照 `koine/0.2/G00/T01` 所定的生命周期处置，由该任务开工时纳入或拒绝；`koine/0.2/G00/T02` 只认开工提交上存在的路径，不处理；不影响推送程序 | `koine/0.2/G00/T01`、`koine/0.2/G01/T00` |
| DD-139 | 2026-11-25 | OPEN | `koine/0.2/G00/T02` [开工](../history/koine/2026-11-25-g00-t02-start.md#发现) | 开工提交 `287e5dad` 上现行页中不钉提交、指向本仓库文件的“路径:行”引文共 1,883 处（47 份；[已知清单](../data/koine-0.2/g00-t02-d2-known.tsv) 中 `group` 为 `current` 的行），其中 0.1 的 DD-30 所列的 53 处由 `koine/0.2/G01/T00` D4 与 `koine/0.2/C00/T00` D3 改写；其余 1,830 处（本页 DD-131 所列的 135 处在内）不在 0.2 任何任务的判据中（`koine/0.2/G00/T02` 任务行的“不含”） | 留在 `koine/0.2/G00/T02` D2 检查的已知清单中，不报；改不改、何时、由谁改交负责人定（可在 Y05 的 ADR 批准时一并定，或到 0.3 实例化时）；改其他项目的页只改写法，先征询该线，每改一处从检查读的清单删去一处；不影响推送程序 | — |
| DD-141 | 2026-11-28 | OPEN | `koine/0.2/A00/T01` [开工](../history/koine/2026-11-28-a00-t01-start.md#发现) | [跟踪约定](../../docs/governance/tracking.md#工作状态与验证结果)中进度总览项目行的一句（“从该行第一个链接所指的当前阶段状态页推出：该页的状态行全为 PLANNED 时为 PLANNED，否则为 IN PROGRESS”）有两处没有写清，`scripts/check_krepi_stages.py` 的 `validate_overview` 与抽取器（`atlas/extractor/sources/status.ts` 的 `extractStatus`）判得不同：(1) 所指的页没有状态行时，检查按“全为 PLANNED”推出 PLANNED、对写 IN PROGRESS 的行报错，抽取器不判（0.1 的 DD-99 第 1 处）；(2) 哪些页算阶段状态页：检查认路径合 `progress/projects/<项目>-<x.y>.md` 的任何页，抽取器只认 `pageMeta` 所列八个项目键的页（0.1 的 DD-102 第 3 种）。开工提交 `5efab769` 上以样例复现（项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-02/a00-t01/r2/author/probe/`），真实数据上都没有 | `koine/0.2/A00/T01` 的 D3 以规则页的文字为准改不合的一边，这两处规则页没有写清，按其任务行交负责人（TS-07 第 8 项），负责人选定读法之后由该任务照改；补写跟踪约定的那一句是规则页的改动，不在该任务（其“不含”），由负责人另定；不影响推送程序 | `koine/0.2/A00/T01` |
| DD-142 | 2026-11-28 | OPEN | `koine/0.2/A00/T01` [开工](../history/koine/2026-11-28-a00-t01-start.md#发现) | [文档元数据](../../docs/governance/metadata.md#代码)“与代码表”一条的后半（代码表中链接到本文件的行，其代码都在 `codes` 中）只有 `scripts/check_metadata.py` 的 `check_codes` 核对；抽取器的 `kytoResearchCodes`（`atlas/extractor/sources/plans-scope.ts`）只核对前半的正向（`codes` 中的代码有没有链接本文件该小节的条目），kyto 一组也不报反向的行；开工提交 `5efab769` 上三组都没有这样的数据。0.1 的 DD-113 只说两个解析器覆盖的组不同，不含这一点 | `koine/0.2/A00/T01` 的比较项 `code-unmatched` 只取两边都判的正向（其开工记录 D1），D3 只把正向推到 krepi、kosmo 两组；反向是比较项之外的判定差异（其任务行“不含”，TS-08），不在 0.2 任何任务的判据中，由负责人定是否以计划变更并入、交哪个 A 线任务或留给 0.3；不是文档结构变化引起的，不归预留行；不影响推送程序 | — |
| DD-143 | 2026-11-28 | OPEN | `koine/0.2/A00/T01` [开工](../history/koine/2026-11-28-a00-t01-start.md#发现)（开工 PR 的复核） | 抽取器仍自持三种元数据枚举，不从[文档元数据](../../docs/governance/metadata.md)读：ADR 的 `status`（`atlas/extractor/sources/adrs.ts` 的 `FM_STATUSES`）、四类的 `lifecycle`（`atlas/extractor/lib/documents.ts` 的 `SET_LIFECYCLES`）与样件记录的 `event`（`atlas/extractor/sources/records.ts`），三者另是 `atlas/shared/model.ts` 中的类型；目标全集 Y04 要检查脚本与抽取器都从该页读、不各自维护键表，0.1 的抽取器一侧（`koine/0.1/A02/T00` D3）只取了键 | `koine/0.2/A00/T01` 只做 Y04 的检查脚本一侧（其 D4），比较项 `metadata-enums` 只比较两边的值（其开工记录 D1），项目键由其 D3 的 R2 改；另外三种不在 0.2 任何任务的判据中（TS-08），不改的话 `koine/0.2/A00` 退出条件的“Y04 至此关闭”在抽取器一侧不成立；由负责人定是否以计划变更并入、交哪个 A 线任务，或照 0.1 的范围读 Y04；不是文档结构变化引起的，不归预留行；不影响推送程序 | — |

### 已处置

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
| DD-120 | 2026-11-25 | ABSORBED | `koine/0.2/G00/T00` [批 1](../history/koine/2026-11-25-g00-t00-batch1.md) | 开工记录 `context` 中的非 Markdown 文件（`atlas/`、`scripts/` 的源码与测试，实现仓库的代码与工作流）只能整份列出：锚点只用于 `.md`，也不写行号（[ADR-0056](../../docs/decisions/0056-koine-context-and-assignees.md) 决策 3）。`koine@a5ab88d9` 上 36 份带 `context` 的开工记录的切片中，这类条目 130 项、4,150,833 字节，保留 78,129 字节（1.9%）；读数见 [比较提案](../../docs/proposals/koine-page-split.md#上下文清单d5) 的补充 | `koine/0.2/G00/T02` D1 定开工记录 `context` 的行号读法（ADR-0056 复核条件第 4 条）时以此为据；`koine/0.2/G00/T00` 的 D5 只复核 20 项上限、节锚点与截断次序，不处理；不影响推送程序；已纳入其[开工记录](../history/koine/2026-11-25-g00-t02-start.md)：D1 的每个候选写开工记录 `context` 的行号读法（ADR-0056 复核条件第 4 条）时，以本条的读数为据 | `koine/0.2/G00/T02` |
