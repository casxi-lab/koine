# 当前工作区

更新时间：2026-12-23（America/Los_Angeles）。本页只定位 checkout、worktree 与本机路径；本页不记当前提交，开始工作时核对实时 Git，远端与 submodule 以各仓实时 Git 配置为准（[一次工作的记录流程](../docs/governance/tracking.md#一次工作的记录流程) 第 1 步）。存储遵循项目组新的目录约定：稳定入口 `~/Documents/Repository`，主 checkout 在 `projects/calculator/repos/`，worktree 在 `projects/calculator/worktrees/<repo>/<topic>/`；存储盘未挂载时停止，旧路径仅作兼容，历史收据路径保留。2026-11-08 之前登记的工作树行与清理记录已移到 [工作区归档](../archive/progress/archive/workspace.md)，只供查阅。

krepi、kosmo、kalyx、kamp、krino、kyklo、kyto 与 ktema 的主 checkout 已设 `core.hooksPath=.githooks`（[本地启用](../CONTRIBUTING.md#本地启用)），提交身份为仓库内设置的 GitHub noreply 地址。

| 用途 | 本地路径 | 分支与核对基线 |
| --- | --- | --- |
| koine 主 checkout（原 casxi-build） | `/Users/erthoaers/Documents/Repository/projects/calculator/repos/koine`（旧路径 `repos/casxi-build` 是指向它的兼容链接） | `main`，远端 `casxi-lab/koine`；新任务的 worktree 在 `/Volumes/Repository/projects/calculator/worktrees/koine/<topic>/`，此前的 `worktrees/casxi-build/<topic>/` 保留原名 |
| koine skill 的只读 worktree（`skills-live`） | `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/koine/skills-live` | detached 在 `origin/main`，只读（[安装](../tools/skills/README.md#安装)）；`/Volumes/Repository/.claude/skills/`（Claude rc 的根目录，OD-D454）与兼容入口 `/Users/erthoaers/Documents/Calculator/.claude/skills/` 下各有六个条目，是指向它 `tools/skills/` 中同名目录的符号链接，建立与快进见 [skill 的安装与更新](../tools/skills/README.md)；长期保留，是磁盘清理的例外：满足清理条件也不删（OD-D13，[开工记录](history/koine/2026-11-20-a01-t04-start.md#负责人的决定)） |
| krepi、kosmo、kalyx 主 checkout | `/Users/erthoaers/Documents/Repository/projects/calculator/repos/krepi`、`/Users/erthoaers/Documents/Repository/projects/calculator/repos/kosmo`、`/Users/erthoaers/Documents/Repository/projects/calculator/repos/kalyx` | 均为 `main`，远端在 `casxi-lab` |
| kamp 主 checkout | `/Users/erthoaers/Documents/Repository/projects/calculator/repos/kamp` | `main`，远端在 `casxi-lab` |
| kyklo 主 checkout | `/Users/erthoaers/Documents/Repository/projects/calculator/repos/kyklo` | `main`，远端在 `casxi-lab` |
| krino 主 checkout | `/Users/erthoaers/Documents/Repository/projects/calculator/repos/krino` | `main`，远端在 `casxi-lab` |
| kyto 主 checkout | `/Users/erthoaers/Documents/Repository/projects/calculator/repos/kyto` | `main`，远端在 `casxi-lab` |
| ktema 主 checkout | `/Users/erthoaers/Documents/Repository/projects/calculator/repos/ktema` | `main`，远端在 `casxi-lab` |
| casxi-atlas 旧 checkout | `/Users/erthoaers/Documents/Repository/projects/calculator/repos/casxi-atlas` | 远端 `erthoaers/casxi-atlas` 已归档（只读）；推送程序从 `repos/koine/atlas/deploy` 运行 |
| kyma 归档树 | `/Users/erthoaers/Documents/Repository/projects/calculator/repos/kyma` | 停在 `3dd6dd9` |
| casxi-system 冻结树 | `/Users/erthoaers/Documents/Repository/projects/calculator/repos/casxi-system` | 冻结在注释标签 `legacy/2026-11-03`（标签对象 `c64de41`，指向 `ec8305c`） |
| casxi-cas 冻结树 | `/Users/erthoaers/Documents/Repository/projects/calculator/repos/casxi-cas` | 冻结在 PR #78 的合并提交 `f2d2fba`，注释标签 `legacy/2026-11-05`（标签对象 `64b3b8b`）已推送（[ADR-0024](../docs/decisions/0024-kalyx-refoundation.md)）；查阅时检出该标签 |

其余事实不在本页：仓库的职责、可见性、建立、冻结与归档见 [仓库地图](../docs/governance/repositories.md#仓库) 及其所链的记录；各项目的状态、计划与续作入口见 [进度总览](README.md)；构建、测试与工具链见各仓库的 README（[实现仓库文档与初始化要求](../CONTRIBUTING.md#实现仓库文档与初始化要求)）；合并见 [kalyx](../plans/kalyx.md#任务行与执行)、[kosmo](../plans/kosmo.md#任务行与执行)、[kamp](../plans/kamp.md#任务行与执行)、[krino](../plans/krino.md#任务行与执行)、[kyklo](../plans/kyklo.md#任务行与执行) 交付计划的“合并”一条与仓库地图的 krepi 一行。
