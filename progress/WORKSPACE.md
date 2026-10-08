# 当前工作区

- 更新时间：2026-10-08（America/Los_Angeles）
- 工作根目录：`/Users/erthoaers/Documents/Calculator`
- 协调仓库：`casxi-build`，分支 `docs/python-venv`
- 实现仓库：`casxi-system`，分支 `build/python-venv`
- 当前阶段：[M01 系统裸机基础](milestones/M01-system.md)，IN PROGRESS
- 验证范围：首步交叉构建、ELF 检查与 QEMU 模拟 PASS；Zero 2 WH 真机 NOT RUN。

## 已确认

代号 `casxi`，主标志 `CASΞ`，小图标 `CΞ`。Rust + Raspberry Pi Zero 2 WH + 自研裸机系统 + 自研 CAS；各子项目独立 Git，实际跨项目引用使用 submodule，测试随所属项目。

用户已备齐开发板、microSD 与 3.3V USB 串口适配器，并要求先模拟验证。本次已建立 system 的 QEMU virt / Cortex-A53 单核启动、串口回显与受控异常基线。

只有 build/system 两个本地仓库；其他仓库见 [仓库地图](../docs/repository-map.md)。没有远程或 submodule，未写入 microSD。

[casxi Initiative](https://linear.app/erthoaers/initiative/casxi-de535d74cc4a) 已为 Active；首个 [casxi-system Project](https://linear.app/erthoaers/project/casxi-system-97b5b1a1f168) 为 In Progress。其他 Project 等对应工作开始后建立，详见 [Linear 对应记录](linear.md)。

## 复现入口

在 `casxi-system` 根目录首次用 `python3 -m venv .venv` 创建 Python 环境，再运行 `./scripts/build.sh` 和 `.venv/bin/python tests/qemu_smoke.py`；手动模拟入口为 `.venv/bin/python scripts/qemu.py`。说明与原始结果在 system 的 README.md、docs/qemu-bring-up.md、docs/validation.md，提交引用在 [M01 记录](milestones/M01-system.md)。

## 最近检查与下一步

Rust 格式、Clippy、交叉构建及 ELF/反汇编检查通过。QEMU 11.1.2 连续 3 次独立启动通过串口和受控异常测试，钩子 14 项检查通过；Linear 回读确认只有 system 一个 Project。

M01 总验收未完成。先审阅并复现模拟基线，再逐步推进计时/运行时或 Zero 2 WH BSP；真实固件、GPIO、UART、电气连接和重复上电另行验收。M02–M06 保持 PLANNED / NOT RUN。

完整计划见 [阶段计划](../docs/roadmap.md)；历史基线见 [M00](milestones/M00-planning.md)，命名见 [ADR-0002](../docs/decisions/0002-casxi-name.md)。恢复任务先核对两个仓库 Git 状态。
