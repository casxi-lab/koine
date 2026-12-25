# kyto 0.2 阶段：当前状态

本页是 kyto 0.2 的指向页：kyto 自 `koine/0.3/C01/T02` 的切换 PR 起以 atlas 台账为准（[台账生效表](../../docs/governance/tracking.md#台账生效表)、[指向页](../../docs/governance/metadata.md#指向页)），下列各节的内容在台账，`ledger` 分支上有同格式的[渲染页](https://github.com/casxi-lab/koine/blob/ledger/snapshot/kyto-0.2/status.md)；“样件登记”一节是例外节，留在本页。

本项目的规则、计划与目标全集（指向页不复述）：[kyto 交付计划](../../plans/kyto.md)、[0.2 阶段计划](../../plans/kyto-0.2.md)（[推进队列](../../plans/kyto-0.2.md#推进队列)）、[目标全集](../../plans/kyto-target-scope.md)；0.1 的状态与发现见 [0.1 阶段状态](kyto-0.1.md)。

## 里程碑

本节的内容在 atlas 台账（[atlas](https://atlas.erthoaers.com/e/kyto@0.2)、[渲染页](https://github.com/casxi-lab/koine/blob/ledger/snapshot/kyto-0.2/status.md#里程碑)）。

## 任务

本节的内容在 atlas 台账（[atlas](https://atlas.erthoaers.com/tasks)、[渲染页](https://github.com/casxi-lab/koine/blob/ledger/snapshot/kyto-0.2/status.md#任务)）。

## 下一步

本节的内容在 atlas 台账（[atlas](https://atlas.erthoaers.com/e/kyto@0.2)；渲染页没有这一节，活动位见快照 [`tasks.tsv`](https://github.com/casxi-lab/koine/blob/ledger/snapshot/kyto-0.2/tasks.tsv) 的 `slot` 一列）。

## 样件登记

负责人授权的样件登记在此（[kyto 交付计划](../../plans/kyto.md#任务行与执行)“样件”）：每行只写样件（型号）、依据的 ADR 或负责人的采购授权、数量、状态（已授权未下单、已下单、已到货、已开箱）与记录链接；每次下单、到货与开箱各写一份 `progress/history/kyto/` 记录，到货日期与核对结果只写在记录里。“样件已在实验台上”指该样件有到货与开箱的记录链接（ADR-0031 决策 9）。实验台设备（如 `kyto/0.1/H00/T02` D2 的测量硬件）的下单、到货与开箱按同样的做法记录并登记在此，依据写负责人的采购授权，并注明用途为实验台。负责人自备的开发板同样登记，依据写负责人自备与所在的 ADR，注明用途为开发板，不需要按 TS-11 授权采购；CM5 与官方 CM5 IO Board 的开箱记录由负责人或负责人指定的人写（ADR-0039 决策 13）。下表的前 10 行照原顺序抄自 [0.1 阶段状态](kyto-0.1.md#样件登记)，那一页此后不改；新登记的样件接在后面。

| 样件（型号） | 依据 | 数量 | 状态 | 记录 |
| --- | --- | --- | --- | --- |
| Raspberry Pi Compute Module 5（CM5，8 GB 内存、32 GB 板载 eMMC、带无线）与官方 CM5 IO Board | 负责人自备，[ADR-0039](../../docs/decisions/0039-kyto-form-families-and-cm5-platform.md) 决策 4、13；用途：开发板 | 各 1 | 已开箱 | [到货记录](../history/kyto/2026-11-11-cm5-arrival.md)、[开箱记录](../history/kyto/2026-11-11-cm5-unboxing.md)（2026-11-11 告知） |
| Adafruit 5832（TI INA228 电流与电压测量板）与 Adafruit 4471（MCP2221A USB 转 I²C 桥），连接线 Adafruit 4399 | 负责人 2026-11-08 的采购授权（TS-11；ADR-0036 决策 7 转 `kyto/0.1/H00/T02` D2）；型号负责人 2026-11-13 选定，桥按 2026-11-14 告知的订单为 4471；用途：实验台 | 各 2（5832 与 4471 在用 1、备用 1） | 已开箱 | [开工记录](../history/kyto/2026-11-13-h00-t02-start.md)、[下单记录](../history/kyto/2026-11-14-h00-t02-meter-order.md)、[到货记录](../history/kyto/2026-11-18-h00-t02-meter-arrival.md)、[开箱记录](../history/kyto/2026-11-18-h00-t02-meter-unboxing.md) |
| Lattice LIFCL-40-EVN（CrossLink-NX FPGA 评估板） | 负责人自备（2026-11-14 决定，不按 TS-11 授权采购，不纳入任何任务）；用途：评估，尚未纳入任务 | 1 | 已下单 | [下单记录](../history/kyto/2026-11-14-lifcl-40-evn-order.md) |
| 东星强 DXQ667003-V0（6.67″ 20:9 柔性 AMOLED 裸面板，40 针 MIPI DSI） | 负责人 2026-12-15 的采购授权（TS-11，第 195 批题 3，[ADR-0099](../../docs/decisions/0099-kyto-landscape-screen-decision.md) 决策 3，`OD-M15`；含联系卖家/厂商核实规格书并下单）；用途：横握产品屏样件 | 2 块 | 已到货 | [批 5 决策记录](../history/kyto/2026-12-15-e00-t00-decision.md)、[下单记录](../history/kyto/2026-12-23-samples-order.md)、[到货记录](../history/kyto/2026-12-24-samples-arrival.md) |
| Raspberry Pi RP2040（QFN-56 微控制器，B2 步进）与 Snaptron F 系列标准 Peel-N-Place 金属穹顶片（30 颗/片） | 负责人 2026-12-15 的采购授权（TS-11，第 195 批题 3，[ADR-0100](../../docs/decisions/0100-kyto-landscape-keyboard-decision.md) 决策 4，`OD-M16`；含授权联系 Snaptron 厂商下单并索取单件规格书；定制面膜与试验板属 0.2 不在本授权内）；用途：横握键盘核心零件样件 | RP2040 5 颗装 1 包（5 颗）；Snaptron 金属穹顶 5 片（150 颗） | 已到货 | [批 3 决策记录](../history/kyto/2026-12-15-e00-t01-decision.md)、[下单记录](../history/kyto/2026-12-23-samples-order.md)、[到货记录](../history/kyto/2026-12-24-samples-arrival.md)、[小件到货记录](../history/kyto/2026-12-24-small-parts-arrival.md) |
| Raspberry Pi Pico 2 带排针版（`SC1632`，微控制器 `RP2350`） | 负责人 2026-12-22 的采购授权（TS-11，第 202 批题 2，[ADR-0107](../../docs/decisions/0107-kyto-bench-input-display-decision.md) 决策 8，`OD-M19`）；用途：实验台（输入注入器） | 2 块（1 用 1 备） | 已到货 | [批 3 决策记录](../history/kyto/2026-12-22-h01-t00-decision.md)、[下单记录](../history/kyto/2026-12-23-samples-order.md)、[到货记录](../history/kyto/2026-12-24-samples-arrival.md) |
| Magewell USB Capture HDMI Gen 2（`32060`） | 负责人 2026-12-22 的采购授权（TS-11，第 202 批题 2，[ADR-0107](../../docs/decisions/0107-kyto-bench-input-display-decision.md) 决策 8，`OD-M19`）；用途：实验台（显示采集） | 1 台 | 已授权未下单 | [批 3 决策记录](../history/kyto/2026-12-22-h01-t00-decision.md)、[下单记录](../history/kyto/2026-12-23-samples-order.md)、[更正](../history/kyto/2026-12-24-samples-arrival.md#更正采集器还没有下单) |
| 注入与采集的配件：micro-HDMI 转标准 HDMI 线、标准 HDMI 线、USB 3.0 Type-A 转 USB-C 转接头、Raspberry Pi Debug Probe（`SC0889`）、带 5 V 供电线的 3.3 V USB 转串口线、micro-USB 转 USB-A 数据线 | 负责人 2026-12-22 的采购授权（TS-11，第 202 批题 2，[ADR-0107](../../docs/decisions/0107-kyto-bench-input-display-decision.md) 决策 8，`OD-M19`）；用途：实验台 | 数据线 2 条，其余各 1 | 已到货 | [批 3 决策记录](../history/kyto/2026-12-22-h01-t00-decision.md)、[下单记录](../history/kyto/2026-12-23-samples-order.md)、[到货记录](../history/kyto/2026-12-24-samples-arrival.md)、[小件到货记录](../history/kyto/2026-12-24-small-parts-arrival.md) |
| 东星强 DXQ667003-V0（与横握同款，为翻盖另购） | 负责人 2026-12-23 的采购授权（TS-11，第 211 批题 1，[ADR-0111](../../docs/decisions/0111-kyto-clamshell-screen-decision.md) 决策 6，`OD-M25`；可与横握的 2 块一起下单）；用途：翻盖产品屏样件 | 2 块 | 已到货 | [批 3 决策记录](../history/kyto/2026-12-23-e00-t03-decision.md)、[下单记录](../history/kyto/2026-12-23-samples-order.md)、[到货记录](../history/kyto/2026-12-24-samples-arrival.md) |
| Snaptron F 系列标准 Peel-N-Place 金属穹顶片（`PNP-06` 或 `PNP-07`，30 颗/片，为翻盖另购） | 负责人 2026-12-23 的采购授权（TS-11，第 211 批题 2，[ADR-0114](../../docs/decisions/0114-kyto-clamshell-keyboard-decision.md) 决策 7，`OD-M26`；定制面膜与试验板不在本授权内）；用途：翻盖键盘核心零件样件 | 6 片（180 颗） | 已到货 | [批 3 决策记录](../history/kyto/2026-12-23-e00-t04-decision.md)、[下单记录](../history/kyto/2026-12-23-samples-order.md)、[到货记录](../history/kyto/2026-12-24-samples-arrival.md) |
| Raspberry Pi Compute Module 5（CM5，8 GB 内存、32 GB 板载 eMMC、带无线，与现有的一块同型号） | 负责人 2026-12-23 的采购授权（TS-11，第 215 批题 1，`OD-M31`）；用途：开发板 | 1 | 已授权未下单 | [实例化记录](../history/kyto/2026-12-23-0.2-instantiation.md) |
| Raspberry Pi 5（第二块） | 负责人 2026-12-23 的采购授权（TS-11，第 215 批题 1，`OD-M31`）；用途：实验台之外的参考环境与裸屏上电 | 1 | 已授权未下单 | [实例化记录](../history/kyto/2026-12-23-0.2-instantiation.md) |
| 第二个实验台实例的设备：两路 USB 继电器、可按序列号识别的 3.3 V 串口适配器、5 V 5 A USB-C 电源、可剪的 USB-C 线、3 针调试座与线、网线 | 负责人 2026-12-23 的采购授权（TS-11，第 215 批题 1，`OD-M31`）；用途：实验台；继电器的型号由会话给出之后才下单 | 1 套 | 已授权未下单 | [实例化记录](../history/kyto/2026-12-23-0.2-instantiation.md) |
| Rigol DHO814（四通道示波器） | 负责人 2026-12-23 的采购授权（TS-11，第 215 批题 1，`OD-M31`），型号第 219 批题 1（`OD-M40`），[ADR-0120](../../docs/decisions/0120-kyto-bench-instruments.md) 决策 1；用途：实验台 | 1 台 | 已授权未下单 | [批 2 决策记录](../history/kyto/2026-12-24-e00-t01-decision.md) |
| Kiprim DC310S（可编程直流电源），另配能走 10 A 以上的香蕉头线、保险丝座与保险丝、手动开关、10 mΩ 一档的分流电阻 | 负责人 2026-12-23 的采购授权（TS-11，第 215 批题 1，`OD-M31`），型号第 219 批题 1（`OD-M40`），[ADR-0120](../../docs/decisions/0120-kyto-bench-instruments.md) 决策 2；用途：实验台 | 电源 1 台，其余各 2 | 已授权未下单 | [批 2 决策记录](../history/kyto/2026-12-24-e00-t01-decision.md) |
| Pico TC-08（热电偶记录仪）加校准证书 CC001，Omega 5SRTC-TT-T-36-36（T 型细线，5 根一包） | 负责人 2026-12-23 的采购授权（TS-11，第 215 批题 1，`OD-M31`），型号第 219 批题 1（`OD-M40`），[ADR-0120](../../docs/decisions/0120-kyto-bench-instruments.md) 决策 3；用途：实验台 | 记录仪 1 台，细线 2 包 | 已授权未下单 | [批 2 决策记录](../history/kyto/2026-12-24-e00-t01-decision.md) |
| TI OPT101P（光电放大器），另配电阻、洞洞板与 BNC 座 | 负责人 2026-12-23 的采购授权（TS-11，第 215 批题 1，`OD-M31`），范围另见 `OD-M38`，型号第 219 批题 1（`OD-M40`），[ADR-0120](../../docs/decisions/0120-kyto-bench-instruments.md) 决策 4；用途：实验台 | 2 片 | 已授权未下单 | [批 2 决策记录](../history/kyto/2026-12-24-e00-t01-decision.md) |
| 推拉力计一组：Shimpo FG-3003、FGS-250W 手轮立架、Mitutoyo 543-792-12 位移表、Noga MG61003 表座 | 负责人 2026-12-23 的采购授权（TS-11，第 219 批题 2，`OD-M41`），[ADR-0120](../../docs/decisions/0120-kyto-bench-instruments.md) 决策 5；用途：实验台；键盘试片板下单那天一起买 | 各 1 | 已授权未下单 | [批 2 决策记录](../history/kyto/2026-12-24-e00-t01-decision.md) |
| 量具：iGaging 100-700-08 卡尺、35-040-025 千分尺、35-407 角度尺，Mitutoyo 167-101 基准棒，INSIZE 4602-20 塞尺，Tree MRB-2500 秤，Uline S-20879 带证书的 1 kg 砝码 | 负责人 2026-12-23 的采购授权（TS-11，第 218 批题 1，`OD-M37`），[ADR-0120](../../docs/decisions/0120-kyto-bench-instruments.md) 决策 6；用途：实验台 | 秤 2 台，其余各 1 | 已授权未下单 | [批 2 决策记录](../history/kyto/2026-12-24-e00-t01-decision.md) |
| Traceable 6418TR（温湿度计，带证书） | 负责人 2026-12-23 的采购授权（TS-11，第 218 批题 1，`OD-M37`），[ADR-0120](../../docs/decisions/0120-kyto-bench-instruments.md) 决策 7；用途：实验台 | 1 只 | 已授权未下单 | [批 2 决策记录](../history/kyto/2026-12-24-e00-t01-decision.md) |
| Siglent SDM3055（台式万用表，判定用） | 负责人 2026-12-23 的采购授权（TS-11，第 215 批题 1，`OD-M31`），型号第 221 批题 1（`OD-M44`），[ADR-0120](../../docs/decisions/0120-kyto-bench-instruments.md) 决策 8；用途：实验台 | 1 台 | 已授权未下单 | [批 2 决策记录](../history/kyto/2026-12-24-e00-t01-decision.md) |
| Rigol DM858（台式万用表，没有校准证书） | 负责人自备（第 220 批题 2），[ADR-0120](../../docs/decisions/0120-kyto-bench-instruments.md) 决策 8；用途：实验台 | 1 台 | 已到货 | [批 2 决策记录](../history/kyto/2026-12-24-e00-t01-decision.md) |

## 待负责人决定

本节的内容在 atlas 台账（[atlas](https://atlas.erthoaers.com/decisions)、[渲染页](https://github.com/casxi-lab/koine/blob/ledger/snapshot/kyto-0.2/status.md#待负责人决定)）。

### 已决定

本节的内容在 atlas 台账（[atlas](https://atlas.erthoaers.com/decisions)、[渲染页](https://github.com/casxi-lab/koine/blob/ledger/snapshot/kyto-0.2/status.md#已决定)）。

## 发现登记

本节的内容在 atlas 台账（[atlas](https://atlas.erthoaers.com/findings)、[渲染页](https://github.com/casxi-lab/koine/blob/ledger/snapshot/kyto-0.2/status.md#发现登记)）。

### 已处置

本节的内容在 atlas 台账（[atlas](https://atlas.erthoaers.com/findings)、[渲染页](https://github.com/casxi-lab/koine/blob/ledger/snapshot/kyto-0.2/status.md#已处置)）。
