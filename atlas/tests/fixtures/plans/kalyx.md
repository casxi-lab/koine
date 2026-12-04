# kalyx 交付计划

项目键 `kalyx`，显示名 `casξ · kalyx`，实现仓库 `casxi-lab/kalyx`。kalyx（κάλυξ，花萼）是 casξ 的 CAS 库：普通 Rust `std` 库与同名命令行程序 `kalyx`，在主机上开发，作为普通 EL0 程序在 krepi 上运行。负责人于 2026-11-05 至 11-06 决定 CAS 在 kalyx 从地基重建（[ADR-0024](../docs/decisions/0024-kalyx-refoundation.md)，过程见 [立项记录](../progress/history/kalyx/2026-11-06-refoundation.md)）：casxi-cas 冻结，只搬地基，功能在新地基上逐个算法重建；cas 的计划与状态页移入 [归档](archive/cas.md)，cas/… 编号的去向见 [CAS 迁移表](cas-id-migration.md#2026-11-05-冻结与-kalyx-重建)。当前状态从 [0.2 阶段状态](../progress/projects/kalyx-0.2.md) 进入，0.1 见 [0.1 阶段状态](../progress/projects/kalyx-0.1.md)。

## 版本

kalyx 从 0.1 起算；casxi-cas 的版本序列止于 v0.4.0。0.1 对应路线图的 [R02](roadmap.md)，0.3 为 krepi 的 R03 提供锁定提交（见 [跨项目关系](#跨项目关系)）。0.1、0.2 已实例化，计划与状态见下表；0.3–1.0 只写进 [目标全集](kalyx-target-scope.md)，不分配编号，各版的门逐条写在那里。下表“内容”只列主要条目，以目标全集为准；域与子功能代码见 [归档的 CAS 目标全集](archive/cas-target-scope.md)。

| 版本 | 主题 | 内容 | 配对与外部前提 | 计划与状态 |
| --- | --- | --- | --- | --- |
| 0.1 | 底层概念与 R02 切片 | 3 个里程碑、15 个任务（含 2026-11-06 补登的 `kalyx/0.1/F00/T02`，2026-11-07 补登的 `kalyx/0.1/F00/T03` 与 `kalyx/0.1/F02/T04`）；标签 `v0.1.0` 即 R02 锁定 | — | [0.1 阶段计划](kalyx-0.1.md)、[0.1 阶段状态](../progress/projects/kalyx-0.1.md) |
| 0.2 | 地基一：系数域、函数注册表与项核心扩展 | 13 个里程碑、40 个任务；冻结树向量全量导出（队首）；X1（ $\mathbb{Q}[x]$ 以外）；X2（一次定下全部槽）；项核心扩展；Completeness、Evidence 与 Truth；照抄 krepi 的形式化工具与四份 A2 规格，五个 A3 目标记 OPEN、承接 0.3。地基用户面：A0（近似求值除外）、F0，F2、D3、C4、C7 的基础部分，P0 显示规则 | — | [0.2 阶段计划](kalyx-0.2.md)、[0.2 阶段状态](../progress/projects/kalyx-0.2.md) |
| 0.3 | 地基二：数值内核、集合值、值编码与会话 | X3 与 Guarantee；数值求值入口与 A0 的 `approx`；X5 集合值、受控迭代与值模型；X6 标量；X7 值编码与摘要；M5 随机流核心；0.2 记 OPEN 的五个 A3 目标。会话面：O-ENV、O-CLI、O-REPL、O-PRG、O1、P3，O5 的依赖提取。标签 `v0.3.0` 即 R03 锁定 | — | [目标全集](kalyx-target-scope.md)，未实例化 |
| 0.4 | 代数与数论 | 首个里程碑交付 X1-EXT 与 X8；F 全域、G0a–G0c、B1、B4、B9、B8 前两层、D2、D4、P7 的格式、独立检查器与代数证据源 | — | 同上 |
| 0.5 | 函数、化简、分析与方程 | 首个里程碑交付 X3-EVAL 与 X4；A1–A11、B2、B3、B5–B7、B8 其余部分、B10、C 全域、D1、D3 限定部分、D5、D6、G0d、G1–G4、G7、E 全域、H 的符号部分、P7 的求和递推证据源 | — | 同上 |
| 0.6 | 数值计算 | 首个里程碑交付 X6-MAT；I、J、K、M 全域，G5、G6、G8，P6 | — | 同上 |
| 0.7 | 应用内核与用户语言 | L、N、Q 全域（只做数学内核）；O2–O4、O5 的纯性检查、O8；P1、P2 | — | 同上 |
| 1.0 | 工作流、集成与定版 | 首个里程碑交付 X7-SNAP；O6、O7、P4、P5 的语义规则、P8、B11；公开 API、命令名、编码与协议版本冻结，兼容契约开始承诺 | — | 同上 |
| 1.0 之后 | 按使用加深 | C1 代数情形、D3 完整 CAD 与量词消去、E3 Kovacic 的加深；E 域推导步骤；P5 绑定实现与引擎（不在 kalyx） | — | 同上 |
