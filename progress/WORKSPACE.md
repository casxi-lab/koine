# 当前工作区

更新时间：2026-10-12（America/Los_Angeles）。本页只定位 checkout 和续作入口；开始工作仍须检查实时 Git 状态。存储遵循项目组新的目录约定：稳定入口 `~/Documents/Repository`，主 checkout 在 `projects/calculator/repos/`，worktree 在 `projects/calculator/worktrees/<repo>/<topic>/`；存储盘未挂载时停止，旧路径仅作兼容，历史收据路径保留。

| 用途 | 本地路径 | 分支与核对基线 |
| --- | --- | --- |
| 协调 | `/Users/erthoaers/Documents/Repository/projects/calculator/repos/casxi-build` | `docs/runtime-foundations`；M05 软件/上板记录见 [联合验收](history/system/2026-10-10-channel-lifecycle.md) 与 [实机验收](history/system/2026-10-10-channel-hardware.md)，System 等待机制的历史发布记录为 `1d30d6c4950723ec4e4f0250aedcefd018c0a08f`；开始续作时重新核对实时 HEAD 与未提交改动 |
| CAS 功能协调 | `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-build/cas-features` | `docs/cas-nonlinear-modeling`；从 `a037408` 建立，F32–F40 状态见功能项目页 |
| 系统实现 | `/Users/erthoaers/Documents/Repository/projects/calculator/repos/casxi-system` | `feat/runtime-foundations`；原生 CRT 提交 `23714d02a88f34addc157b4a82b0ad51c917bc68`，依赖闭包提交 `63c120bab8f4f5bac536689e27ef534c41272d63`；原生计时与实机采样提交 `cd84fa9b4304c9e1e13afef2c754921678ae86eb`；Rust 传递依赖工具提交 `b16fc9af6d9e780d30285f2c7a1470863a8d65ae`；并发协议提交 `662b65a7ece59c79587505b0560fc85dc7842f2c`；服务恢复验收提交 `70a042a11a8f069cadd44d5a3f1135c78e53c98e`；RP1 中断验收基线 `c8a091f63be6227c43aa78ac1636ed6591158aa2`；验收与下一步以 [System 项目页](projects/system.md) 为准，发布基线 `main@4d9ac9f535c0465b21d1a9053061c6151aa95475`；开始续作仍重新核对实时状态 |
| 形式化规划 | `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-build/kernel-formal-roadmap` | `docs/kernel-formal-roadmap`；独立规划工作树，维护 V00–V06/ADR-0008 与证明驱动流程；提交与验收见 [批准后推进](history/system/2026-10-12-formal-continuation.md)，开始续作重新核对 Git 状态 |
| 内核形式化实现 | `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-system/lean-wait-refinement` | `verify/lean-wait-refinement`；受审基线 `cd84fa9b4304c9e1e13afef2c754921678ae86eb`；独立于功能开发工作树，提交与精确验收见 [批准后推进](history/system/2026-10-12-formal-continuation.md)；开始续作重新核对 Git 状态，跨分支验收不得继承 |
| CAS 历史性能基点 | `/Users/erthoaers/Documents/Repository/projects/calculator/repos/casxi-cas` | `test/reviewed-root-work-contracts`；核对提交 `8eb5d979edc8da4886c938b31cebe5bc9f5201b9`；独立求根候选与尾部调查的分支/验收边界见 CAS 项目页，开始续作时重新核对状态 |
| CAS 性能测试/优化 | `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-cas/performance-corpus` | `perf/external-corpus`；从 `8eb5d97` 建立独立 checkout，扩展语料与候选验证；功能开发使用下列独立 checkout，不在此改动功能版本 |
| CAS 功能开发 | `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-cas/nonlinear-modeling` | `feat/nonlinear-modeling`；从已包含 F31 的 `main@8705d96` 建立 0.4 功能开发工作树；本地续作检查点 `da8a9af6cd64`；[固定来源](history/cas/2026-10-12-nonlinear-modeling-acceptance.md) |
| CAS 扩展语料冻结基线 | `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-cas/external-baseline` | `perf/external-baseline` / `a443860`；修订检查器后的 v2 纯基线，四个独立候选 checkout 及完整身份见 [实验记录](history/cas/2026-10-09-external-corpus-and-width-controls.md) |
| CAS 前瞻性能验收 | `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-cas/performance-acceptance` | `test/paired-performance-acceptance` / `b6da2a2294a0b7eafdd05080d52fb581ae4cd52f`；正式计划与原始产物在该 checkout 的 `artifacts/performance-acceptance/`，入口见 [验收记录](history/cas/2026-10-09-prospective-performance-acceptance.md) |
| CAS 三项优化整合 | `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-cas/performance-integration` | `perf/integrated-algebra-kernels` / `76799ade69e6462966f37f82119612eaf9af44d8`；原型与工具提交接续历史默认基点 `7e08e1d`，产物在 `artifacts/root-completion/`；起点 `5153ed404b8b4380767dcf5bfd08c985af6e519f`，最终提交/收据入口见 [整合记录](history/cas/2026-10-09-integrated-algebra-kernels.md)；性能制品按原始身份冻结，后续功能制品单独验证 |
| CAS 0.3 性能开发 | `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-cas/v02-performance` | `perf/v03-optimization` / `a1fd4df86f180c4e52964c5c8f9394e5f9684321`；沿用原 checkout 路径，历史 `perf/v02-coverage` / `988dc2d` 保留；功能基点 `1fb3165`、组合对照 `6e18830`，原始产物在 `artifacts/matrix-performance/`、`artifacts/matrix-completion/`、`artifacts/v02-root-final/`；P05 恢复检查点见 `artifacts/v02-combination/p05-paused/checkpoint.json`，续作先读性能状态页并复核实时 Git |
| CAS 发布与性能 CI | `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-cas/release-qualification` | `ci/release-qualification`；从冻结 `main@1fb3165` 建立独立工作树，仅做版本/发布与 CI 基础设施；不消费性能或功能分支的未提交内容，续作先核对实时 Git |
| CAS 发布检测冻结对照 | `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-cas/release-ci-baseline` | detached `1fb3165f6a86be4d91efc9b509f5c381e90c75f9`；本地发布 monitor 的冻结对照，保持 0.2.0 原源码，续作先复核实时状态；实现与证据入口见发布检测工作树 |
| CAS 性能证据协调 | `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-build/performance` | `docs/cas-performance-evidence`；性能历史与状态在独立工作区维护，避免与功能规划同时修改主 checkout |

- [System 当前状态与下一步](projects/system.md)；[任务/依赖计划](../plans/system.md)；[阶段总览](README.md)。
- [CAS 当前状态与下一步](projects/cas.md)；[CAS 功能任务](../plans/cas-features.md) / [性能任务](../plans/cas-performance.md) / [版本计划](../plans/cas-versions.md)；构建/测试按 `casxi-cas/README.md`，其主机开发独立于系统接入。
- 工具链、构建和测试入口按 `casxi-system/README.md` 复现；测试与原始输出留在 system，使用其自己的环境。
- 当前有 build/system/cas 三个仓库；远端与 submodule 以各仓实时 Git 配置为准，其他组件按 [仓库规则](../docs/governance/repositories.md) 在工作启动时建立。
- 硬件配置、已装卡/验收制品和未验证范围统一见项目页；本文不推定实时电源、串口或存储卡状态。
- 本次整理记录见 [维护收据](history/maintenance/2026-10-09-reorganization.md)，原编号见 [迁移表](../plans/id-migration.md)，外部登记见 [Linear](linear.md)。

2026-10-11 功能工作树清理：本对话的上述两个 checkout 改为按需恢复，分支继续保留；源码、0.4 规划、验收原件、环境和已验可执行文件的归档/恢复入口为 `projects/calculator/archives/cas-functional-worktrees/20261011T194743Z/README.md`（相对 Repository 根）。实际移除结果以同目录 `cleanup-result.json` 为准，计划保存或复制完成不代表移除成功；其余任务工作树保留。
