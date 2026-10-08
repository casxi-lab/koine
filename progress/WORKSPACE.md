# 当前工作区

- 更新时间：2026-10-08（America/Los_Angeles）
- 工作根目录：`/Users/erthoaers/Documents/Calculator`
- 协调仓库：`casxi-build`，分支 `docs/microkernel-architecture`
- 实现仓库：`casxi-system`，分支 `docs/microkernel-architecture`；M02 `16ad592`，M03 `8772c00da2da6c8398d1d9cc45671d7f3ba02862`
- 当前项目：[casxi · System](projects/system.md)，IN PROGRESS；M00–M03 的限定成果已完成。M01 为 QUALIFIED，原宿主时间计数倒退 FAILED / 根因待查保留；M02/M03 为 PASS（仅主机与固定 icount 模拟）。
- 整体路线图：[R01 系统裸机基础](milestones/M01-system.md)，IN PROGRESS；M04 Pi 5 及 M05–M07 均 PLANNED / NOT RUN。

## 已确认与当前边界

代号 casxi，主标志 CASΞ，小图标 CΞ。Rust + Raspberry Pi 5 + 自研裸机系统/CAS，各子项目独立 Git，跨项目源码消费时才引入 submodule，测试随所属库。只有 build/system 两个本地仓库，无远程、其他空库或 submodule，未写 microSD。

当前 QEMU virt/Cortex-A53/单核是通用 ARM64 模拟，不是 Pi 5。默认 RAM 128MiB、固定 icount；M03 新入口为 0x40200000，给实际设备树留 2MiB。MMU 与 GICv2/定时 IRQ 已启用，cache 和 FP/SIMD 关闭。已有所有权页/堆分配、FDT/保留区、RO/NX/guard/TLBI；无 EL0 应用、抢占调度或 SVC。高地址专项只增加一个映射探针，不放大默认分配池。

55 项 Rust 主机、12 项 ELF 校验测试 PASS；相同 ELF 的启动、运行时、IRQ 各 3/3，内存 5/5（标准三次、高 PA、保留区）。最终 ELF SHA-256：`60af0771e984aebf9beb5de7daaefd7f3a2ac63c6d8c5892afe5b2ce861d9c7a`。完整证据、失败修复和限定项见 system `docs/validation.md`；本仓权威状态见 [System 项目](projects/system.md)。

[ADR-0004](../docs/decisions/0004-raspberry-pi-5-platform.md) 的 Pi 5 RAM SKU、到手状态、供电/散热与调试线缆仍待确认；不能沿用旧 Zero 2 WH 的准备状态。硬件、缓存开启、SMP 与真实 EL0/应用均 NOT RUN。

[ADR-0005](../docs/decisions/0005-rust-microkernel.md) 已采纳自研 Rust 微内核；[保护域/IPC/恢复设计](../docs/microkernel-architecture.md) 与 M05/M06 实施约束已落盘，新增机制仍未实现。两仓本次仅文档，system 约束提交 `7c98d7af5a3442e3dbb86b288d704491e5a90dfc`；M02/M03 实现提交和 ELF 证据不变。

[CAP-01–22](../docs/product-goals.md) 和 [应用平台设计](../docs/application-platform.md) 保持：Python 支持与本机形式化编译/运行/检查均为必需交付，具体引擎/预算需真实样例验证；基础内存通过不代表应用或稳定 ABI 已完成。

## 复现

在 system 根目录用本仓 `.venv`；首次创建方式 `python3 -m venv .venv`。运行 `./scripts/cargo.sh test --locked --offline --lib`、`./scripts/build.sh`，再用 `.venv/bin/python` 执行 `tests/test_elf.py`、`tests/qemu_smoke.py`、`tests/qemu_runtime.py`、`tests/qemu_irq.py`、`tests/qemu_memory.py`。手动入口 `scripts/qemu.py`；`?/@/^` 查询/测试，`!/%/$` 故意触发致命诊断。`--clock host` 仍只用于原失败模式诊断。

## 下一步

按 [底层计划](../docs/system-implementation-plan.md) 先做 M05-0 对象/生命周期契约、诊断/持久资源，再做 M05-A 的 EL0/独立栈/地址空间模拟；RT-00/01 真实引擎依赖审计可并行。M04 需另确认 Pi 5 硬件条件，临时 EL1 BSP 探测与 M06 EL0 驱动迁移分别验收。本次完成架构设计，未开始这些实现。

Linear 沿用 [casxi Initiative](https://linear.app/erthoaers/initiative/casxi-de535d74cc4a) 和 [casxi · System](https://linear.app/erthoaers/project/casxi-system-97b5b1a1f168)；Milestone 各属 Project。同步回读记录见 [管理记录](linear.md)。恢复任务先核对两个仓库的分支、Git 状态与上述提交。
