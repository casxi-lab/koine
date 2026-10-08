# casxi-build · CASΞ

自研 Rust 裸机 CAS 计算器的施工图纸、跨仓库接口与进度协调仓库。

项目代号为 **casxi**，主标志为 **CASΞ**，小图标为 **CΞ**。仓库统一使用 `casxi-*` 命名，完整约定见 [命名决策](docs/decisions/0002-casxi-name.md)。

目标平台为 Raspberry Pi 5。系统内核、CAS、图形界面、电子硬件和机械结构分别在独立 Git 仓库开发；有实际依赖时使用 Git submodule 固定版本。各部分的代码、设计源文件和测试归所属仓库。

## 从这里开始

| 入口 | 内容 |
| --- | --- |
| [当前工作区](progress/WORKSPACE.md) | 当前断点、工作目录、下一步 |
| [仓库地图](docs/repository-map.md) | 子项目边界、测试归属、创建时机 |
| [最终产品目标](docs/product-goals.md) | TI-Nspire 功能对照、CAP-01–22、应用及外设/电脑生态目标 |
| [总体架构](docs/architecture.md) | 软件与整机分层、自研范围 |
| [Pi 5 硬件基线](docs/decisions/0004-raspberry-pi-5-platform.md) | 换板决定、BSP/内存/I/O 与供电散热影响 |
| [微内核架构](docs/microkernel-architecture.md) | 保护域、权限、IPC/共享内存、调度、驱动与恢复、性能验收 |
| [微内核决策](docs/decisions/0005-rust-microkernel.md) | 自研 Rust 微内核选择与过渡边界 |
| [应用平台设计](docs/application-platform.md) | syscall/SDK、应用服务、GUI/文档、Python 与证明工具接入 |
| [Embassy 运行时研究](docs/research/embassy-runtime.md) | 用户态异步服务、CAS 预算/取消、有界通信与候选验收 |
| [底层实现计划](docs/system-implementation-plan.md) | M02–M07 实现工作包、运行时前置审计、Python/形式化必需验收 |
| [接口清单](docs/interfaces.md) | 软件、电气、机械和电源的跨项目约定 |
| [阶段计划](docs/roadmap.md) | 依赖、交付目标、验收条件 |
| [依赖管理](docs/submodules.md) | submodule 引用、版本更新、组合复现 |
| [开发约定](CONTRIBUTING.md) | Git 提交规范、新仓库初始化要求 |
| [进度总览](progress/README.md) | 已执行结果及其证据入口 |
| [System 项目里程碑](progress/projects/system.md) | Project 内独立编号的成果、验收及下一步 |
| [Linear 跟踪](docs/linear.md) | Initiative 与项目按实际启动建立的规则 |

## 目录职责

- `docs/`：设计、施工计划、接口和决策；不在此维护第二套完成状态。
- `progress/`：当前进度、实际验证结论和跨仓库版本引用。
- `templates/`：执行记录与联合验收记录的模板，开始对应工作后再实例化。
- `.githooks/`：版本化的提交信息检查规则。

当前已建立本仓库和 `casxi-system`，R01 从 ARM64 模拟验证开始。其他仓库仍为规划项，见仓库地图；尚无 submodule。

各子项目分别维护自己的 Project Milestone；整体路线图使用 R00–R06，System 的里程碑独立使用 M00–M07。跨项目正文用 `system/M00` 等引用，Initiative 只聚合 Projects。

首次克隆后在本仓库根目录启用提交检查：

```sh
git config --local core.hooksPath .githooks
```

本项目借鉴 homelab-build 的“设计与进度分离、明确接续入口、按证据记录验收”方式。文档采用简体中文，保留必要英文标识符。
