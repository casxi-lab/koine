# 当前工作区

- 更新时间：2026-10-08（America/Los_Angeles）
- 根目录：`/Users/erthoaers/Documents/Calculator`
- 协调仓库 `casxi-build`，分支 `docs/component-repository-standards`
- 实现仓库 `casxi-system`，分支 `feat/user-address-spaces`，HEAD `b66b9d15a3d616ce7d5db393fb03a304e1110b6b`
- [System 项目](projects/system.md) IN PROGRESS；M05-0、M05-A 已完成各自限定的主机/QEMU 验收 / PASS。
- M05-C/B/E/D/F/G、M04/M06/M07 仍 NOT RUN；[R01](milestones/M01-system.md) 保持 IN PROGRESS，Pi 5 真机基础尚未验收。

## 当前实现与验收

单 Cargo package，按 `src/` 功能目录组织；先 QEMU virt/Cortex-A76/单核，再适配 Pi 5。已有 MMU、WBWA cache、GICv2/定时 IRQ、FDT、显式页/堆 API、持久对象池与有界诊断。`src/execution/` 将实际 EL0 Process/Thread 绑定到动态页表、ASID、私有数据与用户/内核栈；同一主循环资源所有者保留对象池、页池和 ASID 池，IRQ/SVC 只读写复制的活动上下文。

`+` 命令每轮创建、运行、销毁 22 对对象，最多两个域共存。每域按 88 页计账；用户异常或正常退出先恢复永久根/启动栈，再释放 CPU 引用。销毁清除描述符、完成 ASID TLBI、清零并归还 backing，最后回收对象。创建失败、配额、外部引用、失效句柄与 TLBI 失败重试均有验证；活跃执行期间拒绝创建/销毁。

完整回归：Rust 132、Python 74、同一 ELF 的 QEMU 22 次启动 PASS。用户态专项 6 轮共 132 次 EL0 执行/创建/销毁、858 次 SVC、54 次受控故障、30 次创建失败回滚。每轮空闲内存恢复 131534848 字节，剩余分配/域/ASID 为 0，对象恢复 root 1/1；交错 `&` 检查确认共享池的累计创建/回收计数持续推进。

收据位于 system `artifacts/lifecycle-validation/20261008T222507Z/summary.json`；专项 `artifacts/qemu-userspace/20261008T222526.901528Z-90929/summary.json`。ELF SHA256 `d9db73d44298882d0fc7d1ccaa129601f1521eddbd896208c80432c7867cdcd2`，build-id `01b3be38a176740690d518469e9781891d8443d4`。实现说明见 system `docs/userspace.md`、`docs/testing.md`；完整范围见 [项目记录](projects/system.md)。生成物本机保存、Git 忽略。

负载仍是固定链接测试代码，没有抢占调度、完整 FP/TLS 切换、通用 EL0 装载器、capability/IPC 或稳定应用 ABI。guard 依赖有效 SP，不代表紧急栈/溢出恢复。Pi 5、实际缓存/DMA/SMP 与应用运行时未验收。原有工具链、编辑器与符号工具未提交修改完整保留，测试使用当前工作区 Rust 1.99.0 和仓库 Python venv。

## 复现与下一步

system 使用本仓 `.venv`；运行 README 的格式、主机测试、构建和六组 QEMU 测试。生命周期专项为 `.venv/bin/python tests/qemu_userspace.py`，协议反例为 `tests/test_userspace_protocol.py`。测试报告包含 ELF、探针/管理器源文件哈希和原始输出。

下一步为 M05-C 完整上下文：建立可暂停/恢复的 GPR、SP、ELR/SPSR、TLS、地址空间保存接口，验证交错不串扰；用户 FP 启用前保存全部向量及 FPCR/FPSR。之后推进 M05-B 抢占调度。当前终止线程不能重新执行，后续暂停/恢复必须单独建模。RT-00/01 尚未开始；M04 仍待 Pi 5 RAM、供电/散热和调试条件确认。Python 与本机形式化编译、运行、检查保持必需目标。

M01 原宿主时间模式 FAILED / 根因待查保留。Zero 2 WH 硬件准备结论不继承给 Pi 5。只有 build/system 两个本地仓库，无远程、其他空库或 submodule，未写 microSD。本次没有同步 Linear；既有链接和此前回读保留在 [管理记录](linear.md)。
