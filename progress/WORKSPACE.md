# 当前工作区

- 更新时间：2026-10-07（America/Los_Angeles）
- 工作根目录：`/Users/erthoaers/Documents/Calculator`
- 当前仓库：`/Users/erthoaers/Documents/Calculator/calculator-build`
- 当前阶段：[M00 规划基线](milestones/M00-planning.md)
- 当前工作状态：IN PROGRESS；文档与钩子检查通过，待初始提交。

## 已确认

Rust + Raspberry Pi Zero 2 WH + 自研裸机系统 + 自研 CAS。各子项目独立 Git，跨项目引用使用 submodule，测试随所属项目。

只有 calculator-build 在本轮初始化；其他仓库见 [仓库地图](../docs/repository-map.md)，尚未创建。当前没有远程地址或发布任务。

## 下一步

1. 建立 M00 本地规范化提交并核对提交后的 Git 状态。
2. 后续进入 M01 时建立 calculator-system，明确首个 UART 启动目标、构建环境和板卡/串口条件。
3. M02 可独立启动 calculator-cas，先确定数值/语法契约与算例。

完整计划见 [阶段计划](../docs/roadmap.md)；器件与产品参数保持 [未决状态](../docs/interfaces.md)。恢复任务先核对本仓库 Git 状态，再读当前阶段记录。
