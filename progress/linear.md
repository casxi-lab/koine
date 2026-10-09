# Linear 对应记录

- 本地整理日期：2026-10-09（America/Los_Angeles）。本次未访问或修改 Linear。
- 最近已记录的完整远程回读：2026-10-08，旧 M05-0 实现同步；[历史收据](history/linear.md)。以下 ID 和远程状态来自该历史登记，不代表本次实时核查。
- 最近回读范围：1 个 System Project、8 个 Milestone，关联项目读到 `hasNextPage=false`；当时无 Issue/子 Initiative。管理回读 PASS 不代表后续工程已同步。

## 实体登记

| 类型 | 标识/UUID | 显示名与链接 | 最近记录的状态 |
| --- | --- | --- | --- |
| Initiative | I-3 / `db5ac2e0-08f0-4abe-b9eb-74f277f7e9a7` | [casxi](https://linear.app/erthoaers/initiative/casxi-de535d74cc4a) | Active |
| Project | P-ERT-25 / `4f0b4909-3f83-4c29-9c62-0876be55daaf` | [casxi · System](https://linear.app/erthoaers/project/casxi-system-97b5b1a1f168) | In Progress |

## 里程碑登记

下表第三列是历史远程显示名，第四列是当前本地计划；两列不同表示待同步，不能当成已完成重命名。

| 本地 ID | 已登记 Linear UUID | 最后记录的远程名称 | 当前本地名称/安排 |
| --- | --- | --- | --- |
| system/M00 | `9c9520aa-af29-4a4f-8271-a8ae45344877` | M00 · QEMU 启动基线 | M00 · QEMU 启动基线；范围保留 |
| system/M01 | `e0e182cc-b8b8-4021-b018-8b1eec834d9a` | M01 · 单调时钟与协作循环 | M01 · 单调时钟与协作循环；范围保留 |
| system/M02 | `f02f6c02-6f76-468b-a1c1-19e1ad89358a` | M02 · 中断与异常返回 | M02 · 中断与异常返回；范围保留 |
| system/M03 | `97bf381a-d2a2-4c78-a328-29044fee2c37` | M03 · 内存与分配基础 | M03 · 内存与分配基础；范围保留 |
| system/M04 | `0bc412a8-3863-4bc5-bebb-289bcb347cc0` | M04 · Raspberry Pi 5 板级验证 | M04 · Pi 5 单核内核与基础 BSP；沿用 UUID，更新范围待同步 |
| system/M05 | `502b6d9f-69a2-4fea-975e-4936e1f5c2e8` | M05 · 用户态与系统调用 | M05 · 用户态与微内核机制；沿用 UUID，更新范围待同步 |
| system/M06 | `dee1b4c6-4adc-488e-873d-38ba02f6b929` | M06 · 应用服务与界面桥接 | M06 · EL0 基础服务与恢复；沿用 UUID，更新范围待同步 |
| system/M07 | `3a81ffe8-874b-4dda-afe6-9dd210b49876` | M07 · 运行时适配与联合验收 | M07 · 用户态标准库与原生应用；沿用 UUID，更新范围待同步 |
| system/M08 | 未创建 | — | M08 · 多核系统与并行作业；本地计划 |
| system/M09 | 未创建 | — | M09 · 文档、作业与 GUI 桥接；本地计划 |
| system/M10 | 未创建 | — | M10 · POSIX/GNU、shell 与 Linux 兼容；本地计划 |
| system/M11 | 未创建 | — | M11 · 动态装载与插件；本地计划 |
| system/M12 | 未创建 | — | M12 · 网络与 TLS；本地计划 |
| system/M13 | 未创建 | — | M13 · 桌面应用框架；本地计划 |
| system/M14 | 未创建 | — | M14 · Python、Lean 与运行时联合验收；本地计划 |

## 待同步范围

1. 按 [迁移表](../plans/id-migration.md) 更新原 M04–M07 的名称/描述及任务责任，创建 M08–M14；先读取远程列表，避免重复。
2. 将 M05-0 之后的工程进展、各有限硬件结果与完整内核实机未验边界同步为摘要；当前状态以 [System 项目](projects/system.md) 为准。
3. 同步三语言标准库、完整兼容/Lean/桌面、多核与 CAS 协同/汇编要求；仅同步规划不记为实现通过。
4. 需要创建真实执行 Issue 时登记本地 Task ↔ Issue ID，依赖与所属 Milestone 按计划核对。当前没有可填的 Issue ID，不按本地 Task 数量声称远程 Issue 数量。

没有 Git 远程，外部摘要不编造代码 URL或复制机器绝对路径。后续有同步任务授权时，遵循 [规则](../docs/governance/linear.md) 写入并完整回读；未完成前保留“待同步”。
