# krepi 目标全集

整理日期：2026-11-03（America/Los_Angeles）。本文定义 krepi 要承担的完整目标范围：[产品能力目录](../docs/product/capabilities.md) CAP-01–23 与内核形式化中归 krepi 的责任，[接口清单](../docs/architecture/interfaces.md) IF-01–26 的 krepi 侧约定（IF-13 已停用，编号保留不复用），实现中发现的需求 DR01–DR48，以及 0.2–0.5 四个阶段计划承担的里程碑内容。依据是 [ADR-0017](../docs/decisions/0017-krepi-refoundation.md)、能力目录、接口清单、[System 计划归档](archive/system.md) 的 226 个任务行与 [System 状态归档](../progress/archive/system.md)，以及 2026-11-03 的 System 全计划复核报告。报告没有入库（过程见 [重新立项记录](../progress/history/krepi/2026-11-03-refoundation.md)），本文的 DR 表取自报告第 2 节，阶段内容取自第 4 节，覆盖矩阵以第 5 节为初稿。同日的 0.1 计划变更（[ADR-0018](../docs/decisions/0018-krepi-0.1-plan-change.md)，过程见 [计划变更记录](../progress/history/krepi/2026-11-03-plan-change.md)）把部分内核形式化范围移入 0.1，在 0.2 新增 6 个条目承接 0.1 登记的 OPEN 与调研规则，并相应改写了覆盖矩阵。随后的 [ADR-0019](../docs/decisions/0019-krepi-layout-tiers-checkpoints.md)（过程见 [布局、分级与检查点记录](../progress/history/krepi/2026-11-03-layout-tiers-checkpoints.md)）按角色确定验证分级，在 0.3 新增「EL0 可信基可执行规格」，把完整门的路径限定跳过移入 0.1（`krepi/0.1/V00/T05`），并改写了 0.2「证明门的预算、复用与进展登记」与覆盖矩阵的相应行。

本文是范围定义，不分配里程碑编号，也不表示任何条目已经批准实施。0.1 阶段的里程碑、任务与推进队列以 [0.1 阶段计划](krepi-0.1.md) 为准，执行状态与待负责人决定事项（OD-K）以 [0.1 阶段状态](../progress/projects/krepi-0.1.md) 为准（已作出结论的编号见该页），编号规则与护栏以 [krepi 交付计划](krepi.md) 为准，旧 system/… 编号的逐项去向以 [krepi 旧编号对照](krepi-id-migration.md) 为准。krepi 仓库目前只有初始文件，没有可构建或运行的代码。本文提到旧树的结果时只说明旧树，不计为 krepi 的验收。

## 用途与规则

- **只定义范围。** 本文列出尚未排进阶段计划的全部工作及其计划阶段。0.2–0.5 的里程碑用名称标识，例如 0.2「线程、等待、上调与用户拷贝」；名称只用于本文与其他计划文档之间的引用，不是跟踪编号。条目在阶段开始时才实例化为 `krepi/<阶段>/<主线><序号>` 编号。
- **需求编号是键。** 条目通过需求编号关联：CAP 取自能力目录，IF 取自接口清单，DR01–DR48 在本文定义，内核形式化单列。编号不复用，含义不改。能力目录或接口清单改动时，本文在同一提交更新对应行与覆盖矩阵。
- **DR 编号。** DR01–DR48 即复核报告的 D01–D48，顺序与含义不变。
- **条目的组成。** 每个阶段条目写明内容、覆盖的需求编号、承接的旧任务、前提与待决定事项和状态。状态有三种：未实例化；已实例化（写明里程碑编号）；部分实例化（写明已实例化的部分与里程碑编号，其余部分留在本条目）。本文所有条目当前都是未实例化。
- **旧任务的去向。** 旧计划有 184 个任务行未关闭（按状态归档：122 个纲要、45 个未开工、17 个 BLOCKED）。每个这样的任务行只有一种去向：由 0.1 任务承接，进入本文的一个阶段条目，或随重新立项取消。只被部分承接的任务行，余下部分只进一个阶段条目，并在条目中写明“余下部分”。旧任务的判据可作为新任务判据的起点；旧任务的收据与证明不作为 krepi 的证据。
- **“不含”列的指向。** 当前阶段任务的“不含”列可以指向本文条目，写成“目标全集 0.2「SMP 内核与合并镜像」”的形式（护栏 2）。
- **OPEN 的承接。** 0.1 登记的每个 OPEN 义务写明承接者：0.1 的某个 V 任务，或本文条目加阶段，阶段不晚于 0.2；本文不设延期清单。承接 0.1 OPEN 的条目在“承接的旧任务”列写明“0.1 的 OPEN 登记”与登记它们的任务；0.1 的 OPEN 不推迟到 0.2 之后（ADR-0018）。

### 从全集到里程碑

1. **实例化。** 一个阶段在上一阶段门达成后开始。开始时，从本文中计划在该阶段的条目建立里程碑与完整任务行，写进 `plans/krepi-<阶段>.md`；同一提交把条目状态改为已实例化并写明编号，同时更新覆盖矩阵。一个条目可以拆成几个里程碑，几个条目也可以合并成一个；覆盖矩阵中每项需求保持至少一个落点。阶段由 kyto 翻盖接入 HIL 的时点决定的条目列在 [翻盖接入 HIL 之后的第一次实例化](#翻盖接入-hil-之后的第一次实例化)，0.4、0.5 的实例化都核对它的条件。
2. **先决策，后建造。** 条目“前提与待决定”列出的 ADR 与负责人决定排在该阶段推进队列的前部。本文不作这些决定。
3. **退出门。** 每个里程碑的退出门写明它关闭或部分关闭的需求编号；部分关闭时写明剩余部分所在的本文条目（护栏 3）。
4. **未完成的工作。** 阶段结束时未完成的范围，在下一阶段另建里程碑并写明来源，本文相应条目改写落点。
5. **范围变更。** 扩大或缩小范围的 ADR 在同一提交里更新本文与覆盖矩阵（护栏 1）。阶段划分在 0.1 阶段门达成、实例化 0.2 之前复核（ADR-0017 的复核条件）；负责人已定的复核输入见 [0.2 前复核的已定输入](#02-前复核的已定输入负责人-2026-11-08)；kosmo 长期规划带来的输入见 [同名小节](#02-前复核的输入kosmo-长期规划2026-11-09)。

## 需求目录

### 产品能力

能力目录定义产品层目标，本表只写 krepi 侧责任。CAP-01–08 的 krepi 侧有一组共同责任：CAS 作为 EL0 程序经 Job 服务运行，有预算、取消、强杀与回收；大结果缓冲；并行 worker；文档类型化值。下表各行只写在共同责任之外的部分。CAS 由 `casxi-lab/kalyx` 提供，在 kalyx 从地基重建（[ADR-0024](../docs/decisions/0024-kalyx-refoundation.md)）；能力目录中的 ui 由 kosmo 承担。

| 编号 | 能力 | krepi 侧责任 | 不归 krepi 的部分 |
| --- | --- | --- | --- |
| CAP-01 | 科学计算与 CAS | CAP-01–08 的共同责任 | 算法、定义域、分支与精度（CAS）；数学输入与结果展示（kosmo） |
| CAP-02 | 线性代数与复数 | 共同责任；向量与矩阵作为文档类型化值（IF-12） | 矩阵算法（CAS）；矩阵编辑器（kosmo） |
| CAP-03 | 单位与常数 | 共同责任；带单位量作为文档类型化值；文档保存所用常数集版次（IF-12） | 量纲模型、单位库与常数来源（CAS） |
| CAP-04 | 高级图形 | 共同责任；绘图结果经 kosmo 的显示协议（IF-23）呈现；渲染路径的硬件一侧是 CPU 软件渲染，GPU 路径在 1.0 之后（`krepi/0.1/F01/T04`，[ADR-0049](../docs/decisions/0049-krepi-display-input-connections.md) 决策 3），软件光栅化在 kosmo 的框架与绘图应用中，3D 曲面的渲染性能以 CPU 为限 | 采样与绘图数值内核（CAS）；绘图应用 kamp（`casxi-lab/kamp`）；视图（kosmo） |
| CAP-05 | 动态几何 | 共同责任；拖动经焦点与输入投递；几何对象作为文档类型化值；渲染路径同 CAP-04 | 精确几何内核（CAS）；动态几何应用 kyklo（`casxi-lab/kyklo`） |
| CAP-06 | 列表与电子表格 | 共同责任；表格列作为类型化值，依赖重算与循环依赖诊断（IF-12） | 表格组件（尚无仓库与计划） |
| CAP-07 | 概率与统计 | 共同责任；随机抽样所需的熵服务；采样序列作为类型化值 | 统计算法与随机流（CAS）；统计组件与数据视图（尚无仓库与计划） |
| CAP-08 | 金融计算 | 共同责任 | 金融数学内核（CAS）；金融应用（尚无仓库与计划） |
| CAP-09 | 复合文档与分屏 | 文档模型 Document→Problem→Page→Region，保存重开恢复源内容、布局与作用域；分屏视图生命周期 | 布局（kosmo） |
| CAP-10 | 动态联动 | 版本化值、有向依赖、失效传播与受控重算；问题之间默认隔离；供撤销使用的提交历史 | 撤销命令与编辑交互（kosmo） |
| CAP-11 | Notes 与科学排版 | 文档服务保存文本、数学框与资源；图片与字体以已解码位图或字形图集上传 | 编辑与排版（kosmo） |
| CAP-12 | 快速计算与发现 | Scratchpad 与文档隔离，显式保存为文档；系统剪贴板；焦点与语义命令（按 [ADR-0033](../docs/decisions/0033-kosmo-long-term-plan.md) 改读：剪贴板中介、焦点路由与语义命令的投递在 kosmo 的显示服务器，条目的拆分在复核时写进，见 [0.2 前复核的输入](#02-前复核的输入kosmo-长期规划2026-11-09)） | Scratchpad 与外壳界面（kosmo） |
| CAP-13 | 编程与用户库 | 完整 CPython：PAL、隔离 worker、C 扩展装载、venv 与 pip、子进程、交互终端 | 语言引擎源码与组件测试（各引擎组件） |
| CAP-14 | 交互小组件 | 受限画布、脚本授权、绘制预算、安装登记、保存恢复（按 [ADR-0033](../docs/decisions/0033-kosmo-long-term-plan.md) 改读：受限画布的宿主在 kosmo，见 IF-26；条目的拆分在复核时写进，见 [0.2 前复核的输入](#02-前复核的输入kosmo-长期规划2026-11-09)） | 小组件脚本适配与界面（kosmo 与小组件组件）；脚本语言选型 |
| CAP-15 | 实验数据采集 | 设备发现、采样与触发、时间戳、校准记录、缓冲溢出与断连报告 | 传感器与采集硬件（kyto）；采集应用 |
| CAP-16 | 外设控制与实验编程 | 面向用户脚本的受控 I/O：权限、时序、停止后安全态 | 扩展硬件与电气（kyto） |
| CAP-17 | 电脑伴侣与交换 | 文档与资源交换、备份恢复、截图、打印与报告导出；连接方式（[ADR-0049](../docs/decisions/0049-krepi-display-input-connections.md)：产品上经 Wi-Fi；有线经 USB 设备模式，前提由 [ADR-0050](../docs/decisions/0050-kyto-dwc2-device-port.md) 满足：USB-C 充电口兼作 DWC2 的设备口） | 电脑端应用（尚未立项） |
| CAP-18 | 设备管理 | 文件组织与容量、电量与充电状态、背光与自动休眠、受控关机、升级与恢复 | 电源电路、结构与散热（kyto）；设备管理界面（kosmo 的系统界面） |
| CAP-19 | 受限使用模式 | 受限模式与统一检查点：所有入口一致执行限制，进入与退出可核对 | 界面呈现与受限状态的可信标示（kosmo 的桌面环境与显示服务器的可信核心）；考试政策与资格结论 |
| CAP-20 | 学习活动与问答 | 活动文档的权限分层、分发与回收 | 教师端与电脑端组件（尚未立项） |
| CAP-21 | 形式化工作台 | PF-C、PF-R、PF-K 三门；设备上的 Lean 与 Lake 构建、运行与检查 | 工作台应用 krino（`casxi-lab/krino`）；证明检查器内部逻辑 |
| CAP-22 | 开放应用平台 | 版本化 syscall、平台 SDK 与服务协议；权限与配额；Rust `std`、C、C++ 与 Go 标准库；POSIX/GNU；Linux syscall 与二进制兼容，含 Linux 桌面程序的显示兼容所需的 Linux ABI 机制；shell；动态链接与 `dlopen`；网络与 TLS；kosmo 定义的设备端口与传输端口在设备上的实现（集成入口） | 应用自身；桌面应用框架与 SDK、显示协议与 Linux 桌面程序的显示兼容（kosmo，[ADR-0033](../docs/decisions/0033-kosmo-long-term-plan.md)） |
| CAP-23 | 多核与并行计算 | 通用 SMP、Pi 5 四核（CM5 四核从 0.2「CM5 板级支持」起）、并行 Job、1/2/4 核收益与满载交互 | 算法内的并行度（CAS 等组件） |

能力目录的四条代表性整机流程（交互数学文档、几何探索、科学实验、编程与证明）在覆盖矩阵中单列。

### 内核形式化

内核形式化是 krepi 的主要工程目标，在能力目录中没有 CAP 编号。规格、证明、模型与文档按 casxi-cas 的方式组织（ADR-0017 决策 6），krepi 的补充与偏离见 ADR-0018 与 ADR-0023。
- **规格先行。** 有证明任务的组件按“契约行 → 规格行 → 实现行 → 精化行”推进：组件的 `requirements.md` 与 `contract.md` 先于实现入库，规格行据此写出可执行的 Lean 规格（抽象状态机、不变量清单与保持定理、声明式性质层、规格测试定理与 legacy 测试向量的重放），首个实现行依赖规格行，证明对象是 krepi 生产源码经 Charon 与 Aeneas 生成的定义。
- **登记。** 旧计划的功能证明准入（system/V06，已结案）由 casxi-cas 的做法取代：`targets.json` 的 `feature` 字段关联功能文档；无证明的生产函数登记在 `verification/open.json`，每项写明承接者，`legacy.json` 按设计为空。
- **OPEN 规则。** 新增的内核入口在同一阶段有 V 任务；本阶段不能证明的入口与汇编、`unsafe`、MMIO 站点登记为 OPEN，写明承接的条目与阶段，不晚于下一阶段，不设延期清单。每个阶段的声明写明已验证的特权入口、分类冻结的可信基与 OPEN 义务，并统计 OPEN 的比例。
- **验证分级。** 组件按角色定级（A0 测试、A1 契约、A2 可执行规格、A3 精化、A4 组合与系统性质），不按所在仓库定级，见 [验证分级](krepi.md#验证分级)。EL0 可信基至少 A2；EL0 组件不是内核，它们的 A2 规格按下表“EL0 可信基可执行规格”一行列在这里。

| 组成 | 内容 | 旧计划对应 | krepi 落点 |
| --- | --- | --- | --- |
| 证明工程与门 | 固定工具与封存运行镜像、工具资格回归、`targets.json`、`models.json`、`legacy.json`（按设计为空）、`open.json`、`statements.json`、`axioms.json` 与 `tcb.json` 注册表、`cargo xtask formal` 命令族；校验阶梯与证明 PR 护栏；覆盖棘轮、向量对照与变异存活分类；分片门、收据合并与 required 门进入 CI，合并门纪律与常设重验；目标时间预算与心跳遥测；前提检查；结果库与只写影子比对、开启以输入摘要为键的复用读取、第二宿主平台资格、心跳阈值 | system/V00 的工程部分、system/V05（已结案）、system/V07 | `krepi/0.1/V00/T00`、`krepi/0.1/V00/T05`–`krepi/0.1/V00/T09`、`krepi/0.1/V00/T11`、`krepi/0.1/V00/T12`；0.2「证明门的预算、复用与进展登记」（结果库与只写影子比对、第二个合格宿主、进展登记、开启复用读取、PR 心跳增量与心跳阈值） |
| 对象核心与生命周期 | 对象表、容量、代次与配额；进程生命周期状态机；创建、终止与静止、关联表、回收与引用账本、对象池有限轨迹 | system/V00 | `krepi/0.1/V02`（对象表）、`krepi/0.1/V11`（进程生命周期状态机）；0.2「证明：对象生命周期、等待与顺序组合」（余下部分） |
| capability、IPC、等待与预算 | 解析与衰减、撤销与转授、共享等待、call/receive/reply、通知与 join、调度预算账本、预算转借与单一赢家的组合、预算与借贷、顺序组合、原生等待、call/join 依赖无环 | system/V01 | `krepi/0.1/V04`–`krepi/0.1/V07`；0.2「证明：对象生命周期、等待与顺序组合」（余下部分） |
| 分派、装载、内存与架构 | SVC 分派与装载复验；创建语义；FDT 有界解析与页表逻辑；上下文校验；单线程 VM；上下文、返回状态、usercopy、私有 VM 与多线程上下文；设备授权与 IRQ 路由；cache/TLB 原语与缓存维护范围；内存区间、封存、execution 接合、DMA、顺序系统安全组合 | system/V02 | `krepi/0.1/V01`、`krepi/0.1/V03`、`krepi/0.1/V08`、`krepi/0.1/V09`、`krepi/0.1/V10`；0.2「证明：上下文、用户拷贝与私有 VM」「证明：设备授权与 IRQ 路由」「证明：cache/TLB 原语与缓存维护范围」；0.3「证明：内存、页表、设备与 DMA」 |
| 规格可执行性、规格测试与差分测试 | 可执行规格与 legacy 测试向量重放、声明式性质层、规格测试定理（每条需求一正一反）、人工规格变异、对象表的差分随机测试试点；Lean 侧规格变异工具与 STP 覆盖的机械检查；差分随机测试的推广 | 无（新增） | `krepi/0.1/V01`–`krepi/0.1/V11` 的规格行；`krepi/0.1/V02/T02`；0.2「证明：规格测试与变异工具」「差分随机测试推广决定」 |
| 启动、汇编与 `unsafe` | `boot.S`、异常向量与板级汇编，内核启动与初始化代码，内核 `unsafe` 站点；拒绝未登记 `unsafe` 站点的检查 | system/V04 的 unsafe 站点部分 | 0.1 的 OPEN 登记（`open.json`，字段由 `krepi/0.1/V00/T09` 交付）；0.2「证明：启动、板级汇编与 unsafe 站点」 |
| SMP 并发与跨核回收 | SMP ownership、budget、retirement；共享原语与后端的对应；跨核调度与回收组合；多核联合审核；并发义务仍为 OPEN 期间的主机有界交错检查 | system/V03 | 0.2「证明：SMP 原语与并发后端」「共享结构的主机有界交错检查」；0.3「证明：SMP 组合与进展」 |
| 并发与系统语义后端 | 能表达 DAIF、acquire/release 与独占对指令的后端比较、选型与 required 接入；选定的 AArch64 系统语义后端同时服务启动汇编与 cache/TLB 原语的证明 | system/V08 | 0.2「证明：SMP 原语与并发后端」 |
| 二进制对应与发布声明 | 声明 profile、分类冻结的可信基清单与可信模型的差分测试、特权可达函数清单、二进制对应、可复现发布证明包、发布声明 | system/V04 | `krepi/0.1/V00/T04`、`krepi/0.1/V00/T10`；0.3「证明：二进制对应与发布声明」 |
| 时间界与进展 | 进展与时间义务登记、调度有界等待、取消后排空、WCET 与栈最坏界 | system/V09 | 0.1 登记为 OPEN（`krepi/0.1/F03/T04` 的公平性与时间界，`krepi/0.1/F04/T09` 的栈上界）；0.2「证明门的预算、复用与进展登记」；0.3「证明：SMP 组合与进展」 |
| EL0 可信基可执行规格 | root 的服务清单校验与初始授权、没有 IOMMU 时做 DMA 的驱动、受信 EL0 固件 mailbox 服务、密钥服务、包与更新共用的签名清单验证与批准记录组件、就代码与更新完整性受信的存储组件（只读映像服务与块驱动，[ADR-0020](../docs/decisions/0020-krepi-threat-model-integrity.md)、[ADR-0035](../docs/decisions/0035-krepi-storage-boot-device-trust.md)）、Job 服务的取消与回收状态机、驱动的共享队列协议的 A2 规格（可执行状态机、性质层、规格测试定理与向量重放，不做精化） | 无（新增，[ADR-0019](../docs/decisions/0019-krepi-layout-tiers-checkpoints.md)） | `krepi/0.1/V00/T04`（声明逐组件写明等级）；0.3「EL0 可信基可执行规格」 |
| 新内核入口 | 0.4 新增的入口，例如 PT_INTERP 装载；0.2 新增的共享 futex、COW、共享 VM、文件后备映射与加执行权的入口由 0.2 的证明条目承接 | 旧交叉门表写“无既有 V 任务” | 0.4「证明：新内核入口」；0.5 的 Linux ABI 入口按同一规则处理 |

### 接口

接口清单定义跨仓库契约，本表只写 krepi 侧约定；参与项目沿用接口清单的写法（ui 即 kosmo，指它的显示服务器、GUI 框架与桌面环境，Linux 桌面程序的兼容服务也属于 ui；cas 即 CAS）。IF-13 已停用，编号保留不复用（[ADR-0033](../docs/decisions/0033-kosmo-long-term-plan.md)）。IF-21 的九项要求另列一表。

| 编号 | 参与项目 | krepi 侧约定 |
| --- | --- | --- |
| IF-01 启动/内存 | system | QEMU virt 的启动约定；Pi 5 的 EEPROM、固件与 DTB，EL 与次核，可用 RAM 与保留区，高位物理地址，PCIe/RP1 窗口，缓存与 DMA 逐项核实；单调时间按真实计数器频率换算；CM5 的同类事项从 krepi 0.2 起（[ADR-0039](../docs/decisions/0039-kyto-form-families-and-cm5-platform.md)） |
| IF-02 求值 | cas / system | 系统资源作用域与总预算；协作取消之外，非协作计算由内核抢占与隔离受控停止；临时与结果内存的所有权；跨域不传 Rust 对象指针 |
| IF-03 公式转换 | ui / cas | krepi 侧没有独立责任 |
| IF-04 输入 | hardware / system / ui | 输入驱动：USB HID 启动协议键盘先行，产品键盘的矩阵扫描在键盘一侧（控制器或模组，ADR-0049 决策 5），型号与去抖方式待器件选型；输入路径假设为 RP1 xHCI 上的 USB HID（直连或经一级集线器）、RP1 I²C 加 GPIO 中断或轮询，不含经 RP1 GPIO 的矩阵扫描与 BCM2712 的 DWC2，保留停止键可以走独立的 RP1 GPIO 线（[ADR-0049](../docs/decisions/0049-krepi-display-input-connections.md) 决策 5）；按下与释放的规范化事件（HID 用法码，含修饰键；IRQ 时间戳）与设备描述经输入设备服务（IF-24）交给 kosmo 的显示服务器，键位表、多层键、长按与按键重复以及投递到焦点在 kosmo；输入设备服务的配置中登记的保留停止键的长按由输入驱动识别、直通 root supervisor；取消响应 |
| IF-05 显示 | hardware / system / ui | 显示驱动：开发显示先行（QEMU 的 virtio-gpu 与 Pi 5 的 HDMI0，[ADR-0049](../docs/decisions/0049-krepi-display-input-connections.md) 决策 1），产品屏待器件选型，显示接口假设为 RP1 的 DSI 与 BCM2712 的 HDMI，不含 RP1 的 SPI 与 DPI（决策 5）；分辨率、像素格式、更新范围，经显示设备服务（IF-24）交给 kosmo 的显示服务器；模式的执行（时钟、PHY、扫描 DMA 与模式切换）在驱动，背光的机制在 krepi（电源管理服务的位置与接口由 `krepi/0.1/F01/T05` 比较），选模式、旋转与亮度的策略在 kosmo；扫描硬件做不到的旋转由 kosmo 在合成时执行（ADR-0049 决策 4） |
| IF-06 存储 | system / 应用 / ui | EL0 VFS、bundle 与 tmpfs，目录授权与真实短 I/O；持久后端各成一域：只读系统映像经块层的只读映像服务按逐文件哈希树校验，可写卷由文件系统服务以 krepi 的写时复制格式承载；写完成、原子可见与耐久分开，结果未知可查询；块驱动另域；真实介质恢复单独验收 |
| IF-07 电源 | hardware / system / mechanical | 温度与风扇策略、负载测量；电量、保存与关机、断电与再上电；按钮；kyto 翻盖的合盖与开盖事件：合盖信号由 kyto 定义，电源管理服务读入合盖信号，把合上与打开的事件交给 kosmo，并执行合盖休眠与唤醒的机制（[ADR-0041](../docs/decisions/0041-kyto-long-term-plan.md) 决策 36）；IF-07 不加 ui，kosmo 一侧的义务只写在 kosmo 目标全集（[ADR-0033](../docs/decisions/0033-kosmo-long-term-plan.md) 决策 5） |
| IF-08 电气扩展 | hardware / system | BCM2712 调试与 RP1 外设分开；PCIe/RP1 驱动与中断依赖；按选型冻结的 RP1 控制器驱动 |
| IF-09 装配 | hardware / mechanical | krepi 侧没有责任 |
| IF-10 syscall / SDK | system / 各应用 | 版本；Process、Thread 与 capability；SVC、IPC 与预算；复制页与共享页的生命周期；认证身份、转授、撤权、等待竞争与错误 |
| IF-11 应用/作业 | system / ui / 各后端 | 登记、生命周期、服务发现、版本协商、唯一终态、取消确认、停算与回收、跨服务与跨核总配额、嵌套并行额度与背压；应用描述另含显示字段（显示名、图标、入口、默认打开者、提供的区域类型与应用间调用）；登记与生命周期的机制在 krepi，启动、切换与生命周期的呈现在 kosmo 的外壳 |
| IF-12 文档/语义值 | system / cas / ui / 各应用 | 文档、问题、页与区域；Scratchpad 隔离；源、环境与设置版本；类型化变量、单位、矩阵与表格；增量依赖、纯计算缓存键与上限、版本提交 |
| IF-13 GUI 桥接（停用） | 原为 system / ui / 各应用 | 停用，编号保留不复用（[ADR-0033](../docs/decisions/0033-kosmo-long-term-plan.md)）：原约定（语义命令、分屏区域与焦点、受限绘制目标、结果与诊断、复制、关闭回收）离开 krepi 的 GUI 桥接，由 IF-23、IF-24、IF-26 与 IF-11、IF-12、IF-17 承接，逐项见 [接口清单](../docs/architecture/interfaces.md#初始接口清单)；krepi 侧余下的是应用登记与生命周期（IF-11）、文档与语义编辑（IF-12）、使用策略（IF-17）与显示和输入设备服务（IF-24）；0.2 前复核之前，0.2「文档与 GUI 桥接」「R04 交互闭环」的覆盖需求仍写 IF-13，读作本行所列的承接编号 |
| IF-14 运行时准入 | system / Python / 证明 / 绘图 | PAL 的 C ABI、GC、栈、标准流、文件、按需 TLS 与线程；产物装载、停止与隔离；PY 与 PF-C、PF-R、PF-K 必需闭环 |
| IF-15 采集/设备流 | system / hardware / 采集应用 | 设备与通道描述、采样时钟、单位与校准、丢样、断连与背压、受控输出；真实器件覆盖 CBL 2 的全部通道类别（三路模拟、两路数字、超声与光电门、pH 等化学探头，受控输出为两路逻辑电平输出；[ADR-0041](../docs/decisions/0041-kyto-long-term-plan.md) 决策 31） |
| IF-16 电脑/资源交换 | system / companion / 各应用 | 文档、库、脚本与图片版本，传输与更新权限，断连恢复，往返一致性；USB host 与 device 分开 |
| IF-17 使用策略 | system / ui / 各应用 | 文档、脚本、设备与通信限制，会话状态，统一服务授权与退出恢复；限制在服务入口执行，受限状态的可信标示（附 krepi 给出的策略摘要短码，供使用者核对）由 kosmo 显示服务器的可信核心绘制 |
| IF-18 启动与恢复 | system / 各服务 | BootInfo 与 root 授权、EL0 装载、服务依赖与 epoch、死亡与重启、幂等及结果未知、Job 与文档的恢复边界 |
| IF-19 设备与共享缓冲 | system / hardware / ui / 各后端 | MMIO 与 IRQ 白名单、DMA 与复位域、共享队列的封存、消费与归还、缓存与 TLB 以及回收屏障；扫描缓冲由显示设备服务分配并授给它的持有者，不以持有者提供的页作扫描缓冲（IF-24） |
| IF-20 性能证据 | system / ui / 各服务 / hardware / mechanical | 同核 call/reply 与往返、异步送达与完成分开；输入→Job→呈现的关联追踪（输入路由、合成提交与呈现反馈的时刻由 kosmo 的显示服务器记录）；取消各阶段；1/2/4 核；工作集、复制与锁等待；持续热与能耗及测量环境 |
| IF-21 用户态标准库/工具链 | system / cas / ui / 各应用 | Rust `std`、libc 与 libm、C++ 库与 ABI runtime；target、CPU 特性、CRT、TLS 与 sysroot；文件、线程与可靠等待语义；FFI 与汇编 ABI、所有权、OOM、浮点环境；后端分派与兼容矩阵；九项浮点要求见下表 |
| IF-22 完整兼容与桌面环境 | system / ui / proof / 各应用 | POSIX/GNU 全量版本基线；Linux syscall、ELF 与 libc ABI 及授权命名空间；进程、信号、PTY 与 shell；动态库与插件寿命；网络、TLS 与证书；Linux 桌面程序的显示兼容所需的 Linux ABI 机制（AF_UNIX 与描述符传递、共享内存与封存、授权命名空间中与显示有关的路径）；Xwayland、D-Bus 守护进程等固定版本 Linux 用户态组件的打包与许可审查是 kosmo 的需求，待 0.5 实例化确认（[0.2 前复核的输入](#02-前复核的输入kosmo-长期规划2026-11-09)）；兼容服务与 portal 在 kosmo，Qt、GTK 不作原生移植目标（[ADR-0033](../docs/decisions/0033-kosmo-long-term-plan.md)）；Lean/Lake 工具链 |
| IF-23 显示协议 | ui / 各应用 / system | 由 ui 规定，附与 Wayland 的对照表；krepi 侧提供传输与对端身份（capability、IPC 与内核随 capability 交付的发送方 badge，IF-10）与像素缓冲的共享（IF-19）；协议的对象、线格式与版本在 kosmo 中版本化 |
| IF-24 显示与输入设备服务 | system / ui | 由 system 规定，接口在 krepi 中版本化：显示设备服务提供输出枚举（写明各输出的扫描硬件能做的变换，[ADR-0049](../docs/decisions/0049-krepi-display-input-connections.md) 决策 4）、扫描缓冲的分配、原子提交、完成与 vblank 事件；输入设备服务提供规范化事件（HID 用法码、按下与释放、IRQ 时间戳、成包与丢失标记）与设备描述，配置中登记保留停止键；其余操作（扫描缓冲的映射、更新区域、面板电源、热插拔与 epoch、LED、完成事件的时间来源）是 kosmo 的需求，由 krepi 定（[0.2 前复核的输入](#02-前复核的输入kosmo-长期规划2026-11-09)）；kosmo 的显示服务器是输入设备服务唯一的持有者，也是显示设备服务的持有者，0.3 阶段门之前另加 krepi 的最小恢复客户端作为显示设备服务的第二持有者；0.2 先实现最小帧缓冲子集（单平面、固定模式、更新区域列表、完成通知、单一持有者）；分界见 [计划变更](krepi-id-migration.md#随-kosmo-显示栈定位的计划变更2026-11-09) 第 2、3 条 |
| IF-25 视图数据契约 | cas / ui / 绘图 / 几何 / 证明 | krepi 侧没有独立责任 |
| IF-26 小组件脚本接口 | system / ui / 小组件 | 规定者未定；受限画布命令、授权的变量读取、事件投递与绘制预算，受限画布宿主在 kosmo；krepi 侧是小组件脚本运行时的沙箱与脚本授权（0.5「采集、外设控制与小组件」） |

### IF-21 浮点环境的九项要求

System 侧于 ADR-0015 接受了 [CAS 协同设计](../docs/architecture/cas-system-codesign.md#binary64-浮点环境if-21) 的第 1–9 项，krepi 继续承担。第 10 项（浮点上下文的连接定理）未被接受，仍未决；连接定理建立之前，krepi 的浮点环境是 CAS 证明的可信项。

| 项 | 要求 | krepi 落点 |
| --- | --- | --- |
| 1 | binary64 加、减、乘、除、平方根与 FMA 由硬件正确舍入；EL0 用硬浮点，内核保持软浮点 | `krepi/0.1/F05/T00` |
| 2 | 每个新进程和线程以默认 FPCR 启动：最近偶舍入、FZ=0、陷阱使能全 0，FEAT_AFP 的 AH、FIZ、NEP 为 0 | `krepi/0.1/F03/T06`（内核：新进程的默认 FPCR）、`krepi/0.1/F05/T00`（SDK：EL0 读到的初始 FPCR）；0.2「线程、等待、上调与用户拷贝」「线程化运行时、熵与挂钟」（线程） |
| 3 | FPCR、FPSR 与 q0–q31 在抢占、yield、syscall/IPC、信号投递与返回、跨核迁移后保持不变 | `krepi/0.1/F03/T06`（单核进程切片：两个进程以 yield 与定时器 IRQ 交错运行，逐项比对寄存器）、`krepi/0.1/V03`（ERET 前的上下文校验）；0.2「线程、等待、上调与用户拷贝」（上调）、「线程化运行时、熵与挂钟」（线程切换）、「SMP 内核与合并镜像」（迁移）、「证明：上下文、用户拷贝与私有 VM」（保存与恢复的汇编义务）；0.4「原生 POSIX/GNU」（信号） |
| 4 | 浮点环境按线程；C11 线程继承创建者的环境，所以创建路径要重置；FFI 与插件返回前恢复；不接受加载时开启 flush-to-zero 的对象 | `krepi/0.1/F05/T00`（装载拒绝）；0.2「线程化运行时、熵与挂钟」；0.4「glibc 与动态装载」（插件） |
| 5 | 不用改变浮点代码生成的选项，CAS 路径的 C 代码用 `-ffp-contract=off`；反汇编确认 `mul_add` 为 FMADD、`sqrt` 为 FSQRT，库不提供 fma 或 sqrt 符号 | `krepi/0.1/F05/T00`（工具链与库）；`krepi/0.1/F06/T01`（在 kalyx `v0.3.0` 上反汇编检查，worker 经 binary64 标量库入口执行第 8 项的标量夹具，使可重现路径进入可执行文件） |
| 6 | 可复现路径不调用 libm，也不用库 fma | `krepi/0.1/F05/T00`；`krepi/0.1/F06/T01`（kalyx `v0.3.0` 的 X6 标量路径） |
| 7 | 目标契约记录启用的浮点特性、初始 FPCR 与精确的工具链和目标；HWCAP 如实 | `krepi/0.1/F05/T00`；0.4「glibc 与动态装载」（auxv 中的 HWCAP） |
| 8 | CAS 逐位夹具在 QEMU 与 Pi 5 分别运行，时间点是 CAS 集成时和每次改动浮点上下文处理之后 | 0.2「R04 交互闭环」；之后每个改动浮点上下文的条目重跑 |
| 9 | 无论授予多少 worker，System 不改变 worker 线程的浮点环境 | 0.2「并行作业，Python 与 Lean 首样例」 |

### 实现中发现的需求

DR01–DR48 是 System 实现过程中才发现或扩张的技术需求，来源是 ADR-0001–0016、旧树的历史记录与状态页发现登记。“发现”列取自复核报告，描述旧树；“后果”列是 krepi 必须满足的要求；“复核判定”是报告对旧计划的判定（覆盖、部分、错位、缺失；已解决指已在旧树完成的任务里处理），krepi 中的落点见覆盖矩阵。

#### 内核与内存

| 编号 | 发现 | 后果 | 复核判定 |
| --- | --- | --- | --- |
| DR01 | 没有常驻系统：EL0 服务只在串口单字节触发的诊断控制器剧本里运行；默认镜像带着可由串口触发的自测和故意故障探针 | 默认镜像冷启动不读串口进入常驻 root；发布 profile 不含诊断与故障探针，由 ELF 符号检查确认；串口触发的诊断控制器不搬运 | 覆盖 |
| DR02 | 演示级固定容量：`Manager<4,160>`、`ObjectPool<8,16>`、每进程 32 KiB 堆、512 KiB 映像窗口、启动包 ≤1 MiB；Pi 5 设备窗口表只有 10 项而实际需要 11 项 | 容量与配额在启动时由配置确定（默认不少于 64 个进程、256 个线程），不写进类型参数；VM 提交上限不低于 1 MiB；映像窗口与启动包上限按 R03 资源画像确定 | 覆盖 |
| DR03 | 真实运行时需要的通用 EL1 机制缺失：线程创建、join、exit_group；futex 式等待与 wait set；受权 VM；上调与线程中断；单一分派表与每进程句柄表；分块 usercopy（原来只有 64 字节）与 PAN | 内核机制按已知消费者需要的全部语义交付，包括跨核语义；消费者任务不承接提供方的机制 | 部分 |
| DR04 | 栈：链接 FDT 解析后 16 KiB 启动栈溢出（改为 64 KiB）；内联后直接调用链达 67,760 字节；每次验收都记“最坏界 NOT_PROVEN” | 每类 EL1 入口有栈上界报告、链接期断言与每 CPU 应急栈；栈最坏界登记为时间与进展义务，证明之前保持 OPEN | 覆盖 |
| DR05 | 缓存维护假定映像不超过 2 MiB，2.06 MiB 的存储映像因此无法启动 | 缓存维护与装载不假定映像大小；大映像从只读系统映像装载，不依赖可写文件系统 | 错位 |
| DR06 | 按规范回放 activate、activate_on 时发现真实生产缺陷：owner 缺失或越界时 panic、接受错误的 owner key、非法 CPU 下标 panic、P=0 的池 panic | 这四类输入成为重写后对象核心的测试向量与源码变异；对应规格进入对象核心证明目标 | 已解决，证明待做 |
| DR07 | 用满 8 GiB 需要块映射与内核直接映射，只调大 128 MiB 常量不够 | 搬运块映射与内核直接映射，在 krepi 镜像上重新验收 | 已解决 |

#### Pi 5、RP1、固件与实验台

| 编号 | 发现 | 后果 | 复核判定 |
| --- | --- | --- | --- |
| DR08 | Pi 5 启动契约与 QEMU 不同：固件在 EL2 进入、MMU 与缓存关闭、映像加载在 0x80000、DTB 地址由固件经寄存器传入（旧树按 0x200000 写死）；UART10 必须保留固件的分频 | Pi 5 入口按固件契约实现 EL2→EL1 与装载地址，DTB 地址取固件传入的寄存器值，UART10 保留固件分频 | 已解决 |
| DR09 | DTB 意外：334 个符号属性和 32 字符的厂商名超出解析上限；固件树带动态 `linux,cma` 保留区；上游 RAM 节点是 640 MiB 占位，真实为 3 个 bank 共 8 GiB、中间有 4 MiB 空洞 | FDT 解析上限按 Pi 5 实际 DTB 确定，接受动态保留区，内存范围取实际 bank；不可信 DTB 的有界解析进入证明目标 | 已解决 |
| DR10 | BCM2712 用 GIC-400 而不是 GICv3；INTID30 的 Group1 路由只能由固件配置 | 中断控制器按 GIC-400 实现；INTID30 的 Group1 路由作为固件前提写明 | 已解决 |
| DR11 | cache-on 下入口代码只失效自身映像范围，依赖一个未证明的固件一致性约定 | 固件一致性约定写进声明 profile 的可信基清单 | 缺失 |
| DR12 | PCIe/RP1 bring-up：根内 SW_INIT 读出 0xdeaddead，须改用独立复位控制器；需要 RESCAL、54 MHz PHY、AXI 勘误控制与 Gen2 x4 训练；Cortex-A76 勘误从未审查 | PCIe/RP1 链路按独立复位控制器、RESCAL、PHY 与 Gen2 x4 训练搬运；Cortex-A76 勘误表逐项审查 | 部分 |
| DR13 | 固件在关闭的桥窗口和 BAR 里留下任意地址；EL0 改为先建立零 BAR、窗口关闭的交接基线 | EL0 交接从零 BAR、窗口关闭的基线开始；bus master 与入站窗口按设备授权 | 覆盖 |
| DR14 | RP1 中断：INT_STAT 要按各向量的 ENABLE 位屏蔽；共享 INTA 线上还有不归系统使用的以太网中断源 | 共享 INTA 按 ENABLE 位屏蔽后解复用，只投递给已授权子设备；首个中断配置（INTA 或 MSI-X）由负责人决定 | 覆盖 |
| DR15 | 只看串口输出分不清准入拒绝和驱动故障 | 故障符号化到文件与行号 | 覆盖 |
| DR16 | 网络启动要求把 EEPROM 从 2026-05-11 升到 2026-09-25（BL31 v2.6-240 → -241），此前的实机 PASS 都绑定旧固件；GATEWAY 设置曾破坏 TFTP | EEPROM、BL31 与固件版本写进登记表；每份 Pi 5 收据引用登记表的一行，升级即触发复验（护栏 7） | 部分 |
| DR17 | 实验台问题：调试探针与 USB 串口适配器混用；沙箱拒绝串口访问；早期固件日志截断；继电器只回 COMMAND_SENT，没有触点或电压回读；TFTP 服务没起时固件静默回退到 SD 卡；macOS 拒绝原始盘写；USB 读卡器读不到 SD CID | HIL 独立确认上电与网络启动确实生效，不靠目视；实验台配置写进登记表；SD 卡写入与识别的问题随存储工作处理 | 部分 |
| DR18 | Pi 5 的 PSCI 用 SMC，QEMU 用 HVC；MPIDR 亲和值是 0/0x100/0x200/0x300，不是连续的 Aff0；次核首次共享读之前必须装好 WBWA 内共享页表 | 次核启动按平台选择 PSCI 调用方式，CPU 编号取实际 MPIDR 亲和值，次核首次共享读之前装好页表 | 覆盖 |
| DR19 | SMP 镜像只用独占对原子，没有 LSE；CPU0 轮询 UART，没有接收中断 | 原子后端与 UART 接收路径在合并镜像中写明并验收；原子与屏障的证明以所选并发后端为前提 | 覆盖 |
| DR20 | SMP 与 RP1、SD、VirtIO 设备 profile 编译期互斥：四核镜像没有风扇控制，裸机没有自动温控 | 单镜像原则（护栏 5）：SMP 与设备路径在同一镜像，需要时先做窄切片（设备 IRQ 只路由到 CPU0、驱动线程绑核）；四核镜像带最小温控切片 | 错位 |

#### 存储与 DMA

| 编号 | 发现 | 后果 | 复核判定 |
| --- | --- | --- | --- |
| DR21 | SD 写入只在卡的写缓存不存在或已关闭时可靠（没有 CMD49 flush）；只能 PIO（3.3 V、1 bit、25 MHz）；写入限定在登记的 64 MiB 窗口 | 存储架构决定写入方式与 flush 语义；SDHCI 改用 ADMA2 并经 DMA 授权；可写文件系统验收前，写入限于登记区间 | 覆盖（纲要） |
| DR22 | QEMU VirtIO 的一致性说明不了 Pi 5 DMA；没有经验证的 IOMMU 等价约束时，DMA 驱动留在可信基 | 设备信任模型写明无 IOMMU 时的 DMA 规则；DMA 驱动列入可信基清单，直到有经验证的约束 | 覆盖 |
| DR23 | 更新恢复的边界：CRC 不是认证；A/B 只能在预先批准的映像间选择；FAT32 只是介质原型，正式文件系统与盘上格式还没选 | 完整性策略区分校验与认证；包与更新签名、防回滚；正式文件系统与盘上格式经存储架构决定 | 覆盖（纲要） |

#### 多核

| 编号 | 发现 | 后果 | 复核判定 |
| --- | --- | --- | --- |
| DR24 | 清单不等于准入：186 个文件、911 处 unsafe 或汇编站点都标为 `parallel_admission=DENIED`；GIC SGI 测试只数屏障，测不出乱序 | 并行准入以证明或冻结的 litmus 证据为准，清单只是分母；状态与 unsafe 清单由工具生成并经 CI 校验；Pi 5 四核运行 litmus 计数 | 覆盖 |
| DR25 | `smp::Retirement` 在 `src/smp` 之外没有生产调用者 | 跨核回收接入生产回收路径，所有持有者确认后才复用 | 覆盖 |

#### 运行时、libc 与工具链

| 编号 | 发现 | 后果 | 复核判定 |
| --- | --- | --- | --- |
| DR26 | newlib libm：compiler-builtins 的弱符号悄悄提供了数学入口；上游重复的 `frexpl` 成员打断全量链接，只好强制装入 17 个强符号对象 | newlib 配方显式链接所需数学对象，不靠弱符号兜底；IF-21 第 5 项的符号检查覆盖 | 覆盖 |
| DR27 | CRT 的 16 KiB break 上限引发真实的 C++ `bad_alloc`；C++ sysroot 重建因调试路径不同而不一致，需要 debug-prefix-map 才能逐字节相同 | CRT 堆不设固定 break 上限；sysroot 从固定源码重建逐字节一致 | 覆盖 |
| DR28 | 主机工具链：Rust 的 LLVM 23 thin-LTO 对象 Apple LLVM 17 读不了；继承了过期的 SDKROOT；仓库跟随浮动的 stable，工具链声明前后不一 | 固定精确工具链版本，检查核对实际版本，不依赖继承的环境 | 部分 |
| DR29 | 许可要按制品绑定：Rust sysroot 漏了 `core` 的 `unicode_data` 需要的 Unicode-3.0 声明 | 每个制品附自己的许可声明，按制品核对 | 覆盖 |
| DR30 | glibc 移植：NPTL 有 31 处 syscall 调用、涉及 13 种 syscall（futex、tgkill、rt_sigprocmask、set_robust_list、sched_setaffinity 等），都要原生原语；58 个通用头文件中 24 个要替换；stat 缺 statx 回退字段，statvfs 的 `f_fsid` 与 CPython 的预期不符，LP64 的 rlimit 无穷值不一致 | glibc 之前先交付 NPTL 需要的原生原语，每种 syscall 有原生实现或确定的失败行为；头文件替换与 stat、statvfs、rlimit 差异在 glibc 工作中逐项处理 | 部分 |
| DR31 | CPython 的 `.frozen` 默认路径宏不限制运行时导入，cwd、环境变量和脚本目录仍会加入搜索路径；授权边界只能由 PAL 执行 | CPython 的导入授权由 PAL 执行，不依赖路径宏 | 覆盖 |
| DR32 | Go：即使 `CGO_ENABLED=0` 也需要 OS 线程、原子的比较后睡眠、信号安全点和 VM reserve/commit/decommit；内核抢占不是 GC 安全点；GOMAXPROCS 不是配额 | Go 端口之前交付 OS 线程、比较后睡眠、上调与 VM 对象；GC 安全点由运行时实现，GOMAXPROCS 不当作配额 | 覆盖 |
| DR33 | IF-21 浮点环境第 1–9 项；第 10 项（浮点上下文的连接定理）未被接受 | 第 1–9 项按上表落点验收；第 10 项保持未决 | 部分 |

#### 形式化工具

| 编号 | 发现 | 后果 | 复核判定 |
| --- | --- | --- | --- |
| DR34 | Aeneas 拒绝的写法：带高阶或晚绑定生命周期的函数项（如 `Option::is_some`）、`Iterator::any` 与 `flatten`、未限定的闭包、生命周期停止路径上的借用合并；Lean 侧还有全局实例名冲突，且不支持私有枚举 | 进入证明目标的代码使用可证明 Rust 子集，写法清单与处理方式写进编码规范（护栏 6） | 部分 |
| DR35 | LNSym 解码不了 13 处 DAIF、acquire/release 与独占指令；Aeneas 把原子和内联汇编留作外部公理 | 原子、屏障与系统指令的证明需要能表达它们的后端；选型之前这些站点登记为 OPEN | 覆盖 |
| DR36 | object-waits 目标超出 10,800 秒预算，在第 10,801 秒被终止 | 每个证明目标登记时间预算，超预算即拒绝；复用以输入摘要为键，发布候选全量重跑 | 覆盖 |
| DR37 | 功能准入本身受阻：1,254 处基线差异（1,066 个新增、188 个修改的生产文件）、14 个过期的语义审阅输入、`scope_admissions` 返回空表 | krepi 的注册表从空开始，不迁移旧树的准入基线；无证明的函数逐项登记承接者（登记在 `verification/open.json`，`legacy.json` 按设计为空，ADR-0018） | 覆盖 |
| DR38 | 已登记证明约覆盖 0.5% 的特权代码；`capabilities/authorities.rs`、`notifications.rs`、`publication.rs`、`memory/reservation.rs` 不在任何 V 任务行里 | 每个特权入口与特权可达函数归属一个证明目标或标为 OPEN；未登记的 unsafe 站点被检查拒绝 | 部分 |
| DR39 | 门资格只依赖一台 Darwin/arm64 主机；70 次 xcrun 缓存写拒绝使严格的输入稳定性检查失败；没有第二台合格主机 | 工具支持的宿主平台写进文档：CI 为 GitHub 托管的 linux-aarch64 runner，本地迭代为 darwin-arm64（ADR-0018）；第二宿主平台资格单独登记 | 部分 |
| DR40 | CAS 走同一条 Lean + Charon/Aeneas 路线，工具再资格两边共享；CAS 的门结果复用是旧计划目标复用的模板 | CAS 项目冻结后，kalyx 用 krepi 的工具与资格用例，不另做两边对照（ADR-0024）：kalyx 在固定的 krepi 提交上照抄，0.3 起每版实例化时同步一次，版本内不再同步（OD-C01 取照抄，[ADR-0028](../docs/decisions/0028-kalyx-0.2-instantiation.md)）；证明对象与收据各自保存 | 覆盖 |

#### 测试设施

| 编号 | 发现 | 后果 | 复核判定 |
| --- | --- | --- | --- |
| DR41 | 工具语料：495 个 Python 文件、103,194 行，含 45 个记录校验器；校验器流式读取 49 个固定归档（约 950 MB tar.gz 与 230 MB tar.xz）和 474 个 crate；Rust std 没有 gzip、xz、bzip2、zip、TOML、Python AST、termios 支持，只能入库纯 Rust 依赖 | krepi 的工具与测试从第一天只用 Rust；旧树的 Python 工具不搬运（ADR-0017 决策 13） | 覆盖 |
| DR42 | `cargo xtask check` 从不运行 check-formal 与 check-feature；只有 test_feature_gate 读 `features.json`，而 `--skip-python` 会跳过它 | 证明门是 `cargo xtask check` 与 CI 的必经步骤 | 覆盖 |
| DR43 | required 目标 wait-core 消费 `tests/qemu_waits.py`，feature 门调用计划删除的 Python QEMU 代码；删除之前必须先迁移门 | 门的输入只含 krepi 仓库内的 Rust 代码与数据，检查拒绝 Python 输入 | 覆盖 |
| DR44 | 构建读取 Git 忽略的输入：固定的 cmake 4.1.3 与 ninja wheel 只在 `work/` 下，另有 70 GB 的诊断目录 | 构建不读取 Git 忽略的输入；干净克隆上检查通过；内核镜像可复现 | 覆盖 |
| DR45 | 与时间相关的覆盖：固定 icount 的 QEMU 不覆盖抢占与 SvcPause 的交错；多线程 TCG 跑得比 10 ms 的 IRQ 窗口快；固定时间片和自旋次数随 CPU 速度变化（Pi 5 上 IPC 失败，时间片从 10 ms 缩到 100 µs） | 测试与时间无关：不依赖 CPU 速度或固定 icount，时间片、超时与自旋上限按平台参数化（护栏 8） | 部分 |
| DR46 | 仍未解释的失败：multi-4-1 组取消在 30 秒超时（根因未定）；5 次启动中 1 次出现 `settle_budgets(..).unwrap()` panic（DS-16）；LLVM 符号化超时；M01 宿主时间模式 | 未解释的失败登记在已知失败台账；在 krepi 重写的代码上复现或排除，并有根因记录 | 部分 |
| DR47 | 性能证据：E03 的 8 次 A/A 与 8 次 A/B 冷启动全部 INCONCLUSIVE，被 50 ms 控制器周期主导；没有 PERF-01 基线 | 先测同一实现的自然波动，再定阈值；测量不被控制器周期主导；PERF-01 基线之后才设版本化预算 | 部分 |
| DR48 | 板级套件的 Rust 版本记录了与 Python 版本的 50 处行为差异，其中 13 处未测、24 处只测了一部分 | 搬运运行器与串口模块时，涉及的行为差异逐项有测试固定 krepi 的行为 | 覆盖 |

## 阶段 0.2–0.5 的目标内容

各阶段的内容取自复核报告第 4 节的里程碑明细，报告的阶段号整体减 0.1（报告的 0.3 即本文的 0.2，依此类推）。报告第 4 节的 0.2 阶段对应 krepi 0.1，以 [0.1 阶段计划](krepi-0.1.md) 为准。每个阶段先做条目中列出的决策与工程前提，再做建造；每个机制在单核版本之后，在同一阶段内完成跨核版本。下文表格中的“承接的旧任务”列出全部去向为该条目的旧任务行。

### 0.1 承接的旧任务

下表列出由 0.1 任务承接的旧任务行。“依据”一列写 0.1 计划交付物中的承接标注与承接的内容；2026-11-03 计划变更改接的行写“计划变更”，逐项见 [旧编号对照](krepi-id-migration.md#01-计划变更2026-11-03)。

| 0.1 任务 | 承接的旧任务 | 依据 | 余下部分的去向 |
| --- | --- | --- | --- |
| `krepi/0.1/F00/T01` | `system/M17/T03` | 0.1 计划标注（D1、D2、D4） | D3 的两个可复现内核镜像与 D5 的版本核对：0.3「证明：二进制对应与发布声明」 |
| `krepi/0.1/F00/T01` | `system/M17/T07` | 0.1 计划标注：krepi 的构建按 `krepi/0.1/F00/T01` 用 Cargo 与 `cargo xtask`（OD-K02 的默认做法），旧树的 Python 构建链按 ADR-0017 决策 13 退役，不再需要该决策 | — |
| `krepi/0.1/F00/T02` | `system/M17/T00` | 0.1 计划标注；计划变更：runner 改为 GitHub 托管 runner，不用自托管 runner（ADR-0018） | — |
| `krepi/0.1/F00/T04` | `system/M17/T02` | 0.1 计划标注；计划变更：HIL 在负责人 Mac 上本地运行，实例配置与收据存私有实例库 `casxi-lab/ktema`（库名按 ADR-0036 决策 6）；拆分（ADR-0036 决策 7）：本任务承接版本登记表、HIL 回归清单、ktema 中 krepi 一侧的脚本与配置（拉取、绑定与收据核对、夜间定时），以及以固定提交的 kyto HIL 工具在 Pi 5 上的运行（自检镜像冷启动与夜间运行） | HIL 命令与运行流程（继电器上电与独立确认、TFTP 发布、网络启动核对、串口采集、断电与收据写出）：kyto 0.1「HIL 首版」（`kyto/0.1/H00`），跨项目，见 [跨项目条目](#跨项目条目) 的 kyto「HIL 工具与实验台」 |
| `krepi/0.1/F00/T05` | `system/M17/T06` | 0.1 计划标注 | — |
| `krepi/0.1/F01/T00` | `system/M18/T01` | 0.1 计划标注（规格部分） | 受信 EL0 密钥服务及其能力契约：0.3「安全生命周期」（[ADR-0020](../docs/decisions/0020-krepi-threat-model-integrity.md)） |
| `krepi/0.1/F01/T02`、`krepi/0.1/F01/T07` | `system/M10/T05` | 0.1 计划标注；计划变更：选型提案与 ADR 在 `krepi/0.1/F01/T02`，机器可读冻结清单拆到 `krepi/0.1/F01/T07` | — |
| `krepi/0.1/F02/T02` | `system/M04/T07` | 0.1 计划标注 | — |
| `krepi/0.1/F03/T00` | `system/M15/T01` | 0.1 计划标注（容量与配额部分） | ASID 代次翻转：0.2「线程、等待、上调与用户拷贝」 |
| `krepi/0.1/F03/T01` | `system/M15/T10` | 0.1 计划标注：每进程一张 capability 表 | — |
| `krepi/0.1/F04/T00` | `system/M15/T08` | 0.1 计划标注 | — |
| `krepi/0.1/F04/T01` | `system/M15/T00` | 0.1 计划标注 | — |
| `krepi/0.1/F04/T02` | `system/M15/T09` | 0.1 计划标注 | — |
| `krepi/0.1/F04/T03` | `system/M15/T03` | 0.1 计划标注（单线程部分） | 两个线程交错操作同一区域与多线程 VM：0.2「内存对象 v2」 |
| `krepi/0.1/F04/T04` | `system/M15/T06` | 0.1 计划标注 | — |
| `krepi/0.1/F04/T09` | `system/M15/T05` | 计划变更：EL1 栈上界与每 CPU 应急栈从 `krepi/0.1/F04/T04` 拆到本任务；调用图工具待 OD-K08 | — |
| `krepi/0.1/F04/T04`、`krepi/0.1/F04/T09` | `system/M17/T08` | 0.1 计划标注；计划变更：ELF 检查在 `krepi/0.1/F04/T04`，内核栈检查在 `krepi/0.1/F04/T09` | unsafe 与 kernel-state 清单检查：0.2「SMP 内核与合并镜像」 |
| `krepi/0.1/F05/T00` | `system/M07/T01`、`system/M07/T05` | 0.1 计划标注 | — |
| `krepi/0.1/F05/T01` | `system/M07/T02` | 0.1 计划标注 | — |
| `krepi/0.1/F06/T00` | `system/M09/T01` | 0.1 计划标注 | — |
| `krepi/0.1/F06/T01` | `system/M09/T04` | 0.1 计划标注；计划变更：锁定 kalyx `v0.3.0`，按其 D1 重做 `krepi/0.1/F04/T07` D1 的测量（KD-33 取 (b)，ADR-0024） | — |
| `krepi/0.1/V00/T00` | `system/V00/T02`、`system/V07/T00` | 0.1 计划标注：封存运行镜像与资格回归取代旧树的 bootstrap 收据与封存安装；`system/V07/T00` 的阻断清单是 `krepi/0.1/F01/T06` 的输入 | — |
| `krepi/0.1/V00/T09` | `system/V07/T02` | 计划变更：覆盖棘轮取代旧树的准入基线迁移；`legacy.json` 按设计为空，未证生产函数登记在 `open.json` | — |
| `krepi/0.1/V00/T09` | `system/V04/T05` | 计划变更：`open.json` 中 `unsafe` 条目的字段（承接者与“是否读写已验证状态”）取代旧清单的文件级义务字段；旧清单文件不迁移 | 拒绝未登记站点的检查：0.2「证明：启动、板级汇编与 unsafe 站点」 |
| `krepi/0.1/V00/T04` | `system/V04/T04` | 0.1 计划标注（profile 部分） | 由调用图生成的特权可达函数清单与拒绝未归属函数的元数据检查：0.3「证明：二进制对应与发布声明」 |
| `krepi/0.1/V00/T05` | `system/V07/T03`、`system/V07/T05` | 0.1 计划标注；计划变更：门在 GitHub 托管 runner 上按目标分片，经 `formal merge` 合并出结论 | — |
| `krepi/0.1/V00/T06` | `system/V07/T04` | 计划变更：目标时间预算（每条命令的时限在 `krepi/0.1/V00/T00`）；只写影子结果库推迟到 0.2 | 开启以输入摘要为键的复用读取与发布候选全量重跑规则：0.2「证明门的预算、复用与进展登记」 |
| `krepi/0.1/V01/T01` | `system/V02/T01`、`system/V02/T06` | 计划变更：页表逻辑（描述符、权限与 W^X、地址算术）与不可信 DTB 的有界解析，规格在 `krepi/0.1/V01/T00`，精化在本任务 | `system/V02/T01` 的 ASID 代次：0.2「证明：上下文、用户拷贝与私有 VM」 |
| `krepi/0.1/V02/T01` | `system/V00/T05`、`system/V07/T01` | 计划变更：对象表的池不变量在重写后的对象表上证明，规格在 `krepi/0.1/V02/T00`；SYS-ACT-001 的四类缺陷（DR06）进入变异表 | — |
| `krepi/0.1/V02/T01`、`krepi/0.1/V09/T01` | `system/V00/T27` | 计划变更：代次在对象表上证明；endpoint、notification 与子进程的创建在 `krepi/0.1/V09` 证明 | 线程创建：0.2「证明：对象生命周期、等待与顺序组合」 |
| `krepi/0.1/V03/T01` | `system/V02/T02` | 计划变更：ERET 前上下文校验（`validate`）的规格与精化 | 上下文布局、保存与恢复的汇编契约：0.2「证明：上下文、用户拷贝与私有 VM」 |
| `krepi/0.1/V04/T01`、`krepi/0.1/V06/T02` | `system/V01/T04` | 计划变更：调度预算账本在 `krepi/0.1/V04` 证明，转借期间预算总额不变由组合定理证明 | 预算作用域与其余借贷精化：0.2「证明：对象生命周期、等待与顺序组合」 |
| `krepi/0.1/V05/T01` | `system/V01/T00`、`system/V01/T01` | 计划变更：capability 的解析、衰减、撤权与转授在重写后的组件上证明，规格在 `krepi/0.1/V05/T00` | — |
| `krepi/0.1/V06/T01` | `system/V01/T03` | 计划变更：IPC 的 call/receive/reply 与转授结果，规格在 `krepi/0.1/V06/T00` | — |
| `krepi/0.1/V07/T01` | `system/V00/T04`、`system/V01/T02` | 计划变更：对象等待与共享等待的语义，规格在 `krepi/0.1/V07/T00` | — |
| `krepi/0.1/V08/T01` | `system/V02/T05`、`system/V02/T13` | 计划变更：SVC 分派与装载复验，规格在 `krepi/0.1/V08/T00` | — |
| `krepi/0.1/V10/T01` | `system/V02/T07` | 计划变更：单线程 VM 的五种操作与两阶段撤权，规格在 `krepi/0.1/V10/T00` | 多线程进程的 VM：0.2「证明：上下文、用户拷贝与私有 VM」 |
| `krepi/0.1/V11/T01` | `system/V00/T28` | 计划变更：进程生命周期状态机（exit、强杀、故障终止、reap 与死亡通知），规格在 `krepi/0.1/V11/T00` | 跨对象的终止、静止与回收：0.2「证明：对象生命周期、等待与顺序组合」 |

0.1 还部分覆盖四个旧任务，它们整体进入后续条目：`system/M15/T11` 的 wait set 基础在 `krepi/0.1/F03/T03`，`system/M16/T07` 的 RP1 INTA 解复用在 `krepi/0.1/F02/T03`，`system/M18/T00` 的后端选型（原 OD-24）在 `krepi/0.1/F01/T03`（[ADR-0035](../docs/decisions/0035-krepi-storage-boot-device-trust.md) 选定 krepi 的写时复制格式），`system/V01/T07` 的通知语义写进 `krepi/0.1/V07/T00` 的规格。

### 随重新立项取消的旧任务

| 旧任务 | 理由 |
| --- | --- |
| `system/M20/T05`、`system/M20/T06`、`system/M20/T07`、`system/M20/T08` | 测试体系 Rust 化的剩余任务。krepi 的工具与测试从第一天只用 Rust，旧树的 Python 工具不搬运；旧树冻结，不再删改其中的 Python（ADR-0017 决策 7、决策 13） |
| `system/M07/T00`、`system/M14/T00` | 工具链与引擎的审计登记簿。ADR-0013 决策 6 的生态审计暂停随之取消；审计记录留在旧树，实现任务开工时按需查阅，只产出 KNOWN、HANDOFF、UNKNOWN 记录（ADR-0017 决策 7、TS-12） |

### 0.2 通用机制、多核与交互设备

- **主题**：通用内核机制按消费者需要的全部语义做全；多核与设备进入同一镜像；交互设备与 R04 闭环。对应跨项目阶段 R04。
- **阶段门**：R04 System 侧收据；QEMU 4 vCPU 与 Pi 5 四核合并镜像冻结回归；Python 与 Lean 首个样例在 Pi 5 运行。
- **来自 0.1 的决策前提**：`krepi/0.1/F01/T00`（VM 对象的执行权，[ADR-0020](../docs/decisions/0020-krepi-threat-model-integrity.md)）、`krepi/0.1/F01/T01`（对象、ABI、VM 与内核执行模型）、`krepi/0.1/F01/T02`（futex 身份与上调语义，[ADR-0034](../docs/decisions/0034-krepi-process-posix-linux-baseline.md)：私有键随 VM 区域的槽与代次（内核直接安装的映射随其记录），共享键随 VM 对象；用户 fault handler 与异步上调经每线程登记的上调区）、`krepi/0.1/F01/T03`（设备信任模型，[ADR-0035](../docs/decisions/0035-krepi-storage-boot-device-trust.md)：MMIO 按页映射，IRQ 经通知位与 epoch，内核 DMA 授权对象；做 DMA 的驱动与固件 mailbox 服务整个进程在 EL0 可信基；扫描缓冲是显示设备服务的 DMA 缓冲）、`krepi/0.1/F01/T04`（显示与输入栈中 krepi 一侧的部分，[ADR-0049](../docs/decisions/0049-krepi-display-input-connections.md)：开发显示为 QEMU 的 virtio-gpu 与 Pi 5 的 HDMI0；显示按引擎、输入按主机控制器、HID 设备、I²C 键盘与 GPIO 按键分进程；CPU 软件渲染；扫描硬件做不到的旋转在 kosmo 的合成）、`krepi/0.1/F01/T06`（SMP 设计规则、可证明子集与可证明设计规则）。
- **承接 0.1 的 OPEN**：0.1 登记的 OPEN 义务一律由本阶段的条目承接，不再推迟；承接它们的条目在“承接的旧任务”列写明“0.1 的 OPEN 登记”。

| 条目 | 内容 | 覆盖需求 | 承接的旧任务 | 前提与待决定 | 状态 |
| --- | --- | --- | --- | --- | --- |
| 线程、等待、上调与用户拷贝 | 线程 create、start、exit、join 与 exit_group，用户栈槽复用，线程创建不分配内核栈；私有与共享 futex 与 PI 策略（共享与 PI futex 在旧计划中放在 POSIX 任务里，此处归回内核）；在 0.1 wait set 基础上加入 futex 源；用户 fault handler、异步上调与线程中断，投递与返回逐位保存上下文，线程中断与上调的投递和返回以取消或完成等待记录实现；分块 copyin/copyout（缺页时按契约失败，或登记等待后从头重新执行）、有上限的字符串与 iovec 拷贝，EL1 启用 PAN；ASID 代次翻转；Job worker 在一次求值中途响应取消的协作机制（IF-02，`krepi/0.1/F06/T00` 只在两次求值之间检查取消）。跨核版本在「SMP 内核与合并镜像」 | CAP-22、IF-02（求值中途的协作取消）、IF-10、IF-21 第 2–4 项、DR03、DR32 | `system/M15/T02`、`system/M15/T04`、`system/M15/T11`、`system/M15/T12`；余下部分：`system/M15/T01`（ASID 代次翻转） | `krepi/0.1/F01/T01` 的 [ADR-0021](../docs/decisions/0021-krepi-object-abi-vm-execution.md)（执行模型 (a)）；`krepi/0.1/F01/T02` 的 [ADR-0034](../docs/decisions/0034-krepi-process-posix-linux-baseline.md)（futex 身份：私有键为地址空间、VM 区域的槽与代次及区内偏移，装载建立的 RW 段与栈页等内核直接安装的映射取该映射的记录，共享键为 VM 对象及对象内偏移，区域 release 完成时以固定错误完成其上的等待，VM 区域表的槽随之加代次；上调语义：用户 fault handler 与异步上调经每线程登记的上调区，线程中断只完成等待记录或置挂起位）；`krepi/0.1/F03/T03` 的 wait set 基础 | 未实例化 |
| 内存对象 v2 | COW 与地址空间复制；共享 VM 对象（MAP_SHARED 的内核机制）；文件后备对象与 EL0 pager 协议；多线程进程的 VM 操作；VM 对象的执行权与加执行权的操作（映射为可执行要求执行权，加执行权要持可执行内存 capability，加上的执行权记作它的派生，[ADR-0020](../docs/decisions/0020-krepi-threat-model-integrity.md)）。旧计划把 COW、fork、文件映射与 MAP_SHARED 的内核部分写在 `system/M10/T00`、`system/M10/T06` 的范围里，此处归回内核，这两个旧任务本身进 0.4「原生 POSIX/GNU」 | CAP-22（POSIX、Go 与 CPython 的前提）、IF-10、DR03 | 余下部分：`system/M15/T03`（多线程部分） | `krepi/0.1/F01/T01` 的 VM 对象模型，即 [ADR-0021](../docs/decisions/0021-krepi-object-abi-vm-execution.md) 的 V1：内核 VM 对象与地址空间区域、链深有界的 COW 子对象、经 EL0 pager 端口的 pager 后备对象 | 未实例化 |
| SMP 内核与合并镜像 | 通用 SMP 调度；跨核 IPC、等待、futex 与上调；带确认的 TLB shootdown 与回收，生产回收路径接入跨核退休；跨核容量与 ASID；SMP 与 UART、SD、RP1、VirtIO 设备路径在同一镜像（首个配置：设备 IRQ 只路由到 CPU0，驱动线程绑核）；Pi 5 四核启动与回归，含最小温控切片（SoC 温度与 RP1 PWM 风扇）；Pi 5 四核 litmus 计数；冻结回归清单的 QEMU 入口接入 CI（单镜像下不再有 feature 组合矩阵）；状态与 unsafe 清单由工具生成并经 CI 校验 | CAP-23、IF-01（次核）、IF-21 第 3 项、DR18、DR19、DR20、DR24、DR25、DR45 | `system/M08/T01`、`system/M08/T02`、`system/M08/T03`、`system/M08/T04`、`system/M08/T07`、`system/M08/T08`、`system/M15/T13`、`system/M16/T02`、`system/M17/T01`；余下部分：`system/M17/T08`（unsafe 与 kernel-state 清单检查） | `krepi/0.1/F01/T01` 的执行模型与状态分类（跨核唤醒与迁移，[ADR-0021](../docs/decisions/0021-krepi-object-abi-vm-execution.md)）；`krepi/0.1/F01/T06`；温控采样周期与过热阈值动作表的负责人 ADR（kyto 0.2「电源原型与测量」的裸板热记录可作该 ADR 的输入，不作 krepi 的证据，护栏 4） | 未实例化 |
| CM5 板级支持 | kyto 首个产品的两个形态族（横握手持直板与翻盖小本，简称横握、翻盖；横握领先一版）的首版整机样机都用 Raspberry Pi Compute Module 5（CM5）加 kyto 自研载板，载板的核心电路块两族共用、每族一块主板（[ADR-0039](../docs/decisions/0039-kyto-form-families-and-cm5-platform.md)；CM5 的板级事实与出处见 [硬件平台契约](../docs/architecture/hardware-platform.md#cm5)）。本条目在开发板 CM5 加官方 CM5 IO Board 上做启动与冻结回归的子集（kyto 0.2 另交起步载板，即只含两族共用核心块、不按外形的 CM5 载板，它是共用核心的参考实现，可作本条目的另一块真实载板，用不用、用于哪些子集由 0.2 实例化定；用作 HIL 证据时同 CM5 IO Board 的条件（它的板型已交付、实验台已登记），登记行产品线标“开发板”；它的 DTB 进 CM5 产品镜像还是只进测试镜像，由 0.2 实例化定，[ADR-0041](../docs/decisions/0041-kyto-long-term-plan.md) 决策 16），子集至少含：冷启动到常驻 root；冻结回归清单中不写存储介质、不依赖产品外设的各项（单核与四核，四核带温控切片）；RP1 xHCI 上的 HID 启动协议键盘。不含 eMMC 写入（0.3）、DWC2、无线与以太网（0.4），其余由 0.2 实例化定。与 Pi 5 相同的 BCM2712 与 RP1 部分沿用 Pi 5 的板级支持（PSCI、MPIDR 亲和值、GIC-400、计时器）；调试 UART 同为 BCM2712 的 UART10，但在 CM5 上不经板对板连接器引出（引出方式见本行“前提与待决定”），UART10 的入口契约（保留固件的分频，DR08）按 CM5 复核；固件入口与 SoC 步进的差异逐项核对；板级设备树按载板，CM5 IO Board 取 Raspberry Pi 内核树中的上游板级源文件（带 eMMC 的型号为 `bcm2712-rpi-cm5-cm5io.dts`，Lite 为 `bcm2712-rpi-cm5l-cm5io.dts`），kyto 载板的板级源文件按 kyto 的引脚分配表写成两族共用的核心部分加每族一份 overlay（overlay 只写按族的接法，如屏幕与键盘；翻盖一族的 overlay 随「翻盖整机的接入与验收」，翻盖主板 v1 在 kyto 0.4）；产品镜像：一个 CM5 产品镜像覆盖 CM5 IO Board 与两族载板，Pi 5 仍单独一个镜像，每族的 DTB（或 overlay）随发布放进启动分区，按摘要绑定，由固件选用，krepi 不在运行时套用 overlay，root 读交付 DTB 根节点的 `compatible`，只接受镜像中登记过的载板，收据记录交付 DTB 的摘要；USB：RP1 的两个 USB 3.0 口沿用 xHCI 与 HID 启动协议键盘；BCM2712 的 USB 2.0 口（DWC2）同时是 usbboot 的通道，0.2 的子集不含它的主机驱动，kyto 载板把主机设备接在该口时，须在引脚分配表写明，并给 usbboot 留切换，这时才另立 DWC2 主机驱动的工作，按设备树在运行时实例化，不设编译期开关（护栏 5）；kyto 一侧定 DWC2 只作设备、不作对外 host 口，用户可达的口是 USB-C 充电口，带盖服务口经切换器另有一路（ADR-0041 决策 43 的 DB84，经 [ADR-0050](../docs/decisions/0050-kyto-dwc2-device-port.md) 修订），按此 krepi 1.0 之前不需要它的主机驱动；CM5 四核的最小温控切片：沿用 Pi 5 的切片（SoC 温度与 RP1 PWM 风扇），CM5 上风扇 PWM 与转速的引脚和 RP1 通道与 Pi 5 相同（PWM 为 RP1 GPIO45 上的 PWM1 通道 3，转速输入为 RP1 GPIO29，见[硬件平台契约](../docs/architecture/hardware-platform.md#cm5)），CM5 IO Board 的风扇座要接实物风扇（若需采购，按 TS-11），散热配置写进登记表，固件降频在 krepi 下是否发生，按 DR20 实测（kyto 0.2「电源原型与测量」的裸板热记录可作 0.2 温控 ADR 的输入，不作 krepi 的证据，护栏 4）；RTC：沿用固件 RTC（经 mailbox，同 Pi 5），保时取决于载板的 `VBAT`，若所用电池不可充电，PMIC 的涓流充电保持关闭（CM5 IO Board 用 CR2032，是一次性电池，这是按型号的通行事实，CM5 与 CM5 IO Board 的数据手册只写型号与寿命；Raspberry Pi 的设备树默认不开涓流充电，裸机下固件的默认状态原文没写，须实测核对）；版本登记表加 CM5 的行，一行对应一套“模块加载板”的实物组合（模块换到另一块载板即另起一行），按板卡、载板与设备树记：板卡写模块料号（含内存、eMMC、无线）、板修订码与 SoC 步进，载板写 CM5 IO Board，或 kyto 载板的核心修订与形态板修订（分两列，无论共用核心是否做成独立的小板都写，同 0.3「整机验收」），设备树写实际交付的 DTB 与 overlay 的摘要，镜像摘要留在收据里；登记表是否加列，由 0.2 实例化按 `krepi/0.1/F00/T04` D1 的只追加规则定（新列不改 0.1 已有行的字段，也不改 kyto 判定原语所读的字段；0.3「整机验收」所列的整机字段是加列的输入，宜在 0.2 一次加齐）；CM5 的 EEPROM 只能经 usbboot 或自更新改写，写入按 TS-11 由负责人授权（[ADR-0036](../docs/decisions/0036-kyma-into-kyto-and-hil.md) 决策 4）：kyto 一侧在每块 CM5 板首次网络启动之前经 usbboot 写一次 EEPROM 的启动顺序，按负责人的一次授权清单执行（限定板卡与取值，写入前后回读；清单之外仍逐次授权，ADR-0041 决策 23）；CM5 与 Pi 5 的结果分别记录 | CAP-23、IF-01（CM5 的启动与设备描述）、IF-04（USB 拓扑）、IF-07（温控切片）、IF-08（调试 UART）、IF-20（CM5 的 HIL 证据通道）、DR16（CM5 的登记行）、DR17（CM5 实验台）、DR20（四核镜像带温控切片、单镜像）、DR29（板级源文件的许可） | 新增（ADR-0039） | kyto 目标全集「HIL 的 CM5 板型」（kyto 0.2；镜像的投递以网络启动为主，Pi 5、CM5 IO Board 与两族整机同一条投递路径，整机的以太网经服务口，经 usbboot 的 USB 设备启动作恢复与后备，ADR-0041 决策 23）；kyto 目标全集「CM5 核心与起步载板」（kyto 0.2：起步载板、CM5 200 针的分配表 v1 与 CM5 电源控制接口的信号和时序，即 kyto 目标全集的 C02、W16；它是 kyto 载板板级源文件的输入，0.2 实例化时未交付的，kyto 载板的板级源文件与相应 CI 测试由 0.2 实例化的计划变更写明去向）；网络启动要核对 CM5 出厂 EEPROM 的 BOOT_ORDER，改它属于 EEPROM 写入（首次网络启动之前写一次，见本行内容中 EEPROM 一句）；usbboot 也可以不写 eMMC、由主机直接送引导文件；两种方式都要能对“未生效而回退到 eMMC 启动”判失败（同 DR17）；kyto 目标全集「CM5 载板首版」的引脚分配表与调试 UART 的引出方式（CM5 的调试 UART 不在板对板连接器上）；控制台：kyto 一侧定为专用调试 UART（ADR-0041 决策 22）：开发用的 CM5 在模块顶面焊装 3 针座，这一改动由负责人执行，记入 kyto 的样件记录；产品载板以 4.0 mm 堆高加弹簧针顶背面测试点 TP35、TP36（地为 TP46），由 kyto 0.2 的试件先确认；试件证明不可行时由负责人重答，那时才考虑经 RP1 的 UART0（GPIO14、15）：它由固件预先配置并保留 RP1 的 PCIe 链路，在 PCIe 与 RP1 建立之前不可用，早期诊断要依赖固件留下的 RP1，偏离 IF-08 的“BCM2712 调试与 RP1 外设分开”，选它时登记偏离（固件配置项 `enable_rp1_uart=1`，rpi-eeprom 发布说明另要 `pciex4_reset=0`，两项在官方文档中都标 “Raspberry Pi 5 only”，对 CM5 是否适用须在 CM5 IO Board 上核对，见[硬件平台契约](../docs/architecture/hardware-platform.md#cm5)）；早期控制台、故障输出与 HIL 标记的 UART 由 0.2 实例化定；CM5 与 Pi 5 的板 crate 关系（`kernel/boards/` 下另建一块板，或同一板 crate 按 DTB 区分）以及两者共用的 BCM2712/RP1 代码放在哪里，由 0.2 实例化按 [ADR-0032](../docs/decisions/0032-krepi-kernel-crate-layout.md) 决策 3、11 定，需要时另写 ADR；每族 DTB 的选法由 0.2 实例化从可核对的候选中定（载板 ID EEPROM 只写所选文件名，或 `config.txt` 的条件段；overlay 本体不放在载板 EEPROM 里）；板级源文件的许可按 KD-91 的处置定，KD-91 的处置不覆盖时，由负责人决定；护栏 7、“环境分列”、“CI 与实机”的 Pi 5 HIL、条文对应中 Pi 5 固件升级后的复验与跨项目关系 kyto 一条中的“krepi 的 Pi 5 判据与结论”（以上在 [交付计划](krepi.md)），DR16 定义行（[实现中发现的需求](#实现中发现的需求)）中只写 Pi 5 收据、Pi 5 结果的句子，[触发检查](../docs/governance/proof-development.md#触发检查) 中“Pi 5 EEPROM 或引导固件升级”一行，以及 [仓库地图](../docs/governance/repositories.md) 中 ktema 一行的“HIL 收据只说明 krepi 的 CI 制品镜像在 Pi 5 上的结果”与“设计和证据归属”一节的“Pi 5 的 HIL 收据……归 `casxi-lab/ktema`”两句，由 0.2 实例化的计划变更扩到 CM5；本条目中要 HIL 收据的部分，只在 0.2 实例化时 kyto 目标全集「HIL 的 CM5 板型」中 CM5 IO Board 的板型已交付、CM5 IO Board 的实验台已在版本登记表登记时实例化进本阶段；否则后移到 0.3，作为 0.3「整机验收」的前提（同「设备权限、输入与显示」中产品驱动的做法，ADR-0031 决策 9）。CM5 IO Board 与 kyto 载板 DTB 的主机解析与设备描述测试不要 HIL，照常进 0.2 的 CI；0.2 阶段门的文字不写 CM5（ADR-0039） | 未实例化 |
| 线程化运行时、熵与挂钟 | pthread 库与 Rust、C++ 线程后端；原子后端与 outline-atomics；local-exec 与 initial-exec TLS；浮点环境按线程的规则；EL0 熵服务与挂钟服务（Pi 5 SoC RNG 与固件 RTC，QEMU virtio-rng 与 PL031），接入 Rust std 与 libc | CAP-07（熵）、CAP-22、IF-21 第 2–4 项、DR29（新增制品的许可）、DR33 | `system/M07/T07`、`system/M16/T05` | `krepi/0.1/F01/T02` 的 [ADR-0034](../docs/decisions/0034-krepi-process-posix-linux-baseline.md)（建在 newlib 上）；熵输出方式与健康测试参数的负责人 ADR | 未实例化 |
| 设备权限、输入与显示 | 建立在 0.1 的最小 EL0 设备授权切片（`krepi/0.1/F04/T06`：QEMU 的 PL011 与 VirtIO-blk、Pi 5 的 UART10）之上。内核 DMA 授权对象（锁页、封存、总线地址类型、缓存维护调用、停止读回排空与隔离），做 DMA 的驱动整个进程进 EL0 可信基；RP1 总线管理域（时钟与复位请求、寄存器页分发），建立在 0.1 的 INTA 解复用之上；PCIe 入站窗口与 bus master 按设备授权，首个中断配置；受信 EL0 固件 mailbox 服务（按清单的标签白名单，进 EL0 可信基）；xHCI 与 HID 启动协议键盘（一级集线器的落点在本条目实例化时写明，[ADR-0049](../docs/decisions/0049-krepi-display-input-connections.md) 决策 5）；开发显示（QEMU 的 `virtio-gpu-device`，virtio-mmio 上的 2D；Pi 5 的 HDMI0，经 HVS 与像素阀 0；ADR-0049 决策 1）；驱动形态按 ADR-0049 决策 2（显示按引擎分进程；每个 xHCI 一个主机驱动进程、每个 USB HID 设备（USB 接口）一个类驱动进程、RP1 I²C 上的键盘一个驱动进程；保留停止键带内，或经独立 RP1 GPIO 线到与 USB 无关的 GPIO 按键驱动）；产品屏与产品键盘驱动（实例化条件见本行“前提与待决定”）；HIL 的输入注入与显示采集（方法 (a)，[ADR-0031](../docs/decisions/0031-kyma-kyto-hardware-line.md) 决策 11、[ADR-0036](../docs/decisions/0036-kyma-into-kyto-and-hil.md) 决策 9）：以固定提交的 kyto HIL 工具与 ktema 中的实例配置从负责人 Mac 控制 USB HID 注入器，注入按下、释放、重复、修饰键、长按与取消；外部显示采集按区域摘要或测试图案与期望比较；QEMU 对应物经 QMP 的 `input-send-event` 与 `screendump` 进 CI；收据记录从输入到呈现、从取消到终态的时间戳；注入失败与缺帧（帧没有变化）各 1 个负例；注入器与采集设备的比较与实验台集成由 kyto 目标全集「HIL 输入注入与显示采集」承担，本条目不做设备比较；型号登记在版本登记表 | IF-01（DMA）、IF-04、IF-05、IF-08、IF-19、IF-20（输入→呈现的关联追踪）、DR13、DR14、DR22 | `system/M16/T00`、`system/M16/T01`、`system/M16/T03`、`system/M16/T04`、`system/M16/T07`、`system/M16/T09`；产品屏与键盘、HIL 输入注入与显示采集为新增 | `krepi/0.1/F01/T03`（[ADR-0035](../docs/decisions/0035-krepi-storage-boot-device-trust.md)）、`krepi/0.1/F01/T04`（[ADR-0049](../docs/decisions/0049-krepi-display-input-connections.md)）、`krepi/0.1/F04/T06`；产品屏与键盘驱动只在 0.2 实例化时 kyto 选型 ADR 选定的样件已在实验台上（kyto 状态页的样件登记中有到货与开箱的记录链接）才实例化进本条目，否则后移到 0.3「产品屏与键盘驱动」（ADR-0031 决策 9）；kyto 目标全集「HIL 输入注入与显示采集」（第一段即注入器与采集设备的选型 ADR 与 HIL 工具中的设备抽象，在 kyto 0.1 的 `kyto/0.1/H01`；第二段即实物驱动、实验台集成与实机鉴定，Pi 5 与 CM5 IO Board 两种板型，在 kyto 0.2 的队首，[ADR-0041](../docs/decisions/0041-kyto-long-term-plan.md) 决策 34；最早承接时点为本条目实例化之前；设备采购随该条目由负责人按 TS-11 授权；本条目实例化时该 kyto 条目尚未交付的，Pi 5 的注入与采集部分由 0.2 实例化的计划变更写明去向，QEMU 对应物照常进 CI）；首个中断配置的负责人 ADR（Pi 5 开发显示路线已由 ADR-0049 决策 1 定） | 未实例化 |
| 文档与 GUI 桥接 | 文档服务与内部格式；IF-12 类型化共享值、受控重算与提交历史；离屏 surface 与位图、字形资源上传；焦点代次、语义命令、系统剪贴板与视图生命周期；静态应用登记、服务名册与 epoch、生命周期处置；默认放行的统一策略检查点；把输入与显示驱动接到 surface、焦点与输入流；QEMU 协议闭环（文件→文档→Job→结果→视图→保存→重开） | CAP-09–12 的 System 侧、CAP-19（检查点）、IF-11、IF-12、IF-13、IF-17、IF-18（文档恢复边界） | `system/M09/T00`、`system/M09/T02`、`system/M09/T03`、`system/M09/T05`、`system/M09/T06`、`system/M09/T08`、`system/M09/T09` | CAS 与 kosmo 的值表示需求以固定提交登记；文档格式携带常数集版次（[CAS 目标全集](archive/cas-target-scope.md#决定引出的改动清单) 第 12 项） | 未实例化 |
| R04 交互闭环 | kosmo 的固定提交在 Pi 5 开发显示与登记型号的 USB 键盘上跑通 [应用平台设计](../docs/architecture/application-platform.md) 的三个端到端例子，三次冷启动；输入与取消的时延阈值在测量前由负责人决定；普通 Rust `std` 的 CAS 与 kosmo 在 QEMU 与 Pi 5 的冻结场景，CAS binary64 逐位夹具分列记录；文档、Job、命令与焦点协议在一种主机 OS 上的后端，作为电脑端集成入口 | R04、CAP-09–12、IF-13、IF-21 第 8 项 | `system/M09/T07`、`system/M07/T04`、`system/M19/T00` | kosmo 有可锁定的固定提交；CAS 为 kalyx 的固定提交（OD-K06 已由 ADR-0024 结案）；主机 OS 的负责人 ADR；「设备权限、输入与显示」的 HIL 输入注入与显示采集（Pi 5 收据的输入与呈现证据，ADR-0031 决策 11） | 未实例化 |
| 并行作业，Python 与 Lean 首样例 | 一个具名可拆分作业类型在 1/2/4 个 worker 下的有界并行 Job：输入快照、父 Job 预算语义、队列上限与背压、一个声明的库内并行接口的嵌套额度，不改变 worker 线程的浮点环境；首个 Python 与 Lean 垂直样例的引擎配置冻结、主机参考记录、Python 样例与主机 Lean→C 交叉编译的静态 ELF 样例在 QEMU 与 Pi 5 运行 | CAP-13、CAP-21 的起点、CAP-23、IF-11、IF-14、IF-21 第 9 项 | `system/M08/T05`、`system/M14/T01`、`system/M14/T02`、`system/M14/T08`、`system/M14/T10` | Python 引擎与版本、Lean 版本的负责人 ADR（旧记录中的候选：CPython 3.14.8 最小静态配置、MicroPython v1.27.0、Lean 4.34.1） | 未实例化 |
| 证明：对象生命周期、等待与顺序组合 | 0.1 的对象表、capability、IPC、等待与进程生命周期状态机（`krepi/0.1/V02`、`krepi/0.1/V05`–`krepi/0.1/V07`、`krepi/0.1/V11`）之外的余下部分：跨对象的强杀与回收（`krepi/0.1/F04/T05` 登记的 OPEN）；调度策略组件的运行队列选择与抢占入口（`krepi/0.1/F03/T04` 登记的 OPEN）；0.1 对象表、capability、IPC 与等待组件冻结范围之外的入口；终止与静止、关联表、回收与引用账本、对象池有限轨迹定理；线程创建；预算作用域与其余借贷精化；顺序组合定理；原生等待（比较后登记、wait set、上调的投递与返回）；私有与共享 futex 的证明，与「线程、等待、上调与用户拷贝」配对；notification 与 join 的一次消费；call/join 依赖图无环 | 内核形式化 | `system/V00/T29`、`system/V00/T30`、`system/V01/T05`、`system/V01/T06`、`system/V01/T07`、`system/V01/T08`；余下部分：`system/V00/T27`（线程创建）、`system/V00/T28`（跨对象的终止、静止与回收）、`system/V01/T04`（预算作用域与其余借贷精化）；0.1 的 OPEN 登记（`krepi/0.1/F03/T00`、`krepi/0.1/F03/T01`、`krepi/0.1/F03/T02`、`krepi/0.1/F03/T03`、`krepi/0.1/F03/T04`、`krepi/0.1/F04/T05`） | 对应功能条目在组件契约中登记的 OPEN 义务 | 未实例化 |
| 证明：上下文、用户拷贝与私有 VM | 上下文校验与单线程 private-vm 已在 0.1（`krepi/0.1/V03`、`krepi/0.1/V10`），本条目承接其余部分：上下文对应：GPR、TLS、FP/SIMD 布局与保存恢复汇编契约，FPCR/FPSR 保存；`krepi/0.1/F02/T00`、`krepi/0.1/F03/T05`、`krepi/0.1/F03/T06` 逐条登记的异常入口、返回与上下文切换的保存、恢复与清理义务（各带 0.1 的测试）；SVC 与异常入口的返回状态（含续作写回、重新执行与 usercopy 故障的返回状态，执行模型按 [ADR-0021](../docs/decisions/0021-krepi-object-abi-vm-execution.md)）；ASID 与地址空间切换，以及 `krepi/0.1/F03/T05` 新建、不在 `krepi/0.1/V01` 冻结范围内的页表入口；`krepi/0.1/F05/T00` 登记的 SDK 内核前提；usercopy 的地址、长度与权限校验；copyin/copyout/iovec 入口；多线程进程的 VM 与每线程上下文、TLS、FP/SIMD 与 FFI 边界；COW、共享 VM、文件后备映射与加执行权入口的证明，与「内存对象 v2」配对 | 内核形式化、IF-21 第 3 项 | `system/V02/T10`、`system/V02/T11`、`system/V02/T12`；余下部分：`system/V02/T01`（ASID 代次）、`system/V02/T02`（上下文布局、保存与恢复的汇编契约）、`system/V02/T07`（多线程进程的 VM）；0.1 的 OPEN 登记（`krepi/0.1/F02/T00`、`krepi/0.1/F02/T01`、`krepi/0.1/F03/T05`、`krepi/0.1/F03/T06`、`krepi/0.1/F03/T09`、`krepi/0.1/F05/T00`） | 汇编与系统指令依赖「证明：SMP 原语与并发后端」的选型；FFI 边界 ABI 集合的负责人 ADR | 未实例化 |
| 证明：SMP 原语与并发后端 | SMP ownership、budget、retirement 的精化与不变量；Transaction、Publication、CPU-local/IRQ 原语与所选后端的对应；并发与 AArch64 系统语义后端的比较（2 个实做候选 × 3 个原语与一份文献对比）、选型与一个真实共享原语的 required 对应证明；旧树低层探测的缺口清单作为比较输入。比较另含两项：“保证阶梯”的各级选项（大锁与静态分区多内核作为可证明的中间点，细粒度锁在后），以及用户与用户、用户与内核、内核与内核三类并发的义务归属；在 Lean 中重证 VRM 式归约，还是把“满足 wDRF 时 SC 覆盖 RM 行为”列为假设。另外，锁原语单独做弱内存检查；并发证明方案先写设计文档，经多名审查者审查后再动手。选定的 AArch64 系统语义后端同时服务「证明：启动、板级汇编与 unsafe 站点」与「证明：cache/TLB 原语与缓存维护范围」 | 内核形式化、DR19、DR24、DR34、DR35 | `system/V03/T00`、`system/V03/T01`、`system/V03/T02`、`system/V03/T03`、`system/V03/T06`、`system/V08/T00`、`system/V08/T01`；0.1 的 OPEN 登记（`krepi/0.1/F03/T04` 的 per-CPU 取址与 IRQ 屏蔽适配层，以及按触发检查第 4 行登记的跨核共享状态） | 后端选型的负责人 ADR | 未实例化 |
| 证明门的预算、复用与进展登记 | 目标时间预算、每条命令的时限与心跳遥测已在 0.1（`krepi/0.1/V00/T00`、`krepi/0.1/V00/T06`），按路径限定的完整门跳过也在 0.1（`krepi/0.1/V00/T05` D2，ADR-0019），本条目承接其余部分：结果库、键与只写影子比对（含 `formal compare` 与经 Actions 缓存的持久化，设计输入为 CAS 项目 `f2d2fba` 的 `cache/`）；PR 摘要的心跳增量；开启以输入摘要为键的目标级复用读取与发布候选全量重跑，以及与复用一起、以输入摘要为键的完整门预检跳过；第二宿主平台资格；心跳阈值与超阈拒绝；版本化的进展与时间义务登记（调度公平、等待与回收最终排空、WCET 与栈最坏界），拒绝缺前提的条目，其中含 `krepi/0.1/F03/T04` 登记的调度公平性与时间界、`krepi/0.1/F04/T09` 登记的栈上界（DR04）；单核 EL1 入口的栈最坏界与 WCET 的证明（`krepi/0.1/F04/T09` 的 OPEN） | 内核形式化、DR04、DR36、DR39 | `system/V09/T00`；余下部分：`system/V07/T04`（只写影子结果库、复用读取与发布候选全量重跑）；0.1 的 OPEN 登记（`krepi/0.1/F03/T04`、`krepi/0.1/F04/T09`） | 开启复用读取须有 ADR、影子期证据与负责人认可；心跳阈值的数值由负责人决定 | 未实例化 |
| 证明：设备授权与 IRQ 路由 | Route 状态机；MMIO 授权与撤权；IRQ 的 arm、ack 与 epoch；RP1 INTA 解复用；EL1 设备访问守卫与单槽 IRQ 路由状态机 | 内核形式化、IF-19 | `system/V02/T03`、`system/V02/T08`（从 0.3「证明：内存、页表、设备与 DMA」移来）；0.1 的 OPEN 登记（`krepi/0.1/F02/T03`、`krepi/0.1/F04/T06`） | 「设备权限、输入与显示」的 DMA 授权对象（同阶段） | 未实例化 |
| 证明：启动、板级汇编与 unsafe 站点 | 0.1 登记为 OPEN 的启动汇编、异常向量汇编、板级（QEMU、Pi 5）汇编、内核启动与初始化代码，以及内核 `unsafe` 站点（`open.json` 中带“是否读写已验证状态”字段的条目）的证明；拒绝未登记 `unsafe` 站点的检查（从 0.3「证明：二进制对应与发布声明」移来） | 内核形式化、DR38 | 余下部分：`system/V04/T05`（拒绝未登记站点的检查）；0.1 的 OPEN 登记：`krepi/0.1/F02/T00`（启动与异常向量汇编、`unsafe`）、`krepi/0.1/F02/T02`（板级汇编与 `unsafe`），以及其他 0.1 任务登记、承接者为本条目的 `unsafe` 站点 | 证明方法（ISA 语义上的汇编契约，或汇编契约加二进制核对）的负责人 ADR；AArch64 系统语义后端随「证明：SMP 原语与并发后端」选定 | 未实例化 |
| 证明：cache/TLB 原语与缓存维护范围 | cache 与 TLB 维护原语（DC、IC、TLBI 及其屏障序列）的契约与证明；入口缓存维护范围的区间正确性；与页表写入的 break-before-make 顺序；`krepi/0.1/V00/T10` 登记的 MMU/TLB/cache 假设逐项收窄或证明 | 内核形式化、DR05、DR11 | 0.1 的 OPEN 登记（`krepi/0.1/F02/T00`、`krepi/0.1/F02/T04`、`krepi/0.1/F04/T07`） | AArch64 系统语义后端随「证明：SMP 原语与并发后端」选定 | 未实例化 |
| 证明：规格测试与变异工具 | Lean 侧的规格变异工具：对后置条件与 frame 做加强型变异，原证明在更强的规格下仍通过时报告，取代 0.1 每个目标 1–2 个的人工规格变异；规格测试定理覆盖（每条需求一正一反）的机械检查；存活变异分类的统计写进收据 | 内核形式化 | 新增 | 0.1 人工规格变异的记录（`krepi/0.1/V01`–`krepi/0.1/V11` 精化行 D3） | 未实例化 |
| 差分随机测试推广决定 | 依据 `krepi/0.1/V02/T02` 的试点报告（按类别的发现数、两侧成本、Lean 规格的执行速度），决定差分随机测试是否推广到 capability、IPC、等待、VM 等组件；推广的组件各建差分随机测试，最小化语料进 PR 线 | 内核形式化 | 新增 | `krepi/0.1/V02/T02` 的试点报告；负责人在 0.2 实例化时决定 | 未实例化 |
| 共享结构的主机有界交错检查 | 并发义务仍为 OPEN 期间，对按多核设计的共享结构（运行队列与预算账本、对象表与配额、capability 撤权、等待队列与 wait set、TLB shootdown 确认）在主机上做有界交错检查，作为补充证据，不计为证明；结果写进声明的“前提与 OPEN”一节 | 内核形式化、CAP-23 | 新增 | 工具选型与交错上界的负责人 ADR；`krepi/0.1/F01/T01` 的状态分类规则（[ADR-0021](../docs/decisions/0021-krepi-object-abi-vm-execution.md)）与 `krepi/0.1/F01/T06` 的 SMP 规则 | 未实例化 |

### 0.3 可持续整机

- **主题**：存储、电源、安全生命周期与多核收益做到整机可持续使用。对应跨项目阶段 R05、R06。
- **阶段门**：R05/R06 System 侧收据，其中「整机验收」的整机收据，在 kyto 横握的整机样机（首版起为 CM5 加 kyto 自研载板，[ADR-0039](../docs/decisions/0039-kyto-form-families-and-cm5-platform.md)）上经登记的实验台取得，存储栈、更新与恢复等条目自己的收据可以先在 CM5 IO Board 上取得；首个发布声明，写明 SMP 与设备合并镜像，以及横握样机的镜像是否在声明范围内；CAP-18、CAP-19、CAP-23 验收。
- **来自 0.1 的决策前提**：`krepi/0.1/F01/T00` 的 [ADR-0020](../docs/decisions/0020-krepi-threat-model-integrity.md)（威胁模型与完整性策略；0.3 承接其中的规则：包与更新共用的签名清单格式与验证组件、防回滚与批准记录、只读系统映像的根摘要、可执行内存 capability 的授予与撤回）、`krepi/0.1/F01/T03` 的 [ADR-0035](../docs/decisions/0035-krepi-storage-boot-device-trust.md)（存储架构；0.3 承接其中的规则：逐文件哈希树加清单的只读系统映像卷与块层的只读映像服务，文件服务持命名空间、持久后端各成一域，krepi 的写时复制格式，块驱动只把 A/B 槽与批准记录的写入授给更新者）、`krepi/0.1/F01/T05`（电源管理架构）。

| 条目 | 内容 | 覆盖需求 | 承接的旧任务 | 前提与待决定 | 状态 |
| --- | --- | --- | --- | --- | --- |
| 存储栈 | Pi 5 SDHCI ADMA2 驱动经 DMA 授权；CM5 的 eMMC（接在 `sdio1`，与 Pi 5 的 SD 卡同一个 SDHCI 控制器，需要 eMMC 的初始化与命令集：CMD1、EXT_CSD、用 CMD6 设总线宽度与时序；设备树写 8 位总线、VCCQ 固定 1.8 V，标 HS200、HS400 与 CQE，见[硬件平台契约](../docs/architecture/hardware-platform.md#cm5)，DR21 的“3.3 V、1 位、25 MHz PIO”按 1.8 V 的 VCCQ 改读；带 eMMC 的 CM5 没有 SD 接口，Lite 版仍接 SD 卡；[ADR-0035](../docs/decisions/0035-krepi-storage-boot-device-trust.md) 决策 3 中 DR21 的写入规则在 eMMC 上读作：写缓存保持关闭（上电默认 EXT_CSD CACHE_CTRL=0，初始化时核对，不开启；它对应 SD 的 CMD49，不用 FLUSH_CACHE），命令队列（CMDQ/CQE）不开启，写屏障仍是传输完成、DAT0 就绪与 CMD13 报告 TRAN 与 READY_FOR_DATA，可靠写（REL_WRITE、WR_REL_SET）与 power-off notification 是否使用由 0.3 实例化定，关机顺序与「电源、热与生命周期设备」一致，登记的写入窗口同样适用，断电恢复在 eMMC 上单独验收（IF-06）；ADR-0035 决策 1 的“只读卷由主机写入介质”在 CM5 上就是经 usbboot 的大容量存储模式写 eMMC，须负责人逐次授权（TS-11），ADR-0020 的 T6 不覆盖它（`nRPIBOOT` 加 USB 改写 eMMC，与拔出 SD 卡同类）；kyto 一侧把经 usbboot 的大容量存储模式刷写 eMMC 与只暴露 eMMC 都算写存储介质，eMMC 的一次性设置（分区配置完成位、永久写保护、RPMB 密钥）与 OTP 列为不可逆写入，kyto 的 HIL 工具不实现（[ADR-0041](../docs/decisions/0041-kyto-long-term-plan.md) 决策 25）；以上 eMMC 的寄存器与默认值需对照 JEDEC 与设备树核对）；只读系统映像卷（大容量、只读挂载；期望值来自内核映像、读取时校验；清单加逐文件哈希树，校验粒度为文件的 4 KiB 块，清单的根摘要绑定在内核映像中，每个 A/B 槽一个卷槽，由块层中的只读映像服务校验并给执行权）；VFS 与命名空间服务（层级、链接、权限元数据、多客户、挂载；文件服务持各环境的命名空间与挂载，持久后端各成一域）；可写持久文件系统（krepi 的写时复制格式，双超级块；层级目录、同卷原子 rename、增量写与 fsync、断电恢复、配额）；root 从只读系统映像装载大映像，已校验的只读系统映像是无需授权的可执行来源。CPython、Lean 与本机工具链只依赖只读系统映像 | CAP-18、IF-06、DR05、DR17（SD 写入与识别）、DR21、DR23 | `system/M15/T07`、`system/M16/T10`、`system/M18/T00`；只读系统映像与 VFS 为新增 | `krepi/0.1/F01/T03` 的 [ADR-0035](../docs/decisions/0035-krepi-storage-boot-device-trust.md)（存储架构与后端选型，原 OD-24）；`krepi/0.1/F01/T00` 的 [ADR-0020](../docs/decisions/0020-krepi-threat-model-integrity.md)（装载与 exec 的完整性规则）；CM5 的 eMMC 一项另以 0.2「CM5 板级支持」为前提，并以 kyto 载板的 eMMC 与掉电预警一侧为输入（kyto 目标全集「CM5 载板首版」的 C08、W06，横握 kyto 0.3、翻盖 kyto 0.4） | 未实例化 |
| 电源、热与生命周期设备 | 电源管理服务：电量、充电、背光、自动休眠、低电保存关机；热策略、EL1 CPU idle 与经 mailbox 的固定档位频率策略；硬件看门狗；PSCI SYSTEM_RESET 与 SYSTEM_OFF 作为受权调用；按器件选型冻结的 RP1 控制器驱动与 pinmux/GPIO 服务；CM5 一侧：电源按钮（`PWR_Button`）在运行中只产生按键事件，输入路径为 BCM2712 的 GPIO20，低有效，`nRPIBOOT` 也在这一 GPIO 上（运行中固件是否另有动作，原文没写，须实测核对）；电源服务完成存储提交后，经 PSCI SYSTEM_OFF 交给固件关断，软件复位经 PSCI SYSTEM_RESET 与看门狗，与 Pi 5 相同；`PMIC_EN` 是载板一级的硬关断与外部复位，只在 krepi 关机完成后由载板或其微控制器拉低，krepi 不驱动它；载板怎样判断关机已完成，由 kyto 载板与电源选型 ADR 定；电源服务所用的固件 mailbox 接口（温度、降频状态、时钟、RTC、板修订码）在 CM5 上核对；kyto 载板的风扇与热策略（CM5 的被动散热少于 Pi 5 整板，两族各一套风扇与风道）；kyto 翻盖的合盖事件：翻盖合上与打开时的合盖休眠与唤醒（休眠的含义见本行“前提与待决定”中挂起到内存一条），输入是 kyto 交付的合盖信号定义（kyto 目标全集的 W13：翻盖 kyto 0.3 交接线原型与合盖信号的定义，0.4 上板）；合盖与开盖时的面板电源与熄屏策略在 kosmo，电源管理服务把事件交给它（[ADR-0041](../docs/decisions/0041-kyto-long-term-plan.md) 决策 36；ADR-0039 决策 20 的条件已满足） | CAP-18、IF-05（背光）、IF-07、IF-08、R05 | `system/M16/T06`、`system/M16/T08`、`system/M16/T11`、`system/M16/T12`；电源管理服务为新增 | `krepi/0.1/F01/T05`；kyto 的电源选型 ADR（`kyto/0.1/E00/T02`，两族一份）；kyto 目标全集「CM5 载板首版」（电源与复位信号、风扇驱动、翻盖的合盖输入）与「CM5 核心与起步载板」（CM5 电源控制接口与上电、断电时序的信号与时序，即 kyto 目标全集的 W16，kyto 0.2 交，宜在本阶段实例化之前）；过热阈值与降级动作的负责人 ADR；挂起到内存：截至 2026-11-11 未见 Raspberry Pi 官方文档说明 BCM2712 支持挂起到内存（官方论坛 2023-12-20 的回帖说要等 Broadcom 提供 SDRAM 自刷新的进出序列），有文档的只有关机或待机后由电源键或 RTC 闹钟唤醒，都是重新启动，所以“自动休眠”在 CM5 上目前只能是 CPU idle 加关屏，或关机、待机后由电源键或 RTC 唤醒，0.3 实例化时复核；翻盖另有开盖：CPU idle 加关屏时由合盖事件唤醒，CM5 软件关机而 PMIC 保持上电时经 kyto 的电源控制唤醒，即重新启动（kyto 目标全集的 W13），由 0.3 实例化复核；合盖时熄屏之外的休眠动作（CPU idle 之外是否关机或待机）由谁定，由纳入合盖事件的那次实例化与 kosmo 会话核对写明；kyto 一侧的硬件默认：合盖即由硬件关背光，krepi 不运行时也成立（ADR-0041 决策 36），它与 krepi 背光机制的关系（开盖后由谁恢复、背光状态怎样读回）以 kyto 的合盖信号定义为准，由纳入合盖事件的那次实例化核对；合盖事件一项随翻盖整机进入 krepi 的验收实例化（翻盖的首版整机样机在 kyto 0.4，见 [翻盖接入 HIL 之后的第一次实例化](#翻盖接入-hil-之后的第一次实例化)「翻盖整机的接入与验收」），落点由该次阶段实例化的计划变更写明，不进本阶段门 | 未实例化 |
| 产品屏与键盘驱动 | 0.2 实例化时样件不在实验台上而后移的产品屏与产品键盘驱动；接到 0.2 的 surface、焦点与输入流；驱动形态与接口假设按 [ADR-0049](../docs/decisions/0049-krepi-display-input-connections.md) 决策 2、5 | IF-04、IF-05、R05 | 新增（自 0.2「设备权限、输入与显示」后移的部分，ADR-0031 决策 9） | 只有 0.2 未实例化产品屏与键盘驱动时才实例化；0.3 实例化时 kyto 选定的样件已在实验台上；仍未到位时由 0.3 实例化的计划变更写明去向 | 未实例化 |
| 安全生命周期 | 受信 EL0 密钥服务及其能力契约；包与更新共用的签名清单格式与验证组件；签名包（发布者签名的包清单）的验证、防回滚、manifest 权限上限与授权分离、应用、库与小组件的安装卸载事务；签名的内核与固件更新包（安装时认证）、批准记录与只增的版本下限（A/B 槽与批准记录各在自己的分区，块驱动只把它们的写入授给更新者，[ADR-0035](../docs/decisions/0035-krepi-storage-boot-device-trust.md) 决策 3）、A/B 只在已批准的映像之间选择、回退与恢复介质；可执行内存 capability 的授予策略与受限模式下的撤回；会话使用策略与受限模式，统一检查点拒绝。旧树 `system/M06/T05` 的 A/B 恢复只作参考，DR23 两条边界的处置见 [ADR-0020](../docs/decisions/0020-krepi-threat-model-integrity.md) | CAP-14（安装登记）、CAP-18、CAP-19、IF-17、IF-18、DR23 | `system/M18/T02`、`system/M18/T03`、`system/M18/T04`；余下部分：`system/M18/T01`（密钥服务及其能力契约） | `krepi/0.1/F01/T00` 的 [ADR-0020](../docs/decisions/0020-krepi-threat-model-integrity.md)；更新者在设备上写非活动卷槽依赖「存储栈」的 SDHCI ADMA2 与可写文件系统验收（同阶段，ADR-0035 决策 1）；启动时认证（U-B）是否加入，由负责人另行决定；EEPROM 或固件写入每次由负责人授权（TS-11）；CM5 的引导 EEPROM 只能经 usbboot 或自更新改写（[硬件平台契约](../docs/architecture/hardware-platform.md#cm5) CM5 一节）：签名的固件更新包在 CM5 上是经自更新路径写 EEPROM，还是设备上不更新 EEPROM、只经实验台的 usbboot，由 0.3 实例化定；载板若把 `EEPROM_nWP` 接地，EEPROM 即写保护（[硬件平台契约](../docs/architecture/hardware-platform.md#cm5) CM5 一节；官方的刷写流程要求它不接地），设备上可能无法更新 EEPROM（取舍由 kyto 载板与 0.3 实例化定）；带 eMMC 的 CM5，恢复介质是经 `nRPIBOOT` 的 usbboot，需要主机；以 0.2「CM5 板级支持」为前提 | 未实例化 |
| 多核收益与满载交互 | Pi 5 固定工作量 1/2/4 核收益，按预注册阈值判定；四核满载下真实 GUI 输入→呈现与取消→终态的尾延迟；PERF-01 Pi 5 基线（同核 call/reply/往返，复制与共享两条路径）与版本化预算 | CAP-23、IF-20、DR47 | `system/M08/T06`、`system/M08/T09`、`system/M17/T05` | 阈值在测量前由负责人决定；依赖「电源、热与生命周期设备」的热与频率策略；四核满载下真实 GUI 输入→呈现与取消→终态的测量，以 0.2「设备权限、输入与显示」的 HIL 输入注入与显示采集为证据路径（ADR-0031 决策 11）；PERF-01 与 1/2/4 核收益的 Pi 5 基线保留（DR47 的连续性）；是否另取 CM5（开发板或横握整机样机）的基线，由 0.3 实例化定；横握样机上四核满载的热与能耗在「整机验收」另测 | 未实例化 |
| 整机验收 | 整机热、电源与能耗（空闲、交互、四核满载）；R05/R06 使用场景下的保存、恢复、输入可靠性与实际续航；整机流程 1（交互数学文档）；整机收据在横握整机样机的登记实验台上经 HIL 取得，引用版本登记表中该样机的行（整机配置号与产品线、kyto 的板型名、模块型号、内存与 eMMC 容量、eMMC 的状态与摘要、EEPROM、BL31、`config.txt` 摘要、载板的核心修订与形态板修订（分两列，无论共用核心是否做成独立的小板都写）、kyto 工具提交、实验台硬件版本、ktema 实例配置的提交与摘要；开发板型（Pi 5、CM5 IO Board 与起步载板）的行产品线标“开发板”，不计整机配置的名额；采集盒的修订只记在收据里），载板改版（核心修订或形态板修订）即复验（护栏 4、7） | R05、R06、CAP-18、整机流程 1、IF-20（横握样机的 HIL 证据通道）、DR16（横握样机的登记行） | `system/M14/T15`；使用场景与整机流程验收为新增 | R05 样机可用（kyto 0.3 的横握首版整机样机，CM5 加 kyto 自研载板，ADR-0039、[ADR-0041](../docs/decisions/0041-kyto-long-term-plan.md) 决策 2）；kyto 目标全集「HIL 的 CM5 板型」中横握载板的板型描述与实验台接法，含不写 eMMC 的镜像投递（以网络启动为主，以太网经整机的服务口，经 `nRPIBOOT` 的 usbboot 直接引导作恢复与后备，ADR-0041 决策 23；带 eMMC 的 CM5 没有 SD 接口，每次经 usbboot 写 eMMC 都要逐次授权，无人值守的回归就跑不了）、串口采集的接法，以及整机供电与能耗测量设备的接入（型号登记在版本登记表；kyto 自己的测量收据不作本条目的证据，护栏 4）；kyto 目标全集「产品路径 HIL」的横握部分（矩阵注入与产品屏的相机采集，kyto 0.3）；ktema 中该实验台的实例配置；0.2「CM5 板级支持」（后移到 0.3 时为它的 0.3 部分）；与 kyto 对齐测量口径；0.3 实例化时上列 kyto 部分尚未交付的，由 0.3 实例化的计划变更写明本条目 HIL 判据的开工条件；整机配置的常设与退役按 ADR-0041 决策 12，由 0.2、0.3 实例化的计划变更改写护栏 7 时写入；回归分层（核心项即上电时序、引导与投递、eMMC 读路径、USB 枚举、温控与降频、关机，在横握整机与 CM5 IO Board 上跑，两台整机都跑核心冒烟子集，形态项各在本机跑；kyto 目标全集「产品路径 HIL」）对 krepi 同样生效，krepi 只定落实的时点与写法（ADR-0041 决策 35、43），由 0.3 实例化写进回归清单，回归清单与其中的分配属 krepi | 未实例化 |
| 质量与性能 | 主机测试的行与分支覆盖及模块下限回退门；EL1 不可信输入入口的模糊或属性测试与语料（在 0.1 的 SVC ABI 模糊语料之上扩展，见 `krepi/0.1/F04/T10`）；QEMU 1/2/4 核长时压力与资源归零门；热点优化准入（Rust、内建函数与汇编差分，ABI、抢占与迁移检查，Pi 5 微基准）；旧树 `system/M01` 宿主时间派生模式的计数倒退（根因未定）在 krepi 计时代码上复现或排除 | IF-20、DR45、DR46 | `system/M14/T14`、`system/M17/T04`、`system/M17/T09`、`system/M17/T10`、`system/M17/T11` | 覆盖率余量、模糊时间预算、压力时长与优化阈值由负责人确认 | 未实例化 |
| 证明：内存、页表、设备与 DMA | memory-extents（分配器与区间）；dma-authority；直接映射拆块与共享帧封存；execution 接合；顺序系统安全组合定理（含隔离 I1 与权限约束 U1 的整机定理，[ADR-0020](../docs/decisions/0020-krepi-threat-model-integrity.md)）。fdt-parse 与页表逻辑在 0.1（`krepi/0.1/V01`），ASID 代次在 0.2「证明：上下文、用户拷贝与私有 VM」，EL1 设备守卫、设备撤权与 IRQ 路由在 0.2「证明：设备授权与 IRQ 路由」 | 内核形式化、DR22 | `system/V02/T00`、`system/V02/T04`、`system/V02/T09`、`system/V02/T14`、`system/V02/T15` | 对应功能条目登记的 OPEN 义务 | 未实例化 |
| 证明：SMP 组合与进展 | 跨核调度与预算组合；跨核回收组合（Retirement、TLBI 确认与设备、引用排空）；多核联合审核，定理前提对照 QEMU 1/2/4 核与 Pi 5 四核收据；单核调度有界等待定理；取消后等待记录与引用有限步排空 | 内核形式化、CAP-23、DR25 | `system/V03/T04`、`system/V03/T05`、`system/V03/T07`、`system/V09/T01`、`system/V09/T02` | 0.2「证明：SMP 原语与并发后端」与「证明门的预算、复用与进展登记」 | 未实例化 |
| 证明：二进制对应与发布声明 | 二进制对应方法比较与三函数试点；声明 profile 内已有源码级定理的函数的二进制对应或 OPEN 登记；由调用图生成的特权可达函数清单与拒绝未归属函数的检查；系统初始化（root 建立的初始 capability 与地址空间分布）作为证明对象的方法比较；可复现的发布证明包（含 QEMU 与 Pi 5 两个可复现内核镜像）与独立环境复验；首个发布声明与义务闭包表，可信基沿用 `krepi/0.1/V00/T10` 冻结的 `tcb.json`。本条目不承接 0.1 的 OPEN：`unsafe` 站点的义务字段在 0.1（`krepi/0.1/V00/T09`），拒绝未登记站点的检查在 0.2「证明：启动、板级汇编与 unsafe 站点」 | 内核形式化、DR11、DR22、DR38、DR44 | `system/V04/T01`、`system/V04/T02`、`system/V04/T03`、`system/V04/T06`；余下部分：`system/V04/T04`（特权可达函数清单与元数据检查）、`system/M17/T03`（D3 可复现镜像、D5 版本核对） | 二进制对应方法的负责人 ADR；合并镜像是否纳入首个发布声明由负责人决定；横握样机的镜像是否进发布证明包，在 0.3 实例化时按镜像的划分（0.2「CM5 板级支持」）定 | 未实例化 |
| EL0 可信基可执行规格 | 按 [验证分级](krepi.md#验证分级) 把 EL0 可信基做到 A2：可执行的 Lean 状态机、声明式性质层、每条需求一条正例与一条反例的规格测试定理、冻结向量的重放，差分随机测试按 0.2「差分随机测试推广决定」；不做精化，声明写“规格已检查”。对象：root 的服务清单校验与初始授权（对应 seL4 的 capDL 初始化器）；没有 IOMMU 时做 DMA 的 EL0 驱动（清单在实例化时按 [ADR-0035](../docs/decisions/0035-krepi-storage-boot-device-trust.md) 的可信基条目清单冻结，含显示驱动）；受信 EL0 固件 mailbox 服务（ADR-0035 决策 11）；受信 EL0 密钥服务，与「安全生命周期」配对；包与更新共用的签名清单验证与批准记录组件，与「安全生命周期」配对；就代码与更新完整性受信的存储组件（[ADR-0020](../docs/decisions/0020-krepi-threat-model-integrity.md) 决策 9，由 ADR-0035 点名）：只读映像服务，它是只读系统映像的校验组件，也以读取时校验保证已安装包不可变（与「存储栈」配对）；块驱动，它是独占写 A/B 槽与批准记录的存储路径（与「安全生命周期」配对）。同样做到 A2 的还有 Job 服务的取消与回收状态机（`krepi/0.1/F06/T00`）与驱动的共享队列协议（封存、消费与归还）。各组件按“纯核心加外壳”编写，纯核心在后续阶段可以升到 A3。`formal guard` 对 A2 组件的规格 PR 改为核对 A2 审查记录（负责人抽查，不逐个批准）。0.3 之后新增的可信基组件在其实例化的阶段按同一规则定级 | 内核形式化（验证分级）、IF-11（取消与回收）、IF-18（root 授权）、IF-19（共享队列）、DR22 | 新增（[ADR-0019](../docs/decisions/0019-krepi-layout-tiers-checkpoints.md)） | 各组件的需求与契约（A1）先入库；`krepi/0.1/F04/T01`、`krepi/0.1/F04/T06`、`krepi/0.1/F06/T00` 的实现；做 DMA 的驱动与固件 mailbox 服务的实现（0.2「设备权限、输入与显示」、0.3「存储栈」）；密钥服务的实现（0.3「安全生命周期」）；签名清单验证组件与存储组件的实现（0.3「安全生命周期」「存储栈」）；A2 的审查强度在 0.1 的 `v0.1.0-dev.2` 复核 | 未实例化 |

### 0.4 开放平台 I：原生生态

- **主题**：glibc、原生 POSIX/GNU、动态装载、网络、完整 C++ 与 Go、完整 CPython 与 Lean 一起交付。
- **阶段门**：原生 POSIX 矩阵全 PASS（在合并镜像上）；CAP-13、CAP-21 完整验收；整机流程 4（编程与证明）。整机流程 4 由「完整 CPython 生态」与「Lean 与形式化工作台」共同承担。
- **来自 0.1 的决策前提**：`krepi/0.1/F01/T00`（exec 与动态装载的执行权规则，[ADR-0020](../docs/decisions/0020-krepi-threat-model-integrity.md)）、`krepi/0.1/F01/T01`（ABI 版本政策）、`krepi/0.1/F01/T02`（进程模型与 POSIX 层架构，[ADR-0034](../docs/decisions/0034-krepi-process-posix-linux-baseline.md)）、`krepi/0.1/F01/T07`（冻结清单）、`krepi/0.1/F01/T04`（连接方式，[ADR-0049](../docs/decisions/0049-krepi-display-input-connections.md)：Wi-Fi 在 CM5 板上，以太网限开发板与实验台，USB 设备模式的前提由 [ADR-0050](../docs/decisions/0050-kyto-dwc2-device-port.md) 满足）。

| 条目 | 内容 | 覆盖需求 | 承接的旧任务 | 前提与待决定 | 状态 |
| --- | --- | --- | --- | --- | --- |
| glibc 与动态装载 | 按冻结配置构建 glibc 的原生 sysdeps（ADR-0009）、NPTL 与静态 TLS；rtld 的静态与动态 TLS（general-dynamic、local-dynamic 与 TLSDESC）；PT_INTERP 与 DT_NEEDED 装载、auxv（HWCAP 如实）、重定位后 W^X；dlopen、dlsym 与 dlclose 生命周期与回收；newlib 与 glibc 的并存与选择规则，newlib 只保留给最小静态剖面并写明停止扩展的条件 | CAP-22（动态链接）、IF-21 第 4、7 项、IF-22、DR29（新增制品的许可）、DR30 | `system/M07/T08`、`system/M07/T10`、`system/M07/T11`、`system/M11/T00`、`system/M11/T01` | `krepi/0.1/F01/T00` 的 exec 规则；`krepi/0.1/F01/T02` 的 [ADR-0034](../docs/decisions/0034-krepi-process-posix-linux-baseline.md)；0.2「线程、等待、上调与用户拷贝」「内存对象 v2」 | 未实例化 |
| 原生 POSIX/GNU | 按 `krepi/0.1/F01/T07` 的冻结清单交付进程、线程与信号语义（fork/posix_spawn→exec→wait，信号投递与返回保存浮点状态；进程、进程组与会话经环境进程服务）；文件、内存映射、locale 与时间语义（经 VFS）；原生兼容矩阵门，在合并镜像上于 QEMU 与 Pi 5 各一次脚本化复跑。原生层不提供 epoll、eventfd、timerfd、pidfd、mount（2026-10-15 的决定） | CAP-22（POSIX/GNU）、IF-21 第 3、8 项、IF-22 | `system/M10/T00`、`system/M10/T06`、`system/M10/T03` | `krepi/0.1/F01/T00` 的 exec 规则；`krepi/0.1/F01/T02`；0.3「存储栈」的 VFS | 未实例化 |
| 终端、shell 与本机工具链 | PTY 与 termios 服务；冻结清单选定的 shell 与基础工具（SH-1：bash 5.3 与 GNU 工具，[ADR-0034](../docs/decisions/0034-krepi-process-posix-linux-baseline.md) 决策 11）交互运行（管道、重定向、环境、作业控制）；设备本机 C/C++ 编译工具链（单一选定工具链，从只读系统映像装载），在设备上编译、链接并运行固定样例 | CAP-22（shell）、CAP-13 与 CAP-21 的前提、IF-22 | `system/M10/T01`、`system/M10/T04` | `krepi/0.1/F01/T00` 的 exec 规则（设备上编译的产物）；本机工具链选型的负责人 ADR | 未实例化 |
| 网络与 TLS | 网络协议栈与 TLS/密码库选型；QEMU virtio-net、选定协议栈的网络服务与 libc socket（IPv4、TCP、UDP）；IPv6 与 DNS；RP1 以太网 EL0 驱动（Pi 5 与 CM5 板，含 CM5 的 PHY；用途限开发板与实验台），DMA 经授权；CM5 板上的 Wi-Fi 驱动（CYW43455 经 `sdio2`，芯片固件随镜像；天线选择由固件还是驱动设置实机确认），DMA 经授权，在 CM5 板上验收；USB 设备模式驱动（DWC2），DMA 经授权，用户口是 USB-C 充电口，带盖服务口经切换器另有一路（[ADR-0049](../docs/decisions/0049-krepi-display-input-connections.md) 决策 6–8；决策 8 的前提由 [ADR-0050](../docs/decisions/0050-kyto-dwc2-device-port.md) 满足）；TLS 库与证书；网络校时；QEMU 与 Pi 5 的联网与恢复联合验收。兼容矩阵与语言工具链的 socket 行在 QEMU virtio-net 上验收 | CAP-17 的前提、CAP-20 的课堂传输前提、CAP-22（网络与 TLS）、IF-16 的传输前提、IF-22 | `system/M12/T00`、`system/M12/T01`、`system/M12/T02`、`system/M12/T03`、`system/M12/T04`、`system/M12/T05`、`system/M12/T06`；Wi-Fi 驱动与 USB 设备模式驱动为新增 | `krepi/0.1/F01/T04` 的连接方式 ADR（ADR-0049）；kyto 改 DB84（USB 设备模式部分，已由 ADR-0050 满足）；协议栈与 TLS 库选型的负责人 ADR | 未实例化 |
| 完整 C++、Go 与上游门 | C++ 异常、RTTI、iostream 与文件流；Rust、C、C++ 冻结上游测试门与 FFI、OOM、权限、故障、重复回收用例；冻结名单的第三方源码移植；Go 端口首个配置（`CGO_ENABLED=0`）、运行时扩展（G/M/P、GC、栈增长与异步抢占，经统一熵与挂钟接口）、netpoll 与 cgo、Go 标准库冻结包测试 | CAP-22（C++ 与 Go）、DR32 | `system/M07/T03`、`system/M07/T06`、`system/M07/T09`、`system/M07/T12`、`system/M07/T13`、`system/M07/T14`、`system/M07/T15` | 上游测试通过线与第三方项目名单由负责人确认 | 未实例化 |
| 完整 CPython 生态 | 原生 CPython 构建配方与按冻结标准库分区的运行报告，经统一熵与挂钟接口；目标上的 venv、ensurepip 与 pip（离线 wheelhouse 与 TLS 索引，依赖的来源按锁定的摘要核对）；C/C++ 原生扩展在设备上构建与导入，冻结生态样例包；完整配置下的 I/O、异常、停止、堆耗尽、重复回收、GUI 联动与保存重开场景；导入授权由 PAL 执行 | CAP-13、IF-14、DR31、整机流程 4 | `system/M14/T03`、`system/M14/T11`、`system/M14/T12`、`system/M14/T13` | `krepi/0.1/F01/T00` 的 exec 规则；0.3「存储栈」的只读系统映像；生态样例包名单由负责人确认 | 未实例化 |
| Lean 与形式化工作台 | 形式化系统与版本的负责人决定；冻结样例集在 QEMU 与 Pi 5 的 PF-C、PF-R、PF-K 三门；冻结 Lake 工程在设备上原生构建、运行、检查与离线重建（含外部 git 依赖、extern C 库、共享库目标、动态插件与调用子进程的 Lake 脚本；依赖的来源按锁定的摘要核对） | CAP-21、IF-14、整机流程 4 | `system/M14/T04`、`system/M14/T05` | `krepi/0.1/F01/T00` 的 exec 规则；形式化系统与版本的负责人 ADR；「终端、shell 与本机工具链」「网络与 TLS」 | 未实例化 |
| 平台 ABI/SDK v1 稳定契约 | 冻结生产段的 syscall 号（诊断段不进入稳定契约）、寄存器约定、错误码与 PAL 接口版本，号码永不复用，弃用、删除与主版本退役按 [ADR-0021](../docs/decisions/0021-krepi-object-abi-vm-execution.md) 的 AB-4；每个 syscall 与 PAL 接口有正反用例的合规测试；支持范围说明 v1，QEMU 与 Pi 5 分列；ABI 差异检查接入 `cargo xtask check`；真实 Python 与 PF-C→PF-R 加 PF-K 在发布配置上运行 | CAP-22、IF-10 | `system/M14/T06` | `krepi/0.1/F01/T01` 的 ABI 版本政策 | 未实例化 |
| 证明：新内核入口 | 0.4 新增内核入口的证明目标，例如 PT_INTERP 装载；0.2 新增的共享 futex、COW、共享 VM、文件后备映射与加执行权的入口由 0.2「证明：对象生命周期、等待与顺序组合」「证明：上下文、用户拷贝与私有 VM」承接。本阶段不能证明的入口登记为 OPEN，承接阶段不晚于 0.5 | 内核形式化 | 无（旧计划的交叉门表对这些入口写“无既有 V 任务”） | 对应功能条目登记的 OPEN 义务 | 未实例化 |

### 0.5 开放平台 II 与 1.0 门

- **主题**：Linux 兼容、桌面框架、外围生态与 1.0 联合验收。Linux 兼容建立在原生 POSIX 之上，没有原生能力依赖它，所以排在最后。
- **阶段门**：Linux 矩阵全 PASS；CAP-14–17、CAP-20 的 System 侧验收；1.0 联合验收与四条整机流程。
- **来自 0.1 的决策前提**：`krepi/0.1/F01/T00`（exec 的执行权规则，含 Linux 兼容环境）、`krepi/0.1/F01/T02`（Linux 兼容方式，[ADR-0034](../docs/decisions/0034-krepi-process-posix-linux-baseline.md)）、`krepi/0.1/F01/T04`（渲染路径的硬件一侧与连接方式，[ADR-0049](../docs/decisions/0049-krepi-display-input-connections.md)）。报告没有为本阶段列出证明条目；本阶段新增的 Linux ABI 入口按“同一阶段有证明条目或登记为 OPEN”的规则处理。

| 条目 | 内容 | 覆盖需求 | 承接的旧任务 | 前提与待决定 | 状态 |
| --- | --- | --- | --- | --- | --- |
| Linux 兼容 | Linux ABI 入口与 syscall，与原生 ABI 分开识别，Linux 调用作为同步上调交给进程内的兼容运行时，包括原生层不提供的 epoll、eventfd、timerfd、pidfd、mount；未修改的静态、动态与网络 Linux 程序，使用固定版本的 Linux 用户态库；Linux 矩阵门，沿用 0.4「原生 POSIX/GNU」的矩阵工具；Linux 路径的 CPython；官方 Linux aarch64 Lean/Lake 发行包经兼容层构建、运行与检查 | CAP-22（Linux 兼容）、IF-22 | `system/M10/T02`、`system/M10/T07`、`system/M10/T08`、`system/M14/T09` | `krepi/0.1/F01/T00` 的 exec 规则；`krepi/0.1/F01/T02` 的 Linux 兼容方式 ADR（[ADR-0034](../docs/decisions/0034-krepi-process-posix-linux-baseline.md)） | 未实例化 |
| 桌面框架 | 显示协议、桌面应用框架与 SDK 由 kosmo 规定与交付，本条目不再选型（[ADR-0033](../docs/decisions/0033-kosmo-long-term-plan.md)；显示协议见 [计划变更](krepi-id-migration.md#随-kosmo-显示栈定位的计划变更2026-11-09) 第 1 条）；框架平台后端改为 kosmo 定义的设备端口与传输端口在设备上的实现（集成入口）；SDK 打包为 sysroot 与平台 SDK（模板工程与开发文档属 kosmo 的框架 SDK）；两个真实桌面应用在 QEMU 与 Pi 5；未修改的 Linux 桌面程序经兼容层运行。本次只做与 IF-22、CAP-22 直接相关的替换，其余拆分与改名见 [0.2 前复核的输入](#02-前复核的输入kosmo-长期规划2026-11-09) | CAP-22（桌面应用框架的设备一侧）、IF-22 | `system/M13/T00`、`system/M13/T01`、`system/M13/T02`、`system/M13/T03`、`system/M13/T04` | `krepi/0.1/F01/T04` 的渲染路径硬件一侧的决定（ADR-0049 决策 3：CPU 软件渲染）；框架路线已由 ADR-0033 定，不另设选型 ADR | 未实例化 |
| 电脑伴侣与交换 | IF-16 文档与资源交换：版本、大小与类型校验，断连恢复与往返一致，更新与交换权限分层，受限模式下拒绝；备份与恢复；截图与报告导出；传输经 Wi-Fi 与 0.4 的网络栈，有线经 USB 设备模式（[ADR-0049](../docs/decisions/0049-krepi-display-input-connections.md) 决策 7、8，前提由 [ADR-0050](../docs/decisions/0050-kyto-dwc2-device-port.md) 满足） | CAP-17、IF-16 | `system/M19/T01`；备份、截图与导出为新增 | IF-16 规格的负责人 ADR；电脑端组件立项；kyto 改 DB84（有线传输，已由 ADR-0050 满足） | 未实例化 |
| 采集、外设控制与小组件 | IF-15 采集与设备流服务：设备与通道描述、采样时钟与时间戳、校准记录、丢样、断连与溢出的质量标记、有界缓冲与背压，模拟源先行，真实器件按 CBL 2 的全部通道类别验收（见本行“前提与待决定”）；面向用户脚本的受控 I/O SDK：权限、时序、停止后安全态；小组件脚本运行时：受限画布、脚本授权、绘制预算、保存恢复 | CAP-14、CAP-15、CAP-16、IF-08（采集盒所接整机 USB host 口的额度与保护）、IF-15 | `system/M19/T02`；受控 I/O SDK 与小组件运行时为新增 | IF-15 规格的负责人 ADR，输入是 kyto 的采集硬件能力输入包（kyto 目标全集「采集与扩展器件」，kyto 0.4 交，宜在本阶段实例化之前；未交付时该 ADR 的开工条件由 0.5 实例化的计划变更写明）；1.0 的采集范围按通道类别对标 CBL 2：三路模拟、两路数字、超声与光电门、pH 等化学探头，受控输出为两路逻辑电平输出，不含针脚兼容，对 krepi 一侧同样适用：真实器件判据与 IF-15 规格 ADR 的设备与通道描述都覆盖这些类别；IF-15 规格 ADR 不能把真实器件判据或设备与通道描述收窄到少于这些类别；要少于这些类别，须负责人另以 ADR 改写 ADR-0041 决策 31（护栏 1），不由 IF-15 规格 ADR 或实例化自行收窄；采集盒经 USB 的传输与设备类由 IF-15 规格 ADR 定（[ADR-0041](../docs/decisions/0041-kyto-long-term-plan.md) 决策 31）；真实器件判据以 kyto 目标全集「外置采集盒」（经 USB 接整机的采集与受控 I/O 盒）的原型为前提，原型在 IF-15 规格 ADR 之后，最早在 kyto 0.5，按前提浮动（ADR-0041 决策 29、30）；原型在本阶段门之前未交付的，真实器件判据由 0.5 实例化的计划变更写明去向，模拟源部分照常；采集器件选型随采集盒原型（kyto 目标全集「采集与扩展器件」）；小组件脚本语言选型（能力目录以 Lua 为参考路线） | 未实例化 |
| 学习活动 | 活动文档的权限分层（作者、参考答案、评分规则与作答数据隔离）、课堂分发与回收 | CAP-20 | `system/M19/T03` | CAP-20 产品规格的负责人 ADR；电脑端组件已立项；课堂传输经 Wi-Fi（ADR-0049 决策 7） | 未实例化 |
| 1.0 联合验收与整机流程 | 引用各依赖验收记录的平台联合验收清单与重跑报告；四条代表性整机流程；CAP 覆盖报告 | CAP-01–23 的 System 侧、整机流程 1–4 | `system/M14/T07`；整机流程与覆盖报告为新增 | 以 QUALIFIED 关闭须有负责人 ADR；能否凭冻结候选上的收据以 QUALIFIED 关闭也由该 ADR 定，0.5 实例化的计划变更写明这一问题（后备规则不预先决定）；整机流程在 kyto 横握的整机样机上；kyto 翻盖的整机进入 krepi 的验收另立条目，见 [翻盖接入 HIL 之后的第一次实例化](#翻盖接入-hil-之后的第一次实例化)「翻盖整机的接入与验收」，每次阶段实例化的计划变更写明翻盖的进入条件是否满足、纳入了哪些部分；翻盖的冻结候选（kyto 1.0）在 0.5 实例化时已在登记的实验台上的，它的整机流程与续航作为本条目中不进阶段门的部分，否则由 0.5 实例化的计划变更写明去向；合盖事件见 0.3「电源、热与生命周期设备」（[ADR-0041](../docs/decisions/0041-kyto-long-term-plan.md) 决策 36）；横握的定版、翻盖与采集盒在联合验收开跑时的取法由 ADR-0041 决策 38（后备规则）与 0.5 实例化定：横握在 kyto 1.0 的定版改了设计、换了整机配置号时，按护栏 7 在横握 1.0 的配置上复验，范围由 0.5 实例化定，配置号不变时不复验；没有采集盒原型时整机流程 3 的去向留到 0.5 实例化定 | 未实例化 |

### 阶段划分的取舍

以下取舍来自复核报告第 4 节，阶段号已按本文改写。

- **POSIX、glibc 与动态装载集中在 0.4。** R03 到 R06 用静态运行时和线程运行时就够。完整 CPython 和 Lean 需要的 POSIX、动态装载与网络在 0.4 一起交付；代价是 0.2、0.3 期间 Python 只有首个样例。
- **newlib 作为过渡。** 0.2 的线程运行时仍建在 newlib 上，换来 R04 与并行作业提前；0.4 有了 glibc 之后，newlib 只保留给最小静态剖面。负责人已决定（[ADR-0034](../docs/decisions/0034-krepi-process-posix-linux-baseline.md)）。
- **多核在 0.2。** 每个机制在单核版本之后、同一阶段内完成跨核版本，跨核行为不再堆进一个任务。Pi 5 四核持续负载需要温控，所以最小温控切片进 0.2。
- **只读系统映像先于可写文件系统。** CPython、Lean 与工具链只需要大容量只读装载；可写文件系统的断电恢复更难，单独验收，不挡运行时。
- **Linux 兼容最后。** 它建立在原生 POSIX 之上，没有原生能力依赖它。
- **架构决策在 0.1。** VM 模型、futex 身份与上调语义决定 0.2 的机制怎么写，威胁模型与完整性策略决定 0.2 的内存对象执行权、0.3 的安全设计与 0.4、0.5 的 exec 与动态装载，这些决定在 `krepi/0.1/F01` 作出；其中 futex 身份（私有与共享 futex 的键）与上调语义（用户 fault handler、异步上调与线程中断的投递与返回）由 `krepi/0.1/F01/T02` 的 [ADR-0034](../docs/decisions/0034-krepi-process-posix-linux-baseline.md) 写定。

### 0.2 前复核的已定输入（负责人 2026-11-08）

下列决定是 [从全集到里程碑](#从全集到里程碑) 第 5 项所说复核（ADR-0017 的复核条件）的输入，由该复核的负责人 ADR 写进对应条目与覆盖矩阵（护栏 1）；在那之前，对应条目不改。

- R04 例 2（绘图平移与缩放，不跨渐近线连线）移出 0.2「R04 交互闭环」，完整验收落在 0.5「1.0 联合验收与整机流程」或首个锁定 kalyx 不早于 `v0.7.0` 的条目；覆盖矩阵 CAP-04 行届时写明这一落点。
- R04 例 3 只验机制：一个持续输出或循环的隔离 worker，GUI 保持可编辑，输出有界，先取消、再强杀，文档保留源内容与终态；完整的 Python/证明版本落在整机流程 4。R04 锁定的 kalyx 是标签提交，不早于 `v0.3.0`；0.2 的第一个版本检查点以 R04 为目标。
- 0.3「整机验收」只验整机流程 1 中已有提供方的子集：定义参数与函数 → 公式与 Notes 同步 → 调整滑杆 → 撤销 → 保存重开，另一问题与 Scratchpad 不受影响；图形与表格移到 0.5。
- 0.2「并行作业，Python 与 Lean 首样例」的具名可拆分作业类型是 krepi 自己的“批量独立求值”；库内并行接口的嵌套额度用 worker 内的有界线程池验证，池的大小取 Job 授予的并行额度，不取 `available_parallelism()`。
- 0.5「学习活动」拆成「本地作答与自检」（前提只有 CAP-20 产品规格的负责人 ADR）与「教师端与课堂」（保留原来的前提）。
- 0.2「证明：SMP 原语与并发后端」中并发与 AArch64 系统语义后端的选型安排不变：仍由 0.2 的负责人 ADR 选定（该条目的“前提与待决定”）；0.2 实例化时，这个 ADR 排在 0.2 推进队列的第一位，DR35 的缺口作为比较输入。

### 0.2 前复核的输入：kosmo 长期规划（2026-11-09）

下列各项同样是 [从全集到里程碑](#从全集到里程碑) 第 5 项所说复核的输入，由复核的负责人 ADR 写进对应条目与覆盖矩阵（护栏 1）；在那之前，除与 ADR-0033 同一提交的替换外，对应条目不改。负责人 2026-11-08 确定 kosmo 的定位：kosmo 是 krepi 系统的桌面环境与桌面应用的 GUI 开发框架，承接显示协议与显示服务器、GUI 框架与 SDK、桌面环境一类的功能；krepi 保留内核、显示与输入驱动和设备授权、共享缓冲与 IPC，以及文档、Job、语言运行时、存储与使用限制的执行等非显示服务。负责人 2026-11-09 回答了 kosmo 长期规划的问题（[ADR-0033](../docs/decisions/0033-kosmo-long-term-plan.md)）；其中驱动与显示服务器的分界、停止键与 `krepi/0.1/F01/T04` 的范围已登记为 0.1 任务的已定输入（[计划变更](krepi-id-migration.md#随-kosmo-显示栈定位的计划变更2026-11-09)）。与 ADR-0033 同一提交的改动只在本文的需求目录、接口表、0.5「桌面框架」中与 IF-22、CAP-22 直接相关的替换、覆盖矩阵与跨项目条目（[随附变更](krepi-id-migration.md#随-kosmo-长期规划的随附变更2026-11-09)）；下列各项同样是上述复核的输入，对应条目到复核时改写（UD 编号指 kosmo 的 [发现登记](../progress/projects/kosmo-0.1.md#发现登记)）。各项按括注的来源读：负责人的回答（方向 n、A n、B nn、PR #263 第 n 条，见 ADR-0033）、设计定（随 ADR-0033 审阅）或 kosmo 的需求与提议；设计定与 kosmo 提议的部分由复核决定取舍：

- **0.2「文档与 GUI 桥接」。** 离屏 surface 与位图、字形资源上传、焦点代次、语义命令、系统剪贴板、视图生命周期与“把输入与显示驱动接到 surface、焦点与输入流”由 kosmo 的显示服务器与 GUI 框架交付，移出本条目；保留文档服务与内部格式、类型化共享值、受控重算与提交历史、静态应用登记（含 IF-11 的显示字段）、服务名册与 epoch、生命周期处置与默认放行的策略检查点；QEMU 协议闭环改为经 kosmo 的显示服务器；覆盖需求去掉 IF-13（其内容由已列的 IF-11、IF-12、IF-17 与 kosmo 的 IF-23 承接）；条目名由复核定（候选「文档服务与应用平台」）（来源：方向 4、A12 (a)；候选名设计定）。需求目录中 CAP-11 的“图片与字体以已解码位图或字形图集上传”只剩受限画布一类消费者，字体文件来自只读系统映像；CAP-12 的“系统剪贴板；焦点与语义命令”移到“不归 krepi 的部分”（剪贴板中介与焦点在 kosmo 的显示服务器，命令在框架），krepi 一侧留 Scratchpad 的隔离与保存（来源同上）。
- **0.2「设备权限、输入与显示」。** 显示与输入驱动以显示设备服务与输入设备服务（IF-24）提供，0.2 先做最小帧缓冲子集，覆盖需求加 IF-24；kosmo 的显示服务器是输入设备服务唯一的持有者，也是显示设备服务的持有者；krepi 的最小恢复客户端是显示设备服务的第二持有者，在 0.3 阶段门之前交付，只显示预渲染位图与状态码，不接输入、不做排版，放进本条目还是 0.3 的条目由复核定；输入设备服务的配置中登记保留停止键，长按由输入驱动识别、直通 root supervisor，“外壳或显示服务器无响应时停止仍有效”的判据落在本条目的驱动一段，以 HIL 收据证明；长按时长与紧急动作在测量之前由负责人定，时点与时延阈值相同，按 A8 的推荐在 0.2「R04 交互闭环」实例化时（来源：PR #263 第 2、3 条，A8 (c) 与 B07；落点的候选由复核定）。
- **0.2「R04 交互闭环」。** R04 的例子按本节开头六项中的第一、二项；电脑端集成入口中焦点协议的主机实现是 kosmo 显示服务器的主机后端，文档与 Job 的主机后端留在 krepi；覆盖需求去掉 IF-13；前提中的“CAS 为 kalyx 的固定提交”改为标签提交、不早于 `v0.3.0`（同上第二项，UD-15）；可锁定的 kosmo 固定提交是 kosmo 的设备首版 `v0.4.0-dev.1`，显示协议 v0 在该检查点冻结（来源：负责人 2026-11-08 的 R04 决定、A1 (a)；焦点协议的主机实现按方向 4）。
- **0.2 的决策前提。** “来自 0.1 的决策前提”之外，另以 kosmo 的显示协议与显示服务器设计 ADR、kosmo 设备端口与显示协议 v0 的固定提交为前提（kosmo 的提议，由复核决定取舍）。
- **0.3。** 「产品屏与键盘驱动」的“接到 0.2 的 surface、焦点与输入流”改为接到 IF-24 的设备服务，由 kosmo 的显示服务器消费。「EL0 可信基可执行规格」：root 的服务清单把输入设备服务独占授予 kosmo 的显示服务器，把显示设备服务授予它与最小恢复客户端；对象清单是否加会话策略与受限模式的检查点组件，由复核或 0.3 实例化定（UD-06）；补充 [ADR-0020](../docs/decisions/0020-krepi-threat-model-integrity.md) 的 GUI 威胁模型 ADR 是本条目实例化的输入（B54）；kosmo 可信核心的 A2 规格在 kosmo 自己的 Lean 工程中，不进 krepi 的验证工程（A6 (a)）。「安全生命周期」的受限模式规格以 kosmo 一侧的处理为输入：进入与退出时都清空系统剪贴板，受限期间抑制应用通知，截屏须策略允许并在图中带标记；受限模式标示所附的策略摘要短码由 krepi 给出（B58、A6 子项 (iii)、UD-30）。阶段门对 CAP-18、CAP-19 的验收包含 kosmo 的设备管理与受限模式界面（B09）；kosmo 可信核心四个状态机的 A2 收据与 CAP-23 的 kosmo 部分作为该门的输入（设计定，随 ADR-0033 审阅）。
- **0.4「原生 POSIX/GNU」与 0.5「Linux 兼容」。** 兼容服务所需的 AF_UNIX 与描述符传递（SCM_RIGHTS）、memfd 与文件封存、授权命名空间中与显示有关的路径写进「Linux 兼容」（UD-05）；原生层是否提供 AF_UNIX 与描述符传递由冻结清单定；Xwayland、D-Bus 守护进程、fontconfig 与软件 GL 等组件属于「Linux 兼容」的固定版本 Linux 用户态，由 krepi 打包并审查许可，kosmo 只交兼容服务与 portal：这一分工由 A10 的推荐默认推出、研究没有写明，是 kosmo 的需求，待 0.5 实例化确认；输入驱动另支持 USB 指点设备（兼容路径的指点输入，A10 子项 (iv)），落点最迟由 0.5 实例化定（Linux ABI 机制按方向 4，其余来源：A10、UD-05）。
- **0.5「桌面框架」。** 本次只做与 IF-22、CAP-22 直接相关的替换；复核时拆分与改名：Linux ABI 一侧并入「Linux 兼容」，平台 SDK 的应用打包可以移到 0.4「平台 ABI/SDK v1 稳定契约」，余下的是 kosmo 端口在设备上的实现、kosmo 一致性测试在 QEMU 与 Pi 5 的运行与联合验收；联合验收写作以 kosmo 框架构建的两个真实桌面应用，以及经 Linux 兼容与 kosmo 兼容服务运行的未修改 Linux 桌面程序，在 QEMU 与 Pi 5 运行（A10 (a)）；前提改为 kosmo 的设备端口、传输端口与兼容服务的固定提交，Linux 用户态组件的打包见上一项（拆分的写法设计定，随 ADR-0033 审阅）。
- **0.5「采集、外设控制与小组件」与需求目录的 CAP-05、CAP-14、CAP-17。** 小组件的受限画布与绘制预算移到“不归 krepi 的部分”（受限画布是 kosmo 显示协议中的对象，由 kosmo 的画布宿主光栅化），krepi 留脚本运行时的沙箱、脚本授权、安装登记与保存恢复，覆盖需求加 IF-26；CAP-05 的“拖动经焦点与输入投递”改为拖动经 kosmo 显示服务器的焦点与输入路由、作为语义编辑提交，krepi 一侧留几何对象作为文档类型化值；CAP-17 的“截图”分为采集与授权（截屏授权、受限模式检查与采集标示，在 kosmo）与导出和传输（随 CAP-17 的交换留在 krepi），打印的归属另定（kosmo 的 OD-U08）（来源：方向 4、B26；拆分的写法设计定，随 ADR-0033 审阅）。
- **kosmo 对 krepi 的新需求。** 以 kosmo 的固定提交登记为需求文档（同 IF-12 的做法），作为复核与实例化的输入：显示与输入设备服务（IF-24，含最小帧缓冲子集、持有者的交接与完成事件的时间来源）；共享缓冲上的撤权与租约，以及像素缓冲在提交时的封存（IF-19）；应用登记的显示字段（IF-11）；停止键的路由，以及显示服务器与 supervisor 之间前台会话的登记（0.2「文档与 GUI 桥接」，UD-32）；保留键长按之后的事件（0.2「设备权限、输入与显示」，属驱动的行为）；受限模式标示所附的策略摘要短码（0.3「安全生命周期」，UD-30）；内存压力信号（0.2「文档与 GUI 桥接」，UD-31）；输入驱动对 USB 指点设备的支持；Linux 兼容所需的 AF_UNIX、描述符传递与 memfd，以及兼容环境所需 Linux 用户态组件的打包。0.5 阶段门对 CAP-14–17、CAP-20 的验收以 kosmo 的界面部分为输入（kosmo 的提议，由复核决定取舍）。系统设置中属于 krepi 的只有文件服务的系统配置区与 powerbox 所用的 capability 转授（B56）。来源：A12 (a) 所列的新需求与 B56；各项的细节是 kosmo 的需求，由复核决定取舍。
- **集成入口与依赖方向。** kosmo 定义设备端口、客户端传输与作业、文档后端的端口和一致性测试；krepi 的集成入口以 submodule 锁定 kosmo 的标签提交，实现这些端口，构建设备上的二进制与主机 OS 后端，构建 kosmo 的 crate 时外部包版本与 kosmo 所锁标签提交上的锁文件一致（依赖集对齐，kalyx 是其中一项；这是 kosmo 一侧的需求，krepi 一侧随 0.2「R04 交互闭环」的实例化由负责人定，UD-03）；kosmo 不依赖 krepi 的 crate；到 0.4「平台 ABI/SDK v1 稳定契约」时复核是否改为 krepi 发布中立的协议 crate（来源：B25）；0.4「平台 ABI/SDK v1 稳定契约」时，kosmo 的平台后端接口与应用模型同步冻结为 v1（B11）。

### 翻盖接入 HIL 之后的第一次实例化

本节的条目不属某一个编号阶段：它在 kyto 翻盖的首台整机在登记的实验台上接入 HIL 之后的第一次阶段实例化中实例化。翻盖的首版整机样机在 kyto 0.4（[ADR-0041](../docs/decisions/0041-kyto-long-term-plan.md) 决策 2），赶在 0.4 实例化之前接入的进 0.4，否则进 0.5；0.5 实例化时翻盖仍未接入的，接入之后一部分的去向由 0.5 实例化的计划变更写明（同冻结候选一部分）。0.4、0.5 的实例化都核对本节，在计划变更中写明进入条件是否满足、纳入了哪些部分；纳入的部分按 [从全集到里程碑](#从全集到里程碑) 第 1 项实例化，其余部分留在本条目，状态写部分实例化。kyto 的门怎样读这些收据写在 ADR-0041 决策 38，本文不另写规则（护栏 4 不变）。当前阶段任务的“不含”列指向本节条目时写作“目标全集「翻盖整机的接入与验收」”；护栏 2 的写法由首次需要这样指向的实例化（0.2 起）的计划变更补入。

| 条目 | 内容 | 覆盖需求 | 承接的旧任务 | 前提与待决定 | 状态 |
| --- | --- | --- | --- | --- | --- |
| 翻盖整机的接入与验收 | kyto 翻盖的整机（CM5 加 kyto 自研载板，[ADR-0039](../docs/decisions/0039-kyto-form-families-and-cm5-platform.md)）进入 krepi 的验收，分三部分。接入之后：启动与冻结回归子集；翻盖载板的 overlay 与产品屏、键盘驱动在翻盖整机上的接入与 HIL 回归（驱动按族在 0.2「设备权限、输入与显示」或 0.3「产品屏与键盘驱动」交付，已交付的不重做，都未交付的在本条目）；以及 0.3「电源、热与生命周期设备」中的合盖事件一项（合盖信号的读入、合上与打开的事件交给 kosmo、休眠与唤醒的机制，HIL 经 kyto 的合盖注入）；这一子集的 HIL 收据就是 krepi 对翻盖的联测。冻结候选：翻盖的整机流程与续航在翻盖的冻结候选（kyto 1.0）上取得，内容同 0.3「整机验收」（整机热、电源与能耗，续航，整机流程 1；合盖休眠与唤醒的功能在接入之后一部分验收，冻结候选上要测合盖待机的能耗与续航时，作续航的一项，由 0.5 实例化取舍）；0.5 实例化时冻结候选已在登记的实验台上的，作为 0.5「1.0 联合验收与整机流程」中不进阶段门的部分，否则由 0.5 实例化的计划变更写明去向。1.0 之后：翻盖的发布修订（kyto 1.1）改了设计、换了整机配置号时，按护栏 7 在新的配置上复验冻结回归子集（kyto 一侧怎样引用见 ADR-0041 决策 38）；krepi 没有 0.5 之后的阶段，这一部分登记在本条目，落点由 kyto 1.1 的翻盖发布修订需要复验之前的第一次 krepi 计划变更写明（krepi 0.5 期间为 0.5 的计划变更，0.5 阶段门之后为其后的第一次计划变更） | IF-01（翻盖的板级设备树）、IF-04、IF-05（翻盖的产品屏与键盘）、IF-07（合盖事件）、IF-20（翻盖整机的 HIL 证据通道）、DR16（翻盖整机的登记行）、CAP-18、整机流程 1（翻盖的冻结候选） | 新增（自 0.5「1.0 联合验收与整机流程」拆出） | kyto 翻盖的首版整机样机（kyto 0.4：kyto 目标全集「CM5 载板首版」「外壳首版」「装配与散热」的翻盖部分，ADR-0041 决策 2）；kyto 目标全集「HIL 的 CM5 板型」中翻盖载板的板型描述与实验台接法（kyto 0.4）；kyto 目标全集「产品路径 HIL」的翻盖部分（矩阵注入、产品屏的相机采集与合盖注入，kyto 0.4）；合盖信号的定义（kyto 翻盖 0.3，ADR-0041 决策 36）；ktema 中该实验台的实例配置与版本登记表中翻盖整机的登记行；0.2「CM5 板级支持」与 0.3「整机验收」；冻结候选的部分以翻盖的冻结候选为前提（kyto 1.0：kyto 目标全集「CM5 载板修订与定版」「外壳定版」的翻盖部分）；纳入 1.0 联合验收时用版本登记表中最近的翻盖配置，配置号与成熟度写进 0.5 实例化的计划变更（ADR-0041 决策 38 的后备规则）；整机配置的常设与退役按 ADR-0041 决策 12 | 未实例化 |

## 覆盖矩阵

每一行是一项需求在 krepi 中的落点。状态取值：**0.1 已排**指 0.1 计划中有任务（执行状态见 0.1 状态页）；**已规划**指落在本文 0.2–0.5 的条目，未实例化；**跨项目**指 krepi 侧没有独立责任，见 [跨项目条目](#跨项目条目)；**停用**指接口清单已停用的编号，编号保留不复用。“待决定”列出影响该需求落点或范围的负责人决定：OD-K 编号登记在 0.1 状态页，标“ADR”的是条目内列出的决策。

| 需求 | 0.1 落点 | 0.2–0.5 落点 | 状态 | 待决定 |
| --- | --- | --- | --- | --- |
| CAP-01 | `krepi/0.1/F06/T00`、`krepi/0.1/F06/T01` | 0.2「文档与 GUI 桥接」「R04 交互闭环」「并行作业，Python 与 Lean 首样例」；0.3「多核收益与满载交互」；0.5「1.0 联合验收与整机流程」 | 0.1 已排、已规划 | — |
| CAP-02 | 同 CAP-01 | 同 CAP-01 | 0.1 已排、已规划 | — |
| CAP-03 | 同 CAP-01 | 同 CAP-01 | 0.1 已排、已规划 | — |
| CAP-04 | 同 CAP-01；`krepi/0.1/F01/T04`（渲染路径，ADR-0049） | 同 CAP-01 | 0.1 已排、已规划；绘图应用为跨项目 | — |
| CAP-05 | 同 CAP-04 | 同 CAP-01 | 0.1 已排、已规划；几何应用为跨项目 | kyklo 已建仓（ADR-0029），没有产品代码 |
| CAP-06 | 同 CAP-01 | 同 CAP-01 | 0.1 已排、已规划；表格组件为跨项目 | 表格组件尚无仓库 |
| CAP-07 | 同 CAP-01 | 同 CAP-01；0.2「线程化运行时、熵与挂钟」 | 0.1 已排、已规划；统计组件为跨项目 | 熵输出方式 ADR |
| CAP-08 | 同 CAP-01 | 同 CAP-01 | 0.1 已排、已规划；金融应用为跨项目 | 金融应用尚无仓库 |
| CAP-09 | — | 0.2「文档与 GUI 桥接」「R04 交互闭环」；0.5「1.0 联合验收与整机流程」 | 已规划 | — |
| CAP-10 | — | 同 CAP-09 | 已规划 | — |
| CAP-11 | — | 同 CAP-09 | 已规划 | — |
| CAP-12 | — | 同 CAP-09 | 已规划 | — |
| CAP-13 | — | 0.2「并行作业，Python 与 Lean 首样例」；0.4「完整 CPython 生态」及其前提「glibc 与动态装载」「终端、shell 与本机工具链」「网络与 TLS」 | 已规划 | Python 引擎与版本 ADR |
| CAP-14 | — | 0.3「安全生命周期」（安装登记）；0.5「采集、外设控制与小组件」 | 已规划 | 小组件脚本语言选型 |
| CAP-15 | — | 0.5「采集、外设控制与小组件」 | 已规划 | IF-15 规格 ADR（输入为 kyto 目标全集「采集与扩展器件」的采集硬件能力输入包，kyto 0.4；真实器件判据覆盖 CBL 2 的全部通道类别，ADR-0041 决策 31）；采集器件选型与采集盒原型（kyto 目标全集「采集与扩展器件」「外置采集盒」，原型最早 kyto 0.5，按前提浮动） |
| CAP-16 | — | 0.5「采集、外设控制与小组件」 | 已规划 | 扩展器件选型与受控输出的硬件（kyto 目标全集「采集与扩展器件」「外置采集盒」：两路逻辑电平输出，原型最早 kyto 0.5，按前提浮动） |
| CAP-17 | `krepi/0.1/F01/T04`（连接方式，ADR-0049） | 0.4「网络与 TLS」；0.5「电脑伴侣与交换」 | 0.1 已排、已规划 | IF-16 规格 ADR |
| CAP-18 | `krepi/0.1/F01/T00`（更新完整性的决定）、`krepi/0.1/F01/T03`、`krepi/0.1/F01/T05` | 0.3「存储栈」「电源、热与生命周期设备」「安全生命周期」「整机验收」；「翻盖整机的接入与验收」（合盖事件；翻盖的冻结候选） | 0.1 已排、已规划；设备管理界面为跨项目（kosmo） | kyto 电源选型 ADR（`kyto/0.1/E00/T02`）；kyto 的装配与散热（kyto 目标全集「装配与散热」：横握 kyto 0.3 按外壳版本的可持续功率，作 0.3「电源、热与生命周期设备」过热阈值与降级动作的负责人 ADR 的输入，宜在该 ADR 之前；0.3 实例化时未交付的，该 ADR 先以 kyto 0.2 的裸板热为输入，并写明按外壳版本复核，交付后由计划变更复核阈值；翻盖 kyto 0.4） |
| CAP-19 | `krepi/0.1/F01/T00`（执行权与撤回规则的决定） | 0.2「文档与 GUI 桥接」（检查点）；0.3「安全生命周期」 | 0.1 已排、已规划；界面与受限状态的可信标示为跨项目（kosmo） | — |
| CAP-20 | — | 0.4「网络与 TLS」（课堂传输的前提）；0.5「学习活动」 | 已规划 | CAP-20 产品规格 ADR |
| CAP-21 | — | 0.2「并行作业，Python 与 Lean 首样例」；0.4「Lean 与形式化工作台」 | 已规划 | 形式化系统与版本 ADR |
| CAP-22 | `krepi/0.1/F01/T01`、`krepi/0.1/F01/T02`、`krepi/0.1/F01/T07`、`krepi/0.1/F03`（含 `krepi/0.1/F03/T05`、`krepi/0.1/F03/T06`）、`krepi/0.1/F04`（含 `krepi/0.1/F04/T05`–`krepi/0.1/F04/T07`）、`krepi/0.1/F05`（含 `krepi/0.1/F05/T02`） | 0.2「线程、等待、上调与用户拷贝」「内存对象 v2」「线程化运行时、熵与挂钟」；0.3「安全生命周期」；0.4 全部功能条目；0.5「Linux 兼容」「桌面框架」（设备一侧与联合验收） | 0.1 已排、已规划；桌面应用框架与 SDK、显示协议与 Linux 桌面程序的显示兼容为跨项目（kosmo） | — |
| CAP-23 | `krepi/0.1/F01/T06`、`krepi/0.1/F03`（按多核设计） | 0.2「SMP 内核与合并镜像」「并行作业，Python 与 Lean 首样例」「共享结构的主机有界交错检查」「CM5 板级支持」（CM5 四核的启动、回归子集与最小温控切片）；0.3「多核收益与满载交互」「证明：SMP 组合与进展」 | 0.1 已排、已规划 | — |
| 内核形式化 | `krepi/0.1/V00`–`krepi/0.1/V11` | 0.2 的 9 个证明与验证条目（「证明：对象生命周期、等待与顺序组合」「证明：上下文、用户拷贝与私有 VM」「证明：SMP 原语与并发后端」「证明门的预算、复用与进展登记」「证明：设备授权与 IRQ 路由」「证明：启动、板级汇编与 unsafe 站点」「证明：cache/TLB 原语与缓存维护范围」「证明：规格测试与变异工具」「差分随机测试推广决定」）与「共享结构的主机有界交错检查」；0.3 三个证明条目与「EL0 可信基可执行规格」；0.4「证明：新内核入口」 | 0.1 已排、已规划 | 并发后端 ADR；启动汇编证明方法 ADR；二进制对应方法 ADR |
| 整机流程 1 交互数学文档 | — | 0.3「整机验收」；0.5「1.0 联合验收与整机流程」；「翻盖整机的接入与验收」（翻盖的冻结候选） | 已规划 | — |
| 整机流程 2 几何探索 | — | 0.5「1.0 联合验收与整机流程」 | 已规划；几何应用为跨项目 | kyklo 已建仓（ADR-0029），没有产品代码 |
| 整机流程 3 科学实验 | — | 0.5「1.0 联合验收与整机流程」 | 已规划 | 采集器件选型与采集盒（kyto 目标全集「采集与扩展器件」「外置采集盒」：输入包 kyto 0.4，原型最早 kyto 0.5，按前提浮动；没有原型时按 0.5「1.0 联合验收与整机流程」的前提） |
| 整机流程 4 编程与证明 | — | 0.4「完整 CPython 生态」「Lean 与形式化工作台」；0.5「1.0 联合验收与整机流程」 | 已规划 | — |
| IF-01 | `krepi/0.1/F02/T00`–`krepi/0.1/F02/T03` | 0.2「SMP 内核与合并镜像」（次核）、「设备权限、输入与显示」（DMA）、「CM5 板级支持」（CM5 的启动与设备描述）；「翻盖整机的接入与验收」（翻盖的板级设备树） | 0.1 已排、已规划 | — |
| IF-02 | `krepi/0.1/F03/T04`（内核抢占）、`krepi/0.1/F04/T05`（受控停止）、`krepi/0.1/F06/T00`、`krepi/0.1/F06/T01` | 0.2「并行作业，Python 与 Lean 首样例」；0.2「线程、等待、上调与用户拷贝」（求值中途的协作取消） | 0.1 已排、已规划 | — |
| IF-03 | — | — | 跨项目 | — |
| IF-04 | `krepi/0.1/F01/T04`（输入栈，ADR-0049） | 0.2「设备权限、输入与显示」（含 HIL 输入注入）「文档与 GUI 桥接」「CM5 板级支持」（CM5 的 USB 拓扑）；0.3「产品屏与键盘驱动」（后移时）；「翻盖整机的接入与验收」（翻盖的产品键盘驱动） | 0.1 已排、已规划；整机的产品路径 HIL 为跨项目（kyto，ADR-0041 决策 36） | kyto 键盘选型 ADR（横握 `kyto/0.1/E00/T01`、翻盖 `kyto/0.1/E00/T04`，ADR-0039）；0.2 实例化时的样件条件（ADR-0031） |
| IF-05 | `krepi/0.1/F01/T04`（显示栈，ADR-0049） | 0.2「设备权限、输入与显示」（含 HIL 显示采集）「文档与 GUI 桥接」；0.3「电源、热与生命周期设备」（背光）、「产品屏与键盘驱动」（后移时）；「翻盖整机的接入与验收」（翻盖的产品屏驱动） | 0.1 已排、已规划；整机的产品路径 HIL 为跨项目（kyto，ADR-0041 决策 36） | kyto 产品屏选型 ADR（横握 `kyto/0.1/E00/T00`、翻盖 `kyto/0.1/E00/T03`，ADR-0039）；0.2 实例化时的样件条件（ADR-0031） |
| IF-06 | `krepi/0.1/F01/T03`、`krepi/0.1/F04/T01`（文件与块服务） | 0.3「存储栈」（含 CM5 的 eMMC） | 0.1 已排、已规划 | — |
| IF-07 | `krepi/0.1/F01/T05` | 0.2「SMP 内核与合并镜像」（最小温控切片）「CM5 板级支持」（CM5 的最小温控切片）；0.3「电源、热与生命周期设备」「整机验收」；「翻盖整机的接入与验收」（合盖事件） | 0.1 已排、已规划 | kyto 电源选型 ADR（`kyto/0.1/E00/T02`，两族一份） |
| IF-08 | `krepi/0.1/F02/T03` | 0.2「设备权限、输入与显示」「CM5 板级支持」（CM5 的调试 UART；RP1 xHCI 上的对外 USB host 口）；0.3「电源、热与生命周期设备」（RP1 GPIO 服务）；0.5「采集、外设控制与小组件」（采集盒所接整机 USB host 口的额度与保护） | 0.1 已排、已规划 | kyto 的器件选型（`kyto/0.1/E00`）；整机对外接口的电气与预留（kyto 目标全集「调试与扩展接口」，横握 kyto 0.3、翻盖 kyto 0.4，ADR-0041 决策 29） |
| IF-09 | — | — | 跨项目（kyto，ADR-0031、ADR-0036） | — |
| IF-10 | `krepi/0.1/F01/T01`、`krepi/0.1/F03`（含 `krepi/0.1/F03/T05`、`krepi/0.1/F03/T06`）、`krepi/0.1/F04/T00`、`krepi/0.1/F04/T02`、`krepi/0.1/F04/T05`、`krepi/0.1/F04/T06`、`krepi/0.1/F05/T00`；证明：`krepi/0.1/V05`、`krepi/0.1/V06`、`krepi/0.1/V08` | 0.2「线程、等待、上调与用户拷贝」「内存对象 v2」；0.4「平台 ABI/SDK v1 稳定契约」 | 0.1 已排、已规划 | — |
| IF-11 | `krepi/0.1/F06/T00` | 0.2「文档与 GUI 桥接」（应用登记与生命周期）、「并行作业，Python 与 Lean 首样例」（跨核配额与嵌套额度）；0.3「EL0 可信基可执行规格」（Job 的取消与回收状态机） | 0.1 已排、已规划；启动、切换与生命周期的呈现为跨项目（kosmo） | — |
| IF-12 | — | 0.2「文档与 GUI 桥接」 | 已规划 | CAS 与 kosmo 的值表示需求 |
| IF-13 | — | —（0.2「文档与 GUI 桥接」「R04 交互闭环」的覆盖需求仍写 IF-13，按 [0.2 前复核的输入](#02-前复核的输入kosmo-长期规划2026-11-09) 在复核时去掉） | 停用 | — |
| IF-14 | — | 0.2「并行作业，Python 与 Lean 首样例」；0.4「完整 CPython 生态」「Lean 与形式化工作台」 | 已规划 | Python 引擎与版本 ADR |
| IF-15 | — | 0.5「采集、外设控制与小组件」（真实器件覆盖 CBL 2 的全部通道类别，ADR-0041 决策 31） | 已规划 | IF-15 规格 ADR（设备与通道描述覆盖这些类别） |
| IF-16 | `krepi/0.1/F01/T04`（连接方式，ADR-0049） | 0.4「网络与 TLS」（传输前提）；0.5「电脑伴侣与交换」 | 0.1 已排、已规划 | IF-16 规格 ADR |
| IF-17 | `krepi/0.1/F01/T00`（执行权前提的决定） | 0.2「文档与 GUI 桥接」（默认放行的检查点）；0.3「安全生命周期」（受限模式） | 0.1 已排、已规划；受限状态的可信标示为跨项目（kosmo） | — |
| IF-18 | `krepi/0.1/F04/T01`、`krepi/0.1/F04/T02`、`krepi/0.1/F04/T05`、`krepi/0.1/F05/T02`；证明：`krepi/0.1/V09`、`krepi/0.1/V11` | 0.2「文档与 GUI 桥接」（Job 与文档的恢复边界）；0.3「安全生命周期」（签名更新与恢复介质）、「EL0 可信基可执行规格」（root 的服务清单校验与初始授权） | 0.1 已排、已规划 | — |
| IF-19 | `krepi/0.1/F01/T03`（设备信任模型与 0.1 切片的授权方式）、`krepi/0.1/F04/T06`（QEMU 的最小 EL0 设备授权）、`krepi/0.1/F05/T02`（Pi 5 UART10） | 0.2「设备权限、输入与显示」「证明：设备授权与 IRQ 路由」；0.3「EL0 可信基可执行规格」（共享队列协议、无 IOMMU 的 DMA 驱动） | 0.1 已排、已规划 | — |
| IF-20 | `krepi/0.1/F00`（收据入库与 CI、HIL 证据通道） | 0.2「设备权限、输入与显示」（HIL 输入注入与显示采集：输入→呈现、取消→终态的时间戳）「CM5 板级支持」（CM5 的 HIL 证据通道）；0.3「多核收益与满载交互」（满载下的输入→呈现，证据经 0.2 的 HIL 通道）「质量与性能」「整机验收」（横握样机的 HIL 证据通道）；「翻盖整机的接入与验收」（翻盖整机的 HIL 证据通道） | 0.1 已排、已规划；显示服务器的追踪点为跨项目（kosmo）；整机的产品路径 HIL 为跨项目（kyto，ADR-0041 决策 36）；HIL 工具与注入、采集设备为跨项目（kyto，ADR-0036）；CM5 的板型描述为跨项目（kyto，ADR-0039） | — |
| IF-21 | `krepi/0.1/F03/T06`、`krepi/0.1/F05/T00`、`krepi/0.1/F06/T01`；证明：`krepi/0.1/V03` | 逐项见 [IF-21 浮点环境的九项要求](#if-21-浮点环境的九项要求) | 0.1 已排、已规划 | 第 10 项未决（CAS 侧连接定理） |
| IF-22 | `krepi/0.1/F01/T02`（基线选型）、`krepi/0.1/F01/T07`（冻结清单） | 0.4「glibc 与动态装载」「原生 POSIX/GNU」「终端、shell 与本机工具链」「网络与 TLS」；0.5「Linux 兼容」「桌面框架」（Linux ABI 机制；用户态组件的打包待 0.5 实例化确认） | 0.1 已排、已规划；兼容服务与 portal 为跨项目（kosmo） | — |
| IF-23 | — | — | 跨项目（kosmo 规定；krepi 侧的传输与身份见 IF-10，缓冲共享见 IF-19） | — |
| IF-24 | `krepi/0.1/F01/T03`（扫描缓冲的分配与持有者）、`krepi/0.1/F01/T04`（显示与输入驱动的形态，ADR-0049） | 0.2「设备权限、输入与显示」（最小帧缓冲子集）；0.3「产品屏与键盘驱动」（后移时）；条目的覆盖需求在复核时加 IF-24 | 0.1 已排、已规划 | `krepi/0.1/F01/T03` 的 [ADR-0035](../docs/decisions/0035-krepi-storage-boot-device-trust.md)（扫描缓冲是显示设备服务的 DMA 缓冲，决策 8） |
| IF-25 | — | — | 跨项目（kalyx、kosmo、kamp、kyklo、krino） | — |
| IF-26 | — | 0.5「采集、外设控制与小组件」（脚本运行时一侧）；条目的覆盖需求在复核时加 IF-26 | 已规划 | IF-26 的规定者；小组件脚本语言选型 |
| DR01 | `krepi/0.1/F04/T01`、`krepi/0.1/F04/T04` | — | 0.1 已排 | — |
| DR02 | `krepi/0.1/F03/T00`、`krepi/0.1/F04/T03`、`krepi/0.1/F04/T07` | — | 0.1 已排 | — |
| DR03 | `krepi/0.1/F03/T01`、`krepi/0.1/F03/T03`、`krepi/0.1/F03/T05`、`krepi/0.1/F04/T00`、`krepi/0.1/F04/T03`、`krepi/0.1/F04/T05` | 0.2「线程、等待、上调与用户拷贝」「内存对象 v2」 | 0.1 已排、已规划 | — |
| DR04 | `krepi/0.1/F04/T09` | 0.2「证明门的预算、复用与进展登记」（栈最坏界义务） | 0.1 已排、已规划 | OD-K08（调用图工具） |
| DR05 | `krepi/0.1/F01/T03`（启动包与 Pi 5 布局的决定）、`krepi/0.1/F04/T07`（入口缓存维护不假定映像大小，启动包装载） | 0.2「证明：cache/TLB 原语与缓存维护范围」（入口缓存维护范围的证明）；0.3「存储栈」（只读系统映像卷装载） | 0.1 已排、已规划 | — |
| DR06 | `krepi/0.1/F03/T00`（测试向量）、`krepi/0.1/V02`（规格与变异） | — | 0.1 已排 | — |
| DR07 | `krepi/0.1/F02/T01` | — | 0.1 已排 | — |
| DR08 | `krepi/0.1/F02/T02` | — | 0.1 已排 | — |
| DR09 | `krepi/0.1/F02/T01`、`krepi/0.1/V01`（不可信 DTB 的有界解析） | — | 0.1 已排 | — |
| DR10 | `krepi/0.1/F02/T02` | — | 0.1 已排 | — |
| DR11 | `krepi/0.1/F01/T03`、`krepi/0.1/V00/T04`、`krepi/0.1/V00/T10` | 0.2「证明：cache/TLB 原语与缓存维护范围」；0.3「证明：二进制对应与发布声明」（沿用 `tcb.json`） | 0.1 已排、已规划 | — |
| DR12 | `krepi/0.1/F02/T02`、`krepi/0.1/F02/T03` | — | 0.1 已排 | — |
| DR13 | `krepi/0.1/F02/T03` | 0.2「设备权限、输入与显示」（bus master 与入站窗口） | 0.1 已排、已规划 | — |
| DR14 | `krepi/0.1/F02/T03` | 0.2「设备权限、输入与显示」（首个中断配置） | 0.1 已排、已规划 | 首个中断配置 ADR |
| DR15 | `krepi/0.1/F02/T02` | — | 0.1 已排 | — |
| DR16 | `krepi/0.1/F00/T04`、`krepi/0.1/F02` | 之后每次升级按护栏 7 复验；CM5 的登记行在 0.2「CM5 板级支持」，横握样机的登记行在 0.3「整机验收」，翻盖整机的登记行在「翻盖整机的接入与验收」 | 0.1 已排、已规划；固件版本核对的判定原语为跨项目（kyto，ADR-0036） | — |
| DR17 | `krepi/0.1/F00/T04`（实验台登记与 Pi 5 收据的取得） | 0.2「CM5 板级支持」（CM5 实验台；0.2 起一台主机两个实例，Pi 5 与 CM5 IO Board，ADR-0041 决策 35）；0.3「存储栈」（SD 写入与识别） | 0.1 已排、已规划；独立确认与网络启动核对的工具为跨项目（kyto，ADR-0036） | — |
| DR18 | — | 0.2「SMP 内核与合并镜像」 | 已规划 | — |
| DR19 | — | 0.2「SMP 内核与合并镜像」「证明：SMP 原语与并发后端」 | 已规划 | 并发后端 ADR |
| DR20 | `krepi/0.1/F04/T04`（单镜像检查） | 0.2「SMP 内核与合并镜像」「CM5 板级支持」（四核镜像带温控切片、单镜像） | 0.1 已排、已规划 | — |
| DR21 | `krepi/0.1/F01/T03` | 0.3「存储栈」 | 0.1 已排、已规划 | — |
| DR22 | `krepi/0.1/F01/T03`、`krepi/0.1/F04/T06`（VirtIO 的 EL1 固定 DMA 区）、`krepi/0.1/V00/T04`、`krepi/0.1/V00/T10` | 0.2「设备权限、输入与显示」；0.3「证明：内存、页表、设备与 DMA」「证明：二进制对应与发布声明」「EL0 可信基可执行规格」（无 IOMMU 的 DMA 驱动） | 0.1 已排、已规划 | — |
| DR23 | `krepi/0.1/F01/T00`（完整性策略的决定）、`krepi/0.1/F01/T03` | 0.3「存储栈」「安全生命周期」 | 0.1 已排、已规划 | — |
| DR24 | `krepi/0.1/F01/T06` | 0.2「SMP 内核与合并镜像」「证明：SMP 原语与并发后端」 | 0.1 已排、已规划 | — |
| DR25 | `krepi/0.1/F01/T06`、`krepi/0.1/F03`（按多核设计） | 0.2「SMP 内核与合并镜像」；0.3「证明：SMP 组合与进展」 | 0.1 已排、已规划 | — |
| DR26 | `krepi/0.1/F05/T00` | — | 0.1 已排 | — |
| DR27 | `krepi/0.1/F05/T00` | — | 0.1 已排 | — |
| DR28 | `krepi/0.1/F00/T01` | — | 0.1 已排 | OD-K02 |
| DR29 | `krepi/0.1/F05/T00`（SDK 包） | 0.2「线程化运行时、熵与挂钟」「CM5 板级支持」（板级源文件的许可）；0.4「glibc 与动态装载」（新增制品） | 0.1 已排、已规划 | — |
| DR30 | — | 0.2「线程、等待、上调与用户拷贝」（原生原语）；0.4「glibc 与动态装载」 | 已规划 | — |
| DR31 | — | 0.4「完整 CPython 生态」 | 已规划 | — |
| DR32 | `krepi/0.1/F04/T03`（VM reserve/commit/decommit） | 0.2「线程、等待、上调与用户拷贝」；0.4「完整 C++、Go 与上游门」 | 0.1 已排、已规划 | — |
| DR33 | `krepi/0.1/F03/T06`、`krepi/0.1/F05/T00`、`krepi/0.1/F06/T01` | 逐项见 IF-21 表 | 0.1 已排、已规划 | 第 10 项未决 |
| DR34 | `krepi/0.1/F01/T06`、`krepi/0.1/V00/T00`、`krepi/0.1/V00/T09`、`krepi/0.1/V01`–`krepi/0.1/V11`（精化行的内核写法资格用例） | 0.2「证明：SMP 原语与并发后端」 | 0.1 已排、已规划 | — |
| DR35 | — | 0.2「证明：SMP 原语与并发后端」 | 已规划 | 并发后端 ADR |
| DR36 | `krepi/0.1/V00/T00`（心跳遥测）、`krepi/0.1/V00/T06`（目标时间预算） | 0.2「证明门的预算、复用与进展登记」（只写影子、开启复用读取、心跳增量与心跳阈值） | 0.1 已排、已规划 | 开启复用读取（ADR 与影子期证据）；心跳阈值 |
| DR37 | `krepi/0.1/V00/T09`（注册表从空开始，`legacy.json` 按设计为空，未证函数登记在 `open.json`） | — | 0.1 已排 | — |
| DR38 | `krepi/0.1/V00/T04`、`krepi/0.1/V00/T09`、`krepi/0.1/V00/T10`、`krepi/0.1/V01`–`krepi/0.1/V11` | 0.2「证明：启动、板级汇编与 unsafe 站点」；0.3「证明：二进制对应与发布声明」 | 0.1 已排、已规划 | — |
| DR39 | `krepi/0.1/V00/T00`、`krepi/0.1/V00/T07` | 0.2「证明门的预算、复用与进展登记」（第二宿主平台） | 0.1 已排、已规划 | ADR-0018（已决定：CI 为托管 linux-aarch64，本地迭代为 darwin-arm64） |
| DR40 | `krepi/0.1/V00/T00`（资格用例取自 CAS 项目，口径见 ADR-0023 决策 2；不另做两边对照） | — | 0.1 已排 | — |
| DR41 | `krepi/0.1/F00` | — | 0.1 已排 | — |
| DR42 | `krepi/0.1/V00/T05` | — | 0.1 已排 | — |
| DR43 | `krepi/0.1/V00/T00` | — | 0.1 已排 | — |
| DR44 | `krepi/0.1/F00/T01` | 0.3「证明：二进制对应与发布声明」（可复现镜像） | 0.1 已排、已规划 | — |
| DR45 | `krepi/0.1/F00`、`krepi/0.1/F03/T02`、`krepi/0.1/F03/T03`、`krepi/0.1/F03/T04`、`krepi/0.1/F03/T06`、`krepi/0.1/F04/T01`、`krepi/0.1/F06/T00`、`krepi/0.1/F06/T01` | 0.2「SMP 内核与合并镜像」；0.3「质量与性能」 | 0.1 已排、已规划；HIL 工具测试的时间无关为跨项目（kyto，`kyto/0.1/H00/T00` D5，ADR-0036） | — |
| DR46 | `krepi/0.1/F00/T05` | 0.3「质量与性能」（根因） | 0.1 已排、已规划 | — |
| DR47 | — | 0.3「多核收益与满载交互」 | 已规划 | 测量阈值 |
| DR48 | `krepi/0.1/F00/T03` | — | 0.1 已排 | — |
| 过程类：实现仓库文档漂移 | `krepi/0.1/F00/T01`（文档与链接检查） | — | 0.1 已排 | — |
| 过程类：Linear 同步或停用 | — | — | 待决定 | OD-K05 |

## 跨项目条目

下表列出 krepi 依赖其他项目交付的内容。CAS 由 kalyx 提供（[ADR-0024](../docs/decisions/0024-kalyx-refoundation.md)，计划见 [kalyx 交付计划](kalyx.md)）；锁定的 CAS 源码是 kalyx 的公开 MIT 提交，含它的 R03 镜像同其他镜像一样公开（OD-K09 取 (b)），casxi-cas 冻结并保持私有；硬件由 kyto（电气、结构与 HIL；原 kyma 按 [ADR-0036](../docs/decisions/0036-kyma-into-kyto-and-hil.md) 并入并归档）承担，仓库在 ADR-0031 合入之后建立（2026-11-10 按 ADR-0036 决策 12 转公开），kyto 0.1 做比较与选型（[ADR-0031](../docs/decisions/0031-kyma-kyto-hardware-line.md)），并交付 HIL 工具首版（kyto 0.1「HIL 首版」`kyto/0.1/H00`，ADR-0036 决策 4–9）；首个产品有横握与翻盖两个形态族，横握领先一版，两族的首版整机样机都是 CM5 加 kyto 自研载板（[ADR-0039](../docs/decisions/0039-kyto-form-families-and-cm5-platform.md)，修订 ADR-0004），kyto 0.1 的产品屏与键盘每族各有一个选型任务，电源一个任务覆盖两族。

| 项目 | 条目 | krepi 需要的内容 | krepi 落点 | 时间与决定 |
| --- | --- | --- | --- | --- |
| CAS（kalyx） | R03 的 CAS 程序 | 可锁定的标签提交（R02 锁定为 `v0.1.0`，R03 锁定为 `v0.3.0`）、R02 算例冻结清单、接受截止时间与取消的公开命令入口、可在 krepi 上作为 EL0 程序构建的串口 CAS 程序；`v0.3.0` 另有 IF-21 第 5、6 项检查所需的 binary64 标量库入口 | `krepi/0.1/F04/T07`（锁定 `v0.1.0` 与资源测量）、`krepi/0.1/F06/T01`（锁定 `v0.3.0`） | kalyx `v0.1.0`、`v0.3.0`（KD-33 取 (b)） |
| CAS | CAS 数学正确性 | 由 kalyx 按自己的规格与证明门自验；krepi 只运行锁定提交的 CAS 程序并核对输出一致，不验证其数学结果 | `krepi/0.1/F06/T01` 的“不含”列 | — |
| CAS | IF-02 求值 | 输入与上下文版本、结构化结果与错误、算法预算与取消检查点；数学核心不依赖特定执行器 | `krepi/0.1/F06/T00`；0.2「并行作业，Python 与 Lean 首样例」 | — |
| CAS | IF-21 浮点环境 | CAS binary64 逐位夹具（第 8 项）；第 10 项的连接定理（未决） | 0.2「R04 交互闭环」 | — |
| CAS | IF-12 值表示 | 值表示需求以固定提交登记 | 0.2「文档与 GUI 桥接」 | — |
| CAS | 形式化工具 | CAS 项目（冻结于 `f2d2fba`）的资格用例、`cargo xtask formal` 命令族与目录布局，作为参考与照抄来源（[ADR-0023](../docs/decisions/0023-krepi-proof-gate.md)），在 krepi 中以 MIT 发布（ADR-0018）；冻结后不再两边对照，kalyx 用 krepi 的工具与资格用例（DR40，ADR-0024），在固定的 krepi 提交上照抄 | `krepi/0.1/V00/T00` | OD-C01 取照抄（[ADR-0028](../docs/decisions/0028-kalyx-0.2-instantiation.md)） |
| 桌面环境与 GUI 框架（kosmo） | R04 | 可锁定的固定提交，在 krepi 上用 Rust `std` 构建，在 Pi 5 开发显示上跑应用平台设计的端到端例子（例 2 移出 R04、例 3 只验机制，见 [0.2 前复核的已定输入](#02-前复核的已定输入负责人-2026-11-08)） | 0.2「R04 交互闭环」 | — |
| kosmo | 原 IF-13 的分工（IF-13 已停用） | surface、焦点与焦点代次、语义命令、剪贴板中介、撤销命令、分屏布局策略、编辑模型与排版，以及外壳的全局停止与切换界面归 kosmo；krepi 提供 supervisor 的控制端点与只能停止所属会话的受限停止 capability、应用登记与生命周期的机制（IF-11）、文档服务与 Job（IF-11、IF-12）、显示与输入设备服务（IF-24）与共享缓冲（IF-19） | 0.2「文档与 GUI 桥接」「设备权限、输入与显示」 | [ADR-0033](../docs/decisions/0033-kosmo-long-term-plan.md)；条目内容随 0.2 前复核改写 |
| kosmo | IF-12 值表示 | 值表示需求以固定提交登记 | 0.2「文档与 GUI 桥接」 | — |
| kosmo | 显示服务器与 GUI 框架 | 显示协议（IF-23，附与 Wayland 的对照表）、显示服务器与合成、窗口与外壳、GUI 框架与 SDK（CAP-22 的桌面应用框架）与 Linux 桌面程序的兼容服务；kosmo 的显示服务器持有 krepi 的显示设备服务与输入设备服务（IF-24），分界见 [计划变更](krepi-id-migration.md#随-kosmo-显示栈定位的计划变更2026-11-09) 第 2、3 条 | `krepi/0.1/F01/T04`（[ADR-0049](../docs/decisions/0049-krepi-display-input-connections.md)：krepi 一侧的开发显示、驱动形态与 CPU 软件渲染；扫描硬件做不到的旋转在 kosmo 的合成）；0.2「设备权限、输入与显示」；0.5「桌面框架」（设备一侧与联合验收） | [ADR-0033](../docs/decisions/0033-kosmo-long-term-plan.md) |
| kosmo、CAS | IF-03 公式转换 | krepi 侧没有独立责任 | — | R04 |
| 硬件（kyto） | 产品屏与键盘 | 器件选型、键位与矩阵、去抖、分辨率、接口与刷新目标，两族各一套（IF-04、IF-05） | 0.2「设备权限、输入与显示」；0.3「产品屏与键盘驱动」（后移时） | 横握 `kyto/0.1/E00/T00`、`kyto/0.1/E00/T01` 与翻盖 `kyto/0.1/E00/T03`、`kyto/0.1/E00/T04` 的选型 ADR（ADR-0039），接口假设取自 [ADR-0049](../docs/decisions/0049-krepi-display-input-connections.md) 决策 5；样件条件（ADR-0031） |
| kyto | 电源电路 | 电池与充电、电量测量、按钮与断电行为（IF-07） | 0.3「电源、热与生命周期设备」「整机验收」 | `kyto/0.1/E00/T02` 的选型 ADR（两族一份） |
| kyto | 电气扩展 | 整机对外接口的电气与预留（USB host 口：每台至少一个外部可达、限流、带保护、写明额度，横握至少两个）及 RP1 GPIO 服务仍需的引脚（IF-08）；采集与受控 I/O 经 USB 接 kyto 的外置采集盒，见下一行（[ADR-0041](../docs/decisions/0041-kyto-long-term-plan.md) 决策 29） | 0.2「CM5 板级支持」（RP1 xHCI 上的对外 USB host 口）；0.3「电源、热与生命周期设备」（RP1 GPIO 服务）；0.5「采集、外设控制与小组件」（采集盒所接整机 USB host 口的额度与保护） | kyto 目标全集「调试与扩展接口」（调试 UART 的接法 kyto 0.2；横握 kyto 0.3、翻盖 kyto 0.4） |
| kyto | 采集与扩展器件 | 经 USB 接整机的外置采集盒（PCB、外壳与固件），单独交付，分原型、冻结候选、定版三步，修订号单列，不占整机配置名额，不挡 kyto 整机的版本门；1.0 的范围按通道类别对标 CBL 2（三路模拟、两路数字、超声与光电门、pH 等化学探头，受控输出为两路逻辑电平输出，不含针脚兼容），krepi 0.5 的真实器件判据覆盖同样的类别；它的前提是 krepi 0.5 的 IF-15 规格 ADR（输入为 kyto 的采集硬件能力输入包）、采集器件选型与盒内电气定义（IF-15、CAP-15、CAP-16） | 0.5「采集、外设控制与小组件」 | kyto 目标全集「采集与扩展器件」（输入包 kyto 0.4，宜在 krepi 0.5 实例化之前）与「外置采集盒」（原型在 IF-15 规格 ADR 之后，最早 kyto 0.5，按前提浮动）；ADR-0041 决策 29–31 |
| kyto | 连接方式硬件 | 按 `krepi/0.1/F01/T04` 的连接方式（[ADR-0049](../docs/decisions/0049-krepi-display-input-connections.md)）：产品的实时用户连接为 Wi-Fi，krepi 1.0 前不交付蓝牙驱动，蓝牙硬件照旧；产品需要一条用户可达的有线伴侣路径，USB 设备模式采纳，生效前提由 [ADR-0050](../docs/decisions/0050-kyto-dwc2-device-port.md) 满足：USB-C 充电口兼作 DWC2 的设备口，带盖服务口经 USB 2.0 1:2 切换器另有一路，默认指向充电口；旧计划在 Pi 5 上只安排了 RP1 有线以太网；kyto 一侧已定：产品用带无线的 CM5，经 U.FL 外接认证天线，`WL_nDisable`、`BT_nDisable` 引到硬件开关或服务口，HIL 的回归运行中无线默认为关，krepi 判据需要开启无线的运行经测试接口的 `WL_nDisable`、`BT_nDisable` 开启，开关状态写进收据，是否另需授权与范围由 0.4「网络与 TLS」的实例化定，只适用于 CM5 板（[ADR-0041](../docs/decisions/0041-kyto-long-term-plan.md) 决策 24；两脚接地即在硬件上关闭无线，见 [硬件平台契约](../docs/architecture/hardware-platform.md#cm5) 的 CM5 一节）；产品不装 RJ45，以太网只引到带盖的服务口，供实验台的网络启动，产品没有对外的以太网口（ADR-0041 决策 23）；USB 设备模式走 BCM2712 的 USB 2.0 口（DWC2）；kyto 一侧的请求（研究的判断，未定）：两脚拉低时驱动读作硬件关闭而不是故障，交 0.4「网络与 TLS」的无线驱动，0.4 实例化时纳入或拒绝；不是 `krepi/0.1/F01/T04` 连接方式比较的一项 | 0.4「网络与 TLS」 | 连接方式 ADR（ADR-0049）；DB84 的改动（kyto，已由 [ADR-0050](../docs/decisions/0050-kyto-dwc2-device-port.md) 满足）；kyto 目标全集「连接方式硬件」（横握 kyto 0.3 写定无线变体与天线方案、0.4 实装；翻盖 kyto 0.4、0.5） |
| kyto | 装配与散热 | CM5 与 kyto 载板的固定孔、CM5 的散热件与风扇（风道两族各一套）、按钮与接口位置（IF-07、IF-09）；热设计决定温控阈值的前提 | 0.3「电源、热与生命周期设备」「整机验收」 | 横握 `kyto/0.1/M00/T01` 与翻盖 `kyto/0.1/M00/T02` 的形态 ADR（ADR-0039）；后续为 kyto 目标全集「装配与散热」：横握 kyto 0.3 首版、0.4 迭代，翻盖 kyto 0.4、0.5；横握 kyto 0.3 按外壳版本的可持续功率，作 0.3「电源、热与生命周期设备」过热阈值与降级动作的负责人 ADR 的输入（宜在该 ADR 之前；0.3 实例化时未交付的，该 ADR 先以 kyto 0.2 的裸板热为输入，并写明按外壳版本复核，交付后由计划变更复核阈值；[kyto 目标全集的接口表](kyto-target-scope.md#与-krepikosmo-的接口)，ADR-0041 决策 38） |
| kyto | R05 样机 | 整机热与能耗联验所需的供电与结构样机：横握的首版整机样机，CM5 加 kyto 自研载板（ADR-0039） | 0.3「整机验收」 | R05；横握的首版整机样机在 kyto 0.3（kyto 目标全集 0.3「CM5 载板首版」「外壳首版」「装配与散热」的横握部分，ADR-0041 决策 2） |
| kyto | HIL 工具与实验台 | 固定提交的 HIL 工具：上电、TFTP 发布、串口采集、断电与收据写出、摘要不符时拒绝运行；网络启动标记的核对与 TFTP 停止时退回 SD 卡判失败；上电与断电的独立确认与启动超时、缺启动标记两个故障的注入；固件版本与登记行不一致判失败的判定原语；Pi 5 板型描述与实验台自检（DR16、DR17、DR45、IF-20）；首个实验台 kyto 一侧的实例配置（`kyto/0.1/H00/T02` D4） | `krepi/0.1/F00/T04` 起的 Pi 5 判据 | kyto 0.1「HIL 首版」（`kyto/0.1/H00`，ADR-0036 决策 7、8） |
| kyto | HIL 输入注入与显示采集 | 注入器与采集设备的比较（≤3 个候选）与实验台集成（IF-04、IF-05、IF-20）；整机的产品路径 HIL：矩阵注入与产品屏的相机采集，整机经服务口上实验台（横握 kyto 0.2–0.4，翻盖 0.3–0.5，翻盖 0.4 加合盖注入），是整机上产品屏、键盘与合盖事件的 HIL 证据通道，设备型号登记在版本登记表，证据要求由各落点的实例化写明 | 0.2「设备权限、输入与显示」；0.3「多核收益与满载交互」「整机验收」；「翻盖整机的接入与验收」 | kyto 目标全集「HIL 输入注入与显示采集」：第一段在 kyto 0.1（`kyto/0.1/H01`），第二段（实物驱动、实验台集成与实机鉴定，Pi 5 与 CM5 IO Board）在 kyto 0.2 的队首（ADR-0041 决策 34）；最早承接时点为 krepi 0.2 实例化之前（ADR-0036 决策 9）；kyto 目标全集「产品路径 HIL」（ADR-0041 决策 36） |
| kyto | CM5 载板 | 两族共用的核心电路块与每族主板的引脚分配表（板级设备树的输入；CM5 200 针的分配表 v1 在 kyto 0.2，随核心接口说明在 kyto 0.3 门冻结，之后改核心接口须负责人 ADR）；电源与复位信号（`PMIC_EN`、`PWR_Button`、`VBAT`）、CM5 电源控制接口与上电、断电时序（信号与时序在 kyto 0.2）、风扇驱动与 USB 口的接法；翻盖的合盖输入（合盖信号的定义在 kyto 翻盖 0.3，上板在 0.4）；调试 UART 的引出（IF-07、IF-08）：背面测试点装上载板后难以触及，产品载板以 4.0 mm 堆高加弹簧针顶 TP35、TP36，由 kyto 0.2 的试件先确认（[ADR-0041](../docs/decisions/0041-kyto-long-term-plan.md) 决策 22）；只在试件证明不可行、负责人重答（ADR-0041 决策 22）并选用 RP1 UART0 时，产品载板上的控制台才是 RP1 UART0；那时 IF-08 的分开在载板上做不到，须登记 | 0.2「CM5 板级支持」；0.3「电源、热与生命周期设备」 | kyto 目标全集「CM5 核心与起步载板」（kyto 0.2；起步载板是共用核心的参考实现）与「CM5 载板首版」（横握 kyto 0.3、翻盖 kyto 0.4）；ADR-0039，ADR-0041 决策 16、17 |
| kyto | HIL 的 CM5 板型 | CM5 加官方 CM5 IO Board 的板型描述；两族载板（各族首版整机样机）的板型描述与实验台接法，横握的一块是 0.3「整机验收」的 HIL 收据所需（护栏 4）；usbboot 与 `nRPIBOOT`、EEPROM 写保护（`EEPROM_nWP`）的实验台接法；eMMC 与 EEPROM 的写入默认关闭，执行须负责人逐次授权（IF-20、DR16）；横握样机实验台的整机供电与能耗测量接入；CM5 IO Board 的 USB-C 口（J11）兼作电源与 usbboot 数据口，写明接法；USB 设备模式（[ADR-0049](../docs/decisions/0049-krepi-display-input-connections.md) 决策 8，自 [ADR-0050](../docs/decisions/0050-kyto-dwc2-device-port.md) 合入起生效）在 J11 与两族载板服务口上的接法（服务口一路经测试接口的 DWC2 路由选择线，VBUS 隔离，ADR-0050 决策 2、5）；回退到 eMMC 启动的判失败；CM5 的固件日志与 usbboot 输出同样含序列号与 MAC，收据的公开版本沿用「HIL 首版」收据格式定下的做法；起步载板的板型描述（可选）；镜像投递以网络启动为主，每块 CM5 板首次网络启动之前经 usbboot 写一次 EEPROM 的启动顺序，按一次授权清单执行（Pi 5 与 CM5 各一份）；经 usbboot 的大容量存储模式刷写与只暴露 eMMC 都算写入，eMMC 的一次性设置与 OTP 是不可逆写入，HIL 工具不实现；0.2 起一台主机两个实例（Pi 5 与 CM5 IO Board），第二实例的设备另行授权，整机实例横握 kyto 0.3、翻盖 kyto 0.4（[ADR-0041](../docs/decisions/0041-kyto-long-term-plan.md) 决策 23、25、35） | 0.2「CM5 板级支持」起的 CM5 判据；0.3「整机验收」 | kyto 目标全集「HIL 的 CM5 板型」（CM5 IO Board 的板型 kyto 0.2，起步载板的板型可选、同在 0.2；载板的板型在各族首版整机样机接入 HIL 之前加入，横握 kyto 0.3、翻盖 kyto 0.4，横握的一块是 krepi 0.3「整机验收」HIL 判据的前提（0.3 实例化时未交付的，按「整机验收」前提的回退处理）；ADR-0039） |
| 其他组件 | 绘图 kamp、动态几何 kyklo、形式化工作台 krino | 仓库已建（`casxi-lab/kamp`、`casxi-lab/krino`、`casxi-lab/kyklo`，[ADR-0029](../docs/decisions/0029-kamp-krino-kyklo-repositories.md)），没有产品代码与计划；krepi 提供 Job、文档、IPC 与共享缓冲，以及 PF 三门；它们的界面建在 kosmo 的框架上（[ADR-0033](../docs/decisions/0033-kosmo-long-term-plan.md)） | 0.2「文档与 GUI 桥接」；0.4「Lean 与形式化工作台」 | 各自立项时 |
| 其他组件 | 表格、统计、金融组件 | 尚无仓库与计划；CAP-06–08 的应用交互归它们 | 0.2「文档与 GUI 桥接」 | 各自立项时 |
| 其他组件 | 语言引擎（CPython、Lean） | 引擎源码与组件测试归各自组件；krepi 交付 PAL、平台适配、构建配方与联合验收 | 0.2「并行作业，Python 与 Lean 首样例」；0.4「完整 CPython 生态」「Lean 与形式化工作台」 | Python 引擎与版本 ADR |
| 其他组件 | 电脑端组件 | CAP-17 的电脑端与 CAP-20 的教师端尚未立项 | 0.5「电脑伴侣与交换」「学习活动」 | 各自立项时 |

其他项目也在等待 krepi 的两项决定：[CAS 目标全集](archive/cas-target-scope.md#决定事项) 第 13 项把 Python 引擎的选型交给 System，由 0.2「并行作业，Python 与 Lean 首样例」的 ADR 作出；CAS 目标全集改动清单第 12 项要求文档保存并恢复常数集版次，由 0.2「文档与 GUI 桥接」的文档格式承担。
