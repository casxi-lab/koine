<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
  <img alt="koine" src=".github/assets/logo.svg" height="64">
</picture>

# koine

Casxi（CASΞ / CΞ）的协调仓库 `casxi-lab/koine`（2026-11-17 由 `casxi-build` 转移改名，[ADR-0054](docs/decisions/0054-koine-project.md)），保存产品目标、架构、交付计划、决策和经核对的证据引用。整机与总品牌为 casξ；操作系统 krepi、桌面环境与桌面应用 GUI 开发框架 kosmo、CAS 库 kalyx、绘图 kamp、形式化工作台 krino、动态几何 kyklo、硬件 kyto（电气、结构与 HIL）、文档治理与工具 koine 等产品名与仓库的对应见 [仓库地图](docs/governance/repositories.md#产品名)。实现与原始测试结果属于各组件仓库，例外是 `atlas/`：项目追踪工具 atlas 的代码与测试；casξ 不是 monorepo，各仓库彼此独立（本机布局见[仓库地图](docs/governance/repositories.md)）。

## 从这里开始

| 要做什么 | 入口 |
| --- | --- |
| 继续当前工作 | [工作区](progress/WORKSPACE.md) → [krepi 0.1 当前状态](progress/projects/krepi-0.1.md) / [kalyx 0.3 当前状态](progress/projects/kalyx-0.3.md) / [kosmo 0.3 当前状态](progress/projects/kosmo-0.3.md) / [kyto 0.2 当前状态](progress/projects/kyto-0.2.md) / [kamp 0.1 当前状态](progress/projects/kamp-0.1.md) / [krino 0.1 当前状态](progress/projects/krino-0.1.md) / [kyklo 0.1 当前状态](progress/projects/kyklo-0.1.md) / [koine 0.4 当前状态](progress/projects/koine-0.4.md) |
| 看要交付什么 | [产品能力 CAP-01–23](docs/product/capabilities.md) → [跨项目路线图](plans/roadmap.md)；krepi、kalyx、kosmo、kyto、kamp、krino、kyklo 与 koine 的长期范围分别见 [krepi 目标全集](plans/krepi-target-scope.md)、[kalyx 目标全集](plans/kalyx-target-scope.md)、[kosmo 目标全集](plans/kosmo-target-scope.md)、[kyto 目标全集](plans/kyto-target-scope.md)、[kamp 目标全集](plans/kamp-target-scope.md)、[krino 目标全集](plans/krino-target-scope.md)、[kyklo 目标全集](plans/kyklo-target-scope.md) 与 [koine 目标全集](plans/koine-target-scope.md) |
| 查看具体任务与依赖 | [krepi 交付计划](plans/krepi.md) → [krepi 0.1 阶段](plans/krepi-0.1.md)；[kalyx 交付计划](plans/kalyx.md) → [kalyx 0.3 阶段](plans/kalyx-0.3.md)（实例化决定见 [ADR-0096](docs/decisions/0096-kalyx-0.3-instantiation.md)，上一阶段见 [kalyx 0.2 阶段](plans/kalyx-0.2.md)）；[kosmo 交付计划](plans/kosmo.md) → [kosmo 0.3 阶段](plans/kosmo-0.3.md)（立项决定见 [ADR-0030](docs/decisions/0030-kosmo-project.md)，上一阶段见 [kosmo 0.2 阶段](plans/kosmo-0.2.md)）；[kyto 交付计划](plans/kyto.md) → [kyto 0.2 阶段](plans/kyto-0.2.md)（立项决定见 [ADR-0031](docs/decisions/0031-kyma-kyto-hardware-line.md)，kyma 并入与 HIL 见 [ADR-0036](docs/decisions/0036-kyma-into-kyto-and-hil.md)，上一阶段见 [kyto 0.1 阶段](plans/kyto-0.1.md)）；[kamp 交付计划](plans/kamp.md) → [kamp 0.1 阶段](plans/kamp-0.1.md)（立项决定见 [ADR-0116](docs/decisions/0116-kamp-project.md)）；[krino 交付计划](plans/krino.md) → [krino 0.1 阶段](plans/krino-0.1.md)（立项决定见 [ADR-0087](docs/decisions/0087-krino-project.md)）；[kyklo 交付计划](plans/kyklo.md) → [kyklo 0.1 阶段](plans/kyklo-0.1.md)（立项决定见 [ADR-0126](docs/decisions/0126-kyklo-project.md)）；[koine 交付计划](plans/koine.md) → [koine 0.4 阶段](plans/koine-0.4.md)（立项决定见 [ADR-0054](docs/decisions/0054-koine-project.md)，上一阶段见 [koine 0.3 阶段](plans/koine-0.3.md)）；[krepi 旧编号对照](plans/krepi-id-migration.md) / [System 迁移](https://github.com/casxi-lab/koine/blob/d30873de8e48f41e4d92d115703fbd4bb5a389e8/archive/plans/id-migration.md) / [CAS 迁移](https://github.com/casxi-lab/koine/blob/d30873de8e48f41e4d92d115703fbd4bb5a389e8/archive/plans/cas-id-migration.md) |
| 查阅冻结的 System 计划 | [ADR-0017](docs/decisions/0017-krepi-refoundation.md) → [System 计划归档](https://github.com/casxi-lab/koine/blob/d30873de8e48f41e4d92d115703fbd4bb5a389e8/archive/plans/archive/system.md) / [System 状态归档](https://github.com/casxi-lab/koine/blob/d30873de8e48f41e4d92d115703fbd4bb5a389e8/archive/progress/archive/system.md)；过程见 [重新立项记录](progress/history/krepi/2026-11-03-refoundation.md) |
| 查阅冻结的 CAS 计划 | [ADR-0024](docs/decisions/0024-kalyx-refoundation.md) → [CAS 计划归档](https://github.com/casxi-lab/koine/blob/d30873de8e48f41e4d92d115703fbd4bb5a389e8/archive/plans/archive/cas.md) / [0.5 阶段](https://github.com/casxi-lab/koine/blob/d30873de8e48f41e4d92d115703fbd4bb5a389e8/archive/plans/archive/cas-0.5.md) / [版本计划](https://github.com/casxi-lab/koine/blob/d30873de8e48f41e4d92d115703fbd4bb5a389e8/archive/plans/archive/cas-versions.md) / [目标功能全集](https://github.com/casxi-lab/koine/blob/d30873de8e48f41e4d92d115703fbd4bb5a389e8/archive/plans/archive/cas-target-scope.md) / [CAS 状态归档](https://github.com/casxi-lab/koine/blob/d30873de8e48f41e4d92d115703fbd4bb5a389e8/archive/progress/archive/cas.md)；过程见 [kalyx 立项记录](progress/history/kalyx/2026-11-06-refoundation.md) |
| 查阅冻结的 kyma 计划 | [ADR-0036](docs/decisions/0036-kyma-into-kyto-and-hil.md) → [kyma 计划归档](https://github.com/casxi-lab/koine/blob/d30873de8e48f41e4d92d115703fbd4bb5a389e8/archive/plans/archive/kyma.md) / [0.1 阶段](https://github.com/casxi-lab/koine/blob/d30873de8e48f41e4d92d115703fbd4bb5a389e8/archive/plans/archive/kyma-0.1.md) / [目标全集](https://github.com/casxi-lab/koine/blob/d30873de8e48f41e4d92d115703fbd4bb5a389e8/archive/plans/archive/kyma-target-scope.md) / [kyma 0.1 状态归档](https://github.com/casxi-lab/koine/blob/d30873de8e48f41e4d92d115703fbd4bb5a389e8/archive/progress/archive/kyma-0.1.md)；过程见 [归档记录](progress/history/maintenance/2026-11-10-kyma-archive.md) 与 [重新实例化记录](progress/history/kyto/2026-11-10-reinstantiation.md) |
| 理解设计 | [总体架构](docs/architecture/overview.md) → 其中的专题入口 |
| 开发 Pi 5：发布镜像与控制电源 | [无卡网络启动](docs/architecture/pi5-network-boot.md)、[LCUS-1 继电器控制](docs/architecture/pi5-relay-control.md) |
| 推进内核形式化 | [分层精化与可信边界](docs/architecture/kernel-formal-verification.md) → [krepi 形式化验证的组织](plans/krepi.md#形式化验证的组织) → [0.1 形式化验证里程碑](plans/krepi-0.1.md#形式化验证里程碑)；规格先行，与功能路线交错推进，应用侧 Lean/Lake 运行分别验收 |
| 提案、设计与功能证明验收 | [证明驱动开发规范](docs/governance/proof-development.md) → [功能提案模板](templates/feature-proposal.md) |
| 阅读内核研究与候选实验 | [krepi 目标研究](docs/research/krepi-target-foundations.md#域文档索引) → [SMP 与并发](docs/research/krepi-target/kp-smp-concurrency.md)、[调度、预算与时间](docs/research/krepi-target/ks-scheduling-time.md)；研究不代表已采纳或验收 |
| 确认责任与记录位置 | [工作约定](AGENTS.md)、[开发约定](CONTRIBUTING.md)、[仓库地图](docs/governance/repositories.md)、[跟踪规则](docs/governance/tracking.md) |
| 查看进度与历史 | [阶段总览](progress/README.md)、[System 证据入口（冻结）](https://github.com/casxi-lab/koine/blob/d30873de8e48f41e4d92d115703fbd4bb5a389e8/archive/progress/archive/system.md#证据索引)、[Linear 登记](progress/linear.md) |

## 目录职责

| 目录 | 说明 |
| --- | --- |
| [`docs/product/`](docs/product/) | 最终需求与能力编号 |
| [`docs/architecture/`](docs/architecture/) | 技术契约、接口与设计依据 |
| [`docs/decisions/`](docs/decisions/) | 已采纳决策及其理由、替代关系 |
| [`docs/governance/`](docs/governance/) | 仓库、依赖、跟踪与同步规则 |
| [`docs/research/`](docs/research/) | 有日期和边界的候选研究 |
| [`docs/proposals/`](docs/proposals/) | System 功能需求、规格设计及证明准入提案；krepi 决策任务的比较提案；kosmo 显示栈提案（[立场清单](docs/proposals/kosmo-display-stack.md)）；CAS 提案记录（冻结前） |
| [`plans/`](plans/) | 交付范围、任务依赖、编号迁移；archive/plans/archive/ 为冻结的旧计划 |
| [`progress/projects/`](progress/projects/) | 项目聚合入口与各阶段唯一的当前状态 |
| [`progress/history/`](progress/history/) | 已发生的验证与管理记录 |
| [`templates/`](templates/) | 实际执行时使用的记录模板 |
| [`tools/heavy/`](tools/heavy/) | 本机共用的重任务锁 heavy.sh、配置、测试与部署说明 |
| [`tools/archive-offload/`](tools/archive-offload/) | 已完成的清理归档批次外移到 GCS 的工具、配置与测试；用法见 [README](tools/archive-offload/README.md) |
| [`.github/`](.github/) | CI 工作流与图像资源 |

产品方向以 Rust/AArch64 自研微内核与 BCM2712 平台为基础：开发板为 Raspberry Pi 5 整板与 CM5（Raspberry Pi Compute Module 5），首个产品有横握手持直板与翻盖小本两个形态族，整机都用 CM5 加 kyto 自研载板（[ADR-0039](docs/decisions/0039-kyto-form-families-and-cm5-platform.md)）；CAS/UI 使用普通 Rust `std`，完整应用环境、多核及真实计算并行是必需目标。计划和决策不表示功能已实现；精确结果及限定范围只读项目状态页。

文档的检查都是 `atlas/` 抽取器的诊断，本仓库没有 Python 检查，worktree 不建 `.venv`（[ADR-0086](docs/decisions/0086-koine-single-gate.md)；旧 worktree 中留下的 `.venv/` 仍由 [`.gitignore`](.gitignore) 忽略）。文档维护后在本机运行 `git diff --check`，其余检查由 PR 上的 CI 工作流 `check` 跑；复现用的命令见 [提交前检查](CONTRIBUTING.md#提交前检查)。

三个仓库共用的重任务锁 `heavy.sh` 及其配置在 `tools/heavy/`，用法见 [README](tools/heavy/README.md)，部署与回退见 [DEPLOY](tools/heavy/DEPLOY.md)；本机安装在项目组的 `artifacts/casxi-cas/locks/`，与这里逐字节相同，更新时整体替换。
