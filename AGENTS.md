# casxi-build 工作约定

- 项目代号为 `casxi`，主标志为 `CASΞ`，小图标为 `CΞ`；仓库使用 `casxi-*`，遵循 `docs/decisions/0002-casxi-name.md`。
- 开始或续作先读 `progress/WORKSPACE.md`、`docs/repository-map.md` 和相关里程碑记录；修改前检查 Git 根目录、分支和未提交内容。
- `Calculator/` 是独立仓库的父目录，不是 monorepo。已建立 `casxi-build` 和 `casxi-system`；其他仓库在对应工作开始时建立，不批量创建空仓库。
- `casxi-build` 保存施工图纸、跨仓库接口、计划、决策及经核对的结果引用；实现、测试用例、夹具、硬件设计和原始测试输出归对应子仓库。
- 跨仓库源码引用使用 Git submodule，遵循 `docs/submodules.md`；不依赖旁边未固定版本的手工 checkout，不建立循环依赖。
- Rust、Zero 2 WH、裸机系统、自研 CAS 和独立 Git 仓库是已确认方向。最终能力目录见 `docs/product-goals.md`；具体屏幕、键位、供电、尺寸、库选型和每期实现子范围按接口清单保留为待定。
- 可扩展应用平台遵循 `docs/decisions/0003-extensible-application-platform.md` 与 `docs/application-platform.md`；syscall 与服务语义分层，EL0/MMU/抢占是后续必经项。可信同地址空间原型不等于隔离或强制取消已实现。
- Python 和本地形式化编译/运行/检查为必需交付，引擎待选不等于功能可选。按 `docs/system-implementation-plan.md` 推进；SDK/mock/主机预编译/checker-only 不能替代真实闭环，稳定 ABI 先经过运行时样例验证。
- 当前进入路线图 R01；用户要求先进行模拟验证，再适配 Zero 2 WH。模拟结果与真机验收分别记录。
- Python 工具使用所属仓库自己的 `.venv`；不跨仓共享环境或依赖全局包，虚拟环境不进入 Git。
- 新建任何 casxi 子仓库时，复制并启用本仓库的 `.githooks/commit-msg`，按 `CONTRIBUTING.md` 使用 Conventional Commits 和 72 字符标题限制；不修改全局 Git 配置。
- 进度只有一个权威记录；`WORKSPACE.md` 保持简短。工作状态和验证结果分开记录，保留 `NOT RUN`、`PASS`、`FAILED`、`QUALIFIED` 的边界。
- Linear Project 在对应工作实际开始时建立；R01 已启动 system，其他板块继续按需建立。遵循 `docs/linear.md`，同步后回读并在 `progress/linear.md` 登记。
- Linear 项目显示名沿用「Initiative 名称 · 功能名称」，例如 `casxi · System`；Git 仓库继续使用 `casxi-system` 等 kebab-case 名称，不将仓库名直接用作 Linear 显示名。
- Milestone 归属具体 Project，各子项目独立从 M00 编号；跨仓库引用写为 `system/M00` 等。Initiative 聚合 Projects；整体路线图使用 R00–R06（旧 M00–M06），不得当成 Initiative Milestone。
- 主机测试、交叉编译、模拟器、真机、PCB 图纸检查和实际装配分别验收。不能用一种通过替代另一种。
- 当前没有远程仓库、发布或采购任务；后续相关操作以用户授权为准。
- 文档改动检查相对链接、状态一致性与 `git diff --check`；提交检查钩子改变时验证合法、非法及边界标题。
