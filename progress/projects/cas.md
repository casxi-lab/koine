# casxi · CAS：当前状态

- 更新时间：2026-10-19（America/Los_Angeles）；项目 `cas`，实现仓库 `casxi-cas`，工作状态 IN PROGRESS。
- [总计划](../../plans/cas.md) 自 0.5 起按版本阶段维护里程碑，当前阶段见 [0.5 阶段状态](cas-0.5.md)；0.1–0.4 的 [功能状态](../archive/cas-features.md) 与 [性能状态](../archive/cas-performance.md) 已归档。软件版本规则见 [版本计划](../../plans/cas-versions.md)。
- 0.1–0.4 的两条主线已完成编号迁移，包含全部旧版本和历史任务的完整映射；2026-10-13 起按阶段重新编号，见 [编号对照](../../plans/cas-id-migration.md#2026-10-13-按阶段重新编号)。旧映射见 [迁移表](../../plans/cas-id-migration.md) 与 [核验记录](../history/cas/2026-10-10-cas-tracks-and-versions.md)。既有历史收据和验证结果保留。
- R02 仍仅在普通 Rust `std` 主机基础范围 COMPLETE / PASS；System 标准库、EL0/IPC、并行、GUI、硬隔离和 Pi 5 各自验收。
- 版本切换和后续发布操作分别按固定记录核对；本页汇合已提交功能记录与性能进展，任务和验收明细由各阶段计划与归档页维护。本轮生命周期、历史标签与持续检测的操作结果见 [发布记录](../history/cas/2026-10-10-release-lifecycle-and-ci.md)，不由计划推定已经发布。

## 当前交付位置

| 维度 | 固定检查点与位置 | 权威明细 |
| --- | --- | --- |
| 功能 | F00–F40 在各自声明主机范围 COMPLETE / PASS；0.4 新功能 `da8a9af6cd64` 于 `main@d87d2bc5` 合入，`main@0d919e7` 起另含 0.4 的首轮性能优化与画像工具，已发布 0.4.0 的来源为 `main@9d14d31`（`v0.4.0`） | [功能状态](../archive/cas-features.md) |
| 性能 | P04 与 P05 的基础优化和组合审阅完成；P06 的 0.3 beta 基准获有限范围发布接受。0.4 阶段：三个首轮候选在 Homelab 达标，整合提交经 PR #8 合入 `main@0d919e7`；advanced 套件的 runner 画像采集关闭了六组热点缺口（P06/T01–T02）。2026-10-14 起性能工作与自动性能观测按用户指示暂停，P06/T06–T07 与 P07 停在进行中 | [性能状态](../archive/cas-performance.md) |
| 包版本 | **0.4.0 源码标签已发布**：`v0.4.0` → `main@9d14d3126fcf5cd26c23294fe8e846f5f9750ba6`（PR #10），agent 发布审阅为 QUALIFY 并披露限制；`0.4.0-dev.1` 对应到 `main@0d919e7` 为止的开发线，`0.4.0-dev.2` 为 `main@5331d28`。未发布 crates 或 GitHub Release | [发布记录](../history/cas/2026-10-14-v040-release.md) |
| 历史交付 | `v0.1.0` → `69d7146`、`v0.2.0` → `1fb3165`、`v0.3.0` → `8705d966` 保持；新增不可变 annotated `v0.4.0` → `9d14d31`，已远端回读；未发布 crates 或创建 GitHub Release | [0.4.0 发布记录](../history/cas/2026-10-14-v040-release.md) |
| 发布检测与审阅 | 日常 CI 仅生成自身基线观测；main `38230430941` 功能和原件/报告复算完成。旧 strict 的失败历史保留，其完整原件经单独审阅后由 agent 作出新发布决定 | [最终审阅](../history/cas/2026-10-10-v03-integration.md#高级原件审阅完成与-030-发布决定) |
| 发布生命周期 | 功能批次在引入 minor 为 alpha，下一 minor 的详细基准为 beta，再下一 minor 为首轮优化正式成熟；0.3 同时承担基础批次成熟、0.2 批次基准与新矩阵能力 alpha 的目标。2026-10-13 起性能节奏暂停，性能里程碑到 0.4.0 为止 | [版本计划](../../plans/cas-versions.md#功能批次与发布资格) |
| 新版本阶梯 | 0.2.0 功能范围截止；0.3.0 为 F24–F31；0.4.0 非线性建模与求解的 F32–F40 主机功能验收已完成；源码已合入 `main@d87d2bc5`，性能成熟度及实际发布须单独审阅；0.5 阶段为地基（cas/0.5/F00–F11），形式化验证 cas/0.5/V00–V10 并行；文档与测试约定已完成；公开接口清理 cas/0.5/F00、形式化工程 cas/0.5/V00 与请求预算和接口一致性 cas/0.5/V01（请求上下文与结果状态边界的精化证明）已结案，V00 与 V01 为 QUALIFIED；地基组件 cas/0.5/F01–F03（契约与工具已完成；共享单变量接口、消元骨架、块消元序、同态框架、函数注册表及其全部五步内容迁移、通用级数求和器已合并）、cas/0.5/F04–F06（重写引擎、集合值与机器浮点的契约已完成，对应规格 V05–V07 改为版本 2 并经审查接受）与形式化验证（V02–V09 的规格、V02 单变量算术与 V03 注册表的提取目标、V02 单项式序与素域稠密表示的精化、V04 级数求和的提取目标）正在执行，其余里程碑为 PLANNED，见 [0.5 阶段状态](cas-0.5.md) | [版本计划](../../plans/cas-versions.md#已定义的大阶段) |

功能提交包含某个能力不等于已交付相应软件版本，也不表示该能力经过深度性能比较。F24–F31 的已提交定义与功能验收记录现已同步，固定来源为功能协调 `93cc0f3`、实现 `0c5f0c5`；其当时包号 `0.3.0-dev.1` 和测量身份保留，不替代当前发布来源。0.3 新矩阵能力的详细基准与首轮优化分别归 0.4、0.5；本次 P05 最终矩阵和进阶原件审阅已经完成，发布明确接受六组热点/默认预算等范围限制，不宣称 P06 全覆盖 beta 完成；P06/T05–T06 首轮优化归 0.4。

当前发布接受来自单独的 agent 审阅，功能 PASS 或 CI 绿色不自动生成资格。历史严格失败与统计不确定保持原值；本次小幅回退、默认预算拒绝与覆盖缺口均在精确来源绑定的决定中披露和接受，未把未测范围补成 PASS。后续任务统一读 [性能状态](../archive/cas-performance.md)。

## 证据索引

历史功能证据从 [功能任务表](../archive/cas-features.md#已执行任务) 进入，性能采用、失败和限定比较从 [性能任务表](../archive/cas-performance.md#已执行任务) 进入。新状态不复制旧分支中的过时行；固定来源与移交规则见迁移记录。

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

[非线性建模综合验收](../history/cas/2026-10-12-nonlinear-modeling-acceptance.md) 绑定 F32–F40 的实现、全参考回归、资源移交与候选资格决定；当前保留 `0.4.0-dev.1`；源码已推送并合入 main，精确远端身份与 CI 边界见 [源码交付记录](../history/cas/2026-10-12-nonlinear-source-delivery.md)，RC/正式发布尚未发生。
