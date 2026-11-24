---
kind: research
date: 2026-11-16
baseline: [casxi-build@d09ad4e, krepi@ab35317]
codes: [RT01, RT02, RT03, RT04, RT05, RT06, RT07, RT08, RT09, RT10, RT11, RT12, RT13, RT14, RT15, RT16, RT17, RT18, RT19, RT20, RT21, RT22, RT23, RT24, RT25]
---

# krepi 目标域 RT：运行时、libc、动态装载与原生 POSIX/GNU

整理日期：2026-11-16（America/Los_Angeles）。本文展开 [代码目录页](../../../plans/krepi-target-codes.md#rt-运行时libc动态装载与原生-posixgnu) 中 RT 域的 25 个代码（RT01 至 RT25），每个代码写功能描述、示例、理论基础、实际应用、接口与结果、前置条件、工程要点、验证方法、版本落点与风险十项。代码的名称、所挂条目与版本落点以代码目录页与 [目标全集](../../../plans/krepi-target-scope.md) 各版一节为准，本文只展开；两者不一致时以目标全集为准，并修正本文。本文是候选研究，不代表方案已被采纳或任何功能已验收；版本结构与本文所依的决定记在 [ADR-0052](../../decisions/0052-krepi-long-term-plan.md)。各域共同的读法与写法见 [krepi 目标研究：共用约定与基础](../krepi-target-foundations.md)，版本落点的读法见其中的 [版本落点](../krepi-target-foundations.md#版本落点)。

负责人已定的事项写作“负责人 2026-11-16 已定（ADR-0052 决策 n）”；推荐默认组里负责人逐条确认的行同样写已定并加行号，如“负责人 2026-11-16 已定（ADR-0052 决策 48 的 B1-07）”；负责人整体认可的推荐默认写作“推荐默认（ADR-0052 决策 48 的 B2-43）”这样；已采纳的其他 ADR 直接写 ADR 与决策号；设计阶段自定、随该 ADR 交负责人审阅的写“设计定，随 ADR-0052 审阅”；写作“研究的推荐”“研究的判断”的只是推荐或判断，并写明由哪一版的实例化决定。还没有问的题写明由哪一版实例化的计划变更提问，并写目标全集该版一节的题号（如 Q-067）或推荐默认组（如 B-23）。研究的问题编号（写作“域键-QA 序号”“域键-QB 序号”，本域的键是 RT）照原样保留，在每一节第一次出现时括注去向，读法见共用约定页的 [研究的问题编号](../krepi-target-foundations.md#研究的问题编号)。研究原稿与它的其余编号都在项目组工件目录中，不入库。

本文由 RT 域的研究稿整理（研究写于 2026-11-15，同日经独立核对修订），按定稿的十版结构与负责人 2026-11-16 的答复改写；研究原来按现行四阶段（0.2 至 0.5）写的落点，在各节的“版本落点”里写明调整与理由，叙述里的旧阶段号逐处照代码目录页、目标全集与 ADR-0052 决策 25 的读法表换成定稿的版本号，只在对照时写作“现行 0.x”。研究写成之后合入的 ADR-0049、ADR-0050 与 kosmo 的 ADR-0051 不改变本域的结论；ADR-0051 里同本域有关的只有“显示服务器在满载验收之前要两个执行上下文”一句的前提，按读法写在 RT05。仓库里的事实以 casxi-build main@`d09ad4e` 为准，同研究所用的快照不同的地方（0.1 任务的队列位置、几条引文的行号）已照基线改写。实现现状：研究所用的 krepi 快照 main@`ab35317` 里本域在代码上是空的（`krepi@ab35317:kernel/abi/src/lib.rs:4`「No interface is defined yet」），README 写`krepi@ab35317:README.md:141`「None of this works yet」，证明一项也没有（`krepi@ab35317:README.md:43`「no proof exists」）；到 casxi-build main@`d09ad4e`，本域在 0.1 的三个任务（`krepi/0.1/F04/T00`、`krepi/0.1/F05/T00`、`krepi/0.1/F01/T07`）仍都没有开工，此后的进展以 [0.1 阶段状态](../../../progress/projects/krepi-0.1.md) 为准。

内部引用写作 `路径:行`「摘录」：casxi-build 的引文写作 `casxi-build@d09ad4e:路径:行`，行号在 main@`d09ad4e` 上核对；公开仓库写作 `krepi@ab35317:路径:行`、`kosmo@145628c:路径:行` 这样，带研究所用快照的提交号，行号不重对到更新的提交；旧树写作 `casxi-system@ec8305c:路径:行`，旧树只作参考与搬运来源，其结果不计为 krepi 的证据。外部资料在正文里写 [R1] 这样的文献记号，文末参考文献按代码分组，给出作者或机构、题名、年份、URL 与核对标注；核对标注照研究时的记录，不升级。四种写法与核对标注的细则见共用约定页的 [出处、题号与核对标注](../krepi-target-foundations.md#出处题号与核对标注)。Pi 5 与 CM5 的板级事实见 [硬件平台契约](../../architecture/hardware-platform.md)，本文用到时链接它，不另列成表。

## 域概览

**范围。** 本域管六件事。第一，**程序怎样调用内核与怎样启动**：原生调用清单与分派的演进、CRT（C 运行时启动代码）与启动消息、sysroot 与目标定名、Rust `std` 的移植。第二，**0.2 的线程运行时**：建在 newlib 上的 pthread 库、静态 TLS、原子后端、浮点环境、熵与挂钟在库一侧的接入。第三，**0.7 的原生 C 库**：glibc 的原生适配层、NPTL 的原生映射、进程内的 POSIX 状态（描述符表、路径、信号）。第四，**进程与装载**：每环境一个的进程服务、`fork` 与 `posix_spawn` 与 exec、用户身份与资源限制、EL0 装载器与解释器装载、动态链接器与 `dlopen`。第五，**终端与验收**：PTY 与 termios 服务、bash 与 GNU 基础工具、冻结清单与原生兼容矩阵门、Rust 与 C 的上游测试门。第六，**契约与维护**：稳定契约 v1 里运行时的一面、上游跟踪与基线刷新、本域新增内核入口的证明。研究写时这些内容按现行阶段分在现行 0.2 与现行 0.4 两头；定稿里第二件留在 0.2，第三、四件与 PTY、shell 在 0.7，矩阵门、上游门与稳定契约在 0.8，静态程序从只读系统映像装载在 0.5（各代码的“版本落点”）。

本域对应 krepi 仓库的两个公开主题域：`runtime-sdk`（`krepi@ab35317:docs/domains/README.md:31`「System-call dispatch and the operation inventory, application entry and CRT」，以及 sysroot、标准库、线程与 TLS、浮点环境、SDK 包）与 `compatibility`（`krepi@ab35317:docs/domains/README.md:33`「Native POSIX and GNU interfaces, the shell and terminal」，以及动态装载与 `dlopen`）；两个主题域同本域的对照见共用约定页的 [研究的分层](../krepi-target-foundations.md#研究的分层)。层次上，本域几乎全在 EL0：库（libc、`std`、CRT、动态链接器）是进程内的代码，进程服务与 PTY 服务是普通服务，都不在可信基里。本域直接碰到内核的只有三处：调用分派与装载复验（0.1 计划证明的可证明核心模块）、0.7 的解释器装载这一新入口、以及本域向 KI、KM、KO 提的需求（futex、上调、地址空间复制、转授）。

**词。** EL0 是用户态，EL1 是内核态。capability 是内核签发的权限句柄。A0–A4 是验证分级（A0 测试、A1 需求与契约、A2 可执行规格、A3 精化证明、A4 组合）。未证义务（仓库与脚本里写作 OPEN）指登记在案、尚未证明的证明义务。“条目”指目标全集里带名字的内容单位，代码挂在条目之下（负责人已定，ADR-0052 决策 20）。libc 指 C 标准库；newlib 与 glibc 是两种 libc 的实现，前者小、面向嵌入式，后者是 GNU 的完整实现。“sysdeps”指 glibc 源码里按操作系统分开的适配层。NPTL 是 glibc 的线程库实现。TLS 在本文一律指线程局部存储，不是传输层安全。rtld 与 `ld.so` 指 glibc 的动态链接器。auxv 是程序启动时由装载方交给它的一组“键、值”，HWCAP 是其中描述处理器特性的一项。PAL（平台适配层）指语言运行时与系统之间的那层适配代码。PTY 是伪终端，termios 是终端的模式与控制接口。“环境”指一个 POSIX 环境：一个交互 shell 会话，或一个承载 POSIX 进程的 Job worker 环境；“进程服务”指每个环境一个的 EL0 服务，它记 pid、父子关系、进程组与会话；“进程管理器”是 root（内核启动的第一个 EL0 进程）里创建进程的那部分。“冻结清单”指 0.1 的任务 `krepi/0.1/F01/T07` 要产出的机器可读接口清单。“矩阵”指原生兼容矩阵：冻结清单逐行对应的上游测试在板上的通过情况。“服务层”“原生个性”“Linux 个性”是研究的生态与载体专题的用语：服务层指两条生态路线共用的 EL0 服务，原生个性指 glibc 的原生移植及其上的移植，Linux 个性指兼容运行时与固定版本的 Linux 用户态；定稿的 0.7 一版就以“原生个性的地基”为主题。ADR-0007、ADR-0009、ADR-0034 是约束本域的三份负责人决定，分别定标准库是必需交付、原生运行时的提供者、进程模型与 POSIX/GNU/Linux 基线；KD-nn 是 0.1 状态页“发现登记”的编号；OD-Knn 是待负责人决定的编号。其余用语见共用约定页与交付计划。

**要点。** 下面七条是研究的结论，按定稿的结构改写：

1. **本域在研究写时横跨两头，定稿把后一头分成两版。** 研究写时主条目五个：现行 0.2「线程化运行时、熵与挂钟」，现行 0.4「glibc 与动态装载」「原生 POSIX/GNU」「终端、shell 与本机工具链」（终端与 shell 的部分）与「平台 ABI/SDK v1 稳定契约」（与 KO、AP 共有），中间的现行 0.3 没有本域的条目。定稿里 0.2「线程化运行时、熵与挂钟」不动；0.7「glibc 与动态装载」「原生 POSIX/GNU」「证明：新内核入口」三个条目与 0.8「终端、shell 与本机工具链」在 0.7 的先行部分（PTY 与 shell）构成“原生个性的地基”；0.8「平台 ABI/SDK v1 稳定契约」「完整 C++、Go 与上游门」与「原生 POSIX/GNU」在 0.8 的余部（矩阵门）属“语言生态与稳定契约”；0.6「存储栈」在 0.5 的先行部分里有本域的静态装载（RT16）。研究对本域义务的逐行核对数出 158 条，其中 31 条没有任何落点；研究另补 8 条（用户与权限模型、进程自省、rlimit 的对应、管道的提供方、SH-1 各程序的处置、Issue 8 新增接口的归类、glibc 的启动向量、glibc 内部控制信号）。研究把它们拆成 **25 个子功能（RT01–RT25）**，分六组：调用与启动（RT01–RT04）、0.2 线程运行时（RT05–RT08）、glibc 与进程内 POSIX 状态（RT09–RT12）、进程与装载（RT13–RT17）、文件语义、终端、shell 与矩阵（RT18–RT22）、契约、维护与证明（RT23–RT25）。研究写时整体属“新增”的有 3 个：RT01 调用清单的演进（定稿挂「平台 ABI/SDK v1 稳定契约」，是它在 0.2 的先行部分）、RT15 用户身份与进程自省（定稿挂「原生 POSIX/GNU」）、RT24 上游跟踪（定稿不挂条目，属每版例行的工程基座与发布工程）；另有 RT03 的定名与配方仓库、RT11 的管道、RT16 在 0.5 的静态装载是条目里原来没有的新增内容。
2. **三方分界。** 研究对本域义务的整理里第一个疑点是进程相关的三方怎样分。研究取的读法是：root 里的进程管理器归 AP（AP01），它只管“谁能创建进程、给多少额度”；每个环境一个的进程服务、PTY 服务、EL0 装载器库与管道归 RT；文件服务与命名空间归 ST；内核一侧的地址空间复制、子进程创建与转授归 KM07、KO16、KO18、KO08。公开文档把进程服务写在“EL0 服务与存储”域只是目录归属，不改变谁来设计（见下“与相邻域的边界”）。
3. **外部调研最重要的六条校准。** (a) glibc 在 Linux 之外活下来的只有 Hurd（研究的生态与载体专题）；NPTL 在非 Linux 内核上只有过一个先例，即 2015–2017 年的 Native Client 端口，它把 futex 接到沙箱接口上，不支持 requeue 与共享 futex，2.26 随端口一起删除 [R6]（部分核对：源码注释已核对，删除理由是检索摘要）；Hurd 自己不用 NPTL。所以“真实 NPTL 的原生映射”没有活着的先例可抄。(b) Hurd 把描述符表、信号与 fork 都放在 libc 里，与 krepi 已定的 PL-1 同形（但它的偏移在服务一侧每次打开的记录里，凭已有知识、未核对；krepi 的偏移放在文件服务的会话里，负责人 2026-11-16 已定，ADR-0052 决策 48 的 B1-05）；它自己的文档写 fork “is and needs to be rather bulky”，每个描述符要几次 RPC 复制，建议调用方改用 `posix_spawn` [R3]（已核对）。(c) fork 的代价有公开测量：一篇 2019 年的论文在 Linux 上测得 `posix_spawn` 约 0.5 ms、与父进程大小无关，fork 加 exec 随父进程大小线性增长；该文回顾 K42 系统时写，若当初把 fork 限制在单线程进程（如 shell），就能避开它给核心对象带来的复杂度 [R1]（已核对）。(d) Rust `std` 的平台层有实测规模：不经 libc 的系统各自的平台代码在 1,650 行（Hermit）到 5,381 行（UEFI）之间，经 libc 的“unix”一支共 13,270 行由几十个系统共用 [R10]（实测）；第三梯队目标要有具名维护者，Rust 项目不保证它能构建 [R8]（已核对）；树外维护 `std` 的 Xous 每六周要前移一次补丁 [R11]（已核对）。(e) 符合性测试：已选的 LTP 里的 Open POSIX Test Suite 针对的是 2001 年版标准、GPLv2 [R13]；The Open Group 的认证套件只到 2016 年版，没有 2024 年版（Issue 8）的套件，对开源项目有 12 个月的免费许可 [R14]（均已核对）。已定基线是 Issue 8，它新增 102 个函数 [R15]，没有任何现成套件覆盖这些新增。(f) 外联原子（outline-atomics）在非 Linux 系统上默认探测不到 LSE 指令：LLVM 的运行库对未列出的系统把标志留为 false [R16]（已核对）。
4. **对版本切分最重要的事实。** (a) 研究写时现行 0.4 的本域内容有一条清楚的依赖链：进程服务、装载器与 PTY（服务层）→ glibc 静态剖面 → bash 与作业控制 → 动态链接器 → 矩阵 → 稳定契约；第一段不依赖 glibc，能用 Rust 程序验收。定稿照这条链把前四段放在 0.7、后两段放在 0.8（负责人 2026-11-16 已定，ADR-0052 决策 1）。(b) 到“出现 bash 提示符”的最短路径是 RT13、RT14、RT16、RT09、RT10、RT11、RT12 的子集、RT19、RT20，不需要动态链接器、locale 数据与矩阵；到“能构建 CPython”还差动态装载（扩展模块）、完整的文件语义与本机工具链；到“能构建 Lean 工程”再加网络与 git。定稿里 0.7 的门有“交互 shell 与完整 C 库”一项（推荐默认，ADR-0052 决策 48 的 B2-56；门项见决策 4）。(c) kosmo 把 PTY 与 shell、完整 CPython、Lean、稳定契约当作同一个锚（R4）；研究认为本域任何切分都要先定这个锚怎样读，这是 RT-QA2（已定：ADR-0052 决策 1、7、22、41）：锚 R4 读作 krepi 0.8 的实例化，它要的四样分在 0.7 与 0.8（ADR-0052 决策 25），kosmo 一侧由它自己的计划变更改写。(d) 稳定契约不能早于完整 CPython 与本机编译链路（ADR-0005），所以它天然是原生路线的最后一段，定稿在 0.8，0.8 的门也是内核入口的收口线（负责人 2026-11-16 已定，ADR-0052 决策 15）。(e) 0.2 至 0.6 期间新增的内核入口到 0.8 冻结前若设计有误，只能带着弃用进 v1；glibc 的内核需求到原生 C 库那一版才集中暴露（研究对同类系统的比较），这是研究建议在 0.2 做“只构建”探针的理由，即 RT-QA12（已定：ADR-0052 决策 15、36）：已定的是收口线与两项 Linux 装载属性前移到 0.8，探针本身随 B-05 在 0.2 实例化时问（RT09）。
5. **研究列为最重要的问题与它们的去向**（各题的内容写在有关代码一节）：现行 0.4 之内本域怎样分段、服务层是否先行，是 RT-QA1（已定：ADR-0052 决策 1、7、15、36），与 NW 域的 NW-QA2（已定：ADR-0052 决策 1、7、15、36）同题，定稿把它分成 0.7 与 0.8 两版，0.7 之内怎样设检查点随 B-07 在 0.7 实例化时问（见“域内依赖与建议顺序”）；kosmo 的锚 R4 是否必须同版到达是 RT-QA2（见上）；矩阵“全 PASS”的分母与通过线是 RT-QA3（已定：ADR-0052 决策 16）（RT21）；glibc 钉住一个版本还是逐版跟是 RT-QA4（已定：ADR-0052 决策 38、48 的 B1-12）（RT24）；glibc 适配层、Rust `std` 与兼容运行时是否共用一个 POSIX 适配库是 RT-QA13（0.7 实例化时问：目标全集 0.7 一节的 Q-095）（RT11）；单用户设备上的用户与权限模型是 RT-QA7（0.5 实例化时问：目标全集 0.5 一节的 Q-087）（RT15）。
6. **规模（研究推算）。** 研究估 25 个子功能合计约 56–100 个任务、142–287 个计入预算的 PR；研究的生态与载体专题对同一范围的估计是 30–49 个任务，研究高出的部分来自信号层、描述符层、用户与自省、文件语义的库一侧、上游门与维护。代码目录页在研究之后做了几处跨域的去重（矩阵的共用工具计在 QE18、支持范围说明计在 QE19 与 AP19、基线刷新的总规则计在 QE17、0.7 的解释器装载证明计在 KO25；调试串口上持有 PTY 主端的控制台程序加计在 RT19），按它的分列本域是 55–96 个任务、140–278 个 PR：0.2 约 13–20 个任务、31–54 个 PR，0.5 约 1 个任务、2–3 个 PR，0.7 约 36–67 个任务、94–198 个 PR，0.8 约 5–8 个任务、13–23 个 PR。0.7 的部分单独就相当于半个到将近一个 0.1，不含 LG 的各语言平台与 NW 的网络。这些数依赖 0.1 的实际速度，要在 0.1 阶段门的增量复查时再核对（负责人已定，ADR-0052 决策 50）。各代码的规模写在各自的“工程要点”。
7. **没有核对到的重要事实**：glibc 上游对新操作系统移植的接纳条件（维基页被反爬程序拦截，只见检索摘要）；Hurd 的 aarch64 移植在 glibc 一侧的现状（2024 年的补丁只合入一部分，此后的季度新闻没有 glibc 一侧的消息）；glibc 2.42 实际提供了 Issue 8 新增函数里的哪些；NPTL 在 2.42 里除旧树数过的 13 种系统调用之外对 Linux 的隐含依赖（`clone3`、rseq）在真实构建里的全貌；sed 与 gawk 的许可版本。另：krepi 上每次文件操作一次 IPC、进程服务往返、`fork` 的复制成本都没有实测。

**与相邻域的边界。**

| 相邻域 | 对方管什么 | 本域管什么 |
| --- | --- | --- |
| AP 应用平台服务 | root 与其中的进程管理器、服务清单与名册（AP01）；Job 服务与环境随 Job 的创建和销毁（AP05）；平台 SDK 的服务客户端库与应用打包（AP17）；服务协议的线格式（AP18）；稳定契约的服务协议与文档格式两个版本面（AP19） | 每环境一个的进程服务本身（RT13）；sysroot、目标描述与 `krepi-abi`、`krepi-sdk` 两个 crate 里的内核调用与启动部分；稳定契约里 PAL、libc 与启动约定的一面（RT23） |
| ST 存储 | 文件服务、VFS、命名空间与目录句柄（ST08、ST09）；打开文件描述（偏移与状态标志）放在 ST08 的会话里（负责人 2026-11-16 已定，ADR-0052 决策 48 的 B1-05）；内存后端（ST10）；消费者文件语义在服务一侧的实现（ST13）；只读系统映像（ST05、ST06） | libc 一侧的描述符表、路径到目录句柄的映射、`stat` 一族结构的换算（RT11、RT18）；管道与 FIFO 的提供方（RT11，研究建议放在进程服务里）；装载器从只读映像取可执行对象的库代码（RT16） |
| KI IPC 与等待 | futex、wait set、上调区、异步上调与线程中断的内核机制（KI03–KI07）；信号所需的上调支撑与对照表（KI14）；就绪通知的协议（KI16） | 建在它们之上的库：pthread 的锁与条件变量、libc 的信号层（RT12）、`poll` 与 `select` 的库一侧（RT11） |
| KM 内存 | 地址空间复制（KM07）、文件后备对象（KM08）、映射语义的对应表（KM11）、执行权与 W^X（KM12）、记账与耗尽（KM15、KM16）；KM13（动态装载的内存支撑）已并入 LG21、RT17、SL04 | `fork` 的服务与库一侧（RT14）；libc 的 `mmap` 一族；动态链接器的装载序列（RT17，含并入的 KM13 的这一部分）；分配器遇到提交失败时的行为 |
| KO 对象与 capability | 线程对象（KO02）；子进程创建的演进（KO16）；POSIX 进程语义的内核一侧（KO18）；转授通路与播种上限（KO08）；能力查询与清单版次（KO20）；内核 ABI 的冻结（KO21） | 启动约定（固定槽、启动消息）在 CRT 一侧；描述符表交付给子进程的协议；调用清单的数据与检查工具 |
| KS、KP | 挂钟服务（KS10）；原生 POSIX 的时间与调度接口的语义（KS11）；优先级继承互斥的调度策略（KS05）；亲和性与可用并行度（KP11）；并行度的定义与子进程的预算继承（KS13） | 这些接口在 libc 与 `std` 里的包装（KS10 标准库一侧的接入在 RT08）；`available_parallelism()` 的读法与 `std` 读并行度的接线（RT04） |
| SL 安全生命周期 | 熵服务与健康测试（SL03）；执行授权策略（SL04、KO06）；发布签名与许可合规（SL23） | 熵在 libc 与 `std` 里的接入（RT08）；装载器与动态链接器遵守执行权规则；许可事实的清点（分析归 QE） |
| NW 网络 | 网络服务与套接字会话的协议、glibc 的套接字适配（NW05）；DNS 解析库（NW06） | 描述符表里套接字这一类项的通用部分；本地套接字（AF_UNIX）若在原生层提供，提供方随 RT11，与 LX13 共用一份 |
| LG 语言平台 | C++ 标准库与异常（LG05）、Go 端口（LG07、LG08）、CPython（LG09 起）、Lean（LG14 起）、本机工具链（LG18、LG19）、运行时生成代码（LG21）、调试与剖析（LG22） | 它们脚下的 C 库、动态装载、进程与信号；编译器辅助运行库与原子后端（RT06）；C++ 展开器与线程取消的接合点（RT10） |
| LX Linux 兼容 | 兼容运行时、Linux 系统调用、epoll 等五类接口、Linux 用户态；识别 Linux 程序的规则与兼容运行时的装入（LX01） | 兼容运行时复用的进程服务、PTY 服务、装载器对解释器路径的支持；矩阵工具（RT21，共用部分在 QE18）给 Linux 矩阵复用；POSIX 适配库是否共用（RT11） |
| DV、BP | 串口与显示、输入设备服务；启动包与装载布局 | PTY 的主端由谁持有（kosmo 的终端视图，或调试串口上的控制台程序） |
| FV 形式化 | 证明方法、后端选型、未证义务的规则；各版新入口的承接（FV09） | 本域的证明对象清单：分派、装载复验、解释器装载（RT25） |
| QE | 兼容矩阵的总账与矩阵工具的共同设施（QE18）、契约测试与支持范围说明的模板（QE19）、上游登记表与刷新的总规则（QE17）、许可合规分析、发布声明 | 原生矩阵的定义、清单的消费与运行（RT21）；每版的缺口清单（RT24） |
| kosmo（兄弟项目） | 终端视图、显示服务器、应用模型 | 终端视图用的 PTY 主端接口；kosmo 作为 Rust `std` 程序所需的 `std` 面 |
| kalyx（兄弟项目） | 逐位夹具、worker 的数值路径 | 浮点环境的规则与每次改动后的重跑（RT07） |

进程服务归哪个域，材料有三种说法：研究的分工把进程模型放在 RT；公开文档写`krepi@ab35317:docs/domains/runtime-sdk/README.md:836`「The root, the process manager and the process services, process creation」归 EL0 服务与存储域；AP 域的研究认领 root 与进程管理器，把进程服务划给 RT。本文照研究的分工与 AP 域的划法写，代码目录页也把 RT13 列在本域。理由是进程服务的每一个操作都是 POSIX 语义（pid、进程组、会话、`wait`、`kill`），它的协议与 libc 的适配层要一起设计、一起进矩阵；它与文件服务没有共用的设计内容。公开文档的目录归属可以不动。

**0.1 出口时的基线。** 研究的快照时本域在代码上是空的：`krepi@ab35317:kernel/abi/src/lib.rs:4`「No interface is defined yet」，README 写`krepi@ab35317:README.md:141`「None of this works yet」。排在 0.1 而未完成的有：统一分派表与 v1 操作号清单（`casxi-build@d09ad4e:plans/krepi-0.1.md:314`「v1 操作号清单为冻结清单」）、CRT 与三套可重建的 sysroot（`casxi-build@d09ad4e:plans/krepi-0.1.md:343`「三个 sysroot 从固定源码在两个干净目录重建」）、newlib 单线程的 Rust `std`、C、C++ 静态切片在 QEMU 与 Pi 5 上运行、冻结清单（`casxi-build@d09ad4e:plans/krepi-0.1.md:246`「清单由选定标准与 glibc 版本的接口索引机械生成」）。到 `d09ad4e` 这几个任务都还没有开工，冻结清单任务排在推进队列第 84 位（`casxi-build@d09ad4e:progress/projects/krepi-0.1.md:53`「krepi/0.1/F01/T07 \| PLANNED \| NOT RUN \| 队列第 84 位」；研究写时是第 83 位）。0.1 出口时的限制是：静态镜像、每进程一个线程、Rust panic 即终止、没有 exec 与信号、C 库是 newlib 4.6.0.20260123、v1 清单是第一版而不是稳定契约。分派与装载复验属可证明核心，是 0.1 计划证明的组件（`krepi/0.1/V08`“SVC 分派与装载复验的规格与精化”，快照时 PLANNED）；`dispatch` 组件登记了 3 条未证义务，由 0.2 承接（RT25）。

旧树（冻结的原型）做到的也只是这一档：`casxi-system@ec8305c:docs/features/runtime/rust-std.md:29`「admits one application thread and private memory」。它的 newlib 以关闭多线程的方式构建，`casxi-system@ec8305c:docs/user-libc.md:10`「allocation locks therefore do not protect concurrent callers」，所以 0.2 要重配。glibc、Rust 完整原生配置、动态装载在旧树全是纸面审计：`casxi-system@ec8305c:docs/glibc-linux-layer-dispositions.md:3`「Build and native execution: `NOT_RUN`」。可以搬运的是装载器与 CRT 的代码（约 2,900 行加测试）和几份可作规模输入的清单（各子功能引用）；旧树只作参考与搬运来源。

**消费者。** 本域的交付由这些一方消费：LG 的完整 CPython、Lean、本机工具链与 Go 端口（C 库、动态装载、进程与信号，RT09–RT17）；LX 的兼容运行时（进程服务、装载器、PTY 服务与 Rust 的系统配置，RT13、RT16、RT19、RT04）；NW 的 glibc 套接字适配（RT09、RT11）；kosmo（显示服务器与各应用作为 Rust `std` 程序要的 `std` 面与线程，RT04、RT05；终端视图要的 PTY 与 shell，RT19、RT20）；kalyx（worker 线程的浮点环境与逐位夹具的重跑，RT07）；krepi 自己的服务与驱动（Rust 的系统配置与 0.2 的线程运行时）；QE 与 FV（矩阵与上游门的收据、本域的证明对象清单）。

**目标全集里属于本域的条目。** 本域的代码落在 12 个条目里，另有 RT24 不挂条目、属每版例行；条目的版本是归属版本，代码按各自的部分落在各版（读法见共用约定页的 [版本落点](../krepi-target-foundations.md#版本落点)）。

| 条目（归属版本） | 本域的代码与部分 | 原文 |
| --- | --- | --- |
| 0.2「线程化运行时、熵与挂钟」 | 本版：RT02（参数块与线程入口）、RT03（系统定名与线程运行时的 sysroot）、RT04（线程后端与系统配置）、RT05、RT06、RT07（线程的浮点环境与继承）、RT08 | `casxi-build@d09ad4e:plans/krepi-target-scope.md:289`「pthread 库与 Rust、C++ 线程后端；原子后端与 outline-atomics；local-exec 与 initial-exec TLS；浮点环境按线程的规则」 |
| 0.2「R04 交互闭环」 | 本版：RT04（线程后端与系统配置） | `casxi-build@d09ad4e:plans/krepi-target-scope.md:292`「普通 Rust `std` 的 CAS 与 kosmo 在 QEMU 与 Pi 5 的冻结场景」 |
| 0.4「并行作业，Python 与 Lean 首样例」 | 先行部分在 0.2：RT05 | `casxi-build@d09ad4e:plans/krepi-target-scope.md:293`「不改变 worker 线程的浮点环境」 |
| 0.2「证明：对象生命周期、等待与顺序组合」 | 本版：RT25（分派的三条义务与 SDK 的内核前提） | `casxi-build@d09ad4e:plans/krepi-target-scope.md:294`「顺序组合定理」 |
| 0.3「证明：上下文、用户拷贝与私有 VM」 | 先行部分在 0.2：RT25（分派的三条义务与 SDK 的内核前提） | `casxi-build@d09ad4e:plans/krepi-target-scope.md:295`「`krepi/0.1/F05/T00` 登记的 SDK 内核前提」 |
| 0.6「存储栈」 | 先行部分在 0.5：RT16（静态程序从只读映像装载） | `casxi-build@d09ad4e:plans/krepi-target-scope.md:313`「root 从只读系统映像装载大映像，已校验的只读系统映像是无需授权的可执行来源」 |
| 0.7「glibc 与动态装载」 | 本版：RT02（动态程序的启动向量与描述符交接）、RT03（建在 glibc 上的 sysroot）、RT04（建在 glibc 上的完整原生配置）、RT07（信号与插件前后的浮点环境）、RT09、RT10、RT11、RT16（解释器与程序的一并装载）、RT17 | `casxi-build@d09ad4e:plans/krepi-target-scope.md:333`「按冻结配置构建 glibc 的原生 sysdeps（ADR-0009）、NPTL 与静态 TLS」 |
| 0.7「原生 POSIX/GNU」 | 本版：RT07（信号与插件前后的浮点环境）、RT11、RT12、RT13、RT14、RT15、RT18；余部在 0.8：RT21 | `casxi-build@d09ad4e:plans/krepi-target-scope.md:334`「按 `krepi/0.1/F01/T07` 的冻结清单交付进程、线程与信号语义」 |
| 0.7「证明：新内核入口」 | 本版：RT16（解释器与程序的一并装载）、RT25（装载复验的证明对象清单） | `casxi-build@d09ad4e:plans/krepi-target-scope.md:341`「0.4 新增内核入口的证明目标，例如 PT_INTERP 装载」 |
| 0.8「终端、shell 与本机工具链」 | 先行部分在 0.7：RT19、RT20 | `casxi-build@d09ad4e:plans/krepi-target-scope.md:335`「PTY 与 termios 服务」 |
| 0.8「完整 C++、Go 与上游门」 | 本版：RT22 | `casxi-build@d09ad4e:plans/krepi-target-scope.md:337`「Rust、C、C++ 冻结上游测试门与 FFI、OOM、权限、故障、重复回收用例」 |
| 0.8「平台 ABI/SDK v1 稳定契约」 | 本版：RT23；先行部分在 0.2：RT01 | `casxi-build@d09ad4e:plans/krepi-target-scope.md:340`「冻结生产段的 syscall 号（诊断段不进入稳定契约）、寄存器约定、错误码与 PAL 接口版本」 |
| 每版例行（工程基座与发布工程，不属条目） | RT24 在 0.2、0.6、0.8、0.9 各一部分（重验映射与运行时声明） | — |

表里“原文”一栏是基线上的条目原文，其中的阶段号是写成时的归属，按条目名读：“0.4 新增内核入口”读作 0.7 的，“承接阶段不晚于 0.5”读作不晚于它之后的一版（推荐默认，ADR-0052 决策 48 的 B2-49）。各条目的要点：「线程化运行时、熵与挂钟」另有`casxi-build@d09ad4e:plans/krepi-target-scope.md:289`「EL0 熵服务与挂钟服务」并「接入 Rust std 与 libc」，前提里有一份研究写时无人承接的`casxi-build@d09ad4e:plans/krepi-target-scope.md:289`「熵输出方式与健康测试参数的负责人 ADR」；「glibc 与动态装载」另有`casxi-build@d09ad4e:plans/krepi-target-scope.md:333`「rtld 的静态与动态 TLS」、`casxi-build@d09ad4e:plans/krepi-target-scope.md:333`「PT_INTERP 与 DT_NEEDED 装载、auxv（HWCAP 如实）、重定位后 W^X」、`casxi-build@d09ad4e:plans/krepi-target-scope.md:333`「dlopen、dlsym 与 dlclose 生命周期与回收」与两套 C 库并存，`casxi-build@d09ad4e:plans/krepi-target-scope.md:333`「newlib 只保留给最小静态剖面并写明停止扩展的条件」；「原生 POSIX/GNU」另有`casxi-build@d09ad4e:plans/krepi-target-scope.md:334`「进程、进程组与会话经环境进程服务」、`casxi-build@d09ad4e:plans/krepi-target-scope.md:334`「文件、内存映射、locale 与时间语义（经 VFS）」、矩阵门`casxi-build@d09ad4e:plans/krepi-target-scope.md:334`「在合并镜像上于 QEMU 与 Pi 5 各一次脚本化复跑」与`casxi-build@d09ad4e:plans/krepi-target-scope.md:334`「原生层不提供 epoll、eventfd、timerfd、pidfd、mount」；「终端、shell 与本机工具链」里属本域的是前两点，即 PTY 与 termios 服务和 bash 与 GNU 工具的`casxi-build@d09ad4e:plans/krepi-target-scope.md:335`「交互运行（管道、重定向、环境、作业控制）」，本机工具链归 LG；「平台 ABI/SDK v1 稳定契约」另有`casxi-build@d09ad4e:plans/krepi-target-scope.md:340`「每个 syscall 与 PAL 接口有正反用例的合规测试」与`casxi-build@d09ad4e:plans/krepi-target-scope.md:340`「支持范围说明 v1，QEMU 与 Pi 5 分列」。另从下列条目只在边界上相关：0.9「Linux 兼容」沿用本域的矩阵工具与服务层；0.8「完整 CPython 生态」「Lean 与形式化工作台」依赖本域的 C 库与动态装载；0.2「内存对象 v2」在 0.4 的余部里有 `fork` 要用的地址空间复制与子进程线程上下文的写入（负责人 2026-11-16 已定，ADR-0052 决策 48 的 B1-06）。

研究写时的阶段门里同本域有关的是现行 0.4 的门`casxi-build@d09ad4e:plans/krepi-target-scope.md:328`「原生 POSIX 矩阵全 PASS（在合并镜像上）」；定稿里它是 0.8 的门第 1 项，“全 PASS”读作冻结清单作分母、预期失败清单之外零失败，“在合并镜像上”读作在发布镜像上取，矩阵工具与首份报告先在 0.7 的门核对（ADR-0052 决策 4、16、19）。“阶段划分的取舍”里与本域有关的两条是 POSIX、glibc 与动态装载集中在现行 0.4（`casxi-build@d09ad4e:plans/krepi-target-scope.md:362`「代价是 0.2、0.3 期间 Python 只有首个样例」；定稿里首个样例在 0.4、完整 CPython 在 0.8）与 newlib 作过渡。

研究对条目写法的整理还数出几处缺口：现行 0.4 的本域条目只写 QEMU 与 Pi 5、没有 CM5（定稿里 0.5 起各版的矩阵 Pi 5 与 CM5IO 都跑，负责人 2026-11-16 已定，ADR-0052 决策 9）；条目之间的依赖没有写全（shell 要用进程与信号，CPython 要用动态装载）；现行 0.4 九个条目平均不到 200 个字符，在研究所数的 35 次计划变更里，「glibc 与动态装载」「终端、shell 与本机工具链」「完整 C++、Go 与上游门」「平台 ABI/SDK v1 稳定契约」「证明：新内核入口」一次也没被点名，「原生 POSIX/GNU」只被提到 1 次（研究对计划变更记录的整理）。

**复核输入落在哪个子功能。** 负责人已定把 0.2 前复核的两节输入在本轮写进条目（ADR-0052 决策 2、26），子功能按写进之后的条目写。研究整理出改到本域的输入，逐项的落点是：

| 输入的内容 | 落在哪个子功能 |
| --- | --- |
| 兼容服务所需的本地套接字与描述符传递写进「Linux 兼容」；`casxi-build@d09ad4e:plans/krepi-target-scope.md:389`「原生层是否提供 AF_UNIX 与描述符传递由冻结清单定」 | RT11（原生一侧提供与否、由谁提供；研究的证据写在 RT11，决定在 `krepi/0.1/F01/T07` 的清单）；Linux 一侧在 LX13 与 KO19 |
| 「桌面框架」拆分，`casxi-build@d09ad4e:plans/krepi-target-scope.md:390`「平台 SDK 的应用打包可以移到 0.4」 | AP17 主；本域的 RT03（sysroot 与目标描述作为平台 SDK 包的内容）与 RT23。拆分已定（负责人 2026-11-16 已定，ADR-0052 决策 24）：SDK 与应用打包并入「平台 ABI/SDK v1 稳定契约」，原文的“0.4”按条目名读作 0.8（推荐默认，ADR-0052 决策 48 的 B2-48） |
| `casxi-build@d09ad4e:plans/krepi-target-scope.md:393`「kosmo 不依赖 krepi 的 crate」，到稳定契约时复核是否发布中立的协议 crate | AP19 主；RT23（`krepi-abi` 是否对外发布） |
| 稳定契约时`casxi-build@d09ad4e:plans/krepi-target-scope.md:393`「kosmo 的平台后端接口与应用模型同步冻结为 v1（B11）」 | RT23（运行时面的冻结与它同一时点，0.8 的门的主题门项，负责人 2026-11-16 已定，ADR-0052 决策 48 的 B2-09）；AP19 主 |
| 库内并行的线程池大小`casxi-build@d09ad4e:plans/krepi-target-scope.md:376`「池的大小取 Job 授予的并行额度，不取 `available_parallelism()`」 | RT04（`std` 里这个值的读法：返回 KP11 的可用并行度，它与 Job 的额度一致）；AP07 主，原来同时点名的 KP16 已并入 KS03、KS06、KP11 |
| `casxi-build@d09ad4e:plans/krepi-target-scope.md:392`「内存压力信号（0.2」 | KM17 主；RT09、RT04（分配器与运行时作为客户，研究的资源预算专题的建议，见 RT09） |

按条目名另查一遍，还有两项落到本域取一面的「R04 交互闭环」：

| 输入的内容 | 落在哪个子功能 |
| --- | --- |
| 负责人 2026-11-08 已定输入第 2 项与 kosmo 一节的「R04 交互闭环」项：`casxi-build@d09ad4e:plans/krepi-target-scope.md:374`「R04 锁定的 kalyx 是标签提交，不早于 `v0.3.0`」；`casxi-build@d09ad4e:plans/krepi-target-scope.md:386`「可锁定的 kosmo 固定提交是 kosmo 的设备首版 `v0.4.0-dev.1`」 | AP、QE 主；RT04 的冻结场景以这两个标签为前提；RT07：kalyx `v0.3.0` 的放行表加 `f64::mul_add` 与 `f64::sqrt`（研究对 kalyx 计划的整理），IF-21 第 5、6 项的符号来源检查要覆盖这两个入口 |
| kosmo 一节的“集成入口与依赖方向”项：构建 kosmo 的 crate 时外部包版本与 kosmo 所锁标签提交上的锁文件一致（依赖集对齐，kosmo 的 UD-03），由负责人随 R04 的实例化定 | AP14 主；RT24 的“三个仓库工具链同版”与它同一类，升级工具链时一并核对 |

负责人 2026-11-08 的六项已定输入里与本域直接有关的是第 4 项（上面的线程池一行；它写在 0.2 的并行作业条目，随「并行作业，Python 与 Lean 首样例」读作 0.4，推荐默认，ADR-0052 决策 48 的 B1-31），第 2 项经 R04 间接有关。条目名留作引用单位（负责人已定，ADR-0052 决策 20），本文不建议停用或改名任何条目。

**本域已定的决定。** 下面只列结论与一处原文，已定事项不重新提问；研究对其中几条的新证据与读法写在有关代码一节。

- **四种标准库与完整环境都是必需交付。** `casxi-build@d09ad4e:docs/decisions/0007-userspace-standard-libraries.md:30`「不能以 `core`/`alloc`、少量同名函数或单线程 STL 样例关闭目标」；完整 POSIX/GNU、shell、动态链接器、`dlopen` 各有独立的门，`casxi-build@d09ad4e:docs/decisions/0007-userspace-standard-libraries.md:34`「不能以静态程序、POSIX 子集或源码重编译代替」。过渡可以有，`casxi-build@d09ad4e:docs/decisions/0007-userspace-standard-libraries.md:41`「限制必须公开」。
- **提供者已选。** `casxi-build@d09ad4e:docs/decisions/0009-native-runtime-providers.md:18`「完整原生 C/POSIX/GNU 层选择 glibc 的 Casxi OS/sysdeps 移植」，`casxi-build@d09ad4e:docs/decisions/0009-native-runtime-providers.md:18`「包含真实 NPTL、动态 TLS 与 rtld」；三套配置各自独立，原生用 glibc`casxi-build@d09ad4e:docs/decisions/0009-native-runtime-providers.md:22`「不赋予 Linux/manylinux 二进制或 wheel 身份」；选了提供者不等于能构建，`casxi-build@d09ad4e:docs/decisions/0009-native-runtime-providers.md:30`「缺少固定源、未核对语义或未映射测试属于审计缺口」。
- **进程模型 PM-1。** 每个环境`casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:39`「由进程管理器启动一个进程服务实例」，`casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:39`「POSIX 父进程不持有子进程的内核 capability」；`casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:41`「内核不分配全局 pid」；进程服务`casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:46`「按普通服务（T3）看待」。
- **POSIX 状态在 libc（PL-1）。** `casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:50`「描述符号由 libc 分配，不是内核标识」；`casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:52`「内核不保存信号的处置与掩码」。决策 2 括号里写作库状态的“偏移”，现在读作偏移与文件状态标志在文件服务的会话里（负责人 2026-11-16 已定，ADR-0052 决策 48 的 B1-05，见 RT11）。
- **五个 Linux 专有接口不进原生层。** `casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:59`「原生 glibc 不提供 epoll、eventfd、timerfd、pidfd、mount」，原生程序用 `poll` 与 `waitid`。
- **信号建在上调上（UP-3）。** libc 的上调入口`casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:86`「把槽中的上下文写成 `ucontext_t` 放在线程的栈或 `sigaltstack` 上再调用处理函数」；被打断的阻塞调用是否重启由 EL0 决定，`casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:81`「内核不自动重启」。
- **基线。** POSIX.1-2024 的 XSI 一致性，51 个选项为目标，`casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:110`「其余 9 个写为缺口」；GNU 扩展取 glibc 2.42 两个符号清单的默认版本符号；shell 与工具是 bash 5.3 加六个 GNU 包，`casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:123`「7 个包的全部程序，`/bin/sh` 由 bash 提供」；测试套件是 LTP 20260930 加 glibc、bash、coreutils 自带的测试，`casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:128`「上游测试的下载、构建与运行在 0.4、0.5 的实现条目」（按条目名读：原生一侧在 0.7 与 0.8，Linux 一侧在 0.9）。基线版本钉到 1.0、只移植安全修复、每年评估一次，Linux 用户态首次交付时取与原生移植同版的 glibc（负责人 2026-11-16 已定，ADR-0052 决策 48 的 B1-12，见 RT24）。
- **0.2 的线程运行时建在 newlib 上（OK-1）。** `casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:130`「之上加 pthread、锁与每线程状态」；`casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:131`「glibc 与原生 POSIX 仍集中在 0.4」（按条目名读作 0.7）。改选要按护栏 1 办：`casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:176`「改选 0.2 线程运行时所建的 libc 会改变 0.2 的范围」。
- **ABI 政策 A1。** `casxi-build@d09ad4e:docs/decisions/0021-krepi-object-abi-vm-execution.md:76`「新增操作占新号、不升版本」，`casxi-build@d09ad4e:docs/decisions/0021-krepi-object-abi-vm-execution.md:78`「号码永不复用」，`casxi-build@d09ad4e:docs/decisions/0021-krepi-object-abi-vm-execution.md:78`「0.4 的稳定契约只冻结生产段」（稳定契约在 0.8）；操作号与错误码在核心与 ABI crate 各一份（`casxi-build@d09ad4e:docs/decisions/0032-krepi-kernel-crate-layout.md:70`「操作号与错误码有两份」），两份手写并由检查对齐（负责人 2026-11-16 已定，ADR-0052 决策 48 的 B1-07，见 RT01）。
- **启动约定的固定部分。** 子进程固定两个槽加至多 4 个播种槽，`casxi-build@d09ad4e:docs/decisions/0040-krepi-child-initial-capabilities.md:50`「它的初始句柄按固定槽的规则与创建者和 SDK 的约定得知」。
- **执行权规则 E-B。** `casxi-build@d09ad4e:docs/decisions/0020-krepi-threat-model-integrity.md:51`「只有带执行权的内存对象能映射为可执行」；转可执行前`casxi-build@d09ad4e:docs/decisions/0021-krepi-object-abi-vm-execution.md:84`「页由可写转为可执行前做指令缓存维护」。
- **稳定 ABI 的前提。** `casxi-build@d09ad4e:docs/decisions/0005-rust-microkernel.md:45`「稳定 ABI 仍需真实 Python 与本地编译、运行、检查链路验证」。
- **被否的候选（不重提）**：0.2 直接做静态 glibc；原生只提供 spawn、不提供 `fork`；内核实现信号的处置与掩码；每环境一个持全部 POSIX 状态的服务；BusyBox 或 dash 加 toybox；只执行认证或登记的代码。
- **版本与落点**（负责人 2026-11-16 已定）：十版结构，现行 0.4 分成 0.7 与 0.8 两版（ADR-0052 决策 1）；46 个条目各在哪一版（ADR-0052 决策 22）；单核版与跨核版“不晚于下一版”只用于 0.2 与 0.3 之间，所以 0.2 的线程运行时在单核镜像上验收、0.3 在四核合并镜像上再验（ADR-0052 决策 11）；执行权、地址空间复制与写时复制由 0.2 改到 0.4，`fork` 所依的 KM06、KM07、KM12 因此在 0.4（ADR-0052 决策 37）；主验收板是 Pi 5 与 CM5IO，0.5 起各版的矩阵两块板都跑（ADR-0052 决策 9）；矩阵“全 PASS”读作冻结清单作分母、预期失败清单之外零失败（ADR-0052 决策 16）；兼容承诺分层，C 库动态接口按所钉 glibc 的符号版本只增不删（ADR-0052 决策 17）；内核入口的收口线在 0.8 的门（ADR-0052 决策 15）；两项 Linux 装载属性前移到 0.8（ADR-0052 决策 36）；0.1 登记的未证义务分两组承接，分派的 3 条留在 0.2（ADR-0052 决策 27）；各版新内核入口由哪个证明条目承接（ADR-0052 决策 29）。
- **推荐默认组里逐条确认的行**（负责人 2026-11-16 已定）：描述符的偏移放在文件服务的会话里（负责人 2026-11-16 已定，ADR-0052 决策 48 的 B1-05，见 RT11、RT14）；子进程线程上下文的写入入口随地址空间复制登记在「内存对象 v2」之下，是它在 0.4 的余部（负责人 2026-11-16 已定，ADR-0052 决策 48 的 B1-06，见 RT14、RT25）；调用清单是唯一来源，分派表与 `krepi-abi` 手写并由检查对齐（负责人 2026-11-16 已定，ADR-0052 决策 48 的 B1-07，见 RT01）；基线版本的取法（负责人 2026-11-16 已定，ADR-0052 决策 48 的 B1-12，见 RT24）。
- **推荐默认**（负责人 2026-11-16 整体认可）：IF-21 第 2 项读作“内核建立时的初始状态”（推荐默认，ADR-0052 决策 48 的 B1-27，见 RT07）；“测试与工具只用 Rust”约束 krepi 自己的测试与工具，上游测试套件是被测对象（推荐默认，ADR-0052 决策 48 的 B1-28，见 RT21、RT22）；每个新增内核入口的功能条目写“入口进清单并带合规用例”，线程运行时条目登记 kosmo 显示服务器的前提，CAP-13 的“交互终端”读作 PTY 与文档会话流两条路都算（推荐默认，ADR-0052 决策 48 的 B2-43，见 RT01、RT05、RT19）；「原生 POSIX/GNU」的前提写它依赖 0.2 的线程与 0.4 的地址空间复制（推荐默认，ADR-0052 决策 48 的 B2-32，见 RT13、RT14）；线程条目补 IF-21 的落点（推荐默认，ADR-0052 决策 48 的 B2-33，见 RT07）；每版都要做的工程工作写成各版发布任务的固定清单（推荐默认，ADR-0052 决策 48 的 B2-25，见 RT24）；0.2 的阶段声明写明全部收据取自单核镜像（推荐默认，ADR-0052 决策 48 的 B2-47，见 RT05）；原生 Go 与原生 Lean 留在 1.0 之内、排在原生个性的最后（推荐默认，ADR-0052 决策 48 的 B4-03）；七个包之外的常用工具不进 1.0 的必需范围（推荐默认，ADR-0052 决策 48 的 B4-09，见 RT20）；用户态服务默认写成单线程事件循环（推荐默认，ADR-0052 决策 48 的 B4-11，见 RT13、RT19）；IF-21 第 10 项维持未接受（推荐默认，ADR-0052 决策 48 的 B4-12，见 RT07）。

**明确留到以后的决定**：KD-58 的五项（robust 互斥、两项 CPU 亲和、实时调度、优先级继承互斥）；POSIX 信号的语义与 futex 的扩展操作；熵输出方式的负责人 ADR；用户态目标名；冻结清单的行（原生一层的行宜在冻结清单任务批准清单时冻结）；拆仓复核 OD-K11 与移植配方仓库；FFI 边界 ABI 集合的负责人 ADR。研究写时还列着的“矩阵的通过线”与“基线版本的刷新规则”两项，现在已由负责人定了规则（负责人 2026-11-16 已定，ADR-0052 决策 16 与决策 48 的 B1-12）。其余各题的去向写在有关代码一节。

**服务层与个性。** 按研究的生态与载体专题的划分：属**服务层**、两条生态路线共用的是 RT13（进程服务）、RT14 的服务一侧、RT15 的服务一侧、RT16（装载器与解释器装载）、RT19（PTY 服务）、RT11 中的管道与就绪通知的服务一侧，以及它们脚下的 RT01–RT04。只属**原生个性**的是 RT09、RT10、RT12 的 glibc 一侧、RT11 的 glibc 一侧、RT17（原生动态链接器；Linux 程序用自己的 `ld.so`）、RT18、RT20（原生 bash 与工具）、RT21（原生矩阵；工具两边共用）、RT22 的 C 一半。RT05–RT08 是 0.2 的“初始线程配置加线程”，它在 0.7 之后作为最小静态剖面保留，不属任何个性。RT23–RT25 跨两层。定稿里原生个性的地基在 0.7、Linux 兼容在 0.9（ADR-0052 决策 1），服务层随 0.7 交付，0.9 的兼容运行时复用它。兼容运行时是否链接原生 glibc 决定“两个个性互不依赖”是否成立，这是上面说的 RT-QA13，见 RT11。

**研究写时的缺口。** 研究把本域的义务逐行核对之后，列出现行条目、任务或决定都没有承载的 14 处，并各给了落点；今天的去向是：

1. 调用清单在 0.1 之后怎样演进没有条目负责，ABI 表与汇编测试无落点：RT01，挂「平台 ABI/SDK v1 稳定契约」，是它在 0.2 的先行部分。
2. 系统名与各生态里的目标名仍是旧名，各上游构建系统不认识它；移植配方放在哪里未定：RT03；系统名由 0.2 实例化的计划变更提问（目标全集 0.2 一节的 Q-067），配方仓库同（Q-065）。
3. 编译器辅助运行库与外联原子的 LSE 探测没有落点：RT06，在 0.2。
4. “时间未设定”在库接口上怎样表达没有登记：RT08，在 0.2；库的行为随 B-11 在 0.2 实例化时确认。
5. 上游依赖升级后的重验、基线版本的刷新规则没有承接者：RT24（每版例行），刷新规则已定（负责人 2026-11-16 已定，ADR-0052 决策 48 的 B1-12），总规则这一部分由 QE17 承接。
6. 管道与 FIFO 由谁提供没有写：RT11，在 0.7；研究的推荐随 B-23 在 0.7 实例化时确认。
7. 用户与权限模型、rlimit 的对应、进程自省与调试接口，研究写时的材料几乎是空白：RT15，在 0.7；用户模型在 0.5 实例化时问（Q-087），调试接口在 0.8 实例化时问（Q-097）。
8. POSIX 信号语义的设计文档、停止与继续的实现、glibc 内部控制信号在上调类别里的安排都没有落点：RT12、RT10，在 0.7；停止与继续要不要内核操作是 0.7 一节的 Q-101。
9. 解释器装载这个“新内核入口”的内核形态没有写；静态程序从只读映像装载在只读系统映像那一版就要用而没有条目点名：RT16，静态装载是「存储栈」在 0.5 的先行部分，解释器装载在 0.7。
10. 矩阵的分母（冻结清单未开工）、通过线、预期失败清单的规则都没有；标准新增而 glibc 2.42 没有的接口怎样归类没有规则：RT21、RT18；通过线的规则已定（负责人 2026-11-16 已定，ADR-0052 决策 16）。
11. SH-1“全部程序”里依赖系统机制的程序没有处置表；GPL 第 3 版与签名启动设备的关系没有结论：RT20，分析归 QE、SL15。
12. 稳定契约对 C 库二进制接口承诺到哪一层、IF-21 的接口版本在哪里写定、SDK crate 是否发布，都没有落点：RT23；承诺的层次已定（负责人 2026-11-16 已定，ADR-0052 决策 17）。
13. 兼容运行时是否链接原生 glibc、POSIX 适配逻辑是否三方共用未定：RT11，0.7 实例化时问（Q-095）。
14. 现行 0.4 的本域条目没有 CM5，支持范围说明也没有：已定两块板都跑全矩阵（负责人 2026-11-16 已定，ADR-0052 决策 9），见 RT21、RT23。

**子功能清单。** 名称、所挂条目与落点照代码目录页；跨版的代码各部分的名字见各节的“版本落点”。

| 代码 | 名称 | 所挂条目 | 落点 |
| --- | --- | --- | --- |
| RT01 | 调用清单、ABI 表与分派的演进 | 「平台 ABI/SDK v1 稳定契约」 | 0.2 |
| RT02 | CRT、启动约定与启动消息 | 「线程化运行时、熵与挂钟」「glibc 与动态装载」 | 0.2、0.7 |
| RT03 | sysroot、目标定名与移植配方 | 「线程化运行时、熵与挂钟」「glibc 与动态装载」 | 0.2、0.7 |
| RT04 | Rust std 的原生移植 | 「线程化运行时、熵与挂钟」「R04 交互闭环」「glibc 与动态装载」 | 0.2、0.7 |
| RT05 | newlib 线程化、pthread 库与静态 TLS | 「线程化运行时、熵与挂钟」「并行作业，Python 与 Lean 首样例」 | 0.2 |
| RT06 | 原子后端与编译器辅助运行库 | 「线程化运行时、熵与挂钟」 | 0.2 |
| RT07 | 浮点环境与 IF-21 的逐版关闭 | 「线程化运行时、熵与挂钟」「原生 POSIX/GNU」「glibc 与动态装载」 | 0.2、0.7 |
| RT08 | 熵与挂钟在运行时一侧的接入 | 「线程化运行时、熵与挂钟」 | 0.2 |
| RT09 | glibc 原生适配层与两套 C 库的并存 | 「glibc 与动态装载」 | 0.7 |
| RT10 | NPTL 的原生映射、取消与展开 | 「glibc 与动态装载」 | 0.7 |
| RT11 | 进程内 POSIX 状态：描述符表、路径与多路等待 | 「原生 POSIX/GNU」「glibc 与动态装载」 | 0.7 |
| RT12 | POSIX 信号层 | 「原生 POSIX/GNU」 | 0.7 |
| RT13 | 环境进程服务 | 「原生 POSIX/GNU」 | 0.7 |
| RT14 | fork、posix_spawn 与 exec | 「原生 POSIX/GNU」 | 0.7 |
| RT15 | 用户身份、资源限制与进程自省 | 「原生 POSIX/GNU」 | 0.7 |
| RT16 | EL0 装载器与解释器装载 | 「glibc 与动态装载」「证明：新内核入口」「存储栈」 | 0.5、0.7 |
| RT17 | 动态链接器、动态 TLS 与 dlopen | 「glibc 与动态装载」 | 0.7 |
| RT18 | 文件、映射、locale 与时间语义的库一侧 | 「原生 POSIX/GNU」 | 0.7 |
| RT19 | PTY 与 termios 服务 | 「终端、shell 与本机工具链」 | 0.7 |
| RT20 | shell、作业控制与 GNU 基础工具 | 「终端、shell 与本机工具链」 | 0.7 |
| RT21 | 冻结清单与原生兼容矩阵门 | 「原生 POSIX/GNU」 | 0.8 |
| RT22 | Rust 与 C 的上游测试门 | 「完整 C++、Go 与上游门」 | 0.8 |
| RT23 | 稳定契约 v1 中的运行时面 | 「平台 ABI/SDK v1 稳定契约」 | 0.8 |
| RT24 | 上游跟踪、基线刷新与发布声明 | 每版例行（工程基座与发布工程） | 0.2、0.6、0.8、0.9 |
| RT25 | 证明：分派、装载复验与本域新入口 | 「证明：对象生命周期、等待与顺序组合」「证明：上下文、用户拷贝与私有 VM」「证明：新内核入口」 | 0.2、0.7 |

RT19、RT20 挂在 0.8 的「终端、shell 与本机工具链」之下，自己整个落在 0.7，是该条目的先行部分；RT21 挂在 0.7 的「原生 POSIX/GNU」之下，落在 0.8，是该条目的余部。RT21、RT23、RT24、RT25 各有一部分改由别的代码承接（矩阵的共用设施由 QE18、支持范围说明的模板与正文由 QE19 与 AP19、基线刷新的总规则由 QE17、0.7 的解释器装载的证明由 KO25 承接），写在各自的“功能描述”；反过来，KS10 标准库一侧的接入由 RT08 承接，KS13 里 `std` 读并行度的接线由 RT04 承接，ST06 里装载器从只读卷取对象的库代码由 RT16 承接，KM13 的装载序列由 RT17 承接。

## 域内共同约定

下面是本域各子功能共同遵守的规则，出处是 ADR 与 krepi 的规则文件；前十一条来自已定的文档，最后两条是本文的写法约定。后文写“域内共同约定第 n 条”即指这里。跨域共同的不变式见共用约定页，这里只写本域的。

1. **库的状态留在 EL0，内核不认识 POSIX。** `krepi@ab35317:docs/domains/runtime-sdk/README.md:89`「Library state stays in EL0」；pid、描述符号、信号处置、会话都不是内核标识。本域不为库函数逐个加系统调用，也不建“标准库服务”（`casxi-build@d09ad4e:docs/architecture/standard-library-support.md:16`「文件描述符只是进程内适配表，不能成为可伪造的 capability 或隐式全局文件权限」）。
2. **权限先于功能，标准库不绕过 capability 与配额。** `casxi-build@d09ad4e:docs/decisions/0007-userspace-standard-libraries.md:52`「标准库不能绕过 capability 或配额」；库只以所在进程持有的 capability 与服务会话行事。
3. **不返回假成功，不用空实现补符号。** `casxi-build@d09ad4e:docs/architecture/standard-library-support.md:121`「不返回假成功」；`casxi-build@d09ad4e:docs/architecture/runtime-integration.md:53`「不提供假 pthread/锁成功桩」；`casxi-build@d09ad4e:docs/architecture/standard-library-support.md:47`「不能用空锁补符号」。库不提供的接口在头文件里就不存在，configure 探测为不可用（`krepi@ab35317:docs/domains/runtime-sdk/README.md:442`「A header of an interface that the library does not」）。
4. **缺口公开，过渡不关闭目标。** 每版的阶段声明（0.6 与 1.0 另带发布声明，ADR-0052 决策 18）列出限制；`casxi-build@d09ad4e:docs/decisions/0007-userspace-standard-libraries.md:42`「未实现接口保留为缺口，不能按单个样例裁减既定目标」；`casxi-build@d09ad4e:docs/architecture/standard-library-support.md:3`「最小静态程序闭环可以先完成，不能据此关闭完整平台目标」。
5. **三套配置分开。** 初始线程配置、完整原生配置、Linux 兼容配置各有目标、CRT、sysroot、装载器身份与验收记录（ADR-0009）；`casxi-build@d09ad4e:docs/decisions/0009-native-runtime-providers.md:20`「禁止把不同提供者的同名函数视为可互换」；不为让依赖编译而伪装成 Linux（`casxi-build@d09ad4e:docs/architecture/standard-library-support.md:119`「不得仅为让依赖编译而伪装 Linux target」）。
6. **验证分级。** `casxi-build@d09ad4e:plans/krepi.md:203`「SDK、移植与工具：A0–A1」；进程服务、PTY 服务按`casxi-build@d09ad4e:plans/krepi.md:202`「其他服务与驱动：A1」；本域没有可信基组件。分派与装载复验是可证明核心，新入口按`casxi-build@d09ad4e:plans/krepi.md:199`「特权内核入口：A3，或登记为 OPEN 并写明承接者」；`casxi-build@d09ad4e:plans/krepi.md:182`「新增的内核入口在同一阶段有 V 任务」。各版新入口登记之后由哪个证明条目承接，照 ADR-0052 决策 29 的逐版表（见 RT25）。
7. **每个新入口三处同改，失败不改状态。** 操作号与错误码在核心分派表、`krepi-abi` 与清单三处一致，由检查守着；被拒的调用`casxi-build@d09ad4e:docs/decisions/0021-krepi-object-abi-vm-execution.md:79`「不终止调用者」；错误次序按`casxi-build@d09ad4e:docs/decisions/0020-krepi-threat-model-integrity.md:47`「第一个不满足的检查决定错误码，失败不改状态」。
8. **固定源、可重建、按制品附许可。** 每套 sysroot 从固定源码重建逐字节一致；`casxi-build@d09ad4e:plans/krepi-target-scope.md:187`「每个制品附自己的许可声明，按制品核对」；各依赖的版本、配置与上游测试在接收它的实现任务第一条判据冻结（`casxi-build@d09ad4e:docs/governance/task-scoping.md:42`「实现任务需要的配置冻结写在该实现任务的第一条判据中」）；第三方代码`casxi-build@d09ad4e:docs/decisions/0018-krepi-0.1-plan-change.md:95`「第三方代码保留原许可并附声明」。
9. **多线程在多核上验收。** `casxi-build@d09ad4e:docs/decisions/0007-userspace-standard-libraries.md:33`「单核线程成功不代替 SMP 验收」；验收环境依次是 1 个与多个虚拟 CPU 的 QEMU、Pi 5，0.5 起另有 CM5IO。主机、交叉链接、QEMU 与板上`casxi-build@d09ad4e:docs/decisions/0007-userspace-standard-libraries.md:60`「主机、交叉链接、QEMU 和 Pi 5 分别验收」。定稿里 0.2 是单核交互闭环：0.2 的线程运行时在单核镜像上验收，各机制的跨核版与四核合并镜像在 0.3，本域 0.2 的部分在 0.3 的四核合并镜像上再验一次，ADR-0007 这一句由那一次满足（负责人 2026-11-16 已定，ADR-0052 决策 11）；0.7 起的部分从第一次验收起就在四核合并镜像上。
10. **浮点环境属于线程，系统不改它。** 内核以默认 FPCR 建立新进程与线程，继承由 EL0 设置；`casxi-build@d09ad4e:docs/architecture/cas-system-codesign.md:66`「进程内不得链接在加载时开启 flush-to-zero 的对象」；`casxi-build@d09ad4e:docs/architecture/cas-system-codesign.md:68`「任何配置都不得从库实现取 `fma`」。
11. **证据的来源与板型。** 只认 CI 或登记实验台产出的收据；矩阵门写“在合并镜像上”，三套 C 库配置都落在每块板一个镜像里（`casxi-build@d09ad4e:plans/krepi.md:120`「单镜像原则」），门上的读法是在发布镜像上取（ADR-0052 决策 16、19）。研究写时条目只写 QEMU 与 Pi 5，研究的推荐是矩阵与支持范围说明各加 CM5 加官方 IO 板一列，即 RT-QB15（已定：ADR-0052 决策 9）：0.5 起各版的矩阵与完整场景在 Pi 5 与 CM5IO 上各取一份收据，CM5IO 的部分依赖 kyto 的板型与实验台登记。
12. **版本的写法。** 版本一律是十版结构的号（0.2 至 0.9、1.0、1.1）；0.1 的任务写阶段计划里定义过的完整编号，如 `krepi/0.1/F05/T00`；0.2 起只写版本与部分，不写任务或里程碑编号；跨项目的条目与版本带项目名（“kosmo 0.3 的放行表”“kalyx 1.0 的前提”），兄弟项目自己的版本号不换读。引旧文时按目标全集的读法表换读，并写明原文的号；研究写时的现行阶段只在对照时写作“现行 0.x”。kosmo 的锚 R4 读作 krepi 0.8 的实例化（ADR-0052 决策 25）。
13. **公开仓库。** 写进公开仓库（krepi 的 `runtime-sdk` 与 `compatibility` 域页、组件需求与契约、sysroot 与目标描述）的只写技术内容，不写私有仓库的名称、条目名、代码、计划编号、研究的问题编号与决定经过；本文建议写进公开文档的文字都按这条规则转写。首个发布的限制（静态镜像、一进程一线程、应用入口不解析共享库）现在被写成了规则，0.2 与 0.7 交付时要随之改写（RT24）。

**状态的分类（按多核设计）。** 本域的状态分四类。(a) 每线程：线程控制块、TLS 块、`errno`、信号掩码与挂起集合、浮点环境、上调区，归各线程自己，跨核迁移时随保存的上下文走。(b) 每进程：描述符表、信号处置、当前目录、环境变量、分配器的堆、已装入的共享库表，归进程内的库，由多个线程并发访问，库自己加锁；这些锁必须在信号处理函数里也安全（进临界区前推迟信号）。打开文件描述的偏移与状态标志不在这一类，它们在文件服务的会话里（负责人 2026-11-16 已定，ADR-0052 决策 48 的 B1-05）。(c) 每环境：进程表、进程组、会话、僵尸记录、管道缓冲、PTY 的行规程状态，归进程服务与 PTY 服务，客户在各个核上并发调用，经 IPC 串行化到服务线程；用户态服务默认写成单线程事件循环（推荐默认，ADR-0052 决策 48 的 B4-11）。(d) 全机：只有只读的东西（调用清单、sysroot 里的库文件）。本域没有内核状态，也没有自己的“先单核、后跨核”分期：跨核能力取自内核一侧的线程、futex 与上调，它们的单核版在 0.2、跨核版在 0.3（ADR-0052 决策 11），本域只要求每个子功能在四核镜像上验收一遍（0.2 的部分在 0.3 补这一遍）。

## 子功能

下面每个代码一节，十项的读法见共用约定页的 [每个代码一节：十项](../krepi-target-foundations.md#每个代码一节十项)。各节“规模”一行是研究推算，单位是子功能一级的任务与计入预算的 PR，没有校准，代码目录页在研究之后做过的跨域去重写在有关的节里。

### RT01 调用清单、ABI 表与分派的演进

**功能描述**

0.1 交付第一版原生调用清单（每个操作的号码、版本、参数寄存器、所需权利与错误码）和统一的分派表。0.2 起每加一个内核入口，清单都要长一行；到 0.8 这张清单的生产段被冻结成稳定契约，0.8 的门也是内核入口的收口线（负责人 2026-11-16 已定，ADR-0052 决策 15）。本子功能管的是这中间的“怎样长”：清单的维护规则与检查工具、一份版本化的 ABI 表（结果寄存器的布局与保存规则）及其汇编测试、分派在多核下的需求补写、以及系统信息查询在库一侧的用法。层次：内核机制（分派）与工具（清单与检查）。所挂条目：0.8「平台 ABI/SDK v1 稳定契约」；本代码整个落在 0.2，是这个条目在 0.2 的先行部分。研究写时它标“新增”：现行条目没有一个写“清单怎样演进”。研究建议在每个新增入口的功能条目里写一句“入口进清单并带合规用例”，汇总落在稳定契约条目，这是 RT-QB2（推荐默认：ADR-0052 决策 48 的 B2-43）：每个新增内核入口的功能条目写“入口进清单并带合规用例”。边界：每个操作自己的语义归所属域；能力查询操作本身与弃用标记归 KO20；冻结归 KO21 与 RT23。

**示例**

0.2 加入 futex 等待：同一个 PR 里，清单加一行（新号码，主版本不变），核心分派表与 `krepi-abi` 各加一项，契约里登记这个入口的未证义务与承接者，汇编测试加一条“被拒时 `x1`–`x5` 为 0、其余寄存器不变”。负例一：只改了分派表、没改 `krepi-abi`，仓库检查失败，改动进不来。负例二：SDK 调用一个旧内核没有的操作，得到 `UNSUPPORTED_OPERATION`，进程不被终止，库把它换算成“此功能不可用”的错误。负例三：默认镜像里调用诊断段的号码，同样返回不支持。

**理论基础**

规则已定（ADR-0021 的 AB-1–AB-4）：`krepi@ab35317:docs/domains/runtime-sdk/README.md:269–270`「A new operation takes a new number and leaves the version unchanged」，参数靠“必须为 0 的标志位”与“带大小的结构”扩展，所以不设次版本、无需协商。冻结只针对生产段。入口的错误次序与“拒绝不改任何状态”使每个入口都可以用同一种模板测试。

**实际应用**

- Fuchsia 在首次出货前一年定下平台版本与 ABI 兼容规则（研究对同类系统的比较）；它的系统调用只经一个内核提供的共享对象暴露，接口随版本演进（这半句未核对）。krepi 的做法（号码永不复用、内核同时服务当前与前一个主版本）更接近 Linux 的“只增不改”。
- Redox 的内核接口长期不稳定，relibc 的后端库 redox-rt 被定位为将来稳定的边界 [R5]（检索摘要）；教训是稳定边界放在哪一层要早定。krepi 已定在内核调用这一层，本子功能只保证它“可以被冻结”。
- 研究对同类系统的比较的复核意见是版本协商机制要早于稳定承诺；KO20 的能力查询承接这一条。

**接口与结果**

对上：`krepi-abi`（数据）与 `krepi-sdk`（包装）；对各域：一份“加入口的清单”（改哪三处、带什么测试、登记什么）。涉及 IF-10、CAP-22。交付物：清单的模式与检查工具的扩展（校验三处一致之外，再校验“号码只增不改”）、ABI 表与汇编测试、分派组件需求里多核进入次序的一条（`krepi@ab35317:docs/domains/runtime-sdk/dispatch/requirements.md:83–84`「the order in which several CPUs enter」现在没有需求覆盖）、SDK 启动自检里查询清单版次的用法。

**前置条件**

0.1 的 `krepi/0.1/F04/T00`（清单与分派，到 `d09ad4e` 仍未开工）。已定：ADR-0021 决策 6、ADR-0032 决策 4。研究写时待定的是分派表“由清单生成”还是“两份手写加检查”，两处文字不一（0.1 状态页的 KD-152）；研究建议照较晚的 ADR-0032 决策 4 写，即 RT-QB1（已定：ADR-0052 决策 48 的 B1-07）：负责人 2026-11-16 已定（ADR-0052 决策 48 的 B1-07）调用清单是唯一来源，核心分派表与 `krepi-abi` 两份手写并由检查对齐，“由清单生成”的说法以 ADR-0032 决策 4 为准。研究的读法是这就是 KD-152 已登记的处置（由 `krepi/0.1/F04/T00` 的开工记录按任务行写定，并把公开架构页里“由清单生成”的一句改成一致）；ADR-0021 的 AB-2 同样写“由清单生成”，ADR 正文不追改。能力查询何时加入是 KO 域的 KO-QA7（0.2 实例化时问：目标全集 0.2 一节的 B-08），KO20 在 0.2。`yield` 进清单的事登记在 0.1 状态页的 KD-147。

**工程要点**

- 清单是构建期数据，不是运行期状态；分派本身无状态，多核下每个 CPU 各自解码，没有共享结构，跨核的问题全在各操作里。
- 0.2 至 0.7 新增的入口若设计有误，到 0.8 只能带着弃用进 v1 或升主版本（研究对 ADR-0021 的 AB-4 的整理）；所以每个新入口进清单时就按“将被冻结”的标准审，这是把合规用例提前到每个 PR 的理由（KO21 同此）。
- 旧树的 v0 寄存器 ABI 不搬；它的主机测试向量可作分派与装载复验的对照输入。
- 规模（研究推算）：1–2 个任务，3–6 个 PR（工具与 ABI 表各一，其余随各入口的 PR 零散发生，不单独计）。

**验证方法**

主机：清单与两处实现的一致性检查、号码只增不改的检查、独立的错误次序模型。QEMU：每个操作号一条被拒参数的用例，未知号码与未知版本各一条，比较调用前后的状态。Pi 5：随冻结回归跑同一组；0.5 起 CM5IO 同样跑（负责人 2026-11-16 已定，ADR-0052 决策 9）。等级：分派是可证明核心（A3），证明在 RT25；工具 A0。

**版本落点**

- **0.2：全部。** 清单的维护规则与检查工具（三处一致加号码只增不改）、版本化的 ABI 表与汇编测试、分派组件需求里多核进入次序的一条、SDK 查询清单版次的用法，在 0.2 的第一个新增内核入口之前交付，作为「平台 ABI/SDK v1 稳定契约」在 0.2 的先行部分；此后每个入口的 PR 照模板进清单，汇总随条目在 0.8 由 RT23 与 KO21 交付。

依赖满足的最早时点：0.1 的清单任务 `krepi/0.1/F04/T00` 合入之后即可。研究原来的建议是规则与工具放在 0.2 的第一个新增入口之前、ABI 表与汇编测试随 0.2、汇总在现行 0.4；定稿与之一致，只是汇总所在的稳定契约改在 0.8（照阶段对照，ADR-0052 决策 22）。

**风险**

清单随版本零散增长、没有一个条目对它负责，到 0.8 冻结时才发现前面的入口不够整齐。缓解：本子功能在 0.2 开头交付规则，之后每个入口的 PR 按模板办。

### RT02 CRT、启动约定与启动消息

**功能描述**

一个程序从入口点到 `main` 之前由 CRT 做的事，以及创建者与子进程之间的启动约定：固定槽里的 capability、启动消息（参数、环境、pid、标准流与其余描述符的交接）、TLS 与库的初始化、构造与析构、退出码。0.1 交付单线程静态程序的版本；本子功能交付它在 0.2（多线程、参数经共享缓冲）与 0.7（动态程序的启动向量、描述符表的交接、fork 之后的子进程入口）的演进。层次：库。所挂条目：0.2「线程化运行时、熵与挂钟」（参数块与线程入口，本版的内容）与 0.7「glibc 与动态装载」（动态程序的启动向量与描述符交接，本版的内容）。边界：装载与复验在 RT16；子进程初始 capability 的内核规则在 KO16、KO18；描述符表本身在 RT11。启动向量里的处理器特性位与 LX 域的 LX03（Linux 的初始栈与辅助向量）共用一份白名单，两边不各写一份。

**示例**

shell 执行 `ls -l /tmp`：进程服务创建子进程，播种槽里放启动端点与至多三个标准流；CRT 从启动端点取参数、环境与 pid，取剩余描述符的 capability，初始化 TLS 与 libc，调用 `main`，返回值作为退出码。负例一：环境变量共 64 KiB，0.1 的协议每次只传 16 字节，要 4,096 次调用（`krepi@ab35317:docs/domains/runtime-sdk/README.md:388`「A message carries 16 bytes」）；0.2 起改为创建者把参数块放进共享缓冲，一次交接。负例二：创建者不应答启动端点，子进程在有期限的等待后以固定退出码结束，不无限挂起。负例三：栈指针没有按 16 字节对齐，访问即故障，进程终止。

**理论基础**

启动约定是一份双方都要遵守的小协议：`casxi-build@d09ad4e:docs/decisions/0040-krepi-child-initial-capabilities.md:47`「capability 槽不由内核选择」，子进程的句柄`casxi-build@d09ad4e:docs/decisions/0040-krepi-child-initial-capabilities.md:50`「按固定槽的规则与创建者和 SDK 的约定得知」；稳定契约要把它与调用号一起冻结是研究对 ADR-0040 的读法，ADR 原文没有写冻结。Linux 的做法是内核把参数、环境与 auxv 压在初始栈上；krepi 的内核不拷贝用户内存给子进程，所以这些都经 IPC 或共享缓冲由创建者交付。glibc 的启动代码期望一个“启动向量”：旧树的处置写`casxi-system@ec8305c:docs/glibc-linux-layer-dispositions.md:83`「the port provides the loader start over the recorded startup vector」，即移植要自己提供从启动消息构造 auxv 等价物的那一段。

**实际应用**

- Fuchsia 的进程启动由用户态完成：ELF 的解析在用户态的服务里（`the service does the work of parsing the ELF executable format` [R2]，已核对）；创建者经一条通道把参数、环境与初始句柄作为启动消息交给新进程，由 C 库的启动代码解析（这半句未核对）。形状与 krepi 相同。
- Hurd 的 exec 由一个 exec 服务完成，新进程从启动数据里拿到描述符对应的端口数组与初始端口；glibc 的 Hurd 适配层为此有自己的启动路径，不用 Linux 的 auxv（未核对细节）。
- 旧树的启动契约是自定的：`casxi-system@ec8305c:docs/features/runtime/native-startup.md:239`「The startup contract is Casxi's, not the Linux initial stack or auxv.」旧树只作参考与搬运来源。

**接口与结果**

对创建者（root、进程服务、Job 服务）：启动消息的格式与次序。对库：CRT 给 libc、`std`、Go 运行时的初始化入口。涉及 IF-10、IF-21 第 2、7 项（初始 FPCR、HWCAP 如实）、CAP-22。交付物：启动协议说明 v2（共享缓冲承载参数块、描述符交接表、动态程序的启动向量字段）、三套配置各自的 CRT 对象、负例测试。

**前置条件**

0.1 的 `krepi/0.1/F05/T00`；0.2 的共享 VM 对象（KM05）；KO08 对“一次带几个 capability、播种上限 4 够不够”的结论，这是 KO 域的 KO-QA4（0.2 实例化时问：目标全集 0.2 一节的 B-05），研究的默认是 0.2 先测量，放不放宽是 0.7 一节的 Q-102（会新增内核入口的题最晚在 0.8 实例化之前问，负责人 2026-11-16 已定，ADR-0052 决策 48 的 B3-01）。已定：ADR-0040 决策 1、2。还没有定的：超过 4 个的描述符启动后经 IPC 交接是否够快（`fork` 加 exec 要交付整张描述符表）。研究的推荐是启动协议 v2（参数块经共享缓冲、描述符交接表、启动向量字段）的草稿随 0.2 写，冻结随稳定契约（研究写时是现行 0.4，读作 0.8），即 RT-QB4（0.2 实例化时问：目标全集 0.2 一节的 B-22），由 0.2 实例化的计划变更随 B-22 一并确认。

**工程要点**

- 新线程的寄存器里没有创建者的任何值，线程入口要从线程库传入的启动块里取自己的栈、TLS 块与入口函数；这一段与 RT05 一起写。
- 启动向量的字段先冻结一个小集合：程序头的位置与个数、入口、解释器基址、页大小、16 字节随机数、HWCAP（旧任务行的纲要是`casxi-build@d09ad4e:plans/archive/system.md:309`「auxv 固定 8 项」）。随机数来自熵服务，取不到时按 RT08 的规则失败，不用常数顶替。
- 状态都是每进程、启动后只读；多核无特别之处。旧树 `src/crt` 的启动、静态 TLS 与 I/O 适配器可搬（约 2,200 行），旧树只作参考与搬运来源。
- 规模（研究推算）：2–3 个任务，4–8 个 PR；代码目录页按“两版各一次修订”分列为 0.2 的 1 个任务、2–3 个 PR 与 0.7 的 1–2 个任务、2–5 个 PR。

**验证方法**

主机：启动消息编解码的往返测试。QEMU 与 Pi 5：子进程读回参数、环境与 pid；大参数块；创建者不应答；构造与析构的次序；退出码；0.7 的部分另在 CM5IO 上跑（ADR-0052 决策 9）。动态程序的启动向量随 RT17 验。等级：A0–A1；内核前提（初始寄存器与 FPCR）的未证义务在 RT25。

**版本落点**

- **0.2：参数块与线程入口。** 创建者把参数、环境与 pid 放进共享缓冲一次交接，新线程从线程库传入的启动块取栈、TLS 块与入口函数，作为「线程化运行时、熵与挂钟」在本版的内容；启动协议说明 v2 的草稿随这一部分写。
- **0.7：动态程序的启动向量与描述符交接。** 动态程序的启动向量（程序头、入口、解释器基址、页大小、随机数、HWCAP）、描述符表交给子进程的协议与 `fork` 之后子进程的入口，作为「glibc 与动态装载」在本版的内容。

依赖满足的最早时点：共享缓冲承载参数块最早在 0.2 的共享 VM 对象（KM05）之后；动态程序的启动向量在解释器装载（RT16）与动态链接器（RT17）所在的 0.7。研究原来的建议是照现行落点（现行 0.2 与现行 0.4），并让协议说明 v2 的草稿随 0.2 写，以免冻结时才第一次成文；0.2 的部分照阶段对照不变（ADR-0052 决策 22），后一部分随条目改到 0.7，理由是原生个性的地基（服务层、glibc 静态剖面、动态装载）与语言生态分成相邻两版，现行 0.4 一版换算后接近或超过一个 0.1（负责人 2026-11-16 已定，ADR-0052 决策 1、22）。

**风险**

启动约定在 0.2 与 0.7 之间改两次，已构建的二进制要重链。缓解：0.y.z 期间本来不承诺兼容；v2 的字段留“带大小的结构”这一扩展余地。

### RT03 sysroot、目标定名与移植配方

**功能描述**

sysroot 是构建程序时所对着的那棵目录树（头文件、库、启动对象、目标描述）。本子功能交付：三套配置各自的 sysroot 配方（0.1 的初始配置、0.2 加线程的配置、0.7 的完整原生配置）；这个系统在各生态里叫什么（Rust 的目标三元组、glibc 的系统名、Go 的 GOOS、configure 脚本认的名字）；让各上游构建系统认识这个名字的补丁；第三方移植的配方与补丁放在哪里。层次：工具。所挂条目：0.2「线程化运行时、熵与挂钟」（系统定名与线程运行时的 sysroot）与 0.7「glibc 与动态装载」（建在 glibc 上的 sysroot），各是条目在本版的内容；定名与配方仓库研究写时是新增，研究建议挂 0.2 的运行时条目（第一次要带上游补丁的地方），定稿计在 0.2 的部分。边界：平台 SDK 的服务客户端库与应用打包归 AP17；本机工具链归 LG；许可合规的分析归 QE、SL23。

**示例**

开发者在主机上对着原生 sysroot 交叉编译一个用 autoconf 的 C 程序：configure 靠探测 sysroot 决定用什么，探测 epoll 得到“没有”，于是选 `poll` 的分支。负例一：上游自带的 `config.sub` 不认识新系统名，configure 第一步就失败（研究的生态与载体专题记到，旧树里 glibc 自带的那份对两种三元组写法都拒绝）。负例二：同一份源码在两个干净目录各建一次，产物逐字节不同，重建检查失败。负例三：把初始配置的对象与完整原生配置的库混在一起链接，被链接脚本拒绝。

**理论基础**

构建系统靠“探测”而不是“查表”，所以一棵只含原生库真实提供之物的 sysroot 自然给出原生的答案（`krepi@ab35317:docs/domains/runtime-sdk/README.md:415`「A native sysroot is isolated」）。名字是另一回事：autoconf、libtool、CMake、Meson、Cargo 各有一张认识的系统表，新名字要逐个加进去；这是 ADR-0009 写的`casxi-build@d09ad4e:docs/decisions/0009-native-runtime-providers.md:22`「原生工具链名称必须通过真实编译器、配置脚本与包元数据移植落实」。

**实际应用**

- mlibc 的说明建议树外移植钉住一个版本，因为上游内部的改动会弄坏树外的适配目录 [R4]（已核对）。
- Xous 在进入 Rust 上游之前，靠把目标描述文件与预编译的库拷进工具链目录来分发 [R11]（已核对）；Haiku、SerenityOS、Redox 各自维护一个移植集合，每个包一份配方加补丁（研究的生态与载体专题）。
- 2026-11-08 的路线图复核建议移植与配方“一个仓库，不按上游分开”，触发最早在 0.2 带上游补丁时（研究对复核报告的整理）；ADR-0019 的拆仓触发条件写的是`casxi-build@d09ad4e:docs/decisions/0019-krepi-layout-tiers-checkpoints.md:46`「第三方移植准备入库，此时先分出一个移植与配方仓库」。

**接口与结果**

对开发者与各语言平台：`cargo xtask` 生成的 sysroot 与目标描述。涉及 CAP-22、DR27、DR28、DR29。交付物：三套配方（固定源、摘要、补丁、逐字节重建检查、按制品的许可声明）；系统名的决定与各构建系统的补丁集；配方仓库或目录的布局；编译器辅助运行库的选取（RT06）。

**前置条件**

0.1 的 `krepi/0.1/F05/T00`。已定：三套配置分开（ADR-0009）；`casxi-build@d09ad4e:AGENTS.md:20`「用户态 sysroot 独立构建」；拆仓的触发之一是`casxi-build@d09ad4e:docs/decisions/0019-krepi-layout-tiers-checkpoints.md:46`「第三方移植准备入库，此时先分出一个移植与配方仓库」。还没有问的两题：

- 这个系统在各生态里叫什么（现行文字仍是旧名，`casxi-build@d09ad4e:docs/decisions/0009-native-runtime-providers.md:18`「Go 使用实际 GOOS=casxi/arm64 编译器与 runtime 移植」），这是 RT-QA6（0.2 实例化时问：目标全集 0.2 一节的 Q-067），由 0.2 实例化的计划变更提问，至迟在 0.2 的运行时条目实例化时。研究比较的两种做法：(a) 统一改用 krepi（如 `aarch64-unknown-krepi`、GOOS 为 `krepi`），旧名 `casxi` 不再用，与公开仓库的名字一致，ADR-0009 等文字按新名读；(b) 沿用旧名，不用改已有文字，但公开制品带着一个不对外的旧名。研究的推荐是 (a)，理由是名字要先于第一个对外可见的制品定下，kosmo 与 kalyx 的构建会写死它；受影响的是 RT03、RT04、LG 的 Go 端口与 ADR-0009 的读法。0.1 的任务是否已定了系统名，列在 0.1 阶段门增量复查的清单里（ADR-0052 决策 50）。
- 配方放单仓的目录还是独立仓库（OD-K11），这是 RT-QB3（0.2 实例化时问：目标全集 0.2 一节的 Q-065）：研究的推荐是第三方移植的配方先放在单仓的一个目录里，按“一个仓库、不按上游分开”组织，是否拆仓随 OD-K11，最晚在 0.2「线程化运行时、熵与挂钟」实例化时写明；LG 域的引擎补丁放在哪里是同一个决定（LG01）。

**工程要点**

- 名字要在第一个对外可见的制品之前定：0.1 的初始目标一旦以某个名字发布，kosmo 与 kalyx 的构建脚本就会写死它。
- 配方的三条纪律从旧树带来：显式链接所需的数学对象、不靠弱符号（DR26）；调试路径用前缀映射才能逐字节一致（DR27）；工具链版本固定并核对实际版本（DR28）。
- 0.7 的 glibc sysroot 多半先出静态的一套（旧任务行是`casxi-build@d09ad4e:plans/archive/system.md:210`「按冻结配置构建的静态 glibc sysroot」），动态的随 RT17。
- 状态分类：只有构建期的数据（配方、补丁、目标描述、sysroot 里的文件），没有运行期状态；多核无关。
- 规模（研究推算）：2–4 个任务，5–10 个 PR（每套新 sysroot 1 个任务，定名与补丁集 1 个，配方布局 0–1 个）；代码目录页分列为 0.2 的 1–2 个任务、3–5 个 PR 与 0.7 的 1–2 个任务、2–5 个 PR。

**验证方法**

主机：两个干净目录的重建比对；对隔离 sysroot 的 configure 探测负例（五个 Linux 专有接口各一条）；许可声明按制品核对。QEMU 与 Pi 5：用 sysroot 构建的固定程序运行；0.7 的 sysroot 另在 CM5IO 上跑（ADR-0052 决策 9）。等级：A0。

**版本落点**

- **0.2：系统定名与线程运行时的 sysroot。** 系统名的决定与各上游构建系统的补丁集、配方的放法，以及加线程的初始配置 sysroot，作为「线程化运行时、熵与挂钟」在本版的内容。
- **0.7：建在 glibc 上的 sysroot。** 完整原生配置的 sysroot（先静态、后动态），作为「glibc 与动态装载」在本版的内容。

依赖满足的最早时点：定名最早现在（不依赖实现）；0.2 的 sysroot 随 RT05；0.7 的随 RT09。研究原来的建议是配方仓库的决定不晚于 0.2 线程化运行时实例化、两套 sysroot 照现行落点（现行 0.2 与现行 0.4）；0.2 的部分照阶段对照不变（ADR-0052 决策 22），建在 glibc 上的一套随「glibc 与动态装载」改到 0.7，理由同 RT02：原生个性的地基与语言生态分成相邻两版（负责人 2026-11-16 已定，ADR-0052 决策 1、22）。

**风险**

名字定晚了要改所有已发出的制品；上游构建系统的补丁要长期携带。缓解：先定名；补丁尽量提交上游（autoconf 的 `config.sub` 接受新系统名的门槛未核对）。

### RT04 Rust std 的原生移植

**功能描述**

让普通的 Rust 程序（kalyx、kosmo、krepi 自己的服务与驱动）在 krepi 上用标准库。它有两个配置：**系统配置**（0.1 起，0.2 加线程），`std` 的平台层直接建在原生调用与服务上，只借 newlib 的分配器，不要求进程里有完整的 C 库；**完整原生配置**（0.7），`std` 走“unix”一支、建在原生 glibc 上，与同进程的 C 代码共用一张描述符表、一个分配器与一个展开域。本子功能交付这两个配置、目标描述、`std` 的上游测试子集，以及是否进 Rust 上游的安排。层次：库。所挂条目：0.2「线程化运行时、熵与挂钟」（线程后端）与 0.2「R04 交互闭环」（kosmo 与 kalyx 的冻结场景），都是本版的内容；0.7「glibc 与动态装载」（完整原生配置，本版的内容）。各运行时读可用并行度的接线里属 Rust `std` 的一份由本代码承接，KS13 只留并行度的定义与子进程的预算继承。边界：C 库在 RT05、RT09；Rust 的上游测试门在 RT22；各服务的客户端 crate 在 AP17。

**示例**

kosmo 的显示服务器是一个 Rust `std` 程序，0.2 在 krepi 上以两个线程运行：`std::thread::spawn` 变成原生线程创建，`Mutex` 在 futex 上等待，`Instant` 读虚拟计数器。负例一：系统配置下调用 `std::process::Command`，在没有进程服务会话的进程里返回“不支持”，不假装成功。负例二：`available_parallelism()` 返回的是本进程可用的并行度（KS13 的定义：允许的 CPU 集合与 Job 额度中小的一个），不是板上的核数；即便如此，库内线程池的大小仍按已定输入经 Job 接口读授予的额度，不靠这个估计值。负例三：分配到提交上限，`alloc` 返回空指针，默认的处理是终止进程；这一策略要写进支持矩阵。

**理论基础**

`std` 经一层平台代码接触系统，移植就是换这一层（`krepi@ab35317:docs/domains/runtime-sdk/README.md:467`「`std` reaches the operating system through its」）。两条路的差别在于是否经 C 库：不经的要自己写线程、锁、文件、时间、参数的每一块；经的只要 C 库忠实，但依赖 `libc` 这个 crate 认识新系统。已定的方向是完整原生用自己的平台层并可按接口复用 libc（`casxi-build@d09ad4e:docs/architecture/standard-library-support.md:24`「可按接口复用 libc」）。

**实际应用**

- 规模（实测，本机 Rust 1.99.0 的标准库源码，`library/std/src/sys` 共 376 个文件、63,899 行）：不经 libc 的系统各自的平台代码是 Hermit 1,650 行、Motor OS 1,977 行、SOLID 2,292 行、Xous 2,784 行、SGX 4,245 行、UEFI 5,381 行；经 libc 的“unix”一支 13,270 行，由 Linux、各 BSD、Redox、Fuchsia、Hurd、QNX 等共用，Fuchsia 另有 703 行专用代码 [R10]（实测，复跑一致）。所以系统配置的平台层是两千行上下的量级。这个数要按口径读：Hermit 的内核自己提供文件、套接字一类的系统调用，平台层只是薄包装；krepi 的文件、进程与终端要经 IPC 到各服务，`std` 的平台层下面还要一层服务协议的客户端，即 RT-QA13（0.7 实例化时问：目标全集 0.7 一节的 Q-095）所说的那份适配库，两千行不含这一层（研究推算）。
- 旧树对完整原生配置做过纸面审计：目标取`casxi-system@ec8305c:docs/rust-native-configuration.md:5`「`aarch64-unknown-casxi` with the `gnu` environment, the `unix` family, native」线程与展开；“unix”一支的 69 个文件里有 938 处按系统的条件，要改 15 处选择，编译进来的代码引用 323 个 libc 符号（`casxi-system@ec8305c:docs/rust-native-configuration.md:219`「dispositioned in the [unix condition record]」一段）；这些都没有构建过，旧树只作参考。
- 上游的门槛 [R8]（已核对）：第三梯队要`must have a designated developer or developers`，Rust 项目对它`provides no official support`，它`may or may not build`；加进仓库的代码要用 Rust 的双许可。先例 [R9]（已核对）：Redox 的 x86_64 目标在第二梯队、aarch64 在第三梯队；Fuchsia 两个目标在第二梯队；Hermit、QNX（SDP 7.1 与 8.0 的目标；7.0 的两个不是）、Hurd、Motor OS 在第三梯队且 `std` 可用；Managarm 与 Xous 在第三梯队、`std` 标为“未知或进行中”。Hurd 的目标由 Hurd 的维护者之一维护，`std` 与主机工具都可用 [R12]（已核对平台说明页；它建在 glibc 上这一点该页没有写，凭已有知识），是“完整原生配置建在一个非 Linux 的 glibc 上”的同形先例。
- 不进上游的代价：Xous 当年维护一个分叉，每个 Rust 版本（约六周）前移一次补丁 [R11]（已核对）。krepi 固定工具链版本，升级的频率自己定，但每次升级都要重做一遍，kosmo 与 kalyx 同版跟随（`casxi-build@d09ad4e:plans/kosmo.md:36`「工具链与 krepi、kalyx 同版」）。

**接口与结果**

对 kosmo、kalyx、krino、kamp 与 krepi 的服务：`std` 的公开接口，支持与不支持的部分列表。涉及 IF-21（kosmo 0.3 把它的 `std` 接口放行表`casxi-build@d09ad4e:plans/kosmo.md:99`「在 0.3 设立，同时作为 IF-21 的需求登记」，本子功能承接这张表）、IF-14、CAP-22。交付物：两个配置的平台层与目标描述、`std` 测试子集的运行记录、支持矩阵、上游提交的准备（若选做）。

**前置条件**

KO02（线程）、KI03（futex）、KM04（VM 区域），都在 0.2；RT05（线程库的栈与 TLS 约定）；KP11（可用并行度的查询在 0.3，0.2 是单核镜像）；RT08（熵，哈希表的随机种子要用）。完整原生配置另依赖 RT09（0.7）。0.2 的冻结场景以两个标签为前提：`casxi-build@d09ad4e:plans/krepi-target-scope.md:374`「R04 锁定的 kalyx 是标签提交，不早于 `v0.3.0`」，`casxi-build@d09ad4e:plans/krepi-target-scope.md:386`「可锁定的 kosmo 固定提交是 kosmo 的设备首版 `v0.4.0-dev.1`」。还没有定的：

- 是否争取进 Rust 上游、何时，这是 RT-QA5（0.2 实例化时问：目标全集 0.2 一节的 B-22）。研究比较的三种做法：(a) 0.2 起在树外维护（固定工具链版本上的补丁集），稳定契约冻结之后再向上游提交第三梯队目标，接口未稳时不受上游评审牵制，每次升级工具链要前移补丁；(b) 0.2 就提交，早得到上游的持续编译，但平台层还会大改，且加进上游的代码要用 Rust 的双许可、要有具名维护者 [R8]；(c) 不提交，永久承担前移成本，第三方无法用官方工具链为本系统构建。研究的推荐是 (a)：平台层在完整原生配置（0.7）之前还会大改；第三梯队没有官方支持与构建保证，早进的收益有限，前移补丁的成本在固定工具链版本下可控（Xous 的先例是每个版本一次）。现在要定的只有补丁放在哪里，同 RT03 的配方仓库一并由 0.2 实例化的计划变更随 B-22 确认；向上游提交的时点随 0.8 的稳定契约。
- 系统名，见 RT03 的 RT-QA6（0.2 实例化时问：目标全集 0.2 一节的 Q-067）。
- kosmo 的放行表还没有内容。

**工程要点**

- 系统配置里 `std` 的锁用 futex 实现，不经 pthread；它与同进程的 newlib 线程库共用线程控制块的布局，否则 Rust 线程里调 C 代码会找不到 `errno`。
- 完整原生配置把 Rust 与 C 放进同一个展开域与分配器（域内共同约定第 5 条的“不可互换”），所以 0.7 之后系统服务用哪个配置要有规则。研究的推荐是服务与驱动留在系统配置（不依赖 glibc，也是兼容运行时可用的地基），应用与移植用完整原生配置，即 RT-QB30（0.7 实例化时问：目标全集 0.7 一节的 B-23）：Rust 的系统配置在 0.7 之后保留，系统服务、驱动与兼容运行时继续用它，不迁到 glibc 配置；由 0.7 实例化的计划变更随 B-23 确认。
- 运行时作为内存压力信号（KM17）的客户：研究建议 libc 提供一个登记回调的薄接口，`std` 一侧照同一接口接，即 RT-QB28（0.7 实例化时问：目标全集 0.7 一节的 B-23），详见 RT09。
- 状态分类：`std` 自己的全局状态很少（参数、环境的快照，线程本地的析构表），都按每进程、每线程处理。
- 规模（研究推算）：3–5 个任务，8–14 个 PR（0.2 线程后端 1–2，系统配置的补全 1，完整原生配置 1–2，上游提交 0–1）；代码目录页分列为 0.2 的 2–3 个任务、5–8 个 PR 与 0.7 的 1–2 个任务、3–6 个 PR，含 KS13 改归本代码的 `std` 读并行度的接线。

**验证方法**

主机：平台层里纯逻辑部分的单元测试。QEMU 与 Pi 5：`std` 自带测试里适用的子集，争用的锁、带期限的等待、提交上限处的分配三个负例；kosmo 与 kalyx 的冻结场景（0.2 的 R04）。0.2 的收据都取自单核镜像（推荐默认，ADR-0052 决策 48 的 B2-47），R04 的 System 侧收据是 0.2 的门第 1 项，在 0.3 的四核合并镜像上再跑一次（ADR-0052 决策 4、11），多个虚拟 CPU 的 QEMU 与 Pi 5 四核的那一遍在 0.3；完整原生配置在 0.7 的四核合并镜像上验，Pi 5 与 CM5IO 都跑（ADR-0052 决策 9）。等级：A0–A1。

**版本落点**

- **0.2：线程后端与系统配置。** `std` 系统配置的补全与线程后端（线程、锁、带期限的等待、时间与随机源、并行度的读法），以及 R04 冻结场景里 kalyx 与 kosmo 用到的 `std` 面，同时是「线程化运行时、熵与挂钟」与「R04 交互闭环」在本版的内容。
- **0.7：建在 glibc 上的完整原生配置。** `std` 走“unix”一支、建在原生 glibc 上，与同进程的 C 代码共用描述符表、分配器与展开域，作为「glibc 与动态装载」在本版的内容。

依赖满足的最早时点：线程后端在 0.2 的线程与 futex 之后；完整原生配置在 0.7 的 glibc（RT09）之后。研究原来的建议是照现行落点（现行 0.2 与现行 0.4）；0.2 的部分照阶段对照不变（ADR-0052 决策 22），完整原生配置随「glibc 与动态装载」改到 0.7，理由同 RT02：原生个性的地基与语言生态分成相邻两版（负责人 2026-11-16 已定，ADR-0052 决策 1、22）。

**风险**

工具链升级一次，平台层与目标描述要跟一次，三个仓库同时受影响；完整原生配置的 15 处改动没有实测。缓解：升级节奏写进 RT24；完整原生配置先做“只构建”再做运行。

### RT05 newlib 线程化、pthread 库与静态 TLS

**功能描述**

在 0.1 的单线程 newlib 上加线程：按多线程重新配置 newlib（分配器与标准流的真锁、每线程的可重入状态）；一个冻结子集的 pthread 库（创建、join、detach、互斥、条件变量、once、线程键）；每线程的栈与线程控制块；local-exec 与 initial-exec 两种静态 TLS 模型；C11 线程与 C++ 线程后端建在其上。另含首样例在 newlib 上要补的 POSIX 名字中属于 C 库的部分。层次：库。所挂条目：0.2「线程化运行时、熵与挂钟」的`casxi-build@d09ad4e:plans/krepi-target-scope.md:289`「pthread 库与 Rust、C++ 线程后端」与`casxi-build@d09ad4e:plans/krepi-target-scope.md:289`「local-exec 与 initial-exec TLS」，是这个条目在本版的内容；补名挂 0.4「并行作业，Python 与 Lean 首样例」（LG 主），本代码是这个条目在 0.2 的先行部分。补名的范围等 LG01 在 0.2 的引擎与版本决定，首样例本身在 0.4（LG03、LG04）。边界：线程对象、futex 的内核机制在 KO02、KI03；取消、robust 与优先级继承互斥、调度与亲和性不在这一版（旧任务行把它们列在“不含”）；动态 TLS 在 RT17。

**示例**

C 程序 `pthread_create` 四个线程，各自 `malloc`、写 `errno`、访问 `__thread` 变量，最后 `pthread_join`：线程库为每个线程提交一段栈与一个 TLS 块，调用原生线程创建，新线程入口先设好线程指针与创建者的浮点环境再跑用户函数；互斥在无争用时不进内核，争用时在 futex 上等。负例一：线程超过进程的线程上限，`pthread_create` 返回 `EAGAIN`，已提交的栈被收回。负例二：带期限的条件等待到期，返回 `ETIMEDOUT`。负例三：两个线程同时 `malloc`，没有真锁就会损坏堆；这正是旧树配置的状态，所以必须重配。

**理论基础**

AArch64 的线程指针是 `TPIDR_EL0`，可执行文件的 TLS 块在线程控制块之后的固定偏移处，静态镜像不经调用就能访问（`krepi@ab35317:docs/domains/runtime-sdk/README.md:624`「The TLS of a static image is reached at offsets that the」链接期固定）。newlib 的每线程状态靠“可重入结构”，锁靠一组可替换的加锁入口（`__retarget_lock_*`）；它的默认实现什么都不做，移植方要自己提供，而且要以 `--enable-newlib-retargetable-locking` 配置 newlib（默认关），不开时锁是空宏、替换不了 [R17]（检索摘要）。锁、条件变量与 once 都是“比较后阻塞”的用户态快路径加内核慢路径（`casxi-build@d09ad4e:docs/architecture/cas-system-codesign.md:45`「共用经验证的底层等待机制」）。

**实际应用**

- 在 newlib 上跑线程的 Rust 目标不少：PlayStation Vita、ESP-IDF、NuttX 几个第三梯队目标的 `std` 都建在带 pthread 的 newlib 系 C 库上 [R9]（已核对目标存在与 `std` 可用，C 库的细节未核对）。
- Redox 早期用 newlib 的移植，2018 年起换成自己的 relibc，说明里把“减少 newlib 带来的问题”列为动机之一 [R5]（检索摘要）。krepi 已定 newlib 只作过渡并写停止扩展的条件，这条先例支持“不在 newlib 上越做越多”。
- 旧任务行是现成的细化起点：`casxi-build@d09ad4e:plans/archive/system.md:209`「pthread API（≤20 个，含 create/join/detach、normal/recursive mutex、cond timedwait、once、key）」，上游线程与原子测试不超过 60 项，规模记为 L、至多 6 个 PR。

**接口与结果**

对上：`pthread.h` 的冻结子集、C11 `threads.h`、C++ 的线程后端接口、Rust `std` 共用的线程控制块布局。涉及 CAP-22、IF-21 第 2–4 项、DR29。交付物：重配的 newlib 与线程库、0.2 的 sysroot、冻结的接口清单与上游测试清单及其运行记录、首样例补名里属 C 库的部分。

**前置条件**

KO02、KI03（私有 futex）、KM10（多线程进程的 VM 操作）、KS01（线程准入），都在 0.2。已定：建在 newlib 上（ADR-0034 决策 13）；`casxi-build@d09ad4e:docs/architecture/standard-library-support.md:33`「多线程仍需真实的锁与每线程状态」。还没有定的：KD-58 的五项去留，由 KS 域的 KS-QA6（0.2 实例化时问：目标全集 0.2 一节的 Q-046）、KP 域的 KP-QA4（0.2 实例化时问：目标全集 0.2 一节的 Q-046）与 KI 域的 KI-QA3（0.2 实例化时问：目标全集 0.2 一节的 Q-047）提问，本域照它们的推荐写：这一版不提供；首样例的引擎与版本（LG 的负责人 ADR）决定补名的范围，探测给的上界是`casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:133`「上界为 145 与 238 个」；C++ 异常是否切片到 0.2，研究的推荐是由 LG 的首样例 ADR 一并回答、本域不为它提前交付展开库，即 RT-QB7（0.2 实例化时问：目标全集 0.2 一节的 B-22）。

kosmo 的条件前提：kosmo 的显示服务器若在 krepi 的满载验收之前要两个执行上下文（输入路由与合成分开），就以本条目的线程运行时为前提（`casxi-build@d09ad4e:plans/kosmo-target-scope.md:529`「若显示服务器在 krepi 0.3 的满载验收之前要两个执行上下文」；kosmo 的 ADR-0051 决策 32 与复核条件第 8 条照此写，以 krepi 0.2「线程化运行时、熵与挂钟」为 kosmo 0.5 的前提，`casxi-build@d09ad4e:docs/decisions/0051-kosmo-display-stack.md:1627`「为 0.5 的前提，复核决策 30–32」）。研究写时这条条件在 krepi 一侧还没有登记，研究建议登记进 0.2「线程化运行时、熵与挂钟」的前提栏，即 RT-QB8（推荐默认：ADR-0052 决策 48 的 B2-43）：线程运行时条目登记 kosmo 显示服务器的前提。原文的“krepi 0.3 的满载验收”读作 0.6 的门的满载交互一项，开发板部分在 0.5 的门（ADR-0052 决策 25）。

**工程要点**

- 状态分类：线程控制块、TLS 块、可重入结构是每线程；分配器的堆与标准流是每进程共享、加锁；线程表在库里，是每进程共享。跨核没有额外设计，但所有测试要在多个 CPU 上跑才能暴露锁的错误（这一遍在 0.3，见验证方法）。
- 线程栈带保护页；栈与 TLS 块在线程退出、被 join 之后才收回；线程键的析构与 TLS 析构的次序要写定并测试。“退出了”要以内核的退出记录为准（KO02 的 join，或对退出记录的查询），不能以线程在自己退出路径上写的标志为准，因为写标志时它还在用这块栈；分离的线程同理，由库在查到退出记录之后回收。
- newlib 的重配要打开可替换锁的配置项（见理论基础），再提供建在 futex 上的实现；这一项决定旧树“分配锁不保护并发调用者”的状态能不能改掉。
- 0.2 没有信号，所以库的锁暂不必“信号安全”；但 KI09 的协作取消用异步上调置标志，处理函数里不能调 `malloc`，这一条写进约定。
- 补名的纪律：只补首样例真正引用且语义能如实实现的名字，其余在头文件里不出现；每补一个名字都记进“newlib 停止扩展的条件”要统计的账（RT09）。这本账也列在 0.1 阶段门增量复查的清单里（推荐默认，ADR-0052 决策 48 的 B3-06；清单本身是 ADR-0052 决策 50）。
- 规模（研究推算）：3–4 个任务，8–12 个 PR（重配与锁 1，pthread 与 TLS 1–2，测试与补名 1）。

**验证方法**

主机：线程库里纯逻辑部分（线程表、键的析构次序）的测试。QEMU：创建与 join、互斥与条件变量、带期限的等待、TLS 隔离、`errno` 隔离、跨线程创建与退出后的资源基线（`casxi-build@d09ad4e:docs/architecture/cas-system-codesign.md:49`「需覆盖 TLS、缓存清理和失败回滚」）；冻结的上游测试清单。0.2 是单核交互闭环，这一组先在单核镜像（1 个虚拟 CPU 与只起主核的 Pi 5）上验收，0.2 的阶段声明写明全部收据取自单核镜像（推荐默认，ADR-0052 决策 48 的 B2-47）；0.3 在 2、4 个虚拟 CPU 的 QEMU 与 Pi 5 四核的合并镜像上再跑同一组，结果分列（负责人 2026-11-16 已定，ADR-0052 决策 11）。等级：A0–A1。

**版本落点**

- **0.2：全部。** 重配的 newlib、冻结子集的 pthread 库、静态 TLS 与 C11、C++ 线程后端，作为「线程化运行时、熵与挂钟」在本版的内容；补名里属 C 库的部分是 0.4「并行作业，Python 与 Lean 首样例」在 0.2 的先行部分。在单核镜像上验收，0.3 在四核合并镜像上再验。

依赖满足的最早时点：0.2 的线程对象与私有 futex 的单核版之后即可开始。研究原来的建议是照现行落点在现行 0.2，排在并行作业与首样例之前，验收等跨核版；定稿调整为留在 0.2、在单核上验收，0.3 在四核上再验，理由是线程运行时建在 newlib 上是 ADR-0034 决策 13 钉在 0.2 的内容，它同 Rust `std` 的移植（RT04）与线程对象必须同版，而跨核版只能“不晚于下一版”（负责人 2026-11-16 已定，ADR-0052 决策 1、11）；并行作业与首样例随条目在 0.4。

**风险**

newlib 的多线程配置在这个目标上没有先例；首样例的补名越补越多，变成第二个 C 库。缓解：补名有上界与账；停止条件在 0.7「glibc 与动态装载」实例化时确认（RT09）。

### RT06 原子后端与编译器辅助运行库

**功能描述**

两样紧挨着编译器的东西。其一是原子操作的后端：宽度 1、2、4、8、16 字节的原子读改写在这颗处理器上怎样实现，编译器生成“外联原子”调用时由谁提供辅助函数、怎样知道处理器有没有原子指令扩展（LSE）。其二是编译器辅助运行库：软件除法、128 位整数、浮点转换这类由编译器隐式调用的函数，C 与 C++ 用哪一套、Rust 用哪一套，怎样保证只链接进一套。层次：库。所挂条目：0.2「线程化运行时、熵与挂钟」的`casxi-build@d09ad4e:plans/krepi-target-scope.md:289`「原子后端与 outline-atomics」，是这个条目在本版的内容；辅助运行库在条目里没有字面，研究写时属新增内容，研究建议写进同一条目。边界：C++ 的展开库归 LG（LG05）；浮点的正确舍入在 RT07。

**示例**

一个 C++ 程序对一个 32 字节的结构做 `std::atomic` 的比较交换：超过 16 字节（或没有对齐）的原子没有无锁的指令序列，编译器生成对运行库通用原子函数的调用，运行库用一组按地址散列的锁实现；这组锁必须全进程唯一，跨动态库也只能有一份（ADR-0009 写的“跨 DSO 的唯一锁域”）。对齐的 16 字节原子在 AArch64 上是无锁的：有 LSE 时比较交换是一条 `CASP`，没有时用独占加载与存储对的循环；GCC 把它交给 libatomic，libatomic 在 AArch64 上的无锁实现（2023 年起）放在 Linux 专用的目录里 [R32]（检索摘要），所以若有 GCC 编出的对象进来，在 krepi 上会落回加锁的通用路径。负例一：两个静态库各带一份锁表，同一个原子变量被两把不同的锁保护，结果错误而且不报错。负例二：外联原子的探测函数没有移植，标志停在“没有 LSE”，程序正确但走较慢的指令序列。负例三：链接时同时拉进两套辅助运行库，同名符号冲突或悄悄选了一个。

**理论基础**

Cortex-A76 实现 Armv8.2-A（检索摘要），LSE 原子指令自 Armv8.1-A 起是必备扩展（凭已有知识），所以两块板都有 LSE（处理器的事实见 [硬件平台契约](../../architecture/hardware-platform.md)）。外联原子是编译器的一个模式：不直接发原子指令，而是调用一个小函数，由它在运行时按处理器能力选指令。运行时的“能力”来自启动时读到的 HWCAP。原子辅助函数的锁后端要接真实的阻塞机制：`casxi-build@d09ad4e:docs/decisions/0009-native-runtime-providers.md:20`「不能依赖无界自旋或假锁成功」。

**实际应用**

- LLVM 的运行库按系统分支探测 LSE：FreeBSD 与 OpenBSD、Fuchsia、Android、Linux、Windows 各有一段，其余系统`When unimplemented, we leave __aarch64_have_lse_atomics initialized to false` [R16]（已核对）。GCC 的对应代码在构造函数里读 HWCAP，只在 GNU/Linux 下编译，为此有一条“让外联原子在非 GNU 目标上可用”的缺陷记录 [R16]（检索摘要）。所以 krepi 不做移植时，外联原子永远走不带 LSE 的路径。
- 两块板的处理器相同且都有 LSE，另一条路是整个 sysroot 直接以带 LSE 的选项编译、不用外联原子；代价是上游预编译的对象（例如 Rust 随工具链发的库）可能仍带外联调用，辅助函数还是要提供。旧树对完整原生 Rust 配置的纸面审计取的就是这一条：`casxi-system@ec8305c:docs/rust-native-configuration.md:34`「It excludes the outline atomics that the Linux reference enables」，标准库的 LSE 初始化代码因此不编译。
- 旧任务行的判据：`casxi-build@d09ad4e:plans/archive/system.md:209`「原子 1/2/4/8/16 字节与 outline-atomics 开、关各一测试」。

**接口与结果**

对各语言：一套确定的辅助运行库与原子后端，写进目标契约。涉及 IF-21 第 7 项（HWCAP 如实）、CAP-22。交付物：选定的做法（见前置条件）、LSE 探测的原生实现（从启动向量读 HWCAP）、通用原子函数（超过 16 字节或未对齐）的锁后端（建在 futex 上、进程内唯一）、符号唯一性的链接检查、各宽度的测试（含对齐的 16 字节确为无锁的反汇编核对）。

**前置条件**

RT02（启动向量里有 HWCAP）；RT05（锁）；编译器与目标的冻结（`krepi/0.1/F05/T00` 判据 D1）。已定：C 与 C++ 用与编译器匹配的 compiler-rt，Rust 保留自己的 compiler-builtins（ADR-0009）。还没有定的：外联原子取“移植探测”还是“直接以 LSE 编译并在装载时核对”。研究的推荐是两样都做，即 RT-QB5（0.2 实例化时问：目标全集 0.2 一节的 B-22）：sysroot 以带 LSE 的选项编译；同时提供外联原子的辅助函数与原生的 LSE 探测（读启动向量的 HWCAP），装载时核对；由 0.2 实例化的计划变更随 B-22 确认。

**工程要点**

- HWCAP 要如实：两块板的 A76 没有 SVE，装载器与启动向量不能宣告没有的扩展（`krepi@ab35317:docs/domains/boot-platform/context/requirements.md:254`「The Cortex-A76 has neither SVE nor SME」）；QEMU 的处理器模型若多出特性，也按“系统支持的”而不是“处理器有的”报告。
- 状态分类：LSE 标志是每进程、启动后只读；通用原子函数的锁表是每进程共享。0.7 有了动态库之后，锁表必须放在一个所有模块共用的库里（域内共同约定第 5 条）。
- 规模（研究推算）：1–2 个任务，2–5 个 PR。

**验证方法**

主机：链接检查（辅助函数每个符号只有一个提供者）。QEMU 与 Pi 5：各宽度原子的结果；外联开与关各一遍；反汇编确认热路径上用的是预期的指令。多线程争用下的结果在 0.2 的单核镜像上先跑一遍，0.3 在多个虚拟 CPU 的 QEMU 与 Pi 5 四核上再跑（ADR-0052 决策 11）。等级：A0。

**版本落点**

- **0.2：全部。** 原子后端与外联原子的 LSE 探测、通用原子函数的锁后端、辅助运行库的选取与符号唯一性检查，作为「线程化运行时、熵与挂钟」在本版的内容。

依赖满足的最早时点：随 RT05，在 0.2。动态库下的唯一性检查在 0.7 随 RT17 再做一次，不另计。研究原来的建议同定稿一致：随 RT05 在现行 0.2，动态库那一次在现行 0.4（照阶段对照，ADR-0052 决策 22；动态库那一次随 RT17 读作 0.7）。

**风险**

走了慢路径而无人发现；两套运行库混链。缓解：反汇编检查与符号唯一性检查都进仓库检查。

### RT07 浮点环境与 IF-21 的逐版关闭

**功能描述**

IF-21 是 kalyx（计算机代数系统）与系统之间关于 binary64 浮点环境的九项约定。本子功能不交付新机制，它交付的是“每一版把哪几项关到哪一步”的账与对应的测试：0.1 关硬件正确舍入、工具链选项与目标契约（第 1、5、6、7 项）和单进程的保存恢复；0.2 关线程（第 2–4 项的线程部分，以及第 9 项的 worker 重置规则）；0.7 关信号投递与返回（第 3 项）和插件（第 4 项）；第 8 项的逐位夹具每次改动浮点上下文处理之后重跑。层次：库与验收。所挂条目：0.2「线程化运行时、熵与挂钟」的`casxi-build@d09ad4e:plans/krepi-target-scope.md:289`「浮点环境按线程的规则」（线程的浮点环境与继承，本版的内容）；0.7「原生 POSIX/GNU」（信号）与「glibc 与动态装载」（插件、glibc 的数学库），信号与插件前后的浮点环境是这两个条目在本版的内容。第 9 项挂在 0.4「并行作业，Python 与 Lean 首样例」（`casxi-build@d09ad4e:plans/krepi-target-scope.md:293`「不改变 worker 线程的浮点环境」），worker 的重置规则随本代码 0.2 的部分写定。线程条目补 IF-21 的落点是推荐默认（ADR-0052 决策 48 的 B2-33）。边界：寄存器的保存与恢复在 BP 的上下文组件与 KI；夹具由 kalyx 交付。Go 运行时若进 IF-21 的列举，原生 Go 端口所在的 0.8 多一栏。

**示例**

线程甲把舍入模式改成向零，再创建线程乙：按 POSIX，乙继承甲的环境，这由线程库在乙开始前设置；而 kalyx 的 worker 线程走另一条创建路径，一律重置为默认。负例一：一个插件在装载时打开了“下溢清零”，返回后没有恢复；规则是这类对象拒绝装载，插件回调返回后环境与调用前逐位相同。负例二：信号处理函数里改了舍入模式，返回后被打断的代码看到的仍是原来的环境（0.7）。负例三：glibc 的数学库提供了 `fma` 的软件实现，kalyx 的可复现路径却链接到了它；检查要拒绝。

**理论基础**

内核只管逐位保存与恢复，继承是 EL0 的事：`casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:48`「POSIX 要求的继承由 EL0 在创建时设置」。两块板的 A76 上 FPCR 的陷阱使能位不存在，浮点异常不会在 EL0 陷入（`krepi@ab35317:docs/domains/runtime-sdk/README.md:705`「Cortex-A76 of both boards bits 0 to 18 of FPCR are RES0」一句），所以 `feenableexcept` 一类接口只能如实报告不支持。连接定理（第 10 项）未被接受，在那之前`casxi-build@d09ad4e:plans/krepi-target-scope.md:117`「krepi 的浮点环境是 CAS 证明的可信项」；第 10 项维持未接受、1.0 之前不排连接定理（推荐默认，ADR-0052 决策 48 的 B4-12）。

**实际应用**

本项是 krepi 与 kalyx 之间的私有约定，没有可比的外部做法；相关的外部事实只有两条：C 标准规定新线程的浮点环境取创建者的当前环境（C11 的线程一节，未核对条文号）；glibc 的 `fenv` 与数学库在 AArch64 上直接读写 FPCR 与 FPSR，不经系统调用，移植时这部分用体系结构通用的代码，不需要系统适配（未核对）。

**接口与结果**

对 kalyx：每版的 IF-21 状态表与夹具的分列记录。对各库：`fenv.h` 的行为说明。涉及 IF-21 全部九项、DR33。交付物：按线程的规则说明与测试；夹具在 QEMU 与板上的运行记录；装载时拒绝改浮点模式的对象的检查；`fma` 与 `sqrt` 符号来源的链接检查在 glibc 配置下重做。kalyx `v0.3.0` 的放行表要加 `f64::mul_add` 与 `f64::sqrt`（研究对 kalyx 计划的整理），IF-21 第 5、6 项的符号来源检查要覆盖这两个入口。

**前置条件**

RT05（线程创建路径）；0.7 的 RT12（信号）、RT17（插件）。已定：九项的内容与落点（`casxi-build@d09ad4e:plans/krepi-target-scope.md:128`「之后每个改动浮点上下文的条目重跑」）。第 2 项读作“内核建立时”是已定的（ADR-0034 决策 1 写负责人已确认，0.1 状态页的 KD-80 登记“下一次计划变更写明措辞”），研究建议这次措辞改写随本轮的计划变更落实，即 RT-QB9（推荐默认：ADR-0052 决策 48 的 B1-27）：IF-21 第 2 项读作“内核建立时的初始状态”，措辞随本轮改写。还没有定的：第 10 项在 kalyx 0.3 门之后再议（归 kalyx 一侧，现在照推荐默认维持未接受）；Go 的标准库不在 IF-21 的列举里，研究的推荐是由 LG 域给出结论并补进四处列举或写明不适用，即 RT-QB10（0.2 实例化时问：目标全集 0.2 一节的 B-22）；kalyx 1.0 之前要协定 IF-21 的接口版本，研究写时 krepi 一侧没有落点，研究的推荐是在稳定契约 v1 的运行时面里写定、赶在 kalyx 1.0 实例化之前，即 RT-QB17（0.7 实例化时问：目标全集 0.7 一节的 B-23）；0.8 的门已写明“同 kalyx 协定的四个接口版本已写定”（负责人 2026-11-16 已定，ADR-0052 决策 48 的 B2-09），研究的推荐只是把 IF-21 那一个写进运行时面（RT23）。

**工程要点**

- “每个改动浮点上下文处理的条目重跑夹具”要落成一张清单：0.2 的线程切换、上调，0.3 的跨核迁移，0.7 的信号、`fork`（子进程取调用线程的上下文）、`dlopen`。清单放进各条目的判据，不靠记忆。
- 状态是每线程的；跨核迁移后逐位不变是 KP 与 KI 的义务，本域只跑夹具。
- 规模（研究推算）：1–2 个任务，3–6 个 PR（多数判据并在别的子功能的 PR 里）；代码目录页分列为 0.2 的 1 个任务、2–3 个 PR 与 0.7 的 0–1 个任务、1–3 个 PR。

**验证方法**

主机：`fma` 与 `sqrt` 符号来源的链接检查；对目标文件与共享库的扫描，拒绝装载时开启下溢清零的对象。QEMU 与 Pi 5：逐个舍入模式下经抢占、调用的保持，跨核迁移的那一遍在 0.3 的四核合并镜像上；线程继承与 worker 重置；夹具分列（两处的逐位结果要相同）。0.7：信号投递与返回前后的寄存器比对；插件回调前后的比对，Pi 5 与 CM5IO 都跑（ADR-0052 决策 9）。等级：A0–A1；保存恢复的汇编义务在 FV。

**版本落点**

- **0.2：线程的浮点环境与继承。** 按线程的规则、线程继承与 worker 重置、抢占与上调前后的保持与夹具重跑，作为「线程化运行时、熵与挂钟」在本版的内容；跨核迁移的那一遍在 0.3。
- **0.7：信号与插件前后的浮点环境。** 信号投递与返回前后、插件回调前后的逐位比对，glibc 数学库下的符号来源检查，作为「原生 POSIX/GNU」「glibc 与动态装载」在本版的内容。

依赖满足的最早时点：各项随其机制，线程部分随 0.2 的线程，信号与插件随 RT12、RT17。研究原来的建议是各项随其机制、照现行落点（现行 0.2 与现行 0.4）；0.2 的部分照阶段对照不变（ADR-0052 决策 22），信号与插件的部分随条目改到 0.7，理由是进程服务、`fork` 与 exec、信号与进程内 POSIX 状态属原生个性的地基，矩阵门（RT21、QE18）随语言生态在 0.8（负责人 2026-11-16 已定，ADR-0052 决策 1、22）。

**风险**

某条新路径（例如 0.7 的 `fork`）改了上下文处理却没有重跑夹具。缓解：上面的清单进判据。

### RT08 熵与挂钟在运行时一侧的接入

**功能描述**

熵服务与挂钟服务本身分别归 SL03 与 KS10；本子功能交付它们在库里的那一面：libc 的 `getentropy` 与取随机数的接口、Rust `std` 的随机源（哈希表的种子）与 `SystemTime`、`clock_gettime(CLOCK_REALTIME)`、启动向量里的 16 字节随机数（栈保护与指针保护要用），以及两种“取不到”的状态怎样报告：熵不足、时间未设定。KS10 里标准库一侧的接入同本代码是同一批，由本代码承接，KS10 留挂钟服务本身与三态、设置权限、时区数据的落点。层次：库。所挂条目：0.2「线程化运行时、熵与挂钟」的`casxi-build@d09ad4e:plans/krepi-target-scope.md:289`「接入 Rust std 与 libc」，是这个条目在本版的内容。边界：熵源、健康测试与条件化在 SL03；硬件时钟与设时权限在 KS10、PW；网络校时在 NW07（0.7）。

**示例**

Rust 程序建一个 `HashMap`：`std` 向熵服务要一次种子，之后在进程内扩展，不再每次调用服务。C 程序读挂钟：库从挂钟服务给的只读偏移页加上虚拟计数器算出时间，不发调用。负例一：熵服务的健康测试失败，`getentropy` 返回固定错误，`HashMap` 的创建终止进程而不是用常数种子（`casxi-build@d09ad4e:docs/architecture/runtime-integration.md:52`「随机来源不足时明确失败，不伪装可靠熵源」）。负例二：板上没有备用电池、时间从未设定，读挂钟得到明确的“未设定”状态；旧任务行的写法是`casxi-build@d09ad4e:plans/archive/system.md:434`「无备用电源时返回“未知”」。负例三：没有设时权限的进程调用 `clock_settime`，被拒。

**理论基础**

进程里需要随机数的地方比想象的早：栈保护的金丝雀、指针保护、哈希种子、`mkstemp` 的文件名，都在 `main` 之前或刚开始时用到。所以“种子随启动消息来，还是第一次用时向服务要”是启动约定的一部分。时间有两条轴：单调时间读虚拟计数器，不依赖任何服务；挂钟是单调时间加一个可变的偏移。POSIX 的 `CLOCK_REALTIME` 没有“未设定”这个值，库要选一种如实的表达。

**实际应用**

- Fuchsia 的做法是时钟在校时之前不启动，读它的程序可以查询“是否已启动”（NW 域的研究所引的 Fuchsia 文档，已核对）；这是“未设定是一个状态，不是一个假时间”的先例。
- Linux 的 `getrandom` 在熵池初始化之前阻塞；启动向量里的 16 字节随机数由内核提供（凭已有知识，未核对）。krepi 的内核没有熵，这 16 字节只能由创建者从熵服务取来放进启动消息。
- SL 域的研究对熵的推荐默认是“服务只发种子、进程内扩展”，见 SL-QA7（0.2 实例化时问：目标全集 0.2 一节的 Q-069），与上面的示例一致。

**接口与结果**

对各语言：统一的熵与挂钟来源（`casxi-build@d09ad4e:docs/architecture/standard-library-support.md:111`「挂钟及其不可用状态」）。涉及 CAP-07、CAP-22、IF-21（无）、DR33（无）。交付物：libc 与 `std` 的接入、启动消息里的随机数字段、两种不可用状态的错误约定与测试、“时间未设定”在 `time()`、`SystemTime::now()` 上的行为说明。kosmo 要的“时间未设定状态”接口写进 0.6「电源、热与生命周期设备」（推荐默认，ADR-0052 决策 48 的 B2-30），库一侧的表达由本代码给。

**前置条件**

SL03、KS10；RT02。已定：缺熵明确失败。还没有定的：熵输出方式与健康测试参数的负责人 ADR（研究写时无人承接），由 0.2 实例化的计划变更随 SL 域的 SL-QA7 提问（目标全集 0.2 一节的 Q-069），条目写明它在该条目实例化之前；“时间未设定”时库返回什么，研究的推荐是返回错误而不是 1970 年或构建时间，另给一个查询时间状态的接口（与 KS10、NW07 同题），即 RT-QB6（0.2 实例化时问：目标全集 0.2 一节的 B-11），由 0.2 实例化的计划变更随 B-11 确认。

**工程要点**

- 测试用的固定种子与运行时的随机源分开，默认镜像里没有“固定种子”的开关。
- `fork` 之后子进程要重新播种（0.7），否则父子产生相同的随机序列；这一条写给 RT14。
- 状态分类：进程内的扩展状态是每线程或每进程加锁；偏移页是只读共享。
- 规模（研究推算）：1–2 个任务，2–5 个 PR（服务本身不计，标准库一侧的接入从 KS10 计到这里）。

**验证方法**

主机：启动消息里随机数字段的编解码；“未设定”状态在 `time()`、`clock_gettime`、`SystemTime::now()` 上的换算单元测试。QEMU（virtio-rng、PL031）与 Pi 5（SoC 随机数发生器、固件时钟）：最小程序取随机数与时间；注入健康测试失败与“未设定”；未授权设时被拒。等级：A0–A1。

**版本落点**

- **0.2：全部。** libc 与 `std` 对熵与挂钟的接入、启动消息里的随机数字段、熵不足与时间未设定两种状态的错误约定与行为说明，作为「线程化运行时、熵与挂钟」在本版的内容。

依赖满足的最早时点：随两个服务（SL03、KS10），在 0.2。研究原来的建议同定稿一致：随两个服务在现行 0.2，并建议“时间未设定”的库行为随 0.2 一并写定（照阶段对照，ADR-0052 决策 22）；研究写的“与 NW07 同题”在定稿里分在两版，NW07 的网络校时随「网络与 TLS」在 0.7，库一侧的表达在 0.2 先定。

**风险**

程序把“未设定”的错误当成致命错误而起不来（例如启动时打时间戳的日志库）。缓解：行为说明里给出推荐的降级写法；首样例里覆盖。

### RT09 glibc 原生适配层与两套 C 库的并存

**功能描述**

把 glibc 2.42 移到 krepi 上：写一套 krepi 的系统适配层（glibc 源码树里与 Linux、Hurd 两套并列的第三套），让 glibc 的通用部分（标准 I/O、字符串、数学、locale、内存分配、名字解析的框架）原样编译，系统相关的每个函数落到原生调用或服务上。本子功能是适配层的主体与框架：构建配置与系统名、头文件的替换、桩函数的处置、`errno` 的取值、`posix_opt.h` 的选项声明、静态库的产出；线程、描述符与信号、文件语义各有子功能（RT10–RT12、RT18），都装在这个框架里。另含 newlib 与 glibc 的并存规则。层次：库。所挂条目：0.7「glibc 与动态装载」的`casxi-build@d09ad4e:plans/krepi-target-scope.md:333`「按冻结配置构建 glibc 的原生 sysdeps」与并存规则，是这个条目在本版的内容。边界：动态链接器在 RT17；矩阵在 RT21。

**示例**

`configure --host=<原生三元组>` 之后，`make` 产出 `libc.a` 与 `libm.a`；一个调用 `printf`、`malloc`、`qsort` 的静态程序在 QEMU 上运行。负例一：程序调用 `epoll_create`，编译就失败，因为头文件不存在。负例二：程序调用一个适配层保留为桩的函数（例如 `mount` 之外的某个未实现接口），链接时有警告，运行时返回 `ENOSYS`，有测试守着这个行为。负例三：把 newlib 的启动对象与 glibc 的库混着链接，被链接规则拒绝（旧任务行：`casxi-build@d09ad4e:plans/archive/system.md:213`「混合链接被拒绝的负例 2 条」）。

**理论基础**

glibc 的源码按“通用实现加系统适配”分层，适配层用目录搜索次序覆盖通用实现。ADR-0009 要的是一套真正的原生适配层，`casxi-build@d09ad4e:docs/decisions/0009-native-runtime-providers.md:18`「不是将现有 Linux syscall 实现直接重命名」。通用层里有不少函数只有“桩”实现，要逐个决定是原生实现、留桩并确定失败，还是在头文件里去掉。

**实际应用**

- **规模**（研究的生态与载体专题的实测）：Hurd 的一套适配层约 59,600 行，Linux 对一种体系结构约 55,350 行；krepi 要新写的与它们同一量级。旧树的静态审计给了要处置的面：适配层之外有 359 处带链接期警告的桩、128 个 Linux 内核接口头文件、58 个有通用对应物的头文件里 24 个要替换（研究的生态与载体专题；`casxi-build@d09ad4e:plans/krepi-target-scope.md:188`「58 个通用头文件中 24 个要替换」）；这些数没有经过一次真实构建。
- **先例只有 Hurd 活着**（研究的生态与载体专题）。Hurd 的移植在上游树内，Debian 的 Hurd 版在 2025 年 8 月覆盖约 72% 的 Debian 档案并有了 64 位版（i386 与 amd64）[R7]（已核对）；同年 7 月有一条缺陷记录写 glibc 2.41-11 在 Hurd 上因测试失败而构建失败，8 月随 2.42-1 关闭 [R7]（检索摘要）；Debian 的 glibc 打包按体系结构维护一张“预期失败”清单，Hurd 一栏常年有条目 [R7]（检索摘要）。含义有两层：忠实的原生移植能换来很宽的源码兼容；但即使在上游树内、有专人维护，发行版也是靠一张预期失败清单让测试过门的（清单在 Debian 的打包里，不在上游）。
- **上游的态度**：glibc 维基的“贡献新移植”一页，检索摘要只给出两条：`build-many-glibcs.py` 对新配置跑的编译部分测试必须完全干净；提交前要有版权转让（这一条可能已过时，未核实）[R18]（检索摘要；该页被反爬程序拦截，两次检索都没有读到原文）。Hurd 的 aarch64 移植：2024 年 3 月的第二版 glibc 补丁集只合入了“easy parts: patches 1-6 and 18”[R19]（已核对）；2024 年第二季度的 Hurd 新闻写 GCC 一侧的补丁已合入，“will make it easier to merge his AArch64 specific glibc patches”[R19]（已核对）；2025 年第四季度的新闻没有再提 AArch64，2026 年第二季度另一位开发者才发 RFC，把 GNU Mach 内核一侧的 AArch64 实现提交上去，仍没有 glibc 一侧的消息 [R19]（已核对）。连 Hurd 自己加一个体系结构都已超过两年仍未完成，krepi 的移植没有进上游的现实路径，按永久树外估（研究的生态与载体专题的复核意见）。
- **另一条路的参照**：mlibc 是为“好移植”而写的 C 库，每个系统一个适配目录，目标是与 glibc、musl 功能对等 [R4]（已核对）；Fuchsia 从 musl 分叉出自己的 C 库（检索摘要，见 [R2] 的 zircon/libc 一页），把文件 I/O 交给一个单独的库（`fdio`），C 库只做包装 [R2]（已核对）。这些是被 ADR-0009 排除的路线，这里只取一点：把“POSIX 语义到服务”的映射做成独立的库是有先例的，见 RT11 的 RT-QA13（0.7 实例化时问：目标全集 0.7 一节的 Q-095）。

**接口与结果**

对 C 与 C++ 程序、各语言平台：完整原生配置的 C 库。涉及 CAP-22、IF-21 第 5–7 项（数学库不提供 kalyx 可复现路径用的 `fma` 与 `sqrt` 符号）、IF-22、DR29、DR30。交付物：适配层源码与补丁集、构建配方、桩的处置表（每个桩：原生实现、确定失败或删除）、头文件替换表、`posix_opt.h`、并存规则一页与构建开关、glibc 自带测试的首批子集记录。

**前置条件**

RT03（系统名与 sysroot 配方）；0.2 的线程、futex、上调与「内存对象 v2」（其中文件后备对象与执行权在 0.4，ADR-0052 决策 37）；0.5 的文件服务（ST08）。已定：glibc 2.42 与固定提交（ADR-0034 决策 10）；`casxi-build@d09ad4e:plans/krepi-target-scope.md:188`「glibc 之前先交付 NPTL 需要的原生原语」。

- glibc 钉住 2.42 还是逐版跟，是 RT-QA4（已定：ADR-0052 决策 38、48 的 B1-12）：负责人 2026-11-16 已定（ADR-0052 决策 48 的 B1-12）基线版本钉在已定版本到 1.0，只移植安全修复，每年评估一次、由计划变更决定；代价是 2.42 没有 2024 年版标准的特性宏（2.43 起才有，ADR-0034 决策 8），这一版新增而 2.42 没有的接口在 1.0 之前一直存在，归缺口还是自写由冻结清单的生成规则说明（RT18）。研究比较的其余做法与 Linux 用户态一侧的取法见 RT24。
- 适配层是否经一个共用的 POSIX 适配库实现，见 RT11 的 RT-QA13。
- 是否在 0.2 做“只构建”探针，是 RT-QA12（已定：ADR-0052 决策 15、36）。研究比较的两种做法：(a) 不做，到原生 C 库那一版第一次接触 glibc，0.2 的入口带着证明冻结之后才发现缺口，横切改动代价高（研究对同类系统的比较）；(b) 做两个不作验收的探针：glibc 2.42 配空桩适配层编译到产出静态库为止（研究的生态与载体专题估 1 个任务），以及 newlib 上的最小信号层（KI 域的建议，见 RT12），RT09、RT10 的规模区间因此收窄，内核入口的缺口在 0.2 契约定型前暴露，多 1–2 个任务。研究的推荐是 (b)，理由是与 KI 域的 KI-QA7（已定：ADR-0052 决策 15、36）方向一致、不改任何条目的落点；把 glibc 静态剖面整体前移等于重开 ADR-0034 决策 13（OK-1，以及 glibc 与原生 POSIX 集中在原生 C 库那一版的安排），属已定事项，研究不列为候选。负责人已定的是这道题里同收口线有关的一半：内核入口在 0.8 的门收口，两项 Linux 装载属性前移到 0.8 并同版证明，最小探针不进门（负责人 2026-11-16 已定，ADR-0052 决策 15、36）；不验收的探针做不做、做哪几个，由 0.2 实例化的计划变更随 B-05 确认。
- newlib 停止扩展的条件由谁在何时确认：研究的推荐是写作“0.7 起 newlib 的接口清单只减不增，新的补名请求一律转 glibc 配置”，由 0.7「glibc 与动态装载」实例化时确认，即 RT-QB11（0.7 实例化时问：目标全集 0.7 一节的 B-23）。

**工程要点**

- 顺序：先让通用层编译通过（头文件与桩），再逐族实现；每一族对着 glibc 自带的测试目录推进。静态库先行，动态库随 RT17。
- 旧树估计消费者真正要原生实现的桩是 173 个（`casxi-build@d09ad4e:plans/archive/system.md:210`「从 173 个消费者要求原生实现的桩中冻结首批子集」），其余保持确定失败并有测试；这是“首批子集”的现成分母。
- `stat`、`statvfs`、rlimit 三处结构与 Linux 不同的地方逐项处理（DR30）；`errno` 的取值自定，不照抄 Linux 的数值而不带语义（旧树的处置）。
- 大型只读数据（`.olean`、扩展模块、字体）要经文件映射落到可回收的文件后备对象，`mmap` 的实现不能把文件读进匿名内存（研究的资源预算专题的要求：大型只读数据必须是映射）。
- 并存规则：newlib 留给最小静态剖面（系统服务、驱动、早期启动的程序），glibc 给应用与移植；一个进程里只有一套；选择由目标三元组决定，不靠宏。停止扩展的条件研究建议写成上面 RT-QB11 那一句。
- 用户态分配器的画像：研究的推荐是在 0.7 的 glibc 可用后做一次（旧树的分配器实验作参照），据此定 arena 与线程缓存的配置，之前用默认，即 RT-QB27（0.7 实例化时问：目标全集 0.7 一节的 B-23）。
- 内存压力信号（KM17，0.2）的客户：研究的推荐是 Python、Lean 等运行时作为内存压力信号的客户，libc 提供一个登记回调的薄接口，怎样响应由各运行时自己定，随 0.7 交付，即 RT-QB28（0.7 实例化时问：目标全集 0.7 一节的 B-23）；这是研究的资源预算专题的建议，复核输入把内存压力信号写在 0.2（`casxi-build@d09ad4e:plans/krepi-target-scope.md:392`「内存压力信号（0.2」）。
- 状态分类：分配器、标准流、locale 是每进程共享、库内加锁，锁要对信号安全（RT12）；`errno` 每线程。
- 规模（研究推算）：8–14 个任务，20–45 个 PR（研究的生态与载体专题估的原生 C 库一项是 10–18 个任务，含 NPTL；本文把 NPTL、描述符层、文件语义分出去之后的主体是这个区间）。每个 PR 的行数是假设，要在 0.1 阶段门的增量复查时按实际 PR 大小再核对（ADR-0052 决策 50）。“只构建”探针若做，另加约 1 个任务，没有计入。

**验证方法**

主机：对隔离 sysroot 的构建与 configure 探测；桩处置表与产物符号的机械比对。QEMU、Pi 5 与 CM5IO：glibc `make check` 里与本子功能对应的目录（字符串、标准 I/O、数学、分配）；并存规则的负例。多核：分配器与标准流在四核上的并发测试。等级：A0–A1。

**版本落点**

- **0.7：全部。** 适配层的主体与框架（构建配置、头文件替换、桩的处置、`errno`、`posix_opt.h`、静态库的产出）与两套 C 库的并存规则，作为「glibc 与动态装载」在本版的内容；研究建议它是本版里服务层之后的第二个检查点（glibc 静态剖面）。

依赖满足的最早时点：“只构建”探针最早在系统名定下之后即可做，不依赖内核；可运行的静态剖面要 0.2 的线程与上调、0.4 的文件后备对象与 0.5 的文件服务。研究原来的建议是照现行落点在现行 0.4，作为现行 0.4 内的第二个检查点（服务层之后）；定稿随「glibc 与动态装载」在 0.7，理由同 RT02：原生个性的地基（服务层、glibc 静态剖面、动态装载）与语言生态分成相邻两版，现行 0.4 一版换算后接近或超过一个 0.1（负责人 2026-11-16 已定，ADR-0052 决策 1、22）。0.7 之内怎样设检查点，是研究的 RT-QA1（已定：ADR-0052 决策 1、7、15、36）里留下的一部分，随 B-07 在 0.7 实例化时问（见“域内依赖与建议顺序”）。

**风险**

规模没有实测，是整个计划里风险最大的几项之一；树外维护要长期跟上游；预期失败清单失控。缓解：探针收窄区间；钉住版本（代价：2.42 没有 Issue 8 的特性宏，见上）；预期失败清单逐条带理由、由负责人批准、只减不增（负责人 2026-11-16 已定，ADR-0052 决策 16，见 RT21）。

### RT10 NPTL 的原生映射、取消与展开

**功能描述**

让 glibc 自带的线程库 NPTL 在 krepi 上工作：把它直接发出的 Linux 系统调用逐个换成原生原语；线程创建与退出、线程标识、join 的通知；互斥、条件变量、读写锁、信号量、屏障在 futex 上的实现；线程取消；与 C++ 展开库的接合；robust 与优先级继承互斥的处置；多线程进程里改变凭据的广播。层次：库。所挂条目：0.7「glibc 与动态装载」（“NPTL 与静态 TLS”），是这个条目在本版的内容。边界：0.2 的 pthread 子集在 RT05（建在 newlib 上，是另一套代码）；futex 的扩展操作与优先级继承的内核一侧在 KI04、KS05（各自 0.2 的部分定契约与策略，0.7 的部分落实原生 C 库一侧的回退与配置）；信号层在 RT12；时间与调度接口的本体由 KS11 承接；展开库本身的构建由 LG05 承接，本代码只管取消与展开库的接合。

**示例**

`pthread_create`：NPTL 分配栈与线程控制块，调用原生线程创建并交出入口；新线程把自己的标识写进控制块；`pthread_join` 等这个线程退出。Linux 上 NPTL 在控制块的一个字上做 futex 等待，由内核在线程不再使用它的栈之后把这个字清零并唤醒（`set_tid_address` 登记的地址，13 种调用之一）；库不能在线程自己的退出路径里清这个字，那时它还在用这块栈，join 的一方一旦先回收栈就会出错。krepi 上对应 KO02 的 join（等内核的退出记录），分离的线程则由库在查到退出记录之后才回收它的栈。负例一：`pthread_mutexattr_setprotocol` 选优先级继承，在内核没有对应入口时 `pthread_mutex_init` 返回 `ENOTSUP`，并且 `_POSIX_THREAD_PRIO_INHERIT` 要写成缺口。负例二：线程在 `read` 里阻塞时被 `pthread_cancel`，取消靠一个内部信号送达，线程从阻塞中出来、展开栈、运行清理函数。负例三：持有 robust 互斥的线程死了，等待者得到 `EOWNERDEAD`；没有内核的 robust 列表时走库内的回退路径。

**理论基础**

NPTL 是按 Linux 的内核接口写的。旧树数过 glibc 2.42 的线程库：15 个文件里 31 处直接的系统调用，涉及 13 种（`casxi-system@ec8305c:docs/glibc-linux-layer-dispositions.md:7`「lists the 31 call sites with the function or macro each lives in, and maps every one of the 13 system calls to a native primitive」）：`exit`、`futex` 与 `futex_time64`、`gettid`、`rt_sigprocmask`、`rt_tgsigqueueinfo`、`sched_getaffinity`、`sched_setaffinity`、`sched_setscheduler`、`sched_yield`、`set_robust_list`、`set_tid_address`、`tgkill`；线程创建本身不在这 13 种里，`casxi-system@ec8305c:docs/glibc-linux-layer-dispositions.md:22`「thread creation through clone3 lives in the Linux layer outside this inventory」。另有三处要原生提供的头文件：内核特性假设、可重启序列（要关掉）、内部保留信号（`casxi-system@ec8305c:docs/glibc-linux-layer-dispositions.md:85`「the port reserves the cancellation and credential-change control signals」）。旧树只作参考与搬运来源。

**实际应用**

- **NPTL 在非 Linux 上只有过一个先例。** glibc 的 Native Client 端口（2015 年 7 月随 2.22 的周期进入上游，2.23、2.24 的源码里可见）把 NPTL 的 futex 接到沙箱提供的等待与唤醒接口（`__nacl_irt_futex`）上，源码注释写“NaCl does not support the requeue operation”“There is no support yet for shared futexes nor for exact relative timeouts”[R6]（已核对源码页）；2.26 把这个端口删了，理由是 2.25 之前就已无人维护 [R6]（检索摘要，依据提交说明）。此后 2.34 把线程库并进 libc 本体 [R6]（检索摘要），NPTL 与 Linux 适配层贴得更紧。Hurd 用的是自己的线程库（研究的生态与载体专题的统计里 `htl` 约 11,000 行），不是 NPTL。所以 ADR-0009 的“真实 NPTL”是一条没有活先例的路；路线已定，这只影响估计与排序。
- **取消与展开。** glibc 的取消用一个内部信号把线程从阻塞调用里叫出来，再用展开器跑清理函数；它期望的是 GCC 的展开库，而 ADR-0009 选的是 LLVM 的展开库，两者的接合被 ADR 自己列为要真实审计的项（`casxi-build@d09ad4e:docs/decisions/0009-native-runtime-providers.md:30`「LLVM unwind 与 glibc cancellation 的集成」）。研究没有找到“glibc 配 LLVM 展开库做线程取消”的公开先例（未核对）。
- **凭据广播。** POSIX 要求 `setuid` 一族作用于整个进程，Linux 的内核只改一个线程，所以 NPTL 用另一个内部信号通知每个线程各改一次。krepi 的凭据若是进程服务里的记录（RT15），这套广播整个用不着，对应的调用点可以直接删。

**接口与结果**

对 C、C++、CPython、Lean 运行库：完整的 `pthread.h`。涉及 CAP-22、DR30、IF-21 第 2–4 项。交付物：13 种调用的原生映射（每种一个实现或确定的失败行为）、原生的线程创建路径、两个内部控制信号在上调类别里的分配、取消与展开的接合及其测试、robust 与优先级继承互斥的处置说明、glibc 线程测试目录的运行记录。

**前置条件**

RT09；KO02、KI03、KI06、KI07（都在 0.2），KI05（futex 作 wait set 源，0.3；`ppoll` 的原子性要用）；RT12（内部信号走同一条上调路径）。已定：键由内存决定，私有标志只是提示，满足 robust 回退所需的共享语义（ADR-0034 决策 4）。还没有定的：KD-58 的五项，由 KS-QA6（0.2 实例化时问：目标全集 0.2 一节的 Q-046）、KP-QA4（0.2 实例化时问：目标全集 0.2 一节的 Q-046）、KS-QA12（0.2 实例化时问：目标全集 0.2 一节的 B-05）与 KI-QA3（0.2 实例化时问：目标全集 0.2 一节的 Q-047）提问；本域只写后果：每一项要么有原生实现，要么在 `posix_opt.h` 与清单里写成缺口，两处一致。POSIX 实时调度策略的语义做到哪一步另是 0.7 一节的 Q-099。展开库的选择随本机工具链的负责人 ADR（LG）。

**工程要点**

- 旧树的映射表可以直接作起点，其中 robust 一项的处置是不注册内核列表、走库内回退（`casxi-system@ec8305c:docs/glibc-linux-layer-dispositions.md:105`「no native owner-death list」）。
- 两个内部信号要占上调的类别位。上调的位图每类一位、同类合并（ADR-0034 决策 5），取消与普通信号若共用一类，libc 要在入口里自己分辨；类别编号的分配要在 0.2 的上调契约里留位（KI 主）。
- 可重启序列（rseq）的头文件被线程库无条件包含，移植要提供一份把它关掉的版本（旧树的处置）；`clone3` 的调用点在 Linux 层，要整个替换成原生的线程创建。
- 状态分类：线程控制块每线程；线程栈缓存每进程共享；跨核没有额外设计，靠 0.3 交付的跨核 futex。
- 规模（研究推算）：3–5 个任务，8–16 个 PR。它是 RT09 里最该先做的一块：线程库不通，后面每一族的测试都跑不了。

**验证方法**

主机：对构建产物做符号与指令扫描，确认不再残留 Linux 的 `svc` 调用点、`clone3` 与 rseq 的引用；13 种调用的映射表与产物机械比对。QEMU（多个虚拟 CPU）、Pi 5 四核与 CM5IO：glibc 的 `nptl` 与 `sysdeps/pthread` 测试目录；分离线程反复创建与退出后栈与线程槽回到基线；取消点的测试（在阻塞的读、条件等待、join 上取消）；robust 互斥跨进程（共享对象上）；被拒的协议属性。等级：A0–A1。

**版本落点**

- **0.7：全部。** 13 种调用的原生映射、原生的线程创建路径、取消与展开的接合、robust 与优先级继承互斥的处置、内部控制信号在上调类别里的分配，作为「glibc 与动态装载」在本版的内容，排在 RT09 的框架之后、其余各族之前。

依赖满足的最早时点：0.2 的线程、futex 与上调都齐之后即可做原型（`ppoll` 要的 futex 源在 0.3）。研究原来的建议是照现行落点在现行 0.4，排在 RT09 的框架之后、其余各族之前；定稿随「glibc 与动态装载」在 0.7，次序照研究，理由同 RT02（负责人 2026-11-16 已定，ADR-0052 决策 1、22）。

**风险**

NPTL 对 Linux 的隐含依赖比数出来的 13 种多；取消与 LLVM 展开库接不上。缓解：先做“只构建”探针把隐含依赖逼出来（RT09）；取消的接合单列一个任务、尽早做。

### RT11 进程内 POSIX 状态：描述符表、路径与多路等待

**功能描述**

POSIX 程序眼里的“文件描述符”在 krepi 上是 libc 里的一张表：每一项是一个服务会话的 capability（文件、目录、管道、PTY、套接字）加上库状态。ADR-0034 决策 2 把偏移也写成库状态；但 POSIX 的偏移与文件状态标志属于“打开文件描述”，`fork` 之后父子共享，所以研究建议偏移与状态标志放在服务一侧的会话里、库只存 capability 与 `FD_CLOEXEC` 一类的描述符标志（与 ST 域的 ST08 一致）；负责人 2026-11-16 已定（ADR-0052 决策 48 的 B1-05）描述符的偏移（打开文件描述）放在文件服务的会话里。本子功能交付这张表与围绕它的一层：描述符号的分配与 `dup`、`close`、`fcntl`；路径到环境根目录句柄的解析与当前目录；读写在各类会话上的分发；管道与 FIFO 的提供方；`poll` 与 `select` 的库一侧；被信号打断与重启的规则在读写一族上的落实；标准流。层次：库，加一个 EL0 服务（管道）。所挂条目：0.7「原生 POSIX/GNU」与「glibc 与动态装载」，是这两个条目在本版的内容；管道的提供方研究写时现行条目没有写，是新增内容，研究建议写进「原生 POSIX/GNU」。边界：文件服务的协议在 ST08、ST09；就绪通知的协议在 KI16；套接字会话在 NW05；`fork` 与 exec 时整张表的交接在 RT14。原生层若提供本地套接字，提供方与 LX 域的 LX13 共用一份。

**示例**

`cat a.txt | grep x`：shell 向管道的提供方要一对端点，得到两个会话 capability，记进自己的描述符表；创建两个子进程时把各自要的端点交过去。`grep` 的 `read` 在管道空时登记“可读”的兴趣并在通知上等，`cat` 写入后服务置位，`grep` 醒来再读。负例一：`open("../../etc/passwd")` 试图走出环境的根，解析在根处被截住，返回不存在。负例二：文件服务重启，旧描述符上的操作返回明确错误，不挂起也不指向别的文件。负例三：`poll` 等一万个描述符，全部描述符共用一个通知（每个会话登记其中的一位，多个会话可以共用一位），库只占一个等待位置，醒来后逐个重问；每线程 4 个等待位置的上限不构成障碍（见下）。负例四：shell 对 `{ a; b; } > out` 先后 `fork` 两个子进程写同一个描述符；偏移若只在各进程的 libc 里，第二个子进程从父进程 `fork` 时的偏移写起，覆盖第一个的输出；偏移放在文件服务的会话里、父子持同一会话，结果才与 POSIX 一致。

**理论基础**

已定的规则是 PL-1：`casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:50`「描述符号由 libc 分配，不是内核标识」；路径`casxi-build@d09ad4e:docs/decisions/0035-krepi-storage-boot-device-trust.md:44`「路径从目录句柄解析」，不能经绝对路径、`..` 或符号链接逃出。就绪通知是电平式的“去看一眼”，先登记、后查询才不丢唤醒（KI16）。研究对本域义务的整理担心的“wait set 每线程只有 4 个位置”（`krepi@ab35317:docs/domains/ipc-waits/README.md:494`「Each thread has `WAIT_SET_SOURCES` = 4 positions」）由 KI16 的设计化解：所有描述符共用一个通知的位，`poll` 只占两个位置：一个通知，加一个作为 futex 源的信号代次字（`ppoll` 的原子性要用，futex 源由 KI05 在 0.3 加入）；期限是等待的参数，不占位置（wait set 的源只有通知、endpoint 与 futex 键三类）。POSIX 的“打开文件描述”另见上：2024 年版标准的 `fork` 一页写子进程的每个描述符“shall refer to the same open file description”，定义一章写偏移、文件状态与访问模式都是打开文件描述的属性 [R31]（已核对）。

**实际应用**

- **Hurd** 的描述符表同样在 libc 里，每项是一个到服务的端口；代价出现在 `fork`：每个描述符要几次 RPC 才能复制给子进程 [R3]（已核对）。
- **Fuchsia** 的 C 库把描述符交给 `fdio` 库，它`knows how to speak to those other Fuchsia services`并`provides a Posix-like layer for libc to expose` [R2]（已核对）；内核一次至多等 64 个对象，更多的要改用端口 [R20]（已核对）；它的 `poll` 怎样实现研究没有核对。
- **Cygwin** 的 `select` 给每类描述符起一个轮询线程，谁先就绪谁叫醒主线程 [R21]（已核对）；这是“没有统一就绪机制”的代价，KI16 的统一协议避开了它。
- **QNX** 的描述符是到资源管理器的连接，路径由进程管理器维护的路径名空间解析到负责它的管理器（未核对细节）。

**接口与结果**

对 glibc 的各族函数：描述符表的内部接口。对 Rust `std` 的完整原生配置：经 libc 共用同一张表。涉及 CAP-13（每会话标准流的 EOF、背压与输入取消，`casxi-build@d09ad4e:docs/architecture/runtime-integration.md:51`「后台等待不能占住 GUI」）、CAP-22、IF-22。交付物：描述符表与路径解析的实现、管道与 FIFO 的服务与协议、`poll` 与 `select`、读写一族的打断与重启表、标准流的行为说明、每类接口到 capability 或服务的映射表（给冻结清单用）。kosmo 的需求 47 要 Linux 兼容层为 Linux 程序提供 AF_UNIX 套接字：承接在 LX13，随「Linux 兼容」在 0.9；原生层是否提供由冻结清单任务定，提供时提供方随本代码在 0.7、同 LX13 共用；kosmo 0.8 开发兼容服务时就要用，所以本地套接字、描述符传递、memfd 与封存要排在 0.9 的前部（ADR-0052 决策 53）。

**前置条件**

RT09；ST08、ST09（文件服务与命名空间，0.5）；KI05（0.3）、KI16（就绪通知的协议说明在 0.5，原生 `poll` 与 `select` 在 0.7）；RT12（`EINTR` 的规则）；RT13（管道若放在进程服务里）。已定：五个 Linux 专有接口不提供，原生程序用 `poll`；偏移与状态标志在文件服务的会话里（负责人 2026-11-16 已定，ADR-0052 决策 48 的 B1-05）。还没有定的：

- 管道由谁提供：研究的推荐是放在环境的进程服务里，管道随环境生灭、占用记在环境的额度上，FIFO 的名字由文件服务解析到它，即 RT-QB12（0.7 实例化时问：目标全集 0.7 一节的 B-23），由 0.7 实例化的计划变更随 B-23 确认。
- 原生层是否提供本地套接字（AF_UNIX）与描述符传递：由 `krepi/0.1/F01/T07` 的清单定（`casxi-build@d09ad4e:plans/krepi-target-scope.md:389`「原生层是否提供 AF_UNIX 与描述符传递由冻结清单定」）。研究为这一题整理的证据与建议是 RT-QA11（不成题：转为对 0.1 未开工任务的评审意见，不入库），已另行转交，不写进本文；这里只记两点技术事实：这些接口在 POSIX 的分母里，不属于那五个 Linux 专有接口；兼容服务一侧反正要实现同样的机制（LX13）。
- glibc 适配层、Rust `std` 与兼容运行时是否共用一个 POSIX 适配库（与 LX 域共答），是 RT-QA13（0.7 实例化时问：目标全集 0.7 一节的 Q-095），由 0.7 实例化的计划变更提问，最晚在服务层的设计之前、即 0.7 实例化的最前。研究比较的三种做法：(a) 把“POSIX 语义到服务”的客户端逻辑（描述符表、路径解析、进程服务与 PTY 的协议客户端）做成一个不依赖 C 库的库，带 C 接口；glibc 的适配层是它上面的薄包装，Rust 的系统配置与兼容运行时直接用它；兼容运行时不链接原生 glibc。三处一份逻辑，两个个性真正互不依赖，glibc 适配层变薄；这个库要满足 C 库内部的苛刻要求（信号安全、`fork` 安全、不能反过来调 `malloc`）。(b) 兼容运行时不链接 glibc，但三处各写一份：各自最简单，三份逻辑要靠共用的协议一致性测试对齐。(c) 兼容运行时链接原生 glibc：兼容运行时最省事，Linux 个性从此依赖原生个性，研究的生态与载体专题里“服务层先行、两个个性各自起步”的排法不成立。研究的推荐是 (a)，把握中等，至少不取 (c)；理由是 Fuchsia 的 C 库把描述符 I/O 交给独立的库是同形的先例 [R2]，系统配置的 Rust 程序从 0.1 起就需要这份客户端逻辑。受影响的是 RT04、RT09、RT11、LX 与用户态工作区的布局。
- 每次读写一次 IPC 的开销是否可接受：没有实测，要在 0.1 阶段门的增量复查时再核对（ADR-0052 决策 50）。

**工程要点**

- 表是每进程共享的，多线程并发开关描述符要加锁；锁要对信号安全，`close` 与另一线程阻塞中的 `read` 的竞争要有确定结果。
- 打开文件描述放在服务一侧：文件服务的会话持偏移、追加与非阻塞等状态标志（ST08 已为此留位），`dup` 在库内让两个描述符指向同一会话，`fork`、exec 与描述符传递交给对方的是同一会话的 capability，不是新开的会话；库只存 capability 与 `FD_CLOEXEC`。代价是 `lseek` 也要一次往返（可以由会话的共享页优化）；好处是 `fork` 之后父子的偏移一致、`O_APPEND` 的原子追加由服务保证。管道、PTY、套接字没有偏移，但状态标志同理。
- 两段式的阻塞读：先登记兴趣、等通知、再取数据，这样被信号打断的只是对通知的等待，没有做到一半的操作（KI14 的要求）；所有会阻塞的会话类型都照这个形状写。
- 每类接口到 capability 的映射要成表：这是 ADR-0007 的`casxi-build@d09ad4e:docs/decisions/0007-userspace-standard-libraries.md:52`「兼容环境将进程、文件和网络语义映射到授权资源」落到实处的地方，冻结清单的判据现在没有写它。
- `/dev/null`、`/dev/tty`、`/dev/urandom` 这类脚本常用的设备名由 libc 或命名空间里的小提供方实现，清单要列出来（ST09 的标准布局）。
- 管道与就绪通知的服务一侧属服务层，可以先于 glibc 用 Rust 程序验收；库一侧随 glibc 静态剖面。
- 规模（研究推算）：3–5 个任务，8–15 个 PR。

**验证方法**

主机：路径解析与描述符表的状态机测试（含逃逸负例）。QEMU、Pi 5 与 CM5IO：管道、重定向、`dup2`、`poll` 的超时与打断、服务重启后的旧描述符、标准流的 EOF 与背压；矩阵里文件与 I/O 族的各行（矩阵过门在 0.8）。多核：两线程同时读写同一描述符。等级：A0–A1；管道服务 A1。

**版本落点**

- **0.7：全部。** 描述符表与路径解析、管道与 FIFO 的服务与协议、`poll` 与 `select` 的库一侧、读写一族的打断与重启、标准流，作为「原生 POSIX/GNU」「glibc 与动态装载」在本版的内容；管道与就绪通知的服务一侧研究建议属本版的第一个检查点（服务层），库一侧随静态剖面。

依赖满足的最早时点：文件服务在 0.5，glibc 在 0.7；管道与就绪协议不依赖 glibc（就绪通知的协议说明随 0.5 的文件服务写定，KI16），可以随服务层先做并用 Rust 程序验收。研究原来的建议是照现行落点在现行 0.4；定稿随「原生 POSIX/GNU」「glibc 与动态装载」在 0.7，理由是进程服务、`fork` 与 exec、信号与进程内 POSIX 状态属原生个性的地基，矩阵门（RT21、QE18）随语言生态在 0.8（负责人 2026-11-16 已定，ADR-0052 决策 1、22）。

**风险**

每次读写一次 IPC 在管道密集的 shell 脚本里太慢；三个消费者（glibc、`std`、兼容运行时）各写一份描述符逻辑而不一致。缓解：管道用共享缓冲作后手；共用适配库（RT-QA13）。

### RT12 POSIX 信号层

**功能描述**

POSIX 信号的全部语义在 libc 与进程服务里实现，内核只提供上调。本子功能交付 libc 的信号层：处置表、每线程掩码与挂起集合、`sigaction` 一族、上调入口（取出挂起信号、按掩码选择、把保存的上下文写成 `ucontext_t`、调用处理函数、`sigreturn`）、备用栈、实时信号的排队与附带值、`SA_RESTART`、`sigwait` 一族、故障类信号从用户故障上调的换算；以及进程服务一侧的跨进程发送、权限检查与 `SIGCHLD`。层次：库与 EL0 服务。所挂条目：0.7「原生 POSIX/GNU」的`casxi-build@d09ad4e:plans/krepi-target-scope.md:334`「按 `krepi/0.1/F01/T07` 的冻结清单交付进程、线程与信号语义」，是这个条目在本版的内容。边界：上调机制与“语义落在哪里”的对照表在 KI14；停止与继续的内核支撑是 KI 域的 KI-QA9（0.2 实例化时问：目标全集 0.2 一节的 B-05）；Linux 信号帧在 LX 域的 LX06。

**示例**

终端上按下 ^C：PTY 服务把它变成对前台进程组的 `SIGINT`，经进程服务向组里每个进程登记的接收线程请求一次信号类的上调；libc 的入口发现 `SIGINT` 的处置是默认，按默认动作结束进程。若装了处理函数，入口把上下文写到线程栈或备用栈上，调用它；返回时做带上下文的上调返回。负例一：信号在 libc 持有分配器锁时到来，入口发现“推迟”标志已置，只记挂起，等解锁时再处理。负例二：`SIGKILL` 不经上调，由进程服务直接强杀。负例三：处理函数里再来信号，嵌套超过上调槽数会终止进程（`casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:83`「嵌套超过槽数时进程终止为 Faulted」），所以入口在运行处理函数期间按 POSIX 的规则屏蔽，并把嵌套深度控制在槽数之内。

**理论基础**

处置按进程、掩码按线程；标准信号不排队，实时信号排队并带值。内核的上调位图每类一位、同类合并（`casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:81`「每类一位，同类的重复请求合并」），所以“来了哪个信号、几次、带什么值”要由进程服务与 libc 之间的一条有界队列承载，上调只是“去取”的通知。`pselect` 一类接口要求“放开掩码”与“开始等待”原子完成，做法是 libc 维护一个每线程的信号代次字并把它作为等待的 futex 源（KI16）。

**实际应用**

- **Hurd** 是“信号在 libc 里”的长期先例：发信号是给目标进程发一条 `msg_sig_post` 消息，目标进程里的一个信号线程收到后“set up signal handler contexts in other threads”[R22]（已核对镜像页）；它还要中止那些线程正在进行的远程调用（未核对：该页没有写，`hurdsig.c` 没有读）。它的问题清单里长期有“select 与信号”一类条目 [R3]（检索摘要）。教训是：被打断的远程调用怎样收场是这条路上最难的一处，要先定规则（KI14 的两种办法）。
- **Redox** 2024–2025 年把信号搬到用户态，设计里有每线程的“暂时禁止信号”标志与每进程的挂起集合，`SIGTSTP` 一类有特例 [R5]（检索摘要）；它早年卡在系统调用不可中断上（研究对同类系统的比较）。
- **Cygwin** 在每个进程里起一个辅助线程收信号 [R21]（已核对）。**Fuchsia** 原生没有信号，文档写内核`provides no way to directly implement them` [R2]（已核对），要信号的软件只能走 Linux 兼容环境。**QNX** 把信号留在内核。
- krepi 的设计（上调直接进目标线程，不需要辅助线程）比 Hurd 与 Cygwin 少一次线程间的转手，但多了“槽数有界”这个约束。

**接口与结果**

对 C 程序、bash（作业控制与陷阱）、CPython（`signal` 模块）、Go 端口（异步抢占经上调，不经 POSIX 信号）：`signal.h` 的全部接口。涉及 CAP-22、IF-21 第 3、8 项（信号投递与返回前后浮点状态不变，夹具重跑）、IF-22。交付物：信号层、进程服务的发送与排队协议、默认动作表、打断与重启表在各阻塞调用上的落实、glibc 信号测试目录的运行记录。

**前置条件**

RT09、RT10（内部信号）、RT13；KI06、KI07（0.2）、KI14（0.7）。已定：ADR-0034 决策 2、5。还没有定的：推迟投递的手段与槽数，KI 域的 KI-QA5（0.2 实例化时问：目标全集 0.2 一节的 Q-072），本域需要它；停止与继续（`SIGSTOP`、`SIGTSTP`、`SIGCONT` 怎样让整个进程停住，shell 的作业控制要用），KI-QA9 随 B-05 在 0.2 实例化时确认，要不要内核的“挂起进程全部线程”的操作另是 0.7 一节的 Q-101，它会新增内核入口，最晚在 0.8 实例化之前问（负责人 2026-11-16 已定，ADR-0052 决策 48 的 B3-01）；已交付的服务调用被信号打断后怎样收场，KI 域的研究写了一条对 ADR-0034 决策 5 的意见（见 [KI 域文档](ki-ipc-waits-threads.md) 的 KI07、KI14），随推荐默认组 B-09 在 0.2 实例化时请负责人过目，它决定 libc 与每个服务协议的写法；POSIX 信号语义的设计文档由本子功能的第一个任务产出（ADR-0034 明说它不在那份 ADR 里）。

**工程要点**

- 信号层的状态：处置表每进程共享；掩码、挂起集合、备用栈、推迟标志每线程。进程定向的信号交给哪个线程由 libc 选；多核下选中的线程在别的核上运行时，靠 0.3 交付的跨核上调。
- 从处理函数里 `siglongjmp` 出去要把占着的上调槽释放掉，否则槽会漏光（KI14 的推断）；这一条要有专门的测试。
- 故障类信号要能区分“地址未映射”与“无权限”，`siginfo` 的代码才填得对；依赖 KI06 的故障原因类别。
- `fork` 之后子进程的挂起集合清空、处置继承；exec 之后被捕获的信号恢复默认。
- 规模（研究推算）：2–4 个任务，6–12 个 PR（KI 一侧的 2–3 个任务不计）。

**验证方法**

主机：信号层状态机对照模型（掩码、挂起、排队、重启）。QEMU、Pi 5 与 CM5IO：glibc 的信号测试；每个阻塞调用带与不带 `SA_RESTART` 被打断；备用栈；实时信号的排队上限；浮点与向量寄存器经投递与返回逐位不变并重跑夹具；多核下进程定向信号的投递。等级：A0–A1。

**版本落点**

- **0.7：全部。** libc 的信号层与进程服务一侧的发送、排队与权限检查，作为「原生 POSIX/GNU」在本版的内容，排在进程服务之后、shell 之前。

依赖满足的最早时点：机制在 0.2 就齐（KI06、KI07），信号所需的上调支撑与对照表随 KI14 在 0.7；完整语义排在进程服务之后、shell 之前。研究原来的建议是照现行落点在现行 0.4，并赞同 KI 域在 0.2 做一个最小信号层的探针，这一探针属 RT-QA12（已定：ADR-0052 决策 15、36）里由 0.2 实例化的计划变更随 B-05 确认的那一部分（见 RT09）；定稿随「原生 POSIX/GNU」在 0.7，理由同 RT11（负责人 2026-11-16 已定，ADR-0052 决策 1、22）。

**风险**

信号要求到 0.7 才集中暴露，而上调入口在 0.2 已带证明（研究对同类系统的比较）；停止与继续没有设计。缓解：两个待定问题在实例化 0.2 的线程条目时回答（KI-QA5、KI-QA9），停止与继续的内核操作在 0.7 问（Q-101）；探针。

### RT13 环境进程服务

**功能描述**

每个 POSIX 环境一个的 EL0 服务，它是环境里全部进程的内核所有者，记着 POSIX 眼里的进程关系：pid 的分配、父子关系、进程组与会话、退出状态与僵尸记录、孤儿的收养、`wait` 一族、跨进程的 `kill` 与权限检查、`SIGCHLD`、控制终端与前后台进程组的登记。本子功能交付这个服务的协议、实现与生命周期（由进程管理器随环境创建，随 Job 取消或 shell 会话结束销毁）。层次：EL0 服务，普通服务。所挂条目：0.7「原生 POSIX/GNU」的`casxi-build@d09ad4e:plans/krepi-target-scope.md:334`「进程、进程组与会话经环境进程服务」，是这个条目在本版的内容。边界：创建进程的三条路径在 RT14；凭据、rlimit 与自省在 RT15；进程管理器在 AP01；内核一侧的所有者与连带终止在 KO18。属服务层：原生程序与 Linux 兼容环境里的进程用同一个服务；归属见域概览的“与相邻域的边界”。

**示例**

shell 运行 `sleep 100 &` 再 `wait`：服务创建子进程、记下 pid 与父子关系；子进程退出时服务读出退出原因、立刻回收内核对象，留一条僵尸记录并给父进程发 `SIGCHLD`；`wait` 取走记录。负例一：父进程先退出，子进程在记录里改由环境的收养者收养，内核所有者不变。负例二：`waitid` 带 `WNOWAIT`，`casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:45`「`waitid` 带 `WNOWAIT` 时服务只读不删」。负例三：承载这个环境的 Job 被取消，root 或 Job 服务销毁进程服务，环境里的进程全部连带终止；别的环境不受影响。

**理论基础**

把进程关系放在服务里，内核就不需要全局 pid、进程组与僵尸占槽（ADR-0034 决策 1）；代价是`casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:175`「各多一次进程服务往返」，并且服务是环境的单点。次序规则很简单：`casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:47`「在服务中按收到请求的先后处理」。

**实际应用**

- **QNX** 的进程管理器与微内核在同一个进程里，文档写它的第一项职责是`to dynamically create new processes` [R23]（已核对）；pid、进程组与会话都由它管，全系统一个（这半句未核对）。krepi 的不同在于每环境一个、彼此看不见。
- **Hurd** 有一个全系统的进程服务（proc），负责 pid、进程组、会话与 `wait`；信号的发送权限也经它（未核对细节）。
- **Redox** 2024–2025 年的项目把进程管理也搬到用户态 [R5]（检索摘要）；到 FOSDEM 2025 时进程级的信号仍只能由内核发，用户态的进程管理器列在余下的工作里 [R5]（检索摘要）。**Fuchsia** 没有 POSIX 的进程关系，只有内核的作业树。
- 研究的生态与载体专题把它估为 4–6 个任务（含 RT14、RT15 的一部分）。

**接口与结果**

对 libc 与兼容运行时：进程服务协议（`fork`、`spawn`、`exec`、`wait`、`kill`、`setpgid`、`setsid`、取 pid 一族）。对 PTY 服务：前台进程组的查询与变更通知。对 Job 服务与 root：环境的创建与销毁。涉及 CAP-22、IF-22、IF-11（环境作为 Job 的一部分被取消）。交付物：协议说明、服务实现（纯核心是进程表状态机）、需求与契约（A1）、往返成本的实测（ADR-0034 写明由本条目实测）。进程表的数据也给 LX 域的 LX11（`/proc` 一类伪文件）用。

**前置条件**

KO18（所有者、连带终止、回收前可读的退出原因，0.7）；AP01（进程管理器的创建接口，0.2 的清单扩展与名册）；AP18（服务协议的线格式与版本协商，0.2）；0.2 的多线程与上调。「原生 POSIX/GNU」的前提写它依赖 0.2 的线程与 0.4 的地址空间复制（推荐默认，ADR-0052 决策 48 的 B2-32）。已定：PM-1 的全部条文。还没有定的：环境的收养者是进程服务自己还是环境的首进程；pid 的范围与复用规则；`kill(-1)` 这类“发给所有进程”在环境内怎样读。研究对后两件的推荐是 `kill(-1)` 一类“所有进程”读作本环境的全部进程，pid 在环境内递增分配、延迟复用，即 RT-QB13（0.7 实例化时问：目标全集 0.7 一节的 B-23），由 0.7 实例化的计划变更随 B-23 确认。

**工程要点**

- 服务按“纯核心加外壳”写：进程表、进程组与会话是一个不依赖 IPC 的状态机，可以在主机上用模型测试穷举小规模的交错；外壳处理 IPC 与内核对象。研究的推荐是进程表与 PTY 的行规程都这样写、纯核心在主机上做有界穷举测试、不升 A2，即 RT-QB29（0.7 实例化时问：目标全集 0.7 一节的 B-23）。
- 状态是每环境的，服务单线程串行处理请求即可满足次序规则；客户在多个核上并发调用不需要服务多线程。这同“用户态服务默认写成单线程事件循环”一致（推荐默认，ADR-0052 决策 48 的 B4-11）。
- 资源记账：环境里所有进程的额度从服务的余量里划出（ADR-0034 决策 1），所以“一个环境最多用多少内存与线程”就是创建服务时给它的额度；僵尸不占内核槽，但记录数要有上限，防止不 `wait` 的父进程耗尽服务的内存。
- 服务故障等于环境里的进程全灭；它不在可信基里，但对 shell 用户来说是关键组件，值得做 A1 之上的有界穷举。
- 规模（研究推算）：3–5 个任务，8–14 个 PR。

**验证方法**

主机：进程表状态机的模型测试（收养、僵尸、进程组与会话的边界、次序）。QEMU、Pi 5 与 CM5IO：创建、等待、杀死各 100 次后资源回到基线（旧任务行`casxi-build@d09ad4e:plans/archive/system.md:287`「fork/posix_spawn→exec→wait 重复 100 次后回到基线」）；Job 取消时环境的清理；往返成本。服务层不依赖 glibc，先用 Rust 程序作客户端验收；研究的整理还建议另用一个静态 Linux 程序作第二种客户端，那一种要等 0.8 的 LX01。0.7 的门里有进程服务的契约测试一项（ADR-0052 决策 4）。等级：A1。

**版本落点**

- **0.7：全部。** 进程服务的协议、实现与生命周期（pid、父子关系、进程组与会话、僵尸记录与收养、`wait` 与 `kill`、控制终端的登记），作为「原生 POSIX/GNU」在本版的内容；研究建议它属本版的第一个检查点（服务层，目标全集给的建议检查点是 `v0.7.0-dev.1`「服务层与 QEMU 网络」）。

依赖满足的最早时点：不依赖 glibc，0.2 的机制齐备后就能用 Rust 程序验收 `spawn`、`wait` 与 `kill`；`fork` 一支等 0.4 的地址空间复制（KM07），内核一侧的所有者与连带终止在 0.7（KO18）。研究原来的建议是照现行落点在现行 0.4，并作为现行 0.4 的第一个检查点（服务层）；定稿随「原生 POSIX/GNU」在 0.7，理由是进程服务、`fork` 与 exec、信号与进程内 POSIX 状态属原生个性的地基，矩阵门（RT21、QE18）随语言生态在 0.8（负责人 2026-11-16 已定，ADR-0052 决策 1、22）。服务层是否作为 0.7 的第一个检查点先行，是研究的 RT-QA1（已定：ADR-0052 决策 1、7、15、36）里留到 0.7 的一部分，随 B-07 在 0.7 实例化时问。

**风险**

协议在 glibc 接上之后才发现缺操作；服务成为 shell 脚本的性能瓶颈。缓解：协议设计时对着 glibc 适配层与 bash 的需求清单审一遍；往返成本早测。

### RT14 fork、posix_spawn 与 exec

**功能描述**

创建进程的三条路径在服务与库两侧的实现。`fork`：libc 向进程服务发请求，服务创建子进程、请内核复制调用者的地址空间、把调用线程的上下文写成子进程唯一线程的上下文；库在 `fork` 前后跑 `atfork` 处理函数、处理自己的锁、把描述符表交给子进程。`posix_spawn`：服务直接创建并装载新映像，不复制地址空间，文件动作按加入的次序作用于交给子进程的描述符集合。exec：新映像由 EL0 装载器装载，服务新建一个进程承载它、沿用原 pid、销毁旧进程（ADR-0034 决策 1 写的是服务“可以”这样做，研究取这一做法）。另含 `vfork` 与 `_Fork`（2024 年版标准新增）。spawn 的服务一侧要能承接 Linux 共享内存形态的 `clone`（兼容运行时用）。层次：EL0 服务与库。所挂条目：0.7「原生 POSIX/GNU」，是这个条目在本版的内容；条目只做 POSIX 层。边界：地址空间复制的内核入口在 KM07；子进程线程上下文的写入入口随地址空间复制登记在「内存对象 v2」之下，是它在 0.4 的余部，入口与证明同版（负责人 2026-11-16 已定，ADR-0052 决策 48 的 B1-06）；描述符交付方式的内核一侧在 KO18、KO08；装载在 RT16。

**示例**

bash 执行外部命令：`fork` 出子进程，子进程里重定向描述符、`execve`。在 krepi 上这是三次服务往返加一次地址空间复制加一次装载；同一件事用 `posix_spawn` 只要一次创建加一次装载。负例一：多线程进程调用 `fork`，子进程只有调用线程，别的线程持有的库内锁在子进程里永远不会释放；libc 要在 `fork` 时拿住自己的全部内部锁（glibc 已有这套做法）。负例二：exec 的目标文件没有执行权来源（不在只读系统映像里，进程也不持可执行内存 capability），装载被拒，`execve` 返回错误，原进程继续。负例三：`fork` 时环境的提交额度不够容纳写时复制的最坏情形，按所选的记账规则返回 `ENOMEM` 或允许超额，见前置条件的 RT-QA9（0.2 实例化时问：目标全集 0.2 一节的 Q-049）。

**理论基础**

ADR-0034 已定三条路径都要有，并否了“只提供 spawn”。`fork` 的难点不在复制内存，而在“库里的每一种状态在子进程里是什么”：一篇 2019 年的论文数出当时的标准为此列了 25 条特例 [R1]（已核对）。exec 不需要内核在原进程里重建地址空间（`casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:44`「内核不需要在原进程中重建地址空间的操作」）。

**实际应用**

- **代价的测量** [R1]（已核对，读图取值；测量平台是 Ubuntu 16.04.3 与一颗 Intel i7-6850K，数值只说明趋势，不能直接搬到 krepi）：Linux 上 `posix_spawn` 约 0.5 ms，与父进程大小无关；`fork` 加 exec 随父进程大小线性增长，父进程 256 MiB 时在两种内存布局下约 7 ms 与 24 ms。同一篇文章写 fork 鼓励内存超额提交，并回顾 K42：`Had we special-cased K42's fork to single-threaded processes (e.g., shells), we could have avoided burdening core objects with its complexity.`
- **Hurd**：`fork` 在 libc 里实现，文档自述笨重，描述符要逐个经 RPC 复制，建议调用方把 `fork` 加 exec 改成 `posix_spawn` [R3]（已核对）。
- **QNX**：文档建议只在单线程进程里调用 `fork`，创建新程序用 `posix_spawn`，它`combine both operations with far greater efficiency` [R23]（已核对）。
- **Cygwin**：在没有 `fork` 的系统上模拟，文档写`fork will almost certainly always be inefficient`、`occasional fork failures are inevitable`，把编译驱动改用 spawn 后快了两到三成 [R21]（已核对）。**Genode** 的 C 库在 2019 年加了 `fork` 与 `execve`，起初不支持管道与信号 [R24]（已核对）。**Fuchsia** 不提供 `fork` 与 exec [R2]（已核对）。
- 含义：`fork` 必须有（bash、GNU 工具与大量上游测试都用），但要让常见路径不走它：glibc 的 `posix_spawn`、`system`、`popen` 都应直接走进程服务的 spawn，不在库里用 `fork` 加 exec 模拟。

**接口与结果**

对 C 程序、bash、CPython 的 `subprocess`、Lake 的子进程：三条路径。涉及 CAP-13（子进程）、CAP-22、IF-21 第 2、3 项（`fork` 的子进程取调用线程的浮点状态）、IF-22。交付物：服务一侧的三个操作、库一侧的 `fork` 前后处理与描述符交接、`posix_spawn` 的文件动作与属性、exec 的替换流程、往返与复制成本的实测。

**前置条件**

RT13；KM06、KM07（写时复制与地址空间复制；研究写时在 0.2，负责人 2026-11-16 已定由 0.2 改到 0.4，ADR-0052 决策 37，在 0.4 交付而本代码在 0.7 才是它的消费者）；KO18（0.7）、KO08（0.2 复核转授的两种情形，0.7 定一次调用带几个 capability）；RT16；RT11。「原生 POSIX/GNU」的前提写它依赖 0.2 的线程与 0.4 的地址空间复制（推荐默认，ADR-0052 决策 48 的 B2-32）。已定的只有兼容一侧的 `vfork` 按 `fork` 实现（ADR-0034 决策 3）。还没有定的：

- 原生一侧的写法：研究的推荐是原生的 `vfork` 按 `fork` 实现，glibc 的 `posix_spawn`、`system`、`popen` 直接走进程服务的 spawn、不在库里用 `fork` 加 exec 模拟，即 RT-QB14（0.7 实例化时问：目标全集 0.7 一节的 B-23），由 0.7 实例化的计划变更随 B-23 确认。研究的意见（问题清单没有单列）：在条目里把 `fork` 的成本测量（不同父进程大小下的 `fork` 与 spawn）列为判据；由 0.7 实例化的计划变更决定要不要提问。
- 描述符表怎样交给子进程（播种至多 4 项，其余启动后逐个接收，量随描述符数线性增长），是 KO 域的 KO-QA4（0.2 实例化时问：目标全集 0.2 一节的 B-05）；放不放宽是 0.7 一节的 Q-102。
- `fork` 的提交记账，是 RT-QA9，与 KM 域的 KM-QA1（0.2 实例化时问：目标全集 0.2 一节的 Q-049）合答，由 0.2 实例化的计划变更提问。研究比较的两种做法：(a) 环境的硬上限之内按访问提交：`fork` 不预留写时复制的最坏情形，环境用满时写入的一方得到故障或被终止；大进程 `fork` 加 exec 不会无故失败，环境内存在“写时才失败”。(b) 严格预留：`fork` 时按可写私有页数预留，不足即 `ENOMEM`；没有写时失败，CPython、Lean 这类大进程的 `fork` 常会失败，逼着所有调用方改用 spawn。研究的推荐是 (a)，同时让库里的常见路径不走 `fork`（RT-QB14）；理由是与研究的资源预算专题的推荐一致（全机不超额、环境设硬上限、环境内按访问提交）。受影响的是 RT14、KM07、KM15。

**工程要点**

- `fork` 的子进程要重建一批每进程状态：线程表只剩一个线程、上调区重新登记、futex 的私有键全部换新（父子互不唤醒，已定）、随机源重新播种（RT08）。描述符在 `fork` 时全部继承，子进程拿到的是与父进程同一会话（同一打开文件描述）的 capability，不是复制出的新会话（RT11，负责人 2026-11-16 已定，ADR-0052 决策 48 的 B1-05）；close-on-exec 的标志到 exec 时才起作用。所以要的是“把一个会话的 capability 再交给另一个进程”（KO08 的转授），而不是每类会话各支持一次复制。
- exec 之后 pid 不变而内核进程换了，等着这个 pid 的 `wait` 与向它发的信号都经服务转到新进程；exec 进行中到达的信号要有确定归宿。
- 多核：`fork` 时别的线程还在别的核上跑，地址空间复制要对它们的并发写入给出一致的快照（KM07 的“对外原子”）。
- 规模（研究推算）：2–4 个任务，5–12 个 PR（内核一侧在 KM、KO）。

**验证方法**

主机：`fork` 后每进程状态重建清单与 `atfork` 次序的单元测试；`posix_spawn` 文件动作次序对照模型。QEMU、Pi 5 与 CM5IO：三条路径各自的正例；多线程进程 `fork` 后子进程 `malloc`；父子先后写同一描述符的偏移一致（RT11 的负例四）；exec 被拒的负例；`fork`、exec、`wait` 重复 100 次回到基线；`fork` 后父子的浮点环境、信号状态与描述符；成本测量（不同父进程大小下的 `fork` 与 spawn）。等级：A0–A1；地址空间复制与子进程线程上下文写入的入口证明在 0.4 同版，由 0.3「证明：上下文、用户拷贝与私有 VM」在 0.4 的余部承接（KM21 在 0.4 的部分〔表外〕；设计定，随 ADR-0052 审阅，决策 29），本域的证明对象清单在 RT25。

**版本落点**

- **0.7：全部。** 服务与库两侧的 `fork`、`posix_spawn` 与 exec（含 `vfork` 与 `_Fork`、描述符交接、成本实测），作为「原生 POSIX/GNU」在本版的内容；研究建议 spawn 与 exec 随服务层、`fork` 随 glibc 静态剖面。

依赖满足的最早时点：spawn 与 exec 在 RT13、RT16 之后即可；`fork` 等 0.4 的地址空间复制（KM07）与 0.7 的 KO18。研究原来的建议是照现行落点在现行 0.4；定稿随「原生 POSIX/GNU」在 0.7，理由同 RT13（负责人 2026-11-16 已定，ADR-0052 决策 1、22）。研究写时 `fork` 的内核一侧在现行 0.2，定稿在 0.4（决策 37），仍早于本代码。

**风险**

`fork` 在大进程（CPython、Lean）里慢或因记账失败；描述符交接成为瓶颈。缓解：常见路径走 spawn；成本早测并据此回答 KO-QA4。

### RT15 用户身份、资源限制与进程自省

**功能描述**

三件研究写时的材料几乎没有写、而 POSIX 基线又绕不开的事。其一，**用户与权限模型**：`getuid` 一族返回什么，`setuid` 一族怎样处理，文件的属主与权限位由谁检查。其二，**资源限制**：`getrlimit` 与 `setrlimit` 的每一项对应到内核配额、进程服务的额度还是只是记录。其三，**进程自省**：环境里有哪些进程、各自的状态与资源用量怎样查（`ps` 一类工具、作业控制、kosmo 的任务管理界面都要），调试接口进不进范围。层次：EL0 服务与库。所挂条目：0.7「原生 POSIX/GNU」，是这个条目在本版的内容；研究写时它标“新增”，研究建议挂这个条目，用户模型的结论要早到可写文件系统定格式之前（ST11，0.6）。边界：文件权限位的存储与检查在 ST13；内核配额在 KO14、KO17；调试器在 LG（LG22）；`/proc` 一类伪文件在 LX11，它的进程数据来自本代码的查询。

**示例**

`id` 输出一个固定的普通用户；`chmod 000 f` 之后 `cat f` 失败，因为文件服务按属主类的权限位检查而调用者不是超级用户；`setuid(0)` 返回 `EPERM`。`ulimit -n` 显示描述符数的上限，它是 libc 表的大小；`ulimit -v` 对应进程的提交页上限，只能调低。`ps` 向进程服务要环境内的进程列表。负例一：一个进程试图查看别的环境的进程，查不到，因为 pid 只在环境内有意义。负例二：`setrlimit` 想把上限调高到超过创建时得到的额度，被拒。负例三：`ptrace` 不提供，头文件里没有。

**理论基础**

这台设备是单用户的，真正的权限边界是 capability 与环境，不是 uid。但 POSIX 程序会读 uid、看权限位、按“是不是 root”改变行为。可选的模型有三种：环境内只有一个固定的非特权用户；环境内只有 root；在进程服务里完整模拟多用户。已定的只有一句：`casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:41`「pid、父子关系、退出状态与 rlimit 也是进程服务中的记录」。

**实际应用**

- **Fuchsia** 原生没有用户的概念，Go 在它上面的移植让 `getuid` 一类调用返回 0；它的 Linux 兼容层另有一套完整的凭据模型 [R25]（检索摘要）。
- **Haiku** 实现了 POSIX 的权限模型，但实际是单用户系统，默认一切以 root 运行 [R25]（检索摘要）。以 root 运行的代价是不少工具会改变行为或拒绝运行，测试套件里“非特权用户才测”的用例跑不到。
- **Linux 的自省**靠 `/proc`；`ps`、`top` 都读它。SH-1 的七个包里没有 `ps`，但 coreutils 的 `kill`、`nice`、`nproc`、`uptime`、`who` 与 bash 的 `jobs`、`ulimit` 都碰到本子功能（RT20 的处置表）。
- **调试**：Linux 的 `ptrace` 让一个进程读写另一个进程的内存与寄存器；在 capability 系统里对应的是“持有目标进程的控制权利”，Fuchsia 的调试器就经句柄做这件事（未核对）。

**接口与结果**

对 libc：凭据一族、rlimit 一族的实现；对工具与 kosmo：进程服务的列表与状态查询接口。涉及 CAP-22、IF-22。交付物：用户模型的说明与实现、rlimit 对应表（每一项：对应什么、能否调、超限时的行为）、进程列表查询、这三件事在冻结清单里各接口的归属。

**前置条件**

RT13；ST13（权限位；冻结清单与核心文件语义在 0.6，记录锁与共享映射等其余语义在 0.7）；KO17（资源作用域，0.2）。还没有问的两题：

- 用户模型取哪一种，是 RT-QA7（0.5 实例化时问：目标全集 0.5 一节的 Q-087），归 0.5 还是 0.6 由 0.5 实例化的计划变更先判，最晚在可写文件系统的格式定稿之前。研究比较的三种做法：(a) 环境内只有一个固定的非特权用户，`setuid` 一族拒绝，文件服务按属主类的权限位检查，没有超级用户：工具行为正常，测试里“非特权才测”的用例能跑，需要 root 的用例进预期失败清单；(b) 环境内只有超级用户：实现最省，不少工具改变行为或拒绝运行，权限位检查形同虚设；(c) 在进程服务里完整模拟多用户与凭据切换：矩阵覆盖最全，凭空多一套设备上没人用的机制，NPTL 的凭据广播也要保留。研究的推荐是 (a)，理由是真正的权限边界是 capability 与环境；受影响的是 RT15、RT10、ST13 的格式与矩阵的分母。
- 进程自省与调试接口做到哪一层、进不进 1.0，是 RT-QA8（0.8 实例化时问：目标全集 0.8 一节的 Q-097）；要为原生调试器新增内核入口的话，这道题最晚在 0.8 实例化之前问（负责人 2026-11-16 已定，ADR-0052 决策 48 的 B3-01）。研究比较的三种做法：(a) 进程服务提供环境内的进程列表与状态查询，不提供 `/proc` 与 `ptrace`，原生调试器留到 1.0 之后：`jobs`、任务管理界面可用，设备上不能调试原生程序（主机上的远程调试另议）；(b) 另加原生的调试接口（凭目标进程的控制权利读写其内存与寄存器）：LG 的调试器可做，要新增内核入口与证明，最好早于稳定契约；(c) 都不做：最省，出了问题只能靠日志。研究的推荐是 (a)，(b) 是否进 1.0 由 LG 域提出；理由是列表查询便宜且有明确的消费者，调试接口要动内核入口集合与证明，不该由本域单方面加。原生调试接口届时定为不进 1.0 的，登记在目标全集的“1.1 之后”一节（推荐默认，ADR-0052 决策 48 的 B4-13）。

**工程要点**

- 研究推荐的模型下凭据是进程服务里每环境一份的常量，NPTL 的凭据广播整个不需要（RT10）；`passwd` 与 `group` 的查询返回固定的两三条记录，放在只读系统映像里。
- rlimit 的对应（研究的建议）：`RLIMIT_NOFILE` 是 libc 表的大小；`RLIMIT_AS` 与 `RLIMIT_DATA` 对应进程的提交页上限（硬上限只减不增，软上限可在硬上限之内调，POSIX 要求后者）；`RLIMIT_STACK` 决定主线程栈的预留；`RLIMIT_NPROC` 是进程服务里环境的进程数上限；`RLIMIT_CPU` 对应 Job 预算；`RLIMIT_CORE` 为 0。Job 的预算与 rlimit 是两套东西，rlimit 只是进程可见的一面。`RLIMIT_CPU` 若只映射为“超限时由 Job 服务取消”，就不发 POSIX 要求的 `SIGXCPU`，矩阵里相应的行会失败；要么由进程服务在软上限处发 `SIGXCPU`，要么把它写成缺口。
- 状态分类：凭据是每环境一份、放在进程服务里的常量；rlimit 是每进程的记录（进程服务里）加库里的缓存；进程列表是每环境的服务状态。多核下都经 IPC 串行化到进程服务，没有额外设计。
- 进程列表只列本环境；全机的任务视图（给 kosmo 的界面）由 supervisor 汇总，不经 POSIX 接口。
- 规模（研究推算）：1–3 个任务，3–8 个 PR。

**验证方法**

主机：rlimit 对应表与进程服务记录的一致性检查。QEMU、Pi 5 与 CM5IO：凭据一族的返回值与拒绝；权限位的检查；每项 rlimit 的读、调低与超限；进程列表与实际一致；跨环境不可见。矩阵里相应各行（矩阵过门在 0.8）。等级：A0–A1。

**版本落点**

- **0.7：全部。** 用户模型的实现、rlimit 的对应表与进程列表的查询，作为「原生 POSIX/GNU」在本版的内容，实现随 RT13。

依赖满足的最早时点：决定最早现在；实现随 RT13 在 0.7；用户模型影响可写文件系统格式里属主字段的取舍，结论要在格式定稿之前（研究写时说现行 0.3 实例化之前，那是「存储栈」的格式，定稿在 0.6，题在 0.5 实例化时问）。研究原来的建议是决定在现行 0.3 之前、实现随 RT13 在现行 0.4；定稿随「原生 POSIX/GNU」在 0.7，理由同 RT13（负责人 2026-11-16 已定，ADR-0052 决策 1、22）。

**风险**

选“只有 root”会让工具行为异常、测试覆盖变差；选完整多用户则凭空多出一套没人需要的机制。缓解：见 RT-QA7 的推荐。

### RT16 EL0 装载器与解释器装载

**功能描述**

装载器是 EL0 的一个库：解析 ELF 文件、检查各段、向内核逐段请求装入，内核只做复验。0.1 的装载器只装启动包里的静态镜像。本子功能交付它的演进：从只读系统映像与工作区文件取可执行对象（按执行权规则）；认 `PT_INTERP`，把解释器（`ld.so`）与程序一起装进新进程并交出启动向量；按解释器路径与属性区分原生程序与 Linux 程序；大映像的按需装入；装载器库供 root、进程服务与 Job 服务共用。层次：库，加内核里装载复验的扩展。所挂条目：0.7「glibc 与动态装载」的`casxi-build@d09ad4e:plans/krepi-target-scope.md:333`「PT_INTERP 与 DT_NEEDED 装载、auxv（HWCAP 如实）、重定位后 W^X」与 0.7「证明：新内核入口」（内核一侧的新入口），解释器与程序的一并装载是这两个条目在本版的内容；静态程序从只读系统映像装载是 0.6「存储栈」在 0.5 的先行部分（研究写时条目没有点名，研究建议写进「存储栈」的装载一段）。装载器从只读卷取对象的库代码由本代码承接，ST06 留取法的契约条文、卷的内容清单与大映像上限；内核一侧的创建通路计在 KO16（0.5 从只读映像创建进程的通路改写，0.7 解释器装载的内核一侧）；识别 Linux 程序的规则与兼容运行时的装入由 LX 域的 LX01 承接。边界：`DT_NEEDED` 的搜索与重定位是动态链接器自己的事（RT17）；创建时镜像授权的规则改写在 KO16；执行权策略在 SL04。属服务层：Linux 程序的解释器装载走同一段代码（研究的生态与载体专题）。

**示例**

进程服务 exec 一个动态链接的程序：装载器读程序头，看到 `PT_INTERP` 指向原生的 `ld.so`，于是装入两个映像（程序与解释器），入口设为解释器的入口，启动向量里写上程序头的位置、程序入口与解释器基址。负例一：解释器路径指向一个不存在或没有执行权来源的文件，装载被拒。负例二：某个段同时要求可写与可执行，被拒。负例三：解释器路径是 Linux 的 `ld-linux-aarch64.so.1`，在兼容运行时到位之前（LX01，0.8），装载器返回“不支持的程序类型”，不把它当原生程序硬跑。

**理论基础**

内核不解析 ELF（`krepi@ab35317:docs/domains/runtime-sdk/README.md:159–160`「The loader of EL0 is not trusted to have checked what it asks for」，内核逐段自己查）。研究对本域义务的整理里的疑点是“`PT_INTERP` 装载这个新内核入口到底是什么形态”。研究的读法：内核不需要认识 `PT_INTERP`；需要变的是装载复验的界限，从“一个镜像、至多 8 段、段全在镜像窗口里、页来自启动包”放宽到“两个映像、各自的段、页来自带执行权的文件后备对象”。所以“新入口”实际是创建一组调用的扩展（映像数、段的来源、窗口），它与 KO16 的“空的地址空间加按需映射”可以是同一次改动。但 KO16 在 0.5 改创建通路（应用从只读系统映像启动就要用），解释器装载在 0.7：要“只改一次”，0.5 那次修订就得把映像数与段数的界一并放宽到能容纳解释器与几个共享库，0.7 只剩 EL0 一侧与按需映射的扩展；0.5 不这样做，0.7 就要再修一次契约、再重验一次。0.5 改的创建通路由 0.5 新设的「证明：创建通路、调度调整与关机复位入口」承接（ADR-0052 决策 23、29），0.7「证明：新内核入口」点名的 `PT_INTERP` 装载由 KO25 承接。

**实际应用**

- **Fuchsia**：内核只亲手创建第一个用户进程，之后的装载全在用户态，由一个启动服务`does the work of parsing the ELF executable format` [R2]（已核对）；动态链接器在 C 库里（`libc.so` 兼作动态链接器，检索摘要，见 [R2] 的 zircon/libc 一页），共享库经一个装载服务按名字取回（这半句未核对）。
- **Redox** 把程序装载（“userspace fexec”）与 `fork` 移到用户态的库里 [R5]（检索摘要；年份未核实）。**QNX** 由进程管理器装载。**Linux** 的内核自己认 `PT_INTERP` 并把 auxv 压栈。
- 旧树的装载器（受限静态 ELF 的解析、段检查、启动块编解码，约 700 行加测试）可搬；它归哪个域、哪个任务搬还挂在 0.1 的发现登记上（KD-149、KD-177）。旧树只作参考与搬运来源。

**接口与结果**

对进程管理器、进程服务、Job 服务：装载器库的接口。对内核：创建与装载复验的扩展。涉及 IF-10、IF-22、CAP-22、IF-21 第 7 项（启动向量里的 HWCAP 如实）。交付物：装载器库 v2、启动向量的生成、程序类型的判定、内核契约的修订与入口的未证义务登记、负例测试。

**前置条件**

KO16（创建的演进，0.5 与 0.7）；KM08、KM12（文件后备对象与执行权，0.4）；ST05、ST06（只读映像服务给执行权，0.5）；SL04（哪类来源不要授权；0.4 是全部不授予的平凡一版，策略表在 0.6）；RT02（启动向量）。已定：执行权规则 E-B；`casxi-build@d09ad4e:plans/krepi-target-scope.md:341`「本阶段不能证明的入口登记为 OPEN，承接阶段不晚于 0.5」，按条目名读作承接不晚于它之后的一版（推荐默认，ADR-0052 决策 48 的 B2-49），0.7 登记的由「证明：新内核入口」在 0.8 的部分承接（ADR-0052 决策 29）。还没有定的：内核一侧的形态与 KO16 是否合成一次改动。研究的推荐是解释器装载不单设内核入口，并入 KO16 的创建演进（映像数、段的来源、窗口）；KO16 改创建通路的那次契约修订就把映像数与段数放宽到能容纳解释器，免得解释器装载那一版再修一次、再重验一次，那次加的部分同版有证明任务或登记未证义务，即 RT-QB16（0.2 实例化时问：目标全集 0.2 一节的 B-22）。研究写时 KO16 的落点自己建议在现行 0.3，定稿在 0.5，所以“那次修订”读作 0.5。

**工程要点**

- 每个新入口守“工作量有界加续作”：按需映射代替提交时拷贝整个镜像，才能装下几百 MiB 的 Lean 工具链而不出现不可抢占的长操作。
- 装载器库是每进程的无状态代码；被它装载的映像页是只读共享的文件后备页，跨进程共用。
- 规模（研究推算）：2–3 个任务，5–9 个 PR（内核一侧计在 KO16）；代码目录页分列为 0.5 的 1 个任务、2–3 个 PR 与 0.7 的 1–2 个任务、3–6 个 PR，含 ST06 改归本代码的从只读卷取对象的库代码。

**验证方法**

主机：ELF 解析与段检查对冻结向量与模糊输入（解析不可信输入）。QEMU、Pi 5 与 CM5IO：0.5 从已校验的只读卷启动静态程序；0.7 静态与动态程序的启动；各负例；启动向量逐项核对。等级：库 A1；内核复验 A3 或登记未证义务（RT25）。

**版本落点**

- **0.5：静态程序从只读映像装载。** 装载器库从只读系统映像（经只读映像服务）取静态程序并按执行权规则装入，作为「存储栈」在 0.5 的先行部分，是 0.5 首个建议检查点 `v0.5.0-dev.1`「从已校验的只读卷启动」要用的一块。
- **0.7：解释器与程序的一并装载。** 认 `PT_INTERP`、把解释器与程序一起装入并生成启动向量、区分原生程序与 Linux 程序、大映像按需装入，作为「glibc 与动态装载」「证明：新内核入口」在本版的内容。

依赖满足的最早时点：静态装载随 ST06 与 KO16 的创建通路改写；解释器装载随 0.7 的 glibc 与动态链接器。研究原来的建议是把静态装载明确写进现行 0.3（随 ST06，即「存储栈」），解释器装载照现行在现行 0.4；定稿调整为静态装载在 0.5，理由是只读系统映像一侧（块服务、只读卷、文件服务协议与命名空间、从映像创建进程）是「存储栈」的先行部分，放在不等整机的 0.5，可写文件系统、断电验收与设备上的更新留在 0.6（负责人 2026-11-16 已定，ADR-0052 决策 1）；解释器装载随「glibc 与动态装载」在 0.7，理由同 RT02（负责人 2026-11-16 已定，ADR-0052 决策 1、22）。

**风险**

装载复验的放宽碰到 0.1 计划证明的装载复验（`krepi/0.1/V08` 的“SVC 分派与装载复验的规格与精化”，证不完的登记未证义务、由 0.2 承接），要重证；Lean 一类大映像暴露出界限。缓解：与 KO16 一次改完；用真实的大映像做装载测试。

### RT17 动态链接器、动态 TLS 与 dlopen

**功能描述**

glibc 的动态链接器在 krepi 上的移植与验收：启动时自举、按 `DT_NEEDED` 搜索并装入共享库、符号解析与符号版本、重定位、构造与析构的次序；重定位之后恢复“不同时可写可执行”；动态 TLS 的三种模型（general-dynamic、local-dynamic、TLSDESC）在新线程上的分配与回收；`dlopen`、`dlsym`、`dlclose` 的生命周期与卸载后的回收；插件返回前恢复浮点环境。层次：库。所挂条目：0.7「glibc 与动态装载」的`casxi-build@d09ad4e:plans/krepi-target-scope.md:333`「rtld 的静态与动态 TLS」与`casxi-build@d09ad4e:plans/krepi-target-scope.md:333`「dlopen、dlsym 与 dlclose 生命周期与回收」，是这个条目在本版的内容。只属原生个性。KM13（运行时生成代码与动态装载的内存支撑）已并入 LG21、RT17、SL04：装载器对只读映像与工作区两类来源的装载序列由本代码承接，各运行时生成代码的处置表由 LG21 承接，授予策略的一句就是 SL04 的策略表，映射语义的契约条文在 KM11、KM12。边界：解释器怎样被装进进程在 RT16；谁能给工作区里编出来的库加执行权在 SL04、KO06。

**示例**

CPython 导入一个 C 扩展模块：`dlopen` 打开 `.so`，动态链接器经文件服务取得带执行权的文件后备对象，映射各段，对数据段做重定位（写的是私有的可写页，不是代码页），跑构造函数，返回句柄。负例一：库缺失或符号版本不符，`dlopen` 返回空，`dlerror` 给出原因，已做的映射全部回滚。负例二：库里有代码段重定位（要求改写代码页），被拒。负例三：`dlclose` 之后仍有线程在执行该库的代码，按 glibc 的语义这是未定义行为，系统只保证故障限于本进程（旧任务行`casxi-build@d09ad4e:plans/archive/system.md:310`「语义声明为最终 dlclose 后执行该库代码属未定义行为」）。

**理论基础**

动态链接器要在自己还没重定位时就运行，它需要启动向量里的程序头与基址；glibc 通用层在这里只有一个会让编译中止的占位，移植要提供起点（`casxi-system@ec8305c:docs/glibc-linux-layer-dispositions.md:83`「the port provides the loader start over the recorded startup vector」）。W^X 的规则是任何别名下都不同时可写可执行，由可写转可执行前做指令缓存维护（ADR-0021）；位置无关的共享库只重定位数据，不触碰代码页，所以常规装载天然满足，问题只在代码段重定位与运行时生成代码（后者归 LG21）。

**实际应用**

- **卸载语义有两派**：glibc 引用计数、归零即卸载并跑析构；musl 的“`dlclose` is a no-op”，库装入后常驻到进程退出或 exec [R26]（已核对），理由是健壮性：没有为卸载设计的库会留下指向自己的悬空引用，卸载后才崩溃。krepi 已定按 glibc 的语义并要验回收，这是较难的一派。
- **规模**：glibc 的 `elf/` 目录约 61,000 行含测试（研究的生态与载体专题），其中系统相关的部分不多，主要是文件访问、映射与启动；那份专题估动态链接器一项 4–6 个任务。
- **Redox** 的动态链接器到 2026 年初仍在修问题 [R5]（检索摘要），ARM64 上的动态链接 2025 年底才有（研究对同类系统的比较）；**Genode** 第 1 年就有动态链接（研究对同类系统的比较）。差别在于是否沿用成熟的链接器：krepi 沿用 glibc 的，风险在适配而不在链接器本身。
- **Fuchsia** 对可执行内存的管法与 E-B 同形：给内存对象加执行权要凭一项专门的系统资源（`ZX_RSRC_SYSTEM_VMEX_BASE`）[R27]（已核对）；运行时生成代码的程序经一个服务取得它（未核对：该页没有写）。

**接口与结果**

对 CPython 的扩展、Lean 的插件与共享库目标、C++ 程序：`dlfcn.h` 与动态链接的程序。涉及 CAP-13（C 扩展装载）、CAP-22（动态链接与 `dlopen`）、IF-21 第 4、7 项、IF-22。交付物：动态的 glibc sysroot（`libc.so`、`ld.so`）、搜索路径规则、支持的重定位类型清单、动态 TLS、`dlopen` 的夹具集与回收收据、动态 ELF 契约（`casxi-build@d09ad4e:docs/architecture/interfaces.md:73`「动态 ELF 契约另行维护」）、两类来源（只读映像与工作区）的装载序列。

**前置条件**

RT09、RT10、RT16；KM08、KM12（0.4）、KM11（对应表与内核一侧的缺口在 0.4，原生 POSIX 的映射调用在 0.7）；ST05（0.5）。已定：按 glibc 的引用计数卸载语义。还没有定的：搜索路径里哪些环境变量在受限环境下失效；libffi 一类库的闭包需要运行时可执行映射，研究的推荐是这一部分归运行时生成代码一侧、动态链接器不为它开特例，即 RT-QB20（0.7 实例化时问：目标全集 0.7 一节的 B-23）；研究写时它写作“归 KM13 与 LG”，KM13 并入之后这一部分由 LG21 承接。

**工程要点**

- 旧任务行给了可直接用的判据：搜索 `RUNPATH`、`$ORIGIN`、`LD_LIBRARY_PATH` 与默认目录四种各有正反测试，重定位类型冻结清单不超过 10 项、未知类型拒绝装载（`casxi-build@d09ad4e:plans/archive/system.md:309`「auxv 固定 8 项」一行）；4 线程各 1,000 次并发装卸与单线程 1,000 次装卸后映射与句柄回到基线。
- 延迟绑定要写 GOT，研究建议一律立即绑定并在重定位后把相应页改为只读，少一类运行期可写的跳转表。
- 状态分类：已装入库的链表与全局符号作用域是每进程共享、有全局装载锁；动态 TLS 的每线程向量是每线程。多核下并发 `dlopen` 与正在访问动态 TLS 的线程之间的同步沿用上游实现，但要在四核上压测。
- 原子辅助函数的锁表、分配器、展开器在动态库之间只能有一份（域内共同约定第 5 条），用链接检查守住。
- 规模（研究推算）：4–6 个任务，10–18 个 PR；KM13 原有的 1–2 个任务不另计。

**验证方法**

主机：对共享库与可执行文件做构建期扫描，冻结清单之外的重定位类型、代码段重定位（`DT_TEXTREL`）在入库前就拒。QEMU、Pi 5 与 CM5IO：最小动态程序；三种动态 TLS 模型在新线程上的访问与回收；五类负例（`casxi-build@d09ad4e:docs/architecture/standard-library-support.md:75`「验证缺库/版本冲突、并发与重复装卸」等）；装卸后的资源基线；重定位后无页同时可写可执行；插件回调前后浮点环境逐位相同。glibc 的 `elf/` 与 `dlfcn/` 测试目录。等级：A0–A1。

**版本落点**

- **0.7：全部。** 动态链接器的移植、动态 TLS、`dlopen` 一族的生命周期与回收、两类来源的装载序列，作为「glibc 与动态装载」在本版的内容；0.7 的门“静态与动态链接的 C 程序用完整的 C 库运行”一项要用它（ADR-0052 决策 4）。

依赖满足的最早时点：静态 glibc 可用且 RT16 的解释器装载到位之后；到“bash 提示符”不需要它，到“能构建 CPython”需要。研究原来的建议是照现行落点在现行 0.4，作为现行 0.4 内的第三个检查点（动态装载）；定稿随「glibc 与动态装载」在 0.7，理由同 RT02（负责人 2026-11-16 已定，ADR-0052 决策 1、22）。目标全集给 0.7 的建议检查点把动态装载放在本版最后的 `v0.7.0`「glibc、动态装载、shell 与 TLS」，怎样切由 0.7 实例化的计划变更随 B-07 确认。

**风险**

卸载后的回收在多线程下出错；W^X 与上游某些优化（代码段重定位、延迟绑定）冲突。缓解：夹具先行；不支持的形式在装载时明确拒绝并写进缺口。

### RT18 文件、映射、locale 与时间语义的库一侧

**功能描述**

glibc 适配层里按“族”实现的其余部分：文件与目录的各接口到文件服务的映射（`open` 一族、`stat` 一族的结构换算、目录遍历、链接、权限、时间戳、`fsync`、锁）；`mmap` 一族到原生 VM 操作的映射；locale 数据与字符集转换；时区数据；时钟、睡眠与定时器接口的包装。层次：库。所挂条目：0.7「原生 POSIX/GNU」的`casxi-build@d09ad4e:plans/krepi-target-scope.md:334`「文件、内存映射、locale 与时间语义（经 VFS）」，是这个条目在本版的内容。只属原生个性。边界：文件服务一侧的语义与分期在 ST13；映射语义的对应表与内核缺口在 KM11；时间与调度接口的本体由 KS11 承接，本代码只做库一侧的包装；描述符表在 RT11。

**示例**

`stat("a.txt")`：libc 把路径解析到目录句柄，向文件服务取元数据，换算成 glibc 的 `struct stat`。`mmap` 一个 `.olean` 文件：libc 向文件服务取文件后备对象并映射，不把文件读进匿名内存。`setlocale(LC_ALL, "en_US.UTF-8")` 从只读系统映像装入 locale 数据。负例一：跨卷 `rename` 返回 `EXDEV`（`casxi-build@d09ad4e:docs/decisions/0035-krepi-storage-boot-device-trust.md:45`「跨卷的 rename 与替换拒绝」），调用方回退到复制加删除。负例二：`mmap` 要求固定地址落在已有映射上且原生 VM 操作不支持原位替换时，按 KM11 的对应表处理或返回错误。负例三：请求一个映像里没有的 locale，返回空指针，不悄悄回退成别的 locale。

**理论基础**

这一族的工作量在“差异逐项处理”：旧树已记到 `stat` 缺扩展查询的回退字段、`statvfs` 的文件系统标识与 CPython 的预期不符、rlimit 的无穷值不一致（DR30）。2024 年版标准删掉了 `gettimeofday`、`getitimer`、`setitimer`、`utime`、`ftw` 等并新增 102 个函数 [R15]（已核对），而 glibc 2.42 还没有该版的特性宏（ADR-0034 决策 8 自己写明）；一个接口“标准要求、glibc 2.42 没有”时归缺口还是自写，冻结清单的生成规则要说明，研究对此的意见是 RT-QB21（2026-11-16 已作为评审意见转交执行 0.1 的会话，不随所在的推荐默认组决定）。基线版本已定钉到 1.0（负责人 2026-11-16 已定，ADR-0052 决策 48 的 B1-12），所以这类接口在 1.0 之前一直存在。

**实际应用**

- 各移植的经验是解释器与工具对文件语义的要求很具体：CPython 的构建要硬链接或回退、精确的时间戳、原子改名；git 与 Lake 要文件锁与 `fsync`（ST13 的清单）。研究的生态与载体专题记到 SerenityOS 的 Python 移植只有 5 个补丁，前提是 C 库忠实。
- glibc 的 locale 数据由 `localedef` 从源文件编译，时区数据来自独立发布的时区库（凭已有知识，未核对）；两者都要在主机上按固定配方生成后放进只读系统映像。旧任务行的判据是`casxi-build@d09ad4e:plans/archive/system.md:293`「locale 列表与时区数据按固定配方可复现生成」。
- 大型只读数据必须映射而不是读入，是研究的资源预算专题从内存预算得出的硬要求。

**接口与结果**

对 CPython、Lean 与 Lake、git、GNU 工具：文件、映射、locale 与时间各族。涉及 CAP-22、IF-22、DR30。交付物：各族的适配实现、三处结构差异的处置说明、locale 与时区数据的配方及其在映像里的清单、支持矩阵里的 locale、宽字符与时区三栏（`casxi-build@d09ad4e:docs/architecture/standard-library-support.md:29`「必须随支持矩阵明确」）。

**前置条件**

RT09、RT11；ST08（0.5）、ST11（0.6）、ST13（冻结清单与核心文件语义在 0.6，记录锁与共享映射等其余语义在 0.7）；KM08（0.4）、KM11（0.4 与 0.7）；KS10（0.2）、KS11（0.7）。已定：经 VFS。还没有定的：首批 locale 的名单，研究的推荐是取 `C`、`POSIX`、`C.UTF-8` 与 `en_US.UTF-8`，其余写缺口，名单进支持矩阵，即 RT-QB22（0.7 实例化时问：目标全集 0.7 一节的 B-23）；时区数据的更新怎样随映像走，与基线刷新同题，基线的取法已定（负责人 2026-11-16 已定，ADR-0052 决策 48 的 B1-12），时区数据的更新办法由 RT24 一并写。

**工程要点**

- 每一族对着冻结清单里的行与 glibc、LTP 的相应测试目录推进，是 0.7 里最能并行的部分。
- 文件服务每次调用一次 IPC；`stat` 密集的构建（`make`、`git status`）对往返成本最敏感，要在真实负载上测，结论依赖 0.2 的 IPC 基线，要在 0.1 阶段门的增量复查时再核对（ADR-0052 决策 50）。
- 状态：locale 是每进程共享（另有每线程的 locale），时区数据装入后只读。
- 规模（研究推算）：2–4 个任务，5–12 个 PR（时间与调度接口的本体计在 KS11，不含在这里）。

**验证方法**

QEMU、Pi 5 与 CM5IO：矩阵里文件与 locale、时间各族的行（矩阵过门在 0.8）；越权访问被拒；`mmap` 的文件在内存压力下可被回收并重新读回；locale 与时区数据的重建比对（主机）。等级：A0–A1。

**版本落点**

- **0.7：全部。** 文件、目录、映射、locale、时区与时间各族在 glibc 适配层里的实现，作为「原生 POSIX/GNU」在本版的内容，可与 RT17 并行。

依赖满足的最早时点：可写文件系统在 0.6、glibc 在 0.7。研究原来的建议是照现行落点在现行 0.4，依赖现行 0.3 的文件系统；定稿随「原生 POSIX/GNU」在 0.7，理由同 RT11（负责人 2026-11-16 已定，ADR-0052 决策 1、22）。

**风险**

文件语义的长尾逐个程序暴露（研究对同类系统的比较）。缓解：ST13 的消费者清单提前冻结；每个移植失败都回填到清单。

### RT19 PTY 与 termios 服务

**功能描述**

伪终端服务：成对的主端与从端；从端对程序表现为一个终端（规范模式的行编辑、原始模式、回显、特殊字符、窗口大小），主端由终端模拟器或远程登录程序持有；控制终端绑定到会话；前台进程组之外的进程读写终端时的处置；^C、^Z、^\ 产生信号；窗口大小变化的通知。层次：EL0 服务，普通服务。所挂条目：0.8「终端、shell 与本机工具链」的`casxi-build@d09ad4e:plans/krepi-target-scope.md:335`「PTY 与 termios 服务」；本代码整个落在 0.7，是这个条目在 0.7 的先行部分。属服务层：Linux 兼容环境里的程序用同一个服务，两个个性共用。调试串口上持有 PTY 主端的控制台程序研究写时三个域都没有接，现在由本代码承接：作为验收夹具，并入库为可用的程序。边界：会话与进程组的记录在 RT13；信号的投递在 RT12；终端模拟（转义序列、字符格、渲染）在 kosmo 的终端视图。

**示例**

kosmo 的终端视图打开一对 PTY，把从端交给新会话里的 bash 作为控制终端；用户敲键，视图把字节写进主端，PTY 服务在规范模式下攒成一行、处理退格与回显，回车后 bash 的 `read` 返回。bash 启动 `vim` 时切到原始模式，字节直通。负例一：后台进程读终端，服务请进程服务给它的进程组发 `SIGTTIN`。负例二：主端被关闭（终端窗口关了），从端的读返回挂断，会话首进程收到 `SIGHUP`。负例三：输出快于视图的消费，主端缓冲满，写的一方阻塞（背压），不丢字节也不无限增长。

**理论基础**

终端的行规程是一个状态机：模式标志、特殊字符表、输入队列、回显规则。把它放在服务里（而不是内核或各程序里）是微内核系统的通常做法。已定：`casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:40`「控制终端由 0.4 的 PTY 服务绑定到会话」（“0.4”按条目名读作 PTY 服务所在的 0.7），前后台的切换由进程服务与 PTY 服务协作。

**实际应用**

- **QNX** 的伪终端是一个用户态的资源管理器进程（“a small pseudo-tty manager”），默认“edited mode, not raw mode”，一个实例默认管 8 对 [R28]（已核对）。**Hurd** 的终端由一个用户态的终端服务实现（未核对细节）。**Redox** 有用户态的 pty 提供方（未核对）。**SerenityOS** 与 Linux 在内核里实现行规程。
- 计算器产品里没有可比物；最近的参照是 kosmo 研究里对终端视图的要求（kosmo 的终端视图在设备上`casxi-build@d09ad4e:plans/kosmo.md:15`「在设备上使用 krepi 的 PTY 与 shell」）。
- 研究的生态与载体专题估 2–3 个任务。

**接口与结果**

对 libc：`termios.h` 的全部接口、`posix_openpt` 一族、`isatty`、`ttyname`、窗口大小的查询。对主端的持有者（kosmo、调试串口上的控制台程序、将来的远程登录 NW23）：打开、读写、设窗口大小、挂断。对进程服务：前台进程组。涉及 CAP-13（交互终端的标准流、EOF、背压与输入取消）、CAP-22、IF-22。交付物：PTY 服务与协议、行规程的纯核心、libc 的适配、就绪通知的服务一侧、调试串口上的控制台程序。

**前置条件**

RT13；KI16（就绪通知的协议说明在 0.5，原生 `poll` 在 0.7）；RT12（信号）。不依赖 glibc：主从两端都可以先用 Rust 程序验收。kosmo 把 PTY 与 shell、完整 CPython、Lean、稳定契约写成同一个锚 R4（`casxi-build@d09ad4e:plans/kosmo-target-scope.md:563`「锚 R4（krepi 0.4：PTY 与 termios 服务与 shell」），研究问它是否必须同版到达，即 RT-QA2（已定：ADR-0052 决策 1、7、22、41）：研究原来的推荐是四样留在同一个版本的阶段门里、内部按检查点先后到达；定稿把 PTY 与 shell 放在 0.7、完整 CPython、Lean 与稳定契约放在 0.8，锚 R4 读作 krepi 0.8 的实例化（ADR-0052 决策 25），kosmo 一侧由它自己的计划变更改写（ADR-0052 决策 41），kosmo 可以在 0.7 先接终端。还没有定的：CAP-13 的“交互终端”在 kosmo 与 krepi 两边所指不一（Python 的交互会话是否经 PTY），研究建议读作两条路都算，即 RT-QB23（推荐默认：ADR-0052 决策 48 的 B2-43）：CAP-13 的“交互终端”读作 PTY（终端视图）与文档里的会话流两条路都算，PTY 一条在 0.7；停止与继续决定 ^Z 能不能用，是 KI 域的 KI-QA9（0.2 实例化时问：目标全集 0.2 一节的 B-05），内核操作另是 0.7 一节的 Q-101。

**工程要点**

- 行规程按“纯核心加外壳”写，主机上用字节序列的模型测试覆盖规范模式的边界情形；研究的推荐是纯核心做有界穷举、不升 A2，见 RT13 的 RT-QB29（0.7 实例化时问：目标全集 0.7 一节的 B-23）。
- 每对 PTY 的状态属于服务；多个进程（父子共用终端）并发读写经 IPC 串行化。缓冲有上限，计在创建它的环境上。服务写成单线程事件循环（推荐默认，ADR-0052 决策 48 的 B4-11）。
- 输入取消与“后台等待不占住 GUI”是 CAP-13 的要求：读的一方用两段式等待，能被信号与取消打断。
- 规模（研究推算）：2–3 个任务，5–9 个 PR；控制台程序作为验收夹具入库，上限加 1 个任务，代码目录页记 2–4 个任务、5–11 个 PR。

**验证方法**

主机：行规程模型测试。QEMU、Pi 5 与 CM5IO：规范与原始模式、回显、特殊字符产生信号、窗口大小通知、挂断、背压、后台读写的处置；bash 与一个全屏程序在其上运行；调试串口上的控制台程序持主端登入 shell。0.7 的门里有 PTY 的契约测试一项（ADR-0052 决策 4）。等级：A1。

**版本落点**

- **0.7：全部。** PTY 服务与协议、行规程的纯核心、libc 的适配、就绪通知的服务一侧与调试串口上的控制台程序，作为 0.8「终端、shell 与本机工具链」在 0.7 的先行部分；研究建议属本版的第一个检查点（服务层）。

依赖满足的最早时点：0.2 的机制与进程服务的会话记录（RT13）到位之后。研究原来的建议是照现行落点在现行 0.4，属现行 0.4 的第一个检查点（服务层）；定稿调整为 0.7、作为「终端、shell 与本机工具链」的先行部分，理由是 PTY 与 termios 服务、bash 与 GNU 基础工具属原生个性的地基，是这个条目的先行部分，放 0.7，本机工具链留在 0.8（负责人 2026-11-16 已定，ADR-0052 决策 1）。

**风险**

termios 的细节多、测试靠交互程序才暴露。缓解：行规程的模型测试；用 bash 与 coreutils 自带的测试当回归。

### RT20 shell、作业控制与 GNU 基础工具

**功能描述**

把已定名单（bash 5.3 加补丁、coreutils 9.12、grep 3.12、sed 4.10、gawk 5.4.1、findutils 4.11.0、diffutils 3.12）构建成原生程序并交互运行：管道、重定向、环境、`PATH` 搜索、退出码、作业控制（`fg`、`bg`、`jobs`、^Z）、脚本。本子功能交付各包的移植补丁与配方、逐程序的处置表、交互与脚本的验收。层次：库与工具（移植）。所挂条目：0.8「终端、shell 与本机工具链」的`casxi-build@d09ad4e:plans/krepi-target-scope.md:335`「交互运行（管道、重定向、环境、作业控制）」；本代码整个落在 0.7，是这个条目在 0.7 的先行部分。只属原生个性（Linux 用户态自带它自己的一份，研究的生态与载体专题）。边界：本机编译工具链归 LG（LG18、LG19）；构建闭包要的 `tar`、`patch` 一类由 LG19 的名单带，这一部分由 LG19 承接；PTY 在 RT19；许可合规的分析归 QE。

**示例**

在终端里 `ls | grep txt > out`、`sleep 100 &`、`jobs`、`fg`、^Z、`bg`；跑一个调用 `make` 的构建脚本。负例一：`chroot` 需要一个系统没有的操作，它以确定的错误退出，并列在处置表里。负例二：`stdbuf` 靠预装载一个共享库起作用，在预装载被环境策略关掉时报错。负例三：脚本写 `#!/bin/sh`，由 bash 以 POSIX 模式执行。

**理论基础**

已定：`casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:124`「SH-1 的固定配置是各包发布包的默认 configure」，另装 `arch` 与 `hostname`。作业控制需要会话、进程组、控制终端、`tcsetpgrp` 与停止继续三类信号，是本域各子功能（RT12、RT13、RT19）第一次合在一起被真实程序使用的地方。

**实际应用**

- 这些包自带可移植层，在非 glibc 的新系统上也有现成移植：SerenityOS 的移植清单里有 bash 5.3 与 coreutils 9.12（研究的生态与载体专题）；Genode 2019 年让 bash 直接作为组件运行，起初没有管道与信号，也不认 `#!` [R24]（已核对）。在忠实的 glibc 移植之上，那份专题判断这是原生路线里最便宜的一项（2–3 个任务）。
- **“全部程序”里有依赖系统机制的**（研究的清点，未逐个核对上游源码）：`chroot`、`mknod`（设备节点）、`who`、`users`、`pinky`、`uptime`（登录记录）、`df`（挂载表）、`stdbuf`（预装载）、`nice`、`chown` 与 `chgrp`（RT15 的用户模型）、`date -s`（设时权限）、`sync`、`nproc`。它们要么得到最小实现，要么以确定错误失败，逐个写进处置表。
- **许可的事实**（分析归 QE）：bash 与这六个包以 GPL 第 3 版或更新版发布（coreutils 仓库里的许可文本已核对是第 3 版 [R29]；bash、grep、findutils、diffutils 的“第 3 版或更新版”只见 GNU 软件目录与 Debian 版权文件的检索摘要；sed 与 gawk 没有核对）。GPL 第 3 版第 6 节对“User Product”（消费品）要求随对应源码提供“Installation Information”，即“any methods, procedures, authorization keys, or other information required to install and execute modified versions”；例外是没有任何一方保留安装修改版的能力的情形（例如装在 ROM 里）；提供这些信息“does not include a requirement to continue to provide support service, warranty, or updates”，且修改本身严重妨碍网络运行时可以拒绝其接入网络 [R29]（已核对）。这一条要分两层读：发布任何含 GPL 组件的二进制映像都要给对应源码；安装信息只在目标代码随用户产品分发、且这次分发是一笔把该产品的占有与使用权转给接收者的交易（出售、赠送、出借）的一部分时才要给，只在线发布映像、不随设备转让时这一条是否被触发是法律判断（研究阶段的改正，依据 GPLv3 原文）。1.0 之前不向他人提供实物，他人试用样机不算转让（负责人 2026-11-16 已定，ADR-0052 决策 18 与决策 48 的 B4-01）。glibc 的库是 LGPL 2.1 或更新版，第 6 节允许把使用库的作品按自选条款分发，条件之一是让用户能改库后重新链接，或用共享库机制；同一节还要求分发条款“permit modification of the work for the customer's own use and reverse engineering for debugging such modifications”[R30]（已核对）；启动对象等少量部分另带链接例外 [R30]（检索摘要）。这台设备的系统映像带签名并防回滚，所以设备一旦随转让交到别人手里，“用户怎样装上自己改过的 bash”与 SL15（设备所有者的开放路径）是同一个问题。

**接口与结果**

对用户、kosmo 的终端视图、构建脚本（configure、Lake 的脚本）：一个可用的命令行环境。涉及 CAP-22（shell）、CAP-13 与 CAP-21 的前提、IF-22、DR29。交付物：七个包的配方与补丁、逐程序处置表、固定脚本集的验收、各包的许可声明与对应源码的提供办法（随映像发布）。

**前置条件**

RT09–RT14、RT19；RT03（系统名进各包的构建系统）；ST09 的标准目录布局（`/bin`、`/tmp`、`/dev/null` 等，0.5）。「终端、shell 与本机工具链」的前提补 0.6 的可写文件系统（推荐默认，ADR-0052 决策 48 的 B1-25）。已定：名单与配置。还没有定的：处置表由负责人过目，研究的推荐是 SH-1 的逐程序处置表在本代码所在的 0.7 实例化时入库、由负责人过目，即 RT-QB24（0.7 实例化时问：目标全集 0.7 一节的 B-23）。`/bin/sh` 以外是否需要更多常用工具：`ps`、`tar`、`less`、`which` 不在七个包里，研究建议它们不进 1.0 的必需范围、需要时按第三方移植名单办，即 RT-QB25（推荐默认：ADR-0052 决策 48 的 B4-09）：七个包之外的常用工具（ps、tar、less、which 等）不进 1.0 的必需范围。

**工程要点**

- 交叉构建：这些包的 configure 在交叉编译时对“运行才知道”的检查要给缓存答案，答案要对着真实行为核对，不能照抄 Linux 的。
- bash 自己实现作业控制的状态机，对信号时序敏感；多核下前台切换与信号投递的竞争要压测。状态分类：作业表在 bash 进程内（每进程），会话与进程组在进程服务（每环境），本子功能自己不加状态。
- 规模（研究推算）：2–4 个任务，5–10 个 PR。

**验证方法**

主机：交叉构建与 configure 缓存答案的核对（答案对着真实行为，不抄 Linux 的）；逐程序处置表与构建产物清单的机械比对。QEMU、Pi 5 与 CM5IO：旧任务行的固定脚本集（`casxi-build@d09ad4e:plans/archive/system.md:288`「名单内工具与固定脚本集（≤20 个，含一个调用 make 的构建脚本，编译器用交叉产物）」）；bash 与 coreutils 自带测试里适用的部分（已定的上游套件）；交互会话经注入的按键验收。0.7 的门第 1 项是交互 shell（提示符、脚本与作业控制）在设备上可用（ADR-0052 决策 4）。等级：A0。

**版本落点**

- **0.7：全部。** 七个包的原生移植、逐程序处置表与交互、脚本、作业控制的验收，作为 0.8「终端、shell 与本机工具链」在 0.7 的先行部分；“出现 bash 提示符”是 0.7 的门里的用户能力一项。

依赖满足的最早时点：静态 glibc、信号、进程服务与 PTY 之后即可，不需要动态链接器（各程序可以静态链接，但静态链接 LGPL 的库有重新链接的义务，见上）。研究原来的建议是照现行落点在现行 0.4，并把“出现 bash 提示符”作为现行 0.4 内最自然的中间验收点；定稿调整为 0.7、作为「终端、shell 与本机工具链」的先行部分，那个中间验收点成了 0.7 的门项，理由同 RT19（负责人 2026-11-16 已定，ADR-0052 决策 1）。

**风险**

处置表之外还有隐含依赖；许可义务与签名启动的关系没有结论。缓解：自带测试当探针；许可问题交 QE 与 SL15 一并回答。

### RT21 冻结清单与原生兼容矩阵门

**功能描述**

研究写时现行 0.4 的阶段门有一项是原生 POSIX 矩阵全 PASS；定稿里它是 0.8 的门第 1 项（组件证据：原生 POSIX 矩阵与上游测试门按通过线，ADR-0052 决策 4）。本子功能把这道门做成可验收的东西：冻结清单的消费（每行一个接口、它的归属与上游测试 ID）、上游测试套件的下载、构建与运行、矩阵的定义（分母、通过线、预期失败清单）、在合并镜像上于 QEMU 与板上各跑一遍。矩阵的共用工具只做一份：运行器、结果格式与清单格式这一部分由 QE18 承接，本代码留冻结清单的消费、各套件的构建与运行、原生一层的分母与预期失败清单的内容。层次：验收与工具。所挂条目：0.7「原生 POSIX/GNU」的矩阵门；本代码整个落在 0.8，是这个条目在 0.8 的余部。边界：清单本身由 0.1 的 `krepi/0.1/F01/T07` 生成并经负责人批准；各族的实现在别的子功能；Linux 矩阵在 LX 域的 LX17，沿用这里的工具；总账在 QE。

**示例**

矩阵报告的一行：接口 `pthread_cond_timedwait`，归属「glibc 与动态装载」，测试 ID 是 LTP 与 glibc 测试目录里的若干项，QEMU、Pi 5 与 CM5IO 三列都是 PASS。负例一：某行在板上失败而 QEMU 通过，这一行不算通过，各列分别记。负例二：某个接口没有匹配的上游测试，清单把它标成“需自写”，自写的测试进矩阵。负例三：有人想用“bash 能跑”来代表进程族通过，被规则拒绝：`casxi-build@d09ad4e:docs/architecture/standard-library-support.md:72`「未实现项保留缺口」，不以若干应用可运行为完整。

**理论基础**

可验收的“全 PASS”需要三样在跑之前冻结的东西：分母（哪些行）、每行用什么测试判、哪些失败是预先登记并说明理由的。已定的是来源：标准与 glibc 版本的接口索引机械生成清单，测试取 LTP 20260930、glibc 的 `make check`、bash 与 coreutils 自带的测试。通过线的规则现在也已定，见前置条件的 RT-QA3（已定：ADR-0052 决策 16）；第三方名单待负责人确认。

**实际应用**

- **可用的套件与许可**：LTP 里的 Open POSIX Test Suite 针对 2001 年版标准的系统接口，按“断言号加测试号”命名，GPL 第 2 版 [R13]（已核对）。The Open Group 的认证套件 VSX-PCTS2016 覆盖 2016 年版的系统接口，另有 shell 与工具的一套；主套件可免费取得 180 天的许可，开源项目有 12 个月的免费许可，认证要“clear runs of the test suite”，但单项失败可以由已认可的解释或“测试套件缺陷”豁免；没有 2024 年版的套件；两套各约 12 小时跑完 [R14]（已核对）。它不在已定的套件里，可以作为补充证据。认证本身也是“分母加豁免清单”的形状，这支持研究对 RT-QA3 推荐的做法。
- **没有谁全过**：Debian 的 glibc 打包在每种体系结构上维护预期失败清单，Hurd 上 2025 年 7 月还因测试失败构建失败过一次（一个月内修好）[R7]（检索摘要）；WSL 1 发布一年时 LTP 的系统调用用例 1,110 个里通过 744 个（研究的生态与载体专题）。所以“全 PASS”只能读作“分母里除预期失败清单之外全部通过”。
- 已定基线是 2024 年版，而两套现成的套件分别对应 2001 与 2016 年版；该版新增的 102 个函数 [R15] 只能靠 glibc 自带测试或自写。

**接口与结果**

对阶段门：矩阵报告与收据。对 LX：矩阵的原生一层与套件的构建配方（运行器在 QE18）。涉及 CAP-22 的关闭条件（`casxi-build@d09ad4e:docs/architecture/standard-library-support.md:131`「各自的兼容矩阵全部通过，才可关闭完整 CAP-22」）、IF-22。交付物：套件的构建配方、清单哈希与测试映射、各列结果、预期失败清单及其核对、报告、缺口清单。每类接口到 capability 或服务的映射表由 RT11 交付。

**前置条件**

0.1 的 `krepi/0.1/F01/T07`（到 `d09ad4e` 仍未开工，排在推进队列第 84 位）；RT09–RT20 的各族；合并镜像；QE18（0.7 的矩阵运行器与首份报告）。已定：ADR-0034 决策 8–12；矩阵在合并镜像上、QEMU 与 Pi 5 各一次。

- 分母与通过线怎样写，是 RT-QA3。研究比较的三种做法：(a) 分母是冻结清单里归属原生层的行（有上游测试 ID 的加自写的），通过线是“预期失败清单之外零失败”，清单逐条带理由、由负责人批准、只减不增，QEMU 与板上分列，可机械验收、清单的大小成为公开的质量指标；(b) 按族设百分比阈值，容易过门，但与“不以若干应用可运行为完整”的规则相抵；(c) 字面的零失败、不设预期失败清单，从先例看做不到（Hurd 的移植在上游树内，Debian 仍为它维护预期失败清单；The Open Group 的认证也允许按已认可的解释豁免单项）。研究推荐 (a)；负责人 2026-11-16 已定（ADR-0052 决策 16）的就是这一条：分母来自冻结清单，已写下的缺口不进分母；通过线是预期失败清单之外零失败，清单逐条带理由、负责人批准、只减不增；QEMU 与板上分列；各层的行在实例化时冻结；Linux 一侧同一规则、分四层（LX17）。
- 板型一列是否加 CM5，是 RT-QB15（已定：ADR-0052 决策 9）：0.5 起各版的矩阵 Pi 5 与 CM5IO 都跑，0.8 的门第 1 项两块板都跑全矩阵。“在合并镜像上”读作在发布镜像上取（ADR-0052 决策 16、19）。
- 矩阵工具什么时候建：研究的推荐是在原生个性那一版一开始就建好、先出“全红”的报告、各检查点用它验收，即 RT-QB19（0.7 实例化时问：目标全集 0.7 一节的 B-07）；0.7 的门已写进“原生兼容矩阵的工具已建并出首份报告（不要求通过）”一项（ADR-0052 决策 4），运行器与首份报告计在 QE18 的 0.7 部分。
- “测试与工具只用 Rust”约束 krepi 自己的测试与工具，上游测试套件是被测对象（推荐默认，ADR-0052 决策 48 的 B1-28）。
- 研究的意见（问题清单没有单列）：The Open Group 的套件对开源项目有免费许可，可以在矩阵所在的那一版实例化时评估作补充证据、不作门（1.0 之前不为认证或合规准备工件，推荐默认，ADR-0052 决策 48 的 B4-05）；由 0.8 实例化的计划变更决定要不要提问。

**工程要点**

- 矩阵工具要先于实现到位：0.7 一开始就能跑出“全红”的报告，之后逐族变绿，进度才看得见；这也是 0.7 内各检查点的验收手段（运行器在 QE18）。
- LTP 的许多用例要 root 或 Linux 专有设施，映射时按清单的归属剔除；剔除规则写进工具，不逐条人工判断。
- 板上跑完整套件的时间以小时计，要进夜间回归而不是每个 PR。
- 状态分类：工具、清单哈希与报告是构建与测试期的数据，没有运行期状态；被测的并发行为（线程、信号、进程族的用例）在四核的合并镜像上跑，单核结果不代替。
- 规模（研究推算）：3–5 个任务，6–12 个 PR；共用工具改由 QE18 承接之后，代码目录页记 2–3 个任务、4–8 个 PR。

**验证方法**

主机：清单哈希与测试映射的自检。QEMU、Pi 5 与 CM5IO：整套脚本化复跑，收据入库，在发布镜像上取。等级：A0。

**版本落点**

- **0.8：全部。** 冻结清单的消费、LTP 与 glibc、bash、coreutils 测试的构建与运行、原生一层的分母与预期失败清单、QEMU 与两块板上的脚本化复跑与收据，作为「原生 POSIX/GNU」在 0.8 的余部，过 0.8 的门第 1 项。

依赖满足的最早时点：工具与套件的构建在清单批准之后即可（0.7 开头先出全红的报告，运行器随 QE18）；整套通过在原生各族都到位之后。研究原来的建议是照现行落点：工具与套件随清单批准即可开始，整套通过在现行 0.4 的最后；定稿调整为本代码在 0.8，作为「原生 POSIX/GNU」的余部，理由是原生兼容矩阵门与上游测试门的共同设施随语言生态在 0.8 过门，矩阵工具从 0.7 一开始就建、先出全红的报告（负责人 2026-11-16 已定，ADR-0052 决策 1）。

**风险**

分母到 0.8 才第一次被真实测试整套检验，预期失败清单膨胀；板上运行时间过长。缓解：通过线的规则本轮已定（RT-QA3）；0.7 起先出全红的报告；分层运行。

### RT22 Rust 与 C 的上游测试门

**功能描述**

0.8「完整 C++、Go 与上游门」里属本域的一半：Rust 标准库与 C 库各自的冻结上游测试子集在目标上通过，加上一组跨语言的反例：FFI 调用、内存耗尽、越权、服务故障、重复装载与终止后的资源基线。层次：验收。所挂条目：0.8「完整 C++、Go 与上游门」的`casxi-build@d09ad4e:plans/krepi-target-scope.md:337`「Rust、C、C++ 冻结上游测试门与 FFI、OOM、权限、故障、重复回收用例」，是这个条目在本版的内容；同一条目按语言分，C++ 与 Go 的一半在 LG 域的 LG06、LG08。边界：POSIX 接口的矩阵在 RT21（那是按接口，这里是按库的上游测试）。

**示例**

Rust `std` 自带测试里对本目标适用的子集全过，不适用的逐项标明原因；一个 Rust 程序经 FFI 调 C 库的 `qsort` 并传回调。负例一：堆到上限时 Rust 的不可失败分配按声明的策略终止进程，C 的 `malloc` 返回空指针，两种行为都写在支持矩阵里（`casxi-build@d09ad4e:docs/architecture/standard-library-support.md:108`「失败策略需声明」）。负例二：文件服务在读到一半时退出，两种语言都得到明确错误。负例三：C 的 `longjmp` 试图越过 Rust 的栈帧，这是禁止的用法，文档写明（`casxi-build@d09ad4e:docs/architecture/runtime-integration.md:11`「不允许 C 异常跳转跨越未设计的 Rust 栈帧」）。

**理论基础**

ADR-0007 要求的验收是真实程序、上游测试与第三方移植三样，并覆盖失败路径（`casxi-build@d09ad4e:docs/decisions/0007-userspace-standard-libraries.md:60`「重复退出后的资源回收」一句）。“通过线与第三方名单”由负责人确认（`casxi-build@d09ad4e:plans/krepi-target-scope.md:337`「上游测试通过线与第三方项目名单由负责人确认」）。

**实际应用**

- Rust 第二梯队的要求里有维护者`should regularly run the testsuite for the target` [R8]（已核对）；第三梯队没有测试要求。以 `std` 自带测试当门，比上游对第三梯队的要求高。
- glibc 的 `make check` 既是 RT21 的测试来源，也是这里“C 库上游测试”的主体；两处不重复计，RT21 按接口取行，这里按目录取整体通过率。

**接口与结果**

涉及 CAP-22、DR32（无）。交付物：两份冻结的测试清单与运行记录、跨语言反例集、支持矩阵里失败策略的声明。

**前置条件**

RT04、RT09；RT21 的套件构建。“测试与工具只用 Rust”约束 krepi 自己的测试与工具，上游测试套件是被测对象（推荐默认，ADR-0052 决策 48 的 B1-28）。还没有定的：通过线与第三方名单，研究建议与 RT21 的矩阵一并定（矩阵的规则已定，ADR-0052 决策 16；上游测试门在 0.8 的门里写作“按通过线”）；FFI 边界 ABI 集合的负责人 ADR 研究写时无人承接，研究的推荐是它是 0.2 证明条目的前提、排进 0.2 的推进队列、承接者建议 FV，即 RT-QB26（0.2 实例化时问：目标全集 0.2 一节的 B-05）；目标全集给 0.2 的建议检查点 `v0.2.0` 已列了 FFI 边界一份 ADR，由 0.2 实例化的计划变更随 B-05 确认。

**工程要点**

- 测试清单冻结在实现任务的第一条判据，之后只减不增；每个被剔除的测试带理由。
- 资源基线类的反例要在四核上跑，暴露并发回收的问题。状态分类：本子功能是验收，不加运行期状态。
- 规模（研究推算）：1–3 个任务，3–8 个 PR。

**验证方法**

QEMU、Pi 5 与 CM5IO，结果分列；主机上交叉链接的检查单列（ADR-0007 的四类环境）。等级：A0。

**版本落点**

- **0.8：全部。** Rust 标准库与 C 库的冻结上游测试子集、跨语言反例集与支持矩阵里失败策略的声明，作为「完整 C++、Go 与上游门」在本版的内容，过 0.8 的门第 1 项里的上游测试门。

依赖满足的最早时点：Rust 的一半在 0.2 的线程运行时之后就可以先跑；C 的一半随 0.7 的 glibc。研究原来的建议是 Rust 的一半在 0.2 的线程运行时之后先跑一版内部基线、正式的门在现行 0.4，C 的一半随 glibc；定稿整个在 0.8（照阶段对照，ADR-0052 决策 22）。研究的意见（问题清单没有单列）：Rust 的一半在 0.2 末先取一次内部基线，给负责人定通过线时一个现实的数字；由 0.2 实例化的计划变更决定要不要提问。

**风险**

通过线定得晚，门变成事后追认。缓解：先取内部基线给出现实的数字，再请负责人定线。

### RT23 稳定契约 v1 中的运行时面

**功能描述**

0.8 的稳定契约冻结的东西里属本域的部分：原生调用的寄存器约定与错误码（与 KO21 的操作号、句柄格式一起）、启动约定（固定槽、启动消息、启动向量）、PAL 的接口版本、原生 C 库对外的二进制接口承诺到哪一层、sysroot 与平台 SDK 包的版本标注、合规测试里运行时的一半、支持范围说明里的语言与库各栏。支持范围说明只有一份：模板、按板分列与差异检查这一部分由 QE19 承接，正文与发布由 AP19 承接，本代码只填运行时一面的行。层次：库与工具。所挂条目：0.8「平台 ABI/SDK v1 稳定契约」，是这个条目在本版的内容。边界：内核 ABI 的冻结在 KO21；服务协议与文档格式两个版本面、兼容承诺的窗口、与 kosmo 接口的同步冻结在 AP19；应用打包在 AP17。

**示例**

稳定契约发布之后，一个对着 v1 sysroot 静态链接的程序，在此后同一主版本的任何系统版本上都能运行。这有一个前提：静态程序里链进了文件、进程、PTY 等服务协议的客户端代码，所以这些服务协议也要在 v1 冻结或由服务继续接受旧版本。AP 域的 AP-QA4（已定：ADR-0052 决策 17）问的就是这一点：负责人 2026-11-16 已定 0.8 冻结内核 ABI、平台抽象层、SDK 与已有的服务协议（ADR-0052 决策 17），所以这个前提成立；若只冻结内核 ABI、PAL 与 SDK，前提就不成立。负例一：有人改了启动消息里字段的次序，ABI 差异检查在仓库检查里失败。负例二：程序对着主版本 2 构建，在只服务主版本 1 的内核上每次调用都得到“版本不支持”。负例三：动态链接的程序依赖一个 glibc 的符号版本，系统升级 glibc 后旧符号版本仍在（glibc 的符号版本机制只增不删）。

**理论基础**

稳定契约只冻结生产段，诊断段不进；稳定 ABI 要先经真实 Python 与本机编译、运行、检查链路验证（ADR-0005），所以它排在完整 CPython 与 Lean 之后。“0.y.z 期间不承诺兼容”（`casxi-build@d09ad4e:plans/krepi.md:76`「0.y.z 期间不承诺兼容」）与“稳定契约冻结”怎样并存，研究写时规则没有写，这是 AP-QA4 与 KO 域的 KO-QA8（已定：ADR-0052 决策 17）；负责人 2026-11-16 已定兼容承诺的分层（ADR-0052 决策 17）：0.2 起服务协议与文档格式带版本协商、标为不稳定，0.6 起承诺能读旧文档、能从上一版本升级，0.8 冻结内核 ABI、平台抽象层、SDK 与已有的服务协议，文档格式与其后新增服务的协议在 1.0 冻结；冻结的各面从冻结起承诺，删除只随升主版本，安全缺陷可以破例。

**实际应用**

- Fuchsia 在出货前一年定平台版本与兼容规则（研究对同类系统的比较）；它的稳定面是系统调用库与接口定义语言，不承诺 C 库的二进制接口（未核对）。Linux 的稳定面是系统调用，glibc 另用符号版本维持自己的向后兼容。krepi 两层都有，需要说清各承诺什么，这是 RT-QA10（已定：ADR-0052 决策 17），见前置条件。
- kalyx 1.0 的前提要求先`casxi-build@d09ad4e:plans/kalyx-target-scope.md:267`「已与 krepi 协定 IF-02、IF-11、IF-12、IF-21 的接口版本」；IF-21 的“接口版本”研究写时在 krepi 一侧没有落点，稳定契约是自然的写定处，即 RT-QB17（0.7 实例化时问：目标全集 0.7 一节的 B-23）；0.8 的门已写进“已与 kalyx 协定四个接口的版本”（负责人 2026-11-16 已定，ADR-0052 决策 48 的 B2-09）。

**接口与结果**

对第三方开发者、kosmo、kalyx、krino：一份可以依赖的运行时契约。涉及 IF-10、IF-14、IF-21、CAP-22。交付物：运行时面的冻结清单、合规测试（每个 PAL 接口正反用例）、ABI 差异检查的运行时部分、支持范围说明 v1 里语言标准、编译器版本、locale、宽字符、时区、浮点与异常模式各栏（运行时一面的行）、三套配置的身份说明。

**前置条件**

RT01、RT02；KO20（0.2）、KO21（0.8）；AP19（0.8）；LG 的真实 Python 与证明三门（LG10、LG15，0.8）。已定：ADR-0021 的 AB-4；稳定契约触发拆仓复核（`casxi-build@d09ad4e:plans/krepi.md:34`「交付目标全集 0.4」一条，按条目名读作 0.8「平台 ABI/SDK v1 稳定契约」）；0.8 的门有主题门项：稳定契约同 kosmo 的平台后端接口与应用模型同步冻结为 v1，有合规测试与支持范围说明，同 kalyx 协定的四个接口版本已写定（负责人 2026-11-16 已定，ADR-0052 决策 48 的 B2-09；门项见 ADR-0052 决策 4）。

- C 库接口的承诺层次，是 RT-QA10。研究比较的三种做法：(a) 承诺内核 ABI、启动约定与 PAL 接口，C 库的动态接口按所钉 glibc 的符号版本“只增不删”、不另设窗口；静态链接的程序长期可用，前提是它内嵌的服务协议客户端所用的协议也冻结或继续被接受；动态程序的兼容靠 glibc 自己的机制。(b) 另对 `libc.so` 的接口设兼容窗口并做合规测试：承诺更强，合规测试的面成倍增加。(c) 只承诺静态链接的程序：最省，动态生态（扩展模块、插件）没有承诺。研究推荐 (a)，理由是内核 ABI 与 glibc 的符号版本是两层现成的机制，不必再造第三层，且要与 AP-QA4 的推荐一起取；负责人 2026-11-16 已定（ADR-0052 决策 17）的分层表就写了“C 库动态接口按所钉 glibc 的符号版本只增不删”。
- SDK 与库 crate 是否发布到注册表：研究的推荐是 `krepi-abi` 与 `krepi-sdk` 在稳定契约之前不发布到注册表，之后是否发布随“是否发布中立的协议 crate”（kosmo 的 ADR-0033 推荐默认 B25 一行所在的端口与依赖方向）的复核一并定，即 RT-QB18（0.7 实例化时问：目标全集 0.7 一节的 B-23）。
- CM5 进支持范围说明：RT-QB15（已定：ADR-0052 决策 9），支持范围说明 v1 按板型分列，Pi 5 与 CM5IO 都写。

**工程要点**

- 冻结靠机械手段：清单、分派表、ABI crate 三者一致的检查加上“与上一个冻结快照比对”。启动约定与 PAL 接口也要有可比对的机器可读描述，否则冻结只是文字。
- 状态分类：冻结的是机器可读的描述（构建期数据），本子功能没有运行期状态；兼容测试在四核镜像上跑。
- 规模（研究推算）：2–3 个任务，5–8 个 PR；支持范围说明的模板与正文改由 QE19、AP19 承接之后，代码目录页记 2 个任务、5–6 个 PR。

**验证方法**

主机：差异检查。QEMU、Pi 5 与 CM5IO：合规测试；用上一个检查点构建的二进制在当前系统上运行的兼容测试。等级：A0–A1。

**版本落点**

- **0.8：全部。** 运行时面的冻结清单、合规测试、ABI 差异检查的运行时部分、支持范围说明里运行时一面的行与三套配置的身份说明，作为「平台 ABI/SDK v1 稳定契约」在本版的内容，过 0.8 的门里稳定契约冻结一项（主题门项）。

依赖满足的最早时点：0.8 的最后一段，不早于完整 CPython 与本机工具链（都在 0.8）。研究原来的建议是照现行落点，作为现行 0.4 的最后一段；定稿与之一致，稳定契约所在的版本是 0.8（照阶段对照，ADR-0052 决策 22）。

**风险**

0.2 至 0.7 的入口带着缺陷被冻结。缓解：RT01 的“每个入口按将被冻结审”；冻结前留一个候选期。

### RT24 上游跟踪、基线刷新与发布声明

**功能描述**

本域长期要做而研究写时现行条目没有写的三件事。其一，上游依赖升级后的重新验证：glibc、newlib、Rust 工具链、编译器运行库、bash 与 GNU 工具、LTP，每升一个都要重跑受影响的测试。其二，基线版本的刷新规则：已定的 POSIX 版本、glibc 版本、工具版本与测试套件版本什么时候、由谁决定换。其三，每一版的阶段声明（0.6 与 1.0 另带发布声明，ADR-0052 决策 18）里运行时的一节：这一版的限制与缺口清单，以及公开文档随交付的改写。层次：工具与验收。不挂条目：属每版例行的工程基座与发布工程，同 FV19、FV20、QE17、SL01、LG24 一样处置；研究写时建议挂各版的发布任务、规则写进「glibc 与动态装载」。基线刷新的总规则只写一份，这一部分由 QE17 承接，本代码只留运行时一域的重验映射与每版声明里运行时的一节。边界：发布工程与声明的总体在 QE；安全维护在 SL24。

**示例**

Rust 工具链从固定的版本升到下一个固定版本：krepi 的 `std` 平台层前移补丁，重跑 RT22 的 Rust 子集；kosmo 与 kalyx 同版跟随。负例一：glibc 发了安全修复，树外适配层要对新版本重新打补丁并重跑矩阵里受影响的族。负例二：0.2 的阶段声明没有写“C 库是 newlib、没有 `fork`”，按规则不合格（`casxi-build@d09ad4e:docs/decisions/0007-userspace-standard-libraries.md:41`「限制必须公开」）。

**理论基础**

ADR-0007 已写`casxi-build@d09ad4e:docs/decisions/0007-userspace-standard-libraries.md:52`「依赖更新后重新验证受影响行为」，但研究写时没有任务或条目承接；基线版本写死在 ADR 与公开架构页里，没有刷新规则（研究对已定文件的整理），刷新规则现在已定（见前置条件）。

**实际应用**

- 原生路线要同时跟六个上游：glibc 每半年一版，Rust 约每六周一版，Go 每半年一版，CPython 每年一版，Lean 每月一版（研究的生态与载体专题）。树外维护 `std` 的 Xous 每个 Rust 版本前移一次 [R11]；mlibc 建议树外移植钉住版本 [R4]（均已核对）。
- 研究的生态与载体专题的复核意见是为 glibc 单列“每次升级的重验”这一类持续任务，并考虑长期固定在一个版本上；它还认为 Linux 用户态的 glibc 不必永远与原生移植同版。

**接口与结果**

交付物：依赖清单与每个依赖的“受影响测试”映射、每版的缺口清单模板、公开域页的改写（C 库的过渡期、熵与挂钟、动态装载、首个发布的限制）；基线刷新的规则写在 QE17。涉及 CAP-22。

**前置条件**

各子功能的测试清单。每版都要做的工程工作（许可核对、CI 预测、上游刷新、门的填表、版本规则）写成各版发布任务的固定清单（推荐默认，ADR-0052 决策 48 的 B2-25）；每个新增版本的例行工作按每版 5–10 个任务估，不在代码目录页的规模里（推荐默认，ADR-0052 决策 48 的 B3-22）。

- glibc 与其他基线版本怎样刷新，是 RT-QA4（已定：ADR-0052 决策 38、48 的 B1-12）。研究比较的三种做法：(a) 1.0 之前钉在已定版本（glibc 2.42 等），只移植安全修复，每年评估一次是否刷新，刷新由负责人以计划变更决定；树外适配层的重验次数最少，版本逐渐变旧（到 2026-11 上游已有 2.44，研究的生态与载体专题），2.42 没有 2024 年版标准的特性宏（2.43 起才有，ADR-0034 决策 8）。(b) 隔版跟上游：每年一次整套重验（矩阵全跑），约一个任务以上的持续成本。(c) 逐版跟：glibc 每半年、Rust 每六周各一次，持续成本最高。研究推荐 (a)，理由是先例都建议树外移植钉版本 [R4]、[R11]。负责人 2026-11-16 已定（ADR-0052 决策 48 的 B1-12）：基线版本（POSIX 版次、原生 glibc、GNU 工具、测试套件）钉在已定版本到 1.0，只移植安全修复，每年评估一次、由计划变更决定；Linux 用户态首次交付时取 glibc 与原生移植同版的发行版稳定版快照，届时找不到仍受支持而又同版的发行版，由那一版实例化的计划变更请负责人取舍，其后按所取发行版的受支持稳定版升级。研究原来的推荐是一并写明“Linux 用户态的 glibc 不必与原生移植同版”；定稿取首次交付时同版、其后各自升级，两张矩阵各记各的版本。决策 38 给 ADR-0034 决策 10 的“取同一 glibc”这一句写了读法。
- 公开文档里`krepi@ab35317:docs/domains/runtime-sdk/README.md:349`「Application entry resolves no shared library」这类首个发布的限制被写成了规则，0.2 与 0.7 交付时要改，小节标题被 casxi-build 按锚点引用。

**工程要点**

- 每版例行，不是一次性工作；首次建立映射 1–2 个任务，之后每次升级一个小任务。
- 三个公开仓库工具链同版，升级要三边约时间；构建 kosmo 的 crate 时外部包版本与 kosmo 所锁标签提交上的锁文件一致（kosmo 的 UD-03）是同一类事，升级工具链时一并核对。
- 状态分类：不涉及运行期状态。
- 规模（研究推算）：1–2 个任务，2–5 个 PR，另加每次升级的重验；总规则改由 QE17 承接之后，代码目录页记 0.2 的 1 个任务、1–2 个 PR，0.6、0.9 各 0，0.8 的 1 个 PR。

**验证方法**

升级后重跑映射到的测试；阶段声明与发布声明里的缺口清单与矩阵报告机械比对。等级：A0。

**版本落点**

- **0.2：重验映射与运行时声明。** 第一次建立运行时一域的依赖清单与“依赖到受影响测试”的映射，写 0.2 阶段声明里运行时的一节（C 库是 newlib、每个限制公开）。
- **0.6：重验映射与运行时声明。** 本版有首个发布声明：重跑映射到的测试，写首个发布声明里运行时的一节。
- **0.8：重验映射与运行时声明。** 本版冻结稳定契约：重跑映射到的测试，阶段声明里运行时的一节同冻结的运行时面一致。
- **0.9：重验映射与运行时声明。** 1.0 之前的最后一版：重跑映射到的测试，阶段声明里运行时的一节写明 Linux 一侧所取的 glibc 版本与原生一侧的关系。

这是每版例行的工作，各版的部分名相同（设计定，随 ADR-0052 审阅，决策 49）；代码目录页只在上面四版各列一个部分，0.3、0.4、0.5、0.7 与 1.0 实例化时同样做一次，规模按每版的例行工作另估（推荐默认，ADR-0052 决策 48 的 B3-22）。依赖满足的最早时点：规则随本轮写定，第一次执行在 0.2 的阶段声明。研究原来的建议是规则最早随本轮写定、第一次执行在 0.2 的发布、之后每版一次；定稿与之一致，规模照阶段对照分在 0.2、0.6、0.8、0.9（现行 0.2 至 0.5 的四版，ADR-0052 决策 22），挂靠由“记在最早用到它的条目”改为不挂条目、每版例行。

**风险**

没有人对“跟上游”负责，版本越钉越旧，升级一次要改太多。缓解：规则里写每年至少评估一次（已定，见上）。

### RT25 证明：分派、装载复验与本域新入口

**功能描述**

本域的证明对象很少，但都在内核里：0.1 的分派组件留下的 3 条未证义务（进入、恢复、组合返回）；0.1 的 SDK 任务登记的内核前提（装载、初始寄存器与初始 FPCR）；`fork` 用的两个入口，即地址空间复制（KM07，证明在 KM21）与子进程线程上下文写入；创建通路的演进与解释器装载（装载复验的扩展，KO16：从只读映像创建在 0.5，解释器装载在 0.7）。研究写时 ADR-0034 决策 14 把 `fork` 的两个入口分别登记在现行 0.2「内存对象 v2」与现行 0.4「原生 POSIX/GNU」；负责人 2026-11-16 已定地址空间复制与写时复制由 0.2 改到 0.4（ADR-0052 决策 37），子进程线程上下文的写入入口随地址空间复制登记在「内存对象 v2」之下，是它在 0.4 的余部，入口与证明同版（负责人 2026-11-16 已定，ADR-0052 决策 48 的 B1-06）。本子功能把它们列成清单并写明各自由哪个证明条目承接。层次：证明。所挂条目：0.2「证明：对象生命周期、等待与顺序组合」（分派的 3 条，本版的内容）、0.3「证明：上下文、用户拷贝与私有 VM」（`casxi-build@d09ad4e:plans/krepi-target-scope.md:295`「`krepi/0.1/F05/T00` 登记的 SDK 内核前提」，本代码 0.2 的部分是它在 0.2 的先行部分）与 0.7「证明：新内核入口」（装载复验的证明对象清单，本版的内容）。0.7 的解释器装载的证明这一部分由 KO25 承接（KO25 在 0.7 的部分），本代码只留分派的 3 条、SDK 内核前提与本域证明对象的清单；FV03 的规模计在 KO22、KO23、KI18、KS18 与本代码上，FV09 的各部分计在 KO25、PW21 与本代码上（FV09 一句见 ADR-0052 决策 29）。边界：证明方法与后端在 FV；各入口的功能在 KM07、KO16、KO18、RT16。

**示例**

分派的“组合返回”一条（`krepi@ab35317:verification/open.json:702`「kernel/src/dispatch.rs#compose_return」）在 0.2 被证明：每次从 EL0 进入的处理组合成一次转换，返回前选出的线程上下文经过校验。负例：0.7 的解释器装载入口在该版证不完，登记为未证义务并写承接者，由「证明：新内核入口」在 0.8 的余部承接（ADR-0052 决策 29）。研究写时现行 0.5 之后没有下一阶段，现行 0.4 推后的这类条目最后期限只能是 1.0 门，这是 KO 域的 KO-QA6（已定：ADR-0052 决策 23、29、30）：定稿在 0.5、0.9 与 1.0 新设了证明条目（ADR-0052 决策 23），1.0 不新增入口、不新登未证义务（ADR-0052 决策 29）。

**理论基础**

规则：新增的内核入口同一版有证明任务，不能证的登记未证义务、最晚由下一版承接；新增操作号在同一 PR 的契约里登记未证义务与承接者（ADR-0052 决策 29）。研究写时的规则是承接 0.1 的未证义务的证明条目留在 0.2；定稿把四个证明条目名下的 83 条改由 0.3 承接，24 条顺序类留在 0.2，分派的 3 条属后者（负责人 2026-11-16 已定，ADR-0052 决策 27）。库与服务（libc、进程服务、PTY 服务）是 A0–A1，没有证明义务。

**实际应用**

seL4 一系的用户态装载与 C 库都不在证明范围内，证明止于内核接口（研究对同类系统的比较）；krepi 的分级与此一致。把“进程服务的进程表”做成可执行规格在本域没有先例要求，研究只建议对它做主机上的有界穷举（RT13）。

**接口与结果**

交付物：本域证明对象的清单（入口、所在组件、承接条目、状态）；各入口在契约里的未证义务登记。涉及内核形式化、IF-21 第 3 项。

| 证明对象 | 入口所在的版本 | 承接 |
| --- | --- | --- |
| 分派的进入、恢复与组合返回（0.1 登记的 3 条） | 0.1 | 0.2「证明：对象生命周期、等待与顺序组合」（本代码 0.2 的部分） |
| SDK 的内核前提：装载、初始寄存器与初始 FPCR | 0.1 | 本代码 0.2 的部分，作为 0.3「证明：上下文、用户拷贝与私有 VM」的先行部分 |
| 地址空间复制与子进程线程上下文的写入 | 0.4 | 同版（0.3「证明：上下文、用户拷贝与私有 VM」在 0.4 的余部，KM21 在 0.4 的部分〔表外〕；设计定，随 ADR-0052 审阅，决策 29） |
| 从只读映像创建进程的通路改写（KO16） | 0.5 | 0.5「证明：创建通路、调度调整与关机复位入口」（KO25 在 0.5 的部分） |
| 解释器装载的内核复验（RT16、KO16） | 0.7 | 0.7「证明：新内核入口」（KO25 在 0.7 的部分），登记的由它在 0.8 的余部承接 |

**前置条件**

FV 的后端选型（0.2 队首的决策任务）；各功能入口的契约。已定：分派的 3 条留在 0.2（ADR-0052 决策 27）；`casxi-build@d09ad4e:plans/krepi-0.1.md:561`「冻结之后新增的操作号为 OPEN」。

**工程要点**

- 装载复验的放宽（RT16）会碰到 0.1 计划证明的装载 `validate`（`krepi/0.1/V08`；证不完的登记未证义务、由 0.2 承接），要估重证的量；与 KO16 合成一次契约修订（在 0.5 就放宽到能容纳解释器）可以只重验一次。
- 状态分类：随各入口的契约（KM07、KO16、KO18 的每进程与共享状态），本子功能只列清单；多核下的证明义务在 FV 的并发后端。
- 规模（研究推算）：1–3 个任务，3–8 个 PR（证明 PR；成本依赖 0.1 的证明门数据，要在 0.1 阶段门的增量复查时再核对，ADR-0052 决策 50）；代码目录页记 0.2 的 1–2 个任务、3–5 个 PR，0.7 的部分规模计在 KO25。

**验证方法**

证明门；A3 目标名与收据。主机上分派与装载的规格测试（每条需求一正一反）。

**版本落点**

- **0.2：分派的三条义务与 SDK 的内核前提。** 分派组件的进入、恢复与组合返回三条未证义务的证明，以及 `krepi/0.1/F05/T00` 登记的 SDK 内核前提，作为「证明：对象生命周期、等待与顺序组合」在本版的内容与「证明：上下文、用户拷贝与私有 VM」在 0.2 的先行部分。
- **0.7：装载复验的证明对象清单。** 本域新入口（解释器装载的内核复验）的证明对象清单与契约里的登记，作为「证明：新内核入口」在本版的内容；证明本身由 KO25 在 0.7 的部分承接。

依赖满足的最早时点：分派的 3 条在 0.2 的证明门与后端就绪之后（它们属不等后端的顺序类）；解释器装载的证明随 RT16 在 0.7。研究原来的建议是分派的 3 条在 0.2（那时的规则是承接 0.1 的证明条目留在 0.2）、解释器装载在现行 0.4；定稿 0.2 的部分不变，写作代码单独移动：分派的 3 条已登记未证义务属不等后端的顺序类，随「证明：对象生命周期、等待与顺序组合」留在 0.2，24 条顺序类都留在 0.2（负责人 2026-11-16 已定，ADR-0052 决策 1、27）；0.7 的部分随条目：解释器装载的内核复验（RT16、KO25）随 glibc 与动态装载在 0.7，证明同版，它同时承接 0.6 登记的未证义务，余部在 0.8（两项 Linux 装载属性）与 0.9（承接 0.8 登记的），这一部分的规模计在 KO25（负责人 2026-11-16 已定，ADR-0052 决策 1、22）。

**风险**

研究写时现行 0.4、0.5 的旧计划里没有一行证明任务（研究对旧计划的整理），本域新入口的证明量被低估。缓解：入口尽量少：解释器装载的内核一侧并入 KO16 的创建演进，不单设入口；KO16 在 0.5 改创建通路时就把映像数与段数的界放宽到能容纳解释器，见 RT16 的 RT-QB16（0.2 实例化时问：目标全集 0.2 一节的 B-22）。

## 域内依赖与建议顺序

依赖关系：

域内：

- RT02 依赖 RT01：CRT 的调用桩按清单生成；启动约定要进同一份可比对的描述。
- RT04、RT05 依赖 RT02、RT03：都要启动对象与 sysroot；RT04 与 RT05 共用线程控制块的布局，要一起定。
- RT06 依赖 RT02、RT05：LSE 的探测读启动向量里的 HWCAP；通用原子函数的锁建在线程库的锁上。
- RT07 依赖 RT05（线程创建路径）、RT12（信号）、RT17（插件）。RT08 依赖 RT02（随机数经启动消息）。
- RT09 依赖 RT03（系统名与配方）；RT10、RT11、RT12、RT18 都装在 RT09 的框架里；RT10 最先，因为别的族的测试都要线程库。
- RT12 依赖 RT10（内部信号走同一条路）与 RT13（跨进程发送）；RT11 依赖 RT12（打断与重启的规则）。
- RT13 依赖 RT02（子进程从启动消息得 pid 与描述符）与 RT16（spawn 与 exec 要装载器）。
- RT14 依赖 RT13、RT16、RT11（描述符表的交接）；RT15 依赖 RT13。
- RT17 依赖 RT09、RT10、RT16。RT19 依赖 RT13（会话与前台进程组）与 RT12（终端产生的信号）。
- RT20 依赖 RT09–RT14 与 RT19；不依赖 RT17。
- RT21 依赖 RT09–RT20 各族；RT22 依赖 RT04、RT09；RT23 依赖 RT01、RT02、RT21。RT24 贯穿各版。RT25 依赖 RT01、RT16。

跨域：

- RT05、RT04 依赖 KO（线程对象，KO02）、KI（私有 futex，KI03）、KM（多线程进程的 VM，KM10）、KS（线程准入，KS01），都在 0.2；依赖 KP（可用并行度，KP11），它的绑核与并行度查询在 0.3：线程运行时建在它们上面。
- RT08 依赖 SL（熵服务，SL03）与 KS（挂钟服务，KS10），都在 0.2。
- RT10、RT12 依赖 KI（上调区、异步上调、推迟投递与槽数的决定，KI06、KI07 在 0.2，KI14 在 0.7）；RT10 另依赖 KS（优先级继承互斥的策略，KS05）与 KI（futex 的扩展操作，KI04）的结论，它们在 0.2 定契约与决定、在 0.7 落实原生 C 库一侧。
- RT11 依赖 ST（文件服务与命名空间，ST08、ST09，0.5；打开文件描述的偏移与状态标志放在 ST08 的会话里，负责人 2026-11-16 已定，ADR-0052 决策 48 的 B1-05）、KI（就绪协议，KI16，协议说明在 0.5；futex 作 wait set 源，KI05，0.3）、NW（套接字会话，NW05，0.7）、KO（把同一会话的 capability 交给子进程，KO08）。
- RT13、RT14 依赖 KO（POSIX 进程语义的内核一侧与转授，KO18 在 0.7、KO08）、KM（写时复制与地址空间复制，KM06、KM07，0.4）、AP（进程管理器与服务协议的线格式，AP01、AP18，0.2）。
- RT16 依赖 KO（子进程创建的演进，KO16，0.5 与 0.7）、KM（文件后备对象与执行权，KM08、KM12，0.4）、ST（只读映像服务，ST05、ST06，0.5）、SL（执行授权策略，SL04）。
- RT17 依赖 KM（映射语义与执行权，KM11、KM12；KM13 已并入本域的 RT17 与 LG21、SL04）。RT18 依赖 ST（消费者文件语义，ST13，0.6 与 0.7）与 KS（时间与调度接口，KS11，0.7）。
- RT21 依赖 0.1 的 `krepi/0.1/F01/T07`（冻结清单）与 QE18（矩阵运行器，0.7）；RT23 依赖 KO（内核 ABI 的冻结，KO21）、AP（稳定契约 v1，AP19）与 LG（真实 Python 与证明三门，LG10、LG15），都在 0.8。
- 反方向：LG 的完整 CPython、Lean、本机工具链、Go 端口都依赖 RT09–RT17；LX 的兼容运行时依赖 RT13、RT16、RT19 与 RT04 的系统配置；NW 的 glibc 套接字适配依赖 RT09、RT11；kosmo 的终端视图依赖 RT19、RT20。

**关键路径与并行。** 关键路径有两条。0.2 的一条短：KO02 与 KI03 的单核版 → RT05（连同 RT04 的线程后端）→ R04 的冻结场景与 0.4 的并行作业与首样例；跨核版在 0.3。原生个性的一条长：RT13 与 RT16（服务层）→ RT09 的框架与 RT10 → RT12、RT11、RT14 → RT19、RT20（bash 提示符）→ RT17（动态装载），这几段都在 0.7；→ LG 的 CPython 与 Lean → RT21、RT22 → RT23，这几段在 0.8。其中没有实测、区间最宽的是 RT09 与 RT10。

可以并行的：服务层三件（RT13、RT16、RT19）彼此独立，且都不等 glibc，可以在 glibc 移植进行时用 Rust 程序验收；RT18 的各族之间、RT18 与 RT17 之间可以并行；RT21 的套件构建可以从 0.7 一开始就做（运行器在 QE18）；RT15 的决定、RT03 的定名、RT24 的规则不依赖实现，现在就能做。跨版本可以提前的：RT09 的“只构建”探针与 RT12 的最小信号层探针（研究的推荐，见 RT09 的 RT-QA12（已定：ADR-0052 决策 15、36），探针做不做随 B-05 在 0.2 实例化时确认），RT22 里 Rust 一半的内部基线（研究的意见，见 RT22）。

**按能力分的切分点（研究的判断）。** 研究按依赖找出本域的七个切分点，每个切分点交付之后系统多出的可验收能力如下；定稿把它们分进 0.2、0.7 与 0.8，同目标全集给的建议检查点对得上。0.7 之内怎样切是建议，研究的推荐是服务层先行，即 RT-QA1（已定：ADR-0052 决策 1、7、15、36）里留下的那一部分，随 B-07 在 0.7 实例化时问。

| 切分点 | 含哪些代码或部分 | 交付之后多了什么可以验收的能力 | 定稿的版本 |
| --- | --- | --- | --- |
| 线程运行时 | RT05–RT08、RT04 的线程后端 | 多线程的 Rust 与 C 程序运行，kosmo 的显示服务器可以用两个线程，并行作业可以做 | 0.2（单核镜像；四核合并镜像上的那一遍在 0.3） |
| 服务层 | RT13、RT14 的 spawn 与 exec、RT16、RT19、RT11 的管道与就绪 | 一个环境里可以创建、等待、杀死进程，进程之间有管道，终端有回显与行编辑；全部用 Rust 程序验收，不需要 glibc；原生个性与 Linux 个性都从这里起步 | 0.7（建议检查点 `v0.7.0-dev.1`「服务层与 QEMU 网络」） |
| glibc 静态剖面 | RT09、RT10、RT11、RT12、RT14 的 `fork`、RT15 | 静态链接的 C 程序用完整的 C 库运行，glibc 自带测试的首批子集通过 | 0.7（建议检查点 `v0.7.0`） |
| bash 提示符 | RT20，连同前两段 | 交互 shell、脚本与作业控制可用，kosmo 的终端视图可以接上；它不需要动态链接器、locale 数据、网络与矩阵 | 0.7（0.7 的门里交互 shell 一项） |
| 动态装载 | RT16 的解释器装载、RT17 | 动态链接的程序与 `dlopen` 可用；从这里到“能构建 CPython”还差本机工具链（LG）、RT18 里 CPython 构建用到的文件语义、足够的 locale；到“能构建 Lean 工程”再加网络与 TLS、git（NW、LG） | 0.7（建议检查点 `v0.7.0`） |
| 矩阵与上游门 | RT18 的其余、RT21、RT22 | 原生 POSIX 矩阵与上游测试门按通过线过门 | RT18 在 0.7，矩阵与上游门在 0.8（0.8 的门第 1 项） |
| 稳定契约 | RT23 | v1 冻结；它必须在完整 CPython 与本机编译链路之后 | 0.8（0.8 的门的主题门项） |

必须同版或同检查点交付的：RT09 与 RT10（没有线程库，C 库的测试跑不起来）；RT12 与 RT13（跨进程的信号在服务里）；RT19 与 RT20 的交互验收。可以分开的：服务层与 glibc 静态剖面（服务层先行）；bash 提示符与动态装载（先有静态的 shell，后有动态装载）；矩阵与上游门可以在动态装载之后任意晚；RT15 的自省部分可以晚于 bash 提示符。研究写时还比较过把服务层前移到现行 0.3 的后段或单设一版，前移要等那时的文件服务，研究认为它不触动现行 0.2 的含义；定稿把服务层与原生 C 库放在同一版 0.7，前移的一支不再成立（负责人 2026-11-16 已定，ADR-0052 决策 1）。

kosmo 的锚 R4 把 PTY 与 shell（bash 提示符一段）、完整 CPython 与 Lean（动态装载之后、LG）、稳定契约绑在一个事件上。按上面的切法，这四样在时间上本来就不同时到达；研究写时的推荐是保持同一版本的阶段门、内部按检查点先后到达，这是 RT-QA2（已定：ADR-0052 决策 1、7、22、41）。定稿把它们分在 0.7 与 0.8，锚 R4 读作 krepi 0.8 的实例化（ADR-0052 决策 25），kosmo 一侧由它自己的计划变更改写（ADR-0052 决策 41）。

建议顺序（与目标全集的版本一致）：

1. **0.2**（「线程化运行时、熵与挂钟」「R04 交互闭环」与两个证明条目，「平台 ABI/SDK v1 稳定契约」与「并行作业，Python 与 Lean 首样例」的先行部分）：RT01 全部，在本版的第一个新增内核入口之前；RT02 的参数块与线程入口；RT03 的系统定名与线程运行时的 sysroot；RT04 的线程后端与系统配置；RT05、RT06、RT08 全部；RT07 的线程的浮点环境与继承；RT25 的分派的三条义务与 SDK 的内核前提；RT24 的重验映射与运行时声明（第一次）。版内的先后：RT01 的规则先行；RT05 在线程对象与私有 futex 的单核版之后开始，排在 R04 的冻结场景之前，RT04、RT06、RT07、RT08 随它；全部收据取自单核镜像（推荐默认，ADR-0052 决策 48 的 B2-47）。本版要问的本域题：系统名（Q-067）、配方仓库（Q-065）、`fork` 的提交记账（Q-049），以及 B-22 一组的技术默认与 B-05 一组的探针。
2. **0.3**：本域没有代码落在这一版。0.2 的线程运行时在四核合并镜像上再验一次（RT04、RT05、RT06、RT07 的跨核迁移，负责人 2026-11-16 已定，ADR-0052 决策 11）；本域所依的 KI05（futex 作 wait set 源）与 KP11 的并行度查询在本版。
3. **0.4**：本域没有代码落在这一版。本域所依的 KM06、KM07（写时复制与地址空间复制）、KM08、KM12 与子进程线程上下文的写入入口在本版（「内存对象 v2」的余部，ADR-0052 决策 37，B1-06）；首样例随「并行作业，Python 与 Lean 首样例」在本版，它用的是 0.2 的 newlib 线程运行时（RT05）。
4. **0.5**（「存储栈」的先行部分）：RT16 的静态程序从只读映像装载，同 KO16 的创建通路改写、ST05、ST06 同一个建议检查点 `v0.5.0-dev.1`。用户与权限模型（Q-087）由 0.5 实例化的计划变更提问（RT15）。
5. **0.6**：RT24 的重验映射与运行时声明（首个发布声明里运行时的一节）。本域所依的可写文件系统（ST11）在本版。
6. **0.7**（「glibc 与动态装载」「原生 POSIX/GNU」「证明：新内核入口」，「终端、shell 与本机工具链」的先行部分）：RT09、RT10、RT11、RT12、RT13、RT14、RT15、RT17、RT18、RT19、RT20 全部；RT02 的动态程序的启动向量与描述符交接；RT03 的建在 glibc 上的 sysroot；RT04 的建在 glibc 上的完整原生配置；RT07 的信号与插件前后的浮点环境；RT16 的解释器与程序的一并装载；RT25 的装载复验的证明对象清单。研究建议的版内先后：服务层（RT13、RT16 的解释器装载之外的装载器部分、RT19、RT11 的管道与就绪、RT14 的 spawn 与 exec）先行并用 Rust 程序验收；再 glibc 静态剖面（RT09 的框架、RT10 最先、RT11、RT12、RT14 的 `fork`、RT15）；再 bash 提示符（RT20）；再动态装载（RT16 的解释器装载、RT17、RT02、RT03、RT04 的 glibc 部分）；RT18 与 RT17 并行；矩阵的工具（QE18）在本版一开始就建，先出全红的报告。本版要问的本域题：共用 POSIX 适配库（Q-095）、实时调度策略（Q-099）、停止与继续（Q-101）、一次带几个 capability（Q-102），以及 B-23 一组的技术默认与 B-07 一组的检查点切法。
7. **0.8**（「原生 POSIX/GNU」的余部，「完整 C++、Go 与上游门」「平台 ABI/SDK v1 稳定契约」）：RT21、RT22、RT23 全部；RT24 的重验映射与运行时声明。版内的先后：完整 CPython 与本机工具链（LG）之后，矩阵与上游门过门，稳定契约 v1 最后冻结；本版的门是内核入口的收口线（ADR-0052 决策 15）。本版要问的本域题：进程自省与调试接口（Q-097，会新增内核入口的话最晚在 0.8 实例化之前问）。
8. **0.9**：RT24 的重验映射与运行时声明。0.9 的「Linux 兼容」复用本域的服务层、装载器、PTY 服务、Rust 的系统配置与矩阵工具（LX）。
9. **1.0、1.1**：本域没有代码落在这两版。1.0 的联合验收用 0.7 与 0.8 交付的原生路径。

研究的判断：本域的工作集中在 0.7 一版，研究写时它在现行 0.4 的五个条目里，按代码目录页的分列约 36–67 个任务，相当于半个到将近一个 0.1（研究写时 0.1 整个阶段是 87 个任务行），还不含 LG 与 NW；不确定性集中在 RT09、RT10 两项（合计 11–19 个任务），它们没有任何实测，这是研究建议先做“只构建”探针的主要理由。定稿把现行 0.4 分成 0.7 与 0.8，正是研究认为可以分开的那条缝（原生个性的地基与语言生态、稳定契约）。

## 未纳入本域的内容

- **root、进程管理器、服务清单与名册；Job 服务；平台 SDK 的服务客户端库与应用打包；服务协议的线格式；稳定契约里服务协议与文档格式两个版本面**：归 AP 域的 AP01、AP05、AP17、AP18、AP19。设备侧的安装归 SL14 与 AP12；用户态工作区的布局由 0.1 的 `krepi/0.1/F05/T00` 定、AP17 主。
- **文件服务、VFS、命名空间、内存后端、文件语义在服务一侧的实现、只读系统映像**：归 ST 域的 ST05–ST13（打开文件描述的偏移与状态标志在 ST08 的会话里）。
- **线程对象、futex、wait set、上调与线程中断的内核机制；就绪通知的协议；信号所需的上调支撑**：归 KO02 与 KI 域的 KI03–KI07、KI14、KI16。
- **地址空间复制、写时复制、文件后备对象、映射语义、执行权与 W^X、内存记账与耗尽、内存压力信号**：归 KM 域的 KM06、KM07、KM08、KM11、KM12、KM15、KM16、KM17；KM13 已并入 LG21、RT17 与 SL04，本域只承接其中的装载序列（RT17）。
- **子进程创建的演进、POSIX 进程语义的内核一侧、转授通路、能力查询、内核 ABI 的冻结**：归 KO 域的 KO08、KO16、KO18、KO20、KO21；本域新入口的证明里解释器装载与创建通路的那一部分由 KO25 承接。
- **熵服务与健康测试、执行授权策略、设备所有者的开放路径、发布签名与许可合规**：归 SL 域的 SL03、SL04、SL15、SL23；许可分析另归 QE（QE15）。熵输出方式的负责人 ADR 随 SL 域的题在 0.2 实例化时问。
- **挂钟服务、时间与调度接口的语义、优先级继承的调度策略、亲和性与可用并行度、构建工具的默认并行度**：归 KS 域的 KS05、KS10、KS11、KS13 与 KP 域的 KP11；有界线程池的提供方归 AP07（原来同时点名的 KP16 已并入 KS03、KS06、KP11）。
- **套接字会话与 glibc 的套接字适配、DNS、网络校时、TLS、远程登录**：归 NW 域的 NW05、NW06、NW07、NW14、NW23。
- **完整 C++（含展开库）、Go 端口、CPython、Lean 与 Lake、本机工具链、首样例的引擎选型、运行时生成代码（含 libffi 闭包）、原生调试器**：归 LG 域（LG01、LG05、LG07–LG19、LG21、LG22）；Go 的标准库是否进 IF-21 的列举也由 LG 域给出结论。
- **兼容运行时、Linux 系统调用与五类 Linux 专有接口、Linux 用户态、Linux 矩阵、识别 Linux 程序的规则**：归 LX 域（LX01–LX20；矩阵在 LX17，本地套接字在 LX13）。
- **证明方法、后端选型、FFI 边界 ABI 集合的 ADR、各版新入口的承接规则**：归 FV 域（FFI 边界的 ADR 排在 0.2，各版的承接见 FV09 与 ADR-0052 决策 29）。**矩阵总账与共用工具、契约测试与支持范围说明的模板、上游登记表与刷新的总规则、发布工程、整机验收**：归 QE 域的 QE17、QE18、QE19 与 QE13、QE23。
- **终端模拟与终端视图、显示服务器**：归 kosmo。**逐位夹具与连接定理**：归 kalyx；IF-21 第 10 项维持未接受，krepi 的浮点环境列为 CAS 证明的可信项（推荐默认，ADR-0052 决策 48 的 B4-12）。
- **不在 1.0 的部分**：七个包之外的常用工具（`ps`、`tar`、`less`、`which` 等，推荐默认，ADR-0052 决策 48 的 B4-09），需要时按第三方移植名单办；原生调试接口，若随 Q-097 定为不进 1.0，登记在目标全集的“1.1 之后”一节（推荐默认，ADR-0052 决策 48 的 B4-13）；`/proc` 与 `ptrace` 在原生层不提供（研究的推荐，见 RT15）；环境内的多用户模拟（研究不推荐，见 RT15）；glibc 基线的第一次刷新（基线钉到 1.0，负责人 2026-11-16 已定，ADR-0052 决策 48 的 B1-12）；Rust 目标争取第二梯队；矩阵里预期失败清单的清零。研究把这些列为“版本可以增设时本域的候选内容”，都不在任何一版的门里。按研究阶段对“版本待定不表示目标可选”一句的改正读法，必需目标既没有被要求在 1.0 之前，也没有被允许放到 1.0 之后；把 ADR-0007 列为必需的项（完整 POSIX/GNU、shell、动态链接器、`dlopen`）移到 1.0 之后须负责人另作决定，研究不建议，定稿也都排在 0.7 与 0.8。

## 参考文献

内部材料（ADR、计划、krepi 公开文档、旧树）已在正文按行引用，这里只列外部资料。条目按代码分组，正文里两个以上代码引用的放在“共用”组，组的次序是“共用”在前、其余按代码；条目原文照研究稿，核对标注照研究时的记录，不升级：已核对指研究时打开原文读到所述内容；检索摘要指只见到搜索结果的摘要；部分核对在括注里写明核对到哪一部分。访问日期都是 2026-11-15。研究用取页面的工具读到的是页面内容的摘要式回答，标“已核对”的外部数字在写进正式文档前应再打开一次原文。

**共用**

- [R2] Fuchsia 项目文档，*libc*，<https://fuchsia.dev/docs/concepts/kernel/libc>；*Process creation*，<https://fuchsia.dev/fuchsia-src/concepts/process/process_creation>。已核对。另 *Fuchsia's libc*（zircon），<https://fuchsia.dev/fuchsia-src/zircon/libc>：从 musl 分叉、`libc.so` 兼作动态链接器两点只见检索摘要（核对时补；前一页没有提 musl）。
- [R3] GNU Hurd 项目维基，*fork*，<https://www.gnu.org/software/hurd/glibc/fork.html>。已核对（核对时再读一次）；同站的未决问题列表（select 与信号等条目）只见检索摘要。
- [R4] Managarm 项目，*mlibc* 的 README，<https://github.com/managarm/mlibc>。已核对。
- [R5] Redox OS：relibc 的 README（镜像页；“减少 newlib 带来的问题”一句出自一份分叉的说明）；FOSDEM 2025 的两份演讲稿（*Redox OS – a microkernel-based Unix-like OS*、*POSIX signals in user space on the Redox microkernel*）；新闻稿 *Towards userspaceification of POSIX – part I*，<https://redox-os.org/news/kernel-11/>（本次返回 403，没有读到）；LWN 的报道 <https://lwn.net/Articles/982186>；relibc 的“Userspace fexec”“Move fork implementation to redox-exec”两项提交（年份未核实）；2026 年 2 月的月报。检索摘要。
- [R7] Debian GNU/Hurd 2025 的发布通告（LWN 转载，2025-08-12，<https://lwn.net/Articles/1033414>），已核对；Debian 缺陷 1110125（glibc 2.41-11 在 hurd-any 上因测试失败而构建失败，2025-08-12 随 2.42-1 关闭）与 debian-glibc 列表上 `debian/testsuite-xfail-debian.mk` 的 hurd 更新，检索摘要。
- [R8] The Rust Project，*Target Tier Policy*，<https://doc.rust-lang.org/rustc/target-tier-policy.html>。已核对。
- [R9] The Rust Project，*Platform Support*，<https://doc.rust-lang.org/rustc/platform-support.html>。已核对。
- [R11] S. Cross，*Adding Rust Stable libstd Support for Xous*，2021-08-08，<https://xobs.io/porting-rust-standard-library-to-a-new-operating-system/>。已核对。
- [R15] IEEE 与 The Open Group，*The Open Group Base Specifications Issue 8*（IEEE Std 1003.1-2024），Rationale 卷“New Functions in Issue 8”一节，<https://pubs.opengroup.org/onlinepubs/9799919799/xrat/V4_xsh_chap01.html>。已核对（只读了该页前 10 万字符）。
- [R21] Cygwin 项目，*Cygwin User’s Guide: Highlights of Cygwin Functionality*，<https://www.cygwin.com/cygwin-ug-net/highlights.html>。已核对。
- [R23] QNX，*System Architecture: fork()*（QNX OS 8.0），<https://www.qnx.com/developers/docs/8.0/com.qnx.doc.neutrino.sys_arch/topic/proc_fork.html>。已核对。
- [R24] Genode Labs，*Release notes for the Genode OS Framework 19.08*，2019，<https://genode.org/documentation/release-notes/19.08>。已核对；19.11 一版对信号与 execve 的改进只见检索摘要。

**RT04 Rust std 的原生移植**

- [R10] Rust 1.99.0 标准库源码 `library/std/src/sys` 的行数统计。实测：本机 rustup 工具链自带的源码，按路径里的系统名归类，研究的统计脚本（不入库）；行数含注释与空行，一个文件的路径含两个系统名时两边都计。
- [R12] The Rust Project，GNU/Hurd 目标的平台说明页，<https://doc.rust-lang.org/rustc/platform-support/hurd.html>，部分核对（第三梯队、维护者、`std` 与主机工具已核对；页面没有点名 C 库）；rust-lang/rust 的拉取请求 115230（2023-08），检索摘要。

**RT05 newlib 线程化、pthread 库与静态 TLS**

- [R17] newlib 邮件列表，*What are the __retarget_lock functions?*，2018；2017 年加入 `--enable-newlib-retargetable-locking` 的补丁讨论；Picolibc 文档 *Locking in Picolibc*。检索摘要。

**RT06 原子后端与编译器辅助运行库**

- [R16] LLVM 项目，`compiler-rt/lib/builtins/cpu_model/aarch64.c`，<https://github.com/llvm/llvm-project/blob/main/compiler-rt/lib/builtins/cpu_model/aarch64.c>。已核对。GCC 的 `libgcc/config/aarch64/lse-init.c` 与缺陷记录 95129（*make outline-atomics work on non-gnu targets*）。检索摘要。
- [R32] W. Dijkstra，*libatomic: Enable lock-free 128-bit atomics on AArch64* [PR110061]，gcc-patches，2023，<https://patchwork.sourceware.org/comment/148560/>；`libatomic/config/linux/aarch64/atomic_16.S`。检索摘要（RT06：GCC 把 16 字节原子交给 libatomic，无锁实现放在 Linux 专用目录）。clang 在 AArch64 上内联对齐的 16 字节原子一点凭已有知识，未核对。

**RT09 glibc 原生适配层与两套 C 库的并存**

- [R18] glibc 维基，*Contributing new ports to glibc*，<https://sourceware.org/glibc/wiki/NewPorts>。检索摘要（页面被反爬程序拦截，研究与核对两次都没有读到原文；核对时的检索只给出编译测试须完全干净与版权转让两条）。
- [R19] S. Bugaev，*[PATCH v2 00/20] aarch64-gnu port & GNU/Hurd on AArch64 progress*，libc-alpha 邮件列表，2024-03，及 S. Thibault 的回复 <https://public-inbox.org/libc-alpha/20240323221650.ne6twhcic3wt7wjl@begin/>，已核对；GNU Hurd 的季度新闻（镜像 <https://hurd.ion.nu/news/2024-q2.html>、<https://hurd.ion.nu/news/2025-q4.html>、<https://hurd.ion.nu/news/2026-q2.html>），已核对。

**RT10 NPTL 的原生映射、取消与展开**

- [R6] glibc 源码与邮件列表：`sysdeps/nacl/lowlevellock-futex.h`（<https://sources.debian.org/src/glibc/2.23-4/sysdeps/nacl/lowlevellock-futex.h>）与 `futex-internal.h`（<https://sources.debian.org/src/glibc/2.24-10/sysdeps/nacl/futex-internal.h>），已核对；加入端口的 NEWS 提交（libc-alpha，2015-07，<https://sourceware.org/legacy-ml/libc-alpha/2015-07/msg00788.html>），已核对；2.26 的 NEWS 与移除提交（2017-05），检索摘要；Red Hat Developer，*Why glibc 2.34 removed libpthread*，2021，<https://developers.redhat.com/articles/2021/12/17/why-glibc-234-removed-libpthread>，已核对。部分核对。

**RT11 进程内 POSIX 状态：描述符表、路径与多路等待**

- [R20] Fuchsia 系统调用参考，*zx_object_wait_many*，<https://fuchsia.dev/reference/syscalls/object_wait_many>。已核对。
- [R31] IEEE 与 The Open Group，*The Open Group Base Specifications Issue 8*（IEEE Std 1003.1-2024）：`fork` 一页 <https://pubs.opengroup.org/onlinepubs/9799919799/functions/fork.html>；定义一章 3.241 “Open File Description” <https://pubs.opengroup.org/onlinepubs/9799919799/basedefs/V1_chap03.html>。已核对（RT11、RT14）。

**RT12 POSIX 信号层**

- [R22] GNU Hurd 项目维基，*signal thread*，<https://www.gnu.org/software/hurd/glibc/signal/signal_thread.html>（原页返回 429，读的是镜像 <https://hurd.ion.nu/glibc/signal/signal_thread.html>）。部分核对（消息与信号线程已核对；中止远程调用一说页上没有，`hurdsig.c` 没有读）。

**RT14 fork、posix_spawn 与 exec**

- [R1] A. Baumann, J. Appavoo, O. Krieger, T. Roscoe，*A fork() in the road*，HotOS ’19，2019，<https://www.microsoft.com/en-us/research/wp-content/uploads/2019/04/fork-hotos19.pdf>。已核对（读了第 2–5 页；图 1 的数值是读图）。

**RT15 用户身份、资源限制与进程自省**

- [R25] Fuchsia 的 Go 移植（`syscall_fuchsia.go`）与 Starnix 的凭据实现；Haiku 论坛关于单用户与多用户的讨论。检索摘要。

**RT17 动态链接器、动态 TLS 与 dlopen**

- [R26] musl 维基，*Functional differences from glibc*，<https://wiki.musl-libc.org/functional-differences-from-glibc>。已核对（核对时打开）。
- [R27] Fuchsia 系统调用参考，*zx_vmo_replace_as_executable*，<https://fuchsia.dev/reference/syscalls/vmo_replace_as_executable>。部分核对（所需的 VMEX 资源已核对；程序怎样取得它，页上没有写）。

**RT19 PTY 与 termios 服务**

- [R28] QNX，*devc-pty*（Utilities Reference），<https://qnx.com/developers/docs/8.0/com.qnx.doc.neutrino.utilities/topic/d/devc-pty.html>。已核对（核对时打开）。

**RT20 shell、作业控制与 GNU 基础工具**

- [R29] Free Software Foundation，*GNU General Public License, version 3*，2007；研究时读的是 coreutils 仓库里的许可文本，<https://github.com/coreutils/coreutils/blob/master/COPYING>（确认是第 3 版）；核对时读了 SPDX 的全文 <https://spdx.org/licenses/GPL-3.0-or-later.html>，第 6 节的定义、例外与网络一句已核对。bash、grep、findutils、diffutils 是“第 3 版或更新版”只见 GNU 软件目录与 Debian 版权文件的检索摘要；sed 与 gawk 没有核对。
- [R30] Free Software Foundation，*GNU Lesser General Public License, version 2.1*，1999；本次读的是 SPDX 的许可页，<https://spdx.org/licenses/LGPL-2.1-or-later.html>。已核对第 5、6 节的要点（核对时补读第 6 节“允许为调试修改而逆向工程”的条件）。glibc 里启动对象等部分另带链接例外，见 libc-alpha 邮件列表的讨论，检索摘要。

**RT21 冻结清单与原生兼容矩阵门**

- [R13] Linux Test Project，*Open POSIX Test Suite* 的 README，<https://github.com/linux-test-project/ltp/tree/master/testcases/open_posix_testsuite>。已核对。
- [R14] The Open Group，*POSIX Certification: Test Suites*，<https://posix.opengroup.org/testsuites.html>；*FAQ*，<https://posix.opengroup.org/posixfaq.html>。已核对（核对时补读 FAQ：180 天许可、“clear runs”、豁免机制与各约 12 小时的运行时间都在 FAQ 里）。

研究没有打开、凭已有知识写的内容（正文已标“未核对”）：Hurd 的偏移放在服务一侧（核对时补）；clang 对 16 字节原子的内联（核对时补）；Hurd 的 exec 服务与进程服务的细节；QNX 的路径名空间；C11 关于新线程浮点环境的条文号；glibc 的 `fenv` 在 AArch64 上不经系统调用；“glibc 配 LLVM 展开库做线程取消”有没有公开先例；Fuchsia 调试器的做法；Redox 的 pty 提供方；coreutils 各程序对系统机制的依赖（只按通行了解清点，没有逐个读上游源码）；glibc 2.42 实际提供了 2024 年版标准新增函数里的哪些。
