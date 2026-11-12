# 跨仓库接口与未决项

本文件协调接口语义和配合要求。具体 Rust 类型、电路和机械模型随所属仓库维护；每次联合验收记录它们的精确版本。

## 初始接口清单

IF 是稳定的跨仓库契约索引；本文维护边界与待定选型，不维护运行进度。技术正文归各专题。各接口的落点：krepi 侧见 [krepi 目标全集](../../plans/krepi-target-scope.md) 中各条目的 IF 编号，kalyx 侧见 [kalyx 目标全集](../../plans/kalyx-target-scope.md) 的“与 krepi 的接口”与“决定与边界”中的 [IF-03 一条](../../plans/kalyx-target-scope.md#if-03-公式转换的分界)，kosmo 侧（ui）见 [kosmo 目标全集](../../plans/kosmo-target-scope.md) 的代码与接口表，kyto 侧（hardware 与 mechanical）见 [kyto 目标全集](../../plans/kyto-target-scope.md) 的覆盖核对；本表“最迟确定阶段”一列与各格中的 system/…、cas/… 编号是归档编号，只说明来源（[System 计划归档](../../plans/archive/system.md)、[System 状态归档](../../progress/archive/system.md)），IF-23 起的各行写现行的版本、任务与目标全集条目。参与项目一列沿用角色名：system 由 krepi、cas 由 kalyx、ui 由 kosmo 承担；ui 指 kosmo 的显示服务器、GUI 框架与桌面环境，Linux 桌面程序的兼容服务也属于 ui（[ADR-0033](../decisions/0033-kosmo-long-term-plan.md)）；hardware 与 mechanical 都由 kyto 承担（[ADR-0031](../decisions/0031-kyma-kyto-hardware-line.md)，经 [ADR-0036](../decisions/0036-kyma-into-kyto-and-hil.md) 合并），两个角色名照旧分开：hardware 指电气设计与 HIL（实验台工具与实验台硬件），mechanical 指结构设计。一个接口由一方规定时，约定一格以“由 ui 规定”或“由 system 规定”开头。IF-13 已停用，编号保留不复用。

| ID | 参与项目 | 需要明确的约定 | 最迟确定阶段 |
| --- | --- | --- | --- |
| IF-01 启动/内存 | system | 首步 QEMU 约定保持；Pi 5 EEPROM/固件/DTB、EL/次核、可用 RAM/保留区、高位物理地址、PCIe/RP1 窗口、缓存/DMA 分别核实；CM5 的同类事项从 krepi 0.2 起（ADR-0039） | system/M04；多核 system/M08 |
| IF-02 求值 | cas / system | 输入/上下文版本、结构化结果/错误、算法预算与系统资源作用域、取消检查点、临时/结果内存所有权、代表负载 | R02–R03；system/M08、system/M09 |
| IF-03 公式转换 | ui / cas | 编辑结构到语义表达式、结果视图、光标与未完成输入、精确/近似显示 | R04 |
| IF-04 输入 | hardware / system / ui | 键位、矩阵、按下/释放/重复、修饰键、组合键、去抖、取消响应；按键重复、长按、键位表与多层键在 ui 的显示服务器，服务器同时下发物理码与键义，保留停止键的长按由 system 的输入驱动识别；驱动交出的事件形态与设备描述见 IF-24；指点事件只在 Linux 兼容路径（USB 指点设备），原生应用的指点与触摸在 kosmo 1.0 之后 | R04；System 驱动 system/M16/T03，接入 system/M09/T06 |
| IF-05 显示 | hardware / system / ui | 分辨率、方向、像素格式、接口、更新范围、背光与刷新目标；模式与背光的策略（选模式、旋转、亮度与熄屏）在 ui，执行（时钟、PHY、扫描 DMA、模式切换与背光机制）在 system；驱动经 IF-24 交给 ui 的显示服务器 | R04；开发显示 system/M16/T04，接入 system/M09/T06 |
| IF-06 存储 | system / 应用 / ui | EL0 VFS/bundle/tmpfs、目录授权与真实短 I/O；持久后端各成一域（只读系统映像由块层的只读映像服务按逐文件哈希树校验，可写卷由文件系统服务以 krepi 的写时复制格式承载）；写完成/原子可见/耐久分开，结果未知可查询；块驱动另域，真实介质恢复单验 | 存储架构已由 [ADR-0035](../decisions/0035-krepi-storage-boot-device-trust.md) 决定，0.1 的文件与块服务在 `krepi/0.1/F04/T01`，持久后端随 krepi 0.3「存储栈」（原 system/M06/T01、system/M06/T04）；R06 |
| IF-07 电源 | hardware / system / mechanical | 开发板 Pi 5 整板与 CM5（Raspberry Pi Compute Module 5）加官方 CM5 IO Board 的外部供电；整机经 kyto 载板向 CM5 供电（5 V、`PMIC_EN`、电源按钮）；温度/风扇策略与负载测量；电量、保存/关机、断电/再上电、按钮和接口位置 | system/M04 前确认开发条件；温控 system/M16/T02，复位/关机 system/M16/T11，看门狗 system/M16/T12；R05 |
| IF-08 电气扩展 | hardware / system | BCM2712 调试与 RP1 外设分开；引脚/总线/电平、连接器、PCIe/RP1 驱动与中断依赖 | system/M04/T06；RP1 总线与外设 system/M16/T06–T07；R04–R05 |
| IF-09 装配 | hardware / mechanical | CM5 与 kyto 载板的板边/固定孔、堆高、端口、散热件/风扇、屏幕窗口；翻盖小本（简称翻盖）的铰链、穿过铰链的线缆与合盖检测，横握手持直板（简称横握）的单壳、屏幕护盖与握持区；限高、键程、线缆和维护空间 | R05 |
| IF-10 syscall / SDK | system / 各应用 | 版本、Process/Thread/capability、SVC/IPC/预算、复制/共享页生命周期；认证身份、转授/撤权/等待竞争与错误 | system/M05；稳定门 system/M14/T06 |
| IF-11 应用/作业 | system / ui / 各后端 | 登记、生命周期、服务发现、版本协商、唯一终态、取消确认/停算/回收、跨服务/跨核总配额、嵌套并行额度与背压；应用描述的显示字段（显示名、图标、入口、默认打开者、提供的区域类型与应用间调用，见 [应用模型](application-platform.md#应用模型)）；登记与生命周期的机制在 system，启动、切换与生命周期的呈现在 ui 的外壳 | system/M09/T01、system/M09/T05；并行 system/M08/T05 |
| IF-12 文档/语义值 | system / cas / ui / 各应用 | 文档/问题/页/区域、Scratchpad 隔离、源/环境/设置版本、类型化变量/单位/矩阵/表格；增量依赖、纯计算缓存键/上限与版本提交 | system/M09/T00（v0）、system/M09/T09（类型化值、受控重算与提交历史） |
| IF-13 GUI 桥接（停用） | 原为 system / ui / 各应用 | 停用，编号保留不复用（[ADR-0033](../decisions/0033-kosmo-long-term-plan.md)）。原约定“语义命令、分屏区域/焦点、受限绘制目标、结果/诊断、撤销/复制、关闭回收”由 IF-23、IF-24、IF-26 与 IF-11、IF-12、IF-17 承接，逐项见表后 | 原落点 system/M09/T02（surface）、system/M09/T08（语义命令/焦点/剪贴板/视图生命周期）、system/M09/T03（QEMU 闭环）、system/M09/T07（真实 UI）只说明来源 |
| IF-14 运行时准入 | system / Python / 证明 / 绘图 | PAL 的 C ABI/GC/栈/标准流/文件/按需 TLS 与线程，产物装载、停止/隔离；PY 与 PF-C/PF-R/PF-K 必需闭环 | system/M14；审计登记 system/M14/T00 按 ADR-0013 决策 6 暂停 |
| IF-15 采集/设备流 | system / hardware / 采集应用 | 设备/通道描述、采样时钟/单位/校准、丢样/断连/背压、受控输出 | system/M19/T02；CAP-15/16 实际设备 |
| IF-16 电脑/资源交换 | system / companion / 各应用 | 文档/库/脚本/图片版本、传输/更新权限、断连恢复、往返一致性；USB host/device 分开 | system/M19/T01；文件模型提前 |
| IF-17 使用策略 | system / ui / 各应用 | 文档/脚本/设备/通信限制、会话状态、统一服务授权与退出恢复；限制在 system 的服务入口执行，受限状态的可信标示（附 system 给出的策略摘要短码，供核对）由 ui 的显示服务器绘制；进出受限模式时剪贴板、通知与截屏的处理 | system/M09/T05 预留策略检查点、system/M18/T04；CAP-19 单验 |
| IF-18 启动与恢复 | system / 各服务 | BootInfo/root 授权、EL0 装载、服务依赖/epoch、死亡/重启、幂等及结果未知、Job/文档恢复边界 | system/M05/T09、system/M06/T00 |
| IF-19 设备与共享缓冲 | system / hardware / ui / 各后端 | MMIO/IRQ 白名单、DMA/复位域、共享队列封存/消费/归还、缓存/TLB 与回收屏障；扫描缓冲由显示设备服务分配并授给它的持有者，不以持有者提供的页作扫描缓冲（IF-24） | system/M05/T07、system/M05/T10；system/M06/T03；Pi 5 DMA system/M16/T00 |
| IF-20 性能证据 | system / ui / 各服务 / hardware / mechanical | 同核 call/reply/往返与异步送达/完成分开；输入→Job→呈现关联追踪（输入路由、合成提交与呈现反馈的时刻由 ui 的显示服务器记录）、取消各阶段、1/2/4 核、工作集/复制/锁等待、持续热/能耗及测量环境 | system/M05/T11、system/M17/T05、system/M08/T06、system/M08/T09、system/M14/T15；R05/R06 |
| IF-21 用户态标准库/工具链 | system / cas / ui / 各应用 | Rust `std`、libc/libm、C++ 库/ABI runtime；target/CPU 特性/CRT/TLS、sysroot、文件/线程/可靠等待语义、FFI/汇编 ABI/所有权/OOM/浮点环境、后端分派与兼容矩阵；CAS binary64 浮点环境需求见 [协同设计](cas-system-codesign.md#binary64-浮点环境if-21)（System 已接受第 1–9 项，见 [ADR-0015](../decisions/0015-system-plan-gap-closure.md)） | system/M07；适用机制/服务见依赖 |
| IF-22 完整兼容与桌面环境 | system / ui / proof / 各应用 | POSIX/GNU 全量版本基线、Linux syscall/ELF/libc ABI 与授权命名空间、进程/信号/PTY/shell、动态库/插件寿命、网络/TLS/证书、Linux 桌面程序的显示兼容与 Lean/Lake 工具链。显示兼容：ui 提供 Wayland 兼容服务（kosmo 显示协议的普通客户端，不进可信核心），X11 程序各经一个 rootless Xwayland，在未修改的 D-Bus 守护进程上由 ui 实现少数 portal（设置、文件选择、截屏授权等），工具包原生后端只写 SDL3 与 winit；system 提供所需的 Linux ABI 机制（AF_UNIX 与描述符传递、共享内存与封存、授权命名空间中与显示有关的路径）；Xwayland、D-Bus 守护进程等固定版本 Linux 用户态组件的打包与许可审查是 ui 对 system 的需求，待 krepi 0.5 实例化确认；Qt、GTK 不作原生移植目标（[ADR-0033](../decisions/0033-kosmo-long-term-plan.md)） | 基线已由 [ADR-0034](../decisions/0034-krepi-process-posix-linux-baseline.md) 决策 8–12 选定，进程模型、POSIX 层与 Linux 兼容方式由决策 1–3 写定，冻结清单在 `krepi/0.1/F01/T07`（原 system/M10/T05；网络/TLS 选型 system/M12/T06；原桌面选型 system/M13/T03 的范围由 ADR-0033 改定）；system/M10–M14 分验；显示兼容与 krepi 0.5「Linux 兼容」配对 |
| IF-23 显示协议 | ui / 各应用 / system | 由 ui 规定，建在 system 的 capability 与 IPC 上（传输与对端身份由 system 提供），附与 Wayland 的对照表：会话与身份、角色与配额、surface 与缓冲四态、视图与嵌入插槽、输入事件与焦点代次、剪贴板与拖放、受限绘制目标、输出与呈现反馈、截屏授权、可信标示区、重连与 epoch、版本协商与可区分的错误；外壳特权扩展与桌面环境给应用的服务（合称桌面环境协议）属于本接口，不另设编号；Linux 桌面程序经 IF-22 的兼容服务接入 | v0（暂定）在 kosmo 0.1 以固定提交登记于 kosmo 目标全集，作为 krepi 0.2 前复核的输入；v0 冻结于 kosmo `v0.4.0-dev.1`（krepi 0.2 首个检查点 R04 之前）；v1 冻结于 kosmo 1.0 |
| IF-24 显示与输入设备服务 | system / ui | 由 system 规定，接口在 krepi 中版本化。已定的部分（计划变更第 2、3 条）：显示设备服务提供输出枚举、扫描缓冲的分配、原子提交、完成与 vblank 事件；输入设备服务提供规范化事件（HID 用法码、按下与释放、IRQ 时间戳、成包与丢失标记）与设备描述，配置中登记保留停止键；kosmo 的显示服务器是输入设备服务唯一的持有者，也是显示设备服务的持有者；krepi 0.3 阶段门之前另加 krepi 的最小恢复客户端作为第二持有者，只显示预渲染位图与状态码。其余（扫描缓冲的映射、更新区域、面板电源、热插拔与 epoch、LED、完成事件的时间来源）是 ui 的需求（kosmo 对 krepi 的需求 v1），由 system 定 | 分界已由 [计划变更](../../plans/krepi-id-migration.md#随-kosmo-显示栈定位的计划变更2026-11-09) 登记为 `krepi/0.1/F01/T03`、`krepi/0.1/F01/T04` 的已定输入，驱动形态随 `krepi/0.1/F01/T04` 的 ADR；最小帧缓冲子集（单平面、固定模式、更新区域列表、完成通知、单一持有者）随 krepi 0.2「设备权限、输入与显示」 |
| IF-25 视图数据契约 | cas / ui / 绘图 / 几何 / 证明 | 规定者由 kalyx 0.7 实例化之前的内核与交互分界 ADR 定（ui 的立场：由数据的提供方规定）：绘图数据、几何区域、证明目标与诊断的形态与版本 | 绘图数据在 kalyx 0.7 实例化之前；几何与证明在 kyklo、krino 立项时 |
| IF-26 小组件脚本接口 | system / ui / 小组件 | 受限画布命令、授权的变量读取、事件投递、绘制预算；规定者未定（见“尚待决策”） | krepi 0.5「采集、外设控制与小组件」实例化之前 |

IF-13 停用后，原约定逐项的承接：语义命令中的命令与动作在 kosmo 的 GUI 框架内，落到 system 的是作业取消（IF-11）与文档的语义编辑（IF-12），紧急停止经 supervisor 的控制端点（[微内核架构](microkernel.md#保护域与职责)）；分屏区域与焦点是 IF-23 的视图、嵌入插槽与焦点代次；受限绘制目标是 IF-23 的协议对象，小组件脚本与其宿主之间的命令接口是 IF-26；结果与诊断经 IF-11、IF-12 交付；撤销命令在 kosmo，提交历史在 IF-12；剪贴板中介在 IF-23，受限模式下的限制在 IF-17；关闭回收由 IF-11 的应用生命周期与 IF-23 会话的关闭承担。IF-04、IF-05 保留 hardware、system、ui 三方对物理与语义性质的约定，设备服务的软件契约只写在 IF-24。变更原因、受影响的仓库与兼容策略见 [ADR-0033](../decisions/0033-kosmo-long-term-plan.md)；IF-23 在 kosmo 中版本化，IF-24 在 krepi 中版本化，两边各自提交接口与测试。

IF-09 的详细尺寸源（mechanical）与 PCB 和电气实现源（hardware）同属 kyto，两类源文件仍分别记录；定版前在 kyto 的同一提交上核对，标称尺寸与实测值分别记录（ADR-0036）。0.1 的标称输入来自两族各自的产品屏与键盘提案、两族共用的电源提案的配合项，CM5 数据手册的机械图，以及两族各一份形态提案的尺寸表；纸模记录给出实测外廓，与标称值分列（ADR-0031、ADR-0039）。

IF-01 的计时契约必须按真实计数器频率换算单调时间，迟到合并和队列背压显式计数。固定 icount 用于可复现功能验证，不承诺真机实时性。CAS 算法检查点提供协作预算/取消，非协作计算由内核抢占和隔离保证受控停止；数学核心不依赖特定执行器。

IF-02/10/11/12/19/20/21 共同遵守 [CAS 与系统协同设计](cas-system-codesign.md)。实现前统一 request/Job ID、父资源作用域、文档/上下文版本、服务 epoch、单调截止、并行上限及结果所有权；具体 ABI/schema 随工作包冻结。上述标识和提示不授予权限，必须绑定已认证的进程/线程和 capability；跨域不传 Rust 对象指针。

全链路追踪分别记录排队、计算、传输、版本提交、布局/显示提交和实际呈现；取消确认、所有 worker 停止和资源可复用分别计时。资源账目区分累计 CPU/墙钟、预留/已提交页、堆使用/缓存保留，且跨核总量不能重复计算。主机策略实验、QEMU 机制验证、Pi 5 性能和整机能耗分别保留证据，规则不由某组件单独改变。

