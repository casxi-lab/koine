# 进度总览

## 跨项目阶段

| 阶段 | 工作状态 | 验证结果 | 范围与证据入口 |
| --- | --- | --- | --- |
| R00 规划基线 | COMPLETE | PASS | 原文档/钩子/本地基线见 [历史](history/roadmap/R00-planning.md)；持续整理另记维护收据 |
| R01 裸机基础 | IN PROGRESS | QUALIFIED | 旧树结果：Pi 5 单核完整 RAM/cache-on 固定负载三次冷启动通过；数据限 bank 边界采样，PCIe/RP1/GPIO 和设备 IRQ 已通过，完整板级诊断未完成，原宿主时钟失败保留，见 [System 状态归档](archive/system.md)。收尾在 krepi 0.1，须在 krepi 镜像上重新取得，见 [krepi 0.1 状态](projects/krepi-0.1.md) |
| R02 CAS 基础 | COMPLETE | PASS | 旧树结果：[CAS 主机数学基础与资源画像](archive/cas.md) 已通过；范围为普通 Rust std 主机基础及合成规模负载，不含设备接入或完整 CAS。ADR-0024 起由 kalyx 0.1 在新地基上重新交付，R02 锁定标签 `v0.1.0`（→ `f9ca441`）已打；旧树结果不计为 kalyx 的证据，见 [kalyx 0.1 状态](projects/kalyx-0.1.md) |
| R03 串口计算器 | PLANNED | NOT RUN | System 侧收据由 krepi 0.1 取得；开始实际工作后登记联合证据 |
| R04 输入显示与交互 | PLANNED | NOT RUN | 例 2 已移出 R04，例 3 只验机制（[krepi 目标全集](../plans/krepi-target-scope.md#02-前复核的已定输入负责人-2026-11-08)）；kosmo 0.1 只在主机上交付例 1 的主机部分，设备部分在 kosmo 0.4，见 [kosmo 0.1 状态](projects/kosmo-0.1.md)；硬件侧：产品屏与键盘的比较与选型见 [kyto 0.1 状态](projects/kyto-0.1.md)，屏幕与键盘模块原型另行记录、不是 R04 的关闭条件；System 侧收据在 krepi 0.2，开始实际工作后登记联合证据 |
| R05 供电与结构样机 | PLANNED | NOT RUN | 电气、PCB、试装与电源流程分别验收；电源选型、CAD 工具与形态草模见 [kyto 0.1 状态](projects/kyto-0.1.md) |
| R06 可持续使用 | PLANNED | NOT RUN | 保存/更新/恢复、长期使用与整机联合验收 |

R00–R06 是首版整机路径，不能替代完整 CAP-01–23。历史整体 M 编号已经归 R；项目 Milestone 保持独立编号，见 [编号对照](../plans/id-migration.md)。R 阶段与 krepi、kalyx、kosmo、kyto 版本阶段的对应见 [路线图](../plans/roadmap.md)。
