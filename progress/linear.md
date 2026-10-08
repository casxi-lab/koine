# Linear 对应记录

- 日期：2026-10-07（America/Los_Angeles）
- 最近更新：2026-10-08（America/Los_Angeles）；本页保留初次创建记录，命名同步单独记录。
- 工作区：ErthoAers。
- 初次范围：建立 Calculator Initiative；不建立 Project、Issue、Milestone 或子 Initiative。
- 工作状态：COMPLETE（初次建立与本次 casxi 命名同步）。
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
| 状态 | Planned |
| 负责人 | Haitian Chen |
| 主责团队 | ErthoAers（ERT） |
| 创建时间 | 2026-10-07 23:09:41（America/Los_Angeles） |

## 创建后回读

- Initiative 详情中的名称、摘要、描述、状态与本次提交内容一致；描述中的列表符号经 Linear 正常化。
- Initiative 详情返回 projects=[]、subInitiatives=[]。
- 另按本 Initiative 查询 Projects（包含归档范围），返回 projects=[]、hasNextPage=false。
- 本次仅调用 Initiative 创建操作；没有创建 Project、Issue、Milestone 或子 Initiative。

## 当前事实边界

M00 规划基线已在本地完成；只有 casxi-build（创建时名为 calculator-build）。M01–M06 为 PLANNED / NOT RUN，其他实现仓库未建立，硬件、算法及整机验收未执行。

## 2026-10-08：casxi 命名同步

- 工作状态：COMPLETE；验证结果：PASS（命名与关联关系回读）。
- 用户选择代号 casxi、主标志 CASΞ、小图标 CΞ；仓库名称统一为 casxi-*。
- 沿用 I-3 与原 UUID 更新名称、摘要和描述；对应关系已登记实际回读的 URL。
- 回读确认名称、摘要及完整描述一致；Linear 对星号的 Markdown 转义按语义核对，状态仍为 Planned，负责人、团队和创建时间保留。
- Initiative 详情返回 projects=[]、subInitiatives=[]；另行查询 Projects（含归档）返回 projects=[]、hasNextPage=false。
- 本次只更新既有 Initiative；没有创建 Project、Issue、Milestone 或子 Initiative。

规则见 [Linear 跟踪规则](../docs/linear.md)；实际工程状态仍以 [进度总览](README.md) 为准。
