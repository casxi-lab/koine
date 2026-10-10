# 当前工作区

更新时间：2026-10-10（America/Los_Angeles）。本页只定位 checkout 和续作入口；开始工作仍须检查实时 Git 状态。存储遵循项目组新的目录约定：稳定入口 `~/Documents/Repository`，主 checkout 在 `projects/calculator/repos/`，worktree 在 `projects/calculator/worktrees/<repo>/<topic>/`；存储盘未挂载时停止，旧路径仅作兼容，历史收据路径保留。

| 用途 | 本地路径 | 分支与核对基线 |
| --- | --- | --- |
| 协调 | `/Users/erthoaers/Documents/Repository/projects/calculator/repos/casxi-build` | 主目录当前由其他工作使用；分支/HEAD 以实时核对为准，CAS 功能协调使用下列独立 checkout |
| CAS 功能协调 | `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-build/cas-features` | `docs/component-repository-standards`；从 `4edcaa8` 接续既有功能验收记录，使用本 checkout 的 `.venv` |
| 系统实现 | `/Users/erthoaers/Documents/Repository/projects/calculator/repos/casxi-system` | `feat/user-monotonic-clock`；基线 `8c145c7e1eb3d147a29a20bacb6f651fe79b1398`，从已合并的 `main@88eba41` 继续；开始续作仍重新核对实时状态 |
| CAS 实现 | `/Users/erthoaers/Documents/Repository/projects/calculator/repos/casxi-cas` | `test/reviewed-root-work-contracts`；核对提交 `8eb5d979edc8da4886c938b31cebe5bc9f5201b9`；独立求根候选与尾部调查的分支/验收边界见 CAS 项目页，开始续作时重新核对状态 |
| CAS 性能测试/优化 | `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-cas/performance-corpus` | `perf/external-corpus`；从 `8eb5d97` 建立独立 checkout，扩展语料与候选验证；功能开发使用下列独立 checkout，不在此改动功能版本 |
| CAS 功能开发 | `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-cas/exact-matrices` | `feat/algebra-advancement`；核对提交 `b69667f5aeec1b4e081ef222388d1037d7c0af98`；原 v0.4 的 `feat/exact-matrices` / `69d7146` 分支保留。v0.5 状态见 CAS 项目页；不切换或合入性能候选分支 |

- [System 当前状态与下一步](projects/system.md)；[任务/依赖计划](../plans/system.md)；[阶段总览](README.md)。
- [CAS 当前状态与下一步](projects/cas.md)；[CAS 任务/依赖计划](../plans/cas.md)；构建/测试按 `casxi-cas/README.md`，其主机开发独立于系统接入。
- 工具链、构建和测试入口按 `casxi-system/README.md` 复现；测试与原始输出留在 system，使用其自己的环境。
- 当前已有 build/system/cas 三个仓库；远程及 submodule 状态按各库实时配置核对。其他组件按 [仓库规则](../docs/governance/repositories.md) 在工作启动时建立。
- 硬件配置、已装卡/验收制品和未验证范围统一见项目页；本文不推定实时电源、串口或存储卡状态。
- 本次整理记录见 [维护收据](history/maintenance/2026-10-09-reorganization.md)，原编号见 [迁移表](../plans/id-migration.md)，外部登记见 [Linear](linear.md)。
