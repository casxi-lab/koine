---
kind: proposal
status: decided
task: kyto/0.1/H01/T00
batch: 1
criteria: [D1, D2, D3]
decided_by: [ADR-0107]
---

# kyto HIL 输入注入与显示采集：比较提案

- **性质**：`kyto/0.1/H01/T00` 批 1 的比较提案，覆盖判据 D1–D3，交负责人选型（D5）；D4 为本提案按级 1 审完并合入；D6 为 D5 选型 ADR 合并后以 1 个 `kyto` PR 改写公开文档。本提案只比较，不采购，不建账户，不发询价或索样请求（R12，TS-11）；不含固件代码与固件细则（R03，`ADR-0039` 决策 7）；[推荐默认（P28）](#推荐默认p28)是起草建议，不是决定；候选的型号、价格与交期只写在本仓库（R01、R12）；不增加任何任务的交付物或判据（TS-01）。
- **判据与读法**：任务行 `koine@7a321c88:plans/kyto-0.1.md:95`，[开工记录](../../progress/history/kyto/2026-12-21-h01-t00-start.md)及 4 份冻结数据文件：读法 R01–R18（[h01-t00-readings.tsv](../../progress/data/kyto-0.1/h01-t00-readings.tsv)）、参数 P01–P28（[h01-t00-parameters.tsv](../../progress/data/kyto-0.1/h01-t00-parameters.tsv)）、平台与治理出处（[h01-t00-sources.tsv](../../progress/data/kyto-0.1/h01-t00-sources.tsv)）与改写落点 L1–L8（[h01-t00-doc-locations.tsv](../../progress/data/kyto-0.1/h01-t00-doc-locations.tsv)）。开工记录随 `absorbs: [MD-10]` 纳入 `ADR-0041` 决策 43 剩余的 `DB21`（R08）与 `DB37`（R11）；`MD-29`（`OD-M17`，台账#8003–台账#8005）随批 1 记录闭环（R14）。
- **基线与查询日期**：本仓库基线 `koine@7a321c88`（含 `koine@42410c08` 与开工记录 PR `koine#1490` 的冻结数据文件），代码仓库基线 `kyto@fe075ccc`；本文仓库路径与行号均按这两个提交钉住。本提案新增外部硬件资料、开源源码与公开渠道页面的查询日期均为 `2026-12-21`（America/Los_Angeles）/ `2026-12-22`（UTC）；沿用自 `E00/T00`、`E00/T01` 的平台与标准副本保留原查询日期 `2026-11-14`（见[出处索引](#完整出处索引)）。
- **写法口径（R02、R06）**：
  - 每格标注出处 ID（见[完整出处索引](#完整出处索引)）及页、节、表、图或行。PDF 写印页 `p.n`（与 PDF 页序的关系见出处表）；源码写 `仓库@提交:路径:行`；网页与文本副本写出处 ID 与对应章节或行号。
  - **标称**仅取自制造商公开资料、Raspberry Pi 官方资料或 USB-IF 标准。**参考（源码）**指上游内核、开源固件或第三方协议整理的源码/文档，不计作标称值。**计算**由标称值算出并列明输入，不进标称列。**推理**用于 Rust crate 版本/许可信息及由标准或规则推出的工程结论。查不到或页面未归档的项目一律写**未知**，不估计、不推断。同一份或两份资料对同一参数给出不同值时，两值并写并汇总于[两值并存与资料差异](#两值并存与资料差异)。
  - 全部货币金额统一写 ISO 币种代码（如 `USD 319.00`、`GBP 3.80`）。
  - 所有外部资料与公开渠道仅引用 `kyto/0.1-line/h01-t00/sources/MANIFEST.tsv` 中 HTTP 200 本地归档副本与 `h01-t00-sources.tsv` 冻结条目；HTTP 403、SPA 入口或检索摘要一律不作出处，单列于[未取得访问记录清单](#未取得访问记录清单)。

---

## 前提与双板通用强制约束

本提案的候选筛选、工程边界与推荐默认均受以下负责人已定前提与平台事实约束（R01、R03–R05、R08–R11）：

1. **双板通用强制前提（R01）**：全部注入器与采集设备候选须同时在 **Raspberry Pi 5** 与 **官方 CM5 IO Board（下称 CM5IO）** 上可用，不能者不列为候选。
   - **USB 主机侧**：Pi 5 与 CM5IO 的对外 USB 3.0 Type-A 主机口均来自 RP1 的双独立 xHCI 控制器（不支持 Device-mode，`rp1-periph` §1、第 5 章 p.62；`pi5-brief`；`cm5-ds` §1、§2.4；`cm5io-ds` §2–§3）。供电限流存在差异：Pi 5 配 3 A 电源时下游 USB 限流 `600 mA`，配 5 A（25 W）PD 电源时与风扇合计限流 `1600 mA`（`i3-power-adoc:81`、`:117`；`i3-usb-adoc:20`、`:27–31`）；CM5IO 两个 USB 3.0 Type-A 口合计限流约 `1.2 A`（`cm5io-ds` §2–§3；`koine@7a321c88:docs/architecture/hardware-platform.md:43`）。
   - **HDMI 输出侧**：Pi 5 为两路 4Kp60 **micro HDMI（Type-D）**（`pi5-brief` p.1；`i1-rpi5-brief`）；CM5IO 为两路全尺寸 **HDMI 2.0（Type-A）**（`cm5-ds` §2.5.1；`cm5io-ds` §2–§3）。
   - **断电零反向电压与 DWC2 约束**：CM5 在断电或关机时任何引脚不得存在外部电压，否则可能无法再次上电（`cm5-ds` §4.2.1；`koine@7a321c88:docs/architecture/hardware-platform.md:34`）；CM5IO 的 USB-C 口 `J11` 兼作 5 V 输入与 BCM2712 DWC2 设备口（`cm5io-ds` §2–§3；`koine@7a321c88:docs/decisions/0050-kyto-dwc2-device-port.md:44`、`:76`），按 `ADR-0049` 决策 2、5（`koine@7a321c88:docs/decisions/0049-krepi-display-input-connections.md:49`、`:61`）与 `ADR-0050` 决策 1、5，**注入器仅接 RP1 USB 3.0 Type-A 口，严禁接 CM5IO `J11`（DWC2）**。
2. **嵌入式固件框架（`ADR-0039` 决策 7，R03）**：`koine@7a321c88:docs/decisions/0039-kyto-form-families-and-cm5-platform.md:73–76`。需要固件的实验台注入器由 `kyto` 自写 Rust 固件（MIT 许可）；所用微控制器由 `kyto/0.1/H01/T00` 选型 ADR 正式引入（即便 `ADR-0100` 决策 2 已为横握键盘引入 `RP2040`，`koine@7a321c88:docs/decisions/0100-kyto-landscape-keyboard-decision.md:59–61`，D5 ADR 仍须明示其在注入器侧的引入）；外部依赖、仓库路径、验证与评审细则待独立固件 ADR 定版，本提案不含固件代码；公开资料不可改写固件者不列为“需自写固件”候选。
3. **两段划分、两实例与产品路径边界（`ADR-0041` 决策 34–36）**：`koine@7a321c88:docs/decisions/0041-kyto-long-term-plan.md:202–206`。0.1 第一段交付本提案、选型 ADR 及 `kyto/0.1/H01/T01` 设备抽象与模拟设备；0.2 队首第二段交付实物驱动、`bench/` 设计文件、集成与双板鉴定（决策 34）。0.2 起单主机两实例（Pi 5 与 CM5IO 各一），第二实例采购按 TS-11 另行授权（决策 35）。整机矩阵注入与产品屏相机采集属 B06（产品路径 HIL），不在本任务（决策 36）。
4. **显示采集两级比较口径（`DB21`，`ADR-0041` 决策 43，R08）**：`koine@7a321c88:docs/decisions/0041-kyto-long-term-plan.md:269`。开发显示经无损链路用区域逐位摘要（`Digest`）；产品屏相机采集（B06）或有损链路只用测试图案或预登记阈值相似度；**有损设备严禁配逐位摘要**（第二段计划校验在上电前拒跑）。
5. **实验台设备固件写入授权（`DB37`，`ADR-0041` 决策 43，R11）**：`koine@7a321c88:docs/decisions/0041-kyto-long-term-plan.md:282`。实验台设备（注入器等）自身固件的写入按设备固件版本一次授权，写入记录进实验台硬件清单；被测对象上的写入仍逐次授权（`ADR-0041` 决策 23 清单除外）。
6. **按键重复与 USB HID 报告边界（R04）**：`koine@7a321c88:docs/proposals/kosmo-display-stack.md:79`、`:86–88`。按键重复只由 `kosmo` 显示服务器产生，驱动只送按下与释放；注入器只表达“按住某键若干时长”，不发成串按下报告。注入报告须合 USB HID 启动协议键盘 8 字节格式（修饰键位图 + 保留字节 `0x00` + 至多 6 个键盘页 `0x07` 键码，溢出报 `ErrorRollOver` `0x01`；`usb-hid-1.11` 附录 B.1、附录 C；`usb-hut` §10）。
7. **许可与写入护栏（`ADR-0036` 决策 4、9、10，R10）**：`koine@7a321c88:docs/decisions/0036-kyma-into-kyto-and-hil.md:58–77`。`kyto` `tools/` 为 MIT、`bench/` 为 CERN-OHL-P-2.0；GPL 代码不进 `kyto` MIT 路径，只借设计。证据要求归 `krepi` 0.2，本任务仅交付能力与两类负例检出。

---

## 候选总览

按 R01 与第 198 批题 3（`owner-198`）照 B01 实查，两类各列 3 个同时适用于 Pi 5 与 CM5IO 的候选。

### 输入注入器候选（≤3）

| 编号 | 候选方案 | 制造商与型号（主部件） | 固件与许可路线 | 双板通用性（P03） |
| --- | --- | --- | --- | --- |
| **I1** | **原生 USB 设备 MCU + `kyto` 自写 Rust 固件** | Raspberry Pi Ltd `Raspberry Pi Pico`（`SC0915` / `SC0916`）或 `Raspberry Pi Pico H`（`SC0917`，预焊排针），核心 `RP2040` | 需自写 Rust/MIT 固件（`ADR-0039` 决策 7；复用 `ADR-0100` 已引入之 `RP2040`，D5 ADR 须明示注入器侧引入；刷写按 `DB37`）；生态 crate 为 `MIT OR Apache-2.0` | 可用（全速 12 Mbps HID 设备，接两板 RP1 USB 3.0 Type-A 口） |
| **I2** | **固定功能 UART 转 USB HID 芯片** | 南京沁恒微电子（WCH）`CH9329`（SOP-16 裸片，LCSC `C2838834`；无原厂成品开发板公开渠道） | 零自写固件（出厂闭源固定 ROM/OTP 固件，不触发 `ADR-0039` 决策 7）；主工具侧为纯 MIT 串口协议客户端 | 可用（全速 12 Mbps HID 键盘/复合设备，接两板 RP1 USB 3.0 Type-A 口；裸片须另行制板焊接） |
| **I3** | **Linux USB OTG `hidg` 单板机** | Raspberry Pi Ltd `Raspberry Pi Zero 2 W`（无排针 `SC1176`，带排针 `SC0721`；核心 `RP3A0` SiP） | 无 `kyto` 嵌入式固件；独立运行外部 Linux 内核（`GPL-2.0+`）`f_hid` configfs gadget 与用户态代理，通过网络/串口与 `kyto` MIT 仓库物理隔离 | 可用（micro-USB OTG 口作 USB 2.0 HS/FS HID 设备接两板 RP1 USB 3.0 Type-A 口；须外加去 VBUS 线缆） |

### 显示采集设备候选（≤3）

| 编号 | 候选方案 | 制造商与型号（主部件） | 采集与无损路线 | 双板通用性（P03） |
| --- | --- | --- | --- | --- |
| **C1** | **专业免驱 UVC USB 3.0 HDMI 采集棒** | Nanjing Magewell Electronics Co., Ltd.（美乐威）`USB Capture HDMI Gen 2`（P/N `32060` / SKU `320600000`） | 标准 UVC 免驱（macOS `AVCaptureSession`）；经 `USB Capture Utility V3` 启用 `RGB24`（4:4:4 未压缩）并关闭缩放/保持量化范围一致后支持无损 1:1 采集 | 可用（设备端全尺寸 HDMI Type-A；Pi 5 配 micro-HDMI 转 HDMI 线，CM5IO 用标准 HDMI 线） |
| **C2** | **HDMI-to-CSI-2 桥接板 + Raspberry Pi Linux 采集单板** | 桥接芯片 Toshiba `TC358743XBG`（桥接板：Geekworm `C790` 或 Waveshare `19137`）+ 采集单板 Raspberry Pi Ltd `Raspberry Pi 4 Model B 2GB`（`SC0193`）或 `Raspberry Pi 5 4GB`（`SC1111`/`SC1431`） | 独立 Linux 单板本地 V4L2（`GPL-2.0-only` 内核驱动）直采 `RGB24`/`RGB888_1X24` 原帧后经以太网传 Mac；Pi 4B 2-lane `RGB888` 限 `1080p30`，Pi 5 存在厂商标注的丢帧与驱动限制 | 可用（桥接板输入为全尺寸 HDMI Type-A；两被测板接法同 C1） |
| **C3** | **消费级免驱 UVC USB 3.0 HDMI 采集棒（有损/未证实无损对照）** | Elgato（Corsair 旗下）`Cam Link 4K`（SKU `10GAM9901`） | 标准 UVC 免驱；已归档官网明确标 `4K60 (MJPG only)`（有损压缩），其余分辨率像素格式与子采样未载明（未知，不推断无损）；按 DB21 严禁配逐位摘要 | 可用（设备端全尺寸 HDMI Type-A；两被测板接法同 C1） |

### 非候选简注（不占 3 候选名额）

- **Blackmagic Design `UltraStudio Express Recorder 3G`**（产品页代码 `W-DLUS-17`，MPN `BDLKULSDMAEXREC3G`；`c3-bmd-express`、`ch-markertek-bmd`）：官网标价 `USD 179`（Markertek `USD 179.00`、`InStock`），具备 `1 × HDMI 2.0 type A` 输入，支持 `1080p60` 与广播级 10-bit 接口。不列入主表候选的理由：（1）主机接口强制要求 `1 × USB Type-C supporting USB 40Gbps`（USB4 或 Thunderbolt 4，`c3-bmd-express`），不兼容普通 USB 3.x 口；（2）非 UVC 免驱，依赖专有软件与驱动栈（官网要求 `Mac 15.0 Sequoia, Mac 26.0 Tahoe or later`）；（3）已归档产品规格页未载明用户自定义 HDMI EDID 能力（未知）。因此仅作简注，主表 C3 保留消费级免驱 UVC 对照 `Elgato Cam Link 4K`，构成“专业无损 UVC（C1）— 开源 CSI 桥接单板（C2）— 消费级有损/未知无损 UVC（C3）”三条正交路线。

### 关键对比一览

下表仅作快查摘录；各格的出处 ID、页/节/行、参考（源码）与计算细节见下文 D1–D3 同编号条目。

| 维度 | I1（Pico / RP2040） | I2（WCH CH9329） | I3（Pi Zero 2 W） |
| --- | --- | --- | --- |
| USB 速度（P04） | Full Speed 12 Mbps | Full Speed 12 Mbps | USB 2.0 OTG（HS 480 Mbps / FS 12 Mbps） |
| 8 字节启动键盘（P05） | 支持（自写固件） | 支持 8 字节键盘报告（芯片 Mode 0/1 配串口 Mode 0/2，芯片 Mode 2 仅配串口 Mode 0；Boot Subclass 细节未知） | 支持（configfs `f_hid`） |
| 报主机取走时刻 `polled_at`（P06） | 支持（硬件 `BUFF_STATUS` IRQ，须等待完成而非 `write()` 返回） | 串口不支持（手册仅载硬件翻转脚 `UP`；官方协议包未取得，未知） | 有限支持（`write()` 后须 `poll(POLLOUT)`，含 OS 调度与双机时钟偏移） |
| Mac 控制链路（P07） | 外置 USB-UART 接 `UART0` | 外置 USB-UART 接 `TXD`/`RXD` | Wi-Fi（2.4 GHz）或外置 USB-UART 接 GPIO 14/15 |
| 心跳中断全键释放（P08） | 支持（硬件 Timer + Watchdog，固件实现） | 不支持（手册无看门狗/心跳释放机制） | 支持（用户态守护进程实现，依赖 OS） |
| VBUS 隔断（P10） | 板载 `D1` 阻断 `VSYS→VBUS` + 切 DUT `+5 V` 线 | 芯片支持独立供电，须切 DUT `+5 V`；内置 `D+` 1.5 kΩ 上拉 | 简化原理图未绘 `J2` 接线（未知），须外加切 `+5 V` 线/隔离器 |
| 固件与引入（P11） | 需自写 Rust/MIT 固件（D5 ADR 明示 RP2040 + 独立固件 ADR + `DB37`） | 零自写固件（闭源固化） | 无 `kyto` 固件；外部 Linux `GPL-2.0+` 独立隔离 |
| 渠道库存与单价（P25） | 多家授权现货：`USD 3.95–5.00` / `GBP 3.80–4.80` | LCSC 裸片现货 `834` 颗：`USD 1.0351`（@1）；无原厂成品板 | PiShop / Adafruit / The Pi Hut 均**缺货**（`USD 17.25–19.05` / `GBP 14.40–17.30`） |

| 维度 | C1（Magewell Gen 2） | C2（TC358743 + Pi 4B/5） | C3（Elgato Cam Link 4K） |
| --- | --- | --- | --- |
| 是否无损（P13） | 支持 1:1 无损（须启用 `RGB24`、关缩放、对齐量化范围；默认 `YUY2` 为有损） | 支持无损 `RGB888`/`RGB24`（Pi 4B 2-lane 限 `1080p30`；Pi 5 4-lane 有驱动/丢帧限制） | 否 / 未知（`4K60` 标 `MJPG only` 有损；其余像素格式未载明，按 R06 不推断无损） |
| 分辨率与帧率（P14） | 规格页最大输入 `2048×1080@60` 4:4:4、采集至 `2048×2160`（两值并存）；`1080p` 至 `75 fps` | Waveshare 2-lane `RGB888` `1080p@30`；Geekworm Pi 4B `1080p@50`、Pi 5 `1080p@60` | `4K60 (MJPG only)`、`4K30`、`1080p60/30`、`720p60/30`、`576p50`、`480p60` |
| macOS 取帧与驱动（P16） | 标准 UVC 免驱（`AVCaptureSession`） | Mac 零驱动（单板 V4L2 抓帧经以太网传 Mac） | 标准 UVC 免驱（`macOS 13+`，无驱动要求） |
| EDID 设定（P17） | 可设定（`USB Capture Utility V3` 改时序或导出/导入自定义 EDID） | 可设定（内核 `tc358743_s_edid`，`v4l2-ctl --set-edid`） | 未知（已归档官网未载明） |
| DB21 允许比较方式（P21） | `RGB24` 无损配置下可用 `Digest`；默认 `YUY2` 严禁 `Digest` | 直采 V4L2 `RGB24` 可用 `Digest`；`UYVY`/MJPEG 严禁 `Digest` | 严禁 `Digest`；仅可用 `Pattern` 或预登记阈值 `Similarity` |
| 渠道库存与单价（P25） | Markertek 现货 `USD 319.00` | Waveshare `USD 24.99` / Geekworm `USD 30.00` + Pi 4B `USD 67.50` 或 Pi 5 `USD 110.00`（均有货） | Elgato 官网现货 `USD 99.99`（限购 `2` 件） |

### 两值并存与资料差异

按 R02 原则，以下同一对象在不同已归档资料中的两值或表述差异均如实并存，不私下择一：

1. **C1 最大输入分辨率（`c1-mw-prod` vs `c1-mw-specs`）**：产品主页面 `c1-mw-prod` 写 `"Support input resolution up to 2048×2160 pixels"`；技术规格页 `c1-mw-specs` 在 `Input Features` 写 `"165M HDMI receiver, max input 2048x1080 60fps 4:4:4"`，在 `Process and Capture Features` 写 `"Capture videos up to 2048x2160, frame rates up to 120fps"`。
2. **I3 推荐供电电流（`i3-zero2w-brief` vs `i3-power-adoc`）**：产品简介 `i3-zero2w-brief` p.3 写 `Input power: 5V DC 2.5A`；官方电源文档 `i3-power-adoc:109–112` 表格对 `Zero 2 W` 写 `Recommended PSU: 2A`（`:110`）与典型裸板活动电流 `350 mA`（`:112`）。
3. **C2 在 Raspberry Pi 5 上的支持状态（`c2-ws-wiki` vs `c2-gw-wiki` vs `c2-overlays-readme` vs `c2-pikvm-v2`）**：Geekworm `C790` Wiki（`c2-gw-wiki`）标称经背面 22-pin 4-lane 在 Pi 5B 上可达 `1080p60`；Waveshare `19137` Wiki（`c2-ws-wiki`）第 8 节明确警示 Pi 5 采集目前存在丢帧问题（`"there is currently a frame drop problem in the collection"`）且 FAQ 写不支持 Pi 5；内核源码 `c2-overlays-readme:5698–5699`、`5724–5725` 对 `tc358743` 与 `tc358743-pi5` 的 `4lane` 参数均注明 `"only applicable to Compute Modules CAM1 connector"`；PiKVM V2 手册（`c2-pikvm-v2`）写因 Pi 5 无硬件视频编码器故不支持 Pi 5。
4. **I1 在 PiShop.us 的库存计数与官方 RRP（`i1-pico-ds` vs `ch-pishop-pico` / `ch-pishop-picoh`）**：官方数据手册 `i1-pico-ds` 表 6 p.24 列 Pico `SC0915` 建议零售价 `USD 4.00`、Pico H `SC0917` `USD 5.00`；PiShop.us 归档页 `ch-pishop-pico` 标 `USD 3.95`（库存 `225`）、`ch-pishop-picoh` 标 `USD 5.00`（库存 `376`）。

---

## D1：逐项参数比较（P01–P18）

### 输入注入器详表（P01–P11）

#### 候选 I1：Raspberry Pi Pico / Pico H（RP2040）+ `kyto` 自写 Rust 固件

| 编号 | 参数 | 标称（制造商、官方或标准） | 出处 | 计算、参考（源码）或推理（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | 制造商：Raspberry Pi Ltd；开发板：`Raspberry Pi Pico`（无排针，`SC0915` / `SC0916`）与 `Raspberry Pi Pico H`（预焊 40-pin 排针，`SC0917`）；主控微控制器：`RP2040`（配 2 MB QSPI Flash） | `i1-pico-ds` §1 p.4、Appendix A.2 表 6 p.24；`i1-rp2040-ds` 封面 | 两个变体功能电路一致，仅排针焊接不同；实验台接外置 USB-UART 时 `SC0917`（Pico H）免手工焊排针（推理） |
| P02 | 资料出处与版本 | `RP2040 Datasheet`（Release 14，Build date `17/12/2026`，Build version `23a2d62c06e7`，615 页）；`Raspberry Pi Pico Datasheet`（Release 22，Build date `19/11/2026`，Build version `d9d02bdfeecd`，31 页，含 Appendix B 原理图）；查询日 `2026-12-21 LA / 2026-12-22 UTC` | `i1-rp2040-ds` 版权页；`i1-pico-ds` 版权页；完整 URL 与 SHA-256 见[完整出处索引](#完整出处索引) | 参考（源码）：`i1-embassy-rp-usb`（`embassy-rs/embassy@84444a19eb57:embassy-rp/src/usb.rs`）、`i1-embassy-usb-boot`（`embassy-rs/embassy@5b9fb268e6ca:embassy-usb/src/class/hid/boot.rs`）；推理（crate）：`i1-embassy-usb` `0.7.0`、`i1-embassy-rp` `0.10.0`、`i1-usbd-hid` `0.10.2`、`i1-rp2040-hal` `0.12.0` |
| P03 | 双板通用适用性 | Pi 5 与 CM5IO 均提供 RP1 双独立 xHCI USB 3.0 Type-A 主机口，向下兼容全速 USB 1.1/2.0 设备；RP2040 为 USB 2.0 兼容全速设备，双板通用 | `i1-rp2040-ds` §4.1.1.1.1 p.374；`rp1-periph` §1、第 5 章 p.62；`pi5-brief`；`cm5-ds` §2.4；`cm5io-ds` §2–§3 | 两板均接 RP1 Type-A 口，接入 `krepi` 同一 RP1 xHCI 与 USB HID 启动键盘驱动路径（推理，对照 `ADR-0049` 决策 2、5） |
| P04 | USB 设备速度 | USB 2.0 兼容全速设备（**Full Speed 12 Mbps**），集成 USB 1.1 PHY（Pico 板载 27 Ω 串联电阻引至 micro-USB `J1`） | `i1-rp2040-ds` §4.1.1、§4.1.1.1.1 p.374；`i1-pico-ds` §4.7 p.23、Appendix B p.25 | 标准全速中断 IN 端点轮询周期 `bInterval` 以 `1 ms` 帧为单位（`usb-hid-1.11` 附录 E） |
| P05 | 所发报告形式 | 硬件支持中断 IN 端点与标准 HID 1.11 启动协议键盘 8 字节报告（`[modifiers, 0x00, k0..k5]`，键码取自 `0x07` 键盘页，溢出报 `ErrorRollOver` `0x01`）；具体报告行为由 `kyto` 自写固件实现，只表达按住时长、不发成串重复报告 | `usb-hid-1.11` 附录 B.1、附录 C；`usb-hut` §10；`i1-rp2040-ds` §4.1.1 p.374；R04 | 参考（源码）：`i1-embassy-usb-boot:13–22` 定义 `KeyboardReport`（`modifiers: u8`、`keycodes: [u8; 6]`），经 `to_bytes()`（`:83–86`）插入保留字节 `0` 序列化为 8 字节报告，`:30–67` 定义标准启动键盘报告描述符；推理（crate）：`i1-embassy-usb` `0.7.0`、`i1-usbd-hid` `0.10.2` |
| P06 | 能否报告主机取走时刻（`polled_at`） | **硬件支持**：RP2040 USB 控制器在 Device IN 传输 `ACK phase` 收到主机 `ACK` 后进入 `status phase`，清除缓冲区 `AVAILABLE`/`FULL` 位并置位 `BUFF_STATUS`（触发 `USBCTRL_IRQ`） | `i1-rp2040-ds` §4.1.2.8.2 p.380、§4.1.4 `BUFF_STATUS` p.392 | 参考（源码）：`i1-embassy-rp-usb:291–293`、`:337` 处理 `buff_status` 中断；`:613–651` `EndpointIn::write()` 在提交新包前等待上一包 `!available(0)`，置 `available(0, true)` 后即返回 `Ok(())`。**关键结论（推理）**：`kyto` 固件不可在 `write()` 返回时记 `polled_at`，须在写入后显式等待该端点下一次 `BUFF_STATUS` / `!available(0)` 完成事件再经控制串口回传完成回执；其中从提交报告到主机取走的等待区间至多为 1 个 `bInterval` 轮询周期（最小 `1 ms`），而 `polled_at` 的观测延迟仅含 `BUFF_STATUS` 触发后经 UART0 回传 Mac 的微小固定串口传输时延 |
| P07 | Mac 控制链路 | RP2040 具备 2 路独立 PL011（r1p5）UART（`UART0` 默认引至 Pico `GPIO0` TX / `GPIO1` RX），经外置 3.3 V USB-UART 适配器接 Mac；使 Pico 板载 micro-USB `J1` 专用于接被测板 HID | `i1-rp2040-ds` §4.2 p.405；`i1-pico-ds` §1 图 2 p.4、§2.1 图 4 p.7 | 外置 USB-UART 适配器在 macOS 上可对照既有实验台 `Console` 串口抽象风格接入（推理，对照 `kyto@fe075ccc:tools/kyto-bench/src/device.rs:99–118`）；避免与被测板 USB 共口 |
| P08 | 心跳中断释放全部键 | RP2040 内置 1 路 64 位微秒定时器（4 个 alarm）与 24 位硬件看门狗定时器（勘误 `RP2040-E1`：每次 tick 计数双倍递减，写 `LOAD` 须加倍）；心跳超时释放全部键由 `kyto` 自写固件实现（超时向 HID IN 端点发全 `0` 8 字节报告 `[0; 8]`） | `i1-rp2040-ds` §4.6 p.510–520、§4.7 p.520、Appendix B.6.1 `RP2040-E1` p.609；`i1-pico-ds` §1 p.4 | 固件可在硬件定时器中断内独立完成全键释放，不依赖主机侧进程存活；看门狗作二级兜底，软件死锁时复位释放；执行跨心跳周期的 `hold` 长按时须持续发送心跳保活以免触发防卡键误释放（推理） |
| P09 | 供电来源与标称电流 | 供电：`VBUS`（`J1` / Pin 40，`5 V`）或 `VSYS`（Pin 39，`1.8–5.5 V`）经板载 `RT6150` buck-boost SMPS 生成 `3.3 V`（对外 `3V3` 脚建议负载 `< 300 mA`）。**纯 HID 注入工况整板标称电流：未知**（手册未测此场景）。手册公布 `@5 V VBUS, 25 °C` 实测均值：`BOOTSEL` USB 空闲 `8.7 mA`、USB 活动 `9.9 mA`；`DORMANT` `0.8 mA`；`SLEEP` `1.3 mA`；`Popcorn`（VGA+SD+I2S 满载）开省电均值 `86.5 mA`、关省电均值 `88.9 mA`（`-25–85 °C` 均值范围 `88.9–91.0 mA`）。RP2040 `USBCTRL` 基准 DVDD 功耗 `1.3 uA/MHz`、`UART0` `3.5 uA/MHz` | `i1-pico-ds` §2.1 p.7–8、§3.1 表 1–5 p.12–17、§4.4 p.20–21；`i1-rp2040-ds` §5.7.1 表 656–657 p.598–599 | 推荐由 Mac 侧独立给 `VSYS` 供电并切断被测板 VBUS，此时对 Pi 5（`600/1600 mA`）与 CM5IO（`1.2 A`）下游 USB 电源预算消耗接近 `0 mA`，且被测板冷启动不致注入器掉电重枚举（推理）；即便由被测板供电，满载实测参考值 `< 100 mA` 亦远低于 `600 mA` 下限，但会随被测板冷启动重枚举 |
| P10 | 能否隔断 VBUS（含上拉隔离） | **支持（硬件二极管 + 去 VBUS 线缆）**：Pico Rev 3 在 `VBUS` 与 `VSYS` 间串联肖特基二极管 `D1`，阻断由 `VSYS` 向 `VBUS` 的反向供电；`GPIO0–25`（含 `UART0` 引脚）无至 `IOVDD` 的钳位二极管，**Pico 自身断电时**外置 USB-UART 施加在 `GPIO0/1` 的电平不会经钳位二极管反灌 Pico `IOVDD` 轨（`GPIO26–29` 除外）；在被测板侧 micro-USB 线断开 `+5 V` 线（仅通 `D+`、`D-`、`GND`）即可实现双方向 VBUS 隔离。RP2040 USB 控制器提供 `VBUS_DETECT_OVERRIDE` 位，无 VBUS 时仍可工作；固件在被测板断电期间可经 `SIE_CTRL` 关闭 `D+` 1.5 kΩ 上拉以消除信号线残压 | `i1-pico-ds` §4.2 p.19、§4.4 p.20、Appendix B p.25；`i1-rp2040-ds` §4.1.3 p.385、§4.1.4 `SIE_CTRL` p.390、`USB_PWR` p.398 | 参考（源码）：`i1-embassy-rp-usb:136` 默认设 `vbus_detect_override_en(true)`；**关键源码陷阱**：`i1-embassy-rp-usb:345–348`（`Driver::start()`）无条件立即写入 `set_pullup_en(true)`，且 `:501–503` 的 `Bus::enable()`/`Bus::disable()` 均为空实现。**工程约束（推理）**：I1 固件上电默认态、心跳超时态与看门狗复位态均须保持 `D+` 1.5 kΩ 上拉关闭，待 0.2 实物驱动确认被测板上电后再显式使能、断电前显式关闭（具体实现留给 0.2 独立固件 ADR），以彻底满足 CM5 断电零外压约束；无 VBUS 转接线设计文件属 0.2 `bench/` |
| P11 | 是否需要固件 | **需要**。微控制器：`Raspberry Pi Ltd RP2040`；手册：`RP2040 Datasheet` Release 14（`17/12/2026`）；编程与恢复接口：内置 ROM USB 引导程序（按住 `BOOTSEL` 上电经 USB UF2/PICOBOOT 写入外接 Flash）及 3 针 `SWD` 调试口（`SWCLK`、`GND`、`SWDIO`）。按 `ADR-0039` 决策 7 由 `kyto` 自写 Rust/MIT 固件；`RP2040` 虽已由 `ADR-0100` 引入横握键盘，D5 选型 ADR 仍须明示其在注入器侧引入；独立固件 ADR 另立，本提案不含固件代码 | `i1-rp2040-ds` §2.8 `BOOTSEL` p.136、p.145；`i1-pico-ds` §1 p.4、§4.1 p.19、§4.8 p.23；`koine@7a321c88:docs/decisions/0039-kyto-form-families-and-cm5-platform.md:73–76`；`koine@7a321c88:docs/decisions/0100-kyto-landscape-keyboard-decision.md:59–61`；R03 | 推理（crate）：`embassy-usb` `0.7.0`、`embassy-rp` `0.10.0`、`usbd-hid` `0.10.2`、`rp2040-hal` `0.12.0`（均 `MIT OR Apache-2.0`，`i1-embassy-usb`、`i1-embassy-rp`、`i1-usbd-hid`、`i1-rp2040-hal`）；选用 B2 步进可规避勘误 `RP2040-E5`（`i1-rp2040-ds` p.606） |

#### 候选 I2：WCH CH9329（SOP-16 固定功能串口转 HID 芯片）

| 编号 | 参数 | 标称（制造商、官方或标准） | 出处 | 计算、参考（源码）或推理（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | 制造商：南京沁恒微电子股份有限公司（WCH）；型号：`CH9329`（SOP-16 封装，LCSC 料号 `C2838834`）；无原厂公开原理图与授权渠道的成品 USB 模块 | `i2-ch9329-ds` §1–§3 p.1–2；`i2-lcsc-api` | 第三方 `CH9329 + CH340` 模块因无原厂原理图与授权目录不作标称变体，见[未取得访问记录清单](#未取得访问记录清单) |
| P02 | 资料出处与版本 | `CH9329 Datasheet`（Version `V1.1`，无发布日期字段，7 页，经 LCSC 托管原件 PDF 归档）；查询日 `2026-12-21 LA / 2026-12-22 UTC` | `i2-ch9329-ds` p.1；完整 URL 与 SHA-256 见[完整出处索引](#完整出处索引) | 参考（源码）：`i2-kvm-serial-proto`（`sjmf/kvm-serial@ecc1fbee76b3:docs/CH9329_PROTO.md`）；WCH 官网 `CH9329EVT_ZIP` 压缩包内原厂串口协议文档未取得（见[未取得访问记录清单](#未取得访问记录清单)） |
| P03 | 双板通用适用性 | 支持 USB 2.0 兼容全速 12 Mbps 标准 HID 键盘/复合设备，可接 Pi 5 与 CM5IO 的 RP1 USB 3.0 Type-A 主机口；裸片须另行制板引出 USB 与 UART | `i2-ch9329-ds` §1–§2 p.1、§7.1 p.7；`rp1-periph` 第 5 章 p.62 | 物理可用，但裸片形态在 0.2 须额外设计最小承载板并走 `bench/` 制板流程（推理） |
| P04 | USB 设备速度 | USB 2.0 兼容全速传输（**12 Mbps full-speed**），内置晶振、1.5 kΩ `D+` 上拉电阻与串行匹配电阻 | `i2-ch9329-ds` §2 p.1、§5 p.3 | 无 |
| P05 | 所发报告形式 | 支持标准 USB HID 键盘 8 字节报告：芯片模式 `Mode 1` 为单一标准 USB 键盘，`Mode 2` 为键盘+鼠标复合设备，`Mode 0`（默认）为键盘+鼠标+自定义 HID；串口模式 `Mode 0`（协议模式）与 `Mode 2`（透传模式，每 8 字节打包上传，示例按下 `A` 发 `0x00, 0x00, 0x04, 0x00, 0x00, 0x00, 0x00, 0x00`，释放发全 `0`）均支持完整键盘状态上报，控制端可只表达按住时长而不发成串重复 | `i2-ch9329-ds` §5 p.3–6 | 参考（源码）：`i2-kvm-serial-proto:76–95`、`:215` 记载协议模式 `CMD 0x02`（`LEN=0x08`）发送 `[mod, rsvd, k0, k1, k2, k3, k4, k5]` 8 字节报告。芯片启动协议（Boot Subclass）支持细节在 V1.1 数据手册中未明示（标称细节**未知**） |
| P06 | 能否报告主机取走时刻（`polled_at`） | **串口不支持 / 协议应答细节未知**。V1.1 手册仅载明硬件引脚第 9 脚 `UP` 为 `"USB data packet upload success indication pin. A packet of data is successfully uploaded every time, the pin level flips once."`、第 1 脚 `ACT#` 为 USB 配置完成指示脚，未定义经 UART 返回主机轮询完成时刻的报文；WCH 原厂串口协议完整文档未取得 | `i2-ch9329-ds` §4 Pin 1、Pin 9 p.2 | 参考（源码）：`i2-kvm-serial-proto:201` 标题为 `No Handshake Required`，整份开源协议整理仅记录单向发送帧，无任何携带 USB 主机取走时刻的串口回执。若要采集硬件 `UP` 引脚翻转边沿时间戳，须另配带固件的 MCU，违背零自写固件定位（推理）；因此经串口链路 `polled_at` 记为**未知** |
| P07 | Mac 控制链路 | UART（`TXD` Pin 7 / `RXD` Pin 8），经外置 USB-UART 适配器接 Mac；默认波特率 `9600 bps`，可配多种常用波特率（**注意：3.3 V 供电时不支持 `115200 bps`**） | `i2-ch9329-ds` §2 p.1、§4 p.2、§5 p.3 | 参考（源码）：`i2-kvm-serial-proto:28–34` 列支持波特率 `1200–115200 bps`。默认 `9600 bps` 发送 14 字节命令帧约需 `14.6 ms`（计算：`14 × 10 bit / 9600 bps`），高于 `115200 bps` 下的 `1.2 ms` |
| P08 | 心跳中断释放全部键 | **不支持**。V1.1 手册无心跳超时自动释放全部键的看门狗机制；仅提供外部高电平复位脚 `RST`（Pin 6）与释放全 `0` 报文 | `i2-ch9329-ds` §4 Pin 6 p.2、§5 p.5 | Mac 工具崩溃或串口断开时按键将保持按下态，除非外部断电或拉高 `RST`（推理） |
| P09 | 供电来源与标称电流 | 供电：`VCC` 范围 `3.7–5.5 V`（典型 `5 V`，可取自 USB 总线或独立外部电源；亦支持 `3.3 V` 供电，此时 `UP` 脚须加 4.7 kΩ 下拉电阻）。电流：`TA=25 °C, VCC=5 V` 条件下静态电流 `ICC` 最小 `8 mA`、典型 `11 mA`，**最大值未知**（表 6.2 最大值栏为空）；工作峰值与挂起电流**未知** | `i2-ch9329-ds` §4 Pin 9 p.2、§6.2 p.6、§7.1 p.7 | 静态电流极低，远低于 Pi 5（`600/1600 mA`）与 CM5IO（`1.2 A`）下游限流；但若由被测板供电则冷启动会重枚举，且须防串口高电平经 `VIO` 反灌（推理） |
| P10 | 能否隔断 VBUS（含上拉隔离） | **芯片支持独立供电，但存在 I/O 钳位与内置 `D+` 上拉风险**：§7.1 允许使用外部独立稳压电源（不取用 USB VBUS，从而可物理断开被测板侧 `+5 V` 线）；但 §6.1 绝对最大额定值规定非 USB 引脚耐压 `VIO` 上限为 `VCC + 0.4 V`，若由被测板供电而 Mac 侧串口保持高电平将经 I/O 反灌电源轨；且芯片**内置 `UD+` 1.5 kΩ 上拉电阻**，只要芯片上电即向 `D+` 施加 3.3 V 上拉，无法像 MCU 固件那样按需软断开上拉（须额外外加 USB 总线开关或对芯片整体下电） | `i2-ch9329-ds` §5 p.3、§6.1 p.6、§7.1 p.7 | 须由 Mac/实验台侧独立 5 V 供电、物理切断被测板 VBUS，并在 0.2 `bench/` 承载板上加模拟总线开关或电源门控以满足 CM5 断电零外压约束（推理） |
| P11 | 是否需要固件 | **不需要自写固件**（芯片出厂固化闭源固件，不触发 `ADR-0039` 决策 7，不引入新微控制器）。若需改配工作模式或波特率（如改为 `115200 bps`），须使用 WCH 闭源 PC 配置工具或拉低 `SET` 脚（Pin 11）写入片内非易失配置区（断电永久保存，拉低恢复脚 Pin 10 超过 3 s 恢复出厂） | `i2-ch9329-ds` §1 p.1、§4 Pin 10–11 p.2、§5 p.6 | 片内配置不可开源审计，且闭源配置工具仅在 Windows/官方包提供（未归档）；若需改配，配置参数须按 `DB37` 精神一次性固化并记入实验台清单（推理） |

#### 候选 I3：Raspberry Pi Zero 2 W（Linux configfs `f_hid`）

| 编号 | 参数 | 标称（制造商、官方或标准） | 出处 | 计算、参考（源码）或推理（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | 制造商：Raspberry Pi Ltd；型号：`Raspberry Pi Zero 2 W`（无排针渠道料号 `SC1176`，注：PiShop 页面标题印 `SC1146`、JSON-LD MPN 为 `SC1176`；带预焊排针渠道料号 `SC0721`；核心 `RP3A0` SiP，集成 BCM2710A1 + 512 MB LPDDR2） | `i3-zero2w-brief` p.1–3；`i3-zero-models:7–9`；`ch-pishop-zero2w`；`ch-pihut-zero2w` | 注：`i3-zero2w-brief` 未印订货号 `SCxxxx`，料号取自授权渠道归档页 |
| P02 | 资料出处与版本 | `Raspberry Pi Zero 2 W Product Brief`（Published `April 2024`，6 页）；`Raspberry Pi Zero 2 W Reduced Schematics`（`RPI-ZERO2W_R1`，`2021-10-15`，1 页）；官方文档 `power-supplies.adoc`、`usb-bus-on-raspberry-pi.adoc`、`zero-models.adoc`（`raspberrypi/documentation@691dd27285`）；查询日 `2026-12-21 LA / 2026-12-22 UTC` | `i3-zero2w-brief`；`i3-zero2w-sch`；`i3-power-adoc`；`i3-usb-adoc`；`i3-zero-models`；完整 URL 与 SHA-256 见[完整出处索引](#完整出处索引) | 参考（源码）：`i3-f-hid-c`（`raspberrypi/linux@ca2c39bc467c:drivers/usb/gadget/function/f_hid.c`）、`i3-gadget-hid-rst`（`raspberrypi/linux@ca2c39bc467c:Documentation/usb/gadget_hid.rst`） |
| P03 | 双板通用适用性 | 具备 1 个支持 OTG 的 micro-USB 2.0 接口，可配置为 USB 2.0 外设接入 Pi 5 与 CM5IO 的 RP1 USB 3.0 Type-A 主机口，双板通用 | `i3-zero2w-brief` p.3；`i3-zero-models:53`；`i3-usb-adoc:41–43`；`rp1-periph` 第 5 章 p.62 | 需自配独立电源、microSD 卡、外部 Linux 镜像及去 VBUS 数据线（推理） |
| P04 | USB 设备速度 | **USB 2.0 OTG**（总线最高 **480 Mbps High Speed**，兼容 12 Mbps Full Speed） | `i3-zero2w-brief` p.3；`i3-usb-adoc:41–43` | 参考（源码）：`i3-f-hid-c:223`、`258`、`1235–1240` 同时提供高速（默认 `bInterval = 4`，即 `1 ms`）与全速（默认 `bInterval = 10 ms`）中断 IN 描述符，并支持 configfs `interval` 覆写 |
| P05 | 所发报告形式 | 硬件为标准 USB 2.0 OTG 设备控制器；启动协议 8 字节键盘报告及按住时长语义（不发成串重复）由外部 Linux `configfs` `f_hid` 与用户态代理实现 | `usb-hid-1.11` 附录 B.1；`usb-hut` §10；`i3-zero2w-brief` p.3 | 参考（源码）：`i3-gadget-hid-rst:29–33` 给出 `protocol = 1`、`report_length = 8` 与 63 字节键盘报告描述符示例；`i3-f-hid-c:891–897` 响应 `GET_PROTOCOL`，`:917–932` 在 `bInterfaceSubClass == USB_INTERFACE_SUBCLASS_BOOT`（`subclass = 1`，`:927`）时响应 `SET_PROTOCOL` |
| P06 | 能否报告主机取走时刻（`polled_at`） | **未知**（无单独芯片/硬件标称寄存器手册归档） | 无单独芯片寄存器手册归档 | 参考（源码）：`i3-f-hid-c:461–545` 中 `f_hidg_write()` 仅在前一次请求仍挂起（`write_pending == 1`）时等待；提交本次 `usb_ep_queue()` 后即返回写入字节数，不等待本次主机取走。仅当 UDC 完成传输回调 `f_hidg_req_complete()`（`:445–458`）清零 `write_pending` 后，`f_hidg_poll()`（`:726–751`）才返回可写（`EPOLLOUT`）。因此守护进程须每次 `write()` 后紧跟 `poll(POLLOUT)` 方可有限获知取走完成；且从 UDC 中断经 Linux 调度到网络/串口回传 Mac 存在抖动，须额外标定双机时钟偏移（推理） |
| P07 | Mac 控制链路 | 板载 **2.4 GHz 802.11 b/g/n Wi-Fi**（SSH / TCP），或经 40 针 GPIO 排针（无排针版须自焊）接外置 USB-UART 适配器；无板载有线以太网口，且唯一 USB 数据口固定接被测板 | `i3-zero2w-brief` p.1–3；`i3-zero-models:7`、`:53`、`:61–63` | 无线控制链路受 2.4 GHz 干扰引入不可预测抖动；用串口控制则须选购带排针版（`SC0721`）或手焊排针（推理） |
| P08 | 心跳中断释放全部键 | **未知**（无独立硬件按键释放或看门狗释放标称） | 无独立硬件看门狗释放标称 | 参考（源码）与推理：心跳超时释放全部键须由运行在 Zero 2 W 上的用户态守护进程经 `i3-f-hid-c` 字符设备向 `/dev/hidg0` 写 `[0; 8]`（可辅以 Linux 看门狗复位）；依赖 Linux 用户态进程与内核调度稳定性，内核挂死时无法及时释放，不如裸机硬件定时器确定 |
| P09 | 供电来源与标称电流 | 供电：经专用 `PWR IN` micro-USB 口（`J1`）或 GPIO `5V` 输入 `5 V DC`。推荐电源存在两值并存：`i3-zero2w-brief` p.3 标 `Input power: 5V DC 2.5A`；`i3-power-adoc:110` 标 `Recommended PSU: 2A`。典型裸板活动电流（Typical bare-board active current consumption）：**`350 mA`**（@5 V，`i3-power-adoc:112`）；USB 挂起/纯 HID 细分电流**未知** | `i3-zero2w-brief` p.3；`i3-power-adoc:109–112`；`i3-zero2w-sch` | 仅裸板活动均值 `350 mA` 已占 Pi 5 3 A 电源 `600 mA` 限流的一半以上，必须外接独立 5 V 电源而非由被测板 USB 供电（推理） |
| P10 | 能否隔断 VBUS（含上拉隔离） | **板载隔离能力未知（高风险），强制外加去 VBUS 数据线/隔离器**：简化原理图 `i3-zero2w-sch` 仅绘出 `J1`（PWR IN）Pin 1 直连 `5V` 网络（无保护二极管、保险丝或负载开关）并连至 `C1`、`U3` 与 GPIO `5V`，未绘出 OTG 数据座 `J2` 的 VBUS 接线；`i3-power-adoc:202` 说明 Zero 系列无欠压检测电路，`:234–236` 警示 USB 反向供电风险 | `i3-zero2w-sch` Sheet 1；`i3-power-adoc:202`、`:234–236` | 采用 I3 时必须使用物理切断 `+5 V` 导线的专用 micro-USB OTG 数据线或硬件 VBUS 隔离器（设计文件属 0.2 `bench/`），并经 `bench/` 断电态残压自检验证，否则存在向断电态被测板反灌 5 V 的高风险（推理） |
| P11 | 是否需要固件 | **不需要 `kyto` 嵌入式微控制器固件**（不触发 `ADR-0039` 决策 7，不引入微控制器）；但须部署并长期维护一套独立 Linux OS 镜像、microSD 卡、configfs 启动脚本与用户态控制代理 | `i3-zero2w-brief` p.3；R03、R10 | 参考（源码）：Linux `f_hid` 驱动（`i3-f-hid-c:1`、`:1708`）为 `GPL-2.0+`；虽免自写裸机固件，但引入独立 Linux 单板的镜像版本管理、SD 卡可靠性与 GPL 边界隔离负担（推理） |

---

### 显示采集设备详表（P01–P03、P12–P18）

#### 候选 C1：Magewell USB Capture HDMI Gen 2（P/N `32060`）

| 编号 | 参数 | 标称（制造商、官方或标准） | 出处 | 计算、参考（源码）或推理（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | 制造商：Nanjing Magewell Electronics Co., Ltd.（美乐威）；型号：`USB Capture HDMI Gen 2`（P/N `32060` / SKU `320600000`） | `c1-mw-prod`；`c1-mw-specs` | 无 |
| P02 | 资料出处与版本 | 产品页 `c1-mw-prod`、规格页 `c1-mw-specs`（均无版本字段，页脚 © 2026）；`Short FAQs about USB Capture Family`（`Update Date: July 29, 2026`，1 页）；`USB Capture Utility V3 User Manual`（无发布日期字段，41 PDF 页，印页至 p.44［PDF p.31→p.32 间印页跳号 31→35］）；知识库 7 篇（`0000020004`、`002030016`、`000020025`、`002020040`、`002020012`、`000050055`、`000030049`，均无版本字段）；查询日 `2026-12-21 LA / 2026-12-22 UTC` | `c1-mw-prod`、`c1-mw-specs`、`c1-mw-faqs`、`c1-mw-manual`、`c1-mw-kb-*`；完整 URL 与 SHA-256 见[完整出处索引](#完整出处索引) | 推理（crate）：`c3-objc2-avf`（`objc2-av-foundation` `0.3.2`）、`c3-nokhwa`（`nokhwa` `0.10.11`） |
| P03 | 双板通用适用性 | 1 路全尺寸 HDMI 1.4a Type-A 输入，配不同线缆即可同时接入 Pi 5（micro HDMI）与 CM5IO（全尺寸 HDMI 2.0），双板通用 | `c1-mw-specs`；`pi5-brief`；`cm5io-ds` §2–§3 | 同一设备覆盖两块开发板，仅实例配置中的线缆记录不同（推理） |
| P12 | 输入接口与两板线缆/转接 | 输入：`1 × 全尺寸 HDMI Type-A`（HDMI 1.4a，165 MHz HDMI 接收器）；主机输出：`USB 3.0 Type-A`（兼容 USB 2.0 / USB 3.1 Gen 1），随附 63 cm 定制 USB 3.0 线。<br>- **接 Pi 5**：须配 **micro-HDMI（Type-D）公头转标准 HDMI（Type-A）公头** 线缆。<br>- **接 CM5IO**：用标准 **HDMI（Type-A）公对公** 线缆。<br>- **接 Mac USB-C 口**：官方 KB `002020040` 明确要求保留随附原装 USB 3.0 Type-A 线，经优质 USB 3.0 Type-A 转 USB-C 转接头接入 | `c1-mw-specs`；`c1-mw-kb-usbc`（KB `002020040`）；`pi5-brief`；`cm5io-ds` §2–§3 | 尺寸 `92.2 × 40.2 × 12.3 mm`，5 V 最大电流约 `0.5 A`（最大功耗约 `2.5 W`，USB 总线供电，`c1-mw-specs`）；由 Mac USB 持续供电，不从被测板取电；其 HDMI Pin 18（`+5 V`）/ DDC / HPD 反向隔离特性在归档资料中未载明（**未知**），须在 0.2 `bench/` 自检实测被测板断电态残压（推理） |
| P13 | 是否无损（缩放、像素格式、色度子采样、量化范围） | **支持 1:1 无损采集（须经显式配置）**：<br>1. **输入与输出像素格式**：输入支持 `RGB/YUV 4:4:4 8/10/12-bit`、`YUY 4:2:2 12-bit`；采集输出支持 `YUY2`（4:2:2，有损）、`UYVY`（4:2:2，有损）、**`RGB24`（8-bit 4:4:4 未压缩）**、**`RGB32`（8-bit 4:4:4:4 未压缩）**。<br>2. **出厂默认陷阱**：Gen 2 出厂默认仅启用 `YUY2`（属 4:2:2 有损）；须在 `USB Capture Utility V3` 的 `Advanced > Color Format` 将 `RGB24` 加入激活列表（左栏最多 3 项）点击 `Save to Device` 并重插拔生效。<br>3. **关闭缩放与量化范围对齐**：官方 KB `000050055` 指导将 `CAPTURE` 分辨率、颜色格式与量化范围（`Quantization`）设与 `INPUT` 一致，软件缩放设为 `100%`，隔行设 `Weave`（逐行输入不混合）。<br>4. **USB 3.0 带宽上限**：视频处理管线 `160M pixels/s`；KB `000020025` 标 USB 3.0 总线实际最大传输带宽 `~400 MB/s`，参考表列 `1920×1080` 在 `30 fps` `RGB24` 约 `~187 MB/s`、在 `60 fps` `RGB24` 约 `~374 MB/s`（贴近 `~400 MB/s` 总线极限，规格页注明实际帧率受 USB 带宽与内部频率限制；KB `002020012` 要求多设备各自独占独立 USB 3.0 主控） | `c1-mw-specs`；`c1-mw-manual` 印页 p.36、p.38；`c1-mw-kb-rgb`（KB `0000020004`）；`c1-mw-kb-blur`（KB `000050055`）；`c1-mw-kb-bw`（KB `000020025`）；`c1-mw-kb-multi`（KB `002020012`） | 按 R06：只有当 `RGB24`/`RGB32` 激活、输出=输入分辨率且量化范围一致时才可标无损（且须在 0.2 实机以已知图案回环验明逐位一致）；使用默认 `YUY2` 或触发缩放时一律标有损（推理）。计算：`1920 × 1080 × 3 B × 60 fps = 373,248,000 B/s`（约 `355.96 MiB/s` / `373.25 MB/s`），与厂商表列 `~374 MB/s` 吻合 |
| P14 | 分辨率与帧率 | **最大输入两值并存**：`c1-mw-specs` 写最大输入 `2048×1080 60fps 4:4:4`、最大采集 `2048×2160` 最高 `120 fps`；`c1-mw-prod` 写最大输入 `2048×2160`。规格页列常见输出：`1920×1080p`（`23.98/24/25/29.97/30/50/59.94/60/75 fps`）、`1280×720p`（`23.98–120 fps`）、`720×576p25`、`720×480p30`。Utility V3 手册另列 21 项可选预设分辨率（`640×360` 至 `2048×1080`，含 `1920×1200`）与 `5–120 fps` 自定义帧率 | `c1-mw-specs`；`c1-mw-prod`；`c1-mw-manual` 印页 p.26–27 | 在 `RGB24` 4:4:4 无损模式下，若 `1080p60`（`~374 MB/s`）受主机 USB 3.0 控制器带宽波动掉帧，可切至 `1080p30`（`~187 MB/s`）稳态无损运行（推理，依据 `c1-mw-kb-bw`） |
| P15 | 帧的时间戳 | **设备侧 UVC 硬件时间戳精度/透传行为：未知**（已归档规格页与手册未说明）。主机侧在 macOS 上通过 `AVCaptureSession` 接收帧，由 Mac 侧单调时钟（`kyto-bench` `Clock::now()`）与系统采集时间戳定标 | `c1-mw-specs`（`AVCaptureSession`） | 设备直接挂于运行 `kyto-bench` 的同一台 Mac，无需像独立单板那样做跨主机时钟偏移校准（推理） |
| P16 | macOS 取帧途径与所需驱动 | **标准 UVC 免驱（即插即用）**，不需安装第三方内核扩展或系统扩展；推荐系统 `Mac OS X 10.9 and above` / `macOS 10.12 and above`；原生取帧 API 为 `AVCaptureSession`（另提供可选专有 `MWCapture SDK`，但 UVC 取帧不依赖该 SDK）；未见 Apple Silicon 不兼容限制，具体在 Apple Silicon 上的底层驱动细节由 macOS 系统 UVC 栈提供 | `c1-mw-specs`；`c1-mw-faqs` Q1 p.1 | 推理（crate）：Rust 侧可经 `objc2-av-foundation` `0.3.2`（`Zlib OR Apache-2.0 OR MIT`，`c3-objc2-avf`）或 `nokhwa` `0.10.11`（`Apache-2.0`，`c3-nokhwa`）调用 macOS `AVFoundation` / `AVCaptureSession` |
| P17 | EDID 能否设定 | **可以**。在 macOS 版 `USB Capture Utility V3` 的 `HDMI` 页：（1）点 `Timing` 修改水平/垂直有效像素与刷新率；（2）点 `Export` 导出原 EDID、经外部工具修改后点 `Import` 导入并保存至设备（`Save to Device`）；点 `Default` 可恢复出厂默认 EDID | `c1-mw-specs`（`Custom EDID`）；`c1-mw-kb-edid`（KB `002030016`）；`c1-mw-kb-edidrst`（KB `000030049`）；`c1-mw-manual` 印页 p.21 | Gen 2 无环出接口，固定注入目标 EDID 可锁定被测 Pi 5 / CM5IO 输出分辨率与刷新率，防止模式漂移（推理） |
| P18 | 采集延迟能否标定 | **官方标称采集延迟：未知**（规格页、FAQ 与 Utility 手册均未给出硬件固定延迟毫秒数）。可按 B01 方法在 0.2 实机以已知图案变化 + 光电管/LED 与 Mac 单调时钟做 A/A 重复（≥3 次）标定固定延迟 `d_c` | `c1-mw-specs`；`c1-mw-faqs`；`c1-mw-manual`；`koine@7a321c88:docs/research/kyto-target/b-bench-test.md:132`、`:190` | 无压缩 RGB24 管线较压缩编码链路更易于保持恒定帧延迟，但实际 `d_c` 与抖动仍须 0.2 实机实测（推理） |

#### 候选 C2：Toshiba `TC358743XBG` HDMI-to-CSI-2 桥接板（Geekworm `C790` / Waveshare `19137`）+ Raspberry Pi 4B / Pi 5

| 编号 | 参数 | 标称（制造商、官方或标准） | 出处 | 计算、参考（源码）或推理（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | 组合方案：（1）桥接芯片：Toshiba `TC358743XBG`（官网门户 HTTP 403 未取得）；桥接板代表变体甲：**Geekworm `C790`**（SKU `100337`，15-pin 2-lane + 22-pin 4-lane 双座，`30 × 45 mm`）、变体乙：**Waveshare `HDMI to CSI Adapter`**（SKU `19137`，15-pin 2-lane）；（2）采集单板：Raspberry Pi Ltd `Raspberry Pi 4 Model B 2GB`（`SC0193`）或 `Raspberry Pi 5 4GB`（`82AK0510 / SC1111 / SC1431`） | `c2-gw-wiki`；`c2-ws-wiki`；`ch-gw-store`；`ch-ws-store`；`ch-pishop-pi4b`；`ch-pishop-pi5` | 芯片原厂数据手册未取得（`c2-toshiba-tc` HTTP 403），本表严格仅记板卡官方 Wiki 与已归档参考源码载明内容，仅见于芯片原厂门户的参数一律标“未知”（R02、R06） |
| P02 | 资料出处与版本 | `Waveshare HDMI to CSI Adapter Wiki`（无版本字段）；`Geekworm C790 Wiki`（无版本字段）；`Raspberry Pi 5 Product Brief`（`November 2026`）；查询日 `2026-12-21 LA / 2026-12-22 UTC` | `c2-ws-wiki`、`c2-gw-wiki`、`i1-rpi5-brief`；完整 URL 与 SHA-256 见[完整出处索引](#完整出处索引) | 参考（源码/文档）：`c2-tc-driver`（`raspberrypi/linux@ca2c39bc467c:drivers/media/i2c/tc358743.c`）、`c2-cfe-driver`（`raspberrypi/linux@ca2c39bc467c:drivers/media/platform/raspberrypi/rp1_cfe/cfe.c`）、`c2-overlays-readme`（`raspberrypi/linux@ca2c39bc467c:arch/arm/boot/dts/overlays/README`）、`c2-kernel-v4l2-buf`、`c2-pikvm-v2`、`c2-pikvm-edid`、`c2-ustreamer-lic`；推理（crate）：`c2-v4l-crate`（`v4l` `0.14.0`） |
| P03 | 双板通用适用性 | 两款桥接板输入均为全尺寸 HDMI Type-A，配不同线缆可同时接 Pi 5 与 CM5IO 两块被测板，双板通用 | `c2-ws-wiki`；`c2-gw-wiki`；`pi5-brief`；`cm5io-ds` §2–§3 | 注意区分“被测板（DUT：Pi 5 / CM5IO）”与“采集单板（Pi 4B 或 Pi 5）”；采集端另需独立 5 V 电源、microSD 卡与以太网线 |
| P12 | 输入接口与两板线缆/转接 | 桥接板输入：`1 × 全尺寸 HDMI Type-A`（Waveshare 标 HDMI 1.4；不支持 HDCP；工作电压 `3.3 V`，功耗约 `260 mA`；Geekworm `C790` 注明已解决 HDMI IN 反向供电问题）。<br>- **被测 Pi 5 → 桥接板**：micro-HDMI（Type-D）转标准 HDMI（Type-A）线缆。<br>- **被测 CM5IO → 桥接板**：标准 HDMI（Type-A）公对公线缆。<br>- **桥接板 → 采集单板 CSI-2**：接 Pi 4B 用 15-pin 1.0 mm FPC 排线；接 Pi 5 用 22-pin 0.5 mm FPC 排线（Geekworm `C790` 具备正反 15-pin / 22-pin 双座；Waveshare `19137` 仅 15-pin 座，接 Pi 5 须另配 22-pin 转 15-pin 排线） | `c2-ws-wiki`；`c2-gw-wiki`；`ch-gw-store`；`i1-rpi5-brief` | 桥接板由采集单板 3.3 V CSI 排线供电；仍须在 0.2 `bench/` 自检核对 HDMI Pin 18（5 V）不向断电态被测板反灌（推理） |
| P13 | 是否无损（缩放、像素格式、色度子采样、量化范围） | **板卡标称支持未压缩 `RGB888`（24-bit 4:4:4），但受 CSI-2 通道数与采集单板限制；芯片级完整颜色与量化范围规格未知（Toshiba 门户 403 未取得）**：<br>1. Waveshare `19137` 标称输入 `HDMI 1.4, RGB888`，经 2-lane MIPI CSI-2 最高 **`1080p@30fps`**。<br>2. Geekworm `C790` 标称 2-lane 在 Pi 4B/Zero 上可达 `1080p50`（未标明该 50 fps 为 `RGB888` 或 `UYVY`），4-lane 在 Pi 5B/CM4 上可达 `1080p60`；同时注明 Pi 5B 缺少硬件视频编码器。<br>3. **Pi 5 丢帧警示**：Waveshare Wiki 第 8 节明确警示 Pi 5 采集存在丢帧问题（`frame drop problem`）且 FAQ 称暂不支持 Pi 5 | `c2-ws-wiki`；`c2-gw-wiki` | 参考（源码）：`c2-tc-driver:761`、`:773`、`:1777`、`:1780` 支持 `MEDIA_BUS_FMT_UYVY8_1X16`（4:2:2 有损）与 `MEDIA_BUS_FMT_RGB888_1X24`（24-bit 无压缩）；`c2-cfe-driver:1702–1712` 位于 `cfe_video_link_validate()` 格式不匹配判断分支，对 `(V4L2_PIX_FMT_RGB24, MEDIA_BUS_FMT_RGB888_1X24)` 仅作兼容放行并打印告警 `dev_warn_once`（提示改用驱动默认 `fmt->fourcc`，完整格式表在未归档的 `cfe_fmts.h`，`:44`）；`c2-overlays-readme:5698–5699`、`:5724–5725` 对 `tc358743` 与 `tc358743-pi5` 的 `4lane` 参数均注明 `"only applicable to Compute Modules CAM1 connector"`。参考（文档）与推理：`c2-pikvm-v2` 注明 Pi 5 无硬件视频编码器故不支持 PiKVM V2（若仅直采 V4L2 原始帧可绕开硬件编码，但不可使用 `uStreamer` 默认有损 MJPEG 输出）；若用 `UYVY` 或 MJPEG 均属有损（R06） |
| P14 | 分辨率与帧率 | **芯片最大像素时钟与分辨率上限：未知**（`c2-toshiba-tc` 403 未取得）。<br>- Waveshare `19137`（2-lane）：`RGB888` 最高 `1080p@30fps` 并向下兼容。<br>- Geekworm `C790`：Pi 4B/Zero（2-lane）最高 `1080p@50fps`；Pi 5B/CM4（4-lane）标称最高 `1080p@60fps` | `c2-ws-wiki`；`c2-gw-wiki` | 未压缩 `1920×1080×3 B` 原始帧单帧约 `6.22 MB`（计算：`6,220,800 B`），30 fps 约 `186.6 MB/s`、60 fps 约 `373.2 MB/s`，已超过千兆以太网理论上限 `125 MB/s`（计算），故须在采集单板上完成区域裁切或摘要计算，或按低帧率/按需传帧（推理） |
| P15 | 帧的时间戳 | **芯片侧硬件时间戳：未知**。采集单板 Linux V4L2 驱动按单板内核 `CLOCK_MONOTONIC` 为每帧打 `v4l2_buffer.timestamp`（标 `V4L2_BUF_FLAG_TIMESTAMP_MONOTONIC`）；该时钟与 Mac 单调时钟存在偏移与漂移，须额外标定同步 | `c2-kernel-v4l2-buf`（`V4L2_BUF_FLAG_TIMESTAMP_MONOTONIC`） | 参考（源码）：`c2-cfe-driver:719`、`:1975` 设置 `q->timestamp_flags = V4L2_BUF_FLAG_TIMESTAMP_MONOTONIC` 并写入帧时间戳。跨机时钟偏差会直接叠加进 `IF-20` 时延误差区间（推理，对照 B01） |
| P16 | macOS 取帧途径与所需驱动 | **Mac 端零驱动**（无需任何 macOS UVC、kext 或专有 SDK）。采集单板运行 Raspberry Pi OS（Linux V4L2）读取 `/dev/video*`，经独立以太网（TCP / HTTP / SSH）向 Mac 上 `kyto-bench` 发送原始帧或裁片 | `c2-ws-wiki`；`c2-gw-wiki`；`c2-kernel-v4l2-buf` | 推理（crate）：单板侧可自写轻量 Rust V4L2 采集服务（`c2-v4l-crate`：`v4l` `0.14.0`，`MIT`），Mac 侧只需纯 MIT TCP/HTTP 客户端，不依赖 `uStreamer`（`GPL-3.0`，`c2-ustreamer-lic`） |
| P17 | EDID 能否设定 | **可以**。板卡官方 Wiki 与内核驱动支持写入自定义 EDID 文件至桥接芯片内置 EDID RAM | `c2-ws-wiki`（`set_edid.sh`） | 参考（源码/文档）：`c2-tc-driver:1880`、`:1957` 实现 `tc358743_s_edid`（可通过 `v4l2-ctl --set-edid` 写入）；`c2-pikvm-edid` 说明经 `/etc/kvmd/tc358743-edid.hex` 与 `kvmd-edidconf` 动态加载 |
| P18 | 采集延迟能否标定 | **官方标称采集延迟：未知**（板卡 Wiki 未公布毫秒数，芯片门户未取得）。可在 0.2 实机把“CSI-2 采集 + 单板拷贝 + 以太网传输至 Mac”整体以光电管/LED 标定 `d_c`，并叠加单板与 Mac 的时钟偏差标定 | `c2-ws-wiki`；`c2-gw-wiki`；`koine@7a321c88:docs/research/kyto-target/b-bench-test.md:132`、`:135` | 相比直连 Mac 的 USB 设备，多出单板 OS 调度与网络传输抖动，标定误差区间更大（推理） |

#### 候选 C3：Elgato Cam Link 4K（SKU `10GAM9901`）

| 编号 | 参数 | 标称（制造商、官方或标准） | 出处 | 计算、参考（源码）或推理（不进标称列） |
| --- | --- | --- | --- | --- |
| P01 | 制造商与型号 | 制造商：Elgato（Corsair 旗下）；型号：`Cam Link 4K`（SKU `10GAM9901`） | `ch-elgato-cl4k` | 无 |
| P02 | 资料出处与版本 | Elgato 美国官网产品与规格页（无版本字段）；查询日 `2026-12-21 LA / 2026-12-22 UTC` | `ch-elgato-cl4k`；完整 URL 与 SHA-256 见[完整出处索引](#完整出处索引) | Elgato Help Center 独立支持页未归档，不作标称出处（见[未取得访问记录清单](#未取得访问记录清单)）；推理（crate）：`c3-objc2-avf`、`c3-nokhwa` |
| P03 | 双板通用适用性 | 1 路全尺寸 `HDMI (unencrypted)` 输入，配不同线缆可同时接 Pi 5 与 CM5IO，双板通用 | `ch-elgato-cl4k`；`pi5-brief`；`cm5io-ds` §2–§3 | 无 |
| P12 | 输入接口与两板线缆/转接 | 输入：`1 × 全尺寸 HDMI Type-A`（`HDMI (unencrypted)`，不支持加密输入）；主机端：`USB 3.0 port, Type A or Type C`，随附 `30 cm`（`11.8 in`）延长线。尺寸 `8.1 × 1.2 × 3.1 cm`，重 `20 g`。<br>- **接 Pi 5**：须配 micro-HDMI（Type-D）转标准 HDMI（Type-A）线缆。<br>- **接 CM5IO**：用标准 HDMI（Type-A）公对公线缆 | `ch-elgato-cl4k`；`pi5-brief`；`cm5io-ds` §2–§3 | 功耗/最大电流在 `ch-elgato-cl4k` 中未载明（**未知**）；由 Mac USB 持续供电，HDMI Pin 18（`+5 V`）/ DDC / HPD 反向隔离特性在归档资料中未载明（**未知**），须在 0.2 `bench/` 自检实测被测板断电态残压（推理） |
| P13 | 是否无损（缩放、像素格式、色度子采样、量化范围） | **否 / 未知（不推断无损）**：`ch-elgato-cl4k` 明确标注 `4K60 (MJPG only)`（有损 MJPEG 压缩）；对于 `4K30`、`1080p60/30` 等其余分辨率的输出像素格式、色度子采样、量化范围与是否缩放，`ch-elgato-cl4k` 均未载明，严格按 R06 记为**未知**（不推断无损） | `ch-elgato-cl4k`；R06 | 按 R06 与 `DB21`（R08）：未证实无损且明确含压缩模式者不得视为无损链路，工具能力须报 `lossless = false`，严禁配置逐位摘要（推理） |
| P14 | 分辨率与帧率 | 支持列表：`4K60 (MJPG only)`、`4K30`、`1080p60`、`1080p30`、`720p60`、`720p30`、`576p50`、`480p60` | `ch-elgato-cl4k` | 各非 4K60 分辨率对应的具体像素格式上限在 `ch-elgato-cl4k` 中未载明（未知） |
| P15 | 帧的时间戳 | **设备侧硬件时间戳：未知**（`ch-elgato-cl4k` 未载明）。主机侧经 macOS UVC 取帧并以 Mac 单调时钟（`kyto-bench` `Clock::now()`）记录 | `ch-elgato-cl4k` | 同 C1，直接挂于 Mac 主机时钟域（推理） |
| P16 | macOS 取帧途径与所需驱动 | **标准 UVC 免驱**：官网视频说明 `"plug and play setup in seconds, no drivers or software required"`；系统要求 `macOS 13 or later`、`Apple or Intel CPU`、`USB 3.0 port, Type A or Type C`（可选免费软件 `Camera Hub`） | `ch-elgato-cl4k` | 推理（crate）：与 C1 共用 macOS `AVFoundation` 路径（`c3-objc2-avf` `0.3.2` / `c3-nokhwa` `0.10.11`） |
| P17 | EDID 能否设定 | **未知**（`ch-elgato-cl4k` 未提及任何用户自定义或刷写 EDID 能力） | `ch-elgato-cl4k` | 若无自定义 EDID 能力，被测板显示模式由出厂内置 EDID 决定，必要时须外接硬件 EDID 仿真器（推理） |
| P18 | 采集延迟能否标定 | **官方标称采集延迟：未知**（`ch-elgato-cl4k` 未公布毫秒数）。可按 B01 在 0.2 实机以光电管/LED 标定 | `ch-elgato-cl4k`；`koine@7a321c88:docs/research/kyto-target/b-bench-test.md:132` | 若运行于 MJPEG 压缩或存在帧缓冲时，延迟抖动可能高于无损直通链路（推理） |

---

## D2：工具抽象与工程边界（P19–P24）

### 对齐 `kyto-bench` 既有抽象基线（`kyto@fe075ccc`）

`kyto-bench` 现有抽象（`kyto@fe075ccc:tools/kyto-bench/src/device.rs` 与 `kyto@fe075ccc:tools/kyto-bench-core/src/roles.rs`）已确立四项共同约束（R07）：

1. **单一注入时间源**：`Nanos(pub u64)` 与 `Clock` trait（`now(&self) -> Nanos`、`wait_until(&self, deadline: Nanos) -> Nanos`，`kyto@fe075ccc:tools/kyto-bench/src/device.rs:19–42`）。所有超时、按住时长、截止时间与收据时间戳均由注入 `Clock` 推进，测试与核心逻辑不使用睡眠或墙钟（护栏 8）。
2. **错误与实例值隔离**：`DeviceError { role: Role, detail: String }`（`kyto@fe075ccc:tools/kyto-bench/src/device.rs:169–175`）按 `Role` 归类，方法签名与错误细节均不含端口路径、地址、通道号等实例配置值（`:6–9`）。
3. **角色扩展点**：既有 `Role` 枚举含 `Power`、`PowerConfirmation`、`Console`、`Delivery` 四项（`kyto@fe075ccc:tools/kyto-bench-core/src/roles.rs:7–21`）。`kyto/0.1/H01/T01` 将在不修改本任务代码的前提下新增输入注入与显示采集角色及对应 trait 与模拟设备。
4. **语义边界**：`H01/T01` D1（`koine@7a321c88:plans/kyto-0.1.md:96`）只交付设备层抽象与模拟设备，不实现区域比较判定与运行计划执行（归 0.2 H01 第二段）。

### 注入器与工具抽象对应（P19）

按 `H01/T01` D1 与 R04、R07，注入器抽象覆盖 `press`（按下）、`release`（释放）、`hold`（按住某键若干时长，不发重复报告）、`release_all`（全部释放），应答携带 `sent_at: Nanos` 与 `polled_at: Option<Nanos>`（不能报取走时刻时为 `None` / 未知）；`H01/T01` D1 保持上述四项输入操作不变，I1 的 `D+` 1.5 kΩ 上拉启停控制属于 0.2 实物驱动配合被测板上下电编排的生命周期控制，不扩写 `H01/T01` 设备抽象：

| 抽象操作 / 应答 | I1（Pico / RP2040） | I2（WCH CH9329） | I3（Pi Zero 2 W / `f_hid`） |
| --- | --- | --- | --- |
| `press(usage)` | Mac 经 UART0 发命令；固件更新最多 6 键状态表，向 HID 中断 IN 端点提交 8 字节启动键盘报告 | Mac 侧维护当前按下键表，经 UART 发 8 字节键盘报告（串口 Mode 0 `CMD 0x02` 或 Mode 2 透传） | Mac 经 Wi-Fi/UART 发命令；Zero 2 W 守护进程更新状态表并向 `/dev/hidg0` 写 8 字节报告 |
| `release(usage)` | Mac 发释放命令；固件从状态表移除键码并提交更新后的 8 字节报告 | Mac 侧键表移除该键码后重发更新后的 8 字节报告 | 守护进程从键表移除键码并向 `/dev/hidg0` 写更新后的 8 字节报告 |
| `hold(usage, duration)` | 遵守 R04 不发重复报告：调用 `press` 并在注入 `Clock` 上通过 `wait_until(t0 + duration)` 推进时长（保持按下态，由被测板 `kosmo` 服务器产生重复；跨心跳周期等待期间须维持心跳保活以免触发防卡键误释放），期满后调用 `release` | 同 I1（由 Mac `Clock` 推进 `duration` 后发释放报告；芯片本身不产生重复） | 同 I1（由 Mac `Clock` 推进 `duration` 后指令守护进程发释放报告；跨心跳周期须维持保活） |
| `release_all()` | 固件清空修饰键与 6 键码，发 `[0; 8]`；UART 心跳超时时由固件硬件定时器自动执行 | Mac 发 `[0; 8]` 报告；心跳中断时芯片**不会**自动释放，只能外部复位 `RST` 或断电 | 守护进程向 `/dev/hidg0` 写 `[0; 8]`；心跳超时由 Zero 2 W 用户态看门狗写 `[0; 8]` |
| `sent_at`（`Clock`/`Nanos`） | Mac `kyto-bench` 经 `Clock::now()` 记 UART0 命令发出时刻 | Mac `kyto-bench` 经 `Clock::now()` 记 UART 帧发出时刻 | Mac `kyto-bench` 经 `Clock::now()` 记控制请求发出时刻 |
| `polled_at`（`Clock`/`Nanos`） | **可报告（`Some(Nanos)`）**：固件在 `USBCTRL_IRQ` 置位 `BUFF_STATUS`（收到主机 ACK）后立刻经 UART0 回传完成回执，Mac 用 `Clock::now()` 记录（含极小固定串口传输时延） | **不能报告（`None` / 未知）**：串口无携带主机取走完成的回执（硬件 `UP` 脚未接入标准串口）；`IF-20` 输入→呈现时延失去 `polled_at` 基准 | **有条件可报告（`Some(Nanos)`，误差较大）**：守护进程每次 `write()` 后须 `poll(POLLOUT)` 等待 `f_hidg_req_complete()` 再回传 Mac；受 Linux 调度、Wi-Fi/串口传输抖动与双机时钟偏移影响 |

### 采集设备与工具抽象对应（P20）

按 `H01/T01` D1 与 R07，显示采集抽象覆盖能力查询（是否无损、像素格式、分辨率、帧周期、信号锁定）与 `next_frame(deadline: Nanos)`（在截止时间前取下一帧，带单调递增序号与时刻）：

| 抽象字段 / 方法 | C1（Magewell Gen 2） | C2（TC358743 + Pi 4B/5） | C3（Elgato Cam Link 4K） |
| --- | --- | --- | --- |
| `caps().lossless` | 仅当 `RGB24`/`RGB32` 激活、无缩放、量化范围对齐且通过实机回环校验时为 `true`；出厂默认 `YUY2` 或缩放时为 `false` | 仅当 V4L2 直采 `RGB24`（`MEDIA_BUS_FMT_RGB888_1X24`）且不经 MJPEG/H.264 压缩与缩放时为 `true`；`UYVY` 或 MJPEG 时为 `false` | 恒为 **`false`**（`4K60` 标 `MJPG only` 有损，其余分辨率未证实无损，按 R06 严禁报 `true`） |
| `caps().pixel_format` | `RGB24`（推荐 24-bit 4:4:4）或 `RGB32` / `YUY2` / `UYVY` | `RGB24`（推荐 24-bit 4:4:4）或 `UYVY`（16-bit 4:2:2） | `MJPG`（4K60 标称）；其余分辨率运行时自 UVC 协商读出（规格页未知） |
| `caps().resolution` & `frame_period` | 按 EDID 与协商模式（如 `1920×1080`，`60 fps` 周期 `16.67 ms` 或 `30 fps` `33.33 ms`） | Pi 4B `RGB24` `1080p` 上限 `30 fps`（`33.33 ms`）；Pi 5 4-lane 标称至 `60 fps`（`16.67 ms`，存丢帧/驱动风险） | 标称含 `1080p60`（`16.67 ms`）、`1080p30`（`33.33 ms`）、`4K30`、`4K60 (MJPG)` 等 |
| `caps().signal_lock` | 硬件 LED 指示锁定状态；纯 UVC（`AVCaptureSession`，不依赖 `MWCapture SDK`）路径下无信号时会持续按协商 UVC 分辨率送出内置状态图（Gen 2 仅支持 `Default: color bars and No signal`、`Blue`、`Black`，不支持自定义状态图，`c1-mw-manual` p.29），免 SDK 能否直接读取硬件 HDMI 锁定状态为**未知**；建议保留默认 `color bars and No signal` 作启发式特征识别（避免使用易与被测黑屏碰撞的 `Black` 纯色图） | 直接由采集单板 V4L2 subdev（`tc358743`）查询信号锁定、实际有效分辨率与 DV timings | 仅能由 macOS 采集会话连接状态与帧流特征间接判断，无公开独立信号锁定寄存器接口 |
| `next_frame(deadline)` 序号与时刻 | Mac 本地 `AVCaptureSession` 取帧，驱动维护单调帧序号，时刻取 Mac `Clock::now()`（与注入器同源） | 单板 V4L2 读取带 `CLOCK_MONOTONIC` 时间戳与序号之帧，经以太网传回 Mac；须换算至 Mac `Clock`（含时钟偏移误差） | 同 C1（Mac 本地 `AVCaptureSession` 取帧，驱动维护帧序号并以 Mac `Clock::now()` 定标） |

### 可用区域比较方式与 DB21 两级口径（P21）

依据 `ADR-0041` 决策 43 `DB21`（`koine@7a321c88:docs/decisions/0041-kyto-long-term-plan.md:269`，R08），显示采集比较口径严格分为两级：

- **第一级（开发显示无损链路）**：允许按被测帧缓冲像素坐标裁切区域计算**逐位摘要（`Digest`，如 SHA-256）**。
- **第二级（有损链路或产品屏相机采集）**：仅允许使用**抗子采样测试图案（`Pattern`）**或**预登记阈值相似度（`Similarity`，阈值须在测量前登记，禁止事后调松）**；产品屏相机采集归 0.3/0.4 B06，不在本任务。
- **强制防呆红线**：**有损设备严禁配逐位摘要**。0.2 第二段运行计划校验器须在上电之前核对 `caps().lossless`；若运行计划对 `lossless == false` 的设备配置了 `Digest`，立即拒跑并报计划配置错误。

| 候选 | `Digest`（逐位摘要） | `Pattern`（测试图案） / `Similarity`（预登记相似度） | 关键前提与拒跑条件 |
| --- | --- | --- | --- |
| **C1（Magewell Gen 2）** | **可用（有条件）** | 可用 | 仅在 `RGB24`/`RGB32` 激活、1:1 无缩放、量化范围对齐且经 0.2 实机自检回环验证后允许 `Digest`；若仍为出厂默认 `YUY2`，`caps().lossless` 必报 `false`，配 `Digest` 拒跑 |
| **C2（TC358743 + Pi）** | **可用（有条件）** | 可用 | 仅在 V4L2 直采 `RGB24` 原帧且绕开缩放与编码时允许 `Digest`；若走 `UYVY` 或 `uStreamer` MJPEG，`caps().lossless` 必报 `false`，配 `Digest` 拒跑 |
| **C3（Elgato Cam Link 4K）** | **严禁使用** | 可用 | 按 R06 不推断无损且 `4K60` 为 `MJPG` 有损，`caps().lossless` 恒为 `false`；任何含 `Digest` 期望的计划须在上电前拒跑 |

### 两类负例与实验台故障检出（P22）

依据 `H01/T01` D2（`koine@7a321c88:plans/kyto-0.1.md:96`）与 R09，设备层须向判定层提供可区分的结果，使“被测对象失败（`FAIL`）”与“实验台故障（中止，不归咎被测对象）”严格分离：

#### （1）注入失败 vs 控制链路断开

| 候选 | 控制链路断开（判实验台故障） | 注入失败：未枚举或报告未被主机取走（判 `FAIL`） | 退化与代价 |
| --- | --- | --- | --- |
| **I1（Pico / RP2040）** | Mac UART0 读/写报端口断开或固件心跳/指令回执超时，直接归类为 `DeviceError`（实验台故障） | 未枚举时固件直接回 `NotEnumerated`；已枚举但被测板停止轮询 IN 端点时，`BUFF_STATUS` 不置位，截止时间到达仍无完成回执，明确报告“报告未被主机取走” | 无退化；原生精确区分两种情形 |
| **I2（WCH CH9329）** | Mac 串口读写异常可检出控制链路断开（因原厂协议包未取得，串口命令层超时应答机制未知） | **无法可靠检出**：串口侧无法获知 USB 主机是否已轮询取走 8 字节报告；若被测板已枚举但挂死不再轮询 IN 端点，工具无法在注入层独立判“报告未被取走” | **显著退化**：违背 `H01/T01` D2 注入层独立区分“未被主机取走”的目标，只能事后由显示无变化间接推断，丢失失败归因精度 |
| **I3（Pi Zero 2 W）** | Mac 与 Zero 2 W 的 SSH/TCP/串口连接断开或代理心跳超时，归类为实验台故障 | 未枚举时 `f_hidg_write()` 返回 `-ESHUTDOWN`（`i3-f-hid-c:473`、`:499`、`:533`）；已枚举但主机不轮询时 `write_pending` 持续为 `1`，`poll(POLLOUT)` 阻塞至截止超时，报告“报告未被取走” | 可检出，但受 Linux UDC 驱动行为与网络延迟影响，排查链路长于 I1 |

#### （2）帧未变化 vs 采集失锁/无新帧

1. **设备层可区分的三种异常（`H01/T01` D2）**：
   - **截止时间前无新帧（序号不增）**：`next_frame(deadline)` 到达 `deadline` 仍未收到新帧。C1/C3 为 `AVCaptureSession` 回调在 `deadline` 内未触发；C2 为采集单板 V4L2 `DQBUF` 或网络流在 `deadline` 内无新帧。
   - **信号失锁 / 采集掉线**：USB 采集棒未枚举/热拔出、采集单板网络守护进程断连，归类为**实验台故障**。**上电前与运行中分层边界**：上电前被测板处于断电态，HDMI 物理上预期未锁定，上电前仅核对采集设备枚举与控制通道就绪（不把断电态无 HDMI 信号判为实验台故障）；运行窗口内的 HDMI 失锁由设备层独立报告 `signal_lock = false`（遵循 `H01/T01` D2“不实现判定”），交 0.2 判定层结合自检结论与启动/重启窗口区分“被测对象未出图/掉显示（`FAIL`）”与“线缆或采集链路异常（实验台故障）”。**UVC 关键陷阱（C1/C3）**：HDMI 无输入信号时，UVC 设备仍会持续向主机输出内置无信号状态图（`c1-mw-manual` p.29，Gen 2 仅含 `Default: color bars and No signal`、`Blue`、`Black`，不支持自定义状态图），因此不可仅凭“有帧回调”误判信号已锁定；C1 在免 `MWCapture SDK` 的纯 UVC 路径下能否直接读取硬件 HDMI 锁定状态为**未知**，建议保留默认 `color bars and No signal` 彩条加文字状态图作启发式指纹识别（避免设为易与被测板息屏/黑屏碰撞的 `Black` 纯色图），并在 0.2 实物驱动阶段实机核验无信号识别边界；C2 可直接由 `tc358743` V4L2 查询真实信号锁定状态。
   - **有损输出标识**：`caps().lossless == false` 时由设备层显式声明，供上层阻止 `Digest` 计划执行。
2. **判定层“帧未变化”负例（0.2 H01 第二段）**：注入完成后在截止时间内连续收到序号递增且信号锁定的新帧，但目标区域的比较值（无损 SHA-256 摘要，或有损测试图案/相似度）始终与注入前基线帧相同且未达期望状态，则判被测对象 `FAIL`（“帧未变化”）。

### Pi 5 与官方 CM5 IO Board 接法差异（P23）

| 接法维度 | Raspberry Pi 5 | 官方 CM5 IO Board（CM5IO） | 工程处理与跨板一致性 |
| --- | --- | --- | --- |
| 注入器接入端口 | RP1 提供的 **USB 3.0 Type-A** 口（2 口之一；板载另有 2 个 USB 2.0 Type-A） | RP1 提供的 **USB 3.0 Type-A** 口（`J13` 两口之一） | **端口类型与驱动路径完全一致**（均经 RP1 xHCI，同一条注入器线缆）。**严禁将注入器接入 CM5IO 的 USB-C 口 `J11`**（`J11` 兼作 5 V 输入与 BCM2712 DWC2 设备口，`ADR-0050` 决策 1、5） |
| USB 下游供电限流 | 3 A 电源限 `600 mA`；5 A PD 电源与风扇合限 `1600 mA`（`i3-power-adoc:81`、`:117`） | 双 USB 3.0 口合计限流约 `1.2 A`（`cm5io-ds` §2–§3） | 选用外部独立供电并切断被测板侧 VBUS 的注入器（推荐 I1）后，两板 USB 供电消耗均为 `0 mA`，完全消除限流差异与冷启动重枚举 |
| 断电确认与零外压隔离 | 断电态 USB VBUS 与信号线不得反灌，防污染 `PowerConfirm` 读数 | 同左，且 CM5 数据手册额外强制要求断电或关机时任何引脚不得有外部电压，否则可能无法再上电（`cm5-ds` §4.2.1） | 注入器须切断被测板 `+5 V` 线，且在断电态撤除 `D+` 1.5 kΩ 上拉（I1 可由固件软件控上拉并须规避 `embassy-rp` 默认拉高陷阱；I2/I3 须外部隔离硬件）；0.2 `bench/` 自检须在全套外设（去 VBUS 留 `GND` 注入器、USB-UART、HDMI 采集棒屏蔽地及高端 INA228/MCP2221A 断电确认回路）共地连接、继电器断开 `+5 V` 状态下，同步核对共地连续性、HDMI Pin 18/DDC/HPD 与 USB `D+` 残压，以及高端 INA228 板侧电压读数不受污染 |
| 显示采集接口与线缆 | 两路 **micro HDMI（Type-D）**，固定接 `HDMI0`（`ADR-0049` 决策 1） | 两路 **全尺寸 HDMI 2.0（Type-A）**，固定接 `HDMI0` | C1/C2/C3 输入均为全尺寸 HDMI Type-A：Pi 5 配 micro-HDMI 转标准 HDMI 线，CM5IO 配标准 HDMI 公对公线；线缆差异只写进实例配置，运行计划完全不变 |

### 软件与固件许可及固件写入授权边界（P24）

按 `ADR-0036` 决策 10（R10），`kyto` `tools/` 采用 `MIT`、`bench/` 采用 `CERN-OHL-P-2.0`，**GPL 代码不进 `kyto` MIT 路径，只借设计**。

| 候选 | 固件 / 设备侧软件许可 | Mac 主机驱动 / 库 / 桥接许可 | `ADR-0039` 决策 7 与 `DB37` 边界 |
| --- | --- | --- | --- |
| **I1（Pico / RP2040）** | `kyto` 自写 Rust 固件：**`MIT`**；生态 crate（`embassy-usb` `0.7.0`、`embassy-rp` `0.10.0`、`usbd-hid` `0.10.2`、`rp2040-hal` `0.12.0`）：**`MIT OR Apache-2.0`**（推理，见 `i1-embassy-*`、`i1-usbd-hid`、`i1-rp2040-hal`） | Mac 侧经标准串口与 `kyto-bench`（`MIT`）通信；无 GPL 依赖 | 触发 `ADR-0039` 决策 7：D5 ADR 明示引入 `RP2040`（注入器侧），写固件代码前须另立独立固件 ADR。固件烧录遵循 **`DB37`**：按实验台注入器固件版本一次授权并写入实验台硬件清单（被测板写入仍逐次授权） |
| **I2（WCH CH9329）** | 芯片内部出厂闭源专有掩膜/OTP 固件（许可条款未公开：**未知**）；不可开源审计 | Mac 侧纯 `MIT` 串口字节帧客户端；配置工具为 WCH 闭源专有软件 | 不触发 `ADR-0039` 决策 7；若改写片内非易失配置区（波特率/模式），建议参照 `DB37` 一次性固化并记入硬件清单 |
| **I3（Pi Zero 2 W）** | 独立运行外部 Linux 内核（`f_hid.c` 为 **`GPL-2.0+`**，`i3-f-hid-c:1`、`:1708`）及用户态代理 | Mac 侧纯 `MIT` 网络/串口客户端，仅通过线协议与独立单板通信，**无 GPL 代码链接或进入 `kyto` 仓库** | 不触发 `ADR-0039` 决策 7；但引入独立 Linux OS 镜像、SD 卡与配置部署的维护代价，系统镜像与代理版本须登记进实验台硬件清单 |
| **C1（Magewell Gen 2）** | 设备内置闭源固件（许可条款未公开：**未知**）；离线配置工具 `USB Capture Utility V3` 为厂商免费闭源软件 | macOS 原生系统 UVC + `AVFoundation`（`AVCaptureSession`）；Rust 侧推理可选 `objc2-av-foundation`（`Zlib OR Apache-2.0 OR MIT`，`c3-objc2-avf`）或 `nokhwa`（`Apache-2.0`，`c3-nokhwa`）；不依赖闭源 `MWCapture SDK` 或 GPL 版 FFmpeg，MIT 路径干净 | 不触发 `ADR-0039` 决策 7；如需经 `USB Capture Utility V3` 升级设备固件，须按 `DB37` 先取得该固件版本一次授权后再升级（开箱启用 `RGB24` 时不得执行未授权固件升级，`c1-mw-manual` p.39），升级或固化 `RGB24`/EDID 配置后连同固件版本与配置快照记入实验台硬件清单 |
| **C2（TC358743 + Pi）** | 采集单板运行独立 Linux 内核（`tc358743.c` 与 `cfe.c` 均为 **`GPL-2.0-only`**，`c2-tc-driver:1`、`c2-cfe-driver:1`）；若用 `uStreamer` 则为 **`GPL-3.0`**（`c2-ustreamer-lic`） | Mac 侧纯 `MIT` TCP/HTTP 客户端；若单板用户态采集守护进程用 `v4l`（`0.14.0`，`MIT`，`c2-v4l-crate`）自写，仅经标准 Linux syscall ABI 隔离于 GPL 内核，**不进 `kyto` MIT 编译链接路径** | 不触发 `ADR-0039` 决策 7；但额外引入一套独立采集 Linux 单板的 OS、内核 overlay、`media-ctl` 拓扑与网络运维代价，镜像版本须入清单 |
| **C3（Elgato Cam Link 4K）** | 设备内置闭源固件（许可条款未公开：**未知**）；可选免费软件 `Camera Hub` 为厂商闭源软件 | 同 C1（macOS 原生 UVC + `AVFoundation`，Rust 侧 `objc2-av-foundation` / `nokhwa`），MIT 路径干净 | 不触发 `ADR-0039` 决策 7；无需自写固件 |

---

## D3：供货渠道、到位条件与推荐默认（P25–P28）

### 公开供货渠道表（P25）

> **声明（R12，TS-11）**：下表全部数据直接核对自 `2026-12-21 LA / 2026-12-22 UTC` 抓取的公开渠道 HTTP 200 本地归档副本，**仅作比较输入，不作采购承诺，不建账户、不采购、不询价、不索样**。单价未含税费与运费（The Pi Hut 英国价通常含英国 VAT）。未在归档页写明的字段一律标“未知”。

| 候选 | 组件与型号 / 料号 | 公开渠道 | 标称交期 | MOQ | 单价区间 | 库存状态 | 出处 ID |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **I1** | `Raspberry Pi Pico`（`SC0915`） | PiShop.us（授权） | 美东 12:00 前下单力争当日/次工作日发；USPS Priority 2–4 工作日（`ch-pishop-ship`） | 未知（页默认 1） | `USD 3.95` | **有货**（`225`） | `ch-pishop-pico`、`ch-pishop-ship` |
| **I1** | `Raspberry Pi Pico H`（`SC0917`，预焊排针） | PiShop.us（授权） | 同上（`ch-pishop-ship`） | 未知（页默认 1） | `USD 5.00` | **有货**（`376`） | `ch-pishop-picoh`、`ch-pishop-ship` |
| **I1** | `Raspberry Pi Pico`（`4864`） | Adafruit（授权） | 未知 | 未知 | `USD 4.00` | **有货**（`InStock`） | `ch-adafruit-pico` |
| **I1** | `Raspberry Pi Pico H`（`5525`） | Adafruit（授权） | 未知 | 未知 | `USD 5.00` | **缺货**（`OutOfStock`） | `ch-adafruit-picoh` |
| **I1** | `Raspberry Pi Pico`（`SC0915`） / `Pico H`（`SC0917`） | The Pi Hut（授权） | 未知 | 未知 | `GBP 3.80`（`SC0915`）/ `GBP 4.80`（`SC0917`） | **均有货**（`In stock`） | `ch-pihut-pico` |
| **I2** | WCH `CH9329` SOP-16 裸片（`C2838834`） | LCSC（立创商城） | 未知（现货管装） | `1`（`minBuyNumber: 1`） | `USD 1.0351`（@1）– `USD 0.5621`（@1000）；@10 `USD 0.8422`、@50 `USD 0.7450`、@100 `USD 0.6494`、@500 `USD 0.5917` | **有货**（`834` 颗，**仅裸片 IC**） | `i2-lcsc-api` |
| **I3** | `Raspberry Pi Zero 2 W`（`SC1176`，页面标题印 `SC1146`、JSON-LD MPN 为 `SC1176`） | PiShop.us（授权） | 未知 | 未知 | `USD 17.25` | **缺货**（`0`） | `ch-pishop-zero2w` |
| **I3** | `Raspberry Pi Zero 2 W`（`5291`） | Adafruit（授权） | 未知 | 未知 | `USD 19.05` | **缺货**（`OutOfStock`） | `ch-adafruit-zero2w` |
| **I3** | `Raspberry Pi Zero 2 W`（`SC1176` / `SC0721` 带排针） | The Pi Hut（授权） | 未知 | 未知 | `GBP 14.40`（`SC1176`）/ `GBP 17.30`（`SC0721`） | **均缺货**（`Sold out`） | `ch-pihut-zero2w` |
| **C1** | Magewell `USB Capture HDMI Gen 2`（P/N `32060` / SKU `MGW-32060`） | Markertek | 未知 | 未知 | `USD 319.00` | **有货**（`InStock`） | `ch-markertek-mw` |
| **C2** | 桥接板：Waveshare `HDMI to CSI Adapter`（`19137`） | Waveshare 官网商城 | 未知（仅载明支持 DHL/FedEx/UPS/TNT 与邮政空邮，`ch-ws-ship`） | 未知（页默认 1） | `USD 24.99`（4+ 件 `USD 23.97`） | **有货**（`InStock`） | `ch-ws-store`、`ch-ws-ship` |
| **C2** | 桥接板：Geekworm `C790`（SKU `100337`） | Geekworm 官网商城 | 未知 | 未知 | `USD 30.00` | **有货**（`available: true`） | `ch-gw-store` |
| **C2** | 采集单板：`Raspberry Pi 4 Model B 2GB`（`SC0193`） | PiShop.us（授权） | 同 PiShop 发货政策（`ch-pishop-ship`） | 未知（页默认 1） | `USD 67.50` | **有货**（`194`） | `ch-pishop-pi4b`、`ch-pishop-ship` |
| **C2** | 采集单板：`Raspberry Pi 5 4GB`（`82AK0510 / SC1111 / SC1431`） | PiShop.us（授权） | 同上（`ch-pishop-ship`） | 未知（页默认 1） | `USD 110.00` | **有货**（`19`） | `ch-pishop-pi5`、`ch-pishop-ship` |
| **C1/C2/C3 配套线** | 官方 Micro-HDMI 转标准 HDMI 1 m 线（`SC0546`，接 Pi 5 被测板） | PiShop.us（授权） | 同上（`ch-pishop-ship`） | 未知（页默认 1） | `USD 6.95` | **有货**（`155`） | `ch-pishop-mhdmi`、`ch-pishop-ship` |
| **C3** | Elgato `Cam Link 4K`（SKU `10GAM9901`） | Elgato 美国官网直营 | 未知 | 未知 | `USD 99.99` | **有货**（`IN_STOCK`） | `ch-elgato-cl4k` |
| *非候选简注* | *Blackmagic `UltraStudio Express Recorder 3G`（`BDLKULSDMAEXREC3G`）* | *Markertek* | *未知* | *未知* | *`USD 179.00`* | *有货（`InStock`）* | *`ch-markertek-bmd`* |

### 到位条件与开箱核对项（P26）

1. **单实验台建议数量与理由（含线缆/转接及备件）**：
   - **注入器（按推荐 I1）**：建议 **2 块 `Raspberry Pi Pico H`（`SC0917`）**（合计物料约 `USD 10.00`）。理由：1 块用于主实验台（Pi 5 与 CM5IO 共用或接首台实例），1 块用于 0.2 固件开发调试与冷备（损毁或回归核对时即时替换）；预焊 40-pin 排针免去手焊 `UART0`/`SWD` 引脚。另配外置 3.3 V 逻辑电平 USB-UART 适配器 1–2 只（可复用既有 `H00` 串口适配器型号；核对所选适配器是否引出 5 V 脚用于向 Pico `VSYS` Pin 39 独立供电，否则另配独立 5 V 馈线接 `VSYS`/`GND`）及切断 `+5 V` 线的 micro-USB 转 Type-A 数据线 1–2 条（去 VBUS 转接设计入 0.2 `bench/`）。
   - **显示采集（按推荐 C1）**：建议 **1 台 `Magewell USB Capture HDMI Gen 2`（P/N `32060`）**（`USD 319.00`）。理由：0.2 队首 H01 第二段先用 1 台轮流覆盖 Pi 5 与 CM5IO 两块开发板的集成与鉴定，避免一次性投入双倍高单价设备；另配 **micro-HDMI 转标准 HDMI 线 1 根**（如 `SC0546`，`USD 6.95`，接 Pi 5）、**标准 HDMI Type-A 公对公线 1 根**（接 CM5IO）及 **优质 USB 3.0 Type-A 转 USB-C 转接头 1 个**（配合原装 63 cm 线接 Mac，见 `c1-mw-kb-usbc`）。
   - **第二实例边界（`ADR-0041` 决策 35）**：0.2 起单主机两实例若需 Pi 5 与 CM5IO **并行**跑注入与采集，第二实例的采集设备（及配套独占 USB 3.0 主控口，`c1-mw-kb-multi`）与其余外设须按 TS-11 **另行单独授权**，不并入本次单实验台默认数量。
   - **备选方案数量说明**：若选 I2，裸片须随 0.2 `bench/` 承载板外协贴片，建议采 5–10 颗芯片备料；若选 I3，建议 1–2 块另配 5 V 电源、microSD 卡与去 VBUS 线；若选 C2，需桥接板 1–2 块 + 采集单板（Pi 4B 或 Pi 5）1 块 + 电源/microSD/网线/对应 FPC 排线；若选 C3，建议 1 台。
2. **TS-11 采购授权流程**：
   - 本提案不触发采购。须由负责人在 D5 选型 ADR 中明示每类选定候选、采购是否授权与授权数量；获授权采购的设备由同一 ADR PR 登记至 `koine@7a321c88:progress/projects/kyto-0.1.md:19–29`（L1 例外节「样件登记」），用途标为“实验台”（R12、R15）。
3. **到货开箱核对项（型号、数量、外观、随附资料；需固件件注 `DB37`）**：
   - **I1（Pico H `SC0917`）**：（a）型号：核对包装订货号 `SC0917`（或 `SC0915`）、丝印 `Raspberry Pi Pico` 与芯片丝印（优先 `RP2-B2` 步进）；（b）数量：实收与 D5 授权数量一致；（c）外观：PCB 无弯折、micro-USB 座过孔焊脚饱满、预焊 40-pin 排针垂直无连锡；（d）随附资料：核对防静电包装/标签与装箱单，存档对应 `i1-pico-ds` Release 22；**`DB37` 边界**：到货后不自动烧录，待 0.2 独立固件 ADR 合入后按 `DB37` 对注入器固件版本一次授权烧录并把固件版本、SHA-256 与板卡登记进实验台硬件清单。
   - **C1（Magewell `32060`）**：（a）型号：机身丝印 `Gen 2` 且包装/标签 P/N 为 `32060`（防误发旧代 Gen 1）；（b）数量：主机 1 台及原装附件齐全；（c）外观：HDMI 与 USB 3.0 接口针脚无变形、壳体无磕碰；（d）随附资料与配件：核对原装 63 cm 定制 USB 3.0 线缆（KB `002020040` 强调不得用普通第三方线替代）、快速入门指南与保修卡；**配置与 `DB37` 边界**：接入 Mac 运行 `USB Capture Utility V3` 核对 USB 3.0 速率与出厂固件号，将 `RGB24` 加入激活列表并 `Save to Device` 重插生效（注意 `c1-mw-manual` p.39 载明工具连接时会自动检测固件更新，开箱配置时**不得执行未经授权的固件升级**；如需升级固件须按 `DB37` 先取得该固件版本一次授权），固件版本与 `RGB24`/EDID 配置快照记入实验台硬件清单。
   - **其他候选（I2 / I3 / C2 / C3）**：按同四项（型号与芯片丝印、实收数量、PCB/FPC 座/接插件外观、随附线缆/包装标签）核对；其中 I3 与 C2 另须登记独立 Linux 采集/注入单板 OS 镜像与脚本版本。

### 停产、限购与运输限制（P27）

仅列出有已归档出处支持的约束（其余候选在已归档页面未见停产、限购或运输限制记载，标“无已归档出处”）：

- **生产承诺期限（官方出处）**：
  - **I1**：Raspberry Pi 官方保证 `Raspberry Pi Pico` 至少供应至 **2028 年 1 月**（`i1-pico-ds` Appendix A p.24）；预计 `RP2040` 芯片至少生产至 **2041 年 1 月**（`i1-rp2040-ds` Appendix C p.610，预期非承诺）。
  - **I3**：Raspberry Pi 官方承诺 `Raspberry Pi Zero 2 W` 至少生产至 **2030 年 1 月**（`i3-zero2w-brief` p.3）。
  - **I2 / C1 / C2 / C3**：已归档制造商资料中**未见生产承诺期限或停产公告（未知）**。
- **限购**：
  - **C3（Elgato 官网）**：归档页面商品数据明确设置每单限购 **`max_allowed_quantity: 2`**（`ch-elgato-cl4k`）。
  - **其余渠道**：已归档页面未见数量限购字段（无已归档出处）。
- **运输与地域限制**：
  - **PiShop.us（涉及 I1、I3、C2 采集单板与 micro-HDMI 线）**：发货政策明确仅发往美国境内（含阿拉斯加、夏威夷、波多黎各、美属维尔京群岛与美属萨摩亚），**不提供国际直邮**，转运地址订单可能需事先批准（`ch-pishop-ship`）。
  - **Waveshare 官网（涉及 C2）**：支持国际快递（DHL/FedEx/UPS/TNT）与邮政空邮，运费按地另计，无明确备货天数（`ch-ws-ship`）。
  - **The Pi Hut（涉及 I1、I3）**：英国渠道，以英镑标价（`ch-pihut-pico`、`ch-pihut-zero2w`）。

### 推荐默认（P28）

#### 输入注入器推荐默认：**I1 — `Raspberry Pi Pico H`（`SC0917`，2 块）+ `kyto` 自写 Rust/MIT 固件**

- **推荐理由**：
  1. **唯一原生满足全部 HIL 判据与负例检出的候选**：RP2040 硬件在主机 ACK IN 包后置位 `BUFF_STATUS` 并触发 `USBCTRL_IRQ`，固件可精确回报 `polled_at`（支撑 `IF-20` 时延测量），并原生区分“控制链路断（实验台故障）”“未枚举”与“主机停止轮询（注入失败 `FAIL`）”；同时内置硬件定时器与看门狗实现心跳断线自动全键释放。相较之下，I2（CH9329）串口不能报 `polled_at`、无心跳看门狗、无法独立检出已枚举但未取走负例，且公开渠道仅有裸片 IC；I3（Zero 2 W）全渠道缺货，且引入 OS 调度抖动、双机时钟偏移与 GPL 独立单板维护负担。
  2. **硬件级 VBUS 防反灌清晰可靠**：Pico Rev 3 板载 `D1` 阻断 `VSYS→VBUS` 反灌，`GPIO0/1`（`UART0`）无至 `IOVDD` 钳位二极管（Pico 自身断电时外置 USB-UART 电平不反灌 Pico `IOVDD` 轨），配合切断被测板 `+5 V` 线与固件可控 `D+` 上拉（上电默认与异常态关闭），可严谨满足 CM5 断电零外部电压约束与断电确认不污染要求。
  3. **供应链极稳且复用产品线芯片生态**：PiShop.us、The Pi Hut、Adafruit 现货充足（`USD 3.95–5.00`），且 `ADR-0100` 已为横握键盘引入 `RP2040`，实验台与产品共享纯 `MIT`/`Apache-2.0` Rust 工具链，零 GPL 耦合。
- **代价**：
  - 须由 D5 选型 ADR 明示 `RP2040` 在注入器侧引入；0.2 写固件代码前须按 `ADR-0039` 决策 7 另立独立固件 ADR；烧录固件须按 `DB37` 按版本一次授权并登记硬件清单；须额外准备外置 USB-UART 适配器与去 VBUS micro-USB 线缆。
- **受影响的判据与下游任务**：
  - `kyto/0.1/H01/T00` D5（选型 ADR 决定型号、2 块授权数量、引入 `RP2040` 及 `DB37` 口径，改写 L1–L6）与 D6（改写 `kyto` `docs/scope.md` L7–L8）；
  - `kyto/0.1/H01/T01` D1–D3（开工记录对齐 I1 的 `sent_at`/`polled_at` 与两类负例）；
  - `kyto` 0.2 队首 H01 第二段（独立固件 ADR、注入器固件、`bench/` 去 VBUS 线缆设计与实物驱动）与 `krepi` 0.2「设备权限、输入与显示」（IF-04、IF-20、R04）。

#### 显示采集设备推荐默认：**C1 — `Magewell USB Capture HDMI Gen 2`（P/N `32060`，1 台）**

- **推荐理由**：
  1. **唯一同时满足“无损 4:4:4 `RGB24` + macOS 免驱 UVC + 自定义 EDID + 与 Mac 同源时钟”的商用现成方案**：经 `USB Capture Utility V3` 启用 `RGB24`、对齐分辨率与量化范围并经 0.2 实机回环校验后，满足 `DB21` 第一级无损逐位摘要（`Digest`）要求，直接支撑 `krepi` 0.2 与 `kosmo` 联合验收（IF-05、IF-20、R04）。
  2. **大幅降低 0.2 队首集成风险**：相比 C2（Toshiba 芯片门户 403 缺原厂参数；Pi 4B 2-lane `RGB888` 限 `1080p30`；Waveshare 警示 Pi 5 丢帧且内核 `4lane` 参数标注仅适用 CM CAM1；并额外引入独立 Linux 采集单板、跨机时钟偏差标定与 GPL 隔离运维）与 C3（`4K60` 为 `MJPG` 有损，其余格式未知，按 R06 与 `DB21` 严禁配逐位摘要，且 EDID 自定义能力未知），C1 即插即用、零 GPL 依赖且与注入器共用 Mac 单调时钟域。
- **代价**：
  - 单价（`USD 319.00`）高于 C3（`USD 99.99`）与 C2 单套硬件（约 `USD 93–140` 另加电源/存储/线缆）；
  - 出厂默认仅启用有损 `YUY2`，到货后须经 `USB Capture Utility V3` 启用 `RGB24` 并 `Save to Device` 重插拔，且须保留原装 63 cm USB 3.0 线加优质 A-to-C 转接头；
  - `1080p60 RGB24`（`~374 MB/s`）逼近单 USB 3.0 总线 `~400 MB/s` 上限，若 0.2 实机出现带宽波动，须切至 `1080p30 RGB24`（`~187 MB/s`）稳态无损采集；后续若为第二实例另行采购第 2 台，须确保各自独占独立 USB 3.0 主控。
- **受影响的判据与下游任务**：
  - `kyto/0.1/H01/T00` D5（选型 ADR 决定型号、1 台及线缆授权数量，改写 L1–L6）与 D6（改写 `kyto` `docs/scope.md` L7–L8）；
  - `kyto/0.1/H01/T01` D1–D2（模拟器覆盖 `lossless` 开关与有损输出、无新帧、失锁三种可区分设备层结果，不实现判定）；
  - `kyto` 0.2 队首 H01 第二段（macOS `AVFoundation` 采集驱动、有损设备配 `Digest` 上电前拒跑校验、`RGB24` 1:1 回环自检、无信号状态图指纹识别边界及是否存在免 SDK 状态查询路径核验、延迟 `d_c` 光电管标定）与 `krepi` 0.2「设备权限、输入与显示」（IF-05、IF-20、R04）。

---

## 完整出处索引

### 平台、标准与治理既有出处（冻结自 `h01-t00-sources.tsv`）

| 出处 ID | 类别 | 文档 / 来源 | 版本 / 提交 | 本地副本 SHA-256 |
| --- | --- | --- | --- | --- |
| `cm5-ds` | 官方 | https://datasheets.raspberrypi.com/cm5/cm5-datasheet.pdf | Release 3（2026-06-08；2026-11-14 副本） | `80070fefd8db6e8abc6e146c8b7b5fb318ba129cc1e28826936d547fde79c863` |
| `cm5io-ds` | 官方 | https://datasheets.raspberrypi.com/cm5/cm5io-datasheet.pdf | Release 3（2026-09-11；2026-11-14 副本） | `4fd7f9edea384ccec4710943a886c5cd922dcdcd3b17f519325d3c70933f8f8e` |
| `pi5-brief` | 官方 | https://datasheets.raspberrypi.com/rpi5/raspberry-pi-5-product-brief.pdf | Published November 2026（2026-11-14 副本） | `f1ca525452e6fa4e9592a6705e41fb811bf12709d0605fd7cc2099c1b25534f3` |
| `rp1-periph` | 官方 | https://datasheets.raspberrypi.com/rp1/rp1-peripherals.pdf | release 1.1（2023-11-07；2026-11-14 副本） | `87fb7b24e8d9add075b849d095a107827610c0409ea194785af624c1ea986c3d` |
| `usb-hid-1.11` | 标准 | https://www.usb.org/sites/default/files/hid1_11.pdf | Version 1.11（5/27/01；2026-11-14 副本） | `206272dacaf01ff34beda038b8ed59abbb02f028394896345c393bc026795d36` |
| `usb-hut` | 标准 | https://usb.org/sites/default/files/hut1_6.pdf | Version 1.6（2025-01-26；2026-11-14 副本） | `c2fbeeacdfdc813cae684d768aa5baf0a29b37216befca3b9218294d25f72c26` |
| `linux-cm5-dts` | 参考（源码） | `raspberrypi/linux@e9b9343fc0b606010254bde60d32ef2b17ee13d3:arch/arm64/boot/dts/broadcom/bcm2712-rpi-cm5.dtsi` | `rpi-6.18.y @ e9b9343`（2026-11-14 副本） | `bd97a9e44686112354dfc17e7af54cec6eba67a2afdd06ce7110c838642ec87b` |
| `kyto-plan` | 治理 | `koine@7a321c88:plans/kyto-0.1.md:85–96`；`koine@7a321c88:plans/kyto.md:19–20`、`:143–188` | `7a321c88` | - |
| `target-scopes` | 治理 | `koine@7a321c88:plans/kyto-target-scope.md:111`；`koine@7a321c88:plans/krepi-target-scope.md:606–607`、`:622`、`:788`；`koine@7a321c88:progress/projects/kyto-0.1.md:19–29` | `7a321c88` | - |
| `hw-platform` | 记录 | `koine@7a321c88:docs/architecture/hardware-platform.md:26–43` | `7a321c88` | - |
| `adr-0036` | 记录 | `koine@7a321c88:docs/decisions/0036-kyma-into-kyto-and-hil.md:58–77` | `7a321c88` | - |
| `adr-0039` | 记录 | `koine@7a321c88:docs/decisions/0039-kyto-form-families-and-cm5-platform.md:63–76` | `7a321c88` | - |
| `adr-0041` | 记录 | `koine@7a321c88:docs/decisions/0041-kyto-long-term-plan.md:202–206`、`:269`、`:282` | `7a321c88` | - |
| `adr-0049-0050` | 记录 | `koine@7a321c88:docs/decisions/0049-krepi-display-input-connections.md:41–61`；`koine@7a321c88:docs/decisions/0050-kyto-dwc2-device-port.md:44–51`、`:76` | `7a321c88` | - |
| `adr-0100` | 记录 | `koine@7a321c88:docs/decisions/0100-kyto-landscape-keyboard-decision.md:59–61` | `7a321c88` | - |
| `kosmo-display-stack` | 记录 | `koine@7a321c88:docs/proposals/kosmo-display-stack.md:77–89` | `7a321c88` | - |
| `b-bench-test` | 研究 | `koine@7a321c88:docs/research/kyto-target/b-bench-test.md:106–206` | `7a321c88` | - |
| `h01-plan-change` | 记录 | `koine@7a321c88:progress/history/kyto/2026-11-11-h01-first-segment-plan-change.md:1–69` | `7a321c88` | - |
| `owner-198` | 工件 | `kyto/0.1-line/owner-answers/owner-answers-kyto-198.json`（第 198 批，`OD-M17`，台账#8003–台账#8005） | 2026-12-21 LA / 2026-12-22T01:51Z | `305e1e24ddf02a2c2a0dfadf8c56c5a25af1414b61b95ae9e4c2d7749c94e8f6` |
| `kyto-bench-code` | 代码 | `kyto@fe075ccc:tools/kyto-bench/src/device.rs`；`kyto@fe075ccc:tools/kyto-bench-core/src/roles.rs`；`kyto@fe075ccc:tools/Cargo.toml` | `fe075ccc` | - |
| `kyto-scope` | 代码 | `kyto@fe075ccc:docs/scope.md:116`、`:229–234` | `fe075ccc` | - |

### 本提案外部资料与渠道归档副本（全量 HTTP 200，查询日期 `2026-12-21 LA / 2026-12-22 UTC`）

本地副本均存工件目录 `kyto/0.1-line/h01-t00/sources/`（见 `MANIFEST.tsv`），不入库、不执行（R02）。

| 出处 ID | 类别 | 文档 / 页面与版本 | 链接 | 本地副本路径（相对 `sources/`） | SHA-256（64 位） |
| --- | --- | --- | --- | --- | --- |
| `i1-rp2040-ds` | 制造商 | RP2040 Datasheet，Release 14（`17/12/2026`，`23a2d62c06e7`，615 页；PDF 页 = 印页 + 1） | https://datasheets.raspberrypi.com/rp2040/rp2040-datasheet.pdf | `i1-rp2040/rp2040-datasheet.pdf` | `32288d6569556cc8347a978b71af030f9e6d317f87f89f29b0c841cf016462c0` |
| `i1-pico-ds` | 制造商 | Raspberry Pi Pico Datasheet，Release 22（`19/11/2026`，`d9d02bdfeecd`，31 页；PDF 页 = 印页 + 1） | https://datasheets.raspberrypi.com/pico/pico-datasheet.pdf | `i1-rp2040/pico-datasheet.pdf` | `bc6c12c43cba947c61e76331fc6c0a9f979545ff50699b8934adcbc39d4410eb` |
| `i1-rpi5-brief` | 官方 | Raspberry Pi 5 Product Brief（Published `November 2026`，7 页） | https://datasheets.raspberrypi.com/rpi5/raspberry-pi-5-product-brief.pdf | `i1-rp2040/raspberry-pi-5-product-brief.pdf` | `f1ca525452e6fa4e9592a6705e41fb811bf12709d0605fd7cc2099c1b25534f3` |
| `i1-embassy-usb` | 推理（crate） | crates.io `embassy-usb`（`0.7.0`，`2026-12-07`，`MIT OR Apache-2.0`） | https://crates.io/api/v1/crates/embassy-usb | `i1-rp2040/crates-embassy-usb.json` | `9d660cac4c0bebc94ea60bcd8fc90d16821bc753021c3d5b9dfbe12b2432d2eb` |
| `i1-embassy-rp` | 推理（crate） | crates.io `embassy-rp`（`0.10.0`，`2026-03-20`，`MIT OR Apache-2.0`） | https://crates.io/api/v1/crates/embassy-rp | `i1-rp2040/crates-embassy-rp.json` | `b48da5320001a812f1c5ae9fd3b47326d685a6a683935fcbd4b79a76855f7a2c` |
| `i1-usbd-hid` | 推理（crate） | crates.io `usbd-hid`（`0.10.2`，`2026-09-02`，`MIT OR Apache-2.0`） | https://crates.io/api/v1/crates/usbd-hid | `i1-rp2040/crates-usbd-hid.json` | `4147ced401bc33ba1266596428c074759d9f3028a8f1094e1d698da32d24b607` |
| `i1-rp2040-hal` | 推理（crate） | crates.io `rp2040-hal`（`0.12.0`，`2026-02-01`，`MIT OR Apache-2.0`） | https://crates.io/api/v1/crates/rp2040-hal | `i1-rp2040/crates-rp2040-hal.json` | `374254490824af2dfdcd6bcb3e7a64acac83cf42b124c3f796c7223c9a3aa19a` |
| `i1-embassy-rp-usb` | 参考（源码） | `embassy-rs/embassy@84444a19eb57:embassy-rp/src/usb.rs` | https://raw.githubusercontent.com/embassy-rs/embassy/84444a19eb57d978e3c09fcdc8e60cdd7278eb03/embassy-rp/src/usb.rs | `i1-rp2040/embassy-rp-usb.rs` | `ef0ffe51a6aa96dad48f683451efe4215e3c6b3770782d254223529f08d51153` |
| `i1-embassy-usb-boot` | 参考（源码） | `embassy-rs/embassy@5b9fb268e6ca:embassy-usb/src/class/hid/boot.rs` | https://raw.githubusercontent.com/embassy-rs/embassy/5b9fb268e6ca989ca1698063a970134f4b7a9a4c/embassy-usb/src/class/hid/boot.rs | `i1-rp2040/embassy-usb-boot.rs` | `3ceedb42a7a0b277b937522400a9d390cd2ffe3f76f960d538fce9b0bdd44aa5` |
| `ch-pishop-pico` | 渠道 | PiShop.us Raspberry Pi Pico `SC0915`（无版本字段） | https://www.pishop.us/product/raspberry-pi-pico/ | `channels/pishop-pico.html` | `0af0b5b52e73f9af0f07cc5ed0888df1ef8f7c08335bc0fc8389e0161121a4a4` |
| `ch-pishop-picoh` | 渠道 | PiShop.us Raspberry Pi Pico H `SC0917`（无版本字段） | https://www.pishop.us/product/raspberry-pi-pico-h/ | `channels/pishop-pico-h.html` | `689e268d8861cc4b191f05de8f121fe0971d50cd5123319f31ace81f12711d01` |
| `ch-adafruit-pico` | 渠道 | Adafruit `4864` Raspberry Pi Pico（无版本字段） | https://www.adafruit.com/product/4864 | `channels/adafruit-4864.html` | `82102cbac617eac88176f126069a12ddcc19c6e09cef977082430e169420eb6d` |
| `ch-adafruit-picoh` | 渠道 | Adafruit `5525` Raspberry Pi Pico H（无版本字段） | https://www.adafruit.com/product/5525 | `channels/adafruit-5525.html` | `0030fa22ead20d4eb5607180a6e3593a0046f0346acb577fb8bd8b40c322dbae` |
| `ch-pihut-pico` | 渠道 | The Pi Hut Raspberry Pi Pico `SC0915`/`SC0917`（无版本字段） | https://thepihut.com/products/raspberry-pi-pico | `channels/thepihut-pico.html` | `1c39f37b8a3708a525c394b3b4cc73d2f6176fe62c617623e538b46dedc6133e` |
| `i2-ch9329-ds` | 制造商 | WCH CH9329 Datasheet，Version `V1.1`（无发布日期字段，7 页，LCSC 托管原件） | https://datasheet.lcsc.com/datasheet/pdf/23e2fe63c24fa0331fd666ad182c0f86.pdf | `i2-ch9329/ch9329-datasheet-v1.1.pdf` | `d3e835754b854577e0a4b646b0f58d458d3df0fbd8aba44953fd3dd318c40692` |
| `i2-lcsc-api` | 渠道 | LCSC `C2838834`（WCH CH9329 SOP-16）商品 API（无版本字段） | https://wmsc.lcsc.com/ftps/wm/product/detail?productCode=C2838834 | `channels/lcsc-C2838834.json` | `59cf4cf0c98bcc941499cc62f752d7994fb78a1b07137530b6ad288320eaf4d7` |
| `i2-kvm-serial-proto` | 参考（源码） | `sjmf/kvm-serial@ecc1fbee76b3:docs/CH9329_PROTO.md` | https://raw.githubusercontent.com/sjmf/kvm-serial/ecc1fbee76b34403abcf3631df233cef42cc963e/docs/CH9329_PROTO.md | `i2-ch9329/kvm-serial-CH9329_PROTO.md` | `246474e525a7ab12cbe675299c559516e302eb1ea02c69af586caced5580746b` |
| `i3-zero2w-brief` | 制造商 | Raspberry Pi Zero 2 W Product Brief（Published `April 2024`，6 页） | https://datasheets.raspberrypi.com/rpizero2/raspberry-pi-zero-2-w-product-brief.pdf | `i3-zero2w/raspberry-pi-zero-2-w-product-brief.pdf` | `503f348880c00c543e99383ca8759a0b60c1b511cc3c27f216720866159a2bff` |
| `i3-zero2w-sch` | 制造商 | Raspberry Pi Zero 2 W Reduced Schematics（`RPI-ZERO2W_R1`，`2021-10-15`，1 页） | https://datasheets.raspberrypi.com/rpizero2/raspberry-pi-zero-2-w-reduced-schematics.pdf | `i3-zero2w/raspberry-pi-zero-2-w-reduced-schematics.pdf` | `ea9b808fce2cb6cada3f2364bf020afce86cb58f592b029c76e68e44c5806395` |
| `i3-power-adoc` | 官方 | `raspberrypi/documentation@691dd27285:documentation/asciidoc/computers/raspberry-pi/power-supplies.adoc` | https://raw.githubusercontent.com/raspberrypi/documentation/691dd2728542b8fe9942d92e195616a04547ee27/documentation/asciidoc/computers/raspberry-pi/power-supplies.adoc | `i3-zero2w/power-supplies.adoc` | `7386eb6790f4aa3445e3c45c892648cadb20332d9e6db4f86f7e7c234afbdd9b` |
| `i3-usb-adoc` | 官方 | `raspberrypi/documentation@691dd27285:documentation/asciidoc/computers/raspberry-pi/usb-bus-on-raspberry-pi.adoc` | https://raw.githubusercontent.com/raspberrypi/documentation/691dd2728542b8fe9942d92e195616a04547ee27/documentation/asciidoc/computers/raspberry-pi/usb-bus-on-raspberry-pi.adoc | `i3-zero2w/usb-bus-on-raspberry-pi.adoc` | `84d6c5d890947647af5646e112647551d873a025f423d468f9a06fe2fbcffd70` |
| `i3-zero-models` | 官方 | `raspberrypi/documentation@691dd27285:documentation/asciidoc/computers/zero/zero-models.adoc` | https://raw.githubusercontent.com/raspberrypi/documentation/691dd2728542b8fe9942d92e195616a04547ee27/documentation/asciidoc/computers/zero/zero-models.adoc | `i3-zero2w/zero-models.adoc` | `9d7798a95338512b4d99b4e7f6698dd84e80940deb6edcc0a7b372d8d3678dae` |
| `i3-f-hid-c` | 参考（源码） | `raspberrypi/linux@ca2c39bc467c:drivers/usb/gadget/function/f_hid.c` | https://raw.githubusercontent.com/raspberrypi/linux/ca2c39bc467c8206359cc8029119d3a75e642a53/drivers/usb/gadget/function/f_hid.c | `i3-zero2w/f_hid.c` | `5001de599ef3a467f9679a45a7a03f11ebbe571a07f21bee41362ac86b2aa1b0` |
| `i3-gadget-hid-rst` | 参考（源码） | `raspberrypi/linux@ca2c39bc467c:Documentation/usb/gadget_hid.rst` | https://raw.githubusercontent.com/raspberrypi/linux/ca2c39bc467c8206359cc8029119d3a75e642a53/Documentation/usb/gadget_hid.rst | `i3-zero2w/gadget_hid.rst` | `bbca229af45701d27b8d160056740057c7de8163e3bf18c5fd041a6a9d3c7695` |
| `ch-pishop-zero2w` | 渠道 | PiShop.us Raspberry Pi Zero 2 W（页面标题印 `SC1146`、JSON-LD MPN 为 `SC1176`，无版本字段） | https://www.pishop.us/product/raspberry-pi-zero-2-w/ | `channels/pishop-zero2w.html` | `f9e65184756002fda922bcc8a780569a2b02d9a6f8dd242da3329b029bfd7783` |
| `ch-adafruit-zero2w` | 渠道 | Adafruit `5291` Raspberry Pi Zero 2 W（无版本字段） | https://www.adafruit.com/product/5291 | `channels/adafruit-5291.html` | `4ba4ee6ca1c10157d04e10678b56a7979eb61c3cf7ffa3844b9ef28128fcbaaf` |
| `ch-pihut-zero2w` | 渠道 | The Pi Hut Raspberry Pi Zero 2 W `SC1176`/`SC0721`（无版本字段） | https://thepihut.com/products/raspberry-pi-zero-2 | `channels/thepihut-zero2w.html` | `3e4dcfe626930987b7ca2c2b3092fa3c437bea430b0413e23bcb5343a073c859` |
| `c1-mw-prod` | 制造商 | Magewell USB Capture HDMI Gen 2 Product Page（无版本字段，© 2026） | https://www.magewell.com/products/usb-capture-hdmi-gen-2 | `c1-magewell/product.html` | `07a0d799eaf079103326b0a9c94e85c914c95992fd5c4140b8759245e6b018e4` |
| `c1-mw-specs` | 制造商 | Magewell USB Capture HDMI Gen 2 Tech Specs（无版本字段，© 2026） | https://www.magewell.com/tech-specs/usb-capture-hdmi-gen-2 | `c1-magewell/tech-specs.html` | `80a43de61de5315b6ded7c515e843cd972d7e0ec51d763d5b98d9cc791d3bf61` |
| `c1-mw-faqs` | 制造商 | Magewell Short FAQs about USB Capture Family（`Update Date: July 29, 2026`，1 页） | https://www.magewell.com/files/documents/FAQs/Short%20FAQs%20about%20USB%20Capture%20Family.pdf | `c1-magewell/short-faqs.pdf` | `e6a280c654706f1dceaf43c7661dff8aff892c39e039672ede05f43003accb86` |
| `c1-mw-manual` | 制造商 | Magewell USB Capture Utility V3 User Manual（无发布日期字段，41 PDF 页，印页至 p.44［PDF p.31→p.32 间印页跳号 31→35］） | https://www.magewell.com/files/documents/User_Manual/USB-Capture-Utility-V3-user-manual_en_US.pdf | `c1-magewell/utility-v3-manual.pdf` | `f2b7749d559ed0a1d209ed07d55f38365d25ee9a42df20f5f5b8dc382842e9c3` |
| `c1-mw-kb-rgb` | 制造商 | Magewell KB `0000020004`（RGB 采集配置，无版本字段） | https://www.magewell.com/kb/detail/0000020004/usb-capture | `c1-magewell/kb-0000020004.html` | `477378cea90d0127eac282f8d1e83538c72d73e3d2f8f5b1f09dcdb78d63ab6d` |
| `c1-mw-kb-edid` | 制造商 | Magewell KB `002030016`（Utility V3 编辑 EDID，无版本字段） | https://www.magewell.com/kb/detail/002030016/usb-capture | `c1-magewell/kb-002030016.html` | `f889e0a8e4cd76f6965b597622b15c43ece7a2558d96139be088c95f8b88a2b0` |
| `c1-mw-kb-bw` | 制造商 | Magewell KB `000020025`（多通道带宽表，无版本字段） | https://www.magewell.com/kb/detail/000020025/usb-capture | `c1-magewell/kb-000020025.html` | `7ea5159039c35118ad2443e7bd9c42f5ca9e5e1094c797a6c481ce51a2bced6b` |
| `c1-mw-kb-usbc` | 制造商 | Magewell KB `002020040`（USB-C 转接要求，无版本字段） | https://www.magewell.com/kb/detail/002020040/usb-capture | `c1-magewell/kb-002020040.html` | `e6b0fa22b12c1d2712225edaf964279f0f0490356f8c654e2f9334efcf35ac47` |
| `c1-mw-kb-multi` | 制造商 | Magewell KB `002020012`（单主机多采集棒独立主控要求，无版本字段） | https://www.magewell.com/kb/detail/002020012/usb-capture | `c1-magewell/kb-002020012.html` | `b7058ab63b50da875329e0ad3618497176938ba1c3007aaa8c3cdc4d0070e4ef` |
| `c1-mw-kb-blur` | 制造商 | Magewell KB `000050055`（1:1 无缩放与量化范围对齐，无版本字段） | https://www.magewell.com/kb/detail/000050055/usb-capture | `c1-magewell/kb-000050055.html` | `b7487fba16bdbcb6b0cc256b4b4b13a04452a274cce74b1586d87855314c6fa3` |
| `c1-mw-kb-edidrst` | 制造商 | Magewell KB `000030049`（重置 EDID，无版本字段） | https://www.magewell.com/kb/detail/000030049/usb-capture | `c1-magewell/kb-000030049.html` | `cd76f7e1d986dcb46abcefb12a70d31a306402bc5fc560478c90a7bedd5dae65` |
| `ch-markertek-mw` | 渠道 | Markertek Magewell `32060`（SKU `MGW-32060`，无版本字段） | https://www.markertek.com/product/mgw-32060/magewell-32060-usb-capture-hdmi-gen-2-dongle-1-channel-hd-capture-usb-3-0 | `channels/markertek-magewell-32060.html` | `a4de60ba3ddc382e950ab82eda23cacb0e283e8c98be02b9659ada34a51faddd` |
| `c2-ws-wiki` | 制造商 | Waveshare `HDMI_to_CSI_Adapter` Wiki（SKU `19137`，无版本字段） | https://www.waveshare.com/wiki/HDMI_to_CSI_Adapter | `c2-tc358743/waveshare-wiki.html` | `23247abc0dd67b8743d1d968d76303f56a0bf9d482541a0313e26ec3ee54216a` |
| `ch-ws-store` | 渠道 | Waveshare 官网商城 `19137`（无版本字段） | https://www.waveshare.com/hdmi-to-csi-adapter.htm | `channels/waveshare-19137.html` | `f98bc937b783bea884d495b12e951c69e71238df7152c1e0cb5bda788c727407` |
| `ch-ws-ship` | 渠道 | Waveshare 发货政策页（无版本字段） | https://www.waveshare.com/shipping | `channels/waveshare-shipping.html` | `8421a32e5dc4165afe049c771bb333b3468f2e7f3f1709896cf9741631513cda` |
| `c2-gw-wiki` | 制造商 | Geekworm `C790` Wiki（无版本字段） | https://wiki.geekworm.com/C790 | `c2-tc358743/geekworm-c790-wiki.html` | `1320782bc0ce0d637c41292dfd9ad7c4ad1b8212f04d66994e1bb9e124fb1533` |
| `ch-gw-store` | 渠道 | Geekworm 官网商城 `C790`（SKU `100337`，无版本字段） | https://geekworm.com/products/c790 | `channels/geekworm-c790.html` | `5561bba387673381c91026d35263324a694af4cd716ab4bbfb9c60b5d040e4c5` |
| `ch-pishop-pi4b` | 渠道 | PiShop.us Raspberry Pi 4B 2GB `SC0193`（无版本字段） | https://www.pishop.us/product/raspberry-pi-4-model-b-2gb/ | `channels/pishop-pi4b-2gb.html` | `549c0a839e0fcfaf66beb2f49b7383547eed6767112f9355647b589713932e3c` |
| `ch-pishop-pi5` | 渠道 | PiShop.us Raspberry Pi 5 4GB `82AK0510 / SC1111 / SC1431`（无版本字段） | https://www.pishop.us/product/raspberry-pi-5-4gb/ | `channels/pishop-pi5-4gb.html` | `5e4b9b98a47a5a7d04d6abf9b8a6fd09000241f5be394900cf02b3a066186794` |
| `ch-pishop-mhdmi` | 渠道 | PiShop.us Micro-HDMI to Standard HDMI 1 m `SC0546`（无版本字段） | https://www.pishop.us/product/micro-hdmi-to-standard-hdmi-a-m-1m-cable-black/ | `channels/pishop-micro-hdmi-1m.html` | `146c19ec5b480ae756bd2b3e95d532c7adf09a13aeb39af55e43a6724e0371b8` |
| `ch-pishop-ship` | 渠道 | PiShop.us Shipping & Returns Policy（无版本字段） | https://www.pishop.us/shipping/ | `channels/pishop-shipping.html` | `47bb035b90d6d94af8c59ccd01e52628bb330ca16a67c505ea980c38ecdbecd0` |
| `c2-tc-driver` | 参考（源码） | `raspberrypi/linux@ca2c39bc467c:drivers/media/i2c/tc358743.c` | https://raw.githubusercontent.com/raspberrypi/linux/ca2c39bc467c8206359cc8029119d3a75e642a53/drivers/media/i2c/tc358743.c | `c2-tc358743/tc358743.c` | `0d948dfc1759f82187cd018636b09720faa8bc51584a249429fe17bd4132c23d` |
| `c2-cfe-driver` | 参考（源码） | `raspberrypi/linux@ca2c39bc467c:drivers/media/platform/raspberrypi/rp1_cfe/cfe.c` | https://raw.githubusercontent.com/raspberrypi/linux/ca2c39bc467c8206359cc8029119d3a75e642a53/drivers/media/platform/raspberrypi/rp1_cfe/cfe.c | `c2-tc358743/cfe.c` | `44681fe11760290108e723b5c114a9fc665d58d462cb2ea35baa0e619a2443eb` |
| `c2-overlays-readme` | 参考（源码） | `raspberrypi/linux@ca2c39bc467c:arch/arm/boot/dts/overlays/README` | https://raw.githubusercontent.com/raspberrypi/linux/ca2c39bc467c8206359cc8029119d3a75e642a53/arch/arm/boot/dts/overlays/README | `c2-tc358743/overlays-README.txt` | `464231bf5dd93258b1f4c45334c5bd0434c06299caa8a141c0b620be9819e2e8` |
| `c2-ustreamer-lic` | 参考（源码） | `pikvm/ustreamer@d33ac57680:LICENSE`（`GPL-3.0`） | https://raw.githubusercontent.com/pikvm/ustreamer/d33ac57680ca6ede7e3a26ae01b4445d2d9a75d0/LICENSE | `c2-tc358743/ustreamer-LICENSE.txt` | `8ceb4b9ee5adedde47b31e975c1d90c73ad27b6b165a1dcd80c7c545eb65b903` |
| `c2-pikvm-v2` | 参考 | PiKVM V2 Handbook（无版本字段） | https://docs.pikvm.org/v2/ | `c2-tc358743/pikvm-v2.html` | `c14412cbbbae7824193de16d9a35c7205ae77e61fc35088eb0d230a0b04a2b69` |
| `c2-pikvm-edid` | 参考 | PiKVM EDID Handbook（无版本字段） | https://docs.pikvm.org/edid/ | `c2-tc358743/pikvm-edid.html` | `1077cafea522d69c6e0d282e4c167212b9ceadaec8109694b1ef54219b9cba49` |
| `c2-kernel-v4l2-buf` | 官方（内核文档） | Linux Kernel V4L2 Buffer API 文档（无版本字段） | https://docs.kernel.org/userspace-api/media/v4l/buffer.html | `c2-tc358743/kernel-v4l2-buffer.html` | `ee7968daee9011e6228f6cae91073ec0da85243283c3c1de0e6f3cb1561501f3` |
| `c2-v4l-crate` | 推理（crate） | crates.io `v4l`（`0.14.0`，`2023-05-12`，`MIT`） | https://crates.io/api/v1/crates/v4l | `c2-tc358743/crates-v4l.json` | `590193e2a2aa620331f81374114c4a1e7acac3f1c169ac473b9f232e42a7c00e` |
| `ch-elgato-cl4k` | 制造商 / 渠道 | Elgato Cam Link 4K 官方商品与规格页（SKU `10GAM9901`，无版本字段） | https://www.elgato.com/us/en/p/cam-link-4k | `channels/elgato-cam-link-4k.html` | `33a548c08ae389410f43e0123332f62486a652204c74308c67525dfa7ede14c6` |
| `c3-objc2-avf` | 推理（crate） | crates.io `objc2-av-foundation`（`0.3.2`，`2025-10-04`，`Zlib OR Apache-2.0 OR MIT`） | https://crates.io/api/v1/crates/objc2-av-foundation | `c3-elgato/crates-objc2-av-foundation.json` | `7d3c5be46221549493f97ba7140d533b8be634d092ee384f62c75cc6c76ba239` |
| `c3-nokhwa` | 推理（crate） | crates.io `nokhwa`（`0.10.11`，`2026-05-15`，`Apache-2.0`） | https://crates.io/api/v1/crates/nokhwa | `c3-elgato/crates-nokhwa.json` | `636d8987fe07df5ae75977bdde4c157755c212c2d15dd31248f7ec821537aeaf` |
| `c3-bmd-express` | 制造商（非候选简注） | Blackmagic Design UltraStudio Express Recorder 3G Tech Specs（`W-DLUS-17`，无版本字段） | https://www.blackmagicdesign.com/products/ultrastudio/techspecs/W-DLUS-17 | `c3-elgato/bmd-express-3g.html` | `49e8a7d3a7a8c244a55556809f5eef2b977ade28568a57a9d6f2d29fd49cf3d7` |
| `ch-markertek-bmd` | 渠道（非候选简注） | Markertek Blackmagic UltraStudio Express Recorder 3G（`BMD-ULSTEXPREC3G` / `BDLKULSDMAEXREC3G`，无版本字段） | https://www.markertek.com/product/bmd-ulstexprec3g/blackmagic-design-ultrastudio-express-recorder-3g-3g-sdi-hdmi-video-capture-usb4-thunderbolt-4-laptop-or-desktop | `channels/markertek-bmd-express-3g.html` | `b902cefd544b10456cb694674583c5be0027f1267b184bcd9fab704c2d5ca05f` |

---

## 未取得访问记录清单

以下资料在 `2026-12-21 LA / 2026-12-22 UTC` 核查时因 HTTP 403、SPA 入口或未取得可归档原件而未入出处表，按 R02、R06、R12 不作标称参数或渠道表依据，相应缺口已在正文标为“未知”：

1. **Toshiba `TC358743XBG` 官网门户（`c2-toshiba-tc`）**：`https://toshiba.semicon-storage.com/us/semiconductor/product/interface-bridges/bridge-ic-for-mobile/detail.TC358743XBG.html` 返回 **HTTP 403**（见 `MANIFEST.tsv`）。芯片级数据手册（如最大像素时钟、单线速率上限等）未取得，正文凡仅见于该门户的参数均记“未知”。
2. **B&H Photo Video 与 Adorama 的 Magewell `32060` 商品页**：访问返回 **HTTP 403**，未取得本地归档副本，不入 P25 渠道表（C1 渠道仅采已归档 HTTP 200 的 Markertek `ch-markertek-mw`）。
3. **DigiKey 与 Mouser 的 `SC0915` / `SC0917`（I1）与 `SC1176`（I3）商品页**：页面访问受限，仅见检索摘要，不入 P25 渠道表（I1/I3 渠道采已归档 HTTP 200 的 PiShop.us、Adafruit 与 The Pi Hut）。
4. **WCH `CH9329` 官网 SPA 下载页（`CH9329DS1_PDF.html`、`CH9329EVT_ZIP.html`）与压缩包内串口协议原件**：官网为动态 SPA 入口且评估包 ZIP 未下载解包，原厂协议检索摘要不作出处；CH9329 串口命令应答细节在正文中按 R02 标为“未知”。
5. **第三方 `CH9329 + CH340` 成品模块零售页（AliExpress 等）**：缺少原厂公开原理图与授权分销目录，检索摘要不入渠道表。
6. **Elgato Help Center 支持页、Magewell Blog 与 Apple Developer Documentation**：本次未抓取本地归档副本，不作为标称参数出处；C3 全部标称项严格限定于已归档的官方商品页 `ch-elgato-cl4k`。

---

## 补充一：注入器候选 Raspberry Pi Pico 2 H

- **性质**：`kyto/0.1/H01/T00` 批 2 的补充，按 [2026-12-22 的计划变更](../../progress/history/kyto/2026-12-22-h01-t00-pico2-plan-change.md)（`OD-M18`）另列 **1 个**注入器候选，编号 **I4**：Raspberry Pi Pico 2 H（订货号 `SC1632`，微控制器 `RP2350`）。它按与原候选相同的参数写齐，并与最接近的候选 I1（Pico H，`RP2040`）逐项对照，供 D5 选型 ADR 比较。采集设备（C1–C3）不动。本节只比较，不采购，不询价（R12，TS-11）；不含固件代码（R03）；[比较与起草建议](#补充一的比较与起草建议p28)是起草建议，不是决定。
- **与原提案的关系**：不改原提案的 YAML 头（`batch: 1`）、已有正文与[推荐默认](#推荐默认p28)。原文中需要更正或补充的几处写在[两值并存与更正](#补充一的两值并存与对原提案的更正)，不回改原文。
- **判据与读法**：任务行 `koine@f6b73558:plans/kyto-0.1.md:95` 的 D1–D3；开工记录冻结的 R01–R18 与 P01–P28 中属于注入器的 P01–P11、P19、P22–P28，照计划变更记录“会话推出”第 1、4 条改读。
- **基线与查询日期**：本仓库 `koine@f6b73558`，代码仓库 `kyto@fe075ccc`。新取的资料与渠道页面查询日期都是 `2026-12-22`（America/Los_Angeles 与 UTC 同日，`15:54–16:15 UTC`）；与 I1 共用的平台、标准与 `RP2040` 资料沿用原提案的副本。
- **写法**：同原提案“写法口径”（标称、参考（源码）、计算、推理、未知分列）。写“同 I1”的格，出处见原提案 I1 同编号一格，不重抄。
- **负责人的决定**：第 199 批（注入器一题自由作答）与第 200 批（澄清为 Pico 2 H × 2；所选不是推荐项）登为 `OD-M18`，原始回答与 SHA-256 见计划变更记录的“依据”。它定的是“先补比较，再写选型 ADR”；选定、数量与采购授权仍由 D5 选型 ADR 定。

### 补充一的一览

| 维度 | I4（Pico 2 H / RP2350） | I1（Pico H / RP2040，原提案） | 对本任务的影响 |
| --- | --- | --- | --- |
| 双板通用（P03）、速度（P04）、报告（P05）、控制链路（P07） | 全速 12 Mbps；8 字节启动键盘报告由固件发；`UART0` 经外置 USB-UART 接 Mac | 同左 | 无差别 |
| 报主机取走时刻（P06） | 硬件在主机 `ACK` 后置 `BUFF_STATUS`；另有 SOF 时间戳寄存器 | 硬件在主机 `ACK` 后置 `BUFF_STATUS` | 都能报；I4 多一个可选的校准手段 |
| 心跳中断释放全部键（P08） | 2 个定时器，看门狗最长约 16 s | 1 个定时器，看门狗装载值须加倍（`RP2040-E1`） | 都能做；I4 不需要加倍 |
| 隔断 VBUS 与 `D+` 上拉（P10） | `D1` 加剪断 `+5 V` 线；上拉在芯片内，由固件控制 | 同左 | 都要固件守住；I4 另有一处手册没写明，须实测 |
| 固件（P11） | 自写 Rust/MIT；控制器挂死的勘误 `RP2040-E15` 有硬件修复，但已发布的两个 crate 会关掉它，须写回一个寄存器 | 自写 Rust/MIT；`RP2040-E15` 没有硬件修复（已知触发条件不在本用途内） | I4 多一项固件工作，换来这项修复；不写回时与 I1 相同 |
| 引入微控制器（R03） | `RP2350` 为新引入 | `RP2040` 已由 `ADR-0100` 引入，注入器侧仍须明示 | I4 使 kyto 多维护一种微控制器 |
| 官方供货（P27） | 板：保证至少到 2040 年 1 月；芯片：未知 | 板：保证至少到 2028 年 1 月；芯片：预期至少生产到 2041 年 1 月（不是承诺） | I4 的板级承诺更长 |
| 渠道（P25） | 查到带排针版的 2 家美国渠道均缺货，2 家英国渠道有货；`USD 6.00–7.50`、`GBP 5.70–5.80` | PiShop.us 有货（`376`）；`USD 5.00` | I1 现在更容易买到 |

### 补充一 D1：逐项参数（P01–P11）

| 编号 | 标称（制造商、官方或标准） | 出处 | 计算、参考（源码）或推理（不进标称列） |
| --- | --- | --- | --- |
| P01 | 制造商：Raspberry Pi Ltd；开发板：Raspberry Pi Pico 2 带排针版，订货号 `SC1632`（无排针版为 `SC1631`）；主控 `RP2350A`（QFN-60，30 个 GPIO），板上 4 MB QSPI flash（Winbond `W25Q32RV`）；micro-USB B 口、40 脚、3 针 SWD 口 | `i4-pico2-ds` §1 p.3–5、App. A.2 表 3 p.19；`i4-rp2350-ds` §1 表 1 p.13 | “Pico 2 H”是本仓库沿用 Pico H 的叫法，手册与渠道页写 “with header(s)” |
| P02 | `Raspberry Pi Pico 2 Datasheet`（Release 5，Build date `03/07/2026`，Build version `d4e0f1799616`）；`RP2350 Datasheet`（Release 9，Build date `19/11/2026`，Build version `f6dffdf503a8`） | 两份手册的版权页 p.1；链接与 SHA-256 见[补充一的出处](#补充一的出处) | crate 的版本与许可见 P11、P24 |
| P03 | 全速 USB 设备，接 Pi 5 与 CM5IO 上 RP1 的 USB 3.0 Type-A 主机口，两板通用；不接 CM5IO `J11` | `i4-rp2350-ds` §12.7.1 p.1058；平台一侧同 I1 | 与 I1 走同一条 RP1 xHCI 与启动键盘驱动路径（推理） |
| P04 | USB 2.0 兼容全速设备（**Full Speed 12 Mbps**）；板上两只 27 Ω 串联电阻，引到 micro-USB 口 | `i4-rp2350-ds` §12.7.1.1.1 p.1058；`i4-pico2-ds` §5.7 p.18 | 轮询周期同 I1，最小 `1 ms` |
| P05 | 支持中断端点，每个缓冲区至多 64 字节，容得下启动协议键盘的 8 字节报告；报告内容与“只表达按住时长”由固件实现（R04） | `i4-rp2350-ds` §12.7.1.1.1 p.1058、§12.7.3.7 p.1062、表 1304 p.1064；`usb-hid-1.11` 附录 B.1；`usb-hut` §10 | 参考（源码）：`embassy-usb` `0.6.0` 与 `0.7.0` 的 HID 默认拒绝主机的 `SET_PROTOCOL(Boot)`（`i4-embassy-usb-060:src/class/hid.rs:452–459`），固件须自己接受；RP235x 键盘示例的 `poll_ms` 为 `60`，须改为 `1`（`i4-embassy-ex-hid:72`）。两条都与芯片无关，I1 同样要做 |
| P06 | **硬件支持**：Device IN 传输收到主机 `ACK` 后进入 status phase，置 `BUFF_STATUS`，可触发中断；另有 `SOF_TIMESTAMP_RAW` 与 `SOF_TIMESTAMP_LAST`（48 MHz、21 位，仅设备模式） | `i4-rp2350-ds` §12.7.3.8.2 p.1066、§12.7.5 p.1074、p.1079、p.1092 | 寄存器一览（p.1073–1074）中没有锁存“缓冲区完成时刻”的寄存器（归纳）。与 I1 相同：`write()` 返回早于主机取走，固件须等完成事件再回传（参考（源码）：`i1-embassy-rp-usb:613–651`，与已发布 `embassy-rp` `0.10.0` 的 `src/usb.rs` 逐字节相同）。SOF 时间戳可用来核对完成事件相对 1 ms 帧的位置（推理）。勘误 `RP2350-E12` 的受影响信号表中没有 `BUFF_STATUS`（p.1366–1367） |
| P07 | 2 路 PL011（r1p5）UART，发送 FIFO 32×8，接收 FIFO 32×12；`GPIO0` 可作 `UART0` TX。官方的 Debug Probe 提供 3.3 V 的 USB-UART 与 SWD，主机平台写明含 Mac | `i4-rp2350-ds` §12.1 p.871、表 677 p.540；`i4-debug-brief` p.2–3 | 板上没有 USB-UART 桥（读图：原理图 p.20 只有 `U1`–`U3`），须外置，同 I1 |
| P08 | 2 个系统定时器（`TIMER0`、`TIMER1`），各 64 位、1 µs 计数、4 个 alarm；看门狗装载值至多 `0xffffff`，约 16 s。看门狗在调试时默认暂停（3 个暂停位复位为 1） | `i4-rp2350-ds` §12.8.1 p.1094、§12.9.1 p.1105、§12.9.7 p.1108 | 心跳超时后释放全部键由固件实现，次序为：提交全零报告，等这份报告自己的完成事件或到达上限，再关 `D+` 上拉。上限从判定心跳超时起算，包括等待提交的时间：上一份报告没有被取走时，提交会一直等（参考（源码）：`i1-embassy-rp-usb:621–630`）；上一份报告的完成事件不算释放。到上限仍没有取走的，回执记为“释放未确认”，这时靠被测系统处理断开（推理；I1 同样要这样做，原提案没有写次序）。看门狗的 3 个暂停位在正式运行时清掉，否则内核处于调试状态或调试口访问总线时，看门狗会暂停；I1 同（`i1-rp2040-ds` p.523）。看门狗装载值不必加倍（参考（源码）：`i4-embassy-rp-wdt:111–118`）。看门狗复位哪些部件由选择寄存器定，复位值全为 0，见[断电零外压](#补充一的断电零外压要求) |
| P09 | 供电：`VBUS`（Pin 40，5 V ± 10%）经 `D1` 到 `VSYS`，或直接供 `VSYS`（Pin 39，`1.8–5.5 V`）；`RT6150` 产生 3.3 V，`3V3` 脚建议负载 `< 300 mA`。**HID 注入工况的电流：未知**（手册未测）。最接近的已测工况（5 V VBUS，典型值）：`hello_usb` `12.74 mA`（63.7 mW）；USB 引导空闲 `5.47 mA`、引导峰值 `14.26 mA` | `i4-pico2-ds` §3.1 p.8–9、§3.3 p.12、§4.1.2 表 2 p.13、§5.4–§5.5 p.15 | 同 I1：由 Mac 一侧给 `VSYS` 供电并断开被测板 `+5 V`，被测板的 USB 供电消耗接近 `0 mA`（推理） |
| P10 | **支持（板上二极管加剪断 `+5 V` 线）**：肖特基二极管 `D1` 只让 `VBUS` 流向 `VSYS`；板上没有 VBUS 开关（读图，p.20）。`GPIO0–25` 与调试脚在芯片断电时可以安全加电压，`GPIO26–29` 不可。`D+` 上拉在芯片内，`SIE_CTRL.PULLUP_EN` 复位值为 0（关），使能后为 `0.873–1.548 kΩ` 或 `1.398–3.063 kΩ`。没有 VBUS 时可用 `USB_PWR` 的覆盖位强制检测 | `i4-pico2-ds` §5.2 p.14、§5.4–§5.5 p.15–16、App. B p.20；`i4-rp2350-ds` §12.7.3.10 p.1069、`SIE_CTRL` p.1077、`USB_PWR` p.1085、表 1684 p.1337 | 上拉的阻值范围与 `RP2040` 相同（`i1-rp2040-ds` p.593）。手册没有给 `D1` 的反向漏电，`VBUS` 残压须实测。固件要守的条件见[断电零外压](#补充一的断电零外压要求) |
| P11 | **需要固件**。微控制器 `Raspberry Pi Ltd RP2350`，手册见 P02。编程与恢复：按住 `BOOTSEL` 上电，由 ROM 的 USB 引导程序接收 UF2 或 PICOBOOT；3 针 SWD。引导程序在 ROM 中，不会被误覆盖 | `i4-pico2-ds` §5.1 p.14、§5.8 p.18；`i4-rp2350-ds` §4.1 p.311；R03 | 由 `kyto` 自写 Rust/MIT 固件（`ADR-0039` 决策 7）。推理（crate）：`embassy-rp` `0.10.0` 以 feature `rp235xa` 支持本芯片，目标 `thumbv8m.main-none-eabihf`（rustc Tier 2，`i4-rust-thumbv8m`），配 `embassy-usb` `0.6.0`；另一条路线是 `rp235x-hal` `0.4.0`。**关键源码陷阱**见下一节 |

### 补充一的固件陷阱：LINESTATE_TUNING

- **手册的要求**：`RP2350` 的 USB 控制器兼容 `RP2040` 的软件，只有一处例外，即启动与掉电之后须清 `MAIN_CTRL.PHY_ISO`；另外“Software should not clear this register”，指 `LINESTATE_TUNING`（`i4-rp2350-ds` §12.7.2 p.1059）。这个寄存器的第 3–7 位复位值为 1，各打开一项修复，其中 `SIE_RX_BITSTUFF_FIX` 修的是 `RP2040-E15`（设备控制器在 IN 传输中因总线错误挂死；p.1060、p.1087）。
- **已发布的 crate 会清掉它**（参考（源码））：`embassy-rp` `0.10.0` 建立 USB 驱动时把 `0x00–0x98` 的寄存器逐字写 0（`i4-embassy-rp-crate:src/usb.rs:117–121`），`rp235x-hal` `0.4.0` 也是（`i4-rp235x-hal-crate:src/usb.rs:365–368`），两者都没有写回。`embassy` 主分支已改为复位外设并在注释中写明原因（`i4-embassy-rp-main:563–569`），截至查询日还没有发布。
- **后果与处置**（推理）：修复被关掉之后，`RP2040-E15` 一类的挂死可能重新出现；一旦挂死，全零的释放报告也发不出去。手册记载的已知触发条件是 Pi 4 的 VL805 集线器加超过 50 字节的批量 IN 端点（`i1-rp2040-ds` p.607–608），本任务是 RP1 上 8 字节的中断 IN 端点，不在其中，所以是要堵上的隐患，不是已知故障。处置二选一：在清零之后、打开上拉之前把该寄存器写回复位值（`embassy-rp` 即 `Driver::new()` 之后、`Builder::build()` 之前），或钉住主分支的提交（这时 `rp-pac` 也是 git 依赖，`i4-embassy-rp-cargo:199`）。选哪一个由独立的固件 ADR 定。
- **与 I1 相比**：`RP2040` 的手册中没有这个寄存器，I1 没有这项工作；但 `RP2040-E15` 影响 `RP2040` 的 B0、B1 与 B2，只有软件规避，没有硬件修复（`i1-rp2040-ds` p.607–608）。所以就这一项，I4 不写回时只是退回 I1 的状态，写回之后优于 I1；两者都要防控制器挂死，见 [P22](#补充一-d2工具抽象与工程边界p19p22p24)。

### 补充一的断电零外压要求

CM5 断电时任何引脚不得有外部电压（`cm5-ds` §4.2.1）。剪断 `+5 V` 线之后，USB 一侧剩下的主要来源是注入器的 `D+` 上拉。下列条件写给以后的固件 ADR 与 0.2 的自检；前 5 条 I1 同样适用，原提案的 P10 已写第 1 条的主要部分（没有写心跳超时时的次序）与 `Bus::disable()` 为空，其余是新写的：

| 条件 | 依据 | 只对 I4 |
| --- | --- | --- |
| 1. 上电与看门狗复位之后，`D+` 上拉保持关闭；只在确认被测板上电后打开，断电前关闭；心跳超时后先照 P08 的次序释放按键，再关闭 | `PULLUP_EN` 复位为 0（`i4-rp2350-ds` p.1077）；`embassy-rp` 在 `start()` 中无条件打开，`Bus::disable()` 为空（`i1-embassy-rp-usb:345–348`、`:501–503`） | 否 |
| 2. 固件不能靠库来关上拉：`Builder::build()` 时就已打开，`UsbDevice::disable()` 只调用空的 `Bus::disable()`；须直接写 `SIE_CTRL`，或复位外设（I4 上复位外设另见第 6 条） | 参考（源码）：`i4-embassy-usb-060:src/lib.rs:228`、`:299–301`；`i4-embassy-usb-070:src/device/builder.rs:453` | 否 |
| 3. 由 Mac 按电源状态命令开关上拉：剪断 VBUS 之后，固件分不清“断开”与“挂起”，看不到被测板掉电。Mac 收到“上拉已关”的回执后才断被测板的电；没有回执时，先切断注入器的供电，或等它复位并回报上拉已关，再断被测板的电。I4 复位之后，须 `PHY_ISO` 已清、`PULLUP_EN` 为 0 才可回报已关，见第 6 条 | `i4-rp2350-ds` §12.7.3.8.4 p.1067。固件死锁时，上拉在看门狗复位之前一直开着，装载值至多：I4 约 16 s（p.1108），I1 约 8 s（计算，`i1-rp2040-ds` p.523） | 否 |
| 4. 看门狗复位须包含 USB 控制器：选择寄存器复位值全为 0，不配置就不会关掉上拉（I4 上另见第 6 条） | `i4-rp2350-ds` `PSM` p.456、`RESETS` p.460；`i1-rp2040-ds` `RESETS` p.173。`embassy-rp` `0.10.0` 的看门狗启动时会选上 `RESETS`（`i4-embassy-rp-crate:src/watchdog.rs:74–79`） | 否 |
| 5. 首次烧录与重刷时不接被测板：flash 中没有有效映像，或按住 `BOOTSEL` 时，ROM 引导程序会作为 USB 设备枚举，上拉不受固件控制（推理） | `i4-rp2350-ds` §5.2.2 p.339–340；`i1-rp2040-ds` §2.8.1 p.131 | 否 |
| 6. 实测看门狗复位、以及经 `RESETS` 复位 USB 控制器之后，到固件清 `PHY_ISO` 为止的 `D+`：上拉原来开着时，会不会一直保持，手册没有写明（**未知**） | USB PHY 有隔离锁存，`PHY_ISO` 复位为 1（隔离），须由软件清除（`i4-rp2350-ds` §12.7.2 p.1059、p.1075）。GPIO 焊盘的同类锁存只由上电、欠压、`RUN` 拉低与两种调试复位来复位，看门狗与 `RESETS` 不在其中；已经隔离的焊盘经 `RESETS` 复位仍保持原状，没有隔离的回到复位状态，隔离位本身不随 `RESETS` 复位（§9.3 p.540、§9.7 p.544–545）。USB PHY 的 `PHY_ISO` 是否同 GPIO 的隔离位一样不随 `RESETS` 复位，手册没有写；若随之回到 1，是上拉先关，还是隔离先生效而锁住上拉，也没有写 | **是** |

第 6 条不能从资料补齐，归 0.2 第二段的自检（原提案 P23 已要求同步核对 `D+` 残压），按复位来源分别测：上电、`RUN`、看门狗、`RESETS`。处置（推理）：

- 可以预期的复位：先写 `SIE_CTRL` 关上拉，再复位；
- 固件死锁引起的看门狗复位来不及先关上拉：固件一启动就经 `RESETS` 解除 USB 控制器的复位，并在 `PULLUP_EN` 为 0 时清 `PHY_ISO`，不等被测板上电，也不等建立 USB 驱动（`embassy-rp` 到 `Driver::new()` 才清它，`i4-embassy-rp-crate:src/usb.rs:117–121`）；
- 实测仍不合要求时，外加隔离。

### 补充一的芯片步进与勘误

官方原理图写的是 `RP2350A0A2`（`i4-pico2-ds` App. B 图 11 p.20，读图），即 A2 步进；Adafruit 的 `6328` 页面也写随 A2 供货，但那段话自注 2024-09-09（`ch-adafruit-pico2h`，渠道参考）。现在市售的 `SC1632` 是否已换 A3 或 A4**未知**，到货后看封装印字，或读 `CHIP_ID.REVISION` 加 bootrom 版本字节（偏移 `0x13`）：A3 与 A4 的 `CHIP_ID.REVISION` 都是 `0x3`，要靠后者区分（`i4-rp2350-ds` §14.4 p.1328、App. C p.1349–1350）。与本用途有关的勘误（均见 `i4-rp2350-ds` App. D）：

| 勘误 | 受影响步进 | 对注入器的影响与处置 |
| --- | --- | --- |
| `RP2350-E12`：USB 状态信号同步不足（p.1366–1367） | A2、A3、A4 | 使用 USB 时 `clk_sys` 须比 `clk_usb`（48 MHz）快至少 10%，由固件的时钟设置满足。A2 的 ROM 引导程序在极端条件下可能不可靠，备一条 SWD 恢复路径。**I1 有同一条勘误** `RP2040-E16`（B0–B2，规避相同，ROM 引导程序也没有修复，`i1-rp2040-ds` p.608） |
| `RP2350-E9`：GPIO 输入漏电，典型约 120 µA（p.1358–1359） | A2 | 不影响 USB 引脚。`GPIO24`（VBUS 检测）的外部下拉 `R1` 为 10 kΩ（读图，`i4-pico2-ds` p.20），超过规避所需的 8.2 kΩ，A2 上不宜长开它的输入，本用途也用不到它。`GPIO1`（UART RX）接着适配器时由适配器驱动，不受影响；没接时开内部上拉 |
| `RP2350-E10`：有分区表时 UF2 拖放失败（p.1351） | A2 | 不用分区表即不触发 |
| `RP2350-E19`：`FRCE_OFF` 中某些位置位时，重启会挂起（p.1353） | A2 | 固件不置这些位即不触发，看门狗复位照常可用 |

`E16`、`E20`、`E21` 涉及 OTP 数据与物理攻击；本用途不写 OTP、不启用安全启动，不受影响（推理）。

### 补充一 D2：工具抽象与工程边界（P19、P22–P24）

- **P19（工具抽象）**：`press`、`release`、`hold`、`release_all`、`sent_at` 与 `polled_at` 六项的对应关系与 I1 逐格相同，见[注入器与工具抽象对应](#注入器与工具抽象对应p19)的 I1 一列；`polled_at` 为 `Some(Nanos)`，由完成事件触发、经 `UART0` 回传、按 Mac 的 `Clock` 记录。选 I4 不改 `kyto/0.1/H01/T01` 的设备抽象。
- **P22（两类负例）**：“控制链路断开”“未枚举”与“报告未被主机取走”的区分同 I1，“帧未变化”属采集设备，不变。下面两种情形会把实验台故障误记成被测对象的 `FAIL`，**I1 与 I4 都要防**，原提案没有写（推理）：
  - **没有枚举，但原因在实验台**：上拉由 Mac 的命令打开，看门狗复位之后保持关闭，所以注入器重启、心跳超时或漏发命令都表现为“未枚举”；控制器在枚举阶段挂死、线没有接好、I4 的 `PHY_ISO` 没有清，现象也一样。回执须带上拉状态、复位原因与启动计数。同时满足下面四条而仍没有枚举，才算被测对象的“未枚举”，其余报实验台故障：上拉已经打开（I4 另须 `PHY_ISO` 已清）；这次打开上拉以来注入器没有重启；控制器没有判为挂死；线缆与接线已通过自检（怎样自检归 0.2）。`SIE_STATUS.BUS_RESET`（`i4-rp2350-ds` p.1078；`i1-rp2040-ds` p.391）记录收到过总线复位，可作主机看到了设备的旁证。
  - **注入器自己的 USB 控制器挂死**：现象是没有枚举，或“完成事件不来”。I4 保留 `LINESTATE_TUNING` 的复位值，并可启用设备状态机看门狗 `DEV_SM_WATCHDOG`，它触发时有标志与中断（`i4-rp2350-ds` p.1060、p.1094）；它只看设备状态机有没有停在非空闲状态，没有触发不能证明没有挂死，所以 I4 也要保留固件超时。`RP2040` 没有这个看门狗，I1 只能靠固件超时等间接判断。怎样与“主机没有取走”分开，由固件 ADR 定。判为挂死时报实验台故障，并关上拉；已按下的键这时靠被测系统处理断开来释放，回执同 P08 记为“释放未确认”。
- **P23（两板接法）**：同 I1，只接 RP1 的 USB 3.0 Type-A 口，不接 CM5IO `J11`；两板用同一条去 VBUS 的 micro-USB 线。Pico 2 H 与 Pico H 的 `VBUS`、`VSYS` 都是 Pin 40、Pin 39，`UART0` 都在 `GPIO0`、`GPIO1`（`i4-pico2-ds` p.8、p.13；`i1-pico-ds` §2.1 p.7），`bench/` 的接线不因选哪一块而变。
- **P24（许可与固件写入）**：

| 项 | 许可 | 出处 |
| --- | --- | --- |
| `kyto` 自写固件 | `MIT` | `ADR-0036` 决策 10 |
| `embassy-rp` `0.10.0`、`embassy-usb` `0.6.0`、`usbd-hid` `0.10.2`、`rp235x-hal` `0.4.0` | `MIT OR Apache-2.0`（推理） | `i4-crates-rp`、`i4-embassy-usb-060`、`i1-usbd-hid`、`i4-rp235x-hal-crate` |
| `picotool`（只在主机上运行，不并入固件） | BSD 三条款文本；它的依赖未核对（**未知**） | `i4-picotool-lic` |
| UF2 格式说明与工具 | `MIT` | `i4-uf2-readme:336–338` |

  没有 GPL 代码进入 `kyto`。选 I4 时由 D5 选型 ADR 引入 `RP2350`（注入器侧），写固件之前另立独立的固件 ADR（`ADR-0039` 决策 7）；固件写入按 `DB37` 以版本一次授权。`RP2350` 比 `RP2040` 多出 8 kB 一次性写入的 OTP，安全启动与关闭引导接口的标志都写在这里（`i4-rp2350-ds` §1 p.13、§5.2.2 p.340、§13 p.1184），写入不可逆（“irreversibly programmed”，§13 p.1180）；建议 D5 写明 `DB37` 的一次授权只含 flash 映像，不含写 OTP。

### 补充一 D3：渠道与到位条件（P25–P27）

#### 补充一的渠道（P25）

声明同原提案的 P25：查询日期 `2026-12-22`，只作比较输入，不作承诺；单价未含运费。

| 组件与料号 | 公开渠道 | 标称交期 | MOQ | 单价 | 库存状态 | 出处 ID |
| --- | --- | --- | --- | --- | --- | --- |
| Pico 2 带排针（`SC1632`） | PiShop.us（页题写 Official Reseller） | 有货订单当日或次工作日发；USPS Priority 2–4 工作日；补货日期未知 | 未知 | `USD 6.00` | **缺货** | `ch-pishop-pico2h`、`ch-pishop-ship` |
| Pico 2 带排针（Adafruit `6328`，页面未写 `SC1632`） | Adafruit | 有货订单通常 1–2 个工作日内发；补货日期未知 | 未知 | `USD 7.50` | **缺货** | `ch-adafruit-pico2h`、`ch-adafruit-ship` |
| Pico 2 带排针（`SC1632`） | The Pi Hut（页面标 Approved Reseller） | 工作日英国时间 14:00 前下单力争当日发 | 未知（页默认 1） | `GBP 5.80`（含英国 VAT） | **有货**（数量未载明） | `ch-pihut-pico2h`、`ch-pihut-delivery` |
| Pico 2 带排针（`SC1632`） | Pimoroni（页面标 Approved Reseller） | 工作日英国时间 14:00 前下单力争当日发 | 未知（页默认 1） | `GBP 5.70`（含英国 VAT；不含为 `GBP 4.75`） | **有货**（数量未载明） | `ch-pimoroni-pico2h`、`ch-pimoroni-ship` |
| 配套：Raspberry Pi Debug Probe（`SC0889`，USB-UART 加 SWD，没有 5 V 脚） | PiShop.us | 同本表 PiShop.us 一行 | 未知 | `USD 12.00` | **有货**（`124`） | `ch-pishop-probe`、`ch-pishop-ship` |
| 配套：Raspberry Pi Debug Probe（Adafruit `5699`） | Adafruit | 同本表 Adafruit `6328` 一行 | 未知 | `USD 12.00` | **有货** | `ch-adafruit-probe`、`ch-adafruit-ship` |
| 配套：USB 转 TTL 串口线（Adafruit `954`，信号 3.3 V，带 5 V 500 mA 供电线） | Adafruit | 同本表 Adafruit `6328` 一行 | 未知 | `USD 9.95` | **有货** | `ch-adafruit-954`、`ch-adafruit-ship` |

制造商建议零售价 `USD 6.00`，不含税，最小订量 `1+ pcs / Bulk`（`i4-pico2-ds` App. A.2 表 3 p.19）。

#### 补充一的到位条件（P26）

1. **建议数量**：单实验台 2 块 `SC1632`（按建议零售价合计 `USD 12.00`，计算），1 块在用，1 块用于固件开发与冷备，理由同原提案的 I1。第二实例仍按 TS-11 另行授权。
2. **配套**：
   - 去 VBUS 的 micro-USB 转 Type-A 数据线 1–2 条，同 I1，设计归 0.2 `bench/`。
   - USB-UART 与 SWD：建议 1 个 Debug Probe，同时提供 `UART0` 链路与 A2 步进上较稳妥的恢复路径（只是建议；没有它也能经 USB 引导程序烧录）。随附的线有 3 针 JST 对 JST 与 JST 转 0.1 英寸母头、公头三种（`i4-debug-brief` p.3）；带排针版预焊了 3 针 JST-SH 调试座（`ch-pimoroni-pico2h`，渠道参考）。
   - `VSYS` 的 5 V 供电：Debug Probe 没有 5 V 脚（`i4-debug-conn` p.1），须另有来源，例如带 5 V 线的串口线，或独立的 5 V 馈线。5 V 只接 Pin 39（`VSYS`），不接 Pin 40（`VBUS`）：接错时若线缆的 `+5 V` 没有剪断，会直接给断电的被测板供电。`D1` 只挡 `VSYS` 流向 `VBUS`，不挡反方向：`+5 V` 没有剪断的 USB 线（例如接 Mac 烧录时）不与 `VSYS` 的 5 V 同时接，要同时接就照手册在 `VSYS` 的馈线上再串一只肖特基二极管（`i4-pico2-ds` §5.5 p.16）。5 V 的回线与 Debug Probe 的地都接板上的 `GND`。这几点 I1 同样适用。
   - 既有实验台的串口适配器能不能复用，由 0.2 核对，同原提案。
3. **采购授权**：同原提案。本节不触发采购；由负责人在 D5 选型 ADR 中写明是否授权与数量，授权的设备登记进[样件登记](../../progress/projects/kyto-0.1.md#样件登记)。
4. **开箱核对**：
   - 型号：包装订货号 `SC1632`，芯片印字以 `RP2350A` 开头；记下印字中的步进。不要与 Pico H（`SC0917`）混放，两者板子尺寸与脚数相同；
   - 数量与外观：同原提案的 I1；
   - 随附资料：存档对应 `i4-pico2-ds` Release 5；
   - `DB37`：到货不烧录，等固件 ADR 合入后按版本授权；首次上电与烧录时不接被测板。

#### 补充一的停产、限购与运输（P27）

- **供货承诺**：官方保证 Pico 2 至少供应到 **2040 年 1 月**（`i4-pico2-ds` App. A p.19），Pico 为 2028 年 1 月（`i1-pico-ds` App. A p.24）。Debug Probe 至少生产到 2028 年 1 月（`i4-debug-brief` p.3）。芯片一级，`RP2040` 预期至少生产到 2041 年 1 月（`i1-rp2040-ds` App. C p.610，预期，不是承诺），`RP2350` 手册中没有找到生产年限（**未知**）。
- **限购**：所查页面没有写购买上限（**未知**）。
- **运输**：PiShop.us 只发美国境内（`ch-pishop-ship`）。The Pi Hut 发国际订单，发往美国的标称时间为 Royal Mail Tracked 5–7 个工作日、DHL Express 2–3 个工作日（自发货起），运费在结账时计算，发往美国与欧盟的关税与税费在结账时付清（`ch-pihut-delivery`）。Pimoroni 发往美国的标称时间为 DHL Express 与 UPS Saver 1–3 个工作日、Royal Mail International Tracked 5–7 个工作日，进口税费都已预付（`ch-pimoroni-ship`；页面按目的地显示，取自归档页内嵌的数据，数据注明更新于 2026-11-18）；归档数据没有运费金额。

### 补充一的比较与起草建议（P28）

**以下是起草建议，供 D5 取舍，不是决定。** 原提案的推荐默认（I1，Pico H × 2）照原样保留。

- **核对的结论**：I4 满足 P03–P11 与 D2 的要求，只有复位时的 `D+`（[断电零外压](#补充一的断电零外压要求)第 6 条）要实测才能下结论；没有发现使它不能用作注入器的事实。对本任务要的能力（取走时刻、心跳释放、VBUS 隔断、两类负例），I4 与 I1 等价，两者的脚位与接线也相同。
- **I4 较好的地方**：板级供货承诺长 12 年；控制器挂死的 `RP2040-E15` 有硬件修复（以保留 `LINESTATE_TUNING` 为前提），另有 `DEV_SM_WATCHDOG`；多一个定时器与 SOF 时间戳；看门狗装载值不必加倍。手册写 “RP2350 fixes all RP2040 USB errata”（`i4-rp2350-ds` p.1059），但 `RP2040-E16` 以 `RP2350-E12` 延续，两者规避相同，不算 I4 的长处。
- **I4 的代价**：固件多一项工作（保留 `LINESTATE_TUNING`）；多一项实测（复位时的 `D+`）；kyto 多引入一种微控制器，注入器与横握键盘（`RP2040`）不再共用同一个编译目标；所查美国渠道缺货，从英国买要加国际运费、税费与运输时间。
- **起草建议**：只按比较结果看，两者能力等价，I1 现货更好、代价更少，原推荐 I1 仍成立。建议 D5 选定 **I4，2 块**，依据是负责人已表示要 Pico 2 H（`OD-M18`），而核对没有发现阻断的事实；这不是本节独立得出的推荐。选型 ADR 中写明：
  1. 引入微控制器 `RP2350`（注入器侧），固件 ADR 另立；
  2. 固件须保留 `LINESTATE_TUNING` 的复位值，用已发布的 crate 时写回；
  3. [断电零外压](#补充一的断电零外压要求)六条作为固件 ADR 与 0.2 自检的输入；
  4. `DB37` 的一次授权只含 flash 映像，不含写 OTP；
  5. 不限定芯片步进，到货登记步进，A2 按上文的勘误表处置；
  6. 是否授权采购（TS-11）：2 块 `SC1632` 的授权与数量，渠道（从有货的英国渠道买，或等美国渠道补货），以及配套件（去 VBUS 线、USB-UART、5 V 供电）是否一并授权。
- **改选的条件**：0.2 开工前仍买不到 `SC1632`，或复位时的 `D+` 实测不合断电零外压又不愿外加隔离，改选 I1（Pico H `SC0917`）。接线不变，固件改编译目标与芯片相关的初始化；改选须另写 ADR。也可以改用无排针的 `SC1631` 自焊排针，这时不换微控制器，但仍不在本节候选之内，由负责人定。
- **受影响的判据与下游任务**：同原提案 I1 的一条；另加 D5 须引入 `RP2350`，L2–L6 的措辞按 `RP2350` 写。

### 补充一的两值并存与对原提案的更正

1. **更正：crate 的配对。** 原提案（P02、P05、P11、P24）把 `embassy-rp` `0.10.0` 与 `embassy-usb` `0.7.0` 并列为 I1 的生态 crate，这两个版本不能一起用：前者要 `embassy-usb-driver` `^0.2.0`（`i4-crates-rp-deps`），后者要 `^0.3.0`（`i4-crates-usb070-deps`）。与 `0.10.0` 配对的是 `embassy-usb` `0.6.0`（`^0.2.0`，`i4-crates-usb060-deps`），它已有启动键盘的子类与协议常量，但没有原提案 P05 所引的 `KeyboardReport`（出自主分支的 `boot.rs`），报告结构用 `usbd-hid`。`0.7.0` 要配 `embassy` 主分支上还没有发布的 `embassy-rp`。I1 与 I4 都受影响，不影响候选的取舍；版本由固件 ADR 定。
2. **`SC1632` 的名称**：Pico 2 手册的订货表把 `SC1632` 印作 “Raspberry Pi Pico with headers”，少了 “2”（`i4-pico2-ds` 表 3 p.19）；同一行的 EAN `5056561803968` 在 Pimoroni 页面上对应 Pico 2 带排针版（`ch-pimoroni-pico2h`）。
3. **USB 版本的写法**：Pico 2 手册写 “USB1.1”（p.4、p.18），`RP2350` 手册写 “USB 2.0-compatible Full Speed”（p.1058），同一份手册的 p.13 又写 “USB 1.1 controller and PHY”；速率都是 12 Mbps。
4. **`D+` 上拉的阻值**：原提案写 1.5 kΩ；两份芯片手册给的是两档范围 `0.873–1.548 kΩ` 与 `1.398–3.063 kΩ`（`i4-rp2350-ds` p.1337；`i1-rp2040-ds` p.593）。
5. **补充：I1 的两条 USB 勘误。** 原提案的 I1 只写了 `RP2040-E1` 与 `RP2040-E5`，没有写 `RP2040-E15`（总线错误使设备控制器挂死）与 `RP2040-E16`（USB 状态信号同步不足），两条都影响 B0、B1 与 B2，没有硬件修复（`i1-rp2040-ds` p.607–608）。E15 的已知触发条件不在本用途内，处置见 [P22](#补充一-d2工具抽象与工程边界p19p22p24)；E16 要求 `clk_sys` 比 `clk_usb` 快至少 10%，由时钟设置满足。不改变原提案的推荐默认。
6. **补充：I1 的释放次序与“未枚举”的判定。** 原提案的 P10 要求心跳超时后上拉关闭，没有写要先释放按键；P22 的 I1 一行把“未枚举”直接列为判 `FAIL`。这两处 I1 也照本补充的 P08（[逐项参数](#补充一-d1逐项参数p01p11)）与 [P22](#补充一-d2工具抽象与工程边界p19p22p24) 读。

### 补充一的出处

本地副本存工件目录 `kyto/0.1-line/h01-t00/research-pico2-20261222/`，不入库、不执行；取页时间与 HTTP 状态见各子目录的 `MANIFEST.tsv`（`ch-adafruit-954` 见 `channels/check-dl/fetchlog.txt`），本节所引各份都是 200。渠道页面都没有版本字段；`ch-pishop-ship` 沿用原提案出处表的一份。`RP2350` 与 Pico 2 两份手册的 PDF 页 = 印页 + 1。`.crate` 的行号指包内文件。

| 出处 ID | 类别 | 文档 / 页面与版本 | 链接 | 本地副本 | SHA-256 |
| --- | --- | --- | --- | --- | --- |
| `i4-pico2-ds` | 制造商 | Raspberry Pi Pico 2 Datasheet，Release 5（`03/07/2026`，`d4e0f1799616`，24 页） | https://datasheets.raspberrypi.com/pico/pico-2-datasheet.pdf | `chip/dl/pico-2-datasheet.pdf` | `cbcfaf881018c686495a2e53c7bd281e7e0a8217d79447d73eda7c8f74b7f675` |
| `i4-rp2350-ds` | 制造商 | RP2350 Datasheet，Release 9（`19/11/2026`，`f6dffdf503a8`，1371 页） | https://datasheets.raspberrypi.com/rp2350/rp2350-datasheet.pdf | `chip/dl/rp2350-datasheet.pdf` | `b048edd5bed92643912697e04c70f3e482c9b7db88375863d21faf1cae09c537` |
| `i4-debug-brief` | 制造商 | Raspberry Pi Debug Probe Product Brief（Published `February 2023`） | https://datasheets.raspberrypi.com/debug/raspberry-pi-debug-probe-product-brief.pdf | `channels/dl/debug-probe-brief.pdf` | `6cea24b9317c770b464e2472d74661767468f110bde0452f525d489172759b2d` |
| `i4-debug-conn` | 制造商 | Raspberry Pi 3-pin Debug Connector Specification（`RP-003139-SP-4`） | https://datasheets.raspberrypi.com/debug/debug-connector-specification.pdf | `channels/dl/debug-connector-specification.pdf` | `3172eab4da6271e3bfcbc5a081e2047ebd7caa9033f00566578839083b6beb4a` |
| `i4-crates-rp` | 推理（crate） | crates.io `embassy-rp`（`0.10.0`，`2026-03-20`） | https://crates.io/api/v1/crates/embassy-rp | `software/crates-embassy-rp.json` | `651203ef0d36e383fd46345fc36dd28facb1b5be7d5f75f1a833aa8aead3a8d0` |
| `i4-crates-rp-deps` | 推理（crate） | crates.io `embassy-rp` `0.10.0` 的依赖 | https://crates.io/api/v1/crates/embassy-rp/0.10.0/dependencies | `software/crates-embassy-rp-0.10.0-deps.json` | `dc96bf0f105c208106071b129eebf3d1f7376dd1da53a5d6761196657d0102bf` |
| `i4-crates-usb060-deps` | 推理（crate） | crates.io `embassy-usb` `0.6.0` 的依赖 | https://crates.io/api/v1/crates/embassy-usb/0.6.0/dependencies | `software/crates-embassy-usb-0.6.0-deps.json` | `aa2c03e8b71dd1ecfd8ab67e9c8f5178ba6390691a4fdf03152d49548dc3a7e2` |
| `i4-crates-usb070-deps` | 推理（crate） | crates.io `embassy-usb` `0.7.0` 的依赖 | https://crates.io/api/v1/crates/embassy-usb/0.7.0/dependencies | `software/crates-embassy-usb-0.7.0-deps.json` | `f25fd43fbad0e59d926a9ae33570ffb56531109c3ff3574f5a0346293ef8810a` |
| `i4-embassy-rp-crate` | 参考（源码） | `embassy-rp` `0.10.0` 发布包 | https://static.crates.io/crates/embassy-rp/embassy-rp-0.10.0.crate | `software/embassy-rp-0.10.0.crate` | `5d98f472894c1ecffac5596c657af5305c57282d29e8746d7fec033951931bc8` |
| `i4-embassy-usb-060` | 参考（源码） | `embassy-usb` `0.6.0` 发布包 | https://static.crates.io/crates/embassy-usb/embassy-usb-0.6.0.crate | `software/embassy-usb-0.6.0.crate` | `a25746d8b152b72fbf2a217f489a083dbbe243f281f09184a1f2cfbe9bbb245f` |
| `i4-embassy-usb-070` | 参考（源码） | `embassy-usb` `0.7.0` 发布包 | https://static.crates.io/crates/embassy-usb/embassy-usb-0.7.0.crate | `software/embassy-usb-0.7.0.crate` | `14dc878959dadda5217b9694da5cf9d8aae9cb135684984abaef499f50db5a2b` |
| `i4-rp235x-hal-crate` | 参考（源码） | `rp235x-hal` `0.4.0` 发布包（`MIT OR Apache-2.0`） | https://static.crates.io/crates/rp235x-hal/rp235x-hal-0.4.0.crate | `software/rp235x-hal-0.4.0.crate` | `871a18f1bdad479deb080891d65b4d61d000f06f8e4227071f8ca5aa39c25d3a` |
| `i4-embassy-rp-main` | 参考（源码） | `embassy-rs/embassy@5d6862bcc2b4:embassy-rp/src/usb/device.rs`（主分支，`2026-12-21`） | https://raw.githubusercontent.com/embassy-rs/embassy/5d6862bcc2b428c63ebfbea0dd0fc40eff5cf64f/embassy-rp/src/usb/device.rs | `software/embassy_embassy-rp_src_usb_device.rs` | `4585d305f106a7bac09353a16b0ed83029a61d10e1267c9ee72b58ba43e0d403` |
| `i4-embassy-rp-cargo` | 参考（源码） | `embassy-rs/embassy@5d6862bcc2b4:embassy-rp/Cargo.toml` | https://raw.githubusercontent.com/embassy-rs/embassy/5d6862bcc2b428c63ebfbea0dd0fc40eff5cf64f/embassy-rp/Cargo.toml | `software/embassy_embassy-rp_Cargo.toml` | `96f3aa6b41f4a3246eaa3828618a94d03456cb36ca597bf3b9ebae6a1a973e86` |
| `i4-embassy-rp-wdt` | 参考（源码） | `embassy-rs/embassy@5d6862bcc2b4:embassy-rp/src/watchdog.rs` | https://raw.githubusercontent.com/embassy-rs/embassy/5d6862bcc2b428c63ebfbea0dd0fc40eff5cf64f/embassy-rp/src/watchdog.rs | `software/embassy_embassy-rp_src_watchdog.rs` | `ed197384d17c4d9ccd97cd8c979c8d6ba731544d079bb08202eefa4a67b9bb3f` |
| `i4-embassy-ex-hid` | 参考（源码） | `embassy-rs/embassy@5d6862bcc2b4:examples/rp235x/`（USB HID 键盘示例） | https://raw.githubusercontent.com/embassy-rs/embassy/5d6862bcc2b428c63ebfbea0dd0fc40eff5cf64f/examples/rp235x/src/bin/usb_hid_keyboard.rs | `software/embassy_examples_rp235x_usb_hid_keyboard.rs` | `ac1f1cb56d823eee46d1e4e55dc83a5a0ea64825d04d1ccf9d4bc2d46284ab44` |
| `i4-rust-thumbv8m` | 参考（源码） | `rust-lang/rust@df51ae0817a8`，`thumbv8m.main-none-eabi` 平台说明 | https://raw.githubusercontent.com/rust-lang/rust/df51ae0817a8e07181fc6314bd92d6d50b07ac6d/src/doc/rustc/src/platform-support/thumbv8m.main-none-eabi.md | `software/rust_thumbv8m.main-none-eabi.md` | `e02c1721775d43b7b6865b0d241ad73a474a1e54f477ebbd17b36f3a91209704` |
| `i4-picotool-lic` | 参考（源码） | `raspberrypi/picotool@2041936441b4:LICENSE.TXT` | https://raw.githubusercontent.com/raspberrypi/picotool/2041936441b48a3cc53ae3da9e805229fe8f4e18/LICENSE.TXT | `software/picotool_LICENSE.TXT` | `483f865953435b66c443dee7558debe3cc3cf8fcbb6a112fd9fc6a795d53f1f6` |
| `i4-uf2-readme` | 参考（源码） | `microsoft/uf2@70fdee51cf15:README.md` | https://raw.githubusercontent.com/microsoft/uf2/70fdee51cf15a487526e88ada2d52346596f80af/README.md | `software/uf2_README.md` | `61dda8a7a1b8ff6a576fd9d5df003356b0e71d2450e59a5823cf426c4378ff17` |
| `ch-pishop-pico2h` | 渠道 | PiShop.us Raspberry Pi Pico 2 with Header `SC1632` | https://www.pishop.us/product/raspberry-pi-pico-2-with-header/ | `channels/dl/pishop-pico2-header.html` | `60a3ed3565982f63663ddddc3655a8cf9a4f0437b71a73622bd1c825f03c407a` |
| `ch-adafruit-pico2h` | 渠道 | Adafruit `6328` Raspberry Pi Pico 2 with Header | https://www.adafruit.com/product/6328 | `channels/dl/adafruit-pico2-header.html` | `d0d94a2328eece3dc135a53f6e6f8ceebd0edae2baa95c78036efd4a82d4c444` |
| `ch-pihut-pico2h` | 渠道 | The Pi Hut Raspberry Pi Pico 2，With Headers（`SC1632`） | https://thepihut.com/products/raspberry-pi-pico-2?variant=54063366701441 | `channels/dl/pihut-pico2-header.html` | `ea44cf7e2b4cf7b581f465604ede80340c0cdcdeac3c3a6ea01f9b737feeb319` |
| `ch-pimoroni-pico2h` | 渠道 | Pimoroni Raspberry Pi Pico 2，带排针（`SC1632`） | https://shop.pimoroni.com/products/raspberry-pi-pico-2?variant=54906879213947 | `channels/dl/pimoroni-pico2-header.html` | `b166e351a5265b8cbf438ffeb09c467af508484e9fe76bcf8f4d3c81977f4be5` |
| `ch-pishop-probe` | 渠道 | PiShop.us Raspberry Pi Debug Probe `SC0889` | https://www.pishop.us/product/raspberry-pi-debug-probe/ | `channels/dl/pishop-probe.html` | `622f04077df7351b5538986104349eedae0e2900df4e53b3891a4b2014dda6e9` |
| `ch-adafruit-probe` | 渠道 | Adafruit `5699` Raspberry Pi Debug Probe | https://www.adafruit.com/product/5699 | `channels/dl/adafruit-probe.html` | `7ee1882e3522eb44df721a95640696515988ebb87ecd16d4ac5568a8f381d386` |
| `ch-adafruit-954` | 渠道 | Adafruit `954` USB to TTL Serial Cable | https://www.adafruit.com/product/954 | `channels/check-dl/adafruit-954.html` | `4efe5fd6bcdd3fffeaa10c4670658d4eea52c70d1a128660ddc815aec6b6d2c8` |
| `ch-adafruit-ship` | 渠道 | Adafruit 发货说明 | https://www.adafruit.com/shipping | `channels/dl/adafruit-ship.html` | `5e4c3ae471492d52ae138b64c066764f04f68cb5af4da054e4d4177dca2261fc` |
| `ch-pihut-delivery` | 渠道 | The Pi Hut 配送说明 | https://thepihut.com/pages/delivery | `channels/dl/pihut-delivery.html` | `b7169af93d2a3d7a6e3c911bff2b16b3fe2520272b08088d3dd9cb200fd49a23` |
| `ch-pimoroni-ship` | 渠道 | Pimoroni 配送说明 | https://shop.pimoroni.com/pages/shipping-information | `channels/dl/pimoroni-ship.html` | `5ec8852e1cb9b7fa2540ba13d0722b1c7173ed4d3ab0d4db115793406076d2b2` |

### 补充一未取得的访问记录

- DigiKey、Farnell 与 Core Electronics 的 `SC1632` 页面返回 HTTP 403，Mouser 的页面返回拒绝访问的内容，都没有取得可用副本，不入渠道表；检索摘要中的库存数不作出处。SparkFun 取到的是 `DEV-26124`（Pico 2）的页面，页内没有 `SC1632`；Kiwi Electronics 的页面返回 HTTP 404；两者也不入渠道表。
- Raspberry Pi 官网的 Pico 2 产品页与 Pico 系列文档页返回 HTTP 403，步进与变体只按两份手册写。
- 没有编译任何 crate 组合，本节对 crate 的陈述都来自源码与元数据。
