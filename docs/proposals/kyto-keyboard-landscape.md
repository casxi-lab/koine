---
kind: proposal
status: decided
decided_by: [ADR-0100]
task: kyto/0.1/E00/T01
batch: 1
criteria: [D1, D2, D3]
---

# kyto 横握键盘：比较提案

- **性质**：`kyto/0.1/E00/T01` 批 1 的比较提案，覆盖判据 D1–D3，交负责人选型（D5）；D4 是本提案按级 1 审完并合入。三个候选是两个分立开关方案（同一型号的开关，扫描路径一与路径二甲各一）与一个现成模组。组成规则（2 个分立方案，另有通过筛选的模组才加至多 1 个）由负责人 2026-11-14 选定（第 25 批，读法 R01）；列入的模组由起草时按 R16、R25 的筛选选出（见[模组的取舍](#模组的取舍)）。本提案只比较，不采购，不发询价或索样请求（CP-4）；不写固件代码（不含；ADR-0039 决策 7）；[推荐默认](#推荐默认)是起草建议，不是决定。候选的型号、价格与交期只写在本仓库（CP-4）。本提案不增加任何任务的交付物或判据（TS-01）。
- **判据与读法**：任务行 `casxi-build@d1e1034a:plans/kyto-0.1.md:109`，共用判据 CP-1–CP-4（`koine@ddd65546:plans/kyto-0.1.md:38–41`），[开工记录](../../progress/history/kyto/2026-11-14-e00-t01-start.md) 与它冻结的数据文件：读法 R01–R34（[e00-t01-readings.tsv](../../progress/data/kyto-0.1/e00-t01-readings.tsv)）、参数 P01–P32（[e00-t01-parameters.tsv](../../progress/data/kyto-0.1/e00-t01-parameters.tsv)）、平台与记录出处（[e00-t01-sources.tsv](../../progress/data/kyto-0.1/e00-t01-sources.tsv)）。下文的“P11”“R16”指这些数据文件中的条目；原理图的位号写作“电阻 R2”“二极管 D1”“开关 SW72”，与读法编号区分。
- **基线**：casxi-build `main@d1e1034`，本文 casxi-build 文件的行号都按这个提交；它与开工记录的基线 `21ed0ca` 相比只多了开工记录 PR 的文件（开工记录、数据文件与 kyto 0.1 状态页），本文所引的其他文件未变。资料的查询日期除注明者外都是 2026-11-14（America/Los_Angeles），取页时间写 UTC，即 2026-11-15；级 1 第 1、2 轮修订时补取的资料查询日期为 2026-11-15（America/Los_Angeles），在出处表中逐项注明。
- **用途**：D5 负责人选型 ADR 的比较输入。[接口列](#接口列p15p16p22)（P15、P16、P22）就是 `krepi/0.1/F01/T04` D3 读取的接口列（R21），krepi 的输入路径假设由 krepi 的 ADR 写，本提案不替 krepi 定；提案合入后由会话告知 krepi 会话（R33）。[结构配合项](#结构配合项p26)写成横握形态提案 `kyto/0.1/M00/T01` 与 kyto 目标全集「键帽与按键机构」可直接取作输入的表（R26）。
- **写法**：
  - 每格写出处 id（见[出处](#出处)）与页、节、表、图或行。PDF 写页脚印的页码，记作“p.n”，与 PDF 页号的关系写在出处表中；设计文件与网页副本写行号，记作“`id:行`”或“id 加行号”；casxi-build 文件写 `路径:行`，路径相对仓库根。
  - “标称”只取制造商公开的资料（制造商；模组制造商在自己的仓库中公开的原理图、PCB 文件与说明属此类，写 仓库@提交:路径，R03）、Raspberry Pi 的官方资料（官方）或 USB-IF 的标准（标准）。“参考（源码）”是随附固件或内核的源码，写出处 id 与行，不计作标称值。“计算”是由标称值、键表或图纸算出的值，写输入，不进标称列；“按图读”是从图上读出、图上没有直接标出所指的值。“推理”只用于研究的推算与判断、crate 信息与本文由条文推出的结论，照原文标注并写所据。查不到写“未知”，不估计，不推断（R03、R04）。同一份资料或两份资料对同一参数给出两个值时，两值都写并注位置，不择一（汇总见[两值并存与资料中的不一致](#两值并存与资料中的不一致)）。
  - 分立方案由不含的键盘矩阵、PCB 与键帽设计决定的项写“不适用（键盘矩阵与 PCB 不在本任务，见不含）”，不写值，也不写“按构造可以”（R01、R04）。P12 的“能否装”由 PCB 决定，按 R01 的总则写“不适用”（R04 的列举未含此项）。由 kyto 固件决定的项写“由 kyto 固件定（固件的编写见不含）”（R04）；同一格中再次出现时省去括注。
  - D1 未列的参数（手感、噪声、工作温度等）不入比较表；许可只在[许可](#许可风险说明)一节作风险说明（R04）。

## 前提

[ADR-0039](../decisions/0039-kyto-form-families-and-cm5-platform.md) 中适用于本提案的负责人已定前提（CP-4、R15），只引决策号：

1. 决策 7（嵌入式固件）。
2. 决策 8 的键盘背光（A27），读法按 [ADR-0046](../decisions/0046-kyto-keyboard-backlight-reading.md) 决策 1：背光已装、主机能关断的模组不算相违。
3. 决策 1（横握族与拇指 QWERTY）。
4. 决策 3（CM5 加 kyto 自研载板）。
5. 有条件的前提：决策 8 的触摸（A03）中“带触摸时留‘关闭触摸’键”一句，在所选产品屏带触摸层时适用。它不筛选候选，也不加 D1 的项；该键的路径与码属 K16、krepi 与负责人（R06、R15）。

候选与推荐默认都不与之相违（按 R16 核对）：

- **决策 7**：分立 USB 的微控制器是 Raspberry Pi Ltd RP2040，数据手册与 ROM 引导程序的源码都公开，用户程序放在外接 flash，经 USB 引导程序（UF2、PICOBOOT）或 SWD 写入，没有随附固件（P10）。模组的微控制器是 STMicroelectronics STM32F042G6U：数据手册由制造商的 Downloads 页公开链接（`kd-basic-dl:703`），三次请求都没有取得（P02，见出处表的“未取得”一段），随附的 QMK 固件源码公开，制造商写明可以刷另一套固件，板上有 SWD 测试点（P10）。两者都不属“只给二进制、一次性编程或只在保密协议下有资料”的情形；Rust 支持只作推理，写 crate 与版本（P10）。分立 I²C 不需要固件，选型 ADR 不需引入微控制器（P10）。向样件写固件须负责人逐次授权（R16、R25）。
- **决策 8 的 A27**：三个候选的背光都未装。两个分立方案的背光走线与驱动位写“不适用”（R04），不算相违；模组的背光驱动位与走线已在 PCB 上、元件不装（P12），与 A27 的字面一致，不用 ADR-0046 决策 1 的读法。P29–P31 都写“不适用（背光未装）”，ADR-0046 决策 3 的代价不涉及列入的候选（见[已装背光的模组的代价](#已装背光的模组的代价adr-0046p32)）。模组不能先只装层锁定指示灯（P12），按 R16 不排除，写作代价。
- **决策 1**：分立方案不定键数与布局（P04–P07 不适用）。模组是 69 键 QWERTY，制造商写作 “An affordable handheld QWERTY USB keyboard”（`kd-basic:684`），本提案按 R01 读作横握族的拇指 QWERTY（推理，由 “handheld QWERTY” 与常规键 5.2 × 6.6 mm、水平键距 6.6 mm 推出，`kd-kbd:689`；`kdk-dim` 第 3 页）；它是卡片尺寸，键区与整体外形作代价写，交横握形态任务比较（R01）。
- **决策 3**：D2 都按 CM5 写。
- **A03 一句**：分立方案的“关闭触摸”键由以后的布局设计定；模组可把没有标准键名的键之一设为该键（推理，由 `kd-kbd:681` 的 “can be assigned any function” 推出）；该键的路径与码不在本任务（R06）。

决策 8 的 A04、A07、A23 与决策 9 不列为前提（R15）。决策 6、18 的 USB 读法在 D2 引用，不列为前提（R17）。

## 候选

| 位 | 候选（制造商与型号） | 类别 | 取它的理由 |
| --- | --- | --- | --- |
| 分立 USB | 开关：Alps Alpine Co., Ltd.，SKQGABE010（TACT Switch™，SKQG 系列，5.2 mm 方形，表面贴装，顶部按压，Sharp feeling type）；控制器：Raspberry Pi Ltd，RP2040（QFN-56，7 × 7 mm） | 分立开关方案；路径一（独立控制器作为 USB HID 设备） | 负责人第 25 批定下的分立方案之一，控制器取该批读法所举的 RP2040（R01；`dec-22-26` :196），按 R03、R16 核对通过（见[前提](#前提)）。开关的取舍见[开关的取舍](#开关的取舍)。代价：没有键位、布局与外形，要等以后的键盘矩阵、PCB 与键帽设计（不含）；RP2040 没有片内 flash，要外接 QSPI flash 与 12 MHz 晶振，选型属 PCB（P10）；占一个 USB 根口，加横握两个对外口要集线器（P16）；USB 枚举之前读不到矩阵中的键（研究的判断，`casxi-build@d1e1034a:docs/research/kyto-target/k-keyboard.md:415`；见 P05 与[平台一侧](#平台一侧)的独立停止线）；固件由 kyto 按决策 7 自写，外部依赖、路径、验证与写入授权另以 ADR 定（P10） |
| 分立 I²C | 开关：同分立 USB；扫描芯片：Texas Instruments，TCA8418（WQFN (RTW) 24 脚，4.00 × 4.00 mm） | 分立开关方案；路径二甲（I²C 扫描芯片，不需要固件） | 第 25 批的另一个分立方案，扫描芯片取读法所举的 TCA8418（R01；`dec-22-26` :196），开关与分立 USB 同型号；按 R03、R16 核对通过：数据手册 Rev. G 为现行版，产品状态 ACTIVE（P02、P24）。三个候选中唯一不需要键盘一侧固件、不引入微控制器的（P10）；不占 USB 根口（P16）。代价：一颗至多 80 键（P09）；I²C 地址固定为 0x34（P17）；krepi 驱动写入配置之前芯片不扫描矩阵（P10）；芯片内有不可关闭的 Ctrl-Alt-Del 识别（P20）；去抖与检测时延在数据手册中有几处不同的值（P11）；要 RP1 的 I²C 与 GPIO 中断驱动，与开发用 USB 键盘不是同一驱动路径（P19） |
| 模组 | Solder Party AB，KeebDeck Basic（硬件 Rev 1.1）；所用键盘件 Solder Party KeebDeck Keyboard（69 键） | 现成模组；默认路径一（STM32F042 作 USB HID 设备，USB Type-C）；换用 kyto 固件后可走路径二乙（经测试点的 I²C，没有中断线） | 按起草时的筛选，通过 R16 与 R25 的模组有两个，按 R01 只列 1 个，取舍见[模组的取舍](#模组的取舍)。说明页、原理图与 PCB 的 KiCad 源文件、键盘件的尺寸图与随附固件源码都公开（P02）；背光未装，走线与驱动位已预留（P12）；有公开渠道页（P23）；69 键，含 Esc、Tab、Ctrl、两个 Alt、Fn、四个方向键与 8 个没有标准键名的键（P04–P06）。代价：微控制器数据手册未取得，相关值写“未知”（P10、P14、P19）；按键的键程、操作力与寿命未知（P08）；没有层锁定指示灯位（P12）；矩阵没有每键二极管（P11）；I²C 没有中断线（P17）；停止键不能单独接线（P05）；查询时缺货（P23）；卡片尺寸，板 87.4 × 67.6 mm，没有数学键区（P07、P26） |

### 开关的取舍

R01 要两个分立方案用同一型号、有制造商数据的开关；型号 SKQGABE010 是起草时的选择，负责人可以改选。理由：

1. 制造商公开的规格书印有日期，不用建账户就能下载；键程、操作力与抖动都写了测试条件，寿命另写判定条件（`skqg-spec` §6.4 p.2、§7.1、§7.2 p.3、§9.1 p.5），P08 的寿命可以写数值与判定条件。
2. 目录的 Drawing No.1 给出外形、焊盘与电路（`skqg-cat`），P26 的安装方式、开孔与固定可以取标称值；规格书 §2.2 写尺寸 “Refer to the Product Drawing”（`skqg-spec` p.1），该图在产品页的会员区，不取（R03），本提案只引目录图。
3. 现成的表贴件，不用开模（R23）；产品页的供货状态为 Standard（`skqg-page`）。
4. 同系列中只有 ABE010 一档标 1,000,000 次；0.98 N 一档 500,000 次，2.55 N 与 3.43 N 两档 100,000 次（`skqg-cat` Product List）。

限定：规格书标 “FOR REFERENCE”；目录写只列概要规格、供货时须取得正式规格书（`skqg-cat` Note 1；`skqg-page` Notes）；取正式规格书要联系制造商，本任务不做（CP-4）。

未取的开关，各一句（不占名额）：

- **Omron B3U-1000P**：数据手册（Cat. No. A162-E1-07）只写 “Durability 200,000 operations min.”，没有判定条件，行程只给 Pretravel（`omron-b3u` p.1）；按 R04 寿命只能写“寿命数值有出处、判定条件未知”，不跨制造商比较，所以取资料更全的 Alps。
- **Alps Alpine SKRWANE030**：资料同样齐全，规格书 KRW-735（Apr, 2023）写 1,000,000 cycles 与判定条件（`skrw-spec`），但 R01 只要一个型号；取 SKQG 的理由是规格书较新（Oct, 2025 对 Apr, 2023），制造商最小订货单位较小（4,000 对 10,000，`skqg-page`、`skrw-page`）。
- **Alps Alpine SKRPACE010**：产品页的寿命为 50,000 cycles（`skrp-page`），同一制造商的 SKQGABE010 为 1,000,000 次。
- **Kailh Choc V1（PG1350）**：没有找到 Kailh 自己托管的数据手册，只有第三方副本，按 R03 不取，没有可比较的制造商资料（出处：无，未保存检索与访问记录）。
- **C&K KMR2 与 Snaptron 金属弹片**：起草时制造商页面拒绝抓取（HTTP 403），没有保存的制造商资料，不能比较（出处：无，未保存访问记录）。

### 模组的取舍

按起草时的筛选，通过 R16（背光按 ADR-0046 读）与 R25 的模组有两个：KeebDeck Basic 与 M5Stack Unit CardKB v1.1。按 R01 只列 1 个。背光已装的两个模组（BBQ20KBD 与 ClockworkPi uConsole 键盘）按同一标准判断“主机能关断”：按决策 7 换成 kyto 固件后的配置读，先看原理图上背光由微控制器的哪个脚经哪个器件驱动，再看模组制造商的说明或驱动器件制造商的资料是否写明这一路能关断（ADR-0046 决策 2；P29 的出处规则）；随附固件的命令只作参考（源码），与原理图上的驱动脚分写（P30），不作判断依据。两者都没有资料写明这一路能关断，按 ADR-0046 决策 2 都不列，见下文“未列的模组”中的两句。通过筛选的两个模组中，KeebDeck Basic 的长处与代价如下，CardKB v1.1 未取的理由见“未列的模组”：

- **KeebDeck Basic 的长处**：69 键，含 Esc、Tab、Ctrl、两个 Alt、Fn 与四个方向键（P04–P06）；按键垫与弹片片是制造商自己的零件，有尺寸图（`kdk-dim`；`kd-kbd:681–697`）；背光未装、走线与驱动位已预留（P12），与 A27 的字面一致，没有 ADR-0046 决策 3 的代价。**代价**：微控制器 STM32F042 的数据手册未取得（P10、P14、P19）；没有中断线（P17）；按键的键程、操作力与寿命未知（P08）。

取 KeebDeck Basic，理由是上面第 1 条的键位与背光两项：D1 的 P04–P06 在 KeebDeck Basic 上有制造商的键表，背光未装使 0.3 仍能按实测功耗决定装不装（A27）；CardKB v1.1 键少，缺 Ctrl 与 Alt。

未列的模组，各一句（不占名额）：

- **Solder Party BBQ20KBD**：不通过 R16。背光已装：原理图上 RP2040 的 GPIO25 经网 /BACKLIGHT（原理图标签 BKL）接 MOSFET Q4（值 BSS138）的栅极，栅极经电阻 R16 10 kΩ 接地，Q4 的漏极接键盘座 U4 的 LEDK 脚，U4 的 LEDA 脚接 +3V3（`bbq20-pcb:106`、`:5083`、`:5085`、`:6189–6219`、`:7625–7648`、`:9299`；`bbq20-sch` 第 1–2 页）；换成 kyto 固件后背光仍由这一 GPIO 经 Q4 驱动。模组制造商只写可经 I²C 接口“change the keyboard backlight”（`bbq20-readme:15`），没有写能关断，而这一 I²C 接口属随附固件（`bbq20-readme:21`），按决策 7 换成 kyto 固件后不再适用；“0x00 being off”只见于参考（源码）`i2c-puppet-readme:117–121`；设计文件没有写 Q4 的器件制造商，关断状态没有器件制造商资料，关断后的漏电流：未知。关断没有制造商资料写明，按 ADR-0046 决策 2 不列。它有出处的长处：微控制器是 RP2040（`bbq20-readme:13`；`bbq20-pcb:9190`），与分立 USB 同一颗；有中断线（`bbq20-pcb:92`、`:9190`、`:13549`）；带光学触控板，经 USB 作 HID 鼠标（`bbq20-readme:11`、`:17`）。另有代价：键盘件是 BlackBerry Q20 键盘（`bbq20-readme:7`），开关没有制造商资料；按座上的 7 根行脚与 7 根列脚计算，矩阵至多 49 个交点（计算）。
- **ClockworkPi uConsole 键盘**：不通过 R16。背光已装：原理图上微控制器的 PA8 经网 BL_CTRL 接升压 LED 驱动 OCP8178（U3）的 CTRL 脚（5 脚）（`uconsole-sch` 第 2 页）；ClockworkPi 的资料没有写主机能否关断背光。换成 kyto 固件后能否关断取决于 OCP8178 在 CTRL 上的行为：器件制造商 Shanghai Orient-Chip Technology（OCS 灿瑞科技）公开的产品页只写 CTRL 是“多功能引脚，可用于使能控制、PWM和数字调光”，没有写哪一电平关断，也没有写关断后的状态与电流（`ocp8178-page:1921`）；产品页的规格书下载链接指向登录页，要建账户，按 R03 不取（`ocp8178-page:1772–1778`；访问记录 `orientchip-ocp8178-20261115/access.txt`）。关断所依赖的 OCP8178 CTRL 行为没有制造商资料写明，按 ADR-0046 决策 2 不列。
- **M5Stack Unit CardKB v1.1**：通过 R16：制造商产品页写编码用的微控制器为 ATMega8A，板上有 “ATMega8A ISP Download Interface”，并链接 “Internal Firmware” 的源码（`cardkb-page:72`），不属只给二进制、一次性编程或只在保密协议下有资料的情形；页面没有写背光，只写一个指示键盘状态的 RGB LED（`cardkb-page:72`）；背光走线与驱动位为“未知”，按 R16 不排除。未取：50 键（`cardkb-page:72`），键码表的键位中没有 Ctrl 与 Alt（`cardkb-man` §II 表 1），少于 KeebDeck Basic 的 69 键，P06 所列的标准键少 Ctrl 与 Alt 两项。
- **ClockworkPi DevTerm 键盘**：没有找到单件出售的渠道，也没有找到制造商写明的单件购买方式，R25 要附的“制造商页面所写的购买方式”写不出（出处：无）；原理图见 `devterm-sch`。
- **M5Stack Unit CardKB2、LILYGO T-Keyboard**：只见检索摘要，没有读到或保存制造商的原始资料（起草时 T-Keyboard 的制造商页面拒绝抓取，HTTP 429；出处：无，未保存访问记录），按 R03 没有可比较的资料。
- **Solder Party Keyboard PMOD 与 Keyboard FeatherWing、ZitaoTech 各款 BlackBerry 键盘、Beepy、Hackberry Pi、PicoCalc 键盘、PinePhone 键盘壳、piBrick PocketCM5**：没有保存的制造商资料，本提案不比较。

### 各路径在横握中的可行性

R12 的一行一路径；研究的推算与判断照标，不作标称。

| 路径 | 候选 | 横握中的可行性 | 出处 |
| --- | --- | --- | --- |
| 路径一（独立控制器作为 USB HID 设备） | 分立 USB；模组（默认） | 可行。占 CM5 两个 USB 3.0 口之一或集线器的一口；加横握至少两个对外 USB host 口，计算 $1 + 2 = 3$ ，多于两个口，要集线器，加不加留给 C19（P16） | `cm5-ds` §1.3 p.5；`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:145`、`:186` |
| 路径二甲（I²C 扫描芯片） | 分立 I²C | 可行。不占根口；一颗至多 80 键；研究推算横握加 4 × 5 数学键区约 87–94 键，要两颗（研究推算），地址固定，第二颗要另一条 I²C 总线（推理，P17） | `tca8418-ds` p.1；`casxi-build@d1e1034a:docs/research/kyto-target/k-keyboard.md:345–346` |
| 路径二乙（模组的微控制器经 I²C） | 模组（换 kyto 固件） | 可行，但模组没有中断线，驱动要轮询；I/O 只合 `GPIO_VREF` 的 3.3 V 一档（P17、P18） | `kd-pcb:117–158`；`cm5-ds` §2.9 p.11 |
| 路径三（GPIO 直接扫描） | 无 | 没有候选：分立方案按第 25 批不取路径三（R01；`dec-22-26` :196）。筛选所见、有制造商资料的现成模组都由模组上的微控制器扫描：KeebDeck Basic 的行列接 STM32F042，除 COL0、COL1 的测试点外不引出（P09）；BBQ20KBD 由 RP2040 扫描（`bbq20-readme:13`）；uConsole 键盘与 DevTerm 键盘的行列接 GD32F103Rx 与 STM32F103Rx（`uconsole-sch` 第 1–2 页；`devterm-sch`）；CardKB v1.1 由 ATMega8A 编码（`cardkb-page:72`）。没有行列直接引出、可由 RP1 GPIO 扫描且有制造商资料的模组，所以路径三没有模组候选。研究的判断：带数学键区的横握实际只剩路径一或两颗扫描芯片（研究的判断） | 各模组的出处见左列；`casxi-build@d1e1034a:docs/research/kyto-target/k-keyboard.md:367`、`:375` |

### 一览

下表只摘录，各格的出处、参考（源码）与计算的细节见下文同编号的格。

| 项 | 分立 USB | 分立 I²C | 模组 |
| --- | --- | --- | --- |
| 路径（P03） | 路径一，RP2040 作 USB HID 设备 | 路径二甲，TCA8418 经 I²C | 路径一（默认 QMK）；路径二乙（换固件） |
| 键数与布局（P04–P07） | 不适用（键盘矩阵与 PCB 不在本任务，见不含） | 不适用（键盘矩阵与 PCB 不在本任务，见不含） | 69 键，6 行正交；没有数学键区（`kdk-readme:5`；`kd-basic-dim`） |
| 按键（P08） | Alps SKQGABE010：触觉，行程 0.25 +0.2/−0.1 mm，操作力 1.57 ± 0.49 N，寿命 1,000,000 次（带判定条件）（`skqg-spec` §7.1、§7.2、§9.1） | 同左 | 硅胶按键垫加金属弹片；键程、操作力、寿命未知（`kd-kbd:683`） |
| 扫描上限（P09） | 30 个 GPIO，数据手册没有矩阵上限（`rp2040-ds` p.8） | 8 × 10，至多 80 键（`tca8418-ds` p.1） | 6 × 12 矩阵，用 71 个位置（`kd-pcb`，计算） |
| 固件（P10） | kyto 自写；USB 引导或 SWD 写入 | 不需要 | 随附 QMK，由 kyto 固件替换；数据手册未取得 |
| 背光与灯（P12） | 背光未装；灯经 HID 输出报告 | 背光未装；灯经芯片 GPIO 输出或 RP1 GPIO | 背光未装，驱动位已预留；没有指示灯位 |
| 供电（P14） | RP2040 3.3 V（USB_VDD 3.135–3.63 V）；运行电流未知 | TCA8418 VCC 1.65–3.6 V；待机 3 µA 或 10 µA（两值） | USB 5 V 经 LDO 得 3.3 V；电流未知 |
| SoC 一侧（P15） | RP1 xHCI 上的 USB HID | RP1 的 I²C 加 GPIO 中断 | 同分立 USB；路径二乙为 RP1 的 I²C、轮询 |
| 启动协议驱动（P19） | 基本键可用，前提是 kyto 固件声明启动接口 | 不适用 | 同分立 USB（随附 QMK 已声明） |
| 生产期限（P24） | RP2040：制造商预计至少到 2041 年 1 月；开关未知 | 未知（TCA8418 状态 ACTIVE） | 无出处 |
| 单价（P23，2026-11-14） | 开关 0.0638–0.1243 美元（LCSC）；RP2040：Rapid 0.510–0.514 英镑（不含增值税），另有 The Pi Hut、Kubii、Adafruit，按币种分列见 P23 | 开关同左；TCA8418 0.682–1.756 美元（TI 网店，按数量分档；1–99 件为 1.528 与 1.756 美元） | 7.0 欧元（同页按美国显示 7.74 美元），缺货 |
| 外形（P26） | 开关 5.2 × 5.2 × 1.5 mm；整体不适用 | 同左 | 87.4 × 67.6 mm；厚度未知 |

## D1：候选参数

### 分立 USB：Alps Alpine SKQGABE010 加 Raspberry Pi RP2040

| 编号 | 参数 | 标称（制造商、官方或标准） | 出处 | 计算、参考或推理（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | 开关：Alps Alpine Co., Ltd.，SKQGABE010；系列 SKQG（5.2mm Square (Surface Mount)，TACT Switch™ Surface Mount Type）。控制器：Raspberry Pi Ltd，RP2040；封装标记第 3 行 “RP2-B2” 为器件名 RP2 与硅片修订 B2；制造商的订货号 SC0914(7)（7″ 卷，500 颗）与 SC0914(13)（13″ 卷，3,400 颗）。渠道页面另有 SC0908、SC090801 与订货号 75-1197，不在制造商资料中（P23） | `skqg-spec` 各页页眉；`skqg-cat` 标题与 Product List；`skqg-page` 页首；`rp2040-ds` §5.1.3 表 612 p.609、附录 C 表 638 p.636 | — |
| P02 | 资料 | 开关：规格书 PRODUCT SPECIFICATIONS（FOR REFERENCE），文档号 SKQGABE010，每页印 DATE：Oct,2025，没有修订号，13 页；目录页印 Update：2510，注明只列概要规格；产品页无版本字段。控制器：数据手册 colophon 印 build-date 2025-02-20、build-version 3184e62-clean，修订记录最新一条为 20 February 2025，文档号 RP-008371-DS-1 只见于跳转后的文件名，文档上未印；产品简介印 Published August 2022；Hardware design with RP2040 为 Release 2（只作参考，PCB 不在本任务）。链接、查询日期与 SHA-256 见出处表 | `skqg-spec` p.1 页眉；`skqg-cat` 右上角、Note 1；`skqg-page`；`rp2040-ds` p.1 colophon、p.637；`rp2040-brief` 封面；`rp2040-hwd` colophon | 规格书 p.7 写：发出后一年内未获批准或没有订单即失效。产品页的 Product Drawing、Product Material List 与 F-S Curve 为会员资料，不取（R03） |
| P03 | 类别与路径 | 分立开关方案；路径一：独立控制器（RP2040）作为 USB HID 设备。受影响的判据：D1（P04–P14）、D2（P15–P22）、D3（P23–P28）；D5 引入微控制器（R30） | R01；`dec-22-26` :196 | — |
| P04 | 键数与布局 | 不适用（键盘矩阵与 PCB 不在本任务，见不含） | R01、R04 | — |
| P05 | 取消（停止）键 | 不适用（键盘矩阵与 PCB 不在本任务，见不含）。推荐默认若取本候选，基本层上的独立停止键由以后的布局设计按 ADR-0041 决策 39 落实（R06）。停止键在矩阵中时依赖 kyto 固件与 USB 枚举，独立停止线见[平台一侧](#平台一侧) | R04、R06、R11；`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:235` | 推理：“只有路径二、三或独立停止线能在 USB 之前读键”与“固件卡死时长按到不了驱动”是研究的判断（`casxi-build@d1e1034a:docs/research/kyto-target/k-keyboard.md:348`、`:415`） |
| P06 | 导航与标准键 | 不适用（键盘矩阵与 PCB 不在本任务，见不含） | R04、R14 | — |
| P07 | 数学与导航键区 | 不适用（键盘矩阵与 PCB 不在本任务，见不含） | R04 | — |
| P08 | 按键开关 | **类型**：触觉反馈（Tactile feedback），Series type 为 Sharp feeling type；单刀单掷，常开；表面贴装，顶部按压。**键程**：0.25 +0.2/−0.1 mm（测试力 3.14 N，0.5 mm/s，测前按 3 次）；目录与产品页写 0.25 mm。**操作力**：1.57 ± 0.49 N（同上条件）；目录与产品页写 1.57 N；回复力 ≥0.39 N。**寿命**：1,000,000 次；判定条件：5 V DC 5 mA 阻性负载，每秒 2–3 次，测试力 2.06 N；试后判据：接触电阻 ≤200 mΩ，绝缘电阻 ≥10 MΩ，耐压按 §6.3，抖动 ON、OFF 各 ≤20 ms，操作力为初值的 −30 % 至 +30 %，行程按 §7.2。目录与产品页写 1,000,000 cycles。**现成件还是须开模**：现成的目录件，供货状态 Standard，不须开模（R23）；键帽与按键机构不在本任务 | `skqg-spec` §3、§4 p.1，§7.1–§7.3 p.3，§9.1 p.5，C1 p.10（常开）；`skqg-cat` Product List；`skqg-page` Basic information、Specifications | 规格书 D1（p.11）写各项特性分别保证、不保证组合条件；A5（p.8）写寿命受电压、电流、按压速度与实际用法影响，要在模组一级验证 |
| P09 | 扫描方式 | 控制器：Raspberry Pi Ltd RP2040，数据手册 build-date 2025-02-20。数据手册没有键盘矩阵的行列上限。可用于扫描的引脚：30 个多功能 GPIO（GPIO0–GPIO29，其中 4 个可作模拟输入）；6 个 QSPI 专用脚接 flash，不接 flash 时才可作 GPIO；USB、SWD、晶振与 RUN 是专用脚，不占 GPIO。矩阵行列（与独立停止线）能否在控制器之外接入：不适用（键盘矩阵与 PCB 不在本任务，见不含） | `rp2040-ds` 第 1 章 p.8；§1.2 p.9；§1.4.2 表 1 p.11–12 | 计算：30 个 GPIO 全作矩阵线、不扣其他用途时，行加列 ≤30，最多 $15 \times 15 = 225$ 个交点。勘误 RP2040-E5 的软件补救在设备复位期间占用 GPIO15，只影响 B0、B1 版硅片（`rp2040-ds` 附录 B p.632–633） |
| P10 | 所需的固件 | **微控制器**：RP2040。**随附固件**：无。没有片内 flash，用户程序放在外接 QSPI flash 中经 XIP 执行，最大 16 MB（flash 的选型属 PCB）；片内 16 kB ROM 在制造时固定，含初始启动、flash 引导、flash 编程例程与 USB 引导程序；源码公开（“The full source for the RP2040 bootrom can be found at https://github.com/raspberrypi/pico-bootrom.”，§2.8 p.129）。**编程与恢复接口**：① USB 引导（BOOTSEL）：上电时 QSPI 片选被拉低即跳过 flash 引导，flash 中找不到有效映像时也进入；作为 USB 大容量存储设备（盘名 RPI-RP2）接受 UF2 文件，同时提供 PICOBOOT 接口；要 12 MHz 晶振或 12 MHz 时钟输入；运行中的固件可调用 ROM 的 `_reset_to_usb_boot` 进入。② SWD：两根专用脚，可把程序载入 SRAM 或外接 flash；另有 Rescue DP，可把锁死的芯片复位到安全状态。**须由 kyto 固件替换**：没有随附固件，由 kyto 按决策 7 自写（固件的编写见不含），事项见 [kyto 固件要做的事](#kyto-固件要做的事)。**随附固件的行为**：不适用（无随附固件） | `rp2040-ds` 第 1 章 p.8；§1.4.2 表 1 p.11；§2.3.4 p.61（SWD）、§2.3.4.2 p.62（Rescue DP）；§2.6.1 p.120；§2.6.3 p.122；§2.7、§2.8 p.128–129；§2.8.1 p.129–130；§2.8.3.1.5 表 168 p.135；§2.8.4 p.143；§2.8.5 p.144 | 推理（R03）：crates.io 稀疏索引中 `embassy-rp` 的最新条目为 0.10.0（pubtime 2026-03-20，features 含 `rp2040`，`crate-embassy-rp` 第 12 行），`rp2040-hal` 为 0.12.0（pubtime 2026-02-01，`crate-rp2040-hal` 第 19 行）。勘误：RP2040-E16，USB 引导程序在 PVT 极端条件下可能丢失 USB 事件，ROM 中未修复（p.634）；RP2040-E14，稀疏或未对齐的 flash UF2 可能写不对（p.627–628；§2.8.4.2 p.144）。向样件写固件须负责人逐次授权（R16、R25） |
| P11 | 去抖与多键同按 | **去抖**：在键盘一侧，由 kyto 固件定（固件的编写见不含）。开关一侧：抖动 ON、OFF 各 ≤10 ms（每秒按 3–4 次），寿命试验后的判据各 ≤20 ms；规格书与产品页要求在电路或软件中滤波。**每键二极管**：不适用（键盘矩阵与 PCB 不在本任务，见不含）。**无鬼键的条件**：由 kyto 固件定（固件的编写见不含），并取决于每键二极管（不适用）；RP2040 数据手册没有写。**报告容量与溢出**：报告格式由 kyto 固件定（固件的编写见不含）；若按启动协议，输入报告 8 字节，修饰键 8 位加 6 个键码，按下的非修饰键超过 6 个或组合无法确定时，各数组字段报 ErrorRollOver。设备侧 USB 缓冲 3840 字节 | `skqg-spec` §6.4 p.2、§9.1 p.5、B3 p.9；`skqg-page` Cautions；`usb-hid-1.11` 附录 B.1 p.59–60、附录 C p.62、F.3 p.74；`rp2040-ds` §4.1.1.1.1 p.383 | — |
| P12 | 背光与层锁定指示灯 | 背光未装；开关本身不带灯（只有一组常开触点）。能否装、所需的走线、驱动位置与灯的功耗：不适用（键盘矩阵与 PCB 不在本任务，见不含）。**主机控制灯的路径**：经 HID 输出报告。启动键盘的输出报告 1 字节，第 0–4 位为 Num Lock、Caps Lock、Scroll Lock、Compose、Kana，主机以 Set_Report(Output) 下发，灯的状态由主机维持；LED 页 0x08 的 01–05 即这五个，没有 Fn 锁定；Generic Desktop 页另有 System Function Shift Lock（0x98）与其指示（0x99）。kyto 固件只按主机的输出报告点灯，不按自己的状态点灯（R07）；灯的输出分配与装不装不纳入（K16；决策 8） | `skqg-spec` §4 p.1、C1 p.10（常开）；`skqg-cat` Circuit Diagram；`usb-hid-1.11` 附录 B.1 p.60、附录 C p.62、F.3 p.74；`usb-hut` §11 p.97、§4 p.33 | — |
| P29 | 主机能否关断背光 | 不适用（背光未装） | R04、R16 | — |
| P30 | 关断的方式与出处 | 不适用（背光未装） | R04、R16 | — |
| P31 | 关断后的静态功耗 | 不适用（背光未装） | R04、R16 | — |
| P13 | 指点设备 | 不适用（分立方案不带指点设备）；控制器能否呈现多个接口见 P19 | R10 | — |
| P14 | 供电与功耗 | **开关**：无源；绝对最大 12 V DC 50 mA，最小 1 V DC 10 µA（阻性负载），低于最小额定可能接触不稳。**RP2040 电源轨**（最小 / 典型 / 最大）：IOVDD 1.62 / 1.8 或 3.3 / 3.63 V；DVDD 1.05 / 1.1 / 1.16 V；`VREG_VIN` 1.62 / 1.8 或 3.3 / 3.63 V；`USB_VDD` 3.135 / 3.3 / 3.63 V；`ADC_AVDD` 1.62 / 3.3 / 3.63 V；用 USB 时 `USB_VDD` 须为 3.3 V；片内稳压器产生 1.1 V 的 DVDD；数据手册写各电源 “may be powered up or down in any order”（§2.9.6 p.152）。**I/O 电平**：由 IOVDD 定，“All digital IOs share the same power supply and operate at the same signal level.”（§2.9.1 p.151）；USB_DP、USB_DM 属 `USB_VDD` 电源域，各要 27 Ω 串联电阻。**标称电流**：键盘固件运行时：未知（数据手册没有这一用例）。数据手册的用例（典型平均 / 最大平均，mA）：BOOTSEL 有 USB 活动时 DVDD 9.4 / 14.7、IOVDD 1.2 / 4.3、`USB_VDD` 1.4 / 2.0；BOOTSEL 空闲时 DVDD 9.0 / 14.3、IOVDD 1.2 / 4.3、`USB_VDD` 0.2 / 0.6。**待机电流**：DORMANT 时 DVDD 0.18 / 4.2；SLEEP 时 DVDD 0.39 / 4.5；这两行的 IOVDD 与 `USB_VDD`：未知（表中为空）。**由哪一路供电**：属 PCB 与电源域设计（不含；W16）；CM5 一侧 USB 下游电流由载板管理（R22） | `skqg-spec` §5.1、§5.2 p.1，A1 p.8；`rp2040-ds` §2.9 p.150，§2.9.1、§2.9.4 p.151，§2.9.6 p.152，§2.11.3 p.161，§5.5.2 表 620 p.614，§5.6 表 634 p.622，§5.7.2 表 637 p.623–624；`casxi-build@d1e1034a:docs/architecture/hardware-platform.md:30` | 只有部件数值，没有整机值；不同电源轨的电流不相加。开关的最小额定 1 V DC 10 µA 能否满足，属键盘矩阵与扫描电路（不含）。flash 与晶振的电流不在本任务 |

### 分立 I²C：Alps Alpine SKQGABE010 加 Texas Instruments TCA8418

开关的 P08 与分立 USB 相同，下表只写扫描芯片与不同之处。

| 编号 | 参数 | 标称（制造商或官方） | 出处 | 计算、参考或推理（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | 开关：同分立 USB。扫描芯片：Texas Instruments，TCA8418，封装 WQFN (RTW) 24 脚，本体 4.00 × 4.00 mm（NOM）；附录 PDF p.46 列 4 个可订货号：TCA8418RTWR、TCA8418RTWR.A、TCA8418RTWRG4、TCA8418RTWRG4.A；TI 网店页注明 .A 与不带后缀者相同，只能按不带后缀的料号订购（“Same as: TCA8418RTWR.A”“You can only order quantities of the part number listed above.”）；器件标记 PZ418 | `tca8418-ds` p.1 Device Information、附录 PDF p.46 Packaging Information；`cp2-ti-rtwr:871–875` | — |
| P02 | 资料 | 扫描芯片：数据手册 SCPS215G，SEPTEMBER 2009 – REVISED JUNE 2018（Rev. G），53 页；修订记录写 Rev. B→C 加入 CAD Interrupt Errata 与 Overflow Errata 两节（§8.6.3、§8.6.4 在本版仍在），Rev. F→G 只加了 GPIO_DAT_STAT 的一句；附录 Packaging Information 印 10-Nov-2025；当日产品页仍列 Rev. G。开关：同分立 USB | `tca8418-ds` p.1 页眉、p.2 Revision History、附录 PDF p.46；`tca8418-page` | — |
| P03 | 类别与路径 | 分立开关方案；路径二甲：I²C 扫描芯片，不需要固件。受影响的判据：D1 的 P10；D2 的 P15–P22；D5（不引入微控制器，R30） | R01；`tca8418-ds` p.1 Description | — |
| P04 | 键数与布局 | 不适用（键盘矩阵与 PCB 不在本任务，见不含） | R01、R04 | — |
| P05 | 取消（停止）键 | 不适用（键盘矩阵与 PCB 不在本任务，见不含）。推荐默认若取本候选，基本层上的独立停止键由以后的布局设计按 ADR-0041 决策 39 落实（R06）。停止键经扫描芯片或独立线到达 krepi 的路径见 P20、P21 | R04、R06 | — |
| P06 | 导航与标准键 | 不适用（键盘矩阵与 PCB 不在本任务，见不含） | R04、R14 | — |
| P07 | 数学与导航键区 | 不适用（键盘矩阵与 PCB 不在本任务，见不含） | R04 | 研究推算：横握 67–74 键加 4 列 × 5 行键区约 20 键，合计约 87–94 键（`casxi-build@d1e1034a:docs/research/kyto-target/k-keyboard.md:345`，研究推算） |
| P08 | 按键开关 | 同分立 USB 的 P08 | — | — |
| P09 | 扫描方式 | **上限**：8 行 × 10 列，至多 80 键；18 根脚也可全作 GPI，读 18 个不成矩阵的按键，两者之间 “Any combination in between is also acceptable”（§8.3.1.1 p.15）；矩阵事件码 1–80，GPI 事件码 97–114（行 R0–R7 为 97–104，列 C0–C9 为 105–114）；每根脚加入矩阵后作行还是作列是固定的（“this is not adjustable”）；未用的脚经上拉接 VCC。**扫描**：空闲时列被驱动为低、行为带上拉的输入，内部振荡器关闭；某行被拉低即触发中断、开振荡器、进入扫描，逐列驱动为低并读各行。**扫描芯片**：Texas Instruments TCA8418，SCPS215G Rev. G。**矩阵在控制器之外接入**：不适用（键盘矩阵与 PCB 不在本任务，见不含） | `tca8418-ds` p.1 Features；§8.1、§8.3.1.1 与表 1 p.15；表 2、表 3、§8.3.1.2 p.16；§8.4.2.1、§8.4.2.2 p.20；§8.6.2.11 p.32；§9.2.1 p.39；引脚表 p.3 | 研究推算：87–94 键要两颗（`casxi-build@d1e1034a:docs/research/kyto-target/k-keyboard.md:346`，研究推算）；计算：87–94 多于 80。地址固定（P17），两颗不能在同一条总线上（推理，由表 8 与 `rp1-periph` §3.5 p.48 推出） |
| P10 | 所需的固件 | 不需要固件（路径二甲）。数据手册没有描述可编程的程序存储或固件更新；器件的配置是寄存器（表 9），寄存器的默认值为 0（“The default value in all registers is 0.”，§8.6.2 p.25），上电后各脚为 GPIO 模式，要由主机经 I²C 写入矩阵的行列（`KP_GPIO1–3`）与中断配置（CFG）后才扫描矩阵；这一配置由 krepi 驱动写入，不是 kyto 固件。复位与恢复：RESET 脚低有效，脉宽 ≥120 µs；数据手册写出现毛刺或数据错乱时可经上电复位恢复默认。随附固件的行为：不适用（没有固件），芯片内建的逻辑见 P11、P20。Rust 支持：不适用（没有微控制器）。固件写入授权（ADR-0036 决策 4）：不涉及 | `tca8418-ds` §8.6.2 与表 9 p.25–27；§8.4.1 p.20；§8.6.2.11 p.32；§8.1 p.15；§9.2.2.2 p.41；引脚表 p.3；§6.7 p.6；§10 p.42 | — |
| P11 | 去抖与多键同按 | **去抖在键盘一侧（扫描芯片内）**；数据手册有几处数值，按 R24 都写，见下表“去抖与检测时延的原文”；每根作输入的脚可单独关闭去抖（`DEBOUNCE_DIS1–3`，默认开）。**每键二极管**：不适用（键盘矩阵与 PCB 不在本任务，见不含）。**无鬼键的条件**：数据手册写能正确支持多键同按；三键组合须接在合适的键位以免鬼键，最好让同按的三键位于不同的行与列；例：同按键 1、2、11 会误报键 12（§9 整章注明不属 TI 的器件规格）。**FIFO 与溢出**：10 字节 FIFO，存 10 个按下或释放事件。`OVR_FLOW_M` 为 0（默认）时溢出的数据丢失；为 1 时新事件挤出最早的事件。溢出时置 `INT_STAT` 的 `OVR_FLOW_INT`，CFG 的 `OVR_FLOW_IEN` 置位时拉低 INT（§8.3.1.4）；勘误：要产生溢出中断须 CFG 的位 3 与位 5 都置位，只置位 3 不产生（§8.6.4） | `tca8418-ds` §8.6.2.15 p.33；§9.1.1 p.37–38；p.1 Features；§8.3.1.3 p.16；§8.3.1.4 与表 6 p.17；§8.6.2.1 p.28；§8.6.2.4 p.30；§8.6.4 p.36 | 对照（不判断）：开关的 ON、OFF 抖动各 ≤10 ms，寿命试验后各 ≤20 ms（`skqg-spec` §6.4 p.2、§9.1 p.5）。芯片的去抖能否覆盖开关的抖动：资料没有写，未知 |
| P12 | 背光与层锁定指示灯 | 能否装、所需的走线、驱动位置与灯的功耗：不适用（键盘矩阵与 PCB 不在本任务，见不含）。背光未装（P29–P31 不适用）。**主机控制灯的路径（R07）**：① TCA8418 未加入矩阵的脚可设为 GPIO 输出（`GPIO_DIR1–3`、`GPIO_DAT_OUT1–3`），由主机经 I²C 写；每脚推荐 IOL ≤25 mA、IOH ≤10 mA，绝对最大各 50 mA；这些脚与矩阵共用 18 根；设为输出的脚不产生中断。② RP1 GPIO 直接驱动：CM5 的 28 个 GPIO 合计负载不超过 50 mA。“灯经 I²C 扩展驱动”是研究的判断（`casxi-build@d1e1034a:docs/research/kyto-target/k-keyboard.md:560`）。灯的标称电流：不适用（灯未选）。本路径没有固件，没有“固件按自己的状态点灯”的情形 | `tca8418-ds` §8.6.2.9 p.31、§8.6.2.13 p.32；§6.3 p.4；§6.1 p.4；§8.3.5 p.20；`cm5-ds` §2.9 p.11 | — |
| P29 | 主机能否关断背光 | 不适用（背光未装） | R04、R16 | — |
| P30 | 关断的方式与出处 | 不适用（背光未装） | R04 | — |
| P31 | 关断后的静态功耗 | 不适用（背光未装） | R04 | — |
| P13 | 指点设备 | 不适用（不是模组） | R10 | — |
| P14 | 供电与功耗 | **电源轨**：TCA8418 只有一路 VCC，1.65–3.6 V；开关同分立 USB。**I/O 电平**（SCL、SDA、ROW0–7、COL0–9、RESET）：VIH 0.7 × VCC 至 3.6 V，VIL −0.5 V 至 0.3 × VCC；SDA、SCL、INT 经上拉接 VCC；ROW、COL 内部上拉 105 kΩ（TYP）。**标称电流**（§6.5，VCC 1.65–3.6 V，数值按版面在 MAX 列）：fSCL 为 0 kHz、振荡器关 10 µA，振荡器开 18 µA；按下 1 键时，400 kHz 为 50 µA（1.65 V）、90 µA（3.6 V），1 MHz 为 65 µA（1.65 V）、153 µA（3.6 V）。**待机电流**，两值：首页 “Low Standby (Idle) Current Consumption: 3 μA”；§6.5 振荡器关、fSCL 为 0 kHz 一行 10 µA；3 µA 的条件：未知。空闲扫描模式下内部振荡器关闭。**由哪一路供电**：由载板供 VCC；VCC 与上拉接哪一路属电源域设计（W16），不在本任务（R22） | `tca8418-ds` p.1；§6.3 p.4；引脚表 p.3；§6.5 p.5；§8.4.2.1 p.20；§8.5.1 p.21；`cm5-ds` §4.2.1 p.22–23 | 计算（输入为 §6.5 的值）： $3.6 \times 153 \approx 551$ µW（按 1 键，1 MHz，3.6 V）； $3.6 \times 10 = 36$ µW（振荡器关）。不含外部上拉 |

**去抖与检测时延的原文（P11，R24）。** 按 R24 不择一：

| 位置 | 原文要点 | 所指（按正文） |
| --- | --- | --- |
| `tca8418-ds` p.1 Features | “Integrated Debounce Time of 50 μs” | 首页特性，未写对象 |
| §6.7 注 (1) p.6（挂在复位时序的 120 µs 上） | GPIO 去抖电路是两级寄存器，由同一时钟驱动，“presumably free-running, with a nominal period of 50 μs”；输入与时钟异步，“the total debounce time may be as long as 100 μs”；为慢时钟再留裕量到 120 µs | GPIO 输入的去抖时钟的标称周期 50 µs，总时间可达约 100 µs |
| §6.8 p.7 | tIV（ROW、COL 到 INT）：键事件、解锁或溢出 20–60 µs；GPI 中断且去抖开 40–120 µs；去抖关 10–30 µs | 输入变化到 INT 有效的时间 |
| §6.9 p.7 | Key press to detection delay 25 µs；Key release to detection delay 25 µs；Debounce 60 ms（各值按版面在 MAX 列） | 键盘矩阵的开关特性 |
| §8.6.2.15 p.33 | 输入的去抖时间 “This time is 50 μs”；“The debounce time for the keypad is for the columns only. The minimum time is 25 ms.”；“All columns are scanned once every 25 ms to detect any key presses. Two full scans are required to see if any keys were pressed.”；检出在 25 ms 或 40 ms | 输入（GPI 与行）的去抖 50 µs；矩阵的去抖只对列，最短 25 ms |

矩阵的去抖，§6.9 写 60 ms、§8.6.2.15 写最短 25 ms；按下与释放的检出时延，§6.9 写 25 µs、§8.6.2.15 写 25 ms 或 40 ms（单位不同）。

### 模组：Solder Party KeebDeck Basic

**键位表（P04–P06 的依据）。** 行自上而下、键自左而右，印字取 `kd-basic-dim`；矩阵位置写（行，列），取 `kd-pcb` 各开关焊盘的网名（焊盘 1 为列，焊盘 2 为行）；键数为数图所得（计算）。

| 行 | 键与矩阵位置 | 键数 |
| --- | --- | --- |
| 1 | ESC（0,0）、□（0,1）、△（0,3）、×（0,4）、〔中央印制造商标志，无键〕、○（0,5）、♣（0,6）、◇（0,7）、⌫（0,8） | 8 |
| 2 | 重音符与波浪号键（1,0）、1（1,1）、2（1,2）……9（1,9）、0（1,10）、`-_`（0,9）、`=+`（1,11） | 13 |
| 3 | TAB（2,3）、Q（2,1）、W（2,2）、E（2,0）、R（2,4）、T（2,5）、Y（2,6）、U（2,7）、I（2,8）、O（2,9）、P（2,10）、`[{`（0,10）、`]}`（2,11） | 13 |
| 4 | FN（3,0）、A（3,1）、S（3,2）……L（3,9）、`;:`（3,10）、`'"`（3,11）、⏎（0,11） | 13 |
| 5 | ⇧（4,0）、Z（4,1）……M（4,7）、`,<`（4,8）、`.>`（4,9）、`/?`（4,10）、↑（4,11）、⇧（5,11） | 13 |
| 6 | CTRL（5,0）、制造商标志键（5,1）、ALT（5,2）、反斜杠与竖线键（5,3）、空格（5,4）（5,5）（5,6）、ALT（5,7）、←（5,8）、↓（5,9）、→（5,10） | 9 |
| 合计 | 69 键（与 `kdk-readme:5`、`kd-kbd:681` 一致）；矩阵 72 个位置用 71 个，（0,2）空（计算） | 69 |

原理图的开关 SW1–SW71 共 71 个，其中 SW65–SW67（值 SW_SPACE1–SW_SPACE3）在 PCB 上位于同一空格键下（`kd-sch:24050`、`:31050`、`:31723`；`kd-pcb` 坐标），随附固件把三者并为一个空格（参考（源码），`kd-qmk` keymap.c:30–50）；SW72（值 SW_BOOT）是 Boot 按钮位，未装（`kd-sch:28209`）。

| 编号 | 参数 | 标称（制造商或官方） | 出处 | 参考（源码）、计算或推理（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | Solder Party AB；KeebDeck Basic，硬件 Rev 1.1（提交说明 “Rev 1.1 - Production”）；PCB 丝印 “KeebDeck Basic \| by arturo182 \| Jan 2025”。所用键盘件：Solder Party KeebDeck Keyboard（69 键；README 写 6x13 的文件为定稿）。说明页只列一种，没有变体 | `kd-basic:806`、`:693`；`kd-hw-commit:15`；`kd-pcb:45043`；`kdk-readme:5`、`:17` | — |
| P02 | 资料 | 说明页无版本字段，印 “Last modified November 8, 2025”；设计文件以提交 `2b537ce`（模组）与 `f1c074c`（键盘件）固定，原理图标题栏无版本字段；`kd-sch-pdf` 生成于 2025-05-04，早于 Rev 1.1 的提交（作者日期 2025-11-08T04:41:20Z），元件值以 `kd-sch` 为准，两者对照未见差异；背光驱动 AP3032 Rev. 1.2（Dec. 2012），稳压器 AP2112 DS39724 Rev. 2-2（June 2017）；**微控制器数据手册未取得**（制造商 Downloads 页链接的 STM32F042x4/x6 数据手册，三次请求都没有取得，错误照访问记录写在出处表的“未取得”一段），版本：未知 | `kd-basic:730`；`kd-basic-dl:703`；`kd-hw-commit:8`；`kd-sch-png` 标题栏；`ap3032` 页脚；`ap2112` 页脚 | — |
| P03 | 类别与扫描路径 | 现成模组：两块 PCB 夹住键盘件组装而成。路径一：默认 QMK 固件，经 USB HID、USB Type-C 交出；路径二乙：刷另一套固件后经测试点的 I²C 读键盘 FIFO（与 BBQ10、BBQ20 的库兼容）。受影响的判据：D1 的 P09–P11，D2 的 P15–P22，D3 的 P27；D5 引入微控制器（R30） | `kd-basic:685`、`:686`、`:692`、`:693` | 路径二乙的固件由 kyto 按决策 7 自写（R01） |
| P04 | 键数与布局 | 69 键，6 行正交排布（键位表）。修饰键：⇧ 两个，在第 5 行最左与最右（↑ 之右）；CTRL 1 个，在第 6 行最左；ALT 2 个，在空格两侧；FN 在第 4 行最左（A 之左）；ESC 在左上角，⌫ 在右上角，⏎ 在第 4 行最右；没有 Caps Lock、Win 与 Delete 的印字键 | `kd-basic-dim`；`kdk-readme:5`；`kd-kbd:681` | 计算： $8 + 13 + 13 + 13 + 13 + 9 = 69$ 。参考（源码）：随附键表把制造商标志键设为 KC_LGUI、六个符号键设为 F1–F6、FN 设为 MO(1)（`kd-qmk` keymap.c:13–18） |
| P05 | 取消（停止）键 | 键表中没有印“停止”“取消”或 Stop 的键。69 个键（71 个触点）都在矩阵中各占位置，没有 Fn 层的印字；制造商写多出的键 “can be assigned any function”。**不能**单独接线于矩阵与控制器之外：71 个触点的焊盘都直接接行列网，控制器没有空闲的 GPIO 脚。没有电源键（键表中无） | `kd-basic-dim`；`kd-kbd:681`；`kd-pcb` 各开关焊盘、`:10400–:10754`（U3 焊盘） | 推理（由 `kd-kbd:681` 推出）：停止键能设为基本层上的独立物理键，如六个符号键或标志键之一，由 kyto 固件的键表定。停止键选哪一个键属以后的布局设计（R06），本提案不定 |
| P06 | 导航与标准键 | K01 五类：四向导航，有（↑ 在第 5 行右起第 2 位，←、↓、→ 在第 6 行右端，倒 T）；确认，键表中无同名或同标注的键；返回或退出，键表中无；菜单或工具箱入口，键表中无；在区域之间切换的键，键表中无。取 0x07 标准码的键：Shift 有（2），Ctrl 有（1），Alt 有（2），Esc 有，Tab 有，Backspace 有（印 ⌫），Enter 有（印 ⏎），Delete 键表中无，空格有，方向键有（4）。缺的写作代价 | `kd-basic-dim` | R14：不把 ⏎、ESC、TAB 推断为“确认”“返回”“区域切换”。参考（源码）：随附固件在 FN 层把 ⌫ 位设为 KC_DEL（`kd-qmk` keymap.c:21） |
| P07 | 数学与导航键区 | 无：只有一个 69 键的键区，没有独立的数字或导航键区；按键垫 85.80 × 48.60 mm。另加键区时要第二个扫描源（不在本候选） | `kd-basic-dim`；`kdk-dim` 第 1 页 | — |
| P08 | 按键开关 | 类型：硅胶按键垫加粘贴式金属弹片片（两件都需要），按键垫置于弹片片之上，由前盖压住；PCB 上触点的封装名为 Metal_Dome_Oblong_5x4mm。键程、操作力、寿命：未知（制造商资料没写）。现成件：按键垫由制造商开模生产，键盘件单独出售，kyto 不需开模（R23）；印字的定制须 500 件以上 | `kd-kbd:682`、`:683`、`:693`、`:697`；`kd-pcb:360` | — |
| P09 | 扫描方式 | 矩阵 6 行（ROW0–ROW5）× 12 列（COL0–COL11），没有直接线；控制器 STMicroelectronics STM32F042G6U（原理图符号值 STM32F042G6Ux，PCB 丝印 “STM32F042 / G6U6”，QFN-28），数据手册版本：未知（未取得）。行脚：ROW0 PA0（6 脚）、ROW1 PF1（3）、ROW2 PF0（2）、ROW3 PB8（1 脚，网名 BOOT0）、ROW4 PB5（26）、ROW5 PB4（25）；列脚：COL0 PA13（21）、COL1 PA14（22）、COL2 PB3（24）、COL3–COL9 PA1–PA7（7–13）、COL10 PB0（14）、COL11 PB1（15）。矩阵能否在控制器之外接入：没有连接器引出行列；只有 COL0、COL1 经背面测试点 TP4（TP_SWDIO）、TP5（TP_SWCLK）可接，其余行列只在开关焊盘与控制器之间 | `kd-sch:22985`；`kd-pcb:10154`、`:10400–:10754`、`:45031`、`:43286`、`:42349`；`kd-sch-png` 区 C3–C4 | 参考（源码）：行脚 A0、F1、F0、B8、B5、B4，列脚 A13、A14、B3、A1–A7、B0、B1（`kd-qmk` keyboard.json:26–27），与 PCB 一致 |
| P10 | 所需的固件 | 微控制器：STM32F042G6U，数据手册未取得。编程与恢复接口：① 背面 Boot 按钮位 SW72（未装，接 BOOT0 网与 +3.3 V），出厂在焊盘上涂了指甲油；制造商自述的设计缺陷：插线时手指短接该焊盘可能进入引导程序；② 不装按钮时，插线时按住 Esc，由 QMK 固件让微控制器进入引导程序；③ SWD 测试点 TP4（SWDIO，与 COL0 同网）、TP5（SWCLK，与 COL1 同网）。ROM 引导程序的种类与协议：未知（数据手册未取得）。随附固件：默认 QMK（源码公开），制造商写明可刷另一套固件启用 I²C；按决策 7 须由 kyto 固件替换。模组上没有晶振，USB 时钟的来源：未知 | `kd-basic:686`、`:694`；`kd-sch:28209`；`kd-pcb:43900–:43909`、`:43286`、`:42349`；`kd-sch-png` 区 C4–D5 | 参考（源码）：引导程序 stm32-dfu（`kd-qmk` keyboard.json:7）；插线时按住矩阵（0,0）的键进入引导程序（`kd-qmk` readme.md:23–27）；USB 用 PA11、PA12 重映射到 PA9、PA10 的脚（keebdeck_basic.c:6–9）；随附行为见 P20。推理（R03）：crates.io 的 `embassy-stm32` 0.6.0 有特性 `stm32f042g6`（`crate-embassy-stm32` 第 7 行）。另一套 I²C 固件：未知（`kd-basic:686` 没有给链接） |
| P11 | 去抖与多键同按 | 去抖：由 kyto 固件定（固件的编写见不含）。每键二极管：无（71 个触点的焊盘直接接行列网，元件表中的二极管只有 D1 与背光 LED）；原理图注 “TAB and E switched cols to avoid ghosting on TAB and COL0.”。无鬼键的条件：未知（制造商没写）。报告的容量与溢出：由 kyto 固件定（固件的编写见不含）；启动协议下为 6 个非修饰键，超过时或组合无法确定（如鬼键）时报 ErrorRollOver | `kd-pcb` 各开关焊盘；`kd-sch:17490`；`kd-sch-png` 区 A1–A2；`usb-hid-1.11` 附录 C p.62、F.3 p.74 | 参考（源码）：去抖为 QMK 默认的 sym_defer_g，5 ms（`qmk-core` common_features.mk:671、sym_defer_g.c:23–24）；keyboard.json:25 的 `"ghost": true` 即 MATRIX_HAS_GHOST，判定有鬼键时忽略该行的变化（info_config.hjson:128；keyboard.c:246–270）；键盘报告 8 字节、6 个键（report.h:140–145） |
| P12 | 背光与层锁定指示灯 | 背光：能装，**未装**。所需的走线：已布在 PCB 上（BL_CTRL 从控制器 23 脚 PA15 到驱动的 CTRL 脚）。驱动位置：模组上的 U1 AP3032KTR（升压 LED 驱动），VIN 接 +3.3 V，配电感 L1 6.8 µH、肖特基二极管 D1 1N5819、C1 10 µF、C2 1 µF、电阻 R1 4.7 kΩ（BL_CTRL 到地）、检流电阻 R2 4.7 Ω，LED 为 8 个 LTW-010DCG-SR-G（D2–D9），都标 DNP；说明页写 “unpopulated footprints for LED backlight circuitry. You can solder the missing parts to add a backlight”。AP3032 的 CTRL 脚接高使能、接低关断，可作 PWM 调光；ISHDN 50 µA（典型列，表头条件 VIN 5.0 V；VIN 3.3 V 时：未知）。标称功耗：未知（Solder Party 没写；原理图的 LED 型号为 LTW-010DCG-SR-G，器件制造商 Lite-On 公开的 LTW-010DCG 数据手册没有列 -SR-G 这一后缀，不按它取值，见出处表的“未取得”一段）。层锁定指示灯：**不能先装**，原理图与 PCB 没有指示灯位，控制器的 GPIO 脚都已接网。主机控制灯的路径：路径一经 HID 输出报告写 kyto 固件，路径二乙经 I²C 写 kyto 固件；固件不按自己的状态点灯（R07） | `kd-basic:696`；`kd-kbd:685`；`kd-sch:30626`（U1）、`:27654`（L1）、`:29696`（D1）、`:31427`（C1）、`:28414`（C2）、`:25381`（R1）、`:24924`（R2）；`kd-sch-png` 区 C5；`kd-pcb:10704`；`ap3032` p.2、p.4、p.5；`usb-hid-1.11` 附录 C p.62 | 计算：LED 按 PCB 网表接成 2 串、每串 4 个；LED 总电流 $200 / 4.7 \approx 42.6$ mA（输入：AP3032 的 VFB 200 mV 典型与电阻 R2 4.7 Ω，`ap3032` p.5、p.9）。参考（源码）：随附固件把背光设在 A15、软件 PWM、8 级（`kd-qmk` keyboard.json:2–6、:36–40） |
| P29 | 主机能否关断背光 | 不适用（背光未装） | R04、R16 | — |
| P30 | 关断的方式与出处 | 不适用（背光未装） | R04、R16 | — |
| P31 | 关断后的静态功耗 | 不适用（背光未装） | R04、R16 | — |
| P13 | 指点设备 | 模组没有自带指点设备（元件表中无）。键盘件顶行中央的缺口（8.60 × 8.85 mm）与弹片片上的方孔为 PAW-A350 光学指点模块预留，本模组在该处只印制造商标志 | `kd-sch`；`kd-kbd:689`；`kdk-dim` 第 1 页、第 4 页；`kd-basic-dim` | — |
| P14 | 供电与功耗 | 电源轨：USB VBUS（J1，+5V 网）经 U2 AP2112K-3.3（EN 接 +5V，常开）得 +3.3 V；微控制器的 VDD、VDDA、VDDIO2、I²C 上拉与背光驱动位都接 +3.3 V。AP2112 的 VIN 2.5–6.0 V；AP2112-3.3 静态电流 55 µA 典型、80 µA 最大（VIN 4.3 V，空载）。I/O 电平：3.3 V；说明页写 “This board is not 5V-tolerant!”。模组的标称电流与待机电流：未知（制造商没写，微控制器数据手册未取得）。路径二乙的供电：测试点 TP3 接 +3.3V 网、TP2 接地；经此供电时与 U2 输出的关系：未知（制造商没写） | `kd-pcb:6149`、`:2656–:2696`、`:10452`、`:10620`、`:10630`、`:42567`、`:42458`；`kd-sch:31805`；`ap2112` p.3、p.8；`kd-basic:697` | 只有稳压器一项有数值，合计不能算出。USB 下游电流由载板管理；断电或关机时任何引脚不得有外部电压，模组的 SCL、SDA 经电阻 R5、R6 上拉到模组自己的 +3.3 V（`casxi-build@d1e1034a:docs/architecture/hardware-platform.md:29–30`；P18） |

### 两值并存与资料中的不一致

按 R04 两值都写，下表汇总，位置以各格为准。

| 候选 | 参数 | 值一 | 值二 | 同一文档 |
| --- | --- | --- | --- | --- |
| 两个分立方案 | 开关的键程与操作力（P08） | 0.25 +0.2/−0.1 mm；1.57 ± 0.49 N（`skqg-spec` §7.1、§7.2） | 0.25 mm；1.57 N（`skqg-cat`；`skqg-page`） | 否 |
| 两个分立方案 | 开关的抖动（P11） | 初始 ON、OFF 各 ≤10 ms（`skqg-spec` §6.4） | 寿命试验后各 ≤20 ms（§9.1） | 是（条件不同） |
| 两个分立方案 | 开关的尺寸资料（P26） | 规格书 §2.2 指向会员区的 Product Drawing（`skqg-spec` p.1） | 目录 Drawing No.1，只是概要规格（`skqg-cat` Note 1） | 否 |
| 分立 USB | RP2040 的 USB 描述（P15） | “USB 1.1 controller and PHY, with host and device support”（`rp2040-ds` p.8；§1.2 p.9 写 USB 1.1 Host/Device；`rp2040-brief` p.3 同） | “RP2040 contains a USB 2.0 controller”“integrated USB 1.1 PHY”，设备为 “USB 2.0-compatible Full Speed device (12Mbps)”（`rp2040-ds` §4.1.1 p.383） | 是（速度两处一致，全速 12 Mbps） |
| 分立 USB | RP2040 表 636 的单位（P14） | 表头 Typical DVDD Current Consumption（μA/MHz） | 正文写这是 125 MHz 系统时钟下的绝对电流（`rp2040-ds` §5.7.1 p.623） | 是；照录，不进比较表 |
| 分立 USB | RP2040 的料号（P01） | 制造商订货号 SC0914(7)、SC0914(13)（`rp2040-ds` 表 638） | 渠道料号 SC0908、SC090801、75-1197（P23 的页面） | 否；不推断对应关系 |
| 分立 I²C | 待机电流（P14） | 3 µA（`tca8418-ds` p.1） | 10 µA，振荡器关（§6.5 p.5） | 是 |
| 分立 I²C | 矩阵去抖（P11） | 60 ms（§6.9 p.7） | 最短 25 ms（§8.6.2.15 p.33） | 是 |
| 分立 I²C | 按下与释放的检出时延（P11） | 25 µs（§6.9 p.7） | 25 ms 或 40 ms（§8.6.2.15 p.33） | 是 |
| 分立 I²C | 溢出中断的条件（P11） | `OVR_FLOW_IEN` 置位即拉低 INT（§8.3.1.4 p.17） | 勘误：须位 3 与位 5 都置位（§8.6.4.1 p.36）；默认模式下 `OVR_FLOW_INT` 是否置位：未知 | 是 |
| 分立 I²C | CAD_INT 的引脚（P20） | `CAD_INT` 位在 YFP 封装上拉 CAD_INT 脚（§8.6.2.2 p.29） | 勘误 §8.6.3.2 写 “This device has an individual pin for the CAD_INT unlike the TCA8418”（p.35）；附录只列 RTW 封装；RTW 上 `CAD_INT` 是否拉低 INT：未知 | 是 |
| 分立 I²C | 键号范围（P20） | “A value of 0 to 80 indicate which key”（§8.6.2.4 p.30） | 表 1 从 1 起；读到 0 表示 FIFO 已空（p.15；§8.3.1.3 p.16） | 是 |
| 分立 I²C | 寄存器地址（P22） | 表 9：GPI_EM3 0x22、DEBOUNCE_DIS2 0x2A、GPIO_PULL2 0x2D（p.25–27） | 各节小表：0x23（§8.6.2.12 p.32）、0x30（§8.6.2.15 p.33）、0x3D（§8.6.2.16 p.34）；三节标题的地址范围与表 9 一致 | 是 |
| 分立 I²C | INT 的撤销（P17） | 端口输入回到原值或读该端口即复位中断（§8.3.5 p.20，通用 I/O 的写法） | FIFO 清空之前 K_INT 位与 INT 脚不撤销（§8.6.2.4 p.30） | 是 |
| 模组 | 控制器型号（P09） | 原理图符号值 STM32F042G6Ux（`kd-sch:22985`） | PCB 丝印 “STM32F042 / G6U6”（`kd-pcb:45031`）；说明页只写 STM32F042（`kd-basic:693`） | 否 |
| 模组 | 矩阵或键盘件的规格（P04、P09） | 原理图与 PCB：矩阵 6 行 × 12 列（`kd-sch`；`kd-pcb`） | README 写 “Only the 6x13 KeebDeck Keyboard files are final”（`kdk-readme:17`） | 否；两处所指的可能不是同一项，不推断 |
| 模组 | 按键垫外形（P26） | 85x48 mm（`kdk-readme:5`；`kd-kbd:681`） | 85.80 × 48.60 mm（`kdk-dim` 第 1 页） | 否 |
| 模组 | 5 V 耐受（P14） | “This board is not 5V-tolerant!”（`kd-basic:697`） | 渠道页 “The MCU GPIOs are not 5V-tolerant! (USB still works as expected)”（`cp2-lectronz-kd-basic:131`） | 否；渠道页只作对照 |
| 模组 | 单价（P23） | 7.0 欧元（`cp2-lectronz-kd-basic:115`） | 7.74 美元（同页 :145） | 是 |
| 模组 | 测试点 TP2、TP3（P27） | 值字段都写 TP_UART_TX（`kd-sch:24446`、`:32406`） | PCB 上分别接地与 +3.3 V（`kd-pcb:42458`、`:42567`） | 否；以 PCB 的网为准 |
| 模组 | 第 3 行的网名（P09） | 原理图标签 ROW3 与 BOOT0 在同一导线上（`kd-sch:22885`、`:22725`） | PCB 网名 /BOOT0（`kd-pcb:10400`） | 否 |
| 平台 | USB 3.0 口的 D+、D−（P16） | 表 4 写 “USB 3.0 port n DP”“DM”（`cm5-ds` §4.2 p.21） | 附录 B.1.1 表 14 写 “USB 2.0 signal”（`cm5-ds` p.34） | 是 |
| 平台 | CM5 的 I²C 数（P17） | §1.3 “Up to five I2C”（`cm5-ds` p.5） | §2.9.2 “Four I2C controllers”（p.12）；§2.6 两条命名总线（p.10） | 是 |
| 平台 | CM5 的 GPIO 数（P18） | §1.3 “Up to 30 GPIOs”（`cm5-ds` p.5） | §2.9 “There are 28 general-purpose I/O (GPIO) pins available”（p.11） | 是 |
| 平台 | RP1 IO_BANK0 tick 的分频宽度（P22） | §3.8 正文写 9 位整数分频（`rp1-periph` p.52） | 表 71 `IO_BANK0_CYCLES` 的字段为 bits 27:0（p.56） | 是 |
| 平台 | 启动报告的长度（P19） | “the first 8 bytes of keyboard reports … must conform”，设备可以追加数据（`usb-hid-1.11` 附录 B p.59） | “The report may not exceed 8 bytes in length”（同页） | 是 |
| 平台 | 修饰键用法的写法（P19） | HUT §10 说明写 0x224 至 0x231（`usb-hut` p.89），表中为 E0–E7（p.94–95） | HID 1.11 B.1 写 Usage Minimum (224)、Usage Maximum (231)（`usb-hid-1.11` p.59） | 否；照原文分写 |

`cm5-ds` 一行的说明：读法 R18 与 e00-t01-sources.tsv 的 `cm5-ds` 一行把 “USB 2.0 signal” 同注到 §4.2 的引脚表上；原文只在附录 B.1.1 的表 14，表 4 写 “USB 3.0 port n DP/DM”。本文照两表原文分写；这四脚是各 USB 3.0 口的 USB 2.0 线对，这一结论有表 14 与记录 `casxi-build@d1e1034a:docs/architecture/hardware-platform.md:34` 支持，不受影响。

## D2：输入路径

### 平台一侧

平台事实只取 e00-t01-sources.tsv 中类别为官方（`cm5-ds`、`rp1-periph`）与标准（`usb-hid-1.11`、`usb-hut`）的资料；各 USB 口属哪个控制器另引参考 `linux-cm5-dts` 与记录（R17、R18）。寄存器基址、引脚、功能号与中断的分配不作本节的列（C02）。

**USB 根口（P15、P16，R18）。**

- **口数。** CM5 有一个 USB 2.0 高速口与两个 USB 3.0 口（`cm5-ds` §1.3 p.5、§2.4.1 p.8）；USB 2.0 口作主机要 `dtoverlay=dwc2,dr_mode=host`（§2.4.2 p.9）。USB 3.0 口的 D+、D−：表 4 写作 USB3-0-DP、DM（脚 134、136）与 USB3-1-DP、DM（脚 163、165）（§4.2 p.21），附录 B.1.1 表 14 把这四脚写作 “USB 2.0 signal”（p.34）。
- **控制器归属。** `cm5-ds` 不写各口属哪个控制器。RP1 有两个独立的 xHCI 控制器，各接一个 USB 3.0 PHY 与一个 USB 2.0 PHY（`rp1-periph` 第 1 章 p.4）；每个控制器两个下游口，各口带宽独立（第 5 章 p.62）。参考（源码）：CM5 的板级设备树启用 `&rp1_usb0`、`&rp1_usb1`（`linux-cm5-dts:186–194`）。记录：三个 USB 根级连接是 RP1 的两个 USB 3.0 口与 BCM2712 的一个 USB 2.0 口（`koine@ddd65546:docs/decisions/0039-kyto-form-families-and-cm5-platform.md:46`），USB 2.0 口在 DWC2 上（`casxi-build@d1e1034a:docs/architecture/hardware-platform.md:34`）。
- **一个口的两组线对。** `cm5-ds` 没有写 USB3-n-DP、DM 接 RP1 的哪个 PHY，所以一个 USB 3.0 口的 USB 2.0 线对与 SuperSpeed 线对能否分给两个设备：未知（R18）。
- **速度相合。** RP2040 的设备为 “USB 2.0-compatible Full Speed device (12Mbps)”（`rp2040-ds` §4.1.1.1.1 p.383）；RP1 每个 xHCI 的 USB 2.0 总线实例支持 HS、FS、LS（`rp1-periph` 第 5 章 p.62）。模组的 USB 速度：未知（微控制器数据手册未取得）。
- **根口占用。** 横握至少两个对外 USB host 口（ADR-0041 决策 29，`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:186`，推荐默认）。路径一：计算 $1 + 2 = 3$ ，多于两个 USB 3.0 口；键盘不接 DWC2 时要集线器，加不加、加在哪里留给 C19（`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:145`）。两族载板的 USB 规则是同一设计（ADR-0039 决策 6，`koine@ddd65546:docs/decisions/0039-kyto-form-families-and-cm5-platform.md:69`），根口分配属 C19。krepi 0.2 的记录只写 “xHCI 与 HID 启动协议键盘”（`casxi-build@d1e1034a:plans/krepi-target-scope.md:290`），集线器驱动是否在内：未知。路径二甲、二乙：不占根口，两个对外口正好占满两个 USB 3.0 口（计算）。研究的判断：路径一的代价落在 USB 根口（`casxi-build@d1e1034a:docs/research/kyto-target/k-keyboard.md:375`）。
- **DWC2 口的代价**（写作代价，不排除）：DWC2 口只作服务口（DB84，`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:324`）；DWC2 的主机驱动只在载板把设备接在该口时由 krepi 0.2「CM5 板级支持」实例化，不在 krepi 0.2 的 xHCI 启动协议驱动之内（`koine@ddd65546:docs/decisions/0039-kyto-form-families-and-cm5-platform.md:120`、`:124`；`casxi-build@d1e1034a:plans/krepi-id-migration.md:1272`）；`nRPIBOOT` 的 USB 引导经同一口（`casxi-build@d1e1034a:docs/architecture/hardware-platform.md:32`）。

**RP1 的 I²C 与 GPIO 中断（P15、P17、P18，R19）。**

- **I²C。** RP1 有 7 个相同的 I²C 控制器，4 个在 GPIO bank 0 上；支持 standard（0–100 kbps）、fast（≤400 kbps）与 fast mode plus（≤1000 kbps），不支持 High-speed 与 Ultra-Fast（`rp1-periph` §3.5 p.48）；Synopsys DW_apb_i2c v2.02（§3.5.1 p.48–49）；SCL、SDA 的焊盘应配上拉、限摆率与施密特触发（§3.5.1.3 p.49）。CM5 的 I²C 数三处写法见[两值并存](#两值并存与资料中的不一致)；命名总线：`SDA0`、`SCL0` 接 RP1 的 GPIO38、39，通常给 MIPI0，MIPI0 不用时可作通用 I²C（`cm5-ds` §2.6.1 p.10）；`ID_SD`、`ID_SC` 通常留作识别 HAT 与控制 MIPI1 的设备（§2.6.2 p.10）。横握产品屏提案的推荐默认接 MIPI0（`koine@ddd65546:docs/proposals/kyto-screen-landscape.md:200`，记录）。本提案只写总线与出处，不做分配（R19；C02）。
- **GPIO 中断。** 每个 GPIO 可在电平、去抖后的电平、边沿与滤波后的边沿上产生中断，共八种；滤波版本 “controlled by a time constant register, which operates in units of IO_BANK0 ticks”；用电平中断时，PCIe 的中断转消息块须启用 IACK 机制，否则主机可能漏中断（`rp1-periph` §3.1.2 p.17）；RP1 的中断经 PCIe MSI-X 送主机（§6.2 p.80）。
- **滤波的时间基准。** tick 由 `clk_ref`（标称 XOSC）经运行时可改的整数分频得到，TICK_IOBANK0 是 GPIO 去抖与滤波的时间基准（`rp1-periph` §3.8 p.52）；参考时钟为 50 MHz 晶振（§2.5 p.11）；分频宽度两值见[两值并存](#两值并存与资料中的不一致)；`IO_BANK0_CTRL.ENABLE` 的复位值为 0（表 70 p.56），引导固件交出之前是否已启用：未知；`GPIOn_CTRL` 的 `F_M` 字段为滤波与去抖的时间常数（表 8 p.21–22），换算式文档没有写，未知。滤波时间由 krepi 配置，不是候选参数（R19）。
- **电平。** `GPIO_VREF` 接 `CM5_1.8V` 为 1.8 V、接 `CM5_3.3V` 为 3.3 V，也可由外部 2.5 V 供给，但只在 `CM5_1.8v` 上电时有效、其下降后 1 ms 内放尽；28 个 GPIO 合计负载不超过 50 mA（`cm5-ds` §2.9 p.11）。断电时：`cm5-ds` §4.2.1（p.23）写 CM5 断电或关机时任何引脚不得加外部电压；`rp1-periph` §3.1.3（p.17）写 RP1 焊盘在 IOVDD 为 0 V、引脚低于 3.63 V 时只流入很小的电流；两句都写，本文不判断哪一句对 CM5 的引脚适用。
- **保留的引脚。** 首个实验台上 GPIO17 与 GPIO27 的回环保留（`casxi-build@d1e1034a:progress/projects/kyto-0.1.md:89` 的 MD-01；DB49，`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:294`）；键盘扫描与显示的引脚冲突在 C02 的首版分配表之前处置；本提案只计数，不分配（R19）。

**独立停止线（DB23，R11）。** 停止键不进矩阵、不经控制器时，接 RP1 的一个 GPIO，在去抖后的电平或滤波后的边沿上产生中断（`rp1-periph` §3.1.2 p.17），要 krepi 的 RP1 GPIO 驱动，占 1 根 GPIO，电平按 `GPIO_VREF`。采用独立线时，停止键的用法码“不由 kyto 固件给、落在 krepi 的配置上”是 kosmo 答复的推断（`kosmo-reply` :89，推断）。不走独立线时：路径一依赖控制器固件与 USB 枚举；路径二甲经扫描芯片的 FIFO，不依赖 USB，但在 krepi 配置芯片之前读不到（推理，由 `tca8418-ds` §8.6.2 p.25 与 §8.1 p.15 推出）；路径二乙依赖 kyto 固件。研究的判断：只有路径二、三或独立停止线能在 USB 之前读键（`casxi-build@d1e1034a:docs/research/kyto-target/k-keyboard.md:415`），固件卡死时停止键的长按到不了驱动（`:348`）。接法由 D5 的选型 ADR 与 krepi 的输入栈定，选哪根 GPIO（C02，DB49）与 krepi 一侧的合并去重不在本任务（R11）。

**启动协议驱动是否直接适用（P19，R09、R10，DB25）。**

- **标准原文。** 子类 1 为启动接口子类，协议 1 为键盘（`usb-hid-1.11` §4.2 p.8、§4.3 p.9）；启动键盘描述符的修饰键字节为用法 224–231 的 8 个位，键码数组 6 字节，“Usage Page (Key Codes), Usage Minimum (0), Usage Maximum (255)”，输入报告 8 字节、输出报告 1 字节（附录 B.1 p.59–60）；附录 B 写前 8 字节须合启动描述符，同段又写报告不得超过 8 字节、BIOS 忽略扩展（p.59，两句并存）；“Boot Keyboards must support the boot protocol and the Set_Protocol request.”（附录 C p.63）；“When initialized, all devices default to report protocol.”，主机应在初始化时设定协议（§7.2.5、§7.2.6 p.54）。
- **基本键与厂商页。** 基本键在 kyto 固件声明子类 1、协议 1，按 B.1 报告并支持 Set_Protocol 与 Set_Idle 时，可走 krepi 0.2 的启动协议键盘驱动（`casxi-build@d1e1034a:plans/krepi-target-scope.md:290`）。厂商页的键与 Fn 层在启动协议下不可用：键码数组只用 Key Codes 页（附录 B.1 p.60），键盘页 0x07 没有 Fn 的用法（`usb-hut` §10 p.89），Generic Desktop 页的 System Function Shift（0x97）不在启动报告之内（§4.5 p.43）；要报告协议与 krepi 的产品键盘驱动（DB25，`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:271`）。
- **0x78 Keyboard Stop，三条事实并列**（R09，只记事实，不定码）：在 B.1 键码数组的 0–255 之内（计算，`usb-hid-1.11` p.60）；不在附录 E 示例描述符的 0–101 之内（计算，p.69）；不在 HUT §10 Boot 一列标出的最低集合之内（`usb-hut` p.92）。krepi 关于启动协议后备下停止键的请求交 K16（`koine@ddd65546:plans/kyto-target-scope.md:964`），本任务不处置。
- **复合设备与指点接口。** HID 1.11 附录 E 的示例本身就是键盘加指点设备、用两个接口以支持启动协议（`usb-hid-1.11` 附录 E p.66、E.2 p.67、E.7 p.70）；“两者兼得的常见做法是复合设备”是研究的判断（DB25）。各候选的控制器能否呈现多个接口见各自的 P19。

**与 `krepi/0.1/F01/T04` 的核对依据（P21，R20）。** 该任务在 `d1e1034` 为 PLANNED，没有开工记录，也没有已合入的提案（`casxi-build@d1e1034a:progress/projects/krepi-0.1.md:50`），按其任务行 D1 的三类核对：开发显示路径、显示与输入驱动的形态、渲染路径的硬件一侧（`casxi-build@d1e1034a:plans/krepi-0.1.md:248`）。分界依负责人 2026-11-09 的已定输入第 2–4 条（`casxi-build@d1e1034a:plans/krepi-id-migration.md:924–926`）与 krepi 的读法 K10（`casxi-build@d1e1034a:plans/krepi-id-migration.md:1270–1272`）；输入设备服务提供规范化事件（HID 用法码、按下与释放、IRQ 时间戳、成包与丢失标记）与设备描述（`casxi-build@d1e1034a:docs/architecture/interfaces.md:34`）。三个候选的第 ① 类（开发显示路径）与第 ③ 类（渲染路径的硬件一侧）都不适用：键盘不在显示路径上，也不涉及 CPU 软件渲染或 VideoCore；第 ② 类见各候选的 P21。平台、标准与扫描芯片一侧没有发现与已定分界不合的硬件事实：HID 把重复放在主机（`usb-hid-1.11` 附录 C p.62），TCA8418 没有重复、Fn 或层的逻辑；模组随附固件在键盘一侧解析层，属候选的代价（R05），不是硬件与分界的冲突；本提案不按 TS-08 登记。

**与开发输入路径是否相同（P19 末项，R09）。** 开发用 USB 键盘的路径读作 krepi 0.2 的 xHCI 与启动协议键盘驱动（R09；`casxi-build@d1e1034a:plans/krepi-target-scope.md:290`）；Pi 5 的 USB 由 RP1 的两个 xHCI 提供（`rp1-periph` 第 1 章 p.4）。路径一接 RP1 的 USB 3.0 口时，基本键与开发用 USB 键盘同一控制器类型与同一启动协议驱动，报告协议部分要 krepi 的产品键盘驱动；接 DWC2 时不同。路径二甲、二乙不同（RP1 的 I²C 与 GPIO 中断）；推理（由 `cm5-ds` §2.9 p.11 “correspond to the GPIO pins on the Raspberry Pi 5 40-pin header” 推出）：同一颗扫描芯片接 Pi 5 的 40 针时，SoC 一侧走与 CM5 相同的 RP1 I²C 与 GPIO。`kyto/0.1/H01/T00` 的任务行要求注入器写明所发报告的形式（启动协议键盘的 8 字节报告）（`koine@ddd65546:plans/kyto-0.1.md:95`，记录）。

### 接口列（P15、P16、P22）

`krepi/0.1/F01/T04` D3 读取的接口列（R21）；krepi 的输入路径假设由 krepi 的 ADR 写。

| 候选与路径 | SoC 一侧（P15） | 接 CM5 的口与占用（P16） | krepi 侧所需的驱动与服务（P22） |
| --- | --- | --- | --- |
| 分立 USB（路径一） | RP1 xHCI 上的 USB HID（全速设备） | 推荐：两个 USB 3.0 口之一的 USB 2.0 线对，占一个根口或集线器的一口；接 DWC2 为代价；GPIO 0 根 | RP1 xHCI、USB 枚举与 HID 启动协议键盘（krepi 0.2）；厂商页键与 Fn 层另要报告协议的产品键盘驱动（DB25，K16）；经集线器时加集线器驱动（krepi 0.2 是否含：未知）；接 DWC2 时另要 DWC2 主机驱动 |
| 分立 I²C（路径二甲） | RP1 的 I²C，加一根 RP1 GPIO 作 INT 的中断 | 不占根口；I²C 2 根、INT 1 根、RESET 0 或 1 根（计算，3–4 根；只计数，不分配） | RP1 的 I²C 控制器驱动；RP1 GPIO 中断（INT 用低电平时启用 IACK，或置 `INT_CFG` 后用下降沿）；TCA8418 的设备驱动（上电写配置、读 FIFO、处理溢出）；键号到 HID 用法码的配置 |
| 模组，路径一（默认） | RP1 xHCI 上的 USB HID | 同分立 USB；模组只有 USB Type-C 插座 | 同分立 USB |
| 模组，路径二乙（换 kyto 固件） | RP1 的 I²C；模组没有中断线，驱动轮询 | 不占根口；I²C 2 根，另接 +3.3 V 与地（只计数） | RP1 的 I²C 驱动；kyto 固件定的 I²C 协议；不用 GPIO 中断 |
| 独立停止线（分立 USB 与分立 I²C 可加；模组不能，P05） | RP1 GPIO 的去抖后电平或滤波边沿中断 | 另加 1 根 GPIO | RP1 GPIO 驱动、IO_BANK0 tick 的启用与分频、`F_M` |

### 分立 USB 的输入路径

| 编号 | 参数 | 值 | 出处 | 计算、参考或推理 |
| --- | --- | --- | --- | --- |
| P15 | SoC 一侧 | RP1 xHCI 上的 USB HID；接 CM5 的 USB 2.0 口时为 BCM2712 的 DWC2（另一个控制器与驱动）。独立停止线（若以后的布局采用）另接 RP1 的一个 GPIO | `rp1-periph` 第 1 章 p.4、第 5 章 p.62、§3.1.2 p.17；`cm5-ds` §2.4.2 p.8–9 | 参考（源码）：`linux-cm5-dts:186–194` |
| P16 | 接 CM5 的 USB 口与根口占用 | 推荐：两个 USB 3.0 口之一的 USB 2.0 线对；RP2040 只作全速设备（12 Mbps），用 USB 2.0 线对即可。占用：一个 USB 3.0 根口或集线器的一口；加两个对外口要集线器，加不加留给 C19。代价：接 DWC2 与 DB84 不合，要 DWC2 主机驱动，与 USB 引导同一口；不作排除。所需 GPIO：0 根 | `cm5-ds` §1.3 p.5、§2.4.1 p.8、§2.4.2 p.8–9、§4.2 p.21、附录 B.1.1 p.34；`rp2040-ds` §4.1.1 p.383；`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:186`、`:324` | 勘误：RP2040-E5，设备经集线器的事务转换器接入且同一转换器上另有频繁轮询的设备时，B0、B1 可能不能枚举，B2 已修（`rp2040-ds` 附录 B p.631–633）；RP2040-E15 只写 VL805 xHCI 与 Bulk IN 端点，对 RP1 的 xHCI 是否适用：未知（p.633–634） |
| P17 | I²C | 不适用（路径一经 USB） | R19 | — |
| P18 | I/O 电平与 `GPIO_VREF`；所需 GPIO 数 | 不适用：不接 CM5 的 GPIO，所需 GPIO 0 根；独立停止线（若采用）按 `GPIO_VREF` 的三档，由以后的布局与载板设计定 | `cm5-ds` §2.9 p.11 | — |
| P19 | 启动协议驱动是否直接适用 | **基本键**：可以，前提是 kyto 固件声明启动接口（子类 1、协议 1），按 B.1 送 8 字节报告，支持 Set_Protocol 与 Set_Idle。**厂商页键与 Fn 层**：启动协议下不可用，要报告协议与产品键盘驱动。**描述符是否声明启动协议**：无随附描述符，由 kyto 固件定（固件的编写见不含）。**能否呈现多个接口**：能，ROM 的 USB 引导程序冷启动时同时呈现大容量存储与 PICOBOOT 两个接口（表 168 的 `disable_interface_mask` 写 “0 To enable both interfaces (as per a cold boot)”，p.135；§2.8.5 写 PICOBOOT 接口 “may be used concurrently with the USB Mass Storage Interface”，p.144）；数据手册另写设备模式支持至多 32 个端点（0–15 各有 IN 与 OUT）与控制、同步、批量、中断四种端点；kyto 固件用几个接口由 kyto 固件定。**指点接口（DB65）**：控制器能呈现多个接口（同上）；指点接口的预留属 K12（不含）。**与开发用 USB 键盘**：接 USB 3.0 口时同一驱动路径（基本键）；接 DWC2 时不同 | `usb-hid-1.11` §4.2 p.8、§4.3 p.9、附录 B.1 p.59–60、附录 C p.63、F.3 p.74；`usb-hut` §10 p.89、p.92；`rp2040-ds` §4.1.1.1.1 p.383、§2.8.3.1.5 表 168 p.135、§2.8.5 p.144；`casxi-build@d1e1034a:plans/krepi-target-scope.md:290` | 推理：“两者兼得的常见做法是复合设备”是研究的判断（`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:271`） |
| P20 | 事件产生的位置 | 见下表 | — | — |
| P21 | 与 `krepi/0.1/F01/T04` D1 三类的配合 | ① 不适用。② 到达驱动的是 RP1 xHCI 上中断 IN 端点送来的 HID 报告；报告是当前按住的键的列表，不是按下与释放的码，按下与释放由主机比较前后两份报告得出，一份报告可含多个事件、顺序不定。溢出：启动协议下超过 6 个非修饰键或组合无法确定时报 ErrorRollOver；报告协议下由 kyto 固件定（固件的编写见不含）。停止键：在矩阵中时作为 kyto 固件分配的一个用法码随报告到达（码在 K16），驱动按配置识别这一个码与时长；独立停止线经 RP1 GPIO 中断到达。轮询间隔由端点描述符的 bInterval 定，由 kyto 固件定（附录 E 的示例为 0x0A）。③ 不适用 | `casxi-build@d1e1034a:plans/krepi-0.1.md:248`；`usb-hid-1.11` 附录 C p.62–63、附录 E.5 p.69、F.3 p.74；`casxi-build@d1e1034a:docs/decisions/0033-kosmo-long-term-plan.md:190`；R20 | 推理：ErrorRollOver 要映射到 IF-24 的“成包与丢失标记”、不能静默丢键（`casxi-build@d1e1034a:docs/research/kyto-target/k-keyboard.md:399`），路径一的 IRQ 时间戳是主机收到报告的时刻（`:365`），都是研究的判断。未写入固件时 RP2040 以 USB 大容量存储设备加 PICOBOOT 枚举，不是 HID 设备（`rp2040-ds` §2.8.1 p.130、§2.8.4 p.143），krepi 的 HID 驱动不会绑定 |
| P22 | krepi 侧所需的驱动与服务 | 见[接口列](#接口列p15p16p22)；灯经 HID 输出报告下发（P12） | `casxi-build@d1e1034a:plans/krepi-target-scope.md:290`；R18、R21 | — |

**事件表（P20，R05）。** 目标位置按已定分界（`casxi-build@d1e1034a:plans/krepi-id-migration.md:924–925`；`casxi-build@d1e1034a:docs/architecture/interfaces.md:14`）。本候选没有随附固件，“本候选”一列写 kyto 固件按 R05 的目标行为与 HID 1.11 的事实。

| 事件 | 目标：键盘一侧 | 目标：krepi 驱动 | 目标：kosmo 服务器 | 本候选（实际） | 出处 |
| --- | --- | --- | --- | --- | --- |
| 按下 | 按物理身份交出 | 交出规范化事件 | — | 键盘一侧在报告中列出按住的键（kyto 固件分配的用法码，R07）；按下的边沿由主机比较前后报告得出 | `usb-hid-1.11` 附录 C p.62；R05、R07 |
| 释放 | 按物理身份交出 | 交出规范化事件 | — | 键从报告中消失即释放 | 同上 |
| 重复 | — | — | 产生 | 不在键盘一侧：“implemented by the host and not in the keyboard”；kyto 固件不做重复 | `usb-hid-1.11` 附录 C p.62、F.4 p.75 |
| 修饰键 | 交出按住状态 | — | 施加 | 启动报告第 0 字节为 8 位修饰键状态，只报状态 | `usb-hid-1.11` 附录 B.1 p.59–60 |
| 长按 | — | 只识别保留停止键的长按 | 其余长按 | 键盘一侧不判断长按 | `usb-hid-1.11` 附录 C p.62；`casxi-build@d1e1034a:docs/decisions/0033-kosmo-long-term-plan.md:190` |
| 取消（停止） | 按物理身份交出 | 保留停止键的长按直通 root supervisor | 短按取消焦点内的作业 | 在矩阵中时依赖 kyto 固件与 USB 枚举；独立停止线经 RP1 GPIO，不经 RP2040 | R11；`casxi-build@d1e1034a:plans/krepi-id-migration.md:925` |
| Fn 与层 | — | — | 产生 | kyto 固件不解析 Fn 或层；键盘页没有 Fn 用法，厂商页的码属 K16 | `usb-hut` §10 p.89；R05 |

与目标的差别：HID 中的按下与释放是主机比较报告得出的边沿，不是键盘一侧单独送出的事件（`usb-hid-1.11` 附录 C p.62）；写作代价，不排除（R05）。

### 分立 I²C 的输入路径

| 编号 | 参数 | 值 | 出处 | 计算、参考或推理 |
| --- | --- | --- | --- | --- |
| P15 | SoC 一侧 | RP1 的 I²C 控制器，加一根 RP1 GPIO 作 TCA8418 INT 的中断；采用独立停止线时另接一根 RP1 GPIO。不经 USB | `rp1-periph` §3.5 p.48、§3.1.2 p.17；`cm5-ds` §2.6 p.10 | — |
| P16 | 接 CM5 的 USB 口与根口占用；所需引脚数 | 不适用（不经 USB），不占根口。所需引脚（只计数，不分配）：SDA、SCL 两根（可与地址不同的器件共用一条总线）；INT 一根 GPIO；RESET 接一根 GPIO，或不主动控制时经上拉接 VCC（0 或 1 根）；采用独立停止线时另加 1 根 | `tca8418-ds` 引脚表 p.3；§8.5.1 p.21；R11、R12 | 计算：3 或 4 根（加独立停止线时 4 或 5 根）。研究的 GPIO 预算是研究推算（`casxi-build@d1e1034a:docs/research/kyto-target/k-keyboard.md:367`） |
| P17 | I²C：地址、速度、中断线；所用的 CM5 I²C 总线 | **地址**：7 位 0110100，即 0x34；引脚表中没有地址选择脚，地址固定。**速度**：Standard 0–100 kHz、Fast 0–400 kHz、Fast-mode Plus 0–1000 kHz，与 RP1 的 fast mode plus 相合。CFG 的 AI 位开读写自动递增。**中断线**：INT 开漏、低有效，经上拉接 VCC；VOL 为 0.4 V 时 IOL 3 mA；有未读事件时 INT 保持有效，FIFO 读空之前不撤销；CFG 的 `INT_CFG` 置位时，仍有未决事件的中断撤销 50 µs 后再有效（数据手册写便于边沿触发的应用）。**CM5 的 I²C 总线**：只写总线与出处，见[平台一侧](#平台一侧) | `tca8418-ds` 表 8 p.25；引脚表 p.3；§6.5 p.5；§6.6 p.6；p.1；§8.3.5、§8.3.5.1 p.20；§8.6.2.1 p.28；§8.6.2.4 p.30；`rp1-periph` §3.5 p.48；`cm5-ds` §2.6.1、§2.6.2 p.10 | 计算：二进制 0110100 即 0x34 |
| P18 | I/O 电平与 `GPIO_VREF` 三档；所需 GPIO 数 | TCA8418 的 VCC 1.65–3.6 V，VIH ≥0.7 × VCC、VIL ≤0.3 × VCC，VIH 上限 3.6 V；SDA、SCL、INT、RESET 的上拉接 TCA8418 的 VCC。VCC 取哪一档由载板与电源域设计定（W16）。所需 GPIO 数见 P16 | `tca8418-ds` p.1；§6.3 p.4；引脚表 p.3；`cm5-ds` §2.9 p.11、§4.2.1 p.22–23 | 对照（计算）：1.8 V、2.5 V、3.3 V 三档都在 1.65–3.6 V 之内 |
| P19 | 启动协议驱动是否直接适用 | 不适用：本路径不经 USB，HID 启动协议、描述符、复合设备与指点接口都不适用（R09、R10）。与开发用 USB 键盘不是同一驱动路径（P22）。HID 用法码由 krepi 驱动的配置分配：把芯片的键号（1–80、97–114）映射到 HUT 1.6 §10 的用法（R07）；码表属 K16 | R07、R09、R10；`tca8418-ds` 表 1–3 p.15–16 | 研究的判断：路径二、三的产品键盘驱动更可能落在 krepi 目标全集 0.3「产品屏与键盘驱动」（`casxi-build@d1e1034a:docs/research/kyto-target/k-keyboard.md:404`） |
| P20 | 事件产生的位置 | 见下表 | — | — |
| P21 | 与 `krepi/0.1/F01/T04` D1 三类的配合 | ① 不适用。② 到达驱动的是扫描芯片 FIFO 中的事件，每个 1 字节（位 7 为按下或释放，位 6:0 为键号），至多 10 个，加一根开漏低有效的 INT；驱动经 I²C 读 `INT_STAT`、`KEY_LCK_EC` 的 [3:0]（事件数）与 `KEY_EVENT_A`，读完计数后再读一次 `INT_STAT` 确认没有新事件。时序：键事件到 INT 有效 20–60 µs；检出时延两值（P11）。FIFO 事件没有时间字段。溢出：默认模式下新事件丢失，另一模式挤出最早的事件；溢出指示是 `INT_STAT` 的 `OVR_FLOW_INT`，默认模式下是否置位：未知；勘误写溢出中断出现时 “data is already being lost”。停止键：作为矩阵中的一个键，键号由行列固定决定；或作为 GPI，键号 97–114，按下与释放都入 FIFO；所以驱动可按配置中登记的一个键号识别这个物理键，不需要键位表。作 GPI 时，开着去抖的脚在状态变化前读 `GPIO_DAT_STAT` 只得默认值。停止键在扫描芯片内时经 I²C 读，不依赖 USB 枚举与键盘一侧的固件，但依赖 krepi 的 RP1 I²C 与 GPIO 中断驱动与上电后写入的配置。③ 不适用 | `tca8418-ds` §8.3.1.3 p.16；§8.6.2.3 p.29；§8.6.2.4 p.30；§6.8 p.7；§8.3.1.4 p.17；§8.6.4 p.36；表 1–3 p.15–16；§8.6.2.11 p.32；§8.3.1.2 p.16；§8.6.2.8 p.31；`casxi-build@d1e1034a:plans/krepi-0.1.md:248` | 推理：同一批事件只能共用读出前那次中断的时间（由 §8.6.2.4 推出）。“路径二、三的 IRQ 紧跟按键变化”“不能静默丢键”是研究的判断（`casxi-build@d1e1034a:docs/research/kyto-target/k-keyboard.md:365`、`:399`） |
| P22 | krepi 侧所需的驱动与服务 | ① RP1 的 I²C 控制器驱动（DW_apb_i2c v2.02 的配置；时钟取自 `clk_sys`；SCL、SDA 的焊盘开上拉、限摆率与施密特）。② RP1 的 GPIO 中断驱动接 INT：INT 为电平有效，也可按 `INT_CFG` 用作边沿；用电平中断时须启用 IACK。③ TCA8418 的设备驱动：上电后写配置（寄存器复位值为 0）；中断时按数据手册的步骤读 FIFO，再向 `INT_STAT` 的对应位写 1 清中断；处理溢出。④ 键号到 HID 用法码的配置（R07）。⑤ 保留停止键按键号登记在输入设备服务的配置中。⑥ DWC2 主机驱动：不适用 | `rp1-periph` §3.5.1、§3.5.1.3 p.48–49；§3.1.2 p.17；`tca8418-ds` §8.3.1.3 p.16；§8.6.2.1–§8.6.2.4 p.28–30；`casxi-build@d1e1034a:plans/krepi-id-migration.md:925` | — |

**事件表（P20，R05）。** “本候选”一句取 `tca8418-ds`；没有描述的写“数据手册没有描述”，不推断为“不做”。

| 事件 | 键盘一侧 | krepi 驱动 | kosmo 服务器 | 出处 |
| --- | --- | --- | --- | --- |
| 按下 | 目标：按物理身份交出。本候选：扫描芯片把按下作为 FIFO 事件存入（位 7 为 1，位 6:0 为键号，矩阵 1–80 由行列决定，GPI 97–114），拉低 INT；与目标一致 | 读 FIFO，按配置把键号转为用法码，交出按下事件（带 IRQ 时间戳，IF-24） | 键位表与键义 | `tca8418-ds` §8.3.1.3 p.16、§8.6.2.4 p.30、表 1–3；`casxi-build@d1e1034a:docs/architecture/interfaces.md:34` |
| 释放 | 同上，位 7 为 0；与目标一致 | 同上 | 同上 | 同上 |
| 重复 | 目标：不产生。本候选：数据手册没有描述自动重复 | 不产生 | 产生（目标） | `tca8418-ds` §8.3 各节 p.15–20；`casxi-build@d1e1034a:plans/krepi-id-migration.md:924` |
| 修饰键 | 目标：交出按住状态，不施加。本候选：FIFO 只有键号与按下或释放位，修饰键与其他键一样是一个键号 | 只转码 | 施加（目标） | `tca8418-ds` §8.6.2.4 p.30 |
| Fn 与层 | 目标：不解析。本候选：数据手册没有描述功能键或层 | — | 解析（目标） | `tca8418-ds` §8.3 各节 |
| 芯片内的固定组合 | 本候选：键 1、11、21 同时按下置 `INT_STAT` 的 `CAD_INT` 位，“this key combination that triggers a CAD interrupt is not adjustable”；三键仍作为三个按下存入 FIFO；CFG 中没有关闭这一识别的位；勘误：1 + 11、1 + 21、21 + 1 + 11 也会误置，“There is no system workaround”。与目标不同，写作代价：只置状态位，事件流不变 | 不读 `CAD_INT` 时按 FIFO 事件处理 | 组合与键位表（目标） | `tca8418-ds` §8.3.4 p.20；§8.6.2.1 p.28；§8.6.2.2 p.29；§8.6.3 p.35 |
| 锁键 | 本候选：锁定后不产生键事件中断、不记录键事件，按两个解锁键解锁；寄存器复位值为 0，`K_LCK_EN` 默认 0，即默认不上锁 | 不写锁键寄存器即不启用 | — | `tca8418-ds` §8.3.2 p.18；§8.6.2.3 p.29；§8.6.2 p.25 |
| 长按 | 目标：不产生。本候选：数据手册没有描述长按；FIFO 事件没有时间字段 | 只识别保留停止键的长按（目标） | 其余长按（目标） | `tca8418-ds` §8.6.2.4 p.30；`casxi-build@d1e1034a:plans/krepi-id-migration.md:924–925` |
| 取消（停止） | 本候选：作为矩阵中的一个键或一根 GPI 交出按下与释放；或采用独立停止线 | 短按转码交出；保留停止键的长按按登记的键号识别、直通 root supervisor | 短按取消焦点内的作业 | `casxi-build@d1e1034a:plans/krepi-id-migration.md:925` |

### 模组的输入路径

| 编号 | 参数 | 值 | 出处 | 参考（源码）或推理 |
| --- | --- | --- | --- | --- |
| P15 | SoC 一侧 | 路径一：RP1 xHCI 上的 USB HID。路径二乙：RP1 的 I²C；模组没有中断线。独立停止线：无，模组不能让停止键单独接线（P05） | `kd-basic:685–686`；`kd-pcb:117–158`；`rp1-periph` 第 1 章 p.4、§3.5 p.48 | — |
| P16 | 接 CM5 的 USB 口与根口占用；所需引脚数 | 路径一：同分立 USB 的 P16（推荐两个 USB 3.0 口之一的 USB 2.0 线对；加两个对外口要集线器；接 DWC2 为代价）；模组只有 USB Type-C 插座（J1）。路径二乙：不占根口；I²C 2 根，另接 +3.3 V 与地（只计数，不分配） | `kd-sch:28286`；`cm5-ds` §2.4.1 p.8；`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:186`、`:324` | — |
| P17 | I²C | 地址与速度：由 kyto 固件定（固件的编写见不含；路径二乙）；随附的另一套 I²C 固件：未知（说明页只写与 BBQ10、BBQ20 的库兼容，没有链接）。中断线：无（原理图与 PCB 没有中断网络）。引出：背面测试点 TP1（SCL）、TP6（SDA）、TP2（地）、TP3（+3.3 V）；Qwiic 座 J2（JST SH SM04B-SRSS-TB，4 针，未装）。上拉：电阻 R5、R6 各 4.7 kΩ 接 +3.3 V（已装）。控制器一侧：SCL、SDA 接 PB6、PB7（27、28 脚），原理图在 SCL 线上另有标签 UART_TX。所用的 CM5 I²C 总线：只写总线与出处（`cm5-ds` §2.6） | `kd-basic:685–686`；`kd-pcb:117–158`、`:43016`、`:43623`、`:42458`、`:42567`、`:43931`、`:6524–:6747`、`:10744`、`:10754`；`kd-sch:26335`、`:22935` | — |
| P18 | I/O 电平与 `GPIO_VREF` 三档；所需 GPIO 数 | 模组 I/O 3.3 V，I²C 上拉到模组的 +3.3 V；“not 5V-tolerant”。对照：3.3 V 一档一致；1.8 V 与外部 2.5 V 两档不一致（模组的上拉把线拉到 3.3 V）。所需 GPIO：路径一 0 根；路径二乙 2 根，没有中断线 | `kd-pcb:10620`、`:10630`；`kd-basic:697`；`cm5-ds` §2.9 p.11 | — |
| P19 | 启动协议驱动是否直接适用 | **基本键**：可走启动协议，由 kyto 固件声明。**厂商页键与 Fn 层**：启动协议下不可用；没有标准键名的 8 个键用哪一页的码由 kyto 固件定（固件的编写见不含；选码属 K16）。**描述符**：路径一由 kyto 固件定，随附固件的现状见右列。**能否呈现多个接口（含指点接口）**：未知（微控制器数据手册未取得）。**与开发用 USB 键盘**：接 USB 3.0 口时同一驱动路径；接 DWC2 时不同。路径二乙不经 USB，不适用 | `usb-hid-1.11` 附录 B.1 p.59、附录 C p.62–63；`usb-hut` §10 p.89；R07、R09 | 参考（源码）：随附固件的键盘接口为启动子类、键盘协议（`qmk-core` usb_descriptor.c:555–565），处理 Get_Protocol 与 Set_Protocol（usb_main.c:259、:284–286）；随附固件即为复合设备，键盘接口加 console 接口两个 HID 接口（usb_descriptor.h:152–177；`kd-qmk` keyboard.json:16） |
| P20 | 事件产生的位置 | 见下表 | — | — |
| P21 | 与 `krepi/0.1/F01/T04` D1 三类的配合 | ① 不适用。② 路径一：到达驱动的是 RP1 xHCI 上的 HID 报告，启动协议下超过 6 个非修饰键或无法确定组合（鬼键）时报 ErrorRollOver；矩阵没有每键二极管，鬼键的判定由 kyto 固件做。路径二乙：kyto 固件经 I²C 交出的事件，格式、成包与溢出标记由 kyto 固件定（固件的编写见不含），没有中断线，由驱动轮询。停止键：没有独立停止线，停止键在控制器之内，路径一依赖控制器固件与 USB 枚举，路径二乙依赖 kyto 固件与驱动轮询；驱动按配置识别 kyto 固件给该键的用法码（路径一）；路径二乙的上报格式由 kyto 固件定，驱动按配置识别该键的码（由 kyto 固件定），两条路径都不需要键位表。③ 不适用 | `usb-hid-1.11` 附录 C p.62、F.3 p.74；`casxi-build@d1e1034a:docs/architecture/interfaces.md:34`；`casxi-build@d1e1034a:docs/decisions/0033-kosmo-long-term-plan.md:190`；R11 | 研究的判断：只有路径二、三或独立停止线能在 USB 之前读键（`casxi-build@d1e1034a:docs/research/kyto-target/k-keyboard.md:415`）。时间戳：路径一同分立 USB，IRQ 时间戳是主机收到报告的时刻（研究的判断，`:365`）；路径二乙没有中断线、由驱动轮询，时间戳为驱动读出的时刻（推理，由没有中断线推出），研究没有写没有中断线的情形 |
| P22 | krepi 侧所需的驱动与服务 | 见[接口列](#接口列p15p16p22) | R21 | — |

**事件表（P20，R05）。** 目标位置按已定分界，同前两个候选（`casxi-build@d1e1034a:plans/krepi-id-migration.md:924–925`）；随附 QMK 是路径一的现状（参考（源码）），路径二乙的随附 I²C 固件没有链接，写“未知”。kyto 固件按 R05 的目标行为写，随附行为与目标不同的写作代价，不作排除。

| 事件 | 目标：键盘一侧 | 目标：krepi 驱动 | 目标：kosmo 服务器 | 随附 QMK（路径一的现状，参考（源码）） | 随附 I²C 固件（路径二乙的现状） | 出处 |
| --- | --- | --- | --- | --- | --- | --- |
| 按下、释放 | 按物理身份交出（kyto 固件） | 交出规范化事件 | — | 键盘一侧，但按键表换成 HID 用法码后上报，不是物理身份；三个空格触点并为一个空格；与目标不同，写作代价 | 未知 | `kd-qmk` keymap.c:11–28、:30–50；R05 |
| 重复 | — | — | 产生 | 不在键盘一侧（随附配置没有重复功能）；HID 规定重复由主机实现 | 未知 | `kd-qmk` keyboard.json:12–20（features 中没有与重复有关的项）、keymap.c:11–28；`usb-hid-1.11` 附录 C p.62 |
| 修饰键 | 交出按住状态 | — | 施加 | 作启动报告的修饰位上报 | 未知 | `kd-qmk` keymap.c:17–18；`qmk-core` usb_descriptor.c:80–82、:555–565，report.h:140–145 |
| 长按 | — | 只识别保留停止键的长按 | 其余长按 | 键表中没有长按或点按与按住的键码 | 未知 | `kd-qmk` keymap.c:11–28 |
| 取消（停止） | 按物理身份交出 | 保留停止键的长按直通 root supervisor | 短按取消焦点内的作业 | 没有停止键；插线时按住 Esc 进入引导程序 | 未知 | `kd-qmk` readme.md:25；`kd-basic:694`；`casxi-build@d1e1034a:plans/krepi-id-migration.md:925` |
| Fn 与层 | — | — | 产生 | **键盘一侧**：FN 为 MO(1)，层 1 在固件中；与目标不同，写作代价 | 未知 | `kd-qmk` keymap.c:16、:20–27 |

### kyto 固件要做的事

按 ADR-0039 决策 7，只列事项与出处，不写固件代码；固件的外部依赖、路径、验证与写入授权另以 ADR 定（`koine@ddd65546:docs/decisions/0039-kyto-form-families-and-cm5-platform.md:73–76`）。分立 I²C 没有固件，不在本节。

**分立 USB（RP2040）。**

1. **引导与 flash**：flash 第二阶段引导（256 字节，带 CRC32 校验）要与所选 flash 匹配（`rp2040-ds` §2.8.1 p.130、§2.8.1.3 p.131）；flash 的选型属 PCB。
2. **时钟**：`clk_usb` 须为 48 MHz（`rp2040-ds` §4.1.2.1 p.384）；用 USB 时 `clk_sys` 须比 `clk_usb` 至少快 10 %（勘误 RP2040-E16，p.634）。
3. **USB 设备与 HID**：设备、配置、接口、端点与 HID 描述符；用启动协议时声明启动接口并支持 Set_Protocol，复位后回到非启动协议；支持 Set_Idle 与 Get_Report（`usb-hid-1.11` 附录 C p.62–63、F.3 p.74）；报告协议的描述符与厂商页的码属 K16。
4. **扫描与去抖**：矩阵扫描、去抖算法与数值（开关抖动 ≤10 ms，寿命末期 ≤20 ms，`skqg-spec` §6.4、§9.1）；行列与引脚的分配属 PCB。
5. **报告内容**：只报物理身份，不做重复、不解析 Fn 或层、不判断长按（R05）；用法码由 kyto 固件分配（R07），选码属 K16（不含）；超过报告计数或组合无法确定时报 ErrorRollOver（`usb-hid-1.11` 附录 C p.62、F.3 p.74）。
6. **灯**：只按主机的 Set_Report(Output) 点灯（`usb-hid-1.11` 附录 C p.62；R07）。
7. **挂起与唤醒**：控制器支持挂起、恢复与设备发起的远程恢复；没有 VBUS 检测时分不清断开与挂起（`rp2040-ds` §4.1.2.8.4 p.391）；低功耗用 SLEEP 或 DORMANT（§2.11.2、§2.11.3 p.161）；是否接 VBUS 检测由固件 ADR 与 PCB 定。
8. **勘误**：不用 EP_ABORT（E2）；E5 在 B0、B1 上要软件补救，B2 已修；E15 只涉及 VL805 与 Bulk IN（`rp2040-ds` 附录 B p.630–634）。
9. **更新路径**：固件可调用 ROM 的 `_reset_to_usb_boot` 进入 BOOTSEL（`rp2040-ds` 表 168 p.135），或在复位时拉低 QSPI 片选（§2.8.1 p.130），或经 SWD（§2.3.4 p.61）；UF2 要按 4 kB 扇区写满（E14，p.627–628；§2.8.4.2 p.144）。每次写入须负责人授权（ADR-0036 决策 4）。

**模组（STM32F042G6U）。**

| 项 | 两条路径共同 | 路径一另需 | 路径二乙另需 | 依据 |
| --- | --- | --- | --- | --- |
| 扫描 | 6 × 12 矩阵，行脚与列脚见 P09；没有每键二极管，鬼键的判定与上报由固件做；空格键下 3 个触点怎样作一个物理键，由固件或 krepi 配置定 | 启动协议下鬼键与超过 6 个非修饰键报 ErrorRollOver | 缓冲与溢出标记的格式由固件定 | P04、P09、P11；`usb-hid-1.11` 附录 C p.62、F.3 p.74 |
| 上报 | 只报物理身份，不做重复，不解析 Fn 或层；FN 键作一个普通物理键上报 | 用法码由 kyto 固件分配，选码属 K16（不含）；支持启动协议与 Set_Protocol；厂商页键走报告协议 | I²C 从机的地址、寄存器与上报格式由 kyto 固件定；没有中断线，主机轮询 | R05、R07、R09；`usb-hid-1.11` 附录 C p.63；P17 |
| 灯 | 只有背光的 CTRL 一路（PA15，背光未装）；没有指示灯位；固件不按自己的状态点灯 | 经 HID 输出报告由主机控制 | 经 I²C 由主机控制 | P12；R07 |
| 引导与写入 | 写入接口：DFU（参考（源码）的 stm32-dfu）或 SWD 测试点（TP4、TP5，与 COL0、COL1 同网）；1 脚兼作 BOOT0 与矩阵第 3 行，复位时该脚电平对引导的影响：未知（数据手册未取得）；每次写入须负责人授权（ADR-0036 决策 4） | USB 在 19、20 脚，随附固件用重映射 | 不用 USB 时的供电见 P14（与 U2 的关系未知） | P10；`kd-qmk` keebdeck_basic.c:6–9 |
| 工具链 | Rust：`embassy-stm32` 0.6.0 有 `stm32f042g6` 特性（推理，R03） | — | — | `crate-embassy-stm32` |

## D3：交期、样件到位条件与配合项

### 渠道（P23）

CP-2 的数值只作比较输入，不作承诺；D5 之前不重查，ADR 引用查询日期（R25）。查询日期都是 2026-11-14（America/Los_Angeles），表中的取页时间写 UTC（即 2026-11-15）。页面以通用 User-Agent 或 curl 默认 User-Agent 取得（各目录的 access.txt 照记），不带 Cookie 与个人信息，没有登录、建账户、询价或索样，也没有填写到货通知；副本放在项目组工件目录 `kyto/0.1-e00-t01/sources/` 下各自的新目录，各目录有访问记录（时间、方法、HTTP 状态）与 SHA256SUMS。页面没写的写“未知”。分立方案按零件写渠道（R25）。

**开关 SKQGABE010（两个分立方案共用）。** 制造商一侧：产品页写最小订货单位 4,000（日本与出口相同），1 卷 4,000、1 箱 40,000；目录写按最小订货单位下单（`skqg-page` Minimum order unit、Packing Specifications；`skqg-cat` Note 2）。

| 渠道 | 料号 | 单价 | 库存状态 | 最小订购量 | 标称交期 | 取页时间（UTC） | 保存副本与 SHA-256 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| LCSC（`cp2-lcsc-skqg`） | C115351（MPN SKQGABE010） | 0.0638–0.1243 美元；数量阶梯：5 件 0.1243，50 件 0.0991，150 件 0.0865，500 件 0.0770，2,500 件 0.0689，4,000 件 0.0651，8,000 件 0.0643，20,000 件 0.0638（页面数据 productPriceList） | 页面数据 stockNumber 30790 | 页面数据 minBuyNumber 5；整卷 minPacketNumber 4000 | 未知（页面未写） | 2026-11-15 07:43:44 | `cp2-skqgabe010-lcsc-20261114/C115351.html`；`950e0810050a436433e4e16023f68751bf6fe6ea28ad8ea31c116ddaebe7cfca` |
| Alps 产品页的 NET SHOP 链接所指的 NetComponents 经销商库存检索（`cp2-netc-skqg`） | SKQGABE010 | 未知（页面不列价格） | 各经销商上传的库存（上传日期）：美洲 Mouser Electronics 19,363（11/15/2026）、DigiKey 41,026（11/14/2026）、Master Electronics 12,000（11/14/2026）、Chip 1 Exchange 3,900 与 4,000（11/12/2026）；欧洲 RS（GB）1,090（11/15/2026）、Avnet Abacus（DE）96,000（11/14/2026）；亚洲：无结果；日本 CoreStaff 7,484、327、647（11/13/2026） | 未知 | 未知 | 2026-11-15 07:42:40 | `cp2-alps-skqgabe010-20261114/netcomponents-alps-SKQGABE010.html`；`0286f537c9d5de63a81b3856e10056e0b4991f87bfe468adf7d62a9d0bc7fbdc` |

NetComponents 一行是经销商上传到聚合页的数量，没有在各经销商页面上核对（Mouser、DigiKey、Master Electronics、RS 拒绝脚本访问，没有保存，不取值）。LCSC 产品规格栏写 Operating Force 1.6N，与制造商的 1.57 N 不同；渠道页面只用于 CP-2，不作参数出处。

**控制器 RP2040（分立 USB）。** 制造商一侧：数据手册表 638 写 7″ 卷 500 颗 SC0914(7) 建议零售价 400.00 美元，13″ 卷 3,400 颗 SC0914(13) 2,380.00 美元，Minimal Order Quantity 写 “1+ pcs / Bulk”，价格为发布时、不含税；表 638 的 Equivalent price per chip 一列写每颗 0.80 美元与 0.70 美元（`rp2040-ds` 附录 C p.636）。raspberrypi.com 的产品页与 Raspberry Pi Direct 页对脚本返回 403，没有取值。

| 渠道 | 料号 | 单价 | 库存状态 | 最小订购量 | 标称交期 | 取页时间（UTC） | 保存副本与 SHA-256 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Rapid Electronics（`cp2-rapid-rp2040`） | 订货号 75-1197，MPN RP2040 | 0.514 英镑（1 件起）、0.510 英镑（5 件起），不含增值税 | Despatched same day - 138 in stock | 1（页面数据 MinSalesQty 1） | 页面写 Additional quantity lead time 7 days | 2026-11-15 07:43:45 | `cp2-rp2040-rapid-20261114/raspberry-pi-rp2040-single-75-1197.html`；`1ce0bd5054cbe595dd162153aeb2980a8f604431212dd645fda07ec415eee634` |
| The Pi Hut（`cp2-pihut-rp2040`） | SKU SC0908，Pack of 5 | 每包 5 颗 3.80 英镑；是否含增值税：未知（价格旁的含税与不含税标签按访客所在地显示其一） | Only 13 units left（页面数据 inventory_quantity 13） | 1 包 5 颗 | 未知 | 2026-11-15 07:44:53 | `cp2-rp2040-thepihut-20261114/raspberry-pi-rp2040-microcontroller.html`；`9836954bdbcdd375af2e1eb848c6418a1981a99d0a15dc980e12f8497ffede60` |
| Kubii（`cp2-kubii-rp2040`） | Reference SC090801 | 0.60 欧元（含增值税；原价 1.20 欧元，标 −50%） | Available；In stock 2411 Items | 未知（数量选项 1、500、3400） | 未知 | 2026-11-15 07:44:53 | `cp2-rp2040-kubii-20261114/kubii-rp2040.html`；`9b66771555645649fbf5c5ea43984e7eedad07e488a2be8a9ed1cd229fc70d9d` |
| Adafruit（`cp2-adafruit-rp2040`） | Product ID 5041 | 1.00 美元 | 四个选项都写 No longer stocked | 未知 | 未知 | 2026-11-15 07:43:45 | `cp2-rp2040-adafruit-20261114/product-5041.html`；`60be7524429ebc02dbfb8f07d085732067ac78e82b5a229ce2c9f4fedaddc86a` |

单价区间按币种分列，不换算：英镑 0.510–0.514（Rapid，不含增值税）；The Pi Hut 计算 $3.80 / 5 = 0.76$ 英镑每颗；欧元 0.60（Kubii，含增值税）；美元 1.00（Adafruit，不再供货）。DigiKey 返回 403，没有取值。flash 与晶振不在本表（属 PCB）。

**扫描芯片 TCA8418（分立 I²C）。** TI 产品页只用于 P24 的生命周期状态、渠道的指向与 P23 的价格数量基准（`tca8418-page`）。

| 渠道 | 料号 | 单价 | 库存状态 | 最小订购量 | 标称交期 | 取页时间（UTC） | 保存副本与 SHA-256 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| TI 官网网店（`cp2-ti-rtwr`） | TCA8418RTWR | 0.682–1.528 美元：1–99 件 1.528，100–249 件 1.262，250–999 件 0.906，1,000 件起 0.682（页面 Pricing 一节的 Qty/Price 表，:1088 起）；结构化数据的 price 0.682（:136）即 1,000 件起的价格，产品页数据写 baseQuantity 1ku（`tca8418-page:2923`） | 结构化数据 availability 为 InStock；库存数量：未知（页面写 Log in to view inventory）；页面有 Limit 一栏，数值：未知 | 价格阶梯从 1 件起；页面未写最小订购量（另写 Package qty 3,000） | 未知 | 2026-11-15 07:41:57 | `cp2-ti-tca8418-20261114/part-details-TCA8418RTWR.html`；`67d51dbfcf28effcb8deb0697474f4953889e15737aee64e78ef8f8df8e15072` |
| TI 官网网店（`cp2-ti-rtwrg4`） | TCA8418RTWRG4 | 0.784–1.756 美元：1–99 件 1.756，100–249 件 1.45，250–999 件 1.042，1,000 件起 0.784（同上位置） | 结构化数据 availability 为 OutOfStock | 价格阶梯从 1 件起；页面未写最小订购量 | 未知 | 2026-11-15 07:41:57 | `cp2-ti-tca8418-20261114/part-details-TCA8418RTWRG4.html`；`f5020407f2b458ad0e92b0c2a4d8de490acba93f0f3e780c848c8d809d2a722c` |

单价区间：0.682–1.756 美元（两个料号，按数量分档；样件数量所在的 1–99 件一档为 1.528 与 1.756 美元）。Mouser、DigiKey、Master Electronics 拒绝访问（`cp2-distributor-tries-20261114/access.txt`），没有保存，不取值。

**模组 KeebDeck Basic。** R25 的“未找到公开渠道”写法对本件不适用：制造商说明页链接了公开的购买页（`kd-basic:699`），键盘件的 README 也指向同一店铺（`kdk-readme:13`）。

| 渠道 | 件 | 单价 | 库存状态 | 最小订购量 | 标称交期 | 取页时间（UTC） | 保存副本与 SHA-256 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Lectronz，卖家 Solder Party（`cp2-lectronz-kd-basic`） | KeebDeck Basic（模组） | 7.0 欧元（JSON-LD，:115）；同页按美国显示 7.74 美元、“No tax for United States”（:145）；两值并存 | 缺货：“This item is currently out of stock.”（:145；JSON-LD 为 OutOfStock，:115）；补货日期：未知 | 未知（缺货页没有数量框） | 未知（发货说明 “We usually package the orders during the weekend and drop them off on Monday.”，:144，不是交期） | 2026-11-15 07:42:20 | `cp2-lectronz-keebdeck-20261114/keebdeck-basic.html`；`d647cc1d760d44e2133ace4f8f2703e1cad5c38f4a19f24a21c2c05d3df465a1` |
| Lectronz，同上（`cp2-lectronz-kd-kbd`；只作备件参考） | KeebDeck Keyboard（键盘件） | JSON-LD 3.8 欧元（:115）；页面按美国显示基础价 1.71 美元，另按所选的件加价，另列数量折扣：25+ 件 1.69、50+ 件 1.66、100+ 件 1.64、500+ 件 1.62、1000+ 件 1.57 美元（:163）；模组页写 “KeebDeck Keyboard Add 1 for” 4.20 美元（`cp2-lectronz-kd-basic:145`） | 有货：“Stock available: 174”（:163） | 数量框最小为 1（:163） | 未知 | 2026-11-15 07:42:21 | `cp2-lectronz-keebdeck-20261114/keebdeck-keyboard.html`；`4acf87e4a3692154390307e3616232899f0bc326d686439380ee116013411529` |

卖家写 “All orders are shipped from the EU.”（`cp2-lectronz-kd-basic:146`）。到货通知要填电子邮件，本任务不填。

### 停产、限购与运输限制（P24）

只写有出处的项；替代件与生命周期的判断不写（R25，DB08）。

| 零件或候选 | 停产与生产期限 | 限购与运输限制 | 出处 |
| --- | --- | --- | --- |
| RP2040（分立 USB） | 制造商预计至少生产到 2041 年 1 月（“We expect RP2040 to remain in production until at least January 2041.”，数据手册与产品简介两处同句；是预期，不是承诺） | 限购：无出处；运输限制：无出处（The Pi Hut 只卖 5 颗装，见 P23 的最小订购量） | `rp2040-ds` 附录 C p.636；`rp2040-brief` p.3 |
| TCA8418（分立 I²C） | 生命周期状态 ACTIVE；附录列 4 个料号均为 Active。生产期限：无出处。TCA8418RTWRG4 的 OutOfStock 是库存，不是生命周期状态 | TI 网店页有 Limit 一栏（为保护设计评估的样品采购），数值未知；运输限制：无出处 | `tca8418-page`；`tca8418-ds` 附录 PDF p.46；`cp2-ti-rtwr` |
| SKQGABE010（两个分立方案） | 生产期限：无出处。产品页供货状态 Standard（“The product is mass-produced and recommended for new designs”） | 限购：无出处；运输限制：无出处（制造商最小订货单位 4,000 见 P23） | `skqg-page` |
| KeebDeck Basic（模组） | 无出处；查询时缺货写在 P23，不作停产 | 无出处（渠道页只写从欧盟发货） | `cp2-lectronz-kd-basic` |

### 样件到位条件（P25）

三个候选的样件采购都须负责人按 TS-11 授权，写在选型 ADR 中（D5）；要写固件的候选，固件写入另须负责人逐次授权（ADR-0036 决策 4，R25）。建议的数量按 DB20：样件在 Pi 5 与 CM5IO 上分别记录（`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:268`）。开箱核对项按 CP-2：型号、数量、外观、随附资料。

| 候选 | 建议数量与理由 | 到位条件与另需的件 | 开箱核对项 | 出处 |
| --- | --- | --- | --- | --- |
| 分立 USB | RP2040 2 颗起：Pi 5 与 CM5IO 各接 1 块键盘板，分别记录（DB20）；The Pi Hut 只卖 5 颗装，取 1 包即够。开关：每块键盘板的键数由以后的布局定，计算为 2 × 键数，键数未知；LCSC 最小 5 件；另加 5 只作手焊试验，即 LCSC 的最小购买量（规格书写可手焊，§10.1） | 两种零件都没有 PCB 不能上电：键盘板、flash 与 12 MHz 晶振属 kyto 目标全集「屏幕与键盘模块原型」（不含），样件到位只是零件到货；固件的外部依赖、路径、验证与写入授权的 ADR 在 kyto 加固件代码之前（决策 7），样件要作为键盘工作须先写入固件，每次写入须负责人授权（ADR-0036 决策 4） | 型号：RP2040 封装第 3 行印 “RP2-B2” 加 YY/WW；开关的卷盘标签格式：未知。数量。外观：开关的端子与 RP2040 的引脚无损。随附资料：两家制造商的资料都没有列随附物，未知 | `rp2040-ds` §5.1.3 表 612 p.609；`skqg-spec` §10.1 p.6；R25 |
| 分立 I²C | TCA8418 2 颗：Pi 5 与 CM5IO 各接 1 块试验板，分别记录（DB20）。开关同分立 USB；计算（只作量级）：按一颗 TCA8418 的上限 80 键、两块板各一套，至多 160 个 | 要一块装 TCA8418 与开关的试验板才能上电，该板属「屏幕与键盘模块原型」（不含）；没有固件，不涉及固件写入授权 | 型号（器件标记 PZ418；包装标签的料号）；数量；外观（WQFN 引脚与底部散热焊盘无损）；随附资料：未知 | `tca8418-ds` 附录 PDF p.46；R25 |
| 模组 | 2 块 KeebDeck Basic：Pi 5 与 CM5IO 各 1 块，分别记录（DB20）；是否另购键盘件作备件，留给负责人 | 渠道补货之后才能下单（P23 缺货）。首次上电可用出厂 QMK 固件，不写固件，经 USB Type-C 直接接两块开发板；换 kyto 固件时每次写入须负责人授权 | 型号（丝印 “KeebDeck Basic \| by arturo182 \| Jan 2025”）；数量；外观（Boot 按钮位上有指甲油）；随附资料（渠道页 “What you get”：组装好的键盘） | `kd-pcb:45043`；`kd-basic:694`；`cp2-lectronz-kd-basic:140` |

### 结构配合项（P26）

供 kyto 目标全集「键帽与按键机构」与横握形态提案 `kyto/0.1/M00/T01` 取作输入（R26）。只写标称值与出处，不写实测值；分立方案的键距与整体外形写“不适用”（R04）。开关的尺寸取目录的 Drawing No.1（单位 mm），规格书 §2.2 所指的 Product Drawing 是会员资料，不取；目录只是概要规格（`skqg-cat` Note 1）。

| 项 | 两个分立方案（开关 SKQGABE010） | 模组 KeebDeck Basic |
| --- | --- | --- |
| 开关的安装方式 | 表面贴装，4 个端子焊在板上；开关底面与板面之间不得有间隙；开关下方与附近不得有通孔；板不得翘曲；焊盘与推荐尺寸不同须先与制造商商议（`skqg-cat` 标题；`skqg-spec` §10.3 p.6、C3、C5、C6 p.10、E1-6、E1-10 p.12）。焊接：回流最高 260 °C（3 s 以内），至多 2 次；手焊 350 °C 以下、3 s 以内、烙铁 60 W 以下；锡膏厚 0.15 mm；焊后不得用溶剂清洗（`skqg-spec` §10.1–§10.3 p.6；`skqg-page` Soldering Conditions） | 粘贴式金属弹片片贴在 PCB 的专用封装上，硅胶按键垫置于其上，由前盖（另一块 PCB 或打印、铣削的盖）压住（`kd-kbd:683`） |
| 开孔 | 板上不开孔（表面贴装，开关下方不得有通孔，`skqg-spec` §10.3 p.6）。焊盘（Land Dimensions，自安装面看）：总宽 8，总高 4.8，左右焊盘内缘间距 4.4，中部禁止铜走线区高 2.6，左右两块之间留 2（`skqg-cat` Drawing No.1）。外壳或键帽一侧的开孔属键帽与按键机构 | 前盖开孔 5.6 × 7.0 mm（常规键）；用 PCB 作前盖时开孔四周至少留 0.2 mm（`kd-front`；`kd-kbd:689`） |
| 键距 | 不适用（键盘矩阵与 PCB 不在本任务，见不含） | 常规键水平 6.6 mm、竖直 7.9 mm；顶行键水平 9.675 mm（`kd-kbd:689`；`kdk-dim` 第 3 页） |
| 键程 | 0.25 +0.2/−0.1 mm（`skqg-spec` §7.2 p.3）；目录与产品页 0.25 mm | 未知 |
| 键帽的安装接口 | 按杆顶为 ø2 mm 的圆形；高 1.5 +0.2/−0.1 mm（安装面至按杆顶）；侧视图另标 1.2 mm 与 0.8 mm；只按按杆中心，偏心按压使手感变差，铰链结构可能斜压而不导通；按杆不得受侧向力，不宜长时间保持按下；按杆拉力 2.94 N，止挡强度 29.4 N 加 3 s 无损；按杆的固定或卡扣结构：资料未写，未知（`skqg-cat` Drawing No.1 Dimensions；`skqg-page` Dimensions；`skqg-spec` §7.4、§7.5 p.3，C7–C11 p.10） | 一体的硅胶按键垫：总高 4.00 mm，键露出 2.50 mm，底板 0.70 mm，底面凸点 0.80 mm；按键垫 85.80 × 48.60 mm，顶行中央缺口 8.60 × 8.85 mm，两个 Ø2.00 孔相距 19.80 mm；常规键 5.2 × 6.6 mm，顶行键 8.275 × 6.6 mm（`kdk-dim` 第 1–3 页；`kd-kbd:689`） |
| 开关与板的固定方式 | 只靠 4 个端子的焊点（①与②、③与④在内部相连）；图上没有定位柱或卡扣（`skqg-cat` Drawing No.1 Circuit Diagram；`skqg-spec` §4 p.1） | 弹片片 86.75 × 52.3 mm，四角 R1.5，粘贴在 PCB 上；对角两个 Ø1.3 定位孔（制造商建议 PCB 上开同样的孔），中部两个 Ø1.2 孔相距 19.8 mm，可作前盖加固（`kdk-dim` 第 4 页；`kd-kbd:683`、`:691`） |
| 外形与厚度 | 开关本体 5.2 × 5.2 mm，端子外端跨度 6.4 mm，上下端子中心距 3.7 ± 0.2 mm，端子宽 0.5 mm；高见上（`skqg-cat` Drawing No.1；`skqg-page` 5.2 x 5.2×1.5）。整体外形与厚度：不适用（键盘矩阵与 PCB 不在本任务，见不含） | 87.4 × 67.6 mm，圆角 R5.6；主板与前面板都是 87.4 × 67.6 mm、板厚 1.6 mm（设计文件字段）；整体厚度：未知（制造商没给）（`kd-basic-dim`；`kd-drawing`；`kd-front`；`kd-pcb:6`；`kd-face:6`） |
| 安装方式与所需空间 | 不适用（键盘矩阵与 PCB 不在本任务，见不含） | 制造商没有写装入外壳的方式；两块板夹住键盘件，后板上焊螺纹 SMD 螺柱，前板用十字螺钉固定；制造商提供可打印的外框，并提醒不要拧过紧，螺柱可能从后板脱落（`kd-basic:693`、`:695`）。四角孔标 2.0 mm（`kd-basic-dim`） |

计算与按图读（不进上表的标称）：开关侧视图中 1.2 mm 至壳体顶面、0.8 mm 至金属框顶面是按图读；按杆高出壳体顶面 $1.5 - 1.2 = 0.3$ mm（以按图读的 1.2 mm 为输入）；每块焊盘宽 $(8 - 4.4) / 2 = 1.8$ mm、高 $(4.8 - 2.6) / 2 = 1.1$ mm（按图读的边为输入）。模组孔心距板边 4.45 mm，左右孔距 78.50 mm、上下孔距 58.70 mm（计算：`kd-pcb` 的 H1–H4 坐标与板框范围 x 110.000–197.400、y 62.550–130.150，`kd-pcb:12746`、`:7006`、`:4379`、`:1438`）。开关产品页另有 3D CAD 的下载链接，未下载，是否要账户：未知。

### 接口连接器（P27）

两个分立方案：不适用（键盘矩阵与 PCB 不在本任务，见不含）。模组：

| 连接器 | 型号或类型与针数 | 信号组 | 位置 | 出处 |
| --- | --- | --- | --- | --- |
| J1 | USB Type-C 插座（USB 2.0，16 针） | VBUS（+5 V）、地、CC1 与 CC2（各经 5.1 kΩ 接地）、D+ 与 D−（两排并接）；SBU 未接 | 上边中部的缺口处 | `kd-sch:28286`；`kd-pcb:6026`、`:6140–:6317`；`kd-drawing` |
| J2（未装） | JST SH SM04B-SRSS-TB，4 针 1.0 mm（Qwiic） | 地、+3.3 V、SDA、SCL | 背面 | `kd-sch:26335`；`kd-pcb:43931`、`:44196–:44226` |
| 测试点 | 6 个 Ø1.5 mm 焊盘 | TP1 SCL、TP6 SDA、TP2 地、TP3 +3.3 V、TP4 COL0（SWDIO）、TP5 COL1（SWCLK）；没有中断、矩阵行或背光的引出 | 背面 | `kd-pcb:42251–:43623` |
| 线缆或 FPC 的弯折要求 | 未知（制造商没写） | — | — | — |

核心的键盘连接器在 K16 定（0.3 门冻结），不在本任务（R26）。

### krepi 配合项（P28）

引用 P15–P22，不另写（R26）：

| 项 | 分立 USB | 分立 I²C | 模组 |
| --- | --- | --- | --- |
| 接口（P15） | RP1 xHCI 上的 USB HID（全速） | RP1 的 I²C 加一根 RP1 GPIO 中断 | 路径一同分立 USB；路径二乙为 RP1 的 I²C、轮询 |
| 端口与总线（P16–P18） | 推荐 USB 3.0 口的 USB 2.0 线对；加对外口要集线器；接 DWC2 为代价 | 不占根口；地址 0x34（固定），至 1 MHz；引脚 3–4 根 | 路径一同分立 USB；路径二乙 2 根，3.3 V 电平 |
| 驱动（P19、P22） | xHCI 与启动协议键盘（krepi 0.2）；产品键盘驱动（报告协议） | RP1 I²C 与 GPIO 中断、TCA8418 设备驱动、键号到用法码的配置 | 同分立 USB；路径二乙为 RP1 I²C 与 kyto 固件的协议 |
| 固件（P10） | kyto 自写（决策 7） | 无 | kyto 自写，替换随附 QMK（决策 7） |
| 与开发用 USB 键盘（P19） | 接 USB 3.0 口时同一驱动路径（基本键） | 不同 | 路径一同分立 USB；路径二乙不同 |

## 已装背光的模组的代价（ADR-0046，P32）

列入的三个候选背光都未装，P29–P31 都写“不适用（背光未装）”；ADR-0046 决策 3 第 4 项（A27 让 0.3 实例化之前按实测功耗决定装不装，取背光已装的模组后只能关断、不能不装）不涉及本提案列入的候选，也不涉及[推荐默认](#推荐默认)。背光已装的 BBQ20KBD 与 uConsole 键盘都没有资料写明能关断，按 ADR-0046 决策 2 不列（[模组的取舍](#模组的取舍)），ADR-0046 决策 3 的四项（背光已装、关断的方式与出处、关断后的静态功耗、只能关断不能不装）不在本提案写出。

## 许可（风险说明）

不入比较表（R04）。模组：硬件设计为 CERN Open Hardware Licence v1.2（`kd-hw-lic:1`；`kdk-lic`），文档为 CC BY-SA（`kd-basic-lic:686–687`）；随附 QMK 固件为 GPL-2.0-or-later（`kd-qmk` keymap.c:2），kyto 固件按 MIT 自写（决策 7），只读其行为作参考，不抄（R03）。RP2040 数据手册为 CC BY-ND（`rp2040-ds` p.1 colophon）。

## 推荐默认

起草建议，供 D5 取舍（CP-4）：**分立 USB（Alps Alpine SKQGABE010 加 Raspberry Pi RP2040），D5 的选型 ADR 引入 RP2040。**

- **理由**：
  1. 接 RP1 的 USB 3.0 口时，基本键走 krepi 0.2 已列的 xHCI 与 HID 启动协议键盘驱动，与开发用 USB 键盘同一驱动路径（P19；`casxi-build@d1e1034a:plans/krepi-target-scope.md:290`）；分立 I²C 要 RP1 的 I²C 与 GPIO 中断驱动，研究判断其产品键盘驱动更可能落在 krepi 0.3（`casxi-build@d1e1034a:docs/research/kyto-target/k-keyboard.md:404`，研究的判断）。
  2. 键数不受扫描芯片的 80 键上限约束：30 个 GPIO 全作矩阵线时，计算最多 225 个交点（P09）；研究推算的横握加数学键区 87–94 键（研究推算，`casxi-build@d1e1034a:docs/research/kyto-target/k-keyboard.md:345`）在此之内（计算）；分立 I²C 超过 80 键要第二颗，地址固定，要另一条 I²C 总线（P09、P17，推理）。
  3. DB65 的指点设备预留“由同一键盘控制器报告最省根口”（`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:309`，推荐默认）只在有控制器的路径上成立；RP2040 的 USB 设备能同时呈现多个接口：ROM 引导程序冷启动时同时呈现大容量存储与 PICOBOOT 两个接口（`rp2040-ds` 表 168 p.135、§2.8.5 p.144；P19）；指点接口的预留属 K12（不含）。
  4. 开关有带判定条件的寿命（P08，与分立 I²C 相同）；RP2040 的制造商预计至少生产到 2041 年 1 月（“We expect … until at least January 2041”），是三个候选的零件中唯一有出处的生产期限预期（P24）。
  5. 研究的判断：研究倾向两族同走控制器路径，由选型决定（`research-v3` :1173，DB85；按 R12 只作理由，不作约束）。
- **代价**：
  - 固件：由 kyto 按决策 7 自写；固件的外部依赖、路径、验证与写入授权的 ADR 在 kyto 加固件代码之前（决策 7）；样件要作为键盘工作须先写入固件，每次写入须负责人授权（ADR-0036 决策 4；P10、P25）。
  - USB 根口：加横握两个对外口要集线器（C19），krepi 0.2 是否含集线器驱动：未知；接 DWC2 则与 DB84 不合（P16）。
  - 停止键：在矩阵中时依赖 kyto 固件与 USB 枚举；要在 USB 之前可用须走独立停止线（DB23，接法由 D5 与 krepi 定）（P21）。基本层上的独立停止键由以后的布局设计按 ADR-0041 决策 39 落实（R06）。
  - 启动协议下厂商页键与 Fn 层不可用，要报告协议与 krepi 的产品键盘驱动（P19）；HID 的按下与释放是主机比较报告得出的边沿（P20）。
  - 样件只是零件，上电要等「屏幕与键盘模块原型」的 PCB、flash 与晶振（P25）；没有能直接接两块开发板的现成样件。
  - 待机：RP2040 DORMANT 时 DVDD 0.18 mA 典型，TCA8418 为 3 µA 或 10 µA（P14）；条件不同，只作量级比较。
- **条件**：
  - `krepi/0.1/F01/T04` 的 ADR 的输入路径假设不含 RP1 xHCI 上的 USB HID 时，推荐默认改为分立 I²C。
  - 负责人不愿在嵌入式固件的逐项 ADR 之前定下键盘控制器（ADR-0039 决策 7；K04 首版在 0.2，`koine@ddd65546:plans/kyto-target-scope.md:712`），或 C19 不给键盘留根口、不加集线器时，推荐默认改为分立 I²C（不需要固件，不占根口，P10、P16）。
  - 横握形态 ADR 取卡片尺寸、没有数学键区的键盘，且负责人要在原型 PCB 之前有能直接接 Pi 5 与 CM5IO 的样件（DB20）时，推荐默认改为模组（补货之后，P23）。
- **受影响的判据**：D5（选定的候选、样件清单与引入的微控制器）；D2 的 P16（推荐接 USB 3.0 口的 USB 2.0 线对）与 P22；D3 的 P25（样件数量）与 P26（「键帽与按键机构」与 `kyto/0.1/M00/T01` 的输入）；D6 中 Keyboard 一行的横握部分。推荐默认不与[前提](#前提)相违：决策 7 的情形见前提一节，背光走线与驱动位不适用（R04、R16），现成件不开模（R23）。

## 不在本提案中

- 任务行的“不含”：翻盖的键盘（`kyto/0.1/E00/T04`）；键帽与按键机构的设计（kyto 目标全集「键帽与按键机构」）；键盘矩阵与扫描电路及 PCB（「屏幕与键盘模块原型」）；键盘控制器固件的编写（外部依赖、路径与验证另以 ADR 定，ADR-0039）；键盘驱动（krepi 目标全集 0.2「设备权限、输入与显示」，后移时 0.3「产品屏与键盘驱动」）；样件的采购与首次上电（「样件验收」）。
- 开工记录的“不含”：K16（物理码表与选码）、K11（矩阵注入）、K12（指点设备预留）、K01、K06、K14（覆盖表与两层印字）、C02（引脚分配）、C19（根口分配）；电源键与“关闭触摸”键的路径与码；报告协议与设备描述（krepi IF-24）；停止键独立线的合并与去重（krepi）；拇指可达（`kyto/0.1/M00/T01`）。
- 读法排除的内容：D1 未列的参数，如手感、噪声与工作温度（R04）；厂商页号、码段、各键的码与机器可读码表（R07）；注入板、通道表与测试接口针序（R08）；翻盖的可行性（R12）；替代件与生命周期的判断（R25）；轮询间隔的取值范围（R24）。
- 判据 D4–D6：级 1 的审查报告放项目组工件目录 `kyto/0.1-e00-t01/reviews/`（R27）；负责人选型 ADR 与随它改的 krepi 目标全集两处（R30）；kyto 文档的改写（R31）。
- 候选的初筛与研究底稿：项目组工件目录 `kyto/0.1-e00-t01/` 中的范围分析、市场初筛与研究底稿是工作底稿，本提案不引用，参数都回到制造商资料（R02）。

## 补充：穹顶片键盘

- **性质**：`kyto/0.1/E00/T01` 批 2 的补充（[横握重做的计划变更记录](../../progress/history/kyto/2026-11-23-landscape-redo-plan-change.md)会话推出 2，`koine@cc07ab38:progress/history/kyto/2026-11-23-landscape-redo-plan-change.md:70–73`；负责人第 107 批选“另开键盘补充，查穹顶片键盘”，第 159 批开批 2，第 160–162 批定下初稿之后的改动）。按任务行 D1 的补充一句另列穹顶片键盘（按键垫或面膜加金属穹顶片的拇指 QWERTY），D2、D3 对它们同样写；交负责人作选型 ADR（D5）的比较输入，选型 ADR 在原提案与本节的全部候选中选定。本节不改原提案的候选、[推荐默认](#推荐默认)与其他已合入的各节（会话推出 2 的“补充的形式”，同 `:68`）。本节只比较，不采购，不发询价或索样请求（CP-4）；不写固件代码（不含）；[补充内的比较](#补充内的比较)中的起草建议不是决定。
- **判据与读法**：任务行 `koine@cc07ab38:plans/kyto-0.1.md:109` 中 D1 的补充一句（≤3 个穹顶片键盘，另写键盘组件的总厚），共用判据 CP-1–CP-4（`koine@cc07ab38:plans/kyto-0.1.md:38–41`），开工记录冻结的读法 R01–R34 与参数 P01–P32。会话推出 2 的改读（`koine@cc07ab38:progress/history/kyto/2026-11-23-landscape-redo-plan-change.md:72`）：R01 读作本节另列 ≤3 个穹顶片键盘，现成的键盘组件与自配的做法都可，键盘组件的总厚写在 P26；R23 照原样适用，每个候选写按键垫与穹顶片是现成件还是须开模，须开模的写明依赖、不作推荐默认；扫描路径按 [ADR-0049](../decisions/0049-krepi-display-input-connections.md) 决策 5 的输入路径一句筛选（RP1 xHCI 上的 USB HID，根口直连或经一级集线器；RP1 的 I²C 加一根 RP1 GPIO 中断，或没有中断线时的 I²C 轮询；不含经 RP1 GPIO 的矩阵扫描与 DWC2，`koine@cc07ab38:docs/decisions/0049-krepi-display-input-connections.md:61`），不接 DWC2（[ADR-0050](../decisions/0050-kyto-dwc2-device-port.md) 决策 1，`koine@cc07ab38:docs/decisions/0050-kyto-dwc2-device-port.md:44–47`）；R20 读作按已合入的 ADR-0049 核对，不再用后备；R27 的级 1、R33 的告知同样适用。候选的计数按“每项”单独计，候选不足或没有时照写，不是停止条件（`koine@cc07ab38:progress/history/kyto/2026-11-23-landscape-redo-plan-change.md:71`）。面膜的印刷与模切不算 ADR-0041 决策 26 的“开模”（负责人第 160 批的读法）；定制（非标准尺寸）的穹顶阵列片与面膜同读，也不算开模（第 162 批）。krino 的键盘意见（ADR-0087 决策 30，`koine@cb63d7c9:docs/decisions/0087-krino-project.md:153`）按第 161 批作 D1“键数与布局”一项的细化，不加判据，见[补充的 krino 各键核对](#补充的-krino-各键核对)。
- **基线与日期**：初稿的 koine 引文钉 `koine@cc07ab38`（main）；本次续作新加的 koine 引文钉 `koine@cb63d7c9`（main；本分支已合入该提交，两者之间本节所引的 kyto 文件、ADR-0041、ADR-0049、ADR-0050 与 `docs/research/kyto-target/k-keyboard.md` 没有改动）。初稿的查询日期 2026-12-08（America/Los_Angeles），取页时间写 UTC（2026-12-08T19:10Z–19:15Z），副本在项目组工件目录 `kyto/0.1-e00-t01/sources/` 下的四个 `*-20261208` 目录。续作所用的 Snaptron 页面由负责人在自己的浏览器中存成 PDF（2026-12-10 00:55–00:56，America/Los_Angeles，即 2026-12-10T08:55Z–08:56Z），放在 `sources/dome-owner-20261208/`；Nicomatic 的资料 2026-12-10 取得（取页时间 2026-12-10T09:05Z），放在 `sources/nicomatic-20261210/`。各目录有 `ACCESS.tsv` 与 `SHA256SUMS`。原提案的副本沿用，id 同原提案的[出处](#出处)；其中 Solder Party 的 KeebDeck Keyboard 说明页、下载页与尺寸页 2026-12-08 重取，与 2026-11-14 的副本逐字节相同（SHA-256 同），键盘件的设计仓库最新提交仍是 `f1c074c`（`kdk-commits`）。原提案的 CP-2 数值（RP2040、TCA8418）按 R25 在 D5 之前不重查；KeebDeck Keyboard 的渠道页 2026-12-08 重取，写在[补充的渠道](#补充的渠道p23)。
- **写法**：同本提案开头的“写法”一条。另：“按图读（3D 模型）”指从制造商仓库中的 3D 模型（STEP）与封装文件的坐标、偏移读出的值，模型不是尺寸图，不进标称列；“计算”写输入。负责人所存的网页 PDF 写页脚所印的“第 n/m 页”，或页内表格的行（料号）。原提案已有、本节不变的格写“同原提案的 Pxx”并给出所在节，不重抄出处。
- **用途**：D5 的比较输入；横握形态任务重开后，键盘取本节的候选（`koine@cc07ab38:progress/history/kyto/2026-11-23-landscape-redo-plan-change.md:76`），[补充的结构配合项与总厚](#补充的结构配合项与总厚p26)写成它可直接取用的表（R26）。[补充 D2](#补充-d2输入路径)的接口列供 krepi 读取，krepi 的输入路径假设以 ADR-0049 决策 5 为准，本节不替 krepi 定；本节合入后由会话告知 krepi 会话（R33）。
- **负责人的决定与落点**（原文与题面在项目组工件目录 `kyto/0.1-line/decisions.md`，见[补充的出处](#补充的出处)的 `dec-25-162`；已定的不重议）：

| 批次 | 所选或所答（照原文） | 本节的落点 |
| --- | --- | --- |
| 第 25 批（`:196`） | 候选：“2 个分立方案加至多 1 个模组 (Recommended)”，读法举 RP2040 与 TCA8418 | 原提案的组成。本节的自配做法沿用这两个扫描件，不另选型号，使自配候选与原提案的分立方案只差按键件；改用别的扫描件属选型 ADR |
| 第 104 批（`:1118–1120`） | 形态 “uConsole 式平板机身”；厚度 “软包电池的路径 20 mm……” | 键盘组件的总厚作比较的一维（P26，[补充内的比较](#补充内的比较)） |
| 第 107 批（`:1161`、`:1167`） | 键盘：“另开键盘补充，查穹顶片键盘”（推荐项是“沿用分立贴片开关”）；选项说明 “不开模的约束要另查” | 本节；R23 的核对写在每个候选的 P08 与[补充所查的范围与不取的件](#补充所查的范围与不取的件) |
| 第 108 批（`:1176`） | 键区：“基本形态不带，作变体 (Recommended)” | 数学与导航键区不作筛选项；三个候选的基本形态都没有键区，变体写在 P07 |
| 第 159 批（`:1748–1749`） | “E00/T01 批 2 (Recommended)”；“约 7 个：研究起草 1+评审 5+记录 1（都中） (Recommended)” | 本节初稿由 1 个研究兼起草的代理写成；第 160 批之后的续作仍算这 1 个写作 |
| 第 160 批（`:1757–1760`） | 穹顶+面膜：“加作候选，替换重复的丙 (Recommended)”；穹顶资料：“我存 Snaptron 与 C&K 的规格页 (Recommended)”；穹顶参数：“写“未知”，留到样件实测 (Recommended)”；键距：“留作候选，交形态任务的纸模判断 (Recommended)” | 补充丙改为“现成金属穹顶加定制面膜”（[补充 D1：补充丙](#补充-d1补充丙snaptron-f08400-加定制面膜加-rp2040)），面膜的印刷与模切不算开模；原补充丙（KeebDeck Basic）不再作候选，它的总厚与 ADR-0049 核对写作[补充内的比较](#补充内的比较)对原提案模组的注；初稿在 R23 上多加的一句删去；穹顶取负责人所存的 Snaptron 页面，另从 Nicomatic 官网取规格书（[所查的范围](#补充所查的范围与不取的件)）；KeebDeck 穹顶的力、行程与寿命写“未知”，留到样件实测（K02、K10）；KeebDeck 类候选保留，写键距与代价，合不合拇指交 `kyto/0.1/M00/T01` |
| 第 161 批（`:1768`） | krino 键盘：“批 2 照它核对 (Recommended)” | [补充的 krino 各键核对](#补充的-krino-各键核对)：三个候选逐键写是否一键可按，方向键与选区一并写，键帽不印 Unicode 不作要求；批 1 原有 3 个候选不改，留给 D5 的选型 ADR 一并核对 |
| 第 162 批（`:1777`） | 定制阵列片：“同面膜读，不算开模 (Recommended)” | 定制（非标准尺寸）的穹顶阵列片与面膜同读，不算开模，写明依赖（补充丙的 P08、P26 与[改选的条件](#补充内的比较)） |

### 补充所查的范围与不取的件

筛选规则：改读后的 R01（穹顶片的拇指 QWERTY，按键垫或面膜加金属穹顶片）；R03（参数取自制造商公开的资料，不需账户、保密协议、询价或索样；渠道页面只用于 CP-2，论坛、社区目录与第三方评测不作出处）；R16（固件按决策 7 能由 kyto 改写；背光已装的按 ADR-0046 决策 2）；R23（须开模的写明依赖，不作推荐默认）；CP-1（≤3 个候选）与负责人第 160 批定下的三个候选；ADR-0049 决策 5 的输入路径一句与 ADR-0050 决策 1。所查的范围只是下表所列，不是穹顶片键盘的全部市场。

| 范围 | 所见 | 结果 | 出处 |
| --- | --- | --- | --- |
| Solder Party 的 KeebDeck 系列（说明页、设计仓库与自营店铺） | KeebDeck Keyboard（6 行 × 13 列封装，69 键，硅胶按键垫加粘贴式金属穹顶片，单独出售）；KeebDeck Basic（用它的 USB 模组，即原提案的模组候选）；仓库另有 4×11、4×12、5×11 三种尺寸的模型与封装，README 写只有 6x13 一种是定稿 | KeebDeck Keyboard 作补充甲、乙的按键件；KeebDeck Basic 是原提案的模组，本节不再列作候选（第 160 批），它的总厚与 ADR-0049 核对见[补充内的比较](#补充内的比较)的注；其余尺寸不取（下表） | `kd-kbd:681–683`；`kdk-readme:5`、`:17`；`kdk-tree`；`lectronz-store` |
| Solder Party 的 BlackBerry 键盘系列 | BBQ20KBD（BB Q20 键盘，RP2040，背光已装）；Keyboard PMOD（BB Q10 键盘，ATSAMD20，经 I²C 控制背光）；Keyboard FeatherWing Rev 2（键盘与 2.6″ 屏等合在一块 Feather 扩展板上） | 都不取（下表） | `sp-bbq20:687–688`；`sp-pmod:685`；`sp-fw2:687–698`；`lectronz-store` |
| 其他带键盘控制器的小键盘 | LILYGO T-Keyboard；ClockworkPi PicoCalc 键盘；M5Stack Unit CardKB v1.1（CardKB2 的说明页在所试的地址返回 404）；ClockworkPi uConsole 键盘（原提案已按 R16 不列） | 都不取（下表） | `lilygo-tkb`；`cwpi-picocalc`；`m5-cardkb`；原提案[模组的取舍](#模组的取舍) |
| 金属穹顶的制造商：Snaptron（负责人所存的页面） | F 系列四腿穹顶的系列页（料号表含直径、高度、力与寿命）、F06300、F08400、F12200 三个零件页、穹顶阵列的规格页（典型规格与 Peel-N-Place 公差）、标准穹顶阵列页（按穹顶直径列的标准 Peel-N-Place 片） | 作补充丙的穹顶：默认 F08400，F06300、F12200 与系列页上的其他各档作同候选内的替代（[补充 D1：补充丙](#补充-d1补充丙snaptron-f08400-加定制面膜加-rp2040)） | `snap-f`；`snap-f06300`；`snap-f08400`；`snap-f12200`；`snap-specs`；`snap-pnp` |
| 金属穹顶的制造商：Nicomatic（制造商官网公开、无须注册的规格书） | Switch’Air 四腿穹顶：直径 6、8.4、10、12.2 mm，力 170–420 g（按直径分档）；数据表写各档的高度与“TOTAL TRAVEL”（如 8.4 mm、400 g 一档不带凹点 0.45 mm）、寿命 “Up to 5 Million cycles”（附 “Depending on condition of use and application type”）；8.4 mm 一档的图纸 N8.4-4L(-D)-XXX-YY 日期 13/04/22，力 220/280/340/400 g ±30 g，高 0.45、0.50、0.55 mm ±0.10 | 同类的另一制造商，不另占候选名额；补充丙的默认穹顶取 Snaptron、不取 Nicomatic，理由：规格书写包装只有散装、管装或卷带（“Packaged in bulk, tube or reel”），定制要另询（“Easy custom on request”），没有标准的粘贴阵列片，而 Snaptron 有公开尺寸与公差的标准 Peel-N-Place 片，P26 与键距的推理都依它；Nicomatic 另写有公开的总行程、列在按 ASTM F2592-16 的资格试验之下的寿命与 “Lead time: 24 - 48H”，作补充丙的[改选的条件](#补充内的比较)之一；补充丙的参数只取 Snaptron 的页面，Nicomatic 的值不移用到 Snaptron 的穹顶上 | `nico-family`；`nico-sa-ds` 第 2–3 页；`nico-n84` |
| 金属穹顶的制造商：C&K | 金属穹顶页（https://www.ckswitches.com/products/metal-domes/）2026-12-08 对本机返回 403（初稿的 `dome-scan`）；`dome-owner-20261208` 中没有 C&K 的页面 | 没有可比较的制造商资料（R03） | `dome-scan` 的 `ACCESS.tsv`；`dome-owner-20261208` 的 `ACCESS.tsv` |
| 接 RP1 GPIO 直接扫描的做法（路径三） | 自配做法可以把行列直接接 CM5 的 GPIO | 不取：ADR-0049 决策 5 不含经 RP1 GPIO 的矩阵扫描 | `koine@cc07ab38:docs/decisions/0049-krepi-display-input-connections.md:61` |

| 不取的件或做法 | 规则与理由 | 出处 |
| --- | --- | --- |
| KeebDeck Keyboard 的 4×11、4×12、5×11 尺寸 | README 写这几种的模型与封装 “should be considered work in progress”；制造商店铺的键盘件只有 KeebDeck Keyboard 一页，选项中没有别的尺寸；说明页写更多尺寸 “to be available in the future”。没有可购的件，CP-2 写不出 | `kdk-readme:17`；`lectronz-store`；`kd-kbd:698` |
| Hackaday Superconference 2025 徽章、WHY2025 徽章、Tanmatsu 中的 KeebDeck 变体 | 制造商的展示页只写这些项目用了按键垫的变体或定制标志，不是单独出售的件；改布局或印字要按 `kd-kbd:697` 的 500 件以上定制（要联系制造商，本任务不做） | `kd-showcase:707–715`；`kd-kbd:697` |
| Solder Party KeebDeck Basic | 原提案的模组，与原提案计作同一件；负责人第 160 批定下本节不再列它；总厚与 ADR-0049 核对写在[补充内的比较](#补充内的比较)的注 | 第 160 批（`dec-25-162` 的 `:1757`） |
| Solder Party BBQ20KBD | 原提案按 R16 不列（背光已装，没有资料写明主机能关断，ADR-0046 决策 2），本节不变；另：键盘件是 BB Q20 键盘，没有制造商的机构资料 | 原提案[模组的取舍](#模组的取舍)；`sp-bbq20:688` |
| Solder Party Keyboard PMOD | 背光已装（说明页写可经 I²C “control the keyboard backlight”），没有资料写明关断，按 ADR-0046 决策 2 不列；制造商店铺没有在售；键盘件是 BB Q10 键盘，没有制造商的机构资料（R03） | `sp-pmod:685`；`lectronz-store` |
| Solder Party Keyboard FeatherWing Rev 2 | 不是单独的键盘组件：键盘与 2.6″ 屏、触摸与 microSD 合在一块 Feather 扩展板上，说明页写板上没有可编程的 MCU，要另接 Feather 主板；扫描件与它到主机的路径说明页没有写，不能按 ADR-0049 决策 5 核对；制造商店铺没有在售 | `sp-fw2:687–698`；`lectronz-store` |
| LILYGO T-Keyboard | 售罄（页面的版本一栏标 Unavailable）；自带 ESP32-C3、0.99″ 屏与 Wi-Fi、蓝牙，按键机构说明页没有写，不能确认是穹顶片；与主机的接口说明页没有写 | `lilygo-tkb:7559`、`:7591`、`:7852–7875` |
| ClockworkPi PicoCalc 键盘 | 背光已装，说明页只写 “adjustable backlight” 由 STM32 管理，没有写主机能关断（ADR-0046 决策 2）；按键机构说明页没有写 | `cwpi-picocalc:942`、`:1093` |
| M5Stack Unit CardKB v1.1 | 制造商写 “PCB matrix keyboard”，没有写穹顶片，不属本节的类别；原提案已比较未取 | `m5-cardkb:75`；原提案[模组的取舍](#模组的取舍) |
| 定制硅胶按键垫加现成金属穹顶 | 查过不取：CP-1 至多 3 个候选，负责人第 160 批定下的三个候选是补充甲、乙与“现成金属穹顶加定制面膜”（补充丙）。按 R23 写它的依赖：拇指 QWERTY 的硅胶按键垫要为自定的布局开模，1.0 之前不开模、键帽与按键垫同，是否开模在 1.0 之前单独决定（ADR-0041 决策 26、DB27）；穹顶可取补充丙同样的 Snaptron 件 | `koine@cc07ab38:docs/decisions/0041-kyto-long-term-plan.md:176`、`:272`；第 160 批（`dec-25-162` 的 `:1757`） |
| BlackBerry、Nokia 等手机的替换键盘 | 只见第三方卖家，没有制造商资料（R03） | 出处：无，未保存访问记录 |

### 补充的候选

| 候选 | 制造商与型号 | 类别 | 取它的理由 | 主要代价 |
| --- | --- | --- | --- | --- |
| 补充甲：KeebDeck 加 USB | 按键件：Solder Party AB，KeebDeck Keyboard（硅胶按键垫加粘贴式金属穹顶片，6x13）；控制器：Raspberry Pi Ltd，RP2040（同原提案的分立 USB） | 自配做法；路径一（RP2040 作 USB HID 设备） | 按键垫与穹顶片都是现成件，单独出售，kyto 不开模（R23，P08）；按键件自带 69 键的布局与印字，含 Esc、Tab、Ctrl、两个 Alt、Fn 与四个方向键（P04–P06）；用制造商封装时矩阵 19 根线，在 RP2040 的 30 个 GPIO 之内（计算，P09）；查询时有货，页面写 “Stock available: 151”，没有写按哪一选项计（P23）；扫描件与原提案的推荐默认相同 | 穹顶的力、行程与寿命未知，留到样件实测（P08）；常规键距 6.6 × 7.9 mm（标称），合不合拇指交横握形态任务（P26）；krino 所列的键中 `:`、`>`、`\|`、`_`、`(`、`)`、`{`、`}` 照印字要 Shift（[krino 各键](#补充的-krino-各键核对)）；用制造商封装时没有每键二极管（P11）；没有印“停止”的键（P05）；按键件在板面以上 4.5 mm（计算，P26），比横握形态提案为分立键盘取的板面以上 4.0 mm（开关 1.5 + 键帽层 2.5，计算，`koine@cc07ab38:docs/proposals/kyto-form-landscape.md:117`）厚 0.5 mm（计算）；要 kyto 的键盘板才能上电（P25）；固件由 kyto 自写（P10） |
| 补充乙：KeebDeck 加 I²C | 按键件：同补充甲；扫描芯片：Texas Instruments，TCA8418（同原提案的分立 I²C） | 自配做法；路径二甲（I²C 扫描芯片，不需要固件） | 按键件同补充甲；不需要键盘一侧的固件、不引入微控制器、不占 USB 根口（同原提案的分立 I²C）；71 个触点在一颗 TCA8418 的 80 键之内（计算，P09） | 制造商封装是 6 行 × 13 列，13 列多于 TCA8418 的 10 列，19 根线多于它的 18 根，要改用逐键的封装另排矩阵（计算，P09），属 PCB（不含）；其余代价同补充甲的按键件与原提案的分立 I²C（地址固定、芯片内的 Ctrl-Alt-Del 识别、去抖的几处数值） |
| 补充丙：穹顶加面膜 | 穹顶：Snaptron Inc.，F 系列四腿金属穹顶 F08400（Ø8.5 mm，400 g），装在标准 Peel-N-Place 片 PNP-08 上；同候选内的替代见[补充 D1：补充丙](#补充-d1补充丙snaptron-f08400-加定制面膜加-rp2040)（同直径无凹点的轻力档、6 mm 的轻力档、7 mm 各档与零件页的 F06300、F12200）。面膜：定制件（印刷与模切，没有型号，供方未定）。控制器：RP2040（同原提案的分立 USB） | 自配做法：现成穹顶贴在 kyto 的键盘板上，上覆定制面膜；路径一（RP2040 作 USB HID 设备） | 穹顶与标准 Peel-N-Place 片是制造商的目录件，面膜的印刷与模切按第 160 批不算开模（R23，P08）；穹顶的力、寿命、触点抖动与电气额定都有制造商页面的值（P08、P11、P14）；板面以上 ≥0.61 mm（穹顶高，标称；缺胶带与面膜两项，是下限），能否比补充甲、乙更薄要等面膜设计（P26）；键距与布局由 kyto 定，不受 KeebDeck 6.6 mm 键距的限制，面膜印字可照 krino 的意见安排（[krino 各键](#补充的-krino-各键核对)）；扫描件与原提案的推荐默认相同 | 面膜是定制件，供方未定、不询价（CP-4）；穹顶没有公开的价格与库存，制造商页面的购买方式是经联系页下单，CP-2 照 R25 的“未找到公开渠道”写属起草的延伸（P23）；键盘板与按键布局由 kyto 设计，属不含（P04、P25）；穹顶行程未知（P08）；力 400 g ±10 %（计算约 3.92 N）；取 F08400 与标准 PNP-08 时每颗穹顶粘在 12.70 mm 的胶带方块上，方块不重叠时键距至少 12.70 mm（推理，P26）；更小的键距可改用 6 mm 或 7 mm 穹顶与标准片 PNP-06、PNP-07（方块都是 9.53 mm），或定制（非标准尺寸）的穹顶阵列片（定制件，与面膜同读、不算开模，第 162 批；供方与价格未询，CP-4）；总厚中胶带与面膜两项未知（P26） |

补充丙的扫描件取 RP2040，理由：与原提案的推荐默认和补充甲相同，使补充丙与原提案的分立 USB 只差按键件（穹顶加面膜对贴片开关加键帽）、与补充甲只差按键件（Snaptron 穹顶加面膜对 KeebDeck Keyboard）；矩阵不受一颗扫描芯片 80 键的上限约束，第 108 批的键区变体也可由同一控制器扫描（原提案推荐默认的理由 2）。TCA8418 同样可用：补充丙的矩阵由 kyto 排，可以排在 8 行 × 10 列之内，没有补充乙的制造商封装限制（推理）；改用它属[改选的条件](#补充内的比较)。

前提（原提案的[前提](#前提)一节，按 R16 核对）：三个候选的背光都未装（补充甲、乙的背光走线与驱动位属 PCB，补充丙的背光属 PCB 与面膜，都写“不适用”），ADR-0046 的代价不涉及本节；补充甲、丙的 RP2040 与补充乙不需固件的情形同原提案前提一节的决策 7 一条；KeebDeck Keyboard 是 “handheld keyboard”（`kd-kbd:681`），按 R01 读作横握族的拇指 QWERTY（推理，同原提案前提一节的决策 1 一条）；补充丙的布局由 kyto 按决策 1 设计（不含）；原提案前提一节的 A03 一句同样适用：所选产品屏带触摸层时要留“关闭触摸”键，补充甲、乙可把没有标准键名的键之一设为该键（推理，由 `kd-kbd:681` 的 “can be assigned any function” 推出，同原提案的模组），补充丙由以后的布局设计定，该键的路径与码不在本任务（R06）。

### 补充的一览

下表只摘录，各格的出处与计算见下文同编号的格。

| 项 | 补充甲：KeebDeck Keyboard 加 RP2040 | 补充乙：KeebDeck Keyboard 加 TCA8418 | 补充丙：Snaptron F08400 加定制面膜加 RP2040 |
| --- | --- | --- | --- |
| 路径（P03） | 路径一，USB HID | 路径二甲，I²C 加 INT | 路径一，USB HID |
| 按键件（P08） | 硅胶按键垫加粘贴式金属穹顶片，现成件；力、行程、寿命未知 | 同左 | 四腿金属穹顶（现成，标准 Peel-N-Place 片）加定制面膜；400 g ±10 %，行程未知，寿命 “up to 5,000,000”（判定条件未知） |
| 键数与布局（P04–P07） | 69 键，6 行正交；没有数学键区 | 同左 | 不适用（由 kyto 的布局定，见不含） |
| 键距（P26） | 常规键 6.6 × 7.9 mm（标称） | 同左 | 由布局定；穹顶 Ø8.5 mm，标准 PNP-08 方块 12.70 mm（6 mm、7 mm 穹顶配 PNP-06、PNP-07 时 9.53 mm） |
| 矩阵（P09） | 制造商封装 6 × 13，用 71 个位置，19 根线（计算） | 要另排为至多 8 × 10（计算） | 不适用（PCB，见不含）；RP2040 30 个 GPIO |
| 键盘组件的总厚（P26） | 板面以上 4.5 mm（计算），另加 kyto 键盘板厚（不含） | 同左 | 穹顶高 0.61 mm（标称）加胶带厚与面膜厚（都未知），另加键盘板厚（不含） |
| 开模或定制（R23） | 不须开模；不须定制 | 同左 | 不须开模；面膜是定制件（第 160 批）；定制阵列片也是定制件、不算开模（第 162 批） |
| krino 各键（D1 的细化） | 8 项照印字要 Shift | 同左 | 由 kyto 的键位定 |
| ADR-0049 决策 5（P15） | 在内 | 在内 | 在内 |
| CP-2（P23） | 按键件 Lectronz 有货，库存 151（2026-12-08）；RP2040 见原提案 | 按键件同左；TCA8418 见原提案 | 穹顶：未找到公开渠道（经制造商联系页下单，2026-12-10 负责人存页；R25 的延伸）；面膜：没有渠道（定制件，供方未定）；RP2040 见原提案 |

### 补充 D1：补充甲（KeebDeck Keyboard 加 RP2040）

按键件的各格写 KeebDeck Keyboard；控制器 RP2040 的各格与原提案[分立 USB](#分立-usbalps-alpine-skqgabe010-加-raspberry-pi-rp2040) 的同编号格相同，只写不同之处。键位与原提案模组的[键位表](#模组solder-party-keebdeck-basic)是同一按键垫（KeebDeck Basic 用的就是 KeebDeck Keyboard，`kd-basic:693`）。

| 编号 | 参数 | 标称（制造商、官方或标准） | 出处 | 计算、参考或推理（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | 按键件：Solder Party AB，KeebDeck Keyboard，6x13（即 69 键的一种；“Only the 6x13 KeebDeck Keyboard files are final”）；由硅胶按键垫与粘贴式金属穹顶片两件组成，渠道另可只买其一。控制器：同原提案分立 USB 的 P01 | `kd-kbd:681`、`:683`；`kdk-readme:5`、`:17`；`cp2-kdk-1208:171` | — |
| P02 | 资料 | 说明页无版本字段，印 “Last modified November 8, 2025”，2026-12-08 重取与 2026-11-14 的副本逐字节相同；尺寸图 `kdk-dim`、封装 `kdk-fp`、3D 模型 `kdk-sheet-step` 与 `kdk-pad-step` 都以仓库提交 `f1c074c` 固定，无版本字段；该仓库 2026-12-08 的最新提交仍是 `f1c074c`。穹顶片与按键垫没有单独的规格书（说明页、README 与仓库的文件中都没有）。控制器：同原提案 | `kd-kbd:728`；`kdk-commits`；`kdk-tree` | — |
| P03 | 类别与路径 | 自配做法：现成按键件贴在 kyto 自己的键盘板上，由 RP2040 扫描，路径一。受影响的判据：D1（P04–P14）、D2（P15–P22）、D3（P23–P28）；D5 引入微控制器（R30） | `kd-kbd:682`、`:695`；R01 | 制造商写按键件 “just a component, there is no PCB, no microcontroller, no interface”，建议按行列矩阵驱动（`kd-kbd:682`、`:695`） |
| P04 | 键数与布局 | 69 键，6 行正交排布；印字与修饰键的位置同原提案模组的 P04（同一按键垫）。没有 Caps Lock、Win 与 Delete 的印字键。krino 所列各键是否一键可按见[补充的 krino 各键核对](#补充的-krino-各键核对) | `kd-kbd:681`；`kdk-readme:5`；原提案模组的 P04（`kd-basic-dim`） | 计算：封装的行焊盘按名计数为 R0 8、R1–R4 各 13、R5 11，共 71 个触点（`kdk-fp`）；与 69 键之差 2，同原提案模组空格键下 3 个触点的情形（`kd-sch:24050`、`:31050`、`:31723`） |
| P05 | 取消（停止）键 | 键表中没有印“停止”“取消”或 Stop 的键；制造商写多出的键 “can be assigned any function”。能否单独接线于矩阵之外：不适用（键盘矩阵与 PCB 不在本任务，见不含）。没有电源键（键表中无） | `kd-kbd:681`；原提案模组的 P05 | 推理（由焊盘名推出）：制造商封装中每个穹顶位有一个自定义形状的焊盘（名 R0–R5）与一个圆形焊盘（名 C0–C12），用这一封装时每个触点都接在行列上；停止键要单独接线，须改用逐键的封装（PCB，不含）。停止键选哪一个键属以后的布局设计（R06） |
| P06 | 导航与标准键 | 同原提案模组的 P06（同一按键垫）：四向导航有；确认、返回或退出、菜单或工具箱入口、区域切换：键表中无同名或同标注的键；Shift 2、Ctrl 1、Alt 2、Esc、Tab、Backspace、Enter、空格、方向键 4 有，Delete 无 | 原提案模组的 P06（`kd-basic-dim`） | R14：不把 ⏎、ESC、TAB 推断为键义 |
| P07 | 数学与导航键区 | 无：只有一块 69 键的按键垫；按键垫 85.80 × 48.60 mm。另加键区时要第二个按键件与扫描源；KeebDeck 别的尺寸未定稿、未出售（[所查的范围](#补充所查的范围与不取的件)），现成的第二块按键垫：没有 | `kdk-dim` 第 1 页；`kdk-readme:17` | 负责人第 108 批：键区不放进基本形态，作变体 |
| P08 | 按键开关 | **类型**：硅胶按键垫加粘贴式金属穹顶片（两件都需要）；穹顶片贴在 PCB 的专用封装上，按键垫置于其上，由前盖压住；按键垫底面凸点 0.80 mm 压在穹顶上。**键程、操作力（穹顶的力与行程）、寿命**：未知（说明页、README 与尺寸图都没有写；穹顶片没有规格书）；按负责人第 160 批，留到样件到位后的按键实测：kyto 目标全集的 K02（按键开关：类型、寿命与手感；横握 0.2 样件实测）与 K10（键盘的测量与验证；横握 0.2 手感与抖动）（`koine@cb63d7c9:plans/kyto-target-scope.md:157`、`:710`；`:165`、`:718`）。**现成件还是须开模**：按键垫由制造商自己开模生产（“placing white silicone into a custom mold”），按键垫与穹顶片单独出售，都是现成件，kyto 不须开模（R23）；印字的定制须 500 件以上并联系制造商（本任务不做） | `kd-kbd:683`、`:693`、`:697`；`kdk-dim` 第 2 页；`cp2-kdk-1208:171` | 推理：触点形状按原提案模组 PCB 上的封装名 `Metal_Dome_Oblong_5x4mm`（`kd-pcb:360`），只是封装名，不是穹顶的规格 |
| P09 | 扫描方式 | 制造商封装 `Keyboard_6R13C` 把触点接成 6 行（R0–R5）× 13 列（C0–C12）的矩阵，没有直接线；制造商建议按行列矩阵驱动。控制器：同原提案分立 USB 的 P09（RP2040，30 个多功能 GPIO，数据手册没有矩阵上限）。矩阵行列能否在控制器之外接入：不适用（键盘矩阵与 PCB 不在本任务，见不含） | `kdk-fp`（焊盘名）；`kdk-sym`；`kd-kbd:695`；`rp2040-ds` 第 1 章 p.8 | 计算：行加列 6 + 13 = 19 根线，≤30 个 GPIO；矩阵 78 个位置用 71 个 |
| P10 | 所需的固件 | 同原提案分立 USB 的 P10：没有随附固件，由 kyto 按决策 7 自写（固件的编写见不含）；USB 引导或 SWD 写入 | 原提案分立 USB 的 P10 | 同原提案 |
| P11 | 去抖与多键同按 | **去抖**：由 kyto 固件定（固件的编写见不含）。穹顶的抖动：未知（制造商没写）。**每键二极管**：不适用（键盘矩阵与 PCB 不在本任务，见不含）。**无鬼键的条件**：由 kyto 固件定，并取决于每键二极管（不适用）。**报告容量与溢出**：同原提案分立 USB 的 P11（启动协议下 6 个非修饰键，超过或无法确定时报 ErrorRollOver） | `kd-kbd`（没有抖动的写法）；原提案分立 USB 的 P11 | 推理（由焊盘名推出）：用制造商封装时每个触点直接接行列，没有放二极管的位置；同一按键垫的 KeebDeck Basic 也没有每键二极管（原提案模组的 P11） |
| P12 | 背光与层锁定指示灯 | 背光：按键件能背光，**未装**：制造商写可用 LTW-010DCG 一类 LED 从侧面射入穹顶片，穹顶片顶层有导光的散射点，LED 须放在规定位置；背光可选，穹顶片则无论有无背光都要。所需的走线、驱动位置与灯的功耗：不适用（键盘矩阵与 PCB 不在本任务，见不含）。层锁定指示灯：不适用（同上）。**主机控制灯的路径**：同原提案分立 USB 的 P12（经 HID 输出报告，kyto 固件只按主机的输出报告点灯，R07） | `kd-kbd:685`；原提案分立 USB 的 P12 | — |
| P29–P31 | 背光已装的三项 | 不适用（背光未装） | R04、R16 | — |
| P13 | 指点设备 | 无。按键垫顶行中央的缺口与穹顶片上的方孔为 PAW-A350 光学指点模块预留，本候选不含该件 | `kd-kbd:689`；`kdk-dim` 第 1 页、第 4 页 | 指点接口的预留属 K12（不含） |
| P14 | 供电与功耗 | 按键件无源（触点经穹顶接通），没有电源轨。控制器：同原提案分立 USB 的 P14。背光 LED 的功耗：不适用（背光未装） | `kd-kbd:683`；原提案分立 USB 的 P14 | — |

### 补充 D1：补充乙（KeebDeck Keyboard 加 TCA8418）

按键件同补充甲；扫描芯片 TCA8418 的各格与原提案[分立 I²C](#分立-icalps-alpine-skqgabe010-加-texas-instruments-tca8418) 的同编号格相同，只写不同之处。

| 编号 | 参数 | 标称（制造商或官方） | 出处 | 计算、参考或推理（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | 按键件：同补充甲。扫描芯片：Texas Instruments，TCA8418（同原提案分立 I²C 的 P01） | 同补充甲；`tca8418-ds` p.1 | — |
| P02 | 资料 | 按键件同补充甲；扫描芯片：数据手册 SCPS215G（Rev. G），同原提案 | 同补充甲；`tca8418-ds` p.1–2 | — |
| P03 | 类别与路径 | 自配做法；路径二甲：I²C 扫描芯片，不需要固件。受影响的判据：D1 的 P09、P10；D2 的 P15–P22；D5（不引入微控制器，R30） | R01；`tca8418-ds` p.1 | — |
| P04–P08 | 键位、停止键、标准键、键区、按键件 | 同补充甲的 P04–P08（同一按键件；穹顶的力、行程与寿命未知，留到样件实测 K02、K10）。P05 中停止键的路径另见原提案分立 I²C 的 P20、P21 | 同补充甲 | — |
| P09 | 扫描方式 | TCA8418：8 行 × 10 列，至多 80 键，18 根脚；每根脚作行还是作列是固定的（同原提案分立 I²C 的 P09）。按键件的制造商封装为 6 行 × 13 列。矩阵行列能否在控制器之外接入：不适用（键盘矩阵与 PCB 不在本任务，见不含） | `tca8418-ds` p.1、§8.3.1.1 p.15；`kdk-fp`（焊盘名） | 计算：71 个触点 ≤80；但制造商封装的 13 列多于 10 列，6 + 13 = 19 根线多于 18 根，原提案模组的 6 × 12 也多于 10 列；要用逐键的封装另排为至多 8 行 × 10 列（如 8 × 9 = 72 个位置），属 PCB（不含） |
| P10 | 所需的固件 | 不需要固件（同原提案分立 I²C 的 P10） | 原提案分立 I²C 的 P10 | — |
| P11 | 去抖与多键同按 | 扫描芯片一侧同原提案分立 I²C 的 P11（去抖的几处数值、FIFO 10 个事件与溢出）。穹顶的抖动：未知。每键二极管：不适用（PCB，见不含）；另排矩阵时能否放二极管属 PCB | 原提案分立 I²C 的 P11 | 推理：同补充甲的 P11 |
| P12 | 背光与层锁定指示灯 | 按键件能背光、未装，同补充甲；走线、驱动位置与灯的功耗：不适用。主机控制灯的路径：同原提案分立 I²C 的 P12（TCA8418 未入矩阵的脚作 GPIO 输出，或 RP1 GPIO） | `kd-kbd:685`；原提案分立 I²C 的 P12 | 计算：另排为 8 × 9 时 18 根脚中 17 根作矩阵，余 1 根 |
| P29–P31 | 背光已装的三项 | 不适用（背光未装） | R04、R16 | — |
| P13 | 指点设备 | 同补充甲 | 同补充甲 | — |
| P14 | 供电与功耗 | 按键件无源；扫描芯片同原提案分立 I²C 的 P14（VCC 1.65–3.6 V；待机 3 µA 或 10 µA 两值） | 原提案分立 I²C 的 P14 | — |

### 补充 D1：补充丙（Snaptron F08400 加定制面膜加 RP2040）

穹顶的各格只取负责人所存的 Snaptron 页面；控制器 RP2040 的各格与原提案[分立 USB](#分立-usbalps-alpine-skqgabe010-加-raspberry-pi-rp2040) 的同编号格相同。键盘板与按键布局由 kyto 设计，属不含（键盘矩阵与扫描电路及 PCB 属「屏幕与键盘模块原型」，键帽与按键机构属「键帽与按键机构」），这两部分决定的项照原提案分立方案的写法写“不适用（键盘矩阵与 PCB 不在本任务，见不含）”（R01、R04）。

**默认穹顶与同候选内的替代。** 三个零件都是 F 系列四腿穹顶，无凹点，SPST N.O.，同一组电气与抖动额定（`snap-f06300`、`snap-f08400`、`snap-f12200` 各第 1/2 页）：

| 料号 | 直径（Dim. A） | 高度（Dim. C） | 力（Fmax/Force，照原文） | 寿命（Life Cycles） | 标准 Peel-N-Place 片（直径一档、胶带方块边长、胶带材料、每片颗数） | 与键距的关系（计算或推理） |
| --- | --- | --- | --- | --- | --- | --- |
| **F08400（默认）** | 8.5 mm（0.335″） | 0.61 mm（0.024″） | “400g +/- 10% of trip force, typical” | “up to 5,000,000” | PNP-08：8 mm（0.315″）、12.70 mm（0.500″）、PM200、30；页面的料号说明举例 “PNP-08 (F08400)” | 推理（以研究推算为输入）：8.5 mm 小于研究推算的拇指键距下限 11.0 mm；标准片的胶带方块不重叠时键距 ≥12.70 mm，在研究推算 11.0–12.8 mm 的上端 |
| F06300（替代） | 6 mm（0.236″） | 0.43 mm（0.017″） | “300g +/- 30g, typical” | “up to 10,000” | PNP-06：6 mm（0.236″）、9.53 mm（0.375″）、PM100、30 | 推理（以研究推算为输入）：标准片方块 9.53 mm，可落在 11.0–12.8 mm 之内；寿命一项是三者中最低的（同一制造商的页面相比） |
| F12200（替代） | 12 mm（0.472″） | 0.58 mm（0.023″） | “200g +/- 30g, typical” | “up to 5,000,000” | PNP-12：12 mm（0.472″）、19.05 mm（0.750″）、PM200、20 | 推理（以研究推算为输入）：12 mm 大于研究推算的下限 11.0 mm；标准片方块 19.05 mm，大于研究推算的上限 12.8 mm，只在用定制阵列片（定制件，第 162 批）时可排进该范围 |

系列页的料号表另列同直径 8.5 mm、无凹点的 F08150（150 g，高 0.43 mm）、F08210（210 g，0.48 mm）、F08260（260 g，0.53 mm）与 F08320（320 g，0.56 mm），寿命都写 up to 5,000,000（`snap-f` 第 4–5/10 页），同用标准片 PNP-08；同页另有带凹点（Dimple Yes）的 FD08320（320 g，高 0.58 mm）与 FD08260（直径 8.51 mm，260 g，0.53 mm），寿命同写 Up to 5,000,000（`snap-f` 第 5/10 页），默认件无凹点（P08），凹点对手感的影响不在本节判断（R04）；7 mm 的 F07040–F07320（40–320 g，高 0.25–0.48 mm，寿命都写 up to 5,000,000；F07400 只写 up to 30,000，`snap-f` 第 4/10 页）可配标准片 PNP-07（7 mm（0.276″）、9.53 mm（0.375″）、PM100、30，`snap-pnp` 第 3/8 页）；6 mm 的 F06085（85 g，高 0.30 mm）、F06130（130 g，0.30 mm）与 F06180（180 g，0.33 mm），寿命都写 up to 5,000,000（`snap-f` 第 4/10 页），可配标准片 PNP-06（6 mm（0.236″）、9.53 mm（0.375″）、PM100、30，`snap-pnp` 第 3/8 页）。这些都是目录件。

取 F08400 作默认的理由：它是负责人所存三个零件页之一（参数有零件页可引），三个零件页中唯一同时满足“直径小于研究推算的拇指键距下限”（推理）与“寿命 up to 5,000,000”的一种，标准阵列页的料号说明以它举例（`snap-pnp` 第 4/8 页）；同直径的轻力档、6 mm 的轻力档与 7 mm 各档只有系列页的料号表，没有零件页。力的一档不在本节选定：力与手感不在本节判断（R04），留到样件实测（K02、K10），直径随以后的布局与键距定。与替代的差别：F06300 直径小、力 300 g，标准片方块 9.53 mm，但寿命只写 up to 10,000（同一制造商的页面，可以相比）；F12200 的力最轻（200 g），寿命同 F08400，但直径 12 mm 与标准片方块 19.05 mm 都超出研究推算的键距下限。研究推算的键距只作推理（`koine@cc07ab38:docs/research/kyto-target/k-keyboard.md:159`），键距由横握形态任务定；力与手感不在本节判断。

| 编号 | 参数 | 标称（制造商、官方或标准） | 出处 | 计算、参考或推理（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | 穹顶：Snaptron Inc.，F 系列（Four-Legged）金属穹顶，料号 F08400（默认；替代 F06300、F12200 与系列页上的其他各档，见上表与其后一段）。穹顶阵列：标准 Peel-N-Place 片 PNP-08（料号格式 PNP-DDBL (SDDXXXN)：DD 为穹顶直径，BL 为背光孔、不写即无，S 为系列，XXX 为力（g），N 为镀镍）。面膜：定制件，没有型号（印刷与模切；供方未定）。控制器：同原提案分立 USB 的 P01 | `snap-f08400` 第 1/2 页；`snap-f` 第 1/10 页；`snap-pnp` 第 3–4/8 页 | — |
| P02 | 资料 | 零件页、系列页、规格页与标准阵列页都是网页，无版本字段；负责人用 Safari 打印成 PDF，页眉印 “12/10/26 上午12:55” 或 “12:56”。规格页写 “These specification are general guidelines only, and vary. Please call for individual product specifications.”，单件的正式规格要来电取得，本任务不做（CP-4）。系列页的 “Comprehensive Tactile Dome Switch Guide” 要填姓名、公司与电子邮件才能下载，按 R03 不取。没有规格书 PDF。面膜：没有资料（定制）。控制器：同原提案 | `snap-specs` 第 2/5 页；`snap-f` 第 7/10 页 | — |
| P03 | 类别与路径 | 自配做法：现成金属穹顶以标准 Peel-N-Place 片贴在 kyto 的键盘板上，上覆定制面膜，由 RP2040 扫描，路径一。受影响的判据：D1（P04–P14）、D2（P15–P22）、D3（P23–P28）；D5 引入微控制器（R30） | `snap-f` 第 1/10 页；`snap-pnp` 第 1/8 页；R01 | F 系列 “can be mounted to a wide variety of switching surfaces, including single or double-sided printed circuit boards, flex circuits, and membrane switch panels”（`snap-f` 第 1/10 页） |
| P04 | 键数与布局 | 不适用（键盘矩阵与 PCB 不在本任务，见不含）：键数、布局与修饰键的位置由 kyto 的键位定，面膜的印字随之。krino 所列各键见[补充的 krino 各键核对](#补充的-krino-各键核对) | R01、R04 | 代价：布局与面膜设计都归不含的部分，本候选在它们完成之前没有键位表 |
| P05 | 取消（停止）键 | 不适用（键盘矩阵与 PCB 不在本任务，见不含）。推荐取本候选时，基本层上的独立停止键由以后的布局设计按 ADR-0041 决策 39 落实（R06）；独立停止线可由键盘板加（同原提案分立 USB 的 P05） | R04、R06；原提案分立 USB 的 P05 | — |
| P06 | 导航与标准键 | 不适用（键盘矩阵与 PCB 不在本任务，见不含） | R04、R14 | — |
| P07 | 数学与导航键区 | 不适用（键盘矩阵与 PCB 不在本任务，见不含）；键区变体可用同一种穹顶与同一控制器（第 108 批：键区作变体） | R04 | 推理：同原提案分立 USB，键数不受扫描芯片 80 键的上限约束（原提案的 P09） |
| P08 | 按键开关 | **类型**：四腿金属穹顶（“F-Series domes have four legs”），无凹点（Dimple No），触点 SPST N.O.；基材 SSTL（不锈钢），镀层 “Nickel/Silver/Gold optional”；面膜覆于其上（定制）。**操作力**：“400g +/- 10% of trip force, typical”；系列页的料号表 Trip Force 一列 400g。**键程（穹顶的行程）**：未知（零件页、系列页与规格页都没有写行程；同类的 Nicomatic 规格书写有总行程，不移用，见[所查的范围](#补充所查的范围与不取的件)）。**高度**：0.61 mm（Dim. C；系列页料号表 Height 一列 0.61mm）；规格页 “Dome height +/- 0.003 typical”（页面未写单位）。**寿命**：“up to 5,000,000”，判定条件：未知（寿命数值有出处、判定条件未知，R04）；规格页 “Contact life 5 million cycles typical”。**现成件还是须开模**：穹顶与标准 Peel-N-Place 片是制造商的目录件，不须开模（R23）；面膜是定制件，印刷与模切不算 ADR-0041 决策 26 的“开模”（负责人第 160 批的读法），依赖：定制印刷与模切的供方未定、不询价（CP-4）；定制（非标准尺寸）的穹顶阵列片（“Custom Peel-N-Place™ array sheets”）读法同面膜（负责人第 162 批，不算开模），是定制件；依赖：要向 Snaptron 经联系页询价定制，本任务不做（CP-4）；本候选默认取标准片，键距小于 PNP-08 的 12.70 mm（改用 PNP-06 或 PNP-07 时为 9.53 mm）时才要它 | `snap-f08400` 第 1/2 页；`snap-f` 第 1/10 页、第 5/10 页（F08400 一行）；`snap-specs` 第 1/5 页；`snap-pnp` 第 3/8 页；第 160 批（`dec-25-162` 的 `:1757`） | 计算：400 g × 9.80665 m/s² ≈ 3.92 N；±10 % 即 ±40 g。规格页 “Trip force +/- 30 grams typical” 与零件页的 ±10 % 两值并存（[补充的两值并存](#补充的两值并存与资料中的不一致)）。寿命判定条件不明，按 R04 不跨制造商比较 |
| P09 | 扫描方式 | 控制器：同原提案分立 USB 的 P09（RP2040，30 个多功能 GPIO，数据手册没有矩阵上限）。矩阵的行列与能否在控制器之外接入：不适用（键盘矩阵与 PCB 不在本任务，见不含） | `rp2040-ds` 第 1 章 p.8；原提案分立 USB 的 P09 | — |
| P10 | 所需的固件 | 同原提案分立 USB 的 P10：没有随附固件，由 kyto 按决策 7 自写（固件的编写见不含）；USB 引导或 SWD 写入 | 原提案分立 USB 的 P10 | 同原提案 |
| P11 | 去抖与多键同按 | **去抖**：由 kyto 固件定（固件的编写见不含）。穹顶一侧：“Contact Bounce <0.3ms make <0.6ms break”（零件页；规格页同）。**每键二极管**：不适用（键盘矩阵与 PCB 不在本任务，见不含）。**无鬼键的条件**：由 kyto 固件定，并取决于每键二极管（不适用）。**报告容量与溢出**：同原提案分立 USB 的 P11 | `snap-f08400` 第 1/2 页；`snap-specs` 第 1/5 页；原提案分立 USB 的 P11 | — |
| P12 | 背光与层锁定指示灯 | 背光：未装；能否装、所需的走线、驱动位置与灯的功耗：不适用（键盘矩阵、PCB 与面膜不在本任务，见不含）。F08400 的料号中没有背光孔的标记；Snaptron 另有 BL 系列（Backlit）穹顶，Peel-N-Place 料号中 BL 表示有背光孔。**主机控制灯的路径**：同原提案分立 USB 的 P12（经 HID 输出报告，R07） | `snap-f` 第 1/10 页（系列栏）；`snap-pnp` 第 3–4/8 页；原提案分立 USB 的 P12 | — |
| P29–P31 | 背光已装的三项 | 不适用（背光未装） | R04、R16 | — |
| P13 | 指点设备 | 不适用（不带指点设备） | R10 | — |
| P14 | 供电与功耗 | 穹顶无源；额定：“Switching Voltage 0.1 to 50 VDC”“Switching Capacity 1 Watt”“Switching Current 0.05 to 100 mA DC”（零件页；规格页写 “.005 to 100 ma DC”，两值并存）。控制器：同原提案分立 USB 的 P14 | `snap-f08400` 第 1/2 页；`snap-specs` 第 1/5 页；原提案分立 USB 的 P14 | 穹顶的最小额定能否满足属键盘矩阵与扫描电路（不含） |

### 补充的 krino 各键核对

第 161 批：按制造商的键位图与印字，逐个候选写 krino 所列各键是否一键可按，作 D1“键数与布局”一项的细化，不加判据；意见的出处是 ADR-0087 决策 30（`koine@cb63d7c9:docs/decisions/0087-krino-project.md:153`）与 krino 项目会话交来的意见（项目组工件目录 `kyto/0.1-line/notices/2026-12-10-krino-founded-keyboard-input.md`）。键帽不印 Unicode 不作要求。批 1 原有的 3 个候选不改，留给 D5 的选型 ADR 一并核对。

KeebDeck Keyboard 的印字取 `kd-basic-dim`（KeebDeck Basic 用的就是这块按键垫，`kd-basic:693`）。每键印两个字符时，下方的读作不按修饰键、上方的读作按 Shift（推理，由按键垫 “based on standard PC keyboards” 推出，`kd-kbd:681`）。键表中没有印 Sym 层、Fn 层的字符。各键实际送出的用法码由 kyto 固件（补充甲）或 krepi 的配置（补充乙）定，选码属 K16（不含）；没有标准键名的 8 个键（同原提案模组的 P04、P19：六个符号键、制造商标志键与 FN）可另指定（制造商写多出的键 “can be assigned any function”，`kd-kbd:681`），但印字不变（□、△、×、○、♣、◇、制造商标志与 FN），改印字要 500 件以上定制（`kd-kbd:697`）。

| 键 | 补充甲、乙（KeebDeck Keyboard，同一按键垫） | 补充丙（Snaptron 穹顶加定制面膜） |
| --- | --- | --- |
| 反斜杠 `\` | 一键可按：是（第 6 行左起第 4 键，下方印 `\`） | 由 kyto 的键位定，面膜印字可照意见安排 |
| Tab | 一键可按：是（第 3 行最左，印 TAB） | 同上 |
| 空格 | 一键可按：是（第 6 行中部的长键） | 同上 |
| `:` | 一键可按：否；Shift（`;` 键的上方印字） | 同上 |
| `=` | 一键可按：是（第 2 行最右，下方印 `=`） | 同上 |
| `>` | 一键可按：否；Shift（`.` 键的上方印字） | 同上 |
| `-` | 一键可按：是（第 2 行右起第 2 键，下方印 `-`） | 同上 |
| `\|` | 一键可按：否；Shift（`\` 键的上方印字） | 同上 |
| `_` | 一键可按：否；Shift（`-` 键的上方印字） | 同上 |
| `.` | 一键可按：是（第 5 行，下方印 `.`） | 同上 |
| `(`、`)` | 一键可按：否；Shift（`9`、`0` 键的上方印字） | 同上 |
| `{`、`}` | 一键可按：否；Shift（`[`、`]` 键的上方印字） | 同上 |
| `[`、`]` | 一键可按：是（第 3 行右端两键，下方印 `[`、`]`） | 同上 |
| 方向键 | 一键可按：是（↑ 在第 5 行右起第 2 位，←、↓、→ 在第 6 行右端，倒 T） | 同上 |
| 选区（Shift 加方向） | 一键可按：否；Shift 加方向键：⇧ 两个，在第 5 行最左与 ↑ 之右 | 同上 |

小结：补充甲、乙照印字有 8 项（`:`、`>`、`|`、`_`、`(`、`)`、`{`、`}`）要 Shift，选区要 Shift 加方向键；其余各项一键可按。补充丙的键位由 kyto 定，可把这些键放在基本层并照意见印字；代价是布局与面膜设计都归不含的部分（「键帽与按键机构」「屏幕与键盘模块原型」），本节不给键位表，键数与键距也随之未定。

### 补充的两值并存与资料中的不一致

按 R04 两值都写，位置以各格为准。原提案[两值并存](#两值并存与资料中的不一致)一表中平台与两个扫描件的各行对本节同样适用，不重抄。

| 候选 | 参数 | 值一 | 值二 | 同一文档 |
| --- | --- | --- | --- | --- |
| 补充甲、乙 | 按键垫外形（P26） | 85x48 mm（`kdk-readme:5`；`kd-kbd:681`） | 85.80 × 48.60 mm（`kdk-dim` 第 1 页） | 否（同原提案） |
| 补充甲、乙 | 按键垫的高（P26） | 尺寸图：总高 4.00，键露出 2.50，底板 0.70，凸点 0.80 mm（`kdk-dim` 第 2 页） | 3D 模型：坐标点最多的两层是 z = 2.5 与 2.55，最低 z = −1.5，最高 z = 2.75（4 个点）（按图读（3D 模型），`kdk-pad-step`） | 否；P26 取尺寸图 |
| 补充甲、乙 | 矩阵（P09） | 制造商封装 `Keyboard_6R13C`：6 行 × 13 列（`kdk-fp`） | 原提案模组的 PCB：6 行 × 12 列（`kd-pcb`，原提案模组的 P09） | 否；两者是不同的电路板，补充甲、乙按封装写 |
| 补充甲、乙 | 按键件的单价（P23） | JSON-LD 3.8 欧元（`cp2-kdk-1208:123`） | 同页按美国显示基础价 1.68 美元，“Silicone Keypad + Dome Sheet” 另加 2.25 欧元（`:171`）；KeebDeck Basic 页写 “KeebDeck Keyboard Add 1 for” 4.13 美元（`cp2-kdb-1208:153`） | 是（前两值）；否（第三值） |
| 补充丙 | 力的公差（P08） | F08400：“400g +/- 10% of trip force, typical”（`snap-f08400` 第 1/2 页） | 规格页的典型规格：“Trip force +/- 30 grams typical”（`snap-specs` 第 1/5 页） | 否 |
| 补充丙 | 开关电流（P14） | “0.05 to 100 mA DC”（`snap-f08400` 第 1/2 页；F06300、F12200 同） | “.005 to 100 ma DC”（`snap-specs` 第 1/5 页） | 否 |
| 补充丙 | 寿命（P08） | 零件页：F08400、F12200 “up to 5,000,000”，F06300 “up to 10,000”（各第 1/2 页；系列页料号表同） | 规格页的典型规格：“Contact life 5 million cycles typical”（`snap-specs` 第 1/5 页） | 否 |
| 补充丙 | 标准片的穹顶直径（P01、P26） | PNP-08 一行 “Dome Diameter 8mm (0.315″)”（`snap-pnp` 第 3/8 页） | 同页料号说明的例子 “PNP-08 (F08400)”，F08400 的直径 8.5 mm（`snap-pnp` 第 4/8 页；`snap-f08400` 第 1/2 页） | 是（前两处）；否（直径） |

### 补充 D2：输入路径

**按 ADR-0049 决策 5 的核对（R20 的改读）。** 决策 5 的输入路径一句：krepi 的输入驱动覆盖 RP1 xHCI 上的 USB HID，根口直连或经一级 USB 集线器，集线器驱动的版本落点由 0.2 实例化定；也覆盖 RP1 的 I²C 加一根 RP1 GPIO 中断，以及没有中断线时的 I²C 轮询；不含经 RP1 GPIO 的矩阵扫描，也不含 BCM2712 的 DWC2 口；保留停止键可以走独立的 RP1 GPIO 线（`koine@cc07ab38:docs/decisions/0049-krepi-display-input-connections.md:61`）。集线器驱动由 ADR-0052 写定在 krepi 0.2（`:21`）。DWC2 在产品上只作设备，经切换器分到充电口与服务口，键盘不接（ADR-0050 决策 1、2，`koine@cc07ab38:docs/decisions/0050-kyto-dwc2-device-port.md:44–51`）。原提案 D2 中“接 DWC2 为代价”的选项不在决策 5 之内（`koine@cc07ab38:docs/decisions/0049-krepi-display-input-connections.md:110`），本节不列。

| 候选与路径 | SoC 一侧（P15） | 在决策 5 之内 | 接 CM5 的口与占用（P16） | krepi 侧所需的驱动与服务（P22） |
| --- | --- | --- | --- | --- |
| 补充甲、补充丙（路径一） | RP1 xHCI 上的 USB HID（RP2040 为全速设备） | 是：“RP1 xHCI 上的 USB HID” | 两个 USB 3.0 口之一的 USB 2.0 线对，或一级集线器的一口；加横握两个对外口时计算 1 + 2 = 3，多于两个口，要一级集线器（在决策 5 之内），加不加、加在哪里属 C19；GPIO 0 根 | RP1 xHCI、USB 枚举与 HID 启动协议键盘（krepi 0.2）；集线器驱动（krepi 0.2）；厂商页键与 Fn 层另要报告协议的产品键盘驱动（DB25，K16） |
| 补充乙（路径二甲） | RP1 的 I²C，加一根 RP1 GPIO 作 INT 的中断 | 是：“RP1 的 I²C 加一根 RP1 GPIO 中断” | 不占根口；I²C 2 根、INT 1 根、RESET 0 或 1 根（计算，3–4 根；只计数，不分配） | 同原提案分立 I²C 的 P22（RP1 I²C 与 GPIO 中断、TCA8418 的设备驱动、键号到用法码的配置） |
| 独立停止线（三个候选都可由键盘板加） | RP1 GPIO 的去抖后电平或滤波边沿中断 | 是：“保留停止键可以走独立的 RP1 GPIO 线” | 另加 1 根 GPIO | RP1 GPIO 驱动 |
| 路径三（行列直接接 RP1 GPIO） | — | 否：“不含经 RP1 GPIO 的矩阵扫描” | — | 不列 |

**各候选的 P15–P22。** 按键件不经过数据路径，三个候选的输入路径只由扫描件决定：

- **补充甲、补充丙**：P15–P22 同原提案[分立 USB 的输入路径](#分立-usb-的输入路径)，其中 P16 的“接 DWC2 为代价”与 P22 的“接 DWC2 时另要 DWC2 主机驱动”按决策 5 不适用，“经集线器时加集线器驱动（krepi 0.2 是否含：未知）”按决策 5 与 ADR-0049 页首的后续变更读作集线器在决策 5 之内、驱动落在 krepi 0.2。**P19 启动协议驱动是否直接适用**：基本键可以，前提是 kyto 固件声明启动接口（子类 1、协议 1），按 HID 1.11 附录 B.1 送 8 字节报告并支持 Set_Protocol 与 Set_Idle；厂商页键与 Fn 层在启动协议下不可用，要报告协议与产品键盘驱动；接 RP1 的 USB 3.0 口或其后的集线器时与开发用 USB 键盘同一驱动路径（基本键）。补充甲按键垫的 8 个没有标准键名的键与补充丙的各键用哪一页的码由 kyto 固件定，选码属 K16（不含）。**P20 事件产生的位置**：同原提案分立 USB 的事件表（按下、释放与修饰键状态在键盘一侧由 kyto 固件按物理身份交出；重复与 Fn、层在 kosmo 服务器；保留停止键的长按由 krepi 驱动识别）。**P21**：同原提案分立 USB 的 P21；矩阵没有每键二极管时，无法确定的组合按启动协议报 ErrorRollOver（`usb-hid-1.11` 附录 C p.62、F.3 p.74）。
- **补充乙**：P15–P22 同原提案[分立 I²C 的输入路径](#分立-ic-的输入路径)（事件表、FIFO、溢出、芯片内的 CAD 组合与锁键）；P19：不适用（不经 USB），用法码由 krepi 驱动的配置分配，与开发用 USB 键盘不是同一驱动路径。键号由另排后的行列决定（P09），配置要随键盘板的矩阵写。

与 `krepi/0.1/F01/T04` 的配合（P21 的第 ① 与第 ③ 类）：同原提案，三个候选都不在显示路径与渲染路径上；第 ② 类见上。本节没有发现与 ADR-0049 决策 5 或已定分界不合的硬件事实，不按 TS-08 登记。

### 补充 D3：交期、样件到位条件与配合项

#### 补充的渠道（P23）

CP-2 的数值只作比较输入，不作承诺；D5 之前不重查（R25）。KeebDeck Keyboard 的查询日期 2026-12-08（America/Los_Angeles），表中的取页时间写 UTC；页面以通用 User-Agent 取得，不带 Cookie 与个人信息，没有登录、建账户、询价或索样，也没有填写到货通知。补充甲、丙的 RP2040 与补充乙的 TCA8418 的渠道见原提案的[渠道（P23）](#渠道p23)（查询日期 2026-11-14），不重查。

| 渠道 | 件 | 单价 | 库存状态 | 最小订购量 | 标称交期 | 取页时间（UTC） | 保存副本与 SHA-256 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Lectronz，卖家 Solder Party（`cp2-kdk-1208`；补充甲、乙） | KeebDeck Keyboard；选项 “Silicone Keypad + Dome Sheet”“Silicone Keypad only”“Dome Sheet only”，页面注明两件至少各要一件 | JSON-LD 3.8 欧元（:123）；页面按美国显示基础价 1.68 美元，“Silicone Keypad + Dome Sheet” 另加 2.25 欧元、“Silicone Keypad only” 另加 0.70 欧元；数量折扣 25+ 件 1.66、50+ 件 1.64、100+ 件 1.61、500+ 件 1.59、1000+ 件 1.55 美元（:171）；三值并存见[补充的两值并存](#补充的两值并存与资料中的不一致) | 有货：“Stock available: 151”（:171；JSON-LD 为 InStock，:123） | 数量框最小为 1（:171） | 未知（发货说明 “We usually package the orders during the weekend and drop them off on Monday.”，:170，不是交期） | 2026-12-08 19:11:02 | `solderparty-keebdeck-20261208/lectronz_com_products_keebdeck-keyboard.html`；`864171da0ada52fba440af864d397e087c0f4e88278b461826738bb4482757c5` |

卖家写 “All orders are shipped from the EU.”（`cp2-kdk-1208:172`）。

**补充丙。** R25 的“未找到公开渠道”原文只给没有公开渠道页面的模组（分立方案按零件各写 ≥1 个渠道）；本节对补充丙的穹顶照此写，属起草的延伸，选型 ADR 可以不认，作为补充丙的代价。查询日期 2026-12-10（America/Los_Angeles，负责人存页）；标称交期、最小订购量、单价区间与库存状态：未知。负责人所存的 Snaptron 页面都没有价格、库存、最小订购量与交期；标准阵列页的 “ORDER NOW” 链接到制造商的联系页（`snap-pnp` 第 2/8 页），这是制造商页面所写的购买方式；系列页的 “Request Your Sample Kit” 是索样（`snap-f` 第 5/10 页）；经联系页下单要询价，本任务不做（CP-4）。经销商的分类页 2026-12-08 返回 403（`dome-scan`），没有取值。面膜：没有渠道（定制件，印刷与模切的供方未定，不询价，CP-4），CP-2 各项未知，作为代价。RP2040 见原提案。

#### 补充的停产、限购与运输限制（P24）

| 零件或候选 | 停产与生产期限 | 限购与运输限制 | 出处 |
| --- | --- | --- | --- |
| KeebDeck Keyboard（补充甲、乙） | 无出处 | 无出处（渠道页只写从欧盟发货） | `cp2-kdk-1208` |
| Snaptron F08400 与 PNP-08（补充丙） | 无出处 | 无出处 | `snap-f`；`snap-f08400`；`snap-pnp` |
| 定制面膜（补充丙） | 不适用（定制件，供方未定） | 不适用 | — |
| RP2040（补充甲、丙）、TCA8418（补充乙） | 同原提案的 P24 | 同原提案的 P24 | 原提案[停产、限购与运输限制](#停产限购与运输限制p24) |

#### 补充的样件到位条件（P25）

三个候选的样件采购都须负责人按 TS-11 授权，写在选型 ADR 中（D5）；要写固件的候选，固件写入另须负责人逐次授权（ADR-0036 决策 4，R25）。建议的数量按 DB20：样件在 Pi 5 与 CM5IO 上分别记录（`koine@cc07ab38:docs/decisions/0041-kyto-long-term-plan.md:268`）。开箱核对项按 CP-2：型号、数量、外观、随附资料。

| 候选 | 建议数量与理由 | 到位条件与另需的件 | 开箱核对项 | 出处 |
| --- | --- | --- | --- | --- |
| 补充甲 | KeebDeck Keyboard（按键垫加穹顶片）4 套：Pi 5 与 CM5IO 各接 1 块键盘板（DB20），另 2 套作穹顶片粘贴的试贴（穹顶片带背胶，揭下重贴是否可行：未知）；RP2040 同原提案的 P25 | 没有 PCB 不能上电：带制造商封装的键盘板、flash 与 12 MHz 晶振属 kyto 目标全集「屏幕与键盘模块原型」（不含），样件到位只是零件到货；固件同原提案分立 USB 的 P25 | 型号（按键垫的印字与 69 键；穹顶片的定位孔与方孔）；数量；外观（按键垫无撕裂，穹顶片背胶的离型纸完好、穹顶无压痕）；随附资料：渠道页没有列，未知 | `kd-kbd:683`、`:691`；`cp2-kdk-1208:171`；原提案的 P25 |
| 补充乙 | KeebDeck Keyboard 4 套，理由同补充甲；TCA8418 同原提案的 P25 | 要一块装 TCA8418 与另排矩阵的试验板才能上电，该板属「屏幕与键盘模块原型」（不含）；没有固件 | 同补充甲；TCA8418 同原提案 | 同补充甲；原提案的 P25 |
| 补充丙 | 穹顶：每块键盘板的颗数等于键数，键数由以后的布局定；PNP-08 每片 30 颗，片数按每块板 键数 ÷ 30 向上取整（计算），Pi 5 与 CM5IO 各 1 块板（DB20）；面膜每块板 1 张，另加试贴的余量由负责人定；RP2040 同原提案的 P25 | 穹顶没有公开渠道，要经制造商联系页下单或索样（须负责人授权，本任务不做）；面膜要先有 kyto 的键位与面膜设计（「键帽与按键机构」，不含）并选定印刷与模切的供方；键盘板、flash 与晶振属「屏幕与键盘模块原型」（不含）；三者都到位才能上电；固件同原提案分立 USB 的 P25 | 型号（标准片料号 PNP-08，穹顶料号 F08400）；数量（每片 30 颗）；外观（穹顶无压痕，胶带与离型纸完好）；面膜按设计核对印字与开孔；随附资料：页面没有列，未知 | `snap-pnp` 第 3–4/8 页；原提案的 P25 |

#### 补充的结构配合项与总厚（P26）

供 kyto 目标全集「键帽与按键机构」与横握形态任务取作输入（R26）。只写标称值与出处；按图读与计算另列，不进标称。

| 项 | 补充甲、乙（KeebDeck Keyboard 贴在 kyto 的键盘板上） | 补充丙（Snaptron F08400 加定制面膜） |
| --- | --- | --- |
| 按键件的安装方式 | 粘贴式金属穹顶片贴在 PCB 的专用封装上，硅胶按键垫置于其上，由前盖（另一块 PCB 或打印、铣削的盖）压住；PCB 上建议开与穹顶片相同的两个定位孔（`kd-kbd:683`、`:691`） | 标准 Peel-N-Place 片：每颗穹顶粘在一块方形压敏胶带上（“individual domes attached to a square of pressure-sensitive adhesive tape”）；F 系列可装在单面或双面 PCB、柔性电路与薄膜开关面板上；另有供 Dart 放置笔与 SureShot 自动放置机用的料盒包装（`snap-pnp` 第 1/8 页；`snap-f` 第 1/10 页、第 4/10 页侧栏）。PCB 触点焊盘：系列页链接单面与双面 PCB 焊盘的页面，未存，未知 |
| 开孔 | 前盖为 PCB 时开孔四周至少留 0.2 mm（`kd-kbd:689`）；前盖的开孔尺寸属键帽与按键机构（不含）；制造商的前板开孔 5.6 × 7.0 mm（常规键）可作参照（`kd-front`） | 面膜与外壳一侧属键帽与按键机构（不含） |
| 键距 | 常规键水平 6.6、竖直 7.9 mm（标称，“6.6mm horizontal and 7.9mm vertical spacing”）；顶行键水平 9.675 mm（`kd-kbd:689`；`kdk-dim` 第 3 页）。合不合拇指不在本节判断，交 `kyto/0.1/M00/T01` 重开后的纸模与横握形态 ADR 判断（第 160 批） | 不适用（键盘矩阵与 PCB 不在本任务，见不含）；约束见下文的计算与推理 |
| 键程 | 未知（P08；留到样件实测 K02、K10） | 未知（P08） |
| 键帽的安装接口 | 一体的硅胶按键垫：总高 4.00 mm，键露出 2.50 mm，底板 0.70 mm，底面凸点 0.80 mm；按键垫 85.80 × 48.60 mm；常规键 5.2 × 6.6 mm，顶行键 8.275 × 6.6 mm（`kdk-dim` 第 1–3 页；`kd-kbd:689`） | 面膜（定制）：材料、厚度与印字由设计定，未知 |
| 按键件与板的固定方式 | 穹顶片 86.75 × 52.3 mm，四角 R1.5，背胶粘贴；对角两个 Ø1.3 定位孔；中部两个 Ø1.2 孔相距 19.8 mm，可作前盖加固（`kdk-dim` 第 4 页；`kd-kbd:691`） | 压敏胶带粘贴；PNP-08 的胶带方块 12.70 mm（0.500″），胶带材料 PM200，每片 30 颗；Peel-N-Place 的典型公差：穹顶位置对基准 ±.015″，内部切口尺寸 ±.010″，外周切口尺寸 ±.010″，内部切口与外周切口对基准 ±.010″，旋转 ±10°（`snap-pnp` 第 3/8 页；`snap-specs` 第 2/5 页，该页注明只是一般指引） |
| 外形 | 按键垫 85.80 × 48.60 mm，穹顶片 86.75 × 52.3 mm（`kdk-dim` 第 1、4 页）；整块键盘板的外形：不适用（PCB，不含） | 穹顶：Dim. A（Ø）8.5 mm，Dim. B 1.70 mm，Dim. C（高）0.61 mm，Dim. D 7.06 mm，Dim. E 3.30 mm，Dim. X（dome cavity）7.75 mm（`snap-f08400` 第 1/2 页）；整块键盘的外形：不适用（PCB，不含） |
| **键盘组件的总厚** | **板面以上 4.5 mm**（计算，见下）；另加 kyto 键盘板的板厚与背面器件，属 PCB（不含）；前盖顶面在板面以上 2.0 mm 加前盖厚度（计算，前盖属键帽与按键机构，不含） | **板面以上：穹顶高 0.61 mm（标称）加胶带厚与面膜厚**；胶带厚：未知（页面没写）；面膜厚：未知（定制件，由设计定）；另加 kyto 键盘板的板厚与背面器件，属 PCB（不含） |
| 安装方式与所需空间 | 不适用（PCB 与外壳，不含）；按键垫的底板 0.70 mm 被前盖压住，前盖与板之间的间距须为 2.0 mm（计算，见下） | 不适用（PCB、面膜与外壳，不含） |

计算与按图读（不进上表的标称）：

- **穹顶片的厚度（补充甲、乙）**：0.5 mm，按图读（3D 模型）：`kdk-sheet-step` 的全部坐标点 z 只有 0 与 0.5 两层（556 个点），即一块 0.5 mm 的平板，穹顶的拱高没有建模；尺寸图第 4 页只给平面尺寸，没有厚度。
- **按键件在板面以上的高度（补充甲、乙）**：制造商封装 `kdk-fp` 把穹顶片模型放在 z = 0（`:7764–7766`），把按键垫模型的原点放在 z = 2（`:7775–7777`）；按键垫模型有 z = 0、−0.7、−1.5 与 2.5 几层，与尺寸图的底板顶面、底板底面（0.70）、凸点底面（再 0.80）与键露出 2.50 相合（按图读（3D 模型），`kdk-pad-step`；另有 z = 2.55 一层（点数仅次于 2.5）、z = 2.25 一层与少数点在 2.625、2.75，见[补充的两值并存](#补充的两值并存与资料中的不一致)）。由此凸点底面在板面以上 2 − 1.5 = 0.5 mm，正落在穹顶片顶面；底板顶面在 2.0 mm；键顶在 2 + 2.5 = 4.5 mm（计算；输入为封装的偏移与尺寸图的 2.50，按图读的模型坐标只作核对）。即 0.5 + 4.00 = 4.5 mm（穹顶片按图读 0.5 加尺寸图的总高 4.00）。
- **键距对照（补充甲、乙）**：研究推算的横握拇指 QWERTY 键距约 11.0–12.8 mm（`koine@cc07ab38:docs/research/kyto-target/k-keyboard.md:159`，研究推算）；按键件的常规键距 6.6 × 7.9 mm（标称），约为其 0.52–0.60 倍（计算，按水平键距 6.6 ÷ 12.8 与 6.6 ÷ 11.0；输入之一为研究推算，只作推理）。合不合拇指交 `kyto/0.1/M00/T01`（第 160 批）。
- **补充丙的键距约束**：穹顶 Ø8.5 mm 小于研究推算的下限 11.0 mm（推理，以研究推算为输入）；标准 PNP-08 每颗穹顶在 12.70 mm 的胶带方块上，方块不重叠时相邻穹顶的中心距至少 12.70 mm（推理，由胶带方块边长推出；胶带能否修剪或交叠，页面没写，未知），在研究推算 11.0–12.8 mm 的上端；改用 6 mm 或 7 mm 穹顶与标准片 PNP-06、PNP-07 时方块都是 9.53 mm（`snap-pnp` 第 3/8 页），键距至少 9.53 mm（推理）；用定制阵列片可不受这一约束，它是定制件、不算开模（第 162 批，P08）。Dim. B、D、E 在零件页上只以图中的字母标出所指（X 写作 dome cavity），本节不解读，只作参照。
- **补充丙的已知叠层**：板面以上 ≥0.61 mm（穹顶高，标称），缺胶带与面膜两项，是下限，总厚不能算出。按同层比：触点层是 Snaptron 穹顶 0.61 mm（标称）对补充甲、乙的穹顶片 0.5 mm（按图读（3D 模型））与原提案分立方案的开关高 1.5 mm（标称，`skqg-cat` Drawing No.1）；上层是面膜（未知）对 KeebDeck 按键垫的总高 4.00 mm（标称，`kdk-dim` 第 2 页）与分立方案的键帽层（不含）。能否比补充甲、乙（板面以上 4.5 mm，计算）与横握形态提案的分立键盘叠层（“键盘板 1.2 + 开关 1.5 + 键帽层 2.5 = 5.2 mm”，其中板面以上 1.5 + 2.5 = 4.0 mm 为计算，`koine@cc07ab38:docs/proposals/kyto-form-landscape.md:117`）更薄，取决于面膜加胶带的厚度：薄于 3.89 mm 时比补充甲、乙薄，薄于 3.39 mm 时也比该叠层薄（计算：4.5 − 0.61、4.0 − 0.61）；面膜与胶带的厚度未知，现在不能断定，要等面膜设计。

#### 补充的接口连接器（P27）

三个候选：不适用（键盘矩阵与 PCB 不在本任务，见不含）；按键件本身没有连接器，触点在 kyto 的键盘板上。

#### 补充的 krepi 配合项（P28）

引用 P15–P22，不另写（R26）：

| 项 | 补充甲 | 补充乙 | 补充丙 |
| --- | --- | --- | --- |
| 接口（P15） | RP1 xHCI 上的 USB HID（全速） | RP1 的 I²C 加一根 RP1 GPIO 中断 | 同补充甲 |
| 端口与总线（P16–P18） | USB 3.0 口的 USB 2.0 线对或一级集线器的一口 | 不占根口；地址 0x34（固定），至 1 MHz；引脚 3–4 根 | 同补充甲 |
| 驱动（P19、P22） | xHCI、集线器与启动协议键盘（krepi 0.2）；产品键盘驱动（报告协议） | RP1 I²C 与 GPIO 中断、TCA8418 设备驱动、键号到用法码的配置（随另排的矩阵） | 同补充甲 |
| 固件（P10） | kyto 自写（决策 7） | 无 | kyto 自写（决策 7） |
| ADR-0049 决策 5 | 在内 | 在内 | 在内 |

### 补充内的比较

起草建议，供 D5 取舍（CP-4），不是决定；原提案的[推荐默认](#推荐默认)不因本节而改，D5 的选型 ADR 在原提案与本节的全部候选中选定。本节与原提案三个候选的比较：

| 维度 | 补充甲 | 补充乙 | 补充丙 | 原提案：分立 USB | 原提案：分立 I²C | 原提案：模组 |
| --- | --- | --- | --- | --- | --- | --- |
| 按键件（P08） | KeebDeck Keyboard（按键垫加穹顶片） | 同左 | Snaptron F08400 穹顶（标准 Peel-N-Place 片）加定制面膜 | Alps SKQGABE010 贴片轻触开关 | 同左 | KeebDeck Keyboard（同补充甲） |
| 键盘组件的总厚（P26） | 板面以上 4.5 mm（计算）加板厚 | 同左 | 穹顶高 0.61 mm（标称）加胶带厚、面膜厚（未知）与板厚；板面以上 ≥0.61 mm 是下限 | 开关高 1.5 +0.2/−0.1 mm（标称）加键帽层与板厚（键帽层属不含） | 同左 | 自主板底面起：到前板顶面 5.2 mm、到键顶 6.1 mm（含主板 1.6 mm；板面以上 4.5 mm，同补充甲）（计算，见下注；原提案写未知） |
| 键帽 | 按键垫即键帽，现成 | 同左 | 面膜，定制 | 要另做键帽与按键机构（不含） | 同左 | 同补充甲 |
| 按键的力、行程、寿命 | 未知（留到样件实测 K02、K10） | 同左 | 400 g ±10 %（计算约 3.92 N）；行程未知；寿命 up to 5,000,000，判定条件未知 | 1.57 ± 0.49 N，0.25 mm，1,000,000 次（带判定条件） | 同左 | 未知 |
| 键数与布局 | 69 键，布局已定 | 同左 | 由 kyto 的布局定（不含） | 由以后的布局定 | 同左 | 同补充甲 |
| 键距 | 6.6 × 7.9 mm（标称）；合不合拇指交 `kyto/0.1/M00/T01` | 同左 | 由布局定；取 F08400 与 PNP-08 时 ≥12.70 mm，6 mm、7 mm 穹顶配 PNP-06、PNP-07 时 ≥9.53 mm（推理） | 由以后的布局定 | 同左 | 同补充甲 |
| krino 各键（D1 的细化） | 8 项要 Shift，选区要 Shift 加方向 | 同左 | 由 kyto 的键位定，可照意见安排 | 留给 D5 一并核对 | 同左 | 同左 |
| 扫描路径与决策 5 | 路径一，在内 | 路径二甲，在内；要另排矩阵 | 路径一，在内 | 路径一，在内 | 路径二甲，在内 | 路径一或二乙，在内（见下注） |
| 开模或定制（R23） | 不须 | 不须 | 不须开模；面膜定制（第 160 批读法）；定制阵列片也是定制件、不算开模（第 162 批） | 不须（键帽另计） | 同左 | 不须 |
| 停止键独立线 | 可由键盘板加（改用逐键封装） | 同左 | 可由键盘板加 | 可由键盘板加 | 同左 | 不能 |
| 功耗（P14） | 同分立 USB | 同分立 I²C | 同分立 USB | RP2040 的用例值（键盘运行时未知） | 待机 3 µA 或 10 µA | 未知 |
| 能否不做 PCB 就接开发板（P25） | 否 | 否 | 否（另要面膜） | 否 | 否 | 能（补货之后） |
| CP-2（P23） | 按键件有货，库存 151（2026-12-08） | 同左 | 穹顶未找到公开渠道（2026-12-10，R25 的延伸）；面膜没有渠道（定制件） | 开关与 RP2040 有货（2026-11-14） | 开关与 TCA8418 有货（2026-11-14） | 缺货（2026-11-14；2026-12-08 仍缺货，见下注） |

寿命一行：判定条件不明的不跨制造商比较（R04），只照写各自的数值。

**对原提案模组（KeebDeck Basic）的注。** 第 160 批定下 KeebDeck Basic 不再作本节的候选；初稿为它补写的总厚与按 ADR-0049 的核对并在这里，原提案模组的各格不改：

- **总厚**：主板与前板的板厚都是 1.6 mm（`kd-pcb:6`；`kd-face:6`，设计文件字段，同原提案）；前板模型放在主板面以上 z = 2（`kd-pcb:1909–1911`），与按键垫的底板顶面同高；四个螺柱的 3D 模型为 `SMDNut_M2.0_H2.0mm`（`kd-pcb:1661`、`:4602`、`:7229`、`:12969`，模型名中的 H2.0 是推理，不是标称）。计算：到前板顶面 1.6 + 2.0 + 1.6 = 5.2 mm；到键顶 1.6 + 4.5 = 6.1 mm（4.5 mm 见补充甲、乙的计算），键高出前板 6.1 − 5.2 = 0.9 mm。控制器、稳压器与 USB-C 插座都在主板的正面（与按键件同侧），背面只有未装的 Boot 按钮位、Qwiic 座位与测试点（`kd-pcb:2418`、`:6027`、`:10155`、`:43744`、`:43932`）；USB-C 插座的高度与是否伸出板外、螺钉头的高度：未知（制造商没写）。原提案写整体厚度“未知（制造商没给）”（P26），5.2 与 6.1 mm 是由设计文件算出的值，不是制造商给的标称；横握形态提案原取的包络 8.0 mm（`koine@cc07ab38:docs/proposals/kyto-form-landscape.md:117`）可按此重算，属该任务。
- **按 ADR-0049 决策 5 的核对**：路径一（RP1 xHCI 上的 USB HID）在内；路径二乙（换 kyto 固件后经测试点的 I²C）没有中断线，即决策 5 的“没有中断线时的 I²C 轮询”，在内（原提案按后备写作可行）；原提案 P16 中“接 DWC2 为代价”按决策 5 不适用；停止键不能单独接线（原提案模组的 P05），决策 5 的独立停止线对它不适用。随附 QMK 在键盘一侧解析 FN 层，与目标不同，是代价（同原提案）。
- **渠道**：Lectronz 的 KeebDeck Basic 页 2026-12-08 重取仍缺货（JSON-LD 7.0 欧元，同页按美国显示 7.61 美元，`cp2-kdb-1208:123`、`:153`），自 2026-11-14 起两次查询都缺货。

**起草建议：补充丙（Snaptron F08400 加定制面膜，扫描件 RP2040），D5 的选型 ADR 若取它，引入 RP2040。**

- **理由**：
  1. 第 107 批“可能更薄”的一问：同层比，补充丙的穹顶高 0.61 mm（标称）与补充甲、乙的穹顶片 0.5 mm（按图读）相近，上层是面膜对按键垫的 4.00 mm（标称）。面膜加胶带薄于 3.89 mm 时，补充丙比补充甲、乙（板面以上 4.5 mm）薄；薄于 3.39 mm 时，也比横握形态提案的分立叠层（板面以上 4.0 mm）薄（计算：4.5 − 0.61、4.0 − 0.61，P26）；补充丙是本节唯一可能比两者都薄的做法（推理）。面膜与胶带的厚度未知，现在不能断定。
  2. 穹顶的力、寿命、触点抖动与电气额定都有制造商页面的值（P08、P11、P14）；补充甲、乙的穹顶这些都未知。
  3. 键距与布局由 kyto 定：穹顶直径小于研究推算的拇指键距下限（推理），不受 KeebDeck 6.6 mm 键距的限制；krino 所列的键可放在基本层并照意见印字（[krino 各键](#补充的-krino-各键核对)）。
  4. 不开模：穹顶与标准片是目录件，面膜的印刷与模切按第 160 批不算开模（R23）；默认取标准片；键距更小时改用的定制阵列片按第 162 批也不算开模。
  5. 扫描件与原提案的推荐默认相同（RP2040，路径一，在 ADR-0049 决策 5 之内；独立停止线可由键盘板加），选型 ADR 若在两者之间改选，只换按键件。
- **代价**：
  - 面膜是定制件，没有渠道，印刷与模切的供方未定，本任务不询价（CP-4）；穹顶没有公开的价格与库存，要经制造商联系页下单，CP-2 照 R25 的“未找到公开渠道”写属起草的延伸，选型 ADR 可以不认（P23）。
  - 键位表、面膜设计与键盘板都归不含的部分（「键帽与按键机构」「屏幕与键盘模块原型」），本候选在它们完成之前没有键数与键距；样件要等面膜与键盘板，比补充甲晚（P25）。
  - 穹顶行程未知（P08）；力 400 g ±10 %，计算约 3.92 N，是三个零件页中最重的一档（系列页另有同直径的 150–320 g 各档）；手感不在本节判断，留到样件实测（K02、K10）。
  - 标准 PNP-08 的胶带方块使键距至少 12.70 mm（推理），在研究推算 11.0–12.8 mm 的上端；更小的键距可改用 6 mm 或 7 mm 穹顶与 PNP-06、PNP-07（方块都是 9.53 mm），再小要定制阵列片，它是定制件，供方与价格未询（CP-4；第 162 批不算开模）。
  - 寿命只写 “up to 5,000,000”，没有判定条件；规格页注明所列只是一般指引，单件规格要来电取得（P02）。
  - 其余同原提案推荐默认的代价（固件由 kyto 自写、写入须负责人逐次授权；USB 根口要一级集线器；启动协议下厂商页键与 Fn 层不可用）。
- **改选的条件**：
  - 负责人不愿在原型阶段引入定制面膜，或要尽早有现成的穹顶片样件（不等面膜与键位设计），且 `kyto/0.1/M00/T01` 的纸模与横握形态 ADR 判定 6.6 mm 键距可用时，改为补充甲（按键件有货，P23）。
  - C19 不给键盘留根口、不加集线器，或负责人不愿在嵌入式固件的逐项 ADR 之前定下键盘控制器时，补充丙的扫描件改为 TCA8418（矩阵由 kyto 排在 8 × 10 之内，推理）；要现成按键件时改为补充乙（要另排矩阵，P09）。
  - 横握形态 ADR 定的键距小于 12.70 mm 时，标准 PNP-08 排不进（推理）：补充丙改用 6 mm 的 F06085–F06180 配标准片 PNP-06，或 7 mm 的 F07 各档配标准片 PNP-07（方块都是 9.53 mm，`snap-f` 第 4/10 页、`snap-pnp` 第 3/8 页，目录件）；键距小于 9.53 mm 时改用定制阵列片（定制件，第 162 批不算开模）；不愿再加这一定制件时，改为补充甲（键距可用时）或原提案的分立方案。
  - 负责人要更轻的按键力时，同候选内改取同直径、无凹点的 F08150、F08210、F08260 或 F08320（150–320 g，高 0.43–0.56 mm，寿命都写 up to 5,000,000，`snap-f` 第 4–5/10 页），仍用 PNP-08；F12200（200 g）直径 12 mm、标准片方块 19.05 mm，F06300 的寿命只写 up to 10,000，都不作这一改选。
  - 负责人要公开的行程或标称交期时，同候选内改用 Nicomatic Switch’Air 8.4 mm 四腿穹顶（规格书写不带凹点的总行程 0.37–0.45 mm、“Lead time: 24 - 48H”，寿命列在按 ASTM F2592-16 的资格试验之下，`nico-sa-ds` 第 2–3 页）；它的包装只有散装、管装或卷带，没有标准的粘贴阵列片，固定方式要另定（定制要另询，CP-4）。
  - 负责人要带判定条件的寿命，或面膜与穹顶的渠道都落实不了时，回到原提案的分立方案（原提案的推荐默认）。
- **受影响的判据**：D5（选定的候选、样件清单与引入的微控制器）；D3 的 P25、P26（「键帽与按键机构」与横握形态任务的输入）；D6 中 Keyboard 一行的横握部分。

**交负责人的事**：无。初稿续作交回时的一题（定制的穹顶阵列片，即 Snaptron 的 “Custom Peel-N-Place™ array sheets”、预装穹顶的聚酯载片加压敏胶，是否与面膜同读）已由负责人第 162 批定：与面膜同读，不算 ADR-0041 决策 26 的“开模”。

### 补充的出处

初稿新下的副本在项目组工件目录 `kyto/0.1-e00-t01/sources/` 下的四个目录：`solderparty-keebdeck-20261208/`（说明页、渠道页、店铺页与 GitHub API 的三份 JSON）、`solderparty-keebdeck-keyboard-hw-f1c074c-20261208/`（键盘件仓库提交 `f1c074c` 的封装、符号与两个 3D 模型）、`solderparty-bb-keyboards-20261208/` 与 `dome-scan-20261208/`（所查的范围）；续作加两个目录：`dome-owner-20261208/`（负责人所存的 Snaptron 页面）与 `nicomatic-20261210/`（Nicomatic 官网的页面与规格书）。各目录有 `ACCESS.tsv`（链接、取得或存页时刻、HTTP 状态或存页者、文件名、用途）与 `SHA256SUMS`，未执行。原提案的 id（`kd-*`、`kdk-*`、`rp2040-ds`、`tca8418-ds`、`usb-hid-1.11`、`cm5-ds`、`rp1-periph`、`skqg-cat` 等）沿用原提案的[出处](#出处)，SHA-256 不变；其中 `kd-kbd` 与 2026-12-08 重取的 `www_solder_party_docs_keebdeck_keyboard.html` 逐字节相同（SHA-256 `af9d3883cb50058a520aa31d706b3875b88c94369ced947e3e804e25caedb955`）。

#### 补充的候选资料

| id | 类别 | 标题与版本 | 链接 | 取页或存页时间 | 本地副本 | SHA-256 |
| --- | --- | --- | --- | --- | --- | --- |
| `kdk-fp` | 制造商（设计文件） | KiCad 封装 `Keyboard_6R13C.kicad_mod`：焊盘名 R0–R5、C0–C12，3D 模型的偏移（:7764–7777）；`solderparty/keebdeck_keyboard_hw@f1c074c:KiCad/KeebDeck_Keyboard.pretty/Keyboard_6R13C.kicad_mod`；无版本字段 | https://raw.githubusercontent.com/solderparty/keebdeck_keyboard_hw/f1c074c47aa48d2eb584dad2ddad2a90ab6b86ed/KiCad/KeebDeck_Keyboard.pretty/Keyboard_6R13C.kicad_mod | 2026-12-08 19:13:01 UTC | `solderparty-keebdeck-keyboard-hw-f1c074c-20261208/Keyboard_6R13C.kicad_mod` | `fe380478b34272e728cb7a11e65da7a6d5a0d1dabf7be1878f3ebb361ac767ce` |
| `kdk-sym` | 制造商（设计文件） | KiCad 符号库 `KeebDeck_Keyboard.kicad_sym`（`Keyboard_6R13C` 的引脚 R0–R5、C0–C12）；`solderparty/keebdeck_keyboard_hw@f1c074c:KiCad/KeebDeck_Keyboard.kicad_sym` | https://raw.githubusercontent.com/solderparty/keebdeck_keyboard_hw/f1c074c47aa48d2eb584dad2ddad2a90ab6b86ed/KiCad/KeebDeck_Keyboard.kicad_sym | 2026-12-08 19:13:02 UTC | `solderparty-keebdeck-keyboard-hw-f1c074c-20261208/KeebDeck_Keyboard.kicad_sym` | `da88a69d8af97742dc1dd2d485b72e39ccabcaf3b314fdb1d60458296bd45ef6` |
| `kdk-sheet-step` | 制造商（3D 模型；只作按图读） | 穹顶片模型 `dome_sheet_6x13.step`（STEP AP214，头部时间戳 2025-08-30，单位 mm）；`solderparty/keebdeck_keyboard_hw@f1c074c:KiCad/KeebDeck_Keyboard.3dshapes/dome_sheet_6x13.step` | https://raw.githubusercontent.com/solderparty/keebdeck_keyboard_hw/f1c074c47aa48d2eb584dad2ddad2a90ab6b86ed/KiCad/KeebDeck_Keyboard.3dshapes/dome_sheet_6x13.step | 2026-12-08 19:13:00 UTC | `solderparty-keebdeck-keyboard-hw-f1c074c-20261208/dome_sheet_6x13.step` | `8cf98525071a660bf837cf308575ffde49f1c674d17e12a606044ca9f23b4aca` |
| `kdk-pad-step` | 制造商（3D 模型；只作按图读） | 按键垫模型 `keyboard_6x13.step`（单位 mm）；`solderparty/keebdeck_keyboard_hw@f1c074c:KiCad/KeebDeck_Keyboard.3dshapes/keyboard_6x13.step` | https://raw.githubusercontent.com/solderparty/keebdeck_keyboard_hw/f1c074c47aa48d2eb584dad2ddad2a90ab6b86ed/KiCad/KeebDeck_Keyboard.3dshapes/keyboard_6x13.step | 2026-12-08 19:13:01 UTC | `solderparty-keebdeck-keyboard-hw-f1c074c-20261208/keyboard_6x13.step` | `58d9727e2acb84bfcc2cd871a965b72927cacf36d190699e7d7e010f0cfb6b02` |
| `kdk-commits` | 制造商（仓库元数据） | GitHub REST API：`keebdeck_keyboard_hw` 最近 5 个提交，最新为 `f1c074c`（2025-11-11） | https://api.github.com/repos/solderparty/keebdeck_keyboard_hw/commits?per_page=5 | 2026-12-08 19:11:23 UTC | `solderparty-keebdeck-20261208/api_github_com_repos_solderparty_keebdeck_keyboard_hw_commits_per_page_5.json` | `44b367a29916e32c71cb1e4053583595b878fded1ea35219fbbc3316e1186eb5` |
| `kdk-tree` | 制造商（仓库元数据） | GitHub REST API：`keebdeck_keyboard_hw` 的 main 文件树（4×11、4×12、5×11、6x13 四种尺寸的模型与封装） | https://api.github.com/repos/solderparty/keebdeck_keyboard_hw/git/trees/main?recursive=1 | 2026-12-08 19:11:23 UTC | `solderparty-keebdeck-20261208/api_github_com_repos_solderparty_keebdeck_keyboard_hw_git_trees_main_recursive_1.json` | `77bc8aeae550730e1c3217db96153a98096c49267d11def63ee948fc2bde71f2` |
| `kd-showcase` | 制造商 | KeebDeck Keyboard 的 Community Showcase 页（HTML）；只用于所查的范围 | https://www.solder.party/docs/keebdeck/keyboard/showcase/ | 2026-12-08 19:11:21 UTC | `solderparty-keebdeck-20261208/www_solder_party_docs_keebdeck_keyboard_showcase.html` | `f2f8f5f0b31db19933fb51197ff145e080d8916bc7705b64bb6e2bdd8e88ef7b` |
| `snap-f` | 制造商（网页，负责人存页） | Snaptron，F-Series Tactile Domes 系列页（Safari 打印的 PDF；PDF 共 9 页，页脚印“第 n/10 页”，本节按页脚写；料号表在第 3–6/10 页） | https://www.snaptron.com/products/standard-domes/f-series/ | 负责人存页，2026-12-10 00:55:23（America/Los_Angeles，PDF 的创建时间） | `dome-owner-20261208/F-Series Tactile Domes \| Four-Legged Metal Domes \| Snaptron.pdf` | `0f937a52769bace44a1a187fbae7cf3e917e46fda53f3ab635666277cb8a41d4` |
| `snap-f06300` | 制造商（网页，负责人存页） | Snaptron，零件页 F06300（2 页，第 1/2 页为图与参数表） | https://www.snaptron.com/part-number/f06300/ | 负责人存页，2026-12-10 00:55:45（同上） | `dome-owner-20261208/F06300 - Snaptron.pdf` | `72fbb754b94570cbf4ba2f52c62daa96d9d5f2db2709a548dd33f49e070505f5` |
| `snap-f08400` | 制造商（网页，负责人存页） | Snaptron，零件页 F08400（2 页，第 1/2 页为图与参数表） | https://www.snaptron.com/part-number/f08400/ | 负责人存页，2026-12-10 00:55:35（同上） | `dome-owner-20261208/F08400 - Snaptron.pdf` | `d51286fb92661a3c56f2800f4f6772eddbe68ae50de9ea1218a76b8c5f601881` |
| `snap-f12200` | 制造商（网页，负责人存页） | Snaptron，零件页 F12200（2 页，第 1/2 页为图与参数表） | https://www.snaptron.com/part-number/f12200/ | 负责人存页，2026-12-10 00:55:54（同上） | `dome-owner-20261208/F12200 - Snaptron.pdf` | `4066f08888b1040fb9c3613d1986388c8295fd35e19fb09226d1109864cb0328` |
| `snap-specs` | 制造商（网页，负责人存页） | Snaptron，Metal Dome Arrays 的 Specs 页（5 页：第 1/5 页 Typical Dome Specifications，第 2/5 页 Typical Peel-N-Place Part Tolerances 与“只是一般指引”的注） | https://www.snaptron.com/products/dome-arrays/specs/ | 负责人存页，2026-12-10 00:56:07（同上） | `dome-owner-20261208/Specs - Snaptron.pdf` | `22b320e9024ff21a057dd8d5bcc35fea0dbb64e2268941afaf4a06a2290bee04` |
| `snap-pnp` | 制造商（网页，负责人存页） | Snaptron，Standard Metal Dome Arrays 页（8 页；第 2/8 页选中 Four-Legged 一栏，第 3/8 页为标准 Peel-N-Place 片的表，第 4/8 页为料号说明） | https://www.snaptron.com/products/dome-arrays/standard-dome-arrays/ | 负责人存页，2026-12-10 00:56:20（同上） | `dome-owner-20261208/Standard Metal Dome Switch Arrays by Snaptron \| Order Today.pdf` | `c437d0c9df4a06ba2d99d152d0ace6eb9701a8c83644894a9dbfd80a33d4e2ba` |

#### 补充所查范围的页面

只用于所查的范围与不取的理由，不作候选的参数出处。

| id | 类别 | 页面 | 链接 | 取页时间（UTC），HTTP | 本地副本 | SHA-256 |
| --- | --- | --- | --- | --- | --- | --- |
| `sp-bbq20` | 制造商 | Solder Party BBQ20KBD 说明页 | https://www.solder.party/docs/bbq20kbd/ | 2026-12-08 19:12:01，200 | `solderparty-bb-keyboards-20261208/www_solder_party_docs_bbq20kbd.html` | `db1333aca3aed65832561be082697b7f5c7f49a4fb6d0ca0079f71a8f33ed73b` |
| `sp-pmod` | 制造商 | Solder Party Keyboard PMOD 说明页 | https://www.solder.party/docs/keyboard-pmod/ | 2026-12-08 19:11:59，200 | `solderparty-bb-keyboards-20261208/www_solder_party_docs_keyboard-pmod.html` | `92ed677b6fc458231ba32cddd52348852b99e16920022c63c7b1e27d1ae129e2` |
| `sp-fw2` | 制造商 | Solder Party Keyboard FeatherWing Revision 2 说明页 | https://www.solder.party/docs/keyboard-featherwing/rev2/ | 2026-12-08 19:12:00，200 | `solderparty-bb-keyboards-20261208/www_solder_party_docs_keyboard-featherwing_rev2.html` | `c7b21368dbff64adfca3775bebfea3ec00bcfc33629a653926c7bcbc26b3d669` |
| `lectronz-store` | 渠道（制造商在 Lectronz 的店铺页） | Solder Party 店铺的商品列表（键盘类只有 BB Q20 键盘、KeebDeck Basic 与 KeebDeck Keyboard） | https://lectronz.com/stores/solderparty | 2026-12-08 19:11:04，200 | `solderparty-keebdeck-20261208/lectronz_com_stores_solderparty.html` | `3100e12821898b56d671d84e4ed9185217d7086946c234a7af27fc7858f84f27` |
| `lilygo-tkb` | 制造商（自营商店） | LILYGO T-Keyboard 产品页 | https://lilygo.cc/products/t-keyboard | 2026-12-08 19:12:21，200 | `dome-scan-20261208/lilygo_cc_products_t-keyboard.html` | `4fd2972d1166ff1ef55cd5a296a3dbbb35fbb0756ccad7cc6195c7d956e18dfd` |
| `cwpi-picocalc` | 制造商 | ClockworkPi PicoCalc 产品页 | https://www.clockworkpi.com/picocalc | 2026-12-08 19:12:22，200 | `dome-scan-20261208/www_clockworkpi_com_picocalc.html` | `e14d96068349e5049e261d648b04d140b0c5b1bfcf7cf5ce9b72160e159f838f` |
| `m5-cardkb` | 制造商 | M5Stack Unit CardKB v1.1 文档页（SKU U035-B） | https://docs.m5stack.com/en/unit/cardkb_1.1 | 2026-12-08 19:12:21，200 | `dome-scan-20261208/docs_m5stack_com_en_unit_cardkb_1_1.html` | `50cef68746722e422b8142420573a7fd7a8c375b5bf9ac3c71e0b270ed98ca2f` |
| `nicomatic-domes` | 制造商（新闻页，不是规格书） | Nicomatic，“Our domes enhance user experience”；页末 “Discover our domes” 链接到 `nico-family` | https://www.nicomatic.com/company/newsroom/our-domes-enhance-user-experience | 2026-12-08 19:14:46，200 | `dome-scan-20261208/www_nicomatic_com_company_newsroom_our-domes-enhance-user-experience.html` | `9e2ea5e107eddacffb241cdde4990e86c52cd2d46de912b723252cc818a4549e` |
| `nico-family` | 制造商 | Nicomatic，Switch’Air™ 4 legged domes 产品页（列出公开的规格书与图纸 PDF） | https://configurator.nicomatic.com/family/115 | 2026-12-10 09:05:38，200 | `nicomatic-20261210/configurator_nicomatic_com_family_115.html` | `099332458745723d6c5adf1a822be2c60fdf98684b3d8a12e29dd0e1c1349b9c` |
| `nico-sa-ds` | 制造商 | Nicomatic，Switch’Air domes datasheet（3 页；第 2 页 main features 与 part numbering，第 3 页 product specifications）；文件上没有印日期，链接路径中为 2025-03 | https://configurator.nicomatic.com/sites/default/files/library/2025-03/Switch%27Air%20domes%20datasheet.pdf | 2026-12-10 09:05:49，200 | `nicomatic-20261210/SwitchAir_domes_datasheet.pdf` | `fc7a38abec9bad025877cf6a857506c4e0cf83b66738ca5f1e8ea2f3b439c064` |
| `nico-n84` | 制造商 | Nicomatic，图纸 N8.4-4L(-D)-XXX-YY（Switch’air™ Dome Ø8.4mm 4legs，1 页，日期 13/04/22，Ind w） | https://configurator.nicomatic.com/sites/default/files/library/2022-05/N8.4-4L-%28D%29-XXX-YY_cl.PDF | 2026-12-10 09:05:51，200 | `nicomatic-20261210/N8.4-4L-D-XXX-YY_cl.PDF` | `bb03f791fbc0d99f83c9c626305d0da79fdb0999a23cb3a1bf955dab0729db28` |
| `dome-scan` 的访问记录 | — | Snaptron 首页、C&K 的 metal domes 页与 DigiKey 的分类页返回 403；M5Stack CardKB2 在所试的地址返回 404；Nicomatic 的一个猜测地址返回 404；都照记，没有换手段重试 | `dome-scan-20261208/ACCESS.tsv` | 2026-12-08 19:12–19:15 | `dome-scan-20261208/` | 见该目录的 `SHA256SUMS` |
| `nicomatic-20261210` 的其余文件 | — | Nicomatic 的 resources 页与站点地图（站点地图没有产品页，只有穹顶的新闻页）；与 `nico-n84` 同列的 N6、N12.2 图纸一并存下，本节没有引用 | `nicomatic-20261210/ACCESS.tsv` | 2026-12-10 09:05 | `nicomatic-20261210/` | 见该目录的 `SHA256SUMS` |

#### 补充的渠道页面

| id | 类别 | 页面 | 链接 | 取页时间（UTC） | 本地副本 | SHA-256 |
| --- | --- | --- | --- | --- | --- | --- |
| `cp2-kdk-1208` | 渠道（Lectronz，卖家 Solder Party） | KeebDeck Keyboard | https://lectronz.com/products/keebdeck-keyboard | 2026-12-08 19:11:02 | `solderparty-keebdeck-20261208/lectronz_com_products_keebdeck-keyboard.html` | `864171da0ada52fba440af864d397e087c0f4e88278b461826738bb4482757c5` |
| `cp2-kdb-1208` | 渠道（同上；只用于对原提案模组的注与两值并存一行） | KeebDeck Basic | https://lectronz.com/products/keebdeck-basic | 2026-12-08 19:11:03 | `solderparty-keebdeck-20261208/lectronz_com_products_keebdeck-basic.html` | `84dd344362963bc13db2261bfacaab3aa14ab65c34e394a42dc320289c681f49` |

#### 补充所引的本仓库记录与项目组工件

| id 或位置 | 内容 | 版本 |
| --- | --- | --- |
| [`plans/kyto-0.1.md`](../../plans/kyto-0.1.md) | 任务行（:109，D1 的补充一句）；CP-1–CP-4（:38–41） | `cc07ab38` |
| [横握重做的计划变更记录](../../progress/history/kyto/2026-11-23-landscape-redo-plan-change.md) | 会话推出 1 的“补充的形式”（:68）；会话推出 2（:70–73），其中候选的计数（:71）与读法的改读（:72）；横握形态任务的键盘取本节的候选（:76） | `cc07ab38` |
| [ADR-0049](../decisions/0049-krepi-display-input-connections.md) | 后续变更：集线器驱动写定在 0.2（:21）；决策 5 的输入路径一句（:61）；DWC2 作键盘口不在决策 5 之内（:110） | `cc07ab38` |
| [ADR-0050](../decisions/0050-kyto-dwc2-device-port.md) | 决策 1、2（:44–51） | `cc07ab38` |
| [ADR-0041](../decisions/0041-kyto-long-term-plan.md) | 决策 26：1.0 之前不开模，键帽与按键垫同（:176）；DB20（:268）；DB27（:272） | `cc07ab38` |
| [ADR-0087](../decisions/0087-krino-project.md) | 决策 30：键盘意见在 ADR 合入后由 krino 项目会话交 kyto 项目会话，键盘只需 ASCII 高效（:153） | `cb63d7c9` |
| [`plans/kyto-target-scope.md`](../../plans/kyto-target-scope.md) | K02 按键开关：类型、寿命与手感（:157；版本表 :710，横握 0.2 样件实测）；K10 键盘的测量与验证（:165；版本表 :718，横握 0.2 手感与抖动） | `cb63d7c9` |
| [`docs/research/kyto-target/k-keyboard.md`](../research/kyto-target/k-keyboard.md) | 研究推算的键距（:159）；研究的推算不作标称出处 | `cc07ab38` |
| [`docs/proposals/kyto-form-landscape.md`](kyto-form-landscape.md) | 键区叠层的设计值与 KeebDeck 的包络（:117） | `cc07ab38` |
| 本提案 | 前提、原提案三个候选的 D1–D3 与出处（本节以“同原提案”引用的各格） | `cc07ab38` |
| `dec-25-162` | 项目组工件目录 `kyto/0.1-line/decisions.md`：第 25 批（:196）、第 104 批（:1118–1120）、第 107 批（:1161、:1167）、第 108 批（:1176）、第 159 批（:1748–1749）、第 160 批（:1757–1760）、第 161 批（:1768）、第 162 批（:1777）；不入库 | 2026-12-10 09:44（America/Los_Angeles）修改的文件，SHA-256 `8f683afad18259e8d48d43c6733ae77f22775d5f3963dda5e67269e3313269ed`（之后追加的批不改所列各行） |
| 回答文件 | 项目组工件目录 `kyto/0.1-line/owner-answers/owner-answers-kyto-159.json`（第 159 批，作答不晚于 2026-12-08T19:00:33Z）、`owner-answers-kyto-160.json`（第 160 批，作答不晚于 2026-12-08T19:30:53Z）、`owner-answers-kyto-161.json`（第 161 批，作答不晚于 2026-12-10T03:30:00Z）、`owner-answers-kyto-162.json`（第 162 批，作答不晚于 2026-12-10T17:44:16Z）；不入库 | SHA-256 依次为 `d934ebbeeaf2afaec1a230b8e03963d6d9ebe32fbb74fb68a773f3a0c92d13f2`、`9f40d85729788dc4d73fa0df6b523bf449e17dd38c8400beb1f487b7ffd23ca3`、`a06473b20fad9ce646cc4b2d44e85268b065be8f1cb93e8d66c723b81329e976`、`d7d7c08334477a5d1de028f80ea0e53b3b077aa5a2045b6f58b566710ff24c2b` |
| krino 的键盘意见 | 项目组工件目录 `kyto/0.1-line/notices/2026-12-10-krino-founded-keyboard-input.md`（krino 项目会话按 ADR-0087 决策 30 交来的意见要点）；不入库 | SHA-256 `4b69589889a819ae6b2ca8daac64e7bdd97b2de33a153d73e4ddbe52ac387b73` |

## 出处

本地副本都在项目组工件目录 `kyto/0.1-e00-t01/sources/` 下（平台资料中 `cm5-ds`、`rp1-periph`、`linux-cm5-dts` 沿用 `kyto/0.1-e00-t00/sources/` 的副本），按下载批次各放一个目录，未执行；各表所列副本的 SHA-256 于 2026-11-15（级 1 第 2 轮修订时）全部复算，与登记值相同。查询日期除注明者外都是 2026-11-14；级 1 第 1 轮修订时补取的 `kd-hw-commit`、`kdk-commit`、`kd-qmk-branch`、`crate-embassy-rp`、`crate-rp2040-hal`、`cardkb-page` 与“未取得”一段的重试，以及第 2 轮补取的 `ocp8178-page`，查询日期为 2026-11-15（America/Los_Angeles），取页时间见各行。

### 候选的资料

| id | 类别 | 资料 | 版本或发布日期 | 链接 | 本地副本 | SHA-256 |
| --- | --- | --- | --- | --- | --- | --- |
| `skqg-spec` | 制造商 | Alps Alpine，PRODUCT SPECIFICATIONS（FOR REFERENCE），DOCUMENT No. SKQGABE010，13 页；每页印 “n / 13”，与 PDF 页号相同 | 每页印 DATE：Oct,2025；没有修订号 | https://tech.alpsalpine.com/cms.media/SKQGAB_KQG_719_EN_cc4e10226e.pdf | `alps-skqg-docs-20261114/SKQGAB_KQG_719_EN_cc4e10226e.pdf` | `d5dd9a52de250c11caed989273f892be41c7038090a7247aa7431df93a890bd3` |
| `skqg-cat` | 制造商 | Alps Alpine，SKQG Series 目录页（TACT Switch™ Surface Mount Type），1 页：Product List、Packing Specifications、Drawing No.1（Dimensions、Land Dimensions、Circuit Diagram） | 印 Update：2510 | https://tech.alpsalpine.com/cms.media/product_catalog_ta_02_skqg_en_d003713f01.pdf | `alps-skqg-docs-20261114/product_catalog_ta_02_skqg_en_d003713f01.pdf` | `01504588cb5744a8ef8904a8f4a06b365115a4eb1062e8d1a16ffc5f65e6c186` |
| `skqg-page` | 制造商 | Alps Alpine，SKQGABE010 Product information（HTML） | 无版本字段 | https://tech.alpsalpine.com/e/products/detail/SKQGABE010/ | `alps-skqg-docs-20261114/SKQGABE010.html` | `8ad95713be44bdec7af4333ba7f11f2f8f566ab56ce9a9f99077f5aedbd81111` |
| `rp2040-ds` | 制造商（官方） | Raspberry Pi Ltd，RP2040 Datasheet，642 页；PDF 页号 = 印刷页码 + 1；文档号 RP-008371-DS-1 只见于跳转后的文件名 | build-date 2025-02-20，build-version 3184e62-clean；修订记录最新 20 February 2025（p.637） | https://datasheets.raspberrypi.com/rp2040/rp2040-datasheet.pdf （跳转到 https://pip-assets.raspberrypi.com/categories/814-rp2040/documents/RP-008371-DS-1-rp2040-datasheet.pdf ） | `rpi-rp2040-docs-20261114/rp2040-datasheet.pdf` | `be56fbb75ba0ae9e26558a73c93ac3e75c2ad4e6878d3b6703de2a76d886ea8c` |
| `rp2040-brief` | 制造商（官方） | Raspberry Pi Ltd，RP2040 产品简介；印刷页码与 PDF 页号相同；文档号 RP-008372-DS-1 只见于跳转后的文件名 | 封面印 Published August 2022 | https://datasheets.raspberrypi.com/rp2040/rp2040-product-brief.pdf | `rpi-rp2040-docs-20261114/rp2040-product-brief.pdf` | `4acb39701b2c3607fbb37c2b5740f1005975019addf02a2c117026f7cf90aff2` |
| `rp2040-hwd` | 制造商（官方；只作参考，PCB 不在本任务） | Raspberry Pi Ltd，Hardware design with RP2040；PDF 页号 = 印刷页码 + 1；文档号 RP-008279-DS-2 只见于跳转后的文件名 | Release 2 | https://datasheets.raspberrypi.com/rp2040/hardware-design-with-rp2040.pdf | `rpi-rp2040-docs-20261114/hardware-design-with-rp2040.pdf` | `51c4f430153fcdbf3209d9b3b41662c8527ff0150bc25777e3fcd6f5221a1c19` |
| `tca8418-ds` | 制造商 | Texas Instruments，TCA8418 I2C Controlled Keypad Scan IC With Integrated ESD Protection，53 页：正文 p.1–45（印刷页码 = PDF 页号），PDF p.46–52 为封装与订货附录（p.46 印 Addendum-Page 1，p.47–48 印 Pack Materials-Page 1–2，p.49–52 没有页码；统一写“附录 PDF p.n”） | SCPS215G，SEPTEMBER 2009 – REVISED JUNE 2018（Rev. G）；取页 2026-11-15 07:27:47 UTC | https://www.ti.com/lit/ds/symlink/tca8418.pdf | `ti-tca8418-20261114/tca8418.pdf` | `fdd74a30911f0a92a592be42f5f040600ce41609a1ce5d87b287ce435df6a944` |
| `tca8418-page` | 制造商（只用于 P24 的生命周期状态、渠道的指向与 P23 的价格数量基准） | TI 产品页 TCA8418 | 无版本字段；页面列数据手册 Rev. G | https://www.ti.com/product/TCA8418 | `ti-tca8418-20261114/product-TCA8418.html` | `7460a689e276b217a518e33ae54a6906ecbc7102562bb41faec7523a16d0a76d` |
| `kd-basic` | 制造商 | Solder Party，KeebDeck Basic 说明页（HTML，行号按副本） | 页面印 “Last modified November 8, 2025”（:730） | https://www.solder.party/docs/keebdeck/basic/ | `solderparty-keebdeck-docs-20261114/basic.html` | `02607998432f117083ce5a767c020d97b7ff2078d76b8f90d369ee31168a98fc` |
| `kd-basic-dl` | 制造商 | 同上 Downloads 页：数据手册、QMK 固件、硬件文件与图纸的链接 | 同上 | https://www.solder.party/docs/keebdeck/basic/downloads/ | `solderparty-keebdeck-docs-20261114/basic-downloads.html` | `c32b4b47ed7a48f027f52d9782d03a13067f97176a715602ca948336e51de4dc` |
| `kd-basic-lic` | 制造商 | 同上 Licenses 页 | 同上 | https://www.solder.party/docs/keebdeck/basic/licenses/ | `solderparty-keebdeck-docs-20261114/basic-licenses.html` | `c6aa7dcf8f2dd8b8e3fd39fbbea008be682629714e2eef3b89d558ef0911b08f` |
| `kd-basic-dim` | 制造商 | 外形尺寸图（PNG），含全键位印字：87.4 mm、67.6 mm、R5.6mm、孔标 2.0mm | 无版本字段 | https://www.solder.party/docs/keebdeck/basic/dimensions.png | `solderparty-keebdeck-docs-20261114/basic-dimensions.png` | `9e47d97064076dc45bbf732d942f5ed5d3546b8795220faa043bec11a8888d9e` |
| `kd-drawing` | 制造商 | 主板 PCB 图（PNG），标 87.4000 mm × 67.6000 mm | 无版本字段 | https://www.solder.party/docs/keebdeck/basic/drawing_keebdeck_basic.png | `solderparty-keebdeck-docs-20261114/drawing_keebdeck_basic.png` | `d5daaa84abc0b116df62ce8222910795f379ad26318ff336e35738b58e76cce3` |
| `kd-front` | 制造商 | 前面板 PCB 图（PNG），标 87.4000 mm × 67.6000 mm、开孔 5.6000 mm × 7.0000 mm | 无版本字段 | https://www.solder.party/docs/keebdeck/basic/drawing_keebdeck_basic_frontpanel.png | `solderparty-keebdeck-docs-20261114/drawing_keebdeck_basic_frontpanel.png` | `10e1c65e0ab30730bd77bc9740ced7573c2b487851770754976dc727bce609fa` |
| `kd-sch-png` | 制造商 | 原理图（PNG，A4 图框列 1–6、行 A–D，写作“区 C5”），DNP 元件画红叉 | 标题栏无版本字段 | https://www.solder.party/docs/keebdeck/basic/schematics_keebdeck_basic.png | `solderparty-keebdeck-docs-20261114/schematics_keebdeck_basic.png` | `10b94b0159e6bf37ed35e7623aa2258ea34e476e6aaf80460d6b8a6d55f87029` |
| `kd-kbd` | 制造商 | KeebDeck Keyboard 说明页（HTML，行号按副本） | “Last modified November 8, 2025” | https://www.solder.party/docs/keebdeck/keyboard/ | `solderparty-keebdeck-docs-20261114/keyboard.html` | `af9d3883cb50058a520aa31d706b3875b88c94369ced947e3e804e25caedb955` |
| `kd-hw-readme` | 制造商（设计文件） | solderparty/keebdeck_basic_hw@2b537ce:README.md（仓库与提交的登记行，下面几行的“同上”指它；正文不引） | 提交 `2b537ce5fef3da50b016c18ca66aac520af5abd1`；提交说明 “Rev 1.1 - Production”，作者日期 2025-11-08T04:41:20Z（`kd-hw-commit:15`、`:8`） | https://github.com/solderparty/keebdeck_basic_hw | `solderparty-keebdeck-basic-hw-2b537ce/README.md` | `c92a5d06cb28eee20b732b63318d4eba3947608a805003606f224f06887876a9` |
| `kd-hw-lic` | 制造商（设计文件） | solderparty/keebdeck_basic_hw@2b537ce:LICENSE.md | 同上 | 同上 | `solderparty-keebdeck-basic-hw-2b537ce/LICENSE.md` | `b76fc1ea68b9595d3795b81509e1d6c9fc93426a7f0c96f4bbb9d6e1bf681313` |
| `kd-sch-pdf` | 制造商（设计文件） | solderparty/keebdeck_basic_hw@2b537ce:schematics.pdf，1 页 | PDF 生成于 2025-05-04，早于 Rev 1.1 的提交（`kd-hw-commit:8`） | 同上 | `solderparty-keebdeck-basic-hw-2b537ce/schematics.pdf` | `593aa32d45e70aaa331f82b558a5675666e5bd2d0f7f9584e36abfbb66b8b0a4` |
| `kd-sch` | 制造商（设计文件） | solderparty/keebdeck_basic_hw@2b537ce:keebdeck_basic.kicad_sch（KiCad 9 文本格式，行号按副本；以本文件为准） | 同上提交 | 同上 | `solderparty-keebdeck-basic-hw-2b537ce/keebdeck_basic.kicad_sch` | `cc0ce3ffbe3693c6d174eccccab175e3fd839da4d185aab684032706542105fe` |
| `kd-pcb` | 制造商（设计文件） | solderparty/keebdeck_basic_hw@2b537ce:keebdeck_basic.kicad_pcb（主板；焊盘的网名即连接关系，行号按副本） | 同上提交 | 同上 | `solderparty-keebdeck-basic-hw-2b537ce/keebdeck_basic.kicad_pcb` | `39b66d2d24ff7a37967151fc4957458e5c65f7da0e4eb3d84e0bb8f2480a0ccf` |
| `kd-face` | 制造商（设计文件） | solderparty/keebdeck_basic_hw@2b537ce:keebdeck_basic_faceplate.kicad_pcb（前面板） | 同上提交 | 同上 | `solderparty-keebdeck-basic-faceplate-2b537ce/keebdeck_basic_faceplate.kicad_pcb` | `141f51ef272c238b85a5e774bf361bb2dfaf71afb82b34de2777786cace17b1f` |
| `kdk-readme` | 制造商（设计文件） | solderparty/keebdeck_keyboard_hw@f1c074c:README.md | 提交 `f1c074c47aa48d2eb584dad2ddad2a90ab6b86ed`，作者日期 2025-11-11T04:12:17Z（`kdk-commit:8`） | https://github.com/solderparty/keebdeck_keyboard_hw | `solderparty-keebdeck-keyboard-hw-f1c074c/README.md` | `0d2b0dafef5ee51338cbce5019087a55eda35f005f2d3966c124be8e13730dbf` |
| `kdk-dim` | 制造商（设计文件） | solderparty/keebdeck_keyboard_hw@f1c074c:dimensions.pdf，4 页，不编页，写作“第 n 页”（第 1 页 Keypad Front View，第 2 页 Keypad Side View，第 3 页 Keypad Front View Fragment，第 4 页 Dome Sheet Front View；单位 mm） | 同上提交；无版本字段 | 同上 | `solderparty-keebdeck-keyboard-hw-f1c074c/dimensions.pdf` | `4cef5fffa11eb24b295b8aafbf99dc845fc9b96815c49bd6c6bc7891eedc6f2e` |
| `kdk-lic` | 制造商（设计文件） | solderparty/keebdeck_keyboard_hw@f1c074c:LICENSE.md（与 `kd-hw-lic` 逐字节相同） | 同上提交 | 同上 | `solderparty-keebdeck-keyboard-hw-f1c074c/LICENSE.md` | `b76fc1ea68b9595d3795b81509e1d6c9fc93426a7f0c96f4bbb9d6e1bf681313` |
| `kd-hw-commit` | 制造商（设计文件的提交元数据） | GitHub REST API 的提交记录 solderparty/keebdeck_basic_hw 提交 `2b537ce`（JSON，行号按副本）：提交说明（:15）、作者与提交者日期（:8、:13） | 取页 2026-11-15 08:39:59 UTC | https://api.github.com/repos/solderparty/keebdeck_basic_hw/commits/2b537ce5fef3da50b016c18ca66aac520af5abd1 | `github-meta-keebdeck-20261115/keebdeck_basic_hw-commit-2b537ce.json` | `c99e371445b849ac44b02acb26e263361a59ae5e1c859faac02c52b552e1bcd8` |
| `kdk-commit` | 制造商（设计文件的提交元数据） | GitHub REST API 的提交记录 solderparty/keebdeck_keyboard_hw 提交 `f1c074c`（JSON）：作者日期（:8） | 取页 2026-11-15 08:39:59 UTC | https://api.github.com/repos/solderparty/keebdeck_keyboard_hw/commits/f1c074c47aa48d2eb584dad2ddad2a90ab6b86ed | `github-meta-keebdeck-20261115/keebdeck_keyboard_hw-commit-f1c074c.json` | `57a4558dd0055893a32b194c81add3a946770f78842d95e70f049a33c24b1126` |
| `ap3032` | 制造商（模组背光驱动位所列芯片；`kd-basic-dl:704` 链接） | BCD Semiconductor（Diodes），AP3032 数据手册，13 页；页脚页码与 PDF 页号相同 | Rev. 1.2，Dec. 2012 | https://www.diodes.com/datasheet/download/AP3032.pdf | `diodes-ap3032-ds-20261114/AP3032.pdf` | `8cc5ac7ed639b8c66ed9048b1772b79d6f91f22569aae437118b1864d1e5bc0f` |
| `ap2112` | 制造商（模组稳压器 U2；按原理图的型号取器件制造商的数据手册） | Diodes Incorporated，AP2112 数据手册，18 页；页脚 “n of 18” 与 PDF 页号相同 | DS39724 Rev. 2-2，June 2017 | https://www.diodes.com/datasheet/download/AP2112.pdf | `diodes-ap2112-ds-20261114/AP2112.pdf` | `ef8d376f2ec356e29172eb9e053819a0ebdcc576dba7fc9ab0505c568427920f` |

**未取得**：

- STMicroelectronics，STM32F042x4/x6 数据手册（`kd-basic-dl:703` 链接 https://www.st.com/resource/en/datasheet/stm32f042c4.pdf ）。三次请求都没有取得，没有副本：2026-11-15 07:31:21 UTC，curl 返回 HTTP 000，没有保存文件，当时没有留下 curl 的错误原文（`st-stm32f042-ds-20261114/access.txt`）；08:37:33 UTC 改用 HTTP/1.1，curl 报 “Operation timed out after 90006 milliseconds with 0 bytes received”；08:39:09 UTC 以 HTTP/2 重试，curl 报 “HTTP/2 stream 1 was not closed cleanly: INTERNAL_ERROR (err 2)”（后两次见 `st-stm32f042-ds-20261115/access.txt`）。都用通用 User-Agent，不带 Cookie，没有账户。版本、页码与其中各值都写“未知”。
- 背光 LED（原理图 D2–D9 的值 LTW-010DCG-SR-G，如 D8 在 `kd-sch:24316`）的数据手册。按 `ap2112` 的做法按型号查器件制造商 Lite-On 的资料，没有找到 -SR-G 这一后缀的页面；2026-11-15 08:40:53 UTC 取得的 LTW-010DCG 数据手册（Spec No. DS22-2010-0013，Revision F，Effective Date 11/11/2017；`liteon-ltw-010dcg-ds-20261115/LTW-010DCG_DS_171030.PDF`，SHA-256 `ffc8d4a4befc25b5b4a3b47622a30f5b3ded35e5f923257df98313e61b54a95e`）全文没有 “SR-G”，不作出处，P12 的 LED 功耗写“未知”。

### 未列的开关与模组的资料

只用于[开关的取舍](#开关的取舍)、[模组的取舍](#模组的取舍)与[各路径在横握中的可行性](#各路径在横握中的可行性)的路径三一行，写未列的候选与列入者的差别及未列的理由。

| id | 类别 | 资料 | 链接或 仓库@提交:路径 | 本地副本 | SHA-256 |
| --- | --- | --- | --- | --- | --- |
| `omron-b3u` | 制造商 | Omron，B3U 数据手册（Cat. No. A162-E1-07） | https://omronfs.omron.com/en_US/ecb/products/pdf/en-b3u.pdf | `omron-b3u/en-b3u.pdf` | `271b3d35eb58fac7449cb36bbe6a78b36439baa29281e74da83bede2b7ba8b01` |
| `skrw-spec` | 制造商 | Alps Alpine，SKRWANE030 PRODUCT SPECIFICATIONS（For reference），KRW-735，Apr, 2023 | https://tech.alpsalpine.com/cms.media/product_spec_SKRWANE_030_f156fcd3c7.pdf | `alps-skrw-docs-20261114/product_spec_SKRWANE_030_f156fcd3c7.pdf` | `61599cea474b6b381503e6f8c692eb6a44636f7e187e771bd77e4602ab06c932` |
| `skrw-page` | 制造商 | Alps Alpine，SKRWANE030 产品页（无版本字段） | https://tech.alpsalpine.com/e/products/detail/SKRWANE030/ | `alps-tact-pages-20261114/SKRWANE030.html` | `d91631fd017d973a5c54c11421138349b68dfe9eb6e40bd4e9e9d668392e5db0` |
| `skrp-page` | 制造商 | Alps Alpine，SKRPACE010 产品页（无版本字段） | https://tech.alpsalpine.com/e/products/detail/SKRPACE010/ | `alps-tact-pages-20261114/SKRPACE010.html` | `7779973acb069127c48ba16bc455a13c21575119c90d1397abc23a181dfd2d76` |
| `bbq20-readme` | 制造商（设计文件） | solderparty/bbq20kbd_hw@92fab7f:README.md | 提交 `92fab7f4bf7c7a1552015d544ce958155a5b1877` | `solderparty-bbq20kbd-hw/README.md` | `9434dcacd49cf9b1c323424df4b6731d803eeb3689ceab2ad2b898aa8f64df9a` |
| `bbq20-sch` | 制造商（设计文件） | solderparty/bbq20kbd_hw@92fab7f:schematics.pdf，2 页，不编页，写作“第 n 页”（第 1 页根图，第 2 页 Keyboard 子图） | 同上提交 | `solderparty-bbq20kbd-hw/schematics.pdf` | `cb6a074e52604bcc9ea694cf17614983a13097afb0530fe0300ffe5627f10874` |
| `bbq20-pcb` | 制造商（设计文件） | solderparty/bbq20kbd_hw@92fab7f:bbq20_keyboard.kicad_pcb（KiCad 6 文本格式；焊盘的网名即连接关系，行号按副本） | 同上提交 | `solderparty-bbq20kbd-hw/bbq20_keyboard.kicad_pcb` | `d7fb76c7a828adedb023e86a6318e2a8b46ebcf344f9c055105cb9ae169ab003` |
| `i2c-puppet-readme` | 参考（源码） | solderparty/i2c_puppet@f085518:README.md | 提交 `f085518d78ed38c009f18651abc21321ddf6fcfd` | `solderparty-i2c-puppet/README.md` | `df9263beffe6e5a9a728457cb87eab58c9a644a11891d595710fe6f22698d190` |
| `uconsole-sch` | 制造商 | clockworkpi/uConsole 的 keyboard_220816.pdf（键盘原理图），2 页，不编页，写作“第 n 页”（第 2 页有微控制器 GD32F103Rx 与背光驱动 OCP8178） | 查询时分支头 `9818c501e9dc` | `clockworkpi-uconsole-keyboard/keyboard_220816.pdf` | `6869deed40a635360ecf37aa1ac4359168b19c7e578f4d1b21be2bcc6919c205` |
| `ocp8178-page` | 制造商（uConsole 键盘背光驱动 OCP8178 的器件制造商） | Shanghai Orient-Chip Technology（OCS 灿瑞科技），OCP8178 产品页（HTML，行号按副本；无版本字段；公司名见 :1978）；CTRL 的引脚说明在 :1921；规格书下载链接指向登录页（:1772–1778），未取（R03）；取页 2026-11-15 09:14:32 UTC | https://www.orient-chip.com/products/power-managements/led-drivers/backlight-led-drivers/22 | `orientchip-ocp8178-20261115/ocp8178-product-22.html` | `0afc6108749869b23a293af7f259f1ac52984239982cd1193e804f6b175a20d2` |
| `devterm-sch` | 制造商 | clockworkpi/DevTerm 的 Schematics/clockwork_DevTerm_Keyboard_Schematic.pdf | 查询时分支头 `32558daddd09` | `clockworkpi-devterm-keyboard/clockwork_DevTerm_Keyboard_Schematic.pdf` | `d2b00c8693caf7d1c8a86bc9d6f37d34c438b78745d273911f20de100c07bd49` |
| `cardkb-man` | 制造商 | M5Stack，Unit CardKB v1.1 User Manual | https://m5stack-doc.oss-cn-shenzhen.aliyuncs.com/806/Unit_CardKB_v1_1_User_Manual_EN.pdf | `m5stack-cardkb-v1.1/Unit_CardKB_v1_1_User_Manual_EN.pdf` | `9e9ba13465fde853540b135e4cd64d5e6e0d59d1b4b99ea184b4f9d0378f88e8` |
| `cardkb-page` | 制造商 | M5Stack，Unit CardKB v1.1 产品文档页（HTML，正文都在第 72 行；无版本字段；取页 2026-11-15 08:41:08 UTC） | https://docs.m5stack.com/en/unit/cardkb_1.1 （跳转到 https://docs.m5stack.com/en/unit/Unit_CardKB_v1.1 ） | `m5stack-cardkb-page-20261115/cardkb_1.1.html` | `e20ce4ef4f4f4df087593e07970aad25ec56e051de92ad84632866456b4a6a7f` |

### 平台资料与标准

即 e00-t01-sources.tsv 中类别为官方、标准与参考的 5 行；版本与 SHA-256 照该文件，本提案 2026-11-14 与 2026-11-15 两次复算相同。

| id | 资料 | 版本 | 链接 | 本地副本 | SHA-256 |
| --- | --- | --- | --- | --- | --- |
| `cm5-ds` | Raspberry Pi Compute Module 5 数据手册（官方）；PDF 页号 = 印刷页码 + 1 | Release 3（构建 2026-06-08） | https://datasheets.raspberrypi.com/cm5/cm5-datasheet.pdf | `kyto/0.1-e00-t00/sources/cm5-datasheet/cm5-datasheet.pdf` | `80070fefd8db6e8abc6e146c8b7b5fb318ba129cc1e28826936d547fde79c863` |
| `rp1-periph` | RP1 Peripherals（官方）；PDF 页号 = 印刷页码 + 1 | release 1.1（2023-11-07，b9b6f74-clean） | https://datasheets.raspberrypi.com/rp1/rp1-peripherals.pdf | `kyto/0.1-e00-t00/sources/rp1-peripherals/rp1-peripherals.pdf` | `87fb7b24e8d9add075b849d095a107827610c0409ea194785af624c1ea986c3d` |
| `linux-cm5-dts` | 参考（源码，GPL）：raspberrypi/linux@e9b9343:arch/arm64/boot/dts/broadcom/bcm2712-rpi-cm5.dtsi | 分支 rpi-6.18.y，提交 `e9b9343fc0b606010254bde60d32ef2b17ee13d3` | https://github.com/raspberrypi/linux | `kyto/0.1-e00-t00/sources/linux-cm5-dts/bcm2712-rpi-cm5.dtsi` | `bd97a9e44686112354dfc17e7af54cec6eba67a2afdd06ce7110c838642ec87b` |
| `usb-hid-1.11` | USB-IF，Device Class Definition for HID（标准）；PDF 页号 = 印刷页码 + 10 | Version 1.11（Firmware Specification—5/27/01） | https://www.usb.org/sites/default/files/hid1_11.pdf | `usb-hid-1.11/hid1_11.pdf` | `206272dacaf01ff34beda038b8ed59abbb02f028394896345c393bc026795d36` |
| `usb-hut` | USB-IF，HID Usage Tables（标准）；PDF 页号 = 印刷页码 + 1 | Version 1.6（修订记录 January 26, 2025） | https://usb.org/sites/default/files/hut1_6.pdf | `usb-hut/hut1_6.pdf` | `c2fbeeacdfdc813cae684d768aa5baf0a29b37216befca3b9218294d25f72c26` |

### 参考（源码）与推理

随附固件的源码只读不抄（R03），只说明随附固件的现状，不计作标称值。

| id | 类别 | 仓库@提交:路径或资料 | 本地副本 | SHA-256 |
| --- | --- | --- | --- | --- |
| `kd-qmk` | 参考（源码，GPL-2.0-or-later） | solderparty/qmk_firmware@4e97ff8:keyboards/solderparty/keebdeck_basic/ 下的 keyboard.json、keymaps/default/keymap.c、keebdeck_basic.c、readme.md；分支 keebdeck_basic，提交 `4e97ff875369fd8da2dc89d0795b827800ea8204`（`kd-basic-dl:707` 所指的分支；2026-11-15 08:40:00 UTC 取页时该分支的头为此提交，`kd-qmk-branch:2`、`:4`） | `solderparty-qmk-keebdeck-4e97ff8/`（文件名中的 `/` 换作 `_`） | keyboard.json `34629cf6f33ba6506bf5054e46d46c6442783fa58e17b84f3d175aadb835d1d0`；keymap.c `b09f256496b34ed57a346ede4b5319a5d3107adcc89bbf346497153b7979fe42`；keebdeck_basic.c `c486102b2eb9fd5dfec4e3bcdcb22cef12337768e4a6312f4d95cab8414ed88c`；readme.md `c7a2acdf6f6657e623eeb22a2daf2f8a8d03e5158e5ca4d3cb70ed4f3b4aacd0` |
| `qmk-core` | 参考（源码，GPL） | 同一提交的 tmk_core/protocol/usb_descriptor.c、usb_descriptor.h、report.h、chibios/usb_main.c，quantum/keyboard.c、quantum/debounce/sym_defer_g.c，builddefs/common_features.mk，data/mappings/info_config.hjson | `solderparty-qmk-core-4e97ff8/` | usb_descriptor.c `b5921e5311d40e50c5e4f88b133ba3b7cf10d4faa5cbd9c8da4ef4da7ba048aa`；usb_descriptor.h `a75bb9a088e37ec51d88b8143c2cfce076dc02865c528be7591f15e566c2d477`；report.h `ce027e6a42ece3853192a9f7b9d71f385c5a071334e7a59f65a09857fbd263da`；usb_main.c `1d1061ea2fd5e00f132e8b07384add701005cadda6c0cc4ce0c4420e6cf20303`；keyboard.c `db7f7e0818de97f913be9f81e3a4b215a065f1fb0c6ba87014da810693d6a968`；sym_defer_g.c `63b61d945bb3658c06620fd1786b3d91bc540fde9821ca6f6c72c4643bc35b25`；common_features.mk `40a3fca78e12f3b8c9f354d0f532dbd96001b3dc64741c8a88b2f171efae4e9e`；info_config.hjson `d21846681e89d17c847d55477b69af9fa4d265e1165ce6b68b0062fbedfcbb77` |
| `crate-embassy-stm32` | 推理（R03） | crates.io 稀疏索引中 embassy-stm32 的条目（https://index.crates.io/em/ba/embassy-stm32 ），第 7 行为 0.6.0，features 含 `stm32f042g6`；取页 2026-11-15 07:47:07 UTC | `crates-embassy-stm32-20261114/embassy-stm32.index.jsonl` | `1f47f9c9dbd3410d42ab8d36127c82a33dabd97b70af828484634fef283e2549` |
| `kd-qmk-branch` | 参考（分支元数据） | GitHub REST API 的分支记录 solderparty/qmk_firmware 分支 keebdeck_basic（JSON）：分支名（:2）、头提交（:4）；取页 2026-11-15 08:40:00 UTC（https://api.github.com/repos/solderparty/qmk_firmware/branches/keebdeck_basic ） | `github-meta-keebdeck-20261115/qmk_firmware-branch-keebdeck_basic.json` | `1ae864c100745da54a7a3834ed35a071f99d4bba11a3949563354932dd2bf576` |
| `crate-embassy-rp` | 推理（R03） | crates.io 稀疏索引中 embassy-rp 的条目（https://index.crates.io/em/ba/embassy-rp ），第 12 行为 0.10.0，pubtime 2026-03-20，features 含 `rp2040`；取页 2026-11-15 08:40:13 UTC | `crates-rp2040-20261115/embassy-rp.index.jsonl` | `144aa17df858f12f628bfb48b1ca21680c595669b9d1e3763e87b9ca599c5a5f` |
| `crate-rp2040-hal` | 推理（R03） | crates.io 稀疏索引中 rp2040-hal 的条目（https://index.crates.io/rp/20/rp2040-hal ），第 19 行为 0.12.0，pubtime 2026-02-01；取页 2026-11-15 08:40:13 UTC | `crates-rp2040-20261115/rp2040-hal.index.jsonl` | `6f1f83ca3e6120e6c16daa888478cc4c674f73949640968064342cdbeae47b11` |

### 渠道页面（只用于 CP-2）

| id | 页面 | 链接 | 取页时间（UTC） | 本地副本 | SHA-256 |
| --- | --- | --- | --- | --- | --- |
| `cp2-lcsc-skqg` | LCSC 产品页（开关） | https://www.lcsc.com/product-detail/C115351.html | 2026-11-15 07:43:44 | `cp2-skqgabe010-lcsc-20261114/C115351.html` | `950e0810050a436433e4e16023f68751bf6fe6ea28ad8ea31c116ddaebe7cfca` |
| `cp2-netc-skqg` | Alps 产品页 NET SHOP 链接所指的 NetComponents 经销商库存检索（开关） | https://dilp.netcomponents.com/cgi-bin/alps.asp?mode=2&Region=AM&lang=en&partnumber1=SKQGABE010 （跳转到 alps_result.html） | 2026-11-15 07:42:40 | `cp2-alps-skqgabe010-20261114/netcomponents-alps-SKQGABE010.html` | `0286f537c9d5de63a81b3856e10056e0b4991f87bfe468adf7d62a9d0bc7fbdc` |
| `cp2-rapid-rp2040` | Rapid Electronics 产品页（RP2040） | https://www.rapidonline.com/raspberry-pi-rp2040-single-75-1197 | 2026-11-15 07:43:45 | `cp2-rp2040-rapid-20261114/raspberry-pi-rp2040-single-75-1197.html` | `1ce0bd5054cbe595dd162153aeb2980a8f604431212dd645fda07ec415eee634` |
| `cp2-pihut-rp2040` | The Pi Hut 产品页（RP2040） | https://thepihut.com/products/raspberry-pi-rp2040-microcontroller | 2026-11-15 07:44:53 | `cp2-rp2040-thepihut-20261114/raspberry-pi-rp2040-microcontroller.html` | `9836954bdbcdd375af2e1eb848c6418a1981a99d0a15dc980e12f8497ffede60` |
| `cp2-kubii-rp2040` | Kubii 产品页（RP2040） | https://kubii.com/en/micro-controllers/3328-microcontroller-raspberry-pi-rp2040-3272496306509.html | 2026-11-15 07:44:53 | `cp2-rp2040-kubii-20261114/kubii-rp2040.html` | `9b66771555645649fbf5c5ea43984e7eedad07e488a2be8a9ed1cd229fc70d9d` |
| `cp2-adafruit-rp2040` | Adafruit 产品页（RP2040） | https://www.adafruit.com/product/5041 | 2026-11-15 07:43:45 | `cp2-rp2040-adafruit-20261114/product-5041.html` | `60be7524429ebc02dbfb8f07d085732067ac78e82b5a229ce2c9f4fedaddc86a` |
| `cp2-ti-rtwr` | TI 网店料号页 TCA8418RTWR | https://www.ti.com/product/TCA8418/part-details/TCA8418RTWR | 2026-11-15 07:41:57 | `cp2-ti-tca8418-20261114/part-details-TCA8418RTWR.html` | `67d51dbfcf28effcb8deb0697474f4953889e15737aee64e78ef8f8df8e15072` |
| `cp2-ti-rtwrg4` | TI 网店料号页 TCA8418RTWRG4 | https://www.ti.com/product/TCA8418/part-details/TCA8418RTWRG4 | 2026-11-15 07:41:57 | `cp2-ti-tca8418-20261114/part-details-TCA8418RTWRG4.html` | `f5020407f2b458ad0e92b0c2a4d8de490acba93f0f3e780c848c8d809d2a722c` |
| `cp2-lectronz-kd-basic` | Lectronz 产品页 KeebDeck Basic（`kd-basic:699` 的购买链接；行号按副本） | https://lectronz.com/products/keebdeck-basic | 2026-11-15 07:42:20 | `cp2-lectronz-keebdeck-20261114/keebdeck-basic.html` | `d647cc1d760d44e2133ace4f8f2703e1cad5c38f4a19f24a21c2c05d3df465a1` |
| `cp2-lectronz-kd-kbd` | Lectronz 产品页 KeebDeck Keyboard（键盘件；行号按副本） | https://lectronz.com/products/keebdeck-keyboard | 2026-11-15 07:42:21 | `cp2-lectronz-keebdeck-20261114/keebdeck-keyboard.html` | `4acf87e4a3692154390307e3616232899f0bc326d686439380ee116013411529` |

拒绝访问或没有内容、不取值的页面记在 `cp2-discrete-usb-tries-20261114/access.txt` 与 `cp2-distributor-tries-20261114/access.txt`，没有保存副本。

### 本仓库记录与项目组工件

| id 或位置 | 内容 | 版本 |
| --- | --- | --- |
| [`plans/kyto-0.1.md`](../../plans/kyto-0.1.md) | 任务行（:109）、CP-1–CP-4（:38–41）、`kyto/0.1/H01/T00` 的任务行（:95，注入器的报告形式） | `d1e1034` |
| [开工记录](../../progress/history/kyto/2026-11-14-e00-t01-start.md) 与 [数据文件](../../progress/data/kyto-0.1/README.md) | 冻结判据、读法 R01–R34、参数 P01–P32、平台与记录出处 | `d1e1034` |
| [ADR-0039](../decisions/0039-kyto-form-families-and-cm5-platform.md) | 前提（决策 1 :54–55、3 :63、7 :73–76、8 的 A03 :81 与 A27 :85）；三个 USB 根级连接（:46）；决策 6 的两族 USB 规则同一设计（:69）；决策 18 的 DWC2 读法（:120、:124） | `d1e1034` |
| [ADR-0046](../decisions/0046-kyto-keyboard-backlight-reading.md) | A27 的读法（决策 1–3，:32–38） | `d1e1034` |
| [ADR-0041](../decisions/0041-kyto-long-term-plan.md) | C19（:145）；决策 29（:186）；决策 39（:235）；DB20（:268）；DB25（:271）；DB27（:272）；DB49（:294）；DB65（:309）；DB84（:324） | `d1e1034` |
| [ADR-0033](../decisions/0033-kosmo-long-term-plan.md) | 决策 20：保留键长按经 krepi 驱动（:190） | `d1e1034` |
| [`plans/krepi-0.1.md`](../../plans/krepi-0.1.md) 与 [krepi 0.1 状态](../../progress/projects/krepi-0.1.md) | `krepi/0.1/F01/T04` 的任务行（:248）与状态（:50） | `d1e1034` |
| [`plans/krepi-id-migration.md`](../../plans/krepi-id-migration.md) | 负责人 2026-11-09 的已定输入第 2–4 条（:924–926）；读法 K10（:1270–1272） | `d1e1034` |
| [`plans/krepi-target-scope.md`](../../plans/krepi-target-scope.md) | krepi 0.2「设备权限、输入与显示」（:290） | `d1e1034` |
| [`plans/kyto-target-scope.md`](../../plans/kyto-target-scope.md) | K04 键盘控制器固件的首版在 0.2（:712）；krepi 会话关于启动协议后备下停止键的请求（:964） | `d1e1034` |
| [kyto 0.1 状态](../../progress/projects/kyto-0.1.md) | MD-01：首个实验台的 GPIO17、GPIO27 回环（:89） | `d1e1034` |
| [`docs/architecture/hardware-platform.md`](../architecture/hardware-platform.md) | CM5 的供电与时序、电源控制（:29–30）；USB 引导经 DWC2（:32）；USB（:34） | `d1e1034` |
| [`docs/architecture/interfaces.md`](../architecture/interfaces.md) | IF-04（:14）；IF-24（:34） | `d1e1034` |
| [`docs/proposals/kyto-screen-landscape.md`](kyto-screen-landscape.md) | 横握产品屏提案的 MIPI 口推荐默认（:200） | `d1e1034` |
| [`docs/research/kyto-target/k-keyboard.md`](../research/kyto-target/k-keyboard.md) | 研究的推算与判断（:345–348、:365、:367、:375、:399、:404、:415、:560）；研究的判断与推算不作标称出处 | `d1e1034` |
| `kosmo-reply` | 项目组工件目录 `kosmo-long-term-2026-11-08/review/kyto-0039-reply.md`：停止键用法码的推断（:89）；不入库 | SHA-256 `d92a57105e98d29879f1fa7abb961f871ba00103e669f22c5172d6d7413dcedf` |
| `research-v3` | 项目组工件目录 `kyto-long-term-2026-11-11/research/99-synthesis-v3.md`：DB85“研究倾向两族同走控制器路径（K16），由选型决定”（:1173）；即 e00-t01-sources.tsv 的 `research-v3` 一行；不入库 | SHA-256 `5bc200bc11094f380f3c192c81a6731b573537c4e2e6196f7c4417c45983aebf` |
| `dec-22-26` | 项目组工件目录 `kyto/0.1-line/decisions.md:172–205`：负责人第 22–26 批，其中第 25 批（:196–199）定下候选的组成与所举的两个芯片型号；不入库 | SHA-256 `8bbf4c60095003520bdf414ce8232f519cd89ca66559702b0d48599a1ad7fd93` |
