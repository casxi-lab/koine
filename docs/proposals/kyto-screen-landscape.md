---
kind: proposal
status: decided
task: kyto/0.1/E00/T00
batch: 1
criteria: [D1, D2, D3]
decided_by: [ADR-0099]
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

1. 决策 1（横握族与 5–6.9″ 横屏）；横握的屏由 [ADR-0061](../decisions/0061-kyto-landscape-screen-range.md) 决策 1 放宽到 5–7.3″。
2. 决策 3（CM5 加 kyto 自研载板）。
3. 决策 8 的触摸（A03）。
4. 决策 9（屏幕接口）；`kyto/0.1/E00/T00` 的非原生候选上限与补充三的窄边薄型 AMOLED 范围由 [ADR-0092](../decisions/0092-kyto-landscape-amoled-and-dsi-evolution.md) 决策 1、2 修订（补充三可另列至多 2 个 HDMI 输入 AMOLED 面板模块，本任务合计至多 3 个非原生候选），补充三的候选数上限（≤6）与三款负责人归档额外候选的 R03 局部放宽由 [ADR-0093](../decisions/0093-kyto-third-screen-supplement-count.md) 决策 1、3 修订（非原生名额上限不变）。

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

## 补充二：6.9″ 以上至 7.3″ 的 DSI 裸面板

- **性质**：`kyto/0.1/E00/T00` 批 3 的第二份补充（[ADR-0061](../decisions/0061-kyto-landscape-screen-range.md) 决策 3、4；[ADR-0061 的计划变更记录](../../progress/history/kyto/2026-11-22-landscape-7in-plan-change.md) 会话推出 1；候选数由 ADR-0062 改为 ≤5 个，负责人第 122 批；本节取 5 个，第 121、123 批）。按任务行 D1 的第二份补充一句另列对角线大于 6.9″、不大于 7.3″ 的原生 DSI 裸面板，D2、D3 对它们同样写；交负责人作选型 ADR（D5）的比较输入，选型 ADR 在原提案与两份补充的全部候选中选定。本节不改原提案的候选、[推荐默认](#推荐默认)与[补充一](#补充一60189-的-dsi-裸面板)；开头[前提](#前提)一节中决策 1 一条随本节加写 ADR-0061（同一会话推出对 R12 的改读），其余已合入的各节不动。按同一会话推出，D1–D4 在本节合入后的记录中勾选。本节只比较，不采购，不发询价或索样请求（CP-4）；[补充二内的比较](#补充二内的比较)是起草建议，不是决定。
- **判据与读法**：任务行 `koine@69257e89:plans/kyto-0.1.md:108` 中 D1 的第二份补充一句（对角线大于 6.9″、不大于 7.3″ 的原生 DSI 裸面板，16:9 优先，可取接近的比例，8:3 一类超宽条屏不列，另写面板外形与有效显示区的四边余量与面板总厚），共用判据 CP-1–CP-4（`koine@69257e89:plans/kyto-0.1.md:38–41`），开工记录冻结的读法 R01–R26 与参数 P01–P33（P22 已删去）。ADR-0061 的计划变更记录会话推出 1 的改读（`koine@69257e89:progress/history/kyto/2026-11-22-landscape-7in-plan-change.md:58–60`）：R01 读作第二份补充另列这一档的原生 DSI 裸面板，比例照负责人第 105 批；R02、R03、R15、R18、R20、R26 与 P05、P31 的读法同横握重做记录会话推出 1 对第一份补充的读法（`koine@69257e89:progress/history/kyto/2026-11-23-landscape-redo-plan-change.md:67`）：按 R03 与 R18 筛选，四边余量与面板总厚写在 P05、P31 两格，R02 的筛选底稿不引用，R15 按已合入的 ADR-0049 决策 1–5 核对、不再用后备，R20 的级 1 照样适用，R26 合入后告知 krepi 会话；R12 见上一条。模组上自带桥接芯片的件不列；“至多 1 个非原生”按整份提案计，原提案已有这 1 个（HDMI 输入模块）（`koine@69257e89:docs/decisions/0061-kyto-landscape-screen-range.md:43`、`:63`）。候选数：ADR-0061 决策 4 与任务行 D1 写的是 ≤3 个（`:45`；`koine@69257e89:plans/kyto-0.1.md:108`），负责人第 122 批放宽到 ≤5 个，由 ADR-0062 修订 ADR-0061 决策 3、4，随它的计划变更改任务行 D1 的这一句（[候选数的计划变更记录](../../progress/history/kyto/2026-11-23-supplement2-count-plan-change.md) 会话推出 1：D1 的新文字自该 PR 的合并提交起冻结；会话推出 2：R01 的“≤3 个”读作 ≤5 个，“候选的计数”一条读作例外；该记录晚于本节的行号基线 `69257e89`，同 ADR-0062 不写行号）；本节取 5 个，即 ≤5 个（ADR-0062）的上限：原三个 Focus 候选与 ER-TFT6.95-1（第 121 批），CDTech S070BWX86EP（第 123 批，不是推荐项）；ADR-0062 合入之前不进级 1。
- **基线与日期**：koine `main@69257e89`，本节所引 koine 文件的行号都按这个提交。查询日期按 America/Los_Angeles，括注的时刻为 PST：Focus 的三份规格书与 EK79007AD2 数据手册 2026-11-22（23:05）下载，与翻盖屏任务 2026-11-18 所下的三份规格书逐字节相同（SHA-256 同）；负责人于 2026-11-22 在浏览器（Safari）中存了 BuyDisplay 的 ER-TFT6.95-1 产品页（22:56）、该页所链的 ER-TFT6.95-1 规格书与 JD9365DA 手册（23:55，下载）、Focus 的 E70RF-I-MW450-N 与 E70RA-FW1700-N 产品页（23:56）、DigiKey 的这两型与 E70GA-I-MW800-CB 的产品页（23:56–23:57）；两个 Focus 产品页所链的 E70RA-FW1700-N 2 线与 4 线 MIPI 代码、EK73217A 与 HX8279-D 的数据手册、两份规格书于 2026-11-23（00:12）下载（两份规格书与 2026-11-22 的副本逐字节相同）；ER-TFT6.95-1 产品页所链的 8051 演示代码于 2026-11-23（00:14）请求、返回 403；负责人于 2026-11-23 在浏览器下载了该演示代码（00:46）与同页所链的连接器资料（00:47）（第 123 批），会话于 00:48 把演示代码解压到工件目录（61 个文件，只当资料读，不执行、不编译）。CDTech S070BWX86EP 的规格书沿用翻盖屏任务 2026-11-18 自制造商站所下的副本，2026-11-23 复算 SHA-256 相同；它的制造商产品页于 2026-11-23（00:59）下载，同日（00:57–00:59）在制造商站内检索与网络检索都没有找到它的经销商或商店页面；该产品页所链的 ILI9881C-0D 数据手册 V098 于 2026-11-23（19:59）下载（负责人第 126 批）；2026-12-01 会话再检索 CDTech 的商店与经销商，负责人也在浏览器中查找，都没有找到（负责人第 137 批）。翻盖屏任务的其余副本（项目组工件目录 `kyto/0.1-e00-t03/sources/`）于 2026-11-22 复算 SHA-256，与该提案所记相同。平台资料与参考源码沿用原提案 2026-11-14 的副本，id 同原提案的[出处](#出处)。
- **写法**：同本提案开头的“写法”一条与补充一的写法（“读图”“读法”“两值并存”）。Focus 三份规格书、`ertft695` 与 `cdtech-s070` 的页码都是页脚印的页码，与 PDF 页号相同。图纸的区号照各图框写：`e70rf` 的图框为列 1–6、行 A–D，`e70ra-n` 为列 A–G、行 1–7；`e70ga` 的图纸只写页与视图，读法同翻盖屏提案；`ertft695` 的图纸（p.6）横置在 A4 上、没有区号，按转正后（标题栏在下）写视图；`cdtech-s070` 的图纸（p.18）也横置在 A4 上、没有区号，按转正后（FPC 在下）写视图。“左、右、上、下”按各图纸的正视图：`e70rf`、`ertft695` 与 `cdtech-s070` 为原生竖屏、FPC 在下沿（短边）；`e70ra-n` 与 `e70ga` 为原生横屏、FPC 在下沿（长边）。印保密字样的资料：控制器数据手册 `ek79007ad2` 与 `ek79007ad3` 每页印 “FITIPOWER CONFIDENTIAL NO DISCLOSURE” 字样（前者为水印）；`jd9365` 封面印 “Confidential” 与 “Copyright © JADARD”；`hx8279d` 每页页脚印 “Himax Confidential” 与不得散布、复制或披露的声明，并有 “Himax Confidential” 与 “Do Not Copy” 两行的斜置水印（读图）；触摸 IC 的 `gt911` 每页印保密字样与水印。驱动 IC 的 `ili9881c-0d-ds`（ILI9881C-0D 的 V098）除封面外每页页脚印 ILI 的不得散布、复制或披露的声明。这六份都由制造商的规格书或产品页给出的链接直接下载，不需账户或保密协议（R03）。照翻盖屏任务的先例（负责人第 57、61 批）与负责人第 117、120、121、123、126、140 批，这六份只在本提案中引标称值，不转载原文，每处引用写作“`ek79007ad2`（印保密字样，经 `cp2-focus-ra` 的链接取得）”“`ek79007ad3`（印保密字样，经 `e70ga` p.12 的链接取得）”“`jd9365`（封面印保密字样，经 `cp2-bd-695` 的链接取得）”“`hx8279d`（印保密字样与水印，经 `cp2-focus-rf` 的链接取得）”“`gt911`（印保密字样与水印，经 `cp2-focus-ca` 的链接取得）”“`ili9881c-0d-ds`（印不得散布的声明，经 `cdtech-page` 的链接取得）”。本节另直接引补充一的 `ili9881c-ds`（ILI9881C 的 V092），每处引用照补充一写作“`ili9881c-ds`（印不得散布的声明，经 `e60ra-ca` §6 的链接取得）”。`cdtech-s070` 是制造商站上公开的规格书，但第 7–9 页（§5.3）的时序图带 “…TEK Confidential” 与 “…General Customer” 字样的斜置水印（读图，未见全文；读法：图取自驱动 IC 的资料）；本节从这三页只引“TBD”与第 7 页上半的背光电路图，不引数值，引这三页时写作“`cdtech-s070`（p.7–p.9 的图带保密水印，经 `cdtech-page` 的链接取得）”（负责人第 126 批）。CDTech S070BWX86EP 的驱动 IC 是 ILI9881C，与补充一的 Focus E60RA、Reshine 相同；本节驱动 IC 一级的值引 `cdtech-page` 所链的 ILI9881C-0D 数据手册 V098 `ili9881c-0d-ds`（印不得散布的声明，经 `cdtech-page` 的链接取得；负责人第 126 批），它与补充一所引的 `ili9881c-ds`（印不得散布的声明，经 `e60ra-ca` §6 的链接取得；ILI9881C 的 V092，负责人第 117 批）是两份文件，本节用到的各项中两份的不同写在 CDTech 的 P07、P09 与 P13 及[两值并存与资料中的不一致](#补充二的两值并存与资料中的不一致)。ER-TFT6.95-1 的制造商演示代码（`er695-demo` 及其中的 `er695-2828`、`er695-lcdh`、`er695-lcdc`、`er695-if`）是 EastRising 为演示板 ER-PCBA6304-1 写的 8051 程序：板上的 LT7683 输出 RGB，再由 SSD2828 转为 MIPI DSI 接面板（代码头注 Controller:7683+SSD2828，`er695-lcdc:7`）。照补充一对制造商代码文件的写法（`e60ra-n-code`），其中经 SSD2828 写给面板控制器 JD9365 的初始化序列作标称列的出处，注明是演示代码；SSD2828 与 LT7683 自己的寄存器设定不是面板的参数，只用于说明演示板送出的视频时序（P11），在 RP1 的 DSI 上不适用（读法）。源码只读、不执行、不编译，按 GBK 读（`er695-lcdh` 含 GBK 以外的字节，按 Latin-1 读），行号按文件的行（CRLF）；3SPI、4SPI、I2C 三份工程的 `2828.h` 逐字节相同，`lcd.h` 与 `lcd.c` 引 4SPI 一份。商店与经销商的页面（`cp2-*`）只用于 CP-2 与说明资料的链接，不作参数出处（R03）；CDTech 的产品页 `cdtech-page` 是制造商自己的、没有价格与购物功能的网页，按负责人第 116 批的读法作制造商的产品资料。D1 未列的参数（亮度、对比度、视角等）不入比较表（R04）。
- **用途**：P19 一列供 `krepi/0.1/F01/T04` 之后的 krepi 工作读取；krepi 的显示接口假设以 ADR-0049 为准，本节不替 krepi 定。[D3 的结构配合项](#补充二的结构配合项p31)写成横握形态提案 `kyto/0.1/M00/T01` 可直接取作输入的表（R19）。本节合入后由会话告知 krepi 会话（R26）。
- **负责人的决定与落点**（见下表；原文与题面在项目组工件目录 `kyto/0.1-line/decisions.md`，见[补充二的出处](#补充二的出处)的 `dec-104-140`；已定的不重议）：

| 批次 | 所选或所答（照原文） | 本节的落点 |
| --- | --- | --- |
| 第 104 批（`:1120`） | “6-6.9”，屏幕黑边一定要小，尽量选 16:9 的，机器不要给屏幕边框留太大的范围” | 四边余量与面板总厚作比较的主要一维（P05、P31，[补充二内的比较](#补充二内的比较)） |
| 第 105 批（`:1133`） | 屏比例：“16:9 优先，允许接近的比例 (Recommended)” | 1024 × 600、600 × 1024、1200 × 1920 与 800 × 1280（后两者为 16:10）读作接近的比例（所查的范围内没有像素为 16:9 的原生裸面板，[补充二内的比较](#补充二内的比较)的“比例”一条）；条屏不列（[所查的范围](#补充二所查的范围与不取的件)） |
| 第 108 批（`:1175`） | “按无触摸的薄面板画，触摸作变体 (Recommended)” | 无触摸的型号优先；规格书只列带触摸一型的 E70GA 写明这一代价（P15、P31；无触摸的型号未知）；ER-TFT6.95-1 的触摸型尚在开发，照写；CDTech S070BWX86EP 无触摸 |
| 第 112 批（`:1216–1217`） | “放宽到 7.3″ 以内”；“7″ 另作一份补充（≤3 个）” | 本节的范围（ADR-0061 决策 1、4）；候选数由第 122 批改为 ≤5 个 |
| 第 113 批（`:1237`）、第 119 批（`:1305`） | BuyDisplay 6.95″ 页面：“现在存 (Recommended)”；“我现在存，存好再开始 (Recommended)” | 负责人 2026-11-22 在浏览器保存的 `cp2-bd-695`（CP-2 与资料的链接） |
| 第 116 批（`:1269`） | Reshine 页：“算制造商的产品资料 (Recommended)” | 读法为制造商自己的、没有价格与购物功能的产品网页；BuyDisplay（EastRising 的自营商店）与 Focus 的产品页都有价格与购物车，不在这一读法之内，只用于 CP-2；ER-TFT6.95-1 的参数取自制造商规格书 `ertft695`；CDTech 的产品页 `cdtech-page` 没有价格与购物功能，按这一读法作制造商的产品资料（CDTech 的 D1 与 P24、P28、P32） |
| 第 116 批（`:1270`） | 背光调光：“照第 58 批的读法写 (Recommended)” | [D2](#补充二-d2驱动路径) 的“背光调光”一条与各候选的 P19、P27 |
| 第 116 批（`:1271`） | 起草建议：“保留 Focus -N，写明代价 (Recommended)” | 补充一的先例：取能凭公开资料（初始化代码与时序）点亮的一个，写明与“黑边一定要小”的差距与改选的条件；本节的起草建议照同一取法（[补充二内的比较](#补充二内的比较)） |
| 第 117 批（`:1284`） | 保密手册：“引用，同第 57、61 批 (Recommended)” | 准许只就补充一；本节引 `gt911` 依第 140 批 |
| 第 118 批（`:1293`） | 批 3 代理数：“约 6 个：研究与起草合为 1 个” | 本节初稿由 1 个研究兼起草的代理写成；改写见第 121、124 批 |
| 第 120 批（`:1315`） | 保密手册：“引用，同第 57、61、117 批 (Recommended)” | `ek79007ad2`、`ek79007ad3` 只引标称值，每处括注 |
| 第 120 批（`:1316`） | 再存页面：“都存，存好重筛并补 CP-2 (Recommended)” | 负责人存的 7 份（本节开头“基线与日期”一条）；ER-TFT6.95-1 重筛后列为候选；E70RF、E70RA-FW1700-N、E70GA 与 ER-TFT6.95-1 的 CP-2（P28、P29） |
| 第 121 批（`:1328`） | 6.95″ 候选：“增加候选数量”（负责人在“其他”中作答） | ER-TFT6.95-1 作第 4 个候选，原三个候选都保留 |
| 第 121 批（`:1329`） | JD9365：“引用，同前几批 (Recommended)” | `jd9365` 只引标称值，每处括注 |
| 第 121 批（`:1330`） | 改写：“加 1 个代理改写 (Recommended)” | 本节按重筛的结果由 1 个改写代理改写，交回后再进级 1 |
| 第 122 批（`:1341`） | 候选数：“放宽到 ≤5 个，同样走 ADR” | 候选数 ≤5 个（ADR-0062 修订 ADR-0061 决策 3、4）；第 123 批把第 5 个名额给了 CDTech S070BWX86EP，本节取满 5 个（[所查的范围](#补充二所查的范围与不取的件)） |
| 第 123 批（`:1351`） | HX8279-D：“引用，同前几批 (Recommended)” | `hx8279d` 只引标称值，每处括注（本节开头“写法”一条）；E70RF 引它的各格（P07–P13、P25）照此括注 |
| 第 123 批（`:1352`） | 起草建议：“取 E70RA-FW1700-N，写明代价 (Recommended)” | [补充二内的比较](#补充二内的比较)的起草建议、代价与改选的条件 |
| 第 123 批（`:1353`） | 演示代码：“我存，存好补 P11、P25 (Recommended)” | 负责人存的 8051 演示代码与连接器资料（`er695-demo`、`ercon31`）；ER-TFT6.95-1 的 P02、P07–P13、P24、P25、P32 与各表中它的格；起草建议按改选的条件重看（[补充二内的比较](#补充二内的比较)） |
| 第 123 批（`:1354`） | 第 5 名额：“把 CDTech S070BWX86EP 列作第 5 个”（不是推荐项） | CDTech S070BWX86EP 作第 5 个候选，按 P01–P33 写全（[补充二 D1：CDTech S070BWX86EP](#补充二-d1cdtech-s070bwx86ep)，D2、D3 与比较中它的格） |
| 第 124 批（`:1366`） | 第 2 次改写：“再加 1 个代理改写 (Recommended)” | 本节由第 2 个改写代理按第 123 批改写，交回后再进级 1 |
| 第 126 批（`:1384`） | 改选条件：“保持 E70RA-FW1700-N (Recommended)” | ER-TFT6.95-1 读作部分满足第 123 批的改选条件；起草建议不改，[补充二内的比较](#补充二内的比较)的改选条件 ① 写明还缺的各项 |
| 第 126 批（`:1385`） | ILI9881C：“准许引用，另下 V098”（不是推荐项） | `ili9881c-0d-ds` 只引标称值，每处括注（本节开头“写法”一条）；CDTech 的 P02、P07–P10、P13 引它（P11、P25 经 P09、P13 提到它），两份的不同写在 P07、P09、P13 与[两值并存与资料中的不一致](#补充二的两值并存与资料中的不一致) |
| 第 126 批（`:1386`） | 水印页：“照此引用，每处加括注 (Recommended)” | `cdtech-s070` p.7–p.9 照现稿引用（P02、P11、P14），括注不变 |
| 第 126 批（`:1387`） | CDTech 渠道：“我在浏览器另找渠道页”（不是推荐项） | 负责人在浏览器中查找，没有找到商店或经销商的页面（所存的是规格书，见第 137 批） |
| 第 137 批（`:1520`） | 批 3 恢复：“写“未取得”并现在恢复 (Recommended)” | CDTech 的 CP-2（P28、P29）照写“未取得”与查过的途径；本节恢复合入、进级 1 |
| 第 140 批（`:1546`） | GT911：“准许补充二引用 (Recommended)” | `gt911` 只引标称值，每处括注（本节开头“写法”一条）；E70GA 的 P15、P21 |

### 补充二所查的范围与不取的件

筛选规则：改读后的 R01（对角线大于 6.9″、不大于 7.3″ 的原生 DSI 裸面板；16:9 优先，16:10 或 18:9 一类接近的比例可列，8:3 一类条屏不列）；R03（参数取自制造商公开的资料，不需账户、保密协议、询价或索样；经销商与商店页面只用于 CP-2，本节另用 Unisystem 与 BuyDisplay 两份目录与一份经销商托管的规格书，只说明所查的范围）；CP-1（候选数 ≤5 个，ADR-0062；型号取自制造商的资料）；ADR-0061 决策 4（模组上自带桥接芯片的件不列）。所查的范围只是下表所列，不是这一档的全部市场。

| 范围 | 所见 | 大于 6.9″、不大于 7.3″ 的原生 DSI 裸面板 | 出处 |
| --- | --- | --- | --- |
| Focus LCDs 的 7″ MIPI 规格书（目录页对本机返回 403，没有逐件列举；本节查的是翻盖屏任务按该站 Specs 目录下载的 6 份 7″ 规格书，其中三份于 2026-11-22 重下；E70RF、E70RA-FW1700-N 两型另有负责人所存的产品页） | E70GA-I-MW800-CB（1024 × 600，带触摸）；E70RA-FW1700-N（1024 × 600，无触摸）；E70RA-I-MW1530-C、E70RA-I-MW1530-CA（1024 × 600，带触摸）；E70RF-I-MW450-N（1200 × 1920，无触摸）；E70RD-FS400-C（1200 × 1920，带触摸）；负责人所存 `cp2-dk-ra` 第 3/3 页另见 E70GA-I-MW1000-N（R03，见下面“不取的件”表） | 六型都是（标称 7.0″，4 线 MIPI，裸面板）；取 E70RF、E70RA-FW1700-N、E70GA，余下三型不取（下表） | `e70rf`；`e70ra-n`；`e70ga`；`e70ra-c`；`e70ra-ca`；`e70rd-c`；`cp2-focus-rf`；`cp2-focus-ra` |
| EastRising（BuyDisplay）：负责人所存的 MIPI 目录（8 件）、ER-TFT6.95-1 产品页与该页所链的规格书 | 这一档只有 ER-TFT6.95-1（6.95″）；7.84″ 1280 × 400 条屏与 8″ 在范围之外 | ER-TFT6.95-1 是（6.95″，600 × 1024，无触摸，COG 控制器 JD9365，MIPI，裸面板）；取 | `cat-buydisplay` 第 2/3、3/3 页；`cp2-bd-695`；`ertft695` p.4–p.6 |
| Unisystem 的 MIPI LCD-TFT 目录（经销商；负责人所存第 1、2 页，按尺寸递增） | 第 1 页末与第 2 页的 7″ 件：Riverdi RVT70HSD、RVT70HSM 两个系列（1024 × 600）；Winstar WF70A8*、WF70D5*（1024 × 600）、WF70D4*（800 × 1280）、WF70C6*（1200 × 1920）、WF70C9*、WF70C3*（280 × 1424）；7″ 之后是 8″，没有 7.1–7.3″ 的件。第 3 页未存（批 2 时本机请求返回 429 与安全校验页，未绕过），按次序在 8.88″ 以上，未核对 | 没有（参数只见经销商目录，下表） | `cat-unisystem-1` 第 4/5 页；`cat-unisystem-2` 第 1/5–3/5 页 |
| Winstar 制造商站 | 本机请求返回 403，规格书未取得（翻盖屏提案 `koine@69257e89:docs/proposals/kyto-screen-clamshell.md:105` 同） | 未判定 | 项目组工件目录 `kyto/0.1-e00-t00/sources/blocked-7in-20261122/ACCESS.tsv` |
| Midas Displays | MDT0700JIHH-MIPI（7.0″，1024 × 600）：只取得经销商（Farnell）托管的规格书；网络检索没有找到制造商站上的本型号页面 | 没有（下表） | `midas-070` |
| CDTech（深圳市思迪科） | S070BWX86EP（规格书为翻盖屏任务自制造商站所下；制造商产品页 2026-11-23 下载；站内检索与网络检索没有找到经销商或商店的页面） | 是（7″，800 × 1280，无触摸，驱动 IC ILI9881C，MIPI，裸面板）；取（第 123 批） | `cdtech-s070` p.4；`cdtech-page`；项目组工件目录 `kyto/0.1-e00-t00/sources/cdtech-s070bwx86ep-20261123/ACCESS.tsv` |
| 翻盖屏提案已比较的 7″ 件 | Raspberry Pi Touch Display 2 – 7″；Newhaven NHD-7.0-1024600AF-LSXP 加 SN65DSI83；Riverdi RVT70HSD | 只有 E70GA 是（同上第一行） | `koine@69257e89:docs/proposals/kyto-screen-clamshell.md:42–44`、`:94` |

| 不取的件 | 对角线、分辨率 | 规则与理由 | 出处 |
| --- | --- | --- | --- |
| Riverdi RVT70HSD 系列 | 7″，1024 × 600 | 模组上自带桥接芯片 TI SN65DSI83（翻盖屏提案读作非原生），ADR-0061 决策 4 明示不列 | `riverdi-hsd` p.2；`koine@69257e89:docs/proposals/kyto-screen-clamshell.md:94`；`koine@69257e89:docs/decisions/0061-kyto-landscape-screen-range.md:43` |
| Riverdi RVT70HSM 系列 | 7″，1024 × 600 | R03：参数只见经销商目录，制造商资料未取得（桥接芯片与是否原生：未知） | `cat-unisystem-2` 第 2/5、3/5 页 |
| Winstar WF70A8*、WF70D5*（1024 × 600）、WF70D4*（800 × 1280）、WF70C6*（1200 × 1920） | 7″ | R03：参数只见经销商目录，制造商站返回 403，规格书未取得 | `cat-unisystem-2` 第 1/5、2/5 页 |
| Winstar WF70C9*、WF70C3* | 7″，280 × 1424（目录写 Aspect ratio 1:5） | 条屏，不列（负责人第 105 批）；另：参数只见经销商目录（R03） | `cat-unisystem-2` 第 1/5–3/5 页 |
| Midas MDT0700JIHH-MIPI | 7.0″，1024 × 600 | R03：规格书只取得经销商托管的一份，同翻盖屏提案对经销商托管资料的处置（`koine@69257e89:docs/proposals/kyto-screen-clamshell.md:104`） | `midas-070` |
| Focus E70RA-I-MW1530-C | 7.0″，1024 × 600，带触摸 | 外形 182.07 × 117.60 mm 的大盖板，与有效显示区 154.21 × 85.92 mm 之差为宽 27.86、高 31.68 mm（计算），不合“黑边一定要小”（第 104 批）；总厚 8.25 mm | `e70ra-c` p.1、p.2 |
| Focus E70RA-I-MW1530-CA | 7.0″，1024 × 600，带触摸 | 规则上能通过。外形 165.00 × 100.00 mm、有效显示区与控制器都与 E70RA-FW1700-N 相同（制造商没有写它们是同一面板的有无触摸两型），触摸控制器 GT9271，总厚 7.33 mm。5 个名额已用满（第 123 批）；此外带触摸的 1024 × 600 已有 E70GA（有渠道，P28），本型的渠道没有查到（负责人所存的页面中没有它），按第 108 批触摸只作变体。它的长处是比 E70GA 薄 0.645 mm（计算），选型 ADR 要 E70RA-FW1700-N 的触摸变体时可以回到这一型 | `e70ra-ca` p.1、p.2 |
| Focus E70RD-FS400-C | 7.0″，1200 × 1920，带触摸 | 外形 119.46 × 176.78 × 4.0 mm 的大盖板（概述另写 119.72 × 176.78 mm），与有效显示区 94.5 × 151.2 mm 之差为宽 24.96、高 25.58 mm（计算，取规格表的 119.46），不合第 104 批；控制器 R69429，与 E70RF 的 HX8279 不同，不作 E70RF 的触摸变体 | `e70rd-c` p.1、p.2 |
| Focus E70GA-I-MW1000-N | 7.0″（分辨率未写） | R03：只见经销商页面（DigiKey 页上的推荐一栏，写 7.0" MIPI DSI SUNLIGHT READABLE），制造商规格书未取得（有无触摸、与 E70GA-I-MW800-CB 是否同一面板：未知） | `cp2-dk-ra` 第 3/3 页 |
| Raspberry Pi Touch Display 2 – 7″ | 7.0″，720 × 1280 | 带控制板的模组，不是裸面板 | `koine@69257e89:docs/proposals/kyto-screen-clamshell.md:42`（带控制板的模组）、`:151`（分辨率） |
| Newhaven NHD-7.0-1024600AF-LSXP | 7.0″，1024 × 600 | LVDS 面板，要桥接芯片，不是原生 DSI | `koine@69257e89:docs/proposals/kyto-screen-clamshell.md:44` |
| 两份目录中 6.9″ 及以下与 7.3″ 以上的件 | — | 对角线；6.9″ 及以下的已在补充一所查的范围中 | `cat-unisystem-1`；`cat-unisystem-2`；`cat-buydisplay` |

通过筛选的原生 DSI 裸面板共 8 件（Focus 六型、EastRising 与 CDTech 各一件），取 5 个，即 ≤5 个的上限（ADR-0062）：Focus 的 E70RF、E70RA-FW1700-N、E70GA（初稿所取），EastRising ER-TFT6.95-1（第 121 批），CDTech S070BWX86EP（第 123 批，不是推荐项）；Focus 余下三型不取，理由见上表。取舍的理由写在下节各候选的“取它的理由”与上表。

### 补充二的候选

| 候选 | 制造商与型号 | 类别 | 取它的理由 | 主要代价 |
| --- | --- | --- | --- | --- |
| Focus E70RF | Focus Display Solutions, Inc.（Focus LCDs）：E70RF-I-MW450-N（规格书只列无触摸一型） | 原生 DSI（4 线）；裸面板（面板上另有 LED 驱动与电源 IC，没有控制板，P03）；透射式 TFT LCD | 五者中黑边最窄、最薄：四边余量 2.10 / 2.10 / 2.10 / 7.50 mm，总厚 1.96 mm（P05、P31）；无触摸，合第 108 批的基本型；背光驱动在面板上，载板只给 5 V 与一根使能（兼 PWM 输入）（P14）；控制器的视频时序在 `hx8279d`（印保密字样与水印，经 `cp2-focus-rf` 的链接取得）中公开（P11）；Focus 自营商店与 DigiKey 都有现货（P28） | 1200 × 1920，16:10，不是 16:9；原生竖屏，横用要转 90° 或 270°（P07）；面板厂的初始化代码未公开，控制器要求复位后 50 ms 内写入的 GOA 设定取值未知（P25）；像素数是 1024 × 600 的 3.75 倍（计算，P06），每线约 938 Mbit/s（计算，P11）；已知的单价中最高（1 件 189.74–220.79 美元），两个渠道各 3 块（P28） |
| Focus E70RA-N | Focus LCDs：E70RA-FW1700-N（无触摸） | 原生 DSI（4 线）；裸面板（COG 控制器与栅极驱动，没有控制板）；透射式 TFT LCD | 1024 × 600，原生横屏，横用不旋转（P07）；有效显示区长宽比约 1.79，接近 16:9（计算，P05）；无触摸（P15）；有面板厂公开的初始化代码（2 线与 4 线 MIPI 代码，`ra-init-4`、`ra-init-2`，含视频时序），控制器的输入时序表也公开；五者中只有它的初始化与时序都出自面板资料、不经桥接芯片（ER-TFT6.95-1 的出自经 SSD2828 桥接的演示板，P11、P25）；Focus 自营商店与 DigiKey 都有现货（P28） | 总厚 5.8 mm（含前框），是 ER-TFT6.95-1 的 2.3 倍（计算，P31）；背光 IF 540 mA、VF 9.6 V，约 5.18 W，合计约 5.65 W，五者中最高（P17，计算）；四边余量 3.52 / 7.27 / 4.68 / 9.40 mm（P05）；面板座没有 TE（P12）；4 线代码文件写入的 B2h 值按控制器手册是 2 线（两值并存，P25） |
| Focus E70GA | Focus LCDs：E70GA-I-MW800-CB（规格书只列带触摸一型；无触摸的型号未知，P01） | 原生 DSI（4 线）；裸面板（COG 控制器，没有控制板）；透射式 TFT LCD | 翻盖屏提案的原生 2；ADR-0061 写明它可以列入横握的比较，两族有可能共用一块屏（`koine@69257e89:docs/decisions/0061-kyto-landscape-screen-range.md:73`）；1024 × 600，原生横屏，横用不旋转；DigiKey Marketplace 现货 19 块（P28）；控制器数据手册给出输入时序表与寄存器（印保密字样，P11、P25） | 规格书只列带触摸的一型（无触摸的型号未知，P01），总厚 7.975 mm，五者中最厚，不合第 108 批的无触摸基本型（P15、P31）；四边余量 3.77 / 6.92 / 5.26 / 8.82 mm（P05）；约 3.45 W（P17，计算）；面板厂的初始化代码未知（P25） |
| EastRising ER-TFT6.95-1 | Eastrising Technology Co., Limited（EastRising；BuyDisplay 是它的自营商店）：ER-TFT6.95-1（无触摸；带触摸的 ER-TPC6.95-1 尚在开发） | 原生 DSI（4 线）；裸面板（COG 控制器 JD9365，没有控制板）；IPS TFT LCD，有 LED 背光（透射式，读法） | 无触摸，总厚 2.50 mm，五者中第二薄（P31）；四边余量 2.81 / 2.81 / 2.73 / 7.35 mm（左、下为计算，P05），黑边之和只比 E70RF 宽（计算）；600 × 1024，横用 1024 × 600，有效显示区长宽比约 1.71（计算，P05）；背光约 0.90 W（计算，P17）；已知的单价中最低（1 件 19.99 美元，有价格阶梯，P28）；制造商演示代码给出完整的初始化序列与演示板的一组视频时序（P11、P25） | 规格书是 Rev 1.0 Preliminary（P02）；原生竖屏，横用要转 90° 或 270°（P07）；控制器资料只是寄存器说明的用户指南（封面印保密字样），没有时序表；初始化序列与时序只见于制造商演示代码，是经 SSD2828 桥接的演示板上的一组设定，面板一级的时序范围、DSI 包类型与 RESET 时序都未知（P11、P25）；VDD、VDDIO 的电流未写，标称功耗未知（P17）；6.95″ 不在翻盖的 7–8.8″ 之内，不能与翻盖共用（ADR-0061 决策 2） |
| CDTech S070BWX86EP | 深圳市思迪科科技有限公司（SHENZHEN CDTECH ELECTRONICS）：S070BWX86EP（规格书只列无触摸一型） | 原生 DSI（4 线）；裸面板（驱动 IC ILI9881C，没有控制板）；a-Si TFT LCD，有 LED 背光（透射式，读法） | 负责人第 123 批列作第 5 个候选（不是推荐项）；无触摸，合第 108 批的基本型（P15）；驱动 IC 为 ILI9881C，与补充一的 Focus E60RA、Reshine 相同（P13）；规格书有 DSI 视频模式的时序表（最小值）与上电、复位时序（P11、P16、P25）；有效显示区 94.20 × 150.72 mm，与 E70RF 几乎同大（P05） | 横用的黑边之和（长边 13.78、短边 13.08 mm）两边合计五者中最大，短边一侧五者中最宽，总厚 4.05 mm，都大于本节的两个无触摸薄面板 E70RF 与 ER-TFT6.95-1（P05、P31）；16:10，原生竖屏，横用要转 90° 或 270°（P07）；面板的初始化代码未公开（P25）；没有查到经销商或商店，单价与库存未取得（P28）；规格书多处 TBD，时序表的 HACT 写 720，与 800 不合（两值并存，P11）；VDD 两值（3.3 V 与 2.8 V，P16）；工作温度上限 +60 °C，五者中最低（P18） |

显示技术（R08）：五个候选都属 S01 五类（`koine@69257e89:docs/research/kyto-target/s-display.md:75`）中的透射式 TFT LCD（各候选的 P03）。半透反射式、MIP、电泳式与 OLED 在补充二中没有候选，理由同原提案的[显示技术](#显示技术)一节；补充一的 OLED 候选与本节无关。

前提：E70RF、E70RA-FW1700-N、E70GA 的标称对角线是 7.0″（E70RF 的图纸另标 7.02″，P04），CDTech S070BWX86EP 是 7″（图纸 7.0″），ER-TFT6.95-1 是 6.95″，都大于 6.9″、不大于 7.3″，在 ADR-0061 决策 1 的 5–7.3″ 与决策 4 的范围之内；7.0″ 也在翻盖的 7–8.8″ 之内，按 ADR-0061 决策 2 两族都可以列（翻盖屏提案比较过 CDTech S070BWX86EP 而没有列它，`koine@69257e89:docs/proposals/kyto-screen-clamshell.md:98`），6.95″ 只在横握一族。本节都按横握比较。五者都横向使用；都是原生 DSI（ADR-0039 决策 9）；E70GA 的触摸不需要 1.0 前的触摸驱动，五者的显示都不依赖触摸（P15、P25）；SoC 一侧都是 RP1 的 MIPI DSI，在 ADR-0049 决策 5 的显示接口一句之内（P19）。原提案[前提](#前提)一节的决策 1 一条随本节加写 ADR-0061。

### 补充二的一览

下表只摘录，各格的出处与计算见下文同编号的格。

| 项 | Focus E70RF-I-MW450-N | Focus E70RA-FW1700-N | Focus E70GA-I-MW800-CB | EastRising ER-TFT6.95-1 | CDTech S070BWX86EP |
| --- | --- | --- | --- | --- | --- |
| 对角线（P04） | 7.0″；图纸标签另写 7.02″ | 7.0″ | 7.0″ | 6.95″ | 7″（图纸 7.0″） |
| 分辨率与原生方向（P06、P07） | 1200 × 1920（16:10），原生竖屏，横用转 90° 或 270° | 1024 × 600，原生横屏，不旋转 | 1024 × 600，原生横屏，不旋转 | 600 × 1024，原生竖屏，横用转 90° 或 270° | 800 × 1280（16:10），原生竖屏，横用转 90° 或 270° |
| 有效显示区（P05） | 94.50 × 151.20 mm（横用 151.20 × 94.50） | 154.21 × 85.92 mm | 154.21 × 85.92 mm | 89.28 × 152.37 mm（横用 152.37 × 89.28） | 94.20 × 150.72 mm（横用 150.72 × 94.20） |
| 面板外形（P31） | 背光框 98.70 × 160.80 mm | 背光框 165 × 100 mm（含前框） | 164.90 × 100.00 mm | 94.90 × 162.45 mm（含弯到背面的 FPC） | 107.98 × 163.80 mm（LCM OD，FPC 已弯到背面） |
| 四边余量：左 / 右 / 上 / 下（FPC 一侧）（P05、P31） | 2.10 / 2.10 / 2.10 / 7.50 mm（左、下为计算） | 3.52 / 7.27 / 4.68 / 9.40 mm（左、下为计算） | 3.77 / 6.92 / 5.26 / 8.82 mm（左、下为计算） | 2.81 / 2.81 / 2.73 / 7.35 mm（左、下为计算） | 9.85 / 3.93 / 3.90 / 9.18 mm（左、下为计算） |
| 有效显示区占外形面积（计算） | 90.0 % | 80.3 % | 80.4 % | 88.2 % | 80.3 % |
| 面板总厚（P31） | 1.96 ± 0.20 mm（侧视图下部另标 1.50 Max） | 5.8 ± 0.2 mm（含前框） | 7.975 mm（含盖板与触摸层） | 2.50 ± 0.1 mm（背面 FPC 上的元件不在内） | 4.05 ± 0.15 mm（背面 FPC 一端另注 1.85 Max） |
| 触摸（P15） | 无 | 无 | 有，GT911，I²C | 无（触摸型尚在开发） | 无 |
| 接口与线数（P09） | MIPI DSI 4 线 | MIPI DSI 4 线 | MIPI DSI 4 线 | MIPI DSI 4 线 | MIPI DSI 4 线 |
| 驱动 IC（P13） | HX8279 × 2 | EK73217A（栅极）+ EK79007AD2 | EK79007AD3-EK73217BCGA | JD9365 | ILI9881C（图注另写 TBD） |
| 背光（P14） | 面板上的 LED 驱动，VLED 5.0 V、250 mA；LED_EN 兼 PWM 输入 | 27 颗白光 LED（每串 3 颗，9 串并联），540 mA，9.6 V；只有 LEDA、LEDK | 33 颗白光 LED，330 mA，9.0 V；只有 LEDA、LEDK | 18 颗 LED（每串 3 颗，6 串并联），100 mA（典型），9.0 V；只有 LEDA、LEDK | 45 颗白光 LED（每串 3 颗，15 串并联），300 mA，9.6 V；只有 LED+、LED-（LED-PWM 一脚不接） |
| 时序与初始化的出处（P11、P25） | 控制器时序表（印保密字样）；初始化代码未知 | 面板厂的 2 线与 4 线代码；控制器时序表（印保密字样） | 控制器时序表与寄存器（印保密字样）；初始化代码未知 | 制造商演示代码：完整的初始化序列与演示板的一组视频时序（经 SSD2828）；控制器只有寄存器说明（印保密字样） | 规格书的视频模式时序表（最小值，HACT 两值）；初始化代码未知 |
| 标称功耗（P17，计算） | 约 1.83 W | 约 5.65 W | 约 3.45 W | 未知（背光约 0.90 W，逻辑电流未写） | 约 3.14 W |
| 工作温度（P18） | −20 至 +80 °C | −20 至 +70 °C | −20 至 +70 °C（触摸层 −20 至 +85 °C） | −20 至 +70 °C | −20 至 +60 °C |
| CP-2（P28，1 件单价） | Focus 189.74 美元（3 件现货）；DigiKey 220.79 美元（3） | Focus 79.35 美元（11）；DigiKey 92.34 美元（11） | DigiKey 104.40 美元（19） | BuyDisplay 19.99 美元（In stock，数量未写） | 未取得（制造商产品页没有价格，没有查到经销商） |

### 补充二 D1：Focus LCDs E70RF-I-MW450-N

规格书 §6 的 MIPI 特性与复位时序都只指向 HX8279 的数据手册（p.11），所给的链接跳转到 HX8282 的手册（`hx8282`，另一型 IC，见 P02、P13）；产品页（`cp2-focus-rf`）所链的是 HX8279-D 的数据手册 `hx8279d`（印保密字样与水印，经 `cp2-focus-rf` 的链接取得），下表凡引它的格是驱动 IC 一级的值（读法），引用照负责人第 123 批。

| 编号 | 参数 | 标称（制造商） | 出处 | 参考（源码）或计算（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | Focus Display Solutions, Inc.（Focus LCDs，图纸版权栏）；E70RF-I-MW450-N（No Touch Panel）。规格书只列无触摸一型；带触摸的型号：未知。所查的 6 份 7″ 规格书中，同一有效显示区与分辨率的 E70RD-FS400-C 控制器不同，不读作它的触摸型（[所查的范围](#补充二所查的范围与不取的件)）。面板厂：未写，未知 | `e70rf` p.1、p.3 区 D3–D4（版权栏）、区 D4–D5（Model Name） | — |
| P02 | 资料 | 规格书 12 页；版本只有图纸修订栏 Rev. 1.0 First 2023.09.22；PDF 元数据修改 2024-03-01；产品页所链的一份（另一路径）与它逐字节相同。控制器数据手册：规格书 §6 所链的 `HX8279-D_DS_v03.pdf` 于 2026-11-22 经 301 跳转到 `HX8282.pdf`（`hx8282`：HX8282-A01，1536CH TFT LCD Source Driver with LVDS TCON，Version 03，February 2012），不是 HX8279 的手册；产品页列作 HX8279-D Specification Sheet 的链接为 `HX8279-D.pdf`，即 `hx8279d`（印保密字样与水印，经 `cp2-focus-rf` 的链接取得）：HX8279-D 1803 CH TFT LCD Source Driver with MIPI TCON，DOC No. HX8279-D-DS，Version 03，August 2016，2026-11-23 取得。规格书写 HX8279，所链的是 HX8279-D 的手册，两者是否同一型号的同一版本，制造商没写（读法：取产品页所链的一份）。初始化代码：产品页没有代码文件的链接，未知。链接、查询日期与 SHA-256 见[补充二的出处](#补充二的出处) | `e70rf` p.3 区 A4–A6（修订栏）、p.11 §6.1–§6.5；`hx8282` 封面；`cp2-focus-rf` 第 3/4 页（Documentation）；`hx8279d`（印保密字样与水印，经 `cp2-focus-rf` 的链接取得） 封面、p.2 | — |
| P03 | 类别 | 原生 DSI（4-Lane MIPI）；裸面板：方框图为 LCM FPC 进 LCD 控制器、再到栅极与源极驱动与 TFT 面板，另由 VDD 与 LED_EN 进“LED”一块、再到背光，没有控制板；引脚表另有 Power IC 的供电 VDDp 与使能 DCDC_EN（读法：面板上有背光的 LED 驱动与一颗电源 IC，型号未写）。a-Si TFT，IPS，Transmissive / Normally Black；属 S01 的透射式 TFT LCD | `e70rf` p.1 Overview、p.2 Description、p.3 注 2、p.4 Block Diagram、p.5 §3.1 第 26、27、30 脚 | — |
| P04 | 对角线 | 同一文档两值：7.0″（概述、规格表与图注 1）；7.02″（正视图标签“7.02″ TFT”） | `e70rf` p.1、p.2 TFT Display Area、p.3 注 1、区 B2（正视图标签） | 计算：由有效显示区 √(94.50² + 151.20²) ≈ 178.30 mm，即 7.02″ |
| P05 | 有效显示区；四边余量 | 94.50 (H) × 151.20 (V) mm（规格表与图纸 LCD A.A 同值）；另标 LCD V.A 95.30 ± 0.20 × 152.00 ± 0.20 mm、TOP POL 96.50 ± 0.10 × 155.18 ± 0.10 mm。四边余量见[补充二的四边余量与面板总厚](#补充二的四边余量与面板总厚p05p31) | `e70rf` p.2、p.3 区 A2–C3（正视图） | 计算：有效显示区占背光框外形面积 94.50 × 151.20 / (98.70 × 160.80) ≈ 90.0 % |
| P06 | 分辨率 | 1200 (RGB) × 1920；RGB vertical stripe；像素间距 0.07875 × 0.07875 mm | `e70rf` p.1、p.2 | 计算：25.4 / 0.07875 ≈ 322.5 ppi；每帧 1200 × 1920 = 2304000 像素，是 1024 × 600 的 3.75 倍、720 × 1440 的 2.22 倍 |
| P07 | 原生方向；横用所需的旋转；控制器能否交换行列 | 原生竖屏：正视图标签 1200*RGB*1920，1200 沿 94.50 mm 的短边，FPC 在下沿。横用转 90° 或 270°，取哪一个看整机的安装方向，不在本任务（R05）。面板座没有扫描方向脚（P32）。控制器的 Set_address_mode（36h）只有 BGR、MX（列地址顺序）与 MY（页地址顺序）三位，没有交换行列的位（读法：90° 或 270° 由主机一侧做，180° 可由 MX 与 MY 完成） | `e70rf` p.3 区 A2–C3、p.5 §3.1；`hx8279d`（印保密字样与水印，经 `cp2-focus-rf` 的链接取得） §7.4.10 p.60 | 横用时为 1920 × 1200，有效显示区为 151.20 × 94.50 mm |
| P08 | 像素格式 | 16.7M 色；RGB vertical stripe。控制器：8 位、256 灰阶；接受的像素包为 RGB565（0Eh）、RGB666 紧凑（1Eh）与松散（2Eh）、RGB888（3Eh） | `e70rf` p.2 Description、Display Colors；`hx8279d`（印保密字样与水印，经 `cp2-focus-rf` 的链接取得） §2 p.10、§7.3 表 7.2 p.43 | 参考（源码）：RP1 的 DSI 驱动接受 RGB888、RGB666、RGB666_PACKED、RGB565（`linux-rp1-dsi:352–356`） |
| P09 | 接口与 DSI 通道数 | MIPI DSI 4 线（第 9–22 脚：数据 3、0、时钟、1、2 各一对）。控制器支持 2 与 4 线，有 Multi-Drop（两片共用一组 2 或 4 线）与左右分送（2+2 或 4+4 线）两种接法；读法：面板座只引出一组 4 线，为 Multi-Drop 的 4 线 | `e70rf` p.1、p.2 Features、p.5 §3.1；`hx8279d`（印保密字样与水印，经 `cp2-focus-rf` 的链接取得） §2 p.10、§7 p.39 | — |
| P10 | 刷新方式与更新范围 | 规格书未写。控制器只给视频输入的时序（§7.5），所列的 DCS 命令中没有写帧存储器的命令（§7.4）。读法：视频模式，整帧 | `e70rf` p.11 §6；`hx8279d`（印保密字样与水印，经 `cp2-focus-rf` 的链接取得） §7.4 p.50、§7.5 p.67–68 | 参考（源码）：RP1 的 DSI 只以视频模式送像素（`linux-rp1-dsi:158–159`、`:178–179`） |
| P11 | 刷新率与像素时钟；与 RP1 DSI 的 200 MHz 上限对照 | 规格书没有时序表，§6.1–§6.4 的高速传输与时钟特性只指向 HX8279 数据手册的 p.113–115。控制器 Multi-Drop、1200RGB × 1920 的输入时序表：PCLK 156 MHz（典型；最小、最大值表中未写，未知）；THT 1340（最大 2047）DCLK，THS 24、THB 80、THF 60；TVT 1944（最大 2047）THT，TVS 2、TVB 10、TVF 14；60 Hz。每线最高 1 Gbps | `e70rf` p.11 §6.1–§6.4；`hx8279d`（印保密字样与水印，经 `cp2-focus-rf` 的链接取得） §7.1 p.39、§7.5.1 表 7.3 p.68 | 计算：1340 × 1944 × 60 ≈ 156.3 MHz；按表注 (1) 总带宽 60 × 1340 × 1944 × 24 ≈ 3.75 Gbit/s，4 线每线约 938 Mbit/s（只算有效像素约 829 Mbit/s），低于控制器的 1 Gbps。参考（源码）：156.3 MHz 低于 `RP1DSI_DPI_MAX_KHZ` 200000（`linux-rp1-dsi-host:451`），每线速率在 80–1500 Mbit/s 之内（`:306`） |
| P12 | TE 是否接到面板座 | 接到：第 25 脚 TE（Tearing effect output pin，不用时悬空）。控制器的 Set_tear_on（35h）有两种模式，上电与复位后默认关。读法：视频模式（P10）不依赖 TE | `e70rf` p.5 §3.1 第 25 脚；`hx8279d`（印保密字样与水印，经 `cp2-focus-rf` 的链接取得） §7.4.14 p.64 | — |
| P13 | 驱动 IC 与其数据手册版本 | HX8279 × 2（COG；概述写 TFT IC: HX8279*2，规格表 TFT Controller IC 与图注 3 同）。数据手册：`hx8279d`（印保密字样与水印，经 `cp2-focus-rf` 的链接取得） Version 03（August 2016），写明两片级联用于 1200RGB × 1920；规格书 §6 的链接所得为 HX8282-A01 的手册（P02） | `e70rf` p.1、p.2、p.3 注 3、p.11 §6；`hx8279d`（印保密字样与水印，经 `cp2-focus-rf` 的链接取得） 封面、§2 p.10；`hx8282` 封面 | 参考（源码）：`linux-panel-ea17ae0` 的 `drivers/gpu/drm/panel/` 目录清单中有名为 `panel-himax-hx8279.c` 与 `panel-boe-himax8279d.c` 的文件（只按文件名核对，未读内容，不说明是否支持本面板） |
| P14 | 背光与控制方式 | 侧光式（edge lighting）白光 LED；LED 的颗数与串并联：未写，未知。背光由面板上的 LED 驱动点亮（方框图 VDD、LED_EN 进“LED”一块）：VLED（VDD，第 1–4 脚）4.5 / 5.0 / 7.5 V，IDD 250（典型）、500（最大）mA；LED_EN（第 6 脚）高有效，引脚表另写 PWM 输入（原文 PMW input pin），VIH ≥ 1.4 V、VIL ≤ 0.4 V，PWM 频率 100 Hz–100 kHz。控制协议：不适用（没有微控制器）。经 RP1 GPIO 开关背光在 ADR-0049 决策 5 之内，用 RP1 的 PWM 模块调光按字面在句外（[D2](#补充二-d2驱动路径)，负责人第 116 批） | `e70rf` p.3 注 8、p.4、p.5 §3.1 第 1–6 脚、p.10 §5.3 | — |
| P15 | 触摸层 | 无（No Touch Panel） | `e70rf` p.1 | — |
| P16 | 供电（各电源轨） | VDDp（Power IC supply，第 26、27 脚）3.0 / 3.3 / 4.8 V；IOVCC（第 31 脚）1.7 / 1.8 / 2.0 V；VLED（VDD，第 1–4 脚）4.5 / 5.0 / 7.5 V；DCDC_EN（第 30 脚）高有效，逻辑高 ≥ 1.4 V、低 ≤ 0.4 V。绝对最大值：VDD 3.0–8.4 V，VDDp 3.0–4.8 V，IOVCC −0.3–2.1 V。电平输入 VIH ≥ 0.8 × IOVCC、VIL ≤ 0.2 × IOVCC（读法：XRES 等为 1.8 V 电平，接 RP1 GPIO 时要电平转换，或所用 GPIO 组取 1.8 V）。Features 一栏写 Input Voltage: 3.3V，图注 4 写 SUPPLY VOLTAGE: 3.3V（两值并存：IOVCC 另要 1.8 V，背光另要 5 V）。上电与下电时序：规格书 §8.1 第 14 条要求照 Power On / Off Sequence，但规格书没有给出；控制器一级的时序见 P25，面板一级（含电源 IC 与 DCDC_EN）的：未知 | `e70rf` p.2 Features、p.3 注 4、p.5 §3.1、p.9 §5.1、§5.2、p.10 §5.3、p.12 §8.1 第 14 条 | — |
| P17 | 标称功耗 | 未知（规格书只给各轨电流）。IDD_3.3V 165（典型）、300（最大）mA；IDD_1.8V 17、30 mA；VLED 250、500 mA | `e70rf` p.9 §5.2、p.10 §5.3 | 计算（典型）：VLED 5.0 × 0.25 = 1.25 W，VDDp 3.3 × 0.165 ≈ 0.54 W，IOVCC 1.8 × 0.017 ≈ 0.03 W，合计约 1.83 W；VLED 按最大 7.5 V × 0.5 A 为 3.75 W |
| P18 | 工作温度与存储温度 | 工作 −20 至 +80 °C；存储 −30 至 +80 °C（规格表、图注 5、6 与绝对最大值表同值） | `e70rf` p.2、p.3 注 5、6、p.9 §5.1 | — |

### 补充二 D1：Focus LCDs E70RA-FW1700-N

规格书没有指向控制器数据手册；产品页（`cp2-focus-ra`）链有 EK79007AD2 与 EK73217A 的数据手册和 2 线、4 线两份 MIPI 代码，下表凡引数据手册的格是驱动 IC 一级的值、引代码的格是面板厂代码中的值（读法，同补充一对 Focus -N 代码文件的写法）。两份代码只有时钟两行不同（P11），下文凡写“代码”的，两份同值。

| 编号 | 参数 | 标称（制造商） | 出处 | 参考（源码）或计算（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | Focus LCDs（页眉 FocusLCD.com，页脚 www.FocusLCDs.com）；E70RA-FW1700-N（No Touch Panel）。同族带触摸的 E70RA-I-MW1530-C、-CA 见[所查的范围](#补充二所查的范围与不取的件)，制造商没有写它们是同一面板。面板厂：未写，未知 | `e70ra-n` p.1、p.3 区 F7–G7（PARTS NO.） | — |
| P02 | 资料 | 规格书 15 页；版本只有图纸修订栏 V0 First Issue 2019.11.01（V1、V2 两行空白）；PDF 元数据修改 2021-08-04；产品页所链的一份（另一路径）与它逐字节相同。产品页另链 DWG 图纸（未取）、EK79007AD2 与 EK73217A 的规格书、2 Lane 与 4 Lane MIPI Code（纯文本，没有版本字段）。控制器数据手册 EK79007AD2 Rev. 1.7（2019/04/08，修订记录 §17 p.73）；栅极驱动 EK73217A 的数据手册 Rev. 1.0（2012/11/07） | `e70ra-n` p.3 区 F1–G1；`cp2-focus-ra` 第 3/4 页（Documentation）；`ek79007ad2`（印保密字样，经 `cp2-focus-ra` 的链接取得） p.73；`ek73217a` 封面、p.1；`ra-init-4`；`ra-init-2` | — |
| P03 | 类别 | 原生 DSI（4-Lane MIPI）；裸面板：面板座直接是 MIPI、两路电源、背光两端与 RESET、STBYB、U/D、L/R，没有控制板。a-Si TFT，Transmissive / Normally Black；规格表没有写 IPS，图注 2 写 NORMALLY BLACK/IPS（两值并存）。属 S01 的透射式 TFT LCD | `e70ra-n` p.1、p.2 Description 与 Display mode、p.3 注 2、p.5 §3.1 | — |
| P04 | 对角线 | 7.0″（概述 7.0-inch、规格表 (7.0 inch)、图纸标签 7.0″ WSQ、图注 1 写 7″） | `e70ra-n` p.1、p.2、p.3 区 B2–C3、注 1 | 计算：由有效显示区 √(154.21² + 85.92²) ≈ 176.53 mm，即 6.95″ |
| P05 | 有效显示区；四边余量 | 154.21 (H) × 85.92 (V) mm（规格表与图纸 LCD A.A 同值）；另标 LCD V.A 155.41 × 87.12 mm、UP Pol 156 × 88.5 mm。四边余量见[补充二的四边余量与面板总厚](#补充二的四边余量与面板总厚p05p31) | `e70ra-n` p.2、p.3 区 A1–D5（正视图） | 计算：有效显示区占外形面积 154.21 × 85.92 / (165 × 100) ≈ 80.3 %；长宽比 154.21 / 85.92 ≈ 1.79 |
| P06 | 分辨率 | 1024 (RGB) × 600；RGB vertical stripe；像素间距 0.1506 (H) × 0.1432 (V) mm，按标称像素不是正方形 | `e70ra-n` p.1、p.2 | 计算：√(1024² + 600²) / 7.0 ≈ 169.5 ppi（按标称对角线）；按像素间距水平约 168.7、垂直约 177.4 ppi |
| P07 | 原生方向；横用所需的旋转；控制器能否交换行列 | 原生横屏：1024 沿 154.21 mm 的长边，FPC 在下沿（长边）；横用旋转 0°。180°（倒装）可由面板座的 U/D（第 10 脚，垂直扫描方向）与 L/R（第 11 脚，水平扫描方向）完成。控制器 R36h 只有 UPDN 与 SHLR 两位（默认 01h）；面板脚与控制器寄存器都没有行列交换（读法：90° 或 270° 由主机一侧做） | `e70ra-n` p.3 区 A1–D5、p.5 §3.1 第 10、11 脚与 NOTE 1；`ek79007ad2`（印保密字样，经 `cp2-focus-ra` 的链接取得） §9.1 p.20、R36h p.23 | 整机若竖用为 600 × 1024 |
| P08 | 像素格式 | 16.7M 色；RGB vertical stripe。控制器：8 位、256 灰阶，6 位 DAC 加 2 位 FRC 或 HFRC 的抖动。DSI 一侧接受的数据类型：未知 | `e70ra-n` p.1、p.2；`ek79007ad2`（印保密字样，经 `cp2-focus-ra` 的链接取得） §2 p.3 | 参考（源码）：RP1 的 DSI 驱动接受 RGB888、RGB666、RGB666_PACKED、RGB565（`linux-rp1-dsi:352–356`） |
| P09 | 接口与 DSI 通道数 | MIPI DSI 4 线（第 15–28 脚：D0、D1、CLK、D2、D3 五对）。控制器支持 4、3、2 线，经 RB2h 的 En_3lane、En_2lane 两位选择（两位都为 1 时为 4 线）；修订记录 1.3 一行（2015/09/01）写 MIPI speed 4lane: 500Mbps、2lane: 650Mbps。面板厂代码两份都写 JDEVB_DSILANE(4)，分作 2 Lane 与 4 Lane 两个文件（两值并存，见 P25） | `e70ra-n` p.1、p.2、p.5 §3.1；`ek79007ad2`（印保密字样，经 `cp2-focus-ra` 的链接取得） §2 p.3、RB2h p.26、§17 p.73；`ra-init-4` 第 20 行；`ra-init-2` 第 20 行 | — |
| P10 | 刷新方式与更新范围 | 规格书未写。控制器：§8 写视频信息只以高速模式传送，§8.2 只列视频模式的三种包序（带同步脉冲的非突发、带同步事件的非突发、突发）。读法：视频模式，整帧 | `ek79007ad2`（印保密字样，经 `cp2-focus-ra` 的链接取得） §8 p.12、§8.2 p.15–19 | 参考（源码）：RP1 的 DSI 只以视频模式送像素（`linux-rp1-dsi:158–159`、`:178–179`） |
| P11 | 刷新率与像素时钟；与 RP1 DSI 的 200 MHz 上限对照 | 规格书没有视频时序表，只有 MIPI 的 LP 与 HS 特性：HS 的 UI 2–12.5 ns。面板厂代码：1024 × 600，HS 4、HBP 200、HFP 80，VS 4、VBP 30、VFP 10，RGB_CLOCK 51 MHz，Frame Rate 60HZ；4 线一份 MIPI_CLOCK 340 Mbps（PLL_CLOCK 170，注 for MTK；行尾另注 //440），2 线一份 680 Mbps（PLL_CLOCK 340）。控制器 1024 × 600、4 线的输入时序表（以 60 Hz 为条件）：DE 模式 fclk 40.8 / 51.2 / 67.2 MHz，th 1114 / 1344 / 1400 DCLK，thb + thfp 90 / 320 / 376 DCLK，Tv 610 / 635 / 800 H，Tvb + Tvfp 10 / 35 / 200 H；HV 模式 fclk 44.9 / 51.2 / 63 MHz | `e70ra-n` p.12 §6.3；`ra-init-4` 第 12–24 行；`ra-init-2` 第 12–24 行；`ek79007ad2`（印保密字样，经 `cp2-focus-ra` 的链接取得） §10.4 p.33 | 计算（代码一组）：每行 4 + 200 + 1024 + 80 = 1308、每帧 4 + 30 + 600 + 10 = 644，51 × 10⁶ / (1308 × 644) ≈ 60.5 Hz；行与帧的总数、消隐（284 DCLK、44 H）与 51 MHz 都在 DE 模式一组的范围之内；每线不含开销 51 × 24 / 4 = 306 Mbit/s，代码取 340；2 线 612 Mbit/s，代码取 680，高于 UI 下限 2 ns 所对的 500 Mbit/s（680 Mbit/s 的 UI 约 1.47 ns），也高于修订记录的 2lane: 650Mbps（P09）。参考（源码）：51 MHz 低于 `RP1DSI_DPI_MAX_KHZ` 200000（`linux-rp1-dsi-host:451`），4 线的 340 Mbit/s 在 80–1500 Mbit/s 之内（`:306`） |
| P12 | TE 是否接到面板座 | 不适用（视频模式，P10 的读法）；面板座的 30 脚中没有 TE | `e70ra-n` p.5 §3.1 | — |
| P13 | 驱动 IC 与其数据手册版本 | EK73217A + EK79007AD2（COG；规格表与图注 4；概述只写 Controller: EK73217A）。EK79007AD2：1536 输出源极驱动加时序控制器，MIPI 输入，数据手册 Rev. 1.7（2019/04/08）。EK73217A：1200/1152/1080/960 输出的 TFT LCD 栅极驱动，数据手册 Rev. 1.0（2012/11/07） | `e70ra-n` p.1、p.2、p.3 注 4；`ek79007ad2`（印保密字样，经 `cp2-focus-ra` 的链接取得） 封面、§2 p.3、p.73；`ek73217a` 封面、§1–§2 p.2 | 参考（源码）：`linux-panel-ea17ae0` 的目录清单中没有以 ek79007 或 fitipower 命名的文件（只按文件名核对） |
| P14 | 背光与控制方式 | 侧光式，27 颗白光 LED；IF 180（最小）、540（典型）mA；VF 9.6 V（典型）；图注 8 写 27 LED，540mA，9.6±0.3V；规格书建议恒流驱动。LED 的串并联：9 串并联、每串 3 颗（读图，p.3 区 D6–E6 的 B/L Circuit，与图注 8 的 27 颗、540 mA、9.6 V 相合）。控制方式：面板只引出 LEDK（第 1、2 脚）与 LEDA（第 4、5 脚），没有使能或 PWM 输入，也没有微控制器，恒流驱动与调光都在载板上；PWM 调光的方式与频率：未知。控制协议：不适用 | `e70ra-n` p.3 注 8、区 D6–E6（B/L Circuit）、p.5 §3.1、p.10 §5.3 | 计算：背光 9.6 × 0.54 ≈ 5.18 W；按最小 IF 为 1.73 W |
| P15 | 触摸层 | 无（No Touch Panel；图注 5 写 Touch Mode: NA） | `e70ra-n` p.1、p.3 注 5 | — |
| P16 | 供电（各电源轨） | VDD(1.8V)（第 7 脚，Digital logic power）1.71 / 1.8 / 1.89 V；VDD(3.3V)（第 9 脚，DC/DC converter power supply）2.7 / 3.3 / 5.8 V；背光 VF 9.6 V（IF 540 mA，恒流）。绝对最大值：VDD −0.3 至 2.0 V，IOVCC −0.3 至 6.0 V。电平输入 VIH ≥ 0.7 × VDD(1.8)、VIL ≤ 0.3 × VDD(1.8)（读法：RESET、STBYB、U/D、L/R 为 1.8 V 电平）。图注 6 写 VDD:3.3V（两值并存：第 7 脚另要 1.8 V）；面板厂代码首行注 VCI=3.3V、IOVCC=1.8V | `e70ra-n` p.3 注 6、p.5 §3.1、p.9 §5.1、§5.2、p.10 §5.3；`ra-init-4` 第 10 行 | — |
| P17 | 标称功耗 | 未知（规格书只给各轨电流）。IDD(1.8V) 0.05 mA、IDD(3.3V) 140 mA（典型，Normal Mode）；背光 IF 540 mA | `e70ra-n` p.9 §5.2、p.10 §5.3 | 计算（典型）：3.3 × 0.14 = 0.462 W，背光 5.184 W，1.8 V 一轨约 0.09 mW，合计约 5.65 W |
| P18 | 工作温度与存储温度 | 工作 −20 至 +70 °C；存储 −30 至 +80 °C（规格表、绝对最大值表与图注 7 同值） | `e70ra-n` p.2、p.3 注 7、p.9 §5.1 | — |

### 补充二 D1：Focus LCDs E70GA-I-MW800-CB

本件是翻盖屏提案的原生 2。规格书与翻盖屏任务 2026-11-18 所下的副本逐字节相同，下表的值与读法同该提案（`koine@69257e89:docs/proposals/kyto-screen-clamshell.md:169–186`），本节按横握改写用途，页码照该提案，出处 id 照[补充二的出处](#补充二的出处)。

| 编号 | 参数 | 标称（制造商） | 出处 | 参考（源码）或计算（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | Focus LCDs（图纸版权栏写 FOCUS DISPLAY SOLUTIONS, INC.）；E70GA-I-MW800-CB，带电容触摸，规格书只列这一型号；无触摸的型号：未知。面板厂：未知 | `e70ga` p.1、p.3 | — |
| P02 | 资料 | 规格书 15 页（p.5 的页脚没有印页码，按 PDF 第 5 页记）；版本只有图纸修订栏 Rev. 1.0 / First / 2025.03.24。控制器数据手册：规格书 p.12 印出的链接为 EK79007AD3.pdf，同页链接注释所指为 EK79007AD2.pdf（两值并存，见[补充二的两值并存](#补充二的两值并存与资料中的不一致)）；`ek79007ad3`（印保密字样，经 `e70ga` p.12 的链接取得） Rev. 1.0（2020/07/22） | `e70ga` p.3、p.12 §6.1–§6.5；`ek79007ad3`（印保密字样，经 `e70ga` p.12 的链接取得） 封面、§17 p.73 | — |
| P03 | 类别 | 原生 DSI；带 COG 控制器的裸面板：方框图为 MIPI 进 COG 控制器，再到栅极、源极与 TFT 面板；显示 FPC 直接引出 DSI、两路电源、背光两端与 RESET、STBYB、U/D、L/R，没有控制板；触摸另走一条 8 针 FPC。a-Si TFT，IPS，Transmissive，Normally Black；属 S01 的透射式 TFT LCD | `e70ga` p.1、p.2、p.3 注 2、p.4、p.5 §3.1、p.6 §3.2 | — |
| P04 | 对角线 | 7.0″（概述、规格表与图注三处同值） | `e70ga` p.1、p.2、p.3 注 1 | 计算：由有效显示区约 6.95″ |
| P05 | 有效显示区；四边余量 | 154.21 (H) × 85.92 (V) mm；触摸可视区 155.08 × 86.92 mm。四边余量见[补充二的四边余量与面板总厚](#补充二的四边余量与面板总厚p05p31) | `e70ga` p.2、p.3 正视图 | 计算：有效显示区占外形面积 154.21 × 85.92 / (164.90 × 100.00) ≈ 80.4 % |
| P06 | 分辨率 | 1024 (RGB) × 600 | `e70ga` p.1、p.2、p.3 | 计算：约 169.5 ppi；像素间距（规格书未写）按有效显示区为水平约 0.1506、垂直约 0.1432 mm |
| P07 | 原生方向；横用所需的旋转；控制器能否交换行列 | 原生横屏，1024 沿 154.21 mm 的长边，FPC 在下沿（长边）；横用旋转 0°。180° 可由面板座的 U/D（第 10 脚）与 L/R（第 11 脚）完成；控制器 R36h 只有 UPDN 与 SHLR 两位；面板脚与控制器寄存器都没有行列交换的位（读法） | `e70ga` p.2、p.5 §3.1 第 10、11 脚；`ek79007ad3`（印保密字样，经 `e70ga` p.12 的链接取得） §9.1 p.20、R36h p.23 | — |
| P08 | 像素格式 | 16.7M 色；RGB vertical stripe；控制器 8 位、256 灰阶，6 位 DAC 加 2 位 FRC 或 HFRC 的抖动（默认关）。DSI 一侧接受的数据类型：未知 | `e70ga` p.2；`ek79007ad3`（印保密字样，经 `e70ga` p.12 的链接取得） §2 p.3、RB1h p.25 | 参考（源码）：同上两个候选的 P08 |
| P09 | 接口与 DSI 通道数 | MIPI DSI 4 线（第 15–28 脚）；控制器支持 4、3、2 线，经 RB2h 选择 | `e70ga` p.1、p.2、p.5 §3.1；`ek79007ad3`（印保密字样，经 `e70ga` p.12 的链接取得） §2 p.3、RB2h p.26 | — |
| P10 | 刷新方式与更新范围 | 规格书未写；控制器只规定视频模式的包序。读法：视频模式，整帧 | `ek79007ad3`（印保密字样，经 `e70ga` p.12 的链接取得） §8 p.12、§8.2.1 p.15–19 | 参考（源码）：`linux-rp1-dsi:158–159`、`:178–179` |
| P11 | 刷新率与像素时钟；与 RP1 DSI 的 200 MHz 上限对照 | 规格书没有时序表；控制器 1024 × 600 四线输入时序表：DE 模式 fclk 40.8 / 51.2 / 67.2 MHz，th 1114 / 1344 / 1400 DCLK，Tv 610 / 635 / 800 H；HV 模式 fclk 44.9 / 51.2 / 63 MHz；HS 的 UI 2–12.5 ns | `e70ga` p.12 §6；`ek79007ad3`（印保密字样，经 `e70ga` p.12 的链接取得） §10.4 p.33、§14.2.3 p.45 | 计算：典型 51.2 × 10⁶ / (1344 × 635) ≈ 59.99 Hz；每线（24 位，4 线）51.2 × 24 / 4 = 307.2 Mbit/s，最小与最大一组为 244.8 与 403.2 Mbit/s；UI 2–12.5 ns 即每线 80–500 Mbit/s。参考（源码）：≤ 67.2 MHz 低于 `RP1DSI_DPI_MAX_KHZ` 200000（`linux-rp1-dsi-host:451`），每线速率在 80–1500 Mbit/s 之内（`:306`） |
| P12 | TE 是否接到面板座 | 不适用（视频模式，P10 的读法）；面板座的 30 脚中没有 TE | `e70ga` p.5 §3.1 | — |
| P13 | 驱动 IC 与其数据手册版本 | EK79007AD3-EK73217BCGA（规格书三处同写）；`ek79007ad3`（印保密字样，经 `e70ga` p.12 的链接取得） Rev. 1.0；EK73217BCGA 的作用与数据手册：未知 | `e70ga` p.1、p.2、p.3 注 3；`ek79007ad3`（印保密字样，经 `e70ga` p.12 的链接取得） 封面 | 参考（源码）：同 E70RA-FW1700-N 的 P13 |
| P14 | 背光与控制方式 | 侧光式，33 颗白光 LED（电路图为 11 串并联、每串 3 颗，读图）；IF 330 mA（典型）；VF 8.1 / 9.0 / 9.6 V；图注另写 VF = 9.6V, IF = 330mA（两值并存）。面板只引出 LEDA、LEDK，没有使能或 PWM 输入，也没有微控制器，恒流驱动与调光都在载板上；PWM 调光的方式与频率：未知 | `e70ga` p.3 注 9、p.5 §3.1、p.11 §5.3 | — |
| P15 | 触摸层 | 有：电容式，5 点与手势；控制器 GT911；I²C，单独的 8 针 FPC（GND、NC、VDD、SCL、SDA、INT、RST、GND）；两种从地址设定 0x28/0x29 与 0xBA/0xBB（8 位写法），由主机在上电初始化时经 RESET 与 INT 的状态选定；I²C 建议 ≤ 400 kbit/s。1.0 不接触摸驱动（ADR-0039 决策 8） | `e70ga` p.1、p.2、p.6 §3.2、p.13 §7.4、p.14 §8.1–§8.5；`gt911`（印保密字样与水印，经 `cp2-focus-ca` 的链接取得） p.9–11 | 计算：7 位地址 0x14 或 0x5D |
| P16 | 供电（各电源轨） | VDD(1.8V) 1.71 / 1.80 / 1.89 V（第 7 脚）；VDD(3.3V) 2.70 / 3.30 / 5.80 V（第 9 脚）；背光 VF 8.1 / 9.0 / 9.6 V（IF 330 mA）；触摸 VDD 2.80–3.30 V。RESET、STBYB、U/D、L/R 为 1.8 V 电平（读法）。概述与图注写供电 3.3V（两值并存） | `e70ga` p.2、p.3 注 5、p.5 §3.1、p.10 §5.1–§5.2、p.11 §5.3、p.13 §7.1–§7.2 | — |
| P17 | 标称功耗 | 未知（规格书只给电流）。IDD(1.8V) 0.05 mA、IDD(3.3V) 140 mA；背光 330 mA；触摸 8 mA 典型、14.5 mA 最大 | `e70ga` p.10 §5.2、p.11 §5.3、p.13 §7.2 | 计算（典型）：0.462 + 2.97（背光 9.0 × 0.33）+ 0.022（触摸 2.8 × 0.008）≈ 3.45 W |
| P18 | 工作温度与存储温度 | 工作 −20 至 +70 °C，存储 −30 至 +80 °C；触摸层工作 −20 至 +85 °C | `e70ga` p.2、p.3 注 6、7、p.10 §5.1、p.13 §7.1 | — |

### 补充二 D1：EastRising ER-TFT6.95-1

参数取自制造商规格书 `ertft695`（Rev 1.0 Preliminary Release，即初版、尚未定稿）与它的图纸。规格书写控制器为 JD9365，没有给控制器资料的链接；产品页（`cp2-bd-695`）所链的控制器资料是 JD9365DA-H3 的用户指南 `jd9365`（封面印保密字样，经 `cp2-bd-695` 的链接取得），只有寄存器说明，没有时序表与电气特性，下表凡引它的格是驱动 IC 一级的值（读法）。产品页本身只用于 CP-2 与说明资料的链接（R03，负责人第 116 批）。负责人 2026-11-23 另存了产品页所链的 8051 演示代码 `er695-demo` 与连接器资料 `ercon31`（第 123 批）：下表凡引 `er695-2828` 写给面板的部分，是制造商演示代码中的值（读法，同补充一对制造商代码文件的写法）；凡引 SSD2828 或 LT7683 的设定，是演示板的设定，不是面板的参数（本节开头“写法”一条）。

| 编号 | 参数 | 标称（制造商） | 出处 | 参考（源码）或计算（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | Eastrising Technology Co., Limited（封面；图纸标题栏 EASTRISING TECHNOLOGY CO.,LTD）；ER-TFT6.95-1（ER-TFT6.95-1 with No Touch Panel）。订货表另列 ER-TPC6.95-1（6.95” Capacitive Touch Panel with Controller），标 Under development，带触摸的图纸一节也写 Under development。BuyDisplay 是 EastRising 的自营商店（页脚版权写 EastRising Technology Co.,Limited）。面板厂：未写，未知 | `ertft695` p.1、p.4 §1.1、p.6 标题栏、p.7 §3.2；`cp2-bd-695` 第 3/3 页 | — |
| P02 | 资料 | 规格书 22 页（页脚 Page n of 22，与 PDF 页号相同）；修订栏 REV 1.0 Preliminary Release，Dec-12-2025；图纸 REV. A0 1'ST DESIGN，Dec-15-2025；PDF 元数据创建 2025-12-15、修改 2025-12-16。控制器资料：产品页列作 Controller JD9365_Datasheet（Aug-27-2020）的链接所得为 JD9365DA-H3 User Guide，Preliminary Version 0.00，2020/8/27，177 页。产品页另列 31 Pins 0.3mm Pitch ZIF Connector 的资料与 8051 Interfacing and Demo Code（Dec-16-2025）：本机请求两者都返回 403（Cloudflare 校验页；前者 2026-11-22，后者 2026-11-23），未绕过；负责人 2026-11-23 在浏览器下载（第 123 批）。连接器资料 `ercon31` 是料号 FH35C-**S-0.3SHW(50) 的图纸（6 页，图号 EDC3-338903-01）；演示代码 `er695-demo` 是 zip，内有 3SPI、4SPI、I2C 三份 8051 工程（主控与演示板之间的接口不同，写给面板的部分相同）与一页接线图 `er695-if`（REV A0，Nov-17-2025），`er695-2828` 在 zip 中的文件时间为 2025-12-03。规格书写 JD9365，所链的是 JD9365DA-H3 的用户指南，两者是否同一型号的同一版本，制造商没写（读法：取产品页所链的一份） | `ertft695` p.1、p.6 修订栏；`jd9365`（封面印保密字样，经 `cp2-bd-695` 的链接取得） 封面、p.6；`cp2-bd-695` 第 2/3–3/3 页；`er695-demo`；`er695-if`；`ercon31` p.1、p.4 | — |
| P03 | 类别 | 原生 DSI（Interface: MIPI）；裸面板：控制器 JD9365 为 COG，FPC 直接引出 DSI、两路电源、背光两端与 RESET，没有控制板。LCD Type IPS；Sunlight Readable: No；有 LED 背光；规格书没有写 Transmissive 或 a-Si（读法：按 S01 的五类属透射式 TFT LCD） | `ertft695` p.4 §1.1、p.5 §2.1–§2.4、p.6（LED Backlight circuit）、p.8 §4.1 | — |
| P04 | 对角线 | 6.95″（订货表、Diagonal Size 与图上标签“6.95"TFT”三处同值） | `ertft695` p.4 §1.1、p.5 §2.2、p.6 正视图 | 计算：由有效显示区 √(89.28² + 152.37²) ≈ 176.60 mm，即 6.95″ |
| P05 | 有效显示区；四边余量 | Active Area 89.28 (W) × 152.37 (H) mm；Visual Area 90.28 (W) × 153.37 (H) mm（规格表与图纸同值）。四边余量见[补充二的四边余量与面板总厚](#补充二的四边余量与面板总厚p05p31) | `ertft695` p.5 §2.2、p.6 正视图 | 计算：有效显示区占外形面积 89.28 × 152.37 / (94.90 × 162.45) ≈ 88.2 %；长宽比 152.37 / 89.28 ≈ 1.71（1024 / 600 同） |
| P06 | 分辨率 | 600 × 1024（Display Format；订货表与图上写 600(RGB)X1024 DOTS）；Dot Pitch 0.148 × 0.148 mm | `ertft695` p.4 §1.1、p.5 §2.1、§2.2、p.6 正视图 | 计算：按有效显示区像素间距 89.28 / 600 ≈ 0.1488 mm（两向同），约 170.7 ppi；按规格表的 0.148 × 600 = 88.80 mm，与 89.28 不同（计算）；每帧 614400 像素，与 1024 × 600 同 |
| P07 | 原生方向；横用所需的旋转；控制器能否交换行列 | 原生竖屏：600 沿 89.28 mm 的短边，FPC 在短边（图纸转正后在下沿，读图）。横用转 90° 或 270°，取哪一个看整机的安装方向，不在本任务（R05）。面板座没有扫描方向脚（P32）。控制器 SETPANEL（Page1 R37h）的 SS_Panel 与 GS_Panel 只反转源极与栅极的扫描方向，没有交换行列的位（读法：90° 或 270° 由主机一侧做，180° 可由这两位完成）。制造商演示代码写 R37h = 29h，即 SS_Panel = 1（源极 S2400 → S1）、GS_Panel = 0（栅极自上而下）、BGR_Panel = 1、REV_Panel = 0（Normally Black）（计算：位分解） | `ertft695` p.5 §2.1、p.6 正视图；`jd9365`（封面印保密字样，经 `cp2-bd-695` 的链接取得） §2.9.11 p.64；`er695-2828:148` | 横用时为 1024 × 600，有效显示区为 152.37 × 89.28 mm |
| P08 | 像素格式 | 262K 色（Colors）。DSI 一侧接受的数据类型：规格书与用户指南都没写，未知；制造商演示代码中 SSD2828 送 24 位像素（B6h，注释 24bpp；演示板的设定） | `ertft695` p.5 §2.4；`er695-2828:416–418` | 参考（源码）：RP1 的 DSI 驱动接受 RGB888、RGB666、RGB666_PACKED、RGB565（`linux-rp1-dsi:352–356`） |
| P09 | 接口与 DSI 通道数 | MIPI DSI 4 线（第 11–24 脚：D2、D1、CLK、D0、D3 各一对，对间为地）。控制器的线数由 DSI_INIT0[1:0]（Page0 R80h）设为 1、2、3 或 4 线；制造商演示代码写 R80h = 03h，即 4 线（SSD2828 一侧 DEh = 03h，注释 11=4LANE） | `ertft695` p.5 §2.3、p.8 §4.1；`jd9365`（封面印保密字样，经 `cp2-bd-695` 的链接取得） §2.8.4 p.40；`er695-2828:127`、`:423–425` | — |
| P10 | 刷新方式与更新范围 | 规格书未写。制造商演示代码经 SSD2828 以视频流送像素（SSD2828 的 B1h–B6h 设视频时序与格式）；读法：视频模式，整帧。用户指南有 TE 输出的设定，但面板座没有 TE（P12） | `ertft695` p.8 §4.1；`jd9365`（封面印保密字样，经 `cp2-bd-695` 的链接取得） §2.9.14 p.71；`er695-2828:393–418` | 参考（源码）：RP1 的 DSI 只以视频模式送像素（`linux-rp1-dsi:158–159`、`:178–179`） |
| P11 | 刷新率与像素时钟；与 RP1 DSI 的 200 MHz 上限对照 | 规格书没有时序表；用户指南只有设定前后沿与行数的寄存器（SET TCON，Page1 R40h–R45h），没有像素时钟、刷新率与每线速率，面板一级的最小与最大都未知。制造商演示代码的设定（演示板，经 SSD2828 送出）：DSI 一侧 HSA 2、HBP 10、HACT 600、HFP 10，VSA 2、VBP 10、VACT 1024、VFP 12（SSD2828 的 B1h–B5h），24 位，4 线；像素时钟由演示板上的 LT7683 给出，代码写 lpllN_sclk = 50，注释为 Fout = 10*N/(2*5) = N 与 TFT PCLK 输出，即 50 MHz；刷新率与每线速率：代码没写（SSD2828 的 PLL 写 BAh = 8231h，其参考时钟 TX_CLK 的频率代码与接线图都没写，未知）。演示代码写给面板的 SET TCON 为 600RGB、1024 线、VFP 24、VBP 11、HBP 40，与 SSD2828 一侧不同（两值并存） | `ertft695` p.5；`jd9365`（封面印保密字样，经 `cp2-bd-695` 的链接取得） §2.9.13 p.67–68；`er695-2828:12–13`、`:158–163`、`:356–358`、`:393–418`；`er695-lcdh:21–26`、`:1126–1136`；`er695-if` | 计算（演示代码一组）：每行 2 + 10 + 600 + 10 = 622、每帧 2 + 10 + 1024 + 12 = 1048，50 × 10⁶ / (622 × 1048) ≈ 76.7 Hz；LT7683 一侧按其寄存器以 8 像素为单位（`er695-lcdh:3606–3648` 的注释公式），HFP 与 HSW 实为 8 与 8，每行 626、约 76.2 Hz；每线不含开销 50 × 24 / 4 = 300 Mbit/s。按同一组前后沿取 60 Hz：622 × 1048 × 60 ≈ 39.11 MHz，每线约 234.7 Mbit/s。SET TCON 的位分解：R40h = 02h 的 RSO 为 010（600RGB），R41h = 80h 即 LN = 512、1024 线，R43h–R45h 为 18h、0Bh、28h。参考（源码）：50 MHz 与 39.11 MHz 都低于 `RP1DSI_DPI_MAX_KHZ` 200000（`linux-rp1-dsi-host:451`），300 与 234.7 Mbit/s 都在 80–1500 Mbit/s 之内（`:306`） |
| P12 | TE 是否接到面板座 | 没有：31 脚中没有 TE。制造商演示代码在最后写 35h（参数 00h），面板座没有引出 TE | `ertft695` p.8 §4.1；`er695-2828:293` | — |
| P13 | 驱动 IC 与其数据手册版本 | JD9365（COG；规格表 Controller）。控制器资料：`jd9365`（封面印保密字样，经 `cp2-bd-695` 的链接取得），JD9365DA-H3 User Guide Preliminary Version 0.00（2020/8/27），只有寄存器说明与 OTP 编程（§2、§3）。演示代码头注的 Controller:7683+SSD2828 与 CTP GT911 是演示板上的芯片，不是面板的 | `ertft695` p.5 §2.3；`jd9365`（封面印保密字样，经 `cp2-bd-695` 的链接取得） 封面、p.2–4；`er695-lcdc:7` | 参考（源码）：`linux-panel-ea17ae0` 的目录清单中有名为 `panel-jadard-jd9365da-h3.c` 的文件（只按文件名核对，未读内容，不说明是否支持本面板） |
| P14 | 背光与控制方式 | 白光 LED 18 颗，每串 3 颗、6 串并联（规格表 3chip LED Serial、6Group Parallel；图纸 NO. of LEDS=6*3pcs）；Vf 9.0（典型）、9.6（最大）V（条件 If = 120 mA）；Ipn 100（典型）、120（最大）mA；图纸另写 IF=120mA VF=9V（两值并存）；寿命 ≥ 20000 h（If = 100 mA、25 °C）。控制方式：面板只引出 LEDA（第 1–3 脚）与 LEDK（第 5–8 脚，引脚表印作 LEK），没有使能或 PWM 输入，也没有微控制器，恒流驱动与调光都在载板上；控制器有 PWM 控制寄存器（Page3 R98h–R9Ch），面板座没有引出 PWM（读法：用不上）。控制协议：不适用 | `ertft695` p.6（LED Backlight circuit）、p.8 §4.1、p.9 §4.4；`jd9365`（封面印保密字样，经 `cp2-bd-695` 的链接取得） §2.11.7 p.132 | 计算：背光 9.0 × 0.100 = 0.90 W（典型电流）；按 120 mA 为 1.08 W，按 9.6 V、120 mA 为 1.15 W |
| P15 | 触摸层 | 无（ER-TFT6.95-1 with No Touch Panel）；规格表写 Touch Panel Optional: Yes，带触摸的 ER-TPC6.95-1 标 Under development | `ertft695` p.4 §1.1、p.5 §2.1、p.7 §3.2 | — |
| P16 | 供电（各电源轨） | VDD（第 30、31 脚）2.8 / 3.0 / 3.6 V；VDDIO（第 29 脚）1.65 / 2.8 / 3.6 V；引脚表两者都写 Power supply for I/O block（照录）；背光 Vf 9.0 / 9.6 V（If 120 mA，恒流）。绝对最大值：VDD −0.3 至 +6.5 V，VDDIO −0.3 至 +3.6 V。电平输入 VIH ≥ 0.7 × VDDIO、VIL ≤ 0.3 × VDDIO（读法：RESET 的电平随 VDDIO，VDDIO 可在 1.65–3.6 V 之间取）。上电与下电时序：没有时序图，只有两条通用注意事项（逻辑电源断开时不得加输入信号；上电时各信号在正负电压稳定后再加），未知 | `ertft695` p.8 §4.1、p.9 §4.2–§4.4、p.16 §6.1、p.19 §7.6 | — |
| P17 | 标称功耗 | 未知（规格书没给 VDD、VDDIO 的电流）。背光 Ipn 100（典型）、120（最大）mA，Vf 9.0 V | `ertft695` p.9 §4.3、§4.4 | 计算：背光约 0.90 W（典型）；逻辑一侧未知，合计未知 |
| P18 | 工作温度与存储温度 | 工作 −20 至 +70 °C；存储 −30 至 +80 °C | `ertft695` p.5 §2.1 | — |

### 补充二 D1：CDTech S070BWX86EP

参数取自制造商规格书 `cdtech-s070`（Rev 1.0，2021/3/19；翻盖屏提案的同一 id 与同一文件）与它的图纸（p.18）。制造商产品页 `cdtech-page` 没有价格与购物功能，按负责人第 116 批的读法作制造商的产品资料（R03）。规格书写驱动 IC 为 ILI9881C，没有给数据手册；驱动 IC 一级的值取自产品页所链的 ILI9881C-0D 数据手册 V098，即 `ili9881c-0d-ds`（印不得散布的声明，经 `cdtech-page` 的链接取得）（负责人第 126 批）。规格书与产品页都只写 ILI9881C、没有写 -0D 后缀，按产品页所链读作 -0D（读法）。它与补充一所引的 `ili9881c-ds`（印不得散布的声明，经 `e60ra-ca` §6 的链接取得；ILI9881C 的 V092，`koine@69257e89:docs/proposals/kyto-screen-landscape.md:473–479`）是两份文件，本节用到的各项中两份的不同写在 P07、P09 与 P13。规格书的 §5.3–§5.6（p.7–p.12）与图纸是图，照图读出的值标“读图”。

| 编号 | 参数 | 标称（制造商） | 出处 | 参考（源码）或计算（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | 深圳市思迪科科技有限公司（SHENZHEN CDTECH ELECTRONICS，封面与页眉；产品页写 CDTech）；S070BWX86EP（Model Name；规格表 With/Without TP 写 Without CTP）。规格书与产品页只列无触摸一型（产品页 Touch Panel: None）；产品页的 Recommendations for use 一栏另写 CDTech 有自己的 CTP 产线、可做 CTP 定制（Touch Panel Customization 一段，没有写本型号的触摸型）；制造商站内以型号检索没有结果，连本型号也没有列出，不能据此判断；带触摸的型号：未知。面板厂：未写，未知 | `cdtech-s070` p.1、p.4；`cdtech-page`；项目组工件目录 `kyto/0.1-e00-t00/sources/cdtech-s070bwx86ep-20261123/ACCESS.tsv` | — |
| P02 | 资料 | 规格书 21 页（页脚 PageN of 21，与 PDF 页号相同）；Rev 1.0，2021/3/19，First Release；图纸 V1.0，2021.03.09 First issue；PDF 元数据创建 2023-08-02、修改 2025-08-12。多处写 TBD：重量、色度、§5.3 的时钟与数据通道时序、图注 5 的 LCD IC。驱动 IC 的数据手册：规格书未给；产品页链 ILI9881C-0D 的 V098（文件名 ILI9881C-0D-Data-Sheet-for-all-customerV098_20151123-1.pdf），即 `ili9881c-0d-ds`（印不得散布的声明，经 `cdtech-page` 的链接取得；P13）。初始化代码：产品页的 Resources 只有 Specification，未知。链接、查询日期与 SHA-256 见[补充二的出处](#补充二的出处) | `cdtech-s070` p.1、p.3、p.4、p.13、p.18；`cdtech-s070`（p.7–p.9 的图带保密水印，经 `cdtech-page` 的链接取得） p.7–p.8；`cdtech-page`；`ili9881c-0d-ds`（印不得散布的声明，经 `cdtech-page` 的链接取得） 封面 | — |
| P03 | 类别 | 原生 DSI（Interface: MIPI）；裸面板：面板座直接引出 MIPI 的 4 线与时钟、VDD、VDDIO、RESET 与背光两端，没有控制板。a-Si，Normally Black；规格表没有写 IPS，图纸正视图标 IPS，产品页写 IPS with All viewing angle（两值并存）；有 45 颗 LED 的背光，规格书没有写 Transmissive（读法：按 S01 的五类属透射式 TFT LCD） | `cdtech-s070` p.4、p.5、p.18 正视图与图注 1；`cdtech-page` | — |
| P04 | 对角线 | 7″（规格表 Size 7 inch；封面 7" TFT LCD；图纸标签 7.0"TFT 与图注 1 写 7.0 INCH） | `cdtech-s070` p.1、p.4、p.18 | 计算：由有效显示区 √(94.20² + 150.72²) ≈ 177.74 mm，即 7.00″ |
| P05 | 有效显示区；四边余量 | 94.2 (H) × 150.72 (V) mm（规格表与图纸 LCD AA 同值）；偏光片（POL）96.20 ± 0.2 × 153.20 ± 0.2 mm。四边余量见[补充二的四边余量与面板总厚](#补充二的四边余量与面板总厚p05p31) | `cdtech-s070` p.4、p.18 正视图 | 计算：有效显示区占外形面积 94.20 × 150.72 / (107.98 × 163.80) ≈ 80.3 %；长宽比 150.72 / 94.20 = 1.60（16:10） |
| P06 | 分辨率 | 800 (Horizontal) × 1280 (Vertical)；R.G.B. Vertical Stripe；Pixel pitch 0.117 (H) × 0.117 (V) mm | `cdtech-s070` p.1、p.4 | 计算：按有效显示区像素间距 94.20 / 800 = 150.72 / 1280 = 0.11775 mm，约 215.7 ppi；按规格表的 0.117 × 800 = 93.60 mm，与 94.20 不同（计算）；每帧 1024000 像素，约为 1024 × 600 的 1.67 倍、1200 × 1920 的 0.44 倍 |
| P07 | 原生方向；横用所需的旋转；控制器能否交换行列 | 原生竖屏：正视图标 800*RGB*1280，800 沿 94.20 mm 的短边，FPC 在下沿（短边，读图）。横用转 90° 或 270°，取哪一个看整机的安装方向，不在本任务（R05）。面板座没有扫描方向脚（P32）。驱动 IC 为 ILI9881C-0D：Memory Access Control（36h）有 BGR、SS（D1，水平翻转）与 GS（D0，垂直翻转）三位；第 1 页的 22h 另有 `SS_PANEL` 与 `GS_PANEL`（源极、栅极输出的扫描方向）；数据手册中没有交换行列的位，90° 或 270° 由主机一侧做，180° 可由 SS、GS 两位同时翻转完成（读法）。补充一所引的 V092 中 36h 只有 BGR 一位（`koine@69257e89:docs/proposals/kyto-screen-landscape.md:473`），是两份的不同之一 | `cdtech-s070` p.4、p.18 正视图；`ili9881c-0d-ds`（印不得散布的声明，经 `cdtech-page` 的链接取得） §5.3.22 p.149、§5.4.2 p.182；`koine@69257e89:docs/proposals/kyto-screen-landscape.md:473` | 横用时为 1280 × 800，有效显示区为 150.72 × 94.20 mm |
| P08 | 像素格式 | 16.7M 色（Color Depth）；R.G.B. Vertical Stripe。DSI 一侧接受的数据类型：规格书未写；驱动 IC 经 MIPI DSI 支持 16、18、24 位三种数据类型，另有 2 色的 Idle 模式 | `cdtech-s070` p.4；`ili9881c-0d-ds`（印不得散布的声明，经 `cdtech-page` 的链接取得） §1 p.17、§2 p.18 | 参考（源码）：RP1 的 DSI 驱动接受 RGB888、RGB666、RGB666_PACKED、RGB565（`linux-rp1-dsi:352–356`） |
| P09 | 接口与 DSI 通道数 | MIPI DSI 4 线（第 11–24 脚：D2、D1、CLK、D0、D3 各一对，对间为地；引脚表第 23、24 脚印作 MIPI_3P、MIPI_3N，图纸写 D3P、D3N）。驱动 IC：DSI 1.01、D-PHY 1.00；2 线 ≤ 850、3 线 ≤ 700、4 线 ≤ 550 Mbit/s；补充一所引的 V092 中 3 线为 ≤ 650 Mbit/s（`koine@69257e89:docs/proposals/kyto-screen-landscape.md:475`），是两份的不同之一 | `cdtech-s070` p.4、p.5、p.18 引脚表；`ili9881c-0d-ds`（印不得散布的声明，经 `cdtech-page` 的链接取得） §1 p.17、§2 p.18；`koine@69257e89:docs/proposals/kyto-screen-landscape.md:475` | — |
| P10 | 刷新方式与更新范围 | 规格书未写；§5.6 只给 DSI 视频模式的时序（同步脉冲、同步事件与突发三种包序，读图）。驱动 IC：封面写 Without Internal GRAM；特性一节另写只供 2 色低功耗模式用的带压缩的显示 RAM；§7.1 写 Idle 模式的整帧数据经命令模式写入，退出 Idle 模式后回到 Video Mode operation。读法：视频模式、整帧，不能按窗口局部更新 | `cdtech-s070` §5.6 p.12；`ili9881c-0d-ds`（印不得散布的声明，经 `cdtech-page` 的链接取得） 封面、§2 p.18、§7.1 p.272 | 参考（源码）：RP1 的 DSI 只以视频模式送像素（`linux-rp1-dsi:158–159`、`:178–179`） |
| P11 | 刷新率与像素时钟；与 RP1 DSI 的 200 MHz 上限对照 | 规格书 §5.6 的视频模式时序表（读图）：VSA ≥ 2、VBP ≥ 14、VFP ≥ 8 行（三格标 Note 6，注 6 本页没有）；VACT 1280 行（典型）；HSA ≥ 2 像素；HSA + HBP + HFP ≥ 1.6 µs；HACT 720 像素（典型，与 800 不合，两值并存）；每线 ≥ 385 Mbit/s，最大一格写 Note 5（注 5 本页没有，未知）。表下的例子：每线 457 Mbit/s、60 Hz，VACT 1280、VSA 2、VBP 30、VFP 20，HACT 720、HSA 33、HBP 100、HFP 100，4 线，24 位。像素时钟与刷新率的范围：未写，未知。§5.3 的时钟通道 UI：TBD | `cdtech-s070` §5.6 p.12；`cdtech-s070`（p.7–p.9 的图带保密水印，经 `cdtech-page` 的链接取得） §5.3.1 p.7 | 计算：表下的例子按 HACT 720 为 (1280 + 52) × (720 + 233) × 60 × 24 / 4 ≈ 457.0 Mbit/s，与例子的 457 一致；按 HACT 800 用同一组前后沿为 1332 × 1033 × 60 ≈ 82.56 MHz、每线约 495.3 Mbit/s；每线 385 Mbit/s 的下限对应像素时钟约 64.2 MHz（4 线、24 位）。457.0 与 495.3 Mbit/s 都不超过 ILI9881C-0D 的四线上限 550 Mbit/s（P09）。参考（源码）：82.56 MHz 低于 `RP1DSI_DPI_MAX_KHZ` 200000（`linux-rp1-dsi-host:451`），495.3 Mbit/s 在 80–1500 Mbit/s 之内（`:306`） |
| P12 | TE 是否接到面板座 | 不适用（视频模式，P10 的读法）；面板座的 31 脚中没有 TE | `cdtech-s070` p.5 | — |
| P13 | 驱动 IC 与其数据手册版本 | ILI9881C（规格表 Driver IC；产品页 Driver IC 与 LCD Controller 同）；图注 5 写 LCD IC: TBD（两值并存）。数据手册：规格书未给；产品页链 ILI9881C-0D 的 V098（ILI9881C-0D_DTS_V098_20151111_Normal，321 页；修订记录只有 V098 一行，2015/11/11，New created），即 `ili9881c-0d-ds`（印不得散布的声明，经 `cdtech-page` 的链接取得）；规格书与产品页只写 ILI9881C，按产品页所链读作 -0D（读法）。补充一所引为 `ili9881c-ds`（印不得散布的声明，经 `e60ra-ca` §6 的链接取得） V092（ILI9881C_IDT_V092_20141105，320 页），是另一份文件，不是 V098 的前一版（读法：两份的修订记录各自从 New created 起）；本节用到的各项中两份的不同只有 36h 的 SS、GS 两位（P07）与 3 线的上限（P09），2 线与 4 线的上限、16、18、24 位三种数据类型、DSI 1.01 与 D-PHY 1.00、没有 GRAM 与 Idle 模式两份相同；未用到的各节没有比对，未知 | `cdtech-s070` p.4、p.18 图注 5；`cdtech-page`；`ili9881c-0d-ds`（印不得散布的声明，经 `cdtech-page` 的链接取得） 封面、§21 p.321；`koine@69257e89:docs/proposals/kyto-screen-landscape.md:479` | 参考（源码）：Raspberry Pi 内核的 ILI9881C 面板驱动的匹配表（`ili9881c:2953–2964`）中没有 CDTech 的条目；有 5 组 800 × 1280 的面板模式（hdisplay 在 `:2551`、`:2619`、`:2636`、`:2705`、`:2722`），各面板的初始化序列不同，是否适用于本面板：未知 |
| P14 | 背光与控制方式 | 白光 LED 45 颗，每串 3 颗、15 串并联（图注 2 写 45 CHIP WHITE LED,3S15P；p.7 的背光电路图，读图）；IF 300 mA（典型）；VF 8.4 / 9.6 / 10.8 V；背光功耗 WBL 2.88 W（典型）；每颗 IF 20 mA、VF 3.2 V（注 1）；寿命 30000 h（典型，亮度降到初始的 50 %）。图注 2 另写 VF = 9.6±1.2V、IF = 300mA。控制方式：面板只引出 LED+（第 1–3 脚）与 LED-（第 5–8 脚）；第 4 脚引脚表写 LED-PWM(NC)、No connect，图纸引脚表写 LEDPWM（两值并存）；没有使能输入，也没有微控制器，恒流驱动与调光都在载板上；PWM 调光的方式与频率：未知。控制协议：不适用 | `cdtech-s070` p.5、p.6 §5.2、p.18 图注 2 与引脚表；`cdtech-s070`（p.7–p.9 的图带保密水印，经 `cdtech-page` 的链接取得） p.7（上半的背光电路图） | 计算：9.6 × 0.3 = 2.88 W，与 WBL 同；15 串 × 20 mA = 300 mA |
| P15 | 触摸层 | 无（Without CTP；产品页 Touch Panel: None） | `cdtech-s070` p.4；`cdtech-page` | — |
| P16 | 供电（各电源轨） | VDD 2.8 / 3.3 / 3.6 V，IVDD 80（典型）、120（最大）mA；电平输入 VIH ≥ 0.7 VDD、VIL ≤ 0.3 VDD（照录，以 VDD 为基准）；绝对最大值 VDD −0.3 至 5.0 V。引脚表第 28 脚 VDDIO(1.8V)、第 29–31 脚 VDD(3.3V)；图纸引脚表写 VDDIO(1.8V)、VDD(2.8V)、VDD2(2.8V)、VDD1(2.8V)（两值并存）；VDDIO 的范围与电流：未写，未知。背光见 P14。上电与下电时序（§5.4，读图；图中的 VDDI、VCI 读作 VDDIO、VDD，读法）：VDDI 先起、VCI 后起，VDDI 与 VCI 起后 ≥ 5 ms 才放开复位，复位低脉宽 ≥ 10 µs，放开后 ≥ 10 ms 才发首条命令；VDDI 上升时间 ≥ 10 µs，VCI 上升时间 ≥ 130 µs（Case A）或 ≥ 40 µs（Case B）；下电时复位先拉低，> 1 ms 后关 VCI | `cdtech-s070` p.5、p.6 §4、§5.1、p.10 §5.4、p.18 引脚表 | — |
| P17 | 标称功耗 | 未知（规格书只给电流与背光功耗）。IVDD 80（典型）、120（最大）mA；背光 WBL 2.88 W（典型） | `cdtech-s070` p.6 §5.1、§5.2 | 计算（典型）：VDD 按 3.3 V 为 3.3 × 0.08 ≈ 0.26 W，加背光 2.88 W，合计约 3.14 W；VDDIO 一轨未知，不在内 |
| P18 | 工作温度与存储温度 | 工作 −20 至 +60 °C；存储 −30 至 +70 °C（绝对最大值表、图注 3、4 与产品页同值）；信赖性试验另有 Ts = +60 °C 的高温工作、Ta = +70 °C 的高温存储各 96 h | `cdtech-s070` p.6 §4、p.17 §7、p.18 图注 3、4；`cdtech-page` | — |

### 补充二的四边余量与面板总厚（P05、P31）

余量是面板外形到有效显示区的距离。外形取最外的轮廓：E70RF 为背光框（BL O.D），E70RA-FW1700-N 为背光框（含前框，BL O.D），E70GA 为规格书的模块外形，ER-TFT6.95-1 为规格表的 Outline Dimension with FPC Folded（FPC 已弯到背面），CDTech 为图纸的 LCM OD（FPC 弯到背面出货）。五者的 FPC 都在下沿：E70RF、ER-TFT6.95-1 与 CDTech 在短边，另两个在长边。

| 候选 | 外形（宽 × 高，mm） | 左 | 右 | 上 | 下（FPC 一侧） | 出处与计算 |
| --- | --- | --- | --- | --- | --- | --- |
| E70RF-I-MW450-N | 98.70 ± 0.20 × 160.80 ± 0.20（BL O.D） | 2.10（计算：98.70 − 94.50 − 2.10） | 2.10（图注） | 2.10（图注） | 7.50（计算：160.80 − 151.20 − 2.10） | `e70rf` p.3 区 A2–C3；图上另标 AA 中心线距背光框右缘 49.35、距上缘 77.70，与左 2.10、上 2.10 一致（计算：98.70 / 2 = 49.35；2.10 + 151.20 / 2 = 77.70）。偏光片的右、上缘距背光框各 1.10，可视区各 1.70（图注）；偏光片的左、下为 1.10、4.52，可视区的左、下为 1.70、7.10（计算） |
| E70RA-FW1700-N | 165 ± 0.2 × 100 ± 0.2（BL O.D） | 3.52（计算：165 − 154.21 − 7.27） | (7.27)（图注） | (4.68)（图注） | 9.40（计算：100 − 85.92 − 4.68） | `e70ra-n` p.3 区 A1–D5（正视图）；图上另标 AA 中心线距右缘 (84.38)、距上缘 (47.64)，与右 7.27、上 4.68 一致（计算：7.27 + 154.21 / 2 ≈ 84.38；4.68 + 85.92 / 2 = 47.64）。偏光片与可视区的右缘距 (6.19)、(6.63)，上缘距 (3.73)、(4.08)（图注） |
| E70GA-I-MW800-CB | 164.90 × 100.00（规格表与正视图） | 3.77（计算） | (6.92)（图注） | (5.26)（图注） | 8.82（计算） | `e70ga` p.2、p.3 正视图；同翻盖屏提案 `koine@69257e89:docs/proposals/kyto-screen-clamshell.md:376` |
| ER-TFT6.95-1 | 94.90 ± 0.2 × 162.45 ± 0.2（Outline Dimension with FPC Folded） | 2.81（计算：94.90 − 89.28 − 2.81） | 2.81 ± 0.3（图注） | 2.73 ± 0.3（图注） | 7.35（计算：162.45 − 152.37 − 2.73） | `ertft695` p.5 §2.2、p.6 正视图（图纸横置，按转正后读：标 2.81 的一侧为右、标 2.73 的一侧为上，读图）；左右两侧都是 2.81，即有效显示区在宽度上居中（计算：(94.90 − 89.28) / 2 = 2.81）。可视区的上缘标 2.22 ± 0.3、下缘 6.86（计算）；可视区的右缘标 0.81 ± 0.3，与有效显示区的 2.81 不合（[两值并存](#补充二的两值并存与资料中的不一致)） |
| S070BWX86EP | 107.98 ± 0.15 × 163.80 ± 0.15（LCM OD） | 9.85（计算：107.98 − 94.20 − 3.93） | 3.93（图注） | 3.90（图注） | 9.18（计算：163.80 − 150.72 − 3.90） | `cdtech-s070` p.4、p.18 正视图（图纸转 90° 放置，按转正后读：标 3.93 的一侧为右、标 3.90 的一侧为上，读图）；偏光片的右缘距外形 2.93 ± 0.4、上缘 2.63 ± 0.4（图注），偏光片的左、下为 8.85、7.97（计算）；有效显示区在宽度上不居中，左边比右边宽 5.92（计算） |

横用：E70RF、ER-TFT6.95-1 与 CDTech 转 90° 或 270° 后，正视图的左、右两边成为横用的上、下两条长边，上边与 FPC 一侧的下边成为横用的左、右两条短边（读法）：E70RF 为长边各 2.10，短边 2.10 与 7.50；ER-TFT6.95-1 为长边各 2.81，短边 2.73 与 7.35；CDTech 为长边 9.85 与 3.93，短边 3.90 与 9.18（mm）。E70RA-FW1700-N 与 E70GA 原生横屏，横用不转，FPC 一侧（9.40 与 8.82 mm）是一条长边，与补充一的三个候选（FPC 一侧都是横用的短边）不同。

| 候选 | 面板总厚 | 图上另标的局部厚度 | FPC 与弯折后的厚度 | 出处 |
| --- | --- | --- | --- | --- |
| E70RF-I-MW450-N | 1.96 ± 0.20 mm（规格表 Depth 1.96 mm） | 侧视图下部另标 1.50 Max，所指部位图上没有文字（照录） | FPC 弯到背面出货（FPC bending mode shipment）；背面的 FPC 上有一个插入式连接器与两块元件区（Components Area），元件与连接器的高度：未写，未知；弯折处伸出背光框下沿 1.00 Max；黑色胶带 T=0.10mm（读图） | `e70rf` p.2 Mechanical Information、p.3 区 A3–C3（侧视图）、区 B4–C5（背视图） |
| E70RA-FW1700-N | 5.8 ± 0.2 mm（Include Up Bezel；规格表 Depth 5.8 mm） | — | FPC 展平出货（FPC stretching mode shipment）；FPC 0.13 ± 0.03；元件 2 Max；不锈钢补强 0.2（接地）；焊点 0.4 Max；FPC 加 PI 补强 0.3 ± 0.03（读图） | `e70ra-n` p.2、p.3 区 D2–D5（侧视图）、区 E2–F5（背视图） |
| E70GA-I-MW800-CB | 7.975 mm（规格表 Depth；图纸 7.975 ± 0.2）；叠层：盖板 1.1、未注名称 0.2、触摸传感层 0.7、OCA 0.175、TFT 5.8 ± 0.2 | — | 两条 FPC 的弯折要求：未写，未知 | `e70ga` p.2、p.3 侧视图；同翻盖屏提案 `koine@69257e89:docs/proposals/kyto-screen-clamshell.md:371` |
| ER-TFT6.95-1 | 2.50 ± 0.1 mm（规格表 Outline Dimension 的 2.5(T)；侧视图 2.50 ± 0.1） | 侧视图在 FPC 一端另画出一颗高出本体的元件，高度未注（读图） | FPC 弯到背面出货（规格表 with FPC Folded）；背面 FPC 端为 31 个两排交错的焊盘，FPC 上另有标“高温胶”的一块与两颗元件（读图）；FPC 的厚度与元件高度：未注，未知 | `ertft695` p.5 §2.2、p.6 侧视图与背视图 |
| S070BWX86EP | 4.05 ± 0.15 mm（规格表 LCM (W x H x D) 的 4.05；侧视图 4.05 ± 0.15） | 侧视图注 0.4T玻璃，上POL内凹BL表面0.1MM（照录，读图） | FPC 弯到背面出货（图上写 FPC弯折出货），弯折处伸出外形下沿 1.0 Max；侧视图在 FPC 一端另注 1.85max 元件高度 + FPC + 钢片补强，是否在 4.05 之内：图上没写，未知；背面为 0.5 厚的铝框，另有 T=0.05 的黑色绝缘胶（读图） | `cdtech-s070` p.4、p.18 侧视图与背视图 |

计算：E70GA 的 TFT 层 5.8 ± 0.2 mm 与 E70RA-FW1700-N 的总厚同值；E70GA 比 E70RA-FW1700-N 厚 2.175 mm，即盖板与触摸叠层之和。ER-TFT6.95-1 比 E70RF 厚 0.54 mm，比 E70RA-FW1700-N 薄 3.30 mm。CDTech 比 E70RF 厚 2.09 mm、比 ER-TFT6.95-1 厚 1.55 mm，比 E70RA-FW1700-N 薄 1.75 mm。

### 补充二的两值并存与资料中的不一致

| 候选 | 参数 | 值一 | 值二 | 同一文档 |
| --- | --- | --- | --- | --- |
| E70RF | 对角线（P04） | 7.0″（`e70rf` p.1、p.2、p.3 注 1） | 7.02″（`e70rf` p.3 区 B2 正视图标签） | 是 |
| E70RF | 推荐的 TFT 连接器（P32） | FH12-20S-0.5SH(55)，20 针 0.5 mm（`e70rf` p.5 §3.1） | 引脚表 31 针；背视图的插入式连接器标 FH26-31S-0.3HW(0.5)（读图，`e70rf` p.3 区 B5） | 是 |
| E70RF | 控制器数据手册（P02、P13） | 规格书 §6 写 HX8279 的数据手册 `HX8279-D_DS_v03.pdf`，该链接 2026-11-22 跳转到 HX8282-A01 的手册（`e70rf` p.11；`hx8282` 封面） | 产品页所链的 `HX8279-D.pdf` 是 HX8279-D 的手册（`cp2-focus-rf` 第 3/4 页；`hx8279d`（印保密字样与水印，经 `cp2-focus-rf` 的链接取得） 封面） | 否 |
| E70RF | 供电（P16） | Input Voltage / Supply Voltage 3.3V（`e70rf` p.2、p.3 注 4） | 另有 IOVCC 1.8 V 与 VLED 5.0 V 两轨（`e70rf` p.9 §5.2、p.10 §5.3） | 是 |
| E70RA-FW1700-N | 显示模式（P03） | Transmissive / Normally Black，没有写 IPS（`e70ra-n` p.2） | NORMALLY BLACK/IPS（`e70ra-n` p.3 注 2） | 是 |
| E70RA-FW1700-N | 控制器（P13） | Controller: EK73217A（`e70ra-n` p.1） | EK73217A + EK79007AD2（`e70ra-n` p.2、p.3 注 4） | 是 |
| E70RA-FW1700-N | 供电（P16） | VDD:3.3V（`e70ra-n` p.3 注 6） | 第 7 脚另要 VDD(1.8V)（`e70ra-n` p.5、p.9 §5.2） | 是 |
| E70RA-FW1700-N | 代码的线数（P09、P25） | 产品页分列 2 Lane 与 4 Lane 两个文件（`cp2-focus-ra` 第 3/4 页） | 两份都写 JDEVB_DSILANE(4)，又都写 regw(0xB2,0x50)，注释为“4LANE, 0x50: 2LANE”（`ra-init-4`、`ra-init-2` 第 20、35 行）；按 `ek79007ad2`（印保密字样，经 `cp2-focus-ra` 的链接取得） RB2h p.26，50h 为 NBW = 1、En_3lane = 0、En_2lane = 1，即 Normally black 加 2 线（计算：位分解） | 否 |
| E70RA-FW1700-N | 4 线代码的 MIPI 时钟（P11） | MIPI_CLOCK=(340)Mbps | 同一行行尾另注 //440（`ra-init-4` 第 22 行） | 是 |
| E70GA | 控制器数据手册的链接（P02、P13） | 印出的链接为 EK79007AD3.pdf（`e70ga` p.12，五处） | 同页链接注释所指为 EK79007AD2.pdf（五处） | 是 |
| E70GA | 背光 VF（P14） | 9.0 V 典型（`e70ga` p.11 §5.3） | VF = 9.6V（`e70ga` p.3 注 9） | 是 |
| E70GA | 供电（P16） | 3.3V（`e70ga` p.2、p.3 注 5） | 第 7 脚另要 1.8 V（`e70ga` p.5、p.10） | 是 |
| ER-TFT6.95-1 | 短边方向可视区的偏置（P05） | 可视区右缘距外形 0.81 ± 0.3（`ertft695` p.6） | 有效显示区右缘距外形 2.81 ± 0.3（同页）；按两区宽度 90.28 与 89.28，可视区左缘距外形 3.81，比有效显示区左缘（2.81）靠里 1.00，有效显示区超出可视区（计算）；两区都居中时可视区两侧各 2.31（计算） | 是 |
| ER-TFT6.95-1 | 背光电流（P14） | Ipn 100 mA 典型、120 mA 最大；Vf 的条件写 If = 120 mA（`ertft695` p.9 §4.4） | 图纸写 IF=120mA VF=9V（`ertft695` p.6） | 是 |
| ER-TFT6.95-1 | 安装方式（P31） | 通用注意事项写用安装孔固定（`ertft695` p.16 §6.1） | 图纸没有安装孔或安装耳（`ertft695` p.6） | 是 |
| ER-TFT6.95-1 | 分辨率的写法（P06） | 600x1024（`ertft695` p.4、p.5、p.6） | 1024x600（`cp2-bd-695` 第 1/3 页的页面标题；商店页不作参数出处，照录） | 否 |
| ER-TFT6.95-1 | 演示代码的前后沿（P11） | 写给面板的 SET TCON：VFP 24、VBP 11、HBP 40（`er695-2828:161–163`；按 `jd9365`（封面印保密字样，经 `cp2-bd-695` 的链接取得） §2.9.13 p.67–68 解，计算） | SSD2828 一侧：VFP 12、VBP 10、HBP 10（`er695-lcdh:21–26`；`er695-2828:398–404`）；两组的关系，控制器的用户指南没写 | 是 |
| ER-TFT6.95-1 | 演示代码的行同步与前沿（P11） | SSD2828 一侧：HSA 2、HFP 10（`er695-lcdh:25–26`；`er695-2828:393–404`） | LT7683 一侧按其寄存器以 8 像素为单位，实为 8 与 8（`er695-lcdh:3606–3648` 的注释公式，计算） | 是 |
| CDTech | 每行像素（P11） | HACT 720（§5.6 的时序表与表下的例子，`cdtech-s070` p.12） | 800（规格表与图纸，`cdtech-s070` p.4、p.18） | 是 |
| CDTech | VDD（P16） | 引脚表第 29–31 脚写 VDD(3.3V)；§5.1 典型 3.3 V（`cdtech-s070` p.5、p.6） | 图纸引脚表写 VDD(2.8V)、VDD2(2.8V)、VDD1(2.8V)（`cdtech-s070` p.18） | 是 |
| CDTech | 第 4 脚（P14、P32） | LED-PWM(NC)，No connect（`cdtech-s070` p.5） | LEDPWM（`cdtech-s070` p.18 引脚表） | 是 |
| CDTech | 驱动 IC（P13） | ILI9881C（`cdtech-s070` p.4） | 图注 5 写 LCD IC: TBD（`cdtech-s070` p.18） | 是 |
| CDTech | 驱动 IC 的数据手册（P07、P09、P13） | ILI9881C-0D 的 V098：36h 有 BGR、SS、GS 三位；3 线 ≤ 700 Mbit/s（`ili9881c-0d-ds`（印不得散布的声明，经 `cdtech-page` 的链接取得） §5.3.22 p.149、§1 p.17） | ILI9881C 的 V092：36h 只有 BGR 一位；3 线 ≤ 650 Mbit/s（`ili9881c-ds`（印不得散布的声明，经 `e60ra-ca` §6 的链接取得） §5.3.21 p.145、§1 p.17） | 否 |
| CDTech | 复位放开到首条命令（P16、P25） | ≥ 10 ms（§5.4 表中 Reset to first command 一行，`cdtech-s070` p.10） | 5 ms（§5.5 注 7，`cdtech-s070` p.11） | 是 |
| CDTech | 显示模式（P03） | 规格表只写 Normally Black，没有写 IPS（`cdtech-s070` p.4） | 图纸正视图标 IPS（`cdtech-s070` p.18）；产品页写 IPS with All viewing angle（`cdtech-page`） | 否 |
| E70RD-FS400-C（不取） | 外形宽度 | 119.72 mm（`e70rd-c` p.1） | 119.46 mm（`e70rd-c` p.2） | 是 |

### 补充二 D2：驱动路径

平台事实沿用原提案的[平台一侧](#平台一侧)：原生 DSI 的各条（`koine@69257e89:docs/proposals/kyto-screen-landscape.md:195–203`）与开发板一节（`:212–223`），不另抄。核对按已合入的 [ADR-0049](../decisions/0049-krepi-display-input-connections.md) 决策 1–5，写法同补充一的 D2（`:578`）：每个候选写 ① 与开发显示路径（决策 1：Pi 5 的 HDMI0 经 HVS 与像素阀 0）是否相同；② 由哪一个显示设备服务驱动（决策 2）；③ 扫描路径对 CPU 软件渲染、每个输出一个平面的限制（决策 3，RP1 DSI 仍单平面），只写官方资料有出处的，不写渲染性能；④ 旋转（决策 4）；⑤ 是否在决策 5 的显示接口一句之内（`koine@69257e89:docs/decisions/0049-krepi-display-input-connections.md:41`、`:47–48`、`:53`、`:57`、`:58`、`:59–60`）。

- **五个候选的共同处。** 都是 4 线的原生 DSI，SoC 一侧都是 RP1 的 MIPI DSI，用满一个 MIPI 口的 4 条数据线与时钟；都不占 HDMI，两路 HDMI 都留给外接显示，产品屏加两路外接 HDMI 正好三屏（原提案 `:203`），P23 对五者都不适用。面板座都没有 I²C 或 SPI（P32），面板的配置只能经 DSI（读法）。
- **背光调光。** E70RA-FW1700-N、E70GA、ER-TFT6.95-1 与 CDTech 的背光恒流驱动在载板上（P14），E70RF 的 LED 驱动在面板上、由 LED_EN 一根脚使能并兼作 PWM 输入（P14）。经 RP1 的 GPIO 开关背光（E70RF 即 LED_EN 置高或置低），在决策 5 的显示接口一句之内；调光若用 RP1 的 PWM 模块（E70RF 即向 LED_EN 送 100 Hz–100 kHz 的 PWM），句中只列 RP1 的 I²C 与 GPIO，按字面在句外（同翻盖屏提案所记负责人第 58 批的读法，`koine@69257e89:docs/proposals/kyto-screen-clamshell.md:36`；横握照此写，负责人第 116 批；补充一同，`koine@69257e89:docs/proposals/kyto-screen-landscape.md:581`）。选型 ADR 要用 PWM 调光时，先经计划变更或新 ADR 改决策 5，或改用经 I²C 调光的背光驱动芯片（E70RF 的背光驱动在面板上，这一条对它不适用）；是否放宽由 krepi 定。本节不因此判任何候选不通过，告知 krepi 时附上这一点（R26）。
- **TE。** E70RA-FW1700-N 与 E70GA 按 P10 的读法为视频模式，面板座也没有 TE；ER-TFT6.95-1 与 CDTech 的面板座没有 TE（P12）。E70RF 的面板座有 TE（第 25 脚），按 P10 的读法为视频模式，不依赖 TE；若要用 TE，原提案 `:201` 的观察适用：CM5IO 的两个 MIPI 座上没有 TE 针；用 MIPI1 的 TE（GPIO17）会与首个实验台上 GPIO17 与 GPIO27 的回环冲突，MIPI0 的 TE（GPIO16）可避开。不做引脚分配。
- **核对的结论。** 官方资料对 RP1 DSI 扫描路径的限制与 HVS 能否送 RP1 的 DSI 都没有写，是“未知”，不是与分界不合；本节没有发现与已定分界不合的硬件事实，不按 TS-08 登记。

| 编号 | 参数 | Focus E70RF-I-MW450-N | Focus E70RA-FW1700-N | Focus E70GA-I-MW800-CB | EastRising ER-TFT6.95-1 | CDTech S070BWX86EP | 共同的出处；参考（源码）或计算 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| P19 | SoC 一侧；是否在 ADR-0049 决策 5 之内 | RP1 的 MIPI DSI（4 线）；不占 HDMI。在显示接口一句之内：像素经 RP1 的 DSI；面板座没有 I²C 或 SPI，配置（若要）只能经 DSI（读法）；XRES、DCDC_EN 为电平输入，由 RP1 的 GPIO 给出或在载板上固定；背光见上文 | RP1 的 MIPI DSI（4 线）；不占 HDMI。在句内：配置经 DSI 带内命令（控制器各寄存器标 MIPI 地址）；RESET、STBYB、U/D、L/R 为电平输入，由 RP1 的 GPIO 给出或在载板上固定；背光见上文 | 同 E70RA-FW1700-N；另有触摸为 RP1 的 I²C 加 INT、RST | RP1 的 MIPI DSI（4 线）；不占 HDMI。在句内：配置经 DSI 带内命令（读法：控制器另有 SPI 命令的寄存器，面板座没有引出 SPI）；RESET 为电平输入，由 RP1 的 GPIO 给出；背光见上文 | RP1 的 MIPI DSI（4 线）；不占 HDMI。在句内：配置经 DSI 带内命令（读法：面板座没有 I²C 或 SPI）；RESET 为电平输入，由 RP1 的 GPIO 给出（电平以 VDD 为基准，P16）；背光见上文 | 原提案 `:197`；`koine@69257e89:docs/decisions/0049-krepi-display-input-connections.md:60`；`e70rf` p.5；`e70ra-n` p.5；`e70ga` p.5–6；`ertft695` p.8 §4.1；`cdtech-s070` p.5；`ek79007ad2`（印保密字样，经 `cp2-focus-ra` 的链接取得） §9.1 p.20；`jd9365`（封面印保密字样，经 `cp2-bd-695` 的链接取得） §2.7.7 p.33。参考（源码）：`linux-cm5-dts:203–204` |
| P20 | 接 CM5 的 MIPI 口 | MIPI0、MIPI1 都可用。推荐默认沿用原提案的 MIPI0；本屏不用 I²C，理由只余 CM5IO 上 CAM/DISP 0 不需要 J6 跳线一条 | 同 E70RF | 同；触摸的 I²C 可接 `SDA0`/`SCL0` | 同 E70RF | 同 E70RF | `cm5-ds` §1.3、§2.5.2；原提案 `:200` |
| P21 | 配置、背光与触摸所用的 I²C 总线 | 不用 I²C | 不用 I²C | 只有触摸（GT911）用：接 MIPI0 时为 `SDA0`/`SCL0`，接 MIPI1 时为 `ID_SD`/`ID_SC`；7 位地址 0x14 或 0x5D（计算，P15），建议 ≤ 400 kbit/s。只写总线，不做分配（R14） | 不用 I²C | 不用 I²C | 原提案 `:202`；`cm5-ds` §2.6.1、§2.6.2；`gt911`（印保密字样与水印，经 `cp2-focus-ca` 的链接取得） §6.1 p.9 |
| P23 | HDMI 的占用 | 不适用 | 不适用 | 不适用 | 不适用 | 不适用 | 原提案 `:203` |
| P24 | 开发板 | 两块板都不能直接接，要转接板：CM5IO 一侧是 22 针 0.5 mm 的 MIPI 座，Pi 5 一侧的排线为 22 路、针距与引脚表未知（原提案 `:216`）；面板一侧是背面 FPC 上的 31 针插入式连接器（读图，FH26-31S-0.3HW(0.5)，规格书另写推荐 20 针 0.5 mm 的 FH12-20S，两值并存）；另要 VLED 5.0 V（250 mA 典型、500 mA 最大）、VDDp 3.3 V（165 mA 典型）与 IOVCC 1.8 V 三轨，XRES 的 1.8 V 电平与 LED_EN、DCDC_EN 两根使能；不要恒流背光。CM5IO 座上 +3.3 V 能供多大电流：官方资料未写，未知（原提案 `:248`）。现成的转接板：制造商资料没有列出，未知；转接与接线原型属「屏幕与键盘模块原型」，不在本任务。TE 与实验台回环：见上文 | 同 E70RF 的板一侧；面板一侧为 30 针 0.5 mm 的 FPC（连接器型号未写）；另要 VDD(1.8V)、VDD(3.3V)（140 mA）两轨与约 9.6 V、540 mA 的恒流背光；RESET、STBYB 为 1.8 V 电平，U/D、L/R 固定电平。TE 与实验台回环：不适用 | 同 E70RA-FW1700-N，背光为约 9 V、330 mA；另有 8 针 1.0 mm 的触摸 FPC（翻盖屏提案 `koine@69257e89:docs/proposals/kyto-screen-clamshell.md:288`） | 同 E70RF 的板一侧；面板一侧为背面 FPC 端的 31 个两排交错的焊盘（读图），插入载板上的 31 针 0.3 mm ZIF 座：规格书没写针距与连接器，产品页所链的连接器资料 `ercon31` 为料号 FH35C-**S-0.3SHW(50) 的图纸，31 针一型为 FH35C-31S-0.3SHW(50)，座宽 10.9 mm，压杆合上时高 0.9 ± 0.1 mm，所配 FPC 厚 0.2（读法：作推荐连接器）；另要 VDD（2.8–3.6 V）、VDDIO（1.65–3.6 V）两轨与约 9 V、100–120 mA 的恒流背光；RESET 一根。TE 与实验台回环：不适用 | 同 E70RF 的板一侧；面板一侧为背面 FPC 上的 31 针连接器（图纸标题栏与产品页写 FH26-31S-0.3SHW，0.3 mm），载板一侧要 31 针 0.3 mm 的 FFC（读法）；另要 VDD（2.8–3.6 V，80 mA 典型）、VDDIO（1.8 V）两轨与约 9.6 V、300 mA 的恒流背光；RESET 一根。TE 与实验台回环：不适用 | 原提案 `:212–223`、`:248`；`e70rf` p.3、p.5、p.9、p.10；`e70ra-n` p.3、p.5、p.9、p.10；`e70ga` p.5、p.6、p.10、p.11；`ertft695` p.6、p.8、p.9；`cp2-bd-695` 第 2/3 页；`ercon31` p.1、p.2、p.4；`cdtech-s070` p.5、p.6、p.18；`cdtech-page` |
| P25 | krepi 侧需要的驱动与固件依赖 | ① DSI 主机与 D-PHY：RP1 的 DSI，4 线；每线约 938 Mbit/s（P11）；寄存器级的文档不足（原提案 `:198`）。② 面板初始化：面板厂的初始化代码：产品页没有代码文件，未知；控制器要求复位放开后 50 ms 内写完 GOA MUX（第 1 页寄存器）与 GOA 时序（第 3 页寄存器）的设定，这些取值随面板而定，未知。③ 复位：XRES 低有效；控制器的复位低脉宽 ≥ 20 µs。④ 背光：面板上的 LED 驱动，LED_EN 置高即开，可送 PWM（P14）。⑤ 没有触摸。⑥ 上电：控制器一级的顺序见 `hx8279d`（印保密字样与水印，经 `cp2-focus-rf` 的链接取得） 图 5.5；面板上另有电源 IC 由 DCDC_EN 使能，面板一级的上电与下电时序：规格书要求照办而没有给出，未知（P16）；面板一侧要加载的固件：资料没写，未知 | ① 同左；每线 340 Mbit/s（4 线代码，P11）。② 面板厂的初始化代码已取得（`ra-init-4`、`ra-init-2`）：硬件复位（res 置 1，1 ms 后置 0，10 ms 后置 1，再等 120 ms）后，以 regw 写 B2h = 50h 与 R80h–R86h（注 Update Gamma；控制器手册中 R80h–R86h 为伽马设定），共 8 条；4 线文件写的 B2h = 50h 按控制器手册是 2 线（两值并存）。代码是伪代码（regw、JDEVB_ 宏与 MTK 的参数名），各条命令用哪种 DSI 包、是否另要 Exit Sleep（11h）与 Display On（29h）：代码没写，未知；控制器的寄存器表与上电、下电时序见 `ek79007ad2`（印保密字样，经 `cp2-focus-ra` 的链接取得） §9.1、§10.1。③ 复位：RESET 低有效；STBYB = 0 时时序控制器与源极驱动关闭、输出高阻。④ 背光：面板没有控制接口，取决于载板上的 LED 驱动器。⑤ 没有触摸。⑥ 面板一侧没有要加载的固件（没有微控制器） | ① 同 E70RA-FW1700-N；每线速率按控制器时序表。② 面板厂的初始化代码：未知；控制器为 EK79007AD3：读法同翻盖屏提案（RB2h 的 NBW 默认为 Normally white，而面板为 Normally Black，面板至少要写这一位）（`koine@69257e89:docs/proposals/kyto-screen-clamshell.md:289`）。③ 同 E70RA-FW1700-N。④ 同 E70RA-FW1700-N。⑤ 触摸 GT911：1.0 不接；接入时要在上电初始化中按 RESET 与 INT 的状态选从地址（P15）。⑥ 同 E70RA-FW1700-N | ① 同左；每线速率：演示板未写，未知；按演示代码的前后沿与 50 MHz 为每线 300 Mbit/s 起（计算，P11）。② 面板初始化：规格书没有；控制器用户指南只有寄存器说明。制造商演示代码的 LCD_initial：E0h 选 Page0，E1h–E3h 写 93h、65h、F8h（SET_PASSWORD），R80h = 03h（4 线）；Page1 写 70 条（VCOM、伽马参考电压、DCDC、SETSTBA、SETPANEL R37h = 29h、SETRGBCYC、SET TCON、DCDC_SEL 与 R5Dh–R82h 的伽马）；Page2 写 66 条（GIP 映射 R00h–R2Bh 与 GIP 时序 R58h–R6Fh）；回 Page0 后写 11h（Sleep Out），等 120 ms，写 29h（Display On），等 10 ms，再写 35h（参数 00h）；共 147 条（含 4 条选页），每条 2 字节，经 SSD2828 的通用包写出。在 RP1 的 DSI 上用哪种 DSI 包（DCS 或 Generic，LP 或 HS）：代码由 SSD2828 组包，没写，未知。控制器有 OTP（§3），面板出厂时是否已写入：未知。③ 复位：RESET（第 27 脚，Reset input pin）；演示代码只复位 SSD2828（低 30 ms，放开后等 50 ms）与 LT7683，面板的 RESET 在演示板上接到哪里，代码与接线图 `er695-if` 都没写；极性与时序：规格书没写，未知。④ 背光：面板没有控制接口，取决于载板上的 LED 驱动器。⑤ 没有触摸。⑥ 面板一侧没有要加载的固件（没有微控制器） | ① 同左；每线速率按所取的时序，规格书的下限为 385 Mbit/s（P11）。② 面板初始化：制造商的初始化代码未公开（产品页的 Resources 只有 Specification），未知；驱动 IC 与补充一的 Focus E60RA-I-MW560-N 同为 ILI9881C（本节所引为 -0D 的 V098，P13），但那份代码（`e60ra-n-code`）是另一块 720 × 1440 面板的，不适用（读法）。③ 复位：RESET（第 27 脚）低有效（读图）；复位低脉宽 ≥ 10 µs；复位完成 ≤ 5 ms（Sleep In 时）或 ≤ 120 ms（Sleep Out 时）；放开后 5 ms 才能发命令，120 ms 内不能发 Sleep Out；上电时序见 P16。④ 背光：面板没有控制接口（第 4 脚不接），取决于载板上的 LED 驱动器。⑤ 没有触摸。⑥ 面板一侧没有要加载的固件（没有微控制器） | `e70rf` p.5、p.11 §6.5、p.12 §8.1；`hx8279d`（印保密字样与水印，经 `cp2-focus-rf` 的链接取得） §5.4.1 图 5.5 注 (1) p.28、§13.5 p.119；`e70ra-n` p.5 §3.1；`ra-init-4` 第 26–43 行；`ek79007ad2`（印保密字样，经 `cp2-focus-ra` 的链接取得） §9.1 p.20–26、§10.1 p.27；`ek79007ad3`（印保密字样，经 `e70ga` p.12 的链接取得） RB2h p.26、§10.1.1 p.27；`ertft695` p.8 §4.1；`jd9365`（封面印保密字样，经 `cp2-bd-695` 的链接取得） §2、§2.7.2 p.28、§2.8.4 p.40、§2.9.1–§2.9.17 p.46–78、§2.10.1–§2.10.4 p.88–93、§3 p.155；`er695-2828:18–33`、`:111–117`、`:120–296`；`er695-if`；`cdtech-s070` p.5、§5.4 p.10、§5.5 p.11。参考（源码）：`linux-panel-ea17ae0` 的目录清单中有 `panel-himax-hx8279.c` 与 `panel-jadard-jd9365da-h3.c`（只按文件名，P13），没有以 ek79007 命名的文件；krepi 下是否依赖 Raspberry Pi 固件：未知 |
| P26 | 与开发显示的路径是否相同 | 不同：开发显示是 Pi 5 的 HDMI0 经 HVS 与像素阀 0（BCM2712），本屏走 RP1 的 DSI；HDMI 上的结果不说明 DSI 路径可用。经转接板可在两块开发板的 MIPI 座上走与产品相同的路径（P24） | 同左 | 同左 | 同左 | 同左 | `koine@69257e89:docs/decisions/0049-krepi-display-input-connections.md:41` |
| P27 | 与 ADR-0049 的配合（②–⑤） | ② 由所接 MIPI 口的 RP1 DSI 那一个显示设备服务驱动；XRES、DCDC_EN、LED_EN 的 GPIO 是 DSI 面板的控制侧信道，经持页域转办。③ CPU 软件渲染，每个输出一个平面，RP1 DSI 仍单平面；该扫描路径对 CPU 软件渲染有无官方写明的限制：未知。④ RP1 DSI 没有扫描时的旋转；原生竖屏，横用的 90° 或 270° 由 kosmo 在软件合成时执行（P07）；最小恢复客户端的位图按 1200 × 1920 竖屏准备。⑤ 在显示接口一句之内（P19）；用 RP1 的 PWM 模块调光按字面在句外（上文） | ② 同左，控制侧信道为 RESET、STBYB 等 GPIO。③ 同左。④ 原生横屏，横用不需要旋转；倒装的 180° 可由 U/D、L/R 或 R36h 完成（P07）；最小恢复客户端的位图按 1024 × 600 横屏准备。⑤ 同左 | ② 同 E70RA-FW1700-N，另有触摸所在的 I²C。③、④、⑤ 同 E70RA-FW1700-N | ② 同左，控制侧信道为 RESET 一根 GPIO。③ 同左。④ 原生竖屏，横用的 90° 或 270° 由 kosmo 在软件合成时执行（P07）；最小恢复客户端的位图按 600 × 1024 竖屏准备。⑤ 同左 | ② 同左，控制侧信道为 RESET 一根 GPIO。③ 同左。④ 原生竖屏，横用的 90° 或 270° 由 kosmo 在软件合成时执行（P07）；最小恢复客户端的位图按 800 × 1280 竖屏准备。⑤ 同左 | `koine@69257e89:docs/decisions/0049-krepi-display-input-connections.md:47–48`、`:53`、`:57`、`:58`、`:60`。计算：帧缓冲 1200 × 1920 × 4 = 9216000 B，1024 × 600 × 4 与 600 × 1024 × 4 都是 2457600 B，800 × 1280 × 4 = 4096000 B（XRGB8888）；不写渲染性能 |

### 补充二 D3：交期、样件到位条件与配合项

#### 补充二的渠道（P28）

CP-2 的数值只作比较输入，不作承诺；D5 之前不重查，ADR 引用查询日期（R18）。Focus、DigiKey 与 BuyDisplay 的查询日期都是 2026-11-22（America/Los_Angeles），表中的时刻为 PST：渠道页面由负责人在浏览器（Safari）中存为 PDF，页眉印存页的本地时间，与 PDF 的创建时间相同。CDTech 的查询日期是 2026-11-23：会话下载了制造商产品页，并在制造商站内与网络上检索经销商或商店的页面；2026-12-01 会话再在网络上检索一次，负责人也在浏览器中找过（负责人第 126、137 批），都没有找到。没有登录、建账户、询价或索样。页面没写的写“未知”。保存的副本与 SHA-256 见[补充二的出处](#补充二的出处)。

| 候选 | 渠道 | 型号或料号 | 单价与价格阶梯 | 库存 | 最小订购量 | 标称交期 | 其他 | 查询时刻 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| E70RF-I-MW450-N | Focus LCDs 自营商店（`cp2-focus-rf`） | E70RF-I-MW450-N | 189.74 美元；页面没有价格阶梯 | 3 in stock | 未知（数量框为 1） | 未知（页面没写；另有 Order Samples 与 Get Quote 两个按钮） | Product Lifecycle Status: Recommended for New Designs | 23:56 |
| E70RF-I-MW450-N | DigiKey Marketplace（`cp2-dk-rf`） | E70RF-I-MW450-N（DigiKey 2632-E70RF-I-MW450-N-ND） | Bulk：1 件 220.79、10 件 210.04、25 件 201.45、50 件 185.22、100 件 167.08 美元 | In-Stock: 3 | 未知（阶梯自 1 件起；Manufacturer Standard Package 1） | Will ship in approximately 1 days from Focus LCDs | Marketplace Product，由 Focus LCDs 发货；Non-Cancelable/Non-Returnable；页面没有限购字样；Part Status: Active | 23:56 |
| E70RA-FW1700-N | Focus LCDs 自营商店（`cp2-focus-ra`） | E70RA-FW1700-N | 79.35 美元；页面没有价格阶梯 | 11 in stock | 未知（数量框为 1） | 未知（同上） | Product Lifecycle Status: Recommended for New Designs；产品页附 2 线与 4 线 MIPI 代码的链接（P25） | 23:56 |
| E70RA-FW1700-N | DigiKey Marketplace（`cp2-dk-ra`） | E70RA-FW1700-N（2632-E70RA-FW1700-N-ND） | Bulk：1 件 92.34、10 件 89.76、25 件 85.33、50 件 82.37、100 件 80.34 美元 | In-Stock: 11 | 未知（阶梯自 1 件起；Manufacturer Standard Package 1） | 约 1 天，由 Focus LCDs 发货 | Marketplace Product；Non-Cancelable/Non-Returnable；Maximum purchase limit：Bulk 100，每 30 天，超出的订单可能被取消；Part Status: Active | 23:57 |
| E70GA-I-MW800-CB | DigiKey Marketplace（`cp2-dk-ga`；负责人 2026-11-22 新存，不再沿用翻盖屏任务 2026-11-18 的一份） | E70GA-I-MW800-CB（2632-E70GA-I-MW800-CB-ND） | Bulk：1 件 104.40、10 件 101.48、25 件 96.47、50 件 93.12、100 件 90.83 美元 | In-Stock: 19 | 未知（阶梯自 1 件起；Manufacturer Standard Package 1） | 约 1 天，由 Focus LCDs 发货 | Marketplace Product；Non-Cancelable/Non-Returnable；页面没有限购字样；Part Status: Active。Focus 自营商店的页面未存 | 23:57 |
| ER-TFT6.95-1 | EastRising 的 BuyDisplay 自营商店（`cp2-bd-695`） | ER-TFT6.95-1（页面标题 6.95 inch IPS TFT LCD Display 1024x600 Pixels with MIPI Interface） | 1 件 19.99、10 件 19.49、30 件 18.96、50 件 18.43、100 件 17.91 美元；500 件以上 Quote Request | Availability: In stock（数量未写） | 未知（数量框为 1） | 未知（页面没写；Shipping 一栏未展开） | 页面另有 ZIF Connector for Display 的选项与 38.54 美元的 8051 开发板；Warranty、Return Policy、Continulty Supply（原文照录）三栏未展开 | 22:56 |
| S070BWX86EP | CDTech 制造商站（`cdtech-page`） | S070BWX86EP | 未知（页面没有价格，只有 Chat Now、Message、Email 三个询问入口；询价不在本节，CP-4） | 未知 | 未知 | 未知 | 页面没有购物功能；经销商或商店的页面：制造商站内检索与网络检索都没有找到（项目组工件目录 `kyto/0.1-e00-t00/sources/cdtech-s070bwx86ep-20261123/ACCESS.tsv`）；2026-12-01 再检索与负责人在浏览器中查找也都没有（`kyto/0.1-e00-t00/sources/cdtech-s070bwx86ep-20261201/ACCESS.tsv`；负责人所存的是规格书，与 `cdtech-s070` 逐字节相同），未取得（负责人第 137 批） | 00:59（2026-11-23）；再查 2026-12-01 |

单价区间（1 件）：E70RF 189.74–220.79 美元，E70RA-FW1700-N 79.35–92.34 美元，E70GA 104.40 美元（DigiKey），ER-TFT6.95-1 19.99 美元；CDTech 未取得。

#### 补充二的停产、限购与运输限制（P29）

只写有出处的项；替代件与生命周期的判断不写（R18）。

| 候选 | 停产与生产期限 | 限购与运输限制 | 出处 |
| --- | --- | --- | --- |
| E70RF-I-MW450-N | 生产期限：无出处；Focus 标 Product Lifecycle Status: Recommended for New Designs；DigiKey 标 Part Status: Active | 不可取消、不可退货（DigiKey）；限购与运输限制：没写 | `e70rf`；`cp2-focus-rf` 第 1/4 页；`cp2-dk-rf` 第 1/3 页 |
| E70RA-FW1700-N | 生产期限：无出处；同上（Recommended for New Designs；Active） | DigiKey 每 30 天限购 100 块（Bulk），不可取消、不可退货；运输限制：没写 | `e70ra-n`；`cp2-focus-ra` 第 1/4 页；`cp2-dk-ra` 第 1/3 页 |
| E70GA-I-MW800-CB | 生产期限：无出处；DigiKey 标 Part Status: Active | 不可取消、不可退货；限购与运输限制：没写 | `e70ga`；`cp2-dk-ga` 第 1/3 页 |
| ER-TFT6.95-1 | 生产期限：无出处（产品页的 Continulty Supply 一栏未展开；规格书是 Preliminary，P02） | 限购与运输限制：没写；规格书的保修为出货起一年，外观缺陷须在出货后 90 天内退回 | `ertft695` p.1、p.20 §7.7；`cp2-bd-695` 第 2/3 页 |
| S070BWX86EP | 生产期限：无出处；产品页没有生命周期的标示 | 限购：渠道未取得（P28），未知；运输限制：没写，规格书 §10.3 只写运输时防摔、防压、防水与防晒 | `cdtech-s070` p.20–21 §10.3；`cdtech-page` |

#### 补充二的样件到位条件（P30）

样件采购都须负责人按 TS-11 授权，写在选型 ADR 中（D5）。建议的数量按 DB20：样件在 Pi 5 与 CM5IO 上分别记录（`koine@69257e89:docs/decisions/0041-kyto-long-term-plan.md:268`；R18）。开箱核对项按 CP-2：型号、数量、外观、随附资料。

| 候选 | 建议数量与理由 | 另需（同在授权之内） | 开箱核对项 | 出处 |
| --- | --- | --- | --- | --- |
| E70RF-I-MW450-N | 2 块：Pi 5 与 CM5IO 各接 1 块，分别记录；两个渠道各有现货 3 块（2026-11-22） | 两块开发板都要转接板（31 针 0.3 mm 的连接器、5.0 V、3.3 V、1.8 V 三轨与两根使能）；转接板属「屏幕与键盘模块原型」，不在本任务，样件到货后要它才能上电；点亮还要面板的初始化取值（P25），资料未取得；向制造商索取要负责人授权（R18，起草不询价、不索样） | 型号（背视图的标签 BL0702417 与 MT YYMMDD 的日期码，读图；型号标签的位置：未注，未知）；数量；外观（偏光片易损，不可按压或刮伤；FPC 在下侧，不得受力；弯到背面出货的 FPC 与连接器）；随附资料：资料没有列出，未知 | `e70rf` p.3 区 B4–B5（背视图）、p.12 §8.1 第 3 条、§8.2 第 5 条；`cp2-focus-rf`；`cp2-dk-rf` |
| E70RA-FW1700-N | 2 块（同上）；两个渠道各有现货 11 块（2026-11-22） | 两块开发板都要转接板与约 9.6 V、540 mA 的恒流背光；初始化取自面板厂代码，B2h 的线数要在开发板上核对（P25） | 型号（背视图的标签 BL0702705，读图）；数量；外观（偏光片；展平出货的 FPC、不锈钢补强与黄色胶带）；随附资料：未知 | `e70ra-n` p.3 区 E2–F5；`cp2-focus-ra`；`cp2-dk-ra` |
| E70GA-I-MW800-CB | 2 块（同上）；DigiKey Marketplace 现货 19（2026-11-22） | 两块开发板都要转接板、约 9 V、330 mA 的恒流背光与 8 针 1.0 mm 的触摸 FPC 的转接（翻盖屏提案 `koine@69257e89:docs/proposals/kyto-screen-clamshell.md:288`）；面板厂的初始化代码未知（P25） | 型号；数量；外观（盖板、两条 FPC）；随附资料：未知。同翻盖屏提案的原生 2（`:361`） | `e70ga` p.3；`cp2-dk-ga` |
| ER-TFT6.95-1 | 2 块（同上）；BuyDisplay 标 In stock（数量未写，2026-11-22） | 两块开发板都要转接板（31 针 0.3 mm 的 ZIF 座、VDD 与 VDDIO 两轨、约 9 V、100–120 mA 的恒流背光与 RESET）；点亮所需的初始化序列与一组视频时序取自制造商演示代码（P11、P25），面板一级的时序范围与 RESET 时序未知，向制造商索取要负责人授权（R18） | 型号；数量；外观（偏光片；弯到背面出货的 FPC 与“高温胶”一块）；随附资料：未知。规格书开头写下单即视为同意它的检验标准（§5 的 AQL 与外观判定），开箱可照 §5 核对 | `ertft695` p.1 Attention C、p.6 背视图、p.10–p.15 §5；`cp2-bd-695` |
| S070BWX86EP | 2 块（同上）；渠道未取得（P28），向制造商询价或索样要负责人授权（R18，起草不询价、不索样） | 两块开发板都要转接板（31 针 0.3 mm 的 FFC、VDD 与 VDDIO 两轨、约 9.6 V、300 mA 的恒流背光与 RESET）；点亮还要面板的初始化代码（P25），资料未公开 | 型号（背视图的两枚标签：一枚为 S070BWX86EP 与 YYYYMMDD，另一枚为编号与 YYYYMMDD (BL)，读图）；数量；外观（偏光片软、易刮伤，显示面不可施加过大的力，§10.1）；随附资料：未知 | `cdtech-s070` p.18 背视图、p.20 §10.1；`cdtech-page` |

两族的选型 ADR 都选 E70GA 时（ADR-0061 决策 2 允许两族选同一块面板），翻盖的样件可以与本节合并采购，数量由两份 ADR 定（起草的判断；复核条件 `koine@69257e89:docs/decisions/0061-kyto-landscape-screen-range.md:87`）。ER-TFT6.95-1 是 6.95″，不在翻盖的范围内，没有这一条。

#### 补充二的结构配合项（P31）

供横握形态提案 `kyto/0.1/M00/T01` 取作输入（R19）。只写标称值与出处，不写实测值；屏幕窗口的设计开孔与开孔后的可见区归 kyto 目标全集 0.3 的 S07，整机中的安装方向归 `kyto/0.1/M00/T01`，都不在本表（R05）。按负责人第 108 批，无触摸的四型为基本型，规格书只列带触摸一型的 E70GA 照列。

| 项 | E70RF-I-MW450-N | E70RA-FW1700-N | E70GA-I-MW800-CB | ER-TFT6.95-1 | S070BWX86EP |
| --- | --- | --- | --- | --- | --- |
| 外形 | 背光框 98.70 ± 0.20 × 160.80 ± 0.20 mm（竖放；横用 160.80 × 98.70）；偏光片 96.50 ± 0.10 × 155.18 ± 0.10 mm（`e70rf` p.1、p.2、p.3 区 A2–C3） | 背光框（含前框）165 ± 0.2 × 100 ± 0.2 mm；偏光片 156 × 88.5 mm（`e70ra-n` p.1、p.2、p.3 区 A1–D5） | 164.90 × 100.00 mm（`e70ga` p.1、p.2、p.3） | 94.90 ± 0.2 × 162.45 ± 0.2 mm（竖放，含弯到背面的 FPC；横用 162.45 × 94.90）（`ertft695` p.5 §2.2、p.6） | 107.98 ± 0.15 × 163.80 ± 0.15 mm（LCM OD，竖放，FPC 已弯到背面；横用 163.80 × 107.98）；偏光片 96.20 ± 0.2 × 153.20 ± 0.2 mm（`cdtech-s070` p.4、p.18） |
| 四边余量与面板总厚 | 见[补充二的四边余量与面板总厚](#补充二的四边余量与面板总厚p05p31)：2.10 / 2.10 / 2.10 / 7.50 mm；1.96 mm | 3.52 / 7.27 / 4.68 / 9.40 mm；5.8 mm | 3.77 / 6.92 / 5.26 / 8.82 mm；7.975 mm | 2.81 / 2.81 / 2.73 / 7.35 mm；2.50 mm | 9.85 / 3.93 / 3.90 / 9.18 mm；4.05 mm |
| 安装方式 | 图纸没有安装孔或安装耳，未知；规格书只写装配时要固定牢、不得翘曲或扭转（`e70rf` p.3；p.12 §8.1 第 1 条） | 图纸没有安装孔或安装耳，未知；侧视图画出前框（Up Bezel）（`e70ra-n` p.3） | 图纸没有安装孔、安装耳或支柱，未知（`e70ga` p.3；同翻盖屏提案 `koine@69257e89:docs/proposals/kyto-screen-clamshell.md:373`） | 图纸没有安装孔或安装耳，未知；通用注意事项另写用安装孔固定、不得翘曲或扭转（两值并存，`ertft695` p.6、p.16 §6.1） | 图纸没有安装孔或安装耳，未知；背面为 0.5 厚的铝框（读图，`cdtech-s070` p.18） |
| FPC 与连接器的位置 | FPC 从下沿（短边）引出后弯到背面出货；背面 FPC 上的插入式连接器标 FH26-31S-0.3HW(0.5)，插入方向朝上，连接器距背视图右缘 49.34 ± 0.50 mm，连接器一侧距背光框下沿 29.80 ± 0.80 mm；FPC 背面一段宽 (72.95)（读图，`e70rf` p.3 区 B4–C5） | FPC 从下沿（长边）居中偏左引出，中心距左缘 (80.62)；自背光框下沿到 FPC 端部 64.13 ± 0.5 mm；端部宽 15.5 ± 0.1，30 针，P0.5 × (30 − 1) = 14.5，触点长 3.5 ± 0.3；元件区距左缘 44.25 ± 0.5（读图，`e70ra-n` p.3 区 B4–D5、区 E4–F5） | 两条 FPC 都从外形下沿（长边）引出，触摸 FPC 在显示 FPC 的右侧（正视）（`e70ga` p.3；同翻盖屏提案 `:374`） | FPC 从下沿（短边）弯到背面出货；背面 FPC 端为 31 个两排交错的焊盘（奇数 1–31 一排、偶数 2–30 一排），背视图标两个定位尺寸：焊盘距 FPC 一侧的外形边 9.72 ± 0.5 mm、焊盘中线距一条长边 15.30 ± 0.5 mm（读图，`ertft695` p.6 背视图） | FPC 从下沿（短边）弯到背面出货；背面 FPC 上的连接器为 FH26-31S-0.3SHW（图纸标题栏与产品页），背视图标连接器距一条长边 40.23 ± 0.7 mm，FPC 在背面占下沿起 19.40 ± 0.7 mm 的一段；FPC 上另有元件区与 K、A 两个焊点（读图，`cdtech-s070` p.18 背视图；`cdtech-page`） |
| 弯折要求 | 出货时已弯到背面，弯折处伸出背光框下沿 1.00 Max；允许的弯折半径与次数：未知；FPC 在下侧，不得受力（`e70rf` p.3 区 C5；p.12 §8.2 第 5 条） | 展平出货；弯折半径与次数：未知；FPC 在下侧，不得受力（`e70ra-n` p.3；p.15 §7.2 第 5 条） | 未知（规格书未写） | 出货时已弯到背面（外形已含）；弯折半径与次数：未知；不得强拉或弯折排线（`ertft695` p.5 §2.2、p.16 §6.1） | 出货时已弯到背面，弯折处伸出外形下沿 1.0 Max；允许的弯折半径与次数：未知（`cdtech-s070` p.18） |
| 所需空间 | 外形与厚度见上；下沿另加 1.00 的弯折与背面的 FPC、元件区与连接器（高度未知）；载板一侧要 31 针 0.3 mm 的 FFC | 外形与厚度见上；下沿另加 FPC 与载板上的 30 针 0.5 mm 座；FPC 上的元件 2 Max | 外形与厚度见上；下沿另加两条 FPC 与载板上的 30 针 0.5 mm、8 针 1.0 mm 两个座 | 外形与厚度见上（FPC 已在外形内）；背面 FPC 上的元件高出本体，高度未注（读图）；载板一侧要 31 针 0.3 mm 的 ZIF 座（`ercon31` 的 FH35C-31S-0.3SHW(50)，宽 10.9 mm、高 0.9 ± 0.1 mm，P24） | 外形与厚度见上；下沿另加 1.0 的弯折；背面 FPC 一端另注 1.85 Max（元件高度 + FPC + 钢片补强，是否在 4.05 之内未知）；载板一侧要 31 针 0.3 mm 的 FFC |
| 屏幕窗口开孔的输入 | AA 94.50 × 151.20；LCD V.A 95.30 × 152.00；偏光片 96.50 × 155.18；图注：机壳上盖的开孔至少比偏光片小 0.3 mm，LCD V.A 为推荐的盖板开孔（`e70rf` p.3 区 A3–A5） | AA 154.21 × 85.92；LCD V.A 155.41 × 87.12；偏光片 156 × 88.5（`e70ra-n` p.3） | AA 154.21 × 85.92；触摸可视区 155.08 × 86.92（`e70ga` p.2、p.3） | AA 89.28 × 152.37；V.A 90.28 × 153.37（短边方向可视区的偏置两值并存，P05）（`ertft695` p.5、p.6） | AA 94.20 × 150.72；偏光片 96.20 × 153.20（`cdtech-s070` p.18） |
| 图注与公差 | General Tol ±0.3；图框写不得量图（DO NOT SCALE OFF THIS DRAWING），以 PDF 图纸为母版（`e70rf` p.3 区 D3–D5） | 未注公差 X.X ± 0.3、X.XX ± 0.2（`e70ra-n` p.3 区 F6–F7，读图） | 一般公差 ±0.3，不得量图（`e70ga` p.3） | 标题栏写 DO NOT SCALE THIS DRAWING、SCALE N.T.S.；GENERAL TOL. 一栏空白（读图，`ertft695` p.6） | 未注公差 ±0.3；比例 1:1；第三角投影（标题栏，读图，`cdtech-s070` p.18） |

#### 补充二的面板座与信号组（P32）

只写连接器的型号或类型、针数与资料列出的信号组，不写逐针表（R10）。

| 候选 | 座 | 信号组 | 出处 |
| --- | --- | --- | --- |
| E70RF-I-MW450-N | 31 针；背面 FPC 上的插入式连接器标 FH26-31S-0.3HW(0.5)（读图）；规格书另写推荐 FH12-20S-0.5SH(55)（两值并存） | VLED（VDD）四针；地；LED_EN（兼 PWM 输入）；NC；MIPI D0–D3 与时钟；XRES（低有效）；TE；VDDp 两针（电源 IC）；DCDC_EN；IOVCC。没有 I²C、SPI、扫描方向或 ID 脚 | `e70rf` p.3 区 A6–B6（引脚表）、区 B5；p.5 §3.1 |
| E70RA-FW1700-N | 30 针 0.5 mm FPC（读图）；推荐连接器：未写 | 背光 LEDK、LEDA；VDD(1.8V)；VDD(3.3V)；U/D、L/R；RESET（低有效）；STBYB；MIPI D0–D3 与时钟；地；NC。没有 TE，没有 I²C 或 SPI | `e70ra-n` p.3 区 G2–G6、区 B5–C5；p.5 §3.1 |
| E70GA-I-MW800-CB | 显示：30 针 0.5 mm FPC，推荐连接器印作 FH12S-30S-0. SH(55)；触摸：8 针 1.0 mm FPC | 显示：同 E70RA-FW1700-N；触摸：GND、NC、VDD、SCL、SDA、INT、RST | `e70ga` p.3、p.5 §3.1、p.6 §3.2；同翻盖屏提案 `koine@69257e89:docs/proposals/kyto-screen-clamshell.md:386` |
| ER-TFT6.95-1 | 31 针 FPC（背面 FPC 端两排交错的焊盘，读图；规格表写 Display Connector: FPC-Connector）；规格书没写针距与推荐连接器；产品页所链的连接器资料为 0.3 mm 的 ZIF 座，31 针一型 FH35C-31S-0.3SHW(50)（读法：作推荐连接器） | LEDA 三针；NC；LEDK 四针（印作 LEK）；地（第 9、10 脚印作 DNS，说明为 Power Ground）；MIPI D0–D3 与时钟，各对之间为地；NC；RESET；VDDIO；VDD 两针。没有 TE、I²C、SPI、扫描方向或 ID 脚 | `ertft695` p.5 §2.1、p.6 背视图、p.8 §4.1；`ercon31` p.1、p.4；`cp2-bd-695` 第 2/3 页 |
| S070BWX86EP | 31 针；背面 FPC 上的连接器 FH26-31S-0.3SHW（图纸标题栏与产品页；产品页另写 FPC: 31PIN with 0.3 pitch） | LED+ 三针；第 4 脚 LED-PWM（NC；图纸写 LEDPWM，两值并存）；LED- 四针；地；MIPI D0–D3 与时钟，各对之间为地；ID（NC）；RESET；VDDIO（1.8 V）；VDD 三针。没有 TE、I²C、SPI 或扫描方向脚 | `cdtech-s070` p.5、p.18 引脚表与标题栏；`cdtech-page` |

#### 补充二的 krepi 配合项（P33）

引用 P19–P27，不另写（R19）：

| 项 | E70RF-I-MW450-N | E70RA-FW1700-N | E70GA-I-MW800-CB | ER-TFT6.95-1 | S070BWX86EP |
| --- | --- | --- | --- | --- | --- |
| 接口（P19） | RP1 的 DSI，4 线 | RP1 的 DSI，4 线 | RP1 的 DSI，4 线 | RP1 的 DSI，4 线 | RP1 的 DSI，4 线 |
| 端口与总线（P20、P21） | 推荐 MIPI0；不用 I²C | 推荐 MIPI0；不用 I²C | 推荐 MIPI0；触摸用 I²C | 推荐 MIPI0；不用 I²C | 推荐 MIPI0；不用 I²C |
| 对外接显示（P23） | 两路 HDMI 都在 | 两路 HDMI 都在 | 两路 HDMI 都在 | 两路 HDMI 都在 | 两路 HDMI 都在 |
| 驱动与固件（P25） | DSI 主机与 D-PHY，每线约 938 Mbit/s；控制器时序公开（印保密字样），面板的初始化取值未知；XRES、DCDC_EN、LED_EN 三根 GPIO | DSI 主机与 D-PHY，每线 340 Mbit/s；面板厂的初始化代码与控制器时序（印保密字样）；B2h 的线数要核对；RESET、STBYB 两根 GPIO；背光由载板的 LED 驱动器 | DSI 主机与 D-PHY；控制器的时序与寄存器（印保密字样），初始化取值未知；另有触摸 GT911（1.0 不接） | DSI 主机与 D-PHY；初始化序列与一组视频时序取自制造商演示代码（经 SSD2828），面板一级的时序范围未知；RESET 一根 GPIO；背光由载板的 LED 驱动器 | DSI 主机与 D-PHY，每线 ≥ 385 Mbit/s（规格书的下限）；面板的初始化代码未知；RESET 一根 GPIO；背光由载板的 LED 驱动器 |
| 旋转（P07、P27） | 横用要 90° 或 270°，由 kosmo 合成 | 横用不旋转 | 横用不旋转 | 横用要 90° 或 270°，由 kosmo 合成 | 横用要 90° 或 270°，由 kosmo 合成 |
| 与开发显示（P26） | 不同路 | 不同路 | 不同路 | 不同路 | 不同路 |

### 补充二内的比较

起草建议，供 D5 取舍（CP-4），不是决定；原提案的[推荐默认](#推荐默认)与补充一的起草建议不因本节而改，D5 的选型 ADR 在三份的全部候选中选定。按负责人的目标比较：屏幕黑边一定要小、尽量 16:9（第 104 批）；16:9 优先，可取接近的比例（第 105 批）；按无触摸的薄面板画，触摸作变体（第 108 批）；另比资料是否公开（点亮所需的时序与初始化序列）与 CP-2。

| 维度 | E70RF-I-MW450-N | E70RA-FW1700-N | E70GA-I-MW800-CB | ER-TFT6.95-1 | S070BWX86EP |
| --- | --- | --- | --- | --- | --- |
| 黑边（横用：上、下两条长边；左、右两条短边，P05） | 长边 2.10、2.10；短边 2.10、7.50（FPC） | 长边 4.68、9.40（FPC）；短边 3.52、7.27 | 长边 5.26、8.82（FPC）；短边 3.77、6.92 | 长边 2.81、2.81；短边 2.73、7.35（FPC） | 长边 9.85、3.93；短边 3.90、9.18（FPC） |
| 面板总厚（P31） | 1.96 mm | 5.8 mm | 7.975 mm | 2.50 mm | 4.05 mm |
| 比例（P05、P06） | 16:10（1200 × 1920） | 1024 × 600；有效显示区长宽比约 1.79 | 同 E70RA-FW1700-N | 600 × 1024，横用 1024 × 600；有效显示区长宽比约 1.71 | 16:10（800 × 1280） |
| 点亮所需的面板资料是否公开（P11、P25） | 部分：控制器的时序表公开（印保密字样）；面板的初始化取值（GOA 设定）未知 | 是：面板厂的 2 线与 4 线代码（含时序）与控制器的时序表（印保密字样）；4 线代码写入的 B2h 值与线数不合，要在开发板上核对 | 部分：控制器的时序表与寄存器公开（印保密字样）；面板厂的初始化代码未知 | 部分：制造商演示代码给出完整的初始化序列与演示板的一组视频时序（经 SSD2828 桥接）；控制器没有时序表，面板一级的时序范围、DSI 包类型与 RESET 时序未知 | 部分：规格书有视频模式时序的最小值（HACT 两值）与上电、复位时序；面板的初始化代码未公开 |
| 规格书的版本（P02） | 图纸修订栏 Rev. 1.0 First | 图纸修订栏 V0 First Issue | 图纸修订栏 Rev. 1.0 First | Rev 1.0 Preliminary Release | Rev 1.0（2021/3/19；多处 TBD） |
| 触摸（P15） | 无 | 无 | 有（规格书只列带触摸的一型） | 无（触摸型尚在开发） | 无 |
| 标称功耗（P17，计算） | 约 1.83 W | 约 5.65 W | 约 3.45 W | 未知（背光约 0.90 W，逻辑电流未写） | 约 3.14 W |
| CP-2（P28，2026-11-22） | Focus 与 DigiKey 各 3 块；1 件 189.74–220.79 美元 | Focus 与 DigiKey 各 11 块；1 件 79.35–92.34 美元；DigiKey 每 30 天限购 100 | DigiKey 19 块；1 件 104.40 美元 | BuyDisplay 标 In stock（数量未写）；1 件 19.99 美元 | 未取得（2026-11-23；2026-12-01 再检索与负责人查找也没有，P28）：制造商产品页没有价格与库存，没有查到经销商或商店 |

- **比例。** 7.0″ 的 16:9 有效显示区约为 154.97 × 87.17 mm，16:10 约为 150.77 × 94.23 mm（计算：7.0 × 25.4 × 16 / √(16² + 9²) 等）。E70RA-FW1700-N 与 E70GA 的 154.21 × 85.92 mm 按物理尺寸接近 16:9，像素为 1024 × 600，像素不是正方形（P06）；ER-TFT6.95-1 横用 152.37 × 89.28 mm，长宽比约 1.71，在 16:10 的 1.60 与 16:9 的 1.78 之间，像素为正方形（计算，P05、P06）；E70RF 的 151.20 × 94.50 mm 与 CDTech 的 150.72 × 94.20 mm 是 16:10。所查的范围内没有通过筛选、像素为 16:9 的原生 DSI 裸面板（唯一的 720 × 1280 件是带控制板的 Raspberry Pi Touch Display 2，见[所查的范围](#补充二所查的范围与不取的件)），所以照负责人第 105 批列接近的比例，五者都读作“接近的比例”；E70RF 与 CDTech 是 16:10，取它们的理由见各自的“取它的理由”。
- **与补充一的 6.0″ 候选相比（计算，横用；补充一的值取自[补充一的四边余量与面板总厚](#补充一的四边余量与面板总厚p05p31)与各候选的 P06）。** 屏区之差为本节减补充一；黑边之和指外形减有效显示区，即上下两条长边之和与左右两条短边之和（补充一：Focus -N 7.00 与 11.55，Reshine 2.20 与 6.35，DisplayModule 1.81 与 5.785 mm；本节：E70RF 4.20 与 9.60，E70RA-FW1700-N 14.08 与 10.79，E70GA 14.08 与 10.69，ER-TFT6.95-1 5.62 与 10.08，CDTech 13.78 与 13.08 mm）。

| 本节的候选 | 对照（补充一） | 屏区宽、高之差（mm） | 黑边之和的差：长边、短边（mm） | 总厚之差（mm） | 像素密度之差（ppi） |
| --- | --- | --- | --- | --- | --- |
| E70RF（151.20 × 94.50，322.5 ppi） | Focus E60RA-I-MW560-N（136.08 × 68.04，268.8 ppi，2.35 mm） | +15.12、+26.46 | −2.80、−1.95 | −0.39 | +53.7 |
| E70RF | Reshine RXL060087-A（136.08 × 68.04，268.8 ppi，1.51 mm） | +15.12、+26.46 | +2.00、+3.25 | +0.45 | +53.7 |
| E70RF | DisplayModule DMKDO06001BCA（136.512 × 68.256，401.9 ppi，0.78 mm） | +14.688、+26.244 | +2.39、+3.815 | +1.18 | −79.4 |
| E70RA-FW1700-N（154.21 × 85.92，169.5 ppi） | Focus E60RA-I-MW560-N | +18.13、+17.88 | +7.08、−0.76 | +3.45 | −99.3 |
| E70RA-FW1700-N | Reshine RXL060087-A | +18.13、+17.88 | +11.88、+4.44 | +4.29 | −99.3 |
| E70RA-FW1700-N | DisplayModule DMKDO06001BCA | +17.698、+17.664 | +12.27、+5.005 | +5.02 | −232.4 |
| E70GA（154.21 × 85.92，169.5 ppi） | Focus E60RA-I-MW560-N | +18.13、+17.88 | +7.08、−0.86 | +5.625 | −99.3 |
| E70GA | Reshine RXL060087-A | +18.13、+17.88 | +11.88、+4.34 | +6.465 | −99.3 |
| E70GA | DisplayModule DMKDO06001BCA | +17.698、+17.664 | +12.27、+4.905 | +7.195 | −232.4 |
| ER-TFT6.95-1（152.37 × 89.28，170.7 ppi） | Focus E60RA-I-MW560-N | +16.29、+21.24 | −1.38、−1.47 | +0.15 | −98.1 |
| ER-TFT6.95-1 | Reshine RXL060087-A | +16.29、+21.24 | +3.42、+3.73 | +0.99 | −98.1 |
| ER-TFT6.95-1 | DisplayModule DMKDO06001BCA | +15.858、+21.024 | +3.81、+4.295 | +1.72 | −231.2 |
| CDTech S070BWX86EP（150.72 × 94.20，215.7 ppi） | Focus E60RA-I-MW560-N | +14.64、+26.16 | +6.78、+1.53 | +1.70 | −53.1 |
| CDTech S070BWX86EP | Reshine RXL060087-A | +14.64、+26.16 | +11.58、+6.73 | +2.54 | −53.1 |
| CDTech S070BWX86EP | DisplayModule DMKDO06001BCA | +14.208、+25.944 | +11.97、+7.295 | +3.27 | −186.2 |

- **起草建议：本档取 Focus E70RA-FW1700-N（负责人第 123 批）。** 理由：① 有面板厂公开的初始化代码（含视频时序），控制器的输入时序表也公开、可以引用（负责人第 120 批），初始化与时序都出自面板资料、直接写给 MIPI 主机，凭公开资料可以在开发板上写出点亮所需的设定（P11、P25）；补充一按负责人第 116 批取能凭公开资料点亮的一个，本节照同一取法。② 无触摸，合第 108 批的基本型（P15）。③ 原生横屏 1024 × 600，横用不需要 kosmo 旋转（P07）；每帧像素约为 E70RF 的 0.27 倍（计算，P06）。④ Focus 自营商店与 DigiKey 都有现货（各 11 块），1 件 79.35–92.34 美元（P28）。代价：总厚 5.8 mm（含前框），比 ER-TFT6.95-1 厚 3.30 mm、比 E70RF 厚 3.84 mm、比 CDTech 厚 1.75 mm（计算，P31）；横用的黑边之和长边 14.08 mm，与 E70GA 同为五者中最宽，短边 10.79 mm，仅次于 CDTech 的 13.08 mm，与第 104 批“黑边一定要小”差得多（P05）；背光约 5.18 W，合计约 5.65 W，五者中最高，约为 E70RF 的 3.1 倍（计算，P17），发热与续航要由形态与电源两项核对；4 线代码写入的 B2h 值按控制器手册是 2 线，要在开发板上核对（P25）；DigiKey 每 30 天限购 100 块；生产期限无出处（P29）。
- **改选的条件（①–③ 照第 123 批；③ 的后一句与 ④ 为起草的判断）。** ① 改选 EastRising ER-TFT6.95-1：取得它的初始化序列与时序。负责人 2026-11-23 存了制造商演示代码（第 123 批），其中有一份完整的初始化序列与演示板的一组视频时序（P11、P25）；但这组时序是经 SSD2828 桥接的演示板设定，控制器没有时序表，面板一级的时序范围、DSI 包类型与 RESET 时序仍未知，规格书仍是 Preliminary 一版（P02）。负责人第 126 批读作部分满足（初始化已取得，时序只是演示板的设定），起草建议不改；改选还要面板一级的时序表、DSI 包类型与 RESET 时序。它在第 104、108 批的目标上只次于 E70RF（黑边之和 5.62 与 10.08 mm、总厚 2.50 mm、无触摸），背光约 0.90 W，1 件单价约为 E70RA-FW1700-N 的四分之一（计算：19.99 / 79.35 ≈ 0.25）；代价是 1024 × 600 的竖屏要 kosmo 旋转（P07、P27）、逻辑电流未知（P17）、不能与翻盖共用。② 改选 E70RF：取得面板的初始化取值（GOA 设定）之后。它最合第 104、108 批（黑边与厚度五者最小，无触摸，功耗约 1.83 W）；代价是 16:10、1200 × 1920 竖屏要 kosmo 旋转（P07、P27），每帧像素是 1024 × 600 的 3.75 倍，由 CPU 软件渲染（ADR-0049 决策 3，不写渲染性能），1 件单价在已知的单价中最高，两个渠道各只 3 块。③ 改选 E70GA：两族的选型 ADR 决定共用一块屏（ADR-0061 `:73`），且横握接受带触摸、总厚 7.975 mm 的一型时；取得经销商页上 E70GA-I-MW1000-N 的制造商资料时（它有无触摸、与 E70GA-I-MW800-CB 是否同一面板：未知），重看厚度与触摸的代价。④ 改选 CDTech S070BWX86EP：取得它的渠道（单价与库存）与面板的初始化代码之后。它的驱动 IC 与补充一的两个候选相同（P13），厚 4.05 mm，在五者中居中（P31）；代价是横用的黑边之和两边合计五者中最大（P05）、工作温度上限 +60 °C（P18）、16:10 竖屏要 kosmo 旋转（P07、P27）。向制造商索取资料或询价都要负责人授权（R18，起草不询价、不索样）。
- **与补充一的关系（起草的判断）。** 本节五个候选的屏区都比补充一大（宽多 14–18 mm，高多 18–26 mm），三个 1024 × 600 一类的候选的像素密度约为补充一 Focus 与 Reshine 的 0.63 倍，CDTech 约为 0.80 倍（169.5 / 268.8、170.7 / 268.8、215.7 / 268.8，计算）；整机给屏的边框余量与宽度由形态任务比较（ADR-0061 `:75`）。
- **受影响的判据**：D5（选定的候选与样件清单）；D3 的 P28、P30（渠道与样件数量）与 P31（`kyto/0.1/M00/T01` 的输入）；D6 中 Product screen 一行的横握部分。

### 补充二的出处

本地副本都在项目组工件目录下，按下载批次各放一个目录，未执行：本节新下的在 `kyto/0.1-e00-t00/sources/` 下，各目录有 `ACCESS.tsv` 与 `SHA256SUMS`；沿用翻盖屏任务的在 `kyto/0.1-e00-t03/sources/` 下，SHA-256 于 2026-11-22 复算（`cdtech-s070` 于 2026-11-23 再复算），与各目录的 `SHA256SUMS` 相同；负责人所存的目录 `kyto/0.1-e00-t00/sources/cp2-owner-screen-20261123/` 没有这两种文件，下表即其清单，SHA-256 于 2026-11-23 计算；该目录另有负责人 2026-12-01（23:07）存的 `S070BWX86EP-V1.0-SPEC.pdf`，与 `cdtech-s070` 逐字节相同（SHA-256 `aa067bcee75e6577e0b9a37f11a6151e3e346a6818bb4a01fb75910c3d81987e`，2026-12-01 计算，见 `cdtech-s070bwx86ep-20261201/ACCESS.tsv`），不另作 id，不列入下表。负责人所存的演示代码由会话解压到 `kyto/0.1-e00-t00/sources/eastrising-er-tft6.95-1-demo-20261123/`（只当资料读，不执行、不编译；该目录有 `ACCESS.tsv` 与 `SHA256SUMS`）。查询日期按 America/Los_Angeles，括注的时刻为 PST。`gt911`、`cat-unisystem-1`、`cat-unisystem-2`、`cat-buydisplay` 沿用[补充一的出处](#补充一的出处)的同一 id 与同一文件，不另列。

#### 补充二的候选资料

| id | 类别 | 标题与文档号或版本 | 链接 | 查询日期 | 本地副本 | SHA-256 |
| --- | --- | --- | --- | --- | --- | --- |
| `e70rf` | 制造商 | Focus LCDs，TFT Display Module Part Number E70RF-I-MW450-N（规格书，12 页；页脚印的页码与 PDF 页号相同）；图纸修订栏 Rev. 1.0 First 2023.09.22，PDF 元数据修改 2024-03-01；与翻盖屏任务 2026-11-18 所下的副本逐字节相同；`cp2-focus-rf` 所链的 https://focuslcds.com/wp-content/uploads/2025/09/E70RF-I-MW450-N_Spec.pdf 于 2026-11-23（00:12）另下一份，也逐字节相同（`kyto/0.1-e00-t00/sources/focuslcds-e70-pages-20261123/`） | https://focuslcds.com/wp-content/uploads/Specs/E70RF-I-MW450-N_Spec.pdf | 2026-11-22（23:05） | `kyto/0.1-e00-t00/sources/focuslcds-e70-20261122/E70RF-I-MW450-N_Spec.pdf` | `16bb12710ed8bd68baf463e29923d6f55e7b1b6cdb94036cc0e07f46f29b4d49` |
| `e70ra-n` | 制造商 | Focus LCDs，TFT Display Module Part Number E70RA-FW1700-N（规格书，15 页；页码同上）；图纸修订栏 V0 First Issue 2019.11.01，PDF 元数据修改 2021-08-04；与翻盖屏任务的副本逐字节相同；`cp2-focus-ra` 所链的 https://focuslcds.com/wp-content/uploads/2025/08/E70RA-FW1700-N_Spec.pdf 于 2026-11-23（00:12）另下一份，也逐字节相同 | https://focuslcds.com/wp-content/uploads/Specs/E70RA-FW1700-N_Spec.pdf | 2026-11-22（23:05） | `kyto/0.1-e00-t00/sources/focuslcds-e70-20261122/E70RA-FW1700-N_Spec.pdf` | `7765ef8bd8ef0e3b30f61132c554c487fc712bac471453ccce167c8b8bd8c185` |
| `e70ga` | 制造商 | Focus LCDs，TFT Display Module Part Number E70GA-I-MW800-CB（规格书，15 页；p.5 的页脚没有印页码，按 PDF 第 5 页记）；图纸修订栏 Rev. 1.0 / First / 2025.03.24；与翻盖屏提案的 `focus-e70ga` 逐字节相同 | https://focuslcds.com/wp-content/uploads/Specs/E70GA-I-MW800-CB_Spec.pdf | 2026-11-22（23:05） | `kyto/0.1-e00-t00/sources/focuslcds-e70-20261122/E70GA-I-MW800-CB_Spec.pdf` | `4eff08b5d8be939535255db27d4ba8c5a9a5012b5d7798d4f07d66f6cd69d7fc` |
| `ra-init-4` | 制造商（面板厂的初始化代码） | E70RA-FW1700-N 4 Lane MIPI Code，纯文本 43 行（CRLF），没有版本字段；行号按文件中的行；`cp2-focus-ra` 所链 | https://focuslcds.com/wp-content/uploads/2025/09/E70RA-FW1700-N-4-lane-MIPI.txt | 2026-11-23（00:12） | `kyto/0.1-e00-t00/sources/focuslcds-e70-pages-20261123/E70RA-FW1700-N-4-lane-MIPI.txt` | `25a80cb387fcf2bcc09e728e311d1977d15c8e2c4d3a9f5d8b91e2be6cf80d37` |
| `ra-init-2` | 制造商（同上） | E70RA-FW1700-N 2 Lane MIPI Code，纯文本 43 行（CRLF），没有版本字段；与 `ra-init-4` 只有第 21、22 行（两个时钟）不同；`cp2-focus-ra` 所链 | https://focuslcds.com/wp-content/uploads/2025/09/E70RA-FW1700-N-2-lane-MIPI.txt | 2026-11-23（00:12） | `kyto/0.1-e00-t00/sources/focuslcds-e70-pages-20261123/E70RA-FW1700-N-2-lane-MIPI.txt` | `ab0a5e9f3a2c3458e0127817a83bf307c6c2f5fe27da81558b0494a9fb381844` |
| `ek79007ad2` | 制造商（控制器，fitipower integrated technology Inc.） | EK79007AD2，1536-Output Source Driver with TCON, MIPI Interface，74 页，页码与 PDF 页号相同；每页有 “FITIPOWER CONFIDENTIAL NO DISCLOSURE” 水印；Rev. 1.7（2019/04/08，§17 p.73）。`cp2-focus-ra` 所链（列作 EK79007AD2 Specification Sheet），也是 `e70ga` p.12 的链接注释所指（同页印出的文字为 EK79007AD3.pdf），不需账户；`e70ra-n` 没有指向它；引用照负责人第 120 批 | https://focuslcds.com/wp-content/uploads/Drivers/EK79007AD2.pdf | 2026-11-22（23:05） | `kyto/0.1-e00-t00/sources/focuslcds-e70-20261122/EK79007AD2.pdf` | `8c77c5e559c9d5b74fb9a6a5225acbc441d56f3ebfba59a718c1b0315eec41a5` |
| `ek73217a` | 制造商（栅极驱动，fitipower） | EK73217A，1200/1152/1080/960-Output TFT LCD Gate Driver，26 页；页脚印的页码 = PDF 页号 − 1（封面印 0）；Rev. 1.0（2012/11/07）；没有保密字样；`cp2-focus-ra` 所链 | https://focuslcds.com/wp-content/uploads/Drivers/EK73217A.pdf | 2026-11-23（00:12） | `kyto/0.1-e00-t00/sources/focuslcds-e70-pages-20261123/EK73217A.pdf` | `0f96a8e7c07e26070e4901bce1c7381111e9f5296c84976501b875a3a88f9aa4` |
| `ek79007ad3` | 制造商（控制器，fitipower） | EK79007AD3 Data Sheet，74 页，页码与 PDF 页号相同；每页印 “FITIPOWER CONFIDENTIAL NO DISCLOSURE”；Rev. 1.0（2020/07/22）；翻盖屏提案的同一 id 与同一文件，`e70ga` p.12 印出的链接；引用照负责人第 120 批 | https://focuslcds.com/wp-content/uploads/Drivers/EK79007AD3.pdf | 2026-11-18（翻盖屏任务所下）；2026-11-22 复算 | `kyto/0.1-e00-t03/sources/focuslcds-ek79007ad3/EK79007AD3.pdf` | `412b970fcec4ca898bf27857c1ee84476ea7b8f039b3d122a7011fa8c3fadd23` |
| `hx8279d` | 制造商（控制器，Himax） | HX8279-D 1803 CH TFT LCD Source Driver with MIPI TCON，DOC No. HX8279-D-DS，Version 03（August 2016；修订记录 p.2：01 为 2016/05/09，03 为 2016/08/29）；133 页，页脚印 -P.n-，与 PDF 页号相同；PDF 标题 Microsoft Word - HX8279-D_DS_v03；每页页脚印 Himax Confidential 与不得散布、复制或披露的声明，并有 Himax Confidential 与 Do Not Copy 两行的斜置水印（读图）。`cp2-focus-rf` 所链（列作 HX8279-D Specification Sheet），不需账户；引用照负责人第 123 批 | https://focuslcds.com/wp-content/uploads/Drivers/HX8279-D.pdf | 2026-11-23（00:12） | `kyto/0.1-e00-t00/sources/focuslcds-e70-pages-20261123/HX8279-D.pdf` | `61da5becf1f45f4dae4485cb1e57f1d19224842f6a922d9e0ee9ce6bb0d73250` |
| `hx8282` | 制造商（只用于说明 `e70rf` §6 的链接所指，不作参数出处） | HX8282-A01，1536CH TFT LCD Source Driver with LVDS TCON，69 页；DOC No. HX8282-A01-DS，Version 03，February 2012 | `e70rf` p.11 所链的 https://focuslcds.com/wp-content/uploads/Drivers/HX8279-D_DS_v03.pdf ，2026-11-22 经 301 跳转到 https://focuslcds.com/wp-content/uploads/Drivers/HX8282.pdf | 2026-11-22（23:05） | `kyto/0.1-e00-t00/sources/focuslcds-e70-20261122/HX8279-D_DS_v03-redirected.pdf` | `5d5a91490a3d2f4d96d21434fb2cf19de402d66807a9f958ee43dd658ee68e16` |
| `ertft695` | 制造商 | Eastrising Technology Co., Limited，ER-TFT6.95-1 TFT LCD Display Datasheet，22 页（页脚 Page n of 22，与 PDF 页号相同）；REV 1.0 Preliminary Release，Dec-12-2025；图纸 REV. A0，Dec-15-2025；PDF 元数据创建 2025-12-15、修改 2025-12-16。`cp2-bd-695` 所链（列作 ER-TFT6.95-1_Datasheet）；本机请求返回 403，负责人 2026-11-22 在浏览器下载（第 120 批） | https://www.buydisplay.com/download/manual/ER-TFT6.95-1_Datasheet.pdf | 2026-11-22（23:55，文件时间） | `kyto/0.1-e00-t00/sources/cp2-owner-screen-20261123/ER-TFT6.95-1_Datasheet.pdf` | `a6e415d5aa9c9a90aca82bafc7a241079006ce058d7d7d9f06f8ae7323a9cb7b` |
| `jd9365` | 制造商（控制器，JADARD） | JD9365DA-H3 User Guide，Preliminary Version 0.00，2020/8/27；177 页，页脚印 P-n，与 PDF 页号相同；封面印 Confidential 与 Copyright © JADARD；只有寄存器说明与 OTP 编程，没有时序表与电气特性。`cp2-bd-695` 所链（列作 Controller JD9365_Datasheet，Aug-27-2020）；本机请求返回 403，负责人 2026-11-22 在浏览器下载（第 120 批）；引用照负责人第 121 批 | https://www.buydisplay.com/download/ic/JD9365DA.pdf | 2026-11-22（23:55，文件时间） | `kyto/0.1-e00-t00/sources/cp2-owner-screen-20261123/JD9365DA.pdf` | `36dfc3dd3ebf42e9a76e0ae7a8c27ece3368c264d8a364cf008c8db10bb220ce` |
| `er695-demo` | 制造商（演示代码；只当资料读，不执行） | EastRising，ER-TFT6.95-1-6304_8051_Tutorial.zip（产品页列作 8051 Interfacing and Demo Code，Dec-16-2025）：65 项、61 个文件，3SPI、4SPI、I2C 三份 Keil C51 工程（含编译产物）与一页接线图；`cp2-bd-695` 所链；本机请求返回 403（2026-11-23），负责人在浏览器下载（第 123 批） | https://www.buydisplay.com/8051/ER-TFT6.95-1-6304_8051_Tutorial.zip | 2026-11-23（00:46，文件时间） | `kyto/0.1-e00-t00/sources/cp2-owner-screen-20261123/ER-TFT6.95-1-6304_8051_Tutorial.zip`（解压副本在 `kyto/0.1-e00-t00/sources/eastrising-er-tft6.95-1-demo-20261123/`） | `45f171565d99a7da03ad56dfcfd8d0e4015acb957286851b812d561e26e01d35` |
| `er695-2828` | 制造商（演示代码中的文件） | `2828.h`：SSD2828 的接口与设定、写给面板的初始化 LCD_initial；446 行，CRLF，按 GBK 读，行号按文件的行；zip 中的文件时间 2025-12-03；3SPI、4SPI、I2C 三份逐字节相同 | `er695-demo` 中 `ER-TFT6.95-1+ER-PCBA6304-1  4SPI/2828.h` | 同 `er695-demo` | `kyto/0.1-e00-t00/sources/eastrising-er-tft6.95-1-demo-20261123/ER-TFT6.95-1-6304_8051_Tutorial/ER-TFT6.95-1+ER-PCBA6304-1  4SPI/2828.h` | `1ef661ec94b91ceec02e9d1ba5baf6a9edb055938f1498b209335664ca6930f6` |
| `er695-lcdh` | 制造商（同上） | 4SPI 一份的 `lcd.h`：LT7683 的驱动与时序常数；8551 行，CRLF，含 GBK 以外的字节，按 Latin-1 读；zip 中的文件时间 2025-11-28 | `er695-demo` 中 `ER-TFT6.95-1+ER-PCBA6304-1  4SPI/lcd.h` | 同 `er695-demo` | `kyto/0.1-e00-t00/sources/eastrising-er-tft6.95-1-demo-20261123/ER-TFT6.95-1-6304_8051_Tutorial/ER-TFT6.95-1+ER-PCBA6304-1  4SPI/lcd.h` | `bb9e1dccd02c99aab24c93c48fd52165bfc5ce0e661ac3bc17c22f9befec6e30` |
| `er695-lcdc` | 制造商（同上） | 4SPI 一份的 `lcd.c`：主程序；头注 Module ER-TFT6.95-1+ER-PCBA6304-1 600*1024，Date 2025-11-26，Drive IC Controller:7683+SSD2828 CTP GT911；75 行，CRLF | `er695-demo` 中 `ER-TFT6.95-1+ER-PCBA6304-1  4SPI/lcd.c` | 同 `er695-demo` | `kyto/0.1-e00-t00/sources/eastrising-er-tft6.95-1-demo-20261123/ER-TFT6.95-1-6304_8051_Tutorial/ER-TFT6.95-1+ER-PCBA6304-1  4SPI/lcd.c` | `290c9d1976f618bd2c5d248aca1d9fe823d600ddb8ca2e43f1b95b20d4a09170` |
| `er695-if` | 制造商（同上，接线图） | ER-TFT6.95-1+ER-PCBA6304-1_Interfacing.pdf：Interfacing ER-TFT6.95-1-6304 to the STC12LE5A60S2 MCU，1 页（A4 横置）；图号 ER-PCBA6304-1，REV A0（1'ST DESIGN，Nov-13-2025），日期 Nov-17-2025；只画主控与演示板 CON1 之间的三种接法 | `er695-demo` 中 `ER-TFT6.95-1+ER-PCBA6304-1_Interfacing.pdf` | 同 `er695-demo` | `kyto/0.1-e00-t00/sources/eastrising-er-tft6.95-1-demo-20261123/ER-TFT6.95-1-6304_8051_Tutorial/ER-TFT6.95-1+ER-PCBA6304-1_Interfacing.pdf` | `190ccb5bc889d74445c00afb44ef317313f6460720c84f4e92bc33e90eff5535` |
| `ercon31` | 制造商（连接器资料，EastRising 所给） | 31 Pins 0.3mm Pitch ZIF Connector（PDF 标题，作者 www.buydisplay.com）：料号 FH35C-**S-0.3SHW(50) 的图纸，图号 EDC3-338903-01，6 页（A3），每页有 buydisplay 水印；第 4 页的表列 31 针一型 FH35C-31S-0.3SHW(50)；`cp2-bd-695` 所链；本机请求返回 403（2026-11-22），负责人在浏览器下载（第 123 批） | https://www.buydisplay.com/download/connector/ER-CON31HT-3.pdf | 2026-11-23（00:47，文件时间） | `kyto/0.1-e00-t00/sources/cp2-owner-screen-20261123/ER-CON31HT-3.pdf` | `457e39fc21933835c3d1dbe000338143957f21fe343bb38c029a623eef956bf4` |
| `e70ra-c` | 制造商（只用于所查的范围与不取的理由） | Focus LCDs，E70RA-I-MW1530-C 规格书，19 页；图纸修订栏 V0–V2；翻盖屏提案的 `focus-e70ra-c` | https://focuslcds.com/wp-content/uploads/Specs/E70RA-I-MW1530-C_Spec.pdf | 2026-11-18（翻盖屏任务所下）；2026-11-22 复算 | `kyto/0.1-e00-t03/sources/focuslcds-e70ra-i-mw1530-c/E70RA-I-MW1530-C_Spec.pdf` | `355f92d57a7ddb16fc898b8533406ab15eaacdf190df279bfa34462d7b9a333d` |
| `e70ra-ca` | 制造商（同上） | Focus LCDs，E70RA-I-MW1530-CA 规格书，18 页；PDF 元数据修改 2021-08-04；翻盖屏任务所下，该提案没有引用 | https://focuslcds.com/wp-content/uploads/Specs/E70RA-I-MW1530-CA_Spec.pdf | 2026-11-18（翻盖屏任务所下）；2026-11-22 复算 | `kyto/0.1-e00-t03/sources/focuslcds-e70ra-i-mw1530-ca/E70RA-I-MW1530-CA_Spec.pdf` | `ecf9d595886cc0f6e7467ff45839d95b9a40a225f41306a966057a4b5bdbe9a1` |
| `e70rd-c` | 制造商（同上） | Focus LCDs，E70RD-FS400-C 规格书，14 页；PDF 元数据修改 2021-11-23；翻盖屏任务所下，该提案没有引用 | https://focuslcds.com/wp-content/uploads/Specs/E70RD-FS400-C_Spec.pdf | 2026-11-18（翻盖屏任务所下）；2026-11-22 复算 | `kyto/0.1-e00-t03/sources/focuslcds-e70rd-fs400-c/E70RD-FS400-C_Spec.pdf` | `28c20d0b5c8ef2b1e6352c52db867dde42ab7e3129e3c0b79e0701de177ef23e` |
| `cdtech-s070` | 制造商 | 深圳市思迪科科技有限公司（SHENZHEN CDTECH ELECTRONICS），Product Specification S070BWX86EP，21 页，页脚 PageN of 21，与 PDF 页号相同；Rev 1.0，2021/3/19；图纸 V1.0，2021.03.09；PDF 元数据创建 2023-08-02、修改 2025-08-12；第 7–9 页（§5.3）的时序图带 “…TEK Confidential” 与 “…General Customer” 字样的斜置水印（读图）；翻盖屏提案的同一 id 与同一文件；`cdtech-page` 所链（列作 Specification） | https://www.cdtech-display.com/wp-content/uploads/2025/08/S070BWX86EP-V1.0-SPEC.pdf | 2026-11-18（翻盖屏任务所下）；2026-11-23 复算 | `kyto/0.1-e00-t03/sources/cdtech-s070bwx86ep/S070BWX86EP-V1.0-SPEC.pdf` | `aa067bcee75e6577e0b9a37f11a6151e3e346a6818bb4a01fb75910c3d81987e` |
| `cdtech-page` | 制造商（产品页；没有价格与购物功能，读法同负责人第 116 批） | 7.0″ HD IPS High-brightness Screen, 800×1280 pixels with MIPI Interface（CDTech 产品页，Model S070BWX86EP；HTML）；无版本字段；附规格书与 ILI9881C V098 数据手册的链接；由网络检索找到（制造商站内检索没有列出） | https://www.cdtech-display.com/products/7-0-hd-ips-high-brightness-screen-800x1280-pixels-with-mipi-interface/ | 2026-11-23（00:59） | `kyto/0.1-e00-t00/sources/cdtech-s070bwx86ep-20261123/product-page.html` | `0785f8ffa7d72b2a1e3bf58f2403b859981e40b3cddd94883bd346812974a089` |
| `ili9881c-0d-ds` | 制造商（驱动 IC，ILI Technology Corp.） | ILI9881C-0D a-Si TFT LCD Single-Chip Driver，800(RGB) x 1280 Resolution，16.7M-color，Without Internal GRAM，Specification，321 页；页脚印 Page n of 321，与 PDF 页号相同；除封面外每页页脚印 ILI 的不得散布、复制或披露的声明；修订记录（§21 p.321）只有 V098 一行（2015/11/11，New created）；由 `cdtech-page` 所链，不需账户（负责人第 126 批）。Version V098，Document No ILI9881C-0D_DTS_V098_20151111_Normal | https://www.cdtech-display.com/wp-content/uploads/2024/07/ILI9881C-0D-Data-Sheet-for-all-customerV098_20151123-1.pdf | 2026-11-23（19:59） | `kyto/0.1-e00-t00/sources/cdtech-ili9881c-v098-20261123/ILI9881C-V098.pdf` | `31e21229ce92985d0f2ed256b4bff0603796e4c702e3206baa7b54ee61844f41` |
| `riverdi-hsd` | 制造商（同上） | Riverdi 数据手册 RVT70HSDNWCA0 V2，Rev. 1.1；翻盖屏提案的同一 id 与同一文件 | https://download.riverdi.com/RVT70HSDNWCA0/DS_RVT70HSDNWCA0%20V2_Rev.1.1.pdf | 2026-11-18（翻盖屏任务所下）；2026-11-22 复算 | `kyto/0.1-e00-t03/sources/riverdi-rvt70hsd/DS_RVT70HSDNWCA0_V2_Rev.1.1.pdf` | `9bea76983cd088672505ae61008b39d310affef7b54635077f2e4b98462bdd5a` |
| `midas-070` | 经销商托管（只用于所查的范围，R03 不作参数出处） | Midas MDT0700JIHH-MIPI 规格书，Version 1，Date 12/08/2021（原文照录） | https://www.farnell.com/datasheets/4321630.pdf | 2026-11-22（15:36，批 2 的筛选所下） | `kyto/0.1-e00-t00/sources/midas-mdt0700jihh-mipi-20261122/4321630.pdf` | `1317fbba32ee9df579aab73fb2265b781ef393254092f976128f39a954499c8d` |

#### 补充二的渠道页面

渠道页面只用于 CP-2、所查的范围与说明资料的链接，不作参数出处（R03）；都由负责人 2026-11-22 在浏览器（Safari）中存为 PDF，页码按 PDF 页脚印的“第 n/m 页”。

| id | 类别 | 页面（PDF 标题与页数） | 链接（页脚所印） | 查询日期 | 本地副本 | SHA-256 |
| --- | --- | --- | --- | --- | --- | --- |
| `cp2-focus-rf` | 渠道（制造商自营商店） | E70RF-I-MW450-N - Focus LCDs（4 页；附规格书与 HX8279-D 数据手册的链接，没有代码文件） | https://focuslcds.com/product/e70rf-i-mw450-n/ | 2026-11-22（23:56，页眉） | `kyto/0.1-e00-t00/sources/cp2-owner-screen-20261123/E70RF-I-MW450-N - Focus LCDs.pdf` | `bb2201c3ab31afde0dd7d9d75ab2f617bfc3958c9bd96845bdcdfa40c2a30861` |
| `cp2-focus-ra` | 渠道（制造商自营商店） | E70RA-FW1700-N - Focus LCDs（4 页；附规格书、DWG 图纸、EK79007AD2 与 EK73217A 的数据手册、2 线与 4 线 MIPI 代码的链接） | https://focuslcds.com/product/e70ra-fw1700-n/ | 2026-11-22（23:56，页眉） | `kyto/0.1-e00-t00/sources/cp2-owner-screen-20261123/E70RA-FW1700-N - Focus LCDs.pdf` | `92582c42b777df145989778a20f0886c661780a8be3a37d72b45b4682452d45b` |
| `cp2-dk-rf` | 渠道（DigiKey Marketplace） | E70RF-I-MW450-N Focus LCDs \| LCD, OLED, Graphic \| DigiKey Marketplace（3 页） | https://www.digikey.com/en/products/detail/focus-lcds/E70RF-I-MW450-N/22158590 （页脚另带查询参数） | 2026-11-22（23:56，页眉） | `kyto/0.1-e00-t00/sources/cp2-owner-screen-20261123/E70RF-I-MW450-N Focus LCDs \| LCD, OLED, Graphic \| DigiKey Marketplace.pdf` | `eafd36111f3f46e369f4547a84c168eae4e320401169a75a1d1f3614ab9ca85f` |
| `cp2-dk-ra` | 渠道（DigiKey Marketplace） | E70RA-FW1700-N Focus LCDs \| LCD, OLED, Graphic \| DigiKey Marketplace（3 页） | https://www.digikey.com/en/products/detail/focus-lcds/E70RA-FW1700-N/13683618 （页脚另带查询参数） | 2026-11-22（23:57，页眉） | `kyto/0.1-e00-t00/sources/cp2-owner-screen-20261123/E70RA-FW1700-N Focus LCDs \| LCD, OLED, Graphic \| DigiKey Marketplace.pdf` | `4fa97c30cfb9a5d2e17e96b507a83542c1c2f658c810806464637c476ffed91b` |
| `cp2-dk-ga` | 渠道（DigiKey Marketplace；取代翻盖屏任务 2026-11-18 所存的一份） | E70GA-I-MW800-CB Focus LCDs \| LCD, OLED, Graphic \| DigiKey Marketplace（3 页） | https://www.digikey.com/en/products/detail/focus-lcds/E70GA-I-MW…/28167241 （页脚所印的链接中段被截断，另带查询参数） | 2026-11-22（23:57，页眉） | `kyto/0.1-e00-t00/sources/cp2-owner-screen-20261123/E70GA-I-MW800-CB Focus LCDs \| LCD, OLED, Graphic \| DigiKey Marketplace.pdf` | `e0d29f7a925e73fad5e65780fe8fc1b2223323cae32c50548b21870f03a47f9a` |
| `cp2-bd-695` | 渠道（EastRising 的 BuyDisplay 自营商店；第 119 批） | 6.95 inch IPS TFT LCD Display 1024x600 Pixels with MIPI Interface（3 页；附规格书、JD9365 资料、连接器资料与 8051 演示代码的链接） | https://www.buydisplay.com/6-95-inch-ips-tft-lcd-display-1024x600-pixels-with-mipi-interface | 2026-11-22（22:56，页眉） | `kyto/0.1-e00-t00/sources/cp2-owner-screen-20261123/6.95 inch IPS TFT LCD Display 1024x600 Pixels with MIPI Interface.pdf` | `831b617b0c8942ddd25c59129505f63c505130445e2a53faf494dc7c8d702ffd` |

#### 补充二所引的本仓库记录与项目组工件

平台资料（`cm5-ds`、`cm5io-ds`、`rp1-periph`、`pi5-brief`、`rpi-docs`）与参考源码（`linux-rp1-dsi`、`linux-rp1-dsi-host`、`linux-cm5-dts`、`linux-panel-ea17ae0`、`ili9881c`）沿用原提案的[出处](#出处)，不另列；`e60ra-n-code` 与 `ili9881c-ds` 见[补充一的出处](#补充一的出处)。ADR-0062（修订 ADR-0061 决策 3、4，候选数 ≤5 个，负责人第 122 批；决策 4 写 CDTech S070BWX86EP 作第 5 个候选）由会话另起草，经 koine#622 于 2026-11-23 合入（[ADR-0062](../decisions/0062-kyto-second-screen-supplement-count.md)；本节的行号基线 `69257e89` 早于它，引它时不写行号）。

| id 或位置 | 内容 | 版本 |
| --- | --- | --- |
| [`plans/kyto-0.1.md`](../../plans/kyto-0.1.md) | 任务行（:108，D1 的第二份补充一句；其中的“≤3 个”由随 ADR-0062 的计划变更改写）；CP-1–CP-4（:38–41） | `69257e89` |
| [ADR-0061 的计划变更记录](../../progress/history/kyto/2026-11-22-landscape-7in-plan-change.md) | 会话推出 1（:54–68）：读法的改读（:58–60）；补充的形式（:61）；批 3 勾选 D1–D4（:64） | `69257e89` |
| [候选数的计划变更记录](../../progress/history/kyto/2026-11-23-supplement2-count-plan-change.md) | 会话推出 1（D1 的新文字冻结）、2（R01 的“≤3 个”读作 ≤5 个；“候选的计数”一条读作例外）；晚于本节的行号基线，不写行号 | koine#622 的合并提交 `6434794e` |
| [横握重做的计划变更记录](../../progress/history/kyto/2026-11-23-landscape-redo-plan-change.md) | 会话推出 1 对第一份补充的读法（:67）；文件名中的日期按 UTC 误写，实为 2026-11-22（ADR-0061 的计划变更记录“更正”一节） | `69257e89` |
| [ADR-0061](../decisions/0061-kyto-landscape-screen-range.md) | 决策 1（:38）；决策 3（:40）；决策 4（:42–45，候选数在 :45）；未改变的事项（:63）；收益与代价（:73、:75）；复核条件（:87） | `69257e89` |
| [ADR-0049](../decisions/0049-krepi-display-input-connections.md) | 决策 1（:41）、2（:47–48）、3（:53、:57）、4（:58）、5（:59–60） | `69257e89` |
| [ADR-0041](../decisions/0041-kyto-long-term-plan.md) | DB20（:268） | `69257e89` |
| 本提案 | 写法（开头一条）；前提（决策 1 一条在 :24）；平台一侧（:195–203，开发板 :212–223）；原生 2 的 P24（:248）；补充一 Focus E60RA 的 P07–P10、P13（:473–476、:479）；补充一的 D2（:578、:581） | `69257e89` |
| [翻盖屏提案](kyto-screen-clamshell.md) | 背光调光按 ADR-0049 决策 5 字面的读法（:36，负责人第 58 批）；三个候选（:42–44）；不列的类别（:94、:98、:104、:105）；原生 2 的 D1（:169–186）、D2（:288、:289）、P30（:361）、P31（:371、:373、:374、:376）、P32（:386） | `69257e89` |
| [`docs/research/kyto-target/s-display.md`](../research/kyto-target/s-display.md) | S01 的五类（:75） | `69257e89` |
| `dec-104-140` | 项目组工件目录 `kyto/0.1-line/decisions.md`：第 104 批（:1120）、第 105 批（:1133）、第 108 批（:1175）、第 112 批（:1216–1217）、第 113 批（:1237）、第 116 批（:1269–1271）、第 117 批（:1284）、第 118 批（:1293）、第 119 批（:1305）、第 120 批（:1315–1316）、第 121 批（:1328–1330）、第 122 批（:1341）、第 123 批（:1351–1354）、第 124 批（:1366）、第 126 批（:1384–1387）、第 137 批（:1520）、第 140 批（:1546）；不入库 | 2026-12-02 01:38 修改的文件，SHA-256 `54446c83f25a306ce4307525c7ca5171535b37fa8a82de2c4d5b819677b9a546` |
| 项目组工件目录 `kyto/0.1-e00-t00/sources/` 的访问记录 | `focuslcds-e70-pages-20261123/ACCESS.tsv`（两个 Focus 产品页所链的 6 个文件，2026-11-23 都返回 200）；`eastrising-er-tft6.95-1-20261122/ACCESS.tsv`（规格书、JD9365 资料与连接器资料 2026-11-22 返回 403；三份后都由负责人在浏览器下载）；`eastrising-er-tft6.95-1-20261123/ACCESS.tsv`（8051 演示代码 2026-11-23 返回 403；后由负责人在浏览器下载）；`eastrising-er-tft6.95-1-demo-20261123/ACCESS.tsv`（负责人所存的演示代码，会话解压）；`cdtech-s070bwx86ep-20261123/ACCESS.tsv`（CDTech 站内检索、产品页与网络检索，2026-11-23）；`cdtech-ili9881c-v098-20261123/ACCESS.tsv`（`cdtech-page` 所链的 ILI9881C-0D V098，2026-11-23 返回 200）；`cdtech-s070bwx86ep-20261201/ACCESS.tsv`（2026-12-01 再检索 CDTech 的商店与经销商，与负责人在浏览器中的查找，都没有找到）；`blocked-7in-20261122/ACCESS.tsv`（Focus 产品页、DigiKey、Winstar 返回 403；前两者后由负责人在浏览器保存） | 2026-11-22、2026-11-23、2026-12-01 |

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

## 补充三：5–7.3″ 窄边薄型 AMOLED

- **性质**：`kyto/0.1/E00/T00` 批 4 的第三份补充（[ADR-0092](../decisions/0092-kyto-landscape-amoled-and-dsi-evolution.md) 决策 1、2、3、5；[ADR-0093](../decisions/0093-kyto-third-screen-supplement-count.md)；[计划变更记录](../../progress/history/kyto/2026-12-12-amoled-and-form-v3-plan-change.md) 会话推出 1）。按任务行 D1 的第三份补充一句与 ADR-0093 放宽后的上限另列 ≤6 个横握 5–7.3″ 范围内的窄边薄型 AMOLED 候选：保留 3 个经公开制造商规格书/产品页通过 R03 的候选（覆盖 7.0″ `16:9` 刚性主画图方向、6.67″ `20:9` 柔性变体方向及 5.48″ `16:9` 原生无压缩 `VTDR6130` 方向），并按 ADR-0093 与负责人第 180、181 批决定（`OD-M08`）以局部放宽的 R03 增列 3 款负责人上传归档的原生 MIPI DSI AMOLED 裸面板额外候选（宇锡与 `DXQ667003-V0` 截图印明 4 线，华御智能截图仅印 `MIPI`/`39pin`、通道数按未印项记“未知”；不增加非原生 HDMI 名额占用，本补充非原生仍为 1 个、全任务合计 2/3）；D2（含两阶段显示路径演进配合项）与 D3 对全部 6 个候选同样写，交负责人作选型 ADR（D5）的比较输入，选型 ADR 在原提案与三份补充的全部 17 个候选中选定。本节不改原提案的候选、[推荐默认](#推荐默认)、[补充一](#补充一60189-的-dsi-裸面板)与[补充二](#补充二69-以上至-73-的-dsi-裸面板)；开头[前提](#前提)一节中决策 9 一条随本节加写 ADR-0092 与 ADR-0093，提案 YAML 的 `batch: 1` 及其余已合入各节不动（计划变更记录会话推出 1）。本节只比较，不采购，不发询价或索样请求（CP-4）；[补充三内的比较与起草建议](#补充三内的比较与起草建议)是起草建议，不是决定。
- **判据与读法**：任务行 `koine@d88c56d7:plans/kyto-0.1.md:108` 中 D1 的第三份补充一句，共用判据 CP-1–CP-4（`koine@d88c56d7:plans/kyto-0.1.md:38–41`），开工记录冻结的读法 R01–R26 与参数 P01–P33（P22 已删去），以及 ADR-0092 决策 1、2、3、5（`koine@d88c56d7:docs/decisions/0092-kyto-landscape-amoled-and-dsi-evolution.md:48–59`、`:72`）、计划变更记录会话推出 1（`koine@d88c56d7:progress/history/kyto/2026-12-12-amoled-and-form-v3-plan-change.md:49`）与 [ADR-0093](../decisions/0093-kyto-third-screen-supplement-count.md)（已随 `koine#1203` 合入，后于 `koine@d88c56d7`，链接不钉行号，同补充二 ADR-0062 先例）的改读：
  - R01 读作补充三另列 ≤6 个横握 5–7.3″ 范围内的窄边薄型 AMOLED 候选（含至多 2 个 HDMI 输入 AMOLED 面板模块，本任务合计至多 3 个非原生候选，及无 DSC 原生 MIPI DSI AMOLED 裸面板）；通过公开 R03 筛选的候选少于 3 个时不触发停止条件“凑不齐 R01 的 3 个候选”（ADR-0092 决策 5；负责人第 179 批）；按 ADR-0093 本节共列 6 个候选（3 个公开 R03 候选 + 3 个负责人归档额外候选，非原生仅 1 个）。
  - R02、R03、R04：前 3 个候选严守原 R03，D1/D3 参数取自制造商公开规格书或无价格与购物功能的制造商产品页（同负责人第 116 批读法）；后 3 个额外候选（宇锡 `YX070AMSHA01`、华御智能 7.0″ AMOLED、东星强 `DXQ667003-V0`）按 ADR-0093 与负责人第 181 批局部放宽 R03，仅限本补充使用已归档并算齐 SHA-256 的 11 张本地截图（`kyto/0.1-e00-t00/sources/owner-taobao-amoled-20261212/`）作比较输入，其中淘宝详情页标价仅作 CP-2 比较输入（不采购不询价）。本地市场初筛底稿（`kyto/0.1-e00-t00/research/screen-6p5-7in-16x9-20261212.md`）与第三方说明书镜像站仍不作参数出处；凡已归档资料未印出的项（驱动板精确总厚、桥接芯片型号与原理图、截图未载的电压/电流/温区/初始化序列、OLED 烧屏寿命 T50 等）一律写“未知”，不估计不推断；反爬/403/登录页不绕过，照实记入访问记录。
  - R08 照原样在提案中写明取 AMOLED 的理由，并按 `koine@d88c56d7:docs/research/kyto-target/s-display.md:95`（S01）核对全部 6 个候选的 OLED 寿命与烧屏数据；P05、P31 照前两份补充另写四边余量与面板总厚；R15 按已合入的 [ADR-0049](../decisions/0049-krepi-display-input-connections.md) 决策 1–5 核对；R17 记 `GPIO16 (MIPI0_DSI_TE)` 避开首个实验台 `GPIO17–GPIO27` 回环（MD-01），不做引脚分配；R20 级 1 审完合入；R26 合入后告知 `Krepi 0.1` 会话。
- **基线与日期**：`koine@d88c56d7`，本节所引该提交之前的 koine 文件行号都按这个提交（[ADR-0093](../decisions/0093-kyto-third-screen-supplement-count.md) 后于该提交，不钉行号）。查询与归档日期均为 2026-12-12（America/Los_Angeles），下文括注的时刻为 PST（UTC−8）：DFRobot `DFR1262` 官方产品页（`product-3113.html`）、GitHub 官方规格书 PDF（`DFR1262_DataSheet.pdf`）与 Fab.to.Lab 渠道页于 2026-12-12（07:17、07:27）下载；Tailor Pixels `TOH070XVT-02C`、`TOH548XVT-02C`、`TOH639XVT-02C` 的制造商产品页与规格书 PDF 及产品站点地图于 2026-12-12（07:18–07:21）下载；Panox Display `PO070FMTO` 产品页、规格书 PDF 与目录页，Wisecoco 7″/6.7″/5.5″ 产品页与站点地图，DXQ、SHTDO、Newhaven、Focus、BuyDisplay、DisplayModule、Mouser、DigiKey、Core Electronics、Waveshare、PiShop、The Pi Hut 的范围核查与 CP-2 检索均于 2026-12-12（07:17–07:27）执行并写入各目录 `ACCESS.tsv`；Linux 参考源码（`torvalds/linux` `panel-visionox-vtdr6130.c` 三处提交、`panel-chipone-icna35xx.c` 提交 `c7e6e95444` 与 `raspberrypi/linux` `rp1_dsi_dma.c` 提交 `ab43720`）于 2026-12-12（07:17、07:27）下载；负责人提供的 11 张淘宝与规格书截图于 2026-12-12 归档至 `kyto/0.1-e00-t00/sources/owner-taobao-amoled-20261212/` 并完成 SHA-256 核验。平台资料与既有参考源码沿用原提案 2026-11-14 的副本，id 同原提案的[出处](#出处)。
- **写法**：同本提案开头的“写法”一条与补充一、补充二的写法（“读图”“读法”“两值并存”）。
  - 页码与图源：`tp-toh070-ds`（51 页）页脚印 `Page n of 51`，与 PDF 页号相同；`dfr1262-ds`（27 页）仅 p.17 印页码 `17/27`，其余各页未印页码，全文按 PDF 页号记作 `p.n`；`tp-toh548-ds`（29 页）页脚未印页码，全文按 PDF 页号记作 `p.n`。后 3 个额外候选直接按归档图片源 id（`yuxi-*`、`winfull-*`、`dxq-*`）标注，未印出的项一律写“未知”。
  - 图纸方向：“左、右、上、下”按各图纸正视图（全部 6 个候选原生均为竖屏，FPC 均在下沿短边）；`tp-toh070-ds` p.48 图框为列 1–6、行 A–D，`tp-toh548-ds` p.28 图框为列 1–8、行 A–F，`dfr1262-ds` p.5 图框无区号，三份横置 PDF 图按逆时针转正 90° 后读视图（标“读图”）；`yuxi-dwg`、`dxq-dwg` 为竖向正视图直接读图；`winfull-dwg` 仅顶部标题正置、图面本体顺时针横置 90°（FPC 在左），逆时针转正 90° 后读图。
  - **公开制造商 PDF 与归档截图中保密水印/声明的透明标注（负责人第 180、181 批与 ADR-0093 决策 3 正式核准）**：照补充二对 `cdtech-s070`（`koine@d88c56d7:docs/proposals/kyto-screen-landscape.md:750`）的先例逐一明示，只在本提案引标称值、不转载原文或原图，并于引用该页/该图处逐格括注：
    1. `dfr1262-ds`（DFRobot 官方 GitHub 仓库公开的 27 页 PDF）：p.8–p.11 的表格与时序图带斜置 “CHIPONE CONFIDENTIAL” 水印（p.11 下部另带浅色 “Visionox” 字样），p.16 的表格带斜置 “AVIC CONFIDENTIAL” 水印，p.25 的表格带斜置 “CONFIDENTIAL” 水印（读图）；经负责人第 180 批与 ADR-0093 决策 3 正式核准仅引标称值，引用时括注“（内嵌图带上游保密水印，经 `cp2-dfr1262` 所链官方仓库取得；负责人第 180 批与 ADR-0093 决策 3 核准仅引标称值）”。
    2. `tp-toh070-ds`（Tailor Pixels 公开产品页直接链接的 51 页 PDF）：全篇正文无保密字样，仅 p.10 下部 `5.2 Display RESET Timing` 表格截图边缘可见斜置 “…NTIAL” 残字水印（读图）；经负责人第 180 批与 ADR-0093 决策 3 正式核准仅引标称值，引用时括注“（p.10 复位表截图带残字水印，经 `tp-toh070-page` 直接取得；负责人第 180 批与 ADR-0093 决策 3 核准仅引标称值）”。
    3. `tp-toh548-ds`（Tailor Pixels 公开产品页直接链接的 29 页 PDF）：p.12 复位表与上电时序图截图带斜置 “…NTIAL” 与 “…DMicro CONFIDENTIAL” 水印（读图），p.13 上方下电图带 “…TIAL” 残字水印并含一行上游屏厂版权声明（SHENZHEN RIRIJIA DISPLAY Corporation）；经负责人第 180 批与 ADR-0093 决策 3 正式核准仅引标称值，引用时逐处括注。
    4. `dxq-pinout`（负责人归档截图 `dxq667003-v0-03-pinout-csot.jpg`）：引脚表背景带斜置 “CSOT Confidential” 水印；经负责人第 181 批与 ADR-0093 正式核准仅引标称值、不转载原图或原文，下文每一处引用该图的单元格均加括注“（截图带 CSOT Confidential 水印，负责人第 181 批核准仅引标称值）”。
  - **自营商店页、淘宝截图与套件级参数的读法**：`tp-toh070-page` 与 `tp-toh548-page` 无价格与购物功能，照负责人第 116 批读法作制造商的产品资料。DFRobot 的 `cp2-dfr1262`（`https://www.dfrobot.com/product-3113.html`）带价格与购物车，是 DFRobot 官方自营商店页：其价格与库存用于 CP-2（R03）；经负责人第 180 批与 ADR-0093 决策 3 正式核准，将其作为 `dfr1262-ds` 未载的 `DFR1262` 套件级字段（随附 HDMI 驱动板、固定 50 Hz、约 3 W 供电、1.2 mm 最大总厚与工作温度 −20 °C~60 °C）的公开说明出处，逐格注明“（DFRobot 官方商店产品页，套件级说明，规格书未载；负责人第 180 批与 ADR-0093 决策 3 核准作套件级出处）”并与规格书值分列。宇锡与华御智能的淘宝详情页截图（`yuxi-listing`、`winfull-listing`）价格与发货信息仅按 ADR-0093 与第 181 批作 CP-2 比较输入，不作采购承诺；东星强 `DXQ667003-V0` 卖家口头所报 `VTDR6130` 显式标为“卖家口头确认、未见印刷规格书，第 177、181 批”，不混同于印刷规格书。
  - D1 未列的参数（亮度、对比度、视角、色域等）不入比较表（R04）；仅在 S01 寿命/烧屏核查处引用规格书的寿命与残影条文。
- **用途**：P19 一列供 `krepi/0.1/F01/T04` 之后的 krepi 工作读取；krepi 的显示接口假设以 ADR-0049 为准，本节不替 krepi 定，且不向 krepi 新增交付义务（ADR-0092 决策 3）。[补充三的结构配合项（P31）](#补充三的结构配合项p31)写成横握形态提案 `kyto/0.1/M00/T01` v3（批 3）可直接取作输入的表（R19）。本节合入后由会话告知 `Krepi 0.1` 会话（R26；计划变更记录会话推出 1）。
- **负责人的决定与落点**（第 170–181 批；原文与题面在项目组工件目录 `kyto/0.1-line/decisions.md`，见[补充三的出处](#补充三的出处)的 `dec-170-181`；已定的不重议）：

| 批次 | 所选或所答（照原文或摘要） | 本节的落点 |
| --- | --- | --- |
| 第 170 批（`:1849`） | “退队 koine#1193，仍想查市面上有没有 6.5–7.0″ 真 16:9 窄边原生 DSI 屏（先做本地调研，有靠谱件再重开 E00/T00）”（不是推荐项） | 本节优先核查真 16:9 窄边薄型屏，并将四边余量与面板总厚作为核心比较维度（P05、P31） |
| 第 171 批（`:1857`） | “(Recommended) 先按这块 7.0″ 16:9 AMOLED（160.91 × 89.13 × 1.095 mm）在本地出三套新版 1:1 工程草图预览……” | 主画图方向锁定 7.0″ `16:9` 刚性 AMOLED 玻璃平台（`89.1344 × 160.9056 mm`，AA `87.1344 × 154.9056 mm`），本节覆盖同平台公开 R03 候选 `TOH070XVT-02C` 及国内零售对照 `YX070AMSHA01`、华御智能 7.0″ AMOLED |
| 第 172 批（`:1866`） | “又找到了一款另一种尺寸的，可以做这三个方案的变体吗？我觉得也可以采纳”（自由文本） | 引入 6.67″ `20:9`（`2400×1080`）柔性 AMOLED 作三形态变体，本节覆盖 HDMI 套件 `DFRobot DFR1262` 与柔性裸屏 `DXQ667003-V0` |
| 第 173 批（`:1875`） | “C 方案我倾向于 C-75”（后被第 175 批追补取代） | 仅作历史脉络，不制约本节屏参数 |
| 第 174 批（`:1884`） | “暂时按路子2来”（自由文本：CM5 `HDMI0` + HDMI-to-MIPI 驱动板） | 放宽非原生名额（ADR-0092 决策 2），本节 D2 按 BCM2712 `HDMI0` + 余下 `HDMI1`（测试接口外接 HDMI）写清 HDMI 套件与路线 C 兜底路径 |
| 第 175 批（`:1893–1895`） | 屏选范围：“(Recommended) 两款并收：7.0″ 16:9（TOP070AM01WT-HB / 华御・宇锡配 50×50 mm 板）为主画图 + 6.67″ 20:9（DFRobot DFR1262 / 东星强，Mouser/DigiKey 有售）作变体”；键盘追补“C 也取 60mm 吧”；推进节奏同推荐项 | 本节同时覆盖 7.0″ `16:9` 主画图方向与 6.67″ `20:9` 变体方向；`TOP070AM01WT-HB` 等缺公开规格书也无归档截图的件照 R03 记入“不取的件”，华御、宇锡与东星强按第 180、181 批作为额外候选并列比较 |
| 第 176 批（`:1904`） | “好的，纳入”（两阶段 Command Mode 演进策略：路线 A 优先 + 路线 C 兜底 + 路线 B2 备选 + `GPIO16 MIPI0_DSI_TE`） | 本节 D2 专列“两阶段显示路径演进的配合项”，写清路线 C 舱位兜底、路线 A 0.2 CM5IO 实测与 `GPIO16 TE` 观察（避开 `GPIO17–GPIO27`） |
| 第 177 批（`:1913`） | “可以开始准备了，等窗口结束后交 PR 就行了”（基于 `VTDR6130` 主线源码双栖实证） | 本节第 3 槽位纳入同用 `VTDR6130`、公开规格书明写 `Video Mode 60Hz` 且引出 `TE` 的 `TOH548XVT-02C`，并在第 6 候选如实记录东星强 `DXQ667003-V0` 卖家口头所报 `VTDR6130` 与未见印刷规格书的现状 |
| 第 178 批（`:1922`） | “批准”（TS-06 计划变更与 ADR-0092 入队合并 `koine#1197`） | 确立本节的规则依据（`koine@d88c56d7`） |
| 第 179 批（`:1931–1932`） | 批 4 代理规模：“(Recommended) 约 7 个代理、全部中档”；R03 资料来源：“(Recommended) 合并后直接用公开可访问的制造商/渠道页面与 Linux 主线源码参考起草（公开页未写项按 R03 标“未知”；若第 3 个原生 DSI 候选缺公开制造商页则按 R03 如实处理，少于 3 个不阻塞）” | 严守不绕过任何 403/反爬/登录、未印项全标“未知”；先完成 3 个纯公开 R03 候选初稿 |
| 第 180 批（`:1935–1943`） | 候选名单：“放宽限制，取我给的型号作为额外候选”（非推荐项，自由文本）；另核准三份公开 PDF 局部上游保密水印/声明页仅引标称值并逐处括注、核准 `cp2-dfr1262` 作 `DFR1262` 套件级公开说明出处并分列注明 | 保留原有 3 个公开 R03 候选并启动 ADR-0093 放宽上限；正式落实水印/声明页括注与 `cp2-dfr1262` 套件级出处标注（ADR-0093 决策 3） |
| 第 181 批（`:1946–1954`） | 三题均选推荐项（`OD-M08`）：走 ADR-0093 + TS-06 计划变更将补充三上限由 `≤3` 放宽至 `≤6`（保留原 3 个公开候选 + 增列宇锡 `YX070AMSHA01`、华御智能 7.0″ `ICNA3512`、东星强 `DXQ667003-V0` 3 款额外候选）；仅对这 3 款额外候选局部放宽 R03，以 11 张归档本地截图（算齐 SHA-256）为比较输入（`CSOT Confidential` 水印图仅引标称值并逐处括注；卖家口头 `VTDR6130` 标为“卖家口头确认、未见印刷规格书”与官网信息区分；未印项全标“未知”） | 本节扩充为 6 个候选（3 公开 R03 + 3 归档截图局部放宽 R03，非原生仍仅 1 个）；全部 11 张截图入[补充三的出处](#补充三的出处)并逐处落实括注与两值并存规则 |

### 补充三所查的范围与不取的件

筛选规则：改读后的 R01（5–7.3″ 横握窄边薄型 AMOLED，覆盖 7.0″ `16:9` 刚性主画图方向、6.67″ `20:9` 柔性变体方向与无 DSC 原生 MIPI DSI AMOLED；可含至多 2 个 HDMI 输入 AMOLED 模块）；R03（前 3 个公开候选取自制造商公开规格书或无购物功能的制造商产品页，不需账户、保密协议、询价或索样；后 3 个额外候选按 ADR-0093 与第 181 批局部放宽 R03，以负责人归档并算齐 SHA-256 的 11 张本地截图为比较输入；第三方说明书镜像站与本地市场调研底稿不作出处；不绕过 403/反爬）；CP-1（按 ADR-0093 放宽至 ≤6 个候选）。所查的范围只是下表所列，不是这一档的全部市场。

| 范围 | 所见 | 5–7.3″ 窄边薄型 AMOLED 候选判定 | 出处 |
| --- | --- | --- | --- |
| Tailor Pixels（`tailorpixels.com` AMOLED 目录、产品站点地图与公开 PDF） | 7.0″ `TOH070XVT-02C`（1080×1920，ICNA3512 + FT3519，51 页 PDF，产品页列可选转换板）；5.48″ `TOH548XVT-02C`（1080×1920，VTDR6130 + CST3548，29 页 PDF，规格书明写 `Video Mode 60Hz` 与 TE）；6.39″ `TOH639XVT-02C`（1080×2340，SD5207，18 页 PDF）；6.52″（840×2520，3:1 条屏）；站内检索 `TOQ667XHT-01C` 与 `6.67` 未见产品页，猜测 PDF 路径返回 404 | 取 `TOH070XVT-02C`（7.0″ `16:9` 刚性主画图方向）与 `TOH548XVT-02C`（5.48″ `16:9` 原生无压缩 `VTDR6130` 方向）；`TOH639XVT-02C` 等不取（下表） | `tp-toh070-ds`；`tp-toh070-page`；`tp-toh548-ds`；`tp-toh548-page`；`tp-toh639-ds`；项目组工件目录 `kyto/0.1-e00-t00/sources/tailorpixels-toq667xht-20261212/ACCESS.tsv` |
| DFRobot（`dfrobot.com` AMOLED 检索、产品页 `product-3113.html` 与官方 GitHub 规格书仓库 `DFRobotdl/DFR1262-DataSheet`） | 6.67″ `DFR1262`（2400×1080 柔性 AMOLED + 随附 MIPI-to-HDMI 驱动板，27 页官方 PDF，商店现货 13 件）；无其他 5–7.3″ AMOLED 产品；猜测的 DFRobot Wiki 路径返回 404 | 取 `DFR1262`（6.67″ `20:9` 柔性 AMOLED HDMI 套件变体方向，占本补充至多 2 个非原生名额中的第 1 个） | `dfr1262-ds`；`cp2-dfr1262`；项目组工件目录 `kyto/0.1-e00-t00/sources/dfrobot-dfr1262-20261212/ACCESS.tsv` |
| 负责人归档的国内淘宝与规格书截图（`owner-taobao-amoled-20261212/`，11 张，已算齐 SHA-256；ADR-0093 与第 180、181 批局部放宽 R03） | 宇锡科技 `YX070AMSHA01`（5 张：7.0″ 1080×1920 刚性 AMOLED，`SH8804B` + `FT3519T`，外形/四边余量/叠层/39 针引脚表/淘宝 ¥476）；华御智能 7.0″ AMOLED（3 张：7.0″ 1080×1920 刚性 AMOLED，`ICNA3512` + `FT3519`，`60/90/120/144Hz`，同玻璃机械图/淘宝 ¥377.5）；东星强 `DXQ667003-V0`（3 张：6.67″ 2400×1080 柔性 AMOLED 裸屏，外形/温区/40 针带 `CSOT Confidential` 水印引脚表；卖家口头报 `VTDR6130`、印刷截图未写驱动 IC） | 全部 3 款按 ADR-0093 与第 181 批纳入补充三额外候选（均属原生 MIPI DSI 裸面板，华御智能通道数未印、记“未知”，不增占非原生 HDMI 名额） | `yuxi-listing`、`yuxi-params`、`yuxi-dwg`、`yuxi-pinout`、`yuxi-photo`、`winfull-params`、`winfull-dwg`、`winfull-listing`、`dxq-params`、`dxq-dwg`、`dxq-pinout`（截图带 CSOT Confidential 水印，负责人第 181 批核准仅引标称值）；`owner-taobao-amoled-20261212/SHA256SUMS` |
| Panox Display（`panoxdisplay.com` AMOLED 与柔性屏目录及产品页） | 7.0″ `PO070FMTO`（1080×1920，SH8804B，产品页提供免费转接板并提及可配 HDMI 驱动板，直接链接 20 页 `PO070FMTO_1.pdf`，但该 PDF 每页印 `Confidential`；所链 AliExpress 商店返回 302 跳转失败）；6.01″（1080×2160）；7″ 柔性 2K；6.5″ 柔性 | 不取（下表；7.0″ `16:9` `SH8804B` 方向已由第 181 批纳入的宇锡 `YX070AMSHA01` 覆盖，同几何公开 PDF 方向由 `TOH070XVT-02C` 承接） | `panox-po070-page`；`panox-po070-ds`；项目组工件目录 `kyto/0.1-e00-t00/sources/panox-po070fmto-20261212/ACCESS.tsv` |
| Wisecoco（`wisecocodisplay.com` OLED 与柔性屏目录、产品站点地图） | 7″ `1920×1080` 165 Hz（`$150.00`，带购物车，页上无型号 `TOP070AM01WT-HB`、无 PDF 规格书、无外形/有效区/IC 参数，仅写 MIPI 4-lane 与可选定制驱动板）；6.7″ `2400×1080` 柔性（`$200.00`，无型号、无 PDF）；5.5″ `1920×1080`；6″ `2880×1440`；`wisecoco.com` 无法连接 | 不取（下表） | `wc-7in-page`；`wc-6p7in-page`；项目组工件目录 `kyto/0.1-e00-t00/sources/wisecoco-top070am01wt-20261212/ACCESS.tsv` |
| DXQ Display（`dxqdisplay.com`）、SHTDO（`shtdo.com`）、DisplayModule（`displaymodule.com`）、Waveshare、Focus LCDs、BuyDisplay（EastRising）、Newhaven | DXQ 首页可访问，但 `dxq-6-67-inch-amoled-flexible-display-2400x1080-mipi-touch/` 及分类页返回 HTTP 403（其 `DXQ667003-V0` 改由上方负责人归档的 3 张截图按 ADR-0093 纳入，官网页面仍因 403 未能核验）；DisplayModule `DMKDO0700FHCA` 与 OLED 目录页返回 HTTP 404（6.01″ `DMKDO06001BCA` 已在补充一列入）；Waveshare 5.5″ HDMI AMOLED 网页连接超时（`000ERR`）；Focus 与 BuyDisplay OLED 页返回 HTTP 403；Newhaven OLED 目录仅列 ≤1.91″ 小尺寸屏；SHTDO 首页未给 7″ AMOLED 公开 PDF | 除 `DXQ667003-V0` 按 ADR-0093 改用负责人归档截图纳入外，其余未取（下表） | 项目组工件目录 `kyto/0.1-e00-t00/sources/dxq-amoled-20261212/ACCESS.tsv`、`amoled-scope-scan-20261212/ACCESS.tsv` |
| Linux 主线源码核查（`torvalds/linux`） | `panel-visionox-vtdr6130.c`（提交 `2349183d32`、`dd336686fa`、`74b7c75f7d`）实证 `VTDR6130` 支持 6.67″ `1080×2400` 无 DSC 4 线 RGB888 Video Mode 与 5.48″ `1080×1920` Command Mode + TE；`panel-chipone-icna35xx.c`（提交 `c7e6e95444`）实证 `ICNA3512` 7.0″ `1080×1920` 驱动采用 Command Mode + DSC 1.1 | 源码只作 `参考（源码）`，不作 P01 制造商标称出处（R03）；复用为 `TOH070XVT-02C`、华御智能 7.0″、`TOH548XVT-02C` 与 `DXQ667003-V0`（若实为 `VTDR6130`）的参考源码 | `linux-vtdr6130-init`；`linux-vtdr6130-dsc`；`linux-vtdr6130-rp6`；`linux-icna35xx` |

| 不取的件 | 对角线、分辨率 | 规则与理由 | 出处 |
| --- | --- | --- | --- |
| Wisecoco 7″ `1920×1080` AMOLED（零售通称 `TOP070AM01WT-HB`） | 7″，1920 × 1080 | R03：制造商官网页面 `wc-7in-page` 带价格与购物车，且未印型号 `TOP070AM01WT-HB`、无规格书 PDF、未写有效显示区/外形/总厚/驱动 IC/HDMI 驱动板规格；`TOP070AM01WT-HB` 手册仅见第三方镜像站（如 `manuals.plus`），按 R03 不作参数出处，亦不在 ADR-0093 局部放宽名单内 | `wc-7in-page`；`wisecoco-top070am01wt-20261212/ACCESS.tsv` |
| Panox Display `PO070FMTO` | 7.0″，1080 × 1920 | 同玻璃平台（AA `87.1344 × 154.9056 mm`，外形 `89.13 × 160.91 × 1.1 mm`，`SH8804B`），但其公开规格书 `panox-po070-ds` 每页页眉均印 “Confidential”，且所链 AliExpress 渠道跳转失败（302ERR）；同几何平台已有无保密页眉的 `TOH070XVT-02C`，同 `SH8804B` 方向已有第 181 批纳入的宇锡 `YX070AMSHA01` | `panox-po070-page`；`panox-po070-ds` p.1–p.20；`panox-po070fmto-20261212/ACCESS.tsv` |
| DisplayModule `DMKDO0700FHCA` 与 `DMKDO06001BCA` | 7.0″ 1080×1920；6.01″ 1080×2160 | `DMKDO0700FHCA` 网页返回 HTTP 404，制造商规格书未取得（R03）；`DMKDO06001BCA` 已在[补充一](#补充一60189-的-dsi-裸面板)列入并完成 D1–D3 比较，本节不重复占位 | `amoled-scope-scan-20261212/ACCESS.tsv`；本提案补充一（`koine@d88c56d7:docs/proposals/kyto-screen-landscape.md:434`、`:511–534`） |
| Tailor Pixels `TOQ667XHT-01C`（6.67″ 裸面板） | 6.67″，1080 × 2400 | R03：Tailor Pixels 站内与站点地图未检出 `TOQ667XHT-01C` 页面，PDF 返回 404；6.67″ `20:9` 裸面板方向已由第 181 批纳入的东星强 `DXQ667003-V0` 承接 | `tailorpixels-toq667xht-20261212/ACCESS.tsv` |
| Tailor Pixels `TOH639XVT-02C` 与 6.52″ 条屏 | 6.39″ 1080×2340；6.52″ 840×2520 | `TOH639XVT-02C` 规则上能通过（18 页公开 PDF，`69.84 × 150.42 × 0.798 mm`，驱动 IC `SD5207`），但 6 个名额已按 ADR-0093 分别覆盖 3 个公开 R03 候选与 3 个负责人指定额外候选，且 `SD5207` 在 Linux 主线无对应无 DSC Video Mode 实证；6.52″ 为 `3:1` 超长条屏，不合横握比例 | `tp-toh639-ds` p.1、p.4；`tailorpixels-toq667xht-20261212/product-sitemap.xml` |
| Wisecoco 6.7″ `2400×1080` 柔性 AMOLED | 6.67″，1080 × 2400 | R03：带价格与购物车的商店页，无型号、无 PDF 规格书、无驱动 IC 与引脚定义 | `wc-6p7in-page` |
| Focus LCDs / BuyDisplay OLED、Newhaven OLED、Waveshare 5.5″ HDMI AMOLED | — | Focus 与 BuyDisplay OLED 页返回 403，未绕过；Newhaven OLED 目录均为 ≤1.91″（超出 5–7.3″）；Waveshare 网页连接超时（`000ERR`） | `amoled-scope-scan-20261212/ACCESS.tsv` |

### 补充三的候选

前 3 个为公开制造商资料通过 R03 的候选，后 3 个为按 [ADR-0093](../decisions/0093-kyto-third-screen-supplement-count.md) 与负责人第 180、181 批局部放宽 R03、以已归档 11 张本地截图作比较输入的额外候选。

| 候选 | 制造商与型号 | 类别 | 取它的理由 | 主要代价 |
| --- | --- | --- | --- | --- |
| Tailor Pixels `TOH070XVT-02C`（公开 R03） | Tailor Pixels Technology Co., Ltd.：`TOH070XVT-02C`（图纸标题栏印 `TOH070XVT-01C`，产品页正文印 `TOQ070XVT-01C`，两值并存；带 On-Cell 触摸 `FT3519`） | 原生 MIPI DSI（4 线）裸面板（产品页另列可选转换板 `AD Board Options`；在 CM5 上可按 ADR-0092 走路线 C HDMI 转换板兜底或路线 A 0.2 原生 eDPI 实测）；刚性 LTPS AMOLED（S01 的 OLED 类） | 精准命中 ADR-0092 主画图方向（7.0″ 真 `16:9` `1080×1920`，外形 `89.1344 × 160.9056 × 1.028 mm`，AA `87.1344 × 154.9056 mm`，屏占比约 94.1 %，比补充二最薄最窄的 `E70RF` 再矮 9.57 mm、薄 0.93 mm，计算）；51 页公开制造商规格书完整给出 39 针主座、10 针触摸座、片上 EL PMIC 仅需 `VBAT` 4.2 V 供电、上下电时序与 −20 至 +70 °C 可靠性试验；有硬件 `TE` 脚（第 31 脚） | 驱动 IC 为 `ICNA3512`：主线参考源码 `linux-icna35xx` 为 Command Mode + DSC 1.1，无公开无 DSC Video Mode 或 60 Hz 无 DSC Command Mode 初始化序列（P10、P25），走路线 C 依赖可选 HDMI 转换板（板尺寸、桥片与原理图均未知），走路线 A 须 0.2 取得非 DSC 初始化并实测 RP1 eDPI；电流未标称（标称功耗未知）；OLED 寿命 T50 未知（S01）；无公开零售渠道（CP-2 未取得） |
| DFRobot `DFR1262`（公开 R03） | DFRobot（套件商，SKU `DFR1262`；面板规格书文号 `DFX-TM667009`，面板厂未印）：6.67″ 柔性 AMOLED + 随附 MIPI-to-HDMI 驱动板（套件无触摸支持；面板规格书另列触摸 IC `FT3658U`，两值并存） | 非原生：HDMI 输入 AMOLED 面板模块（占补充三至多 2 个非原生名额中的第 1 个，整份提案合计第 2 个非原生候选，ADR-0092 决策 2；面板侧为 MIPI 40 针）；柔性 AMOLED（S01 的 OLED 类） | 精准命中 ADR-0092 变体方向（6.67″ `20:9` `2400×1080` 柔性 AMOLED，外形 `162.56 × 74.46 mm`、最大厚 `1.2 mm`，AA `154.56 × 69.552 mm`）；随附 MIPI-to-HDMI 驱动板与排线、官方明确兼容 Raspberry Pi 4/5，直接复用 BCM2712 HDMI 开发显示路径（`P26: 相同`），避开 `ICNA3511A` 闭源初始化与 S-Wire 外置 AMOLED PMIC 复杂度；拥有公开官方 GitHub 27 页规格书与 DFRobot 官方商店（`$199.00` 现货 13 件）及 Fab.to.Lab 两个可访问 CP-2 渠道；规格书给出了 `T95 ≥ 300 h (25 °C)` 的寿命条目（P14） | 套件 HDMI 驱动板刷新率固定 `50 Hz`（非 60 Hz，P11）；占用 CM5 `HDMI0`，整机仅余单路外接 `HDMI1`（测试接口，P23）；驱动板外形尺寸、精确总厚、桥接芯片型号、原理图与 EDID 均未知（P13、P31）；柔性裸片需前盖板与背面刚性衬板支撑，且无 IP/湿热防护（P31）；未给 OLED T50 寿命与标称电流（仅商店页写典型约 3 W，P17）；`dfr1262-ds` 部分嵌入图带上游保密水印；工作温度存在商店页（−20 至 +60 °C）与规格书可靠性试验（−20 至 +70 °C 表面温度）两值并存 |
| Tailor Pixels `TOH548XVT-02C`（公开 R03） | Tailor Pixels Technology Co., Ltd.：`TOH548XVT-02C`（带 On-Cell 触摸 `CST3548`） | 原生 MIPI DSI（4 线）裸面板（无控制板）；刚性 LTPS AMOLED（S01 的 OLED 类） | 本节唯一在公开规格书中明确写出 **`Video Mode 60Hz`**（p.7 Note 3）且采用 **`VTDR6130`** 驱动 IC 的原生 4 线 MIPI DSI AMOLED：5.48″ 真 `16:9` `1080×1920`，外形仅 `70.16 × 126.77 × 0.86 mm`（全提案最薄），AA `68.26 × 121.34 mm`（屏占比约 93.1 %）；`linux-vtdr6130-init`/`dsc`/`rp6` 直接实证 `VTDR6130` 同时支持无 DSC 4 线 RGB888 原生 Video Mode 与 Command Mode + TE（主座第 11 脚引出 `TE`），60 Hz 像素时钟约 `131.6 MHz`、每线约 `789.5 Mbit/s`（计算，远低于 RP1 上限），不占 HDMI、零桥片、完美承接 ADR-0092 路线 A 两阶段演进；片上供电仅需 `VBAT` 4.2 V + `VCI` 3.3 V + `VDDIO` 1.8 V | 尺寸为 5.48″，小于 ADR-0092 主画图 7.0″ 与变体 6.67″（有效显示区宽度比 `TOH070XVT-02C` 窄 `33.57 mm`，若用于 `M00/T01` v3 须形态重算）；本模组 60 Hz 无压缩初始化序列未随规格书公开（P25）；电流写 `TBD`（标称功耗未知，P17）；OLED 寿命 T50 未知（S01）；无公开零售渠道（CP-2 未取得）；规格书 p.12 带上游保密水印、p.13 含上游屏厂版权声明 |
| 宇锡科技 `YX070AMSHA01`（ADR-0093 额外候选） | 深圳市宇锡科技（品牌 `宇锡`）：`YX070AMSHA01`（带 On-Cell 触摸 `FT3519T`；淘宝另有 `YX070AMSHA01GT` 选项） | 原生 MIPI DSI（4 线）裸面板（无控制板，39 针主 FPC 含片上电源 IC）；刚性 LTPS AMOLED（S01 的 OLED 类） | 命中 ADR-0092 主画图 7.0″ `16:9`（`89.1344 × 160.9056 × 1.095 mm`，AA `87.1344 × 154.9056 mm`，屏占比 94.1 %），机械图直接标出完整四边黑边（左/右/上各 `1.00 mm`、下 FPC 侧 `5.00 mm`）与四层叠层明细（`0.14 + 0.255 + 0.5 + 0.2 = 1.095 ± 0.15 mm`），39 针引脚表完整含 `TE`（第 31 脚）与片上电源 `VBAT`（第 4–8 脚），提供不同于 `ICNA3512` 的 `SH8804B` 驱动 IC 备选与国内淘宝零售标价对照（¥476 + 运费 ¥12，仅作 CP-2 比较输入） | 仅以负责人归档 5 张截图作比较输入（无完整 PDF 规格书）；`SH8804B` 无公开手册亦无本仓已下载 Linux 主线驱动实证，刷新方式、刷新率、电压范围、电流/功耗、工作温度、连接器精确料号、初始化序列与 OLED 寿命 T50 全部未知；淘宝销量极低（截图标 `已售 3`），正式采购前须补取完整规格书与协议资料 |
| 华御智能 7.0″ AMOLED（ADR-0093 额外候选） | 华御智能（`Winfull Intelligent`）：无印刷厂内型号（记作华御智能 7.0″ AMOLED，带 On-Cell 触摸 `FT3519`） | 原生 MIPI DSI 裸面板（截图仅印 `MIPI`/`39pin`，通道数未印、记“未知”；无控制板，39 针主座 + 10 针触摸座）；刚性 LTPS AMOLED（S01 的 OLED 类） | 与 `TOH070XVT-02C` 共享同一 7.0″ `16:9` 玻璃平台（`89.1344 × 160.9056 × 1.028 mm`、AA `87.1344 × 154.9056 mm`）与同款 `ICNA3512` + `FT3519` 芯片组，参数表额外明印 `Frame Rate: 60/90/120/144Hz`，为 `TOH070XVT-02C` 提供直接的国内淘宝零售价格对照（店铺优惠后 ¥377.5 / 优惠前 ¥379.5 + 运费 ¥6，48 小时内发货，仅作 CP-2 比较输入） | 仅以负责人归档 3 张截图作比较输入（无引脚表、无电压/电流/功耗、无工作温度、无上下电时序、无初始化序列、无 OLED 寿命 T50，全标未知）；无印刷厂内型号，且 10 针触摸座印作 `OK-F501-10235`（与 `TOH070XVT-02C` 的 `OK-F501-10325` 差 1 位）；`ICNA3512` 同面临无公开 60 Hz 无 DSC 初始化序列问题；截图标 `已售 0` |
| 东星强 `DXQ667003-V0`（卖家报 `VTDR6130`，ADR-0093 额外候选） | 东星强：`DXQ667003-V0`（带 On-Cell 触摸；驱动 IC 印刷截图未写，卖家口头确认 `VTDR6130`，两值并存见 P13） | 原生 MIPI DSI（4 线）裸面板（无控制板，40 针主 FPC，无片上 EL PMIC）；柔性 AMOLED（S01 的 OLED 类） | 命中 ADR-0092 变体 6.67″ `20:9`（`165.16 × 71.532 × 0.36 mm`，AA `154.56 × 69.552 mm`，屏占比约 91.0 %），裸屏标称厚度仅 `0.36 mm`（不含护盖与背衬），明印 `60Hz` 与工作温度 `−20 ~ 70 °C`、40 针引脚表引出 `TE`（第 22 脚）；若实机驱动 IC 经正式规格书/样件核实确为 `VTDR6130`，按 `linux-vtdr6130-init` 参考消隐跑无压缩 60 Hz 仅约 `164.26 MHz` / `985.56 Mbit/s`（计算，在 RP1 上限内），可成 6.67″ 原生 60 Hz 路线 A 裸屏方案 | 印刷截图未印驱动 IC 与触摸 IC，卖家口头所报 `VTDR6130` 未见印刷规格书（官网页面 403 未能核验，第 181 批另记官网曾标 `NT37701`，风险最高，必须凭正式规格书/样件核实）；40 针主座直接引出 `ELVDD`/`ELVSS`/`AVDD`/`OLED_EN`/`EL_CTRL(Swire)`，载板须外置 S-Wire AMOLED PMIC（比片上 PMIC 面板更复杂）；引脚图带 `CSOT Confidential` 水印；各轨电压、电流/功耗、上下电时序、上下单边黑边、连接器料号、初始化序列、T50 寿命与 CP-2 零售价均未知；柔性裸片须刚性护盖与背衬 |

**显示技术（R08）与 S01 烧屏/寿命核查**：本节全部 6 个候选均属于研究 S01 五类（`koine@d88c56d7:docs/research/kyto-target/s-display.md:82`）中的 **OLED（AMOLED，有源矩阵有机发光二极管）**。
- **取 AMOLED 的理由（R08）**：常规透射式 TFT LCD 在 7.0″ 真 `16:9` 一档因背光模组与封边限制，外形高度与厚度难以进一步压缩（参见补充二最窄最薄的 7.0″ `16:10` LCD `E70RF` 为 `160.80 × 98.70 × 1.96 mm`）；窄边薄型 AMOLED 自发光、无背光模组，可将 7.0″ `16:9` 外形压至 `160.91 × 89.13 × 1.028–1.095 mm`（较 `E70RF` 矮约 9.57 mm、薄约 0.87–0.93 mm）、将 6.67″ `20:9` 柔性模组压至 `162.56 × 74.46 × 1.2 mm`（`DFR1262`）或裸片 `165.16 × 71.532 × 0.36 mm`（`DXQ667003-V0`）、将 5.48″ `16:9` 裸片压至 `126.77 × 70.16 × 0.86 mm`，满足 ADR-0092 决策 1、4 下统一 5 行 `60 mm` 键盘全系维持横握 `W > H` 比例与超薄机身的目标。
- **S01 烧屏与寿命数据核查（`koine@d88c56d7:docs/research/kyto-target/s-display.md:95`）**：计算器状态栏、软键标签与可信标示长时间静止，S01 要求 OLED 候选写出有出处的寿命与烧屏数据。经逐页/逐图核查 6 个候选的全部已归档资料：
  - `TOH070XVT-02C`（`tp-toh070-ds`）：未标称像素寿命 T50 或烧屏时间，**寿命 T50：未知**；残影/烧屏试验条件：未知。
  - `DFR1262`（`dfr1262-ds` p.16，内嵌图带上游保密水印，经 `cp2-dfr1262` 所链官方仓库取得；负责人第 180 批与 ADR-0093 决策 3 核准仅引标称值）：光学表给出 **`Lifetime: T95, 25 °C ≥ 300 hrs`**（仅 T95 下限，亮度降至初始 95 % 的时间）；**亮度半衰寿命 T50：未知**；静态烧屏/残影指标：未知。
  - `TOH548XVT-02C`（`tp-toh548-ds`）：未标称像素寿命 T50，**寿命 T50：未知**；p.21 质量检验表第 6 项仅将 `Image sticking`（残影）列为 `Major` 外观不良判项，未给出静态点亮小时数门槛。
  - 宇锡 `YX070AMSHA01`（`yuxi-listing`、`yuxi-params`、`yuxi-dwg`、`yuxi-pinout`、`yuxi-photo`）：归档截图均未载寿命或烧屏数据，**寿命 T50：未知**；残影/烧屏指标：未知。
  - 华御智能 7.0″ AMOLED（`winfull-params`、`winfull-dwg`、`winfull-listing`）：归档截图均未载寿命或烧屏数据，**寿命 T50：未知**；残影/烧屏指标：未知。
  - 东星强 `DXQ667003-V0`（`dxq-params`、`dxq-dwg`、`dxq-pinout`（截图带 CSOT Confidential 水印，负责人第 181 批核准仅引标称值））：归档截图均未载寿命或烧屏数据，**寿命 T50：未知**；残影/烧屏指标：未知。
  - 按 ADR-0092 决策 5，全部 6 个候选缺失的 T50 寿命均如实标为“未知”，记为选型 ADR（D5）须权衡的代价及 0.2 样件验收/长期使用策略（如静态界面微移、息屏超时、深色主题）的输入，不估计、不推断。
- **S01 其余四类未列理由（R08）**：透射式 TFT LCD 已在原提案（3 个）、补充一（2 个；补充一另含 1 个 6.01″ AMOLED `DMKDO06001BCA`，合计 3 个候选）与补充二（5 个）详列；半透反射式 TFT、反射式 Memory LCD（MIP）与电泳式电子纸在本节不列，理由同原提案的[显示技术](#显示技术)一节（`koine@d88c56d7:docs/proposals/kyto-screen-landscape.md:56–60`）。

**前提核对**：本节 6 个候选的标称对角线分别为 7.0″、6.67″、5.48″、7.0″、7.0″ 与 6.67″，均在 ADR-0061 决策 1 放宽后的横握 5–7.3″ 范围之内（7.0″ 亦落于翻盖 7–8.8″ 重叠区，本节按横握比较，ADR-0061 决策 2）；6 者均横向使用；均按 CM5 + kyto 自研载板写 D2（ADR-0039 决策 3）；5 个原生 DSI 候选均带 On-Cell 触摸层（`DFR1262` 面板规格书列有触摸但套件无触摸接入），6 者显示均不依赖触摸驱动，1.0 前不接触摸驱动（ADR-0039 决策 8）；候选总数 6 个在 ADR-0093 放宽后的 `≤6` 上限之内；接口方面，本节仅含 1 个 HDMI 输入 AMOLED 模块（`DFR1262`）与 5 个原生 MIPI DSI AMOLED 裸面板（其中 4 款标称 4 线，华御智能截图仅印 `MIPI`/`39pin`、通道数标称未知，主线参考 4 线；7.0″ 与 6.67″ 裸面板在 0.1–0.3 亦保留路线 C 外配 HDMI 转换板兜底），在 ADR-0092 决策 2 放宽后的非原生上限（补充三至多 2 个 HDMI 模块，本任务合计至多 3 个非原生；现仅用 2/3）之内；SoC 一侧分别为 RP1 MIPI DSI 与 BCM2712 HDMI，均在 [ADR-0049](../decisions/0049-krepi-display-input-connections.md) 决策 5 的显示接口一句之内（`koine@d88c56d7:docs/decisions/0049-krepi-display-input-connections.md:60`）。原提案[前提](#前提)一节的决策 9 一条已随本节加写 ADR-0092 与 ADR-0093。

**非原生候选的理由与代价（ADR-0092 决策 2；R01）**：
取 `DFRobot DFR1262`（以及在路线 C 下为 7.0″ 或 6.67″ 裸面板外配 HDMI-to-MIPI 转换板）的理由，是负责人第 174、175 批决定与 ADR-0092 决策 1–3：商用高刷/柔性手机级 AMOLED 驱动 IC（`ICNA3511A`、`ICNA3512`、`SH8804B` 等）的寄存器手册受原厂 NDA 限制，主线开源驱动多为 Command Mode + DSC，现行 Linux `rp1-dsi` 仅以无 DSC Video Mode 送像素；采用 HDMI 输入模块（或路线 C 转换板）可将面板初始化、AMOLED PMIC 时序与 DSC 封装在驱动板内，让自研微内核 `krepi` 直接复用 BCM2712 HDMI 开发显示路径，确保 0.1–0.3 进度零卡死。与原生 DSI 候选（`TOH548XVT-02C`、核实 IC 后的 `DXQ667003-V0` 及路线 A 下的 7.0″ 裸面板）相比，其代价如下：

| 项 | 非原生 HDMI 模块（`DFRobot DFR1262`） | 裸面板走路线 C（外配 HDMI 转换板，如 7.0″ 三款） | 原生 DSI 候选（`TOH548XVT-02C` / 路线 A） |
| --- | --- | --- | --- |
| 占用 CM5 的 HDMI 与对外接显示（P23） | 占用 CM5 `HDMI0`，余下 `HDMI1` 即测试接口的外接 HDMI（ADR-0041 决策 36；R06），整机无第二路对外 HDMI；两个 MIPI 口空出 | 同左（走路线 C 时占用 `HDMI0`，余 `HDMI1`）；若 0.2 路线 A 跑通则移除转换板，恢复双路外接 HDMI | 不占 HDMI，两路 HDMI 均留给外接显示；产品屏加两路外接 HDMI 共三屏，在 `cm5-ds` §2.5 三屏上限内 |
| 资料公开度（P02、P13、P25） | 面板 27 页 PDF 公开（部分嵌入图带上游保密水印，第 180 批核准），但随附 HDMI 驱动板尺寸、总厚、桥片型号、原理图与 EDID 均未公开（未知）；刷新率锁死 `50 Hz` | `TOH070XVT-02C` 面板 51 页 PDF 公开，宇锡/华御仅有归档截图；配套 HDMI 转换板均无公开型号、尺寸、原理图与 EDID（未知） | `TOH548XVT-02C` 面板 29 页 PDF 公开且明写 `Video Mode 60Hz`；`linux-vtdr6130-*` 公开了无 DSC Video Mode 与 Command Mode + TE 参考实现（`DXQ667003-V0` 须先核实驱动 IC） |
| 机内空间与厚度（P31） | 面板最大厚 `1.2 mm`；随附 HDMI 驱动板与 MIPI 转接板精确尺寸/厚度未知，机内须按 ADR-0092 决策 3 预留 `50 × 50 × 6.5 mm` 舱位 | 面板厚 `1.028–1.095 mm`；转换板精确尺寸/厚度未知，同需预留 `50 × 50 × 6.5 mm` 舱位（路线 A 跑通后腾出） | 无需机内驱动板舱位；面板厚 `0.86 mm`（`TOH548XVT-02C`）或裸片 `0.36 mm`（`DXQ667003-V0`，另须护盖/背衬与外置 S-Wire PMIC） |
| 供电与功耗（P16、P17） | 驱动板经 5 V Micro USB 独立供电，商店页标称典型约 3 W（各轨精确电流未知）；单独供电与 CM5 断电防反灌关系同原提案 `:210` 须在载板设计中受控 | 7.0″ 面板片上 EL PMIC 仅需 `VBAT` 4.2 V + 逻辑/模拟轨（电流未知）；转换板供电与功耗未知 | 由载板统一受控上电，无桥片额外功耗（`TOH548XVT-02C`、`YX070AMSHA01`、`TOH070XVT-02C` 为片上电源 IC；`DXQ667003-V0` 需外置 S-Wire AMOLED PMIC；各款标称电流均未知） |
| 工作温度（P18） | 商店页 −20 至 +60 °C（上限低于常规 −20 至 +70 °C）；规格书可靠性试验 `Ta −20 °C` 至 `Ts +70 °C`（两值并存） | `TOH070XVT-02C` 面板 −20 至 +70 °C；宇锡、华御及转换板工作温度未知 | `TOH548XVT-02C` 与 `DXQ667003-V0` 均为 −20 至 +70 °C |

### 补充三的一览

下表只摘录，各格的出处、参考（源码）与计算的细节见下文同编号的格。

| 项 | Tailor Pixels `TOH070XVT-02C` | DFRobot `DFR1262` | Tailor Pixels `TOH548XVT-02C` | 宇锡 `YX070AMSHA01`（ADR-0093） | 华御智能 7.0″ AMOLED（ADR-0093） | 东星强 `DXQ667003-V0`（ADR-0093） |
| --- | --- | --- | --- | --- | --- | --- |
| 对角线（P04） | 7.0″（计算 7.00″） | 6.67″（计算 6.67″） | 5.48″（计算 5.48″） | 7″（计算 7.00″） | 7.0″（计算 7.00″） | 6.67″（计算 6.67″） |
| 类别（P03） | 原生 4 线 MIPI DSI 裸面板（另列可选转换板）；刚性 LTPS AMOLED | 非原生 HDMI 输入模块（随附驱动板）；柔性 AMOLED | 原生 4 线 MIPI DSI 裸面板；刚性 LTPS AMOLED | 原生 4 线 MIPI DSI 裸面板；刚性 LTPS AMOLED | 原生 MIPI DSI 裸面板（通道数未印，未知）；刚性 LTPS AMOLED | 原生 4 线 MIPI DSI 裸面板；柔性 AMOLED |
| 分辨率与原生方向（P06、P07） | 1080 × 1920（16:9），原生竖屏，横用转 90°/270° | 1080 × 2400（20:9，SPR），原生竖屏，横用转 90°/270° | 1080 × 1920（16:9，Rendering），原生竖屏，横用转 90°/270° | 1080 × 1920（16:9，Rendering），原生竖屏，横用转 90°/270° | 1080 × 1920（16:9），原生竖屏，横用转 90°/270° | 1080 × 2400（20:9），原生竖屏，横用转 90°/270° |
| 有效显示区（P05） | 87.1344 × 154.9056 mm（横用 154.9056 × 87.1344） | 69.552 × 154.56 mm（横用 154.56 × 69.552） | 68.26 × 121.34 mm（横用 121.34 × 68.26） | 87.1344 × 154.9056 mm（横用 154.9056 × 87.1344） | 87.1344 × 154.9056 mm（横用 154.9056 × 87.1344） | 69.552 × 154.56 mm（横用 154.56 × 69.552） |
| 面板外形（P31） | 89.1344 × 160.9056 mm（图 `89.13±0.15 × 160.91±0.15`） | 74.46 × 162.56 mm（CG Outline，±0.15） | 70.16 × 126.77 mm | 89.1344 × 160.9056 mm（图 `89.13±0.15 × 160.91±0.15`） | 89.1344 × 160.9056 mm（图 `89.13±0.15 × 160.91±0.15`） | 71.532 × 165.16 mm（柔性裸片含下端 COP 颈部） |
| 四边余量：左 / 右 / 上 / 下（FPC 侧）（P05、P31） | 1.00 / 1.00 / 上下合计 6.00 mm（上下单边未知） | 2.454 / 2.454 / 3.38 / 4.62 mm（计算） | 左右合计 1.90 / 上下合计 5.43 mm（单边未知） | **1.00 / 1.00 / 1.00 / 5.00 mm**（图纸直标） | 1.00 / 1.00 / 上下合计 6.00 mm（上下单边未知） | 0.99 / 0.99（对称计算）/ 上下合计 10.60 mm（上下单边未知） |
| 有效显示区占外形面积（计算） | 94.1 % | 88.8 % | 93.1 % | 94.1 % | 94.1 % | 91.0 % |
| 面板总厚（P31） | 1.028 mm（含 POL/泡棉；侧视图 `(1.01)`） | 最大 1.2 mm（商店页；PDF 字迹不可辨） | 0.86 ± 0.1 mm（不含保护膜） | 1.095 ± 0.15 mm（含 POL/泡棉） | 1.028 mm（含 POL/泡棉；侧视图 `(1.01)`） | 0.36 mm（柔性裸片，不含护盖/背衬；`FPC=0.14 mm`） |
| 驱动板外形与总厚（P31） | 可选转换板：未知（本件裸面板交付） | 未知（机内按 ADR-0092 留 50×50×6.5 mm 舱位） | 不适用（原生 DSI 裸面板） | 不适用（裸面板；若路线 C 外配板则未知） | 不适用（裸面板；若路线 C 外配板则未知） | 不适用（裸面板；载板须外置 S-Wire PMIC） |
| 触摸（P15） | On-Cell `FT3519`（I²C，10 点）；1.0 不接 | 套件明确注明无触摸接口；规格书列 `FT3658U`（两值并存）；1.0 不接 | On-Cell `CST3548`（I²C）；1.0 不接 | On-Cell `FT3519T`（I²C）；1.0 不接 | On-Cell `FT3519`（另示 10 针 TFPC）；1.0 不接 | On-Cell（IC 未知，I²C 引脚见主座）；1.0 不接 |
| 接口与线数（P09） | 面板侧 MIPI DSI 4 线（39 针） | 套件标准 HDMI；面板 MIPI DSI 4 线（40 针） | 面板侧 MIPI DSI 4 线（39 针） | 面板侧 MIPI DSI 4 线（39 针） | 面板侧 MIPI（39 针；通道数截图未印，标称未知，参考源码 4 线） | 面板侧 MIPI DSI 4 线（40 针） |
| 驱动 IC（P13） | `ICNA3512` | 面板 `ICNA3511A`；HDMI 桥片未知 | `VTDR6130` | `SH8804B` | `ICNA3512` | 印刷截图未写（未知）；卖家口头确认 `VTDR6130`（第 177、181 批；官网 403 未核验，两值并存） |
| 自发光调光与寿命 T50（P14、S01） | 自发光；调光未知；**T50：未知** | 自发光；调光未知；**T95 ≥ 300 h，T50：未知** | 自发光；DCS `51h` 调光；**T50：未知** | 自发光；调光未知；**T50：未知** | 自发光；调光未知；**T50：未知** | 自发光（外置 S-Wire PMIC）；调光未知；**T50：未知** |
| 刷新方式与刷新率（P10、P11） | 模式未知（光学注 60 Hz）；主线 `linux-icna35xx` 为 Command + DSC 1.1 | 套件固定 **50 Hz**（HDMI）；面板模式未知 | 明写 **`Video Mode 60Hz`** 且引出 `TE`；主线 `linux-vtdr6130-*` 双栖实证 | 刷新方式与刷新率：未知（主座引出 `TE`） | 明印 **`60/90/120/144Hz`**；刷新方式未知（主线 `linux-icna35xx` 为 Command + DSC 1.1） | 明印 **`60Hz`**；刷新方式未知（主座引出 `TE`；若为 `VTDR6130` 见主线双栖参考） |
| 标称功耗（P17） | 未知 | 规格书未知；商店页典型约 3 W（5 V） | 未知（标 `TBD`） | 未知 | 未知 | 未知 |
| 工作温度（P18） | −20 至 +70 °C | −20 至 +60 °C（商店页）/ `−20~+70 °C` 表面（两值并存） | −20 至 +70 °C | 未知 | 未知 | −20 至 +70 °C（存储 −30 至 +80 °C） |
| CP-2（P28，2026-12-12） | 未取得（B2B 询盘） | DFRobot `$199.00`（现货 13）；Fab.to.Lab `16,889 INR` | 未取得（B2B 询盘） | 淘宝 `¥476` + 运费 `¥12`（已售 3；比较输入） | 淘宝优惠后 `¥377.5`（前 `¥379.5`）+ 运费 `¥6`（已售 0；比较输入） | 未取得（未归档价格页；官网 403） |

### 补充三 D1：Tailor Pixels TOH070XVT-02C

参数取自制造商公开规格书 `tp-toh070-ds`（51 页，Rev A0，2024-09-05）与无价格、无购物功能的制造商产品页 `tp-toh070-page`（同负责人第 116 批读法）。驱动 IC `ICNA3512` 的芯片数据手册未公开，只在规格书未写的项上引用 Linux 主线驱动 `linux-icna35xx` 作参考（源码）。

| 编号 | 参数 | 标称（制造商） | 出处 | 参考（源码）或计算（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | Tailor Pixels Technology Co., Ltd.；封面型号 `TOH070XVT-02C`（带 On-Cell 电容触摸 `FT3519`）。同一制造商资料三处写法并存：规格书封面 `TOH070XVT-02C`、机械图标题栏 `TOH070XVT-01C`、产品页正文 `TOQ070XVT-01C`（不择一，见[两值并存](#补充三的两值并存与资料中的不一致)）。无触摸型号：未列，未知；上游玻璃厂：未写，未知 | `tp-toh070-ds` p.1、p.5、p.48 标题栏；`tp-toh070-page` | — |
| P02 | 资料 | 规格书 51 页（页脚 `Page n of 51`，与 PDF 页号同）；修订栏 `Rev A0`，`Issue Date 2024-9-5`，`Description: Draft`；机械图（p.48）修订栏 `Rev 01`，`Date 2024.05.29`，`Notes: Primary`；PDF 元数据创建 2024-09-08、修改 2026-11-09。驱动 IC 数据手册与面板初始化代码：未公开，未知。可选转换板规格书：未公开，未知。链接、查询日期与 SHA-256 见[补充三的出处](#补充三的出处) | `tp-toh070-ds` p.1、p.4、p.48；`tp-toh070-page` | — |
| P03 | 类别 | 原生 MIPI DSI（4 线）裸面板（39 针主 FPC 经片上 EL PMIC 接面板，无内置控制板）；制造商产品页另列 `AD Board Options: Converter support display and touch function`（可选转换板，可作 ADR-0092 路线 C 兜底）。AMOLED，Active Matrix TFT，LTPS；属 S01 的 OLED 类，取它的理由见[补充三的候选](#补充三的候选) | `tp-toh070-ds` p.5 §1、p.6 §2.1；`tp-toh070-page` | — |
| P04 | 对角线 | 7.0″（封面 `7.0″`、规格表 `Screen Size (inch): 7.0`） | `tp-toh070-ds` p.1、p.5 §1 | 计算：由有效显示区 √(87.1344² + 154.9056²) / 25.4 ≈ 6.997″（7.00″） |
| P05 | 有效显示区；四边余量 | `87.1344 (H) × 154.9056 (V) mm`（规格表与机械图 AA 同值）；偏光片 POL `(88.83) × (156.59) mm`（读图）。四边余量见[补充三的四边余量与面板总厚](#补充三的四边余量与面板总厚p05p31) | `tp-toh070-ds` p.5 §1、p.48 正视图（读图） | 计算：AA 占外形面积 87.1344 × 154.9056 / (89.1344 × 160.9056) ≈ 94.1 %；长宽比 154.9056 / 87.1344 = 1.778（真 16:9） |
| P06 | 分辨率 | `1080 (W) × 1920 (H)`；`PPI: 315`；像素排列 `V-style4`（非标准 RGB 竖条，子像素排布细节未详述） | `tp-toh070-ds` p.5 §1、p.48 正视图 | 计算：按有效显示区像素间距 87.1344 / 1080 = 0.08068 mm（两向同），约 314.8 ppi；每帧 2,073,600 像素，为 `E70RF`（1200 × 1920）的 0.90 倍、1024 × 600 的 3.375 倍 |
| P07 | 原生方向；横用所需的旋转；控制器能否交换行列 | 原生竖屏：`1080*1920`，1080 沿 `87.1344 mm` 短边，FPC 在下沿短边（读图）。横用需旋转 90° 或 270°，取哪一个看整机安装方向，不在本任务（R05）。面板座无扫描方向脚；控制器能否交换行列：驱动 IC 手册未公开，未知 | `tp-toh070-ds` p.5、p.6、p.48 正视图（读图） | 横用时为 `1920 × 1080`，有效显示区 `154.9056 × 87.1344 mm` |
| P08 | 像素格式 | 规格书未明确写色深位数与 MIPI 数据包类型（未知）；像素排列 `V-style4` | `tp-toh070-ds` p.5 §1 | 参考（源码）：`linux-icna35xx:180,182` 中 `odin2portal_desc`（1080×1920 7″ `ICNA3512` 面板）为 `bpc = 8`、`MIPI_DSI_FMT_RGB888`；RP1 DSI 接受 RGB888/RGB666/RGB565（`linux-rp1-dsi:352–356`） |
| P09 | 接口与 DSI 通道数 | MIPI DSI 4 线（第 13–26 脚：D3、D0、CLK、D1、D2 五对，对间为地；产品页与规格书同）；可选转换板接口类型：产品页未写明为 HDMI 还是 USB-C，未知 | `tp-toh070-ds` p.6 §2.1；`tp-toh070-page` | 参考（源码）：`linux-icna35xx:181` 设 `lanes = 4` |
| P10 | 刷新方式与更新范围 | 规格书未写视频模式或命令模式，亦未写更新范围（未知）；主 FPC 引出硬件 `TE`（第 31 脚），常用于命令模式帧同步 | `tp-toh070-ds` p.6 §2.1 第 31 脚 | 参考（源码）：`linux-icna35xx:183–184` 的 `mode_flags` 不含 `MIPI_DSI_MODE_VIDEO`（属 Command Mode），`:79` 写 `0x35 0x00` 启用 TE，`:93–94,186–195` 启用 VESA DSC 1.1（`slice_width=540, slice_height=20, bpp=8`）；Linux `rp1-dsi` 仅以视频模式送像素（`linux-rp1-dsi:158–159,178–179`）且 `rp1_dsi_dma` 无硬件 DSC 编码器 |
| P11 | 刷新率与像素时钟；与 RP1 DSI 的 200 MHz 上限对照 | 规格书无视频时序表，像素时钟最小/典型/最大与刷新率可调范围均未知；仅在光学表与注 8 提及以 `60Hz` 测量闪烁（`Green127 60HZ`）。AC 特性表（p.10）仅给 MIPI D-PHY LP/HS 转换时间（如 `TLPX ≥ 50 ns`），未给 `UI` 范围 | `tp-toh070-ds` p.10 §5.1（读图；p.10 仅 §5.2 带残字水印，负责人第 180 批与 ADR-0093 决策 3 核准仅引标称值）、p.16 §8、p.20 Note 8 | 参考（源码）与计算：`linux-icna35xx:148–156` 给出的 165 Hz 参考消隐为 `htotal = 1080 + 98 + 1 + 23 = 1202`、`vtotal = 1920 + 20 + 1 + 15 = 1956`；按此消隐降跑无压缩 60 Hz 需像素时钟 1202 × 1956 × 60 ≈ 141.1 MHz、4 线 RGB888 每线约 846.4 Mbit/s，低于 RP1 上限 `200 MHz`（`linux-rp1-dsi-host:451`）与 `1500 Mbit/s`（`:306`）；但本面板是否开放 60 Hz 无 DSC 模式：未知 |
| P12 | TE 是否接到面板座 | 接到：第 31 脚 `TE`（`Tearing effect signal`，输出） | `tp-toh070-ds` p.6 §2.1 第 31 脚 | — |
| P13 | 驱动 IC 与其数据手册版本 | `ICNA3512`（Chipone 集创北方，图纸注 3 写 `Driver IC:集创ICNA3512`）。芯片数据手册版本：未公开，未知；可选转换板桥接芯片：未知 | `tp-toh070-ds` p.5 §1、p.48 Notes 3 | 参考（源码）：`linux-icna35xx:68–98,175–196`（`torvalds/linux@c7e6e95444`）含 `icna3512_init_sequence` 与 `odin2portal_desc`（不保证直接适用于本模组） |
| P14 | 背光与控制方式（AMOLED 自发光与寿命） | 自发光 AMOLED，无背光（无 LED 串与背光恒流电路）；通过主座 `VBAT` 供给片上 EL PMIC 驱动像素发光。亮度调光命令、PWM 频率范围与 DC/PWM 调光机制：规格书未写，未知。**S01 寿命/烧屏数据**：规格书未标称像素寿命 T50 或烧屏指标，**未知** | `tp-toh070-ds` p.5 §1、p.6 §2.1、p.16 §8 | 参考（源码）：`linux-icna35xx:302–310` 经 DCS 亮度命令控制（本面板协议未知） |
| P15 | 触摸层 | 有：On-Cell 电容式，最多 10 点，报点率 120 Hz；触摸控制器 `FT3519`（FocalTech 敦泰，图纸注 3）；接口为 I²C（主座第 33–38 脚引出 `TP_AVDD`、`TP_DVDD`、`TP_SDA`、`TP_SCL`、`TP_RESET`、`TP_INT`，另有一条 10 针独立 TFPC `OK-F501-10325`）；I²C 从地址：规格书未写，未知。1.0 不接触摸驱动（ADR-0039 决策 8） | `tp-toh070-ds` p.5、p.6 §2.1、p.12 §7.1–§7.3、p.13 §7.4、p.14 §7.7、p.48 Notes 3 | — |
| P16 | 供电（各电源轨） | `VDDI`（第 29 脚，DDIC 逻辑电源）`1.65 / 1.8 / 1.95 V`；`VCI`（第 30 脚，DDIC 模拟电源）`2.65 / 3.0 / 3.60 V`；`VBAT`（第 4–8 脚，片上 EL PMIC 输入）`4.0 / 4.2 / 4.8 V`；触摸 `TSP_AVDD` `2.8 / (2.8/3.0/3.3) / 3.6 V`、`TSP_VDDIO` `1.7 / (1.8/TSP_AVDD) / 3.6 V`。绝对最大值：`VCI ≤ 3.6 V`、`VDDIO ≤ 3.6 V`、`VBAT ≤ 7 V`、`TSP_AVDD 2.7–3.6 V`、`TSP_VDDIO 1.7–3.6 V`。逻辑电平 `VIH ≥ 0.70 × VDDI`、`VIL ≤ 0.30 × VDDI`（1.8 V 电平）。上电顺序（p.11 读图）：`VDDIO` 起（上升沿终点/`VCI` 起点至 `VCI` 终点 `>2 ms`）→ `VCI` 终点后 `>5 ms` 起 `VBAT`，且 `VCI` 终点至 `RESX` 拉高间隔 `>10 ms` → `>10 ms` → `initial setting`（含 `SLP OUT`，自 `initial setting` 起始至 `DISP ON` 间隔 `>96 ms`）→ `DISP ON`；下电（p.11 读图）：`DISP OFF` → `>2 Frames` → `SLP IN` → `>1 Frame` → `RESX` 拉低 → `>1 ms` → 断 `VBAT` → `>0 ms` → 断 `VCI` → `>2 ms` → 断 `VDDIO` | `tp-toh070-ds` p.6 §2.1、p.7 §3.1、p.8 §4.1、p.11 §6.1（读图）、p.12 §7.3 | — |
| P17 | 标称功耗 | 未知（规格书 §4.1 注虽提及白画面 25 °C 测试功耗，但表中未给任何电源轨电流值或功耗值） | `tp-toh070-ds` p.8 §4.1 | — |
| P18 | 工作温度与存储温度 | 规格书第 1 节未单列温区表；第 9 节环境可靠性试验条件为高温工作 `+70 °C (120 hrs)`、低温工作 `−20 °C (120 hrs)`、高温存储 `+80 °C (120 hrs)`、低温存储 `−40 °C (120 hrs)`（IEC 62341-5:2009）；读法：工作 −20 至 +70 °C、存储 −40 至 +80 °C（p.10 复位表另注芯片级条件 `Ta = −40 to 85 °C`）。可选转换板工作温度：未知 | `tp-toh070-ds` p.21 §9、p.10 §5.2（p.10 复位表截图带残字水印，经 `tp-toh070-page` 直接取得；负责人第 180 批与 ADR-0093 决策 3 核准仅引标称值） | — |

### 补充三 D1：DFRobot DFR1262

面板本体参数取自 DFRobot 官方 GitHub 仓库公开的 27 页规格书 `dfr1262-ds`（文号 `DFX-TM667009`，Rev A，2024-08-26，经 `cp2-dfr1262` 的 Documents 栏直接链接）；套件级信息（随附 MIPI-to-HDMI 驱动板、50 Hz 刷新率、最大厚 1.2 mm、典型约 3 W 供电、Raspberry Pi 4/5 兼容与工作温度 −20 °C~60 °C）规格书未载，经负责人第 180 批与 ADR-0093 决策 3 核准取自 DFRobot 官方商店产品页 `cp2-dfr1262` 并逐格注明。`dfr1262-ds` 中 p.8–p.11、p.16、p.25 嵌有带上游保密水印的图片表格，经负责人第 180 批与 ADR-0093 决策 3 核准仅引标称值并逐处括注。

| 编号 | 参数 | 标称（制造商） | 出处 | 参考（源码）或计算（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | 套件商：DFRobot，SKU `DFR1262`（6.67'' Flexible AMOLED Display for LattePanda & Raspberry Pi，含 MIPI-to-HDMI 驱动板与 MIPI 转接板）；面板规格书文号 `DFX-TM667009`（PDF 元数据标题 `ZXYQ667009.doc1.docx`），面板厂未写，未知。无单独裸屏或带触摸 SKU 区分（触摸两值并存见 P15） | `cp2-dfr1262`（DFRobot 官方商店产品页，套件级说明，规格书未载；负责人第 180 批与 ADR-0093 决策 3 核准作套件级出处）；`dfr1262-ds` p.1、p.17 | — |
| P02 | 资料 | 面板规格书 `DFR1262 DataSheet.pdf`（27 页，按 PDF 页号记 p.n）：`Doc.No.: DFX-TM667009`，`REV: A`，`EFFECTIVE DATE: 2024-8-26`（First Release）；PDF 元数据创建与修改 2026-05-20；托管于官方 GitHub 仓库 `DFRobotdl/DFR1262-DataSheet`（提交 `b968714c33`，2026-05-21）。HDMI 驱动板原理图、机械图、桥接芯片型号与 EDID 数组：未公开，未知；DFRobot Wiki 专属页：猜测路径返回 404，`cp2-dfr1262` 未链向专属 Wiki 页，未知 | `dfr1262-ds` p.3、p.17；`cp2-dfr1262`；`dfrobot-dfr1262-20261212/ACCESS.tsv` | — |
| P03 | 类别 | 非原生：HDMI 输入的面板模块（套件含柔性 AMOLED 屏、HDMI 驱动板、MIPI 转接板、FPC 排线、HDMI 线与 Micro USB 供电线）；面板侧接口为 40 针 MIPI DSI。柔性 AMOLED（bendable substrate，无背光）；属 S01 的 OLED 类，取它的理由见[补充三的候选](#补充三的候选) | `cp2-dfr1262`（DFRobot 官方商店产品页，套件级说明，规格书未载；负责人第 180 批与 ADR-0093 决策 3 核准作套件级出处）；`dfr1262-ds` p.4 §1、p.6–p.7 §3 | — |
| P04 | 对角线 | 6.67″（规格书 `6.67 inch`，商店页 `6.67 inches`） | `dfr1262-ds` p.4 §1；`cp2-dfr1262` | 计算：由有效显示区 √(69.552² + 154.56²) / 25.4 ≈ 6.673″（6.67″） |
| P05 | 有效显示区；四边余量 | `154.56 (W) × 69.552 (H) mm`（规格书 §1 照录，与机械图竖向长边 154.56、短边 69.552 同值，见[两值并存](#补充三的两值并存与资料中的不一致)）；盖板可视区 `CG VA` `155.06 ± 0.1 × 70.052 ± 0.1 mm`（四边 `0.25 (AA-VA)`，读图）。四边余量见[补充三的四边余量与面板总厚](#补充三的四边余量与面板总厚p05p31) | `dfr1262-ds` p.4 §1、p.5 §2（读图）；`cp2-dfr1262` | 计算：AA 占 CG 外形面积 69.552 × 154.56 / (74.46 × 162.56) ≈ 88.8 %；长宽比 154.56 / 69.552 = 2.222（20:9） |
| P06 | 分辨率 | `1080 (W) × 2400 (H)`（规格书 §1）；商店页写 `2400x1080 (SPR)`（子像素渲染） | `dfr1262-ds` p.4 §1；`cp2-dfr1262`（DFRobot 官方商店产品页，套件级说明，规格书未载；负责人第 180 批与 ADR-0093 决策 3 核准作套件级出处） | 计算：按有效显示区像素间距 69.552 / 1080 = 154.56 / 2400 = 0.0644 mm，约 394.4 ppi；每帧 2,592,000 像素，为 `E70RF` 的 1.125 倍、1024 × 600 的 4.219 倍 |
| P07 | 原生方向；横用所需的旋转；控制器能否交换行列 | 原生竖屏：1080 沿 `69.552 mm` 短边，FPC 在下沿短边；商店页明确注明套件出厂配置为竖屏（`Factory-configured in portrait orientation with a default resolution of 2400×1080`，须由主机 OS 设置旋转）。横用需旋转 90° 或 270°，由主机侧执行；驱动板或 `ICNA3511A` 能否硬件交换行列：未知 | `dfr1262-ds` p.4 §1、p.5 §2（读图）；`cp2-dfr1262`（DFRobot 官方商店产品页，套件级说明，规格书未载；负责人第 180 批与 ADR-0093 决策 3 核准作套件级出处） | 横用时为 `2400 × 1080`，有效显示区 `154.56 × 69.552 mm` |
| P08 | 像素格式 | 16.7M 色（规格书 §1 与商店页同）；HDMI 输入色彩格式与 MIPI 侧数据类型：未写，未知 | `dfr1262-ds` p.4 §1；`cp2-dfr1262` | — |
| P09 | 接口与 DSI 通道数 | 套件侧：标准 HDMI 输入（随附 MIPI-to-HDMI 驱动板与 HDMI-to-HDMI 线）；面板侧：MIPI DSI 4 线（40 针主座第 1–15 脚：D0、D1、CLK、D2、D3 五对，对间为地） | `cp2-dfr1262`（DFRobot 官方商店产品页，套件级说明，规格书未载；负责人第 180 批与 ADR-0093 决策 3 核准作套件级出处）；`dfr1262-ds` p.4 §1、p.6 §3 | — |
| P10 | 刷新方式与更新范围 | 套件侧经标准 HDMI 整帧视频流输入（读法）；面板侧规格书未写视频或命令模式，主座引出 `LCD_TE`（第 33 脚）且上电时序图标注 `Image Write`（p.12 读图） | `cp2-dfr1262`（DFRobot 官方商店产品页，套件级说明，规格书未载；负责人第 180 批与 ADR-0093 决策 3 核准作套件级出处）；`dfr1262-ds` p.7 §3 第 33 脚、p.12 §7.1（读图） | — |
| P11 | 刷新率与像素时钟；与 RP1 DSI 的 200 MHz 上限对照 | 套件侧：官方商店页标称 **`Frequency: 50Hz`**（固定 50 Hz，未声明支持 60 Hz）；HDMI 时序与像素时钟：未公布 EDID 与时序表，未知。面板侧：规格书无视频时序表，仅给 MIPI HS 时钟转换参数（p.11）；本候选走 BCM2712 HDMI，不经 RP1 DSI，200 MHz 上限不适用 | `cp2-dfr1262`（DFRobot 官方商店产品页，套件级说明，规格书未载；负责人第 180 批与 ADR-0093 决策 3 核准作套件级出处）；`dfr1262-ds` p.11 §6.1（内嵌图带上游保密水印，经 `cp2-dfr1262` 所链官方仓库取得；负责人第 180 批与 ADR-0093 决策 3 核准仅引标称值） | 计算（仅有效像素下界参考，不含消隐）：1080 × 2400 × 50 = 129.6 MHz（实际 HDMI 像素时钟含消隐，未知） |
| P12 | TE 是否接到面板座 | 套件走 HDMI 输入时主机侧不适用；面板侧 40 针主座第 33 脚接出 `LCD_TE`（`Sync Signal for preventing Tearing Effect`） | `dfr1262-ds` p.7 §3 第 33 脚 | — |
| P13 | 驱动 IC 与其数据手册版本 | 面板驱动 IC：`ICNA3511A`（规格书 §1 与商店页同），芯片数据手册版本未公开，未知；随附 HDMI 驱动板桥接芯片型号与数据手册：未公开，未知 | `dfr1262-ds` p.4 §1；`cp2-dfr1262` | — |
| P14 | 背光与控制方式（AMOLED 自发光与寿命） | 自发光柔性 AMOLED，无背光（面板侧为外置 DCDC 供电 `ELVDD`/`ELVSS`/`AVDD`，由 `AVDD_OLED_EN` 与 `ELVDD_ON(SWIRE)` 控制，套件中由驱动板内部管理）。套件亮度调节方式与 PWM 调光频率：未写，未知。**S01 寿命/烧屏数据**：面板规格书光学表给出 **`Lifetime: T95, 25 °C ≥ 300 hrs`**；**像素半衰寿命 T50：未知**；烧屏/残影指标：未知 | `dfr1262-ds` p.6–p.7 §3、p.16 §9（内嵌图带上游保密水印，经 `cp2-dfr1262` 所链官方仓库取得；负责人第 180 批与 ADR-0093 决策 3 核准仅引标称值）；`cp2-dfr1262`（DFRobot 官方商店产品页，套件级说明，规格书未载；负责人第 180 批与 ADR-0093 决策 3 核准作套件级出处） | — |
| P15 | 触摸层 | **两值并存**：DFRobot 官方商店页明确注明 `This display does not feature a touch interface.` 且发货清单无触摸数据线（套件按无触摸交付）；但官方所链的面板规格书 §1 列 `Touch IC: FT3658U`，§3 主座第 36–40 脚引出 `TP_RST`/`SDA_TP`/`SCL_TP`/`INT_TP`/`AVDD_TP_3P0`，§8 详列 On-Cell 10 点电容触摸规格（240 Hz 报点率）与 7 针 TP FPC（读法：套件层面无可用触摸接入，且 1.0 不接触摸驱动，ADR-0039 决策 8） | `cp2-dfr1262`（DFRobot 官方商店产品页，套件级说明，规格书未载；负责人第 180 批与 ADR-0093 决策 3 核准作套件级出处）；`dfr1262-ds` p.4 §1、p.7 §3、p.14–p.15 §8 | — |
| P16 | 供电（各电源轨） | 套件侧：经驱动板 5 V Micro USB 独立供电（商店页写 `Driver Voltage: 3.3-5V` 与 `standard 5V Micro USB connection on the driver board`）。面板侧 40 针主座供电轨（仅供核对面板内部需求，套件下由驱动板产生）：`IOVCC_OLED_1P8`（`VDDI 1.65/1.80/1.95 V`）、`DVDD_1P2`（p.9 供电输入表未单列，p.9 内部 LDO 生成电压表列 `VDD`/`VDDM`/`VDDP` `1.05/1.15/1.25 V`；p.12 4-Power Mode 列为独立上电轨）、`VCI_OLED_3P3`（`2.65/3.00/3.60 V`）、`AVDD_OLED_6P4`（`6.00/7.30/7.70 V`）、`ELVDD`、`ELVSS`、`AVDD_TP_3P0`（`TP_AVDD 2.7–3.4 V`、`TP_DVDD 1.65–1.95 V`）；4 轨上电顺序见 p.12（`VDDI` → `DVDD` → `VCI` → `RESX` → `SWIRE2/AVDD` → `SWIRE`） | `cp2-dfr1262`（DFRobot 官方商店产品页，套件级说明，规格书未载；负责人第 180 批与 ADR-0093 决策 3 核准作套件级出处）；`dfr1262-ds` p.6–p.7 §3、p.8 §4、p.9 §5（p.8–p.9 内嵌图带上游保密水印，经 `cp2-dfr1262` 所链官方仓库取得；负责人第 180 批与 ADR-0093 决策 3 核准仅引标称值）、p.12 §7.1、p.14 §8.2 | — |
| P17 | 标称功耗 | 面板规格书未给各轨电流或功耗（未知）；DFRobot 官方商店页写驱动板供电典型功耗约 `3 W`（`approx. 3W typical power consumption`，测试条件未写） | `dfr1262-ds` p.9 §5（内嵌图带上游保密水印，经 `cp2-dfr1262` 所链官方仓库取得；负责人第 180 批与 ADR-0093 决策 3 核准仅引标称值）；`cp2-dfr1262`（DFRobot 官方商店产品页，套件级说明，规格书未载；负责人第 180 批与 ADR-0093 决策 3 核准作套件级出处） | 计算：按 5 V、3 W 折合输入电流约 `600 mA`（非标称值） |
| P18 | 工作温度与存储温度 | **两值并存**：DFRobot 官方商店页写工作温度 `−20 °C~60 °C`（存储温度未写，未知）；面板规格书 §11 可靠性试验（内嵌图带上游保密水印）为高温工作 `Ts = +70 °C (240 hrs)`（面板表面温度）、低温工作 `Ta = −20 °C (240 hrs)`、高温存储 `Ta = +80 °C (240 hrs)`、低温存储 `Ta = −40 °C (240 hrs)`；§4 DDIC 绝对最大值表（芯片级，非模组工作条件）写 `Topr −40 to +85 °C`、`Tstg −55 to +125 °C`。不择一 | `cp2-dfr1262`（DFRobot 官方商店产品页，套件级说明，规格书未载；负责人第 180 批与 ADR-0093 决策 3 核准作套件级出处）；`dfr1262-ds` p.8 §4、p.25 §11（内嵌图带上游保密水印，经 `cp2-dfr1262` 所链官方仓库取得；负责人第 180 批与 ADR-0093 决策 3 核准仅引标称值） | — |

### 补充三 D1：Tailor Pixels TOH548XVT-02C

参数取自制造商公开规格书 `tp-toh548-ds`（29 页，Rev A0，2026-06-26）与无价格、无购物功能的制造商产品页 `tp-toh548-page`（同负责人第 116 批读法）。驱动 IC `VTDR6130` 的芯片数据手册未公开，只在规格书未写的项上引用 Linux 主线 `panel-visionox-vtdr6130.c` 三处钉住提交（`linux-vtdr6130-init`、`linux-vtdr6130-dsc`、`linux-vtdr6130-rp6`）作参考（源码）。p.12 嵌入图带上游保密水印、p.13 上方下电图带 “…TIAL” 残字水印并含上游屏厂声明（SHENZHEN RIRIJIA DISPLAY Corporation），经负责人第 180 批与 ADR-0093 决策 3 核准仅引标称值并逐一括注。

| 编号 | 参数 | 标称（制造商） | 出处 | 参考（源码）或计算（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | Tailor Pixels Technology Co., Ltd.；`TOH548XVT-02C`（带 On-Cell 电容触摸 `CST3548`）。无触摸型号：未列，未知；上游玻璃厂：未写，未知（p.13 留有一行 SHENZHEN RIRIJIA DISPLAY Corporation 声明） | `tp-toh548-ds` p.1、p.4 §1、p.28 标题栏；`tp-toh548-page` | — |
| P02 | 资料 | 规格书 29 页（按 PDF 页号记 p.n）；修订栏 `Rev A0`，`Issue Date 2026-06-26`，`Initial Released`；机械图（p.28）`DRAWING NO.: TOH548XVT-02C`，`REV: A0`，`DATE: 2025.12.12`；PDF 元数据创建 2026-06-29、修改 2026-09-29。驱动 IC `VTDR6130` 与触摸 IC `CST3548` 数据手册及本模组初始化代码：未公开，未知 | `tp-toh548-ds` p.1、p.3、p.28；`tp-toh548-page` | — |
| P03 | 类别 | 原生 MIPI DSI（4 线）裸面板（39 针主 FPC，无控制板）；刚性 LTPS AMOLED；属 S01 的 OLED 类，取它的理由见[补充三的候选](#补充三的候选) | `tp-toh548-ds` p.4 §1、p.5 §2.1 | — |
| P04 | 对角线 | 5.48″（封面 `5.48″`、规格表 `Screen Size (inch): 5.48`） | `tp-toh548-ds` p.1、p.4 §1 | 计算：由有效显示区 √(68.26² + 121.34²) / 25.4 ≈ 5.481″（5.48″） |
| P05 | 有效显示区；四边余量 | `68.26 (W) × 121.34 (H) mm`（规格表与机械图 `A.A` 同值）。四边余量见[补充三的四边余量与面板总厚](#补充三的四边余量与面板总厚p05p31) | `tp-toh548-ds` p.4 §1、p.28 正视图（读图） | 计算：AA 占外形面积 68.26 × 121.34 / (70.16 × 126.77) ≈ 93.1 %；长宽比 121.34 / 68.26 = 1.778（真 16:9） |
| P06 | 分辨率 | `1080 (W) × 1920 (H)`（机械图另注 `1080(RGB)*1920 (Rendering)`）；规格表写 `Pixel Pitch (um): 90 (W) × 90 (H)` | `tp-toh548-ds` p.4 §1、p.28 正视图（读图） | 计算：按有效显示区像素间距 68.26 / 1080 = 121.34 / 1920 ≈ 0.06320 mm，约 401.9 ppi（与规格表 `90 × 90 µm` 不同，后者接近子像素渲染间距，两值并存）；每帧 2,073,600 像素 |
| P07 | 原生方向；横用所需的旋转；控制器能否交换行列 | 原生竖屏：`1080(RGB)*1920`，1080 沿 `68.26 mm` 短边，FPC 在下沿短边（读图）。横用需旋转 90° 或 270°，取哪一个看整机安装方向，不在本任务（R05）。面板座无扫描方向脚；控制器能否交换行列：驱动 IC 手册未公开，未知 | `tp-toh548-ds` p.4、p.5、p.28 正视图（读图） | 横用时为 `1920 × 1080`，有效显示区 `121.34 × 68.26 mm` |
| P08 | 像素格式 | 16.7M 色（规格表 `Color Depth: 16.7M`）；DSI 侧接受的数据类型：规格书未写，未知 | `tp-toh548-ds` p.4 §1 | 参考（源码）：`linux-vtdr6130-init:304`、`linux-vtdr6130-dsc:291`、`linux-vtdr6130-rp6:300` 均配置 `MIPI_DSI_FMT_RGB888`；RP1 DSI 接受 RGB888/RGB666/RGB565（`linux-rp1-dsi:352–356`） |
| P09 | 接口与 DSI 通道数 | MIPI DSI 4 线（`MIPI 4 LANE`；主座第 13–26 脚：D3、D0、CLK（印作 DKP/DKN）、D1、D2 五对，对间为地） | `tp-toh548-ds` p.4 §1、p.5 §2.1 | 参考（源码）：`linux-vtdr6130-init:303`、`linux-vtdr6130-rp6:299` 均配置 `lanes = 4` |
| P10 | 刷新方式与更新范围 | 规格书 §4.1 Note 3 明确写 **`Video Mode 60Hz`**（且 p.12 上电时序图 `DISPON` 后标注 `Video Stream`）；主座第 11 脚同时引出 `TE`（`used to synchronize MCU to frame memory writing`，表明片内带帧存储器 GRAM，支持命令模式同步）。更新范围（整帧或窗口）：规格书未详述，未知 | `tp-toh548-ds` p.5 §2.1 第 11 脚、p.7 §4.1 Note 3、p.12 §6.1.1（p.12 图带上游保密水印，经 `tp-toh548-page` 直接取得；负责人第 180 批与 ADR-0093 决策 3 核准仅引标称值） | 参考（源码）：`linux-vtdr6130-init:305–306` 实证 `VTDR6130` 支持无 DSC 的 `MIPI_DSI_MODE_VIDEO`；`linux-vtdr6130-dsc:56,131–132,280–281` 证实开启 DSC 1.2 仅增发 `0x03 0x01` 与 PPS；`linux-vtdr6130-rp6:72,290–291,295–313`（同尺寸 1080×1920 `width_mm=69, height_mm=122`）实证同芯片支持 Command Mode + `MIPI_DSI_DCS_TEAR_MODE_VBLANK`（该 120 Hz 配置启用 DSC 1.1，无压缩 60 Hz Command Mode + TE 待 0.2 实测） |
| P11 | 刷新率与像素时钟；与 RP1 DSI 的 200 MHz 上限对照 | 规格书标明 `Video Mode 60Hz`（p.7 Note 3）；无视频时序表，像素时钟最小/典型/最大与刷新率可调范围均未知 | `tp-toh548-ds` p.7 §4.1 Note 3 | 参考（源码）与计算：`linux-vtdr6130-rp6:281–291` 中 1080×1920（69×122 mm）的参考消隐为 `htotal = 1080 + 22 + 2 + 16 = 1120`、`vtotal = 1920 + 16 + 2 + 20 = 1958`；按此消隐跑无压缩 60 Hz 时像素时钟 1120 × 1958 × 60 ≈ 131.58 MHz、4 线 RGB888 每线约 789.47 Mbit/s，远低于 RP1 上限 `200 MHz`（`linux-rp1-dsi-host:451`）与 `1500 Mbit/s`（`:306`） |
| P12 | TE 是否接到面板座 | 接到：第 11 脚 `TE`（`Tearing effect signal is used to synchronize MCU to frame memory writing`）；视频模式下不依赖 TE，命令模式下可接 `GPIO16 (MIPI0_DSI_TE)`（ADR-0092 决策 3） | `tp-toh548-ds` p.5 §2.1 第 11 脚 | — |
| P13 | 驱动 IC 与其数据手册版本 | `VTDR6130`（规格表、产品页、机械图注 3 同）。芯片数据手册版本：未公开，未知 | `tp-toh548-ds` p.4 §1、p.28 Notes 3；`tp-toh548-page` | 参考（源码）：`linux-vtdr6130-init`（`2349183d32`）、`linux-vtdr6130-dsc`（`dd336686fa`）、`linux-vtdr6130-rp6`（`74b7c75f7d`）为 `torvalds/linux` 主线 `panel-visionox-vtdr6130.c`（不保证本模组无需面板定制初始化） |
| P14 | 背光与控制方式（AMOLED 自发光与寿命） | 自发光 AMOLED，无背光；经主座 `VBAT(AVDD)` 供电发光。亮度控制：p.13 给出手动亮度命令 `BRTCTRL`（MIPI 地址 `51h` / 其他 `5100h`，正文写 `00h`–`FFh`、表写 `0~1023 (3FF)`，两值并存）；PWM 频率或直流调光机制：未知。**S01 寿命/烧屏数据**：像素寿命 T50 未标称，**未知**；p.21 质量检验表第 6 项将 `Image sticking` 列为 `Major` 缺陷判项，无小时数指标 | `tp-toh548-ds` p.4 §1、p.5 §2.1、p.13 §6.2（p.13 上方下电图带 “…TIAL” 残字水印并含上游屏厂声明 SHENZHEN RIRIJIA DISPLAY Corporation，经 `tp-toh548-page` 直接取得；负责人第 180 批与 ADR-0093 决策 3 核准仅引标称值）、p.21 §9.3 | — |
| P15 | 触摸层 | 有：On-Cell 电容式（产品页标 On-Cell Touch）；触摸控制器 `CST3548`（规格表、产品页、机械图注 4 同）；接口为 I²C（主座第 33–38 脚引出 `TP_AVDD_3.3V`、`TP_IOVCC`、`TP_SDA`、`TP_SCL`（p.6 表漏印第 36 行、p.28 引脚表标 `36 TP_SCL`，两值并存）、`TP-RESET`、`TP_INT`）；I²C 从地址与点数：规格书未写，未知。1.0 不接触摸驱动（ADR-0039 决策 8） | `tp-toh548-ds` p.4 §1、p.5–p.6 §2.1、p.28 Notes 4 与引脚表（读图）；`tp-toh548-page` | — |
| P16 | 供电（各电源轨） | `VDDIO`（第 29 脚，逻辑电源）`1.65 / 1.80 / 1.98 V`（Note 2 另注通常可取 1.65–3.3 V）；`VCI`（第 30 脚，模拟电源）`2.65 / 3.3 / 3.6 V`；`VBAT(AVDD)`（第 4–8 脚，片上电源 IC 输入）`3.7 / 4.2 / 4.5 V`；`TP_AVDD_3.3V`（第 33 脚）`2.8 / 3.3 / 3.6 V`；`TP_IOVCC`（第 34 脚，电压表未单列范围，未知）；`OTPV`（第 10 脚，OTP 编程压，正常显示不用）。绝对最大值：`VCI` 与 `VDDIO −0.3 至 +4.0 V`、`AVDD 2.9–4.5 V`、`TP_AVDD_3.3V −0.3 至 +3.6 V`。逻辑电平 `VIH ≥ 0.80 × VDDIO`、`VIL ≤ 0.20 × VDDIO`（1.8 V 电平）。复位低脉宽 `tRESW ≥ 10 µs`、复位完成 `≤ 5 ms`（Sleep In）或 `≤ 120 ms`（Sleep Out）（p.12）；上电顺序（p.12 读图）：`VDDIO` 先起 → `Ton ≥ 0 ms` → `VCI` 起 → `RESX` 复位 → `Initial` → `SLPOUT` → `DISPON` → `Video Stream`（注 4 另写 `VDDIO`、`VCI`、`AVDD` 电流各应小于 150 mA） | `tp-toh548-ds` p.5–p.6 §2.1、p.7 §3.1 与 §4.1、p.12 §5.3 与 §6.1.1（p.12 图带上游保密水印，经 `tp-toh548-page` 直接取得；负责人第 180 批与 ADR-0093 决策 3 核准仅引标称值） | — |
| P17 | 标称功耗 | 未知（规格书 §4.1 中 `IELVDD + IELVSS` 正常与待机两行均印 `TBD`；p.12 Note 4 仅给出 `VDDIO`、`VCI`、`AVDD` 各小于 150 mA 的上电注记，非标称功耗） | `tp-toh548-ds` p.7 §4.1、p.12 §6.1.1 Note 4（p.12 图带上游保密水印，经 `tp-toh548-page` 直接取得；负责人第 180 批与 ADR-0093 决策 3 核准仅引标称值） | — |
| P18 | 工作温度与存储温度 | 规格书第 1 节未单列温区表；第 8 节环境可靠性试验条件为高温工作 `+70 °C (120 hrs)`、低温工作 `−20 °C (120 hrs)`、高温存储 `+80 °C (120 hrs)`、低温存储 `−30 °C (120 hrs)`；读法：工作 −20 至 +70 °C、存储 −30 至 +80 °C | `tp-toh548-ds` p.19 §8 | — |

### 补充三 D1：宇锡科技 YX070AMSHA01

本候选按 [ADR-0093](../decisions/0093-kyto-third-screen-supplement-count.md) 与负责人第 180、181 批局部放宽 R03，参数仅取自项目组工件目录 `kyto/0.1-e00-t00/sources/owner-taobao-amoled-20261212/` 中已归档并算齐 SHA-256 的 5 张截图（`yuxi-listing`、`yuxi-params`、`yuxi-dwg`、`yuxi-pinout`、`yuxi-photo`）；未印出的项一律写“未知”，不引未下载的第三方或未归档来源。

| 编号 | 参数 | 标称（归档截图） | 出处 | 参考（源码）或计算（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | 品牌 `宇锡`，制造商 `深圳市宇锡科技`，型号 `YX070AMSHA01`（带 On-Cell 触摸 `FT3519T`；淘宝页面另见 `YX070AMSHA01GT` 选项）；FPC 实物丝印 `G1700FH10`（读图）。无触摸型号与上游玻璃厂：未写，未知 | `yuxi-listing`；`yuxi-params`；`yuxi-photo`（读图） | — |
| P02 | 资料 | 负责人归档的 5 张本地截图（淘宝详情页、参数页、机械图、39 针引脚表、实物图；2026-12-12 归档并算齐 SHA-256，ADR-0093 局部放宽 R03）。完整 PDF 规格书、文档修订版本、日期、驱动 IC `SH8804B` 数据手册与初始化代码：未取得，未知 | `yuxi-listing`；`yuxi-params`；`yuxi-dwg`；`yuxi-pinout`；`yuxi-photo` | — |
| P03 | 类别 | 原生 MIPI DSI（4 线）裸面板（39 针主 FPC 含片上电源 IC，无控制板）；刚性 LTPS AMOLED；属 S01 的 OLED 类，取它的理由见[补充三的候选](#补充三的候选) | `yuxi-params`；`yuxi-pinout`；`yuxi-dwg` | — |
| P04 | 对角线 | 7″（参数表 `7 inch`、`7"FHD`；淘宝页 `7寸`） | `yuxi-params`；`yuxi-listing` | 计算：由有效显示区 √(87.1344² + 154.9056²) / 25.4 ≈ 6.997″（7.00″） |
| P05 | 有效显示区；四边余量 | `87.1344 (H) × 154.9056 (V) mm`（参数表与机械图同值）。四边余量图纸直标左/右/上 `1.00 mm`、下（FPC 侧）`5.00 mm`，见[补充三的四边余量与面板总厚](#补充三的四边余量与面板总厚p05p31) | `yuxi-params`；`yuxi-dwg`（读图） | 计算：AA 占外形面积 87.1344 × 154.9056 / (89.1344 × 160.9056) ≈ 94.1 %；长宽比 154.9056 / 87.1344 = 1.778（真 16:9） |
| P06 | 分辨率 | `1080 RGB × 1920 (Rendering)`（参数表另印 `1080RGBx1920`）；`PPI: 315`（参数表单位栏误印 `µm`，见[两值并存](#补充三的两值并存与资料中的不一致)）；像素排列 `V-style4` | `yuxi-params` | 计算：按有效显示区像素间距 87.1344 / 1080 = 0.08068 mm，约 314.8 ppi；每帧 2,073,600 像素 |
| P07 | 原生方向；横用所需的旋转；控制器能否交换行列 | 原生竖屏：`1080 × 1920`，1080 沿 `87.1344 mm` 短边，FPC 在下沿短边（读图）。横用需旋转 90° 或 270°，取哪一个不在本任务（R05）。主座无扫描方向脚；控制器能否交换行列：未知 | `yuxi-params`；`yuxi-dwg`（读图）；`yuxi-pinout` | 横用时为 `1920 × 1080`，有效显示区 `154.9056 × 87.1344 mm` |
| P08 | 像素格式 | `1.07 billion colors (RGB × 10bits)`（参数表 1.2.1）；像素排列 `V-style4`；DSI 侧接受的数据包类型：截图未写，未知 | `yuxi-params` | — |
| P09 | 接口与 DSI 通道数 | MIPI DSI 4 线（参数表 `MIPI 4 lanes`、淘宝页 `MIPI4通道`、`39PIN`；39 针主座第 13–26 脚为 D3、D0、CLK、D1、D2 五对，对间为地） | `yuxi-params`；`yuxi-pinout`；`yuxi-listing` | — |
| P10 | 刷新方式与更新范围 | 刷新方式（视频模式或命令模式）与更新范围：截图未写，未知；主座第 31 脚引出 `TE`（`Tear effect output`） | `yuxi-pinout` 第 31 脚 | — |
| P11 | 刷新率与像素时钟；与 RP1 DSI 的 200 MHz 上限对照 | 刷新率、视频时序表与像素时钟：截图均未写，未知；与 RP1 200 MHz 上限对照因缺标称刷新率与消隐为未知 | `yuxi-params` | 计算（仅 60 Hz 有效像素下界参考，不含消隐，非标称）：1080 × 1920 × 60 = 124.4 MHz |
| P12 | TE 是否接到面板座 | 接到：第 31 脚 `TE`（`Tear effect output`） | `yuxi-pinout` 第 31 脚 | — |
| P13 | 驱动 IC 与其数据手册版本 | `SH8804B`（参数表 1.2.5）。芯片数据手册版本与初始化代码：未公开，未知（本仓未下载 `SH8804B` 开源驱动源码，不引未下载来源） | `yuxi-params` | — |
| P14 | 背光与控制方式（AMOLED 自发光与寿命） | 自发光 AMOLED，无背光；经主座第 4–8 脚 `VBAT` 供片上电源 IC（`Power IC Input Voltage`）驱动发光。调光命令与 PWM 频率：截图未写，未知。**S01 寿命/烧屏数据**：截图未载像素寿命 T50 或烧屏指标，**未知** | `yuxi-params`；`yuxi-pinout` 第 4–8 脚 | — |
| P15 | 触摸层 | 有：On-Cell 触摸（参数表 1.2.7），触摸 IC `FT3519T`（参数表 1.2.6、淘宝页标题）；主座第 33–38 脚引出 `TSP_AVDD`、`TSP_DVDD`、`TSP_SDA`、`TSP_SCL`、`TSP_RESET`（低有效）、`TSP_ATTN`（中断/唤醒，I²C）；点数、报点率与 I²C 从地址：截图未写，未知。1.0 不接触摸驱动（ADR-0039 决策 8） | `yuxi-params`；`yuxi-pinout` 第 33–38 脚；`yuxi-listing` | — |
| P16 | 供电（各电源轨） | 主座引出供电轨名：`VBAT`（第 4–8 脚，片上电源 IC 输入）、`VPP`（第 10 脚，OTP 编程压，不用悬空）、`VDDIO`（第 29 脚，DDIC 数字 I/O）、`VCI`（第 30 脚，DDIC 模拟）、`TSP_AVDD`（第 33 脚）、`TSP_DVDD`（第 34 脚）。各轨额定/最小/最大电压、绝对最大值、逻辑电平与上下电时序：截图未载，全部未知 | `yuxi-pinout` | — |
| P17 | 标称功耗 | 未知（归档截图未载电流或功耗） | `yuxi-params`；`yuxi-pinout` | — |
| P18 | 工作温度与存储温度 | 未知（归档截图未载工作温度与存储温度） | `yuxi-params` | — |

### 补充三 D1：华御智能 7.0″ AMOLED（ICNA3512）

本候选按 [ADR-0093](../decisions/0093-kyto-third-screen-supplement-count.md) 与负责人第 180、181 批局部放宽 R03，参数仅取自项目组工件目录 `kyto/0.1-e00-t00/sources/owner-taobao-amoled-20261212/` 中已归档并算齐 SHA-256 的 3 张截图（`winfull-params`、`winfull-dwg`、`winfull-listing`）；未印出的项一律写“未知”。因本款与 `TOH070XVT-02C` 采用同一 `ICNA3512` 驱动 IC 与同一 7.0″ `16:9` 玻璃外形，仅在规格未写项复用已下载的主线参考源码 `linux-icna35xx`。

| 编号 | 参数 | 标称（归档截图） | 出处 | 参考（源码）或计算（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | 品牌 `华御智能 Winfull Intelligent`，无印刷厂内型号（本提案按卖家品牌与平台记作“华御智能 7.0″ AMOLED”，带 On-Cell 触摸 `FT3519`）。无触摸型号与上游玻璃厂：未写，未知 | `winfull-listing`；`winfull-params` | — |
| P02 | 资料 | 负责人归档的 3 张本地截图（参数页、机械图、淘宝详情页；2026-12-12 归档并算齐 SHA-256，ADR-0093 局部放宽 R03）。完整 PDF 规格书、引脚定义表、文档修订版本、驱动 IC 手册与初始化代码：未取得，未知 | `winfull-params`；`winfull-dwg`；`winfull-listing` | — |
| P03 | 类别 | 原生 MIPI DSI 裸面板（39 针主座 + 10 针触摸座，无控制板）；刚性 LTPS AMOLED（Active Matrix TFT）；属 S01 的 OLED 类，取它的理由见[补充三的候选](#补充三的候选) | `winfull-params`；`winfull-dwg`；`winfull-listing` | — |
| P04 | 对角线 | 7.0″（参数表 `7.0 inch`，淘宝页 `7.0英寸`） | `winfull-params`；`winfull-listing` | 计算：由有效显示区 √(87.1344² + 154.9056²) / 25.4 ≈ 6.997″（7.00″） |
| P05 | 有效显示区；四边余量 | `87.1344 (H) × 154.9056 (V) mm`（参数表与机械图同值）；偏光片 POL `(88.83) × (156.59) mm`（读图）。四边余量同 `TOH070XVT-02C` 机械图，见[补充三的四边余量与面板总厚](#补充三的四边余量与面板总厚p05p31) | `winfull-params`；`winfull-dwg`（读图） | 计算：AA 占外形面积 87.1344 × 154.9056 / (89.1344 × 160.9056) ≈ 94.1 %；长宽比 1.778（真 16:9） |
| P06 | 分辨率 | `1080 (W) × 1920 (H)`；`PPI: 315`；像素排列 `V-style4` | `winfull-params` | 计算：像素间距 0.08068 mm，约 314.8 ppi；每帧 2,073,600 像素 |
| P07 | 原生方向；横用所需的旋转；控制器能否交换行列 | 原生竖屏：`1080 × 1920`，1080 沿 `87.1344 mm` 短边，FPC 在下沿短边（读图）。横用需旋转 90° 或 270°，取哪一个不在本任务（R05）。控制器能否交换行列：未知 | `winfull-params`；`winfull-dwg`（读图） | 横用时为 `1920 × 1080`，有效显示区 `154.9056 × 87.1344 mm` |
| P08 | 像素格式 | 色深位数与 DSI 数据类型：截图未写，未知；像素排列 `V-style4` | `winfull-params` | 参考（源码）：`linux-icna35xx:180,182` 为 `bpc = 8`、`MIPI_DSI_FMT_RGB888` |
| P09 | 接口与 DSI 通道数 | 接口为 MIPI（淘宝页标 `MIPI`、`39pin`，机械图标 39 针主座 `OK-F302-39115`）；DSI 通道数在 3 张截图中未直接印出，标称未知 | `winfull-listing`；`winfull-dwg`（读图） | 参考（源码）：`linux-icna35xx:181` 设 `lanes = 4`（同平台 `TOH070XVT-02C` 为 MIPI DSI 4 线） |
| P10 | 刷新方式与更新范围 | 刷新方式（视频/命令模式）与更新范围：截图未写，未知 | `winfull-params` | 参考（源码）：`linux-icna35xx:183–195` 为 Command Mode + TE + VESA DSC 1.1 |
| P11 | 刷新率与像素时钟；与 RP1 DSI 的 200 MHz 上限对照 | 参数表明印 **`Frame Rate: 60/90/120/144Hz`**；像素时钟与视频时序表：截图未写，未知 | `winfull-params` | 参考（源码）与计算：按 `linux-icna35xx:148–156` 参考消隐降跑无压缩 60 Hz 需约 `141.1 MHz` / 4 线 `846.4 Mbit/s`（低于 RP1 上限 `200 MHz` / `1500 Mbit/s`），但本模组是否开放 60 Hz 无 DSC 模式未知 |
| P12 | TE 是否接到面板座 | 未知（归档截图不含引脚定义表，不从他款图纸推断） | `winfull-dwg` | — |
| P13 | 驱动 IC 与其数据手册版本 | `ICNA3512`（参数表）。芯片数据手册版本：未公开，未知 | `winfull-params` | 参考（源码）：`linux-icna35xx:68–98,175–196`（与 `TOH070XVT-02C` 同款驱动 IC 与同玻璃平台，不保证直接适用于本批次） |
| P14 | 背光与控制方式（AMOLED 自发光与寿命） | 自发光 AMOLED，无背光；供电与调光方式、PWM 频率：截图未写，未知。**S01 寿命/烧屏数据**：截图未载像素寿命 T50 或烧屏指标，**未知** | `winfull-params` | — |
| P15 | 触摸层 | 有：On-Cell 触摸（参数表 `With TP`、淘宝页 `Oncell触摸`），触摸 IC `FT3519`；机械图另标 10 针 TFPC 连接器 `OK-F501-10235`（与 `TOH070XVT-02C` 的 `OK-F501-10325` 差 1 位，见[两值并存](#补充三的两值并存与资料中的不一致)）；总线、点数、报点率与从地址：截图未写，未知。1.0 不接触摸驱动（ADR-0039 决策 8） | `winfull-params`；`winfull-dwg`（读图）；`winfull-listing` | — |
| P16 | 供电（各电源轨） | 未知（归档截图未载引脚表、供电轨名、电压范围与上下电时序） | `winfull-params`；`winfull-dwg` | — |
| P17 | 标称功耗 | 未知（归档截图未载电流或功耗） | `winfull-params` | — |
| P18 | 工作温度与存储温度 | 未知（归档截图未载工作温度与存储温度） | `winfull-params` | — |

### 补充三 D1：东星强 DXQ667003-V0（卖家报 VTDR6130）

本候选按 [ADR-0093](../decisions/0093-kyto-third-screen-supplement-count.md) 与负责人第 180、181 批局部放宽 R03，参数仅取自项目组工件目录 `kyto/0.1-e00-t00/sources/owner-taobao-amoled-20261212/` 中已归档并算齐 SHA-256 的 3 张截图（`dxq-params`、`dxq-dwg`、`dxq-pinout`（截图带 CSOT Confidential 水印，负责人第 181 批核准仅引标称值））；未印出的项一律写“未知”。`dxq-pinout` 背景带 `CSOT Confidential` 水印，只引标称值、不转载原图或原文，下文每一处引用该图的单元格均按第 181 批要求括注。

| 编号 | 参数 | 标称（归档截图） | 出处 | 参考（源码）或计算（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | 品牌/卖家：东星强；型号 `DXQ667003-V0`（带 On-Cell 触摸）。无触摸型号与上游玻璃厂：未印，未知（引脚图带 `CSOT Confidential` 水印，仅引标称值不推断模组归属） | `dxq-params`；`dxq-pinout`（截图带 CSOT Confidential 水印，负责人第 181 批核准仅引标称值） | — |
| P02 | 资料 | 负责人归档的 3 张本地截图（参数图、外形图、40 针引脚表；2026-12-12 归档并算齐 SHA-256，ADR-0093 局部放宽 R03）；东星强官网产品页 `dxqdisplay.com` 返回 HTTP 403，未绕过、未取得（`dxq-amoled-20261212/ACCESS.tsv`）。完整 PDF 规格书、文档版本、驱动 IC 手册与初始化代码：未取得，未知 | `dxq-params`；`dxq-dwg`；`dxq-pinout`（截图带 CSOT Confidential 水印，负责人第 181 批核准仅引标称值）；`dxq-amoled-20261212/ACCESS.tsv` | — |
| P03 | 类别 | 原生 MIPI DSI（4 线）裸面板（40 针主 FPC，无控制板、无片上 EL PMIC，须载板外置 S-Wire AMOLED PMIC）；柔性 AMOLED（机械图标裸片厚 `0.36 mm`，须护盖与刚性背衬）；属 S01 的 OLED 类，取它的理由见[补充三的候选](#补充三的候选) | `dxq-params`；`dxq-dwg`（读图）；`dxq-pinout`（截图带 CSOT Confidential 水印，负责人第 181 批核准仅引标称值） | — |
| P04 | 对角线 | 6.67″（参数图 `6.67寸`） | `dxq-params` | 计算：由有效显示区 √(69.552² + 154.56²) / 25.4 ≈ 6.673″（6.67″） |
| P05 | 有效显示区；四边余量 | `154.56 × 69.552 mm`（参数图与机械图竖向高 `154.56` × 宽 `69.552` 同值）。四边余量见[补充三的四边余量与面板总厚](#补充三的四边余量与面板总厚p05p31) | `dxq-params`；`dxq-dwg`（读图） | 计算：AA 占外形面积 69.552 × 154.56 / (71.532 × 165.16) ≈ 91.0 %；长宽比 154.56 / 69.552 = 2.222（20:9） |
| P06 | 分辨率 | `2400 × 1080`（参数图）；像素排列与渲染方式：截图未印，未知 | `dxq-params` | 计算：按有效显示区像素间距 69.552 / 1080 = 154.56 / 2400 = 0.0644 mm，约 394.4 ppi；每帧 2,592,000 像素 |
| P07 | 原生方向；横用所需的旋转；控制器能否交换行列 | 原生竖屏：1080 沿 `69.552 mm` 短边，COP 颈部与 FPC 在下沿短边（读图）。横用需旋转 90° 或 270°，取哪一个不在本任务（R05）。主座无扫描方向脚；控制器能否交换行列：未知 | `dxq-params`；`dxq-dwg`（读图）；`dxq-pinout`（截图带 CSOT Confidential 水印，负责人第 181 批核准仅引标称值） | 横用时为 `2400 × 1080`，有效显示区 `154.56 × 69.552 mm` |
| P08 | 像素格式 | 色深位数与 DSI 数据包类型：截图未写，未知 | `dxq-params` | 参考（源码，仅若实机确为 `VTDR6130` 时适用）：`linux-vtdr6130-init:304`、`linux-vtdr6130-dsc:291` 配置 `MIPI_DSI_FMT_RGB888`；RP1 DSI 接受 RGB888/RGB666/RGB565（`linux-rp1-dsi:352–356`） |
| P09 | 接口与 DSI 通道数 | MIPI DSI 4 线（参数图写 `MIPI`、`40PIN`；40 针主座第 3/5、9/11、15/17、21/23、27/29 脚为 `D3N/D3P`、`D0N/D0P`、`CKN/CKP`、`D1N/D1P`、`D2N/D2P` 五对，对间为地） | `dxq-params`；`dxq-pinout`（截图带 CSOT Confidential 水印，负责人第 181 批核准仅引标称值） | 参考（源码，仅若实机确为 `VTDR6130` 时适用）：`linux-vtdr6130-init:303` 配置 `lanes = 4` |
| P10 | 刷新方式与更新范围 | 刷新方式（视频模式或命令模式）与更新范围：截图未写，未知；40 针主座第 22 脚引出 `TE`（`DIC TE signal`） | `dxq-pinout` 第 22 脚（截图带 CSOT Confidential 水印，负责人第 181 批核准仅引标称值） | 参考（源码，仅若实机确为 `VTDR6130` 时适用）：`linux-vtdr6130-init:305–306` 实证无 DSC 4 线 RGB888 `MIPI_DSI_MODE_VIDEO`；`linux-vtdr6130-dsc:56,131–132,280–281` 证实开启 DSC 1.2 仅增发 `0x03 0x01` 与 PPS；`linux-vtdr6130-rp6:72,290–291,295–313` 实证同芯片支持 Command Mode + TE（该 120 Hz 配置启用 DSC 1.1，无压缩 60 Hz Command Mode + TE 待 0.2 实测） |
| P11 | 刷新率与像素时钟；与 RP1 DSI 的 200 MHz 上限对照 | 参数表明印 **`帧率 60Hz`**；无视频时序表，像素时钟与消隐：未知 | `dxq-params` | 参考（源码）与计算（仅若实机确为 `VTDR6130` 时适用）：按 `linux-vtdr6130-init:204–212` 中 `1080×2400` 参考消隐（`htotal = 1080 + 20 + 2 + 20 = 1122`、`vtotal = 2400 + 20 + 2 + 18 = 2440`）跑无压缩 60 Hz 时像素时钟 1122 × 2440 × 60 ≈ 164.26 MHz、4 线 RGB888 每线约 985.56 Mbit/s，低于 RP1 上限 `200 MHz`（`linux-rp1-dsi-host:451`）与 `1500 Mbit/s`（`:306`） |
| P12 | TE 是否接到面板座 | 接到：第 22 脚 `TE`（`DIC TE signal`） | `dxq-pinout` 第 22 脚（截图带 CSOT Confidential 水印，负责人第 181 批核准仅引标称值） | — |
| P13 | 驱动 IC 与其数据手册版本 | **标称：未知（全部 3 张印刷截图均未印出驱动 IC 型号）；来源状态并存**：卖家向负责人口头报告驱动 IC 为 `VTDR6130`（**卖家口头确认、未见印刷规格书，第 177、181 批**），而东星强官网产品页因返回 HTTP 403 未能下载核验（`dxq-amoled-20261212/ACCESS.tsv`，未绕过；负责人第 181 批题面另记官网曾标 `NT37701`，本地无已下载制造商文档核验），须在后续凭正式规格书或实物样件核实后方可锁定（见[两值并存](#补充三的两值并存与资料中的不一致)）。芯片数据手册版本：未公开，未知 | `dxq-params`；`dxq-pinout`（截图带 CSOT Confidential 水印，负责人第 181 批核准仅引标称值）；`dxq-amoled-20261212/ACCESS.tsv`；`dec-170-181`（第 177、181 批） | 参考（源码，仅针对实机确为 `VTDR6130` 情形）：`linux-vtdr6130-init`（`2349183d32`）、`linux-vtdr6130-dsc`（`dd336686fa`）、`linux-vtdr6130-rp6`（`74b7c75f7d`） |
| P14 | 背光与控制方式（AMOLED 自发光与寿命） | 自发光柔性 AMOLED，无背光；40 针主座直接引出 `ELVDD`、`ELVSS`、`AVDD` 与 PMIC 控制脚 `OLED_EN`（第 18 脚）、`EL_CTRL`（第 20 脚，Swire），须由载板外置 S-Wire AMOLED PMIC 驱动发光。亮度调光命令与 PWM 频率：截图未写，未知。**S01 寿命/烧屏数据**：截图未载像素寿命 T50 或烧屏指标，**未知** | `dxq-pinout` 第 2/4/8/10/14/18/20 脚（截图带 CSOT Confidential 水印，负责人第 181 批核准仅引标称值） | — |
| P15 | 触摸层 | 有：On-Cell 触摸（参数图）；触摸 IC 型号未印，未知；40 针主座第 37–40 脚引出 `TP_INT`、`TP_SDA`、`TP_SCL`、`TP_VDD`（I²C；点数、报点率与 I²C 从地址：截图未写，未知）。1.0 不接触摸驱动（ADR-0039 决策 8） | `dxq-params`；`dxq-pinout` 第 37–40 脚（截图带 CSOT Confidential 水印，负责人第 181 批核准仅引标称值） | — |
| P16 | 供电（各电源轨） | 40 针主座引出电源轨与控制脚：`ELVSS`（第 2、4 脚，Panel −）、`ELVDD`（第 8、10 脚，Panel +）、`VCI`（第 12 脚）、`AVDD`（第 14 脚）、`IOVCC`（第 16 脚）、`OLED_EN`（第 18 脚，`AVDD_EN signal for PMIC`）、`EL_CTRL`（第 20 脚，`Swire signal for PMIC`）、`TP_VDD`（第 40 脚）；第 6 脚为 `VOTP(DUMMY)`；第 33 脚为 `RESET`（`RESET FOR DIC`）。须载板外置支持 S-Wire 的 AMOLED PMIC；各轨电压范围、绝对最大值、逻辑电平与上下电时序：截图未载，全部未知 | `dxq-pinout`（截图带 CSOT Confidential 水印，负责人第 181 批核准仅引标称值） | — |
| P17 | 标称功耗 | 未知（归档截图未载电流或功耗） | `dxq-params`；`dxq-pinout`（截图带 CSOT Confidential 水印，负责人第 181 批核准仅引标称值） | — |
| P18 | 工作温度与存储温度 | 工作温度 `−20 ~ 70 °C`，存储温度 `−30 ~ 80 °C`（参数图） | `dxq-params` | — |

### 补充三的四边余量与面板总厚（P05、P31）

余量是面板外形（最外轮廓）到有效显示区（AA）的距离。全部 6 个候选原生均为竖屏，FPC 均在下沿（短边）。横用转 90° 或 270° 后，正视图的左、右两边成为横用的上、下两条长边，上边与 FPC 一侧的下边成为横用的左、右两条短边（读法）。

| 候选 | 面板外形（宽 × 高，mm） | 有效显示区 AA（mm） | 左 | 右 | 上 | 下（FPC 一侧） | 出处与计算 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `TOH070XVT-02C` | `89.1344 × 160.9056`（p.5）；图纸标 `89.13 ± 0.15 × 160.91 ± 0.15`（p.48） | `87.1344 × 154.9056` | `1.00`（计算：对称中心线 `(89.1344 − 87.1344) / 2`） | `1.00`（同左） | 上下合计 `6.00`（计算：`160.9056 − 154.9056`）；图纸未单标上/下缘各自到 AA 的距离，单边精确值：未知 | 见左列（上下合计 `6.00`） | `tp-toh070-ds` p.5 §1、p.48 正视图（读图）；正视图标 `AA 中心` 与 `POL (88.83) × (156.59)`，背视图标 POL 距上缘与左缘各 `(0.30)`；AA 占外形面积约 `94.1 %`（计算） |
| `DFR1262` | `74.46 ± 0.15 × 162.56 ± 0.15`（CG Outline，竖放；p.4 写作 `162.56(W)*74.46(H)`） | `69.552 × 154.56` | `2.454`（计算：`(74.46 − 70.052) / 2 + 0.25`） | `2.454`（同左） | `3.38`（计算：图注 `3.13 (VA-CG) + 0.25 (AA-VA)`） | `4.62`（计算：图注 `4.37 (VA-CG) + 0.25 (AA-VA)`） | `dfr1262-ds` p.4 §1、p.5 §2（读图）；图注 `CG VA 155.06 ± 0.1 × 70.052 ± 0.1`、四边 `0.25 (AA-VA)`、顶 `3.13 (VA-CG)`、底 `4.37 (VA-CG)`，核验 `3.38 + 154.56 + 4.62 = 162.56`、`2.454 + 69.552 + 2.454 = 74.46`；AA 占外形面积约 `88.8 %`（计算） |
| `TOH548XVT-02C` | `70.16 × 126.77`（p.4、p.28 `*70.16(Outline) × *126.77(Outline)`） | `68.26 × 121.34` | 左右合计 `1.90`（计算：`70.16 − 68.26`）；图纸仅标外框至内阶 `2-0.61`，单边偏置未单标，未知 | 见左列（左右合计 `1.90`） | 上下合计 `5.43`（计算：`126.77 − 121.34`）；上下单边距离未单标，未知 | 见左列（上下合计 `5.43`） | `tp-toh548-ds` p.4 §1、p.28 正视图（读图）；若左右居中则各约 `0.95`（计算，非图注标称）；AA 占外形面积约 `93.1 %`（计算） |
| 宇锡 `YX070AMSHA01` | `89.1344 × 160.9056`（参数表）；图纸标 `89.13 ± 0.15 (Encap&LTPS) × 160.91 ± 0.15 (LTPS)`（封装玻璃高 `(157.56)`） | `87.1344 × 154.9056` | **`1.00`**（图纸直标 `2-1.00`） | **`1.00`**（同左） | **`1.00`**（图纸直标 `1.00`） | **`5.00`**（图纸直标 `5.00`） | `yuxi-params`；`yuxi-dwg`（读图）；核验 `1.00 + 87.1344 + 1.00 = 89.1344`、`1.00 + 154.9056 + 5.00 = 160.9056`；AA 占外形面积约 `94.1 %`（计算） |
| 华御智能 7.0″ AMOLED | `89.1344 × 160.9056`（参数表）；图纸标 `89.13 ± 0.15 × 160.91 ± 0.15` | `87.1344 × 154.9056` | `1.00`（计算：对称中心线 `(89.1344 − 87.1344) / 2`） | `1.00`（同左） | 上下合计 `6.00`（计算：`160.9056 − 154.9056`）；图纸未单标上/下缘各自到 AA 的距离，单边精确值：未知 | 见左列（上下合计 `6.00`） | `winfull-params`；`winfull-dwg`（读图，与 `TOH070XVT-02C` p.48 为同一玻璃外形图）；AA 占外形面积约 `94.1 %`（计算） |
| 东星强 `DXQ667003-V0` | `71.532 × 165.16`（竖放，含下端未弯折 COP 颈部；参数图写 `165.16 × 71.532*0.36mm`） | `69.552 × 154.56` | `0.99`（计算：对称中心线 `(71.532 − 69.552) / 2`） | `0.99`（同左） | 上下合计 `10.60`（计算：`165.16 − 154.56`，含下端未弯折 COP 颈部）；图纸未单标上缘与下缘各自到 AA 的距离，单边精确值：未知 | 见左列（上下合计 `10.60`） | `dxq-params`；`dxq-dwg`（读图，四角带圆角，半径未标，未知）；AA 占外形面积约 `91.0 %`（计算） |

| 候选 | 面板总厚 | 叠层明细与局部厚度 | FPC 与弯折后厚度 | HDMI 驱动板外形与总厚 | 出处 |
| --- | --- | --- | --- | --- | --- |
| `TOH070XVT-02C` | `1.028 mm`（p.5 含 POL 与泡棉）；侧视图另标 `(1.01)`（两值并存） | Detail A（10:1）：偏光片 `(0.143)` + 封装与封框 `(0.255)` + LTPS `(0.5)` + 背面泡棉 `(0.13)`，之和 `1.028 mm`（计算，与 p.5 吻合） | 正视图与背视图画展平状态，另附弯折示意图；DFPC 器件区 `Hmax: 1.56 mm`（双面胶 0.1 + 钢片补强 0.15 + FPC 0.15 + 焊锡 0.05 + 器件 1.05 + 导电布 0.03 + 绝缘胶带 0.03），TFPC 器件区 `Hmax: 1.11 mm`（读图） | 可选转换板外形与总厚：未知（本件为裸面板；若路线 C 采转换板，整机按 ADR-0092 留 `50 × 50 × 6.5 mm` 舱位） | `tp-toh070-ds` p.5 §1、p.48 正视图/侧视图/Detail A（读图） |
| `DFR1262` | `Maximum Thickness: 1.2 mm`（`cp2-dfr1262` 官方商店页，套件级说明，规格书未载；负责人第 180 批与 ADR-0093 决策 3 核准作套件级出处）；`dfr1262-ds` p.5 叠层标注因原 PDF 分辨率低不可辨，未知 | 柔性基材，无刚性背框，机械安装须外加平面前盖板与背面刚性衬板（具体补强结构归形态与外壳设计，非标称值） | 含随附独立 FPC 排线与 MIPI 转接板；FPC 弯折半径与局部器件高：原 PDF 字迹不可辨，未知 | **未知**（官方商店页与规格书均未公布随附 HDMI 驱动板与 MIPI 转接板的长、宽、高；整机按 ADR-0092 决策 3 预留 `50 × 50 × 6.5 mm` 舱位） | `cp2-dfr1262`；`dfr1262-ds` p.5 §2（读图） |
| `TOH548XVT-02C` | `0.86 ± 0.1 mm`（不含保护膜；p.4 写 `0.86`） | 无叠层分解明细 | `FPC 展开出货`（附 `FPC 弯折示意图`）；模组 FPC 连接器 `FH26-39S-0.3SHW` 处 `H = 1.47 mm`，三处元件区分别为 `H = 1.67 mm`、`1.27 mm`、`1.32 mm`（读图） | 不适用（原生 DSI 裸面板，无驱动板） | `tp-toh548-ds` p.4 §1、p.28 正视图/侧视图/弯折图（读图） |
| 宇锡 `YX070AMSHA01` | **`1.095 ± 0.15 mm`**（参数表 `1.095 mm`；机械图直标 `1.095 ± 0.15 (Total Thickness)`） | 机械图侧视叠层：`0.14 (POL)` + `(0.255)(Encap)` + `(0.5)(LTPS)` + `0.2 (泡棉)`，之和 `1.095 mm`（参数表亦标 `Glass thickness LTPS/Encap: 0.50 / 0.255 mm`） | 底部 FPC 标注 `27.11 ± 0.50`、`6.69 ± 0.50`（读图）；弯折后局部器件最大高度与允许弯折半径：截图未标，未知 | 不适用（原生 DSI 裸面板；若路线 C 外配板，板尺寸未知，整机按 ADR-0092 留 `50 × 50 × 6.5 mm` 舱位） | `yuxi-params`；`yuxi-dwg`（读图） |
| 华御智能 7.0″ AMOLED | `1.028 mm`（参数表 `Include POL&Foam`）；侧视图另标 `(1.01)`（两值并存，同 `TOH070XVT-02C`） | 背视图标 `双面胶 0.10mm`、`钢片补强 0.15(含胶)`、`POL (0.30)` 缩进（读图） | DFPC 器件区 `Hmax: 1.56 mm`，TFPC 器件区 `Hmax: 1.11 mm`（`点胶宽度 Max 0.8mm`，读图） | 不适用（原生 DSI 裸面板；若路线 C 外配板，板尺寸未知，整机按 ADR-0092 留 `50 × 50 × 6.5 mm` 舱位） | `winfull-params`；`winfull-dwg`（读图） |
| 东星强 `DXQ667003-V0` | **`0.36 mm`**（柔性裸片，不含护盖与刚性背衬；参数图与机械图同标 `0.36 mm`） | 柔性裸片无玻璃盖板与刚性背框，机械安装须外加平面护盖与刚性衬板（具体叠层归形态与外壳设计，非标称值） | 机械图直标 `FPC=0.14mm`；背面视图其余细字不可辨，COP 弯折后局部高度与最小弯折半径：未知 | 不适用（原生 DSI 裸面板，无驱动板；载板须外置 S-Wire AMOLED PMIC） | `dxq-params`；`dxq-dwg`（读图） |

### 补充三的两值并存与资料中的不一致

| 候选 | 参数 | 值一 | 值二 | 同一文档 |
| --- | --- | --- | --- | --- |
| `TOH070XVT-02C` | 型号写法（P01） | 规格书封面 `TOH070XVT-02C`（`tp-toh070-ds` p.1） | 机械图标题栏 `TOH070XVT-01C`（`tp-toh070-ds` p.48）；产品页正文 `TOQ070XVT-01C`（`tp-toh070-page`） | 否（含同一文档内两处与跨页第三处） |
| `TOH070XVT-02C` | 外形与总厚（P05、P31） | 规格表 `89.1344 × 160.9056 × 1.028 mm`（`tp-toh070-ds` p.5） | 机械图 `89.13 ± 0.15 × 160.91 ± 0.15 mm`、侧视图 `(1.01)`（`tp-toh070-ds` p.48；Detail A 之和为 `1.028`） | 是 |
| `TOH070XVT-02C` | 主座引脚名与编号（P15、P32） | §2.1 引脚表第 10 脚 `NC`、第 38 脚 `TP_INT`、第 39 脚 `NC`（`tp-toh070-ds` p.6） | p.48 图纸引脚表第 10 脚 `VPP`、第 38 脚 `TSP_ATTN`、第 39 脚 `ID`（`tp-toh070-ds` p.48，读图） | 是 |
| `TOH070XVT-02C` | 工作温度（P18） | §9 可靠性试验工作 −20 至 +70 °C（`tp-toh070-ds` p.21） | §5.2 复位表芯片级测试条件 `Ta = −40 to 85 °C`（`tp-toh070-ds` p.10，内嵌图带残字水印，负责人第 180 批与 ADR-0093 决策 3 核准仅引标称值） | 是 |
| `DFR1262` | 宽高方向记法（P05、P06） | §1 分辨率写 `1080 (W) * 2400 (H)`（短边为 W，`dfr1262-ds` p.4） | 同表紧邻两行有效区与外形写 `154.56(W)*69.552(H)` 与 `162.56(W)*74.46(H)`（长边为 W，`dfr1262-ds` p.4） | 是 |
| `DFR1262` | 有无触摸（P15） | DFRobot 官方商店页明确注明 `This display does not feature a touch interface.` 且发货清单无触摸线（`cp2-dfr1262`，DFRobot 官方商店产品页，套件级说明，规格书未载；负责人第 180 批与 ADR-0093 决策 3 核准） | 官方所链面板规格书列 `Touch IC: FT3658U`、主座第 36–40 脚与 §8 完整触摸规格及 7 针 TP FPC（`dfr1262-ds` p.4、p.7、p.14–p.15） | 否 |
| `DFR1262` | 工作温度（P18） | DFRobot 官方商店页 `−20 °C~60 °C`（`cp2-dfr1262`，DFRobot 官方商店产品页，套件级说明，规格书未载；负责人第 180 批与 ADR-0093 决策 3 核准） | 面板规格书 §11 可靠性试验 `Ta = −20 °C` 至 `Ts = +70 °C`（表面温度）；§4 DDIC 绝对最大值 `−40 to +85 °C`（`dfr1262-ds` p.8、p.25，内嵌图带上游保密水印，经 `cp2-dfr1262` 所链官方仓库取得；负责人第 180 批与 ADR-0093 决策 3 核准仅引标称值） | 否 |
| `TOH548XVT-02C` | 像素间距（P06） | 规格表 `Pixel Pitch: 90 (W) × 90 (H) um`（`tp-toh548-ds` p.4） | 按有效显示区与分辨率计算 68.26 / 1080 = 121.34 / 1920 ≈ 63.2 µm（`tp-toh548-ds` p.4，机械图另注 `Rendering`） | 是 |
| `TOH548XVT-02C` | 第 36 脚与亮度命令范围（P14、P15、P32） | §2.1 引脚表从第 35 脚直接跳到第 37 脚（漏印第 36 脚，`tp-toh548-ds` p.6）；§6.2 正文写亮度值 `00h–FFh`（p.13，含上游屏厂声明与残字水印，负责人第 180 批与 ADR-0093 决策 3 核准仅引标称值） | p.28 机械图引脚表明标 `36 TP_SCL`（读图）；§6.2 表格写 `0~1023 (3FF)`（p.13，核准同左） | 是 |
| `TOH548XVT-02C` | 逻辑电源 `VDDIO` 上限（P16） | §4.1 表格 `VDDIO` 1.65 / 1.80 / 1.98 V（`tp-toh548-ds` p.7） | 同表 Note 2 写 `VDDIO usually ranges from 1.65V to 3.3 V`（`tp-toh548-ds` p.7） | 是 |
| 宇锡 `YX070AMSHA01` | 外形四位/两位小数与 PPI 单位误印（P05、P06、P31） | 参数表 `89.1344 × 160.9056 mm`，且 `PPI` 一行数值 `315` 的单位栏误印为 `µm`（`yuxi-params`） | 机械图取两位小数标 `89.13 ± 0.15 × 160.91 ± 0.15 mm`（`yuxi-dwg`）；315 为每英寸像素数（计算约 `314.8 ppi`），非微米 | 否（跨截图） |
| 华御智能 7.0″ AMOLED | 厚度与 10 针触摸连接器型号（P15、P31、P32） | 参数表总厚 `1.028 mm (Include POL&Foam)`（`winfull-params`）；机械图标 `ZIF连接器2 OK-F501-10235`（`winfull-dwg`） | 机械图侧视图标 `(1.01)`（`winfull-dwg`）；同玻璃平台 `TOH070XVT-02C` p.48 标 `OK-F501-10325`（差 1 位数字），且华御无印刷厂内型号 | 否（含跨截图与跨候选对照） |
| 东星强 `DXQ667003-V0` | 驱动 IC 来源状态并存（P13） | 全部 3 张归档印刷截图（`dxq-params`、`dxq-dwg`、`dxq-pinout`（截图带 CSOT Confidential 水印，负责人第 181 批核准仅引标称值））均未印驱动 IC 型号（标称未知） | 卖家向负责人口头确认 `VTDR6130`（**卖家口头确认、未见印刷规格书，第 177、181 批**）；东星强官网产品页因返回 HTTP 403 未取得本地核验副本（`dxq-amoled-20261212/ACCESS.tsv`；负责人第 181 批题面另记官网曾标 `NT37701`，本地未能核验），须凭正式规格书或实物样件确认 | 否（跨来源，待正式规格书/样件核实） |

### 补充三 D2：驱动路径

平台事实沿用原提案的[平台一侧](#平台一侧)：原生 DSI 各条（`koine@d88c56d7:docs/proposals/kyto-screen-landscape.md:195–203`）、HDMI 输入模块各条（`:205–210`）与开发板一节（`:212–223`），不另抄。核对按已合入的 [ADR-0049](../decisions/0049-krepi-display-input-connections.md) 决策 1–5（`koine@d88c56d7:docs/decisions/0049-krepi-display-input-connections.md:41,47–48,53,57,58,59–60`）与 [ADR-0092](../decisions/0092-kyto-landscape-amoled-and-dsi-evolution.md) 决策 1–3（`koine@d88c56d7:docs/decisions/0092-kyto-landscape-amoled-and-dsi-evolution.md:48–59`）：

- **自发光 AMOLED 亮度控制（替代背光 PWM 调光说明）**：全部 6 个候选均为自发光 AMOLED，无独立 LED 背光恒流电路与背光 PWM 引脚，不涉及补充一/二中“RP1 PWM 模块按字面在 ADR-0049 决策 5 句外”的背光 PWM 问题（原生 DSI 候选 `TOH548XVT-02C` 经 MIPI DSI 带内 DCS 命令 `51h` 调光，已在 RP1 MIPI DSI 路径之内；其余 5 款调光机制未知）。
- **片上 EL PMIC 与外置 S-Wire PMIC 的硬件区分**：`TOH070XVT-02C`、`TOH548XVT-02C` 与宇锡 `YX070AMSHA01` 的 39 针主座经 `VBAT`（第 4–8 脚）供给片上电源 IC，载板仅需常规稳压轨；东星强 `DXQ667003-V0` 的 40 针主座直接引出 `ELVDD`、`ELVSS`、`AVDD`、`OLED_EN` 与 `EL_CTRL (Swire)`（`dxq-pinout`（截图带 CSOT Confidential 水印，负责人第 181 批核准仅引标称值）），载板必须另配外置 S-Wire AMOLED PMIC（`DFR1262` 同为外置 PMIC 面板，但在套件内已由随附 HDMI 驱动板代管；华御智能无引脚表，供电架构未知）。
- **`GPIO16 (MIPI0_DSI_TE)` 观察（R17；ADR-0092 决策 3）**：官方 `rp1-periph` §3.1.1 表 4 列 GPIO16、GPIO17 的 a2 分别为 `MIPI0_DSI_TE`、`MIPI1_DSI_TE`；`cm5-ds` §2.9.1 表 1 中这两格为空（两份官方资料不一致，不推断，同原提案 `:201`）。用 `MIPI1` 的 TE（GPIO17）会与首个实验台上被测 Pi 5 的 `GPIO17–GPIO27` 回环冲突（`koine@d88c56d7:progress/projects/kyto-0.1.md:103` MD-01），`MIPI0` 的 TE（`GPIO16`）可避开。CM5IO 两个 22 针 MIPI 座均无 TE 针（`cm5io-ds` 附录 A 图 4），0.2 实测须由简易转接板另引 40 针座上的 `GPIO16`。除 `DFR1262`（套件走 HDMI）与华御智能（无引脚表，TE 未知）外，其余 4 款原生 DSI 裸面板主座均已引出硬件 `TE` 脚。本节只作观察与 0.2 `C02`/`S13` 的设计输入，不做引脚分配。
- **两阶段显示路径演进的配合项（ADR-0092 决策 1、3）**：
  1. **路线 C（0 返工机械包络兜底）**：横握三套形态均在机内预留经 1:1 预检 0 增厚的 `50 × 50 × 6.5 mm` HDMI-to-MIPI 驱动板舱位，走 BCM2712 `HDMI0`、对外保留单路 `HDMI1`（测试接口外接 HDMI）。`DFR1262` 开箱即落于路线 C；7.0″ 三款裸面板（`TOH070XVT-02C`、`YX070AMSHA01`、华御智能）与 `DXQ667003-V0` 若在 0.1–0.3 外配 HDMI-to-MIPI 转换板亦落于路线 C。二级备选为 **路线 B2（`LIFCL-40` Video→Command FPGA 桥）**，可借助负责人自备 `LIFCL-40-EVN`，不新增采购授权（ADR-0092 决策 3）。
  2. **路线 A（kyto 0.2 CM5IO 实测门，优先演进）**：在 CM5IO 上经简易转接板引出 `MIPI0` 4 线与 `GPIO16 (MIPI0_DSI_TE)`，优先验证原生 4 线 RP1 MIPI DSI 无压缩 60 Hz 驱动：
     - 对支持无压缩 Video Mode 的面板（如本节 **`TOH548XVT-02C`（`VTDR6130`）**，规格书明写 `Video Mode 60Hz` 且 `linux-vtdr6130-init` 实证无 DSC Video Mode；以及 **东星强 `DXQ667003-V0`** 在凭正式规格书/样件核实驱动 IC 确为 `VTDR6130` 且载板配齐外置 S-Wire PMIC 的前提下），0.2 起步即可直接走原生 4 线 RP1 Video Mode 点亮（`131.6 MHz` / `164.26 MHz` 均低于 RP1 `200 MHz` 上限）；
     - 同步核验官方 `rp1-periph` §8.1 p.88 所述 RP1 DSI 主机 eDPI 支持命令模式的能力及 `linux-rp1-dsi-dma:68–69,379–380` 所示的 `DPI_DMA_IRQ_EN_TE`（bit 4）与 `DPI_DMA_CONTROL_ARM`/`DPI_DMA_CONTROL_AUTO_REPEAT` 位（Linux 驱动设为 `AUTO_REPEAT=1`，路线 A 评估单帧 `AUTO_REPEAT=0` 触发；注意 `linux-rp1-dsi-dma` 为参考源码，且 `rp1_dsi_dma` 仅作 RGB 移位 DMA、无硬件 DSC 编码器），评估 `krepi` 裸机无压缩 60 Hz Command Mode + `GPIO16 TE`（利用面板 GRAM 实现计算器静态画面停帧与按需刷新）。若路线 A 跑通，0.3 横握主板移除机内 HDMI 驱动板（0 桥片、恢复双路外接 HDMI、原 `50 × 50 × 6.5 mm` 舱位腾给散热或扩展，外壳外廓 0 改动）；若遇 RP1 硅片勘误或所选面板锁死 DSC，则无痛落回路线 C。
  3. **跨项目边界（零新增交付义务）**：RP1 MIPI DSI（含 RP1 GPIO/I²C 侧信道）与 BCM2712 HDMI 均已在 ADR-0049 决策 5 之内，本节不改 ADR-0049 与 `krepi 0.1` 计划；**本节与 ADR-0092 均不向 `krepi` 新增任何交付义务**——`krepi` 是否在 0.2/0.4 落实 RP1 eDPI Command Mode 驱动由 `krepi` 阶段实例化与跨线协商决定（未落实时路线 A 对 `VTDR6130` 仍可走无 DSC 原生 Video Mode，其余面板可落回路线 C）。
- **核对结论**：官方资料对 RP1 DSI 扫描路径限制、BCM2712 HVS/HDMI 扫描路径对 CPU 软件渲染的限制（同原提案 `:264`）、HVS 平面能力与 HVS 能否送 RP1 DSI 均未写，为“未知”，不是与分界不合；本节未发现与已定分界不合的硬件事实，不按 TS-08 登记。

| 编号 | 参数 | Tailor Pixels `TOH070XVT-02C` | DFRobot `DFR1262` | Tailor Pixels `TOH548XVT-02C` | 宇锡 `YX070AMSHA01` | 华御智能 7.0″ AMOLED | 东星强 `DXQ667003-V0` | 共同的出处；参考（源码）或计算 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P19 | SoC 一侧；是否在 ADR-0049 决策 5 之内 | 面板本体为 **RP1 MIPI DSI（4 线）**（路线 A）；外配转换板为 **BCM2712 HDMI**（路线 C）。均在 ADR-0049 决策 5 内 | **BCM2712 HDMI**（经 HVS），不经 RP1。在 ADR-0049 决策 5 内；套件无触摸回传 | **RP1 MIPI DSI（4 线）**，不占 HDMI。像素与 `51h` 调光经 RP1 DSI，控制/触摸经 RP1 GPIO/I²C，在 ADR-0049 决策 5 内 | 面板本体为 **RP1 MIPI DSI（4 线）**（路线 A；`RESX`/`TE`/触摸经 RP1 GPIO/I²C）；若路线 C 外配板为 **BCM2712 HDMI**。均在 ADR-0049 决策 5 内 | 面板本体为 **RP1 MIPI DSI**（路线 A；截图未印通道数，主线参考 4 线）；若路线 C 外配板为 **BCM2712 HDMI**。均在 ADR-0049 决策 5 内 | 面板本体为 **RP1 MIPI DSI（4 线）**（路线 A；`RESET`/`TE`/触摸经 RP1 GPIO/I²C；外置 PMIC 的 `OLED_EN`（第 18 脚，方向 `O`）与 `EL_CTRL (Swire)`（第 20 脚，方向 `O`）由面板 DDIC 直接输出控制载板外置 PMIC，不经 RP1，同补充一 `:581`）；若路线 C 外配板为 **BCM2712 HDMI**。均在 ADR-0049 决策 5 内 | 原提案 `:197,207`；`koine@d88c56d7:docs/decisions/0049-krepi-display-input-connections.md:60`；`tp-toh070-ds` p.6；`cp2-dfr1262`（DFRobot 官方商店产品页，套件级说明，规格书未载；负责人第 180 批与 ADR-0093 决策 3 核准）；`tp-toh548-ds` p.5；`yuxi-pinout`；`winfull-dwg`；`dxq-pinout`（截图带 CSOT Confidential 水印，负责人第 181 批核准仅引标称值）。参考：`linux-cm5-dts:203–204,252–262` |
| P20 | 接 CM5 的 MIPI 口或 HDMI 口号 | 路线 A 推荐 `MIPI0`（专用 `SDA0`/`SCL0`、无需 J6、`GPIO16 TE` 避开回环）；路线 C 推荐 `HDMI0`，余 `HDMI1` 作测试接口 | 推荐 `HDMI0`（`cm5-ds` 附录 B.2 偏斜 `< 1 mm` 优于 `HDMI1 < 5 mm`），`HDMI1` 留作测试接口外接 HDMI | 推荐 `MIPI0`（理由同 `TOH070XVT-02C` 路线 A，且 `GPIO16 TE` 避开回环，契合路线 A） | 路线 A 推荐 `MIPI0`（`GPIO16 TE` 避开回环）；路线 C 推荐 `HDMI0`，余 `HDMI1` 作测试接口 | 路线 A 推荐 `MIPI0`；路线 C 推荐 `HDMI0`，余 `HDMI1` 作测试接口 | 路线 A 推荐 `MIPI0`（`GPIO16 TE` 避开回环）；路线 C 推荐 `HDMI0`，余 `HDMI1` 作测试接口 | `cm5-ds` §1.3、§2.5.1、§2.5.2、§2.6.1、§4.2.2 表 5、附录 B.2；`cm5io-ds` §3.2、§5.3；原提案 `:200,208,258` |
| P21 | 配置、亮度与触摸所用的 CM5 I²C 总线 | 面板配置/调光走 DSI；仅触摸 `FT3519` 用 I²C（MIPI0 下 `SDA0`/`SCL0`，从地址未知，1.0 不接）。不做分配（R14） | 不占 `SDA0`/`SCL0` 与 `ID_SD`/`ID_SC`；HDMI DDC 用 `HDMI0_SDA`/`HDMI0_SCL`；套件无触摸 I²C 接入 | 面板配置/`51h` 调光走 DSI；仅触摸 `CST3548` 用 I²C（`SDA0`/`SCL0`，从地址未知，1.0 不接）。不做分配（R14） | 面板配置走 DSI；仅触摸 `FT3519T` 用 I²C（`TSP_SDA`/`TSP_SCL`，MIPI0 下 `SDA0`/`SCL0`，从地址未知，1.0 不接）。不做分配（R14） | 截图未印引脚表，触摸 I²C 与总线：未知（若同平台接 `MIPI0` 触摸走 `SDA0`/`SCL0`，1.0 不接）。不做分配（R14） | 面板配置走 DSI；触摸用 I²C（`TP_SDA`/`TP_SCL`，MIPI0 下 `SDA0`/`SCL0`，从地址未知，1.0 不接）；外置 PMIC 经单线 `EL_CTRL(Swire)` 与 `OLED_EN`（不占 I²C）。不做分配（R14） | 原提案 `:202,259`；`cm5-ds` §2.6.1、§2.6.2、表 4；`tp-toh070-ds` p.6；`tp-toh548-ds` p.5–p.6；`yuxi-pinout`；`dxq-pinout`（截图带 CSOT Confidential 水印，负责人第 181 批核准仅引标称值） |
| P23 | HDMI 的占用与对外接显示的影响 | 路线 A：不适用（双 HDMI 均在，三屏上限内）。路线 C：占 `HDMI0`，余 `HDMI1` 即测试接口外接 HDMI，无第二路对外 HDMI | 占 `HDMI0`，余 `HDMI1` 即测试接口外接 HDMI（ADR-0041 决策 36；R06），无第二路对外 HDMI；两个 MIPI 口空出 | 不适用（原生 DSI；双 HDMI 均留给外接显示，共三屏） | 路线 A：不适用（双 HDMI 均在）；路线 C：占 `HDMI0`，仅余 `HDMI1`（测试接口） | 路线 A：不适用（双 HDMI 均在）；路线 C：占 `HDMI0`，仅余 `HDMI1`（测试接口） | 路线 A：不适用（双 HDMI 均在）；路线 C：占 `HDMI0`，仅余 `HDMI1`（测试接口） | `cm5-ds` §2.5、§2.5.1；`koine@d88c56d7:docs/decisions/0041-kyto-long-term-plan.md:206`；原提案 `:203,209` |
| P24 | 开发板（CM5IO 与 Pi 5）与 TE 回环观察 | **路线 A**：两块板都不能直插，须自研转接板（CM5IO 一侧为 22 针 0.5 mm MIPI 座，接 `CAM/DISP 1` 须装 J6 跳线，座上 +3.3 V 电流未知，原提案 `:248`；Pi 5 一侧为 22 路排线，针距与引脚表官方未写、未知，原提案 `:216`；→ 39 针 `OK-F302-39115`，须 `VBAT` 4.2 V、`VCI` 3.0 V、`VDDI` 1.8 V 与 1.8 V `RST`；现成转接板未知，转接与接线原型属「屏幕与键盘模块原型」；CM5IO 无 TE 针，另引 40 针座 `GPIO16` 避开 `GPIO17–GPIO27` 回环）。**路线 C**：经可选 HDMI 转换板接入（详情未知） | 两块板均可经 HDMI 直连（无需 J6）：CM5IO 直接用随附全尺寸 HDMI 线；Pi 5 需另备 Micro HDMI 转 HDMI 线（Raspberry Pi 官方资料未写 Pi 5 HDMI 座型，同原提案 `:220,261`；此处照录 DFRobot 商店页套件说明）；均须 Micro USB 另供 5 V（约 3 W）。TE 回环不适用 | 两块板都不能直插，板侧两处不同同 `TOH070XVT-02C`；须自研转接板（→ 39 针 0.3 mm `FH26-39S-0.3SHW`，含 `VBAT` 4.2 V、`VCI` 3.3 V、`VDDIO` 1.8 V 与 1.8 V `RESX`）；测 Command Mode 时另引 `GPIO16 TE` 避开 `GPIO17–GPIO27` 回环（Video Mode 不依赖 TE） | 两块板均不能直插（板侧两处不同同 `TOH070XVT-02C`），须自研 39 针转接板（连接器精确料号与各轨电压范围截图未载，未知）；须另引 40 针座 `GPIO16` 接主座第 31 脚 `TE` 避开 `GPIO17–GPIO27` 回环 | 两块板均不能直插（板侧两处不同同 `TOH070XVT-02C`），须自研 39 针 `OK-F302-39115` 转接板（引脚表与电压范围截图未载，未知，须补规格书后再布线）；主座有无 TE 及针号未知（归档截图无引脚表，P12）；若补规格书后需用 TE，另引 40 针座 `GPIO16` 避开 `GPIO17–GPIO27` 回环 | 两块板均不能直插（板侧两处不同同 `TOH070XVT-02C`），须自研 40 针转接板并**板载外置 S-Wire AMOLED PMIC**（连接器料号与各轨电压范围截图未载，未知）；测 Command Mode 时另引 `GPIO16` 接主座第 22 脚 `TE` 避开 `GPIO17–GPIO27` 回环 | 原提案 `:201,212–223,248,261`；`cm5io-ds` §1.3、§3.1、§3.2、§5.3、附录 A 图 4；`pi5-brief` p.2；`rp1-periph` §3.1.1 表 4；`cm5-ds` §2.9.1 表 1；`tp-toh070-ds` p.6、p.8、p.48；`cp2-dfr1262`（DFRobot 官方商店产品页，套件级说明，规格书未载；负责人第 180 批与 ADR-0093 决策 3 核准）；`tp-toh548-ds` p.5、p.7、p.28；`yuxi-pinout`；`winfull-dwg`；`dxq-pinout`（截图带 CSOT Confidential 水印，负责人第 181 批核准仅引标称值） |
| P25 | krepi 侧需要的驱动与固件依赖 | **路线 A**：RP1 DSI 与 D-PHY（可选 eDPI + `GPIO16 TE`，不增义务）；缺本模组 60 Hz 无 DSC 初始化（`linux-icna35xx` 为 Command + DSC 1.1）；上下电时序见 P16；触摸 1.0 不接；无面板 MCU。**路线 C**：HVS + HDMI，依赖闭源转换板固件（未知） | BCM2712 HVS + HDMI（寄存器文档未知）；驱动板封装面板与 PMIC 初始化，krepi 免初始化；输出须匹配 50 Hz（EDID 实际通告竖屏 `1080×2400` 还是横屏 `2400×1080` @ 50 Hz 未知，0.2 实测核对）；驱动板固件未知；无触摸 | RP1 DSI 与 D-PHY（60 Hz 约 `789.5 Mbit/s`）；本模组初始化未随 PDF 公开，主线 `linux-vtdr6130-init`/`rp6` 实证无 DSC Video 与 Command+TE 双栖；时序见 P16，调光 DCS `51h`；触摸 1.0 不接；无面板 MCU | **路线 A**：RP1 DSI 与 D-PHY；`SH8804B` 无公开手册、无本仓已下载主线驱动、无初始化序列与上下电时序（全部未知）；触摸 `FT3519T` 1.0 不接。**路线 C**：HVS + HDMI，依赖外配板固件（未知） | **路线 A**：RP1 DSI 与 D-PHY；缺引脚表、上下电时序与 60 Hz 无 DSC 初始化（`ICNA3512` 主线参考 `linux-icna35xx` 为 Command + DSC 1.1）；触摸 1.0 不接。**路线 C**：HVS + HDMI，依赖外配板固件（未知） | **路线 A**：RP1 DSI 与 D-PHY（外置 S-Wire PMIC 由面板 DDIC 输出的 `OLED_EN`/`EL_CTRL` 直接控制，不经 RP1/krepi；载板须选配兼容外置 AMOLED PMIC，具体 PMIC 型号、轨压与面板上下电时序均未知）；**驱动 IC 须先核实**（若确为 `VTDR6130`，主线 `linux-vtdr6130-init` 给出 60 Hz `164.26 MHz` 无 DSC Video Mode 参考序列，但本模组初始化与时序仍未知）；触摸 1.0 不接。**路线 C**：HVS + HDMI（未知） | `rp1-periph` §8.1 p.88；`bcm2712.adoc:5`；`tp-toh070-ds` p.6、p.10–p.11（p.10 内嵌图带残字水印，负责人第 180 批与 ADR-0093 决策 3 核准仅引标称值）；`cp2-dfr1262`（DFRobot 官方商店产品页，套件级说明，规格书未载；负责人第 180 批与 ADR-0093 决策 3 核准）；`tp-toh548-ds` p.5、p.12–p.13（p.12–p.13 含上游保密水印与屏厂声明，负责人第 180 批与 ADR-0093 决策 3 核准仅引标称值）；`yuxi-params`；`winfull-params`；`dxq-pinout`（截图带 CSOT Confidential 水印，负责人第 181 批核准仅引标称值）。参考：`linux-icna35xx`；`linux-vtdr6130-init`/`dsc`/`rp6`；`linux-rp1-dsi-dma`；`linux-cm5-dts:252–267` |
| P26 | 与开发显示的路径是否相同 | 路线 A：**不同**（RP1 DSI vs HDMI0）；路线 C：**相同**（BCM2712 HDMI） | **相同**（同为 BCM2712 HDMI；仅板子换 CM5 且固定 50 Hz） | **不同**（开发显示为 Pi 5 HDMI0，本屏走 RP1 DSI；经转接板可在开发板 MIPI 座上走与产品相同的 DSI 路径） | 路线 A：**不同**；路线 C：**相同** | 路线 A：**不同**；路线 C：**相同** | 路线 A：**不同**；路线 C：**相同** | `koine@d88c56d7:docs/decisions/0049-krepi-display-input-connections.md:41` |
| P27 | 与 ADR-0049 的配合（②–⑤） | ② 路线 A 由 RP1 DSI 服务驱动，路线 C 由 HVS+HDMI 服务驱动；③ CPU 软件渲染单平面；④ 原生竖屏，横用 90°/270° 由 kosmo 软件合成，恢复位图 `1080×1920`；⑤ 在决策 5 内，不向 krepi 新增义务 | ② 由 HVS+HDMI 显示设备服务驱动；③ CPU 软件渲染单平面（HVS 后续允许扩展）；④ 原生竖屏，横用 90°/270° 由 kosmo 软件合成，恢复位图 `1080×2400`；⑤ 在决策 5 内 | ② 由 RP1 DSI 服务驱动（`RESX` 与可选 `GPIO16 TE` 经持页域转办）；③ CPU 软件渲染单平面；④ 横用 90°/270° 由 kosmo 软件合成，恢复位图 `1080×1920`；⑤ 在决策 5 内，不向 krepi 新增义务 | 同 `TOH070XVT-02C`（恢复位图 `1080×1920`；不向 krepi 新增义务） | 同 `TOH070XVT-02C`（恢复位图 `1080×1920`；不向 krepi 新增义务） | 同 `TOH070XVT-02C`，但恢复位图按 `1080×2400` 竖屏准备（外置 PMIC 由面板 DDIC 直接经 `OLED_EN`/`EL_CTRL` 控制，不经持页域，同补充一 `:594`；不向 krepi 新增义务） | `koine@d88c56d7:docs/decisions/0049-krepi-display-input-connections.md:47–48,53,57,58,60`；`koine@d88c56d7:docs/decisions/0092-kyto-landscape-amoled-and-dsi-evolution.md:56–59`。计算（XRGB8888）：`1080×1920×4 = 8,294,400 B`；`1080×2400×4 = 10,368,000 B` |

### 补充三 D3：交期、样件与配合项

#### 补充三的渠道（P28）

CP-2 的数值只作比较输入，不作承诺；D5 之前不重查，ADR 引用查询/归档日期（R18）。公开渠道查询与 11 张淘宝/规格书截图归档日期均为 2026-12-12（America/Los_Angeles），表内时刻为 PST（UTC−8）；公开网页均以通用 User-Agent 直接请求，未登录、未建账户、未询价、未索样、未绕过任何访问限制；宇锡与华御智能的淘宝页面信息按 ADR-0093 与第 181 批直接取自负责人归档截图（仅作 CP-2 比较输入，不采购不询价）。页面未写的写“未知”。本地副本与 SHA-256 见[补充三的出处](#补充三的出处)。

| 候选 | 渠道 | 型号或料号 | 单价与价格阶梯 | 库存 | 最小订购量 | 标称交期 | 其他 | 查询/归档时刻（PST） |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `TOH070XVT-02C` | Tailor Pixels 制造商站（`tp-toh070-page`） | `TOH070XVT-02C`（正文亦写 `TOQ070XVT-01C`） | 未知（页面无公开价格，仅提供询盘表单；询价不在本节，CP-4） | 未知 | 未知 | 未知 | 无公开零售或欧美主流经销商页面；CP-2 未取得（同补充二 CDTech 先例） | 07:20 |
| `DFR1262` | DFRobot 官方商店（`cp2-dfr1262`） | `DFR1262` | 1 件 `199.00` 美元；3+ 件 `193.00`、5+ 件 `189.00`、10+ 件 `183.00` 美元 | `Only 13 Left`（有现货 13 件） | 未知（数量框自 1 起） | 未知（页面未写标称交期） | 随附 HDMI 驱动板、MIPI 转接板、FPC 排线、HDMI 线与 Micro USB 供电线；Mouser（Access Denied）、DigiKey（HTTP 403 Cloudflare）与 Core Electronics（HTTP 403）拒绝访问，未绕过；PiShop US 与 The Pi Hut 未列本品 | 07:17 |
| `DFR1262` | Fab.to.Lab（`cp2-fabtolab-dfr1262`） | `DFR-DFR1262-6.67-Flexible` | `16,889.00` 印度卢比（INR，不换算美元） | `In Stock`（具体数量未写） | 未知 | 未知 | 印度第三方授权/零售商，作补充渠道佐证在售状态 | 07:27 |
| `TOH548XVT-02C` | Tailor Pixels 制造商站（`tp-toh548-page`） | `TOH548XVT-02C` | 未知（页面无公开价格，仅提供询盘表单；询价不在本节，CP-4） | 未知 | 未知 | 未知 | 无公开零售或欧美主流经销商页面；CP-2 未取得 | 07:20 |
| 宇锡 `YX070AMSHA01` | 淘宝（负责人归档截图 `yuxi-listing`；ADR-0093 局部放宽，仅作 CP-2 比较输入） | `YX070AMSHA01`（另列 `YX070AMSHA01GT` 选项） | `¥476` 人民币（不换算美元；页面另标 88VIP 减 2 元、淘金币可抵 4.76 元；运费 `快递 12.00`） | 未知（页面未写库存数；标 `已售 3`） | 未知（零售单件起售） | 未知（页面标 `预计后天送达`、`广东深圳`发货） | 支持 `7天无理由退货`；裸屏单价不含 HDMI 驱动板 | 2026-12-12 归档 |
| 华御智能 7.0″ AMOLED | 淘宝（负责人归档截图 `winfull-listing`；ADR-0093 局部放宽，仅作 CP-2 比较输入） | 无印刷厂内型号（`华御智能 7.0英寸 AMOLED`） | 店铺优惠后 `¥377.5` / 优惠前 `¥379.5` 人民币（不换算美元；满 5 减 2、88VIP 减 2 元；运费 `快递 6.00`） | 未知（页面未写库存数；标 `已售 0`） | 未知（零售单件起售） | 未知（页面标 `预计明天发货`、`承诺48小时内发货`、`广东深圳`发货） | 支持 `7天无理由退货`；裸屏单价不含 HDMI 驱动板，与 `TOH070XVT-02C` 同玻璃/同 `ICNA3512` 平台作国内零售价格对照 | 2026-12-12 归档 |
| 东星强 `DXQ667003-V0` | 未取得（归档 3 张截图不含价格/库存页；官网 `dxqdisplay.com` 返回 HTTP 403） | `DXQ667003-V0` | 未知 | 未知 | 未知 | 未知 | 官网产品页返回 403 未绕过（`dxq-amoled-20261212/ACCESS.tsv`）；CP-2 未取得 | 2026-12-12 |

单价区间（1 件，按币种分列不换算）：美元渠道 `DFR1262` 为 `199.00` 美元（10+ 件 `183.00` 美元；印度渠道 `16,889.00` INR）；人民币淘宝零售对照（ADR-0093 局部放宽，仅作比较输入，裸屏不含驱动板）华御智能 7.0″ AMOLED 为 `¥377.5–¥379.5`（+ 运费 `¥6`）、宇锡 `YX070AMSHA01` 为 `¥476`（+ 运费 `¥12`）；`TOH070XVT-02C`、`TOH548XVT-02C` 与 `DXQ667003-V0` 的 CP-2 价格未取得。

#### 补充三的停产、限购与运输限制（P29）

只写有出处的项；替代件与生命周期的判断不写（R18）。

| 候选 | 停产与生产期限 | 限购与运输限制 | 出处 |
| --- | --- | --- | --- |
| `TOH070XVT-02C` | 生产期限：无出处；规格书修订为 `Rev A0 Draft`（2024-09-05） | 限购：渠道未取得，未知；运输注意：避免跌落、剧烈冲击、重压、水汽与日晒（§12.2.6） | `tp-toh070-ds` p.4、p.51 §12.2.6；`tp-toh070-page` |
| `DFR1262` | 生产期限：无出处；官网与零售商在售，未标停产或生命周期状态 | 限购：官网未标单次限购（当前现货 13 件）；防护与运输注意：官方商店页强调裸屏无 IP 等级、未做湿热防护，禁止接触水/潮气/汗液/冷凝，包装测试含 80 cm 跌落（§11 第 8 项） | `cp2-dfr1262`（DFRobot 官方商店产品页，套件级说明，规格书未载；负责人第 180 批与 ADR-0093 决策 3 核准）；`dfr1262-ds` p.25 §11（内嵌图带上游保密水印，经 `cp2-dfr1262` 所链官方仓库取得；负责人第 180 批与 ADR-0093 决策 3 核准仅引标称值） |
| `TOH548XVT-02C` | 生产期限：无出处；规格书修订为 `Rev A0 Initial Released`（2026-06-26） | 限购：渠道未取得，未知；运输注意：避光、防潮与防机械冲击（§11） | `tp-toh548-ds` p.3、p.29 §11；`tp-toh548-page` |
| 宇锡 `YX070AMSHA01` | 生产期限与生命周期状态：无出处，未知 | 限购与运输限制：截图未写，未知（淘宝页标深圳发货、7 天无理由退货） | `yuxi-listing` |
| 华御智能 7.0″ AMOLED | 生产期限与生命周期状态：无出处，未知 | 限购与运输限制：截图未写，未知（淘宝页标深圳发货、48 小时内发货、7 天无理由退货） | `winfull-listing` |
| 东星强 `DXQ667003-V0` | 生产期限与生命周期状态：无出处，未知 | 限购与运输限制：无出处，未知（柔性裸片须防折痕与水汽） | `dxq-params`；`dxq-dwg` |

#### 补充三的样件到位条件（P30）

样件采购均须负责人按 TS-11 授权，写在选型 ADR 中（D5）；本提案不授权任何采购（ADR-0092 决策 3）。建议数量按 DB20：样件在 Pi 5 与 CM5IO 上分别记录（`koine@d88c56d7:docs/decisions/0041-kyto-long-term-plan.md:268`；R18）。开箱核对项按 CP-2：型号、数量、外观、随附资料。

| 候选 | 建议数量与理由 | 另需（同在授权之内） | 开箱核对项 | 出处 |
| --- | --- | --- | --- | --- |
| `TOH070XVT-02C` | 2 套（Pi 5 与 CM5IO 各 1 套分别记录）；无公开零售渠道，向制造商询价/索样须负责人按 TS-11 授权 | 须一并向制造商确认：① 随配可选 HDMI 转换板（路线 C）的精确尺寸、桥片与 60/90 Hz EDID；② 是否提供 60 Hz 无 DSC 初始化序列（路线 A）；③ 0.2 路线 A 另需自研 39 针 `OK-F302-39115` 转接板（含 `VBAT` 4.2 V、`VCI` 3.0 V、`VDDI` 1.8 V 与 `GPIO16 TE` 引出，属「屏幕与键盘模块原型」，不在本任务） | 型号（核对 `TOH070XVT-02C`/`-01C` 及 `ICNA3512`/`FT3519`）；数量；外观（玻璃无裂纹、偏光片无划伤、39 针 DFPC 与 10 针 TFPC 无折损）；随附资料（非 Draft 终版规格书、转换板说明与初始化代码） | `tp-toh070-ds` p.4、p.6、p.48、p.50 §12.1；`tp-toh070-page` |
| `DFR1262` | 2 套（Pi 5 与 CM5IO 各 1 套分别记录；DFRobot 官网当前现货 13 套，2026-12-12） | Pi 5 端另需 Micro HDMI 转 HDMI 线（CM5IO 可直接用随附全尺寸 HDMI 线）；0.2 验收时实测随附 HDMI 驱动板精确长宽高与功耗（校验是否落入 `50 × 50 × 6.5 mm` 预留舱位），并实测 50 Hz 刷新下公式编辑与滚动观感；裸片须配套平面护盖与背衬 | 型号（`DFR1262`）；数量（核对发货清单 6 项：6.67″ 柔性屏 ×1、HDMI 驱动板 ×1、MIPI 转接板 ×1、FPC 排线 ×1、HDMI 线 ×1、Micro USB 供电线 ×1）；外观（柔性基材无折痕/气泡、连接器无损、防潮包装完好）；随附资料 | `cp2-dfr1262`（DFRobot 官方商店产品页，套件级说明，规格书未载；负责人第 180 批与 ADR-0093 决策 3 核准）；`dfr1262-ds` p.27 §12 |
| `TOH548XVT-02C` | 2 块（Pi 5 与 CM5IO 各 1 块分别记录）；无公开零售渠道，向制造商询价/索样须负责人按 TS-11 授权 | 须一并向制造商索取本模组 60 Hz 无 DSC Video Mode（及 Command Mode + TE）完整初始化序列；两块开发板均须 39 针 0.3 mm `FH26-39S-0.3SHW` 转接板（含 `VBAT` 4.2 V、`VCI` 3.3 V、`VDDIO` 1.8 V 与 `GPIO16 TE` 引出，不在本任务） | 型号（`TOH548XVT-02C`，核实 `VTDR6130`）；数量；外观（超薄 0.86 mm 玻璃无崩边/裂纹、偏光片无划伤、展平 39 针 FPC 无弯折损伤）；随附资料（规格书与初始化代码） | `tp-toh548-ds` p.4、p.28、p.29 §11；`tp-toh548-page` |
| 宇锡 `YX070AMSHA01` | 2 块（Pi 5 与 CM5IO 各 1 块分别记录）；淘宝零售采购须负责人按 TS-11 授权 | 采购前或随样须向卖家/厂商索取完整正式规格书（确认供电电压范围、上下电时序、连接器精确料号、温区、寿命 T50）与 `SH8804B` 初始化代码（或确认配套 50×50 mm HDMI 驱动板规格）；路线 A 另需自研 39 针转接板（含 `GPIO16 TE`） | 型号（核对 `YX070AMSHA01` 非 `GT` 错发、FPC 丝印 `G1700FH10`）；数量；外观（1.095 mm 玻璃无崩边裂纹、39 针 FPC 完好）；随附资料（完整规格书、连接器型号与初始化序列） | `yuxi-listing`；`yuxi-params`；`yuxi-dwg`；`yuxi-pinout`；`yuxi-photo` |
| 华御智能 7.0″ AMOLED | 2 块（Pi 5 与 CM5IO 各 1 块分别记录）；淘宝零售采购须负责人按 TS-11 授权 | 采购前或随样须向卖家索取完整规格书（补齐缺失的 39 针引脚表、各轨电压、上下电时序、工作温度、寿命 T50，并核实 10 针座为 `OK-F501-10235` 还是 `10325`）及 60 Hz 无 DSC 初始化代码（或配套 HDMI 驱动板规格）；路线 A 另需自研 39 针转接板 | 型号（核对实发标签、`ICNA3512` 与 `FT3519` 批次）；数量；外观（1.028 mm 玻璃无裂纹、双 FPC 无折损）；随附资料（完整规格书、引脚表与初始化代码） | `winfull-listing`；`winfull-params`；`winfull-dwg` |
| 东星强 `DXQ667003-V0` | 2 块（Pi 5 与 CM5IO 各 1 块分别记录）；向卖家采购须负责人按 TS-11 授权 | **首要前置**：必须随样取得正式印刷规格书并**核实实际驱动 IC 是 `VTDR6130` 还是其他芯片（如官网曾标 `NT37701`）**，同时取得 40 针连接器精确料号、各轨电压、外置 S-Wire PMIC 型号与脉冲表、初始化序列及 T50 寿命；0.2 路线 A 须自研带外置 S-Wire PMIC 与 `GPIO16 TE` 的 40 针转接板，并配柔性屏刚性保护治具 | 型号（`DXQ667003-V0`，核实驱动 IC 实机型号与 40 针引脚定义）；数量；外观（0.36 mm 柔性裸片无折痕/分层/水汽、COP 颈部与 FPC 完好）；随附资料（完整正式规格书、S-Wire PMIC 要求与初始化代码） | `dxq-params`；`dxq-dwg`；`dxq-pinout`（截图带 CSOT Confidential 水印，负责人第 181 批核准仅引标称值）；`dec-170-181`（第 181 批） |

#### 补充三的结构配合项（P31）

供横握形态提案 `kyto/0.1/M00/T01` v3（批 3）直接取作输入（R19）。只写标称值与出处，不写实测值；屏幕窗口设计开孔与开孔后可见区归 kyto 目标全集 0.3 的 S07，整机安装方向归 `kyto/0.1/M00/T01`，均不在此表定（R05）。

| 项 | `TOH070XVT-02C`（7.0″ 16:9 公开 R03） | `DFR1262`（6.67″ 20:9 HDMI 套件） | `TOH548XVT-02C`（5.48″ 16:9 原生 DSI） | 宇锡 `YX070AMSHA01`（7.0″ 16:9 额外） | 华御智能 7.0″ AMOLED（7.0″ 16:9 额外） | 东星强 `DXQ667003-V0`（6.67″ 20:9 裸片） |
| --- | --- | --- | --- | --- | --- | --- |
| 面板外形（竖放；横用） | `89.1344 × 160.9056`（图 `89.13±0.15 × 160.91±0.15`）；横用 `160.91 × 89.13 mm`；POL `(88.83)×(156.59)`（`tp-toh070-ds` p.5、p.48） | `74.46±0.15 × 162.56±0.15`（CG Outline）；横用 `162.56 × 74.46 mm`；`CG VA 70.052×155.06`（`dfr1262-ds` p.4、p.5） | `70.16 × 126.77`；横用 `126.77 × 70.16 mm`（`tp-toh548-ds` p.4、p.28） | `89.1344 × 160.9056`（图 `89.13±0.15 × 160.91±0.15`，封装玻璃高 `157.56`）；横用 `160.91 × 89.13 mm`（`yuxi-params`、`yuxi-dwg`） | `89.1344 × 160.9056`（图 `89.13±0.15 × 160.91±0.15`）；横用 `160.91 × 89.13 mm`（`winfull-params`、`winfull-dwg`） | `71.532 × 165.16`（柔性裸片含下端 COP 颈部）；横用 `165.16 × 71.532 mm`（`dxq-params`、`dxq-dwg`） |
| 四边余量与面板总厚 | 左/右 `1.00/1.00`，上下合计 `6.00`（单边未知）；总厚 `1.028 mm`（侧视图 `(1.01)`） | 左/右 `2.454/2.454`，上 `3.38`，下 `4.62 mm`；最大总厚 `1.2 mm`（商店页） | 左右合计 `1.90`，上下合计 `5.43`（单边未知）；总厚 `0.86 ± 0.1 mm` | 左/右/上 **`1.00`**，下（FPC）**`5.00 mm`**（直标）；总厚 **`1.095 ± 0.15 mm`** | 左/右 `1.00/1.00`，上下合计 `6.00`（单边未知）；总厚 `1.028 mm`（侧视图 `(1.01)`） | 左/右 `0.99/0.99`（对称计算），上下合计 `10.60`（单边未知）；裸片厚 **`0.36 mm`**（不含护盖/背衬） |
| 驱动板外形与舱位输入 | 可选转换板未知；路线 C 按 ADR-0092 留 `50 × 50 × 6.5 mm` 舱位（路线 A 跑通后腾出） | 随附 HDMI 驱动板与 MIPI 转接板精确尺寸未知；按 ADR-0092 留 `50 × 50 × 6.5 mm` 舱位（0.2 实测核对） | 无驱动板（原生 MIPI DSI 裸面板） | 无随附驱动板；若路线 C 外配板则尺寸未知，按 ADR-0092 留 `50 × 50 × 6.5 mm` 舱位 | 同左（若路线 C 外配板留 `50 × 50 × 6.5 mm` 舱位） | 无随附驱动板；若路线 C 外配板留 `50 × 50 × 6.5 mm` 舱位；路线 A 须在载板留外置 S-Wire PMIC 占板面积 |
| 安装方式 | 无安装孔/耳，背面有 `双面胶 0.10 mm` 与泡棉 `0.13 mm`（`tp-toh070-ds` p.48）；玻璃防冲击 | 柔性基材无安装孔/刚性框，无 IP/湿热防护，须外加平面护盖与刚性背衬（`cp2-dfr1262`，DFRobot 官方商店产品页，套件级说明，规格书未载，负责人第 180 批与 ADR-0093 决策 3 核准；`dfr1262-ds` p.5） | 无安装孔/耳，超薄玻璃防冲击（`tp-toh548-ds` p.28、p.29） | 无安装孔/耳，背面含 `0.2 mm` 泡棉（`yuxi-dwg`） | 无安装孔/耳，背面标 `双面胶 0.10mm` 与 `钢片补强 0.15(含胶)`（`winfull-dwg`） | 柔性裸片无安装孔/刚性框与盖板，须外加平面护盖与刚性背衬（`dxq-dwg`） |
| FPC 与连接器的位置 | 主 DFPC 与触摸 TFPC 下沿引出；DFPC 器件区 `Hmax: 1.56 mm`（`OK-F302-39115`），TFPC `Hmax: 1.11 mm`（`OK-F501-10325`）（p.48） | 40 针主 FPC 下沿引出弯折至背面，配独立 FPC 与转接板；连接器精确坐标原 PDF 字迹不可辨，未知（p.5） | 39 针主 FPC 下沿展平出货；`FH26-39S-0.3SHW` 处 `H = 1.47 mm`，元件区最大 `H = 1.67 mm`（p.28） | 39 针主 FPC 下沿引出，图注 `27.11±0.50`、`6.69±0.50`；连接器料号字迹模糊不可辨，未知（`yuxi-dwg`） | 同 `TOH070XVT-02C`：DFPC `Hmax: 1.56 mm`（`OK-F302-39115`），TFPC `Hmax: 1.11 mm`（`OK-F501-10235`，`点胶宽度 Max 0.8mm`）（`winfull-dwg`） | 40 针 FPC 从下端 COP 颈部引出，图注 `FPC=0.14mm`；背面细节与连接器料号字迹不可辨，未知（`dxq-dwg`） |
| 弯折要求 | 附弯折图，允许半径与次数：未知 | 最小弯折半径与次数：未知（图注底部 `2.51 min CG-BPL Bending` 完整定义不可辨） | 展平出货附弯折图，允许半径与次数：未知 | 允许弯折半径与次数：未知 | 允许弯折半径与次数：未知 | COP/FPC 允许弯折半径与次数：未知 |
| 所需空间 | 面板 + 背面 DFPC/TFPC（`Hmax 1.56 mm`）+ 路线 C 舱位或路线 A 连接器空间 | 面板（含护盖/背衬）+ 转接板/FPC + `50×50×6.5 mm` 舱位 + 短 HDMI/5 V 走线 | 面板 + 背面 FPC（最大 `H = 1.67 mm`）+ 载板 39 针 0.3 mm 座空间 | 面板（`1.095±0.15 mm`）+ 背面 FPC（器件高未知）+ 路线 C 舱位或路线 A 连接器空间 | 同 `TOH070XVT-02C` | 柔性裸片（`0.36 mm`）+ 前护盖与刚性背衬叠层 + COP 弯折区 + 路线 C 舱位或路线 A 40 针座及外置 PMIC |
| 屏幕窗口开孔的输入 | AA `87.1344 × 154.9056`（横用 `154.9056 × 87.1344`）；POL `(88.83)×(156.59)` | AA `69.552 × 154.56`（横用 `154.56 × 69.552`）；CG VA `70.052 × 155.06`（圆角半径未知） | AA `68.26 × 121.34`（横用 `121.34 × 68.26`） | AA `87.1344 × 154.9056`（横用 `154.9056 × 87.1344`） | AA `87.1344 × 154.9056`（横用 `154.9056 × 87.1344`）；POL `(88.83)×(156.59)` | AA `69.552 × 154.56`（横用 `154.56 × 69.552`；四角带圆角，半径未标，未知） |
| 图注与公差 | 未注公差 `±0.2`，第三角投影，单位 mm（p.48） | 一般公差 `±0.2 mm`，CG 外形 `±0.15`、CG VA `±0.1`（p.5） | 未注公差 `±0.2 mm`（`X.X ±0.3、X.XX ±0.2、ANGLE ±3°`）（p.28） | 未注公差 `±0.2 mm`，外形 `±0.15`、总厚 `±0.15`（`yuxi-dwg`） | 外形 `±0.15`；未注一般公差：截图未印，未知（`winfull-dwg`） | 截图未注一般公差，未知（`dxq-dwg`） |

#### 补充三的面板座与信号组（P32）

只写连接器的型号或类型、针数与资料列出的信号组，不写逐针表（R10）。

| 候选 | 座 | 信号组 | 出处 |
| --- | --- | --- | --- |
| `TOH070XVT-02C` | 主座：39 针 FPC 连接器 `OK-F302-39115`；触摸另有一条 10 针 TFPC `OK-F501-10325` | 主座：地；`VBAT`（五针，片上 EL PMIC 输入）；`NC`（图纸第 10 脚另标 `VPP`）；MIPI D0–D3 与时钟（对间为地）；`RST`；`VDDI`（1.8 V）；`VCI`（3.0 V）；`TE`；触摸 `TP_AVDD`、`TP_DVDD`、`TP_SDA`、`TP_SCL`、`TP_RESET`、`TP_INT`（图纸标 `TSP_ATTN`）；第 39 脚 `NC`（图纸标 `ID`）。10 针 TFPC：`GND`、`TSP_AVDD`、`TSP_VDDIO`、`TSP_INT`、`TSP_SDA`、`TSP_SCL`、`TSP_RESET`、`TSP_VSYNC`、`NC` | `tp-toh070-ds` p.6 §2.1、p.13 §7.4、p.48 引脚表（读图） |
| `DFR1262` | 套件侧：标准 HDMI 输入座 + 5 V Micro USB 供电口（料号未写）；面板侧：40 针主 FPC（料号不可辨，未知）+ 规格书另列 7 针 TP FPC | 套件侧：HDMI 差分视频与 DDC + 5 V 直流供电。面板侧 40 针主座：MIPI D0–D3 与时钟（对间为地）；`IOVCC_OLED_1P8`；`ELVSS`（三针）；`ELVDD`（三针）；`AVDD_OLED_6P4`；`DVDD_1P2`；`VCI_OLED_3P3`；`LCD_ID1`/`ID2`；`AVDD_OLED_EN`；`ELVDD_ON(SWIRE)`；`ERR_OLED`；`LCD_RST`；`LCD_TE`；`TP_RST`/`SDA_TP`/`SCL_TP`/`INT_TP`/`AVDD_TP_3P0`；`NC` | `cp2-dfr1262`（DFRobot 官方商店产品页，套件级说明，规格书未载；负责人第 180 批与 ADR-0093 决策 3 核准）；`dfr1262-ds` p.6–p.7 §3、p.15 §8.3 |
| `TOH548XVT-02C` | 主座：39 针 0.3 mm 插入式连接器 `FH26-39S-0.3SHW`（图纸注 2） | 地；`VBAT(AVDD)`（五针）；`OTPV`；`TE`；MIPI D0–D3 与时钟（对间为地）；`RESX`（低有效）；`VDDIO`；`VCI`；`NC`；触摸 `TP_AVDD_3.3V`、`TP_IOVCC`、`TP_SDA`、`TP_SCL`（p.28 图纸引脚表，p.6 表漏印）、`TP-RESET`、`TP_INT` | `tp-toh548-ds` p.5–p.6 §2.1、p.28 Notes 2 与引脚表（读图） |
| 宇锡 `YX070AMSHA01` | 主座：39 针 FPC 连接器（精确料号在低清图纸中不可辨，未知；FPC 丝印 `G1700FH10`） | 地；`VBAT`（五针，片上电源 IC 输入）；`VPP`（OTP 编程压，不用悬空）；`NC`；MIPI D0–D3 与时钟（对间为地）；`RESX`（低有效）；`VDDIO`；`VCI`；`TE`（输出）；触摸 `TSP_AVDD`、`TSP_DVDD`、`TSP_SDA`、`TSP_SCL`、`TSP_RESET`（低有效）、`TSP_ATTN`；`ID`（Panel ID） | `yuxi-pinout`；`yuxi-dwg`；`yuxi-photo`（读图） |
| 华御智能 7.0″ AMOLED | 主座：39 针 ZIF 连接器 `OK-F302-39115`；触摸座：10 针 ZIF 连接器 `OK-F501-10235`（与 `TOH070XVT-02C` `10325` 差 1 位） | 归档截图未载引脚定义表，信号组：未知 | `winfull-dwg`（读图）；`winfull-listing` |
| 东星强 `DXQ667003-V0` | 主座：40 针 FPC 连接器（精确料号在截图中不可辨，未知） | 地；`ELVSS`（两针）；`ELVDD`（两针）；MIPI D0–D3 与时钟（对间为地）；`VOTP(DUMMY)`；`VCI`；`AVDD`；`IOVCC`；`OLED_EN`（`AVDD_EN signal for PMIC`）；`EL_CTRL`（`Swire signal for PMIC`）；`TE`（`DIC TE signal`）；`RESET`（`RESET FOR DIC`）；`DUMMY`（若干脚）；触摸 `TP_INT`、`TP_SDA`、`TP_SCL`、`TP_VDD` | `dxq-params`；`dxq-dwg`；`dxq-pinout`（截图带 CSOT Confidential 水印，负责人第 181 批核准仅引标称值） |

#### 补充三的 krepi 配合项（P33）

引用 P19–P27，不另写（R19）：

| 项 | `TOH070XVT-02C` | `DFR1262` | `TOH548XVT-02C` | 宇锡 `YX070AMSHA01` | 华御智能 7.0″ AMOLED | 东星强 `DXQ667003-V0` |
| --- | --- | --- | --- | --- | --- | --- |
| 接口（P19） | 路线 A：RP1 MIPI DSI（4 线）；路线 C：BCM2712 HDMI | BCM2712 HDMI（随附驱动板） | RP1 MIPI DSI（4 线） | 路线 A：RP1 MIPI DSI（4 线）；路线 C：BCM2712 HDMI | 路线 A：RP1 MIPI DSI（主线参考 4 线）；路线 C：BCM2712 HDMI | 路线 A：RP1 MIPI DSI（4 线）；路线 C：BCM2712 HDMI |
| 端口与总线（P20、P21） | 路线 A 推荐 `MIPI0`（触摸 `SDA0`/`SCL0`，1.0 不接）；路线 C `HDMI0` | 推荐 `HDMI0`（专用 DDC）；不占 `SDA0`/`SCL0` 与 `ID_SD`/`ID_SC` | 推荐 `MIPI0`（触摸 `SDA0`/`SCL0`，1.0 不接） | 同 `TOH070XVT-02C` | 同 `TOH070XVT-02C`（触摸总线截图未知，1.0 不接） | 同 `TOH070XVT-02C`（外置 PMIC 的 `OLED_EN`/`EL_CTRL` 由面板 DDIC 直接输出，不占 CM5/RP1 GPIO） |
| 对外接显示（P23） | 路线 A：双 HDMI 均在；路线 C：占 `HDMI0`，仅余 `HDMI1` | 占 `HDMI0`，仅余 `HDMI1`（测试接口外接 HDMI） | 双 HDMI 均在 | 路线 A：双 HDMI 均在；路线 C：仅余 `HDMI1` | 路线 A：双 HDMI 均在；路线 C：仅余 `HDMI1` | 路线 A：双 HDMI 均在；路线 C：仅余 `HDMI1` |
| 驱动与固件（P25） | 路线 A 缺 60 Hz 无 DSC 初始化（`ICNA3512` 主线为 Command+DSC）；路线 C 依赖转换板固件 | HVS + HDMI，匹配 50 Hz（EDID 竖屏 `1080×2400` 或横屏 `2400×1080` 未知，0.2 实测核对）；免面板初始化，依赖驱动板固件 | RP1 DSI（`789.5 Mbit/s`）；明写 `Video Mode 60Hz` 且引出 `TE`，`VTDR6130` 双栖实证；缺本模组初始化，DCS `51h` 调光 | 路线 A 缺 `SH8804B` 手册、驱动与初始化（全部未知）；路线 C 依赖外配板固件 | 同 `TOH070XVT-02C`（另缺引脚表与上下电时序） | 须先核实驱动 IC（卖家口头报 `VTDR6130`，未见印刷规格书）；若确为 `VTDR6130`，60 Hz `164.26 MHz` 在 RP1 上限内，但缺本模组初始化，且载板须配兼容面板 `OLED_EN`/`EL_CTRL` 输出的外置 AMOLED PMIC（不经 RP1/krepi） |
| 旋转（P07、P27） | 横用 90°/270°，kosmo 软件合成；恢复位图 `1080×1920` | 横用 90°/270°，kosmo 软件合成；恢复位图 `1080×2400` | 横用 90°/270°，kosmo 软件合成；恢复位图 `1080×1920` | 横用 90°/270°，kosmo 软件合成；恢复位图 `1080×1920` | 横用 90°/270°，kosmo 软件合成；恢复位图 `1080×1920` | 横用 90°/270°，kosmo 软件合成；恢复位图 `1080×2400` |
| 与开发显示（P26） | 路线 A 不同路；路线 C 同路 | 同路（BCM2712 HDMI） | 不同路（RP1 DSI） | 路线 A 不同路；路线 C 同路 | 路线 A 不同路；路线 C 同路 | 路线 A 不同路；路线 C 同路 |
| 两阶段演进边界（ADR-0092 决策 3） | 0.2 路线 A 测通可移除转换板；不向 krepi 新增交付义务 | 属路线 C 成品套件；不向 krepi 新增交付义务 | 0.2 起步可直测路线 A 无 DSC Video Mode，可选验 eDPI Command+TE；不向 krepi 新增交付义务 | 0.2 须补完整规格书后再测路线 A 或外配路线 C 板；不向 krepi 新增交付义务 | 同 `TOH070XVT-02C`（须先补引脚表与时序）；不向 krepi 新增交付义务 | 须先凭正式规格书/样件核实驱动 IC 并配外置 S-Wire PMIC；若为 `VTDR6130` 可直测路线 A 60 Hz Video Mode；不向 krepi 新增交付义务 |

### 补充三内的比较与起草建议

**以下为起草建议，供 D5 选型 ADR 取舍（CP-4），不是决定**；原提案的[推荐默认](#推荐默认)、补充一与补充二的起草建议不因本节而改，D5 的选型 ADR 在原提案（3）与三份补充（3 + 5 + 6）的全部 **17 个候选**中选定。

| 维度 | `TOH070XVT-02C`（7.0″ 16:9 公开 R03） | `DFR1262`（6.67″ 20:9 HDMI 套件） | `TOH548XVT-02C`（5.48″ 16:9 原生 DSI） | 宇锡 `YX070AMSHA01`（7.0″ 16:9 额外） | 华御智能 7.0″ AMOLED（7.0″ 16:9 额外） | 东星强 `DXQ667003-V0`（6.67″ 20:9 裸片） | 对照：补充二 `E70RF`（7.0″ 16:10 LCD） |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 横用外形 `W × H × T`（mm，P31） | `160.91 × 89.13 × 1.028`（不含板） | `162.56 × 74.46 × 1.2`（不含板，需护盖/衬板） | `126.77 × 70.16 × 0.86`（无板） | `160.91 × 89.13 × 1.095`（不含板） | `160.91 × 89.13 × 1.028`（不含板） | `165.16 × 71.532 × 0.36`（裸片，需护盖/衬板） | `160.80 × 98.70 × 1.96`（无板） |
| 横用黑边之和：长边 / 短边（mm，P05） | `2.00 / 6.00`（94.1 %） | `4.908 / 8.00`（88.8 %） | `1.90 / 5.43`（93.1 %） | `2.00 / 6.00`（直标 1/1/1/5；94.1 %） | `2.00 / 6.00`（94.1 %） | `1.98 / 10.60`（含 COP 颈部；91.0 %） | `4.20 / 9.60`（90.0 %） |
| 有效显示区与比例（P05、P06） | `154.91 × 87.13`（16:9，315 ppi） | `154.56 × 69.55`（20:9，394 ppi） | `121.34 × 68.26`（16:9，402 ppi） | `154.91 × 87.13`（16:9，315 ppi） | `154.91 × 87.13`（16:9，315 ppi） | `154.56 × 69.55`（20:9，394 ppi） | `151.20 × 94.50`（16:10，323 ppi） |
| 资料完整度与 R03 级别（P02） | 51 页公开 PDF（完整电气/时序/机械） | 27 页公开 PDF + 官方套件页（缺驱动板尺寸/EDID） | 29 页公开 PDF（完整电气/时序/机械） | 5 张归档截图（缺电压/温区/时序/PDF） | 3 张归档截图（缺引脚/电压/温区/时序/PDF） | 3 张归档截图（缺驱动 IC 印刷项/电压/时序/PDF） | 公开 PDF（完整） |
| 60 Hz 驱动就绪度（P10、P11、P25） | `ICNA3512` 缺 60 Hz 无 DSC 初始化；路线 C 需另配转换板 | 开箱经 HDMI 点亮（与开发显示同路），但固定 **50 Hz** | 明写 `Video Mode 60Hz` 且引出 `TE`，`VTDR6130` 双栖实证；缺本模组初始化 | `SH8804B` 模式/刷新率/驱动均未知 | 明印 `60/90/120/144Hz`；同 `ICNA3512` 缺无 DSC 初始化 | 明印 `60Hz`；**IC 待核实**（卖家口头 `VTDR6130` 未见印刷书），另须外置 S-Wire PMIC | 控制器时序公开，缺 GOA 初始化 |
| 外接 HDMI 数量（P23） | 路线 A：2 路；路线 C：1 路 | 1 路（`HDMI1`） | 2 路（完整保留） | 路线 A：2 路；路线 C：1 路 | 路线 A：2 路；路线 C：1 路 | 路线 A：2 路；路线 C：1 路 | 2 路（完整保留） |
| OLED 寿命 T50（S01） | 未知 | `T95 ≥ 300 h (25 °C)`，T50 未知 | 未知 | 未知 | 未知 | 未知 | LCD 背光（非 OLED） |
| CP-2 零售可得性（P28） | 未取得（B2B 询盘） | 官网现货 13 套（`$199.00`）+ 印度零售 | 未取得（B2B 询盘） | 淘宝 `¥476 + ¥12`（已售 3，裸屏） | 淘宝 `¥377.5 + ¥6`（已售 0，裸屏） | 未取得（官网 403） | Focus / DigiKey 现货（`$189.74–$220.79`） |

- **起草建议（按用途分两层，不是决定）**：
  1. **作为 `kyto/0.1/M00/T01` v3（批 3）机械与造型主画图输入**：
     - 7.0″ `16:9` 主画图方向的三款刚性 AMOLED（`TOH070XVT-02C`、宇锡 `YX070AMSHA01`、华御智能 7.0″）拥有完全一致的标称外形与有效区（`160.91 × 89.13 mm`，AA `154.91 × 87.13 mm`，屏占比 `94.1 %`），厚度集中在 `1.028–1.095 mm`（宇锡机械图进一步明确了左/右/上 `1.00 mm`、下 FPC 侧 `5.00 mm` 的精确四边黑边分配）；建议主画图继续按该 7.0″ 平台取保守包络厚 `1.095 mm`（覆盖 1.028 与 1.095 mm 两款叠层）并预留 `50 × 50 × 6.5 mm` 路线 C 驱动板兜底舱位。
     - 6.67″ `20:9` 变体方向涵盖成品套件 `DFR1262`（带盖板外形 `162.56 × 74.46 × 1.2 mm`，AA `154.56 × 69.552 mm`）与柔性裸片 `DXQ667003-V0`（含未弯折 COP 颈部 `165.16 × 71.532 × 0.36 mm`，同 AA），建议变体画图以 `DFR1262` 外廓为套件基线，并在结构上兼容柔性裸片护盖/背衬与 `50 × 50 × 6.5 mm` 舱位。
  2. **就本补充 6 个候选自身的工程落地比较（供 D5 权衡）**：
     - **7.0″ `16:9` 刚性组（`TOH070XVT-02C` / 华御智能 / 宇锡 `YX070AMSHA01`）**：资料完整度最高的是 **`TOH070XVT-02C`**（51 页完整公开 PDF，给出片上 PMIC `VBAT` 电压、上下电时序与 −20 至 +70 °C 试验）；**华御智能 7.0″** 与其共享同款玻璃与 `ICNA3512` 芯片并给出国内淘宝单块 `¥377.5` 的低门槛零售对照（且参数表明印 `60/90/120/144Hz`），但截图缺失引脚表与全套电气/温区参数，须先向卖家补取完整规格书；**宇锡 `YX070AMSHA01`** 机械图四边黑边与叠层最清晰且为 `SH8804B` 异源 IC 备选（淘宝 `¥476`），但 `SH8804B` 缺少主线开源驱动实证与电气/温区规格。三者落地共同关键门为：获 TS-11 授权后核实配套 50×50 mm HDMI 转换板（路线 C）或取得 60 Hz 无 DSC 初始化序列（路线 A），并确认 T50 寿命。
     - **6.67″ `20:9` 柔性组（`DFRobot DFR1262` / 东星强 `DXQ667003-V0`）**：**`DFR1262`** 是本节唯一具备欧美/官方现货零售（`$199.00`）且插 HDMI 即点亮（与开发显示同路、免写面板与 S-Wire PMIC 驱动）的成品套件，代价是刷新率锁死 **50 Hz**、占 `HDMI0`、驱动板尺寸未知与商店页上限 `+60 °C`；**`DXQ667003-V0`** 若经正式规格书与样件核实驱动 IC 确为 **`VTDR6130`**，理论上可在 6.67″ `20:9` 上实现原生 4 线 60 Hz 无压缩 RP1 Video Mode（`164.26 MHz`），但当前风险最高（印刷截图未印驱动 IC、卖家口头说法与官网 403 未核验信息并存、须载板外置 S-Wire AMOLED PMIC、无公开 CP-2 价格与全套电压/时序资料）。
     - **5.48″ `16:9` 原生 DSI 标杆（`TOH548XVT-02C`）**：唯一在公开规格书中明确写出 `Video Mode 60Hz`、确认 `VTDR6130` 且仅需片上 `VBAT` 供电的候选（全提案最薄 `0.86 mm`、保留双路外接 HDMI），但代价是尺寸缩至 5.48″（横用宽 `126.77 mm`，需形态重算）且需向 Tailor Pixels 询价并索取初始化序列。
- **改选条件（起草判断）**：① 获授权后向 Tailor Pixels（或华御/宇锡卖家）取得 7.0″ `16:9` 完整规格书、可选 HDMI 转换板尺寸/桥片规格（或 60 Hz 无 DSC 初始化序列）与 T50 寿命后，可优先落地 7.0″ `16:9` 主方案；② 若获授权购入 `DXQ667003-V0` 样件并凭正式规格书证实其驱动 IC 确为 `VTDR6130` 且取得外置 S-Wire PMIC 资料与 60 Hz 无压缩初始化，可切入 6.67″ `20:9` 路线 A 原生 DSI；③ 若 6 款 AMOLED 的 T50 寿命、烧屏风险、驱动黑盒或供货门坎在 D5 不可接受，则可回退补充二已入库且有欧美现货的 7.0″ `16:10` LCD（`Focus E70RF-I-MW450-N` 或 `E70RA-FW1700-N` / `ER-TFT6.95-1`）（ADR-0092 复核条件）。
- **受影响的判据**：D5（选定的候选、路线 C/A 选择与样件清单）；D3 的 P28、P30（渠道与样件授权）与 P31（`kyto/0.1/M00/T01` v3 批 3 输入）；D6 中 `kyto` 文档 `Product screen` 一行的横握部分。

### 补充三的出处

本地副本都在项目组工件目录 `kyto/0.1-e00-t00/sources/` 下，按来源各放一个目录，均未执行；公开抓取目录均有 `ACCESS.tsv` 与 `SHA256SUMS`，负责人归档截图目录 `owner-taobao-amoled-20261212/` 有 `SHA256SUMS`。查询与归档日期均为 2026-12-12（America/Los_Angeles），括注时刻为 PST（UTC−8）。平台资料（`cm5-ds`、`cm5-brief`、`cm5io-ds`、`cm5-transition`、`rp1-periph`、`pi5-brief`、`rpi-docs`）与既有参考源码（`linux-rp1-dsi`、`linux-rp1-dsi-host`、`linux-cm5-dts`）沿用原提案的[出处](#出处)，不另列。

#### 补充三的候选与范围资料（公开制造商资料）

| id | 类别 | 标题与文档号或版本 | 链接 | 查询日期（PST） | 本地副本 | SHA-256 |
| --- | --- | --- | --- | --- | --- | --- |
| `tp-toh070-ds` | 制造商 | Tailor Pixels Technology Co., Ltd.，Product Specification Model `TOH070XVT-02C`，7.0″ AMOLED Display Module (1080×1920)，51 页（页脚 `Page n of 51`，与 PDF 页号同）；`Rev A0 Draft`（2024-09-05），机械图 p.48 `Rev 01`（2024-05-29，标题栏印 `TOH070XVT-01C`），PDF 修改 2026-11-09；p.10 复位表截图边缘带残字水印（第 180 批与 ADR-0093 决策 3 核准仅引标称值）；由 `tp-toh070-page` 直接链接，不需账户 | https://tailorpixels.com/wp-content/uploads/2026/11/TOH070XVT-02C_7-inch-AMOLED-On-Cell-Touch-High-Resolution-1080x1920-MIPI.pdf | 2026-12-12（07:20） | `kyto/0.1-e00-t00/sources/tailorpixels-toq667xht-20261212/TOH070XVT-02C.pdf` | `b3be4ba1b1b32de3507f3fb7200b6694aa4ff524b2322b579b1383cc3f209155` |
| `tp-toh070-page` | 制造商（产品页；无价格与购物功能，读法同第 116 批） | Tailor Pixels，7.0 inch AMOLED, High Resolution 1080x1920, MIPI, On-Cell Touch（HTML，无版本字段；列可选转换板 `AD Board Options` 与 `tp-toh070-ds` 链接） | https://tailorpixels.com/product/7-0-inch-amoled-high-resolution-1080x1920-mipi-on-cell-touch/ | 2026-12-12（07:20） | `kyto/0.1-e00-t00/sources/tailorpixels-toq667xht-20261212/tp-7in.html` | `99a2e0191adefcc732c8886ae8782fb5fedc1631f3c499692e80fa0bb38b82fd` |
| `dfr1262-ds` | 制造商 | DFRobot 官方 GitHub 仓库 `DFRobotdl/DFR1262-DataSheet`（提交 `b968714c33`，2026-05-21）所载 `DFR1262 DataSheet.pdf`（Product Specification AMOLED Modules，27 页，按 PDF 页号记 p.n）；`Doc.No.: DFX-TM667009`，`REV: A`，`EFFECTIVE DATE: 2024-8-26`；PDF 元数据标题 `ZXYQ667009.doc1.docx`，创建/修改 2026-05-20；p.8–p.11 嵌有带 `CHIPONE CONFIDENTIAL` 水印的表格/图，p.16 嵌有带 `AVIC CONFIDENTIAL` 水印的表格，p.25 嵌有带 `CONFIDENTIAL` 水印的表格（第 180 批与 ADR-0093 决策 3 核准仅引标称值）；由 `cp2-dfr1262` 直接链接，不需账户 | https://raw.githubusercontent.com/DFRobotdl/DFR1262-DataSheet/main/DFR1262%20DataSheet.pdf （仓库页 https://github.com/DFRobotdl/DFR1262-DataSheet/blob/main/DFR1262%20DataSheet.pdf ） | 2026-12-12（07:17） | `kyto/0.1-e00-t00/sources/dfrobot-dfr1262-20261212/DFR1262_DataSheet.pdf` | `8d3cbf4ac8fe289189f53c69f8b90ead83e90b63efb5797288bfca167904964c` |
| `tp-toh548-ds` | 制造商 | Tailor Pixels Technology Co., Ltd.，Product Specification Model `TOH548XVT-02C`，5.48″ AMOLED Display Module (1080×1920)，29 页（按 PDF 页号记 p.n）；`Rev A0 Initial Released`（2026-06-26），机械图 p.28 `Rev A0`（2025-12-12），PDF 修改 2026-09-29；p.12 嵌入图带上游保密水印、p.13 上方下电图带 “…TIAL” 残字水印并含 SHENZHEN RIRIJIA DISPLAY Corporation 声明（第 180 批与 ADR-0093 决策 3 核准仅引标称值）；由 `tp-toh548-page` 直接链接，不需账户 | https://tailorpixels.com/wp-content/uploads/2026/11/TOH548XVT-02C_TOH548XVT-02C-5.48-inch-AMOLED-On-Cell-Touch-High-Resolution-1080%C3%971920-MIPI.pdf | 2026-12-12（07:20） | `kyto/0.1-e00-t00/sources/tailorpixels-toq667xht-20261212/TOH548XVT-02C.pdf` | `283b64c9622af52f6f180747018427fbe7206f888e1ee769a7b3750ca2f17a98` |
| `tp-toh548-page` | 制造商（产品页；无价格与购物功能，读法同第 116 批） | Tailor Pixels，5.48-inch Touch OLED, High Resolution 1080x1920, MIPI（HTML，无版本字段；列 `VTDR6130`/`CST3548` 与 `tp-toh548-ds` 链接） | https://tailorpixels.com/product/5-48-inch-touch-oled-high-resolution-1080x1920-mipi/ | 2026-12-12（07:20） | `kyto/0.1-e00-t00/sources/tailorpixels-toq667xht-20261212/tp-5p48in.html` | `468e5a5166f0f4536063c684d2649766ac60af85a33e3e8a835c4331b8d20fdc` |
| `tp-toh639-ds` | 制造商（只用于所查的范围与不取的理由） | Tailor Pixels，`TOH639XVT-02C` 6.39″ AMOLED 规格书（18 页，`Rev V0`，2026-03-18，`SD5207`） | https://tailorpixels.com/wp-content/uploads/2026/05/TOH639XVT-02C_6.39-inch-AMOLED-On-Cell-Touch-High-Resolution-1080x2340-MIPI.pdf | 2026-12-12（07:20） | `kyto/0.1-e00-t00/sources/tailorpixels-toq667xht-20261212/TOH639XVT-02C.pdf` | `f319f94abd9068064457f700814a12d74612f365b0a68e087fcfcfc7cffa0739` |
| `panox-po070-page` | 制造商（只用于所查的范围与不取的理由） | Panox Display，7 inch AMOLED OLED 1920X1080 Mipi（Model `PO070FMTO`，HTML，无版本字段） | https://www.panoxdisplay.com/amoled/7incholed.html | 2026-12-12（07:17） | `kyto/0.1-e00-t00/sources/panox-po070fmto-20261212/7incholed.html` | `9509e92435265194deef6e2a624415ce8db9011b09c32e3845cfc98dcf7b2c55` |
| `panox-po070-ds` | 制造商（只用于所查的范围与不取的理由；每页印 `Confidential`，不作候选参数出处） | Panox Display，`PO070FMTO` Product Specification（20 页，Doc. Version 01，2022-04-13） | https://www.panoxdisplay.com/uploadfile/datasheet/PO070FMTO_1.pdf | 2026-12-12（07:17） | `kyto/0.1-e00-t00/sources/panox-po070fmto-20261212/PO070FMTO_1.pdf` | `676bb59ae83b0de0694e8a7d530c21fb26d031e08389337d0af3cc3b88835100` |
| `wc-7in-page` | 商店页（只用于所查的范围与不取的理由） | Wisecoco，7 Inch 1920×1080 165hz 850nits OLED AMOLED（HTML，无型号、无 PDF） | https://www.wisecocodisplay.com/product/7-inch-1920-1080-165hz-850nits-oled-amoled-display/ | 2026-12-12（07:19） | `kyto/0.1-e00-t00/sources/wisecoco-top070am01wt-20261212/prod-7in-165hz.html` | `9efcf5653afd6a4137cbd7d14e9d3bde6313e78ab67665e0e9e073147dc7e906` |
| `wc-6p7in-page` | 商店页（只用于所查的范围与不取的理由） | Wisecoco，6.7 Inch Flexible Screen 2400×1080 Flexible Amoled Module（HTML，无型号、无 PDF） | https://www.wisecocodisplay.com/product/6-7-inch-flexible-screen-24001080-flexible-amoled-module/ | 2026-12-12（07:19） | `kyto/0.1-e00-t00/sources/wisecoco-top070am01wt-20261212/prod-6p7in-flex.html` | `ff7218dbdda7797329137541b7496be28e4ca78ed8cd36ba3dc452fe4b6d39ec` |

#### 补充三的负责人归档截图（ADR-0093 局部放宽 R03，11 张）

仅限补充三的 3 个额外候选（宇锡 `YX070AMSHA01`、华御智能 7.0″ AMOLED、东星强 `DXQ667003-V0`）按 [ADR-0093](../decisions/0093-kyto-third-screen-supplement-count.md) 与负责人第 180、181 批作为比较输入；均归档于项目组工件目录 `kyto/0.1-e00-t00/sources/owner-taobao-amoled-20261212/` 并以该目录 `SHA256SUMS` 核验。

| id | 类别 | 内容与用途 | 归档日期 | 本地副本 | SHA-256 |
| --- | --- | --- | --- | --- | --- |
| `yuxi-listing` | 渠道截图（ADR-0093 局部放宽，仅作比较输入） | 宇锡 `YX070AMSHA01` 淘宝详情页截图（品牌宇锡、深圳市宇锡科技、`¥476` + 运费 `¥12`、`已售 3`、`YX070AMSHA01`/`GT` 选项） | 2026-12-12 | `kyto/0.1-e00-t00/sources/owner-taobao-amoled-20261212/yuxi-yx070amsha01-01-taobao-listing.jpg` | `a2c34012b62b3d03c69eb99e89544fd1177aad4cff064dcb9c304690816cc106` |
| `yuxi-params` | 归档截图（ADR-0093 局部放宽） | 宇锡 `YX070AMSHA01` 参数页截图（10bits、`1080×1920`、`V-style4`、MIPI 4-lane、`SH8804B`、`FT3519T` On-Cell、外形/AA/玻璃厚、`PPI 315`） | 2026-12-12 | `kyto/0.1-e00-t00/sources/owner-taobao-amoled-20261212/yuxi-yx070amsha01-02-params.jpg` | `0c0e535722d785e9a39c7d59a23360b3d03cb85ec8bfa5e2eb50fdf17ee94854` |
| `yuxi-dwg` | 归档截图（ADR-0093 局部放宽） | 宇锡 `YX070AMSHA01` 机械图截图（外形 `89.13±0.15 × 160.91±0.15`、四边黑边 `1.00/1.00/1.00/5.00`、总厚 `1.095±0.15` 四层叠层） | 2026-12-12 | `kyto/0.1-e00-t00/sources/owner-taobao-amoled-20261212/yuxi-yx070amsha01-03-drawing.jpg` | `596eb68cb59e53d3dc34c3170192211bec2078c65a67960f6b3e5dff1da4c7de` |
| `yuxi-pinout` | 归档截图（ADR-0093 局部放宽） | 宇锡 `YX070AMSHA01` 39 针引脚表截图（`VBAT` 片上电源 IC、MIPI 4 线、`RESX`/`VDDIO`/`VCI`/`TE`/`TSP_*`/`ID`） | 2026-12-12 | `kyto/0.1-e00-t00/sources/owner-taobao-amoled-20261212/yuxi-yx070amsha01-04-pinout.jpg` | `5093435f26db5d70d3693be863390cc1b99249d203787b17eec539646bdac98e` |
| `yuxi-photo` | 归档截图（ADR-0093 局部放宽） | 宇锡 `YX070AMSHA01` 实物正背图截图（FPC 丝印 `G1700FH10`） | 2026-12-12 | `kyto/0.1-e00-t00/sources/owner-taobao-amoled-20261212/yuxi-yx070amsha01-05-product-photo.jpg` | `74cea0b66bfd8392950a33857c9ebee4a6f63030b05b4167e910d3d673de994e` |
| `winfull-params` | 归档截图（ADR-0093 局部放宽） | 华御智能 7.0″ AMOLED 参数页截图（`1080×1920`、`AA 87.1344×154.9056`、`89.1344×160.9056×1.028`、`ICNA3512`、`FT3519`、`60/90/120/144Hz`） | 2026-12-12 | `kyto/0.1-e00-t00/sources/owner-taobao-amoled-20261212/winfull-7in-icna3512-01-params.jpg` | `cbb08369abf1972fdecf3c60ddf187950debeef0660af4dd29a2c188d2a742d7` |
| `winfull-dwg` | 归档截图（ADR-0093 局部放宽） | 华御智能 7.0″ AMOLED 机械图截图（同 `TOH070XVT-02C` 玻璃外形、侧视 `(1.01)`、`OK-F302-39115`、`OK-F501-10235`、器件区 `Hmax 1.56/1.11`） | 2026-12-12 | `kyto/0.1-e00-t00/sources/owner-taobao-amoled-20261212/winfull-7in-icna3512-02-drawing.jpg` | `f65ec8a86d1f2045fb6cfa664e740358e28ed8c13a93e532cbb92bc05e2dc6f6` |
| `winfull-listing` | 渠道截图（ADR-0093 局部放宽，仅作比较输入） | 华御智能 7.0″ AMOLED 淘宝详情页截图（品牌华御智能 Winfull Intelligent、优惠后 `¥377.5` / 前 `¥379.5` + 运费 `¥6`、`已售 0`、48 小时发货） | 2026-12-12 | `kyto/0.1-e00-t00/sources/owner-taobao-amoled-20261212/winfull-7in-icna3512-03-taobao-listing.jpg` | `94c10a5bd8f228c8b9aa6a58dc1905e876b317c71b33059c1c5b6418266e7a71` |
| `dxq-params` | 归档截图（ADR-0093 局部放宽） | 东星强 `DXQ667003-V0` 参数图截图（6.67″、`2400×1080`、MIPI、`40PIN`、`60Hz`、On-Cell、`165.16×71.532×0.36 mm`、AA `154.56×69.552 mm`、工作 `−20~70 °C`、存储 `−30~80 °C`；未印驱动 IC） | 2026-12-12 | `kyto/0.1-e00-t00/sources/owner-taobao-amoled-20261212/dxq667003-v0-01-params.jpg` | `41627167cd310155f7aa3ff323350917a5ddf04bda79ca3d708023b15e97fd6f` |
| `dxq-dwg` | 归档截图（ADR-0093 局部放宽） | 东星强 `DXQ667003-V0` 外形图截图（竖放柔性圆角裸片 `71.532×165.16×0.36 mm`、AA `69.552×154.56 mm`、`FPC=0.14 mm`） | 2026-12-12 | `kyto/0.1-e00-t00/sources/owner-taobao-amoled-20261212/dxq667003-v0-02-drawing.jpg` | `9982b32bb1c035f164d0b8881336bb771185f08d79aad3433e5dc2c4983c0932` |
| `dxq-pinout` | 归档截图（ADR-0093 局部放宽；截图带 CSOT Confidential 水印，负责人第 181 批核准仅引标称值） | 东星强 `DXQ667003-V0` 40 针引脚表截图（`ELVSS`/`ELVDD`/MIPI 4 线/`VCI`/`AVDD`/`IOVCC`/`OLED_EN`/`EL_CTRL(Swire)`/`TE`/`RESET`/`TP_*`；截图带 CSOT Confidential 水印，负责人第 181 批核准仅引标称值） | 2026-12-12 | `kyto/0.1-e00-t00/sources/owner-taobao-amoled-20261212/dxq667003-v0-03-pinout-csot.jpg` | `010656bf10364102b1046dc1765669da4a25714760d5873477a83b72cc682f76` |

#### 补充三的渠道页面（公开抓取）

渠道页面用于 CP-2（`cp2-dfr1262` 经负责人第 180 批与 ADR-0093 决策 3 核准兼作 `DFR1262` 套件级公开说明出处，见本节“写法”一条）。

| id | 类别 | 页面 | 链接 | 查询日期（PST） | 本地副本 | SHA-256 |
| --- | --- | --- | --- | --- | --- | --- |
| `cp2-dfr1262` | 渠道（制造商自营商店；经第 180 批与 ADR-0093 决策 3 核准兼载套件级公开说明） | DFRobot 官方商店，6.67'' Flexible AMOLED Display - 2400x1080, 450cd/m²（SKU `DFR1262`，HTML；含 `$199.00` 阶梯价、库存 13 件、发货清单、50 Hz、1.2 mm、3 W、−20 °C~60 °C 及 `dfr1262-ds` 链接） | https://www.dfrobot.com/product-3113.html | 2026-12-12（07:17） | `kyto/0.1-e00-t00/sources/dfrobot-dfr1262-20261212/product-3113.html` | `9ffd3038594df806009acd627b83eca96b21095abd3fe0763da16126e27e21b4` |
| `cp2-fabtolab-dfr1262` | 渠道（第三方零售商，印度） | Fab.to.Lab，DFRobot DFR1262 6.67'' Flexible AMOLED Display（HTML；`16,889.00` INR，`In Stock`） | https://www.fabtolab.com/dfrobot-dfr1262-6.67-flexible-amoled-display-lattepanda-raspberry-pi | 2026-12-12（07:27） | `kyto/0.1-e00-t00/sources/dfrobot-dfr1262-20261212/cp2-fabtolab-dfr1262.html` | `0d84d95183444c16b3091a7014fb82514e2ba635a83125debd12e78054f34feb` |

#### 补充三新增的参考（源码）

GPL，只读不抄（R03）；只在制造商与官方资料未写的项上引用，不作标称值。

| id | 仓库@提交:路径 | 本地副本 | SHA-256 |
| --- | --- | --- | --- |
| `linux-vtdr6130-init` | `torvalds/linux@2349183d32`:`drivers/gpu/drm/panel/panel-visionox-vtdr6130.c`（全提交 `2349183d32d83a7635baa804934813bcad13fd62`，2023-01-09，初始引入无 DSC 4 线 RGB888 Video Mode） | `kyto/0.1-e00-t00/sources/linux-vtdr6130-rp1-20261212/panel-visionox-vtdr6130-2349183d32.c` | `53519eb931879bccb3edcca2f7fc07f2c59846a1f8e5c1ea6ce2b88f4c98dff1` |
| `linux-vtdr6130-dsc` | `torvalds/linux@dd336686fa`:`drivers/gpu/drm/panel/panel-visionox-vtdr6130.c`（全提交 `dd336686fa2c3cbe1b017fb1c653cc5fec79215a`，2026-07-03，增发 `0x03 0x01` 与 PPS 启用 DSC 1.2） | `kyto/0.1-e00-t00/sources/linux-vtdr6130-rp1-20261212/panel-visionox-vtdr6130-dd336686fa.c` | `01e9e0b17f62a9cf7eaae3ae107256357f7a49f733c67ffde679afcc6001c98d` |
| `linux-vtdr6130-rp6` | `torvalds/linux@74b7c75f7d`:`drivers/gpu/drm/panel/panel-visionox-vtdr6130.c`（全提交 `74b7c75f7d442cc00fa759c22f746abaa70f264f`，2026-09-25，新增 1080×1920 69×122 mm Command Mode + TE） | `kyto/0.1-e00-t00/sources/linux-vtdr6130-rp1-20261212/panel-visionox-vtdr6130-74b7c75f7d.c` | `4ab2084a68153da697f6944548a660a7f6a481cb441382aa3f9b2d8ee61ee93c` |
| `linux-icna35xx` | `torvalds/linux@c7e6e95444`:`drivers/gpu/drm/panel/panel-chipone-icna35xx.c`（全提交 `c7e6e95444f8ce006354c276220cbcf1948d086a`，2026-12-12 取得；`odin2portal_desc` 7″ 1080×1920 `ICNA3512` Command Mode + DSC 1.1） | `kyto/0.1-e00-t00/sources/linux-vtdr6130-rp1-20261212/panel-chipone-icna35xx-c7e6e95444.c` | `4d4f89b14eff62296b4694df0de2524ff822156e0ee375e55681a1c6fd759553` |
| `linux-rp1-dsi-dma` | `raspberrypi/linux@ab43720`:`drivers/gpu/drm/rp1/rp1-dsi/rp1_dsi_dma.c`（分支 `rpi-6.12.y`，全提交 `ab4372076bb840600e522ae776887ae2bc488fa6`，与 `linux-rp1-dsi` 同提交；`DPI_DMA_IRQ_EN_TE` 与 `AUTO_REPEAT`） | `kyto/0.1-e00-t00/sources/linux-vtdr6130-rp1-20261212/rp1_dsi_dma-ab43720.c` | `07c45e204fa6749450ac21c5c8a32900af43d255f88d6bc4aa352e2f9987f3af` |

#### 补充三所引的本仓库记录与项目组工件

| id 或位置 | 内容 | 版本 |
| --- | --- | --- |
| [`plans/kyto-0.1.md`](../../plans/kyto-0.1.md) | 任务行（`:108`，D1 第三份补充一句）；CP-1–CP-4（`:38–41`）；前提表（`:58`）；`kyto/0.1/M00/T01`（`:125`） | `koine@d88c56d7` |
| [ADR-0092](../decisions/0092-kyto-landscape-amoled-and-dsi-evolution.md) | 决策 1（`:48–51`）、决策 2（`:52`）、决策 3（`:56–59`）、决策 4（`:63–68`）、决策 5（`:72`）、复核条件（`:101–104`） | `koine@d88c56d7` |
| [ADR-0093](../decisions/0093-kyto-third-screen-supplement-count.md) | 补充三候选数放宽至 `≤6`、3 款负责人归档额外候选的 R03 局部放宽与决策 3（第 180 批公开 PDF 水印/声明页与 `cp2-dfr1262` 套件级出处正式核准） | 已随 `koine#1203` 合入（后于 `koine@d88c56d7`，不钉行号，同 ADR-0062 先例） |
| [AMOLED 与 v3 计划变更记录](../../progress/history/kyto/2026-12-12-amoled-and-form-v3-plan-change.md) | 会话推出 1（`:49`，批 4 补充三读法与不改 `batch: 1`）、会话推出 4（`:52`，`e00-t00-sources.tsv` 追加出处） | `koine@d88c56d7` |
| [ADR-0039](../decisions/0039-kyto-form-families-and-cm5-platform.md) | 决策 1（`:54`）、决策 3（`:63`）、决策 8 的触摸（`:80–81`）、决策 9（`:86`） | `koine@d88c56d7` |
| [ADR-0061](../decisions/0061-kyto-landscape-screen-range.md) | 决策 1（`:38`，5–7.3″ 范围）、决策 2（`:39`，7.0–7.3″ 重叠读法） | `koine@d88c56d7` |
| [ADR-0049](../decisions/0049-krepi-display-input-connections.md) | 决策 1（`:41`）、2（`:47–48`）、3（`:53,57`）、4（`:58`）、5（`:59–60`） | `koine@d88c56d7` |
| [ADR-0041](../decisions/0041-kyto-long-term-plan.md) | 决策 36（`:206`，测试接口外接 HDMI）；DB20（`:268`，样件数量） | `koine@d88c56d7` |
| [`docs/research/kyto-target/s-display.md`](../research/kyto-target/s-display.md) | S01 五类（`:82`）；OLED 寿命与烧屏核查要求（`:95`） | `koine@d88c56d7` |
| [kyto 0.1 状态](../../progress/projects/kyto-0.1.md) | MD-01 的 `GPIO17–GPIO27` 回环（`:103`） | `koine@d88c56d7` |
| 本提案 | 写法（开头一条）；前提决策 9（`:27`）；显示技术（`:56–60`）；平台一侧（`:195–223`）；原生 2 P24（`:248`）；HDMI 驱动路径（`:253–264`）；补充一（`:434`、`:511–534`、`:581`、`:594`）；补充二写法（`:750`） | `koine@d88c56d7` |
| `dec-170-181` | 项目组工件目录 `kyto/0.1-line/decisions.md`：第 170 批（`:1843`）至第 179 批（`:1925–1932`）、第 180 批（`:1935–1943`）、第 181 批（`:1946–1954`）（文件已含第 182 批 `:1957–1963`）；不入库 | 2026-12-12 11:53 修改的文件，SHA-256 `03c9823ffeda3f770527ea89c223af57281ddd315fdb1b8f9ce1a76fdbcb1d25` |
| 项目组工件目录 `kyto/0.1-e00-t00/sources/` 新增访问与校验记录 | `dfrobot-dfr1262-20261212/ACCESS.tsv`、`tailorpixels-toq667xht-20261212/ACCESS.tsv`、`panox-po070fmto-20261212/ACCESS.tsv`、`wisecoco-top070am01wt-20261212/ACCESS.tsv`、`dxq-amoled-20261212/ACCESS.tsv`、`linux-vtdr6130-rp1-20261212/ACCESS.tsv`、`amoled-scope-scan-20261212/ACCESS.tsv`、`owner-taobao-amoled-20261212/SHA256SUMS` | 2026-12-12 |
