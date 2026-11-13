---
kind: sample
date: 2026-11-11
sample: "CM5 与官方 CM5 IO Board"
event: unboxed
---

# CM5 与官方 CM5 IO Board 的开箱（2026-11-11 告知）

- 日期：2026-11-11（America/Los_Angeles），负责人告知的日期。
- 性质：[样件登记](../../projects/kyto-0.1.md#样件登记)的开箱记录（[kyto 交付计划](../../../plans/kyto.md#任务行与执行)“样件”），接 [到货记录](2026-11-11-cm5-arrival.md)。负责人自备的开发板，不是 kyto 的采购（[ADR-0039](../../../docs/decisions/0039-kyto-form-families-and-cm5-platform.md) 决策 4、13）。不开工任何任务，不上电，不授予任何 PASS。
- 依据：负责人 2026-11-11 的回答，原话在项目组工件目录 `kyto-long-term-2026-11-11/decisions.md`（不入库）：“CM5 已经开箱了”；经提问答数量“各 1 块”，核对项“型号标识, 数量, 外观, 随附资料”，照片“没拍”。
- 开箱者：负责人告知，开箱者没有另说明。

## 核对

| 样件 | 数量 | 型号标识 | 外观 | 随附资料 |
| --- | --- | --- | --- | --- |
| Raspberry Pi Compute Module 5（8 GB 内存、32 GB 板载 eMMC、带无线） | 1 | 已核对，与所述一致 | 已核对，无明显损伤 | 已核对 |
| 官方 Raspberry Pi CM5 IO Board | 1 | 已核对 | 已核对，无明显损伤 | 已核对 |

数量也已核对。核对结果都由负责人告知，具体的随附件清单没有逐项列出。没有照片。

## 之后

kyto 0.1 内两件只供两族的形态提案量尺寸、电源提案对照规格，不上电，不写 eMMC 或 EEPROM（ADR-0039 决策 5、13）。上电、测量与写入从 kyto 0.2 的「HIL 的 CM5 板型」起，写入须负责人逐次授权（ADR-0036 决策 4）。
