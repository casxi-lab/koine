# casxi · CAS：当前状态

- 更新时间：2026-10-10（America/Los_Angeles）；项目 `cas`，实现仓库 `casxi-cas`，工作状态 IN PROGRESS。
- [总计划](../../plans/cas.md) 下分 [功能 F 主线](cas-features.md) 与 [性能 P 主线](cas-performance.md)，两边各自维护任务状态；软件版本规则见 [版本计划](../../plans/cas-versions.md)。
- 两条主线已完成编号迁移，包含全部旧版本和历史任务的完整映射，见 [迁移表](../../plans/cas-id-migration.md) 与 [核验记录](../history/cas/2026-10-10-cas-tracks-and-versions.md)。既有历史收据和验证结果保留。
- R02 仍仅在普通 Rust `std` 主机基础范围 COMPLETE / PASS；System 标准库、EL0/IPC、并行、GUI、硬隔离和 Pi 5 各自验收。
- 本地协调记录已更新；本次功能继续在既有主题工作树推进；未创建或同步 Linear Project/Issue，未推送或创建 Release。

## 当前交付位置

| 维度 | 固定检查点与位置 | 权威明细 |
| --- | --- | --- |
| 功能 | `0c5f0c5`；F00–F31 在声明主机范围通过，0.3.0 八组矩阵目标与全参考联合验收完成 | [功能状态](cas-features.md) |
| 性能 | `7e08e1d`；P03 工程采用结案、P04 已做诊断，后续候选和新增能力性能待执行 | [性能状态](cas-performance.md) |
| 包版本 | 功能开发包 **0.3.0-dev.1** / 已验收 `0c5f0c5`；0.2.0 截止 `1fb3165`；性能基线 `7e08e1d` 保持原 0.4.0 身份 | [版本规则](../../plans/cas-versions.md) |
| 历史交付 | 原 0.1–0.4 映射为新 0.1 阶段，原 0.5.0 整体映射新 0.2；原包号、提交与收据保留 | [全部旧版本映射](../../plans/cas-versions.md#全部旧版本映射) |
| 新版本阶梯 | 0.2.0 功能范围截止；0.3.0 为 F24–F31；下一版规划 0.4.0 非线性建模与求解，F32–F40 尚未实现/验收；包版本与正式交付单独记录 | [版本计划](../../plans/cas-versions.md#已定义的大阶段) |

功能提交包含某个能力不等于已交付相应软件版本，也不表示该能力经过深度性能比较。0.3.0 的矩阵目标已完成声明范围的功能验收，性能独立推进根路径/矩阵和各能力组画像；两边的实际下一步读对应主线页。

## 证据索引

历史功能证据从 [功能任务表](cas-features.md#已执行任务) 进入，性能采用、失败和限定比较从 [性能任务表](cas-performance.md#已执行任务) 进入。新状态不复制旧分支中的过时行；固定来源与移交规则见迁移记录。

原 0.5 的 [功能验收](../history/cas/2026-10-10-advanced-functions-v05.md) 和 [源码推送记录](../history/cas/2026-10-10-v05-main-publication.md) 保留原身份；本次切换不移动历史标签或改写既有收据。

本次 [版本切换与源码绑定](../history/cas/2026-10-10-version-cutover.md) 固定新提交、debug/release 二进制与验证收据；切换时本地主线和功能分支同指 `1fb3165`。原制品的性能收益未转记到新包。

0.3.0 开发的首个 [矩阵工具与分解验收](../history/cas/2026-10-10-rational-matrix-tools.md) 绑定 `628ba30`，完成 F24；后续目标仍按功能主线逐项验收。

[矩阵系数域与参数条件验收](../history/cas/2026-10-10-matrix-coefficient-domains.md) 绑定 `a12210b`，完成 F25。

[精确正交与 Hermitian 分解验收](../history/cas/2026-10-10-orthogonal-matrices.md) 绑定 `d611ace`，完成 F26。

[精确谱与规范形验收](../history/cas/2026-10-10-spectral-matrices.md) 绑定 `aa4a536`，完成 F27。

[精确 SVD 与最小范数验收](../history/cas/2026-10-10-singular-values.md) 绑定 `03f3342`，完成 F28。

[矩阵函数与常系数系统验收](../history/cas/2026-10-10-matrix-functions.md) 绑定 `561698c`，完成 F29。

[可控精度数值矩阵验收](../history/cas/2026-10-10-numeric-matrices.md) 绑定 `0d53b72`，完成 F30。

[稀疏矩阵与全能力联合验收](../history/cas/2026-10-10-sparse-matrices.md) 绑定 `0c5f0c5`，完成 F31 及全部 0.3.0 功能目标；正式版本交付与性能采用继续分开核对。
