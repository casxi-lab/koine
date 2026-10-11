# casxi-build 工作约定

- 开始/续作先读 [工作区](progress/WORKSPACE.md)、[仓库责任](docs/governance/repositories.md) 及相关项目页/计划；修改前核对 Git 根目录、分支、HEAD 和未提交改动，保留已有工作。
- `Calculator/` 是独立仓库的父目录；build 只协调目标、架构、接口、计划与证据引用，实现/测试/夹具/原始产物留在组件仓库。不要预建未开始的空仓库或 Project。
- 信息归属与提交规则以 [CONTRIBUTING](CONTRIBUTING.md) 为准；每类事实只维护一个权威位置。当前状态不复制进架构、ADR、README 或 WORKSPACE。
- 层级与编号遵循 [跟踪约定](docs/governance/tracking.md)：CAP 是需求、R 是跨项目阶段、System 等 Project 使用 M，CAS 功能/性能分别使用 F/P；Task 写完整前缀如 `system/M05/T05`、`cas/F10/T00`、`cas/P04/T02`；旧编号按 [System 迁移表](plans/id-migration.md) 与 [CAS 迁移表](plans/cas-id-migration.md) 理解，不重写历史证据。
- 设计采用自研 Rust/AArch64 微内核，EL1 只保留保护/调度/通信机制；普通驱动、VFS、通用装载器在 EL0。Pi 5 临时 EL1 bring-up 与用户态驱动验收分开，CPU 保护与 DMA 隔离分开。
- CAS 数学核心和 UI 按普通 Rust `std` 用户程序开发；内核 `no_std`。三语言标准库与完整 POSIX/GNU/Linux 兼容、shell、动态库/插件、网络/TLS、桌面框架和 Lean/Lake 均属必需目标，具体约束见 [ADR-0007](docs/decisions/0007-userspace-standard-libraries.md)。
- Python 及本地形式化编译/运行/检查为必需功能；引擎待选不表示可选，SDK/mock、主机预编译或 checker-only 不代替完整链路。稳定 ABI 需经过真实运行时门。
- SMP 与实际应用并行必须交付，见 [多核契约](docs/architecture/multicore.md)。新增状态声明并发所有权，跨核总预算、取消和回收不得沿用本核关 IRQ 假设；真实 1/2/4 核收益与满载交互共同验收。
- 内核、标准库、CAS、服务、UI 与整机遵循 [协同设计](docs/architecture/cas-system-codesign.md)，核对总额度、嵌套并行、版本、所有权与取消；热点汇编以正确性和完整负载实测准入。
- 先模拟再验新硬件范围。主机、交叉构建、QEMU、真机、真实 GUI、电气/PCB 和装配结论独立；工作状态与 PASS/QUALIFIED/FAILED/NOT RUN 分开，保留失败与未覆盖范围。
- 实现仓库的文档与注释使用英文，只描述技术设计、支持范围、限制与可复现操作；不写 agent 过程、Milestone 编号或历史台账。build 继续使用中文协调记录。完整适用范围和新仓规则见 CONTRIBUTING。
- system 保持单 Cargo package，按功能目录组织；用户态 sysroot 独立构建。依赖按 [submodule 规则](docs/governance/submodules.md) 锁定，不依赖任意版本兄弟 checkout，不建循环依赖。
- Python 工具使用所属仓库自己的 `.venv`，不依赖全局第三方包或跨仓环境。
- 仓库记录先行；当前任务授权 Linear 同步时遵循 [同步规则](docs/governance/linear.md)，回读完整分页并登记，不把本地重排说成远程已同步。
- 新仓以 `main` 初始化，采用英文 Conventional Commits、72 字符标题及本地提交钩子，不改全局配置，不重写正常历史。不由规划自动触发采购、远程创建、发布或写卡。
- 文档变更运行 `.venv/bin/python scripts/check-docs.py` 与 `git diff --check`；变更提交钩子才重测其有效、非法和边界标题。
