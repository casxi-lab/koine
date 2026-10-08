# 当前工作区

- 更新时间：2026-10-08（America/Los_Angeles）
- 工作根目录：`/Users/erthoaers/Documents/Calculator`
- 协调仓库：`casxi-build`，分支 `docs/raspberry-pi-5-baseline`
- 实现仓库：`casxi-system`，分支 `docs/raspberry-pi-5-baseline`（Pi 5 目标文档提交 23d188b；固件实现提交仍为 f61ffe0）
- 当前项目：[casxi · System](projects/system.md)，IN PROGRESS；system/M00、M01 的限定成果已完成，下一里程碑 system/M02（中断与异常返回）尚未开始。
- 整体路线图：[R01 系统裸机基础](milestones/M01-system.md)，IN PROGRESS；原跨项目编号为 M01。
- 验证范围：交叉构建、ELF、主机时间/队列逻辑及 QEMU 固定指令时间模拟 PASS；原宿主时间派生模式计数倒退 FAILED，根因待查；Raspberry Pi 5 真机 NOT RUN。

## 已确认

代号 `casxi`，主标志 `CASΞ`，小图标 `CΞ`。Rust + Raspberry Pi 5 + 自研裸机系统 + 自研 CAS；各子项目独立 Git，实际跨项目引用使用 submodule，测试随所属项目。

硬件变更见 [ADR-0004](../docs/decisions/0004-raspberry-pi-5-platform.md)：RAM SKU 待定，系统首轮仍单核；通用 QEMU 基线保持，M03 补充高物理地址/FDT，M04 改为 BCM2712 启动/调试与 RP1 最小 I/O，供电散热和外壳按新板重新规划。

新增方向：可扩展计算器应用平台，支持后续绘图、Python 和形式化工具。内核机制与应用服务分层，用户态/隔离/抢占纳入 system/M05，GUI/文档桥接 M06，运行时联合准入 M07；当前均未实现。设计入口：[应用平台](../docs/application-platform.md) 与 [ADR-0003](../docs/decisions/0003-extensible-application-platform.md)。Python 支持与本地形式化编译/运行/检查是必需交付；MicroPython 是引擎候选，证明系统选型待定。

最终目标已补为 [CAP-01–22](../docs/product-goals.md)：除原目标外，覆盖动态几何、表格/统计、单位/常数/金融、复合文档与联动、Scratchpad/Notes、小组件、采集/控制、电脑伴侣与学习活动；全部是长期范围，当前没有新增应用实现或组件仓库。

用户此前确认备齐的是 Zero 2 WH、microSD 与 3.3V USB 串口适配器；2026-10-08 改选 Raspberry Pi 5。Pi 5 的容量、到手状态、供电/散热与调试线缆尚未确认，不能沿用原板准备状态。继续先模拟验证。system 已在启动/回显/致命异常基线上加入单调时间、100ms 虚拟时间周期任务和有界协作循环；`?` 查询统计。尚未启用 IRQ/GIC。

只有 build/system 两个本地仓库；其他仓库见 [仓库地图](../docs/repository-map.md)。没有远程或 submodule，未写入 microSD。

[casxi Initiative](https://linear.app/erthoaers/initiative/casxi-de535d74cc4a) 已为 Active；首个 [casxi · System Project](https://linear.app/erthoaers/project/casxi-system-97b5b1a1f168) 为 In Progress，对应 Git 仓库 `casxi-system`。其他 Project 等对应工作开始后建立，详见 [Linear 对应记录](linear.md)。

## 复现入口

在 `casxi-system` 根目录首次用 `python3 -m venv .venv` 创建 Python 环境；运行 `./scripts/cargo.sh test --locked --offline --lib`、`./scripts/build.sh`、`.venv/bin/python tests/qemu_smoke.py`、`.venv/bin/python tests/qemu_runtime.py`。手动入口为 `.venv/bin/python scripts/qemu.py`。默认使用固定 icount 时间；`--clock host` 仅诊断原失败配置。说明与结果在 system 的 README.md、docs/runtime-clock.md、docs/validation.md，提交引用在 [R01 记录](milestones/M01-system.md)。

## 最近检查与下一步

最新变更：Pi 5 平台决策已落入两个仓库及既有 Linear 记录；M04 改名且 UUID 保留，M03/M07 条件同步，完整回读通过，仍为 1 个 Project/8 个 Milestone。文档检查通过；未修改固件和测试配置，原模拟验收范围不扩大。下列为沿用的历史基线与前轮规划记录。

Rust 格式、Clippy、交叉构建及 ELF/反汇编检查通过；主机逻辑测试 16/16。固定 icount 对照 20/20 通过，默认配置另通过 3 次启动与 3 次运行时回归。原时间模式的间歇倒退证据保留，未声称根因已修复。Linear 描述和状态回读通过，仍只有 system 一个 Project。

本轮更新应用平台规划与 System 文档；本地链接、文档差异和计划一致性检查通过，没有重跑固件测试。Linear 已回读 M00–M07 的名称/描述/ID，原 M00/M01 内容保留，M02–M07 均 PLANNED / NOT RUN；Initiative 仍仅关联 System，含归档项目列表 hasNextPage=false。

随后核对 TI-Nspire 官方功能域并建立 CAP-01–22 最终目标，补充应用平台与跨仓接口的约束。Linear 的目标描述、System 说明和既有 M06 已更新回读；其他 Milestone 保留，仍只有 1 个 Project、8 个 Milestone。此次仅修改 build 文档，system 没有新增提交或测试。

已细化 [底层实现工作包](../docs/system-implementation-plan.md)：M02 返回帧/IRQ → M03 内存 → M05 用户态/ABI v0 → M06 文件/文档/作业/GUI → M07 真实 Python 与形式化编译/运行/检查；运行时依赖审计提前穿插，当前只有规划完成。

本轮 build/System 文档与既有 Linear 描述同步完成：8 个里程碑名称/ID 及预期完整描述回读一致，仍只有 System 项目，关联列表 hasNextPage=false。文档链接/差异检查通过；固件未改变，新增平台/运行时验收均为 NOT RUN。

R01 总验收未完成。下一步在模拟中加入 GIC/定时中断和可恢复现场，为完整用户态上下文准备；目前的循环仍需主动让出执行权，不能停止非协作应用。M02–M07 的新验收见 [项目记录](projects/system.md)。真实固件、Raspberry Pi 5 BSP、GPIO/UART、电气连接和重复上电另行验收。R02–R06 保持 PLANNED / NOT RUN。

完整计划见 [阶段计划](../docs/roadmap.md)；历史基线见 [R00](milestones/M00-planning.md)，命名见 [ADR-0002](../docs/decisions/0002-casxi-name.md)。恢复任务先核对两个仓库 Git 状态。
