# 当前工作区

- 更新时间：2026-10-08（America/Los_Angeles）
- 根目录：`/Users/erthoaers/Documents/Calculator`
- 协调仓库 `casxi-build`，分支 `docs/m05-0-checkpoint`
- 实现仓库 `casxi-system`，分支 `feat/m05-0-foundations`，HEAD `2b888ea2cd8b1324c503ba68a82b1d9f7541ae15`
- [System 项目](projects/system.md) IN PROGRESS；M00–M03 保留既有限定成果，M05-0 COMPLETE / PASS。M05 整体 IN PROGRESS，A/C/B/E/D/F/G、M04/M06/M07 仍 NOT RUN。
- [R01](milestones/M01-system.md) 保持 IN PROGRESS，Pi 5 真机基础总验收尚未完成。

## 当前实现与证据

自研 Rust/AArch64 微内核，先 QEMU virt/Cortex-A53/单核，再 Raspberry Pi 5。MMU/GICv2/定时 IRQ 已启用，cache/FP关闭；有 FDT、显式页/堆 API、RO/NX/guard/TLBI，以及 M05-0 的持久固定对象池、内部权限/等待/生命周期、build-id/离线符号化和有界帧指针诊断。

对象池跨事件循环与真实 IRQ 保留 root 元数据；创建失败不发布，普通槽耗尽后可回收。Process/Thread 仍是内部记录，没有 EL0 指令流、独立线程栈或调度器；Mapping/CPU/DMA 引用只记录后端义务。故障诊断依赖有效SP与足够栈空间，坏FP测试不代表实际栈溢出恢复。

最终 Rust92、Python31、QEMU19次启动全部 PASS；强制重新链接哈希一致。ELF SHA256 `aa16ab880805e2e5edac4343bcaacfc24037f4b673b439f467559aa437db3af0`，build-id `4434df223d8af028cfd233b6679ae0b94d440b1a`。收据归 system `artifacts/m05-0-final/summary.json`，说明 `docs/m05-foundations.md` / `docs/validation.md`；详见 [项目记录](projects/system.md)。生成物本机保存、Git忽略。

M01 为 QUALIFIED；原宿主时间计数倒退 FAILED / 根因待查仍保留。当前 QEMU不是 Pi 5模拟器，固定icount不是性能或SMP竞态证据。Pi 5 RAM SKU、到手状态、供电/散热与调试条件仍 UNKNOWN，不继承旧 Zero 2 WH准备结论。

## 复现与下一步

system 使用本仓 `.venv`（Python3.11+）；运行 README 中的格式、主机测试、构建及5组QEMU测试。新增 `tests/test_symbolize.py`、`tests/test_diagnostics_protocol.py` 和 `tests/qemu_foundations.py`。控制台 `&` 对象池、`*` 正常回溯；`~/=` 为坏FP/panic致命探针，既有命令保留。

下一步按 [实施计划](../docs/system-implementation-plan.md) 做 M05-A：EL0/SVC、安全usercopy、独立内核栈、私有映射/cache/ASID/TLBI。RT-00/01可并行但尚未开始；M04待硬件条件确认。Python与本机形式化编译、运行、检查均为必需目标，应用ABI尚未稳定。

只有 build/system 两个本地仓库，无远程、其他空库或submodule，未写microSD。设计以 [ADR-0005](../docs/decisions/0005-rust-microkernel.md) 与 [微内核架构](../docs/microkernel-architecture.md) 为准。Linear沿用 [casxi Initiative](https://linear.app/erthoaers/initiative/casxi-de535d74cc4a) 和 [casxi · System](https://linear.app/erthoaers/project/casxi-system-97b5b1a1f168)，摘要回读见 [管理记录](linear.md)。恢复先核对两仓 Git 状态及当前提交。
