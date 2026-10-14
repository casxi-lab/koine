# CAS 交付计划

项目键 `cas`，实现仓库 `casxi-cas`。功能、性能与形式化验证在同一组件内形成三条独立主线，各自编号、规划和验收；软件只有一个版本序列。当前状态从 [CAS 项目](../progress/projects/cas.md) 进入，上层主机基础范围仍归 [R02](roadmap.md)。

## 三条持续主线

| 主线 | 标识与入口 | 交付责任 | 当前状态 |
| --- | --- | --- | --- |
| 功能 | `cas/F00`、`cas/F00/T00`；[功能计划](cas-features.md) | 数学能力、完整支持语义、独立答案、资源正确性和交互接口 | [功能状态](../progress/projects/cas-features.md) |
| 性能 | `cas/P00`、`cas/P00/T00`；[性能计划](cas-performance.md) | 分层语料、时间/内存/热点/取消、同输入参考、有限候选决策和组合；2026-10-13 起暂停，里程碑到 0.4.0 为止 | [性能状态](../progress/projects/cas-performance.md) |
| 形式化验证 | `cas/V00`、`cas/V00/T00`；[形式化验证计划](cas-verification.md) | 独立规格、实际源码的 Charon/Aeneas 精化证明、组合、可信边界与准入；流程见 [CAS 证明驱动开发规范](../docs/governance/cas-proof-development.md) | [验证状态](../progress/projects/cas-verification.md) |

F、P、V 分别递增，不抢占同一套编号；每个里程碑内部 T 从 T00 递增。编号不表示日期、版本或相邻里程碑必然依赖。新的功能责任始终在 F，性能候选始终在 P，规格与证明始终在 V；失败修复和所需共享语义必须显式交接。一次实验、提交或新对话不会自动产生里程碑。

## 长期目标范围

[目标功能全集](cas-target-scope.md) 定义 CAS 最终要覆盖的完整功能集合，按功能域列出子功能、接口约定、前置条件和横切前置工程；实现依据见 [理论基础与工程经验](../docs/research/cas-target-foundations.md)。全集不分配 F/P 编号或 minor，把其中任何部分排入交付时仍在功能计划中登记里程碑与任务。

## 版本与历史入口

[软件版本计划](cas-versions.md) 定义能力组、兼容性和交付门；[完整编号迁移](cas-id-migration.md) 覆盖全部旧里程碑及拆分任务。旧记录中的 cas/M 编号和 v0.5 大包范围作为历史引用保留，新任务只使用 F/P 编号。过去的测试结果、提交、原包版本和收据不因映射改变。

功能主线移交固定源码、接口/限制、正确性夹具和代表负载。性能主线在同一功能提交上验证优化，维护自己的源码/优化/语料/环境身份。接受的优化可以进入同一软件的后续补丁或功能版本，既有相对收益不能跨功能提交累加。版本交付记录分别声明功能验收、性能覆盖和设备范围。

## 跨组件接续

CAS 按普通 Rust `std` 库/程序开发。数学核心不等待 System 标准库移植；实际接入时遵循 [仓库责任](../docs/governance/repositories.md)、[跟踪约定](../docs/governance/tracking.md)、[协同设计](../docs/architecture/cas-system-codesign.md) 及 IF-02/11/12/20/21 的预算、所有权、版本与取消要求。

两条主线沿用各自 checkout。新功能/候选先构建和验证，再串行计时；外部主机负载与未覆盖项如实保留。并行代数、热点汇编、稳定 ABI、系统 EL0/GUI 与 Pi 5 分别验收，逻辑额度与协作取消不等于系统硬隔离。
