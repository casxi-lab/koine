# Linear 对应记录

- 日期：2026-10-07（America/Los_Angeles）
- 最近更新：2026-10-08（America/Los_Angeles）；本页保留初次创建记录，命名同步单独记录。
- 工作区：ErthoAers。
- 初次范围：建立 Calculator Initiative；不建立 Project、Issue、Milestone 或子 Initiative。
- 工作状态：COMPLETE（管理设置：初次建立、命名同步与 system 项目启动登记）；system 实施仍为 IN PROGRESS。
- 验证结果：PASS（名称、状态、描述及关联关系已回读；仅管理设置验收）。

## 创建前核对

已回读当前规划、M00 状态及 Linear Initiative 列表（包含归档范围），hasNextPage=false；未发现 Calculator Initiative。目标状态为 Planned。

## 对应关系

| 字段 | 值 |
| --- | --- |
| Initiative | [casxi](https://linear.app/erthoaers/initiative/casxi-de535d74cc4a) |
| 原名称与创建时链接 | [Calculator](https://linear.app/erthoaers/initiative/calculator-de535d74cc4a) |
| 标识 | I-3 |
| UUID | db5ac2e0-08f0-4abe-b9eb-74f277f7e9a7 |
| 状态 | Active（M01 已开始） |
| 负责人 | Haitian Chen |
| 主责团队 | ErthoAers（ERT） |
| 创建时间 | 2026-10-07 23:09:41（America/Los_Angeles） |

## 创建后回读

- Initiative 详情中的名称、摘要、描述、状态与本次提交内容一致；描述中的列表符号经 Linear 正常化。
- Initiative 详情返回 projects=[]、subInitiatives=[]。
- 另按本 Initiative 查询 Projects（包含归档范围），返回 projects=[]、hasNextPage=false。
- 本次仅调用 Initiative 创建操作；没有创建 Project、Issue、Milestone 或子 Initiative。

## 当前事实边界

M00 规划基线已完成；已建立 casxi-build（创建时名为 calculator-build）与 casxi-system。M01 为 IN PROGRESS：首步 QEMU 模拟通过，Zero 2 WH 真机仍 NOT RUN。M02–M06 保持 PLANNED / NOT RUN，其他实现仓库未建立。

## 2026-10-08：casxi 命名同步

- 工作状态：COMPLETE；验证结果：PASS（命名与关联关系回读）。
- 用户选择代号 casxi、主标志 CASΞ、小图标 CΞ；仓库名称统一为 casxi-*。
- 沿用 I-3 与原 UUID 更新名称、摘要和描述；对应关系已登记实际回读的 URL。
- 回读确认名称、摘要及完整描述一致；Linear 对星号的 Markdown 转义按语义核对，状态仍为 Planned，负责人、团队和创建时间保留。
- Initiative 详情返回 projects=[]、subInitiatives=[]；另行查询 Projects（含归档）返回 projects=[]、hasNextPage=false。
- 本次只更新既有 Initiative；没有创建 Project、Issue、Milestone 或子 Initiative。

## 2026-10-08：system 项目开始

按用户“实际开始后再建项目”的规则建立首个 Project，并将 Initiative 从 Planned 更新为 Active。

| 字段 | 值 |
| --- | --- |
| Project | [casxi-system](https://linear.app/erthoaers/project/casxi-system-97b5b1a1f168) |
| 标识 | P-ERT-25 |
| UUID | 4f0b4909-3f83-4c29-9c62-0876be55daaf |
| 状态 | In Progress |
| 关联 Initiative | casxi / I-3 |
| 开始日期 | 2026-10-08 |
| 范围 | M01 裸机基础，先模拟、再上板 |

- 创建前按 casxi 搜索 Projects（含归档），返回空且 hasNextPage=false。
- 创建后回读 Project 的名称、摘要、完整描述、状态和关联均一致；milestones=[]。
- Initiative 回读为 Active，项目列表只有 casxi-system，subInitiatives=[]。
- 另按 Initiative 查询 Projects（含归档），返回 1 项且 hasNextPage=false。
- 验证结果：PASS（管理记录）；未创建其他组件 Project、Issue 或 Milestone。

规则见 [Linear 跟踪规则](../docs/linear.md)；实际工程状态仍以 [进度总览](README.md) 为准。
