# 当前工作区

更新时间：2026-10-09（America/Los_Angeles）。本页只定位 checkout 和续作入口；开始工作仍须检查实时 Git 状态。

| 用途 | 本地路径 | 分支与核对基线 |
| --- | --- | --- |
| 协调 | `/Users/erthoaers/Documents/Calculator/casxi-build` | `docs/component-repository-standards`；整理提交 `70e97c0`，后续 Linear 同步记录随本仓提交 |
| 系统实现 | `/Users/erthoaers/Documents/Calculator/casxi-system` | `feat/user-address-spaces`；HEAD `c65eb59f2a2ce766d42c48d5cd75c3a37b1d1038`，设计约束文档另有未提交改动 |
| CAS 实现 | `/Users/erthoaers/Documents/Calculator/casxi-cas` | `perf/workload-resource-profiles`；基线 `9fbc6ddaa54ff9f3173e0d81c1f32e12b9798ebc`；开始续作时重新核对状态 |

- [System 当前状态与下一步](projects/system.md)；[任务/依赖计划](../plans/system.md)；[阶段总览](README.md)。
- [CAS 当前状态与下一步](projects/cas.md)；[CAS 任务/依赖计划](../plans/cas.md)；构建/测试按 `casxi-cas/README.md`，其主机开发独立于系统接入。
- 工具链、构建和测试入口按 `casxi-system/README.md` 复现；测试与原始输出留在 system，使用其自己的环境。
- 当前有 build/system/cas 三个本地仓库，未配置远程或 submodule；其他组件按 [仓库规则](../docs/governance/repositories.md) 在工作启动时建立。
- 硬件配置、已装卡/验收制品和未验证范围统一见项目页；本文不推定实时电源、串口或存储卡状态。
- 本次整理记录见 [维护收据](history/maintenance/2026-10-09-reorganization.md)，原编号见 [迁移表](../plans/id-migration.md)，外部登记见 [Linear](linear.md)。
