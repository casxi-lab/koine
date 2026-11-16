---
kind: proposal
task: krepi/0.1/F01/T04
batch: 2
criteria: [D2]
status: open
---

# krepi 的连接方式（以太网、Wi-Fi/蓝牙、USB 设备模式）：比较提案

- **性质**：`krepi/0.1/F01/T04` 批 2 的比较提案，覆盖判据 D2，交负责人决定。按[开工记录][sr]“开工时的决定”第 4 项，候选是三种技术本身，各一张比较表，负责人逐项决定采纳与否；任两种或三种并存时的取舍另写一节。比较的是设备提供哪些连接、krepi 因此要交付什么（驱动、可信基、在 0.4 与 0.5 的落点），不比较协议。标“推荐”的是起草建议。决定由 ADR 记录（D4、D5，批 3），规则再写进 krepi 的架构页（D6，批 4）。本提案不增加任何任务的交付物或判据（TS-01）。显示与输入在[批 1 的提案][di]。
- **基线**：casxi-build `main@d17f651`；开工记录的基线 `6c6c60a` 之后，`plans/`、`docs/decisions/`、`docs/product/` 与 `docs/architecture/` 没有改动，所引行号不变。krepi `main@177503e`，只读。上游资料只读核对（2026-11-15），副本在工件目录，不入库；没有构建或运行上游代码，没有上实机（TS-11）。
- **比较前提**：开工记录“执行者写定”第 2 项（MIG:1436、:1260、:1426、:1456；A41 决策 23、24、29），见[已定约束](#已定约束)。与前提可能不合的事实在[前提核对](#前提核对)按 TS-08 处理，本提案不改前提。
- **章节**：[决策摘要](#决策摘要)；三种技术各一节：[以太网](#以太网rp1)、[Wi-Fi 与蓝牙](#wi-fi-与蓝牙)、[USB 设备模式](#usb-设备模式dwc2)；[组合下的取舍](#组合下的取舍)；[未列为候选的做法](#未列为候选的做法)；[前提核对](#前提核对)；[对已排任务的影响](#对已排任务的影响)、[D4 预览](#d4-预览)、[D6 预览](#d6-预览)是为 ADR 准备的材料。
- **写法**：引号内是原文；“推断”是本文的分析；“未知”后写确认的办法；方括号键见[参考文献](#参考文献)。缩写同开工记录（下表），`KA:行`、`SEC:行` 指 krepi 的 `docs/architecture.md`、`docs/security.md`@`177503e`。N1–N18 是[硬件与软件事实](#硬件与软件事实)的编号。

| 缩写 | 文件 | 缩写 | 文件 |
| --- | --- | --- | --- |
| P | [`plans/krepi-0.1.md`][plan] | A35 | [`docs/decisions/0035-krepi-storage-boot-device-trust.md`][a35] |
| MIG | [`plans/krepi-id-migration.md`][mig] | A39 | [`docs/decisions/0039-kyto-form-families-and-cm5-platform.md`][a39] |
| scope | [`plans/krepi-target-scope.md`][ts] | A41 | [`docs/decisions/0041-kyto-long-term-plan.md`][a41] |
| CAPS | [`docs/product/capabilities.md`][caps] | HW | [`docs/architecture/hardware-platform.md`][hw] |
| KY | [`plans/kyto-0.1.md`][ky] | KYS | [`plans/kyto-target-scope.md`][kys] |
| KC | [`docs/research/kyto-target/c-carrier-interconnect.md`][kc] | DA | [`docs/research/kyto-target/d-acquisition-expansion.md`][da] |
| DI | [`docs/proposals/krepi-display-input.md`][di] | KO | [`plans/kosmo-target-scope.md`][kos] |

## 决策摘要

负责人逐项决定三种技术，每种取下列三档之一（档的名称由本提案定义）：

- **采纳**：CM5 整机向用户提供这种连接；krepi 在 0.4「网络与 TLS」交付驱动，作为 CAP-17、CAP-20 的用户传输之一，由 0.5 的条目使用。
- **只作开发与实验台用途**：krepi 交付驱动，只在开发板（Pi 5、CM5 IO Board）与登记的实验台上用于开发、0.4 的联网验收与 HIL；产品上不作用户连接，不承担 CAP-17、CAP-20 的用户传输。
- **不采纳**：krepi 1.0 前不交付这种技术的驱动；以后要加，另以 ADR 改。

Wi-Fi 与蓝牙是 D2 的一个候选、一张表；两者的驱动与用途不同，表中分两列，负责人可以分档决定。

| # | 技术 | 推荐 | 主要理由 | 代价 | 改选的条件 |
| --- | --- | --- | --- | --- | --- |
| 1 | 以太网（RP1） | 只作开发与实验台用途 | 产品没有对外口（约束 1），“采纳”在前提之外；驱动已在 0.4（scope:336）与可信基名单（A35:103）；有线的实验台网络是 0.4 联网验收最确定的路径；实验台的网络启动不依赖它（N4） | 一个已列名的 DMA 驱动；三种 PHY（N2）；参考只有 GPL 源码，只借设计 | 不采纳：负责人接受 0.4 的硬件联网验收只经无线（实验台的射频不可控）。采纳：kyto 重答 A40、给产品对外以太网口（改 A41 决策 23） |
| 2 | Wi-Fi/蓝牙 | Wi-Fi 采纳；蓝牙不采纳 | 按前提，Wi-Fi 是产品上唯一用户可达的连接（N15），CAP-17、CAP-20 在产品上靠它；无线硬件已由 A41 决策 24 定下；蓝牙在 1.0 没有使用者（BLE 探头在 1.0 之后，A41 DB62） | SDIO 主机驱动进可信基；闭源固件在芯片上自主运行，许可只允许原样分发（N8），它算不算受信固件：未知；三种技术中最大的驱动（N17）；只能在实验台上测；考试政策按“无线能力”禁止（N12） | 蓝牙改采纳：1.x 加 BLE 探头或蓝牙输入。Wi-Fi 改不采纳：负责人不接受闭源无线固件，或要整机在软件上不具备无线能力；这时 CAP-17、CAP-20 在产品上只剩前提核对第 2 条的有线路径 |
| 3 | USB 设备模式（DWC2） | 不采纳（1.0 前） | 按前提只在带盖服务口、VBUS 隔离（约束 6），不是用户连接；开发与实验台有以太网 | 无；DWC2 仍只作 usbboot 的服务口 | 采纳：负责人处理前提核对第 2 条、给 DWC2 一个用户可达的口（kyto 改 DB84）时，0.4 交付设备模式驱动与 IF-16 规格 ADR 选的设备类 |

按推荐：

- **能力**：CAP-17 在产品上经 Wi-Fi 与 0.4 的网络栈，开发板上另有以太网；CAP-20 的课堂传输经 Wi-Fi；CAP-15 不受影响（三种技术都不占采集盒的 USB host 口）。
- **可信基**：新增 Wi-Fi 的 SDIO 主机驱动；芯片固件的地位交负责人（[另建议登记](#前提核对)第 1 条）。
- **D5 的预备**：各档都不在 0.1 新增内核入口，新增的是 0.4 的 EL0 驱动。
- **交负责人**：前提核对第 2 条（产品上没有用户可达的有线连接），它的处置可能改第 3 项的推荐。

## 已定约束与硬件事实

### 已定约束

候选都在开工记录“执行者写定”第 2、3 项之内，本提案不重开。

| # | 约束 | 来源 | 本提案怎样对待 |
| --- | --- | --- | --- |
| 1 | 以太网（RP1）在 Pi 5 上照旧；CM5 整机不装 RJ45，4 对线引到带盖服务口，实验台用磁性件与转接板做网络启动；一条投递路径，usbboot 作恢复与后备 | MIG:1436；A41 决策 23（:164） | 第 1 项不把“产品用户口”列为可选 |
| 2 | 带无线的 CM5，经 U.FL 接认证天线套件；`WL_nDisable`、`BT_nDisable` 引到硬件开关或服务口；HIL 回归中默认关，krepi 判据需要时经测试接口开启、状态写进收据，授权范围由 0.4 定，只适用于 CM5 板 | MIG:1436；A41 决策 24（:167） | 第 2 项按此写硬件 |
| 3 | USB 设备模式走 DWC2；CM5 上只有它能作 USB 设备，OTG 用法官方没有写入文档 | MIG:1260、:1436 | 第 3 项按此写硬件；文档的现状见前提核对第 1 条 |
| 4 | CAP-15 经 USB 接外置采集盒；整机侧至少一个外部可达、限流、带保护的 USB host 口，横握至少两个 | MIG:1436；A41 决策 29（:186） | 各项的 CAP-15 一格 |
| 5 | 两脚拉低时驱动怎样读，交 0.4 的无线驱动，不是比较项 | MIG:1426、:1456 | 只在交付与未知中提及 |
| 6 | DWC2 口只作服务口（刷写、恢复与可能的设备模式），不作普通对外 host 口；服务口的测试接口含“DWC2 数据（隔离 VBUS）”与以太网 | A41 DB84（:324）、:145、决策 36（:206） | 第 3 项与前提核对第 2 条 |
| 7 | 编程 DMA 的 EL0 驱动整个进程进可信基（TB-1），名单含 RP1 以太网（0.4），在 0.3「EL0 可信基可执行规格」冻结；不编程 DMA 的（UART、GPIO）不进 | A35 决策 9（:101–107）；KA:1111–1123 | 各项的可信基一行 |
| 8 | 网络与数据交换路径上的对手可读、改、注入、重放；网络与主机伴侣只信镜像中的信任锚；受信列表含“the firmware” | SEC:33–35、:67–68、:39–40 | 各项的安全模型一行 |
| 9 | 0.2「CM5 板级支持」的子集不含 DWC2、无线与以太网（三项在 0.4） | MIG:1244；scope:288 | 各项的落点 |
| 10 | 不含网络栈（0.4「网络与 TLS」）与电脑伴侣（0.5「电脑伴侣与交换」） | P:248 | 只写它们因各档要交付什么 |

### 硬件与软件事实

| # | 事实 | 来源 |
| --- | --- | --- |
| N1 | RP1 的以太网是 Cadence GEM_GXL（10/100/1000、RGMII、作 AXI 主控的 DMA、IEEE 1588）；中断源 `RP1_INT_ETH`（6，电平），`ETH_CFG` 另有中断寄存器；时钟来自 RP1 时钟块 | [RP1] 第 7 章 p.81、表 141–142 p.84–85；[RPi-Linux] `rp1.dtsi:999–1015`、`rp1.h:112` |
| N2 | PHY：Pi 5 为 BCM54213（PCB 第 7 版起 MXL86110），没有中断线；CM5 为 BCM54210PE，中断经 RP1 GPIO37；复位都经 RP1 GPIO32 | HW:35；[CM5-DS] §2.2 p.7；[RPi-Linux] `bcm2712-rpi-5-b.dts:169–181`、`bcm2712-rpi-cm5.dtsi:156–171` |
| N3 | krepi 现状：RP1 共享 INTA 线按各向量的 `ENABLE` 位分路，其上的以太网源“krepi does not own”，共线的源各有绑定；RP1 的时钟、复位与引脚复用由持页域转办；PCIe 路径按非一致处理 | KA:1032–1034、:1045–1047、:1073–1075、:1097–1101 |
| N4 | Pi 4/5 的网络启动在 EEPROM 的引导程序中，只支持板载有线网卡；Pi 5 的 HIL 工具向 TFTP 目录发布镜像。推断：krepi 拿到的是已在内存中的镜像，实验台投递不依赖 krepi 的以太网驱动 | [RPi-doc] `boot-net.adoc:5`、`:9`，`eeprom-bootloader.adoc:80–135`；KY:80 |
| N5 | CM5 的无线是 CYW43455（2.4/5 GHz 802.11ac，Bluetooth 5.0 与 BLE）；Pi 5 的固件文件链接到同一份（Pi 5 同一芯片，推断） | [CM5-DS] §2.1 p.6；[RPi-fwnf] `debian/added-firmware/brcm/` |
| N6 | Wi-Fi 经 BCM2712 的 `sdio2`（SDHCI，SPI 274），4 线 DDR50，没有带外中断线，中断走 SDIO 带内；`WL_ON`（GPIO28）控制供电；`sdio2` 是否用 SDMA/ADMA2：未知 | [RPi-Linux] `bcm2712-ds.dtsi:396–409`、`bcm2712-rpi-cm5.dtsi:62–72`、`:407–424` |
| N7 | 蓝牙经 `uarta`（SPI 276），设备树只给 `0x20` 字节的寄存器窗口、没有 DMA 区，最高 3 Mbaud；`BT_ON` 为 GPIO29；`WL_ON`、`BT_ON` 所在的 `gio` 与 DDC 同页（DI 的 H12，KD-192） | [RPi-Linux] `bcm2712-ds.dtsi:191`、`:204–213`，`bcm2712-rpi-cm5.dtsi:350–363` |
| N8 | Wi-Fi 要下载固件（609,309 或 548,728 字节）、法规表 `.clm_blob`（2,676）与 NVRAM（2,074）；蓝牙补丁 63,806 字节。Cypress EULA：只以目标码分发，“solely for use in connection with Cypress integrated circuit products”，不得修改或反编译。`brcmfmac` 是 FullMAC 驱动，把固件写进芯片的 TCM 再启动；802.11 的 MAC 层在固件中（推断） | [RPi-fwnf] `debian/copyright:597–599`、`:2152–2158`、`:2186–2193`；[RPi-bluez] `debian/copyright:19–30`；[RPi-Linux] `brcmfmac/Kconfig:1–9`、`chip.c:1327–1345` |
| N9 | CM5 的 `WL_nDisable`、`BT_nDisable`（引脚 89、91）内部上拉，“may only be driven low; it can’t be driven high. The software driver drives it high internally when required”；低电平阻止上电，再开启须重新初始化驱动；CM5IO 用 J3 短接关闭；Pi 5 没有对应的引出（推断） | [CM5-DS] §2.1.1–§2.1.2 p.6、p.19；[CM5IO-DS] §5.2 p.8 |
| N10 | 天线在启动时由 `config.txt` 的 `dtparam=ant1` 或 `ant2` 选定，运行中不能改；Linux 下是 AON GPIO5、6 上的 GPIO hog，默认板载。板载天线与官方套件都预先批准；第三方天线：数据手册写“doesn’t assist with certification”，白皮书写可“update the existing approvals or obtain new ones” | [CM5-DS] §2.1 p.6；[RPi-Linux] `bcm2712-rpi-cm5.dtsi:612–630`；[WP-ANT] p.4、p.9 |
| N11 | kyto：1.0 合规就绪、不申请认证，预兼容自测时无线开、关各一次；20 cm 条件（CM5 的出自检索摘要），手持距离下的射频暴露豁免未知；CM5 的 FCC 声明只覆盖 Part 15B，无线模块批准的条件本次没有取得（未知） | A41:100、:305（DB60）；[FCC-SDoC] p.1 |
| N12 | 考试政策（读于 2026-11-15）：AP（2026-27 清单）不允许“Models with wireless, Bluetooth, or cellular capability”与“wireless adapter”，考试中禁止计算器之间通信，红外允许但须隔开；SAT 禁止“Devices with wireless internet capability, Bluetooth, or cellular connectivity”，另禁 CAS 与 QWERTY，指引每年最多改一次。两份都没有提可关闭的无线。CAP-19“不代表自制设备取得任何考试认可” | [AP]、[SAT]；CAPS:56 |
| N13 | DWC2 在 BCM2712（SPI 73，默认关），`dr_mode` 可取 host、peripheral、otg。Pi 5：在 USB-C 电源口，白皮书的步骤是经 40 针供电、强制 peripheral，注又写 Pi 4/5“will usually draw power from the host”。CM5：数据手册写 OTG“not officially documented”，`USB_OTG_ID` 接地为 host；官方新闻（2026-01-21）的 `rpi-usb-gadget` 支持 CM5IO 的 USB-C 口，开启后它只作“USB networking + power input”；J11 兼作电源、设备口与 `rpiboot` | [RPi-Linux] `bcm2712-ds.dtsi:359–370`、`overlays/README:1266–1274`；[WP-OTG] p.4、p.12；[CM5-DS] §2.4.2 p.8–9、p.20；[News]；HW:38 |
| N14 | Linux 按硬件配置分模式开 DMA，也允许无 DMA 的从模式；BCM2712 的 DWC2 是否带内部 DMA（`GHWCFG2`–`GHWCFG4`）：未知 | [RPi-Linux] `dwc2/params.c:18–26`、`:539–555` |
| N15 | 产品上以太网与 DWC2 都只在带盖服务口，DWC2 的 VBUS 隔离；研究写服务口“需要工具才能打开”，连接器与对外口不同系列（KC C17，研究的判断）；Pi 5 开发板的设备模式经 40 针供电，对产品作废（DB29） | A41:145、:164、:206、:274、:324；KC C17 |
| N16 | Windows 自带 CDC ACM、大容量存储与 RNDIS（10/11），NCM 只列 Windows 11 与 Server 2022，没有 ECM；Raspberry Pi 的新闻写“Windows does not include a generic driver for USB Ethernet gadget devices”。macOS：未知 | [MS-USB]；[News] |
| N17 | Linux 参考的规模（计算）：GEM 7,863 行（`GPL-2.0-only`），PHY 1,799；`brcmfmac` 40,614（`ISC`）；`hci_bcm` 与 `btbcm` 2,432（GPL）；`sdhci-brcmstb` 818；DWC2 25,845（12 个文件 `GPL-2.0+ OR BSD-3-Clause`），主机部分 11,691；设备类 ACM 902、NCM 1,813、大容量存储 3,629。网络核心、cfg80211、蓝牙协议栈与 gadget 核心未计。对照：xHCI 29,851（DI 的 H14） | [RPi-Linux] |
| N18 | QEMU 的 DWC2 是“USB host controller emulation”，CI 测不了设备模式；网络栈在 `virtio-net` 上验收（scope:336）。键盘接 RP1 xHCI，采集盒接对外 USB host 口，DWC2 与它们不是同一控制器 | [QEMU] `hw/usb/hcd-dwc2.c:2`；[RPi-Linux] `rp1.dtsi:1121`、`:1138`；DI 的 D3 |

## 以太网（RP1）

候选：RP1 的 GEM 加板上 PHY，在 Pi 5 与 CM5IO 上接 RJ45，在整机上经服务口接实验台；驱动在 0.4「网络与 TLS」。

| 方面 | 以太网（RP1） |
| --- | --- |
| krepi 须实现 | EL0 GEM 驱动：收发描述符环与 DMA 缓冲（经 PCIe 入站窗口，非一致，N3）；中断是 RP1 共享线上的一个源，另立一个绑定，连同 `ETH_CFG` 的中断寄存器（N1、N3）；MDIO 与 PHY：Pi 5 的设备树没有 PHY 中断线，要轮询；CM5 的经 RP1 GPIO37，由持页域转办；时钟与 PHY 复位同样经持页域（N2、N3）。不经 mailbox，不加载固件 |
| 可信基 | 驱动整个进程进可信基，已在名单（约束 7；KA:1117–1118），不新增；PHY 没有可加载的固件（推断） |
| 安全模型 | 只在开发与实验台的网上，对手是该网上的其他主机（SEC:33–35）；镜像投递在 krepi 之外（N4）；krepi 的连接经 0.4 的 TLS 与信任锚（SEC:67–68） |
| CM5 产品（前提） | 没有对外口；服务口的 4 对线不经磁性件，实验台接转接板；装壳后实验台可以经它让 krepi 联网（推断），信号完整性未核对（A41 决策 23 的代价） |
| Pi 5 与开发板 | Pi 5 与 CM5IO 有 RJ45（[Pi5-brief] p.2，[CM5IO-DS] §3.3 p.6）；Pi 5 的 HIL 已在同一网上网络启动（N4） |
| 对 CAP-17 | 产品上没有这条路。开发板上，0.4 的网络栈加本驱动可以先测 0.5「电脑伴侣与交换」的传输与断连恢复（推断）；用户一侧仍要另一种连接 |
| 对 CAP-20 | 同 CAP-17：产品上的课堂传输不走以太网 |
| 对 CAP-15 | 不涉及：GEM 不占 RP1 xHCI 的口，采集盒照旧接对外 USB host 口 |
| 法规与考试 | 产品上没有用户口，不涉及（推断） |
| CI 与实验台 | CI 的 `virtio-net` 只测网络栈；GEM 只在 HIL：接实验台的交换机，与网络启动同一网（推断），可复现 |
| 代价的次序 | 中：GEM 与 PHY 的参考 7,863 + 1,799 行，GPL，只借设计；MXL86110 的驱动未计；网络栈另计，三种技术共用（N17） |
| 0.4、0.5 要交付 | 0.4：scope:336 已列的 Pi 5 驱动与联合验收，加 CM5 的 PHY 与 PHY 中断（推断）；0.5：不用 |
| 未知与确认 | 网络启动交接时 GEM 的状态（[另建议登记](#前提核对)第 2 条）；网络核心的规模（检出 `net/core/` 计数）；服务口无磁性件的走线（kyto 0.2 的试件） |

**推荐只作开发与实验台用途**，理由：

1. **前提排除了用户口**：采纳要先改 A41 决策 23，不在本任务之内（开工记录的停止条件）。
2. **它本来就排在 0.4**：scope:336 与 A35 决策 9 已按 Pi 5 的驱动写，本档只写明它不作用户连接。
3. **联网验收要确定的硬件路径**：QEMU 只测栈；有线的实验台网络在 HIL 上可复现，无线不行。

代价与改选的条件见决策摘要第 1 行；选“不采纳”时，scope:336 的联合验收改经无线，A35 决策 9 的名单与 KA:1117–1118 同改。

## Wi-Fi 与蓝牙

候选：CM5 模块上的 CYW43455，Wi-Fi 经 `sdio2`，蓝牙经 `uarta`；驱动在 0.4「网络与 TLS」。

| 方面 | Wi-Fi | 蓝牙 |
| --- | --- | --- |
| krepi 须实现 | SDIO 主机驱动（SDHCI，可与 0.3「存储栈」共用代码，推断）与 SDIO 功能层；FullMAC 功能驱动：下载固件、CLM 与 NVRAM，命令、事件与帧（N6、N8）；`WL_ON` 经 `gio` 的持页域（N7）；天线选择由固件在交接前设好还是由 krepi 设：未知（N10）；入网认证（WPA2/WPA3）在主机还是由固件卸载：未知 | UART HCI 驱动（3 Mbaud、硬件流控）；下载补丁；`BT_ON` 经同一持页域；HCI 以上的主机协议栈（N7、N8） |
| 可信基 | SDIO 主机驱动进可信基（DMA 是否可用未知，N6；DMA 寄存器在同一窗口，走 PIO 也进，推断）；KA:1117–1118 的“the SD host”要写明 `sdio2`（D6 第 4 处）。功能驱动单独成进程时不编程 DMA，不进（推断，同 DI 的 DF-1）。芯片只经主机控制器的 DMA 到达内存（推断）；芯片固件算不算 SEC:39–40 的“the firmware”：**未知** | `uarta` 没有 DMA 区（N7），驱动不进可信基；补丁同为芯片上的闭源代码，地位同左：未知 |
| 安全模型 | 空口的对手先到芯片固件（推断）；固件不受信时，主机按不受信输入解析它交来的一切；其上经 0.4 的 TLS 与信任锚（SEC:33–35、:67–68） | 配对与 HCI 以上的协议都直接面对空口的对手 |
| CM5 产品（前提） | 唯一用户可达的连接（N15）；外接认证天线；`WL_nDisable` 引到开关或服务口（A41 决策 24 的“或”）；只能拉低，开启即松开，再开启后驱动重新初始化（N9） | 同左，`BT_nDisable` |
| Pi 5 与开发板 | Pi 5 同一芯片（推断），只有板载 PCB 天线（[WP-ANT] p.4），没有关闭脚；CM5IO 用 J3 关（N9） | 同左 |
| 对 CAP-17 | 得到产品上的无线传输（经 IP、0.4 的栈与 TLS）。缺：电脑端应用未立项（scope:545）；入网与开关的界面不在 kosmo 目标全集（检索无命中）；受限模式下拒绝交换（scope:353）。落点：0.4 驱动，0.5「电脑伴侣与交换」 | 不需要：伴侣与交换都走 IP（推断） |
| 对 CAP-20 | 得到课堂分发与回收的传输（多台对一个教师端）。缺：教师端尚未立项（scope:545）；“课堂传输依赖另行设计”（CAPS:57）；考试时须关闭（N12）。落点：0.5「学习活动」 | 不需要 |
| 对 CAP-15 | 不涉及 | 1.0 不需要：采集经 USB 采集盒（约束 4）；商用智能探头经 BLE 在 1.0 之后（KYS:240，A41 DB62，:307） |
| 法规与考试 | 官方天线套件，第三方天线的官方文字不一（N10）；不申请认证，20 cm 与射频暴露豁免未知（N11）；驱动按国家码设法规域（推断），5 GHz 部分信道限室内（KC C07，交 krepi）。考试：AP、SAT 都按无线、蓝牙能力禁止，没有提硬件关闭（N12）；关闭后是否合规、其余考试体系：未知 | 同左；两份政策都单列蓝牙 |
| CI 与实验台 | CI 只测网络栈（QEMU 上没有无线设备，推断）；驱动只在 HIL：要接入点，射频不可控；CM5 板按约束 2 经测试接口开启；Pi 5 回归中只能不上电（`WL_ON` 低，推断） | 实验台要蓝牙对端；其余同左 |
| 代价的次序 | 最大：`brcmfmac` 40,614 行（`ISC`，可以派生），加 SDHCI 一层（`sdhci-brcmstb` 818 行，核心未计）与 cfg80211 一层（未计）；入网认证另计；固件约 0.6 MB 随镜像（N8、N17） | 驱动小（2,432 行，GPL，只借设计），HCI 以上的协议栈未计 |
| 0.4、0.5 要交付 | 0.4：Wi-Fi 驱动（DMA 经授权）、固件与 CLM 随镜像分发、天线选择、入网认证、法规域、关闭线的读法（约束 5）、HIL 判据（约束 2）；0.5：IF-16 与课堂传输经 IP | 不采纳时：不交付，krepi 不给蓝牙上电（`BT_ON` 低，推断） |
| 未知与确认 | `sdio2` 的 DMA 与交接后的天线 GPIO（实机读，0.4）；芯片固件的地位（另建议登记第 1 条）；固件随公开发布的形式（EULA 允许以目标码分发，N8；交负责人，先例 KD-91）；FCC 授权书（FCC EAS 按 2ABCB 查）；考试机构对可关闭无线的态度（书面询问） | 同左；HCI 以上协议栈的规模（检出 `net/bluetooth/` 计数） |

**推荐 Wi-Fi 采纳、蓝牙不采纳**，理由：

1. **按前提 Wi-Fi 是产品上唯一的用户连接**（N15）：不采纳，CAP-17、CAP-20 在产品上就没有传输。
2. **硬件已定**：带无线的 CM5 与外接天线由 A41 决策 21、24 定下。
3. **蓝牙没有 1.0 的使用者**：伴侣与课堂都走 IP，BLE 探头在 1.0 之后；不交付就少一个闭源补丁与一套面对空口的协议栈。

代价见决策摘要第 2 行；考试政策按无线能力禁止，这由硬件决定，不采纳能否改变考试机构的判断：未知。建议 ADR 写明采纳的两个条件：先定芯片固件的地位；做 DMA 的部分进可信基，功能驱动是否单独成进程由 0.4 定。

## USB 设备模式（DWC2）

候选：BCM2712 的 DWC2 作 USB 设备接一台电脑；驱动在 0.4「网络与 TLS」，设备类由 IF-16 规格 ADR 定。

| 方面 | USB 设备模式（DWC2） |
| --- | --- |
| krepi 须实现 | DWC2 设备模式驱动：核心、端点与 FIFO、枚举，内部 DMA 或从模式（N14）；中断 SPI 73；时钟 `clk_usb` 与电源域经谁取：未知；设备类：ACM 或厂商类（不要 IP 栈）、NCM（要 0.4 的网络栈）或大容量存储。无固件 |
| 可信基 | 有内部 DMA 时驱动进可信基；走从模式也一样，因为 DMA 地址寄存器在同一窗口（推断），除非硬件配置不含 DMA（未知，N14）；A35:103 与 KA:1117–1118 的名单都没有它，采纳时要加（D6 第 4 处） |
| 安全模型 | 点对点到一台电脑，即 SEC:67–68 的主机伴侣；大容量存储类让电脑直接写块设备，绕过文件服务与完整性策略（推断） |
| CM5 产品（前提） | 只在带盖服务口，VBUS 隔离，研究写要工具才能打开（N15）；VBUS 隔离时怎样检测连接：未知（推断）；与 usbboot 同一控制器、同一口，分阶段使用（MIG:1244） |
| Pi 5 与开发板 | Pi 5：USB-C 电源口，设备模式时经 40 针供电（DB29 对开发板保留；N13）；CM5IO：J11 兼作电源、设备口与 `rpiboot`，主机口不能供电时可经 J8 接外部 5 V（HW:38） |
| 对 CAP-17 | 产品上用户够不着，没有收益。口可达时：有线、点对点，ACM 或厂商类不要 IP 栈；Windows 10 没有 NCM，macOS 未知（N16）。落点：0.4 驱动，0.5「电脑伴侣与交换」 |
| 对 CAP-20 | 点对点，课堂分发要逐台接线或在教师端加集线器（推断）；产品上同 CAP-17 |
| 对 CAP-15 | 不冲突：DWC2 与键盘、采集盒所在的 RP1 xHCI 是不同控制器，不占对外 host 口（N18） |
| 法规与考试 | 没有射频；所查政策没有把有线口列为禁止的能力，只禁考试中计算器之间通信（N12，推断）；设备描述符的厂商与产品号的来源：未知 |
| CI 与实验台 | CI：测不到（N18）；HIL：实验台的主机经服务口或 J11 枚举，与 usbboot 共用接线，工具要区分两种设备身份（推断） |
| 代价的次序 | 中：DWC2 去掉主机部分约 14,154 行（计算，12 个文件可按 BSD-3-Clause 派生），设备类 902–3,629 行，gadget 核心未计（N17） |
| 0.4、0.5 要交付 | 0.4：设备模式驱动（DMA 经授权）与所选设备类，NCM 时接入网络栈；0.5：IF-16 的 device 一侧（scope:103“USB host 与 device 分开”） |
| 未知与确认 | `GHWCFG2`–`GHWCFG4` 与无 VBUS 时的连接检测（实机）；macOS 与 MTP 的内置支持（读文档或实测）；厂商与产品号；DWC2 路径的一致性（KA 只写 SD 主机与 PCIe） |

**推荐不采纳（1.0 前）**，理由：

1. **按前提不是用户连接**：产品上只在带盖服务口；开发板上的口与电源、usbboot 共用（N13）。
2. **实验台不需要它**：投递靠网络启动与 usbboot（约束 1），联网验收有以太网；不交付就少一个 DMA 驱动。

代价：产品上没有有线的电脑伴侣，考试政策对有线口宽于无线（N12）的好处用不上。改选的条件：负责人处理前提核对第 2 条时要一条用户可达的有线路径，kyto 给 DWC2 一个对外口（改 DB84 与 C19、C20），推荐即改为采纳，设备类由 IF-16 规格 ADR 选。

## 组合下的取舍

各组合共用一份网络栈（0.4）；键盘与采集盒在 RP1 xHCI（DI 的 D3，约束 4），三种技术都不占这些口；DWC2 在任何组合中都是 usbboot 的通道（MIG:1244）。可信基一列只写本提案涉及的 DMA 驱动。

| 组合 | 可信基（参考规模，N17） | 测试负担 | 考试与受限模式 | 口与控制器 | 取舍 |
| --- | --- | --- | --- | --- | --- |
| 以太网 + Wi-Fi/蓝牙 | GEM（已列，约 0.97 万行）+ SDIO 主机；蓝牙 UART 不进 | 有线 HIL 验收网络栈，无线 HIL 只验驱动与入网（推断） | 只有无线用户可达；关闭线接开关还是只到服务口由 kyto 定（约束 2 的“或”），只到服务口时用户只能经软件关闭（推断）；CAP-19 的“所有入口一致执行限制”（scope:51）要含无线（推断） | GEM 在 RP1，Wi-Fi 在 `sdio2`，蓝牙在 `uarta` | 推荐的形：硬件联网验收走有线，用户连接只走 Wi-Fi |
| 以太网 + USB 设备模式 | GEM + DWC2 | 服务口的测试接口两者都有（决策 36） | 产品上都不是用户可达的，没有射频 | 都在服务口；DWC2 与 usbboot 分阶段 | 产品上 CAP-17、CAP-20 没有用户传输 |
| Wi-Fi/蓝牙 + USB 设备模式 | SDIO 主机 + DWC2 | 无线 HIL 加主机枚举 | 口可达时，考试或离线场合关掉无线，有线仍可作伴侣 | 不共用控制器 | 口可达时值得比较：有线作伴侣，无线作课堂；没有以太网时硬件联网验收只经无线或 USB 网络 |
| 三者 | GEM + SDIO 主机 + DWC2 | 最大：三种 HIL 接法 | 同上一行 | 同上 | 只在口可达、又要两条用户路径与有线实验台网络时才合算 |

**结论**：现行前提下用户可达的只有 Wi-Fi，取舍只在“以太网是否作开发与实验台用途”（推荐是）与“蓝牙是否交付”（推荐否）之间；含 USB 设备模式的组合都取决于前提核对第 2 条。

## 未列为候选的做法

- **产品上的 RJ45 或对外以太网口**：约束 1。
- **对外 USB host 口上的网卡、无线或蓝牙适配器**：不在前提之内（约束 1、2），占采集盒与外接键盘所需的口（DA D09 的研究判断），AP 另禁“wireless adapter”（N12）。
- **经对外 USB host 口的 U 盘交换**：不是 D2 的三种技术之一；IF-16 的“USB host 与 device 分开”（scope:103）可以容纳，目标全集检索“大容量存储”没有这一用途的落点，交 IF-16 规格 ADR。
- **板载 PCB 天线**：约束 2 定外接认证天线。
- **DWC2 口兼作对外 host 口**：约束 6。

## 前提核对

按 TS-08 逐条处理可能与前提不合的事实。(i)：相容，写明怎样相容；(ii)：真正不合，交负责人，本任务不改前提。

| # | 事实 | 分类 | 怎样相容，或为何交负责人 |
| --- | --- | --- | --- |
| 1 | CM5 数据手册仍写 OTG“not officially documented”，2026-01-21 的官方新闻把 CM5IO 的 USB-C 口列为 `rpi-usb-gadget` 支持的口（N13） | (i) | 前提（MIG:1260）引的是数据手册对 OTG、即经 `USB_OTG_ID` 切换角色的写法；新闻写的是固定为设备。产品在服务口固定作设备，不靠 ID 脚（推断）；两份文字都支持“只有 DWC2 能作设备”，ADR 并引 |
| 2 | 产品上的 DWC2 只到带盖服务口，VBUS 隔离，以太网同在服务口（N15） | (ii) | 与前提的字面相容（前提只写“走 DWC2”），但 D2 要写对 CAP-17、CAP-20 的影响：按 DB84 与决策 23、36，产品上用户可达的连接只剩无线，而考试政策禁的正是无线能力（N12），A41 决策 24 的理由也写“硬件关闭让离线使用可以在硬件上断开无线”。产品要不要一条用户可达的有线伴侣路径，前提与 kyto 的决定都没有回答；它决定第 3 项的推荐与 Wi-Fi 是否必选。交负责人复核 |
| 3 | `WL_nDisable`、`BT_nDisable` 只能拉低，软件驱动在内部拉高，再开启须重新初始化（N9） | (i) | “可以硬件关闭”成立：接地即关；“经测试接口开启”读作松开拉低，不是驱动为高；驱动的读法属 0.4（约束 5）；开关电路属 kyto（KC C07“工程要点”的外部下拉或开关） |
| 4 | 天线在启动时由 AON GPIO5、6 选，默认板载（N10） | (i) | 外接认证天线是 kyto 的硬件；在 krepi 下由谁设两根线是未知，记入 Wi-Fi 的 0.4 交付项；两种天线都预先批准（[WP-ANT] p.4），选错只影响性能（推断）；该页的持页域与 KD-192 同类 |
| 5 | 官方文字两处不一：第三方天线的认证协助（N10）；Pi 5 设备模式的供电（N13） | (i) | 前提用官方套件，两种写法都不适用；Pi 5 按 DB29 经 40 针供电，即白皮书的步骤，产品上 VBUS 隔离。引用时并列 |
| 6 | 事实底稿把 Pi 5 的 PHY 型号记为未知 | (i) | HW:35 已写 BCM54213，PCB 第 7 版起为 MXL86110（PCN 65）；记入以太网的代价 |
| 7 | 两份考试政策按“无线能力”禁止（N12） | (i) | 前提不承诺考试使用（CAPS:56）；带无线的硬件由 A41 决策 21、24 定，krepi 不交付驱动能否改变考试机构的判断：未知；作为第 2 项的取舍写进摘要 |

**登记为发现的位置（TS-08，(ii)）**：第 2 条（产品上没有用户可达的有线连接）。建议归属：负责人在本任务的 ADR（D4）中答复；答复为“需要”时，kyto 目标全集「连接方式硬件」「CM5 载板首版」（C07、C17、C19、C20，改 DB84），krepi 0.4「网络与 TLS」（DWC2 设备模式驱动）与 0.5「电脑伴侣与交换」（IF-16 的设备类）。编号由协调者分配。

另建议登记两处（协调，不是前提不合；编号由协调者分配）：

- **无线芯片固件的地位**：SEC:39–40 受信“the firmware”，SEC:176 不覆盖“malicious or defective firmware”，都没有区分 SoC 的固件与外设芯片上的固件；CYW43455 的固件闭源、在芯片上自主运行、直接面对空口（N8）。建议归属：采纳 Wi-Fi 时 ADR 先写读法，krepi 的 `docs/security.md` 随 0.4「网络与 TLS」实例化写明。
- **网络启动之后 GEM 的状态**：固件一致性约定 FC-1 写进入内核之后除所列各方外“没有主控写内存”（A35 决策 10，KA:116–119），网络启动后的 GEM 也在其内；约定的检测只有 cache-on 测试（A35 决策 10“检测与缩小”），测不到 GEM 残留的 DMA（推断）。实验台以网络启动为主（约束 1），与是否采纳以太网无关；与 KD-99 的显示交接同类。建议归属：0.2「CM5 板级支持」实例化与 Pi 5 的固件版本复验；确认办法：读 rpi-eeprom 的发布说明，或在实机上于交接后读 GEM 的 DMA 状态寄存器。

## 对已排任务的影响

推荐下没有一格要改判据。

| 任务或条目 | 推荐下 | 其他档下 |
| --- | --- | --- |
| `kyto/0.1/E00/T02`（电源） | 不影响：产品的设备模式在服务口、VBUS 隔离，DB29 对产品作废（A41:274） | USB 设备模式采纳且口改为用户可达：该口的供电角色交该任务复核（推断） |
| `kyto/0.1/H00/T00`–`kyto/0.1/H00/T03` | 不影响：Pi 5 的网络启动由 EEPROM 完成（N4） | 同 |
| `kyto/0.1/E00/T00`、`kyto/0.1/E00/T01`、`kyto/0.1/E00/T03`、`kyto/0.1/E00/T04` | 不影响：输入路径假设在批 1，不含 DWC2（DI 的 D3） | 同 |
| `krepi/0.1/V00/T10`（`tcb.json`） | 不影响：0.1 的 DMA 一类只有 EL1 固定区（A35:105） | 同 |
| `kosmo/0.1/F00/T03` D5 | 不影响：锚 T04 的复核只涉及显示栈（KO:33）；入网与开关的界面不在 kosmo 目标全集，ADR 合入后告知 kosmo | 蓝牙采纳时另有配对的界面 |
| kyto 目标全集「连接方式硬件」（KYS:104，未实例化） | 前提含本 ADR；按 Wi-Fi 实装天线与关闭线，DWC2 只作服务口不变 | USB 设备模式采纳：要用户可达的口，改 DB84 |

## D4 预览

D4 在 ADR 提交中逐行处置分母清单的 71 行（批 3，范围按开工记录“执行者写定”第 7 项）。批 1 的 [D4 预览][di-d4] 把 22 行归批 2；:347、:533 两批都涉及，已计入批 1 的分组，这里只写连接方式的一半。下表按推荐写。

| 组 | 行 | 推荐下的改法或结论 | 其他档下 |
| --- | --- | --- | --- |
| 须更新（9） | :49、:329、:336、:347、:353、:355、:425、:452、:535 | :49 的“连接方式”写所定的用户连接（Wi-Fi）与 ADR；:329、:347 的连接方式一半加 ADR；:336 的“按连接方式决定交付的无线或 USB 设备模式驱动”改为 Wi-Fi 驱动（CYW43455 经 `sdio2`，含固件与天线选择），以太网驱动加“只作开发与实验台用途，含 CM5 的 PHY”，已有工作列写 Wi-Fi 驱动为新增，前提列写 ADR；:353、:355 的传输写经 Wi-Fi；:425、:452 的待决定列结案；:535 写“产品的用户连接为 Wi-Fi，蓝牙与 USB 设备模式不采纳，DWC2 只作服务口”与 ADR | 以太网不采纳：:336 删去以太网驱动，联合验收改经无线。USB 设备模式采纳：:336 加 DWC2 设备模式驱动，:353 加 USB，:535 写 DWC2 的用户口（kyto 改 DB84 之后）。Wi-Fi 不采纳：:336 删去无线，:353、:355 按前提核对第 2 条的处置写 |
| 视决定而改（3） | :103、:428、:541 | :103 不改（仍容纳以后的设备模式与 U 盘）；:428 加 0.4「网络与 TLS」为课堂传输的前提；:541 不改 | USB 设备模式采纳或只作实验台用途：:541 加 DWC2 设备模式在 J11 与服务口上的接法；Wi-Fi 不采纳：:428 不改 |
| 只核对（12） | :47、:52、:318、:354、:421、:422、:423、:424、:451、:458、:462、:533 | CAP-15 与 IF-15 经 USB 采集盒，三种技术都不占对外 host 口（:47、:354、:423、:451、:533）；:318 即约束 1；:421、:458 只经「网络与 TLS」相关；:52、:422、:424、:462 不涉及连接方式 | 蓝牙采纳：:423 仍不改（BLE 探头在 1.0 之后） |

9 + 3 + 12 = 24，即批 1 所列的 22 行加 :347、:533。

## D6 预览

D6 在 ADR 合并后改写 KA 的 6 处（批 4，1 个 krepi PR）。拟文按公开文字的规则：英文，不写规划编号、候选比较与决策过程。下表只写连接方式的部分，显示与输入的部分见批 1 的 [D6 预览][di-d6]。

| # | 位置 | 按推荐的处理 |
| --- | --- | --- |
| 1 | KA:1235–1237 待决条目 | 两份提案都决定后整条移出（批 1 已写）；连接方式一半随之移出 |
| 2a | KA:1151–1169 Display 条 | 不涉及 |
| 2b | Not covered here 之前 | 在批 1 的 Input、Development display 两条之后加 Connections 一条（拟文 2b） |
| 3 | KA:1170–1181 Not covered here | 末尾加一句（拟文 3）；网络栈与电脑伴侣的协议不由该节所指的域页面写定，所以单写一句，不并入列举 |
| 4 | KA:1111–1130 Trusted base | “the SD host and Ethernet”改为“the SD host controllers, for storage and for the Wi-Fi chip, and RP1 Ethernet”；USB 设备模式采纳时加“the driver of the BCM2712 USB 2.0 controller in device mode”；芯片固件的地位按 ADR，未定时不写 |
| 5 | KA:119–122 固件留下的扫描 | 不涉及；网络启动后的 GEM 见另建议登记第 2 条 |
| 6 | KA:29–39 保护域表 | 不涉及：连接驱动在 0.4 才有 |

只核对的 KA:1034（“an Ethernet interrupt source that krepi does not own”）是现状，0.4 交付以太网驱动之前照旧成立，不改。

拟文 2b：

```markdown
- **Connections.** A Compute Module 5 product offers its users Wi-Fi, on
  the CYW43455 chip of the module, which the BCM2712 reaches through an SD
  host controller and whose firmware the driver loads. It offers no
  Ethernet port, Bluetooth or USB device mode: Ethernet reaches only a
  covered service port, through which a registered bench boots the device
  over the network before krepi runs, and the BCM2712 USB 2.0 port serves
  only USB boot and recovery. On the Pi 5 and on development boards, RP1
  Ethernet connects the device to development and bench networks.
```

拟文 3（接在“lists what a release declaration trusts.”之后）：

```markdown
The network stack and the protocols between the device and a computer are
outside these rules.
```

链接：Devices and DMA 一节已链接 `docs/domains/README.md#domains`（KA:1178–1179）；不新建页面。

## 不在本提案

照抄任务行（P:248）：网络栈（0.4「网络与 TLS」）；电脑伴侣（0.5「电脑伴侣与交换」）；显示与输入一侧（批 1）。另有：两脚拉低时的读法（0.4，MIG:1426）；协议、设备类与课堂传输（IF-16 规格 ADR、CAP-20 产品规格 ADR）；电脑端与教师端组件（scope:545）；CM5 变体（A41 决策 21）；天线、开关与服务口的电路（kyto）；无线 HIL 运行的授权范围（0.4）。

## 参考文献

本次只读核对过的来源（2026-11-15）；副本在工件目录 `artifacts/krepi/f01-t04/sources/`，SHA-256 全值登记在 `batch2/facts.md` 的出处清单，这里写前 12 位。PDF 写页脚印的页码。

- [RP1] Raspberry Pi Ltd，RP1 Peripherals，release 1.1（2023-11-07）：第 7 章 p.81；表 141、142 p.84–85。`87fb7b24e8d9`。
- [CM5-DS] Raspberry Pi Ltd，Compute Module 5 数据手册，Release 3（构建 2026-06-08）：§2.1–§2.1.2 p.6；§2.2 p.7；§2.4.2 p.8–9；引脚表 p.19、p.20。`80070fefd8db`。
- [CM5IO-DS] Raspberry Pi Ltd，CM5 IO Board 数据手册，Release 3（构建 11/09/2026）：§3.3 p.6；§5.2 p.8。`4fd7f9edea38`。
- [Pi5-brief] Raspberry Pi Ltd，Raspberry Pi 5 产品简介：p.2 的规格表。`f1ca525452e6`。
- [RPi-Linux] raspberrypi/linux，`rpi-6.12.y`@`ab4372076bb840600e522ae776887ae2bc488fa6`：`arch/arm64/boot/dts/broadcom/` 下的 `rp1.dtsi`、`bcm2712-ds.dtsi`、`bcm2712-rpi-5-b.dts`、`bcm2712-rpi-cm5.dtsi`；`include/dt-bindings/mfd/rp1.h`；`arch/arm/boot/dts/overlays/README`；`drivers/usb/dwc2/params.c`；`drivers/net/wireless/broadcom/brcm80211/brcmfmac/`；行号见各事实。行数按该提交的 `drivers/net/ethernet/cadence/`、`drivers/net/phy/broadcom.c`、`brcmfmac/`、`drivers/bluetooth/hci_bcm.c` 与 `btbcm.c`、`drivers/mmc/host/sdhci-brcmstb.c`、`drivers/usb/dwc2/` 与 `drivers/usb/gadget/function/` 的三个设备类计。https://github.com/raspberrypi/linux/tree/ab4372076bb840600e522ae776887ae2bc488fa6
- [RPi-doc] raspberrypi/documentation@`c6a64966af136da21a1e55551c5a395cb6987fce`：`documentation/asciidoc/computers/raspberry-pi/` 下的 `boot-net.adoc:5`、`:9` 与 `eeprom-bootloader.adoc:80–135`。https://github.com/raspberrypi/documentation/tree/c6a64966af136da21a1e55551c5a395cb6987fce
- [RPi-fwnf] RPi-Distro/firmware-nonfree，`trixie`@`5d2295b633d94641253e16ba90fc847436fc9d4a`：`debian/copyright:597–599`、`:2152–2158`、`:2186–2193`；`debian/added-firmware/` 的链接与大小（`git ls-tree -l`）。https://github.com/RPi-Distro/firmware-nonfree
- [RPi-bluez] RPi-Distro/bluez-firmware，`pios/trixie`@`cdf61dc691a49ff01a124752bd04194907f0f9cd`：`debian/copyright:19–30`；`BCM4345C0.hcd` 的大小。https://github.com/RPi-Distro/bluez-firmware
- [WP-OTG] Raspberry Pi Ltd，RP-009276-WP，“Using OTG mode on Raspberry Pi SBCs”，release 1（2025-10-01）：p.4；p.12 的速查表与注 1。`e3bd30c6befb`。
- [WP-ANT] Raspberry Pi Ltd，RP-009763-WP，“Integrating third-party antennas in Raspberry Pi’s key markets”（版本表第 2 版 2026-09-12）：p.4；p.9。`96fac8add943`。
- [News] Raspberry Pi 新闻，“USB gadget mode in Raspberry Pi OS: SSH over USB”（2026-01-21）：“Important hardware note”“Supported boards”“Windows driver requirement”。`7907b78ad99e`。https://www.raspberrypi.com/news/usb-gadget-mode-in-raspberry-pi-os-ssh-over-usb/
- [FCC-SDoC] Raspberry Pi Ltd，RP-007497-CF-1，CM5 的 FCC 符合性声明（2024-11-22）：p.1。`f52fa40de99d`。
- [MS-USB] Microsoft Learn，“USB device class drivers included in Windows”（页内更新于 2025-06-13）：类驱动表。`2d1ebb283527`。https://learn.microsoft.com/en-us/windows-hardware/drivers/usbcon/supported-usb-classes
- [AP] College Board，“AP Exams Calculator Policy”（页内为 2026-27 批准清单）：“Unapproved Calculators and Technology”。`b6434b711688`。https://apcentral.collegeboard.org/exam-administration-ordering-scores/administering-exams/exam-policies/calculator-policy
- [SAT] College Board，“SAT Suite of Assessments Calculator Policy”（页内无日期）：“Prohibited Calculators”与 FAQ 末段。`0368e8bff360`。https://satsuite.collegeboard.org/sat/what-to-bring-do/calculator-policy
- [QEMU] QEMU `v8.2.2`（`11aa0b1ff115b86160c4d37e7c37e6a6b13b77ea`，krepi CI 所用的版本）：`hw/usb/hcd-dwc2.c:2`。https://gitlab.com/qemu-project/qemu/-/tree/v8.2.2
- krepi@`177503e`：`docs/architecture.md`（KA）与 `docs/security.md`（SEC），行号见正文。

[plan]: ../../plans/krepi-0.1.md
[mig]: ../../plans/krepi-id-migration.md
[ts]: ../../plans/krepi-target-scope.md
[sr]: ../../progress/history/krepi/2026-11-15-f01-t04-start.md
[caps]: ../product/capabilities.md
[hw]: ../architecture/hardware-platform.md
[ky]: ../../plans/kyto-0.1.md
[kys]: ../../plans/kyto-target-scope.md
[kos]: ../../plans/kosmo-target-scope.md
[kc]: ../research/kyto-target/c-carrier-interconnect.md
[da]: ../research/kyto-target/d-acquisition-expansion.md
[di]: krepi-display-input.md
[di-d4]: krepi-display-input.md#d4-预览
[di-d6]: krepi-display-input.md#d6-预览
[a35]: ../decisions/0035-krepi-storage-boot-device-trust.md
[a39]: ../decisions/0039-kyto-form-families-and-cm5-platform.md
[a41]: ../decisions/0041-kyto-long-term-plan.md
