# 当前工作区

- 更新时间：2026-10-08（America/Los_Angeles）
- 根目录：`/Users/erthoaers/Documents/Calculator`
- 协调仓库 `casxi-build`，分支 `docs/component-repository-standards`
- 实现仓库 `casxi-system`，分支 `feat/user-address-spaces`，HEAD `1d278556107e19de72df9779cf1f56d01403533f`
- [System 项目](projects/system.md) IN PROGRESS；M05-0/A/C 已完成各自限定的主机/QEMU 验收 / PASS。
- M05-B IN PROGRESS：首个抢占轮转/等待切片 PASS；E/D/F/G、M04/M06/M07 仍 NOT RUN。[R01](milestones/M01-system.md) 保持 IN PROGRESS，Pi 5 真机基础尚未验收。

## 当前实现与验收

单 Cargo package，按 `src/` 功能目录组织；先 QEMU virt/Cortex-A76/单核，再适配 Pi 5。已有 MMU/WBWA cache、GICv2/定时 IRQ、FDT、显式页/堆 API、持久对象池与有界诊断。真实 EL0 Process/Thread 绑定动态页表、ASID、私有数据及用户/内核栈；每域 88 页。完整 GPR/TLS/FP/SIMD 上下文支持暂停/恢复。IRQ/SVC 只访问复制状态，实际硬件返回永久根/启动栈后才释放 CPU 所有权。

`src/scheduler/` 新增固定容量轮转策略、绝对时间片、睡眠截止时间、终态与分派计量。`[` 将策略连接到真实 EL0 定时抢占：非协作忙循环可在任意用户 PC 暂停，连续短 SVC 和最大 64 字节复制不刷新时间片，到期在有界系统调用返回点切换；支持睡眠/唤醒、WFI 空闲、正常退出和强制终止阻塞线程。`>`、`+`、`&` 保留上下文、隔离与共享对象池回归。

完整回归 Rust184、Python121、同一 ELF 的 QEMU28 次启动 PASS。调度专项 6 轮：60 对对象创建/回收、114 次抢占、22764 次系统调用（含 7200 次复制）、18 次睡眠、12 次唤醒、12 次正常退出、48 次强制终止（含 6 次阻塞终止）。每轮 free_before=free_after=131485696，分配/域/ASID 为0，root对象1/1。收据 `artifacts/scheduler-validation/20261008T232452Z/summary.json`，专项 `artifacts/qemu-scheduler/20261008T232510.198483Z-16996/summary.json`；源码/ELF 身份与边界见[项目记录](projects/system.md)。

原有工具链、编辑器与符号工具未提交修改逐项保留；测试使用当前工作区 Rust1.99.0、QEMU11.1.2、仓库 venv Python3.14.7。当前是真实抢占轮转机制，但入口仍是最多双域的固定链接诊断负载，不是通用应用平台。尚无优先级、周期 CPU 预算/准入、控制与后台预留、join、通用装载、capability/IPC 或稳定 ABI。分派计量包含内核开销；固定 icount 不证明硬件时延、真实缓存/DMA/SMP 或 Pi 5 性能。

## 复现与下一步

system 使用本仓 `.venv`；执行 README 的格式、主机测试、构建和八组 QEMU 测试。新增 `.venv/bin/python tests/qemu_scheduler.py`，协议反例 `tests/test_scheduler_protocol.py`；context/userspace 继续独立回归。

下一步继续 **M05-B 优先级、周期 CPU 预算/准入、控制与后台预留、join 与计量边界**，验证过载下控制响应、后台进展及等待/终止竞争。当前切片不关闭整个 B；之后推进 E/D/F/G。RT-00/01 尚未开始；M04 仍待 Pi5 RAM、供电/散热和调试条件确认。

[Embassy 调研](../docs/research/embassy-runtime.md) 已记录以供 CAS/服务层参考；候选集成 NOT RUN。Python 与本机形式化编译/运行/检查仍是必需目标。M01 原宿主时间模式 FAILED/根因待查保留；Zero2WH 准备结论不继承给 Pi5。只有 build/system 两个本地仓库，无远程、其他空库或 submodule，未写 microSD。本次没有同步 Linear，已有记录见[管理记录](linear.md)。
