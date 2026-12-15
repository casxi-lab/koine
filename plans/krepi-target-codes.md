# krepi 目标全集：代码目录

本页是 [krepi 目标全集](krepi-target-scope.md) 的一部分：代码的名称、所挂条目与版本落点以本页与目标全集各版一页为准；版本结构由 [ADR-0052](../docs/decisions/0052-krepi-long-term-plan.md) 定；17 个域的研究文档是候选研究，读法见[共用约定页](../docs/research/krepi-target-foundations.md)；本页的改动随目标全集在同一提交里做。

## 代码目录

17 个域共 412 个代码。代码是两个字母加两位数，不复用、含义不改；每个代码链接到它所在域文档的同名一节。“落点”一列只写版本：跨两版以上交付的代码，各部分落在哪一版、叫什么，见[拆分的代码](#拆分的代码)；这一列只列规模所计的版本，规模计在另一版而实际分在两版的部分只在“拆分的代码”里出现。“浮动”指外部前提到位才进当时在做的版本、不进任何一版的门的内容；“不排”指不排进任何版本；“待定”指落点由实例化时的题定。并入别的代码的 7 个号各留一行，写它并入哪里。

### KO 内核对象、capability 与生命周期

KO01 至 KO26，共 26 个。范围：对象表、代次、配额、事务、进程与线程寿命、委托与撤销。研究文档：[krepi 目标域 KO：内核对象、capability 与生命周期](../docs/research/krepi-target/ko-objects-capabilities.md)。

| 代码 | 名称 | 所挂条目 | 验证等级 | 落点 |
| --- | --- | --- | --- | --- |
| [KO01](../docs/research/krepi-target/ko-objects-capabilities.md#ko01-新对象种类的接入框架) | 新对象种类的接入框架 | krepi「内存对象 v2」 | A3 | 0.2 |
| [KO02](../docs/research/krepi-target/ko-objects-capabilities.md#ko02-线程对象的动态创建退出与-join) | 线程对象的动态创建、退出与 join | krepi「线程、等待、上调与用户拷贝」 | A3 | 0.2 |
| [KO03](../docs/research/krepi-target/ko-objects-capabilities.md#ko03-多线程进程的整组终止强杀与回收) | 多线程进程的整组终止、强杀与回收 | krepi「线程、等待、上调与用户拷贝」 | A3 | 0.2 |
| [KO04](../docs/research/krepi-target/ko-objects-capabilities.md#ko04-共享-vm-对象的-capability-与寿命) | 共享 VM 对象的 capability 与寿命 | krepi「内存对象 v2」 | A3 | 0.2 |
| [KO05](../docs/research/krepi-target/ko-objects-capabilities.md#ko05-可执行内存-capability-的机制) | 可执行内存 capability 的机制 | krepi「内存对象 v2」 | A3 | 0.4 |
| [KO06](../docs/research/krepi-target/ko-objects-capabilities.md#ko06-可执行内存-capability-的授予策略与受限模式撤回) | 可执行内存 capability 的授予策略与受限模式撤回 | krepi「安全生命周期」 | A2 | 0.6 |
| [KO07](../docs/research/krepi-target/ko-objects-capabilities.md#ko07-dma-缓冲对象与设备授权扩展的对象面) | DMA 缓冲对象与设备授权扩展的对象面 | krepi「设备权限、输入与显示」 | A3 | 0.2 |
| [KO08](../docs/research/krepi-target/ko-objects-capabilities.md#ko08-转授通路的扩展与-p2-复核) | 转授通路的扩展与 P2 复核 | krepi「线程、等待、上调与用户拷贝」 | A3 | 0.2、0.7 |
| [KO09](../docs/research/krepi-target/ko-objects-capabilities.md#ko09-共享缓冲的租约与撤权) | 共享缓冲的租约与撤权 | krepi「内存对象 v2」 | A1 | 0.2 |
| [KO10](../docs/research/krepi-target/ko-objects-capabilities.md#ko10-受限停止-capability-与控制端点) | 受限停止 capability 与控制端点 | krepi「文档服务与应用平台」 | A2 | 0.2 |
| [KO11](../docs/research/krepi-target/ko-objects-capabilities.md#ko11-powerbox-所用的-capability-转授) | powerbox 所用的 capability 转授 | krepi「存储栈」 | A1 | 并入 ST09、AP13 |
| [KO12](../docs/research/krepi-target/ko-objects-capabilities.md#ko12-root-服务清单的授权表达与初始授权) | root 服务清单的授权表达与初始授权 | krepi「EL0 可信基可执行规格」 | A2 | 0.2、0.6 |
| [KO13](../docs/research/krepi-target/ko-objects-capabilities.md#ko13-四个组件的多核化) | 四个组件的多核化 | krepi「SMP 内核与合并镜像」 | A3 | 0.3 |
| [KO14](../docs/research/krepi-target/ko-objects-capabilities.md#ko14-开放平台下的对象容量与每进程上限) | 开放平台下的对象容量与每进程上限 | krepi「内存对象 v2」 | A3 | 0.2、0.6、0.8 |
| [KO15](../docs/research/krepi-target/ko-objects-capabilities.md#ko15-销毁与撤权的推进与有界性) | 销毁与撤权的推进与有界性 | krepi「线程、等待、上调与用户拷贝」 | A3 | 0.2 |
| [KO16](../docs/research/krepi-target/ko-objects-capabilities.md#ko16-子进程创建的演进) | 子进程创建的演进 | krepi「存储栈」 | A3 | 0.5、0.7 |
| [KO17](../docs/research/krepi-target/ko-objects-capabilities.md#ko17-资源作用域与耗尽规则) | 资源作用域与耗尽规则 | krepi「并行作业，Python 与 Lean 首样例」 | A3 | 0.2 |
| [KO18](../docs/research/krepi-target/ko-objects-capabilities.md#ko18-posix-进程语义的内核一侧) | POSIX 进程语义的内核一侧 | krepi「原生 POSIX/GNU」 | A3 | 0.7 |
| [KO19](../docs/research/krepi-target/ko-objects-capabilities.md#ko19-linux-兼容在对象与-capability-上的映射) | Linux 兼容在对象与 capability 上的映射 | krepi「Linux 兼容」 | A3 | 0.8 |
| [KO20](../docs/research/krepi-target/ko-objects-capabilities.md#ko20-对象-abi-的演进机制) | 对象 ABI 的演进机制 | krepi「平台 ABI/SDK v1 稳定契约」 | A3 | 0.2 |
| [KO21](../docs/research/krepi-target/ko-objects-capabilities.md#ko21-稳定契约中内核-abi-的冻结与合规) | 稳定契约中内核 ABI 的冻结与合规 | krepi「平台 ABI/SDK v1 稳定契约」 | A0 | 0.8 |
| [KO22](../docs/research/krepi-target/ko-objects-capabilities.md#ko22-证明承接-01-的-open) | 证明：承接 0.1 的 OPEN | krepi「证明：对象生命周期、等待与顺序组合」 | A3、A4 | 0.2 |
| [KO23](../docs/research/krepi-target/ko-objects-capabilities.md#ko23-证明02-新对象与新入口) | 证明：0.2 新对象与新入口 | krepi「证明：对象生命周期、等待与顺序组合」 | A3 | 0.2 |
| [KO24](../docs/research/krepi-target/ko-objects-capabilities.md#ko24-证明跨核的对象撤权与回收) | 证明：跨核的对象、撤权与回收 | krepi「证明：SMP 原语与并发后端」「证明：SMP 组合与进展」 | A3、A4 | 并入 KP19、KP20 |
| [KO25](../docs/research/krepi-target/ko-objects-capabilities.md#ko25-证明后续各版的入口整机定理与系统初始化) | 证明：后续各版的入口、整机定理与系统初始化 | krepi「证明：内存、页表、设备与 DMA」「证明：二进制对应与发布声明」「证明：新内核入口」「证明：创建通路、调度调整与关机复位入口」 | A3、A4 | 0.5、0.7、0.8 |
| [KO26](../docs/research/krepi-target/ko-objects-capabilities.md#ko26-对象核心的验收与测试设施) | 对象核心的验收与测试设施 | krepi「差分随机测试推广决定」 | A0 | 0.4 |

### KI IPC、等待、线程、上调与用户拷贝

KI01 至 KI21，共 21 个。范围：调用与应答、通知、超时、等待集、futex、协作取消、异常与信号的投递基础。研究文档：[krepi 目标域 KI：IPC、等待、线程、上调与用户拷贝](../docs/research/krepi-target/ki-ipc-waits-threads.md)。

| 代码 | 名称 | 所挂条目 | 验证等级 | 落点 |
| --- | --- | --- | --- | --- |
| [KI01](../docs/research/krepi-target/ki-ipc-waits-threads.md#ki01-线程操作的等待语义) | 线程操作的等待语义 | krepi「线程、等待、上调与用户拷贝」 | A3 | 0.2 |
| [KI02](../docs/research/krepi-target/ki-ipc-waits-threads.md#ki02-多线程下-ipc-规则的重定) | 多线程下 IPC 规则的重定 | krepi「线程、等待、上调与用户拷贝」 | A3 | 0.2 |
| [KI03](../docs/research/krepi-target/ki-ipc-waits-threads.md#ki03-futex-的等待与唤醒) | futex 的等待与唤醒 | krepi「线程、等待、上调与用户拷贝」 | A3 | 0.2 |
| [KI04](../docs/research/krepi-target/ki-ipc-waits-threads.md#ki04-futex-的扩展操作与优先级继承策略) | futex 的扩展操作与优先级继承策略 | krepi「线程、等待、上调与用户拷贝」「glibc 与动态装载」 | A3 | 0.2、0.7 |
| [KI05](../docs/research/krepi-target/ki-ipc-waits-threads.md#ki05-wait-set-的-futex-源与容量形态) | wait set 的 futex 源与容量形态 | krepi「线程、等待、上调与用户拷贝」 | A3 | 0.3 |
| [KI06](../docs/research/krepi-target/ki-ipc-waits-threads.md#ki06-上调区与用户-fault-handler) | 上调区与用户 fault handler | krepi「线程、等待、上调与用户拷贝」 | A3 | 0.2 |
| [KI07](../docs/research/krepi-target/ki-ipc-waits-threads.md#ki07-异步上调与线程中断) | 异步上调与线程中断 | krepi「线程、等待、上调与用户拷贝」 | A3 | 0.2 |
| [KI08](../docs/research/krepi-target/ki-ipc-waits-threads.md#ki08-用户拷贝与-pan) | 用户拷贝与 PAN | krepi「线程、等待、上调与用户拷贝」 | A3 | 0.2 |
| [KI09](../docs/research/krepi-target/ki-ipc-waits-threads.md#ki09-求值中途的协作取消) | 求值中途的协作取消 | krepi「线程、等待、上调与用户拷贝」 | A1 | 0.2 |
| [KI10](../docs/research/krepi-target/ki-ipc-waits-threads.md#ki10-ipc-消息形态的复核与扩展) | IPC 消息形态的复核与扩展 | krepi「线程、等待、上调与用户拷贝」 | A3 | 0.2 |
| [KI11](../docs/research/krepi-target/ki-ipc-waits-threads.md#ki11-共享缓冲上的通道协议库) | 共享缓冲上的通道协议库 | krepi「内存对象 v2」「设备权限、输入与显示」「EL0 可信基可执行规格」 | A1 | 0.2、0.6 |
| [KI12](../docs/research/krepi-target/ki-ipc-waits-threads.md#ki12-显示协议的传输与事件投递通路) | 显示协议的传输与事件投递通路 | krepi「设备权限、输入与显示」 | A1 | 0.2 |
| [KI13](../docs/research/krepi-target/ki-ipc-waits-threads.md#ki13-跨核下-ipc等待futex-与上调的语义) | 跨核下 IPC、等待、futex 与上调的语义 | krepi「SMP 内核与合并镜像」 | A3 | 0.3 |
| [KI14](../docs/research/krepi-target/ki-ipc-waits-threads.md#ki14-posix-信号所需的上调支撑) | POSIX 信号所需的上调支撑 | krepi「原生 POSIX/GNU」 | A0–A1 | 0.7 |
| [KI15](../docs/research/krepi-target/ki-ipc-waits-threads.md#ki15-linux-调用的同步上调路径) | Linux 调用的同步上调路径 | krepi「Linux 兼容」「线程、等待、上调与用户拷贝」 | A3 | 0.3、0.9 |
| [KI16](../docs/research/krepi-target/ki-ipc-waits-threads.md#ki16-pollselect-与-epoll-的就绪协议) | poll、select 与 epoll 的就绪协议 | krepi「原生 POSIX/GNU」「Linux 兼容」 | A1 | 0.5、0.7、0.9 |
| [KI17](../docs/research/krepi-target/ki-ipc-waits-threads.md#ki17-ipc-性能路径与本域性能基线) | IPC 性能路径与本域性能基线 | krepi「多核收益与满载交互」 | A0 | 0.2、0.5 |
| [KI18](../docs/research/krepi-target/ki-ipc-waits-threads.md#ki18-证明ipc等待线程与-futex-的顺序证明) | 证明：IPC、等待、线程与 futex 的顺序证明 | krepi「证明：对象生命周期、等待与顺序组合」 | A3 | 0.2 |
| [KI19](../docs/research/krepi-target/ki-ipc-waits-threads.md#ki19-证明上下文上调返回与用户拷贝) | 证明：上下文、上调返回与用户拷贝 | krepi「证明：上下文、用户拷贝与私有 VM」 | A3 | 0.3 |
| [KI20](../docs/research/krepi-target/ki-ipc-waits-threads.md#ki20-证明跨核等待单一终态与进展) | 证明：跨核等待、单一终态与进展 | krepi「证明：SMP 原语与并发后端」「证明门的预算、复用与进展登记」「证明：SMP 组合与进展」 | A4 | 0.3、0.4 |
| [KI21](../docs/research/krepi-target/ki-ipc-waits-threads.md#ki21-本域的验收门与测试设施) | 本域的验收门与测试设施 | krepi「共享结构的主机有界交错检查」「差分随机测试推广决定」「质量与性能」 | A0–A1 | 0.4、0.5 |

### KM 内存：VM 对象、地址空间与页表

KM01 至 KM24，共 24 个。范围：内存对象 v2、映射语义、共享页、写时复制、执行权与 W^X、回收屏障、内存记账。研究文档：[krepi 目标域 KM：内存：VM 对象、地址空间与页表](../docs/research/krepi-target/km-memory-vm.md)。

| 代码 | 名称 | 所挂条目 | 验证等级 | 落点 |
| --- | --- | --- | --- | --- |
| [KM01](../docs/research/krepi-target/km-memory-vm.md#km01-物理页分配器的演进) | 物理页分配器的演进 | krepi「内存对象 v2」 | A3 | 0.2 |
| [KM02](../docs/research/krepi-target/km-memory-vm.md#km02-容量重定与大内存布局) | 容量重定与大内存布局 | krepi「内存对象 v2」 | A3 | 0.2、0.8 |
| [KM03](../docs/research/krepi-target/km-memory-vm.md#km03-asid-的容量与代次翻转) | ASID 的容量与代次翻转 | krepi「线程、等待、上调与用户拷贝」 | A3 | 0.3 |
| [KM04](../docs/research/krepi-target/km-memory-vm.md#km04-vm-对象与区域模型的扩展) | VM 对象与区域模型的扩展 | krepi「内存对象 v2」 | A3 | 0.2 |
| [KM05](../docs/research/krepi-target/km-memory-vm.md#km05-共享-vm-对象) | 共享 VM 对象 | krepi「内存对象 v2」 | A3 | 0.2 |
| [KM06](../docs/research/krepi-target/km-memory-vm.md#km06-cow-子对象) | COW 子对象 | krepi「内存对象 v2」 | A3 | 0.4 |
| [KM07](../docs/research/krepi-target/km-memory-vm.md#km07-地址空间复制) | 地址空间复制 | krepi「内存对象 v2」 | A3 | 0.4 |
| [KM08](../docs/research/krepi-target/km-memory-vm.md#km08-文件后备对象与-el0-pager-协议) | 文件后备对象与 EL0 pager 协议 | krepi「内存对象 v2」 | A3 | 0.4 |
| [KM09](../docs/research/krepi-target/km-memory-vm.md#km09-文件后备页的回收与可丢弃内存) | 文件后备页的回收与可丢弃内存 | krepi「内存对象 v2」 | A3 | 0.4、0.6 |
| [KM10](../docs/research/krepi-target/km-memory-vm.md#km10-多线程进程的-vm-操作) | 多线程进程的 VM 操作 | krepi「内存对象 v2」 | A3 | 0.2 |
| [KM11](../docs/research/krepi-target/km-memory-vm.md#km11-映射语义集合) | 映射语义集合 | krepi「内存对象 v2」「原生 POSIX/GNU」「Linux 兼容」 | A3 | 0.4、0.7、0.9 |
| [KM12](../docs/research/krepi-target/km-memory-vm.md#km12-执行权wx-与代码发布) | 执行权、W^X 与代码发布 | krepi「内存对象 v2」 | A3 | 0.4 |
| [KM13](../docs/research/krepi-target/km-memory-vm.md#km13-运行时生成代码与动态装载的内存支撑) | 运行时生成代码与动态装载的内存支撑 | krepi「glibc 与动态装载」「安全生命周期」 | A1 | 并入 LG21、RT17、SL04 |
| [KM14](../docs/research/krepi-target/km-memory-vm.md#km14-共享缓冲的不可变交付与封存) | 共享缓冲的不可变交付与封存 | krepi「内存对象 v2」 | A3 | 0.2、0.9 |
| [KM15](../docs/research/krepi-target/km-memory-vm.md#km15-内存记账与全机提交上限) | 内存记账与全机提交上限 | krepi「内存对象 v2」 | A3 | 0.2 |
| [KM16](../docs/research/krepi-target/km-memory-vm.md#km16-内存耗尽的处理与保留量) | 内存耗尽的处理与保留量 | krepi「并行作业，Python 与 Lean 首样例」 | A3 | 0.4、0.6、0.8 |
| [KM17](../docs/research/krepi-target/km-memory-vm.md#km17-内存压力信号) | 内存压力信号 | krepi「文档服务与应用平台」 | A3 | 0.2 |
| [KM18](../docs/research/krepi-target/km-memory-vm.md#km18-用户大页映射) | 用户大页映射 | 不挂条目（只登记的候选，见“1.1 之后：登记”） | A3 | 不排 |
| [KM19](../docs/research/krepi-target/km-memory-vm.md#km19-本域机制的跨核版本与回收屏障) | 本域机制的跨核版本与回收屏障 | krepi「SMP 内核与合并镜像」 | A3 | 0.3 |
| [KM20](../docs/research/krepi-target/km-memory-vm.md#km20-证明承接-01-的-openasid-与页表新入口) | 证明：承接 0.1 的 OPEN、ASID 与页表新入口 | krepi「证明：上下文、用户拷贝与私有 VM」 | A3 | 0.3 |
| [KM21](../docs/research/krepi-target/km-memory-vm.md#km21-证明内存对象-v2-的新入口) | 证明：内存对象 v2 的新入口 | krepi「证明：上下文、用户拷贝与私有 VM」 | A3 | 0.3 |
| [KM22](../docs/research/krepi-target/km-memory-vm.md#km22-证明cachetlb-原语与硬件假设) | 证明：cache/TLB 原语与硬件假设 | krepi「证明：cache/TLB 原语与缓存维护范围」 | A3 | 0.3 |
| [KM23](../docs/research/krepi-target/km-memory-vm.md#km23-证明分配器封存与整机隔离中的内存部分) | 证明：分配器、封存与整机隔离中的内存部分 | krepi「证明：内存、页表、设备与 DMA」 | A3 | 0.3 |
| [KM24](../docs/research/krepi-target/km-memory-vm.md#km24-本域的验收内存画像与测试设施) | 本域的验收、内存画像与测试设施 | krepi「并行作业，Python 与 Lean 首样例」「CM5 板级支持」 | — | 0.4、0.6、0.8 |

### KS 调度、预算与时间

KS01 至 KS22，共 22 个。范围：优先级类、预算与补充、抢占、预算出借、准入、时钟与定时器、满载下的响应。研究文档：[krepi 目标域 KS：调度、预算与时间](../docs/research/krepi-target/ks-scheduling-time.md)。

| 代码 | 名称 | 所挂条目 | 验证等级 | 落点 |
| --- | --- | --- | --- | --- |
| [KS01](../docs/research/krepi-target/ks-scheduling-time.md#ks01-多线程进程的线程准入与持额归还) | 多线程进程的线程准入与持额归还 | krepi「线程、等待、上调与用户拷贝」 | A3 | 0.2 |
| [KS02](../docs/research/krepi-target/ks-scheduling-time.md#ks02-多核调度策略选核迁移与均衡) | 多核调度策略：选核、迁移与均衡 | krepi「SMP 内核与合并镜像」 | A3 | 0.3 |
| [KS03](../docs/research/krepi-target/ks-scheduling-time.md#ks03-跨核记账与-job-预算的汇总) | 跨核记账与 Job 预算的汇总 | krepi「SMP 内核与合并镜像」「并行作业，Python 与 Lean 首样例」 | A3 | 0.3 |
| [KS04](../docs/research/krepi-target/ks-scheduling-time.md#ks04-预算出借的跨核版本与有界优先级传播) | 预算出借的跨核版本与有界优先级传播 | krepi「SMP 内核与合并镜像」 | A3 | 0.3 |
| [KS05](../docs/research/krepi-target/ks-scheduling-time.md#ks05-优先级继承互斥的调度策略) | 优先级继承互斥的调度策略 | krepi「线程、等待、上调与用户拷贝」「glibc 与动态装载」 | A3 | 0.2、0.7 |
| [KS06](../docs/research/krepi-target/ks-scheduling-time.md#ks06-并行-job-的预算语义与嵌套额度) | 并行 Job 的预算语义与嵌套额度 | krepi「并行作业，Python 与 Lean 首样例」 | A1 | 0.4 |
| [KS07](../docs/research/krepi-target/ks-scheduling-time.md#ks07-调度类的授予份额与运行期调整) | 调度类的授予、份额与运行期调整 | krepi「线程、等待、上调与用户拷贝」 | A3 | 0.2、0.5 |
| [KS08](../docs/research/krepi-target/ks-scheduling-time.md#ks08-中断异步工作与长操作的归账) | 中断、异步工作与长操作的归账 | krepi「设备权限、输入与显示」 | A1 | 0.2 |
| [KS09](../docs/research/krepi-target/ks-scheduling-time.md#ks09-多核时间基时钟定时器与-cpu-时间) | 多核时间基：时钟、定时器与 CPU 时间 | krepi「SMP 内核与合并镜像」 | A3 | 0.3 |
| [KS10](../docs/research/krepi-target/ks-scheduling-time.md#ks10-挂钟服务) | 挂钟服务 | krepi「线程化运行时、熵与挂钟」 | A1 | 0.2 |
| [KS11](../docs/research/krepi-target/ks-scheduling-time.md#ks11-原生-posix-的时间与调度接口) | 原生 POSIX 的时间与调度接口 | krepi「原生 POSIX/GNU」「glibc 与动态装载」 | A1 | 0.7 |
| [KS12](../docs/research/krepi-target/ks-scheduling-time.md#ks12-linux-路径的时间与调度调用) | Linux 路径的时间与调度调用 | krepi「Linux 兼容」 | A1 | 0.8 |
| [KS13](../docs/research/krepi-target/ks-scheduling-time.md#ks13-语言运行时与工具链的并行度和预算继承) | 语言运行时与工具链的并行度和预算继承 | krepi「完整 C++、Go 与上游门」「完整 CPython 生态」「Lean 与形式化工作台」「终端、shell 与本机工具链」 | A1 | 0.8 |
| [KS14](../docs/research/krepi-target/ks-scheduling-time.md#ks14-空闲降档与热约束下的调度) | 空闲、降档与热约束下的调度 | krepi「SMP 内核与合并镜像」「电源、热与生命周期设备」 | A3 | 0.3、0.5 |
| [KS15](../docs/research/krepi-target/ks-scheduling-time.md#ks15-满载下控制与停止的机制验收) | 满载下控制与停止的机制验收 | krepi「R04 交互闭环」「设备权限、输入与显示」 | A0 | 0.2 |
| [KS16](../docs/research/krepi-target/ks-scheduling-time.md#ks16-多核收益与满载交互的性能验收) | 多核收益与满载交互的性能验收 | krepi「多核收益与满载交互」「整机验收」 | A0 | 0.6 |
| [KS17](../docs/research/krepi-target/ks-scheduling-time.md#ks17-调度与时延的测量设施) | 调度与时延的测量设施 | krepi「SMP 内核与合并镜像」 | A1 | 0.3 |
| [KS18](../docs/research/krepi-target/ks-scheduling-time.md#ks18-调度策略与预算的顺序证明) | 调度策略与预算的顺序证明 | krepi「证明：对象生命周期、等待与顺序组合」 | A3 | 0.2 |
| [KS19](../docs/research/krepi-target/ks-scheduling-time.md#ks19-多核下预算与调度的证明) | 多核下预算与调度的证明 | krepi「证明：SMP 原语与并发后端」「共享结构的主机有界交错检查」「证明：SMP 组合与进展」 | A4 | 0.3、0.4 |
| [KS20](../docs/research/krepi-target/ks-scheduling-time.md#ks20-进展义务登记与有界等待定理) | 进展义务登记与有界等待定理 | krepi「证明门的预算、复用与进展登记」「证明：SMP 组合与进展」 | A4 | 0.2、0.4 |
| [KS21](../docs/research/krepi-target/ks-scheduling-time.md#ks21-栈最坏界与执行时间界) | 栈最坏界与执行时间界 | krepi「证明门的预算、复用与进展登记」 | A4 | 0.2、0.4 |
| [KS22](../docs/research/krepi-target/ks-scheduling-time.md#ks22-采集与受控-io-的定时) | 采集与受控 I/O 的定时 | krepi「采集、外设控制与小组件」 | A1 | 0.9 |

### KP SMP 与并发

KP01 至 KP20，共 20 个。范围：次核启动、每 CPU 状态、迁移、跨核 IPC 与等待、TLB 失效确认与回收、锁与无锁结构、并行作业、多核收益。研究文档：[krepi 目标域 KP：SMP 与并发](../docs/research/krepi-target/kp-smp-concurrency.md)。

| 代码 | 名称 | 所挂条目 | 验证等级 | 落点 |
| --- | --- | --- | --- | --- |
| [KP01](../docs/research/krepi-target/kp-smp-concurrency.md#kp01-内核并发模型与锁方案) | 内核并发模型与锁方案 | krepi「SMP 内核与合并镜像」「证明：SMP 原语与并发后端」 | A3 | 0.2 |
| [KP02](../docs/research/krepi-target/kp-smp-concurrency.md#kp02-次核启动与-cpu-拓扑) | 次核启动与 CPU 拓扑 | krepi「SMP 内核与合并镜像」「CM5 板级支持」 | A3 | 0.3 |
| [KP03](../docs/research/krepi-target/kp-smp-concurrency.md#kp03-每-cpu-状态与跨核容量) | 每 CPU 状态与跨核容量 | krepi「SMP 内核与合并镜像」 | A3 | 0.3 |
| [KP04](../docs/research/krepi-target/kp-smp-concurrency.md#kp04-核间中断与跨核请求队列) | 核间中断与跨核请求队列 | krepi「SMP 内核与合并镜像」 | A3 | 0.3 |
| [KP05](../docs/research/krepi-target/kp-smp-concurrency.md#kp05-跨核调度机制与线程迁移) | 跨核调度机制与线程迁移 | krepi「SMP 内核与合并镜像」 | A3 | 0.3 |
| [KP06](../docs/research/krepi-target/kp-smp-concurrency.md#kp06-跨核-ipc等待futex-与上调) | 跨核 IPC、等待、futex 与上调 | krepi「SMP 内核与合并镜像」 | A3 | 0.3 |
| [KP07](../docs/research/krepi-target/kp-smp-concurrency.md#kp07-跨核强杀整组终止与撤权) | 跨核强杀、整组终止与撤权 | krepi「SMP 内核与合并镜像」 | A3 | 0.3 |
| [KP08](../docs/research/krepi-target/kp-smp-concurrency.md#kp08-带确认的-tlb-失效与跨核-asid) | 带确认的 TLB 失效与跨核 ASID | krepi「SMP 内核与合并镜像」 | A3 | 0.3 |
| [KP09](../docs/research/krepi-target/kp-smp-concurrency.md#kp09-跨核回收协议) | 跨核回收协议 | krepi「SMP 内核与合并镜像」 | A3 | 0.3 |
| [KP10](../docs/research/krepi-target/kp-smp-concurrency.md#kp10-合并镜像的设备-irq-路由与驱动绑核) | 合并镜像的设备 IRQ 路由与驱动绑核 | krepi「SMP 内核与合并镜像」 | A3、A1–A2 | 0.3 |
| [KP11](../docs/research/krepi-target/kp-smp-concurrency.md#kp11-cpu-亲和性与可用并行度) | CPU 亲和性与可用并行度 | krepi「SMP 内核与合并镜像」 | A3 | 0.3、0.7 |
| [KP12](../docs/research/krepi-target/kp-smp-concurrency.md#kp12-空闲核cpu-下线与在线拓扑) | 空闲核、CPU 下线与在线拓扑 | krepi「电源、热与生命周期设备」 | A3 | 0.5 |
| [KP13](../docs/research/krepi-target/kp-smp-concurrency.md#kp13-多核测试设施) | 多核测试设施 | krepi「SMP 内核与合并镜像」「质量与性能」 | A0–A1 | 0.3、0.5 |
| [KP14](../docs/research/krepi-target/kp-smp-concurrency.md#kp14-板上四核准入与-litmus) | 板上四核准入与 litmus | krepi「SMP 内核与合并镜像」「CM5 板级支持」 | A0 | 0.3 |
| [KP15](../docs/research/krepi-target/kp-smp-concurrency.md#kp15-共享结构的主机有界交错检查) | 共享结构的主机有界交错检查 | krepi「共享结构的主机有界交错检查」 | A0–A1 | 0.3 |
| [KP16](../docs/research/krepi-target/kp-smp-concurrency.md#kp16-并行-job-的内核支撑与嵌套额度) | 并行 Job 的内核支撑与嵌套额度 | krepi「并行作业，Python 与 Lean 首样例」 | A3、A2 | 并入 KS03、KS06、KP11 |
| [KP17](../docs/research/krepi-target/kp-smp-concurrency.md#kp17-多核收益验收) | 多核收益验收 | krepi「多核收益与满载交互」 | A0 | 0.5 |
| [KP18](../docs/research/krepi-target/kp-smp-concurrency.md#kp18-每核追踪与并发可观测性) | 每核追踪与并发可观测性 | krepi「SMP 内核与合并镜像」 | A0–A1 | 0.3、0.6 |
| [KP19](../docs/research/krepi-target/kp-smp-concurrency.md#kp19-并发原语的可证明设计与保证阶梯) | 并发原语的可证明设计与保证阶梯 | krepi「证明：SMP 原语与并发后端」 | A3 | 0.3 |
| [KP20](../docs/research/krepi-target/kp-smp-concurrency.md#kp20-跨核组合与进展的机制前提) | 跨核组合与进展的机制前提 | krepi「证明：SMP 组合与进展」 | A4 | 0.4 |

### BP 板级、固件与启动

BP01 至 BP21，共 21 个。范围：QEMU virt、Pi 5、CM5、kyto 载板整机；固件、EEPROM、BL31、PSCI、设备树、GIC、PCIe 与 RP1、单板单镜像、版本登记。其他板与指令集架构（第二种指令集架构 RISC-V 是 1.1 之后的具名目标，VENTUNO Q 与 ODROID-H5 只作设计范围登记，见目标全集的 [1.1 之后：登记](krepi-target-scope.md#11-之后登记)，[ADR-0065](../docs/decisions/0065-krepi-portability.md) 决策 1、2）现在不编代码；排入时板级代码落在本域，代码由排入的计划变更新编。研究文档：[krepi 目标域 BP：板级、固件与启动](../docs/research/krepi-target/bp-board-firmware-boot.md)。

| 代码 | 名称 | 所挂条目 | 验证等级 | 落点 |
| --- | --- | --- | --- | --- |
| [BP01](../docs/research/krepi-target/bp-board-firmware-boot.md#bp01-固件交接契约与各板冷入口) | 固件交接契约与各板冷入口 | krepi「CM5 板级支持」 | A3 | 0.2、浮动 |
| [BP02](../docs/research/krepi-target/bp-board-firmware-boot.md#bp02-异常向量故障记录与受控重启) | 异常向量、故障记录与受控重启 | krepi「SMP 内核与合并镜像」「电源、热与生命周期设备」 | A3 | 0.3、0.5 |
| [BP03](../docs/research/krepi-target/bp-board-firmware-boot.md#bp03-设备树解析与启动内存图的多板扩展) | 设备树解析与启动内存图的多板扩展 | krepi「CM5 板级支持」「SMP 内核与合并镜像」 | A3 | 0.2 |
| [BP04](../docs/research/krepi-target/bp-board-firmware-boot.md#bp04-板-crate-结构平台参数与换代约束) | 板 crate 结构、平台参数与换代约束 | krepi「CM5 板级支持」 | A1 | 0.2 |
| [BP05](../docs/research/krepi-target/bp-board-firmware-boot.md#bp05-中断控制器与计时器的板级支持) | 中断控制器与计时器的板级支持 | krepi「SMP 内核与合并镜像」「CM5 板级支持」 | A3 | 0.2 |
| [BP06](../docs/research/krepi-target/bp-board-firmware-boot.md#bp06-psci-与次核启动的板级事实) | PSCI 与次核启动的板级事实 | krepi「SMP 内核与合并镜像」「CM5 板级支持」「电源、热与生命周期设备」 | A3 | 0.3、浮动 |
| [BP07](../docs/research/krepi-target/bp-board-firmware-boot.md#bp07-pcie-与-rp1-链路及交接基线) | PCIe 与 RP1 链路及交接基线 | krepi「设备权限、输入与显示」「CM5 板级支持」「证明：设备授权与 IRQ 路由」 | A3 | 0.2 |
| [BP08](../docs/research/krepi-target/bp-board-firmware-boot.md#bp08-cpu-勘误登记与推测执行类缓解的边界) | CPU 勘误登记与推测执行类缓解的边界 | krepi「CM5 板级支持」 | A0 | 0.4 |
| [BP09](../docs/research/krepi-target/bp-board-firmware-boot.md#bp09-调试-uart-与早期控制台) | 调试 UART 与早期控制台 | krepi「CM5 板级支持」 | A3 | 0.4、浮动 |
| [BP10](../docs/research/krepi-target/bp-board-firmware-boot.md#bp10-启动镜像启动包与装载布局) | 启动镜像、启动包与装载布局 | krepi「CM5 板级支持」「存储栈」 | A0–A1 | 0.4、0.5 |
| [BP11](../docs/research/krepi-target/bp-board-firmware-boot.md#bp11-单板单镜像与合并镜像) | 单板单镜像与合并镜像 | krepi「SMP 内核与合并镜像」「CM5 板级支持」 | A2 | 0.3 |
| [BP12](../docs/research/krepi-target/bp-board-firmware-boot.md#bp12-cm5-的设备树共用核心每族-overlay-与选用) | CM5 的设备树：共用核心、每族 overlay 与选用 | krepi「CM5 板级支持」「翻盖整机的接入与验收」 | A1 | 0.4、浮动 |
| [BP13](../docs/research/krepi-target/bp-board-firmware-boot.md#bp13-cm5io-上的启动与冻结回归子集) | CM5IO 上的启动与冻结回归子集 | krepi「CM5 板级支持」 | A0 | 0.4、浮动 |
| [BP14](../docs/research/krepi-target/bp-board-firmware-boot.md#bp14-横握与翻盖整机的板级接入与复验) | 横握与翻盖整机的板级接入与复验 | krepi「整机验收」「翻盖整机的接入与验收」 | A0 | 0.6、1.1、浮动 |
| [BP15](../docs/research/krepi-target/bp-board-firmware-boot.md#bp15-版本登记表与整机配置管理) | 版本登记表与整机配置管理 | krepi「CM5 板级支持」「整机验收」 | A0–A1 | 0.2、0.6 |
| [BP16](../docs/research/krepi-target/bp-board-firmware-boot.md#bp16-hil-镜像投递被测载荷与板上证据通道) | HIL 镜像投递、被测载荷与板上证据通道 | krepi「CM5 板级支持」「整机验收」 | A0–A1 | 0.2、0.6 |
| [BP17](../docs/research/krepi-target/bp-board-firmware-boot.md#bp17-固件与实验台变更后的复验与回归分层) | 固件与实验台变更后的复验与回归分层 | krepi「CM5 板级支持」「整机验收」 | A0–A1 | 0.2、0.6 |
| [BP18](../docs/research/krepi-target/bp-board-firmware-boot.md#bp18-启动时间的测量与预算) | 启动时间的测量与预算 | krepi「CM5 板级支持」「整机验收」 | — | 0.4、0.6 |
| [BP19](../docs/research/krepi-target/bp-board-firmware-boot.md#bp19-启动与板级汇编unsafe-站点的证明对象) | 启动与板级汇编、unsafe 站点的证明对象 | krepi「证明：启动、板级汇编与 unsafe 站点」 | A3 | 0.3 |
| [BP20](../docs/research/krepi-target/bp-board-firmware-boot.md#bp20-入口缓存维护范围与固件一致性约定) | 入口缓存维护范围与固件一致性约定 | krepi「证明：cache/TLB 原语与缓存维护范围」 | A3 | 0.3、浮动 |
| [BP21](../docs/research/krepi-target/bp-board-firmware-boot.md#bp21-发布声明里的板级可信项与配置矩阵) | 发布声明里的板级可信项与配置矩阵 | krepi「证明：二进制对应与发布声明」 | — | 0.6 |

### DV 驱动框架、设备授权与设备服务

DV01 至 DV24，共 24 个。范围：EL0 驱动的设备权限、IRQ 投递、无 IOMMU 的 DMA 授权与排空、总线权限、USB、显示与输入设备服务、产品屏与键盘、采集盒的主机侧。研究文档：[krepi 目标域 DV：驱动框架、设备授权与设备服务](../docs/research/krepi-target/dv-drivers-device-services.md)。

| 代码 | 名称 | 所挂条目 | 验证等级 | 落点 |
| --- | --- | --- | --- | --- |
| [DV01](../docs/research/krepi-target/dv-drivers-device-services.md#dv01-设备目录与完整设备授权) | 设备目录与完整设备授权 | krepi「设备权限、输入与显示」 | A3 | 0.2 |
| [DV02](../docs/research/krepi-target/dv-drivers-device-services.md#dv02-irq-投递的完整协议与首个中断配置) | IRQ 投递的完整协议与首个中断配置 | krepi「设备权限、输入与显示」「SMP 内核与合并镜像」 | A3 | 0.2 |
| [DV03](../docs/research/krepi-target/dv-drivers-device-services.md#dv03-dma-缓冲对象封存总线地址与缓存维护) | DMA 缓冲对象：封存、总线地址与缓存维护 | krepi「设备权限、输入与显示」 | A3 | 0.2 |
| [DV04](../docs/research/krepi-target/dv-drivers-device-services.md#dv04-dma-的停止读回排空隔离与恢复方) | DMA 的停止、读回、排空、隔离与恢复方 | krepi「设备权限、输入与显示」 | A3、A2 | 0.2 |
| [DV05](../docs/research/krepi-target/dv-drivers-device-services.md#dv05-rp1-总线管理域pcie-入站窗口与-bus-master) | RP1 总线管理域、PCIe 入站窗口与 bus master | krepi「设备权限、输入与显示」 | A2 | 0.2 |
| [DV06](../docs/research/krepi-target/dv-drivers-device-services.md#dv06-dma-路径的逐项核验与-iommu-的处置) | DMA 路径的逐项核验与 IOMMU 的处置 | krepi「设备权限、输入与显示」 | A0 | 0.2 |
| [DV07](../docs/research/krepi-target/dv-drivers-device-services.md#dv07-受信固件-mailbox-服务) | 受信固件 mailbox 服务 | krepi「设备权限、输入与显示」 | A2 | 0.2 |
| [DV08](../docs/research/krepi-target/dv-drivers-device-services.md#dv08-驱动运行库生命周期与重启恢复) | 驱动运行库、生命周期与重启恢复 | krepi「设备权限、输入与显示」 | A1 | 0.2 |
| [DV09](../docs/research/krepi-target/dv-drivers-device-services.md#dv09-驱动的共享队列协议) | 驱动的共享队列协议 | krepi「设备权限、输入与显示」「EL0 可信基可执行规格」 | A2 | 0.2 |
| [DV10](../docs/research/krepi-target/dv-drivers-device-services.md#dv10-显示设备服务) | 显示设备服务 | krepi「设备权限、输入与显示」 | A2 | 0.2 |
| [DV11](../docs/research/krepi-target/dv-drivers-device-services.md#dv11-开发显示驱动) | 开发显示驱动 | krepi「设备权限、输入与显示」 | A2 | 0.2 |
| [DV12](../docs/research/krepi-target/dv-drivers-device-services.md#dv12-输入设备服务与保留停止键) | 输入设备服务与保留停止键 | krepi「设备权限、输入与显示」 | A1 | 0.2 |
| [DV13](../docs/research/krepi-target/dv-drivers-device-services.md#dv13-最小恢复客户端与持有者交接) | 最小恢复客户端与持有者交接 | krepi「设备权限、输入与显示」「安全生命周期」 | A1 | 0.2、0.6 |
| [DV14](../docs/research/krepi-target/dv-drivers-device-services.md#dv14-usb-主机栈xhci-与枚举) | USB 主机栈：xHCI 与枚举 | krepi「设备权限、输入与显示」「CM5 板级支持」 | A2 | 0.2 |
| [DV15](../docs/research/krepi-target/dv-drivers-device-services.md#dv15-usb-设备类驱动) | USB 设备类驱动 | krepi「设备权限、输入与显示」 | A1 | 0.2、0.6、0.9 |
| [DV16](../docs/research/krepi-target/dv-drivers-device-services.md#dv16-产品屏驱动与背光机制) | 产品屏驱动与背光机制 | krepi「设备权限、输入与显示」「产品屏与键盘驱动」「翻盖整机的接入与验收」「电源、热与生命周期设备」 | A2 | 0.6、浮动 |
| [DV17](../docs/research/krepi-target/dv-drivers-device-services.md#dv17-产品键盘驱动) | 产品键盘驱动 | krepi「设备权限、输入与显示」「产品屏与键盘驱动」「翻盖整机的接入与验收」 | A1 | 0.6、浮动 |
| [DV18](../docs/research/krepi-target/dv-drivers-device-services.md#dv18-存储控制器驱动) | 存储控制器驱动 | krepi「设备权限、输入与显示」「存储栈」 | A2 | 0.2、0.5 |
| [DV19](../docs/research/krepi-target/dv-drivers-device-services.md#dv19-低速外设驱动与-pinmuxgpio-服务) | 低速外设驱动与 pinmux/GPIO 服务 | krepi「CM5 板级支持」「SMP 内核与合并镜像」「线程化运行时、熵与挂钟」「电源、热与生命周期设备」 | A1 | 0.2、0.5 |
| [DV20](../docs/research/krepi-target/dv-drivers-device-services.md#dv20-网络控制器与-usb-设备模式控制器驱动) | 网络控制器与 USB 设备模式控制器驱动 | krepi「网络与 TLS」 | A2 | 0.7 |
| [DV21](../docs/research/krepi-target/dv-drivers-device-services.md#dv21-采集盒的主机侧) | 采集盒的主机侧 | krepi「采集、外设控制与小组件」 | A1 | 0.9 |
| [DV22](../docs/research/krepi-target/dv-drivers-device-services.md#dv22-设备证据通道设备端口胶水与诊断载荷) | 设备证据通道、设备端口胶水与诊断载荷 | krepi「设备权限、输入与显示」「R04 交互闭环」「整机验收」「桌面联合验收」「翻盖整机的接入与验收」 | A0 | 0.2、0.6、0.9、浮动 |
| [DV23](../docs/research/krepi-target/dv-drivers-device-services.md#dv23-证明设备授权与-irq-路由) | 证明：设备授权与 IRQ 路由 | krepi「证明：设备授权与 IRQ 路由」 | A3 | 0.2 |
| [DV24](../docs/research/krepi-target/dv-drivers-device-services.md#dv24-证明与规格dma-authority-与-el0-可信基驱动) | 证明与规格：dma-authority 与 EL0 可信基驱动 | krepi「证明：内存、页表、设备与 DMA」「EL0 可信基可执行规格」 | A3、A2 | 0.3 |

### PW 电源、热与生命周期设备

PW01 至 PW21，共 21 个。范围：温控与风扇、调频与空闲、PMIC、电池与充电、RTC、看门狗、电源键与合盖、挂起、关机与复位、能耗测量。研究文档：[krepi 目标域 PW：电源、热与生命周期设备](../docs/research/krepi-target/pw-power-thermal-lifecycle.md)。

| 代码 | 名称 | 所挂条目 | 验证等级 | 落点 |
| --- | --- | --- | --- | --- |
| [PW01](../docs/research/krepi-target/pw-power-thermal-lifecycle.md#pw01-pi-5-最小温控切片温度采样风扇与安全转速) | Pi 5 最小温控切片：温度采样、风扇与安全转速 | krepi「SMP 内核与合并镜像」 | A1 | 0.3 |
| [PW02](../docs/research/krepi-target/pw-power-thermal-lifecycle.md#pw02-cm5-的温控切片与电源热事实的板上核对) | CM5 的温控切片与电源、热事实的板上核对 | krepi「CM5 板级支持」 | A1、A0 | 0.4、浮动 |
| [PW03](../docs/research/krepi-target/pw-power-thermal-lifecycle.md#pw03-温控参数热特性数据阈值动作表与按外壳复核) | 温控参数：热特性数据、阈值动作表与按外壳复核 | krepi「SMP 内核与合并镜像」「电源、热与生命周期设备」 | A0–A1 | 0.2、0.6 |
| [PW04](../docs/research/krepi-target/pw-power-thermal-lifecycle.md#pw04-热策略过热降级与风扇失效处置) | 热策略：过热降级与风扇失效处置 | krepi「电源、热与生命周期设备」 | A1 | 0.6 |
| [PW05](../docs/research/krepi-target/pw-power-thermal-lifecycle.md#pw05-功率上限与能量降级的限制器) | 功率上限与能量降级的限制器 | krepi「电源、热与生命周期设备」 | A1 | 0.6 |
| [PW06](../docs/research/krepi-target/pw-power-thermal-lifecycle.md#pw06-处理器空闲的计量与观测) | 处理器空闲的计量与观测 | krepi「电源、热与生命周期设备」 | A3 | 并入 KS14、KS17 |
| [PW07](../docs/research/krepi-target/pw-power-thermal-lifecycle.md#pw07-处理器频率档位与空闲降档) | 处理器频率档位与空闲降档 | krepi「电源、热与生命周期设备」 | A1 | 0.5 |
| [PW08](../docs/research/krepi-target/pw-power-thermal-lifecycle.md#pw08-受权的关机与复位调用) | 受权的关机与复位调用 | krepi「电源、热与生命周期设备」 | A3 | 0.5 |
| [PW09](../docs/research/krepi-target/pw-power-thermal-lifecycle.md#pw09-受控关机的编排与-power-ready-协议) | 受控关机的编排与 power-ready 协议 | krepi「电源、热与生命周期设备」「存储栈」 | A2、A1 | 0.6 |
| [PW10](../docs/research/krepi-target/pw-power-thermal-lifecycle.md#pw10-硬件看门狗与挂死恢复) | 硬件看门狗与挂死恢复 | krepi「电源、热与生命周期设备」 | A1、A2 | 0.5 |
| [PW11](../docs/research/krepi-target/pw-power-thermal-lifecycle.md#pw11-电源键与载板电源事件) | 电源键与载板电源事件 | krepi「电源、热与生命周期设备」 | A1 | 0.5 |
| [PW12](../docs/research/krepi-target/pw-power-thermal-lifecycle.md#pw12-电池与充电读数告警与低电处置) | 电池与充电：读数、告警与低电处置 | krepi「电源、热与生命周期设备」 | A1 | 0.6 |
| [PW13](../docs/research/krepi-target/pw-power-thermal-lifecycle.md#pw13-电源管理服务状态机与对外接口) | 电源管理服务：状态机与对外接口 | krepi「电源、热与生命周期设备」 | A1 | 0.6 |
| [PW14](../docs/research/krepi-target/pw-power-thermal-lifecycle.md#pw14-背光与熄屏的执行接口) | 背光与熄屏的执行接口 | krepi「电源、热与生命周期设备」 | A1 | 0.6 |
| [PW15](../docs/research/krepi-target/pw-power-thermal-lifecycle.md#pw15-自动休眠空闲关屏保存关机与唤醒) | 自动休眠：空闲关屏、保存关机与唤醒 | krepi「电源、热与生命周期设备」 | A1 | 0.6 |
| [PW16](../docs/research/krepi-target/pw-power-thermal-lifecycle.md#pw16-实时时钟挂钟来源与闹钟唤醒) | 实时时钟、挂钟来源与闹钟唤醒 | krepi「线程化运行时、熵与挂钟」「CM5 板级支持」「电源、热与生命周期设备」 | A1 | 0.2、0.5 |
| [PW17](../docs/research/krepi-target/pw-power-thermal-lifecycle.md#pw17-合盖事件与翻盖的休眠唤醒) | 合盖事件与翻盖的休眠唤醒 | krepi「翻盖整机的接入与验收」「电源、热与生命周期设备」 | A1 | 浮动 |
| [PW18](../docs/research/krepi-target/pw-power-thermal-lifecycle.md#pw18-平台状态遥测与测量负载) | 平台状态遥测与测量负载 | krepi「SMP 内核与合并镜像」「电源、热与生命周期设备」 | A0–A1 | 0.3、0.6 |
| [PW19](../docs/research/krepi-target/pw-power-thermal-lifecycle.md#pw19-整机热电源与能耗验收) | 整机热、电源与能耗验收 | krepi「整机验收」 | A0 | 0.6 |
| [PW20](../docs/research/krepi-target/pw-power-thermal-lifecycle.md#pw20-续航待机与翻盖冻结候选的验收) | 续航、待机与翻盖冻结候选的验收 | krepi「整机验收」「翻盖整机的接入与验收」「1.0 联合验收与整机流程」 | A0 | 0.6、浮动 |
| [PW21](../docs/research/krepi-target/pw-power-thermal-lifecycle.md#pw21-电源内核入口的证明本域契约与发布声明) | 电源内核入口的证明、本域契约与发布声明 | krepi「电源、热与生命周期设备」「证明：创建通路、调度调整与关机复位入口」 | A3、A2、A1 | 0.5 |

### ST 存储栈、文件系统与持久化

ST01 至 ST20，共 20 个。范围：块层、SD、eMMC、NVMe、只读系统映像、VFS、可写文件系统与断电恢复、文档持久化、交换用格式。研究文档：[krepi 目标域 ST：存储栈、文件系统与持久化](../docs/research/krepi-target/st-storage-filesystems.md)。

| 代码 | 名称 | 所挂条目 | 验证等级 | 落点 |
| --- | --- | --- | --- | --- |
| [ST01](../docs/research/krepi-target/st-storage-filesystems.md#st01-块服务协议块会话与写入授予) | 块服务协议、块会话与写入授予 | krepi「存储栈」「安全生命周期」「EL0 可信基可执行规格」 | A2 | 0.5 |
| [ST02](../docs/research/krepi-target/st-storage-filesystems.md#st02-介质写入规则与写屏障) | 介质写入规则与写屏障 | krepi「存储栈」 | A2 | 0.5 |
| [ST03](../docs/research/krepi-target/st-storage-filesystems.md#st03-介质分区布局与容量预算) | 介质分区布局与容量预算 | krepi「存储栈」「安全生命周期」 | A0–A1 | 0.5 |
| [ST04](../docs/research/krepi-target/st-storage-filesystems.md#st04-只读系统映像卷的格式与主机生成工具) | 只读系统映像卷的格式与主机生成工具 | krepi「存储栈」 | A2、A0–A1 | 0.5 |
| [ST05](../docs/research/krepi-target/st-storage-filesystems.md#st05-只读映像服务读取时校验供页与执行权) | 只读映像服务：读取时校验、供页与执行权 | krepi「存储栈」「EL0 可信基可执行规格」 | A2 | 0.5 |
| [ST06](../docs/research/krepi-target/st-storage-filesystems.md#st06-从只读卷装载与卷的内容) | 从只读卷装载与卷的内容 | krepi「存储栈」 | A2 | 0.5 |
| [ST07](../docs/research/krepi-target/st-storage-filesystems.md#st07-已安装包的存放与大件内容) | 已安装包的存放与大件内容 | krepi「存储栈」「安全生命周期」 | A2、A1 | 0.6 |
| [ST08](../docs/research/krepi-target/st-storage-filesystems.md#st08-文件服务协议与-vfs-核心) | 文件服务协议与 VFS 核心 | krepi「存储栈」 | A1 | 0.5 |
| [ST09](../docs/research/krepi-target/st-storage-filesystems.md#st09-命名空间挂载与目录授权) | 命名空间、挂载与目录授权 | krepi「存储栈」 | A1 | 0.5 |
| [ST10](../docs/research/krepi-target/st-storage-filesystems.md#st10-内存后端tmpfs临时目录与-memfd) | 内存后端：tmpfs、临时目录与 memfd | krepi「存储栈」「Linux 兼容」 | A1 | 0.5、0.9 |
| [ST11](../docs/research/krepi-target/st-storage-filesystems.md#st11-可写卷的盘上格式与文件系统服务) | 可写卷的盘上格式与文件系统服务 | krepi「存储栈」 | A1 | 0.6 |
| [ST12](../docs/research/krepi-target/st-storage-filesystems.md#st12-提交耐久语义与恢复) | 提交、耐久语义与恢复 | krepi「存储栈」 | A1 | 0.6 |
| [ST13](../docs/research/krepi-target/st-storage-filesystems.md#st13-消费者文件语义) | 消费者文件语义 | krepi「存储栈」「原生 POSIX/GNU」 | A1 | 0.6、0.7 |
| [ST14](../docs/research/krepi-target/st-storage-filesystems.md#st14-配额容量查询与空间管理) | 配额、容量查询与空间管理 | krepi「存储栈」 | A1 | 0.6 |
| [ST15](../docs/research/krepi-target/st-storage-filesystems.md#st15-断电注入与崩溃一致性测试) | 断电注入与崩溃一致性测试 | krepi「存储栈」 | — | 0.6 |
| [ST16](../docs/research/krepi-target/st-storage-filesystems.md#st16-掉电预警关机次序与写屏障时间) | 掉电预警、关机次序与写屏障时间 | krepi「存储栈」「电源、热与生命周期设备」 | A1 | 0.6 |
| [ST17](../docs/research/krepi-target/st-storage-filesystems.md#st17-文档与工作区的持久化布局及过渡格式迁移) | 文档与工作区的持久化布局及过渡格式迁移 | krepi「文档服务与应用平台」「存储栈」 | A1 | 0.2、0.6 |
| [ST18](../docs/research/krepi-target/st-storage-filesystems.md#st18-主机交换卷与可移动块设备) | 主机交换卷与可移动块设备 | krepi「电脑伴侣与交换」 | A1 | 0.8、0.9 |
| [ST19](../docs/research/krepi-target/st-storage-filesystems.md#st19-备份与恢复的存储一侧) | 备份与恢复的存储一侧 | krepi「电脑伴侣与交换」 | A1 | 0.9 |
| [ST20](../docs/research/krepi-target/st-storage-filesystems.md#st20-介质健康离线检查与修复工具) | 介质健康、离线检查与修复工具 | krepi「存储栈」 | A0–A1 | 0.6、0.9 |

### SL 安全生命周期

SL01 至 SL24，共 24 个。范围：威胁模型、启动信任、签名与防回滚、更新与恢复、包与安装登记、密钥与熵、受限模式、发布 profile 与可信基声明。研究文档：[krepi 目标域 SL：安全生命周期](../docs/research/krepi-target/sl-security-lifecycle.md)。

| 代码 | 名称 | 所挂条目 | 验证等级 | 落点 |
| --- | --- | --- | --- | --- |
| [SL01](../docs/research/krepi-target/sl-security-lifecycle.md#sl01-威胁模型的维护与按版扩展) | 威胁模型的维护与按版扩展 | 每版例行（威胁模型的按版更新） | — | 0.2、0.6、0.8、0.9 |
| [SL02](../docs/research/krepi-target/sl-security-lifecycle.md#sl02-保密性与信息流边界的落点) | 保密性与信息流边界的落点 | 写进 ADR-0052 决策 31 | — | 不排 |
| [SL03](../docs/research/krepi-target/sl-security-lifecycle.md#sl03-熵服务与健康测试) | 熵服务与健康测试 | krepi「线程化运行时、熵与挂钟」 | A1 | 0.2 |
| [SL04](../docs/research/krepi-target/sl-security-lifecycle.md#sl04-执行授权策略与代码来源分级) | 执行授权策略与代码来源分级 | krepi「安全生命周期」「内存对象 v2」 | A2 | 0.4、0.6、0.8、0.9 |
| [SL05](../docs/research/krepi-target/sl-security-lifecycle.md#sl05-统一策略检查点与会话使用策略) | 统一策略检查点与会话使用策略 | krepi「文档服务与应用平台」「安全生命周期」 | A2 | 0.2、0.6 |
| [SL06](../docs/research/krepi-target/sl-security-lifecycle.md#sl06-签名清单格式与验证组件) | 签名清单格式与验证组件 | krepi「安全生命周期」 | A2 | 0.5 |
| [SL07](../docs/research/krepi-target/sl-security-lifecycle.md#sl07-批准记录版本下限与防回滚状态) | 批准记录、版本下限与防回滚状态 | krepi「安全生命周期」 | A2 | 0.5 |
| [SL08](../docs/research/krepi-target/sl-security-lifecycle.md#sl08-更新包与更新者) | 更新包与更新者 | krepi「安全生命周期」 | A2 | 0.6 |
| [SL09](../docs/research/krepi-target/sl-security-lifecycle.md#sl09-ab-选择试运行与健康确认) | A/B 选择、试运行与健康确认 | krepi「安全生命周期」 | A2 | 0.4、0.6 |
| [SL10](../docs/research/krepi-target/sl-security-lifecycle.md#sl10-固件与引导-eeprom-的更新路径) | 固件与引导 EEPROM 的更新路径 | krepi「安全生命周期」 | A1、A2 | 0.6 |
| [SL11](../docs/research/krepi-target/sl-security-lifecycle.md#sl11-恢复介质与恢复流程) | 恢复介质与恢复流程 | krepi「安全生命周期」 | A1 | 0.6、待定 |
| [SL12](../docs/research/krepi-target/sl-security-lifecycle.md#sl12-启动信任与启动时认证的决定) | 启动信任与启动时认证的决定 | krepi「安全生命周期」 | — | 0.6 |
| [SL13](../docs/research/krepi-target/sl-security-lifecycle.md#sl13-签名包的格式验证与发布者密钥) | 签名包的格式、验证与发布者密钥 | krepi「安全生命周期」 | A2 | 0.6 |
| [SL14](../docs/research/krepi-target/sl-security-lifecycle.md#sl14-安装卸载事务与安装登记) | 安装卸载事务与安装登记 | krepi「安全生命周期」 | A2 | 0.6 |
| [SL15](../docs/research/krepi-target/sl-security-lifecycle.md#sl15-设备所有者的开放路径) | 设备所有者的开放路径 | krepi「安全生命周期」 | A0–A1、A2 | 0.6 |
| [SL16](../docs/research/krepi-target/sl-security-lifecycle.md#sl16-受信密钥服务与能力契约) | 受信密钥服务与能力契约 | krepi「安全生命周期」 | A2 | 0.6、待定 |
| [SL17](../docs/research/krepi-target/sl-security-lifecycle.md#sl17-受限模式进入执行退出与核对) | 受限模式：进入、执行、退出与核对 | krepi「安全生命周期」 | A2 | 0.6 |
| [SL18](../docs/research/krepi-target/sl-security-lifecycle.md#sl18-更新恢复与安全状态的查询和动作接口) | 更新、恢复与安全状态的查询和动作接口 | krepi「安全生命周期」 | A1 | 0.6 |
| [SL19](../docs/research/krepi-target/sl-security-lifecycle.md#sl19-联网之后的信任信任库时间与远程分发) | 联网之后的信任：信任库、时间与远程分发 | krepi「网络与 TLS」 | A1 | 0.7 |
| [SL20](../docs/research/krepi-target/sl-security-lifecycle.md#sl20-本域-el0-可信基的可执行规格) | 本域 EL0 可信基的可执行规格 | krepi「EL0 可信基可执行规格」 | A2 | 0.6 |
| [SL21](../docs/research/krepi-target/sl-security-lifecycle.md#sl21-更新与恢复的验收与断电注入) | 更新与恢复的验收与断电注入 | krepi「安全生命周期」 | — | 0.6 |
| [SL22](../docs/research/krepi-target/sl-security-lifecycle.md#sl22-发布-profile可信基清单与声明的安全部分) | 发布 profile、可信基清单与声明的安全部分 | krepi「证明：二进制对应与发布声明」 | — | 0.2、0.6、0.8、0.9 |
| [SL23](../docs/research/krepi-target/sl-security-lifecycle.md#sl23-发布签名供应链与许可合规) | 发布签名、供应链与许可合规 | krepi「安全生命周期」 | — | 0.5 |
| [SL24](../docs/research/krepi-target/sl-security-lifecycle.md#sl24-发布之后的安全维护) | 发布之后的安全维护 | krepi「1.0 联合验收与整机流程」 | — | 0.6、1.0 |

### AP 应用平台服务

AP01 至 AP25，共 25 个。范围：常驻 root 与服务拓扑、Job 服务、文档服务与类型化共享值、应用登记与生命周期、SDK 与平台 ABI 稳定契约、诊断与日志、采集与外设控制服务、学习活动的系统侧。研究文档：[krepi 目标域 AP：应用平台服务](../docs/research/krepi-target/ap-application-platform-services.md)。

| 代码 | 名称 | 所挂条目 | 验证等级 | 落点 |
| --- | --- | --- | --- | --- |
| [AP01](../docs/research/krepi-target/ap-application-platform-services.md#ap01-常驻-root服务清单与名册) | 常驻 root、服务清单与名册 | krepi「文档服务与应用平台」「EL0 可信基可执行规格」 | A2、A1 | 0.2、0.6 |
| [AP02](../docs/research/krepi-target/ap-application-platform-services.md#ap02-服务恢复与受管重启) | 服务恢复与受管重启 | krepi「文档服务与应用平台」 | A1 | 0.2 |
| [AP03](../docs/research/krepi-target/ap-application-platform-services.md#ap03-supervisor-控制端点与受限停止) | supervisor 控制端点与受限停止 | krepi「文档服务与应用平台」「设备权限、输入与显示」 | A1 | 0.2 |
| [AP04](../docs/research/krepi-target/ap-application-platform-services.md#ap04-job-协议请求事件流与终态) | Job 协议：请求、事件流与终态 | krepi「文档服务与应用平台」「R04 交互闭环」 | A1 | 0.2 |
| [AP05](../docs/research/krepi-target/ap-application-platform-services.md#ap05-取消强制停止与-worker-回收) | 取消、强制停止与 worker 回收 | krepi「线程、等待、上调与用户拷贝」「EL0 可信基可执行规格」 | A2 | 0.2、0.5 |
| [AP06](../docs/research/krepi-target/ap-application-platform-services.md#ap06-job-的预算记账与内存上限) | Job 的预算、记账与内存上限 | krepi「并行作业，Python 与 Lean 首样例」 | A1 | 0.2、0.6 |
| [AP07](../docs/research/krepi-target/ap-application-platform-services.md#ap07-并行-job-与嵌套额度) | 并行 Job 与嵌套额度 | krepi「并行作业，Python 与 Lean 首样例」 | A1 | 0.4 |
| [AP08](../docs/research/krepi-target/ap-application-platform-services.md#ap08-文档模型作用域与内部格式) | 文档模型、作用域与内部格式 | krepi「文档服务与应用平台」 | A1 | 0.2 |
| [AP09](../docs/research/krepi-target/ap-application-platform-services.md#ap09-类型化共享值与值表示登记) | 类型化共享值与值表示登记 | krepi「文档服务与应用平台」 | A1 | 0.4、0.9 |
| [AP10](../docs/research/krepi-target/ap-application-platform-services.md#ap10-受控重算依赖图与提交历史) | 受控重算、依赖图与提交历史 | krepi「文档服务与应用平台」 | A1 | 0.4 |
| [AP11](../docs/research/krepi-target/ap-application-platform-services.md#ap11-语言运行时与文档job-的接合) | 语言运行时与文档、Job 的接合 | krepi「并行作业，Python 与 Lean 首样例」「完整 CPython 生态」「Lean 与形式化工作台」 | A1 | 0.4、0.8 |
| [AP12](../docs/research/krepi-target/ap-application-platform-services.md#ap12-应用登记与生命周期) | 应用登记与生命周期 | krepi「文档服务与应用平台」「安全生命周期」 | A1 | 0.2、0.6 |
| [AP13](../docs/research/krepi-target/ap-application-platform-services.md#ap13-系统配置区与-powerbox-转授) | 系统配置区与 powerbox 转授 | krepi「文档服务与应用平台」 | A1 | 0.4、0.6 |
| [AP14](../docs/research/krepi-target/ap-application-platform-services.md#ap14-kosmo-集成入口与一致性测试) | kosmo 集成入口与一致性测试 | krepi「R04 交互闭环」「桌面联合验收」 | A0–A1 | 0.2、0.9 |
| [AP15](../docs/research/krepi-target/ap-application-platform-services.md#ap15-主机-os-后端) | 主机 OS 后端 | krepi「R04 交互闭环」 | A0–A1 | 0.4 |
| [AP16](../docs/research/krepi-target/ap-application-platform-services.md#ap16-r04-闭环与整机流程的系统一侧) | R04 闭环与整机流程的系统一侧 | krepi「R04 交互闭环」「文档服务与应用平台」「整机验收」「1.0 联合验收与整机流程」 | A0 | 0.2、0.6、1.0 |
| [AP17](../docs/research/krepi-target/ap-application-platform-services.md#ap17-平台-sdk-与应用打包) | 平台 SDK 与应用打包 | krepi「平台 ABI/SDK v1 稳定契约」 | A0–A1 | 0.8 |
| [AP18](../docs/research/krepi-target/ap-application-platform-services.md#ap18-服务协议的线格式与版本协商) | 服务协议的线格式与版本协商 | krepi「文档服务与应用平台」 | A1 | 0.2 |
| [AP19](../docs/research/krepi-target/ap-application-platform-services.md#ap19-稳定契约-v1-与合规测试) | 稳定契约 v1 与合规测试 | krepi「平台 ABI/SDK v1 稳定契约」 | A0–A1 | 0.8 |
| [AP20](../docs/research/krepi-target/ap-application-platform-services.md#ap20-诊断故障记录日志与追踪) | 诊断：故障记录、日志与追踪 | krepi「文档服务与应用平台」 | A1 | 0.2、0.6 |
| [AP21](../docs/research/krepi-target/ap-application-platform-services.md#ap21-采集与设备流服务) | 采集与设备流服务 | krepi「采集、外设控制与小组件」 | A1 | 0.9 |
| [AP22](../docs/research/krepi-target/ap-application-platform-services.md#ap22-受控-io-sdk) | 受控 I/O SDK | krepi「采集、外设控制与小组件」 | A1 | 0.9 |
| [AP23](../docs/research/krepi-target/ap-application-platform-services.md#ap23-小组件脚本运行时) | 小组件脚本运行时 | krepi「采集、外设控制与小组件」 | A1 | 0.9 |
| [AP24](../docs/research/krepi-target/ap-application-platform-services.md#ap24-学习活动本地作答与自检) | 学习活动：本地作答与自检 | krepi「本地作答与自检」 | A1 | 0.9 |
| [AP25](../docs/research/krepi-target/ap-application-platform-services.md#ap25-学习活动教师端与课堂交换的文档语义) | 学习活动：教师端与课堂、交换的文档语义 | krepi「教师端与课堂」「电脑伴侣与交换」 | A1 | 0.9 |

### NW 网络、TLS、电脑伴侣与交换

NW01 至 NW24，共 24 个。范围：网络栈、套接字、以太网与无线、DNS 与时间同步、TLS 与信任库、USB 设备模式、数据交换。研究文档：[krepi 目标域 NW：网络、TLS、电脑伴侣与交换](../docs/research/krepi-target/nw-network-tls-companion.md)。

| 代码 | 名称 | 所挂条目 | 验证等级 | 落点 |
| --- | --- | --- | --- | --- |
| [NW01](../docs/research/krepi-target/nw-network-tls-companion.md#nw01-连接方式的落实与产品联网路径) | 连接方式的落实与产品联网路径 | krepi「网络与 TLS」 | — | 不排 |
| [NW02](../docs/research/krepi-target/nw-network-tls-companion.md#nw02-协议栈tls-库与信任库的选型) | 协议栈、TLS 库与信任库的选型 | krepi「网络与 TLS」 | — | 0.7 |
| [NW03](../docs/research/krepi-target/nw-network-tls-companion.md#nw03-网络威胁对照与权限模型) | 网络威胁对照与权限模型 | krepi「网络与 TLS」 | A1 | 0.7 |
| [NW04](../docs/research/krepi-target/nw-network-tls-companion.md#nw04-网络服务核心协议栈集成ipv4tcp-与-udp) | 网络服务核心：协议栈集成、IPv4、TCP 与 UDP | krepi「网络与 TLS」 | A1 | 0.7 |
| [NW05](../docs/research/krepi-target/nw-network-tls-companion.md#nw05-套接字会话libc-适配与就绪通知) | 套接字会话、libc 适配与就绪通知 | krepi「网络与 TLS」 | A1 | 0.7 |
| [NW06](../docs/research/krepi-target/nw-network-tls-companion.md#nw06-地址配置ipv6-与-dns-解析) | 地址配置、IPv6 与 DNS 解析 | krepi「网络与 TLS」 | A1 | 0.7 |
| [NW07](../docs/research/krepi-target/nw-network-tls-companion.md#nw07-网络校时与时间未设定状态) | 网络校时与时间未设定状态 | krepi「网络与 TLS」 | A1 | 0.7 |
| [NW08](../docs/research/krepi-target/nw-network-tls-companion.md#nw08-qemu-虚拟网卡接入与网络测试设施) | QEMU 虚拟网卡接入与网络测试设施 | krepi「网络与 TLS」 | A1 | 0.7 |
| [NW09](../docs/research/krepi-target/nw-network-tls-companion.md#nw09-有线以太网的接入与板型覆盖) | 有线以太网的接入与板型覆盖 | krepi「网络与 TLS」 | A1 | 0.7 |
| [NW10](../docs/research/krepi-target/nw-network-tls-companion.md#nw10-无线局域网固件关联与认证) | 无线局域网：固件、关联与认证 | krepi「网络与 TLS」 | A1 | 0.8 |
| [NW11](../docs/research/krepi-target/nw-network-tls-companion.md#nw11-无线的验收与-hil-证据) | 无线的验收与 HIL 证据 | krepi「网络与 TLS」 | — | 0.8 |
| [NW12](../docs/research/krepi-target/nw-network-tls-companion.md#nw12-usb-设备模式的功能层) | USB 设备模式的功能层 | krepi「网络与 TLS」「电脑伴侣与交换」 | A1 | 0.8、0.9 |
| [NW13](../docs/research/krepi-target/nw-network-tls-companion.md#nw13-蓝牙的范围与最小主机栈) | 蓝牙的范围与最小主机栈 | krepi「网络与 TLS」 | A1 | 不排 |
| [NW14](../docs/research/krepi-target/nw-network-tls-companion.md#nw14-tls-库与密码库的移植) | TLS 库与密码库的移植 | krepi「网络与 TLS」 | A0–A1 | 0.7 |
| [NW15](../docs/research/krepi-target/nw-network-tls-companion.md#nw15-证书校验与信任库的装配) | 证书校验与信任库的装配 | krepi「网络与 TLS」 | A1 | 0.7 |
| [NW16](../docs/research/krepi-target/nw-network-tls-companion.md#nw16-语言生态与工具的联网接线) | 语言生态与工具的联网接线 | krepi「网络与 TLS」「完整 CPython 生态」「Lean 与形式化工作台」 | A1 | 0.8 |
| [NW17](../docs/research/krepi-target/nw-network-tls-companion.md#nw17-联网与恢复联合验收和网络兼容矩阵) | 联网与恢复联合验收和网络兼容矩阵 | krepi「网络与 TLS」 | — | 0.8 |
| [NW18](../docs/research/krepi-target/nw-network-tls-companion.md#nw18-if-16-交换协议与规格) | IF-16 交换协议与规格 | krepi「电脑伴侣与交换」 | A1 | 0.9 |
| [NW19](../docs/research/krepi-target/nw-network-tls-companion.md#nw19-交换服务授权分层校验与受限模式) | 交换服务：授权分层、校验与受限模式 | krepi「电脑伴侣与交换」 | A1 | 0.9 |
| [NW20](../docs/research/krepi-target/nw-network-tls-companion.md#nw20-备份恢复截图与报告导出及伴侣之前的数据通路) | 备份恢复、截图与报告导出，及伴侣之前的数据通路 | krepi「电脑伴侣与交换」 | A1 | 0.9 |
| [NW21](../docs/research/krepi-target/nw-network-tls-companion.md#nw21-电脑端组件与主机侧的对齐) | 电脑端组件与主机侧的对齐 | krepi「电脑伴侣与交换」 | A1 | 0.9 |
| [NW22](../docs/research/krepi-target/nw-network-tls-companion.md#nw22-课堂分发与回收的传输) | 课堂分发与回收的传输 | krepi「教师端与课堂」 | A1 | 1.1 |
| [NW23](../docs/research/krepi-target/nw-network-tls-companion.md#nw23-开发者远程访问与网络诊断) | 开发者远程访问与网络诊断 | krepi「网络与 TLS」 | A1 | 0.7 |
| [NW24](../docs/research/krepi-target/nw-network-tls-companion.md#nw24-域页上游跟踪与复验) | 域页、上游跟踪与复验 | krepi「网络与 TLS」 | A0 | 0.7 |

### RT 运行时、libc、动态装载与原生 POSIX/GNU

RT01 至 RT25，共 25 个。范围：系统调用清单、CRT 与 sysroot、Rust `std`、C 库、线程与 TLS、浮点环境、动态链接与 `dlopen`、进程模型、信号、描述符、终端与 shell。研究文档：[krepi 目标域 RT：运行时、libc、动态装载与原生 POSIX/GNU](../docs/research/krepi-target/rt-runtime-libc-posix.md)。

| 代码 | 名称 | 所挂条目 | 验证等级 | 落点 |
| --- | --- | --- | --- | --- |
| [RT01](../docs/research/krepi-target/rt-runtime-libc-posix.md#rt01-调用清单abi-表与分派的演进) | 调用清单、ABI 表与分派的演进 | krepi「平台 ABI/SDK v1 稳定契约」 | A3、A0 | 0.2 |
| [RT02](../docs/research/krepi-target/rt-runtime-libc-posix.md#rt02-crt启动约定与启动消息) | CRT、启动约定与启动消息 | krepi「线程化运行时、熵与挂钟」「glibc 与动态装载」 | A0–A1 | 0.2、0.7 |
| [RT03](../docs/research/krepi-target/rt-runtime-libc-posix.md#rt03-sysroot目标定名与移植配方) | sysroot、目标定名与移植配方 | krepi「线程化运行时、熵与挂钟」「glibc 与动态装载」 | A0 | 0.2、0.7 |
| [RT04](../docs/research/krepi-target/rt-runtime-libc-posix.md#rt04-rust-std-的原生移植) | Rust std 的原生移植 | krepi「线程化运行时、熵与挂钟」「R04 交互闭环」「glibc 与动态装载」 | A0–A1 | 0.2、0.7 |
| [RT05](../docs/research/krepi-target/rt-runtime-libc-posix.md#rt05-newlib-线程化pthread-库与静态-tls) | newlib 线程化、pthread 库与静态 TLS | krepi「线程化运行时、熵与挂钟」「并行作业，Python 与 Lean 首样例」 | A0–A1 | 0.2 |
| [RT06](../docs/research/krepi-target/rt-runtime-libc-posix.md#rt06-原子后端与编译器辅助运行库) | 原子后端与编译器辅助运行库 | krepi「线程化运行时、熵与挂钟」 | A0 | 0.2 |
| [RT07](../docs/research/krepi-target/rt-runtime-libc-posix.md#rt07-浮点环境与-if-21-的逐版关闭) | 浮点环境与 IF-21 的逐版关闭 | krepi「线程化运行时、熵与挂钟」「原生 POSIX/GNU」「glibc 与动态装载」 | A0–A1 | 0.2、0.7 |
| [RT08](../docs/research/krepi-target/rt-runtime-libc-posix.md#rt08-熵与挂钟在运行时一侧的接入) | 熵与挂钟在运行时一侧的接入 | krepi「线程化运行时、熵与挂钟」 | A0–A1 | 0.2 |
| [RT09](../docs/research/krepi-target/rt-runtime-libc-posix.md#rt09-glibc-原生适配层与两套-c-库的并存) | glibc 原生适配层与两套 C 库的并存 | krepi「glibc 与动态装载」 | A0–A1 | 0.7 |
| [RT10](../docs/research/krepi-target/rt-runtime-libc-posix.md#rt10-nptl-的原生映射取消与展开) | NPTL 的原生映射、取消与展开 | krepi「glibc 与动态装载」 | A0–A1 | 0.7 |
| [RT11](../docs/research/krepi-target/rt-runtime-libc-posix.md#rt11-进程内-posix-状态描述符表路径与多路等待) | 进程内 POSIX 状态：描述符表、路径与多路等待 | krepi「原生 POSIX/GNU」「glibc 与动态装载」 | A0–A1 | 0.7 |
| [RT12](../docs/research/krepi-target/rt-runtime-libc-posix.md#rt12-posix-信号层) | POSIX 信号层 | krepi「原生 POSIX/GNU」 | A0–A1 | 0.7 |
| [RT13](../docs/research/krepi-target/rt-runtime-libc-posix.md#rt13-环境进程服务) | 环境进程服务 | krepi「原生 POSIX/GNU」 | A1 | 0.7 |
| [RT14](../docs/research/krepi-target/rt-runtime-libc-posix.md#rt14-forkposix_spawn-与-exec) | fork、posix_spawn 与 exec | krepi「原生 POSIX/GNU」 | A0–A1 | 0.7 |
| [RT15](../docs/research/krepi-target/rt-runtime-libc-posix.md#rt15-用户身份资源限制与进程自省) | 用户身份、资源限制与进程自省 | krepi「原生 POSIX/GNU」 | A0–A1 | 0.7 |
| [RT16](../docs/research/krepi-target/rt-runtime-libc-posix.md#rt16-el0-装载器与解释器装载) | EL0 装载器与解释器装载 | krepi「glibc 与动态装载」「证明：新内核入口」「存储栈」 | A1、A3 | 0.5、0.7 |
| [RT17](../docs/research/krepi-target/rt-runtime-libc-posix.md#rt17-动态链接器动态-tls-与-dlopen) | 动态链接器、动态 TLS 与 dlopen | krepi「glibc 与动态装载」 | A0–A1 | 0.7 |
| [RT18](../docs/research/krepi-target/rt-runtime-libc-posix.md#rt18-文件映射locale-与时间语义的库一侧) | 文件、映射、locale 与时间语义的库一侧 | krepi「原生 POSIX/GNU」 | A0–A1 | 0.7 |
| [RT19](../docs/research/krepi-target/rt-runtime-libc-posix.md#rt19-pty-与-termios-服务) | PTY 与 termios 服务 | krepi「终端、shell 与本机工具链」 | A1 | 0.7 |
| [RT20](../docs/research/krepi-target/rt-runtime-libc-posix.md#rt20-shell作业控制与-gnu-基础工具) | shell、作业控制与 GNU 基础工具 | krepi「终端、shell 与本机工具链」 | A0 | 0.7 |
| [RT21](../docs/research/krepi-target/rt-runtime-libc-posix.md#rt21-冻结清单与原生兼容矩阵门) | 冻结清单与原生兼容矩阵门 | krepi「原生 POSIX/GNU」 | A0 | 0.8 |
| [RT22](../docs/research/krepi-target/rt-runtime-libc-posix.md#rt22-rust-与-c-的上游测试门) | Rust 与 C 的上游测试门 | krepi「完整 C++、Go 与上游门」 | A0 | 0.8 |
| [RT23](../docs/research/krepi-target/rt-runtime-libc-posix.md#rt23-稳定契约-v1-中的运行时面) | 稳定契约 v1 中的运行时面 | krepi「平台 ABI/SDK v1 稳定契约」 | A0–A1 | 0.8 |
| [RT24](../docs/research/krepi-target/rt-runtime-libc-posix.md#rt24-上游跟踪基线刷新与发布声明) | 上游跟踪、基线刷新与发布声明 | 每版例行（工程基座与发布工程） | A0 | 0.2、0.6、0.8、0.9 |
| [RT25](../docs/research/krepi-target/rt-runtime-libc-posix.md#rt25-证明分派装载复验与本域新入口) | 证明：分派、装载复验与本域新入口 | krepi「证明：对象生命周期、等待与顺序组合」「证明：上下文、用户拷贝与私有 VM」「证明：新内核入口」 | A3 | 0.2、0.7 |

### LG 语言平台

LG01 至 LG24，共 24 个。范围：完整 C++、Go 运行时、完整 CPython 生态、Lean 与 Lake、本机工具链、小组件脚本运行时、JIT 与执行权。研究文档：[krepi 目标域 LG：语言平台](../docs/research/krepi-target/lg-language-platforms.md)。

| 代码 | 名称 | 所挂条目 | 验证等级 | 落点 |
| --- | --- | --- | --- | --- |
| [LG01](../docs/research/krepi-target/lg-language-platforms.md#lg01-引擎选型版本基线与组件归属) | 引擎选型、版本基线与组件归属 | krepi「并行作业，Python 与 Lean 首样例」「Lean 与形式化工作台」 | A0 | 0.2、0.8 |
| [LG02](../docs/research/krepi-target/lg-language-platforms.md#lg02-平台适配层与运行时准入) | 平台适配层与运行时准入 | krepi「并行作业，Python 与 Lean 首样例」「完整 CPython 生态」「Lean 与形式化工作台」 | A1 | 0.4、0.8 |
| [LG03](../docs/research/krepi-target/lg-language-platforms.md#lg03-python-首样例) | Python 首样例 | krepi「并行作业，Python 与 Lean 首样例」 | A0 | 0.4 |
| [LG04](../docs/research/krepi-target/lg-language-platforms.md#lg04-lean-首样例与运行库依赖) | Lean 首样例与运行库依赖 | krepi「并行作业，Python 与 Lean 首样例」 | A0 | 0.4 |
| [LG05](../docs/research/krepi-target/lg-language-platforms.md#lg05-完整-c-运行库) | 完整 C++ 运行库 | krepi「完整 C++、Go 与上游门」 | A0 | 0.8 |
| [LG06](../docs/research/krepi-target/lg-language-platforms.md#lg06-c-上游测试门与第三方源码移植) | C++ 上游测试门与第三方源码移植 | krepi「完整 C++、Go 与上游门」 | A0 | 0.8 |
| [LG07](../docs/research/krepi-target/lg-language-platforms.md#lg07-go-原生端口首个配置与运行时核心) | Go 原生端口：首个配置与运行时核心 | krepi「完整 C++、Go 与上游门」 | A0 | 0.8 |
| [LG08](../docs/research/krepi-target/lg-language-platforms.md#lg08-go-的网络轮询cgo标准库测试门与板上工具链) | Go 的网络轮询、cgo、标准库测试门与板上工具链 | krepi「完整 C++、Go 与上游门」 | A0 | 0.8 |
| [LG09](../docs/research/krepi-target/lg-language-platforms.md#lg09-原生-cpython-的构建与标准库分区) | 原生 CPython 的构建与标准库分区 | krepi「完整 CPython 生态」 | A0 | 0.8 |
| [LG10](../docs/research/krepi-target/lg-language-platforms.md#lg10-cpython-的导入授权worker-剖面与会话) | CPython 的导入授权、worker 剖面与会话 | krepi「完整 CPython 生态」「平台 ABI/SDK v1 稳定契约」 | A1 | 0.8 |
| [LG11](../docs/research/krepi-target/lg-language-platforms.md#lg11-venvpip包来源与轮子标签) | venv、pip、包来源与轮子标签 | krepi「完整 CPython 生态」 | A0 | 0.8 |
| [LG12](../docs/research/krepi-target/lg-language-platforms.md#lg12-原生扩展的构建与生态样例包) | 原生扩展的构建与生态样例包 | krepi「完整 CPython 生态」 | A0 | 0.8 |
| [LG13](../docs/research/krepi-target/lg-language-platforms.md#lg13-第一方-python-模块与-kalyx-绑定) | 第一方 Python 模块与 kalyx 绑定 | krepi「完整 CPython 生态」 | A1 | 0.8、0.9、1.1 |
| [LG14](../docs/research/krepi-target/lg-language-platforms.md#lg14-原生-lean-工具链的移植) | 原生 Lean 工具链的移植 | krepi「Lean 与形式化工作台」 | A0 | 0.8 |
| [LG15](../docs/research/krepi-target/lg-language-platforms.md#lg15-证明三门与证明进程的分权) | 证明三门与证明进程的分权 | krepi「Lean 与形式化工作台」「平台 ABI/SDK v1 稳定契约」 | A1 | 0.8 |
| [LG16](../docs/research/krepi-target/lg-language-platforms.md#lg16-lake-工程的设备上构建与离线重建) | Lake 工程的设备上构建与离线重建 | krepi「Lean 与形式化工作台」 | A0 | 0.8 |
| [LG17](../docs/research/krepi-target/lg-language-platforms.md#lg17-大型证明库的预编译缓存) | 大型证明库的预编译缓存 | krepi「Lean 与形式化工作台」 | A0 | 0.8 |
| [LG18](../docs/research/krepi-target/lg-language-platforms.md#lg18-设备本机-cc-工具链) | 设备本机 C/C++ 工具链 | krepi「终端、shell 与本机工具链」 | A0 | 0.8 |
| [LG19](../docs/research/krepi-target/lg-language-platforms.md#lg19-构建工具闭包与其他语言的本机工具链) | 构建工具闭包与其他语言的本机工具链 | krepi「终端、shell 与本机工具链」 | A0 | 0.8 |
| [LG20](../docs/research/krepi-target/lg-language-platforms.md#lg20-小组件脚本语言与解释器) | 小组件脚本语言与解释器 | krepi「采集、外设控制与小组件」 | A1 | 0.9 |
| [LG21](../docs/research/krepi-target/lg-language-platforms.md#lg21-运行时生成代码jitlibffi-闭包与执行权的使用) | 运行时生成代码：JIT、libffi 闭包与执行权的使用 | krepi「完整 CPython 生态」「Lean 与形式化工作台」 | A1 | 0.8 |
| [LG22](../docs/research/krepi-target/lg-language-platforms.md#lg22-调试与剖析支持) | 调试与剖析支持 | krepi「终端、shell 与本机工具链」 | A1 | 0.8 |
| [LG23](../docs/research/krepi-target/lg-language-platforms.md#lg23-linux-路径上的语言生态验收) | Linux 路径上的语言生态验收 | krepi「Linux 兼容」 | A0 | 0.9 |
| [LG24](../docs/research/krepi-target/lg-language-platforms.md#lg24-上游跟进许可核对与支持范围声明) | 上游跟进、许可核对与支持范围声明 | 每版例行（工程基座与发布工程） | A0 | 0.2、0.6、0.8、0.9 |

### LX Linux 兼容

LX01 至 LX20，共 20 个。范围：系统调用与二进制兼容、兼容环境、测试矩阵、Linux 桌面程序的显示兼容中 krepi 一侧的机制。研究文档：[krepi 目标域 LX：Linux 兼容](../docs/research/krepi-target/lx-linux-compat.md)。

| 代码 | 名称 | 所挂条目 | 验证等级 | 落点 |
| --- | --- | --- | --- | --- |
| [LX01](../docs/research/krepi-target/lx-linux-compat.md#lx01-linux-程序的识别与兼容运行时的装入) | Linux 程序的识别与兼容运行时的装入 | krepi「Linux 兼容」 | A1 | 0.8 |
| [LX02](../docs/research/krepi-target/lx-linux-compat.md#lx02-兼容运行时骨架与调用分派) | 兼容运行时骨架与调用分派 | krepi「Linux 兼容」 | A0–A1 | 0.8 |
| [LX03](../docs/research/krepi-target/lx-linux-compat.md#lx03-启动-abi初始栈辅助向量与-vdso) | 启动 ABI：初始栈、辅助向量与 vDSO | krepi「Linux 兼容」 | A0–A1 | 0.8 |
| [LX04](../docs/research/krepi-target/lx-linux-compat.md#lx04-内存映射调用族) | 内存映射调用族 | krepi「Linux 兼容」 | A0–A1 | 0.9 |
| [LX05](../docs/research/krepi-target/lx-linux-compat.md#lx05-线程clone-与-futex-调用族) | 线程、clone 与 futex 调用族 | krepi「Linux 兼容」 | A0–A1 | 0.9 |
| [LX06](../docs/research/krepi-target/lx-linux-compat.md#lx06-linux-信号语义信号帧与返回) | Linux 信号：语义、信号帧与返回 | krepi「Linux 兼容」 | A0–A1 | 0.9 |
| [LX07](../docs/research/krepi-target/lx-linux-compat.md#lx07-进程调用族与环境内的身份) | 进程调用族与环境内的身份 | krepi「Linux 兼容」 | A0–A1 | 0.9 |
| [LX08](../docs/research/krepi-target/lx-linux-compat.md#lx08-文件与描述符调用族含-ioctl-与-fcntl) | 文件与描述符调用族，含 ioctl 与 fcntl | krepi「Linux 兼容」 | A0–A1 | 0.9 |
| [LX09](../docs/research/krepi-target/lx-linux-compat.md#lx09-epolleventfdtimerfd-与其他事件接口) | epoll、eventfd、timerfd 与其他事件接口 | krepi「Linux 兼容」 | A0–A1 | 0.9 |
| [LX10](../docs/research/krepi-target/lx-linux-compat.md#lx10-mount命名空间与兼容环境的文件视图) | mount、命名空间与兼容环境的文件视图 | krepi「Linux 兼容」 | A0–A1 | 0.9 |
| [LX11](../docs/research/krepi-target/lx-linux-compat.md#lx11-伪文件系统procsys-与-dev) | 伪文件系统：/proc、/sys 与 /dev | krepi「Linux 兼容」 | A0–A1 | 0.9 |
| [LX12](../docs/research/krepi-target/lx-linux-compat.md#lx12-套接字调用族与-linux-联网程序) | 套接字调用族与 Linux 联网程序 | krepi「Linux 兼容」 | A0–A1 | 0.9 |
| [LX13](../docs/research/krepi-target/lx-linux-compat.md#lx13-本地套接字描述符传递memfd-与封存) | 本地套接字、描述符传递、memfd 与封存 | krepi「Linux 兼容」 | A0–A1 | 0.9 |
| [LX14](../docs/research/krepi-target/lx-linux-compat.md#lx14-固定版本的-linux-用户态选取打包与许可审查) | 固定版本的 Linux 用户态：选取、打包与许可审查 | krepi「Linux 兼容」 | A0 | 0.9 |
| [LX15](../docs/research/krepi-target/lx-linux-compat.md#lx15-linux-桌面程序的运行环境) | Linux 桌面程序的运行环境 | krepi「Linux 兼容」 | A0–A1 | 0.9 |
| [LX16](../docs/research/krepi-target/lx-linux-compat.md#lx16-生态负载的足迹与第一方服务通路) | 生态负载的足迹与第一方服务通路 | krepi「Linux 兼容」 | A0–A1 | 0.9 |
| [LX17](../docs/research/krepi-target/lx-linux-compat.md#lx17-linux-矩阵分母分层通过线与上游测试) | Linux 矩阵：分母、分层、通过线与上游测试 | krepi「Linux 兼容」 | A0–A1 | 0.9 |
| [LX18](../docs/research/krepi-target/lx-linux-compat.md#lx18-linux-路径的性能测量快路与指令改写) | Linux 路径的性能：测量、快路与指令改写 | krepi「Linux 兼容」 | A0 | 0.9 |
| [LX19](../docs/research/krepi-target/lx-linux-compat.md#lx19-证明装载复验的区间检查与分派比较) | 证明：装载复验的区间检查与分派比较 | krepi「Linux 兼容」 | A3 | 并入 KO25 |
| [LX20](../docs/research/krepi-target/lx-linux-compat.md#lx20-域页兼容说明上游跟踪与基线刷新) | 域页、兼容说明、上游跟踪与基线刷新 | krepi「Linux 兼容」 | A0–A1 | 0.9 |

### FV 内核形式化：证明范围、方法、并发与低层语义

FV01 至 FV25、FV51 至 FV72，共 47 个。范围：各版的证明范围、并发与 AArch64 系统语义后端、二进制对应、安全性质、EL0 可信基可执行规格、证明门的成本与复用、规格测试、发布声明。研究文档：[krepi 目标域 FV：内核形式化（一）证明范围、方法与分级](../docs/research/krepi-target/fv-formal-scope-methods.md)、[krepi 目标域 FV：内核形式化（二）并发、体系结构语义与二进制对应](../docs/research/krepi-target/fv-formal-concurrency-lowlevel.md)。

| 代码 | 名称 | 所挂条目 | 验证等级 | 落点 |
| --- | --- | --- | --- | --- |
| [FV01](../docs/research/krepi-target/fv-formal-scope-methods.md#fv01-证明范围的分版规划与入口承接) | 证明范围的分版规划与入口承接 | 每版例行（证明工程与声明） | A1 | 0.2、0.6、0.8、0.9 |
| [FV02](../docs/research/krepi-target/fv-formal-scope-methods.md#fv02-验证分级的演进与-10-声明档次) | 验证分级的演进与 1.0 声明档次 | 写进 ADR-0052 决策 31 | A1 | 不排 |
| [FV03](../docs/research/krepi-target/fv-formal-scope-methods.md#fv03-对象生命周期等待与顺序组合的证明计划) | 对象生命周期、等待与顺序组合的证明计划 | krepi「证明：对象生命周期、等待与顺序组合」 | A3、A4 | 0.2 |
| [FV04](../docs/research/krepi-target/fv-formal-scope-methods.md#fv04-上下文用户拷贝与私有-vm-的证明计划) | 上下文、用户拷贝与私有 VM 的证明计划 | krepi「证明：上下文、用户拷贝与私有 VM」 | A3 | 0.2 |
| [FV05](../docs/research/krepi-target/fv-formal-scope-methods.md#fv05-设备授权与-irq-路由的证明计划) | 设备授权与 IRQ 路由的证明计划 | krepi「证明：设备授权与 IRQ 路由」 | A3 | 0.2 |
| [FV06](../docs/research/krepi-target/fv-formal-scope-methods.md#fv06-内存页表设备与-dma-的证明计划) | 内存、页表、设备与 DMA 的证明计划 | krepi「证明：内存、页表、设备与 DMA」 | A3 | 0.6 |
| [FV07](../docs/research/krepi-target/fv-formal-scope-methods.md#fv07-整机安全定理与安全性质的逐版保持) | 整机安全定理与安全性质的逐版保持 | krepi「证明：内存、页表、设备与 DMA」 | A4 | 0.2、0.6、0.8、0.9 |
| [FV08](../docs/research/krepi-target/fv-formal-scope-methods.md#fv08-保密性与无干扰的证明落点) | 保密性与无干扰的证明落点 | 写进 ADR-0052 决策 31 | — | 不排 |
| [FV09](../docs/research/krepi-target/fv-formal-scope-methods.md#fv09-后续各版新内核入口的证明承接) | 后续各版新内核入口的证明承接 | krepi「证明：新内核入口」「证明：内存、页表、设备与 DMA」 | A3 | 0.6、0.7、0.9 |
| [FV10](../docs/research/krepi-target/fv-formal-scope-methods.md#fv10-进展与时间义务的登记栈界与时间界) | 进展与时间义务的登记、栈界与时间界 | krepi「证明门的预算、复用与进展登记」「证明：SMP 组合与进展」 | A1、A3、A4、A0 | 0.2、0.4 |
| [FV11](../docs/research/krepi-target/fv-formal-scope-methods.md#fv11-el0-可信基的可执行规格) | EL0 可信基的可执行规格 | krepi「EL0 可信基可执行规格」 | A2 | 0.2、0.6 |
| [FV12](../docs/research/krepi-target/fv-formal-scope-methods.md#fv12-el0-可信基的定级扩展与过渡等级) | EL0 可信基的定级扩展与过渡等级 | krepi「EL0 可信基可执行规格」 | A1、A2 | 0.2、0.6、0.8 |
| [FV13](../docs/research/krepi-target/fv-formal-scope-methods.md#fv13-纯核心升级系统初始化与跨工程连接定理) | 纯核心升级、系统初始化与跨工程连接定理 | krepi「证明：系统初始化与 root 纯核心」 | A3、A4 | 0.9、不排 |
| [FV14](../docs/research/krepi-target/fv-formal-scope-methods.md#fv14-规格测试覆盖与规格变异工具) | 规格测试覆盖与规格变异工具 | krepi「证明：规格测试与变异工具」 | A1 | 0.4 |
| [FV15](../docs/research/krepi-target/fv-formal-scope-methods.md#fv15-差分随机测试的推广) | 差分随机测试的推广 | krepi「差分随机测试推广决定」 | A0–A2 | 0.4 |
| [FV16](../docs/research/krepi-target/fv-formal-scope-methods.md#fv16-证明门的结果库影子比对与复用) | 证明门的结果库、影子比对与复用 | krepi「证明门的预算、复用与进展登记」 | A1 | 0.4 |
| [FV17](../docs/research/krepi-target/fv-formal-scope-methods.md#fv17-证明门的容量分片与宿主) | 证明门的容量、分片与宿主 | krepi「证明门的预算、复用与进展登记」 | A1 | 0.2 |
| [FV18](../docs/research/krepi-target/fv-formal-scope-methods.md#fv18-证明门的准入完整性与登记检查) | 证明门的准入完整性与登记检查 | krepi「证明门的预算、复用与进展登记」 | A1 | 0.2 |
| [FV19](../docs/research/krepi-target/fv-formal-scope-methods.md#fv19-可证明子集与提取资格的演进) | 可证明子集与提取资格的演进 | 每版例行（证明工程与声明） | A1 | 0.2、0.6、0.8、0.9 |
| [FV20](../docs/research/krepi-target/fv-formal-scope-methods.md#fv20-工具链升级与已证目标的维护) | 工具链升级与已证目标的维护 | 每版例行（证明工程与声明） | A1 | 0.2、0.6、0.8、0.9 |
| [FV21](../docs/research/krepi-target/fv-formal-scope-methods.md#fv21-可信基登记与可信模型的演进) | 可信基登记与可信模型的演进 | krepi「证明：二进制对应与发布声明」 | A0–A1 | 0.2、0.6、0.8、0.9、浮动 |
| [FV22](../docs/research/krepi-target/fv-formal-scope-methods.md#fv22-阶段声明发布声明与保证论证) | 阶段声明、发布声明与保证论证 | krepi「证明：二进制对应与发布声明」 | — | 0.2、0.6、0.8、0.9 |
| [FV23](../docs/research/krepi-target/fv-formal-scope-methods.md#fv23-发布证明包收据留存与独立复查) | 发布证明包、收据留存与独立复查 | krepi「证明：二进制对应与发布声明」 | A0–A1 | 0.2、0.6 |
| [FV24](../docs/research/krepi-target/fv-formal-scope-methods.md#fv24-ai-agent-参与证明的规则与证据) | AI agent 参与证明的规则与证据 | 每版例行（证明工程与声明） | A1 | 0.2、0.6、0.8、0.9 |
| [FV25](../docs/research/krepi-target/fv-formal-scope-methods.md#fv25-证明规则的版本化改写校准与公开文档) | 证明规则的版本化改写、校准与公开文档 | 每版例行（证明工程与声明） | A1 | 0.2 |
| [FV51](../docs/research/krepi-target/fv-formal-concurrency-lowlevel.md#fv51-真实原语的提取与指令探测) | 真实原语的提取与指令探测 | krepi「证明：SMP 原语与并发后端」 | A0–A1 | 0.2 |
| [FV52](../docs/research/krepi-target/fv-formal-concurrency-lowlevel.md#fv52-并发与系统语义后端的比较与选型) | 并发与系统语义后端的比较与选型 | krepi「证明：SMP 原语与并发后端」 | — | 0.2 |
| [FV53](../docs/research/krepi-target/fv-formal-concurrency-lowlevel.md#fv53-保证阶梯的证明含义与三类并发的义务归属) | 保证阶梯的证明含义与三类并发的义务归属 | krepi「证明：SMP 原语与并发后端」 | A4 | 0.2 |
| [FV54](../docs/research/krepi-target/fv-formal-concurrency-lowlevel.md#fv54-并发原语与所选后端的对应证明) | 并发原语与所选后端的对应证明 | krepi「证明：SMP 原语与并发后端」 | A3 | 0.2 |
| [FV55](../docs/research/krepi-target/fv-formal-concurrency-lowlevel.md#fv55-归属账本与回收协议的精化) | 归属、账本与回收协议的精化 | krepi「证明：SMP 原语与并发后端」 | A3 | 0.3 |
| [FV56](../docs/research/krepi-target/fv-formal-concurrency-lowlevel.md#fv56-弱内存归约的处置) | 弱内存归约的处置 | krepi「证明：SMP 原语与并发后端」 | A1–A3 | 0.3 |
| [FV57](../docs/research/krepi-target/fv-formal-concurrency-lowlevel.md#fv57-锁原语与原子协议的弱内存检查) | 锁原语与原子协议的弱内存检查 | krepi「证明：SMP 原语与并发后端」 | A0–A1 | 0.3 |
| [FV58](../docs/research/krepi-target/fv-formal-concurrency-lowlevel.md#fv58-汇编证明方法的选型与汇编契约) | 汇编证明方法的选型与汇编契约 | krepi「证明：启动、板级汇编与 unsafe 站点」「证明：上下文、用户拷贝与私有 VM」 | A1 | 0.2 |
| [FV59](../docs/research/krepi-target/fv-formal-concurrency-lowlevel.md#fv59-启动异常向量与初始化代码的证明) | 启动、异常向量与初始化代码的证明 | krepi「证明：启动、板级汇编与 unsafe 站点」 | A3 | 0.3 |
| [FV60](../docs/research/krepi-target/fv-formal-concurrency-lowlevel.md#fv60-板级与后续新增站点的证明承接) | 板级与后续新增站点的证明承接 | krepi「证明：启动、板级汇编与 unsafe 站点」 | A3 | 0.3 |
| [FV61](../docs/research/krepi-target/fv-formal-concurrency-lowlevel.md#fv61-unsafe-与-mmio-站点的证明与清点检查) | unsafe 与 MMIO 站点的证明与清点检查 | krepi「证明：启动、板级汇编与 unsafe 站点」 | A1–A3 | 0.3 |
| [FV62](../docs/research/krepi-target/fv-formal-concurrency-lowlevel.md#fv62-cache-与-tlb-维护原语的契约与证明) | cache 与 TLB 维护原语的契约与证明 | krepi「证明：cache/TLB 原语与缓存维护范围」 | A3 | 0.3 |
| [FV63](../docs/research/krepi-target/fv-formal-concurrency-lowlevel.md#fv63-缓存维护范围先断后连与硬件假设的收窄) | 缓存维护范围、先断后连与硬件假设的收窄 | krepi「证明：cache/TLB 原语与缓存维护范围」 | A3 | 0.3 |
| [FV64](../docs/research/krepi-target/fv-formal-concurrency-lowlevel.md#fv64-主机有界交错检查的证据口径) | 主机有界交错检查的证据口径 | krepi「共享结构的主机有界交错检查」 | A0–A1 | 0.3 |
| [FV65](../docs/research/krepi-target/fv-formal-concurrency-lowlevel.md#fv65-跨核调度预算与回收的组合定理) | 跨核调度、预算与回收的组合定理 | krepi「证明：SMP 组合与进展」 | A4 | 0.4 |
| [FV66](../docs/research/krepi-target/fv-formal-concurrency-lowlevel.md#fv66-多核联合审核与并发门的落点) | 多核联合审核与并发门的落点 | krepi「证明：SMP 组合与进展」 | A4 | 0.6 |
| [FV67](../docs/research/krepi-target/fv-formal-concurrency-lowlevel.md#fv67-二进制对应的方法比较与试点) | 二进制对应的方法比较与试点 | krepi「证明：二进制对应与发布声明」 | A3 | 0.6 |
| [FV68](../docs/research/krepi-target/fv-formal-concurrency-lowlevel.md#fv68-提取与发布配置的闭合及可复现内核镜像) | 提取与发布配置的闭合及可复现内核镜像 | krepi「证明：二进制对应与发布声明」 | A1 | 0.2、0.6 |
| [FV69](../docs/research/krepi-target/fv-formal-concurrency-lowlevel.md#fv69-特权可达函数清单的生成与归属检查) | 特权可达函数清单的生成与归属检查 | krepi「证明：二进制对应与发布声明」 | A1 | 0.2、0.6 |
| [FV70](../docs/research/krepi-target/fv-formal-concurrency-lowlevel.md#fv70-系统初始化作为证明对象的方法比较) | 系统初始化作为证明对象的方法比较 | krepi「证明：二进制对应与发布声明」 | — | 0.6 |
| [FV71](../docs/research/krepi-target/fv-formal-concurrency-lowlevel.md#fv71-单核前提审计与已证目标的多核保持) | 单核前提审计与已证目标的多核保持 | krepi「证明：SMP 原语与并发后端」 | A1 | 0.2 |
| [FV72](../docs/research/krepi-target/fv-formal-concurrency-lowlevel.md#fv72-并发与体系结构一线的声明档次) | 并发与体系结构一线的声明档次 | 并入 FV02（写进 ADR-0052 决策 31） | — | 并入 FV02 |

### QE 质量、性能、测试设施、发布工程与整机验收

QE01 至 QE24，共 24 个。范围：主机、QEMU、HIL 三类证据，模糊与差分测试，性能门，可重复构建与许可合规，版本与兼容政策，整机流程与 1.0 联合验收。研究文档：[krepi 目标域 QE：质量、性能、测试设施、发布工程与整机验收](../docs/research/krepi-target/qe-quality-performance-release.md)。

| 代码 | 名称 | 所挂条目 | 验证等级 | 落点 |
| --- | --- | --- | --- | --- |
| [QE01](../docs/research/krepi-target/qe-quality-performance-release.md#qe01-证据模型与按板分列规则) | 证据模型与按板分列规则 | krepi「CM5 板级支持」「整机验收」 | A0 | 0.2、0.6 |
| [QE02](../docs/research/krepi-target/qe-quality-performance-release.md#qe02-hil-回归清单多板夜间运行与回归分层) | HIL 回归清单、多板夜间运行与回归分层 | krepi「CM5 板级支持」「整机验收」 | A0 | 0.2、0.6、浮动 |
| [QE03](../docs/research/krepi-target/qe-quality-performance-release.md#qe03-已知失败台账与未解释失败的处置) | 已知失败台账与未解释失败的处置 | krepi「质量与性能」 | A0 | 0.5 |
| [QE04](../docs/research/krepi-target/qe-quality-performance-release.md#qe04-覆盖率门) | 覆盖率门 | krepi「质量与性能」 | A0 | 0.5 |
| [QE05](../docs/research/krepi-target/qe-quality-performance-release.md#qe05-模糊属性与差分测试设施) | 模糊、属性与差分测试设施 | krepi「质量与性能」「差分随机测试推广决定」 | A0 | 0.4、0.5 |
| [QE06](../docs/research/krepi-target/qe-quality-performance-release.md#qe06-长时压力与资源归零门) | 长时压力与资源归零门 | krepi「质量与性能」 | A0 | 0.5 |
| [QE07](../docs/research/krepi-target/qe-quality-performance-release.md#qe07-故障注入与断电测试的组织) | 故障注入与断电测试的组织 | krepi「存储栈」「安全生命周期」 | A0 | 0.6 |
| [QE08](../docs/research/krepi-target/qe-quality-performance-release.md#qe08-性能测量方法与噪声控制) | 性能测量方法与噪声控制 | krepi「多核收益与满载交互」 | A0 | 0.2、0.5 |
| [QE09](../docs/research/krepi-target/qe-quality-performance-release.md#qe09-perf-01-通信基线与版本化预算) | PERF-01 通信基线与版本化预算 | krepi「多核收益与满载交互」 | A0 | 0.5 |
| [QE10](../docs/research/krepi-target/qe-quality-performance-release.md#qe10-交互时延的阈值与验收) | 交互时延的阈值与验收 | krepi「R04 交互闭环」「设备权限、输入与显示」「多核收益与满载交互」 | A0 | 0.2、0.6 |
| [QE11](../docs/research/krepi-target/qe-quality-performance-release.md#qe11-并行收益验收与代表负载) | 并行收益验收与代表负载 | krepi「多核收益与满载交互」 | A0 | 0.5 |
| [QE12](../docs/research/krepi-target/qe-quality-performance-release.md#qe12-热点优化准入) | 热点优化准入 | krepi「质量与性能」 | A0 | 0.5 |
| [QE13](../docs/research/krepi-target/qe-quality-performance-release.md#qe13-整机验收的口径与资源占用表) | 整机验收的口径与资源占用表 | krepi「整机验收」 | A0 | 0.6 |
| [QE14](../docs/research/krepi-target/qe-quality-performance-release.md#qe14-可复现构建与发布证明包) | 可复现构建与发布证明包 | krepi「证明：二进制对应与发布声明」 | A0 | 0.6 |
| [QE15](../docs/research/krepi-target/qe-quality-performance-release.md#qe15-许可合规与第三方组件清单) | 许可合规与第三方组件清单 | krepi「证明：二进制对应与发布声明」 | A0 | 0.2、0.6、0.8 |
| [QE16](../docs/research/krepi-target/qe-quality-performance-release.md#qe16-ci-运行策略成本预测与拆仓触发的测量) | CI 运行策略、成本预测与拆仓触发的测量 | krepi「证明门的预算、复用与进展登记」 | A0 | 0.2 |
| [QE17](../docs/research/krepi-target/qe-quality-performance-release.md#qe17-工具链基线与上游依赖的刷新和重验) | 工具链、基线与上游依赖的刷新和重验 | 每版例行（工程基座与发布工程） | A0 | 0.2、0.8 |
| [QE18](../docs/research/krepi-target/qe-quality-performance-release.md#qe18-兼容矩阵工具与上游测试门的共同设施) | 兼容矩阵工具与上游测试门的共同设施 | krepi「原生 POSIX/GNU」「完整 C++、Go 与上游门」「Linux 兼容」 | A0 | 0.7、0.9 |
| [QE19](../docs/research/krepi-target/qe-quality-performance-release.md#qe19-契约测试abi-差异检查与支持范围说明) | 契约测试、ABI 差异检查与支持范围说明 | krepi「平台 ABI/SDK v1 稳定契约」 | A0 | 0.8 |
| [QE20](../docs/research/krepi-target/qe-quality-performance-release.md#qe20-阶段门的组成与可判定写法) | 阶段门的组成与可判定写法 | 写进 ADR-0052 决策 3、4 | — | 不排 |
| [QE21](../docs/research/krepi-target/qe-quality-performance-release.md#qe21-版本10-的定义与支持政策) | 版本、1.0 的定义与支持政策 | 写进 ADR-0052 决策 1、7、17、18 | — | 0.9、不排 |
| [QE22](../docs/research/krepi-target/qe-quality-performance-release.md#qe22-r04-验收的编排) | R04 验收的编排 | krepi「R04 交互闭环」 | A0 | 0.2 |
| [QE23](../docs/research/krepi-target/qe-quality-performance-release.md#qe23-10-联合验收整机流程与-cap-覆盖报告) | 1.0 联合验收、整机流程与 CAP 覆盖报告 | krepi「1.0 联合验收与整机流程」「桌面联合验收」 | A0 | 1.0 |
| [QE24](../docs/research/krepi-target/qe-quality-performance-release.md#qe24-翻盖整机验收与-10-之后的复验) | 翻盖整机验收与 1.0 之后的复验 | krepi「翻盖整机的接入与验收」 | A0 | 1.1、浮动 |

## 拆分的代码

119 个代码跨两版以上交付，共 279 个部分；其余 286 个代码只有一个部分，并入别的代码的 7 个号不单独交付，都不在本表。部分在实例化时可以细分，不能合并到别的版本。部分名后括注它所挂的条目与相对条目归属版本的位置（本版、先行、余部、浮动、待定；“浮动”“待定”指该条目在条目表代码格中以同一落点词作段头的段，三格的文法“落点格”，OD-D552）；〔表外〕指规模计在另一版、实际落在这一版的部分。

| 代码 | 名称 | 各部分的落点 |
| --- | --- | --- |
| KO08 | 转授通路的扩展与 P2 复核 | 0.2：转授两种情形的复核（krepi「线程、等待、上调与用户拷贝」本版）；0.7：一次调用带多个 capability 的结论（krepi「线程、等待、上调与用户拷贝」余部） |
| KO12 | root 服务清单的授权表达与初始授权 | 0.2：独占授予与双持有者的清单表达（krepi「EL0 可信基可执行规格」先行）；0.6：清单校验与初始授权的可执行规格（krepi「EL0 可信基可执行规格」本版） |
| KO14 | 开放平台下的对象容量与每进程上限 | 0.2：容量策略与记录格式（krepi「内存对象 v2」本版）；0.6：整机验收之前的容量取值（krepi「内存对象 v2」余部）；0.8：原生矩阵之前的容量取值（krepi「内存对象 v2」余部） |
| KO16 | 子进程创建的演进 | 0.5：从只读映像创建进程的通路改写（krepi「存储栈」先行）；0.7：解释器装载的内核一侧（krepi「存储栈」余部） |
| KO25 | 证明：后续各版的入口、整机定理与系统初始化 | 0.5：创建通路改写的证明（krepi「证明：内存、页表、设备与 DMA」先行；krepi「证明：二进制对应与发布声明」先行；krepi「证明：创建通路、调度调整与关机复位入口」本版）；0.7：解释器装载与推后余项的证明（krepi「证明：新内核入口」本版）；0.8：两项装载属性的证明（krepi「证明：内存、页表、设备与 DMA」余部；krepi「证明：二进制对应与发布声明」余部；krepi「证明：新内核入口」余部） |
| KI04 | futex 的扩展操作与优先级继承策略 | 0.2：四族扩展操作的结论与契约条文（krepi「线程、等待、上调与用户拷贝」本版）；0.7：原生 C 库一侧的回退与配置（krepi「glibc 与动态装载」本版） |
| KI11 | 共享缓冲上的通道协议库 | 0.2：通道协议库（krepi「内存对象 v2」本版；krepi「设备权限、输入与显示」本版）；0.6：其余可信基对象的通道规格核对（krepi「EL0 可信基可执行规格」本版） |
| KI15 | Linux 调用的同步上调路径 | 0.3：同步上调的机制与往返实测（krepi「线程、等待、上调与用户拷贝」余部）；0.9：兼容运行时一侧的接用（krepi「Linux 兼容」本版） |
| KI16 | poll、select 与 epoll 的就绪协议 | 0.5：就绪通知的协议说明（krepi「原生 POSIX/GNU」先行；krepi「Linux 兼容」先行）；0.7：原生 poll 与 select（krepi「原生 POSIX/GNU」本版）；0.9：epoll 一族的接入（krepi「Linux 兼容」本版） |
| KI17 | IPC 性能路径与本域性能基线 | 0.2：不作验收的内部基线（krepi「多核收益与满载交互」先行）；0.5：正式基线与版本化预算（krepi「多核收益与满载交互」先行） |
| KI20 | 证明：跨核等待、单一终态与进展 | 0.3：进展义务登记与并发前提（krepi「证明：SMP 原语与并发后端」本版；krepi「证明门的预算、复用与进展登记」余部）；0.4：取消后有限步排空的定理（krepi「证明：SMP 组合与进展」本版） |
| KI21 | 本域的验收门与测试设施 | 0.4：差分随机测试的推广与本域验收设施（krepi「共享结构的主机有界交错检查」余部；krepi「差分随机测试推广决定」余部）；0.5：长时压力门（krepi「质量与性能」本版） |
| KM02 | 容量重定与大内存布局 | 0.2：容量格式与页表池的结构修改（krepi「内存对象 v2」本版）；0.8：原生矩阵之前的取值重定（krepi「内存对象 v2」余部） |
| KM09 | 文件后备页的回收与可丢弃内存 | 0.4：收回一步的机制（krepi「内存对象 v2」余部）；0.6：回收策略与整机用例（krepi「内存对象 v2」余部） |
| KM11 | 映射语义集合 | 0.4：对应表与内核一侧的缺口（krepi「内存对象 v2」余部）；0.7：原生 POSIX 的映射调用（krepi「原生 POSIX/GNU」本版）；0.9：Linux 的映射调用（krepi「Linux 兼容」本版） |
| KM14 | 共享缓冲的不可变交付与封存 | 0.2：不可变交付的语义结论（krepi「内存对象 v2」本版）；0.9：匿名内存文件的封存一面（krepi「内存对象 v2」余部） |
| KM16 | 内存耗尽的处理与保留量 | 0.4：Job 上限与耗尽负例（krepi「并行作业，Python 与 Lean 首样例」本版）；0.6：整机满载下的耗尽验收（krepi「并行作业，Python 与 Lean 首样例」余部）；0.8：语言运行时的耗尽用例（krepi「并行作业，Python 与 Lean 首样例」余部） |
| KM21 | 证明：内存对象 v2 的新入口 | 0.3：共享与多线程 VM 入口的证明（krepi「证明：上下文、用户拷贝与私有 VM」本版）；0.4：pager、写时复制与执行权的证明（krepi「证明：上下文、用户拷贝与私有 VM」余部）〔表外〕 |
| KM24 | 本域的验收、内存画像与测试设施 | 0.4：首样例的内存画像与板上复验（krepi「并行作业，Python 与 Lean 首样例」本版；krepi「CM5 板级支持」本版）；0.6：整机内存画像（krepi「并行作业，Python 与 Lean 首样例」余部；krepi「CM5 板级支持」余部）；0.8：开放平台负载的内存画像（krepi「并行作业，Python 与 Lean 首样例」余部；krepi「CM5 板级支持」余部） |
| KS05 | 优先级继承互斥的调度策略 | 0.2：继承策略的契约与决定（krepi「线程、等待、上调与用户拷贝」本版）；0.7：继承与上限互斥的落实（krepi「glibc 与动态装载」本版） |
| KS07 | 调度类的授予、份额与运行期调整 | 0.2：调度类授予与清单字段（krepi「线程、等待、上调与用户拷贝」本版）；0.5：尽力服务与运行期调整（krepi「线程、等待、上调与用户拷贝」余部） |
| KS14 | 空闲、降档与热约束下的调度 | 0.3：四核空闲验收与忙闲统计（krepi「SMP 内核与合并镜像」本版）；0.5：降档与限制操作的机制（krepi「电源、热与生命周期设备」先行） |
| KS19 | 多核下预算与调度的证明 | 0.3：跨核精化与交错检查（krepi「证明：SMP 原语与并发后端」本版；krepi「共享结构的主机有界交错检查」本版）；0.4：跨核调度与预算的组合定理（krepi「证明：SMP 组合与进展」本版） |
| KS20 | 进展义务登记与有界等待定理 | 0.2：进展与时间义务登记表（krepi「证明门的预算、复用与进展登记」本版）；0.4：有界等待定理与多核引理（krepi「证明：SMP 组合与进展」本版） |
| KS21 | 栈最坏界与执行时间界 | 0.2：栈最坏界与步数界（krepi「证明门的预算、复用与进展登记」本版）；0.4：执行时间的实测登记（krepi「证明门的预算、复用与进展登记」余部） |
| KP11 | CPU 亲和性与可用并行度 | 0.3：绑核与并行度查询（krepi「SMP 内核与合并镜像」本版）；0.7：应用可见的亲和性设置接口（krepi「SMP 内核与合并镜像」余部） |
| KP13 | 多核测试设施 | 0.3：多核运行器与四核冻结回归（krepi「SMP 内核与合并镜像」本版）；0.5：多核长时压力门（krepi「质量与性能」本版） |
| KP18 | 每核追踪与并发可观测性 | 0.3：锁等待与持有的计数（krepi「SMP 内核与合并镜像」本版）；0.6：其余并发事件的追踪（krepi「SMP 内核与合并镜像」余部） |
| KP19 | 并发原语的可证明设计与保证阶梯 | 0.2：第一条并发连接证明的试点（krepi「证明：SMP 原语与并发后端」先行）〔表外〕；0.3：并发原语的设计与保证阶梯（krepi「证明：SMP 原语与并发后端」本版） |
| BP01 | 固件交接契约与各板冷入口 | 0.2：交接契约的主机与 QEMU 一侧（krepi「CM5 板级支持」先行）；浮动：CM5 上的入口复核（krepi「CM5 板级支持」浮动） |
| BP02 | 异常向量、故障记录与受控重启 | 0.3：多核致命路径与符号化（krepi「SMP 内核与合并镜像」本版）；0.5：内核故障后的受控重启（krepi「电源、热与生命周期设备」先行） |
| BP06 | PSCI 与次核启动的板级事实 | 0.3：Pi 5 四核判据与事实表（krepi「SMP 内核与合并镜像」本版；krepi「CM5 板级支持」先行）；浮动：CM5 上的沿用与复位关机核对（krepi「SMP 内核与合并镜像」浮动；krepi「CM5 板级支持」浮动；krepi「电源、热与生命周期设备」浮动） |
| BP09 | 调试 UART 与早期控制台 | 0.4：早期控制台选定与应急串口（krepi「CM5 板级支持」本版）；浮动：CM5 上电后的串口复核（krepi「CM5 板级支持」浮动） |
| BP10 | 启动镜像、启动包与装载布局 | 0.4：窗口检查与 CM5 装载布局（krepi「CM5 板级支持」本版）；0.5：随只读卷的启动包收缩（krepi「存储栈」先行） |
| BP12 | CM5 的设备树：共用核心、每族 overlay 与选用 | 0.4：官方 IO 板的树、核心与横握 overlay（krepi「CM5 板级支持」本版）；浮动：翻盖载板的 overlay（krepi「翻盖整机的接入与验收」本版） |
| BP13 | CM5IO 上的启动与冻结回归子集 | 0.4：主机可关闭的清单与文档（krepi「CM5 板级支持」本版）；浮动：首次上电与冻结回归子集（krepi「CM5 板级支持」浮动） |
| BP14 | 横握与翻盖整机的板级接入与复验 | 0.6：横握整机的板级接入（krepi「整机验收」本版）；1.1：翻盖发布修订的复验（krepi「整机验收」余部；krepi「翻盖整机的接入与验收」余部）；浮动：翻盖整机的板级接入（krepi「翻盖整机的接入与验收」本版） |
| BP15 | 版本登记表与整机配置管理 | 0.2：登记表的列与规则（krepi「CM5 板级支持」先行）；0.6：整机登记行与配置管理（krepi「整机验收」本版） |
| BP16 | HIL 镜像投递、被测载荷与板上证据通道 | 0.2：载荷规则与投递判定（krepi「CM5 板级支持」先行）；0.6：复测镜像与出厂诊断载荷（krepi「整机验收」本版） |
| BP17 | 固件与实验台变更后的复验与回归分层 | 0.2：复验规则扩到 CM5 的改写（krepi「CM5 板级支持」先行）；0.6：回归分层写进清单（krepi「整机验收」本版） |
| BP18 | 启动时间的测量与预算 | 0.4：冷启动回归的时间记录（krepi「CM5 板级支持」本版）；0.6：整机上的预算对照（krepi「整机验收」本版） |
| BP19 | 启动与板级汇编、unsafe 站点的证明对象 | 0.2：一个汇编站点的证明试点（krepi「证明：启动、板级汇编与 unsafe 站点」先行）〔表外〕；0.3：启动与板级汇编站点的证明（krepi「证明：启动、板级汇编与 unsafe 站点」本版） |
| BP20 | 入口缓存维护范围与固件一致性约定 | 0.3：维护范围的区间正确性证明（krepi「证明：cache/TLB 原语与缓存维护范围」本版）；浮动：CM5 上的负例与差分重取（krepi「证明：cache/TLB 原语与缓存维护范围」浮动） |
| DV13 | 最小恢复客户端与持有者交接 | 0.2：交接规则与测试用持有者（krepi「设备权限、输入与显示」本版）；0.6：恢复客户端的产品行为（krepi「安全生命周期」本版） |
| DV15 | USB 设备类驱动 | 0.2：启动协议键盘与一层集线器（krepi「设备权限、输入与显示」本版）；0.6：报告协议的解析（krepi「设备权限、输入与显示」余部）；0.9：USB 指点设备（krepi「设备权限、输入与显示」余部） |
| DV16 | 产品屏驱动与背光机制 | 0.6：横握产品屏驱动与背光机制（krepi「设备权限、输入与显示」余部；krepi「产品屏与键盘驱动」本版；krepi「电源、热与生命周期设备」本版）；浮动：翻盖产品屏驱动与背光机制（krepi「翻盖整机的接入与验收」本版） |
| DV17 | 产品键盘驱动 | 0.6：横握产品键盘驱动（krepi「设备权限、输入与显示」余部；krepi「产品屏与键盘驱动」本版）；浮动：翻盖产品键盘驱动（krepi「翻盖整机的接入与验收」本版） |
| DV18 | 存储控制器驱动 | 0.2：VirtIO 块设备改接 DMA 授权（krepi「设备权限、输入与显示」本版）；0.5：SD 主机与 eMMC 控制器（krepi「存储栈」先行） |
| DV19 | 低速外设驱动与 pinmux/GPIO 服务 | 0.2：风扇、熵与挂钟的设备一侧（krepi「CM5 板级支持」先行；krepi「SMP 内核与合并镜像」先行；krepi「线程化运行时、熵与挂钟」本版）；0.5：引脚与 GPIO 服务及其余控制器（krepi「电源、热与生命周期设备」先行） |
| DV22 | 设备证据通道、设备端口胶水与诊断载荷 | 0.2：QEMU 与 Pi 5 的注入采集证据（krepi「设备权限、输入与显示」本版；krepi「R04 交互闭环」本版）；0.6：横握产品路径的驱动证据（krepi「整机验收」本版）；0.9：桌面联合验收的设备证据（krepi「桌面联合验收」本版）；浮动：翻盖产品路径的驱动证据（krepi「翻盖整机的接入与验收」本版） |
| DV23 | 证明：设备授权与 IRQ 路由 | 0.2：授权状态机与授权表的证明（krepi「证明：设备授权与 IRQ 路由」本版）；0.3：寄存器与中断控制器站点的证明（krepi「证明：设备授权与 IRQ 路由」余部）〔表外〕 |
| PW02 | CM5 的温控切片与电源、热事实的板上核对 | 0.4：CM5 的温控参数行（krepi「CM5 板级支持」本版）；浮动：电源与热事实的板上核对（krepi「CM5 板级支持」浮动） |
| PW03 | 温控参数：热特性数据、阈值动作表与按外壳复核 | 0.2：Pi 5 的热数据与温控决定（krepi「SMP 内核与合并镜像」先行）；0.6：整机的阈值动作表与按外壳复核（krepi「电源、热与生命周期设备」本版） |
| PW11 | 电源键与载板电源事件 | 0.5：电源键与电源事件（krepi「电源、热与生命周期设备」先行）；0.6：掉电预警的接收与投递（krepi「电源、热与生命周期设备」本版）〔表外〕 |
| PW16 | 实时时钟、挂钟来源与闹钟唤醒 | 0.2：固件 RTC 读写与涓流充电（krepi「线程化运行时、熵与挂钟」本版；krepi「CM5 板级支持」先行）；0.5：关机后定时上电的闹钟接口（krepi「电源、热与生命周期设备」先行） |
| PW18 | 平台状态遥测与测量负载 | 0.3：四个读数的遥测（krepi「SMP 内核与合并镜像」本版）；0.6：测量模式与固定测量负载（krepi「电源、热与生命周期设备」本版） |
| PW20 | 续航、待机与翻盖冻结候选的验收 | 0.6：横握的续航与待机验收（krepi「整机验收」本版）；浮动：翻盖冻结候选的续航与待机（krepi「翻盖整机的接入与验收」本版） |
| ST10 | 内存后端：tmpfs、临时目录与 memfd | 0.5：完整语义的内存后端（krepi「存储栈」先行）；0.9：匿名内存文件与封存（krepi「Linux 兼容」本版） |
| ST13 | 消费者文件语义 | 0.6：冻结清单与核心文件语义（krepi「存储栈」本版）；0.7：记录锁与共享映射等其余语义（krepi「原生 POSIX/GNU」本版） |
| ST17 | 文档与工作区的持久化布局及过渡格式迁移 | 0.2：用户数据的落点规范（krepi「文档服务与应用平台」本版）；0.6：Job 产物与工作区的持久化（krepi「存储栈」本版） |
| ST18 | 主机交换卷与可移动块设备 | 0.8：电脑伴侣之前的导出通路（krepi「电脑伴侣与交换」先行）；0.9：交换卷与可移动块设备的接入（krepi「电脑伴侣与交换」本版） |
| ST20 | 介质健康、离线检查与修复工具 | 0.6：只读检查器与健康读取（krepi「存储栈」本版）；0.9：修复操作与入口（krepi「存储栈」余部） |
| SL01 | 威胁模型的维护与按版扩展 | 0.2：威胁模型的对照与更新（每版例行，威胁模型的按版更新）；0.6：威胁模型的对照与更新（每版例行，威胁模型的按版更新）；0.8：威胁模型的对照与更新（每版例行，威胁模型的按版更新）；0.9：威胁模型的对照与更新（每版例行，威胁模型的按版更新） |
| SL04 | 执行授权策略与代码来源分级 | 0.4：全部不授予的平凡一版（krepi「内存对象 v2」余部）；0.6：策略表定稿（krepi「安全生命周期」本版）；0.8：原生生态消费者的复核（krepi「安全生命周期」余部；krepi「内存对象 v2」余部）；0.9：Linux 兼容消费者的复核（krepi「安全生命周期」余部；krepi「内存对象 v2」余部） |
| SL05 | 统一策略检查点与会话使用策略 | 0.2：默认放行的检查点与操作类别表（krepi「文档服务与应用平台」本版）；0.6：按策略拒绝的启用（krepi「安全生命周期」本版） |
| SL09 | A/B 选择、试运行与健康确认 | 0.4：固件按分区切换的实机探针（krepi「安全生命周期」先行）；0.6：切换状态机与试运行（krepi「安全生命周期」本版） |
| SL11 | 恢复介质与恢复流程 | 0.6：分级规格、状态码与主机恢复工具（krepi「安全生命周期」本版）；待定：设备内的第二级恢复（krepi「安全生命周期」待定） |
| SL16 | 受信密钥服务与能力契约 | 0.6：能力契约与研究门提案（krepi「安全生命周期」本版）；待定：密钥服务的实现（krepi「安全生命周期」待定） |
| SL22 | 发布 profile、可信基清单与声明的安全部分 | 0.2：发布 profile 的首次扩充复核（krepi「证明：二进制对应与发布声明」先行）；0.6：发布 profile 与用语规则的定稿（krepi「证明：二进制对应与发布声明」本版）；0.8：语言生态进入之后的 profile 复核（krepi「证明：二进制对应与发布声明」余部）；0.9：Linux 兼容进入之后的 profile 复核（krepi「证明：二进制对应与发布声明」余部） |
| SL24 | 发布之后的安全维护 | 0.6：维护规则的第一版（krepi「1.0 联合验收与整机流程」先行）；1.0：漏洞处置演练与对外支持说明（krepi「1.0 联合验收与整机流程」本版） |
| AP01 | 常驻 root、服务清单与名册 | 0.2：清单扩展与名册（krepi「文档服务与应用平台」本版）；0.6：可执行规格与动态子项（krepi「EL0 可信基可执行规格」本版） |
| AP05 | 取消、强制停止与 worker 回收 | 0.2：取消、强杀与回收的功能（krepi「线程、等待、上调与用户拷贝」本版）；0.5：取消与回收状态机的可执行规格（krepi「EL0 可信基可执行规格」先行） |
| AP06 | Job 的预算、记账与内存上限 | 0.2：账本、错误码与压力信号分发（krepi「并行作业，Python 与 Lean 首样例」先行）；0.6：耗尽次序、保留量与内存上限验收（krepi「并行作业，Python 与 Lean 首样例」余部） |
| AP09 | 类型化共享值与值表示登记 | 0.4：值容器与已登记各类（krepi「文档服务与应用平台」余部）；0.9：随规格到位的其余各类（krepi「文档服务与应用平台」余部） |
| AP11 | 语言运行时与文档、Job 的接合 | 0.4：首样例经 Job 运行（krepi「并行作业，Python 与 Lean 首样例」本版）；0.8：文档级调用与 checker 绑定（krepi「完整 CPython 生态」本版；krepi「Lean 与形式化工作台」本版） |
| AP12 | 应用登记与生命周期 | 0.2：镜像内的静态登记（krepi「文档服务与应用平台」本版）；0.6：安装后应用的入驻（krepi「安全生命周期」本版） |
| AP13 | 系统配置区与 powerbox 转授 | 0.4：请求转授协议与配置模式（krepi「文档服务与应用平台」余部）；0.6：配置的版本回退与授予项撤回（krepi「文档服务与应用平台」余部） |
| AP14 | kosmo 集成入口与一致性测试 | 0.2：端口的设备实现与一致性测试首跑（krepi「R04 交互闭环」本版）；0.9：桌面联合验收（krepi「桌面联合验收」本版） |
| AP16 | R04 闭环与整机流程的系统一侧 | 0.2：R04 闭环的收据（krepi「R04 交互闭环」本版；krepi「文档服务与应用平台」本版）；0.6：整机流程 1 的子集（krepi「整机验收」本版）；1.0：联合验收的流程用例（krepi「1.0 联合验收与整机流程」本版） |
| AP19 | 稳定契约 v1 与合规测试 | 0.8：内核、平台层与服务协议的冻结（krepi「平台 ABI/SDK v1 稳定契约」本版）；1.0：文档格式一面的冻结（krepi「平台 ABI/SDK v1 稳定契约」余部）〔表外〕 |
| AP20 | 诊断：故障记录、日志与追踪 | 0.2：故障记录与日志的最小集（krepi「文档服务与应用平台」本版）；0.6：持久日志与诊断导出（krepi「文档服务与应用平台」余部） |
| AP25 | 学习活动：教师端与课堂、交换的文档语义 | 0.9：交换的文档语义（krepi「教师端与课堂」先行；krepi「电脑伴侣与交换」本版）；1.1：课堂在设备一侧的入口（krepi「教师端与课堂」本版）〔表外〕 |
| NW12 | USB 设备模式的功能层 | 0.8：设备模式的功能层（krepi「网络与 TLS」余部）；0.9：电脑伴侣一侧的接用（krepi「电脑伴侣与交换」本版） |
| RT02 | CRT、启动约定与启动消息 | 0.2：参数块与线程入口（krepi「线程化运行时、熵与挂钟」本版）；0.7：动态程序的启动向量与描述符交接（krepi「glibc 与动态装载」本版） |
| RT03 | sysroot、目标定名与移植配方 | 0.2：系统定名与线程运行时的 sysroot（krepi「线程化运行时、熵与挂钟」本版）；0.7：建在 glibc 上的 sysroot（krepi「glibc 与动态装载」本版） |
| RT04 | Rust std 的原生移植 | 0.2：线程后端与系统配置（krepi「线程化运行时、熵与挂钟」本版；krepi「R04 交互闭环」本版）；0.7：建在 glibc 上的完整原生配置（krepi「glibc 与动态装载」本版） |
| RT07 | 浮点环境与 IF-21 的逐版关闭 | 0.2：线程的浮点环境与继承（krepi「线程化运行时、熵与挂钟」本版）；0.7：信号与插件前后的浮点环境（krepi「原生 POSIX/GNU」本版；krepi「glibc 与动态装载」本版） |
| RT16 | EL0 装载器与解释器装载 | 0.5：静态程序从只读映像装载（krepi「存储栈」先行）；0.7：解释器与程序的一并装载（krepi「glibc 与动态装载」本版；krepi「证明：新内核入口」本版） |
| RT24 | 上游跟踪、基线刷新与发布声明 | 0.2：重验映射与运行时声明（每版例行，工程基座与发布工程）；0.6：重验映射与运行时声明（每版例行，工程基座与发布工程）；0.8：重验映射与运行时声明（每版例行，工程基座与发布工程）；0.9：重验映射与运行时声明（每版例行，工程基座与发布工程） |
| RT25 | 证明：分派、装载复验与本域新入口 | 0.2：分派的三条义务与 SDK 的内核前提（krepi「证明：对象生命周期、等待与顺序组合」本版；krepi「证明：上下文、用户拷贝与私有 VM」先行）；0.7：装载复验的证明对象清单（krepi「证明：新内核入口」本版） |
| LG01 | 引擎选型、版本基线与组件归属 | 0.2：Python 与 Lean 的引擎和版本决定（krepi「并行作业，Python 与 Lean 首样例」先行）；0.8：形式化系统与版本的决定（krepi「Lean 与形式化工作台」本版） |
| LG02 | 平台适配层与运行时准入 | 0.4：newlib 上的薄层与准入测量（krepi「并行作业，Python 与 Lean 首样例」本版）；0.8：取消接线、标准流与额度告知（krepi「完整 CPython 生态」本版；krepi「Lean 与形式化工作台」本版） |
| LG13 | 第一方 Python 模块与 kalyx 绑定 | 0.8：文档、Job 与画布模块（krepi「完整 CPython 生态」本版）；0.9：受控 I/O 模块（krepi「完整 CPython 生态」余部）；1.1：kalyx 的 Python 绑定（krepi「完整 CPython 生态」余部） |
| LG24 | 上游跟进、许可核对与支持范围声明 | 0.2：上游跟进、许可核对与支持范围（每版例行，工程基座与发布工程）；0.6：上游跟进、许可核对与支持范围（每版例行，工程基座与发布工程）；0.8：上游跟进、许可核对与支持范围（每版例行，工程基座与发布工程）；0.9：上游跟进、许可核对与支持范围（每版例行，工程基座与发布工程） |
| FV01 | 证明范围的分版规划与入口承接 | 0.2：入口与未证义务的台账（每版例行，证明工程与声明）；0.6：入口与未证义务的台账（每版例行，证明工程与声明）；0.8：入口与未证义务的台账（每版例行，证明工程与声明）；0.9：入口与未证义务的台账（每版例行，证明工程与声明） |
| FV07 | 整机安全定理与安全性质的逐版保持 | 0.2：两条整机定理的陈述（krepi「证明：内存、页表、设备与 DMA」先行）；0.6：两条整机定理的证明（krepi「证明：内存、页表、设备与 DMA」本版）；0.8：原生生态新机制上的保持核对（krepi「证明：内存、页表、设备与 DMA」余部）；0.9：Linux 兼容新机制上的保持核对（krepi「证明：内存、页表、设备与 DMA」余部） |
| FV09 | 后续各版新内核入口的证明承接 | 0.6：创建、调度与关机入口的余项承接（krepi「证明：内存、页表、设备与 DMA」本版）；0.7：解释器装载等新入口的承接（krepi「证明：新内核入口」本版）；0.9：两项装载属性的余项与收尾（krepi「证明：新内核入口」余部） |
| FV10 | 进展与时间义务的登记、栈界与时间界 | 0.2：登记、栈界与步数界（krepi「证明门的预算、复用与进展登记」本版）；0.4：两条进展定理（krepi「证明：SMP 组合与进展」本版） |
| FV11 | EL0 可信基的可执行规格 | 0.2：分批提前的纯逻辑小对象（krepi「EL0 可信基可执行规格」先行）；0.6：规格的共同做法与守卫核对（krepi「EL0 可信基可执行规格」本版） |
| FV12 | EL0 可信基的定级扩展与过渡等级 | 0.2：过渡等级与组件表首版（krepi「EL0 可信基可执行规格」先行）；0.6：可信基名单的汇总（krepi「EL0 可信基可执行规格」本版）；0.8：新增驱动的定级（krepi「EL0 可信基可执行规格」余部） |
| FV13 | 纯核心升级、系统初始化与跨工程连接定理 | 0.9：root 纯核心的精化与初始化定理（krepi「证明：系统初始化与 root 纯核心」本版）；不排：定理组合与跨工程连接定理（1.0 之后的具名余项） |
| FV19 | 可证明子集与提取资格的演进 | 0.2：可证明子集的更新（每版例行，证明工程与声明）；0.6：可证明子集的更新（每版例行，证明工程与声明）；0.8：可证明子集的更新（每版例行，证明工程与声明）；0.9：可证明子集的更新（每版例行，证明工程与声明） |
| FV20 | 工具链升级与已证目标的维护 | 0.2：工具链升级与已证目标的重验（每版例行，证明工程与声明）；0.6：工具链升级与已证目标的重验（每版例行，证明工程与声明）；0.8：工具链升级与已证目标的重验（每版例行，证明工程与声明）；0.9：工具链升级与已证目标的重验（每版例行，证明工程与声明） |
| FV21 | 可信基登记与可信模型的演进 | 0.2：交互闭环的可信基清单（krepi「证明：二进制对应与发布声明」先行）；0.6：整机的清单与模型差分检查（krepi「证明：二进制对应与发布声明」本版）；0.8：语言生态的可信基清单（krepi「证明：二进制对应与发布声明」余部）；0.9：Linux 兼容的可信基清单（krepi「证明：二进制对应与发布声明」余部）；浮动：CM5 上的可信模型差分（krepi「证明：二进制对应与发布声明」浮动） |
| FV22 | 阶段声明、发布声明与保证论证 | 0.2：单核阶段声明与矩阵写法（krepi「证明：二进制对应与发布声明」先行）；0.6：首个发布声明（krepi「证明：二进制对应与发布声明」本版）；0.8：稳定契约冻结时的阶段声明（krepi「证明：二进制对应与发布声明」余部）；0.9：Linux 兼容进入之后的阶段声明（krepi「证明：二进制对应与发布声明」余部） |
| FV23 | 发布证明包、收据留存与独立复查 | 0.2：证明门收据的留存（krepi「证明：二进制对应与发布声明」先行）；0.6：证明包、外部复查与独立复验（krepi「证明：二进制对应与发布声明」本版） |
| FV24 | AI agent 参与证明的规则与证据 | 0.2：证明的回看数据（每版例行，证明工程与声明）；0.6：证明的回看数据（每版例行，证明工程与声明）；0.8：证明的回看数据（每版例行，证明工程与声明）；0.9：证明的回看数据（每版例行，证明工程与声明） |
| FV68 | 提取与发布配置的闭合及可复现内核镜像 | 0.2：提取与发布配置的对照检查（krepi「证明：二进制对应与发布声明」先行）；0.6：镜像清单与链接布局的对应（krepi「证明：二进制对应与发布声明」本版） |
| FV69 | 特权可达函数清单的生成与归属检查 | 0.2：可达函数清单第一版（krepi「证明：二进制对应与发布声明」先行）；0.6：可达函数的归属检查（krepi「证明：二进制对应与发布声明」本版） |
| QE01 | 证据模型与按板分列规则 | 0.2：收据字段与按板分列规则（krepi「CM5 板级支持」先行）；0.6：整机登记行的读法（krepi「整机验收」本版） |
| QE02 | HIL 回归清单、多板夜间运行与回归分层 | 0.2：回归清单与按实验台汇总（krepi「CM5 板级支持」先行）；0.6：回归分层与整机配置（krepi「整机验收」本版）；浮动：多板分派与排队调度（krepi「CM5 板级支持」浮动；krepi「整机验收」浮动） |
| QE05 | 模糊、属性与差分测试设施 | 0.4：统一入口与组件的模糊目标（krepi「差分随机测试推广决定」余部）；0.5：覆盖扩展、内核模糊与预算门（krepi「质量与性能」本版） |
| QE08 | 性能测量方法与噪声控制 | 0.2：测量方法与统计工具（krepi「多核收益与满载交互」先行）；0.5：性能门用的完整测量方案（krepi「多核收益与满载交互」先行） |
| QE10 | 交互时延的阈值与验收 | 0.2：阈值框架、空载验收与停止键判据（krepi「R04 交互闭环」本版；krepi「设备权限、输入与显示」本版）；0.6：四核满载下的时延验收（krepi「多核收益与满载交互」本版） |
| QE15 | 许可合规与第三方组件清单 | 0.2：缺许可文本即失败的检查（krepi「证明：二进制对应与发布声明」先行）；0.6：首份组件与许可清单（krepi「证明：二进制对应与发布声明」本版）；0.8：GPLv3 安装信息的处置（krepi「证明：二进制对应与发布声明」余部） |
| QE17 | 工具链、基线与上游依赖的刷新和重验 | 0.2：上游登记表的刷新（每版例行，工程基座与发布工程）；0.8：上游登记表的刷新（每版例行，工程基座与发布工程） |
| QE18 | 兼容矩阵工具与上游测试门的共同设施 | 0.7：矩阵运行器与首份报告（krepi「原生 POSIX/GNU」本版；krepi「完整 C++、Go 与上游门」先行）；0.9：Linux 矩阵的一列与分层（krepi「Linux 兼容」本版） |
| QE21 | 版本、1.0 的定义与支持政策 | 0.9：定版之后的编号规则（写进 ADR-0052 决策 1、7、17、18）；不排：定版的定义与支持政策（写进 ADR-0052 决策 1、7、17、18） |
| QE24 | 翻盖整机验收与 1.0 之后的复验 | 1.1：翻盖发布修订的复验清单（krepi「翻盖整机的接入与验收」余部）；浮动：翻盖接入与冻结候选的验收清单（krepi「翻盖整机的接入与验收」本版） |

## 代码清单

412 个代码按落点列出：每一行是有部分落在这一版的代码（规模所计的版本，同“落点”一列）；跨版的代码在几行里各出现一次。有部分落点为浮动、不排或待定的代码（其中另有版本部分的，也在表中相应的行）与并入别的代码的号列在表下。脚本逐项比对过代码目录、目标全集各版的内容、拆分的代码与本表连同表下的列表，没有缺漏也没有重复。

| 版本 | 代码 | 个数 |
| --- | --- | --- |
| 0.2 | KO01、KO02、KO03、KO04、KO07、KO08、KO09、KO10、KO12、KO14、KO15、KO17、KO20、KO22、KO23、KI01、KI02、KI03、KI04、KI06、KI07、KI08、KI09、KI10、KI11、KI12、KI17、KI18、KM01、KM02、KM04、KM05、KM10、KM14、KM15、KM17、KS01、KS05、KS07、KS08、KS10、KS15、KS18、KS20、KS21、KP01、BP01、BP03、BP04、BP05、BP07、BP15、BP16、BP17、DV01、DV02、DV03、DV04、DV05、DV06、DV07、DV08、DV09、DV10、DV11、DV12、DV13、DV14、DV15、DV18、DV19、DV22、DV23、PW03、PW16、ST17、SL01、SL03、SL05、SL22、AP01、AP02、AP03、AP04、AP05、AP06、AP08、AP12、AP14、AP16、AP18、AP20、RT01、RT02、RT03、RT04、RT05、RT06、RT07、RT08、RT24、RT25、LG01、LG24、FV01、FV03、FV04、FV05、FV07、FV10、FV11、FV12、FV17、FV18、FV19、FV20、FV21、FV22、FV23、FV24、FV25、FV51、FV52、FV53、FV54、FV58、FV68、FV69、FV71、QE01、QE02、QE08、QE10、QE15、QE16、QE17、QE22 | 137 |
| 0.3 | KO13、KI05、KI13、KI15、KI19、KI20、KM03、KM19、KM20、KM21、KM22、KM23、KS02、KS03、KS04、KS09、KS14、KS17、KS19、KP02、KP03、KP04、KP05、KP06、KP07、KP08、KP09、KP10、KP11、KP13、KP14、KP15、KP18、KP19、BP02、BP06、BP11、BP19、BP20、DV24、PW01、PW18、FV55、FV56、FV57、FV59、FV60、FV61、FV62、FV63、FV64 | 51 |
| 0.4 | KO05、KO26、KI20、KI21、KM06、KM07、KM08、KM09、KM11、KM12、KM16、KM24、KS06、KS19、KS20、KS21、KP20、BP08、BP09、BP10、BP12、BP13、BP18、PW02、SL04、SL09、AP07、AP09、AP10、AP11、AP13、AP15、LG02、LG03、LG04、FV10、FV14、FV15、FV16、FV65、QE05 | 41 |
| 0.5 | KO16、KO25、KI16、KI17、KI21、KS07、KS14、KP12、KP13、KP17、BP02、BP10、DV18、DV19、PW07、PW08、PW10、PW11、PW16、PW21、ST01、ST02、ST03、ST04、ST05、ST06、ST08、ST09、ST10、SL06、SL07、SL23、AP05、RT16、QE03、QE04、QE05、QE06、QE08、QE09、QE11、QE12 | 42 |
| 0.6 | KO06、KO12、KO14、KI11、KM09、KM16、KM24、KS16、KP18、BP14、BP15、BP16、BP17、BP18、BP21、DV13、DV15、DV16、DV17、DV22、PW03、PW04、PW05、PW09、PW12、PW13、PW14、PW15、PW18、PW19、PW20、ST07、ST11、ST12、ST13、ST14、ST15、ST16、ST17、ST20、SL01、SL04、SL05、SL08、SL09、SL10、SL11、SL12、SL13、SL14、SL15、SL16、SL17、SL18、SL20、SL21、SL22、SL24、AP01、AP06、AP12、AP13、AP16、AP20、RT24、LG24、FV01、FV06、FV07、FV09、FV11、FV12、FV19、FV20、FV21、FV22、FV23、FV24、FV66、FV67、FV68、FV69、FV70、QE01、QE02、QE07、QE10、QE13、QE14、QE15 | 90 |
| 0.7 | KO08、KO16、KO18、KO25、KI04、KI14、KI16、KM11、KS05、KS11、KP11、DV20、ST13、SL19、NW02、NW03、NW04、NW05、NW06、NW07、NW08、NW09、NW14、NW15、NW23、NW24、RT02、RT03、RT04、RT07、RT09、RT10、RT11、RT12、RT13、RT14、RT15、RT16、RT17、RT18、RT19、RT20、RT25、FV09、QE18 | 45 |
| 0.8 | KO14、KO19、KO21、KO25、KM02、KM16、KM24、KS12、KS13、ST18、SL01、SL04、SL22、AP11、AP17、AP19、NW10、NW11、NW12、NW16、NW17、RT21、RT22、RT23、RT24、LG01、LG02、LG05、LG06、LG07、LG08、LG09、LG10、LG11、LG12、LG13、LG14、LG15、LG16、LG17、LG18、LG19、LG21、LG22、LG24、LX01、LX02、LX03、FV01、FV07、FV12、FV19、FV20、FV21、FV22、FV24、QE15、QE17、QE19 | 59 |
| 0.9 | KI15、KI16、KM11、KM14、KS22、DV15、DV21、DV22、ST10、ST18、ST19、ST20、SL01、SL04、SL22、AP09、AP14、AP21、AP22、AP23、AP24、AP25、NW12、NW18、NW19、NW20、NW21、RT24、LG13、LG20、LG23、LG24、LX04、LX05、LX06、LX07、LX08、LX09、LX10、LX11、LX12、LX13、LX14、LX15、LX16、LX17、LX18、LX20、FV01、FV07、FV09、FV13、FV19、FV20、FV21、FV22、FV24、QE18、QE21 | 59 |
| 1.0 | SL24、AP16、QE23 | 3 |
| 1.1 | BP14、NW22、LG13、QE24 | 4 |

表下的列表（原为本表的末四行，2026-12-12 的[计划变更](../progress/history/krepi/2026-12-12-target-codes-plan-change.md)移出，内容不变）：

- 浮动（16 个）：BP01、BP06、BP09、BP12、BP13、BP14、BP20、DV16、DV17、DV22、PW02、PW17、PW20、FV21、QE02、QE24
- 不排（9 个）：KM18、SL02、NW01、NW13、FV02、FV08、FV13、QE20、QE21
- 待定（2 个）：SL11、SL16
- 并入别的代码（7 个）：KO11、KO24、KM13、KP16、PW06、LX19、FV72
