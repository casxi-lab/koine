---
kind: architecture
projects: [krepi, kosmo]
---

# 微内核架构

本页是索引（[ADR-0058](../decisions/0058-koine-architecture-split.md) 决策 1、2）：内核的目标架构以 krepi 的 `docs/architecture.md` 为准，各节保留原标题，只写指向（`krepi@5448b88:路径#节`，或改写之前的旧版 `koine@ea7f9aa9:docs/architecture/microkernel.md#节`）、相关 ADR 与跨项目的分工。选择依据见 [ADR-0005](../decisions/0005-rust-microkernel.md)。相关 ADR：[ADR-0039](../decisions/0039-kyto-form-families-and-cm5-platform.md)。

## 保护域与职责

见 `krepi@5448b88:docs/architecture.md#protection-domains`。相关 ADR：[ADR-0035](../decisions/0035-krepi-storage-boot-device-trust.md)。

跨项目的分工：

首版允许 supervisor 与进程管理器同进程，文档与作业协调同进程；kosmo 显示服务器内的合成与输入路由同进程，窗口与布局策略模块先与服务器同进程（模块边界按可拆分写），可信标示与全局停止和切换入口由服务器自绘，其余外壳是经外壳特权扩展交互的客户端；显示与输入驱动不并入服务器。

| 域 | 持有的权力与数据 | 故障后果与恢复边界 |
| --- | --- | --- |
| kosmo 外壳 | 启动器、状态区、通知与系统界面的状态；外壳特权扩展的会话（窗口与布局策略模块在显示服务器进程内） | 外壳重启重建界面；文档/作业不依赖外壳 |
| 应用（含 kosmo 的第一方应用） | 编辑/视图状态、应用内焦点与语义命令、显示协议会话中的 surface；区域内的停止控件 | 应用重启重建视图；文档/作业不依赖视图指针。编辑缓冲未提交部分不承诺自动保留 |
| kosmo 显示服务器 | 输入设备服务唯一的持有者，也是显示设备服务的持有者；surface 合成和提交、输入路由与焦点代次、剪贴板中介、可信标示区；窗口与布局策略模块；停止键短按的截获与全局停止和切换入口 | 重启需重建 surface、焦点代次和订阅，客户端按新 epoch 重连；服务器不在时显示设备服务保留最后一帧，krepi 0.6 的门之前另有 krepi 的最小恢复客户端作为显示设备服务的第二持有者，只显示预渲染位图与状态码，不接输入、不做排版；终端调试通道可用于诊断，不能替代产品 GUI 验收 |
| 显示与输入设备服务及驱动（krepi） | 白名单设备资源；显示设备服务（输出枚举、扫描缓冲的分配、原子提交、完成与 vblank 事件）与输入设备服务（规范化事件与设备描述）；保留停止键长按的识别；按控制器故障边界拆域 | 按 [服务恢复](#服务恢复与文件系统) 重启，持有者以新 epoch 重新握手；扫描输出结束与 DMA 完成由驱动给出，缓冲回收按下文的 DMA 规则 |

普通协作取消通过作业服务；超时/强制停止由 kosmo 的显示服务器（全局停止入口由服务器自绘）直接请求 supervisor 的独立控制端点（kosmo 一侧停止请求端口 trait 的形状与由谁发起停止请求由 kosmo 的显示栈设计 ADR 定；supervisor 的控制端点、受限 capability 与执行取消的一方（协作取消为作业服务，强制停止为 supervisor）由 krepi 规定），持有仅能停止其所属会话/作业的受限 capability，不依赖作业服务继续响应。停止键有两条路径（[计划变更](../../plans/krepi-id-migration.md#随-kosmo-显示栈定位的计划变更2026-11-09) 第 3 条）：短按经 kosmo 的显示服务器，取消焦点内的作业；紧急路径不经 kosmo，输入设备服务的配置中登记的保留停止键的长按由 krepi 输入驱动识别、直通 root supervisor，显示服务器无响应时仍有效，长按时长与紧急动作在测量之前由负责人定。

## 内核对象与权限

见 `krepi@5448b88:docs/architecture.md#kernel-objects-and-capabilities`。

## 启动与代码装载

见 `krepi@5448b88:docs/architecture.md#boot-and-the-resident-root`。相关 ADR：[ADR-0007](../decisions/0007-userspace-standard-libraries.md)、[ADR-0034](../decisions/0034-krepi-process-posix-linux-baseline.md)、[ADR-0052](../decisions/0052-krepi-long-term-plan.md)。

## 同步 IPC 与共享数据

见 `krepi@5448b88:docs/architecture.md#ipc-notifications-and-waits`。相关 ADR：[ADR-0021](../decisions/0021-krepi-object-abi-vm-execution.md)。

## 调度与异常

见 `krepi@5448b88:docs/architecture.md#scheduling-and-budgets`。相关 ADR：[ADR-0006](../decisions/0006-required-multicore-parallelism.md)、[ADR-0021](../decisions/0021-krepi-object-abi-vm-execution.md)、[ADR-0034](../decisions/0034-krepi-process-posix-linux-baseline.md)。

## 地址空间与设备

见 `krepi@5448b88:docs/architecture.md#address-spaces-and-vm-objects` 与 `krepi@5448b88:docs/architecture.md#devices-and-dma`。

## 服务恢复与文件系统

见 `krepi@5448b88:docs/architecture.md#storage`。相关 ADR：[ADR-0035](../decisions/0035-krepi-storage-boot-device-trust.md)。

## GUI 与真实运行时

见 `krepi@5448b88:docs/architecture.md#devices-and-dma`。

本节交 `krepi/0.1/V00/T14`（KD-212）处置：它合并之后，按其关闭记录的对照表改指本节对应的 krepi 锚点，或照写“不承接”及去处；在此之前读上面的指向。

跨项目的分工：

后端只返回语义值、曲线块、文本/诊断和受限画布命令。UI 编辑模型与 CAS 语义结构分开；渲染不调用长计算。kosmo 显示服务器的可信核心验证 surface 所属、裁剪、格式、容量与 fence/完成寿命，并保证旧焦点代次的输入不送达新视图；扫描输出结束与 DMA 完成由 krepi 驱动经显示设备服务给出。关闭视图与终止 Job 分开，源/环境/设置版本不匹配的结果不得提交文档。

语言引擎与形式化编译/运行/checker 的授权、认证结果、可信基和本地工具链契约集中在 [运行时集成](runtime-integration.md#运行时的授权与可信边界)。内核提供隔离机制，不能据认证进程身份推定逻辑正确。

## 诊断与 Rust 可信边界

见 `krepi@5448b88:docs/architecture.md#diagnostics-and-stacks` 与 `krepi@5448b88:docs/architecture.md#verification-boundary`。

## 性能与故障验收

见改写之前的旧版 `koine@ea7f9aa9:docs/architecture/microkernel.md#性能与故障验收`。

本节交 `krepi/0.1/V00/T14`（KD-212）处置：它合并之后，按其关闭记录的对照表改指本节对应的 krepi 锚点，或照写“不承接”及去处；在此之前读上面的指向。

| 门 | 指向 |
| --- | --- |
| MK-01 域与资源 | `koine@ea7f9aa9:docs/architecture/microkernel.md#性能与故障验收` |
| MK-02 IPC 与等待 | `koine@ea7f9aa9:docs/architecture/microkernel.md#性能与故障验收` |
| MK-03 调度与恢复 | `koine@ea7f9aa9:docs/architecture/microkernel.md#性能与故障验收` |
| MK-04 设备与保存 | `koine@ea7f9aa9:docs/architecture/microkernel.md#性能与故障验收` |
| PERF-01 通信基线 | `koine@ea7f9aa9:docs/architecture/microkernel.md#性能与故障验收` |
| PERF-02 交互负载 | `koine@ea7f9aa9:docs/architecture/microkernel.md#性能与故障验收` |
| SMP 必需门 | `koine@ea7f9aa9:docs/architecture/microkernel.md#性能与故障验收` |
| PERF-03 并行收益 | `koine@ea7f9aa9:docs/architecture/microkernel.md#性能与故障验收` |

## 研究依据

见改写之前的旧版 `koine@ea7f9aa9:docs/architecture/microkernel.md#研究依据`。

本节交 `krepi/0.1/V00/T14`（KD-212）处置：它合并之后，按其关闭记录的对照表改指本节对应的 krepi 锚点，或照写“不承接”及去处；在此之前读上面的指向。
