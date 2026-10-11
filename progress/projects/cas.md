# casxi · CAS：当前状态

- 更新时间：2026-10-10（America/Los_Angeles）；项目 `cas`，实现仓库 `casxi-cas`，工作状态 IN PROGRESS。
- [总计划](../../plans/cas.md) 下分 [功能 F 主线](cas-features.md) 与 [性能 P 主线](cas-performance.md)，两边各自维护任务状态；软件版本规则见 [版本计划](../../plans/cas-versions.md)。
- 两条主线已完成编号迁移，包含全部旧版本和历史任务的完整映射，见 [迁移表](../../plans/cas-id-migration.md) 与 [核验记录](../history/cas/2026-10-10-cas-tracks-and-versions.md)。既有历史收据和验证结果保留。
- R02 仍仅在普通 Rust `std` 主机基础范围 COMPLETE / PASS；System 标准库、EL0/IPC、并行、GUI、硬隔离和 Pi 5 各自验收。
- 版本切换和后续发布操作分别按固定记录核对；最新性能验收记录在独立协调工作树维护。本轮生命周期、历史标签与持续检测的操作结果见 [发布记录](../history/cas/2026-10-10-release-lifecycle-and-ci.md)，不由计划推定已经发布。

## 当前交付位置

| 维度 | 固定检查点与位置 | 权威明细 |
| --- | --- | --- |
| 本工作树功能基点 | `1fb3165`；F00–F23 在声明的主机功能范围全部通过，新 0.2.0 切换回归 PASS | [功能状态](cas-features.md) |
| 性能 | `a1fd4df86f180c4e52964c5c8f9394e5f9684321`；目标 0.3.0，P04 实测源码 `988dc2d` 保持原身份；P04 完成，P05 暂停、P06 未测 | [性能状态](cas-performance.md) |
| 包版本 | **0.2.0 / `1fb3165` 已冻结**；性能开发包为 **0.3.0-dev.1**，尚未与后续功能分支整合；历史 `7e08e1d` 保持原 0.4.0 身份 | [版本规则](../../plans/cas-versions.md) |
| 历史交付 | `v0.1.0` → `69d7146`、`v0.2.0` → `1fb3165` annotated tags 已发布并回读；新旧映射、原包号与收据保留；发布检测已另合入远端 main `0e4f810`，没有新增 0.3.0 发布 | [全部旧版本映射](../../plans/cas-versions.md#全部旧版本映射) |
| 发布检测基础设施 | [PR #1](https://github.com/erthoaers/casxi-cas/pull/1) 已合入远端 main `0e4f810`，树与审阅 `3557dfe` / 实测 PR checkout `39489201` 一致；Homelab CI、28 步/97 项 Python、58 份 CPU 观测通过，持久卷恢复按原运行身份通过；最终统计 FAILED（1 failure / 111 uncertainties），RC 未验收 | [发布记录](../history/cas/2026-10-10-release-lifecycle-and-ci.md#homelab-实际运行观测修复与受限验收2026-10-10) |
| 发布生命周期 | 功能批次在引入 minor 为 alpha，下一 minor 的详细基准为 beta，再下一 minor 为首轮优化正式成熟；0.3 同时承担基础批次成熟、0.2 批次基准与新矩阵能力 alpha 的目标 | [版本计划](../../plans/cas-versions.md#功能批次与发布资格) |

功能提交包含某个能力不等于已交付相应软件版本，也不表示该能力经过深度性能比较。功能协调已提交的 `93cc0f3` 登记后续功能源码 `0c5f0c5` / `0.3.0-dev.1`，本性能工作树尚未消费该源码；本地功能任务表仍是冻结 0.2 的移交快照。后续整合须固定两边提交并重建组合基线，不能因开发包号相同沿用旧性能。两边的实际下一步读对应主线；本轮只建设发布检测基础设施，不恢复 P05。0.2 的进阶功能专项性能仍未执行；历史 0.1 批次的详细基准也有未闭合范围，均不因新标签或生命周期安排而追认通过。

## 证据索引

历史功能证据从 [功能任务表](cas-features.md#已执行任务) 进入，性能采用、失败和限定比较从 [性能任务表](cas-performance.md#已执行任务) 进入。新状态不复制旧分支中的过时行；固定来源与移交规则见迁移记录。

原 0.5 的 [功能验收](../history/cas/2026-10-10-advanced-functions-v05.md) 和 [源码推送记录](../history/cas/2026-10-10-v05-main-publication.md) 保留原身份；本次切换不移动历史标签或改写既有收据。

本次 [版本切换与源码绑定](../history/cas/2026-10-10-version-cutover.md) 固定新提交、debug/release 二进制与验证收据；切换当时本地主线和功能分支同指 `1fb3165`。本轮 [性能版本归属修正](../history/cas/2026-10-10-performance-version-03.md) 保留该冻结点和全部旧测量；原制品的性能收益未转记到完整 0.3.0。
