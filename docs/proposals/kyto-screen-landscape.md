---
kind: proposal
status: open
task: kyto/0.1/E00/T00
batch: 1
criteria: [D1, D2, D3]
---

# kyto 横握产品屏与显示接口：比较提案

- **性质**：`kyto/0.1/E00/T00` 批 1 的比较提案，覆盖判据 D1–D3，交负责人选型（D5）；D4 是本提案按级 1 审完并合入。三个候选是两个原生 DSI 面板与一个 HDMI 输入的面板模块，这一组成由负责人 2026-11-14 选定（读法 R01）。本提案只比较，不采购，不发询价或索样请求（CP-4）；[推荐默认](#推荐默认)是起草建议，不是决定。候选的型号、价格与交期只写在本仓库（CP-4）。本提案不增加任何任务的交付物或判据（TS-01）。
- **判据与读法**：任务行 `casxi-build@211815ff:plans/kyto-0.1.md:108`，共用判据 CP-1–CP-4（`koine@ddd65546:plans/kyto-0.1.md:38–41`），[开工记录](../../progress/history/kyto/2026-11-14-e00-t00-start.md) 与它冻结的数据文件：读法 R01–R26（[e00-t00-readings.tsv](../../progress/data/kyto-0.1/e00-t00-readings.tsv)）、参数 P01–P33 中的 32 项（[e00-t00-parameters.tsv](../../progress/data/kyto-0.1/e00-t00-parameters.tsv)，P22 已删去）、平台出处（[e00-t00-sources.tsv](../../progress/data/kyto-0.1/e00-t00-sources.tsv)）。下文的“P11”“R17”指这两份数据文件中的条目；原理图的位号写作“电阻 R26”“二极管 D8”，与读法编号区分。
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
| 原生 2 | Newhaven Display International，NHD-6.8-4801280AF-ASXP-CTP（带电容触摸）与 NHD-6.8-4801280AF-ASXP（无触摸） | 原生 DSI；裸面板 | 6.8″（同一规格书的图纸写 6.75″），480 × 1280，横用为 1280 × 480，属研究所列横握的超宽档（`casxi-build@211815ff:docs/research/kyto-target/s-display.md:85`）。规格书印有发布日期，有引脚表、电气与 MIPI 特性、推荐时序、触摸接口与初始化代码的指向（`nhd68-ctp` p.2–p.23），D1 的参数大多直接取自制造商资料；TE 接到面板座（p.4），背光与各电源轨都公开（p.9）。与原生 1 成对：一个是有生产承诺的模组，一个是带引脚表、电气与 MIPI 特性、推荐时序及驱动 IC 与触摸 IC 数据手册的裸面板；两个原生候选覆盖 5.0″ 与 6.8″ 两档。代价：两块开发板上都要转接板与 18 V 恒流背光（P24）；生产期限没有出处（P29）；原生竖屏，同样要旋转（P07） |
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

研究 S01 的五类（`casxi-build@211815ff:docs/research/kyto-target/s-display.md:75`）中，三个候选都属透射式 TFT LCD（各候选的 P03）。其余四类没有候选入选。按 R08，这些类别不占名额，也不约束候选；各类未列的理由如下：

- **半透反射式 TFT**：研究把它作户外与低功耗变体（S12）的备查（`casxi-build@211815ff:docs/research/kyto-target/s-display.md:124`）。
- **反射式 Memory LCD（MIP）**：研究把它与半透反射式同作 S12 的备查（`casxi-build@211815ff:docs/research/kyto-target/s-display.md:124`）；所举的例子是 2.7″、SPI 接口，尺寸与接口都不在横握的档内（`:86`），SPI 不作候选（R01）。
- **电泳式电子纸**：局部刷新约 0.3 s，不满足按键与公式编辑的交互刷新，研究把它排除在主屏之外（`casxi-build@211815ff:docs/research/kyto-target/s-display.md:87`）。
- **OLED**：研究要求 OLED 候选写出有出处的寿命与烧屏数据（`casxi-build@211815ff:docs/research/kyto-target/s-display.md:88`），本提案的候选中没有 OLED。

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
| 与开发显示同路径（P26） | 否（`casxi-build@211815ff:docs/research/kyto-target/s-display.md:235`，现行假设） | 否（同左） | 是（同左） |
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
- **TE（R17 的观察）。** RP1 Peripherals 的 GPIO 功能表写 GPIO16、GPIO17 的 a2 为 `MIPI0_DSI_TE`、`MIPI1_DSI_TE`（`rp1-periph` §3.1.1 表 4）；CM5 数据手册的 GPIO 功能表中这两格为空（`cm5-ds` §2.9.1 表 1），同节写没有命名功能的选择是保留的。两份官方资料不一致，本提案不推断哪一份对 CM5 成立。用 MIPI1 的 TE（GPIO17）会与首个实验台上 GPIO17 与 GPIO27 的回环（MD-01 写作 GPIO17–GPIO27）冲突，MIPI0 的 TE（GPIO16）可避开（`casxi-build@211815ff:progress/projects/kyto-0.1.md:88` 的 MD-01；首个实验台的被测板为 Pi 5，`koine@ddd65546:plans/kyto-0.1.md:82`）。CM5IO 的两个 22 针座上没有 TE 针（`cm5io-ds` 附录 A 图 4）。不做引脚分配。原生 2 与 HDMI 不用 TE（各自的 P12）；原生 1 按参考（源码）为视频模式，不用 TE（P10、P12）。
- **I²C 总线（P21）。** 接 MIPI0 时为 `SDA0`/`SCL0`，接 MIPI1 时为 `ID_SD`/`ID_SC`（`cm5-ds` §2.6.1、§2.6.2）；只写总线与出处，不做分配（R14）。CM5IO 上 CAM/DISP 0 座的 I²C 为 `SCL0`/`SDA0`，CAM/DISP 1 座的 I²C 经 J6 取自 `ID_SC`/`ID_SD`（`cm5io-ds` 附录 A 图 4，图注“Jumpers to be fitted if DPHY1 is used”）。
- **三屏上限。** CM5 最多同时驱动三个显示，类型可为 HDMI、DSI 或 DPI（`cm5-ds` §2.5）。原生 DSI 产品屏加两路外接 HDMI 正好三屏。

**HDMI 输入模块。**

- **SoC 一侧。** BCM2712 集成硬件视频缩放器（HVS）与可驱动两路 4Kp60 的 HDMI 控制器（`bcm2712.adoc:5`）；RP1 一侧没有 HDMI（`rp1-periph` 第 8 章 p.88 只列 VEC、DPI 与两个 MIPI D-PHY）；CM5 有两路 HDMI 2.0，各支持 4K（`cm5-ds` §1.3、§2.5.1）。
- **两路的差别。** 官方资料中两路能力相同；唯一写出的差别是走线偏斜，同一份数据手册两值并存：附录 B.2 写 HDMI0 对间偏斜小于 1 mm、HDMI1 小于 5 mm，表 5 列 `HDMI1_TX1_N`/`_P` 为 5.18 mm（`cm5-ds` 附录 B.2 p.35、§4.2.2 表 5 p.24）。固件或引导程序是否偏好某一路：官方资料未写，未知。
- **占用一路后的影响（P23）。** CM5 只有两路 HDMI（`cm5-ds` §2.5.1）；HDMI 候选占一路后，余下的一路即测试接口的外接 HDMI（`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:206` 决策 36 的测试接口列有外接 HDMI；R06），整机不再有第二路对外 HDMI。两个 MIPI 口都空出。
- **电气配合。** `HDMIx_HOTPLUG`、`SDA`、`SCL`、`CEC` 都是 5 V 容限，可直接接 HDMI 座（`cm5-ds` 表 4）；CM5 的 HDMI 没有额外的 ESD 保护（`cm5-ds` §2.5.1）；CM5 断电时任何引脚都不得加外部电压，否则可能无法再上电（`cm5-ds` §4.2.1）。模块一侧的出处：HPD 经电阻 R2（10 kΩ）上拉到 HDMI 第 18 脚的 +5 V（DVI_IN_5V），EDID EEPROM U4 及 DDC 的上拉电阻 R16、R17 也取自 DVI_IN_5V（`nhd-ctu` p.5 区 A5–B6、区 C6–D8；P16）；接收器的 TMDS 输入是接 AVDD 的固定 50 Ω 单端终端，两份 TI 数据手册都写输入经内部电阻上拉到 AVDD（`ti-tfp401a-q1` §7.3.3 p.13、§6.3 p.6 Rt 45–55 Ω；`ti-tfp401a` §9.3.3 p.13、§7.3 p.6 Rt 45–55 Ω），模块上 AVDD 经 FB3 接 3.3 V 稳压器的输出（`nhd-ctu` p.4 区 C1–D5、p.5 区 C1–D3）。推论（由 `ti-tfp401a-q1` §7.3.3 与 `ti-tfp401a` §9.3.3、`nhd-ctu` p.4 区 C1–D5 与 p.5 区 C1–D3、`cm5-ds` §4.2.1 推出，非资料原文）：模块单独通电而 CM5 断电时，这一上拉经 HDMI 线加在 CM5 的 HDMI 数据脚上，与 `cm5-ds` §4.2.1 相抵。这一关系列入[非原生候选的代价](#非原生候选的理由与代价)；接在余下一路 HDMI 上的自带电源的外接显示是否属同一情形，本提案不判断。

**开发板（P24）。** 官方 CM5 IO Board 有两个 22 针 0.5 mm 的 MIPI DSI/CSI-2 两用 FPC 座，与 Pi 5 的屏与摄像配件兼容（`cm5io-ds` §1.3、§3.2）；Pi 5 有 2 个 4 线 MIPI 摄像与显示收发器（`pi5-brief` p.2）。两块板的不同：

| 方面 | 官方 CM5 IO Board | Pi 5 | 出处 |
| --- | --- | --- | --- |
| MIPI 座 | 2 个，22 针 0.5 mm | 2 个；Raspberry Pi 的排线在 Pi 5 一端为 22 路；针距与引脚表：未知（所列官方资料中没有） | `cm5io-ds` §1.3、§3.2；`about.adoc:178`；`pi5-brief` p.2 |
| 第二个座的 I²C | CAM/DISP 1 要装 J6 两个跳线 | 官方资料没有提跳线；两个座各接哪一路 I²C：未知 | `cm5io-ds` §3.2、§5.3；`about.adoc:283`、`:459` |
| 座上的其他针 | CAM/DISP 0 的第 17、18 针为 `CAM_GPIO0`、`CAM_GPIO1`；CAM/DISP 1 的第 17 针上拉、第 18 针不接；两座都没有 TE 针 | 未知 | `cm5io-ds` 附录 A 图 4 |
| 官方屏的识别 | Compute Module 不自动识别 DSI 屏，Linux 下要加 overlay | 自动识别 Touch Display 2 | `about.adoc:50`、`:52`、`:237–257` |
| HDMI 座 | 两个全尺寸 HDMI 2.0，5 V 经限流开关供给 HDMI 座 | 两路 4Kp60 HDMI；座型：官方资料未写，未知 | `cm5io-ds` §1.3、§2.3、§3.1；`pi5-brief` p.2 |
| 实验台回环 | — | GPIO17 与 GPIO27 的回环（MD-01 写作 GPIO17–GPIO27）在首个实验台的被测 Pi 5 上（MIPI1 的 TE 冲突） | `casxi-build@211815ff:progress/projects/kyto-0.1.md:88`；`koine@ddd65546:plans/kyto-0.1.md:82` |

注：本仓库的记录 `koine@ddd65546:plans/kyto-0.1.md:87` 把 Pi 5 的 HDMI 写作 micro HDMI；这只是记录，不作 P24 的出处。

**与 `krepi/0.1/F01/T04` 的核对依据（P26、P27，R15）。** 该任务在 `211815f` 为 PLANNED，没有开工记录，也没有已合入的提案（`casxi-build@211815ff:progress/projects/krepi-0.1.md:50`），所以按其任务行 D1 的三类核对：开发显示路径、显示与输入驱动的形态、渲染路径的硬件一侧（CPU 软件渲染或 VideoCore）（`casxi-build@211815ff:plans/krepi-0.1.md:248`）。分界依负责人 2026-11-09 的已定输入第 2–4 条（`casxi-build@211815ff:plans/krepi-id-migration.md:924–926`）与 krepi 的读法 K10（`casxi-build@211815ff:plans/krepi-id-migration.md:1270–1271`）。开发显示的现行假设是经 Pi 5 的 HDMI，即 BCM2712（`casxi-build@211815ff:docs/research/kyto-target/s-display.md:235`；`koine@ddd65546:plans/kyto-0.1.md:95` 的采集设备接 Pi 5 的 micro HDMI）；`krepi/0.1/F01/T04` 仍在比较开发显示路径（`casxi-build@211815ff:plans/krepi-id-migration.md:324` 的 OD-13），其 ADR 合入后以 ADR 为准。官方资料对 HVS 的平面能力、RP1 DSI 的 vblank 与旋转都没有写，是“未知”，不是与分界不合；本提案没有发现与已定分界不合的硬件事实，不按 TS-08 登记。

### 原生 1 的驱动路径

| 编号 | 参数 | 值 | 出处 | 参考（源码）或计算 |
| --- | --- | --- | --- | --- |
| P19 | SoC 一侧 | RP1 的 DSI；不占 HDMI。官方资料按 Pi 5 写 RP1 提供 DSI；CM5 上 MIPI 的 I²C 与 CAM_GPIO 在 RP1；CM5 的 DSI 取自 RP1 按读法 R09，直接的对应只见于参考（平台一侧） | `rp1-periph` 第 1 章 p.4、§8 p.88；`bcm2712.adoc:5`；`cm5-ds` §1.3、§2.5.2、§2.6.1、§2.9.3 | 参考（源码）：`linux-cm5-dts:203–204` |
| P20 | 接 CM5 的 MIPI 口 | MIPI0、MIPI1 都可用（两口都是 4 线，本屏按参考为 2 线）；推荐默认 MIPI0，理由见[平台一侧](#平台一侧)，对本屏而言第 ① 条最相关：触摸数据经 DSI 座（官方未写经哪一路 I²C）。官方文档对 Compute Module 写默认接标“1”的口，也可接标“0”的口（overlay 加 `,dsi0`） | `cm5-ds` §1.3、§2.5.2、§2.6.1、§2.6.2；`cm5io-ds` §3.2、§5.3；`about.adoc:127`、`:239`、`:254–256` | 参考（源码）：模组微控制器（0x45）与触摸（0x5d）都在所接口的 I²C 上（`td2-ovl7:20–37`）；overlay 默认接 DSI1 与 `i2c_csi_dsi`，参数 `dsi0` 改接 DSI0 与 `i2c_csi_dsi0`（`ovl-readme:6194–6195`；`td2-ovl7:13–14`、`:41–42`、`:120–124`） |
| P21 | 配置、背光与触摸所用的 I²C 总线 | 官方只写触摸数据经 DSI 座，配置与背光的总线：未知。DSI 座的 I²C：接 MIPI0 时为 `SDA0`/`SCL0`，接 MIPI1 时为 `ID_SD`/`ID_SC`；CM5IO 的 CAM/DISP 1 要装 J6 两个跳线才接通 I²C。只写总线，不做分配 | `about.adoc:127`、`:283`；`cm5-ds` §2.6.1、§2.6.2；`cm5io-ds` §3.2（route I2C signals）、§5.3 | 参考（源码）：总线上有模组微控制器（0x45）与 GT911（0x5d）两个设备，控制、背光与触摸都经它们（`td2-ovl7:20–37`；`td2-reg:15–26`） |
| P23 | HDMI 的占用 | 不适用（原生 DSI；两路 HDMI 都留给外接显示） | `cm5-ds` §2.5 | — |
| P24 | 开发板 | 两块板都能接同一块屏，线缆相同：Pi 5 与 CMIO 板（官方文档原文 all CMIO Boards）都用 22 路转 15 路的 Standard – Mini Display FFC，22 路的小端接主板；供电都经随附的 GPIO 电源线接 40 针座。不同之处：① Pi 5 自动识别本屏，Compute Module 不自动识别，Linux 下要加 `dtoverlay=vc4-kms-dsi-ili9881-5inch`（接 0 号口加 `,dsi0`）；② CM5IO 的 CAM/DISP 1 要装 J6 两个跳线，CAM/DISP 0 不用；③ 排线在主板一端的触点朝向：Pi 5 朝以太网与 USB-A 口，CMIO 板朝下；④ 同一份官方文档对 CMIO 板用的排线有两种写法：连接表写随屏附带，Compute Module 一节写另购；简介写随附排线。TE 与实验台回环的冲突：未知（刷新方式只有参考出处；按参考为视频模式时不适用） | `about.adoc:50`、`:52`、`:131`、`:178`、`:191`、`:201–206`、`:232`、`:237–256`、`:281–283`、`:294–298`；`cm5io-ds` §3.2、§5.3；`pi5-brief` p.2；`td2-brief` p.1 第 3 段 | — |
| P25 | krepi 侧需要的驱动与固件依赖 | ① DSI 主机与 D-PHY：RP1 的 DSI，寄存器级文档不足（平台一侧）。② 面板初始化序列的出处：制造商与官方资料都没有，未知。③ 模组微控制器（ATtiny88）的协议：制造商资料中未知；ATSHA204A 的用途与协议：未知；微控制器固件的版本与更新方式：未知。④ 背光：官方只写桌面的亮度设置（P14），控制路径：未知；参考（源码）为经模组微控制器（见参考列 ③）。⑤ 触摸：1.0 不接（ADR-0039 决策 8）。⑥ 固件依赖：Compute Module 不自动识别本屏，Raspberry Pi OS 下靠 overlay；CM5 上没有 DispmanX 的固件支持；官方排障一节要求最新的 Raspberry Pi OS 与 EEPROM 引导固件，未写本屏对固件的具体依赖。krepi 中的驱动属 krepi 目标全集 0.2「设备权限、输入与显示」（本任务不含）；krepi 下是否依赖 Raspberry Pi 固件：未知 | `rp1-periph` §8.1 p.88；`td2-brief` p.2 Volatile memory、Non-volatile memory；`about.adoc:52`、`:237`、`:495`；`cm5-transition` p.7 | 参考（源码）：② 初始化序列在 `ili9881c:1658–1844`，按页切换后写寄存器（`:2454–2459`）；上电顺序为开电源、复位、送初始化序列、开 TE、退出睡眠、开显示（`:2468–2516`）；命令在 LP 模式下发（`:2923`）。③ 微控制器在 I²C 0x45（`td2-ovl7:20–27`），寄存器 0x01 为 ID、0x02 为 POWERON（bit0 `LCD_RESET`、bit1 `CTP_RESET`）、0x03 为 PWM（`td2-reg:15–26`）；面板复位经微控制器的 GPIO 0、低有效（`td2-ovl7:57`）；参考源码中未见对 ATSHA204A 的访问 |
| P26 | 与开发显示的路径是否相同 | 不同：现行假设的开发显示经 Pi 5 的 HDMI（BCM2712），本屏走 RP1 的 DSI；HDMI 上的结果不能说明 DSI 路径可用。`krepi/0.1/F01/T04` 的 ADR 合入后以 ADR 为准 | `casxi-build@211815ff:docs/research/kyto-target/s-display.md:235`；`koine@ddd65546:plans/kyto-0.1.md:95`；R15 | — |
| P27 | 与 `krepi/0.1/F01/T04` D1 三类的配合 | ① 开发显示路径：与本屏不同路（P26）；同一块屏可在 Pi 5 与 CM5IO 的 MIPI 座上走与产品相同的 RP1 DSI 路径（P24）。② 显示与输入驱动的形态：RP1 的 DSI 主机与 D-PHY 加面板初始化命令；模组微控制器的协议与作用在制造商资料中未知，参考（源码）：另要模组微控制器的 I²C 驱动，面板复位与背光都经它（P25 参考列）；触摸 1.0 前不接驱动；本屏没有按键输入。③ 渲染路径的硬件一侧：扫描路径是 RP1 的 DSI 经 PCIe 读 BCM2712 主存中的帧缓冲，RP1 的内部总线可让（allows）摄像与显示的实时流量优先于 USB 与以太网；HVS 与 HDMI 控制器在 BCM2712 内；这一路径对 CPU 软件渲染或 VideoCore 渲染有无限制、HVS 能否送 RP1 的 DSI：官方资料未写，未知。横用的 90° 或 270° 旋转按参考不由面板控制器完成（P07），RP1 的 DSI 能否在扫描时旋转：未知 | `casxi-build@211815ff:plans/krepi-0.1.md:248`；`rp1-periph` 第 1 章 p.4、第 2 章 p.6；`bcm2712.adoc:5`；R15 | 计算：帧缓冲 $720 \times 1280 \times 4 = 3686400$ B（XRGB8888）；按每像素 3 字节为 2764800 B。不写渲染性能 |

### 原生 2 的驱动路径

| 编号 | 参数 | 值 | 出处 | 参考（源码）或计算 |
| --- | --- | --- | --- | --- |
| P19 | SoC 一侧 | RP1 的 DSI；不占 HDMI。官方资料按 Pi 5 写 RP1 提供 DSI；CM5 上 MIPI 的 I²C 与 CAM_GPIO 在 RP1；CM5 的 DSI 取自 RP1 按读法 R09，直接的对应只见于参考（平台一侧） | `cm5-ds` §1.3、§2.5.2、§2.6.1、§2.9.3；`rp1-periph` 第 1 章 p.4；`bcm2712.adoc:5` | 参考（源码）：`linux-cm5-dts:203–204` |
| P20 | 接 CM5 的 MIPI 口 | MIPI0 与 MIPI1 对本屏相同；本屏引出 2 线（P09），CM5 没有单独的 2 线 DSI 口；4 线口能否以 2 线运行：官方未写，未知。推荐默认 MIPI0，理由见[平台一侧](#平台一侧)；对本屏而言，带触摸的型号的触摸 I²C 可接 `SDA0`/`SCL0`，CAM/DISP 0 座另有两根 GPIO（P24） | `cm5-ds` §1.3、§2.5.2、§2.6.1；`cm5-transition` p.3；`cm5io-ds` §3.2、§5.3 | 参考（源码）：RP1 的 DSI 驱动按面板的线数配置（`linux-rp1-dsi:350`；`linux-rp1-dsi-host:467`）；`vc4-kms-dsi-generic` 有 two-lane 参数（`ovl-readme:6137`、`:6159`） |
| P21 | 配置、背光与触摸所用的 I²C 总线 | 面板配置走 DSI 本身（规格书：显示须经 MIPI 初始化），背光没有总线；只有带触摸的型号的触摸用 I²C：接 MIPI0 时为 `SDA0`/`SCL0`，接 MIPI1 时为 `ID_SD`/`ID_SC`。只写总线，不做分配；无触摸的型号不用 I²C | `nhd68-ctp` p.6 NOTE；`cm5-ds` §2.6.1、§2.6.2 | — |
| P23 | HDMI 的占用 | 不适用（原生 DSI；两路 HDMI 都留给外接显示） | `cm5-ds` §2.5 | — |
| P24 | 开发板 | 两块板都不能直接接，需要转接板：CM5IO 的 MIPI 座为 22 针 0.5 mm，Pi 5 一端的排线为 22 路，面板为 40 针 0.5 mm FPC（带触摸的型号另有 6 针 1.0 mm 的触摸 FPC）；CM5IO 的 22 针座只有 4 对数据、时钟、I²C、两根 GPIO（只在 CAM/DISP 0）与 +3.3 V，没有背光电源，面板背光要约 18 V、170 mA 的恒流。转接板的内容属「屏幕与键盘模块原型」（任务行“不含”的屏幕的转接与接线原型），不在本任务。现成的转接板：制造商资料没有列出，未知。CM5IO 座上 +3.3 V 能供多大电流：官方资料未写，未知（面板要 55–72 mA，触摸另要 12–24 mA）。Pi 5 座的引脚定义：未知。TE 与实验台回环：不适用（视频模式） | `cm5io-ds` §1.3、§3.2、§5.3、附录 A 图 4；`nhd68-ctp` p.3 区 E 第 3、5 条、p.4、p.9；`pi5-brief` p.2；`about.adoc:178` | — |
| P25 | krepi 侧需要的驱动与固件依赖 | ① DSI 主机与 D-PHY：RP1 的 DSI，寄存器级文档不足（平台一侧）。② 面板初始化：制造商的初始化代码页给出一份初始化序列：经 FFh 依次写 30h、52h 与页号切换页，写入一组厂商寄存器，最后写 36h = 02h、11h（Sleep Out）、延时 200 ms、29h（Display On）、延时 20 ms；页切换的写法与 NV3051F-L 数据手册的 FFh 命令一致。各条命令用哪种 DSI 包（DCS 或 Generic、LP 或 HS）：未知（页面未写）。规格书：用 MIPI 时须先经 MIPI 初始化，此时 SPI 不能访问寄存器。③ 复位：RESX 低脉冲 ≥ 10 µs，复位完成 ≤ 5 ms（Sleep In 时）或 ≤ 120 ms（Sleep Out 时）。④ 背光：面板没有控制接口，背光驱动取决于载板上的 LED 驱动器。⑤ 触摸（带触摸的型号）：FT5426G，1.0 不接（ADR-0039 决策 8）。⑥ 固件：面板一侧没有要加载的固件（没有微控制器）；RP1 的 DSI 对 Raspberry Pi 固件的依赖：官方资料未写，未知；CM5 数据手册写官方不支持的第三方屏要自备驱动 | `rp1-periph` §8.1 p.88；`nhd68-init`；`nv3051f` §5.2.35 p.60；`nhd68-ctp` p.6 NOTE、p.20 Reset Timing 与 Power ON/OFF Sequence、p.22；`nhd68` p.5、p.16；`cm5-ds` §2.5.2 | 参考（源码）：RP1 驱动的命令传输为 `rp1dsi_host_transfer`（`linux-rp1-dsi:386–410`）。Raspberry Pi 内核树中没有这块面板的驱动：overlays README 检索 nv3051 与 newhaven 为 0 处（`ovl-readme`）；`drivers/gpu/drm/panel/` 中 Newvision 只有 NV3051D 等，不是同一 IC（`linux-panel-ea17ae0`） |
| P26 | 与开发显示的路径是否相同 | 不同：现行假设的开发显示经 Pi 5 的 HDMI（BCM2712），本屏走 RP1 的 DSI；`krepi/0.1/F01/T04` 的 ADR 合入后以 ADR 为准 | `casxi-build@211815ff:docs/research/kyto-target/s-display.md:235`；`koine@ddd65546:plans/kyto-0.1.md:95`；R15 | — |
| P27 | 与 `krepi/0.1/F01/T04` D1 三类的配合 | ① 开发显示路径：不同路（P26）；开发板上要经转接板才走与产品相同的 RP1 DSI 路径（P24）。② 显示与输入驱动的形态：RP1 的 DSI 主机与 D-PHY 加面板初始化命令（P25），复位与背光由载板信号；输入一侧只有带触摸的型号的触摸，1.0 前不接。③ 渲染路径的硬件一侧：同原生 1，扫描经 RP1 的 DSI，对 CPU 软件渲染或 VideoCore 渲染的限制：官方资料未写，未知；横用的 90° 旋转（P07）能否由显示硬件做：未知 | `casxi-build@211815ff:plans/krepi-0.1.md:248`；`casxi-build@211815ff:progress/projects/krepi-0.1.md:50`；`rp1-periph` 第 1 章 p.4；`bcm2712.adoc:5` | 计算：帧缓冲 $480 \times 1280 \times 4 = 2457600$ B（XRGB8888）。不写渲染性能 |

### HDMI 模块的驱动路径

| 编号 | 参数 | 值 | 出处 | 参考（源码）或计算 |
| --- | --- | --- | --- | --- |
| P19 | SoC 一侧 | BCM2712 的 HDMI，不经 RP1。CTU 的触摸（1.0 不接）经 USB | `bcm2712.adoc:5`；`cm5-ds` §2.5、§2.5.1；`rp1-periph` 第 8 章 p.88 | — |
| P20 | 接 CM5 的哪一路 HDMI | HDMI0 或 HDMI1，两路能力相同（平台一侧）。推荐默认：产品屏接 HDMI0，HDMI1 留作测试接口的外接 HDMI（P23）。理由弱：只依据走线偏斜（HDMI0 小于 1 mm，HDMI1 小于 5 mm 或表 5 的 5.18 mm），两者都小于 `cm5-ds` §2.5.1 所写对间 25 mm 的匹配要求，取 HDMI1 同样可行；最终由 kyto 载板的设计定。受影响的判据：D2（P20、P23） | `cm5-ds` §2.5.1、§4.2.2 表 5、附录 B.2 | — |
| P21 | 配置、背光与触摸所用的 I²C 总线 | 不占 `SDA0`/`SCL0` 与 `ID_SD`/`ID_SC`。模块没有配置总线：接收器的模式由引脚接法定（两份 TI 数据手册的模式表相同）；EDID 经 HDMI 的 DDC，用 CM5 专用的 `HDMIx_SDA`、`HDMIx_SCL` 脚；背光经 CN4 的 PWM；触摸经 USB。ADR-0039 决策 8 的载板触摸预留（I²C 与中断）本候选不用 | `cm5-ds` §2.6.1、§2.6.2、表 4；`nhd-ctu` p.4 区 B4；`ti-tfp401a-q1` 表 7-2 p.15；`ti-tfp401a` 表 9-2 p.15；`nhd-ug` p.[3] 第 3、6 条；`koine@ddd65546:docs/decisions/0039-kyto-form-families-and-cm5-platform.md:81` | 参考（源码）：该 dtsi 中 `ddc0`、`ddc1` 两节点为 disabled（`linux-cm5-dts:244–250`） |
| P23 | 占用哪一路 HDMI 与对外接显示的影响 | 占用 CM5 两路 HDMI 中的一路（推荐默认 HDMI0）；余下的一路即测试接口的外接 HDMI，整机不再有第二个对外 HDMI。产品屏加外接 HDMI 占两屏，在三屏上限之内；两个 MIPI 口都不占。本模块只收 800 × 480，不缩放。两路同时输出时 HVS 的限制：未知（官方资料未写） | `cm5-ds` §2.5、§2.5.1；`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:206`；`nhd-ug` p.[3] 第 8 条 | — |
| P24 | 开发板 | 两块板都能接，都经 HDMI，不用 DSI 座（CM5IO 的 J6 跳线不涉及）。CM5IO：两个全尺寸 HDMI 2.0 座，用 HDMI A–A 线接模块 CN1。Pi 5：两路 4Kp60 HDMI 输出；座型：官方资料未写，未知；所需线缆：未知。两处相同：同一 BCM2712 的 HDMI 控制器。两处都要给模块另接直流电源（5–7.5 V，中心正，2.1/5.5 mm，至少 1 A）。CTU 的触摸：micro-USB 线接开发板的 USB-A 口，1.0 不接驱动。背光 PWM（可选）：CN4 接开发板的 GPIO 输出，所用引脚不在本提案分配。用户指南给的 Raspberry Pi `config.txt` 设置在 Pi 5 与 CM5 上是否适用：未知（官方资料未写）；用户指南另写多数 HDMI 源经 EDID 自动识别。TE 与实验台回环：不适用 | `cm5io-ds` §1.3、§2.3、§3.1、§3.4；`pi5-brief` p.2；`bcm2712.adoc:3`、`:5`；`nhd-ug` p.[3] 第 4、6、8 条、p.[4]、p.[6]；`nhd-ctu` p.6 区 A7、区 E2–F5 | — |
| P25 | krepi 侧需要的驱动与固件依赖 | ① HDMI 输出：BCM2712 的 HVS 与 HDMI 控制器（含 PHY）的驱动；寄存器级资料：官方资料没有，未知。② 面板初始化序列：不需要，接收器由引脚配置，没有配置总线；面板的 RGB 模式由 HSYNC、VSYNC、DE 的接法选，模块三者都接。③ 显示模式：固定 800 × 480，时序取规格书的 EDID（P11）；可经 DDC 读模块上的 EDID EEPROM，也可按规格书写定。④ 背光：可选，一路 5–100 kHz 的 PWM 输出到 CN4；CTRL 经电阻 R26 上拉到模块输入，另经二极管 D8 接接收器的 SCDT（网络 ACTIVE）（原理图，见 P14；只写连接，不推断背光的行为）。⑤ 模块微控制器：显示与背光一侧没有微控制器；只有 CTU 的触摸经 PIC18LF2x 作 USB-HID；模块有固件标识（修订 5 记 Firmware ID Updated on Mechanical Drawing and CTP Registers），固件在哪个器件上运行、来源与更新方式：未知；HID 报告描述符与报告格式：未知；触摸 1.0 不接（届时 krepi 需要 USB 主机与 HID 驱动） | `bcm2712.adoc:5`；`nhd-ctu` p.4 区 B4、区 C7、区 D5、p.8 EDID Array 与 EDID Timing、p.5 区 A1–C3、区 C6–D8、p.2 修订 5；`nhd-panel-af` p.4 RGB Interface Mode Selection；`nhd-ug` p.[3] 第 3、6 条 | 参考（源码）：`hdmi0`、`hdmi1` 的 hdmi 与 bvb 时钟、`hvs` 的 core 与 disp 时钟都取自 `firmware_clocks`（`linux-cm5-dts:252–267`），即 Raspberry Pi 的 Linux 中这些时钟经固件接口取得；krepi 是否同样依赖固件提供这些时钟：未知 |
| P26 | 与开发显示的路径是否相同 | 相同（现行假设）：开发显示经 Pi 5 的 HDMI（BCM2712），本候选同为 BCM2712 的 HDMI。不同处：板子（CM5 与 Pi 5）、本模块只收 800 × 480；Pi 5 的座型未知（P24）。`krepi/0.1/F01/T04` 的 ADR 合入后以 ADR 为准 | `casxi-build@211815ff:docs/research/kyto-target/s-display.md:235`；`koine@ddd65546:plans/kyto-0.1.md:95`；R15 | — |
| P27 | 与 `krepi/0.1/F01/T04` D1 三类的配合 | ① 开发显示路径：与开发显示同一控制器（P26），开发显示的 HDMI 驱动工作可直接用于产品屏。② 显示与输入驱动的形态：沿用 HDMI 驱动（HVS 加 HDMI 控制器），不需要面板初始化命令；输入一侧只有 CTU 的 USB-HID 触摸，1.0 不接。③ 渲染路径的硬件一侧：扫描在 BCM2712 内，经 HVS 到 HDMI 控制器；对 CPU 软件渲染与 VideoCore 渲染的限制：官方资料未写，未知；HVS 的平面数与旋转能力：未知。原生横屏，不需要旋转（P07） | `casxi-build@211815ff:plans/krepi-0.1.md:248`；`bcm2712.adoc:5`；R15 | 计算：帧缓冲 $800 \times 480 \times 4 = 1536000$ B（XRGB8888）。不写渲染性能 |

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

三个候选的样件采购都须负责人按 TS-11 授权，写在选型 ADR 中（D5）。建议的数量按 DB20：样件在 Pi 5 与 CM5IO 上分别记录（`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:268`；R18）。开箱核对项按 CP-2：型号、数量、外观、随附资料。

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
  - 原生竖屏，横用要转 90° 或 270°；按参考源码控制器不做这一旋转（P07）。旋转的策略按已定分界在 kosmo（`casxi-build@211815ff:plans/krepi-id-migration.md:924`）；由显示硬件还是软件执行、RP1 的 DSI 能否在扫描时旋转：未知（P27）。研究的“两族的屏候选优先列原生横屏”（`casxi-build@211815ff:docs/research/kyto-target/s-display.md:272`）在这一点上支持 HDMI 候选（R11）。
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

## 补充一：6.0″、18:9 的 DSI 裸面板

- **性质**：`kyto/0.1/E00/T00` 批 2 的第一份补充（[横握重做的计划变更记录](../../progress/history/kyto/2026-11-23-landscape-redo-plan-change.md) 会话推出 1；该记录文件名中的日期按 UTC 误写，实为 2026-11-22，见 [ADR-0061 的计划变更记录](../../progress/history/kyto/2026-11-22-landscape-7in-plan-change.md)“更正”一节）。按任务行 D1 的补充一句另列 3 个 6.0″、18:9 的原生 DSI 裸面板，D2、D3 对它们同样写；交负责人作选型 ADR（D5）的比较输入，选型 ADR 在原提案与两份补充的全部候选中选定。本节不改原提案的候选、[推荐默认](#推荐默认)与其他已合入的各节。按 ADR-0061 的计划变更记录会话推出 1，批 2 不勾判据；D1–D4 在第二份补充（批 3，对角线大于 6.9″、不大于 7.3″，另一节，不在本节）合入后的记录中勾选。本节只比较，不采购，不发询价或索样请求（CP-4）；[补充一内的比较](#补充一内的比较)是起草建议，不是决定。
- **判据与读法**：任务行 `koine@933e9357:plans/kyto-0.1.md:108` 中 D1 的补充一句（第一份补充列 ≤3 个 6.0″、18:9 的原生 DSI 裸面板，另写面板外形与有效显示区的四边余量与面板总厚），共用判据 CP-1–CP-4（`koine@ddd65546:plans/kyto-0.1.md:38–41`），开工记录冻结的读法 R01–R26 与参数 P01–P33（P22 已删去）。横握重做记录会话推出 1 的改读（`koine@ddd65546:progress/history/kyto/2026-11-23-landscape-redo-plan-change.md:67`）：R01 读作原生竖屏 720 × 1440、横用 1440 × 720 的原生 DSI 裸面板；按 R03 与 R18 筛选；四边余量与总厚写在 P05、P31 两格；R02 的筛选底稿不引用；R15 按已合入的 ADR-0049 决策 1–5 核对，不再用后备；R20 的级 1 照样适用。本补充只列原生 DSI 裸面板，依据是任务行 D1 中第一份补充一句的原文；“至多 1 个非原生”按整份提案计（`koine@ddd65546:docs/decisions/0061-kyto-landscape-screen-range.md:43`、`:63`），原提案已有这 1 个（HDMI 输入模块）。ADR-0061 决策 4 中适用于本补充的是候选数一项：原提案与两份补充各 ≤3 个（`:45`）。
- **基线与日期**：koine `main@933e9357`，本节所引 koine 文件的行号都按这个提交（原提案其他各节的行号仍按 `211815f`）。候选资料、渠道页面与目录页的查询日期都是 2026-11-22（America/Los_Angeles）：制造商资料于 15:38–15:48 与 19:08–19:09 下载（Reshine 的目录页与产品页同为下载所得），渠道页面与 Unisystem、BuyDisplay 两份目录页由负责人于 18:46–19:04 在浏览器（Safari）中存为 PDF（时刻都是 PST）。平台资料与参考源码沿用原提案 2026-11-14 的副本，id 同原提案的[出处](#出处)；本节用到的 `ili9881c`、`linux-panel-ea17ae0` 于 2026-11-22 复算 SHA-256，与原提案所记相同。
- **写法**：同本提案开头的“写法”一条（每格写出处 id 与页、节、表、图区或行；“标称”“参考（源码）”“计算”与“未知”的用法；两值并存都写）。另照翻盖屏提案的写法：图上读出的值标“读图”，由两份资料推出的结论标“读法”。图纸的区号照各图框的字母与数字写：`e60ra-n` 的图框为列 A–G、行 1–7，`e60ra-ca` 为列 1–6、行 A–D；`reshine-dwg` 横置在 A4 上，按转正后的图框写（列 1–8、行 A–D，行 D 在上）；`dm-dwg` 上下是同一图纸的两份，按上一份的图框写（列 A–G、行 1–7）。“左、右、上、下”按各图纸的正视图：原生竖屏、FPC 在下沿。驱动 IC 的数据手册 `ili9881c-ds` 除封面外每页页脚印不得散布、复制或披露的声明，触摸 IC 的数据手册 `gt911` 每页印 GOODIX CONFIDENTIAL 与不得复制、散布的字样，并有水印；两份都由 Focus 的规格书或产品页给出的链接直接下载，不需账户或保密协议（R03）。照翻盖屏任务的先例（负责人第 57、61 批）与负责人第 117 批，只在本提案中引标称值，不转载原文，每处引用写作“`ili9881c-ds`（印不得散布的声明，经 `e60ra-ca` §6 的链接取得）”与“`gt911`（印保密字样与水印，经 `cp2-focus-ca` 的链接取得）”。D1 未列的参数（亮度、对比度、视角等）不入比较表（R04）。
- **用途**：P19 一列供 `krepi/0.1/F01/T04` 之后的 krepi 工作读取；krepi 的显示接口假设以 ADR-0049 为准，本节不替 krepi 定。[D3 的结构配合项](#补充一的结构配合项p31)写成横握形态提案 `kyto/0.1/M00/T01` 可直接取作输入的表（R19）。本节合入后由会话告知 krepi 会话（R26）。
- **负责人的决定与落点**（见下表；原文与题面在项目组工件目录 `kyto/0.1-line/decisions.md`，见[补充一的出处](#补充一的出处)的 `dec-104-117`；已定的不重议）：

| 批次 | 所选或所答（照原文） | 本节的落点 |
| --- | --- | --- |
| 第 104 批（`:1120`） | “6-6.9”，屏幕黑边一定要小，尽量选 16:9 的，机器不要给屏幕边框留太大的范围” | 四边余量与面板总厚作比较的主要一维（P05、P31，[补充一内的比较](#补充一内的比较)） |
| 第 105 批（`:1133`） | 屏比例：“16:9 优先，允许接近的比例 (Recommended)” | 18:9 读作 16:9 的接近比例（[补充一内的比较](#补充一内的比较)）；8:3 一类条屏不列（[所查的范围](#补充一所查的范围与不取的件)） |
| 第 107 批（`:1158`） | “6.0″ 18:9（1440 × 720） (Recommended)” | 本节的范围：6.0″、18:9 |
| 第 108 批（`:1175`） | “按无触摸的薄面板画，触摸作变体 (Recommended)” | Focus 以无触摸的型号为基本型、带触摸的型号作变体；P31 的表先写基本型 |
| 第 111 批（`:1205`） | “我存 7 页，存好告诉你 (Recommended)” | 负责人 2026-11-22 在浏览器保存的渠道页与目录页（P28、[所查的范围](#补充一所查的范围与不取的件)）；DigiKey 上没有 -CA，负责人改存了 -C 的页面（第 112 批 `:1212`） |
| 第 113 批（`:1235`） | AMOLED：“算，列作第 3 个候选 (Recommended)” | DisplayModule DMKDO06001BCA 列作第 3 个候选：6.01″ 读作 6.0″，1080 × 2160 读作 18:9；OLED 的代价与外接电源 IC 照写，时序、初始化命令与功耗写“未知” |
| 第 113 批（`:1236`） | 触摸变体：“-N 为基本型，-CA 作触摸变体 (Recommended)” | Focus E60RA 作 1 个候选，E60RA-I-MW560-N 为基本型、E60RA-I-MW480-CA 为触摸变体，D1 各项凡两份资料不同的分写；CP-2 注明同族只有 -C 有货 |
| 第 116 批（`:1269`） | Reshine 页：“算制造商的产品资料 (Recommended)” | Reshine 的产品页按 R03 读作制造商的产品资料：P04 写两值，P08 的 16M 色只见于它 |
| 第 116 批（`:1270`） | 背光调光：“照第 58 批的读法写 (Recommended)” | [D2](#补充一-d2驱动路径) 的“背光调光”一条与各候选的 P19、P27 |
| 第 116 批（`:1271`） | 起草建议：“保留 Focus -N，写明代价 (Recommended)” | [补充一内的比较](#补充一内的比较)的起草建议与改选的条件 |
| 第 117 批（`:1284`） | 保密手册：“引用，同第 57、61 批 (Recommended)” | `ili9881c-ds` 与 `gt911` 只引标称值；各引用格的括注；本节开头“写法”一条；[补充一的出处](#补充一的出处) |

### 补充一所查的范围与不取的件

筛选规则：改读后的 R01（6.0″、18:9 的原生 DSI 裸面板；改读的括注为原生竖屏 720 × 1440，负责人第 113 批另把 DMKDO06001BCA 的 1080 × 2160 读作 18:9）；R03（参数取自制造商公开的资料，不需账户、保密协议、询价或索样；经销商与商店页面只用于 CP-2；本节另用 Unisystem（经销商）与 BuyDisplay（EastRising 自营商店）两份目录，只说明所查的范围）；CP-1（≤3 个，型号取自制造商的资料）；任务行 D1 的第一份补充一句（只列原生 DSI 裸面板）。

| 范围 | 所见 | 6.0″、18:9 的原生 DSI 裸面板 | 出处 |
| --- | --- | --- | --- |
| Focus LCDs 的 E60RA 一族 | 三个型号的规格书：E60RA-I-MW560-N（无触摸）、E60RA-I-MW480-CA（窄盖板的电容触摸）、E60RA-I-MW480-C（大盖板的电容触摸）；-N 另有制造商的 4 线 MIPI 初始化代码 | 三型都是；取 -N 与 -CA，-C 不取（下表） | `e60ra-n`；`e60ra-ca`；`e60ra-c`；`e60ra-n-code` |
| Reshine 的 MIPI TFT 目录（制造商站） | 6–6.9″ 的只有 RXL060087-A | RXL060087-A | `reshine-cat`；`reshine-page` |
| DisplayModule | DMKDO06001BCA（6.01″ AMOLED）的规格书、机械图与商店页；DM-TFT60-430（6.0″ TFT）的规格书；产品目录（`products.json`）于 2026-11-22 返回 403 与浏览器校验页，未绕过，其余型号未查 | DMKDO06001BCA（6.01″、1080 × 2160，负责人第 113 批读作 6.0″、18:9，放宽改读括注中的 720 × 1440）；DM-TFT60-430 不取（下表） | `dm-ds`；`dm-dwg`；`cp2-dm`；`dm-tft60` |
| Unisystem 的 MIPI LCD-TFT 目录（经销商；负责人所存第 1、2 页，按尺寸递增） | 第 1 页为 1.6–7″，其中 6–6.9″ 的只有 Winstar 两件 6.75″、480 × 1280；第 2 页为 7–8.88″。第 3 页未存（本机请求返回 429 与安全校验页，未绕过），按次序在 8.88″ 以上，未核对 | 没有 | `cat-unisystem-1`；`cat-unisystem-2` |
| BuyDisplay（EastRising）的 MIPI 目录（负责人所存，共 8 件） | 2.1–8″；6–6.9″ 的只有 6.9″、280 × 1424 的条屏；另有 6.95″、1024 × 600 一件 | 没有 | `cat-buydisplay` 第 2/3 页 |

| 不取的件 | 对角线、分辨率 | 规则与理由 | 出处 |
| --- | --- | --- | --- |
| Focus LCDs E60RA-I-MW480-C | 6.0″，720 × 1440 | 不是不过规则，是不取作变体。规格书的有效显示区、背光框外形、背光标签 BL0601201 与 30 针针序都与 -N 相同（制造商没有写它们是同一面板），另有 95.04 × 167.63 mm 的大盖板与 GT911；盖板边到有效显示区的四边余量为 13.50 / 13.50 / 13.50 / 18.05 mm（右、上为图注，左、下为计算：95.04 − 68.04 − 13.50；167.63 − 136.08 − 13.50）。负责人要“屏幕黑边一定要小”（第 104 批），同族另有窄盖板的 -CA 作触摸变体（第 113 批）。它是同族唯一有货的触摸型（P28） | `e60ra-c` p.2、p.3 区 A1–C1；`cp2-dk-c` |
| DisplayModule DM-TFT60-430 | 6.0″，720 × 1440 | 模块外形 95.04 × 167.63 × 4.33 mm，有效显示区 68.04 × 136.08 mm，两者之差为宽 27.00、高 31.55 mm（计算），与 -C 同级的大盖板，不合“黑边一定要小”；三个名额已由负责人第 113 批定下 | `dm-tft60` p.3 |
| Winstar 6.75″（经 Unisystem 目录） | 6.75″，480 × 1280，目录写 Aspect ratio 3:8 | 不是 6.0″、18:9；8:3 一类条屏不列（负责人第 105 批）；参数只见经销商目录（R03） | `cat-unisystem-1` 第 4/5 页 |
| BuyDisplay 6.9″ 280 × 1424 | 6.9″，280 × 1424 | 条屏，不列（负责人第 105 批）；参数只见 EastRising 自营商店的目录（R03） | `cat-buydisplay` 第 2/3 页 |
| 两份目录中 6.95″ 与 7″ 的件 | 6.95–7″ | 对角线大于 6.9″，属第二份补充（ADR-0061 决策 4），不在本节 | `cat-unisystem-1`；`cat-unisystem-2`；`cat-buydisplay` |

三个候选都由负责人第 113 批定下；横握重做的计划变更记录对候选不足的处置（通过筛选的候选少于 3 个或一个也没有时，照写所查的范围与不过的规则）不适用。

### 补充一的候选

| 候选 | 制造商与型号 | 类别 | 取它的理由 | 主要代价 |
| --- | --- | --- | --- | --- |
| Focus E60RA | Focus Display Solutions, Inc.（Focus LCDs）：E60RA-I-MW560-N（基本型，无触摸）与 E60RA-I-MW480-CA（触摸变体，电容触摸加盖板） | 原生 DSI（4 线）；裸面板（LCM，没有控制板）；透射式 TFT LCD | 负责人第 113 批定作 1 个候选。三个候选中资料最全：规格书含 MIPI 的 LP 与 HS 特性，-N 另有制造商的初始化代码与时序参数，驱动 IC ILI9881C 的数据手册可公开取得（P11、P25）；-N 在制造商商店与 DigiKey 两个渠道都有货（P28） | 四边余量 3.50 / 3.50 / 3.50 / 8.05 mm，三者中最宽；面板总厚 2.35 mm（-CA 4.43 mm）（P05、P31）；-CA 缺货、没有初始化代码（P25、P28）；两块开发板上都要转接板与约 24 V、60 mA 的恒流背光（P24）；生产期限无出处（P29） |
| Reshine | Reshine Display (HK) Technology Co., Limited：RXL060087-A（只有无触摸一型） | 原生 DSI（4 线）；裸面板；透射式 TFT LCD | Reshine 目录中 6–6.9″ 唯一的件，720 × 1440；两个 LCD 候选中最窄、最薄：四边余量 1.10 / 1.10 / 1.10 / 5.25 mm，厚 1.51 mm（P05、P31） | 资料只有一页 2018 年的图纸与产品页：刷新方式、时序、像素时钟、IOVCC 电压、各轨电流与初始化序列都未知（P10、P11、P16、P17、P25）；没有经销商与价格，样件要向制造商询价（P28、P30） |
| DisplayModule | DisplayModule（规格书的 Vendor）：DMKDO06001BCA（只有带 on-cell 触摸的一型） | 原生 DSI（4 线）；裸面板（AMOLED 面板加 FPC，没有控制板）；OLED | 负责人第 113 批定作第 3 个候选（6.01″ 读作 6.0″，1080 × 2160 读作 18:9）。三者中最窄、最薄：四边余量 0.905 / 0.905 / 0.905 / 4.88 mm，厚 0.78 mm（P05、P31） | OLED：寿命 30000 h（最小值，条件未写），烧屏数据未知（P03）；要外接 AMOLED 电源 IC，型号未写（P16）；时序、初始化命令与功耗未公开（P11、P17、P25），样件到货后要向供货方取得初始化命令才能点亮（P30）；像素数是 720 × 1440 的 2.25 倍（计算，P06） |

显示技术（R08）：S01 的五类（`koine@933e9357:docs/research/kyto-target/s-display.md:75`）中，补充一的候选有两个属透射式 TFT LCD（Focus、Reshine），一个属 OLED（DisplayModule，取它的理由与代价见其 P03）。原提案[显示技术](#显示技术)一节所说“本提案的候选中没有 OLED”只指原提案的三个候选。半透反射式、MIP 与电泳式在补充一中同样没有候选，理由同该节。

前提：三个候选的标称对角线为 6.0″（Focus、Reshine，另一值 5.99″）与 6.01″（DisplayModule），都在 ADR-0039 决策 1 的 5–6.9″ 与 ADR-0061 决策 1 的 5–7.3″ 之内，都横向使用；都是原生 DSI（决策 9）；Focus 的触摸变体与 DisplayModule 的 on-cell 触摸都不需要 1.0 前的触摸驱动，三者的显示都不依赖触摸（P15、P25）；SoC 一侧都是 RP1 的 MIPI DSI，在 ADR-0049 决策 5 的显示接口一句之内（P19）。本节不改原提案的[前提](#前提)一节（其中决策 1 一条随第二份补充加写 ADR-0061，ADR-0061 的计划变更记录会话推出 1）。

### 补充一的一览

下表只摘录，各格的出处与计算见下文同编号的格。

| 项 | Focus E60RA（-N；-CA） | Reshine RXL060087-A | DisplayModule DMKDO06001BCA |
| --- | --- | --- | --- |
| 对角线（P04） | 6.0″；-N 的图注另写 5.99″ | 6.0″（产品页）；图纸写 5.99″ | 6.01″，负责人读作 6.0″ |
| 分辨率与原生方向（P06、P07） | 720 × 1440，原生竖屏，横用转 90° 或 270° | 同左 | 1080 × 2160，原生竖屏，横用转 90° 或 270° |
| 有效显示区（P05） | 68.04 × 136.08 mm | 68.04 × 136.08 mm | 68.256 × 136.512 mm |
| 面板外形（P31） | 背光框 75.04 × 147.63 mm（两型同；-CA 的盖板 74.44 × 147.03 mm 在背光框之内） | 背光框 70.24 × 142.43 mm | 70.066 × 142.297 mm |
| 四边余量：左 / 右 / 上 / 下（FPC 一侧）（P05、P31） | 3.50 / 3.50 / 3.50 / 8.05 mm（左、下为计算） | 1.10 / 1.10 / 1.10 / 5.25 mm（左、下为计算） | 0.905 / 0.905 / 0.905 / 4.88 mm（左为计算） |
| 有效显示区占外形面积（计算） | 83.6 % | 92.5 % | 93.5 % |
| 面板总厚（P31） | -N 2.35 ± 0.2 mm（LCM；下沿一段另标 4.02MAX）；-CA 4.43 ± 0.3 mm | 1.51 ± 0.05 mm（不含 FPC） | 0.78 ± 0.15 mm（不含保护膜与离型膜） |
| 触摸（P15） | -N 无；-CA 有，GT911，I²C | 无 | 有（on-cell），FT3519，I²C |
| 接口与线数（P09） | MIPI DSI 4 线 | MIPI DSI 4 线 | MIPI DSI 4 线 |
| 驱动 IC（P13） | ILI9881C | ILI9881C | CH13721C（数据手册未公开） |
| 背光（P14） | 24 颗白光 LED，60 mA；-N 24 V；-CA 表写 40 V、图注写 24.0 V | 16 颗白光 LED，40 mA，24 V | 不适用（自发光）；亮度经 DSI 命令 51h |
| 时序与初始化的出处（P11、P25） | -N 有制造商的初始化代码（76.4 MHz、60 Hz）；-CA 未知 | 未知 | 未知 |
| 工作温度（P18） | −20 至 +70 °C | −20 至 +70 °C | −20 至 +70 °C |
| CP-2（P28，2026-11-22） | -N：Focus 商店 88.19 美元，9 件有货；DigiKey Marketplace 1 件 102.60 美元、100 件 89.27 美元，9 件。-CA：Focus 商店 142.45 美元，缺货；同族中有货的触摸型只有 -C（DigiKey 3 件） | 只有制造商的询价页：价格未知；交期一句写样品有库存、量产 3–4 周 | DisplayModule 商店 99.00 美元；库存与交期未写 |

### 补充一 D1：Focus LCDs E60RA-I-MW560-N 与 E60RA-I-MW480-CA

两型相同的参数只写一次，不同处分写“-N”“-CA”。两份规格书的页码都是页脚印的页码，与 PDF 页号相同。

| 编号 | 参数 | 标称（制造商） | 出处 | 参考（源码）或计算（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | Focus Display Solutions, Inc.（Focus LCDs）；E60RA-I-MW560-N（No Touch Panel，基本型）与 E60RA-I-MW480-CA（Capacitive Touch Panel，触摸变体）。面板厂：未写，未知。两型的关系：制造商没有写它们是同一面板的有无触摸两型；两份规格书的有效显示区、背光框外形、背光标签 BL0601201 与 30 针 TFT 座的针序相同，电气、光学值与推荐连接器不同（下列各格分写） | `e60ra-n` p.1、p.2、p.3 区 D2–F5（背视图）、p.5；`e60ra-ca` p.1、p.2、p.3 区 A3–C5（背视图）、p.5 | — |
| P02 | 资料 | -N：规格书 15 页，无版本字段（图纸修订栏空白），PDF 元数据修改 2021-07-08；初始化代码文件（纯文本，无版本字段）。-CA：规格书 15 页，外形图修订栏 Rev 1.0 “First” 05/26/2024，PDF 元数据修改 2025-01-03。驱动 IC 数据手册 ILI9881C Version V092（Document No ILI9881C_IDT_V092_20141105）；触摸 IC 数据手册 GT911 Rev.09（March 11, 2015）。链接、查询日期与 SHA-256 见[补充一的出处](#补充一的出处) | `e60ra-n` p.3 区 F1–G1；`e60ra-ca` p.3 区 A4–A6；`ili9881c-ds`（印不得散布的声明，经 `e60ra-ca` §6 的链接取得） 封面；`gt911`（印保密字样与水印，经 `cp2-focus-ca` 的链接取得） 封面 | — |
| P03 | 类别 | 原生 DSI（4-lane MIPI）；裸面板：规格书写本件由透射式 TFT-LCD 面板、驱动电路与背光组成（-CA 另有电容触摸），没有控制板，面板座直接是 MIPI、电源与背光 LED 两端（P32）。a-Si TFT，Transmissive / Normally Black，封面写 IPS；属 S01 的透射式 TFT LCD | `e60ra-n` p.1、p.2 Description 与 Display mode；`e60ra-ca` p.1、p.2 | — |
| P04 | 对角线 | -N：同一文档两值：6.0″（封面与规格表）；5.99″（图注 1 “5.99"HD(9:18)”）。-CA：6.0″（封面、规格表与图注 1） | `e60ra-n` p.1、p.2、p.3 注 1（区 A6）；`e60ra-ca` p.1、p.2、p.3 注 1（区 D1） | 计算：由有效显示区，√(68.04² + 136.08²) ≈ 152.14 mm，即 5.99″ |
| P05 | 有效显示区；四边余量 | 68.04 (H) × 136.08 (V) mm（两型同）；-CA 另有 CTP View Area 68.84 × 136.88 mm。四边余量见[补充一的四边余量与面板总厚](#补充一的四边余量与面板总厚p05p31) | `e60ra-n` p.2、p.3 区 A1–C4（正视图）；`e60ra-ca` p.2、p.3 区 A1–C2（正视图） | 计算：有效显示区占背光框外形面积 68.04 × 136.08 / (75.04 × 147.63) ≈ 83.6 % |
| P06 | 分辨率 | 720 (RGB) × 1440；RGB vertical stripe。像素间距：-N 0.0945 × 0.0945 mm；-CA 规格表印作 0.945 × 0.945 mm（与有效显示区不合，两值都记） | `e60ra-n` p.2；`e60ra-ca` p.2 | 计算：68.04 / 720 = 0.0945 mm；25.4 / 0.0945 ≈ 268.8 ppi |
| P07 | 原生方向；横用所需的旋转；控制器能否交换行列 | 原生竖屏：正视图写 720 RGB(H) × 1440(V)，720 沿 68.04 mm 的短边，FPC 在下沿。横用转 90° 或 270°，取哪一个看整机的安装方向，不在本任务（R05）。控制器：ILI9881C 的 Memory Access Control（36h）只有 BGR 一位；第 1 页的 22h 除 EPF[1:0]（数据格式）外，只有 `BGR_PANEL`、`REV_PANEL`、`SS_PANEL`（源极输出的扫描方向）与 `GS_PANEL`（栅极输出的扫描方向）；数据手册中没有交换行列的位，横用的 90° 或 270° 由主机一侧做（读法）。-N 的初始化代码在第 1 页写 22h = 0Ah，行注照录为 “BGR SS GS 09-180，0A-0”，即 09h 为 180°、0Ah 为 0°（SS、GS 两位同时翻转得 180°，读法） | `e60ra-n` p.3 区 B3；`e60ra-ca` p.3 区 B2；`ili9881c-ds`（印不得散布的声明，经 `e60ra-ca` §6 的链接取得） §5.3.21 p.145、§5.4.2 p.192；`e60ra-n-code:461–467` | 横用时为 1440 × 720，有效显示区为 136.08 × 68.04 mm |
| P08 | 像素格式 | 面板 16.7M 色（Display Colors）；驱动 IC 经 MIPI DSI 支持 16、18、24 位三种数据类型，另有 2 色的 Idle 模式 | `e60ra-n` p.2；`e60ra-ca` p.2；`ili9881c-ds`（印不得散布的声明，经 `e60ra-ca` §6 的链接取得） §1 p.17、§2 p.18 | 参考（源码）：RP1 的 DSI 驱动接受 RGB888、RGB666、RGB666_PACKED、RGB565（`linux-rp1-dsi:352–356`） |
| P09 | 接口与 DSI 通道数 | MIPI DSI 4 线（D0–D3 加时钟，引脚表第 7–20 脚）。驱动 IC：DSI 1.01、D-PHY 1.00；2 线 ≤ 850、3 线 ≤ 650、4 线 ≤ 550 Mbit/s | `e60ra-n` p.1、p.2、p.5；`e60ra-ca` p.1、p.2、p.5；`ili9881c-ds`（印不得散布的声明，经 `e60ra-ca` §6 的链接取得） §1 p.17、§2 p.18 | — |
| P10 | 刷新方式与更新范围 | 两份规格书都没写。驱动 IC：封面写 Without Internal GRAM；特性一节另写只供 2 色低功耗模式用的带压缩的显示 RAM；§7.1 写 Idle 模式的整帧数据经命令模式写入，退出 Idle 模式后回到 Video Mode operation。读法：正常显示为视频模式、整帧，不能按窗口局部更新 | `ili9881c-ds`（印不得散布的声明，经 `e60ra-ca` §6 的链接取得） 封面、§2 p.18、§7.1 p.270 | 参考（源码）：RP1 的 DSI 只以视频模式送像素（`linux-rp1-dsi:158–159`、`:178–179`） |
| P11 | 刷新率与像素时钟；与 RP1 DSI 的 200 MHz 上限对照 | 两份规格书都没有时序表（-CA §6 只指向 ILI9881C 数据手册 p.298–307）。-N：制造商的初始化代码文件写 `vertical_sync_active=4`、`vertical_backporch=20`、`vertical_frontporch=10`、`horizontal_sync_active=4`、`horizontal_backporch=120`、`horizontal_frontporch=20`，`RGB_CLOCK=(76.4)`、`MIPI_CLOCK=(460)`、`Frame Rate=60HZ`，只此一组，最小与最大：未知；-N 规格书的 HS 特性写 UI Instantaneous 2–12.5 ns。-CA：所存的产品页（`cp2-focus-ca`）没有代码文件的链接，刷新率与像素时钟：未知 | `e60ra-n-code:12–21`；`e60ra-n` §6.3 p.12；`e60ra-ca` §6.1–6.6 p.12 | 计算（-N）：htotal 720 + 4 + 120 + 20 = 864，vtotal 1440 + 4 + 20 + 10 = 1474，864 × 1474 × 60 ≈ 76.41 MHz，与代码的 76.4 一致；每线 76.4 × 24 / 4 ≈ 458 Mbit/s；UI 2–12.5 ns 即每线 80–500 Mbit/s，ILI9881C 四线 ≤ 550 Mbit/s，458 Mbit/s 在两者之内。参考（源码）：76.4 MHz 低于 `RP1DSI_DPI_MAX_KHZ` 200000（`linux-rp1-dsi-host:451`），458 Mbit/s 在 80–1500 Mbit/s 之内（`:306`） |
| P12 | TE 是否接到面板座 | 不适用（视频模式，P10 的读法）。面板座有 TE：第 25 脚（Tearing effect output，不用时悬空）；-N 的代码在 Sleep Out 之前写 35h（参数 00h），即 Tearing Effect Line ON | `e60ra-n` p.5；`e60ra-ca` p.5；`e60ra-n-code:626–627`；`ili9881c-ds`（印不得散布的声明，经 `e60ra-ca` §6 的链接取得） §5.3.20 p.143 | — |
| P13 | 驱动 IC 与其数据手册版本 | ILI9881C（COG，-N 图注 4；-CA 图注 3 另写 CTP DRIVER IC: GT911）；数据手册 V092（ILI9881C_IDT_V092_20141105）。同一数据手册两种写法：引言写最大 800 (RGB) × 1280；特性一节写 720 (RGB) × (480 + 4 × NL) 等四种分辨率 | `e60ra-n` p.2、p.3 注 4；`e60ra-ca` p.2、p.3 注 3；`ili9881c-ds`（印不得散布的声明，经 `e60ra-ca` §6 的链接取得） 封面、§1 p.17、§2 p.18 | 计算：1440 行时 NL = (1440 − 480) / 4 = 240 |
| P14 | 背光与控制方式 | 侧光式（edge-lighting），24 颗白光 LED；电路图为 3 串并联、每串 8 颗（A1、A2 与 K1、K2，读图）。-N：IF 60 mA、VF 24 V（典型，表）；图注 8 写 24LED，60mA，24.0 ± 0.4V。-CA：IF 60 mA；VF 两值：表写 40 V（典型），图注 8 写 VF = 24.0 ± 0.4V。规格书建议恒流驱动。控制方式：面板只引出 LEDA（第 4 脚）与 LEDK（第 2 脚），没有使能或 PWM 输入，也没有微控制器，恒流驱动与调光都在载板上；PWM 调光的方式与频率：未知（规格书未写）。驱动 IC 的 LEDPWM 输出（背光控制 PWM）没有引到 30 针座。控制协议：不适用 | `e60ra-n` p.3 注 8 与电路图（区 C6–E7）、p.5、p.10 §5.3；`e60ra-ca` p.3 注 8 与电路图（区 D3–D4）、p.5、p.11 §5.3；`ili9881c-ds`（印不得散布的声明，经 `e60ra-ca` §6 的链接取得） §3.3 p.22 | — |
| P15 | 触摸层 | -N：无。-CA：电容触摸（5-point and Gestures）加盖板；控制器 GT911；I²C（SCL、SDA）、中断 INT、复位 RST（低有效），走单独的 8 针 0.5 mm FPC。GT911 有 0xBA/0xBB 与 0x28/0x29 两组从地址（8 位写法），上电初始化时由复位与 INT 的状态选择；INT 由寄存器的 INT 位选上升沿或下降沿；I²C 建议 ≤ 400 kbit/s。1.0 不接触摸驱动（ADR-0039 决策 8） | `e60ra-n` p.1；`e60ra-ca` p.1、p.2、p.6 §3.2、p.13–14 §7.4–7.8；`gt911`（印保密字样与水印，经 `cp2-focus-ca` 的链接取得） §6.1 p.9、§8.2 p.16 | 计算：7 位地址 0x5D 或 0x14 |
| P16 | 供电（各电源轨） | VCI 2.5 / 3.3 / 6.0 V（最小、典型、最大）；IOVCC 1.65 / 1.8 / 3.3 V（两型同）；图注写 VCI 3.3V（TYP）、IOVCC 1.65–3.3V（-N）或 SUPPLY VOLTAGE 3.3V（-CA）；-N 的代码文件开头注 `VCC=3.3V,IOVCC=1.8-3.3V`。背光见 P14。-CA 的触摸 VDD：绝对最大一表写 2.66–3.47 V；直流特性的条件为 AVDD = 2.8V、VDDIO = 1.8V 或 VDDIO = AVDD | `e60ra-n` p.9 §5.2、p.3 注 6；`e60ra-ca` p.10 §5.2、p.3 注 4、p.13 §7.1–7.2；`e60ra-n-code:10` | — |
| P17 | 标称功耗 | 未知（规格书只给电流）。-N：IDD 40 mA（典型，Normal Mode Current；表中没有写对应哪一轨），背光 IF 60 mA。-CA：IDD 25 mA（典型），背光 60 mA，触摸 Normal Mode 8 mA（典型）、14.5 mA（最大） | `e60ra-n` p.9 §5.2、p.10 §5.3；`e60ra-ca` p.10 §5.2、p.11 §5.3、p.13 §7.2 | 计算（典型）：-N 背光 24 × 0.060 = 1.44 W，IDD 按 VCI 3.3 V 计约 0.13 W，合计约 1.57 W；-CA 背光按图注 24 V 为 1.44 W、按表 40 V 为 2.40 W，IDD 约 0.08 W，触摸按 2.8 V 约 0.02 W，合计约 1.54 W 或 2.50 W。IDD 按 3.3 V 计只作量级 |
| P18 | 工作温度与存储温度 | 工作 −20 至 +70 °C；存储 −30 至 +80 °C（两型同；-CA 触摸层同） | `e60ra-n` p.2、p.9 §5.1；`e60ra-ca` p.2、p.10 §5.1、p.13 §7.1 | — |

### 补充一 D1：Reshine RXL060087-A

`reshine-dwg` 是一页图纸；`reshine-page` 是制造商自己的产品页，无版本字段，按 R03 读作制造商的产品资料（负责人第 116 批），只有 P04 的 6.0″ 与 P08 的 16M 色是图纸没写、只见于它的值。

| 编号 | 参数 | 标称（制造商） | 出处 | 参考（源码）或计算（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | Reshine Display (HK) Technology Co., Limited；RXL060087-A（图号与项目号同）。只有无触摸一型（图纸没有触摸层与触摸引脚）。面板：参数表 Main driver IC 一栏写 CPT+ILI9881C-0DT00GA，正视图的标签写 5.99inch CPT；“CPT”的含义资料没写，未知 | `reshine-dwg` 区 A6–A8（标题栏）、区 B6–A8（参数表）、区 D2（正视图标签）；`reshine-page` | — |
| P02 | 资料 | 图纸一页 MODULE SPEC：DRAWING NO. RXL060087-A，VER. A；修订栏一行“第一次出图”，签 LQ，日期 20181026；图上印“由 Autodesk 教育版产品制作”。产品页：无版本字段 | `reshine-dwg` 区 A2–A4（修订栏）、区 A7–A8（图号）；`reshine-page` | — |
| P03 | 类别 | 原生 DSI（4 线，P09）；裸面板（LCM 带 FPC，没有控制板）。参数表 Display Type 写 TFT、NORMAL BLACK、TRANSMISSIVE；产品页 Display Mode: Normal Black。是否 IPS：未知（正视图标签写 ALL DIRECTION，产品页写 Viewing Direction:ALL）。属 S01 的透射式 TFT LCD | `reshine-dwg` 区 B6–A8、区 D2；`reshine-page` | — |
| P04 | 对角线 | 两份资料两值：6.0 inch（产品页）；5.99inch（图纸正视图的标签） | `reshine-page`；`reshine-dwg` 区 D2 | 计算：由有效显示区约 5.99″ |
| P05 | 有效显示区；四边余量 | 68.04 × 136.08 mm（图纸 AA；产品页 LCD viewing area 同值）。四边余量见[补充一的四边余量与面板总厚](#补充一的四边余量与面板总厚p05p31) | `reshine-dwg` 区 D1–B2（正视图）；`reshine-page` | 计算：有效显示区占背光框外形面积 68.04 × 136.08 / (70.24 × 142.43) ≈ 92.5 % |
| P06 | 分辨率 | 720 × RGB × 1440（图纸标签）；720X1440（产品页）。像素间距：未写 | `reshine-dwg` 区 D2；`reshine-page` | 计算：720 / 68.04 × 25.4 ≈ 268.8 ppi |
| P07 | 原生方向；横用所需的旋转；控制器能否交换行列 | 原生竖屏：720 沿 68.04 mm 的短边，FPC 在下沿；横用转 90° 或 270°。控制器能否交换行列：本件资料未写；所装驱动 IC 为 ILI9881C（P13），该 IC 的数据手册没有交换行列的位（同 Focus 的 P07；本件资料没有指向这份数据手册，读法） | `reshine-dwg` 区 D1–B2；`ili9881c-ds`（印不得散布的声明，经 `e60ra-ca` §6 的链接取得） §5.3.21 p.145、§5.4.2 p.192 | 横用时为 1440 × 720 |
| P08 | 像素格式 | 16M 色（产品页 Display color）；接口支持的格式：本件资料未写；驱动 IC 支持 16、18、24 位（同 Focus 的 P08） | `reshine-page`；`ili9881c-ds`（印不得散布的声明，经 `e60ra-ca` §6 的链接取得） §1 p.17 | — |
| P09 | 接口与 DSI 通道数 | MIPI DSI 4 线：引脚表 TDP0–TDP3、TDN0–TDN3 与 CLKP、CLKN；产品页 Interface: 4Lane MIPI。参数表的 Interface 与 Connector 两格空白 | `reshine-dwg` 区 D8–C8（引脚表）、区 B6–A8；`reshine-page` | — |
| P10 | 刷新方式与更新范围 | 未知（本件资料未写）。驱动 IC 一级同 Focus 的 P10（没有 GRAM，正常显示为视频模式，读法） | `ili9881c-ds`（印不得散布的声明，经 `e60ra-ca` §6 的链接取得） 封面、§7.1 p.270 | — |
| P11 | 刷新率与像素时钟；与 RP1 DSI 的 200 MHz 上限对照 | 未知（没有时序表，也没有初始化代码）；与上限的对照：未知 | — | — |
| P12 | TE 是否接到面板座 | 不适用（视频模式，P10 的读法）。面板座有 TE：第 04 脚 | `reshine-dwg` 区 D8 | — |
| P13 | 驱动 IC 与其数据手册版本 | ILI9881C：参数表写 CPT+ILI9881C-0DT00GA，大标题写 CPT+ILI9881C；产品页 Driver IC:ILI9881C。所装 IC 的数据手册版本：本件资料未给，未知 | `reshine-dwg` 区 B6–A8、区 D5–D6（大标题）；`reshine-page` | — |
| P14 | 背光与控制方式 | 白光 LED；LED 电路图为 2 串并联、每串 8 颗（读图），If: 20*2=40mA，Vf: 24±1.2V；参数表 Vf=24V(TYP)(IF=40mA)。面板只引出 LEDA（第 01 脚）与 LEDK（第 02 脚），没有使能或 PWM 脚，也没有微控制器；调光的方式与频率：未知。控制协议：不适用 | `reshine-dwg` 区 A2–A4（LED 电路图）、区 B6–A8、区 D8 | — |
| P15 | 触摸层 | 无 | `reshine-dwg`（没有触摸层，引脚表没有触摸脚） | — |
| P16 | 供电（各电源轨） | 引脚表：第 07 脚 VCC2.8V，第 06 脚 IOVCC；VCC 的范围与 IOVCC 的电压：未知。背光见 P14。第 03 脚 ID：小图为 LCD_ID 经电阻 R1 到 IOVCC、经电阻 R2 到地，R1=NC、R2=NC（读图） | `reshine-dwg` 区 D8–C8、区 C8–B8 | — |
| P17 | 标称功耗 | 未知（没有电流表；只有背光的 40 mA） | `reshine-dwg` 区 A2–A4 | 计算：背光 24 × 0.040 = 0.96 W；逻辑一轨：未知 |
| P18 | 工作温度与存储温度 | 工作 −20 至 70 °C；存储 −30 至 80 °C（图纸参数表与产品页同值） | `reshine-dwg` 区 B6–A8；`reshine-page` | — |

### 补充一 D1：DisplayModule DMKDO06001BCA

`dm-ds` 的封面不印页码，PDF 页号 = 印刷页码 + 1。规格书的时序与上电时序是图，下表中由图读出的值标“读图”。

| 编号 | 参数 | 标称（制造商） | 出处 | 参考（源码）或计算（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | DisplayModule（规格书的 Vendor 一栏）；DMKDO06001BCA（SKU；机械图 PARTS NO. 97060001A）。按 CP-1，把发布本型号规格书的 DisplayModule 读作制造商（读法）。只有带 on-cell 触摸的一型。面板厂：未写明；可靠性一节写测试结果参照 Visionox 的可靠性测试标准（照录，不据此认定面板厂） | `dm-ds` 封面、§9 p.36；`dm-dwg` 区 E6–G7（标题栏） | — |
| P02 | 资料 | 规格书 V1.0.1，修订表：V1.0.0 Jul 1, 2025 First Create；V1.0.1 Nov 18,2026 Update color gamut and voltage；39 页，由 Google Docs 导出。机械图（文件名 .webp，内容为 JPEG）：修订栏 V0 FIRST、V1 Update the model，都是 2024.07.16 | `dm-ds` 封面；`dm-dwg` 区 F1–G1 | — |
| P03 | 类别 | 原生 DSI（4LANE MIPI）；裸面板：方框图为 AMOLED FPC、AMOLED 控制器与栅极、源极驱动，没有控制板。以 LTPS 薄膜晶体管为开关的有源矩阵 AMOLED，属 S01 的 OLED。R08 要求透射式以外的类别写取它的理由：负责人第 113 批定作第 3 个候选；三个候选中四边余量最小、最薄（P05、P31）。研究要求 OLED 候选写出处证明的寿命与烧屏数据（`koine@933e9357:docs/research/kyto-target/s-display.md:88`）：寿命 OLED Life Time 30000 Hrs（最小值，条件未写；同页表下注 “*The data comes from the LCD specification.”）；烧屏（残影）的数据：未知 | `dm-ds` p.2 Description、p.4、p.8 | — |
| P04 | 对角线 | 6.01″（规格书、机械图与商店页都只有这一值）；负责人第 113 批读作 6.0″ | `dm-ds` p.2；`dm-dwg` 注 2（区 A5–B5） | 计算：由有效显示区，√(68.256² + 136.512²) ≈ 152.63 mm，即 6.01″ |
| P05 | 有效显示区；四边余量 | 68.256 (H) × 136.512 (V) mm。四边余量见[补充一的四边余量与面板总厚](#补充一的四边余量与面板总厚p05p31) | `dm-ds` p.2；`dm-dwg` 区 B2–C4（正视图） | 计算：有效显示区占外形面积 68.256 × 136.512 / (70.066 × 142.297) ≈ 93.5 % |
| P06 | 分辨率 | 1080 (RGB) × 2160；像素间距 0.0632 × 0.0632 mm；负责人第 113 批读作 18:9 | `dm-ds` p.2 | 计算：25.4 / 0.0632 ≈ 401.9 ppi；每帧 1080 × 2160 = 2332800 像素，是 720 × 1440 的 2.25 倍 |
| P07 | 原生方向；横用所需的旋转；控制器能否交换行列 | 原生竖屏：1080 horizontal by 2160 vertical；横用转 90° 或 270°。控制器 CH13721C 的数据手册没有公开，能否交换行列：未知 | `dm-ds` p.2 Description | 横用时为 2160 × 1080 |
| P08 | 像素格式 | 16.7M 色；子像素：每个像素分为红绿或蓝绿两点，相邻两个像素共用红点或蓝点，按竖条排列（规格书原文的转述），不是 RGB 竖条。接口支持的 DSI 数据类型：未知 | `dm-ds` p.2 Description | — |
| P09 | 接口与 DSI 通道数 | 4LANE MIPI（D0P/N–D3P/N 与 CLKP/N，引脚表第 2–15 脚） | `dm-ds` p.2、p.6 | — |
| P10 | 刷新方式与更新范围 | 未知（未写视频模式或命令模式）。TE 一节写 Tvdl 期间 “The display panel is updated from the Frame Memory”（照录，不据此认定模式） | `dm-ds` §6.3 p.16 | — |
| P11 | 刷新率与像素时钟；与 RP1 DSI 的 200 MHz 上限对照 | 未知：MIPI 一节只给 LP 与 HS 的电气时序参数，没有视频时序与像素时钟；与上限的对照：未知 | `dm-ds` §6.1 p.13–15 | — |
| P12 | TE 是否接到面板座 | 接到：第 26 脚 TE。TE 有 Mode 1（只含 V-Blanking 信息）与 Mode 2（V-Blanking 与 H-Blanking，同节写每场 1 个 Vsync 与 1920 个 H-sync 脉冲，与 2160 行不同，两值都记）。是否要用：刷新方式未知 | `dm-ds` p.6、§6.3 p.16 | — |
| P13 | 驱动 IC 与其数据手册版本 | CH13721C（规格书 Controller IC；机械图注 7 写 LCD controller/driver:CH13721C）；数据手册：没有公开，版本未知 | `dm-ds` p.2；`dm-dwg` 注 7 | 参考（源码）：`linux-panel-ea17ae0` 的 `drivers/gpu/drm/panel/` 目录清单（126 个文件）中没有名称含 ch13721 的文件，只作 Raspberry Pi 树中没有现成驱动的线索 |
| P14 | 背光与控制方式 | 不适用（自发光，没有背光）。亮度：命令 BRTCTRL，MIPI 地址 51h，值 0–255 | `dm-ds` §6.6 p.18 | — |
| P15 | 触摸层 | 有：on-cell，控制器 FT3519；I²C（`TSP_SCL`、`TSP_SDA`）、`TSP_INT`、`TSP_RESET` 与显示同在 39 针 FPC 上；I²C 地址：未知；中断极性：未知；FT3519 的数据手册：规格书没有指向，未取得。1.0 不接触摸驱动（ADR-0039 决策 8） | `dm-ds` p.2、p.6；`dm-dwg` 注 8 | — |
| P16 | 供电（各电源轨） | VDDIO 1.65 / 1.8 / 3.3 V；VCI 2.5 / 3.0 / 3.6 V；AVDD 6.4 / 6.7 / 6.7 V；ELVDD 4.6 V；ELVSS −3 V（直流特性，最小、典型、最大）；机械图注 3 写 VCI 2.5～3.6V、IOVCC 1.65～3.3V、ELVDD 4.6V、ELVSS −3V、AVDD 6.7。外接电源 IC：上电时序注 3 写 VPWR 是 AVDD、ELVDD、ELVSS 的电源 IC 的电源；面板以 `AVDD_EN`（第 24 脚）与 SWIRE（第 25 脚，Control the PMIC）控制它；电源 IC 的型号：未写，未知。触摸：`TSP_AVDD` 2.8 / 2.8、3.0 或 3.3 / 3.6 V；`TSP_VDDIO` 1.7 / 1.8 / 3.6 V（该行行名印作 Normal mode operating current，与值不符，照录）。另有 `MTP_PWR`（MTP 编程或擦除的电源）与 DVDD（输出） | `dm-ds` §5.2 p.11、§6.4 p.17 注 3、§7.1.2 p.19、p.6–7；`dm-dwg` 注 3 | — |
| P17 | 标称功耗 | 未知（规格书没有各轨电流） | `dm-ds` §5.2 p.11 | — |
| P18 | 工作温度与存储温度 | 工作 −20 至 +70 °C；存储 −40 至 +80 °C（规格表、绝对最大值、机械图注 4、5 同值；触摸同） | `dm-ds` p.2、§5.1 p.10、§7.1.1 p.19；`dm-dwg` 注 4、5 | — |

### 补充一的四边余量与面板总厚（P05、P31）

余量是面板外形到有效显示区的距离。外形取最外的轮廓：Focus 与 Reshine 为背光框，DisplayModule 为图纸的 OUTLINE；Focus -CA 的盖板比背光框小，另列一行。FPC 都在下沿。

| 候选 | 外形（宽 × 高，mm） | 左 | 右 | 上 | 下（FPC 一侧） | 出处与计算 |
| --- | --- | --- | --- | --- | --- | --- |
| Focus -N、-CA（背光框） | 75.04 ± 0.2 × 147.63 ± 0.2（BL OD） | 3.50（计算：75.04 − 68.04 − 3.50） | 3.50（图注） | 3.50（图注） | 8.05（计算：147.63 − 136.08 − 3.50） | `e60ra-n` p.3 区 A1–C4；`e60ra-ca` p.3 区 A1–C2；-CA 另标 AA 中心距背光框左缘 (37.52)、上缘 (71.54)，与左 3.50 一致（计算：3.50 + 68.04 / 2 = 37.52） |
| Focus -CA（盖板） | 74.44 ± 0.1 × 147.03 ± 0.1（LENS O.D，右、上两边比背光框各收 0.30，图注） | 3.20（计算：左边也收 75.04 − 74.44 − 0.30 = 0.30，3.50 − 0.30） | 3.20（计算：3.50 − 0.30） | 3.20（计算） | 7.75（计算：下边也收 147.63 − 147.03 − 0.30 = 0.30，8.05 − 0.30） | `e60ra-ca` p.3 区 A1–A2；盖板的可视区 68.84 × 136.88（LENS V.A）距背光框右、上 (3.10) |
| Reshine | 70.24 ± 0.1 × 142.43 ± 0.1（BL） | 1.10（计算：70.24 − 68.04 − 1.10） | 1.10（图注） | 1.10（图注） | 5.25（计算：142.43 − 136.08 − 1.10） | `reshine-dwg` 区 D1–C2 |
| DisplayModule | 70.066 ± 0.20 × 142.297 ± 0.20（OUTLINE） | 0.905（计算：70.066 − 68.256 − 0.905） | (0.905)（图注） | (0.905)（图注） | (4.88)（图注；计算 142.297 − 136.512 − 0.905 = 4.880，一致） | `dm-dwg` 区 B2–C4 |

横用（转 90° 或 270°）时，正视图的左、右两边成为横用的上、下两条长边，上边与 FPC 一侧的下边成为横用的左、右两条短边（读法）：Focus 为长边各 3.50、短边 3.50 与 8.05；Reshine 为 1.10、1.10 与 5.25；DisplayModule 为 0.905、0.905 与 4.88（mm）。

| 候选 | 面板总厚 | 图上另标的局部厚度 | FPC 与弯折后的厚度 | 出处 |
| --- | --- | --- | --- | --- |
| Focus -N | 2.35 ± 0.2 mm（LCM；规格表 Depth 2.35 mm） | 侧视图的下沿一段另标 4.02MAX，所指部位图上没有文字（照录）；另一侧视图标 1.14MAX（照录） | FPC 0.13 ± 0.03；器件高 1.50MAX；导电布加补强 0.30 ± 0.03 | `e60ra-n` p.2 Mechanical Information、p.3 区 C1–D6（侧视图） |
| Focus -CA | 4.43 ± 0.3 mm（TOTAL；规格表 Depth 4.43 mm），其中 LCM 2.35 ± 0.2、盖板 1.10；其余 0.98 mm 的叠层图上未注（计算：4.43 − 2.35 − 1.10）；盖板四边 Right Angle 0.15 | 另一侧视图标 1.14MAX（照录） | 两条 FPC 上器件高 1.5 MAX；侧视图标 TAPE Bonding | `e60ra-ca` p.2、p.3 区 A3–C3（侧视图） |
| Reshine | 1.51 ± 0.05 mm（EXCLUD FPC） | — | PI+FPC 0.20 ± 0.03；弯折后的参考图（区 D6–B7）：背光焊盘加黄色绝缘胶，焊锡高度 T=0.4MM（MAX）；背视图（区 D4–B5）：钢片补强 T=0.1mm，双面胶与导电双面胶 T=0.05mm | `reshine-dwg` 区 D3–B3（侧视图）、区 D4–B5（背视图）、区 D6–B7（弯折后参考图） |
| DisplayModule | 0.78 ± 0.15 mm（不含保护膜与离型膜）；Detail A 的括注参考尺寸为 POL 0.125、Encap + Cell Seal 0.255、LTPS 0.2、Cushion 0.2（和为 0.78，计算） | — | 弯折示意图（仅供参考）：泡棉表面到连接器表面最高 1.4 mm（双面胶 0.05 + FPC 0.15 + 焊锡 0.1 + 连接器 1.1）；TP 器件区最高 1.11 mm；Driver 器件区最高 1.06 mm | `dm-dwg` 区 C2–C4（侧视图）、区 D1–D2（Detail A）、区 E2–F4（弯折示意图） |

计算：DisplayModule 的面板加弯折后的连接器区约 0.78 + 1.4 = 2.18 mm（参考图的值）。

### 补充一的两值并存与资料中的不一致

| 候选 | 参数 | 值一 | 值二 | 同一文档 |
| --- | --- | --- | --- | --- |
| Focus -N | 对角线（P04） | 6.0″（`e60ra-n` p.1、p.2） | 5.99″（`e60ra-n` p.3 注 1） | 是 |
| Focus -CA | 背光 VF（P14） | 40 V 典型（`e60ra-ca` p.11 §5.3） | 24.0 ± 0.4 V（`e60ra-ca` p.3 注 8） | 是 |
| Focus -N | IOVCC 范围（P16） | 1.65–3.3 V（`e60ra-n` p.9 §5.2、p.3 注 6） | 1.8–3.3 V（`e60ra-n-code:10`） | 否 |
| Focus -CA | 像素间距（P06） | 0.945 × 0.945 mm（`e60ra-ca` p.2） | 68.04 / 720 = 0.0945 mm（计算；`e60ra-n` p.2 印 0.0945） | 否 |
| Focus | 每线速率的上限（P11） | -N 规格书 UI ≥ 2 ns，即每线 ≤ 500 Mbit/s（`e60ra-n` §6.3 p.12，换算为计算） | ILI9881C 四线 ≤ 550 Mbit/s（`ili9881c-ds`（印不得散布的声明，经 `e60ra-ca` §6 的链接取得） §1 p.17） | 否 |
| Focus、Reshine | 驱动 IC 的分辨率（P13） | 最大 800 (RGB) × 1280（`ili9881c-ds`（印不得散布的声明，经 `e60ra-ca` §6 的链接取得） §1 p.17） | 720 (RGB) × (480 + 4 × NL)（§2 p.18），1440 行时 NL = 240（计算） | 是 |
| Focus、Reshine | 驱动 IC 的显示存储器（P10） | Without Internal GRAM（`ili9881c-ds`（印不得散布的声明，经 `e60ra-ca` §6 的链接取得） 封面） | 2 色低功耗模式用的带压缩的显示 RAM（§2 p.18） | 是 |
| Reshine | 对角线（P04） | 6.0 inch（`reshine-page`） | 5.99inch（`reshine-dwg` 区 D2） | 否 |
| Reshine | 库存（P28） | Availability: Inquire；交期一句写 Samples are in stock（`reshine-page`） | 同站目录页每一件都写 Stock 0、Inquire（`reshine-cat`） | 否 |
| DisplayModule | TE Mode 2 的 H-sync 数（P12） | 每场 1920 个 H-sync（`dm-ds` §6.3 p.16） | 2160 行（`dm-ds` p.2） | 是 |
| DisplayModule | 寿命（P03） | OLED Life Time 30000 Hrs（`dm-ds` p.8） | 同页注 “*The data comes from the LCD specification.” | 是 |
| DisplayModule | 触摸直流表第二行（P16） | 行名 Normal mode operating current（`dm-ds` §7.1.2 p.19） | 该行的符号与值为 `TSP_VDDIO` 1.7 / 1.8 / 3.6 V（同处） | 是 |
| DisplayModule | 电源 IC 的使能（P16） | 上电时序图有 `OLED_EN` 一行（`dm-ds` §6.4 p.17） | 引脚表第 24 脚为 `AVDD_EN`（p.6）；两者是否同一信号：未写 | 是 |

### 补充一 D2：驱动路径

平台事实沿用原提案的[平台一侧](#平台一侧)：原生 DSI 的各条（`koine@ddd65546:docs/proposals/kyto-screen-landscape.md:195–203`）与开发板一节（`:212–223`），不另抄。该节末的核对依据（`:225`）是开工时 `krepi/0.1/F01/T04` 未合入 ADR 的后备，本节按横握重做记录对 R15 的改读不再用它，改按已合入的 [ADR-0049](../decisions/0049-krepi-display-input-connections.md) 决策 1–5 核对（同翻盖屏提案的 R15）。每个候选写五项：① 与开发显示路径（决策 1：Pi 5 的 HDMI0 经 HVS 与像素阀 0）是否相同；② 由哪一个显示设备服务驱动（决策 2）；③ 扫描路径对 CPU 软件渲染、每个输出一个平面的限制（决策 3，RP1 DSI 仍单平面），只写官方资料有出处的，不写渲染性能；④ 旋转（决策 4）；⑤ 是否在决策 5 的显示接口一句之内（`koine@ddd65546:docs/decisions/0049-krepi-display-input-connections.md:41`、`:47–48`、`:53`、`:57`、`:58`、`:59–60`）。

- **三个候选的共同处。** 都是 4 线的原生 DSI，SoC 一侧都是 RP1 的 MIPI DSI，用满一个 MIPI 口的 4 条数据线与时钟；都不占 HDMI，两路 HDMI 都留给外接显示，产品屏加两路外接 HDMI 正好三屏（原提案 `:203`），P23 对三者都不适用。
- **背光调光。** Focus 与 Reshine 的背光恒流驱动在载板上（P14）。经 RP1 的 GPIO 开关背光，在决策 5 的显示接口一句之内；调光若用 RP1 的 PWM 模块，句中只列 RP1 的 I²C 与 GPIO，按字面在句外（同翻盖屏提案所记负责人第 58 批的读法，`koine@ddd65546:docs/proposals/kyto-screen-clamshell.md:36`；横握照此写，负责人第 116 批）。选型 ADR 要用 PWM 调光时，先经计划变更或新 ADR 改决策 5，或改用经 I²C 调光的背光驱动芯片（句内）；是否放宽由 krepi 定。本节不因此判任何候选不通过，告知 krepi 时附上这一点（R26）。DisplayModule 的亮度经 DSI 命令 51h（P14），在句内；它的外接电源 IC 由面板的 `AVDD_EN` 与 SWIRE 控制（P16），不经 RP1。
- **TE。** Focus 与 Reshine 按 P10 的读法为视频模式，不用 TE。DisplayModule 的刷新方式未知（P10）：若要用 TE，原提案 `:201` 的观察适用：CM5IO 的两个 MIPI 座上没有 TE 针；用 MIPI1 的 TE（GPIO17）会与首个实验台上 GPIO17 与 GPIO27 的回环冲突，MIPI0 的 TE（GPIO16）可避开。不做引脚分配。
- **核对的结论。** 官方资料对 RP1 DSI 扫描路径的限制与 HVS 能否送 RP1 的 DSI 都没有写，是“未知”，不是与分界不合；本节没有发现与已定分界不合的硬件事实，不按 TS-08 登记。

| 编号 | 参数 | Focus E60RA（-N；-CA） | Reshine RXL060087-A | DisplayModule DMKDO06001BCA | 共同的出处；参考（源码）或计算 |
| --- | --- | --- | --- | --- | --- |
| P19 | SoC 一侧；是否在 ADR-0049 决策 5 之内 | RP1 的 MIPI DSI（4 线）；不占 HDMI。在显示接口一句之内：像素经 RP1 的 DSI；面板的配置经 DSI（驱动 IC 经 MIPI DSI 配置功能，`ili9881c-ds`（印不得散布的声明，经 `e60ra-ca` §6 的链接取得） §1 p.17；面板座没有 SPI 或 I²C，P32）；RESET 为电平输入，由 RP1 的 GPIO 给出或在载板上固定；-CA 的触摸为 RP1 的 I²C 加 INT、RST；背光见上文 | 同 Focus（没有触摸） | RP1 的 MIPI DSI（4 线）；不占 HDMI。在句内：初始化代码在 MIPI 线上送出（上电时序图），亮度命令标 MIPI 地址 51h（`dm-ds` §6.4 p.17、§6.6 p.18）；复位 REST 由 RP1 的 GPIO 给出或在载板上固定；触摸为 RP1 的 I²C 加 `TSP_INT`、`TSP_RESET` | 原提案 `:197`；`koine@ddd65546:docs/decisions/0049-krepi-display-input-connections.md:60`。参考（源码）：`linux-cm5-dts:203–204` |
| P20 | 接 CM5 的 MIPI 口 | MIPI0、MIPI1 都可用。推荐默认沿用原提案的 MIPI0（专用 I²C `SDA0`/`SCL0`；CM5IO 上 CAM/DISP 0 不需要 J6 跳线）；对本候选：-CA 的触摸 I²C 可接 `SDA0`/`SCL0` | 同；本屏不用 I²C，理由只余 CAM/DISP 0 不需要跳线一条 | 同；触摸 I²C 可接 `SDA0`/`SCL0` | `cm5-ds` §1.3、§2.5.2；原提案 `:200` |
| P21 | 配置、背光与触摸所用的 I²C 总线 | 面板配置经 DSI，背光没有总线，二者都不用 I²C；只有 -CA 的触摸（GT911）用：接 MIPI0 时为 `SDA0`/`SCL0`，接 MIPI1 时为 `ID_SD`/`ID_SC`；7 位地址 0x5D 或 0x14（计算，P15），建议 ≤ 400 kbit/s。只写总线，不做分配（R14） | 不用 I²C | 只有触摸（FT3519）用，总线同左；地址：未知 | 原提案 `:202`；`cm5-ds` §2.6.1、§2.6.2；`gt911`（印保密字样与水印，经 `cp2-focus-ca` 的链接取得） §6.1 p.9 |
| P23 | HDMI 的占用 | 不适用 | 不适用 | 不适用 | 原提案 `:203` |
| P24 | 开发板 | 两块板都不能直接接，要转接板：CM5IO 一侧是 22 针 0.5 mm 的 MIPI 座，Pi 5 一侧的排线为 22 路、针距与引脚表未知（原提案 `:216`）；面板一侧是 30 针 0.5 mm 的 FPC（-CA 另有 8 针 0.5 mm 的触摸 FPC）；另要 IOVCC（1.65–3.3 V，典型 1.8 V）、VCI（2.5–6.0 V，典型 3.3 V）两轨与约 24 V、60 mA 的恒流背光（-CA 按表为 40 V，P14），-CA 另要触摸的 VDD。CM5IO 的座上没有背光电源，座上 +3.3 V 能供多大电流：官方资料未写，未知（原提案 `:248`）。现成的转接板：制造商资料没有列出，未知；转接与接线原型属「屏幕与键盘模块原型」，不在本任务。TE 与实验台回环：不适用（视频模式，读法） | 同 Focus，面板一侧为 25 针的 FPC（端部标 FH26-25S-0.3SHW，P32），另要 VCC 2.8 V、IOVCC（电压未知）与约 24 V、40 mA 的恒流背光 | 同 Focus，面板一侧为 39 针的 FPC（座的型号：未写）；另要 VDDIO、VCI 与触摸两轨，以及外接的 AMOLED 电源 IC（AVDD 6.7 V、ELVDD 4.6 V、ELVSS −3 V，由面板的 `AVDD_EN` 与 SWIRE 控制）；初始化命令未公开，开发板上也要向供货方取得才能点亮（P25）。TE：见上文 | 原提案 `:212–223`、`:248`；`e60ra-n` p.5、p.9、p.10；`e60ra-ca` p.5、p.6；`reshine-dwg` 区 D8–C8；`dm-ds` p.6–7、§5.2 p.11 |
| P25 | krepi 侧需要的驱动与固件依赖 | ① DSI 主机与 D-PHY：RP1 的 DSI，4 线，-N 每线约 458 Mbit/s（P11）；寄存器级的文档不足（原提案 `:198`）。② 面板初始化：-N 有制造商的初始化代码：复位拉高 1 ms、拉低 10 ms、再拉高，等 120 ms；经 FFh（参数 98h、81h、03h）切到第 3 页写一组寄存器，再依次切到第 4、1 页写，切回第 0 页后写 35h、11h（Sleep Out），等 120 ms，写 29h（Display On），等 25 ms；另有进入待机（28h、10h）与退出待机（11h、29h）两段。各条命令用哪种 DSI 包（DCS 或 Generic，LP 或 HS）：未写，未知。-CA：所存的产品页没有代码文件的链接，未知；-N 的代码是否适用于 -CA：未知（两型的 IDD、背光 VF 与推荐连接器不同，P14、P17、P32）。③ 复位：RESET 低有效；驱动 IC 的复位脉宽 ≥ 10 µs，复位完成 ≤ 5 ms（Sleep In 时）或 ≤ 120 ms（Sleep Out 时），释放后 5 ms 才能发命令（-CA §6.6 指向这一页）。④ 背光：面板没有控制接口，取决于载板上的 LED 驱动器。⑤ 触摸（-CA）：GT911，1.0 不接；接入时要在上电初始化中按复位与 INT 的状态选从地址（P15）。⑥ 固件：面板一侧没有要加载的固件（没有微控制器）；krepi 下是否依赖 Raspberry Pi 固件：未知 | ① 同左。② 初始化序列：本件资料没有，未知。③ RESET（第 05 脚）；复位时序：本件资料未写，驱动 IC 一级同左（读法）。④ 同左。⑤ 没有触摸。⑥ 同左 | ① 同左；每线速率：未知（P11）。② 初始化命令：未公开，未知。上电时序（读图）：VDDIO 起后 ≥ 0 ms 起 VCI，再 ≥ 5 ms 起 VPWR，再 ≥ 5 ms 后 RSTB 拉高 ≥ 10 ms、拉低 ≥ 10 ms 再拉高；RSTB 拉低起 MIPI 线为 LP-11，RSTB 再拉高 ≥ 10 ms 后送初始化代码与 Sleep Out，再 > 120 ms 后 Display On；AVDD 与 ELVDD、ELVSS 的建立时间由寄存器 `AVDD_ONT[7:0]` 与 `SWIRE_ONF[5:0]` 控制；下电另有时序。③ 复位：tRESW ≥ 10 µs；复位完成 ≤ 5 ms（Sleep In 时）或 ≤ 120 ms（Sleep Out 时）；释放后 5 ms 才能发命令，120 ms 内不能发 Sleep Out。④ 亮度：命令 51h，0–255。⑤ 触摸 FT3519：1.0 不接。⑥ 固件：有 MTP（`MTP_PWR` 为编程或擦除的电源）；规格书写逻辑电源未上时不得加输入信号 | `e60ra-n-code:23–30`、`:32–35`、`:420–423`、`:461–464`、`:621–639`、`:641–656`；`ili9881c-ds`（印不得散布的声明，经 `e60ra-ca` §6 的链接取得） §18.4.10 p.307；`e60ra-ca` §6.6 p.12；`dm-ds` §6.2 p.16、§6.4 p.17、§6.5 p.18、§6.6 p.18、§10.1 p.37。参考（源码）：Raspberry Pi 内核的 ILI9881C 面板驱动的匹配表列 12 种面板（`ili9881c:2953–2964`），各面板模式的 vdisplay 都是 1280，没有 720 × 1440 的面板，即 Focus 与 Reshine 在树中都没有现成的面板描述 |
| P26 | 与开发显示的路径是否相同 | 不同：开发显示是 Pi 5 的 HDMI0 经 HVS 与像素阀 0（BCM2712），本屏走 RP1 的 DSI；HDMI 上的结果不说明 DSI 路径可用。经转接板可在两块开发板的 MIPI 座上走与产品相同的路径（P24） | 同左 | 同左；开发板上另要外接电源 IC 与向供货方取得的初始化命令 | `koine@ddd65546:docs/decisions/0049-krepi-display-input-connections.md:41` |
| P27 | 与 ADR-0049 的配合（②–⑤） | ② 由所接 MIPI 口的 RP1 DSI 那一个显示设备服务驱动；RESET 的 GPIO 与 -CA 触摸所在的 I²C 是 DSI 面板的控制侧信道，经持页域转办。③ CPU 软件渲染，每个输出一个平面，RP1 DSI 仍单平面；该扫描路径对 CPU 软件渲染有无官方写明的限制：未知。④ RP1 DSI 没有扫描时的旋转；原生竖屏，横用的 90° 或 270° 由 kosmo 在软件合成时执行（P07）；最小恢复客户端的位图按 720 × 1440 竖屏准备。⑤ 在显示接口一句之内（P19）；用 RP1 的 PWM 模块调光按字面在句外（上文） | ② 同左，控制侧信道只有 RESET 等 GPIO。③、④ 同左。⑤ 同左 | ② 同左，控制侧信道为 REST 的 GPIO 与触摸的 I²C；外接电源 IC 由面板控制，不经持页域（读法）。③ 同左。④ 同左，位图按 1080 × 2160 竖屏准备。⑤ 在句内，亮度经 DSI | `koine@ddd65546:docs/decisions/0049-krepi-display-input-connections.md:47–48`、`:53`、`:57`、`:58`、`:60`。计算：帧缓冲 720 × 1440 × 4 = 4147200 B，1080 × 2160 × 4 = 9331200 B（XRGB8888）；不写渲染性能 |

### 补充一 D3：交期、样件到位条件与配合项

#### 补充一的渠道（P28）

CP-2 的数值只作比较输入，不作承诺；D5 之前不重查，ADR 引用查询日期（R18）。查询日期都是 2026-11-22（America/Los_Angeles），表中的时刻为 PST：渠道页面由负责人 2026-11-22 在浏览器（Safari）中存为 PDF，页眉印存页的本地时间，与 PDF 的创建时间相同；Reshine 的产品页由研究于同日下载。没有登录、建账户、询价或索样。页面没写的写“未知”。保存的副本与 SHA-256 见[补充一的出处](#补充一的出处)。

| 候选 | 渠道 | 型号或料号 | 单价与价格阶梯 | 库存 | 最小订购量 | 标称交期 | 其他 | 查询时刻 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Focus -N | Focus LCDs 自营商店（`cp2-focus-n`） | E60RA-I-MW560-N | 88.19 美元；页面没有价格阶梯 | 9 in stock | 未知（数量框为 1） | 未知（页面没写；另有 Order Samples 与 Get Quote 两个按钮） | Product Lifecycle Status: Recommended for New Designs | 18:46 |
| Focus -N | DigiKey Marketplace（`cp2-dk-n`） | E60RA-I-MW560-N（DigiKey 2632-E60RA-I-MW560-N-ND） | Bulk：1 件 102.60、10 件 99.73、25 件 94.80、50 件 91.52、100 件 89.27 美元 | In-Stock: 9 | 未知（阶梯自 1 件起；Manufacturer Standard Package 1） | Will ship in approximately 1 days from Focus LCDs | Marketplace Product，由 Focus LCDs 发货；Non-Cancelable/Non-Returnable；Maximum purchase limit：Bulk 100，每 30 天；Part Status: Active | 18:50 |
| Focus -CA | Focus LCDs 自营商店（`cp2-focus-ca`） | E60RA-I-MW480-CA | 142.45 美元 | Out of stock | 未知（页面没有数量框） | 未知 | Recommended for New Designs；DigiKey 上没有 -CA（负责人 2026-11-22 所述，第 112 批），负责人改存了 -C 的页面 | 18:46 |
| 同族 -C（不是候选，第 113 批要求注明） | DigiKey Marketplace（`cp2-dk-c`） | E60RA-I-MW480-C（2632-E60RA-I-MW480-C-ND） | Bulk：1 件 184.77、10 件 175.78、25 件 168.60、50 件 155.01、100 件 139.83 美元 | In-Stock: 3 | 未知 | 约 1 天，由 Focus LCDs 发货 | 同 -N 的 DigiKey 页（不可取消、不可退货；每 30 天限购 100；Active）。同族中有货的触摸型只有 -C，它的盖板四边余量为 13.50 mm 起（[所查的范围](#补充一所查的范围与不取的件)） | 18:51 |
| Reshine | 制造商产品页（`reshine-page`；询价页，不是经销商） | RXL060087-A | 未知（页面没有价格） | 两种说法：Availability: Inquire；交期一句写 Samples are in stock（同站目录页每一件都写 Stock 0、Inquire，`reshine-cat`） | 未知 | Lead Time: Samples are in stock; Mass production 3-4 weeks；同页问答写标准订单的交期一般为 3 周 | Whether to support customization: yes；经销商页面：没有找到 | 15:48（目录页 15:40） |
| DisplayModule | DisplayModule 自营商店（`cp2-dm`） | DMKDO06001BCA | 99.00 美元；页面没有价格阶梯（另有 Add to quote 与分期付款字样） | 未知（页面没有库存字样） | 未知（数量框为 1） | 未知（页顶横幅写 Free shipping） | 页面把量产供货（mass-production availability）列在须向供货方确认的各项中（第 16/19 页）；商店页的 Key specifications 写 Interface SPI / I2C，与规格书的 4LANE MIPI 不同，商店页不作参数出处 | 18:54 |

单价区间（1 件）：Focus -N 88.19–102.60 美元，-CA 142.45 美元（缺货），DisplayModule 99.00 美元，Reshine 未知。

#### 补充一的停产、限购与运输限制（P29）

只写有出处的项；替代件与生命周期的判断不写（R18）。

| 候选 | 停产与生产期限 | 限购与运输限制 | 出处 |
| --- | --- | --- | --- |
| Focus -N | 生产期限：无出处。制造商商店标示 Recommended for New Designs；DigiKey 标 Part Status: Active | DigiKey 每 30 天限购 100 件（Bulk），不可取消、不可退货；运输限制：无出处 | `cp2-focus-n`；`cp2-dk-n` |
| Focus -CA | 生产期限：无出处；Recommended for New Designs；制造商商店缺货 | 无出处 | `cp2-focus-ca` |
| Reshine | 无出处（图纸为 2018-10-26 的 VER. A，只是版本事实，不作生命周期的判断） | 无出处 | `reshine-dwg`；`reshine-page` |
| DisplayModule | 无出处；商店页把量产供货列为须向供货方确认 | 无出处 | `cp2-dm` 第 16/19 页 |

#### 补充一的样件到位条件（P30）

样件采购都须负责人按 TS-11 授权，写在选型 ADR 中（D5）。建议的数量按 DB20：样件在 Pi 5 与 CM5IO 上分别记录（`koine@ddd65546:docs/decisions/0041-kyto-long-term-plan.md:268`；R18）。开箱核对项按 CP-2：型号、数量、外观、随附资料。

| 候选 | 建议数量与理由 | 另需（同在授权之内） | 开箱核对项 | 出处 |
| --- | --- | --- | --- | --- |
| Focus -N | 2 块：Pi 5 与 CM5IO 各接 1 块，分别记录 | 两块开发板都要转接板与约 24 V、60 mA 的恒流背光（P24）；转接板属「屏幕与键盘模块原型」，不在本任务，样件到货后要它才能上电 | 型号（背视图的背光标签 BL0601201；型号标签的位置：图纸未注，未知）；数量；外观（偏光片易损，不可按压或刮伤；下沿的 FPC 不得受力；偏光片的保护膜在使用前慢慢撕下）；随附资料：资料没有列出，未知 | `e60ra-n` p.3 区 D2、p.15 §7.1 第 3、11 条、§7.2 第 5 条 |
| Focus -CA（取触摸变体时） | 1 块，与 -N 对照触摸层与厚度；商店缺货，须先有货 | 另要 8 针触摸 FPC 的转接 | 型号（背视图印 E60RA-I-MW480-CA、FocusLCDs 与 BL0601201，读图）；数量；外观（盖板四边、两条 FPC 与钢补强）；随附资料：未知 | `e60ra-ca` p.3 区 A4–A5、p.15 §9.1 |
| Reshine | 2 块（同 Focus -N 的理由）；要先向制造商询价，询价也在负责人的授权之内（R18 不由起草做） | 两块开发板都要 25 针 FPC 的转接板与约 24 V、40 mA 的恒流背光 | 型号（图纸没有注明标签的位置，未知）；数量；外观（偏光片、展开出货的 FPC、钢片补强与导电双面胶）；随附资料：未知 | `reshine-dwg` 区 D4–B5、区 D6–B7 |
| DisplayModule | 2 块（同上）；到货后要点亮还要初始化命令，须向供货方取得（R18 不由起草做） | 两块开发板都要带 AMOLED 电源 IC 的转接板 | 型号；数量；外观（玻璃面板，规格书写不得跌落或用力按压；展平出货的 FPC；保护膜）；随附资料：未知 | `dm-dwg` 区 E2–F4；`dm-ds` §10.1 p.37 |

#### 补充一的结构配合项（P31）

供横握形态提案 `kyto/0.1/M00/T01` 取作输入（R19）。只写标称值与出处，不写实测值；屏幕窗口的设计开孔与开孔后的可见区归 kyto 目标全集 0.3 的 S07，整机中的安装方向归 `kyto/0.1/M00/T01`，都不在本表（R05）。按负责人第 108 批，先写无触摸的基本型。

| 项 | Focus -N（基本型）；-CA（触摸变体） | Reshine RXL060087-A | DisplayModule DMKDO06001BCA |
| --- | --- | --- | --- |
| 外形 | 背光框 75.04 ± 0.2 × 147.63 ± 0.2 mm；LCD 玻璃 70.04 × 141.90 mm，距背光框右、上 2.50（-N 正视图）；-CA 的盖板 74.44 ± 0.1 × 147.03 ± 0.1 mm，在背光框之内（`e60ra-n` p.3 区 A1–C4；`e60ra-ca` p.3 区 A1–C2） | 背光框 70.24 ± 0.1 × 142.43 ± 0.1 mm；LCD 70.04 × 141.78、偏光片 69.54 × 138.24 mm，距右、上各 0.10、0.35（`reshine-dwg` 区 D1–C2） | 70.066 ± 0.20 × 142.297 ± 0.20 mm（OUTLINE）；POL 69.766 × 138.067、ENCAP 纵向 139.417 mm；背面泡棉 69.466 × 141.697 mm（`dm-dwg` 区 B2–C4、区 D2–E4） |
| 四边余量与面板总厚 | 见[补充一的四边余量与面板总厚](#补充一的四边余量与面板总厚p05p31)：3.50 / 3.50 / 3.50 / 8.05 mm；-N 2.35 mm，-CA 4.43 mm | 1.10 / 1.10 / 1.10 / 5.25 mm；1.51 mm | 0.905 / 0.905 / 0.905 / 4.88 mm；0.78 mm |
| 安装方式 | 图纸没有安装孔或安装耳，未知；-CA 的盖板为胶带粘接（侧视图 TAPE Bonding），正视图注 BLACK (BELOW)（读图） | 图纸没有安装孔或安装耳，未知。注 4：客户机壳上的泡棉需进入玻璃单边 0.3MM（MIN），防止漏光；注 5：客户需保证触摸屏下表面到玻璃上表面最少 0.3MM 以上（非贴合）（`reshine-dwg` 区 A1–A2） | 没有安装孔；背面为泡棉，泡棉保护膜有把手；安装方式：未知（`dm-dwg` 区 D2–E4） |
| FPC 与连接器的位置 | -N：TFT FPC 从下沿引出，自背光框下沿到 FPC 端部 48.32 ± 0.5 mm；端部宽 15.50 ± 0.1，30 针，P0.5 × 29 = 14.50，针宽 0.30；FPC 尾段左缘距背光框左缘 29.77、器件区左缘距 13.08；器件区 50.71 ± 0.2 宽、10.98 高（读图，`e60ra-n` p.3 区 A4–C6）。-CA：TFT FPC 48.82 ± 0.5 mm，端部 15.50 ± 0.1；触摸 FPC 58.70 ± 0.5 mm，端部 4.50 ± 0.1，8 针，P0.5 × (8 − 1) = 3.50 ± 0.05（`e60ra-ca` p.3 区 C1–C2）。FPC 弯到背面后：TFT FPC 端部距背光框下沿 45.32 ± 0.5、距背视图右缘 29.77 ± 0.5；-CA 的触摸 FPC 端部距下沿 53.29 ± 0.5、距右缘 13.93 ± 0.5（读图，`e60ra-n` p.3 区 E2–F5；`e60ra-ca` p.3 区 B4–C5） | FPC 从下沿引出，自背光框下沿到端部 106.31 ± 0.5 mm（读图：尺寸线起于背光框下沿）；端部宽 7.80，25 针，端部标 FH26-25S-0.3SHW；有白色对位丝印线（`reshine-dwg` 区 C1–B2、区 B5）。弯折后的参考图：FPC 端部距下沿 104.71 mm（区 D6–B7） | FPC 在下沿，展平时伸出外形下沿 (23.28) mm；39 针；连接器高 Max1.1mm，型号未写；Driver 器件高 Max0.7mm，TP 器件高 Max0.6mm（`dm-dwg` 区 B4–C5） |
| 弯折要求 | 背视图画出 FPC 弯到背面后的位置，弯折处伸出背光框下沿 0.80MAX（读图）；-CA 图中写 FPC bending diagram 与 Product FPC unfold shipment（展平出货）。允许的弯折半径与次数：未知。FPC 在下侧，不得受力（`e60ra-n` p.15 §7.2 第 5 条） | 弯折后的参考图：弯折处伸出下沿 0.60MAX；FPC 展开出货；弯折半径与次数：未知（`reshine-dwg` 区 D6–B7） | 弯折示意图（仅供参考）：弯折处伸出外形下沿 (Max1.2)(T-FPC) 与 (Max1.0)(D-FPC)；弯折后的厚度见总厚表；模组出货状态为 FPC 展平；允许的弯折半径与禁区：未写（`dm-dwg` 区 E2–F4、区 C5–E5） |
| 所需空间 | 外形与厚度见上；下沿另加 FPC 弯折的 0.80 与背面的 FPC 与器件；载板上的 30 针座（-CA 另加 8 针座） | 外形与厚度见上；下沿另加 0.60 与背面的 FPC；载板上的 25 针座 | 外形与厚度见上；下沿另加 1.2；背面连接器区最高 1.4；载板上的 39 针座与外接电源 IC |
| 屏幕窗口开孔的输入 | AA 68.04 × 136.08；LCD 玻璃 70.04 × 141.90；偏光片的开口：图纸未注，未知。-CA：盖板可视区 68.84 × 136.88（LENS V.A），距背光框右、上 (3.10) | AA 68.04 × 136.08；偏光片 69.54 × 138.24；注 4：机壳上的泡棉须伸入玻璃边缘以内，单边 ≥ 0.3（防漏光） | AA 68.256 × 136.512；POL 69.766 × 138.067 |
| 图注与公差 | -N：未注公差 X.X ± 0.3、X.XX ± 0.2；-CA：General Tol ±0.3，图框写不得量图（DO NOT SCALE OFF THIS DRAWING），以 PDF 图纸为母版 | GENERAL TOLERANCE: ±0.2；(…) 为参考尺寸（注 1、2） | 未注公差 ±0.2（注 6）；标题栏 X.X ± 0.3、X.XX ± 0.2 |

#### 补充一的面板座与信号组（P32）

只写连接器的型号或类型、针数与资料列出的信号组，不写逐针表（R10）。

| 候选 | 座 | 信号组 | 出处 |
| --- | --- | --- | --- |
| Focus -N | 30 针 0.5 mm FPC，推荐 FH19C-30S-0.5SH(99) | 背光 LEDA、LEDK；地；MIPI D0–D3 与时钟；TE；RESET（低有效）；IOVCC；VCI；NC。没有 I²C、SPI 或 ID 脚 | `e60ra-n` p.5 |
| Focus -CA | TFT：30 针 0.5 mm，推荐 FH12-30S-0.5SH(55)；触摸：8 针 0.5 mm，推荐 FH12-8S-0.5SH(55) | TFT 同 -N（RESET 另写不用时接 IOVCC 电平）；触摸：GND、NC、VDD、SCL、SDA、INT、RST、GND | `e60ra-ca` p.5、p.6 |
| Reshine | 25 针 FPC，端部标 FH26-25S-0.3SHW | LEDA、LEDK；ID；TE；RESET；IOVCC；VCC2.8V；地；MIPI 数据 0–3 与时钟（TDP、TDN、CLKP、CLKN）；NC（第 24、25 脚）；第 14 脚印作 GDN（照录）。没有 I²C 或 SPI | `reshine-dwg` 区 D8–C8、区 B5 |
| DisplayModule | 39 针 FPC，座的型号：未写 | 地；MIPI D0–D3 与时钟；触摸 `TSP_INT`、`TSP_RESET`、`TSP_SCL`、`TSP_SDA`、`TSP_AVDD`、`TSP_VDDIO`；AVDD、`AVDD_EN`、SWIRE（外接电源 IC）；TE；REST（复位）；VDDIO；ELVSS 三针、ELVDD 三针；`MTP_PWR`；VCI；DVDD（输出）。没有 SPI | `dm-ds` p.6–7；`dm-dwg` 区 G2–G5 |

#### 补充一的 krepi 配合项（P33）

引用 P19–P27，不另写（R19）：

| 项 | Focus E60RA | Reshine RXL060087-A | DisplayModule DMKDO06001BCA |
| --- | --- | --- | --- |
| 接口（P19） | RP1 的 DSI，4 线 | RP1 的 DSI，4 线 | RP1 的 DSI，4 线 |
| 端口与总线（P20、P21） | 推荐 MIPI0；-N 不用 I²C，-CA 的触摸用 | 推荐 MIPI0；不用 I²C | 推荐 MIPI0；触摸用 I²C |
| 对外接显示（P23） | 两路 HDMI 都在 | 两路 HDMI 都在 | 两路 HDMI 都在 |
| 驱动与固件（P25） | DSI 主机与 D-PHY；制造商给出的初始化代码（-N 有，-CA 未知）；背光由载板的 LED 驱动器决定 | DSI 主机与 D-PHY；初始化序列未知；背光同左 | DSI 主机与 D-PHY；初始化命令未公开；外接 AMOLED 电源 IC；亮度经 51h |
| 与开发显示（P26、P27） | 不同路 | 不同路 | 不同路 |

### 补充一内的比较

起草建议，供 D5 取舍（CP-4），不是决定；原提案的[推荐默认](#推荐默认)不因本节而改，D5 的选型 ADR 在三份的全部候选中选定。按负责人的目标比较：屏幕黑边一定要小、尽量 16:9（第 104 批）；本档为 6.0″、18:9（第 107 批）；按无触摸的薄面板画，触摸作变体（第 108 批）。

| 维度 | Focus -N（-CA） | Reshine | DisplayModule |
| --- | --- | --- | --- |
| 黑边（横用：长边各、远端短边、FPC 一侧，P05） | 3.50、3.50、8.05 mm | 1.10、1.10、5.25 mm | 0.905、0.905、4.88 mm |
| 面板总厚（P31） | 2.35 mm（4.43 mm） | 1.51 mm | 0.78 mm（加弯折后的连接器区约 2.18 mm，计算） |
| 点亮所需的面板资料是否公开（P11、P25） | -N：初始化代码、时序参数与驱动 IC 的数据手册都公开，各条命令所用的 DSI 包类型未知；-CA 没有代码 | 否：初始化序列与时序都未知 | 否：初始化命令与时序未公开，另要外接电源 IC |
| CP-2（P28） | -N 两个渠道有货；-CA 缺货 | 只有询价页，价格未知 | 商店有价，库存与交期未写 |
| 显示技术的代价（P03） | 透射式 LCD，要载板的恒流背光 | 同左 | OLED：寿命 30000 h（条件未写），烧屏数据未知 |
| 标称功耗（P17，计算） | 约 1.57 W（-CA 约 1.54 或 2.50 W） | 背光 0.96 W，逻辑一轨未知 | 未知 |

- **比例。** 三者都是 18:9，按负责人第 105 批读作 16:9 的“接近的比例”。同为 6.0″ 时，16:9 的有效显示区约为 132.83 × 74.72 mm（计算：6.0 × 25.4 × 16 / √(16² + 9²) 与 × 9 / √(16² + 9²)），Focus 与 Reshine 的 136.08 × 68.04 mm（横用）宽约 3.3 mm、矮约 6.7 mm（计算）。
- **起草建议：本档取 Focus E60RA-I-MW560-N（负责人第 116 批准许保留，写明代价）。** 理由：三个候选中只有它公开了点亮所需的面板资料（制造商的初始化代码与时序参数、驱动 IC 的数据手册；各条命令所用的 DSI 包类型未知，P25），转接板与恒流背光就位后（P24、P30），可以按 DB20 在 Pi 5 与 CM5IO 上分别试点亮、分别记录；两个渠道有货（P28）；工作温度与另两个相同。代价：黑边三者中最宽（FPC 一侧 8.05 mm）、最厚（2.35 mm），与第 104 批“黑边一定要小”差得最多；触摸变体 -CA 缺货、没有代码；生产期限无出处。
- **改选的条件（负责人第 116 批）。** 取得初始化序列与时序之后，可以改选 Reshine 或 DisplayModule：Reshine 要向制造商询价，DisplayModule 要向供货方取得，都要负责人授权（R18，起草不询价、不索样）。
- **改选时还要权衡的（起草的判断）。** Reshine 是两个 LCD 候选中更合第 104 批目标的一个（黑边与厚度都小于 Focus），横握形态 ADR（`kyto/0.1/M00/T01` D4）若把给屏的边框余量放在首位，它的分量更重。DisplayModule 黑边最窄、最薄，对第 104 批的目标最合；代价是 OLED 的寿命与烧屏数据不足、要外接电源 IC。
- **受影响的判据**：D5（选定的候选与样件清单）；D3 的 P30（样件数量与询价）与 P31（`kyto/0.1/M00/T01` 的输入）；D6 中 Product screen 一行的横握部分。

### 补充一的出处

本地副本都在项目组工件目录 `kyto/0.1-e00-t00/sources/` 下，按下载批次各放一个目录，未执行；SHA-256 于 2026-11-22 复算，与各目录的访问记录或 `SHA256SUMS` 相同（负责人所存的目录没有这两种文件，下表即其清单）。查询日期都是 2026-11-22（America/Los_Angeles），括注的时刻为 PST。

#### 补充一的候选资料

| id | 类别 | 标题与文档号或版本 | 链接 | 查询日期 | 本地副本 | SHA-256 |
| --- | --- | --- | --- | --- | --- | --- |
| `e60ra-n` | 制造商 | Focus LCDs，TFT Display Module Part Number E60RA-I-MW560-N（规格书，15 页；页脚印的页码与 PDF 页号相同）；无版本字段（图纸修订栏空白），PDF 元数据修改 2021-07-08 | https://focuslcds.com/wp-content/uploads/Specs/E60RA-I-MW560-N_Spec.pdf （产品页所链的 https://focuslcds.com/wp-content/uploads/2025/08/E60RA-I-MW560-N_Spec.pdf 内容相同） | 2026-11-22（15:41） | `focuslcds-e60ra-i-mw560-n-20261122/E60RA-I-MW560-N_Spec.pdf` | `2873f8973c1b05d1c295983ad8102c1b142d8924d284523427afdbe5e60eda41` |
| `e60ra-n-code` | 制造商 | E60RA-I-MW560-N 4 Lane MIPI Code（初始化代码与时序参数，纯文本，CRLF；注释中的中文标点为 GBK 编码；行号按文件的行）；无版本字段 | https://focuslcds.com/wp-content/uploads/2025/09/E60RA-I-MW560-N-4LANE-MIPI-CODE.txt （`cp2-focus-n` 所存产品页 Code 一栏所链） | 2026-11-22（19:08） | `focuslcds-e60ra-i-mw560-n-docs-20261123/E60RA-I-MW560-N-4LANE-MIPI-CODE.txt` | `68bd2e1ce1b060ba3adff4597395577ca1e03a86960114b43bbe3c694374a9b0` |
| `e60ra-ca` | 制造商 | Focus LCDs，TFT Display Module Part Number E60RA-I-MW480-CA（规格书，15 页；页码同 `e60ra-n`）；外形图修订栏 Rev 1.0 First 05/26/2024，PDF 元数据修改 2025-01-03 | https://focuslcds.com/wp-content/uploads/2025/09/E60RA-I-MW480-CA_Spec.pdf | 2026-11-22（15:38） | `focuslcds-e60ra-i-mw480-ca-20261122/E60RA-I-MW480-CA_Spec.pdf` | `cd016cfb6b9b101bea637e2e13574ae9a7f9722245f9e72d1096515c9a782d58` |
| `e60ra-c` | 制造商（只用于所查的范围与不取的理由） | Focus LCDs，TFT Display Module Part Number E60RA-I-MW480-C（规格书，19 页）；无版本字段，PDF 元数据修改 2021-07-08 | https://focuslcds.com/wp-content/uploads/Specs/E60RA-I-MW480-C_Spec.pdf | 2026-11-22（15:41） | `focuslcds-e60ra-i-mw480-c-20261122/E60RA-I-MW480-C_Spec.pdf` | `938a4cae289691a14452d065ddb50281a106c73d8470fa9c1d19adcd6aff2e57` |
| `ili9881c-ds` | 制造商（驱动 IC，ILI Technology Corp.） | ILI9881C a-Si TFT LCD Single-Chip Driver，800(RGB) x 1280 Resolution，16.7M-color，Without Internal GRAM，Specification，320 页；页脚印 Page n of 320，与 PDF 页号相同；除封面外每页页脚印 ILI 的不得散布、复制或披露的声明；由 `e60ra-ca` §6 与两型产品页所链，不需账户；Reshine 的资料没有指向它。Version V092，Document No ILI9881C_IDT_V092_20141105 | https://focuslcds.com/wp-content/uploads/Drivers/ILI9881C.pdf | 2026-11-22（15:46） | `focuslcds-ili9881c-20261122/ILI9881C.pdf` | `57b146b880b0ab446cf67a0f73e4e7bda4f271a0acc95b28086a3471f8db7ebf` |
| `gt911` | 制造商（触摸 IC，GOODIX） | GT911: 5-Point Capacitive Touch Controller for Small-Sized MID，Rev.09（March 11, 2015），印刷页码与 PDF 页号相同；每页印 GOODIX 的保密字样与水印；-CA 规格书 §7.4–7.8 写的链接为 https://focuslcds.com/content/GT911.pdf ，本副本取自右列的链接，即 `cp2-focus-ca` 所存产品页中 GT911 Specification Sheet 的链接；与翻盖屏提案的 `gt911` 是同一文件（SHA-256 相同） | https://focuslcds.com/wp-content/uploads/Drivers/GT911.pdf | 2026-11-22（19:09） | `focuslcds-e60ra-i-mw480-ca-docs-20261123/GT911.pdf` | `3ac5cd4518950da0f2b1aa21a723915f873fceacd39268f25cf8b9f9cc503a42` |
| `reshine-dwg` | 制造商 | Reshine Display (HK) Technology Co., Limited，MODULE SPEC RXL060087-A（图纸 1 页，A4 横置；区号按转正后的图框）；DRAWING NO. RXL060087-A，VER. A，第一次出图 20181026 | https://www.reshine-display.com/phoenix/admin/download?fileId=BRApfYbetTzj&dp=GvUApKfKKUAU （产品页的下载链接，跳转到 ldycdn.com 上的文件） | 2026-11-22（15:40） | `reshine-rxl060087-a-20261122/RXL060087-A-Model.pdf` | `e9fb588f9c1adf65fd85c68e5a3553890528e0c5ab71f58c3cad46881ad5f6e9` |
| `reshine-page` | 制造商（产品页；没有价格与购物功能，同时是 CP-2 唯一的供货信息） | 6.0 Inch Mipi Lcd Display（Reshine 产品页，Model RXL060087-A）；无版本字段；下载时 curl 报分块传输读不完（退出码 23），所存文件以 `</html>` 结束，两次下载相同 | https://www.reshine-display.com/6-0-inch-mipi-lcd-display.html | 2026-11-22（15:48） | `reshine-rxl060087-a-20261122/product-page.html` | `9e7e7facbd2cd1df92066be89e14583438a3e163b81049daa9c959246c1d89ff` |
| `reshine-cat` | 目录（制造商站；只用于所查的范围与库存的另一说法） | Mipi Tft Lcd Display（Reshine 的目录页）；无版本字段；下载时 curl 退出码 23，所存文件以 `</html>` 结束，目录共 7 件、都在这一页 | https://www.reshine-display.com/mipi-tft-lcd-display.html | 2026-11-22（15:40） | `reshine-catalog-20261122/mipi-tft-lcd-display.html` | `e1552ebbd0931847f1bfcdbe20091da28a397397f3319855ed9d001a7e77627e` |
| `dm-ds` | 制造商（品牌方；面板厂未写明） | DisplayModule Product Specification，SKU DMKDO06001BCA，39 页（封面不印页码，PDF 页号 = 印刷页码 + 1；由 Google Docs 导出）；V1.0.1（Nov 18, 2026，Update color gamut and voltage；V1.0.0 Jul 1, 2025） | https://cdn.shopify.com/s/files/1/0264/7629/files/DMKDO06001BCA_Datasheet_V1.0.1.pdf?v=1794991582 （`cp2-dm` 所存商店页 Resources & Downloads 所链） | 2026-11-22（19:09） | `displaymodule-dmkdo06001bca-20261123/DMKDO06001BCA_Datasheet_V1.0.1.pdf` | `319097ef27729d3e9942c015ae0de31ad037c25ee906fc07becbfbf30d8155e9` |
| `dm-dwg` | 制造商 | DMKDO06001BCA 机械图（文件名 .webp，内容为 JPEG，3472 × 4911 像素；上下两份同一图纸，上为黑白、下为彩色，区号按上一份的图框）；PARTS NO. 97060001A，修订 V0 FIRST、V1 Update the model，都是 2024.07.16 | https://cdn.shopify.com/s/files/1/0264/7629/files/DMKDO06001BCA.webp?v=1755070387 （同上） | 2026-11-22（19:09） | `displaymodule-dmkdo06001bca-20261123/DMKDO06001BCA.webp` | `86254343b0995d8915aece2c33faa03e36e96ec56e358297e010326d81604c19` |
| `dm-tft60` | 制造商（只用于所查的范围与不取的理由） | DisplayModule DM-TFT60-430，6.0" IPS 720X1440 Display Panel with Capacitive Touch – MIPI（19 页，页脚印 n / 19）；修订记录 2022-04-18 First release | https://cdn.shopify.com/s/files/1/0264/7629/files/DM-TFT60-430_Datasheet.pdf | 2026-11-22（15:38） | `dm-tft60-430-20261122/DM-TFT60-430_Datasheet.pdf` | `2d1c1d76a028e8ef16e3a9c71dab7058b98567728d603754b800cc559e42d5d8` |

#### 补充一的渠道页面与目录页

渠道页面只用于 CP-2，目录页只用于所查的范围；都由负责人 2026-11-22 在浏览器（Safari）中存为 PDF，页码按 PDF 页脚印的“第 n/m 页”。

| id | 类别 | 页面（PDF 标题与页数） | 链接（页脚所印） | 查询日期 | 本地副本 | SHA-256 |
| --- | --- | --- | --- | --- | --- | --- |
| `cp2-focus-n` | 渠道（制造商自营商店） | E60RA-I-MW560-N - Focus LCDs（4 页） | https://focuslcds.com/product/e60ra-i-mw560-n/ | 2026-11-22（18:46，页眉） | `cp2-owner-screen-20261123/E60RA-I-MW560-N - Focus LCDs.pdf` | `d037edb42b09b4bc7ff0cc6a2f9f5eb9102eca42ac6ad25f8f2668dd4e67ab57` |
| `cp2-focus-ca` | 渠道（制造商自营商店） | E60RA-I-MW480-CA - Focus LCDs（4 页） | https://focuslcds.com/product/e60ra-i-mw480-ca/ | 2026-11-22（18:46，页眉） | `cp2-owner-screen-20261123/E60RA-I-MW480-CA - Focus LCDs.pdf` | `0b7cf66249c7d790a2ee74fad1e5bde74bcee9ab9e0a43effea17deb722da414` |
| `cp2-dk-n` | 渠道（DigiKey Marketplace） | E60RA-I-MW560-N Focus LCDs \| LCD, OLED, Graphic \| DigiKey Marketplace（3 页） | https://www.digikey.com/en/products/detail/focus-lcds/E60RA-I-MW560-N/13683644 | 2026-11-22（18:50，页眉） | `cp2-owner-screen-20261123/E60RA-I-MW560-N Focus LCDs \| LCD, OLED, Graphic \| DigiKey Marketplace.pdf` | `0a1813cd463663cff40a950bb6e888a088d630595f72a8cf21cc6aa9e76e12a5` |
| `cp2-dk-c` | 渠道（DigiKey Marketplace；-C，不是 -CA） | E60RA-I-MW480-C Focus LCDs \| LCD, OLED, Graphic \| DigiKey Marketplace（3 页） | https://www.digikey.com/en/products/detail/focus-lcds/E60RA-I-MW480-C/13683591 （页脚另带查询参数，打印时截断） | 2026-11-22（18:51，页眉） | `cp2-owner-screen-20261123/E60RA-I-MW480-C Focus LCDs \| LCD, OLED, Graphic \| DigiKey Marketplace.pdf` | `a620119b6a78c7fb5f477485e6f0259fce2270fe847aed1ec1ba4d534ece17e6` |
| `cp2-dm` | 渠道（品牌方自营商店） | AMOLED Display \| 6.01 inch Display \| High Resolution Screen（19 页） | https://www.displaymodule.com/products/6-01inch-amoled-1080x2160-dmkdo06001bca | 2026-11-22（18:54，页眉） | `cp2-owner-screen-20261123/AMOLED Display \| 6.01 inch Display \| High Resolution Screen.pdf` | `08bf53c329f0ff357d060e4629afeb8e10eb712929afcb09b6af48ccd052519d` |
| `cat-unisystem-1` | 目录（经销商） | MIPI LCD-TFT Displays for Embedded Devices \| Unisystem（5 页；按尺寸递增的第 1 页） | https://unisystem.com/catalog/displays-lcd-tft/mipi | 2026-11-22（18:52，页眉） | `cp2-owner-screen-20261123/MIPI LCD-TFT Displays for Embedded Devices \| Unisystem.pdf` | `9f94d9700b8c4ca8cd8f4e45d49ae3de52ed6211dced2bddeec01df8322b1a33` |
| `cat-unisystem-2` | 目录（经销商） | MIPI LCD-TFT Displays for Embedded Devices (page 2 of 3) \| Unisystem（5 页） | https://unisystem.com/catalog/displays-lcd-tft/mipi/page/2 | 2026-11-22（19:04，页眉） | `cp2-owner-screen-20261123/MIPI LCD-TFT Displays for Embedded Devices (page 2 of 3) \| Unisystem.pdf` | `79a38fd34effc4ead8250ea383e57aeda488e145db0ab9743623849e3e37858c` |
| `cat-buydisplay` | 目录（EastRising 的 BuyDisplay 商店） | TFT LCD Display Module Touch Screen（3 页；MIPI 接口的筛选，8 件） | https://www.buydisplay.com/tft-display?interface=981 | 2026-11-22（18:53，页眉） | `cp2-owner-screen-20261123/TFT LCD Display Module Touch Screen.pdf` | `65e21efefd1bdefbee17692b849cc759e1d8c5f899c4800acfe51ac20a20136e` |

#### 补充一所引的本仓库记录与项目组工件

平台资料（`cm5-ds`、`cm5io-ds`、`cm5-transition`、`rp1-periph`、`pi5-brief`、`rpi-docs`）与参考源码（`linux-rp1-dsi`、`linux-rp1-dsi-host`、`linux-cm5-dts`、`ili9881c`、`linux-panel-ea17ae0`）沿用原提案的[出处](#出处)，不另列。

| id 或位置 | 内容 | 版本 |
| --- | --- | --- |
| [`plans/kyto-0.1.md`](../../plans/kyto-0.1.md) | 任务行（:108，D1 的第一份补充一句）；CP-1–CP-4（:38–41） | `933e9357` |
| [横握重做的计划变更记录](../../progress/history/kyto/2026-11-23-landscape-redo-plan-change.md) | 会话推出 1（:64–69）：判据、候选的计数、读法的改读（:67）、补充的形式 | `933e9357` |
| [ADR-0061 的计划变更记录](../../progress/history/kyto/2026-11-22-landscape-7in-plan-change.md) | 会话推出 1（:54–68）：批 2 为第一份补充、不勾判据（:63）；“更正”一节（:86–92） | `933e9357` |
| [ADR-0061](../decisions/0061-kyto-landscape-screen-range.md) | 决策 1（:38）；决策 4（:41–45）；未改变的事项（:63） | `933e9357` |
| [ADR-0049](../decisions/0049-krepi-display-input-connections.md) | 决策 1（:41）、2（:47–48）、3（:53、:57）、4（:58）、5（:59–60） | `933e9357` |
| [ADR-0041](../decisions/0041-kyto-long-term-plan.md) | DB20（:268） | `933e9357` |
| 本提案 | 写法（开头一条）；平台一侧（:195–203，开发板 :212–223）；原生 2 的 P24（:248）；`:225` 的后备不用 | `933e9357` |
| [翻盖屏提案](kyto-screen-clamshell.md) | 背光调光按 ADR-0049 决策 5 字面的读法（:36，负责人第 58 批）；印保密字样的资料的引用写法（:18–19，负责人第 57、61 批） | `933e9357` |
| [`docs/research/kyto-target/s-display.md`](../research/kyto-target/s-display.md) | S01 的五类（:75）；OLED 候选要写寿命与烧屏数据（:88） | `933e9357` |
| `dec-104-117` | 项目组工件目录 `kyto/0.1-line/decisions.md`：第 104 批（:1120）、第 105 批（:1133）、第 107 批（:1158）、第 108 批（:1175）、第 111 批（:1205）、第 112 批（:1212）、第 113 批（:1235–1236）、第 116 批（:1269–1271）、第 117 批（:1284）；不入库 | 2026-11-22 22:20 修改的文件，SHA-256 `e95d863f6992ec21f3de27fbdbcafcfbd67ad3f73a401b15f856805baacfdf76` |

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
