# 当前工作区

- 更新时间：2026-10-08（America/Los_Angeles）
- 根目录：`/Users/erthoaers/Documents/Calculator`
- 协调仓库 `casxi-build`，分支 `docs/component-repository-standards`
- 实现仓库 `casxi-system`，分支 `feat/user-address-spaces`，HEAD `0980fb36c3e49d37f599d5eb0c1c5844ddd33e60`
- [System 项目](projects/system.md) IN PROGRESS；M05-0/A/C 已完成各自限定的主机/QEMU 验收 / PASS。
- M05-B IN PROGRESS：抢占轮转/等待、优先级/周期预算、join/退出观察子项 PASS；E/D/F/G、M04/M06/M07 仍 NOT RUN。[R01](milestones/M01-system.md) 保持 IN PROGRESS，Pi 5 真机基础尚未验收。

## 当前实现与验收

单 Cargo package，按 `src/` 功能目录组织；先 QEMU virt/Cortex-A76/单核，再适配 Pi 5。已有 MMU/WBWA cache、GICv2/定时 IRQ、FDT、显式页/堆 API、持久对象池与有界诊断。真实 EL0 Process/Thread 绑定动态页表、ASID、私有数据及用户/内核栈；每域 88 页。完整 GPR/TLS/FP/SIMD 上下文支持暂停/恢复。IRQ/SVC 只访问复制状态，硬件返回永久根/启动栈后才修改所属资源。

`[` 验证抢占轮转、睡眠/唤醒与终止；`]` 验证三类优先级、周期 CPU 预算/准入、独立类额度、耗尽停调和超用债务。新增 `{` 将有界退出记录与真实 EL0 join 接入预算调度：退出、故障、终止原因在对象/页回收后仍可观察，支持超时、取消、关闭记录和终止等待者；旧目标/等待凭据不能作用于复用后的代次。等待保留消耗/债务，外部截止时间可抢占忙循环。仍由受信固定控制器显式发布、回收和消费结果。

完整回归 Rust271、Python169、同一 ELF 的 QEMU34 次启动 PASS。join 专项 3 次启动 × 2 轮，共创建/回收 114 对对象，54 次 join、48 次结果交付、42 次唤醒、30 次实际抢占；超时/取消/关闭记录/等待者放弃各6次。每轮与 `] [ > + &` 合计74对，共444对，free_before=free_after=131428352，记录/等待/分配/域/ASID均归零，root对象1/1。收据 `artifacts/join-validation/20261009T001747Z/summary.json`，专项 `artifacts/qemu-join/20261009T001809.810287Z-32823/summary.json`；完整身份、审计与边界见[项目记录](projects/system.md)。

工具链/编辑器/符号工具已在 `980e85c` 提交。当前 system 修改已提交；测试环境为 stable 配置选择的 Rust1.99.0、QEMU11.1.2、仓库 venv Python3.14.8。短 SVC/复制的安全返回点使用独立、仅用于测试的屏蔽定时器输出分派验证；其他分派保留正常 IRQ。预算账目与模拟结果不构成硬实时或 Pi 5 性能保证。当前最多两个真实域，不是一般应用平台或按父子主体认证的额度分配。

## 复现与下一步

system 使用本仓 `.venv`；执行 README 的格式、主机测试、构建和十组 QEMU 测试。新增 `.venv/bin/python tests/qemu_join.py`，协议反例 `tests/test_join_protocol.py`；既有九组保持独立回归。

下一步继续 **M05-B 多高优先级工作域同时满载的联合验收，以及一般准入前的父子预算限制**。当前固定线程 join 子项不关闭整个 B；同步预算转借/优先级传播归 E，之后推进 D/F/G。RT-00/01 尚未开始；M04 仍待 Pi5 RAM、供电/散热和调试条件确认。

[Embassy 调研](../docs/research/embassy-runtime.md) 已记录以供 CAS/服务层参考；候选集成 NOT RUN。Python 与本机形式化编译/运行/检查仍是必需目标。M01 原宿主时间模式 FAILED/根因待查保留；Zero2WH 准备结论不继承给 Pi5。只有 build/system 两个本地仓库，无远程、其他空库或 submodule，未写 microSD。本次没有同步 Linear，已有记录见[管理记录](linear.md)。
