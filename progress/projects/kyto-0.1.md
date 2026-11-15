# kyto 0.1 阶段：当前状态

- 更新时间：2026-11-15（America/Los_Angeles）。
- 范围、依赖、完成判据与 [推进队列](../../plans/kyto-0.1.md#推进队列) 见 [0.1 阶段计划](../../plans/kyto-0.1.md)；项目总则、护栏子集与评审分级见 [kyto 交付计划](../../plans/kyto.md)；0.1 之后的范围见 [目标全集](../../plans/kyto-target-scope.md)。
- 规则：状态值的含义见 [跟踪约定](../../docs/governance/tracking.md#工作状态与验证结果)，开工、停止与记录规则见 [任务边界与防扩张规则](../../docs/governance/task-scoping.md)。状态行第 4 列不超过 300 个字符，只写判据勾选、批次、阻塞与链接，叙述放在历史记录。里程碑行的 IN PROGRESS 表示已有任务开工或结案、尚未全部完成。硬件线 1 条，只属 kyto；在 ADR 判据上等负责人决定的任务占活动位、不占线（见推进队列）。

负责人于 2026-11-08 决定启动硬件线，为电气 kyma 与结构 kyto 各立一个项目（[ADR-0031](../../docs/decisions/0031-kyma-kyto-hardware-line.md)，过程见 [立项记录](../history/kyma/2026-11-08-founding.md)）；2026-11-10 决定 kyma 并入 kyto、HIL 归入 kyto、kyma 归档（[ADR-0036](../../docs/decisions/0036-kyma-into-kyto-and-hil.md)）。kyto 0.1 重新实例化时由「HIL 首版」与原 kyma、kyto 的五个决策任务组成，旧编号与新编号的对照见 [重新实例化记录](../history/kyto/2026-11-10-reinstantiation.md)；2026-11-11 负责人定下首个产品的两个形态族与计算平台：横握手持直板（简称横握）与翻盖小本（简称翻盖）两条线同时推进，横握领先一版，两族的首版整机样机都是 CM5 加 kyto 自研载板（[ADR-0039](../../docs/decisions/0039-kyto-form-families-and-cm5-platform.md)），原产品屏、键盘与形态三个任务随之改给横握，另设翻盖的三个任务，0.1 随 ADR-0039 增为 12 个任务（[计划变更记录](../history/kyto/2026-11-11-form-platform-plan-change.md)）；同日另一次计划变更改写「HIL 首版」的收据、板型身份与子命令（[收据与身份的计划变更记录](../history/kyto/2026-11-11-hil-receipt-plan-change.md)），再一次插入「HIL 输入注入与显示采集」的第一段 `kyto/0.1/H01`，0.1 增为 4 个里程碑、14 个任务（[H01 的计划变更记录](../history/kyto/2026-11-11-h01-first-segment-plan-change.md)）；同日负责人以 [ADR-0041](../../docs/decisions/0041-kyto-long-term-plan.md) 定下 0.2–1.1 的版本结构，目标全集按版本与子功能代码改写（[长期规划记录](../history/kyto/2026-11-11-long-term-plan.md)），0.1 的任务、推进队列与判据不变，带给 0.1 任务开工记录的事项登记为 MD-07–MD-10。2026-11-13 的计划变更把收据读取的收紧并入 `kyto/0.1/H00/T02` 的交付物与 D1，MD-15 随之处置（[收据读取的计划变更记录](../history/kyto/2026-11-13-h00-t02-receipt-reading-plan-change.md)）。0.1 不设计电路，不制板，不画外壳模型，不打印，不采购（「HIL 首版」的测量硬件采购已授权，见 `kyto/0.1/H00/T02` D2；注入器与采集设备由 `kyto/0.1/H01/T00` 的设备选型 ADR 另行授权；开发板 CM5 与官方 CM5 IO Board 由负责人自备，见 [样件登记](#样件登记)）。`casxi-lab/kyto` 于 2026-11-08 建立，初始提交 `c2a2c7d`（[建仓记录](../history/maintenance/2026-11-08-kyma-kyto-repositories.md)），2026-11-10 并入电气与 HIL 的文档（main@`5c3a799`）；`casxi-lab/kyma` 已归档（main@`3dd6dd9`，[归档记录](../history/maintenance/2026-11-10-kyma-archive.md)），原 kyma 0.1 状态页冻结在 [progress/archive/kyma-0.1.md](../archive/kyma-0.1.md)。`kyto/0.1/H00/T00` 于 2026-11-12 经负责人通知开工（[开工记录](../history/kyto/2026-11-12-h00-t00-start.md)）；其余任务的开工见下面的任务表。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kyto/0.1/H00 | IN PROGRESS | NOT RUN | HIL 首版；4 个任务，成链（链深 4）；队列第 1–4 位；T00、T01 COMPLETE，T02 已开工 |
| kyto/0.1/H01 | PLANNED | NOT RUN | HIL 输入注入与显示采集（第一段）；2 个任务，成链，首个任务依赖 `kyto/0.1/H00/T00`（链深 3）；队列第 9、10 位 |
| kyto/0.1/E00 | IN PROGRESS | NOT RUN | 两族产品屏、键盘与电源的比较与选型；5 个任务；队列第 5–7、11、12 位；T00 BLOCKED（D1–D4 勾选）；T01 BLOCKED（D1–D4 勾选） |
| kyto/0.1/M00 | IN PROGRESS | NOT RUN | 工具与结构草模；3 个任务；队列第 8、13、14 位；T00 已开工 |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kyto/0.1/H00/T00 | COMPLETE | PASS | D1–D6 勾选；kyto #5–#8（main `76c4796`）；PR 用 4/4；[开工](../history/kyto/2026-11-12-h00-t00-start.md)、[批 1](../history/kyto/2026-11-13-h00-t00-batch1.md)、[批 2](../history/kyto/2026-11-13-h00-t00-batch2.md)、[批 3](../history/kyto/2026-11-13-h00-t00-batch3.md)、[关闭](../history/kyto/2026-11-13-h00-t00-close.md) |
| kyto/0.1/H00/T01 | COMPLETE | PASS | D1–D6 勾选；kyto #9–#11（main `227816c`）；PR 用 3/3；[开工](../history/kyto/2026-11-13-h00-t01-start.md)、[批 1](../history/kyto/2026-11-13-h00-t01-batch1.md)、[批 2](../history/kyto/2026-11-13-h00-t01-batch2.md)、[关闭](../history/kyto/2026-11-13-h00-t01-close.md) |
| kyto/0.1/H00/T02 | IN PROGRESS | NOT RUN | D1、D3、D6 勾选；kyto #12、#13（main `f447c36`）；PR 用 2/4；待测量硬件（D2、D4、D5）；[计划变更](../history/kyto/2026-11-13-h00-t02-receipt-reading-plan-change.md)；[开工](../history/kyto/2026-11-13-h00-t02-start.md)、[批 1](../history/kyto/2026-11-13-h00-t02-batch1.md)、[批 2](../history/kyto/2026-11-14-h00-t02-batch2.md) |
| kyto/0.1/H00/T03 | PLANNED | NOT RUN | 队列第 4 位；实验台自检与实机鉴定，收据提交到 ktema；验收依赖 `kyto/0.1/H00/T02` |
| kyto/0.1/H01/T00 | PLANNED | NOT RUN | 队列第 9 位；注入器与采集设备的比较与选型（两种板型通用）；验收依赖 `kyto/0.1/H00/T00`；设备采购由选型 ADR 写明是否授权 |
| kyto/0.1/H01/T01 | PLANNED | NOT RUN | 队列第 10 位；注入与采集的设备抽象与模拟设备（A0）；验收依赖 `kyto/0.1/H01/T00` |
| kyto/0.1/E00/T00 | BLOCKED | NOT RUN | D1–D4 勾选；提案 casxi-build#414（main `5406128`）；PR 用 1/2；D5 等 `krepi/0.1/F01/T04` 的 ADR 与横握形态 ADR 合入，不在活动位；[开工](../history/kyto/2026-11-14-e00-t00-start.md)、[停止记录](../history/kyto/2026-11-14-e00-t00-stop.md) |
| kyto/0.1/E00/T01 | BLOCKED | NOT RUN | D1–D4 勾选；提案 casxi-build#418（main `a88f2e3`）；PR 用 1/2；D5 等 `krepi/0.1/F01/T04` 的 ADR 与横握形态 ADR 合入，不在活动位；[开工](../history/kyto/2026-11-14-e00-t01-start.md)、[停止记录](../history/kyto/2026-11-15-e00-t01-stop.md) |
| kyto/0.1/E00/T02 | PLANNED | NOT RUN | 队列第 7 位；电源，覆盖两族；D5 等横握与翻盖两份形态 ADR（`kyto/0.1/M00/T01`、`kyto/0.1/M00/T02` D4）合入，不等 `krepi/0.1/F01/T05` |
| kyto/0.1/E00/T03 | PLANNED | NOT RUN | 队列第 11 位；翻盖产品屏；D5 等 `krepi/0.1/F01/T04` 的 ADR 与翻盖形态 ADR（`kyto/0.1/M00/T02` D4）合入 |
| kyto/0.1/E00/T04 | PLANNED | NOT RUN | 队列第 12 位；翻盖键盘；D5 等 `krepi/0.1/F01/T04` 的 ADR 与翻盖形态 ADR 合入 |
| kyto/0.1/M00/T00 | IN PROGRESS | NOT RUN | 已开工，D1–D6 均未勾选；批 1 → D1–D4（本仓库 [提案](../../docs/proposals/kyto-cad-tools.md)，级 1）；之后在 D5 等负责人 ADR，为 IN PROGRESS、占活动位、不占线；PR 用 0/2；见 [开工记录](../history/kyto/2026-11-15-m00-t00-start.md) |
| kyto/0.1/M00/T01 | PLANNED | NOT RUN | 队列第 13 位；横握形态；D1 等横握产品屏、横握键盘与电源三份提案合入；D3 的纸模由负责人或其指定的人制作 |
| kyto/0.1/M00/T02 | PLANNED | NOT RUN | 队列第 14 位；翻盖形态；D1 等翻盖产品屏、翻盖键盘与电源三份提案合入；D3 的纸模由负责人或其指定的人制作 |

## 下一步

按 [推进队列](../../plans/kyto-0.1.md#推进队列) 投影（TS-17）；活动位是队列中前 3 个可执行条目，硬件线取其中位次最靠前的一项。kyma 并入后硬件只有 kyto 的 3 个活动位（原为 kyma 3 个、kyto 3 个）；`kyto/0.1/H00/T00` 与 `kyto/0.1/H00/T01` 于 2026-11-13 COMPLETE（[T00 关闭记录](../history/kyto/2026-11-13-h00-t00-close.md)、[T01 关闭记录](../history/kyto/2026-11-13-h00-t01-close.md)），活动位曾落在 `kyto/0.1/H00/T02` 与前两个选型任务（横握的产品屏与键盘）上；`kyto/0.1/E00/T00` 于 2026-11-14 交付 D1–D4 后记 BLOCKED、离开活动位（[停止记录](../history/kyto/2026-11-14-e00-t00-stop.md)），活动位改为 `kyto/0.1/H00/T02`、`kyto/0.1/E00/T01` 与 `kyto/0.1/E00/T02`；`kyto/0.1/E00/T01` 于 2026-11-15 交付 D1–D4 后同样记 BLOCKED、离开活动位（[停止记录](../history/kyto/2026-11-15-e00-t01-stop.md)），活动位改为 `kyto/0.1/H00/T02`、`kyto/0.1/E00/T02` 与 `kyto/0.1/M00/T00`（后者 2026-11-15 经负责人指示开工，ADR-0039 决策 14）；`kyto/0.1/H01/T00`（第 9 位）此后可执行，不在活动位。各项开工前先写开工记录；开工以重新实例化与 ADR-0039 的计划变更合入为前提（推进队列 P0）。ADR-0036 决策 15 第 5 步（kyto 转公开，负责人 2026-11-10 决定提前到第 4 步之前）已于 2026-11-10 完成（[转公开记录](../history/maintenance/2026-11-10-kyto-public.md)），「HIL 首版」的 kyto 代码从一开始就在公开仓库；第 4 步（`krepi/0.1/F00/T04` 的计划变更）随 [拆分记录](../history/krepi/2026-11-10-f00-t04-split.md) 合入：krepi 一侧在「HIL 首版」关闭前不开工（负责人 2026-11-10）。2026-11-11 `kyto/0.1/E00/T00`–`T02` 与 `kyto/0.1/M00/T01` 的负责人暂停（[E00 的暂停记录](../history/kyto/2026-11-11-e00-owner-pause.md)、[M00/T01 的暂停记录](../history/kyto/2026-11-11-m00-t01-owner-pause.md)）已于 ADR-0039 合入时解除，四行改回 PLANNED，活动位按 ADR-0039 之后的推进队列重算（[计划变更记录](../history/kyto/2026-11-11-form-platform-plan-change.md)）；`kyto/0.1/M00/T00`（第 8 位）2026-11-15 起在活动位，同日经负责人指示开工（[开工记录](../history/kyto/2026-11-15-m00-t00-start.md)）。

1. `kyto/0.1/H00/T02`（活动，已开工）：批 1、批 2 勾选 D1、D3、D6；批 3 → D4（ktema 中首个实验台的实例配置）与 D2（测量硬件的下单、到货与开箱记录），关闭 → D5（负责人接线与读数）；测量硬件 2026-11-14 告知已下单，待到货与开箱；预算 M，≤4 PR，用 2 个。
2. `kyto/0.1/E00/T02`（活动，未开工）：首批为电池、充电与电源管理的比较提案（D1–D4，覆盖两族）；预算 M，≤2 PR，用 0 个。
3. `kyto/0.1/M00/T00`（活动，已开工）：批 1 → D1–D4（工具链的比较提案，级 1）；预算 M，≤2 PR，用 0 个。

## 样件登记

负责人授权的样件登记在此（[kyto 交付计划](../../plans/kyto.md#任务行与执行)“样件”）：每行只写样件（型号）、依据的 ADR 或负责人的采购授权、数量、状态（已授权未下单、已下单、已到货、已开箱）与记录链接；每次下单、到货与开箱各写一份 `progress/history/kyto/` 记录，到货日期与核对结果只写在记录里。“样件已在实验台上”指该样件有到货与开箱的记录链接（ADR-0031 决策 9）。实验台设备（如 `kyto/0.1/H00/T02` D2 的测量硬件）的下单、到货与开箱按同样的做法记录并登记在此，依据写负责人的采购授权，并注明用途为实验台。负责人自备的开发板同样登记，依据写负责人自备与所在的 ADR，注明用途为开发板，不需要按 TS-11 授权采购；CM5 与官方 CM5 IO Board 的开箱记录由负责人或负责人指定的人写（ADR-0039 决策 13）。

| 样件（型号） | 依据 | 数量 | 状态 | 记录 |
| --- | --- | --- | --- | --- |
| Raspberry Pi Compute Module 5（CM5，8 GB 内存、32 GB 板载 eMMC、带无线）与官方 CM5 IO Board | 负责人自备，[ADR-0039](../../docs/decisions/0039-kyto-form-families-and-cm5-platform.md) 决策 4、13；用途：开发板 | 各 1 | 已开箱 | [到货记录](../history/kyto/2026-11-11-cm5-arrival.md)、[开箱记录](../history/kyto/2026-11-11-cm5-unboxing.md)（2026-11-11 告知） |
| Adafruit 5832（TI INA228 电流与电压测量板）与 Adafruit 4471（MCP2221A USB 转 I²C 桥），连接线 Adafruit 4399 | 负责人 2026-11-08 的采购授权（TS-11；ADR-0036 决策 7 转 `kyto/0.1/H00/T02` D2）；型号负责人 2026-11-13 选定，桥按 2026-11-14 告知的订单为 4471；用途：实验台 | 各 2（5832 与 4471 在用 1、备用 1） | 已下单 | [开工记录](../history/kyto/2026-11-13-h00-t02-start.md)、[下单记录](../history/kyto/2026-11-14-h00-t02-meter-order.md) |
| Lattice LIFCL-40-EVN（CrossLink-NX FPGA 评估板） | 负责人自备（2026-11-14 决定，不按 TS-11 授权采购，不纳入任何任务）；用途：评估，尚未纳入任务 | 1 | 已下单 | [下单记录](../history/kyto/2026-11-14-lifcl-40-evn-order.md) |

## 待负责人决定

下列事项需要负责人决定；涉及的任务在决定前停在对应判据（TS-07 第 8 项），agent 不调查替代方案。每项附推荐默认值与受影响的判据（[精简规则](../../plans/kyto.md#精简规则)）；决定记入 ADR 或计划变更后，从本表删去该行，在下面的“已决定”子表加一行，不在导言中写一句话（[文档元数据](../../docs/governance/metadata.md#计划与状态页的表)）；登记表改写之前作出的决定照原样留在导言中。编号从 OD-M01 起，OD-M01 已用（批准 ADR-0036，已随重新实例化删除）。立项时的问题都在 ADR-0031 合入之前由负责人回答（[立项记录](../history/kyma/2026-11-08-founding.md#负责人的决定)），ADR-0036 的 A1–A7 与重新实例化的设计在合入前由负责人回答，ADR-0039 与 [ADR-0041](../../docs/decisions/0041-kyto-long-term-plan.md) 所依据的提问（ADR-0041 含起草之前另问的各题与 krepi 会话评审意见中待负责人定的各项，2026-11-11）也在合入前由负责人回答，都没有登记；kosmo 会话的答复与 krepi 会话的第二轮复核带出要负责人决定的事项时，从 OD-M02 起登记在本表。`kyto/0.1/H00/T00` 开工前的格式选型与级 3 草案的送审方式（2026-11-11，TS-07 第 8 项）和开工通知（2026-11-12）也经提问答复，记在其 [开工记录](../history/kyto/2026-11-12-h00-t00-start.md)。

暂无。

| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |
| --- | --- | --- | --- |

### 已决定

| 编号 | 决定日期 | 结论 | 记入 |
| --- | --- | --- | --- |

## 发现登记

执行中发现、不在当前任务冻结清单内的问题登记在此（TS-08），当前任务不处理；归属任务开工时把相关条目纳入开工记录或拒绝。状态、来源与“已处置”子表按 [文档元数据](../../docs/governance/metadata.md#计划与状态页的表) 写：处置过的行移到该子表，不删。编号从 MD-01 起。

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 |
| --- | --- | --- | --- | --- | --- |
| MD-02 | 2026-11-10 | OPEN | `casxi-build#314` | `kyto/0.1/H00/T03` D4（`plans/kyto-0.1.md:83`）要求板上插着含可启动内容的 SD 卡；卡内若是 Raspberry Pi OS，夜间 TFTP 不通、固件退回 SD 卡启动时，系统自带的 rpi-eeprom-update 可能在无人值守时改写 EEPROM。这是未经授权的写入（会写入固件或 EEPROM 的操作须负责人逐次授权，ADR-0036 决策 4、TS-11），krepi 一侧只能在下一次运行按期望的固件版本事后发现（PR #314 评审，[拆分记录](../history/krepi/2026-11-10-f00-t04-split.md)） | `kyto/0.1/H00/T03` 的开工记录：D4 所用的 SD 卡测完取出，或卡内只放不会自行更新 EEPROM 的载荷，纳入或拒绝 |
| MD-05 | 2026-11-11 | OPEN | `casxi-build#323` | kosmo 会话对 [ADR-0039](../../docs/decisions/0039-kyto-form-families-and-cm5-platform.md) 的评审答复（决策 19，全文在项目组工件目录 `kosmo-long-term-2026-11-08/review/kyto-0039-reply.md`，不入库）：跨族物理码表按 kosmo 的分工写（物理码由 kyto 给，层、键义、按键重复与长按在 kosmo 服务器），并补五项：固件只报物理身份，不做重复、不解析 Fn 或层；停止键在两族都是基本层上的独立物理键；HID 键盘页 0x07 已有的键两族取标准码，厂商页只用于数学键与 Fn 等；码表做成一份机器可读的表（厂商页号、每族码段、保留段、Linux 映射）；层锁定灯由主机按层状态点亮。检查尺寸由屏提案给物理量：分辨率、有效显示区与对角线、原生方向与旋转及能否交换行列、像素格式、刷新方式与刷新率、TE 是否接出、背光、开孔后的可见区与安装方向、触摸控制器。kosmo 的三条早先意见（键盘固件关闭按键重复、保留停止键的位置、带触摸的候选记下触摸参数）也适用于翻盖（[计划变更记录](../history/kyto/2026-11-11-form-platform-plan-change.md)“送审”） | 两族屏、键盘与形态任务（`kyto/0.1/E00/T00`、`T01`、`T03`、`T04`，`kyto/0.1/M00/T01`、`T02`）的开工记录：作为已有判据的细化纳入或拒绝（按键重复挂键盘 D2，停止键挂键盘 D1 的取消键位置，检查尺寸挂屏 D1），不加判据；`kyto/0.1/E00/T00` 的屏部分已由其 [开工记录](../history/kyto/2026-11-14-e00-t00-start.md) 处置（读法 R05：纳入；开孔后的可见区部分纳入，只取数据手册值；安装方向不纳入，留给 `kyto/0.1/M00/T01` 的开工记录）；`kyto/0.1/E00/T01` 的键盘部分已由其 [开工记录](../history/kyto/2026-11-14-e00-t01-start.md) 处置（读法 R05–R07：分工与固件行为、停止键与层锁定灯由主机点亮纳入；标准码只纳入用法码由谁分配与控制器能否呈现多个接口；机器可读码表、码段与选码不纳入，留给 K16） |
| MD-06 | 2026-11-11 | OPEN | `casxi-build#329` | CP-F1（`plans/kyto-0.1.md:46`）与 [ADR-0039](../../docs/decisions/0039-kyto-form-families-and-cm5-platform.md) 决策 13 写形态候选中 CM5 的尺寸取数据手册的“机械图”；对照官方资料核对，数据手册的机械图不标厚度，模块厚度 4.6 mm 只在 §4.1.1 正文（[硬件平台契约](../../docs/architecture/hardware-platform.md#cm5)；krepi 会话 2026-11-11 落实核对时指出） | 两族形态任务（`kyto/0.1/M00/T01`、`kyto/0.1/M00/T02`）的开工记录：CP-F1 中 CM5 的尺寸读作取自数据手册的机械图与 §4.1.1 正文，纳入或拒绝；改判据的文字须经负责人批准的计划变更（TS-06） |
| MD-08 | 2026-11-11 | OPEN | `casxi-build#339` | ADR-0041 决策 22–24、26、27、29、36 给两族形态的约束：产品载板 4.0 mm 堆高、CM5 装上后的高度 7.44 mm（以 0.2 的试件确认弹簧针为条件）；带盖服务口与测试接口两线同一针序；以太网引到服务口，不装 RJ45；外接认证天线的区域预留；外壳首版起外协，1.0 之前不开模；对外不写 IP 代码；对外 USB host 口至少一个，横握至少两个。两族形态任务的判据没有写这些 | 两族形态任务（`kyto/0.1/M00/T01`、`kyto/0.1/M00/T02`）的开工记录：作为 D1 的细化纳入或拒绝，不加判据；矩阵节点的接入与产品屏相机采集的条件可同样交两族屏与键盘任务（`kyto/0.1/E00/T00`、`T01`、`T03`、`T04`）的开工记录，纳入或拒绝；`kyto/0.1/E00/T00` 的部分已由其 [开工记录](../history/kyto/2026-11-14-e00-t00-start.md) 处置（读法 R06：矩阵节点不纳入；相机采集只纳入背光调光与刷新率；HDMI 输入候选另写余下一路 HDMI）；`kyto/0.1/E00/T01` 的部分已由其 [开工记录](../history/kyto/2026-11-14-e00-t01-start.md) 处置（读法 R08：矩阵节点只纳入能否在控制器之外接入；注入板与测试接口针序、相机采集不纳入） |
| MD-10 | 2026-11-11 | OPEN | `casxi-build#339` | ADR-0041 决策 43 的表中标“交开工记录”、落在 0.1 任务的各条，MD-05、MD-07–MD-09 没有覆盖的部分还没有登记的去处 | 按该表的承接任务交开工记录，作为已有判据的细化纳入或拒绝，不加判据：`kyto/0.1/E00/T00`–`T04`、`kyto/0.1/M00/T01`、`kyto/0.1/M00/T02`、`kyto/0.1/H00/T03`、`kyto/0.1/H01/T00`；改判据须经负责人批准的计划变更（TS-06）；`kyto/0.1/E00/T00` 的部分（DB75）已由其 [开工记录](../history/kyto/2026-11-14-e00-t00-start.md) 处置（读法 R07：写周期与单独的显示参数记录不纳入）；`kyto/0.1/E00/T01` 的部分（DB25、DB65）已由其 [开工记录](../history/kyto/2026-11-14-e00-t01-start.md) 处置（读法 R09、R10：DB25 纳入，写启动协议的适用性与复合设备的能力；DB65 部分纳入，只写控制器能否加指点接口与模组自带指点设备的类型与接口；选码、预留位置与 HID 通道、选指点设备与装不装不纳入） |
| MD-14 | 2026-11-13 | OPEN | `kyto/0.1/H00/T01` | Pi 5 板型描述的敏感行形式（`[[sensitive]]`）原只有序列号、MAC、地址与 CID 的形式；CSD 与根分区 PARTUUID 的形式已由 kyto#10（`kyto/0.1/H00/T01` 批 2，见其批次记录的“说明”）加上；进入 Linux 之后出现的主机名、ext4 UUID 与 EUI-64 形式的 IPv6 地址仍没有形式，实验台上退回 SD 卡并进入 Linux 的收据（如 `kyto/0.1/H00/T03` D4 的实机运行）会把它们留在公开版本中（kyto `tools/boards/raspberry-pi-5.toml` 的 sensitive 一节） | `kyto/0.1/H00/T03` 的开工记录：作为 D4（实机退回 SD 卡）的细化纳入（补余下的形式，或那次运行的公开版本不发布），或拒绝 |
| MD-17 | 2026-11-13 | OPEN | `kyto/0.1/H00/T01` 关闭前核对 | 语料与录制转录的核对（kyto `tools/kyto-bench/tests/fuzz.rs` 的 `the_corpus_and_recordings_hold_documentation_values_only`）按板型的敏感行形式与点分 IPv4、带分隔符的 MAC 形状查找；不带分隔符的 MAC 与十六进制形式的 IPv4 不在其中（探测发现，现有语料与录制转录中没有这类值） | `kyto/0.1/H00/T03` 的开工记录：与 MD-14 一并处理（实验台上取得的转录要进 kyto 的语料或录制转录时，按此细化核对），或拒绝 |
| MD-18 | 2026-11-14 | OPEN | `kyto/0.1/E00/T01` 开工 | kyto `docs/scope.md:78`（kyto@`f447c36`）Keyboard 一行写 “Press, release and repeat, modifier keys and combinations, and the response to cancel reach the software through krepi's input driver”，与已定分界部分不合：按下与释放经驱动交出，一致；重复与组合（键位表、多层键）在 kosmo 的显示服务器产生，不经驱动（[随 kosmo 显示栈定位的计划变更](../../plans/krepi-id-migration.md#随-kosmo-显示栈定位的计划变更2026-11-09) 第 2 条，[接口契约](../../docs/architecture/interfaces.md) IF-04）；取消的长按由驱动识别（同一计划变更第 3 条），与该句部分一致。这一句两族通用，不在 `kyto/0.1/E00/T01` D6 所改的“横握的部分”之内（其开工记录读法 R34）；`kyto/0.1/E00/T04` D6 同样只改“翻盖的部分”（`plans/kyto-0.1.md:112`），纳入任一任务都会扩大 D6 | 负责人决定：经负责人批准的计划变更（TS-06）交某一任务的 D6，或另立 kyto 文档维护改动；`kyto/0.1/E00/T04` 的开工记录只能在该计划变更之后纳入 |

### 已处置

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 |
| --- | --- | --- | --- | --- | --- |
| MD-01 | 2026-11-10 | ABSORBED | `casxi-build#314` | `krepi/0.1/F02/T03` D4（`plans/krepi-0.1.md:266`）要把开工记录写定的 RP1 中断源经 HIL 投递 1 例，legacy 用 GPIO17/27 回环；`kyto/0.1/H00/T02` D4（`plans/kyto-0.1.md:82`）的实例配置“设备与连接”一节只以 GPIO 回环为例，没有写这一对引脚。`krepi/0.1/F00/T04` 不改 kyto 一侧的实例配置，又在 `kyto/0.1/H00` 关闭之后才开工，届时只能核对（PR #314 评审，[拆分记录](../history/krepi/2026-11-10-f00-t04-split.md)） | 已处置：纳入 `kyto/0.1/H00/T02` 的 [开工记录](../history/kyto/2026-11-13-h00-t02-start.md)（读法 R17）：负责人 2026-11-13 选纳入，首个实验台的连接表写 GPIO17–GPIO27 回环，跳线由负责人在 D5 接线时接上 |
| MD-03 | 2026-11-10 | ABSORBED | `casxi-build#314` | 收据的公开版本或去敏：收据保存串口的原始字节与电源命令（`kyto/0.1/H00/T00` D4，`plans/kyto-0.1.md:80`），可能含地址、MAC、板卡序列号、TFTP 服务器地址与路径前缀（固件的默认前缀即板卡序列号）与继电器编号；krepi 要把 HIL 收据作为公开的 release asset 发布，而收据只由工具写出并按 SHA-256 引用，发布时再去敏得到的文件不是工具写出的（[krepi 0.1 状态](krepi-0.1.md#发现登记) 的 KD-140） | 已处置：负责人 2026-11-11 选工具同时写公开版本，经 [计划变更](../history/kyto/2026-11-11-hil-receipt-plan-change.md) 纳入 `kyto/0.1/H00/T00` D4、D5；krepi 的 KD-140 由其后第一个 krepi 会话删去或改归 `krepi/0.1/F06/T01` |
| MD-04 | 2026-11-10 | ABSORBED | `casxi-build#314` | 单独的断电与发布子命令：工具只在自己运行时于每次冷启动结束与失败时断电（`kyto/0.1/H00/T00` D5、`kyto/0.1/H00/T01` D4，`plans/kyto-0.1.md:80`、:81）；工具中止或报实验台故障之后继电器状态不明。`kyto/0.1/H00/T00` D6、`kyto/0.1/H00/T02` D6（:80、:82）只写接线、模板与运行命令，没有单独的断电命令，也没有单独的发布命令；改写后的 `krepi/0.1/F02/T02` D6（`plans/krepi-0.1.md:265`）把断电与 TFTP 回滚写作由 HIL 工具执行；没有这两个子命令时，工具中止或报实验台故障后的断电只能由执行人做，TFTP 回滚只能以一次完整运行重新发布前一代载荷（PR #314 评审，[拆分记录](../history/krepi/2026-11-10-f00-t04-split.md)） | 已处置：负责人 2026-11-11 选纳入，经 [计划变更](../history/kyto/2026-11-11-hil-receipt-plan-change.md) 写进 `kyto/0.1/H00/T02` D1、D6；`krepi/0.1/F02/T02` D6 是否改用这两个子命令由 krepi 定 |
| MD-07 | 2026-11-11 | ABSORBED | `casxi-build#339` | [ADR-0041](../../docs/decisions/0041-kyto-long-term-plan.md) 决策 19、20：带 CM5 连接器的板从 0.2 的起步载板起外协制板与贴片，电气设计源 PR 另设一级评审，DRC 与 ERC 的结果另记；`kyto/0.1/M00/T00` 的 D1、D3 写了命令行导出与规则检查能否无界面运行，没有写外协贴片所要的制造输出与这一级评审所要的 DRC、ERC 输出 | 已处置：纳入 `kyto/0.1/M00/T00` 的 [开工记录](../history/kyto/2026-11-15-m00-t00-start.md)（读法 R07、R11、R12、R23）：外协制板与贴片所要的制造输出（制板数据、BOM、贴片坐标、装配图）作 D1 的细化，DRC、ERC 的无界面命令、报告格式与退出状态作 D3 的细化（结果按护栏 4 作入库记录另记，D5 不加项），结构模型 PR 的 CI 可重现检查作 D3 的读法；外协本身、选板厂、逐次授权与投板前的外部评审不纳入（负责人另定，TS-11）；判据不改 |
| MD-09 | 2026-11-11 | ABSORBED | `casxi-build#339` | ADR-0041 决策 25：自「HIL 的 CM5 板型」起，eMMC 的一次性设置与 OTP 写入归“不可逆写入”一类，HIL 工具不实现；`kyto/0.1/H00/T00` D2 只写“会写入固件、EEPROM 或存储介质的操作默认关闭”，没有这一类 | 已处置：纳入 `kyto/0.1/H00/T00` 的 [开工记录](../history/kyto/2026-11-12-h00-t00-start.md)（读法 R03），D2 不改 |
| MD-11 | 2026-11-12 | RESOLVED | `kyto/0.1/H00/T00` | 载荷的 `config.txt` 设 `upstream_kernel`、`os_prefix`、`overlay_prefix` 或 `device_tree` 时，固件请求的 DTB 与 overlay 文件名随之改变（raspberrypi/documentation@`21d772e` 的 `config_txt/boot.adoc`；rpi-eeprom 发布说明 2026-10-21 一条）；Pi 5 板型描述的变体规则按这些属性的默认值写，工具不据此拒绝运行（`kyto/0.1/H00/T00` 开工评审） | 已处置：`kyto/0.1/H00/T01` 的 [开工记录](../history/kyto/2026-11-13-h00-t01-start.md) 不纳入（读法 R11），限制写入 kyto 的 `contract.md` |
| MD-12 | 2026-11-13 | ABSORBED | `kyto/0.1/H00/T00` | 构建来源的残余：`build.rs` 在 `HEAD`、索引、引用或跟踪文件改变时重算，增量构建之后才新建的未跟踪文件不会让它重跑，这样的本机构建可能把有未跟踪文件的树记为 `tool.clean: true`（kyto `tools/kyto-bench/build.rs:13–17`）；从干净检出开始的构建（如 CI）不受影响；`docs/bench/formats.md` 的 Receipts 一节没有写这一点 | 已处置：纳入 `kyto/0.1/H00/T01` 的 [开工记录](../history/kyto/2026-11-13-h00-t01-start.md)（读法 R05，D2 的细化） |
| MD-13 | 2026-11-13 | ABSORBED | `kyto/0.1/H00/T00` 批 4 | 判定规则集中在 `verdict::judge` 一个约 145 行的函数中，共用一个可变的失败闭包，规则名与代码、测试的对应不易看出（kyto `tools/kyto-bench-core/src/verdict.rs`）；输出与次序已由测试与单点变异固定 | 已处置：纳入 `kyto/0.1/H00/T01` 的 [开工记录](../history/kyto/2026-11-13-h00-t01-start.md)（读法 R03，D1 的细化） |
| MD-15 | 2026-11-13 | ABSORBED | `kyto/0.1/H00/T01` | 已证实：收据的核对只检查事件的先后，不要求发送落在串口分块的边界；离线观察把落在分块中间的发送放在该分块之后处理，重算出的判定可能与运行时不同（模糊测试与手工构造的收据都证实；工具自己写出的收据发送总在分块边界上）。kyto#11 把它写为 `docs/bench/contract.md` 的当前偏离（kyto `tools/kyto-bench-core/src/observe.rs` 的 `observe`，`receipt.rs` 的 `check`） | 已处置：负责人 2026-11-13 选并入 D1，经 [计划变更](../history/kyto/2026-11-13-h00-t02-receipt-reading-plan-change.md) 写进 `kyto/0.1/H00/T02` 的交付物与 D1，收据格式版本仍为 1；规则的格式草案按级 3 先送 krepi 会话 |
| MD-16 | 2026-11-13 | ABSORBED | `kyto/0.1/H00/T01` 批 1 | kyto `docs/bench/contract.md` 的开放义务中有 3 处测试缺口，`kyto/0.1/H00/T01` 冻结的测试都不覆盖：PROV-R08 跨构建（构建后改动工作树再构建，读到 `tool.clean` 为 false）；POWER-R04 在标准错误输出上的说明（再次断电后是否确认）；POWER-R05、POWER-R06 的工具错误（读标准错误输出的消息与退出码 101） | 已处置：部分纳入 `kyto/0.1/H00/T02` 的 [开工记录](../history/kyto/2026-11-13-h00-t02-start.md)（读法 R12）：POWER-R04 在标准错误输出上的说明与 POWER-R05 的消息作为 D1 的细化；构建出的程序的退出码 101 与 PROV-R08 跨构建不纳入，留在 `contract.md` 的开放义务（负责人 2026-11-13 选定） |
