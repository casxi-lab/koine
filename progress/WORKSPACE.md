# 当前工作区

更新时间：2026-10-09（America/Los_Angeles）。本页只定位 checkout 和续作入口；开始工作仍须检查实时 Git 状态。

| 用途 | 本地路径 | 分支与核对基线 |
| --- | --- | --- |
| 协调 | `/Users/erthoaers/Documents/Calculator/casxi-build` | `docs/component-repository-standards`；整理提交 `70e97c0`，后续 Linear 同步记录随本仓提交 |
| 系统实现 | `/Users/erthoaers/Documents/Calculator/casxi-system` | `feat/user-address-spaces`；开始续作时重新核对实时 HEAD 与未提交改动 |
| CAS 历史性能基点 | `/Users/erthoaers/Documents/Calculator/casxi-cas` | `test/reviewed-root-work-contracts`；核对提交 `8eb5d979edc8da4886c938b31cebe5bc9f5201b9`；独立求根候选与尾部调查的分支/验收边界见 CAS 项目页，开始续作时重新核对状态 |
| CAS 性能测试/优化 | `/Users/erthoaers/Documents/Calculator/casxi-cas/artifacts/worktrees/performance-corpus` | `perf/external-corpus` / `79d2280`；保留 v1 框架及忽略目录中的编排/历史证据；功能主线另行规划 |
| CAS 扩展语料冻结基线 | `/Users/erthoaers/Documents/Calculator/casxi-cas/artifacts/worktrees/external-baseline` | `perf/external-baseline` / `a443860`；修订检查器后的 v2 纯基线，四个独立候选 checkout 及完整身份见 [实验记录](history/cas/2026-10-09-external-corpus-and-width-controls.md) |
| CAS 前瞻性能验收 | `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-cas/performance-acceptance` | `test/paired-performance-acceptance` / `b6da2a2294a0b7eafdd05080d52fb581ae4cd52f`；正式计划与原始产物在该 checkout 的 `artifacts/performance-acceptance/`，入口见 [验收记录](history/cas/2026-10-09-prospective-performance-acceptance.md) |
| CAS 三项优化整合 | `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-cas/performance-integration` | `perf/integrated-algebra-kernels` / `7e08e1d7aa4e356e1bf6a4c3e3c1e810e115f365`；起点 `5153ed404b8b4380767dcf5bfd08c985af6e519f`，最终提交/收据入口见 [整合记录](history/cas/2026-10-09-integrated-algebra-kernels.md)；功能工作树 `exact-matrices` 的未提交任务独立保留 |
| CAS 性能证据协调 | `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-build/performance` | `docs/cas-performance-evidence`；性能历史与状态在独立工作区维护，避免与功能规划同时修改主 checkout |

- 稳定项目入口已迁至 `/Users/erthoaers/Documents/Repository/projects/calculator/`，实现仓库在 `repos/`，独立工作区在 `worktrees/<repo>/`；上表旧路径保留作历史兼容入口，不重写旧收据。续作先按 Repository 根目录规则核验外置卷身份和实时 Git 状态。
- [System 当前状态与下一步](projects/system.md)；[任务/依赖计划](../plans/system.md)；[阶段总览](README.md)。
- [CAS 当前状态与下一步](projects/cas.md)；[CAS 功能任务](../plans/cas-features.md) / [性能任务](../plans/cas-performance.md) / [版本计划](../plans/cas-versions.md)；构建/测试按 `casxi-cas/README.md`，其主机开发独立于系统接入。
- 工具链、构建和测试入口按 `casxi-system/README.md` 复现；测试与原始输出留在 system，使用其自己的环境。
- 当前有 build/system/cas 三个本地仓库，未配置远程或 submodule；其他组件按 [仓库规则](../docs/governance/repositories.md) 在工作启动时建立。
- 硬件配置、已装卡/验收制品和未验证范围统一见项目页；本文不推定实时电源、串口或存储卡状态。
- 本次整理记录见 [维护收据](history/maintenance/2026-10-09-reorganization.md)，原编号见 [迁移表](../plans/id-migration.md)，外部登记见 [Linear](linear.md)。
