---
kind: architecture
projects: [krepi, kalyx, kosmo, kyto]
---

# 总体施工图

## 已确认方向

- 开发板：Raspberry Pi 5 整板（实物配置以已冻结的 System 项目页为准，2026-11-03 冻结，不再更新），以及 Raspberry Pi Compute Module 5（CM5）加官方 CM5 IO Board；kyto 0.1「HIL 首版」与 krepi 0.1 只用 Pi 5，CM5 从 kyto 0.2 进 HIL、从 krepi 0.4 起进 krepi 的范围（不要实物的板级底座在 0.2）。首个产品有横握手持直板（简称横握：5–7.3″ 横屏、拇指 QWERTY）与翻盖小本（简称翻盖：6.5–8.8″ 屏、紧凑 QWERTY、数学键在 Fn 层）两个形态族，两族的屏幕都已锁定 6.67″ 20:9（[ADR-0097](../decisions/0097-kyto-landscape-form-decision.md)、[ADR-0109](../decisions/0109-kyto-clamshell-form-decision.md)），横握领先一版；两族的首版整机样机都用 CM5 加 kyto 自研载板。变更与约束见 [ADR-0004](../decisions/0004-raspberry-pi-5-platform.md) 与 [ADR-0039](../decisions/0039-kyto-form-families-and-cm5-platform.md)；屏幕尺寸的范围由 [ADR-0061](../decisions/0061-kyto-landscape-screen-range.md) 与 [ADR-0095](../decisions/0095-kyto-clamshell-amoled-and-thin-keyboard.md) 放宽。
- 主要语言：Rust；启动与必要 CPU 操作可用少量 AArch64 汇编。
- CPU 利用：SMP 与应用并行是必需目标，按 [ADR-0006](../decisions/0006-required-multicore-parallelism.md) 实现全部核心的受控执行、跨核同步/回收及计算任务拆分；单核是阶段基线，满载吞吐与 GUI/停止响应共同验收。
- 执行环境：裸机，自研 Rust 微内核与板级支持，不以 Linux 内核作为系统底座；Linux syscall/用户态二进制兼容另由兼容环境实现。EL1/EL0 的保护域、权限和恢复以 [ADR-0005](../decisions/0005-rust-microkernel.md) 与 [微内核架构](microkernel.md) 为准。
- 内核形式化是主要工程目标：按 [ADR-0008](../decisions/0008-kernel-formal-verification.md) 采用实际 Rust 分层精化，采用 Lean 4 + Charon/Aeneas 实现证明主线，显式证明真实状态与调用连接，逐步覆盖组合、并发、架构与交付二进制；具体门见 [内核形式化契约](kernel-formal-verification.md)。
- Python 与本地形式化编译/运行/检查为必需交付；引擎选择与功能要求分开。原以 已归档的[底层实现计划](https://github.com/casxi-lab/koine/blob/d30873de8e48f41e4d92d115703fbd4bb5a389e8/archive/plans/archive/system.md)，现以 [krepi 目标全集](../../plans/krepi-target-scope.md) 反向约束文件、内存、调度、装载与 ABI。
- 用户空间按 [ADR-0007](../decisions/0007-userspace-standard-libraries.md) 必需提供 Rust `std`、C/C++ 与 Go 标准库、完整 POSIX/GNU、Linux syscall/二进制兼容、通用 shell、动态链接/共享库/`dlopen`、完整网络/TLS 与桌面应用框架（由 kosmo 交付；Qt、GTK 不作原生移植目标，其程序经 Linux 兼容以未修改的二进制运行，见 [ADR-0033](../decisions/0033-kosmo-long-term-plan.md)），支持 UI/CAS、Lean 及通用应用；完整环境后于最小闭环交付，内核保持 `no_std`。具体依赖、工具链与分期验收见 [标准库支持](standard-library-support.md)。
- 数学系统：自研 CAS，平台需扩展到绘图、Python、形式化证明编译/运行及配套计算器应用；具体引擎与基础库逐项验证。
- 应用平台方向与接口契约见 [ADR-0003](../decisions/0003-extensible-application-platform.md) 和 [应用平台设计](application-platform.md)。
- 项目组织：独立 Git 仓库，实际跨项目引用使用 Git submodule，按工作启动创建。
- 测试与设计源文件随所属项目；本仓库协调施工和进度。
- 最终功能按 [CAP-01–23](../product/capabilities.md) 追踪：高级数学/图形、几何、表格/统计、科学/金融、复合文档、编程、小组件和后期外设/电脑/学习生态均进入目标；首版整机不等于完整功能集完成。

## 启动与运行层次

R01 先用 QEMU virt 独立验证 AArch64 系统基础；实际 CPU/核数配置与结果见已冻结的 System 项目页（2026-11-03 冻结，不再更新）。该模拟平台直接装载 ELF；以下 Raspberry Pi 固件链属于后续 Raspberry Pi 5 BSP，不能把模拟入口地址、EL 或 UART 配置直接用于真机。

```text
Pi 5 Boot ROM / EEPROM 启动固件 / 已核验的 ARM 入口
                ↓
krepi EL1：自研入口、调度/地址空间/权限/IPC/IRQ
                ↓
krepi EL0：root/装载、驱动、文件/文档/作业服务与 SDK
             ↙                     ↘
kosmo                       独立计算应用/运行时
显示服务器、GUI 框架、          CAS / 绘图 / Python / 证明工具
桌面环境与第一方应用
```

保留平台启动固件是初始方案：由它完成早期初始化并加载自研 ARM64 镜像。具体固件、配置、入口与内存布局随每个候选制品核实并锁定。Rust 支持相应 CPU 目标不代表已经具备 Raspberry Pi 5 板级支持。

BCM2712 内设备和经 PCIe 连接的 RP1 分开适配。先建立独立调试 UART 的启动诊断，再验证 RP1 路径与最小 GPIO；不能将 QEMU PL011 或旧板 GPIO 地址直接移植。物理/设备地址、FDT 范围和 DMA 地址转换使用完整位宽；不能因 RAM 容量而假定所有 MMIO 低于 4GiB。四核硬件先以单核内核建立基线，SMP 与应用并行为必需交付，随后独立实现与验收。

## 软件分工

| 层次 | 初期范围 | 后续扩展 |
| --- | --- | --- |
| 启动/BSP | 链接脚本、栈、BSS、异常级别、其他核心处理、轮询 UART | 更多板级外设、启动恢复工具 |
| 微内核 | 既有 IRQ/MMU 基础；后续线程/地址空间、capability、IPC/通知、预算和 IRQ 投递 | 单核基线后必需交付 SMP；跨核调度/总预算、同步/回收与缓存/ASID 分项验收 |
| EL0 系统服务 | root/进程管理、受控装载、普通驱动、文件与资源服务 | 文档/作业、显示与输入设备服务、共享缓冲协议（IF-19）、完整兼容环境、shell/终端、动态装载与网络；按故障边界拆域并验证恢复 |
| EL0 标准库/SDK | 用户态 target、CRT、平台适配与可复现 sysroot | Rust `std`、libc/libm、C++ 标准库/ABI runtime；完整 POSIX/GNU、Linux ABI 配套库、网络/TLS 与原生应用的平台 SDK（krepi）；桌面应用的框架 SDK 由 kosmo 交付 |
| CAS | 有理数、解析、语义表达式、有理系数单变量多项式、展开和求导 | 大整数深化、因式分解、求解、积分等 |
| 显示服务器、GUI 框架与桌面环境（kosmo） | 主机上的框架核心、布局、文字与软件渲染；框架上的一行计算器（文本输入、光标、结果、历史、取消/错误反馈）；显示协议 v0（暂定）、无头与嵌套的显示服务器骨架、客户端库与桌面环境策略核心 | 设备上的显示服务器与外壳、二维公式编辑与排版、视图族与第一方应用、系统界面、框架 SDK 与 Linux 桌面程序的显示兼容；版本见 [kosmo 目标全集](../../plans/kosmo-target-scope.md) |
| 集成入口 | 应用登记、生命周期、文档/作业协议与平台适配；kosmo 定义的设备端口与传输端口在设备上的实现（输入分发在 kosmo 显示服务器） | 版本化服务、资源配额、更新/恢复、多应用集成 |
| 扩展运行时 | 定义绘图、Python、证明/编译的统一接入要求 | 独立组件移植和准入验收，不由内核直接实现语言 |

算法模块先作为 CAS（kalyx）仓库内部模块。界面的可编辑结构与 CAS 的语义结构分开，允许 `1/□` 等未完成输入，避免化简改变正在编辑的结构和光标。

各层围绕同一批真实 CAS 负载协同设计，详见 [CAS 与系统组件协同设计](cas-system-codesign.md)：内核保证资源/隔离机制，标准库统一线程与等待，作业服务协调总预算和结果生命周期，CAS/UI 完成增量计算与有界呈现，硬件/机械参与持续性能和能耗验收。相关契约从内核接口设计开始落实。

## 运行约束

- CAS 库 `kalyx` 按普通 Rust 库与用户态程序设计，数学核心和服务均正常使用 `std` 与生态依赖，不要求 `no_std` 兼容。UI 用户态程序同样可使用 `std`。主机开发和数学验收独立推进，Casxi 平台接入由用户态标准库与适配层承担；内核与最早启动适配保持 `no_std`，详见 [标准库支持](standard-library-support.md)。
- 早期可信任务通过检查点让出运行权；非协作程序的响应保证必须建立在 EL0、定时抢占、MMU 权限和完整上下文之上。算法仍应主动处理取消，但不能仅靠取消标志保证停止。
- GUI 重绘不执行算法；计算服务通过异步、版本化作业返回结果。内核只提供任务/内存/通信等机制，数学、语言和图形语义归服务层。
- 临时求值节点、历史结果和 UI 缓存分开管理。明确内存耗尽、深递归、表达式膨胀和整数溢出的错误路径。
- 固定宽度数值阶段必须检测溢出，不以浮点近似代替精确运算。定义域、变量假设、精确/近似模式与错误语义由 CAS 设计说明负责。
- MMU/缓存、MMIO、mailbox/显示缓冲的地址属性与一致性在相应驱动阶段验证。用户态驱动仅获得白名单设备权；DMA 隔离需独立证据，不能由 EL0 或 Rust 推定。Pi 5 临时 EL1 探测与后续 EL0 驱动迁移分别验收。
- 从 SD 卡启动与程序自己读写 SD 卡是两个能力。文件/文档服务在应用平台阶段先定义，可先用内存后端；Python 导入、证明库与文档保存按实际需求引入存储驱动，R06 再验收持久化和恢复。
- 电脑端共用实际 CAS/UI 逻辑，模拟器通过不代替板上中断、输入、供电或时序验证。

## 电子与机械边界

开发板为 Raspberry Pi 5 整板与 CM5 加官方 CM5 IO Board；两族的首版整机样机用 CM5 加 kyto 自研载板，载板连接输入、显示、电源和调试接口。两族的载板共用核心块（电源与时序、引导与存储、调试、RTC、风扇驱动、服务口、USB 规则与 DSI 座是同一设计），各有一块主板，屏的转接、键盘矩阵、分板、电池仓与外壳按族；共用的物理形式由 kyto 0.2 的载板架构定（[ADR-0039](../decisions/0039-kyto-form-families-and-cm5-platform.md)）；kyto 0.2 先做不按外形、只含共用核心块的起步载板，作核心的参考实现，横握主板 v1 在 0.3，翻盖主板 v1 在 0.4（[ADR-0041](../decisions/0041-kyto-long-term-plan.md) 决策 16）。不重新设计处理器模块（CM5 本身）与 Pi 5 整板；在开发用 CM5 的模块顶面焊装未装的调试座不算重新设计，是动手步骤（ADR-0041 决策 22）。电气设计、结构设计与 HIL（实验台工具与实验台硬件）都由 kyto 承担（[ADR-0036](../decisions/0036-kyma-into-kyto-and-hil.md)），见 [仓库地图](../governance/repositories.md#仓库)。

按 CM5 与 kyto 载板重新确定供电、散热、接口位置与线缆空间；翻盖的铰链、穿过铰链的线缆与合盖检测，横握的单壳、屏幕外露的护盖与握持区，在结构与载板上一并考虑；机壳需要容纳选定散热方案。稳定外部供电先行，电池/续航按持续编译及外设负载实测，不沿用 Pi 5 整板或 Zero 2 WH 的尺寸和功耗假设。

硬件与机械共享 [接口清单](interfaces.md) 中的尺寸基准、安装点和连接器约定。纸模/局部打印先验证布局，PCB 定版前检查三维配合，外壳定版依据实际器件试装。

关机流程分别定义保存状态、停止计算、切断电源及重新上电。真正断电需要外部电源方案参与；续航、待机、开机时间以实测为依据。

## 参考资料

- [Raspberry Pi 启动配置](https://www.raspberrypi.com/documentation/computers/config_txt.html)
- [Rust ARM64 裸机目标](https://doc.rust-lang.org/rustc/platform-support/aarch64-unknown-none.html)
- [Circle 板级实现参考](https://github.com/rsta2/circle)：用于学习与交叉核对，尚未选择为运行依赖。

## 专题导航

| 专题 | 负责的契约 |
| --- | --- |
| [内核形式化](kernel-formal-verification.md) | 实际 Rust 精化、全局不变量、SMP/架构义务、构建验收与可信边界 |
| [微内核](microkernel.md) | 保护域、对象/权限、IPC、预算、设备与恢复、故障/性能准则 |
| [Pi 5 与 CM5 平台](hardware-platform.md) | 启动/固件、地址、BCM2712/RP1、DMA、供电散热；CM5 的已核对事实 |
| [无卡网络启动](pi5-network-boot.md) / [继电器控制](pi5-relay-control.md) | 开发镜像发布、EEPROM/TFTP、维护恢复与 UART 先行的冷启动流程 |
| 多核与并行：krepi 的 `docs/architecture.md`（Multicore by design 一节）与 `docs/conventions/smp.md`，验收规则见 [krepi 目标全集](../../plans/krepi-target-scope.md) 的 CAP-23 一行及各版的对应行 | per-CPU/共享所有权、启动/迁移/回收、功能竞争和 1/2/4 核测量 |
| [应用平台](application-platform.md) | ABI/服务分层、App/Job、文档版本与 GUI 接入 |
| [标准库和兼容环境](standard-library-support.md) | target/CRT/sysroot、Rust/C/C++/Go、完整 POSIX/GNU/Linux、动态库/网络/桌面依赖 |
| [运行时集成](runtime-integration.md) | Python、形式化/PAL、PY/PF-C/PF-R/PF-K、Lean/Lake 本地链路 |
| [CAS 协同](cas-system-codesign.md) | 总预算/嵌套并行、内存和增量结果、热点汇编、真实负载与能耗 |
| [接口与未决项](interfaces.md) | IF 索引、跨组件边界、尚待冻结的选型 |

技术设计不维护当前成绩；[进度总览](../../progress/README.md) 所列各项目的阶段状态提供执行结果，各项目的阶段计划提供任务与依赖。
