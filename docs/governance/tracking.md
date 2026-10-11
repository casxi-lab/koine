# 项目、里程碑、任务与证据约定

## 标识与职责

| 层次 | 稳定标识 | 负责什么 | 权威位置 |
| --- | --- | --- | --- |
| Initiative | casxi | 聚合最终目标与 Projects；不建立 Initiative Milestone | 产品目录与 Linear 登记 |
| 产品能力 | CAP-01–23 | 用户可获得的最终能力，不等同于项目或仓库 | [能力目录](../product/capabilities.md) |
| 跨项目阶段 | R00–R06 | 首版整机成果，由多个项目共同达成 | [路线图](../../plans/roadmap.md)，状态在 [进度总览](../../progress/README.md) |
| Project | `system`；显示名 `casxi · System` | 持续交付领域，工作真正开始时建立 | [仓库责任](repositories.md)、`plans/<project>.md` |
| Milestone | `system/M05`；CAS 为 `cas/F10` / `cas/P04` | 该 Project 内可独立验收的成果 | 对应项目计划，状态在 `progress/projects/<project>.md` |
| Task | `system/M05/T05`；CAS 为 `cas/F10/T00` / `cas/P04/T02` | 有明确输出、依赖和完成条件的执行单元 | 同一项目计划的任务表，状态在同一项目页 |
| 验收门 | PY、PF-C/PF-R/PF-K、MK-01–04、PERF-01–03 | 可复用技术准则；不额外承担任务状态 | 对应架构契约 |
| 历史证据 | 日期、提交、收据路径/摘要 | 某一次尝试的实际结果与限制 | `progress/history/`；原始输出在实现仓库 |

Git 仓库继续使用 `casxi-system` 等名称；Project 显示名使用「casxi · 功能名称」。目录、包名、Project、CAP 和 R 阶段不强制一一对应。System 等 Project 独立从 M00 编号；CAS 保持一个 Project、一个实现仓库，功能从 F00、性能从 P00 各自独立编号，不新建两个软件产品。每个 Milestone 内 Task 从 T00 编号；正文使用完整项目前缀。CAS 的唯一任务定义和状态分别在 [功能计划](../../plans/cas-features.md)/[功能状态](../../progress/projects/cas-features.md) 与 [性能计划](../../plans/cas-performance.md)/[性能状态](../../progress/projects/cas-performance.md)，版本见 [版本计划](../../plans/cas-versions.md)。

## 编号与变更

Milestone 显示名为 `M05 · 用户态与微内核机制`，Task 标题以 `M05/T05 · 通知与可靠等待` 开头；Linear Issue 标识与本地 Task ID 分开登记，不伪造 ERT 编号。一个 Task 可经历多次提交和验证，不把每次测试执行变成 Task。

CAS 显示名可用 `F10 · 单变量微积分基础`、`P04 · 根算法受控优化`，任务标题相应使用 F10/T00、P04/T02。F/P 不编码软件版本，两个计数器分别维护。

新增编号取所属范围内下一个未使用值；不因排序或插入工作重复编号。编号不表示串行日期，依赖在计划中明确。跨领域联合任务由一方负责集成，其余项目交付各自成果并被引用，避免两边同时维护同一完成状态。

改变交付范围时先修改计划和依赖，再迁移状态/证据入口，并记录旧新映射及尚未完成的责任。已结案成果、历史编号、提交和原始收据不改写；新要求另建任务，不把旧 PASS 扩大。2026-10-09 的一次性重排见 [迁移对照](../../plans/id-migration.md)；以后不得把这些旧编号分配给无关工作。CAS 2026-10-10 的完整 F/P 迁移另见 [CAS 对照](../../plans/cas-id-migration.md)，历史版本也映射但不改写原制品身份。

system/M00–M03 是已有结案里程碑，本次不追造 Task 成绩。其他未列入当前任务状态表的计划任务统一为 PLANNED / NOT RUN；开始执行后才增加其状态行和证据。不得为未来工作预建空历史记录。

## 工作状态与验证结果

| 维度 | 值 | 含义 |
| --- | --- | --- |
| 工作状态 | PLANNED / IN PROGRESS / BLOCKED / COMPLETE | 未开始 / 正在进行 / 有具体依赖阻塞 / 达到定义的全部交付条件 |
| 验证结果 | NOT RUN / PASS / FAILED / QUALIFIED | 未运行 / 指定范围通过 / 失败 / 仅明确限定条件通过 |

状态列只放单个标准值，限定范围单列说明。CAS 性能有限实验完成但未通过采用条件时，Task 可以是 COMPLETE / FAILED；这表示实验已结束，不表示候选获准。历史失败不得为满足表格约束改成 PASS。功能交付 COMPLETE 仍需在其声明范围内通过；版本发布、性能采用和设备资格分别记录。QUALIFIED 必须列出通过条件和未覆盖项。聚合的 QUALIFIED 可表示已验部分与未验部分并存，不能用来掩盖必须修复的失败。

主机测试、交叉构建、通用模拟、真机、真实 GUI、PCB 规则、电气与装配分别记录；一种通过不替代另一种。Task 全部满足才能关闭 Milestone，Milestone 通过不自动关闭 Project、R 阶段或 CAP。既有 system/M01 的 COMPLETE / QUALIFIED 保留历史范围，宿主时间模式失败仍记录，不能推定根因已解决。

## 一次工作的记录流程

1. 开始时读 [工作区](../../progress/WORKSPACE.md)、对应计划/项目页，核对实际仓库/分支/HEAD/未提交改动。
2. 在实现仓库保存源码、测试、夹具及原始输出；按其自己的环境和构建规则执行。
3. 在本仓追加已发生的证据：日期/时区、Task、范围、版本/dirty、环境/配置、入口、实际结果、精确制品/收据身份、未覆盖项及清理/恢复。
4. 更新项目页的唯一当前状态和下一步；阶段状态发生变化才更新总览，机器路径/分支变化才更新 WORKSPACE。不要把同一测试明细再复制到 README、架构或 ADR。
5. 运行文档校验与空白检查；如当前任务授权 Linear 同步，再按 [Linear 规则](linear.md) 写摘要并完整回读。

历史结果按主题追加带日期的条目；纠正旧结论时保留原文并说明新依据。历史正文中的“当前/下一步”和旧编号只指当时，当前结论必须从项目页读取。

模板见 [步骤记录](../../templates/step-record.md) 与 [联合验收](../../templates/integration-record.md)。本机日志/私有产物用行内路径；可分享的证据优先固定提交与所属仓库路径。不保存凭据，不把 Git 忽略目录当备份。本地提交、推送、发布及设备验收分别记录。
