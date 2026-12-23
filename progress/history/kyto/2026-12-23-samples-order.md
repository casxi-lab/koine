---
kind: sample
date: 2026-12-23
sample: "DXQ667003-V0、RP2040 与 Snaptron F 系列穹顶片、Pico 2（SC1632）、Magewell 32060 与注入采集的配件"
event: ordered
---

# 两族屏与键盘样件、注入与采集设备的下单（2026-12-23 告知）

- 日期：2026-12-23（America/Los_Angeles），负责人告知已下单的日期；实际下单日期、供应商、成交价与预计到货时间，负责人没有说明。
- 性质：[样件登记](../../projects/kyto-0.1.md#样件登记)中原为“已授权未下单”的 7 行样件与实验台设备的下单记录（[kyto 交付计划](../../../plans/kyto.md#任务行与执行)“样件”）。下单由负责人完成。不开工任何任务，不授予任何 PASS，不计入任何任务的预算。
- 依据：负责人 2026-12-23 在选择题中答“已全部下单”（第 214 批题 4，回答文件 `kyto/0.1-line/owner-answers/owner-answers-kyto-214.json`，SHA-256 `cfae8af3e5fef99192d730485eb75f9117baa5363dbb81d23d936e73a1677711`，不入库）。题面逐项列出 DXQ667003-V0 屏 4 块、Snaptron 穹顶片 11 片、RP2040、Pico 2 两块、Magewell 采集器与配件，没有逐项写数量的照下表的授权数量读。

## 所下单的物品

| 物品（型号） | 用途 | 授权的数量 | 采购授权 |
| --- | --- | --- | --- |
| 东星强 DXQ667003-V0（6.67″ 20:9 柔性 AMOLED 裸面板） | 横握产品屏样件 | 2 块 | [ADR-0099](../../../docs/decisions/0099-kyto-landscape-screen-decision.md) 决策 3，`OD-M15` |
| 东星强 DXQ667003-V0（同款） | 翻盖产品屏样件 | 2 块 | [ADR-0111](../../../docs/decisions/0111-kyto-clamshell-screen-decision.md) 决策 6，`OD-M25` |
| Raspberry Pi RP2040（QFN-56，B2 步进） | 横握键盘核心零件样件 | 5 颗装 1 包 | [ADR-0100](../../../docs/decisions/0100-kyto-landscape-keyboard-decision.md) 决策 4，`OD-M16` |
| Snaptron F 系列标准 Peel-N-Place 金属穹顶片（30 颗/片） | 横握键盘核心零件样件 | 5 片（150 颗） | 同上一行 |
| Snaptron F 系列标准 Peel-N-Place 金属穹顶片（`PNP-06` 或 `PNP-07`，30 颗/片） | 翻盖键盘核心零件样件 | 6 片（180 颗） | [ADR-0114](../../../docs/decisions/0114-kyto-clamshell-keyboard-decision.md) 决策 7，`OD-M26` |
| Raspberry Pi Pico 2 带排针版（`SC1632`） | 实验台：输入注入器 | 2 块（1 用 1 备） | [ADR-0107](../../../docs/decisions/0107-kyto-bench-input-display-decision.md) 决策 8，`OD-M19` |
| Magewell USB Capture HDMI Gen 2（`32060`） | 实验台：显示采集 | 1 台 | 同上一行 |
| micro-HDMI 转标准 HDMI 线、标准 HDMI 线、USB 3.0 Type-A 转 USB-C 转接头、Raspberry Pi Debug Probe（`SC0889`）、带 5 V 供电线的 3.3 V USB 转串口线、micro-USB 转 USB-A 数据线 | 实验台：注入与采集的配件 | 数据线 2 条，其余各 1 | 同上一行 |

穹顶片的料号与力度、各种线与转接头的具体型号，负责人没有说明；数量也只告知已全部下单，没有逐项确认。都以到货与开箱记录的核对为准。电源样件没有授权采购（[ADR-0115](../../../docs/decisions/0115-kyto-power-decision.md) 决策 10），不在本记录内。

到货与开箱各另写一份记录。开箱由负责人或负责人指定的人执行，核对型号、数量、外观与随附资料，并照上表各 ADR 的开箱核对项；照片的文件名与 SHA-256 写进记录，照片放项目组工件目录。开箱不上电；产品屏与键盘样件的首次上电与功能检查属于「样件验收」（[kyto 目标全集](../../../plans/kyto-target-scope.md) 0.2）。
