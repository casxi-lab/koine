---
kind: research
date: 2026-11-24
baseline: [koine@94194945, krepi@06996705]
projects: [krepi]
---

# krepi 可移植性调研：三块目标板、先例与现状里的架构假设

研究日期：2026-11-24（America/Los_Angeles）。本文是 [ADR-0065](../decisions/0065-krepi-portability.md) 的调研底稿：负责人要 krepi 保留扩展到更多板与指令集架构的可能，初步目标是 SpacemiT K3-CoM260、Arduino VENTUNO Q 与 Hardkernel ODROID-H5；为此做的三份调研（三块板逐项核实、多架构与多板的先例、krepi 现状里的 aarch64 与板级假设）在这里压缩成一份，只留决定要用的事实、出处与对照。本文是背景研究，不给任何任务增加交付物或判据（TS-01），也不表示哪块板已经排入或验收；采纳的原则、决定点与范围以 ADR-0065、[krepi 交付计划](../../plans/krepi.md) 与 [目标全集](../../plans/krepi-target-scope.md) 为准，本文与它们不一致时以它们为准。仓库现状依据 koine main@`94194945` 与 krepi main@`06996705`（krepi #69 的合并，`krepi/0.1/V01/T02` 批 1）。

## 范围与方法

- **做法。** 三份调研于 2026-11-23 至 2026-11-24 做成，都只读：不改仓库，不运行构建与证明；读仓库用只读导出。调研时 koine 的导出是 main@`a04bd240`，本文所引的 koine 文件在它与 `94194945` 之间没有改动，引文一律写 `94194945`。下载的网页与文件只当数据读。原稿、每条出处支撑哪些事实的出处表与下载的数据在项目组工件目录 `krepi-portability-2026-11-24/research/`（不入库）。
- **上游基线。** Linux master@`8d7fe9885c62`（7.4-rc4 之后）；U-Boot master@`ee1b3477e3af`；OpenSBI master@`61f1973bd503`；QEMU master@`2bfbe39d0fff`；coreboot main@`667bb51c3634`；seL4 master@`78b0c34e`；l4v master@`18e1416c`；seL4 Microkit main@`eb16d479`；Fuchsia main@`32896768`；Tock master@`b89939e0`；Hubris master@`969bac2b`；Zephyr main@`eaa0fe1d`；NOVA release@`ec4a8794`。
- **出处与可信度。** 方括号里的 B 号是三块板的出处，P 号是先例的出处，都列在文末 [出处](#出处)，访问日期都是 2026-11-24；B 号与 P 号沿用调研原稿的编号，所以有空号。可信度分三级：**一手**（厂商数据手册、官方文档、上游源码树与提交）、**二手**（新闻、评测、零售页）、**推断**（由事实推出，没有实测或查证）；凡没有找到出处的写“未证实”。
- **仓库引文。** 写作 `krepi@06996705:路径:行`「原文」或 `koine@94194945:路径:行`「原文」。
- **简称。** K3 指 SpacemiT K3-CoM260（模组与它的 SoC K3），VENTUNO Q 指 Arduino VENTUNO Q（Qualcomm QCS8275，即 IQ-8275），H5 指 Hardkernel ODROID-H5。

## 三块板

### K3-CoM260（RISC-V）

| 项 | 事实 | 可信度 | 出处 |
| --- | --- | --- | --- |
| 产品形态 | SpacemiT 的计算模组，260 针 SO-DIMM 金手指（载板原理图中模组连接器的元件名为 `CON_SODIMM_260`）；开发套件是模组加参考载板，Banana Pi BPI-SM10 是同一模组的开发套件 | 一手 | [B10, B11, B15] |
| 指令集与核 | RV64；上游 DT 有 8 个 `spacemit,x100` hart，`mmu-type = "riscv,sv39"`，扩展含 `h`、`smaia`、`ssaia`、`sstc`、`svpbmt`、`svnapot`、`svinval`、`zicbom`；厂商称 X100 合 RVA23 | 一手 | [B1, B10, B12] |
| 不对称的 hart | 另有 8 个 A100 AI 核（hart 8–15，无 H 扩展，VLEN 1024；X100 的 VLEN 是 256）；上游 Linux DT 只描述 X100 | 一手 | [B9, B10] |
| 入口特权级 | 内核在 S 模式，M 模式常驻 OpenSBI（引导日志 `Domain0 Next Mode : S-mode`） | 一手；日志取自同一 SoC 的 Pico-ITX 板，用到 CoM260 上属推断 | [B6] |
| 交接 | Linux 的 RISC-V 约定：`a0` 为 hartid，`a1` 为 DTB 地址，`satp` 为 0；也可经 U-Boot 提供的 UEFI | 一手 | [B25, B26] |
| 启动链 | BootROM → 厂商 FSBL（U-Boot SPL 2022.10 的厂商分支，做 DDR 训练；主线 U-Boot 还没有 K3 的 SPL）→ OpenSBI `fw_dynamic` → U-Boot → OS；OpenSBI 主线 2026-10-28 才加入 K3，`v1.9` 标签里只有 K1 | 一手 | [B6, B9] |
| 中断 | AIA：S 级 APLIC（512 源，MSI 模式交给 S 级 IMSIC）；M 级 APLIC 与 IMSIC 标 `reserved`；没有 PLIC | 一手 | [B1] |
| 计时器与多核 | ACLINT MTIMER 24 MHz（M 级）加 Sstc（S 级 `stimecmp`）；多核经 SBI HSM | 一手 | [B1, B6] |
| 控制台 | `spacemit,k3-uart`、`intel,xscale-uart`（8250 系）@ `0xd4017000`；SBI DBCN 可用 | 一手 | [B1, B6] |
| IOMMU 与 DMA | 厂商称有 RISC-V IOMMU（PCIe 侧）与 IOPMP，上游 DT 没有 IOMMU 节点；SoC 总线标 `dma-noncoherent` | 一手 | [B1, B10, B12] |
| 硬件描述 | FDT；上游 Linux 有 `k3.dtsi`（v7.0 起）、`k3-com260.dtsi` 与 `k3-com260-ifx.dts`（v7.2 起），截至基线还没有 PCIe、UFS、IOMMU 节点 | 一手 | [B1, B2, B3] |
| 模拟 | QEMU 没有 SpacemiT 机型；`virt` 机型可选 `aia=aplic-imsic`、`aclint=on`，有 `rva23s64` CPU 模型；能在中断、计时、SBI 与页表上近似 K3 | 一手（QEMU 文档与源码）；近似程度属推断 | [B22, B23] |
| 文档公开 | 产品简介、套件用户指南、载板原理图公开；没有找到公开的寄存器级手册，要不要 NDA 未证实 | 一手；未证实 | [B10, B11, B12] |
| 载板兼容 | BPI 称它的载板与 Jetson Orin Nano 硬件兼容；Milk-V 称它的 Jupiter 2 NX 模组兼容 Jetson 载板，Jupiter 2 NX 与 K3-CoM260 是否同一设计未证实；针脚都没有核对 | 一手（厂商宣称）；未证实 | [B15, B17] |

### VENTUNO Q（AArch64，Qualcomm）

| 项 | 事实 | 可信度 | 出处 |
| --- | --- | --- | --- |
| 产品形态 | Arduino ABX00181 整板，160×100 mm，16 GB LPDDR5 加 64 GB eMMC；板上是 Qualcomm 的 Monza SoM（QCS8275，Monaco 家族），另有 STM32H5F5 MCU，经 USB 2.0 与 SWD 接 SoC | 一手 | [B28, B30, B40] |
| 指令集与核 | AArch64，Armv8.2（Kryo Gen 6）；上游 DT 中 cpu0–3 为 `arm,cortex-a78c`，cpu4–7 为 `arm,cortex-a55` | 一手 | [B31, B40] |
| 中断 | GICv3（`arm,gic-v3`，分发器 `0x17a00000`）；上游 DT 未见 ITS 节点 | 一手 | [B31] |
| 计时器与多核 | Arm 通用计时器；PSCI 1.0，`method = "smc"` | 一手 | [B31] |
| 交接 | DT 打包在 `dtb.bin`，由 UEFI 选出、经 EFI stub 交给内核，不是寄存器直交 | 一手（Qualcomm Linux 的通用文档，不点名 SoC 或板）；用到 VENTUNO Q 上属推断 | [B38] |
| 入口特权级 | Qualcomm 的文档写内核在非安全 EL1；上游提交 `a3e3203d04e6` 写 Monaco 的 IoT 板都在 Gunyah 下，Linux 只能在 EL1 启动（另有走 KVM、进 EL2 的配置）；VENTUNO Q 出厂走 Gunyah 还是 KVM 未证实，Arduino 的数据手册不写启动链 | 一手（SoC 与平台的通用文档、上游提交）；未证实 | [B32, B34] |
| 启动链 | PBL → XBL（EL3 安全态，DDR、PMIC）→ QTEE → Qualcomm Hypervisor（Gunyah）→ EDK II 或 U-Boot（UEFI）→ systemd-boot → Linux | 一手 | [B34, B38] |
| 闭源固件 | XBL、QTEE、Hypervisor 镜像、DSP 与 GPU 固件；Gunyah 的开源仓库只支持 QEMU 与 FVP | 推断（依 Qualcomm 文档与开源仓库的 README） | [B34, B43] |
| 控制台 | Qualcomm GENI UART（`uart7` @ `0x99c000`），依赖固件留下的时钟配置 | 一手；时钟一点属推断 | [B29, B31] |
| IOMMU | 三个 SMMU-500（`apps_smmu`、`pcie_smmu`、`adreno_smmu`） | 一手 | [B31] |
| 模拟 | QEMU 没有 Qualcomm 机型；`virt` 可设 `gic-version=3`，CPU 模型有 `cortex-a55`、`cortex-a76`，没有 `cortex-a78c` | 一手 | [B24] |
| 文档公开 | Arduino 数据手册与原理图公开；QCS8275 数据手册公开；QCS8275 的 TRM 跳转 Qualcomm ID 登录 | 一手（TRM 一项为访问实测） | [B28, B40, B42] |

### ODROID-H5（x86-64）

| 项 | 事实 | 可信度 | 出处 |
| --- | --- | --- | --- |
| 产品形态 | Hardkernel 的 x86 板，2026 年 5 月发布，230 美元；1 条 DDR5 SO-DIMM，单通道，最大 64 GB；eMMC 插座与 4 个 M.2 | 一手（厂商产品页） | [B46] |
| 指令集与核 | x86-64，Intel Core i3-N300（Alder Lake-N），8 核 8 线程；VT-x、EPT、VT-d、Boot Guard | 一手 | [B46, B50] |
| 出厂固件 | AMI UEFI（BIOS 1.2，2026-04-09） | 二手（评测） | [B52] |
| 入口 | UEFI x64 交接：长模式、按 UEFI 内存图恒等映射，`RCX` 为映像句柄，`RDX` 为系统表 | 一手（UEFI 规范） | [B26] |
| 硬件描述 | ACPI，没有设备树；具体有哪些表要实物 `acpidump` 确认 | 推断（强：Windows 11 支持、coreboot 移植生成 ACPI 表） | [B46, B47] |
| coreboot | 主线有移植，选 `SOC_INTEL_ALDERLAKE_PCH_N`、`FSP_TYPE_IOT`、`SUPERIO_ITE_IT8613E`、`HAVE_ACPI_TABLES`；仍要 FSP、ME 与 IFD 二进制 | 一手（移植）；推断（二进制一项依同平台的他板） | [B47, B49] |
| 中断与计时器 | LAPIC 与 x2APIC，TSC 恒频、支持 TSC deadline；IOAPIC 与 MSI | 二手（同族 N305 他机的实测）；IOAPIC 与 MSI 属推断 | [B51] |
| 多核 | INIT-SIPI-SIPI，APIC ID 由 MADT 给出 | 推断（x86 惯例） | — |
| 控制台 | Super I/O 的 COM1，端口 I/O `0x3f8`；出厂 AMI 固件下是否同样启用未证实 | 一手（coreboot 板级树）；未证实 | [B47] |
| 模拟 | `qemu-system-x86_64 -M q35` 加 OVMF | 推断（没有查 QEMU 源码） | — |

### Pi 5 与 QEMU virt（krepi 现状，对照）

- 入口：`krepi@06996705:docs/architecture.md:95`「The Pi 5 firmware enters at EL2 with the MMU off.」；QEMU virt 已有 EL1 入口：`krepi@06996705:docs/domains/boot-platform/README.md:86`「at EL1 when the machine has the secure state」。
- 中断与多核：`krepi@06996705:docs/architecture.md:99`「The BCM2712 uses a GIC-400, not a GICv3.」；`krepi@06996705:docs/architecture.md:112`「PSCI uses SMC on the Pi 5 and HVC on QEMU virt.」。
- 交接与常驻固件：`krepi@06996705:docs/architecture.md:138`「the kernel takes the address of the」；`krepi@06996705:docs/domains/boot-platform/README.md:91–92`「BL31 stays resident at EL3 with the PSCI services.」。
- IOMMU：`krepi@06996705:docs/architecture.md:1118`「the IOMMUs of the BCM2712 and the inbound windows of」。

### 合起来的范围

- 三块板横跨三种指令集架构（RV64、AArch64、x86-64）与两种硬件描述（FDT、ACPI 静态表）。另有两项也要算进抽象的范围：固件接口是三类（SBI；PSCI 加 UEFI 加常驻 hypervisor；UEFI 加 ACPI），入口特权级是三种（S 模式；EL1；UEFI 长模式）。交接分三类：寄存器里交 DTB（Pi 5、QEMU virt、K3 的现状）；UEFI 交 DT（VENTUNO Q；K3 经 U-Boot 的 EFI 也可入此类）；UEFI 交 ACPI（H5）。
- 三块新板的中断控制器都不是 Pi 5 的 GICv2：GICv3、AIA、APIC。常驻固件都比 Pi 5 的 BL31 多：OpenSBI；QTEE 与 Gunyah；SMM 与 CSME（推断）。它们都会进 krepi 的可信项清单。
- 先做哪块，三种排序不一致（推断）：按指令集架构与证明的代价，VENTUNO Q 最省（页表与核心不动），H5 最贵（四级页表、APIC、ACPI、UEFI），K3 居中（Sv39 的三级页表形状与现在相近，但异常、上下文、页表格式与 AIA 要新写新证）；按固件开放与可信基，K3 最好（OpenSBI、U-Boot 开源），VENTUNO Q 最差；按文档，H5（Intel 的公开手册）与 K3（上游代码）好于 VENTUNO Q（TRM 要登录）。

### 未证实、要实物或厂商确认的

- K3：寄存器级手册是否公开；厂商 FSBL 与 DDR 训练是否开源及其许可；RT24 实时核与主核的接口；RISC-V IOMMU 的实例与版本；X100 是否支持 Sv48 与 Svvptc；A100 hart 能否交给通用内核调度；与 Jetson 载板的针脚兼容；`k3-com260-ifx` 的载板是否就是 BPI-SM10 的载板。
- VENTUNO Q：出厂走 Gunyah 还是 KVM，用户能否切换；安全启动的熔丝状态；Gunyah 之下 GIC 与 PSCI 是直通还是虚拟；A78C 与 A55 的特性差异；QCS8275 TRM 的获取条件。
- H5：出厂 ACPI 表的清单；出厂固件下 COM1 是否在 `0x3f8`、有没有 SPCR 表；Secure Boot 与 Boot Guard 的出厂状态；N300 的 CPUID 特性（上表用同族 N305 的二手数据）。
- 三块板的实物启动日志、DTB 与 ACPI 导出都还没有；凡标推断的都要在实物上核对。

## 先例

### 要点

1. **证明按架构计，同一架构内的新平台几乎零成本。** l4v 的规格与证明在 `AARCH64`、`ARM`、`ARM_HYP`、`RISCV64`、`X64` 下各有一份架构专有部分 [P12]；2025-09 证明覆盖了 seL4 支持的全部 22 个 Arm 平台，第 23 个平台不需要新的证明工作 [P19]。但“只证一次”不是自然得到的：跨架构的部分 2026-09 才拆开，此前精化层有五份复制、42 万余行，拆分删去 25 万行 [P18]；C 精化至今每个架构一整份 [P13]。一种新架构的功能正确性约两年日历时间，另有资助方（AArch64：2022-03 开工、2024-04 完成）[P20, P21, P24]。二进制验证每种指令集架构用一份不同的 ISA 形式化 [P16]。
2. **“核心只吃自己的描述值”有直接先例，但先例中的转换器都在证明之外。** Zircon 的内核与驱动配置由 ZBI 条目驱动，boot shim 从设备树生成这些条目 [P29, P30]；seL4 在构建时用 `hardware_gen.py` 把 DTS 转成常量 [P3]，Arm 上内核运行时不解析 DTB；seL4 的已验证配置不含启动 [P9]。krepi 的 fdt 解析在可证明核心里并证明，比先例走得远。
3. **x86 上，内核都在运行时自己读 ACPI 静态表。** seL4 的 `acpi.c` 只读 RSDP、RSDT、MADT、FADT 的标志与 DMAR，没有 AML 解释器 [P6]（一手）；Zircon 的 PC 平台从交接取 RSDP、在内核中建 `acpi_lite` 解析器 [P31]，NOVA 两种架构共用只含表解析的 ACPI 代码 [P56]，两者的内核里没有 AML 解释器属推断。x86-64 的物理内存布局构建时未知 [P27]。
4. **所有先例在板之下都有一层可共用的代码或描述**：seL4 的 `src/plat/<SoC>` 与 `src/drivers`，Tock 的 `chips/`，Zephyr 的 board → SoC → series → family，Hubris 的 `chips/<chip>` [P1, P32, P35, P37]。模组与载板在先例里多是数据（DTS 的 dtsi、dts 与 overlay），不是代码层。体系结构标准件放架构层、厂商件放芯片层：Tock 的 NVIC 在 arch、SiFive PLIC 在 chip；seL4 的 GIC 在 `arch/arm/machine`、PLIC 在 `drivers/irq` [P4, P32]。
5. **平台清单的先例都在构建时编成静态对象。** Microkit 的系统描述文件编成 capDL [P27]，Hubris 的 `app.toml` 编成内核表 [P35, P36]；没有找到在启动时同硬件描述核对的做法（推断）。Hubris 把“芯片有哪些外设”（`chip.toml`）与“哪个任务用哪个外设”（`app.toml`）分成两份 [P35]；Microkit 的中断与 I/O 项按架构不同，x86-64 另有 `ioport` [P27]。
6. **纯构建时描述会把内存型号变成镜像变体。** Microkit 把 Raspberry Pi 4B 按内存分成四个板目标 [P28]，seL4 的 Pi 5 用仓库自带的 DTS 并假定 2 GB 型号 [P4]；krepi 现在一份镜像覆盖 Pi 5 的五种内存型号，靠的是运行时读固件交来的树。
7. **CPU 描述按架构分形。** Zircon 的拓扑条目对 arm64、x64、riscv64 各一种架构信息：arm64 是各级 cluster ID 与 GIC ID，x64 是 APIC ID，riscv64 是 hart ID [P29]。
8. **支持分级与验证状态分开写。** seL4 的平台表另有 Proofs 两列 [P10]；Rust 的 Tier 1/2/3 按 CI 是否构建、是否跑测试与维护者人数分 [P52]；Tock 的板分三档，新板进 Tier 3 [P32]；FreeBSD 的档次按发布与安全公告 [P55]。档次的判据都是“在哪里测、谁维护、发布承诺”三项。

### 先例总表

| 先例 | 分层 | 硬件描述何时、谁转换 | 板与系统清单 | 分级 | 证明按架构 |
| --- | --- | --- | --- | --- | --- |
| seL4 内核 | arch（3 种）、plat（多按 SoC）、drivers [P1] | 构建时：仓库内 DTS 加 overlay，`hardware_gen.py` 生成 C 头；x86 运行时读 ACPI 静态表 [P3, P6] | 内核没有；`chosen` 节点点名内核设备 [P4] | 平台表加验证级别 [P10] | 每架构一份专有规格与证明，平台差异在主证明内 [P12] |
| seL4 Microkit | SDK 的板即 seL4 平台加 loader 参数 [P28] | 不含硬件描述，地址与中断手写 [P27] | 系统描述文件，构建时编成 capDL [P27] | 无 | 描述到 capDL 的证明未完成 [P16] |
| Zircon | arch（3 种）、platform [P31] | 运行时：boot shim 从 DT 生成 ZBI 条目；x86 内核另读 ACPI [P29, P30, P31] | 板驱动由条目选 [P29] | 未查 | 无 |
| Tock | arch（按核）、chips（按 MCU 族）、boards、capsules [P32] | 无描述语言，板的 `main.rs` 写代码 | 板的 `main.rs` | Tier 1/2/3 [P32] | 无（部分模块用 Flux） |
| Hubris | `Arch` trait，只有 ARMv6/7/8-M [P36] | 构建时：`chip.toml`、`memory.toml` [P35] | `app.toml`，构建时编成内核表 [P35] | 无 | 无 |
| Zephyr | board → SoC → series → family，CPU 簇 → arch [P37] | 构建时：DTS 加 bindings 生成 C 头 | `board.yml`、DTS、Kconfig [P37] | 未查 | 无 |
| NOVA | 架构 × 板 [P56] | 运行时：ACPI（两架构共用）或 FDT | — | 无 | 无 |

### 引导与平台标准

同一套平台层能覆盖的“一类板”，按交接与描述分三类（推断）：UEFI 加 ACPI（Arm SBBR、RISC-V BRS-I、x86 PC，H5 在此类）；UEFI 加 DT（Arm EBBR、RISC-V BRS-B 的 UEFI 一路，VENTUNO Q 在此类）；寄存器里交 DTB（Linux arm64 与 RISC-V 的启动协议，Pi 5、QEMU virt 与 K3 的现状）。EBBR 与 BRS 都规定 ACPI 与 DT 二选一 [P43, P49]；UEFI 2.10 写明 AArch64 交接时 MMU 已开、RISC-V 交接时在 S 模式 [P51]。RVA23 只强制 Sv39，Sv48 与 Svvptc 是可选 [P46]，RISC-V 服务器平台规范另要求 Sv48、Ssaia 与 BRS-I [P47]，所以 K3 这一类板走的是“定制”一路。seL4 与 Zircon 都还没有 APLIC 与 IMSIC 的内核驱动 [P1, P29]。

### 对照 krepi 的现行决定

| 现行决定 | 先例 | 判断 |
| --- | --- | --- |
| 核心不写 `cfg`：`koine@94194945:docs/decisions/0032-krepi-kernel-crate-layout.md:54`「除模块上的 `#[cfg(test)]` 外不写 `cfg`」；可证明子集规则 7：`krepi@06996705:docs/conventions/provable-subset.md:770`「Platforms are not told apart by a `cfg` that changes the shape of the code.」 | Tock、Hubris 以 trait 实例分开架构 [P33, P36]；seL4 以 `L4V_ARCH` 每架构单独构建与证明 [P12] | 同一架构内照旧成立；跨架构时规则所引的 seL4 做法只在同一架构之内，规则 7 的“平台”含不含指令集架构要写明 |
| 第二种指令集架构时拆 `kernel/arch/<isa>`：`koine@94194945:docs/decisions/0032-krepi-kernel-crate-layout.md:64`「某份 ADR 把第二种指令集架构加入目标范围时，才拆成 `kernel/arch/<isa>`」 | seL4、Zephyr、NOVA 都按指令集架构分目录 [P1, P37, P56] | 支持 |
| GIC 与计时器驱动在 arch、板给地址：`koine@94194945:docs/decisions/0032-krepi-kernel-crate-layout.md:74`「驱动代码在 arch，板 crate 给出地址、INTID 与所用的计时器」 | 先例只把体系结构标准件放架构层，厂商件放芯片层或驱动层 [P4, P32] | “一处”的范围要写清，否则厂商件会混进 arch |
| 不设内核驱动层、`boards/` 下不放共用 crate：`koine@94194945:docs/decisions/0032-krepi-kernel-crate-layout.md:113`「不设内核驱动层；`boards/` 下不放共用的 crate」 | 全部先例都有板之下的共用层 | 在多 SoC 的范围下同先例相反；这个问题在只有 BCM2712 时就已提出：`koine@94194945:plans/krepi-target-v0.2.md:95`「CM5 与 Pi 5 的板 crate 是什么关系，两者共用的 BCM2712 与 RP1 代码放在哪里」 |
| EL0 的保存上下文在核心：`koine@94194945:docs/decisions/0032-krepi-kernel-crate-layout.md:114`「EL0 的保存上下文 `context::Frame` 由 `krepi/0.1/F03/T05`、`krepi/0.1/F03/T06` 定义在核心」 | 先例都把寄存器布局放架构一侧，seL4 的机器与寄存器操作每架构一份 [P12, P33] | 可以留在核心，宜每种指令集架构一个布局模块 |
| 核心不按板命名、差异以描述值传入：`koine@94194945:docs/decisions/0063-krepi-board-neutral-core.md:47`「入口、类型、方法、变体、常量、模块与私有辅助项的名字都不含板名」 | seL4 第 23 个 Arm 平台零证明工作 [P19]；Zircon 的 ZBI 条目 [P29] | 支持同一架构内加板不改证明；描述值本身是 aarch64 的：`koine@94194945:docs/decisions/0063-krepi-board-neutral-core.md:60`「affinity 级用 MPIDR 四级的枚举」，VENTUNO Q 就会触发它的复核条件：`koine@94194945:docs/decisions/0063-krepi-board-neutral-core.md:140`「出现 CPU 节点的 `compatible` 不是 `arm,cortex-a76` 的板」 |
| 门只有一个提取三元组：`koine@94194945:docs/decisions/0023-krepi-proof-gate.md:281`「内核工作区路径、Lean 命名空间、提取三元组与注册表路径定义为一个 `Layout` 结构」 | seL4 每架构单独解析与证明 [P12] | 一份提取服务几种指令集架构没有先例；现行论证只覆盖同一架构：`krepi@06996705:verification/extraction.toml:32`「The two triples have the same architecture, OS and data layout」 |
| 设备授权只有 MMIO 页：`koine@94194945:docs/decisions/0021-krepi-object-abi-vm-execution.md:83`「设备授权的 MMIO 页」 | Microkit 的 `ioport`（只在 x86-64）[P27] | 只在 x86 要另一类资源 |
| 系统调用用 `svc #0` 与固定寄存器：`koine@94194945:docs/decisions/0021-krepi-object-abi-vm-execution.md:79`「原生用 `svc #0`」 | Tock 把参数传递留给架构实现 [P33] | ABI 宜定抽象槽，每种指令集架构一份寄存器绑定 |
| 启动的固件一致性约定：`koine@94194945:docs/decisions/0035-krepi-storage-boot-device-trust.md:112`「约定按 Linux arm64 启动协议」 | EBBR、BRS 与 UEFI 规范各架构的交接状态 [P43, P49, P51] | 每类交接一份约定 |
| 声明按矩阵写：`koine@94194945:docs/decisions/0052-krepi-long-term-plan.md:783`「按镜像、板型、验证等级的矩阵写」 | seL4 的已验证配置按架构 × 平台 × 特性列 [P9] | 矩阵的“板型”要含指令集架构与平台一维 |
| 两块主验收板都跑全矩阵：`koine@94194945:docs/decisions/0052-krepi-long-term-plan.md:464`「0.5 至 0.9 各版板上回归的机时与负责人的动手步骤约翻倍」 | Rust 的 Tier 1 要测试硬件，Tier 2 只保证构建 [P52] | 新板都进全矩阵时机时再成倍，宜以档次限定 |
| 0.2 队首的后端选型：`koine@94194945:plans/krepi-target-scope.md:83`「选定的 AArch64 系统语义后端同时服务启动汇编与 cache/TLB 原语的证明」 | seL4 的二进制验证按指令集架构选模型 [P16] | 选型宜把能否扩到别的指令集架构列入比较 |

### 描述值的四个维度与三个候选

调研按四个维度组合候选，各维度可以单独取舍：描述值从哪里来（构建时生成；运行时由平台层转换；构建时写期望、运行时取实际、核心核对）；SoC 一层放哪里（进 arch 单列的模块；一个按 SoC 命名的板 crate 产出多块板的镜像；新设 SoC crate；新设按驱动种类的 crate）；平台清单的形式（构建时编进启动包；SoC 外设表与整机分配两层；运行时由 root 派生）；证明边界（转换器在核心内并证明；在核心外列为可信项；在核心外、核心对输出做有界性与一致性核对）。

- **甲 构建时生成**（seL4、Zephyr、Hubris 式）：核心输入最少，同 seL4 的“平台验证几乎为零成本”同路；x86 的内存布局与 ACPI 只能运行时取，不成立；Pi 5 的五种内存型号要多镜像或保留运行时内存发现；生成器成为可信项。
- **乙 运行时由平台层转换**（Zircon 式）：一份镜像覆盖同类板的型号差异，x86 与 UEFI 类的板最顺；ADR-0063 的描述值要改读为转换器的产出，`fdt::cpus` 由“按板描述值核对”改为“产出描述值”，CPU 一侧的陈述要重写。
- **丙 二者结合**：保留现有证明与“一份镜像多型号”，ADR-0063 的交接检查原样可用（它本来就是固件树对描述值的核对）；代价是两套机制，“实际对期望”的核对规则要自己设计与证明，没有找到同形的先例。取舍见 ADR-0065 决策 10。

三个候选在页表一侧的代价相同：描述符格式、页表形状与 TLB 语义按指令集架构各一份。

## krepi 现状里的 aarch64 与板级假设

### 计数与可证明核心

- 可证明核心（`kernel/src`）没有 `cfg(target_arch)`，只有 4 处 `#[cfg(test)]`（如 `krepi@06996705:kernel/src/fdt.rs:53`「#[cfg(test)]」）；按 aarch64 裸机目标写的 `cfg`（`cfg(all(target_arch = "aarch64", target_os = "none"))` 及其含 `not` 与 `cfg_attr` 的写法）所在约 96 行、19 个文件，都在 `kernel/arch` 与板。核心之外，`.S` 文件 2 个，`msr`、`mrs` 共 94 处。`kernel/abi` 还没有接口：`krepi@06996705:kernel/abi/src/lib.rs:4`「depend on. No interface is defined yet.」。
- 核心里与指令集架构无关、可只证一次的部分是大头，依赖 aarch64 的集中在三处（非测试代码行数；“命中”数 Arm 与板相关的词，如 PSCI、MPIDR、`arm,`、AP、AttrIndx、TLBI、EL0、Pi 5）：

| 部分 | 非测试行 | 命中 | 判断 |
| --- | --- | --- | --- |
| fdt 的解析、节点、地址翻译 | 约 2,003 | 0 | 与指令集架构无关，FDT 专用：K3、VENTUNO Q 可沿用，H5 用不上 |
| fdt 的内存发现与启动内存图 | 约 836 | 4（板名） | 与指令集架构无关；`MemoryPlan` 可作 FDT 与 UEFI 内存图的共同出口（推断） |
| 交接检查 | 370 | 18（板名） | 照 ADR-0063 改成描述值之后与指令集架构无关 |
| CPU 发现 `fdt::cpus` | 315 | 60 | 依赖 aarch64：MPIDR、PSCI、`arm,cortex-a76`、GIC 的计时器说明符 |
| 页所有权表与物理区间 | 1,013 | 0 | 与指令集架构无关，可只证一次 |
| 页表描述符的位格式 | 97 | 20 | 依赖 aarch64 |
| 页表形状、走查、写入、复制与启动映射 | 约 2,100 | 7 | 形状依赖“三级、512 项、2 MiB 块、两个根”；Sv39 的索引相同，x86 可作子树复用（推断）；屏障语义依赖指令集架构 |

  Lean 规格同样分得开：`PageTables/Ownership.lean` 604 行 Arm 词 0 处，`PageTables/Descriptor.lean` 194 行 29 处，`Fdt/Cpus.lean` 215 行 53 处，`Fdt` 下其余规格都是 0 处。
- 已合并的契约会在 0.1 内把两样 aarch64 的东西放进核心：用户上下文（`krepi@06996705:docs/domains/boot-platform/context/contract.md:22`「`x0` to `x30`, `SP_EL0`, the return address and status in `ELR_EL1` and」）与系统调用的寄存器约定（`koine@94194945:docs/decisions/0021-krepi-object-abi-vm-execution.md:75`「x8 的低 16 位是操作号」）。
- 门的约束：提取单位是一个包（`koine@94194945:docs/decisions/0032-krepi-kernel-crate-layout.md:42`「提取单位是一个包的 lib；Charon 只透明翻译本 crate」）；门只有一个提取三元组并拒绝别的（`krepi@06996705:verification/extraction.toml:38`「triple = "aarch64-unknown-none"」）；每个目标的提取编译整个核心。核心既然没有按目标的代码，同一份提取可以服务三种 64 位小端的指令集架构（推断，没有实测），可信缺口是“另一三元组编出的代码与所提取的一致”，与现在提取三元组与镜像三元组之间的缺口同类，但跨了体系结构。
- “不写 `cfg`”与多种指令集架构相容的写法有两种（推断）：核心内按指令集架构分模块、全部同编；或走查与写入对格式泛型，以 crate 私有 trait 为界、由每种指令集架构的入口实例化，可证明子集已接受这种泛型（`krepi@06996705:docs/conventions/provable-subset.md:285`「A callback becomes a generic parameter bounded by a crate-private trait」），资格用例已覆盖以 trait 为界、由具体类型实例化的泛型函数（`krepi@06996705:verification/qualification/cases.json:232`「"name": "generic-trait",」，期望 `translated`），没有覆盖的是页表规模的这种写法与“泛型部分按格式定律证、每个实例证定律”的做法。另两种（每种指令集架构一个可证明包；核心按 `cfg(target_arch)` 分支、每种指令集架构单独提取与证明）都要改门。

### 假设清单

类：a 本质属于指令集架构；b 属于 SoC 或板；c 偶然写死、可以中立化；d 构建与流程。“最省的时机”是调研的判断。

| 编号 | 假设 | 类 | 核心内外 | 代表性引文 | 最省的时机 |
| --- | --- | --- | --- | --- | --- |
| A1 | 页表描述符的位格式 | a | 内（目标 `page-tables`） | `krepi@06996705:kernel/src/page_tables/encoding.rs:6`「A leaf holds AP[2:1] in bits 7 and 6, AttrIndx in bits 2 to 4」 | 引入第二种指令集架构那一版的开头 |
| A2 | 三级、两个根、直接映射的起点 | a | 内 | `krepi@06996705:kernel/src/page_tables.rs:65`「pub const DIRECT_BASE: u64 = 0xffff_ff80_0000_0000;」（在 Sv39 下不规范，推断） | 同 A1 |
| A3 | 写入计划的屏障与 TLB 维护 | a | 内（计划）与 arch | `krepi@06996705:kernel/src/page_tables.rs:186`「`DMB ISHST`.」；RISC-V 与 x86 都没有广播式失效（推断） | 0.3 跨核 TLB 设计时 |
| A4 | 异常向量与帧 | a | 外 | `krepi@06996705:kernel/arch/src/exception.rs:8`「Each of the 16 entries of the table moves the stack pointer `SP_EL1` 304」 | 引入时 |
| A5 | 用户上下文的定长布局 | a | 内（契约已合并） | `krepi@06996705:docs/domains/boot-platform/context/contract.md:113`「`q0` to `q31`, all 128 bits of each」 | 0.1 内落码 |
| A6 | 系统调用的指令与寄存器 | a | 内（契约已合并） | `krepi@06996705:docs/domains/runtime-sdk/dispatch/contract.md:58`「`x8`, whose bits 0 to 15 hold the」 | 0.1 内落码 |
| A7 | 内核不用 FP、软浮点的镜像目标 | a | 外 | `krepi@06996705:kernel/arch/src/boot.S:20`「Make FP/SIMD instructions trap by default (CPACR_EL1.FPEN = 0).」 | 引入时 |
| A8 | cache 维护原语 | a | 外，0.3 有证明条目 | `krepi@06996705:docs/domains/boot-platform/boot/contract.md:383`「`DC CVAU` on each line of the walk at `CTR_EL0.DminLine`, then `DSB ISH`」 | 0.3 的证明条目开工前 |
| A9 | 原子、内存序与并发证明后端 | a | 约定与计划 | `krepi@06996705:docs/conventions/smp.md:243`「every behaviour the kernel can show on Armv8 relaxed-memory hardware is also」 | 0.2 队首的后端选型 |
| A10 | 处理器身份与特性发现 | a | 外 | `krepi@06996705:kernel/boards/qemu-virt/src/lib.rs:56`「pub const MIDR_CORTEX_A76: u64 = 0x4100_d0b0;」 | 引入时 |
| A11 | 入口特权级 | a | 外 | `krepi@06996705:docs/domains/boot-platform/README.md:89`「in Non-secure state with the MMU off, as the Linux arm64 boot protocol that」 | 引入时 |
| A12 | 计时器 | a、b | 外 | `krepi@06996705:kernel/arch/src/timer.rs:22`「msr cntv_ctl_el0, xzr」 | 引入时 |
| A13 | ASID 的宽度与地址空间切换 | a | 内与 arch | `koine@94194945:plans/krepi-0.1.md:283`「宽度按 ID_AA64MMFR0_EL1.ASIDBits 与 TCR_EL1.AS 确定」 | 0.1 内落码 |
| B1 | 中断控制器只有 GICv2，在 arch | b | 外 | `krepi@06996705:kernel/arch/src/gic.rs:26`「The distributor control register `GICD_CTLR`.」 | VENTUNO Q 一类可先行 |
| B2 | 计时器中断记录按 GIC 的说明符 | b | 内（目标 `fdt`） | `krepi@06996705:kernel/src/fdt/cpus.rs:128`「const TIMER_INTERRUPTS: [u32; 5] = [13, 14, 11, 10, 12];」 | 「SMP 内核与合并镜像」写 CPU 描述值时 |
| B3 | CPU 发现按 PSCI 与 MPIDR、至多 4 核 | b、a | 内 | `krepi@06996705:kernel/src/fdt/cpus.rs:181`「b"arm,cortex-a76"」 | 同 B2 |
| B4 | 固件交接：寄存器里的 DTB、MMU 关 | b | 外与可信项 | `koine@94194945:docs/decisions/0035-krepi-storage-boot-device-trust.md:112`「约定按 Linux arm64 启动协议」 | 引入时 |
| B5 | 只有固件交来的 FDT，地址由板常量写死 | b | 内（解析）与板 | `krepi@06996705:docs/features/platform/device-tree.md:62`「It does not apply overlays, resolve aliases or `phandle`」 | 引入时 |
| B6 | 内存图与容量按 Pi 5 定 | b、c | 内 | `krepi@06996705:docs/domains/memory/README.md:25`「most 16 GiB in at most 32 banks, the largest Pi 5 model」 | 引入时 |
| B7 | 早期控制台与 UART | b | 外 | `krepi@06996705:kernel/boards/qemu-virt/src/lib.rs:33`「pub const UART_BASE: usize = 0x0900_0000;」 | 引入时 |
| B8 | 设备授权只有 MMIO 页 | b | 设计 | `krepi@06996705:docs/architecture.md:177`「An MMIO window and an IRQ binding」 | x86 排入时 |
| B9 | 固件服务：PSCI 与常驻 BL31 | b | 外与可信项 | `krepi@06996705:docs/domains/boot-platform/README.md:91–92`「BL31 stays resident at EL3 with the PSCI services.」 | 引入时 |
| B10 | IOMMU 不用于隔离 | b | 设计 | `krepi@06996705:docs/architecture.md:1118`「the IOMMUs of the BCM2712 and the inbound windows of」 | 引入时 |
| B11 | SoC 共用的代码没有落点 | b | 布局 | `krepi@06996705:docs/conventions/porting.md:86`「separate driver layer: the drivers of EL1 are in the architecture crate and」 | 0.2 实例化答 Q-057 时 |
| B12 | 协处理器（RP1；RT24、A100；MCU、R52、DSP） | b | 外 | `krepi@06996705:docs/architecture.md:1035`「On the Pi 5, PCIe and RP1 bring-up uses the independent reset controller」 | 引入时 |
| B13 | 每块板一个镜像与链接布局 | b | 外 | `krepi@06996705:kernel/boards/qemu-virt/link.ld:10`「MEMORY { RAM (rwx) : ORIGIN = 0x40200000, LENGTH = 0x07e00000 }」 | 引入时 |
| C1 | 以 EL0、EL1 指称用户态与内核态 | c | 文档与计划 | `krepi@06996705:docs/architecture.md:24`「EL1   kernel: threads, budgets, address spaces, capabilities, IPC, IRQs」 | 现在写一句读法 |
| C2 | arch crate 的名字、描述与目录 | c | 外 | `krepi@06996705:kernel/arch/Cargo.toml:4`「The AArch64 processor layer of the krepi kernel with the ARM interrupt controller and timer that the boards share」 | 拆 `kernel/arch/<isa>` 时 |
| C3 | arch 文件挂着 QEMU virt 的功能标签 | c | 外 | `krepi@06996705:kernel/arch/src/boot.S:1`「//! Feature: krepi.platform.qemu-virt-boot」 | Pi 5 接进 arch 时 |
| C4 | 按 Pi 5 定的容量与上限常量 | c | 内 | `krepi@06996705:kernel/src/page_tables.rs:71`「pub const DIRECT_MAP_TABLES: usize = 80;」 | 引入时 |
| C5 | 核心的类型与文档用 Arm 术语 | c | 内 | `krepi@06996705:kernel/src/fdt.rs:368`「pub enum PsciConduit {」 | 引入时改名 |
| C6 | 内核 crate 的模块名互不相同、移植记录按路径末段命名 | c、d | 约定 | `krepi@06996705:docs/conventions/porting.md:74`「`kernel/arch/src/lib.rs` has `docs/porting/arch.md`, and」 | 设 SoC 层或拆 arch 时复核 |
| D1 | 镜像目标三元组 | d | 外 | `krepi@06996705:rust-toolchain.toml:6`「targets = ["aarch64-unknown-none-softfloat"]」 | 引入时 |
| D2 | 门的提取三元组 | d | 门 | `krepi@06996705:xtask/src/formal/extract.rs:76`「"[kernel] has the triple {}, not {}",」 | 引入时实测 |
| D3 | QEMU 一种机型、一种 CPU | d | 工具 | `krepi@06996705:tools/src/qemu.rs:91`「Machine::Virt => "virt-8.2,secure=off,virtualization=off,gic-version=2",」 | 引入时；GICv3 机型可先行 |
| D4 | CI 只用托管 arm64 runner | d | 计划 | `koine@94194945:plans/krepi.md:10`「公开仓库用标准 arm64 runner（krepi 为 `ubuntu-24.04-arm`）」 | 不需要改（交叉编译与 TCG 都能在 arm64 runner 上做，推断） |
| D5 | 版本登记表的列按 Raspberry Pi 的固件写 | d | 计划与 kyto | `koine@94194945:plans/krepi.md:152`「板卡、EEPROM、BL31 与其他固件版本、`config.txt` 摘要」 | 第一块新板进二、三档时 |
| D6 | 门的预算与规模 | d | 门 | `koine@94194945:docs/decisions/0064-krepi-target-budget-wall-clock.md:28`「默认 1,800 s」 | 引入时实测 |
| D7 | 声明的矩阵没有指令集架构一维 | d | 声明 | `krepi@06996705:docs/formal-verification.md:117`「The fixed CPU, ISA, compiler flags, link layout and the exact binary」 | 0.6 首个发布声明之前 |
| D8 | SDK、用户态目标与 Linux 兼容的基线按 aarch64 | d | 用户态 | `koine@94194945:docs/decisions/0034-krepi-process-posix-linux-baseline.md:122`「`arch/arm64/tools/syscall_64.tbl`」 | 引入时 |

三块板的冲击（推断）：VENTUNO Q 主要碰 SoC、板与固件交接（GICv3、UEFI 入口、Gunyah 下的 EL1、8 核异构、GENI UART），核心只碰 `fdt::cpus` 的 Arm 规则与 CPU 数上限；K3 碰指令集架构的全部（Sv39 描述符、单根 `satp`、高半区起点、`sfence.vma` 的语义、S 模式与 SBI、AIA）；H5 碰得最广（四级页表、没有 FDT 的 ACPI、端口 I/O 的设备授权、没有广播的 TLB 失效、UEFI 长模式入口）。

### 0.1 剩余任务里会固化 aarch64 写法的各处

只作参考：负责人已定 0.1 照旧不改（ADR-0065 决策 21），下列各处照 AArch64 写定，引入第二种指令集架构的那一版一并改。

| 任务 | 任务行原文 | 会新增或固化的假设 |
| --- | --- | --- |
| `krepi/0.1/F02/T05` | `koine@94194945:plans/krepi-0.1.md:267`「fdt 核心入口的板中立改写」 | CPU 描述值的 affinity 写成 MPIDR 的枚举，三条 Arm 规则留在核心 |
| `krepi/0.1/F02/T02` | `koine@94194945:plans/krepi-0.1.md:265`「EL2→EL1、GIC-400、UART10、cache-on」 | Pi 5 的入口与物理计时器进 arch；两块板共用的控制台进 arch；arch 文件的 QEMU 功能标签 |
| `krepi/0.1/F02/T03` | `koine@94194945:plans/krepi-0.1.md:266`「Pi 5 PCIe/RP1 链路与交接基线」 | BCM2712 与 RP1 的启动链若写成同 CM5 共用，落点会先于 Q-057 定下 |
| `krepi/0.1/F03/T05` | `koine@94194945:plans/krepi-0.1.md:283`「宽度按 ID_AA64MMFR0_EL1.ASIDBits 与 TCR_EL1.AS 确定」 | ASID、TTBR0 与低 EL 异常的分派进 address-space 组件 |
| `krepi/0.1/F03/T06`、`krepi/0.1/V03/T00`、`krepi/0.1/V03/T01` | `koine@94194945:plans/krepi-0.1.md:284`「legacy `src/arch/aarch64/context.rs` 与 `context/` 可搬运」 | 核心 `context` 的定长 aarch64 布局及其规格与精化证明 |
| `krepi/0.1/F04/T00`、`krepi/0.1/V08/T00`、`krepi/0.1/V08/T01` | `koine@94194945:plans/krepi-0.1.md:315`「krepi 的统一 SVC 分派表」 | 核心的分派读 `x8`、`x7` 与 `ESR_EL1` 的立即数 |
| `krepi/0.1/F04/T06` | `koine@94194945:plans/krepi-0.1.md:321`「最小 EL0 设备授权：设备目录、MMIO 授权」 | 只有 MMIO 的授权与按 GIC INTID 的 IRQ 投递 |
| `krepi/0.1/F04/T09` | `koine@94194945:plans/krepi-0.1.md:324`「boot、SVC、IRQ、FIQ、SError 五类 EL1 入口各输出栈上界」 | 入口类别按 Arm 的异常类写 |
| `krepi/0.1/F04/T10` | `koine@94194945:plans/krepi-0.1.md:325`「SVC ABI 模糊语料与运行器」 | 语料按 aarch64 的寄存器约定生成 |
| `krepi/0.1/F04/T04` | `koine@94194945:plans/krepi-0.1.md:319`「krepi 的发布 profile」 | ELF 符号检查与单镜像检查只认一个目标三元组 |
| `krepi/0.1/F05/T00` | `koine@94194945:plans/krepi-0.1.md:344`「搬运 CRT、newlib sysroot 配方与 Rust target 补丁」 | 用户态目标、CRT 与 sysroot 只有 aarch64 |
| `krepi/0.1/F01/T07` | `koine@94194945:plans/krepi-0.1.md:246`「POSIX/GNU/Linux 基线的机器可读冻结清单」 | 冻结清单按 arm64 的系统调用表生成 |
| `krepi/0.1/F01/T05` | `koine@94194945:plans/krepi-0.1.md:249`「电源管理架构」 | 关机与复位若写成经 PSCI，RISC-V 的 SBI 与 x86 的 ACPI 要另写 |
| `krepi/0.1/F00/T04` | `koine@94194945:plans/krepi-0.1.md:230`「机器可读的版本登记表与 HIL 回归清单」 | 登记表的列按 EEPROM、BL31 与 `config.txt` 写定 |
| `krepi/0.1/V00/T10` | `koine@94194945:plans/krepi-0.1.md:389`「MMU/TLB/cache 假设的负例测试」 | 可信模型与负例按 aarch64 与 Pi 5 写 |
| `krepi/0.1/V00/T04` | `koine@94194945:plans/krepi-0.1.md:390`「首个声明 profile 文件与声明文档」 | 声明 profile 的格式没有指令集架构或平台一维时，以后要改格式 |
| `krepi/0.1/V01/T01` | `koine@94194945:plans/krepi-0.1.md:403`「fdt 与页表逻辑目标在 `verification/targets.json` 中的登记」 | 描述符格式与页表形状的精化证明完成后，再改接缝就是陈述变化 |

看不出会新增架构假设的（推断）：对象表、capability、IPC、等待与通知、预算账本、创建（初始上下文一项除外）、单线程 VM（`Kind` 除外）与进程生命周期的规格与实现。

## 出处

访问日期都是 2026-11-24。B 号与 P 号沿用调研原稿的编号；每条支撑哪些事实见工件目录中调研的两份出处表。

三块板：

- [B1] Linux `arch/riscv/boot/dts/spacemit/k3.dtsi` @`8d7fe9885c62` — https://github.com/torvalds/linux/blob/8d7fe9885c62fc9a95bf55d9db244d9672a8aadc/arch/riscv/boot/dts/spacemit/k3.dtsi — 一手
- [B2] Linux `k3-com260.dtsi` — https://github.com/torvalds/linux/blob/8d7fe9885c62fc9a95bf55d9db244d9672a8aadc/arch/riscv/boot/dts/spacemit/k3-com260.dtsi — 一手
- [B3] Linux `k3-com260-ifx.dts` — https://github.com/torvalds/linux/blob/8d7fe9885c62fc9a95bf55d9db244d9672a8aadc/arch/riscv/boot/dts/spacemit/k3-com260-ifx.dts — 一手
- [B6] U-Boot `doc/board/spacemit/spacemit-pico-itx.rst`（含 OpenSBI 引导日志，板为 Pico-ITX）— https://github.com/u-boot/u-boot/blob/ee1b3477e3af6af1ae9b8f98bc84d2cc6f32a3a6/doc/board/spacemit/spacemit-pico-itx.rst — 一手
- [B9] OpenSBI `platform/generic/spacemit` @`61f1973bd503` — https://github.com/riscv-software-src/opensbi/tree/61f1973bd50338b36c52dc34006f76d464ca4f34/platform/generic/spacemit — 一手
- [B10] SpacemiT《K3 CoM260 Kit User Guide》V2.1 — https://cdn-resource.spacemit.com/file/product/K3/k3_com260_ug_en.pdf — 一手
- [B11] SpacemiT K3-CoM260_KIT 载板原理图 V2.0 — https://cdn-resource.spacemit.com/file/product/K3/k3_com260_hw/k3-com260_kit_v02_20260306.pdf — 一手
- [B12] SpacemiT《Introduction to K3 Series Chips》（第三方托管）— https://cdn.sipeed.com/public/k3/Introduction%20to%20K3%20Series%20Chips.pdf — 一手
- [B15] Banana Pi BPI-SM10 文档页 — https://docs.banana-pi.org/en/BPI-SM10/BananaPi_BPI-SM10 — 一手
- [B17] Milk-V Jupiter 2 NX — https://milkv.io/jupiter2-nx — 一手（厂商产品页）
- [B22] QEMU 文档，RISC-V `virt` 机型 — https://www.qemu.org/docs/master/system/riscv/virt.html — 一手
- [B23] QEMU `target/riscv/cpu-qom.h` @`2bfbe39d0fff` — https://github.com/qemu/qemu/blob/2bfbe39d0fff8af881cffe2bab9b615e77807c35/target/riscv/cpu-qom.h — 一手
- [B24] QEMU `target/arm/tcg/cpu64.c` @`2bfbe39d0fff` — https://github.com/qemu/qemu/blob/2bfbe39d0fff8af881cffe2bab9b615e77807c35/target/arm/tcg/cpu64.c — 一手
- [B25] Linux 文档，RISC-V Kernel Boot Requirements and Constraints — https://docs.kernel.org/arch/riscv/boot.html — 一手
- [B26] UEFI 规范 2.10 第 2 章 — https://uefi.org/specs/UEFI/2.10/02_Overview.html — 一手
- [B28] Arduino VENTUNO Q 数据手册 ABX00181 — https://docs.arduino.cc/resources/datasheets/ABX00181-datasheet.pdf — 一手
- [B29] Linux `monaco-arduino-monza.dts` — https://github.com/torvalds/linux/blob/8d7fe9885c62fc9a95bf55d9db244d9672a8aadc/arch/arm64/boot/dts/qcom/monaco-arduino-monza.dts — 一手
- [B30] Linux 提交 `70e3a6120ef7`（Arduino VENTUNO Q 的板级支持）— https://github.com/torvalds/linux/commit/70e3a6120ef7d3943be4ab291031d0bf10a954ab — 一手
- [B31] Linux `monaco.dtsi` — https://github.com/torvalds/linux/blob/8d7fe9885c62fc9a95bf55d9db244d9672a8aadc/arch/arm64/boot/dts/qcom/monaco.dtsi — 一手
- [B32] Linux 提交 `a3e3203d04e6`（Monaco 的 EL2 overlay）— https://github.com/torvalds/linux/commit/a3e3203d04e6d25bbd2ee678d82b833af53461a8 — 一手
- [B34] Qualcomm，APSS cold boot flow — https://dragonwingdocs.qualcomm.com/System/Boot/apss-cold-boot-flow.md — 一手
- [B38] Qualcomm，Boot flow and architecture overview — https://dragonwingdocs.qualcomm.com/System/Kernel/boot-flow-and-architecture-overview.md — 一手
- [B40] Qualcomm QCS8275 Data Sheet 80-73475-1，Device description — https://docs.qualcomm.com/bundle/publicresource/80-73475-1/topics/device-description.md — 一手
- [B42] Qualcomm QCS8275 TRM 80-73475-5（跳转登录）— https://docs.qualcomm.com/doc/80-73475-5/topic/introduction.html — 一手（访问实测）
- [B43] Gunyah Hypervisor README — https://github.com/quic/gunyah-hypervisor — 一手
- [B46] Hardkernel 商店，ODROID-H5 — https://www.hardkernel.com/shop/odroid-h5/ — 一手（厂商产品页）
- [B47] coreboot `src/mainboard/hardkernel/odroid-h5` @`667bb51c3634` — https://github.com/coreboot/coreboot/tree/667bb51c36342291dfcb2cf472f3fe110666ef06/src/mainboard/hardkernel/odroid-h5 — 一手
- [B49] coreboot 文档，LattePanda Mu（同为 Alder Lake-N 的他板）— https://doc.coreboot.org/mainboard/lattepanda/mu.html — 一手（用到 H5 上属推断）
- [B50] Intel ARK，Core i3-N300 — https://www.intel.com/content/www/us/en/products/sku/231806/intel-core-i3n300-processor-6m-cache-up-to-3-80-ghz/specifications.html — 一手
- [B51] ipng.ch，i3-N305 主机的 `lscpu` 输出 — https://ipng.ch/assets/gowin-n305/lscpu.txt — 二手（同族他机）
- [B52] CNX Software，ODROID-H5 评测 — https://www.cnx-software.com/2026/05/31/odroid-h5-review-a-dual-10gbe-mini-pc-tested-with-ubuntu-26-04/ — 二手

先例：

- [P1] seL4 源码树 @`78b0c34e` — https://github.com/seL4/seL4/tree/78b0c34efe12ddfe6e7dd616e8538ce49ebf2890 — 一手
- [P3] seL4 `tools/hardware_gen.py` — https://github.com/seL4/seL4/blob/78b0c34efe12ddfe6e7dd616e8538ce49ebf2890/tools/hardware_gen.py — 一手
- [P4] seL4 `src/plat/bcm2712` — https://github.com/seL4/seL4/tree/78b0c34efe12ddfe6e7dd616e8538ce49ebf2890/src/plat/bcm2712 — 一手
- [P6] seL4 `src/plat/pc99/machine/acpi.c` — https://github.com/seL4/seL4/blob/78b0c34efe12ddfe6e7dd616e8538ce49ebf2890/src/plat/pc99/machine/acpi.c — 一手
- [P9] seL4 Verified Configurations — https://docs.sel4.systems/projects/sel4/verified-configurations.html — 一手
- [P10] seL4 Supported platforms — https://docs.sel4.systems/Hardware/ — 一手
- [P12] l4v @`18e1416c` — https://github.com/seL4/l4v/tree/18e1416c52d92b861674c096f8b4a5a183c7c63f — 一手
- [P13] l4v `docs/arch-split.md` — https://github.com/seL4/l4v/blob/18e1416c52d92b861674c096f8b4a5a183c7c63f/docs/arch-split.md — 一手
- [P16] seL4 白皮书 1.4.1 — https://sel4.systems/About/seL4-whitepaper.pdf — 一手
- [P18] Proofcraft 新闻 2026 — https://proofcraft.systems/news-2026/ — 一手
- [P19] Proofcraft 新闻 2025 — https://proofcraft.systems/news-2025/ — 一手
- [P20] Proofcraft 新闻 2024 — https://proofcraft.systems/news-2024/ — 一手
- [P21] Proofcraft 新闻 2022 — https://proofcraft.systems/news-2022/ — 一手
- [P24] seL4 Summit 2022 Proofcraft 路线图幻灯片 — https://sel4.systems/Summit/2022/slides/d1_03_seL4_verification-roadmap_Proofcraft.pdf — 一手
- [P27] seL4 Microkit 手册 @`eb16d479` — https://github.com/seL4/microkit/blob/eb16d4798845f760a2df1d11117414caaf741214/docs/manual.md — 一手
- [P28] seL4 Microkit `platforms.yml` — https://github.com/seL4/microkit/blob/eb16d4798845f760a2df1d11117414caaf741214/platforms.yml — 一手
- [P29] Fuchsia `sdk/lib/zbi-format` @`32896768` — https://fuchsia.googlesource.com/fuchsia/+/328967685c57c192997dddfa4dca51bb1e1fe71e/sdk/lib/zbi-format/include/lib/zbi-format/ — 一手
- [P30] Fuchsia `zircon/kernel/phys/lib/boot-shim` — https://fuchsia.googlesource.com/fuchsia/+/328967685c57c192997dddfa4dca51bb1e1fe71e/zircon/kernel/phys/lib/boot-shim/ — 一手
- [P31] Fuchsia `zircon/kernel/platform/pc/acpi.rs` — https://fuchsia.googlesource.com/fuchsia/+/328967685c57c192997dddfa4dca51bb1e1fe71e/zircon/kernel/platform/pc/acpi.rs — 一手
- [P32] Tock @`b89939e0` — https://github.com/tock/tock/tree/b89939e06a270a31081ea711b9ed7319f68fcb64 — 一手
- [P33] Tock `kernel/src/platform/chip.rs` — https://github.com/tock/tock/blob/b89939e06a270a31081ea711b9ed7319f68fcb64/kernel/src/platform/chip.rs — 一手
- [P35] Hubris `app-h753.toml` 与 `chips/stm32h7/chip.toml` — https://github.com/oxidecomputer/hubris/blob/969bac2bf47c98710842eb232fdd4a9c54e7dd7f/app/demo-stm32h7-nucleo/app-h753.toml — 一手
- [P36] Hubris `sys/kern/src/arch.rs` — https://github.com/oxidecomputer/hubris/blob/969bac2bf47c98710842eb232fdd4a9c54e7dd7f/sys/kern/src/arch.rs — 一手
- [P37] Zephyr `board_porting.rst` — https://github.com/zephyrproject-rtos/zephyr/blob/eaa0fe1dc836887446568c082e137831782f1b10/doc/hardware/porting/board_porting.rst — 一手
- [P43] RISC-V BRS v1.0，Recipes — https://docs.riscv.org/reference/brs/v1.0/recipes.html — 一手
- [P46] RISC-V RVA23 Profiles @`e030b709` — https://github.com/riscv/riscv-profiles/blob/e030b70992447784ad9081045d47ce6e278f381e/src/rva23-profile.adoc — 一手
- [P47] RISC-V Server Platform v1.0 @`4505037f` — https://github.com/riscv-non-isa/riscv-server-platform/tree/4505037fe59312a65867f05c23c75c2e89665c3b — 一手
- [P49] Arm EBBR v2.4.0 @`524a0f2a` — https://github.com/ARM-software/ebbr/tree/524a0f2a6f9318e31cb5ff17c5c4217bc6a72035/source — 一手
- [P51] UEFI 规范 2.10 第 2 章 — https://uefi.org/specs/UEFI/2.10/02_Overview.html — 一手
- [P52] Rust Target Tier Policy — https://doc.rust-lang.org/rustc/target-tier-policy.html — 一手
- [P55] FreeBSD Committer's Guide，Support for Multiple Architectures — https://docs.freebsd.org/en/articles/committers-guide/#archs — 一手
- [P56] NOVA release@`ec4a8794` — https://github.com/udosteinberg/NOVA/tree/ec4a8794da5ea6057441bd7c84781ea542f37395 — 一手
