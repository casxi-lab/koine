# 仓库地图与测试归属

`Calculator/` 是多个独立 Git 仓库的父目录。当前已建立 `casxi-build`、`casxi-system` 和 `casxi-cas`；其他实现仓库在对应工作实际启动时建立，不提前建立占位仓库。

组织决定见 [ADR-0001](../decisions/0001-multi-repository.md)，跨仓库实际消费遵循 [版本锁定规则](submodules.md)。

| 仓库 | 职责 | 本仓测试/验证 | 创建触发点 | 创建状态 |
| --- | --- | --- | --- | --- |
| `casxi-build` | 整体施工图、接口协调、阶段计划、进度与版本引用 | 文档链接、状态一致性、提交钩子 | 规划初始化 | 已建立，本地 |
| `casxi-system` | ARM64 启动、内核/BSP、syscall/SDK、应用服务与运行时平台适配；固件和电脑端集成入口 | 启动/异常/隔离/驱动、协议/生命周期、应用集成与系统性能 | R01 开始 | 已建立，本地；首步为 QEMU virt 模拟 |
| `casxi-cas` | 精确数、解析、符号表达式、规范化、多项式、求导、求值预算 | 数学算例、性质/边界测试、对照测试、性能测试；自 0.5.0 起另有 Lean 规格、Charon/Aeneas 精化证明、目标登记与收据 | R02 开始 | 已建立，本地；状态见 [CAS 项目](../../progress/projects/cas.md) |
| `casxi-ui` | 数学/代码编辑、公式排版、图形/终端视图、焦点/导航和交互状态 | 编辑、布局、命令/焦点、旧结果过滤及界面回归 | R04 或 system/M09 界面工作开始 | 未创建 |
| `casxi-hardware` | 键盘、显示、电源、调试/扩展接口、外围承载 PCB、BOM | 电气规则、接线、信号、功耗、电源流程和板卡实测 | 外设选型/接线工作开始 | 未创建 |
| `casxi-mechanical` | 整机装配、外壳、键帽/按键机构、参数化设计与打印试件 | 尺寸、干涉、键程、试装与打印验证 | 形态草模/结构工作开始 | 未创建 |

绘图、Python、形式化工具及其他应用在实际启动时各自划定独立仓库和 Project；候选名称为 `casxi-plot`、`casxi-python`、`casxi-proof`，并非已创建或已决定具体实现。其算法、移植源码与测试属于各自仓库，system 只维护平台适配和联合验收；不把这些实现混入内核。

最终范围还包含 [产品能力目录](../product/capabilities.md) 中的几何、表格/统计、科学/金融、笔记/学习活动、采集与电脑伴侣。它们按实际开发责任独立建仓；一个能力编号不自动对应一个新仓库，具体名称和拆分在工作启动时确定。基础数值算法可在 cas 内复用，应用交互和设备适配不能都放进内核。

## 系统仓库内的边界

内核本身的 Lean 规范、生产 Rust 提取入口、证明、契约清单和回归测试属于 `casxi-system/verification` 及其工具目录；不为它新建应用侧 `casxi-proof` 仓库。build 维护 [证明架构](../architecture/kernel-formal-verification.md)、[开发规范](proof-development.md)、[提案模板](../../templates/feature-proposal.md)、实际功能提案、计划和证据引用；system 维护机器可读的需求—执行入口—义务—target—依赖关系及准入检查。应用语言引擎的移植责任保持下述边界。

`casxi-system` 按 [微内核架构](../architecture/microkernel.md) 在实际实现时拆分 EL1 内核、架构/BSP 原语、ABI/SDK、EL0 root/装载/平台服务与设备驱动；内核与固件保持单个 Cargo package，按 `src/` 功能目录拆分，不为服务或驱动建立多个 crate；仓库的 Cargo workspace 另含开发工具包：`xtask`（检查编排、收据与文档校验）与测试工具库及其集成测试；固件 package 无依赖，开发工具的依赖为锁定精确版本、`cargo vendor` 入库的纯 Rust crate 与 `libc`（[ADR-0013](../decisions/0013-system-rust-test-tooling.md)），约定见 casxi-system 的 `docs/conventions/documentation.md` 与 `docs/conventions/testing.md`。保护域是运行时边界，不要求每个服务另建 Git 仓库。内核/驱动库不依赖 CAS 或 UI；只有固件/桌面集成入口引用它们。SDK/底层 ABI 实现及平台服务契约测试先归 system；服务语义协调在 build。GUI 交互和数学/语言算法分别留在各自仓库，新增服务不等于新增特权 syscall。

CAS 的主机命令行入口与数学测试属于 `casxi-cas`；UI 的独立预览和交互测试属于 `casxi-ui`；连接真实 CAS 与 UI 的整机模拟入口、联合测试属于 `casxi-system`。 CAS 启动时参考 [Embassy 运行时研究](../research/embassy-runtime.md)：数学核心保持运行时无关，显式设计预算、取消和结果提交；异步服务适配与内核抢占分层，候选依赖和实验尚未验收。

Rust `std`、C/C++ 与 Go 标准库的平台适配、用户态 target/CRT、sysroot 构建与联合测试归 `casxi-system`，见 [标准库支持](../architecture/standard-library-support.md)。上游库与用户程序独立于内核目标构建，保持现有内核单 Cargo package；不将用户标准库链接进 EL1。`casxi-cas` 按普通 Rust 库与程序开发，数学核心使用 `std`，不要求 `no_std`；主机数学测试不等待 Casxi 标准库适配完成。UI 用户态程序也可以使用 `std`。

完整 POSIX/GNU、Linux syscall/二进制兼容、shell/终端、动态库/插件、网络/TLS 的系统适配及桌面框架平台后端同属 system 必需责任；ui/应用组件负责框架集成和产品交互，Lean/语言引擎及其测试归对应组件。system/M10–M14 跟踪联合验收，基础库与兼容服务可独立构建，不因此预建空仓库。

如果以后应用装配具备独立发布生命周期，再记录拆仓决策。system 的内核当前采用单 Cargo package，workspace 只加入开发工具包（`xtask` 与测试工具库）；其他组件的内部组织在实施时确定，不建立覆盖所有兄弟仓库的统一 workspace。

## 设计和证据归属

- 电子工程原文件、BOM、制造导出、接线/功耗测量归 `casxi-hardware`。
- 可编辑机械模型、装配源文件、STEP、打印模型和试装记录归 `casxi-mechanical`。
- 单元测试、夹具、测试脚本、原始输出和验证方法与各自实现一起版本化或按该仓库的产物规则保存。
- `casxi-build` 记录联合验收范围、所用提交/板卡版本、结论和证据引用，不集中复制一套测试工程。
- 跨仓库软件接口语义、电气/尺寸配合要求在本仓库统一协调；具体 API 定义、电路与 CAD 是实现仓库中的版本化交付物。

## 新仓库创建清单

1. 对应工作已开始且具有明确交付目标，确认路径未占用。
2. 按 [开发约定](../../CONTRIBUTING.md) 的实现仓库要求，建立英文 README、`AGENTS.md`、`CONTRIBUTING.md` 和最小实现/测试结构；文档及注释全部英文，内容按技术主题组织，不加入 agent 工作过程、Milestone 编号、决策经过或历史证据台账。项目过程记录继续归本协调仓库。
3. 以 `main` 初始化独立 Git 仓库，复制并启用提交钩子；检查文档、注释、相对链接和适用测试后，创建英文 Conventional Commit 初始提交。正常维护保留历史，不反复重新初始化。
4. 在本表和 [当前工作区](../../progress/WORKSPACE.md) 更新实际路径/分支；项目页单独维护当前进度。
5. 只有实际消费该仓库的父项目才添加 submodule；远程地址和可达提交确定后，才记录为可共享复现的依赖。
