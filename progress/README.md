# 进度总览

[工作区](WORKSPACE.md) · [记录规则](../docs/governance/tracking.md) · [路线图定义](../plans/roadmap.md) · [最终能力](../docs/product/capabilities.md)

## 已启动项目

| Project | 工作状态 | 当前权威记录 |
| --- | --- | --- |
| casxi · System | IN PROGRESS | [System 项目](projects/system.md)；任务定义见 [计划](../plans/system.md) |
| casxi · CAS | IN PROGRESS | [CAS 项目](projects/cas.md)；任务定义见 [计划](../plans/cas.md)；本地记录，Linear 尚未创建 |

build 是协调仓库，没有为本次整理新建独立 Linear Project。其他组件在实际工作开始时建项目；计划出现名称不表示已经创建。最终 CAP 的已交付范围需按组件验收，本文不将规划完成记为产品完成。

## 跨项目阶段

| 阶段 | 工作状态 | 验证结果 | 范围与证据入口 |
| --- | --- | --- | --- |
| R00 规划基线 | COMPLETE | PASS | 原文档/钩子/本地基线见 [历史](history/roadmap/R00-planning.md)；持续整理另记维护收据 |
| R01 裸机基础 | IN PROGRESS | QUALIFIED | Pi 5 单核完整 RAM/cache-on 固定负载三次冷启动通过；数据限 bank 边界采样，PCIe/RP1/GPIO 和设备 IRQ 已通过，完整板级诊断未完成，原宿主时钟失败保留，当前以 [System](projects/system.md) 为准 |
| R02 CAS 基础 | COMPLETE | PASS | [CAS 主机数学基础与资源画像](projects/cas.md) 已通过；范围为普通 Rust std 主机基础及合成规模负载，不含设备接入或完整 CAS |
| R03 串口计算器 | PLANNED | NOT RUN | 开始实际工作后登记联合证据 |
| R04 输入显示与交互 | PLANNED | NOT RUN | 开始实际工作后建立所属项目记录 |
| R05 供电与结构样机 | PLANNED | NOT RUN | 电气、PCB、试装与电源流程分别验收 |
| R06 可持续使用 | PLANNED | NOT RUN | 保存/更新/恢复、长期使用与整机联合验收 |

R00–R06 是首版整机路径，不能替代完整 CAP-01–23。历史整体 M 编号已经归 R；项目 Milestone 保持独立编号，见 [编号对照](../plans/id-migration.md)。
