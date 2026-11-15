---
kind: proposal
status: open
task: kyto/0.1/E00/T00
batch: 1
criteria: [D1, D2, D3]
---

# kyto 横握产品屏与显示接口：比较提案

- **性质**：`kyto/0.1/E00/T00` 批 1 的比较提案，覆盖判据 D1–D3，交负责人选型（D5）；D4 是本提案按级 1 审完并合入。三个候选是两个原生 DSI 面板与一个 HDMI 输入的面板模块，这一组成由负责人 2026-11-14 选定（读法 R01）。本提案只比较，不采购，不发询价或索样请求（CP-4）；[推荐默认](#推荐默认)是起草建议，不是决定。候选的型号、价格与交期只写在本仓库（CP-4）。本提案不增加任何任务的交付物或判据（TS-01）。
- **判据与读法**：任务行 `plans/kyto-0.1.md:108`，共用判据 CP-1–CP-4（`plans/kyto-0.1.md:38–41`），[开工记录](../../progress/history/kyto/2026-11-14-e00-t00-start.md) 与它冻结的数据文件：读法 R01–R26（[e00-t00-readings.tsv](../../progress/data/kyto-0.1/e00-t00-readings.tsv)）、参数 P01–P33 中的 32 项（[e00-t00-parameters.tsv](../../progress/data/kyto-0.1/e00-t00-parameters.tsv)，P22 已删去）、平台出处（[e00-t00-sources.tsv](../../progress/data/kyto-0.1/e00-t00-sources.tsv)）。下文的“P11”“R17”指这两份数据文件中的条目；原理图的位号写作“电阻 R26”“二极管 D8”，与读法编号区分。
- **基线**：casxi-build `main@211815f`，本文 casxi-build 文件的行号都按这个提交；与开工记录的基线 `945926e` 相比，所引各行未变。资料的查询日期都是 2026-11-14（America/Los_Angeles）。
- **用途**：D5 负责人选型 ADR 的比较输入。P19 一列（SoC 一侧的接口）就是 `krepi/0.1/F01/T04` D3 读取的接口列（R09），krepi 的显示接口假设由 krepi 的 ADR 写，本提案不替 krepi 定；提案合入后由会话告知 krepi 会话（R26）。[D3 的配合项](#结构配合项p31)写成横握形态提案 `kyto/0.1/M00/T01` 可直接取作输入的表（R19）。
- **写法**：
  - 每格写出处 id（见[出处](#出处)）与页、节、表、图区或行。PDF 写页脚印的页码，记作“p.n”，与 PDF 页号的关系写在出处表中；图纸与原理图写图框的区号（行字母加列数字，如“区 B7”）；casxi-build 文件写 `路径:行`，路径相对仓库根。
  - “标称”只取制造商公开的资料（制造商）或 Raspberry Pi 的官方资料（官方）。“参考（源码）”是只在这些资料没写的项上引用的内核源码，写出处 id 与行，id 在出处表中展开为 仓库@提交:路径，不计作标称值。“计算”是由标称值算出的值，写输入，不进标称列。查不到写“未知”，不估计，不推断（R03、R04）。同一份资料或两份资料对同一参数给出两个值时，两值都写并注位置，不择一（汇总见[两值并存与资料中的不一致](#两值并存与资料中的不一致)）。
  - D1 未列的参数（亮度、对比度、视角等）不入比较表（R04）。

## 前提

[ADR-0039](../decisions/0039-kyto-form-families-and-cm5-platform.md) 中适用于本提案的负责人已定前提（CP-4、R12），只引决策号：

1. 决策 1（横握族与 5–6.9″ 横屏）。
2. 决策 3（CM5 加 kyto 自研载板）。
3. 决策 8 的触摸（A03）。
4. 决策 9（屏幕接口）。

候选与推荐默认都不与之相违：三个候选的标称对角线为 5.0″、6.8″（同一规格书另写 6.75″）与 5.0″（同一规格书的原理图符号另标 7.0″），都横向使用（P04、P07）。按 R01 以制造商的标称对角线核对：HDMI 候选的产品描述写 5.0″，型号为 NHD-5.0-HDMI-N-RSXP-CTU（`nhd-ctu` p.3 区 E1）；7.0″ 只是两个型号共用的原理图 NHD-5.0-HDMI-N（修订 1-1）中 LCD1 符号的标注（p.4 区 A7–B7），按 R04 两值都保留。D2 的驱动路径都按 CM5 写；三个候选都有带触摸层的型号，原生 2 与 HDMI 模块另有公开规格书的无触摸型号，三者的显示都不依赖触摸驱动（P15、P25），候选与推荐默认都不需要 1.0 前的触摸驱动；两个原生 DSI 候选加一个非原生候选（HDMI 输入模块），非原生候选的理由见[非原生候选的理由与代价](#非原生候选的理由与代价)。决策 8 的其余各项与决策 7 不列为前提（R12）。

## 候选

| 位 | 候选（制造商与型号） | 类别 | 取它的理由 |
| --- | --- | --- | --- |
| 原生 1 | Raspberry Pi Ltd，Raspberry Pi Touch Display 2 – 5″ Portrait（只有带触摸的一种） | 原生 DSI；带控制板的模组 | 5.0″，在 5.0–6.9″ 之内，原生 DSI。接开发板的做法由官方文档写明：Pi 5 与 CM5IO 用同一根 22 路转 15 路的排线，Compute Module 要加 overlay，CM5IO 的 CAM/DISP 1 要装 J6 跳线（P24）。三个候选中唯一有出处的生产期限：至少到 2030 年 1 月（`td2-brief` p.2）；工作温度 −20 至 +70 °C（同页）。代价：DSI 通道数、视频模式、像素时钟、控制器、触摸控制器与模组微控制器的协议只有参考（源码）出处（P09–P15、P25）；原生竖屏，横用要由主机一侧旋转 90° 或 270°（P07） |
| 原生 2 | Newhaven Display International，NHD-6.8-4801280AF-ASXP-CTP（带电容触摸）与 NHD-6.8-4801280AF-ASXP（无触摸） | 原生 DSI；裸面板 | 6.8″（同一规格书的图纸写 6.75″），480 × 1280，横用为 1280 × 480，属研究所列横握的超宽档（`docs/research/kyto-target/s-display.md:85`）。规格书印有发布日期，有引脚表、电气与 MIPI 特性、推荐时序、触摸接口与初始化代码的指向（`nhd68-ctp` p.2–p.23），D1 的参数大多直接取自制造商资料；TE 接到面板座（p.4），背光与各电源轨都公开（p.9）。与原生 1 成对：一个是有生产承诺的模组，一个是带引脚表、电气与 MIPI 特性、推荐时序及驱动 IC 与触摸 IC 数据手册的裸面板；两个原生候选覆盖 5.0″ 与 6.8″ 两档。代价：两块开发板上都要转接板与 18 V 恒流背光（P24）；生产期限没有出处（P29）；原生竖屏，同样要旋转（P07） |
| HDMI | Newhaven Display International，NHD-5.0-HDMI-N-RSXP-CTU（USB-HID 电容触摸）与 NHD-5.0-HDMI-N-RSXP（无触摸） | 非原生：HDMI 输入的面板模块 | 负责人 2026-11-14 选定 1 个 HDMI 输入模块作 D1 允许的非原生候选（`dec-20-23`：`kyto/0.1-line/decisions.md:184`，第 23 批）。5.0″（原理图符号另标 7.0″，见 P04），在 5.0–6.9″ 之内。在 5–6.9″ 的 HDMI 模块中取本件，因为制造商公开带修订号的规格书（含原理图、机械图与 EDID）、用户指南与机械图（`nhd-ctu`、`nhd-ug`、`nhd-dwg`）；模块上的 HDMI 接收器（规格书写 TFP401A，原理图 U2 标 TFP401Ax）有公开的 TI 数据手册：规格书链接所指的 TFP401A-Q1 一份（`ti-tfp401a-q1`），另有 TFP401、TFP401A 一份（`ti-tfp401a`），所装器件是哪一档未知（P13）。原生横屏，不需要旋转（P07）。代价见下节 |

本提案没有桥接候选，任务行 D2 中桥接候选一句不适用；负责人自备的 LIFCL-40-EVN 不入提案（R16）。

### 非原生候选的理由与代价

取 HDMI 候选的理由是负责人 2026-11-14 的选定（R01，`dec-20-23`）。按 R01 与两个原生候选比较它的代价：

| 项 | HDMI 候选 | 原生 1 | 原生 2 |
| --- | --- | --- | --- |
| 占用 CM5 的 HDMI 与对外接显示 | 占 CM5 两路 HDMI 中的一路（推荐默认 HDMI0），余下的一路即测试接口的外接 HDMI，整机没有第二个对外 HDMI（P20、P23） | 不占 HDMI，两路 HDMI 都可留给外接显示；DSI 产品屏加两路 HDMI 共三屏，正在 `cm5-ds` §2.5 的三屏上限 | 同原生 1 |
| 资料是否公开 | 模块规格书（含原理图、机械图、EDID 数组与时序）、用户指南、机械图与两份 TI 接收器数据手册（`ti-tfp401a-q1`、`ti-tfp401a`）公开；无触摸型号所用面板的规格书及其源驱动 IC ST7262 的数据手册可公开取得（后者取自制造商不需账户的公开支持页，见出处表）；CTU 所列面板型号 NHD-5.0-800480TF-ASXP-CTP 的规格书：按同一 URL 规则拼出的链接返回 HTTP 404，未取得（见出处表 `nhd-panel-af-ctp` 一行）；触摸的 HID 报告格式：未知（P13、P15、P25） | 产品简介与官方文档公开；DSI 通道数、视频模式、控制器、触摸控制器与模组微控制器的协议只在参考源码中；没有公开的引脚表（P09–P15、P32） | 规格书、驱动 IC 与触摸 IC 的数据手册、初始化代码都可公开取得（两份 IC 数据手册的页脚印有保密字样，取自制造商不需账户的公开支持页，见出处表）；Raspberry Pi 内核树中没有这块面板的驱动（P25） |
| 工作温度 | 模块 −20 至 +70 °C（`nhd-ctu` p.7）。模块上的接收器，两份 TI 数据手册各写一值：TFP401A-Q1 为 −40 至 +85 °C（`ti-tfp401a-q1` §1 p.1、§6.1、§6.3 p.6），TFP401、TFP401A 为 0 至 70 °C（`ti-tfp401a` §7.1、§7.3 p.6）；所装器件的温度等级：未知（P13）。不择一 | −20 至 +70 °C（`td2-brief` p.2） | −20 至 +70 °C（`nhd68-ctp` p.9） |
| 供电与功耗 | 单独的模块电源 5.0–7.0 V（用户指南写 5–7.5 V）；标称功耗未知，按 5 V 时的典型电流算约 2.80 W（计算，P16、P17） | 主机经 GPIO 座供 5 V；标称 1.4 W（P16、P17） | 3.3 V 与背光约 18 V；标称功耗未知，按各轨典型电流算约 3.24 W（无触摸）与 3.28 W（带触摸）（计算，P16、P17） |
| 模块电源与 CM5 上电、断电的关系 | 模块自带电源（P16）；与 CM5 上电、断电的关系见[平台一侧](#平台一侧)的电气配合（推论）；接在余下一路 HDMI 上的自带电源的显示是否属同一情形，本提案不判断 | 模组由主机经 GPIO 座供电（P16） | 各电源轨由载板一侧供给（P16、P24） |
| 其他 | 总厚 17.55 mm（无触摸 15.80 mm）（P31）；分辨率 800 × 480，模块不缩放，信号源须送 800 × 480（P07）；触摸经 USB-HID，不用载板预留的触摸 I²C 与中断（P21） | 厚 14.92 mm（简介图）或 16 mm（官方文档）（P31） | 厚 6.60 mm（带触摸）或 4.85 mm（无触摸）（P31） |

### 显示技术

研究 S01 的五类（`docs/research/kyto-target/s-display.md:75`）中，三个候选都属透射式 TFT LCD（各候选的 P03）。其余四类没有候选入选。按 R08，这些类别不占名额，也不约束候选；各类未列的理由如下：

- **半透反射式 TFT**：研究把它作户外与低功耗变体（S12）的备查（`docs/research/kyto-target/s-display.md:124`）。
- **反射式 Memory LCD（MIP）**：研究把它与半透反射式同作 S12 的备查（`docs/research/kyto-target/s-display.md:124`）；所举的例子是 2.7″、SPI 接口，尺寸与接口都不在横握的档内（`:86`），SPI 不作候选（R01）。
- **电泳式电子纸**：局部刷新约 0.3 s，不满足按键与公式编辑的交互刷新，研究把它排除在主屏之外（`docs/research/kyto-target/s-display.md:87`）。
- **OLED**：研究要求 OLED 候选写出有出处的寿命与烧屏数据（`docs/research/kyto-target/s-display.md:88`），本提案的候选中没有 OLED。

### 一览

下表只摘录，各格的出处、参考（源码）与计算的细节见下文同编号的格。

| 项 | 原生 1 | 原生 2 | HDMI |
| --- | --- | --- | --- |
| 对角线（P04） | 5.0″（`td2-brief` p.2） | 6.8″，图纸写 6.75″（`nhd68-ctp` p.3） | 5.0″，原理图符号另标 7.0″（`nhd-ctu` p.3、p.4） |
| 分辨率与原生方向（P06、P07） | 720 × 1280，原生竖屏，横用转 90° 或 270°（`td2-brief` p.2） | 480 × 1280，原生竖屏，横用转 90° 或 270°（`nhd68-ctp` p.3） | 800 × 480，原生横屏，不旋转（`nhd-ctu` p.3、p.8） |
| 接口与 DSI 通道数（P09） | DSI；通道数未知，参考（源码）为 2 线（`about.adoc:127`；`ili9881c:2924`） | DSI 2 线，同一 FPC 另有 LVDS（`nhd68-ctp` p.3、p.4） | HDMI A 型，只传视频（`nhd-ug` p.[3]） |
| 刷新方式（P10） | 未知；参考（源码）为视频模式（`ili9881c:2923`） | 视频模式，整帧（`nhd68-ctp` p.7；`nv3051f` §2） | 逐帧送出的像素流，整帧（`ti-tfp401a-q1` §7.1；`ti-tfp401a` §9.1） |
| 触摸（P15） | 有（`td2-brief` p.2） | 带触摸的型号有，FT5426G 经 I²C（`nhd68-ctp` p.3） | CTU 有，经 USB-HID（`nhd-ctu` p.7） |
| 供电与标称功耗（P16、P17） | 3.3 V 与 5 V；1.4 W（`td2-brief` p.2） | 3.3 V 与背光 18 V；未知（`nhd68-ctp` p.9） | 模块 5.0–7.0 V；未知（`nhd-ctu` p.7） |
| 工作温度（P18） | −20 至 +70 °C（`td2-brief` p.2） | −20 至 +70 °C（`nhd68-ctp` p.9） | 模块 −20 至 +70 °C（`nhd-ctu` p.7）；接收器 −40 至 +85 °C（`ti-tfp401a-q1` §6.3）或 0 至 70 °C（`ti-tfp401a` §7.3），所装器件的等级未知 |
| SoC 一侧（P19） | RP1 的 DSI（官方资料按 Pi 5 写，CM5 的对应见 P19；`rp1-periph` 第 1 章；`bcm2712.adoc:5`） | RP1 的 DSI（同左） | BCM2712 的 HDMI（`bcm2712.adoc:5`） |
| 开发板（P24） | 两块板都能直接接（`about.adoc:131`；`cm5io-ds` §3.2） | 两块板都要转接板（`cm5io-ds` 附录 A 图 4；`nhd68-ctp` p.4、p.9） | 两块板都能经 HDMI 线接，另接直流电源（`cm5io-ds` §3.1；`nhd-ug` p.[3]） |
| 与开发显示同路径（P26） | 否（`docs/research/kyto-target/s-display.md:235`，现行假设） | 否（同左） | 是（同左） |
| 厚度（P31） | 两份资料两值：14.92 mm 或 16 mm（`td2-brief` p.4；`about.adoc:82`） | 带触摸 6.60 mm；无触摸 4.85 mm（`nhd68-ctp` p.3；`nhd68` p.3） | CTU 17.55 mm；无触摸 15.80 mm（`nhd-ctu` p.3；`nhd-nt` p.3） |
| 生产期限（P29） | 至少到 2030 年 1 月（`td2-brief` p.2） | 无出处 | 本件无出处 |
| 单价（P28，2026-11-14） | 41.00–54.95 美元（`cp2-pishop`、`cp2-sparkfun`、`cp2-pimoroni`）；制造商标价 40 美元（`td2-brief` p.3） | 72.90 美元（带触摸，`nhd68-store-ctp`）、58.19 美元（无触摸，`nhd68-store`） | 89.20 美元（CTU，`nhd-page-ctu`）、74.75 美元（无触摸，`nhd-page-nt`） |

## D1：候选参数

### 原生 1：Raspberry Pi Touch Display 2 – 5″ Portrait

| 编号 | 参数 | 标称（制造商或官方） | 出处 | 参考（源码）或计算（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | Raspberry Pi Ltd；Raspberry Pi Touch Display 2 – 5″ Portrait。只有带触摸的一种：Touch Display 2 是带触摸的 LCD，只按尺寸分 5、7、10 英寸。面板制造商与面板型号：未知（未公开）。订货号 SC1975 不在制造商资料中，只见于渠道页面（P28） | `td2-brief` 封面、p.2 Display type；`about.adoc:3` | — |
| P02 | 资料 | 产品简介，封面印“Published October 2026”，没有修订号；文档号 RP-010430-MM-3 取自链接跳转后的文件名（链接本身的文件名为 RP-010430-MM），文档上未印，后缀“-3”的含义未知；官方文档以提交 `21d772e` 固定，无版本字段。链接、查询日期与 SHA-256 见出处表 | `td2-brief` 封面；`rpi-docs` | — |
| P03 | 类别 | 原生 DSI；带控制板的模组（模组上有 ATtiny88 与 ATSHA204A，接 GPIO 电源线与 DSI 排线两根线即可用）。TFT LCD，Normally black，Transmissive，属 S01 的透射式 TFT LCD；是否 IPS：未知（简介未写） | `td2-brief` p.1 第 3 段；p.2 Display type、Volatile memory、Non-volatile memory | — |
| P04 | 对角线 | 5.0″ | `td2-brief` p.2 Display diagonal；`about.adoc:3` | — |
| P05 | 有效显示区 | 两份资料两值：62.1 × 110.4 mm（简介）；62 × 110.5 mm（官方文档的 Active area） | `td2-brief` p.2 Active area、p.4 正视图；`about.adoc:85` | 参考（源码）：DRM 报给上层的尺寸为 62 × 110 mm（`ili9881c:2681–2682`） |
| P06 | 分辨率 | 720 × 1280 像素 | `td2-brief` p.2 Display format；`about.adoc:62` | 参考（源码）：hdisplay 720、vdisplay 1280（`ili9881c:2671`、`:2676`）。计算： $\sqrt{720^2 + 1280^2} / 5.0 \approx 293.7$ ppi |
| P07 | 原生方向；横用所需的旋转；控制器能否交换行列 | 原生竖屏（简介写 Native portrait；官方文档写 Normal 为默认，Portrait format）。横用要转 90° 或 270°，取哪一个看整机的安装方向，不在本任务定（R05）。官方文档写的旋转做法是桌面的设置与内核命令行 `video=DSI-1:720x1280@60,rotate=<rotation-value>`，后者只旋转文字控制台。控制器能否交换行列：未知（没有公开的控制器数据手册） | `td2-brief` p.2 Display format；`about.adoc:530`、`:535–557` | 参考（源码）：面板驱动只在 180° 时翻转控制器 address mode 的低两位（`ili9881c:2817–2821`），其余角度只报给上层（`:2767`、`:2810`），即 90°、270° 不由控制器完成。横用时为 1280 × 720，有效显示区行列对调 |
| P08 | 像素格式 | 24-bit RGB（over 16 million colours）；色彩排列 RGB-stripe | `td2-brief` p.2 Display format、Colour configuration；`about.adoc:64` | 参考（源码）：DSI 像素格式 `MIPI_DSI_FMT_RGB888`（`ili9881c:2832`） |
| P09 | 接口与 DSI 通道数 | MIPI DSI，DSI 座同时走视频与触摸数据；通道数：未知（官方文档只对 10 英寸写需要 4 线，不适用于 5 英寸） | `td2-brief` p.1 第 3 段；`about.adoc:127`、`:412` | 参考（源码）：2 线（`ili9881c:2924`，经 `:2833` 设给 DSI 主机） |
| P10 | 刷新方式与更新范围 | 未知（制造商与官方资料未写） | — | 参考（源码）：视频模式，`MIPI_DSI_MODE_VIDEO` 与 `MIPI_DSI_MODE_LPM`（`ili9881c:2923`），每帧整帧送出；RP1 的 DSI 驱动开显示前置为视频模式、停止后回到命令模式（`linux-rp1-dsi:158–159`、`:178–179`） |
| P11 | 刷新率与像素时钟；与 RP1 DSI 的 200 MHz 上限对照 | 刷新率：未知（规格未写；官方文档改方向一节的命令行示例写作 `720x1280@60`，是示例，不是规格项）。像素时钟的最小、典型、最大：未知（没有公开的时序表） | `about.adoc:554` | 参考（源码）：默认模式只有一组值，像素时钟 83 333 kHz，htotal 937，vtotal 1482（`ili9881c:2668–2683`）。计算： $83.333 \times 10^6 / (937 \times 1482) \approx 60.01$ Hz；每线 $83.333 \times 24 / 2 \approx 1000$ Mbit/s。对照参考上限：83.333 MHz 低于 `RP1DSI_DPI_MAX_KHZ` 200000（`linux-rp1-dsi-host:451`）；约 1000 Mbit/s 在 80–1500 Mbit/s 之内（`linux-rp1-dsi-host:306`） |
| P12 | TE 是否接到面板座 | 未知（面板座的引脚表未公开；刷新方式未知，见 P10） | — | 参考（源码）：按参考为视频模式（P10），按本参数的写法则不适用；驱动上电时向控制器发 set_tear_on（`ili9881c:2504`），只说明控制器一侧打开 TE 输出，不说明 TE 线接到排线座 |
| P13 | 驱动 IC 与其数据手册版本 | 未知（制造商未写控制器型号；官方文档只给 overlay 名 `vc4-kms-dsi-ili9881-5inch`）。控制器数据手册的版本：未知 | `about.adoc:251`、`:574` | 参考（源码）：compatible `raspberrypi,dsi-5inch` 由 Ilitek ILI9881C 的驱动匹配（`ili9881c:2962`、`:2980`）；overlay 说明写 ILI9881（`ovl-readme:6184`） |
| P14 | 背光与控制方式 | LED 背光，供电 5 V、250 mA；LED 串数、正向电压与串电流：未知（只有模组一级的供电值）。控制方式：官方文档只写桌面的亮度设置；控制协议：制造商资料中未知（简介只列模组上的 ATtiny88）。PWM 频率：未知 | `td2-brief` p.2 LED backlight supply、Volatile memory；`about.adoc:559–566` | 参考（源码）：经模组微控制器（I²C 地址 0x45，`td2-ovl7:20–27`）的寄存器 0x03：bit7 为使能，bit4–0 为 5 位占空比（`td2-reg:18`、`:25–26`、`:39–56`）；亮度 0–31 级、默认 15（`td2-ovl7:95–101`）；overlay 中的 200000 ns 周期（`td2-ovl7:100`）只用来算相对占空比（`td2-reg:51`），不是 LED 的 PWM 频率 |
| P15 | 触摸层 | 有：电容式多点触摸，支持五指；触摸数据经 DSI 座。控制器型号：未知；接口的总线与地址：未知（官方只写经 DSI 座）；中断与复位：未知。1.0 不接触摸驱动（ADR-0039 决策 8） | `td2-brief` p.2 Display type；`about.adoc:65`、`:127` | 参考（源码）：Goodix GT911，I²C 地址 0x5d，与模组微控制器在 DSI 座的同一条 I²C 上（`td2-ovl7:13–37`）；gt911 节点没有中断属性（`td2-ovl7:29–37`）；触摸供电由微控制器的 GPIO 1 使能（`td2-ovl7:86–93`），即寄存器 0x02 的 bit1 `CTP_RESET`（`td2-reg:17`、`:22`） |
| P16 | 供电（各电源轨） | TFT 3.3 V；LED 背光 5 V；模组由主机经 GPIO 座的电源线直接供电（红线 5 V 接 40 针座第 2 脚，黑线地接第 6 脚）。TFT 3.3 V 经 DSI 座来还是在模组上由 5 V 变换：未知；触摸一轨的电压：未知 | `td2-brief` p.2 TFT supply、LED backlight supply；`about.adoc:68`、`:127`、`:201–206` | 参考（源码）：GT911 的 `AVDD28-supply` 指向由微控制器使能的固定稳压器 `touch_reg`，该节点没有写电压（`td2-ovl7:32`、`:86–93`） |
| P17 | 标称功耗 | 1.4 W（简介未写条件）；各轨标称电流：TFT 3.3 V 55 mA，背光 5 V 250 mA | `td2-brief` p.2 Power consumption、TFT supply、LED backlight supply | 计算： $3.3 \times 0.055 + 5 \times 0.25 \approx 1.43$ W |
| P18 | 工作温度与存储温度 | 工作 −20 至 +70 °C（规格表与安全须知两处同值）；存储温度：未知（安全须知只写 Store in a cool, dry location） | `td2-brief` p.2 Operating temperature；p.5 Safety warnings 第 3、9 条 | — |

### 原生 2：Newhaven NHD-6.8-4801280AF-ASXP-CTP 与 NHD-6.8-4801280AF-ASXP

D1 所列各项两份规格书相同（亮度等 D1 未列的项不同），差别在触摸层、厚度与开孔（P15、P31）。

| 编号 | 参数 | 标称（制造商） | 出处 | 参考（源码）或计算（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | Newhaven Display International, Inc.；NHD-6.8-4801280AF-ASXP-CTP（电容式触摸加盖板）与 NHD-6.8-4801280AF-ASXP（无触摸）。面板与驱动 IC 在同一件上，没有另外的模块厂 | `nhd68-ctp` 封面、p.3 标题栏、区 E 与侧视图（LENS 0.70）；`nhd68` 封面、p.3 标题栏 | — |
| P02 | 资料 | 规格书：文档号即型号；两份都是 Revision “-”，06/23/2026 Initial Release；`nhd68` 的图纸标题栏另印 Revision “1A”（同一文档两个版本字段，两者都写）。驱动 IC 数据手册 NV3051F-L Version 0.9（Jan. 2025）；触摸 IC 数据手册 FT5426G Version 0.1（May 21, 2021）。链接、查询日期与 SHA-256 见出处表 | `nhd68-ctp` p.2、p.3；`nhd68` p.2、p.3；`nv3051f` 封面；`ft5426g` 封面 | — |
| P03 | 类别 | 原生 DSI（2-lane MIPI DSI，同一 FPC 另有 LVDS 输入）；裸面板，驱动 IC 在面板上，没有控制板（面板座直接是 DSI、LVDS、SPI 与背光 LED 两端）。IPS TFT，Normally Black，Transmissive，属 S01 的透射式 TFT LCD | `nhd68-ctp` p.3 区 E Product Description 第 2、4 条；p.4 Pin Description；`nhd68` p.3、p.4 | — |
| P04 | 对角线 | 同一文档两值：6.8″（产品描述“6.8” 480x1280 IPS TFT”）；6.75″（图纸正视图“TFT 6.75"”）。两份规格书都是这两个值 | `nhd68-ctp` p.3 区 E 与正视图；`nhd68` p.3 | 计算：由有效显示区， $\sqrt{60.19^2 + 160.51^2} \approx 171.42$ mm，即 6.75″；由盖板可视区（带触摸）为 6.80″ |
| P05 | 有效显示区 | 60.19 × 160.51 mm（AA） | `nhd68-ctp` p.3 正视图；`nhd68` p.3 | — |
| P06 | 分辨率 | 480 × 1280（`480*(RGB)*1280 DOTS`） | `nhd68-ctp` p.3 正视图与区 E；`nhd68` p.3 | 计算：像素间距 0.1254 mm， $480 / 60.19 \times 25.4 \approx 202.6$ ppi |
| P07 | 原生方向；横用所需的旋转；控制器能否交换行列 | 原生竖屏：图纸把 AA 画成 60.19 mm 宽、160.51 mm 高，左上为像素 (0,0)，右下为 (479,1279)。横用要转 90° 或 270°。驱动 IC 不能交换行列：NV3051F-L 的 MADCTL（36h）只有 bgr、ss（水平翻转）、gs（垂直翻转）三位，没有行列交换位，横用所需的 90° 或 270° 只能在主机一侧做；ss、gs 只能做翻转（两者合用为 180°）；该 IC 没有显示存储器（RAMless）。制造商的初始化代码写 36h = 02h | `nhd68-ctp` p.3 正视图；`nv3051f` §5.2.21 p.45、§2 p.5；`nhd68-init` 倒数第 5 行 | 横用时为 1280 × 480 |
| P08 | 像素格式 | 接口：每像素 16、18 或 24 位；驱动 IC 接收的 DSI 像素流数据类型为 0Eh（RGB 5-6-5）、2Eh（RGB 6-6-6，loosely packed）、3Eh（RGB 8-8-8），没有 1Eh（packed 18 位）。面板色深：规格书未写；驱动 IC 为 8 位 D/A、16,777,216 色 | `nhd68-ctp` p.7 MIPI DSI Interface Mode 第 4 段；`nhd68` p.7；`nv3051f` §6.2.4.1 p.110、§1 p.4、§2 p.5 | 参考（源码）：RP1 的 DSI 驱动接受 RGB888、RGB666、RGB666_PACKED、RGB565（`linux-rp1-dsi:352–356`） |
| P09 | 接口与 DSI 通道数 | MIPI DSI 2 线（数据 D0、D1 加时钟），DSI v1.01.00、D-PHY v1.00.00；同一 FPC 另有 LVDS（D0–D3 加时钟），CM5 没有 LVDS，本候选按 DSI 用。面板一侧怎样在 MIPI 与 LVDS 之间选择：规格书未写，未知（初始化代码 20h = 90h 一行注“MIPI 2L”）。IM0：引脚表写“Polarity and Data Lane Swap signal”，p.5 的表只列 IM0 = 1 时三对 P/N 对调，两处写法都记下。驱动 IC 支持 2、3、4 线，面板只引出 2 线 | `nhd68-ctp` p.3 区 E 第 2 条；p.4；p.5 Polarity and Data Lane Selection；p.7 末段；`nhd68` p.4、p.7；`nv3051f` §2 p.5；`nhd68-init` 第 5 行 | — |
| P10 | 刷新方式与更新范围 | 视频模式，整帧：规格书只写 MIPI 视频模式；驱动 IC 为 RAMless，没有帧存，不能按窗口局部更新 | `nhd68-ctp` p.7 第 1 段；`nhd68` p.7；`nv3051f` §2 p.5 | 参考（源码）：RP1 的 DSI 驱动只以视频模式送像素（`linux-rp1-dsi:158–159`、`:178–179`） |
| P11 | 刷新率与像素时钟；与 RP1 DSI 的 200 MHz 上限对照 | 刷新率：未知（两份规格书都没写）。像素时钟：推荐时序表 PCLK 54 MHz；最小、最大：未知（规格书只给这一个值）。LVDS 模式另有 RxFCLK 30–71 MHz，不适用于 DSI。推荐时序表的 HS Total 600、VS Total 1280 与同表各段值不自洽（见计算列），刷新率不由它取标称 | `nhd68-ctp` p.7 Recommended Timing Values、p.19 LVDS Interface；`nhd68` p.7 | 计算：同表各段相加，水平 480（有效，P06）+ HFP 46 + HBP 44 + HS Pulse 2 = 572，垂直 1280（有效，P06）+ VFP 16 + VBP 8 + VS Pulse 2 = 1306（各段取 `nhd68-ctp` p.7 推荐时序表），与表中 HS Total 600、VS Total 1280 不同；按表中总数 $54 \times 10^6 / (600 \times 1280) \approx 70.31$ Hz；按各段相加 $54 \times 10^6 / (572 \times 1306) \approx 72.29$ Hz；每线 $54 \times 24 / 2 = 648$ Mbit/s；面板 HS 的 UI 为 1.11–12.5 ns（`nhd68-ctp` p.16），即每线约 80–901 Mbit/s；驱动 IC 数据手册另写 UI instantaneous Halfs 0.42–12.5 ns（`nv3051f` §7.3.3.1 p.144），即每线约 80–2381 Mbit/s；648 Mbit/s 在两个范围之内。参考（源码）：54 MHz 低于 `RP1DSI_DPI_MAX_KHZ` 200000（`linux-rp1-dsi-host:451`）；648 Mbit/s 在 80–1500 Mbit/s 之内（`:306`） |
| P12 | TE 是否接到面板座 | 不适用（视频模式）。面板座有 TE：第 19 脚“Tearing Effect Output”，命令示例有 TE ON（35h） | `nhd68-ctp` p.4、p.6 Example 3；`nhd68` p.4 | — |
| P13 | 驱动 IC 与其数据手册版本 | NV3051F-L；数据手册 Version 0.9，Jan. 2025（上海新相微电子） | `nhd68-ctp` p.3 区 E 第 1 条、p.11 Driver/Controller Information；`nhd68` p.3、p.10；`nv3051f` 封面 | — |
| P14 | 背光与控制方式 | LED 背光，4 串并联、每串 6 颗；VLED 15.6 / 18 / 19.2 V（最小、典型、最大，ILED = 170 mA），ILED 150 / 170 / 190 mA；表下注：背光按电流驱动，电压只作参考。控制方式：面板只引出 LED_K 与 LED_A，没有使能或 PWM 输入，也没有微控制器，恒流驱动与调光都在载板上；PWM 调光的方式与频率范围：未知（规格书未写）。驱动 IC 有 LEDPWM 输出，40 针 FPC 没有引出。控制协议：不适用（没有微控制器） | `nhd68-ctp` p.3 LED CIRCUIT DIAGRAM、p.4 第 1、2 脚、p.9 Electrical Characteristics 与表下注；`nhd68` p.3、p.4、p.9；`nv3051f` §1 p.4、§3.1 图 3.1 p.7 | — |
| P15 | 触摸层 | 带触摸的型号：有，电容式触摸（Capacitive Touch，10-point Multitouch）加盖板（图纸 LENS 0.70）；控制器 FT5426G；I²C（SCL、SDA 各需 4.7 kΩ 上拉），地址两份文档写法不同：规格书示例代码写 0x70（写）与 0x71（读），即 8 位写法（`nhd68-ctp` p.23）；FT5426G 数据手册写 default I2C address is 0x70（`ft5426g` §2.5 p.8），没写是 7 位还是 8 位，帧格式中的地址字段为 A[6:0]（同节 p.9）；SCL ≤ 400 kHz；复位 /RESET 低有效（`nhd68-ctp` p.5）；中断 /INT 的极性：未知（规格书 p.5 只写 Interrupt signal from touch panel module to host，FT5426G 数据手册的文字也未写）；两者走单独的 6 针 1.0 mm FPC。无触摸的型号：没有触摸层。1.0 不接触摸驱动（ADR-0039 决策 8） | `nhd68-ctp` p.3 区 E 第 1、2、5、6 条、侧视图与 CTP PIN DEFINE、p.5 Capacitive Touch Panel、p.21、p.23 Sample code；`ft5426g` §2.5 p.8–9；`nhd68` p.3 区 E | 计算：只以规格书示例代码为输入，8 位写地址 0x70 右移 1 位，7 位地址为 0x38 |
| P16 | 供电（各电源轨） | TFT 逻辑 VDD 3.3 V（2.5–3.6 V）；背光 VLED 18 V 典型（15.6–19.2 V，ILED = 170 mA 时）；触摸 VDD 3.3 V（2.7–3.6 V，只有带触摸的型号），I²C 上拉到 3.3 V。上电时序图中的电源写作 VCI | `nhd68-ctp` p.9 两表、p.3 CTP PIN DEFINE、p.20 Power ON/OFF Sequence；`nhd68` p.9 | — |
| P17 | 标称功耗 | 未知（规格书只给各轨电流）。各轨标称电流：IDD 55 典型、72 最大 mA（VDD = 3.3 V）；ILED 170 典型（150–190）mA；触摸 IDD 12 典型（6–24）mA，条件 1 point input | `nhd68-ctp` p.9；`nhd68` p.9 | 计算（典型）：无触摸 $3.3 \times 0.055 + 18 \times 0.17 \approx 3.24$ W，其中背光 3.06 W；带触摸再加 $3.3 \times 0.012 \approx 0.04$ W，约 3.28 W |
| P18 | 工作温度与存储温度 | 工作 −20 至 +70 °C；存储 −30 至 +80 °C（条件栏写 Absolute Max）；触摸层同（只有带触摸的型号） | `nhd68-ctp` p.9 两表、p.24 Quality Information；`nhd68` p.9、p.17 | — |

### HDMI：Newhaven NHD-5.0-HDMI-N-RSXP-CTU 与 NHD-5.0-HDMI-N-RSXP

两个型号相同的参数只写一次，不同处标“（无触摸）”。

| 编号 | 参数 | 标称（制造商） | 出处 | 计算或面板级资料（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | Newhaven Display International, Inc.；NHD-5.0-HDMI-N-RSXP-CTU（IPS，Touch Panel 栏写 PCAP (USB-HID)）与 NHD-5.0-HDMI-N-RSXP（无触摸）。模块与面板同厂：CTU 所用的面板列为 NHD-5.0-800480TF-ASXP-CTP，无触摸型号所用的面板列为 NHD-5.0-800480AF-ASXP | `nhd-ctu` 封面、p.3 区 A7 与区 E1、p.7 Technical Resource；`nhd-nt` 封面、p.3、p.7 | — |
| P02 | 资料 | 规格书 `nhd-ctu` 修订 5（08/13/2024）、`nhd-nt` 修订 5（08/15/2024）；用户指南 Rev 1.4（8/10/2021）；机械图（08/13/2024，Revision 栏“-”）；HDMI 接收器数据手册两份：规格书 p.7 链接的 slds190a 跳转到 SLDS190B（TFP401A-Q1，Revised March 2022），另有 SLDS120H（TFP401、TFP401A，Revised March 2022）；无触摸型号的面板规格书修订 5（12/08/2023）。链接、查询日期与 SHA-256 见出处表 | `nhd-ctu` p.2、p.7 HDMI Receiver Information；`nhd-nt` p.2；`nhd-ug` p.[8]；`nhd-dwg` 标题栏；`ti-tfp401a-q1` p.1；`ti-tfp401a` p.1；`nhd-panel-af` p.2 | — |
| P03 | 类别 | HDMI 输入的面板模块（非原生，R01）：TFT 面板加 Newhaven 的控制板，板上有 HDMI/DVI 接收器 TI TFP401A（原理图 U2 标 TFP401Ax，所装器件的后缀见 P13）、背光升压驱动 TI TPS61165、3.3 V 稳压器与 EDID EEPROM，CTU 另有触摸用的微控制器 PIC18LF2x。IPS TFT，Normally Black，Transmissive，属 S01 的透射式 TFT LCD。取非原生的理由见[非原生候选的理由与代价](#非原生候选的理由与代价) | `nhd-ctu` p.3 区 E1 第 1、4 条；p.4–6 原理图（U2、U6、U7、U4、U3）；p.7 Technical Resource；`dec-20-23` | — |
| P04 | 对角线 | 同一文档两值：5.0″（机械图的产品描述“5.0” 800x480 IPS HDMI TFT w/ Capacitive Touch”）；原理图 LCD1 符号标注“7.0" TFT DISPLAY 800 x 480 Pixels” | `nhd-ctu` p.3 区 E1；p.4 区 A7–B7（`nhd-nt` p.4 同处相同） | — |
| P05 | 有效显示区 | TFT AA 108.00 × 64.80 mm；VA 109.00 × 65.80 mm。（无触摸）TFT AA 108.00 × 64.80 mm，图上不标 VA，另标 BEZEL OPENING 110.70 × 67.50 mm | `nhd-ctu` p.3 正视图区 A1–C4；`nhd-dwg` 同；`nhd-nt` p.3 正视图 | — |
| P06 | 分辨率 | 800 × 480 像素 | `nhd-ctu` p.3 区 C2；p.8 EDID Timing | 计算： $\sqrt{800^2 + 480^2} / 5.0 \approx 186.6$ ppi；像素间距 0.135 mm（108.00 / 800） |
| P07 | 原生方向；横用所需的旋转；控制器能否交换行列 | 原生横屏：800 沿 108.00 mm 的长边，EDID 为 800 × 480；横用旋转 0°。模块不缩放，信号源必须送 800 × 480。控制器能否交换行列：未知。两份 TI 数据手册都只写接收器把解码的像素交给面板驱动电路，没有行列交换的描述。（无触摸）面板的源驱动 IC ST7262：数据手册只写水平与垂直扫描方向（HDIR、VDIR 两脚，或寄存器 19h 的 HDIR、VDIR 位），没有行列交换的描述；ST7262 对 CTU 所用面板的适用性未核实（P13） | `nhd-ctu` p.3 正视图、p.8 EDID Timing；`nhd-ug` p.[3] 第 8 条；`ti-tfp401a-q1` §7.1 p.12；`ti-tfp401a` §9.1 p.12；`st7262` §6.1 p.41、§6.2 p.44、§8.2.10 p.58 | — |
| P08 | 像素格式 | 接口：TMDS，24 位/像素（两份 TI 数据手册相同）；模块上的接收器配为每时钟 1 像素，以 24 位并行 RGB 送面板；原理图 LCD1 标注 24-bit Parallel RGB。（无触摸）面板接口 24-bit Parallel RGB | `ti-tfp401a-q1` §1 p.1；`ti-tfp401a` §1 p.1；`nhd-ctu` p.4 区 B4（TFP401 CONFIG）、区 A7–B7；`nhd-panel-af` p.3 区 E1 第 2 条 | — |
| P09 | 接口与 DSI 通道数（另写面板侧接口） | HDMI A 型全尺寸座，只传视频（Video only）；TMDS 三对数据加一对时钟。DSI 通道数：不适用。面板侧接口：接收器（U2）输出 24 位并行 RGB 加时钟、HSYNC、VSYNC、DE，经模块内部的 40 针 0.5 mm FPC 接面板 | `nhd-ug` p.[3] 第 8 条；`nhd-ctu` p.5 区 A5–B6（CN1）、p.4 区 A7–C8（LCD1）；`nhd-panel-af` p.3 区 E1 第 5 条、p.4 Pin Description | — |
| P10 | 刷新方式与更新范围 | 主机经 HDMI 逐帧送出像素流，接收器把解码的 24 位像素与控制信号直接交给面板驱动电路；DE 连续 1e6 个像素时钟没有跳变即判链路无效（两份 TI 数据手册相同）。更新范围：整帧（资料没有窗口或局部更新的描述）。命令模式与窗口更新：未知 | `ti-tfp401a-q1` §7.1 p.12、§7.4.2 p.16 Sync Detect；`ti-tfp401a` §9.1 p.12、§9.4.2.5 p.16 | — |
| P11 | 刷新率与像素时钟；与 RP1 DSI 的 200 MHz 上限对照 | 模块（EDID 时序，只有这一组）：Pixel Clock 32.00 MHz，H. Clock 34.48 kHz，V. Clock 65.68 Hz；H. Blank 128、V. Blank 45。另一份文档：用户指南的 Raspberry Pi 示例 `hdmi_cvt=800 480 60 6 0 0 0`，即 60 Hz（同行注释写 `#(800x600 pixels)`，照录）。（无触摸）面板时序表：DCLK 23 / 25 / 27 MHz（最小、典型、最大），一行 808 / 816 / 896 DCLK，一帧 488 / 496 / 504 行；同页 AC 表 HSYNC Period 55 / 60 / 65 µs。接收器 fODCK 25–165 MHz（每时钟 1 像素；两份 TI 数据手册相同）。RP1 DSI 的 200 MHz 上限：不适用（不经 RP1 的 DSI） | `nhd-ctu` p.8 EDID Timing（`nhd-nt` p.8 相同）；`nhd-ug` p.[6]；`nhd-panel-af` p.6 Timing Characteristics；`ti-tfp401a-q1` §6.7 p.7；`ti-tfp401a` §7.7 p.8 | 计算：EDID 总像素 928 × 525， $32.00 \times 10^6 / (928 \times 525) \approx 65.68$ Hz，与图中所印一致。按面板表：典型 $25 \times 10^6 / (816 \times 496) \approx 61.77$ Hz，最小 $23 \times 10^6 / (896 \times 504) \approx 50.93$ Hz，最大 $27 \times 10^6 / (808 \times 488) \approx 68.48$ Hz。EDID 的 32.00 MHz、928、525 都超出面板表的最大值，两份文档不一致，不择一 |
| P12 | TE 是否接到面板座 | 不适用（HDMI 输入；HDMI 座与面板 FPC 都没有 TE） | `nhd-ctu` p.5 区 A5；`nhd-panel-af` p.4 | — |
| P13 | 驱动 IC 与其数据手册版本 | 模块的控制器：规格书写 TI TFP401A；原理图 U2 标 TFP401Ax。规格书指向的数据手册：p.7 链接 slds190a，2026-11-14 取得时 TI 跳转到 SLDS190B（Automotive TFP401A-Q1，Revised March 2022）；另一份 TI 数据手册 SLDS120H（TFP401、TFP401A，Revised March 2022）是不同的文档号。所装器件的型号后缀与温度等级：未知。（无触摸）面板的源驱动 IC：Sitronix ST7262，数据手册 Version 0.4d（2019/06），取自 `nhd-panel-af` p.5 指向的制造商公开支持页。CTU 所用面板的驱动 IC：未知（`nhd-ctu` 未写） | `nhd-ctu` p.3 区 E1 第 1 条、p.4 区 E3（U2 下方的标注）、p.7 HDMI Receiver Information；`ti-tfp401a-q1` 封面；`ti-tfp401a` 封面；`nhd-panel-af` p.3 区 E1 第 1 条、p.5 Driver Information；`st7262` 封面 | 面板级资料（适用性未核实）：`nhd-panel-af-ctp` p.3 写 ST7262 |
| P14 | 背光与控制方式 | LED 背光，由模块上的 TPS61165 从模块输入升压驱动。LED 电流，原理图两处对读：背光配置表 `~60mA`（电阻 R29 开路，默认）与 `~90mA`（电阻 R29 短接），表的 Display 栏未列 RSXP；BOARD VERSIONS 中 CTU 与无触摸的 DNP 都含电阻 R29。（无触摸）面板额定 ILED 50 / 60 / 72 mA，VLED 19.6 / 21.1 / 23.1 V（ILED = 60 mA），同一文档另写 60mA @ 21.7V（引脚表）；LED 的串并联结构：未知。控制方式：CN4 两针排针的 PWM 脚直接接 TPS61165 的 CTRL，可作使能、PWM 与数字调光；VPWM 2.5 / 3.3 / 5.5 V，fPWM 5–100 kHz（VPWM = 3.3 V）；原理图上 CTRL（网络 BL_PWM）经电阻 R26（47.5 kΩ）上拉到模块输入，另经二极管 D8（1N4148WS，阳极在 BL_PWM 一侧）接网络 ACTIVE，ACTIVE 接接收器第 8 脚 SCDT；背光因此怎样动作，本提案不推断。控制协议的出处：制造商（背光不经微控制器） | `nhd-ug` p.[3] 第 3 条；`nhd-ctu` p.7 Electrical Characteristics、p.5 区 A1–C3（U6、电阻 R26、二极管 D8 与背光配置表）、p.4 区 D5（U2 第 8 脚接 ACTIVE）、p.6 区 E2–F5（BOARD VERSIONS）；`ti-tfp401a-q1` §5 表 5-1 p.5；`ti-tfp401a` §6 表 6-1 p.5；`nhd-panel-af` p.3 区 E1 第 3 条、p.4 第 1–2 脚、p.5 | 计算：面板 LED 典型 $21.1 \times 0.06 \approx 1.27$ W（无触摸型号的面板） |
| P15 | 触摸层 | CTU：有，Touch Panel 栏写 PCAP (USB-HID)。触摸控制器，同一文档两值：FT5426G（修订 4，02/15/2024，CTP Controller Upgraded from FT5426 to FT5426G）；原理图 CTP1 标注 Built-in Focal Tech FT5x06 Controller（原理图修订 1-1）。接口：模块上的 PIC18LF2x 经 I²C 读触摸控制器（中断与复位只接到它），再经 micro-USB B 座作 USB-HID 设备接主机；主机一侧只有 USB。模块上触摸控制器的 I²C 地址：未知。（无触摸）没有触摸层。1.0 不接触摸驱动（ADR-0039 决策 8） | `nhd-ctu` p.2 修订 4、p.7 Technical Resource、p.4 区 E7、p.6 区 A2–B5（U3）与区 A6–B8（CN2）；`nhd-ug` p.[3] 第 6 条；`nhd-nt` p.7 | 面板级资料（适用性未核实）：`nhd-panel-af-ctp` p.18 示例代码的 I²C 地址 0x70 与 0x71（8 位写法） |
| P16 | 供电（各电源轨） | 模块输入，同一文档两值：电气特性 VDD 5.0–7.0 V；机械图 Power Requirement: 5.0V。另一份文档：用户指南写 DC 5–7.5 V，电源至少 1 A。经 CN3 直流插座输入（中心正，内径 2.1 mm、外径 5.5 mm）；HDMI 与 USB 都不给模块供电（CN2 的 VBUS 经电阻 R25，电阻 R25 在三个版本都不装）。模块内由 3.3 V 稳压器供接收器（U2）、面板逻辑与触摸，背光由输入升压。HDMI 第 18 脚的 +5 V 供 EDID EEPROM，并经 10 kΩ 上拉 HPD | `nhd-ctu` p.7、p.3 区 E1 第 3 条、p.5 区 C1–D3、区 E1–E3、区 A5–B6、p.6 区 A6–B8 与区 E2–F5；`nhd-ug` p.[3] 第 4 条、p.[4] | — |
| P17 | 标称功耗 | 未知（规格书只给模块电流）。模块电流：IDD 典型 560、最大 590 mA（VDD = 5 V）；典型 420、最大 450 mA（VDD = 7 V）；条件中的背光电流与画面未写；CTU 与无触摸型号的规格书给同样的值 | `nhd-ctu` p.7；`nhd-nt` p.7 | 计算：5 V 时 $5 \times 0.56 = 2.80$ W（典型）、2.95 W（最大）；7 V 时 2.94 W（典型）、3.15 W（最大） |
| P18 | 工作温度与存储温度 | 模块：工作 −20 至 +70 °C，存储 −30 至 +80 °C（都标 Absolute Max）。模块上的接收器，两份 TI 数据手册各写一值：规格书指向的 TFP401A-Q1 为工作环境温度 −40 至 +85 °C（AEC-Q100 温度等级 3；封装附录中 TFP401AIPZPRQ1 同）；TFP401、TFP401A 为 0 至 70 °C（封装附录中 TFP401APZP 各订货号同）。所装器件是哪一档：未知（原理图只标 TFP401Ax，P13），不择一；模块与接收器的值也不择一。（无触摸）面板：工作 −20 至 +70 °C，存储 −30 至 +80 °C | `nhd-ctu` p.7、p.9 Quality Information、p.4 区 E3；`ti-tfp401a-q1` §1 p.1、§6.1、§6.3 p.6 与 Package Option Addendum（PDF 第 28 页）；`ti-tfp401a` §7.1、§7.3 p.6 与 Package Option Addendum（PDF 第 27 页）；`nhd-panel-af` p.5 | — |

### 两值并存与资料中的不一致

按 R04 两值都写，下表汇总，位置以各格为准。

| 候选 | 参数 | 值一 | 值二 | 同一文档 |
| --- | --- | --- | --- | --- |
| 原生 1 | 外形宽度（P31） | 91.5 mm（`td2-brief` p.2） | 91.46 mm（`td2-brief` p.4） | 是 |
| 原生 1 | 外形高度（P31） | 143.4 mm（`td2-brief` p.2、p.4） | 143.5 mm（`about.adoc:83`） | 否 |
| 原生 1 | 厚度（P31） | 14.92 mm，不含保护膜（`td2-brief` p.4） | 16 mm（`about.adoc:82`） | 否 |
| 原生 1 | 有效显示区（P05） | 62.1 × 110.4 mm（`td2-brief` p.2） | 62 × 110.5 mm（`about.adoc:85`） | 否 |
| 原生 1 | 可视区（P31） | 图上未注名称的 63.1 × 111.4 mm（`td2-brief` p.4） | 63 × 111.5 mm（`about.adoc:84`） | 否 |
| 原生 1 | CMIO 板用的 22 转 15 排线（P24） | 随屏附带（`about.adoc:131`） | 要另购（`about.adoc:232`） | 是 |
| 原生 2 | 对角线（P04） | 6.8″（`nhd68-ctp` p.3 区 E） | 6.75″（`nhd68-ctp` p.3 图纸） | 是 |
| 原生 2 | 推荐时序（P11） | HS Total 600、VS Total 1280（`nhd68-ctp` p.7） | 各段之和 572、1306（同表，和为计算） | 是 |
| 原生 2 | IM0（P09） | Polarity and Data Lane Swap signal（`nhd68-ctp` p.4） | 只列 P/N 对调（`nhd68-ctp` p.5） | 是 |
| 原生 2 | HS 的 UI（P11） | 1.11–12.5 ns（`nhd68-ctp` p.16） | UI instantaneous Halfs 0.42–12.5 ns（`nv3051f` §7.3.3.1 p.144） | 否 |
| 原生 2 | 触摸 I²C 地址的写法（P15） | 0x70（写）、0x71（读），8 位写法（`nhd68-ctp` p.23 示例代码） | default I2C address is 0x70，未写位数（`ft5426g` §2.5 p.8）；地址字段为 A[6:0]（同节 p.9） | 否 |
| 原生 2 | 第 4 脚名称（P32） | VDD（`nhd68-ctp` p.4） | VCC（`nhd68-ctp` p.3 图纸）；上电时序写 VCI（p.20） | 是 |
| 原生 2 | 无触摸规格书的版本（P02） | Revision “-”（`nhd68` p.2） | 图纸 Revision “1A”（`nhd68` p.3） | 是 |
| HDMI | 对角线（P04） | 5.0″（`nhd-ctu` p.3） | 原理图符号 7.0″（`nhd-ctu` p.4） | 是 |
| HDMI | 刷新率（P11） | 65.68 Hz（`nhd-ctu` p.8） | 60 Hz（`nhd-ug` p.[6]） | 否 |
| HDMI | 时序范围（P11） | EDID 32.00 MHz、928 × 525（`nhd-ctu` p.8，总像素为计算） | 面板表最大 27 MHz、896、504（`nhd-panel-af` p.6） | 否 |
| HDMI | 面板行周期（P11） | 808 / 816 / 896 DCLK（`nhd-panel-af` p.6） | HSYNC Period 55 / 60 / 65 µs（同页） | 是（比较经计算） |
| HDMI | LED 正向电压（P14） | 21.1 V 典型（`nhd-panel-af` p.5） | 60mA @ 21.7V（`nhd-panel-af` p.4） | 是 |
| HDMI | 触摸控制器（P15） | FT5426G（`nhd-ctu` p.2） | FT5x06（`nhd-ctu` p.4） | 是 |
| HDMI | 模块输入电压（P16） | VDD 5.0–7.0 V（`nhd-ctu` p.7） | 5.0V（`nhd-ctu` p.3）；5–7.5 V（`nhd-ug` p.[3]、p.[4]） | 前两者是 |
| HDMI | 接收器的型号（P13） | TFP401A（`nhd-ctu` p.3 区 E1） | 原理图 U2 标 TFP401Ax（`nhd-ctu` p.4 区 E3）；p.7 链接的数据手册为 TFP401A-Q1（`ti-tfp401a-q1`） | 前两者是 |
| HDMI | 接收器的工作温度（P18） | TFP401A-Q1 −40 至 +85 °C（`ti-tfp401a-q1` §6.3 p.6） | TFP401、TFP401A 0 至 70 °C（`ti-tfp401a` §7.3 p.6）；所装器件的等级未知 | 否 |
| HDMI | 工作温度（P18） | 模块 −20 至 +70 °C（`nhd-ctu` p.7） | 接收器见上一行 | 否 |
| HDMI | 无触摸型号的 CN2（P32） | 机械图画出 CN2（`nhd-nt` p.3） | BOARD VERSIONS 中无触摸不装 CN2（`nhd-nt` p.6） | 是 |

## D2：驱动路径

### 平台一侧

平台事实只取 e00-t00-sources.tsv 中类别为官方的 7 份资料（R13）；官方资料没写的项才引内核源码，写作参考（源码）。

**原生 DSI 的两个候选。**

- **SoC 一侧。** RP1 有两个 MIPI DSI 显示控制器，接两个共用的 4 线 MIPI D-PHY（`rp1-periph` 第 1 章 p.4；第 8 章 p.88）；RP1 经 PCIe 接 BCM2712，提供平台大部分对外 I/O（`bcm2712.adoc:5`）；CM5 有两个 4 线 MIPI 口，各可作 DSI 或 CSI-2（`cm5-ds` §1.3、§2.5.2），MIPI0 的 `SDA0` 接 RP1 的 GPIO38（`cm5-ds` §2.6.1），`CAM_GPIO0`、`CAM_GPIO1` 对应 RP1 的 GPIO34、GPIO35（`cm5-ds` §2.9.3）。`rp1-periph` 第 1 章 p.4 与 `bcm2712.adoc:5` 都是按 Raspberry Pi 5 写的；官方资料没有一句直接写 CM5 的 DSI 来自 RP1，也没有写 CM5 的哪个 MIPI 口接 RP1 的哪个 DSI 控制器，CM5 的 DSI 取自 RP1 是按读法 R09 写的；参考（源码）：CM5 板级设备树中 `dsi0`、`dsi1` 指向 `rp1_dsi0`、`rp1_dsi1`（`linux-cm5-dts:203–204`）。
- **RP1 文档的厚薄。** RP1 文档对 DSI 只有基址与一句说明：DSI 主机的像素接口（eDPI）可用于命令模式或视频模式的显示（`rp1-periph` §8.1 p.88）；寄存器级的做法只在内核源码中。寄存器基址、DMA、引脚、功能号与中断的分配不作本节的列（R13）。
- **线数、速率、像素时钟与刷新方式。** 官方：每口 4 线；CM5 没有 2 线的 DSI 口（`cm5-transition` p.3）；少于 4 线的面板能否接 4 线口：官方未写，未知。参考（源码）：线数取自面板驱动（`linux-rp1-dsi:350`），写入 `DSI_PHY_IF_CFG`（`linux-rp1-dsi-host:467`），设备树 `data-lanes` 为 1–4 个时读取线极性（`linux-rp1-dsi:465–466`）；每线 80–1500 Mbit/s 的 D-PHY 频段，超出时只打印错误（`linux-rp1-dsi-host:306`）；送入 DSI 的像素时钟上限 200 MHz（`linux-rp1-dsi-host:451`），在 `:464` 用作封顶计算，未见拒绝更高模式的检查；只以视频模式送像素，开显示前置视频模式、停止后回到命令模式（`linux-rp1-dsi:158–159`、`:178–179`）。两口的速率只照录原文，不作换算：`rp1-periph` 第 1 章 p.4 写 Together, they support 8Gbps of downstream traffic；`pi5-brief` p.1 写 a pair of four-lane 1.5Gbps MIPI transceivers。
- **MIPI 口的推荐默认（P20）：MIPI0。** 理由：① MIPI0 有专用的 I²C `SDA0`/`SCL0`（RP1 GPIO38/39），通常分配给 MIPI0；MIPI1 用的 `ID_SD`/`ID_SC` 通常留作识别 HAT 并控制 MIPI1 的设备（`cm5-ds` §2.6.1、§2.6.2）；② 在官方 CM5 IO Board 上，CAM/DISP 0 不需要 J6 跳线，CAM/DISP 1 要装 J6 两个跳线（`cm5io-ds` §3.2、§5.3）。受影响的判据：D2（P20、P21、P24）。核心一侧的 DSI 座接哪一个口在 kyto 目标全集 0.2 的 S13 定（R07），本提案只写推荐默认与理由。Raspberry Pi OS 的 overlay 以 1 号口为默认（`about.adoc:239`），这是软件默认，不是硬件差别。
- **TE（R17 的观察）。** RP1 Peripherals 的 GPIO 功能表写 GPIO16、GPIO17 的 a2 为 `MIPI0_DSI_TE`、`MIPI1_DSI_TE`（`rp1-periph` §3.1.1 表 4）；CM5 数据手册的 GPIO 功能表中这两格为空（`cm5-ds` §2.9.1 表 1），同节写没有命名功能的选择是保留的。两份官方资料不一致，本提案不推断哪一份对 CM5 成立。用 MIPI1 的 TE（GPIO17）会与首个实验台上 GPIO17 与 GPIO27 的回环（MD-01 写作 GPIO17–GPIO27）冲突，MIPI0 的 TE（GPIO16）可避开（`progress/projects/kyto-0.1.md:88` 的 MD-01；首个实验台的被测板为 Pi 5，`plans/kyto-0.1.md:82`）。CM5IO 的两个 22 针座上没有 TE 针（`cm5io-ds` 附录 A 图 4）。不做引脚分配。原生 2 与 HDMI 不用 TE（各自的 P12）；原生 1 按参考（源码）为视频模式，不用 TE（P10、P12）。
- **I²C 总线（P21）。** 接 MIPI0 时为 `SDA0`/`SCL0`，接 MIPI1 时为 `ID_SD`/`ID_SC`（`cm5-ds` §2.6.1、§2.6.2）；只写总线与出处，不做分配（R14）。CM5IO 上 CAM/DISP 0 座的 I²C 为 `SCL0`/`SDA0`，CAM/DISP 1 座的 I²C 经 J6 取自 `ID_SC`/`ID_SD`（`cm5io-ds` 附录 A 图 4，图注“Jumpers to be fitted if DPHY1 is used”）。
- **三屏上限。** CM5 最多同时驱动三个显示，类型可为 HDMI、DSI 或 DPI（`cm5-ds` §2.5）。原生 DSI 产品屏加两路外接 HDMI 正好三屏。

**HDMI 输入模块。**

- **SoC 一侧。** BCM2712 集成硬件视频缩放器（HVS）与可驱动两路 4Kp60 的 HDMI 控制器（`bcm2712.adoc:5`）；RP1 一侧没有 HDMI（`rp1-periph` 第 8 章 p.88 只列 VEC、DPI 与两个 MIPI D-PHY）；CM5 有两路 HDMI 2.0，各支持 4K（`cm5-ds` §1.3、§2.5.1）。
- **两路的差别。** 官方资料中两路能力相同；唯一写出的差别是走线偏斜，同一份数据手册两值并存：附录 B.2 写 HDMI0 对间偏斜小于 1 mm、HDMI1 小于 5 mm，表 5 列 `HDMI1_TX1_N`/`_P` 为 5.18 mm（`cm5-ds` 附录 B.2 p.35、§4.2.2 表 5 p.24）。固件或引导程序是否偏好某一路：官方资料未写，未知。
- **占用一路后的影响（P23）。** CM5 只有两路 HDMI（`cm5-ds` §2.5.1）；HDMI 候选占一路后，余下的一路即测试接口的外接 HDMI（`docs/decisions/0041-kyto-long-term-plan.md:206` 决策 36 的测试接口列有外接 HDMI；R06），整机不再有第二路对外 HDMI。两个 MIPI 口都空出。
- **电气配合。** `HDMIx_HOTPLUG`、`SDA`、`SCL`、`CEC` 都是 5 V 容限，可直接接 HDMI 座（`cm5-ds` 表 4）；CM5 的 HDMI 没有额外的 ESD 保护（`cm5-ds` §2.5.1）；CM5 断电时任何引脚都不得加外部电压，否则可能无法再上电（`cm5-ds` §4.2.1）。模块一侧的出处：HPD 经电阻 R2（10 kΩ）上拉到 HDMI 第 18 脚的 +5 V（DVI_IN_5V），EDID EEPROM U4 及 DDC 的上拉电阻 R16、R17 也取自 DVI_IN_5V（`nhd-ctu` p.5 区 A5–B6、区 C6–D8；P16）；接收器的 TMDS 输入是接 AVDD 的固定 50 Ω 单端终端，两份 TI 数据手册都写输入经内部电阻上拉到 AVDD（`ti-tfp401a-q1` §7.3.3 p.13、§6.3 p.6 Rt 45–55 Ω；`ti-tfp401a` §9.3.3 p.13、§7.3 p.6 Rt 45–55 Ω），模块上 AVDD 经 FB3 接 3.3 V 稳压器的输出（`nhd-ctu` p.4 区 C1–D5、p.5 区 C1–D3）。推论（由 `ti-tfp401a-q1` §7.3.3 与 `ti-tfp401a` §9.3.3、`nhd-ctu` p.4 区 C1–D5 与 p.5 区 C1–D3、`cm5-ds` §4.2.1 推出，非资料原文）：模块单独通电而 CM5 断电时，这一上拉经 HDMI 线加在 CM5 的 HDMI 数据脚上，与 `cm5-ds` §4.2.1 相抵。这一关系列入[非原生候选的代价](#非原生候选的理由与代价)；接在余下一路 HDMI 上的自带电源的外接显示是否属同一情形，本提案不判断。

**开发板（P24）。** 官方 CM5 IO Board 有两个 22 针 0.5 mm 的 MIPI DSI/CSI-2 两用 FPC 座，与 Pi 5 的屏与摄像配件兼容（`cm5io-ds` §1.3、§3.2）；Pi 5 有 2 个 4 线 MIPI 摄像与显示收发器（`pi5-brief` p.2）。两块板的不同：

| 方面 | 官方 CM5 IO Board | Pi 5 | 出处 |
| --- | --- | --- | --- |
| MIPI 座 | 2 个，22 针 0.5 mm | 2 个；Raspberry Pi 的排线在 Pi 5 一端为 22 路；针距与引脚表：未知（所列官方资料中没有） | `cm5io-ds` §1.3、§3.2；`about.adoc:178`；`pi5-brief` p.2 |
| 第二个座的 I²C | CAM/DISP 1 要装 J6 两个跳线 | 官方资料没有提跳线；两个座各接哪一路 I²C：未知 | `cm5io-ds` §3.2、§5.3；`about.adoc:283`、`:459` |
| 座上的其他针 | CAM/DISP 0 的第 17、18 针为 `CAM_GPIO0`、`CAM_GPIO1`；CAM/DISP 1 的第 17 针上拉、第 18 针不接；两座都没有 TE 针 | 未知 | `cm5io-ds` 附录 A 图 4 |
| 官方屏的识别 | Compute Module 不自动识别 DSI 屏，Linux 下要加 overlay | 自动识别 Touch Display 2 | `about.adoc:50`、`:52`、`:237–257` |
| HDMI 座 | 两个全尺寸 HDMI 2.0，5 V 经限流开关供给 HDMI 座 | 两路 4Kp60 HDMI；座型：官方资料未写，未知 | `cm5io-ds` §1.3、§2.3、§3.1；`pi5-brief` p.2 |
| 实验台回环 | — | GPIO17 与 GPIO27 的回环（MD-01 写作 GPIO17–GPIO27）在首个实验台的被测 Pi 5 上（MIPI1 的 TE 冲突） | `progress/projects/kyto-0.1.md:88`；`plans/kyto-0.1.md:82` |

注：本仓库的记录 `plans/kyto-0.1.md:87` 把 Pi 5 的 HDMI 写作 micro HDMI；这只是记录，不作 P24 的出处。

**与 `krepi/0.1/F01/T04` 的核对依据（P26、P27，R15）。** 该任务在 `211815f` 为 PLANNED，没有开工记录，也没有已合入的提案（`progress/projects/krepi-0.1.md:50`），所以按其任务行 D1 的三类核对：开发显示路径、显示与输入驱动的形态、渲染路径的硬件一侧（CPU 软件渲染或 VideoCore）（`plans/krepi-0.1.md:248`）。分界依负责人 2026-11-09 的已定输入第 2–4 条（`plans/krepi-id-migration.md:924–926`）与 krepi 的读法 K10（`plans/krepi-id-migration.md:1270–1271`）。开发显示的现行假设是经 Pi 5 的 HDMI，即 BCM2712（`docs/research/kyto-target/s-display.md:235`；`plans/kyto-0.1.md:95` 的采集设备接 Pi 5 的 micro HDMI）；`krepi/0.1/F01/T04` 仍在比较开发显示路径（`plans/krepi-id-migration.md:324` 的 OD-13），其 ADR 合入后以 ADR 为准。官方资料对 HVS 的平面能力、RP1 DSI 的 vblank 与旋转都没有写，是“未知”，不是与分界不合；本提案没有发现与已定分界不合的硬件事实，不按 TS-08 登记。

### 原生 1 的驱动路径

| 编号 | 参数 | 值 | 出处 | 参考（源码）或计算 |
| --- | --- | --- | --- | --- |
| P19 | SoC 一侧 | RP1 的 DSI；不占 HDMI。官方资料按 Pi 5 写 RP1 提供 DSI；CM5 上 MIPI 的 I²C 与 CAM_GPIO 在 RP1；CM5 的 DSI 取自 RP1 按读法 R09，直接的对应只见于参考（平台一侧） | `rp1-periph` 第 1 章 p.4、§8 p.88；`bcm2712.adoc:5`；`cm5-ds` §1.3、§2.5.2、§2.6.1、§2.9.3 | 参考（源码）：`linux-cm5-dts:203–204` |
| P20 | 接 CM5 的 MIPI 口 | MIPI0、MIPI1 都可用（两口都是 4 线，本屏按参考为 2 线）；推荐默认 MIPI0，理由见[平台一侧](#平台一侧)，对本屏而言第 ① 条最相关：触摸数据经 DSI 座（官方未写经哪一路 I²C）。官方文档对 Compute Module 写默认接标“1”的口，也可接标“0”的口（overlay 加 `,dsi0`） | `cm5-ds` §1.3、§2.5.2、§2.6.1、§2.6.2；`cm5io-ds` §3.2、§5.3；`about.adoc:127`、`:239`、`:254–256` | 参考（源码）：模组微控制器（0x45）与触摸（0x5d）都在所接口的 I²C 上（`td2-ovl7:20–37`）；overlay 默认接 DSI1 与 `i2c_csi_dsi`，参数 `dsi0` 改接 DSI0 与 `i2c_csi_dsi0`（`ovl-readme:6194–6195`；`td2-ovl7:13–14`、`:41–42`、`:120–124`） |
| P21 | 配置、背光与触摸所用的 I²C 总线 | 官方只写触摸数据经 DSI 座，配置与背光的总线：未知。DSI 座的 I²C：接 MIPI0 时为 `SDA0`/`SCL0`，接 MIPI1 时为 `ID_SD`/`ID_SC`；CM5IO 的 CAM/DISP 1 要装 J6 两个跳线才接通 I²C。只写总线，不做分配 | `about.adoc:127`、`:283`；`cm5-ds` §2.6.1、§2.6.2；`cm5io-ds` §3.2（route I2C signals）、§5.3 | 参考（源码）：总线上有模组微控制器（0x45）与 GT911（0x5d）两个设备，控制、背光与触摸都经它们（`td2-ovl7:20–37`；`td2-reg:15–26`） |
| P23 | HDMI 的占用 | 不适用（原生 DSI；两路 HDMI 都留给外接显示） | `cm5-ds` §2.5 | — |
| P24 | 开发板 | 两块板都能接同一块屏，线缆相同：Pi 5 与 CMIO 板（官方文档原文 all CMIO Boards）都用 22 路转 15 路的 Standard – Mini Display FFC，22 路的小端接主板；供电都经随附的 GPIO 电源线接 40 针座。不同之处：① Pi 5 自动识别本屏，Compute Module 不自动识别，Linux 下要加 `dtoverlay=vc4-kms-dsi-ili9881-5inch`（接 0 号口加 `,dsi0`）；② CM5IO 的 CAM/DISP 1 要装 J6 两个跳线，CAM/DISP 0 不用；③ 排线在主板一端的触点朝向：Pi 5 朝以太网与 USB-A 口，CMIO 板朝下；④ 同一份官方文档对 CMIO 板用的排线有两种写法：连接表写随屏附带，Compute Module 一节写另购；简介写随附排线。TE 与实验台回环的冲突：未知（刷新方式只有参考出处；按参考为视频模式时不适用） | `about.adoc:50`、`:52`、`:131`、`:178`、`:191`、`:201–206`、`:232`、`:237–256`、`:281–283`、`:294–298`；`cm5io-ds` §3.2、§5.3；`pi5-brief` p.2；`td2-brief` p.1 第 3 段 | — |
| P25 | krepi 侧需要的驱动与固件依赖 | ① DSI 主机与 D-PHY：RP1 的 DSI，寄存器级文档不足（平台一侧）。② 面板初始化序列的出处：制造商与官方资料都没有，未知。③ 模组微控制器（ATtiny88）的协议：制造商资料中未知；ATSHA204A 的用途与协议：未知；微控制器固件的版本与更新方式：未知。④ 背光：官方只写桌面的亮度设置（P14），控制路径：未知；参考（源码）为经模组微控制器（见参考列 ③）。⑤ 触摸：1.0 不接（ADR-0039 决策 8）。⑥ 固件依赖：Compute Module 不自动识别本屏，Raspberry Pi OS 下靠 overlay；CM5 上没有 DispmanX 的固件支持；官方排障一节要求最新的 Raspberry Pi OS 与 EEPROM 引导固件，未写本屏对固件的具体依赖。krepi 中的驱动属 krepi 目标全集 0.2「设备权限、输入与显示」（本任务不含）；krepi 下是否依赖 Raspberry Pi 固件：未知 | `rp1-periph` §8.1 p.88；`td2-brief` p.2 Volatile memory、Non-volatile memory；`about.adoc:52`、`:237`、`:495`；`cm5-transition` p.7 | 参考（源码）：② 初始化序列在 `ili9881c:1658–1844`，按页切换后写寄存器（`:2454–2459`）；上电顺序为开电源、复位、送初始化序列、开 TE、退出睡眠、开显示（`:2468–2516`）；命令在 LP 模式下发（`:2923`）。③ 微控制器在 I²C 0x45（`td2-ovl7:20–27`），寄存器 0x01 为 ID、0x02 为 POWERON（bit0 `LCD_RESET`、bit1 `CTP_RESET`）、0x03 为 PWM（`td2-reg:15–26`）；面板复位经微控制器的 GPIO 0、低有效（`td2-ovl7:57`）；参考源码中未见对 ATSHA204A 的访问 |
| P26 | 与开发显示的路径是否相同 | 不同：现行假设的开发显示经 Pi 5 的 HDMI（BCM2712），本屏走 RP1 的 DSI；HDMI 上的结果不能说明 DSI 路径可用。`krepi/0.1/F01/T04` 的 ADR 合入后以 ADR 为准 | `docs/research/kyto-target/s-display.md:235`；`plans/kyto-0.1.md:95`；R15 | — |
| P27 | 与 `krepi/0.1/F01/T04` D1 三类的配合 | ① 开发显示路径：与本屏不同路（P26）；同一块屏可在 Pi 5 与 CM5IO 的 MIPI 座上走与产品相同的 RP1 DSI 路径（P24）。② 显示与输入驱动的形态：RP1 的 DSI 主机与 D-PHY 加面板初始化命令；模组微控制器的协议与作用在制造商资料中未知，参考（源码）：另要模组微控制器的 I²C 驱动，面板复位与背光都经它（P25 参考列）；触摸 1.0 前不接驱动；本屏没有按键输入。③ 渲染路径的硬件一侧：扫描路径是 RP1 的 DSI 经 PCIe 读 BCM2712 主存中的帧缓冲，RP1 的内部总线可让（allows）摄像与显示的实时流量优先于 USB 与以太网；HVS 与 HDMI 控制器在 BCM2712 内；这一路径对 CPU 软件渲染或 VideoCore 渲染有无限制、HVS 能否送 RP1 的 DSI：官方资料未写，未知。横用的 90° 或 270° 旋转按参考不由面板控制器完成（P07），RP1 的 DSI 能否在扫描时旋转：未知 | `plans/krepi-0.1.md:248`；`rp1-periph` 第 1 章 p.4、第 2 章 p.6；`bcm2712.adoc:5`；R15 | 计算：帧缓冲 $720 \times 1280 \times 4 = 3686400$ B（XRGB8888）；按每像素 3 字节为 2764800 B。不写渲染性能 |

### 原生 2 的驱动路径

| 编号 | 参数 | 值 | 出处 | 参考（源码）或计算 |
| --- | --- | --- | --- | --- |
| P19 | SoC 一侧 | RP1 的 DSI；不占 HDMI。官方资料按 Pi 5 写 RP1 提供 DSI；CM5 上 MIPI 的 I²C 与 CAM_GPIO 在 RP1；CM5 的 DSI 取自 RP1 按读法 R09，直接的对应只见于参考（平台一侧） | `cm5-ds` §1.3、§2.5.2、§2.6.1、§2.9.3；`rp1-periph` 第 1 章 p.4；`bcm2712.adoc:5` | 参考（源码）：`linux-cm5-dts:203–204` |
| P20 | 接 CM5 的 MIPI 口 | MIPI0 与 MIPI1 对本屏相同；本屏引出 2 线（P09），CM5 没有单独的 2 线 DSI 口；4 线口能否以 2 线运行：官方未写，未知。推荐默认 MIPI0，理由见[平台一侧](#平台一侧)；对本屏而言，带触摸的型号的触摸 I²C 可接 `SDA0`/`SCL0`，CAM/DISP 0 座另有两根 GPIO（P24） | `cm5-ds` §1.3、§2.5.2、§2.6.1；`cm5-transition` p.3；`cm5io-ds` §3.2、§5.3 | 参考（源码）：RP1 的 DSI 驱动按面板的线数配置（`linux-rp1-dsi:350`；`linux-rp1-dsi-host:467`）；`vc4-kms-dsi-generic` 有 two-lane 参数（`ovl-readme:6137`、`:6159`） |
| P21 | 配置、背光与触摸所用的 I²C 总线 | 面板配置走 DSI 本身（规格书：显示须经 MIPI 初始化），背光没有总线；只有带触摸的型号的触摸用 I²C：接 MIPI0 时为 `SDA0`/`SCL0`，接 MIPI1 时为 `ID_SD`/`ID_SC`。只写总线，不做分配；无触摸的型号不用 I²C | `nhd68-ctp` p.6 NOTE；`cm5-ds` §2.6.1、§2.6.2 | — |
| P23 | HDMI 的占用 | 不适用（原生 DSI；两路 HDMI 都留给外接显示） | `cm5-ds` §2.5 | — |
| P24 | 开发板 | 两块板都不能直接接，需要转接板：CM5IO 的 MIPI 座为 22 针 0.5 mm，Pi 5 一端的排线为 22 路，面板为 40 针 0.5 mm FPC（带触摸的型号另有 6 针 1.0 mm 的触摸 FPC）；CM5IO 的 22 针座只有 4 对数据、时钟、I²C、两根 GPIO（只在 CAM/DISP 0）与 +3.3 V，没有背光电源，面板背光要约 18 V、170 mA 的恒流。转接板的内容属「屏幕与键盘模块原型」（任务行“不含”的屏幕的转接与接线原型），不在本任务。现成的转接板：制造商资料没有列出，未知。CM5IO 座上 +3.3 V 能供多大电流：官方资料未写，未知（面板要 55–72 mA，触摸另要 12–24 mA）。Pi 5 座的引脚定义：未知。TE 与实验台回环：不适用（视频模式） | `cm5io-ds` §1.3、§3.2、§5.3、附录 A 图 4；`nhd68-ctp` p.3 区 E 第 3、5 条、p.4、p.9；`pi5-brief` p.2；`about.adoc:178` | — |
| P25 | krepi 侧需要的驱动与固件依赖 | ① DSI 主机与 D-PHY：RP1 的 DSI，寄存器级文档不足（平台一侧）。② 面板初始化：制造商的初始化代码页给出一份初始化序列：经 FFh 依次写 30h、52h 与页号切换页，写入一组厂商寄存器，最后写 36h = 02h、11h（Sleep Out）、延时 200 ms、29h（Display On）、延时 20 ms；页切换的写法与 NV3051F-L 数据手册的 FFh 命令一致。各条命令用哪种 DSI 包（DCS 或 Generic、LP 或 HS）：未知（页面未写）。规格书：用 MIPI 时须先经 MIPI 初始化，此时 SPI 不能访问寄存器。③ 复位：RESX 低脉冲 ≥ 10 µs，复位完成 ≤ 5 ms（Sleep In 时）或 ≤ 120 ms（Sleep Out 时）。④ 背光：面板没有控制接口，背光驱动取决于载板上的 LED 驱动器。⑤ 触摸（带触摸的型号）：FT5426G，1.0 不接（ADR-0039 决策 8）。⑥ 固件：面板一侧没有要加载的固件（没有微控制器）；RP1 的 DSI 对 Raspberry Pi 固件的依赖：官方资料未写，未知；CM5 数据手册写官方不支持的第三方屏要自备驱动 | `rp1-periph` §8.1 p.88；`nhd68-init`；`nv3051f` §5.2.35 p.60；`nhd68-ctp` p.6 NOTE、p.20 Reset Timing 与 Power ON/OFF Sequence、p.22；`nhd68` p.5、p.16；`cm5-ds` §2.5.2 | 参考（源码）：RP1 驱动的命令传输为 `rp1dsi_host_transfer`（`linux-rp1-dsi:386–410`）。Raspberry Pi 内核树中没有这块面板的驱动：overlays README 检索 nv3051 与 newhaven 为 0 处（`ovl-readme`）；`drivers/gpu/drm/panel/` 中 Newvision 只有 NV3051D 等，不是同一 IC（`linux-panel-ea17ae0`） |
| P26 | 与开发显示的路径是否相同 | 不同：现行假设的开发显示经 Pi 5 的 HDMI（BCM2712），本屏走 RP1 的 DSI；`krepi/0.1/F01/T04` 的 ADR 合入后以 ADR 为准 | `docs/research/kyto-target/s-display.md:235`；`plans/kyto-0.1.md:95`；R15 | — |
| P27 | 与 `krepi/0.1/F01/T04` D1 三类的配合 | ① 开发显示路径：不同路（P26）；开发板上要经转接板才走与产品相同的 RP1 DSI 路径（P24）。② 显示与输入驱动的形态：RP1 的 DSI 主机与 D-PHY 加面板初始化命令（P25），复位与背光由载板信号；输入一侧只有带触摸的型号的触摸，1.0 前不接。③ 渲染路径的硬件一侧：同原生 1，扫描经 RP1 的 DSI，对 CPU 软件渲染或 VideoCore 渲染的限制：官方资料未写，未知；横用的 90° 旋转（P07）能否由显示硬件做：未知 | `plans/krepi-0.1.md:248`；`progress/projects/krepi-0.1.md:50`；`rp1-periph` 第 1 章 p.4；`bcm2712.adoc:5` | 计算：帧缓冲 $480 \times 1280 \times 4 = 2457600$ B（XRGB8888）。不写渲染性能 |

### HDMI 模块的驱动路径

| 编号 | 参数 | 值 | 出处 | 参考（源码）或计算 |
| --- | --- | --- | --- | --- |
| P19 | SoC 一侧 | BCM2712 的 HDMI，不经 RP1。CTU 的触摸（1.0 不接）经 USB | `bcm2712.adoc:5`；`cm5-ds` §2.5、§2.5.1；`rp1-periph` 第 8 章 p.88 | — |
| P20 | 接 CM5 的哪一路 HDMI | HDMI0 或 HDMI1，两路能力相同（平台一侧）。推荐默认：产品屏接 HDMI0，HDMI1 留作测试接口的外接 HDMI（P23）。理由弱：只依据走线偏斜（HDMI0 小于 1 mm，HDMI1 小于 5 mm 或表 5 的 5.18 mm），两者都小于 `cm5-ds` §2.5.1 所写对间 25 mm 的匹配要求，取 HDMI1 同样可行；最终由 kyto 载板的设计定。受影响的判据：D2（P20、P23） | `cm5-ds` §2.5.1、§4.2.2 表 5、附录 B.2 | — |
| P21 | 配置、背光与触摸所用的 I²C 总线 | 不占 `SDA0`/`SCL0` 与 `ID_SD`/`ID_SC`。模块没有配置总线：接收器的模式由引脚接法定（两份 TI 数据手册的模式表相同）；EDID 经 HDMI 的 DDC，用 CM5 专用的 `HDMIx_SDA`、`HDMIx_SCL` 脚；背光经 CN4 的 PWM；触摸经 USB。ADR-0039 决策 8 的载板触摸预留（I²C 与中断）本候选不用 | `cm5-ds` §2.6.1、§2.6.2、表 4；`nhd-ctu` p.4 区 B4；`ti-tfp401a-q1` 表 7-2 p.15；`ti-tfp401a` 表 9-2 p.15；`nhd-ug` p.[3] 第 3、6 条；`docs/decisions/0039-kyto-form-families-and-cm5-platform.md:81` | 参考（源码）：该 dtsi 中 `ddc0`、`ddc1` 两节点为 disabled（`linux-cm5-dts:244–250`） |
| P23 | 占用哪一路 HDMI 与对外接显示的影响 | 占用 CM5 两路 HDMI 中的一路（推荐默认 HDMI0）；余下的一路即测试接口的外接 HDMI，整机不再有第二个对外 HDMI。产品屏加外接 HDMI 占两屏，在三屏上限之内；两个 MIPI 口都不占。本模块只收 800 × 480，不缩放。两路同时输出时 HVS 的限制：未知（官方资料未写） | `cm5-ds` §2.5、§2.5.1；`docs/decisions/0041-kyto-long-term-plan.md:206`；`nhd-ug` p.[3] 第 8 条 | — |
| P24 | 开发板 | 两块板都能接，都经 HDMI，不用 DSI 座（CM5IO 的 J6 跳线不涉及）。CM5IO：两个全尺寸 HDMI 2.0 座，用 HDMI A–A 线接模块 CN1。Pi 5：两路 4Kp60 HDMI 输出；座型：官方资料未写，未知；所需线缆：未知。两处相同：同一 BCM2712 的 HDMI 控制器。两处都要给模块另接直流电源（5–7.5 V，中心正，2.1/5.5 mm，至少 1 A）。CTU 的触摸：micro-USB 线接开发板的 USB-A 口，1.0 不接驱动。背光 PWM（可选）：CN4 接开发板的 GPIO 输出，所用引脚不在本提案分配。用户指南给的 Raspberry Pi `config.txt` 设置在 Pi 5 与 CM5 上是否适用：未知（官方资料未写）；用户指南另写多数 HDMI 源经 EDID 自动识别。TE 与实验台回环：不适用 | `cm5io-ds` §1.3、§2.3、§3.1、§3.4；`pi5-brief` p.2；`bcm2712.adoc:3`、`:5`；`nhd-ug` p.[3] 第 4、6、8 条、p.[4]、p.[6]；`nhd-ctu` p.6 区 A7、区 E2–F5 | — |
| P25 | krepi 侧需要的驱动与固件依赖 | ① HDMI 输出：BCM2712 的 HVS 与 HDMI 控制器（含 PHY）的驱动；寄存器级资料：官方资料没有，未知。② 面板初始化序列：不需要，接收器由引脚配置，没有配置总线；面板的 RGB 模式由 HSYNC、VSYNC、DE 的接法选，模块三者都接。③ 显示模式：固定 800 × 480，时序取规格书的 EDID（P11）；可经 DDC 读模块上的 EDID EEPROM，也可按规格书写定。④ 背光：可选，一路 5–100 kHz 的 PWM 输出到 CN4；CTRL 经电阻 R26 上拉到模块输入，另经二极管 D8 接接收器的 SCDT（网络 ACTIVE）（原理图，见 P14；只写连接，不推断背光的行为）。⑤ 模块微控制器：显示与背光一侧没有微控制器；只有 CTU 的触摸经 PIC18LF2x 作 USB-HID；模块有固件标识（修订 5 记 Firmware ID Updated on Mechanical Drawing and CTP Registers），固件在哪个器件上运行、来源与更新方式：未知；HID 报告描述符与报告格式：未知；触摸 1.0 不接（届时 krepi 需要 USB 主机与 HID 驱动） | `bcm2712.adoc:5`；`nhd-ctu` p.4 区 B4、区 C7、区 D5、p.8 EDID Array 与 EDID Timing、p.5 区 A1–C3、区 C6–D8、p.2 修订 5；`nhd-panel-af` p.4 RGB Interface Mode Selection；`nhd-ug` p.[3] 第 3、6 条 | 参考（源码）：`hdmi0`、`hdmi1` 的 hdmi 与 bvb 时钟、`hvs` 的 core 与 disp 时钟都取自 `firmware_clocks`（`linux-cm5-dts:252–267`），即 Raspberry Pi 的 Linux 中这些时钟经固件接口取得；krepi 是否同样依赖固件提供这些时钟：未知 |
| P26 | 与开发显示的路径是否相同 | 相同（现行假设）：开发显示经 Pi 5 的 HDMI（BCM2712），本候选同为 BCM2712 的 HDMI。不同处：板子（CM5 与 Pi 5）、本模块只收 800 × 480；Pi 5 的座型未知（P24）。`krepi/0.1/F01/T04` 的 ADR 合入后以 ADR 为准 | `docs/research/kyto-target/s-display.md:235`；`plans/kyto-0.1.md:95`；R15 | — |
| P27 | 与 `krepi/0.1/F01/T04` D1 三类的配合 | ① 开发显示路径：与开发显示同一控制器（P26），开发显示的 HDMI 驱动工作可直接用于产品屏。② 显示与输入驱动的形态：沿用 HDMI 驱动（HVS 加 HDMI 控制器），不需要面板初始化命令；输入一侧只有 CTU 的 USB-HID 触摸，1.0 不接。③ 渲染路径的硬件一侧：扫描在 BCM2712 内，经 HVS 到 HDMI 控制器；对 CPU 软件渲染与 VideoCore 渲染的限制：官方资料未写，未知；HVS 的平面数与旋转能力：未知。原生横屏，不需要旋转（P07） | `plans/krepi-0.1.md:248`；`bcm2712.adoc:5`；R15 | 计算：帧缓冲 $800 \times 480 \times 4 = 1536000$ B（XRGB8888）。不写渲染性能 |

## D3：交期、样件到位条件与配合项

### 渠道（P28）

CP-2 的数值只作比较输入，不作承诺；D5 之前不重查，ADR 引用查询日期（R18）。查询日期都是 2026-11-14（America/Los_Angeles），表中的查询时间写 UTC（即 2026-11-15）；页面以通用 User-Agent 取得，不带 Cookie 与个人信息，没有登录、建账户、询价或索样；保存的副本在项目组工件目录 `kyto/0.1-e00-t00/sources/` 下各自的新目录，各目录有访问记录（时间、方法、HTTP 状态），其中原生 1 四个渠道目录与原生 2 的 `newhaven-nhd-6.8-product-pages-2026-11-14/` 的 `access.txt` 是取页后据起草笔记补写的（后者的时间与 HTTP 状态另有取页时保存的 `access-times.txt` 与响应头），时间与副本的文件修改时间一致。页面没写的项写“未知”。

**原生 1。** 制造商简介的标价为 40 美元（`td2-brief` p.3 List price）。

| 渠道 | 料号 | 单价 | 库存状态 | 最小订购量 | 标称交期 | 查询时间（UTC） | 保存副本与 SHA-256 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| PiShop US（`cp2-pishop`） | SC1975（页面 mpn） | 54.95 美元 | IN STOCK，页面数据 stock 138 | 未知（页面未写；数量框最小值 1） | 未知（页面只写 In Stock & Ready to Ship!） | 2026-11-15 03:26:52 | `cp2-pishop-sc1975-20261114/RPi-Display2-5.html`；`7d2945889332034b28f74688e3c1112e936deb00fd49f994bfbbb032c3bc7f59` |
| SparkFun（`cp2-sparkfun`） | LCD-29427（页面没有 SC1975，按品名对应） | 53.95 美元，数量阶梯为空 | In stock | 未知 | 未知 | 2026-11-15 03:26:53 | `cp2-sparkfun-lcd-29427-20261114/raspberry-pi-touch-display-2-5-portrait.html`；`c467f46761b205c9cf801241692a4724c5a1dc6559d150d411df637f328d8a8b` |
| Pimoroni 美元店面（`cp2-pimoroni`） | SC1975 | 41.00 美元 | OutOfStock（页面结构化数据） | 未知（数量规则最小值 1） | 未知 | 2026-11-15 03:27:47 | `cp2-pimoroni-td2-5-20261114/raspberry-pi-touch-display-2-5-portrait.html`；`90dcf30f97b5a26bbcbeb688ecd6adf790a3fc8499f8febf7032b0954fa681b2` |
| The Pi Hut（`cp2-thepihut`） | SC1975 | 38.40 英镑（含增值税） | In stock，页面数据 inventory_quantity 60 | 未知（数量规则最小值 1） | 未知 | 2026-11-15 03:27:48 | `cp2-thepihut-td2-5-20261114/raspberry-pi-touch-display-2-5-portrait.html`；`afed435c8635565d5e52b146cede55561d2e3c754e57f23d5cded1a474a8a055` |

单价区间（三个美元渠道）：41.00–54.95 美元；英国渠道另列，不换算。raspberrypi.com 的产品页返回 403（Cloudflare 校验页，副本 `cp2-rpi-product-td2-20261114/touch-display-2.html`，SHA-256 `d8239552e16dd40ad647d0a3d53f27f6f0be7405e9b176df82af40e8dba817db`，不是产品页，不作出处）；DigiKey、Mouser、Newark/Farnell 拒绝访问，没有保存，不取值。

**原生 2。**

| 渠道 | 型号 | 单价 | 库存状态 | 最小订购量 | 标称交期 | 查询时间（UTC） | 保存副本与 SHA-256 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Newhaven 官网网店（`nhd68-store-ctp`） | NHD-6.8-4801280AF-ASXP-CTP | 72.90 美元（只此一价） | IN STOCK，页面数据 available_to_sell 342、available_for_backorder 0 | 未知（页面未写；数量框最小值 1） | 未知（只有页面模板的弹窗写请联系销售询问交期） | 2026-11-15 03:27:53 | `newhaven-nhd-6.8-product-pages-2026-11-14/ctp-product-page.html`；`8836b03b0f4f3f97c3eab60e22f8f68c11a3145f462d9e2a026ca78f14dd764d` |
| Newhaven 官网网店（`nhd68-store`） | NHD-6.8-4801280AF-ASXP | 58.19 美元（只此一价） | IN STOCK，available_to_sell 343、available_for_backorder 0 | 未知（同上） | 未知（同上） | 2026-11-15 03:30:42 | `newhaven-nhd-6.8-product-pages-2026-11-14/nt-product-page.html`；`e33da4657f6cb20df2cf1c4832d4738ef7c6581de55e0fdd9d15eb94896326cc` |

两个产品页的 Low Stock Product 弹窗（两页都有，是页面模板）中有“Buy from Our Distributors”一段，请读者以本型号（弹窗中写出型号）到 RS、DigiKey、Mouser Electronics、Master Electronics、Online Components、Luna Electronic 的网站检索；弹窗只链接各经销商的 Newhaven 供应商页（Luna Electronic 为其首页），没有给出本型号在这些经销商处的链接、价格或库存，所以不取值，也不读作缺货。RS、DigiKey、Mouser 拒绝访问，没有读取，不取值。

**HDMI。**

| 渠道 | 型号 | 单价 | 库存状态 | 最小订购量 | 标称交期 | 查询时间（UTC） | 保存副本与 SHA-256 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Newhaven 官网网店（`nhd-page-ctu`） | NHD-5.0-HDMI-N-RSXP-CTU | 89.20 美元（只此一价，数量阶梯为空） | IN STOCK，页面数据 available_to_sell 3、available_for_backorder 0；同页的 Low Stock Product 弹窗是否对本型号显示：未知 | 未知（数量框最小值 1） | 未知（只有弹窗写请联系销售询问交期） | 2026-11-15 03:28:16 | `cp2-newhaven-nhd-5.0-hdmi-n-rsxp-ctu-20261114/page.html`；`a2196350620d0d5b5478ea5dc740a4aee39b3da52674aef15d853fef804a8cb7` |
| Newhaven 官网网店（`nhd-page-nt`） | NHD-5.0-HDMI-N-RSXP | 74.75 美元（只此一价） | IN STOCK，available_to_sell 904、available_for_backorder 0 | 未知（同上） | 未知（同上） | 2026-11-15 03:28:59 | `cp2-newhaven-nhd-5.0-hdmi-n-rsxp-20261114/page.html`；`74a3681d8a9faf1e730499eb47e52a32ac9a93d53755f305fb1790cc116ef8ab` |

DigiKey、Mouser、Online Components 拒绝访问，没有保存，不取值。

### 停产、限购与运输限制（P29）

只写有出处的项；替代件与生命周期的判断不写（R18，ADR-0041 的 DB08 写明 0.1 的提案不受约束）。

| 候选 | 停产与生产期限 | 限购与运输限制 | 出处 |
| --- | --- | --- | --- |
| 原生 1 | 至少生产到 2030 年 1 月 | 四个渠道页面都没写，无出处 | `td2-brief` p.2 Production lifetime；P28 的四个页面 |
| 原生 2 | 无出处（两份规格书与两个产品页都没写） | 无出处 | `nhd68-ctp`；`nhd68`；`nhd68-store-ctp`；`nhd68-store` |
| HDMI | 本件自身的停产通知或生产期限：未知（无出处；两份规格书、用户指南与两个产品页都没写） | 无出处 | `nhd-ctu`；`nhd-nt`；`nhd-ug`；`nhd-page-ctu`；`nhd-page-nt` |

### 样件到位条件（P30）

三个候选的样件采购都须负责人按 TS-11 授权，写在选型 ADR 中（D5）。建议的数量按 DB20：样件在 Pi 5 与 CM5IO 上分别记录（`docs/decisions/0041-kyto-long-term-plan.md:268`；R18）。开箱核对项按 CP-2：型号、数量、外观、随附资料。

| 候选 | 建议数量与理由 | 另需的配件（同在授权之内） | 开箱核对项 | 出处 |
| --- | --- | --- | --- | --- |
| 原生 1 | 2 块：Pi 5 与 CM5IO 各接 1 块，两处分别记录 | 随附排线与电源线（P24）；CMIO 板用的排线，官方文档一处写随附、一处写另购，须另购时一并在授权之内；CM5IO 上试 CAM/DISP 1 时要 J6 的两个跳线 | 型号（Touch Display 2 – 5″ Portrait；包装上的订货号是否为 SC1975）；数量；外观（简介写显示面易碎、可能碎裂，检查有无裂纹；PCB 与连接器无损）；随附资料与附件（GPIO 电源线、两根排线、8 颗 M2.5 螺钉；官方文档对 CMIO 用排线是否随附有两种写法，见 P24） | `td2-brief` p.1 第 3 段、p.5 第 8、11 条；`about.adoc:107–112`、`:131`、`:232`；`cm5io-ds` §5.3 |
| 原生 2 | 选定型号 2 件：Pi 5 与 CM5IO 各 1 件 | 两块开发板都要转接板与 18 V 恒流背光（P24），转接板的设计与制作属 kyto 目标全集「屏幕与键盘模块原型」，不在本任务，样件到货后要它才能上电 | 型号（背面标签印 NEWHAVEN DISPLAY 加型号与 YYWW，TFT 标签印 NHD-6.8-4801280AF-ASXP_Rev1A；带触摸的型号的触摸 FPC 另有 NHD-CTP-6.8A_Rev1A 标签）；数量；外观（盖板或偏光片、两条 FPC 与补强、保护膜）；随附资料（对照规格书 Revision “-”、06/23/2026） | `nhd68-ctp` p.3 背视图标签；`nhd68` p.3 |
| HDMI | 2 块 CTU：Pi 5 与 CM5IO 各接 1 块；CTU 保留触摸层，与无触摸型号只差触摸与厚度（P31）。另一种组合：1 块 CTU 加 1 块无触摸型号 | 直流电源（5–7.5 V，至少 1 A，中心正，2.1/5.5 mm 插头）；CM5IO 用的 HDMI A–A 线；Pi 5 用的 HDMI 线（Pi 5 的座型按官方资料未知，P24）；触摸用的 micro-USB 线（可选） | 型号（部件标签 NHD-5.0-HDMI-N-RSXP-CTU 与 Date Code）；数量；外观（正面与下缘 FPC 无破损，下缘 FPC 无受拉、无折痕）；随附资料：资料没有列出随附物，未知 | `nhd-ctu` p.3 区 A7 与区 F1；`nhd-ug` p.[3]、p.[4] |

### 结构配合项（P31）

供横握形态提案 `kyto/0.1/M00/T01` 取作输入（R19）。只写标称值与出处，不写实测值；屏幕窗口的设计开孔与开孔后的可见区归 kyto 目标全集 0.3 的 S07，整机中的安装方向归 `kyto/0.1/M00/T01`，都不在本表（R05）。

| 项 | 原生 1 | 原生 2（带触摸；无触摸） | HDMI（CTU；无触摸） |
| --- | --- | --- | --- |
| 外形 | 同一份简介两值：91.5 × 143.4 mm（`td2-brief` p.2 Unit size）与 91.46 × 143.4 mm（p.4 正视图）；官方文档 91.5 × 143.5 mm（`about.adoc:83`）；圆角 R5（p.4） | 66.80 ± 0.15 × 181.10 ± 0.2 mm（LENS OD 与 LCM OD，`nhd68-ctp` p.3 正视图）；66.80 ± 0.2 × 181.10 ± 0.2 mm（LCM OD，`nhd68` p.3 正视图） | 外形 120.70 × 75.80 mm，含 PCB 与安装耳总宽 135.80 mm，后视图 PCB 高 68.80 mm（`nhd-ctu` p.3 正视图与后视图；`nhd-nt` p.3 同） |
| 厚度 | 14.92 mm，不含保护膜（`td2-brief` p.4 侧视图）；16 mm（`about.adoc:82`）；侧视图另标 0.7 lens（p.4） | 总厚 6.60 ± 0.4 mm（其中触摸层 1.45 ± 0.1、泡棉 0.30、背光模组 4.85 ± 0.2）（`nhd68-ctp` p.3 侧视图）；4.85 ± 0.2 mm（`nhd68` p.3 侧视图） | 17.55 mm（`nhd-ctu` p.3 侧视图）；15.80 mm（`nhd-nt` p.3 侧视图） |
| 安装方式 | 随附 8 颗 M2.5 螺钉，背面四角的支柱可直接装 SBC 尺寸的 Raspberry Pi（`td2-brief` p.1 第 3 段；`about.adoc:46`、`:108`、`:210`）；后视图两组孔距：中部四孔 49 × 58 mm，上下支架四孔 51 × 103.7 mm（读图，`td2-brief` p.4 后视图）；螺纹深度与扭矩：未知 | 图纸没有安装孔或安装耳，带触摸的型号背面为 SGLCC 边框；安装方式：未知（`nhd68-ctp` p.3；`nhd68` p.3） | 4 个 Ø3.5 ± 0.1 mm 安装孔，在安装耳上，孔距 128.70 × 53.90 mm；原理图写 3.5 mm 镀孔（`nhd-ctu` p.3 区 C4 与后视图、p.6 区 C6–C8）；两个型号相同 |
| FPC 与连接器的位置 | 后视图下部居中有一个排线座，左侧另有一个较小的连接器，图上都未注名称；DSI 座与 `J1` 座的名称见 `about.adoc:127`、`:201`，与图上两个连接器的对应关系未标注；两者的定位尺寸：未知（`td2-brief` p.4 后视图）；FFC 插入时触点朝上、背离显示屏（`about.adoc:176`） | TFT FPC 从下沿（像素第 1279 行一侧）引出，自外形下沿到 FPC 端部 46.00 ± 0.5 mm，端部宽 20.50 ± 0.1、距左沿 23.15 ± 0.5 mm；40 针间距 0.50 mm，FPC 厚 0.30 ± 0.03 mm；带触摸的型号另有 6 针 1.0 mm 的触摸 FPC，宽 7.00 ± 0.1 mm（`nhd68-ctp` p.3 正视图、侧视图与背视图；`nhd68` p.3） | 后视图：CN1（HDMI A）与 CN2（micro-USB）在 PCB 左缘，CN3（直流插座）与 CN4（两针排针）在下缘附近；各座的定位尺寸：未知（`nhd-ctu` p.3 后视图区 A5–C8）。面板 FPC 在下缘绕到背面的 PCB（模块内部），超出外形下缘 4.0 ± 0.5 mm（无触摸 2.0 ± 0.5 mm）（`nhd-ctu` p.3 区 C1–D1；`nhd-nt` p.3 区 D1） |
| 弯折要求 | 只写 Care should be taken not to fold or strain the ribbon cable；允许的弯折半径与次数：未知；随附 FFC 的长度：未知（`td2-brief` p.5 第 6 条；`about.adoc:145`） | 允许的弯折半径与次数：未知（规格书未写） | 下缘 FPC 不得受拉或折痕（never strained nor creased）；弯折半径与次数：未知（`nhd-ctu` p.3 区 F1） |
| 所需空间 | 外形与厚度见上；主板不装在屏背面时，FFC 与电源线的走线空间取决于线长（未知） | 外形与厚度见上，另加下沿 FPC 伸出 46.00 mm 与载板上的 40 针座（带触摸的型号另加 6 针座） | 外形与厚度见上；HDMI、直流插头与线缆的伸出与弯折空间：未知 |
| 屏幕窗口开孔的输入 | 有效显示区 62.1 × 110.4 mm（`td2-brief` p.2）或 62 × 110.5 mm（`about.adoc:85`）；可视区 63 × 111.5 mm（`about.adoc:84`），简介图上另有一组未注名称的 63.1 × 111.4 mm（p.4） | 带触摸：AA 60.19 × 160.51 mm，盖板可视区 61.19 × 161.51 mm，AA 距上沿 (10.29)、距右沿 3.30 mm；无触摸：AA 同，边框开口 62.59 × 163.91 mm，偏光片与黑胶开口 61.99 × 163.31 mm（`nhd68-ctp` p.3 正视图与背视图；`nhd68` p.3 正视图） | CTU：TFT AA 108.00 × 64.80 mm，VA 109.00 × 65.80 mm；无触摸：TFT AA 同，BEZEL OPENING 110.70 × 67.50 mm；中心线距左缘 60.35、距上缘 (35.77) mm（`nhd-ctu` p.3 正视图；`nhd-nt` p.3 正视图） |
| 图注与公差 | 简介图注写尺寸为近似、仅供参考、不可用于生产数据，受零件与制造公差影响，可能更改（`td2-brief` p.4）；这一句随本表转给 `kyto/0.1/M00/T01` | 尺寸的公差见各值；图上带 `*` 的尺寸按图读 | 图框线性公差 ±0.3 mm（`nhd-ctu` p.3 区 E） |

### 面板座与信号组（P32）

只写连接器的型号或类型、针数与资料列出的信号组，不写逐针表（R10）。

| 候选 | 座 | 信号组 | 出处 |
| --- | --- | --- | --- |
| 原生 1 | 显示一侧：DSI 用 15 路 FFC 座（22 转 15 排线的 15 路一端接屏），型号与间距：未知；供电：单独的 `J1` 座（GPIO 电源线，红线 5 V、黑线地，主机一端 3 针），型号与针数：未知 | DSI 座走视频与触摸数据，GPIO 电源线走电源；没有公开的引脚表，各电源轨（3.3 V 是否在 DSI 座上）、复位、TE、触摸的 I²C、中断与复位在座上的分布：未知 | `about.adoc:110–111`、`:127`、`:178`、`:201–206`；参考（源码）：面板复位与触摸供电都经模组微控制器的 I²C 寄存器（`td2-reg:17`、`:21–22`；`td2-ovl7:57`、`:86–93`），不是排线上的单独信号 |
| 原生 2 | TFT：40 针 0.5 mm FFC/FPC，推荐 Molex 54132-4062 或同类；触摸（只有带触摸的型号）：6 针 1.0 mm FFC，推荐 Molex 52271-0679 | TFT：背光 LED 阳极与阴极；VDD 3.3 V；地；MIPI D0、D1 与时钟；SPI（用 MIPI 时不用）；TE（第 19 脚）；复位 RESX（低有效）；IM0 极性选择（第 21 脚）；BIST_EN 自检；LVDS D0–D3 与时钟；OTP 编程电压（不用，悬空）。触摸：VDD 3.3 V、地、SCL、SDA、/INT、/RESET | `nhd68-ctp` p.3 区 E 第 5 条与引脚表、p.4、p.5；`nhd68` p.3、p.4 |
| HDMI | CN1：HDMI A 型全尺寸座，10029449-111RLF；CN2（只有 CTU）：micro-USB B 座，10103594-0001LF；CN3：直流插座 DC0088B-HA9T0AS01（中心正，2.1/5.5 mm）；CN4：两针 2.54 mm 表贴排针 | CN1：TMDS 三对数据与时钟，DDC 的 SCL、SDA 接 EDID EEPROM，+5 V（供 EEPROM）与 HOTPLUG，CEC 与 UTILITY 未接，HDMI ESD 器件在三个版本都不装；CN2：USB D+、D−（接 PIC18LF2x），VBUS 不接到模块电源；CN3：模块输入；CN4：背光 PWM 与地。复位、TE、触摸的 I²C 与中断都不引到对外的座；另有两个编程座（PIC 与 EEPROM） | `nhd-ctu` p.5 区 A5–B7、区 E1–E3、区 D5、p.6 区 A5–B8 与区 E2–F5；`nhd-ug` p.[3] 第 3、4 条 |

### krepi 配合项（P33）

引用 P19–P27，不另写（R19）：

| 项 | 原生 1 | 原生 2 | HDMI |
| --- | --- | --- | --- |
| 接口（P19） | RP1 的 DSI（2 线，参考） | RP1 的 DSI，2 线 | BCM2712 的 HDMI |
| 端口与总线（P20、P21） | 推荐 MIPI0；触摸数据经 DSI 座；模组微控制器与触摸在所接口的 I²C 上只见于参考（源码） | 推荐 MIPI0；只有带触摸的型号用 I²C | 推荐 HDMI0；DDC，不占 MIPI 的 I²C |
| 对外接显示（P23） | 两路 HDMI 都在 | 两路 HDMI 都在 | 余一路，即测试接口的外接 HDMI |
| 驱动与固件（P25） | DSI 主机与 D-PHY、初始化命令（只有参考源码）、模组微控制器的 I²C 协议（只有参考源码） | DSI 主机与 D-PHY、制造商给出的初始化命令；背光由载板的 LED 驱动器决定 | HVS 与 HDMI 驱动；没有初始化命令；HDMI 与 HVS 的时钟在 Linux 中经固件（参考） |
| 与开发显示（P26、P27） | 不同路 | 不同路 | 同路（现行假设） |

## 推荐默认

起草建议，供 D5 取舍（CP-4）：**原生 1（Raspberry Pi Touch Display 2 – 5″ Portrait），样件 2 块。**

- **理由**：
  1. 唯一能不经转接直接接两块开发板的原生 DSI 候选（P24），可以按 DB20 在 Pi 5 与 CM5IO 上分别记录样件，不依赖本任务之外的转接原型；原生 2 在两块板上都要转接板与 18 V 恒流背光。
  2. 三个候选中唯一有出处的生产期限，至少到 2030 年 1 月（P29）。
  3. 标称功耗 1.4 W；原生 2 约 3.24 W、HDMI 模块约 2.80 W，后两者都是计算值（P17）。三者的条件不同：原生 1 的简介未写条件，原生 2 按各轨典型电流计算，HDMI 规格书未写电流条件中的背光电流与画面（P17），只作量级比较。
  4. 不占 HDMI，两路外接 HDMI 都在（P23）。
  5. 工作温度 −20 至 +70 °C，与原生 2 相同；HDMI 模块本身同为 −20 至 +70 °C（`nhd-ctu` p.7），模块上的接收器两份 TI 数据手册各写一值（TFP401A-Q1 −40 至 +85 °C，`ti-tfp401a-q1` §6.3；TFP401、TFP401A 0 至 70 °C，`ti-tfp401a` §7.3），所装器件的等级未知（P13、P18）。
- **代价**：
  - 原生竖屏，横用要转 90° 或 270°；按参考源码控制器不做这一旋转（P07）。旋转的策略按已定分界在 kosmo（`plans/krepi-id-migration.md:924`）；由显示硬件还是软件执行、RP1 的 DSI 能否在扫描时旋转：未知（P27）。研究的“两族的屏候选优先列原生横屏”（`docs/research/kyto-target/s-display.md:272`）在这一点上支持 HDMI 候选（R11）。
  - DSI 通道数、视频模式、控制器、触摸控制器与模组微控制器的协议只有参考（源码）出处（P09–P15、P25）：这些项在制造商与官方资料中没有出处，只有 GPL 的 Linux 源码可作参考；krepi 驱动怎样取得这些信息由 krepi 定（产品屏驱动不在本任务）。
  - 厚 14.92 mm（简介图）或 16 mm（官方文档）；在带触摸的型号中仅次于 CTU（17.55 mm）；按简介图的 14.92 mm 比无触摸的 HDMI 模块（15.80 mm）薄，按官方文档的 16 mm 则比它厚（P31）；对整机的影响由 `kyto/0.1/M00/T01` 比较。
- **条件**：`krepi/0.1/F01/T04` 的 ADR 的显示接口假设含 RP1 的 DSI。若该 ADR 只给 HDMI，推荐默认改为 HDMI 候选；若横握形态 ADR 要求更薄的屏，推荐默认改为原生 2。
- **受影响的判据**：D5（选定的候选与样件清单）；D2 的 P20（推荐接 MIPI0）；D3 的 P30（样件数量）与 P31（`kyto/0.1/M00/T01` 的输入）；D6 中 Product screen 一行的横握部分。推荐默认不与[前提](#前提)相违：不需要 1.0 前的触摸驱动。

## 不在本提案中

- 任务行的“不含”：翻盖的产品屏（`kyto/0.1/E00/T03`）；样件的采购与首次上电（kyto 目标全集「样件验收」）；屏幕的转接与接线原型（「屏幕与键盘模块原型」）；产品屏驱动（krepi 目标全集 0.2「设备权限、输入与显示」，后移时 0.3「产品屏与键盘驱动」）；触摸驱动（1.0 不接）；屏幕窗口、屏外露时的护盖与安装结构（「外壳首版」）。
- 开工记录的“不含”：引脚与 DMA 的分配（kyto 目标全集 0.2 的 C02）；屏窗与开孔后的可见区（0.3 的 S07 的横握部分）；安装方向（`kyto/0.1/M00/T01` D1，经 MD-05）；相机采集的方法（0.3 的 B06 的横握部分）；两族共用的 DSI 座引脚定义（0.2 的 S13）。
- 读法排除的内容：D1 未列的参数，如亮度、对比度与视角（R04）；写周期与单独的显示参数记录（R07）；S01 五类的取舍记录与名额分配（R08）；两族能否共用一份引脚定义与逐针表（R10）；kosmo 合成旋转的代价（R11）；寄存器基址、DMA、步进、引脚、功能号与中断的分配（R13）；渲染性能（R15）；桥接候选与 LIFCL-40-EVN（R16）；替代件与生命周期的判断（R18）。
- 判据 D4–D6：级 1 的审查报告放项目组工件目录 `kyto/0.1-e00-t00/reviews/`（R20）；负责人选型 ADR 与随它改的 krepi 目标全集两处（R23）；kyto 文档的改写（R24）。
- 候选的初筛：项目组工件目录中的市场初筛是工作底稿，本提案不引用，参数都回到制造商资料（R02）。

## 出处

本地副本都在项目组工件目录 `kyto/0.1-e00-t00/sources/` 下，按下载批次各放一个新目录，未执行；SHA-256 于 2026-11-14 复算，与登记值相同。查询日期都是 2026-11-14。

### 候选的资料

| id | 类别 | 资料 | 版本或发布日期 | 链接 | 本地副本 | SHA-256 |
| --- | --- | --- | --- | --- | --- | --- |
| `td2-brief` | 制造商 | Raspberry Pi Ltd，Raspberry Pi Touch Display 2 – 5″ Portrait 产品简介，8 页；文档号 RP-010430-MM-3 取自链接跳转后的文件名，文档上未印，后缀“-3”的含义未知；页脚印 p.1–p.5，PDF 页号 = 印刷页码 + 1；2026-11-14 复查跳转并另取一份（`td2-brief-redirect-check-2026-11-14/`），SHA-256 与本行相同 | 封面印 Published October 2026；没有修订号 | https://pip.raspberrypi.com/documents/RP-010430-MM-touch-display-2-5-inch-product-brief.pdf （跳转到 https://pip-assets.raspberrypi.com/categories/1083-raspberry-pi-touch-display-2/documents/RP-010430-MM-3-touch-display-2-5-inch-product-brief.pdf ） | `rpi-touch-display-2-5in/RP-010430-MM-touch-display-2-5-inch-product-brief.pdf` | `dcc7fc10f28297e6c33f7bc24ba314dc456f22676392dcce6dbe255a4e973b75` |
| `nhd68-ctp` | 制造商 | Newhaven Display International，Product Specification NHD-6.8-4801280AF-ASXP-CTP，25 页；PDF 页号 = 印刷页码 + 1 | Revision “-”，06/23/2026，Initial Release（p.2）；图纸 Revision “-”，Drawn 03/10/2026（p.3） | https://newhavendisplay.com/content/specs/NHD-6.8-4801280AF-ASXP-CTP.pdf | `newhaven-nhd-6.8-4801280af/NHD-6.8-4801280AF-ASXP-CTP.pdf` | `3351a5dc89742bd9417be329dbaeb01740f7f371db3813ed430f499ea24678bf` |
| `nhd68` | 制造商 | Product Specification NHD-6.8-4801280AF-ASXP（无触摸），18 页；PDF 页号 = 印刷页码 + 1 | Revision “-”，06/23/2026（p.2）；图纸标题栏 Revision “1A”，Drawn 03/09/2026（p.3） | https://newhavendisplay.com/content/specs/NHD-6.8-4801280AF-ASXP.pdf | `newhaven-nhd-6.8-4801280af/NHD-6.8-4801280AF-ASXP.pdf` | `20ed17d31c7573672d50f73fa704225b1892bb249430b7ac33ca56754df4f0af` |
| `nv3051f` | 制造商（驱动 IC，上海新相微电子） | DATA SHEET NV3051F-L，157 页；PDF 页号 = 印刷页码 + 1；`nhd68-ctp` p.11 指向 Newhaven 支持页 https://support.newhavendisplay.com/hc/en-us/articles/25416096369431-NV3051F-L ，附件不需账户即可下载；页脚印 Confidential Information | Version 0.9，Jan. 2025 | https://support.newhavendisplay.com/hc/article_attachments/38833224596503 | `newhaven-support-articles-2026-11-14/NV3051F-L.pdf` | `8df40c4f93f2952bf4169bef319f536932be1409fd9889e528a14a752203f086` |
| `ft5426g` | 制造商（触摸 IC，FocalTech） | DATA SHEET FT5426G Preliminary，19 页；PDF 页号 = 印刷页码 − 1；`nhd68-ctp` p.11 指向 Newhaven 支持页 https://support.newhavendisplay.com/hc/en-us/articles/17688730921367-FT5426G ，附件不需账户即可下载；页脚印 Proprietary & Confidential | Version 0.1，May 21, 2021 | https://support.newhavendisplay.com/hc/article_attachments/18307582846103 | `newhaven-support-articles-2026-11-14/FT5426G.pdf` | `93555c1732dbcfaa3b9f1e91878dee8a0aeea4d451689a0345abfa7e7ddb831f` |
| `nhd68-init` | 制造商 | Newhaven 支持页 6.8" TFT - MIPI Initialization code（`nhd68-ctp` p.23、`nhd68` p.17 指向该页）；网页对脚本请求返回 403，保存的是同一文章经公开 Help Center API 取得的 JSON（https://support.newhavendisplay.com/api/v2/help_center/en-us/articles/41430179085079.json） | 无版本字段；页面数据 created 2026-06-23T15:53:32Z、updated 2026-06-23T15:58:00Z | https://support.newhavendisplay.com/hc/en-us/articles/41430179085079-6-8-TFT-MIPI-Initialization-code | `newhaven-support-articles-2026-11-14/article-41430179085079.json` | `4260c9c5158b981d08fa2a1c0ad0d25b4d4da7ff98771c6e39ba3d23f3d18526` |
| `nhd-ctu` | 制造商 | Product Specification NHD-5.0-HDMI-N-RSXP-CTU，10 页，含机械图、原理图三页、电气特性、EDID 数组与时序；PDF 页号 = 印刷页码 + 1，原理图三页没有印页码，按目录写作 p.4–6 | 修订 5，08/13/2024（修订 0 为 06/15/2022，p.2）；原理图修订 1-1，09/19/2023 | https://newhavendisplay.com/content/specs/NHD-5.0-HDMI-N-RSXP-CTU.pdf | `newhaven-nhd-5.0-hdmi-n-rsxp-ctu/NHD-5.0-HDMI-N-RSXP-CTU.pdf` | `c0d2c58f07065a845211117b7ee0c2049e97a1993f68a4ab76577493ef7ef124` |
| `nhd-nt` | 制造商 | Product Specification NHD-5.0-HDMI-N-RSXP（无触摸），10 页；页码同 `nhd-ctu` | 修订 5，08/15/2024 | https://newhavendisplay.com/content/specs/NHD-5.0-HDMI-N-RSXP.pdf | `newhaven-nhd-5.0-hdmi-n-rsxp-ctu/NHD-5.0-HDMI-N-RSXP.pdf` | `7f05d509dfb078b3bc92fa3a33db166175ee990d542b90406af9411b58b038ef` |
| `nhd-ug` | 制造商 | NHD 5.0” HDMI TFT User Guide，9 页；页码印作“[n]”，写作 p.[n]；两个产品页都链接这一份；p.[3] 的板照片丝印列 RTXL、RSXV、RSXN，未列 RSXP | Rev 1.4，8/10/2021 | https://newhavendisplay.com/content/userguide/NHD-5.0-HDMI-N_User_Guide.pdf | `newhaven-nhd-5.0-hdmi-n-rsxp-ctu/NHD-5.0-HDMI-N_User_Guide.pdf` | `57a1b6f21bc4c28e77ce36f3e9d9348a10f8aa0523de0b04a801eb5818949c3e` |
| `nhd-dwg` | 制造商 | 机械图 Drawing-NHD-5.0-HDMI-N-RSXP-CTU.jpg，所标尺寸与 `nhd-ctu` p.3 相同 | Revision 栏“-”；绘制与批准 08/13/2024 | https://newhavendisplay.com/content/drawings/Drawing-NHD-5.0-HDMI-N-RSXP-CTU.jpg | `newhaven-nhd-5.0-hdmi-n-rsxp-ctu/Drawing-NHD-5.0-HDMI-N-RSXP-CTU.jpg` | `f6e56d819c4685eba83e122018063c065b93c69e5591a8ec9c8850e23977545c` |
| `ti-tfp401a-q1` | 制造商（模块上的 HDMI 接收器，规格书指向的一份） | Texas Instruments，Automotive TFP401A-Q1 TI Panelbus Digital Receiver，36 页，含 Package Option Addendum；印刷页码 = PDF 页号；`nhd-ctu` p.7 HDMI Receiver Information 的链接 http://www.ti.com/lit/ds/slds190a/slds190a.pdf ，2026-11-14 取得时经 301、302 跳转到右列链接；访问记录在同一目录的 `access.txt` | SLDS190B（November 2012，Revised March 2022） | https://www.ti.com/lit/ds/slds190b/slds190b.pdf | `ti-tfp401a-q1-slds190-2026-11-14/slds190b.pdf` | `8a7ec25ae9e7dd031cd20141884b2ab90551cd5d8dabc6110c50fed309ea610e` |
| `ti-tfp401a` | 制造商（TFP401、TFP401A；与 `ti-tfp401a-q1` 是不同的文档号，不是它的旧版） | Texas Instruments，TFP401x TI PanelBus Digital Receiver，36 页，含 Package Option Addendum；印刷页码 = PDF 页号；`nhd-ctu` 没有指向这一份 | SLDS120H（Revised March 2022） | https://www.ti.com/lit/ds/symlink/tfp401a.pdf | `ti-tfp401a/tfp401a.pdf` | `b4e30688f4be01f01fdb1841944f9522724fb8ec8d63c780c72f94c2ab036d95` |
| `nhd-panel-af` | 制造商（无触摸型号所用的面板） | Product Specification NHD-5.0-800480AF-ASXP，13 页，`nhd-nt` p.7 列为所用面板；PDF 页号 = 印刷页码 + 1 | 修订 5，12/08/2023 | https://newhavendisplay.com/content/specs/NHD-5.0-800480AF-ASXP.pdf | `newhaven-nhd-5.0-800480af-asxp/NHD-5.0-800480AF-ASXP.pdf` | `76c99a20fd04de6123da296da2ed6b6b7bf198e7913df758ef61070f497822cb` |
| `nhd-panel-af-ctp` | 制造商（面板级资料，对 CTU 的适用性未核实） | Product Specification NHD-5.0-800480AF-ASXP-CTP，20 页。`nhd-ctu` p.7 列 CTU 所用面板为 NHD-5.0-800480TF-ASXP-CTP，按同一 URL 规则取该名称返回 HTTP 404；本份不进 CTU 的标称列 | 修订 7，08/14/2024 | https://newhavendisplay.com/content/specs/NHD-5.0-800480AF-ASXP-CTP.pdf | `newhaven-nhd-5.0-800480af-asxp-ctp/NHD-5.0-800480AF-ASXP-CTP.pdf` | `ba4df7ae2b3dcdc497837a21be9f24c09e824ccee240ffa3b13dd034b95149e7` |
| `st7262` | 制造商（无触摸型号所用面板的源驱动 IC，Sitronix；对 CTU 所用面板的适用性未核实） | Datasheet ST7262 1200CH System-On-Chip Driver for 800RGBx480 TFT LCD，82 页；页脚印 Page n of 82，与 PDF 页号相同；`nhd-panel-af` p.5 指向 Newhaven 支持页 https://support.newhavendisplay.com/hc/en-us/articles/6678758785175-ST7262 ，附件经公开 Help Center API 列出，不需账户即可下载；访问记录在同一目录的 `access.txt` | Version 0.4d，2019/06 | https://support.newhavendisplay.com/hc/article_attachments/6678744172055 | `newhaven-support-st7262-2026-11-14/ST7262.pdf` | `bd4d793969a43bab1900d441626dddf8ef390184df3f430804d5c3d6354b3b5c` |

### 平台资料（官方）

即 e00-t00-sources.tsv 中类别为官方的 7 行。

| id | 资料 | 版本 | 链接 | 本地副本 | SHA-256 |
| --- | --- | --- | --- | --- | --- |
| `cm5-ds` | Raspberry Pi Compute Module 5 数据手册；PDF 页号 = 印刷页码 + 1 | Release 3（构建 2026-06-08） | https://datasheets.raspberrypi.com/cm5/cm5-datasheet.pdf | `cm5-datasheet/cm5-datasheet.pdf` | `80070fefd8db6e8abc6e146c8b7b5fb318ba129cc1e28826936d547fde79c863` |
| `cm5-brief` | CM5 产品简介；PDF 页号 = 印刷页码 + 1 | 封面印 Published November 2026；文档号 RP-008181-DS-13 取自链接的文件名，文档上未印，后缀“-13”的含义未知 | https://pip-assets.raspberrypi.com/categories/944-raspberry-pi-compute-module-5/documents/RP-008181-DS-13-cm5-product-brief.pdf | `cm5-product-brief/RP-008181-DS-13-cm5-product-brief.pdf` | `374739799ed484b0483f5bd37ef6002e69d9e2779f225c941a5e66691ff10f75` |
| `cm5io-ds` | CM5 IO Board 数据手册；PDF 页号 = 印刷页码 + 1 | Release 3（构建 2026-09-11） | https://datasheets.raspberrypi.com/cm5/cm5io-datasheet.pdf | `cm5io-datasheet/cm5io-datasheet.pdf` | `4fd7f9edea384ccec4710943a886c5cd922dcdcd3b17f519325d3c70933f8f8e` |
| `cm5-transition` | 白皮书 Transitioning from Compute Module 4 to Compute Module 5；PDF 页号 = 印刷页码 + 2 | Release 1，Build date 22/07/2025；文档号 RP-008924-WP-1 取自链接的文件名，文档上未印 | https://pip-assets.raspberrypi.com/categories/1261-transitioning/documents/RP-008924-WP-1-Transitioning%20from%20Compute%20Module%204%20to%20Compute%20Module%205.pdf | `cm5-transitioning/RP-008924-WP-1.pdf` | `694f2e0aa642ecd8a988eff254d4038af0938b2a47d5ec3ca0a1a31a700214af` |
| `rp1-periph` | RP1 Peripherals；PDF 页号 = 印刷页码 + 1 | release 1.1（2023-11-07，b9b6f74-clean） | https://datasheets.raspberrypi.com/rp1/rp1-peripherals.pdf | `rp1-peripherals/rp1-peripherals.pdf` | `87fb7b24e8d9add075b849d095a107827610c0409ea194785af624c1ea986c3d` |
| `pi5-brief` | Raspberry Pi 5 产品简介；PDF 页号 = 印刷页码 + 1 | Published November 2026 | https://datasheets.raspberrypi.com/rpi5/raspberry-pi-5-product-brief.pdf | `pi5-product-brief/raspberry-pi-5-product-brief.pdf` | `f1ca525452e6fa4e9592a6705e41fb811bf12709d0605fd7cc2099c1b25534f3` |
| `rpi-docs` | raspberrypi/documentation 的 `documentation/asciidoc/accessories/touch-display-2/about.adoc`、`documentation/asciidoc/computers/processors/bcm2712.adoc` 与 `documentation/asciidoc/computers/compute-module/cmio-display.adoc`；下文写作 `about.adoc:行`、`bcm2712.adoc:行`；`about.adoc` 也是原生 1 的制造商资料 | 提交 `21d772e7ee022e36a8f43c3ee75e20ca359fb832`（2026-11-05），无版本字段 | https://github.com/raspberrypi/documentation | `rpi-docs-touch-display-2-21d772e/about.adoc`；`rpi-docs-bcm2712/bcm2712.adoc`；`rpi-docs-cmio-display-21d772e/cmio-display.adoc` | `about.adoc` `e03a83faea007d5a3289e17e62827295183ee3abba3d2f729c004b3241ade4ae`；`bcm2712.adoc` `52b9a7887d0e6b4704d978d8a17b5746f4de0122146f751186925ba11205b818`；`cmio-display.adoc` `36cb95715d66cf2bed2aafa1fc2b88cb4dfc392ea90ac4d486f7d4fac57b19e0` |

### 参考（源码）

GPL，只读不抄（R03）；只在制造商与官方资料没写的项上引用。

| id | 仓库@提交:路径 | 本地副本 | SHA-256 |
| --- | --- | --- | --- |
| `linux-rp1-dsi` | raspberrypi/linux@ab43720:drivers/gpu/drm/rp1/rp1-dsi/rp1_dsi.c（分支 rpi-6.12.y，提交 `ab4372076bb840600e522ae776887ae2bc488fa6`） | `linux-rp1-dsi/rp1_dsi.c` | `e61ee45df970b75f4f71636e1187aabf871b85c9f2336ab4d02ecaa0671b29da` |
| `linux-rp1-dsi-host` | raspberrypi/linux@ab43720:drivers/gpu/drm/rp1/rp1-dsi/rp1_dsi_dsi.c | `linux-rp1-dsi/rp1_dsi_dsi.c` | `f6e00be05f2d4a17fbde15e541598cee1eef12af2d68b999242dd927da97ce9d` |
| `linux-cm5-dts` | raspberrypi/linux@e9b9343:arch/arm64/boot/dts/broadcom/bcm2712-rpi-cm5.dtsi（分支 rpi-6.18.y，提交 `e9b9343fc0b606010254bde60d32ef2b17ee13d3`） | `linux-cm5-dts/bcm2712-rpi-cm5.dtsi` | `bd97a9e44686112354dfc17e7af54cec6eba67a2afdd06ce7110c838642ec87b` |
| `ili9881c` | raspberrypi/linux@e9b9343:drivers/gpu/drm/panel/panel-ilitek-ili9881c.c | `rpi-linux-td2-5in-e9b9343/drivers_gpu_drm_panel_panel-ilitek-ili9881c.c` | `307361232567898c2c446d3a1fdc15a60f22f9e0c6fa6e650330ff528855a1e5` |
| `td2-reg` | raspberrypi/linux@e9b9343:drivers/regulator/rpi-panel-v2-regulator.c | `rpi-linux-td2-5in-e9b9343/drivers_regulator_rpi-panel-v2-regulator.c` | `9192728f28aa42d22537b851f51294bc1820ae77581cc94b4aa13a91bf8433a1` |
| `td2-ovl5` | raspberrypi/linux@e9b9343:arch/arm/boot/dts/overlays/vc4-kms-dsi-ili9881-5inch-overlay.dts（14 行：包含 7 英寸的 overlay，只改触摸的毫米尺寸与面板的 compatible，所以 `td2-ovl7` 的行也适用于 5 英寸） | `rpi-linux-td2-5in-e9b9343/arch_arm_boot_dts_overlays_vc4-kms-dsi-ili9881-5inch-overlay.dts` | `472689900d29ab1094db9409b606e3745090c3594fa19b034b7bd5ba5198e674` |
| `td2-ovl7` | raspberrypi/linux@e9b9343:arch/arm/boot/dts/overlays/vc4-kms-dsi-ili9881-7inch-overlay.dts | `rpi-linux-td2-5in-e9b9343/arch_arm_boot_dts_overlays_vc4-kms-dsi-ili9881-7inch-overlay.dts` | `7bea02fce526c52c73fe61a094eb53231d3784a35e99e90dc6914eeb5795a9a7` |
| `ovl-readme` | raspberrypi/linux@e9b9343:arch/arm/boot/dts/overlays/README（与 raspberrypi/linux@ea17ae0 上的同一文件逐字节相同） | `rpi-linux-td2-5in-e9b9343/arch_arm_boot_dts_overlays_README` | `7090c4b10aabdf5e31ae163cbbafc601fc5eb535bcc30db847ebf5d8c1871bf7` |
| `linux-panel-ea17ae0` | raspberrypi/linux@ea17ae0（分支 rpi-6.18.y，提交 `ea17ae02ca28483e508b05c7c44190c01a1ef8eb`）的 `drivers/gpu/drm/panel/` 目录清单与 `drivers/gpu/drm/panel/panel-newvision-nv3051d.c`；只用于“树中没有该面板的驱动”这一否定结论 | `rpi-linux-panel-dir-ea17ae0/panel-dir-listing.json`；`rpi-linux-panel-src/panel-newvision-nv3051d.c` | 目录清单 `1fb42bae4e0b0a30b00959a3afb734e05cca5135b5d59daa1793905136cda1e8`；nv3051d `a333a72abfedcd1edf847d171aebad7d5327635efbc22c611aea00379263f5a6` |

### 渠道页面（只用于 CP-2）

| id | 页面 | 链接 | 查询时间 | 本地副本 | SHA-256 |
| --- | --- | --- | --- | --- | --- |
| `cp2-pishop` | PiShop US 产品页（原生 1） | https://www.pishop.us/product/RPi-Display2-5 （跳转到 https://www.pishop.us/product/raspberry-pi-5-touch-display-2-portrait/ ） | 2026-11-15 03:26:52 UTC | `cp2-pishop-sc1975-20261114/RPi-Display2-5.html` | `7d2945889332034b28f74688e3c1112e936deb00fd49f994bfbbb032c3bc7f59` |
| `cp2-sparkfun` | SparkFun 产品页（原生 1） | https://www.sparkfun.com/raspberry-pi-touch-display-2-5-portrait.html | 2026-11-15 03:26:53 UTC | `cp2-sparkfun-lcd-29427-20261114/raspberry-pi-touch-display-2-5-portrait.html` | `c467f46761b205c9cf801241692a4724c5a1dc6559d150d411df637f328d8a8b` |
| `cp2-pimoroni` | Pimoroni 美元店面产品页（原生 1） | https://shop.pimoroni.com/en-us/products/raspberry-pi-touch-display-2-5-portrait | 2026-11-15 03:27:47 UTC | `cp2-pimoroni-td2-5-20261114/raspberry-pi-touch-display-2-5-portrait.html` | `90dcf30f97b5a26bbcbeb688ecd6adf790a3fc8499f8febf7032b0954fa681b2` |
| `cp2-thepihut` | The Pi Hut 产品页（原生 1） | https://thepihut.com/products/raspberry-pi-touch-display-2-5-portrait | 2026-11-15 03:27:48 UTC | `cp2-thepihut-td2-5-20261114/raspberry-pi-touch-display-2-5-portrait.html` | `afed435c8635565d5e52b146cede55561d2e3c754e57f23d5cded1a474a8a055` |
| `nhd68-store-ctp` | Newhaven 网店产品页（原生 2，带触摸） | https://newhavendisplay.com/6-8-inch-480x1280-bar-type-lcd-sunlight-readable-ips-tft-display-mipi-dsi-lvds-interface-capacitive-touchscreen/ | 2026-11-15 03:27:53 UTC | `newhaven-nhd-6.8-product-pages-2026-11-14/ctp-product-page.html` | `8836b03b0f4f3f97c3eab60e22f8f68c11a3145f462d9e2a026ca78f14dd764d` |
| `nhd68-store` | Newhaven 网店产品页（原生 2，无触摸） | https://newhavendisplay.com/6-8-inch-480x1280-bar-type-lcd-sunlight-readable-ips-tft-display-mipi-dsi-lvds-interface/ | 2026-11-15 03:30:42 UTC | `newhaven-nhd-6.8-product-pages-2026-11-14/nt-product-page.html` | `e33da4657f6cb20df2cf1c4832d4738ef7c6581de55e0fdd9d15eb94896326cc` |
| `nhd-page-ctu` | Newhaven 网店产品页（HDMI，CTU） | https://newhavendisplay.com/5-0-inch-ips-capacitive-hdmi-tft-module/ | 2026-11-15 03:28:16 UTC | `cp2-newhaven-nhd-5.0-hdmi-n-rsxp-ctu-20261114/page.html` | `a2196350620d0d5b5478ea5dc740a4aee39b3da52674aef15d853fef804a8cb7` |
| `nhd-page-nt` | Newhaven 网店产品页（HDMI，无触摸） | https://newhavendisplay.com/5-0-inch-ips-hdmi-tft-module-without-touchscreen/ | 2026-11-15 03:28:59 UTC | `cp2-newhaven-nhd-5.0-hdmi-n-rsxp-20261114/page.html` | `74a3681d8a9faf1e730499eb47e52a32ac9a93d53755f305fb1790cc116ef8ab` |

### 本仓库记录与项目组工件

| id 或位置 | 内容 | 版本 |
| --- | --- | --- |
| [`plans/kyto-0.1.md`](../../plans/kyto-0.1.md) | 任务行（:108）、CP-1–CP-4（:38–41）、`kyto/0.1/H00/T02` 的任务行（:82，D4 的被测 Pi 5）、H01 的说明与 `kyto/0.1/H01/T00` 的任务行（:87、:95） | `211815f` |
| [开工记录](../../progress/history/kyto/2026-11-14-e00-t00-start.md) 与 [数据文件](../../progress/data/kyto-0.1/README.md) | 冻结判据、读法 R01–R26、参数 P01–P33、平台出处 | `211815f` |
| [ADR-0039](../decisions/0039-kyto-form-families-and-cm5-platform.md) | 前提（决策 1、3、8 的触摸、9）；决策 8 的触摸一条在 :81 | `211815f` |
| [ADR-0041](../decisions/0041-kyto-long-term-plan.md) | 决策 36（:206）；DB08（:260）；DB20（:268） | `211815f` |
| [`plans/krepi-0.1.md`](../../plans/krepi-0.1.md) 与 [krepi 0.1 状态](../../progress/projects/krepi-0.1.md) | `krepi/0.1/F01/T04` 的任务行（:248）与状态（:50） | `211815f` |
| [`plans/krepi-id-migration.md`](../../plans/krepi-id-migration.md) | OD-13（:324）；负责人 2026-11-09 的已定输入第 2–4 条（:924–926）；读法 K10（:1270–1271） | `211815f` |
| [`docs/research/kyto-target/s-display.md`](../research/kyto-target/s-display.md) | S01 的五类（:75、:86–88、:124）；横握的档（:85）；开发显示与产品屏的路径（:235）；原生横屏的研究推荐（:272）；研究的判断与检索摘要不作标称出处 | `211815f` |
| [kyto 0.1 状态](../../progress/projects/kyto-0.1.md) | MD-01 的 GPIO17 与 GPIO27 的回环（原文写作 GPIO17–GPIO27，:88） | `211815f` |
| `dec-20-23` | 项目组工件目录 `kyto/0.1-line/decisions.md:154–184`：负责人第 20–23 批，其中第 23 批（:184）定下候选的组成；不入库 | SHA-256 `e8e6277c1eb013db8e88599a7e692e72fded2f2e230110aa912f0de3a6f8ceef` |
