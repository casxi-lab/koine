# 当前工作区

- 更新时间：2026-10-08（America/Los_Angeles）
- 根目录：`/Users/erthoaers/Documents/Calculator`
- 协调仓库 `casxi-build`，分支 `docs/component-repository-standards`
- 实现仓库 `casxi-system`，分支 `feat/user-address-spaces`，HEAD `381b742c22c85637a3ae44417c45428c07cdfb7d`
- [System 项目](projects/system.md) IN PROGRESS；M05-0 保留限定完成结果，M05-A 已完成固定双域隔离切片 / PASS，整体仍 IN PROGRESS。
- M05-C/B/E/D/F/G、M04/M06/M07 仍 NOT RUN；[R01](milestones/M01-system.md) 保持 IN PROGRESS，Pi 5 真机基础尚未验收。

## 当前实现与验收

单 Cargo package，按 `src/` 功能目录组织；先 QEMU virt/Cortex-A76/单核，再适配 Pi 5。已有 MMU、WBWA cache、GICv2/定时 IRQ、FDT、显式页/堆 API、内部对象池与有界诊断。`+` 命令运行两个真实 EL0 测试域，具有独立 TTBR0/ASID、同 VA 不同 PA、私有用户栈和带 guard 的 16 KiB 内核栈。SVC 复制最多 64 字节；用户异常仅结束本次调用，控制域与另一个域继续工作。

本次完整回归：Rust 114、Python 56、QEMU 22 次启动 PASS。用户态专项包含 6 轮、132 次 EL0 执行、858 次 SVC 与 54 次故障；检查精确 PC、地址、异常类别和权限原因。ASID 耗尽/复用、VA 撤销/重映射、静态页表槽重置与数据清零通过。入口 cache 仍关闭，冷启动后开启；QEMU 不建立 Pi 5 缓存一致性或性能结论。

实现说明见 system `docs/userspace.md`、`docs/testing.md`；收据 `artifacts/userspace-validation/20261008T210652Z/summary.json`，用户态专项 `artifacts/qemu-userspace/20261008T210709.693465Z-77372/summary.json`。ELF SHA256 `ebb988ca69b8b9c7ec4aaeec2757435a0887ada2d40a6d4bfb97702d8ba80114`，build-id `776c889a7ce4efb72578b071c9cd1ff0ffcb15e2`。完整边界见 [项目记录](projects/system.md)。生成物本机保存、Git 忽略。

固定域尚未绑定 Process/Thread 生命周期，backing 为预留静态内存，没有将物理页归还分配器；无调度器、完整 FP/TLS 切换、EL0 装载器、capability/IPC 或稳定应用 ABI。guard 测试需要有效 SP，不代表栈溢出恢复。原有工具链、编辑器与符号工具未提交修改完整保留，测试使用当前工作区和 Rust 1.99.0。

## 复现与下一步

system 使用本仓 `.venv`；运行 README 的格式、主机测试、构建和六组 QEMU 测试。用户态专项为 `.venv/bin/python tests/qemu_userspace.py`，协议反例测试为 `tests/test_userspace_protocol.py`。现有控制台诊断保留。

下一步继续 M05-A：让真实 Process/Thread 句柄持有地址空间、ASID 和独立栈，接入页分配器并验证创建失败回滚、配额和销毁回收；之后依次推进 M05-C 完整上下文、M05-B 抢占调度。RT-00/01 尚未开始；M04 仍待 Pi 5 RAM、供电/散热和调试条件确认。Python 与本机形式化编译、运行、检查保持必需目标。

M01 原宿主时间模式 FAILED / 根因待查保留。历史 Zero 2 WH 的硬件准备结论不继承给 Pi 5。只有 build/system 两个本地仓库，无远程、其他空库或 submodule，未写 microSD。本次没有同步 Linear；现有链接和此前回读保留在 [管理记录](linear.md)。
