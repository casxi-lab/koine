---
kind: proposal
status: open
task: kyto/0.1/E00/T02
batch: 1
criteria: [D1, D2, D3]
---

# kyto 电池、充电与电源管理：比较提案

- **性质**：`kyto/0.1/E00/T02` 批 1 的比较提案，覆盖判据 D1–D3，交负责人选型（D5）；D4 是本提案按级 1 审完并合入。一份提案覆盖横握手持直板与翻盖小本两族（ADR-0039 决策 11）。三个候选是三套电源方案：锂离子 1S 升压到 5 V、锂离子 2S 降压到 5 V 与磷酸铁锂，组成由负责人 2026-11-15 选定（第 40 批，`decisions:311`；读法 R01），各方案的器件按 R01 的筛选规则①–⑦选出（见[候选](#候选)）。本提案只比较，不采购，不发询价或索样请求（CP-4）；0.1 只对照规格，不上电，不测量（R14）；[推荐默认](#推荐默认)是起草建议，不是决定。候选的型号、价格与交期只写在本仓库（CP-4）。本提案不增加任何任务的交付物或判据（TS-01）。
- **判据与读法**：任务行 `plans/kyto-0.1.md:110`，共用判据 CP-1–CP-4（`plans/kyto-0.1.md:38–41`），[开工记录](../../progress/history/kyto/2026-11-15-e00-t02-start.md) 与它冻结的数据文件：读法 R01–R34（[e00-t02-readings.tsv](../../progress/data/kyto-0.1/e00-t02-readings.tsv)）、参数 P01–P32（[e00-t02-parameters.tsv](../../progress/data/kyto-0.1/e00-t02-parameters.tsv)）、平台、监管与记录出处（[e00-t02-sources.tsv](../../progress/data/kyto-0.1/e00-t02-sources.tsv)）。下文的“P12”“R01 ⑤”指这些数据文件中的条目；原理图的位号写作“电阻 R12”“开关 U6”，与读法编号区分。
- **基线**：casxi-build `main@128cadd`，本文 casxi-build 文件的行号都按这个提交；它与开工记录 PR 的合并提交 `7b8e2de` 相比，本文所引的文件中只有 `plans/krepi-target-scope.md` 改过（ADR-0049），所引的 :314、:426、:443、:532 四行未变。资料的查询日期除注明者外都是 2026-11-15（America/Los_Angeles）。
- **用途**：D5 负责人选型 ADR 的比较输入。各方案的结构配合项（P32）写成两族形态提案 `kyto/0.1/M00/T01`、`kyto/0.1/M00/T02` 可直接取作输入的表（R23）；各方案的 krepi 配合项（P23 的信号与驱动，P26 与 `krepi/0.1/F01/T05` D1 六项的对应）供 krepi 参考，提案合入后由会话告知 krepi 会话（R34）。
- **写法**：
  - 每格写出处 id（见[出处](#出处)）与页、节、表或图。PDF 写页脚印的页码，记作“p.n”；文本文件写行号，记作“`id:行`”；casxi-build 文件写 `路径:行`，路径相对仓库根。
  - “标称”只取制造商公开的资料（制造商）、Raspberry Pi 的官方资料（官方）或监管机构公开的法规文本（监管）。“参考”是 Raspberry Pi 内核树的源码，写 仓库@提交:路径:行，只作佐证，不计作标称值（R03）。“计算”是由标称值算出的值，写输入，不进标称列；只用于筛选的假设效率标“假设，只用于筛选”（R01 ⑤）。查不到写“未知”，不估计，不推断（R04）。同一份资料或两份资料对同一参数给出两个值时，两值都写并注位置，不择一。
  - 研究推算的量级（翻盖约 23–30 Wh、横握约 37 Wh 级，`docs/research/kyto-target/w-power-thermal.md:1396`）只作说明，不作容量目标（R05）；续航不写数值（R19）。

## 前提

[ADR-0039](../decisions/0039-kyto-form-families-and-cm5-platform.md) 中适用于本提案的负责人已定前提（CP-4、R27），只引决策号：

1. 决策 8 的 A04（电池的化学体系）。
2. 决策 8 的 A23（电池组的边界）。
3. 决策 1（两个形态族）。
4. 决策 3（CM5 加 kyto 自研载板）。
5. 决策 5 与 13（0.1 只对照规格，不上电）。
6. 决策 6（电源与时序属两族共用的核心块）。
7. 决策 7（嵌入式固件：电源控制用微控制器时由 ADR 引入）。
8. 决策 8 的 A07（“工具可拆的电池组”是否成立由电源选型 ADR 回答）。

候选与推荐默认都不与之相违：

- **A04**：三个方案的化学体系不同（两个锂离子、一个磷酸铁锂），化学体系由选型 ADR 定，本提案不预设。
- **A23**：三个方案的保护都在电池组一级（S1、S2 的 BQ28Z610-R1，S3 的 BQ76942），载板一级另有充电器的保护（各方案 P08）；运输负担三项各方案都写了（P30）。
- **决策 1**：每个方案两族各写一种示例构型，放法只写可放的区域，不定位置（P06）。
- **决策 3、5 与 13**：D1、D2 都按 CM5 写，只对照规格；样件不采购，不上电。
- **决策 6**：同一方案中两族共用充电器、PD 受电控制器与 5 V 转换器，电池组按族（P07）。
- **决策 7**：三个方案都不需要微控制器：PD 受电由无固件的 TPS25730D 完成，电池组保护由 BQ28Z610-R1 或 BQ76942 自主完成（参数用 BQSTUDIO 写入，BQ76942 写入 OTP，S2 P11、S3 P08），关机后撤 5 V 的锁存可用分立电路做（P18）；用微控制器的做法只作代价。
- **A07**：工具可拆的电池组与内置电池两种做法，每个方案都写了做法与代价（P31），结论由选型 ADR 写。A07 的“长期可得的器件”是方向，不是需求：S3 的电芯按 R01 ② 字面通过，停产的出处与风险见 S3 筛选 1.8 与 S3 P28，推荐默认因此不取 S3。

## 候选

三个方案的组成由负责人选定（第 40 批，`decisions:311`）：锂离子 1S、锂离子 2S 各 1，另 1 个磷酸铁锂（R01）。每个方案的器件按 R01 的筛选规则①–⑦选出，逐类的筛选记录写在各方案一节的开头；两族的电池组按族、串数与接口一致（R06，各方案的 P07）。

| 方案 | 器件（制造商与型号） | 取它的理由 | 代价 |
| --- | --- | --- | --- |
| S1 锂离子 1S，升压到 5 V | 电芯：Jauch Quartz LI INR21700JD-50E（横握示例 1S2P）、LI INR21700JD-40P（翻盖示例 1S2P）；保护、电量计：TI BQ28Z610-R1（电池组一级）；充电器：TI BQ25895；PD 受电：TI TPS25730D；5 V：TI TPS61288（同步升压，接在电池上） | 第 40 批定下的 1S 方案；电芯是所读资料中唯一同时公开规格书、按 R01 ⑤够电流、Digi-Key 有货的裸电芯（S1 筛选 1.1）；单节不需均衡，电池组侧一颗 BQ28Z610-R1 兼保护与电量计；TPS61288 按最小峰值限流 12 A 通过 R01 ⑤，该点的电感峰值电流至多约 9.75 A（筛选值，η = 0.90 为假设，S1 筛选 1.6），低于 12 A；TPS61089 按限流也通过，但数据手册写持续开关电流 7 A，低于该点 7.74 A 的电感电流（S1 筛选 1.6） | 电池电流最大：20.9 W、系统截止时 7.74 A（筛选值），25 W 时 ≥ 8.33 A（η = 1 的下界）（S1 P13）；升压只能接在电池上、绕过充电器的电源开关（6 A 持续不够），所以电池不在或电池组保护断开时插上充电器也没有 5 V（S1 P12）；TPS61288 没有 5.1 V 输出的效率曲线，也没有写持续开关电流的额定（S1 P12）；1S2P 要配对电芯；电芯标准交期 28 周，Digi-Key 写“Air shipments of this product are unavailable at this time”（S1 P28） |
| S2 锂离子 2S，降压到 5 V | 电芯：同 S1 的两颗（横握示例 2S1P 21700-50E，翻盖示例 2S1P 21700-40P）；保护、电量计与均衡：TI BQ28Z610-R1；充电器：TI BQ25798（2S，NVDC）；PD 受电：TI TPS25730D；5 V：TI LM61460（同步降压，接在充电器的 SYS 上） | 第 40 批定下的 2S 方案；同样两节电芯，电池电流约为 S1 的一半（20.9 W、系统截止时 3.87 A，筛选值，S2 P13）；BQ25798 有电源路径，电池耗尽或取下时系统仍可由输入供电（S2 P12）；所读降压中只有 LM61460 按数据手册最大值算出每节 3.0 V（6.0 V）时仍能稳在 5.1 V（S2 筛选 1.6）；BQ28Z610-R1 与 S1 同一颗，内含均衡 | 降压的低电量端余量小（6.0 V 时留给电感 DCR 与通路压降的约 94 mΩ，计算，S2 P12）；要均衡，均衡电流的数值未知；LM61460 在 LCSC 当日库存 0、TI 商店缺货（S2 P28）；电芯的交期与运输限制同 S1 |
| S3 磷酸铁锂 3S，降压到 5 V | 电芯：Power-Sonic PSL-FP-IFR26650EC（横握示例 3S1P）、PSL-FP-IFR18650EC（翻盖示例 3S2P）；保护：TI BQ76942（电池组一级）；电量计：TI BQ34Z100-R2；充电器：TI BQ25756（升降压控制器）；PD 受电：TI TPS25730D；5 V：TI LM61460（接在电池节点上） | 第 40 批定下的磷酸铁锂方案，串数按 R01 ⑥取 3S：1S、2S 的电压窗口有低于 5.1 V 的一段，3S 是能全程降压的最小串数（S3 筛选 1.0）；充电器、电量计与保护都在数据手册中点名 LiFePO4（④）；电池电流最小（20.9 W、系统截止时 3.10 A，筛选值，S3 P13）；制造商公开 UN 38.3 试验概要并列出这两个型号（S3 P30） | 同为约 30 Wh 级时电芯重量约为 S2 的 1.7 倍（翻盖示例 240 g 对 140 g，计算）；电芯直径 26.2 mm（横握示例）；BQ25756 没有电源路径，电池取下或保护断开时 5 V 能否维持：未知；每节过充窗口窄（充电截止 3.65 V，绝对最大 3.7 V）；BQ76942 默认只使能 SCD 与 COV，COV 默认约 4.35 V，要在 OTP 中改写并使能其余保护，OTP 写入要 BQSTUDIO 与 BAT 脚 10–12 V；电芯的制造商产品页 404，经销商 TRC 写已停产，JEM 两地库存 0（S3 P28） |

### 一览

| 项 | S1 | S2 | S3 |
| --- | --- | --- | --- |
| 化学体系与串数 | 锂离子，1S | 锂离子，2S | 磷酸铁锂，3S |
| 电池电压窗口（计算） | 3.0–4.2 V | 6.0–8.4 V | 7.5–10.95 V |
| 横握示例（只计电芯，计算） | 1S2P 21700-50E：37.0 Wh，148 g | 2S1P 21700-50E：37.0 Wh，148 g | 3S1P 26650EC：32.6 Wh，255 g |
| 翻盖示例（只计电芯，计算） | 1S2P 21700-40P：29.6 Wh，140 g | 2S1P 21700-40P：29.6 Wh，140 g | 3S2P 18650EC：28.8 Wh，240 g |
| 电池电流，20.9 W、系统截止（筛选值，η = 0.90 为假设，只用于筛选） | 7.74 A | 3.87 A | 3.10 A |
| 电池电流，25 W、系统截止（η = 1 的下界，只作对照；η 未知） | ≥ 8.33 A | ≥ 4.16 A | ≥ 3.33 A |
| 5 V 转换与所在位置 | 升压 TPS61288，接在电池上 | 降压 LM61460，接在 BQ25798 的 SYS 上 | 降压 LM61460，接在电池节点上 |
| 电池取下或保护断开时插上充电器 | 没有 5 V | 有 5 V（NVDC） | 未知（BQ25756 没有电源路径） |
| 保护所在一级 | 电池组（BQ28Z610-R1） | 电池组（BQ28Z610-R1，含均衡） | 电池组（BQ76942） |
| 电量计 | BQ28Z610-R1，电池组侧 | BQ28Z610-R1，电池组侧 | BQ34Z100-R2，电池组侧或载板侧 |
| PD 受电 | TPS25730D，无固件 | 同左 | 同左 |
| 只有 5 V 来源时能否充电 | 能 | 能（升降压） | 能（升降压） |
| 需要微控制器 | 否 | 否 | 否 |
| 电芯的供货（查询日） | Digi-Key 有货，标准交期 28 周，不空运 | 同左 | JEM 两地 0（backorder），TRC 写停产 |
| UN 38.3 试验概要 | 未知（规格书与制造商网站未见） | 同左 | 制造商公开，列出两个型号 |

各格的出处与页码见各方案一节对应的参数（P04、P06、P13、P12、P19、P08、P11、P10、P28、P30）；“计算”的输入写在那里。

## 平台一侧

本节是三个方案共用的 CM5 一侧事实，取 e00-t02-sources.tsv 所列的官方资料；页面只按 Pi 5 写的，不推作 CM5 的事实（`rpi-docs` 一行）。

### 5 V 输入与上电（P14）

| 项 | 值 | 出处 |
| --- | --- | --- |
| 输入 | 只有一路 5 V 输入，支持 USB PD 至 5 V、5 A；须为稳压的 5 V | `cm5-ds` §1.3 p.5、§3 p.15；`cm5-brief` p.3 Input power |
| 引脚与范围 | 脚 77、79、81、83、85、87，4.75–5.25 V | `cm5-ds` 表 4 p.19 |
| 上电条件 | 5 V 之前任何引脚不得带电；5 V 单调升到 4.75 V 以上并保持；5 V 高于 4.75 V 且 `PMIC_EN` 升起后开始上电，先 3.3 V，至少 1 ms 后 1.8 V | `cm5-ds` §3.1 p.15 |
| 断电 | 先关操作系统；之后撤去 5 V，或把 `PMIC_EN` 拉低进入最低功耗，资料写作二选一，没有写两者都做时的先后 | `cm5-ds` §3.2 p.15 |
| 反向电压 | 断电或关机时任何引脚不得有外部电压，否则 “CM5 might not power up again” | `cm5-ds` §4.2.1 p.23 |
| 供电预算 | 电源设计按 5 V、至 2.5 A；若有困难可降 CPU 频率以降低峰值功耗 | `cm5-ds` 附录 B.3 p.35；`cm5-tr` p.6 Power budget |
| 与耗电的区别 | 2.5 A 是电源设计的预算，5 V、5 A 是可请求的 PD 能力，都不是整机耗电；数据手册的耗电只给典型值，“Actual figures greatly depend on the end application” | `cm5-ds` §3.3 p.15、§4.3.3 p.26 |
| 对外部电源的要求 | “Any external power supply used with Raspberry Pi Compute Module 5 shall … be a limited power source or PS2 power source per IEC 62368-1”；Pi 5 的说明另有 “5V DC and a minimum of 3A” 一句，CM5 的没有 | `cm5-brief` p.5；`cm5io-brief` 警告第 1 条；`pi5-elabel` p.1 |
| 计算 | 预算 5 V × 2.5 A = 12.5 W；PD 上限 5 V × 5 A = 25 W | — |

### 电源按钮、使能与关机信号（P18、P22）

| 信号 | 引脚与电平 | 功能 | 出处 |
| --- | --- | --- | --- |
| `PWR_Button` | 脚 92，内部 10 kΩ 上拉到 5 V | 短拉开机或关机；拉低超过 5 s 强制关机（迁移说明写 7 s，两值并列）；运行中经 BCM2712 的 GPIO20（低有效）作 `KEY_POWER` 事件交给操作系统；`nRPIBOOT` 也在 GPIO20 上；运行中短拉时固件是否另有动作：未核对（`docs/architecture/hardware-platform.md:40`） | `cm5-ds` 表 3 p.14、表 4 p.19；`cm5-tr` p.4；`linux-cm5` `bcm2712-rpi-cm5.dtsi:385–398`（参考）；`docs/architecture/hardware-platform.md:30` |
| `PMIC_Enable`（`PMIC_EN`） | 脚 99，内部 100 kΩ 上拉到 5 V | 拉低使 CM5 进入最低功耗的关断；建议只在操作系统关机后拉低；绕过操作系统，作硬关机时“(but unsafe)”；外部复位要用它（`docs/architecture/hardware-platform.md:30`） | `cm5-ds` 表 3 p.14、表 4 p.20；`cm5-tr` p.4–5 |
| `LED_nPWR` | 脚 95，3.3 V，低有效，须缓冲 | “When the board is powered but shut down, the LED lights up.” | `cm5-ds` §2.10 p.13、表 4 |
| `VBUS_EN` | 脚 111，3.3 V，高有效，由 RP1 的 GPIO42 驱动 | 控制外部开关给两个 USB 3.0 口供电；CM5 关机时变低 | `cm5-ds` §2.4.1 p.8、表 4 p.20；`cm5io-ds` §3.5 p.6；`linux-cm5` `bcm2712-rpi-cm5.dtsi:678`、`:691–694`（参考） |
| `CC1`、`CC2` | 脚 94、96 | 接 USB-C 座时由模块上的 PMIC 协商 5 V、5 A | `cm5-ds` §2.12.1 p.13、表 4 p.20 |
| `VBAT` | 脚 76，2.5–3.5 V，典型 3 V | RTC 的后备电源，板子断电时仍保持时间 | `cm5-ds` 表 3 p.14、表 4 p.19 |

软件停机后的状态：`POWER_OFF_ON_HALT` 在 CM5 上默认为 `1`，停机时 PMIC 进入 `STANDBY`，所有输出关闭，按电源按钮即启动；`WAKE_ON_GPIO` 对 CM5 不相关（`rpi-docs` 的 `eeprom-bootloader.adoc:49–69`）。软件关机后 5 V 仍在（同处；`cm5-ds` §2.11 p.13 的风扇一句）。

### 三种状态的电流（P24）

| 状态 | 条件 | 典型电流 | 出处 |
| --- | --- | --- | --- |
| 关断 | `PMIC_ENABLE` < 0.4 V（`Ishutdown`） | 1.3 mA | `cm5-ds` §3.3 p.15、表 9 p.26 |
| 软件关机 | `PMIC_ENABLE` > 2 V，软件已关机（`Ishutdown`） | 3 mA | 同上 |
| RTC 保持 | `IVBAT`，Vin = 0 V | 6 µA（由 `VBAT` 供） | `cm5-ds` 表 9 p.27 |
| RTC（主电源在） | `IVBAT`，Vin = 5 V | 1.7 µA（由 `VBAT` 供） | 同上 |
| 对照：空闲、工作 | `Iidle`、`Iload` | 400 mA、900 mA | `cm5-ds` §3.3 p.15、表 9 |

都是典型值；软件关机的 3 mA 对应哪一种 `POWER_OFF_ON_HALT` 设定，资料未写：未知（R16）。计算（5 V 标称）：关断 6.5 mW，软件关机 15 mW；RTC 保持 18 µW（`VBAT` 3 V）。

### 对外 USB 的电流与 `PSU_MAX_CURRENT`（P16、P17）

- **下游额度的三种官方写法**（R10，并列不择一）：迁移说明写固件监测 USB 限流，“effectively means that usb_max_current_enable is always 1 on CM5; the IO board design should take the total USB current required into consideration”（`cm5-tr` p.6）；Compute Module 文档写 CM5IO 接 5 V、3 A 电源时外设限 600 mA（`rpi-docs` 的 `compute-module/introduction.adoc:237`）；CM5IO 数据手册写两个 USB 3.0 口经内部限流开关合计约 1.2 A（`cm5io-ds` §2.3 p.5、§3.4 p.6）。
- **CM5IO 的做法（参考）**：USB 3.0 口的 VBUS 经限流开关 U6（AP22653W6），EN 接 `VBUS_EN`，限流电阻 R12 为 15 kΩ（`cm5io-kicad` 的 `CM5_HighSpeed.kicad_sch`）；制造商数据在 RLIM = 15 kΩ 时限流典型 1.735 A（`ap22653` p.5），与数据手册的约 1.2 A 并列（R09）。
- **CC 与 `PSU_MAX_CURRENT`**：CM5IO 的 USB-C 座 J11 把 CC1、CC2 直接接到 CM5 脚 94、96，板上没有 PD 控制器（`cm5io-kicad`）。CC 不接时 `PSU_MAX_CURRENT` 的官方写法并列（R10）：EEPROM 文档标 “Raspberry Pi 5 only”，写它让固件跳过 PD 协商（`rpi-docs` 的 `eeprom-bootloader.adoc:628–630`）；CM5IO 数据手册写加 `PSU_MAX_CURRENT=5000` 可关掉电源不足 5 A 的警告（`cm5io-ds` §2.1 p.5）；`/chosen/power` 的 `max_current` 写台式电源要定义它（`rpi-docs` 的 `configuration/reference.adoc:1066`，该节同样标 “Raspberry Pi 5 only”）。须不须写由选型 ADR 与 kyto 目标全集 0.2 的 W16 定；写 EEPROM 须负责人授权，本任务不写。
- **重新协商**：Raspberry Pi 文档的通用说明写多口 PD 电源插入另一设备会引起重新协商，“If the Raspberry Pi is powered, this happens seamlessly. If the Raspberry Pi is powered down, this renegotiation can cause the Raspberry Pi to boot.”，不限型号（`rpi-docs` 的 `raspberry-pi/power-supplies.adoc:13–15`）；CM5 的资料没有专门的写法。


## S1：锂离子 1S，升压到 5 V

### S1 的筛选

升压的接法有两种，下文简称：**接法 A**，升压直接接在电池上，放电不经充电器的电源开关；**接法 B**，升压接在充电器的系统输出（SYS）上，放电经充电器内部的电源开关（BATFET）。

R01 ⑥（S3 的串数）、⑦（S2 的电芯）不适用于 S1，下表不再逐行写；④ 只对充电器与电量计适用，其余类别写“不适用”。② 的依据：TI 器件取 TI 产品页各订购型号的 `marketingStatusDescription` 与数据手册订购附录的 Status；Jauch 器件取制造商列表页与规格书（未见停产或不推荐新设计的标注）。③ 的订购型号：TI 器件按数据手册订购附录核对（附录中列为 Active）；Jauch 电芯按 Digi-Key 页 “Part Number Alias” 中的 Jauch 料号（252240、252386、251001，`dk-50e`、`dk-40p`、`dk-30p` p.4）与规格书的 Jauch Part Number（规格书 p.1）对应。

#### S1 筛选 1.1：电芯

| 型号（形态） | ① 资料 | ② 生命周期 | ③ 渠道 | ⑤ 电流余量（计算，7.74 A） | 结论 |
| --- | --- | --- | --- | --- | --- |
| Jauch LI INR21700JD-50E（圆柱裸电芯，Jauch 料号 252240） | 通过：Jauch 网站公开的一页规格（日期 16.08.2024）`jauch-50e` | 通过：列表页列出，未标停产 `jauch-liion-list` | 通过：Digi-Key 产品页 `dk-50e`，In-Stock: 1,252，Part Status: Active（负责人 2026-11-15 在浏览器中存；本机的访问被站点拦截，第 43 批，`decisions-43`） | 通过：1S1P 时电芯持续放电 3C（规格 p.1，计算 3 × 5.0 Ah = 15 A；列表页 15 A，两处一致）≥ 7.74 A；裸电芯，保护在电池组或载板一级（S1 筛选 1.2） | **选定**（横握示例） |
| Jauch LI INR21700JD-40P（圆柱裸电芯，料号 252386） | 通过：一页规格（16.08.2024）`jauch-40p` | 通过 `jauch-liion-list` | 通过：Digi-Key 产品页 `dk-40p`，In-Stock: 1,834，Part Status: Active（负责人 2026-11-15 在浏览器中存；本机的访问被站点拦截，第 43 批，`decisions-43`） | 通过：最大持续 45 A（“80°C temperature cut”），标准放电 20 A（规格 p.1，两值并列）≥ 7.74 A | **选定**（翻盖示例） |
| Jauch LI INR18650JD-30P（圆柱裸电芯，料号 251001） | 通过：一页规格（20.10.2026）`jauch-30p` | 通过 `jauch-liion-list` | 通过：Digi-Key 产品页 `dk-30p`，In-Stock: 1,120，Part Status: Active（负责人 2026-11-15 在浏览器中存；本机的访问被站点拦截，第 43 批，`decisions-43`） | 通过：最大放电 20 A（规格 p.1，“80°C temperature cut”）；列表页写 30 A（两值并列，取低者也 ≥ 7.74 A） | 通过，未取（备选，不作示例，S1 P06） |
| Jauch LI21700JD-50E 1s1p（单节电池组，带 PCM，料号 253338） | 通过 `jauch-50e-pack` | 通过 `jauch-liion-list` | 未查（⑤ 已不通过） | 电池电压：过放检测 2.8 V ± 0.05 V，低于 3.0 V，取 3.0 V。**一块**：7.74 A 超过最大持续放电 6000 mA 与 PCM 放电过流下限 6 A（p.1），不通过。**两块并接**：保护一项每块 3.87 A（计算，7.74 ÷ 2）≤ 6 A，通过；电芯一项按字面并联数为 1，7.74 A > 6 A，不通过（按块分摊的另一读法：3.87 A ≤ 6 A）；第二保护为 7 A 快熔保险丝（p.1） | 不通过（⑤ 按字面） |
| Jauch LP906090JH（软包单节电池组，带 PCM，料号 246525） | 通过：Rev. 1.1，08/2024 `jauch-lp906090` | 通过（列表页列出）`jauch-lipo-list` | 未查（⑤ 已不通过） | 电池电压：过放检测 3.00 V ± 0.05 V，取 3.0 V。最大放电 1.0C（计算：1.0 × 6.0 Ah = 6.0 A，按最小容量），PCM 放电过流 7.0–15.0 A（p.1）。一块：7.74 A > 6.0 A 且 > 7.0 A，不通过。两块：保护 3.87 A ≤ 7.0 A 通过；电芯按字面 7.74 A > 6.0 A 不通过（按块分摊：3.87 A ≤ 6.0 A） | 不通过（⑤ 按字面） |
| Jauch LP735977JH（软包单节电池组，带 PCM，料号 246524） | 通过 `jauch-lp735977` | 通过 `jauch-lipo-list` | 未查（⑤ 已不通过） | 过放检测 3.00 V ± 0.05 V，取 3.0 V；最大放电 1.0C（计算 4.8 A），过流检测 4.0–10.0 A（p.1）。一块不通过；两块：保护 3.87 A ≤ 4.0 A 通过（余量 0.13 A，计算）；电芯按字面不通过（按块分摊：3.87 A ≤ 4.8 A）。充电温度 +10–+45 °C（p.1，只写不淘汰） | 不通过（⑤ 按字面） |
| Molicel INR-21700-P45B | **不通过**：规格书须填联系表单（`molicel-p45b` 页面） | — | — | — | 不作候选（①） |
| Panasonic NCR18650B | **不通过**：制造商网站未见规格书，只见第三方副本（不作出处） | — | — | — | 不作候选（①） |

#### S1 筛选 1.2：保护（所在一级与器件）

| 型号 | ① | ② | ③ | ⑤（电池组保护的过流检测下限 ≥ 7.74 A） | 结论 |
| --- | --- | --- | --- | --- | --- |
| TI BQ28Z610-R1（电池组一级，电量计兼保护，1–2 串；外接高侧 N 沟道 MOSFET 与检流电阻） | 通过：SLUSE07B `bq28z610` | 通过：BQ28Z610DRZR-R1 为 ACTIVE `tipage-bq28z610`；附录 Active | 通过：LCSC C2876556，库存 214 `lcsc-C2876556` | 通过（按标称设定值）：硬件 OCD 阈值可设范围 −16.6 至 −100 mV（`PROTECTION_CONTROL[RSNS] = 1`）或 −8.3 至 −50 mV（`RSNS = 0`），步进 5.56 / 2.78 mV（§7.23 p.10）；计算：检流电阻 1 mΩ 时可设下限 16.6 A 或 8.3 A，都 ≥ 7.74 A。阈值精度：该表没有写，未知。过放（CUV）默认 2500 mV（`bq28z610-trm` p.104），可改写；本方案按 ⑤ 取 3.0 V | **选定**（与电量计同一颗） |
| TI BQ2970x（单节保护，外接两颗 MOSFET，按 MOSFET 两端电压判过流）＋ TI CSD83325L（12 V 共漏双 N 沟道） | 通过：BQ2970 SLUSBU9I `bq2970`；CSD83325L SLPS494C `csd83325l` | 通过：BQ29700–BQ29707、BQ29740 在产品页为 ACTIVE `tipage-bq2970`；附录另列 BQ29728、BQ29732 等为 Active（产品页未列这些订购型号）；CSD83325L 附录 Active | BQ29700DSER：LCSC C183096，库存 3235 `lcsc-C183096`；其他变体与 CSD83325L：未查 | **未能判定**：下限 = (V_OCD − 15 mV) ÷ R_S1S2(on),max（15 mV 为 −40–85 °C 的 V_OCD 公差，§6.6 p.6；OCD 阈值见器件对照表 p.3）。CSD83325L 的 R_S1S2(on) 最大值只给 VGS = 2.5 V 时 23.0 mΩ、3.8 V 时 13.0 mΩ、4.5 V 时 11.9 mΩ（§4.1 p.3）；BQ2970 的 DOUT 高电平只给 BAT = 3.8 V 时 3.4 V（最小）（p.5），电池 3.0 V 时的栅压与该栅压下的最大导通电阻都没有写。计算：BQ29700（OCD 0.100 V）在 2.5 V、3.8 V 两点为 3.70 A、6.54 A，都不通过；BQ29732（OCD 0.190 V）为 7.61 A（不通过）与 13.46 A（通过），落在两点之间，不推断 | 不取：⑤ 未能判定，BQ29700 两点都不通过 |
| Jauch 电池组自带 PCM（LI21700JD-50E 1s1p、LP906090JH、LP735977JH） | 通过 | 通过 | 未查（同所在电池组） | 见 S1 筛选 1.1 | 不取（随电池组，⑤ 按字面不通过） |

#### S1 筛选 1.3：充电器

| 型号 | ① | ② | ③ | ④ 化学体系 | ⑤（所经充电器电源开关的持续额定） | 结论 |
| --- | --- | --- | --- | --- | --- | --- |
| TI BQ25895 | 通过：SLUSC88C，修订 2022-10 `bq25895` | 通过：BQ25895RTWR ACTIVE `tipage-bq25895`；附录 Active（p.57） | 通过：LCSC C80200，库存 4175 `lcsc-C80200`；TI 商店有货 | 通过：“single cell Li-Ion and Li-polymer”（p.1、p.14） | 升压接在 SYS 上（接法 B）：经内部 MOSFET 的放电 “Up to 6 (continuos)” A、“9 (peak)” A（1 s）（§7.3 p.6），7.74 A > 6 A，**不通过**。升压直接接在电池上（接法 A）：放电电流不经充电器的电源开关，此项不适用，**通过** | **选定**（接法 A） |
| TI BQ25798 | 通过：SLUSDV2C，修订 2026-06 `bq25798` | 通过：BQ25798RQMR ACTIVE `tipage-bq25798` | 通过：LCSC C2876593，库存 7866 `lcsc-C2876593` | 通过：“1-4 cell Li-ion batteries and Li-polymer batteries”（p.1） | 接法 B：“RMS discharge current (continuously) 6 A”（p.7），不通过；接法 A：通过 | 通过，未取（理由见 S1 筛选 1.7） |
| TI BQ25792 | **不通过**：TI 产品页与 `ti.com/lit/ds/symlink/bq25792.pdf` 再试一次仍为 HTTP 404（2026-11-15），未能取得 | — | LCSC C2862876 有页面（库存 6012），但 ① 不过 | — | — | 不作候选（①） |

#### S1 筛选 1.4：USB PD 受电控制器

| 型号 | ① | ② | ③ | 做法 | 结论 |
| --- | --- | --- | --- | --- | --- |
| TI TPS25730（D 型 TPS25730DREFR，内置 PPHV 开关；S 型 TPS25730SRSMR，外接 FET） | 通过：SLVSGP9，2023-10 `tps25730` | 通过：两个订购型号都为 ACTIVE `tipage-tps25730` | 通过：LCSC C22438973（DREFR，库存 1018）、C22390380（SRSMR，库存 42）`lcsc-C22438973`、`lcsc-C22390380` | 无固件：引脚电阻配置最低、最高电压与电流（表 8-3 至 8-6，p.35–37），“PD3.1 compatible for sink only applications”（p.1） | **选定**（D 型） |
| TI TPS25750 | 通过 `tps25750` | **不通过**：两个订购型号在 TI 产品页都标 “NOT RECOMMENDED FOR NEW DESIGNS” `tipage-tps25750` | LCSC C2868209 有页面（库存 369），但 ② 不过 | 无固件，但启动时从外部 EEPROM 读配置 | 不作候选（②） |
| onsemi FUSB302B | 通过：Rev. 5，August 2021 `fusb302b` | 通过：FUSB302BMPX 等为 Active，FUSB302BVMPX 为 “Last Shipments”（变体分写）`onsemi-fusb302b-page` | 未查 | 只有 PD 物理层，策略由主机或微控制器固件实现 | 未取：须引入微控制器与固件（ADR-0039 决策 7、DB71 的代价），且 ③ 未查 |
| ST STUSB4500 | **不通过**：st.com 的数据手册直链再试一次仍超时，未能取得 | — | — | — | 不作候选（①） |

#### S1 筛选 1.5：电量计

| 型号 | ① | ② | ③ | ④ | 结论 |
| --- | --- | --- | --- | --- | --- |
| TI BQ28Z610-R1（电池组侧） | 通过 | 通过 | 通过 | 通过：“1- to 2-series cell Li-ion and Li-polymer battery packs”（p.1） | **选定**（兼保护） |
| TI BQ27Z561-R2（电池组侧，1 串含并联） | 通过：SLUSE22C，修订 2025-09 `bq27z561` | 通过：BQ27Z561YPHR-R2 ACTIVE `tipage-bq27z561` | 通过：LCSC C3682313，库存 2973 `lcsc-C3682313` | 通过：“for Li-ion and Li-polymer battery packs. The 1-series cell capability includes parallel cells”（p.1） | 通过，未取：只作电量计，保护要另配，而另配的 BQ2970x 在 1.2 未能判定 |
| TI BQ27441-G1（系统侧） | 通过：SLUSBH1C `bq27441` | 通过：G1A、G1B 各订购型号为 ACTIVE `tipage-bq27441` | 通过（库存 0，照写，作代价）：LCSC C473397（BQ27441DRZR-G1A）库存 0 `lcsc-C473397`；TI 商店 G1A 无货、G1B 有货 | 通过：“Single Series Cell Li-Ion Battery Fuel Gauge”（p.1）；G1A “4.2 V maximum charge”、表中化学写 LiCoO2（p.3） | 通过，未取：库仑计输入 “BAT ± 25 mV”（§8.10 p.7），按预校准的 10 mΩ 检流电阻（p.4）计算只能测 ±2.5 A，低于 7.74 A |
| ADI MAX17048、MAX17055 | **不通过**：analog.com 数据手册直链再试一次仍超时，未能取得 | — | — | — | 不作候选（①） |

#### S1 筛选 1.6：5 V 转换器（升压）

⑤ 的算式（计算，标“计算”）：峰值限流的升压 $I_\text{out} = (I_\text{LIM,min} - I_\text{PP}/2) \eta V_\text{in}/V_\text{out}$ ， $I_\text{PP} = 1 / \big(L (1/(V_\text{out}-V_\text{in}) + 1/V_\text{in}) f_\text{SW}\big)$（`tps61288` 式 2–4，p.14–15）；谷值限流的升压 $I_\text{OUT(CL)} = (1-D)(I_\text{LIM} + \Delta I_\text{L(P-P)}/2)$ ， $D = 1 - \eta V_\text{in}/V_\text{out}$ ， $\Delta I = V_\text{in} D/(L f_\text{SW})$（`tps61022` 式 1–3，p.10）。输入： $V_\text{in}$ = 3.0 V， $V_\text{out}$ = 5.1 V，η = 0.90（假设，只用于筛选）。

| 型号 | ① | ② | ③ | ⑤（输出 ≥ 4.1 A） | 结论 |
| --- | --- | --- | --- | --- | --- |
| TI TPS61288（RQQR，HotRod；LRQQR，HotRod Lite，“recommended with thermal improvement”，p.1） | 通过：SLVSFP3C，修订 2022-03 `tps61288` | 通过：两个订购型号 ACTIVE `tipage-tps61288` | 通过：LCSC C5219223（库存 7219）、C7498841（库存 7816） | 通过： $I_\text{LIM}$ 最小 12 A，条件为 VIN = 7.2 V、VOUT = 16 V、L = 2.2 µH、−20 °C ≤ TJ ≤ 125 °C（§7.5 p.6）； $f_\text{SW}$ 最小 440 kHz，条件为 VIN = 7.2 V、VOUT = 16 V 或 VIN = 3.6 V、VOUT = 13 V（p.6）；电感两值并列：推荐工作条件的有效电感 0.8–5.6 µH（§7.3 p.5）与设计一节的 1.0–4.7 µH（§9.2.2.2 p.14）。按数据手册建议取 −30% 电感公差：1.0 µH 时 $I_\text{PP}$ 4.01 A、 $I_\text{out}$ 5.29 A（0.7 µH 低于有效电感下限 0.8 µH，作保守的下界）；0.8 µH 时 5.42 A；4.7 µH 时 0.85 A、6.13 A（计算）；该点的电感峰值电流 $I_\text{DC} + I_\text{PP}/2$ ，其中 $I_\text{DC}$ = 7.74 A（η = 0.90，假设，只用于筛选），0.8 µH 与 0.7 µH 时为 9.50–9.75 A（计算），低于最小限流 12 A；不扣纹波的上界 6.35 A。VIN 3.0 V、VOUT 5.1 V 与 TJ < −20 °C 下的最小限流与开关频率，数据手册未给，未知；上列输出是按其他条件下的最小值算出的，作为代价写明。效率：Figure 7-5 只有 VOUT = 5.5 V（VIN = 2.3、3.6、4.2 V，电源 VIN 与 3.3 V 信号 VIN 分开供电，p.8），没有 5.1 V 的曲线，按 ⑤ 取 0.90 | **选定** |
| TI TPS61089 | 通过：SLVSD38C `tps61089` | 通过：ACTIVE `tipage-tps61089` | 未查 | 同一文档两值：按最小峰值限流 9.0 A（RILIM = 100 kΩ，p.6）计算 4.77 A（不扣纹波），扣纹波后约 4.4–4.5 A（2.2 µH、500 kHz 或 1.0 µH、1 MHz，计算），按限流一项通过；首页 “7-A continuous switch current”（p.1）对应 3.71 A（计算），而该点电感直流电流为 7.74 A（计算，式 $I_\text{DC} = V_\text{out}I_\text{out}/(V_\text{in}\eta)$），超过 7 A | 未取：持续开关电流额定低于该点的电感电流（两值并列，不择一） |
| TI TPS61022 | 通过：SLVSDX7D `tps61022` | 通过：ACTIVE `tipage-tps61022` | 未查 | **不通过**：谷值限流最小 6.5 A（p.5）；不计纹波 3.44 A；按典型电感 1.0 µH（§6.3 p.4）、典型 $f_\text{SW}$ 1.0 MHz（p.5）为 3.82 A（计算），< 4.1 A；只有有效电感 ≤ 0.57 µH 时才 ≥ 4.1 A（计算），而 $f_\text{SW}$ 只给典型值、没有最小值，不能按最小值算 | 不通过（⑤） |
| TI TPS61088 | **不通过**：TI 产品页与数据手册直链再试一次仍为 HTTP 404，未能取得 | — | LCSC C87357 有页面（库存 2263），但 ① 不过 | — | 不作候选（①） |

#### S1 筛选 1.7：选定的一套与未取的型号

**选定：**

| 类别 | 型号 | 所在一级 | 理由 |
| --- | --- | --- | --- |
| 电芯 | Jauch LI INR21700JD-50E（横握示例）、LI INR21700JD-40P（翻盖示例） | — | 所读资料中同时公开规格书、按 R01 ⑤够电流、经销商有货的裸电芯（S1 筛选 1.1）；同一系列，充电电压与保护建议相同；50E 容量大，40P 持续放电额定大（S1 P05） |
| 保护 | TI BQ28Z610-R1，外接高侧 N 沟道 MOSFET 两颗与检流电阻（型号未选，未知） | 电池组 | 唯一按 ⑤ 能判定通过的保护器件；过流阈值按检流电阻判，不依赖 MOSFET 的导通电阻 |
| 电量计 | TI BQ28Z610-R1（同一颗） | 电池组侧 | 与保护同一颗，少一颗器件；库仑计输入 ±100 mV（§7.11 p.7），1 mΩ 时可测 ±100 A（计算） |
| 充电器 | TI BQ25895 | 载板 | 单节专用，输入 3.9–14 V 覆盖 5、9、12 V 档；按接法 A 通过 |
| PD 受电控制器 | TI TPS25730D（TPS25730DREFR） | 载板 | 无固件、引脚配置；内置 7 A PPHV 开关（p.9），不需外接 FET；LCSC 库存多于 S 型 |
| 5 V 转换器 | TI TPS61288 | 载板，接在电池上（接法 A） | 按最小峰值限流 12 A 通过 ⑤，该点电感峰值电流至多约 9.75 A（筛选值，η = 0.90 为假设，S1 筛选 1.6）；持续开关电流的额定数据手册未写，未知，作代价；TPS61089 按限流也通过，但写明持续开关电流 7 A，低于该点 7.74 A，不取（S1 筛选 1.6） |

**未取的型号（各一句）：**

- LI INR18650JD-30P：通过筛选，但 1S2P 只有 21.6 Wh，低于 40P 的 29.6 Wh（计算，S1 P06），只作备选。
- BQ25798：通过筛选，但其 1–4 节与 24 V 输入的升降压能力在 1S 上用不到，LCSC 1+ 单价 USD 2.8938 高于 BQ25895 的 USD 2.1402；S2 若取它，两方案共用器件一事留给提案比较。
- BQ27Z561-R2：通过筛选，但只作电量计，所配的保护（BQ2970x）在 1.2 未能判定。
- BQ27441-G1：通过筛选，但按其预校准的 10 mΩ 检流电阻只能测 ±2.5 A（计算），低于本方案的电池电流。
- TPS25730S（SRSMR）：通过筛选，但要外接电源路径 FET，LCSC 库存 42。
- FUSB302B：须引入微控制器与 PD 固件，③ 未查。
- TPS61089：持续开关电流 7 A 低于该点 7.74 A 的电感电流。
- BQ2970x ＋ CSD83325L：⑤ 未能判定（电池 3.0 V 时的栅压与导通电阻资料未写）。
- TPS61022、TPS25750、BQ25792、TPS61088、STUSB4500、MAX17048/MAX17055、Molicel P45B、Panasonic NCR18650B、Jauch 各型号：见上表的不通过项。

本节按选定的器件写；电芯写通过筛选的三颗 Jauch 裸电芯（50E、40P 为两族的示例，30P 为备选，不作示例）。CM5 一侧的事实引 `e00-t02-sources.tsv` 的 id，与[平台一侧](#平台一侧)相同。

### S1 P01：制造商与型号

| 类别 | 制造商、型号（订购型号） |
| --- | --- |
| 电芯 | Jauch Quartz GmbH：LI INR21700JD-50E（252240，横握示例）、LI INR21700JD-40P（252386，翻盖示例）；LI INR18650JD-30P（251001）通过筛选、未取，只作备选 |
| 保护 | Texas Instruments BQ28Z610-R1（BQ28Z610DRZR-R1）；外接高侧 N 沟道 MOSFET 与检流电阻：未选 |
| 充电器 | Texas Instruments BQ25895（BQ25895RTWR） |
| PD 受电控制器 | Texas Instruments TPS25730（D 型 TPS25730DREFR；S 型 TPS25730SRSMR 分写，未取） |
| 电量计 | Texas Instruments BQ28Z610-R1（同保护） |
| 5 V 转换器 | Texas Instruments TPS61288（TPS61288RQQR，HotRod；TPS61288LRQQR，HotRod Lite，同一数据手册，分写） |

### S1 P02：数据手册与规格书

| 文档 | 文档号与版本 | 链接 | 查询日期 | SHA-256 |
| --- | --- | --- | --- | --- |
| BQ28Z610-R1 | SLUSE07B，2020-01，修订 2022-01 | https://www.ti.com/lit/ds/symlink/bq28z610-r1.pdf | 2026-11-15 | `d7506515380a903d0e911d3ce523f950c409848f7f1523874db5379d981c4da0` |
| BQ25895 | SLUSC88C，2015-03，修订 2022-10 | https://www.ti.com/lit/ds/symlink/bq25895.pdf | 2026-11-15 | `2667a8d185cbf9138aed63f47616d35c0d0d29da877702b32b301caa55f8d404` |
| TPS25730 | SLVSGP9，2023-10 | https://www.ti.com/lit/ds/symlink/tps25730.pdf | 2026-11-15 | `fb00fbbe2e29104e0631e2b2a2869887a51965313e4e777f678fd2fe6ab6296b` |
| TPS61288 | SLVSFP3C，2020-08，修订 2022-03 | https://www.ti.com/lit/ds/symlink/tps61288.pdf | 2026-11-15 | `3d9ec18fbba349164b8d355144ff7085f5dd49f7cf971e7a7e88cebd17237cec` |
| LI INR21700JD-50E | 无版本字段；日期 16.08.2024 | 出处表 `jauch-50e` | 2026-11-15 | `ccfe1e466ed9ef763c977e6ac74df985ca864fc196183532e2126167daf55c7e` |
| LI INR21700JD-40P | 无版本字段；日期 16.08.2024 | 出处表 `jauch-40p` | 2026-11-15 | `1875a4b5b275db10fddc19051c4b38a7898c392c4631c8c2adb8bf2be3be3eec` |
| LI INR18650JD-30P | 无版本字段；日期 20.10.2026 | 出处表 `jauch-30p` | 2026-11-15 | `c256787d4d3e9bb0803819055efb2ee4d963f95026e18a4732a8d4183cd88750` |

其余文档见[出处](#出处)。

### S1 P03：化学体系

锂离子。三颗规格书都写 “Lithium-Ion Cell”、充电电压 4.2 V（`jauch-50e`、`jauch-40p`、`jauch-30p` p.1）；正极材料：规格书未写，未知（型号中的 “INR” 是商品名，按 P03 不据此归类）。

### S1 P04：构型与电压窗口

1S（1S1P 或同一电池组内 1S2P）。电池组电压：标称 3.7 V（50E、40P）或 3.6 V（30P）（规格 p.1）；窗口：放电截止取系统截止 3.0 V（R01 ⑤）到满充 4.2 V；电芯规格书的放电终止电压 2.5 V（三颗 p.1）并列。1S 时电池组电压等于电芯电压（计算）。

### S1 P05：电芯

| 项 | LI INR21700JD-50E（横握示例） | LI INR21700JD-40P（翻盖示例） | LI INR18650JD-30P（备选） |
| --- | --- | --- | --- |
| 标称容量 | 5000 mAh；18.5 Wh（计算 3.7 × 5.0） | 4000 mAh；14.8 Wh（计算） | 3000 mAh；10.8 Wh（计算 3.6 × 3.0） |
| 外形 | 21.4 × 21.4 × 70.8 mm（列表页；规格书的尺寸为图，未提取） | 21.5 × 21.5 × 70.8 mm（列表页） | 18.3 × 18.3 × 65.0 mm（列表页） |
| 重量 | 约 74 g | 约 70 g | 约 47 g |
| 持续与脉冲放电 | 标准 1C；最大持续 3C（计算 15 A；列表页 15 A）；脉冲：未知 | 标准 20 A；最大持续 45 A（80 °C 温度截止）；脉冲：未知 | 标准 600 mA；最大 20 A（80 °C 温度截止）；列表页 30 A（两值并列）；脉冲：未知 |
| 标准与最大充电电流 | 0.5C；1C（“not for cycle”） | 4.0 A；6.0 A | 0.5C；6.0 A |
| 充电截止电流 | 0.05C | 80 mA | 60 mA |
| 内阻（只作代价说明，R04） | ≤ 30 mΩ（ACIR） | ≤ 12 mΩ（ACIR） | ≤ 20 mΩ（ACIR） |
| 充电温度 | 0–+50 °C | 0–+60 °C | 0–+45 °C |
| 放电温度 | −20–+60 °C | −20–+80 °C | −20–+60 °C |
| 出处 | `jauch-50e` p.1；`jauch-liion-list` | `jauch-40p` p.1；`jauch-liion-list` | `jauch-30p` p.1；`jauch-liion-list` |

### S1 P06：两族各一种示例构型（容量、外形与重量都是计算，只计电芯，不含支架、间隙、保护板与连接器）

| 族 | 构型 | 容量 | 外形（并排） | 重量 | 可放的区域（按 R05，不定位置） |
| --- | --- | --- | --- | --- | --- |
| 横握（单壳） | 1S2P，LI INR21700JD-50E，同一电池组内并联 | 37.0 Wh（2 × 5.0 Ah × 3.7 V） | 21.4 × 42.8 × 70.8 mm | 148 g | 两端握持区，或屏后、键后；所在区域的内部厚度至少为电芯直径 21.4 mm（计算） |
| 翻盖 | 1S2P，LI INR21700JD-40P，同一电池组内并联 | 29.6 Wh（2 × 4.0 Ah × 3.7 V） | 21.5 × 43.0 × 70.8 mm | 140 g | 底座（键盘一半）或盖（屏幕一半）；所在一半的内部厚度至少 21.5 mm（计算） |

备选（不作示例）：翻盖 1S2P LI INR18650JD-30P，21.6 Wh、18.3 × 36.6 × 65.0 mm、94 g（计算）。研究推算的量级是翻盖约 23–30 Wh、横握约 37 Wh 级（`docs/research/kyto-target/w-power-thermal.md:1396`），只作说明，不作容量目标。

### S1 P07：两族的串数与电池组接口；W17 三种做法

两族都是 1S，串数一致；共用的电源核心是同一颗充电器、PD 受电控制器、5 V 升压，电池组侧的 BQ28Z610-R1 两族相同。电池组接口（PACK+、PACK−、I²C 的 SCL 与 SDA，可选 TS1/BTP）由电量计在电池组侧决定，两族可一致。W17 三种做法：(a) 一种电池组两族共用：适用与否取决于两族外壳能否容下同一外形（P06 两例的外形不同），由两份形态 ADR 定，未知；(b) 串数与接口一致、电池组按族（研究倾向）：适用，代价是两种电池组各自的 UN 38.3 试验（P30）；(c) 两族各自独立：适用，但放弃共用核心。判断，依据 R06、P06。

### S1 P08：保护

| 级 | 器件与阈值 | 出处 |
| --- | --- | --- |
| 电芯 | 裸电芯，规格书未写电芯内的保护元件；同系列电池组的文档提到 “The cell CID”（`jauch-50e-pack` p.3），对裸电芯是否适用：未知 | `jauch-50e`、`jauch-40p`、`jauch-30p` p.1 |
| 电池组 | BQ28Z610-R1：可编程的电压、电流、温度保护（p.1）；硬件 OCD −16.6 至 −100 mV 或 −8.3 至 −50 mV（按 RSNS），SCC 44.4–200 mV，SCD1、SCD2 −44.4 至 −200 mV（RSNS = 1），各有延时设定（§7.23–7.24 p.10–11）；数据闪存的默认值（`bq28z610-trm` p.104–106）：CUV 2500 mV（恢复 3000 mV），COV（标准温度）4300 mV（恢复 3900 mV），OCC 6000 mA，固件 OCD −6000 mA（延时 6 s），OTC 55.0 °C、OTD 60.0 °C，UTC、UTD 0 °C；均衡两值并列：TRM 写 Balancing Configuration 默认 0x01，“1 = Cell balancing enabled (default)”，静置均衡（CBR）默认关（p.92），数据手册的设计示例 “Design Requirements (Default)” 写 “Cell Balancing Disabled”（p.24）；同一设计示例另写安全过压 4500 mV、关断电压 2300 mV（p.24）；各值用 BQSTUDIO 写入（p.23–24）；FET 驱动为高侧 N 沟道（p.1）。代价（计算比较）：默认 COV 4300 mV 高于 Jauch 建议的每节 4.25 V 断开，CUV 2500 mV 低于 Jauch 的 2.75 V，固件 OCD −6000 mA 低于 7.74 A 的筛选点，三项都要改写；默认是 2 串（DA Configuration 的 CC0 = 1，`bq28z610-trm` p.92），1S 要改为 CC0 = 0；OTC 默认 55.0 °C 高于 50E 的充电温度上限 50 °C（P05），要改写，或由充电器的 TS 测温承担（BQ25895 的 TS 与 JEITA，见载板行；`jauch-50e-pack` p.2 写温度保护也可由充电器或终端设备提供），两种做法并列，未定（属于电池组与载板电路的设计，不在本提案中）；Manufacturing Status 的初值 0x0000：FET_EN 与 GAUGE_EN 默认关，FET_EN = 0 时充电与放电都被禁止，要在数据闪存中置 1（`bq28z610-trm` p.94、p.25） | `bq28z610` |
| 电池组（制造商对自组电池组的建议） | Jauch：过充保护宜在每节超过 4.25 V 时断开；电芯电压低于 2.75 V “shall strictly be avoided”；过流与短路保护至少在超过每节最大电流时断开；温度保持在电芯规格范围内；并联只用同容量、同内阻、同荷电状态的配对电芯（这几条写在 LI21700JD-50E 1s1p 的文档中） | `jauch-50e-pack` p.2 |
| 载板 | BQ25895：电池放电过流 `IBAT(FET_OCP)` 9 A（p.9，只在经 BATFET 的通路上，接法 A 时升压不经此通路）；TS 测温与 JEITA、热调节、看门狗、安全定时（p.1、p.24）；TPS61288：逐周期峰值限流 12/15/17.1 A、输出过压 19 V、热关断 160 °C（p.6–7、§8.3） | `bq25895`；`tps61288` |

单体保护板对大电流的限制：本方案不用单体 PCM（S1 筛选 1.1）。

### S1 P09：充电器（BQ25895）

单节锂离子与锂聚合物（p.1）；充电电压 3.840–4.608 V，16 mV 步进（p.8）；快充电流调节范围 0–5056 mA（p.8），推荐工作条件 5 A（p.6）；输入 VBUS 3.9–14 V（p.6–7），输入电流至 3.25 A（p.6）；电源路径：NVDC，“Ideal diode operation in Battery Supplement mode”（p.1）；接口：I²C，目标地址 6AH（p.28、p.32），INT 脚低有效 256 µs 脉冲（p.4）；保护：BATFET 过流 9 A、TS/JEITA、热调节、12 h 安全定时（默认）（p.9、p.21、p.24）；无主机时的默认模式：4.208 V、2.048 A、终止 256 mA（表 8-4 p.21）。

### S1 P10：充电输入

受电方式：充电器另配 PD 受电控制器（两颗）：USB-C 座 → TPS25730D 的 VBUS_IN → 内置 PPHV 开关（`IPP_HV` 7 A；环境 ≤ 45 °C，6 A 时 ≤ 65 °C，p.9）→ BQ25895 的 VBUS。所请求的档位：ADCIN1 设最低、ADCIN2 设最高电压（表 8-4、8-5 p.35–36）；BQ25895 输入上限 14 V，取最低 5 V、最高 12 V，对应 I²C 地址 0x20（表 8-3 p.35）；电流按 ADCIN3、ADCIN4（表 8-6 p.36–37），例如工作 0 A、最大 3 A；在设定范围内具体请求哪一档：所读页未见明文，未知。只有 5 V 来源时：TPS25730 最低电压可设 5 V，BQ25895 VBUS ≥ 3.9 V，可以充电；Type-C 5 V 3 A 时输入至多 15 W（计算）；死电池时表 8-3 的配置为 “AlwaysEnableSink”（p.35），“Integrated dead battery Rd”（p.1）。PD 协商由无固件的控制器完成，不需微控制器。充电口的 D+、D− 接 BQ25895 的输入类型检测还是 CM5 的 USB 2.0：归 kyto 目标全集 C19、C20（R25），本文不定。

### S1 P11：电量计（BQ28Z610-R1）

位置：电池组侧（“pack-based solution”，p.1）；接口：400 kHz I²C（p.1），地址：7 位 0x55（写 0xAA、读 0xAB，`bq28z610-trm` p.57）；另有主模式 I²C 向充电器广播充电电压与电流（p.1、p.18），与 BQ25895 是否兼容：未写，未知；TRM 写出厂固件不含广播，要用 TI 网站上的新版固件，且默认关闭（`bq28z610-trm` p.24、p.92）；化学 ID 用 BQSTUDIO 的 BQCHEM 选定（`bq28z610` p.24，设计示例为 100，LiCoO2/graphitized carbon），Jauch 三颗电芯有无匹配的化学 ID：未知；化学体系：锂离子与锂聚合物（p.1）；告警输出：TS1 可作 BTP 输出，与外部测温共用该脚（表 6-1 p.3），二者取一；关断电流 0.5（典型）/2（最大）µA（p.5）。

### S1 P12：5 V 转换与供电路径

| 项 | 值 | 出处 |
| --- | --- | --- |
| 路径 | 电芯 → BQ28Z610-R1 所控的高侧 FET（电池组 PACK+）→ 载板电池节点；电池节点同时接 BQ25895 的 BAT（充电）与 TPS61288 的 VIN（放电）；TPS61288 的 VOUT → CM5 的 5 V 脚 77、79、81、83、85、87 与载板 5 V 负载。放电不经 BQ25895 的 BATFET（接法 A） | 接法（本方案）；cm5-ds 表 4 p.19 |
| 拓扑 | 同步升压 | `tps61288` p.1 |
| 输入电压窗口 | VIN 2.0–18 V（推荐），UVLO 上升 2.3/2.4 V（典型/最大）、下降 1.8/1.9/2.0 V（VOUT > 3 V） | p.5、p.6 |
| 输出电压精度 | VREF 0.588 / 0.6 / 0.612 V（PWM）；按 5.1 V 设定计算 4.998–5.202 V，未计分压电阻公差与负载调整；在 CM5 的 4.75–5.25 V 之内（计算比较） | p.6；cm5-ds 表 4 |
| 电流能力 | 3.0 V 输入时 5.29–6.13 A（计算，S1 筛选 1.6 的式与输入）；25 W 点（5.0 V、5 A）3.0 V 时 5.43–6.26 A（计算，同法；两组都用 η = 0.90，假设，只用于筛选）；所用的最小限流是数据手册在 VIN = 7.2 V、VOUT = 16 V 的值，开关频率是 VIN 7.2 V、VOUT 16 V 与 VIN 3.6 V、VOUT 13 V 的值，本方案工作点的值：未知 | p.5–6、p.14–15 |
| 限流方式 | 低侧开关逐周期峰值限流 12 / 15 / 17.1 A（输入侧；条件 VIN = 7.2 V、VOUT = 16 V、L = 2.2 µH、−20 °C ≤ TJ ≤ 125 °C），没有可设的输出限流；持续开关电流的额定：数据手册未写（只写 “15-A switch current capability”，p.1），未知 | §7.5 p.6；§8.3.3 p.11 |
| 效率曲线 | Figure 7-1（VOUT 13 V）、7-3（16 V）、7-5（5.5 V，VIN 2.3/3.6/4.2 V，电源 VIN 与 3.3 V 信号 VIN 分开供电）；5.1 V 或 5 V 输出的曲线：没有 | p.8 |
| 关断时输出与输入是否断开 | 数据手册未写（未见 disconnect 字样；高侧为 N 沟道，§8.4.1 写电流经其体二极管续流）；未知。要在关机后撤 5 V 时，是否须另加负载开关：未知（器件未选） | §8.3.1、§8.4.1 p.11 |
| 接法 A 的代价（推理，由接法推出） | 电池不在或电池组保护断开时，插上充电器 CM5 也没有 5 V（5 V 只来自电池侧升压）；BQ25895 的 ship mode 只断开 BATFET，不断开升压；数据手册按负载接在 SYS 写，负载直接接在 BAT 上时充电终止与安全定时的行为：数据手册未写，未知；Jauch 写 “Trickle charge respective continuous charge is not suitable for Lithium-Ion / Lithium-Ion Polymer cells” | `bq25895` p.1、p.21–24；`jauch-50e-pack` p.3 |
| 外部电源要求 | CM5 与 CM5IO 的产品简介写外部电源须为 IEC 62368-1 的受限电源或 PS2（cm5-brief p.5、cm5io-brief p.4）；本方案 5 V 的限流方式是升压的输入侧峰值限流（上行），是否满足：不判断（R13） | cm5-brief；cm5io-brief |

### S1 P13：电池侧电流（R12 的两点，计算）

算式 $I_\text{bat} = P_\text{out} / (\eta V_\text{bat})$ 。TPS61288 在这两点的效率：数据手册没有（P12），**未知**；表中各格是 η = 1 时的电流（计算；任何 η < 1 都更大，所以是下界），η 未知；只有 R01 ⑤ 的一点（20.9 W、系统截止）另给筛选值（η = 0.90，假设，只用于筛选，R12）。

| 点 | V_bat = 3.0 V（系统截止） | 3.6 V（30P 标称） | 3.7 V（50E、40P 标称） |
| --- | --- | --- | --- |
| 20.9 W（5.1 V、4.1 A） | ≥ 6.97 A；筛选值 7.74 A | ≥ 5.80 A | ≥ 5.65 A |
| 25 W（5 V、5 A，cm5-brief，只作对照） | ≥ 8.33 A | ≥ 6.94 A | ≥ 6.75 A |

对照：电芯持续放电 50E 15 A（计算）、40P 45 A、30P 20 A 或 30 A（P05），1S2P 时每节分得一半（计算）；保护的过流检测下限按设定 ≥ 8.3 A 或 ≥ 16.6 A（1 mΩ，计算，P08；精度未知）；电池组连接器额定：未选，未知；充电器电源开关：接法 A 时不在通路上（接法 B 时 6 A 持续，不足）。

### S1 P14：CM5 的官方供电要求

- 上电条件：5 V 单调上升到至少 4.75 V 并保持；5 V 高于 4.75 V 且 `PMIC_EN` 升起后开始上电；5 V 之前任何引脚不得带电（cm5-ds §3.1 p.15）。
- 5 V 输入范围 4.75–5.25 V，脚 77、79、81、83、85、87（cm5-ds 表 4 p.19）。
- 迁移白皮书：“Power supply designs should budget for 5V up to 2.5A”（cm5-tr p.6；数据手册附录 B.3 p.35同义）。
- 产品简介：“Single +5V PSU input supports USB PD for up to 5A @ 5V”（cm5-brief RP-008181-DS-13 p.3）。
- 这些额定值不是整机耗电：预算写 “should budget for”，PD 一行写可请求的电源能力；耗电 “depends on the tasks being run”，表 9 只给典型值（cm5-ds §3.3 p.15、§4.3.3 p.26）。

链接与版本见 `e00-t02-sources.tsv` 的 cm5-ds（RP-008180-DS-7）、cm5-tr（RP-008924-WP-1）、cm5-brief（RP-008181-DS-13）。

### S1 P15：载板 5 V 负载

| 负载 | 标称电流 | 出处 |
| --- | --- | --- |
| 横握产品屏：原生 1，Raspberry Pi Touch Display 2 – 5″ | 背光 5 V 250 mA；TFT 3.3 V 55 mA（经 DSI 座来还是由 5 V 变换：未知）；1.4 W | landscape-proposals：`docs/proposals/kyto-screen-landscape.md:104–105`（casxi-build@128cadd） |
| 横握产品屏：原生 2，Newhaven NHD-6.8-4801280AF-ASXP(-CTP) | 不在 5 V 上：VDD 3.3 V 55 典型 / 72 最大 mA、背光 18 V 170 mA、触摸 3.3 V 12 mA，由载板变换；折到 5 V 的电流：未知（变换器未选） | 同上 `:129–130` |
| 横握产品屏：HDMI，Newhaven NHD-5.0-HDMI-N-RSXP(-CTU) | 模块输入 5.0–7.0 V；5 V 时 560 典型 / 590 最大 mA | 同上 `:154–155` |
| 横握键盘：分立 USB（RP2040） | 未知（提案写“键盘固件运行时：未知”） | `docs/proposals/kyto-keyboard-landscape.md:137` |
| 横握键盘：分立 I²C（TCA8418） | 不在 5 V 上：VCC 1.65–3.6 V，10 µA（振荡器关）至 153 µA（按 1 键，1 MHz，3.6 V） | 同上 `:161` |
| 横握键盘：模组（KeebDeck Basic） | 未知（提案写“标称电流与待机电流：未知”） | 同上 `:209` |
| 翻盖的屏与键盘 | 未知（翻盖的屏与键盘提案未合入） | R09 |
| 风扇 | 未知（风扇未选，kyto 目标全集「装配与散热」） | R09 |
| 对外 USB 口 | 未知（ADR-0041 决策 29：横握至少两个、翻盖至少一个口，额度由「调试与扩展接口」写明）；参考（CM5IO）：两个 USB 3.0 口合计约 1.2 A（cm5io-ds §2.3、§3.4），设计文件的 AP22653W6 与 R12 15 kΩ 按制造商数据典型 1.735 A，两值并列 | ADR-0041 决策 29（`docs/decisions/0041-kyto-long-term-plan.md:186`）；`cm5io-ds` §2.3、§3.4；`cm5io-kicad`；`ap22653` p.5 |
| 其余 | 未知 | — |

合计（计算，与 2.5 A 预算相加，只计已知项；未知项不计，所以都是下界）：

| 横握屏 | 不含 USB 参考 | 含 1.2 A 参考 | 含 1.735 A 参考 |
| --- | --- | --- | --- |
| 原生 1（背光 0.25 A） | 2.75 A | 3.95 A | 4.49 A |
| 原生 2（5 V 一侧未知） | 2.50 A | 3.70 A | 4.24 A |
| HDMI（0.56 / 0.59 A） | 3.06 / 3.09 A | 4.26 / 4.29 A | 4.80 / 4.83 A |

对照（计算比较）：TPS61288 在 3.0 V 时的输出能力 5.29–6.13 A（P12，筛选值，η = 0.90 为假设）高于上表各值；含 1.2 A 参考时 HDMI 屏一行、含 1.735 A 参考时三行都超过 R01 ⑤ 的 4.1 A 核算点；未知项不计，所以都是下界。

### S1 P16：对外 USB 口的电流由谁限

本方案的升压只有输入侧峰值限流（P12），不分口限流；对外 USB 口要由 CM5 的 `VBUS_EN`（脚 111，高有效，RP1 GPIO42 驱动；关机时拉低）所控的外部限流开关限流（cm5-ds §2.4.1 p.8、表 4 p.20；cm5io-ds §3.5 p.6），器件未选，额度未知。CM5 资料的三种写法并列：迁移白皮书 “usb_max_current_enable is always 1 on CM5; the IO board design should take the total USB current required into consideration”（cm5-tr p.6）；Compute Module 文档写 CM5IO 接 5 V 3 A 电源时 “600 mA peripheral limit”（rpi-docs `compute-module/introduction.adoc:237`）；CM5IO 数据手册写两个 USB 3.0 口合计约 1.2 A（cm5io-ds §2.3）。

### S1 P17：CC 是否接到 CM5；PSU_MAX_CURRENT

CC 不接到 CM5：USB-C 座的 CC1、CC2 接 TPS25730（充电），CM5 的脚 94、96 不接（本方案接法；CM5 的 PD 受电在模块上，cm5-ds 表 4 p.20）。CC 不接时 PSU_MAX_CURRENT 的官方写法并列：EEPROM 文档标 “Raspberry Pi 5 only”，并写它让固件 “skip USB power-delivery negotiation”（rpi-docs `eeprom-bootloader.adoc:628–630`）；CM5IO 数据手册对 CM5IO 写加 `PSU_MAX_CURRENT=5000` 可关掉电源不足 5 A 的警告（cm5io-ds §2.1 p.5）；`/chosen/power` 的 `max_current` 写台式电源要定义 `PSU_MAX_CURRENT`（rpi-docs `configuration/reference.adoc:1066`，该节标 “Raspberry Pi 5 only”）。须不须写由选型 ADR 与 W16 定；写 EEPROM 须负责人授权，本任务不写。CC 不接时 CM5 固件的行为：官方资料未写，未知。

### S1 P18：电源按钮与使能

- `PWR_Button`（脚 92，内部 10 kΩ 上拉到 5 V）：按钮一端接该脚、一端接地，与 CM5IO 的 SW1 相同（cm5-ds 表 4 p.19；cm5io-kicad `CM5_GPIO.kicad_sch:20117`）。关机时短拉开机；运行中经 BCM2712 的 GPIO20（低有效）作 KEY_POWER 事件交给操作系统；长拉由 PMIC 强制关机，时长两值：“more than 5 seconds”（cm5-ds 表 3）、“7 seconds”（cm5-tr p.4）（`docs/architecture/hardware-platform.md:30`；linux-cm5 `bcm2712-rpi-cm5.dtsi:385–398`，参考）。
- `PMIC_EN`（脚 99，内部 100 kΩ 上拉到 5 V）：拉低即关，宜只在操作系统关机后拉低（cm5-ds 表 3 p.14、表 4 p.20）；由载板以开漏拉低，krepi 不驱动它（`plans/krepi-target-scope.md:314`）。
- 所需的电源控制逻辑与能否不用微控制器：**做法甲（不撤 5 V）**：电池组保护闭合时升压常开，关机后靠 `POWER_OFF_ON_HALT=1`（CM5 默认）使 PMIC 进入 STANDBY（rpi-docs `eeprom-bootloader.adoc:60–69`），不需额外逻辑，不需微控制器。**做法乙（关机后撤 5 V 或拉低 `PMIC_EN`）**：需一个由按钮置位、由“关机已完成”信号（P22）复位的锁存去驱动 TPS61288 的 EN（逻辑高使能，VIH 1.2 V、VIL 0.4 V，内部 850 kΩ 下拉，p.6）或拉低 `PMIC_EN`；可用分立电路做（器件未选），不必用微控制器；用微控制器时按 ADR-0039 决策 7 与 DB71 写为代价。按钮若同时接到载板的锁存，接到 CM5 一侧须保持开漏，CM5 断电时不得给该脚加电压（cm5-ds §3.1、§4.2.1）。

### S1 P19：插拔充电器与 PD 重新协商时 5 V 轨是否保持

保持（按接法推出，推理）：5 V 只由接在电池上的 TPS61288 供给，输入是电池而不是 VBUS；插拔充电器或 TPS25730 重新协商时，只改变 BQ25895 的输入与充电电流，不在升压的通路上（P12）。前提是电池组保护闭合、电池高于升压的 UVLO（P12）。BQ25895 自身对系统负载的 NVDC 行为（电池补充模式，p.1）在接法 A 时不覆盖 5 V 轨。Raspberry Pi 文档的通用 NOTE（CM5 掉电时重新协商可能使其启动）针对 CM5 自己经 CC 受电的接法（rpi-docs `power-supplies.adoc:13–15`），本方案 CC 不接 CM5，是否适用：未知。

### S1 P20：按键关机的信号顺序

1. 运行中短按 → `PWR_Button` 低 → GPIO20 的 KEY_POWER（`docs/architecture/hardware-platform.md:30`）；运行中固件是否另有动作：未核对（`docs/architecture/hardware-platform.md:40`）。
2. krepi 电源服务保存文档、停服务，经 PSCI SYSTEM_OFF 交固件关断（`plans/krepi-target-scope.md:314`）；`POWER_OFF_ON_HALT` 在 CM5 上默认 1，PMIC 进入 STANDBY（rpi-docs `eeprom-bootloader.adoc:60–69`）。
3. 载板判断关机已完成（P22 的任一方式）。
4. 做法甲：到此为止，5 V 与 `PMIC_EN` 都不动。做法乙：载板拉低 `PMIC_EN`（最低功耗），或撤 5 V（TPS61288 EN 低，是否真正断开见 P12）；数据手册把两者写作二选一，两者都做时的先后：未知（cm5-ds §3.2 p.15）。
5. 再上电：做法甲，短按 `PWR_Button`（“power on from previous software powered off state”，cm5-ds 表 4）；做法乙，按钮先置位锁存使 5 V 单调升到 ≥ 4.75 V，再使 `PMIC_EN` 升起（内部上拉随 5 V 升起，或载板释放）（cm5-ds §3.1）。

### S1 P21：低电量关机的信号顺序

1. 电量计告警：BQ28Z610-R1 经 I²C 的剩余电量与电压（krepi 轮询），或 TS1 的 BTP 输出接 CM5 的一个 GPIO 中断（与外部测温二者取一，P11）；告警阈值的数据闪存项见 `bq28z610-trm`，本提案不设定。
2. krepi 保存与服务停止、SYSTEM_OFF（同 P20 第 2 步）。
3. CM5 断电：同 P20 第 3–4 步。
4. 后备：krepi 未能完成时，电池组保护的过放断开（CUV 默认 2500 mV、延时 2 s，`bq28z610-trm` p.104；要按 Jauch 的 2.75 V 改写，P08）；BQ28Z610 进入 SHUTDOWN 的电压可设，例 2300 mV（p.24），SHUTDOWN 时 “The device is completely disabled”（p.21），此时 CHG、DSG FET 的状态：此处未写，未知。
5. 再上电：插上充电器后，PACK 电压高于启动电压 2.05 / 2.25 / 2.45 V（p.4）唤醒电量计；BQ25895 充电使电池高于升压 UVLO 的 2.4 V（最大）后 5 V 才可升起；CM5 随后按 P20 第 5 步。

### S1 P22：PMIC_EN、PWR_Button 与 5 V 切断的先后；载板判断关机已完成

- 先后：先关操作系统，再撤 5 V 或拉低 `PMIC_EN`（二选一，cm5-ds §3.2）；`PMIC_EN` 只宜在关机后拉低（cm5-ds 表 3）；上电时先 5 V、后 `PMIC_EN`（cm5-ds §3.1）；断电或关机时任何引脚不得有外部电压（cm5-ds §4.2.1）。
- 判断关机已完成的可选方式（依据）：`LED_nPWR`（脚 95，3.3 V 低有效，须缓冲）“When the board is powered but shut down, the LED lights up”（cm5-ds §2.10 p.13）；`CM5_3.3V`（脚 84、86）在断电或 `PMIC_Enable` 拉低时关闭（cm5-ds 表 4、§3.4），且 `POWER_OFF_ON_HALT=1` 时 halt 关掉 PMIC 的全部输出（rpi-docs），可作掉电判据；`VBUS_EN`（脚 111）“When CM5 is shutdown, the VBUS_EN is pulled low”（cm5io-ds §3.5 p.6）。三者的时序数值归 W16，不写。

### S1 P23：到 CM5 的信号与 krepi 需要的驱动

| 信号或总线 | 器件 | 到 CM5 | krepi 需要的驱动 |
| --- | --- | --- | --- |
| I²C | BQ25895（地址 6AH）、BQ28Z610-R1（7 位 0x55，`bq28z610-trm` p.57）、TPS25730（0x20，可选，只读状态） | CM5 的一条 I²C（经 RP1 的 I²C 控制器；哪一条由载板设计定），上拉到 `CM5_3.3V`，使 CM5 断电时总线不带电（cm5-ds §2.9、§4.2.1） | RP1 I²C 控制器驱动；BQ25895 寄存器驱动（充电状态、故障、看门狗）；BQ28Z610 的命令集驱动（命令见 `bq28z610-trm`） |
| 中断 | BQ25895 INT（开漏，低有效 256 µs 脉冲，p.4）；BQ28Z610 TS1/BTP（可选）；TPS25730 CAP_MIS（开漏，可选，p.5） | RP1 的 GPIO 输入，上拉到 `CM5_3.3V` | RP1 GPIO 与中断驱动 |
| 电源键 | `PWR_Button` | 脚 92 → BCM2712 GPIO20（`docs/architecture/hardware-platform.md:30`） | BCM2712 GPIO 按键事件 |
| 关机交接 | — | PSCI SYSTEM_OFF（`plans/krepi-target-scope.md:314`） | 固件调用 |

### S1 P24：关断、软件关机与 RTC 保持三种状态的标称电流

都是典型值（cm5-ds §3.3 p.15、表 9 p.26–27）：关断（`PMIC_ENABLE < 0.4 V`，Ishutdown）1.3 mA；软件关机（`PMIC_ENABLE > 2 V`，Ishutdown）3 mA；RTC 保持（IVBAT）Vin = 0 V 时 6 µA、Vin = 5 V 时 1.7 µA。软件关机对应哪一种 `POWER_OFF_ON_HALT`：未知。本方案在 CM5 之外的待机项（只列出处中的值，不合计）：TPS61288 EN 高、不开关时 VIN 3 / 10 µA、VOUT 110 / 165 µA，EN 低时 VIN ≤ 2.1 µA（p.6）；BQ25895 无 VBUS、High-Z、BATFET 开时 32 / 60 µA（p.7）；BQ28Z610 SHUTDOWN 0.5 / 2 µA（p.5）。

### S1 P25：RTC 后备（VBAT）

VBAT（脚 76）2.5–3.5 V、典型 3 V；Vin = 0 V 时 6 µA、Vin = 5 V 时 1.7 µA（cm5-ds 表 4、表 9）；表 3 写它为 RTC 提供后备，“so that it can keep time even when the board is off”，§3.1 写 5 V 之前任何引脚不得带电，按 R17 两句并列。

- **做法 (a) 主电池经稳压器给 VBAT（研究倾向）：** 本方案电池窗口 3.0–4.2 V，满充 4.2 V 高于上限 3.5 V，须稳压或限压（计算比较）；电池在 3.0 V 时，稳压器的压差须 ≤ 0.5 V 才能使 VBAT ≥ 2.5 V（计算）；稳压器型号未选，静态电流未知。稳压器接在电池组保护 FET 之后时，过放断开、运输模式或取下电池组后失电，要重新校时（DB90 的代价）；接在 FET 之前时，保护断开后仍从电芯取电，与过放保护的目的相抵（推理）。
- **做法 (b) CR2032 一类纽扣电池：** 与 CM5IO 相同，BT1 正极直接接脚 76（cm5io-kicad；cm5io-ds §2.4），寿命 “> 3 years”（cm5-ds 表 3）与 “up to 5 years”（cm5io-ds §2.4）两值并列；多一个电池座与警示位置，对外分发按 UL 4200A（原文未读）；装在设备中的纽扣电池不在试验概要的提供义务之内（cfr-173-185 (a)(3)）。

### S1 P26：与 krepi/0.1/F01/T05 D1 六项的对应

| 项 | 本方案由什么提供 |
| --- | --- |
| 电量 | BQ28Z610-R1，经 I²C（命令集见 `bq28z610-trm`） |
| 充电状态 | BQ25895 的状态寄存器（CHRG_STAT 等）经 I²C，INT 脉冲提示变化（p.4、p.21）；PD 协商结果可选经 TPS25730 的 I²C 或 CAP_MIS |
| 背光 | 见产品屏提案（不属本方案的器件） |
| 自动休眠 | 本方案器件无关；按 `plans/krepi-target-scope.md:314`，截至 2026-11-11 未见官方文档说明 BCM2712 支持挂起到内存，只能是 CPU idle 加关屏，或关机、待机后由电源键或 RTC 闹钟唤醒（重新启动） |
| CPU 空闲 | 不适用 |
| 低电保存关机 | 电量计告警（P21 第 1 步）→ krepi 保存与停止 → SYSTEM_OFF → 载板按 P22 判断后撤 5 V 或拉低 `PMIC_EN`；电池组过放保护为后备 |

### S1 P27：定容量与续航之前要实测的项；续航算式

| 项 | 测什么 | 在哪块板上测 |
| --- | --- | --- |
| 空闲 | CM5 5 V 输入电流；升压输入（电池）电流 | CM5 与官方 CM5 IO Board（5 V 台式电源）；电源原型板（电池、BQ28Z610、BQ25895、TPS61288） |
| 计算负载 | 同上，满载与降频前后 | 同上 |
| 显示与外设 | 所选屏、键盘、对外 USB 的 5 V 电流 | 电源原型板接所选样件 |
| 风扇与温度和降频 | 风扇电流；SoC 温度与降频时的功率；升压与电池组的温升 | 电源原型板加外壳样件 |
| 关机与唤醒 | P24 三种状态与本方案待机项的合计；做法甲与做法乙的差别 | 电源原型板 |
| 升压效率 | 5.1 V 输出、电池 3.0–4.2 V、各负载电流下的效率（数据手册没有该曲线） | 电源原型板 |

实测归 kyto 目标全集「电源原型与测量」，0.1 不测。续航算式（不写数值；输入都待测或待选）：

- 横握： $t_\text{L} = \dfrac{n_\text{p} \cdot C_\text{cell} \cdot V_\text{nom} \cdot k}{\big(P_\text{CM5} + P_\text{scr} + P_\text{kbd} + P_\text{fan} + P_\text{USB} + P_\text{other}\big)/\eta_\text{boost} + P_\text{stby}}$ ，示例构型 $n_\text{p} = 2$ 、 $C_\text{cell} = 5.0$ Ah、 $V_\text{nom} = 3.7$ V（P06）。
- 翻盖：同式，示例构型 $n_\text{p} = 2$ 、 $C_\text{cell} = 4.0$ Ah、 $V_\text{nom} = 3.7$ V（P06）。

$k$ 为从满充到 3.0 V 截止可用的能量比例（未知，待测）， $\eta_\text{boost}$ 为该负载与电池电压下的效率（未知，待测）， $P_\text{stby}$ 为 P24 所列的载板待机项（待测）。

### S1 P28：CP-2：渠道、样件与开箱核对

查询日期 2026-11-15；页面副本的 SHA-256 见[出处](#出处)；单价为美元；LCSC 与 TI 商店的标称交期都未见，写“未知”，Digi-Key 写制造商标准交期；经销商的授权状态未查（R01 ③ 不作条件）。Digi-Key 的三页由负责人 2026-11-15 在浏览器中存为 PDF（本机的访问被站点拦截，第 43 批，`decisions-43`）。TI 商店价格的阶梯为页面 `tieredPriceList`，库存状态为页面 schema.org 的 `availability`。

| 器件（订购型号） | 渠道 | 库存 | 最小订购量 | 单价区间 | 交期 |
| --- | --- | --- | --- | --- | --- |
| BQ25895RTWR | LCSC C80200 | 4175 | 1（整盘 3000） | 1+ 2.1402 至 1000+ 1.2188 | 未知 |
| 同上 | TI 商店 | InStock | 未知 | 1–99 2.557；100–249 2.241；250–999 1.571；1000+ 1.266 | 未知 |
| TPS25730DREFR | LCSC C22438973 | 1018 | 1（整盘 3000） | 1+ 3.4277 至 1000+ 2.2312 | 未知 |
| 同上 | TI 商店 | OutOfStock | 未知 | 1–99 3.44 至 1000+ 1.703 | 未知 |
| TPS61288RQQR | LCSC C5219223 | 7219 | 1（整盘 3000） | 1+ 1.9794 至 1000+ 1.1517 | 未知 |
| TPS61288LRQQR | LCSC C7498841 | 7816 | 1（整盘 3000） | 1+ 1.6073 至 1000+ 0.9267 | 未知 |
| TPS61288RQQR / LRQQR | TI 商店 | 两者 InStock | 未知 | RQQR 1–99 5.522 至 1000+ 3.001；LRQQR 1–99 1.669 至 1000+ 0.745 | 未知 |
| BQ28Z610DRZR-R1 | LCSC C2876556 | 214 | 1（整盘 3000） | 1+ 2.8611 至 1000+ 1.5579 | 未知 |
| 同上 | TI 商店 | DRZR OutOfStock；DRZT（250 小盘）InStock | 未知 | DRZR 1–99 3.286 至 1000+ 1.786；DRZT 1–99 4.988 至 1000+ 2.711 | 未知 |
| 电芯 LI INR21700JD-50E | Digi-Key 1908-LIINR21700JD-50E5.0AH-ND `dk-50e` | In-Stock: 1,252 | 1（价格表自 1 起；制造商标准包装 50，p.4） | 1：14.90；10：12.39；50：10.8942；100：10.3078；250：9.58156；500：9.18124 | Manufacturer Standard Lead Time 28 Weeks |
| 电芯 LI INR21700JD-40P | Digi-Key 1908-LIINR21700JD-40P4.0AH-ND `dk-40p` | In-Stock: 1,834 | 1（价格表自 1 起；制造商标准包装 50，p.4） | 1：13.91；10：11.569；50：10.1728；100：9.6252；250：8.94688；500：8.50 | 28 Weeks |
| 电芯 LI INR18650JD-30P | Digi-Key 1908-LIINR18650JD-30P3.0AH-ND `dk-30p` | In-Stock: 1,120 | 1（价格表自 1 起；制造商标准包装 50，p.4） | 1：11.20；10：9.311；50：8.187；100：7.746；250：7.19992；500：6.8129；1000：6.65706 | 28 Weeks |
| BQ28Z610 的外接 MOSFET、检流电阻；TPS61288 的电感 | 未选 | — | — | — | — |

- **建议的样件数量（理由）：** 每种 IC 5 颗：两族共用同一电源核心，2 块电源原型板各 1 颗，另 3 颗供 QFN、VSON 封装返修与替换；电芯按 P06 两族各 1 组 1S2P、各加 1 组备用，计 8 节（计算：2 族 × 2 组 × 2 节）。
- **授权与前提：** 样件采购须负责人按 TS-11 授权；电池样件另以选型 ADR 写定的处置规则为前提（DB13：处置规则写定之前不用锂电芯，R26）。
- **开箱核对项：** 型号（与订购型号、数据手册订购附录一致）、数量、外观、随附资料。
- **停产、限购或运输限制（有出处的）：** 本方案选定器件在 TI 产品页都为 ACTIVE，三颗电芯在 Digi-Key 为 Part Status: Active；Digi-Key 的三颗电芯页面都写 “SHIPPING NOTICE: This product contains Lithium. Air shipments of this product are unavailable at this time.”（`dk-50e`、`dk-40p`、`dk-30p` p.1）；未取的 TPS25750 为 “NOT RECOMMENDED FOR NEW DESIGNS”，FUSB302BVMPX 为 “Last Shipments”；锂电池组按 Jauch 安全数据表归 Class 9、UN 3480 / UN 3481、空运 PI 965（`jauch-psds` p.7，该表针对 LPxxxxxxJH 电池组，对裸电芯是否同写：未知）。

### S1 P29：电芯的保护电路、充放电、存放与运输条件（Jauch 资料）

- 裸电芯规格书（三颗 p.1）：充电电压 4.2 V，充电与放电电流、温度见 P05；保护电路、存放与运输：一页规格未写，写 “For full specifications, please contact”（不联系）。
- 同一电芯系列的电池组文档 `jauch-50e-pack`：保护建议见 P08（p.2）；存放温度 −20–25 °C、出厂荷电 ≤ 30%（p.1）；存放于原包装、远离金属与日晒（p.2）；“Trickle charge respective continuous charge is not suitable”（p.3）；“The battery shall not be kept constantly on the mentioned max. voltage level”（p.3）；对照：BQ25895 充电终止后，电池低于 VREG 100 mV（VRECHG 默认）即再充（`bq25895` p.38），插着充电器时电池在 4.1–4.2 V（计算，按 4.2 V 充电电压），是否满足：未知，作代价；该文档是 LI21700JD-50E 1s1p 电池组的，对裸电芯 INR21700JD-50E 是否同样适用：未写，未知。

### S1 P30：运输负担三项

| 项 | 本方案 |
| --- | --- |
| UN 38.3 试验概要能否取得 | 三颗裸电芯的规格书都没有写 UN 38.3（只写 UL1642 MH62838，p.1）；Jauch 网站未见试验概要，能否取得：未知 |
| 自组电池组是否须另做试验 | 1S2P（同一电池组内并联）是多节电池，不论电芯是否已试验都要另做试验；单节电池视作电芯（cfr-173-185 (a)(1)）；两块各带保护的单节电池组并接时算一个电池还是两个：条文没有直接写，未知（R21） |
| 样机寄送与随身登机 | 按 173.185(e) 免试验寄送的样机电池不得由客机运输（cfr-173-185 (e)(7)）；旅客随身的电池须为经 38.3 试验的型号（cfr-175-10 (a)(18)），未试验的样机电池不能随身登机 |

### S1 P31：更换方式

- **工具可拆的电池组：** BQ28Z610-R1 随电池组（电池组一级保护与电量计，学习数据随组走），电池组接口为 PACK+、PACK−、SCL、SDA（可选 TS1）；要电池组连接器（型号与额定未选，须承载 P13 的电流：筛选点 7.74 A，25 W 时 ≥ 8.33 A）；电池组单独寄送或更换时按 UN 3480 一类（P28 的 PSDS）；外壳首版按“可开门”留电池仓（ADR-0041 决策 28，只作说明）。代价：连接器与锁扣的空间、接触电阻处的发热（数值未知）、电池组外壳与保护板要做成独立部件。
- **内置电池：** 电芯与 BQ28Z610 可放在同一组件内、焊线或固定连接器接载板，也可把 BQ28Z610 放在载板一级（R07 允许）；更换要开壳；运输时随设备（含在设备中）。代价：维修与更换不便，与 A07 的“工具可拆的电池组”方向不同（`docs/decisions/0039-kyto-form-families-and-cm5-platform.md:83`）。
- 结论由选型 ADR 写（A23、A07），不预选。两种做法都不改变 S1 筛选 1.7 选定的载板器件。

### S1 P32：CP-3 配合项

| 项 | 横握 | 翻盖 | 出处 |
| --- | --- | --- | --- |
| 电池尺寸（计算，只计电芯） | 1S2P 21700-50E：21.4 × 42.8 × 70.8 mm，148 g | 1S2P 21700-40P：21.5 × 43.0 × 70.8 mm，140 g | P06 |
| 固定 | 圆柱电芯的支架或胶固定，并联电芯的连接（点焊镍片等）：规格书未写，未知；BQ28Z610 保护板在电池组内 | 同左 | — |
| 散热 | 升压损耗 $P_\text{loss} = P_\text{out}(1/\eta - 1)$ （计算式，η 未知）；TPS61288 的 RθJA 33.6 °C/W（EVM）与 71.4 °C/W（标准板）两值（p.5）；电芯放电温度上限 60 °C（50E）或 80 °C（40P）（P05） | 同左 | `tps61288`；P05 |
| 载板器件占位 | TPS61288 2.5 × 3.0 mm（QFN-11）；数据手册表 9-2 所列电感 10.0–11.5 × 10.3–11.5 × 4.0–6.0 mm；BQ25895 4.00 × 4.00 mm（WQFN-24）；TPS25730D 4.00 × 6.00 mm（QFN-38）；BQ28Z610 4 × 2.5 mm（VSON-12，在电池组内） | 同左 | `tps61288` p.1、p.15；`bq25895` p.1；`tps25730` p.1；`bq28z610` p.1 |
| 按钮 | 一个电源按钮接 `PWR_Button`（可同时接载板锁存，P18）；所需空间：未知（按钮未选） | 同左 | `cm5-ds` 表 3、表 4 |
| 接口位置 | 一个 USB-C 充电口（TPS25730）；电池组接口（工具可拆时为连接器）；对外 USB host 口至少两个（另由 C19 定）；所需空间：未知（USB-C 座、电池组连接器与 USB host 座未选） | USB-C 充电口；电池组接口；对外 USB host 口至少一个；所需空间：同左，未知 | ADR-0041 决策 29（`docs/decisions/0041-kyto-long-term-plan.md:186`） |
| krepi 配合项 | 引 P18–P26 | 同左 | — |

## S2：锂离子 2S，降压到 5 V

### S2 的筛选

R01 ⑥（S3 的串数）不适用于 S2，下表不再逐行写；④ 只对充电器与电量计适用；⑦ 只对电芯一类适用。② 的依据：TI 器件取 TI 产品页各订购型号的 `marketingStatusDescription` 与数据手册订购附录的 Status；Jauch 器件取制造商列表页与规格书（未见停产或不推荐新设计的标注）。③ 的订购型号：TI 器件按数据手册订购附录核对（附录中列为 Active）；Jauch 电芯按 Digi-Key 页 “Part Number Alias” 中的 Jauch 料号（252240、252386、251001，`dk-50e`、`dk-40p`、`dk-30p` p.4）与规格书的 Jauch Part Number（规格书 p.1）对应。

#### S2 筛选 1.1：电芯

⑤ 的对照（计算）：2S1P 每节 3.87 A。⑦：裸电芯通过；电池组须规格书准许串联使用。

| 型号（形态） | ① 资料 | ② 生命周期 | ③ 渠道 | ⑤ 电流余量（每节 3.87 A） | ⑦ 串联 | 结论 |
| --- | --- | --- | --- | --- | --- | --- |
| Jauch LI INR21700JD-50E（圆柱裸电芯，料号 252240） | 通过：Jauch 网站公开的一页规格（日期 16.08.2024）`jauch-50e` | 通过：列表页列出，未标停产 `jauch-liion-list` | 通过：Digi-Key 产品页 `dk-50e`，In-Stock: 1,252，Part Status: Active（负责人 2026-11-15 在浏览器中存；本机的访问被站点拦截，第 43 批，`decisions-43`） | 通过：最大持续 3C（计算 15 A；列表页 15 A）≥ 3.87 A（`jauch-50e` p.1） | 通过（裸电芯） | **选定**（横握示例） |
| Jauch LI INR21700JD-40P（圆柱裸电芯，料号 252386） | 通过：一页规格（16.08.2024）`jauch-40p` | 通过 `jauch-liion-list` | 通过：Digi-Key 产品页 `dk-40p`，In-Stock: 1,834，Part Status: Active（负责人 2026-11-15 在浏览器中存；本机的访问被站点拦截，第 43 批，`decisions-43`） | 通过：最大持续 45 A（“80°C temperature cut”）、标准放电 20 A（两值并列，p.1）≥ 3.87 A | 通过（裸电芯） | **选定**（翻盖示例） |
| Jauch LI INR18650JD-30P（圆柱裸电芯，料号 251001） | 通过：一页规格（20.10.2026）`jauch-30p` | 通过 `jauch-liion-list` | 通过：Digi-Key 产品页 `dk-30p`，In-Stock: 1,120，Part Status: Active（负责人 2026-11-15 在浏览器中存；本机的访问被站点拦截，第 43 批，`decisions-43`） | 通过：最大放电 20 A（p.1）；列表页 30 A（两值并列，取低者也 ≥ 3.87 A） | 通过（裸电芯） | 通过，未取（备选，不作示例，S2 P06） |
| Jauch LI21700JD-50E 1s1p（单节电池组，带 PCM，料号 253338） | 通过 `jauch-50e-pack` | 通过 `jauch-liion-list` | 未查（⑦ 已不通过） | 通过：最大持续放电 6000 mA、PCM 放电过流下限 6 A（p.1）≥ 3.87 A | **不通过**：文档是单节电池组的，“Design of the Battery Pack”一节只写组装电池时用配对电芯、温差小于 5 °C、不混批（p.2），没有写本电池组准许串联使用 | 不作候选（⑦） |
| Jauch LP906090JH（软包单节电池组，带 PCM，料号 246525） | 通过：Rev. 1.1，08/2024 `jauch-lp906090` | 通过 `jauch-lipo-list` | 未查（⑦ 已不通过） | 通过：最大放电 1.0C（计算 6.0 A）、PCM 放电过流 7.0–15.0 A（p.1）≥ 3.87 A | **不通过**：规格书写 “Rechargeable Single cell Battery”（p.2），没有写准许串联使用 | 不作候选（⑦） |
| Jauch LP735977JH（软包单节电池组，带 PCM，料号 246524） | 通过 `jauch-lp735977` | 通过 `jauch-lipo-list` | 未查（⑦ 已不通过） | 通过：最大放电 1.0C（计算 4.8 A）、过流检测 4.0–10.0 A（p.1），3.87 A 低于下限 4.0 A（余量 0.13 A，计算） | **不通过**：同上（p.2） | 不作候选（⑦） |
| Panasonic NCR18650GA（圆柱裸电芯） | **不通过**：Panasonic Industry Europe 的产品页只列直径、高度、重量、容量与标称电压，下载区只有产品安全数据表与简明目录 `pana-ncr18650ga`；简明目录p.35同样只列这几项 `pana-sfc`；没有含充电电压、放电电流与温度范围的规格书 | — | 未查（① 不过） | — | — | 不作候选（①） |
| Molicel INR-21700-P45B | **不通过**：规格书须填联系表单 `molicel-p45b` | — | — | — | — | 不作候选（①） |

Panasonic 两份资料对同一型号的写法并列：产品页直径（含套管，最大）18.5 mm、高度（最大）65.3 mm、重量（最大，约）49.5 g、标称容量最小 3350 / 典型 3450 mAh、标称电压 3.6 V；简明目录写直径 18.24 mm、高度 65.10 mm、重量 48.5 g、典型容量 3450 mAh、3.6 V（`pana-ncr18650ga`；`pana-sfc` p.35）。只作 ① 的依据，不作参数出处。

#### S2 筛选 1.2：保护（所在一级与器件）

| 型号 | ① | ② | ③ | 串数 | ⑤（过流检测下限 ≥ 3.87 A） | 结论 |
| --- | --- | --- | --- | --- | --- | --- |
| TI BQ28Z610-R1（电池组一级，电量计兼保护与均衡；外接高侧 N 沟道 MOSFET 与检流电阻） | 通过：SLUSE07B `bq28z610` | 通过：BQ28Z610DRZR-R1 为 ACTIVE `tipage-bq28z610`；附录 Active | 通过：LCSC C2876556，库存 214 `lcsc-C2876556` | 1–2 串：“a primary protection device that can be used with a 1- to 2-series Li-ion/Li-polymer battery pack”（§9.1 p.23）；2 串典型接法图 9-1（p.23） | 通过（按标称设定值）：硬件 OCD 阈值可设 −8.3 至 −50 mV（`RSNS = 0`）或 −16.6 至 −100 mV（`RSNS = 1`）（§7.23 p.10）；图 9-1 的检流电阻 1–3 mΩ。计算：1 mΩ 时可设 8.3–50 A（RSNS = 0），3 mΩ 时 2.77–16.7 A，都含 ≥ 3.87 A 的设定。阈值精度：该表没有写，未知 | **选定**（与电量计同一颗；与 S1 相同） |
| TI BQ40Z50-R2（电池组一级，电量计兼保护与均衡，1–4 串，SMBus） | 通过：SLUSCS4C，修订 2021-04 `bq40z50` | 通过：BQ40Z50RSMR-R2 为 ACTIVE `tipage-bq40z50`；附录 Active（p.47） | 通过：LCSC C2845123，库存 9269 `lcsc-C2845123` | 1–4 串（p.1） | 通过（按标称设定值）：OLD（放电过载）阈值 −16.6 至 −100 mV（`RSNS = 1`）或 −8.3 至 −50 mV（`RSNS = 0`）（p.17），与 BQ28Z610-R1 同一范围 | 通过，未取（理由见 S2 筛选 1.7） |
| TI BQ2970x | 通过 `bq2970` | — | — | 单节（题名 “for Single-Cell Li-Ion and Li-Polymer Batteries”，p.1） | — | 不适用 2S |
| TI BQ77904/BQ77905 | 通过 `bq77905` | — | — | 3–20 串（题名，p.1） | — | 不适用 2S |
| ADI MAX17320 | **不通过**：analog.com 数据手册直链再试一次仍超时（2026-11-15），未能取得 | — | — | — | — | 不作候选（①） |
| Jauch 电池组自带 PCM（LI21700JD-50E 1s1p、LP906090JH、LP735977JH） | 通过 | 通过 | 未查 | 单节 | 见 S2 筛选 1.1 | 不取（随电池组，⑦ 不过） |

#### S2 筛选 1.3：充电器

| 型号 | ① | ② | ③ | ④ 化学体系与串数 | ⑤（所经充电器电源开关的持续额定） | 结论 |
| --- | --- | --- | --- | --- | --- | --- |
| TI BQ25798 | 通过：SLUSDV2C，修订 2026-06 `bq25798` | 通过：BQ25798RQMR ACTIVE `tipage-bq25798`；附录 Active（p.145） | 通过：LCSC C2876593，库存 7866 `lcsc-C2876593`；TI 商店有货 | 通过：“1-4 cell Li-ion batteries and Li-polymer batteries”（p.1）；2S 的 VREG 5–9.99 V（表 7-2 p.25） | 降压接在 SYS 上：电池放电经内部 BATFET，“RMS discharge current (continuously) 6 A”、“Peak discharge current (upto 1 sec) 10 A”（§6.3 p.7）；3.87 A ≤ 6 A，**通过** | **选定** |
| TI BQ25883 | 通过：SLUSDL3A，2019-02，修订 2019-04 `bq25883` | 通过：BQ25883RGER ACTIVE `tipage-bq25883`；附录 Active（p.78） | 通过：LCSC C544362，库存 1003 `lcsc-C544362` | 通过：“2-cell (2s) Li-Ion and Li-polymer”（p.1） | 有电源路径，“RMS discharging current with internal MOSFET 5 A”（p.6）；3.87 A ≤ 5 A，**通过** | 通过，未取 |
| TI BQ25887 | 通过：SLUSD89B `bq25887` | 通过：BQ25887RGER ACTIVE `tipage-bq25887`；附录 Active（p.78） | 通过：LCSC C2761614，库存 427 `lcsc-C2761614` | 通过：“2-cell (2s) Li-Ion and Li-polymer battery”（p.1） | 没有电源路径（器件对照表 “Power path：No”，p.3），系统负载直接接在电池上，放电不经充电器的开关，此项不适用，**通过** | 通过，未取 |
| TI BQ25792 | **不通过**：TI 产品页与 `ti.com/lit/ds/symlink/bq25792.pdf` 本次再试一次仍为 HTTP 404（2026-11-15），未能取得 | — | LCSC C2862876 有页面（库存 6012），但 ① 不过 | — | — | 不作候选（①） |
| TI BQ25895 | 通过 `bq25895` | 通过 | 通过 | 单节（p.1） | — | 不适用 2S（S1 的选定） |

#### S2 筛选 1.4：USB PD 受电控制器

| 型号 | ① | ② | ③ | 做法 | 结论 |
| --- | --- | --- | --- | --- | --- |
| TI TPS25730（D 型 TPS25730DREFR，内置 PPHV 开关；S 型 TPS25730SRSMR，外接 FET） | 通过：SLVSGP9，2023-10 `tps25730` | 通过：两个订购型号都为 ACTIVE `tipage-tps25730` | 通过：LCSC C22438973（DREFR，库存 1018）、C22390380（SRSMR，库存 42）`lcsc-C22438973`、`lcsc-C22390380` | 无固件：引脚电阻配置最低、最高电压与电流（表 8-3 至 8-6，p.35–37）；最高电压只能设 9、12、15、20 V（表 8-5 p.36），与 BQ25798 的 VBUS 3.6–24 V（p.7）相容 | **选定**（D 型；与 S1 相同） |
| TI TPS25750 | 通过 `tps25750` | **不通过**：两个订购型号在 TI 产品页都标 “NOT RECOMMENDED FOR NEW DESIGNS” `tipage-tps25750` | LCSC C2868209 有页面（库存 369），但 ② 不过 | — | 不作候选（②） |
| onsemi FUSB302B | 通过：Rev. 5 `fusb302b` | 通过：FUSB302BMPX 等 Active，FUSB302BVMPX 为 “Last Shipments” `onsemi-fusb302b-page` | 未查 | 只有 PD 物理层，策略由主机或微控制器固件实现 | 未取：须引入微控制器与固件（ADR-0039 决策 7、DB71 的代价），且 ③ 未查 |
| ST STUSB4500 | **不通过**：st.com 数据手册直链本次再试一次仍超时，未能取得 | — | — | — | 不作候选（①） |

另：若充电器取 BQ25883 或 BQ25887（VBUS 上限 6.2 V，p.1、p.6），TPS25730 的最高电压最低一档是 9 V（表 8-5），两者不能配用；这两颗只能用 USB Type-C 的 5 V（不经 PD 协商），写入 S2 筛选 1.7 的未取理由。

#### S2 筛选 1.5：电量计

| 型号 | ① | ② | ③ | ④ | 结论 |
| --- | --- | --- | --- | --- | --- |
| TI BQ28Z610-R1（电池组侧） | 通过 | 通过 | 通过 | 通过：“1- to 2-series cell Li-ion and Li-polymer battery packs”（p.1） | **选定**（兼保护与均衡） |
| TI BQ40Z50-R2（电池组侧） | 通过 | 通过 | 通过 | 通过：“1-series, 2-series, 3-series, and 4-series cell Li-ion and Li-polymer battery packs”（p.1） | 通过，未取 |
| TI BQ34Z100-G1（系统侧或电池组侧） | 通过：SLUSBZ5D `bq34z100` | 通过：BQ34Z100PWR-G1 等为 ACTIVE `tipage-bq34z100` | **不通过**：LCSC C179673 的型号写 “BQ34Z100PWR”（库存 0）`lcsc-C179673`，数据手册订购附录只有 BQ34Z100PW-G1、BQ34Z100PWR-G1、BQ34Z100PWR-G1G4（p.58），对应不上，不算列出 | 通过：“Supports Li-ion, LiFePO4, PbA, NiMH, and NiCd chemistries”（p.1） | 不作候选（③）；只作电量计，2S 的保护另配 |
| TI BQ27Z561-R2、BQ27441-G1 | 通过 | 通过 | 通过 | 只支持 1 串（`bq27z561` p.1 “The 1-series cell capability”；`bq27441` p.1 “Single Series Cell”） | 不适用 2S |
| ADI MAX17320 | **不通过**：analog.com 本次再试一次仍超时 | — | — | — | 不作候选（①） |

#### S2 筛选 1.6：5 V 转换器（降压）

⑤ 的算式（计算，标“计算”）：谷值限流的降压，限流时的输出电流 $I_\text{OUT(CL)} = I_\text{LIM,valley} + \Delta I_\text{L}/2 \ge I_\text{LIM,valley,min}$ ， $\Delta I_\text{L} = (V_\text{in}-V_\text{out})V_\text{out}/(V_\text{in} L f_\text{SW})$ 。低电量端：LM61460 用数据手册式 8（p.30） $f_\text{SW} \le (V_\text{INeff} - V_\text{OUT})/(V_\text{INeff}  t_\text{OFF,min,max})$ ， $V_\text{INeff} = V_\text{IN} - I_\text{OUT}(R_\text{DS(ON),HS,max} + \text{DCR,max})$ ；其余两颗用 $V_\text{IN,min} \approx V_\text{OUT}/D_\text{max} + I_\text{OUT} R_\text{DS(on)H}$ （计算，未计电感 DCR 与低侧压降项）。输入： $V_\text{in}$ = 6.0 V， $V_\text{out}$ = 5.1 V， $I_\text{out}$ = 4.1 A，η = 0.90（假设，只用于筛选；只影响电池电流，不影响降压的输出能力）。

| 型号 | ① | ② | ③ | ⑤（输出 ≥ 4.1 A） | 6.0 V 能否稳在 5.1 V | 结论 |
| --- | --- | --- | --- | --- | --- | --- |
| TI LM61460（LM61460AANRJRR） | 通过：SNVSBD5D，2019-05，修订 2022-07 `lm61460` | 通过：ACTIVE `tipage-lm61460`；附录 Active（p.51） | 通过（库存 0，照写，作代价）：LCSC C2864505 `lcsc-C2864505`；TI 商店 OutOfStock | 通过：额定输出 6 A（p.1）；低侧限流最小 6.1 A（p.6），按表 9-2 的 4.7 µH、400 kHz，6.0 V 时 $\Delta I$ = 0.41 A， $I_\text{OUT(CL)} \ge$ 6.30 A（计算）。高侧峰值限流在占空比 0 附近最小 8.9 A（p.6），占空比高于 35% 时随占空比下降（§8.3.12 p.20，图 8-12 按典型值画，在占空比 0.85–0.9 处约 8.2–8.4 A，图读数）；高占空比下的最小值：未给 | **能（按最大值计算）**：式 8，400 kHz、`tOFF_MIN` 最大 85 ns（p.7）、`RDS(ON)_HS` 最大 82 mΩ（p.6）：最低输入 5.62 V（DCR = 0），6.0 V 时 DCR 余量 94 mΩ；按 fADJ 上限 0.44 MHz（p.6）为 5.63 V、89 mΩ（计算）。频率折返时 DMAX 最小 98%（p.8）。图 9-31（VOUT = 5 V、400 kHz、Auto，典型）：0.01、3、6 A 分别约在输入 5.15、5.45、5.75 V 处进入稳压（图读数） | **选定** |
| TI TPS566238（TPS566238RQFR，连续电流模式；同一数据手册的 TPS566231 为 Eco-mode，分写，未查 ③） | 通过：SLUSDQ7B，2020-05，修订 2023-12 `tps566238` | 通过：RQFR、PRQFR 为 ACTIVE `tipage-tps566238`；附录 Active（p.26） | 通过：LCSC C5219353，库存 502 `lcsc-C5219353` | 通过：谷值限流 6.1 / 7.4 / 8.9 A（p.5）， $I_\text{OUT(CL)} \ge$ 6.1 A；额定 6 A（p.1） | **按典型值能，按最大值未能判定**：VIN / VOUT < 1.6 时频率下降、最低约 165 kHz，“can support up to 98% duty cycle”（§6.3.4 p.13）；`TOFF(MIN)` 只给典型 100 ns（p.5），`RDS(on)` 只给 25 °C 典型 20.8 mΩ（p.5）：D = 0.98 时 5.29 V，按 600 kHz 恒频 D = 0.94 时 5.51 V（计算，DCR = 0）；没有最大值，温度范围内：未知 | 通过 ⑤；低电量端未能按最大值判定，未取 |
| TI TPS56C215（TPS56C215RNNR） | 通过：SLVSD05H，修订 2025-06 `tps56c215` | 通过：RNNR、RNNT 为 ACTIVE `tipage-tps56c215`；附录 Active（p.33） | 通过：LCSC C473372，库存 1206 `lcsc-C473372` | 通过：谷值限流最小 9.775 A（ILIM-1）或 11.73 A（ILIM）（p.5） | **按 25 °C 的 tOFF 最大值与 25 °C 典型 RDS(on) 能，温度范围内未能按最大值判定**：`tOFF` 最大 310 ns 只在 25 °C 给出（p.6）；400 kHz 时 $D_\text{max}$ = 0.876，最低输入 5.85 V（计算，典型 7.8 mΩ，DCR = 0），余量 0.15 V，温度范围内的关断时间与 D-CAP3 的频率公差未给；800 kHz、1.2 MHz 时 6.81、8.15 V，高于 6.0 V（计算） | 通过 ⑤；低电量端未能按最大值判定，未取 |
| TI TPS55289（升降压） | 通过：SLVSGA9A，2022-03，修订 2022-08 `tps55289` | 通过：TPS55289RYQR ACTIVE `tipage-tps55289`；附录 Active（p.47） | **不通过**：未见列出该型号的经销商公开页面（LCSC 未列，Digi-Key 对本机返回 403）；TI 商店是制造商自营，不按 R01 ③ 的经销商计 | 未判（③ 不过） | 升降压，整个窗口都能输出 | 不作候选（③）；拓扑也不是降压 |

#### S2 筛选 1.7：选定的一套与未取的型号

**选定：**

| 类别 | 型号 | 所在一级 | 理由 |
| --- | --- | --- | --- |
| 电芯 | Jauch LI INR21700JD-50E（横握示例）、LI INR21700JD-40P（翻盖示例） | — | 与 S1 同两颗；裸电芯，过 ⑦（S2 筛选 1.1） |
| 保护与均衡 | TI BQ28Z610-R1，外接高侧 N 沟道 MOSFET 两颗、检流电阻（图 9-1 为 1–3 mΩ）与保险丝（图 9-1 有 Fuse），型号未选，未知 | 电池组 | 2 串的一级保护（p.23），内含旁路均衡（p.1、§8.3.13 p.19）；过流阈值按检流电阻判，不依赖 MOSFET 导通电阻；与 S1 同一颗，两方案的电池组侧器件相同 |
| 电量计 | TI BQ28Z610-R1（同一颗） | 电池组侧 | 同上；库仑计输入 ±100 mV（§7.11 p.7，S1 筛选 1.7），3 mΩ 时可测 ±33 A（计算） |
| 充电器 | TI BQ25798（PROG 选 2S） | 载板 | 所读的 2S 充电器中唯一既有电源路径（NVDC）又能收 PD 高压档的（BQ25883、BQ25887 只收 5 V）；BATFET 6 A 持续额定高于 3.87 A；只有 5 V 来源时也能充电（升降压） |
| PD 受电控制器 | TI TPS25730D（TPS25730DREFR） | 载板 | 无固件、引脚配置；内置 7 A PPHV 开关（p.9）；与 S1 相同 |
| 5 V 转换器 | TI LM61460（LM61460AANRJRR） | 载板，接在 BQ25798 的 SYS 上 | 所读降压中唯一按数据手册的最大值（`tOFF_MIN`、`RDS(ON)_HS`）算出 6.0 V 时仍能稳在 5.1 V 的；有 VOUT = 5 V 的压差曲线；EN 有精确阈值，可作电池欠压关断（§8.3.1 p.13） |

**未取的型号（各一句）：**

- LI INR18650JD-30P：通过筛选，但 2S1P 只有 21.6 Wh，低于 40P 的 29.6 Wh（计算，S2 P06），只作备选。
- BQ40Z50-R2：通过筛选，但 BQ28Z610-R1 已覆盖 2 串且与 S1 同一颗；BQ40Z50-R2 的 3–4 串能力用不到，接口为 SMBus，封装 32 脚（4 × 4 mm）对 12 脚（2.5 × 4 mm）。
- BQ25883：通过筛选，但 VBUS 只到 6.2 V，不能配 TPS25730，只能收 USB Type-C 5 V，输入至多 15 W（计算：5 V × 3 A），低于 20.9 W 的核算点；充电平均电流至多 2.2 A（p.6）。
- BQ25887：通过筛选，但没有电源路径（p.3），电池耗尽或取下时系统不能只靠输入运行（推理：无 SYS 脚，HIZ 时 “The battery powers up the system”，p.17），且同样只收 5 V；内含均衡（至多 400 mA，p.1）是它唯一多于 BQ25798 的一项，S2 由 BQ28Z610-R1 均衡。
- TPS25730S（SRSMR）：通过筛选，但要外接电源路径 FET，LCSC 库存 42（与 S1 同理由）。
- FUSB302B：须引入微控制器与 PD 固件，③ 未查。
- TPS566238：通过筛选，但低电量端只有典型值可算；本订购型号为连续电流模式，轻载时一直开关，Eco-mode 的 TPS566231 未查 ③；效率曲线只有 VIN = 12 V。
- TPS56C215：低电量端未能判定（见 S2 筛选 1.6）。
- TPS55289、BQ25792、BQ34Z100-G1、TPS25750、MAX17320、STUSB4500、Panasonic NCR18650GA、Molicel P45B、Jauch 各型号：见上表的不通过项；BQ2970x、BQ77904/BQ77905、BQ27Z561-R2、BQ27441-G1、BQ25895 的串数不适用 2S。

本节按选定的器件写；电芯与 S1 同三颗，参数相同。CM5 一侧的事实引 `e00-t02-sources.tsv` 的 id，与[平台一侧](#平台一侧)相同。

### S2 P01：制造商与型号

| 类别 | 制造商、型号（订购型号） |
| --- | --- |
| 电芯 | Jauch Quartz GmbH：LI INR21700JD-50E（252240，横握示例）、LI INR21700JD-40P（252386，翻盖示例）；LI INR18650JD-30P（251001）通过筛选、未取，只作备选 |
| 保护与均衡 | Texas Instruments BQ28Z610-R1（BQ28Z610DRZR-R1）；外接高侧 N 沟道 MOSFET、检流电阻、保险丝：未选 |
| 充电器 | Texas Instruments BQ25798（BQ25798RQMR） |
| PD 受电控制器 | Texas Instruments TPS25730（D 型 TPS25730DREFR；S 型 TPS25730SRSMR 分写，未取） |
| 电量计 | Texas Instruments BQ28Z610-R1（同保护） |
| 5 V 转换器 | Texas Instruments LM61460（LM61460AANRJRR；数据手册只列这一个订购型号，p.51） |

### S2 P02：数据手册与规格书

| 文档 | 文档号与版本 | 链接 | 查询日期 | SHA-256 |
| --- | --- | --- | --- | --- |
| BQ28Z610-R1 | SLUSE07B，2020-01，修订 2022-01 | https://www.ti.com/lit/ds/symlink/bq28z610-r1.pdf | 2026-11-15 | `d7506515380a903d0e911d3ce523f950c409848f7f1523874db5379d981c4da0` |
| BQ25798 | SLUSDV2C，2020-05，修订 2026-06 | https://www.ti.com/lit/ds/symlink/bq25798.pdf | 2026-11-15 | `163e45683f62f208545920e1470054b352b4a4b0cdc201e1f19fcb1007f1e222` |
| TPS25730 | SLVSGP9，2023-10 | https://www.ti.com/lit/ds/symlink/tps25730.pdf | 2026-11-15 | `fb00fbbe2e29104e0631e2b2a2869887a51965313e4e777f678fd2fe6ab6296b` |
| LM61460 | SNVSBD5D，2019-05，修订 2022-07 | https://www.ti.com/lit/ds/symlink/lm61460.pdf | 2026-11-15 | `2c8a0bf340c70aa3ac29e586146804d7651822e14bee0897f6415ee9e56be84d` |
| LI INR21700JD-50E | 无版本字段；日期 16.08.2024 | 出处表 `jauch-50e` | 2026-11-15 | `ccfe1e466ed9ef763c977e6ac74df985ca864fc196183532e2126167daf55c7e` |
| LI INR21700JD-40P | 无版本字段；日期 16.08.2024 | 出处表 `jauch-40p` | 2026-11-15 | `1875a4b5b275db10fddc19051c4b38a7898c392c4631c8c2adb8bf2be3be3eec` |
| LI INR18650JD-30P | 无版本字段；日期 20.10.2026 | 出处表 `jauch-30p` | 2026-11-15 | `c256787d4d3e9bb0803819055efb2ee4d963f95026e18a4732a8d4183cd88750` |

其余文档见[出处](#出处)。

### S2 P03：化学体系

锂离子。三颗规格书都写 “Lithium-Ion Cell”、充电电压 4.2 V（`jauch-50e`、`jauch-40p`、`jauch-30p` p.1）；正极材料：规格书未写，未知（型号中的 “INR” 是商品名，按 P03 不据此归类）。

### S2 P04：构型与电压窗口

2S（2S1P，或同一电池组内 2S2P）。电池组电压（计算）：标称 7.4 V（50E、40P，2 × 3.7 V）或 7.2 V（30P，2 × 3.6 V）；窗口：放电截止取系统截止 6.0 V（R01 ⑤，2 × 3.0 V）到满充 8.4 V（2 × 4.2 V）；电芯规格书的放电终止电压 2.5 V（三颗 p.1）对应 5.0 V（计算），并列。BQ25798 在 2S 默认 VREG 8.4 V（表 7-2 p.25），精度 −0.25% 至 +0.65%（VREG = 8.4 V，p.11），即 8.379–8.455 V（计算），两节平均每节至多 4.228 V（计算；单节的分压取决于均衡，未知）。

### S2 P05：电芯（与 S1 P05 相同）

| 项 | LI INR21700JD-50E（横握示例） | LI INR21700JD-40P（翻盖示例） | LI INR18650JD-30P（备选） |
| --- | --- | --- | --- |
| 标称容量 | 5000 mAh；18.5 Wh（计算 3.7 × 5.0） | 4000 mAh；14.8 Wh（计算） | 3000 mAh；10.8 Wh（计算 3.6 × 3.0） |
| 外形 | 21.4 × 21.4 × 70.8 mm（列表页；规格书的尺寸为图，未提取） | 21.5 × 21.5 × 70.8 mm（列表页） | 18.3 × 18.3 × 65.0 mm（列表页） |
| 重量 | 约 74 g | 约 70 g | 约 47 g |
| 持续与脉冲放电 | 标准 1C；最大持续 3C（计算 15 A；列表页 15 A）；脉冲：未知 | 标准 20 A；最大持续 45 A（80 °C 温度截止）；脉冲：未知 | 标准 600 mA；最大 20 A（80 °C 温度截止）；列表页 30 A（两值并列）；脉冲：未知 |
| 标准与最大充电电流 | 0.5C；1C（“not for cycle”） | 4.0 A；6.0 A | 0.5C；6.0 A |
| 充电截止电流 | 0.05C | 80 mA | 60 mA |
| 内阻（只作代价说明，R04） | ≤ 30 mΩ（ACIR） | ≤ 12 mΩ（ACIR） | ≤ 20 mΩ（ACIR） |
| 充电温度 | 0–+50 °C | 0–+60 °C | 0–+45 °C |
| 放电温度 | −20–+60 °C | −20–+80 °C | −20–+60 °C |
| 出处 | `jauch-50e` p.1；`jauch-liion-list` | `jauch-40p` p.1；`jauch-liion-list` | `jauch-30p` p.1；`jauch-liion-list` |

### S2 P06：两族各一种示例构型（容量、外形与重量都是计算，只计电芯，不含支架、间隙、保护板、串联连接与连接器）

| 族 | 构型 | 容量 | 外形 | 重量 | 可放的区域（按 R05，不定位置） |
| --- | --- | --- | --- | --- | --- |
| 横握（单壳） | 2S1P，LI INR21700JD-50E | 37.0 Wh（2 × 3.7 V × 5.0 Ah） | 并排 21.4 × 42.8 × 70.8 mm；或一字排开 21.4 × 21.4 × 141.6 mm | 148 g | 屏后、键后，或两端握持区（两节可分置两端，各一节，经机身串联连接）；所在区域的内部厚度至少为电芯直径 21.4 mm（计算） |
| 翻盖 | 2S1P，LI INR21700JD-40P | 29.6 Wh（2 × 3.7 V × 4.0 Ah） | 并排 21.5 × 43.0 × 70.8 mm | 140 g | 底座（键盘一半）或盖（屏幕一半）；所在一半的内部厚度至少 21.5 mm（计算） |

备选（不作示例）：翻盖 2S1P LI INR18650JD-30P，21.6 Wh、并排 18.3 × 36.6 × 65.0 mm、94 g（计算）。研究推算的量级是翻盖约 23–30 Wh、横握约 37 Wh 级（`docs/research/kyto-target/w-power-thermal.md:1396`），只作说明，不作容量目标。2S1P 与 S1 的 1S2P 用同样两节电芯，容量、外形与重量相同（计算）；差别在电压窗口、电池组电流、均衡与保护的串数。

### S2 P07：两族的串数与电池组接口；W17 三种做法

两族都是 2S，串数一致；共用的电源核心是同一颗 BQ25798（PROG 选 2S，表 7-1 p.25）、TPS25730D、LM61460，电池组侧的 BQ28Z610-R1 两族相同。电池组接口（PACK+、PACK−、I²C 的 SCL 与 SDA，可选 TS1/BTP）由电量计在电池组侧决定，两族可一致；中点（两节之间）只接到电池组内的 BQ28Z610-R1 的 VC1（图 9-1 p.23），不出电池组。W17 三种做法：(a) 一种电池组两族共用：适用与否取决于两族外壳能否容下同一外形（P06 两例的电芯不同），由两份形态 ADR 定，未知；(b) 串数与接口一致、电池组按族（研究倾向）：适用，代价是两种电池组各自的 UN 38.3 试验（P30）；(c) 两族各自独立：适用，但放弃共用核心。判断，依据 R06、P06。

### S2 P08：保护

| 级 | 器件与阈值 | 出处 |
| --- | --- | --- |
| 电芯 | 裸电芯，规格书未写电芯内的保护元件；同系列电池组的文档提到 “The cell CID”（`jauch-50e-pack` p.3），对裸电芯是否适用：未知 | `jauch-50e`、`jauch-40p`、`jauch-30p` p.1 |
| 电池组 | BQ28Z610-R1：“primary protection device”，1–2 串（p.23）；可编程的电压、电流、温度保护（p.1）；硬件 OCD −8.3 至 −50 mV（RSNS = 0）或 −16.6 至 −100 mV（RSNS = 1），SCC 44.4–200 mV，SCD1、SCD2 −44.4 至 −200 mV（RSNS = 1），各有延时设定（§7.23–7.24 p.10–11）；数据闪存的默认值（`bq28z610-trm` p.104–106）：CUV 2500 mV（恢复 3000 mV），COV（标准温度）4300 mV（恢复 3900 mV），OCC 6000 mA，固件 OCD −6000 mA（延时 6 s），OTC 55.0 °C、OTD 60.0 °C，UTC、UTD 0 °C；均衡两值并列：TRM 写 Balancing Configuration 默认 0x01，“1 = Cell balancing enabled (default)”，静置均衡（CBR）默认关（p.92），数据手册的设计示例 “Design Requirements (Default)” 写 “Cell Balancing Disabled”（p.24）；同一设计示例另写安全过压 4500 mV、关断电压 2300 mV（p.24）；各值用 BQSTUDIO 写入（p.23–24）；FET 驱动为高侧 N 沟道（p.1、§7.25 p.11）。代价（计算比较）：默认 COV 4300 mV 高于 Jauch 建议的每节 4.25 V 断开，CUV 2500 mV 低于 Jauch 的 2.75 V，要改写；固件 OCD −6000 mA 高于 3.87 A 的筛选点；串联要均衡，两份资料的默认写法不同，要确认开启；OTC 默认 55.0 °C 高于 50E 的充电温度上限 50 °C（P05），要改写，或由充电器的 TS 测温承担（BQ25798 的 TS 与 JEITA，见载板行；`jauch-50e-pack` p.2 写温度保护也可由充电器或终端设备提供），两种做法并列，未定（属于电池组与载板电路的设计，不在本提案中）；Manufacturing Status 的初值 0x0000：FET_EN 与 GAUGE_EN 默认关，FET_EN = 0 时充电与放电都被禁止，要在数据闪存中置 1（`bq28z610-trm` p.94、p.25）；2 串典型接法有保险丝与 1–3 mΩ 检流电阻（图 9-1 p.23）。均衡：内部旁路，`RCB` 最大 200 Ω（2 V < VDS < 4 V，§7.14 p.8），均衡电流由 VCx 脚的外接串联电阻定，建议 100 Ω–1 kΩ（§8.3.13 p.19），电流值：未知 | `bq28z610` |
| 电池组（制造商对自组电池组的建议） | Jauch：过充保护宜在每节超过 4.25 V 时断开；电芯电压低于 2.75 V “shall strictly be avoided”；过流与短路保护至少在超过每节最大电流时断开；只用同容量、同内阻、同荷电状态的配对电芯，温差小于 5 °C，不混批（这几条写在 LI21700JD-50E 1s1p 的文档中）；串联电池组：“it is recommended to use a cell balancing circuit which keeps each cell voltage inside the specified limits”，“Each cell voltage must be at least monitored, and the current flow must stop when exceeding any specified voltage limits”（p.2）；电芯 CID 可能在满充后持续充电或高温充电时动作，“The battery shall not be kept constantly on the mentioned max. voltage level”（p.3）。对照：BQ25798 充电终止后关 BATFET、由输入供系统（S2 P09，`bq25798` p.39），但电池降到 VREG − VRECHG（默认 200 mV）就自动再充（`bq25798` p.41–42），插着充电器时电池在 8.2–8.4 V（计算，按默认 VREG 8.4 V）；是否满足 Jauch 这一条：未知，作代价（VREG 与 VRECHG 的取值不在本提案中）。对照：BQ28Z610-R1 逐节监测并有均衡，均衡的默认写法两份资料不同（见上一行），要确认开启 | `jauch-50e-pack` p.2、p.3 |
| 载板（充电器） | BQ25798：电池过压 `VBAT_OVP` 为 VREG 的 103 / 104 / 105%（上升，p.12；VREG 8.4 V 时 8.65–8.82 V，计算）；电池放电过流 `IBAT_OCP` 最小 9.3 A（p.12）；输入 `IBUS_OCP` 7.0 / 8.0 / 9.0 A（p.9）；VAC 过压可选 26（默认）、18、12、7 V 档（p.9）；TS 测温与 JEITA、热调节与热关断、安全定时（p.1）；均衡：数据手册未写 | `bq25798` |
| 载板（5 V） | LM61460：高侧与低侧逐周期限流（§8.3.12 p.20），输出低于设定的 40% 时打嗝（`VHICCUP`，p.6）；热关断 158 / 168 / 180 °C（p.7） | `lm61460` |

单体保护板对大电流的限制：本方案不用单体 PCM（S2 筛选 1.1）。

### S2 P09：充电器（BQ25798）

1–4 节锂离子与锂聚合物（p.1）；串数由 PROG 电阻在上电时设定，2S 为 6.04 kΩ（1.5 MHz）或 8.2 kΩ（750 kHz）（表 7-1 p.25）；2S 的 VREG 可设 5–9.99 V、默认 8.4 V，ICHG 默认 1 A，VSYSMIN 默认 7 V（表 7-2 p.25）；充电电流 0.05–5 A、10 mA 步进（p.11）；输入 VBUS 3.6–24 V（§6.3 p.7；p.9），30 V 绝对最大（p.1、p.7），输入电流 0.1–3.3 A（p.12）；电源路径：NVDC，“The system keeps operating even when the battery is completely discharged or removed”，负载超过输入能力时电池补充（p.23、§7.3.8 p.39–40）；充电终止后关 BATFET，由输入供系统，“avoids having the battery continuously charged and discharged by the system load”（p.39）；接口：I²C，7 位地址 0x6B（p.53–54），INT 开漏、低有效 256 µs 脉冲（p.5），另有 QON、CE、STAT、TS 脚（p.5）；16 位 ADC（p.1；电池电压 REG3B、电流 REG33，p.58）；看门狗默认 160 s，到期时寄存器回到默认值（p.17、p.25、p.56）；外接运输模式 FET 由 SDRV 驱动，支持关断、运输与系统电源复位三种模式（§7.3.12 p.49–51）；保护见 P08。

### S2 P10：充电输入

受电方式：充电器另配 PD 受电控制器（两颗）：USB-C 座 → TPS25730D 的 VBUS_IN → 内置 PPHV 开关（`IPP_HV` 7 A；环境 ≤ 45 °C，6 A 时 ≤ 65 °C，p.9，S1 的 P10）→ BQ25798 的 VBUS（不装 ACFET1-RBFET1 时 VAC1 接 VBUS，p.5）。所请求的档位：ADCIN1 设最低、ADCIN2 设最高电压（表 8-4、8-5 p.36）；BQ25798 的 VBUS 工作上限 24 V（p.7），所以最高电压可设到 20 V。示例：最低 5 V（ADCIN1 = 0）、最高 20 V（ADCIN2 = 7），I²C 地址 0x20（表 8-3 p.35）；与 S1 相同的最低 5 V、最高 12 V（ADCIN2 = 3）也是 0x20。同一文档对 ADCIN2 的编码两种写法：表 8-5 以 5、7 表示 15、20 V（p.36），表 8-7 的例子以 4、6 表示 15、20 V（p.37），并列。电流按 ADCIN3、ADCIN4（表 8-6 p.36–37），例如工作 0 A、最大 3 A（0、1）。在设定范围内具体请求哪一档：所读页未见明文，未知（与 S1 相同）。只有 5 V 来源时：BQ25798 为升降压，VBUS ≥ 3.6 V 即可充电（p.7）；Type-C 5 V 3 A 时输入至多 15 W，不计损耗与系统负载时 2S 的充电电流至多 1.79 A（计算：15 W ÷ 8.4 V）；12 V、15 V、20 V 档 3 A 时为 36、45、60 W（计算），受 BQ25798 输入电流上限 3.3 A 限制（p.12）。死电池时表 8-3 的配置为 “AlwaysEnableSink”（p.35），“Integrated dead battery Rd”（p.1）。PD 协商由无固件的控制器完成，不需微控制器。充电口的 D+、D− 接 BQ25798 的输入类型检测还是 CM5 的 USB 2.0：归 kyto 目标全集 C19、C20（R25），本文不定。

### S2 P11：电量计（BQ28Z610-R1）

与 S1 的 P11 相同：位置电池组侧（“pack-based solution”，p.1）；接口 400 kHz I²C（p.1），地址 7 位 0x55（写 0xAA、读 0xAB，`bq28z610-trm` p.57）；另有主模式 I²C 向充电器广播充电电压与电流（p.1、p.18），与 BQ25798 是否兼容：未写，未知；TRM 写出厂固件不含广播，要用 TI 网站上的新版固件，且默认关闭（`bq28z610-trm` p.24、p.92）；化学 ID 用 BQSTUDIO 的 BQCHEM 选定（`bq28z610` p.24，设计示例为 100，LiCoO2/graphitized carbon），Jauch 三颗电芯有无匹配的化学 ID：未知；化学体系锂离子与锂聚合物（p.1）；告警输出：TS1 可作 BTP 输出，与外部测温共用该脚（表 6-1 p.3），二者取一；关断电流 0.5（典型）/2（最大）µA（p.5）。参数配置要用 PC 端工具 BQSTUDIO（§9.1 p.23）；它能否在 macOS 上运行：未查。

### S2 P12：5 V 转换与供电路径

| 项 | 值 | 出处 |
| --- | --- | --- |
| 路径 | 电芯（2S）→ BQ28Z610-R1 所控的高侧 FET（电池组 PACK+）→ BQ25798 的 BAT → 内部 BATFET（`RBATFET` 典型 11 mΩ，p.12）→ SYS → LM61460 的 VIN → 5 V → CM5 的 5 V 脚 77、79、81、83、85、87 与载板 5 V 负载。插着充电器时：VBUS → BQ25798 升降压 → SYS → LM61460 | 接法（本方案）；`bq25798` p.5–6、§7.3.8 p.39；cm5-ds 表 4 p.19 |
| 拓扑 | 同步降压 | `lm61460` p.1 |
| 输入电压窗口 | LM61460：启动后 3.0–36 V（p.4），启动需 3.95 V（`VIN_OPERATE`，p.5）。本方案在 LM61460 输入端：只有电池时为电池电压减 BATFET 与电池组通路的压降（6.0–8.4 V 减压降，计算）；插着充电器时 SYS 由 BQ25798 调节：电池低于 VSYSMIN 时 7.12 / 7.2 / 7.52 V（2S，p.10），充电停止且电池 8.4 V 时 8.44 / 8.60 / 8.77 V（p.10），都在 LM61460 范围内（计算比较） | `lm61460`；`bq25798` |
| 低电量端（6.0 V）能否稳在 5.1 V | 能（按最大值计算）：式 8（p.30）在 400 kHz、`tOFF_MIN` 最大 85 ns、`RDS(ON)_HS` 最大 82 mΩ 时，5.1 V、4.1 A 的最低输入 5.62 V（DCR = 0），6.0 V 时 DCR 余量 94 mΩ；5.1 V、5.0 A 时 5.69 V、62 mΩ；fADJ 上限 0.44 MHz 时 5.63 V、89 mΩ（计算）。频率折返时 `DMAX` 最小 98%（p.8，系统特性，按典型应用电路，“not tested in production”）。图 9-31（VOUT = 5 V、400 kHz、Auto，典型）：0.01、3、6 A 时约在输入 5.15、5.45、5.75 V 处进入稳压（图读数）；数据手册另写 “0.4-V dropout with 4-A load (typical)”（p.1）与 `VDROP1` 0.4 V（25 °C）、0.55 V（125 °C）（VOUT = 3.3 V、4 A，未计 DCR，p.8）。电池到 LM61460 的通路压降：BATFET 0.043 V（计算：3.87 A × 11 mΩ，典型）；电池组 FET 与检流电阻（1–3 mΩ 时 3.9–11.6 mV，计算）的合计：FET 未选，未知 | `lm61460` p.1、p.6–8、p.30、p.38；`bq25798` p.12；`bq28z610` 图 9-1 |
| 输出电压精度 | `VFB` 初始精度 ±1%（VIN 3.3–36 V，FPWM，p.6），VREF 标称 1 V（p.30）；5.1 V 设定时 5.049–5.151 V（计算，未计分压电阻公差与负载调整）；RFBT 100 kΩ 时 RFBB 24.39 kΩ（计算，式 3 p.20）；在 CM5 的 4.75–5.25 V 之内（计算比较） | `lm61460`；cm5-ds 表 4 |
| 电流能力 | 额定 6 A（p.1）；按低侧限流最小 6.1 A，6.0 V 时 ≥ 6.30 A、8.4 V 时 ≥ 6.63 A（计算，4.7 µH、400 kHz，表 9-2 p.29）；温度：图 9-2（p.29；400 kHz、VOUT = 5 V、PCB RθJA = 25 °C/W、VIN = 13.5、16、24 V）给最大环境温度与输出电流的关系，没有 6–8.4 V 输入的曲线，读数从略 | `lm61460` |
| 限流方式 | 逐周期：高侧峰值（随占空比下降，图 8-12）与低侧谷值（超过时延长周期），打嗝（§8.3.12 p.20–21）；没有可设的输出限流 | `lm61460` |
| 效率曲线 | 图 9-11、9-12（VOUT = 5 V、400 kHz，VIN = 8、13.5、24 V）、图 9-13–9-16（1 MHz、2.1 MHz）（p.35）；表值 “Typical 400-kHz efficiency” 95%（VOUT = 5 V、IOUT = 4 A，VIN = 13.5 V，p.8）。6.0 V 输入或 5.1 V 输出的曲线：没有。参考：VIN = 8 V、4 A 约 95–96%（图 9-12，图读数，只作参考，不作 ⑤ 的效率） | `lm61460` |
| 关断时 | EN 低于 `VEN_WAKE` 0.4 V 进入关断，0.6 µA 典型（§8.3.1 p.13；`ISD` 0.6 / 6 µA，25 °C，p.5）；EN 须低于阈值超过 28 µs 才确实关断（p.13）；输出放电功能：未见描述，未知；降压关断时高侧开关断开，输入不经开关送到输出（推理，由拓扑） | `lm61460` |
| 与 S1 的接法对照（推理，由接法推出） | 降压接在 SYS 上通过 ⑤（BATFET 6 A），所以没有“绕过充电器电源开关”的接法分叉；电池耗尽、电池组保护断开或取下时，插上充电器 SYS 仍由输入供电（p.23），5 V 可用；充电终止后系统由输入供电、不对电池涓流（p.39） | `bq25798` |
| 外部电源要求 | CM5 与 CM5IO 的产品简介写外部电源须为 IEC 62368-1 的受限电源或 PS2（cm5-brief p.5、cm5io-brief p.4）；本方案 5 V 的限流方式是 LM61460 的逐周期限流与打嗝，是否满足：不判断（R13） | cm5-brief；cm5io-brief |

### S2 P13：电池侧电流（R12 的两点，计算）

算式 $I_\text{bat} = P_\text{out} / (\eta V_\text{bat})$ 。LM61460 在这两点（6.0–7.4 V 输入、5.0–5.1 V 输出）的效率：数据手册没有（P12），**未知**；表中各格是 η = 1 时的电流（计算；任何 η < 1 都更大，所以是下界），η 未知；只有 R01 ⑤ 的一点（20.9 W、系统截止）另给筛选值（η = 0.90，假设，只用于筛选，R12）。BQ25798 BATFET 与电池组通路的损耗另计，未计入。

| 点 | V_bat = 6.0 V（系统截止） | 7.2 V（30P 标称） | 7.4 V（50E、40P 标称） |
| --- | --- | --- | --- |
| 20.9 W（5.1 V、4.1 A） | ≥ 3.48 A；筛选值 3.87 A | ≥ 2.90 A | ≥ 2.82 A |
| 25 W（5 V、5 A，cm5-brief，只作对照） | ≥ 4.16 A | ≥ 3.47 A | ≥ 3.37 A |

对照：电芯持续放电 50E 15 A（计算）、40P 45 A、30P 20 A 或 30 A（P05），2S1P 时每节电流等于电池组电流，2S2P 时每节分得一半（计算）；保护的过流检测可设到高于本表各点（硬件 OCD 在 1–3 mΩ 时 2.77–50 A（RSNS = 0）或 5.53–100 A（RSNS = 1），计算，P08；精度未知；固件 OCD 以 mA 设定，`bq28z610-trm` p.104）；BQ25798 BATFET 持续 6 A、1 s 峰值 10 A（p.7），`IBAT_OCP` 最小 9.3 A（p.12）；LM61460 输出 5 A 时仍在额定 6 A 之内（p.1）；电池组连接器额定：未选，未知。

### S2 P14：CM5 的官方供电要求

与 S1 的 P14 相同：

- 上电条件：5 V 单调上升到至少 4.75 V 并保持；5 V 高于 4.75 V 且 `PMIC_EN` 升起后开始上电；5 V 之前任何引脚不得带电（cm5-ds §3.1 p.15）。
- 5 V 输入范围 4.75–5.25 V，脚 77、79、81、83、85、87（cm5-ds 表 4 p.19）。
- 迁移白皮书：“Power supply designs should budget for 5V up to 2.5A”（cm5-tr p.6；数据手册附录 B.3 p.35同义）。
- 产品简介：“Single +5V PSU input supports USB PD for up to 5A @ 5V”（cm5-brief RP-008181-DS-13 p.3）。
- 这些额定值不是整机耗电：预算写 “should budget for”，PD 一行写可请求的电源能力；耗电 “depends on the tasks being run”，表 9 只给典型值（cm5-ds §3.3 p.15、§4.3.3 p.26）。

链接与版本见 `e00-t02-sources.tsv` 的 cm5-ds（RP-008180-DS-7）、cm5-tr（RP-008924-WP-1）、cm5-brief（RP-008181-DS-13）。

### S2 P15：载板 5 V 负载

与 S1 P15 相同（负载一侧与方案无关）：

| 负载 | 标称电流 | 出处 |
| --- | --- | --- |
| 横握产品屏：原生 1，Raspberry Pi Touch Display 2 – 5″ | 背光 5 V 250 mA；TFT 3.3 V 55 mA（经 DSI 座来还是由 5 V 变换：未知）；1.4 W | landscape-proposals：`docs/proposals/kyto-screen-landscape.md:104–105`（casxi-build@128cadd） |
| 横握产品屏：原生 2，Newhaven NHD-6.8-4801280AF-ASXP(-CTP) | 不在 5 V 上：VDD 3.3 V 55 典型 / 72 最大 mA、背光 18 V 170 mA、触摸 3.3 V 12 mA，由载板变换；折到 5 V 的电流：未知（变换器未选） | 同上 `:129–130` |
| 横握产品屏：HDMI，Newhaven NHD-5.0-HDMI-N-RSXP(-CTU) | 模块输入 5.0–7.0 V；5 V 时 560 典型 / 590 最大 mA | 同上 `:154–155` |
| 横握键盘：分立 USB（RP2040） | 未知（提案写“键盘固件运行时：未知”） | `docs/proposals/kyto-keyboard-landscape.md:137` |
| 横握键盘：分立 I²C（TCA8418） | 不在 5 V 上：VCC 1.65–3.6 V，10 µA（振荡器关）至 153 µA（按 1 键，1 MHz，3.6 V） | 同上 `:161` |
| 横握键盘：模组（KeebDeck Basic） | 未知（提案写“标称电流与待机电流：未知”） | 同上 `:209` |
| 翻盖的屏与键盘 | 未知（翻盖的屏与键盘提案未合入） | R09 |
| 风扇 | 未知（风扇未选，kyto 目标全集「装配与散热」） | R09 |
| 对外 USB 口 | 未知（ADR-0041 决策 29：横握至少两个、翻盖至少一个口，额度由「调试与扩展接口」写明）；参考（CM5IO）：两个 USB 3.0 口合计约 1.2 A（cm5io-ds §2.3、§3.4），设计文件的 AP22653W6 与 R12 15 kΩ 按制造商数据典型 1.735 A，两值并列 | ADR-0041 决策 29（`docs/decisions/0041-kyto-long-term-plan.md:186`）；`cm5io-ds` §2.3、§3.4；`cm5io-kicad`；`ap22653` p.5 |
| 其余 | 未知 | — |

合计（计算，与 2.5 A 预算相加，只计已知项；未知项不计，所以都是下界）：

| 横握屏 | 不含 USB 参考 | 含 1.2 A 参考 | 含 1.735 A 参考 |
| --- | --- | --- | --- |
| 原生 1（背光 0.25 A） | 2.75 A | 3.95 A | 4.49 A |
| 原生 2（5 V 一侧未知） | 2.50 A | 3.70 A | 4.24 A |
| HDMI（0.56 / 0.59 A） | 3.06 / 3.09 A | 4.26 / 4.29 A | 4.80 / 4.83 A |

对照（计算比较）：LM61460 额定 6 A、按最小限流 ≥ 6.30 A（P12），高于上表各值；含 1.2 A 参考时 HDMI 屏一行、含 1.735 A 参考时三行都超过 R01 ⑤ 的 4.1 A 核算点；未知项不计，所以都是下界。

### S2 P16：对外 USB 口的电流由谁限

本方案的 LM61460 只有整路的逐周期限流（P12），不分口限流；对外 USB 口要由 CM5 的 `VBUS_EN`（脚 111，高有效，RP1 GPIO42 驱动；关机时拉低）所控的外部限流开关限流（cm5-ds §2.4.1 p.8、表 4 p.20；cm5io-ds §3.5 p.6），器件未选，额度未知。CM5 资料的三种写法并列：迁移白皮书 “usb_max_current_enable is always 1 on CM5; the IO board design should take the total USB current required into consideration”（cm5-tr p.6）；Compute Module 文档写 CM5IO 接 5 V 3 A 电源时 “600 mA peripheral limit”（rpi-docs `compute-module/introduction.adoc:237`）；CM5IO 数据手册写两个 USB 3.0 口合计约 1.2 A（cm5io-ds §2.3）。

### S2 P17：CC 是否接到 CM5；PSU_MAX_CURRENT

与 S1 的 P17 相同：CC 不接到 CM5：USB-C 座的 CC1、CC2 接 TPS25730（充电），CM5 的脚 94、96 不接（本方案接法；CM5 的 PD 受电在模块上，cm5-ds 表 4 p.20）。CC 不接时 PSU_MAX_CURRENT 的官方写法并列：EEPROM 文档标 “Raspberry Pi 5 only”，并写它让固件 “skip USB power-delivery negotiation”（rpi-docs `eeprom-bootloader.adoc:628–630`）；CM5IO 数据手册对 CM5IO 写加 `PSU_MAX_CURRENT=5000` 可关掉电源不足 5 A 的警告（cm5io-ds §2.1 p.5）；`/chosen/power` 的 `max_current` 写台式电源要定义 `PSU_MAX_CURRENT`（rpi-docs `configuration/reference.adoc:1066`，该节标 “Raspberry Pi 5 only”）。须不须写由选型 ADR 与 W16 定；写 EEPROM 须负责人授权，本任务不写。CC 不接时 CM5 固件的行为：官方资料未写，未知。

### S2 P18：电源按钮与使能

- `PWR_Button`（脚 92，内部 10 kΩ 上拉到 5 V）：按钮一端接该脚、一端接地，与 CM5IO 的 SW1 相同（cm5-ds 表 4 p.19；cm5io-kicad `CM5_GPIO.kicad_sch:20117`）。关机时短拉开机；运行中经 BCM2712 的 GPIO20（低有效）作 KEY_POWER 事件交给操作系统；长拉由 PMIC 强制关机，时长两值：“more than 5 seconds”（cm5-ds 表 3）、“7 seconds”（cm5-tr p.4）（`docs/architecture/hardware-platform.md:30`；linux-cm5 `bcm2712-rpi-cm5.dtsi:385–398`，参考）。
- `PMIC_EN`（脚 99，内部 100 kΩ 上拉到 5 V）：拉低即关，宜只在操作系统关机后拉低（cm5-ds 表 3 p.14、表 4 p.20）；由载板以开漏拉低，krepi 不驱动它（`plans/krepi-target-scope.md:314`）。
- 所需的电源控制逻辑与能否不用微控制器：**做法甲（不撤 5 V）**：电池组保护闭合时 LM61460 常开（EN 接 VIN 或接电池欠压分压），关机后靠 `POWER_OFF_ON_HALT=1`（CM5 默认）使 PMIC 进入 STANDBY（rpi-docs `eeprom-bootloader.adoc:60–69`），不需额外逻辑，不需微控制器。**做法乙（关机后撤 5 V 或拉低 `PMIC_EN`）**：需一个由按钮置位、由“关机已完成”信号（P22）复位的锁存，去驱动 LM61460 的 EN（上升阈值 `VEN` 1.263 V 典型，表中偏差 ±5%，正文写 “8.1% tolerance”，两值并列；回差为 `VEN` 的 24 / 28 / 32%；低于 0.4 V 为关断；须低于阈值超过 28 µs，p.5、§8.3.1 p.13）或拉低 `PMIC_EN`；可用分立电路做（器件未选），不必用微控制器；用微控制器时按 ADR-0039 决策 7 与 DB71 写为代价。按钮若同时接到载板的锁存，接到 CM5 一侧须保持开漏，CM5 断电时不得给该脚加电压（cm5-ds §3.1、§4.2.1）。
- 充电器一侧另有的硬件动作（只记，不作电源按钮）：BQ25798 的 QON 拉低 `tRST`（典型 10 s）时关外接运输模式 FET `tRST_SFET`（典型 350 ms）再接通，作系统电源复位；拉低 `tSM_EXIT`（典型 1 s 或 15 ms）退出运输模式（§7.3.12 p.50–51）。前者不经操作系统关机，属硬断电，与 cm5-ds §3.2 的“先关操作系统”不同，只能作故障时的复位手段（判断）。

### S2 P19：插拔充电器与 PD 重新协商时 5 V 轨是否保持

保持（按接法与数据手册的电源路径说明推出，推理）：5 V 由接在 SYS 上的 LM61460 供给；BQ25798 为 NVDC，输入不足或断开时电池经 BATFET 补充系统（“battery supplement mode”，p.1、§7.3.8.2 p.40），“The system keeps operating even when the battery is completely discharged or removed”（p.23）。插拔充电器或 TPS25730 重新协商时 SYS 的过渡（压降与时长）：数据手册未给，未知；只要 SYS 不低于 LM61460 的最低输入（4.1 A 时 5.62 V 加 DCR 项，计算，P12），5 V 不受影响。补充模式的退出：“The BATFET turns off to exit supplement mode when the battery is below battery depletion threshold”（p.40），该阈值的数值：未查到，未知。BQ25798 的 backup 模式（外接 ACFET1-RBFET1，p.37–38）保持的是 PMID 而不是 SYS，本方案不用。Raspberry Pi 文档的通用 NOTE（CM5 掉电时重新协商可能使其启动）针对 CM5 自己经 CC 受电的接法（rpi-docs `power-supplies.adoc:13–15`），本方案 CC 不接 CM5，是否适用：未知（与 S1 相同）。

### S2 P20：按键关机的信号顺序

1. 运行中短按 → `PWR_Button` 低 → GPIO20 的 KEY_POWER（`docs/architecture/hardware-platform.md:30`）；运行中固件是否另有动作：未核对（`docs/architecture/hardware-platform.md:40`）。
2. krepi 电源服务保存文档、停服务，经 PSCI SYSTEM_OFF 交固件关断（`plans/krepi-target-scope.md:314`）；`POWER_OFF_ON_HALT` 在 CM5 上默认 1，PMIC 进入 STANDBY（rpi-docs `eeprom-bootloader.adoc:60–69`）。
3. 载板判断关机已完成（P22 的任一方式）。
4. 做法甲：到此为止，5 V 与 `PMIC_EN` 都不动。做法乙：载板拉低 `PMIC_EN`（最低功耗），或撤 5 V（LM61460 EN 低于阈值超过 28 µs，P18）；数据手册把两者写作二选一，两者都做时的先后：未知（cm5-ds §3.2 p.15）。
5. 再上电：做法甲，短按 `PWR_Button`（“power on from previous software powered off state”，cm5-ds 表 4）；做法乙，按钮先置位锁存使 LM61460 软启动（`tSS` 3.5 / 5 / 7 ms，p.7）、5 V 单调升到 ≥ 4.75 V，再使 `PMIC_EN` 升起（内部上拉随 5 V 升起，或载板释放）（cm5-ds §3.1）。LM61460 软启动是否单调：数据手册写 “monotonic” 的位置：未查，未知。

### S2 P21：低电量关机的信号顺序

1. 电量计告警：BQ28Z610-R1 经 I²C 的剩余电量与电压（krepi 轮询），或 TS1 的 BTP 输出接 CM5 的一个 GPIO 中断（与外部测温二者取一，P11）；告警阈值的数据闪存项见 `bq28z610-trm`，本提案不设定。另可读 BQ25798 的 ADC（REG3B 电池电压、REG33 电池电流，p.58）；ADC 开着时只有电池的静态电流为 540 µA（典型，p.8），关着时 17 µA（P24）。
2. krepi 保存与服务停止、SYSTEM_OFF（同 P20 第 2 步）。
3. CM5 断电：同 P20 第 3–4 步。
4. 后备（krepi 未能完成时）：(a) LM61460 的 EN 接电池分压作精确欠压关断，数据手册写这种接法可 “reducing the occurrence of deep discharge of a battery power source”（§8.3.1 p.13，式 1）；阈值与回差未定，不在本提案中。这是硬断 5 V，不经操作系统，只作后备（判断）。(b) 电池组保护的过放断开（CUV 默认 2500 mV、延时 2 s，`bq28z610-trm` p.104；要按 Jauch 的 2.75 V 改写，P08）；BQ28Z610 进入 SHUTDOWN 的电压可设，例 2300 mV（p.24），SHUTDOWN 时 “The device is completely disabled”（p.21），此时 CHG、DSG FET 的状态：此处未写，未知（与 S1 相同）。不设 (a) 时，电池低于约 5.6 V（计算，P12）后 5 V 会掉出稳压，低于 CM5 的 4.75 V 前没有受控关断（推理）。
5. 再上电：插上充电器后，BQ25798 在电池低于 VSYSMIN 时把 SYS 调在约 7.2 V（p.10、§7.3.8.1 p.39），5 V 可由输入供给（推理）；电池组保护已断开时，PACK 电压高于启动电压 2.05 / 2.25 / 2.45 V（BQ28Z610 p.4）唤醒电量计，BQ25798 先以涓流与预充（`VBAT_SHORT` 2.06 / 2.25 V，p.12）恢复电池；CM5 随后按 P20 第 5 步。

### S2 P22：PMIC_EN、PWR_Button 与 5 V 切断的先后；载板判断关机已完成

与 S1 的 P22 相同：

- 先后：先关操作系统，再撤 5 V 或拉低 `PMIC_EN`（二选一，cm5-ds §3.2）；`PMIC_EN` 只宜在关机后拉低（cm5-ds 表 3）；上电时先 5 V、后 `PMIC_EN`（cm5-ds §3.1）；断电或关机时任何引脚不得有外部电压（cm5-ds §4.2.1）。
- 判断关机已完成的可选方式（依据）：`LED_nPWR`（脚 95，3.3 V 低有效，须缓冲）“When the board is powered but shut down, the LED lights up”（cm5-ds §2.10 p.13）；`CM5_3.3V`（脚 84、86）在断电或 `PMIC_Enable` 拉低时关闭（cm5-ds 表 4、§3.4），且 `POWER_OFF_ON_HALT=1` 时 halt 关掉 PMIC 的全部输出（rpi-docs），可作掉电判据；`VBUS_EN`（脚 111）“When CM5 is shutdown, the VBUS_EN is pulled low”（cm5io-ds §3.5 p.6）。三者的时序数值归 W16，不写。

### S2 P23：到 CM5 的信号与 krepi 需要的驱动

| 信号或总线 | 器件 | 到 CM5 | krepi 需要的驱动 |
| --- | --- | --- | --- |
| I²C | BQ25798（0x6B，p.54）、BQ28Z610-R1（7 位 0x55，`bq28z610-trm` p.57）、TPS25730（0x20，可选，只读状态） | CM5 的一条 I²C（经 RP1 的 I²C 控制器；哪一条由载板设计定），上拉到 `CM5_3.3V`，使 CM5 断电时总线不带电（cm5-ds §2.9、§4.2.1） | RP1 I²C 控制器驱动；BQ25798 寄存器驱动（充电状态 REG1C、ADC、故障、看门狗；与 S1 的 BQ25895 地址与寄存器表都不同）；BQ28Z610 的命令集驱动（命令见 `bq28z610-trm`） |
| 中断 | BQ25798 INT（开漏，低有效 256 µs 脉冲，p.5）；BQ28Z610 TS1/BTP（可选）；TPS25730 CAP_MIS（开漏，可选，p.5）；LM61460 PGOOD（开漏，可选，p.6–7） | RP1 的 GPIO 输入，上拉到 `CM5_3.3V` | RP1 GPIO 与中断驱动 |
| 电源键 | `PWR_Button` | 脚 92 → BCM2712 GPIO20（`docs/architecture/hardware-platform.md:30`） | BCM2712 GPIO 按键事件 |
| 关机交接 | — | PSCI SYSTEM_OFF（`plans/krepi-target-scope.md:314`） | 固件调用 |
| 载板一级的关断与运输模式脚（不到 CM5） | LM61460 EN（`VEN` 1.263 V，关断低于 0.4 V，p.5、p.13）；BQ25798 QON 与 SDRV（运输模式、关断模式与系统电源复位，§7.3.12 p.49–51；关断与运输模式也可经 I²C 的 SDRV_CTRL 进入，只能在没有输入时进入，p.49）；BQ25798 CE（低有效充电使能，p.5） | 由做法乙的锁存或按钮驱动（P18），不接 CM5 的引脚；经 I²C 写 SDRV_CTRL 时由 krepi 发出 | 写 SDRV_CTRL 的寄存器驱动（含在 BQ25798 驱动中）；是否由 krepi 进入运输模式：由选型 ADR 定 |

### S2 P24：关断、软件关机与 RTC 保持三种状态的标称电流

都是典型值（cm5-ds §3.3 p.15、表 9 p.26–27）：关断（`PMIC_ENABLE < 0.4 V`，Ishutdown）1.3 mA；软件关机（`PMIC_ENABLE > 2 V`，Ishutdown）3 mA；RTC 保持（IVBAT）Vin = 0 V 时 6 µA、Vin = 5 V 时 1.7 µA。软件关机对应哪一种 `POWER_OFF_ON_HALT`：未知。本方案在 CM5 之外的待机项（只列出处中的值，不合计）：LM61460 不开关时 `IQ_VIN` 9 / 18 µA（VBIAS = 5 V，p.5），空载 Auto 模式 VOUT = 5 V 时 10 µA（典型，p.8），EN = 0 时 `ISD` 0.6 / 6 µA（25 °C，p.5）；BQ25798 只有电池、ADC 关时 17 / 24 µA，ADC 开时 540 µA（典型），运输模式 11 / 16 µA，关断模式 0.5 / 0.7 µA（都在 VBAT = 8 V，p.8）；BQ28Z610 SHUTDOWN 0.5 / 2 µA（p.5）。

### S2 P25：RTC 后备（VBAT）

VBAT（脚 76）2.5–3.5 V、典型 3 V；Vin = 0 V 时 6 µA、Vin = 5 V 时 1.7 µA（cm5-ds 表 4、表 9）；表 3 写它为 RTC 提供后备，“so that it can keep time even when the board is off”，§3.1 写 5 V 之前任何引脚不得带电，按 R17 两句并列。

- **做法 (a) 主电池经稳压器给 VBAT（研究倾向）：** 本方案电池窗口 6.0–8.4 V，满充 8.4 V 高于上限 3.5 V，须稳压（计算比较）；稳压器的输入须承受 8.4 V，接在 SYS 上时须承受 8.77 V（BQ25798 p.10，计算比较）；电池在 6.0 V 时距 3.5 V 有 2.5 V 余量，S1 中“压差须 ≤ 0.5 V”的约束在 S2 不出现（计算）；稳压器型号未选，静态电流未知。稳压器接在电池组保护 FET 之后时，过放断开、运输模式（BQ25798 的外接运输模式 FET 断开时，接在 SYS 一侧的同样失电）或取下电池组后失电，要重新校时（DB90 的代价）；接在 FET 之前时，保护断开后仍从电芯取电，与过放保护的目的相抵（推理，与 S1 相同）。
- **做法 (b) CR2032 一类纽扣电池：** 与 CM5IO 相同，BT1 正极直接接脚 76（cm5io-kicad；cm5io-ds §2.4），寿命 “> 3 years”（cm5-ds 表 3）与 “up to 5 years”（cm5io-ds §2.4）两值并列；多一个电池座与警示位置，对外分发按 UL 4200A（原文未读）；装在设备中的纽扣电池不在试验概要的提供义务之内（cfr-173-185 (a)(3)）。

### S2 P26：与 krepi/0.1/F01/T05 D1 六项的对应

| 项 | 本方案由什么提供 |
| --- | --- |
| 电量 | BQ28Z610-R1，经 I²C（命令集见 `bq28z610-trm`）；BQ25798 的 ADC（REG3B、REG33）可作电压与电流的补充读数 |
| 充电状态 | BQ25798 的 REG1C_Charger_Status_1 中 CHG_STAT[2:0]（p.43、p.87）经 I²C，INT 脉冲提示变化（p.5、p.48）；PD 协商结果可选经 TPS25730 的 I²C 或 CAP_MIS |
| 背光 | 见产品屏提案（不属本方案的器件） |
| 自动休眠 | 本方案器件无关；按 `plans/krepi-target-scope.md:314`，截至 2026-11-11 未见官方文档说明 BCM2712 支持挂起到内存，只能是 CPU idle 加关屏，或关机、待机后由电源键或 RTC 闹钟唤醒（重新启动） |
| CPU 空闲 | 不适用 |
| 低电保存关机 | 电量计告警（P21 第 1 步）→ krepi 保存与停止 → SYSTEM_OFF → 载板按 P22 判断后撤 5 V 或拉低 `PMIC_EN`；LM61460 EN 的电池欠压关断与电池组过放保护为后备 |

### S2 P27：定容量与续航之前要实测的项；续航算式

| 项 | 测什么 | 在哪块板上测 |
| --- | --- | --- |
| 空闲 | CM5 5 V 输入电流；LM61460 输入（SYS）电流与电池电流 | CM5 与官方 CM5 IO Board（5 V 台式电源）；电源原型板（2S 电池、BQ28Z610、BQ25798、LM61460） |
| 计算负载 | 同上，满载与降频前后 | 同上 |
| 显示与外设 | 所选屏、键盘、对外 USB 的 5 V 电流 | 电源原型板接所选样件 |
| 风扇与温度和降频 | 风扇电流；SoC 温度与降频时的功率；LM61460、BQ25798 与电池组的温升 | 电源原型板加外壳样件 |
| 关机与唤醒 | P24 三种状态与本方案待机项的合计；做法甲与做法乙的差别 | 电源原型板 |
| 降压效率与低电量端 | 5.1 V 输出、SYS 6.0–8.4 V、各负载电流下的效率（数据手册没有该曲线）；6.0 V 附近的输出电压与频率折返 | 电源原型板 |
| 均衡 | 两节的电压差与均衡电流（外接电阻定） | 电源原型板 |

实测归 kyto 目标全集「电源原型与测量」，0.1 不测。续航算式（不写数值；输入都待测或待选）：

- 横握： $t_\text{L} = \dfrac{n_\text{s} \cdot n_\text{p} \cdot C_\text{cell} \cdot V_\text{nom,cell} \cdot k}{\big(P_\text{CM5} + P_\text{scr} + P_\text{kbd} + P_\text{fan} + P_\text{USB} + P_\text{other}\big)/\eta_\text{buck} + P_\text{path} + P_\text{stby}}$ ，示例构型 $n_\text{s} = 2$ 、 $n_\text{p} = 1$ 、 $C_\text{cell} = 5.0$ Ah、 $V_\text{nom,cell} = 3.7$ V（P06）。
- 翻盖：同式，示例构型 $n_\text{s} = 2$ 、 $n_\text{p} = 1$ 、 $C_\text{cell} = 4.0$ Ah、 $V_\text{nom,cell} = 3.7$ V（P06）。

$k$ 为从满充到 6.0 V 截止可用的能量比例（未知，待测）， $\eta_\text{buck}$ 为该负载与 SYS 电压下 LM61460 的效率（未知，待测）， $P_\text{path}$ 为 BATFET 与电池组 FET、检流电阻的导通损耗（ $I^2R$，器件未选，待测）， $P_\text{stby}$ 为 P24 所列的载板待机项（待测）。

### S2 P28：CP-2：渠道、样件与开箱核对

查询日期 2026-11-15；页面副本的 SHA-256 见[出处](#出处)；单价为美元；LCSC 与 TI 商店的标称交期都未见，写“未知”，Digi-Key 写制造商标准交期；经销商的授权状态未查（R01 ③ 不作条件）。Digi-Key 的三页由负责人 2026-11-15 在浏览器中存为 PDF（本机的访问被站点拦截，第 43 批，`decisions-43`）。TI 商店价格的阶梯为页面 `tieredPriceList`，库存状态为页面 schema.org 的 `availability`。

| 器件（订购型号） | 渠道 | 库存 | 最小订购量 | 单价区间 | 交期 |
| --- | --- | --- | --- | --- | --- |
| BQ25798RQMR | LCSC C2876593 | 7866 | 1（整盘 3000） | 1+ 2.8938 至 1000+ 1.7492 | 未知 |
| 同上 | TI 商店 | InStock | 未知 | 1–99 5.038；100–249 4.107；250–999 3.229；1000+ 2.738 | 未知 |
| BQ28Z610DRZR-R1 | LCSC C2876556 | 214 | 1（整盘 3000） | 1+ 2.8611 至 1000+ 1.5579 | 未知 |
| 同上 | TI 商店 | DRZR OutOfStock；DRZT（250 小盘）InStock | 未知 | DRZR 1–99 3.286 至 1000+ 1.786；DRZT 1–99 4.988 至 1000+ 2.711 | 未知 |
| TPS25730DREFR | LCSC C22438973 | 1018 | 1（整盘 3000） | 1+ 3.4277 至 1000+ 2.2312 | 未知 |
| 同上 | TI 商店 | OutOfStock | 未知 | 1–99 3.44 至 1000+ 1.703 | 未知 |
| LM61460AANRJRR | LCSC C2864505 | 0 | 1（整盘 3000） | 1+ 1.1811；10+ 1.153；30+ 1.1332；100+ 1.115 | 未知 |
| 同上 | TI 商店 | OutOfStock | 未知 | 1–99 4.262；100–249 3.474；250–999 2.731；1000+ 2.316 | 未知 |
| 电芯 LI INR21700JD-50E | Digi-Key 1908-LIINR21700JD-50E5.0AH-ND `dk-50e` | In-Stock: 1,252 | 1（价格表自 1 起；制造商标准包装 50，p.4） | 1：14.90；10：12.39；50：10.8942；100：10.3078；250：9.58156；500：9.18124 | Manufacturer Standard Lead Time 28 Weeks |
| 电芯 LI INR21700JD-40P | Digi-Key 1908-LIINR21700JD-40P4.0AH-ND `dk-40p` | In-Stock: 1,834 | 1（价格表自 1 起；制造商标准包装 50，p.4） | 1：13.91；10：11.569；50：10.1728；100：9.6252；250：8.94688；500：8.50 | 28 Weeks |
| 电芯 LI INR18650JD-30P | Digi-Key 1908-LIINR18650JD-30P3.0AH-ND `dk-30p` | In-Stock: 1,120 | 1（价格表自 1 起；制造商标准包装 50，p.4） | 1：11.20；10：9.311；50：8.187；100：7.746；250：7.19992；500：6.8129；1000：6.65706 | 28 Weeks |
| BQ28Z610 的外接 MOSFET、检流电阻、保险丝；BQ25798 与 LM61460 的电感；做法乙的锁存 | 未选 | — | — | — | — |

未取的型号的快照（只作比较输入）：TPS566238RQFR LCSC C5219353 库存 502、1+ 1.0956 至 1000+ 0.6554，TI 商店 RQFR OutOfStock、PRQFR InStock，1–99 1.17 至 1000+ 0.474；TPS56C215RNNR LCSC C473372 库存 1206、1+ 1.3035 至 1000+ 0.7064；BQ40Z50RSMR-R2 LCSC C2845123 库存 9269、1+ 1.5296 至 1000+ 1.2075；BQ25883RGER LCSC C544362 库存 1003、1+ 4.2635 至 1000+ 2.5486；BQ25887RGER LCSC C2761614 库存 427、1+ 5.1521 至 1000+ 3.2409（2026-11-15）。

- **建议的样件数量（理由）：** 每种 IC 5 颗：两族共用同一电源核心，2 块电源原型板各 1 颗，另 3 颗供 QFN、VSON 封装返修与替换（与 S1 相同）；电芯按 P06 两族各 1 组 2S1P、各加 1 组备用，计 8 节（计算：2 族 × 2 组 × 2 节），同一组的两节须同批配对（`jauch-50e-pack` p.2）。
- **授权与前提：** 样件采购须负责人按 TS-11 授权；电池样件另以选型 ADR 写定的处置规则为前提（DB13：处置规则写定之前不用锂电芯，R26）。
- **开箱核对项：** 型号（与订购型号、数据手册订购附录一致）、数量、外观、随附资料。
- **停产、限购或运输限制（有出处的）：** 本方案选定器件在 TI 产品页都为 ACTIVE，三颗电芯在 Digi-Key 为 Part Status: Active；Digi-Key 的三颗电芯页面都写 “SHIPPING NOTICE: This product contains Lithium. Air shipments of this product are unavailable at this time.”（`dk-50e`、`dk-40p`、`dk-30p` p.1）；LM61460AANRJRR 当日 LCSC 库存 0、TI 商店无货（作代价）；未取的 TPS25750 为 “NOT RECOMMENDED FOR NEW DESIGNS”，FUSB302BVMPX 为 “Last Shipments”；锂电池组按 Jauch 安全数据表归 Class 9、UN 3480 / UN 3481、空运 PI 965（`jauch-psds` p.7，该表针对 LPxxxxxxJH 电池组，对裸电芯是否同写：未知）。

### S2 P29：电芯的保护电路、充放电、存放与运输条件（Jauch 资料）

- 裸电芯规格书（三颗 p.1）：充电电压 4.2 V，充电与放电电流、温度见 P05；保护电路、存放与运输：一页规格未写，写 “For full specifications, please contact”（不联系）。
- 同一电芯系列的电池组文档 `jauch-50e-pack`：保护建议见 P08（p.2），其中“每节超过 4.25 V 时断开”与 2S 有关：BQ25798 的 VREG 精度上限 8.455 V 平均为每节 4.228 V（计算，P04），单节的电压取决于两节的平衡（BQ28Z610 的均衡，P08），未知；配对电芯、温差小于 5 °C、不混批（p.2）；存放温度 −20–25 °C、出厂荷电 ≤ 30%（p.1）；存放于原包装、远离金属与日晒（p.2）；“Trickle charge respective continuous charge is not suitable”（p.3）；串联使用时要均衡、至少逐节监测并在越限时断流（p.2）；满充后持续充电或高温充电可能使电芯 CID 动作（p.3）；电池不得持续停在最高充电电压（p.3），与 BQ25798 的充电终止对照见 S2 P08（终止后低于 VREG 200 mV 即再充，是否满足：未知），BQ25798 在充电终止后关 BATFET、由输入供系统（P09），不对电池持续充电（数据手册 p.39 原文的意思，不是 Jauch 的判断）。该文档是 LI21700JD-50E 1s1p 电池组的，对裸电芯 INR21700JD-50E 是否同样适用：未写，未知（与 S1 相同）。

### S2 P30：运输负担三项

| 项 | 本方案 |
| --- | --- |
| UN 38.3 试验概要能否取得 | 三颗裸电芯的规格书都没有写 UN 38.3（只写 UL1642 MH62838，p.1）；Jauch 网站未见试验概要，能否取得：未知 |
| 自组电池组是否须另做试验 | 须：2S（2S1P、2S2P）是多节电池，“subject to these tests regardless of whether the cells used to construct the battery are of a tested type”（cfr-173-185 (a)(1)）；S1 中“单节电池视作电芯”与“两块单节电池组并接算一个还是两个”的两种情形在 S2 都不出现（两节串联只能是一个电池组，判断） |
| 样机寄送与随身登机 | 按 173.185(e) 免试验寄送的样机电池不得由客机运输（cfr-173-185 (e)(7)）；旅客随身的电池须为经 38.3 试验的型号（cfr-175-10 (a)(18)），未试验的样机电池不能随身登机 |

### S2 P31：更换方式

- **工具可拆的电池组：** BQ28Z610-R1 随电池组（电池组一级保护、均衡与电量计，学习数据随组走），两节之间的中点只在电池组内（P07），电池组接口为 PACK+、PACK−、SCL、SDA（可选 TS1）；要电池组连接器（型号与额定未选，须承载 P13 的电流：筛选点 3.87 A，25 W 时 ≥ 4.16 A，约为 S1 的一半）；电池组单独寄送或更换时按 UN 3480 一类（P28 的 PSDS）；外壳首版按“可开门”留电池仓（ADR-0041 决策 28，只作说明）。代价：连接器与锁扣的空间、接触电阻处的发热（数值未知）、电池组外壳与保护板要做成独立部件；两节须同批配对（P29），只换一节不可行（推理，由配对要求）。
- **内置电池：** 电芯与 BQ28Z610 可放在同一组件内、焊线或固定连接器接载板，也可把 BQ28Z610 放在载板一级（R07 允许），此时中点（VC1）须作为第三根线接到载板（推理，由图 9-1 的接法）；更换要开壳；运输时随设备（含在设备中）。代价：维修与更换不便，与 A07 的“工具可拆的电池组”方向不同（`docs/decisions/0039-kyto-form-families-and-cm5-platform.md:83`）。
- 结论由选型 ADR 写（A23、A07），不预选。两种做法都不改变 S2 筛选 1.7 选定的载板器件。

### S2 P32：CP-3 配合项

| 项 | 横握 | 翻盖 | 出处 |
| --- | --- | --- | --- |
| 电池尺寸（计算，只计电芯） | 2S1P 21700-50E：并排 21.4 × 42.8 × 70.8 mm，或一字排开 21.4 × 21.4 × 141.6 mm，或两端握持区各一节；148 g | 2S1P 21700-40P：并排 21.5 × 43.0 × 70.8 mm，140 g | P06 |
| 固定 | 圆柱电芯的支架或胶固定，串联电芯的连接（点焊镍片等）：规格书未写，未知；BQ28Z610 保护板在电池组内；两节分置时串联连线经机身，载流与线规：未知 | 同左（只并排或一字排开） | — |
| 散热 | 降压损耗 $P_\text{loss} = P_\text{out}(1/\eta - 1)$（计算式，η 未知）；LM61460 的 RθJA 25 °C/W（EVM）与 58.7 °C/W（JESD 51-7）两值（p.5）；BQ25798 RθJA 44.2 °C/W（p.8）；电芯放电温度上限 60 °C（50E）或 80 °C（40P）（P05） | 同左 | `lm61460`；`bq25798`；P05 |
| 载板器件占位 | LM61460 4.00 × 3.50 mm（VQFN-HR-14），电感 4.7 µH（表 9-2，型号与尺寸未选）；BQ25798 4.0 × 4.0 mm（QFN-29），电感 1 µH（1.5 MHz）或 2.2 µH（750 kHz）（p.18，型号与尺寸未选）；TPS25730D 4.00 × 6.00 mm（QFN-38）；BQ28Z610 2.5 × 4 mm（VSON-12，在电池组内） | 同左 | `lm61460` p.1、p.29；`bq25798` p.1、p.18；`tps25730` p.1；`bq28z610` p.1 |
| 按钮 | 一个电源按钮接 `PWR_Button`（可同时接载板锁存，P18）；所需空间：未知（按钮未选） | 同左 | `cm5-ds` 表 3、表 4 |
| 接口位置 | 一个 USB-C 充电口（TPS25730）；电池组接口（工具可拆时为连接器）；对外 USB host 口至少两个（另由 C19 定）；所需空间：未知（USB-C 座、电池组连接器与 USB host 座未选） | USB-C 充电口；电池组接口；对外 USB host 口至少一个；所需空间：同左，未知 | ADR-0041 决策 29（`docs/decisions/0041-kyto-long-term-plan.md:186`） |
| krepi 配合项 | 引 P18–P26 | 同左 | — |

## S3：磷酸铁锂 3S，降压到 5 V

### S3 的筛选

R01 ⑦（S2 的电芯）不适用于 S3；④ 只对充电器与电量计适用，保护一类按 ④ 的后半句写是否点名 LFP。② 的依据：TI 器件取 TI 产品页各订购型号的 `marketingStatusDescription` 与数据手册订购附录的 Status；Power-Sonic 与 EEMB 器件取制造商的规格书与网站。③ 的 TI 订购型号都按数据手册订购附录核对过（附录中列为 Active）。

#### S3 筛选 1.0：串数（R01 ⑥，计算）

窗口每节 2.5 V（系统截止，R01 ⑤）到 3.65 V（`ps-18650ec`、`ps-26650ec` p.1 的 Charge Cut-off Voltage）；Power-Sonic 另写推荐放电截止 2.5 V（p.1）、容量按 2 V 截止测得（p.2）、PCM 须在每节 2 V 时停止放电（p.3），每节 2.0 V 一列并列。降压能否得到 5.1 V 按 LM61460 数据手册式 8（p.30）：400 kHz、`tOFF_MIN` 最大 85 ns（p.7）、`RDS(ON)_HS` 最大 82 mΩ（p.6），5.1 V、4.1 A 时最低输入 5.62 V（DCR = 0，计算，与 S2 筛选 1.6 相同）。

| 串数 | 窗口（2.5–3.65 V/节） | 每节 2.0 V 时 | 窗口内能否全程降压得到 5.1 V | ⑤ 电池侧电流（20.9 W，η = 0.90，假设） | 结论 |
| --- | --- | --- | --- | --- | --- |
| 1S | 2.50–3.65 V | 2.00 V | 不能：全窗口低于 5.1 V（须升压） | 9.29 A | 不取（⑥） |
| 2S | 5.00–7.30 V | 4.00 V | 不能：5.00 V 低于 5.1 V；按式 8 还须 ≥ 5.62 V 加 DCR 项，即每节 ≥ 2.81 V（计算） | 4.65 A | 不取（⑥） |
| 3S | 7.50–10.95 V | 6.00 V | 能：7.5 V 时 DCR 余量 460 mΩ，6.0 V 时 94 mΩ（计算，式 8，400 kHz）；2.1 MHz 时最低输入 6.54 V（DCR = 0，计算） | 3.10 A | **取**：满足 ⑤ 与全程降压的最小串数 |
| 4S | 10.00–14.60 V | 8.00 V | 能 | 2.32 A | 不取（不是最小） |

⑤ 在 3S 下的核对：电芯（S3 筛选 1.1）、保护（S3 筛选 1.2）、充电器（S3 筛选 1.3，放电不经充电器的开关）与 5 V 转换器（S3 筛选 1.6）都通过。两族同为 3S（⑥ 的“两族同一串数”）。

#### S3 筛选 1.1：电芯

⑤ 的对照（计算）：3S1P 每节 3.10 A，3S2P 每节 1.55 A。

| 型号（形态） | ① 资料 | ② 生命周期 | ③ 渠道 | ⑤ 电流余量 | 结论 |
| --- | --- | --- | --- | --- | --- |
| Power-Sonic PSL-FP-IFR26650EC（圆柱裸电芯，“energy cell”） | 通过：制造商 CDN 公开的数据手册，Rev2: 03/23 `ps-26650ec`；系列简表 Rev1: 07/20 `ps-summary` | **按字面通过**：制造商资料未见停产或不推荐新设计的标注；试验概要 Version 05（May 2025）仍列该型号 `ps-un383` p.4。另：制造商产品页 404 `ps-page-26650ec`，站内检索无结果 `ps-search`；经销商 TRC 写 “End of Life … discontinued by the manufacturer” `trc-26650ec`（只作 CP-2，R03） | 通过（库存 0，照写，作代价）：JEM Systems 列 SKU “PSL-FP-IFR26650EC”，USD 6.95，Backorder，“Call for Lead Time”，Phoenix 0、Atlanta 0 `jem-26650ec`；数据手册没有单列订购信息，型号即题名，与 SKU 一致 | 通过：最大放电 “10 A /3C”（p.1；3C 计算 10.2 A，两值并列）≥ 3.10 A | **选定**（横握示例） |
| Power-Sonic PSL-FP-IFR18650EC（圆柱裸电芯，“energy cell”） | 通过：Rev1: 06/20 `ps-18650ec`（PDF 每页页脚印有 Rev1: 06/20） | 同上：试验概要 p.3 仍列；产品页 404 `ps-page-18650ec`；TRC 写停产 `trc-18650ec` | 通过（库存 0，照写）：JEM 列 SKU “PSL-FP-IFR18650EC”，USD 3.05，Backorder，两地 0 `jem-18650ec` | 通过：最大放电 “4.5 A/3C”（p.1）≥ 3.10 A（3S1P）；3S2P 时每节 1.55 A | **选定**（翻盖示例） |
| Power-Sonic PSL-FP-IFR18650PC、PSL-FP-IFR26650PC（圆柱裸电芯，“power cell”） | 通过：Rev1: 06/20 `ps-18650pc`、`ps-26650pc` | 按字面通过（同上，试验概要 p.3 列两者） | 未查 | 通过：33 A/30C、69 A/30C（p.1） | 通过已查各项，未取（理由见 S3 筛选 1.7） |
| EEMB LIP18650（1400 mAh）、LIP26650 | 通过：ZJQM-RD-SPC-H0552、-H0555，2019-5-4 `eemb-lip18650`、`eemb-lip26650` | 产品页未见停产标注 `eemb-lip18650-page`、`eemb-lip26650-page` | 未查（产品页为 “Request Quote”，不询价） | **未能判定**：规格书只写最大脉冲放电 2C（LIP18650 为 2800 mA，p.3；LIP26650 为 2C5A，p.3）与 LIP26650 的标准放电 0.5C5A（p.3），没有最大持续放电；按 R04 不以标准或脉冲值推断 | 不作候选（⑤ 未能判定） |
| Lithium Werks ANR26650M1B、APR18650M1B | **不通过**：规格书须填表（`lw-26650`、`lw-18650`） | — | — | — | 不作候选（①） |
| ENIX Energies ACL9073（18650，1800 mAh，品牌 “NX”） | **不通过**：文档由品牌商 ENIX 发布，写 “Data in this document is for general guidance only; consult cell manufacturers data for definitive information”（p.1）`enix-acl9073`，不是电芯制造商的规格书；同页另写 “Do not join cells” | — | 经销商 RS 的页面再试一次仍为 403（2026-11-15）；ENIX 站内检索 ACL9073 未见产品页 `enix-search` | 最大持续 5.4 A（p.1，只记） | 不作候选（①） |
| JGNE（Shandong Goldencell）JGCFR18650 系列 | **不通过**：检索只见经销商 nkon.nl 托管的规格书（线索），未找到制造商网站 | — | — | — | 不作候选（①） |
| EVE（亿纬锂能）的小型 LFP 圆柱电芯 | **未能取得**：`www.eve-battery.com` 再试一次仍解析失败；`www.evebattery.com` 可达，“圆柱电池”页的静态内容中没有 LFP 小型圆柱型号与规格书链接 `eve-cyl` | — | — | — | 不作候选（①） |
| LFP 软包 | 未查 | — | — | — | — |

Power-Sonic 同一型号在两份文档中的写法并列：18650EC 数据手册 L 65 mm、D 18.2 mm、端子 Button（p.1），系列简表 65 × 18 mm、端子 FLAT（p.2）；26650EC 数据手册 L 65.7 mm、D 26.2 mm、端子 Button，简表 65 × 26 mm、FLAT；26650EC 的循环寿命 p.1 写 2000 次（@DOD100%），p.2 写 4000 次（R04：只作代价说明，不作比较项）。

#### S3 筛选 1.2：保护（所在一级与器件）

⑤ 的对照：电池组保护的过流检测下限 ≥ 3.10 A（计算）。

| 型号 | ① | ② | ③ | 串数与化学体系 | ⑤（过流检测下限 ≥ 3.10 A） | 结论 |
| --- | --- | --- | --- | --- | --- | --- |
| TI BQ76942（电池组一级，监测与保护，外接高侧 N 沟道 MOSFET 与检流电阻） | 通过：SLUSE14B，2020-12，修订 2021-12 `bq76942` | 通过：BQ76942PFBR 与 BQ7694201–04PFBR 都为 ACTIVE `tipage-bq76942`；附录 Active（p.79） | 通过（库存 0，照写，作代价）：LCSC C2692351 `lcsc-C2692351`；TI 商店 BQ76942PFBR OutOfStock | “3-Series to 10-Series … for Li-Ion, Li-Polymer, and LiFePO4 Battery Packs”（题名，p.1）；“top-of-stack voltage ranging from 5 V up to 55 V”（p.63） | 通过（按设定值与精度）：OCD1、OCD2 −4 至 −200 mV、2 mV 步进（p.20）；精度 \|设定\| < 20 mV 时 −2 / +2.65 mV，20–56 mV 时 ±4 mV（p.21）。计算：2 mΩ、设 14 mV 时 6.00–8.33 A，3 mΩ、设 12 mV 时 3.33–4.88 A，都 ≥ 3.10 A（未计检流电阻公差） | **选定** |
| TI BQ76952（同一族，3–16 串） | 通过：SLUSE13B `bq76952` | 通过：各订购型号 ACTIVE `tipage-bq76952` | 未查 | “3-Series to 16-Series … LiFePO4”（p.1） | 未判（同族，未逐项核对） | 未取（理由见 S3 筛选 1.7） |
| TI BQ76905（2–5 串，低侧 NFET） | 通过：SLUSE97，2023-11 `bq76905` | 通过：BQ76905RGRR ACTIVE `tipage-bq76905` | 未查 | “2-Series to 5-Series … for Li-Ion, Li-Polymer, LiFePO4 (LFP), and LTO”（p.1） | 未判 | 未取：独立工作要 TI 写 OTP，“only available for cases involving a significant shipment volume. Please contact your TI sales representative”（p.30，不联系）；否则 “settings must be reloaded from the host each time the device is reset or enters SHUTDOWN mode”（p.30） |
| TI BQ76907（2–7 串，低侧 NFET） | 通过：SLUSE96A `bq76907` | 通过：BQ76907RGRR、BQ7690701RGRR ACTIVE `tipage-bq76907` | 未查 | “… LiFePO4 (LFP) …”（题名，p.1） | 未判 | 未取：OTP “programmed by TI”（p.1），与 BQ76905 同理 |
| TI BQ77307（2–7 串，主或次级保护） | 通过：SLUSF60，2023-12 `bq77307` | BQ77307RGRR ACTIVE `tipage-bq77307` | 未查 | “… LiFePO4 (LFP) …”（题名，p.1） | 未判 | 不适用 3S：器件对照表中现有的 BQ77307 支持 7 串，2–7 串的 BQ77307xy 标 “PRODUCT PREVIEW”（p.3） |
| TI BQ769x0（BQ76920，3–5 串） | 通过：SLUSBK2I `bq76920` | 通过：各订购型号 ACTIVE `tipage-bq76920` | 未查 | “for Li-Ion and Phosphate Applications”（题名，p.1） | 未判 | 未取：保护的管理由主机经 I²C 完成，“a host controller can use the BQ769x0 to implement many battery …”（p.1），即须引入微控制器（ADR-0039 决策 7 与 DB71 的代价）；另须开机按钮（p.1 图注 “PUSH - BUTTON FOR BOOT”） |
| TI BQ77904/BQ77905、BQ2970x、BQ28Z610-R1、BQ40Z50-R2 | 通过（S1、S2 的筛选） | — | — | 数据手册按 Li-ion 写，未点名 LFP | — | 不取：已有点名 LFP 的器件 |
| ADI、ABLIC、Ricoh 的保护 IC | 未取（站点超时或 403，未再查） | — | — | — | — | — |

#### S3 筛选 1.3：充电器

| 型号 | ① | ② | ③ | ④ 化学体系与串数 | ⑤（所经充电器电源开关的持续额定） | 结论 |
| --- | --- | --- | --- | --- | --- | --- |
| TI BQ25756（升降压控制器，外接 4 颗 N 沟道 MOSFET） | 通过：SLUSEN5A，2023-08，修订 2026-08 `bq25756` | 通过：BQ25756RRVR ACTIVE `tipage-bq25756`；附录 Active（p.76） | 通过：LCSC C19272232，库存 3545 `lcsc-C19272232`；TI 商店 OutOfStock | 通过：“1- to 16-cell LiFePO4 charge profile”（p.1）；“Li-Ion, Li-polymer, or LiFePO4”（p.1） | 系统负载与电池并联：BQ25756 没有 BATFET 与 NVDC（S3 P09），典型应用图 7-1（题名 “Solar Charging with Autonomous MPPT Algorithm to Charge 4s Battery”）的 SYSTEM 接在 RBAT_SNS 之后、与电池并联（p.59）；p.30 的 “To enable MPPT operation, it is recommended to connect the system load directly in parallel to the battery pack” 出自 MPPT 一节；两处都是 MPPT 的情形，没有电源路径时系统负载只能接在电池节点上，本方案按此接（判断）；放电不经充电器的开关，此项不适用，**通过** | **选定** |
| TI BQ25756E（同一族，1–7 串 Li-ion、1–9 串 LFP，VAC 至 36 V） | 通过：SLUSFF4A，修订 2026-10 `bq25756e` | 通过：BQ25756ERRVR ACTIVE `tipage-bq25756e`；附录 Active（p.77） | 通过：LCSC C22427194，库存 61 `lcsc-C22427194` | 通过：“1- to 9-cell LiFePO4 charge profile”（p.1） | 同 BQ25756，通过 | 通过，未取 |
| TI BQ25750（升降压，直接电源路径） | 通过：SLUSDY3，2023-12 `bq25750` | 通过：BQ25750RRVR ACTIVE `tipage-bq25750` | 未查 | 通过：“1- to 16-cell LiFePO4 charge profile”（p.1） | 降压接在 SYS 上时放电经外接 BATFET，器件未选，额定未知，**未能判定** | 未取（⑤ 未能判定；③ 未查） |
| TI BQ25820（降压，直接电源路径） | 通过：SLUSFN3B，修订 2026-11 `bq25820` | 通过：ACTIVE `tipage-bq25820` | 未查 | 通过：“Li-Ion, Li-polymer, or LiFePO4”（p.1） | 同 BQ25750，未能判定 | 未取 |
| TI BQ24630（独立降压充电控制器，“System Power Selector”） | 通过：SLUS894B，修订 2015-07 `bq24630` | 通过：BQ24630RGER、RGET ACTIVE `tipage-bq24630` | 未查 | 通过：“Lithium Phosphate Battery Charger”（题名，p.1） | 未判 | 未取：题名 “Standalone”（p.1），数据手册全文没有 I²C 或 SMBus（检索 0 处），只有 STAT 脚，充电状态不能经总线读；降压只能从高于电池的输入充电 |
| TI BQ24650（独立降压，太阳能 MPPT） | 通过：SLUSA75B `bq24650` | 通过：ACTIVE `tipage-bq24650` | 未查 | 通过：“Li-Ion/Polymer, LiFePO4, lead …”（p.1） | 未判 | 未取：同 BQ24630（题名 “Stand-Alone”，p.1；降压；全文没有 I²C 或 SMBus） |
| TI BQ25798（S2 的选定） | 通过 `bq25798` | 通过 | 通过 | **不通过**：只写 “1-4 cell Li-ion batteries and Li-polymer batteries”（p.1），VREG 数值覆盖不算（④） | — | 不作候选（④） |
| TI BQ25895（S1 的选定） | 通过 | 通过 | 通过 | 不通过：单节锂离子 | — | 不适用 |
| ADI LTC4162-F、LTC4015 | **不通过**：analog.com 的数据手册直链与产品页再试一次仍超时（2026-11-15，UTC 05:01–05:02），未能取得 | — | — | — | — | 不作候选（①） |
| Injoinic IP2368 | 不通过：数据手册只在 LCSC，不在制造商网站 | — | — | — | — | 不作候选（①） |

#### S3 筛选 1.4：USB PD 受电控制器

与 S1 筛选 1.4、S2 筛选 1.4 相同（器件与读法不随方案变）：TPS25730（D 型 TPS25730DREFR）通过 ①②③，**选定**；TPS25750 两个订购型号为 “NOT RECOMMENDED FOR NEW DESIGNS”（②）`tipage-tps25750`；FUSB302B 须引入微控制器与 PD 固件，③ 未查，未取 `onsemi-fusb302b-page`；ST STUSB4500 的数据手册直链本次再试一次仍超时（2026-11-15，UTC 05:04），未能取得（①）。TPS25730 的最高电压可设 9、12、15、20 V（表 8-5 p.36），BQ25756 的 VAC 工作范围 4.2–70 V（p.8），两者相容。

#### S3 筛选 1.5：电量计

| 型号 | ① | ② | ③ | ④ | 结论 |
| --- | --- | --- | --- | --- | --- |
| TI BQ34Z100-R2（电池组侧或载板侧，外接分压与检流电阻） | 通过：SLUSF37，2022-12 `bq34z100r2` | 通过：BQ34Z100PWR-R2 ACTIVE `tipage-bq34z100r2`；附录 Active（p.22） | 通过：LCSC C7220642（型号 “BQ34Z100PWR-R2”，与附录一致），库存 5676 `lcsc-C7220642`；TI 商店 InStock | 通过：“Supports Li-ion, LiFePO4, PbA, NiMH, and NiCd chemistries”（Features，p.1）；同页 Description 写 “fuel gauge for Li-ion, PbA, NiMH, and NiCd batteries”，没有 LiFePO4（两处写法并列） | **选定** |
| TI BQ34Z100-G1 | 通过 `bq34z100` | 通过 `tipage-bq34z100` | **不通过**：LCSC C179673 的型号 “BQ34Z100PWR” 与订购附录对应不上（与 S2 筛选 1.5 同理）`lcsc-C179673` | 通过（p.1） | 不作候选（③） |
| TI BQ34110（CEDV） | 通过：SLUSCI1B `bq34110` | 通过：BQ34110PW、PWR ACTIVE `tipage-bq34110` | 未查 | 通过：“Supports Li-Ion, LiFePO4, Lead-Acid (PbA) …”（p.1） | 未取：题名 “for Rarely Discharged Applications”（p.1），针对备用电池 |
| TI BQ28Z610-R1、BQ40Z50-R2、BQ40Z80、BQ27Z561-R2、BQ27441-G1 | 通过 | 通过 | — | **不通过**：只写 Li-ion 与 Li-polymer（BQ40Z80 题名 “2-Series to 6-Series Li-Ion Battery Pack Manager”，p.1 `bq40z80`） | 不作候选（④） |
| TI BQ76942（库仑计） | — | — | — | — | 不计：是监测与保护器件，有库仑计但没有电量估计（p.1），不是电量计 |
| ADI MAX17320 等 | 未取（S2 筛选 1.2 再试一次仍超时） | — | — | — | — |

#### S3 筛选 1.6：5 V 转换器（降压）

⑤ 的算式与 S2 筛选 1.6 相同（计算）：谷值限流的降压 $I_\text{OUT(CL)} \ge I_\text{LIM,valley,min} + \Delta I_\text{L}/2$ ， $\Delta I_\text{L} = (V_\text{in}-V_\text{out})V_\text{out}/(V_\text{in} L f_\text{SW})$ 。输入： $V_\text{in}$ = 7.5 V（10.95 V 一并算）， $V_\text{out}$ = 5.1 V， $I_\text{out}$ = 4.1 A。

| 型号 | ① | ② | ③ | ⑤（输出 ≥ 4.1 A） | 7.5 V 能否稳在 5.1 V | 结论 |
| --- | --- | --- | --- | --- | --- | --- |
| TI LM61460（LM61460AANRJRR） | 通过：SNVSBD5D `lm61460` | 通过：ACTIVE `tipage-lm61460` | 通过（库存 0，照写，作代价）：LCSC C2864505 `lcsc-C2864505`；TI 商店 OutOfStock | 通过：低侧限流最小 6.1 A（p.6）；4.7 µH、400 kHz（表 9-2 p.29）时 7.5 V 的 $\Delta I$ = 0.87 A、 $I_\text{OUT(CL)} \ge$ 6.53 A，10.95 V 时 ≥ 6.82 A（计算）；额定 6 A（p.1） | **能（按最大值计算）**：式 8，最低输入 5.62 V，7.5 V 时 DCR 余量 460 mΩ（计算） | **选定**（与 S2 同一颗） |
| TI TPS566238（RQFR） | 通过 `tps566238` | 通过 `tipage-tps566238` | 通过：LCSC C5219353，库存 502 `lcsc-C5219353` | 通过：谷值限流最小 6.1 A（p.5） | 能（按典型值；7.5 V 时所需占空比约 0.68，低于 “up to 98% duty cycle”，§6.3.4 p.13，计算比较） | 通过，未取 |
| TI TPS56C215（RNNR） | 通过 `tps56c215` | 通过 `tipage-tps56c215` | 通过：LCSC C473372，库存 1206 `lcsc-C473372` | 通过：谷值限流最小 9.775 A（p.5） | 能（按 25 °C 的 tOFF 最大值与 25 °C 典型 RDS(on)；温度范围内的最大值未给）：400 kHz 时 $D_\text{max}$ = 0.876、最低输入 5.85 V（S2 筛选 1.6，计算），低于 7.5 V；`tOFF` 最大值只在 25 °C 给出（p.6） | 通过，未取 |
| TI TPS55289（升降压） | 通过 `tps55289` | 通过 `tipage-tps55289` | 不通过（S2 筛选 1.6） | — | — | 不作候选（③；拓扑不是降压） |

#### S3 筛选 1.7：选定的一套与未取的型号

**选定（按 R01 成套；电芯 ② 的读法见 S3 筛选 1.8）：**

| 类别 | 型号 | 所在一级 | 理由 |
| --- | --- | --- | --- |
| 电芯 | Power-Sonic PSL-FP-IFR26650EC（横握示例）、PSL-FP-IFR18650EC（翻盖示例） | — | 所读 LFP 电芯中唯二同时过 ①、③、⑤ 的；同一系列，充电截止、温度范围与保护要求相同（p.1、p.3），两族电池组按族、串数与接口一致（P07）；制造商公开 UN 38.3 试验概要（P30） |
| 保护 | TI BQ76942（BQ76942PFBR，I²C 版），外接高侧 N 沟道 CHG、DSG MOSFET、检流电阻与 REGIN 的 NPN 预稳压管（p.63），型号未选，未知 | 电池组 | 点名 LiFePO4，3 串是其下限；OTP “programmable by customers on production line”（p.1），LFP 阈值与 FET_EN = 1 写入 OTP 后每次上电自动载入（p.33、p.51；FET_EN 默认 0，`bq76942-trm` p.31、p.172），之后不依赖主机或 TI 编程；过流阈值有精度规格，⑤ 能按精度判定 |
| 充电器 | TI BQ25756（BQ25756RRVR） | 载板 | 点名 LiFePO4；升降压，只有 5 V 来源时也能充 3S（VAC ≥ 4.2 V，p.8）；系统负载与电池并联，⑤ 不经充电器开关；I²C 与 16 位 ADC（p.1） |
| PD 受电控制器 | TI TPS25730D（TPS25730DREFR） | 载板 | 无固件、引脚配置；与 S1、S2 相同 |
| 电量计 | TI BQ34Z100-R2（BQ34Z100PWR-R2） | 电池组侧（工具可拆时）或载板侧（内置时） | 所读点名 LiFePO4 的电量计中唯一过 ③ 的 Impedance Track 器件 |
| 5 V 转换器 | TI LM61460（LM61460AANRJRR） | 载板，接在电池节点（BQ25756 的电池与系统节点）上 | 与 S2 同一颗；输入 3–36 V（p.1），覆盖 3S 窗口与 BQ25756 的电池过压上限 11.55 V（计算，P04）；EN 精确阈值可作欠压关断（§8.3.1 p.13） |

**未取的型号（各一句）：**

- PSL-FP-IFR18650PC、PSL-FP-IFR26650PC：同尺寸容量 1.1 Ah、2.3 Ah，低于 EC 型的 1.5 Ah、3.4 Ah（p.1），③ 未查。
- BQ76952：①② 通过，③ 未查、⑤ 未判；4–16 串用不到，封装与 BQ76942 相同，TI 商店 1–99 单价 USD 5.061 高于 BQ76942 的 4.632。
- BQ76905、BQ76907：要在器件每次复位或进入 SHUTDOWN 后由主机重写设定，独立工作须 TI 按批量编程并联系销售（不联系）。
- BQ77307：3 串所需的 2–7 串版本为 PRODUCT PREVIEW。
- BQ769x0：保护管理须主机微控制器。
- BQ25756E：通过筛选，但 LCSC 库存 61、1+ 单价 USD 6.7862，高于 BQ25756 的 3545 与 4.8523；功能相同。
- BQ25750、BQ25820：降压接在其 SYS 上时，放电所经的外接 BATFET 额定未知（⑤ 未能判定）；BQ25820 为降压，只能从高于电池的输入充电。
- BQ24630、BQ24650：没有 I²C，充电状态不能经总线读（P26 的“充电状态”一项要另接 STAT 脚）。
- BQ34Z100-G1：③ 不通过；BQ34110：针对很少放电的应用。
- TPS566238：低电量端只有典型值可算，效率曲线只有 VIN = 12 V（S2 筛选 1.7）；TPS56C215：关断时间最大值只在 25 °C 给出，额定 12 A 用不到。
- TPS25730S、TPS25750、FUSB302B、STUSB4500：同 S1、S2。
- EEMB、Lithium Werks、ENIX、JGNE、EVE 的电芯：见 S3 筛选 1.1 的不通过项。

#### S3 筛选 1.8：成套与否

- **成套。** 六类都有通过 R01 ①–⑤ 的型号，⑥ 定为 3S；④ 的后半句不触发（点名 LiFePO4 的保护器件取得 6 种，S3 筛选 1.2）。
- **电芯的 ②。** R01 ② 只把制造商标为停产或不推荐新设计的器件排除。两款电芯的制造商资料没有这样的标注，制造商 2025 年 5 月的试验概要仍列出两者（`ps-un383`），所以按 ② 通过。制造商产品页 404 不是停产的标注，不据此推断（R04）。经销商 TRC 写两款 “discontinued by the manufacturer”（`trc-26650ec`、`trc-18650ec`），按 R03 只用于 CP-2，写作停产的出处与代价（S3 P28），S3 因此不作推荐默认（见[推荐默认](#推荐默认)）。
- **补救的路径。** 选型 ADR 选 S3 时，另找制造商资料公开、在售、有经销商公开页面的 LFP 圆柱电芯；其余五类不依赖所选电芯，只要电芯在每节 2.5 V 时的最大持续放电 ≥ 3.10 A（3S1P）或 ≥ 1.55 A（同一电池组内 3S2P，计算），满充 3.65 V 以内，且制造商写明的保护阈值落在 BQ76942 的设定范围内。

### S3 P01：制造商与型号

| 类别 | 制造商、型号（订购型号） |
| --- | --- |
| 电芯 | Power-Sonic Corporation：PSL-FP-IFR26650EC、PSL-FP-IFR18650EC（数据手册没有单列订购型号，型号即题名） |
| 保护 | Texas Instruments BQ76942（BQ76942PFBR，I²C、无 CRC、REG1 默认关；BQ7694201–04PFBR 为 SPI 或 REG1 默认开的版本，分写，未取，p.4）；外接 CHG、DSG MOSFET、检流电阻、REGIN 预稳压 NPN：未选 |
| 充电器 | Texas Instruments BQ25756（BQ25756RRVR） |
| PD 受电控制器 | Texas Instruments TPS25730（D 型 TPS25730DREFR；S 型 TPS25730SRSMR 分写，未取） |
| 电量计 | Texas Instruments BQ34Z100-R2（BQ34Z100PWR-R2） |
| 5 V 转换器 | Texas Instruments LM61460（LM61460AANRJRR） |

### S3 P02：数据手册与规格书

| 文档 | 文档号与版本 | 链接 | 查询日期 | SHA-256 |
| --- | --- | --- | --- | --- |
| PSL-FP-IFR26650EC | 无文档号；Rev2: 03/23（各页页脚），© 2020 | https://cdn.power-sonic.com/documents/PSL-FP-IFR26650EC-Data-Sheet.pdf | 2026-11-15 | `bd2fb355f60bfc3a5e543c28a01fb14b055bd8a73eb7f6eb215f8d78615dbf41` |
| PSL-FP-IFR18650EC | 无文档号；Rev1: 06/20，© 2019 | https://cdn.power-sonic.com/documents/PSL-FP-IFR18650EC_Data_Sheet.pdf | 2026-11-15 | `b792e1d47a3634f306512b21d09af7a38db87b61b2dd409cc86025876293d924` |
| BQ76942 | SLUSE14B，2020-12，修订 2021-12 | https://www.ti.com/lit/ds/symlink/bq76942.pdf | 2026-11-15 | `d2980068bacb6de2c69988f576bfef7fcbfda3a896fa747a2973b1995034dcb2` |
| BQ25756 | SLUSEN5A，2023-08，修订 2026-08 | https://www.ti.com/lit/ds/symlink/bq25756.pdf | 2026-11-15 | `75faf67e43da19bb009862ce2f33909600b9aed4e2a521134d8be52686583b0e` |
| TPS25730 | SLVSGP9，2023-10 | https://www.ti.com/lit/ds/symlink/tps25730.pdf | 2026-11-15 | `fb00fbbe2e29104e0631e2b2a2869887a51965313e4e777f678fd2fe6ab6296b` |
| BQ34Z100-R2 | SLUSF37，2022-12 | https://www.ti.com/lit/ds/symlink/bq34z100-r2.pdf | 2026-11-15 | `7191cef89b2b97177bf6d55103a96e073e20bd1f76f2e17fbb3d5cc33a297a02` |
| LM61460 | SNVSBD5D，2019-05，修订 2022-07 | https://www.ti.com/lit/ds/symlink/lm61460.pdf | 2026-11-15（S2 下载，复用） | `2c8a0bf340c70aa3ac29e586146804d7651822e14bee0897f6415ee9e56be84d` |

其余文档见[出处](#出处)。

### S3 P03：化学体系

磷酸铁锂：两份数据手册都写 “lithium iron phosphate (LiFePO4) chemistry” 与 “PSL FP – Lithium Iron Phosphate Series”（`ps-26650ec`、`ps-18650ec` p.1）；满充（充电截止）3.65 V，绝对最大 3.7 V（“Charging beyond 3.7V, which is the absolute maximum voltage, is strictly prohibited”，p.2）。正极材料按规格书原文即 LiFePO4。

### S3 P04：构型与电压窗口

3S（3S1P，或同一电池组内 3S2P）。电池组电压（计算）：标称 9.6 V（3 × 3.2 V）；窗口：放电截止取系统截止 7.5 V（R01 ⑤，3 × 2.5 V，与 Power-Sonic 的推荐放电截止 2.5 V 一致，p.1）到满充 10.95 V（3 × 3.65 V）；Power-Sonic 的 PCM 过放要求每节 2.0 V（p.3）对应 6.0 V，并列。BQ25756 的充电电压由 FB 分压设定（FB 标称 1.536 V，p.8；10.95 V 时分压比 7.13，计算），精度两值并列（p.8）：±0.5%（TJ 0–85 °C）即 10.895–11.005 V、平均每节至多 3.668 V；±0.7%（TJ −40–125 °C）即 10.873–11.027 V、平均每节至多 3.676 V（计算；首页写 ±0.5%，p.1；单节的分压取决于均衡，未知）；电池过压 `VBAT_OV` 为 VFB_REG 的 102.5 / 104 / 105.5%（p.11），即 11.22 / 11.39 / 11.55 V（计算）。按 3.6 V/节充电（BQ25756 表 6-5 按 “per 3.6V charge” 给 LFP 的推荐值，p.25）时为 10.8 V（±0.5% 时 10.746–10.854 V，±0.7% 时 10.724–10.876 V，计算），两种设定并列，未定（不在本提案中）。

### S3 P05：电芯

| 项 | PSL-FP-IFR26650EC | PSL-FP-IFR18650EC |
| --- | --- | --- |
| 标称电压与容量 | 3.2 V；3.4 Ah；“Stored Energy 10.9 Wh”（p.1；计算 3.2 × 3.4 = 10.88 Wh） | 3.2 V；1.5 Ah；4.8 Wh（p.1） |
| 外形 | L 65.7 mm、D 26.2 mm（p.1）；简表 65 × 26 mm（`ps-summary` p.2），并列 | L 65 mm、D 18.2 mm（p.1）；简表 65 × 18 mm，并列 |
| 重量 | 0.19 lbs（85 g）（p.1）；简表 0.085 kg | 0.09 lbs（40 g）（p.1） |
| 持续与脉冲放电 | 最大放电 “10 A /3C”（p.1，两值并列）；脉冲：未知 | 最大放电 “4.5 A/3C”（p.1）；脉冲：未知 |
| 标准与最大充电电流 | 标准 0.5C（计算 1.7 A）CC 到 3.65 V 再 CV 到 0.05C（p.1、p.2）；最大 3.4 A / 1C（p.1） | 标准 0.5C（计算 0.75 A），同法；最大 1.5 A / 1C（p.1） |
| 内阻（只作代价说明，R04） | ≤ 20.0 mΩ（AC 1 kHz，50% 荷电，p.1、p.2） | ≤ 38 mΩ（p.1、p.2） |
| 充电温度 | 0–45 °C（p.1） | 0–45 °C（p.1） |
| 放电温度 | −20–60 °C；推荐 15–35 °C；电芯表面不得超过 80 °C（p.1） | 同左 |
| 出处 | `ps-26650ec` | `ps-18650ec` |

比能量（计算，标称能量 ÷ 重量）：26650EC 128 Wh/kg，18650EC 120 Wh/kg；对照 S2 的 P05 的 LI INR21700JD-50E 250 Wh/kg（18.5 Wh、74 g，计算）。

### S3 P06：两族各一种示例构型（容量、外形与重量都是计算，只计电芯，不含支架、间隙、保护板、串联连接与连接器）

| 族 | 构型 | 容量 | 外形 | 重量 | 可放的区域（按 R05，不定位置） |
| --- | --- | --- | --- | --- | --- |
| 横握（单壳） | 3S1P，PSL-FP-IFR26650EC | 32.6 Wh（3 × 3.2 V × 3.4 Ah） | 并排 26.2 × 78.6 × 65.7 mm；或一字排开 26.2 × 26.2 × 197.1 mm | 255 g | 屏后、键后，或两端握持区（三节可分置，经机身串联连接）；所在区域的内部厚度至少为电芯直径 26.2 mm（计算） |
| 翻盖 | 3S2P，PSL-FP-IFR18650EC，同一电池组内并联 | 28.8 Wh（3 × 3.2 V × 1.5 Ah × 2） | 单层并排 18.2 × 109.2 × 65.0 mm | 240 g | 底座（键盘一半）或盖（屏幕一半）；所在一半的内部厚度至少 18.2 mm（计算） |

备选（不作示例）：横握 3S3P PSL-FP-IFR18650EC，薄一些，43.2 Wh、单层并排 18.2 × 163.8 × 65.0 mm、360 g（计算）。研究推算的量级是翻盖约 23–30 Wh、横握约 37 Wh 级（`docs/research/kyto-target/w-power-thermal.md:1396`），只作说明，不作容量目标。对照（计算）：S2 的横握示例 2S1P 21700-50E 为 37.0 Wh、148 g，本方案横握示例 32.6 Wh、255 g；同为约 30 Wh 级时，本方案的电芯重量约为 S2 的 1.7 倍（240 g 对 140 g，翻盖示例）。

### S3 P07：两族的串数与电池组接口；W17 三种做法

两族都是 3S，串数一致；共用的电源核心是同一颗 BQ25756（充电电压由 FB 分压设定，两族同为 3S 时分压相同）、TPS25730D、LM61460；电池组侧的 BQ76942、BQ34Z100-R2 两族相同。电池组接口：PACK+、PACK−、I²C 的 SCL 与 SDA，另有 BQ76942 的 ALERT（可选）、BQ34Z100-R2 的 ALERT（可选）与 BQ76942 的唤醒脚（TS2 拉低或 LD 脚加压，p.52）；两节之间的两个中点只接到电池组内的 BQ76942 的 VC 脚，不出电池组（推理，由 3–10 串的接法，未用的 VC 脚与相邻脚短接，p.35）。W17 三种做法：(a) 一种电池组两族共用：适用与否取决于两族外壳能否容下同一外形（P06 两例的电芯与并数不同），由两份形态 ADR 定，未知；(b) 串数与接口一致、电池组按族（研究倾向）：适用，代价是两种电池组各自的 UN 38.3 试验（P30）与两套 BQ76942 的 OTP 设定（过流阈值随并数不同，P08）；(c) 两族各自独立：适用，但放弃共用核心。判断，依据 R06、P06。

### S3 P08：保护

| 级 | 器件与阈值 | 出处 |
| --- | --- | --- |
| 电芯 | 裸电芯；规格书未写电芯内的保护元件（CID 等）：未知 | `ps-26650ec`、`ps-18650ec` p.1 |
| 电芯制造商对电池组保护的要求 | “The cell(s) need to be connected to a Protective Circuit Module (PCM) or Battery Management System (BMS)”；过充：“stop charging if the cell reaches 3.7V”；过放：“stop discharging when the cell reaches 2V”（26650EC 原文为 “2.V”）；“Over-current protection must be set at specified maximum continuous rating outlined in this specification”（即 10 A 或 4.5 A，p.1） | `ps-26650ec`、`ps-18650ec` p.3 |
| 电池组 | BQ76942：过压（COV）设定 1.012–5.566 V、50.6 mV 步进；欠压（CUV）1.012–4.048 V、50.6 mV 步进（p.19），TRM 写 20–90 步，即 1.012–4.554 V（`bq76942-trm` p.178，计算），两值并列；延时 10–6753 ms、3.3 ms 步进（p.19）。精度：COV 在 25 °C 典型 ±2 mV，3.036–5.06 V 段最小 / 最大 ±10 mV（25 °C）、±15 mV（−10–60 °C）、±25 mV（−40–85 °C）；CUV 在 1.518–3.542 V 段同为 ±10 / ±15 / ±25 mV（p.19–20）。SCD 档 −10 至 −500 mV（16 档），精度 ±15%（≤ 20 mV）或 ±35%（> 20 mV），延时 15–450 µs（p.20）；OCC 4–124 mV、OCD1 与 OCD2 −4 至 −200 mV、2 mV 步进，精度见 S3 筛选 1.2，延时 10–425 ms（p.20–21）；过温与欠温用最多 9 个热敏电阻（p.1），默认 OTC 55 °C、OTD 60 °C、UTC 与 UTD 0 °C（`bq76942-trm` p.183–186）；内部均衡开关 15 / 28 / 46 Ω（p.17），自主或主机控制均衡（p.1）；高侧 N 沟道 FET 驱动（电荷泵，p.42）；另有次级化学保险丝驱动（p.1）。各项默认值（`bq76942-trm` p.178–180）：CUV 50 步（每步 50.6 mV，计算 2530 mV，回差 2 步），COV 86 步（计算 4351.6 mV），OCC 2 步（每步 2 mV，4 mV），OCD1 4 步（8 mV），OCD2 3 步（6 mV），SCD 设定 0（10 mV）；默认只使能 SCD 与 COV，CUV、OCC、OCD1、OCD2 与 OTC、OTD、UTC、UTD 都默认关闭（Enabled Protections A 默认 0x88、B 默认 0x00，p.157–158）；OTP 未写时以默认值上电（p.51）。代价（计算比较）：默认 COV 4351.6 mV 远高于电芯的绝对最大 3.7 V，必须在 OTP 中改写，并使能 CUV、OCC、OCD 与温度保护；温度保护使能后，OTC 默认 55 °C 高于电芯的充电温度上限 45 °C（P05），也要改写（Power-Sonic 的资料没有 Jauch 那样准许由充电器测温代替的写法；BQ25756 的 TS 与 JEITA 见载板行，两者怎样分工未定，不在本提案中）；Mfg Status Init 默认 0x0040，FET_EN 为 0 时处在 FET 测试模式，FET 不由器件自主控制，要在 OTP 中置 FET_EN = 1（`bq76942-trm` p.31、p.172）；未写 OTP 的器件不能直接接 LFP 电芯 | `bq76942` |
| 电池组（计算，示例设定，不是推荐值） | COV：设 73 步为 3.694 V，−40–85 °C 时 3.669–3.719 V，上限超过 3.7 V；设 72 步为 3.643 V，即 3.618–3.668 V，下限 3.618 V 低于 BQ25756 按 10.95 V 充电时的平均每节上限（±0.5% 时 3.668 V，±0.7% 时 3.676 V，P04）；所以“过充保护低于 3.7 V”与“不在正常充电时误动作”难以同时由标称精度保证；可选的缓解是按 3.6 V/节充电（表 6-5 的 “per 3.6V” 写法，P04）与产线校准 COV（p.39 的 CAL_COV，校准后的精度数据手册未给），这是推理，余量的取值未定，要在样机上核（代价）。CUV：设 40 步为 2.024 V（Power-Sonic 要求的 2.0 V 以上）。OCD：横握 3S1P 26650EC 用 2 mΩ、设 14 mV 时 6.00–8.33 A，在 [3.10 A（⑤），10 A（制造商的持续额定）] 之内；翻盖 3S2P 18650EC 用 2 mΩ、设 12 mV 时 5.00–7.33 A，在 [3.10 A，9.0 A] 之内（9.0 A 为 2 × 4.5 A，按两节均分计，推理）；未计检流电阻公差 | |
| 电池组（OTP 与配置） | OTP “programmable by customers on production line”（p.1）；“The recommended procedure is for the customer to write settings into OTP on the manufacturing line”（p.33）；写 OTP 时 BAT 脚 10–12 V、温度 −40–45 °C（p.8）；3S 满充 10.95 V 落在其中，标称 9.6 V 时低于 10 V（计算比较），写 OTP 时要外加电源或满充；设定用 PC 端工具 BQSTUDIO（p.63），能否在 macOS 上运行：未查 | `bq76942` |
| 载板（充电器） | BQ25756：电池过压 `VBAT_OV` 102.5 / 104 / 105.5%（p.11）；“Battery Overvoltage and overcurrent protection”“Battery short protection”“Charging safety timer”“Thermal shutdown”（p.1），过流的数值：所读页未见，未知；热关断 150 °C 上升、135 °C 下降（p.11）；TS 测温与 JEITA（p.23、p.26）；输入 ACOV/ACUV 由分压设定（p.5、p.8） | `bq25756` |
| 载板（5 V） | LM61460：高侧与低侧逐周期限流、打嗝（§8.3.12 p.20–21），热关断（p.7）（与 S2 的 P08 相同） | `lm61460` |

单体保护板对大电流的限制：本方案不用单体 PCM。

### S3 P09：充电器（BQ25756）

1–14 串锂离子与 1–16 串磷酸铁锂（p.1）；3S LFP 时：充电电压由 FB 分压设定（FB 标称 1.536 V，p.8），LFP 的推荐寄存器值为 VBAT_LOWV = 55% 与 VRECHG = 93%（表 6-5 p.25）；充电电流 0.4–20 A（p.8），由 ICHG 脚电阻或 I²C 设定（p.4、p.23）；预充电流 0.25–10 A（p.8）、终止电流 0.25–10 A（p.9）；涓流转预充的 `VBAT_SHORT` 2.8 / 3 / 3.2 V（VSRN 上升，p.9）；输入 VAC 4.2–70 V（p.8），输入电流 IAC_DPM 0.4–20 A（2 mΩ 检流，p.1）；电源路径：没有 BATFET 与 NVDC，系统负载只能接在电池节点上（判断；典型应用图 7-1 是太阳能 MPPT 的接法，SYSTEM 与电池并联，p.59；p.30 的同义建议出自 MPPT 一节）；自主充电，“The charge cycle is autonomous and requires no host interaction”（p.23）；接口：I²C，7 位地址 0x6B（p.35），INT 开漏、低有效 256 µs 脉冲（p.3），PG、STAT1、STAT2 开漏（p.3、p.31），CE 低有效充电使能（p.3），ILIM_HIZ 设输入电流与 HIZ（p.4）；16 位 ADC（p.1；VBAT_ADC REG0x33、IBAT_ADC REG0x2F，p.38）；I²C 看门狗（WATCHDOG = 160 s 的档，p.14）；安全定时默认 12 h（表 6-3 p.23）；反向模式（由电池向输入供电，p.30）本方案不用。与电芯资料的计算比较：Power-Sonic 写过放后先以 0.01C 预充 15–30 min（p.3），26650EC 为 34 mA、3S2P 18650EC 为 30 mA（计算），低于 BQ25756 的预充下限 0.25 A；标准充电在 0.05C 终止，26650EC 为 0.17 A、3S2P 18650EC 为 0.15 A（计算），低于终止电流下限 0.25 A（代价：终止较早；对电芯的影响资料未写，未知）。

### S3 P10：充电输入

受电方式：充电器另配 PD 受电控制器（两颗）：USB-C 座 → TPS25730D 的 VBUS_IN → 内置 PPHV 开关（`IPP_HV` 7 A；环境 ≤ 45 °C，6 A 时 ≤ 65 °C，p.9，S1 的 P10）→ BQ25756 的 VAC 与输入检流电阻。所请求的档位：ADCIN1 设最低、ADCIN2 设最高电压（表 8-4、8-5 p.36）；BQ25756 的 VAC 到 70 V（p.8），所以最高电压可设到 20 V。示例：最低 5 V（ADCIN1 = 0）、最高 20 V（ADCIN2 = 7），I²C 地址 0x20（表 8-3 p.35），与 S2 P10 相同；ADCIN2 编码的两种写法见 S2 的 P10。电流按 ADCIN3、ADCIN4（表 8-6 p.36–37）。在设定范围内具体请求哪一档：所读页未见明文，未知（与 S1、S2 相同）。TPS25730 协商到的电流与 BQ25756 的输入电流限制之间：所读页未见自动配合，须由 ILIM_HIZ 电阻或经 I²C 设定 IAC_DPM 使两者一致（推理）。只有 5 V 来源时：BQ25756 为升降压，VAC ≥ 4.2 V 即可工作（p.8）；Type-C 5 V 3 A 时输入至多 15 W，不计损耗与系统负载时 3S 的充电电流至多 1.37 A（计算：15 W ÷ 10.95 V）；9、12、15、20 V 档 3 A 时为 27、36、45、60 W，对应 2.47、3.29、4.11、5.48 A（计算），实际受电芯的最大充电电流（3.4 A 或 3S2P 的 3.0 A，P05）与 ICHG 设定限制。死电池时表 8-3 的配置为 “AlwaysEnableSink”（p.35）。PD 协商由无固件的控制器完成，不需微控制器。充电口的 D+、D− 的去处：归 kyto 目标全集 C19、C20（R25），本文不定（BQ25756 的引脚表中没有 D+、D− 脚，p.3–5）。

### S3 P11：电量计（BQ34Z100-R2）

位置：电池组侧或载板侧均可（数据手册写 “works independently of battery series-cell configurations”，p.1；位置由更换方式定，P31）；检流电阻在电池负端，“SRP is nearest the BAT– connection”“SRN is nearest the PACK– connection”（p.3），输入不宜超过 ±125 mV（过载时至 ±300 mV，p.15）；多节时 BAT 脚经分压，“The voltage division required is from the highest expected battery voltage, down to approximately 900 mV”（p.15），VEN 脚可开关分压以省其约 45 µA（p.3）；示例：下臂 16.5 kΩ、最高 11.55 V 时上臂 195.2 kΩ（计算，按 p.15 的式）；供电 REGIN 2.7–4.5 V（无限制）、2.45–2.7 V（不写闪存），绝对最大 5.5 V（p.4），所以 3S 时须外加稳压（BQ76942 的 REG1、REG2 可设 1.8–5.0 V、各至 45 mA，p.31，可作来源，推理）；接口：I²C 与 HDQ（p.1），I²C 地址：7 位固定为 1010101，即 0x55（写 0xAA、读 0xAB，`bq34z100r2-trm` p.42），与同一总线上的 BQ25756（0x6B）、BQ76942（0x08）、TPS25730（0x20）不冲突（计算比较）；数据手册只写参见 “BQ34Z100-R2 Technical Reference Manual”，文献号见 TI 产品页（`tipage-bq34z100r2`）；化学体系见 S3 筛选 1.5；告警输出：ALERT 所用的脚随 LED 模式而定（p.15），参考原理图标 “SCL or ALERT”“HDQ or ALERT”（p.12）；须用 TI 的 Evaluation Software 的 BQChem 选定化学 ID，“If no match is found, use the procedure defined in TI's (Mathcad Chemistry Selection Tool (SLUC138)”，并做优化循环（p.16）；所选电芯是否有匹配的化学 ID：未知；工具能否在 macOS 上运行：未查。工作电流 NORMAL < 145 µA、SLEEP < 84 µA、FULL SLEEP < 30 µA（平均，p.1）。

### S3 P12：5 V 转换与供电路径

| 项 | 值 | 出处 |
| --- | --- | --- |
| 路径 | 电芯（3S）→ BQ76942 所控的高侧 CHG、DSG FET（电池组 PACK+）→ 载板电池节点；电池节点同时接 BQ25756 的电池检流电阻（充电）与 LM61460 的 VIN（放电）→ 5 V → CM5 的 5 V 脚 77、79、81、83、85、87 与载板 5 V 负载。放电不经充电器的开关。插着充电器时：VAC → BQ25756 升降压 → 电池节点（电池与 LM61460 并联） | 接法（本方案）；`bq25756` p.59 图 7-1；cm5-ds 表 4 p.19 |
| 拓扑 | 同步降压 | `lm61460` p.1 |
| 输入电压窗口 | LM61460：启动后 3.0–36 V，启动需 3.95 V（`VIN_OPERATE`）（p.4–5，S2 的 P12）。本方案在 LM61460 输入端：只有电池时为电池电压减电池组通路压降（7.5–10.95 V 减压降，计算）；插着充电器时为 BQ25756 调节的电池节点电压，至多 `VBAT_OV` 的 11.55 V（计算，P04）；都在 LM61460 范围内（计算比较） | `lm61460`；`bq25756` p.11 |
| 低电量端（7.5 V）能否稳在 5.1 V | 能（按最大值计算）：式 8（p.30）在 400 kHz 时最低输入 5.62 V（DCR = 0），7.5 V 时 DCR 余量 460 mΩ，每节 2.0 V 的 6.0 V 时 94 mΩ（计算）。电池到 LM61460 的通路压降：BQ76942 的两颗高侧 FET 与检流电阻未选，未知（BQ25756 不在放电通路上） | `lm61460` p.6–7、p.30 |
| 输出电压精度 | `VFB` 初始精度 ±1%（p.6），5.1 V 设定时 5.049–5.151 V（计算，未计分压电阻公差与负载调整），在 CM5 的 4.75–5.25 V 之内（计算比较）（与 S2 的 P12 相同） | `lm61460`；cm5-ds 表 4 |
| 电流能力 | 额定 6 A（p.1）；按低侧限流最小 6.1 A，7.5 V 时 ≥ 6.53 A、10.95 V 时 ≥ 6.82 A（计算，4.7 µH、400 kHz，表 9-2 p.29）；温度：图 9-2（p.29）没有 7.5–11 V 输入的曲线，读数从略 | `lm61460` |
| 限流方式 | 逐周期：高侧峰值与低侧谷值，打嗝（§8.3.12 p.20–21）；没有可设的输出限流（与 S2 P12 相同） | `lm61460` |
| 效率曲线 | 图 9-11、9-12（VOUT = 5 V、400 kHz，VIN = 8、13.5、24 V），图 9-13–9-16（1 MHz、2.1 MHz）（p.35）；表值 95%（VOUT = 5 V、IOUT = 4 A、VIN = 13.5 V，p.8）；7.5 V 输入或 5.1 V 输出的曲线：没有。参考：VIN = 8 V、4 A 约 95–96%（图 9-12，S2 的图读数，只作参考，不作 ⑤ 的效率） | `lm61460` |
| 关断时 | EN 低于 `VEN_WAKE` 0.4 V 进入关断，`ISD` 0.6 / 6 µA（25 °C，p.5），须低于阈值超过 28 µs（p.13）；输出放电：未知（与 S2 P12 相同） | `lm61460` |
| 与 S2 的对照（推理，由接法推出） | 降压接在电池节点上，⑤ 没有充电器开关一项；插着充电器时 BQ25756 对电池节点充电，系统电流由充电器与电池共同承担，充电电流的检流电阻在 BQ25756 输出与电池、系统节点之间（图 7-1 p.59）。电池取下、电池组保护断开或 BQ76942 进入 SHUTDOWN 时，插上充电器能否由 BQ25756 单独把电池节点维持在可用电压、使 5 V 可用：数据手册没有写“无电池时供系统”的工作方式（只有 `VVAC_OK` 的条件写 “no battery”，p.8），未知（S2 的 BQ25798 为 NVDC，“The system keeps operating even when the battery is completely discharged or removed”） | `bq25756`；`bq25798` p.23 |
| 外部电源要求 | CM5 与 CM5IO 的产品简介写外部电源须为 IEC 62368-1 的受限电源或 PS2（cm5-brief p.5、cm5io-brief p.4）；本方案 5 V 的限流方式是 LM61460 的逐周期限流与打嗝，是否满足：不判断（R13） | cm5-brief；cm5io-brief |

### S3 P13：电池侧电流（R12 的两点，计算）

算式 $I_\text{bat} = P_\text{out} / (\eta V_\text{bat})$ 。LM61460 在这两点（7.5–9.6 V 输入、5.0–5.1 V 输出）的效率：数据手册没有（P12），**未知**；表中各格是 η = 1 时的电流（计算；任何 η < 1 都更大，所以是下界），η 未知；只有 R01 ⑤ 的一点（20.9 W、系统截止）另给筛选值（η = 0.90，假设，只用于筛选，R12）。电池组 FET 与检流电阻的损耗另计，未计入。

| 点 | V_bat = 7.5 V（系统截止） | 9.6 V（标称） | 6.0 V（PCM 过放 2.0 V/节，并列） |
| --- | --- | --- | --- |
| 20.9 W（5.1 V、4.1 A） | ≥ 2.78 A；筛选值 3.10 A | ≥ 2.17 A | ≥ 3.48 A |
| 25 W（5 V、5 A，cm5-brief，只作对照） | ≥ 3.33 A | ≥ 2.60 A | ≥ 4.16 A |

对照：电芯最大放电 26650EC 10 A（3C 计算 10.2 A）、18650EC 4.5 A（P05），3S1P 时每节电流等于电池组电流，3S2P 时每节分得一半（计算）；18650EC 3S1P 在 25 W、6.0 V 时 ≥ 4.16 A（下界），与其 4.5 A 的余量随 η 而定，η 未知（只作对照，不是 ⑤ 的点）；保护的过流检测按 P08 的示例设定为 6.00–8.33 A 或 5.00–7.33 A（计算）；BQ25756 不在放电通路上；LM61460 输出 5 A 时仍在额定 6 A 之内（p.1）；电池组连接器额定：未选，未知。

### S3 P14：CM5 的官方供电要求

与 S1、S2 的 P14 相同：

- 上电条件：5 V 单调上升到至少 4.75 V 并保持；5 V 高于 4.75 V 且 `PMIC_EN` 升起后开始上电；5 V 之前任何引脚不得带电（cm5-ds §3.1 p.15）。
- 5 V 输入范围 4.75–5.25 V，脚 77、79、81、83、85、87（cm5-ds 表 4 p.19）。
- 迁移白皮书：“Power supply designs should budget for 5V up to 2.5A”（cm5-tr p.6；数据手册附录 B.3 p.35同义）。
- 产品简介：“Single +5V PSU input supports USB PD for up to 5A @ 5V”（cm5-brief RP-008181-DS-13 p.3）。
- 这些额定值不是整机耗电：预算写 “should budget for”，PD 一行写可请求的电源能力；耗电 “depends on the tasks being run”，表 9 只给典型值（cm5-ds §3.3 p.15、§4.3.3 p.26）。

链接与版本见 `e00-t02-sources.tsv` 的 cm5-ds（RP-008180-DS-7）、cm5-tr（RP-008924-WP-1）、cm5-brief（RP-008181-DS-13）。

### S3 P15：载板 5 V 负载

与 S1 P15 相同（负载一侧与方案无关）：

| 负载 | 标称电流 | 出处 |
| --- | --- | --- |
| 横握产品屏：原生 1，Raspberry Pi Touch Display 2 – 5″ | 背光 5 V 250 mA；TFT 3.3 V 55 mA（经 DSI 座来还是由 5 V 变换：未知）；1.4 W | landscape-proposals：`docs/proposals/kyto-screen-landscape.md:104–105`（casxi-build@128cadd） |
| 横握产品屏：原生 2，Newhaven NHD-6.8-4801280AF-ASXP(-CTP) | 不在 5 V 上：VDD 3.3 V 55 典型 / 72 最大 mA、背光 18 V 170 mA、触摸 3.3 V 12 mA，由载板变换；折到 5 V 的电流：未知（变换器未选） | 同上 `:129–130` |
| 横握产品屏：HDMI，Newhaven NHD-5.0-HDMI-N-RSXP(-CTU) | 模块输入 5.0–7.0 V；5 V 时 560 典型 / 590 最大 mA | 同上 `:154–155` |
| 横握键盘：分立 USB（RP2040） | 未知（提案写“键盘固件运行时：未知”） | `docs/proposals/kyto-keyboard-landscape.md:137` |
| 横握键盘：分立 I²C（TCA8418） | 不在 5 V 上：VCC 1.65–3.6 V，10 µA（振荡器关）至 153 µA（按 1 键，1 MHz，3.6 V） | 同上 `:161` |
| 横握键盘：模组（KeebDeck Basic） | 未知（提案写“标称电流与待机电流：未知”） | 同上 `:209` |
| 翻盖的屏与键盘 | 未知（翻盖的屏与键盘提案未合入） | R09 |
| 风扇 | 未知（风扇未选，kyto 目标全集「装配与散热」） | R09 |
| 对外 USB 口 | 未知（ADR-0041 决策 29：横握至少两个、翻盖至少一个口，额度由「调试与扩展接口」写明）；参考（CM5IO）：两个 USB 3.0 口合计约 1.2 A（cm5io-ds §2.3、§3.4），设计文件的 AP22653W6 与 R12 15 kΩ 按制造商数据典型 1.735 A，两值并列 | ADR-0041 决策 29（`docs/decisions/0041-kyto-long-term-plan.md:186`）；`cm5io-ds` §2.3、§3.4；`cm5io-kicad`；`ap22653` p.5 |
| 其余 | 未知 | — |

合计（计算，与 2.5 A 预算相加，只计已知项；未知项不计，所以都是下界）：

| 横握屏 | 不含 USB 参考 | 含 1.2 A 参考 | 含 1.735 A 参考 |
| --- | --- | --- | --- |
| 原生 1（背光 0.25 A） | 2.75 A | 3.95 A | 4.49 A |
| 原生 2（5 V 一侧未知） | 2.50 A | 3.70 A | 4.24 A |
| HDMI（0.56 / 0.59 A） | 3.06 / 3.09 A | 4.26 / 4.29 A | 4.80 / 4.83 A |

对照（计算比较）：LM61460 额定 6 A、按最小限流 ≥ 6.53 A（P12），高于上表各值；含 1.2 A 参考时 HDMI 屏一行、含 1.735 A 参考时三行都超过 R01 ⑤ 的 4.1 A 核算点；未知项不计，所以都是下界。

### S3 P16：对外 USB 口的电流由谁限

与 S2 的 P16 相同：LM61460 只有整路的逐周期限流（P12），不分口限流；对外 USB 口要由 CM5 的 `VBUS_EN`（脚 111，高有效，RP1 GPIO42 驱动；关机时拉低）所控的外部限流开关限流（cm5-ds §2.4.1 p.8、表 4 p.20；cm5io-ds §3.5 p.6），器件未选，额度未知。CM5 资料的三种写法并列：迁移白皮书 “usb_max_current_enable is always 1 on CM5; the IO board design should take the total USB current required into consideration”（cm5-tr p.6）；Compute Module 文档写 CM5IO 接 5 V 3 A 电源时 “600 mA peripheral limit”（rpi-docs `compute-module/introduction.adoc:237`）；CM5IO 数据手册写两个 USB 3.0 口合计约 1.2 A（cm5io-ds §2.3）。

### S3 P17：CC 是否接到 CM5；PSU_MAX_CURRENT

与 S1、S2 的 P17 相同：CC 不接到 CM5：USB-C 座的 CC1、CC2 接 TPS25730（充电），CM5 的脚 94、96 不接（本方案接法；CM5 的 PD 受电在模块上，cm5-ds 表 4 p.20）。CC 不接时 PSU_MAX_CURRENT 的官方写法并列：EEPROM 文档标 “Raspberry Pi 5 only”，并写它让固件 “skip USB power-delivery negotiation”（rpi-docs `eeprom-bootloader.adoc:628–630`）；CM5IO 数据手册对 CM5IO 写加 `PSU_MAX_CURRENT=5000` 可关掉电源不足 5 A 的警告（cm5io-ds §2.1 p.5）；`/chosen/power` 的 `max_current` 写台式电源要定义 `PSU_MAX_CURRENT`（rpi-docs `configuration/reference.adoc:1066`，该节标 “Raspberry Pi 5 only”）。须不须写由选型 ADR 与 W16 定；写 EEPROM 须负责人授权，本任务不写。CC 不接时 CM5 固件的行为：官方资料未写，未知。

### S3 P18：电源按钮与使能

- `PWR_Button`（脚 92，内部 10 kΩ 上拉到 5 V）与 `PMIC_EN`（脚 99，内部 100 kΩ 上拉到 5 V）的接法与 S2 的 P18 相同（cm5-ds 表 3、表 4；cm5io-kicad `CM5_GPIO.kicad_sch:20117`；`docs/architecture/hardware-platform.md:30`；`plans/krepi-target-scope.md:314`）：按钮一端接 `PWR_Button`、一端接地；`PMIC_EN` 由载板以开漏拉低，宜只在操作系统关机后拉低，krepi 不驱动它；长拉强制关机两值 “more than 5 seconds”（cm5-ds 表 3）与 “7 seconds”（cm5-tr p.4）。
- 所需的电源控制逻辑与能否不用微控制器：**做法甲（不撤 5 V）**：电池组保护闭合时 LM61460 常开（EN 接 VIN 或接电池欠压分压），关机后靠 `POWER_OFF_ON_HALT=1`（CM5 默认）使 PMIC 进入 STANDBY（rpi-docs `eeprom-bootloader.adoc:60–69`），不需额外逻辑，不需微控制器。**做法乙（关机后撤 5 V 或拉低 `PMIC_EN`）**：需一个由按钮置位、由“关机已完成”信号（P22）复位的锁存，去驱动 LM61460 的 EN（`VEN` 1.263 V 典型，偏差两种写法 ±5% 与 “8.1% tolerance” 并列，回差为 `VEN` 的 24 / 28 / 32%，低于 0.4 V 为关断，p.5、§8.3.1 p.13，与 S2 P18 相同）或拉低 `PMIC_EN`；可用分立电路做（器件未选），不必用微控制器；用微控制器时按 ADR-0039 决策 7 与 DB71 写为代价。按钮若同时接到载板的锁存，接到 CM5 一侧须保持开漏，CM5 断电时不得给该脚加电压（cm5-ds §3.1、§4.2.1）。
- 保护器件一侧另有的硬件动作（只记，不作电源按钮）：BQ76942 的 DFETOFF、CFETOFF（或 BOTHOFF）脚可不经总线关断 DSG 或 CHG FET（§12.7 p.47）；RST_SHUT 拉高 1 s 进入 SHUTDOWN，关断保护 FET（§12.6 p.47）。这两者都直接断开电池组输出，不经操作系统关机，与 cm5-ds §3.2 的“先关操作系统”不同，只能作故障或运输时的手段（判断）。BQ25756 没有运输模式或系统电源复位脚（所读页未见）。

### S3 P19：插拔充电器与 PD 重新协商时 5 V 轨是否保持

电池在且电池组保护闭合时保持（按接法推出，推理）：5 V 由接在电池节点上的 LM61460 供给，电池与该节点直接相连（BQ25756 典型应用图 7-1 的接法，p.59），插拔充电器或 TPS25730 重新协商只改变 BQ25756 是否向该节点输出，电池始终在节点上；节点电压在 7.5–11.55 V 之间（P04），高于 LM61460 的最低输入（4.1 A 时 5.62 V 加 DCR 项，计算，P12）。过渡时的压降与时长：数据手册未给，未知。电池取下、电池组保护断开或 BQ76942 进入 SHUTDOWN 时：BQ25756 能否单独维持节点、5 V 能否保持：未知（P12）。Raspberry Pi 文档的通用 NOTE（CM5 掉电时重新协商可能使其启动）针对 CM5 自己经 CC 受电的接法（rpi-docs `power-supplies.adoc:13–15`），本方案 CC 不接 CM5，是否适用：未知（与 S1、S2 相同）。

### S3 P20：按键关机的信号顺序

与 S2 的 P20 相同（5 V 转换器同为 LM61460）：

1. 运行中短按 → `PWR_Button` 低 → GPIO20 的 KEY_POWER（`docs/architecture/hardware-platform.md:30`）；运行中固件是否另有动作：未核对（`docs/architecture/hardware-platform.md:40`）。
2. krepi 电源服务保存文档、停服务，经 PSCI SYSTEM_OFF 交固件关断（`plans/krepi-target-scope.md:314`）；`POWER_OFF_ON_HALT` 在 CM5 上默认 1，PMIC 进入 STANDBY（rpi-docs `eeprom-bootloader.adoc:60–69`）。
3. 载板判断关机已完成（P22 的任一方式）。
4. 做法甲：到此为止，5 V 与 `PMIC_EN` 都不动。做法乙：载板拉低 `PMIC_EN`（最低功耗），或撤 5 V（LM61460 EN 低于阈值超过 28 µs，P18）；数据手册把两者写作二选一，两者都做时的先后：未知（cm5-ds §3.2 p.15）。
5. 再上电：做法甲，短按 `PWR_Button`（“power on from previous software powered off state”，cm5-ds 表 4）；做法乙，按钮先置位锁存使 LM61460 软启动（`tSS` 3.5 / 5 / 7 ms，p.7）、5 V 单调升到 ≥ 4.75 V，再使 `PMIC_EN` 升起（cm5-ds §3.1）。LM61460 软启动是否单调：未知（与 S2 P20 相同）。

### S3 P21：低电量关机的信号顺序

1. 电量计告警：BQ34Z100-R2 经 I²C 的剩余电量与电压（krepi 轮询），或其 ALERT 输出接 CM5 的一个 GPIO 中断（所用的脚随 LED 模式，P11）；告警条件由 Alert Configuration 寄存器选定，默认值为 0，即不使能任何告警（`bq34z100r2-trm` p.38、p.51），要在配置中使能低电量等告警。另可用 BQ76942 的 ALERT（可设为开漏，p.47；其告警的掩码与条件见 `bq76942-trm`，本提案不设定）与 BQ25756 的 ADC（VBAT_ADC，p.38）作补充读数。
2. krepi 保存与服务停止、SYSTEM_OFF（同 P20 第 2 步）。
3. CM5 断电：同 P20 第 3–4 步。
4. 后备（krepi 未能完成时）：(a) LM61460 的 EN 接电池分压作精确欠压关断（§8.3.1 p.13，式 1），阈值与回差未定，不在本提案中；这是硬断 5 V，只作后备（判断，与 S2 P21 相同）。(b) BQ76942 的 CUV 关断 DSG FET（设定见 P08；CUV 默认关闭，要在 OTP 中使能，`bq76942-trm` p.158）；另可设为按最低单节电压或电池组总电压自动进入 SHUTDOWN（§13.5 p.51）。不设 (a) 时，电池低于约 5.6 V（计算，P12）后 5 V 才会掉出稳压，在 3S 的窗口内（≥ 6.0 V）不出现这一情形，受控关断依靠 (a) 或 CUV（推理）。
5. 再上电：插上充电器后，若 BQ76942 在 SHUTDOWN，LD 脚上的电压高于 `VWAKEONLD`（0.8 / 1.45 / 2.25 V，p.9）时退出（“such as when a charger is attached in series FET configuration”，p.52），按 OTP 设定启动约 200–300 ms（p.52）；若只是 CUV 断开，最小单节电压回到 CUV 阈值加回差（默认 2 步，计算 101.2 mV）以上并保持恢复时间后恢复（`bq76942-trm` p.178）；BQ25756 在 VSRN 低于 `VBAT_SHORT` 时涓流、其后预充（p.9、p.23）；电池节点恢复后 LM61460 启动（需 3.95 V，p.5），CM5 按 P20 第 5 步。

### S3 P22：PMIC_EN、PWR_Button 与 5 V 切断的先后；载板判断关机已完成

与 S1、S2 的 P22 相同：

- 先后：先关操作系统，再撤 5 V 或拉低 `PMIC_EN`（二选一，cm5-ds §3.2）；`PMIC_EN` 只宜在关机后拉低（cm5-ds 表 3）；上电时先 5 V、后 `PMIC_EN`（cm5-ds §3.1）；断电或关机时任何引脚不得有外部电压（cm5-ds §4.2.1）。
- 判断关机已完成的可选方式（依据）：`LED_nPWR`（脚 95，3.3 V 低有效，须缓冲）“When the board is powered but shut down, the LED lights up”（cm5-ds §2.10 p.13）；`CM5_3.3V`（脚 84、86）在断电或 `PMIC_Enable` 拉低时关闭（cm5-ds 表 4、§3.4），且 `POWER_OFF_ON_HALT=1` 时 halt 关掉 PMIC 的全部输出（rpi-docs），可作掉电判据；`VBUS_EN`（脚 111）“When CM5 is shutdown, the VBUS_EN is pulled low”（cm5io-ds §3.5 p.6）。三者的时序数值归 W16，不写。

### S3 P23：到 CM5 的信号与 krepi 需要的驱动

| 信号或总线 | 器件 | 到 CM5 | krepi 需要的驱动 |
| --- | --- | --- | --- |
| I²C | BQ25756（7 位 0x6B，p.35）、BQ76942（8 位写 0x10、读 0x11，即 7 位 0x08，可由配置改，p.53）、BQ34Z100-R2（7 位 0x55，`bq34z100r2-trm` p.42）、TPS25730（0x20，可选，只读状态） | CM5 的一条 I²C（经 RP1 的 I²C 控制器；哪一条由载板设计定），上拉到 `CM5_3.3V`，使 CM5 断电时总线不带电（cm5-ds §2.9、§4.2.1）；电池组侧的两颗在电池组内由 BQ76942 的 REG1 等供电时，CM5 断电而电池组仍上电，总线两侧的上拉与隔离方式须另定（推理；cm5-ds §4.2.1 的“断电时任何引脚不得有外部电压”） | RP1 I²C 控制器驱动；BQ25756 寄存器驱动（充电状态 REG0x21、ADC、故障、看门狗；与 S2 的 BQ25798 同址而寄存器表不同）；BQ76942 的命令与子命令驱动（见 `bq76942-trm`）；BQ34Z100-R2 的命令集驱动（标准与扩展数据命令见 `bq34z100r2-trm` §2.1–2.2，p.13、p.18） |
| 中断 | BQ25756 INT（开漏，低有效 256 µs 脉冲，p.3）、PG、STAT1、STAT2（开漏，p.3）；BQ76942 ALERT（可设为高有效、低有效或开漏，p.47）；BQ34Z100-R2 ALERT（可选，P11）；TPS25730 CAP_MIS（开漏，可选，p.5）；LM61460 PGOOD（开漏，可选，p.3） | RP1 的 GPIO 输入，上拉到 `CM5_3.3V` | RP1 GPIO 与中断驱动 |
| 电源键 | `PWR_Button` | 脚 92 → BCM2712 GPIO20（`docs/architecture/hardware-platform.md:30`） | BCM2712 GPIO 按键事件 |
| 关机交接 | — | PSCI SYSTEM_OFF（`plans/krepi-target-scope.md:314`） | 固件调用 |
| 电池组与载板一级的关断与运输模式脚（不到 CM5） | BQ76942 RST_SHUT（拉高 1 s 进 SHUTDOWN，p.47）、DFETOFF / CFETOFF（p.47），SHUTDOWN 的退出靠 TS2 拉低或 LD 加压（p.52），也可经 I²C 子命令进入（p.51）；LM61460 EN（P18）；BQ25756 CE（低有效充电使能）、ILIM_HIZ（HIZ，p.3–4） | 由做法乙的锁存、按钮或电池组接口驱动（P18），不接 CM5 的引脚；经 I²C 发 SHUTDOWN 子命令时由 krepi 发出 | 发 SHUTDOWN 子命令的驱动（含在 BQ76942 驱动中）；是否由 krepi 进入运输模式：由选型 ADR 定 |

### S3 P24：关断、软件关机与 RTC 保持三种状态的标称电流

都是典型值（cm5-ds §3.3 p.15、表 9 p.26–27）：关断（`PMIC_ENABLE < 0.4 V`，Ishutdown）1.3 mA；软件关机（`PMIC_ENABLE > 2 V`，Ishutdown）3 mA；RTC 保持（IVBAT）Vin = 0 V 时 6 µA、Vin = 5 V 时 1.7 µA。软件关机对应哪一种 `POWER_OFF_ON_HALT`：未知。本方案在 CM5 之外的待机项（只列出处中的值，不合计；条件与本方案的电压不同处照写）：LM61460 不开关时 `IQ_VIN` 9 / 18 µA，EN = 0 时 `ISD` 0.6 / 6 µA（25 °C，p.5）；BQ25756 只有电池、ADC 关时 17 µA（典型）、ADC 开时 500 / 700 µA（VBAT = 28 V，p.8）；BQ76942 NORMAL 286 µA、SLEEP 24–41 µA、DEEPSLEEP 9.2–10.7 µA、SHUTDOWN 1 / 3.1 µA（典型值在 VBAT = 55 V，p.10）；BQ34Z100-R2 NORMAL < 145 µA、SLEEP < 84 µA、FULL SLEEP < 30 µA（平均，p.1），分压约 45 µA（VEN 可关，p.3）。

### S3 P25：RTC 后备（VBAT）

VBAT（脚 76）2.5–3.5 V、典型 3 V；Vin = 0 V 时 6 µA、Vin = 5 V 时 1.7 µA（cm5-ds 表 4、表 9）；表 3 写它为 RTC 提供后备，“so that it can keep time even when the board is off”，§3.1 写 5 V 之前任何引脚不得带电，按 R17 两句并列。

- **做法 (a) 主电池经稳压器给 VBAT（研究倾向）：** 本方案电池窗口 7.5–10.95 V，满充 10.95 V 高于上限 3.5 V，须稳压（计算比较）；稳压器的输入须承受电池节点的上限 11.55 V（BQ25756 `VBAT_OV` 最大，计算，P04）；电池在 7.5 V 时距 3.5 V 有 4.0 V 余量，S1 中“压差须 ≤ 0.5 V”的约束在 S3 不出现（计算）。稳压器接在电池组保护 FET 之后时，CUV 断开、BQ76942 进入 SHUTDOWN（运输模式）或取下电池组后失电，要重新校时（DB90 的代价）；接在 FET 之前（电池组内）时，保护断开后仍从电芯取电，与过放保护的目的相抵（推理，与 S1、S2 相同）。电池组内的另一种来源：BQ76942 的 REG1 或 REG2 可设 3.0 V（p.31），在 SHUTDOWN 时关闭（p.47、p.51），所以同样在运输模式后失电（推理）；用它时 VBAT 线须经电池组接口，稳压器型号或 REG 的分配：未选。
- **做法 (b) CR2032 一类纽扣电池：** 与 CM5IO 相同，BT1 正极直接接脚 76（cm5io-kicad；cm5io-ds §2.4），寿命 “> 3 years”（cm5-ds 表 3）与 “up to 5 years”（cm5io-ds §2.4）两值并列；多一个电池座与警示位置，对外分发按 UL 4200A（原文未读）；装在设备中的纽扣电池不在试验概要的提供义务之内（cfr-173-185 (a)(3)）。

### S3 P26：与 krepi/0.1/F01/T05 D1 六项的对应

| 项 | 本方案由什么提供 |
| --- | --- |
| 电量 | BQ34Z100-R2，经 I²C（命令集见 `bq34z100r2-trm` §2.1–2.2）；BQ76942 的单节电压、电流与库仑计（p.1）与 BQ25756 的 ADC（VBAT_ADC、IBAT_ADC，p.38）可作补充读数。LFP 的电量估计要匹配的化学 ID（P11），所选电芯有无：未知 |
| 充电状态 | BQ25756 的 REG0x21 Charger_Status_1 中 CHARGE_STAT（p.23、p.38）经 I²C，INT 脉冲提示变化（p.31）；STAT1、STAT2、PG 脚可另接 GPIO（p.31）；PD 协商结果可选经 TPS25730 的 I²C 或 CAP_MIS |
| 背光 | 见产品屏提案（不属本方案的器件） |
| 自动休眠 | 本方案器件无关；按 `plans/krepi-target-scope.md:314`，截至 2026-11-11 未见官方文档说明 BCM2712 支持挂起到内存，只能是 CPU idle 加关屏，或关机、待机后由电源键或 RTC 闹钟唤醒（重新启动） |
| CPU 空闲 | 不适用 |
| 低电保存关机 | 电量计告警（P21 第 1 步）→ krepi 保存与停止 → SYSTEM_OFF → 载板按 P22 判断后撤 5 V 或拉低 `PMIC_EN`；LM61460 EN 的电池欠压关断与 BQ76942 的 CUV、自动 SHUTDOWN 为后备 |

### S3 P27：定容量与续航之前要实测的项；续航算式

| 项 | 测什么 | 在哪块板上测 |
| --- | --- | --- |
| 空闲 | CM5 5 V 输入电流；LM61460 输入（电池节点）电流与电池电流 | CM5 与官方 CM5 IO Board（5 V 台式电源）；电源原型板（3S 电池、BQ76942、BQ34Z100-R2、BQ25756、LM61460） |
| 计算负载 | 同上，满载与降频前后 | 同上 |
| 显示与外设 | 所选屏、键盘、对外 USB 的 5 V 电流 | 电源原型板接所选样件 |
| 风扇与温度和降频 | 风扇电流；SoC 温度与降频时的功率；LM61460、BQ25756 与电池组的温升 | 电源原型板加外壳样件 |
| 关机与唤醒 | P24 三种状态与本方案待机项的合计；做法甲与做法乙的差别；BQ76942 SHUTDOWN 与唤醒 | 电源原型板 |
| 降压效率 | 5.1 V 输出、电池节点 7.5–11 V、各负载电流下的效率（数据手册没有该曲线） | 电源原型板 |
| 电量计与保护阈值 | LFP 平台段的电量读数（研究写 LFP 的开路电压中段很平、只测电压的方法分辨率低，研究标“未核对”，`docs/research/kyto-target/w-power-thermal.md:313`）；COV、CUV、OCD 的实际动作点与 P08 的窗口 | 电源原型板 |
| 无电池时的供电 | 取下电池组或保护断开时插上充电器，电池节点与 5 V 的行为（P12、P19 的未知） | 电源原型板 |
| 均衡 | 三节的电压差与均衡电流（外接电阻定） | 电源原型板 |

实测归 kyto 目标全集「电源原型与测量」，0.1 不测。续航算式（不写数值；输入都待测或待选）：

- 横握： $t_\text{L} = \dfrac{n_\text{s} \cdot n_\text{p} \cdot C_\text{cell} \cdot V_\text{nom,cell} \cdot k}{\big(P_\text{CM5} + P_\text{scr} + P_\text{kbd} + P_\text{fan} + P_\text{USB} + P_\text{other}\big)/\eta_\text{buck} + P_\text{path} + P_\text{stby}}$ ，示例构型 $n_\text{s} = 3$ 、 $n_\text{p} = 1$ 、 $C_\text{cell} = 3.4$ Ah、 $V_\text{nom,cell} = 3.2$ V（P06）。
- 翻盖：同式，示例构型 $n_\text{s} = 3$ 、 $n_\text{p} = 2$ 、 $C_\text{cell} = 1.5$ Ah、 $V_\text{nom,cell} = 3.2$ V（P06）。

$k$ 为从满充到 7.5 V 截止可用的能量比例（未知，待测）， $\eta_\text{buck}$ 为该负载与电池电压下 LM61460 的效率（未知，待测）， $P_\text{path}$ 为电池组 FET 与检流电阻的导通损耗（ $I^2R$，器件未选，待测）， $P_\text{stby}$ 为 P24 所列的载板与电池组待机项（待测）。

### S3 P28：CP-2：渠道、样件与开箱核对

查询日期 2026-11-15；页面副本的 SHA-256 见[出处](#出处)；单价为美元；标称交期在 LCSC 与 TI 商店页面都未见，写“未知”，JEM 写 “Call for Lead Time”；经销商的授权状态未查（R01 ③ 不作条件）。TI 商店价格的阶梯为页面 `tieredPriceList`，库存状态为页面 schema.org 的 `availability`。

| 器件（订购型号） | 渠道 | 库存 | 最小订购量 | 单价区间 | 交期 |
| --- | --- | --- | --- | --- | --- |
| PSL-FP-IFR26650EC | JEM Systems | Backorder；Phoenix 0、Atlanta 0 | 未知 | 6.95（单一价） | “Call for Lead Time”（未知） |
| 同上 | TRC Electronics | “End of Life … no longer available from TRC Electronics” | — | — | — |
| PSL-FP-IFR18650EC | JEM Systems | Backorder；两地 0 | 未知 | 3.05（单一价） | “Call for Lead Time”（未知） |
| 同上 | TRC Electronics | 同 26650EC，End of Life | — | — | — |
| BQ76942PFBR | LCSC C2692351 | 0 | 1（整盘 1000） | 1+ 8.0121；10+ 7.0634；30+ 6.2808；100+ 5.7958 | 未知 |
| 同上 | TI 商店 | BQ76942PFBR OutOfStock；BQ7694202PFBR（I²C）OutOfStock；01、03、04（SPI）InStock | 未知 | 1–99 4.632；100–249 4.059；250–999 2.845；1000+ 2.293（各版本同价） | 未知 |
| BQ25756RRVR | LCSC C19272232 | 3545 | 1（整盘 3000） | 1+ 4.8523 至 1000+ 3.0226 | 未知 |
| 同上 | TI 商店 | OutOfStock | 未知 | 1–99 6.328；100–249 5.159；250–999 4.055；1000+ 3.439 | 未知 |
| BQ34Z100PWR-R2 | LCSC C7220642 | 5676 | 1（整盘 2000） | 1+ 5.5946 至 1000+ 3.7171 | 未知 |
| 同上 | TI 商店 | InStock | 未知 | 1–99 5.269；100–249 4.295；250–999 3.376；1000+ 2.864 | 未知 |
| TPS25730DREFR | LCSC C22438973 | 1018 | 1（整盘 3000） | 1+ 3.4277 至 1000+ 2.2312 | 未知 |
| 同上 | TI 商店 | OutOfStock | 未知 | 1–99 3.44 至 1000+ 1.703 | 未知 |
| LM61460AANRJRR | LCSC C2864505 | 0 | 1（整盘 3000） | 1+ 1.1811 至 100+ 1.115 | 未知 |
| 同上 | TI 商店 | OutOfStock | 未知 | 1–99 4.262 至 1000+ 2.316 | 未知 |
| BQ76942 的外接 FET、检流电阻、REGIN 预稳压管；BQ25756 的 4 颗 MOSFET、电感、两个检流电阻；LM61460 的电感；BQ34Z100-R2 的分压与稳压；做法乙的锁存 | 未选 | — | — | — | — |

未取的型号的快照（只作比较输入）：BQ25756ERRVR LCSC C22427194 库存 61、1+ 6.7862 至 100+ 4.9494，TI 商店 OutOfStock、1–99 5.693 至 1000+ 3.094；BQ76952 TI 商店 1–99 5.061 至 1000+ 2.751；BQ76905RGRR TI 商店 OutOfStock、1–99 2.02；BQ24630RGER TI 商店 InStock、1–99 3.824。

- **建议的样件数量（理由）：** 每种 IC 5 颗：两族共用同一电源核心，2 块电源原型板各 1 颗，另 3 颗供 QFN、TQFP、TSSOP 封装返修与替换；BQ76942 另因 OTP 只能写一次，写错的器件不能再用（OTP 的性质，推理），可再加 2 颗；电芯按 P06 两族各 1 组、各加 1 组备用：横握 3S1P 26650EC 6 节、翻盖 3S2P 18650EC 12 节（计算：2 组 × 3 节、2 组 × 6 节），同一组的电芯宜同批（Power-Sonic 资料未写配对要求，“Construct custom battery design by placing two or more cells in parallel and/or series”，p.1；配对要求：未知）。
- **授权与前提：** 样件采购须负责人按 TS-11 授权；电池样件另以选型 ADR 写定的处置规则为前提（DB13：处置规则写定之前不用锂电芯，R26）。
- **开箱核对项：** 型号（与订购型号、数据手册订购附录一致；电芯核对题名型号）、数量、外观、随附资料。
- **停产、限购或运输限制（有出处的）：** 经销商 TRC 写两款电芯 “End of Life … discontinued by the manufacturer”`trc-26650ec`、`trc-18650ec`，制造商产品页 404 `ps-page-26650ec`、`ps-page-18650ec`（停产的出处，② 的读法见 S3 筛选 1.8）；JEM 写 “Ground shipping required (Hazardous)” 与 “Non-Returnable Item (NCNR)”`jem-26650ec`、`jem-18650ec`；本方案选定的 TI 器件在 TI 产品页都为 ACTIVE；BQ76942PFBR 与 LM61460AANRJRR 当日 LCSC 库存 0、TI 商店无货（作代价）；未取的 TPS25750 为 “NOT RECOMMENDED FOR NEW DESIGNS”，FUSB302BVMPX 为 “Last Shipments”。

### S3 P29：电芯的保护电路、充放电、存放与运输条件（Power-Sonic 资料）

- 保护：须接 PCM 或 BMS，过充 3.7 V、过放 2 V、过流按最大持续额定（p.3，P08）；“Please use enough insulation layers between wiring and the cell to prevent short circuits within the battery pack”（p.3）。
- 充电：标准 0.5C CC 到 3.65 V、再 CV 到 0.05C（p.1、p.2）；最大 1C（p.1）；充电电压不得超过 3.7 V，“The charger shall be designed to comply with this condition”（p.2）；充电 0–45 °C（p.1、p.2）；过放到 2 V 以下后先以 0.01C 预充 15–30 min，每节在预充时间内到不了 3 V 时充电器须停止并显示异常（p.3；与 BQ25756 预充下限的比较见 P09）；禁止反充（p.2）。
- 放电：不超过最大放电电流（p.3）；−20–60 °C（p.1），推荐 15–35 °C，电芯表面不得超过 80 °C（p.1）。
- 存放：长期存放 −10–35 °C、45–85% RH，宜在 25 °C、每节 3.3–3.4 V 存放（p.1）；25 °C、50% 荷电存放 1、3、6 个月的保持率 90%、85%、80%，恢复率 95%、90%、85%（p.1）。
- 运输：数据手册写 “UN 38.3 certified”（p.1），运输条件的其余内容未写；经销商 JEM 写陆运危险品（P28）。
- 更换：“If a cell needs to be replaced, please contact Power Sonic. End users should not replace cells.”（p.3，不联系；与 P31 有关）。
- 两款文档的上述各条相同（`ps-26650ec` 与 `ps-18650ec` 的同页），26650EC 的过放一句写作 “2.V”。

### S3 P30：运输负担三项

| 项 | 本方案 |
| --- | --- |
| UN 38.3 试验概要能否取得 | 能：制造商公开的 “Lithium Cells or Batteries Test Summary”（Version 05，May 2025）列 PSL-FP-IFR18650EC（TL4，Pass，报告日期 1/23/2014，p.3）与 PSL-FP-IFR26650EC（TL4，Pass，9/29/2018，p.4）`ps-un383`；数据手册写 “UN 38.3 certified”（p.1）。概要是否含 173.185(a)(3) 的全部要素：不核对（R21） |
| 自组电池组是否须另做试验 | 须：3S（3S1P、3S2P）是多节电池，“subject to these tests regardless of whether the cells used to construct the battery are of a tested type”（cfr-173-185 (a)(1)）；两种电池组（两族各一）各须试验（P07）；S1 中“单节电池视作电芯”与“两块单节电池组并接”的情形在 S3 不出现（判断） |
| 样机寄送与随身登机 | 按 173.185(e) 免试验寄送的样机电池不得由客机运输（cfr-173-185 (e)(7)）；旅客随身的电池须为经 38.3 试验的型号（cfr-175-10 (a)(18)），未试验的样机电池组不能随身登机（电芯已试验不改变这一点，(a)(1)） |

### S3 P31：更换方式

- **工具可拆的电池组：** BQ76942 与 BQ34Z100-R2 随电池组（电池组一级保护、均衡与电量计，学习数据与 OTP 设定随组走），两个中点只在电池组内；电池组接口为 PACK+、PACK−、SCL、SDA，可选 ALERT、BQ76942 的唤醒或关断线（P07、P23），比 S1、S2 多 1–3 根信号线（推理）；要电池组连接器（型号与额定未选，须承载 P13 的电流：筛选点 3.10 A，25 W 时 ≥ 3.33 A，比 S2 小）；电池组单独寄送或更换时按多节锂电池组（P30）；外壳首版按“可开门”留电池仓（ADR-0041 决策 28，只作说明）。代价：连接器与锁扣的空间、接触电阻处的发热（数值未知）、电池组外壳与保护板（TQFP-48 7 × 7 mm 加外接 FET）要做成独立部件。电芯级的更换：Power-Sonic 写 “End users should not replace cells”（p.3），只换电池组（判断）。
- **内置电池：** 电芯与 BQ76942 可放在同一组件内、焊线或固定连接器接载板，也可把 BQ76942 放在载板一级（R07 允许），此时三节的单节电压线（VC0、VC1、VC2 与 VC10，未用的 VC 脚短接，p.35）与均衡电流要经线束接到载板（推理，由接法）；BQ34Z100-R2 放在载板侧；更换要开壳；运输时随设备。代价：维修与更换不便，与 A07 的“工具可拆的电池组”方向不同（`docs/decisions/0039-kyto-form-families-and-cm5-platform.md:83`）。
- 结论由选型 ADR 写（A23、A07），不预选。两种做法都不改变 S3 筛选 1.7 选定的载板器件。

### S3 P32：CP-3 配合项

| 项 | 横握 | 翻盖 | 出处 |
| --- | --- | --- | --- |
| 电池尺寸（计算，只计电芯） | 3S1P 26650EC：并排 26.2 × 78.6 × 65.7 mm，或一字排开 26.2 × 26.2 × 197.1 mm，或分置；255 g | 3S2P 18650EC：单层并排 18.2 × 109.2 × 65.0 mm，240 g | P06 |
| 固定 | 圆柱电芯的支架或胶固定，串并联的连接方式（点焊镍片等）：规格书未写，未知；端子为 Button（数据手册）或 FLAT（简表），两值并列；BQ76942 保护板在电池组内（工具可拆时） | 同左 | `ps-26650ec`、`ps-18650ec` p.1；`ps-summary` p.2 |
| 散热 | 降压损耗 $P_\text{loss} = P_\text{out}(1/\eta - 1)$（计算式，η 未知）；LM61460 的 RθJA 两值（S2 的 P32）；BQ25756 热关断 150 °C（p.11）；电芯放电温度上限 60 °C、表面上限 80 °C、推荐 15–35 °C（P05） | 同左 | `lm61460`；`bq25756`；P05 |
| 载板器件占位 | LM61460 4.00 × 3.50 mm（VQFN-HR-14），电感 4.7 µH（型号与尺寸未选）；BQ25756 6.0 × 5.0 mm（VQFN-36，p.1），外接 4 颗 MOSFET、电感与两个检流电阻（型号与尺寸未选；图 7-1 的 10 µH 与 60 V MOSFET 是 4S、15 A 太阳能例，不适用）；TPS25730D 4.00 × 6.00 mm（QFN-38）；BQ34Z100-R2 5.00 × 4.40 mm（TSSOP-14，p.1，载板侧时）；BQ76942 7 × 7 mm（TQFP-48，p.1，在电池组内） | 同左 | `lm61460` p.1；`bq25756` p.1、p.59；`tps25730` p.1；`bq34z100r2` p.1；`bq76942` p.1 |
| 按钮 | 一个电源按钮接 `PWR_Button`（可同时接载板锁存，P18）；BQ76942 的 SHUTDOWN 唤醒可用 TS2 接地的开关（p.52），是否另设按钮由形态提案定；所需空间：未知（按钮与开关未选） | 同左 | `cm5-ds` 表 3、表 4；`bq76942` |
| 接口位置 | 一个 USB-C 充电口（TPS25730）；电池组接口（工具可拆时为连接器）；对外 USB host 口至少两个（另由 C19 定）；所需空间：未知（USB-C 座、电池组连接器与 USB host 座未选） | USB-C 充电口；电池组接口；对外 USB host 口至少一个；所需空间：同左，未知 | ADR-0041 决策 29（`docs/decisions/0041-kyto-long-term-plan.md:186`） |
| krepi 配合项 | 引 P18–P26 | 同左 | — |

## 推荐默认

**S2：锂离子 2S，降压到 5 V。** 这是起草建议，不是决定；选型 ADR 由负责人写（D5），要等两份形态 ADR 合入（R30）。

理由：

1. **电流。** 同样两节电芯，S2 的电池电流约为 S1 的一半（20.9 W、系统截止时 3.87 A 对 7.74 A，筛选值；25 W 时 ≥ 4.16 A 对 ≥ 8.33 A，η = 1 的下界；S1 P13、S2 P13）。电芯、电池组保护的过流设定、连接器与线径都按这个电流核（R12）。
2. **电源路径。** BQ25798 的 NVDC 使电池耗尽、电池组保护断开或取下时，插上充电器系统仍有 5 V（S2 P12）。S1 的升压只能绕过充电器的电源开关接在电池上，这时没有 5 V（S1 P12）；S3 的 BQ25756 没有电源路径，未知（S3 P12）。
3. **器件与资料。** S2 的各类器件都有现行数据手册与订购状态；电芯与 S1 相同，在 Digi-Key 有货、状态 Active（S2 P28）。S3 的电芯制造商产品页 404，经销商写已停产（S3 P28），与 A07 方向中的“长期可得的器件”（ADR-0039 决策 8）相违的风险最大。
4. **两族。** 两族都是 2S、同一电池组接口，按 W17 的第二种（串数与接口一致、电池组按族）共用 BQ25798、TPS25730D 与 LM61460（S2 P07）。
5. **重量。** 同为约 30 Wh 级，S2 的电芯重量约为 S3 的 0.6 倍（翻盖示例 140 g 对 240 g，计算）。

代价与改推其他方案的条件：

- S2 要均衡，均衡电流由外接电阻定，数值未知（S2 P08）；降压在每节 3.0 V 时的余量约 94 mΩ（计算，S2 P12），电感与电池组通路的电阻都要计入，器件未选。若形态 ADR 只容得下一节电芯的厚度与长度，或实测证明 1S 的电流与发热可接受，改推 S1。
- LM61460 当日在 LCSC 与 TI 商店都缺货（S2 P28）。到样件采购时仍缺货，可在 S2 内改用同样通过 ⑤ 的 TPS566238，但它的低电量端只按典型值算过，要先另核（S2 筛选 1.6）；这是器件的替换，不改方案。
- 若负责人取磷酸铁锂的化学体系（A04），并且能找到在售、资料公开、有经销商公开页面的 LFP 电芯（S3 筛选 1.8），改推 S3。
- 推荐默认不预选更换方式（R22）与 RTC 后备的做法（R17）：两者在 S2 P31、P25 中各写两种做法与代价，由选型 ADR 写。研究倾向主电池经稳压器给 `VBAT`、不设纽扣电池（DB90）；选工具可拆的电池组时，每次换电池都要重新校时，这一代价随更换方式一并考虑。

受影响的判据：D5（选型 ADR 写三种结论之一，选定时写两族电池组各是工具可拆还是内置，授权电池样件时写处置规则，R31）、D6（kyto 文档的 Power 一行，R32）。

## 不在本提案中

照抄任务行的不含：

- 电源的接线原型与测量，含 CM5 与官方 CM5 IO Board 的上电（kyto 目标全集「电源原型与测量」）；
- 电源管理服务（krepi 目标全集 0.3「电源、热与生命周期设备」）；
- 电池仓与散热结构（kyto 目标全集「外壳首版」「装配与散热」）；
- 样件的采购与首次上电（kyto 目标全集「样件验收」）。

另：

- 电池组、保护板与载板电路的设计，外接器件（MOSFET、检流电阻、电感、保险丝、连接器、锁存、`VBAT` 稳压器、对外 USB 限流开关）的选型（kyto 目标全集「电源原型与测量」「CM5 核心与起步载板」）；
- 上电、断电时序的数值（W16）；电源控制用不用微控制器（ADR-0039 决策 7，DB71）；
- 机内宽压与车载输入（kyto 目标全集「配件」，R08）；
- 对外 USB 口的口数与额度（kyto 目标全集「调试与扩展接口」，R09）；
- 电池放在两族外壳的何处（两族的形态任务，R05）；
- IEC 62368-1 的受限电源与 PS2 的归类（R13）；
- 开工阶段的市场初筛与平台事实（项目组工件目录 `kyto/0.1-e00-t02/`）是工作底稿，本提案不引用，参数都回到制造商与官方资料（R02）；
- 充电口与 BCM2712 的 DWC2 口是否合用（kyto 目标全集 C19、C20，R25）。负责人 2026-11-15 在 `krepi/0.1/F01/T04` D4 选 USB 设备模式“需要”，[ADR-0049](../decisions/0049-krepi-display-input-connections.md) 决策 8 以 kyto 修订 ADR-0041 的 DB84 为生效前提；ADR-0049 写明决策 8 生效后，用户可达的 DWC2 口的供电角色交本任务复核（`docs/decisions/0049-krepi-display-input-connections.md:106`）；本提案写作时决策 8 未生效，本提案不复核，生效后由本任务的选型 ADR 或其后的记录按 ADR-0049 复核，口的分配照 R25 归 C19、C20；本提案的充电输入（各方案 P10）不依赖它。


## 出处

资料副本在项目组工件目录 `kyto/0.1-e00-t02/sources/` 下，每份一个目录，记 SHA-256（R03）。CM5、CM5IO 与 Raspberry Pi 的官方资料、内核源码（参考）、美国 49 CFR 的条文与本仓库记录的 id（`cm5-ds`、`cm5-tr`、`cm5-brief`、`cm5io-ds`、`cm5io-brief`、`cm5io-kicad`、`ap22653`、`pi5-elabel`、`rpi-docs`、`linux-cm5`、`cfr-173-185`、`cfr-175-10` 与记录类各项）见开工记录冻结的 [e00-t02-sources.tsv](../../progress/data/kyto-0.1/e00-t02-sources.tsv)，不在本节重列。正文中写作“LCSC C5219223”的，即本节 `lcsc-C5219223` 一行。

### 器件的资料（制造商）

| id | 类别 | 题名与链接 | 版本 | 查询日期 | SHA-256 |
| --- | --- | --- | --- | --- | --- |
| `bq28z610` | 制造商 | TI BQ28Z610-R1，https://www.ti.com/lit/ds/symlink/bq28z610-r1.pdf | SLUSE07B，2020-01，修订 2022-01 | 2026-11-15 | `d7506515380a903d0e911d3ce523f950c409848f7f1523874db5379d981c4da0` |
| `bq28z610-trm` | 制造商 | TI BQ28Z610-R1 Technical Reference Manual，https://www.ti.com/lit/pdf/sluuc81 | SLUUC81，2020-01 | 2026-11-15 | `5663b323ede0ce095ff6d75ba83701b9d716eb22492e1f0f220a8fcfe2927bd9` |
| `bq27z561` | 制造商 | TI BQ27Z561-R2，https://www.ti.com/lit/ds/symlink/bq27z561-r2.pdf | SLUSE22C，2020-02，修订 2025-09 | 2026-11-15 | `82bd018718484464d2e91678992d32601435e080bfe3926912098452574bbf2f` |
| `bq27441` | 制造商 | TI BQ27441-G1，https://www.ti.com/lit/ds/symlink/bq27441-g1.pdf | SLUSBH1C，2013-11，修订 2014-12 | 2026-11-15 | `8779b67adfe7683f4a142d582424f5a85f66645cdd912121836e172578f301e6` |
| `bq2970` | 制造商 | TI BQ2970/BQ2971/BQ2972/BQ2973，https://www.ti.com/lit/ds/symlink/bq2970.pdf | SLUSBU9I，2014-03，修订 2024-08 | 2026-11-15 | `011527de4b541f4ce5170c7621b383cb5fcc5e2e01fee9caeaaaaa54cc495e56` |
| `csd83325l` | 制造商 | TI CSD83325L 12-V Dual N-Channel NexFET，https://www.ti.com/lit/ds/symlink/csd83325l.pdf | SLPS494C，2014-11，修订 2023-11 | 2026-11-15 | `0ab1b3586d7fe6b47616eb4ce68e8258ec69bef35d1bbc44cf4ce6588937c819` |
| `bq25895` | 制造商 | TI BQ25895，https://www.ti.com/lit/ds/symlink/bq25895.pdf | SLUSC88C，2015-03，修订 2022-10 | 2026-11-15 | `2667a8d185cbf9138aed63f47616d35c0d0d29da877702b32b301caa55f8d404` |
| `bq25798` | 制造商 | TI BQ25798，https://www.ti.com/lit/ds/symlink/bq25798.pdf | SLUSDV2C，2020-05，修订 2026-06 | 2026-11-15 | `163e45683f62f208545920e1470054b352b4a4b0cdc201e1f19fcb1007f1e222` |
| `tps25730` | 制造商 | TI TPS25730，https://www.ti.com/lit/ds/symlink/tps25730.pdf | SLVSGP9，2023-10 | 2026-11-15 | `fb00fbbe2e29104e0631e2b2a2869887a51965313e4e777f678fd2fe6ab6296b` |
| `tps25750` | 制造商 | TI TPS25750，https://www.ti.com/lit/ds/symlink/tps25750.pdf | SLVSFR7A，2020-07，修订 2020-11 | 2026-11-15 | `c0be500f42d81ea3d589d7b4de7b11520cbdc6dbae668dada80ecddc34c01c99` |
| `fusb302b` | 制造商 | onsemi FUSB302B，https://www.onsemi.com/download/data-sheet/pdf/fusb302b-d.pdf | Rev. 5，August 2021 | 2026-11-15 | `057d35081979dfcf6d6019cd5438638d02173b78cf8460b4b6fb30222d69687a` |
| `tps61288` | 制造商 | TI TPS61288，https://www.ti.com/lit/ds/symlink/tps61288.pdf | SLVSFP3C，2020-08，修订 2022-03 | 2026-11-15 | `3d9ec18fbba349164b8d355144ff7085f5dd49f7cf971e7a7e88cebd17237cec` |
| `tps61089` | 制造商 | TI TPS61089/TPS610891，https://www.ti.com/lit/ds/symlink/tps61089.pdf | SLVSD38C，2015-11，修订 2021-08 | 2026-11-15 | `6ef48f8a7a12ab3b7ae2d0b44bd07e259d11b0b0c230bf6217d7a8385be59e1f` |
| `tps61022` | 制造商 | TI TPS61022，https://www.ti.com/lit/ds/symlink/tps61022.pdf | SLVSDX7D，2019-01，修订 2021-07 | 2026-11-15 | `1177eda04f20e0ea824beb8fae03bdafdb02a3a377a34a00972e4de9eb3c990b` |
| `jauch-50e` | 制造商 | Jauch LI INR21700JD-50E，https://www.jauch.com/downloadfile/66ec243cc123694f4c2dfc0419c32876d/252240_-_li_inr21700-50e.pdf | 无版本字段；16.08.2024 | 2026-11-15 | `ccfe1e466ed9ef763c977e6ac74df985ca864fc196183532e2126167daf55c7e` |
| `jauch-40p` | 制造商 | Jauch LI INR21700JD-40P，https://www.jauch.com/downloadfile/66ec25ba304c44db8bee52f463b0f980f/252386_-_li_inr21700-40p.pdf | 无版本字段；16.08.2024 | 2026-11-15 | `1875a4b5b275db10fddc19051c4b38a7898c392c4631c8c2adb8bf2be3be3eec` |
| `jauch-30p` | 制造商 | Jauch LI INR18650JD-30P，https://www.jauch.com/downloadfile/66ec1eaf279a3215fa67c71d6cd23894d/matd_251001_li_inr18650jd-30p.pdf | 无版本字段；20.10.2026 | 2026-11-15 | `c256787d4d3e9bb0803819055efb2ee4d963f95026e18a4732a8d4183cd88750` |
| `jauch-50e-pack` | 制造商 | Jauch LI21700JD-50E 1s1p，https://www.jauch.com/downloadfile/69fc4714b27102826408c725a98a959ff/jqg_db_li21700jd-50e.pdf | ©JQG 2026，日期码 06052026 | 2026-11-15 | `73fcfb781af950a72989f520566fe84fc1d2eb6af463972f06933a8b9b8aa2f8` |
| `jauch-lp906090` | 制造商 | Jauch LP906090JH，https://www.jauch.com/downloadfile/677e3f68c583d30f0e3fd6874fe248710/matd_246525_lp906090jh.pdf | Rev. 1.1，08/2024 | 2026-11-15 | `c9cc691d8a21bd85da095e7721e2ad3f264aa5428d2f0bc2e5b78c6fe76af0cf` |
| `jauch-lp735977` | 制造商 | Jauch LP735977JH，https://www.jauch.com/downloadfile/68a40e0c799795c25355af4f8dbddf6ad/jauch_db_lp735977jh.pdf | ©JQG 2025，日期码 18082025 | 2026-11-15 | `cb5dc3c5286ec399fe18c5b6cdc929cb20ea6ebe92065f3749dd4ed843dd803c` |
| `jauch-liion-list` | 制造商 | Jauch Lithium Ion Batteries 列表页，https://www.jauch.com/en-US/products/battery_technology/getPrm/batteries/Lithium%20Ion%20Batteries/ | 网页，无版本号 | 2026-11-15 | `86bac64f48d6e40637f20b62660ecff7d915cd3a5c8724403429deae566a3aed` |
| `jauch-lipo-list` | 制造商 | Jauch Lithium Polymer Batteries 列表页，https://www.jauch.com/en-US/products/battery_technology/getPrm/batteries/Lithium%20Polymer%20Batteries/ | 网页，无版本号 | 2026-11-15 | `bc715f35bfbf4c6cd8669290815165971a4e171a68109c8c072c68f2652a8ebb` |
| `jauch-psds` | 制造商 | Jauch 产品安全数据表（LPxxxxxxJH），https://www.jauch.com/downloadfile/5c651f00637eeb997b85c8a1241fde6d5/psds_jauch_lpxxxxxxjh_2024.pdf | Edition date 07.03.2024 | 2026-11-15 | `bac0d841e00a27d7a10ef56d0e8b6a5bc4677b17694ebb11997c772c26cc1866` |
| `molicel-p45b` | 制造商 | Molicel INR-21700-P45B 产品页（规格书要填表的依据），https://www.molicel.com/inr-21700-p45b/ | 网页，无版本号 | 2026-11-15 | `45a2d0cb15df544400c4e95893698e79dfc4b7ae0e8a29cc535d2dc0aaff3409` |
| `tipage-bq25895` | 制造商 | TI BQ25895 产品页，https://www.ti.com/product/BQ25895 | 网页，无版本号 | 2026-11-15 | `aa38b65031269e12f18b8da8d7fa3fd52fee17cd1737ba360daac1be6c490298` |
| `tipage-bq25798` | 制造商 | TI BQ25798 产品页，https://www.ti.com/product/BQ25798 | 网页，无版本号 | 2026-11-15 | `26e18133cc56657d6612f1123c8a7d84f3c05c44557d5ea86f5b0062db243ba2` |
| `tipage-tps25730` | 制造商 | TI TPS25730 产品页，https://www.ti.com/product/TPS25730 | 网页，无版本号 | 2026-11-15 | `f7a3588e937a66cd91282de884f8149cee34fb5e10463b6cee835c312db5dafb` |
| `tipage-tps25750` | 制造商 | TI TPS25750 产品页，https://www.ti.com/product/TPS25750 | 网页，无版本号 | 2026-11-15 | `836eb062a80a49531ab640e15558c7645b03f81561279af9973543b38a5d928a` |
| `tipage-bq27441` | 制造商 | TI BQ27441-G1 产品页，https://www.ti.com/product/BQ27441-G1 | 网页，无版本号 | 2026-11-15 | `224c4db27a4bad5dff259497771def0365f68d824011a318e7660740b85d4314` |
| `tipage-bq27z561` | 制造商 | TI BQ27Z561-R2 产品页，https://www.ti.com/product/BQ27Z561-R2 | 网页，无版本号 | 2026-11-15 | `455c9f914c65f7deada5739b801bf4d6d049fe5a72107601fd4809858a579422` |
| `tipage-bq28z610` | 制造商 | TI BQ28Z610-R1 产品页，https://www.ti.com/product/BQ28Z610-R1 | 网页，无版本号 | 2026-11-15 | `b4ff404b103e9aa4005ee43aac7babc590b6ebd0cf136926ed6f0c437ed2d67e` |
| `tipage-bq2970` | 制造商 | TI BQ2970 产品页，https://www.ti.com/product/BQ2970 | 网页，无版本号 | 2026-11-15 | `2295c3d4abb70bfff7782f491ff65f209d3432b4766c053de7137fa4d08e070e` |
| `tipage-tps61288` | 制造商 | TI TPS61288 产品页，https://www.ti.com/product/TPS61288 | 网页，无版本号 | 2026-11-15 | `032ea3ea5ec5beddbabceb83111dcc558545fcb40fe6dc262d76f1959c71533b` |
| `tipage-tps61022` | 制造商 | TI TPS61022 产品页，https://www.ti.com/product/TPS61022 | 网页，无版本号 | 2026-11-15 | `0a9fb19d05d01900e0efa073d05a49c41fc9ab9c3f8d4f2e7a2203a7ed1bd197` |
| `tipage-tps61089` | 制造商 | TI TPS61089 产品页，https://www.ti.com/product/TPS61089 | 网页，无版本号 | 2026-11-15 | `0577d56489b033d22f923f950ce6b2fbafa125b09cf1c64870b5d534c4013b04` |
| `onsemi-fusb302b-page` | 制造商 | onsemi FUSB302B 产品页，https://www.onsemi.com/products/interfaces/usb-type-c/fusb302b | 网页，无版本号 | 2026-11-15 | `bd351244252d30b171d8dc9cb8340d155b8c3be783340836c00a49ec6caed48f` |
| `lm61460` | 制造商 | TI LM61460 3-V to 36-V, 6-A Low EMI Synchronous Step-Down Converter，https://www.ti.com/lit/ds/symlink/lm61460.pdf | SNVSBD5D，2019-05，修订 2022-07 | 2026-11-15 | `2c8a0bf340c70aa3ac29e586146804d7651822e14bee0897f6415ee9e56be84d` |
| `tps566238` | 制造商 | TI TPS566231、TPS566238，https://www.ti.com/lit/ds/symlink/tps566238.pdf | SLUSDQ7B，2020-05，修订 2023-12 | 2026-11-15 | `24c72a31e4467e1fcdff8bf5c54f624b691a192b91cc6900665cc5752dae1e62` |
| `bq25883` | 制造商 | TI BQ25883，https://www.ti.com/lit/ds/symlink/bq25883.pdf | SLUSDL3A，2019-02，修订 2019-04 | 2026-11-15 | `d886dc95d09bb80c63f9b94a75ba994a22fd12ebb217dc4f9df8e17a906cf88e` |
| `bq25887` | 制造商 | TI BQ25887，https://www.ti.com/lit/ds/symlink/bq25887.pdf | SLUSD89B，2019-02，修订 2019-11 | 2026-11-15 | `777e199abd48a5651f287ad261fc33ffaacc90268e721bda2924bfc4bcf16d07` |
| `bq40z50` | 制造商 | TI BQ40Z50-R2，https://www.ti.com/lit/ds/symlink/bq40z50-r2.pdf | SLUSCS4C，2017-06，修订 2021-04 | 2026-11-15 | `c2ffb14df22ac026b030df6b1468ca7a9a4ce558007a7c2b61bf31bbb2525466` |
| `bq34z100` | 制造商 | TI BQ34Z100-G1，https://www.ti.com/lit/ds/symlink/bq34z100-g1.pdf | SLUSBZ5D，2015-01，修订 2021-04 | 2026-11-15 | `15e3d505a108f484d162706bee0d0998c97e38e8d108f2cb61f5f70239737c44` |
| `bq77905` | 制造商 | TI BQ77904/BQ77905，https://www.ti.com/lit/ds/symlink/bq77905.pdf | SLUSCM3K，2016-06，修订 2020-07 | 2026-11-15 | `14a6ee1db2faeb6cc447468ff49eef81af45db7f966fb2cd777b8ea799b83c3d` |
| `tps56c215` | 制造商 | TI TPS56C215，https://www.ti.com/lit/ds/symlink/tps56c215.pdf | SLVSD05H，2016-03，修订 2025-06 | 2026-11-15 | `d0645b0baa5e2115ac8b8075fb40743454ed371a83ffed7d2f3abf289ffd4b06` |
| `tps55289` | 制造商 | TI TPS55289，https://www.ti.com/lit/ds/symlink/tps55289.pdf | SLVSGA9A，2022-03，修订 2022-08 | 2026-11-15 | `c9b6f0f61e091ff2f8335f3eca4b8cd921c79a4bdccce89c78a171eaa3a90587` |
| `pana-ncr18650ga` | 制造商 | Panasonic Industry Europe，NCR-18650GA 产品页，https://industry.panasonic.eu/model/130926 （跳转到 `/pd-130926/batteries/secondary-batteries/lithium-ion-batteries-for-europe/cylindrical-type/ncr-18650ga`） | 网页，无版本号（下载区列 PSDS 09.02.2021、Short-Form-Catalog 07.03.2025） | 2026-11-15 | `ca2de22796f0695ca8d6acce185043b2215435ca7ea094ac2530522f1d170ed2` |
| `pana-sfc` | 制造商 | Panasonic Industrial Batteries for Professionals Short Form Catalog，https://mediap.industry.panasonic.eu/assets/custom-upload/Energy%20%26%20Building/Batteries/Panasonic_Industrial-Batteries-For-Professionals_Short-Form-Catalog.pdf | 无版本号；“Printed in Germany 2024”，PDF 修改 2025-03-05 | 2026-11-15 | `4bb2a09252c4f36a4af3c7a8291284d28644787a956e104b4dc2b286a391e49c` |
| `tipage-lm61460` | 制造商 | TI LM61460 产品页，https://www.ti.com/product/LM61460 | 网页，无版本号 | 2026-11-15 | `820fbffc189370a9f6dec5adf80666c0265f9e2e17d5f9d935cf097b9108f545` |
| `tipage-tps566238` | 制造商 | TI TPS566238 产品页，https://www.ti.com/product/TPS566238 | 网页，无版本号 | 2026-11-15 | `c8bde6f71adeb55176174fe1905bbdaf7c7ff34646e3c657d5a93666abeab5c2` |
| `tipage-tps56c215` | 制造商 | TI TPS56C215 产品页，https://www.ti.com/product/TPS56C215 | 网页，无版本号 | 2026-11-15 | `f887c17dfa299e921350c3a63c2e94f68987cb51f644d649747854b197ff52a4` |
| `tipage-tps55289` | 制造商 | TI TPS55289 产品页，https://www.ti.com/product/TPS55289 | 网页，无版本号 | 2026-11-15 | `11b3bceb3b36561555e449596f0cee194efdad21fa99e325b8ce14c47bca7ac0` |
| `tipage-bq25887` | 制造商 | TI BQ25887 产品页，https://www.ti.com/product/BQ25887 | 网页，无版本号 | 2026-11-15 | `40fc80671f0523fc06423b37d081b8c0bba82b1566978ebaa49088cc42ee9269` |
| `tipage-bq25883` | 制造商 | TI BQ25883 产品页，https://www.ti.com/product/BQ25883 | 网页，无版本号 | 2026-11-15 | `9eacde32b217dbffa6d52ceedc372cd8d137c14dc153770cd9be777c2502d2e9` |
| `tipage-bq40z50` | 制造商 | TI BQ40Z50-R2 产品页，https://www.ti.com/product/BQ40Z50-R2 | 网页，无版本号 | 2026-11-15 | `405fa29b22f2bf29486ce9b295c1b2b37fcbfc21b285b852d73928c71673fcd6` |
| `tipage-bq34z100` | 制造商 | TI BQ34Z100-G1 产品页，https://www.ti.com/product/BQ34Z100-G1 | 网页，无版本号 | 2026-11-15 | `61fb4c9c121b36b55aa49b06bc0df3395eaaa345b82b1b4fda04eb06400f4d97` |
| `ps-26650ec` | 制造商 | Power-Sonic PSL-FP-IFR26650EC Lithium Energy Cell 数据手册，https://cdn.power-sonic.com/documents/PSL-FP-IFR26650EC-Data-Sheet.pdf | Rev2: 03/23；© 2020 | 2026-11-15 | `bd2fb355f60bfc3a5e543c28a01fb14b055bd8a73eb7f6eb215f8d78615dbf41` |
| `ps-18650ec` | 制造商 | Power-Sonic PSL-FP-IFR18650EC 数据手册，https://cdn.power-sonic.com/documents/PSL-FP-IFR18650EC_Data_Sheet.pdf | Rev1: 06/20；© 2019 | 2026-11-15 | `b792e1d47a3634f306512b21d09af7a38db87b61b2dd409cc86025876293d924` |
| `ps-18650pc` | 制造商 | Power-Sonic PSL-FP-IFR18650PC 数据手册，https://cdn.power-sonic.com/documents/PSL-FP-IFR18650PC-Data-Sheet.pdf | Rev1: 06/20 | 2026-11-15 | `f78574da48766c65db59951b2924bb96b624437c892edf47b45dafd43fa79ae2` |
| `ps-26650pc` | 制造商 | Power-Sonic PSL-FP-IFR26650PC 数据手册，https://cdn.power-sonic.com/documents/PSL-FP-IFR26650PC-Data-Sheet.pdf | Rev1: 06/20 | 2026-11-15 | `30df12a17f85101b8d26d329dee31b65e4599df0d1fb64bbcf5eb7b93b6d440a` |
| `ps-summary` | 制造商 | Power-Sonic PSL-FP Series Summary Specification Sheet，https://cdn.power-sonic.com/documents/PSL-FP-Summary-Specification-Sheet.pdf | Rev1: 07/20 | 2026-11-15 | `dc0fce58c63a9df475fc26926b763ab5f57b89cea96885e2d9a1d713813c640f` |
| `ps-un383` | 制造商 | Power-Sonic Lithium Cells or Batteries Test Summary（UN 38.3），https://cdn.power-sonic.com/documents/Lithium%20UN%2038.3%20Declaration.pdf | Version 05，May 2025 | 2026-11-15 | `8467cbad1eb47bff92ac5a5c0732ba875a73cce767fac75f2c6d3554aa9eb4d6` |
| `ps-page-26650ec` | 制造商 | Power-Sonic 产品页 https://www.power-sonic.com/product/psl-fp-ifr26650ec/（跳转到 `/product/ifr26650ec/`，HTTP 404 “Page not found”） | 网页，无版本号 | 2026-11-15 | `d84a24c741f94f461672ba02e05b21e30434c5fc42ce4cc5f8363e544d392435` |
| `ps-page-18650ec` | 制造商 | Power-Sonic 产品页 https://www.power-sonic.com/product/psl-fp-ifr18650ec/（跳转到 `/product/ifr18650ec/`，HTTP 404） | 网页，无版本号 | 2026-11-15 | `2afccd028c4c27b6456b914b4870045aab5e10a72aa9d76a7c3dd208dd56232d` |
| `ps-search` | 制造商 | Power-Sonic 站内检索 “IFR18650”，https://www.power-sonic.com/?s=IFR18650 | 网页，无版本号 | 2026-11-15 | `93adfb05f40e3a88c11e84f7605f7acfe8328a08d4cf1a499a374c8a396f9b5b` |
| `ps-dist-cat` | 制造商 | Power-Sonic 经销商目录 LFPCYLCEL 组页，https://distributors.power-sonic.com/catalog/product-group/lfpcylcel（静态内容显示 “Products in LFPCYLCEL 0 Results”，型号表可能由脚本载入，未据此判断） | 网页，无版本号 | 2026-11-15 | `4ed5f6d3fd3aff73b83871a8bb2de3cd26685e2ee7b862b5407ad7facd66f7ce` |
| `eemb-lip18650` | 制造商 | EEMB LIP18650 1400 mAh Specification（由 https://www.eemb.com/product-258 链接） | ZJQM-RD-SPC-H0552，2019-5-4 | 2026-11-15 | `4445bae0b47188f149075324f4b1e62a7feb596296bcef2aeafcf1ddf987a4e6` |
| `eemb-lip18650-page` | 制造商 | EEMB LIP18650 产品页，https://www.eemb.com/product-258 | 网页，无版本号 | 2026-11-15 | `55f1209cfd2a8ff2b919a69cac9cc72a289dcaa5346c8a6641b767abcf0dd914` |
| `eemb-lip26650` | 制造商 | EEMB LIP26650 Specification（由 https://www.eemb.com/product-261 链接） | ZJQM-RD-SPC-H0555，2019-5-4 | 2026-11-15 | `b7f1393cf403dc1b6a46e18bfaa7919c009d8ff07889e26feae37a99349c0f7a` |
| `eemb-lip26650-page` | 制造商 | EEMB LIP26650 产品页，https://www.eemb.com/product-261 | 网页，无版本号 | 2026-11-15 | `b530db46cd46e3b50abcf74bac4518cb1e24910829675f7f73e4e365fac11d46` |
| `lw-26650` | 制造商 | Lithium Werks 26650 产品页（规格书要填表的依据），https://lithiumwerks.com/products/lithium-ion-26650-cells/ | 网页，无版本号 | 2026-11-15 | `d7f316fbedbf393a5037e8ed661f5803db5d88cde04054ecb06e6fd6e8ef8b33` |
| `lw-18650` | 制造商 | Lithium Werks 18650 产品页，https://lithiumwerks.com/products/lithium-ion-18650-cells/ | 网页，无版本号 | 2026-11-15 | `95f5c0d37341b7837d4f87f557fc7c119ed1895e7d883ef488e0e2b4870fa025` |
| `enix-acl9073` | 制造商（品牌商） | ENIX Energies ACL9073 Data sheet，https://www.enix-power-solutions.com/wp-content/uploads/2021/11/ACL9073_UK.pdf | Date: 2020-01-29 | 2026-11-15 | `31dd1879a5ef32982db3c6880f2ff6243af1cb4e27cb36954ed12f29928f5c81` |
| `enix-search` | 制造商（品牌商） | ENIX 站内检索 “ACL9073”，https://www.enix-power-solutions.com/?s=ACL9073 | 网页，无版本号 | 2026-11-15 | `c8478a49c6ae6d0582cadf8545124a73b5ec935062646d5b3f77d9bcc75a5317` |
| `eve-cyl` | 制造商 | EVE（亿纬锂能）“圆柱电池”页，https://www.evebattery.com/cylindrical-cell | 网页，无版本号 | 2026-11-15 | `d1f0886d915d30186959f41cb8c66371ad5bd2feb85681c5dc38abae7e87fbe8` |
| `bq76942` | 制造商 | TI BQ76942 3-Series to 10-Series High Accuracy Battery Monitor and Protector，https://www.ti.com/lit/ds/symlink/bq76942.pdf | SLUSE14B，2020-12，修订 2021-12 | 2026-11-15 | `d2980068bacb6de2c69988f576bfef7fcbfda3a896fa747a2973b1995034dcb2` |
| `bq76942-trm` | 制造商 | TI BQ76942 Technical Reference Manual，https://www.ti.com/lit/pdf/sluuby1 | SLUUBY1B，2020-12，修订 2022-04 | 2026-11-15 | `8dbb43bf1914b8bba05c2e552bd6819ed87c1307dd3c788314f2c00b3d6d8edc` |
| `bq76952` | 制造商 | TI BQ76952，https://www.ti.com/lit/ds/symlink/bq76952.pdf | SLUSE13B，2020-01，修订 2021-11 | 2026-11-15 | `5d89ba9a52308a06a4361157e715061cf4f9e7292990248d4d6b66123156e3a9` |
| `bq76905` | 制造商 | TI BQ76905，https://www.ti.com/lit/ds/symlink/bq76905.pdf | SLUSE97，2023-11 | 2026-11-15 | `00976fdb82eef27c4c515c8bb565dd9ef332fc9224986567dab44a2506ac57b1` |
| `bq76907` | 制造商 | TI BQ76907，https://www.ti.com/lit/ds/symlink/bq76907.pdf | SLUSE96A，2023-11，修订 2026-07 | 2026-11-15 | `b84ad54552d9205eeab9b4e9252f0cd83137cf4cc862bcc3f2b49f88402a3838` |
| `bq77307` | 制造商 | TI BQ77307，https://www.ti.com/lit/ds/symlink/bq77307.pdf | SLUSF60，2023-12 | 2026-11-15 | `76469082df4e9ad8fdc5027e1d0d54798561281fd805509dd96c12397e09e5bd` |
| `bq76920` | 制造商 | TI BQ76920/BQ76930/BQ76940，https://www.ti.com/lit/ds/symlink/bq76920.pdf | SLUSBK2I，2013-10，修订 2022-03 | 2026-11-15 | `0bcf18b1f0baa6fd22e200365795006a28a656c29d37ca054cd8ef2f4586a12b` |
| `bq25756` | 制造商 | TI BQ25756，https://www.ti.com/lit/ds/symlink/bq25756.pdf | SLUSEN5A，2023-08，修订 2026-08 | 2026-11-15 | `75faf67e43da19bb009862ce2f33909600b9aed4e2a521134d8be52686583b0e` |
| `bq25756e` | 制造商 | TI BQ25756E，https://www.ti.com/lit/ds/symlink/bq25756e.pdf | SLUSFF4A，2023-11，修订 2026-10 | 2026-11-15 | `cd0b96785179944de058655a9889e00b01d34596f157b403ea9c9cf0cab21aec` |
| `bq25750` | 制造商 | TI BQ25750，https://www.ti.com/lit/ds/symlink/bq25750.pdf | SLUSDY3，2023-12 | 2026-11-15 | `7269ad7353c96fd8c5a811881854b8abf944479711b5e55a21e6752c882db551` |
| `bq25820` | 制造商 | TI BQ25820，https://www.ti.com/lit/ds/symlink/bq25820.pdf | SLUSFN3B，2024-07，修订 2026-11 | 2026-11-15 | `18e69196a85c7037f4d4dd579cf4834fce8ad53018404700441168b1589c44a4` |
| `bq24630` | 制造商 | TI BQ24630，https://www.ti.com/lit/ds/symlink/bq24630.pdf | SLUS894B，2010-01，修订 2015-07 | 2026-11-15 | `7ed6c8ddd87d2f7473703478ab2c0d85f9a14b6dfd1aee46c2b0b4f94a1155ec` |
| `bq24650` | 制造商 | TI BQ24650，https://www.ti.com/lit/ds/symlink/bq24650.pdf | SLUSA75B，2010-07，修订 2020-01 | 2026-11-15 | `c62393dc9b5fc3d2da0391c018d46c97886b828c47990b2526fb5c881f78602e` |
| `bq34z100r2` | 制造商 | TI BQ34Z100-R2 Wide Range Fuel Gauge，https://www.ti.com/lit/ds/symlink/bq34z100-r2.pdf | SLUSF37，2022-12 | 2026-11-15 | `7191cef89b2b97177bf6d55103a96e073e20bd1f76f2e17fbb3d5cc33a297a02` |
| `bq34z100r2-trm` | 制造商 | TI BQ34Z100-R2 Technical Reference Manual，https://www.ti.com/lit/pdf/SLUUCO5 | SLUUCO5A，2022-12，修订 2023-08 | 2026-11-15 | `1772b42d9d17f9c29954b4085daf3d10994909bd199c18e441ea458359ab08ee` |
| `bq34110` | 制造商 | TI BQ34110，https://www.ti.com/lit/ds/symlink/bq34110.pdf | SLUSCI1B，2016-08，修订 2016-11 | 2026-11-15 | `e4b5f59019eea34c1bdf60186e9d30cf0f7c579cc2c1da8b322151820285d647` |
| `bq40z80` | 制造商 | TI BQ40Z80，https://www.ti.com/lit/ds/symlink/bq40z80.pdf | SLUSBV4D，2018-06，修订 2026-05 | 2026-11-15 | `50ed07b8e1af9580c4661392d370c111a658c673ade06be756fbc953007bae45` |
| `tipage-bq76942` | 制造商 | TI BQ76942 产品页，https://www.ti.com/product/BQ76942 | 网页，无版本号 | 2026-11-15 | `3df81dc024d9d8fbaf9fdcc3d4279c12d5f533cfb13b2f3b383c18d7c90639e4` |
| `tipage-bq76952` | 制造商 | TI BQ76952 产品页，https://www.ti.com/product/BQ76952 | 网页，无版本号 | 2026-11-15 | `adcea1a34cc1ca33f659b80b2951071908cf40eb05216f803b56bb72843aad19` |
| `tipage-bq76905` | 制造商 | TI BQ76905 产品页，https://www.ti.com/product/BQ76905 | 网页，无版本号 | 2026-11-15 | `74b0cb6908eb112eae8e0ddda89561fcd718cb3f8e727067b1801e97e785cc95` |
| `tipage-bq76907` | 制造商 | TI BQ76907 产品页，https://www.ti.com/product/BQ76907 | 网页，无版本号 | 2026-11-15 | `8ae45b1c8d0506e4cb53243552898f51dd345e390de88aea34af48f1a86c6d5d` |
| `tipage-bq77307` | 制造商 | TI BQ77307 产品页，https://www.ti.com/product/BQ77307 | 网页，无版本号 | 2026-11-15 | `4f12bbded07dbbc63785d37c8f08b04b33e7b3f693eb36a8f9adfc06ed66814a` |
| `tipage-bq76920` | 制造商 | TI BQ76920 产品页，https://www.ti.com/product/BQ76920 | 网页，无版本号 | 2026-11-15 | `a4b77544e72ed617ed900decef3b5496fcfdc4be0a030edf7989467e0f5c0d91` |
| `tipage-bq25756` | 制造商 | TI BQ25756 产品页，https://www.ti.com/product/BQ25756 | 网页，无版本号 | 2026-11-15 | `9a30f9f26d48bad333ffb78e9c39340a9ea841265ffa51b1e6806b1d3173da31` |
| `tipage-bq25756e` | 制造商 | TI BQ25756E 产品页，https://www.ti.com/product/BQ25756E | 网页，无版本号 | 2026-11-15 | `b06e0a32e1ec92efca050573f6dd66860d74eafaec76f69e0ea72977fb0a9a35` |
| `tipage-bq25750` | 制造商 | TI BQ25750 产品页，https://www.ti.com/product/BQ25750 | 网页，无版本号 | 2026-11-15 | `28327881bc4d6daebf83bdbf003d0443bbe17e22a850418f12ff3ed8649263eb` |
| `tipage-bq25820` | 制造商 | TI BQ25820 产品页，https://www.ti.com/product/BQ25820 | 网页，无版本号 | 2026-11-15 | `4447ac9edf44eb037ab31ca8ff27d7606c7ec6e7659d9c33bc282b69832513c0` |
| `tipage-bq24630` | 制造商 | TI BQ24630 产品页，https://www.ti.com/product/BQ24630 | 网页，无版本号 | 2026-11-15 | `11026fe8adb448fbd61f5a269932824e15baa01c6f23d78c3cf9fbae3e5e3ebd` |
| `tipage-bq24650` | 制造商 | TI BQ24650 产品页，https://www.ti.com/product/BQ24650 | 网页，无版本号 | 2026-11-15 | `237e44e34db44b1fb6ace08a96953a1ca7e8d5f00d25896228a62cac1c403acb` |
| `tipage-bq34z100r2` | 制造商 | TI BQ34Z100-R2 产品页，https://www.ti.com/product/BQ34Z100-R2 | 网页，无版本号 | 2026-11-15 | `067cbd7cef2dd2f43a6b873013f1632f7b4715b9285d321fca8373c919c8059d` |
| `tipage-bq34110` | 制造商 | TI BQ34110 产品页，https://www.ti.com/product/BQ34110 | 网页，无版本号 | 2026-11-15 | `5fc44dc6f9c7089d7fe130994e5742c84ca9b3ce300f4fc2496f2f6a7325bd22` |

### 渠道页面（只用于 CP-2）

| id | 类别 | 题名与链接 | 版本 | 查询日期 | SHA-256 |
| --- | --- | --- | --- | --- | --- |
| `lcsc-C80200` | 经销商 | LCSC BQ25895RTWR，https://www.lcsc.com/product-detail/C80200.html | 页面快照 | 2026-11-15 | `571be39d8cba75c44a94c9770cb76a82f598c6f80cfd7d00cf5d11ab85df73e1` |
| `lcsc-C2876593` | 经销商 | LCSC BQ25798RQMR，https://www.lcsc.com/product-detail/C2876593.html | 页面快照 | 2026-11-15 | `441977f0392714ac05124b491eb3e8181188f4d0ca9b3478294cd69c12057d60` |
| `lcsc-C2862876` | 经销商 | LCSC BQ25792RQMR，https://www.lcsc.com/product-detail/C2862876.html | 页面快照 | 2026-11-15 | `01cc5b4e2aa83642be7064289f2a52439e98f9c967509037c2ec2120f32b583e` |
| `lcsc-C22438973` | 经销商 | LCSC TPS25730DREFR，https://www.lcsc.com/product-detail/C22438973.html | 页面快照 | 2026-11-15 | `0001935e8fba090f6fa8b078ea9bf407f16875b1367887c250c28dca2f1e37da` |
| `lcsc-C22390380` | 经销商 | LCSC TPS25730SRSMR，https://www.lcsc.com/product-detail/C22390380.html | 页面快照 | 2026-11-15 | `a4d51cbd6964f0f03b84d6b70b594d900d5207d2a9986e8086e4cb9cbb816b9f` |
| `lcsc-C2868209` | 经销商 | LCSC TPS25750DRJKR，https://www.lcsc.com/product-detail/C2868209.html | 页面快照 | 2026-11-15 | `ac93cf13876139eccd42cadc23734d9a0649633e664ca78b693a6816fdf12e86` |
| `lcsc-C2876556` | 经销商 | LCSC BQ28Z610DRZR-R1，https://www.lcsc.com/product-detail/C2876556.html | 页面快照 | 2026-11-15 | `165ebeecbebf72ae8205b9e5bd298e4d44708105e4c73382641f3e484ecc925d` |
| `lcsc-C3682313` | 经销商 | LCSC BQ27Z561YPHR-R2，https://www.lcsc.com/product-detail/C3682313.html | 页面快照 | 2026-11-15 | `fb42363f0dc951d77849764e0cc9a6533a1c0cd6544b1c952a2a19e34eb774a6` |
| `lcsc-C473397` | 经销商 | LCSC BQ27441DRZR-G1A，https://www.lcsc.com/product-detail/C473397.html | 页面快照 | 2026-11-15 | `837002e528ddbc6cc12b20145ec1d34feadf5d30aac394966fd162b5424cb2b2` |
| `lcsc-C183096` | 经销商 | LCSC BQ29700DSER，https://www.lcsc.com/product-detail/C183096.html | 页面快照 | 2026-11-15 | `a7679b06e7ccfccbc6147e019af8faf82d1d0deb5be78f9a178e52c1d7ba03f9` |
| `lcsc-C5219223` | 经销商 | LCSC TPS61288RQQR，https://www.lcsc.com/product-detail/C5219223.html | 页面快照 | 2026-11-15 | `b46c014945347a89060f4ca5ee9ec9c1c026b922947e5aa2863e027e143fe588` |
| `lcsc-C7498841` | 经销商 | LCSC TPS61288LRQQR，https://www.lcsc.com/product-detail/C7498841.html | 页面快照 | 2026-11-15 | `d09b566bf8ea775e03d9dcb5aafbbf0c4dbad77ea9148ac1beed5f41fa1a6c4f` |
| `lcsc-C87357` | 经销商 | LCSC TPS61088RHLR，https://www.lcsc.com/product-detail/C87357.html | 页面快照 | 2026-11-15 | `f7184cf77613e5a474b6a35fbe5327efcefd6776803d6f7979229ece24624651` |
| `lcsc-C2761614` | 经销商 | LCSC BQ25887RGER，https://www.lcsc.com/product-detail/C2761614.html | 页面快照 | 2026-11-15 | `31d7086e5542f23e2e691e96265815d458aac59182380af4789b46145ffb9282` |
| `lcsc-C179673` | 经销商 | LCSC BQ34Z100PWR，https://www.lcsc.com/product-detail/C179673.html | 页面快照 | 2026-11-15 | `92fb8dbdb94fe4273ec93841826a52a1a09358fcefdc378676339c35971c3908` |
| `lcsc-C2864505` | 经销商 | LCSC LM61460AANRJRR，https://www.lcsc.com/product-detail/C2864505.html | 页面快照 | 2026-11-15 | `70b5fc495268fedfc313b1673684d6db9b0e14c5009d64016c2bace6f8dfb3b0` |
| `lcsc-C5219353` | 经销商 | LCSC TPS566238RQFR，https://www.lcsc.com/product-detail/C5219353.html | 页面快照 | 2026-11-15 | `60274a1367edaa421ac1f8befe48cebeb8c0a578e1d5c79e10e418efd096211a` |
| `lcsc-C473372` | 经销商 | LCSC TPS56C215RNNR，https://www.lcsc.com/product-detail/C473372.html | 页面快照 | 2026-11-15 | `ce73c669509029fba22e4a38f0087c8de4594ce235a3bdef6d13413cc3259f61` |
| `lcsc-C2845123` | 经销商 | LCSC BQ40Z50RSMR-R2，https://www.lcsc.com/product-detail/C2845123.html | 页面快照 | 2026-11-15 | `78afc56daa04af8ea9812b6be745516e3c26f400d77958173b3d75b44d52f74e` |
| `lcsc-C544362` | 经销商 | LCSC BQ25883RGER，https://www.lcsc.com/product-detail/C544362.html | 页面快照 | 2026-11-15 | `843bc68bebb08255aeba2c67eb26f33e207a5bc96d72bc608eff0459b45ac287` |
| `jem-26650ec` | 经销商 | JEM Systems Power Sonic PSL-FP-IFR26650EC，https://jemsystems.com/power-sonic-psl-fp-ifr26650ec | 页面快照 | 2026-11-15 | `45b0d84ace3134b69dbcc30acb60cee2d2c2c084db18e530bd12d879704e3022` |
| `jem-18650ec` | 经销商 | JEM Systems Power Sonic PSL-FP-IFR18650EC，https://jemsystems.com/power-sonic-psl-fp-ifr18650ec | 页面快照 | 2026-11-15 | `11b37bedfeeb0befdc1a72bf97d5f54ce27ca3dcebd1173d4b01465223f68a8f` |
| `trc-26650ec` | 经销商 | TRC Electronics PSL-FP-IFR26650EC，https://www.trcelectronics.com/products/powersonic-psl-fp-ifr26650ec | 页面快照 | 2026-11-15 | `741d7d2ca76547484d7e3ffcfa95851bf9c3f5a598974e3782657d1661477484` |
| `trc-18650ec` | 经销商 | TRC Electronics PSL-FP-IFR18650EC，https://www.trcelectronics.com/products/powersonic-psl-fp-ifr18650ec | 页面快照 | 2026-11-15 | `ab38d54cb9f8bf3632ff1cf3bf190cb9080e4e680273663ad588e8f2abfc25aa` |
| `lcsc-C2692351` | 经销商 | LCSC BQ76942PFBR，https://www.lcsc.com/product-detail/C2692351.html | 页面快照 | 2026-11-15 | `5f03fc3264205ffea1c0ac410d1ef48caaddd243cc59d7c075d94f9822f707a5` |
| `lcsc-C19272232` | 经销商 | LCSC BQ25756RRVR，https://www.lcsc.com/product-detail/C19272232.html | 页面快照 | 2026-11-15 | `98b38296cb14465183abd4df4838683c6462d314fef6f6816a6b3d99e0ce391f` |
| `lcsc-C22427194` | 经销商 | LCSC BQ25756ERRVR，https://www.lcsc.com/product-detail/C22427194.html | 页面快照 | 2026-11-15 | `04b49751a2862f6f34ad3f8bcb669908f23fa50b4729350b6a83d5d463c58e41` |
| `lcsc-C7220642` | 经销商 | LCSC BQ34Z100PWR-R2，https://www.lcsc.com/product-detail/C7220642.html | 页面快照 | 2026-11-15 | `2e9a3eade23e0fcbb116b98b5ff1d47196b427b8b840b63cf5e954a6f7d95d32` |
| `dk-50e` | 经销商 | Digi-Key 产品页，https://www.digikey.com/en/products/detail/jauch-quartz/LIINR21700JD-50E5-0AH/26408513 | 网页，无版本号；负责人在 Safari 中存为 PDF，页脚印网址；同目录 21:39 存的 HTML（SHA-256 `50b341c7548091c389ae8a20e6bb117f8ddd6ad1483d77576f1bf710d1c48d59`）是“仅 HTML”的存法，只含搜索框架页，未采用 | 2026-11-15（21:43 PST） | `23aeeea4799f7dd8948cd4ccfcb983bffd8ebd34fa75be030dd6baf1ef3024c7` |
| `dk-40p` | 经销商 | Digi-Key 产品页，https://www.digikey.com/en/products/detail/jauch-quartz/LI-INR21700JD-40P-4-0AH/26601125 | 网页，无版本号；负责人在 Safari 中存为 PDF，页脚印网址；同目录 21:39 存的 HTML（SHA-256 `1ee258347e23033af3fdcc926d7904e7fb44f1af0e9de52ec1915a99512ea667`）是“仅 HTML”的存法，只含搜索框架页，未采用 | 2026-11-15（21:43 PST） | `5a67203454f4c91a707cf5568fabaefd003d75d7a7c737c102ee806f9c43fa22` |
| `dk-30p` | 经销商 | Digi-Key 产品页，https://www.digikey.com/en/products/detail/jauch-quartz/LI-INR18650JD-30P-3-0AH/26601001 | 网页，无版本号；负责人在 Safari 中存为 PDF，页脚印网址；同目录 21:39 存的 HTML（SHA-256 `8e0055dca4463d9de44c4f6831d4c4f3580daaecda8198e01d16373bd5f573f4`）是“仅 HTML”的存法，只含搜索框架页，未采用 | 2026-11-15（21:43 PST） | `2814a5878424c3ec6f9211bcdf3f7abb72ad55f51a7f0968ed88a04b4fe0c9f5` |

### 项目组工件

| id | 类别 | 题名与位置 | 版本 | 查询日期 | SHA-256 |
| --- | --- | --- | --- | --- | --- |
| `decisions-43` | 记录 | 项目组工件目录 `artifacts/kyto/0.1-line/decisions.md:329–337`（第 43 批：电芯渠道的停止条件与负责人存页面） | 2026-11-15（21:44 修改的文件） | 2026-11-15 | `f4312d4b8efc0f873f8c5daa07cfbd5f76bdb09d0a8d864315182f66c75a86b3` |
