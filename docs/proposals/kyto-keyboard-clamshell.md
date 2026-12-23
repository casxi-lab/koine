---
kind: proposal
status: decided
task: kyto/0.1/E00/T04
batch: 1
criteria: [D1, D2, D3]
decided_by: [ADR-0114]
---

# kyto 翻盖键盘：比较提案

- **性质**：`kyto/0.1/E00/T04` 批 1 的比较提案，覆盖判据 D1–D3，交负责人选型（D5）；D4 是本提案按级 1 审完并合入。三个候选是两个分立开关方案（同一型号的低矮开关，扫描路径一与路径二甲各一）与一个现成模组。组成规则（2 个分立方案，另有通过筛选的模组才加至多 1 个）由负责人 2026-11-18 选定（第 53 批，读法 R01）；开关型号与列入的模组是起草时按 R01、R16、R25 的筛选选出（见[开关的取舍](#开关的取舍)与[模组的取舍](#模组的取舍)）。本提案只比较，不采购，不发询价或索样请求（CP-4）；不写固件代码（不含；ADR-0039 决策 7）；[推荐默认](#推荐默认)是起草建议，不是决定。候选的型号、价格与交期只写在本仓库（CP-4）。本提案不增加任何任务的交付物或判据（TS-01）。
- **判据与读法**：任务行 `koine@ddd65546:plans/kyto-0.1.md:112`，共用判据 CP-1–CP-4（`koine@ddd65546:plans/kyto-0.1.md:38–41`），[开工记录](../../progress/history/kyto/2026-11-18-e00-t04-start.md) 与它冻结的数据文件：读法 R01–R35（[e00-t04-readings.tsv](../../progress/data/kyto-0.1/e00-t04-readings.tsv)）、参数 P01–P34（[e00-t04-parameters.tsv](../../progress/data/kyto-0.1/e00-t04-parameters.tsv)）、平台与记录出处（[e00-t04-sources.tsv](../../progress/data/kyto-0.1/e00-t04-sources.tsv)）；另见 [MD-25 的计划变更记录](../../progress/history/kyto/2026-11-18-e00-t04-md25-plan-change.md)。写“同 e00-t01-readings.tsv 的 Rxx”的读法按 [e00-t01-readings.tsv](../../progress/data/kyto-0.1/e00-t01-readings.tsv) 的对应条与本任务所写的改动读，下文写作“e00-t01 的 R01”。下文的“P11”“R16”指本任务数据文件中的条目；原理图的位号写作“电阻 R61”“开关 SW65”“负载开关 U12”，与读法编号区分。
- **基线**：koine `main@7e2c453f`，本文 koine 文件的行号都按这个提交；它与开工记录的基线 `240190ac` 相比，`plans/kyto-0.1.md` 只改了第 112 行 D6 的末句（MD-25 的计划变更）与第 140 行，行号不变，本文所引的其他行未变。资料的查询日期都是 2026-11-18（America/Los_Angeles），取页时间写 UTC（2026-11-18 22:17 至 2026-11-19 00:03；负责人保存的页面为 04:42）；沿用 E00/T00、E00/T01 的副本时写明，SHA-256 于 2026-11-18 复算，与登记值相同（R02、R03）。
- **用途**：D5 负责人选型 ADR 的比较输入。[接口列](#接口列p15p16p22)（P15、P16、P22）供选型 ADR 核对候选落在 ADR-0049 决策 5 的输入路径一句之内（R21）；落在句外的路径要先经计划变更或新 ADR 改决策 5，本提案不替 krepi 定。D3 的[结构配合项](#结构配合项p26)、[合盖压键的输入](#合盖压键的输入p33)与[穿铰链的信号与线数](#穿铰链的信号与线数p34)写成翻盖形态提案 `kyto/0.1/M00/T02` 可直接取作输入的表（R13、R26）。提案合入后由会话告知 krepi 会话与 kosmo 会话：候选、接口列、R09 所记的启动协议事实与 Fn 的上报方式（R33）。
- **写法**：
  - 每格写出处 id（见[出处](#出处)）与页、节、表、视图或行。PDF 写页脚印的页码，记作“p.n”，与 PDF 页号的关系写在出处表中；各页没有印页码的写 PDF 页号，记作“PDF p.n”；外形图写视图名（俯视图、侧视图、底视图、P.C.B Layout、Specification、标题栏）；网页副本与设计文件写行号，记作“`id:行`”或“id 加行号”；koine 文件写 `路径:行`，路径相对仓库根。
  - “标称”只取制造商公开的资料（制造商；模组制造商在自己的仓库中公开的原理图、PCB 文件与说明属此类，写 仓库@提交:路径，R03）、Raspberry Pi 的官方资料（官方）或 USB-IF 的标准（标准）。“参考（源码）”是随附固件或内核的源码，写出处 id 与行，id 在出处表中展开为 仓库@提交:路径，不计作标称值。“计算”是由标称值、键表或图纸算出的值，写输入，不进标称列。“读图”是从图上读出的标注值或位置，图上没有直接标出所指时照写“所指的面图上没有注明”。“推理”只用于研究的推算与判断、crate 信息与本文由条文推出的结论，照原文标注并写所据。查不到写“未知”，不估计，不推断（R03、R04）。同一份资料或两份资料对同一参数给出两个值时，两值都写并注位置，不择一（汇总见[两值并存与资料中的不一致](#两值并存与资料中的不一致)）。
  - 分立方案由不含的键盘矩阵、PCB 与键帽设计决定的项写“不适用（键盘矩阵与 PCB 不在本任务，见不含）”，不写值，也不写“按构造可以”（e00-t01 的 R01、R04；本任务 R04）。由 kyto 固件决定的项写“由 kyto 固件定（固件的编写见不含）”；同一格中再次出现时省去括注。
  - D1 未列的参数（手感、噪声、工作温度等）不入比较表；许可只在[许可](#许可风险说明)一节作风险说明（R04）。
  - 负责人在自己的浏览器中保存的页面（第 57 批：TCA8418RTWR 的 DigiKey 产品页）于 2026-11-18 20:42（America/Los_Angeles）放入目录，已补入 P23 与出处表，补入后经级 1 复核核对。它是 Safari 打印的 PDF，页眉印本地时间，取页时间按 PDF 的创建时间折算为 UTC。TI 网店页已满足 CP-2 的“≥1 个渠道”，这一页是第二个渠道。合入后的改动只能在 ADR PR 中作为记录负责人决定的一部分（R32）。

## 前提

[ADR-0039](../decisions/0039-kyto-form-families-and-cm5-platform.md) 中适用于本提案的负责人已定前提（CP-4、R15），只引决策号：

1. 决策 7（嵌入式固件）。
2. 决策 8 的键盘背光（A27），读法按 [ADR-0046](../decisions/0046-kyto-keyboard-backlight-reading.md) 决策 1：背光已装、主机能关断的模组不算相违。
3. 决策 1（翻盖族：紧凑 QWERTY，数学键在 Fn 层）。
4. 决策 3（CM5 加 kyto 自研载板）。
5. 有条件的前提：决策 8 的触摸（A03）中“带触摸时留‘关闭触摸’键”一句，在所选翻盖产品屏带触摸层时适用。它不筛选候选，也不加 D1 的项；该键的路径与码属 K16、krepi 与负责人（e00-t01 的 R06、R15）。

另列 [ADR-0049](../decisions/0049-krepi-display-input-connections.md) 决策 5 的输入路径一句（R01、R16 按它筛选，D2、D5 以它为准，R15）。

候选与推荐默认都不与之相违（按 R16 核对）：

- **决策 7**：分立 USB 与模组的微控制器都是 Raspberry Pi Ltd RP2040：数据手册与 ROM 引导程序的源码都公开，用户程序放在外接 flash，经 USB 引导程序（UF2、PICOBOOT）或 SWD 写入（P10）。分立 USB 没有随附固件；模组的随附固件源码由制造商公开（GPL-3.0-or-later），板上有引导按钮、复位按钮与 SWD 座（P10）。两者都不属“只给二进制、一次性编程或只在保密协议下有资料”的情形；Rust 支持只作推理，写 crate 与版本（P10）。分立 I²C 不需要固件，选型 ADR 不需引入微控制器（P10）。向样件写固件须负责人逐次授权（R16、R25）。
- **决策 8 的 A27**：两个分立方案的背光未装，走线与驱动位写“不适用”（R04），不算相违；开关底面有 LED 孔，不妨碍以后预留（P12）。模组的背光**已装**（64 个逐键 RGB LED），主机能关断：制造商写明能完全切断 LED 电源，负载开关的器件制造商写明高电平使能与关断时的电流（P29–P31），按 ADR-0046 决策 1 不算相违，列入并写决策 3 的代价（见[已装背光的模组的代价](#已装背光的模组的代价adr-0046p32)）。模组没有单独的层锁定指示灯位，按 R16 不排除，写作代价（P12）。
- **决策 1**：分立方案不定键数与布局（P04–P07 不适用）；Fn 在两个分立方案中都作有自己物理码的键交出（P20）。模组是为 7″ 翻盖小本 MNT Pocket Reform 设计的 60 键正交 QWERTY，左下角 HYPER 键给出另一层（`prk-hw:44`、`:294`；`prk-input:44`、`:48`），本提案按 R01 读作翻盖族的紧凑 QWERTY（推理，由“ortholinear … keyboard with 60 keys”、HYPER 层与所装的整机推出）；它的 HYPER 层没有数学键，数学键在 Fn 层的安排与印字由以后的键位表定（P07，代价）。
- **决策 3**：D2 都按 CM5 写。
- **A03 一句**：分立方案的“关闭触摸”键由以后的布局设计定；模组的键表由 kyto 固件定，可把某一键设为该键（推理，由随附固件的键表在固件中、P10 推出）；该键的路径与码不在本任务（e00-t01 的 R06）。
- **ADR-0049 决策 5 的输入路径**：分立 USB 与模组为 RP1 xHCI 上的 USB HID（根口直连或经一级集线器），分立 I²C 为 RP1 的 I²C 加一根 RP1 GPIO 中断或没有中断线时的 I²C 轮询，都在句内（P21）；三者都不经 RP1 GPIO 的矩阵扫描，也不接 BCM2712 的 DWC2 口。模组的 UART 座（J3）是 MNT 整机接系统控制器的接口，不在句内，kyto 不用它的信号，只取它的 +3.3 V 与地（P14、P27）。

决策 8 的 A04、A07、A23 与决策 9 不列为前提（e00-t01 的 R15）。决策 6（两族的服务口、USB 规则与 DSI 座是同一设计，`koine@ddd65546:docs/decisions/0039-kyto-form-families-and-cm5-platform.md:69`）不列为前提；ADR-0039 决策 18 中 DWC2 主机驱动一句已被 ADR-0050 修订后的 DB84 排除（`koine@7e2c453f:docs/decisions/0039-kyto-form-families-and-cm5-platform.md:19`），不作 D2 的选项（R17）。

## 候选

| 位 | 候选（制造商与型号） | 类别 | 取它的理由 |
| --- | --- | --- | --- |
| 分立 USB | 开关：东莞市凯华电子有限公司（KAIHUA ELECTRONICS CO.,LTD；品牌 Kailh），CPG135001D01（PG1350 系列，Choc 矮轴，线性，通孔，15.00 × 15.00 mm）；控制器：Raspberry Pi Ltd，RP2040（QFN-56，7 × 7 mm） | 分立开关方案；路径一（独立控制器作为 USB HID 设备，接 RP1 xHCI 的根口或一级集线器） | 负责人第 53 批选定的分立方案之一，控制器取 R01 所定的 RP2040（`dec-53` :499），按 R03、R16 核对通过（见[前提](#前提)）。开关的取舍见[开关的取舍](#开关的取舍)。代价：没有键位、布局与外形，要等以后的键盘矩阵、PCB 与键帽设计（不含）；RP2040 没有片内 flash，要外接 QSPI flash 与 12 MHz 晶振，选型属 PCB（P10）；占一个 USB 根口或一级集线器的一口（P16）；USB 枚举之前读不到矩阵中的键（研究的判断，`koine@7e2c453f:docs/research/kyto-target/k-keyboard.md:415`；独立停止线见 P21）；固件由 kyto 按决策 7 自写，外部依赖、路径、验证与写入授权另以 ADR 定（P10）；RP2040 的 IOVDD 取 1.8 V 时矩阵扫描电平低于开关的额定最小电压 2 V DC（计算，P14），取哪一档由以后的 PCB 与电源域设计定（W16）；开关比 Kailh 的笔记本轴高，制造商不给配套键帽（P33） |
| 分立 I²C | 开关：同分立 USB；扫描芯片：Texas Instruments，TCA8418（WQFN (RTW) 24 脚，本体 4.00 × 4.00 mm） | 分立开关方案；路径二甲（I²C 扫描芯片，不需要固件；接 RP1 的 I²C 加一根 RP1 GPIO 中断，或没有中断线时 I²C 轮询） | 第 53 批的另一个分立方案，扫描芯片取 R01 所定的 TCA8418（`dec-53` :499），开关与分立 USB 同型号；按 R03、R16 核对通过：数据手册 Rev. G 为现行版，产品状态 ACTIVE（P02、P24）。三个候选中唯一不需要键盘一侧固件、不引入微控制器的（P10）；不占 USB 根口（P16）。代价：一颗至多 8 行 × 10 列、80 键（P09）；I²C 地址固定为 0x34（P17）；krepi 驱动写入配置之前芯片不扫描矩阵（P10）；芯片内固定识别键 1、11、21 的 Ctrl-Alt-Del 组合，数据手册没有关闭它的位（推理，由 §8.6.2.1 推出），有勘误、没有规避办法（P20）；去抖与检测时延在数据手册中有几处不同的值（P11）；要 RP1 的 I²C 与 GPIO 中断驱动，与开发用 USB 键盘不是同一驱动路径（P19）；TCA8418 的 VCC 若取 CM5 `GPIO_VREF` 的 1.8 V 档，矩阵扫描电平低于开关的额定最小电压 2 V DC，2.5 V、3.3 V 档在额定之内（计算，P14），取哪一档由载板与电源域设计定（W16）；没有键位、布局与外形（不含）；开关同分立 USB 的代价（P33） |
| 模组 | MNT Research GmbH，MNT Pocket Reform Keyboard PCB 2.0（商店页名，SKU `PKBD-PCBA-V2`；设计文件 reform/pocket-reform@`5f922f6`，仓库中的版本名为 V1.5-R1，两名并存）；开关可选 Kailh Choc Brown（设计文件写 CPG135001D02）、White 或 Red Pro，键帽可选 | 现成模组；路径一（RP2040 作 USB HID 设备，经 4 针 JST-SH 座 J2） | 按起草时的筛选，通过 R16 与 R25 的模组有三个，按 R01 只列 1 个，取舍见[模组的取舍](#模组的取舍)。为 7″ 翻盖小本设计（`prk-hw:44`、`:294`），60 键正交 QWERTY 加 HYPER 层键（P04、P07）；控制器是 RP2040，与分立 USB 同一颗（P09、P10）；原理图、PCB 的 KiCad 源文件与随附固件源码都公开（P02）；开关有 Kailh 的规格书（茶轴、白轴，P08）；每键二极管（P11）；制造商商店有货（P23）。代价：背光已装，只能关断、不能不装（P12、P29–P32；ADR-0046 决策 3）；随附固件在键盘一侧解析 HYPER 层、只送层后的键码，换 kyto 固件后改为按物理码上报（P07、P20）；模组上没有稳压器，3.3 V 要由载板经 UART 座 J3 或 SWD 座 J61 的 1 脚供给（P14、P27）；HYPER 层没有数学键（P07）；没有停止键与电源键，停止键不能单独接线（P05）；键帽高度与整体厚度未知（P33）；LED 的规格书未取得，背光功耗未知（P12）；参数取自仓库 V1.5-R1 的设计文件，与所售 2.0 是否同一版：未知（P01）；板宽 194.4 mm、外包高 114.3 mm（计算），板框不是矩形，交翻盖形态任务比较（P26） |

### 开关的取舍

R01 要两个分立方案用同一型号、有制造商数据的低矮开关，它的高度与触发行程是合盖压键的输入（P33，R26）。E00/T01 用的是 Alps SKQG 一类的触觉开关，本任务按 P08、P33 要的项重新筛选。型号 CPG135001D01 是起草时的选择，负责人可以改选。理由：

1. **制造商资料带判定条件。** 制造商英文站点的产品页链接的规格书（6 页：PDF p.1 为外形图，PDF p.2–6 为规格）写了操作力、导通行程与全行程（§2.2.1 PDF p.3；图纸 Specification 第 5–7 条），寿命 70,000,000 次并写判定条件（§2.3.5 PDF p.5），以及外形图上安装面以上的各个高度（PDF p.1 侧视图）（`choc-d01-spec`；`choc-d01-ks:222`）。P08 的寿命可以写数值与判定条件，P33 的触发行程与高度可以取标称值或读图。
2. **触发行程与全行程分开给出。** 导通行程 1.5 ± 0.5 mm，全行程 3.0 +0/−0.5 mm（`choc-d01-spec` §2.2.1 PDF p.3）。合盖时键帽受压，按下多少导通由导通行程直接给出；E00/T01 的 Alps SKQGABE010 规格书只给施加测试力时的行程 0.25 +0.2/−0.1 mm（`skqg-spec` §7.2 p.3），没有单独的导通行程，P33 的触发行程只能写“未知”。
3. **同一制造商、同一寿命试验模板下寿命最长。** Kailh PG1316、PG1425 的规格书与本件用同一套耐久试验条件（DC 12 V 10 mA 阻性负载、按力为操作力规格值的上限、相同的试后判据），寿命各为 20,000,000 次（`pg1316-ds` §2.3.5 PDF p.5；`pg1425-d03-spec` §2.3.5 PDF p.5），本件为 70,000,000 次（`choc-d01-spec` §2.3.5 PDF p.5）；条件相同，可以比较（R04 只禁止判定条件不明的跨制造商比较）。
4. **现成件，有公开渠道。** LCSC 与 Adafruit 有售（P23）；通孔焊接，规格书给出手焊条件（§4.1 PDF p.6），原型可手焊；不须开模（R23）。
5. **开关不妨碍背光的预留。** 底视图标 “LED hole 5*3.15”，PCB 开孔图在中心孔另一侧标 LED 位（`choc-d01-spec` PDF p.1 底视图与 P.C.B Layout，读图）；开关本身只有一组常开触点（§1.1 PDF p.2；外形图的 Circuit Diagram）。A27 的“预留背光走线与驱动位”属以后的 PCB（不含）。

限定：规格书各页没有文档号、版本与日期字段，只有外形图标题栏的版次 A0（2017.03.31，NEW）（P02）；制造商的几个页面对操作力、寿命与焊接条件写了不同的值（见[两值并存](#两值并存与资料中的不一致)），本提案的标称值只取规格书与外形图；制造商没有为它给出配套键帽（P33）。

未取的开关，各一句（不占名额）：

- **Kailh CPG135001D02（PG1350 茶轴段落）与 CPG135001D03（PG1350 白轴有声）**：同系列的另两个料号，规格书的试验项目相同，另多一行触感力 60 ± 10 gf（`choc-d02-spec`、`choc-d03-spec` §2.2.1 PDF p.3）；D03 的使用温度上限为 +70 °C（D01、D02 为 +80 °C，§1.3 PDF p.2），图纸为版次 B（ECN-1704-17，2017.05.06，说明“增加两条筋位，对策自动化分方向”），与 D01、D02 的版次 A0 有几处不同：俯视图竖向内尺寸标 13.60（D01、D02 为 13.80）；底视图 `LED hole 5.3*3.25`（D01、D02 为 `5*3.15`），另标 4.20、5.22；P.C.B Layout 为 3−ø1.20（D01、D02 为 2−ø1.20）；侧视图另标 1.70（都读图；1.70 所指的面图上没有注明）。查询时 LCSC 两者的页面数据 stockNumber 都是 0（`cp2-lcsc-choc-d02`、`cp2-lcsc-choc-d03`），D02 的其他渠道页面拒绝脚本访问（`screen-tries`）。手感不在 D1 的比较之内（R04），取 D01 只因渠道；负责人可以改选，改选 D03 时 P26、P33 按其版次 B 的图纸重读。模组所用的就是这两个料号（模组的 P08）。
- **Kailh PG1316（CPG1316S01D02，超薄笔记本轴）**：图纸标高 1.60 ± 0.05 mm，全行程 1.80 ± 0.2 mm，预行程 1.3 ± 0.3 mm，操作力 32 ± 10 gf（`pg1316-ds` PDF p.1 图纸、§2.2.1 PDF p.3）；寿命 20,000,000 次，耐久条件与 D01 相同（§2.3.5 PDF p.5）。未取：同一试验模板下寿命低于 D01；起草时没有找到列出该料号的公开渠道页面（出处：无，未保存检索记录）。
- **Kailh PG1425（CPG142501D03，X 轴）**：全行程 2.0 +0/−0.3 mm，预行程 1.2 ± 0.3 mm，寿命 20,000,000 次，耐久条件与 D01 相同（`pg1425-d03-spec` §2.2.1 PDF p.3、§2.3.5 PDF p.5）；D02 的规格书链接返回 404（`kailhswitch-spec-pdfs-20261118/access.txt`）。未取：理由同 PG1316。
- **Kailh PG1232（CPG123201D01，Choc mini）**：规格书 KH-PS1612-54 Rev. A 写 25,000,000 次（`pg1232-spec` PDF p.4），但寿命试验的按力为 150 gf、按压行程 2.40 mm（PDF p.7），与 D01 的条件不同，不比较寿命；未取：起草时没有找到列出该料号的公开渠道页面（出处：无，未保存检索记录）。
- **Kailh PG1353（Choc V2，CPG135301D01–D03）**：制造商中文列表页所列的规格书链接都返回 404（`kailh-spec-pdfs-20261118/access.txt`）；英文站点上只有另一料号 CPG1353D01D01-16 的规格书，耐久试验为 10 次/秒、按力 250 ± 50 gf（`pg1353-ds` §2.3.5 PDF p.6），与 D01 不同。所列料号没有可读的制造商规格书，不比较。
- **Alps Alpine SKQGABE010（E00/T01 所用）**：规格书 §7.2 只给施加测试力时的行程 0.25 +0.2/−0.1 mm（`skqg-spec` p.3），没有单独的导通行程，P33 的触发行程只能写“未知”；制造商没有配套键帽。为按 R01 取能写出合盖压键两项的开关，本任务不取。
- **Cherry MX ULP 与 MX Low Profile**：制造商的产品页（cherry.de、cherry-world.com、cherryamericas.com、cherrymx.de）对脚本返回 403，没有保存制造商资料，不比较（`screen-tries`）；负责人第 57 批所定的保存清单不含这些页面。
- **Gateron 矮轴**：gateron.com 返回 403（“Just a moment...”），gateron.co 返回人机验证页，没有保存制造商资料，不比较（`screen-tries`）。
- **C&K 键盘开关**：制造商目录 PDF 的地址跳转到 littelfuse.com 并返回 403，没有保存制造商资料，不比较（`ck-keyswitch-catalog-20261118/access.txt`）。

### 模组的取舍

按起草时的筛选，通过 R16（背光按 ADR-0046 读）与 R25 的模组有三个：MNT Pocket Reform Keyboard PCB 2.0、Solder Party KeebDeck Basic 与 M5Stack Unit CardKB v1.1。按 R01 只列 1 个，取 MNT Pocket Reform Keyboard。R01 ① 所说“只引出矩阵行列、没有自带控制器的模组”，在有制造商资料的模组中没有找到：所见的模组都由模组上的微控制器扫描矩阵（见[各路径在翻盖中的可行性](#各路径在翻盖中的可行性)）。

取 MNT Pocket Reform Keyboard 的理由（都有出处）：

1. **为翻盖设计。** 它是 MNT Pocket Reform 底座里的键盘（“the bottom half contains the keyboard”，`prk-hw:44`），整机配 7 英寸的 MIPI-DSI 屏（“7 inch (diagonal) 1200x1920 pixel MIPI-DSI displays”，`prk-hw:294`），键距 15.5 mm（`prk-pcb:79422`、`:79818`）；KeebDeck Basic 与 CardKB v1.1 是卡片尺寸的手持键盘（KeebDeck Basic 制造商写 “An affordable handheld QWERTY USB keyboard”，`kd-basic:684`；板 87.4 × 67.6 mm，`kd-basic-dim`）。
2. **有 Fn 一类的层键与数字行。** HYPER 键在左下角，“provides an additional layer of key combinations”（`prk-input:48`）；CardKB v1.1 的键码表中没有 Ctrl 与 Alt（`cardkb-man` §II 表 1）。
3. **资料最全，控制器与分立 USB 相同。** 原理图、PCB 的 KiCad 源文件与随附固件源码都在制造商仓库，按提交固定（P02）；控制器是 RP2040（`prk-sch-mcu:13437`、`:13445`；`prk-hw:216`），选型 ADR 引入的微控制器可以与分立 USB 是同一颗（推理）；KeebDeck Basic 的微控制器数据手册在 E00/T01 未取得（`koine@ddd65546:docs/proposals/kyto-keyboard-landscape.md:72`）。
4. **按键开关有开关制造商的规格书。** 设计文件写 Kailh CPG135001D02（`prk-sch-top:3649`、`:3658`），商店另可选 White（对应 Kailh 页面名为 White Clicky 的 CPG135001D03），两者都有 Kailh 的规格书（P08）；KeebDeck Basic 与 CardKB v1.1 的按键键程、操作力与寿命未知（`koine@ddd65546:docs/proposals/kyto-keyboard-landscape.md:72`）。
5. **有货。** 制造商商店页 `InStock`（`prk-shop:330`）；KeebDeck Basic 在 2026-11-18 复查仍缺货（`cp2-lectronz-kd-basic-1118:115`）。

它的代价写在[候选](#候选)一行与各参数格中，背光已装的代价另见[已装背光的模组的代价](#已装背光的模组的代价adr-0046p32)。

未列的模组，各一句（不占名额）：

- **Solder Party KeebDeck Basic（硬件 Rev 1.1）**：通过 R16 与 R25：E00/T01 已核对，默认路径一（STM32F042 作 USB HID），换固件后可走路径二乙（经测试点的 I²C，没有中断线）；背光未装、走线与驱动位已预留；有公开渠道页（`koine@ddd65546:docs/proposals/kyto-keyboard-landscape.md:47`、`:72`）。未取：制造商写作手持键盘，卡片尺寸 87.4 × 67.6 mm，不是为翻盖设计（`kd-basic:684`；`kd-basic-dim`）；微控制器数据手册未取得；2026-11-18 复查仍缺货（`cp2-lectronz-kd-basic-1118:115`、`:145`）。
- **M5Stack Unit CardKB v1.1**：通过 R16 与 R25：E00/T01 已核对，编码用的微控制器 ATMega8A，有 ISP 下载接口，制造商链接内部固件源码；页面没有写背光（`cardkb-page:72`；`koine@ddd65546:docs/proposals/kyto-keyboard-landscape.md:80`）。未取：50 键，键码表中没有 Ctrl 与 Alt（`cardkb-man` §II 表 1），卡片尺寸，不是为翻盖设计。
- **MNT Reform Keyboard 4.0**：RP2040，逐键可调光的 RGB 背光已装（`reform-kbd4-shop:312`、`:329`）。未取：为 MNT Reform 笔记本设计，外形 28.5 × 13.1 × 1.7 cm（`reform-kbd4-shop:345`），不是 7–8.8″ 翻盖族的紧凑键盘（推理，由外形与 ADR-0039 决策 1 推出）；与列入的模组同一制造商、同一控制器。背光能否关断未逐项核对，不判 R16。
- **Framework Laptop 16 键盘模组**：都用 RP2040，白色背光（GPIO25）与 RGB 背光（IS31FL3743A）已装（`fw16-kbd-readme:1–10`、`:29–34`）。未取：为 16″ 笔记本设计，不是翻盖族的紧凑键盘（推理）；接口经该机型的输入模组连接器，未核对；背光能否关断未逐项核对，不判 R16。
- **PINE64 PinePhone (Pro) Keyboard**：翻盖（clam-shell）手机键盘壳，54 键，键盘微控制器 EM85F684A，固件源码公开（`ppkb-wiki:86`、`:153`、`:178`、`:180`）。未取：键盘与 6000 mAh 电池及 IP5209 电源芯片在同一个壳内（`ppkb-wiki:181`、`:183`），制造商没有只作键盘的件，列它会把电池带进键盘候选（电池属电源任务）；外形 161 × 95 × 25 mm（合盖，`ppkb-wiki:176`）；与 CM5 的信号接口经手机中部的触点，未核对，不判决策 5。
- **Solder Party BBQ20KBD 与 ClockworkPi uConsole 键盘**：不通过 R16：背光已装，没有资料写明主机能关断，按 ADR-0046 决策 2 不列；E00/T01 已逐项核对（`koine@ddd65546:docs/proposals/kyto-keyboard-landscape.md:78`、`:79`）。
- **ClockworkPi DevTerm 键盘**：没有找到单件出售的渠道，也没有找到制造商写明的单件购买方式，R25 要附的“制造商页面所写的购买方式”写不出（出处：无；`koine@ddd65546:docs/proposals/kyto-keyboard-landscape.md:81`）。
- **M5Stack Unit CardKB2、LILYGO T-Keyboard**：E00/T01 只见检索摘要，没有制造商的原始资料（`koine@ddd65546:docs/proposals/kyto-keyboard-landscape.md:82`）；本任务未再试。
- **Raspberry Pi Keyboard and Hub**：试取的产品简介地址返回 HTTP 404，没有读到制造商资料（`rpi-keyboard-brief-20261118/access.txt`），按 R03 没有可比较的资料。

### 各路径在翻盖中的可行性

R12 的一行一路径；研究的推算与判断照标，不作标称。

| 路径 | 候选 | 翻盖中的可行性 | 出处 |
| --- | --- | --- | --- |
| 路径一（独立控制器作为 USB HID 设备） | 分立 USB；模组 | 可行，在 ADR-0049 决策 5 之内。占 CM5 两个 USB 3.0 口之一的 USB 2.0 线对或一级集线器的一口；翻盖至少一个对外 USB host 口（决策 29），计算 1 + 1 = 2，不超过两个 USB 3.0 口；载板上其他 USB 设备与要不要集线器留给 C19（P16）。CM5 在屏幕半边（L-L）时 USB 2.0 线对与电源穿铰链，在底座（L-B）时不穿（P34） | `cm5-ds` §1.3 p.5、§2.4.1 p.8；`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:145`、`:186`；`koine@ddd65546:docs/decisions/0049-krepi-display-input-connections.md:61` |
| 路径二甲（I²C 扫描芯片） | 分立 I²C | 可行，在决策 5 之内（RP1 的 I²C 加 GPIO 中断，或 I²C 轮询）。一颗至多 8 行 × 10 列、80 键（P09）。研究推算翻盖紧凑 QWERTY 60–72 键、约 16–18 根线，排作 8 × 8 或 6 × 12（研究推算）；计算：60–72 不多于 80，8 × 8 在上限之内，6 × 12 的 12 超出 TCA8418 的 10 列上限；排法属以后的矩阵设计（不含）。不占 USB 根口；引脚 2–4 根（计算，P16）。筛选所见、有制造商资料的模组没有只引出矩阵行列、可接 TCA8418 的（R01 ①；见路径三一行） | `tca8418-ds` p.1、§8.3.1.1 p.15；`koine@7e2c453f:docs/research/kyto-target/k-keyboard.md:345`；`koine@ddd65546:docs/decisions/0049-krepi-display-input-connections.md:61` |
| 路径二乙（模组的微控制器经 I²C） | 无 | 本提案没有候选。列入的模组的 I²C（RP2040 的 GPIO0、GPIO1，接 J1、J4）是 RP2040 作主机接轨迹球传感器与 OLED 的总线，没有通往主机的中断线，制造商没有写模组作 I²C 从机的用法（模组的 P03、P17）。KeebDeck Basic 换固件后可走（经测试点的 I²C，没有中断线，驱动要轮询），但按上节未取 | `prk-pcb:327`、`:73344`；`prk-fw` main.c:120–131（参考（源码））；`koine@ddd65546:docs/proposals/kyto-keyboard-landscape.md:93` |
| 路径三（经 RP1 GPIO 的矩阵扫描） | 无 | 不在 ADR-0049 决策 5 之内（“不含经 RP1 GPIO 的矩阵扫描”），不作候选（R01、R12）。筛选所见、有制造商资料的模组都由模组上的微控制器扫描：MNT Pocket Reform Keyboard 的行列只接 RP2040（P09）；KeebDeck Basic、BBQ20KBD、uConsole 与 DevTerm 键盘、CardKB v1.1 见 E00/T01 的同一行。kyto 文档中两族通用的 “scanning through GPIO or I2C” 一句与决策 5 不合，已登记 MD-25，经计划变更并入本任务 D6（R12、R34）；本提案不改 kyto 文档 | `koine@ddd65546:docs/decisions/0049-krepi-display-input-connections.md:61`；`koine@ddd65546:docs/proposals/kyto-keyboard-landscape.md:94`；[MD-25 的计划变更记录](../../progress/history/kyto/2026-11-18-e00-t04-md25-plan-change.md) |

研究的判断（只作推荐默认的理由，不作约束）：研究倾向两族同走控制器路径（`research-v3` :1173，DB85；R12）；翻盖排除路径三（`koine@7e2c453f:docs/research/kyto-target/k-keyboard.md:375`）。

### 一览

下表只摘录，各格的出处、参考（源码）与计算的细节见下文同编号的格。

| 项 | 分立 USB | 分立 I²C | 模组 |
| --- | --- | --- | --- |
| 路径（P03） | 路径一，RP2040 作 USB HID 设备 | 路径二甲，TCA8418 经 I²C | 路径一，RP2040 作 USB HID 设备 |
| 键数与布局（P04–P07） | 不适用（键盘矩阵与 PCB 不在本任务，见不含） | 不适用（键盘矩阵与 PCB 不在本任务，见不含） | 60 键，12 × 5 正交，另 4 个轨迹球按钮；HYPER 层没有数学键 |
| 按键（P08） | Kailh CPG135001D01：线性，导通行程 1.5 ± 0.5 mm，全行程 3.0 +0/−0.5 mm，操作力 50 ± 10 gf，寿命 70,000,000 次（带判定条件） | 同左 | Kailh PG1350：设计文件写 CPG135001D02（茶轴），可选 White（D03）或 Red Pro（无 Kailh 资料） |
| 扫描上限（P09） | 30 个 GPIO，数据手册没有矩阵上限 | 8 × 10，至多 80 键 | 6 × 12 矩阵，用 64 个位置；矩阵不出模组 |
| 固件（P10） | kyto 自写；USB 引导或 SWD 写入 | 不需要 | 随附固件（GPL），由 kyto 固件替换；PROG 按钮或 SWD 座 |
| 背光与灯（P12、P29） | 背光未装；灯经 HID 输出报告 | 背光未装；灯经芯片 GPIO 输出或 RP1 GPIO | 背光已装（64 个 RGB LED），主机能关断；没有单独的指示灯位 |
| 供电（P14） | 开关额定最小 2 V DC、10 µA DC；RP2040 IOVDD 1.62–3.63 V，取 1.8 V 时扫描电平低于 2 V（计算） | 开关同左；TCA8418 VCC 1.65–3.6 V，取 1.8 V 档时扫描电平低于 2 V（计算）；待机 3 µA 或 10 µA（两值） | +3.3 V 由 J3 或 J61 输入（没有稳压器）；+5 V 只供背光；电流未知 |
| SoC 一侧（P15） | RP1 xHCI 上的 USB HID | RP1 的 I²C 加 GPIO 中断，或 I²C 轮询 | RP1 xHCI 上的 USB HID |
| 启动协议驱动（P19） | 基本键可用，前提是 kyto 固件声明启动接口 | 不适用 | 同分立 USB（随附固件的接口协议为键盘） |
| 生产期限（P24） | RP2040：制造商预计至少到 2041 年 1 月；开关：无出处 | TCA8418：ACTIVE，期限无出处 | 模组整板：无出处；其控制器 RP2040 同左 |
| 单价（P23，2026-11-18） | 开关 0.6488–1.3352 美元（LCSC）；RP2040 0.7317–1.0968 美元（LCSC），另有 Rapid、Kubii、Adafruit，按币种分列见 P23 | 开关同左；TCA8418 0.682–1.756 美元（TI 网店，两个料号，按数量分档）；DigiKey 0.94005–1.93 美元（剪带 1 个 1.93，卷带 3,000 个起） | PCB 39 欧元，开关、键帽各加 30 欧元；有货 |
| 合盖压键（P33） | 导通行程 1.5 ± 0.5 mm；按杆顶在开关安装面以上 8.00 mm（计算） | 同左 | 茶轴、白轴同左；键帽顶面高度与整体厚度未知 |
| 穿铰链（P34，CM5 在屏幕半边） | 4 根起（计算） | 4–6 根（计算） | 4 或 5 根（计算） |
| 外形（P26） | 开关 15.00 × 15.00 mm；整体不适用 | 同左 | 宽 194.4 mm、外包高 114.3 mm（计算），板框不是矩形；板厚 1.6 mm；整体厚度未知 |

## D1：候选参数

### 分立 USB：Kailh CPG135001D01 加 Raspberry Pi RP2040

| 编号 | 参数 | 标称（制造商、官方或标准） | 出处 | 计算、参考或推理（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | **开关**：东莞市凯华电子有限公司（KAIHUA ELECTRONICS CO.,LTD；品牌 Kailh），料号 CPG135001D01，名称“PG1350 键盘开关(红轴线性手感)”；中文列表页属“Choc矮轴”，英文概览表写 Linear。**控制器**：Raspberry Pi Ltd，RP2040；封装标记第 3 行 “RP2-B2” 为器件名 RP2 与硅片修订 B2；制造商的订货号 SC0914(7)（7″ 卷，500 颗）与 SC0914(13)（13″ 卷，3,400 颗）。渠道页面另有 LCSC C400229、C2040，Adafruit 5113、5041，Rapid 订货号 75-1197，Kubii SC090801，不在制造商资料中（P23） | `choc-d01-spec` PDF p.1 标题栏；`choc-zh-list:5`、`:465–468`；`choc-d01-en:5`、`:505–507`；`rp2040-ds` §5.1.3 表 612 p.609、附录 C 表 638 p.636 | 推理（依据为下列链接）：`kailh.com` 的页面标题为“东莞市凯华电子有限公司”（`choc-zh-list:5`），其英文首页链接 `https://www.kailhswitch.com/`（`kailh-en-index:877`），规格书由后者的产品页链接（`choc-d01-ks:222`），所以两站的页面都按制造商资料用 |
| P02 | 资料 | **开关**：① 规格书与外形图，同一 PDF，6 页：PDF p.1 为外形图（标题栏：版次 A0、2017.03.31、“NEW”，单位 mm，比例 1:1，页次 1 OF 1），PDF p.2–6 为规格，各页页眉 “PG1350 Push Switch 料号:CPG135001D01”，没有文档号、版本与日期字段；② `kailh.com` 英文产品页，无版本字段；③ `kailh.com` 中文“Choc矮轴”列表页，无版本字段，所列规格书链接返回 404；④ `kailhswitch.com` 产品页（链接 ①），无版本字段。**控制器**：同 E00/T01：数据手册 colophon 印 build-date 2025-02-20、build-version 3184e62-clean，修订记录最新一条为 20 February 2025；产品简介印 Published August 2022；Hardware design with RP2040 为 Release 2（只作参考，PCB 不在本任务）。链接、查询日期与 SHA-256 见出处表 | `choc-d01-spec` PDF p.1 标题栏、PDF p.2–6 页眉；`choc-d01-en`；`choc-zh-list:472`；`kailh-spec-pdfs-20261118/access.txt`；`choc-d01-ks:222`；`rp2040-ds` p.1 colophon、p.637；`rp2040-brief` 封面；`rp2040-hwd` colophon | PDF 元数据（文件属性，不是文档上印的版本）：CreationDate 2017-05-31，ModDate 2017-06-06。规格书 §1.6 写外形尺寸 “See outside drawing page”，即 PDF p.1 |
| P03 | 类别与路径 | 分立开关方案；路径一：独立控制器（RP2040）作为 USB HID 设备，接 RP1 xHCI 的根口或一级集线器（ADR-0049 决策 5 之内）。受影响的判据：D1（P04–P14）、D2（P15–P22）、D3（P23–P28、P33、P34）；D5 引入微控制器（R30） | R01；`dec-53` :499；`koine@ddd65546:docs/decisions/0049-krepi-display-input-connections.md:61` | — |
| P04 | 键数与布局 | 不适用（键盘矩阵与 PCB 不在本任务，见不含） | R01、R04 | — |
| P05 | 取消（停止）键 | 不适用（键盘矩阵与 PCB 不在本任务，见不含）。推荐默认若取本候选，基本层上的独立停止键由以后的布局设计按 ADR-0041 决策 39 落实（e00-t01 的 R06）；停止键与电源键是否落在合盖受压处由翻盖形态任务按合盖间隙判断（R06）。停止键在矩阵中时依赖 kyto 固件与 USB 枚举，独立停止线见 P21 | R04、R06、R11；`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:235` | 推理：“只有路径二、三或独立停止线能在 USB 之前读键”与“固件卡死时长按到不了驱动”是研究的判断（`koine@7e2c453f:docs/research/kyto-target/k-keyboard.md:348`、`:415`） |
| P06 | 导航与标准键 | 不适用（键盘矩阵与 PCB 不在本任务，见不含） | R04、R14 | — |
| P07 | Fn 层与数学键 | 不适用（键盘矩阵与 PCB 不在本任务，见不含）。Fn 的上报方式见 P19、P20 | R04、R05 | — |
| P08 | 按键开关 | **类型**：按键开关（Push-on type S.P.S.T，单刀单掷），线性（标题栏“红轴线性手感”；英文概览表 Linear）；`kailhswitch.com` 产品页写 “Sense method: Metal leaf”；通孔安装。**键程**：全行程（Full Travel）3.0 mm +0/−0.5，导通行程（Pre Travel）1.5 mm ± 0.5；外形图 Specification 写 Conduction travel 1.5 mm ± 0.5 mm、Total travel 3.0 +0/−0.5 mm。**操作力**：50 ± 10 gf（§2.2.1；外形图第 5 条 Operation Force）。**寿命**：70,000,000 次；判定条件（§2.3.5 Endurance）：DC 12 V 10 mA 阻性负载；动作速度英文 “1 times / s”、中文“2-3 次/秒”（两值并存）；按力为操作力规格值的上限；试后判据：接触电阻 ≤1 Ω，抖动 ≤10 ms（同格中文写“10 秒以下”），操作力变化在初始值的 ±30 % 以内，并满足 2.1.2（绝缘电阻）与 2.2.2（按压强度）；外形图第 8 条 Operating Life 70,000,000 Cycles。试验与测定的标准状态：20 ± 2 °C，相对湿度 45–85 %，86–106 kPa（§1.7）。**现成件还是须开模**：现成的目录件（制造商列表页列出，渠道有售），不须开模（R23）；键帽与按键机构不在本任务 | `choc-d01-spec` §1.1、§1.7 PDF p.2，§2.2.1 PDF p.3，§2.3.5 PDF p.5，PDF p.1 Specification 第 5–8 条与标题栏；`choc-d01-en:507`；`choc-d01-ks:228`；`choc-zh-list:465–471` | 计算（1 gf = 9.80665 mN）：50 ± 10 gf 约为 0.49 ± 0.10 N。制造商其他页面上的操作力与寿命另有不同的值，见[两值并存](#两值并存与资料中的不一致)；按 R04 只取规格书与外形图的值作标称。寿命判定条件与 E00/T01 的 Alps 开关不同，不跨制造商比较（R04） |
| P09 | 扫描方式 | 控制器：Raspberry Pi Ltd RP2040，数据手册 build-date 2025-02-20。数据手册没有键盘矩阵的行列上限。可用于扫描的引脚：30 个多功能 GPIO（GPIO0–GPIO29，其中 4 个可作模拟输入）；6 个 QSPI 专用脚接 flash，不接 flash 时才可作 GPIO；USB、SWD、晶振与 RUN 是专用脚，不占 GPIO。矩阵行列（与独立停止线）能否在控制器之外接入：不适用（键盘矩阵与 PCB 不在本任务，见不含） | `rp2040-ds` 第 1 章 p.8；§1.2 p.9；§1.4.2 表 1 p.11–12 | 计算：30 个 GPIO 全作矩阵线、不扣其他用途时，行加列 ≤30，最多 15 × 15 = 225 个交点。勘误 RP2040-E5 的软件补救在设备复位期间占用 GPIO15，只影响 B0、B1 版硅片（`rp2040-ds` 附录 B p.631–633） |
| P10 | 所需的固件 | **微控制器**：RP2040。**随附固件**：无。没有片内 flash，用户程序放在外接 QSPI flash 中经 XIP 执行，最大 16 MB（flash 的选型属 PCB）；片内 16 kB ROM 在制造时固定，含初始启动、flash 引导、flash 编程例程与 USB 引导程序；源码公开（“The full source for the RP2040 bootrom can be found at https://github.com/raspberrypi/pico-bootrom.”，§2.8 p.129）。**编程与恢复接口**：① USB 引导（BOOTSEL）：上电时 QSPI 片选被拉低即跳过 flash 引导，flash 中找不到有效映像时也进入；作为 USB 大容量存储设备（盘名 RPI-RP2）接受 UF2 文件，同时提供 PICOBOOT 接口；要 12 MHz 晶振或 12 MHz 时钟输入；运行中的固件可调用 ROM 的 `_reset_to_usb_boot` 进入。② SWD：两根专用脚，可把程序载入 SRAM 或外接 flash；另有 Rescue DP，可把锁死的芯片复位到安全状态。**须由 kyto 固件替换**：没有随附固件，由 kyto 按决策 7 自写（固件的编写见不含），事项见 [kyto 固件要做的事](#kyto-固件要做的事)。**随附固件的行为**（重复、层或 Fn、长按、修饰键、按住状态）：不适用（无随附固件） | `rp2040-ds` 第 1 章 p.8；§1.4.2 表 1 p.11；§2.3.4 p.61（SWD）、§2.3.4.2 p.62（Rescue DP）；§2.6.1 p.120；§2.6.3 p.122；§2.7、§2.8 p.128–129；§2.8.1 p.129–130；§2.8.3.1.5 表 168 p.135；§2.8.4 p.143；§2.8.5 p.144 | 推理（R03）：crates.io 稀疏索引中 `embassy-rp` 的最新条目为 0.10.0（pubtime 2026-03-20，features 含 `rp2040`，`crate-embassy-rp` 第 12 行），`rp2040-hal` 为 0.12.0（pubtime 2026-02-01，`crate-rp2040-hal` 第 19 行）。勘误：RP2040-E16，USB 引导程序在 PVT 极端条件下可能丢失 USB 事件，ROM 中未修复（p.634）；RP2040-E14，稀疏或未对齐的 flash UF2 可能写不对（p.627–628；§2.8.4.2 p.144）。向样件写固件须负责人逐次授权（R16、R25） |
| P11 | 去抖与多键同按 | **去抖**：在键盘一侧，由 kyto 固件定（固件的编写见不含）。开关一侧：抖动 ON ≤5 ms、OFF ≤5 ms（每秒按 3–4 次；测定回路图标 D.C.10V、10mA、10KΩ 与示波器）；寿命试验后的判据 ≤10 ms。**每键二极管**：不适用（键盘矩阵与 PCB 不在本任务，见不含）。**无鬼键的条件**：由 kyto 固件定，并取决于每键二极管（不适用）；RP2040 数据手册没有写。**报告容量与溢出**：报告格式由 kyto 固件定；若按启动协议，输入报告 8 字节，修饰键 8 位加 6 个键码，按下的非修饰键超过 6 个或组合无法确定时，各数组字段报 ErrorRollOver。设备侧 USB 缓冲 3840 字节 | `choc-d01-spec` §2.1.4 PDF p.2、§2.3.5 PDF p.5；`usb-hid-1.11` 附录 B.1 p.59–60、附录 C p.62、F.3 p.74；`rp2040-ds` §4.1.1.1.1 p.383 | — |
| P12 | 背光与层锁定指示灯 | 背光未装；开关本身不带灯（单刀单掷，Circuit Diagram 只有一组触点）。开关一级：底视图标 “LED hole 5*3.15”，PCB 开孔图在中心孔另一侧 4.70 处标 LED 位。能否装、所需的走线、驱动位置与灯的功耗：不适用（键盘矩阵与 PCB 不在本任务，见不含）。**主机控制灯的路径**：经 HID 输出报告。启动键盘的输出报告 1 字节，第 0–4 位为 Num Lock、Caps Lock、Scroll Lock、Compose、Kana，主机以 Set_Report(Output) 下发，灯的状态由主机维持；LED 页 0x08 的 01–05 即这五个，没有 Fn 锁定；Generic Desktop 页另有 System Function Shift Lock（0x98）与其指示（0x99）。kyto 固件只按主机的输出报告点灯，不按自己的状态点灯（R07）；Shift、Alpha 的锁定灯由主机按 kosmo 的层状态点亮；kosmo 0.1 的 Fn 只有按住生效、没有锁定，不为 Fn 单列锁定灯（R07；ADR-0051 决策 40 第 3、6 点）；灯的输出分配与装不装不纳入（K16；决策 8） | `choc-d01-spec` §1.1 PDF p.2，PDF p.1 底视图、P.C.B Layout与 Circuit Diagram；`usb-hid-1.11` 附录 B.1 p.60、附录 C p.62、F.3 p.74；`usb-hut` §11 p.97、§4 p.33；`koine@ddd65546:docs/decisions/0051-kosmo-display-stack.md:707`、`:710` | 读图：LED hole 5*3.15、4.70 |
| P29 | 主机能否关断背光 | 不适用（背光未装） | R04、R16 | — |
| P30 | 关断的方式与出处 | 不适用（背光未装） | R04、R16 | — |
| P31 | 关断后的静态功耗 | 不适用（背光未装） | R04、R16 | — |
| P13 | 指点设备 | 不适用（分立方案不带指点设备）；控制器能否呈现多个接口见 P19 | R10 | — |
| P14 | 供电与功耗 | **开关**：无源；额定 12 V AC/DC 最大、2 V DC 最小，10 mA AC/DC 最大、10 µA DC 最小（外形图第 1 条写 Rating 12DC 10mA）；接触电阻 ≤200 mΩ（测定时按力为操作力基准值的 2 倍，微电流接触电阻计 1 kHz、20 mV、5–50 mA）；绝缘电阻 ≥100 MΩ（DC 100 V）；耐压 AC 100 V 1 分钟。**RP2040 电源轨**（最小 / 典型 / 最大）：IOVDD 1.62 / 1.8 或 3.3 / 3.63 V；DVDD 1.05 / 1.1 / 1.16 V；`VREG_VIN` 1.62 / 1.8 或 3.3 / 3.63 V；`USB_VDD` 3.135 / 3.3 / 3.63 V；`ADC_AVDD` 1.62 / 3.3 / 3.63 V；用 USB 时 `USB_VDD` 须为 3.3 V；片内稳压器产生 1.1 V 的 DVDD；数据手册写各电源 “may be powered up or down in any order”（§2.9.6 p.152）。**I/O 电平**：由 IOVDD 定，“All digital IOs share the same power supply and operate at the same signal level.”（§2.9.1 p.151）；USB_DP、USB_DM 属 `USB_VDD` 电源域，各要 27 Ω 串联电阻。**标称电流**：键盘固件运行时：未知（数据手册没有这一用例）。数据手册的用例（典型平均 / 最大平均，mA）：BOOTSEL 有 USB 活动时 DVDD 9.4 / 14.7、IOVDD 1.2 / 4.3、`USB_VDD` 1.4 / 2.0；BOOTSEL 空闲时 DVDD 9.0 / 14.3、IOVDD 1.2 / 4.3、`USB_VDD` 0.2 / 0.6。**待机电流**：DORMANT 时 DVDD 0.18 / 4.2；SLEEP 时 DVDD 0.39 / 4.5；这两行的 IOVDD 与 `USB_VDD`：未知（表中为空）。**由哪一路供电**：属 PCB 与电源域设计（不含；W16）；CM5 一侧 USB 下游电流由载板管理（R22） | `choc-d01-spec` §1.2、§2.1.1–§2.1.3 PDF p.2，PDF p.1 Specification 第 1–4 条；`rp2040-ds` §2.9 p.150，§2.9.1、§2.9.4 p.151，§2.9.6 p.152，§2.11.3 p.161，§5.5.2 表 620 p.614，§5.6 表 634 p.622，§5.7.2 表 637 p.623–624；`koine@7e2c453f:docs/architecture/hardware-platform.md:29–30` | **与开关最小额定的对照（计算）**：矩阵由 RP2040 的 GPIO 扫描，扫描电平即 IOVDD。IOVDD 取 1.8 V 时，扫描电平低于开关的额定最小电压 2 V DC（1.8 < 2）；取 3.3 V 时在额定之内（2 ≤ 3.3 ≤ 12）。这是事实与代价，IOVDD 取哪一档由以后的 PCB 与电源域设计定（W16），不在本任务；最小额定电流 10 µA 能否满足属键盘矩阵与扫描电路（不含）。只有部件数值，没有整机值；不同电源轨的电流不相加；flash 与晶振的电流不在本任务。所写的标称电流是 `kyto/0.1/E00/T02` 选型 ADR 的输入，本任务不约束该任务（R22） |

P32 不是候选的参数，不进比较表；本候选背光未装，P32 不涉及（R04、R16）。

### 分立 I²C：Kailh CPG135001D01 加 Texas Instruments TCA8418

开关的各项（P08，P11 与 P12 中开关的部分，P14 中开关的额定）与分立 USB 相同，下表只写扫描芯片与不同之处。TCA8418 的数据手册与 E00/T01 所用的副本逐字节相同（出处表），各值与 E00/T01 提案的核对相同。

| 编号 | 参数 | 标称（制造商或官方） | 出处 | 计算、参考或推理（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | 开关：同分立 USB。扫描芯片：Texas Instruments，TCA8418，封装 WQFN (RTW) 24 脚，本体 4.00 × 4.00 mm（NOM）；附录 PDF p.46 列 4 个可订货号：TCA8418RTWR、TCA8418RTWR.A、TCA8418RTWRG4、TCA8418RTWRG4.A；TI 网店页注明 .A 与不带后缀者相同，只能按不带后缀的料号订购（“Same as: TCA8418RTWR.A”“You can only order quantities of the part number listed above.”）；器件标记 PZ418；工作温度 −40 至 85 °C | `tca8418-ds` p.1 Device Information、§6.3 p.4、附录 PDF p.46 Packaging Information；`cp2-ti-rtwr:871–875` | — |
| P02 | 资料 | 扫描芯片：数据手册 SCPS215G，SEPTEMBER 2009 – REVISED JUNE 2018（Rev. G），53 页；修订记录写 Rev. B→C 加入 CAD Interrupt Errata 与 Overflow Errata 两节（§8.6.3、§8.6.4 在本版仍在），Rev. F→G 只加了 GPIO_DAT_STAT 的一句；附录 Packaging Information 印 10-Nov-2025；当日产品页列 datasheet (Rev. G)，日期 Jun 25, 2018。开关：同分立 USB | `tca8418-ds` p.1 页眉、p.2 Revision History、附录 PDF p.46；`tca8418-page:1323`、`:2063` | 当日从 TI 重新下载的数据手册与 E00/T01 的副本逐字节相同（出处表） |
| P03 | 类别与路径 | 分立开关方案；路径二甲：I²C 扫描芯片，不需要固件；接 RP1 的 I²C 加一根 RP1 GPIO 中断，或没有中断线时 I²C 轮询（ADR-0049 决策 5 之内）。受影响的判据：D1 的 P09–P14；D2 的 P15–P22；D3 的 P23–P28、P33、P34；D5 不引入微控制器（R30） | R01；`dec-53` :499；`tca8418-ds` p.1 Description；`koine@ddd65546:docs/decisions/0049-krepi-display-input-connections.md:61` | — |
| P04 | 键数与布局 | 不适用（键盘矩阵与 PCB 不在本任务，见不含） | R01、R04 | 研究推算：翻盖紧凑 QWERTY 60–72 键，约 16–18 根线（8 × 8 或 6 × 12）（`koine@7e2c453f:docs/research/kyto-target/k-keyboard.md:345`，研究推算）；与 P09 的对照见那一格 |
| P05 | 取消（停止）键 | 不适用（键盘矩阵与 PCB 不在本任务，见不含）。推荐默认若取本候选，基本层上的独立停止键由以后的布局设计按 ADR-0041 决策 39 落实（e00-t01 的 R06）；停止键与电源键是否落在合盖受压处由翻盖形态任务判断（R06）。停止键经扫描芯片（矩阵中的一个键，或一根 GPI）或独立线到达 krepi 的路径见 P20、P21 | R04、R06、R11；`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:235` | — |
| P06 | 导航与标准键 | 不适用（键盘矩阵与 PCB 不在本任务，见不含） | R04、R14 | — |
| P07 | Fn 层与数学键 | 不适用（键盘矩阵与 PCB 不在本任务，见不含）。芯片不解析 Fn，Fn 是一个键号，见 P20 | R04、R05 | — |
| P08 | 按键开关 | 同分立 USB 的 P08 | — | — |
| P09 | 扫描方式 | **上限**：8 行 × 10 列，至多 80 键（ROW0–7、COL0–9）；18 根脚也可全作 GPI，读 18 个不成矩阵的按键，两者之间 “Any combination in between is also acceptable”；矩阵事件码 1–80，GPI 事件码 97–114（行 R0–R7 为 97–104，列 C0–C9 为 105–114）；每根脚加入矩阵后作行还是作列是固定的（“this is not adjustable”）；未用的脚经上拉接 VCC（§9.2.1 的例子写 10 kΩ，§9 不属器件规格）。**扫描**：空闲时列被驱动为低、行为带上拉的输入，内部振荡器关闭；某行被拉低即触发中断、开振荡器、进入扫描，逐列驱动为低并读各行；功能框图中的内部振荡器标 32 kHz。**扫描芯片**：Texas Instruments TCA8418，SCPS215G Rev. G。**矩阵在控制器之外接入**：不适用（键盘矩阵与 PCB 不在本任务，见不含） | `tca8418-ds` p.1 Features；§8.1、§8.2 p.15；§8.3.1.1 与表 1 p.15；表 2、表 3、§8.3.1.2 p.16；§8.4.2.1、§8.4.2.2 p.20；§8.6.2.11 p.32；§9.1.1 p.37；§9.2.1 p.39；引脚表 p.3 | 计算（与研究推算对照，不作判断）：研究推算的 60–72 键不多于 80；所举的 8 × 8 在 8 行 × 10 列之内；6 × 12 的 12 超出 TCA8418 的 10 列上限；排法属以后的矩阵设计（不含）。地址固定（P17），两颗不能在同一条总线上（推理，由表 8 与 `rp1-periph` §3.5 p.48 推出） |
| P10 | 所需的固件 | 不需要固件（路径二甲）。数据手册没有描述可编程的程序存储或固件更新；器件的配置是寄存器（表 9），寄存器的默认值为 0（“The default value in all registers is 0.”，§8.6.2 p.25），上电后各脚为 GPIO 模式，要由主机经 I²C 写入矩阵的行列（`KP_GPIO1–3`）与中断配置（CFG）后才扫描矩阵；这一配置由 krepi 驱动写入，不是 kyto 固件。复位与恢复：RESET 脚低有效，脉宽 ≥120 µs；数据手册写出现毛刺或数据错乱时可经上电复位恢复默认。随附固件的行为：不适用（没有固件），芯片内建的逻辑见 P11、P20。Rust 支持：不适用（没有微控制器）。固件写入授权（ADR-0036 决策 4）：不涉及 | `tca8418-ds` §8.6.2 与表 9 p.25–27；§8.4.1 p.20；§8.6.2.11 p.32；§8.1 p.15；§9.2.2.2 p.41；引脚表 p.3；§6.7 p.6；§10 p.42 | — |
| P11 | 去抖与多键同按 | **去抖在键盘一侧（扫描芯片内）**；数据手册有几处数值，按 R24（e00-t01 的 R24）都写，见下表“去抖与检测时延的原文”；每根作输入的脚可单独关闭去抖（`DEBOUNCE_DIS1–3`，默认开）。**每键二极管**：不适用（键盘矩阵与 PCB 不在本任务，见不含）。**无鬼键的条件**：数据手册写能正确支持多键同按；三键组合须接在合适的键位以免鬼键，最好让同按的三键位于不同的行与列；例：同按键 1、2、11 会误报键 12（§9 整章注明不属 TI 的器件规格）。**FIFO 与溢出**：10 字节 FIFO，存 10 个按下或释放事件。`OVR_FLOW_M` 为 0（默认）时溢出的数据丢失；为 1 时新事件挤出最早的事件。溢出时置 `INT_STAT` 的 `OVR_FLOW_INT`，CFG 的 `OVR_FLOW_IEN` 置位时拉低 INT（§8.3.1.4）；勘误：要产生溢出中断须 CFG 的位 3 与位 5 都置位，只置位 3 不产生（§8.6.4） | `tca8418-ds` §8.6.2.15 p.33；§9.1.1 p.37–38；p.1 Features；§8.3.1.3 p.16；§8.3.1.4 与表 6 p.17；§8.6.2.1 p.28；§8.6.2.4 p.30；§8.6.4 p.36 | 对照（不判断）：开关的 ON、OFF 抖动各 ≤5 ms，寿命试验后 ≤10 ms（`choc-d01-spec` §2.1.4 PDF p.2、§2.3.5 PDF p.5）。芯片的去抖能否覆盖开关的抖动：资料没有写，未知；krepi 驱动是否还要二次去抖：未知（研究记为未知，`koine@7e2c453f:docs/research/kyto-target/k-keyboard.md:346`） |
| P12 | 背光与层锁定指示灯 | 背光未装；开关一级同分立 USB（LED 孔与 LED 位）。能否装、所需的走线、驱动位置与灯的功耗：不适用（键盘矩阵与 PCB 不在本任务，见不含）。**主机控制灯的路径（R07）**：① TCA8418 未加入矩阵的脚可设为 GPIO 输出（`GPIO_DIR1–3`、`GPIO_DAT_OUT1–3`），由 krepi 驱动经 I²C 写；每脚推荐 IOL ≤25 mA、IOH ≤10 mA，绝对最大 P port 的 IOL、IOH 各 50 mA；这些脚与矩阵共用 18 根；设为输出的脚不产生中断。② RP1 GPIO 直接驱动：CM5 的 28 个 GPIO 合计负载不超过 50 mA。“灯经 I²C 扩展驱动”是研究的判断（`koine@7e2c453f:docs/research/kyto-target/k-keyboard.md:560`）。灯由主机按 kosmo 的层状态点亮；本路径没有固件，没有“固件按自己的状态点灯”的情形；不为 Fn 单列锁定灯（R07；ADR-0051 决策 40 第 3、6 点）。灯的标称电流：不适用（灯未选） | `tca8418-ds` §8.6.2.9 p.31、§8.6.2.13 p.32；§6.3 p.4；§6.1 p.4；§8.3.5 p.20；`cm5-ds` §2.9 p.11；`koine@ddd65546:docs/decisions/0051-kosmo-display-stack.md:707`、`:710` | 计算：灯每占一根 TCA8418 的脚，矩阵与 GPI 可用的脚少一根（18 − n） |
| P29 | 主机能否关断背光 | 不适用（背光未装） | R04、R16 | — |
| P30 | 关断的方式与出处 | 不适用（背光未装） | R04、R16 | — |
| P31 | 关断后的静态功耗 | 不适用（背光未装） | R04、R16 | — |
| P13 | 指点设备 | 不适用（分立方案不带指点设备；本路径不经 USB） | R10 | — |
| P14 | 供电与功耗 | **开关**：同分立 USB（额定 2 V DC、10 µA DC 最小）。**TCA8418 电源轨**：只有一路 VCC，1.65–3.6 V。**I/O 电平**（SCL、SDA、ROW0–7、COL0–9、RESET）：VIH 0.7 × VCC 至 3.6 V，VIL −0.5 V 至 0.3 × VCC；SDA、SCL、INT 经上拉接 VCC；ROW、COL 内部上拉 105 kΩ（TYP 列）。**标称电流**（§6.5，VCC 1.65–3.6 V，数值按版面在 MAX 列）：fSCL 为 0 kHz、振荡器关 10 µA，振荡器开 18 µA；按下 1 键时，400 kHz 为 50 µA（1.65 V）、90 µA（3.6 V），1 MHz 为 65 µA（1.65 V）、153 µA（3.6 V）。**待机电流**，两值：首页 “Low Standby (Idle) Current Consumption: 3 μA”；§6.5 振荡器关、fSCL 为 0 kHz 一行 10 µA；3 µA 的条件：未知。空闲扫描模式下内部振荡器关闭。**由哪一路供电**：由载板供 VCC；VCC 与上拉接哪一路属电源域设计（W16），不在本任务；CM5 断电或关机时任何引脚不得加外部电压（R22） | `tca8418-ds` p.1；§6.3 p.4；引脚表 p.3；§6.5 p.5；§8.4.2.1 p.20；§8.5.1 p.21；`cm5-ds` §4.2.1 p.23；`koine@7e2c453f:docs/architecture/hardware-platform.md:29` | **与开关最小额定的对照（计算）**：矩阵由 TCA8418 扫描，行经内部上拉接 VCC（§8.4.2.1、§6.5）。VCC 若取 CM5 `GPIO_VREF` 的 1.8 V 档，矩阵扫描的电平低于开关的额定最小电压 2 V DC（1.8 < 2）；取外部 2.5 V 或 3.3 V 档时在额定之内（2 ≤ 2.5、3.3 ≤ 12）。这是事实与代价，VCC 取哪一档由载板与电源域设计定（W16），不在本任务；最小额定电流 10 µA 能否满足属键盘矩阵与扫描电路（不含）。计算（输入为 §6.5 的值）：3.6 × 153 约为 551 µW（按 1 键，1 MHz，3.6 V）；3.6 × 10 = 36 µW（振荡器关）；不含外部上拉。所写的标称电流是 `kyto/0.1/E00/T02` 选型 ADR 的输入（R22） |

P32 不是候选的参数，不进比较表；本候选背光未装，P32 不涉及（R04、R16）。

**去抖与检测时延的原文（P11，e00-t01 的 R24）。** 按 R24 不择一：

| 位置 | 原文要点 | 所指（按正文） |
| --- | --- | --- |
| `tca8418-ds` p.1 Features | “Integrated Debounce Time of 50 μs” | 首页特性，未写对象 |
| §6.7 注 (1) p.6（挂在复位时序的 120 µs 上） | GPIO 去抖电路是两级寄存器，由同一时钟驱动，“presumably free-running, with a nominal period of 50 μs”；输入与时钟异步，“the total debounce time may be as long as 100 μs”；为慢时钟再留裕量到 120 µs | GPIO 输入的去抖时钟的标称周期 50 µs，总时间可达约 100 µs |
| §6.8 p.7 | tIV（ROW、COL 到 INT）：键事件、解锁或溢出 20–60 µs；GPI 中断且去抖开 40–120 µs；去抖关 10–30 µs | 输入变化到 INT 有效的时间 |
| §6.9 p.7 | Key press to detection delay 25 µs；Key release to detection delay 25 µs；Debounce 60 ms（各值按版面在 MAX 列） | 键盘矩阵的开关特性 |
| §8.6.2.15 p.33 | 输入的去抖时间 “This time is 50 μs”；“The debounce time for the keypad is for the columns only. The minimum time is 25 ms.”；“All columns are scanned once every 25 ms to detect any key presses. Two full scans are required to see if any keys were pressed.”；检出在 25 ms 或 40 ms | 输入（GPI 与行）的去抖 50 µs；矩阵的去抖只对列，最短 25 ms |

矩阵的去抖，§6.9 写 60 ms、§8.6.2.15 写最短 25 ms；按下与释放的检出时延，§6.9 写 25 µs、§8.6.2.15 写 25 ms 或 40 ms（单位不同）。

### 模组：MNT Research MNT Pocket Reform Keyboard PCB 2.0

**键位表（P04–P07 的依据）。** 手册的键位图只标出 HYPER、SUPER、两个 Space 与 AGR（`prk-input-img`）。制造商的印字图 `prk-letter` 全为路径、没有文字元素，渲染后读出 12 × 5 格的键帽印字，每键只印一组（读图）。下表的“位置”取手册的键位图与 `prk-letter`（12 × 5 格），“手册所写”一列只取手册，“键帽印字”一列取 `prk-letter`；随附固件的键名标“参考（源码）”（`prk-fw` matrix.h:13–96 的键表 MATRIX_DEFAULT_ROW_1–5；键表与 PCB 的行列对应见 P09）。

| 行 | 手册所写（制造商） | 键帽印字（制造商，`prk-letter`，读图，自左而右） | 随附固件基本层的键（参考（源码），自左而右） | 键数 |
| --- | --- | --- | --- | --- |
| 1 | — | ESC、1–0、← | ESC、1、2、3、4、5、6、7、8、9、0、BACKSPACE（matrix.h:14–26） | 12 |
| 2 | — | TAB、Q–P、`; :` | TAB、Q、W、E、R、T、Y、U、I、O、P、;（matrix.h:29–41） | 12 |
| 3 | 原 Caps Lock 处为 CTRL（`prk-input:45`） | CTL、A–L、`' "`、↵ | LEFTCTRL、A、S、D、F、G、H、J、K、L、'、ENTER（matrix.h:44–56） | 12 |
| 4 | 右端为 AGR（Alt Gr）（`prk-input-img`；`prk-input:46`） | ⇧、Z–M、`, <`、`. >`、▲、AGR | LEFTSHIFT、Z、X、C、V、B、N、M、,、.、UP、RIGHTALT（matrix.h:59–71） | 12 |
| 5 | 左起第 1 格 HYPER、第 2 格 SUPER，第 6、7 格为 Space（`prk-input-img`；`prk-input:48`） | 图形符号（HYPER 位）、MNT 标志（SUPER 位）、ALT、`\ \|`、`= +`、第 6、7 格无印字、`- _`、`/ ?`、◀、▼、▶ | COMPOSE（即 HYPER，main.c:446）、LEFTMETA、LEFTALT、\\、=、SPACE、SPACE、-、/、LEFT、DOWN、RIGHT（matrix.h:74–86） | 12 |
| 合计 | “keyboard with 60 keys”（`prk-input:44`） | 60 格 | 60 | 60 |
| 第 6 行 | 轨迹球的四个按钮：middle、left click、scroll、right click（`prk-input:151`） | 不在印字图中 | 固件把第 6 行的第 4、5、8、9 列用作 middle、left、scroll、right（main.c:505–511 的 `tb_btn_*_idx`） | 4 |

| 编号 | 参数 | 标称（制造商或官方） | 出处 | 参考（源码）、计算或推理（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | MNT Research GmbH；MNT Pocket Reform Keyboard PCB 2.0（SKU `PKBD-PCBA-V2`），作为 MNT Pocket Reform 的升级件出售（“As an upgrade for your MNT Pocket Reform: overhauled 2.0 PCB design with improved reliability”）。变体：开关有“不带”、Kailh Choc Red Pro（linear）、Brown（tactile）、White（clicky）四种；键帽有“不带”与 Pocket QWERTY 两种；开关为焊接，不是热插拔（“non-hot swappable”）。设计文件 reform/pocket-reform@`5f922f6` 中键盘目录最近的提交说明为 “PREF keyboard: V1.5-R1” 与 “kbd1.5: add note in schematic”，固件注释 “since PCBA V1.5”；商店页名 2.0 与仓库中的 V1.5 两名并存，没有资料写明所指为同一版，不推断 | `prk-shop:123`、`:125`、`:128`、`:133–143`、`:163`、`:311–317`；`prk-api-commits`；`prk-fw` leds.c:44 | 计算：商店页所列 2.0 的特征（LED 电源切断、4 针 JST-SH 的 SWD 座，`prk-shop:167`、`:169`）在 `5f922f6` 的设计文件中都有（负载开关 U12；SWD 座 J61，`prk-pcb:26896`、`:28848`） |
| P02 | 资料 | 商店页与手册无版本字段（手册为 MNT Pocket Reform Operator Handbook 2nd Edition 的在线版）；设计文件以 reform/pocket-reform@`5f922f6` 固定，原理图与 PCB 文件没有标题栏版本字段；手册附的 PDF 原理图生成于 2024-05-29，早于 V1.5 的提交，只作对照，不取值；许可：原理图与 PCB 为 CERN-OHL-S v2，固件为 GPL-3.0-or-later；负载开关 AP22815 为 DS41022 Rev. 7-2；电平转换 SN74LV1T34 为 SCLS743E；开关 CPG135001D02（图纸版次 A0）、CPG135001D03（图纸版次 B）；**背光 LED SK6805-EC15 的规格书未取得**（出处表的“未取得”一段）。链接、查询时间与 SHA-256 见出处表 | `prk-readme:9–13`；`prk-lic:1`；`prk-api-commits`；`prk-sch-pdf-2024`（元数据）；`ap22815` 页脚；`lv1t34` p.1；`choc-d02-spec`、`choc-d03-spec` PDF p.1 标题栏；`opsco-dl:313–333` | — |
| P03 | 类别与扫描路径 | 现成模组（焊好开关的键盘 PCB；盒内 “1x MNT Pocket Reform Keyboard (populated)”）。路径一：RP2040 扫描矩阵，经 USB HID 交给主机（“reports key presses via USB HID”），USB 经 J2 引出（丝印 USB）。MNT 整机另经 J3（丝印 SYS）以 UART 接系统控制器，UART 不在 ADR-0049 决策 5 之内，kyto 不用它的信号，只取 +3.3 V 与地（P14）。模组的 I²C（RP2040 的 GPIO0、GPIO1）只接 J1（轨迹球传感器座）与 J4（AUX，原理图注 “To SSD1306”），RP2040 是主机，没有通往主机的中断线；制造商没有写模组作 I²C 从机的用法，本提案不把它列为路径二乙。受影响的判据：D1 的 P09–P14，D2 的 P15–P22，D3 的 P26、P27、P33、P34；D5 引入微控制器（R30） | `prk-shop:186`；`prk-hw:57`、`:216`、`:217`；`prk-pcb:1168`（J2）、`:834`（J3）、`:327`（J4）、`:73344`（J1）；`prk-sch-mcu:3668` | 参考（源码）：随附固件以 400 kHz 作 I²C 主机写传感器（main.c:120–131）；UART 以 57600 bps 接系统控制器（`prk-hw:157`，制造商） |
| P04 | 键数与布局 | 60 键正交（“ortholinear … keyboard with 60 keys”），12 × 5 格；修饰键：HYPER 在左下角，SUPER 在其右，CTRL 在原 Caps Lock 处（第 3 行最左），AGR（Alt Gr）在第 4 行最右；⇧ 在第 4 行第 1 格，ALT 在第 5 行第 3 格（`prk-letter`，读图）；两个 Space 键在第 5 行第 6、7 格；另 4 个轨迹球按钮（第 6 行）；其余键的印字见键位表 | `prk-input:44`、`:45`、`:46`、`:48`、`:151`；`prk-input-img`；`prk-letter` | 计算：12 × 5 = 60；PCB 上键开关 64 个 = 60 + 4（`prk-pcb` 开关 SW1–SW64；SW65、SW66 是 PROG 与 RESET 按钮）；商店页写 64 个开关与 64 个键帽（`prk-shop:190–193`）。参考（源码）：基本层第 4 行没有右 Shift，HYPER 层把 AGR 位换为 RIGHTSHIFT（matrix.h:71、:151） |
| P05 | 取消（停止）键 | 键表中没有印“停止”“取消”或 Stop 的键（手册的键位图与说明都没有）；所有键都在矩阵中，停止键能否设为基本层上的独立物理键由 kyto 固件的键表定（推理，由键表在固件中推出）。**不能**单独接线于矩阵与控制器之外：64 个开关都经二极管接行列网，五个连接器（J1–J4、J61）都不引出行列，板上没有测试点。**没有电源键**；手册写 “HYPER+ENTER (hold)” 为 “Turn on Pocket Reform”，是组合键，经 UART 交给 MNT 的系统控制器。停止键与电源键的位置是否落在合盖受压处由翻盖形态任务按合盖间隙判断（R06） | `prk-input:44–58`；`prk-input-img`；`prk-pcb`（开关与二极管的网；J1–J4、J61 的焊盘） | 计算：行列网 ROW1–ROW6、COL1–COL12 的焊盘只在开关、二极管与 U2（RP2040）上（`prk-pcb` 各焊盘的网） |
| P06 | 导航与标准键 | K01 五类：四向导航，有（手册写 “using the ↑ and ↓ keys”，并列 HYPER+←、→、↑、↓）；确认，键表中无同名或同标注的键；返回或退出，键表中无；菜单或工具箱入口，键表中无；在区域之间切换的键，键表中无。取 0x07 标准码的键：Shift 有（手册 HYPER 层表写 SHIFT；键帽印 ⇧）、Ctrl 有、Alt 有（左 ALT，另有 AGR）、Esc 有、Tab 有（第 2 行第 1 格）、Backspace 有（第 1 行第 12 格，印 ←）、Enter 有、Delete：键表中无、空格有（2 个）、方向键有。缺的写作代价 | `prk-input:45`、`:46`、`:56–126`、`:144`；`prk-input-img`；`prk-letter`（读图） | R14：不把 ENTER、ESC 推断为“确认”“返回”。参考（源码）：基本层有 TAB、BACKSPACE、LEFTALT，DELETE 只在 HYPER 层（matrix.h:26、:30、:77、:112） |
| P07 | Fn 层与数学键 | Fn 键：HYPER，左下角（“HYPER provides an additional layer of key combinations”）。HYPER 层（手册所列）：F1–F10 在数字键上，F11、F12 在 Q、W 上，Home、End、Page Up、Page Down 在方向键上，[ ] 在 O、P 上，{ } 在 HYPER+SHIFT+O、P 上，\` 与 ~ 在 ESC 上；**没有数学键**；数学键在 Fn 层的位置与印字：键表中无（由以后的键位表定，K01 的翻盖部分不在本任务）。键帽只印一层，HYPER 层没有印字；键帽上没有 Fn 层数学键的印字（基本层的 `= +`、`- _`、`/ ?` 是标准键，见键位表）（`prk-letter`，读图） | `prk-input:48`、`:56–126`；`prk-letter` | 参考（源码）：随附固件**在内部解析 HYPER**：按下 HYPER 时把当前键表换为 `matrix_fn`，HYPER 本身不进报告，只送层后的键码（main.c:446–448、:478–481；matrix.h:98–165）。与 ADR-0051 决策 40、41 的“Fn 作有自己物理码的键上报、层在 kosmo 服务器”不同，写作代价；换 kyto 固件后改为按物理码上报（R05） |
| P08 | 按键开关 | **类型**：Kailh PG1350（Choc）矮轴，通孔焊接；设计文件的 64 个开关都写 Manufacturer “Kailh”、Manufacturer_No “CPG135001D02”；商店可选 Red Pro、Brown、White 或不带。**按 Kailh 资料**：CPG135001D02 为茶轴段落（产品页 “Tactile Mechanical Keyboard Switches”），CPG135001D03 为白轴有声；两者的操作力 50 ± 10 gf、触感力 60 ± 10 gf，全行程 3.0 +0/−0.5 mm，导通行程 1.5 ± 0.5 mm；寿命 70,000,000 次，判定条件同分立 USB 的开关（DC 12 V 10 mA 阻性负载、按力为操作力规格值的上限、试后接触电阻 ≤1 Ω、抖动 ≤10 ms、操作力变化 ±30 % 以内；动作速度英文 1 次/秒、中文 2–3 次/秒；抖动一格 D02 中文写“10 秒以下”、D03 写“10 毫秒以下”）。**Red Pro**：键程、操作力与寿命未知（没有找到 Kailh 的资料）。商店页的颜色名与料号的对应：MNT 没写料号，取 Kailh 页面的名称（Brown Tactile 即 D02，White Clicky 即 D03），Red Pro 无对应。**现成件**：开关是 Kailh 的目录件，键帽由 FKcaps 生产（MNT 的选件），kyto 不须开模（R23） | `prk-sch-top:3649`、`:3658`；`prk-shop:133–143`、`:151`；`choc-d02-spec` §2.2.1 PDF p.3、§2.3.5 PDF p.5、PDF p.1 Specification；`choc-d03-spec` 同节；`choc-d02-ks`；`choc-d03-ks` | 计算：设计文件中 Manufacturer_No “CPG135001D02” 共 64 处（`prk-sch-top`） |
| P09 | 扫描方式 | 矩阵 6 行（ROW1–ROW6）× 12 列（COL1–COL12），没有直接线；第 1–5 行各 12 键，第 6 行只在第 4、5、8、9 列有开关（轨迹球按钮，原理图注 “Trackball Buttons”）。控制器 Raspberry Pi RP2040（U2，QFN-56），数据手册见 `rp2040-ds`。行列接到 RP2040 的焊盘：COL1、COL2 焊盘 8、9，COL3–COL10 焊盘 11–18，COL11、COL12 焊盘 27、28；ROW6 焊盘 29，ROW1 焊盘 30，ROW2 焊盘 31，ROW5 焊盘 32，ROW4 焊盘 34，ROW3 焊盘 35。手册：“The controller scans the row/column matrix of keyswitches”。矩阵能否在控制器之外接入：**不能**（行列只在开关、二极管与 RP2040 之间；连接器与测试点都不引出） | `prk-sch-mcu:13437`、`:13445`；`prk-pcb:38720`（U2 焊盘的网）；`prk-hw:216`；`prk-sch-top:278`、`:289` | 参考（源码）：行脚 GPIO19、20、23、22、21、18（ROW1–ROW6），列脚 GPIO6–17（pins.h:10–31）；列为输出、行为带下拉的输入（main.c:105–118）。计算：矩阵 6 × 12 = 72 个位置，用 64 个 |
| P10 | 所需的固件 | 微控制器：RP2040（见 P09）；外接 QSPI flash U3 Winbond W25Q32JVSS，晶振 Y1 Abracon ABM8-272-T3 12 MHz。编程与恢复接口：① 按钮 SW65（丝印 PROG）经电阻 R5 1 kΩ 把 QSPI_CS 拉低，RP2040 的引导程序在上电时 QSPI 片选被拉低即跳过 flash 引导、进入 USB 引导（UF2 大容量存储与 PICOBOOT）；② 按钮 SW66（丝印 RESET）接 RUN（焊盘 26，电阻 R6 10 kΩ 上拉到 +3.3 V）；③ SWD 座 J61（JST-SH 4 针：+3.3 V、SWC、地、SWD）。商店页列 “Fixed flash programming switch”“New SWD debug header (4-pin JST-SH)”。随附固件：开源（“open Source firmware”），基于 TinyUSB；按决策 7 须由 kyto 固件替换 | `prk-sch-mcu:9714`（U3）、`:13844`、`:13898`（Y1）、`:12949`（SW65）、`:9001`（SW66）、`:10357`（J61）；`prk-pcb:30639`（U3）、`:23441`（Y1）、`:33890`（SW65）、`:31775`（SW66）、`:39860`（R5）、`:27451`（R6）、`:28848`（J61）、`:38720`（U2）；`rp2040-ds` §2.8.1 p.130；`prk-shop:168–171`；`prk-hw:216` | 参考（源码）：固件构建为 `pocket-hid.uf2`，经 picotool 写入；整机内可按 HYPER+ENTER 再按 x 进入更新模式（HACKING.md:71–96）；随附行为见 P20。推理（R03）：embassy-rp 0.10.0、rp2040-hal 0.12.0（`crate-embassy-rp`、`crate-rp2040-hal`） |
| P11 | 去抖与多键同按 | 去抖：由 kyto 固件定（固件的编写见不含）；开关一侧：茶轴、白轴的抖动 ON、OFF 各 ≤5 ms，寿命试验后 ≤10 ms（Red Pro 未知）。每键二极管：**有**，64 个（D1–D60、D121–D124），值字段 MMDL914T1G，制造商字段 Jiangsu Changjing、料号字段 1N4148WS（两值并存）；手册：“Each switch has a diode to prevent ghosting, so you can press multiple keys at once”。无鬼键的条件：制造商只写上句。报告的容量与溢出：由 kyto 固件定；启动协议下为 6 个非修饰键，超过时各数组字段报 ErrorRollOver | `prk-sch-top:3795`、`:3804`、`:3839`、`:3848`；`prk-hw:216`；`choc-d02-spec`、`choc-d03-spec` §2.1.4 PDF p.2、§2.3.5 PDF p.5；`usb-hid-1.11` 附录 C p.62、F.3 p.74 | 参考（源码）：扫描定时 5 ms（main.c:158–160）；每键 8 位移位寄存器，全 0 判释放、0x01 判按下（main.c:413–421）；报告至多 6 个键码（main.c:40、:466–467） |
| P12 | 背光与层锁定指示灯 | 背光：**已装**。64 个 OPSCO SK6805-EC15（可寻址 RGB LED，规格书未取得），另有 64 个 0.1 µF 电容（计算：`prk-sch-bl` 中料号 CC0603JPX7R9BB104 的电容数）。数据：RP2040 的 LED_DATA（焊盘 36）经电平转换 U1（TI SN74LV1T34DCK）接第一个 LED（D61）的 DIN，其余串接。电源：LED_POWER 由负载开关 U12（Diodes AP22815AWT-7）从 +5V 切出，EN 接 LED_PWR_EN（RP2040 焊盘 37）并经电阻 R61 10 kΩ 接地，FLG 经电阻 R68 10 kΩ 上拉到 +5V；U1 的 VCC 也接 LED_POWER。AP22815：输入 3.0–5.5 V，导通电阻 40 mΩ 典型（VIN 5 V，1 A），使能时静态电流 300 µA 典型。驱动位置：模组上（U12、U1 与各 LED）。**标称功耗：未知**（LED 规格书未取得，MNT 没写）。层锁定指示灯：**没有单独的指示灯位**，不能先只装层锁定灯，写作代价（R16）。主机控制灯的路径：经 HID 输出报告写 kyto 固件，由固件驱动 LED_DATA 与 LED_PWR_EN；固件不按自己的状态点灯（R07）；不为 Fn 单列锁定灯（ADR-0051 决策 40 第 3、6 点） | `prk-sch-bl:21460`（U1）、`:8926`（LED，Manufacturer OPSCO）；`prk-sch-mcu:10841`、`:10849`、`:10893`（U12）；`prk-pcb:26896`（U12 焊盘：1 LED_POWER、2 地、3 FLG、4 LED_PWR_EN、5 +5V）、`:41070`（U1）、`:40828`（R61）、`:40102`（R68）、`:38720`（U2 焊盘 36、37）；`ap22815` p.1、p.4、p.5；`koine@ddd65546:docs/decisions/0051-kosmo-display-stack.md:707`、`:710` | 计算：PCB 上 SK6805-EC15 封装 64 个，LED_POWER 网 132 个焊盘。参考（源码）：LED 数据由 PIO 产生；颜色为 0 时固件拉低 LED_PWR_EN（leds.c:44–49）；主机经 HID 命令 “LRGB”“LBRT”“LSAT”“LHUE”“XRGB” 设背光（main.c:657–661）。推理：以背光 LED 作指示时要开 LED 电源（由电源经 U12 推出） |
| P29 | 主机能否关断背光 | **能**。制造商：“Can save energy by gating the LED power completely when Pocket Reform is off/in standby”；负载开关的器件制造商：AP22815AWT 为高电平使能（订货信息 “A : Active High”），EN 低于 0.4 V 即为低电平，关断时有 ISHDN 与放电电阻的规格 | `prk-shop:167`；`ap22815` p.3（EN 脚说明）、p.4（VIL）、p.5、p.13、p.14 | 推理（由原理图 GPIO25→U12 EN 推出，P30）：换成 kyto 固件后，主机经 USB 命令 kyto 固件把 GPIO25 置低即关断（ADR-0046 决策 1）。参考（源码）：随附固件的关断见 P30 |
| P30 | 关断的方式与出处 | **经模组的微控制器**：原理图上的驱动脚为 RP2040 GPIO25（焊盘 37，网 LED_PWR_EN）→ U12 的 EN（4 脚）；EN 置低时 U12 断开 +5V 到 LED_POWER，并经内部放电电阻（100 Ω 典型）放掉输出电容；关断延迟 0.02 ms 典型、下降 0.2 ms 典型（CL 10 µF，RLOAD 10 Ω）。**能否由载板硬件直接关断（DB83）**：EN 不接任何连接器，载板不能直接驱动 EN；+5V 网只接 J2 的 1 脚、电容 C82、U12 的 IN 与电阻 R68，所以载板切断 J2 的 +5V 即切断背光，RP2040 由 +3.3 V 另供，键盘照常工作（计算；MNT 没写这一用法）。**上电时的默认状态**：关（EN 经 R61 10 kΩ 接地，AP22815AWT 为高电平使能，在固件把 GPIO25 置高之前不使能，计算）；器件制造商写 “It is advisable to hold the EN signal low when applying or …”（p.13） | `prk-pcb:26896`、`:38720`、`:40828`、`:40102`、`:1168`；`ap22815` p.5（tD(OFF)、tF、RDIS）、p.13（EN 与放电功能）、p.14 | 推理（同 P29）：换成 kyto 固件后，主机经 USB HID 输出报告命令 kyto 固件把 GPIO25 置低（命令格式由 kyto 固件定，K16 与固件不在本任务）。参考（源码）：随附固件在颜色为 0 时拉低 GPIO25（leds.c:44–49）；按系统控制器报告的电源状态决定开或关（main.c:162–176）；主机命令 “LRGB” 等（main.c:657–661） |
| P31 | 关断后背光电路的静态功耗 | U12 关断时的输入电流：ISHDN 0.1 µA 典型、10 µA 最大（Disabled，OUT 开路，含放电电流；VIN 5.0 V，TA 25 °C）；ILEAK 0.1 µA 典型、1 µA 最大（Disabled，OUT 接地）；EN 输入漏电 1 µA 典型、2 µA 最大（VIN 5 V，VEN 0 V 与 5.5 V）。LED 与 U1 在关断后不供电。**其余支路未知**：RP2040 的 LED_DATA 接未供电的 U1 输入时的电流（本提案没有引 `lv1t34` 的这一规格）；FLG 上拉 R68 在无故障时的电流 | `ap22815` p.5 | 计算：只有 U12 一项有数值，合计不能算出；按 ISHDN 与 VIN 5 V：0.1 µA × 5 V = 0.5 µW 典型、10 µA × 5 V = 50 µW 最大（只计 U12） |
| P13 | 指点设备 | 模组没有自带指点设备：盒内只有键盘（“1x MNT Pocket Reform Keyboard (populated)”），轨迹球模组另售。板上有轨迹球的 4 个按钮（第 6 行，Choc 开关）与传感器座 J1（Hirose FH12-6S-0.5SH，6 针：地、MT、SDA、SCL、空、+3.3 V，原理图注 “Sensor Connector”）；轨迹球固定孔 H7–H10（不接网） | `prk-shop:180`、`:186`；`prk-sch-mcu:10152`、`:10207`、`:3636`；`prk-pcb:73344`、`:41509` | 参考（源码）：随附固件在同一 HID 接口内另送鼠标报告（usb_descriptors.c:145–150）；DB65 的指点接口预留不在本任务（R10） |
| P14 | 供电与功耗 | 电源轨：**+3V3**（RP2040 的 IOVDD 与 VREG_VIN、flash、I²C 上拉，并经 J1、J4 供外设）只由连接器输入，即 J3 的 1 脚或 J61 的 1 脚；模组上没有稳压器；RP2040 的 1.1 V 由片内稳压器产生（焊盘 45 接 +1V1）。手册：键盘模块 “is always supplied with 3.3V standby power”。**+5V** 由 J2 的 1 脚输入，只供背光的负载开关（P30）。I/O 电平：3.3 V。开关：茶轴、白轴的额定同分立 USB（2 V DC、10 µA DC 最小）。模组的标称电流与待机电流：**未知**（制造商没写）；AP22815 使能时静态电流 300 µA 典型，关断时见 P31 | `prk-hw:57`；`prk-pcb:834`（J3：1 +3V3、2 UART_RX、3 UART_TX、4 地）、`:28848`（J61）、`:38720`（U2 焊盘 1、10、22、33、42–44、48、49 接 +3V3，23、45、50 接 +1V1）、`:1168`（J2）；`choc-d02-spec`、`choc-d03-spec` §1.2 PDF p.2；`ap22815` p.5 | 计算：PCB 上 IC 只有 U1、U2、U3、U12 四颗，没有稳压器（`prk-pcb` 的位号）；只接 J2 时 +3V3 没有来源。与开关最小额定的对照：矩阵由 RP2040 扫描，IOVDD 接 +3V3，3.3 V 在 2 V DC 的最小额定之内（计算）。断电或关机时任何引脚不得有外部电压（`koine@7e2c453f:docs/architecture/hardware-platform.md:29`）；模组 +3V3 与 CM5 电源状态的关系属载板与电源域设计（不含；W16）。所写的标称电流是 `kyto/0.1/E00/T02` 选型 ADR 的输入（R22） |

P32 不是候选的参数，不进比较表；本候选背光已装，ADR-0046 决策 3 第 4 项的代价写在[已装背光的模组的代价](#已装背光的模组的代价adr-0046p32)（R04、R16）。

### 两值并存与资料中的不一致

按 R04 两值都写，下表汇总，位置以各格为准。

| 候选 | 参数 | 值一 | 值二 | 同一文档 |
| --- | --- | --- | --- | --- |
| 两个分立方案 | 开关寿命（P08） | 70,000,000 次（`choc-d01-spec` §2.3.5 PDF p.5，外形图第 8 条）；`kailhswitch.com` 产品页 “Mechanical life: 70million cycles”（`choc-d01-ks:228`） | `kailh.com` 英文产品页 50,000,000 Cycles（`choc-d01-en:259`），同页概览表与中文列表页同（`choc-d01-en:511`；`choc-zh-list:471`） | 否；标称取规格书（带判定条件的只有规格书） |
| 两个分立方案 | 开关操作力（P08） | 50 ± 10 gf（规格书 §2.2.1、外形图第 5 条）；中文列表页、英文概览表与 `kailhswitch.com` 产品页同（`choc-zh-list:468`；`choc-d01-en:508`；`choc-d01-ks:228`） | `kailh.com` 英文产品页 Actuation force 45 ± 10 gf，另写 Tactile force 50 ± 10 gf（`choc-d01-en:239–241`、`:233–235`）；规格书没有触感力一行 | 否；标称取规格书 |
| 两个分立方案 | 开关全行程（P08、P33） | 3.0 +0/−0.5 mm（规格书 §2.2.1、外形图第 7 条；`choc-d01-en:253`） | 3.0 ± 0.5 mm（`choc-zh-list:470`；`choc-d01-en:510`）；`kailhswitch.com` 产品页写作 “Actuation Travel: 3.0+/-0.5mm”，另写 “Pre-travel:1.5+/-0.5mm”（`choc-d01-ks:228`） | 否；标称取规格书；“Actuation Travel” 按数值读作全行程，不作导通行程 |
| 两个分立方案 | 耐久试验的动作速度（P08） | 英文 “Operation speed : 1 times / s”（`choc-d01-spec` §2.3.5 PDF p.5） | 同格中文“动作速度：2-3 次/ 秒” | 是；两值都写在 P08 |
| 两个分立方案 | 耐久试验后的抖动（P08） | 英文 “Bouncing: 10 ms max”（`choc-d01-spec` §2.3.5 PDF p.5） | 同格中文“触点抖动: 10 秒以下”；D02 同，D03 写“10 毫秒以下”（`choc-d02-spec`、`choc-d03-spec` §2.3.5 PDF p.5） | 是；照录英文的 10 ms，中文的“秒”记在此处，不改原文 |
| 两个分立方案 | 手焊条件（P26） | 规格书 §4.1 注 2 英文：280 °C max、3 s max（`choc-d01-spec` PDF p.6） | 同注中文：350 ± 10 °C 以下、3 秒以内；`kailh.com` 英文产品页：350 °C ± 10 °C、3 s ± 0.5 s、烙铁 20 W 以下（`choc-d01-en:382`、`:390`、`:398`） | 是（注 2 的英文与中文） |
| 两个分立方案 | 浸焊预热（P26） | 规格书 §4.1：110 °C 以下、60 s 以内（`choc-d01-spec` PDF p.6） | `kailh.com` 英文产品页：100 ± 5 °C（`choc-d01-en:348`） | 否 |
| 两个分立方案 | 使用温度 | 规格书 §1.3：−20 至 +80 °C（`choc-d01-spec` PDF p.2） | `kailh.com` 英文产品页：−20 至 +70 °C（`choc-d01-en:265`） | 否；只记录，工作温度不进比较表（R04） |
| 两个分立方案 | 渠道页的键程公差（P08） | 制造商：导通 1.5 ± 0.5 mm，全行程 3.0 +0/−0.5 mm | Adafruit 5113：Pretravel 1.5 mm (+/− 0.3 mm)，Total travel 3.0 mm (+/− 0.3 mm)（`cp2-ada-5113:970`） | 否；渠道页面不作参数出处 |
| 两个分立方案 | PG1350 三个料号的外形图（P26、P33） | D01、D02 的外形图版次 A0（2017.03.31）：俯视图竖向内尺寸 13.80，`LED hole 5*3.15`，开孔 2−ø1.20 | D03 的外形图版次 B：俯视图竖向内尺寸 13.60，`LED hole 5.3*3.25`，开孔 3−ø1.20（多出的一孔距中心列 4.20、距中心行 5.22），侧视图另标 1.70（`choc-d03-spec` PDF p.1，读图） | 否；D01 现行生产的外形是否也改为 B 版：未知 |
| 分立 USB | RP2040 的 USB 描述（P15） | “USB 1.1 controller and PHY, with host and device support”（`rp2040-ds` p.8；§1.2 p.9 写 USB 1.1 Host/Device；`rp2040-brief` p.3 同） | “RP2040 contains a USB 2.0 controller”“integrated USB 1.1 PHY”，设备为 “USB 2.0-compatible Full Speed device (12Mbps)”（`rp2040-ds` §4.1.1 p.383） | 是（速度两处一致，全速 12 Mbps） |
| 分立 USB | RP2040 表 636 的单位（P14） | 表头 Typical DVDD Current Consumption（μA/MHz） | 正文写这是 125 MHz 系统时钟下的绝对电流（`rp2040-ds` §5.7.1 p.623） | 是；照录，不进比较表 |
| 分立 USB | RP2040 的料号（P01） | 制造商订货号 SC0914(7)、SC0914(13)（`rp2040-ds` 表 638） | 渠道料号 C2040、75-1197、SC090801、5041（P23 的页面） | 否；不推断对应关系 |
| 分立 I²C | 待机电流（P14） | 3 µA（`tca8418-ds` p.1） | 10 µA，振荡器关（§6.5 p.5） | 是 |
| 分立 I²C | 矩阵去抖（P11） | 60 ms（§6.9 p.7） | 最短 25 ms（§8.6.2.15 p.33） | 是 |
| 分立 I²C | 按下与释放的检出时延（P11） | 25 µs（§6.9 p.7） | 25 ms 或 40 ms（§8.6.2.15 p.33） | 是 |
| 分立 I²C | 溢出中断的条件（P11） | `OVR_FLOW_IEN` 置位即拉低 INT（§8.3.1.4 p.17） | 勘误：须位 3 与位 5 都置位（§8.6.4.1 p.36）；默认模式下 `OVR_FLOW_INT` 是否置位：未知 | 是 |
| 分立 I²C | CAD_INT 的引脚（P20） | `CAD_INT` 位在 YFP 封装上拉 CAD_INT 脚（§8.6.2.2 p.29） | 勘误 §8.6.3.2 写 “This device has an individual pin for the CAD_INT unlike the TCA8418”（p.35）；附录只列 RTW 封装；RTW 上 `CAD_INT` 是否拉低 INT：未知 | 是 |
| 分立 I²C | 键号范围（P20） | “A value of 0 to 80 indicate which key”（§8.6.2.4 p.30） | 表 1 从 1 起；读到 0 表示 FIFO 已空（p.15；§8.3.1.3 p.16） | 是 |
| 分立 I²C | 寄存器地址（P22） | 表 9：GPI_EM3 0x22、DEBOUNCE_DIS2 0x2A、GPIO_PULL2 0x2D（p.25–27） | 各节小表：0x23（§8.6.2.12 p.32）、0x30（§8.6.2.15 p.33）、0x3D（§8.6.2.16 p.34）；三节标题的地址范围与表 9 一致 | 是 |
| 分立 I²C | INT 的撤销（P17） | 端口输入回到原值或读该端口即复位中断（§8.3.5 p.20，通用 I/O 的写法） | FIFO 清空之前 K_INT 位与 INT 脚不撤销（§8.6.2.4 p.30） | 是 |
| 模组 | 键数（P04） | 手册 “keyboard with 60 keys”（`prk-input:44`） | 商店页 64 个开关、64 个键帽（`prk-shop:190–193`）；PCB 上 64 个键开关 | 否；64 = 60 + 4 个轨迹球按钮（计算，`prk-sch-top:278`） |
| 模组 | 版本名（P01） | 商店页 “PCB 2.0”、SKU `PKBD-PCBA-V2`（`prk-shop:123`、`:125`） | 提交说明 “PREF keyboard: V1.5-R1”（`prk-api-commits`），固件注释 “since PCBA V1.5”（`prk-fw` leds.c:44） | 否；不推断为同一版 |
| 模组 | 外形（P26） | 商店页 19.5 cm × 11.5 cm（`prk-shop:172`） | PCB 宽 194.4 mm（尺寸标注，`prk-pcb:79602`）；外包高 114.3 mm（计算，取 Edge.Cuts）；板框不是矩形（P26） | 否 |
| 模组 | 开关开孔的孔径（P26） | 开关制造商开孔图：中心 ø3.40、定位 2−ø1.90、触点 2−ø1.20（`choc-d02-spec` PDF p.1，读图） | 模组封装：中心 3.429、定位 2−1.7018、触点钻孔 2−1.27（`prk-pcb:16907–16942`） | 否；孔位相同（计算） |
| 模组 | 主体高（P26） | Dwgs.User 层竖向尺寸标注 80.8 与 80.5（`prk-pcb:79530`、`:79566`） | Edge.Cuts 算出 80.6（计算） | 是（同一 PCB 文件）；所标两点不都在板框上 |
| 模组 | J4 的型号（P17、P27） | 原理图 Manufacturer、Manufacturer_No 字段：XFCN F1002-B-04-20T-R（`prk-sch-mcu:7925`、`:7934`） | 原理图 Footprint 字段与 PCB 封装：Molex 200528-0040（`prk-sch-mcu:7898`；`prk-pcb:327`） | 是（原理图）；PCB 同值二 |
| 模组 | 开关料号（P08） | 设计文件：全部 CPG135001D02（`prk-sch-top:3658` 等） | 商店页：Red Pro、Brown、White 或不带（`prk-shop:133–143`） | 否；所购的开关以所选的选项为准 |
| 模组 | 二极管（P11） | 值字段 MMDL914T1G（`prk-sch-top:3804`） | 制造商字段 Jiangsu Changjing、料号字段 1N4148WS（`:3839`、`:3848`） | 是 |
| 模组 | HYPER+ENTER 开机的时长（参考） | 代码 1000 ms（main.c:440） | 注释 “after 2 seconds”（main.c:441） | 是；只作参考（源码） |
| 模组 | 原理图版本（P02） | 手册附的 PDF（生成于 2024-05-29，`prk-sch-pdf-2024`） | 仓库 `5f922f6` 的 KiCad 文件 | 否；以仓库文件为准，PDF 只作对照 |
| 平台 | USB 3.0 口的 D+、D−（P16） | 表 4 写 “USB 3.0 port n DP”“DM”（`cm5-ds` §4.2 p.21） | 附录 B.1.1 表 14 写 “USB 2.0 signal”（`cm5-ds` p.34） | 是 |
| 平台 | CM5 的 I²C 数（P17） | §1.3 “Up to five I2C”（`cm5-ds` p.5） | §2.9.2 “Four I2C controllers”（p.12）；§2.6 两条命名总线（p.10） | 是 |
| 平台 | CM5 的 GPIO 数（P18） | §1.3 “Up to 30 GPIOs”（`cm5-ds` p.5） | §2.9 “There are 28 general-purpose I/O (GPIO) pins available”（p.11） | 是 |
| 平台 | RP1 IO_BANK0 tick 的分频宽度（P22） | §3.8 正文写 9 位整数分频（`rp1-periph` p.52） | 表 71 `IO_BANK0_CYCLES` 的字段为 bits 27:0（p.56） | 是 |
| 平台 | 启动报告的长度（P19） | “the first 8 bytes of keyboard reports … must conform”，设备可以追加数据（`usb-hid-1.11` 附录 B p.59） | “The report may not exceed 8 bytes in length”（同页） | 是 |
| 平台 | 修饰键用法的写法（P19） | HUT §10 说明写 0x224 至 0x231（`usb-hut` p.89），表中为 E0–E7（p.94–95） | HID 1.11 B.1 写 Usage Minimum (224)、Usage Maximum (231)（`usb-hid-1.11` p.59） | 否；照原文分写 |

## D2：输入路径

### 平台一侧

平台事实只取 e00-t04-sources.tsv 中类别为官方（`cm5-ds`、`rp1-periph`）与标准（`usb-hid-1.11`、`usb-hut`）的资料；各 USB 口属哪个控制器另引参考 `linux-cm5-dts` 与记录（R17、R18）。寄存器基址、引脚、功能号与中断的分配不作本节的列（C02）。这些资料沿用 E00/T00、E00/T01 的副本，写法同横握键盘提案的同名一节（`koine@ddd65546:docs/proposals/kyto-keyboard-landscape.md:249–281`），下面各条为本提案能单独读而按翻盖重写，多数事实与该节相同。

**USB 根口（P15、P16，R18）。**

- **口数与控制器。** CM5 有一个 USB 2.0 高速口与两个 USB 3.0 口（`cm5-ds` §1.3 p.5、§2.4.1 p.8）。USB 3.0 口的 D+、D−：表 4 写作 USB3-0-DP、DM（脚 134、136）与 USB3-1-DP、DM（脚 163、165）（§4.2 p.21），附录 B.1.1 表 14 把这四脚写作 “USB 2.0 signal”（p.34）。`cm5-ds` 不写各口属哪个控制器；RP1 有两个独立的 xHCI 控制器，各接一个 USB 3.0 PHY 与一个 USB 2.0 PHY，每个控制器两个下游口，各口带宽独立（`rp1-periph` 第 1 章 p.4、第 5 章 p.62）。参考（源码）：CM5 的板级设备树启用 `&rp1_usb0`、`&rp1_usb1`（`linux-cm5-dts:186–194`）。记录：三个 USB 根级连接是 RP1 的两个 USB 3.0 口与 BCM2712 的一个 USB 2.0 口（`koine@ddd65546:docs/decisions/0039-kyto-form-families-and-cm5-platform.md:46`），USB 2.0 口在 DWC2 上（`koine@7e2c453f:docs/architecture/hardware-platform.md:34`）。
- **DWC2 口不作键盘口。** ADR-0049 决策 5 的输入路径不含 BCM2712 的 DWC2 口（`koine@ddd65546:docs/decisions/0049-krepi-display-input-connections.md:61`）；ADR-0050 决策 1 定 DWC2 在产品上只作设备（充电口兼设备口）（`koine@ddd65546:docs/decisions/0050-kyto-dwc2-device-port.md:44–47`）。三个候选都不接 DWC2；E00/T01 提案中“接 DWC2 为代价”的写法在本提案不再出现（R18）。
- **一个口的两组线对。** `cm5-ds` 没有写 USB3-n-DP、DM 接 RP1 的哪个 PHY，所以一个 USB 3.0 口的 USB 2.0 线对与 SuperSpeed 线对能否分给两个设备：未知（R18）。USB 差分线对 90 Ω，“USB 2.0 pairs can’t be P/N swapped”（`cm5-ds` §2.4 p.8）；穿铰链的线缆或 FPC 要保持这一点，属 PCB 与外壳设计（不含）。
- **速度相合。** RP2040 的设备为 “USB 2.0-compatible Full Speed device (12Mbps)”（`rp2040-ds` §4.1.1.1.1 p.383）；RP1 每个 xHCI 的 USB 2.0 总线实例支持 HS、FS、LS（`rp1-periph` 第 5 章 p.62）。分立 USB 与模组的控制器都是 RP2040。
- **根口占用。** 翻盖至少一个对外 USB host 口（ADR-0041 决策 29，`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:186`）。路径一：键盘与一个对外口合计计算 1 + 1 = 2，不超过两个 USB 3.0 口；载板上其他 USB 设备与要不要集线器、加在哪里留给 C19（`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:145`）。krepi 0.2 的 USB 键盘可以接在一层集线器之后，集线器驱动在 0.2（`koine@ddd65546:plans/krepi-target-v0.2.md:37`、`:49`）；路径一经一级集线器时在 ADR-0049 决策 5 之内。模组自带 USB 集线器的，它占掉决策 5 的那一级，只能接根口（R09）；列入的模组没有 USB 集线器（模组的 P16）。路径二甲：不占根口，两个 USB 3.0 口都留给对外口与其他设备（计算）。研究的判断：路径一的代价落在 USB 根口（`koine@7e2c453f:docs/research/kyto-target/k-keyboard.md:375`）。

**RP1 的 I²C 与 GPIO 中断（P15、P17、P18，R19）。**

- **I²C。** RP1 有 7 个相同的 I²C 控制器，4 个在 GPIO bank 0 上；支持 standard（0–100 kbps）、fast（≤400 kbps）与 fast mode plus（≤1000 kbps），不支持 High-speed 与 Ultra-Fast（`rp1-periph` §3.5 p.48）；Synopsys DW_apb_i2c v2.02（§3.5.1 p.48–49）；SCL、SDA 的焊盘应配上拉、限摆率与施密特触发（§3.5.1.3 p.49）。CM5 的 I²C 数三处写法见[两值并存](#两值并存与资料中的不一致)；命名总线：`SDA0`、`SCL0` 接 RP1 的 GPIO38、39，通常给 MIPI0，MIPI0 不用时可作通用 I²C（`cm5-ds` §2.6.1 p.10），两脚各有 1.8 kΩ 上拉到 `CM5_3.3V`（§4.2 表 4 第 80、82 脚 p.19）；`ID_SD`、`ID_SC` 通常留作识别 HAT 与控制 MIPI1 的设备（§2.6.2 p.10）。翻盖产品屏接哪个 MIPI 口由 `kyto/0.1/E00/T03` 定；本提案只写总线与出处，不做分配（R19；C02）。
- **GPIO 中断。** 每个 GPIO 可在电平、去抖后的电平、边沿与滤波后的边沿上产生中断，共八种；滤波版本 “controlled by a time constant register, which operates in units of IO_BANK0 ticks”；用电平中断时，PCIe 的中断转消息块须启用 IACK 机制，否则主机可能漏中断（`rp1-periph` §3.1.2 p.17）；RP1 的中断经 PCIe MSI-X 送主机（§6.2 p.80）。
- **滤波的时间基准。** tick 由 `clk_ref`（标称 XOSC）经运行时可改的整数分频得到，TICK_IOBANK0 是 GPIO 去抖与滤波的时间基准（`rp1-periph` §3.8 p.52）；参考时钟为 50 MHz 晶振（§2.5 p.11）；分频宽度两值见[两值并存](#两值并存与资料中的不一致)。滤波时间由 krepi 配置，不是候选参数（R19）。
- **电平。** `GPIO_VREF` 接 `CM5_1.8V` 为 1.8 V、接 `CM5_3.3V` 为 3.3 V，也可由外部 2.5 V 供给，但只在 `CM5_1.8v` 上电时有效、其下降后 1 ms 内放尽；28 个 GPIO 合计负载不超过 50 mA（`cm5-ds` §2.9 p.11）。断电时：`cm5-ds` §4.2.1（p.23）写 CM5 断电或关机时任何引脚不得加外部电压；`rp1-periph` §3.1.3（p.17）写 RP1 焊盘在 IOVDD 为 0 V、引脚低于 3.63 V 时只流入很小的电流；两句都写，本文不判断哪一句对 CM5 的引脚适用。三档与各候选的对照见各候选的 P18。
- **保留的引脚。** 首个实验台上 GPIO17 与 GPIO27 的回环保留（`koine@7e2c453f:progress/projects/kyto-0.1.md:91` 的 MD-01；DB49，`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:294`）；本提案只计数，不分配（R19）。研究的 GPIO 预算（与键盘路径无关的需求 11–15 根）是研究推算（`koine@7e2c453f:docs/research/kyto-target/k-keyboard.md:367`）。

**独立停止线（DB23，R11）。** 停止键不进矩阵、不经控制器时，接 RP1 的一个 GPIO，在去抖后的电平或滤波后的边沿上产生中断（`rp1-periph` §3.1.2 p.17），在 ADR-0049 决策 5 之内（“保留停止键可以走独立的 RP1 GPIO 线”，`koine@ddd65546:docs/decisions/0049-krepi-display-input-connections.md:61`）。按决策 2，持 GPIO 页的域把它的边沿转给一个与 USB 无关的 GPIO 按键驱动，后者运行自己的输入设备服务，独立线在 xHCI 驱动或 USB 设备卡住时仍有效（`:50`）。采用独立线时，停止键的用法码“不由 kyto 固件给、落在 krepi 的配置上”是 kosmo 答复的推断（`kosmo-reply` :89，推断）。不走独立线时：路径一依赖控制器固件与 USB 枚举；路径二甲经扫描芯片的 FIFO，不依赖 USB，但在 krepi 配置芯片之前读不到（推理，由 `tca8418-ds` §8.6.2 p.25 与 §8.1 p.15 推出）。研究的判断：只有路径二、三或独立停止线能在 USB 之前读键（`koine@7e2c453f:docs/research/kyto-target/k-keyboard.md:415`），固件卡死时停止键的长按到不了驱动（`:348`）。接法由 D5 的选型 ADR 与 krepi 的输入栈定，选哪根 GPIO（C02，DB49）与 krepi 一侧的合并去重不在本任务（R11）。分立 USB 与分立 I²C 可加；模组不能（模组的 P05）。

**启动协议驱动是否直接适用（P19，R09、R10，DB25）。**

- **标准原文。** 子类 1 为启动接口子类，协议 1 为键盘（`usb-hid-1.11` §4.2 p.8、§4.3 p.9）；启动键盘描述符的修饰键字节为用法 224–231 的 8 个位，键码数组 6 字节，“Usage Page (Key Codes), Usage Minimum (0), Usage Maximum (255)”，输入报告 8 字节、输出报告 1 字节（附录 B.1 p.59–60）；“Boot Keyboards must support the boot protocol and the Set_Protocol request.”（附录 C p.63）；“When initialized, all devices default to report protocol.”，主机应在初始化时设定协议（§7.2.5、§7.2.6 p.54）。
- **基本键、厂商页键与 Fn。** 基本键在 kyto 固件声明子类 1、协议 1，按 B.1 报告并支持 Set_Protocol 与 Set_Idle 时，可走 krepi 0.2 的启动协议键盘驱动（`koine@ddd65546:plans/krepi-target-v0.2.md:49`）。厂商页的键与 Fn 在启动协议下不可用：键码数组只用 Key Codes 页（附录 B.1 p.60），键盘页 0x07 没有 Fn 的用法（`usb-hut` §10 p.89），Generic Desktop 页的 System Function Shift（0x97）不在启动报告之内（§4.5 p.43）。按 ADR-0051 决策 40、41，Fn 作有自己物理码的键上报、层在 kosmo 服务器解析（`koine@ddd65546:docs/decisions/0051-kosmo-display-stack.md:703`、`:707`），所以 Fn 要报告协议与 krepi 的产品键盘驱动（DB25，`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:271`）。
- **0x78 Keyboard Stop，三条事实并列**（R09，只记事实，不定码）：在 B.1 键码数组的 0–255 之内（计算，`usb-hid-1.11` p.60）；不在附录 E 示例描述符的 0–101 之内（计算，p.69）；不在 HUT §10 Boot 一列标出的最低集合之内（`usb-hut` p.92）。krepi 关于启动协议后备下停止键的请求交 K16（`koine@ddd65546:plans/kyto-target-scope.md:964`），本任务不处置。
- **复合设备与指点接口。** HID 1.11 附录 E 的示例本身就是键盘加指点设备、用两个接口以支持启动协议（`usb-hid-1.11` 附录 E p.66、E.2 p.67、E.7 p.70）；“两者兼得的常见做法是复合设备”是研究的判断（DB25）。各候选的控制器能否呈现多个接口见各自的 P19。

**与 ADR-0049 的核对依据（P21，R20）。** `krepi/0.1/F01/T04` 已关闭，ADR-0049 已合入，按它核对，后备不再适用。每个候选写四项：① 开发显示路径不适用（键盘不在显示路径上；与开发用 USB 键盘是否同一驱动路径见 P19）；② 到达驱动的是什么与它由哪个进程处理：每个 xHCI 一个主机驱动进程，每个 USB HID 设备（USB 接口）一个类驱动进程，经 IPC 取报告，运行该设备的输入设备服务；RP1 I²C 上的键盘一个驱动进程；独立停止线一个 GPIO 按键驱动；xHCI 驱动编程 DMA，在可信基，类驱动、I²C 键盘驱动与 GPIO 按键驱动不在；溢出与丢失怎样表现，停止键怎样进入（`koine@ddd65546:docs/decisions/0049-krepi-display-input-connections.md:49–52`）；③ 渲染路径的硬件一侧不适用（键盘不涉及 CPU 软件渲染或 VideoCore）；④ 是否落在决策 5 的输入路径之内（`:61`）。输入设备服务提供规范化事件（HID 用法码、按下与释放、IRQ 时间戳、成包与丢失标记）与设备描述（`koine@7e2c453f:docs/architecture/interfaces.md:34`）。分界依负责人 2026-11-09 的已定输入第 2、3 条（`koine@7e2c453f:plans/krepi-id-migration.md:924–925`）与 ADR-0051 决策 40、41。平台、标准与三个候选一侧没有发现与已定分界不合的硬件事实：HID 把重复放在主机（`usb-hid-1.11` 附录 C p.62），TCA8418 的数据手册没有描述重复、功能键或层的逻辑（P20）；模组随附固件在键盘一侧解析层，属候选的代价（R05），不是硬件与分界的冲突；本提案不按 TS-08 登记。

**与开发输入路径是否相同（P19 末项，R09）。** 开发用 USB 键盘的路径读作 krepi 0.2 的 xHCI 与启动协议键盘驱动（e00-t01 的 R09；`koine@ddd65546:plans/krepi-target-v0.2.md:49`）；Pi 5 的 USB 由 RP1 的两个 xHCI 提供（`rp1-periph` 第 1 章 p.4）。路径一接 RP1 的 USB 3.0 口（直连或经一级集线器）时，基本键与开发用 USB 键盘同一控制器类型与同一启动协议驱动，报告协议部分要 krepi 的产品键盘驱动。路径二甲不同（RP1 的 I²C 与 GPIO 中断）；推理（由 `cm5-ds` §2.9 p.11 “correspond to the GPIO pins on the Raspberry Pi 5 40-pin header” 推出）：同一颗扫描芯片接 Pi 5 的 40 针时，SoC 一侧走与 CM5 相同的 RP1 I²C 与 GPIO。

**krepi 版本的读法（R35）。** 任务行与不含中的“krepi 目标全集 0.2「设备权限、输入与显示」，后移时 0.3「产品屏与键盘驱动」”按 ADR-0052 决策 25 以条目名读：0.2 与 0.6「产品屏与键盘驱动」（浮动内容，默认 0.6），翻盖的产品键盘驱动随「翻盖整机的接入与验收」（`koine@7e2c453f:plans/krepi-target-scope.md:389`、`:598`）。

### 接口列（P15、P16、P22）

供 D5 的选型 ADR 核对候选落在 ADR-0049 决策 5 的输入路径之内（R21）。

| 候选与路径 | SoC 一侧（P15） | 接 CM5 的口与占用（P16） | krepi 侧所需的驱动与服务（P22） | 决策 5 |
| --- | --- | --- | --- | --- |
| 分立 USB（路径一） | RP1 xHCI 上的 USB HID（全速设备），根口直连或经一级集线器 | 两个 USB 3.0 口之一的 USB 2.0 线对，占一个根口或一级集线器的一口；GPIO 0 根 | RP1 xHCI 主机驱动（每个 xHCI 一个进程）、HID 类驱动（每个 USB 接口一个进程）与启动协议键盘（krepi 0.2）；经集线器时加集线器驱动（krepi 0.2）；厂商页键与 Fn 另要报告协议的产品键盘驱动（DB25，K16；R35） | 句内 |
| 分立 I²C（路径二甲） | RP1 的 I²C，加一根 RP1 GPIO 作 INT 的中断；没有中断线时 I²C 轮询 | 不占根口；I²C 2 根，INT 0 或 1 根，RESET 0 或 1 根（计算，2–4 根；只计数，不分配）；地址 0x34（固定） | RP1 的 I²C 控制器驱动；接 INT 时 RP1 GPIO 中断（电平中断要 IACK）；I²C 键盘驱动（每个 RP1 I²C 上的键盘一个进程：上电写配置、读 FIFO、处理溢出）；键号到 HID 用法码的配置 | 句内 |
| 模组（路径一） | RP1 xHCI 上的 USB HID（全速设备），根口直连或经一级集线器 | 同分立 USB，经模组的 J2（JST-SH 4 针）；模组没有 USB 集线器；另由载板供 +3.3 V 与地（经 J3 或 J61，不是 GPIO） | 同分立 USB | 句内；J3 的 UART 不用 |
| 独立停止线（分立 USB 与分立 I²C 可加；模组不能） | RP1 GPIO 的去抖后电平或滤波边沿中断 | 另加 1 根 GPIO | RP1 GPIO 与 GPIO 按键驱动（与 USB 无关）；IO_BANK0 tick 的启用与分频 | 句内 |

kyto 文档中两族通用的 “scanning through GPIO or I2C” 一句与决策 5 不合，已登记 MD-25，经计划变更并入本任务 D6（L8、L9；R12、R34），由批 2 的 kyto PR 改写；本提案不改 kyto 文档。

### 分立 USB 的输入路径

| 编号 | 参数 | 值 | 出处 | 计算、参考或推理 |
| --- | --- | --- | --- | --- |
| P15 | SoC 一侧 | RP1 xHCI 上的 USB HID（全速设备），根口直连或经一级 USB 集线器；不接 BCM2712 的 DWC2（决策 5 不含；DWC2 在产品上只作设备）。独立停止线（若以后的布局采用）另接 RP1 的一个 GPIO | `rp1-periph` 第 1 章 p.4、第 5 章 p.62、§3.1.2 p.17；`koine@ddd65546:docs/decisions/0049-krepi-display-input-connections.md:61`；`koine@ddd65546:docs/decisions/0050-kyto-dwc2-device-port.md:46` | 参考（源码）：`linux-cm5-dts:186–194` |
| P16 | 接 CM5 的 USB 口与根口占用 | 推荐：两个 USB 3.0 口之一的 USB 2.0 线对（USB3-0-DP、DM 脚 134、136，或 USB3-1-DP、DM 脚 163、165）；RP2040 只作全速设备（12 Mbps），用 USB 2.0 线对即可。占用：一个 USB 3.0 根口，或一级集线器的一口；与翻盖一个对外口合计 2 个（计算），载板上其他 USB 设备与要不要集线器留给 C19。模组自带 USB 集线器一项：不适用（分立方案）。所需 GPIO：0 根（独立停止线另 1 根） | `cm5-ds` §1.3 p.5、§2.4.1 p.8、§4.2 表 4 p.21、附录 B.1.1 表 14 p.34；`rp2040-ds` §4.1.1 p.383；`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:145`、`:186`；`koine@ddd65546:plans/krepi-target-v0.2.md:37` | 勘误：RP2040-E5，设备经集线器的事务转换器接入且同一转换器上另有频繁轮询的设备时，B0、B1 可能不能枚举，B2 已修（`rp2040-ds` 附录 B p.631–633）；经一级集线器时宜在开箱时核对 “RP2-B2”（P25）。RP2040-E15 只写 VL805 xHCI 与 Bulk IN 端点，对 RP1 的 xHCI 是否适用：未知（p.633–634） |
| P17 | I²C | 不适用（路径一经 USB） | R19 | — |
| P18 | I/O 电平与 `GPIO_VREF`；所需 GPIO 数 | 不适用：不接 CM5 的 GPIO，所需 GPIO 0 根；键盘一侧的扫描电平由 RP2040 的 IOVDD 定（P14）；独立停止线（若采用）按 `GPIO_VREF` 的三档，由以后的布局与载板设计定 | `cm5-ds` §2.9 p.11 | — |
| P19 | 启动协议驱动是否直接适用 | **基本键**：可以，前提是 kyto 固件声明启动接口（子类 1、协议 1），按 B.1 送 8 字节报告，支持 Set_Protocol 与 Set_Idle。**厂商页键与 Fn**：启动协议下不可用，要报告协议与产品键盘驱动（[平台一侧](#平台一侧)）。**描述符是否声明启动协议**：无随附描述符，由 kyto 固件定（固件的编写见不含）。**能否呈现多个接口**：能，ROM 的 USB 引导程序冷启动时同时呈现大容量存储与 PICOBOOT 两个接口（表 168 的 `disable_interface_mask` 写 “0 To enable both interfaces (as per a cold boot)”，p.135；§2.8.5 写 PICOBOOT 接口 “may be used concurrently with the USB Mass Storage Interface”，p.144）；设备模式支持至多 32 个端点（0–15 各有 IN 与 OUT）与控制、同步、批量、中断四种端点；kyto 固件用几个接口由 kyto 固件定。**指点接口（DB65）**：控制器能呈现多个接口（同上）；指点接口的预留属 K12（不含）。**与开发用 USB 键盘**：接 USB 3.0 口（直连或经一级集线器）时同一驱动路径（基本键） | `usb-hid-1.11` §4.2 p.8、§4.3 p.9、附录 B.1 p.59–60、附录 C p.63、F.3 p.74；`usb-hut` §10 p.89、p.92；`rp2040-ds` §4.1.1.1.1 p.383、§2.8.3.1.5 表 168 p.135、§2.8.5 p.144；`koine@ddd65546:plans/krepi-target-v0.2.md:49` | 推理：“两者兼得的常见做法是复合设备”是研究的判断（`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:271`） |
| P20 | 事件产生的位置 | 见下表 | — | — |
| P21 | 与 ADR-0049 的配合 | ① 不适用。② 到达驱动的是 RP1 xHCI 上中断 IN 端点送来的 HID 报告，由该 xHCI 的主机驱动进程与该键盘接口的类驱动进程处理；报告是当前按住的键的列表，不是按下与释放的码，按下与释放由主机比较前后两份报告得出，一份报告可含多个事件、顺序不定。溢出：启动协议下超过 6 个非修饰键或组合无法确定时报 ErrorRollOver；报告协议下由 kyto 固件定（固件的编写见不含）。停止键：在矩阵中时作为 kyto 固件分配的一个用法码随报告到达（码在 K16），由该键盘的类驱动按配置识别这一个码与时长；独立停止线经 RP1 GPIO 的 GPIO 按键驱动到达，在 xHCI 驱动或 USB 设备卡住时仍有效。轮询间隔由端点描述符的 bInterval 定，由 kyto 固件定（附录 E 的示例为 0x0A）。③ 不适用。④ 在决策 5 的输入路径之内（RP1 xHCI 上的 USB HID；独立停止线走 RP1 GPIO 也在句内） | `koine@ddd65546:docs/decisions/0049-krepi-display-input-connections.md:49–52`、`:61`；`usb-hid-1.11` 附录 C p.62–63、附录 E.5 p.69、F.3 p.74；R20 | 推理：ErrorRollOver 要映射到 IF-24 的“成包与丢失标记”、不能静默丢键（`koine@7e2c453f:docs/research/kyto-target/k-keyboard.md:399`），路径一的 IRQ 时间戳是主机收到报告的时刻（`:365`），都是研究的判断。未写入固件时 RP2040 以 USB 大容量存储设备加 PICOBOOT 枚举，不是 HID 设备（`rp2040-ds` §2.8.1 p.130、§2.8.4 p.143），krepi 的 HID 驱动不会绑定 |
| P22 | krepi 侧所需的驱动与服务 | 见[接口列](#接口列p15p16p22)；灯经 HID 输出报告下发（P12）；产品键盘驱动的版本按 R35 读 | `koine@ddd65546:docs/decisions/0049-krepi-display-input-connections.md:49–50`；`koine@ddd65546:plans/krepi-target-v0.2.md:49`；`koine@7e2c453f:plans/krepi-target-scope.md:598`；R18、R21、R35 | — |

**事件表（P20，R05）。** 目标位置按已定分界（`koine@7e2c453f:plans/krepi-id-migration.md:924–925`；`koine@7e2c453f:docs/architecture/interfaces.md:14`），Fn、Shift 与 Alpha 按 ADR-0051 决策 40、41（`koine@ddd65546:docs/decisions/0051-kosmo-display-stack.md:701–712`、`:714–722`）。本候选没有随附固件，“本候选”一列写 kyto 固件按 R05 的目标行为与 HID 1.11 的事实。

| 事件 | 目标：键盘一侧 | 目标：krepi 驱动 | 目标：kosmo 服务器 | 本候选（实际） | 出处 |
| --- | --- | --- | --- | --- | --- |
| 按下 | 按物理身份交出 | 交出规范化事件 | — | 键盘一侧在报告中列出按住的键（kyto 固件分配的用法码，R07）；按下的边沿由主机比较前后报告得出 | `usb-hid-1.11` 附录 C p.62；R05、R07 |
| 释放 | 按物理身份交出 | 交出规范化事件 | — | 键从报告中消失即释放 | 同上 |
| 重复 | — | — | 产生 | 不在键盘一侧：“implemented by the host and not in the keyboard”；kyto 固件不做重复 | `usb-hid-1.11` 附录 C p.62、F.4 p.75 |
| 修饰键 | 交出按住状态 | — | 施加 | 启动报告第 0 字节为 8 位修饰键状态（用法 224–231），只报状态；ADR-0051 决策 41 的 `ModSet` 低 8 位按 0x07:0xE0+i | `usb-hid-1.11` 附录 B.1 p.59–60；`koine@ddd65546:docs/decisions/0051-kosmo-display-stack.md:719` |
| 长按 | — | 只识别保留停止键的长按 | 其余长按 | 键盘一侧不判断长按 | `usb-hid-1.11` 附录 C p.62；`koine@ddd65546:docs/decisions/0033-kosmo-long-term-plan.md:191` |
| 取消（停止） | 按物理身份交出 | 保留停止键的长按直通 root supervisor | 短按取消焦点内的作业 | 在矩阵中时依赖 kyto 固件与 USB 枚举；独立停止线经 RP1 GPIO，不经 RP2040 | R11；`koine@7e2c453f:plans/krepi-id-migration.md:925`；`koine@ddd65546:docs/decisions/0049-krepi-display-input-connections.md:50` |
| Fn | 作有自己物理码的键交出按下与释放 | 原样交出 | 按住生效，层在服务器解析；没有锁定与指示 | kyto 固件把 Fn 当普通物理键上报，不在内部解析 Fn 或层（R05）；键盘页没有 Fn 用法，厂商页的码属 K16；启动协议下不可用（P19） | `koine@ddd65546:docs/decisions/0051-kosmo-display-stack.md:707`；`usb-hut` §10 p.89；R05 |
| Shift、Alpha 的锁存与锁定 | 交出按下与释放 | — | 锁存-锁定三态机在服务器 | kyto 固件不做锁存或锁定 | `koine@ddd65546:docs/decisions/0051-kosmo-display-stack.md:706`；R05 |

与目标的差别：HID 中的按下与释放是主机比较报告得出的边沿，不是键盘一侧单独送出的事件（`usb-hid-1.11` 附录 C p.62）；写作代价，不排除（R05）。

### 分立 I²C 的输入路径

| 编号 | 参数 | 值 | 出处 | 计算、参考或推理 |
| --- | --- | --- | --- | --- |
| P15 | SoC 一侧 | RP1 的 I²C 控制器，加一根 RP1 GPIO 作 TCA8418 INT 的中断；没有中断线时 RP1 的 I²C 轮询（ADR-0049 决策 5 两种都在句内）；采用独立停止线时另接一根 RP1 GPIO。不经 USB，不接 DWC2 | `rp1-periph` §3.5 p.48、§3.1.2 p.17；`cm5-ds` §2.6 p.10；`koine@ddd65546:docs/decisions/0049-krepi-display-input-connections.md:61` | — |
| P16 | 接 CM5 的 USB 口与根口占用；所需引脚数 | 不适用（不经 USB），不占根口；模组自带 USB 集线器一项不适用。所需引脚（只计数，不分配）：SDA、SCL 两根（可与地址不同的器件共用一条总线）；INT 一根 GPIO，或按决策 5 不接 INT、轮询（0 根）；RESET 接一根 GPIO，或不主动控制时经上拉接 VCC（0 或 1 根）；采用独立停止线时另加 1 根 | `tca8418-ds` 引脚表 p.3；§8.5.1 p.21；`koine@ddd65546:docs/decisions/0049-krepi-display-input-connections.md:61`；R11、R12 | 计算：2–4 根（不接 INT、不接 RESET 时 2 根；两者都接时 4 根）；加独立停止线 3–5 根 |
| P17 | I²C：地址、速度、中断线；所用的 CM5 I²C 总线 | **地址**：7 位 0110100，即 0x34；引脚表中没有地址选择脚，地址固定。**速度**：Standard 0–100 kHz、Fast 0–400 kHz、Fast-mode Plus 0–1000 kHz，与 RP1 的 fast mode plus 相合。CFG 的 AI 位开读写自动递增。**中断线**：INT 开漏、低有效，经上拉接 VCC；VOL 为 0.4 V 时 IOL 3 mA（MIN 列）；有未读事件时 INT 保持有效，FIFO 读空之前不撤销；CFG 的 `INT_CFG` 置位时，仍有未决事件的中断撤销 50 µs 后再有效（数据手册写便于边沿触发的应用）；`KE_IEN` 为 0 时键事件不拉低 INT。**CM5 的 I²C 总线**：只写总线与出处，见[平台一侧](#平台一侧) | `tca8418-ds` 表 8 p.25；引脚表 p.3；§6.5 p.5；§6.6 p.6；p.1；§8.3.5、§8.3.5.1 p.20；§8.6.2.1 p.28；§8.6.2.4 p.30；`rp1-periph` §3.5 p.48；`cm5-ds` §2.6.1、§2.6.2 p.10 | 计算：二进制 0110100 即 0x34。推理（由 §8.6.2.3 p.29 的事件计数可随时读出、§8.6.2 p.25 “All registers can be read and written to by the system master” 与 §8.6.2.1 推出）：不接 INT 时键事件仍入 FIFO，由轮询取走；数据手册没有单列不接 INT 的用法 |
| P18 | I/O 电平与 `GPIO_VREF` 三档；所需 GPIO 数 | TCA8418 的 VCC 1.65–3.6 V，VIH ≥0.7 × VCC、VIL ≤0.3 × VCC，VIH 上限 3.6 V；SDA、SCL、INT、RESET 的上拉接 TCA8418 的 VCC。CM5 的 GPIO 组由 `GPIO_VREF` 供电，三档为 1.8 V、3.3 V 与外部 2.5 V（[平台一侧](#平台一侧)）；`SDA0`、`SCL0` 内部上拉到 `CM5_3.3V`。VCC 取哪一档由载板与电源域设计定（W16）。所需 GPIO 数见 P16 | `tca8418-ds` p.1；§6.3 p.4；引脚表 p.3；`cm5-ds` §2.9 p.11、§4.2 表 4 p.19、§4.2.1 p.23 | 对照（计算）：1.8 V、2.5 V、3.3 V 三档都在 TCA8418 的 1.65–3.6 V 之内；`SDA0`、`SCL0` 的 3.3 V 上拉低于 VIH 上限 3.6 V。与开关最小额定 2 V DC 的对照：1.8 V 档低于，2.5 V、3.3 V 档在额定之内（P14） |
| P19 | 启动协议驱动是否直接适用 | 不适用：本路径不经 USB，HID 启动协议、描述符、复合设备与指点接口都不适用（R09、R10）；基本键、厂商页键与 Fn 同走 RP1 的 I²C 与 GPIO 驱动。与开发用 USB 键盘不是同一驱动路径（P22）。HID 用法码由 krepi 驱动的配置分配：把芯片的键号（1–80、97–114）映射到 HUT 1.6 §10 的用法（R07）；键盘页 0x07 没有 Fn 的用法，Fn 与数学键的码属 K16 | R07、R09、R10；`tca8418-ds` 表 1–3 p.15–16；`usb-hut` §10 p.89 | 研究的判断：路径二、三的产品键盘驱动更可能落在 krepi 目标全集 0.3「产品屏与键盘驱动」（`koine@7e2c453f:docs/research/kyto-target/k-keyboard.md:404`），按 R35 以条目名读作 0.6「产品屏与键盘驱动」（浮动内容，默认 0.6） |
| P20 | 事件产生的位置 | 见下表 | — | — |
| P21 | 与 ADR-0049 的配合 | ① 不适用。② 到达驱动的是扫描芯片 FIFO 中的事件，每个 1 字节（位 7 为按下或释放，位 6:0 为键号），至多 10 个；接 INT 时另有一根开漏低有效的 INT。处理它的是 RP1 I²C 上的键盘驱动进程，运行该键盘的输入设备服务，不编程 DMA，不在可信基。驱动经 I²C 读 `INT_STAT`、`KEY_LCK_EC` 的 [3:0]（事件数）与 `KEY_EVENT_A`，读完计数后再读一次 `INT_STAT` 确认没有新事件。时序：键事件到 INT 有效 20–60 µs；检出时延两值（P11）。FIFO 事件没有时间字段。溢出：默认模式下新事件丢失，另一模式挤出最早的事件；溢出指示是 `INT_STAT` 的 `OVR_FLOW_INT`，默认模式下是否置位：未知；勘误写溢出中断出现时 “data is already being lost”。停止键：作为矩阵中的一个键，键号由行列固定决定；或作为 GPI，键号 97–114，按下与释放都入 FIFO；所以驱动可按配置中登记的一个键号识别这个物理键，不需要键位表。作 GPI 时，开着去抖的脚在状态变化前读 `GPIO_DAT_STAT` 只得默认值。停止键在扫描芯片内时经 I²C 读，不依赖 USB 枚举与键盘一侧的固件，但依赖 krepi 的 RP1 I²C（与接 INT 时的 GPIO 中断）驱动与上电后写入的配置。③ 不适用。④ 在决策 5 的输入路径之内（RP1 的 I²C 加一根 RP1 GPIO 中断，或 I²C 轮询；不是经 RP1 GPIO 的矩阵扫描：矩阵由 TCA8418 扫描，CM5 的 GPIO 只接 I²C、INT 与可选的 RESET） | `tca8418-ds` §8.3.1.3 p.16；§8.6.2.3 p.29；§8.6.2.4 p.30；§6.8 p.7；§8.3.1.4 p.17；§8.6.4 p.36；表 1–3 p.15–16；§8.6.2.11 p.32；§8.3.1.2 p.16；§8.6.2.8 p.31；`koine@ddd65546:docs/decisions/0049-krepi-display-input-connections.md:49–51`、`:61` | 推理：同一批事件只能共用读出前那次中断的时间（由 §8.6.2.4 推出）；没有中断线、由驱动轮询时，事件到达驱动的时刻取决于轮询（由上一条推出）；轮询间隔由 krepi 定，取值范围不在 D1–D3（e00-t01 的 R24）。“路径二、三的 IRQ 紧跟按键变化”“不能静默丢键”是研究的判断（`koine@7e2c453f:docs/research/kyto-target/k-keyboard.md:365`、`:399`） |
| P22 | krepi 侧所需的驱动与服务 | ① RP1 的 I²C 控制器驱动（DW_apb_i2c v2.02 的配置；时钟取自 `clk_sys`；SCL、SDA 的焊盘开上拉、限摆率与施密特）。② 接 INT 时 RP1 的 GPIO 中断：INT 为电平有效，也可按 `INT_CFG` 用作边沿；用电平中断时须启用 IACK。不接 INT 时按 I²C 轮询。③ I²C 键盘驱动：上电后写配置（寄存器复位值为 0）；中断或轮询时按数据手册的步骤读 FIFO，再向 `INT_STAT` 的对应位写 1 清中断；处理溢出。④ 键号到 HID 用法码的配置（R07）。⑤ 保留停止键按键号登记在输入设备服务的配置中。⑥ 独立停止线（若采用）：GPIO 按键驱动。⑦ xHCI、HID 与集线器驱动：不适用。产品键盘驱动的版本按 R35 读 | `rp1-periph` §3.5.1、§3.5.1.3 p.48–49；§3.1.2 p.17；`tca8418-ds` §8.3.1.3 p.16；§8.6.2.1–§8.6.2.4 p.28–30；`koine@7e2c453f:plans/krepi-id-migration.md:925`；`koine@ddd65546:docs/decisions/0049-krepi-display-input-connections.md:49–51` | 推理：INT 怎样到达 I²C 键盘驱动（经持 GPIO 页的域转办，还是驱动自持该 GPIO），ADR-0049 决策 2 只就独立停止线写了“持 GPIO 页的域把它的边沿转给”，对键盘的 INT 没有写明：未知，由 krepi 定 |

**事件表（P20，R05）。** “本候选”一句取 `tca8418-ds`；没有描述的写“数据手册没有描述”，不推断为“不做”。

| 事件 | 键盘一侧 | krepi 驱动 | kosmo 服务器 | 出处 |
| --- | --- | --- | --- | --- |
| 按下 | 目标：按物理身份交出。本候选：扫描芯片把按下作为 FIFO 事件存入（位 7 为 1，位 6:0 为键号，矩阵 1–80 由行列决定，GPI 97–114），接 INT 时拉低 INT；与目标一致 | 读 FIFO，按配置把键号转为用法码，交出按下事件（带 IRQ 时间戳，IF-24） | 键位表与键义 | `tca8418-ds` §8.3.1.3 p.16、§8.6.2.4 p.30、表 1–3；`koine@7e2c453f:docs/architecture/interfaces.md:34` |
| 释放 | 同上，位 7 为 0；与目标一致 | 同上 | 同上 | 同上 |
| 重复 | 目标：不产生。本候选：数据手册没有描述自动重复 | 不产生 | 产生（目标） | `tca8418-ds` §8.3 各节 p.15–20；`koine@7e2c453f:plans/krepi-id-migration.md:924` |
| 修饰键 | 目标：交出按住状态，不施加。本候选：FIFO 只有键号与按下或释放位，修饰键与其他键一样是一个键号 | 按配置把修饰键的键号转为 0x07:0xE0–0xE7 的用法码 | 施加（目标；`ModSet` 低 8 位按这些用法码） | `tca8418-ds` §8.6.2.4 p.30；`koine@ddd65546:docs/decisions/0051-kosmo-display-stack.md:719` |
| Fn | 目标：作有自己物理码的键交出按下与释放。本候选：数据手册没有描述功能键或层；Fn 是矩阵中的一个键号（或一根 GPI），按下与释放照常入 FIFO；与目标一致 | 原样交出 | 按住生效，层在服务器解析；没有锁定与指示 | `tca8418-ds` §8.6.2.4 p.30；`koine@ddd65546:docs/decisions/0051-kosmo-display-stack.md:707` |
| Shift、Alpha 的锁存与锁定 | 目标：交出按下与释放。本候选：数据手册没有描述锁存或锁定 | — | 锁存-锁定三态机在服务器 | `koine@ddd65546:docs/decisions/0051-kosmo-display-stack.md:706` |
| 芯片内的固定组合 | 本候选：键 1、11、21 同时按下置 `INT_STAT` 的 `CAD_INT` 位，“this key combination that triggers a CAD interrupt is not adjustable”；三键仍作为三个按下存入 FIFO；CFG 中没有关闭这一识别的位；勘误：1 + 11、1 + 21、21 + 1 + 11 也会误置，“There is no system workaround”。与目标不同，写作代价：只置状态位，事件流不变 | 不读 `CAD_INT` 时按 FIFO 事件处理 | 组合与键位表（目标） | `tca8418-ds` §8.3.4 p.20；§8.6.2.1 p.28；§8.6.2.2 p.29；§8.6.3 p.35 |
| 锁键 | 本候选：锁定后不产生键事件中断、不记录键事件，按两个解锁键解锁；寄存器复位值为 0，`K_LCK_EN` 默认 0，即默认不上锁 | 不写锁键寄存器即不启用 | — | `tca8418-ds` §8.3.2 p.18；§8.6.2.3 p.29；§8.6.2 p.25 |
| 长按 | 目标：不产生。本候选：数据手册没有描述长按；FIFO 事件没有时间字段 | 只识别保留停止键的长按（目标） | 其余长按（目标） | `tca8418-ds` §8.6.2.4 p.30；`koine@7e2c453f:plans/krepi-id-migration.md:924–925` |
| 取消（停止） | 本候选：作为矩阵中的一个键或一根 GPI 交出按下与释放；或采用独立停止线 | 短按转码交出；保留停止键的长按按登记的键号识别、直通 root supervisor | 短按取消焦点内的作业 | `koine@7e2c453f:plans/krepi-id-migration.md:925` |

### 模组的输入路径

| 编号 | 参数 | 值 | 出处 | 参考（源码）或推理 |
| --- | --- | --- | --- | --- |
| P15 | SoC 一侧 | 路径一：RP1 xHCI 上的 USB HID（RP2040 为全速设备），根口直连或经一级集线器。独立停止线：无，模组不能让停止键单独接线（P05）。不接 DWC2 | `prk-hw:216`；`prk-pcb:1168`；`rp1-periph` 第 1 章 p.4；`rp2040-ds` §4.1.1.1.1 p.383；`koine@ddd65546:docs/decisions/0049-krepi-display-input-connections.md:61` | — |
| P16 | 接 CM5 的 USB 口与根口占用；所需引脚数 | J2（JST SM04B-SRSS-TB，4 针：+5V、D−、D+、地；D+、D− 各经 27.4 Ω 串联电阻接 RP2040）接 CM5 两个 USB 3.0 口之一的 USB 2.0 线对，占一个根口或一级集线器的一口；与翻盖一个对外口合计 2 个（计算），其余留给 C19。**模组没有 USB 集线器**：PCB 上的 IC 只有 U1、U2、U3、U12（计算），所以可接在一级集线器之后（R09）。另需载板供 +3.3 V 与地（经 J3 或 J61 的 1 脚与地脚，不是 GPIO）。所需 CM5 GPIO：0 根 | `prk-pcb:1168`（J2）、`:834`（J3）、`:28848`（J61）；`prk-sch-mcu:7244`、`:7296`、`:11366`、`:11622`；`cm5-ds` §4.2 表 4 p.21、附录 B.1.1 表 14 p.34；`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:186` | 计算：D+ 网接 J2 的 3 脚与电阻 R1，D− 网接 J2 的 2 脚与电阻 R2（`prk-pcb` 焊盘的网） |
| P17 | I²C | 不适用（路径一经 USB）。模组上的 I²C 只作记录：RP2040 的 GPIO0（SDA）、GPIO1（SCL），经电阻 R9、R7 各 4.7 kΩ 上拉到 +3V3，接 J1（传感器）与 J4（AUX，原理图料号 XFCN F1002-B-04-20T-R，封装 Molex 200528-0040，两值并存；4 针 1.0 mm FPC：地、SDA、SCL、+3V3；原理图注 “To SSD1306”）；RP2040 作主机，没有通往主机的中断线（P03） | `prk-pcb:327`、`:73344`；`prk-sch-mcu:7882`、`:7898`、`:7934`、`:3668`、`:10457`、`:11878` | 参考（源码）：main.c:120–131 |
| P18 | I/O 电平与 `GPIO_VREF`；所需 GPIO 数 | 不适用：不接 CM5 的 GPIO，所需 GPIO 0 根。模组的 I/O 电平为 3.3 V（P14）；USB 的 D+、D− 由 RP2040 的 USB PHY 驱动，不经 `GPIO_VREF` | `rp2040-ds` §2.9.1 p.151、§4.1.1.1.1 p.383 | — |
| P19 | 启动协议驱动是否直接适用 | **基本键**：可走启动协议，由 kyto 固件声明。**厂商页键与 Fn（HYPER）**：启动协议下不可用；按 ADR-0051 决策 40、41，HYPER 作有自己物理码的键上报，要报告协议与 krepi 的产品键盘驱动（DB25）。**描述符**：由 kyto 固件定，随附固件的现状见右列。**能否呈现多个接口（含指点接口）**：能，控制器同分立 USB 的 P19（RP2040）。**与开发用 USB 键盘**：接 USB 3.0 口（直连或经一级集线器）时同一驱动路径（基本键） | `usb-hid-1.11` 附录 B.1 p.59、附录 C p.62–63；`usb-hut` §10 p.89；`rp2040-ds` §2.8.3.1.5 表 168 p.135、§2.8.5 p.144；R07、R09 | 参考（源码）：随附固件的 HID 接口协议参数为 `HID_ITF_PROTOCOL_KEYBOARD`，bInterval 5（usb_descriptors.c:187）；报告描述符带 Report ID，含键盘、鼠标、消费者控制与游戏手柄四种报告（:145–150）；另有一个 MNT 的复位接口（:189）；VID 为 pid.codes（:42–43） |
| P20 | 事件产生的位置 | 见下表 | — | — |
| P21 | 与 ADR-0049 的配合 | ① 不适用。② 到达驱动的是 RP1 xHCI 上的 HID 报告，由 xHCI 主机驱动进程与该键盘接口的类驱动进程处理；启动协议下超过 6 个非修饰键或无法确定组合时报 ErrorRollOver；矩阵有每键二极管（P11）。停止键：没有独立停止线，停止键在矩阵中，作为 kyto 固件分配的用法码随报告到达，依赖 RP2040 的固件与 USB 枚举；驱动按配置识别该码，不需要键位表。③ 不适用。④ 在决策 5 的输入路径之内（RP1 xHCI 上的 USB HID，根口直连或经一级集线器）；J3 的 UART 不用 | `koine@ddd65546:docs/decisions/0049-krepi-display-input-connections.md:49–52`、`:61`；`usb-hid-1.11` 附录 C p.62、F.3 p.74；R11 | 研究的判断：只有路径二、三或独立停止线能在 USB 之前读键（`koine@7e2c453f:docs/research/kyto-target/k-keyboard.md:415`）；IRQ 时间戳同分立 USB（`:365`） |
| P22 | krepi 侧所需的驱动与服务 | 见[接口列](#接口列p15p16p22) | R21 | — |

**事件表（P20，R05）。** 目标位置同前两个候选；随附固件是现状（参考（源码）），kyto 固件按 R05 的目标行为写，随附行为与目标不同的写作代价，不作排除。

| 事件 | 目标：键盘一侧 | 目标：krepi 驱动 | 目标：kosmo 服务器 | 随附固件（参考（源码）） | 与目标的差别 |
| --- | --- | --- | --- | --- | --- |
| 按下、释放 | 按物理身份交出 | 交出规范化事件 | — | 键盘一侧按键表换成 HID 用法码后上报，HYPER 层的键送层后的码（matrix.h:98–165；main.c:466–467） | 不是物理身份，写作代价 |
| 重复 | — | — | 产生 | 随附固件中没有看到键盘一侧的重复（main.c 中含 “repeat” 的行只有 5 ms 定时器的声明与调用，:45、:159、:160、:607，与菜单的注释，:461）；HID 规定重复由主机实现（`usb-hid-1.11` 附录 C p.62） | 无 |
| 修饰键 | 交出按住状态 | — | 施加 | 作键码上报（matrix.h 中的 KEY_LEFTSHIFT 等） | 无 |
| Fn（HYPER）与层 | 作有自己物理码的键交出 | 原样交出 | 按住生效，层在服务器解析 | **键盘一侧**解析，HYPER 本身不上报（main.c:446–448、:478–481） | 不同，写作代价；换 kyto 固件后改为按物理码上报 |
| 长按 | — | 只识别保留停止键的长按 | 其余长按 | HYPER+ENTER 按住超过 1000 ms 经 UART 让系统控制器开机（main.c:438–445） | 键盘一侧有长按，写作代价；kyto 固件不做 |
| 取消（停止） | 按物理身份交出 | 保留停止键的长按直通 root supervisor | 短按取消焦点内的作业 | 没有停止键 | 停止键依赖 kyto 固件与 USB 枚举 |
| Shift、Alpha 的锁存与锁定 | 交出按下与释放 | — | 锁存-锁定三态机在服务器 | 随附固件中没有看到锁存 | 无 |

### kyto 固件要做的事

按 ADR-0039 决策 7，只列事项与出处，不写固件代码；固件的外部依赖、路径、验证与写入授权另以 ADR 定（`koine@ddd65546:docs/decisions/0039-kyto-form-families-and-cm5-platform.md:73–76`）。分立 I²C 没有固件，不在本节；它要由 krepi 驱动写入的配置见其 P10、P22。

**分立 USB（RP2040）。**

1. **引导与 flash**：flash 第二阶段引导（256 字节，带 CRC32 校验）要与所选 flash 匹配（`rp2040-ds` §2.8.1 p.130、§2.8.1.3 p.131）；flash 的选型属 PCB。
2. **时钟**：`clk_usb` 须为 48 MHz（`rp2040-ds` §4.1.2.1 p.384）；用 USB 时 `clk_sys` 须比 `clk_usb` 至少快 10 %（勘误 RP2040-E16，p.634）。
3. **USB 设备与 HID**：设备、配置、接口、端点与 HID 描述符；用启动协议时声明启动接口并支持 Set_Protocol，复位后回到非启动协议；支持 Set_Idle 与 Get_Report（`usb-hid-1.11` 附录 C p.62–63、F.3 p.74）；报告协议的描述符与厂商页的码属 K16。
4. **扫描与去抖**：矩阵扫描、去抖算法与数值（开关抖动 ON、OFF 各 ≤5 ms，寿命试验后 ≤10 ms，`choc-d01-spec` §2.1.4 PDF p.2、§2.3.5 PDF p.5）；行列与引脚的分配属 PCB。
5. **报告内容**：只报物理身份，不做重复、不解析 Fn 或层、不判断长按、不做 Shift 与 Alpha 的锁存或锁定（R05；ADR-0051 决策 40）；Fn 作有自己物理码的键上报；用法码由 kyto 固件分配（R07），选码属 K16（不含）；超过报告计数或组合无法确定时报 ErrorRollOver（`usb-hid-1.11` 附录 C p.62、F.3 p.74）。
6. **灯**：只按主机的 Set_Report(Output) 点灯（`usb-hid-1.11` 附录 C p.62；R07）。
7. **挂起与唤醒**：控制器支持挂起、恢复与设备发起的远程恢复；没有 VBUS 检测时分不清断开与挂起（`rp2040-ds` §4.1.2.8.4 p.391）；低功耗用 SLEEP 或 DORMANT（§2.11.2、§2.11.3 p.161）；是否接 VBUS 检测由固件 ADR 与 PCB 定。
8. **勘误**：不用 EP_ABORT（E2）；E5 在 B0、B1 上要软件补救，B2 已修（经一级集线器时相关）；E15 只涉及 VL805 与 Bulk IN（`rp2040-ds` 附录 B p.630–634）。
9. **更新路径**：固件可调用 ROM 的 `_reset_to_usb_boot` 进入 BOOTSEL（`rp2040-ds` 表 168 p.135），或在复位时拉低 QSPI 片选（§2.8.1 p.130），或经 SWD（§2.3.4 p.61）；UF2 要按 4 kB 扇区写满（E14，p.627–628；§2.8.4.2 p.144）。每次写入须负责人授权（ADR-0036 决策 4）。

**模组（RP2040）。** 第 1–3、5–9 项同分立 USB（同一颗 RP2040），另有：

| 项 | 内容 | 依据 |
| --- | --- | --- |
| 扫描 | 6 × 12 矩阵，每键二极管；行脚、列脚见 P09；第 6 行 4 个轨迹球按钮作普通物理键还是作指点按钮，由 kyto 固件与 K12 定 | P09、P11、P13 |
| 上报 | HYPER 作普通物理键上报，不在固件中换键表（与随附固件不同，P07、P20） | R05；ADR-0051 决策 40、41 |
| 背光与灯 | 背光默认关；只在主机命令时置高 GPIO25 并经 LED_DATA 写颜色；关断时置低 GPIO25；不按自己的状态点灯 | P12、P29、P30；R07 |
| 引导与写入 | 写入经 USB 引导程序（按 PROG 或经 picotool）或 J61 的 SWD；每次写入须负责人授权（ADR-0036 决策 4） | P10 |
| 不用的接口 | J3 的 UART 与 J1、J4 的 I²C 外设不在 kyto 的用途内（UART 不在决策 5 之内） | P03 |
| 工具链 | Rust：embassy-rp 0.10.0、rp2040-hal 0.12.0（推理）；外部依赖、路径与验证另以 ADR 定 | `crate-embassy-rp`；`crate-rp2040-hal`；ADR-0039 决策 7 |

## D3：交期、样件到位条件与配合项

### 渠道（P23）

CP-2 的数值只作比较输入，不作承诺；D5 之前不重查，ADR 引用查询日期（e00-t01 的 R25）。查询日期都是 2026-11-18（America/Los_Angeles），表中的取页时间写 UTC。页面以通用浏览器 User-Agent 或 curl 取得（各目录的 `access.txt` 照记），不带 Cookie 与个人信息，没有登录、建账户、询价或索样，也没有填写到货通知；副本放在项目组工件目录 `kyto/0.1-e00-t04/sources/` 下各自的新目录，各目录有访问记录与 `SHA256SUMS`。TCA8418 的第三个渠道（`cp2-owner-rtwr`）除外：负责人在自己的 Safari 中打印为 PDF（第 57 批），不登录、不询价；目录中只有这份 PDF，没有访问记录与 `SHA256SUMS`，SHA-256 写在表中；页眉印本地时间，取页时间按 PDF 的创建时间折算为 UTC（见页首“写法”中保存页面的一条）。页面没写的写“未知”。分立方案按零件写渠道（R25）。

**开关 CPG135001D01（两个分立方案共用）。** 制造商一侧：`kailh.com` 英文产品页写包装 1 bag 1000 PCS、1 CTN 6000 PCS，注意事项写 “Please order with the n (integer) times of the MOQ”，MOQ 的数值未写，未知（`choc-d01-en:324`、`:332`、`:418`）。`kailhswitch.com` 上另一个 PG1350 料号（D03）的页面写 “Small order acceptable: 4,000 pieces”（`choc-d03-ks:218`），不是本料号的页面，不作本料号的最小订购量。

| 渠道 | 料号 | 单价 | 库存状态 | 最小订购量 | 标称交期 | 取页时间（UTC） | 保存副本与 SHA-256 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| LCSC（`cp2-lcsc-choc-d01`） | C400229（MPN CPG135001D01，品牌 Kailh） | 0.6488–1.3352 美元；数量阶梯：1 只 1.3352，10 只 1.0546，30 只 0.9143，100 只 0.7755，500 只 0.6925，1,000 只 0.6488（页面数据 productPriceList，`:71`） | 页面数据 stockNumber 5 | 页面数据 minBuyNumber 1；整盒 minPacketNumber 1000（minPacketUnit Box） | 未知（页面未写） | 2026-11-18 22:28:33 | `cp2-lcsc-20261118/C400229.html`；`86b2fff102121a082cadbf0ffd6f4c7b40f2d2b370b245c531c6b2101c03cbce` |
| Adafruit（`cp2-ada-5113`） | Product ID 5113，“Kailh CHOC Low Profile Red Linear Key Switches - 10-pack”；页面的 Datasheet 链接文件名为 `CHOC+keyswitch_Kailh-CPG135001D01_C400229.pdf`（`:997`） | 每包 10 只：1–9 包 11.95 美元，10–99 包 10.76 美元，100 包起 9.56 美元（`:177`、`:886–897`） | 44 in stock（`:179`、`:1202`） | 页面未写最小订购量；按 10 只一包出售 | 未知（页面未写） | 2026-11-18 22:23:41 | `cp2-kailh-choc-retail-20261118/adafruit-5113.html`；`e14f33181b1764e86de096b2d0499f8443cb68e5ea3f5243698fc714fdb18b74` |

单价按币种与包装分列：计算 11.95 ÷ 10 约为 1.20 美元每只（1–9 包），9.56 ÷ 10 约为 0.96 美元每只（100 包起）。Adafruit 5113 与 Kailh 料号的对应只按其 Datasheet 链接的文件名照录，不另推断；该页写的键程公差与制造商不同（[两值并存](#两值并存与资料中的不一致)），渠道页面只用于 CP-2，不作参数出处。keeb.io、Mechboards、The Thocc Exchange 与 The Pi Hut 的 Choc 页面拒绝脚本访问，没有取值（`screen-tries`）；它们不在负责人第 57 批的保存清单之内。

**控制器 RP2040（分立 USB）。** 制造商一侧：数据手册表 638 写 7″ 卷 500 颗 SC0914(7) 建议零售价 400.00 美元，13″ 卷 3,400 颗 SC0914(13) 2,380.00 美元，Minimal Order Quantity 写 “1+ pcs / Bulk”，价格为发布时、不含税；Equivalent price per chip 一列写每颗 0.80 美元与 0.70 美元（`rp2040-ds` 附录 C p.636）。

| 渠道 | 料号 | 单价 | 库存状态 | 最小订购量 | 标称交期 | 取页时间（UTC） | 保存副本与 SHA-256 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| LCSC（`cp2-lcsc-rp2040`） | C2040（MPN RP2040，品牌 Raspberry Pi） | 0.7317–1.0968 美元；数量阶梯：1 颗 1.0968，10 颗 1.0092，30 颗 0.9266，100 颗 0.8639，500 颗 0.7450，1,000 颗 0.7317（页面数据 productPriceList，`:71`） | 页面数据 stockNumber 75813 | 页面数据 minBuyNumber 1；整卷 minPacketNumber 3400（minPacketUnit Reel） | 未知（页面未写） | 2026-11-18 22:28:33 | `cp2-lcsc-20261118/C2040.html`；`2bf27ff85728937bb1c92a8c415bcde9b4fad812a0ccaffae8eeb8d98e8a0034` |
| Rapid Electronics（`cp2-rapid-rp2040`） | 订货号 75-1197，MPN RP2040 | 0.514 英镑（1 件起）、0.510 英镑（5 件起），不含增值税 | “Despatched same day - 138 in stock”（页面数据 AvailableStock 138，`:1412`） | 1（页面数据 MinSalesQty 1、InMultiple 1，`:1412`） | 页面写 Additional quantity lead time 7 days（页面数据 LeadTimeCalDays 7，`:1412`） | 2026-11-18 22:28:46 | `cp2-rp2040-20261118/rapid-75-1197.html`；`950e9ab110396b508100b33afddb0fedefffb4e205678daf4e2c79c3a89cac3d` |
| Kubii（`cp2-kubii-rp2040`） | Reference SC090801 | 0.60 欧元（含增值税；原价 1.20 欧元） | In stock，2410 Items（`:2499–2500`） | 未知（数量选项 1、500、3400） | 未知 | 2026-11-18 22:28:48 | `cp2-rp2040-20261118/kubii-rp2040.html`；`319a46c48c2ea6e4cbe183d676b6294a789c8c72c5cf21d5bbdbfc4f9ead9d00` |
| Adafruit（`cp2-ada-rp2040`） | Product ID 5041 | 1.00 美元 | 四个选项都写 No longer stocked（`:876`） | 未知 | 未知 | 2026-11-18 22:28:49 | `cp2-rp2040-20261118/adafruit-5041.html`；`84f900a4ab2e74a31a7caf377bbe721a27e3805b29ba3d5c669c0905496f0dd4` |

单价区间按币种分列，不换算：美元 0.7317–1.0968（LCSC）、1.00（Adafruit，不再供货）；英镑 0.510–0.514（Rapid，不含增值税）；欧元 0.60（Kubii，含增值税）。The Pi Hut 的 RP2040 页面这次返回人机验证页（HTTP 403），没有取值（`cp2-rp2040-20261118/access.txt`）。flash 与晶振不在本表（属 PCB）。

**扫描芯片 TCA8418（分立 I²C）。** 制造商即渠道（TI 官网网店）。产品页的订货数据写两个料号的分档单价，baseQuantity “1ku”，packageQuantity 3000，packageCarrier “LARGE T&R”，marketingStatusDescription “ACTIVE”（`tca8418-page:2923`）。

| 渠道 | 料号 | 单价 | 库存状态 | 最小订购量 | 标称交期 | 取页时间（UTC） | 保存副本与 SHA-256 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| TI 官网网店（`cp2-ti-rtwr`；分档单价取 `tca8418-page`） | TCA8418RTWR（“Same as: TCA8418RTWR.A”，只能按前者订购，`:871–875`） | 0.682–1.528 美元：1–99 个 1.528，100–249 个 1.262，250–999 个 0.906，1,000 个起 0.682（`tca8418-page:2923`）；料号页结构化数据 price 0.682（`cp2-ti-rtwr:136`），即 1,000 个起的价格 | 结构化数据 availability 为 InStock（`:138`）；库存数量：未知（页面写 Log in to view inventory，`:999`）；页面有 Limit 一栏，为保护设计评估的样品采购、库存增加后取消（`:924`、`:929`），数值：未知 | 未知（页面写 Package qty 3,000、LARGE T&R，`:1429`；另写 custom reel 可选，`:1761`；未写最小量） | 未知（页面未写） | 料号页 2026-11-18 23:00:35；产品页 23:00:28 | `cp2-ti-tca8418-20261118/part-details-TCA8418RTWR.html`；`c7e095d955b7f43827f72f53bd428397ba919c5bf7b13d1df71b92b26fa2a0b8`。产品页 `ti-tca8418-20261118/product-TCA8418.html`；`2cfd30195bfd674d40b3fada8132d49657080333d4b2e84699a9a1002b37aaaf` |
| TI 官网网店（`cp2-ti-rtwrg4`；分档单价取 `tca8418-page`） | TCA8418RTWRG4（“Same as: TCA8418RTWRG4.A”，`:871`） | 0.784–1.756 美元：1–99 个 1.756，100–249 个 1.45，250–999 个 1.042，1,000 个起 0.784（`tca8418-page:2923`）；料号页 price 0.784（`cp2-ti-rtwrg4:136`） | 结构化数据 availability 为 OutOfStock（`:138`）；其余同上 | 未知（同上） | 未知 | 2026-11-18 23:00:35 | `cp2-ti-tca8418-20261118/part-details-TCA8418RTWRG4.html`；`282772777ad8c8473091f92e63a131d90bb6b997c89f20a78b2c1fc168d59ae5` |
| DigiKey（`cp2-owner-rtwr`；负责人保存，第 57 批） | TCA8418RTWR（DigiKey 料号 296-25223-1-ND 剪带、296-25223-2-ND 卷带、296-25223-6-ND Digi-Reel，`cp2-owner-rtwr` p.1） | 剪带与 Digi-Reel：1 个 1.93 美元，10 个 1.419，25 个 1.2912，100 个 1.1513，250 个 1.08448，500 个 1.04422，1,000 个 1.04346（Digi-Reel 另加 7 美元卷盘费）；卷带：3,000 个 0.97012，6,000 个 0.95008，9,000 个 0.94005（p.2） | In-Stock: 15,535（p.2）；Part Status Active（p.3） | 未知（剪带的价格阶梯从 1 个起；卷带从 3,000 个起，p.2；Manufacturer Standard Package 3,000，p.5） | Manufacturer Standard Lead Time 26 Weeks（p.1） | 2026-11-19 04:42:24（页眉印 11/18/26 下午8:42） | `cp2-owner-tca8418rtwr/`（目录中唯一的 PDF，5 页）；`eabb6ab97e102f1722be1a938b70d95c2d06889fbc554fa971a1d04534ff19cb` |

单价区间：TI 网店 0.682–1.756 美元（两个料号，按数量分档；样件数量所在的 1–99 个一档为 1.528 与 1.756 美元）；DigiKey 0.94005–1.93 美元（剪带与 Digi-Reel 1 个 1.93 至 1,000 个 1.04346；卷带 3,000 个起 0.97012 至 9,000 个 0.94005）。与 E00/T01 于 2026-11-15 保存的料号页相比，TI 两个料号的价格与库存状态相同，只作参照。Mouser 产品页（HTTP 200，正文 “Access to this page has been denied.”）、DigiKey 检索页（HTTP 403）、Arrow 产品页（HTTP/2 连接出错）与 LCSC 检索页（只有站点检索外壳）没有取值，没有绕过网站的防护（`cp2-tca8418-distributor-tries-20261118/access.txt`）；第三行是负责人第 57 批在自己的浏览器中保存的第二个渠道。CP-2 的“≥1 个渠道”已由前两行满足。

**模组 MNT Pocket Reform Keyboard PCB 2.0。** R25 的“未找到公开渠道”写法对本件不适用：制造商自己的商店页公开出售。

| 渠道 | 件 | 单价 | 库存状态 | 最小订购量 | 标称交期 | 取页时间（UTC） | 保存副本与 SHA-256 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MNT Research Shop（制造商，`prk-shop`） | MNT Pocket Reform Keyboard PCB 2.0 | PCB 39.00 欧元（`:322–326`，priceCurrency EUR）；开关另加 30.00 欧元（Red Pro、White、Brown，`:311–313`）；键帽另加 30.00 欧元（`:317`）；计算：都选时为 39 + 30 + 30 = 99 欧元；是否含税与运费：未知 | 有货：`schema.org/InStock`（`:330`） | 数量框 `min="1"`（`:334`） | 未知（页面未写） | 2026-11-18 23:47:28 | `mnt-pocket-kbd-shop-20261118/shop-pcb-2-0.html`；`8f09a7b21616fd9e1265a482dde2b24441b2385e6af265170023ff77e79eeea5` |
| 同上（相关产品一栏，只作样件参考） | MNT Pocket Reform Keyboard USB-C Adapter | 19.00 欧元（`:229–234`） | 未知（未取该产品页） | 未知 | 未知 | 同上 | 同上 |

### 停产、限购与运输限制（P24）

只写有出处的项；替代件与生命周期的判断不写（R25，DB08）。

| 零件或候选 | 停产与生产期限 | 限购与运输限制 | 出处 |
| --- | --- | --- | --- |
| RP2040（分立 USB；模组的控制器） | 制造商预计至少生产到 2041 年 1 月（“We expect RP2040 to remain in production until at least January 2041.”，数据手册与产品简介两处同句；是预期，不是承诺） | 限购：无出处；运输限制：无出处。数据手册写 RP2040 为 MSL1，存放于 30 °C、85 % RH 以下 | `rp2040-ds` 附录 C p.636、§5.2 p.609；`rp2040-brief` p.3 |
| TCA8418（分立 I²C） | 产品页状态 ACTIVE（`<meta name="status" content="ACTIVE">`）；附录列 4 个料号均为 Active（10-Nov-2025）。生产期限：无出处。TCA8418RTWRG4 的 OutOfStock 是库存，不是生命周期状态 | 限购：TI 网店页有 Limit 一栏，数值未知。运输限制：无出处；料号页另列出口分类 US ECCN EAR99（注 “For reference only”），不是限制。湿敏等级 Level-2-260C-1 YEAR | `tca8418-page:115`、`:2923`；`tca8418-ds` 附录 PDF p.46；`cp2-ti-rtwr:929`、`:1343–1345` |
| CPG135001D01（两个分立方案） | 生产期限：无出处（LCSC 页面数据没有停产标记，不作生命周期的出处） | 限购：无出处；运输限制：无出处。规格书写建议贮存期限约 6 个月，期满后端子上锡仍须良好（§1.5）；高温高湿与腐蚀性气体下不得保管，长期保存不开箱（§4.2 注 3） | `choc-d01-spec` §1.5 PDF p.2、§4.2 PDF p.6 |
| MNT Pocket Reform Keyboard（模组） | 停产或生产期限：无出处。商店页写 2026-04-28 之后订购、尚未发货的整机自动带 2.0 版（`prk-shop:158`），不是停产信息 | 限购：无出处；运输限制：无出处（模组不含电池） | `prk-shop` |

### 样件到位条件（P25）

三个候选的样件采购都须负责人按 TS-11 授权，写在选型 ADR 中（D5）；要写固件的候选，固件写入另须负责人逐次授权（ADR-0036 决策 4，R25）。建议的数量按 DB20：样件在 Pi 5 与 CM5IO 上分别记录（`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:268`）。开箱核对项按 CP-2：型号、数量、外观、随附资料。

| 候选 | 建议数量与理由 | 到位条件与另需的件 | 开箱核对项 | 出处 |
| --- | --- | --- | --- | --- |
| 分立 USB | RP2040 2 颗起：Pi 5 与 CM5IO 各接 1 块键盘板，分别记录（DB20）；LCSC 与 Rapid 都可单颗购买。开关：每块键盘板的键数由以后的布局定，计算为 2 × 键数，键数未知；查询时 LCSC 只有 5 只，Adafruit 按 10 只一包、44 包有货（计算：至多 440 只）；另建议多取 1 包作手焊与手感试验（规格书给出手焊条件，§4.1） | 两种零件都没有 PCB 不能上电：键盘板、flash 与 12 MHz 晶振属 kyto 目标全集「屏幕与键盘模块原型」（不含），样件到位只是零件到货；固件的外部依赖、路径、验证与写入授权的 ADR 在 kyto 加固件代码之前（决策 7），样件要作为键盘工作须先写入固件，每次写入须负责人授权（ADR-0036 决策 4） | 型号：RP2040 封装第 3 行印 “RP2-B2” 加 YY/WW（经一级集线器时要 B2，见 P16 的勘误 E5）；开关的壳体顶面印 “Kailh”（外形图俯视图，读图），包装标签的格式：未知。数量。外观：开关的两个触点端子、中心柱与两个定位柱不弯不断，按杆能回弹；RP2040 的引脚无损。随附资料：两家制造商的资料都没有列随附物，未知 | `rp2040-ds` §5.1.3 表 612 p.609；`choc-d01-spec` §4.1 PDF p.6、PDF p.1 俯视图、底视图；`cp2-lcsc-choc-d01`；`cp2-ada-5113:179`；R25 |
| 分立 I²C | TCA8418 2 颗：Pi 5 与 CM5IO 各接 1 块试验板，分别记录（DB20）；TI 网店的样品采购有 Limit（数值未知，P23）。开关同分立 USB；计算（只作量级）：按一颗 TCA8418 的上限 80 键、两块板各一套，至多 160 只 | 要一块装 TCA8418 与开关的试验板才能上电，该板属「屏幕与键盘模块原型」（不含）；没有固件，不涉及固件写入授权 | 型号（器件标记 PZ418；包装标签的料号）；数量；外观（WQFN 引脚与底部散热焊盘无损）；随附资料：未知。开关同分立 USB | `tca8418-ds` 附录 PDF p.46、引脚图 p.3；R25 |
| 模组 | 2 块（带开关与键帽）：Pi 5 与 CM5IO 各 1 块，分别记录（DB20）。开关建议茶轴（Brown，设计文件所写的 CPG135001D02）或白轴（White），二者有 Kailh 的规格书；Red Pro 没有开关制造商的资料（P08）。是否加购商店相关产品一栏的 USB-C Adapter，留给负责人（它的接线与 3.3 V 来源：未知） | 有货（P23）。模组没有 USB-C 插座与稳压器：首次上电要一根接 J2 的 JST-SH 4 针 USB 线，并由外部经 J3 或 J61 的 1 脚供 +3.3 V（P14、P27）。可先用出厂固件、不写固件；只接 USB 与 3.3 V、不接 MNT 系统控制器的 UART 时随附固件的行为：未知（随附固件按系统控制器报告的电源状态决定背光，参考（源码）main.c:162–176）。换 kyto 固件时每次写入须负责人授权 | 型号（商店页名 MNT Pocket Reform Keyboard PCB 2.0，SKU `PKBD-PCBA-V2`）；数量；外观（所选的开关与键帽）；随附资料（“1x MNT Pocket Reform Keyboard (populated)”）；板上丝印的版本，以及 J2、J3、J61 的位置（P27）与 U12 的位置（正面 (169.3, 49.15)，计算，`prk-pcb:26896`）与设计文件 V1.5-R1 对照（P01） | `prk-shop:123`、`:125`、`:133–143`、`:186`；`prk-pcb:1168`、`:834`、`:28848` |

### 结构配合项（P26）

供 kyto 目标全集「键帽与按键机构」与翻盖形态提案 `kyto/0.1/M00/T02` 取作输入（R26）。只写标称值与出处，不写实测值；分立方案的键距与整体外形写“不适用”（R04）。开关的尺寸取规格书 PDF p.1 的外形图（版次 A0，2017.03.31，单位 mm，比例 1:1）；未注公差（标题栏）：L ≤5 为 ±0.10，5 < L ≤10 为 ±0.15，10 < L ≤30 为 ±0.20，L >30 为 ±0.30，角度 ±2°。模组所用的开关为 CPG135001D02（版次 A0）或 D03（版次 B）。D01 与 D02 的外形图标注相同（读图）；D03 另有不同：俯视图竖向内尺寸 13.60（D01、D02 为 13.80），底视图 `LED hole 5.3*3.25`（D01、D02 为 `5*3.15`）并另标 4.20、5.22，P.C.B Layout 为 3−ø1.20（D01、D02 为 2−ø1.20），多出的一孔距中心列 4.20、距中心行 5.22，侧视图另标 1.70（都读图）。下表模组列的“同左”指 D02（Brown），选 White（D03）时按上句。

| 项 | 两个分立方案（开关 CPG135001D01） | 模组 MNT Pocket Reform Keyboard | 出处 |
| --- | --- | --- | --- |
| 开关的安装方式 | 通孔焊在 PCB 上；制造商英文产品页写 “Please use the thickness 1.6mm PCB”；底面有中心柱 ø3.20、两个定位柱 2−ø1.80（中心距 11.00）与两个触点端子 ①、②（读图）；`kailhswitch.com` 产品页另写 “Switch mount: Plate mount”，外形图没有板厚与板的开孔尺寸，板安装的条件：未知。焊接：浸焊预热 110 °C 以下、60 s 以内，助焊剂不超过 PCB 厚度的 1/2，焊锡 260 ± 5 °C、5 s 以内，至多 2 次；手焊两值并存；焊后不得用溶剂清洗，不得在顶部加负荷，PCB 不得叠放 | 开关通孔焊在模组 PCB 上（封装 `keyswitches:PG1350`），开关为焊接、不是热插拔；开关一级同左 | 左：`choc-d01-spec` PDF p.1 底视图、§4.1、§4.2 PDF p.6；`choc-d01-en:414`；`choc-d01-ks:228`。右：`prk-pcb:16654`；`prk-shop:128` |
| 开孔 | 板上的孔（P.C.B Layout，Pattern Side，读图）：中心孔 ø3.40；定位柱孔 2−ø1.90，在中心列上，中心距 11.00；触点孔 2−ø1.20，一个在中心行上、距中心 5.90，另一个距中心行 5.00、距中心列 3.80（两个在中心的同一侧）；LED 位在中心行的另一侧、距中心 4.70。外壳或键帽一侧的开孔属键帽与按键机构 | 模组 PCB 已开好，64 个开关都用封装 `keyswitches:PG1350`。孔位与左列相同，坐标轴差 90°（计算，取 SW1 的焊盘：定位孔 (±5.5, 0)、中心孔 (0, 0)、触点孔 (0, 5.9) 与 (−5, 3.8)）。孔径两值并存：封装为中心孔 3.429、定位孔 2−1.7018（非金属化）、触点孔钻孔 2−1.27，与左列开关制造商开孔图的 ø3.40、2−ø1.90、2−ø1.20 不同；开关定位柱为 2−ø1.80（读图，见上行），与 1.7018 孔的配合本提案不判断。封装没有 D03 开孔图多出的第三个 ø1.20 孔；商店仍可选 White，D03 装在这块板上是否受影响：未知 | 左：`choc-d01-spec` PDF p.1 P.C.B Layout；`choc-d02-spec`、`choc-d03-spec` PDF p.1。右：`prk-pcb:16654`、`:16907–16942` |
| 键距 | 不适用（键盘矩阵与 PCB 不在本任务，见不含） | 水平与竖直都是 15.5 mm（PCB 的尺寸标注 “15.5000 mm”，两处）；制造商写开关比通常排得更近，普通的 Choc 键帽装不下（“regular Choc keycaps won't fit, as the key switches are closer together than usual”） | `prk-pcb:79422`、`:79818`；`prk-shop:154` |
| 键程 | 全行程 3.0 +0/−0.5 mm；导通行程 1.5 ± 0.5 mm | 茶轴、白轴同左；Red Pro：未知 | `choc-d01-spec`、`choc-d02-spec`、`choc-d03-spec` §2.2.1 PDF p.3 |
| 键帽的安装接口 | 按杆顶面有两个矩形（俯视图标 2−3.00 与 2−1.20，中心距 5.70，读图）；是孔还是凸柱，图上未注明，未知。制造商写这一系列要配套的键帽与 PCB，没有传统机械键盘开关的十字轴（“compatible keycaps and PCB”；“don't have the traditional mechanical keyboard switch-compatible cross stem”）；D03 页写键帽接口 “inspired by Kailh switch but the two types are not compatible”。按压强度 30 N 15 s 无异常；拉拔强度 ≥50 N | 同左；MNT 键帽：黑色透光 ABS+PU、激光雕刻、1U，由 FKcaps 生产；键帽的图纸与高度：未知 | 左：`choc-d01-spec` PDF p.1 俯视图、§2.2.2、§2.2.3 PDF p.3；`choc-d02-ks:220`；`choc-d03-ks:218`。右：`prk-shop:151` |
| 开关与板的固定方式 | 两个触点端子的焊点，加中心柱与两个定位柱插入 PCB 孔；侧视图画有下壳两侧的卡扣，另标 1.30 与 14.50，所指的面图上没有注明，本提案不解读 | 同左 | `choc-d01-spec` PDF p.1 侧视图、底视图 |
| 外形与厚度 | 开关本体：上壳 15.00 × 15.00，下壳 13.80 × 13.80（读图）；高度见[合盖压键的输入](#合盖压键的输入p33)。整体外形与厚度：不适用（键盘矩阵与 PCB 不在本任务，见不含） | 开关一级对 D02 同左，D03 见本节首段；PCB 宽 194.4 mm（Dwgs.User 层的尺寸标注），外包高 114.3 mm（计算，取 Edge.Cuts），板框不是矩形，见下段；商店页写 19.5 cm × 11.5 cm；板厚 1.6 mm（设计文件字段）；**整体厚度：未知**（制造商没给） | 左：`choc-d01-spec` PDF p.1 俯视图、底视图。右：`prk-pcb:79602`、`:78737–79138`、`:6`；`prk-shop:172` |
| 安装方式与所需空间 | 不适用（键盘矩阵与 PCB 不在本任务，见不含） | 在 MNT Pocket Reform 中，键盘用六颗 M2×4 盘头螺钉装在下半壳上，其上是 1.2 mm 厚的铝制键盘框（作键盘、轨迹球与 OLED 的面框，属整机，不随模组）；PCB 有 6 个 M2 孔（H1–H6，2.2 mm，带焊盘）与 4 个轨迹球固定孔（H7–H10） | `prk-hw:105`、`:216`；`prk-pcb:20053`、`:20171`、`:20289`、`:20407`、`:31183`、`:41788`、`:41509` |

计算与读图（不进上表的标称）：开关外形图的 15.00、13.80、2−3.00、2−1.20、5.70、11.00、ø3.20、2−ø1.80 与开孔图各值都是图上的标注（读图）。模组的 Edge.Cuts（`prk-pcb:78737–79138`）范围为 x 50.5–244.9、y 41.0–155.3，即 194.4 × 114.3 mm（计算）；Dwgs.User 层另有一处 “114.0000 mm” 的尺寸标注，量的是 x 91–205 的水平距离（`:79722–79757`），不是板高。板框不是矩形（PCB 绝对坐标，单位 mm，计算）：主体 x 50.5–244.9、y 50.4–131.0（高 80.6），上沿在 x 59.3–85.4 与 x 210.0–236.1 两段内缩到 y 51.4；上沿凸出 x 104.3–191.2，到 y 41.0；凸出两侧各一个小凸耳 x 94.3–104.3 与 x 191.2–201.2，到 y 45.0（J3、J2 在其上，`:78818`、`:79028`）；下沿凸出 x 98.45–196.95，到 y 155.3；板框内有圆孔，圆心（147.7, 139.55），半径 11.36、直径 22.7（`:78807`），范围 y 128.2–150.9、x 136.3–159.1，跨主体下沿（y 131.0）与下沿凸出，在轨迹球固定孔 H7–H10 之间（四孔的中心为（147.7, 139.9））；各转角为 1 mm 的斜角。以外包左上角（50.5, 41.0）为原点，H1（2.6, 12.0）、H2（191.9, 12.0）、H3（2.6, 87.5）、H4（192.0, 87.5）、H5（55.3, 111.8）、H6（139.1, 111.8），单位 mm（计算：`prk-pcb` 各孔的坐标）。Dwgs.User 层另有竖向尺寸标注 80.8（`:79530`，两点 (243.2, 131.2)–(243.2, 50.4)）与 80.5（`:79566`，(66, 50.5)–(66, 131)），与 Edge.Cuts 算出的主体高 80.6 不同，所标两点不都在板框上（两值并存）；“2.6000 mm” 两处都是竖向距离：`:79710` 为 H1 的 y 53.0 到主体上沿 y 50.4，`:79782` 为 y 131.2 到 y 128.6（按 Edge.Cuts 与 H3 的 y 128.5 算，H3 到主体下沿为 2.5，计算）。

### 接口连接器（P27）

两个分立方案：不适用（键盘矩阵与 PCB 不在本任务，见不含）。模组：

| 连接器 | 型号或类型与针数 | 信号组 | 位置（PCB 绝对坐标，计算；减去（50.5, 41.0）即 P26 所用的原点） | 出处 |
| --- | --- | --- | --- | --- |
| J2（丝印 USB） | JST SM04B-SRSS-TB，4 针 1.0 mm | +5V（只供背光）、D−、D+、地 | 正面（196.5, 49.2）；所在凸耳的板边为 y 45.0，距离 4.2 mm（计算，取封装原点） | `prk-sch-mcu:7244`、`:7296`；`prk-pcb:1168` |
| J3（丝印 SYS） | JST SM04B-SRSS-TB，4 针 | +3V3（输入）、UART_RX、UART_TX、地；kyto 只用 +3V3 与地 | 正面（99.0, 49.2） | `prk-sch-mcu:7344`；`prk-pcb:834` |
| J61（丝印 SWD） | JST SM04B-SRSS-TB，4 针 | +3V3、SWC、地、SWD | 正面（125.0, 49.2） | `prk-sch-mcu:10357`；`prk-pcb:28848` |
| J4（AUX） | 原理图料号 XFCN F1002-B-04-20T-R；封装 Molex 200528-0040（两值并存）；4 针 1.0 mm FPC | 地、SDA、SCL、+3V3（原理图注 “To SSD1306”） | 正面（187.1, 46.9） | `prk-sch-mcu:7882`、`:7898`、`:7934`、`:3668`；`prk-pcb:327` |
| J1（传感器座） | Hirose FH12-6S-0.5SH，6 针 0.5 mm FPC | 地、MT、SDA、SCL、空、+3V3（原理图注针序对轨迹球传感器是镜像的） | 背面（128.3, 151.9） | `prk-sch-mcu:10152`、`:10207`、`:3721`；`prk-pcb:73344` |
| 线缆或 FPC 的弯折要求 | 未知（制造商没写）；MNT 整机用两根 8 cm 的 4 针 JST-SH 线把 USB 与 UART 穿过铰链接到主板 | — | — | `prk-hw:74` |

没有矩阵行列、背光使能或中断的引出（P09、P30）。核心的键盘连接器在 K16 定（0.3 门冻结），不在本任务（R26）。

### krepi 配合项（P28）

引用 P15–P22，不另写（R26）：

| 项 | 分立 USB | 分立 I²C | 模组 |
| --- | --- | --- | --- |
| 接口（P15） | RP1 xHCI 上的 USB HID（全速），根口直连或经一级集线器 | RP1 的 I²C 加一根 RP1 GPIO 中断，或 I²C 轮询 | 同分立 USB |
| 端口与总线（P16–P18） | 一个 USB 3.0 口的 USB 2.0 线对，或一级集线器的一口；与翻盖一个对外口合计 2 个 | 不占根口；地址 0x34（固定），至 1 MHz；引脚 2–4 根 | 同分立 USB，经 J2；另由载板供 +3.3 V 与地 |
| 驱动（P19、P22） | xHCI 主机驱动与 HID 类驱动、启动协议键盘、一级集线器（krepi 0.2）；产品键盘驱动（报告协议，R35） | RP1 I²C 与 GPIO 中断、I²C 键盘驱动、键号到用法码的配置 | 同分立 USB |
| 固件（P10） | kyto 自写（决策 7） | 无 | kyto 自写，替换随附固件（决策 7） |
| 与开发用 USB 键盘（P19） | 同一驱动路径（基本键） | 不同 | 同一驱动路径（基本键） |
| ADR-0049 决策 5（P21） | 句内 | 句内 | 句内；J3 的 UART 不用 |

### 合盖压键的输入（P33）

供翻盖形态提案 `kyto/0.1/M00/T02` 定合盖时键帽与屏幕之间的间隙；合盖间隙与限位不在本任务（任务行不含；K06、K07 的翻盖部分在翻盖 0.4，`koine@ddd65546:plans/kyto-target-scope.md:714–715`）。“开关安装面”取开关底面，即通孔焊在 PCB 上时的 PCB 上表面（`choc-d01-en:414`）；以板（plate）安装时的支承面另列一行。尺寸都取自外形图的侧视图（`choc-d01-spec` PDF p.1 侧视图；侧视图横放：按杆在左，引脚在右），D02、D03 的侧视图在这些标注上相同（`choc-d02-spec`、`choc-d03-spec` PDF p.1，读图）。

| 项 | 两个分立方案（mm） | 模组（mm） | 出处 | 计算或读图 |
| --- | --- | --- | --- | --- |
| 开关的触发（导通）行程 | 1.5 ± 0.5 | 茶轴、白轴 1.5 ± 0.5；Red Pro 未知 | `choc-d01-spec` §2.2.1 PDF p.3（Pre Travel）、PDF p.1 Specification 第 6 条（Conduction travel）；`choc-d02-spec`、`choc-d03-spec` §2.2.1 PDF p.3、PDF p.1 第 7 条 | — |
| 开关的全行程 | 3.0 +0/−0.5 | 茶轴、白轴同左；Red Pro 未知 | 同上；外形图第 7 条（D01）、第 8 条（D02、D03） | — |
| 壳体顶面在开关安装面以上 | 5.00 | 同左 | 同上侧视图 | 读图（标注 5.00） |
| 壳体最高处在开关安装面以上 | 5.50 | 同左 | 同上 | 计算：5.00 + 0.50（两值都读图） |
| 按杆顶在开关安装面以上（自由位置） | 8.00 | 同左 | 同上 | 计算：5.00 + 3.00（按杆高出壳体顶面 3.00，读图）；校核：2.20 + 5.80 = 8.00（两值都读图），两路相同 |
| 按杆顶在导通时 | 6.0–7.0 | 茶轴、白轴同左 | — | 计算：8.00 − (1.5 ± 0.5) |
| 按杆顶在全行程时 | 5.0–5.5 | 茶轴、白轴同左 | — | 计算：8.00 − (3.0 +0/−0.5) |
| 凸缘下表面在开关安装面以上（板安装时的支承面） | 2.20 | 同左 | 同上 | 读图；凸缘厚 0.80（读图），凸缘上表面计算为 2.20 + 0.80 = 3.00 |
| 按杆顶在凸缘下表面以上（板安装时） | 5.80 | 同左 | 同上 | 读图 |
| 引脚伸出开关安装面以下 | 3.00 与 2.65 | 3.00 与 2.65；D03 另标 1.70（所指的面图上没有注明） | 同上 | 读图；PCB 厚 1.6（`choc-d01-en:414`） |
| 键帽顶面到开关安装面 | 不适用（键帽设计不在本任务，见不含）：开关制造商没有为该开关给出配套键帽（`kailh.com` 产品中心的分类中没有键帽，`kailhswitch.com` 的 sitemap 1,058 个地址中含 “keycap” 的只有一条新闻） | **未知**：MNT 没有给出键帽图纸或高度（键帽由 FKcaps 生产） | 左：`choc-zh-list`（产品中心菜单）；`ks-sitemap`。右：`prk-shop:151` | — |
| 键帽顶面到模组安装面 | 不适用（不是模组） | **未知**（同上；模组安装面取 PCB 底面时，计算式为 1.6 + 键帽顶面到开关安装面，后者未知） | `prk-pcb:6` | — |
| 模组整体厚度 | 不适用（不是模组） | **未知**（制造商没给；板厚 1.6） | `prk-pcb:6` | — |

合盖压键的读法（不作判断）：合盖时屏幕若压到键帽，键帽被压下的距离达到导通行程就导通；计算：导通行程的下限为 1.5 − 0.5 = 1.0 mm。规格书的力—行程图只标出 operating point 与 reset point，按 R04 不从图上读数。键帽厚度与间隙由键帽设计（不含）与翻盖形态提案定。计算值的公差未合成，不写。研究所列的翻盖负例：把停止键或电源键放在合盖时受压的位置（`koine@7e2c453f:docs/research/kyto-target/k-keyboard.md:144`）；本提案不判断受压处（R06）。

### 穿铰链的信号与线数（P34）

只计数，都是计算；两种布局（CM5 在屏幕半边 L-L，或在底座 L-B）的可行性判断与取舍属 `kyto/0.1/M00/T02`（R13）。控制器或扫描芯片与键盘同在底座。

| 布局 | 分立 USB | 分立 I²C | 模组 | 出处 |
| --- | --- | --- | --- | --- |
| CM5 在屏幕半边（L-L），按接口的信号组 | USB 2.0 的 D+、D− 2 根；电源与地至少各 1 根（取 USB 的 VBUS 还是载板的 3.3 V 属 PCB 与电源域设计，不含；W16）；计算：2 + 2 = 4 根起 | SDA、SCL 2 根；INT 1 根（接中断时）或 0 根（轮询时）；RESET 1 根（主动控制时）或 0 根（在底座一侧经上拉接 VCC）；电源与地至少各 1 根；计算：4–6 根 | J2 的 4 根（+5V、D−、D+、地）加 +3V3 1 根（J3 或 J61 的 1 脚；地与 J2 共用）；UART 两根不接；不要背光时 +5V 可以不接（P30）；计算：4 + 1 = 5 根，不接 +5V 时 4 根 | `cm5-ds` §4.2 表 4 p.21；`tca8418-ds` 引脚表 p.3、§8.5.1 p.21；`koine@ddd65546:docs/decisions/0049-krepi-display-input-connections.md:61`；`prk-pcb:1168`、`:834` |
| 矩阵线一项 | 不适用（键盘矩阵与 PCB 不在本任务） | 不适用（键盘矩阵与 PCB 不在本任务） | 不适用（矩阵不出模组，P09） | P34 |
| 独立停止线 | 另 1 根（若采用） | 另 1 根（若采用） | 无（模组不能，P05） | R11 |
| CM5 在底座（L-B） | 不穿铰链 | 不穿铰链 | 不穿铰链 | R13 |

平台与器件的电气要求（事实，不作判断）：USB 差分线对 90 Ω，“USB 2.0 pairs can’t be P/N swapped”（`cm5-ds` §2.4 p.8）；TCA8418 的 SDA、SCL 须经上拉接 VCC，上拉电阻按 I²C 线的电容选（`tca8418-ds` §8.5.1 p.21），§6.6 的时序以 Cb（一条总线线的总电容）写上升与下降时间，Fast-mode Plus 的输入上升、下降时间上限各 120 ns（§6.6 p.6）；RP1 的 I²C 焊盘要开上拉、限摆率与施密特（`rp1-periph` §3.5.1.3 p.49）。穿铰链的线缆或 FPC 的电容与走线属 PCB 与外壳设计（不含）。对照（制造商）：MNT 的整机把主板放在上半（与屏幕同侧），经铰链走两根 4 针 JST-SH 线（`prk-hw:44`、`:54`、`:74`）。

## 已装背光的模组的代价（ADR-0046，P32）

列入的模组背光已装（64 个 RGB LED），主机能关断（P29），按 ADR-0046 决策 1 列入。决策 3 要写的四项（`koine@ddd65546:docs/decisions/0046-kyto-keyboard-backlight-reading.md:34–38`）：

1. **背光已装**：64 个 OPSCO SK6805-EC15，经负载开关 AP22815 供电（P12）。
2. **关断的方式与出处**：主机经 USB 命令 kyto 固件把 RP2040 的 GPIO25 置低（推理，P29、P30），负载开关 U12 断开 LED 电源；载板切断 J2 的 +5V 也能切断背光而不停键盘（计算）；上电默认为关（计算）（P30）。
3. **关断后背光电路的静态功耗**：只有负载开关一项有数值，ISHDN 0.1 µA 典型、10 µA 最大（VIN 5.0 V）；LED 数据线与 FLG 上拉两支未知（P31）。
4. **只能关断，不能不装**：A27 让 0.3 实例化之前按实测功耗“决定装不装”；取这个模组后背光已装，只能关断，不能不装（决策 3 第 4 项）。

这一代价对任何背光已装的模组都相同，不是候选的参数，不进比较表（R04、P32）。两个分立方案的背光未装，不涉及这一代价；[推荐默认](#推荐默认)不取模组，也不涉及。

## 许可（风险说明）

不入比较表（R04）。模组：原理图与 PCB 为 CERN Open Hardware Licence Version 2 - Strongly Reciprocal，软件与固件除另注外为 GPL 3.0（`prk-readme:9–13`；`prk-lic:1`），随附固件源码标 GPL-3.0-or-later（`prk-fw` matrix.h:2）；kyto 固件按 MIT 自写（决策 7），只读其行为作参考，不抄（R03）。RP2040 数据手册为 CC BY-ND（`rp2040-ds` p.1 colophon）。

## 推荐默认

起草建议，供 D5 取舍（CP-4）：**分立 USB（Kailh CPG135001D01 加 Raspberry Pi RP2040），D5 的选型 ADR 引入 RP2040。**

- **理由**：
  1. 接 RP1 的 USB 3.0 口（直连或经一级集线器）时，基本键走 krepi 0.2 已列的 xHCI 与 HID 启动协议键盘驱动，与开发用 USB 键盘同一驱动路径（P19；`koine@ddd65546:plans/krepi-target-v0.2.md:49`）；分立 I²C 要 RP1 的 I²C 与 GPIO 中断驱动，研究判断路径二的产品键盘驱动更可能落在 krepi 的「产品屏与键盘驱动」（`koine@7e2c453f:docs/research/kyto-target/k-keyboard.md:404`，研究的判断；按 R35 读作 0.6）。
  2. 路径一在翻盖的根口代价小：键盘与翻盖至少一个对外口合计 2 个，不超过 CM5 的两个 USB 3.0 口（计算，P16）；研究所说路径一的代价落在 USB 根口（`koine@7e2c453f:docs/research/kyto-target/k-keyboard.md:375`）；以翻盖只设一个对外口、载板没有其他 USB 设备为前提（C19 未定），在翻盖不必为此加集线器。
  3. 矩阵的排法不受扫描芯片的上限约束：30 个 GPIO 全作矩阵线时最多 225 个交点（计算，P09）；研究推算的翻盖排法 6 × 12 中的 12 超出 TCA8418 的 10 列上限（计算，P09），走路径二甲要排在 8 × 10 之内。
  4. RP2040 能同时呈现多个 USB 接口（P19），DB65 的指点设备预留“由同一键盘控制器报告最省根口”（`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:309`，推荐默认）只在有控制器的路径上成立；指点接口的预留属 K12（不含）。生产期限：RP2040 有制造商的预期（至少到 2041 年 1 月，P24），TCA8418 只有 ACTIVE 状态；模组整板的期限无出处，其控制器同为 RP2040，这一条不区分分立 USB 与模组。
  5. 背光未装，没有 ADR-0046 决策 3 第 4 项的代价（A27 仍可在 0.3 实例化之前按实测功耗决定装不装）；Fn 由 kyto 固件按物理码上报，与 ADR-0051 决策 40、41 一致（P20），不必先替换随附固件的层逻辑。
  6. 研究的判断：研究倾向两族同走控制器路径（`research-v3` :1173，DB85；按 R12 只作理由，不作约束）。横握键盘提案的推荐默认也是 RP2040 作 USB HID 控制器（`koine@ddd65546:docs/proposals/kyto-keyboard-landscape.md:516`；那是起草建议，横握的选型 ADR 尚未记录）。
- **代价**：
  - 固件：由 kyto 按决策 7 自写；固件的外部依赖、路径、验证与写入授权的 ADR 在 kyto 加固件代码之前（决策 7）；样件要作为键盘工作须先写入固件，每次写入须负责人授权（ADR-0036 决策 4；P10、P25）。
  - 停止键：在矩阵中时依赖 kyto 固件与 USB 枚举；要在 USB 之前可用须走独立停止线（DB23，接法由 D5 与 krepi 定）（P21）。基本层上的独立停止键与它是否落在合盖受压处由以后的布局设计与翻盖形态任务落实（R06）。
  - 启动协议下厂商页键与 Fn 不可用，要报告协议与 krepi 的产品键盘驱动（P19）；HID 的按下与释放是主机比较报告得出的边沿（P20）。
  - 开关：按杆顶在开关安装面以上 8.00 mm（计算），比 Kailh 的笔记本轴高；制造商没有配套键帽（P33）；合盖间隙由翻盖形态提案定。RP2040 的 IOVDD 取 1.8 V 时扫描电平低于开关的额定最小电压 2 V DC（计算，P14），IOVDD 取哪一档由以后的 PCB 与电源域设计定（W16）。
  - 样件只是零件，上电要等「屏幕与键盘模块原型」的 PCB、flash 与晶振（P25）；没有能直接接两块开发板的现成样件。
  - 根口：占 CM5 两个 USB 3.0 口之一（SuperSpeed 线对能否另用：未知，见[平台一侧](#平台一侧)，R18），与一个对外口合计已用尽两个根口；载板上其他 USB 设备或第二个对外口要集线器（C19）。
  - 待机：RP2040 DORMANT 时 DVDD 0.18 mA 典型，TCA8418 为 3 µA 或 10 µA（P14）；条件不同，只作量级比较。
- **改选的条件**：
  - 负责人不愿在嵌入式固件的逐项 ADR 之前定下键盘控制器（ADR-0039 决策 7；K04 首版在 0.2，`koine@ddd65546:plans/kyto-target-scope.md:712`），或 C19 不给键盘留 USB 根口与集线器口时，推荐默认改为分立 I²C（不需要固件，不占根口，P10、P16）；以后的矩阵要排在 8 行 × 10 列之内（P09）。
  - 翻盖形态 ADR 取约 194 × 114 mm 的键盘区，负责人要在原型 PCB 之前有整块的现成键盘样件（DB20），并接受背光已装、只能关断不能不装的代价（ADR-0046 决策 3 第 4 项）时，推荐默认改为模组；它的样件仍要一根 JST-SH 的 USB 线与外部 3.3 V（P25），固件写入另须授权。
  - 翻盖形态提案要更低的合盖高度时，要换开关。本提案只比较了 PG1350 的料号；PG1316 没有找到公开渠道页面（CP-2 不满足），寿命也低于 D01（见[开关的取舍](#开关的取舍)）；换开关须另做含 CP-2 的比较，是否另做由负责人决定，提案合入后的改动只能在 ADR PR 中作为记录负责人决定的一部分（R32）。
- **受影响的判据**：D5（选定的候选、样件清单与引入的微控制器）；D2 的 P16（推荐接 USB 3.0 口的 USB 2.0 线对）与 P22；D3 的 P25（样件数量）、P26、P33 与 P34（「键帽与按键机构」与 `kyto/0.1/M00/T02` 的输入）；D6 中 Keyboard 一行的翻盖部分。推荐默认不与[前提](#前提)相违：决策 7 的情形见前提一节，背光走线与驱动位不适用（R04、R16），现成件不开模（R23），输入路径在 ADR-0049 决策 5 之内（P21）。

## 不在本提案中

- 任务行的“不含”：横握的键盘（`kyto/0.1/E00/T01`）；键帽与按键机构的设计（kyto 目标全集「键帽与按键机构」）；键盘矩阵与扫描电路及 PCB（「屏幕与键盘模块原型」）；键盘控制器固件的编写（外部依赖、路径与验证另以 ADR 定，ADR-0039）；合盖时的限位（「外壳首版」）；键盘驱动（krepi 目标全集 0.2「设备权限、输入与显示」，后移时 0.3「产品屏与键盘驱动」，按 R35 读作 0.2 与 0.6）；样件的采购与首次上电（「样件验收」）。
- 开工记录的“不含”：K16（码表与选码）、K11（矩阵注入）、K12（指点设备预留）、K01 的键位表、K06、K14，C02（引脚分配）、C19（根口分配）；电源键与“关闭触摸”键的路径与码；合盖间隙与两种布局（L-L、L-B）的取舍（`kyto/0.1/M00/T02`）。
- 读法排除的内容：D1 未列的参数，如手感、噪声与工作温度（R04）；厂商页号、码段、各键的码与机器可读码表（R07）；注入板、通道表与测试接口针序，合盖检测与关断电路（R08，W13）；停止键独立线的接法、所接的 GPIO 与 krepi 一侧的合并去重（R11）；替代件与生命周期的判断（R25）；轮询间隔的取值范围（e00-t01 的 R24）；kyto 文档的改写，含 MD-18、MD-25 的两句（D6，R31、R34）；报告协议与设备描述（krepi IF-24，R07 所引 e00-t01 的 R07）；覆盖表与两层印字（R14）；电源域的设计（W16，R22 所引 e00-t01 的 R22）。
- 判据 D4–D6：级 1 的审查报告放项目组工件目录 `kyto/0.1-e00-t04/reviews/`（R27）；负责人选型 ADR 与随它改的 krepi 目标全集两处（R30）；kyto 文档的改写（R31）。
- 候选的初筛与研究底稿：项目组工件目录 `kyto/0.1-e00-t04/research/` 中的底稿是工作底稿，本提案不引用，参数都回到制造商资料（R02）。

## 出处

本地副本都在项目组工件目录 `kyto/0.1-e00-t04/sources/` 下，按下载批次各放一个目录，各目录有 `access.txt` 与 `SHA256SUMS`，未执行；沿用的副本写明所在的目录（`kyto/0.1-e00-t00/sources/`、`kyto/0.1-e00-t01/sources/`）。各表所列副本的 SHA-256 于 2026-11-18 起草时全部复算，与登记值相同。查询日期都是 2026-11-18（America/Los_Angeles）。

### 候选的资料

| id | 类别 | 资料 | 版本或发布日期 | 链接 | 本地副本 | SHA-256 |
| --- | --- | --- | --- | --- | --- | --- |
| `choc-d01-spec` | 制造商 | 东莞市凯华电子有限公司，PG1350 Push Switch 料号 CPG135001D01，规格书与外形图，6 页；各页没有印页码，写 PDF 页号（PDF p.1 外形图，PDF p.2–6 规格） | 外形图标题栏版次 A0（2017.03.31，NEW）；规格页没有版本字段；取页 2026-11-18 22:20:44 UTC | https://www.kailhswitch.com/Content/upload/pdf/201915927/CPG135001D01_-_Red_Linear_Choc.pdf （由 `choc-d01-ks:222` 链接） | `kailhswitch-spec-pdfs-20261118/CPG135001D01_-_Red_Linear_Choc.pdf` | `3c1445245ad46b1193c05c38697fb5e8ec42599516b0a40d03d5003b73417e65` |
| `choc-d01-en` | 制造商 | `kailh.com` 英文产品页 CPG135001D01（规格、包装、焊接与注意事项，另含 Choc 系列概览表；HTML，行号按副本） | 无版本字段；取页 22:19:27 UTC | http://www.kailh.com/en/Products/Ks/CS/321.html | `kailh-en-pages-20261118/CS-321.html` | `1d125fb573b366f9638bd3bf253f96d7b26d3287d301f03c1d26a47dfb421986` |
| `choc-zh-list` | 制造商 | `kailh.com` 中文“Choc矮轴”列表页（HTML；所列规格书链接返回 404） | 无版本字段；取页 22:19:32 UTC | http://www.kailh.com/product/Ms/Choc/ | `kailh-en-pages-20261118/zh-Choc-index.html` | `58233a57ec3371db1e12df80aa12261df35b1e18efeae986662dd3e269400235` |
| `kailh-en-index` | 制造商 | `kailh.com` 英文首页（链接 `https://www.kailhswitch.com/`，`:877`） | 无版本字段；取页 22:32:06 UTC | http://www.kailh.com/en/ | `kailh-en-pages-20261118/en-index.html` | `34bb27951028972ced9a03329af0c4453858d7b53631f4702b82664d7dc34b87` |
| `choc-d01-ks` | 制造商 | `kailhswitch.com` 产品页 “Linear Mechanical Keyboard Switches”（CPG135001D01；HTML） | 无版本字段；取页 22:20:35 UTC | https://www.kailhswitch.com/mechanical-keyboard-switches/low-profile-key-switches/linear-mechanical-keyboard-switches.html | `kailhswitch-pages-20261118/linear-mechanical-keyboard-switches.html` | `de22d0c8b5c5e96d0314b769a0937cc71ae5adc7d745222d3b876a2f567dab04` |
| `choc-d02-ks` | 制造商 | `kailhswitch.com` 产品页 “Tactile Mechanical Keyboard Switches”（CPG135001D02；HTML） | 无版本字段；取页 22:20:35 UTC | https://www.kailhswitch.com/mechanical-keyboard-switches/low-profile-key-switches/tactile-mechanical-keyboard-switches.html | `kailhswitch-pages-20261118/tactile-mechanical-keyboard-switches.html` | `02a2a27f2bffe01579da8f8341f85f3f93ffba7499cde23f19199ca80de7b581` |
| `choc-d03-ks` | 制造商 | `kailhswitch.com` 产品页 “Choc White Switch On Laptop”（CPG135001D03；HTML） | 无版本字段；取页 22:20:34 UTC | https://www.kailhswitch.com/mechanical-keyboard-switches/low-profile-key-switches/choc-white-switch-on-laptop.html | `kailhswitch-pages-20261118/choc-white-switch-on-laptop.html` | `9458e311d980952856a3b348f85dd32db1fe9906906a09853fa2d07f6072c08b` |
| `ks-sitemap` | 制造商（只作配套键帽检索的依据） | `kailhswitch.com` sitemap（XML，1,058 个地址） | 无版本字段；取页 22:29:20 UTC | https://www.kailhswitch.com/sitemap.xml | `kailhswitch-pages-20261118/sitemap.xml` | `fbf54c7ff71f3eb700416f66d69828abe1aa2afde1c58b6da77672bb674405a2` |
| `choc-d02-spec` | 制造商（模组的开关） | 同上制造商，PG1350 Push Switch 料号 CPG135001D02，规格书与外形图，6 页（PDF p.1 外形图：“PG1350 键盘开关(茶轴手感)”） | 外形图版次 A0（2017.03.31）；规格页没有版本字段 | https://www.kailhswitch.com/Content/upload/pdf/201915927/CPG135001D02_-_Brown_Tactile_Choc-(1).pdf | `kailhswitch-spec-pdfs-20261118/CPG135001D02_-_Brown_Tactile_Choc-(1).pdf` | `309afbd30d15dae1607ff522946f5e5af3145478704f9626c97cd8e21a66604e` |
| `choc-d03-spec` | 制造商（模组的开关） | 同上，料号 CPG135001D03（白轴有声），规格书与外形图，7 页 | 外形图版次 B；规格页没有版本字段 | https://www.kailhswitch.com/Content/upload/pdf/201915927/CPG135001D03_-_White_Clicky_Choc.pdf | `kailhswitch-spec-pdfs-20261118/CPG135001D03_-_White_Clicky_Choc.pdf` | `412e6762248f43f1cd4c26ba77aa53088ab92e864a6055b7a5f8b908757dbbc5` |
| `rp2040-ds` | 制造商（官方） | Raspberry Pi Ltd，RP2040 Datasheet，642 页；PDF 页号 = 印刷页码 + 1；文档号 RP-008371-DS-1 只见于跳转后的文件名 | build-date 2025-02-20，build-version 3184e62-clean；修订记录最新 20 February 2025（p.637） | https://datasheets.raspberrypi.com/rp2040/rp2040-datasheet.pdf | 沿用 E00/T01：`kyto/0.1-e00-t01/sources/rpi-rp2040-docs-20261114/rp2040-datasheet.pdf` | `be56fbb75ba0ae9e26558a73c93ac3e75c2ad4e6878d3b6703de2a76d886ea8c` |
| `rp2040-brief` | 制造商（官方） | Raspberry Pi Ltd，RP2040 产品简介；印刷页码与 PDF 页号相同 | 封面印 Published August 2022 | https://datasheets.raspberrypi.com/rp2040/rp2040-product-brief.pdf | 沿用 E00/T01：`kyto/0.1-e00-t01/sources/rpi-rp2040-docs-20261114/rp2040-product-brief.pdf` | `4acb39701b2c3607fbb37c2b5740f1005975019addf02a2c117026f7cf90aff2` |
| `rp2040-hwd` | 制造商（官方；只作参考，PCB 不在本任务） | Raspberry Pi Ltd，Hardware design with RP2040；PDF 页号 = 印刷页码 + 1 | Release 2 | https://datasheets.raspberrypi.com/rp2040/hardware-design-with-rp2040.pdf | 沿用 E00/T01：`kyto/0.1-e00-t01/sources/rpi-rp2040-docs-20261114/hardware-design-with-rp2040.pdf` | `51c4f430153fcdbf3209d9b3b41662c8527ff0150bc25777e3fcd6f5221a1c19` |
| `tca8418-ds` | 制造商 | Texas Instruments，TCA8418 I2C Controlled Keypad Scan IC With Integrated ESD Protection，53 页：正文 p.1–45（印刷页码 = PDF 页号），PDF p.46–52 为封装与订货附录（统一写“附录 PDF p.n”） | SCPS215G，SEPTEMBER 2009 – REVISED JUNE 2018（Rev. G）；附录 Packaging Information 印 10-Nov-2025 | https://www.ti.com/lit/ds/symlink/tca8418.pdf | 沿用 E00/T01：`kyto/0.1-e00-t01/sources/ti-tca8418-20261114/tca8418.pdf`；2026-11-18 23:00:27 UTC 重新下载的 `ti-tca8418-20261118/tca8418.pdf` 与之逐字节相同 | `fdd74a30911f0a92a592be42f5f040600ce41609a1ce5d87b287ce435df6a944` |
| `tca8418-page` | 制造商（只用于 P24 的生命周期状态与 P23 的分档单价） | TI 产品页 TCA8418（HTML，行号按副本） | 无版本字段；页面列 datasheet (Rev. G)，Jun 25, 2018（`:1323`、`:2063`）；取页 23:00:28 UTC | https://www.ti.com/product/TCA8418 | `ti-tca8418-20261118/product-TCA8418.html` | `2cfd30195bfd674d40b3fada8132d49657080333d4b2e84699a9a1002b37aaaf` |
| `prk-shop` | 制造商（兼渠道） | MNT Research Shop，“MNT Pocket Reform Keyboard PCB 2.0” 商店页（HTML，行号按副本） | 无版本字段；取页 23:47:28 UTC | https://shop.mntre.com/products/mnt-pocket-reform-keyboard-pcb-2-0 | `mnt-pocket-kbd-shop-20261118/shop-pcb-2-0.html` | `8f09a7b21616fd9e1265a482dde2b24441b2385e6af265170023ff77e79eeea5` |
| `prk-input` | 制造商 | MNT Pocket Reform Operator Handbook, 2nd Edition，“Input Devices” 页（HTML；商店页 “MNT Pocket Reform Keyboard Manual” 的链接，`prk-shop:200`） | 无版本字段；取页 23:48:41 UTC | https://mntre.com/documentation/pocket-reform-handbook/input.html | `mnt-pocket-kbd-docs-20261118/input.html` | `93216062b54f87df9237ec92adcefb04275188c28172688850bfdc479e8ecf9f` |
| `prk-input-img` | 制造商 | 同页的键位图（PNG，12 × 5 格，只标 HYPER、SUPER、两个 Space、AGR） | 无版本字段；取页 23:50:15 UTC | https://mntre.com/documentation/pocket-reform-handbook/_images/input-pocket-keyboard-special-keys.png | `mnt-pocket-kbd-docs-20261118/input-pocket-keyboard-special-keys.png` | `24d9a2d0187ff87ecdf279625eac9d4360218952cd0a557c64a6ad339756b8d4` |
| `prk-hw` | 制造商 | 同上手册 “Hardware” 页（HTML） | 无版本字段；取页 23:47:32 UTC | https://mntre.com/documentation/pocket-reform-handbook/hardware.html | `mnt-pocket-kbd-docs-20261118/hardware.html` | `4b3e646274a4757ae565052be8aaaf52a7cfafd391ce80b5f799278264a28e59` |
| `prk-sch-pdf-2024` | 制造商（只作对照，不取值） | 手册附的键盘原理图 PDF | PDF 元数据 2024-05-29，早于 V1.5 的提交；取页 23:47:29 UTC | https://mntre.com/documentation/pocket-reform-handbook/_static/schem/pocket-reform-keyboard-kailh-ortho.pdf | `mnt-pocket-kbd-docs-20261118/pocket-reform-keyboard-kailh-ortho.pdf` | `3ab184ece843e6879e551ac6c7fe4e756e8dd09e706b5d0b11b056f929017bae` |
| `prk-readme` | 制造商（设计文件） | reform/pocket-reform@`5f922f6`:README.md（许可，:9–13；下面几行的“同上”指这一仓库与提交） | 提交 `5f922f634af472642099fd18099fe954681db947`（main，提交元数据见 `prk-api-head`） | https://source.mnt.re/reform/pocket-reform | `mnt-pocket-kbd-hw-5f922f6/README.md` | `fce85f526ca3d0e7f94666710a8ffa3777a5661ba3921ee177bb3c6f9fa61f83` |
| `prk-lic` | 制造商（设计文件） | 同上提交:LICENSE（CERN Open Hardware Licence Version 2 - Strongly Reciprocal，:1） | 同上 | 同上 | `mnt-pocket-kbd-hw-5f922f6/LICENSE` | `fcf524999da9e1c9083751983368f7e958dec57511d20db153ce88db94d51e96` |
| `prk-sch-top` | 制造商（设计文件） | 同上提交:pocket-reform-keyboard-kailh-ortho/pocket-reform-keyboard-kailh-ortho.kicad_sch（顶层：64 个开关与 64 个二极管；KiCad 文本格式，行号按副本） | 同上；无标题栏版本字段 | 同上 | `mnt-pocket-kbd-hw-5f922f6/pocket-reform-keyboard-kailh-ortho.kicad_sch` | `34b286c1b4c1530cb7db23779bafaa280778a43a8a35d8e97fb20471b33336ef` |
| `prk-sch-mcu` | 制造商（设计文件） | 同上提交:pocket-reform-keyboard-kailh-ortho/pocket-reform-kbd-mcu.kicad_sch（RP2040、flash、晶振、连接器、负载开关） | 同上 | 同上 | `mnt-pocket-kbd-hw-5f922f6/pocket-reform-kbd-mcu.kicad_sch` | `65a3ea52e084300412fa132ccff0206922cf8998902d066a6df145c24bd849e7` |
| `prk-sch-bl` | 制造商（设计文件） | 同上提交:pocket-reform-keyboard-kailh-ortho/pref-kbd-backlight.kicad_sch（LED 链与电平转换） | 同上 | 同上 | `mnt-pocket-kbd-hw-5f922f6/pref-kbd-backlight.kicad_sch` | `d2dbea0e53fba70926b1c7e353976095c33194a11784a543d056ae6d8fd60cb6` |
| `prk-pcb` | 制造商（设计文件） | 同上提交:pocket-reform-keyboard-kailh-ortho/pocket-reform-keyboard-kailh-ortho.kicad_pcb（焊盘的网名即连接关系；Dwgs.User 层有尺寸标注；行号按副本） | 同上；`(thickness 1.6)`（:6） | 同上 | `mnt-pocket-kbd-hw-5f922f6/pocket-reform-keyboard-kailh-ortho.kicad_pcb` | `58979658ebbb5e08d6a52246a067d0c5b6ef88622b864e08b2b1130ac90c70e7` |
| `prk-letter` | 制造商（设计文件） | 同上提交:pocket-reform-keyboard-lettering/pocket-reform-kbd-lettering-prod-v2.svg（键帽印字，全为路径，没有文字元素；渲染后读图，12 × 5 格） | 同上 | 同上 | `mnt-pocket-kbd-hw-5f922f6/pocket-reform-kbd-lettering-prod-v2.svg` | `c5f1305ccdb03292767ffe365775067bcf9f0230de44d45ee1f71338c34db1e3` |
| `prk-api-commits` | 制造商（仓库元数据） | GitLab API：main 上改动键盘目录的提交列表（最近 `0525803a` 2026-02-27 “kbd1.5: add note in schematic”、`4db83f63` 2026-02-02 “PREF keyboard: V1.5-R1”；JSON） | 取页 2026-11-19 00:02:32 UTC（查询日期 2026-11-18，America/Los_Angeles；见目录 `access.txt`） | https://source.mnt.re/api/v4/projects/39/repository/commits?ref_name=main&path=pocket-reform-keyboard-kailh-ortho&per_page=15 | `mnt-pocket-kbd-hw-5f922f6/api-commits-keyboard-dir.json` | `09a0ccfac16cb6df043067b85e13124a27cab6cf654b8bf7bae6df3cbd7d56de` |
| `prk-api-head` | 制造商（仓库元数据） | GitLab API：提交 `5f922f6` 的元数据（JSON） | 同上 | https://source.mnt.re/api/v4/projects/39/repository/commits/5f922f634af472642099fd18099fe954681db947 | `mnt-pocket-kbd-hw-5f922f6/api-commit-5f922f6.json` | `d43a5ce39ea154f36c94f1318379e62e4296aae5e83fb2c0a426dd91cbeea403` |
| `ap22815` | 制造商（模组负载开关 U12 AP22815AWT-7；按原理图的型号取器件制造商的数据手册） | Diodes Incorporated，AP22815/AP22615 数据手册，17 页；页脚印 “n of 17”，与 PDF 页号相同 | Document number DS41022 Rev. 7-2，August 2026（页脚）；取页 23:53:16 UTC | https://www.diodes.com/datasheet/download/AP22815_615.pdf | `diodes-ap22815-ds-20261118/AP22815_615.pdf` | `275b781c64ec6275cfb7ea48790bf73b5c0d91ce43959d83bd7043e029661ba9` |
| `lv1t34` | 制造商（模组电平转换 U1 SN74LV1T34DCK；只引版本） | Texas Instruments，SN74LV1T34 数据手册 | SCLS743E；取页 23:53:00 UTC | https://www.ti.com/lit/ds/symlink/sn74lv1t34.pdf | `ti-sn74lv1t34-ds-20261118/sn74lv1t34.pdf` | `07c6cf783df4d2762f18760217310ef48174adc9984f791fde64bcd21f13d360` |

**未取得**：

- OPSCO（深圳市奥普斯科光电），SK6805-EC15 规格书（模组的背光 LED）。制造商下载中心列出 “SK6803/05-EC15”（`opsco-dl:246`），但下载要填姓名、手机号码、邮箱与公司名称（`opsco-dl:313–333`），按 R03 不取；副本 `opsco-download-page-20261118/download-index.html`，SHA-256 `5e75a0969cbd0b789561d54cd87145ca335fa7c68e717b0cc915d0a09a17f7de`。LED 的电压、电流、静态电流与背光的标称功耗都写“未知”。
- Kailh Choc “Red Pro”（模组商店的一个开关选项）：Kailh 两个站点已保存的页面中没有这一名称，没有料号与规格书。
- 模组的键帽（由 FKcaps 生产，`prk-shop:151`）的图纸：制造商没有给出，键帽高度“未知”。

### 未列的开关与模组的资料

只用于[开关的取舍](#开关的取舍)、[模组的取舍](#模组的取舍)与[各路径在翻盖中的可行性](#各路径在翻盖中的可行性)，写未列的候选与列入者的差别及未列的理由。E00/T01 的副本在 `kyto/0.1-e00-t01/sources/` 下。

| id | 类别 | 资料 | 链接或 仓库@提交:路径 | 本地副本 | SHA-256 |
| --- | --- | --- | --- | --- | --- |
| `pg1316-ds` | 制造商 | Kailh PG1316 CPG1316S01D02 data sheet（6 页） | https://www.kailhswitch.com/uploads/15927/files/CPG1316S01D02-data-sheet.pdf | `kailhswitch-spec-pdfs-20261118/CPG1316S01D02-data-sheet.pdf` | `33ea4fe0395ac81a69979bd6edb3e5a965d764cbfa33748a22e37facebfe2eac` |
| `pg1425-d03-spec` | 制造商 | Kailh PG1425 CPG142501D03 规格书与外形图（6 页） | https://www.kailhswitch.com/Content/upload/pdf/201915927/CPG142501D03.pdf | `kailhswitch-spec-pdfs-20261118/CPG142501D03.pdf` | `28c283dca023b87cbbd61f851f1a814a52177ccef4a557e8153c51c049d3ec9c` |
| `pg1232-spec` | 制造商 | Kailh PG1232 CPG123201D01 Product Specification（KH-PS1612-54 Rev. A，13 页） | https://www.kailhswitch.com/Content/upload/pdf/201815927/CPG123201D01---SPEC.pdf | `kailhswitch-spec-pdfs-20261118/CPG123201D01---SPEC.pdf` | `0a1d6195d56b4b82cef73a74e432f1920502f0cb79e2ad29a1629b91716d79d3` |
| `pg1353-ds` | 制造商 | Kailh PG1353 CPG1353D01D01-16 data sheet（8 页；不是中文列表页所列的 CPG135301D01–D03） | https://www.kailhswitch.com/uploads/15927/files/CPG1353D01D01-16-data-sheet.pdf | `kailhswitch-spec-pdfs-20261118/CPG1353D01D01-16-data-sheet.pdf` | `f7e38d0356e4571c061c84e4299b03e10ef7c215e39162e7ebd13581c876f8ac` |
| `skqg-spec` | 制造商 | Alps Alpine，SKQGABE010 PRODUCT SPECIFICATIONS（FOR REFERENCE），每页印 DATE：Oct,2025 | https://tech.alpsalpine.com/cms.media/SKQGAB_KQG_719_EN_cc4e10226e.pdf | 沿用 E00/T01：`alps-skqg-docs-20261114/SKQGAB_KQG_719_EN_cc4e10226e.pdf` | `d5dd9a52de250c11caed989273f892be41c7038090a7247aa7431df93a890bd3` |
| `cp2-lcsc-choc-d02`、`cp2-lcsc-choc-d03` | 渠道（只作 D02、D03 的库存对照） | LCSC C400230（CPG135001D02）、C400231（CPG135001D03），页面数据 stockNumber 0；取页 22:28:33 UTC | https://www.lcsc.com/product-detail/C400230.html 、 https://www.lcsc.com/product-detail/C400231.html | `cp2-lcsc-20261118/C400230.html`、`C400231.html` | `47c8d3915492a9b2dc06f7051762e05aaa7217860dda1ad3e098426e37a99391`、`054994d221694a959ce55f11b2ec95f47d9dc59beed494a7d448c663aed93553` |
| `screen-tries` | 访问记录 | 拒绝访问或无响应的制造商与渠道页面（Cherry、Gateron、kailh.net、C&K、keeb.io、Mechboards、The Thocc Exchange、The Pi Hut）的访问记录，没有保存正文 | — | `screen-tries-20261118/access.txt` | `80f230fad3c7fddc03bb8c8aa4c8aa7a89e9142833a01e1bb31767c9f7aabf8e` |
| `kd-basic` | 制造商 | Solder Party，KeebDeck Basic 说明页（HTML） | https://www.solder.party/docs/keebdeck/basic/ | 沿用 E00/T01：`solderparty-keebdeck-docs-20261114/basic.html` | `02607998432f117083ce5a767c020d97b7ff2078d76b8f90d369ee31168a98fc` |
| `kd-basic-dim` | 制造商 | 同上外形尺寸图（PNG）：87.4 mm、67.6 mm | https://www.solder.party/docs/keebdeck/basic/dimensions.png | 沿用 E00/T01：`solderparty-keebdeck-docs-20261114/basic-dimensions.png` | `9e47d97064076dc45bbf732d942f5ed5d3546b8795220faa043bec11a8888d9e` |
| `cp2-lectronz-kd-basic-1118` | 渠道（复查） | Lectronz 产品页 KeebDeck Basic：JSON-LD price 7.0、EUR、OutOfStock（`:115`）；“This item is currently out of stock.”（`:145`）；取页 23:57:55 UTC | https://lectronz.com/products/keebdeck-basic | `cp2-lectronz-keebdeck-20261118/keebdeck-basic.html` | `4162db0501eba3420ca805781993f37f95c1f27537dcede305b3b59d71f2647f` |
| `cardkb-page` | 制造商 | M5Stack，Unit CardKB v1.1 产品文档页（HTML，正文都在第 72 行） | https://docs.m5stack.com/en/unit/cardkb_1.1 | 沿用 E00/T01：`m5stack-cardkb-page-20261115/cardkb_1.1.html` | `e20ce4ef4f4f4df087593e07970aad25ec56e051de92ad84632866456b4a6a7f` |
| `cardkb-man` | 制造商 | M5Stack，Unit CardKB v1.1 User Manual | https://m5stack-doc.oss-cn-shenzhen.aliyuncs.com/806/Unit_CardKB_v1_1_User_Manual_EN.pdf | 沿用 E00/T01：`m5stack-cardkb-v1.1/Unit_CardKB_v1_1_User_Manual_EN.pdf` | `9e9ba13465fde853540b135e4cd64d5e6e0d59d1b4b99ea184b4f9d0378f88e8` |
| `reform-kbd4-shop` | 制造商 | MNT Research Shop，“MNT Reform Keyboard 4.0” 商店页（HTML）；取页 23:52:02 UTC | https://shop.mntre.com/products/mnt-reform-keyboard-40 | `mnt-reform-kbd4-shop-20261118/shop-reform-keyboard-40.html` | `22785516491b8dc55e74627449e653851e9e3a350c8fc1f62ad9d9e55424ba90` |
| `fw16-kbd-readme` | 制造商（设计文件） | FrameworkComputer/InputModules@`8d101b479ea4700ed1b758fd7ba3bd6b5ed75317`:Electrical/Keyboard/README.md；取页 23:55:31 UTC | https://github.com/FrameworkComputer/InputModules | `framework-inputmodules-8d101b4/Electrical_Keyboard_README.md` | `712c74acfa771b8cd15208bef35b66bae8781bae7c35dd956b824104b941a73d` |
| `ppkb-wiki` | 制造商 | PINE64 wiki，“PinePhone (Pro) Keyboard”（HTML）；取页 23:55:15 UTC | https://wiki.pine64.org/wiki/PinePhone_(Pro)_Keyboard | `pine64-ppkb-wiki-20261118/PinePhone_Pro_Keyboard.html` | `3d01ac70c4fad187924ba4bb12ad6fc7271d92586cd7527c9f6004926ef542e9` |
| `opsco-dl` | 制造商（模组背光 LED 的制造商；只作“未取得”的依据） | OPSCO 下载中心页（HTML） | 见 `opsco-download-page-20261118/access.txt` | `opsco-download-page-20261118/download-index.html` | `5e75a0969cbd0b789561d54cd87145ca335fa7c68e717b0cc915d0a09a17f7de` |

### 平台资料与标准

即 e00-t04-sources.tsv 中类别为官方、标准与参考的 5 行；版本与 SHA-256 照该文件，本提案 2026-11-18 复算相同。

| id | 资料 | 版本 | 链接 | 本地副本 | SHA-256 |
| --- | --- | --- | --- | --- | --- |
| `cm5-ds` | Raspberry Pi Compute Module 5 数据手册（官方）；PDF 页号 = 印刷页码 + 1 | Release 3（构建 2026-06-08） | https://datasheets.raspberrypi.com/cm5/cm5-datasheet.pdf | `kyto/0.1-e00-t00/sources/cm5-datasheet/cm5-datasheet.pdf` | `80070fefd8db6e8abc6e146c8b7b5fb318ba129cc1e28826936d547fde79c863` |
| `rp1-periph` | RP1 Peripherals（官方）；PDF 页号 = 印刷页码 + 1 | release 1.1（2023-11-07，b9b6f74-clean） | https://datasheets.raspberrypi.com/rp1/rp1-peripherals.pdf | `kyto/0.1-e00-t00/sources/rp1-peripherals/rp1-peripherals.pdf` | `87fb7b24e8d9add075b849d095a107827610c0409ea194785af624c1ea986c3d` |
| `linux-cm5-dts` | 参考（源码，GPL）：raspberrypi/linux@e9b9343:arch/arm64/boot/dts/broadcom/bcm2712-rpi-cm5.dtsi | 分支 rpi-6.18.y，提交 `e9b9343fc0b606010254bde60d32ef2b17ee13d3` | https://github.com/raspberrypi/linux | `kyto/0.1-e00-t00/sources/linux-cm5-dts/bcm2712-rpi-cm5.dtsi` | `bd97a9e44686112354dfc17e7af54cec6eba67a2afdd06ce7110c838642ec87b` |
| `usb-hid-1.11` | USB-IF，Device Class Definition for HID（标准）；PDF 页号 = 印刷页码 + 10 | Version 1.11（Firmware Specification—5/27/01） | https://www.usb.org/sites/default/files/hid1_11.pdf | `kyto/0.1-e00-t01/sources/usb-hid-1.11/hid1_11.pdf` | `206272dacaf01ff34beda038b8ed59abbb02f028394896345c393bc026795d36` |
| `usb-hut` | USB-IF，HID Usage Tables（标准）；PDF 页号 = 印刷页码 + 1 | Version 1.6（修订记录 January 26, 2025） | https://usb.org/sites/default/files/hut1_6.pdf | `kyto/0.1-e00-t01/sources/usb-hut/hut1_6.pdf` | `c2fbeeacdfdc813cae684d768aa5baf0a29b37216befca3b9218294d25f72c26` |

### 参考（源码）与推理

随附固件的源码只读不抄（R03），只说明随附固件的现状，不计作标称值。

| id | 类别 | 仓库@提交:路径或资料 | 本地副本 | SHA-256 |
| --- | --- | --- | --- | --- |
| `prk-fw` | 参考（源码，GPL-3.0-or-later） | reform/pocket-reform@`5f922f6`:pocket-reform-keyboard-fw/pocket-hid/ 下的 src/main.c、src/matrix.h、src/keyboard.h、src/pins.h、src/leds.c、src/usb_descriptors.c 与 HACKING.md（文中写 main.c、matrix.h 等加行号） | `kyto/0.1-e00-t04/sources/mnt-pocket-kbd-fw-5f922f6/`（文件名中的 `/` 换作 `_`） | main.c `5e2deda7d162a5f745330d1f569eefcde6939ca1bd529c7134c0f337ba3c7617`；matrix.h `95a5b6dbf2781d9bcfc3f0ef4aa2533d34aaf67d01a96777bd4cf2ff07732d9e`；keyboard.h `4d1ea423d30495f631cdfeda529ca509fd61fc796c8a11371720dc35c5432b9a`；pins.h `a56f4c81dfe1e4cac5fc7f7408d2ea058f86e731073fd8280a8d02569eae2d3d`；leds.c `7786ad6698bca30c87fc9e6ba38bd34e6872f61fc8ad146d0202eed756206e00`；usb_descriptors.c `7ca76d093b24c61c46a46186a416f3b412c7526f5119b2aeb4d1aecc79ce15b2`；HACKING.md `08f3e281aeb23b2db7a8ab62c1d0aabf3c3b01414d25ce3eab48e538fa0ea730` |
| `crate-embassy-rp` | 推理（R03） | crates.io 稀疏索引中 embassy-rp 的条目（https://index.crates.io/em/ba/embassy-rp ），第 12 行为 0.10.0，pubtime 2026-03-20，features 含 `rp2040`；E00/T01 于 2026-11-15 08:40:13 UTC 取得 | 沿用 E00/T01：`kyto/0.1-e00-t01/sources/crates-rp2040-20261115/embassy-rp.index.jsonl` | `144aa17df858f12f628bfb48b1ca21680c595669b9d1e3763e87b9ca599c5a5f` |
| `crate-rp2040-hal` | 推理（R03） | crates.io 稀疏索引中 rp2040-hal 的条目（https://index.crates.io/rp/20/rp2040-hal ），第 19 行为 0.12.0，pubtime 2026-02-01；同上 | 沿用 E00/T01：`kyto/0.1-e00-t01/sources/crates-rp2040-20261115/rp2040-hal.index.jsonl` | `6f1f83ca3e6120e6c16daa888478cc4c674f73949640968064342cdbeae47b11` |

### 渠道页面（只用于 CP-2）

| id | 页面 | 链接 | 取页时间（UTC） | 本地副本 | SHA-256 |
| --- | --- | --- | --- | --- | --- |
| `cp2-lcsc-choc-d01` | LCSC 产品页（CPG135001D01） | https://www.lcsc.com/product-detail/C400229.html | 2026-11-18 22:28:33 | `cp2-lcsc-20261118/C400229.html` | `86b2fff102121a082cadbf0ffd6f4c7b40f2d2b370b245c531c6b2101c03cbce` |
| `cp2-ada-5113` | Adafruit 产品页 5113（CPG135001D01 的 10 只装） | https://www.adafruit.com/product/5113 | 2026-11-18 22:23:41 | `cp2-kailh-choc-retail-20261118/adafruit-5113.html` | `e14f33181b1764e86de096b2d0499f8443cb68e5ea3f5243698fc714fdb18b74` |
| `cp2-lcsc-rp2040` | LCSC 产品页（RP2040） | https://www.lcsc.com/product-detail/C2040.html | 2026-11-18 22:28:33 | `cp2-lcsc-20261118/C2040.html` | `2bf27ff85728937bb1c92a8c415bcde9b4fad812a0ccaffae8eeb8d98e8a0034` |
| `cp2-rapid-rp2040` | Rapid Electronics 产品页（RP2040） | https://www.rapidonline.com/raspberry-pi-rp2040-single-75-1197 | 2026-11-18 22:28:46 | `cp2-rp2040-20261118/rapid-75-1197.html` | `950e9ab110396b508100b33afddb0fedefffb4e205678daf4e2c79c3a89cac3d` |
| `cp2-kubii-rp2040` | Kubii 产品页（RP2040） | https://kubii.com/en/micro-controllers/3328-microcontroller-raspberry-pi-rp2040-3272496306509.html | 2026-11-18 22:28:48 | `cp2-rp2040-20261118/kubii-rp2040.html` | `319a46c48c2ea6e4cbe183d676b6294a789c8c72c5cf21d5bbdbfc4f9ead9d00` |
| `cp2-ada-rp2040` | Adafruit 产品页 5041（RP2040） | https://www.adafruit.com/product/5041 | 2026-11-18 22:28:49 | `cp2-rp2040-20261118/adafruit-5041.html` | `84f900a4ab2e74a31a7caf377bbe721a27e3805b29ba3d5c669c0905496f0dd4` |
| `cp2-ti-rtwr` | TI 网店料号页 TCA8418RTWR | https://www.ti.com/product/TCA8418/part-details/TCA8418RTWR | 2026-11-18 23:00:35 | `cp2-ti-tca8418-20261118/part-details-TCA8418RTWR.html` | `c7e095d955b7f43827f72f53bd428397ba919c5bf7b13d1df71b92b26fa2a0b8` |
| `cp2-ti-rtwrg4` | TI 网店料号页 TCA8418RTWRG4 | https://www.ti.com/product/TCA8418/part-details/TCA8418RTWRG4 | 2026-11-18 23:00:35 | `cp2-ti-tca8418-20261118/part-details-TCA8418RTWRG4.html` | `282772777ad8c8473091f92e63a131d90bb6b997c89f20a78b2c1fc168d59ae5` |
| `cp2-owner-rtwr` | DigiKey 产品页 TCA8418RTWR（负责人在自己的浏览器中保存，第 57 批）；5 页，页脚印“第 n/5 页”，与 PDF 页号相同 | https://www.digikey.com/en/products/detail/texas-instruments/TCA8418RTWR/2172843 | 2026-11-19 04:42:24 | `cp2-owner-tca8418rtwr/`（目录中唯一的 PDF） | `eabb6ab97e102f1722be1a938b70d95c2d06889fbc554fa971a1d04534ff19cb` |

`prk-shop`（上表“候选的资料”）即制造商自己的商店页，兼作模组的渠道页。拒绝访问或没有内容、不取值的页面记在 `screen-tries-20261118/access.txt`、`cp2-rp2040-20261118/access.txt` 与 `cp2-tca8418-distributor-tries-20261118/access.txt`，没有作出处。

### 本仓库记录与项目组工件

| id 或位置 | 内容 | 版本 |
| --- | --- | --- |
| [`plans/kyto-0.1.md`](../../plans/kyto-0.1.md) | 任务行（:112）、CP-1–CP-4（:38–41） | `7e2c453f` |
| [开工记录](../../progress/history/kyto/2026-11-18-e00-t04-start.md)、[计划变更记录](../../progress/history/kyto/2026-11-18-e00-t04-md25-plan-change.md) 与 [数据文件](../../progress/data/kyto-0.1/README.md) | 冻结判据、读法 R01–R35、参数 P01–P34、平台与记录出处、文档位置 L1–L9；e00-t01 的读法 | `7e2c453f` |
| [ADR-0039](../decisions/0039-kyto-form-families-and-cm5-platform.md) | 前提（决策 1 :56、3 :63、7 :73–76、8 的 A03 :81 与 A27 :85）；不列为前提的决策 6（:69）；页首注记中 DWC2 主机驱动一句（:19）；三个 USB 根级连接（:46） | `7e2c453f` |
| [ADR-0046](../decisions/0046-kyto-keyboard-backlight-reading.md) | A27 的读法（决策 1–3，:32–38） | `7e2c453f` |
| [ADR-0049](../decisions/0049-krepi-display-input-connections.md) | 决策 2（:47–52）；决策 5 的输入路径（:61） | `7e2c453f` |
| [ADR-0050](../decisions/0050-kyto-dwc2-device-port.md) | 决策 1：DWC2 只作设备（:44–47） | `7e2c453f` |
| [ADR-0051](../decisions/0051-kosmo-display-stack.md) | 决策 40（:701–712）、决策 41（:714–722）：层键、Fn 按住生效、`ModSet` | `7e2c453f` |
| [ADR-0041](../decisions/0041-kyto-long-term-plan.md) | C19（:145）；决策 29（:186）；决策 39（:235）；DB20（:268）；DB25（:271）；DB49（:294）；DB65（:309） | `7e2c453f` |
| [ADR-0033](../decisions/0033-kosmo-long-term-plan.md) | 决策 20：保留键长按经 krepi 驱动（:191） | `7e2c453f` |
| [`plans/krepi-id-migration.md`](../../plans/krepi-id-migration.md) | 负责人 2026-11-09 的已定输入第 2、3 条（:924–925） | `7e2c453f` |
| [`plans/krepi-target-v0.2.md`](../../plans/krepi-target-v0.2.md) 与 [`plans/krepi-target-scope.md`](../../plans/krepi-target-scope.md) | 一层集线器之后的 USB 键盘（v0.2 :37、:49）；「产品屏与键盘驱动」的读法与 IF-04（scope :389、:598） | `7e2c453f` |
| [`plans/kyto-target-scope.md`](../../plans/kyto-target-scope.md) | K04（:712）；K06、K07（:714–715）；krepi 会话关于启动协议后备下停止键的请求（:964） | `7e2c453f` |
| [kyto 0.1 状态](../../progress/projects/kyto-0.1.md) | MD-01：首个实验台的 GPIO17、GPIO27 回环（:91） | `7e2c453f` |
| [`docs/architecture/hardware-platform.md`](../architecture/hardware-platform.md) | CM5 的供电与时序（:29–30）；USB（:34） | `7e2c453f` |
| [`docs/architecture/interfaces.md`](../architecture/interfaces.md) | IF-04（:14）；IF-24（:34） | `7e2c453f` |
| [`docs/proposals/kyto-keyboard-landscape.md`](kyto-keyboard-landscape.md) | 横握键盘提案：KeebDeck Basic 与未列模组的核对（:47、:72、:78–82），路径二乙、三的一行（:93、:94），平台一侧（:249–281），推荐默认（:516） | `7e2c453f` |
| [`docs/research/kyto-target/k-keyboard.md`](../research/kyto-target/k-keyboard.md) | 研究的推算与判断（:144、:345–348、:365、:367、:375、:399、:404、:415、:560）；研究的判断与推算不作标称出处 | `7e2c453f` |
| `kosmo-reply` | 项目组工件目录 `kosmo-long-term-2026-11-08/review/kyto-0039-reply.md`：停止键用法码的推断（:89）；不入库 | SHA-256 `d92a57105e98d29879f1fa7abb961f871ba00103e669f22c5172d6d7413dcedf` |
| `research-v3` | 项目组工件目录 `kyto-long-term-2026-11-11/research/99-synthesis-v3.md`：DB85“研究倾向两族同走控制器路径（K16），由选型决定”（:1173）；不入库 | SHA-256 `5bc200bc11094f380f3c192c81a6731b573537c4e2e6196f7c4417c45983aebf` |
| `dec-53` | 项目组工件目录 `kyto/0.1-line/decisions.md`：第 53 批（:492–520，键盘候选 :499）、第 55 批（:532–549）；即 e00-t04-sources.tsv 的 `dec-53` 一行；不入库 | 登记时的 SHA-256 `8a7de5f3404bb232736556c4fac4682af7fd4be6367f31f7365b18dc72077337`（文件之后又有追加，所引各行未变） |
| `dec-57-59` | 同一文件的第 57 批（:561–579：负责人保存的页面）与第 59 批（:601–607：每份提案 1 个起草代理）；不入库 | 2026-11-18 起草时的 SHA-256 `7053376db89e4d03ef84eeedfb02ef07927e497b95389ece27265e77fe597555` |

## 补充一：超薄翻盖键盘

- **性质**：`kyto/0.1/E00/T04` 批 2 的补充一（[ADR-0095](../decisions/0095-kyto-clamshell-amoled-and-thin-keyboard.md) 决策 3、4、5；[计划变更记录](../../progress/history/kyto/2026-12-13-clamshell-amoled-plan-change.md) 会话推出 2）。按任务行 D1 的补充一句另列 **3 个**超薄翻盖键盘候选（`≤3`）：两个超薄笔记本剪刀脚分立开关方案（`Kailh PG1316S / CPG1316S01D02` 分别配 `Raspberry Pi RP2040` 与 `Texas Instruments TCA8418`）和一个超薄金属穹顶片阵列自配方案（`Snaptron Inc. F08400` 金属穹顶 + 标准 `PNP-08` 片 + 定制面膜 + `Raspberry Pi RP2040`，文中明注 `TCA8418` 同样可用作改选条件）。D1–D3（含翻盖专有项 P33 合盖压键输入与 P34 L-L/L-B 穿铰链信号线数）对 3 个候选同样写齐，交负责人作选型 ADR（D5）的比较输入；选型 ADR 在原提案批 1（3 个候选：`Choc V1` 分立 USB / 分立 I²C 与 `MNT Pocket Reform Keyboard PCB 2.0` 模组）与本补充（3 个超薄候选）合计 **6 个候选**中选定。本节不改原提案批 1 的 YAML 头（`batch: 1`）、[前提](#前提)、[候选](#候选)、[推荐默认](#推荐默认)与其余已合入各节正文（计划变更记录会话推出 2）。本节只比较，不采购，不发询价或索样请求（CP-4）；不写固件代码（不含；ADR-0039 决策 7）；[补充一内的比较与起草建议](#补充一内的比较与起草建议)是起草建议，不是决定。
- **判据与读法**：任务行 `koine@bab79137:plans/kyto-0.1.md:112` 中 D1 补充一与 D2–D3 各句，共用判据 CP-1–CP-4（`koine@bab79137:plans/kyto-0.1.md:38–41`），开工记录冻结的读法 R01–R35（[e00-t04-readings.tsv](../../progress/data/kyto-0.1/e00-t04-readings.tsv)）与参数 P01–P34（[e00-t04-parameters.tsv](../../progress/data/kyto-0.1/e00-t04-parameters.tsv)），以及 ADR-0095 决策 3、4、5（`koine@bab79137:docs/decisions/0095-kyto-clamshell-amoled-and-thin-keyboard.md:73–79`、`:83–89`、`:93–96`）与计划变更记录会话推出 2（`koine@bab79137:progress/history/kyto/2026-12-13-clamshell-amoled-plan-change.md:55`）的改读：
  - **R01**：原提案与补充一各按 CP-1 列 `≤3` 个候选（本节列 3 个超薄翻盖键盘候选，少于 3 个不触发停止条件）；扫描路径仅取 [ADR-0049](../decisions/0049-krepi-display-input-connections.md) 决策 5 输入路径一句之内（路径一：RP1 xHCI 上的 USB HID，根口直连或经一级集线器；路径二甲：RP1 的 I²C 加一根 RP1 GPIO 中断或轮询），不含经 RP1 GPIO 的矩阵扫描（路径三）与 BCM2712 DWC2 口（[ADR-0050](../decisions/0050-kyto-dwc2-device-port.md) 决策 1）。
  - **R02、R03、R04**：复用 `E00/T04` 批 1 已在盘保存的 `pg1316-ds` 与 `pg1425-d03-spec`（`kyto/0.1-e00-t04/sources/kailhswitch-spec-pdfs-20261118/`）、复用 `E00/T01` 补充一已过级 1 审查的 6 份 Snaptron 负责人存页 PDF（`kyto/0.1-e00-t01/sources/dome-owner-20261208/`，对应 `e00-t01-sources.tsv` 第 31–36 行），以及本次新归档的 8 份 `PG1316S` 公开零售/贴片渠道页（`kyto/0.1-e00-t04/sources/cp2-pg1316s-20261213/`）；2026-12-13 已逐份复核上述 16 份技术/渠道资料及项目组决定台账共 17 份本地文件的 `SHA-256` 全部一致（本地复核清单 `kyto/0.1-e00-t04/batch2/verify/sources-sha256.txt`，17/17 OK；`progress/data/kyto-0.1/e00-t04-sources.tsv` 的出处追加留待本提案合入后的批 2 停止记录 PR，TS-06）。控制器 `RP2040` 与扫描芯片 `TCA8418` 的制造商资料与 CP-2 渠道页及平台/标准资料沿用原提案批 1（R02、R17、R25）。本地概念图、超薄键盘评估与 1:1 工程预检图不入库、不作标称出处；零售渠道页仅用于 CP-2 与非标称参考，不作开关/键帽标称参数出处；查不到一律写“未知”，两值并存照录不择一。
  - **R05–R26**：事件归属与 Fn 按 [ADR-0051](../decisions/0051-kosmo-display-stack.md) 决策 40–41（Fn 作有自己物理码的键上报，层在 kosmo 服务器解析，无锁定与锁定灯）；R16 核对固件（决策 7）、背光（A27 与 [ADR-0046](../decisions/0046-kyto-keyboard-backlight-reading.md)：三候选背光均未装，P29–P31 全部写“不适用（背光未装）”）与接口路径（ADR-0049 决策 5）；R23（1.0 之前不开模，键帽与按键垫同，[ADR-0041](../decisions/0041-kyto-long-term-plan.md) 决策 26、DB27）：`PG1316S` 开关与配套键帽均有公开零售现货，不须开模；`Snaptron` 定制面膜（印刷与模切）与定制（非标准尺寸）穹顶阵列片沿用 `E00/T01` 负责人第 160、162 批读法，不算开模、写明定制依赖；R26 逐候选写齐结构配合项（P26，含组件总厚）与合盖压键输入（P33），R13 写齐 L-L 与 L-B 穿铰链信号与线数（P34）。
  - **R27、R33、R35**：本节按级 1 审完合入（R27）；合入后告知 `Krepi 0.1` 会话与 `Kosmo` 会话候选、接口列、R09 启动协议事实与 Fn 上报方式（R33）；krepi 版本按 ADR-0052 决策 25 以条目名读作 0.2 与 0.6（R35）。
- **基线与日期**：本节全部 koine 仓库引文钉 **`koine@bab79137`**（`casxi-lab/koine#1228` 合入后的 `main`）。`PG1316S` 公开零售/贴片渠道页的查询日期为 **2026-12-13**（America/Los_Angeles），取页时间写 UTC（`2026-12-13 11:13:13` 至 `11:13:22 UTC`，见 `cp2-pg1316s-20261213/access.txt`）；复用的 `pg1316-ds` 与 `pg1425-d03-spec` 原取页时间为 `2026-11-18 22:20:44–22:20:45 UTC`，复用的 6 份 Snaptron PDF 为负责人于 `2026-12-10 00:55–00:56`（America/Los_Angeles，即 `2026-12-10 08:55–08:56 UTC`）在 Safari 中存页；原提案的平台、标准、`RP2040` 与 `TCA8418` 资料与 CP-2（查询日期 2026-11-18）按 R25 沿用不重查。
- **写法**：同本提案开头的“写法”一条（“标称”“参考（源码）”“计算”“读图”“推理”“两值并存”）。金额按币种分列、不换算，统一以币种代码 `USD`、`EUR` 书写。与原提案批 1 分立 USB / 分立 I²C 相同的控制器、扫描芯片或平台格写“同原提案分立 USB/I²C 的 Pxx”并标所在节，不重抄出处；涉及新开关/穹顶的电气额定、机械尺寸、CP-2、P26、P33、P34 均逐格写齐原始出处。`pg1316-ds` 各页未印页码，记作 `PDF p.1`–`PDF p.6`；外形图尺寸按视图写“读图”，图上未以文字注明的基准面照实标明不猜测。第三方零售页列出的键帽尺寸或说明仅作非标称渠道参考，不进标称列。
- **用途**：D5 翻盖键盘选型 ADR 的比较输入。[补充一的接口列](#补充一的接口列p15p16p22)供 D5 核对候选落在 ADR-0049 决策 5 的输入路径之内（R21）。D3 的[结构配合项与组件总厚](#补充一的结构配合项与组件总厚p26)、[合盖压键输入](#补充一的合盖压键输入p33)与[穿铰链信号与线数](#补充一的穿铰链信号与线数p34)写成翻盖形态提案 `kyto/0.1/M00/T02` 可直接取作输入的表（R13、R26），支撑 Clamshell-A/B（L-B）与 Clamshell-C（L-L）三套 6.67″ 翻盖构型。本节合入后由会话告知 `Krepi 0.1` 与 `Kosmo` 会话（R33）。
- **负责人的决定与落点**（原文与题面在项目组工件目录 `kyto/0.1-line/decisions.md`，见[补充一所引的本仓库记录与项目组工件](#补充一所引的本仓库记录与项目组工件)的 `dec-160-162`、`dec-186-188`；已定的不重议）：

| 批次 | 所选或所答（摘要） | 本节的落点 |
| --- | --- | --- |
| 第 53 批（`dec-53`，`:499`） | 分立方案的控制器与扫描芯片取 `RP2040`（路径一）与 `TCA8418`（路径二甲） | 补充甲、补充丙沿用 `RP2040`，补充乙沿用 `TCA8418`，与原提案批 1 分立方案仅差按键件 |
| 第 160、162 批（`dec-160-162`，`:1757`、`:1777`） | 面膜的印刷与模切不算 ADR-0041 决策 26 的“开模”；定制（非标准尺寸）的穹顶阵列片与面膜同读、亦不算开模，须写明定制依赖 | 沿用于补充丙的 R23 核对（P08、P26、改选条件） |
| 第 186 批题 2（`dec-186-188`，`:2003`） | 选非推荐项：同步评估比 Choc 矮轴更薄/更小键距的翻盖键盘（如超薄笔记本轴或穹顶片），视结果决定是否重开 `E00/T04` 补候选 | 促成超薄键盘评估与本节补充一的设立 |
| 第 187 批（`dec-186-188`，`:2013`） | 自由文本“好的，可以按你说的做吧”，正式确认 `ADR-0095` 同步重开 `E00/T04` 增设超薄翻盖键盘补充一（`≤3`：`PG1316S` 分立 + `Snaptron` 穹顶片阵列）并更新 `M00/T02` D1 | 锁定本节 3 个候选范围，P26/P33/P34 面向 `M00/T02` Clamshell-A/B/C 输出输入表 |
| 第 188 批（`dec-186-188`，`:2022–2023`） | 一次批齐 `ADR-0095` 及两份补充的代理预算上限与 `M00/T01` TS-18 顺让 | 确立本节批 2 推进边界与级 1 评审配置（`koine@bab79137:docs/decisions/0095-kyto-clamshell-amoled-and-thin-keyboard.md:30–32`） |

### 补充一所查的范围与未取的件

筛选规则：改读后的 R01（翻盖紧凑 QWERTY、数学键在 Fn 层，超薄笔记本剪刀脚分立方案与超薄金属穹顶片阵列，`≤3` 个候选）；R03（参数取自制造商公开资料，不需账户、保密协议、询价或索样；渠道页面仅用于 CP-2 与非标称参考）；R16（固件按决策 7、背光按 A27 与 ADR-0046、接口在 ADR-0049 决策 5 之内且不接 DWC2）；R23（1.0 之前不开模，键帽与按键垫同；印刷/模切面膜与定制穹顶阵列片按第 160、162 批不算开模）。所查范围即下表所列，不是超薄键盘的全部市场。

| 范围 | 所见 | 结果 | 出处 |
| --- | --- | --- | --- |
| Kailh 超薄笔记本剪刀脚开关 `PG1316S`（批 1 在盘规格书 + 2026-12-13 公开渠道页） | 官方 6 页规格书与外形图 `CPG1316S01D02`（含导通/全行程、动作力/触感力、20M 次同模板寿命、SMD 焊盘与 LED 窗）；5 家公开开关渠道页（Keycapsss、Modulo、Beekeeb、Holykeebs、JLCPCB `C42372112`）与 3 家配套 `PG1316S` 键帽零售现货页（Modulo、Keycapsss、Holykeebs） | **列入补充甲（配 `RP2040`）与补充乙（配 `TCA8418`）**：补齐批 1 时缺失的公开 CP-2 开关与键帽渠道，同时满足 R03、R16、R23 与 P33 标称触发行程要求 | `pg1316-ds`；`cp2-keycapsss-switch`、`cp2-modulo-switch`、`cp2-beekeeb-switch`、`cp2-holykeebs-switch`、`cp2-jlcpcb-pg1316s`；`cp2-modulo-keycap`、`cp2-keycapsss-keycap`、`cp2-holykeebs-keycap` |
| Snaptron 四腿金属穹顶 F 系列与 Peel-N-Place 片（复用 `E00/T01` 补充一负责人存页 6 份 PDF） | F 系列料号表（Ø6 / 7 / 8.5 / 10 / 12 mm 等）、`F06300`/`F08400`/`F12200` 零件页、Specs 典型规格与 Peel-N-Place 公差页、标准阵列片 `PNP-04`–`PNP-25` 页 | **列入补充丙（`F08400` + `PNP-08` + 定制面膜 + `RP2040`）**：复核全部 6 份 PDF 与 `SHA-256` 一致，作为极致超薄对照；`F06300`/`F12200`、系列页轻力档及 `PNP-06`/`PNP-07`/定制阵列片作同候选内替代 | `snap-f`、`snap-f06300`、`snap-f08400`、`snap-f12200`、`snap-specs`、`snap-pnp` |
| Kailh `PG1425`（X 轴，`CPG142501D03`）、`PG1232`、`PG1353` | 批 1 已存 `CPG142501D03.pdf`（6 页，全行程 2.0 +0/−0.3 mm，导通 1.2 ± 0.3 mm，20M 次）；`CPG142501D02` 404；`PG1232`/`PG1353` 见批 1 | 均不取（见下表） | `pg1425-d03-spec`；`kailhswitch-spec-pdfs-20261118/access.txt`；原提案[开关的取舍](#开关的取舍) |
| 原提案批 1 已收录器件与 `E00/T01` 补充一 `KeebDeck Keyboard` | `Kailh Choc V1`（`CPG135001D01/D02/D03`）与 `MNT Pocket Reform Keyboard PCB 2.0` 已在批 1；`KeebDeck Keyboard`（69 键 6.6 × 7.9 mm 拇指垫） | 不重复或因尺寸/规格不符不取（见下表） | 原提案[候选](#候选)；`koine@bab79137:docs/proposals/kyto-keyboard-landscape.md:597` |
| 其他超薄开关与不合路径（Cherry MX ULP、Gateron、C&K、定制硅胶垫、路径三、DWC2） | Cherry/Gateron/C&K 返回 403 或人机验证无制造商资料；定制硅胶按键垫须开模；路径三与 DWC2 在决策 5 之外 | 均不取（见下表） | `screen-tries`；`koine@bab79137:docs/decisions/0049-krepi-display-input-connections.md:61`；`koine@bab79137:docs/decisions/0050-kyto-dwc2-device-port.md:44–47` |

未取的件或做法，各一句（不占补充一名额）：

| 未取的件或做法 | 规则与理由 | 出处 |
| --- | --- | --- |
| **Kailh `PG1425`（`CPG142501D03`，X 轴）** | 规格书给出 `14.00 × 14.80 mm`（俯视图读图）、操作力 `50 ± 10 gf`、触感力 `60 ± 10 gf`、导通 `1.2 ± 0.3 mm`、全行程 `2.0 +0/−0.3 mm`（外形图第 6 条写 `2.0 ± 0.3 mm`）、寿命 `20,000,000` 次（同模板）；`D02` 规格书 404。未取：同为 20M 次寿命但本体平面尺寸与行程均高于 `PG1316S`（且侧视结构更高），本轮未归档 `PG1425` 的公开 CP-2 开关与键帽渠道页（仅 Modulo 开关页相关栏见 `Kailh X Switch` 简摘，未取产品页） | `pg1425-d03-spec` PDF p.1、§2.2.1 PDF p.3、§2.3.5 PDF p.5；`kailhswitch-spec-pdfs-20261118/access.txt`；`cp2-modulo-switch` |
| **Kailh `Choc V1`（`CPG135001D01/D02/D03`）与 `MNT Pocket Reform Keyboard PCB 2.0`** | 已在原提案批 1 完整列作 3 个候选（D5 选型 ADR 一并权衡）；`Choc V1` 自由按杆顶高 `8.00 mm`（计算），`MNT` 模组宽 `194.4 × 114.3 mm`（计算），不属本节“超薄翻盖键盘”补充范围，不重占名额 | 原提案[候选](#候选)、[合盖压键的输入](#合盖压键的输入p33)；`koine@bab79137:docs/decisions/0095-kyto-clamshell-amoled-and-thin-keyboard.md:48` |
| **Solder Party `KeebDeck Keyboard`** | 虽为现成硅胶按键垫加穹顶片且不开模，但为手持卡片拇指键盘（常规键距 `6.6 × 7.9 mm`，宽 `85.80 mm`），不是翻盖族的紧凑 QWERTY 键盘，且穹顶的力、行程与寿命均未知（无法给 P33 提供触发行程） | `koine@bab79137:docs/proposals/kyto-keyboard-landscape.md:597`、`:634`、`:635`、`:796` |
| **Cherry MX ULP / MX Low Profile** | 制造商多处站点对本机返回 HTTP 403，未取得公开制造商规格书，按 R03 不比较 | 原提案[开关的取舍](#开关的取舍)；`screen-tries` |
| **Gateron 矮轴、C&K 键盘开关、Kailh `PG1232` / `PG1353`** | Gateron 与 C&K 返回 403 或人机验证无制造商资料；`PG1232` 耐久条件不同且无公开渠道；`PG1353` 所列料号规格书 404，均不列入（同原提案批 1） | 原提案[开关的取舍](#开关的取舍)；`screen-tries`；`pg1232-spec`；`pg1353-ds` |
| **定制硅胶按键垫加金属穹顶** | 为自定翻盖布局制作硅胶按键垫须开模，违背 R23（1.0 之前不开模，键帽与按键垫同，ADR-0041 决策 26、DB27），不列 | `koine@bab79137:docs/decisions/0041-kyto-long-term-plan.md:176`、`:272` |
| **经 RP1 GPIO 直接矩阵扫描（路径三）与接 BCM2712 DWC2 口** | 均不在 ADR-0049 决策 5 的输入路径之内，DWC2 在产品上只作设备（ADR-0050 决策 1），按 R01、R16 不列 | `koine@bab79137:docs/decisions/0049-krepi-display-input-connections.md:61`；`koine@bab79137:docs/decisions/0050-kyto-dwc2-device-port.md:44–47` |

### 补充一的候选

| 位 | 候选（制造商与型号） | 类别与路径 | 取它的理由 | 主要代价 |
| --- | --- | --- | --- | --- |
| **补充甲（超薄分立 USB）** | 开关：东莞市凯华电子有限公司（`KAIHUA ELECTRONICS CO.,LTD`；品牌 `Kailh`），`PG1316S`（料号 `CPG1316S01D02`，超薄笔记本剪刀脚开关，茶轴段落，SMD，本体 `13.50 × 13.00 mm`）；控制器：`Raspberry Pi Ltd`，`RP2040`（QFN-56，同原提案分立 USB） | 分立开关方案；路径一（独立控制器作为 USB HID 设备，接 RP1 xHCI 根口或一级集线器） | ADR-0095 决策 3 选定之一，在盘具备 6 页官方规格书与外形图（`pg1316-ds`），给出标称导通行程（`1.3 ± 0.3 mm`）、全行程（`1.80 ± 0.2 mm`）、自由位置高度（读图计算 `3.40 mm`，比批 1 Choc V1 的 `8.00 mm` 低 `4.60 mm`）及带判定条件的 `20,000,000` 次寿命（同 Kailh 试验模板）；2026-12-13 在多家公开零售商核实开关与配套 `PG1316S` 键帽现货（满足 R23 不开模与 CP-2）；`RP2040` 基本键与开发用 USB 键盘同路径（krepi 0.2），翻盖 1 个对外口下不超 2 个 USB 3.0 根口，可呈现多接口，且生产预期至 2041 年 1 月 | **SMD 贴片封装**：0.2/0.3 原型依赖外协回流焊贴片（无法像 Choc V1 通孔手焊），且规格书正文误沿用通孔浸焊模板、**缺失官方回流焊温度曲线与 MSL**（P08、P26）；按压强度（`10 N`）与拉拔强度（`10 N min`）低于 Choc V1（`30 N` / `50 N min`），寿命 `20,000,000` 次低于 Choc V1 的 `70,000,000` 次（同模板）；`RP2040` `IOVDD` 取 `1.8 V` 时低于开关额定最小电压 `2 V DC`（计算，P14）；开关制造商未给配套键帽图纸与高度（P33），零售配套键帽为小众渠道且 `1.5u`/`2u` 偏心、无卫星轴；无键位/矩阵/PCB（不含），须自写 kyto 固件与逐次写入授权（P10、P25），USB 枚举前读不到矩阵键 |
| **补充乙（超薄分立 I²C）** | 开关：同补充甲（`Kailh PG1316S / CPG1316S01D02`）；扫描芯片：`Texas Instruments`，`TCA8418`（WQFN-24，同原提案分立 I²C） | 分立开关方案；路径二甲（I²C 扫描芯片，不需要固件；接 RP1 I²C 加一根 RP1 GPIO 中断，或无中断线时 I²C 轮询） | ADR-0095 决策 3 选定之一，与补充甲共享同一超薄剪刀脚开关与公开开关/键帽渠道，且是本补充中唯一**不需要键盘侧固件、不引入微控制器、不占 USB 根口**的候选（P10、P16）；产品状态 `ACTIVE`，待机电流低（`3 µA` 或 `10 µA` 两值，P14） | 一颗上限 `8 行 × 10 列`（`80` 键），研究推算翻盖 `6 × 12` 排法超出 `10` 列上限须改排为 `8 × 10` 内（P09）；I²C 地址固定 `0x34`；上电须由 krepi 驱动写配置后才扫描；内建不可关闭的键 1/11/21 `CAD_INT` 组合且有勘误无规避办法（P20）；去抖/检出时延手册有几处不同数值（P11）；与开发用 USB 键盘非同一驱动路径（P19）；`VCC` 取 `CM5 GPIO_VREF` 的 `1.8 V` 档时低于开关 `2 V DC` 最小额定（`2.5 V`、`3.3 V` 档在额定内，计算，P14）；兼有补充甲开关一侧的 SMD 回流焊依赖、缺失官方回流焊曲线、`10 N` 机械强度与小众键帽代价 |
| **补充丙（超薄金属穹顶片阵列）** | 穹顶：`Snaptron Inc.`，`F08400`（Ø8.5 mm 四腿金属穹顶，高 `0.61 mm`，`400 g`，贴于标准 Peel-N-Place 片 `PNP-08`；同候选替代 `F06300`/`F12200`、系列页轻力档及 `PNP-06`/`PNP-07` 或定制阵列片）；上覆：定制面膜（印刷与模切，无型号、供方未定）；控制器：`Raspberry Pi Ltd`，`RP2040`（路径一；`TCA8418` 同样可用作改选条件） | 自配做法（超薄金属穹顶片阵列加定制面膜）；路径一（`RP2040` 作 USB HID 设备） | ADR-0095 决策 3 选定之一，作为 ADR-0095 决策 3（`:77`）所定的 `< 3.5 mm` 极致超薄对照：穹顶标称高仅 `0.61 mm`（板面以上标称下限 `≥0.61 mm`，实际组件总厚因胶带与面膜厚未知，留待后续设计与样件实测定）；复用 `E00/T01` 补充一已过级 1 审查的 6 份 Snaptron PDF 与第 160、162 批读法（面膜印刷/模切与定制阵列片均不算开模，满足 R23）；穹顶额定电压低至 **`0.1–50 V DC`**，与 `RP2040`（`1.8/3.3 V`）及改选 `TCA8418`（`1.8/2.5/3.3 V`）全部 I/O 电压档位均在额定内（计算，P14）；键距、布局与 Fn 层数学键印字可由 kyto 自由定义不受小众键帽制约；`RP2040` 同补充甲与原提案推荐默认 | 穹顶**无公开零售渠道**（仅经制造商联系页下单，沿用 `E00/T01` 对 R25 的起草延伸写“未找到公开渠道”，四项 CP-2 未知，选型 ADR 可以不认，P23）；定制面膜无供方与渠道（不询价，CP-4）；**穹顶触发行程与全行程未知**（P08、P33），胶带厚与面膜厚未知（P26、P33）；`F08400` 按键力 `400 g ±10 %`（约 `3.92 N`）较重（轻力档在系列页可选，P08）；寿命 `up to 5,000,000` **判定条件未知**（R04 不跨厂比较）；`PNP-08` 方块 `12.70 mm` 限制无重叠键距 `≥12.70 mm`（更小键距须改用 `PNP-06`/`PNP-07` `9.53 mm` 或定制阵列片）；Specs 页注明仅是一般指引、单件规格须来电（P02）；兼有 `RP2040` 固件与根口代价 |

**补充丙扫描件的说明**：补充丙默认取 `RP2040`（路径一），使补充丙与补充甲、原提案分立 USB 仅差按键件，并避免 `TCA8418` 的 `8 × 10` 矩阵约束。**`TCA8418`（路径二甲）对补充丙同样可用**：补充丙矩阵由 kyto 自排，可排入 `8 × 10` 以内，且 Snaptron 穹顶最小额定电压 `0.1 V DC` 覆盖 `CM5 GPIO_VREF` 全部 `1.8/2.5/3.3 V` 三档；改用 `TCA8418` 见[补充一内的比较与起草建议](#补充一内的比较与起草建议)的改选条件。

**前提核对（对照原提案[前提](#前提)与 R16）**：
- **ADR-0039 决策 7（嵌入式固件）**：补充甲、补充丙使用 `RP2040`（数据手册与 ROM 引导源码公开，外接 QSPI flash，经 USB 引导或 SWD 写入，无随附固件，由 kyto 自写，写入须逐次授权）；补充乙使用 `TCA8418`，不需要固件、不引入微控制器。三者均不与决策 7 相违。
- **ADR-0039 决策 8 的 A27 与 ADR-0046（键盘背光）**：全部 3 个候选的**背光均未装**（P29–P31 全部为“不适用（背光未装）”，不涉及 ADR-0046 决策 3 的 P32 代价）。`PG1316S` 推荐焊盘图中上部居中预留 `LED` 贴装位，不妨碍未来预留；`Snaptron` 另有 `BL` 背光孔系列（P12）。
- **ADR-0039 决策 1（翻盖族：紧凑 QWERTY，数学键在 Fn 层）**：三个分立/自配候选均不在本任务定键数与布局（P04–P07 写“不适用”），Fn 按 ADR-0051 决策 40–41 作独立物理码键上报、层在 kosmo 服务器解析（P20）。
- **ADR-0039 决策 3（CM5 加 kyto 自研载板）**：D2 全部按 CM5 写。
- **ADR-0039 决策 8 的 A03（带触摸时留“关闭触摸”键）**：由以后布局设计定，路径与码不在本任务（e00-t01 的 R06）。
- **ADR-0049 决策 5（输入路径）与 ADR-0050 决策 1（DWC2 只作设备）**：补充甲、补充丙走 RP1 xHCI 上的 USB HID（根口直连或经一级集线器），补充乙走 RP1 的 I²C 加一根 RP1 GPIO 中断或轮询；三者均在决策 5 句内，均不走路径三、不接 DWC2（P15、P21）。

### 补充一的一览

下表只摘录，各格的出处、读图、参考（源码）与计算细节见下文同编号格。

| 项 | 补充甲：`PG1316S + RP2040` | 补充乙：`PG1316S + TCA8418` | 补充丙：`Snaptron F08400 + 定制面膜 + RP2040` |
| --- | --- | --- | --- |
| 路径（P03） | 路径一，RP2040 作 USB HID 设备 | 路径二甲，TCA8418 经 I²C | 路径一，RP2040 作 USB HID 设备（TCA8418 同可用） |
| 键数与布局（P04–P07） | 不适用（键盘矩阵与 PCB 不在本任务，见不含） | 同左 | 同左 |
| 按键件（P08） | `Kailh CPG1316S01D02`：茶轴段落剪刀脚 SMD，导通 `1.3 ± 0.3 mm`，全行程 `1.80 ± 0.2 mm`，动作力 `32 ± 10 gf` / 触感力 `60 ± 10 gf`，寿命 `20,000,000` 次（带判定条件） | 同左 | `Snaptron F08400` 四腿金属穹顶（`PNP-08` 片）+ 定制面膜：`400 g ±10 %`，高度 `0.61 mm`，行程**未知**，寿命 `up to 5,000,000`（判定条件**未知**） |
| 扫描上限（P09） | RP2040：30 个 GPIO，无矩阵上限 | TCA8418：`8 × 10`，至多 80 键 | RP2040：30 个 GPIO，无矩阵上限 |
| 固件（P10） | kyto 自写；USB 引导或 SWD 写入 | **不需要固件** | kyto 自写；USB 引导或 SWD 写入 |
| 背光与灯（P12、P29–P31） | 背光未装（P29–P31 不适用）；焊盘留 LED 位；灯经 HID 输出报告 | 背光未装（P29–P31 不适用）；焊盘留 LED 位；灯经芯片 GPIO 或 RP1 GPIO | 背光未装（P29–P31 不适用）；另有 BL 系列；灯经 HID 输出报告 |
| 供电与扫描电平（P14） | 开关最小 `2 V DC`、`10 µA DC`；`IOVDD` 取 `1.8 V` 时低于 `2 V`（计算），`3.3 V` 在额定内 | 开关同左；`VCC` 取 `1.8 V` 低于 `2 V`，`2.5/3.3 V` 在额定内（计算）；待机 `3 µA` 或 `10 µA` | 穹顶最小 **`0.1 V DC`**、`0.05`（或 `.005`）`mA DC`；`1.8/2.5/3.3 V` 全部在额定内（计算） |
| SoC 一侧与启动协议（P15、P19） | RP1 xHCI USB HID；基本键可走启动协议（同开发路径） | RP1 I²C + GPIO 中断/轮询；启动协议不适用 | 同补充甲 |
| 不开模合规（R23） | 开关与配套键帽均有公开零售现货，不须开模 | 同左 | 目录穹顶/标准片不开模；定制面膜与定制阵列片不算开模（第 160、162 批），供方未定 |
| 渠道 CP-2（P23） | 开关 5 家（Keycapsss `EUR 7.40`/10 颗有货、Modulo `USD 0.75`/颗有货、Beekeeb 衍生 `-01` `USD 3.30`/5 颗有货、Holykeebs 售罄、JLCPCB 缺货）；键帽 3 家现货；RP2040 沿用批 1 | 开关与键帽同左；TCA8418 沿用批 1 | 穹顶未找到公开渠道（联系页下单，R25 延伸）；面膜定制无渠道；RP2040 沿用批 1 |
| 外形与总厚（P26） | 开关 `13.50 × 13.00 mm`（焊盘外包 `14.70 × 14.00 mm`）；整板外形与总厚不适用 | 同左 | 穹顶 Ø8.5 × 高 `0.61 mm`，`PNP-08` 方块 `12.70 mm`；板面以上 `≥0.61 mm`（胶带/面膜厚未知） |
| 合盖压键（P33） | 导通 `1.3 ± 0.3 mm`；自由翼端高 `3.40 mm`（计算）；制造商未给键帽高度（不适用；零售键帽仅作非标称参考） | 同左 | 触发行程**未知**；穹顶高 `0.61 mm`（标称）；胶带/面膜厚**未知**；键帽不适用 |
| 穿铰链（P34） | L-B 不穿；L-L `4 根起`（USB + 电源/地，独立停止线另 1 根） | L-B 不穿；L-L `4–6 根`（I²C + 电源/地 + 可选 INT/RESET，独立停止线另 1 根） | L-B 不穿；L-L `4 根起`（独立停止线另 1 根） |

### 补充一 D1：候选参数

#### 补充一 D1：补充甲（Kailh PG1316S 加 Raspberry Pi RP2040）

控制器 `RP2040` 的各格与原提案[分立 USB](#分立-usbkailh-cpg135001d01-加-raspberry-pi-rp2040) 同编号格相同，下表逐项写齐 `Kailh PG1316S (CPG1316S01D02)` 开关的标称值、出处与与 `RP2040` 的交叉计算。

| 编号 | 参数 | 标称（制造商、官方或标准） | 出处 | 计算、参考或推理（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | **开关**：东莞市凯华电子有限公司（`KAIHUA ELECTRONICS CO.,LTD`；品牌 `Kailh`），料号 **`CPG1316S01D02`**，外形图标题栏名称“PG1316S 开关（茶轴TT=1.80mm）”，规格页页眉 “PG1316S Push Switch 料号: CPG1316S01D02”。渠道另有轻力衍生料号 `CPG1316S01D02-01`（`25 ± 10 gf` / `35 gf`，非 `pg1316-ds` 标称料号）与渠道料号 JLCPCB `C42372112`、Keycapsss `KC10231_35`、Beekeeb `SW9840`（不在制造商资料中，见 P23）。**控制器**：同原提案分立 USB 的 P01（Raspberry Pi Ltd `RP2040`） | `pg1316-ds` PDF p.1 标题栏、PDF p.2–6 页眉；原提案分立 USB 的 P01 | — |
| P02 | 资料 | **开关**：规格书与外形图，同一 PDF 共 6 页（各页未印页码，按 PDF 页号记）：PDF p.1 为外形图与推荐焊盘（标题栏：版次 `A0`、日期 `2021.1.9`、`NEW`，单位 `mm`，比例 `1:1`，页次 `1 OF 1`，绘制 `PanhaoLv`）；PDF p.2–6 为规格正文（无文档号、版本与日期字段）。2026-11-18 自 `kailhswitch.com` 取得，2026-12-13 复核 `SHA-256` 一致；JLCPCB `C42372112` 页面链接同源 PDF 地址。**控制器**：同原提案分立 USB 的 P02（`rp2040-ds` build-date 2025-02-20）。链接、查询日期与 `SHA-256` 见[补充一的出处](#补充一的出处) | `pg1316-ds` PDF p.1 标题栏、PDF p.2–6 页眉；`cp2-jlcpcb-pg1316s:48`；原提案分立 USB 的 P02 | 规格书 §1.6 写外形尺寸 “See outside drawing page 见外形尺寸图”，即 PDF p.1；未另取得 `CPG1316S01D02-01` 的官方规格书 |
| P03 | 类别与路径 | 分立开关方案；路径一：独立控制器（`RP2040`）作为 USB HID 设备，接 RP1 xHCI 根口或一级集线器（ADR-0049 决策 5 之内）。受影响的判据：D1（P04–P14）、D2（P15–P22）、D3（P23–P28、P33、P34）；D5 引入微控制器（R30） | R01；`koine@bab79137:docs/decisions/0049-krepi-display-input-connections.md:61`；`koine@bab79137:docs/decisions/0095-kyto-clamshell-amoled-and-thin-keyboard.md:75` | — |
| P04 | 键数与布局 | 不适用（键盘矩阵与 PCB 不在本任务，见不含） | R01、R04 | — |
| P05 | 取消（停止）键 | 不适用（键盘矩阵与 PCB 不在本任务，见不含）；基本层上的独立停止键由以后的布局设计按 ADR-0041 决策 39（`:235`）落实，停止键与电源键是否落在合盖受压处由 `kyto/0.1/M00/T02` 按合盖间隙判断；独立停止线同原提案分立 USB 的 P05 | R04、R06、R11；`koine@bab79137:docs/decisions/0041-kyto-long-term-plan.md:235`；原提案分立 USB 的 P05 | 同原提案分立 USB 的 P05 |
| P06 | 导航与标准键 | 不适用（键盘矩阵与 PCB 不在本任务，见不含） | R04、R14 | — |
| P07 | Fn 层与数学键 | 不适用（键盘矩阵与 PCB 不在本任务，见不含）。Fn 上报方式见 P19、P20 | R04、R05 | — |
| P08 | 按键开关 | **类型**：按键开关（`Push-on type S.P.S.T`，单刀单掷），茶轴段落剪刀脚（外形图标题栏“PG1316S 开关（茶轴TT=1.80mm）”，Force-Travel-diagram 标出 `tactile point` 与 `operating point`）；**表贴（SMD）安装**（PDF p.1 `PCB HOLES / LAND PATTERN RECOMMENDATION` 给出 `4-2*2` 四角焊盘与 `2-2*1.55` 触点焊盘，另配两非对称定位孔 `ø1.00`、`ø1.20`；注：规格书 §2.2.5/§3.1/§3.2 误沿用通孔浸焊模板、未给出 SMD 回流焊曲线，见[两值并存](#补充一的两值并存与资料中的不一致)）。**键程**：全行程（`Full Travel`）**`1.8 mm ± 0.2`**（外形图第 6 条 `1.80mm±0.2mm`），导通行程（`Pre Travel`）**`1.3 mm ± 0.3`**（外形图第 5 条 `1.3mm±0.3mm`）。**操作力**：动作力（`Operation force`）**`32 ± 10 gf`**，触感力（`Tactile force`）**`60 ± 10 gf`**（§2.2.1；外形图第 3、4 条）。**寿命**：**`20,000,000` 次**（外形图第 7 条 `20,000,000 Cycles`）；判定条件（§2.3.5 `Endurance`）：`D.C. 12V 10mA` 阻性负载；动作速度英文 `1 times / s`、中文“2-3 次/秒”（两值并存）；按力为动作力规格值的上限；试后判据：接触电阻 `≤1 Ω`，触点抖动 `≤10 ms`（中英文一致），动作力变化在初始值 `±30 %` 以内，并满足 `2.1.2`（绝缘电阻）与 `2.2.2`（按压强度）。标准试验状态：`20 ± 2 °C`、`45–85 %` RH（疑义时 `65 ± 5 %` RH）、`86–106 kPa`（§1.7）。**现成件还是须开模**：开关为现成目录件，2026-12-13 在多家公开渠道可购；配套 `PG1316S` 键帽亦有 3 家公开零售渠道现货（Modulo、Keycapsss、Holykeebs，见 P23），**1.0 之前不须开模（R23）**；键帽与按键机构设计不在本任务 | `pg1316-ds` PDF p.1 标题栏/Specification 第 3–7 条/推荐焊盘、§1.1/§1.7 PDF p.2、§2.2.1 PDF p.3、§2.3.5 PDF p.5、§3.1–§3.2 PDF p.6；`cp2-modulo-keycap`；`cp2-keycapsss-keycap`；`cp2-holykeebs-keycap` | 计算（`1 gf = 9.80665 mN`）：动作力 `32 ± 10 gf` 约 `0.31 ± 0.10 N`，触感力 `60 ± 10 gf` 约 `0.59 ± 0.10 N`。同制造商同试验模板比较（R04 允许）：与原提案 `Choc V1 (CPG135001D01)` 耐久条件相同，寿命 `20,000,000` 次低于 Choc V1 的 `70,000,000` 次。**SMD 回流焊依赖**：与 Choc V1 通孔手焊不同，本件 0.2/0.3 打样依赖外协回流焊贴片（JLCPCB 记 `assemblyMode: "furnaceWeld"`，`cp2-jlcpcb-pg1316s:48`），但 `pg1316-ds` 缺官方回流焊曲线与 MSL，属重要代价。渠道上另见 `CPG1316S01D02-01`（`25±10 gf` / `35 gf`），仅作渠道差异注记（见[两值并存](#补充一的两值并存与资料中的不一致)） |
| P09 | 扫描方式 | 同原提案分立 USB 的 P09（`RP2040`，30 个多功能 GPIO，数据手册无矩阵上限；矩阵行列在控制器之外接入：不适用） | 原提案分立 USB 的 P09 | 同原提案分立 USB 的 P09（最多 225 个交点） |
| P10 | 所需的固件 | 同原提案分立 USB 的 P10（`RP2040`，无随附固件，由 kyto 按决策 7 自写；USB 引导或 SWD 写入；固件写入须负责人逐次授权） | 原提案分立 USB 的 P10 | 同原提案分立 USB 的 P10（`embassy-rp` 0.10.0、`rp2040-hal` 0.12.0，推理） |
| P11 | 去抖与多键同按 | **去抖**：在键盘一侧，由 kyto 固件定（固件编写见不含）。**开关一侧**：抖动 `ON ≤5 ms`、`OFF ≤5 ms`（每秒 `3–4` 次，测定回路 `D.C. 10V, 10mA, 10KΩ` 与示波器）；寿命试验后判据 `≤10 ms`。**每键二极管**：不适用（键盘矩阵与 PCB 不在本任务，见不含）。**无鬼键条件、报告容量与溢出**：同原提案分立 USB 的 P11（启动协议 8 字节输入报告、6 个非修饰键，超限报 ErrorRollOver） | `pg1316-ds` §2.1.4 PDF p.2、§2.3.5 PDF p.5；原提案分立 USB 的 P11 | — |
| P12 | 背光与层锁定指示灯 | 背光**未装**；开关本身不带灯（`S.P.S.T`，Circuit Diagram 仅一组触点 `①`–`②`）。开关一级：PDF p.1 `PCB HOLES / LAND PATTERN RECOMMENDATION` 中上部居中标有 `LED` 贴装位（位于 `ø1.20` 定位孔中心线下方 `0.25 mm`），底视图对应位置有宽 `6.00 mm` 的开窗区（读图），不妨碍以后预留背光。能否装、走线、驱动位置与灯的功耗：不适用（键盘矩阵与 PCB 不在本任务，见不含）。**主机控制灯的路径**：同原提案分立 USB 的 P12（经 HID 输出报告，kyto 固件只按主机输出报告点灯，不为 Fn 单列锁定灯，R07；ADR-0051 决策 40 第 3、6 点） | `pg1316-ds` §1.1 PDF p.2、PDF p.1 底视图/推荐焊盘/Circuit Diagram；原提案分立 USB 的 P12 | 读图：底视图顶窗宽 `6.00 mm`，推荐焊盘图中上部居中标 `LED` |
| P29 | 主机能否关断背光 | 不适用（背光未装） | R04、R16 | — |
| P30 | 关断的方式与出处 | 不适用（背光未装） | R04、R16 | — |
| P31 | 关断后的静态功耗 | 不适用（背光未装） | R04、R16 | — |
| P13 | 指点设备 | 不适用（分立方案不带指点设备）；控制器多接口能力见 P19 | R10 | — |
| P14 | 供电与功耗 | **开关**：无源；额定 **`12 VAC/DC max`、`2 VDC min`、`10 mA AC/DC max`、`10 µA DC min`**（外形图第 1 条 `DC12V 10mA`）；接触电阻 `≤200 mΩ`（按力为动作力基准值 2 倍，微电流接触电阻计 `1 kHz, 20 mV, 5–50 mA`）；绝缘电阻 `≥100 MΩ`（`DC 100 V`）；耐压 `AC 100 V` 1 分钟。**控制器 `RP2040` 电源轨、I/O 电平、标称电流与待机电流**：同原提案分立 USB 的 P14（`IOVDD` `1.62–3.63 V`，典型 `1.8 V` 或 `3.3 V`；`USB_VDD` `3.135–3.63 V`，用 USB 须 `3.3 V`；键盘运行时电流未知；BOOTSEL 活动/空闲与 DORMANT `0.18 / 4.2 mA`、SLEEP `0.39 / 4.5 mA` 见原提案） | `pg1316-ds` §1.2、§2.1.1–§2.1.3 PDF p.2、PDF p.1 Specification 第 1–2 条；原提案分立 USB 的 P14 | **与开关最小额定的对照（计算）**：矩阵由 `RP2040` GPIO 扫描，扫描电平即 `IOVDD`。取 `1.8 V` 时扫描电平低于 `PG1316S` 额定最小电压 `2 V DC`（`1.8 < 2`）；取 `3.3 V` 时在额定之内（`2 ≤ 3.3 ≤ 12`）。取哪一档由 PCB 与电源域设计定（W16）；最小额定电流 `10 µA DC` 能否满足属键盘矩阵与扫描电路（不含）。所写标称电流为 `kyto/0.1/E00/T02` 选型 ADR 输入（R22） |

P32 不是候选参数，不进比较表；本候选背光未装，P32 不涉及（R04、R16）。

#### 补充一 D1：补充乙（Kailh PG1316S 加 Texas Instruments TCA8418）

开关的各项（P08，P11 与 P12 中开关的部分，P14 中开关的额定）与补充甲完全相同；扫描芯片 `TCA8418` 的各格与原提案[分立 I²C](#分立-ickailh-cpg135001d01-加-texas-instruments-tca8418) 同编号格相同，下表只写扫描芯片要点与不同之处。

| 编号 | 参数 | 标称（制造商或官方） | 出处 | 计算、参考或推理（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | 开关：同补充甲（`Kailh CPG1316S01D02`）。扫描芯片：同原提案分立 I²C 的 P01（`Texas Instruments TCA8418`，WQFN-24 `RTW`，本体 `4.00 × 4.00 mm`，订货号 `TCA8418RTWR` 等） | 同补充甲；原提案分立 I²C 的 P01 | — |
| P02 | 资料 | 开关：同补充甲（`pg1316-ds`）。扫描芯片：同原提案分立 I²C 的 P02（`tca8418-ds` SCPS215G Rev. G） | 同补充甲；原提案分立 I²C 的 P02 | — |
| P03 | 类别与路径 | 分立开关方案；路径二甲：I²C 扫描芯片，不需要固件；接 RP1 的 I²C 加一根 RP1 GPIO 中断，或无中断线时 I²C 轮询（ADR-0049 决策 5 之内）。受影响的判据：D1（P09–P14）、D2（P15–P22）、D3（P23–P28、P33、P34）；D5 不引入微控制器（R30） | R01；`tca8418-ds` p.1；`koine@bab79137:docs/decisions/0049-krepi-display-input-connections.md:61`；`koine@bab79137:docs/decisions/0095-kyto-clamshell-amoled-and-thin-keyboard.md:76` | — |
| P04–P07 | 键位、停止键、标准键、Fn 层 | 不适用（键盘矩阵与 PCB 不在本任务，见不含）；停止键与 Fn 路径同原提案分立 I²C 的 P05、P07 | R04、R05、R06、R11、R14；原提案分立 I²C 的 P04–P07 | 同原提案分立 I²C 的 P04（研究推算翻盖 60–72 键与 P09 8×10 上限对照） |
| P08 | 按键开关 | 同补充甲的 P08 | 同补充甲 | 同补充甲 |
| P09 | 扫描方式 | 同原提案分立 I²C 的 P09（`TCA8418` 上限 `8 行 × 10 列`、至多 `80` 键，18 根脚，行列固定；矩阵在控制器之外接入：不适用） | 原提案分立 I²C 的 P09 | 同原提案分立 I²C 的 P09（60–72 键 ≤80；`8 × 8` 可排，`6 × 12` 超出 10 列上限须改排） |
| P10 | 所需的固件 | **不需要固件**（路径二甲；上电由 krepi 驱动经 I²C 写寄存器配置后扫描；不涉及固件写入授权），同原提案分立 I²C 的 P10 | 原提案分立 I²C 的 P10 | — |
| P11 | 去抖与多键同按 | 扫描芯片一侧同原提案分立 I²C 的 P11（片内去抖与检出时延多处数值并存，见原提案“去抖与检测时延的原文”表；10 字节 FIFO 与溢出勘误 §8.6.4；无鬼键条件）；每键二极管：不适用 | 原提案分立 I²C 的 P11；`pg1316-ds` §2.1.4 PDF p.2、§2.3.5 PDF p.5 | 对照（不判断）：`PG1316S` 抖动 `ON/OFF ≤5 ms`、寿命后 `≤10 ms`（与 Choc V1 同值），芯片去抖能否覆盖及 krepi 是否二次去抖：未知 |
| P12 | 背光与层锁定指示灯 | 背光**未装**；开关 LED 贴装位同补充甲；走线、驱动位置与功耗：不适用。主机控制层锁定灯的路径同原提案分立 I²C 的 P12（`TCA8418` 未入矩阵的脚作 GPIO 输出，或 RP1 GPIO；不为 Fn 单列锁定灯） | 同补充甲；原提案分立 I²C 的 P12 | 计算：灯每占 1 根 `TCA8418` 脚，矩阵与 GPI 可用脚少 1 根（`18 − n`） |
| P29–P31 | 背光已装的三项 | 不适用（背光未装） | R04、R16 | — |
| P13 | 指点设备 | 不适用（分立方案不带指点设备；不经 USB） | R10 | — |
| P14 | 供电与功耗 | **开关**：同补充甲（额定最小 `2 V DC`、`10 µA DC`）。**`TCA8418`**：同原提案分立 I²C 的 P14（单路 `VCC` `1.65–3.6 V`；按 1 键 `50–153 µA`；待机 `3 µA` 或 `10 µA` 两值；CM5 断电时任何引脚不得加外部电压） | `pg1316-ds` §1.2 PDF p.2；原提案分立 I²C 的 P14 | **与开关最小额定的对照（计算）**：`TCA8418` 行经内部上拉接 `VCC`。`VCC` 取 `CM5 GPIO_VREF` 的 `1.8 V` 档时低于 `PG1316S` 额定最小电压 `2 V DC`（`1.8 < 2`）；取外部 `2.5 V` 或 `3.3 V` 档时在额定之内（`2 ≤ 2.5, 3.3 ≤ 12`）。取哪一档由载板与电源域设计定（W16）；最小额定电流 `10 µA` 能否满足属矩阵与扫描电路（不含）。所写电流为 `E00/T02` 选型 ADR 输入（R22） |

P32 不是候选参数，不进比较表；本候选背光未装，P32 不涉及（R04、R16）。

#### 补充一 D1：补充丙（Snaptron F08400 加定制面膜加 Raspberry Pi RP2040）

穹顶参数直接取自复用并经 2026-12-13 复核 `SHA-256` 一致的 6 份 Snaptron 负责人存页 PDF（`kyto/0.1-e00-t01/sources/dome-owner-20261208/`，`e00-t01-sources.tsv:31–36`）；控制器 `RP2040` 同原提案分立 USB 的同编号格。键盘矩阵、PCB 与面膜设计均属不含（R01、R04）。

**默认穹顶与同候选内的替代。** 三个零件页均为 F 系列四腿无凹点穹顶，`SPST N.O.`，同组电气与抖动额定（`snap-f06300`、`snap-f08400`、`snap-f12200` 各第 1/2 页）：

| 料号 | 直径（Dim. A） | 高度（Dim. C） | 力（Fmax/Force，照原文） | 寿命（Life Cycles） | 标准 Peel-N-Place 片（直径栏、胶带方块边长、胶带材料、每片颗数） | 翻盖键距与选型对照（计算或推理） |
| --- | --- | --- | --- | --- | --- | --- |
| **`F08400`（默认）** | `8.5 mm (0.335″)` | `0.61 mm (0.024″)` | `400g +/- 10% of trip force, typical` | `up to 5,000,000` | `PNP-08`：`8mm (0.315″)`、`12.70 mm (0.500″)`、`PM200`、30 颗；页内料号示例 `PNP-08 (F08400)` | 推理：`8.5 mm` 穹顶与 `12.70 mm` 标准胶带方块均小于翻盖常规紧凑键距（如 `13–15.5 mm`），方块不重叠即可直贴；键距 `< 12.70 mm` 时可改选 `PNP-06`/`PNP-07` 或定制阵列片 |
| `F06300`（替代） | `6 mm (0.236″)` | `0.43 mm (0.017″)` | `300g +/- 30g, typical` | `up to 10,000` | `PNP-06`：`6mm (0.236″)`、`9.53 mm (0.375″)`、`PM100`、30 颗 | 推理：标准片方块 `9.53 mm` 更紧凑，但寿命一项显著最低（同厂页面可比）；需 6 mm 且高寿命时可选系列页 `F06085`–`F06180` |
| `F12200`（替代） | `12 mm (0.472″)` | `0.58 mm (0.023″)` | `200g +/- 30g, typical` | `up to 5,000,000` | `PNP-12`：`12mm (0.472″)`、`19.05 mm (0.750″)`、`PM200`、20 颗 | 推理：力最轻（`200 g`）且寿命同 `F08400`，但标准片方块 `19.05 mm` 偏大，紧凑翻盖键距下须用定制阵列片 |

系列页料号表（`snap-f` 第 4–5/10 页）另列同直径 `8.5 mm` 无凹点轻力档 `F08150`（150 g，高 0.43 mm）、`F08210`（210 g，高 0.48 mm）、`F08260`（260 g，高 0.53 mm）与 `F08320`（320 g，高 0.56 mm），寿命均写 `up to 5,000,000`（同配 `PNP-08`）；另列带凹点 `FD08320`（320 g，0.58 mm）与 `FD08260`（8.51 mm，260 g，0.53 mm，均 `Up to 5,000,000`）；`7 mm` 的 `F07040`–`F07320`（40–320 g，高 0.25–0.48 mm，均 `up to 5,000,000`；`F07400` 仅 `up to 30,000`）配 `PNP-07`（方块 `9.53 mm`，`PM100`，30 颗，`snap-pnp` 第 3/8 页）；`6 mm` 的 `F06085`/`F06130`/`F06180`（85/130/180 g，高 0.30–0.33 mm，均 `up to 5,000,000`）配 `PNP-06`（方块 `9.53 mm`，`PM100`，30 颗）。以上均为目录件；力与手感不在本节判断（R04），留待 0.2/0.3 样件实测（K02、K10）。

| 编号 | 参数 | 标称（制造商、官方或标准） | 出处 | 计算、参考或推理（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | **穹顶**：`Snaptron Inc.`，F 系列四腿金属穹顶 `F08400`（默认；替代 `F06300`、`F12200` 及系列页其他各档，见上表与段）。**阵列片**：标准 Peel-N-Place 片 `PNP-08`（料号格式 `PNP-DDBL (SDDXXXN)`；替代 `PNP-06`/`PNP-07` 或定制阵列片 `Custom Peel-N-Place™ array sheets`）。**面膜**：定制件，无型号（印刷与模切，供方未定）。**控制器**：同原提案分立 USB 的 P01（`RP2040`；`TCA8418` 同可用作改选条件） | `snap-f08400` 第 1/2 页；`snap-f` 第 1/10、第 4–5/10 页；`snap-pnp` 第 3–4/8 页；原提案分立 USB 的 P01 | — |
| P02 | 资料 | 6 份 Snaptron 网页由负责人用 Safari 存为 PDF（2026-12-10 `00:55–00:56` PST），无版本字段。`snap-specs` 第 2/5 页注明 “These specification are general guidelines only, and vary. Please call for individual product specifications.”（单件正式规格须来电取得，本任务不做，CP-4）；`snap-f` 第 7/10 页的 “Comprehensive Tactile Dome Switch Guide” 须填姓名、公司与邮箱下载，按 R03 不取；无官方规格书 PDF。面膜：无资料（定制）。控制器：同原提案分立 USB 的 P02 | `snap-specs` 第 2/5 页；`snap-f` 第 7/10 页；原提案分立 USB 的 P02 | 复用 `E00/T01` 补充一已审 6 份 PDF，2026-12-13 复核 `SHA-256` 逐字节一致（`sources-sha256.txt`） |
| P03 | 类别与路径 | 自配做法（超薄金属穹顶片阵列加定制面膜）：现成金属穹顶经标准 Peel-N-Place 片（或定制阵列片）贴于 kyto 键盘板，上覆定制面膜；路径一（`RP2040` 作 USB HID 设备，ADR-0049 决策 5 之内）。受影响的判据：D1（P04–P14）、D2（P15–P22）、D3（P23–P28、P33、P34）；D5 引入微控制器（R30；改选 `TCA8418` 时不引入微控制器） | `snap-f` 第 1/10 页；`snap-pnp` 第 1/8 页；R01；`koine@bab79137:docs/decisions/0095-kyto-clamshell-amoled-and-thin-keyboard.md:77` | F 系列可装于单面/双面 PCB、柔性电路与薄膜开关面板（`snap-f` 第 1/10 页） |
| P04–P07 | 键位、停止键、标准键、Fn 层 | 不适用（键盘矩阵与 PCB 不在本任务，见不含）；基本层上的独立停止键由以后的布局设计按 ADR-0041 决策 39（`:235`）落实，合盖受压位置由 `kyto/0.1/M00/T02` 判断；独立停止线与 Fn 上报同原提案分立 USB 的 P05、P07 | R04、R05、R06、R11、R14；`koine@bab79137:docs/decisions/0041-kyto-long-term-plan.md:235`；原提案分立 USB 的 P04–P07 | 代价：布局与面膜设计归不含部分，完成前无键位表；优点：可自由排布翻盖紧凑 QWERTY 与 Fn 层数学键印字 |
| P08 | 按键开关 | **类型**：四腿金属穹顶（`F-Series domes have four legs`），无凹点（`Dimple: No`），`SPST N.O.`，基材 `SSTL`（不锈钢），镀层 `Nickel/Silver/Gold optional`；上覆定制面膜。**操作力**：`400g +/- 10% of trip force, typical`（系列页 Trip Force 标 `400g`；规格页 `Trip force +/- 30 grams typical`，两值并存）。**键程（触发行程与全行程）**：**未知**（零件页、系列页与规格页均未给出）。**高度**：`Dim. C` **`0.61 mm (0.024″)`**（规格页 `Dome height +/- 0.003 typical`，未写单位）。**寿命**：`up to 5,000,000`，**判定条件未知**（寿命数值有出处、判定条件未知，按 R04 不与 Kailh 跨厂比较；规格页 `Contact life 5 million cycles typical`）。**现成件还是须开模**：穹顶与标准 Peel-N-Place 片为目录件，不须开模（R23）；**定制面膜的印刷与模切不算 ADR-0041 决策 26 的“开模”**（沿用 `E00/T01` 第 160 批读法），依赖：供方未定、不询价（CP-4）；**定制（非标准尺寸）穹顶阵列片（`Custom Peel-N-Place™ array sheets`）与面膜同读、亦不算开模**（沿用第 162 批读法），依赖：须经 Snaptron 联系页询价定制（本任务不做，CP-4） | `snap-f08400` 第 1/2 页；`snap-f` 第 1/10、第 5/10 页；`snap-specs` 第 1/5 页；`snap-pnp` 第 3/8 页；`dec-160-162` `:1757`、`:1777` | 计算：`400 g × 9.80665 m/s² ≈ 3.92 N`，`±10 %` 即 `±40 g`；`F08150`–`F08320` 轻力档对应约 `1.47–3.14 N`。寿命判定条件未知，不跨制造商比较（R04） |
| P09 | 扫描方式 | 同原提案分立 USB 的 P09（`RP2040`，30 个 GPIO，无矩阵上限；矩阵行列在控制器之外接入：不适用） | 原提案分立 USB 的 P09 | 若改选 `TCA8418`（改选条件），上限为 `8 × 10`（80 键），矩阵由 kyto 自排可落在上限内 |
| P10 | 所需的固件 | 同原提案分立 USB 的 P10（`RP2040`，无随附固件，由 kyto 按决策 7 自写；USB 引导或 SWD 写入；每次写入须负责人授权） | 原提案分立 USB 的 P10 | 若改选 `TCA8418`，则不需要固件 |
| P11 | 去抖与多键同按 | **去抖**：由 kyto 固件定（固件编写见不含）。**穹顶一侧**：`Contact Bounce <0.3ms make <0.6ms break`（零件页与规格页同）。**每键二极管**：不适用（键盘矩阵与 PCB 不在本任务，见不含）。**无鬼键条件、报告容量与溢出**：同原提案分立 USB 的 P11 | `snap-f08400` 第 1/2 页；`snap-specs` 第 1/5 页；原提案分立 USB 的 P11 | 穹顶标称触点抖动（`<0.3 ms` 闭合、`<0.6 ms` 断开）短于 `PG1316S` 的 `≤5 ms`，但仍由 kyto 固件定去抖策略 |
| P12 | 背光与层锁定指示灯 | 背光**未装**；能否装、走线、驱动位置与灯的功耗：不适用（键盘矩阵、PCB 与面膜不在本任务，见不含）。`F08400` 料号无背光孔标记；Snaptron 另有 `BL` 系列（Backlit）穹顶，标准片料号中 `BL` 表示背光孔。**主机控制灯的路径**：同原提案分立 USB 的 P12（经 HID 输出报告，不为 Fn 单列锁定灯，R07） | `snap-f` 第 1/10 页；`snap-pnp` 第 3–4/8 页；原提案分立 USB 的 P12 | — |
| P29–P31 | 背光已装的三项 | 不适用（背光未装） | R04、R16 | — |
| P13 | 指点设备 | 不适用（不带指点设备）；控制器多接口能力见 P19 | R10 | — |
| P14 | 供电与功耗 | **穹顶**：无源；额定 `Switching Voltage: 0.1 to 50 VDC`、`Switching Capacity: 1 Watt`、`Switching Current: 0.05 to 100 mA DC`（零件页；规格页写 `.005 to 100 ma DC`，两值并存）。**控制器 `RP2040`**：同原提案分立 USB 的 P14 | `snap-f08400` 第 1/2 页；`snap-specs` 第 1/5 页；原提案分立 USB 的 P14 | **与穹顶最小额定的对照（计算）**：穹顶额定最小电压为 **`0.1 V DC`**。`RP2040` `IOVDD` 无论取 `1.8 V` 还是 `3.3 V`（以及改选 `TCA8418` 时 `CM5 GPIO_VREF` 取 `1.8 V`、`2.5 V` 或 `3.3 V`），均满足 `0.1 ≤ V ≤ 50 V DC`（无 Kailh 开关 `1.8 V < 2 V DC` 的电平冲突）；最小额定电流 `0.05 mA`（或 `.005 mA`）能否满足属键盘矩阵与扫描电路（不含）。所写电流为 `E00/T02` 选型 ADR 输入（R22） |

P32 不是候选参数，不进比较表；本候选背光未装，P32 不涉及（R04、R16）。

#### 补充一的两值并存与资料中的不一致

按 R04 两值都写，位置以各格为准。原提案[两值并存与资料中的不一致](#两值并存与资料中的不一致)一表中平台、`RP2040` 与 `TCA8418` 的各行对本节同样适用，不重抄。

| 候选 | 参数 | 值一 | 值二 | 同一文档 |
| --- | --- | --- | --- | --- |
| 补充甲、乙 | `PG1316S` 焊接方式与工艺模板（P08、P26） | PDF p.1 推荐焊盘明确为表贴（SMD）：`4-2*2` 四角焊盘 + `2-2*1.55` 触点焊盘 + 两非对称定位孔，无通孔焊脚；JLCPCB 记 `SMD` / `furnaceWeld`（`cp2-jlcpcb-pg1316s:48`） | PDF p.3（§2.2.5、§2.2.6）与 PDF p.6（§3.1 浸焊条件、§3.2 注 4 Panasert RH/RH6 插件机）沿用通孔浸焊模板，**未提供 SMD 回流焊温度曲线与 MSL** | 是（`pg1316-ds` 内不一致）；实务按 SMD 回流焊计，缺回流焊曲线作代价 |
| 补充甲、乙 | `PG1316S` 耐久试验动作速度（P08） | 英文 `Operation speed : 1 times / s`（`pg1316-ds` §2.3.5 PDF p.5） | 同格中文“动作速度：2-3 次/ 秒” | 是；两值并列 |
| 补充甲、乙 | `PG1316S` 手焊条件（P26） | §3.1 注 2 英文：`280oC max and 3 sec. max`（`pg1316-ds` PDF p.6） | 同注中文：“350±10℃ 以下, 3 秒以内” | 是；且本件为 SMD 封装，原型不建议手焊 |
| 补充甲、乙 | `PG1316S` 渠道操作力与料号分歧（P01、P08、P23） | 官方规格书 `pg1316-ds`（`CPG1316S01D02`）：动作力 `32 ± 10 gf`、触感力 `60 ± 10 gf`（PDF p.1、§2.2.1） | Modulo（`cp2-modulo-switch:839`）把 `CPG1316S01D02` 标作 `60gf`、把轻力衍生料号 `CPG1316S01D02-01` 标作 `35gf`；Beekeeb（`cp2-beekeeb-switch:3239–3241`、`:3304`）标 `CPG1316S01D02-01` 动作力 `25 ± 10 gf` / 触感力 `35 ± 10 gf`；Keycapsss（`:3417`、`:3419`）写 `Operation force: 32±10gf or 60±10gf` 并标 `MPN: CPG1316S01D02`；Holykeebs（`:1585`）写 `weight ~35gf` | 否；标称仅取 `pg1316-ds`，采购核对须按精确 MPN 与实测力确认 |
| 补充甲、乙 | `PG1316S` 渠道单价差异（P23） | 4 家海外键盘零售商：Keycapsss `EUR 0.74` 含税（`EUR 0.622` 不含税，计算）、Modulo `USD 0.75`、Beekeeb（`-01`）`USD 0.66` 促销 / `USD 0.75` 原价（计算）、Holykeebs `USD 0.75`（计算，售罄） | JLCPCB `C42372112`（`cp2-jlcpcb-pg1316s:48`）：`1–99` 颗 `USD 0.0397`、`100+` 颗 `USD 0.0205`（JSON-LD 中 `lowPrice: 0.0397`、`highPrice: 0.0205` 字段颠倒，且当前 `OutOfStock`、预购起订 `441` 颗） | 否（且 JLCPCB 页内高低价字段颠倒）；两类价格并列、不作承诺 |
| 补充甲、乙 | Beekeeb 开关库存表示（P23） | JSON-LD `InStock`、`available: true`（`cp2-beekeeb-switch:1855`、`:3314`） | 页底脚本 `ORDERSIFY_BIS` 记 `inventory_management: ""`、`inventory_quantity: -241`（`:3955`） | 是；确切库存数记“未知” |
| 补充甲、乙 | Holykeebs 键帽包装数量（P23） | 正文说明写 `Comes in packs of 10.`（`cp2-holykeebs-keycap:22`、`:2814`） | 实际 21 个变体清单含 `x 10`（1U / 0.7U / F-row）与 `x 2`（1U homing / 1.25U / 1.5U / 2U）两种包装（`:2035`） | 是；按变体清单分列 |
| 补充丙 | Snaptron 力的公差（P08） | `F08400` 零件页：`400g +/- 10% of trip force, typical`（`snap-f08400` 第 1/2 页） | 规格页：`Trip force +/- 30 grams typical`（`snap-specs` 第 1/5 页） | 否 |
| 补充丙 | Snaptron 开关电流（P14） | 零件页：`0.05 to 100 mA DC`（`snap-f08400`、`snap-f06300`、`snap-f12200` 各第 1/2 页） | 规格页：`.005 to 100 ma DC`（`snap-specs` 第 1/5 页） | 否 |
| 补充丙 | Snaptron 寿命写法（P08） | 零件页与系列页：`up to 5,000,000`（`F08400`/`F12200`）、`up to 10,000`（`F06300`） | 规格页：`Contact life 5 million cycles typical`（`snap-specs` 第 1/5 页） | 否；均无判定条件 |
| 补充丙 | `PNP-08` 标准片直径栏与示例（P01、P26） | 标准片表 `PNP-08` 行：`Dome Diameter 8mm (0.315″)`（`snap-pnp` 第 3/8 页） | 同页料号说明示例 `PNP-08 (F08400)`，而 `F08400` 标称直径 `8.5 mm (0.335″)`（`snap-pnp` 第 4/8 页；`snap-f08400` 第 1/2 页） | 是（前两处）；否（零件页） |

### 补充一 D2：输入路径

平台事实（USB 根口、RP1 I²C 与 GPIO 中断、独立停止线、`GPIO_VREF` 三档、启动协议驱动与 `0x78` 三条事实、ADR-0049 核对依据与 R35 版本读法）完全沿用原提案[平台一侧](#平台一侧)，严格在 [ADR-0049](../decisions/0049-krepi-display-input-connections.md) 决策 5 与 [ADR-0050](../decisions/0050-kyto-dwc2-device-port.md) 决策 1 之内（不含经 RP1 GPIO 的矩阵扫描，不接 BCM2712 DWC2 口）。

#### 补充一的接口列（P15、P16、P22）

供 D5 选型 ADR 核对候选落在 ADR-0049 决策 5 的输入路径之内（R21）：

| 候选与路径 | SoC 一侧（P15） | 接 CM5 的口与占用（P16） | krepi 侧所需的驱动与服务（P22） | 决策 5 |
| --- | --- | --- | --- | --- |
| 补充甲、补充丙（路径一：`RP2040`） | RP1 xHCI 上的 USB HID（全速设备 12 Mbps），根口直连或经一级 USB 集线器 | 两个 USB 3.0 口之一的 USB 2.0 线对，占 1 个根口或一级集线器的一口；与翻盖至少 1 个对外 USB host 口（ADR-0041 决策 29）合计 `1 + 1 = 2`（计算），不超两个 USB 3.0 口，其余设备与集线器留给 C19；GPIO `0` 根 | RP1 xHCI 主机驱动（每个 xHCI 1 进程）、HID 类驱动（每个 USB 接口 1 进程）与启动协议键盘（krepi 0.2）；经一级集线器时加集线器驱动（krepi 0.2）；厂商页键与 Fn 另要报告协议的产品键盘驱动（DB25、K16；R35 读作 0.6） | 句内 |
| 补充乙（路径二甲：`TCA8418`；补充丙改选同） | RP1 的 I²C，加一根 RP1 GPIO 作 `INT` 中断；无中断线时 RP1 I²C 轮询 | 不占 USB 根口；I²C `2` 根、`INT` `0` 或 `1` 根、`RESET` `0` 或 `1` 根（计算 `2–4` 根；只计数，不分配）；地址 `0x34`（固定） | RP1 I²C 控制器驱动；接 `INT` 时 RP1 GPIO 中断（电平中断须启 IACK）；I²C 键盘驱动（每个 RP1 I²C 键盘 1 进程：上电写寄存器配置、读 FIFO、处理溢出）；键号到 HID 用法码的配置（R35） | 句内 |
| 独立停止线（三个候选均可在键盘板加） | RP1 GPIO 去抖后电平或滤波边沿中断 | 另加 `1` 根 GPIO | RP1 GPIO 与 GPIO 按键驱动（与 USB 无关，在 xHCI 或 USB 卡住时仍有效）；`IO_BANK0` tick 启用与分频 | 句内 |
| 路径三（RP1 GPIO 矩阵扫描）与 BCM2712 DWC2 | — | — | 不列（不在决策 5 之内；DWC2 只作设备，ADR-0050 决策 1） | 句外 |

**各候选的 P15–P22 要点**（按键开关与穹顶片不改变控制器/扫描芯片至 SoC 的数据路径）：

- **补充甲、补充丙（路径一：`RP2040`）**：P15–P22 与事件表同原提案[分立 USB 的输入路径](#分立-usb-的输入路径)。
  - **P15、P16、P17、P18**：走 RP1 xHCI USB HID（不接 DWC2）；占 1 个 USB 3.0 根口或一级集线器 1 口；I²C 不适用；CM5 GPIO 占 `0` 根（独立停止线另 1 根），扫描电平由 `RP2040` `IOVDD` 定（补充甲 `1.8 V < 2 V DC`，`3.3 V` 合规；补充丙 `1.8 V`/`3.3 V` 均满足 `0.1–50 V DC`，见 P14）。
  - **P19（启动协议事实，R09）**：基本键在 kyto 固件声明启动接口（子类 1、协议 1）、按 HID 1.11 附录 B.1 送 8 字节报告并支持 `Set_Protocol` 与 `Set_Idle` 时，可直接走 krepi 0.2 启动协议键盘驱动，与开发用 USB 键盘同一驱动路径；厂商页键与 Fn 在启动协议下不可用（键盘页 `0x07` 无 Fn 用法，Generic Desktop `0x97` 不在启动报告内），须报告协议与产品键盘驱动；`0x78 Keyboard Stop` 三条事实同原提案（在 B.1 的 0–255 内、不在附录 E 的 0–101 内、不在 HUT Boot 最低集合内）；`RP2040` 可呈现多接口（满足 DB65 复合设备能力）。
  - **P20（事件归属与 Fn，R05）**：同原提案分立 USB 事件表；kyto 固件只按物理身份交出按下/释放与修饰键状态，不做重复、不判断长按、不做 Shift/Alpha 锁存或锁定；按 ADR-0051 决策 40–41（`koine@bab79137:docs/decisions/0051-kosmo-display-stack.md:703–719`），Fn 作为有自己物理码的键交出，按住生效、层在 kosmo 服务器解析、无锁定与指示灯。
  - **P21（ADR-0049 配合，R20）**：① 开发显示路径不适用；② RP1 xHCI 主机驱动（DMA，可信基内）经 IPC 交 HID 类驱动（不在可信基），启动协议超 6 键报 ErrorRollOver，矩阵停止键依赖固件与枚举、独立停止线走 GPIO 按键驱动；③ 渲染路径不适用；④ 在决策 5 输入路径之内。
  - **P22**：见上表[接口列](#补充一的接口列p15p16p22)；产品键盘驱动版本按 R35 读作 0.6（`koine@bab79137:plans/krepi-target-scope.md:397`、`:421`、`:606`）。
- **补充乙（路径二甲：`TCA8418`）**：P15–P22 与事件表同原提案[分立 I²C 的输入路径](#分立-ic-的输入路径)（若补充丙改选 `TCA8418` 亦同）。
  - **P15、P16、P17**：走 RP1 I²C（0–100 / 400 / 1000 kHz，地址固定 `0x34`）加一根 RP1 GPIO `INT` 中断（或无中断线时 I²C 轮询）；不占 USB 根口；CM5 引脚 `2–4` 根（加独立停止线 `3–5` 根，只计数不分配）。
  - **P18（`GPIO_VREF` 三档对照，R19）**：`CM5 GPIO_VREF` 三档 `1.8 V`、`2.5 V`（外部）、`3.3 V` 均在 `TCA8418` `VCC`（`1.65–3.6 V`）范围之内（计算）；但对照开关额定最小电压，补充乙 `PG1316S` 在 `1.8 V` 档低于 `2 V DC`、`2.5 V`/`3.3 V` 档在额定内（而若补充丙改选 `TCA8418`，Snaptron 最小 `0.1 V DC` 三档全部在额定内，计算）。
  - **P19–P22**：启动协议不适用（不经 USB，与开发用 USB 键盘非同一驱动路径）；键号（矩阵 1–80、GPI 97–114）经 krepi 驱动配置映射为 HID 用法码（Fn 为普通键号原样交出，层在 kosmo 服务器）；芯片内建不可关的 `CAD_INT` 组合与勘误（§8.6.3）及溢出中断勘误（§8.6.4）同原提案写作代价；①/③ 不适用，② 由 RP1 I²C 键盘驱动进程处理（不在可信基），④ 在决策 5 之内。
- **与已定分界的核对**：本节 3 个候选未发现与 ADR-0049 决策 5 或已定输入分界不合的硬件事实，不按 TS-08 登记。
- **kyto 固件要做的事**：补充甲与补充丙同原提案[kyto 固件要做的事](#kyto-固件要做的事)的“分立 USB（RP2040）”全部 9 条，仅第 4 条去抖输入分别对照 `PG1316S` 开关抖动（`ON/OFF ≤5 ms`，寿命后 `≤10 ms`，`pg1316-ds` §2.1.4、§2.3.5）与 `Snaptron F08400` 穹顶抖动（`<0.3 ms make`、`<0.6 ms break`，`snap-f08400` 第 1/2 页）。补充乙无固件。

### 补充一 D3：交期、样件到位条件与配合项

#### 补充一的渠道（P23）

CP-2 数值仅作比较输入，不作承诺；D5 之前不重查，ADR 引用查询日期（R25）。`PG1316S` 开关与键帽的 8 份页面查询日期均为 **2026-12-13**（America/Los_Angeles，UTC 取页时间见表），以无 Cookie 公开抓取存档于项目组工件目录 `kyto/0.1-e00-t04/sources/cp2-pg1316s-20261213/`（附 `access.txt` 与 `SHA256SUMS`），未登录、未询价、未索样。单价按币种分列、不换算。

**开关 `Kailh PG1316S`（补充甲、补充乙共用；5 家公开渠道）。**

| 渠道 | 料号与变体 | 单价与包装 | 库存状态 | 最小订购量 | 标称交期 | 取页时间（UTC） | 保存副本与 SHA-256 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Keycapsss（`cp2-keycapsss-switch`） | SKU `KC10231_35`（`35gf` 页；页内另有 `60gf` 选项；说明写 `MPN: CPG1316S01D02`，`:3180`、`:3419`） | 每包 `10 Switches`（`:2788`）：**`EUR 7.40`** 含增值税（`:2731–2740`），**`EUR 6.22`** 不含增值税（`:2747`）；计算折合单颗 `EUR 0.74` 含税 / `EUR 0.622` 不含税 | 有货：`InStock`（`:2907`）；`In stock: > 10`（`:3223–3227`） | `min="1"`（即 1 包 = 10 颗，`:3033`） | `1-3 working days DE, 4-7 EU, 10-14 INT.`（`:2911`） | 2026-12-13 11:13:13 | `cp2-pg1316s-20261213/keycapsss-pg1316s-switch.html`；`77e85e1bd52f91d2c891bd2e16ae7bef9f5f8c1f3ab47c1260dd81b44fc5bfca` |
| Modulo Industries（`cp2-modulo-switch`） | 3 个变体（`:839`）：`60gf / Bulk` SKU **`CPG1316S01D02`**；`35gf / Bulk` SKU `CPG1316S01D02-01`；`35gf / Tape` SKU `CPG1316S01D02-01-JZ` | 按单颗出售（`sold individually`，`:926`）：3 个变体均为 **`USD 0.75`** 每颗（`:834`、`:839`） | 有货（`:839`）：`CPG1316S01D02`（`60gf / Bulk`）**`74 in stock`**；`CPG1316S01D02-01`（`35gf / Bulk`）`1353 in stock`；`-01-JZ`（`35gf / Tape`）`150 in stock` | `min="1"` / `min_qty=1`（1 颗起，`:839`、`:873`） | 未知（页面未写） | 2026-12-13 11:13:17 | `cp2-pg1316s-20261213/modulo-pg1316s-switch.html`；`968f2d9e874f304fc0b8baca732504344d9f2b926410baa971b8dd2099bb936a` |
| Beekeeb（`cp2-beekeeb-switch`） | SKU `SW9840`，Model **`CPG1316S01D02-01`**（`25 ± 10 gf` 轻力衍生料号，非 `pg1316-ds` 料号，作同系列参考，`:3239`、`:3305`） | 每包 `5 pcs`（`:18`、`:3242`）：促销价 **`USD 3.30`** / 原价 **`USD 3.75`** 每 5 颗（`:23–24`、`:3051`、`:3315–3316`）；计算折合单颗 `USD 0.66`（促销）/ `USD 0.75`（原价） | JSON-LD `InStock`（`:3314`）、`available: true`（`:1855`）；但脚本 `ORDERSIFY_BIS` 记 `inventory_quantity: -241` 且未跟踪库存（`:3955`），确切库存数：未知 | `min="1"`（1 包 = 5 颗，`:3154`） | 未知（页面未写） | 2026-12-13 11:13:17 | `cp2-pg1316s-20261213/beekeeb-pg1316s-switch.html`；`3498ab69442935c450bd93a085867611a9048440307fbf3d4029af03e7b55f74` |
| Holykeebs（`cp2-holykeebs-switch`） | `Kailh PG1316S Ultra Thin Butterfly Switch (10 pack)`，写 `weight ~35gf`、链接 `CPG1316S01D02.pdf`（`:1582–1587`） | 每包 `10` 颗：**`USD 7.50`**（`:30–31`、`:1291`、`:1716–1717`）；计算折合单颗 `USD 0.75` | 缺货：**`OutOfStock` / `Sold out`**（`:1322`、`:1715`） | 未知（售罄，按 10 颗一包售） | 未知（顶栏 `10 days` 为组装排队，非单件交期） | 2026-12-13 11:13:16 | `cp2-pg1316s-20261213/holykeebs-pg1316s-switch.html`；`1d96c0712edf73059d937314e2dabd5dc91ee9837c0ecc285dcdb4d6b508c39a` |
| JLCPCB（`cp2-jlcpcb-pg1316s`） | 料号 **`C42372112`**，MPN **`CPG1316S01D02`**，品牌 `Kailh`，`SMD`，扩展库 `expand`，`assemblyMode: furnaceWeld`（`:48`） | 页面数据两档（`priceCurrency: USD`，`:48`）：`1–99` 颗 **`USD 0.0397`**，`100+` 颗 **`USD 0.0205`**（JSON-LD 高低价字段颠倒且远低于海外零售价，见[两值并存](#补充一的两值并存与资料中的不一致)） | 缺货：JSON-LD **`OutOfStock`**，`overseasStockCount: 0`、`canPresaleNumber: 0`（`:48`） | 阶梯起点 `1`；贴片预购最小数 `preMinPurchaseNum: 441`，整卷 `500`，最小贴片 `2`（`:48`） | 未知（页面未写） | 2026-12-13 11:13:18 | `cp2-pg1316s-20261213/jlcpcb-pg1316s-c42372112.html`；`debabee8b2e8f3d11f6e84acf124ed3d45acf826697cbd45643151188e563529` |

单价区间按币种分列、不换算：`USD 0.75`/颗（Modulo `CPG1316S01D02` 现货 74 颗、Holykeebs 售罄）、`USD 0.66–0.75`/颗（Beekeeb 衍生 `-01` 现货）、`USD 0.0205–0.0397`/颗（JLCPCB `C42372112` 缺货）；`EUR 0.622` 不含税 / `EUR 0.74` 含税每颗（Keycapsss 现货 `> 10` 包）。已有至少 2 家匹配或涵盖 `CPG1316S01D02` 的公开渠道有货（Modulo 精确 MPN 现货 74 颗 + Keycapsss 现货 `> 10` 包），满足 CP-2。

**配套 `PG1316S` 键帽（补充甲、补充乙的 R23 不开模核对；3 家公开零售渠道）。**

| 渠道 | 料号与规格选项 | 单价与包装 | 库存状态 | 最小订购量 | 标称交期 | 取页时间（UTC） | 保存副本与 SHA-256 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Modulo Industries（`cp2-modulo-keycap`） | SKU `BSPG1316S`（品牌标 `Kailh`，`:940`；15 个变体：`1u` / `1u-homing` / `1.25u` / `1.5u` / `2u` × Clear/White/Black，`:842`） | 按单颗出售（`:928`）：`1u` **`USD 0.45`**，`1u-homing` **`USD 0.75`**，`1.25u`/`1.5u`/`2u` **`USD 1.00`**（区间 `USD 0.45–1.00`/颗，`:842`、`:1171`） | **全部 15 个变体均 `InStock`**（`:842`）：`1u` Clear `1105` / White `1087` / Black `344`；`1u-homing` `67`/`73`/`12`；`1.25u` `87`/`61`/`50`；`1.5u` `79`/`69`/`49`；`2u` `70`/`79`/`47` | `min_qty=1`（1 颗起，`:842`） | 未知（页面未写） | 2026-12-13 11:13:22 | `cp2-pg1316s-20261213/modulo-pg1316s-keycap.html`；`6884be3c67b65ab31e6677597c916cd14b1dcb6bb42c1aed6331092404ae6749` |
| Keycapsss（`cp2-keycapsss-keycap`） | 所抓页 SKU `KC10237_1.5U-BK`（Black `1.5U (1x)`，`:3177`）；页内含 `0.7U (1x)`、`1U (10x)`、`1.5U (1x)`、`2U (1x)` 选项（`:2887–2973`） | `1.5U (1x)`：**`EUR 0.70`** 含税（`:2648`）/ **`EUR 0.59`** 不含税（`:2655`）；同站开关页跨品类卡另示 `1U (10x)`（`KC10237-1U-BK`）为 **`EUR 4.00`** 含税（折合 `EUR 0.40`/颗，计算）/ **`EUR 3.36`** 不含税，全系列 `Variants from EUR 0.50`（`cp2-keycapsss-switch:4919–5032`） | `1.5U (1x)` 有货：`InStock`（`:2815`），`In stock: > 10`（`:3212–3216`） | `min="1"`（`:3030`） | `1-3 working days DE, 4-7 EU, 10-14 INT.`（`:2819`） | 2026-12-13 11:13:20 | `cp2-pg1316s-20261213/keycapsss-pg1316s-keycap.html`；`9f071ee2aa8ad8d5088f17eef1e853c20d8ff98e4ea8fba78c198a1e55a60074` |
| Holykeebs（`cp2-holykeebs-keycap`） | `Kailh PG1316 Keycaps`（21 个变体：`1U x 10`、`1U homing x 2`、`1.25U x 2`、`1.5U x 2`、`2U x 2`、`0.7U x 10`、`F-row x 10` × Black/White/Clear，`:2035`） | `1U` / `0.7U` / `F-row`（10 颗装）**`USD 4.50`**（计算 `USD 0.45`/颗）；`1U homing`（2 颗装）**`USD 1.50`**（`USD 0.75`/颗）；`1.25U`/`1.5U`/`2U`（2 颗装）**`USD 2.00`**（`USD 1.00`/颗）（`:2035`） | 21 个变体中 **20 个有货（`available: true`）**，仅 `Black / 1U x 10` 缺货（`:2035`） | `min="1"`（1 包起，`:2246`） | 未知（顶栏 `10 days` 为组装排队） | 2026-12-13 11:13:22 | `cp2-pg1316s-20261213/holykeebs-pg1316s-keycap.html`；`d87192fde5f8d0d6405c211b7d02b2ddd1de29fea640e52d42588fb4a0294219` |

**控制器 `RP2040`（补充甲、补充丙）与扫描芯片 `TCA8418`（补充乙）**：沿用原提案批 1 的[渠道（P23）](#渠道p23)（查询日期 `2026-11-18`，按 R25 在 D5 之前不重查：`RP2040` 在 LCSC、Rapid、Kubii 有货；`TCA8418RTWR` 在 TI 网店与 DigiKey 有货）。

**补充丙的穹顶与定制面膜（沿用 `E00/T01` 补充一 R25 延伸写法）**：
- **`Snaptron F08400` 与 `PNP-08`**：**未找到公开渠道**（复用 `E00/T01` 补充一于 `2026-12-10` 负责人存页，`koine@bab79137:docs/proposals/kyto-keyboard-landscape.md:767`）；标称交期、最小订购量、单价区间与库存状态均为**未知**。制造商页面所写的购买方式为标准阵列页 `ORDER NOW` 链接至联系页（`snap-pnp` 第 2/8 页），系列页另提供 `Request Your Sample Kit` 索样入口（`snap-f` 第 5/10 页）；经联系页下单须询价，本任务不做（CP-4）。注：R25 的“未找到公开渠道”原文针对无公开渠道的模组，此处对分立穹顶作同样写法属起草延伸，选型 ADR 可以不认，记作代价。
- **定制面膜（及若需的定制阵列片）**：无公开渠道（印刷与模切供方未定，定制阵列片须向 Snaptron 询价，不询价，CP-4），CP-2 四项均**未知**，作代价。

#### 补充一的停产、限购与运输限制（P24）

只写有出处的项，不写替代件与生命周期判断（R25，DB08）。

| 零件或候选 | 停产与生产期限 | 限购与运输限制 | 出处 |
| --- | --- | --- | --- |
| `Kailh CPG1316S01D02`（补充甲、乙） | 生产期限：无出处 | 限购与运输限制：无出处。规格书写建议贮存期限约 6 个月，期满后端子上锡须良好（§1.5）；高温高湿与腐蚀性气体下不得保管，长期保存不开箱（§3.2 注 3）；符合 RoHS（§3.2 注 5）。JLCPCB 页面数据 `moistureSensitivityLevelEn: null`（SMD 湿敏等级：未知） | `pg1316-ds` §1.5 PDF p.2、§3.2 PDF p.6；`cp2-jlcpcb-pg1316s:48` |
| 第三方零售 `PG1316S` 配套键帽（补充甲、乙） | 无出处 | 限购与运输限制：无出处（Keycapsss 注欧盟外可能涉及关税，属常规跨境说明） | `cp2-modulo-keycap`；`cp2-keycapsss-keycap`；`cp2-holykeebs-keycap` |
| `Snaptron F08400` 与 `PNP-08`（补充丙） | 无出处 | 无出处 | `snap-f`；`snap-f08400`；`snap-pnp` |
| 定制面膜（补充丙） | 不适用（定制件，供方未定） | 不适用 | — |
| `RP2040`（补充甲、丙）、`TCA8418`（补充乙） | 同原提案的 P24（`RP2040` 预计至少到 2041 年 1 月；`TCA8418` `ACTIVE`） | 同原提案的 P24 | 原提案[停产、限购与运输限制](#停产限购与运输限制p24) |

#### 补充一的样件到位条件（P25）

三个候选的样件采购均须负责人按 TS-11 授权并写入 D5 选型 ADR；带微控制器候选的每次固件写入另须负责人逐次授权（ADR-0036 决策 4，R25）。数量按 DB20（Pi 5 与 CM5IO 各 1 套分别记录，`koine@bab79137:docs/decisions/0041-kyto-long-term-plan.md:268`）。开箱核对项按 CP-2：型号、数量、外观、随附资料。

| 候选 | 建议数量与理由 | 到位条件与另需的件 | 开箱核对项 | 出处 |
| --- | --- | --- | --- | --- |
| 补充甲 | `RP2040` 2 颗起（同原提案 P25）。`PG1316S` 开关：每块板数量等于键数（不含），按 2 块板计为 `2 × 键数` 并另加 ≥15–20 颗作 SMD 回流焊工艺试贴与损耗余量（注：查询时 Modulo 精确 MPN `CPG1316S01D02` 现货 74 颗，若两板合计 > 74 颗须联合 Keycapsss 或分批订购并核对力档）。配套键帽：`2 × 键数`（按 1U / 1U homing / 异形键分规格加余量） | 零件无 PCB 不能上电：带 `PG1316S` SMD 封装的键盘板、flash 与 12 MHz 晶振属「屏幕与键盘模块原型」（不含），且**须安排外协 SMD 回流焊贴片并预先确认回流焊温度曲线**（`pg1316-ds` 缺曲线，见 P08/P26）；固件外部依赖/路径/验证/写入授权 ADR 在加固件代码前完成（决策 7），每次写入须负责人授权 | 型号：`RP2040` 印 `RP2-B2`（同原提案）；开关壳体顶面印 `Kailh`（读图），对照包装标签确认精确料号为 `CPG1316S01D02`（区分 `-01` 轻力版）。数量。外观：剪刀脚翼臂与弹簧完好、能正常回弹、底面 2 个定位柱及 6 处 SMD 焊盘无变形氧化；键帽卡扣完整。随附资料：制造商未列，未知 | `pg1316-ds` PDF p.1；`cp2-modulo-switch:839`；`cp2-keycapsss-switch`；原提案[样件到位条件](#样件到位条件p25) |
| 补充乙 | `TCA8418` 2 颗起（同原提案 P25）；`PG1316S` 开关与配套键帽数量同补充甲（计算量级参考：按一颗 `TCA8418` 上限 80 键、两板各一套至多 160 颗加贴片余量） | 需装 `TCA8418` 与 `PG1316S` SMD 封装的试验板（含外协回流焊贴片），属「屏幕与键盘模块原型」（不含）；无固件，不涉固件写入授权 | `TCA8418` 核对标记 `PZ418` 与 WQFN 引脚（同原提案）；开关与键帽同补充甲 | 原提案[样件到位条件](#样件到位条件p25)；同补充甲 |
| 补充丙 | 穹顶：每板颗数等于键数（由以后布局定），`PNP-08` 每片 30 颗，按每板 `键数 ÷ 30` 向上取整（计算），Pi 5 与 CM5IO 各 1 板（DB20）并加试贴余量；定制面膜每板 1 张加余量；`RP2040` 同原提案 P25 | 穹顶无公开渠道，须经 Snaptron 联系页下单或索样（须负责人授权，本任务不做）；面膜须先完成键位与面膜设计（「键帽与按键机构」，不含）并定印刷/模切供方；键盘板、flash 与晶振属「屏幕与键盘模块原型」（不含）；三者齐备才能上电；固件与写入授权同补充甲 | 型号（标准片 `PNP-08`、穹顶 `F08400`）；数量（每片 30 颗）；外观（穹顶无压痕、胶带与离型纸完好）；面膜按设计核对印字、尺寸与模切；随附资料：未列，未知 | `snap-pnp` 第 3–4/8 页；`koine@bab79137:docs/proposals/kyto-keyboard-landscape.md:786`；原提案 P25 |

#### 补充一的结构配合项与组件总厚（P26）

供 kyto 目标全集「键帽与按键机构」与翻盖形态提案 `kyto/0.1/M00/T02` 直接取作输入（R26）。严格分离标称、读图、计算与非标称渠道参考；分立/自配方案的键距与整板外形写“不适用”（R04）。`PG1316S` 外形图版次 `A0`（`2021.1.9`，单位 `mm`，比例 `1:1`），标题栏未注公差：`L ≤5` ±0.10、`5 < L ≤10` ±0.15、`10 < L ≤30` ±0.20、`L >30` ±0.30、角度 ±2°。

| 项 | 补充甲、乙（`Kailh PG1316S / CPG1316S01D02`） | 补充丙（`Snaptron F08400` + `PNP-08` + 定制面膜） |
| --- | --- | --- |
| 按键件安装方式 | **表面贴装（SMD）**：PDF p.1 推荐焊盘给出四角 SMD 固定焊盘 `4-2*2`（每块 `2 × 2 mm`）与两电触点 SMD 焊盘 `2-2*1.55`（端子 `①`、`②`），底面配两个非对称定位柱 `ø1.20` 与 `ø1.00`（伸出底面 `0.60 mm`，读图）。**工艺与焊接**：须外协 SMD 回流焊贴片（JLCPCB 记 `assemblyMode: furnaceWeld`；Keycapsss 注 `SMD assembly`，Holykeebs 注 `SMD style switch`）；但 `pg1316-ds` §2.2.5/§3.1/§3.2 误沿用通孔浸焊模板（预热 `110 °C max`、`260 ± 5 °C`、`5 s` 内，手焊两值并存），**官方未给出回流焊温度曲线**（见[两值并存](#补充一的两值并存与资料中的不一致)）；焊后不得溶剂清洗、不得顶部施压、PCB 不得叠放（`pg1316-ds` PDF p.1、§3.1–§3.2 PDF p.6；`cp2-jlcpcb-pg1316s:48`） | 标准 `Peel-N-Place` 片：每颗穹顶粘在方形压敏胶带上（`snap-pnp` 第 1/8 页）；F 系列可装于单面/双面 PCB、柔性电路与薄膜开关面板；另有供 Dart 放置笔与 SureShot 放置机的料盒包装（`snap-f` 第 1/10 页）。PCB 触点焊盘图形：系列页链接单双面焊盘页，未存，未知 |
| PCB 焊盘与开孔 | 推荐焊盘图（`pg1316-ds` PDF p.1 `PCB HOLES / LAND PATTERN RECOMMENDATION`，读图）：四角 SMD 焊盘 `4-2*2` 外包 `14.70 × 14.00 mm`、内距 `10.70 × 10.00 mm`；两触点 SMD 焊盘 `2-2*1.55`；两定位孔 `ø1.00 +0.05/−0.00` 与 `ø1.20 +0.05/−0.00`，水平中心距 `11.60 mm`、竖直中心距 `5.50 mm`；中上部居中标 `LED` 位（水平居中于两定位孔之间、距右定位孔 `ø1.20` 中心 `5.80 mm`，竖直位于 `ø1.20` 定位孔中心线下方 `0.25 mm`；触点与 LED 定位另标 `4.40`、`3.45`、`6.55`、`2.53`）。外壳/键帽开孔属「键帽与按键机构」（不含） | 面膜与外壳开孔属「键帽与按键机构」（不含）；PCB 焊盘属「屏幕与键盘模块原型」（不含） |
| 键距 | 不适用（键盘矩阵与 PCB 不在本任务，见不含）。注（非标称渠道参考）：零售 `1u` 键帽为 `16 × 16 mm`，Modulo 注明常见 `17 × 17 mm`（CFX）或 `19 × 19 mm` 键距（`cp2-modulo-keycap:929`）；开关本体 `13.50 × 13.00 mm`、焊盘外包 `14.70 × 14.00 mm` 构成布板物理下限（推理） | 不适用（键盘矩阵与 PCB 不在本任务，见不含）；约束推理见下文（`PNP-08` 方块 `12.70 mm`，`PNP-06`/`PNP-07` `9.53 mm`，更小须定制阵列片） |
| 键程 | 全行程 `1.80 ± 0.2 mm`；导通行程 `1.3 ± 0.3 mm`（`pg1316-ds` §2.2.1 PDF p.3、PDF p.1 Specification 第 5–6 条） | **未知**（P08） |
| 键帽 / 面膜接口与强度 | 剪刀脚翼臂卡扣结构：侧视图标翼端外跨 `13.31 mm`、内跨 `10.13 mm`、翼端折缘高 `1.00 mm`（`pg1316-ds` PDF p.1，读图），不兼容传统十字轴或 Choc 键帽。按压强度 `10 N (1 kgf)` 15 s 无异常（§2.2.2）；拉拔强度 `10 N min (1 kgf min)`（§2.2.3）——显著低于批 1 Choc V1 的 `30 N` / `50 N min`。渠道参考提醒：零售 `1.5u`/`2u` 键帽在 Y 轴偏心且目前无卫星轴（`cp2-holykeebs-keycap:2441–2443`、`cp2-modulo-keycap:929`、`cp2-keycapsss-keycap:3378`） | 定制面膜（印刷与模切）：材料、厚度、凹凸压印与印字均由「键帽与按键机构」设计定，**未知** |
| 开关与板固定方式 | 四角 `4-2*2` SMD 焊盘与两触点 `2-2*1.55` SMD 焊盘回流焊固定，加底面两非对称定位柱（`ø1.20`、`ø1.00`，长 `0.60 mm`）插入 PCB 定位孔限位（`pg1316-ds` PDF p.1，读图） | 压敏胶带粘贴：`PNP-08` 胶带方块 `12.70 mm (0.500″)`、材料 `PM200`、每片 30 颗；`Peel-N-Place` 典型公差：穹顶对基准 `±0.015″`、内外切口 `±0.010″`、切口对基准 `±0.010″`、旋转 `±10°`（`snap-pnp` 第 3/8 页；`snap-specs` 第 2/5 页，注明只是一般指引） |
| 本体外形与组件总厚 | **开关本体**：俯视图外廓 `13.50 ± 0.1 × 13.00 ± 0.05 mm`（内框纵深 `12.20 ± 0.05 mm`，读图）；高度见[合盖压键输入](#补充一的合盖压键输入p33)（自由位置翼端在 PCB 安装面以上 `3.40 mm`，计算；底面定位柱伸入 PCB `0.60 mm`，读图）。**整板外形与键盘组件总厚**：不适用（键盘矩阵、PCB 与键帽设计不在本任务，见不含；键帽套在剪刀脚上的真实装配叠加高度待「键帽与按键机构」与样件实测定） | **穹顶外形**：`Dim. A`（Ø）`8.5 mm`、`Dim. B` `1.70 mm`、`Dim. C`（高）**`0.61 mm`**、`Dim. D` `7.06 mm`、`Dim. E` `3.30 mm`、`Dim. X (dome cavity)` `7.75 mm`（`snap-f08400` 第 1/2 页）。**键盘组件总厚**：板面以上 = 穹顶高 `0.61 mm`（标称）+ 胶带厚（**未知**）+ 面膜厚（**未知**），另加 kyto 键盘板厚与背面器件（不含）。**整板外形**：不适用（PCB 不含） |
| 安装方式与所需空间 | 不适用（键盘矩阵、PCB 与外壳不在本任务，见不含） | 不适用（键盘矩阵、PCB、面膜与外壳不在本任务，见不含） |

计算与推理说明（不进上表标称）：
- **`PG1316S` 键距与焊盘边界（推理）**：单个开关 SMD 焊盘外包 `14.70 × 14.00 mm`（读图），因此相邻开关中心距须大于焊盘加焊盘间阻焊/安全间距（至少 `> 14.70 mm` 水平、`> 14.00 mm` 竖直，除非旋转排布；精确布板属「屏幕与键盘模块原型」，不含）。
- **补充丙键距约束（推理）**：取默认 `F08400` 配标准 `PNP-08` 时，胶带方块边长 `12.70 mm`，方块不重叠时相邻穹顶中心距须 `≥12.70 mm`（胶带能否修剪或交叠页面未写，未知）；若 `M00/T02` 需要更小键距，改用 6 mm（`F06085`–`F06180`）或 7 mm（`F07040`–`F07320`）穹顶配标准片 `PNP-06`/`PNP-07` 时方块为 `9.53 mm`（中心距 `≥9.53 mm`，推理）；小于 `9.53 mm` 或任意定制排布改用定制阵列片（定制件，第 162 批不算开模）。
- **与 `M00/T02` 预检包络的关系**：ADR-0095 决策 4 提及的 `PG1316S` 约 `5.0 mm`、穹顶片约 `3.2 mm` 均系本地预检估算包络（不作标称出处）；正式标称与读图计算输入以本表及下表 P33 为准，待样件与键帽/面膜设计落实后由 `M00/T02` 与后续结构任务闭环。

#### 补充一的接口连接器（P27）

补充甲、补充乙、补充丙全部为：**不适用（键盘矩阵与 PCB 不在本任务，见不含）**；开关与穹顶片本身无连接器，核心键盘连接器针序留待 K16（0.3 门冻结，R26）。

#### 补充一的 krepi 配合项（P28）

引用 P15–P22，不另写（R26）：

| 项 | 补充甲（`PG1316S + RP2040`） | 补充乙（`PG1316S + TCA8418`） | 补充丙（`Snaptron F08400 + 定制面膜 + RP2040`） |
| --- | --- | --- | --- |
| 接口（P15） | RP1 xHCI 上的 USB HID（全速），根口直连或经一级集线器 | RP1 I²C 加一根 RP1 GPIO 中断，或 I²C 轮询 | 同补充甲（改选 `TCA8418` 时同补充乙） |
| 端口与总线（P16–P18） | 1 个 USB 3.0 口的 USB 2.0 线对或一级集线器 1 口；与翻盖 1 对外口合计 2 个 | 不占根口；地址 `0x34`（固定），至 `1 MHz`；引脚 `2–4` 根 | 同补充甲（改选 `TCA8418` 时同补充乙） |
| 驱动（P19、P22） | xHCI、HID 类驱动、启动协议键盘与一级集线器（krepi 0.2）；产品键盘驱动（报告协议，R35 读作 0.6） | RP1 I²C 与 GPIO 中断、I²C 键盘驱动、键号到用法码的配置（R35） | 同补充甲 |
| 固件（P10） | kyto 自写（决策 7） | 无 | kyto 自写（决策 7） |
| 与开发用 USB 键盘（P19） | 同一驱动路径（基本键） | 不同 | 同一驱动路径（基本键） |
| ADR-0049 决策 5（P21） | 句内 | 句内 | 句内 |

#### 补充一的合盖压键输入（P33）

供翻盖形态提案 `kyto/0.1/M00/T02` 定合盖时键帽/面膜与屏幕之间的间隙；合盖间隙与限位不在本任务（K06、K07 翻盖部分在翻盖 0.4，`koine@bab79137:plans/kyto-target-scope.md:714–715`）。`PG1316S` 的“开关安装面”取开关底面（SMD 贴装于 PCB 上表面时的支承面，不含向下伸出 `0.60 mm` 的两定位柱）；全部高度尺寸取自 `pg1316-ds` PDF p.1 侧视图读图。

| 项 | 补充甲、乙：`Kailh PG1316S`（mm） | 补充丙：`Snaptron F08400` + 定制面膜（mm） | 出处 | 计算、读图或非标称参考说明 |
| --- | --- | --- | --- | --- |
| 开关的触发（导通）行程 | **`1.3 ± 0.3`** | **未知** | 左：`pg1316-ds` §2.2.1 PDF p.3、PDF p.1 Specification 第 5 条；右：`snap-f08400`、`snap-f`、`snap-specs`（均未载） | 计算（左）：导通行程下限 `1.3 − 0.3 = 1.0 mm`（与批 1 Choc V1 下限 `1.5 − 0.5 = 1.0 mm` 相同） |
| 开关的全行程 | **`1.80 ± 0.2`** | **未知** | 左：`pg1316-ds` §2.2.1 PDF p.3、PDF p.1 侧视图（`TT=1.80±0.2`）与 Specification 第 6 条 | — |
| 侧视图中间基准线在开关安装面以上（压底高度） | **`1.60 ± 0.05`**（所指具体表面图上未以文字注明） | — | `pg1316-ds` PDF p.1 侧视图 | 读图：自开关底面（PCB 安装面）至侧视图中间基准线标 `1.60 ± 0.05`；`TT=1.80±0.2` 的下箭头止于该中间基准线、上箭头止于自由状态剪刀脚翼端最高处 |
| 开关自由位置最高处在开关安装面以上 | **`3.40`**（计算；公差未合成） | 穹顶高 **`0.61`**（标称，`Dim. C`）；加胶带厚与面膜厚（均**未知**） | 左：`pg1316-ds` PDF p.1 侧视图；右：`snap-f08400` 第 1/2 页（`Dim. C: 0.61mm`） | 计算（左）：`1.60 + 1.80 = 3.40 mm`（两输入均为侧视图读图值；比批 1 Choc V1 自由按杆顶 `8.00 mm` 低 **`4.60 mm`**）。右：仅穹顶本体高，不含胶带与面膜 |
| 导通时翼端在开关安装面以上 | **`1.80–2.40`**（计算） | **未知**（触发行程未知） | 左：由上两行计算 | 计算（左）：`3.40 − (1.3 ± 0.3)` |
| 全行程压底时在开关安装面以上 | **`1.60`**（计算，与侧视图 `1.60 ± 0.05` 相合） | **未知**（全行程未知） | 左：`pg1316-ds` PDF p.1 侧视图 | 计算（左）：`3.40 − 1.80 = 1.60 mm` |
| 定位柱伸出开关安装面以下 | **`0.60`**（直径 `ø1.20`、`ø1.00`） | 无（压敏胶面贴于 PCB 上表面） | 左：`pg1316-ds` PDF p.1 竖向侧视图 | 读图：伸入 PCB 定位孔内，不穿出常规 ≥0.8 mm PCB 底面（计算） |
| **键帽顶面到开关安装面** | **不适用（开关制造商未给出配套键帽高度，键帽设计不在本任务，见不含）** | **不适用**（本候选使用定制面膜、无传统键帽；面膜与胶带总厚**未知**，面膜设计不在本任务，见不含） | 左：`pg1316-ds`（未列键帽）与批 1 `choc-zh-list`/`ks-sitemap`；右：R26、`snap-f08400`、`snap-specs` | **非标称渠道参考（不进标称列）**：第三方零售页 Modulo（`cp2-modulo-keycap:842`）在商品维度栏列 `PG1316S` 键帽单件尺寸 `16 × 16 × 2.25 mm`（1u）、`20.7 × 16 × 2.26 mm`（1.25u）、`25.5 × 16 × 2.26 mm`（1.5u）、`35 × 16 × 2.27 mm`（2u）；Keycapsss（`cp2-keycapsss-keycap:3380–3408`）仅列二维平面宽 × 纵深（1U `16 × 16 mm` 等，无厚度）；Modulo 与 Holykeebs 页内另链第三方域名的键帽图纸（未从 Kailh 官网取得，不作标称出处）。由于笔记本剪刀脚键帽扣合包覆于翼臂外侧，装配后的键帽顶面并非 `3.40 + 2.25` 简单相加，真实装配高度待样件实测或键帽设计定 |
| 键帽顶面到模组安装面 / 模组整体厚度 | 不适用（不是模组） | 不适用（不是模组） | R26 | — |

合盖压键读法（同原提案 P33，不作判断）：`PG1316S` 导通行程下限为 `1.0 mm`（计算），合盖受压达到导通行程即触发；`Snaptron F08400` 触发行程未知，合盖间隙须另留保守余量并由样件实测确认。停止键与电源键是否落在合盖受压处由 `kyto/0.1/M00/T02` 判断（R06；研究负例 `koine@bab79137:docs/research/kyto-target/k-keyboard.md:151`）。

#### 补充一的穿铰链信号与线数（P34）

只计数，均为计算；CM5 在屏幕半边（L-L，如 Clamshell-C）与 CM5 在底座（L-B，如 Clamshell-A/B）两种布局的可行性与取舍属 `kyto/0.1/M00/T02`（R13、DB87）。控制器或扫描芯片与键盘同在底座。

| 布局 | 补充甲（`PG1316S + RP2040`） | 补充乙（`PG1316S + TCA8418`） | 补充丙（`Snaptron F08400 + 定制面膜 + RP2040`） | 出处 |
| --- | --- | --- | --- | --- |
| **CM5 在底座（L-B）** | **不穿铰链** | **不穿铰链** | **不穿铰链** | R13；`koine@bab79137:docs/decisions/0095-kyto-clamshell-amoled-and-thin-keyboard.md:86–87` |
| **CM5 在屏幕半边（L-L）**，按接口信号组 | USB 2.0 `D+`、`D−` 2 根 + 电源与 `GND` 至少各 1 根（取 USB `VBUS` 或载板 `3.3 V` 属 PCB 与电源域设计，W16）；计算：**`4 根起`**（`2 + 2 = 4`） | `SDA`、`SCL` 2 根 + `INT` 1 根（中断模式）或 0 根（轮询模式）+ `VCC` 与 `GND` 至少各 1 根；典型带中断无独立 `RESET` 为 **`5 根`**，轮询无 `INT` 且无独立 `RESET` 为 **`4 根`**；若另引主动 `RESET` 1 根（而非底座侧上拉接 `VCC`）则为 `6 根`；计算：**`4–6 根`** | 同补充甲：**`4 根起`**（USB 2.0 `D+`、`D−`、电源、`GND`）；若按改选条件改用 `TCA8418`，则同补充乙（`4–6 根`） | `cm5-ds` §4.2 表 4 p.21；`tca8418-ds` 引脚表 p.3、§8.5.1 p.21；`koine@bab79137:docs/decisions/0049-krepi-display-input-connections.md:61`；原提案[穿铰链的信号与线数](#穿铰链的信号与线数p34) |
| **矩阵线一项** | 不适用（键盘矩阵与 PCB 不在本任务） | 不适用（键盘矩阵与 PCB 不在本任务） | 不适用（键盘矩阵与 PCB 不在本任务） | P34、R04 |
| **独立停止线** | 另计 **`1 根`**（若采用） | 另计 **`1 根`**（若采用） | 另计 **`1 根`**（若采用） | R11 |

平台与器件对穿铰链线缆/FPC 的电气要求（USB `90 Ω` 差分不可 P/N 互换；I²C 上拉按总线总电容 `Cb` 选配、Fast-mode Plus 上升/下降时间上限 `120 ns`；RP1 I²C 焊盘开上拉、限摆率与施密特）同原提案[穿铰链的信号与线数](#穿铰链的信号与线数p34)，线缆与 FPC 设计属不含。

### 补充一内的比较与起草建议

**以下为非约束性起草建议，供 D5 选型 ADR 取舍（CP-4、R27、R28），不是决定**；原提案批 1 的[推荐默认](#推荐默认)不因本节而改，D5 翻盖键盘选型 ADR 在原提案批 1（3 个候选）与本补充（3 个超薄候选）合计 **6 个候选**中选定。

| 维度 | 补充甲：`PG1316S + RP2040` | 补充乙：`PG1316S + TCA8418` | 补充丙：`Snaptron F08400 + 定制面膜 + RP2040` | 原批 1：分立 USB（`Choc V1`） | 原批 1：分立 I²C（`Choc V1`） | 原批 1：模组（`MNT Pocket Reform`） |
| --- | --- | --- | --- | --- | --- | --- |
| 开关自由高度（P33，板面以上） | **`3.40 mm`**（计算：读图 `1.60 + 1.80`） | 同左 | 穹顶 **`0.61 mm`**（标称）+ 胶带/面膜（未知） | `8.00 mm`（计算） | 同左 | `8.00 mm`（开关）；整板总厚未知 |
| 触发 / 全行程（P08、P33） | `1.3 ± 0.3` / `1.80 ± 0.2 mm` | 同左 | **未知 / 未知** | `1.5 ± 0.5` / `3.0 +0/−0.5 mm` | 同左 | 茶/白轴同左；Red Pro 未知 |
| 寿命与判定条件（P08） | `20,000,000` 次（同模板，带条件） | 同左 | `up to 5,000,000`（判定条件**未知**） | `70,000,000` 次（同模板，带条件） | 同左 | 茶/白轴 `70,000,000` 次；Red Pro 未知 |
| 焊接与工艺（P26） | **SMD 回流焊**（依赖外协贴片；官方缺曲线） | 同左 | 压敏胶粘贴（标准片/定制阵列片）+ 定制面膜 | 通孔（可手焊，规格书给手焊条件） | 同左 | 成品 PCBA（已焊好开关） |
| 扫描电平兼容性（P14） | `1.8 V` 低于 `2 V DC`；`3.3 V` 合规 | `1.8 V` 低于 `2 V DC`；`2.5/3.3 V` 合规 | **`1.8/2.5/3.3 V` 全合规**（最小 `0.1 V DC`） | `1.8 V` 低于 `2 V DC`；`3.3 V` 合规 | `1.8 V` 低于 `2 V DC`；`2.5/3.3 V` 合规 | 板上固定 `3.3 V` 合规 |
| 固件与路径（P03、P10） | 路径一 USB HID；kyto 自写固件 | 路径二甲 I²C；**免固件** | 路径一 USB HID；kyto 自写固件（可改 `TCA8418`） | 路径一 USB HID；kyto 自写固件 | 路径二甲 I²C；免固件 | 路径一 USB HID；须换 kyto 固件 |
| 独立停止线（P05、P21） | 可加 | 可加 | 可加 | 可加 | 可加 | 不能 |
| 背光与 ADR-0046（P12、P32） | 未装（无 P32 代价） | 未装（无 P32 代价） | 未装（无 P32 代价） | 未装（无 P32 代价） | 未装（无 P32 代价） | **已装**（只能关断，不能不装） |
| 不开模合规（R23） | 开关与键帽均有公开零售现货 | 同左 | 目录穹顶不开模；面膜与定制阵列片不算开模（第 160、162 批） | 开关现货；键帽另计 | 同左 | 现成模组，不开模 |
| 渠道可得性（P23） | 开关 2 家现货 + 键帽 3 家现货（2026-12-13）；RP2040 沿用批 1 | 开关键帽同左；TCA8418 沿用批 1 | 穹顶未找到公开渠道（联系页下单，R25 延伸）；面膜无供方 | LCSC/Adafruit 有货（2026-11-18） | 同左 | MNT 商店现货（2026-11-18） |
| L-L 穿铰链线数（P34） | `4 根起`（另独立停止线 1） | `4–6 根`（另独立停止线 1） | `4 根起`（另独立停止线 1） | `4 根起` | `4–6 根` | `4` 或 `5 根` |

- **本补充内的非约束性起草建议**：若翻盖形态 `M00/T02` 采用 ADR-0095 决策 4 定调的 6.67″ `20:9` 超薄紧凑翻盖构型（Clamshell-A/B/C），起草建议优先取 **补充甲（`Kailh PG1316S / CPG1316S01D02` + `Raspberry Pi RP2040`，路径一；D5 引入 `RP2040`）**。
  - **理由**：
    1. **显著压低合盖厚度且标称机械输入完整**：自由状态翼端高度 `3.40 mm`（计算），较原提案 `Choc V1` 的 `8.00 mm` 直降 `4.60 mm`，且 `pg1316-ds` 完整标称导通行程 `1.3 ± 0.3 mm`（下限 `1.0 mm`）、全行程 `1.80 ± 0.2 mm` 与同模板带判定条件的 `20,000,000` 次寿命（补充丙触发行程与寿命判定条件均未知）。
    2. **公开现货齐全、不开模依赖最低**：开关（Modulo、Keycapsss 现货）与配套 `PG1316S` 键帽（Modulo、Keycapsss、Holykeebs 现货）均可直接公开下单，无需在原型阶段另找定制面膜印制/模切供方或经联系页询价穹顶片（相比补充丙减少两项定制/非公开采购环节）。
    3. **与 krepi 0.2 与两族控制器主线一致**：路径一基本键直接走 krepi 0.2 启动协议键盘驱动，与开发用 USB 键盘同路径（P19）；在翻盖 1 个对外 USB host 口前提下合计 `1 + 1 = 2` 不超两个 USB 3.0 根口（P16）；矩阵不受 `TCA8418` 的 `8 × 10` 上限限制（P09）；`RP2040` 可呈现多接口支持 DB65 预留且有至 2041 年 1 月的生产预期（P19、P24），并与原批 1 推荐默认同一颗控制器。
    4. **背光未装且支持独立停止线**：无 ADR-0046 只能关断不能不装的代价（P32），键盘板可按 DB23 预留独立停止线（P05、P21），L-L 穿铰链仅需 `4 根起`（P34）。
  - **主要代价**：
    - **SMD 回流焊工艺依赖与官方曲线缺失**：须外协回流焊贴片（无法像 Choc V1 通孔手焊），且 `pg1316-ds` 正文误沿用通孔浸焊模板、缺官方回流焊温度曲线与 MSL（P08、P24、P26）。
    - **机械强度与寿命低于 Choc V1**：按压强度 `10 N`、拉拔强度 `10 N min`（低于 Choc V1 的 `30 N`/`50 N min`），寿命 `20,000,000` 次低于 `70,000,000` 次（同模板）；`1.8 V` 扫描电平低于 `2 V DC` 最小额定，须电源域选 `3.3 V`（P14）。
    - **小众键帽生态限制**：开关制造商未给出配套键帽图纸与高度（P33）；零售配套 `1.5u`/`2u` 键帽 Y 轴偏心且无卫星轴，紧凑布局需优先采用 `1u`/`0.7u` 或后续自行设计键帽机构；渠道上 `CPG1316S01D02` 与轻力衍生 `-01` 并存，采购须严核 MPN。
    - **固件、停止键与样件前置**：同原批 1 分立 USB，须在加固件代码前完成决策 7 逐项 ADR、每次写入须负责人授权、无 PCB 不能上电、USB 枚举前读不到矩阵键（要在 USB 之前可用须走独立停止线，DB23）；基本层上的独立停止键由以后的布局设计按 ADR-0041 决策 39（`:235`）落实，停止键与电源键是否落在合盖受压处由 `kyto/0.1/M00/T02` 判断（R06）。
- **改选的条件（起草建议）**：
  1. **免固件 / 省 USB 根口**：负责人不愿在嵌入式固件逐项 ADR 之前引入微控制器，或 C19 不给键盘留 USB 根口与一级集线器口时 → 改为 **补充乙（`PG1316S + TCA8418`，路径二甲）**（不需固件、不占根口，矩阵须排在 `8 × 10` 内，电源域取 `2.5 V` 或 `3.3 V` 避开 `1.8 V < 2 V DC` 冲突）。
  2. **极致压薄 / 1.8 V 扫描域 / 自由小键距**：若 `M00/T02` 需将键盘组件再压薄（如按 ADR-0095 决策 3 面向 `< 3.5 mm` 极致超薄方向）、或电源域希望全系 `1.8 V` 扫描无电平冲突（Snaptron 最小 `0.1 V DC`）、或布局需要小于 `PG1316S` 焊盘外包（`14.70 × 14.00 mm`）的更紧凑键距与自定 Fn 数学键面膜印字，且负责人接受联系页采购穹顶与定制面膜供方 → 改为 **补充丙（`Snaptron F08400 + 定制面膜 + RP2040`）**；若同时要求**免固件与不占 USB 根口**，则**补充丙扫描件改选 `TCA8418`**（`补充丙 + TCA8418`，矩阵由 kyto 自排进 `8 × 10`，且 `0.1–50 V DC` 兼容 `CM5 GPIO_VREF` 全部 `1.8/2.5/3.3 V` 三档）。补充丙同候选内：键距 `< 12.70 mm` 时改用 6 mm/7 mm 穹顶配 `PNP-06`/`PNP-07`（方块 `9.53 mm`），`< 9.53 mm` 或非标排布改用定制阵列片（第 162 批不算开模）；觉得 `400 g` 过重时改用同直径无凹点轻力档 `F08150`–`F08320`（`150–320 g`，寿命均 `up to 5,000,000`）。
  3. **工艺 / 寿命 / 机械强度回退**：若 `PG1316S` 的 SMD 回流焊工艺风险、`10 N` 机械强度、小众键帽供应或 `20,000,000` 次寿命在 D5 或 0.2 打样中不可接受，且 `M00/T02` 愿接受合盖厚度增加 → 回退原提案批 1 的 **`Choc V1` 分立方案**（通孔手焊、70M 次、30 N/50 N 强度）或 **`MNT Pocket Reform Keyboard PCB 2.0` 模组**（呼应 ADR-0095 复核条件第 1 条，`koine@bab79137:docs/decisions/0095-kyto-clamshell-amoled-and-thin-keyboard.md:122`）。
- **受影响的判据**：D5（选定的候选、样件采购清单与是否引入微控制器）；D2 的 P16、P18 与 P22；D3 的 P25（含 SMD 外协贴片或定制面膜条件）、P26、P33 与 P34（「键帽与按键机构」与 `kyto/0.1/M00/T02` 输入）；D6 中 `kyto` 文档 `Keyboard` 一行的翻盖部分。

### 补充一的出处

本节所用 16 份技术与渠道本地副本及 1 份决定台账（共 17 份）已于 2026-12-13 逐份复核 `SHA-256` 全部一致（本地核对清单 `kyto/0.1-e00-t04/batch2/verify/sources-sha256.txt`，17/17 OK），未执行；将于本提案合入后随批 2 停止记录 PR 登记入 `progress/data/kyto-0.1/e00-t04-sources.tsv`（TS-06）。平台与标准资料（`cm5-ds`、`rp1-periph`、`linux-cm5-dts`、`usb-hid-1.11`、`usb-hut`）、控制器与扫描芯片资料（`rp2040-ds`、`rp2040-brief`、`rp2040-hwd`、`tca8418-ds`、`tca8418-page`、`crate-embassy-rp`、`crate-rp2040-hal`）及批 1 芯片渠道页（`cp2-lcsc-rp2040`、`cp2-rapid-rp2040`、`cp2-kubii-rp2040`、`cp2-ada-rp2040`、`cp2-ti-rtwr`、`cp2-ti-rtwrg4`、`cp2-owner-rtwr`）均沿用原提案的[出处](#出处)，不重列。

#### 补充一的制造商资料（复用既有 8 份）

| id | 类别 | 标题与文档号或版本 | 链接 | 原取页/存页时间 | 本地副本（2026-12-13 复核一致） | SHA-256 |
| --- | --- | --- | --- | --- | --- | --- |
| `pg1316-ds` | 制造商（复用批 1） | 东莞市凯华电子有限公司，`PG1316S Push Switch` 料号 `CPG1316S01D02` 规格书与外形图，6 页（未印页码，写 PDF p.1–6；PDF p.1 标题栏版次 `A0`、`2021.1.9`、`NEW`；PDF p.2–6 无版本字段） | https://www.kailhswitch.com/uploads/15927/files/CPG1316S01D02-data-sheet.pdf | 2026-11-18 22:20:45 UTC | `kyto/0.1-e00-t04/sources/kailhswitch-spec-pdfs-20261118/CPG1316S01D02-data-sheet.pdf` | `33ea4fe0395ac81a69979bd6edb3e5a965d764cbfa33748a22e37facebfe2eac` |
| `pg1425-d03-spec` | 制造商（复用批 1，只用于未取的件） | 东莞市凯华电子有限公司，`PG1425 Push Switch` 料号 `CPG142501D03` 规格书与外形图，6 页（PDF p.1 版次 `A0`、`2017.04.18`） | https://www.kailhswitch.com/Content/upload/pdf/201915927/CPG142501D03.pdf | 2026-11-18 22:20:44 UTC | `kyto/0.1-e00-t04/sources/kailhswitch-spec-pdfs-20261118/CPG142501D03.pdf` | `28c283dca023b87cbbd61f851f1a814a52177ccef4a557e8153c51c049d3ec9c` |
| `snap-f` | 制造商（复用 `E00/T01`，负责人存页） | Snaptron Inc.，F-Series Tactile Domes 系列页（Safari 打印 PDF，9 页，页脚印“第 n/10 页”，无版本字段；对应 `e00-t01-sources.tsv:31`） | https://www.snaptron.com/products/standard-domes/f-series/ | 2026-12-10 00:55:23 PST（08:55:23 UTC） | `kyto/0.1-e00-t01/sources/dome-owner-20261208/F-Series Tactile Domes \| Four-Legged Metal Domes \| Snaptron.pdf` | `0f937a52769bace44a1a187fbae7cf3e917e46fda53f3ab635666277cb8a41d4` |
| `snap-f06300` | 制造商（复用 `E00/T01`，负责人存页） | Snaptron Inc.，零件页 `F06300`（2 页，无版本字段；对应 `e00-t01-sources.tsv:32`） | https://www.snaptron.com/part-number/f06300/ | 2026-12-10 00:55:45 PST（08:55:45 UTC） | `kyto/0.1-e00-t01/sources/dome-owner-20261208/F06300 - Snaptron.pdf` | `72fbb754b94570cbf4ba2f52c62daa96d9d5f2db2709a548dd33f49e070505f5` |
| `snap-f08400` | 制造商（复用 `E00/T01`，负责人存页） | Snaptron Inc.，零件页 `F08400`（2 页，无版本字段；对应 `e00-t01-sources.tsv:33`） | https://www.snaptron.com/part-number/f08400/ | 2026-12-10 00:55:35 PST（08:55:35 UTC） | `kyto/0.1-e00-t01/sources/dome-owner-20261208/F08400 - Snaptron.pdf` | `d51286fb92661a3c56f2800f4f6772eddbe68ae50de9ea1218a76b8c5f601881` |
| `snap-f12200` | 制造商（复用 `E00/T01`，负责人存页） | Snaptron Inc.，零件页 `F12200`（2 页，无版本字段；对应 `e00-t01-sources.tsv:34`） | https://www.snaptron.com/part-number/f12200/ | 2026-12-10 00:55:54 PST（08:55:54 UTC） | `kyto/0.1-e00-t01/sources/dome-owner-20261208/F12200 - Snaptron.pdf` | `4066f08888b1040fb9c3613d1986388c8295fd35e19fb09226d1109864cb0328` |
| `snap-specs` | 制造商（复用 `E00/T01`，负责人存页） | Snaptron Inc.，Metal Dome Arrays Specs 页（5 页，无版本字段；对应 `e00-t01-sources.tsv:35`） | https://www.snaptron.com/products/dome-arrays/specs/ | 2026-12-10 00:56:07 PST（08:56:07 UTC） | `kyto/0.1-e00-t01/sources/dome-owner-20261208/Specs - Snaptron.pdf` | `22b320e9024ff21a057dd8d5bcc35fea0dbb64e2268941afaf4a06a2290bee04` |
| `snap-pnp` | 制造商（复用 `E00/T01`，负责人存页） | Snaptron Inc.，Standard Metal Dome Arrays 页（8 页，无版本字段；对应 `e00-t01-sources.tsv:36`） | https://www.snaptron.com/products/dome-arrays/standard-dome-arrays/ | 2026-12-10 00:56:20 PST（08:56:20 UTC） | `kyto/0.1-e00-t01/sources/dome-owner-20261208/Standard Metal Dome Switch Arrays by Snaptron \| Order Today.pdf` | `c437d0c9df4a06ba2d99d152d0ace6eb9701a8c83644894a9dbfd80a33d4e2ba` |

#### 补充一新增的渠道页面（只用于 CP-2 与非标称渠道参考，8 份）

均存于项目组工件目录 `kyto/0.1-e00-t04/sources/cp2-pg1316s-20261213/`（附 `access.txt` 与 `SHA256SUMS`），查询日期均为 `2026-12-13`（America/Los_Angeles）。

| id | 页面 | 链接 | 取页时间（UTC） | 本地副本 | SHA-256 |
| --- | --- | --- | --- | --- | --- |
| `cp2-keycapsss-switch` | Keycapsss，`Kailh PG1316S Ultra Thin Notebook Switch`（`KC10231_35`，10 颗装，HTML） | https://keycapsss.com/Kailh-PG1316S-Ultra-Thin-Notebook-Switch/KC10231-35 | 2026-12-13 11:13:13 | `cp2-pg1316s-20261213/keycapsss-pg1316s-switch.html` | `77e85e1bd52f91d2c891bd2e16ae7bef9f5f8c1f3ab47c1260dd81b44fc5bfca` |
| `cp2-holykeebs-switch` | Holykeebs，`Kailh PG1316S Ultra Thin Butterfly Switch (10 pack)`（HTML） | https://holykeebs.com/products/kailh-pg1316s-butterfly-switch-10-pack | 2026-12-13 11:13:16 | `cp2-pg1316s-20261213/holykeebs-pg1316s-switch.html` | `1d96c0712edf73059d937314e2dabd5dc91ee9837c0ecc285dcdb4d6b508c39a` |
| `cp2-beekeeb-switch` | Beekeeb，`Kailh PG1316S (25gf) Ultra Low Profile Key Switch (5 pcs)`（`SW9840` / `CPG1316S01D02-01`，HTML） | https://shop.beekeeb.com/products/pg1316s-25gf | 2026-12-13 11:13:17 | `cp2-pg1316s-20261213/beekeeb-pg1316s-switch.html` | `3498ab69442935c450bd93a085867611a9048440307fbf3d4029af03e7b55f74` |
| `cp2-modulo-switch` | Modulo Industries，`PG1316S Switch`（含 `CPG1316S01D02`、`CPG1316S01D02-01`、`-01-JZ` 三变体，HTML） | https://modulo.industries/product/pg1316s-switch/ | 2026-12-13 11:13:17 | `cp2-pg1316s-20261213/modulo-pg1316s-switch.html` | `968f2d9e874f304fc0b8baca732504344d9f2b926410baa971b8dd2099bb936a` |
| `cp2-jlcpcb-pg1316s` | JLCPCB 元件库页 `Kailh CPG1316S01D02 / C42372112`（HTML） | https://jlcpcb.com/partdetail/Kailh-CPG1316S01D02/C42372112 | 2026-12-13 11:13:18 | `cp2-pg1316s-20261213/jlcpcb-pg1316s-c42372112.html` | `debabee8b2e8f3d11f6e84acf124ed3d45acf826697cbd45643151188e563529` |
| `cp2-keycapsss-keycap` | Keycapsss，`Kailh PG1316S Keycaps`（`KC10237_1.5U-BK` 及尺寸表，HTML） | https://keycapsss.com/Kailh-PG1316S-Keycaps/KC10237-1.5U-BK | 2026-12-13 11:13:20 | `cp2-pg1316s-20261213/keycapsss-pg1316s-keycap.html` | `9f071ee2aa8ad8d5088f17eef1e853c20d8ff98e4ea8fba78c198a1e55a60074` |
| `cp2-holykeebs-keycap` | Holykeebs，`Kailh PG1316 Keycaps`（21 个变体，HTML） | https://holykeebs.com/products/kailh-pg1316s-keycaps | 2026-12-13 11:13:22 | `cp2-pg1316s-20261213/holykeebs-pg1316s-keycap.html` | `d87192fde5f8d0d6405c211b7d02b2ddd1de29fea640e52d42588fb4a0294219` |
| `cp2-modulo-keycap` | Modulo Industries，`PG1316S Keycap`（`BSPG1316S` 15 个变体，HTML） | https://modulo.industries/product/pg1316s-keycap/ | 2026-12-13 11:13:22 | `cp2-pg1316s-20261213/modulo-pg1316s-keycap.html` | `6884be3c67b65ab31e6677597c916cd14b1dcb6bb42c1aed6331092404ae6749` |

#### 补充一所引的本仓库记录与项目组工件

| id 或位置 | 内容 | 版本 |
| --- | --- | --- |
| [`plans/kyto-0.1.md`](../../plans/kyto-0.1.md) | 任务行 `kyto/0.1/E00/T04`（`:112`，D1 补充一句）；CP-1–CP-4（`:38–41`）；前提表（`:61`、`:64`）；`kyto/0.1/M00/T02`（`:126`） | `koine@bab79137` |
| [ADR-0095](../decisions/0095-kyto-clamshell-amoled-and-thin-keyboard.md) | 依据（`:26`、`:29`、`:30–32`）；背景（`:48–49`）；决策 3（`:73–79`，翻盖超薄键盘补充一 `≤3` 候选与预算）；决策 4（`:83–89`，Clamshell-A/B/C）；决策 5（`:93–96`）；复核条件（`:122`） | `koine@bab79137` |
| [翻盖 AMOLED 与超薄键盘计划变更记录](../../progress/history/kyto/2026-12-13-clamshell-amoled-plan-change.md) | 会话推出 2（`:55`，批 2 补充一读法、不改 `batch: 1` 与 `e00-t04-sources.tsv` 在批 2 记录 PR 追加） | `koine@bab79137` |
| [ADR-0036](../decisions/0036-kyma-into-kyto-and-hil.md) | 决策 4（`:58–59`，固件写入须负责人逐次授权） | `koine@bab79137` |
| [ADR-0039](../decisions/0039-kyto-form-families-and-cm5-platform.md) | 决策 1（`:56`）、决策 3（`:63`）、决策 7（`:73–76`）、决策 8 的 A03（`:81`）与 A27（`:85`） | `koine@bab79137` |
| [ADR-0041](../decisions/0041-kyto-long-term-plan.md) | C19（`:145`）；决策 26（`:176`，1.0 前不开模）；决策 29（`:186`）；决策 39（`:235`，基本层独立停止键）；DB08（`:260`）；DB20（`:268`）；DB25（`:271`）；DB27（`:272`）；DB65（`:309`）；DB23、DB87（`:326`） | `koine@bab79137` |
| [ADR-0046](../decisions/0046-kyto-keyboard-backlight-reading.md) | 决策 1–3（`:32–38`） | `koine@bab79137` |
| [ADR-0049](../decisions/0049-krepi-display-input-connections.md) | 决策 2（`:47–52`）；决策 5 输入路径（`:59`、`:61`） | `koine@bab79137` |
| [ADR-0050](../decisions/0050-kyto-dwc2-device-port.md) | 决策 1：DWC2 只作设备（`:44–47`） | `koine@bab79137` |
| [ADR-0051](../decisions/0051-kosmo-display-stack.md) | 决策 40（`:701–712`）、决策 41（`:714`、`:718–719`）：Fn 物理码上报与按住生效、Shift/Alpha 三态机、`ModSet` | `koine@bab79137` |
| [ADR-0052](../decisions/0052-krepi-long-term-plan.md) | 决策 25（`:675`，krepi 版本按条目名读） | `koine@bab79137` |
| [`plans/krepi-target-scope.md`](../../plans/krepi-target-scope.md) 与 [`plans/krepi-target-v0.2.md`](../../plans/krepi-target-v0.2.md) | 「产品屏与键盘驱动」读法（`:397`）、「翻盖整机的接入与验收」（`:421`）、IF-04（`:606`）；v0.2 集线器与启动协议（`:37`、`:49`） | `koine@bab79137` |
| [`plans/kyto-target-scope.md`](../../plans/kyto-target-scope.md) | K02/K10 样件实测（`:157`、`:165`、`:710`、`:718`）；K06/K07 合盖间隙（`:714–715`）；K16（`:723`） | `koine@bab79137` |
| [`docs/proposals/kyto-keyboard-landscape.md`](kyto-keyboard-landscape.md) | 横握键盘穹顶片补充：`KeebDeck Keyboard` 键距与规格（`:597`、`:634`、`:635`、`:796`）；`Snaptron` CP-2 R25 延伸与样件（`:767`、`:786`） | `koine@bab79137` |
| [`docs/research/kyto-target/k-keyboard.md`](../research/kyto-target/k-keyboard.md) | 翻盖合盖压键负例（`:151`） | `koine@bab79137` |
| `dec-53`、`dec-160-162`、`dec-186-188` | 项目组工件目录 `kyto/0.1-line/decisions.md`：第 53 批（`:499`）、第 160 批（`:1757`，面膜不算开模）、第 162 批（`:1777`，定制阵列片不算开模）、第 186 批（`:1996–2005`）、第 187 批（`:2007–2014`）、第 188 批（`:2016–2023`）；不入库 | 2026-12-13 版本，SHA-256 `3d63c58771876404733803ab982c01b6418673d4e7b6e5a52cfb0c53f926f152` |
| 本地复核清单与访问记录 | `kyto/0.1-e00-t04/batch2/verify/sources-sha256.txt`（17/17 OK）与 `kyto/0.1-e00-t04/sources/cp2-pg1316s-20261213/access.txt`、`SHA256SUMS` | 2026-12-13 |
