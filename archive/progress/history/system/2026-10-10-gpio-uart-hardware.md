# GPIO 与 EL0 UART 联合实机验收

2026-10-10（America/Los_Angeles），冻结 GPIO/UART 候选完成三次独立 Pi 5 冷启动，每次两轮完整回归，结果 PASS。覆盖 `system/M04/T06` 的临时 GPIO 回环及 `system/M06/T00–T02`、T03 的 UART 单核板级门。RP1 EL0 交接使用下一份独立镜像，不继承本次结果；M06 仍开放，顺序保持 T03→T04→T05。

## 制品与环境

- 镜像来自 system `01ce45938919901c60585f2c2afbc0da338197bd`；572 个提交源文件重新核对软件收据。接收器使用 `a9aca6d2016b36df4ccf70ffbed22c85f47abbec` 的 588 个源码摘要，每轮前后不变；系统跟踪工作区干净，无固件修改。
- 包 `artifacts/pi5-kernel-boot/20261010T123141Z-a284fe5c`；manifest SHA-256 `38b865225e97dc22b0297c867b20114f8340694e173d182b2b9024095aeff1ff`；build-id `7f26465306882fb7e8af9f8a8ed285737cb271ae`；ELF SHA-256 `ded110c6f0f37867a80c56c61f0a8938664d7f0f47fe455841b2bc8b71e40f52`。
- 八文件安装及只读回读见 [UART 安装记录](2026-10-10-uart-service.md#写卡与上板准备)。未更改固件、分区或 EEPROM。
- Pi 5 8GB、27W 电源、主动散热；Waveshare FT232RNL 专用三针 UART，115200-8N1。用户确认 GPIO17（物理 11）经 1kΩ 电阻至 GPIO27（物理 13），没有其他排针设备。
- 用户授权 LCUS-1 仅控制此 Pi 的 USB-C 电源。控制设备为 CH340 `1a86:7523`，USB location `0x01130000`、`/dev/cu.usbserial-1130`；与 FT232RNL 调试串口独立。9600-8N1，释放 `A0 01 00 A1`、吸合 `A0 01 01 A2`，每次核对身份并独占打开。
- 三轮关→开间隔分别 20.738019、14.124278、13.938357 秒；均观察到采集端口已打开后才发送上电指令。各自新日志包含一次 BOOTSYS 和 `power-on-reset 1`，EEPROM `66f33f7e`、BL31 `v2.6-240-gfc45bc492`。LCUS-1 没有触点状态回读，本次没有电源轨波形或承载电流测量。
- 另一对话的较早控制检查出现未接线 GPIO 失败，用户随后明确其发生时尚未接 GPIO；它不计入此次已连接夹具的三轮验收，也没有为复现该结果重复启动。

## 采集与复核

入口为 system `.venv/bin/python work/hardware-uart.py --port /dev/cu.usbserial-BG00W06M --bundle artifacts/pi5-kernel-boot/20261010T123141Z-a284fe5c`。每轮目录保留精确接收脚本，串口独占、属性恢复与源码不变检查均通过。目录均位于 `artifacts/pi5-kernel-hardware/`：

| 冷启动 | 采集目录 | summary.json SHA-256 | raw.bin SHA-256 |
| --- | --- | --- | --- |
| 1 | `20261011T054950Z-a1bca44d` | `a43ff80492713877b421e873682b2ee5d92d3eef813cfdfd8e4376293d8aa2c9` | `8a8b82534d1620a62d7a7a0c12de6511bf5a925b03da93163b834a57f1faa498` |
| 2 | `20261011T055102Z-713c5f69` | `8f396633c1fdf9ce1e27e413c6590f16447cf90d70c7d667e5289f0ca199efad` | `a03b6b21df8f4878768dbe29fb765167c2c6b36b6bf97303d9f4299950b85f92` |
| 3 | `20261011T055216Z-fbe48538` | `0cd1a733f06ecb0c0cf8bf6bf26dcd58e7a89532067610e45830afa6eeab0a4c` | `e98e2e7a444e82b09b96f059fc9c3fe193a7e90170bf508d7f3d5f4d5d51f697` |

汇总为 system `artifacts/pi5-kernel-hardware-validation/20261011T054950Z-gpio-uart-v2/session.json`，SHA-256 `13f6496e39c3f9e70ecd44903efb6e8d80e11adb4a8ed25179c637ab5dbea6b8`。同目录保存 collector；每轮原始日志、制品身份、软件收据、源码、采样、资源与新鲜挑战均重新核对。前一版汇总没有展开 services/streams 的子场景计数，原文件保留，v2 补全计数；三份原始运行结果未变。

## 已通过范围

- Cortex-A76/EL2→EL1、MMU/cache、W^X/TLBI、代码缓存发布、物理定时 IRQ、三 RAM bank 与高地址域运行。每阶段页资源恢复至 **8,583,159,808 字节**；RAM 数据仍仅验 bank 边界页。
- 内部 PCIe Gen2 x4、RP1 配置/BAR/SYSINFO、GPIO17 输出与 GPIO27 输入低→高→低→高，共 12 步，每步两次连续匹配；两脚 mux/pad/锁存/OE 恢复，窗口关闭，DMA 保持关闭。
- 既有 IPC、调度/层级预算、join、TLS/FP/SIMD/隔离、通知/共享等待、转授/共享页、同步预算、EL0 root 与通道生命周期均继续通过。全链合计 **78 个不重复的新鲜挑战**，其中 **12 个通过 EL0 UART**。
- 服务拓扑/监督 54 个域创建并回收；目录/只读包/tmpfs 文件服务 18 个域；会话流及故障场景 36 个域。各自预算借出全部归还，资源恢复；挂钟和熵按约定返回不可用。文件结果不代表持久存储或掉电耐久。
- EL0 UART 六轮合计 30 个域创建/回收、18 次设备授予/释放、192 次拒绝、6 次预期驱动故障；48 次预算借出全部归还，60 次阻塞 = 54 次唤醒 + 6 次退出放弃。真实累计 12,647 次读、1,140 次写、26,650 次系统调用，不能用 QEMU 次数替代。

## 后续与边界

GPIO 在本镜像中仍是临时 EL1 启动协议；UART 普通收发在 EL0，经受限标量寄存器访问。普通 RP1 驱动交接另用 [EL0 RP1 候选](2026-10-10-rp1-el0.md) 验证。设备 IRQ、DMA 隔离/排空、外接 PCIe、SMP、时序/吞吐、完整栈最坏界、持久存储和更新恢复均不由本次结果关闭。

验收结束发送继电器释放指令，用户确认灯灭并将卡送回 Mac，准备下一候选；这是当时状态，后续电源状态按最新操作记录。此次仅更新本地验收记录，不合并、推送或同步 Linear。
