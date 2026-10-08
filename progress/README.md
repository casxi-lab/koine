# 进度总览

[当前断点](WORKSPACE.md) · [记录规则](CONTRIBUTING.md) · [阶段计划](../docs/roadmap.md)

| 阶段 | 工作状态 | 验证结果 | 实际记录 |
| --- | --- | --- | --- |
| M00 规划基线 | COMPLETE | PASS（文档、钩子与本地基线） | [M00](milestones/M00-planning.md) |
| M01 裸机基础 | IN PROGRESS | QUALIFIED（固定 icount 模拟及主机逻辑 PASS；原时间模式 FAILED；真机 NOT RUN） | [M01](milestones/M01-system.md) |
| M02 CAS 基础 | PLANNED | NOT RUN | 开始执行后建立记录 |
| M03 串口计算器 | PLANNED | NOT RUN | 开始执行后建立记录 |
| M04 输入显示与交互 | PLANNED | NOT RUN | 开始执行后建立记录 |
| M05 供电与结构样机 | PLANNED | NOT RUN | 开始执行后建立记录 |
| M06 可持续使用 | PLANNED | NOT RUN | 开始执行后建立记录 |

M00 规划基线已完成。M01 已通过交叉构建、主机时间/队列逻辑与固定 icount QEMU 的启动、串口、计时/周期任务和受控异常模拟；原宿主时间派生模式发现计数倒退，根因待查。Zero 2 WH 真机、CAS、实体输入输出、PCB 和装配尚未验证。
