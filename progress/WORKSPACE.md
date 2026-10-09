# 当前工作区

- 更新时间：2026-10-08（America/Los_Angeles）
- 根目录：`/Users/erthoaers/Documents/Calculator`
- 协调仓库 `casxi-build`，分支 `docs/component-repository-standards`
- 实现仓库 `casxi-system`，分支 `feat/user-address-spaces`，HEAD `0e54094b57b6662202c746d6b6d8d26d852a2881`
- [System 项目](projects/system.md) IN PROGRESS；M05-0/A/B/C COMPLETE / PASS，均限各自已验证的主机与单核 QEMU 范围。
- M05 整体 IN PROGRESS；E/D/F/G、M04/M06/M07 仍 NOT RUN。[R01](milestones/M01-system.md) 保持 IN PROGRESS / QUALIFIED，Pi 5 真机基础尚未验收。

## 当前实现与验收

单 Cargo package，按 `src/` 功能目录组织；先 QEMU virt/Cortex-A76/单核，再适配 Pi 5。已有 MMU/WBWA cache、GICv2/定时 IRQ、FDT、显式页/堆 API、持久对象池与有界诊断。真实 EL0 Process/Thread 绑定动态页表、ASID、私有数据及用户/内核栈；每域 88 页，最多四域。完整 GPR/TLS/FP/SIMD 上下文支持暂停/恢复。IRQ/SVC 只访问复制状态，硬件返回永久根/启动栈后才修改所属资源。

调度已支持抢占轮转、睡眠/唤醒、三类优先级、周期 CPU 预算、超用债务，以及对象回收后的退出观察、join 超时/取消/关闭与等待者终止。新增父子额度绑定真实进程身份，子额度从父级已有预约容量中分配，执行同时扣减线程、全部祖先和所属类账目；进程回收后仍保留消耗，偿还前拒绝释放重建。`}` 用四个同时存活的真实 EL0 域检查控制/交互同类竞争、后台进展、隔离和回收。入口仍由受信固定控制器管理，每进程单线程，尚无公共应用准入或 capability ABI。

完整回归 Rust299、Python195、同一 ELF 的 QEMU37 次启动 PASS。四域专项 3 次启动 × 2 轮，48 对进程/线程和 48 个额度作用域创建并回收，36 个采样周期都有四域及后台进展；与 `{ ] [ > + &` 交错合计504对对象，free_before=free_after=131387392。完整收据 `artifacts/quota-validation/20261009T004159Z/summary.json`，专项 `artifacts/qemu-quota/20261009T004226.725261Z-37205/summary.json`；身份、计数、审计和边界见[项目记录](projects/system.md)。

工具链/编辑器/符号工具在 `980e85c` 提交；当前 system 修改已提交。测试环境为 stable 配置选择的 Rust1.99.0、QEMU11.1.2、仓库 venv Python3.14.8。旧轮转夹具对短 SVC/复制使用受控的定时器输出屏蔽分派；新四域夹具保持正常定时 IRQ。采样进展和预算账目不构成硬实时或 Pi 5 性能保证。

## 复现与下一步

system 使用本仓 `.venv`；执行 README 的格式、主机测试、构建和十一组 QEMU 测试。新增 `.venv/bin/python tests/qemu_quota.py` 与协议反例 `tests/test_quota_protocol.py`；既有十组保持独立回归。

下一步进入 **M05-E capability / IPC / ABI v0**：先实现每进程受权对象表、权限与代次生命周期，再接 endpoint/reply/notification 和有界消息；同步预算转借/优先级传播在现有预算账目上验收。E 尚未开始，之后推进 D/F/G；M05-B 完成不等于整个用户态平台完成。RT-00/01 尚未开始；M04 仍待 Pi 5 RAM、供电/散热和调试条件确认。

[Embassy 调研](../docs/research/embassy-runtime.md) 已记录以供 CAS/服务层参考；候选集成 NOT RUN。Python 与本机形式化编译/运行/检查仍是必需目标。M01 原宿主时间模式 FAILED/根因待查保留；Zero2WH 准备结论不继承给 Pi 5。只有 build/system 两个本地仓库，无远程、其他空库或 submodule，未写 microSD。本次没有同步 Linear，已有记录见[管理记录](linear.md)。
