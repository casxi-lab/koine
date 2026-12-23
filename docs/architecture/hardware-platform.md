---
kind: architecture
projects: [krepi, kyto]
---

# Raspberry Pi 5 与 CM5 平台契约

板型决策见 [ADR-0004](../decisions/0004-raspberry-pi-5-platform.md) 与 [ADR-0039](../decisions/0039-kyto-form-families-and-cm5-platform.md)：开发板为 Pi 5 整板与 Raspberry Pi Compute Module 5（CM5）加官方 CM5 IO Board，横握手持直板与翻盖小本两个形态族的首版整机样机都用 CM5 加 kyto 自研载板。Pi 5 的实物配置和旧树的已验证范围记录在已冻结的 [System 项目](https://github.com/casxi-lab/koine/blob/d30873de8e48f41e4d92d115703fbd4bb5a389e8/archive/progress/archive/system.md#硬件基线)（2026-11-03 冻结，不再更新）。本文定义约束，板级工作原由 [System 计划](https://github.com/casxi-lab/koine/blob/d30873de8e48f41e4d92d115703fbd4bb5a389e8/archive/plans/archive/system.md) 分项验收，现由 krepi 的阶段计划承担，电气设计（含 CM5 载板）、结构设计与 HIL（实验台工具与实验台硬件）由 kyto 承担（[仓库地图](../governance/repositories.md#仓库)，[ADR-0036](../decisions/0036-kyma-into-kyto-and-hil.md)）。开发夹具的 [无卡网络启动](pi5-network-boot.md) 与 [LCUS-1 电源控制](pi5-relay-control.md) 分别规定镜像发布、维护恢复和冷启动操作。

## 启动、地址与设备契约

| 边界 | Pi 5 实现要求 |
| --- | --- |
| 通用内核与 BSP | AArch64 异常、内存、任务和 syscall 可继续在 QEMU virt 验证；BCM2712 启动、地址/中断/时钟与 RP1 外设属于独立 BSP。CPU 型号不能决定整块板的设备模型 |
| 启动与设备描述 | 锁定 Pi 5 EEPROM/启动固件、配置、DTB、镜像和入口契约；核验异常级、CPU 初态、次级核停驻、RAM/保留区。不能照搬 Zero 系列固件文件或 QEMU 的 ELF 装载地址 |
| 地址和内存 | 物理地址/范围使用 `u64`，处理 FDT 的多 cell 地址与总线 ranges；RAM 容量和高地址 MMIO 是两件事，低容量板也不能假定设备地址能放进 `u32`。页表地址位宽按 CPU/板图核实；寄存器访问宽度仍由设备定义 |
| BCM2712 与 RP1 | 区分 SoC 内设备和经 PCIe 连接的 RP1。早期控制台优先评估独立调试 UART；40-pin 上的 GPIO/UART、I²C/SPI 等不能直接套用旧板寄存器和中断。需明确 PCIe 窗口、RP1 地址转换、时钟/复位与中断路由 |
| 中断/缓存/DMA | QEMU 和 Pi 5 的控制器、定时器、中断号分别固定和验证；DMA 总线地址、CPU 物理地址、缓存一致性及缓冲区所有权分别描述，不把总线地址当指针 |
| 多核 | 首轮仍单核启动与调度，其他核可靠停驻。最终必需的 SMP 单独验收启动/核间中断、锁与内存序、TLB shootdown、每核栈/调度状态；实际结果见项目页 |
| 应用平台 | Python 与形式化 PY/PF-C/PF-R/PF-K 必需门不降低。增加资源不替代依赖审计、EL0 隔离、停止、内存限额和真实样例测试；解释器/证明引擎仍待选型 |

RP1 经 PCIe 承担大量外部 I/O，依据 [官方 BCM2712 说明](https://github.com/raspberrypi/documentation/blob/master/documentation/asciidoc/computers/processors/bcm2712.adoc)。UART 和启动配置以 [官方配置文档](https://www.raspberrypi.com/documentation/computers/configuration.html) 及 [启动文档](https://www.raspberrypi.com/documentation/computers/raspberry-pi.html) 为核对入口。裸机所需的初始化和协议仍需实现时逐项验证；Linux 文档中的设备路径/驱动可用不等于 casxi 可用。

官方配置文档区分专用三针调试口 UART10 与 RP1 路径；Pi 5 固件位于 EEPROM，不采用旧 `start*.elf` 组合，启动分区要求非空 `config.txt`。系统自身仍保留调试 ELF，实际启动镜像/加载位置另行锁定。官方 [BCM2712 DTSI](https://github.com/raspberrypi/linux/blob/rpi-6.18.y/arch/arm64/boot/dts/broadcom/bcm2712.dtsi) 包含高位外设窗口与 `arm,gic-400` 定义；实现时固定源码 commit 并核对实际交付 DTB，不能因 A76 推断 GICv3，也不能把 Linux 镜像的页大小当成裸机强制要求。

## CM5

CM5 与 Pi 5 是同一 BCM2712 与 RP1。本文的启动、地址、设备与驱动交接契约是 krepi 在 Pi 5 上的契约：krepi 0.1 与 kyto 0.1「HIL 首版」只用 Pi 5；CM5 的板级支持自 krepi 0.4 起，不要实物的板级底座在 0.2，范围在 [krepi 目标全集](../../plans/krepi-target-scope.md) 0.4「CM5 板级支持」，HIL 的 CM5 板型在 kyto 0.2（[kyto 目标全集](../../plans/kyto-target-scope.md)「HIL 的 CM5 板型」）；kyto 0.1 内 CM5 与 CM5 IO Board 只供电源与形态提案量尺寸、对照规格，不上电（[ADR-0039](../decisions/0039-kyto-form-families-and-cm5-platform.md)）。下表只列读到一手原文、已核对的事实，供 krepi 的 CM5 支持与 kyto 的载板、电源和装配引用；选型与设计值不写在这里。

| 方面 | 已核对的事实 | 出处 |
| --- | --- | --- |
| 模块 | 55 × 40 × 4.7 mm，4 个 M2.5 孔；BCM2712；LPDDR4X-4267 内存 2、4、8、16 GB；eMMC 0（Lite）、16、32、64 GB；无线可选；工作温度 −20 °C 到 +85 °C；至少生产到 2036 年 1 月 | 产品简介；数据手册 §1、§6（内存类型；产品简介写作 LPDDR4-4267） |
| 机械 | 裸模块深 4.6 mm；装上后总高 4.94 mm（载板连接器 Amphenol 10164227-1001A1RLF，堆高 1.5 mm，模块下无间隙）或 7.44 mm（10164227-1004A1RLF，堆高 4.0 mm，模块下 2.5 mm）；PCB 1.24 mm ±10%；固定孔距边 3.5 mm；厚度以数据手册 §4.1.1 的正文为准，“模块”一行的 4.7 mm 是产品简介与数据手册 §1 的外形尺寸，数据手册的机械图只画俯视、不标厚度 | 数据手册 §1、§4.1、§4.2.1 |
| 供电与时序 | 5 V 输入 4.75–5.25 V；5 V 之前任何引脚不得带电；5 V 单调升到 4.75 V 以上且 `PMIC_EN` 升起后才上电，先 3.3 V，至少 1 ms 后 1.8 V；断电先关操作系统，再撤 5 V 或拉低 `PMIC_EN`；断电或关机时任何引脚不得有外部电压，否则 “CM5 might not power up again”；3.3 V、1.8 V 各可对外供 600 mA；电源设计按 5 V、最高 2.5 A 预算；典型电流：`PMIC_EN` 拉低约 1.3 mA，软件关机约 3 mA，空闲约 400 mA，工作约 900 mA | 数据手册 §3、§4.2、§4.3、附录 B.3；迁移说明 |
| 电源控制 | `PMIC_Enable`（脚 99）内部 100 kΩ 上拉，拉低即关，宜只在关机后拉低；`PWR_Button`（脚 92）在关机状态下短拉即开机，运行中短拉经 BCM2712 的 GPIO20（低有效；`nRPIBOOT` 也在 GPIO20 上）交给操作系统，设备树作 `KEY_POWER` 事件，受控关机由操作系统做，长拉由 PMIC 强制关机（时长数据手册写超过 5 s，迁移说明写 7 s）；外部复位要用 `PMIC_EN`，软件复位的例子是写 `PM_RSTC`；`VBAT`（脚 76）2.5–3.5 V，供 RTC；CC1、CC2 接 USB-C 座才能由模块上的 PMIC 协商 5 V 5 A；USB 下游电流不由固件限制（`usb_max_current_enable` 相当于恒为 1），由载板自己管理 | 数据手册 §2.12、§4.2；迁移说明；内核源码 `bcm2712-rpi-cm5.dtsi`；usbboot |
| 热 | “less passive heat sinking than Raspberry Pi 5”；SoC 降频以保持 85 °C 以下；官方 CM5 Cooler 56 × 41 × 12.7 mm；`Fan_PWM`（脚 19，开漏）在设备树中由 RP1 的 GPIO45 驱动，即 RP1 PWM1 的通道 3（周期 41566 ns，极性反相），`Fan_Tacho`（脚 16，内部 1.8 kΩ 上拉到 3.3 V）接 RP1 的 GPIO29，转速经 PWM1 寄存器偏移 0x3c 读出，与 Pi 5 的设备树相同 | 数据手册 §2.11、§4.2、§4.4；Cooler 产品简介；内核源码 `bcm2712-rpi-cm5.dtsi`、`bcm2712-rpi-5-b.dts` |
| 引导、存储与写入 | 带 eMMC 的型号没有 SD 接口（SDIO 只在 Lite 上引出）；`nRPIBOOT`（脚 93）拉低即绕过 eMMC 进入 USB 引导，须在 5 V 升起后 2 ms 内为低，经 BCM2712 的 USB 2.0 口（DWC2，脚 103、105）；引导 EEPROM 只能经 usbboot 或自更新改写，CM5 不从 eMMC 运行 `recovery.bin`；`EEPROM_nWP`（脚 20）内部 100 kΩ 上拉，接地即写保护，写保护时须在上电前为低；`rpiboot` 默认把 eMMC 等块设备暴露为 USB 大容量存储；eMMC 接 BCM2712 的 `sdio1`（与 Pi 5 的 SD 卡同一个 SDHCI 控制器），设备树写 8 位总线、VCCQ 固定 1.8 V，标 HS200、HS400 与增强选通（enhanced strobe）及 CQE | 数据手册 §1.3、§2.7、§2.12、§3.1、§5.3；迁移说明；usbboot；内核源码 `bcm2712.dtsi`、`bcm2712-rpi-cm5.dtsi` |
| 调试 UART | 专用调试 UART 是 BCM2712 的 UART10，设备树把控制台定在它上面；模块顶面留有 3 针调试 UART 座位（BM03B-SRSS-TB），座未装；信号另引到背面测试点 TP35（`DEBUG_UART_TX`）、TP36（`DEBUG_UART_RX`），地用 TP46；板对板连接器的引脚表与 CM5 IO Board 上都没有调试 UART；GPIO14、15 是 RP1 的 UART0（经 PCIe 访问），排障一节写引导程序日志可从这两脚取；固件配置项 `enable_rp1_uart`（固件把 RP1 UART0 初始化为 115200 bps，启动操作系统前不复位 RP1）与 `pciex4_reset`（设为 0 时不复位 RP1 所在的 PCIe x4 控制器，保留引导程序建立的配置）在官方文档中都标 “Raspberry Pi 5 only” | 数据手册 §2.8、§2.9、§5.2、附录 A；CM5 IO Board 数据手册；usbboot；内核源码 `bcm2712-rpi.dtsi`、`bcm2712-rpi-cm5.dtsi`；官方文档 `config_txt/boot.adoc` |
| USB | 两个 USB 3.0 口，各带自己的 USB 2.0 线对；另一个 USB 2.0 口在 BCM2712 的 DWC2 控制器上，作主机要 `dtoverlay=dwc2,dr_mode=host`，OTG 没有官方文档；`VBUS_EN`（脚 111）控制外部供电开关；USB 差分 90 Ω | 数据手册 §2.4、§4.2 |
| 显示与其他接口 | 两个 4 线 MIPI，各作 DSI 或 CSI-2；没有 2 线 DSI，没有复合视频；两路 HDMI 2.0，CM5 上 HDMI 没有额外 ESD；最多三屏同时；MIPI 与 HDMI 差分 100 Ω；RP1 的 DSI 驱动接受 1–4 条数据线，每线 80–1500 Mbit/s，送入 DSI 的像素时钟上限 200 MHz；PCIe x1 Gen 2；千兆以太网 PHY 为 BCM54210PE（与 Pi 5 不同：Pi 5 为 BCM54213，PCB 第 7 版起为 MaxLinear MXL86110）；GPIO0–27 与 Pi 5 的 40 针相同，合计负载不超过 50 mA | 产品简介；数据手册 §2.2–§2.6、§2.9；迁移说明；内核源码 `drivers/gpu/drm/rp1/rp1-dsi/`；PCN 65 |
| 无线 | CYW43455；板载天线或经 U.FL 外接，启动时选；`WL_nDisable`、`BT_nDisable` 接地即在硬件上关闭；板载天线周围至少 10 mm 净空，下方不得有金属或地平面 | 数据手册 §2.1、§4.1.2 |
| 设备描述 | 硬件差异由新的设备树隐藏（`bcm2712-rpi-cm5.dtsi` 等）；内核树中 CM5 的板级文件有 `bcm2712-rpi-cm5-cm5io.dts`、`bcm2712-rpi-cm5l-cm5io.dts` 等，底层同为 `bcm2712-ds.dtsi`；BCM2712 有 C1、D0 两种步进，CM5 为 D0，Raspberry Pi 的设备树在 D0 设备上加载 `bcm2712d0` overlay 补上与 C1 的差异；固件在 CM5 上探测 `bcm2712-rpi-cm5-cm5io.dtb`（Lite 为 `bcm2712-rpi-cm5l-cm5io.dtb`），官方 Compute Module 文档仍写 `bcm2712-rpi-cm5.dtb`，固件仓库的启动目录中没有这个文件；`config.txt` 的 `device_tree=` 可指定 DTB，官方推荐改用 overlay | 迁移说明；内核源码 `arch/arm64/boot/dts/broadcom/`、`arch/arm/boot/dts/overlays/README`；usbboot；rpi-eeprom 发布说明（2025-03-27、2026-10-21）；固件仓库 `boot/`；官方文档 `compute-module/cm-peri-sw-guide.adoc` |
| 官方 CM5 IO Board | 160 × 90 mm；USB-C 口（J11）兼作 5 V 输入与 BCM2712 USB 2.0（DWC2）的设备口，`rpiboot` 经此口；经 J11 协商 5 V 5 A，电源不足 5 A 时 CM5 显示警告，EEPROM 写 `PSU_MAX_CURRENT=5000` 可关；另可经 J8 接外部 5 V；两个全尺寸 HDMI 2.0；两个 22 针 0.5 mm MIPI FPC 座；M.2 M 键；与 Pi 5 相同的 4 针风扇座；CR2032 座；两个 USB 3.0 口合计约 1.2 A 限流；J2 跳线（`nRPIBOOT`、`EEPROM_nWP`、`PMIC_ENABLE`、开关机按钮），J3 关闭无线 | CM5 IO Board 数据手册 §2–§5、附录 A（原理图）；官方文档 `compute-module/cm-emmc-flashing.adoc` |

未核对、不列入上表的几项：运行中短拉 `PWR_Button` 时固件是否另有动作，以及软件复位经 PSCI SYSTEM_RESET 在 CM5 上的行为；SoC 降频由谁执行（数据手册只写 SoC 可能自动降频），在 krepi 下是否发生也未实测（对照 [krepi 目标全集](../../plans/krepi-target-scope.md) DR20 的“裸机没有自动温控”）；`enable_rp1_uart`、`pciex4_reset` 对 CM5 是否适用，以及 `enable_rp1_uart` 是否还要 `pciex4_reset=0`（配置文档写它本身就不复位 RP1，2024-07-30 的 rpi-eeprom 发布说明写还要 `pciex4_reset=0`）；固件对 `device_tree=` 指定的 DTB 是否同样加载 `bcm2712d0` overlay。

出处与版本，查询日期都是 2026-11-11：[产品简介](https://pip-assets.raspberrypi.com/categories/944-raspberry-pi-compute-module-5/documents/RP-008181-DS-13-cm5-product-brief.pdf)（RP-008181-DS-13，2026 年 11 月版）；[数据手册](https://datasheets.raspberrypi.com/cm5/cm5-datasheet.pdf)（Release 3，构建 2026-06-08）；[迁移说明](https://pip-assets.raspberrypi.com/categories/1261-transitioning/documents/RP-008924-WP-1-Transitioning%20from%20Compute%20Module%204%20to%20Compute%20Module%205.pdf)（Transitioning from Compute Module 4 to Compute Module 5，RP-008924-WP-1，构建 2025-07-22）；[CM5 IO Board 数据手册](https://datasheets.raspberrypi.com/cm5/cm5io-datasheet.pdf)（Release 3，构建 2026-09-11）；[Cooler 产品简介](https://datasheets.raspberrypi.com/cm5/cooler-product-brief.pdf)（2024 年 12 月）；[usbboot](https://github.com/raspberrypi/usbboot)（提交 `fdb604d`）；[内核源码](https://github.com/raspberrypi/linux/tree/rpi-6.18.y)（设备树按现行默认分支 `rpi-6.18.y` 的提交 `e9b9343` 核对，与上文 Pi 5 一节所引同一分支；表中所用的设备树各项在旧长期分支 [`rpi-6.12.y`](https://github.com/raspberrypi/linux/tree/rpi-6.12.y) 的提交 `ab43720` 中相同；RP1 的 DSI 驱动按 `rpi-6.12.y` 的提交 `ab43720` 读）；[rpi-eeprom](https://github.com/raspberrypi/rpi-eeprom)（提交 `3831e51`，`firmware-2712/release-notes.md`）；[固件仓库](https://github.com/raspberrypi/firmware)（分支 `master`，提交 `0162538`）；[官方文档源](https://github.com/raspberrypi/documentation)（提交 `21d772e`）；[PCN 65](https://pip-assets.raspberrypi.com/categories/1129-pcn/documents/RP-010685-PC-2-PCN%2065_%20Change%20of%20Raspberry%20Pi%205%20PCB%20to%20Revision%207.pdf)（RP-010685-PC-2，2026-10-06）。

## 驱动交接与故障边界

[ADR-0005](../decisions/0005-rust-microkernel.md) 允许先用独立标识的受信 EL1 UART/PCIe/RP1 bring-up 代码探测板级资源，无需等待通用设备授权机制。最终普通驱动必须迁入 EL0；QEMU 的设备授权样例与 Pi 5 实际驱动迁移分别验收。交接时旧 EL1 驱动停止访问，新实例获得唯一资源所有权。内核保留 GIC/定时器及应急诊断等必要原语。

设备撤权包含 MMIO、IRQ、时钟/复位与在途 DMA；IOMMU/缓存一致性必须逐设备路径核实。无法确认 DMA 停止时不能回收重用缓冲；共享 RP1/PCIe 父节点复位由设备管理策略控制，不能授给任意子驱动。完整契约见 [微内核架构](microkernel.md)。

## 电源、散热与装配

开发板 Pi 5 整板：官方建议合适的 5V/5A USB-C 电源，持续负载时主动散热有利于性能；该电源额定值不是整机持续耗电量。[官方硬件与供电说明](https://www.raspberrypi.com/documentation/computers/raspberry-pi.html)。开发板 CM5 加官方 CM5 IO Board 经板上的 USB-C 输入 5 V（见 [CM5](#cm5) 一节）。

两族的首版整机样机用 CM5 加 kyto 自研载板（[ADR-0039](../decisions/0039-kyto-form-families-and-cm5-platform.md)）：接口、安装孔、散热件/风扇、连接器与线缆空间按 CM5 数据手册的机械图与载板重新确定，不沿用 Pi 5 整板或 Zero 的形态；上电与断电时序、电源按钮与 USB 下游的总电流由载板实现；USB-C 的供电协商由载板上的 PD 受电控制器做，CC1、CC2 不接 CM5（[ADR-0115](../decisions/0115-kyto-power-decision.md) 决策 9）；整机 5 V 由电池经载板变换供给，CM5 不做 USB PD 协商，要在 EEPROM 写 `PSU_MAX_CURRENT` 报电源能力（固件据此跳过协商，按所写电流对待电源），写 EEPROM 须负责人授权：清单内的设定一次授权，清单外逐次（[ADR-0041](../decisions/0041-kyto-long-term-plan.md) 决策 23）；5 V 轨按 CM5 的 5 V 2.5 A 预算加载板负载的合计设计；CM5 的被动散热少于 Pi 5 整板，整机的散热件与风扇另行设计（事实见 [CM5](#cm5) 一节）。

开发阶段先以稳定外部供电验证。后续实测空闲、CAS/证明编译负载、显示和外设功耗，连同风扇、温度/降频、关机/唤醒行为定义电池和续航。裸机下风扇、温度和电源按钮管理也需要驱动/策略，不因板卡自带接口而自动具备。便携计算器目标保留，尺寸和续航指标尚未冻结。
