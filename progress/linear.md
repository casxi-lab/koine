# Linear 对应记录

- 最近同步与完整回读：2026-10-09（America/Los_Angeles），管理摘要一致性 PASS；[历史收据](history/linear.md)。
- 仓库计划先提交为 `70e97c0d0f2ffc7e611b27a0d61b94a2e06479ac`，再更新远程；当前工程状态以 [System 项目](https://github.com/casxi-lab/koine/blob/0d68b4621eedac11ac664b4cb66e408e4483de03/archive/progress/archive/system.md) 为准。
- 已核实 1 个 System Project、15 个 Milestone、0 个 Issue、0 个子 Initiative。含归档的关联项目与 Issue 查询均读到 `hasNextPage=false`；Project 详情和独立 Milestone 列表交叉一致。
- 2026-11-03 System 计划冻结，项目重新立项为 krepi（[ADR-0017](../docs/decisions/0017-krepi-refoundation.md)）。下文的 casxi · System Project 与里程碑只对应冻结的旧编号；krepi 编号没有写入 Linear，恢复同步还是在跟踪约定里明确停用待 OD-K05，见 [krepi 0.1 待负责人决定](projects/krepi-0.1.md#待负责人决定)。

## 实体登记

| 类型 | 标识/UUID | 显示名与链接 | 最近回读状态 |
| --- | --- | --- | --- |
| Initiative | I-3 / `db5ac2e0-08f0-4abe-b9eb-74f277f7e9a7` | [casxi](https://linear.app/erthoaers/initiative/casxi-de535d74cc4a) | Active |
| Project | P-ERT-25 / `4f0b4909-3f83-4c29-9c62-0876be55daaf` | [casxi · System](https://linear.app/erthoaers/project/casxi-system-97b5b1a1f168) | In Progress |

## 里程碑登记

名称与顺序已经按 [迁移表](https://github.com/casxi-lab/koine/blob/0d68b4621eedac11ac664b4cb66e408e4483de03/archive/plans/id-migration.md) 对齐。M00–M07 原 UUID 保留；M00–M03 原描述保持，M04–M07 更新名称/范围，M08–M14 新建。Task 定义、依赖和完成条件只在 [System 计划](https://github.com/casxi-lab/koine/blob/0d68b4621eedac11ac664b4cb66e408e4483de03/archive/plans/archive/system.md) 维护。

| 本地 ID | Linear UUID | 已回读远程名称 | 描述中登记的 Task 范围 |
| --- | --- | --- | --- |
| system/M00 | `9c9520aa-af29-4a4f-8271-a8ae45344877` | M00 · QEMU 启动基线 | 历史结案，不补造 Task |
| system/M01 | `e0e182cc-b8b8-4021-b018-8b1eec834d9a` | M01 · 单调时钟与协作循环 | 历史结案，不补造 Task |
| system/M02 | `f02f6c02-6f76-468b-a1c1-19e1ad89358a` | M02 · 中断与异常返回 | 历史结案，不补造 Task |
| system/M03 | `97bf381a-d2a2-4c78-a328-29044fee2c37` | M03 · 内存与分配基础 | 历史结案，不补造 Task |
| system/M04 | `0bc412a8-3863-4bc5-bebb-289bcb347cc0` | M04 · Pi 5 单核内核与基础 BSP | T00–T07（8 项） |
| system/M05 | `502b6d9f-69a2-4fea-975e-4936e1f5c2e8` | M05 · 用户态与微内核机制 | T00–T11（12 项） |
| system/M06 | `dee1b4c6-4adc-488e-873d-38ba02f6b929` | M06 · EL0 基础服务与恢复 | T00–T05（6 项） |
| system/M07 | `3a81ffe8-874b-4dda-afe6-9dd210b49876` | M07 · 用户态标准库与原生应用 | T00–T04（5 项） |
| system/M08 | `6cf1b47e-6af6-4cc5-8e4c-5713f298933d` | M08 · 多核系统与并行作业 | T00–T06（7 项） |
| system/M09 | `d581008c-5c23-42d2-80c7-a677bdeaa049` | M09 · 文档、作业与 GUI 桥接 | T00–T03（4 项） |
| system/M10 | `cc7adf92-a965-466f-8bfd-c5d81b168c92` | M10 · POSIX/GNU、shell 与 Linux 兼容 | T00–T03（4 项） |
| system/M11 | `d9573d23-a1b0-43ab-8c1e-df5f86a66fe1` | M11 · 动态装载与插件 | T00–T01（2 项） |
| system/M12 | `f503a348-65c0-4519-862a-eed9e2319332` | M12 · 网络与 TLS | T00–T02（3 项） |
| system/M13 | `90c0f7f2-7f2e-45f4-a4c1-c32c60e5ab49` | M13 · 桌面应用框架 | T00–T01（2 项） |
| system/M14 | `e9dd473d-ec64-4dca-99d7-bdf725afe022` | M14 · Python、Lean 与运行时联合验收 | T00–T07（8 项） |

## 同步范围与边界

本轮更新 Initiative/Project 摘要与描述，以及 M04–M14 的管理摘要：当前工作状态、有限验收边界、范围迁移与 Task 编号。共 61 个本地 Task 已登记所属里程碑和编号范围，详细依赖、技术验收条件与原始证据留在仓库；没有把 Task 批量创建为 Issue，也没有可登记的 Task ↔ Issue ID。

Project/Initiative 的名称、负责人、团队、状态、日期与关联保持；里程碑顺序为 M00–M14。Linear 自动百分比与工程验收分开，现有 Issue 数为 0 不代表未完成任何工程工作。

本次管理摘要同步已完成。Task ↔ Issue 映射尚未启用，需要进入远程执行管理时再创建并回读所属 Milestone 和依赖，不将其记为本轮已完成内容。后续工程或计划变化仍须重新同步，不能复用本条回读作为实时证明。

没有 Git 远程，外部只使用仓库名称与相对入口，没有编造代码 URL、上传原始日志或复制机器绝对路径。同步遵循 [规则](../docs/governance/linear.md)。

## 本地待同步

2026-10-31（America/Los_Angeles）只读回读 casxi · System 的里程碑：仍为 15 个（M00–M14），全部 progress=0，Issue 0 个，最近一次写入仍是 2026-10-09。本仓的以下变化尚未写入 Linear；当前任务未授权远程写入，下列各项保持“本地待同步”，不能视为远程已一致。

| 差异 | 本地状态（2026-10-31 快照，当前以项目页为准） | 远程现状 |
| --- | --- | --- |
| system/M04 描述 | T00–T06 COMPLETE，只剩 T07 | “完整内核真机验收尚未完成” |
| system/M05 状态 | COMPLETE / QUALIFIED，T00–T11 完成 | IN PROGRESS，“T00–T04 已通过” |
| system/M06 状态 | COMPLETE / QUALIFIED | PLANNED / NOT RUN |
| system/M07、system/M08、system/M14 状态 | IN PROGRESS / QUALIFIED | PLANNED / NOT RUN |
| system/M15–M19 | 2026-10-31 新增（编号复用见 [ADR-0015](../docs/decisions/0015-system-plan-gap-closure.md)） | 不存在；Linear 从未登记过旧 M15–M19 |
| system/M20 | IN PROGRESS / QUALIFIED | 不存在 |
| system/V00–V09 | 见 [System 项目](https://github.com/casxi-lab/koine/blob/0d68b4621eedac11ac664b4cb66e408e4483de03/archive/progress/archive/system.md) 的形式化里程碑状态 | 不存在 |
| Task 编号范围 | 以 [System 计划](https://github.com/casxi-lab/koine/blob/0d68b4621eedac11ac664b4cb66e408e4483de03/archive/plans/archive/system.md) 任务表为准（2026-11-01 为 226 项，新增 59 项见 [编号迁移](https://github.com/casxi-lab/koine/blob/0d68b4621eedac11ac664b4cb66e408e4483de03/archive/plans/id-migration.md#2026-11-01-任务边界改写)） | 描述中只登记 61 项（2026-10-09 版本） |
| 2026-11-01 任务边界改写 | 六列任务行与推进队列；system/M07/T00、system/M07/T05、system/M10/T05、system/M14/T00、system/M14/T08 记为 BLOCKED（[ADR-0016](../docs/decisions/0016-system-task-scoping.md)） | 未登记 |

同步时按 [同步规则](../docs/governance/linear.md) 更新上述描述、新建缺失的 Milestone 并完整回读，再改写本节。
