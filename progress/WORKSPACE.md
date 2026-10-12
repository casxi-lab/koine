# 当前工作区

更新时间：2026-10-11（America/Los_Angeles）。本页只定位 checkout 和续作入口；开始工作仍须检查实时 Git 状态。存储遵循项目组新的目录约定：稳定入口 `~/Documents/Repository`，主 checkout 在 `projects/calculator/repos/`，worktree 在 `projects/calculator/worktrees/<repo>/<topic>/`；存储盘未挂载时停止，旧路径仅作兼容，历史收据路径保留。

| 用途 | 本地路径 | 分支与核对基线 |
| --- | --- | --- |
| 协调 | `/Users/erthoaers/Documents/Repository/projects/calculator/repos/casxi-build` | `docs/runtime-foundations`；M05 软件/上板记录见 [联合验收](history/system/2026-10-10-channel-lifecycle.md) 与 [实机验收](history/system/2026-10-10-channel-hardware.md)，System 等待机制的历史发布记录为 `1d30d6c4950723ec4e4f0250aedcefd018c0a08f`；开始续作时重新核对实时 HEAD 与未提交改动 |
| 系统实现 | `/Users/erthoaers/Documents/Repository/projects/calculator/repos/casxi-system` | `feat/runtime-foundations`；原生 CRT 提交 `23714d02a88f34addc157b4a82b0ad51c917bc68`，依赖闭包提交 `63c120bab8f4f5bac536689e27ef534c41272d63`；原生计时与实机采样提交 `cd84fa9b4304c9e1e13afef2c754921678ae86eb`；Rust 传递依赖工具提交 `b16fc9af6d9e780d30285f2c7a1470863a8d65ae`；并发协议提交 `662b65a7ece59c79587505b0560fc85dc7842f2c`；服务恢复验收提交 `70a042a11a8f069cadd44d5a3f1135c78e53c98e`；RP1 中断验收基线 `c8a091f63be6227c43aa78ac1636ed6591158aa2`；验收与下一步以 [System 项目页](projects/system.md) 为准，发布基线 `main@4d9ac9f535c0465b21d1a9053061c6151aa95475`；开始续作仍重新核对实时状态 |
| 形式化规划 | `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-build/kernel-formal-roadmap` | `docs/kernel-formal-roadmap`；从 `8f1a61d42a5ba10e8eba29dd575efa958aee5b2a` 建立的独立规划工作树，形式化独立编号 V00–V06/ADR-0008、证明驱动流程与状态在此整理，改动尚未提交 |
| 内核形式化实现 | `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-system/lean-wait-refinement` | `verify/lean-wait-refinement`；基线 `cd84fa9b4304c9e1e13afef2c754921678ae86eb`，含三目标 required、实际对象等待与本地 feature 门未提交改动，SYS-WAIT-001 已验收；未合入较新的 `23714d0` CRT 主线，验收不得互相继承；见 [最终流程收据](history/system/2026-10-11-proof-development.md) |
| CAS 实现 | `/Users/erthoaers/Documents/Repository/projects/calculator/repos/casxi-cas` | `test/reviewed-root-work-contracts`；核对提交 `8eb5d979edc8da4886c938b31cebe5bc9f5201b9`；独立求根候选与尾部调查的分支/验收边界见 CAS 项目页，开始续作时重新核对状态 |
| CAS 性能测试/优化 | `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-cas/performance-corpus` | `perf/external-corpus`；从 `8eb5d97` 建立独立 checkout，扩展语料与候选验证；功能开发使用下列独立 checkout，不在此改动功能版本 |
| CAS 功能开发 | `/Users/erthoaers/Documents/Repository/projects/calculator/worktrees/casxi-cas/exact-matrices` | `feat/algebra-advancement`；核对提交 `5153ed404b8b4380767dcf5bfd08c985af6e519f`；原 v0.4 的 `feat/exact-matrices` / `69d7146` 分支保留。v0.5 状态见 CAS 项目页；不切换或合入性能候选分支 |

- [System 当前状态与下一步](projects/system.md)；[任务/依赖计划](../plans/system.md)；[阶段总览](README.md)。
- [CAS 当前状态与下一步](projects/cas.md)；[CAS 任务/依赖计划](../plans/cas.md)；构建/测试按 `casxi-cas/README.md`，其主机开发独立于系统接入。
- 工具链、构建和测试入口按 `casxi-system/README.md` 复现；测试与原始输出留在 system，使用其自己的环境。
- 当前有 build/system/cas 三个仓库；远端与 submodule 以各仓实时 Git 配置为准，其他组件按 [仓库规则](../docs/governance/repositories.md) 在工作启动时建立。
- 硬件配置、已装卡/验收制品和未验证范围统一见项目页；本文不推定实时电源、串口或存储卡状态。
- 本次整理记录见 [维护收据](history/maintenance/2026-10-09-reorganization.md)，原编号见 [迁移表](../plans/id-migration.md)，外部登记见 [Linear](linear.md)。
