# 当前工作区

- 更新时间：2026-10-08（America/Los_Angeles）
- 根目录：`/Users/erthoaers/Documents/Calculator`
- 协调仓库 `casxi-build`，分支 `docs/component-repository-standards`
- 实现仓库 `casxi-system`，分支 `feat/user-address-spaces`，HEAD `c0201b091b815df340282b0a48120ef7d19290f6`
- [System 项目](projects/system.md) IN PROGRESS；M05-0/A/B/C COMPLETE / PASS，均限各自已验证的主机与单核 QEMU 范围。
- M05 整体 IN PROGRESS；E IN PROGRESS，Thread capability / 标量 ABI 子项 PASS；D/F/G、M04/M06/M07 仍 NOT RUN。[R01](milestones/M01-system.md) 保持 IN PROGRESS / QUALIFIED，Pi 5 真机基础尚未验收。

## 当前实现与验收

单 Cargo package，按 `src/` 功能目录组织；先 QEMU virt/Cortex-A76/单核，再适配 Pi 5。已有 MMU/WBWA cache、GICv2/定时 IRQ、FDT、显式页/堆 API、持久对象池与有界诊断。真实 EL0 Process/Thread 绑定动态页表、ASID、私有数据及用户/内核栈；每域 88 页，最多四域。完整 GPR/TLS/FP/SIMD 上下文支持暂停/恢复。IRQ/SVC 只访问复制状态，硬件返回永久根/启动栈后才修改所属资源。

调度已支持抢占轮转、睡眠/唤醒、三类优先级、周期 CPU 预算、父子额度与超用债务，以及退出观察和 join。新增持久逐进程 Thread capability 表与 `svc #0` 标量 ABI v0，调用者由实际分派域确定，支持查询、同空间受限派生、关闭、跨空间派生链撤销和终止。强引用及关闭祖先记录阻止对象提前回收；退出/故障/强杀时显式关闭本地表，自我终止不恢复用户执行。代码入口仍为固定链接、每进程单线程负载；没有 IPC 或一般应用装载。

完整回归 Rust326、Python216、同一 ELF 的 QEMU40 次启动 PASS。capability 专项 3 次启动 × 2 轮，162次标量调用（84次预期拒绝）、1092次实际抢占；48对进程/线程回收，与 `} { ] [ > + &` 交错合计552对，free_before=free_after=131346432，权限表/派生节点/持有引用归零。完整收据 `artifacts/capability-validation/20261009T011144Z/summary.json`，专项 `artifacts/qemu-capabilities/20261009T011217.101342Z-40639/summary.json`；身份、计数、审计和边界见[项目记录](projects/system.md)。

工具链/编辑器/符号工具在 `980e85c` 提交；当前 system 修改已提交。测试环境为 stable 配置选择的 Rust1.99.0、QEMU11.1.2、仓库 venv Python3.14.8。旧轮转夹具对短 SVC/复制使用受控的定时器输出屏蔽分派；四域及新 capability 夹具保持正常定时 IRQ。采样进展和预算账目不构成硬实时或 Pi 5 性能保证。

## 复现与下一步

system 使用本仓 `.venv`；执行 README 的格式、主机测试、构建和十二组 QEMU 测试。新增 `.venv/bin/python tests/qemu_capabilities.py` 与 `tests/test_capabilities_protocol.py`；原有十一组独立回归。

下一步继续 **M05-E endpoint / reply / notification 与有界 IPC**：将消息等待、回复、超时/取消/死亡清理接入现有授权表和调度器，再验证 capability 消息转授、共享缓冲及同步预算转借/优先级传播。当前只有 Thread 类型 capability；映射/IRQ/DMA 撤权排空、每主体保留节点额度和控制表预留未实现。E 不关闭；之后推进 D/F/G。RT-00/01 尚未开始，M04 仍待 Pi 5 RAM、供电/散热和调试条件确认。

[Embassy 调研](../docs/research/embassy-runtime.md) 已记录以供 CAS/服务层参考；候选集成 NOT RUN。Python 与本机形式化编译/运行/检查仍是必需目标。M01 原宿主时间模式 FAILED/根因待查保留；Zero2WH 准备结论不继承给 Pi 5。只有 build/system 两个本地仓库，无远程、其他空库或 submodule，未写 microSD。本次没有同步 Linear，已有记录见[管理记录](linear.md)。
