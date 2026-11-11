# Raspberry Pi 5 平台契约

板型决策见 [ADR-0004](../decisions/0004-raspberry-pi-5-platform.md)，当前实物配置和已验证范围只在 [System 项目](../../progress/archive/system.md) 维护。本文定义约束，板级工作原由 [System 计划](../../plans/archive/system.md) 分项验收，现由 krepi 的阶段计划承担，外围电气设计、结构设计与 HIL（实验台工具与实验台硬件）由 kyto 承担（[仓库地图](../governance/repositories.md#仓库)，[ADR-0036](../decisions/0036-kyma-into-kyto-and-hil.md)）。开发夹具的 [无卡网络启动](pi5-network-boot.md) 与 [LCUS-1 电源控制](pi5-relay-control.md) 分别规定镜像发布、维护恢复和冷启动操作。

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

## 驱动交接与故障边界

[ADR-0005](../decisions/0005-rust-microkernel.md) 允许先用独立标识的受信 EL1 UART/PCIe/RP1 bring-up 代码探测板级资源，无需等待通用设备授权机制。最终普通驱动必须迁入 EL0；QEMU 的设备授权样例与 Pi 5 实际驱动迁移分别验收。交接时旧 EL1 驱动停止访问，新实例获得唯一资源所有权。内核保留 GIC/定时器及应急诊断等必要原语。

设备撤权包含 MMIO、IRQ、时钟/复位与在途 DMA；IOMMU/缓存一致性必须逐设备路径核实。无法确认 DMA 停止时不能回收重用缓冲；共享 RP1/PCIe 父节点复位由设备管理策略控制，不能授给任意子驱动。完整契约见 [微内核架构](microkernel.md)。

## 电源、散热与装配

采用 Pi 5 整板意味着重新测量接口、安装孔、散热器/风扇、连接器与线缆空间，不能沿用 Zero 形态。官方建议合适的 5V/5A USB-C 电源，持续负载时主动散热有利于性能；该电源额定值不是整机持续耗电量。[官方硬件与供电说明](https://www.raspberrypi.com/documentation/computers/raspberry-pi.html)

开发阶段先以稳定外部供电验证。后续实测空闲、CAS/证明编译负载、显示和外设功耗，连同风扇、温度/降频、关机/唤醒行为定义电池和续航。裸机下风扇、温度和电源按钮管理也需要驱动/策略，不因板卡自带接口而自动具备。便携计算器目标保留，尺寸和续航指标尚未冻结。
