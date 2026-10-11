# 当前工作区

更新时间：2026-10-11（America/Los_Angeles）。本页只定位 checkout 和续作入口；开始工作仍须检查实时 Git 状态。存储遵循项目组新的目录约定：稳定入口 `~/Documents/Repository`，主 checkout 在 `projects/calculator/repos/`，worktree 在 `projects/calculator/worktrees/<repo>/<topic>/`；存储盘未挂载时停止，旧路径仅作兼容，历史收据路径保留。

| 用途 | 本地路径 | 分支与核对基线 |
| --- | --- | --- |
| 协调 | `/Users/erthoaers/Documents/Repository/projects/calculator/repos/casxi-build` | `docs/system-synchronous-budget`；T05 记录已合并并推送，从 main 推进同步预算记录，开始续作时重新核对实时 HEAD 与未提交改动 |
| CAS 功能协调恢复入口 | `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-build/cas-features`（清理后按需恢复） | 保留 `docs/component-repository-standards`；0.4 规划仍为 PLANNED / NOT RUN。使用下方归档恢复说明重建工作树，不在其他任务的 checkout 中继续功能规划 |
| 系统实现 | `/Users/erthoaers/Documents/Repository/projects/calculator/repos/casxi-system` | `feat/synchronous-budget`；从已合并并推送的 `main@4d9ac9f535c0465b21d1a9053061c6151aa95475` 开始 T08；开始续作仍重新核对实时状态 |
| CAS 历史性能基点 | `/Users/erthoaers/Documents/Repository/projects/calculator/repos/casxi-cas` | `test/reviewed-root-work-contracts`；核对提交 `8eb5d979edc8da4886c938b31cebe5bc9f5201b9`；独立求根候选与尾部调查的分支/验收边界见 CAS 项目页，开始续作时重新核对状态 |
| CAS 性能测试/优化 | `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-cas/performance-corpus` | `perf/external-corpus`；从 `8eb5d97` 建立独立 checkout，扩展语料与候选验证；功能开发使用下列独立 checkout，不在此改动功能版本 |
| CAS 功能开发恢复入口 | `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-cas/exact-matrices`（清理后按需恢复） | 保留 `feat/algebra-advancement` / `0c5f0c5`；恢复时使用固定分支及归档，不把旧本地 main 或性能任务的工作树当作功能续作入口 |
| CAS 扩展语料冻结基线 | `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-cas/external-baseline` | `perf/external-baseline` / `a443860`；修订检查器后的 v2 纯基线，四个独立候选 checkout 及完整身份见 [实验记录](history/cas/2026-10-09-external-corpus-and-width-controls.md) |
| CAS 前瞻性能验收 | `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-cas/performance-acceptance` | `test/paired-performance-acceptance` / `b6da2a2294a0b7eafdd05080d52fb581ae4cd52f`；正式计划与原始产物在该 checkout 的 `artifacts/performance-acceptance/`，入口见 [验收记录](history/cas/2026-10-09-prospective-performance-acceptance.md) |
| CAS 三项优化整合 | `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-cas/performance-integration` | `perf/integrated-algebra-kernels` / `7e08e1d7aa4e356e1bf6a4c3e3c1e810e115f365`；起点 `5153ed404b8b4380767dcf5bfd08c985af6e519f`，最终提交/收据入口见 [整合记录](history/cas/2026-10-09-integrated-algebra-kernels.md)；性能制品按原始身份冻结，后续功能制品单独验证 |
| CAS 性能证据协调 | `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-build/performance` | `docs/cas-performance-evidence`；性能历史与状态在独立工作区维护，避免与功能规划同时修改主 checkout |

- [System 当前状态与下一步](projects/system.md)；[任务/依赖计划](../plans/system.md)；[阶段总览](README.md)。
- [CAS 当前状态与下一步](projects/cas.md)；[CAS 功能任务](../plans/cas-features.md) / [性能任务](../plans/cas-performance.md) / [版本计划](../plans/cas-versions.md)；构建/测试按 `casxi-cas/README.md`，其主机开发独立于系统接入。
- 工具链、构建和测试入口按 `casxi-system/README.md` 复现；测试与原始输出留在 system，使用其自己的环境。
- 当前有 build/system/cas 三个仓库；远端与 submodule 以各仓实时 Git 配置为准，其他组件按 [仓库规则](../docs/governance/repositories.md) 在工作启动时建立。
- 硬件配置、已装卡/验收制品和未验证范围统一见项目页；本文不推定实时电源、串口或存储卡状态。
- 本次整理记录见 [维护收据](history/maintenance/2026-10-09-reorganization.md)，原编号见 [迁移表](../plans/id-migration.md)，外部登记见 [Linear](linear.md)。

2026-10-11 功能工作树清理：本对话的上述两个 checkout 改为按需恢复，分支继续保留；源码、0.4 规划、验收原件、环境和已验可执行文件的归档/恢复入口为 `projects/calculator/archives/cas-functional-worktrees/20261011T194743Z/README.md`（相对 Repository 根）。实际移除结果以同目录 `cleanup-result.json` 为准，计划保存或复制完成不代表移除成功；其余任务工作树保留。
