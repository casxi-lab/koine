# Linear 对应记录

- 日期：2026-10-07（America/Los_Angeles）
- 工作区：ErthoAers。
- 范围：建立 Calculator Initiative；不建立 Project、Issue、Milestone 或子 Initiative。
- 工作状态：COMPLETE（本次 Initiative 建立与登记）。
- 验证结果：PASS（名称、状态、描述及关联关系已回读；仅管理设置验收）。

## 创建前核对

已回读当前规划、M00 状态及 Linear Initiative 列表（包含归档范围），hasNextPage=false；未发现 Calculator Initiative。目标状态为 Planned。

## 对应关系

| 字段 | 值 |
| --- | --- |
| Initiative | [Calculator](https://linear.app/erthoaers/initiative/calculator-de535d74cc4a) |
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

M00 规划基线已在本地完成；只有 calculator-build。M01–M06 为 PLANNED / NOT RUN，其他实现仓库未建立，硬件、算法及整机验收未执行。

规则见 [Linear 跟踪规则](../docs/linear.md)；实际工程状态仍以 [进度总览](README.md) 为准。
