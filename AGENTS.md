# koine 仓库（原 casxi-build）工作约定

本页只写两样：什么工作先读哪页、调用哪个 skill，以及几条硬规则；规则的正文都在所链的页面。各账号从 `/Volumes/Repository`（Claude rc 的根目录）或兼容入口 `Calculator/` 开工的会话另守项目组的 `~/Documents/Repository/projects/calculator/AGENTS.md`（不在本仓库中）。两份的分工：项目组的只写本机环境的规则（本机存储、重任务与“会话规则”的前四条）与指向；koine 的流程规则以本仓库中的所属页为准。

## 路由

| 要做的事 | 先读 | skill |
| --- | --- | --- |
| 开工、续作、选任务 | [工作区](progress/WORKSPACE.md)、[进度总览](progress/README.md) 所链的阶段状态页、[任务边界与防扩张规则](docs/governance/task-scoping.md) | [`koine-line`](tools/skills/koine-line/SKILL.md)；六个 skill 与安装见 [skill 说明](tools/skills/README.md) |
| 写开工、批次、关闭、停止或决定记录 | [跟踪约定](docs/governance/tracking.md)、[文档元数据](docs/governance/metadata.md) | [`koine-record`](tools/skills/koine-record/SKILL.md) |
| 改计划、写 ADR | 所属项目的交付计划：[krepi](plans/krepi.md)、[kalyx](plans/kalyx.md)、[kosmo](plans/kosmo.md)、[kyto](plans/kyto.md)、[kamp](plans/kamp.md)、[krino](plans/krino.md)、[kyklo](plans/kyklo.md)、[koine](plans/koine.md) | [`koine-plan-change`](tools/skills/koine-plan-change/SKILL.md) |
| 在实现仓库开 PR、合并 | [开发约定](CONTRIBUTING.md)、[仓库地图](docs/governance/repositories.md)、[submodule 规则](docs/governance/submodules.md) | [`koine-impl-pr`](tools/skills/koine-impl-pr/SKILL.md) |
| 发起或回应一轮审查 | 所属项目交付计划的“审查”一条 | [`koine-review`](tools/skills/koine-review/SKILL.md) |
| 交出或接手一个项目会话的工作（任务会话不交接） | [记录流程](docs/governance/tracking.md#一次工作的记录流程) 的“交接说明”一条 | [`koine-handoff`](tools/skills/koine-handoff/SKILL.md) |
| 产品目标与设计 | [能力目录](docs/product/capabilities.md)、[总体架构](docs/architecture/overview.md)、[ADR](docs/decisions/)；内核的目标架构以 krepi 的 `docs/architecture.md` 为准 | — |
| 内核形式化与证明 | [形式化验证的组织](plans/krepi.md#形式化验证的组织)、[功能与证明联合验收](docs/governance/tracking.md#功能与证明联合验收)、[证明驱动开发规范](docs/governance/proof-development.md)、[证明驱动的功能开发](CONTRIBUTING.md#证明驱动的功能开发)、[ADR-0008](docs/decisions/0008-kernel-formal-verification.md) | — |
| 编号、状态值、证据与 Linear | [跟踪约定](docs/governance/tracking.md)、[Linear 同步规则](docs/governance/linear.md) | — |
| 仓库、产品名、冻结的旧树与测试归属 | [仓库地图](docs/governance/repositories.md) | — |
| 文档的归属、写法与检查 | [开发约定](CONTRIBUTING.md)、[文档类别与生命周期](docs/governance/documents.md)、[文档元数据](docs/governance/metadata.md) | — |

## 硬规则

1. 修改前核对 Git 根目录、分支、HEAD 与未提交的改动，保留已有工作（[记录流程](docs/governance/tracking.md#一次工作的记录流程)）。
2. 只做当前阶段推进队列活动位上的任务；任务行即全部范围，新发现登记，出现 TS-07 的停止条件就停（[任务边界与防扩张规则](docs/governance/task-scoping.md)）。
3. 每类事实只在一处维护，当前状态只写在阶段状态页（[文档信息归属](CONTRIBUTING.md#文档信息归属)）。
4. 每批一个 Task ID、一个 PR，做完先提交并推送，由 PR 上的 CI 验证；上一份记录的 PR 合并之后才开下一批；不由规划自动触发采购、远程创建、发布或写卡（[分支与提交粒度](CONTRIBUTING.md#分支与提交粒度)、[记录流程](docs/governance/tracking.md#一次工作的记录流程)）。
5. 检查以 CI 为准，适用于全部项目（[记录流程](docs/governance/tracking.md#一次工作的记录流程) 的同名一条）；koine 的变更，CI 工作流 `check` 有的检查看 PR 上的结果，本机只跑 `git diff --check` 一类不算重任务的与 CI 没有的（[提交前检查](CONTRIBUTING.md#提交前检查)）；YAML 头照 [文档元数据](docs/governance/tracking.md#文档元数据)。
6. 冻结的 System、CAS 与 kyma 不再新增或修改（[仓库地图](docs/governance/repositories.md#仓库)、[冻结清单](docs/governance/documents.md#冻结清单)）。
7. 实现仓库的文档与注释用英文，不写 agent 过程、里程碑编号与历史台账（[实现仓库文档与初始化要求](CONTRIBUTING.md#实现仓库文档与初始化要求)）。
