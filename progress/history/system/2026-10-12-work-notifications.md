# 跨核工作通知与空闲唤醒

日期：2026-10-12（America/Los_Angeles）。system 本地提交 `94e43bf5a7e50a09a8982d5db2ccd2ade2e73813`，分支 `feat/runtime-foundations`。M08/T02 的固定域工作通知子范围 PASS；完整任务保持 IN PROGRESS / QUALIFIED。未合并、推送或同步 Linear。

## 支持范围

SGI 0 在有限启动交换全部 EOI 后进入工作通知阶段。共享事务先提交可运行状态，发送方再发布目标核的合并标记并发中断。目标前台在扫描前清标记；事务 Busy 会重新登记；IRQ 只报告观察，不消费标记。空闲路径在检查标记至 WFI 期间屏蔽本核 IRQ 处理，GIC 中断仍使能，避免检查后、睡眠前把唤醒消耗掉。

目标 EL0 收到工作通知时保留原时间片截止；只有真实定时计数增加才算定时抢占。通知不代表停止，不释放预算、页表或栈。多核矩阵要求出现通知增加而定时计数未增加的空闲返回区间；这是观察范围，不是延迟或排除 WFI 自发返回的证明。单核固定负载可一直有工作，允许没有 WFI。

## 验证

- Rust 903 PASS / 6 忽略，Python 606 PASS；host/新目标 lint、格式、325 个本地文档链接与空白检查通过。
- 31 次 QEMU 启动 PASS：新工作通知的 1/2/4 核 × 两种 TCG × 三轮，共 18 次；既有 SMP 启动/失败保留 12 次；缓存单核 CRT 一次、两个周期。
- 三个新增主机检查覆盖发布/扫描次序、Busy 重试与合并、四个并发生产者的 4,096 项持久工作。它们不等于物理弱内存证明。
- 117 项静态状态、150 个 unsafe/汇编文件、743 处词法清单通过；语义准入边界仍须逐项审查，parallel_admission=DENIED。
- 限定栈复核 QUALIFIED：次核 7,872/12,080、异常 5,280/9,104（向量另计 304）、主入口 56,608/61,056 字节。整体最坏界 NOT_PROVEN。

聚合 `artifacts/wake-validation/20261012T090706.348463Z/summary.json`，SHA-256 `ec4bbb6b3e76cc5e0de6af11b6f434a3b3914e39a9c3f68414d714bb85250aee`。相邻 acceptance 绑定 864 个提交文件并核对干净工作区，SHA-256 `190ac176a4cf0754d08d745743b6e6639942aaa86edd36aceea6da05964c877c`。

新矩阵 `artifacts/qemu-parallel/20261012T085622.258919Z/summary.json`；既有 SMP `artifacts/qemu-kernel-smp/20261012T090543.485729Z/summary.json`；CRT `artifacts/qemu-crt/20261012T090454.679987Z-physical-cached/summary.json`。所有测试保留源码、校验器与制品绑定。

初次矩阵的单核校验错误要求 WFI 次数大于零；负载实际持续可运行。失败保留于 `artifacts/qemu-parallel/20261012T085508.448175Z/summary.json`。修正单核适用条件并加正向用例，多核唤醒要求保持不变。

## 尚未验收

实际并发取消/IPC、控制和后台容量、一般应用调度、失效确认与回收、Pi 5 四核和真实应用性能均开放。新 Pi 5 源绑定镜像只完成构建，硬件 NOT RUN；TFTP 与继电器状态未变，最近上板版本仍是 [固定域分派的 CPU0 回归](2026-10-12-parallel-dispatch.md)。不把早先镜像的硬件通过转移到新镜像。
