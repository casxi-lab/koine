# 当前工作区

- 更新时间：2026-10-08（America/Los_Angeles）
- 工作根目录：`/Users/erthoaers/Documents/Calculator`
- 协调仓库：`casxi-build`，分支 `docs/project-milestones`
- 实现仓库：`casxi-system`，分支 `docs/project-milestones`（本轮仅补充编号说明，固件实现提交仍为 f61ffe0）
- 当前项目：[casxi · System](projects/system.md)，IN PROGRESS；system/M00、M01 的限定成果已完成，下一里程碑 system/M02（中断与异常返回）尚未开始。
- 整体路线图：[R01 系统裸机基础](milestones/M01-system.md)，IN PROGRESS；原跨项目编号为 M01。
- 验证范围：交叉构建、ELF、主机时间/队列逻辑及 QEMU 固定指令时间模拟 PASS；原宿主时间派生模式计数倒退 FAILED，根因待查；Zero 2 WH 真机 NOT RUN。

## 已确认

代号 `casxi`，主标志 `CASΞ`，小图标 `CΞ`。Rust + Raspberry Pi Zero 2 WH + 自研裸机系统 + 自研 CAS；各子项目独立 Git，实际跨项目引用使用 submodule，测试随所属项目。

用户已备齐开发板、microSD 与 3.3V USB 串口适配器，并要求先模拟验证。system 已在启动/回显/致命异常基线上加入单调时间、100ms 虚拟时间周期任务和有界协作循环；`?` 查询统计。尚未启用 IRQ/GIC。

只有 build/system 两个本地仓库；其他仓库见 [仓库地图](../docs/repository-map.md)。没有远程或 submodule，未写入 microSD。

[casxi Initiative](https://linear.app/erthoaers/initiative/casxi-de535d74cc4a) 已为 Active；首个 [casxi · System Project](https://linear.app/erthoaers/project/casxi-system-97b5b1a1f168) 为 In Progress，对应 Git 仓库 `casxi-system`。其他 Project 等对应工作开始后建立，详见 [Linear 对应记录](linear.md)。

## 复现入口

在 `casxi-system` 根目录首次用 `python3 -m venv .venv` 创建 Python 环境；运行 `./scripts/cargo.sh test --locked --offline --lib`、`./scripts/build.sh`、`.venv/bin/python tests/qemu_smoke.py`、`.venv/bin/python tests/qemu_runtime.py`。手动入口为 `.venv/bin/python scripts/qemu.py`。默认使用固定 icount 时间；`--clock host` 仅诊断原失败配置。说明与结果在 system 的 README.md、docs/runtime-clock.md、docs/validation.md，提交引用在 [R01 记录](milestones/M01-system.md)。

## 最近检查与下一步

Rust 格式、Clippy、交叉构建及 ELF/反汇编检查通过；主机逻辑测试 16/16。固定 icount 对照 20/20 通过，默认配置另通过 3 次启动与 3 次运行时回归。原时间模式的间歇倒退证据保留，未声称根因已修复。Linear 描述和状态回读通过，仍只有 system 一个 Project。

R01 总验收未完成。下一步可在模拟中加入 GIC/定时中断和可恢复现场；目前的循环仍需主动让出执行权。真实固件、Zero 2 WH BSP、GPIO/UART、电气连接和重复上电另行验收。R02–R06 保持 PLANNED / NOT RUN。

完整计划见 [阶段计划](../docs/roadmap.md)；历史基线见 [R00](milestones/M00-planning.md)，命名见 [ADR-0002](../docs/decisions/0002-casxi-name.md)。恢复任务先核对两个仓库 Git 状态。
