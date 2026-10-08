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
| 状态 | Active（R01 已开始） |
| 负责人 | Haitian Chen |
| 主责团队 | ErthoAers（ERT） |
| 创建时间 | 2026-10-07 23:09:41（America/Los_Angeles） |

## 创建后回读

- Initiative 详情中的名称、摘要、描述、状态与本次提交内容一致；描述中的列表符号经 Linear 正常化。
- Initiative 详情返回 projects=[]、subInitiatives=[]。
- 另按本 Initiative 查询 Projects（包含归档范围），返回 projects=[]、hasNextPage=false。
- 本次仅调用 Initiative 创建操作；没有创建 Project、Issue、Milestone 或子 Initiative。

## 当前事实边界

R00 规划基线已完成；已建立 casxi-build（创建时名为 calculator-build）与 casxi-system。R01 为 IN PROGRESS：主机逻辑与固定 icount QEMU 模拟通过，原时间模式计数倒退 FAILED、根因待查；Zero 2 WH 真机仍 NOT RUN。R02–R06 保持 PLANNED / NOT RUN，其他实现仓库未建立。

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
| Project 当前显示名 | [casxi · System](https://linear.app/erthoaers/project/casxi-system-97b5b1a1f168) |
| 创建时显示名 / Git 仓库 | casxi-system / casxi-system |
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

## 2026-10-08：M01-02 运行时同步

- 仓库记录先行：system 提交 `f61ffe0ecd149dbc7e459b28bd4fa990f335ab55`，M01 的限定模拟结果与剩余范围已登记。
- 更新既有 casxi-system Project 与 casxi Initiative 的描述；未创建新 Project、Issue、Milestone 或子 Initiative。
- 摘要保留主机 16/16、固定 icount 对照 20/20、默认配置 3 次启动和 3 次运行时 PASS；原时间模式 FAILED / 根因待查、真机 NOT RUN 分别说明。
- 完整描述逐项回读一致，Markdown 列表/转义按正常化文本核对。Project 保持 In Progress，Initiative 保持 Active。
- Project 的 milestones=[]；Initiative 的 projects 仅 casxi-system，subInitiatives=[]。另按 Initiative 查询含归档项目，仅 1 项且 hasNextPage=false。
- 管理同步验证：PASS；工程 M01 总验收继续 IN PROGRESS / QUALIFIED。

## 2026-10-08：Linear 项目显示名规范化

- 用户明确区分 Git 仓库名与 Linear 项目名。核对 ERT 工作区含归档项目，共 25 项且 hasNextPage=false；既有项目沿用「上层主题 · 功能名称」，例如 `Homelab · Observability`、`Obsidian · Control Plane`。
- 既有 P-ERT-25 显示名由 `casxi-system` 调整为 `casxi · System`；Git 仓库名继续为 `casxi-system`。前文创建/同步条目中的原名作为历史记录保留。
- 沿用原 Project UUID 与实际回读 URL；项目描述、摘要、负责人、In Progress 状态及 casxi 关联回读一致。Initiative 描述中的项目引用与命名规则同步更新，状态仍为 Active。
- Project 的 milestones=[]；Initiative 仅关联 `casxi · System`，subInitiatives=[]；按 Initiative 查询含归档项目为 1 项且 hasNextPage=false。
- 验证结果：PASS；没有新增项目或改变工程验收状态。后续命名规则见 [Linear 跟踪规则](../docs/linear.md)。

## 2026-10-08：按子项目建立 Milestone

- 用户明确要求 Milestone 按子项目分别管理，不能作为 Initiative 的全局 Milestone。创建前读取 `casxi · System` Project 详情与里程碑列表，均为 milestones=[]；没有待迁移的既有 Milestone。
- 先记录 [System 项目里程碑](projects/system.md)，再在同一个 P-ERT-25 下建立下表 5 项。整体路线图改用 R00–R06（旧 M00–M06）；既有执行文件、提交与原始证据编号保留。

| 本项目引用 | Linear 名称 | Milestone UUID |
| --- | --- | --- |
| system/M00 | M00 · QEMU 启动基线 | 9c9520aa-af29-4a4f-8271-a8ae45344877 |
| system/M01 | M01 · 单调时钟与协作循环 | e0e182cc-b8b8-4021-b018-8b1eec834d9a |
| system/M02 | M02 · 中断与异常返回 | f02f6c02-6f76-468b-a1c1-19e1ad89358a |
| system/M03 | M03 · 内存与分配基础 | 97bf381a-d2a2-4c78-a328-29044fee2c37 |
| system/M04 | M04 · Zero 2 WH 板级验证 | 0bc412a8-3863-4bc5-bebb-289bcb347cc0 |

- 回读 Project 详情及该 Project 的完整里程碑列表，均为 5 项，顺序 M00–M04；UUID、名称和完整描述一致。工程状态写入描述：M00 COMPLETE/PASS，M01 COMPLETE/QUALIFIED，M02–M04 PLANNED/NOT RUN。
- 当前未建立 Issues，5 项的自动 progress 均为 0；该统计不作为工程验收状态，也没有为调整百分比虚构任务。
- Project 的摘要/描述已按系统项目职责及独立里程碑更新，保持 In Progress；Initiative 描述明确项目与里程碑归属，保持 Active。两处完整文本回读一致。
- Initiative 仍只关联 `casxi · System`，subInitiatives=[]；查询包含归档的关联 Projects 只有 1 项且 hasNextPage=false。没有创建其他 Project、Issue 或子 Initiative。
- 管理设置验证：PASS；本轮没有执行固件、IRQ、内存或真机开发测试，既有工程验收边界不变。
- system 文档同步提交：`9bd15b3fb6efd12365c42de9806bc726630c9bef`，`docs(planning): clarify system milestone ownership`；仅补充编号/归属说明，固件实现引用仍为 f61ffe0。
