# kyto 0.1 阶段：当前状态

- 更新时间：2026-12-15（America/Los_Angeles）。
- 范围、依赖、完成判据与 [推进队列](../../plans/kyto-0.1.md#推进队列) 见 [0.1 阶段计划](../../plans/kyto-0.1.md)；项目总则、护栏子集与评审分级见 [kyto 交付计划](../../plans/kyto.md)；0.1 之后的范围见 [目标全集](../../plans/kyto-target-scope.md)。
- 规则：状态值的含义见 [跟踪约定](../../docs/governance/tracking.md#工作状态与验证结果)，开工、停止与记录规则见 [任务边界与防扩张规则](../../docs/governance/task-scoping.md)。状态行第 4 列不超过 300 个字符：任务行只写判据勾选、批次、阻塞与链接，叙述放在历史记录；里程碑行的工作状态、验证结果与说明由任务行推出，写法见 [文档元数据](../../docs/governance/metadata.md#计划与状态页的表) 的“状态行”一条。在 ADR 判据上等负责人决定的任务占活动位（见推进队列）。

负责人于 2026-11-08 决定启动硬件线，为电气 kyma 与结构 kyto 各立一个项目（[ADR-0031](../../docs/decisions/0031-kyma-kyto-hardware-line.md)，过程见 [立项记录](../history/kyma/2026-11-08-founding.md)）；2026-11-10 决定 kyma 并入 kyto、HIL 归入 kyto、kyma 归档（[ADR-0036](../../docs/decisions/0036-kyma-into-kyto-and-hil.md)）。kyto 0.1 重新实例化时由「HIL 首版」与原 kyma、kyto 的五个决策任务组成，旧编号与新编号的对照见 [重新实例化记录](../history/kyto/2026-11-10-reinstantiation.md)；2026-11-11 负责人定下首个产品的两个形态族与计算平台：横握手持直板（简称横握）与翻盖小本（简称翻盖）两条线同时推进，横握领先一版，两族的首版整机样机都是 CM5 加 kyto 自研载板（[ADR-0039](../../docs/decisions/0039-kyto-form-families-and-cm5-platform.md)），原产品屏、键盘与形态三个任务随之改给横握，另设翻盖的三个任务，0.1 随 ADR-0039 增为 12 个任务（[计划变更记录](../history/kyto/2026-11-11-form-platform-plan-change.md)）；同日另一次计划变更改写「HIL 首版」的收据、板型身份与子命令（[收据与身份的计划变更记录](../history/kyto/2026-11-11-hil-receipt-plan-change.md)），再一次插入「HIL 输入注入与显示采集」的第一段 `kyto/0.1/H01`，0.1 增为 4 个里程碑、14 个任务（[H01 的计划变更记录](../history/kyto/2026-11-11-h01-first-segment-plan-change.md)）；同日负责人以 [ADR-0041](../../docs/decisions/0041-kyto-long-term-plan.md) 定下 0.2–1.1 的版本结构，目标全集按版本与子功能代码改写（[长期规划记录](../history/kyto/2026-11-11-long-term-plan.md)），0.1 的任务、推进队列与判据不变，带给 0.1 任务开工记录的事项登记为 MD-07–MD-10。2026-11-13 的计划变更把收据读取的收紧并入 `kyto/0.1/H00/T02` 的交付物与 D1，MD-15 随之处置（[收据读取的计划变更记录](../history/kyto/2026-11-13-h00-t02-receipt-reading-plan-change.md)）。2026-11-15 随 [ADR-0047](../../docs/decisions/0047-kyto-design-tool-runners.md) 的计划变更，设计工具的检查改用托管 x86_64 runner，`kyto/0.1/M00/T00` 加提案的补充与一次试跑，D1、D3、D4 重开，预算由 ≤2 增为 ≤4 PR（[runner 的计划变更记录](../history/kyto/2026-11-15-m00-t00-runner-plan-change.md)）。2026-11-16 的计划变更把 kyto `docs/scope.md` 中两处的改写分别并入 `kyto/0.1/E00/T02` 与 `kyto/0.1/E00/T04` 的 D6，MD-18、MD-22 随之处置，MD-21 登记（[范围文档的计划变更记录](../history/kyto/2026-11-16-scope-plan-change.md)）。2026-11-17 随 [ADR-0052](../../docs/decisions/0052-krepi-long-term-plan.md) 的计划变更，交付计划与目标全集按 krepi 的十版换号、改读法，目标全集 0.4 门第 5 项改为回归分层核心六项的首轮联测记录；0.1 的任务、推进队列与判据不变，MD-21 改指 ADR-0052 决策 43，MD-23、MD-24 登记（[换号的计划变更记录](../history/kyto/2026-11-17-krepi-renumber-plan-change.md)）。2026-11-19 的计划变更重开 `kyto/0.1/E00/T02` 的 D1–D4：电源提案加一份软包补充（锂离子两个方案各加软包电芯），预算由 ≤2 增为 ≤4；`kyto/0.1/M00/T01` 等补充合入后按新电池重画（[软包补充的计划变更记录](../history/kyto/2026-11-19-e00-t02-pouch-plan-change.md)）。2026-11-22 的计划变更（横握重做）重开 `kyto/0.1/E00/T00`、`kyto/0.1/E00/T01` 的 D1–D4（横握屏补 6.0″、18:9 的 DSI 裸面板，横握键盘补穹顶片键盘，预算各由 ≤2 增为 ≤3）与 `kyto/0.1/M00/T01` 的 D1、D2（按 uConsole 式平板机身与两条电池路径的厚度目标重画，预算由 ≤3 增为 ≤4）（[横握重做的计划变更记录](../history/kyto/2026-11-23-landscape-redo-plan-change.md)）。同日随 [ADR-0061](../../docs/decisions/0061-kyto-landscape-screen-range.md) 的计划变更，横握的屏放宽到 5–7.3″，`kyto/0.1/E00/T00` 另加第二份补充（7″ 一档），预算由 ≤3 增为 ≤4（[7″ 补充的计划变更记录](../history/kyto/2026-11-22-landscape-7in-plan-change.md)）。2026-11-23 随 [ADR-0062](../../docs/decisions/0062-kyto-second-screen-supplement-count.md) 的计划变更，第二份补充的候选由 ≤3 个放宽到 ≤5 个（[候选数的计划变更记录](../history/kyto/2026-11-23-supplement2-count-plan-change.md)）。2026-12-12 随 [ADR-0092](../../docs/decisions/0092-kyto-landscape-amoled-and-dsi-evolution.md) 的计划变更，`kyto/0.1/E00/T00` 重开 D1–D4 并增设窄边薄型 AMOLED 第三份补充（≤3 个，本任务合计至多 3 个非原生候选，预算 ≤5 PR），写入两阶段显示路径演进与 `GPIO16 (MIPI0_DSI_TE)` 预留；`kyto/0.1/M00/T01` 重开 D1、D2 按统一 5 行 60 mm 键盘与补充三 AMOLED 重画 v3 造型（预算 ≤5 PR，D1 等补充三合入而记 BLOCKED，[AMOLED 与 v3 形态的计划变更记录](../history/kyto/2026-12-12-amoled-and-form-v3-plan-change.md)）。同日随 [ADR-0093](../../docs/decisions/0093-kyto-third-screen-supplement-count.md) 的计划变更，`kyto/0.1/E00/T00` 第三份补充候选上限放宽到 ≤6 个并仅对补充三局部放宽额外候选出处读法（[补充三候选数的计划变更记录](../history/kyto/2026-12-12-supplement3-count-plan-change.md)）。同日随 [ADR-0094](../../docs/decisions/0094-kyto-landscape-20x9-formal-svgs.md) 的计划变更，`kyto/0.1/M00/T01` 重开批 3 后 D1、D2 补绘 6.67″ 20:9 正式 1:1 布局图与既有 7.0″ 16:9 三张正式图同级入库，D3 纸模仅做 6.67″ 20:9 三套，预算由 ≤5 增为 ≤6 PR（[6.67″ 20:9 正式图的计划变更记录](../history/kyto/2026-12-12-form-20x9-svgs-plan-change.md)）。2026-12-13 随 [ADR-0095](../../docs/decisions/0095-kyto-clamshell-amoled-and-thin-keyboard.md) 的计划变更，翻盖屏放宽至 6.5–8.8″，`kyto/0.1/E00/T03` 重开 D1–D4 增设 6.5–8.8″ AMOLED 补充一（≤5 个，非原生上限 1→2，预算 ≤3 PR），`kyto/0.1/E00/T04` 重开 D1–D4 增设超薄翻盖键盘补充一（≤3 个，预算 ≤3 PR），`kyto/0.1/M00/T02` D1 定调 6.67″ 三套翻盖构型并另等两份补充，`kyto/0.1/M00/T01` 按 TS-18 暂时退出活动位记 BLOCKED（[翻盖 AMOLED 与超薄键盘的计划变更记录](../history/kyto/2026-12-13-clamshell-amoled-plan-change.md)）。0.1 不设计电路，不制板，不画外壳模型，不打印，不采购（「HIL 首版」的测量硬件采购已授权，见 `kyto/0.1/H00/T02` D2；注入器与采集设备由 `kyto/0.1/H01/T00` 的设备选型 ADR 另行授权；开发板 CM5 与官方 CM5 IO Board 由负责人自备，见 [样件登记](#样件登记)）。`casxi-lab/kyto` 于 2026-11-08 建立，初始提交 `c2a2c7d`（[建仓记录](../history/maintenance/2026-11-08-kyma-kyto-repositories.md)），2026-11-10 并入电气与 HIL 的文档（`kyto@5c3a799`）；`casxi-lab/kyma` 已归档（`kyma@3dd6dd9`，[归档记录](../history/maintenance/2026-11-10-kyma-archive.md)），原 kyma 0.1 状态页冻结在 [progress/archive/kyma-0.1.md](../../archive/progress/archive/kyma-0.1.md)。`kyto/0.1/H00/T00` 于 2026-11-12 经负责人通知开工（[开工记录](../history/kyto/2026-11-12-h00-t00-start.md)）；其余任务的开工见下面的任务表。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |

## 下一步

按 [推进队列](../../plans/kyto-0.1.md#推进队列) 投影（TS-17）；活动位是队列中前 N 个可执行条目。

1. `kyto/0.1/H01/T00`（活动，未开工）：本批判据待开工记录；剩余预算 M，≤2 PR，用 0。
2. `kyto/0.1/M00/T01`（活动，已开工）：D5；剩余预算 M，≤6 PR，用 5。
3. `kyto/0.1/M00/T02`（活动，已开工）：D3；剩余预算 M，≤3 PR，用 1。

## 样件登记

负责人授权的样件登记在此（[kyto 交付计划](../../plans/kyto.md#任务行与执行)“样件”）：每行只写样件（型号）、依据的 ADR 或负责人的采购授权、数量、状态（已授权未下单、已下单、已到货、已开箱）与记录链接；每次下单、到货与开箱各写一份 `progress/history/kyto/` 记录，到货日期与核对结果只写在记录里。“样件已在实验台上”指该样件有到货与开箱的记录链接（ADR-0031 决策 9）。实验台设备（如 `kyto/0.1/H00/T02` D2 的测量硬件）的下单、到货与开箱按同样的做法记录并登记在此，依据写负责人的采购授权，并注明用途为实验台。负责人自备的开发板同样登记，依据写负责人自备与所在的 ADR，注明用途为开发板，不需要按 TS-11 授权采购；CM5 与官方 CM5 IO Board 的开箱记录由负责人或负责人指定的人写（ADR-0039 决策 13）。

| 样件（型号） | 依据 | 数量 | 状态 | 记录 |
| --- | --- | --- | --- | --- |
| Raspberry Pi Compute Module 5（CM5，8 GB 内存、32 GB 板载 eMMC、带无线）与官方 CM5 IO Board | 负责人自备，[ADR-0039](../../docs/decisions/0039-kyto-form-families-and-cm5-platform.md) 决策 4、13；用途：开发板 | 各 1 | 已开箱 | [到货记录](../history/kyto/2026-11-11-cm5-arrival.md)、[开箱记录](../history/kyto/2026-11-11-cm5-unboxing.md)（2026-11-11 告知） |
| Adafruit 5832（TI INA228 电流与电压测量板）与 Adafruit 4471（MCP2221A USB 转 I²C 桥），连接线 Adafruit 4399 | 负责人 2026-11-08 的采购授权（TS-11；ADR-0036 决策 7 转 `kyto/0.1/H00/T02` D2）；型号负责人 2026-11-13 选定，桥按 2026-11-14 告知的订单为 4471；用途：实验台 | 各 2（5832 与 4471 在用 1、备用 1） | 已开箱 | [开工记录](../history/kyto/2026-11-13-h00-t02-start.md)、[下单记录](../history/kyto/2026-11-14-h00-t02-meter-order.md)、[到货记录](../history/kyto/2026-11-18-h00-t02-meter-arrival.md)、[开箱记录](../history/kyto/2026-11-18-h00-t02-meter-unboxing.md) |
| Lattice LIFCL-40-EVN（CrossLink-NX FPGA 评估板） | 负责人自备（2026-11-14 决定，不按 TS-11 授权采购，不纳入任何任务）；用途：评估，尚未纳入任务 | 1 | 已下单 | [下单记录](../history/kyto/2026-11-14-lifcl-40-evn-order.md) |
| 东星强 DXQ667003-V0（6.67″ 20:9 柔性 AMOLED 裸面板，40 针 MIPI DSI） | 负责人 2026-12-15 的采购授权（TS-11，第 195 批题 3，[ADR-0099](../../docs/decisions/0099-kyto-landscape-screen-decision.md) 决策 3，`OD-M15`；含联系卖家/厂商核实规格书并下单）；用途：横握产品屏样件 | 2 块 | 已授权未下单 | [批 5 决策记录](../history/kyto/2026-12-15-e00-t00-decision.md) |
| Raspberry Pi RP2040（QFN-56 微控制器，B2 步进）与 Snaptron F 系列标准 Peel-N-Place 金属穹顶片（30 颗/片） | 负责人 2026-12-15 的采购授权（TS-11，第 195 批题 3，[ADR-0100](../../docs/decisions/0100-kyto-landscape-keyboard-decision.md) 决策 4，`OD-M16`；含授权联系 Snaptron 厂商下单并索取单件规格书；定制面膜与试验板属 0.2 不在本授权内）；用途：横握键盘核心零件样件 | RP2040 5 颗装 1 包（5 颗）；Snaptron 金属穹顶 5 片（150 颗） | 已授权未下单 | [批 3 决策记录](../history/kyto/2026-12-15-e00-t01-decision.md) |

## 待负责人决定

下列事项需要负责人决定；涉及的任务在决定前停在对应判据（TS-07 第 8 项），agent 不调查替代方案。每项附推荐默认值与受影响的判据（[精简规则](../../plans/kyto.md#精简规则)）；决定记入 ADR 或计划变更后，从本表删去该行，在下面的“已决定”子表加一行，不在导言中写一句话（[文档元数据](../../docs/governance/metadata.md#计划与状态页的表)）；登记表改写之前作出的决定照原样留在导言中。编号从 OD-M01 起，OD-M01 已用（批准 ADR-0036，已随重新实例化删除）。立项时的问题都在 ADR-0031 合入之前由负责人回答（[立项记录](../history/kyma/2026-11-08-founding.md#负责人的决定)），ADR-0036 的 A1–A7 与重新实例化的设计在合入前由负责人回答，ADR-0039 与 [ADR-0041](../../docs/decisions/0041-kyto-long-term-plan.md) 所依据的提问（ADR-0041 含起草之前另问的各题与 krepi 会话评审意见中待负责人定的各项，2026-11-11）也在合入前由负责人回答，都没有登记；kosmo 会话的答复与 krepi 会话的第二轮复核带出要负责人决定的事项时，按编号接续登记在本表。`kyto/0.1/H00/T00` 开工前的格式选型与级 3 草案的送审方式（2026-11-11，TS-07 第 8 项）和开工通知（2026-11-12）也经提问答复，记在其 [开工记录](../history/kyto/2026-11-12-h00-t00-start.md)。

暂无。

| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |
| --- | --- | --- | --- |

### 已决定

| 编号 | 决定日期 | 结论 | 记入 |
| --- | --- | --- | --- |

## 发现登记

执行中发现、不在当前任务冻结清单内的问题登记在此（TS-08），当前任务不处理；归属任务开工时把相关条目纳入开工记录或拒绝。状态、来源与“已处置”子表按 [文档元数据](../../docs/governance/metadata.md#计划与状态页的表) 写：处置过的行移到该子表，不删。编号从 MD-01 起。

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
| MD-40 | 2026-12-15 | OPEN | `koine#1283` 托管 CI `check`（run `49668893775`） | （中）`atlas/` 抽取器生成的全库 `search.json` 在 `koine#1281`（`koine@9538ad4a`）与 `koine#1283` 合测提交上达 `5,501,350` 字节，超出 `atlas/extractor/search.ts` 的 `SEARCH_BUDGET`（`5,500,000`）上限，触发 `warning: search-budget`；依 [提交前检查](../../CONTRIBUTING.md#提交前检查) 在 `extractor-warnings.tsv` 暂登一行以便 `koine#1283` 通过 `check` | 请 koine 在 `atlas/` 中调整 `SEARCH_BUDGET` 或检索索引策略（同 `koine@034a502f` 先例），消掉 `search-budget` warning 后随该 PR 删去 `extractor-warnings.tsv` 中的对应登记行并回告 kyto 处置本条 | — |

### 已处置

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
