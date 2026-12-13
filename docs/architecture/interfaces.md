---
kind: architecture
projects: [krepi, kalyx, kosmo, kyto, kamp, krino, kyklo]
---

# 跨仓库接口与未决项

本文件协调接口语义和配合要求。具体 Rust 类型、电路和机械模型随所属仓库维护；每次联合验收记录它们的精确版本。

## 初始接口清单

IF 是稳定的跨仓库契约索引；本文维护边界与待定选型，不维护运行进度。技术正文归各专题。各接口的落点：krepi 侧见 [krepi 目标全集](../../plans/krepi-target-scope.md) 中各条目的 IF 编号，kalyx 侧见 [kalyx 目标全集](../../plans/kalyx-target-scope.md) 的“与 krepi 的接口”与“决定与边界”中的 [IF-03 一条](../../plans/kalyx-target-scope.md#if-03-公式转换的分界)，kosmo 侧（ui）见 [kosmo 目标全集](../../plans/kosmo-target-scope.md) 的代码与接口表，kyto 侧（hardware 与 mechanical）见 [kyto 目标全集](../../plans/kyto-target-scope.md) 覆盖核对中的 [仓库地图职责与接口](../../plans/kyto-target-scope.md#仓库地图职责与接口)，供给与时点见同页的 [与 krepi、kosmo 的接口](../../plans/kyto-target-scope.md#与-krepikosmo-的接口)；本表“最迟确定阶段”一列与各格中的 system/…、cas/… 编号是归档编号，只说明来源（[System 计划归档](../../archive/plans/archive/system.md)、[System 状态归档](../../archive/progress/archive/system.md)），IF-23 起的各行写现行的版本、任务与目标全集条目。参与项目一列沿用角色名：system 由 krepi、cas 由 kalyx、ui 由 kosmo 承担；ui 指 kosmo 的显示服务器、GUI 框架与桌面环境，Linux 桌面程序的兼容服务也属于 ui（[ADR-0033](../decisions/0033-kosmo-long-term-plan.md)）；hardware 与 mechanical 都由 kyto 承担（[ADR-0031](../decisions/0031-kyma-kyto-hardware-line.md)，经 [ADR-0036](../decisions/0036-kyma-into-kyto-and-hil.md) 合并），两个角色名照旧分开：hardware 指电气设计与 HIL（实验台工具与实验台硬件），mechanical 指结构设计。一个接口由一方规定时，约定一格以“由 ui 规定”或“由 system 规定”开头。IF-13 已停用，编号保留不复用。

| ID | 参与项目 | 需要明确的约定 | 最迟确定阶段 |
| --- | --- | --- | --- |
| IF-01 启动/内存 | system | 首步 QEMU 约定保持；Pi 5 EEPROM/固件/DTB、EL/次核、可用 RAM/保留区、高位物理地址、PCIe/RP1 窗口、缓存/DMA 分别核实；CM5 的同类事项自 krepi 0.4 起，不要实物的板级底座在 0.2（ADR-0039 决策 18，经 ADR-0052 决策 37 修订） | system/M04；多核 system/M08 |
| IF-02 求值 | cas / system | 输入/上下文版本、结构化结果/错误、算法预算与系统资源作用域、取消检查点、临时/结果内存所有权、代表负载 | R02–R03；system/M08、system/M09 |
| IF-03 公式转换 | ui / cas | 编辑结构到语义表达式、结果视图、光标与未完成输入、精确/近似显示；约定见 [IF-03 公式转换约定](formula-conversion.md) | R04 |
| IF-04 输入 | hardware / system / ui | 键位、矩阵、按下/释放/重复、修饰键、组合键、去抖、取消响应；按键重复、长按、键位表与多层键在 ui 的显示服务器，服务器同时下发物理码与键义，保留停止键的长按由 system 的输入驱动识别；输入路径假设为 RP1 xHCI 上的 USB HID（直连或经一级集线器）、RP1 I²C 加 GPIO 中断或轮询，不含经 RP1 GPIO 的矩阵扫描与 BCM2712 的 DWC2，保留停止键可以走独立的 RP1 GPIO 线（[ADR-0049](../decisions/0049-krepi-display-input-connections.md) 决策 5）；驱动交出的事件形态与设备描述见 IF-24；指点事件只在 Linux 兼容路径（USB 指点设备），原生应用的指点与触摸在 kosmo 1.0 之后 | R04；System 驱动 system/M16/T03，接入 system/M09/T06 |
| IF-05 显示 | hardware / system / ui | 分辨率、方向、像素格式、接口、更新范围、背光与刷新目标；模式与背光的策略（选模式、旋转、亮度与熄屏）在 ui，执行（时钟、PHY、扫描 DMA、模式切换与背光机制）在 system；扫描硬件做不到的旋转由 ui 在合成时执行；显示接口假设为 RP1 的 DSI 与 BCM2712 的 HDMI，不含 RP1 的 SPI 与 DPI；开发显示为 QEMU 的 virtio-gpu 与 Pi 5 的 HDMI0（[ADR-0049](../decisions/0049-krepi-display-input-connections.md) 决策 1、4、5）；驱动经 IF-24 交给 ui 的显示服务器 | R04；开发显示 system/M16/T04，接入 system/M09/T06 |
| IF-06 存储 | system / 应用 / ui | EL0 VFS/bundle/tmpfs、目录授权与真实短 I/O；持久后端各成一域（只读系统映像由块层的只读映像服务按逐文件哈希树校验，可写卷由文件系统服务以 krepi 的写时复制格式承载）；写完成/原子可见/耐久分开，结果未知可查询；块驱动另域，真实介质恢复单验 | 存储架构已由 [ADR-0035](../decisions/0035-krepi-storage-boot-device-trust.md) 决定，0.1 的文件与块服务在 `krepi/0.1/F04/T01`，持久后端随 krepi 0.6「存储栈」，只读系统映像一侧在 0.5（原 system/M06/T01、system/M06/T04）；R06 |
| IF-07 电源 | hardware / system / mechanical | 开发板 Pi 5 整板与 CM5（Raspberry Pi Compute Module 5）加官方 CM5 IO Board 的外部供电；整机经 kyto 载板向 CM5 供电（5 V、`PMIC_EN`、电源按钮）；翻盖的合盖信号由 hardware 定义，合盖即由硬件关背光，system 不运行时也成立；合上与打开的事件由 system 的电源管理服务处理（合盖休眠与唤醒）后交给 kosmo；IF-07 不加 ui，kosmo 一侧的义务（合上与打开时的面板电源与熄屏策略）只写在 kosmo 目标全集（[ADR-0033](../decisions/0033-kosmo-long-term-plan.md) 决策 5）；温度/风扇策略与负载测量；电量、保存/关机、断电/再上电、按钮和接口位置 | system/M04 前确认开发条件；温控 system/M16/T02，复位/关机 system/M16/T11，看门狗 system/M16/T12；R05；合盖信号的定义在 kyto 翻盖 0.3、上板在 kyto 翻盖 0.4，system 一侧登记在 krepi 目标全集 0.6「电源、热与生命周期设备」，落点随翻盖整机进入 krepi 验收的那次阶段实例化（「翻盖整机的接入与验收」：接入实验台之后的第一次阶段实例化，上界是 krepi 0.9；负责人已定，2026-11-16，ADR-0052 决策 25，kosmo、kyto 会话评审无异议（2026-11-17）），不随 R05，不进 krepi 0.6 的门；kosmo 一侧登记在 kosmo 目标全集的接口表，落在 S10 的翻盖合盖与开盖部分，版本随 system 一侧（翻盖整机进入 krepi 0.8 或更早一版的验收时随 kosmo 编程与证明版，进入 krepi 0.9 时移到 kosmo 0.8；ADR-0041 决策 36、39，读法见 ADR-0052 决策 25） |
| IF-08 电气扩展 | hardware / system | BCM2712 调试与 RP1 外设分开：调试为专用调试 UART，整机上经两线同一针序的服务口引出；扩展部分收窄为整机对外接口的电气与预留（USB host 口：每台至少一个外部可达、限流、带保护、写明额度，横握至少两个）及 RP1 GPIO 服务仍需的引脚，采集与受控 I/O 经 USB 接外置采集盒（IF-15）；引脚/总线/电平、连接器、PCIe/RP1 驱动与中断依赖 | system/M04/T06；RP1 总线与外设 system/M16/T06–T07；R04–R05；kyto 一侧：调试 UART 的接法在 kyto 0.2，「调试与扩展接口」横握在 kyto 0.3、翻盖在 kyto 0.4（ADR-0041 决策 22、29） |
| IF-09 装配 | hardware / mechanical | CM5 与 kyto 载板的板边/固定孔、堆高、端口、散热件/风扇、屏幕窗口；翻盖小本（简称翻盖）的铰链、穿过铰链的线缆与合盖检测，横握手持直板（简称横握）的单壳、屏幕护盖与握持区；限高、键程、线缆和维护空间 | R05 |
| IF-10 syscall / SDK | system / 各应用 | 版本、Process/Thread/capability、SVC/IPC/预算、复制/共享页生命周期；认证身份、转授/撤权/等待竞争与错误 | system/M05；稳定门 system/M14/T06 |
| IF-11 应用/作业 | system / ui / 各后端 | 登记、生命周期、服务发现、版本协商、唯一终态、取消确认/停算/回收、跨服务/跨核总配额、嵌套并行额度与背压；应用描述的显示字段（显示名、图标、入口、默认打开者、提供的区域类型与应用间调用，见 [应用模型](application-platform.md#应用模型)）；登记与生命周期的机制在 system，启动、切换与生命周期的呈现在 ui 的外壳 | system/M09/T01、system/M09/T05；并行 system/M08/T05 |
| IF-12 文档/语义值 | system / cas / ui / 各应用 | 文档/问题/页/区域、Scratchpad 隔离、源/环境/设置版本、类型化变量/单位/矩阵/表格；增量依赖、纯计算缓存键/上限与版本提交 | system/M09/T00（v0）、system/M09/T09（类型化值、受控重算与提交历史） |
| IF-13 GUI 桥接（停用） | 原为 system / ui / 各应用 | 停用，编号保留不复用（[ADR-0033](../decisions/0033-kosmo-long-term-plan.md)）。原约定“语义命令、分屏区域/焦点、受限绘制目标、结果/诊断、撤销/复制、关闭回收”由 IF-23、IF-24、IF-26 与 IF-11、IF-12、IF-17 承接，逐项见表后 | 原落点 system/M09/T02（surface）、system/M09/T08（语义命令/焦点/剪贴板/视图生命周期）、system/M09/T03（QEMU 闭环）、system/M09/T07（真实 UI）只说明来源 |
| IF-14 运行时准入 | system / Python / 证明 / 绘图 | PAL 的 C ABI/GC/栈/标准流/文件/按需 TLS 与线程，产物装载、停止/隔离；PY 与 PF-C/PF-R/PF-K 必需闭环 | system/M14；审计登记 system/M14/T00 按 ADR-0013 决策 6 暂停 |
| IF-15 采集/设备流 | system / hardware / 采集应用 | 设备/通道描述、采样时钟/单位/校准、丢样/断连/背压、受控输出；hardware 一侧是经 USB 接整机的外置采集盒（PCB、外壳与固件，单独交付，不隔离）；1.0 的范围按通道类别对标 CBL 2：三路模拟、两路数字、超声与光电门、pH 等化学探头，受控输出为两路逻辑电平输出，不含 BTA 针脚兼容；这一范围对两侧都适用：hardware 一侧是 kyto 1.0 的外置采集盒，system 一侧是 krepi 0.9 的真实器件判据（浮动内容）与 IF-15 规格 ADR 的设备与通道描述；IF-15 规格 ADR 不能把真实器件判据或设备与通道描述收窄到少于这些类别；要少于这些类别，须负责人另以 ADR 改写 ADR-0041 决策 31（krepi 的护栏 1），不由 IF-15 规格 ADR 或实例化自行收窄；采集盒经 USB 的传输与设备类由 IF-15 规格 ADR 定，采集硬件能力输入包是它的输入 | system/M19/T02；CAP-15/16 实际设备；采集硬件能力输入包在 kyto 0.4，宜在 krepi 0.9 实例化之前（锚 R5），最晚在 0.9 队首的 IF-15 规格 ADR 之前交；采集盒原型最早在 kyto 0.5，按前提浮动（ADR-0041 决策 29–32） |
| IF-16 电脑/资源交换 | system / companion / 各应用 | 文档/库/脚本/图片版本、传输/更新权限、断连恢复、往返一致性；USB host/device 分开 | system/M19/T01；文件模型提前 |
| IF-17 使用策略 | system / ui / 各应用 | 文档/脚本/设备/通信限制、会话状态、统一服务授权与退出恢复；限制在 system 的服务入口执行，受限状态的可信标示（附 system 给出的策略摘要短码，供核对）由 ui 的显示服务器绘制；进出受限模式时剪贴板、通知与截屏的处理 | system/M09/T05 预留策略检查点、system/M18/T04；CAP-19 单验 |
| IF-18 启动与恢复 | system / 各服务 | BootInfo/root 授权、EL0 装载、服务依赖/epoch、死亡/重启、幂等及结果未知、Job/文档恢复边界 | system/M05/T09、system/M06/T00 |
| IF-19 设备与共享缓冲 | system / hardware / ui / 各后端 | MMIO/IRQ 白名单、DMA/复位域、共享队列封存/消费/归还、缓存/TLB 与回收屏障；扫描缓冲由显示设备服务分配并授给它的持有者，不以持有者提供的页作扫描缓冲（IF-24） | system/M05/T07、system/M05/T10；system/M06/T03；Pi 5 DMA system/M16/T00 |
| IF-20 性能证据 | system / ui / 各服务 / hardware / mechanical | 同核 call/reply/往返与异步送达/完成分开；输入→Job→呈现关联追踪（输入路由、合成提交与呈现反馈的时刻由 ui 的显示服务器记录）、取消各阶段、1/2/4 核、工作集/复制/锁等待、持续热/能耗及测量环境 | system/M05/T11、system/M17/T05、system/M08/T06、system/M08/T09、system/M14/T15；R05/R06 |
| IF-21 用户态标准库/工具链 | system / cas / ui / 各应用 | Rust `std`、libc/libm、C++ 库/ABI runtime；target/CPU 特性/CRT/TLS、sysroot、文件/线程/可靠等待语义、FFI/汇编 ABI/所有权/OOM/浮点环境、后端分派与兼容矩阵；CAS binary64 浮点环境需求见 [协同设计](cas-system-codesign.md#binary64-浮点环境if-21)（System 已接受第 1–9 项，见 [ADR-0015](../decisions/0015-system-plan-gap-closure.md)） | system/M07；适用机制/服务见依赖 |
| IF-22 完整兼容与桌面环境 | system / ui / proof / 各应用 | POSIX/GNU 全量版本基线、Linux syscall/ELF/libc ABI 与授权命名空间、进程/信号/PTY/shell、动态库/插件寿命、网络/TLS/证书、Linux 桌面程序的显示兼容与 Lean/Lake 工具链。显示兼容：ui 提供 Wayland 兼容服务（kosmo 显示协议的普通客户端，不进可信核心），X11 程序各经一个 rootless Xwayland，在未修改的 D-Bus 守护进程上由 ui 实现少数 portal（设置、文件选择、截屏授权等），工具包原生后端只写 SDL3 与 winit；system 提供所需的 Linux ABI 机制（AF_UNIX 与描述符传递、共享内存与封存、授权命名空间中与显示有关的路径）；Xwayland、D-Bus 守护进程等固定版本 Linux 用户态组件的打包与许可审查是 ui 对 system 的需求，由 system 承担（负责人已定，2026-11-16，ADR-0052 决策 45）；Qt、GTK 不作原生移植目标（[ADR-0033](../decisions/0033-kosmo-long-term-plan.md)） | 基线已由 [ADR-0034](../decisions/0034-krepi-process-posix-linux-baseline.md) 决策 8–12 选定，进程模型、POSIX 层与 Linux 兼容方式由决策 1–3 写定，冻结清单在 `krepi/0.1/F01/T07`（原 system/M10/T05；网络/TLS 选型 system/M12/T06；原桌面选型 system/M13/T03 的范围由 ADR-0033 改定）；system/M10–M14 分验；显示兼容与 krepi 0.9「Linux 兼容」配对 |
| IF-23 显示协议 | ui / 各应用 / system | 由 ui 规定，建在 system 的 capability 与 IPC 上（传输与对端身份由 system 提供），附与 Wayland 的对照表：会话与身份、角色与配额、surface 与缓冲四态、视图与嵌入插槽、输入事件与焦点代次、剪贴板与拖放、受限绘制目标、输出与呈现反馈、截屏授权、可信标示区、重连与 epoch、版本协商与可区分的错误；外壳特权扩展与桌面环境给应用的服务（合称桌面环境协议）属于本接口，不另设编号；Linux 桌面程序经 IF-22 的兼容服务接入 | v0（暂定）在 kosmo 0.1 以固定提交登记于 kosmo 目标全集，作为 krepi 0.2 前复核的输入；v0 冻结于 kosmo `v0.4.0-dev.1`（krepi 0.2 首个检查点 R04 之前）；v1 冻结于 kosmo 1.0 |
| IF-24 显示与输入设备服务 | system / ui | 由 system 规定，接口在 krepi 中版本化。已定的部分（计划变更第 2、3 条）：显示设备服务提供输出枚举（写明各输出的扫描硬件能做的变换，[ADR-0049](../decisions/0049-krepi-display-input-connections.md) 决策 4）、扫描缓冲的分配、原子提交、完成与 vblank 事件；输入设备服务提供规范化事件（HID 用法码、按下与释放、IRQ 时间戳、成包与丢失标记）与设备描述，配置中登记保留停止键；kosmo 的显示服务器是输入设备服务唯一的持有者，也是显示设备服务的持有者；krepi 0.6 的门之前另加 krepi 的最小恢复客户端作为第二持有者，只显示预渲染位图与状态码。其余（扫描缓冲的映射、更新区域、面板电源、热插拔与 epoch、LED、完成事件的时间来源）是 ui 的需求（kosmo 对 krepi 的需求 v1），由 system 定 | 分界已由 [计划变更](../../plans/krepi-id-migration.md#随-kosmo-显示栈定位的计划变更2026-11-09) 登记为 `krepi/0.1/F01/T03`、`krepi/0.1/F01/T04` 的已定输入，驱动形态见 [ADR-0049](../decisions/0049-krepi-display-input-connections.md) 决策 2（显示按引擎分进程，输入按主机控制器、HID 设备、I²C 键盘与 GPIO 按键分进程）；最小帧缓冲子集（单平面、固定模式、更新区域列表、完成通知、单一持有者）随 krepi 0.2「设备权限、输入与显示」 |
| IF-25 视图数据契约 | cas / ui / 绘图 / 几何 / 证明 | 证明一份由证明（krino）规定、ui（kosmo）会签：证明目标与诊断的形态与版本（负责人已定，krino 第 10 题，2026-12-08；[ADR-0087](../decisions/0087-krino-project.md) 决策 27）；绘图数据、几何区域的形态与版本，规定者由 kalyx 0.7 实例化之前的内核与交互分界 ADR 定（ui 的立场：由数据的提供方规定） | 绘图数据在 kalyx 0.7 实例化之前；几何在 kyklo 立项时；证明一份的 v0 在 krino 0.1（`krino/0.1/H02/T00`）、v1 在 krino 0.4，各经 kosmo 会签，krino 1.0 冻结（[krino 目标全集](../../plans/krino-target-scope.md#版本总表)） |
| IF-26 小组件脚本接口 | system / ui / 小组件 | 受限画布命令、授权的变量读取、事件投递、绘制预算；规定者未定（见“尚待决策”） | krepi 0.9「采集、外设控制与小组件」实例化之前 |

IF-13 停用后，原约定逐项的承接：语义命令中的命令与动作在 kosmo 的 GUI 框架内，落到 system 的是作业取消（IF-11）与文档的语义编辑（IF-12），紧急停止经 supervisor 的控制端点（[微内核架构](microkernel.md#保护域与职责)）；分屏区域与焦点是 IF-23 的视图、嵌入插槽与焦点代次；受限绘制目标是 IF-23 的协议对象，小组件脚本与其宿主之间的命令接口是 IF-26；结果与诊断经 IF-11、IF-12 交付；撤销命令在 kosmo，提交历史在 IF-12；剪贴板中介在 IF-23，受限模式下的限制在 IF-17；关闭回收由 IF-11 的应用生命周期与 IF-23 会话的关闭承担。IF-04、IF-05 保留 hardware、system、ui 三方对物理与语义性质的约定，设备服务的软件契约只写在 IF-24。变更原因、受影响的仓库与兼容策略见 [ADR-0033](../decisions/0033-kosmo-long-term-plan.md)；IF-23 在 kosmo 中版本化，IF-24 在 krepi 中版本化，两边各自提交接口与测试。

IF-09 的详细尺寸源（mechanical）与 PCB 和电气实现源（hardware）同属 kyto，两类源文件仍分别记录；定版前在 kyto 的同一提交上核对，标称尺寸与实测值分别记录（ADR-0036）。0.1 的标称输入来自两族各自的产品屏与键盘提案、两族共用的电源提案的配合项，CM5 数据手册的机械图，以及两族各一份形态提案的尺寸表；纸模记录给出实测外廓，与标称值分列（ADR-0031、ADR-0039）。两类源文件的工具已由 [ADR-0048](../decisions/0048-kyto-cad-toolchain.md) 选定：PCB 设计为 KiCad 10.0.8，机械 CAD 为 build123d 0.13.0（模型是 Python 程序），连同版本固定、源文件与导出、语言和大文件规则；设计工具的检查用托管 `ubuntu-24.04`（[ADR-0047](../decisions/0047-kyto-design-tool-runners.md)）；HIL 软件用 Rust，不随它定（ADR-0036 决策 10）。

IF-07、IF-08、IF-15 的改动随 [ADR-0041](../decisions/0041-kyto-long-term-plan.md)。变更原因：负责人回答了整机 HIL 的范围（加矩阵注入与相机采集，翻盖另有合盖注入），合盖事件的登记条件由此满足；采集与受控 I/O 放进经 USB 的外置采集盒，1.0 的采集范围对标 CBL 2，krepi 一侧的真实器件判据同样覆盖这些类别；调试用专用 UART（ADR-0041 决策 22、29、31、36）。受影响的仓库：kyto、krepi，IF-07 的合盖策略另涉 kosmo。兼容策略：IF-08 的调试与 RP1 外设照旧分开，原在扩展部分的采集与受控 I/O 移到 IF-15 的外置采集盒，krepi 目标全集中“电气扩展”“采集与扩展器件”两行与覆盖矩阵在同一 PR 改写；合盖事件在 krepi 与 kosmo 的目标全集各登记一处，措辞与对方一侧的版本落点经两边会话评审，由负责人批准（ADR-0041 决策 36、45）。各实现仓库的接口与测试在实现时按下文的流程提交。

IF-01 的计时契约必须按真实计数器频率换算单调时间，迟到合并和队列背压显式计数。固定 icount 用于可复现功能验证，不承诺真机实时性。CAS 算法检查点提供协作预算/取消，非协作计算由内核抢占和隔离保证受控停止；数学核心不依赖特定执行器。

IF-02/10/11/12/19/20/21 共同遵守 [CAS 与系统协同设计](cas-system-codesign.md)。实现前统一 request/Job ID、父资源作用域、文档/上下文版本、服务 epoch、单调截止、并行上限及结果所有权；具体 ABI/schema 随工作包冻结。上述标识和提示不授予权限，必须绑定已认证的进程/线程和 capability；跨域不传 Rust 对象指针。

全链路追踪分别记录排队、计算、传输、版本提交、布局/显示提交和实际呈现；取消确认、所有 worker 停止和资源可复用分别计时。资源账目区分累计 CPU/墙钟、预留/已提交页、堆使用/缓存保留，且跨核总量不能重复计算。主机策略实验、QEMU 机制验证、Pi 5 性能和整机能耗分别保留证据，规则不由某组件单独改变。

## 接口变更流程

1. 在本文件或相关设计决策说明变更原因、受影响仓库及兼容策略。
2. 各实现仓库提交自身接口/适配和相应测试，不能只修改协调图纸。
3. 在消费方更新 submodule 指针，运行相应接口与集成验证。
4. 联合记录版本、结果与剩余问题；接口讨论完成不等于实现验收。

## 尚待决策

本表的 system/…、cas/… 编号是归档编号，只说明来源；表中作为一方的 System 与 system 由 krepi 承担，CAS 由 kalyx 承担（同 [初始接口清单](#初始接口清单) 的声明）。
| 问题 | 当前边界 | 决策依据 |
| --- | --- | --- |
| 第一版数学能力细节 | 有理数与有理系数多项式为起点，具体语法/边界待定 | R02 算例与语义说明 |
| 基础库复用 | 自研 CAS 和裸机系统已定，分配器/大整数/绘图等库逐项决定 | 学习目标、可移植性、维护成本 |
| 标准库与工具链选型 | Rust `std`、C/C++ 与 Go 标准库为必需；原生 libc／C++ runtime 提供者见 [ADR-0009](../decisions/0009-native-runtime-providers.md)，语言版本、target 与配置在实现任务 D1 冻结，内核保持 `no_std` | system/M07/T05 初始 sysroot 清单与各实现任务 D1 的配置冻结、真实 Rust/C/C++/Go 样例与后续移植测试；源码兼容不等于 Linux 二进制兼容 |
| CAS binary64 浮点环境（IF-21） | [协同设计](cas-system-codesign.md#binary64-浮点环境if-21) 的第 1–9 项已由 System 按 [ADR-0015](../decisions/0015-system-plan-gap-closure.md) 接受，验收位置为 [System 计划](https://github.com/casxi-lab/koine/blob/0d68b4621eedac11ac664b4cb66e408e4483de03/archive/plans/archive/system.md) 中标注“IF-21 第 N 项”的任务；仍未决的是第 10 项的连接定理，建立前 System 浮点环境是 cas/0.5/V07 的可信项 | system/V02/T02 的 FP/SIMD 布局与 FPCR/FPSR 保存连接；CAS 侧连接定理 |
| 完整兼容环境选型 | 完整 POSIX/GNU、Linux syscall/二进制兼容、shell、动态库/插件、网络/TLS、kosmo 的桌面应用框架与 SDK、Linux 桌面程序的显示兼容及 Lean 支持均必需；第三方工具包的范围已定：Qt、GTK 不作原生移植目标，其程序经 Linux 兼容以未修改的二进制运行，X11 与 D-Bus 的范围见 IF-22（[ADR-0033](../decisions/0033-kosmo-long-term-plan.md) 修订 ADR-0007 决策 5 的读法）；标准版本、实现及 ABI 组合已由 [ADR-0034](../decisions/0034-krepi-process-posix-linux-baseline.md) 决策 8–12 选定，机器可读冻结清单由 `krepi/0.1/F01/T07` 生成 | IF-22 / `krepi/0.1/F01/T07` 冻结清单上的矩阵（原 system/M10/T05；system/M10/T03 汇总）、上游测试、未修改 Linux 程序（含桌面程序）、kosmo 框架上的真实应用与真实 Lean 工作流；待选不等于可选 |
| 显示栈的协议对象与分界细节 | 已定：显示协议由 kosmo 规定，基于 krepi 的 capability 与 IPC，附与 Wayland 的对照表；驱动与显示服务器的分界、停止键的两条路径与 `krepi/0.1/F01/T04` 的范围见 [计划变更](../../plans/krepi-id-migration.md#随-kosmo-显示栈定位的计划变更2026-11-09)；krepi 一侧的开发显示路径、驱动形态与渲染路径的硬件一侧由 [ADR-0049](../decisions/0049-krepi-display-input-connections.md) 决策 1–3 定。未定：协议的对象模型与线格式（kosmo 0.1 的 v0 为暂定）；保留停止键的长按时长与紧急动作 | [显示栈提案](../proposals/kosmo-display-stack.md) 与 kosmo 的显示栈设计 ADR；ADR-0049 合入后按 ADR-0033 决策 12 的复核（`kosmo/0.1/F00/T03` D5）；长按时长与紧急动作在测量之前由负责人定 |
| 视图数据契约与小组件脚本接口 | IF-25 绘图与几何两份的规定者由分界 ADR 定（ui 的立场：由数据的提供方规定，各自成约），证明一份已定由 krino 规定、kosmo 会签（ADR-0087 决策 27）；IF-26 的规定者未定 | kalyx 0.7 实例化之前的内核与交互分界 ADR（kalyx、kosmo、kamp、kyklo）；krepi 0.9「采集、外设控制与小组件」实例化与小组件脚本语言的选型 |
| Pi 5 完整可用 RAM 与预算 | 实物配置已确认，见项目页；完整 RAM/缓存与应用保留量仍需实测 | 真实固件内存图、分配/持续负载及跨核验收，不从标称容量推定可用容量；首批容量由 system/M09/T04 按 CAS 画像冻结，可配置容量由 system/M15/T01 交付 |
| 屏幕、键盘与形态 | 形态族已定：横握与翻盖两个形态族，横握领先一版（[ADR-0039](../decisions/0039-kyto-form-families-and-cm5-platform.md)）；屏幕只定到族的档位（横握 5–7.3″ 横屏、翻盖 6.5–8.8″，两族在 6.5–7.3″ 重叠，[ADR-0061](../decisions/0061-kyto-landscape-screen-range.md)、[ADR-0095](../decisions/0095-kyto-clamshell-amoled-and-thin-keyboard.md)），以原生 DSI 为主，一般规则每份屏提案至多 1 个非原生 DSI 候选（经桥接芯片转成 DSI 的 LVDS 或 eDP 面板，或 HDMI 输入的面板模块；横握因 AMOLED 补充三放宽至合计至多 3 个非原生，[ADR-0092](../decisions/0092-kyto-landscape-amoled-and-dsi-evolution.md)；翻盖因 AMOLED 补充一放宽至合计至多 2 个非原生，[ADR-0095](../decisions/0095-kyto-clamshell-amoled-and-thin-keyboard.md)）；允许带触摸层的屏，kyto 1.0 前不启用触摸；键盘为横握的拇指 QWERTY 与翻盖的紧凑 QWERTY（数学键在 Fn 层），背光预留不装；屏幕与键盘未选型，未规定键数；比较与选型：横握在 `kyto/0.1/E00/T00`、`kyto/0.1/E00/T01`，翻盖在 `kyto/0.1/E00/T03`、`kyto/0.1/E00/T04`；形态尚待两份形态 ADR：横握 `kyto/0.1/M00/T01`，翻盖 `kyto/0.1/M00/T02`（ADR-0031；ADR-0036 在 kyto 0.1 重新实例化） | 交互原型、纸模、引脚与刷新预算 |
| 电池和电源电路 | 开发阶段稳定外部供电；电池未选型，化学体系不预设；保护电路在电池组或载板一级也满足 ADR-0031 的“带保护电路的电芯”，电源提案对每个候选写运输负担，电池组工具可拆还是内置由电源选型 ADR 定（ADR-0039）；比较与选型在 `kyto/0.1/E00/T02`，一份覆盖两族，选型 ADR 等两份形态 ADR 都合入 | 实测功耗、目标续航、关机行为 |
| 开机、取消和响应时间 | 未设数值承诺 | 原型测量后制定可验收目标 |
| 远程托管与许可 | krepi、kosmo、kalyx 在 `casxi-lab` 公开，许可证 MIT；kamp、krino、kyklo 在 `casxi-lab` 先为私有，许可证 MIT，转公开须负责人授权，krino 的转公开已授权，由 `krino/0.1/H00/T00`、`krino/0.1/H00/T01` 按 ADR-0087 决策 37 的次序执行（krino 第 6、16 题，[ADR-0087](../decisions/0087-krino-project.md) 决策 36、37）；kyto 在 `casxi-lab` 公开（2026-11-10 转公开，ADR-0036 决策 12），设计文件 CERN-OHL-P-2.0，脚本与工具 MIT；kyma 已并入 kyto 并归档（私有、只读）；私有实验室实例库 ktema 保持私有（见仓库地图）；冻结的 casxi-cas 保持私有；各仓库见 [仓库地图](../governance/repositories.md) | 实际协作/发布需求 |
| syscall 数字/装载格式/调度量子 | 微内核机制已定；初期受限静态 ELF 的布局/数值先冻结；Linux 调用的识别与分派已由 [ADR-0034](../decisions/0034-krepi-process-posix-linux-baseline.md) 决策 3、6 写定（Linux 进程中登记区间外的 SVC 作为同步上调交给兼容运行时，区间内按原生规则分派，`svc #0` 进原生表），动态 ELF 契约另行维护 | system/M05、system/M11、system/M10/T02 契约与异常/隔离/兼容测试；Linux ABI 的落点为 ADR-0034 与 krepi 0.9「Linux 兼容」，两项装载属性连同检查与证明在 0.8（ADR-0052 决策 36） |
| 持久文件后端 | 已由 [ADR-0035](../decisions/0035-krepi-storage-boot-device-trust.md) 决策 2、3 选定：文件服务持命名空间，持久后端各成一 EL0 域（块层的只读映像服务，每个可写卷一个文件系统服务），可写卷用 krepi 的写时复制格式（双超级块），FAT32 只留在原型路径、主机交换与固件读取的启动分区；0.1 只有文件与块服务，持久命名空间按原型的两槽快照经块服务提交；格式的字段、上限与断电点清单待定 | 真实 flush、满盘/损坏、原子可见及掉电恢复；格式的字段与实现由 krepi 0.6「存储栈」承担（只读系统映像一侧在 0.5）（原 system/M18/T00） |
| DMA 隔离与设备复位域 | 逐 BCM2712/RP1 路径核验，未验证硬件限制时驱动仍属可信基 | 实际板图/设备/IOMMU/缓存与在途撤销证据；机制由 system/M16/T00 交付 |
| Python 与证明工具 | 完整 CPython 生态与 Lean/Lake 为必需兼容目标；MicroPython 可作轻量附加环境，引擎、版本与库集由负责人以 ADR 决定，首个样例配置由 system/M14/T08 冻结 | 稳定 ABI 前真实样例；本机编译/运行/检查及资源/停止验收 |
| 服务/文档格式 | 版本化、类型化和有界原则已定，具体 schema 随接口实现冻结 | system/M06、system/M09 及组件契约测试 |

这些未决项不阻止本轮建立规划仓库，也不自动授权采购、制板或发布。
