# Linear 跟踪规则

## Initiative

- 名称：casxi。
- 主标志：CASΞ；小图标：CΞ。对应 2026-10-08 确认的 [命名决策](decisions/0002-casxi-name.md)。
- 当前定位：M01 已开始实施，Initiative 使用 Active；M00 的文档完成与 M01 模拟通过均不代表整机验收完成。
- 目标：基于 Raspberry Pi Zero 2 WH，以 Rust 开发自研裸机 CAS 计算器，协调系统、数学内核、图形交互、电子硬件和机械装配。
- casxi-build 是施工图纸、接口、版本和验收记录的依据；Linear 保存管理摘要。

## 项目建立时机

2026-10-07 用户明确要求：本次仅建立 Initiative，现在不创建 Projects；之后对应工作实际开始时再创建。

2026-10-08 用户开始 system 首步，按上述规则建立 `casxi-system` Project 并关联 casxi；当前范围为 M01 裸机基础，Project 状态为 In Progress。其他板块尚未开始，继续不预建。

- 未来 Project 按真实工作范围和可交付目标建立，并关联 casxi Initiative。
- 不因为仓库地图列出候选仓库，就预建 Project、Issue、Milestone 或子 Initiative。
- 一个仓库可以服务多个阶段，跨仓阶段也可以包含多个仓库；仓库、Project 和阶段不强制一一对应。
- 后续项目创建前核对 Initiative 下已有项目，沿用匹配条目，避免重复。
- 更新先核对本仓库的权威记录，再同步 Linear；不将计划、可编译、主机通过或文档通过提升为真机/整机验收。

## 同步与回读

在 [Linear 对应记录](../progress/linear.md) 保存 Initiative ID、链接、最近回读结果与本次范围。写入后回读名称、状态、描述和项目关联；有分页时读到 hasNextPage=false。

当前没有 Git 远程地址，Linear 中仅说明本地协调仓库名称和相对入口，不编造仓库链接或上传机器绝对路径。
