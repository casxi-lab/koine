# Linear 跟踪规则

## Initiative

- 名称：casxi。
- 主标志：CASΞ；小图标：CΞ。对应 2026-10-08 确认的 [命名决策](decisions/0002-casxi-name.md)。
- 当前定位：R01 已开始实施，Initiative 使用 Active；R00 的文档完成与 R01 模拟通过均不代表整机验收完成。
- 目标：基于 Raspberry Pi Zero 2 WH，以 Rust 开发自研裸机 CAS 计算器，协调系统、数学内核、图形交互、电子硬件和机械装配，并预留绘图、Python、形式化工具等独立应用。完整功能目标见 [CAP-01–22](product-goals.md)，扩展架构见 [应用平台设计](application-platform.md)。
- casxi-build 是施工图纸、接口、版本和验收记录的依据；Linear 保存管理摘要。

## 项目建立时机

2026-10-07 用户明确要求：本次仅建立 Initiative，现在不创建 Projects；之后对应工作实际开始时再创建。

2026-10-08 用户开始 system 首步，按上述规则建立 Project 并关联 casxi；创建时名为 `casxi-system`，按用户命名要求调整为 `casxi · System`。该项目负责系统内核、板级驱动和系统集成，目前推进路线图 R01 的基础能力，Project 状态为 In Progress。其他板块尚未开始，继续不预建。

- 未来 Project 按真实工作范围和可交付目标建立，并关联 casxi Initiative。
- 不因为仓库地图列出候选仓库，就预建未开始的 Project、Issue 或子 Initiative；Milestone 随已启动的所属 Project 规划。
- 一个仓库可以服务多个阶段，跨仓阶段也可以包含多个仓库；仓库、Project 和阶段不强制一一对应。
- 后续项目创建前核对 Initiative 下已有项目，沿用匹配条目，避免重复。
- 更新先核对本仓库的权威记录，再同步 Linear；不将计划、可编译、主机通过或文档通过提升为真机/整机验收。

## 项目显示名

沿用工作区现有项目的「Initiative 名称 · 功能名称」格式，例如 `Homelab · Observability`、`Obsidian · Control Plane`。中点为 `·`，两侧各一个空格；功能名称使用可读英文名称，保留专有名词原有大小写。

- 当前 Initiative 名称是 `casxi`，因此项目显示名为 `casxi · System`。
- Git 仓库名称仍为 `casxi-system`；仓库名、目录、包名与 Linear 显示名分开维护。
- 后续项目在实际开始时按同一格式命名，不直接使用仓库的 kebab-case 名称。
- 名称调整沿用原 Project ID，并同步引用与回读；不创建重复项目。

## Project Milestone

- 每个 Milestone 只属于一个具体 Project；各子项目独立从 M00 编号，显示名使用 `M00 · 成果名称`，跨项目引用使用 `system/M00` 等完整名称。
- Initiative 只负责总体目标、项目聚合和跨项目依赖，不设置全局 Milestone。路线图的 R00–R06（原 M00–M06）是整体阶段，不能直接复制成 Initiative Milestone。
- 已启动的 System Project 的里程碑、状态和验收条件见 [项目记录](../progress/projects/system.md)。其他 Project 等实际启动时再分别规划和创建自己的 Milestone。
- 里程碑按可验收成果划分，不把每次提交或每个测试用例变成一个里程碑；跨项目配合通过明确的 Project/Milestone 引用表达。
- 创建前读取所属 Project 的 Milestone 列表，优先更新已有条目；创建后登记 ID 并回读完整名称/描述。工程验收状态与 Linear 按 Issues 计算的进度分别记录，不为凑百分比创建无实际工作内容的 Issue。

## 同步与回读

在 [Linear 对应记录](../progress/linear.md) 保存 Initiative ID、链接、最近回读结果与本次范围。写入后回读名称、状态、描述和项目关联；有分页时读到 hasNextPage=false。

当前没有 Git 远程地址，Linear 中仅说明本地协调仓库名称和相对入口，不编造仓库链接或上传机器绝对路径。
