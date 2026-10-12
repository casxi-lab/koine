# M05 单核集成实机验收

2026-10-10（America/Los_Angeles），对 system `321bf550d3b3e687d8794b5946ad606396409e39` 完成三次独立 Pi 5 冷启动、每次两轮完整回归。硬件结果 PASS；M05 按既定 T00–T11 单核范围记 COMPLETE / QUALIFIED，限定栈审查仍 QUALIFIED、最坏情况界 NOT_PROVEN。完整物理性能比较、SMP、普通 Pi 5 驱动交接及一般服务平台不由这次结果关闭。

## 制品与环境

- system 分支 `feat/microkernel-integration`，开始与汇总时工作区干净；汇总重新比对 518 个源文件与已提交的软件验收收据。本次没有修改固件或串口测试源码。
- 软件验收、七种构建、QEMU/pseudo-TTY、栈范围及写卡步骤见 [联合生命周期记录](2026-10-10-channel-lifecycle.md)。本次测试沿用同一冻结制品，不转移旧镜像成绩。
- 包：`artifacts/pi5-kernel-boot/20261010T101052Z-48c52ee9/`；`bundle.json` SHA-256 `ef68594f6021f3ae748d9ac4e8807346a9e5002996948f7cd1e8a3691a0b71e5`。
- build-id：`5756b1ee9926197af62e9b11cd782b7394741321`；ELF SHA-256 `2b70bc01e6edada5e659fe92d48099b4324d188bc5701ecafd410a1c76e79823`。
- 8 个启动文件的只读回读记录为 `artifacts/pi5-kernel-install/20261010T101218.957846Z/readback.json`，SHA-256 `2f96d43423f06b25805f8af2ba4e5cabd63eca8f8d0c1eaae562b8d5fa0b8654`；安装后安全弹出。
- Pi 5 8GB、27W 电源、主动散热；Waveshare Industrial USB to TTL (D) / FT232RNL，SH1.0 专用三针 UART、3.3V TTL、115200 baud。只连接电源、microSD、调试串口和主动散热器；无需新接线。
- 三份启动日志均记录一次 `power-on-reset 1`、EEPROM `66f33f7e`、BL31 `v2.6-240-gfc45bc492`。每次先由用户确认断电、指示灯熄灭，再确认采集端口已打开，最后请求上电。

## 运行与独立汇总

入口：system `.venv/bin/python -B tests/pi5_kernel_hardware.py --port /dev/cu.usbserial-BG00W06M --bundle artifacts/pi5-kernel-boot/20261010T101052Z-48c52ee9`。各次采集独占串口并在结束时恢复属性、关闭端口；没有并行串口会话。每次独立完成两轮，三个会话没有重叠。

以下目录均位于 system `artifacts/pi5-kernel-hardware/`。每行的 `summary.json` 和 `raw.bin` 已重新核对摘要、完整启动身份、新鲜回显、计数器推进及资源恢复。

| 冷启动 | 采集目录 | summary.json SHA-256 | raw.bin SHA-256 |
| --- | --- | --- | --- |
| 1 | `20261010T102511Z-badfe566` | `776882e64b60fa03179648285c71b40c29f567f6ac3dbd6870298f316c143a00` | `f2e39b862574069dc05cb2e5c52d31d2ab90fb7f07dcbbb41df283344d5e431f` |
| 2 | `20261010T102720Z-6806ffdb` | `b4c9832c6e521b03eb3902d5d0cc9d3c86ca4138a28b290de0f4332a4b2b079a` | `64b0beb4926c90e7c8e6682802232da153171dcc99d9792106fa8ee6cafa9453` |
| 3 | `20261010T102922Z-9ec7abc8` | `11ee39a1c412c9fe9ccaad3518999363f98c9ff0d83d84c9608922d50de84962` | `f94de60458dd5a778ed3678c020f8a482c31ecaa0658598233be63071d9b77b5` |

汇总：`artifacts/pi5-kernel-hardware-validation/20261010T102511Z-channel/session.json`，SHA-256 `7b5869370b1c9318f63cd49c9134999985cf9b5cbc89186a84bb321248652a27`。同目录保留精确 `collector.py`；实现、原始日志、软件/硬件收据均归 system 的私有生成物目录，不提交到 build。

## 已通过范围

- 新 16MiB DTB 布局、EL2→EL1、Cortex-A76 身份、MMU/cache-on、代码发布/W^X/TLBI、物理定时 IRQ、三个 RAM bank 和高地址 EL0 页运行均通过。每阶段可用页恢复至 **8,583,307,264 字节**；数据采样仍仅为每次六个边界页、共 24KiB，不构成全 DRAM 压测。
- 内部 PCIe Gen2 x4、RP1 配置识别、临时 BAR 分配与恢复、两个 SYSINFO 字的只读验证通过；结束后窗口关闭，DMA 保持关闭。三次启动的静态属性一致。
- 完整回归包含 IPC、Thread 权限、层级额度、join、调度/抢占、完整 FP/SIMD/TLS、用户隔离，以及通知/可靠等待、同步预算、copy/move 转授、共享页封存和 EL0 root 静态装载。所有阶段交错检查对象/页回收、IRQ 进展与回显；合计 **48 次互不重复的新鲜挑战**。
- 六轮联合客户/服务测试合计创建并销毁 **66 个域**，完成 **30 次预算借出/归还、78 次阻塞/唤醒、6 次强杀、6 次撤权、30 次旧 token 拒绝**；服务重启后沿用控制命名空间，资源恢复。实际记录 41,886 次系统调用和 28 次被借预算服务的抢占；次数依真实调度而变，不用 QEMU 次数替代。
- 保留 **768 条追踪事件**，明确计数 **462 条溢出丢弃**；较早生命周期保留，溢出没有伪造成完整追踪。六轮共 30 组原始测量记录，发布/送达/notification 唤醒/call/receive/reply/完成/回收顺序通过；固定计数器频率为 54MHz，tick 不等同于 CPU cycle。

## 保留边界与后续

QEMU PL031 的 EL0 Device catalog 在 Pi 5 上明确返回 UNAVAILABLE；这不构成 Pi 5 用户态普通驱动或设备 IRQ 验收，启动期 RP1 BAR/SYSINFO 仍是临时 EL1 bring-up。GPIO 回环、外接 PCIe、DMA、四核并行、生产服务监督器、真实 CAS/语言运行时与完整标准库环境均未由本次验证。

PERF-01 本次只验证真实板上的原始测量入口。受控冷/热缓存、不同消息大小、复制与共享对照、吞吐、尾延迟及端到端交互仍须单独验收；不从固定功能负载计算完整性能结论。最坏栈界仍未证明。

T00–T11 的既定单核实现与适用功能门完成，下一系统实现入口为 `system/M06/T00` 服务拓扑与恢复。M04 的 GPIO/板级诊断和 M08 的跨核同步/SMP 继续保留独立状态。此次只提交本地验收记录，没有合并、推送或同步 Linear。
