# casxi-build

Casxi（CASΞ / CΞ）的协调仓库，保存产品目标、架构、交付计划、决策和经核对的证据引用。实现与原始测试结果属于各组件仓库；父目录 `Calculator/` 不是 monorepo。

## 从这里开始

| 要做什么 | 入口 |
| --- | --- |
| 继续当前工作 | [工作区](progress/WORKSPACE.md) → [System 当前状态](progress/projects/system.md) / [CAS 当前状态](progress/projects/cas.md) |
| 看要交付什么 | [产品能力 CAP-01–23](docs/product/capabilities.md) → [跨项目路线图](plans/roadmap.md)；CAS 的长期范围见 [目标功能全集](plans/cas-target-scope.md) |
| 查看具体任务与依赖 | [System 计划](plans/system.md)、[CAS 0.5 阶段](plans/cas-0.5.md) / [版本计划](plans/cas-versions.md) / [CAS 归档里程碑](plans/archive/cas-features.md)；[System 迁移](plans/id-migration.md) / [CAS 迁移](plans/cas-id-migration.md) |
| 理解设计 | [总体架构](docs/architecture/overview.md) → 其中的专题入口 |
| 开发 Pi 5：发布镜像与控制电源 | [无卡网络启动](docs/architecture/pi5-network-boot.md)、[LCUS-1 继电器控制](docs/architecture/pi5-relay-control.md) |
| 推进内核形式化 | [分层精化与可信边界](docs/architecture/kernel-formal-verification.md) → [形式化 V 系列](plans/system.md#形式化验证里程碑序列)；与功能路线并行，应用侧 Lean/Lake 运行分别验收 |
| 提案、设计与功能证明验收 | [证明驱动开发规范](docs/governance/proof-development.md) → [功能提案模板](templates/feature-proposal.md) → [实际对象等待提案](docs/proposals/object-wait.md) |
| 阅读内核研究与候选实验 | [2026-10 内核研究](docs/research/kernel-research-2026-10.md) → [实验矩阵](docs/research/kernel-experiments-2026-10.md)；研究不代表已采纳或验收 |
| 确认责任与记录位置 | [工作约定](AGENTS.md)、[开发约定](CONTRIBUTING.md)、[仓库地图](docs/governance/repositories.md)、[跟踪规则](docs/governance/tracking.md) |
| 查看进度与历史 | [阶段总览](progress/README.md)、[System 证据入口](progress/projects/system.md#证据索引)、[Linear 登记](progress/linear.md) |

## 目录职责

```text
docs/product/       最终需求与能力编号
docs/architecture/  技术契约、接口与设计依据
docs/decisions/     已采纳决策及其理由、替代关系
docs/governance/    仓库、依赖、跟踪与同步规则
docs/research/      有日期和边界的候选研究
docs/proposals/     System 功能需求、规格设计及证明准入提案；CAS 提案记录
plans/              交付范围、任务依赖、编号迁移
progress/projects/  项目聚合入口与各主线唯一的当前状态
progress/history/   已发生的验证与管理记录
templates/          实际执行时使用的记录模板
scripts/            本仓文档一致性检查
tools/heavy/        本机共用的重任务锁 heavy.sh、配置与部署说明
```

产品方向以 Rust/AArch64 自研微内核和 Raspberry Pi 5 为基础；CAS/UI 使用普通 Rust `std`，完整应用环境、多核及真实计算并行是必需目标。计划和决策不表示功能已实现；精确结果及限定范围只读项目状态页。

首次运行先用 `python3 -m venv .venv` 创建本仓环境；文档维护后运行 `.venv/bin/python scripts/check-docs.py` 和 `git diff --check`。检查脚本仅使用 Python 标准库，不需要安装第三方依赖；不跨仓共享环境。

三个仓库共用的重任务锁 `heavy.sh` 及其配置在 `tools/heavy/`，用法见 [README](tools/heavy/README.md)，部署与回退见 [DEPLOY](tools/heavy/DEPLOY.md)；本机安装在项目组的 `artifacts/casxi-cas/locks/`，与这里逐字节相同，更新时整体替换。
