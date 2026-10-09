# R00 规划基线：历史记录

原文件：`progress/milestones/M00-planning.md`。正文保留当时的 M 编号和结论；这里的旧整体 M00/M01 对应 R00/R01，与 System 项目里程碑不同。当前路线图状态见 [进度总览](../../README.md)，原始证据不因搬迁扩展。

## M00：建立多仓库规划基线

本文件保留整体规划阶段的历史编号 M00，对应当前路线图 R00；它不是 Linear Initiative 或 System Project 的 Milestone。各子项目的 Milestone 在所属 Project 内独立编号。

- 日期：2026-10-07（America/Los_Angeles）
- 工作状态：COMPLETE
- 验证结果：PASS（文档、提交钩子与本地基线）
- 范围：只建立本地 calculator-build，形成施工规划、协调规则与提交规范。

### 完成条件

- [x] 记录用户选择的独立仓库结构，取代顶层 monorepo 方案。
- [x] 建立仓库职责、测试归属、创建触发点及 submodule 规则。
- [x] 建立系统/CAS/UI/硬件/机械的架构、接口草案和阶段计划。
- [x] 建立接续入口、状态规范及执行记录模板。
- [x] 核对文档链接、状态一致性与 Git 暂存差异。
- [x] 验证并启用 Conventional Commits 钩子，标题限制 72 字符。
- [x] 建立本地初始提交并确认工作树干净。

### 执行记录

#### 2026-10-07：初始化准备

只读核对 homelab-build 的 README、progress/CONTRIBUTING.md 和工作区组织，并查看 cryptolab-golang、self-website 的版本化 commit-msg 钩子与近期提交。

沿用计划/进度分离、WORKSPACE 接续和证据状态边界；提交钩子采用 cryptolab-golang 的检查逻辑，示例改为 Calculator 用语。没有修改参考仓库。

#### 2026-10-07：本地检查

- 一次性 Python 文档检查：15 份 Markdown、29 个相对链接全部有效，围栏配对与行尾空白检查通过。
- `sh -n .githooks/commit-msg` 通过；14 个钩子检查覆盖有效/破坏性标题、注释、72/73 字符边界、非法类型/scope、空描述、Git 特殊消息与缺失参数，均符合预期。
- 本仓库已初始化为 `main`，本地 `core.hooksPath=.githooks`，钩子有执行权限；未修改全局 Git 配置。
- Calculator 下仅有 calculator-build；没有 `.gitmodules` 或实现仓库。
- 架构审查补充 Rust 第三方依赖的锁定：各 workspace 提交 Cargo.lock，联合/独立验收分别注明实际入口与锁文件，使用 --locked。
- 当前待完成：暂存差异检查、初始提交与提交后状态核对。

#### 2026-10-07：规划基线提交

- `git diff --cached --check` 通过。
- 本地基线：`0164816 docs(plan): establish calculator multi-repository baseline`；提交时由启用的 commit-msg 钩子检查标题。
- 基线提交后 `git status --short --branch` 仅显示 `## main`，工作树干净；`git remote -v` 无输出。
- 本记录及进度总览随后收尾，完成范围仅为 M00 规划初始化；此前待完成的提交检查已完成。

### 未覆盖范围

未创建实现仓库、submodule、远程仓库或产品代码；算法、交叉编译、真机、显示/键盘、电源、PCB 和装配均为 NOT RUN。屏幕、键位、尺寸、续航及第三方库边界尚未确定。

### 下一入口

[M01/M02 计划](../../../plans/roadmap.md)；对应任务启动后创建所属仓库和执行记录。

### 2026-10-08：命名补充

用户确认代号 casxi、主标志 CASΞ、小图标 CΞ。协调仓库目录已更名为 `casxi-build`；本记录保留创建时名称和真实提交标题，当前命名见 [ADR-0002](../../../docs/decisions/0002-casxi-name.md)。M00 验收范围不变。
