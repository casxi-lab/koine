# ADR-0004：开发板改为 Raspberry Pi 5

- 日期：2026-10-08（America/Los_Angeles）。
- 状态：已采纳，用户明确选择；最小 EL2 启动/UART 探针三轮真机验证 PASS，完整 BSP 验收未完成。
- 替代范围：原 Zero 2 WH 硬件目标，以及 ADR-0003 第 1 项中的板型选择；其他平台与应用要求继续适用。

## 决策与原因

casxi 的开发板与首版整机原型以 **Raspberry Pi 5 整板**为基线。用户基于 I/O、内存和计算能力作出调整，以承载 CAS、绘图、Python、本机形式化编译/运行/检查及多应用界面。Rust、自研裸机、不运行 Linux、独立仓库和先模拟再真机的顺序保持。

官方规格列出 BCM2712 四核 Cortex-A76，以及多个内存容量选项；Pi 5 还提供 USB、PCIe 和显示等接口。这些硬件资源为应用规模提供空间，但不代表自研系统已获得对应驱动、桌面运行时兼容性或性能保证。[Pi 5 产品规格](https://www.raspberrypi.com/products/raspberry-pi-5/)

本决策最初采纳时具体 RAM SKU 暂未确定，内存布局和应用预算保持可配置。用户此前确认准备好的板卡是 Zero 2 WH；Pi 5 的到手状态、电源、散热和调试线缆仍待确认，不沿用原板的“硬件已齐备”结论。当前不采购、不写卡，不增加第二个活动硬件目标；旧板只保留为历史选择。

2026-10-08 到货确认：用户已准备 **Pi 5 8GB、27W 电源、主动散热、官方 Debug Probe**。首轮采用专用三针 UART；microSD 尚未接入 Mac，卡内数据保留要求仍待确认。当前开始 M04 启动准备，独立探针的编译/制品检查不构成实机验收；EEPROM 版本、板卡修订、上电/回显和实际 RAM 图待日志核验。当前检查点见 [System 项目记录](../../progress/projects/system.md)。

同日设备澄清：用户确认实际为 **USB 转 TTL 串口适配器**，Pi 5 端仍使用专用三针 UART；此前的“官方 Debug Probe”描述不再作为当前基线。具体型号已确认为 Waveshare USB TO TTL (D) / FT232RNL；厂商文档说明支持 3.3V/5V TTL 切换并提供 Pi 5 SH1.0 接线，应使用 3.3V 档。microSD 已获用户明确清除授权并完成制卡、回读和弹出，详见 System 当前检查点。

2026-10-08 真机子项通过：同一探针镜像完成三次冷启动及三个独立新鲜 UART 挑战，EEPROM `66f33f7e`（2026-05-11）与默认 BL31 `v2.6-240-gfc45bc492`、EL2 入口、Cortex-A76 r4p1 和 DTB 指针已核对。仅最小探针/UART 通过，完整 EL1 内核、RAM 图/MMU/IRQ/定时器/RP1 仍需适配和验收；原始日志与范围见 [System 当前检查点](../../progress/projects/system.md)。

## 系统设计影响

| 边界 | Pi 5 实现要求 |
| --- | --- |
| 通用内核与 BSP | AArch64 异常、内存、任务和 syscall 可继续在 QEMU virt 验证；BCM2712 启动、地址/中断/时钟与 RP1 外设属于独立 BSP。CPU 型号不能决定整块板的设备模型 |
| 启动与设备描述 | 锁定 Pi 5 EEPROM/启动固件、配置、DTB、镜像和入口契约；核验异常级、CPU 初态、次级核停驻、RAM/保留区。不能照搬 Zero 系列固件文件或 QEMU 的 ELF 装载地址 |
| 地址和内存 | 物理地址/范围使用 `u64`，处理 FDT 的多 cell 地址与总线 ranges；RAM 容量和高地址 MMIO 是两件事，低容量板也不能假定设备地址能放进 `u32`。页表地址位宽按 CPU/板图核实；寄存器访问宽度仍由设备定义 |
| BCM2712 与 RP1 | 区分 SoC 内设备和经 PCIe 连接的 RP1。早期控制台优先评估独立调试 UART；40-pin 上的 GPIO/UART、I²C/SPI 等不能直接套用旧板寄存器和中断。需明确 PCIe 窗口、RP1 地址转换、时钟/复位与中断路由 |
| 中断/缓存/DMA | QEMU 和 Pi 5 的控制器、定时器、中断号分别固定和验证；DMA 总线地址、CPU 物理地址、缓存一致性及缓冲区所有权分别描述，不把总线地址当指针 |
| 多核 | 首轮仍单核启动与调度，其他核可靠停驻。后续 SMP 单独验收启动/核间中断、锁与内存序、TLB shootdown、每核栈/调度状态；当前不声明利用全部四核 |
| 应用平台 | Python 与形式化 PY/PF-C/PF-R/PF-K 必需门不降低。增加资源不替代依赖审计、EL0 隔离、停止、内存限额和真实样例测试；解释器/证明引擎仍待选型 |

RP1 经 PCIe 承担大量外部 I/O，依据 [官方 BCM2712 说明](https://github.com/raspberrypi/documentation/blob/master/documentation/asciidoc/computers/processors/bcm2712.adoc)。UART 和启动配置以 [官方配置文档](https://www.raspberrypi.com/documentation/computers/configuration.html) 及 [启动文档](https://www.raspberrypi.com/documentation/computers/raspberry-pi.html) 为核对入口。裸机所需的初始化和协议仍需实现时逐项验证；Linux 文档中的设备路径/驱动可用不等于 casxi 可用。

官方配置文档区分专用三针调试口 UART10 与 RP1 路径；Pi 5 固件位于 EEPROM，不采用旧 `start*.elf` 组合，启动分区要求非空 `config.txt`。系统自身仍保留调试 ELF，实际启动镜像/加载位置另行锁定。官方 [BCM2712 DTSI](https://github.com/raspberrypi/linux/blob/rpi-6.18.y/arch/arm64/boot/dts/broadcom/bcm2712.dtsi) 包含高位外设窗口与 `arm,gic-400` 定义；实现时固定源码 commit 并核对实际交付 DTB，不能因 A76 推断 GICv3，也不能把 Linux 镜像的页大小当成裸机强制要求。

## 对现有里程碑的调整

- **M02**：继续既定 QEMU 返回帧与定时 IRQ；把 GIC/定时器配置保留在平台边界，不因换板重新标记旧测试。
- **M03**：补足高位物理/设备地址、FDT 范围/保留区解析、溢出和 MMIO 属性测试；未来另加高地址用例，当前 128MiB 配置保持可复现。
- **M04**：既有 UUID 不变，改名为 `M04 · Raspberry Pi 5 板级验证`。依次核验启动契约与调试 UART、真实计时/异常/内存、RP1 路径和最小 GPIO 输入输出，记录版本及重复上电结果。完整 USB/显示/存储/网络驱动按后续需求交付，不由最小 BSP 验收代替。
- **M05–M07**：机制与必需运行时目标保持，硬件联合验收目标改为 Pi 5；QEMU 结果与真机结果分别记录。
- **R04–R06**：根据 Pi 5 重新规划输入显示、供电、散热、接口可达性、外壳与续航；hardware/mechanical 仓库仍在实际启动时建立。

## 微内核边界的后续细化

[ADR-0005](0005-rust-microkernel.md) 保留上述 M04 的板级探测范围；可用明确标识的受信 EL1 UART/PCIe/RP1 bring-up 代码先完成探测，不依赖 M05。最终普通驱动在 EL0；M05 的 QEMU 授权机制与 M06 的 Pi 5 驱动迁移分别验收，后者依赖 M04 与 M05。交接时旧 EL1 驱动停止访问，新实例获得唯一资源所有权。内核保留 GIC/定时器及应急诊断等必要原语。

设备撤权包含 MMIO、IRQ、时钟/复位与在途 DMA；IOMMU/缓存一致性必须逐设备路径核实。无法确认 DMA 停止时不能回收重用缓冲；共享 RP1/PCIe 父节点复位由设备管理策略控制，不能授给任意子驱动。完整契约见 [微内核架构](../microkernel-architecture.md)。

## 电源、散热与装配

采用 Pi 5 整板意味着重新测量接口、安装孔、散热器/风扇、连接器与线缆空间，不能沿用 Zero 形态。官方建议合适的 5V/5A USB-C 电源，持续负载时主动散热有利于性能；该电源额定值不是整机持续耗电量。[官方硬件与供电说明](https://www.raspberrypi.com/documentation/computers/raspberry-pi.html)

开发阶段先以稳定外部供电验证。后续实测空闲、CAS/证明编译负载、显示和外设功耗，连同风扇、温度/降频、关机/唤醒行为定义电池和续航。裸机下风扇、温度和电源按钮管理也需要驱动/策略，不因板卡自带接口而自动具备。便携计算器目标保留，尺寸和续航指标尚未冻结。

## 历史证据与迁移边界

既有 QEMU virt / Cortex-A53、单核、128MiB、ELF 入口和固定 icount 结果继续作为通用 AArch64 基线，不能改称 Pi 5 模拟或性能结果。QEMU `virt` 是通用虚拟平台，不复现 Pi 5 的 BCM2712/RP1、固件和真实 I/O。[QEMU virt 文档](https://www.qemu.org/docs/master/system/arm/virt.html)

原 M00 PASS、M01 QUALIFIED 和宿主时间模式 FAILED/根因待查不变。历史记录保留 Zero 2 WH 当时的目标；当前计划、System README 与 Linear 使用 Pi 5。此决策没有改动固件、测试配置或运行结果，也不表示 M02–M07 已实现。
