# 当前工作区

更新时间：2026-11-08（America/Los_Angeles）。本页只定位 checkout 和续作入口；开始工作仍须检查实时 Git 状态。存储遵循项目组新的目录约定：稳定入口 `~/Documents/Repository`，主 checkout 在 `projects/calculator/repos/`，worktree 在 `projects/calculator/worktrees/<repo>/<topic>/`；存储盘未挂载时停止，旧路径仅作兼容，历史收据路径保留。2026-11-08 之前登记的工作树行与清理记录已移到 [工作区归档](archive/workspace.md)，只供查阅。

| 用途 | 本地路径 | 分支与核对基线 |
| --- | --- | --- |
| casxi-build 主 checkout | `/Users/erthoaers/Documents/Repository/projects/calculator/repos/casxi-build` | `main`；任务分支的 worktree 在 `/Volumes/Repository/projects/calculator/worktrees/casxi-build/<topic>/`；续作核对实时 Git |
| krepi、kosmo、kalyx 主 checkout | `/Users/erthoaers/Documents/Repository/projects/calculator/repos/krepi`、`/Users/erthoaers/Documents/Repository/projects/calculator/repos/kosmo`、`/Users/erthoaers/Documents/Repository/projects/calculator/repos/kalyx` | 均为 `main`，远端在 `casxi-lab`（public）；三仓 main 受规则集保护，要求 `cargo xtask check` 通过（[关闭记录](history/krepi/2026-11-05-f00-t02-close.md)）；三仓的 `rust-toolchain.toml` 都固定 1.99.0，检查入口 `cargo xtask check`；已设 `core.hooksPath=.githooks`，提交身份为仓库内设置的 GitHub noreply 地址，合并在本机完成（经 API 合并的提交作者是账号主邮箱）；当前提交见 [krepi 0.1 状态](projects/krepi-0.1.md)、[kalyx 0.2 状态](projects/kalyx-0.2.md) 与 [kosmo 0.1 状态](projects/kosmo-0.1.md)，续作核对实时 Git |
| kamp、krino、kyklo 主 checkout | `/Users/erthoaers/Documents/Repository/projects/calculator/repos/kamp`、`/Users/erthoaers/Documents/Repository/projects/calculator/repos/krino`、`/Users/erthoaers/Documents/Repository/projects/calculator/repos/kyklo` | 均为 `main`，远端在 `casxi-lab`（private），初始提交分别为 `1d11cc0`、`ccea756`、`dca28ef`（[建仓记录](history/maintenance/2026-11-08-kamp-krino-kyklo-repositories.md)）；main 受规则集保护，要求 `cargo xtask check` 通过；`rust-toolchain.toml` 固定 1.99.0；已设 `core.hooksPath=.githooks`，提交身份为仓库内设置的 GitHub noreply 地址；没有产品代码；续作核对实时 Git |
| casxi-system 冻结树 | `/Users/erthoaers/Documents/Repository/projects/calculator/repos/casxi-system` | 冻结在注释标签 `legacy/2026-11-03`（标签对象 `c64de41`，指向 `ec8305c`）；冻结说明经 PR #56 合入 `main@b832507`（[关闭记录](history/krepi/2026-11-03-f00-t00-close.md)）；只作查阅与搬运来源，不再在其中开发 |
| casxi-cas 冻结树 | `/Users/erthoaers/Documents/Repository/projects/calculator/repos/casxi-cas` | 冻结在 PR #78 的合并提交 `f2d2fba`，注释标签 `legacy/2026-11-05`（标签对象 `64b3b8b`）已推送（[ADR-0024](../docs/decisions/0024-kalyx-refoundation.md)）；只作参考与答案向量来源，查阅时检出该标签，不再在其中开发 |

- [krepi 0.1 当前状态与下一步](projects/krepi-0.1.md)；[0.1 任务/依赖计划](../plans/krepi-0.1.md)；[阶段总览](README.md)。冻结的 System 状态与计划见 [状态归档](archive/system.md) 与 [计划归档](../plans/archive/system.md)。
- [kalyx 0.2 当前状态与下一步](projects/kalyx-0.2.md)；[0.2 任务/依赖计划](../plans/kalyx-0.2.md)；0.1 已关闭，见 [0.1 状态](projects/kalyx-0.1.md)；主机开发独立于系统接入。CAS 已冻结（[ADR-0024](../docs/decisions/0024-kalyx-refoundation.md)）：状态与计划见 [CAS 状态归档](archive/cas.md) 与 [计划归档](../plans/archive/cas.md)；casxi-cas 只在 `f2d2fba` 处查阅，不再在其中开发，[工作区归档](archive/workspace.md) 中 casxi-cas 工作树的在途工作只按 SHA 登记为 kalyx 的输入（[CAS 迁移表](../plans/cas-id-migration.md#2026-11-05-冻结与-kalyx-重建)），不再续作。
- [kosmo 0.1 当前状态与下一步](projects/kosmo-0.1.md)；[0.1 任务/依赖计划](../plans/kosmo-0.1.md)；只在主机上开发，kalyx 取自 crates.io 的 `kalyx 0.1.0`（[ADR-0030](../docs/decisions/0030-kosmo-project.md)）。
- [kyma 0.1 当前状态与下一步](projects/kyma-0.1.md)、[kyto 0.1 当前状态与下一步](projects/kyto-0.1.md)；[kyma 0.1 任务计划](../plans/kyma-0.1.md)、[kyto 0.1 任务计划](../plans/kyto-0.1.md)；两仓在 [ADR-0031](../docs/decisions/0031-kyma-kyto-hardware-line.md) 合入之后建立，建立后在上表加主 checkout 一行；纸模、样件开箱与测量由负责人或其指定的人动手（ADR-0031 决策 14）。
- krepi、kosmo、kalyx、kamp、krino、kyklo 的构建与测试入口以各自的 README 为准。冻结的旧树按 `casxi-system/README.md` 在标签 `legacy/2026-11-03` 处查阅，不再在其中开发；测试与原始输出留在各自仓库，使用其自己的环境。
- 仓库清单与创建状态以 [仓库地图](../docs/governance/repositories.md#仓库) 为准；远端与 submodule 以各仓实时 Git 配置为准，其他组件按 [仓库规则](../docs/governance/repositories.md) 在工作启动时建立。
- 硬件配置、已装卡/验收制品和未验证范围统一见项目页；本文不推定实时电源、串口或存储卡状态。
- 旧编号见 [迁移表](../plans/id-migration.md)，外部登记见 [Linear](linear.md)。
