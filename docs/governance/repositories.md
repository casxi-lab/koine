# 仓库地图与测试归属

`Calculator/` 是多个独立 Git 仓库的父目录。已建立的仓库为 `casxi-build`、`erthoaers/casxi-system`（2026-11-03 冻结）、`erthoaers/casxi-cas`（2026-11-05 冻结），以及 GitHub 组织 `casxi-lab` 下的 krepi、kosmo、kalyx、kamp、krino、kyklo。krepi、kosmo、kalyx 由负责人于 2026-11-03 决定初始化（[ADR-0017](../decisions/0017-krepi-refoundation.md)），同日建立并推送初始提交（[关闭记录](../../progress/history/krepi/2026-11-03-f00-t00-close.md)），此后的状态以 [krepi 0.1 状态](../../progress/projects/krepi-0.1.md) 为准。负责人于同日决定这三个仓库公开，许可证为 MIT，版权人为 “The casξ Authors”，作者在 `AUTHORS` 文件或 README 的 Authors 一节列出；许可文件与转公开由 `krepi/0.1/F00/T07` 交付（[ADR-0018](../decisions/0018-krepi-0.1-plan-change.md)），已于 2026-11-04 完成（[关闭记录](../../progress/history/krepi/2026-11-04-f00-t07-close.md)）。kamp、krino、kyklo 由负责人于 2026-11-07 决定建仓（[ADR-0029](../decisions/0029-kamp-krino-kyklo-repositories.md)），2026-11-08 建立并推送初始提交（[建仓记录](../../progress/history/maintenance/2026-11-08-kamp-krino-kyklo-repositories.md)）；三者先为 private，许可证 MIT，转公开须负责人另行授权。kosmo 的工作于 2026-11-08 开始，在现有仓库中立项（[ADR-0030](../decisions/0030-kosmo-project.md)），状态以 [kosmo 0.1 状态](../../progress/projects/kosmo-0.1.md) 为准。电气 kyma 与结构 kyto 由负责人于 2026-11-08 决定立项与建仓（[ADR-0031](../decisions/0031-kyma-kyto-hardware-line.md)），在 ADR-0031 合入之后按负责人确认的命令建立；两者先为 private，设计文件以 CERN-OHL-P-2.0、脚本与工具以 MIT 发布，转公开须负责人另行授权。它们随硬件线的工作启动而建立，不属于下文的例外。其他实现仓库在对应工作实际启动时建立，不提前建立占位仓库；Pi 5 HIL 的私有库 `casxi-lab/krepi-hil` 也在 `krepi/0.1/F00/T04` 开工时才建立。kosmo、kalyx、kamp、krino 与 kyklo 在各自的工作开始之前建立，是负责人对这条规则作出的例外，只限这五个仓库。

组织决定见 [ADR-0001](../decisions/0001-multi-repository.md)，ADR-0017 把多仓组织扩展到 `casxi-lab`，其下的仓库以产品名命名，`casxi-lab/krepi-hil` 是 ADR-0018 登记的例外；跨仓库实际消费遵循 [版本锁定规则](submodules.md)。

## 产品名

整机与总品牌为 casξ。下表登记各产品名及其仓库；今后只登记的名称不建仓，仓库在对应工作启动时按本页规则建立。

| 产品名 | 是什么 | 仓库 | 登记方式 |
| --- | --- | --- | --- |
| casξ | 整机与总品牌 | — | 品牌名 |
| krepi | casξ 的操作系统，取自 κρηπίς（神庙台基）：微内核、板级支持、EL0 驱动与服务、用户态库与 SDK、内核形式化验证；项目键 `krepi`，显示名 `casξ · krepi` | `casxi-lab/krepi` | 建仓；接替冻结的 `erthoaers/casxi-system` |
| kosmo | krepi 系统的桌面环境与桌面应用 GUI 开发框架，取自 κόσμος：显示协议与显示服务器、GUI 框架与 SDK、桌面环境与系统界面、核心第一方应用，以及 Linux 桌面程序的显示兼容；项目键 `kosmo`，显示名 `casξ · kosmo` | `casxi-lab/kosmo` | 建仓；即本页原登记的 `casxi-ui`；2026-11-08 立项（ADR-0030），定位与长期规划见 [ADR-0033](../decisions/0033-kosmo-long-term-plan.md) |
| kalyx | CAS 库，取自 κάλυξ | `casxi-lab/kalyx` | 建仓；CAS 在此从地基重建，接替冻结的 `erthoaers/casxi-cas`（[ADR-0024](../decisions/0024-kalyx-refoundation.md)） |
| kamp | 绘图，取自 καμπύλη（曲线） | `casxi-lab/kamp` | 建仓（[ADR-0029](../decisions/0029-kamp-krino-kyklo-repositories.md)）；原候选名 `casxi-plot` 作废 |
| krino | 形式化工作台，取自 κρίνω（判断） | `casxi-lab/krino` | 建仓（ADR-0029）；原候选名 `casxi-proof` 作废 |
| kyklo | 动态几何，取自 κύκλος（圆） | `casxi-lab/kyklo` | 建仓（ADR-0029） |
| kyma | 电气设计，取自 κῦμα（波）：产品屏、键盘、电源、调试与扩展接口、外围承载 PCB 与 BOM；项目键 `kyma`，显示名 `casξ · kyma` | `casxi-lab/kyma` | 2026-11-08 立项并建仓（ADR-0031）；原登记的 `casxi-hardware` 作废 |
| kyto | 结构设计，取自 κύτος（容器、躯体）：整机装配、外壳、键帽与按键机构、打印试件与试装；项目键 `kyto`，显示名 `casξ · kyto` | `casxi-lab/kyto` | 2026-11-08 立项并建仓（ADR-0031）；原登记的 `casxi-mechanical` 作废 |

## 仓库

| 仓库 | 职责 | 本仓测试/验证 | 创建触发点 | 创建状态 |
| --- | --- | --- | --- | --- |
| `casxi-build` | 整体施工图、接口协调、阶段计划、进度与版本引用 | 文档链接、状态一致性、提交钩子 | 规划初始化 | 已建立，本地 |
| `casxi-lab/krepi` | ARM64 启动、内核/BSP、EL0 驱动与服务、syscall/SDK、用户态运行时平台适配与系统集成；固件和电脑端集成入口；内核的规格、证明与发布声明。0.1 期间单仓（[ADR-0019](../decisions/0019-krepi-layout-tiers-checkpoints.md)），内部分为内核工作区（EL1 内核、BSP、ABI crate 与 v1 清单）、`verification/` 与用户态工作区（root、服务、驱动、SDK、worker），两个工作区各有 `Cargo.lock`，用户态只经 ABI crate 依赖内核；内核与它的规格、证明不拆；拆仓触发条件见 [仓库内部布局与拆仓触发](../../plans/krepi.md#仓库内部布局与拆仓触发)，复核登记为 OD-K11 | 启动/异常/隔离/驱动、协议/生命周期、应用集成与系统性能；`verification/` 下的 Lean 规格、Charon/Aeneas 精化证明、目标登记与收据 | 2026-11-03 重新立项（ADR-0017） | 已建立，公开（MIT）；提交与状态见 [krepi 0.1 状态](../../progress/projects/krepi-0.1.md) |
| `erthoaers/casxi-system` | 冻结的 System 原型树；注释标签 `legacy/2026-11-03`（main@ec8305c）是向 krepi 搬运代码的来源 | 不再接受改动；旧树的测试、证明与实机收据只说明旧树，不计为 krepi 的证据 | R01 开始 | 已冻结；标签已推送，冻结说明经 PR #56 合并，见 [关闭记录](../../progress/history/krepi/2026-11-03-f00-t00-close.md) |
| `erthoaers/casxi-cas` | 冻结的 CAS 原型树（精确数、解析、符号表达式、规范化、多项式、求导、求值预算等）；冻结点为 PR #78 的合并提交 `f2d2fba26cbf09474e6df8e59650014ae58dec78`，只作参考与答案向量来源 | 不再接受改动；旧树的测试、证明与收据只说明旧树，不计为 kalyx 的证据 | R02 开始 | 已冻结（2026-11-05，[ADR-0024](../decisions/0024-kalyx-refoundation.md)），私有；注释标签 `legacy/2026-11-05` 与冻结说明在 ADR-0024 合并后完成；计划与状态见 [CAS 状态归档](../../progress/archive/cas.md)；`xtask/src/formal` 以冻结提交为准，作 krepi 证明门的参考与照抄来源（[ADR-0023](../decisions/0023-krepi-proof-gate.md)） |
| `casxi-lab/kalyx` | CAS 库：底层概念（表达式与项核心、解析器、上下文与预算、错误与结果状态）、地基 X1–X8 与归 CAS 的子功能，从地基重建，不带 casxi-cas 的历史；N（利率、日计数）、Q（可靠采样、精确几何）与 X6 的数学内核属于 kalyx；边界见 [kalyx 项目边界](../../plans/kalyx.md#项目边界) | 数学算例、性质/边界测试、以冻结树答案向量作差分；只认托管 CI 上 `cargo xtask check` 的收据；0.2 起另有 `verification/` 下的 Lean 规格与证明，形式化工具在固定的 krepi 提交上照抄（[ADR-0028](../decisions/0028-kalyx-0.2-instantiation.md)） | 2026-11-03 先建骨架（ADR-0017）；2026-11-06 立项重建（[ADR-0024](../decisions/0024-kalyx-refoundation.md)） | 已建立，公开（MIT）；ADR-0024 合并、`kalyx/0.1/F00/T00` 改写仓库规则后接受库代码；状态见 [kalyx 0.2 状态](../../progress/projects/kalyx-0.2.md) |
| `casxi-lab/kosmo` | krepi 系统的桌面环境与桌面应用 GUI 开发框架（[ADR-0033](../decisions/0033-kosmo-long-term-plan.md)）：显示协议与显示服务器（合成、输入路由与焦点、剪贴板中介、截屏授权与可信标示）；GUI 框架与 SDK（控件、布局、文字与渲染、命令与撤销、无障碍、主题、应用模型、主机后端，以及数学编辑与排版组件）；桌面环境与系统界面（外壳、窗口与布局策略、全局停止与切换入口、状态区、通知、设置、设备管理与受限模式的界面）；核心第一方应用（计算器与 Scratchpad、Notes 与文档、编程与终端视图、系统应用）。Linux 桌面程序的兼容服务与工具包原生后端入库时另立兼容与移植仓库，在 kosmo 0.8 实例化时由该版的 ADR 建立。仓库内按子功能分 crate，三个产品工作区 `display/`、`framework/`、`desktop/` 各有 `Cargo.lock`，依赖方向由 `cargo xtask check` 检查，拆仓触发见 [kosmo 交付计划](../../plans/kosmo.md#仓库内部布局与拆仓触发) | 编辑、布局、命令/焦点、旧结果过滤及界面回归；显示协议与平台接口的一致性测试、渲染金样与外壳交互；可信核心的规格测试（V 主线开始后） | 2026-11-03 与 krepi 同时初始化（ADR-0017）；2026-11-08 立项（ADR-0030），0.1 只在主机上；2026-11-09 按长期规划重新实例化 0.1（ADR-0033）；krepi 侧的交互闭环在目标全集 0.2「R04 交互闭环」 | 已建立，公开（MIT）；计划见 [kosmo 交付计划](../../plans/kosmo.md)，状态见 [kosmo 0.1 状态](../../progress/projects/kosmo-0.1.md) |
| `casxi-lab/kamp` | 绘图应用：[CAP-04](../product/capabilities.md#数学与科学应用) 各绘图模式的交互与渲染（坐标映射、裁剪、光栅化、线型与颜色、方向场的箭头与流线布置、曲面的投影/消隐/光照）；可靠采样与绘图数值内核属于 kalyx，视图宿主是 kosmo 的文档区域，界面建在 kosmo 的框架上；与 kosmo 的交互分工待定 | 各绘图模式的单独算例、间断与采样误差、取消与预算、旧版本结果过滤；与真实系统的联合测试属于 krepi | 2026-11-07 决定建仓（[ADR-0029](../decisions/0029-kamp-krino-kyklo-repositories.md)），在工作启动之前 | 已建立，private（MIT），转公开须负责人授权；没有产品代码、计划与 Project；初始提交与设置见 [建仓记录](../../progress/history/maintenance/2026-11-08-kamp-krino-kyklo-repositories.md) |
| `casxi-lab/krino` | 形式化工作台（应用侧）：设备上的源码编辑、目标与诊断、解析展开、证明对象检查、程序编译与运行分别接入，记录 checker、逻辑、公理/假设、库版本与资源结果（[CAP-21](../product/capabilities.md#casxi-自身的扩展目标)）；Lean/Lake 为必需目标，版本、库集与其他证明系统待定；界面建在 kosmo 的框架上；内核的规格与证明属于 krepi（见 [系统仓库内的边界](#系统仓库内的边界)） | 展开、检查、编译、运行分别测试，错误证明被拒、公理与未完成项可见、旧版本诊断过滤；Lean/Lake 在 krepi 上的联合验收属于 krepi | 同 kamp | 已建立，private（MIT），转公开须负责人授权；没有产品代码、计划与 Project；初始提交与设置见 [建仓记录](../../progress/history/maintenance/2026-11-08-kamp-krino-kyklo-repositories.md) |
| `casxi-lab/kyklo` | 动态几何应用：[CAP-05](../product/capabilities.md#数学与科学应用) 的构造交互与渲染（构造内依赖图、命名、样式与拖动策略）；精确几何内核属于 kalyx，文档依赖、事务与撤销属于 krepi 文档服务，视图宿主是 kosmo 的文档区域，界面建在 kosmo 的框架上 | 拖动保持构造关系、退化位置的诊断与恢复、语义编辑、旧版本结果过滤；与真实系统的联合测试属于 krepi | 同 kamp | 已建立，private（MIT），转公开须负责人授权；没有产品代码、计划与 Project；初始提交与设置见 [建仓记录](../../progress/history/maintenance/2026-11-08-kamp-krino-kyklo-repositories.md) |
| `casxi-lab/krepi-hil` | Pi 5 HIL 的私有实验台仓库：实验台配置（TFTP 主机、地址、网络配置与继电器编号）、拉取脚本、夜间定时配置、实验台自检镜像与 HIL 收据库；在负责人的 Mac 上按提交取 krepi、按 SHA-256 取 CI 制品镜像并本地运行；R04 起另有 USB HID 注入器与显示采集设备的配置（ADR-0031 决策 11） | 实验台自检镜像只证明实验台可用，不作为 krepi 的证据；HIL 收据只说明 krepi 的 CI 制品镜像在 Pi 5 上的结果，引用 krepi 版本登记表的一行 | `krepi/0.1/F00/T04` 开工时建立，私有（ADR-0018）；不以产品名命名，是 casxi-lab 命名规则的例外 | 未创建 |
| `casxi-lab/kyma` | 键盘、显示、电源、调试/扩展接口、外围承载 PCB、BOM | 电气规则、接线、信号、功耗、电源流程和板卡实测 | 2026-11-08 硬件线启动（ADR-0031） | 已建立（2026-11-08），private；设计文件 CERN-OHL-P-2.0，脚本与工具 MIT；初始提交与设置见 [建仓记录](../../progress/history/maintenance/2026-11-08-kyma-kyto-repositories.md)；2026-11-10 按 [ADR-0036](../decisions/0036-kyma-into-kyto-and-hil.md) 并入 kyto，GitHub 上已归档（只读，main@`3dd6dd9`），见 [归档记录](../../progress/history/maintenance/2026-11-10-kyma-archive.md)；计划见 [kyma 交付计划](../../plans/kyma.md)，状态见 [kyma 0.1 状态](../../progress/projects/kyma-0.1.md) |
| `casxi-lab/kyto` | 整机装配、外壳、键帽/按键机构、参数化设计与打印试件 | 尺寸、干涉、键程、试装与打印验证 | 2026-11-08 硬件线启动（ADR-0031） | 已建立（2026-11-08），private；设计文件 CERN-OHL-P-2.0，脚本与工具 MIT；初始提交与设置见 [建仓记录](../../progress/history/maintenance/2026-11-08-kyma-kyto-repositories.md)；计划见 [kyto 交付计划](../../plans/kyto.md)，状态见 [kyto 0.1 状态](../../progress/projects/kyto-0.1.md) |

OD-K11 登记在 [krepi 0.1 待负责人决定](../../progress/projects/krepi-0.1.md#待负责人决定)；OD-K03 已由 [ADR-0031](../decisions/0031-kyma-kyto-hardware-line.md) 结案；OD-K06 与 OD-K09 已由 [ADR-0024](../decisions/0024-kalyx-refoundation.md) 决策 14 结案；OD-C01 已由 [ADR-0028](../decisions/0028-kalyx-0.2-instantiation.md) 结案：kalyx 在固定的 krepi 提交上照抄形式化工具，不拆出共享的形式化工具仓库。

绘图 kamp、形式化工作台 krino 与动态几何 kyklo 已按 [ADR-0029](../decisions/0029-kamp-krino-kyklo-repositories.md) 建仓，只有初始文件，没有产品代码、计划或 Project，具体实现在各自工作启动时决定。Python 及其他应用在实际启动时各自划定独立仓库和 Project；Python 的候选仓库名为 `casxi-python`，并非已创建或已决定具体实现。这些应用的算法、移植源码与测试属于各自仓库，krepi 只维护平台适配和联合验收；不把这些实现混入内核。绘图、动态几何与金融应用只承担交互与渲染：N（利率、日计数）、Q（可靠采样、精确几何）与 X6 的数学内核属于 kalyx（[ADR-0024](../decisions/0024-kalyx-refoundation.md) 决策 19）。

最终范围还包含 [产品能力目录](../product/capabilities.md) 中的几何、表格/统计、科学/金融、笔记/学习活动、采集与电脑伴侣。它们按实际开发责任独立建仓；一个能力编号不自动对应一个新仓库，具体名称和拆分在工作启动时确定。基础数值算法可在 kalyx 内复用，应用交互和设备适配不能都放进内核。

## 系统仓库内的边界

内核本身的需求、契约、Lean 规格、生产 Rust 提取入口、证明、目标登记和回归测试属于 krepi，组织参照 casxi-cas（[形式化验证的组织](../../plans/krepi.md#形式化验证的组织)）：组件文档在 `docs/domains/<domain>/` 下，每个组件有 `requirements.md`、`contract.md`、`specification.md`、`proof.md`；功能文档为 `docs/features/<area>/<feature>.md`，总说明为 `docs/formal-verification.md`；证明工程在 `verification/` 下，含 `toolchain.json`、`tooling/`、Lake 工程（`Krepi/Spec`、`Krepi/SpecProperties`、`Krepi/SpecTests`、`Krepi/Proofs`、`Krepi/Models`、`Krepi/Qualification`）、`externals/<Module>/`、`targets.json`、`models.json`、`legacy.json`（按设计为空）、`open.json`、`statements.json`、`axioms.json`、`tcb.json` 与 `qualification/`，命令族为 `cargo xtask formal …`。内核证明不放进应用侧的 krino（`casxi-lab/krino`）。build 维护 [证明架构](../architecture/kernel-formal-verification.md)、计划、ADR 和证据引用；krepi 维护机器可读的需求—执行入口—义务—target—依赖关系及检查。应用语言引擎的移植责任保持下述边界。

krepi 按 [微内核架构](../architecture/microkernel.md) 拆分 EL1 内核、架构/BSP 原语、ABI/SDK、EL0 root/装载/平台服务与设备驱动。顶层按 [ADR-0019](../decisions/0019-krepi-layout-tiers-checkpoints.md) 分为内核工作区、`verification/` 与用户态工作区，依赖方向由 `cargo xtask check` 检查；内核工作区的 crate 布局由 [ADR-0032](../decisions/0032-krepi-kernel-crate-layout.md) 确定，用户态工作区的 crate 与模块布局在首批代码入库时确定，都写进 krepi 的 `docs/architecture.md`；测试与工具只用 Rust，经 `cargo test` 与 `cargo xtask check` 运行（[功能验收的共同要求](../../plans/krepi.md#功能验收的共同要求)）。冻结的 casxi-system 采用单个内核 Cargo package 加 `xtask` 与测试工具库的 workspace（[ADR-0013](../decisions/0013-system-rust-test-tooling.md)），这只描述旧树。保护域是运行时边界，不要求每个服务另建 Git 仓库。内核/驱动库不依赖 CAS 或 kosmo；只有固件/电脑端集成入口引用它们，集成入口以 submodule 锁定 kosmo 的标签提交，实现 kosmo 定义的设备端口与传输端口（[ADR-0033](../decisions/0033-kosmo-long-term-plan.md)）。SDK/底层 ABI 实现及平台服务契约测试归 krepi；服务语义协调在 build。显示服务器、GUI 框架、桌面环境和数学/语言算法分别留在各自仓库，新增服务不等于新增特权 syscall。

CAS 的主机命令行入口与数学测试属于 kalyx，冻结的 casxi-cas 只作参考与答案向量来源；kosmo 的独立预览与交互测试、显示协议与平台接口的一致性测试，以及在主机上与 crates.io 锁定的 kalyx 一起运行的集成测试属于 kosmo；连接 krepi 服务或设备的整机模拟入口与联合测试属于 krepi，一致性测试在 QEMU 与 Pi 5 上的运行也属于 krepi 的联合测试。反应式依赖（O5）在 CAS 侧只做依赖提取、纯性检查与纯计算缓存键，依赖图、事务与撤销归 krepi 的文档服务；语言绑定（P5）在 kalyx 1.0 只交付不依赖引擎的语义规则与契约测试，绑定实现与引擎在 1.0 之后归 System 侧与候选的 Python 应用仓库（[ADR-0024](../decisions/0024-kalyx-refoundation.md) 决策 19）。CAS 启动时参考 [Embassy 运行时研究](../research/embassy-runtime.md)：数学核心保持运行时无关，显式设计预算、取消和结果提交；异步服务适配与内核抢占分层，候选依赖和实验尚未验收。

Rust `std`、C/C++ 与 Go 标准库的平台适配、用户态 target/CRT、sysroot 构建与联合测试归 krepi，见 [标准库支持](../architecture/standard-library-support.md)。上游库与用户程序独立于内核目标构建；不将用户标准库链接进 EL1。CAS 按普通 Rust 库与程序开发，数学核心使用 `std`，不要求 `no_std`；主机数学测试不等待 krepi 标准库适配完成。UI 用户态程序也可以使用 `std`。

完整 POSIX/GNU、Linux syscall/二进制兼容（含 AF_UNIX 与描述符传递、共享内存与封存等 Linux ABI 机制）、命令 shell 与终端设备、动态库/插件、网络/TLS 的系统适配，以及显示与输入驱动和设备授权、共享缓冲与 IPC、平台 SDK 同属 krepi 必需责任；兼容环境所需的固定版本 Linux 用户态组件（Xwayland、D-Bus 守护进程等）的打包与许可审查是 kosmo 对 krepi 的需求，待 krepi 0.5 实例化确认。显示协议与显示服务器、GUI 框架与 SDK（含模板工程与开发文档）、桌面环境与 Linux 桌面程序的显示兼容属于 kosmo；Qt、GTK 不作原生移植目标，它们的程序经 Linux 兼容以未修改的二进制运行（[ADR-0033](../decisions/0033-kosmo-long-term-plan.md)）。应用组件负责产品交互，Lean/语言引擎及其测试归对应组件。这些联合验收写在 [krepi 目标全集](../../plans/krepi-target-scope.md) 的 0.4、0.5 阶段与 [kosmo 目标全集](../../plans/kosmo-target-scope.md) 的对应版本，基础库与兼容服务可独立构建，不因此预建空仓库。

如果以后应用装配具备独立发布生命周期，再记录拆仓决策；krepi 自身的拆仓触发条件与复核见 [仓库内部布局与拆仓触发](../../plans/krepi.md#仓库内部布局与拆仓触发)。各组件的内部组织在实施时确定，不建立覆盖所有兄弟仓库的统一 workspace。

## 设计和证据归属

- 电子工程原文件、BOM、制造导出、接线/功耗测量归 `casxi-lab/kyma`。
- 可编辑机械模型、装配源文件、STEP、打印模型和试装记录归 `casxi-lab/kyto`。
- kyma 的测量记录与 kyto 的草模、试装记录写明所用的设计提交与板卡或打印件编号，标称值与实测值分列；选定器件的型号写在实现仓库，候选、价格与交期只写在本仓库的提案中；形态候选的尺寸表、布局图与纸模记录在本仓库，选定形态的布局图与纸模记录在 kyto（ADR-0031 决策 7、13）。
- 单元测试、夹具、测试脚本、原始输出和验证方法与各自实现一起版本化或按该仓库的产物规则保存。
- `casxi-build` 记录联合验收范围、所用提交/板卡版本、结论和证据引用，不集中复制一套测试工程。
- 跨仓库软件接口语义、电气/尺寸配合要求在本仓库统一协调；具体 API 定义、电路与 CAD 是实现仓库中的版本化交付物。

## 新仓库创建清单

1. 对应工作已开始且具有明确交付目标，确认路径未占用。kosmo 与 kalyx 是负责人在 ADR-0017 中批准的例外，kamp、krino 与 kyklo 是 ADR-0029 批准的例外。
2. 按 [开发约定](../../CONTRIBUTING.md) 的实现仓库要求，建立英文 README、`AGENTS.md`、`CONTRIBUTING.md` 和最小实现/测试结构；文档及注释全部英文，内容按技术主题组织，不加入 agent 工作过程、Milestone 编号、决策经过或历史证据台账。项目过程记录继续归本协调仓库。
3. 以 `main` 初始化独立 Git 仓库，复制并启用提交钩子；检查文档、注释、相对链接和适用测试后，创建英文 Conventional Commit 初始提交。正常维护保留历史，不反复重新初始化。
4. 在本表和 [当前工作区](../../progress/WORKSPACE.md) 更新实际路径/分支；项目页单独维护当前进度。
5. 只有实际消费该仓库的父项目才添加 submodule；远程地址和可达提交确定后，才记录为可共享复现的依赖。
6. 新仓库的 README 与文档从使用者角度写：产品是什么、能做什么、当前状态（如实，不夸大）、怎样构建运行（只写真实可执行的命令）、文档入口（ADR-0017 决策 5）。
