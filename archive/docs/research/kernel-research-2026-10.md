# Casxi 内核研究参考：性能、并发验证与实施实验

研究日期：2026-10-10（UTC）。状态：**候选研究，尚未采纳或实测**。本文核对 2025–2026 年论文及必要的基础工作，把结论转成 Casxi 可执行的设计实验；不替代架构契约、ADR、交付计划或当前状态。

阅读顺序：[结论与优先级](#结论与优先级) → [论文核验](#论文核验) → [设计实验](#设计实验) → [实施路线](#实施路线)。详细实验定义见 [实验矩阵](kernel-experiments-2026-10.md)。现行约束仍以 [微内核架构](../../../docs/architecture/microkernel.md)、[多核契约](../architecture/multicore.md)、[CAS 协同设计](../../../docs/architecture/cas-system-codesign.md)、[标准库支持](../../../docs/architecture/standard-library-support.md) 和 [运行时集成](../../../docs/architecture/runtime-integration.md) 为准。

## 研究范围与证据基线

检索截止研究日期，优先核对 USENIX、论文作者页面、项目官方文档和实际源码；“最新”指本次检索覆盖到的公开材料，不表示穷尽所有会议与预印本。会议论文、预印本、项目文档和本项目建议分别标识。下列提交是**本次阅读快照**，不是另建一份当前状态表。

| 材料 | 固定身份 | 本次用途与限制 |
| --- | --- | --- |
| casxi-build | [8e12d9a](https://github.com/erthoaers/casxi-build/tree/8e12d9ad8c5b4c7bd0883bcf2b57f43123a958ae) | 核对需求、ADR、任务、协调记录；记录中的测试不视为本次重跑 |
| casxi-system | [88eba41](https://github.com/erthoaers/casxi-system/tree/88eba41dcde9bd1d13f0f3796f2260e5faa0c184) | 针对资源所有权、IPC、notification 的源码阅读；不构成全仓安全审计 |
| CAS 工作负载 | [CAS 项目记录](../../progress/archive/cas.md) 与 [CAS 计划](../../plans/archive/cas.md) | 用已有数学范围选择候选实验；本次未检查 casxi-cas 源码或运行其基准 |
| 执行证据 | [System 项目记录](../../progress/archive/system.md) | 主机、QEMU、Pi 5、GUI 结论分别读取；本次没有新增这些层次的执行结果 |

源码快照给出的三个切入点：

1. [resources.rs](https://github.com/erthoaers/casxi-system/blob/88eba41dcde9bd1d13f0f3796f2260e5faa0c184/src/resources.rs) 由 EL1 主循环独占 KernelResources，明确要求 IRQ/fault 和停驻次核不能访问。SMP 的第一步应是重写并发所有权接口；直接让次核共享现有可变引用不成立。
2. [notifications/mod.rs](https://github.com/erthoaers/casxi-system/blob/88eba41dcde9bd1d13f0f3796f2260e5faa0c184/src/notifications/mod.rs) 已有保留完成结果、精确等待身份和单赢家语义，并明确不是 SMP 同步 API。研究应从这些不变量扩展到等待/唤醒与调度的组合，而非笼统再建议“增加通知”。
3. [ipc/mod.rs](https://github.com/erthoaers/casxi-system/blob/88eba41dcde9bd1d13f0f3796f2260e5faa0c184/src/ipc/mod.rs) 使用有界表、代次身份和持有引用的完成记录。表扫描在当前小容量下可能更简单、更快；只有容量扫描和真机画像显示问题后，才值得引入索引、分片或复杂无锁结构。

build 的状态条目与 system 的更新可能存在同步时差。例如 system 已有 [db9e6a6 通知提交](https://github.com/erthoaers/casxi-system/commit/db9e6a64bf533c41c5c09efcfd91f01cbeeaaf51)，不能仅凭旧状态文字断言完全没有该实现，也不能凭新增代码宣布整个通知任务验收完成。本文保留阅读身份，不修改任务状态。

## 结论与优先级

Casxi 最适合继续采用 **Rust/AArch64 硬件隔离微内核 + 普通 std 用户态应用 + 有界服务通信**。性能工作的主要抓手是减少不必要的跨域调用、让资源归账支持真实并行、控制尾延迟与回收峰值，再以完整数学和 GUI 负载决定局部优化。

近期最有价值的研究组合是 Converos 的并发建模、MCS 的服务时间归属、CortenMM 的事务式页表接口，以及 LionsOS 的批量队列与条件通知。2026 年 jwmalloc 增补用户态内存/能耗方向，Xkernel 提醒参数修改也有状态一致性成本。这里的优先级是研究建议，正式依赖仍见 [System 计划](../../plans/archive/system.md)。

| 优先级 | 研究方向 | 对 Casxi 的直接价值 | 暂不承担的结论 |
| --- | --- | --- | --- |
| 首先 | Converos + 小范围状态机 | 可靠等待、取消、死亡、超时与调度入队的组合正确性 | 模型通过不等于机器码或弱内存执行已证明 |
| 首先 | MCS + 本项目总预算模型 | 同步服务计入调用者，多个核共享父 Job 总额度 | 调度上下文捐赠不自动解决层级并行额度 |
| 首先 | CortenMM + 简单锁基线 | 页表修改、撤权、shootdown 与延迟回收的接口分离 | 不直接采用完整 MM 重构、RCU 或惰性撤权 |
| 随服务链建设 | LionsOS | 批量传输、SPSC、条件唤醒、背压与服务恢复 | 不以静态组件系统替代完整 std/Linux 兼容环境 |
| 随可信基收敛 | Asterinas + Atmosphere | unsafe 边界、类型化权限、可验证的纯状态转换 | 不改成 framekernel，不继承其他系统的证明 |
| 有真实画像后 | jwmalloc + Xkernel | 分配生命周期、回收策略和受控参数实验 | 不承诺论文中的能耗/性能倍数能在 Pi 5 重现 |
| 安全专题 | Vest + time protection | 输入格式验证，以及时间机密性的明确边界 | parser 验证、CPU 配额、独立进程均不等于密钥保密全保证 |

完整 Rust/C/C++ 标准库、POSIX/GNU/Linux 兼容、动态装载、网络/TLS、桌面框架和本地 Lean/Lake 继续是必需目标。最小静态服务与单核基线用于降低实施风险，不缩减 [ADR-0007](../../../docs/decisions/0007-userspace-standard-libraries.md) 或 [ADR-0006](../../../docs/decisions/0006-required-multicore-parallelism.md)。

## 论文核验

本节保存来源真正支持的结论及边界；后续“设计实验”是针对 Casxi 的工程推导。

### Converos：把实现轨迹接回并发模型

[Converos，ATC 2025][converos] 使用分层、不同粒度的 PlusCal/TLA+ 规格，并以执行轨迹检查实现与模型的相容性。应重点阅读 §4–5 的建模与轨迹方法，以及讨论部分对漏报的说明：trace validation 不证明 refinement，未建模组件、探索范围和轨迹覆盖仍可能留下错误。

**采用候选：**先为 notification/IPC 等待完成建立小模型，再关联控制器的实际唤醒和预算归账事件。模型应能描述错误实现，而不只是抄写理想接口。**复现门：**固定模型、工具与源码版本；报告进程数、槽数、代次范围、调度公平性、探索状态数和轨迹覆盖。本文未运行论文制品或模型检查。

### CortenMM：可组合的页表事务，证明边界需要拆开

[CortenMM，SOSP 2025][cortenmm] 将部分软件映射元数据并入页表体系，提供事务式区间操作与并发锁协议。§5 验证核心 map/unmap/query/mark 及页表结构、互斥性质。**§5.3 明确没有机器模型，且 Verus 证明代码当时与其余 OS 分开验证、未直接链接。**

§6.1 的主要性能实验使用双插槽 AMD EPYC 9965、共 384 核的虚拟化环境；§6.7 的移植结果不等于 Casxi AArch64 验收。硬件 TLB 行为、缓存维护、设备 DMA 与最终镜像不能从页表数组模型的正确性推得。

**采用候选：**先借鉴显式区间事务与页所有权，不立即取消既有映射元数据。以简单锁和严格回收为基线，分别实验地址空间级锁、分片锁及批量失效。四核机器上，复杂并发算法的固定开销可能超过减少锁竞争的收益。

### Atmosphere：验证友好的状态组织及其代价

[Atmosphere，SOSP 2025][atmosphere] 使用 Rust/Verus 验证微内核，展示扁平状态、权限与层级隔离的证明组织。应同时读隔离证明的适用配置与 §5 可信基：编译器、验证工具、规格/公理以及部分底层 Rust/汇编仍需信任。

论文讨论指出，长时间映射、传送大内存及终止操作可能长持内核大锁；其非干扰论证没有解决用户代码通过共享缓存等硬件资源产生的时间通道。

**采用候选：**选择稳定的小模块做局部验证，例如 capability 衰减、额度扣还、完成状态的单调性。持续维护受信任假设清单；先定义 API 的最坏工作量和可中断清理点，再谈扩展证明规模。单核状态函数可先验证，多核同步及硬件适配另建论证。

### Asterinas：借鉴 safe API，不改变保护域

[Asterinas / framekernel，ATC 2025][asterinas] 将敏感资源操作收束到 OSTD，特别处理用户可改内存、MMIO/DMA 等不能简单包装成普通 Rust 引用的资源。论文的语言内权限边界与 memory-safety TCB 很有参考价值，但服务仍处于同一特权地址空间；它不是 Casxi 已选的 EL0 硬件隔离架构。

**采用候选：**在现有单 Cargo package 的功能目录中，收束 usercopy、映射、页引用、设备内存与 IRQ token 的 unsafe API。每个安全包装写出别名、并发、生命周期和失败后的保证。Rust 内存安全不替代授权、数据完整性、CPU 时间或 DMA 隔离。

### LionsOS：数据队列承担工作，通知只提示检查

[LionsOS，2025 预印本][lionsos] 将驱动与服务拆成小组件，使用共享 SPSC 队列和条件通知。§5.3 的消费者请求信号机制值得关注；§6 的 UDP echo 等实验支持其特定 I/O 路径结论，不能直接推出 CAS、GUI 或通用多线程程序同样加速。

**采用候选：**显示区块、绘图点批次、文件块和大结果使用有界数据队列；短命令仍以小消息 IPC 传递。条件通知必须与“设等待标志后再次检查队列”组成完整协议。多生产者可以先各用一条 SPSC，再由受权服务合流；是否增加队列由实际内存与唤醒成本决定。

### MCS：时间也是可授权资源

[Scheduling-context capabilities，EuroSys 2018][mcs-paper] 与 [seL4 MCS 文档][mcs-doc] 提供调度上下文、预算/周期及被动服务的同步捐赠机制。这是基础工作，不能标作 2026 年新成果。

**采用候选：**同步短服务调用传递执行额度的使用权，回复、取消、超时和服务死亡后准确收回；异步长计算使用其 Job 的预算。优先级传播、CPU 额度捐赠、截止时间和并行上限分别建模。用户态锁反转仍需自己的协议；[Linux PI-futex 文档][pi-futex] 也把 PI 和 owner-death robustness 区分为不同性质。

### jwmalloc：移动设备的分配性能，先在 EL0 评估

[jwmalloc，OSDI 2026][jwmalloc] 研究统一 slab、空闲空间复用、生命周期引导回收与避免操作阻塞。§5 的保证是小型多线程用例界限内的弱内存模型检查，未覆盖用例之外的角落。§4 的实现涉及 TLS、回收线程、futex 和 madvise 等平台接口；不是可以不经适配放进 no_std 内核的现成答案。

**采用候选：**先记录表达式节点、limb、矩阵缓冲、持久结果和线程缓存的大小/寿命分布；比较当前分配器、每 Job arena、每 worker 缓存及受限后台回收。评估完整 CAS 时间、峰值驻留、取消后归还与能耗，不只测 malloc/free。尚未核验可复用源码的版本、许可和 Casxi 构建链，因此本文只建议方法实验，不指定生产依赖。

### Xkernel：参数变化也需要一致性协议

[Xkernel，OSDI 2026][xkernel] 用 Scoped Indirect Execution 支持运行中的 Linux 性能常量调整，讨论超出逐线程版本原子性的 side-effect safety 和全局转换边界。

**采用候选：**Casxi 暂以构建期/启动期配置进行对照。为队列容量、批量大小、预算发放粒度和并行上限记录单位、合法范围、状态依赖及生效时点。运行中改变这些量时，需先处理旧预约、旧代次或在途对象；不为此引入二进制热补丁系统。

### Vest 与 time protection：分别解决格式与机密性问题

[Vest，USENIX Security 2025][vest] 生成并验证 Rust 二进制解析/序列化实现。可候选用于资源包、受权消息封套或密钥导入格式的边界检查；它不证明证书信任策略、签名授权或任意加载器的安全。

[Time Protection 官方研究页][time-protection] 区分同核复用和跨核共享资源产生的时间通道，并强调充分硬件支持的必要性。**CPU 预算保证资源完整性，不自动保证时间机密性。**因此 Casxi 不能将“密钥服务独立进程”或“单独占一个核”宣传为完整侧信道隔离。

本次还检索到 [Corten — Foundational Verification of Rust Programs，2026-09 预印本][corten]，涉及 Rocq/Iris 与 Rust 语义。此条仅核对公开摘要索引，未完成全文/制品核验，列入观察项，不作为实现依据；它与 CortenMM 是不同工作。

## 设计实验

本节均为**本项目候选方案**。与现行契约一致的要求引用原文，新增实现选择需通过实验及后续评审，不因写入研究文档而生效。

### 1. 先验证“等待—完成—唤醒—回收”的组合

把当前保留完成记录扩展为可检查的状态机。下面的 pending/finished 是逻辑状态，不规定 Rust 类型或 syscall ABI：

~~~mermaid
stateDiagram-v2
  [*] --> Pending: 验权并预约
  Pending --> Signalled: 信号胜出
  Pending --> TimedOut: 超时胜出
  Pending --> Cancelled: 取消胜出
  Pending --> PeerClosed: 对端关闭或死亡
  Signalled --> Retained
  TimedOut --> Retained
  Cancelled --> Retained
  PeerClosed --> Retained
  Retained --> Released: 取走或受权放弃
  Released --> [*]
~~~

需要一起观察四种状态：等待记录、调度队列、正在运行的 dispatch、对象引用。完成从空到某一终态只发生一次，不等于可以多次入队；调度器应用完成前还必须结清旧 dispatch。完成记录已经存在但用户暂未取走时，槽和引用仍被占用。

候选模型至少包含：两个核心、一个服务、两个客户、一个取消者；两个可复用槽、代次变化和令牌耗尽分支。列出信号/超时同刻规则，分别探索信号在登记前后、完成与退出交错、旧 ticket 到达新线程、控制容量已满等情形。不能把某个有利的事件顺序预先写死。

标准库等待可复用经验证的底层机制，但共享地址等待还要定义稳定对象身份。仅用虚拟地址作键，会把解除映射前后的不同对象混淆；进程私有等待与跨进程共享等待必须分别处理。AArch64 原子内存序、IRQ handoff 和页表失效不由这个高层状态图证明，另进并发与硬件实验。

### 2. 先用严格总账，再实验每核额度

同步调用链可借鉴 MCS，但父 Job 的跨核累计额度需要独立不变量。建议先用短持锁总账建立正确性，再测其争用，之后才比较每核额度包。

一个固定预算窗口内，候选记账不变量为：

```math
B = A + \sum_i L_i + F
```

$B$ 是获准总额度， $A$ 是已经结算且不可返还的消耗， $L_i$ 是已发给第 $i$ 个执行者但尚未结算的整个额度包， $F$ 是尚未发放的余额。发包从 $F$ 转入 $L_i$；结算把实耗转入 $A$、未用部分退回 $F$。尚未结算的本核消费仍包含在 $L_i$，不能再从 $F$ 领取同一份额度。

- 额度包是独占的受信任内核记录。同步捐赠转移使用者，不复制额度；每层祖先的限制在授权时共同检查，不能只限制叶子线程。
- 一次执行只能归属一个有效包；迁移、退出、服务嵌套和超时只结算一次。父进程死亡不清空已经消耗的预算；下一预算窗口也不能无条件遗忘在途包。
- $L_i$ 的大小影响锁竞争、额度滞留和响应性。先比较小步发放与较大额度包，在相同 $B$ 和并行上限下测量，禁止以给每核完整 $B$ 的方法获得“加速”。
- 上式是授权账本约束，实际 CPU 消耗仍有计时和抢占延迟。若 $p$ 个核同时运行，每核停止误差上界为 $\delta$，才可进一步论证总超调不超过 $p\delta$；若长持锁/关中断使 $\delta$ 无界，就没有该保证。
- 用墙钟截止控制用户等待，用累计 CPU 时间控制资源总量，用并行上限控制同时执行者。三者不能互换。异步 CAS 或证明编译不能耗尽 GUI 的控制额度。

这是建议验证的模型，不是当前实现已经满足的性质，也不是 MCS 论文直接提供的层级多核方案。

### 3. 将撤权、TLB 完成和内存可复用分开

CortenMM 的价值首先在于操作接口与所有权，而非立即采用其全部数据结构。Casxi 可先建立以下候选生命周期：

| 阶段 | 允许的动作 | 必须禁止或等待的动作 |
| --- | --- | --- |
| Active | 在权限、配额内新增映射和引用 | 未授权别名、越权修改 |
| Revoking | 拒绝新引用；分批撤销映射、通知相关执行者 | 不能把“已开始撤权”返回为内存已可复用 |
| Quiescing | 等待运行访问、全部相关 TLB/ASID 失效、在途内核引用与设备操作收束 | 某核心未确认、DMA 未停止时不得回收 |
| Reclaimable | 完成所需清理/清零后返还页与元数据 | 不得留下可命中旧内容的身份或映射 |

大型销毁使用有界分块与 continuation，使控制请求有调度机会；从开始撤权到完成期间维持拒绝新增权力的逻辑状态。超时走隔离、保留资源或受控失败路径，不把超时当确认。

首个 SMP 基线可采用短持锁共享状态；拆锁时声明页表、capability、IPC、线程与分配器的锁顺序。不能持有对端完成 shootdown 所需的锁再同步等待它，也不能让等待确认的核心持续屏蔽确认所需的中断。

AArch64 的 break-before-make、TLBI 作用域、屏障、执行权限变更与代码缓存同步要按实际 CPU/平台手册和映射类型审查；CortenMM 的源码或 x86 实验不能作为指令序列模板。DMA 缓冲另有设备所有权、缓存可见性和停止协议；CPU 映射撤销不会自动阻止设备访问。

### 4. 复制与共享通过总成本选择

不要让表达式树的每个节点都过 IPC。worker 内解析与数学计算保持库调用；跨域以 Job、结果或有界批次交互。小数据复制、大数据共享只是待测策略，阈值不能来自直觉。

候选成本模型：

```math
T_{\mathrm{copy}}(n)=T_{\mathrm{ipc}}+T_{\mathrm{copybytes}}(n)+T_{\mathrm{consume}}(n)
```

```math
T_{\mathrm{share}}(n)=T_{\mathrm{grant}}+T_{\mathrm{seal}}+T_{\mathrm{map/tlb}}+
T_{\mathrm{notify}}+T_{\mathrm{consume}}(n)+T_{\mathrm{return/reclaim}}
```

计算交叉点时包含失败、取消、封存、映射和回收；复用已建立缓冲与首次建缓冲分别测量。若改用共享后只是把复制从生产者移到 UI 的反序列化/排版，就不能宣称全链路零复制。

封存要覆盖全部 CPU 可写别名及相关设备写入者。Rust 的不可变引用、内容摘要或消费者只读映射，都不能单独冻结不可信生产者。UI 只消费版本匹配的快照，描述符带对象身份、代次、边界和格式版本。

条件通知可减少空唤醒，但必须避免“消费者看到空 → 生产者认为无需通知 → 消费者睡眠”的窗口。候选协议是消费者发布需要通知的状态后再次检查队列，生产者先发布数据再按协议通知；所需原子序、重查与阻塞登记一起验证。通知合并时，队列内容才是事实来源。

### 5. 分配器与调度一起评估

jwmalloc 提醒我们，分配器优化不只影响平均运算时间，也影响其他线程的尾延迟和空闲功耗。Casxi 的候选优先顺序：

1. 在普通 std worker 内记录分配画像，区分短命表达式、跨 Job 缓存、大块连续数据和外部库/TLS 缓存。
2. 先比较基准堆与 Job arena；只有生命周期可整体结束的对象进 arena，逃逸的持久结果必须转移或复制到合适所有者。不能通过跳过资源析构泄漏句柄。
3. 每 worker 缓存有上限，跨线程释放和线程退出要能归还；后台回收计入 CPU 与内存额度，不能以控制线程无上限清扫掩盖 worker 的欠账。
4. 在内存压力下比较立即返还、延迟批量回收和缓存复用。每种策略同时报告页占用、元数据、缓存保留、缺页/系统调用数，以及取消到可复用时间。
5. 非阻塞算法仍可能有重试、延后回收与短期空间放大；不能从 non-blocking 一词推出硬实时上界。

内核继续提供页、保护与强制核算，不理解 CAS 节点类型。物理页、内核元数据与用户 allocator 分开画像；改变用户 allocator 不等于改善了内核页分配器。

### 6. 完整兼容环境应反向约束最小机制

[Lake 官方文档][lake] 涉及构建目标、工具链、依赖、缓存与执行工具。Casxi 应从一个固定真实工程提取线程、TLS、futex、文件、mmap、子进程、动态库、网络和时钟需求，再决定机制实现顺序；调用跟踪只能说明该工作负载使用了哪些接口，不能替代完整兼容矩阵。

候选两条路径共用相同内核保护机制：

- 原生 SDK 路径：普通 Rust std CAS/UI 使用版本化 Casxi 平台接口，短操作尽量在本进程完成，服务边界由权限和恢复需求决定。
- Linux ABI 路径：明确 syscall 分派、进程/线程身份、文件描述、signal/futex/mmap 等语义的权威所有者。若部分语义由 EL0 服务实现，要测额外往返、重入和服务失效；这只是实现候选，不削弱完整兼容要求。

优先级传播不能自动修复用户态 mutex；futex 也不能只有 wait/wake 两个名称而缺少比较入睡、共享身份、超时与死亡语义。不要因为最初样例单线程，就把 no-op pthread 包装为已支持标准库。

本地形式化链路继续分 PF-C 编译、PF-R 运行、PF-K 检查，覆盖实际所需的 C 编译/链接及插件。checker 收到的对象和环境必须不可变且版本绑定；进程隔离证明结果来自谁，不证明逻辑规则正确。小型 checker 可先用于隔离实验，不能关闭完整 Lean/Lake 目标。

### 7. 密钥管理需要独立的授权与威胁模型

用户提出的密钥生成/管理是本次研究输入。现行能力与计划尚不足以构成该功能的独立验收契约；**网络/TLS 的实现不能代替密钥管理验收**。以下为待评审范围，不新增 CAP 或宣称已经采纳。

| 候选边界 | 设计问题 | 验证方向 |
| --- | --- | --- |
| 密钥服务独立域 | CAS、Python、插件只能使用特定密钥操作权，不能读取原始私钥 | 越权句柄、操作类型替换、跨会话重放及撤权竞争 |
| 可信确认 | 用户确认必须绑定操作、用途、对象/摘要与一次性授权，普通 GUI 页面不能伪造确认来源 | 输入焦点与显示路径欺骗、确认后替换请求、取消后迟到提交 |
| 随机与启动 | 明确熵来源、初始化状态、故障处理；秘密生成不得接受可预测测试种子 | 冷启动、熵不足、重复状态和失败关闭 |
| 持久性 | 加密存储、恢复、更新与回滚策略必须共同设计 | 掉电后不重复消耗一次性状态；旧存储替换不可被误认成新状态 |
| 调度与微架构 | 独立域/核无法独自排除缓存、互连、DMA 与物理攻击 | 将远程攻击、本机不可信代码和物理攻击分别写成威胁范围 |

首版可在威胁模型允许时限制敏感操作期间的并发任务、收紧设备权限并使用经审查的密码库，但这些只是候选缓解措施。若目标要求抵抗设备失窃、调试口或恶意固件，需要单独核对启动信任链、秘密封装、反回滚及硬件能力；本次未证明 Pi 5 配置具备这些保证，不据此触发硬件选型或采购。

## 实施路线

下表不重排正式计划，也不承诺日历工期。底层实现、模型、测试和原始结果留在 casxi-system 或相应组件仓库；build 只保留跨仓版本与结论。实验编号 E01–E08 定义在 [实验矩阵](kernel-experiments-2026-10.md)，不是新增正式 Task。

| 建议切片 | 对应现有任务 | 可独立审阅的成果 | 进入下一步的条件 |
| --- | --- | --- | --- |
| A：并发规格与需求画像 | system/M05/T05、system/M07/T00、system/M08/T00、system/M14/T00 | 等待完成模型、并发所有权表、真实 std/Lean 依赖画像 | 原有单核前提被列明；模型界限和真实消费者依赖可复现 |
| B：受限服务链 | system/M05/T06–T08、system/M05/T11 | 转授/回滚、总预算、共享缓冲与追踪的正确性基线；E01–E03 | 死亡、取消、耗尽不绕过配额与完成唯一性 |
| C：多核正确性 | system/M08/T01–T04 | 1/2/4 vCPU 与 Pi 5 分项证据；E04 | 迁移/上下文、总额度、shootdown、回收均有负面测试 |
| D：服务与普通应用 | system/M05/T09–T10、system/M06、system/M07、system/M09 | 用户态服务和真实 std CAS/UI 闭环 | 满载下停止路径可用；显示和存储按真实路径验收 |
| E：性能候选准入 | system/M08/T05–T06、system/M05/T11 | E05–E06 的基线、参数实验、回退条件 | 同工作量收益超过噪声，尾延迟、内存与取消不退化 |
| F：完整应用环境联合门 | system/M10–M14 | E07；真实 Linux 程序和本地 Lean/Lake 端到端结果 | 完整兼容矩阵逐项满足；不能用静态子集或主机运行代替 |
| G：密钥专题 | 先补充产品/威胁模型评审 | E08 的边界清单、授权方案与验收提案 | 单独决策后才进入正式能力/任务；不借用 TLS 的完成状态 |

契约讨论、主机画像和模型可以提前推进；硬件性能结论必须等待对应硬件范围可用。长期来看，局部 Verus 证明、分片锁、用户态回收策略可以持续迭代；整核证明、大规模无锁重写、语言单地址空间、内核热补丁均不应成为首次完整产品链路的前置条件。

## 本次明确未完成的事项

本文没有运行论文 artifact、TLA+/Verus 检查、Casxi 内核构建、QEMU、Pi 5 或真实 GUI。没有测得任何新增性能倍数、取消上界或能耗值；没有证明最终机器码、全系统非干扰、DMA 隔离、持久密钥防回滚或完整 Linux/Lean 兼容。

未来采用论文代码前还要固定来源提交、许可、工具链、必要补丁、可复现命令与受信任假设。把论文方法改写到 Casxi 后，其原证明或模型检查结果不会自动转移。实验完成后在组件仓库保存原始制品，由 [项目状态](../../progress/archive/system.md) 引用准确范围；本文保持日期化研究身份。

## 一手来源

以下网页/论文于研究日期核对；内容摘要和候选建议分开，引用不代表 Casxi 已复现。

| 标识 | 年份与性质 | 来源与建议阅读位置 |
| --- | --- | --- |
| Converos | ATC 2025，会议论文 | [会议页](https://www.usenix.org/conference/atc25/presentation/tang)、[全文][converos]；§4–5、讨论中的限制 |
| CortenMM | SOSP 2025，会议论文 | [DOI](https://doi.org/10.1145/3731569.3764836)、[作者全文][cortenmm]；§4–5.3、§6.1、§6.7 |
| Atmosphere | SOSP 2025，会议论文 | [DOI](https://doi.org/10.1145/3731569.3764821)、[作者全文][atmosphere]；隔离讨论、§5 TCB |
| Asterinas | ATC 2025，会议论文 | [会议页](https://www.usenix.org/conference/atc25/presentation/peng-yuke)、[全文][asterinas]；§3–4 的资源边界 |
| LionsOS | 2025，预印本 | [作者索引](https://www.trustworthy.systems/publications/papers/Heiser_VCJGNLDZAZWPDB_25.abstract)、[全文][lionsos]；§5.3、§6 |
| MCS | EuroSys 2018，基础论文与官方文档 | [作者索引][mcs-paper]、[MCS 教程][mcs-doc]；预算、周期、被动服务捐赠 |
| jwmalloc | OSDI 2026，会议论文 | [会议页](https://www.usenix.org/conference/osdi26/presentation/wang-jiawei)、[全文][jwmalloc]；§3–5、§6 实验条件 |
| Xkernel | OSDI 2026，会议论文 | [会议页](https://www.usenix.org/conference/osdi26/presentation/chen-zhongjie)、[全文][xkernel]；§3.5 的状态转换保证 |
| Vest | USENIX Security 2025，会议论文 | [会议页][vest]；格式验证与 case study 范围 |
| Time Protection | 持续研究项目，非完成证明声明 | [官方研究页][time-protection]；硬件软件契约与时间通道 |
| PI-futex | 持续维护的官方实现文档 | [Linux 文档][pi-futex]；用户态快路径、PI 与 robust 的区别 |
| Lake | 持续维护的官方工具文档 | [Lean 文档][lake]；真实工程构建/执行与依赖，实施时再固定具体版本 |
| Corten | 2026-09 预印本，仅摘要观察项 | [arXiv 摘要][corten]；不与 CortenMM 混同，不作为本次实施依据 |

[converos]: https://www.usenix.org/system/files/atc25-tang.pdf
[cortenmm]: https://web.cs.ucla.edu/~tamir/papers/sosp25.pdf
[atmosphere]: https://mars-research.github.io/doc/2025-sosp-atmo.pdf
[asterinas]: https://www.usenix.org/system/files/atc25-peng-yuke.pdf
[lionsos]: https://trustworthy.systems/publications/papers/Heiser_VCJGNLDZAZWPDB_25.pdf
[mcs-paper]: https://trustworthy.systems/publications/abstracts/Lyons_MAH_18.abstract
[mcs-doc]: https://docs.sel4.systems/Tutorials/mcs.html
[jwmalloc]: https://www.usenix.org/system/files/osdi26-wang-jiawei.pdf
[xkernel]: https://www.usenix.org/system/files/osdi26-chen-zhongjie.pdf
[vest]: https://www.usenix.org/conference/usenixsecurity25/presentation/cai-yi
[time-protection]: https://trustworthy.systems/projects/timeprotection/
[pi-futex]: https://docs.kernel.org/locking/pi-futex.html
[lake]: https://lean-lang.org/doc/reference/latest/Build-Tools-and-Distribution/Lake/
[corten]: https://arxiv.org/abs/2609.04372
