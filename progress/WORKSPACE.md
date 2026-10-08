# 当前工作区

- 更新时间：2026-10-08（America/Los_Angeles）
- 工作根目录：`/Users/erthoaers/Documents/Calculator`
- 当前仓库：`/Users/erthoaers/Documents/Calculator/casxi-build`
- 当前阶段：[M00 规划基线](milestones/M00-planning.md)
- 当前工作状态：M00 COMPLETE；文档、钩子与本地基线检查通过。
- 当前分支：`docs/casxi-naming`；规划基线提交：`0164816`，M00 进度收尾提交：`884b5bb`，Linear 初始登记提交：`5f88aa5`。

## 已确认

Rust + Raspberry Pi Zero 2 WH + 自研裸机系统 + 自研 CAS。各子项目独立 Git，跨项目引用使用 submodule，测试随所属项目。

代号为 `casxi`，主标志为 `CASΞ`，小图标为 `CΞ`；仓库统一使用 `casxi-*`，详见 [命名决策](../docs/decisions/0002-casxi-name.md)。

只有 casxi-build 在本轮初始化；其他仓库见 [仓库地图](../docs/repository-map.md)，尚未创建。当前没有远程地址或发布任务。

既有 Initiative 已更名为 [casxi](https://linear.app/erthoaers/initiative/casxi-de535d74cc4a)，状态 Planned。对应工作实际开始时再建立 Project；回读项目数为 0，详见 [Linear 对应记录](linear.md) 与 [跟踪规则](../docs/linear.md)。

## 下一步

1. 后续进入 M01 时建立 casxi-system，明确首个 UART 启动目标、构建环境和板卡/串口条件。
2. M02 可独立启动 casxi-cas，先确定数值/语法契约与算例。
3. 创建各子仓时复制并启用本仓库提交钩子，更新仓库地图和当前阶段记录。

## 最近检查

M00 基线检查：15 份 Markdown 与 29 个相对链接检查通过；提交钩子 14 项检查通过且本地配置已启用。详见 M00 记录。

本次 Linear 回读：名称、状态与描述一致，关联项目和子 Initiative 均为 0；项目查询已读到 hasNextPage=false。其他仓库、远程地址和 submodule 均未创建，M01–M06 保持 PLANNED / NOT RUN。

2026-10-08 命名检查：18 份 Markdown、42 个相对链接、钩子 shell 语法及 14 项标题检查通过；目录移动后的 Git 根目录、钩子配置和单仓库范围核对通过，文档差异检查通过。

完整计划见 [阶段计划](../docs/roadmap.md)；器件与产品参数保持 [未决状态](../docs/interfaces.md)。恢复任务先核对本仓库 Git 状态，再读当前阶段记录。
