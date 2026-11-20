# Embassy 异步运行时与 CAS 服务设计参考

研究日期：2026-10-08。本文保存后续 system 服务层与 CAS 开发可复用的设计参考；依赖选型和候选实验均未验收。当前未向实现仓库加入 Embassy，也未创建 `casxi-cas`。实际工作进度只在 [工作区](../../../progress/WORKSPACE.md) 与 [System 项目记录](../../progress/archive/system.md) 维护。

## 适用边界

建议保留 Casxi 自研微内核，以 Embassy 的异步任务、通知、定时和有界通信作为用户态服务的参考，并在具备基础机制后评估复用。数学核心保持运行时无关；采用 async 与否不改变 [微内核架构](../../../docs/architecture/microkernel.md) 的保护域和权限边界。

Embassy executor 0.10.0 提供静态任务存储、按唤醒就绪任务执行及自定义平台入口；其 `platform-cortex-ar` 面向特权态裸机，文档列明单核限制，不提供该平台的 interrupt executor。这个平台能力不等同于 Pi 5 的启动、BCM2712/RP1 驱动或 Casxi EL0 适配。[官方 executor 0.10.0 文档](https://docs.embassy.dev/embassy-executor/0.10.0/std/index.html)

`embassy-rp` 0.10.0 的目标是 RP2040/RP235x 微控制器。它可作为未来外设协处理器固件的候选，但不能当成 Raspberry Pi 5 的 HAL；Pi 5 的 BCM2712、RP1、PCIe 与设备中断仍按 [硬件基线](../../../docs/decisions/0004-raspberry-pi-5-platform.md) 独立适配。[官方 RP HAL 0.10.0 文档](https://docs.embassy.dev/embassy-rp/0.10.0/rp235xb/index.html)

## 两层调度与系统接口

| 层次 | 责任 | 对接方式 |
| --- | --- | --- |
| EL1 微内核 | 上下文、抢占、地址空间、线程阻塞/唤醒、权限和资源回收 | 继续实现既定系统机制；不依赖某个 Rust executor 的内部对象 |
| EL0 服务运行时 | 在所属线程内调度 async 任务，等待 IPC、设备通知和定时事件 | 可评估自定义 Embassy platform；通过 Casxi 系统调用阻塞和唤醒所属线程 |
| CAS/UI 服务 | 作业管理、算法预算、文档状态、进度和结果呈现 | 通过版本化服务协议通信；不跨进程传递 `Future`、`Waker` 或 Rust 引用 |

官方自定义平台接口允许包装 `raw::Executor`，将 `__pender` 与执行线程的等待/通知机制连接。对于 Casxi EL0，睡眠、唤醒和时钟服务需通过内核接口适配；不能直接套用特权态平台入口。[自定义平台接口](https://docs.embassy.dev/embassy-executor/0.10.0/std/index.html#implementing-a-custom-platform)

候选接口需保证“检查就绪状态、登记等待、进入阻塞”之间没有丢失唤醒窗口。通知要允许合并，真实完成状态保存在队列或对象中；超时返回、关闭端点、取消登记和服务退出均需解除等待关系。一次唤醒只说明应重新检查条件，不承诺对应一次独立完成。

IRQ 顶半部只完成必要的设备确认、状态发布和通知；耗时解析、CAS 运算与 UI 更新留给可调度上下文。priority/deadline 功能影响 executor 的就绪任务选择，不能代替内核对任意用户程序的强制抢占，也不自动形成硬实时保证。

## CAS 核心的可移植性与预算

`casxi-cas` 按普通 Rust 库与用户态程序设计，数学核心和服务正常使用 `std` 与生态依赖，不要求 `no_std`。数学核心、作业状态和平台适配分开组织，不要求立即建立多个 crate；算法不绑定 Embassy、设备 HAL 或特定 syscall，主机数学测试与 Casxi 用户态运行共用算法。Casxi 用户态标准库与平台接入由 system 提供，见 [标准库支持](../../../docs/architecture/standard-library-support.md)。作业配额、表达式膨胀和取消仍属于 CAS 的应用行为，独立于标准库选择。

长计算可采用候选接口 `EvaluationJob::step(work_budget)`，返回继续、完成、取消或资源耗尽。预算分别约束操作步数、表达式节点、大整数位长、递归/显式栈深度与中间存储；步数预算不直接等于真实时间上限。每个检查点保持可恢复状态，临时结果在成功后提交。难以切分的算法可放进独立、可抢占的工作线程或进程。

Rust `.await` 仅在被等待的 Future 返回 `Poll::Pending` 时暂停；遇到 `Ready` 会继续执行。将完整化简过程包装为 `async fn` 不会自动让出 CPU。公平就绪队列的前提是任务的 `poll` 返回；单次 `poll` 需要有界工作量，不能持续阻塞服务线程。[Rust await 定义](https://doc.rust-lang.org/reference/expressions/await-expr.html)、[Future::poll 契约](https://doc.rust-lang.org/stable/core/future/trait.Future.html)

静态任务存储可以限制并发作业数量，但表达式树、大整数和中间结果仍须单独计账。跨 `.await` 保留的大数组会扩大 Future 存储；需测量任务池静态占用、线程栈高水位和工作区峰值，不能把 executor 无需堆分配推导为整个 CAS 不会 OOM。

## 取消、排空与提交

Embassy `select` 丢弃未完成的另一个 Future；`with_timeout` 在观察到超时后停止轮询并丢弃被包装的 Future。二者不能中断当前尚未返回的长 `poll`，也不自动撤回已发出的外部请求。[select 0.1.2](https://docs.embassy.dev/embassy-futures/0.1.2/default/select/fn.select.html)、[with_timeout 0.5.1](https://docs.embassy.dev/embassy-time/0.5.1/default/fn.with_timeout.html)

Casxi 服务应明确区分以下动作：

1. **取消请求**：用作业 ID、服务实例代次和取消标记停止新工作；CAS 在预算检查点响应。
2. **停止与排空**：确认在途 IPC、工作线程、设备操作或 DMA 已完成/停止，撤销通知登记并排空仍可能引用资源的完成记录。
3. **资源释放**：只在执行、设备和等待者均不再持有引用后归还工作区、共享页、句柄与对象。
4. **提交结果**：按文档修订号和作业代次确认结果仍有效，再原子更新公开状态；超时、取消或失败的临时结果不修改原有文档。

这些是后续接口必须实现和验证的语义，不是 Rust drop 自动提供的保证。强制终止依赖内核调度与保护域，仍须由可信服务回收跨进程资源。可恢复作业、只能整体终止的工作进程和不可撤销的外部操作需要各自的清理策略。

## 有界通信与进度更新

`embassy-sync` 的 `Channel` 使用固定容量并在满时施加背压；`Signal` 保存单个最新值，后续写入可覆盖前值。其语义可用于服务协议设计，但这些进程内同步对象本身不构成 capability IPC。[Channel 0.8.0](https://docs.embassy.dev/embassy-sync/0.8.0/default/channel/struct.Channel.html)、[Signal 0.8.0](https://docs.embassy.dev/embassy-sync/0.8.0/default/signal/struct.Signal.html)

| 数据 | 候选策略 | 必须明确的行为 |
| --- | --- | --- |
| 作业提交、取消确认、最终结果 | 有界可靠队列，带请求标识 | 满队列返回忙或等待；取消控制保留容量，避免排在无限工作之后 |
| 百分比、预览、当前状态 | 最新值覆盖或按代次合并 | UI 只呈现当前作业与文档版本；不将其用于不得丢失的结果 |
| 大型表达式、绘图数据 | 有配额的共享缓冲区，消息传递句柄 | 权限、长度、所有权转移、关闭与取消后的释放责任 |

取消消息不能因进度事件积压而长期得不到处理；发布最终结果也不能永久持有全局锁等待 UI。队列容量、溢出策略和异常关闭应进入服务契约及反例测试。

## 临界区与多核约束

`critical-section` 明确区分单核中断屏蔽、多核互斥和 OS/RTOS 实现；最终二进制必须选择匹配执行环境的唯一实现。[critical-section 1.2.0 文档](https://docs.rs/critical-section/1.2.0/critical_section/)

因此 Casxi 的适配需遵守以下约束：

- 本核屏蔽 IRQ 不能排除另一 CPU 的访问，也不能当成完整的 SMP 锁。
- EL0 适配不得假定可以操作特权中断屏蔽位；进程内共享数据与内核/设备共享数据分别选用合适的同步机制。
- 持锁期间不进行 CAS 长运算、不跨异步等待、不等待另一个依赖同一锁的执行上下文；明确内存序、锁顺序、嵌套与抢占关系。
- `NoopRawMutex` 等单执行上下文假设必须在使用点成立；Rust 类型或某块 MCU 的多核支持不能证明 Pi 5 系统的并发正确性。
- 单核确定性 QEMU 验证只提供功能证据；将来 SMP 另行检查并发唤醒、跨核可见性、迁移、IPI 和 TLB/资源回收。

## 候选验收实验

状态：**NOT RUN**。前置是可暂停上下文、抢占及具备关闭/取消语义的等待和通知机制。该实验评估运行时取舍，不阻塞当前系统上下文实现，也不表示已经选定依赖。

| 实验 | 验收观察 |
| --- | --- |
| 同一 CAS 小样例分别由宿主同步循环和候选 async 适配执行 | 数学结果一致，核心不依赖 executor；固定种子、输入、工作预算和版本 |
| 长计算与输入/计时/IPC 并发，加入永不主动让出的负载 | 区分合作让出与内核抢占；记录输入到处理的尾延迟、最长 `poll` 和取消确认延迟 |
| 在登记等待、入队、计算检查点、完成发布边界注入取消/超时 | 无丢失唤醒、重复提交和悬挂等待；旧作业结果不覆盖新文档 |
| 队列满、进度洪泛、慢接收端、服务异常退出 | 内存使用有上限；取消仍可处理，最终结果遵循约定，引用最终归零 |
| 反复创建/取消/排空/销毁及分配失败 | 工作区、任务池槽、页与句柄恢复基线；峰值内存和失败返回可核对 |
| 空闲及重复唤醒 | 真正阻塞而非持续自旋；不丢完成、不把合并通知误作丢数据 |

实施前为响应时间、队列容量和峰值内存设置可测门限，报告 QEMU 与真机结果分别覆盖的范围。平台适配/IPC 联合测试归 `casxi-system`；算法、预算、取消检查点和宿主对照测试在 CAS 实际启动后归 `casxi-cas`；GUI 状态过滤测试归 `casxi-ui`。原始输出保存在实现仓库，本仓只维护结论与版本引用。

本文引用版本用于固定研究范围，不代表这些 crate 已组成经过构建验证的依赖集合。正式选型时重新核对 Rust 版本、features、许可证、依赖树、临界区实现和目标平台支持，并固定实际采用版本。
