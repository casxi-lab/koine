---
kind: proposal
task: krepi/0.1/F01/T04
batch: 1
criteria: [D1, D3]
status: decided
decided_by: [ADR-0049]
---

# krepi 的开发显示路径、显示与输入驱动的形态与渲染路径的硬件一侧：比较提案

- **性质**：`krepi/0.1/F01/T04` 批 1 的比较提案，覆盖判据 D1 与 D3，交负责人决定。按[开工记录][sr]“开工时的决定”第 3 项，D1 的三项各至多 3 个候选、各一张比较表；标“推荐”的是起草建议，不是决定。D3 只写接口假设，不选器件。决定由 ADR 记录（D4、D5，批 3），规则再写进 krepi 的架构页（D6，批 4）。本提案不增加任何任务的交付物或判据（TS-01）。连接方式（D2）在批 2 的 `docs/proposals/krepi-connections.md`，决策摘要分开编号。
- **基线**：casxi-build `main@5ae0f45`；`6c6c60a`（开工记录的基线）之后只改了记录、状态页与元数据检查，所引计划、ADR 与提案的行号不变。krepi `main@177503e`，只读。上游资料只读核对（2026-11-15），副本在工件目录 `artifacts/krepi/f01-t04/sources/`，不入库；没有构建或运行上游代码，没有上实机（TS-11）。
- **比较输入**：按开工记录，DS@`6c6c60a`（正文同 `00cd3d2`）、SC@`6c6c60a`（`4e25486`）、KB@`6c6c60a`（`49ef39d`）；A45 决策 42 的四种像素格式与 kosmo 的 UD-28、UD-32 只作参考。
- **章节**：D1 → [第 1 项](#第-1-项开发显示路径d1)、[第 2 项](#第-2-项显示与输入驱动的形态d1)、[第 3 项](#第-3-项渲染路径的硬件一侧d1)，各一张比较表与“未列为候选的做法”；D3 → [接口假设](#d3-产品屏与键盘的接口假设)；[分界核对](#分界核对)按 MIG:926 处理事实与分界可能不合之处；[对已排任务的影响](#对已排任务的影响)、[D4 预览](#d4-预览)、[D6 预览](#d6-预览)是为 ADR 准备的材料。
- **写法**：引号内是原文；“推断”是本文的分析；“未知”后写确认的办法；方括号键见[参考文献](#参考文献)。缩写同开工记录（下表），`KA:行` 指 krepi 的 `docs/architecture.md`@`177503e`。H1–H17 是[硬件与软件事实](#硬件与软件事实)的编号；DD、DF、RP 是三项的候选编号。

| 缩写 | 文件 | 缩写 | 文件 |
| --- | --- | --- | --- |
| P | [`plans/krepi-0.1.md`][plan] | A05 | [`docs/decisions/0005-rust-microkernel.md`][a05] |
| MIG | [`plans/krepi-id-migration.md`][mig] | A31 | [`docs/decisions/0031-kyma-kyto-hardware-line.md`][a31] |
| scope | [`plans/krepi-target-scope.md`][ts] | A33 | [`docs/decisions/0033-kosmo-long-term-plan.md`][a33] |
| ST | [`progress/projects/krepi-0.1.md`][st] | A35 | [`docs/decisions/0035-krepi-storage-boot-device-trust.md`][a35] |
| DS | [`docs/proposals/kosmo-display-stack.md`][ds] | A39 | [`docs/decisions/0039-kyto-form-families-and-cm5-platform.md`][a39] |
| SC | [`docs/proposals/kyto-screen-landscape.md`][sc] |  |  |
| KB | [`docs/proposals/kyto-keyboard-landscape.md`][kb] | A45 | [`docs/decisions/0045-kosmo-framework-rendering-determinism.md`][a45] |
| MK | [`docs/architecture/microkernel.md`][mk] | KO | [`plans/kosmo-0.1.md`][ko] |
| KY | [`plans/kyto-0.1.md`][ky] |  |  |

## 决策摘要

负责人要决定 3 项，每项选 1 个候选；三项之间没有“随第 n 项”的约束。D3 的两句话中，含的各项由第 1、2 项的结论与 kyto 两份提案的接口列推出；不含的各项（RP1 的 SPI 与 DPI、经 RP1 GPIO 的矩阵扫描）是另做的选择，在 ADR 中由负责人逐项批准（BCM2712 的 DWC2 已由 MIG:1272 排除），也约束尚未写提案的翻盖。

| # | 决定项 | 候选 | 推荐 | 主要理由 | 选其他候选时 |
| --- | --- | --- | --- | --- | --- |
| 1 | 开发显示路径（QEMU 的开发显示设备由本任务选定，A35:82；Pi 5 的开发显示） | DD-1 `virtio-gpu-device` 加 HDMI0；DD-2 `ramfb` 加 HDMI0；DD-3 `virtio-gpu-device` 加 RP1 DSI 上的 Touch Display 2 | DD-1 | 就是现行假设（scope:290、:292，SC:225，KY:95），不改其他任务的判据；virtio-gpu 有带 fence 的完成、多输出与 EDID，CI 上能测输出枚举与提交，后备不要求连续；A35 决策 6、9 已为它写好分页与可信基 | DD-2：QEMU 一侧最小，但同样进可信基，没有任何事件，缓冲要连续，回收前只能改指停车缓冲，生效时刻不可知，旧缓冲不能确认排空。DD-3：开发显示与产品屏同路径，但 Pi 5 上的采集要改为相机（KY:95 经 kyto 的计划变更），面板协议只有参考源码，横用要旋转；R04 在 DSI 屏上横用时，kosmo 目标全集 S10 的产品屏方向要从 0.5 提到 0.4（kosmo 的计划变更），或者 R04 竖用、不旋转。与第 2、3 项都相容 |
| 2 | 显示与输入驱动的形态（含保留停止键的路径） | DF-1 显示按引擎分进程，输入的主机控制器驱动与类驱动分进程；DF-2 显示按引擎分进程，每个主机控制器一个含类驱动的进程；DF-3 显示与输入各一个进程 | DF-1；停止键带内与独立 RP1 GPIO 线都允许 | 共页只要求按引擎同域（H12、H13）；按控制器故障边界拆域（MK:64）；报告解析与输入设备服务不进可信基；Redox、Genode 同形（H14）；两条停止键路径的长按都由登记该键的输入驱动识别 | DF-2：少一个内部协议，但 HID 解析进可信基；DF-3：kosmo 只面对两个实例，但一处失效带走全部输出或全部输入，且与 MK:64、:144 的按控制器拆域不合（MK:144 允许“必要时共用一个受信驱动域并记录影响范围”，而 DF-3 的合并没有共页一类的必要，H12、H13）：选它须在 ADR 同一提交改 `docs/architecture/microkernel.md`；MK:64 若视为已定约束，则按开工记录的停止条件先经计划变更或新 ADR。停止键一行：独立线在 DF-1 中登记到与 USB 无关的 GPIO 按键驱动，xHCI 驱动卡住时仍有效；在 DF-2、DF-3 中由含 xHCI 的进程识别，随它一并失效。与第 1、3 项都相容 |
| 3 | 渲染路径的硬件一侧 | RP-1 CPU 软件渲染；RP-2 CPU 渲染加 HVS 平面合成；RP-3 VideoCore VII（V3D 7.1）渲染 | RP-1 | kosmo 一侧已取 CPU 软件渲染（DS:121），不触发 L7；HDMI 与 DSI 同一路径；按 kosmo 所选 vello_cpu 的 Pi 5 参考测量（单核，只含客户端渲染与格式转换），2D 场景都在 16.7 ms 的帧周期之内，最慢的 S3 长段落约 8.9–10.6 ms（A45:437–448）；V3D 没有公开规格 | RP-2：只在 HDMI 上有效，0.2 仍是单平面子集，平面在 0.2 之后以 IF-24 的扩展加入，复核 L8、L10。RP-3：触发 L7 与 G03 时点的复核，V3D 驱动进可信基而 GPU MMU 不按客户隔离，QEMU 上不可测。与第 1、2 项都相容 |

推荐组合 DD-1、DF-1、RP-1 下：

- **kosmo 的复核**（开工记录“执行者写定”第 4 项）：事件形态不变，不触发 L4；不触发 L7；不改扫描输出格式的集合，不触发 L8；各输出的扫描格式与“每个显示引擎、每个 HID 设备的类驱动、I²C 键盘驱动与 GPIO 按键驱动各一个服务实例”是 `kosmo/0.1/F00/T03` D3（L10）的输入，由其 D5 吸收（KO:116–117）。受影响的 `kosmo/0.1/F08` 任务：未见（QEMU 的 virtio-gpu 没有 16 位格式，kosmo 输出格式的转换由 `kosmo/0.1/F08/T02` D3 的转换金样覆盖，推断）。
- **kyto 的条件**：显示接口假设含 RP1 的 DSI，SC:372 成立，屏的推荐默认不变；输入路径假设含 RP1 xHCI 上的 USB HID，KB:531–532 成立，键盘的推荐默认不变。选 DD-3、DF-2 或 DF-3 不改这两句。
- **D5 的预备**：各候选都不在 0.1 新增内核入口，新增的是 0.2 起的 EL0 驱动与设备服务。

## 已定约束与硬件事实

### 已定约束

候选都在开工记录“执行者写定”第 3 项的约束之内，本提案不重开。

| # | 约束 | 来源 | 本提案怎样对待 |
| --- | --- | --- | --- |
| 1 | 分界：显示设备服务提供输出枚举、扫描缓冲的分配、原子提交、完成与 vblank 事件；输入设备服务提供规范化事件（HID 用法码、按下与释放、IRQ 时间戳、成包与丢失标记）与设备描述；kosmo 服务器是持有者；模式的策略在 kosmo、执行在驱动；0.2 的最小帧缓冲子集；保留最后一帧；最小恢复客户端 | MIG:924；A33 决策 18 | 各候选的服务都按此写；可能不合之处见[分界核对](#分界核对) |
| 2 | 保留停止键的长按由 krepi 输入驱动识别、直通 root supervisor，服务器无响应时仍有效；短按经服务器 | MIG:925；A33 决策 20 | 第 2 项只比较长按经哪条线进入输入驱动 |
| 3 | MMIO 按页映射，同页的设备整页授一个域，共享寄存器由持页域转办；QEMU 的开发显示若用 virtio-gpu，与 VirtIO-blk 放进不同页的槽，做不到时那一页保留 EL1 守卫 | A35 决策 6（:76–83） | 第 2 项的共页一行；DD-1、DD-3 |
| 4 | IRQ 经通知位，arm、ack 带 epoch；显示驱动的完成与 vblank 中断各一个绑定 | A35 决策 7（:84–91） | 第 1 项的事件一行 |
| 5 | 扫描缓冲是显示设备服务按模式为持有者申请的 DMA 缓冲对象，连续性按控制器；回收前先停止扫描或换到别的缓冲 | A35 决策 8（:92–100） | 第 1 项的缓冲一行（KD-98） |
| 6 | 编程 DMA 的驱动整个进程在可信基（TB-1），名单含 Pi 5 的显示驱动、xHCI 与“QEMU 的开发显示（若用 virtio-gpu）” | A35 决策 9（:101–107） | 各项的可信基一行 |
| 7 | 交接时仍在进行的扫描只读固件保留区，直到显示驱动停止或接管它，否则那段内存按 R3 隔离 | A35 决策 10（:109） | 第 1 项的交接一行（KD-99） |
| 8 | 显示驱动是 mailbox 服务的客户；对所有客户拒绝帧缓冲分配标签，扫描缓冲不经 mailbox 取得；标签清单在 0.2 冻结 | A35 决策 11（:114–120） | 固件帧缓冲不列为候选；`NOTIFY_DISPLAY_DONE` 进显示驱动的标签清单 |
| 9 | R04 的 System 侧收据用 Pi 5 开发显示与登记型号的 USB 键盘 | A31 决策 9（:101–104） | 各项的 R04 一行 |

### 硬件与软件事实

| # | 事实 | 来源 |
| --- | --- | --- |
| H1 | QEMU `virt` 没有默认显示设备，文档推荐 `virtio-gpu-pci`，理由是只有它在 KVM 下正确工作；krepi 的 CI 以 TCG 运行，加 `-display none` | [QEMU] `virt.rst:72–76`；krepi `docs/conventions/testing.md:546–549` |
| H2 | `virt` 有 32 个 virtio-mmio 传输，`0x0a00_0000` 起每个 `0x200` 字节，每页 8 个，各一条边沿 SPI；`-device` 落在基址递减的空闲传输上；`force-legacy` 默认为真，legacy 布局下设备只给出低 32 位特性 | [QEMU] `virt.c:159–160`、`:1052–1116`，`virt.h:44`，`virtio-mmio.c:161–167`、`:750` |
| H3 | virtio-gpu 2D：后备在客体内存，以 `RESOURCE_ATTACH_BACKING` 的散列表给出，不必连续；完成就是控制队列的应答，置 fence 时处理完才应答；设备事件只有显示配置改变，没有 vblank；8 种 32 位格式，没有 16 位；`max_outputs` 默认 1（至多 16），有 `edid` 位；2D 后端的 3D 要客体自带软件渲染 | [VIRTIO] §5.7.4、§5.7.6；[QEMU] `virtio-gpu.c:1013–1080`，`include/hw/virtio/virtio-gpu.h:164–166`，`include/standard-headers/linux/virtio_gpu.h:236`，`virtio-gpu.rst:31–47` |
| H4 | `ramfb`：没有 DTB 节点，要求 fw_cfg 带 DMA；客体经 fw_cfg 文件 `etc/ramfb` 写 28 字节配置（地址、fourcc、flags、宽、高、步长），QEMU 每次刷新都把该地址整屏读作显示面；没有完成事件、vblank 或中断；无效配置被忽略，没有停止命令；格式为 RGB888、ARGB8888、XRGB8888、XBGR8888、ABGR8888 | [QEMU] `ramfb.c:22–29`、`:80–155`，`sysbus-fdt.c:474`、`:497`，`fw_cfg.rst:179–235`，`qemu-pixman.c:96–102` |
| H5 | `bochs-display`：PCI 设备，像素在 BAR0 的设备显存中，不做 DMA、没有中断，只有 RGB565 与 XRGB8888 | [QEMU] `bochs-display.c:165–178`、`:270–296` |
| H6 | QMP `screendump` 可指定 `device` 与 `head`，输出 PPM 或 PNG；只在带 pixman 的构建中存在 | [QEMU] `qapi/ui.json:159–204` |
| H7 | BCM2712 的显示（Linux）：HVS 窗口 `0x1a000`，通道 0–2 的帧结束经 `disp_intr`（SPI 97，MOP、MOPLET 共用），经 IOMMU4；像素阀 0（SPI 101）接 HDMI0；时钟经固件 `SET_CLOCK_RATE`（M2MC、PIXEL_BVB、CORE、DISP）；EDID 经 DDC；未接 HDMI 启动时 HSM 频率为 0，访问寄存器会锁总线，Linux 设 M2MC 下限；官方资料不写 HVS 的寄存器与平面 | [RPi-Linux] `bcm2712.dtsi:292–324`、`:612–623`，`bcm2712-rpi-5-b.dts:276–291`，`clk-raspberrypi.c:94–117`；[RPi-doc] `bcm2712.adoc:5` |
| H8 | HVS 的平面每个颜色分量只有一个指针字加步长，vc4 的缓冲是单一 DMA 地址的对象，主总线 `dma-ranges` 恒等，所以不编程 IOMMU4 时扫描缓冲须物理连续（推断，KD-98）；DMA 掩码 36 位 | [RPi-Linux] `vc4_plane.c:2194–2212`，`vc4_drv.c:89`、`:335–338`，`bcm2712.dtsi:429–444` |
| H9 | HVS 平面是显示列表中的条目，Linux 共建 16 个叠加平面，可分给任一非写回的 CRTC，另有每个 CRTC 的主平面与光标平面；格式含 kosmo 的四种（名称的对应为推断），混合含预乘；旋转只有 0°、180° 与镜像；缩放比例上限未知 | [RPi-Linux] `vc4_plane.c:33–240`、`:2775–2786`、`:2809`、`:2831–2853`、`:2871–2877` |
| H10 | 交接：vc4 先移走同一显示上的帧缓冲驱动，发 mailbox 标签 `NOTIFY_DISPLAY_DONE`（`0x00030066`），再关掉使能位仍置位的像素阀；HVS 显示列表的前 32 字留给引导程序；`disable_splash` 默认 0；官方资料不写交接时固件是否仍在扫描、缓冲在哪里 | [RPi-Linux] `vc4_drv.c:390–404`，`raspberrypi-firmware.h:100`，`vc4_crtc.c:553–612`，`vc4_hvs.c:1570–1583`；[RPi-doc] `boot.adoc:92–94` |
| H11 | RP1：两个 DSI 与两个 CSI-2 接两个共用的 4 线 D-PHY；Linux 只以视频模式送像素；扫描 DMA 只有一个 64 位基址加步长，新地址在下一个 vsync 生效，DMA 中断给出 vblank；单平面，格式 XRGB8888、XBGR8888、ARGB8888、ABGR8888、RGB888、BGR888、RGB565，没有旋转与缩放；时钟来自 RP1 的时钟块，不经 mailbox；不编程 IOMMU5 时缓冲须在 PCIe 入站窗口上连续（推断） | [RP1] 第 1 章 p.4、第 8 章 p.88；[RPi-Linux] `rp1_dsi.c:103–141`、`:291–307`，`rp1_dsi_dma.c:395–406`，`rp1.dtsi:1152–1181` |
| H12 | BCM2712 的共页（下文的地址是设备树 soc 总线地址，CPU 物理地址加 `0x10_0000_0000`，`bcm2712.dtsi:189–191`）：两路 HDMI 的 `csc` 与 DVP 时钟复位块同页，共用 `hd` 段；HDMI0 的 `cec`（`0x7d51_0800`）与 `aon_intr`（HPD、CEC 的二级控制器）、AON 引脚复用同在 `0x7d51_0000` 页（AON GPIO 本身在另一页）；DDC0、DDC1、`bsc_irq`、`main_irq` 与 GPIO 块 `gio` 同在 `0x7d50_8000` 页；CM5 的 `PWR_BUT` 是 `gio` 20，拉低超过 5 秒强制关机 | [RPi-Linux] `bcm2712.dtsi:259–261`、`:284–290`、`:326–427`，`bcm2712-ds.dtsi:191–194`、`:215–217`，`bcm2712-rpi-cm5.dtsi:390–398`；[CM5-DS] §2.12.2 表 3 |
| H13 | RP1 的共页：DSI0 与 CSI0 共用 MIPI0 配置页与一条中断（MIPI1 同）；DPI 与 VEC 共用配置页与中断；GPIO 与 xHCI 是不同的块与中断，但经同一 PCIe 链路与 MSI-X | [RP1] 表 2 p.9–10、表 145 p.89、§6.2 p.80；[RPi-Linux] `rp1.dtsi:1018–1046`、`:1152–1225` |
| H14 | RP1 有两个 xHCI，只作主机；主机驱动在主机内存中建 DCBAA、各环、上下文与 scratchpad，由控制器经 DMA 读写；Linux 的 xhci 合计 29,851 行、usbhid 4,833 行（计算），usbhid 在内核中经 usbcore 取报告；Redox 的 `xhcid` 与 `usbhidd` 是分开的守护进程，Genode 的 USB HID 驱动是单独的组件 | [RP1] 第 5 章 p.62；[RPi-Linux] `xhci-mem.c:44`、`:2458–2484`，`hid-core.c:1158–1159`；[Redox]；[Genode] |
| H15 | RP1 GPIO 可在去抖后电平或滤波后边沿上中断，电平中断要启用 IACK，经 MSI-X 送主机；I²C 一个控制器一页 | [RP1] §3.1.2 p.17、§6.2 p.80；[RPi-Linux] `rp1.dtsi:313–380`、`:482–490`；KB:264–266 |
| H16 | VideoCore VII 为 V3D 7.1；Mesa 的 v3d（GLES 3.1）与 v3dv（Vulkan）支持 Pi 5，Vulkan 版本官方有 1.2 与 1.3 两值（Mesa 26.3 的 `features.txt:497` 列 v3dv 为 1.3）；规格只给签 NDA 的开发者；时钟经固件；GPU MMU 是单级页表（至多 4 MiB 连续），按客户隔离“not yet implemented”；可以导入连续缓冲；内核驱动 GPL-2.0+、6,599 行，Mesa 主体 MIT、broadcom 与 gallium v3d 约 9 万行（计算，`wc -l`） | [Mesa] `v3d.rst:4–21`、`:30–44`，`features.txt:246`、`:497`，`docs/license.rst:31–34`；[RPi-Linux] `v3d_drv.c:287–288`，`v3d_mmu.c:1–18`，`v3d_bo.c:5–16`，`bcm2712-ds.dtsi:419`；[Pi5-brief] p.2 规格表；[RPi-doc] `bcm2712.adoc:17–19` |
| H17 | Pi 5：4 × Cortex-A76，2.4 GHz，内存带宽至多 17 GB/s；32 位整帧 60 Hz 的写入，1920×1080 约 498 MB/s（计算）；kosmo 的 Pi 5 参考测量（单核，只作参考）：整帧 1920×1200 的 p50 为 3.555 ms（tiny-skia）与 4.974 ms（vello_cpu），滚动的帧全部在 16.7 ms 之内；S3 长段落的 p50 为 29.4–30.2 ms（tiny-skia，超出 16.7 ms）与 8.9–9.6 ms（kosmo 所选的 vello_cpu，最大 10.6 ms）；测量只含客户端渲染与格式转换，不含服务器合成；没有找到公开的 Pi 5 二维填充率数据；3D 曲面没有测量 | [Pi5-brief] 规格表；[RPi-doc] `bcm2712.adoc:5`；A45:437–448，A45 决策 38 |

## 第 1 项：开发显示路径（D1）

一个候选是“QEMU 的开发显示设备 + Pi 5 的开发显示”，表中两格分写（冻结判据 D1）。两格之间没有技术上的耦合：负责人取某一候选的 QEMU 格与另一候选的 Pi 5 格时，比较内容不变。

- **DD-1**：QEMU 的 `virtio-gpu-device`（virtio-mmio 上的 2D）；Pi 5 的 HDMI0（HVS、像素阀 0 与 HDMI0），接登记型号的显示器。
- **DD-2**：QEMU 的 `ramfb`（经 fw_cfg 的 DMA 接口配置）；Pi 5 同 DD-1。
- **DD-3**：QEMU 同 DD-1；Pi 5 的 RP1 MIPI0 DSI，接 Touch Display 2（720×1280 竖屏，SC:35、:70）。

| 方面 | DD-1 | DD-2 | DD-3 |
| --- | --- | --- | --- |
| 须实现（QEMU） | virtio-gpu 2D 的命令（取显示信息、建资源、挂后备、设扫描、传输、刷新；回收缓冲要卸后备与释放资源，取 EDID 要 `GET_EDID`，[VIRTIO] §5.7.6.8）与控制队列；virtio-mmio 传输与队列复用 0.1 VirtIO-blk 的代码（两者用同一传输版本时，推断）；DMA：设备按后备读客体内存（H3）；中断：传输的 SPI | fw_cfg 的目录与 DMA 接口，一次写 28 字节配置；DMA：fw_cfg 按驱动给的地址读写客体内存，之后 QEMU 持续读扫描缓冲（H4）；没有中断；没有 DTB 节点（H4） | 同 DD-1 |
| 须实现（Pi 5） | HVS 显示列表、像素阀 0、HDMI0 控制器与 PHY、DDC；mailbox 标签 `SET_CLOCK_RATE` 与 `NOTIFY_DISPLAY_DONE`；中断：像素阀 0 与 `disp_intr`；未接线启动时先设 M2MC 下限（H7、H10）；寄存器级资料只有 Linux 源码（GPL，只借设计） | 同 DD-1 | RP1 DSI 主机、D-PHY 与扫描 DMA；面板初始化与模组微控制器的协议没有官方出处（SC:236）；时钟经 RP1 总线管理域，不经 mailbox；中断与 CSI0 共用（H11、H13） |
| 可信基（QEMU） | virtio-gpu 驱动编程 DMA，整个进程进可信基（A35:103 已列）；槽与 VirtIO-blk 放进不同页（A35:81）；按默认分配，前 8 个 `-device` 落在传输 31–24，同在 `0x0a00_3000` 页，按命令行先后加入时必然同页（H2），分页要显式指定传输（未核对）或在两者之间插入占位设备；做不到时那一页保留 EL1 守卫 | ramfb 驱动经 fw_cfg DMA 交出扫描地址，同样整个进程进可信基；A35:103 的“若用 virtio-gpu”要改写；没有共页问题 | 同 DD-1 |
| 可信基（Pi 5） | HDMI 显示驱动整个进程（A35:103） | 同 DD-1 | RP1 DSI 显示驱动整个进程（同一名单） |
| 完成与 vblank（QEMU） | 完成取置 fence 的刷新命令的应答；vblank 设备没有（H3），服务按固定模式的刷新率用计时器合成 | 完成与 vblank 都由服务合成；QEMU 整屏读取，可能撕裂（推断） | 同 DD-1 |
| 完成与 vblank（Pi 5） | 像素阀 0 的中断与 HVS 通道 0 的帧结束，各一个绑定（约束 4） | 同 DD-1 | 扫描 DMA 的中断给出 vblank，新地址在下一个 vsync 生效（H11） |
| 扫描缓冲与连续性（QEMU） | 散列表后备，DMA 缓冲对象不必连续 | 须物理连续（单一地址）；不能停止扫描，只能把配置改指服务常驻的停车缓冲，但新配置在下一次显示刷新才生效（[QEMU] `ramfb.c:100–119`），又没有完成事件，旧缓冲的排空无法确认：按 A35:97，旧缓冲只能隔离到下次启动，或在本次启动内不回收（只在固定模式下可行） | 同 DD-1 |
| 扫描缓冲与连续性（Pi 5，KD-98） | 不编程 IOMMU4 时须物理连续（H8）：1920×1080 每块约 8.3 MB，双缓冲约 16.6 MB，按约束 5 申请连续对象，上限由 0.2 的契约写定；36 位 DMA 掩码下各 RAM 型号都可用 | 同 DD-1 | 不编程 IOMMU5 时须在入站窗口上连续（H11）：每块约 3.7 MB；总线地址经入站窗口换算 |
| 固件交接（KD-99） | QEMU 不涉及。Pi 5：接了显示器时固件显示启动画面；交接时 HVS 是否仍在扫描、缓冲在不在保留区：未知（H10）。驱动启动时按 Linux 的次序发 `NOTIFY_DISPLAY_DONE`、关掉仍在运行的像素阀、不动显示列表的前 32 字，再按服务的缓冲设模式；此前不向持有者授出缓冲；缓冲在保留区之外时按约束 7 隔离；实机核对随 0.2「设备权限、输入与显示」 | 同 DD-1 | 固件是否在 DSI 上显示启动画面、交接时 RP1 DSI 是否仍在扫描：未知（官方资料没写；所读的 Linux RP1 DSI 驱动没有关掉启动时扫描的步骤，推断） |
| 像素格式与平面（QEMU） | kosmo 四种中的三种（`Rgba8Premul`、`Xrgb8888`、`Argb8888Premul`，对应为推断），没有 `Rgb565`（H3），由 kosmo 服务器转换（DS:67）；单平面；可测多输出的枚举 | 三种，没有 `Rgb565`（H4）；单平面；一个输出 | 同 DD-1 |
| 像素格式与平面（Pi 5） | 四种都有（H9）；0.2 只用单平面；UD-28 所说的多个硬件平面只在 HVS 路径上 | 同 DD-1 | 四种都有（H11，对应为推断）；只有一个平面，没有缩放与旋转；UD-28 的硬件平面不存在 |
| CI 与实验台 | CI：QEMU 8.2.2 加 `-device virtio-gpu-device`，QMP `screendump` 取 PNG（H6），scope:290 已排；`-display none` 下能否取：未知；`screendump` 只在带 pixman 的构建中存在（H6），krepi 的命令行为 `-monitor none`，取图要另加 QMP 端口（krepi `docs/conventions/testing.md:548–549`）。实验台：kyto H01 的采集设备接 Pi 5 的 micro HDMI（KY:95） | 同 DD-1 | CI 同 DD-1。实验台：DSI 屏要相机采集，KY:95 的 D1 写的是 HDMI，要经 kyto 的计划变更 |
| 实现代价的次序（推断） | QEMU 中等（命令与 fence，传输复用）；Pi 5 寄存器面最大，但对任何显示器通用 | QEMU 最小，另写 fw_cfg 驱动与停车缓冲；Pi 5 同 DD-1 | QEMU 同 DD-1；Pi 5 控制器较小，面板协议只能取自参考源码，换屏即换代码 |
| 对 R04（约束 9） | 即现行假设（scope:292、:526），不变 | 同 DD-1 | R04 改在 DSI 屏上：采集改为相机；横用要旋转 90°（分界核对第 4 条），kosmo 目标全集 S10 的产品屏方向要从 0.5 提到 0.4（kosmo 的计划变更，`koine@7e444cb9:plans/kosmo-target-scope.md:52`、:518），或者 R04 竖用、不旋转 |
| kosmo 的复核 | L4、L7、L8 不触发；各输出的扫描格式是 L10 的输入（开工记录“执行者写定”第 4 项第 3 点） | 同 DD-1 | 同 DD-1；另有旋转的执行落在哪一侧（分界核对第 4 条，交负责人）与 S10 的提前（上一行） |
| 未知与确认 | `virt` 默认把所有 virtio-mmio 传输设为 legacy（H2），virtio-gpu 在 legacy 布局下不能协商 `VIRTIO_F_VERSION_1`（[QEMU] `virtio-mmio.c:161–167`），PCI 变体则被强制为 virtio 1（`virtio-gpu-pci.c:50`）：在 legacy 下能否驱动，还是须加 `-global virtio-mmio.force-legacy=false`（同时改 VirtIO-blk 的传输与 krepi 的 QEMU 命令行），0.2 核对；`-display none` 下的 `screendump`：读 v8.2.2 的 `ui/ui-qmp-cmds.c`（未存副本），或 0.2 实例化时跑一次；两个 virtio 设备分页的写法：0.2 核对；交接：实机（KD-99） | fw_cfg DMA 在 `-kernel` 启动下可用：推断，0.2 核对 | 同 DD-1；屏的线数与协议：SC 的 P09–P15 |

**推荐 DD-1**，理由：

1. **现行假设**：scope:290、scope:292、SC:225 与 KY:95 都按它写，不改其他任务的判据。
2. **QEMU 一侧可测的最多**：带 fence 的完成、多输出与 EDID 可在 CI 上测输出枚举与提交；后备不要求连续。
3. **约束已为它写好**：分页与可信基名单（A35:81、:103）。

代价：QEMU 的显示驱动进可信基，vblank 是合成的；Pi 5 的 HDMI 只有参考源码；固件交接在 0.2 实机核对前是未知；开发显示与产品屏不同路径，产品 DSI 驱动仍是另一项工作（SC:237）。改选的条件：virtio-gpu 与 VirtIO-blk 不能分页、又不愿保留 EL1 守卫时，QEMU 格改 DD-2；负责人要开发显示提前走产品路径、且 kyto 同意 Pi 5 上用相机采集时，Pi 5 格改 DD-3。

**未列为候选的做法**：

- **固件帧缓冲作开发显示**（经 mailbox 分配，或沿用固件留下的扫描缓冲）：约束 8（A35:116、:119）；KA:1167–1168“never takes a scan-out buffer from the firmware”；MIG:924“扫描缓冲由显示设备服务分配”。
- **`bochs-display`**：扫描缓冲是设备显存（H5），不是 DMA 缓冲对象（约束 5）；BAR 页映射给持有者不合约束 3，只能每帧拷贝；另要 QEMU 上的 PCIe 枚举。
- **`virtio-gpu-pci`**：在约束之内，但协议与 `virtio-gpu-device` 相同，只多 PCIe 枚举与 BAR 分配（没有固件时 BAR 是否已分配：未知），推荐它的理由是 KVM（H1）；被 DD-1 支配。
- **QEMU 不加显示设备**：scope:290 的 QEMU 开发显示与 QMP 采集都要显示设备。
- **Pi 5 的 DPI 或 SPI 屏**：被支配：DPI 24 位占满 28 根 GPIO（[CM5-DS] §2.9.1），与 VEC 共页（H13）；SPI 屏没有扫描 DMA（推断）；都不是 kyto 候选的接口。

## 第 2 项：显示与输入驱动的形态（D1）

形态指进程与授权域怎样划分、设备服务的实例在哪里。三个候选的显示一半与输入一半互不约束，负责人可以分开取；保留停止键的路径是表中的一行（开工时的决定第 3 项）。USB 指点设备不作比较项（开工记录“执行者写定”第 5 项）。

- **DF-1**：显示按引擎分进程：BCM2712 显示驱动（HVS、两个像素阀、两路 HDMI 与 DDC）、每个启用的 RP1 DSI、QEMU 的开发显示各一个进程，各运行一个显示设备服务。输入：每个 xHCI 一个主机驱动进程；每个 HID 设备（USB 接口）一个类驱动进程，经 IPC 取报告，运行输入设备服务；I²C 键盘驱动一个进程；保留停止键的独立 RP1 GPIO 线登记到一个与 USB 无关的 GPIO 按键驱动（可与 GPIO 持页域同进程），它也运行一个输入设备服务。
- **DF-2**：显示同 DF-1；xHCI 主机驱动、HID 类驱动与输入设备服务在一个进程（同 Linux 的结构，H14）；I²C 键盘驱动一个进程。
- **DF-3**：一个显示驱动持全部显示引擎，一个显示设备服务枚举全部输出；一个输入驱动持 xHCI、HID 类驱动与 I²C 键盘，一个输入设备服务。它与 MK:64、:144 的按控制器拆域不合（MK:144 允许“必要时共用一个受信驱动域并记录影响范围”，而这里的合并没有共页一类的必要，H12、H13）：选它须在 ADR 同一提交改 `docs/architecture/microkernel.md`；MK:64 若视为已定约束，则按开工记录的停止条件先经计划变更或新 ADR。

| 方面 | DF-1 | DF-2 | DF-3 |
| --- | --- | --- | --- |
| 共页与共线（H12、H13） | 两路 HDMI 共页，必须同一进程，所以按引擎而不按输出分；`disp_intr` 整条授给 BCM2712 显示驱动；DSI 驱动域同时持同页的 CSI0；AON 页（`0x7d51_0000`，soc 总线地址，见 H12；含 HDMI0 的 `cec`）按 A35:82 与 KA:1162–1163 整页授给显示驱动，它为 AON 引脚复用的其他使用者转办的职责还没有规则写；DDC 与 `gio`（CM5 的 `PWR_BUT`）所在的 `0x7d50_8000` 页是否也按此规则归显示驱动：未定（见分界核对后的协调事项）；RP1 GPIO 页不在显示与键盘驱动中 | 同 DF-1 | 共页不成问题，但显示进程同时持 CSI0 与 `gio`；输入进程若持 GPIO 页，就持全部 28 根 GPIO 的权力 |
| 可信基（TB-1） | 各显示驱动、各 xHCI 驱动整个进程；HID 类驱动、I²C 键盘驱动与 GPIO 按键驱动不编程 DMA（I²C 不用 DMA，推断），不进；解析 HID 报告的代码在可信基外，枚举时描述符的读取与解析仍在 xHCI 驱动中（同 Redox，推断）；停止键的识别者及其通往 root supervisor 的能力也在 TB-1 之外（DF-2、DF-3 中在内），紧急路径是否须进可信基交 0.3「EL0 可信基可执行规格」定 | xHCI 进程含 HID 解析与输入设备服务，整个进可信基，A2 规格更大 | 两个进程都整个进可信基，I²C 键盘代码随之进 |
| 服务的实例与持有者 | 每个显示驱动、每个 HID 设备的类驱动、I²C 键盘驱动与 GPIO 按键驱动各一个服务实例；原子提交只在一个实例之内；kosmo 服务器持全部实例，各为唯一持有者（MIG:924） | 显示同 DF-1；每个 xHCI 进程与每个 I²C 键盘驱动一个输入设备服务 | 显示与输入各一个实例；原子提交可跨输出（0.2 用不到，推断） |
| 事件与时间戳 | 显示：各驱动绑定自己的中断，QEMU 合成；输入：xHCI 驱动记下事件环中断的捕获时刻，随报告交给类驱动；USB 键盘的时刻比按下晚至多一个轮询间隔（推断）；I²C 的 FIFO 没有时间字段（KB:346），一批共用 INT 的时刻；轮询路径取轮询的时刻 | 同 DF-1，时刻不经 IPC | 同 DF-2 |
| 保留停止键的路径（带内或独立 RP1 GPIO 线） | 带内：HID 类驱动按配置中登记的用法码识别长按，直通 root supervisor；依赖 xHCI 驱动、键盘固件与枚举（KB:270）。独立线：GPIO 页由持页域（0.2 的 RP1 总线管理域，0.3 起的 GPIO 服务，scope:314）持有，它把边沿与捕获时刻转给登记该键的 GPIO 按键驱动，由后者识别；该驱动的生命期与 USB 设备无关，xHCI 驱动卡住、USB 设备卡住或重新枚举时仍有效；RP1 或 PCIe 链路失效时两条都无效（H13，推断） | 带内与独立线都由 xHCI 进程识别：xHCI 驱动卡住即一并失效，只在 USB 设备或控制器卡住而驱动仍在运行时有效 | 带内与独立线都由唯一的输入进程识别，它含 xHCI 驱动，xHCI 驱动卡住时两条一并失效 |
| 失效与重启 | 一个引擎或一个类驱动失效只影响它的输出或设备（MK:64 按控制器故障边界拆域） | 显示同 DF-1；xHCI 进程失效时其上的设备一起失效（键盘本来依赖它） | 一处失效，全部输出或全部输入一起失效；DSI 驱动的缺陷也使 R04 的 HDMI 开发显示失效 |
| 与 kosmo（L4、L10） | 事件形态不变；kosmo 的设备端口面对多个实例（L10 的输入） | 同 DF-1 | 事件形态不变；两个实例，kosmo 一侧最简单 |
| 测试 | QEMU 上的输入设备（virtio-mmio 上的 virtio-input，或 PCI 上的 xHCI 加 USB 键盘）没有任务选定，本批没有核对（未知）；后者在 QEMU 上就能测主机与类驱动之间的协议；Pi 5 上按 scope:290 的 HID 注入 | 同 DF-1 | 同 DF-1 |
| 实现代价（推断） | 多一个 xHCI 到类驱动的内部协议（同 Redox，H14），每份报告多一次 IPC（键盘报告率至多 1 kHz，可忽略）；以后的 USB 指点设备（scope:389）只加一个类驱动 | 进程与协议最少；指点设备的类驱动也进 xHCI 进程，可信基随之增大 | 进程最少；两种时钟路径在一个进程 |
| 对 R04（约束 9） | USB 键盘经 xHCI 加 HID 类驱动；HDMI 开发显示一个驱动 | 同 DF-1 | 同 DF-1，失效范围见上 |
| 未知与确认 | 带内路径下类驱动随键盘拔出或重新枚举而结束，其间带内停止键无效（推断）；集线器驱动是否在 0.2（KB:259）；一个 USB 3.0 口的两组线对能否分给两个设备（KB:257）；GPIO 滤波的换算与 tick 的启用（KB:266）；QEMU 上的输入设备：0.2 实例化定 | 同 DF-1 | 同 DF-1 |

**推荐 DF-1**，停止键一行按以下写：两条路径都允许；登记型号的 USB 键盘（R04，0.2）走带内，由 HID 类驱动识别；产品键盘按 kyto 的选型可以加独立的 RP1 GPIO 线，持页域转办边沿，登记该键的 GPIO 按键驱动识别。理由：

1. **按引擎划分正是共页的要求**：两路 HDMI 与 HVS 不能拆开（H12），RP1 DSI 与 HVS 的时钟、中断与 IOMMU 都分开（H7、H11），合并换不来什么。
2. **可信基最小**：只有编程 DMA 的部分在可信基，解析 HID 报告的代码不在其中，可信基内只剩枚举时的描述符解析；停止键的识别者也在可信基外，紧急路径是否须进可信基交 0.3 定。
3. **故障边界按控制器**：MK:64 的写法，Redox 与 Genode 的先例（H14）。
4. **停止键两路并存**：带内满足 R04；独立线登记到与 USB 无关的 GPIO 按键驱动，xHCI 驱动或 USB 设备卡住时仍有效（KB:270），kyto 按选型取用。

代价：一个新的 krepi 内部协议（xHCI 与类驱动之间，0.2 规定）；kosmo 面对多个服务实例；独立线经持页域多一跳。改选的条件：0.2 实测中 IPC 的开销或时间戳的传递不合格时，输入一半改 DF-2；kosmo 的显示栈 ADR 要求跨输出原子提交时，显示一半改 DF-3。

**未列为候选的做法**：

- **驱动在 EL1**：A05 决策 1（EL1 只实现机制）。
- **驱动并入 kosmo 服务器，或持有者编程扫描 DMA、提供扫描页**：MK:51“显示与输入驱动不并入服务器”；约束 1、5。
- **HDMI0 与 HDMI1 分进程**：两路共页（H12），约束 3 整页只授一个域。
- **停止键只由 kosmo 服务器识别**：约束 2。
- **以 CM5 的 `PWR_BUT` 作保留停止键**：它是电源按钮，拉低超过 5 秒强制关机，`gio` 与 DDC 同页（H12）；scope:314 把它交给电源管理服务；kyto 的独立停止线在 RP1 GPIO（KB:293）。

## 第 3 项：渲染路径的硬件一侧（D1）

kosmo 一侧已定为客户端 CPU 软件渲染、合成在 kosmo（A33 决策 16；DS:121）。本项只比较 krepi 一侧提供什么硬件路径。

- **RP-1 CPU 软件渲染**：客户端与服务器的合成都在 CPU；每个输出一个扫描平面（0.2 的最小子集即此）。
- **RP-2 CPU 渲染加 HVS 平面合成**：客户端仍在 CPU 渲染；显示设备服务在 HVS 路径上交出多个平面，由 kosmo 决定怎样用；RP1 DSI 上退回 RP-1。0.2 仍是单平面子集，平面在 0.2 之后以 IF-24 的扩展加入（版本由该次实例化定），只在 HDMI 上。
- **RP-3 VideoCore VII 渲染**：krepi 提供 V3D 驱动与 GPU 缓冲，客户端经移植的 Mesa 用户态驱动在 GPU 上渲染，结果导入扫描缓冲。

| 方面 | RP-1 | RP-2 | RP-3 |
| --- | --- | --- | --- |
| krepi 须实现 | 不加设备 | HVS 的多平面管理、每平面的格式与混合、平面的原子提交；IF-24 要有平面（0.2 子集之外） | V3D 驱动（三段寄存器、作业与完成中断、GPU MMU 页表）；经 mailbox 的 V3D 时钟（标签清单加一项）；电源域与复位经 PM 块（与看门狗同块，[RPi-Linux] `bcm2712-ds.dtsi:122–128`、`:417–418`），须由持该块的域转办；用户态移植 Mesa 的 v3d 或 v3dv 与编译器（H16） |
| DMA 与可信基 | 不加 | 显示驱动已在可信基，范围不变 | GPU 是 bus master，V3D 驱动整个进程进可信基（约束 6）；所有客户的缓冲在同一 GPU 地址空间，Linux 参考驱动没有客户间隔离（GMP 未实现，H16），要隔离就得每个作业换页表或实现 GMP（推断） |
| 扫描缓冲与渲染缓冲 | 服务器写进显示设备服务的扫描缓冲（约束 5） | 每个平面一块服务分配的缓冲（推断，按 KD-98 连续） | GPU 渲染进显示一侧分配的连续缓冲（导入，H16）；GPU 页表要 4 MiB 连续 |
| 产品屏路径上 | HDMI 与 DSI 相同 | 只在 HDMI 上有效；DSI 屏上没有平面（H11） | HDMI 与 DSI 都可 |
| 与 kosmo 的立场 | 就是 kosmo 一侧的假设（DS:121），软件合成不变 | 合成归 kosmo（MIG:926），由它决定用不用平面；`Argb8888Premul` 为以后的硬件平面预留（A45:358） | 与 kosmo 现行假设不合；GPU 路径在 kosmo 目标全集 1.0 之后的 G03（DS:123） |
| kosmo 的复核（“执行者写定”第 4 项） | 不触发 L7 | 字面上不触发 L7；多平面改变扫描输出，复核 L8、L10 | 触发 L7（A33 决策 12，A45 复核条件第 2 条），执行者待 UD-38 的计划变更；另要复核 G03 的时点 |
| 性能余量（H17） | 按 kosmo 所选的 vello_cpu，各 2D 场景的 p50 都在 16.7 ms 之内，最慢的 S3 约 8.9–10.6 ms（帧周期的约 53–63%）；tiny-skia 的 S3 超出帧周期（参考测量，单核，不含服务器合成）；整帧写入远低于内存带宽；CAP-04 的 3D 曲面：未测，未知 | 省去合成时的整帧拷贝（推断），2D 界面本不缺 | 3D 曲面最快（推断）；2D 界面没有收益 |
| CI 可测性 | QEMU 与 Pi 5 相同 | QEMU 上的两种设备都没有平面，只能在 Pi 5 上测 | QEMU 上没有 V3D，只能在 Pi 5 上测；GPU 输出能否逐位确定：未知，与 kosmo 金样规则的关系要另定 |
| 代价与许可 | 无 | HVS 平面的寄存器只有 Linux 源码 | 没有公开规格（H16）；内核一侧参考 GPL-2.0+ 的驱动，用户态约 9 万行 MIT 加 NIR |
| 对 R04 与 CAP-04 | R04 不受影响；CAP-04 的 3D 曲面以 CPU 为限（scope:36） | 同 RP-1 | CAP-04 的 3D 有加速；R04 不需要 |
| 未知与确认 | 3D 曲面在 Pi 5 CPU 上的帧时间：由 kosmo 与绘图应用的测量定（不属本任务） | 缩放比例上限与列表空间：读 `vc4_plane.c` 的缩放段，实机读 `SCALER6_CXM_SIZE` | Vulkan 版本两值（H16）；GPU MMU 的隔离能否以后补上 |

**推荐 RP-1**，理由：

1. **与 kosmo 已定的一侧一致**：不触发 L7，不改 kosmo 的框架与服务器任务。
2. **产品屏与开发显示同一路径**：DSI 上本来没有平面，也不需要 GPU 驱动。
3. **余量够用**：按 kosmo 所选渲染器的参考测量，2D 场景都在帧周期之内，最慢的 S3 约占六成（H17）；服务器合成另计。
4. **可信基不增加**：V3D 驱动是大的、没有公开规格的 bus master 驱动。

代价：CAP-04 的 3D 曲面性能以 CPU 为限，目前没有测量。改选的条件：kosmo 或绘图应用在 Pi 5 上测得 3D 曲面达不到要求，或 kosmo 把 G03 提到 1.0 之前时，另立 ADR 改取 RP-3（触发 L7）；kosmo 要用硬件平面（如 UD-28 的保留区）时，在 0.2 之后以 IF-24 的扩展加 RP-2，只在 HDMI 上。

**未列为候选的做法**：QEMU 上的 virtio-gpu 3D（2D 后端的 3D 要客体自带软件渲染，H3；加速的 `virtio-gpu-gl` 要主机的 virglrenderer 与 OpenGL，[QEMU] `virtio-gpu.rst:59–69`；CI 所用的 TCG 与 `-display none` 下不可测，GPU 路径也与 kosmo 现行假设不合）；由固件渲染或合成（约束 8；没有公开接口，推断）；只用 V3D 的辅助单元做 2D 合成（没有公开规格，H16；合成归 kosmo，MIG:926）；GPU 驱动在 EL1（A05 决策 1）。

## D3 产品屏与键盘的接口假设

读法按开工记录“执行者写定”第 1 项：输入路径指到 BCM2712 与 RP1 的路径，Pi 5 与 CM5 相同，DWC2 不是 D3 的输入路径；器件参数以 kyto 的四份选型 ADR 为准；本任务不选器件。下表逐一对照 kyto 两份提案各候选的接口列（SC 的 P19，KB 的 P15）；“krepi 一侧”按 DF-1 写。翻盖的提案按 MIG:1270–1274 只作参考，尚未合入。

| 提案与候选 | 接口列 | 推荐的假设是否覆盖 | krepi 一侧的驱动 | 备注 |
| --- | --- | --- | --- | --- |
| SC 原生 1（Touch Display 2） | “RP1 的 DSI；不占 HDMI”（SC:231）；视频模式（参考源码，SC:72、:98；制造商资料未写） | 覆盖（RP1 DSI） | RP1 DSI 显示驱动；面板与模组微控制器的协议（SC:236），控制侧信道经 RP1 的 I²C 与 GPIO；背光归 `krepi/0.1/F01/T05` | 竖屏，横用转 90° 或 270°，扫描硬件做不到；旋转的执行落在哪一侧交负责人（分界核对第 4 条） |
| SC 原生 2（NHD-6.8） | RP1 的 DSI（SC:244），2 线，视频模式 | 覆盖（RP1 DSI） | 同上；初始化序列取自制造商（SC:249） | 同上（旋转）；2 线面板能否接 4 线口是 kyto 的未知（SC:199） |
| SC HDMI（NHD-5.0-HDMI） | “BCM2712 的 HDMI，不经 RP1”（SC:257） | 覆盖（BCM2712 HDMI） | 与开发显示同一个 BCM2712 显示驱动；EDID 经 DDC | 800×480 横屏，不旋转 |
| KB 分立 USB | “RP1 xHCI 上的 USB HID（全速设备）”（KB:289） | 覆盖（RP1 xHCI USB HID） | xHCI 主机驱动加 HID 类驱动（启动协议）；厂商页键另要报告协议的类驱动 | 两个对外口要一级集线器（KB:259）；集线器驱动的版本落点由 0.2 实例化定 |
| KB 分立 I²C | “RP1 的 I²C，加一根 RP1 GPIO 作 INT 的中断”（KB:290） | 覆盖（I²C 加 GPIO 中断） | I²C 键盘驱动；INT 由 GPIO 持页域转办 | 电平中断要 IACK（H15） |
| KB 模组，路径一 | RP1 xHCI 上的 USB HID（KB:291） | 覆盖 | 同分立 USB | — |
| KB 模组，路径二乙 | “RP1 的 I²C；模组没有中断线，驱动轮询”（KB:292） | 覆盖（I²C 轮询） | I²C 键盘驱动按计时器轮询 | 时间戳为轮询的时刻 |
| KB 独立停止线 | “RP1 GPIO 的去抖后电平或滤波边沿中断”（KB:293） | 覆盖（停止键可以走独立的 RP1 GPIO 线） | GPIO 持页域转办，登记该键的 GPIO 按键驱动识别长按 | 滤波的换算：未知（KB:266） |

两句话（推荐，供 ADR 照写，kyto 的四份选型 ADR 取用）：

- **显示接口假设**：krepi 的显示驱动覆盖 RP1 的 MIPI DSI（经 RP1 的扫描 DMA；DSI 面板的控制侧信道经 RP1 的 I²C 与 GPIO，由持页域转办）与 BCM2712 的 HDMI（经 HVS）；不含 RP1 的 SPI 屏（kyto 两族的屏提案按 A39 决策 9 以原生 DSI 为主，非原生只能是桥接成 DSI 或 HDMI 输入；SPI 屏的像素由主机经 SPI 发出、没有扫描 DMA，推断，是另一种驱动形态），也不含 DPI。
- **输入路径假设**：krepi 的输入驱动覆盖 RP1 xHCI 上的 USB HID（根口直连，或经一级 USB 集线器；集线器驱动的版本落点由 0.2 实例化定）、RP1 的 I²C 加一根 RP1 GPIO 中断，以及没有中断线时的 I²C 轮询；不含经 RP1 GPIO 的矩阵扫描（KB 的候选都不需要，KB:94；两族研究都已排除这条路径：翻盖的 GPIO 没有余量且要穿过铰链，带数学键区的横握 GPIO 不够，`casxi-build@5ae0f458:docs/research/kyto-target/k-keyboard.md:349`、:373、:375），也不含 BCM2712 的 DWC2 口（MIG:1272）；保留停止键可以走独立的 RP1 GPIO 线。

SC:372 与 KB:531–532 的条件因此都成立，两份提案的推荐默认不变。两句中不含的 SPI、DPI 与 GPIO 矩阵扫描由负责人在 ADR 中逐项批准；DWC2 已由 MIG:1272 排除。kyto 若要 SPI 屏或 GPIO 矩阵扫描，先经计划变更或新 ADR 改本假设。

## 分界核对

按 MIG:926 逐条处理事实与已定分界（MIG:924–925）可能不合之处。(i)：不是冲突，设备服务或驱动在分界之内吸收；(ii)：与分界真正不合，按 TS-08 交负责人，本任务不改分界。

| # | 事实 | 分类 | 怎样吸收，或为何交负责人 |
| --- | --- | --- | --- |
| 1 | QEMU 上没有硬件 vblank（H3、H4） | (i) | 分界只要求服务“提供”完成与 vblank 事件：virtio-gpu 的完成取 fence 的应答，vblank 由服务按固定模式的刷新率合成；ramfb 两者都合成。事件是否标明时间来源是 IF-24 的细节，由 krepi 在 0.2 规定（DS:72） |
| 2 | `bochs-display` 的扫描缓冲是设备显存（H5） | (i) | 对分界而言，服务仍分配显存、提交时拷贝，持有者不提供页；它不合约束 5，所以不列为候选，不登记 |
| 3 | `ramfb` 没有停止扫描的命令（H4） | (i) | 约束 5 允许“换到别的缓冲”：服务常驻一块停车缓冲，回收扫描缓冲之前把配置改指它。代价：新配置在下一次显示刷新才生效，没有完成事件，旧缓冲不能确认排空，只能隔离到下次启动或不回收（A35:97，第 1 项 DD-2） |
| 4 | 90°、270° 旋转没有扫描硬件可执行（H9、H11），SC 的两个原生 DSI 候选横用都要转 | (ii) | 分界只把旋转列为模式的策略（MIG:924：“模式的策略（选模式、旋转、亮度策略）在 kosmo，执行（时钟、PHY、扫描 DMA 与模式切换）在驱动”），没写旋转的执行在驱动还是在 kosmo 的合成；按 MIG:926 交负责人复核，本任务不改分界。推荐处置（交负责人）：输出枚举写明各输出的扫描硬件能做的变换（HVS 为 0°、180° 与镜像，RP1 DSI 无），做不到的由 kosmo 在软件合成时旋转。建议归属 `kosmo/0.1/F00/T03` D3（L10）与 0.2「设备权限、输入与显示」实例化；最小恢复客户端位图的方向随负责人的读法，在 scope:385 的复核中定 |
| 5 | HVS 的平面只在 HDMI 路径上（H9、H11） | (i) | 分界不承诺平面，0.2 的最小子集是单平面；各输出能交出的平面写在输出枚举中，按路径不同。这也印证 A33 决策 19 的“由硬件平面合成保留区在产品屏走单平面接口时做不到”；UD-28 的答案：HVS 有多个平面，RP1 DSI 只有一个 |
| 6 | 固件交接：`NOTIFY_DISPLAY_DONE` 不在拒绝清单中；固件的缓冲在不在保留区：未知（H10） | (i) | 显示驱动在授出任何缓冲之前停止或接管固件的扫描（接管只指扫描引擎，随即改指服务的缓冲），不把固件的缓冲交给持有者，“扫描缓冲由显示设备服务分配”照旧成立；该标签不取也不返回地址，进显示驱动的标签清单（约束 8）。缓冲在保留区之外属约束 7 与 KD-99，不属分界，见下 |
| 7 | 共页：HDMI0 的 CEC 与 AON 引脚复用、DDC 与 `gio`（含 CM5 的 `PWR_BUT`）、DSI 与 CSI、DPI 与 VEC（H12、H13） | (i) | 约束 3：整页授一个域，持页域转办；保留停止键的独立线在 RP1 GPIO，不在这些页上，“由输入驱动识别”不受影响；CSI 与 VEC 在 0.x 没有驱动（推断）。BCM2712 的 AON 页按 A35:82 归显示驱动，DDC 与 `gio` 所在的页未定，见下 |

另见：KB 的路径二乙没有中断线，“IRQ 时间戳”只能取轮询的时刻。按 (i)：时间戳是送达事件的中断或轮询的捕获时刻，颗粒写在设备描述中，由 krepi 在 0.2 规定（IF-24，B26）。

**登记为发现的位置（TS-08，(ii)）**：第 4 条（旋转的执行落在哪一侧），建议归属见表；编号由协调者分配。

另建议登记两处（协调，不是分界不合；编号由协调者分配）：

- **BCM2712 共享页的持页域与转办**：A35:82 与 KA:1162–1163 把与 HDMI 共页的页整页授给显示驱动，CPU 物理页 `0x10_7d51_0000`（HDMI0 的 `cec`、`aon_intr`、AON 引脚复用；H12）因此归显示驱动。未定的是：(a) DDC 与 `gio`（含 CM5 的 `PWR_BUT`，scope:314）所在的 `0x10_7d50_8000` 页是否也按此规则归显示驱动（DDC 节点不在 HDMI 的 `reg` 列表中，只经 `ddc =` 引用，[RPi-Linux] `bcm2712.dtsi:334–352`）；(b) 显示驱动为 AON 引脚复用与 `gio` 的其他使用者转办的职责，或者改由别的域持页。建议归属：0.2「设备权限、输入与显示」实例化，与 0.3「电源、热与生命周期设备」的电源按钮一并。
- **KD-99 的补充**（不另编号）：固件缓冲在保留区之外时，约束 7 的隔离要在内存分配之前知道它的位置；实机核对时一并读 HVS 的显示列表地址与像素阀的状态，并分 `disable_splash` 为 0、1 记录。

## 对已排任务的影响

推荐组合下的影响，括号内是其他候选；推荐组合下没有一格要改判据。

| 任务（判据） | 第 1 项 | 第 2 项 | 第 3 项 | D3 |
| --- | --- | --- | --- | --- |
| `kyto/0.1/E00/T00`、`kyto/0.1/E00/T01` D5（BLOCKED） | 不影响（DD-3：SC 原生候选的 P26 变为“相同”） | 不影响 | 不影响 | 取两句：SC:372、KB:531–532 都成立 |
| `kyto/0.1/E00/T03`、`kyto/0.1/E00/T04` D5 | 不影响 | 不影响 | 不影响 | 取同两句 |
| `kyto/0.1/H01/T00` D1（KY:95） | 不影响（DD-3：改判据，kyto 的计划变更） | 不影响 | 不影响 | 不影响 |
| `kosmo/0.1/F00/T03` D3、D5 | 吸收：各输出的扫描格式、合成的 vblank（L10）（DD-3：R04 横用时 kosmo 目标全集 S10 的产品屏方向要从 0.5 提到 0.4，kosmo 的计划变更） | 吸收：多个服务实例（L10）；L4 不触发 | 不触发 L7（RP-2：L8、L10；RP-3：L7） | 旋转的执行（SC 两个原生 DSI 候选横用要转；分界核对第 4 条，交负责人） |
| `kosmo/0.1/F06/T01`、`kosmo/0.1/F08/T02` | 不影响 | 不影响 | 不影响（RP-3：经 L7 复核） | 不影响 |
| `krepi/0.1/F01/T05` D1 | 不影响 | 不影响 | 不影响 | 不影响：DSI 屏的背光归该任务 |
| `krepi/0.1/F04/T06`、`krepi/0.1/V00/T04`、`krepi/0.1/V00/T10` | 不影响：0.1 没有显示与输入驱动 | 同 | 同 | 同 |

## D4 预览

D4 在 ADR 提交中逐行处置分母清单的 71 行（批 3，范围按开工记录“执行者写定”第 7 项）。下表按推荐组合写；只属连接方式的行归批 2。

| 组 | 行 | 推荐组合下的改法或结论 | 其他候选下 |
| --- | --- | --- | --- |
| 须更新（11） | :36、:280、:290、:347、:352、:412、:413、:440、:441、:460、:529 | :36、:412、:413 写 ADR 与“CPU 软件渲染”；:280 的本任务一项加 ADR 与摘要；:290 的“开发显示（QEMU virtio-gpu 与 Pi 5 开发显示）”改为 `virtio-gpu-device` 的 2D 与 Pi 5 的 HDMI0，补驱动形态与停止键的两条路径，前提列的“Pi 5 开发显示路线”由 ADR 结案，前提与待决定列记集线器驱动的落点（D3 覆盖经一级集线器的 USB HID）；:347 的渲染一半、:352 的前提列、:440、:441、:460 的落点与待决定列、:529 的落点写 ADR | DD-2、DD-3、DF-2、DF-3：:290 按所选改；RP-2、RP-3：:36、:412 的结论，:352 另写平面或 GPU 驱动的落点 |
| 视决定而改（6） | :91、:92、:315、:456、:531、:539 | :91、:92 写两句接口假设，与 `docs/architecture/interfaces.md` 同一提交，负责人不批准改接口清单时两处都不改、登记为发现；:315 按 DF-1；:531 写“接口假设见 ADR”，各族的部分仍由 kyto 的选型 ADR 改；:456、:539 不改 | DD-3：:456、:539 改为相机采集，:92 写 DSI 开发显示 |
| 到复核时改写（5） | :382、:385、:388、:389、:392 | 不改（“执行者写定”第 7 项） | 同 |
| 只核对（27） | :37、:106、:111、:288、:291、:292、:298、:314、:356、:401、:409、:417、:427、:430、:437、:444、:447、:448、:449、:453、:454、:455、:475、:476、:484、:526、:533 | 与推荐一致；:111 不写驱动形态；:314 与上节的 BCM2712 共页相关；:484 即约束 6；:533 也由批 2 核对 | DD-3：:292、:526 的“Pi 5 开发显示”指 DSI 屏 |
| 归批 2（22） | :47、:49、:52、:103、:318、:329、:336、:353、:354、:355、:421、:422、:423、:424、:425、:428、:451、:452、:458、:462、:535、:541 | 由连接方式的提案处置 | — |

11 + 6 + 5 + 27 + 22 = 71；:347 与 :533 两批都涉及，各计一次。

## D6 预览

D6 在 ADR 合并后改写 KA 的 6 处（批 4，1 个 krepi PR）。拟文按公开文字的规则：英文，不写规划编号、候选比较与决策过程；落点在批 4 写定，连接方式的部分属批 2。

| # | 位置 | 按推荐的处理 |
| --- | --- | --- |
| 1 | KA:1235–1237 待决条目 | 两份提案都决定后移出；电源一条、导言与末段不动 |
| 2a | KA:1151–1169 Display 条 | 加拟文 2a；现行一句“it sets the HDMI and HVS clocks of a mode through the mailbox service”（KA:1166–1167）删去，由拟文 2a 的时钟一句代替；KA:1162 的“mapped to the display driver”改为“mapped to the driver of the BCM2712 engine”；指全部显示驱动处改为复数 |
| 2b | Not covered here 之前 | 新增 Input 与 Development display 两条（拟文 2b）；产品接口的覆盖写在 2a 与 Input 中 |
| 3 | KA:1170–1181 Not covered here | “the forms of the display and input drivers”改为“the protocol between a USB host controller driver and its class drivers”；不支持的面板、键盘路径与 GPU 渲染写在拟文 2a、2b 中，不放进这一条（这一条列的是域页面写定的内容）；旋转的执行等负责人对分界核对第 4 条的决定 |
| 4 | KA:1111–1130 Trusted base | “if QEMU virt shows its display through a VirtIO device, the driver of that device”改为“the driver of the VirtIO GPU device that shows the development display”；“the display driver”改为“the display drivers”；末尾加“The class drivers of USB devices, such as keyboards, and the GPIO key driver program no DMA and are not part of it.” |
| 5 | KA:119–122 固件留下的扫描 | 加拟文 5 |
| 6 | KA:29–39 保护域表 | 加两行（拟文 6），失效规则写在这里，第 2 处不重复 |

拟文 2a（插在“The holders only write pixels”之前）：

```markdown
Each display engine has a driver of its own, which runs one display device
service: on the Pi 5 one for the HVS with its pixel valves and both HDMI
outputs, and one for each RP1 DSI output in use; on QEMU virt one for the
VirtIO GPU device. The driver of the BCM2712 engine sets the HDMI and HVS
clocks of a mode through the mailbox service; an RP1 DSI driver takes its
clocks from RP1. The display drivers cover RP1 DSI panels, whose control
side channel on RP1 I2C and GPIO goes through the domain that holds those
registers, and BCM2712 HDMI outputs; they do not drive panels on RP1 SPI
or DPI. Clients and the display server render on the CPU, nothing is
rendered on the GPU, and each output scans out one plane. Where a device
raises no vertical blanking interrupt, the service generates vertical
blanking events from a timer at the refresh rate of the mode.
```

拟文 2b：

```markdown
- **Input.** The driver of a USB host controller programs DMA; the class
  driver of each USB HID device runs in a process of its own, takes the
  reports from the host controller driver with the time at which their
  interrupt was taken, and runs the input device service of that device. A
  keyboard on an RP1 I2C bus signals with an RP1 GPIO interrupt or is
  polled. The input drivers cover USB HID keyboards on the RP1 USB host
  controllers, directly or through one hub, and keyboards on RP1 I2C. The
  reserved stop key is either a usage of a keyboard, recognized by the class
  driver of that keyboard, or a separate RP1 GPIO line, whose edges the
  domain that holds the GPIO registers forwards to a GPIO key driver that
  does not depend on USB. The driver that recognizes its long press reports
  it straight to the root supervisor. Keyboards scanned through RP1 GPIO and
  keyboards on the BCM2712 USB 2.0 port are not covered.
- **Development display.** On QEMU virt the development display is a
  VirtIO GPU device with 2D commands on a VirtIO MMIO transport; on the
  Pi 5 it is a monitor on HDMI0.
```

拟文 5：

```markdown
When it starts, the driver of the BCM2712 display engine tells the firmware
through the mailbox service that the firmware display is done and turns off any pixel valve that is
still running, before it grants any buffer to a holder.
```

拟文 6：

```markdown
| Display driver | The registers, interrupts and scan-out DMA of one display engine, its display device service and the buffers of that service | Holders reconnect when it restarts; the scan-out is stopped and drained before its buffers are reclaimed |
| Input driver | One USB host controller with its DMA; or one USB HID device, one I2C keyboard or one GPIO key, with its input device service and the reserved stop key registered to it | Only the devices that it drives stop delivering events; a host controller is stopped and drained before memory is reclaimed |
```

链接：Devices and DMA 一节已链接 `docs/domains/README.md#domains`（KA:1178–1179）；不新建页面。

## 不在本提案

照抄任务行（P:248）：显示与输入驱动（0.2「设备权限、输入与显示」）；GUI 桥接（0.2「文档与 GUI 桥接」）；显示协议、显示服务器与合成、窗口与外壳、GUI 框架（kosmo）；网络栈（0.4「网络与 TLS」）；电脑伴侣（0.5「电脑伴侣与交换」）。另按开工记录：连接方式（批 2）；器件选型（kyto 的四份选型 ADR）；背光与电源管理（`krepi/0.1/F01/T05`）；IF-24 的操作、字段与版本细节，含时间戳的颗粒、完成事件的时间来源与 xHCI 到类驱动的内部协议（krepi 在 0.2 规定）；停止键的长按时长、超时与紧急动作（DS:170）；USB 指点设备的落点（scope:389）与触摸；QEMU 上的输入设备与两个 virtio 设备的分页写法（0.2 实例化）；KD-72 的其余三处（开工记录“执行者写定”第 6 项）。

## 参考文献

本次只读核对过的来源（2026-11-15），副本的 SHA-256 登记在工件目录的底稿中。

- [QEMU] QEMU，标签 `v8.2.2`（`11aa0b1ff115b86160c4d37e7c37e6a6b13b77ea`，krepi CI 所用的版本）：`docs/system/arm/virt.rst:72–76`；`docs/system/devices/virtio-gpu.rst:31–47`、`:59–69`；`hw/arm/virt.c:159–160`、`:1052–1116`、`:1283–1302`；`include/hw/arm/virt.h:44`；`hw/virtio/virtio-mmio.c:161–167`、`:750`；`hw/display/virtio-gpu.c:1013–1080`；`hw/display/virtio-gpu-pci.c:50`；`include/hw/virtio/virtio-gpu.h:164–166`；`include/standard-headers/linux/virtio_gpu.h:236`；`hw/display/ramfb.c:22–29`、`:80–155`（其中 :100–119 为配置的生效）；`hw/core/sysbus-fdt.c:474`、`:497`；`docs/specs/fw_cfg.rst:179–235`；`ui/qemu-pixman.c:96–102`；`hw/display/bochs-display.c:165–178`、`:270–296`；`qapi/ui.json:159–204`。https://gitlab.com/qemu-project/qemu/-/tree/v8.2.2
- [VIRTIO] OASIS，Virtual I/O Device (VIRTIO) Version 1.2，Committee Specification 01（2022-07-01）：§5.7.4、§5.7.5、§5.7.6（命令表在 §5.7.6.8）。https://docs.oasis-open.org/virtio/virtio/v1.2/cs01/virtio-v1.2-cs01.html
- [RPi-Linux] Raspberry Pi 的 Linux 内核树，`rpi-6.12.y` 的提交 `ab4372076bb840600e522ae776887ae2bc488fa6`：`arch/arm64/boot/dts/broadcom/` 下的 `bcm2712.dtsi`（:259–261、:284–324、:326–427、:429–444、:612–623）、`bcm2712-ds.dtsi`（:191–194、:215–217）、`bcm2712-rpi-5-b.dts`（:276–291）、`bcm2712-rpi-cm5.dtsi`（:390–398）、`rp1.dtsi`（:313–380、:482–490、:1018–1046、:1152–1225）；`drivers/gpu/drm/vc4/` 下的 `vc4_drv.c`（:89、:335–338、:390–404）、`vc4_crtc.c`（:553–612）、`vc4_hvs.c`（:1570–1583）、`vc4_plane.c`（:33–240、:2194–2212、:2775–2786、:2831–2853）；`drivers/clk/bcm/clk-raspberrypi.c:94–117`；`include/soc/bcm2835/raspberrypi-firmware.h:100`；`drivers/gpu/drm/rp1/rp1-dsi/rp1_dsi.c`（:103–141、:291–307）、`rp1_dsi_dma.c:395–406`；`drivers/gpu/drm/v3d/v3d_drv.c:287–288`、`v3d_mmu.c:1–18`、`v3d_bo.c:5–16`；`drivers/usb/host/xhci-mem.c`（:44、:2458–2484）；`drivers/hid/usbhid/hid-core.c:1158–1159`；修订时另核对：`bcm2712.dtsi:189–191`（soc 总线的 `ranges`）、`:334–352`（DDC 节点）、`:379`（HDMI0 的 `cec`），`bcm2712-ds.dtsi:122–128`（PM 块）、`:417–419`（V3D 的电源域、复位与时钟），`vc4_plane.c:2809`、`:2841–2844`、`:2871–2877`（叠加平面与光标平面），`v3d_mmu.c:1`（SPDX）。https://github.com/raspberrypi/linux/tree/ab4372076bb840600e522ae776887ae2bc488fa6
- [Mesa] Mesa，标签 `mesa-26.3.0`（`0a6fa60abb737d26ac8a316a4aad7c9ddf64f9e4`）：`docs/drivers/v3d.rst:4–21`、`:30–44`；`docs/features.txt:246`、`:497`；`docs/license.rst:31–34`。https://gitlab.freedesktop.org/mesa/mesa/-/tree/mesa-26.3.0
- [RPi-doc] Raspberry Pi documentation@`c6a64966af136da21a1e55551c5a395cb6987fce`（2026-11-13）：`documentation/asciidoc/computers/config_txt/boot.adoc:92–94`；`documentation/asciidoc/computers/processors/bcm2712.adoc:5`、`:17–19`。https://github.com/raspberrypi/documentation/tree/c6a64966af136da21a1e55551c5a395cb6987fce
- [RP1] Raspberry Pi Ltd，RP1 Peripherals，release 1.1（2023-11-07）：第 1 章 p.4；表 2 p.9–10；§3.1.2 p.17；第 5 章 p.62；§6.2 p.80；第 8 章 p.88；表 145 p.89（页脚印的页码；PDF 页号 = 印刷页码 + 1）。副本 SHA-256 `87fb7b24e8d9add075b849d095a107827610c0409ea194785af624c1ea986c3d`，同 SC 的登记。
- [CM5-DS] Raspberry Pi Ltd，Compute Module 5 数据手册，Release 3（构建 2026-06-08）：§2.9.1 表 1 p.11–12；§2.12.2 表 3 p.14（页脚印的页码）。副本 SHA-256 `80070fefd8db6e8abc6e146c8b7b5fb318ba129cc1e28826936d547fde79c863`。
- [Pi5-brief] Raspberry Pi Ltd，Raspberry Pi 5 产品简介（Published November 2026）：p.1 与 p.2 的规格表。副本 SHA-256 `f1ca525452e6fa4e9592a6705e41fb811bf12709d0605fd7cc2099c1b25534f3`。
- [Redox] redox-os/drivers@`20ffe4d7f4a85b7cc1f59495d7e6e355fed4cb06`：`usb/xhcid/drivers.toml:13–17`；`input/usbhidd/src/main.rs:10–12`、`:169–205`。https://gitlab.redox-os.org/redox-os/drivers
- [Genode] genodelabs/genode@`0f275e7afaab44e9a45cecd0eac0b88691278477`：`repos/dde_linux/src/driver/usb_hid/README:1–6`。https://github.com/genodelabs/genode/tree/0f275e7afaab44e9a45cecd0eac0b88691278477
- krepi@`177503e`：`docs/conventions/testing.md:546–549`（QEMU 命令行）；`docs/architecture.md`（KA，D6 的各处）。

[plan]: ../../plans/krepi-0.1.md
[mig]: ../../plans/krepi-id-migration.md
[ts]: ../../plans/krepi-target-scope.md
[st]: ../../progress/projects/krepi-0.1.md
[sr]: ../../progress/history/krepi/2026-11-15-f01-t04-start.md
[ds]: kosmo-display-stack.md
[sc]: kyto-screen-landscape.md
[kb]: kyto-keyboard-landscape.md
[mk]: ../architecture/microkernel.md
[ko]: ../../plans/kosmo-0.1.md
[ky]: ../../plans/kyto-0.1.md
[a05]: ../decisions/0005-rust-microkernel.md
[a31]: ../decisions/0031-kyma-kyto-hardware-line.md
[a33]: ../decisions/0033-kosmo-long-term-plan.md
[a35]: ../decisions/0035-krepi-storage-boot-device-trust.md
[a39]: ../decisions/0039-kyto-form-families-and-cm5-platform.md
[a45]: ../decisions/0045-kosmo-framework-rendering-determinism.md
