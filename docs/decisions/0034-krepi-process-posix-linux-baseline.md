---
kind: adr
date: 2026-11-09
status: accepted
projects: [krepi]
relations:
  - {type: within, adr: ADR-0005, part: "决策 1、2"}
  - {type: within, adr: ADR-0007, part: "决策 2、5"}
  - {type: within, adr: ADR-0009}
  - {type: within, adr: ADR-0020}
  - {type: within, adr: ADR-0021}
  - {type: within, adr: ADR-0022}
  - {type: applies, adr: ADR-0021, part: "复核条件"}
  - {type: supplements, adr: ADR-0021, part: "OM-3"}
  - {type: reinterprets, adr: ADR-0021, part: "VM-1 的“致命缺页异常”"}
  - {type: reinterprets, adr: ADR-0020, part: "I3"}
delivers: ["krepi/0.1/F01/T02#D3", "krepi/0.1/F01/T02#D4"]
concludes: [OD-K04, OD-K21, OD-K22]
basis: [docs/proposals/krepi-process-posix-linux.md, docs/proposals/krepi-posix-baseline.md, progress/history/krepi/2026-11-08-f01-t02-start.md, progress/history/krepi/2026-11-09-f01-t02-decisions.md]
---

# ADR-0034：krepi 进程模型、POSIX 层、Linux 兼容、futex 身份、上调语义与 POSIX/GNU/Linux 基线

- 日期：2026-11-09（America/Los_Angeles）。
- 编号：0034。写入时 main（`892cd44`）上最大的编号是 0033（[ADR-0033](0033-kosmo-long-term-plan.md)）；开 PR 与合并前由协调会话再核对一次。
- 状态：已采纳；规则以本 ADR 为准，`krepi/0.1/F01/T02` 批 4 的 krepi PR 合并后，对使用者以 krepi `docs/architecture.md` 为准；基线的机器可读冻结清单由 `krepi/0.1/F01/T07` 按决策 8–12 生成。
- 后续变更：2026-11-16 [ADR-0052](0052-krepi-long-term-plan.md) 按负责人的决定修订决策 14 中地址空间复制与子进程线程上下文写入的阶段：两个入口与证明同在 0.4，登记在「内存对象 v2」之下（ADR-0052 决策 37）；并改变五处的读法：决策 2 的描述符偏移放在文件服务的会话里；决策 6 与决策 14 的 Linux 进程 ABI 属性与登记区间连同检查与证明在 0.8；决策 14 的 Linux 调用投递读作同步上调路径在 0.3、Linux 兼容不为它新增入口；决策 10 的“取同一 glibc”读作首次交付时的取值；决策 3、13 按阶段号写的各处按条目名读（ADR-0052 决策 36、38）。决策 1 请下一次计划变更写明的 IF-21 第 2 项措辞已随 ADR-0052 写进目标全集。原文保留决策历史，正文不改。
- 依据：负责人 2026-11-09 在协调会话中以结构化问题作答：[比较提案](../proposals/krepi-process-posix-linux.md)（下称提案一）决策摘要的 7 项（OD-K21）全部采纳推荐，FX-2 读作对 OM-3 的补充；[基线选型提案](../proposals/krepi-posix-baseline.md)（下称提案二）决策摘要第 1–5 项（OD-K22）全部采纳推荐；第 6 项 OD-K04 取 OK-1。两份提案“ADR 提交随附的改动”中推荐组合下的改动随本 ADR 在同一 PR 提交，由负责人随本 ADR 批准（[开工记录](../../progress/history/krepi/2026-11-08-f01-t02-start.md)“ADR 提交”一条）。评审后补写的五处（VM-3 映射中 futex 字的键、对 VM-1 与 I3 的读法、SH-1 的固定配置、IF-21 第 2 项的读法、异步上调的目标线程没有登记上调区时的结果）由负责人同日以结构化问题确认。问题与所选选项的原文、判据的判断与改动见 [决策记录](../../progress/history/krepi/2026-11-09-f01-t02-decisions.md)。
- 关系：交付 `krepi/0.1/F01/T02` D3、D4（D5 是 1 个 krepi PR）；对 OD-K04、OD-K21、OD-K22 作出结论。在 [ADR-0005](0005-rust-microkernel.md) 决策 1、2，[ADR-0007](0007-userspace-standard-libraries.md) 决策 2、5，[ADR-0009](0009-native-runtime-providers.md)，[ADR-0020](0020-krepi-threat-model-integrity.md)，[ADR-0021](0021-krepi-object-abi-vm-execution.md) 与 [ADR-0022](0022-krepi-extraction-blockers.md) 之内选择。按 ADR-0021 的复核条件确认其决策 6 中的 AB-5（决策 6），决定 OM-6 交给本任务的部分（决策 7）；决策 4 的区域槽代次是对 OM-3 的补充；ADR-0021 VM-1 的“致命缺页异常”与 ADR-0020 I3 的读法见决策 5。ADR-0021 与 ADR-0020 的正文不改。

## 背景

任务行见 [0.1 计划](../../plans/krepi-0.1.md) `:245`。比较、来源与推断在两份提案与 [探测记录](../../progress/history/krepi/2026-11-09-f01-t02-batch2.md) 中，这里只写规则。候选编号同提案：PM、PL、LX、FX、UP、(i)–(iii) 与 O1–O3 属提案一，PX、GX、UA、SH、UT、OK 属提案二；OM-、EX-、AB-、VM-、S1 指 ADR-0021 的条目，P、F、N、B、T 指 ADR-0020 的条目。决策 1–7 对应提案一决策摘要第 1–7 项，决策 8–13 对应提案二第 1–6 项，共 13 项，没有推迟的项。行号指 casxi-build main@`892cd44`，目标全集的行在本 ADR 的提交中只原位改写。

## 决策

### 进程、POSIX 层与 Linux 兼容

1. **进程模型（PM-1：环境进程服务所有）。**
   - **环境与所有权。** 每个 POSIX 环境（一个交互 shell 会话，或一个承载 POSIX 进程的 Job worker 环境）由进程管理器启动一个进程服务实例。环境中的全部 POSIX 进程都由这个服务以创建权创建，内核 owner 都是它，额度都从它的余量中划出（OM-6）；POSIX 父进程不持有子进程的内核 capability。
   - **四者的关系。** 线程组是一个内核 Process 的全部线程（OM-1；0.1 每进程一个线程，0.2 起多线程），线程组号即 pid。进程组与会话是进程服务中的记录：会话含进程组，进程组含进程；控制终端由 0.4 的 PTY 服务绑定到会话。POSIX 作业控制中的作业是会话中的一个进程组，前台与后台的切换由进程服务与 PTY 服务协作。平台的 Job 是服务级对象，与 POSIX 的作业、进程和线程是不同身份；一个 Job 的 worker 可以承载一个 POSIX 环境。
   - **pid。** pid、父子关系、退出状态与 rlimit 也是进程服务中的记录，只在环境内有意义；进程从启动消息得到自己的 pid。内核不分配全局 pid，返回 EL0 的只有句柄（F3、P19）。
   - **fork。** libc 向进程服务发 call；服务创建子进程，请求内核复制调用者的地址空间（0.2「内存对象 v2」），把调用线程保存的上下文（含浮点状态）写成子进程唯一线程的上下文；子进程从 `fork` 返回 0，父进程从回复得到子进程的 pid。
   - **posix_spawn。** 服务直接创建子进程，映像由 EL0 装载器装载、内核复验（VM-3），不复制地址空间；文件动作按加入的顺序作用于交给子进程的描述符集合（描述符是文件、管道或 PTY 会话的 capability），属性在子进程开始执行前设置。`fork` 与 `posix_spawn` 的权限检查都在服务中。
   - **exec。** 新映像由 EL0 装载器装载、内核复验，执行权按 ADR-0020 决策 7；pid 与服务中的记录不变。服务可以新建一个 Process 承载新映像、沿用原 pid 并销毁旧进程，内核不需要在原进程中重建地址空间的操作。
   - **孤儿、僵尸与 wait。** POSIX 的孤儿在服务中把父进程改记为环境的收养者（POSIX `_exit` 所说的 implementation-defined system process），内核所有权不变。服务读出退出原因与退出码后即可 reap 内核对象；僵尸是服务中的记录，保留到父进程 `wait`，不占内核进程槽与配额；`waitid` 带 `WNOWAIT` 时服务只读不删。
   - **Job 的取消与故障。** 取消 Job 时，root 或 Job 服务销毁该环境的进程服务，环境中的全部进程按决策 7 连带终止；进程服务故障时同样只影响一个环境。进程服务对环境的进程关系受信，不在 ADR-0020 决策 9 的名单内，按普通服务（T3）看待。
   - **次序。** `fork`、`wait`、`kill`、`setpgid` 在服务中按收到请求的先后处理（P5）；进程模型在内核侧新增的规则只有决策 7 的级联次序。
   - **浮点环境。** 内核以默认 FPCR 建立每个新进程与线程（IF-21 第 2 项）。POSIX 要求的继承由 EL0 在创建时设置：`fork` 的子进程取调用线程保存的上下文（含 FPCR、FPSR），`pthread_create` 的新线程由 pthread 库在开始前设为创建者的环境；exec 后的新映像取默认；CAS worker 的创建路径按 IF-21 第 4 项重置。IF-21 第 2 项按此读作内核建立时的初始状态（负责人确认，见决策记录）；请下一次计划变更写明措辞的一条登记为 KD-80。
2. **POSIX 层所在位置（PL-1：libc 持每进程状态，环境进程服务持进程关系）。**
   - glibc 的 Casxi sysdeps（ADR-0009）在进程内保存每进程的 POSIX 状态：描述符表（每项是文件、管道、PTY 或套接字会话的 capability 加偏移等库状态）、按进程的信号处置、按线程的信号掩码与挂起集合、cwd（目录会话的 capability）、umask 与环境变量。描述符号由 libc 分配，不是内核标识。
   - 进程关系与跨进程的 POSIX 操作（`fork`、`wait`、`kill`、`setpgid`、`setsid`、rlimit）在决策 1 的进程服务；文件、PTY 与网络服务是共用的普通服务。
   - 信号：`kill` 经进程服务检查权限后，向目标进程登记的接收线程请求异步上调（决策 5）；进程定向的信号交给哪个线程、掩码与挂起集合都在 libc，内核不保存信号的处置与掩码；`pthread_kill` 在进程内直接请求线程定向的上调；子进程死亡时由服务向父进程发 `SIGCHLD`。原型树处置中按“native signal service”写的 `rt_sigprocmask`（`legacy@ec8305c docs/glibc-linux-layer-dispositions.md:99`）改为 libc 内的状态。
3. **Linux 兼容方式（LX-2：进程内兼容运行时），含 Linux 调用的识别与分派。**
   - **识别。** EL0 装载器按 ELF 的解释器路径与属性判定 Linux 程序，内核在装载时把进程的 ABI 属性固定为 Linux（不伪装 target，ADR-0007 `:29`）。装载器同时在同一地址空间的保留区装入一个原生的兼容运行时，登记它的代码区间（决策 6），并把它登记为该进程 Linux 调用的同步上调处理者。
   - **分派。** Linux 分派表只有一个动作：把 Linux 进程的每个 Linux 调用作为一类同步上调交给它的兼容运行时，投递与返回按决策 5；哪些 SVC 是 Linux 调用按决策 6。运行时以原生调用与原生服务实现 Linux 语义，经上调返回把结果写回调用者的寄存器。内核不实现 Linux 语义，0.5 不为 Linux 调用新增内核入口（决策 14）。
   - **建在原生 POSIX 之上。** 运行时把线程的 `clone` 映射为原生线程创建，`fork` 与 `vfork` 映射为原生进程服务的 `fork`（`vfork` 按 `fork` 实现），`mmap` 映射为原生 VM 操作；Linux futex 映射为原生 futex，键按决策 4，私有标志只是提示。Linux 信号帧由运行时在 EL0 按 Linux 的 `rt_sigframe` 格式写出，`rt_sigreturn` 是一次 Linux 调用，运行时按帧内容经上调返回恢复。Linux 的 PI、robust 与 requeue futex，以及 `/proc`、`/sys` 的提供方式，由 0.5「Linux 兼容」在运行时与 EL0 服务中写定。Linux 进程复用原生进程服务、文件服务与 PTY 服务。
   - **权限与故障。** 运行时只有它所在进程的权限；Linux 程序破坏它只影响自己，内核强制的边界仍是进程（B10）。
   - **保留区。** 运行时占用 Linux 进程地址空间中的一段保留区；Linux 程序以 `MAP_FIXED` 映射到这一段时返回错误，不替换原有映射，这是与 Linux 不同的一处行为。
   - **2026-10-15 的五个接口。** 原生 glibc 不提供 epoll、eventfd、timerfd、pidfd、mount：不安装 `sys/epoll.h`、`sys/eventfd.h`、`sys/timerfd.h`、`sys/pidfd.h`、`sys/mount.h`，不定义 `EFD_`、`TFD_` 常量与 `PIDFD_NONBLOCK`、`P_PIDFD`、`CLONE_NEWNS`，在隔离的原生 sysroot 上 configure 探测为不可用；原生程序用 `poll` 与 `waitid(P_PID, pid, WEXITED | WNOWAIT)`，进程服务不接受命名空间标志，它的 `fork` 只复制原生描述符。这五个接口只在 Linux 路径上，由兼容运行时实现：epoll 建在原生 wait set 与文件服务的就绪通知上；eventfd 以 notification 加计数字实现；timerfd 以原生截止等待实现；pidfd 映射为进程服务签发的观察句柄，`waitid(P_PIDFD)` 与 `pidfd_send_signal` 经同一服务；挂载与 mount 命名空间经文件服务映射到环境的授权 VFS 命名空间，命名空间随环境而不随内核进程。Linux 进程的 `fork` 也经进程服务，父子按 Linux 语义共享的 epoll 状态与 eventfd 计数放在共享 VM 对象中。

### futex 身份与上调语义

4. **futex 身份（FX-2：区域代次）。**
   - **键由内存决定。** futex 字的键由字所在的内存决定，不由操作的私有标志决定；私有标志（含 Linux 的 `FUTEX_PRIVATE_FLAG`）只是性能提示。
   - **私有键。** 私有匿名内存（含 COW 子对象）中的字取（地址空间，字所在 VM 区域的 `(slot, generation)`，区内偏移）。地址空间以 Process 的 `(pool, slot, generation)` 表示（OM-2），区域槽在每进程定长的区域表中（S1）。
   - **共享键。** 共享对象（映射进多个地址空间的 VM 对象，VM-1）中的字取（VM 对象的 `(pool, slot, generation)`，对象内偏移）。
   - **VM 对象之外的映射（FX-2 的读法，负责人的确认见决策记录）。** 内核直接安装的映射（VM-3：装载建立的 RW 段与栈页、启动包的页）不是 VM 区域，其中的字（例如静态数据中的锁、初始线程栈上的同步对象）取（地址空间，该映射在地址空间中的记录，映射内偏移）。这类映射不受 VM 操作影响，到进程销毁才拆除，进程存活期间同一地址不会换成别的映射，所以记录不带代次；进程销毁时其上的等待按 OM-4 完成。`fork` 后子进程中对应的映射属子进程的地址空间，父子不同键。设备授权的 MMIO 页上的 futex 操作以固定错误拒绝。
   - **解除映射。** 区域的 `release` 完成（VM-2 的 completed）时，以固定错误完成以该区域为键的全部等待，与 OM-4 的“销毁时等待即时完成、等待方得到明确原因”同一规则；沿区域上的等待者链逐个完成，每步有界，进度存进区域（EX-3）。这类完成在 P9 的次序中与撤权同类。共享键随对象存活，对象被销毁时按 OM-4 完成等待。
   - **同一地址复用。** 同一地址上的新区域有不同的 `(slot, generation)`，键不同，与旧键不串扰；旧键上的等待已在 `release` 完成时结束。
   - **fork。** 子进程的区域是子进程区域表中的新身份，父子的私有键不同，私有 futex 互不唤醒；共享对象中的字父子同键（VM-1）。
   - **私有内存上的共享式操作。** 取私有键，与私有操作同键，满足 glibc robust 互斥回退所需的“shared wait/wake semantics even for process-private robust mutexes”（`legacy@ec8305c docs/glibc-linux-layer-dispositions.md:155–156`）；Linux 程序在同一个字上混用私有与共享操作时同键，只会多出虚假唤醒，调用者醒后照常重新检查值。
   - **次序。** wake(n) 唤醒最早登记的 n 个（P6）；同一转换中到期优先（P7）；强杀、超时与线程中断以完成等待记录取消等待（EX-2，P9 中的取消）。
   - **存储与可观察输出。** 等待记录内嵌在线程中，以区域、映射记录或对象为键的等待者链挂在区域、映射记录与对象上，不按需分配（krepi `docs/conventions/provable-subset.md` 的设计规则 2，ADR-0022）；查找结构与容量项由 0.2 的契约写定。键不外露：wait 与 wake 只返回结果与唤醒数，错误码不含槽号与代次（F3）。
   - **wait set。** 一个 futex 键可以登记为 wait set 的一类源；区域 `release` 时该源随之移除，wait set 报告固定原因。
   - **区域槽的代次（补充 OM-3）。** 每进程 VM 区域表的每个槽沿用 OM-3 的代次规则：单调，释放后加 1，到上限时该槽退役、本次启动内不再分配，不回绕；退役槽单独计数，空闲、已分配与退役之和等于区域表容量。负责人 2026-11-09 把这一条读作对 OM-3 的补充，OM-2–OM-4 的条文不变。它在 0.2「线程、等待、上调与用户拷贝」与 futex 一起加入；0.1 的区域表没有代次，`krepi/0.1/F04/T03`、`krepi/0.1/F04/T08` D3 与 `krepi/0.1/V10` 的判据不变，0.1 的 `release` 没有 futex 等待可完成。
   - **不变量影响（ADR-0021 决策 8 要求的估算，推断）。** 跨越的不变量：VM 组件中区域表的容量计数，reserve 的后置状态（新区域带槽的当前代次），release completed 的后置状态（代次加 1，到上限退役），以及创建与回收时区域表的初始与回收状态；等待组件中“以区域为键的等待者所指的区域存活”，以及 release completed 时以固定错误完成这些等待。受影响的目标：0.1 中证明的 `krepi/0.1/V10` 1 个（拆分时至多 2 个），`krepi/0.1/V09`、`krepi/0.1/V11` 的规格写到区域表的初始与回收状态时各 1 个，共 1–3 个，拆分时至多 6 个；0.2 的 VM 组件与等待组件的 futex 部分尚未实例化，规格从一开始就带区域槽的代次，不重验。估计陈述 PR 1–3 个，精化重证 1–3 次，完整门 1–2 次；并入 0.2 VM 规格为多线程进程与 COW 所作的修订时，不另加完整门。
5. **上调语义（UP-3：每线程登记的上调区）。**
   - **登记。** 线程登记一个上调区：处理函数入口、处理函数的栈与固定数目的保存槽，槽数的上限来自启动配置。内核在登记时确认这些页已提交，并在登记期间保持它们：对它们的 decommit 与 release 以固定错误拒绝。执行阶段只写这些页（EX-5）。
   - **保存的上下文。** 每次投递把被打断的完整用户上下文（x0–x30、SP、PC、PSTATE、`q0`–`q31`、FPCR、FPSR）逐位写进下一个空槽，字段清单与 `krepi/0.1/F03/T09` D2 的上下文布局相同；上调返回从槽中读回上下文，按 `validate`（`krepi/0.1/F03/T06` D4）校验 PC、SP、PSTATE 后恢复，槽随之释放。由此满足 IF-21 第 3 项。
   - **用户 fault handler。** EL0 的同步异常（`krepi/0.1/F03/T09` D1 的用户故障类别）在故障指令处投给故障线程：上下文与原因（原因类别、ESR 的类别位、FAR 的用户 VA）写进槽，以登记的入口与栈进入处理函数，参数寄存器给出原因与保存槽的序号；返回时重新执行故障指令，或从处理函数改写的 PC 继续。线程没有登记上调区、没有空槽或入口无效时，按没有处理函数处理：进程终止为 Faulted 并写故障记录。投给已登记处理函数的故障不写故障记录；处理函数自己的故障投进下一个槽。由 pager 供页的页在 pager 失效或死亡时，访问者的缺页同样先投给已登记的处理函数，否则进程终止为 Faulted。ADR-0021 VM-1 的“致命缺页异常”读作内核不能解决的缺页：0.2 起按本条先投给已登记的处理函数，没有时进程终止为 Faulted；ADR-0020 I3 的“同步故障只终止所属进程”读作不终止其他进程。
   - **异步上调。** 由持目标线程相应权利者请求，在目标线程下一次返回 EL0 时投递；目标阻塞时先以 `INTERRUPTED` 完成其等待记录（EX-2），再写槽并进入处理函数。待投递的请求记在线程内的固定位图中，每类一位，同类的重复请求合并。被打断的阻塞调用返回 `INTERRUPTED`；是否重启由 EL0 决定（例如 libc 按 `SA_RESTART`），内核不自动重启。目标线程没有登记上调区时，请求以固定错误失败，目标线程的状态不变，不留挂起位。`INTERRUPTED` 与这一错误的名称与取值由契约写定。
   - **线程中断。** 不写槽、不运行处理函数：目标阻塞时以 `INTERRUPTED` 完成其等待记录；目标在运行时置一个挂起位，它的下一次阻塞调用立即以 `INTERRUPTED` 返回。没有上调返回，上下文不变。
   - **有界。** 位图与槽数在登记时固定，洪泛不增长内核内存；嵌套超过槽数时进程终止为 Faulted 并写故障记录。
   - **次序（新的确定规则）。** 同一转换中当前指令的同步异常先于一切（P13）；线程中断先于异步上调结算；多类异步上调按类别编号升序投递；线程中断在 P9 的次序中计为取消；强杀与待投递的上调竞争时先到者为准（P14），强杀丢弃尚未投递的上调。
   - **可观察输出。** 处理函数看到原因类别、ESR 的类别位与 FAR 的用户 VA，看不到物理地址（N5）、对象表与区域表的槽号与代次（F3）；异步上调的发送方以 badge 或接收方表中的句柄表示（P15、P19）。
   - **承载。** POSIX 信号：libc 的上调入口取出挂起信号，按掩码选择，把槽中的上下文写成 `ucontext_t` 放在线程的栈或 `sigaltstack` 上再调用处理函数，`sigreturn` 是带改写后上下文的上调返回。Linux 信号：兼容运行时把槽中的上下文写成 `rt_sigframe`（决策 3）。Go 的信号安全点与异步抢占（DR32）由异步上调承载；Job 求值中途的协作取消（IF-02）由线程中断（阻塞中的 worker）与异步上调（运行中的引擎在安全点检查取消标志）承载。POSIX 与 Linux 信号的语义不在本 ADR（0.4「原生 POSIX/GNU」、0.5「Linux 兼容」）。
   - **0.1。** 0.1 没有处理函数，用户故障一律终止进程：`krepi/0.1/F03/T05` D3 与 `krepi/0.1/F04/T05` D4 不变。

### AB-5 与 OM-6

6. **SVC 立即数（AB-5 取 (iii)）。**
   - 原生调用用 `svc #0`；原生分派中其他立即数返回 `UNSUPPORTED_OPERATION`、不终止调用者。ADR-0021 决策 6 中 AB-5 的原生取值由此确认不变。
   - 每个进程的 ABI 属性（原生或 Linux）在装载时固定。Linux 进程另有一个装载登记的代码区间，即其兼容运行时的代码；区间在装载时固定、之后不变，须在一个已复验的 RX 段内（VM-3）。
   - 原生进程中，每个 SVC 按原生规则分派：`svc #0` 进原生表，其他立即数返回 `UNSUPPORTED_OPERATION`。Linux 进程中，ELR 落在登记区间之外的 SVC 不论立即数都进 Linux 路径（与 Linux 相同：按异常类别分派，不看立即数）；区间之内按原生规则分派。
   - **AB-5 已定部分的读法。** “原生只用一个立即数，其他立即数返回 `UNSUPPORTED_OPERATION`”约束的是原生分派；Linux 进程中不进原生表的 SVC 由 Linux 路径处理。这一读法对 (i)、(ii)、(iii) 三个选项相同，已隐含在 ADR-0021 的暂取值 (i)（按进程装载时固定的 ABI 属性选表）中，所以本决策不改 ADR-0021 的已定部分。
   - Linux 程序跳进登记区间也能发原生调用，只有本进程的权限，不扩大权限（B10）。分派是对 ABI 属性、区间与立即数的比较，所用状态在装载后只读。
   - **0.1。** 0.1 没有 Linux 进程，ABI 属性与区间到 0.5 才使用：ABI crate 的常量、`krepi/0.1/F05/T00` 的 CRT 桩与 `krepi/0.1/F04/T00` 的分派入口按原生 `svc #0` 实现，各任务行不改；装载复验对区间的检查在 0.5「Linux 兼容」加入（决策 14）。
7. **子进程的去向与 reap 的门控（OM-6 交给本任务的部分，O1 连带终止）。**
   - owner 被销毁时，它的子进程随之销毁：先销毁非进程对象，再销毁子进程；子先于父，同层按创建先后，与级联撤权的后序同形（P16）；每步工作量有界，进度存进正在销毁的进程（EX-3）。
   - 只有持该进程 CONTROL 的 owner 在它 Dead 之后 reap；进程在其非进程对象都已销毁、子进程全部 Reaped 之后才到 Dead；销毁中的进程自己 reap 它的子进程。退出原因与退出码在该进程被 reap 之前一直可读。
   - 配额：子进程 reap 时额度回到父进程，父进程 reap 时回到它的 owner，占用之和始终等于已分配（OM-6 的守恒）；没有所有权移交与配额改记。
   - 因 owner 被销毁而销毁的进程，退出原因计为 Killed；同一进程的 exit 与 owner 的销毁同时到达时先到者为准（P14）。退出原因的种类不增加。
   - 决策 1 下内核 owner 只有进程服务，POSIX 的孤儿与僵尸由服务承载，所以连带终止就是平台语义。
   - **0.1。** `krepi/0.1/F04/T08` D4 不变（退出原因 Exited、Killed、Faulted，状态机 Alive→Dying→Dead→Reaped，5 个操作），其 D5 的“进程销毁与回收按续作点分步”覆盖级联；`krepi/0.1/F04/T05` 强杀有子进程的进程时子进程一并销毁，D2、D3 不变；`krepi/0.1/F04/T02` 不加创建参数。

### POSIX/GNU/Linux 基线与 OD-K04

8. **POSIX 版本与选项组（PX-2）。**
   - 标准为 POSIX.1-2024（IEEE Std 1003.1-2024，The Open Group Base Specifications Issue 8），XSI 一致性。
   - 交付目标的选项取决策 10 的 glibc 2.42 中 `sysdeps/unix/sysv/linux/bits/posix_opt.h` 与 `posix/unistd.h` 声明为支持的选项（值为正或 0），共 51 个。Issue 8 `<unistd.h>` 选项一节的 60 个选项名中，其余 9 个写为缺口（写明不提供，不删去，[ADR-0007](0007-userspace-standard-libraries.md) `:31`）：`_POSIX_THREAD_ROBUST_PRIO_PROTECT`、`_POSIX_SPORADIC_SERVER`、`_POSIX_THREAD_SPORADIC_SERVER`、`_POSIX_TYPED_MEMORY_OBJECTS`、`_POSIX_DEVICE_CONTROL`、`_POSIX2_FORT_RUN`、`_POSIX2_UPE`、`_XOPEN_CRYPT`、`_XOPEN_UUCP`；其中 `_POSIX2_FORT_RUN`、`_POSIX2_UPE`、`_XOPEN_UUCP` 是工具（XCU）的选项，随决策 11 的名单与 0.4「终端、shell 与本机工具链」处理。
   - 8 个编译环境常量（`_POSIX_V7_*`、`_POSIX_V8_*`）不按这一规则取；glibc 2.42 只声明 V7 一组（aarch64 上只有 `_POSIX_V7_LP64_OFF64` 为 1）。
   - 原生 sysdeps 移植自己的 `posix_opt.h` 按所选选项声明；`_POSIX_MONOTONIC_CLOCK` 按 Issue 8 声明为 202405L（glibc 中为 0，运行时查询）。glibc 2.42 没有 Issue 8 的特性宏（2.43 起才有）。
   - 接口索引来源（`krepi/0.1/F01/T07` D1）：`https://pubs.opengroup.org/onlinepubs/9799919799/idx/functions.html` 与 XBD `<unistd.h>` 的选项表，加 `glibc-2.42` 的上述两个头文件。
   - `_POSIX_THREAD_PRIO_INHERIT` 与 `_POSIX_THREAD_ROBUST_PRIO_INHERIT` 在 glibc 2.42 中声明为 200809L，按本规则是目标；它们与 2026-10-13 的决定（初始原生 profile 的 `PTHREAD_PRIO_INHERIT` 返回 `ENOTSUP`）的冲突由 KD-58 的负责人决定，本 ADR 不决定。
9. **GNU 扩展范围（GX-2）。**
   - 范围是 glibc 2.42 aarch64 的 `sysdeps/unix/sysv/linux/aarch64/libc.abilist` 与 `libm.abilist`（标签 `glibc-2.42`，提交 `d2097651cc57834dbfcaa102ddfacae0d86cfb66`）中的接口，每个名字只取默认版本（最高版本）的符号，去掉 POSIX 已含的部分（决策 8）与 2026-10-15 的五个接口。
   - Linux 专有的接口不另行去掉，不按 `sysdeps/unix/sysv/linux/Versions` 排除；原生层不提供的写为缺口（ADR-0007 `:31`），在 Linux 路径上由 Linux 用户态库提供（ADR-0009 `:13`）。
   - 这一来源可由 `krepi/0.1/F01/T07` D1 机械生成，该行判据不变。
10. **AArch64 Linux UAPI 与 glibc 版本（UA-1）。**
    - Linux `v6.18.55`（`725bd2f3c81d54edccb66fead01d4c0c222e2231`）的 UAPI 与语义；glibc 2.42（`glibc-2.42`，`d2097651cc57834dbfcaa102ddfacae0d86cfb66`）。决策 8、9 的 glibc 即此版本；0.5「Linux 兼容」所用的固定版本 Linux 用户态库取同一 glibc。
    - syscall 表来源（`krepi/0.1/F01/T07` D1）：`arch/arm64/tools/syscall_64.tbl`，按 `arch/arm64/kernel/Makefile.syscalls` 取 `common`、`64`、`renameat`、`rlimit`、`memfd_secret` 各 ABI 的行，以及 `include/uapi/asm-generic/unistd.h`；glibc 的 syscall 号来源是 `glibc-2.42` 的 `sysdeps/unix/sysv/linux/aarch64/arch-syscall.h`。
11. **shell 与基础工具名单（SH-1：GNU）。**
    - 名单：bash 5.3（加官方补丁至 `bash53-020`）、coreutils 9.12、grep 3.12、sed 4.10、gawk 5.4.1、findutils 4.11.0、diffutils 3.12，取自 `ftp.gnu.org/gnu/` 的发布包；7 个包的全部程序，`/bin/sh` 由 bash 提供。
    - 名单按包、版本与固定的构建配置读（负责人 2026-11-09 确认的读法，见探测记录“其余”一节）。SH-1 的固定配置是各包发布包的默认 configure，另安装默认不安装的程序（coreutils 的 `arch`、`hostname`，`--enable-install-program=arch,hostname`），即“7 个包的全部程序”。名单即 0.4「终端、shell 与本机工具链」中“冻结清单选定的 shell 与基础工具”。基础工具指与 shell 一起交互运行的工具（管道、重定向、环境与作业控制所用），不含设备本机的编译工具链。
12. **上游测试套件（UT-2）。**
    - LTP `20260930`（提交 `2279d708c817db657611a30c427c7d06c4360049`），加决策 10 的 glibc 的 `make check`，以及决策 11 中 bash 与 coreutils 自带的测试。
    - 测试 ID（`krepi/0.1/F01/T07` D2）：LTP 为 `runtest/<文件>:<tag>` 与 `testcases/open_posix_testsuite/conformance/interfaces/<接口>/<n>-<m>.c`；glibc、bash、coreutils 按各自测试目录的命名（提案二中为推断，匹配时按上游的实际目录）。
    - `krepi/0.1/F01/T07` 的判据不变；上游测试的下载、构建与运行在 0.4、0.5 的实现条目。
13. **OD-K04（OK-1：0.2 的线程运行时建在 newlib 上）。**
    - 0.2「线程化运行时、熵与挂钟」在 0.1 的初始线程 newlib（newlib 4.6.0.20260123，由 `krepi/0.1/F05/T00` 搬运）之上加 pthread、锁与每线程状态；0.2 的 Rust 与 C++ 线程后端建在其上。
    - glibc 与原生 POSIX 仍集中在 0.4；0.4 中 newlib 与 glibc 并存，newlib 只保留给最小静态剖面并写明停止扩展的条件（目标全集 `:332` 中这一句不变）。DR30 的原生原语在 0.2「线程、等待、上调与用户拷贝」交付，glibc 在 0.4 使用它们。
    - R04 不推迟；`krepi/0.1/F05/T00` 不变。
    - 0.2 首样例的代价：Lean 与 CPython 的首样例在 newlib 上要补的 libc/POSIX 名字（探测中 Linux 构建下的上界为 145 与 238 个）作为目标全集 `:292` 负责人 ADR 的输入；libuv 与 GMP 见 KD-67、KD-68。
    - 0.2「线程化运行时、熵与挂钟」的前提由 OD-K04 改为本 ADR；熵输出方式与健康测试参数的负责人 ADR 仍是它的前提。

### 入口、引用与随附改动

14. **0.1 不新增内核入口（D4）。**
    - 本 ADR 的决定在 0.1 不新增内核入口：0.1 没有 `fork`、futex、上调与 Linux 进程，决策 4 的区域槽代次在 0.2 加入，决策 6 的原生分派同 ADR-0021 的暂取值；0.1 任务行的判据都不改。
    - 决定蕴含的以后的入口由所在阶段的契约行或目标全集条目按共用判据 OP 登记，不在本任务登记：地址空间复制与子进程线程上下文的写入（0.2「内存对象 v2」、0.4「原生 POSIX/GNU」）；futex 的 wait、wake 与作为 wait set 源的登记（0.2「线程、等待、上调与用户拷贝」）；上调区的登记、异步上调的请求、线程中断与上调返回（同一条目；POSIX 信号经异步上调的请求投递，不另设入口）；Linux 进程的 ABI 属性与登记区间（0.5「Linux 兼容」的装载复验）。Linux 调用的投递是 0.2 同步上调的又一类原因，0.5 不为它新增入口。区域槽的代次随 0.2 的 VM 与等待规格加入（决策 4），不是新入口。
15. **引用。** 下列开工记录与目标全集条目按本 ADR 的决策编号引用结论，不复述（同 ADR-0021 决策 9）：

| 引用方 | 决策 |
| --- | --- |
| `krepi/0.1/F04/T08`（ADR-0021 决策 9 中引用 OM-6 与 AB-5） | 1、5、6、7 |
| `krepi/0.1/F03/T00`（OM-6） | 7 |
| `krepi/0.1/F03/T07`（OM-6） | 7 |
| `krepi/0.1/F04/T03`（OM-6） | 4（区域槽的代次，0.2 加入）、5（0.2 起登记的上调区拒绝 decommit 与 release）、7 |
| `krepi/0.1/F03/T05`（AB-5） | 5、6 |
| `krepi/0.1/F03/T09`（AB-5） | 5（用户故障类别即 0.2 投给处理函数的类别，上下文字段清单即槽的布局）、6 |
| `krepi/0.1/F04/T00`（AB-5） | 6 |
| `krepi/0.1/F04/T05` | 7 |
| `krepi/0.1/F03/T06` | 1（浮点环境的继承）、5（槽的字段） |
| `krepi/0.1/F03/T08` D2 | 4（futex 等待是一种等待记录，0.2）、5（线程中断计为取消，0.2） |
| `krepi/0.1/F05/T00` | 6、13 |
| `krepi/0.1/F01/T07` | 1–3、8–12 |
| 0.2「线程、等待、上调与用户拷贝」（目标全集 `:285` 的前提栏） | 4、5 |
| 0.2「内存对象 v2」 | 1（`fork` 的地址空间复制）、4 |
| 0.2「线程化运行时、熵与挂钟」 | 1（`pthread_create` 的浮点继承）、13 |
| 0.2「证明：对象生命周期、等待与顺序组合」 | 4、5、7 |
| 0.4「glibc 与动态装载」「原生 POSIX/GNU」「终端、shell 与本机工具链」 | 1–5、8–13 |
| 0.5「Linux 兼容」 | 3–6、9、10、12 |

16. **不在本 ADR。** POSIX 与 Linux 信号的语义；futex 的操作集合（wait 与 wake 之外的 requeue、PI、robust）、容量与跨核实现（0.2「线程、等待、上调与用户拷贝」「SMP 内核与合并镜像」）及其证明；COW 与地址空间复制的机制；线程运行时、pthread 与 TLS 的实现；基线的机器可读冻结清单（`krepi/0.1/F01/T07`）；进程生命周期契约（`krepi/0.1/F04/T08`）；作业服务的设计（`krepi/0.1/F06/T00`）；2026-10-15 记录的其余四项选择与 2026-10-13 的优先级继承决定（KD-58）；0.2 的 Python 引擎与版本、Lean 版本（目标全集 `:292` 的负责人 ADR）；网络与 TLS 库、本机工具链的选型（0.4 的条目）。
17. **目标全集与其他文字（随附改动）。** 开工记录冻结的 [目标全集](../../plans/krepi-target-scope.md) 50 行在本提交原位处置（逐行的新旧行号对照见决策记录所引底稿）：
    - 须更新的 7 行：`:280`、`:285` 写明本 ADR 与所选的键与上调方式，`:366` 末句加本 ADR 的链接；`:288` 的前提由 OD-K04 改为本 ADR，`:362` 写负责人已决定，`:421`（CAP-22）与 `:483`（DR30）的待决定栏改为“—”，DR30 的落点不变。
    - 视决定而改的 6 行：`:328` 的前提分为本任务（进程模型与 POSIX 层架构，本 ADR）与 `krepi/0.1/F01/T07`（冻结清单）；`:332` 的前提加本 ADR 的链接，内容不变；`:333` 改为按 `krepi/0.1/F01/T07` 的冻结清单交付，并写进程、进程组与会话经环境进程服务；`:346` 加本 ADR 的链接；`:350` 写 Linux 调用作为同步上调交给进程内的兼容运行时，前提链接本 ADR；`:449`（IF-22）的 0.1 落点分为本任务（基线选型）与 `krepi/0.1/F01/T07`（冻结清单）。`:328`、`:333`、`:449` 同时处置 KD-57。
    - 只核对的 37 行：`:334` 按决策 11 写明名单与本 ADR；其余 36 行按组核对，都与本 ADR 一致、不改：模式命中的 18 行（`:123` 的信号投递与返回由决策 5 的逐位保存承载，`:124` 的浮点继承与决策 1 一致，`:80` 的共享 futex 入口与决策 4 一致，`:286` 的 COW 是决策 1 中 `fork` 的前提，`:361` 与决策 13 一致，`:344`、`:365` 与决策 3 一致）、AB-5 的 5 行（决策 6 不改原生立即数）、子进程创建的 1 行、OM-6 的 3 行（决策 7 的级联属于 `:265`，在 `:293` 证明）、futex 与上调的 8 行（`:122` 的读法见决策 1 与 KD-80）、探测样例的 1 行（决策 13 的代价作为 `:292` 负责人 ADR 的输入）。
    - 本 ADR 不改变阶段范围，不触发护栏 1 因阶段范围改变而必改的行；0.1 计划的任务行不改。
    - [应用平台设计](../architecture/application-platform.md) `:3`、`:21`、`:24`、`:33`、`:35`、`:38`、`:47`，[微内核架构](../architecture/microkernel.md) `:99` 与 [架构总览](../architecture/overview.md) `:13` 按提案一“ADR 提交随附的改动”改写（KD-19、KD-17；`:35` 按决策 6）。
    - casxi-build 其他页中与本 ADR 不一致或需要协调的文字登记为发现 KD-75–KD-81；KD-58 补记决策 8 的冲突，KD-62 按决策 4 改写；KD-17、KD-19、KD-57 处置后从 [发现登记](../../progress/projects/krepi-0.1.md#发现登记) 删去。

## 后果与复核条件

- 代价：`fork`、`wait`、`kill` 各多一次进程服务往返，进程服务是环境的单点，它故障时环境中的进程都被销毁（往返成本由 0.4「原生 POSIX/GNU」实测）；每个 Linux 调用至少两次陷入，Linux 进程中兼容运行时的保留区有一处 `MAP_FIXED` 的行为差异；Lean 与 CPython 的 0.2 首样例在 newlib 上要补的名字多。
- 复核：改动决策 4 的区域槽代次或 OM-2–OM-4 中任一项按 ADR-0021 决策 8 办理；改选 0.2 线程运行时所建的 libc 会改变 0.2 的范围，按护栏 1 办理。复核结论写入新的 ADR，不追改本 ADR。
