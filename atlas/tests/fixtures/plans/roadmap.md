# 跨项目路线图

R00–R06 是首版可持续使用整机的跨项目阶段，不是 Initiative Milestone。每个 Project 独立安排里程碑和任务，规则见 [跟踪约定](../docs/governance/tracking.md)。本文只定义范围，[进度总览](../progress/README.md) 维护阶段状态。

System 侧自 2026-11-03 由 krepi 承担（[ADR-0017](../docs/decisions/0017-krepi-refoundation.md)），按版本阶段交付，阶段门见 [krepi 交付计划](krepi.md#阶段)：R01 在 0.1 收尾，R03 的 System 侧收据在 0.1，R04 在 0.2，R05 与 R06 在 0.3；0.4、0.5 的开放平台没有对应的 R 阶段。0.2–0.5 的内容写在 [目标全集](krepi-target-scope.md)，用条目名称引用，阶段开始时才有里程碑编号。

CAS 侧自 2026-11-06 由 kalyx 承担（[ADR-0024](../docs/decisions/0024-kalyx-refoundation.md)），casxi-cas 冻结：R02 由 [kalyx 0.1](kalyx-0.1.md) 在新地基上交付，标签 `v0.1.0` 即 R02 锁定；0.2 见 [kalyx 0.2](kalyx-0.2.md)，0.3–1.0 写在 [kalyx 目标全集](kalyx-target-scope.md)。

UI 侧自 2026-11-08 由 kosmo 立项承担（[ADR-0030](../docs/decisions/0030-kosmo-project.md)）；负责人同日把 kosmo 定为 krepi 系统的桌面环境与桌面应用 GUI 开发框架，显示服务器、GUI 框架与桌面环境由 kosmo 承担，长期规划与版本结构见 [ADR-0033](../docs/decisions/0033-kosmo-long-term-plan.md)。[kosmo 0.1](kosmo-0.1.md) 只在主机上交付框架地基与框架上的一行计算器（一行输入、精确结果显示、Scratchpad、带版本的作业层与行模式终端前端），另含显示协议 v0（暂定）、无头与嵌套的显示服务器骨架、客户端库与桌面环境策略核心，跑通 R04 例 1 的主机部分；设备上的 R04 仍是 krepi 0.2 的收据，kosmo 一侧在与之配对的设备首版 kosmo 0.4；0.2–1.0 的版本见 [kosmo 交付计划](kosmo.md#版本)，范围写在 [kosmo 目标全集](kosmo-target-scope.md)。

硬件侧自 2026-11-08 由 kyto 承担（[ADR-0031](../docs/decisions/0031-kyma-kyto-hardware-line.md) 立项；2026-11-10 起电气 kyma 并入 kyto，HIL 归入 kyto，[ADR-0036](../docs/decisions/0036-kyma-into-kyto-and-hil.md)），不设排期目标。首个产品有横握手持直板（简称横握）与翻盖小本（简称翻盖）两个形态族，横握领先一版（kyto 1.0 是横握的发布修订加翻盖的冻结候选），两族的首版整机样机都用 Raspberry Pi Compute Module 5（CM5）加 kyto 自研载板，开发板为 Pi 5 整板与 CM5 加官方 CM5 IO Board（[ADR-0039](../docs/decisions/0039-kyto-form-families-and-cm5-platform.md)）。[kyto 0.1](kyto-0.1.md) 交付「HIL 首版」（Pi 5 实验台的 HIL 工具与首个实验台的鉴定，在推进队列中排在最前），并为横握与翻盖分别比较、选定产品屏与显示接口和键盘，比较、选定两族共用的电池充电与电源管理，定下 PCB 与机械 CAD 工具，并以纸模与尺寸草模在每个形态族内定形态；之后的范围写在 [kyto 目标全集](kyto-target-scope.md)。

| 阶段 | 交付目标 | 仓库启动/依赖 | 验收边界 |
| --- | --- | --- | --- |
| R00 规划基线 | 多仓边界、施工图、接口清单、进度入口、Git 规范 | 只建立 build | 文档完整可导航，钩子验证并启用，建立本地提交；不含实现验收 |
| R01 裸机基础 | ARM64 启动、UART、异常诊断、最小运行时基础 | 启动 system；krepi 0.1 在新仓库收尾，旧树结果须在 krepi 镜像上重新取得 | 真机可重复启动与串口交互，异常可定位；记录固件/工具链/板卡版本 |
| R02 CAS 基础 | 数值/语法约定、有理数、多项式、展开、求导、错误与资源预算 | 启动 cas；ADR-0024 起由 kalyx 0.1 承担（[kalyx 交付计划](kalyx.md)）；可与 R01 和用户态标准库适配独立推进 | 普通 Rust `std` 库与主机入口构建通过，数学算例与边界测试通过；建立真实负载/资源画像，范围外能力明确列出 |
| R03 串口计算器 | 将同一 CAS 库作为 Rust 用户态程序接入 Casxi | krepi 锁定 kalyx 标签提交（`krepi/0.1/F06/T01` 锁定 `v0.3.0` 所指的 SHA，KD-33 取 (b)，ADR-0024 决策 10；OD-K09 取 (b)：锁定的 CAS 源码是 kalyx 的公开 MIT 提交，ADR-0024 决策 14）；依赖 R01/R02、kalyx 0.3 的 binary64 标量、用户态装载与 CAS 所需标准库可用切片；System 侧收据在 krepi 0.1，任务为 `krepi/0.1/F06/T01` | 板上与主机同组算例一致；作业总预算、取消停止与回收可测，重复计算内存保持有界 |
| R04 输入显示与交互 | kosmo 的显示服务器、框架与桌面环境在设备上的首个闭环、电脑端集成入口、屏幕与键盘模块原型 | 启动 kosmo（ADR-0017 决定与 krepi 同时初始化；ADR-0030 立项，kosmo 0.1 只交付例 1 的主机部分）与 kyto（产品屏与键盘的比较与选型在 kyto 0.1，ADR-0031、ADR-0036），krepi 引用 kosmo；CAS 锁定的 kalyx 标签不早于 `v0.3.0`（IF-21 第 8 项的逐位夹具在 kalyx 0.3 的 X6）；System 侧收据在 krepi 0.2（目标全集「R04 交互闭环」；显示与输入驱动及其设备服务在「设备权限、输入与显示」，文档服务与应用登记在「文档与 GUI 桥接」；显示协议与显示服务器在 kosmo，[ADR-0033](../docs/decisions/0033-kosmo-long-term-plan.md)） | 实体输入输出完成计算；编辑、错误、长按/修饰键和取消可验证；长计算下的输入/呈现与旧结果拒绝联合验收。System 侧收据用开发显示与登记型号的 USB 键盘，Pi 5 的输入与呈现证据经 HIL 的 USB HID 注入与外部显示采集取得（注入与采集设备的比较与实验台集成在 kyto 目标全集「HIL 输入注入与显示采集」，ADR-0036 决策 9）；屏幕与键盘模块原型另行记录电气与驱动结果，不是 R04 的关闭条件；产品驱动未进 krepi 0.2 时，模块原型随驱动移到 R05（ADR-0031） |
| R05 供电与结构样机 | 电源流程、功耗预算、布局、结构试件、首版 PCB（CM5 载板）与配套外壳 | kyto（ADR-0031、ADR-0036、ADR-0039）；电源选型、CAD 工具与形态草模在 kyto 0.1；System 侧在 krepi 0.3：温控、复位与关机、看门狗在目标全集「电源、热与生命周期设备」，整机热与能耗联验在「整机验收」；Pi 5 四核所需的最小温控切片在 0.2「SMP 内核与合并镜像」；CM5 四核的最小温控切片在 0.2「CM5 板级支持」 | 接线原型与尺寸先验证；制板后分别记录电气、试装及真实电源流程结果 |
| R06 可持续使用 | 历史保存、更新/恢复、长期操作、整机性能与版本组合 | 已有各仓集成；System 侧在 krepi 0.3：持久化在目标全集「存储栈」，更新安全在「安全生命周期」 | 按明确使用场景验证保存、恢复、输入可靠性和实际续航，记录未覆盖项 |

## 最终能力与首版整机

[CAP-01–23](../docs/product/capabilities.md) 是最终能力目录。R00–R06 完成首版整机，不代表全部数学/科学、Python/形式化、兼容生态或多核性能已经完成。

| 能力组 | 交付责任与阶段关系 |
| --- | --- |
| CAP-01–08 数学/科学 | 从 R02 自研 CAS、基础图形扩展到高级数学、几何、表格/统计、科学/金融；算法与精度由组件独立验收 |
| CAP-09–12 文档/交互 | R04 首次输入显示闭环；krepi 0.1 交付 Job 服务 v0，0.2 提供复合文档与版本化值（目标全集「文档与 GUI 桥接」）、显示与输入设备服务（「设备权限、输入与显示」）与共享页（「内存对象 v2」；IPC 由 0.1 的 `krepi/0.1/F03` 交付）；kosmo 交付显示服务器、GUI 框架、桌面环境与交互 |
| CAP-13/14/21 编程/小组件/证明 | krepi 0.2 在 Pi 5 运行 Python 与 Lean 首个样例；0.4 与语言组件联合交付完整 CPython 生态和本地编译/运行/检查，CAP-13、CAP-21 在 0.4 完整验收；CAP-14 的小组件运行时与 System 侧验收在 0.5，安装登记在 0.3「安全生命周期」；其他语言按组件计划落实 |
| CAP-22 开放应用平台 | krepi 0.1 交付常驻 root、ABI v1 与静态运行时，0.2 把通用机制做全并与多核、设备进入同一镜像；0.4 交付 glibc 与动态装载、原生 POSIX/GNU、shell、网络/TLS、完整 C++ 与 Go 和平台 ABI/SDK v1，0.5 交付 Linux 兼容（含 Linux 桌面程序的显示兼容所需的 Linux ABI 机制）；桌面应用框架与 SDK、Linux 桌面程序的显示兼容由 kosmo 交付（版本见 [kosmo 目标全集](kosmo-target-scope.md)），Qt、GTK 不作原生移植目标（[ADR-0033](../docs/decisions/0033-kosmo-long-term-plan.md)）；CAP-22 在 0.4–0.5 完整验收，阶段切片不关闭最终目标 |
| CAP-23 多核并行 | krepi 0.1 按多核设计、单核执行；0.2 交付通用 SMP、Pi 5 四核合并镜像与并行 Job；0.3 验收 1/2/4 核收益与满载交互；R03 可先单核，最终平台必须通过多核及满载交互门 |
| CAP-18 设备管理 | 供电/关机/升级恢复属于首版 R05/R06；krepi 侧在 0.3（目标全集「存储栈」「电源、热与生命周期设备」「安全生命周期」，CAP-18 验收列在 0.3 的阶段门），硬件/机械共同验收；后期再扩展管理功能 |
| CAP-15/16/17/19/20 后期生态 | 真实采集/受控外设、电脑伴侣、使用限制、学习活动分期交付；krepi 侧受限模式（CAP-19）在 0.3「安全生命周期」，CAP-15–17 与 CAP-20 的 System 侧验收在 0.5；接口可提前准备，后期不表示可选 |

## 推进约束

- 内核形式化按 [专门契约](../docs/architecture/kernel-formal-verification.md) 由每个 krepi 阶段的 V 主线管理，与功能里程碑交错推进：需求、契约与规格先行，证明与功能分别关闭（[ADR-0018](../docs/decisions/0018-krepi-0.1-plan-change.md)），组织见 [形式化验证的组织](krepi.md#形式化验证的组织)；后续证明范围写在目标全集，阶段开始时实例化。首版整机阶段和应用侧证明工具均不能代替内核源码、并发或机器层证明；已登记目标的变更按 [触发检查](../docs/governance/proof-development.md#触发检查) 重验或登记重验任务，功能与证明分别关闭（TS-13）。

- R01 通用模拟先行，板级路径见 [Pi 5 与 CM5 平台契约](../docs/architecture/hardware-platform.md)。历史 Cortex-A53 结果保留，当前实际模拟配置由 krepi 阶段状态页与实现仓库记录。
- R02 的普通 Rust std CAS 主机开发不等待用户态库适配，具体任务见 [kalyx 计划](kalyx.md)；krepi 在 R03 真正消费 CAS 时锁定依赖。R04 UI 可使用 std，线性输入先行，二维公式编辑另验。
- System 的依赖审计登记（system/M07/T00、system/M14/T00）与 [ADR-0013](../docs/decisions/0013-system-rust-test-tooling.md) 决策 6 的暂停随重新立项取消；审计只在实现任务开工时按需做。krepi 的顺序只以各阶段的推进队列为准，0.1 见 [推进队列](krepi-0.1.md#推进队列)。首次静态应用或串口计算器不要求完整桌面环境先完成。
- R04 的草图、R05 的纸模/尺寸研究可提前，纸模与尺寸草模已在 kyto 0.1；真实硬件、设计规则、电气和试装分别验证。整机的供电/散热/接口空间按 CM5 与 kyto 载板确定（ADR-0039），不能沿用 Pi 5 整板或旧板的假设。
- [CAS 协同设计](../docs/architecture/cas-system-codesign.md) 从 R02 负载画像与参考实现开始，随后验收系统总预算、标准同步/嵌套并行、数据生命周期、增量呈现及汇编后端；R05/R06 加入持续热/能耗对照。
- 启动对应工作时再创建组件仓库和 Project，kosmo 与 kalyx 是 ADR-0017 批准的例外，kamp、krino 与 kyklo 是 ADR-0029 批准的例外（只建仓）；kyto 随硬件线启动立项并建仓（ADR-0031；kyma 已于 2026-11-10 并入，ADR-0036），不是例外；不把 CAP 自动变成仓库，也不为每个提交/测试新建 Milestone。采购、制板、发布按实际任务范围执行。
