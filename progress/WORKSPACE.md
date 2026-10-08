# 当前工作区

- 更新时间：2026-10-08（America/Los_Angeles）
- 根目录：`/Users/erthoaers/Documents/Calculator`
- 协调仓库 `casxi-build`，分支 `docs/component-repository-standards`
- 实现仓库 `casxi-system`，分支 `feat/user-address-spaces`，HEAD `f748e3f8c82be3414a87671005d276d7a05ce0cc`
- [System 项目](projects/system.md) IN PROGRESS；M05-0/A/C 已完成各自限定的主机/QEMU 验收 / PASS。
- M05-B/E/D/F/G、M04/M06/M07 仍 NOT RUN；[R01](milestones/M01-system.md) 保持 IN PROGRESS，Pi 5 真机基础尚未验收。

## 当前实现与验收

单 Cargo package，按 `src/` 功能目录组织；先 QEMU virt/Cortex-A76/单核，再适配 Pi 5。已有 MMU/WBWA cache、GICv2/定时 IRQ、FDT、显式页/堆 API、持久对象池与有界诊断。真实 EL0 Process/Thread 绑定动态页表、ASID、私有数据及用户/内核栈；每域 88 页。IRQ/SVC 只访问复制状态，实际硬件返回永久根/启动栈后才释放 CPU 所有权。

`>` 实现完整 GPR/SP/PC/PSTATE、TLS、q0–q31/FPCR/FPSR 的暂停/恢复，两个域在 SVC 与定时 IRQ 间交错；暂停回到 Ready，终态不能重启。额外覆盖零状态复用、暂停销毁、FP 禁止和非法用户 SP。`+` 保留隔离/usercopy/动态资源生命周期回归，`&` 共享池计数继续推进。内核 softfloat/default FP trap 保持，FP 仅显式授权给保存完整状态的域。

完整回归 Rust152、Python98、同一 ELF 的 QEMU25 次启动 PASS。上下文专项 6 轮：30 对对象创建/回收、30 次成功 SVC 暂停、18 次定时 IRQ 暂停、12 次正常退出、12 次包含故障、6 次暂停销毁。每轮 free_before=free_after=131510272，分配/域/ASID 为0，root对象1/1。收据 `artifacts/context-validation/20261008T225937Z/summary.json`，专项 `artifacts/qemu-context/20261008T225954.692100Z-553/summary.json`；源码/ELF身份与边界见[项目记录](projects/system.md)。

原有工具链、编辑器与符号工具未提交修改逐项保留；测试使用当前工作区 Rust1.99.0、QEMU11.1.2、仓库 venv Python3.14.7。固定双域控制器还不是调度器；无优先级/CPU预算、通用装载、capability/IPC 或稳定应用 ABI。实际缓存/DMA/SMP、坏 EL1 SP/紧急栈、Pi5 与应用运行时未验收。

## 复现与下一步

system 使用本仓 `.venv`；执行 README 的格式、主机测试、构建和七组 QEMU 测试。新增 `.venv/bin/python tests/qemu_context.py`，协议反例 `tests/test_context_protocol.py`；`qemu_userspace.py` 保留独立隔离回归。

下一步 **M05-B 单核抢占调度与生命周期**：runnable queue、优先级/预算周期、轮转、等待/唤醒、退出/join/终止与计量；验证非协作计算、短 syscall 洪泛和有界复制下的控制响应与后台进展。当前机制只验证受信固定控制器的保存/恢复，不宣称调度公平性。之后推进 E/D/F/G。RT-00/01 尚未开始；M04 仍待 Pi5 RAM、供电/散热和调试条件确认。

[Embassy 调研](../docs/research/embassy-runtime.md) 已记录以供 CAS/服务层参考；候选集成 NOT RUN。Python 与本机形式化编译/运行/检查仍是必需目标。M01 原宿主时间模式 FAILED/根因待查保留；Zero2WH 准备结论不继承给 Pi5。只有 build/system 两个本地仓库，无远程、其他空库或 submodule，未写 microSD。本次没有同步 Linear，已有记录见[管理记录](linear.md)。
