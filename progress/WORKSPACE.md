# 当前工作区

- 更新时间：2026-10-08（America/Los_Angeles）
- 根目录：`/Users/erthoaers/Documents/Calculator`
- 协调仓库 `casxi-build`，分支 `docs/component-repository-standards`
- 实现仓库 `casxi-system`，分支 `feat/user-address-spaces`，HEAD `5980c1af66ebeb53f5fe9a21df1bf70bd7d8085e`
- [System 项目](projects/system.md) IN PROGRESS；M05-0/A/C 已完成各自限定的主机/QEMU 验收 / PASS。
- M05-B IN PROGRESS：抢占轮转/等待与优先级/周期预算子项 PASS；E/D/F/G、M04/M06/M07 仍 NOT RUN。[R01](milestones/M01-system.md) 保持 IN PROGRESS，Pi 5 真机基础尚未验收。

## 当前实现与验收

单 Cargo package，按 `src/` 功能目录组织；先 QEMU virt/Cortex-A76/单核，再适配 Pi 5。已有 MMU/WBWA cache、GICv2/定时 IRQ、FDT、显式页/堆 API、持久对象池与有界诊断。真实 EL0 Process/Thread 绑定动态页表、ASID、私有数据及用户/内核栈；每域 88 页。完整 GPR/TLS/FP/SIMD 上下文支持暂停/恢复。IRQ/SVC 只访问复制状态，实际硬件返回永久根/启动栈后才释放 CPU 所有权。

`[` 保留抢占轮转、睡眠/唤醒与强制终止。新增 `]` 接入 `BudgetScheduler`：Control/Interactive/Background 三类优先级、类内轮转、独立类配额和线程准入、统一周期补充、预算耗尽停调与超用债务。短 SVC/复制保持绝对截止时间；yield/sleep 不清除消耗，删除线程不清除所属类的消耗/债务。固定诊断采用 100ms 虚拟周期、CNTFRQ/128 量子、20/50/20% 类上限及名义 10% 内核余量；不是产品性能承诺。

完整回归 Rust221、Python144、同一 ELF 的 QEMU31 次启动 PASS。预算专项 6 轮创建/回收 72 对对象，684 次抢占，118446 次系统调用（含 35394 次复制和 6708 次 yield），控制/后台分别分派 66/216 次，线程周期补充 120 次、耗尽停调观测 180 次。每轮与 `[ > + &` 合计 55 对；free_before=free_after=131457024，分配/域/ASID 为0，root对象1/1。收据 `artifacts/budget-validation/20261008T235231Z/summary.json`，专项 `artifacts/qemu-budget/20261008T235250.829544Z-25019/summary.json`；完整身份和边界见[项目记录](projects/system.md)。

工具链/编辑器/符号工具修改已在 `980e85c` 提交。当前实现与全部修改均已提交；测试环境为 stable 配置选择的 Rust1.99.0、QEMU11.1.2、仓库 venv Python3.14.7。预算账目包含分派准备、EL0、SVC/IRQ 与返回，后续夹具检查不计入；债务不能证明硬实时延迟。当前仍是双域固定负载，不是一般应用平台或按父子主体认证的额度分配。实际缓存/DMA/SMP、Pi 5 与应用运行时未验收。

## 复现与下一步

system 使用本仓 `.venv`；执行 README 的格式、主机测试、构建和九组 QEMU 测试。新增 `.venv/bin/python tests/qemu_budget.py`，协议反例 `tests/test_budget_protocol.py`；既有八组保持独立回归。

下一步继续 **M05-B join/退出观察与等待、终止竞争**，再补齐多高优先级工作域同时满载的联合验收与一般准入前的父子预算限制。当前两域预算子项不关闭整个 B；同步预算转借/优先级传播归 E，之后推进 D/F/G。RT-00/01 尚未开始；M04 仍待 Pi5 RAM、供电/散热和调试条件确认。

[Embassy 调研](../docs/research/embassy-runtime.md) 已记录以供 CAS/服务层参考；候选集成 NOT RUN。Python 与本机形式化编译/运行/检查仍是必需目标。M01 原宿主时间模式 FAILED/根因待查保留；Zero2WH 准备结论不继承给 Pi5。只有 build/system 两个本地仓库，无远程、其他空库或 submodule，未写 microSD。本次没有同步 Linear，已有记录见[管理记录](linear.md)。
