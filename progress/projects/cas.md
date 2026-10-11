# casxi · CAS：当前状态

- 更新时间：2026-10-11（America/Los_Angeles）；项目 `cas`，实现仓库 `casxi-cas`，工作状态 IN PROGRESS。
- [总计划](../../plans/cas.md) 下分 [功能 F 主线](cas-features.md) 与 [性能 P 主线](cas-performance.md)，两边各自维护任务状态；软件版本规则见 [版本计划](../../plans/cas-versions.md)。
- 两条主线已完成编号迁移，包含全部旧版本和历史任务的完整映射，见 [迁移表](../../plans/cas-id-migration.md) 与 [核验记录](../history/cas/2026-10-10-cas-tracks-and-versions.md)。既有历史收据和验证结果保留。
- R02 仍仅在普通 Rust `std` 主机基础范围 COMPLETE / PASS；System 标准库、EL0/IPC、并行、GUI、硬隔离和 Pi 5 各自验收。
- 版本切换和后续发布操作分别按固定记录核对；本页汇合已提交功能记录与性能进展，任务和验收明细分别由两条主线维护。本轮生命周期、历史标签与持续检测的操作结果见 [发布记录](../history/cas/2026-10-10-release-lifecycle-and-ci.md)，不由计划推定已经发布。

## 当前交付位置

| 维度 | 固定检查点与位置 | 权威明细 |
| --- | --- | --- |
| 功能 | F00–F31 在声明主机范围 COMPLETE / PASS；F24–F31 固定移交源码 `0c5f0c5`，已提交协调记录 `93cc0f3` 已同步；功能已随性能改动整合至当前 `main@0791b79` | [功能状态](cas-features.md) |
| 性能 | P04 COMPLETE / QUALIFIED，实测源码 `988dc2d` 保持原身份；P05 已恢复并完成候选整合，最终 Linux 验收尚未取得；P06/T00–T04 的 0.2 功能 beta 正式基准尚未取得 | [性能状态](cas-performance.md) |
| 包版本 | **0.2.0 / `1fb3165` 已冻结**；当前 main 为 `0791b79b174ea5a2c9cc97505c5a0480d05565f0`，集成候选包 **0.3.0**，未发布、未取得 RC 资格；历史 `7e08e1d` 保持原 0.4.0 身份 | [版本规则](../../plans/cas-versions.md) |
| 历史交付 | `v0.1.0` → `69d7146`、`v0.2.0` → `1fb3165` annotated tags 已发布并回读；新旧映射、原包号与收据保留；尚未建立 `v0.3.0` tag | [全部旧版本映射](../../plans/cas-versions.md#全部旧版本映射) |
| 发布检测与严格验收 | [PR #2](https://github.com/erthoaers/casxi-cas/pull/2) 的功能/性能整合与 [PR #3](https://github.com/erthoaers/casxi-cas/pull/3) 的工具修复已合入；main monitor `38121536429` 为 COMPLETE / MONITOR_ONLY / INCONCLUSIVE，旧 PR monitor 的 FAILED 保留；strict `38121567540` 进行中，完整性能与 RC 资格待定 | [当前验收检查点](../history/cas/2026-10-10-v03-integration.md#修复合并后的-main-monitor-完成与第二次-strict-启动) |
| 发布生命周期 | 功能批次在引入 minor 为 alpha，下一 minor 的详细基准为 beta，再下一 minor 为首轮优化正式成熟；0.3 同时承担基础批次成熟、0.2 批次基准与新矩阵能力 alpha 的目标 | [版本计划](../../plans/cas-versions.md#功能批次与发布资格) |

功能提交包含某个能力不等于已交付相应软件版本，也不表示该能力经过深度性能比较。F24–F31 的已提交定义与功能验收记录现已同步，固定来源为功能协调 `93cc0f3`、实现 `0c5f0c5`；其当时包号 `0.3.0-dev.1` 和测量身份保留，不替代当前集成候选。0.3 新矩阵能力的详细基准与首轮优化分别归 0.4、0.5；0.3 本轮仍须收齐 P05 最终矩阵和 P06/T00–T04 对 0.2 功能的 beta 证据，P06/T05–T06 首轮优化归 0.4。

当前源码整合、功能 PASS、CI 工作流成功均不等于性能 QUALIFIED。首次 strict `38116825481` 的矩阵准备失败、PR monitor `38119721137` 的 p95 FAILED 和本次 main monitor 的 INCONCLUSIVE 分别保留；新的严格验收尚无通过结论，P05/P06 不结案。历史收益不转记至当前二进制，历史 0.1 详细基准缺口也不因标签或生命周期安排追认通过。任务及运行阶段的后续变化统一读 [性能状态](cas-performance.md)。

## 证据索引

历史功能证据从 [功能任务表](cas-features.md#已执行任务) 进入，性能采用、失败和限定比较从 [性能任务表](cas-performance.md#已执行任务) 进入。新状态不复制旧分支中的过时行；固定来源与移交规则见迁移记录。

原 0.5 的 [功能验收](../history/cas/2026-10-10-advanced-functions-v05.md) 和 [源码推送记录](../history/cas/2026-10-10-v05-main-publication.md) 保留原身份；本次切换不移动历史标签或改写既有收据。

本次 [版本切换与源码绑定](../history/cas/2026-10-10-version-cutover.md) 固定新提交、debug/release 二进制与验证收据；切换当时本地主线和功能分支同指 `1fb3165`。本轮 [性能版本归属修正](../history/cas/2026-10-10-performance-version-03.md) 保留该冻结点和全部旧测量；原制品的性能收益未转记到完整 0.3.0。

0.3.0 开发的首个 [矩阵工具与分解验收](../history/cas/2026-10-10-rational-matrix-tools.md) 绑定 `628ba30`，完成 F24；其后的功能验收继续按固定来源分别保留。

[矩阵系数域与参数条件验收](../history/cas/2026-10-10-matrix-coefficient-domains.md) 绑定 `a12210b`，完成 F25。

[精确正交与 Hermitian 分解验收](../history/cas/2026-10-10-orthogonal-matrices.md) 绑定 `d611ace`，完成 F26。

[精确谱与规范形验收](../history/cas/2026-10-10-spectral-matrices.md) 绑定 `aa4a536`，完成 F27。

[精确 SVD 与最小范数验收](../history/cas/2026-10-10-singular-values.md) 绑定 `03f3342`，完成 F28。

[矩阵函数与常系数系统验收](../history/cas/2026-10-10-matrix-functions.md) 绑定 `561698c`，完成 F29。

[可控精度数值矩阵验收](../history/cas/2026-10-10-numeric-matrices.md) 绑定 `0d53b72`，完成 F30。

[稀疏矩阵与全能力联合验收](../history/cas/2026-10-10-sparse-matrices.md) 绑定 `0c5f0c5`，完成 F31 及全部 0.3.0 功能目标；正式版本交付与性能采用继续分开核对。
