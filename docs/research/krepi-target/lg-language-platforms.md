---
kind: research
date: 2026-11-16
baseline: [krepi@ab35317, casxi-build@d09ad4e]
codes: [LG01, LG02, LG03, LG04, LG05, LG06, LG07, LG08, LG09, LG10, LG11, LG12, LG13, LG14, LG15, LG16, LG17, LG18, LG19, LG20, LG21, LG22, LG23, LG24]
---

# krepi 目标域 LG：语言平台

整理日期：2026-11-16（America/Los_Angeles）。本文展开 [代码目录页](../../../plans/krepi-target-codes.md#lg-语言平台) 中 LG 域的 24 个代码（LG01 至 LG24），每个代码写功能描述、示例、理论基础、实际应用、接口与结果、前置条件、工程要点、验证方法、版本落点与风险十项。代码的名称、所挂条目与版本落点以代码目录页与 [目标全集](../../../plans/krepi-target-scope.md) 各版一节为准，本文只展开；两者不一致时以目标全集为准，并修正本文。本文是候选研究，不代表方案已被采纳或任何功能已验收；版本结构与本文所依的决定记在 [ADR-0052](../../decisions/0052-krepi-long-term-plan.md)。各域共同的读法与写法见 [krepi 目标研究：共用约定与基础](../krepi-target-foundations.md)。

负责人已定的事项写作“负责人 2026-11-16 已定（ADR-0052 决策 n）”；负责人整体认可的推荐默认写作“推荐默认（ADR-0052 决策 48 的 B2-44）”这样；设计阶段自定、随该 ADR 交负责人审阅的写“设计定，随 ADR-0052 审阅”；写作“研究的推荐”“研究的判断”的只是推荐或判断。还没有问的题写明由哪一版实例化的计划变更提问，并写目标全集该版一节的题号（如 Q-070）或推荐默认组（如 B-24）。研究的问题编号（写作“域键-QA 序号”“域键-QB 序号”，本域的键是 LG，文中也引到 RT、AP 两域的号）照原样保留，在每一节第一次出现时括注去向，读法见共用约定页的 [研究的问题编号](../krepi-target-foundations.md#研究的问题编号)。研究原稿与它的其余编号都在项目组工件目录中，不入库。

本文由 LG 域的研究稿整理（研究写于 2026-11-15，并经独立核对修订），按定稿的十版结构与负责人 2026-11-16 的答复改写；研究原来按现行四阶段写的落点，在各节的“版本落点”里写明调整与理由。本域在定稿结构里的位置一句话可以说完：首样例在 0.4，完整 C++、Go、CPython、Lean 与本机工具链在 0.8，Linux 路径上的语言生态与小组件脚本语言在 0.9，kalyx 的 Python 绑定在 1.1。实现现状：研究所用的 krepi 快照是 main@`ab35317`，那时本域在 0.1 里只有执行权规则与一次主机链接面探测，没有任何语言引擎在目标上构建或运行过，`krepi@ab35317:README.md:43`「no proof exists」说的是整个仓库的证明现状；此后的进展以 [0.1 阶段状态](../../../progress/projects/krepi-0.1.md) 为准。

内部引用写作 `路径:行`「摘录」：casxi-build 的引文写作 `casxi-build@d09ad4e:路径:行`，行号在 main@`d09ad4e` 上核对；公开仓库写作 `krepi@ab35317:路径:行`、`kosmo@145628c:路径:行`，带研究所用快照的提交号；旧树写作 `casxi-system@ec8305c:路径:行`，只作参考与搬运来源，其结果不计为 krepi 的证据。外部资料在正文里写 [L1] 这样的文献记号，文末参考文献给出作者或机构、题名、年份、URL 与核对标注；相邻的两个记号用顿号隔开。四种写法与核对标注的细则见共用约定页的 [出处、题号与核对标注](../krepi-target-foundations.md#出处题号与核对标注)。Pi 5 与 CM5 的板级事实见 [硬件平台契约](../../architecture/hardware-platform.md)。

## 域概览

**范围。** 本域管七件事。第一，**选型与适配**：各语言引擎选哪一个、哪一版、放在哪个仓库，引擎与系统之间的适配层。第二，**首样例**：一个 Python 样例与一个 Lean 样例经 Job 在 QEMU 与 Pi 5 上运行。第三，**完整 C++ 与 Go**：LLVM 的三件 C++ 运行库、C++ 的上游测试门与第三方移植，Go 的原生端口。第四，**完整 CPython 生态**：解释器与标准库、导入授权与会话、虚拟环境与包、原生扩展、第一方模块。第五，**Lean 与 Lake**：工具链的原生移植、三道证明门、Lake 工程、大型库的缓存。第六，**本机工具链**：设备上的 C/C++ 编译器与构建工具。第七，**其余**：小组件脚本语言、运行时生成代码对执行权的使用、调试与剖析、Linux 路径上的语言生态验收、上游跟进与声明。krepi 仓库把它分在两个主题域里：`krepi@ab35317:docs/domains/README.md:31`「C and C++ libraries, threads, TLS and the floating-point environment, the Go runtime」属 `runtime-sdk`，`krepi@ab35317:docs/domains/README.md:34`「CPython, Lean and Lake」属 `application-services`。

层次上，本域全在 EL0，而且全是进程内的库、独立的工具程序或它们的构建配方；没有常驻服务，没有可信基。与它相接的服务（Job、文档、进程服务、文件服务、网络服务）都在别的域。

**研究的要点。** 研究写于 2026-11-15 并经独立核对修订，下面是其中至今仍成立的结论，已按定稿的版本结构与负责人 2026-11-16 的答复改写。

1. **本域的代码挂在 8 个条目上，全部未实例化，0.1 出口时几乎是空的。** 整条归本域的是 0.8 的「完整 CPython 生态」「Lean 与形式化工作台」「完整 C++、Go 与上游门」；取一部分的是「并行作业，Python 与 Lean 首样例」（0.4）的首样例、「终端、shell 与本机工具链」（0.8）的本机工具链、「平台 ABI/SDK v1 稳定契约」（0.8）的最后一点、「Linux 兼容」（0.9）里 Linux 路径的 CPython 与官方 Lean、「采集、外设控制与小组件」（0.9）的脚本语言与受控 I/O 的语言一侧。研究逐条整理了本域的 154 条义务，其中 53 条当时没有条目落点，又补了 4 条（证明前端的长驻形态、各运行时读到的并行度、1.0 的语言集合、Python 经受限画布自绘）（研究的整理）。研究把它们拆成 **24 个子功能（LG01 至 LG24）**，分七组：选型与适配（LG01、LG02）、首样例（LG03、LG04）、C++ 与 Go（LG05 至 LG08）、CPython（LG09 至 LG13）、Lean（LG14 至 LG17）、本机工具链（LG18、LG19）、脚本、生成代码、调试、Linux 路径与维护（LG20 至 LG24）。研究标为“新增”的有 4 个：LG13（第一方 Python 模块与 kalyx 绑定）、LG19（C/C++ 之外的工具闭包）、LG22（调试与剖析）三个定稿挂在条目之下，LG24（上游跟进与声明）是每版例行、不挂条目。
2. **本域没有内核入口，也没有可信基组件。** 全部子功能属“SDK、移植与工具”，等级 A0 至 A1；它需要的内核机制由 KI、KM、KO 交付：线程、futex 与上调的单核版在 0.2、跨核版在 0.3（ADR-0052 决策 11），执行权与文件后备映射在 0.4（负责人 2026-11-16 已定，ADR-0052 决策 37）。它们的证明按特权入口的规则安排（`casxi-build@d09ad4e:plans/krepi.md:199`「特权内核入口：A3，或登记为 OPEN 并写明承接者」），由 FV 与各域负责。唯一可能新增内核入口的是调试接口（LG22），研究推荐 1.0 之前不加，这一题是 LG-QA10（0.8 实例化时问：目标全集 0.8 一节的 Q-097）。所以本域的质量门是上游测试套件、冻结样例与矩阵，不是证明；它的规模风险来自“每个大程序逐个暴露地基的缺口”（研究的同类系统比较），不来自证明门。
3. **外部调研最重要的七条校准。** (a) 解释器本身的移植量小，前提是 C 库忠实：CPython 在 SerenityOS 是 5 个补丁、Haiku 是 21 个（研究的跨域整理），Termux 的 Python 配方是 12 个补丁 [L9]（实测）；上游把“某平台没有某功能”写成逐条的可用性说明，iOS 没有子进程、WebAssembly 没有进程与信号，CPython 照样受支持 [L2]、[L3]（已核对），所以“标准库分区表”有上游的现成形式可循。(b) CPython 的构建要求里有“线程支持”，交叉构建要一个同版本的主机 Python [L4]（已核对）；Python 3.13 起可以用 `PYTHON_CPU_COUNT` 改写解释器看到的处理器数 [L5]（已核对），Go 1.25 起按容器的 CPU 限额定 `GOMAXPROCS` [L15]（已核对），Lean 的线程池由 `LEAN_NUM_THREADS` 定 [L22]（已核对）：三种运行时都有现成的入口接“并行度取 Job 的额度”。(c) Go 的一个端口有多大可以量出来：Go 1.27.4 里 Plan 9 在六个目录中按文件名归它的源文件是 72 个、约 208 KB，单线程的 WASI 是 26 个、约 88 KB，经 C 库发系统调用的 AIX 与 Solaris 是 209 KB 与 228 KB [L12]（实测）；Plan 9 至今不支持异步抢占 [L13]（已核对），说明首个配置可以先不做抢占。(d) Lean 首样例的三项运行库依赖里，GMP 有上游支持的旁路：构建选项 `USE_GMP` 关掉时用 Lean 自带的大整数实现 [L19]（已核对）；libuv 没有：非 WebAssembly 的构建无条件要求 libuv，上游为 WebAssembly 留的那一支只是不起事件循环，它自己的 WebAssembly 构建照样编译并链接 libuv [L19]（已核对），所以首样例不带 libuv 要另打补丁；而 libuv 给没有 epoll 与 kqueue 的系统（Hurd、Haiku、QNX）共用一份通用的 `poll` 后端，每个系统只加约 170 行的平台文件 [L50]（实测行数）。另外，从源码构建 Lean 还要求 OpenSSL 3 [L19]（已核对；研究的跨域整理也已列出）。(e) 新系统的编译器支持进得了上游：Clang 在 2026-04 合入 SerenityOS 的驱动；Managarm 先在 2025-05 进了 LLVM 的支持库，2025-06 合入 Clang 的驱动 [L26]、[L27]、[L45]（已核对）；Rust 的第三梯队里 Hurd 与 Haiku 带主机工具 [L29]（已核对）。(f) 执行权的同构先例是 Fuchsia：给内存对象加执行权要出示一项专门的系统资源 [L33]（已核对），与 krepi 的可执行内存 capability 是同一个设计；libffi 的“静态跳板”可以让回调不需要运行期生成代码 [L35]（已核对）。(g) 调试在微内核上没有一家沿用 ptrace：Fuchsia 用异常通道加线程状态读写代替它 [L36]（已核对），seL4 的硬件调试接口是编译期选项、不在任何已验证配置里 [L37]、[L46]（已核对），Genode 在第 15 年重做了调试监视器 [L38]（已核对）。
4. **对版本切分最重要的事实（按定稿改写）。** (a) CPython、Go、Lean 三条线彼此没有依赖（研究的同类系统比较），各自只依赖 RT 的 glibc 与动态装载（0.7）、本域的 C++ 运行库与本机工具链；它们可以并行，也可以各成一个检查点，定稿给 0.8 建议的三个检查点就是这样切的（ADR-0052 决策 6）。(b) 到“文档里运行完整 Python”的最短路径是 glibc 静态或动态剖面加 LG09、LG10，不需要网络、pip 与本机工具链；到“装包并构建扩展”再加网络与 TLS、LG11、LG12、LG18；到“设备上编译并检查证明”要 LG05、LG18、LG14、LG15；到“Lake 工程带外部依赖”再加网络与 git。(c) 首样例随「并行作业，Python 与 Lean 首样例」在 0.4（负责人 2026-11-16 已定，ADR-0052 决策 5、22），本域在 0.2 只剩 LG01 的引擎与版本决定与每版例行的 LG24；首样例的三项隐藏依赖（Lean 运行库引用的 C++ 运行库、libuv、GMP）现在没有条目文字承接，由 0.4 实例化的计划变更提问（目标全集 0.4 一节的 Q-066）；其中 GMP 可用上游的内建实现绕开，libuv 与 C++ 运行库绕不开。(d) 稳定契约 v1 要等真实 Python 与三门在发布配置上运行（ADR-0005），所以本域的 LG10 与 LG15 都在 0.8、赶在稳定契约冻结之前。(e) kosmo 的“编程与证明版”把终端与 shell、完整 CPython、Lean 工作台、稳定契约当作一个锚（锚 R4）；定稿读作 krepi 0.8 的实例化，锚 R4 要的四样分在 0.7（终端与 shell）与 0.8（其余三样）（ADR-0052 决策 25），kosmo 编程与证明版同 krepi 0.8 配对（ADR-0052 决策 40）。研究写时它把这一点列为 RT 域的 RT-QA1（已定：ADR-0052 决策 1、7、15、36）、RT-QA2（已定：ADR-0052 决策 1、7、22、41）与本域的 LG-QA12（已定：ADR-0052 决策 1、7、15、36），三题都随十版结构答了。
5. **研究列出的主要问题，现在的去向。** 首样例用哪个 Python 引擎是 LG-QA1（0.2 实例化时问：目标全集 0.2 一节的 Q-070）；Lean 首样例的三项运行库依赖怎样落地是 LG-QA2（0.4 实例化时问：目标全集 0.4 一节的 Q-066）；引擎端口与配方放在哪个仓库是 LG-QA3（0.2 实例化时问：目标全集 0.2 一节的 Q-065）；“CAP-13、CAP-21 完整验收”怎样读是 LG-QA4（已定：ADR-0052 决策 5）；原生 Go 经哪条路到达系统是 LG-QA5（0.2、0.8 实例化时问：目标全集 0.2 一节的 B-05、0.8 一节的 Q-103），路线本身是其中的 Q-103；本机工具链选 LLVM 系还是 GCC 系是 LG-QA6（0.8 实例化时问：目标全集 0.8 一节的 Q-104）；kalyx 的 Python 绑定由谁在哪一版实现是 LG-QA11（推荐默认：ADR-0052 决策 48 的 B3-10），归 krepi、排在 1.1。
6. **规模（研究推算）。** 24 个子功能合计约 56–98 个任务、141–253 个计入预算的 PR；kalyx 绑定（另计 2–4 个任务）与内核调试接口（另计 3–5 个）没有计入。研究按现行四阶段分过一次（现行 0.2 约 7–12 个任务、现行 0.4 约 44–78 个、现行 0.5 约 5–8 个）；定稿各版的规模照代码目录页逐部分计，口径以目标全集“用途与规则”为准。研究的跨域整理对同一范围的估计是 30–49 个任务，本文高出的部分来自首样例、适配层、会话与导入授权、第一方模块、脚本语言、调试与维护。这些数依赖 0.1 的实际速度，要在 0.1 阶段门的增量复查时再核对（ADR-0052 决策 50）。
7. **没有核对到的重要事实**：libc++ 与 libunwind 在“glibc 加非 Linux 内核”上的实际配置与补丁量；关掉 libuv 的 Lean 运行库要改多少处（上游没有这个配置，要试构建）；Lean 自带的大整数实现对首样例的性能代价；Lean 的构建为什么要求 OpenSSL 3、哪个组件用它；`.olean` 与 Mathlib 缓存能否跨平台复用（研究的跨域整理）；整库导入 Mathlib 在 8 GB 上的内存画像（研究的跨域整理）；原生 Go 两条到达路线的补丁规模只有“按文件名归属”的下限对比，没有逐行的对比；GCC 一侧新增操作系统目标要改的文件清单（参考页打不开）；GCC 本体的许可只核到运行库例外的条文。另：krepi 上设备上构建扩展、Lake 构建与解释器启动的时间与内存都没有实测。

**与相邻域的边界。** 各域文档见共用约定页的 [域文档索引](../krepi-target-foundations.md#域文档索引)。

| 相邻域 | 对方管什么 | 本域管什么 |
| --- | --- | --- |
| RT 运行时与 libc | newlib 线程运行时（RT05）、glibc 原生适配层与 NPTL（RT09、RT10）、动态链接器与 `dlopen`（RT17）、进程服务与 `fork`（RT13、RT14）、PTY 与 shell（RT19、RT20）、编译器辅助运行库（RT06）、系统名与配方布局（RT03）、Rust 与 C 的上游测试门（RT22） | 建在它们之上的各语言引擎；C++ 的三件运行库与 C++ 的上游测试门；本机编译器与构建工具；系统名落到各语言生态里的那一步（`sys.platform`、轮子标签、GOOS） |
| AP 应用平台服务 | Job 协议与取消（AP04、AP05）、并行额度与 worker 接口的 C 头文件（AP07）、语言运行时与文档和 Job 的接合（AP11：worker 授权规则、文档级调用的协议、checker 端点的绑定）、受控 I/O 服务（AP22）、小组件脚本运行时这个服务（AP23）、稳定契约（AP19） | 引擎一侧：worker 程序、导入授权、会话与清理（LG10）、三道证明门的进程与记录（LG15）、Python 里调用这些服务的模块（LG13）、脚本语言的解释器（LG20） |
| KM 内存 | 执行权与 W^X（KM12）、文件后备对象与回收（KM08、KM09）、映射语义（KM11）、内存画像（KM24）；运行时生成代码与动态装载的内存支撑（KM13）已并入 LG21、RT17、SL04 | 各运行时怎样用这些机制：`.olean` 与扩展模块走文件后备映射、回调跳板与 JIT 的处置表（LG21）、首样例的内存测量 |
| KI、KO、KS、KP | 线程、futex、上调与协作取消的机制（KI03、KI06、KI07、KI09）；可执行内存 capability（KO05、KO06）；各运行时读到的并行度的定义（KS13、KP11） | 引擎在安全点检查取消标志；Go 的抢占建在异步上调上；各运行时线程池的大小取 Job 的额度，各运行时读并行度的接线计在 LG02、LG07、LG19 |
| SL 安全生命周期 | 执行授权策略（SL04）、安装登记与签名包（SL13、SL14）、受限模式（SL17）、许可合规（SL23） | 设备上编译的产物、下载的轮子与 Lake 依赖是工作区代码这一事实在各引擎上的落实；按制品的许可清点 |
| ST 存储 | 只读系统映像与装载（ST05、ST06）、已安装包与大件（ST07）、文件服务与命名空间（ST08、ST09） | 哪些引擎与工具进映像、哪些作可选包的清单；Mathlib 缓存这个包的内容与版本锁定（LG17） |
| NW 网络 | TLS 库与信任库（NW14、NW15）、pip、Lake、git 的联网接线（NW16） | pip 与 Lake 一侧的来源核对、离线仓库；CPython 的 `ssl` 模块对 TLS 库的要求（LG09） |
| LX Linux 兼容 | 兼容运行时、Linux 用户态、Linux 矩阵 | Linux 路径上 CPython、官方 Lean、Go 的验收内容与取哪一份构建（LG23） |
| FV、QE | 内核证明；兼容矩阵总账、许可分析、发布声明 | 无证明对象；本域各门的定义与运行，每版的支持范围说明（LG24） |
| kosmo（兄弟项目） | 编程应用、代码编辑器、终端视图、证明区域、受限画布的宿主 | 引擎与工具；诊断的位置与版本按 kosmo 的规则给出 |
| krino、kamp、kyklo（应用组件） | 形式化工作台应用；绘图与几何应用。三样都已立项登记，内容与版本到各自实例化时定（负责人 2026-11-16 已定，ADR-0052 决策 44） | 它们脚下的 Lean 工具链、三道门与 Lake；Lean 端口放哪个仓库未定，即上面的 LG-QA3 |
| kalyx（兄弟项目） | CAS 库；Python 绑定的语义规则与契约测试（kalyx 1.0） | 绑定的实现：LG13 在 1.1 的部分，归 krepi 实现（推荐默认，ADR-0052 决策 48 的 B3-10） |

**0.1 出口时的基线。** 计划态：0.1 出口时只有 Rust、C、C++ 的静态切片程序（`casxi-build@d09ad4e:plans/krepi-0.1.md:344`「冻结切片清单：3 个程序、≤40 个 API 名」），C++ 没有异常、RTTI 与 iostream；Job 的 worker 接口只有 Rust 的，`casxi-build@d09ad4e:plans/krepi-0.1.md:363`「C 头文件与语言引擎接入」留给后续版本（定稿里 worker 的 C 头文件计在 AP07，随「并行作业，Python 与 Lean 首样例」在 0.4）；没有可执行内存 capability，`casxi-build@d09ad4e:docs/decisions/0020-krepi-threat-model-integrity.md:53`「可执行页只来自启动包」，它的机制由 0.2 改到 0.4（负责人 2026-11-16 已定，ADR-0052 决策 37）。快照时这些实现任务都没有开工。已经做完的只有两样：执行权规则（ADR-0020）与一次主机链接面探测。探测只链接、不运行，量出首样例在 newlib 上缺的名字上界：Lean 的第二层缺 libc 与 POSIX 名字 145 个、pthread 49 个（`casxi-build@d09ad4e:progress/history/krepi/2026-11-09-f01-t02-batch2.md:47`「Lean 第二层 × newlib | 228 | 145 | 49」），CPython 缺 238 个与 37 个（`casxi-build@d09ad4e:progress/history/krepi/2026-11-09-f01-t02-batch2.md:51`「CPython × newlib | 304 | 238 | 37」）；Lean 的运行库另引用 C++ 运行库 97–101 个符号、libuv 65 个、GMP 39 个，后两项登记为发现 KD-67、KD-68（`casxi-build@d09ad4e:progress/projects/krepi-0.1.md:210`「目标全集没有交付 libuv 的条目」）。

旧树（冻结的原型）在这条线上没有任何引擎在目标上构建或运行过，留下的是固定源码的配置契约与审计：`casxi-system@ec8305c:docs/engine-pal.md:7`「neither a complete Python nor Lean PAL is implemented」；Go 的审计写 `casxi-system@ec8305c:docs/go-library-audit.md:56`「remain explicitly `NOT_RUN`」。可以当输入用的有：CPython 线程运行时要求的 libc 接口清单（`casxi-system@ec8305c:docs/cpython-thread-startup.md:18`「Casxi requires `CONDATTR_MONOTONIC`」）、原生轮子标签的规定、Lean 原生源码的依赖锁（`casxi-system@ec8305c:docs/engine-libraries.md:15`「GMP 6.3.0, libuv 1.53.0, mimalloc 3.4.4」）、Go 运行时对操作系统的要求清单、libffi 闭包对可执行映射的要求。旧树只作参考与搬运来源，其结果不计为 krepi 的证据。

**目标全集里属于本域的条目。** 本域 24 个代码里有 23 个挂在 8 个条目上，都还没有实例化；LG24 是每版例行、不挂条目。条目以「条目名」为引用单位，代码是其下的子功能键（负责人 2026-11-16 已定，ADR-0052 决策 20）；条目的版本号是归属，代码按自己的落点交付，早于归属版本的叫先行部分、晚于的叫余部（ADR-0052 决策 10）。

| 条目（归属版本） | 本域的代码与部分 | 位置 |
| --- | --- | --- |
| 「并行作业，Python 与 Lean 首样例」（0.4） | LG02（newlib 上的薄层与准入测量）、LG03、LG04；LG01（Python 与 Lean 的引擎和版本决定）在 0.2 | 本版；LG01 的那一部分是先行部分 |
| 「完整 C++、Go 与上游门」（0.8） | LG05、LG06、LG07、LG08 | 本版 |
| 「完整 CPython 生态」（0.8） | LG02（取消接线、标准流与额度告知）、LG09、LG10、LG11、LG12、LG13（文档、Job 与画布模块）、LG21；LG13（受控 I/O 模块）在 0.9，LG13（kalyx 的 Python 绑定）在 1.1 | 本版；0.9 与 1.1 的部分是余部 |
| 「Lean 与形式化工作台」（0.8） | LG01（形式化系统与版本的决定）、LG02（取消接线、标准流与额度告知）、LG14、LG15、LG16、LG17、LG21 | 本版 |
| 「终端、shell 与本机工具链」（0.8） | LG18、LG19、LG22 | 本版 |
| 「平台 ABI/SDK v1 稳定契约」（0.8） | LG10、LG15（真实 Python 与三门在发布配置上运行） | 本版 |
| 「Linux 兼容」（0.9） | LG23 | 本版 |
| 「采集、外设控制与小组件」（0.9） | LG20 | 本版 |
| 每版例行（工程基座与发布工程） | LG24 在 0.2、0.6、0.8、0.9 各一个同名的部分 | 不挂条目 |

这些条目在基线上的原文（基线上仍按现行四阶段写，括号里是定稿的归属版本）与本域直接有关的几句：

- **「并行作业，Python 与 Lean 首样例」（0.4）**的首样例一半：`casxi-build@d09ad4e:plans/krepi-target-scope.md:293`「首个 Python 与 Lean 垂直样例的引擎配置冻结、主机参考记录、Python 样例与主机 Lean→C 交叉编译的静态 ELF 样例在 QEMU 与 Pi 5 运行」；前提是一份无人承接的引擎与版本 ADR，旧候选是 `casxi-build@d09ad4e:plans/krepi-target-scope.md:293`「CPython 3.14.8 最小静态配置、MicroPython v1.27.0、Lean 4.34.1」。基线把它写成现行 0.2 的门的第三项（`casxi-build@d09ad4e:plans/krepi-target-scope.md:279`「Python 与 Lean 首个样例在 Pi 5 运行」）；定稿把它移到 0.4 的门第 1 项，并增写“经 Job 运行，可取消、可强杀，有内存画像”（负责人 2026-11-16 已定，ADR-0052 决策 5）。
- **「完整 C++、Go 与上游门」（0.8）**，四点：`casxi-build@d09ad4e:plans/krepi-target-scope.md:337`「C++ 异常、RTTI、iostream 与文件流」；上游测试门（Rust 与 C 的一半归 RT22）；`casxi-build@d09ad4e:plans/krepi-target-scope.md:337`「冻结名单的第三方源码移植」；Go 的四段，`casxi-build@d09ad4e:plans/krepi-target-scope.md:337`「Go 端口首个配置（`CGO_ENABLED=0`）」到 `casxi-build@d09ad4e:plans/krepi-target-scope.md:337`「netpoll 与 cgo、Go 标准库冻结包测试」。
- **「完整 CPython 生态」（0.8）**，五点：`casxi-build@d09ad4e:plans/krepi-target-scope.md:338`「原生 CPython 构建配方与按冻结标准库分区的运行报告」；`casxi-build@d09ad4e:plans/krepi-target-scope.md:338`「目标上的 venv、ensurepip 与 pip（离线 wheelhouse 与 TLS 索引，依赖的来源按锁定的摘要核对）」；`casxi-build@d09ad4e:plans/krepi-target-scope.md:338`「C/C++ 原生扩展在设备上构建与导入，冻结生态样例包」；完整配置下的场景；`casxi-build@d09ad4e:plans/krepi-target-scope.md:338`「导入授权由 PAL 执行」。
- **「Lean 与形式化工作台」（0.8）**，三点：`casxi-build@d09ad4e:plans/krepi-target-scope.md:339`「形式化系统与版本的负责人决定」；`casxi-build@d09ad4e:plans/krepi-target-scope.md:339`「冻结样例集在 QEMU 与 Pi 5 的 PF-C、PF-R、PF-K 三门」；Lake 工程，`casxi-build@d09ad4e:plans/krepi-target-scope.md:339`「含外部 git 依赖、extern C 库、共享库目标、动态插件与调用子进程的 Lake 脚本」。
- **「终端、shell 与本机工具链」（0.8）**的第三点：`casxi-build@d09ad4e:plans/krepi-target-scope.md:335`「设备本机 C/C++ 编译工具链（单一选定工具链，从只读系统映像装载）」，`casxi-build@d09ad4e:plans/krepi-target-scope.md:335`「在设备上编译、链接并运行固定样例」。条目的前两点（PTY 与 shell，RT19、RT20）作为先行部分在 0.7。
- **「平台 ABI/SDK v1 稳定契约」（0.8）**的最后一点：`casxi-build@d09ad4e:plans/krepi-target-scope.md:340`「真实 Python 与 PF-C→PF-R 加 PF-K 在发布配置上运行」。
- **「Linux 兼容」（0.9）**的后两点：`casxi-build@d09ad4e:plans/krepi-target-scope.md:351`「Linux 路径的 CPython」与 `casxi-build@d09ad4e:plans/krepi-target-scope.md:351`「官方 Linux aarch64 Lean/Lake 发行包经兼容层构建、运行与检查」。
- **「采集、外设控制与小组件」（0.9）**中语言的一面：`casxi-build@d09ad4e:plans/krepi-target-scope.md:354`「面向用户脚本的受控 I/O SDK：权限、时序、停止后安全态」与 `casxi-build@d09ad4e:plans/krepi-target-scope.md:354`「小组件脚本语言选型（能力目录以 Lua 为参考路线）」。
- **门**：基线的现行 0.4 的门含 `casxi-build@d09ad4e:plans/krepi-target-scope.md:328`「CAP-13、CAP-21 完整验收」与 `casxi-build@d09ad4e:plans/krepi-target-scope.md:328`「整机流程 4（编程与证明）」。负责人 2026-11-16 已定（ADR-0052 决策 5）两项能力分两条路径各验一部分：原生路径部分（解释器、标准库、与文档和 Job 的接合）在 0.8 的门第 2 项验收，两项能力在 0.8 只部分关闭；用 Linux 路径验收的部分（包安装、二进制扩展、官方 Lean 工具链）在 0.9 的门第 3 项关闭；整机流程 4 的设备收据是 0.8 的门第 3 项，锁 kosmo 编程与证明版的标签，是队尾门项：标签或证明工作台应用未到时移到 0.9 的首个检查点，并在 1.0 的联合验收里重验。
- **阶段划分的取舍**里与本域有关的两条。POSIX、glibc 与动态装载在基线上集中在现行 0.4，`casxi-build@d09ad4e:plans/krepi-target-scope.md:362`「代价是 0.2、0.3 期间 Python 只有首个样例」；定稿里它们是 0.7 的地基，语言生态在 0.8，所以 Python 只有首个样例的时段是 0.4 至 0.7（ADR-0052 决策 1）。`casxi-build@d09ad4e:plans/krepi-target-scope.md:365`「CPython、Lean 与工具链只需要大容量只读装载」；这一句读作“程序与库只需要只读、受校验的存储”，「完整 CPython 生态」「Lean 与形式化工作台」「终端、shell 与本机工具链」三个条目的前提补 0.6 的可写文件系统（推荐默认，ADR-0052 决策 48 的 B1-25）。

研究指出的条目写法上的缺口有三处（研究的整理）：CPython 条目的前提没有列 glibc、本机工具链与网络，而覆盖矩阵把它们列作 CAP-13 的前提；语言条目只写 QEMU 与 Pi 5、不写 CM5；小组件条目的正文还写着已移给 kosmo 的受限画布与绘制预算。处置：语言条目补前提、小组件条目按复核输入改写、平台适配层的四组要求写进首样例条目与原生生态的两个条目，是推荐默认（ADR-0052 决策 48 的 B2-44），即研究的 LG-QB8（推荐默认：ADR-0052 决策 48 的 B2-44）、LG-QB20（推荐默认：ADR-0052 决策 48 的 B2-44）与 LG-QB22（推荐默认：ADR-0052 决策 48 的 B2-44）；验收平台一项是 LG-QB9（已定：ADR-0052 决策 9），负责人已定 Pi 5 与 CM5 加官方 IO 板都跑全矩阵。

**复核输入。** 两节“0.2 前复核”的 51 行输入按负责人的决定在本轮写进条目、需求目录与覆盖矩阵（ADR-0052 决策 2、26）。改到本域的有六项（研究的整理），落点如下，各子功能的内容都按并入之后来写。

| 输入 | 内容 | 落在哪个子功能 |
| --- | --- | --- |
| 负责人 2026-11-08 已定输入第 2 项 | `casxi-build@d09ad4e:plans/krepi-target-scope.md:374`「R04 例 3 只验机制」，`casxi-build@d09ad4e:plans/krepi-target-scope.md:374`「完整的 Python/证明版本落在整机流程 4」 | LG10、LG15（流程 4 中 Python 与证明作业的完整版本：循环可停、输出有界、先取消再强杀、文档保留源内容与终态）；LG03 不为 R04 提供 Python 作业 |
| 负责人 2026-11-08 已定输入第 4 项 | `casxi-build@d09ad4e:plans/krepi-target-scope.md:376`「池的大小取 Job 授予的并行额度，不取 `available_parallelism()`」；这一项给「并行作业，Python 与 Lean 首样例」写的“0.2”随条目读作 0.4（推荐默认，ADR-0052 决策 48 的 B1-31） | AP07、KS06 主（KP16 已并入 KS03、KS06、KP11）；LG02（各引擎的线程池同样取额度）、LG19（构建工具的默认作业数） |
| kosmo 长期规划「采集、外设控制与小组件」 | `casxi-build@d09ad4e:plans/krepi-target-scope.md:391`「krepi 留脚本运行时的沙箱、脚本授权、安装登记与保存恢复，覆盖需求加 IF-26」 | AP23 主；LG20（解释器不含画布，只留运行时嵌入所需的钩子与状态保存的数据形式） |
| kosmo 新需求 | `casxi-build@d09ad4e:plans/krepi-target-scope.md:392`「内存压力信号（0.2」 | KM17 主；LG02（运行时作为客户：CPython 触发回收、Lean 与构建工具降并行度） |
| 集成入口与依赖方向 | `casxi-build@d09ad4e:plans/krepi-target-scope.md:393`「kosmo 的平台后端接口与应用模型同步冻结为 v1（B11）」 | AP19、RT23 主；LG10、LG15（真实 Python 与三门在发布配置上运行，是冻结的前提）；LG13（其他语言经 C ABI 客户端库接入） |
| 「原生 POSIX/GNU」与「Linux 兼容」 | `casxi-build@d09ad4e:plans/krepi-target-scope.md:389`「由 krepi 打包并审查许可」 | LX 主；LG23（Linux 路径的 CPython 取用户态自带的还是独立构建） |

研究另按条目名查了一遍：已定输入第 3 项（「整机验收」只验流程 1 的子集，定稿在 0.6）不涉及 Python 与证明；第 5、6 项与本域无关。研究不建议停用或改名任何条目；条目名保留为引用单位（ADR-0052 决策 20）。

**本域已定的决定。** 下列各条照用，不当作候选重提；研究认为有问题的写在有关代码的一节里。

- **Python 与设备本地的形式化是必需交付。** `casxi-build@d09ad4e:docs/decisions/0003-extensible-application-platform.md:25`「待定不表示功能可选，不能以 SDK 预留、主机演示或 checker-only 关闭目标」，并且 `casxi-build@d09ad4e:docs/decisions/0003-extensible-application-platform.md:25`「不默认改为远程服务」。
- **完整 CPython 必需，MicroPython 只是附加。** `casxi-build@d09ad4e:docs/decisions/0009-native-runtime-providers.md:24`「MicroPython 仅可提供附加轻量环境」；解释器、标准库、pip、包与原生扩展五层 `casxi-build@d09ad4e:docs/decisions/0009-native-runtime-providers.md:24`「分别建立配置、依赖、许可、接口和测试关系」。
- **提供者已选。** C++ 用 LLVM 的三件库（`casxi-build@d09ad4e:docs/decisions/0009-native-runtime-providers.md:20`「完整原生 C++ 采用 LLVM libc++/libc++abi/libunwind」）；Go 是真实的原生端口（`casxi-build@d09ad4e:docs/decisions/0009-native-runtime-providers.md:18`「Go 使用实际 GOOS=casxi/arm64 编译器与 runtime 移植」），`casxi-build@d09ad4e:docs/architecture/standard-library-support.md:27`「不能以 TinyGo、纯 Go 子集、禁用 cgo 或仅可链接的 Linux ELF 关闭最终目标」；原生 glibc `casxi-build@d09ad4e:docs/decisions/0009-native-runtime-providers.md:22`「不赋予 Linux/manylinux 二进制或 wheel 身份」。
- **引擎归引擎组件，适配归 krepi。** `casxi-build@d09ad4e:docs/decisions/0007-userspace-standard-libraries.md:35`「CAS、UI 和语言引擎的实现及组件测试留在对应仓库」；`casxi-build@d09ad4e:plans/krepi-target-scope.md:544`「krepi 交付 PAL、平台适配、构建配方与联合验收」。
- **执行权规则 E-B。** `casxi-build@d09ad4e:docs/decisions/0020-krepi-threat-model-integrity.md:51`「可写文件、匿名内存与 JIT 由持可执行内存 capability 的进程加执行权」，`casxi-build@d09ad4e:docs/decisions/0020-krepi-threat-model-integrity.md:51`「产生检查结论的 PF-K 不持有该 capability」；`casxi-build@d09ad4e:docs/decisions/0020-krepi-threat-model-integrity.md:52`「脚本是数据，解释执行由 0.2 的统一策略检查点与导入授权限制」。执行权的机制随 ADR-0020 决策 12 的修订由 0.2 改到 0.4（ADR-0052 决策 37），统一策略检查点仍在 0.2。
- **进程内的导入授权不是安全边界。** `casxi-build@d09ad4e:docs/decisions/0020-krepi-threat-model-integrity.md:29`「PAL 的导入授权只在进程不持可执行内存 capability、不跑不可信原生代码时成立，内核强制的边界是进程」。
- **语言生态的包是工作区代码。** `casxi-build@d09ad4e:docs/decisions/0020-krepi-threat-model-integrity.md:59`「wheel 与 Lake 依赖是工作区代码，执行按决策 7，来源完整性按各生态的机制（索引的 TLS、锁定的摘要）」。
- **0.2 的线程运行时建在 newlib 上。** 首样例因此要在 newlib 上补名字，`casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:133`「上界为 145 与 238 个」；改选要按护栏 1 办（`casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:176`「改选 0.2 线程运行时所建的 libc 会改变 0.2 的范围」）。首样例随条目到了 0.4，所建的仍是 0.2 交付的 newlib 线程运行时（RT05），glibc 要到 0.7。
- **取消与抢占建在上调上。** `casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:86`「Go 的信号安全点与异步抢占（DR32）由异步上调承载」，协作取消是 `casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:86`「运行中的引擎在安全点检查取消标志」。
- **基础工具名单不含编译工具链。** `casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:124`「不含设备本机的编译工具链」，它由本域另行选型。
- **稳定 ABI 的前提。** `casxi-build@d09ad4e:docs/decisions/0005-rust-microkernel.md:45`「稳定 ABI 仍需真实 Python 与本地编译、运行、检查链路验证」。
- **窗口与图形。** `casxi-build@d09ad4e:docs/decisions/0033-kosmo-long-term-plan.md:331`「文档内的工作进程不开窗口，只经文档区域与受限画布」；`casxi-build@d09ad4e:docs/decisions/0033-kosmo-long-term-plan.md:222`「完整 CPython 含 tkinter，Tk 的稳定版只有 X11 后端，所以 X11 要纳入」，而 X11 只在 Linux 路径上。
- **JIT 默认不做。** `casxi-build@d09ad4e:docs/architecture/cas-system-codesign.md:56`「JIT 仅在证明瓶颈和收益后提出单独变更」。
- **被否的候选（不重提）**：以 MicroPython、SDK 预留、主机演示或只做检查器关闭目标；从零重写标准库；只执行认证或登记的代码（那会让设备上编译的产物逐个签名）；把 wheel 与 Lake 依赖当作“包”经系统安装者验签；在线程运行时那一版直接做静态 glibc；把首样例移出阶段门（路线图复核否决；定稿里它随条目在 0.4 的门第 1 项）。
- **负责人 2026-11-16 定下、与本域直接有关的（ADR-0052）。** 十版结构，0.2 至 0.9、1.0 与条件版本 1.1（决策 1）；现行四道门的门项分到各版，首样例在 0.4 的门，CAP-13、CAP-21 两条路径各验一部分，整机流程 4 是 0.8 的队尾门项（决策 5）；Pi 5 与 CM5 加官方 IO 板都跑全矩阵（决策 9）；单核版与跨核版不晚于下一版（决策 11）；内核入口的收口线在 0.8 的门，会新增内核入口的题最晚在 0.8 实例化之前问（决策 15）；测量与诊断用的构建可以另做（决策 19）；条目名保留为引用单位（决策 20）；46 个条目各在哪一版（决策 22）；按阶段号写的时点与锚的读法（决策 25）；追踪设施全部进产品镜像（决策 33）；两项 Linux 装载属性前移到 0.8（决策 36）；执行权、地址空间复制与写时复制由 0.2 改到 0.4（决策 37）；六样组件现在立项并登记，krino、kamp、kyklo 在其中（决策 44）；配对的含义（决策 40）；1.0 的范围与 1.1 的内容（决策 46、47）；0.1 阶段门的增量复查清单（决策 50）；还没有问的各批题到各自的时点再问（决策 52）。推荐默认（决策 48）里与本域有关的有：B4-03（原生 Go 与原生 Lean 留在 1.0 之内，排在原生个性的最后，所在版本实例化之前复核一次）、B4-04（1.0 的语言集合）、B3-10（kalyx 的 Python 绑定归 krepi 一侧实现，排在 1.1）、B2-44（语言条目补前提等）、B1-25（三个条目的前提补 0.6 的可写文件系统）与 B1-31（已定输入第 4 项随条目读作 0.4）。

研究列出明确留到以后、落在本域的决定，现在的去向如下：首样例的 Python 引擎与版本、Lean 版本（`casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:164`「0.2 的 Python 引擎与版本、Lean 版本」）是 LG01 在 0.2 的部分，题在 0.2 实例化时问（目标全集 0.2 一节的 Q-070）；libuv 与 GMP 的来源由 0.4 实例化的计划变更提问（目标全集 0.4 一节的 Q-066）；本机工具链的选型由 0.8 实例化的计划变更提问（目标全集 0.8 一节的 Q-104），形式化系统及版本是 LG01 在 0.8 的部分；上游测试通过线、第三方名单与生态样例包名单的写法随本域的技术默认 B-24 在 0.2 实例化时确认，名单本身照条目原文由负责人确认（两个条目都在 0.8）；小组件脚本语言与 IF-26 的规定者（`casxi-build@d09ad4e:docs/architecture/interfaces.md:67`「IF-26 的规定者未定」）由 0.9 实例化的计划变更提问（目标全集 0.9 一节的 Q-114）；拆仓复核 OD-K11 连同移植与配方放在哪个仓库由 0.2 实例化的计划变更提问（目标全集 0.2 一节的 Q-065）；系统在各生态里的名字是 RT-QA6（0.2 实例化时问：目标全集 0.2 一节的 Q-067）。

**子功能清单。** 代码、名称、所挂条目与落点照代码目录页；跨版的代码各部分的名字与交付见各节的“版本落点”。

| 代码 | 名称 | 所挂条目 | 落点 |
| --- | --- | --- | --- |
| [LG01](#lg01-引擎选型版本基线与组件归属) | 引擎选型、版本基线与组件归属 | 「并行作业，Python 与 Lean 首样例」「Lean 与形式化工作台」 | 0.2、0.8 |
| [LG02](#lg02-平台适配层与运行时准入) | 平台适配层与运行时准入 | 「并行作业，Python 与 Lean 首样例」「完整 CPython 生态」「Lean 与形式化工作台」 | 0.4、0.8 |
| [LG03](#lg03-python-首样例) | Python 首样例 | 「并行作业，Python 与 Lean 首样例」 | 0.4 |
| [LG04](#lg04-lean-首样例与运行库依赖) | Lean 首样例与运行库依赖 | 「并行作业，Python 与 Lean 首样例」 | 0.4 |
| [LG05](#lg05-完整-c-运行库) | 完整 C++ 运行库 | 「完整 C++、Go 与上游门」 | 0.8 |
| [LG06](#lg06-c-上游测试门与第三方源码移植) | C++ 上游测试门与第三方源码移植 | 「完整 C++、Go 与上游门」 | 0.8 |
| [LG07](#lg07-go-原生端口首个配置与运行时核心) | Go 原生端口：首个配置与运行时核心 | 「完整 C++、Go 与上游门」 | 0.8 |
| [LG08](#lg08-go-的网络轮询cgo标准库测试门与板上工具链) | Go 的网络轮询、cgo、标准库测试门与板上工具链 | 「完整 C++、Go 与上游门」 | 0.8 |
| [LG09](#lg09-原生-cpython-的构建与标准库分区) | 原生 CPython 的构建与标准库分区 | 「完整 CPython 生态」 | 0.8 |
| [LG10](#lg10-cpython-的导入授权worker-剖面与会话) | CPython 的导入授权、worker 剖面与会话 | 「完整 CPython 生态」「平台 ABI/SDK v1 稳定契约」 | 0.8 |
| [LG11](#lg11-venvpip包来源与轮子标签) | venv、pip、包来源与轮子标签 | 「完整 CPython 生态」 | 0.8 |
| [LG12](#lg12-原生扩展的构建与生态样例包) | 原生扩展的构建与生态样例包 | 「完整 CPython 生态」 | 0.8 |
| [LG13](#lg13-第一方-python-模块与-kalyx-绑定) | 第一方 Python 模块与 kalyx 绑定 | 「完整 CPython 生态」 | 0.8、0.9、1.1 |
| [LG14](#lg14-原生-lean-工具链的移植) | 原生 Lean 工具链的移植 | 「Lean 与形式化工作台」 | 0.8 |
| [LG15](#lg15-证明三门与证明进程的分权) | 证明三门与证明进程的分权 | 「Lean 与形式化工作台」「平台 ABI/SDK v1 稳定契约」 | 0.8 |
| [LG16](#lg16-lake-工程的设备上构建与离线重建) | Lake 工程的设备上构建与离线重建 | 「Lean 与形式化工作台」 | 0.8 |
| [LG17](#lg17-大型证明库的预编译缓存) | 大型证明库的预编译缓存 | 「Lean 与形式化工作台」 | 0.8 |
| [LG18](#lg18-设备本机-cc-工具链) | 设备本机 C/C++ 工具链 | 「终端、shell 与本机工具链」 | 0.8 |
| [LG19](#lg19-构建工具闭包与其他语言的本机工具链) | 构建工具闭包与其他语言的本机工具链 | 「终端、shell 与本机工具链」 | 0.8 |
| [LG20](#lg20-小组件脚本语言与解释器) | 小组件脚本语言与解释器 | 「采集、外设控制与小组件」 | 0.9 |
| [LG21](#lg21-运行时生成代码jitlibffi-闭包与执行权的使用) | 运行时生成代码：JIT、libffi 闭包与执行权的使用 | 「完整 CPython 生态」「Lean 与形式化工作台」 | 0.8 |
| [LG22](#lg22-调试与剖析支持) | 调试与剖析支持 | 「终端、shell 与本机工具链」 | 0.8 |
| [LG23](#lg23-linux-路径上的语言生态验收) | Linux 路径上的语言生态验收 | 「Linux 兼容」 | 0.9 |
| [LG24](#lg24-上游跟进许可核对与支持范围声明) | 上游跟进、许可核对与支持范围声明 | 每版例行（工程基座与发布工程） | 0.2、0.6、0.8、0.9 |

**服务层与个性。** 按研究的跨域整理对两条生态路线的划分，本域没有属于服务层的子功能。只属**原生个性**的是 LG05 至 LG12、LG14 至 LG19、LG21。属 **Linux 个性**的是 LG23。LG03、LG04 是 newlib 加线程的配置上的样例，不属任何个性。LG01、LG02、LG13、LG20、LG22、LG24 跨两边：其中 LG13 的第一方模块在 Linux 路径上能不能用，取决于兼容环境里有没有调用第一方服务的通路，这是 AP-QA5（0.8 实例化时问：目标全集 0.8 一节的 Q-107）。定稿里原生个性的地基在 0.7、语言生态在 0.8，Linux 个性在 0.9（ADR-0052 决策 1）。

## 域内共同约定

下面十四条对本域每个子功能都成立，各子功能不再重复；后文写“约定 n”即指这里。前十二条出自 ADR、架构契约与 krepi 的规则文件，第 13、14 两条是这组文档共同的写法。

1. **必需交付不能被替代。** 预留接口、主机演示、只有检查器、远程计算、MicroPython 子集都不关闭目标（`casxi-build@d09ad4e:docs/architecture/runtime-integration.md:7`「不能以预留接口代替」）；候选失败时 `casxi-build@d09ad4e:docs/architecture/runtime-integration.md:74`「必需功能仍保持未完成，不改名为“预留支持”」。
2. **语言不进内核，也不加专用系统调用。** 运行 Python、检查证明都是经 Job 的服务请求；`casxi-build@d09ad4e:docs/decisions/0005-rust-microkernel.md:25`「C/汇编语言运行时和本机产物留在受限 EL0 域」；证明产物 `casxi-build@d09ad4e:docs/architecture/microkernel.md:102`「任意 native 二进制不能进入 EL1 或可信 SAS 域」。
3. **内核强制的边界是进程。** 解释器里的导入检查、外层的 Rust 包装都不算隔离（`casxi-build@d09ad4e:docs/architecture/runtime-integration.md:34`「外层 Rust 包装不把 FFI 变为语言隔离证明」）；要隔离不可信的原生代码只能分进程，授权落在交给 worker 的命名空间与会话句柄上。
4. **缺口公开，样例不缩小目标。** 过渡配置的限制写进每版的支持范围说明（`casxi-build@d09ad4e:docs/decisions/0007-userspace-standard-libraries.md:42`「未实现接口保留为缺口，不能按单个样例裁减既定目标」）；`casxi-build@d09ad4e:docs/architecture/runtime-integration.md:15`「不能把有限样例通过外推为任意第三方包已兼容」。
5. **四种环境分别验收。** 主机、交叉链接、QEMU、板上各记各的；`casxi-build@d09ad4e:docs/architecture/runtime-integration.md:9`「与设备上的 Python 解释器是两件事」说的是开发机上的 Python 环境；主机参考记录不是设备验收。本文各节写“Pi 5”的验证，都指登记实验台按 CI 制品取得、入库可取的 HIL 收据（护栏 4，`casxi-build@d09ad4e:plans/krepi.md:119`「只认 CI 或 HIL 产出、入库可取的收据」）；Mac 上的本地运行只作诊断。必需门不因换板降低（`casxi-build@d09ad4e:docs/architecture/hardware-platform.md:15`「必需门不降低」）。0.5 起各版的矩阵与完整场景门项在 Pi 5 与 CM5 加官方 IO 板上都跑（负责人 2026-11-16 已定，ADR-0052 决策 9），本域在 0.8、0.9 的验收照此写板型。
6. **配置冻结写在实现任务的第一条判据，不设全局审计。** `casxi-build@d09ad4e:docs/governance/task-scoping.md:42`「不另设全局前置审计」。旧树的教训是审计滑向移植而没有可装补丁的目标运行时，所以每个语言子功能都以“目标上已有可运行的 C 库与线程”为开工前提。
7. **不提供假成功。** `casxi-build@d09ad4e:docs/architecture/runtime-integration.md:53`「不提供假 pthread/锁成功桩」；随机来源不足时 `casxi-build@d09ad4e:docs/architecture/runtime-integration.md:52`「随机来源不足时明确失败，不伪装可靠熵源」；本系统没有的接口在构建期就探测为不可用。
8. **异常与非局部跳转不跨语言边界乱走。** `casxi-build@d09ad4e:docs/architecture/runtime-integration.md:49`「异常/非局部跳转在适配层收束，不跨未设计的 Rust 栈帧」；C++ 的展开只在已支持的用户栈之内（`casxi-build@d09ad4e:docs/architecture/standard-library-support.md:112`「异常展开只在已支持的用户栈/ABI 边界内进行，不跨 SVC/IPC 或未经设计的 FFI」）。
9. **预算归同一主体，运行时的自报不算配额。** `casxi-build@d09ad4e:docs/architecture/standard-library-support.md:93`「不能复制预算」；各运行时的线程池、垃圾回收线程与子进程都记在所属 Job 上；线程池的大小取 Job 授予的额度（`casxi-build@d09ad4e:plans/krepi-target-scope.md:376`「池的大小取 Job 授予的并行额度」）。
10. **设备上产生的代码是工作区代码。** 设备上编译的产物、下载的轮子、Lake 依赖都要持可执行内存 capability 的进程才能执行，受限模式撤回；检查证明的进程永不持有它（`krepi@ab35317:docs/security.md:368`「The worker that checks proofs never holds the capability」）。来源完整性靠各生态的锁定摘要，不经系统安装者验签。
11. **验证分级。** 本域组件都在 `casxi-build@d09ad4e:plans/krepi.md:203`「SDK、移植与工具：A0–A1」；不产生规格与证明义务。证明检查器是检查结论在逻辑上的可信基（`casxi-build@d09ad4e:docs/decisions/0020-krepi-threat-model-integrity.md:28`「checker 是证明结论的逻辑可信基」），但不是 krepi 的证明对象；应用侧的 Lean 与内核证明用的 Lean 分别验收（`casxi-build@d09ad4e:docs/decisions/0008-kernel-formal-verification.md:18`「不替代应用侧的 Lean/Lake 集成」）。
12. **固定源、按制品附许可、三套配置分开。** 每个引擎与依赖固定版本与摘要，`casxi-build@d09ad4e:plans/krepi-target-scope.md:187`「每个制品附自己的许可声明，按制品核对」；原生与 Linux 兼容各自构建与测试（`casxi-build@d09ad4e:docs/architecture/standard-library-support.md:121`「原生与 Linux 兼容目标分别构建和测试」）；不为让依赖编译而伪装成 Linux。
13. **公开仓库。** 写进公开仓库（krepi 的契约、域页与组件文档）的只写技术内容，不写私有仓库名、条目名、代码、计划与任务编号和决定经过；本文可以引公开仓库，公开仓库不引本文。`application-services` 域页在该域第一项工作开工时写（`krepi@ab35317:docs/domains/README.md:12`「A domain page is written when the first work in its domain starts」），CPython、Lean 与 Lake 的集成属这一页；研究建议改写的公开 README 里“完整的 CPython 生态”一类的说法（见 LG24）同样照这一条写。
14. **版本的写法。** 版本号一律是十版结构的号：0.2 至 0.9、1.0 与条件版本 1.1（负责人 2026-11-16 已定，ADR-0052 决策 1）。0.2 起的版本只写版本与部分，不写任务编号；提到 0.1 的任务时写阶段计划里定义过的完整编号，如 `krepi/0.1/F01/T02`。跨项目的条目与版本带项目名，如 kosmo 的编程与证明版、kalyx 1.0、kyto 的软件侧需求。研究原来按现行四阶段写的建议只在各节“版本落点”与少数对照句里出现，写作“现行 0.x”；读法见共用约定页的 [版本落点](../krepi-target-foundations.md#版本落点)。

**本文的用语与读法。** EL0 是用户态，EL1 是内核态。capability 是内核签发的权限句柄。A0 至 A4 是 krepi 的五个验证等级（测试、需求与契约、可执行规格、精化证明、组合），等级照代码目录页。“引擎”指一门语言的实现本身（CPython 解释器、Lean 的编译器与检查器、Go 的编译器与运行时）；“移植”指让引擎在本系统上构建并运行所需的改动；PAL（平台适配层）指引擎与系统之间的那层适配代码。“首样例”指「并行作业，Python 与 Lean 首样例」（0.4）里的第一个 Python 样例与第一个 Lean 样例，是 0.4 的门第 1 项。PY 与 PF-C、PF-R、PF-K 是运行时契约规定的四道验收门：真实 Python、证明的编译、运行、检查。Lake 是 Lean 的构建工具，Mathlib 是 Lean 的数学库，`.olean` 是 Lean 编译出的模块文件。轮子（wheel）是 Python 的二进制包格式，“平台标签”是轮子文件名里表示它能装在什么系统上的那一段，manylinux 是 Linux 上通用的一类平台标签。libc++、libc++abi、libunwind 是 LLVM 项目的 C++ 标准库、C++ ABI 库与栈展开库。GOOS 是 Go 工具链里表示目标操作系统的名字，cgo 是 Go 调用 C 代码的机制。JIT 指运行时生成机器码。W^X 指一页内存不同时可写与可执行。“上调”是内核把一个事件交给同一线程的用户态处理函数、处理完再返回的机制（ADR-0034 决策 5）。“服务层”“原生个性”“Linux 个性”是研究的跨域整理的用语：服务层指两条生态路线共用的 EL0 服务，原生个性指 glibc 的原生移植及其上的移植，Linux 个性指兼容运行时与固定版本的 Linux 用户态。KD-nn 是 0.1 状态页“发现登记”的编号；OD-Knn 与旧编号对照里的 OD-nn 是待负责人决定的事项的编号。旧树指冻结的 casxi-system，只作参考与搬运来源，其结果不计为 krepi 的证据。“研究推算”是研究自己的算式，“研究的判断”是研究的读法，都不是已定事项；凡依赖 0.1 的速度的结论，都要在 0.1 阶段门的增量复查时再核对（ADR-0052 决策 50），下文不逐处重复。

**状态的分类（按多核设计）。** 本域的状态都在 EL0 进程里，分三类。(a) 每线程：解释器的线程状态、Go 的 M 与它登记的上调区、C++ 的异常状态与线程局部析构表、Lean 任务线程的栈。(b) 每进程：解释器与模块表、垃圾回收堆、Go 的调度器与堆、Lean 的环境与映射进来的 `.olean`、已装入的扩展与插件表；由进程内多个线程并发访问，各引擎自带锁（CPython 的全局解释器锁、Go 的调度器锁、Lean 的任务管理器），本域不改它们的并发设计。(c) 每作业或每环境：工作目录里的虚拟环境、构建产物与缓存，归文件服务管，多个进程经文件语义并发。本域没有内核状态，也没有“先单核、后跨核”的分期：线程、futex 与上调的单核版在 0.2、跨核版在 0.3（ADR-0052 决策 11），本域最早在目标上运行的是 0.4 的首样例，用到时两版都已齐备；本域只要求每个子功能在四核镜像上验收一遍，并且“一个作业内并行”与“多个作业并行”分开记（`casxi-build@d09ad4e:docs/decisions/0006-required-multicore-parallelism.md:22`「不能据此声称一个作业内已实现并行」）。

## 子功能

### LG01 引擎选型、版本基线与组件归属

**功能描述**

本子功能交付几份决定与随之而来的固定清单：首样例用哪个 Python 引擎与版本、应用一侧用哪个 Lean 版本；「Lean 与形式化工作台」的形式化系统与版本（含库集）；各引擎钉住哪一版、多久刷新；引擎的移植补丁与配方放在哪个仓库、引擎组件叫什么；系统名在各语言生态里的写法（`sys.platform`、轮子标签、GOOS）；1.0 的语言集合。层次：工具（决策任务与配方）。所挂条目有两个：引擎与版本的决定是「并行作业，Python 与 Lean 首样例」（归属 0.4）的前提栏所要的 ADR，本代码在 0.2 交付它，是条目的先行部分；形式化系统的决定是「Lean 与形式化工作台」（归属 0.8）的第一点，本代码在 0.8 交付它，是条目在归属版本里的内容。仓库归属、命名与语言集合是条目里没有的新增内容，研究建议写进首样例条目的前提栏。边界：系统名本身由 RT03 定，即 RT-QA6（0.2 实例化时问：目标全集 0.2 一节的 Q-067），本子功能只把它落到各语言；拆仓的总决定是 OD-K11。

**示例**

引擎 ADR 写明“首样例用某一版 CPython 的最小静态配置；应用用的 Lean 取某一版，它与证明工具链钉的 v4.35.0 是两条线，各自升级”。负例一：选 MicroPython 作首样例不改变 0.8 的完整 CPython（`casxi-build@d09ad4e:docs/architecture/runtime-integration.md:11`「MicroPython 只承担可选轻量运行环境」）。负例二：krepi 的子模块锁到一个私有仓库的提交，别人取不到，违反 `casxi-build@d09ad4e:docs/governance/submodules.md:37`「确保所有子模块提交可从所记录来源取得」。负例三：ADR 只写“Lean”不分两条线，证明工具链升级时把应用一侧的版本一起带走。

**理论基础**

选型的两条轴是“与最终目标同一个引擎”还是“先用小的”，以及“钉住”还是“跟随上游”。上游的节奏差别很大：CPython 每年一个功能版本，Go 每半年一版，Lean 每月一版而 Mathlib 一个月内就锁到下一个候选版（研究的跨域整理）。钉住省跟进，但 Lean 的库缓存只对钉住的那一版有效。

**实际应用**

- Haiku 同时为六个 CPython 版本各带一份补丁集，大小稳定；FreeBSD 的 Lean 移植在上游发版次日跟上（研究的跨域整理）。跟进本身不贵，贵在第一次。
- BeeWare 为 iOS 与 Android 维护的轮子构建集合 Mobile Forge 有 26 个配方 [L10]（实测），它的说明写“we are no longer actively working on this project”，理由是上游的构建工具已能直接产出 iOS 轮子 [L10]（已核对）：平台进了上游的支持等级之后，树外的集合可以退役；进不了的要一直带着。
- Termux 在 Android 上维护 2,235 个包的配方，Python 一项带 12 个补丁 [L9]（实测）；Pyodide 的配方仓库有 332 个包目录 [L11]（实测；研究的跨域整理所引的 255 是提案当时的数）。
- 教训（旧树）：`casxi-build@d09ad4e:progress/history/krepi/2026-11-03-refoundation.md:96`「审计滑向移植」，引擎没选定就开始逐模块审计，没有可装补丁的目标。

**接口与结果**

对各语言子功能：固定的版本、摘要与配置名。对 kalyx：引擎选定这件事（`casxi-build@d09ad4e:plans/krepi-target-scope.md:547`「把 Python 引擎的选型交给 System」，这句引的是已归档的旧文，应改指现行的 kalyx 目标全集，即研究的 LG-QB19（推荐默认：ADR-0052 决策 48 的 B2-44））。对 krino：Lean 版本与端口所在的仓库；krino 的范围页把“哪个仓库放 Lean 引擎端口”列为没有记下的事，已入库的 kosmo 研究也这样记：`casxi-build@d09ad4e:docs/research/kosmo-target/c-controls.md:1112`「Lean 引擎端口的归属未定」。交付物：两份负责人 ADR、版本基线表、仓库归属与命名表。涉及 CAP-13、CAP-21、IF-14。

**前置条件**

已定：引擎源码归引擎组件（`casxi-build@d09ad4e:plans/krepi.md:7`「语言引擎源码及其组件测试归各自仓库」）；第三方移植入库时 `casxi-build@d09ad4e:plans/krepi.md:35`「先分出一个移植与配方仓库」；Lean 与 Lake 的联合验收属 krepi（`casxi-build@d09ad4e:docs/governance/repositories.md:34`「Lean/Lake 在 krepi 上的联合验收属于 krepi」）；krino、kamp、kyklo 与另三样组件现在立项并登记，内容与版本到各自实例化时定（负责人 2026-11-16 已定，ADR-0052 决策 44）。1.0 的语言集合是 Rust、C、C++、Go、Python、Lean 加一门小组件脚本语言，TI-Basic、Java 与“可扩展其他语言”不在 1.0，是推荐默认（ADR-0052 决策 48 的 B4-04），即研究的 LG-QB2（推荐默认：ADR-0052 决策 48 的 B4-04）。kalyx 的 Python 绑定归 krepi 一侧实现、排在 1.1（推荐默认，ADR-0052 决策 48 的 B3-10），即研究的 LG-QA11（推荐默认：ADR-0052 决策 48 的 B3-10）；kalyx 一侧现在没有值映射可依，它的文字写 `casxi-build@d09ad4e:plans/kalyx-target-scope.md:411`「绑定实现与引擎选定在 1.0 之后」，所以引擎 ADR 不含任何 CAS 一侧的映射。

还没有定的有三件。

- **首样例用哪个 Python 引擎**，即 LG-QA1（0.2 实例化时问：目标全集 0.2 一节的 Q-070）。研究比较过三种做法：CPython 的最小静态配置，与 0.8 是同一个引擎，移植经验延续，C 库的缺口在机制定型前暴露，代价是 newlib 上要补的名字多（按 Linux 配置量的上界是 238 个）；MicroPython，补名很少（探测里只缺 2 个移植层钩子），但它不满足 CAP-13、经验不延续，采用前要过契约列的七项验证；两个都做，MicroPython 保门、CPython 作不进门的探针，工作量最大、风险最小。研究的推荐是第一种，以一次按 newlib 真实头文件的“只构建”试验为前提；试验显示补名超出首样例所在一版的承受范围时退到第三种。理由：首样例的价值在提前暴露缺口；小内存不是本设备的约束（空解释器约 15 MB，研究的跨域整理）。受影响的是首样例条目与它的前提栏、RT05 的补名范围，以及 kalyx 与 kosmo 在等的引擎 ADR。
- **引擎的移植补丁与配方放在哪个仓库**，即 LG-QA3（0.2 实例化时问：目标全集 0.2 一节的 Q-065），题面里连带 OD-K11 的拆仓触发条件 2 怎样读。研究比较过三种做法。第一种，先放 krepi 单仓的一个目录，到阶段边界按 OD-K11 复核：现在不用建仓，补丁与 krepi 同版，别的项目要引用只能引 krepi；但第一批上游补丁入库本身就满足拆仓触发条件 2，而该条写的是 `casxi-build@d09ad4e:plans/krepi.md:35`「第三方移植准备入库，此时先分出一个移植与配方仓库」，取这一种等于由负责人把这一条读作“登记发现、到阶段边界再拆”（同一节的引言写“决定之前保持单仓”，两句有张力），要在 OD-K11 的决定里写明。第二种，在第一批上游补丁入库之前建一个公开的移植与配方仓库，sysroot 的第三方移植与各引擎的平台补丁、构建配方都放它、不按上游分开，krepi 以子模块锁它：照触发条件 2 的字面办，最早在 0.2 就多一个要命名、要管的公开仓库。第三种，按组件分仓：CPython 进新的 Python 组件仓库（要负责人命名，候选名 `casxi-python` 不符合产品名规则，仓库也没有建），Lean 端口进 krino，其余（libuv、GMP、libc++ 的补丁）进移植与配方仓库：与 ADR-0007 决策 6“引擎实现及组件测试留在对应仓库”字面最合，也是路线图复核那张表的分法，但仓库最多，krino 是私有仓库，要在 krepi 锁定它之前转公开，并先有计划（研究的整理）。研究的推荐是第二种，在第一批上游补丁入库之前建仓；Python 组件与 Lean 端口的仓库日后立项时，引擎本身的移植源码按 ADR-0007 决策 6 移过去，平台适配与配方留在移植与配方仓库。理由：这是已定的触发条件 2 的字面做法（ADR-0019 决策 1）；路线图复核对这个仓库的建议是“一个仓库，不按上游分开”，时点是“最早 0.2 若要带上游补丁”；第一种要负责人另作读法；第三种的两个前提（krino 转公开、Python 组件命名）现在都没有。RT 域的 RT-QB3（0.2 实例化时问：目标全集 0.2 一节的 Q-065）推荐的是第一种做法，两域的推荐不一，同在 Q-065 里由 0.2 实例化的计划变更一并提问。受影响的是 OD-K11、仓库地图、krino 范围文档的开放问题与各语言条目。
- **两条 Lean 版本线的写法**：研究的推荐是引擎 ADR 把应用用的 Lean 版本与证明工具链的 Lean 分两行写、各自升级，即 LG-QB1（0.2 实例化时问：目标全集 0.2 一节的 B-24），随本域的技术默认这一组在 0.2 实例化时确认。

**工程要点**

- 引擎 ADR 的输入除了链接面探测的上界，还应有一次“只构建”的试验：把候选引擎按 newlib 的真实头文件配置一遍，得到实际缺的名字（探测是按 Linux 配置编译的，所以是上界）。
- 两份 ADR 之间的关系要写明：0.2 选的引擎就是 0.8 完整 CPython 的引擎（首样例在 0.4），还是 0.8 实例化时重选版本。研究的推荐是前者，只钉功能版本、不钉补丁版本。
- 语言集合：能力目录写 `casxi-build@d09ad4e:docs/product/capabilities.md:43`「可扩展其他语言」，标准库支持页写 `casxi-build@d09ad4e:docs/architecture/standard-library-support.md:89`「Java 等其他语言运行时仍按后续产品需求决定」；1.0 的集合照上面的推荐默认写明，以后的语言按产品需求另议。
- 状态分类：只有构建期数据；多核无关。
- 规模（研究推算）：2–3 个决策任务（casxi-build 的批次 4–6 个，krepi 的 PR 1–2 个）。

**验证方法**

ADR 的判据：试构建记录、版本与摘要表、命名在真实配置脚本里走通一遍（`casxi-build@d09ad4e:docs/decisions/0009-native-runtime-providers.md:22`「原生工具链名称必须通过真实编译器、配置脚本与包元数据移植落实」）。等级：A0。

**版本落点**

- **0.2：Python 与 Lean 的引擎和版本决定。** 交付首样例的 Python 引擎与版本、应用一侧的 Lean 版本的负责人 ADR，连同运行库在 newlib 上的试构建、版本基线与刷新规则、仓库归属与命名表，作为「并行作业，Python 与 Lean 首样例」的先行部分。
- **0.8：形式化系统与版本的决定。** 交付「Lean 与形式化工作台」所要的形式化系统与版本（含库集）的负责人 ADR，排在该条目实例化的队首，三道证明门与 Lake 工程按它选的版本冻结。

依赖满足的最早时点：引擎与版本 ADR 不依赖任何实现，最早现在就能做；形式化系统 ADR 在「Lean 与形式化工作台」实例化之前。研究原来的建议是引擎与版本 ADR 在现行 0.2 首样例实例化时排在队列前部，形式化系统 ADR 在现行 0.4 相应条目实例化之前，照现行落点。定稿把引擎与版本的决定留在 0.2，不随条目移到 0.4，理由是引擎与版本的 ADR 排在 0.2（kalyx 与 kosmo 都在等），连同运行库在 newlib 上的试构建（ADR-0052 决策 1）；形式化系统的决定照阶段对照随「Lean 与形式化工作台」落在 0.8（ADR-0052 决策 22）。

**风险**

ADR 无人承接而拖到首样例开工；选了版本之后上游已走出很远：目标全集记的旧候选是 CPython 3.14.8 与 Lean 4.34.1，到 2026-11 上游已有 CPython 3.15.2 与 Lean 4.35.0，Mathlib 主干已锁到 4.36 的候选版（研究的跨域整理），ADR 不能照抄旧候选。仓库归属定得晚，第一批补丁就落在 krepi 单仓里，与拆仓触发条件 2 的字面相抵（LG-QA3）。缓解：ADR 写刷新规则与“取实例化当时的功能版本”；归属问题与 OD-K11 合成一份决定，在第一批上游补丁入库之前答。

### LG02 平台适配层与运行时准入

**功能描述**

平台适配层（PAL）是引擎以为自己在用的操作系统接口与本系统真实服务之间的那层代码。运行时契约列了七类边界：分配与垃圾回收和栈、C/C++ ABI 与异常、文件与模块和产物、标准流、时间与随机、线程与锁和线程局部存储、装载与子任务（`casxi-build@d09ad4e:docs/architecture/runtime-integration.md:42`「PAL 先按真实引擎和标准库需要实现以下接口」）。本子功能交付这七类在两个时点的落实，以及“准入”的测量。首样例时（0.4）：newlib 加线程之上的薄层；Job worker 的 C 头文件由 AP07 承接，本代码只用它（研究写时它同列在本代码与 AP07 两处，只计一次）。glibc 到位之后（0.7 交付 glibc，本代码的这一部分在 0.8）：七类里的大部分就是 C 库本身，PAL 收缩为四样：取消标志的接线、标准流会话、导入授权的入口（LG10）、把 Job 的额度告诉运行时。各引擎读并行度的接线由本代码承接，KS13 只留并行度的定义与子进程的预算继承。层次：库。所挂条目有三个：前一部分是「并行作业，Python 与 Lean 首样例」（归属 0.4）在归属版本里的内容；后一部分是「完整 CPython 生态」与「Lean 与形式化工作台」（都归属 0.8）在归属版本里的内容。七类边界在条目里没有逐项文字，研究建议写进这三个条目，定稿照此处置（见前置条件）。边界：worker 的授权规则与 Job 协议在 AP04、AP11；C 库在 RT。

**示例**

取消：用户按停止，Job 服务请求一次异步上调；PAL 的处理函数只置一个标志并返回；解释器在下一个安全点看到标志，抛出语言级的中断异常，worker 以“已取消”结束。负例一：引擎在一段不检查标志的原生循环里，宽限期满后被强杀，报告的是“被终止”而不是“已取消”。负例二：C 库的 `longjmp` 试图跨过 Rust 写的 worker 外壳，被适配层的边界拦住。负例三：worker 申请 16 个线程而 Job 只给 2 个，运行时读到的处理器数是 2。

**理论基础**

三条。安全点：只有引擎自己知道何时状态一致，所以取消是“请求加轮询”，内核抢占不能代替。所有权：跨语言边界的对象谁分配谁释放（`casxi-build@d09ad4e:docs/architecture/runtime-integration.md:48`「不得跨 Rust/C 边界任意释放对象」）。额度：运行时自报的并行度不是配额（约定 9）。

**实际应用**

- CPython 的上游文档按平台写可用性：WebAssembly 平台上 [L2]“Any Python standard library module that uses processes, threading, networking, signals, or other forms of inter-process communication (IPC), is either not available or may not work”（已核对）。一个没有信号与进程的平台也能承载受支持的 CPython，说明适配层可以很窄，前提是如实标出缺口。
- 三种运行时都有“由外部告知并行度”的入口：Python 3.13 的 `PYTHON_CPU_COUNT`“overrides the return values of `os.cpu_count()` and `os.process_cpu_count()`”[L5]（已核对）；Go 1.25 起，容器的 CPU 限额低于处理器数时 [L15]“`GOMAXPROCS` will default to the lower limit”，并周期性更新（已核对；只在 Linux 上读 cgroup）；Lean 的线程池大小取环境变量 `LEAN_NUM_THREADS`，否则取逻辑处理器数，参考手册另写这个大小 [L22]“is not a hard limit”，为免死锁可以临时超出（已核对手册与运行库源码 `get_lean_num_threads()`）；所以给 Lean 的额度要按“软上限加 Job 的硬上限”两层写。
- Fuchsia 的做法是把内存压力分三级通知登记的客户（研究的跨域整理）；本系统的对应物是 KM17 的压力信号（0.2），运行时是客户之一。
- 旧树的 PAL 要求文档记下了两处上游代码不能照抄的地方：MicroPython 的线程创建先启动线程后登记（`casxi-system@ec8305c:docs/engine-pal.md:41`「creation path starts `pthread_create` before allocating the registry node」），垃圾回收的确认信号忽略返回值（`casxi-system@ec8305c:docs/engine-pal.md:46`「The source ignores `pthread_kill` and `sem_wait`」）。

**接口与结果**

对引擎：PAL 的 C 接口（实验性，随稳定契约在 0.8 冻结其版本，`casxi-build@d09ad4e:plans/krepi-target-scope.md:340`「寄存器约定、错误码与 PAL 接口版本」）。对 Job 服务：用 AP07 交付的 worker C 头文件。对内核机制：异步上调与线程中断（KI07、KI09）。交付物：PAL 库、七类边界各一页的边界说明、准入测量报告。涉及 IF-14（`casxi-build@d09ad4e:plans/krepi-target-scope.md:101`「产物装载、停止与隔离」）、IF-11、IF-21 第 9 项（系统不改 worker 线程的浮点环境）。

**前置条件**

0.4 的部分：RT05（newlib 上的线程，0.2）、KI07（异步上调，0.2）、AP04 与 AP05（Job 与取消，0.2）、AP07（并行额度与 worker 的 C 头文件，0.4），以及各机制的跨核版（0.3）。0.8 的部分：RT 的 glibc 与动态装载（0.7）、KS13（并行度的定义，0.8）。已定：取消的承载方式（ADR-0034 决策 5）；首样例先用实验性的 PAL（约定 1 所在的契约）。PAL 的七类边界、三进程的分阶段授权、持久会话与每会话标准流这四组没有条目文字的要求写进首样例条目与 0.8 的 CPython、Lean 两个条目，是推荐默认（ADR-0052 决策 48 的 B2-44），即研究的 LG-QB22（推荐默认：ADR-0052 决策 48 的 B2-44）。还没有定的：IF-14 的参与方里有“绘图”，kamp 若复用带原生代码的绘图库，研究的推荐是走同一套准入（测量、取消、内存上限），不复用就在 IF-14 里写明不需要，即 LG-QB3（0.2 实例化时问：目标全集 0.2 一节的 B-24），随本域的技术默认这一组在 0.2 实例化时确认。

**工程要点**

- 准入测量照契约做：`casxi-build@d09ad4e:docs/architecture/runtime-integration.md:30`「准入先选一组真实小样例，分别测栈、峰值内存、耗时、文件/运行时依赖、取消、故障退出和库加载」。产出一张内存画像（文件页与匿名页分列），交 KM24（它在 0.4 的部分是首样例的内存画像与板上复验）与 0.8 的实例化用；研究的推荐是把这张画像写进首样例条目、作为 0.8 实例化的输入，即 LG-QB5（0.2 实例化时问：目标全集 0.2 一节的 B-24）。
- 每个冻结样例登记峰值内存与 Job 的上限，超限得到明确的资源错误；Python 已有“堆耗尽”场景，Lean 与本机编译要补同类负例（研究的跨域整理）。
- 内存压力信号的响应由各运行时自己定：CPython 触发一次回收并丢缓存，构建工具降并行度；不响应不算错。
- 状态分类：每线程的是上调区与取消标志的读取点；每进程的是 PAL 的会话句柄表。多核下取消请求可能从别的核到达，标志是原子量。
- 规模（研究推算）：2–4 个任务，6–12 个 PR（首样例的薄层与测量 1–2 个，0.8 的四样 1–2 个）；worker 的 C 头文件计在 AP07 之后，任务数的上限少 1 个。

**验证方法**

主机：对着假服务的 PAL 单元测试（越权、短读写、熵不可用、取消竞争）。QEMU：取消、强杀、超限三类负例，1 个与 4 个虚拟处理器各一遍。Pi 5：准入测量。0.8 的部分在 Pi 5 与 CM5 加官方 IO 板上各验一遍（约定 5）。等级：A1（边界说明即契约）。

**版本落点**

- **0.4：newlib 上的薄层与准入测量。** 交付 newlib 加线程之上的 PAL 薄层与按运行时契约做的准入测量（含内存画像），随首样例在 0.4 的门上验收；worker 接口的 C 头文件由 AP07 在同一版交付。
- **0.8：取消接线、标准流与额度告知。** glibc 到位之后交付取消标志的接线、每会话的标准流与把 Job 的并行额度和内存上限告诉运行时的接线，随 LG09、LG14 进「完整 CPython 生态」与「Lean 与形式化工作台」。

依赖满足的最早时点：前一部分要 0.2 的 newlib 线程运行时、异步上调与 Job 协议，并要跨核机制（0.3）与 AP07（0.4）齐备才能经 Job 并行验收；后一部分要 0.7 的 glibc 与动态装载。研究原来的建议是前一部分（连同 worker 的 C 头文件）随首样例在现行 0.2，后一部分随 LG09 与 LG14 在现行 0.4。定稿把前一部分调整为 0.4，理由是并行 Job 要跨核机制与线程运行时齐备之后才可验收，现行 0.2 阶段门第 3 项（Python 与 Lean 首样例）随条目移到 0.4 的门（ADR-0052 决策 1、5、22）；已定输入第 4 项里的“0.2”随条目读作 0.4（推荐默认，ADR-0052 决策 48 的 B1-31）。后一部分照阶段对照落在 0.8（ADR-0052 决策 22）。

**风险**

七类边界没有条目文字，容易在实例化时被漏掉其中几类（标准流的背压、子任务的额度继承）；定稿已把它们列进条目的改写（推荐默认，ADR-0052 决策 48 的 B2-44），但条目文字要到 0.4、0.8 实例化时才落成判据。缓解：把边界说明作为首样例任务的判据。

### LG03 Python 首样例

**功能描述**

0.4 的门第 1 项要 Python 与 Lean 首个样例在 Pi 5 上经 Job 运行，可取消、可强杀，有内存画像（负责人 2026-11-16 已定，ADR-0052 决策 5；基线上这一项是现行 0.2 的门的第三项）。本子功能交付其中 Python 的一半：所选引擎的配置冻结（任务的第一条判据）、主机参考记录、样例经 Job 在 QEMU 与 Pi 5 上运行、被取消与被强杀时的行为、在 Pi 5 上的系统调用与内存测量。层次：库与验收。所挂条目是「并行作业，Python 与 Lean 首样例」，归属 0.4，本代码是它在归属版本里的内容。边界：它不是 R04 的一部分（负责人 2026-11-08 已定 R04 例 3 只验机制）；完整的标准库、包与扩展都在 0.8；newlib 上要补的名字由 RT05 与本子功能共同承担。

**示例**

样例脚本做一段整数与浮点运算、读一个输入文件、写标准输出，结果与主机参考记录逐字节相同。同一脚本的循环版被取消后在限定时间内停下；忽略取消的版本被强杀，文档保留源内容与终态。负例一：脚本 `import` 一个没有编进来的模块，得到带源位置的导入错误。负例二：堆上限之内分配不到内存时得到语言级的内存错误而不是进程故障。负例三：`hello-world` 通过不算数，样例必须读文件、用到标准库的若干模块并经过取消。

**理论基础**

首样例的作用是用一个真实引擎在机制定型前暴露缺口（研究的同类系统比较里称作“探针”的那一类做法）。它证明的是“这条链路存在”，不证明“生态可用”；所以它的分母是一份冻结的样例清单，限制全部公开（约定 4）。

**实际应用**

- CPython 的构建要求写着 C11 编译器、IEEE 754 浮点与 [L4]“Support for threads”（已核对）：没有线程的平台构建不了现行的 CPython，所以它排在 RT05 的 pthread 之后。交叉构建 [L4]“requires a Python interpreter for the build platform. The version of the build Python must match the version of the cross compiled host Python”，并要用一份站点配置文件预先回答探测不了的问题（已核对）。
- 链接面探测时，裸机目标的配置脚本直接报不支持交叉构建，于是按 Linux 主机配置编译、关掉 78 个可选模块；它在 newlib 上缺 238 个名字、pthread 37 个，是上界。MicroPython 的最小端口在 newlib 上只缺 2 个移植层钩子（同一份探测记录）。
- 其他系统：SerenityOS 第 13 个月有试验性的 Python 移植；LionsOS 用 MicroPython；计算器里 NumWorks 内置 MicroPython，TI-Nspire 的 Python 只给新一代硬件（都是研究的同类系统比较）。小内存设备选 MicroPython 是为了内存，本设备没有这个约束：空的 CPython 解释器约 15 MB（研究的跨域整理）。
- 旧树：唯一打勾的语言判据是主机参考收据；MicroPython 的 Unix 端口有两处不能照抄的并发假设（LG02 所引）。

**接口与结果**

对 Job 服务：一个 Python worker 程序（静态 ELF），经 AP07 在 0.4 交付的 worker C 头文件接入。对 0.8：一张内存画像与一份“实际缺的名字”清单。涉及 CAP-13 的起点、IF-14。交付物：配置冻结记录、构建配方、样例与主机参考、QEMU 与 Pi 5 的收据（Pi 5 经 HIL）、测量报告。

**前置条件**

RT05（线程、锁、每线程状态，0.2）、RT08（熵与时钟的库接入，0.2）、LG02 的薄层（0.4）、AP04 与 AP05（0.2）、AP07（0.4），以及各机制的跨核版（0.3）。已定：建在 newlib 上（ADR-0034 决策 13）；首样例的门项只写 Pi 5（0.4 的门第 1 项），CM5 加官方 IO 板上的启动与冻结回归子集在 0.4 是浮动内容，到位才纳入，不进 0.4 的门（ADR-0052 决策 4）。还没有定的：引擎与版本，即 LG-QA1（0.2 实例化时问：目标全集 0.2 一节的 Q-070），研究的推荐是 CPython 的最小静态配置，以一次“只构建”试验为前提，比较见 LG01。

**工程要点**

- 若取 CPython：静态链接、模块编进解释器、不带扩展装载、不带 `ensurepip` 与测试模块（上游的配置开关是 `--with-ensurepip=no` 与 `--disable-test-modules` [L4]，已核对）；标准库用冻结或只读目录；导入路径用隔离模式固定（LG10）。要补的名字先用“只构建”试验收窄，凡补不了真实语义的在配置里关掉对应模块，不写空桩（约定 7）。
- 若取 MicroPython：先过契约列的七项验证（`casxi-build@d09ad4e:docs/architecture/runtime-integration.md:11`「先验证裸机编译、GC 根/栈扫描、堆上限、异常跳转边界、运行停止、I/O 与文件导入，再决定是否采用」）；它不积累 0.8 的移植经验。
- 首样例（0.4）之后、完整 CPython（0.8）之前，用户手里有没有一个可用的 Python，是 LG-QA13（0.2 实例化时问：目标全集 0.2 一节的 B-24）。研究比较过三种做法：把首样例的 Python 作业作为整机回归保留到首个整机（0.6）上，不作产品能力声明，不增范围，首个发布声明如实写“Python 只有样例”；在首个整机上交付一个限定的 Python 环境（首样例的引擎加若干标准库模块，文档内运行），首个整机上就能写 Python，但要把会话、标准流与导入授权的一部分从 0.8 提前，那一版变大；完全不带 Python，最省，但首样例在整机上没人看着，可能悄悄坏掉。研究的推荐是第一种，理由是路线图复核的推荐是“把 0.2 首样例的 Python 作业作为整机回归保留”（路线图复核写时首样例在现行 0.2，整机在现行 0.3），随本域的技术默认这一组在 0.2 实例化时确认；受影响的是 0.6「整机验收」的回归清单与首个发布声明。
- 状态与多核：解释器是每进程的，单个作业单线程；两个 Python 作业在两个核上同时运行要单独验一次（作业间并行）。
- 规模（研究推算）：2–3 个任务，5–9 个 PR；不确定性在补名的数目。

**验证方法**

主机：参考记录。QEMU：样例、取消、强杀、导入错误、内存错误。Pi 5：同一组加测量，经 HIL 取收据。研究的推荐是首样例的 Python 作业被取消与被强杀各有一条验收，并写明它不承担 R04 的例 3，即 LG-QB7（0.2 实例化时问：目标全集 0.2 一节的 B-24）。等级：A0。

**版本落点**

- **0.4：全部。** 交付 Python 首样例的配置冻结、主机参考记录、经 Job 在 QEMU 与 Pi 5 上运行与被取消、被强杀的收据，以及 Pi 5 上的系统调用与内存测量，作为「并行作业，Python 与 Lean 首样例」在 0.4 的内容，过 0.4 的门第 1 项。

依赖满足的最早时点：依赖 0.2 的线程运行时与 Job 协议、0.3 的跨核机制与 0.4 的并行额度（AP07）；引擎与版本的 ADR 在 0.2（LG01）。研究原来的建议是现行 0.2 的门项，依赖现行 0.2 的线程运行时与 Job，最早在现行 0.2 的中段，并按条目保留的读法留在现行 0.2。定稿随条目调整为 0.4，理由是并行 Job 要跨核机制与线程运行时齐备之后才可验收，现行 0.2 阶段门第 3 项（Python 与 Lean 首样例）随条目移到 0.4 的门（ADR-0052 决策 1、5、22）；已定输入第 4 项里的“0.2”随条目读作 0.4（推荐默认，ADR-0052 决策 48 的 B1-31）。

**风险**

补名的范围失控，把 0.7 的 POSIX 与 glibc 工作拉进首样例所在的 0.4。研究对 ADR-0034 决策 13（0.2 的线程运行时建在 newlib 上）没有复核意见，只指出它对首样例的代价现在只有按 Linux 配置量的上界，要一次“只构建”试验才知道真实数目；若试验显示要补的真实语义超出首样例所在一版的承受范围，那是重开这一决定的新证据，届时按护栏 1 报。缓解：分母先冻结；宁可关模块，不扩大 newlib。

### LG04 Lean 首样例与运行库依赖

**功能描述**

0.4 的门第 1 项的另一半是一个 Lean 样例：在主机上用 Lean 把程序编成 C，再交叉编译并静态链接成本系统的程序，经 Job 在 QEMU 与 Pi 5 上运行。Lean 生成的 C 要链接 Lean 的运行库，而运行库又引用三样目标全集没有条目的东西：C++ 运行库、libuv（事件循环库）与 GMP（大整数库）。本子功能交付这三样在首样例里的处置，加样例本身的构建、运行与测量。层次：库与验收。所挂条目是「并行作业，Python 与 Lean 首样例」，归属 0.4，本代码是它在归属版本里的内容。边界：设备上的 Lean 编译器与 Lake 在 0.8（LG14 至 LG16）；完整的 C++ 在 LG05（0.8）。

**示例**

样例做一段大整数运算与字符串处理，输出与主机参考相同；大整数走运行库的大整数路径（按研究的推荐，首样例是 Lean 自带的实现，主机参考用同一配置），证明这条路径真的链接并可用。负例一：样例抛出 Lean 的运行时错误（数组越界的受检版本），以确定的退出码结束，不是进程故障。负例二：栈溢出被运行库的保护页抓住并报告。负例三：只链接成功而不运行不算数。

**理论基础**

Lean 的编译路线是 [L17]“A C file is produced for each Lean module; these are then compiled to native code using a bundled C compiler”（已核对）。首样例把这条路线拆成两半：前半在主机，后半（C 编译、链接、运行）对着本系统。运行库用 C++ 写，内部用到异常；这就是“C++ 异常是否切片进首样例”的来由。

**实际应用**

- 探测的数字：运行库引用 C++ 运行库 97 个（newlib 一侧）或 101 个（glibc 一侧）符号、libuv 65 个、GMP 39 个；发布包随带的 libuv 是 Linux 构建，引用本系统原生层不提供的接口（`casxi-build@d09ad4e:progress/projects/krepi-0.1.md:210`「目标全集没有交付 libuv 的条目」；研究的跨域整理同此）。
- libuv 没有上游支持的旁路。Lean v4.35.0 的 `src/runtime/libuv.cpp` 用 `LEAN_EMSCRIPTEN` 这个预处理条件把文件分成两支：有 libuv 的一支初始化定时器、TCP、UDP、信号与事件循环并起一个线程；另一支的初始化函数是空的，版本函数返回占位值。但这个条件只在 WebAssembly（Emscripten）构建时定义，而且那种构建自己仍以外部工程编译并链接 libuv v1.48.0（带一个补丁），只是不起事件循环；非 WebAssembly 的构建写的是 `find_package(LibUV 1.0.0 REQUIRED)`，没有关掉 libuv 的开关 [L19]（已核对 `libuv.cpp` 与 `src/CMakeLists.txt`）。所以“首样例不带 libuv”要在本系统的配置里另打补丁：仿这一支关掉初始化，并让依赖 libuv 的 I/O 原语明确失败（约定 7），补丁要改几个文件未核实。另一条路是给 libuv 写本系统的平台文件：libuv 对没有 epoll 与 kqueue 的系统共用一份通用的 `poll` 后端（`posix-poll.c`，362 行），Hurd、Haiku、QNX 各只加一个 172–178 行的平台文件与几个共用的“无此功能”文件 [L50]（已核对构建脚本，行数实测）；前提是 C 库给出 `poll`、管道、线程与信号，而 0.2 交付的 newlib 线程配置未必有信号。
- GMP 有上游支持的旁路。Lean 的构建选项 `option(USE_GMP "USE_GMP" ON)` 关掉时用 Lean 自带的大整数实现，构建脚本的提示写“use Lean's built-in bignum implementation (safest; some performance cost)” [L19]（已核对）。旧树记的是另一个开关：`casxi-system@ec8305c:docs/engine-libraries.md:23`「Its source CMake requires GMP 6.3.0 unless the」显式覆盖开关打开，那是 `FORCE_GMP`，只允许用低于 6.3.0 的 GMP，不去掉 GMP。所以首样例可以不带 GMP，代价是大整数运算变慢（幅度未核实）；0.8 的完整工具链再接 GMP。GMP 本身是可移植的 C 加可选的汇编，对操作系统的依赖很少（凭已有知识，未核对）。所以 GMP 只是默认配置的依赖，不是 Lean 运行库必须交付的依赖；0.1 的发现 KD-68（目标全集没有交付 GMP 的条目）本身没有错，改的是“必须交付 GMP”的读法。
- 从源码构建 Lean 另要 OpenSSL 3：非 WebAssembly 的构建写 `find_package(OpenSSL 3 REQUIRED COMPONENTS Crypto SSL)` 并把它加进默认的链接参数 [L19]（已核对；研究的跨域整理也已列出 OpenSSL；哪个组件用它、首样例的静态链接里能不能去掉，未核实）。0.1 的链接面探测只链接了运行库，没有量到这一项。
- libc++ 的官方平台表里有一行嵌入式配置 [L24]“Embedded (picolibc): arm”，并写“libc++ should work on any platform that provides a fairly complete C Standard Library”，表外的平台“not officially supported”（已核对）。newlib 不在表里；在 newlib 上静态链接带异常的 C++ 是常见做法（凭已有知识，未核对），展开库在静态程序里靠链接脚本给出的符号找到展开表。
- FreeBSD 的原生 Lean 依赖 GMP、libuv 等都由系统的移植集合提供（研究的跨域整理）；本系统在首样例时没有这个集合。

**接口与结果**

对 Job 服务：一个 Lean worker 程序。对 LG05、LG14：一份静态的 C++ 异常切片，0.8 直接沿用；libuv 的处置（补丁或平台文件）与“首样例不带 GMP”的配置记录，0.8 据此决定接回 GMP 与 libuv 的方式。涉及 CAP-21 的起点、IF-14。交付物：三样依赖的处置记录（来源、版本、构建方式、许可）、样例与主机参考、两处收据、测量。

**前置条件**

RT05（0.2）、LG02（0.4）、AP07（0.4）与各机制的跨核版（0.3）。已定：首样例所建的 C 库是 0.2 交付的 newlib；首样例在阶段门里不移出，定稿在 0.4 的门第 1 项（ADR-0052 决策 5）。还没有定的：Lean 的版本，即 LG-QA1（0.2 实例化时问：目标全集 0.2 一节的 Q-070）；配方放哪里，即 LG-QA3（0.2 实例化时问：目标全集 0.2 一节的 Q-065）；三样依赖怎样落地，即 LG-QA2（0.4 实例化时问：目标全集 0.4 一节的 Q-066）。0.1 的发现 KD-67、KD-68 的处置建议都指向本条目实例化，定稿里就是 0.4 实例化。

LG-QA2 研究比较过三种做法：

- **三项都做成真实的移植**：静态的 C++ 异常切片、GMP 交叉构建、libuv 的本系统平台文件（libuv 通用的 `poll` 后端加约 170 行，[L50]）。后果：首样例多 2–3 个任务，0.8 直接沿用；libuv 要 C 库给出 `poll`、管道与信号，会把 RT 的一部分 POSIX 工作拉进 newlib 配置；GMP 静态链接进 worker 的许可义务要先分析（LGPLv3 或 GPLv2，[L48]）。
- **只把 C++ 异常切片做真**：GMP 用上游支持的内建大整数实现（关掉 `USE_GMP`，[L19]）；libuv 以补丁关掉初始化、依赖它的 I/O 原语明确失败，真的 libuv 留到 0.8。后果：首样例少两项移植；libuv 的补丁是上游没有的配置（上游为 WebAssembly 留的那一支只是不起事件循环，它自己的 WebAssembly 构建照样链接 libuv），补丁大小要试构建才知道，并每月随 Lean 版本前移；样例只能用标准流与文件；大整数变慢，幅度未核实。
- **改写门里 Lean 样例的范围**（例如不链接完整的运行库）。后果：首样例最小；偏离“真实引擎”，要改条目文字，与约定 1 相抵。

研究的推荐是第二种；试构建显示 libuv 的补丁超出初始化一处、或碰到运行库的核心路径时，libuv 一项改取第一种的做法，GMP 仍用内建实现。理由：路线图复核已建议“把一个 C++ 异常切片移到 0.2”（路线图复核写时首样例在现行 0.2）；GMP 的内建实现是上游支持的构建选项，并免去首样例的静态链接许可分析；libuv 没有上游支持的旁路，补丁与平台文件哪个更小要靠试构建定。受影响的是首样例条目（写进三项的处置）、发现 KD-67 与 KD-68、RT-QB7（0.2 实例化时问：目标全集 0.2 一节的 B-22），以及 libuv 取第一种做法时 RT05 的补名范围。

**工程要点**

- 研究推荐的做法（待 LG-QA2）：C++ 异常切片进首样例，范围只到“静态链接、单一展开域、运行库够用的那部分 libc++”，标为受限配置（`casxi-build@d09ad4e:docs/architecture/standard-library-support.md:115`「C++ 无异常配置必须标为受限配置」的反面：有异常但没有完整标准库，同样要标）；GMP 在首样例用上游的内建大整数实现（关掉 `USE_GMP`），0.8 再接真的 GMP；libuv 先试“关掉初始化、I/O 原语明确失败”的补丁，补丁过大或碰到运行库的核心路径时，改写 libuv 的平台文件（通用 `poll` 后端加约 170 行），并把它要的 `poll`、管道与信号交给 RT05 的补名范围核算。
- 样例本身避开 Lean 的异步 I/O（定时器、套接字、子进程），只用标准输入输出与文件，这样上面的补丁只影响初始化。
- 从源码构建运行库（而不是用发布包里的预编译归档）是前提：发布包的归档按 Linux 与 glibc 2.27 编译。
- 首样例的内存测量要把运行库映射与堆分开记，供研究的资源预算与 0.8 的样例规模用。
- 状态与多核：Lean 运行库起一个任务线程池，大小要由 PAL 给（LG02）；首样例可以固定为 1。
- 规模（研究推算）：3–5 个任务，8–14 个 PR。三样依赖各 1 个任务的量级，样例与测量 1 个。不确定性大：没有任何一样在 newlib 上试过。

**验证方法**

主机：交叉链接的未解析符号清单为空（按真实的 newlib 配置）。QEMU 与 Pi 5：样例与三条负例；异常切片另有一个抛出、跨函数展开、析构与捕获的最小 C++ 程序。等级：A0。

**版本落点**

- **0.4：全部。** 交付 Lean 首样例的构建、运行与测量，以及 C++ 异常切片、libuv、GMP 三样运行库依赖在首样例里的处置记录，作为「并行作业，Python 与 Lean 首样例」在 0.4 的内容，过 0.4 的门第 1 项。

依赖满足的最早时点：依赖与 LG03 相同，另加 C++ 异常切片；运行库在 newlib 上的试构建随 LG01 在 0.2 就能做。研究原来的建议是现行 0.2 的门项，最早在现行 0.2 的中后段，三项运行库依赖的处置在现行 0.2 实例化时定。定稿随条目调整为 0.4，理由是并行 Job 要跨核机制与线程运行时齐备之后才可验收，现行 0.2 阶段门第 3 项（Python 与 Lean 首样例）随条目移到 0.4 的门（ADR-0052 决策 1、5、22）；已定输入第 4 项里的“0.2”随条目读作 0.4（推荐默认，ADR-0052 决策 48 的 B1-31）。三项依赖的题随之在 0.4 实例化时问（Q-066）。

**风险**

三样依赖里任何一样拖住 0.4 的门；libuv 的补丁在每月的 Lean 版本里都要前移（研究的跨域整理），钉住的版本越旧越难接回 0.8 的完整工具链；关掉 GMP 时大整数慢多少不知道，样例的耗时登记要分开写。许可上，GMP 若进首样例是 LGPLv3 或 GPLv2 [L48]（已核对），静态链接进 worker 的义务要先由 SL23（0.5）分析，这也是首样例先用内建实现的一个理由。缓解：随 LG01 在 0.2 先做一次试构建，把 LG-QA2 的选择建立在结果上；首样例的 Lean 版本与 0.8 的形式化系统 ADR 用同一条刷新规则（LG24）。

### LG05 完整 C++ 运行库

**功能描述**

本子功能交付原生配置下完整的 C++ 运行环境：LLVM 的 libc++（标准库）、libc++abi（异常与运行时类型信息）与 libunwind（栈展开），在 RT 的 glibc 原生移植之上，静态与动态两种链接方式。内容是条目写的 `casxi-build@d09ad4e:plans/krepi-target-scope.md:337`「C++ 异常、RTTI、iostream 与文件流」，加能力清单要求的容器、算法、字符串、智能指针、文件系统库、时间、线程与同步。层次：库。所挂条目是「完整 C++、Go 与上游门」，归属 0.8，本代码是它在归属版本里的内容。边界：C 库、线程库与动态链接器在 RT09、RT10、RT17（都在 0.7）；线程取消与展开库的接合点两域共有（RT10 主）；编译器辅助运行库在 RT06；测试门在 LG06。

**示例**

一个动态链接的 C++ 程序在共享库里抛异常、在主程序里捕获，析构函数按序运行，`dynamic_cast` 跨库成立，`std::thread` 与 `std::mutex` 在四核上工作，`std::filesystem` 遍历工作目录。负例一：异常穿过一个没有展开信息的 C 回调，程序按规则终止而不是破坏栈。负例二：同一进程里装入两份不同的展开库，被符号唯一性检查拒绝（`casxi-build@d09ad4e:docs/decisions/0009-native-runtime-providers.md:20`「禁止把不同提供者的同名函数视为可互换」）。负例三：内存耗尽时 `new` 抛出异常，捕获后程序继续。

**理论基础**

AArch64 的 C++ 异常用“零成本”的表驱动展开：抛出时展开库按返回地址查展开表、逐帧恢复寄存器并调用各帧的清理代码。动态链接时展开库要能枚举已装入的各个模块（靠动态链接器提供的遍历接口）。线程局部对象的析构要 C 库在线程退出时回调。这些都是 C++ 运行库与 C 库、动态链接器之间的接口，不涉及内核。

**实际应用**

- libc++ 官方支持的 Linux 配置写的是 [L24]“Only glibc-2.24 and later and no other libc is officially supported”（已核对）。本系统是“glibc 加非 Linux 内核”，不在表内；同类的先例是 Hurd，它的支持已在 LLVM 上游（研究的跨域整理引维护者的话）。libc++ 里按 Linux 写死的地方（例如原子等待直接发 Linux 的系统调用）要换成 C 库接口，补丁量未核实。
- libc++ 为移植留了成组的开关：文件系统库 [L25]“can be used to enable or disable the filesystem components on platforms that may not support them”，时区库可以在 [L25]“platforms that don't ship the IANA time zone database”上关掉，关掉异常时才能关运行时类型信息（已核对）。完整目标下这些都要开着。
- glibc 的线程取消靠强制展开实现，默认去装载 GCC 的展开库；换成 LLVM 的展开库时要让它以同一组接口被找到。ADR-0009 已把这一处列为要真实审计的集成（`casxi-build@d09ad4e:docs/decisions/0009-native-runtime-providers.md:30`「LLVM unwind 与 glibc cancellation 的集成」）；有没有公开先例，RT 域的研究也没有核对到。
- SerenityOS 进 Clang 上游的驱动以 libc++ 为默认：驱动测试用的系统树里放的是 libc++ 的头文件目录 `usr/include/c++/v1` [L26]（部分核对：只见提交的文件清单）；Managarm 的驱动测试树按 GCC 的安装布局组织 [L45]，它的本机 C++ 库用哪一套未核对。

**接口与结果**

对 C++ 程序与本机工具链（LG18）：头文件、静态与共享库、链接约定。对 Lean（LG14）与 CPython 的 C++ 扩展（LG12）：同一个展开域。涉及 CAP-22（C++）、IF-21。交付物：构建配方与补丁、符号提供者表（每个符号只有一个提供者）、许可声明。

**前置条件**

RT09、RT10、RT17（0.7）；LG04 在 0.4 的异常切片可作起点。已定：提供者（ADR-0009）。还没有定的：语言标准的版本与上游测试的通过线（LG06）。

**工程要点**

- 先静态、后动态：静态的一套在 glibc 静态剖面到位后就能验，动态的随 RT17；两者都在 0.7 交付，本代码在 0.8 一开始就能动手。
- 符号、分配器、线程局部存储与展开域四样统一核对；全局的 `operator new` 只有一份。
- 随机设备接熵服务，时钟接挂钟服务；时区数据随只读映像（0.5 起有只读系统映像）。
- 状态与多核：异常状态每线程；静态初始化的守卫与线程局部析构表每进程，四核上验并发初始化。
- 规模（研究推算）：2–4 个任务，5–10 个 PR。

**验证方法**

主机：交叉构建与符号唯一性检查。QEMU 与 Pi 5：跨共享库的异常、析构、类型信息、线程局部存储与外部函数边界各一组（`casxi-build@d09ad4e:docs/architecture/standard-library-support.md:48`「验证异常传播、析构、RTTI、TLS 及 FFI 边界」），加 LG06 的上游套件；0.8 的上游测试门在 Pi 5 与 CM5 加官方 IO 板上都跑（约定 5）。等级：A0。

**版本落点**

- **0.8：全部。** 交付静态与动态两套 libc++、libc++abi 与 libunwind 的构建配方、补丁与符号提供者表，作为「完整 C++、Go 与上游门」在 0.8 的内容，并作为同版 LG14、LG18 的前提。

依赖满足的最早时点：glibc 静态剖面之后可以开始，完整形态要动态装载，两者都在 0.7。研究原来的建议是落在现行 0.4，排在本域现行 0.4 内容的最前；定稿照阶段对照落在 0.8（「完整 C++、Go 与上游门」归属 0.8，ADR-0052 决策 22），仍宜排在 0.8 本域内容的最前，在 0.8 建议的第一个检查点“文档里的完整 Python 与本机工具链”之内（ADR-0052 决策 6）。

**风险**

“glibc 加非 Linux”的组合在 libc++ 一侧的坑没有数；线程取消与展开库的接合没有先例。缓解：先用最小程序验接合。研究原来的缓解是与 RT10 同一个检查点交付；定稿里 RT10 在 0.7、本代码在 0.8，两者不在同一个检查点，接合的验证在两版之间怎样分由实例化的计划变更定。

### LG06 C++ 上游测试门与第三方源码移植

**功能描述**

本子功能交付两样验收：C++ 运行库的冻结上游测试门，与一份冻结名单的第三方源码移植。前者回答“C++ 支持到什么程度”，后者回答“别人的 C 与 C++ 程序能不能从源码移过来”。条目原文是 `casxi-build@d09ad4e:plans/krepi-target-scope.md:337`「冻结名单的第三方源码移植」与同一行的上游测试门；通过线与名单 `casxi-build@d09ad4e:plans/krepi-target-scope.md:337`「上游测试通过线与第三方项目名单由负责人确认」。层次：验收与工具。所挂条目是「完整 C++、Go 与上游门」，归属 0.8，本代码是它在归属版本里的内容；0.8 的门第 1 项要 Rust、C、C++ 与 Go 的上游测试门按通过线过门（ADR-0052 决策 4），C++ 一栏由本代码交。边界：Rust 与 C 的上游测试门、跨语言的反例集在 RT22；移植配方放在哪里随 LG-QA3（0.2 实例化时问：目标全集 0.2 一节的 Q-065）；广度（大量第三方软件）不是这份名单的目标，由 Linux 路径承担（研究的跨域整理）。

**示例**

libc++ 的测试套件按冻结的配置在设备上跑，结果表按“通过、预期失败（附原因）、不适用”三栏登记，通过线之下不能关闭。名单里的一个 C 库与一个 C++ 程序从固定版本的源码、用本系统的工具链构建，跑它们自带的测试。负例一：某项测试因为本系统没有某接口而失败，登记为缺口并指向承接者，不改成“不适用”。负例二：一个移植只能靠伪装成 Linux 才编得过，不计入（`casxi-build@d09ad4e:docs/architecture/standard-library-support.md:119`「不得仅为让依赖编译而伪装 Linux target」）。

**理论基础**

上游测试套件是“分母”：没有它，“完整”无法判定。门的三个要素是冻结的分母、通过线、预期失败清单的收缩规则。第三方移植检验的是另一件事：真实软件的构建系统能否认识这个系统（配置脚本、系统名、探测结果）。

**实际应用**

- libc++ 的测试按文件名约定分类：`.pass.cpp` 是 [L23]“compiles, links and runs successfully”，另有只编译、只链接与用 clang 校验诊断的几类；测试的运行方式由站点配置给出，文档写站点配置用于 [L23]“porting the libc++ test suite to new platforms”，并提到在一台机器上构建、在另一台上运行（已核对）。所以“主机上交叉编译、设备上执行”是上游支持的用法。测试的总数与在同类新系统上的通过率，没有查到。
- 移植集合的规模参照：SerenityOS 367 项、QNX 554 项（研究的跨域整理）；Termux 2,235 个包目录 [L9]（实测）；Haiku 的集合里有多种语言与 Qt 6（研究的跨域整理）。它们都是多年积累，本名单不以此为目标。
- 承接的旧任务把名单限在 3 个以内（研究的跨域整理）。
- 教训：Hurd 上 Lean 依赖的 libuv 此刻编不过，数值计算一串包卡在依赖链上（研究的跨域整理）；守住一个移植要有人逐个去修。

**接口与结果**

对负责人：通过线与名单两项确认。对 QE：C++ 一栏的兼容记录。涉及 CAP-22、IF-21。交付物：套件的冻结清单与站点配置、结果表、第三方配方与补丁、每个移植的许可声明。

**前置条件**

LG05、LG18（设备上跑要么交叉编译加远程执行，要么本机编译，都在 0.8）；RT21 的矩阵工具可复用（0.8；矩阵运行器与首份报告随 QE18 在 0.7）。通过线与名单照条目原文由负责人确认（旧编号 OD-25、OD-27）。研究的推荐是：上游测试的通过线统一写成“冻结分母内除预期失败清单外全部通过”，清单逐条有原因与收缩规则；第三方名单与生态样例包名单按机制分类选，不以广度为目标，即 LG-QB6（0.2 实例化时问：目标全集 0.2 一节的 B-24），随本域的技术默认这一组在 0.2 实例化时确认。这同 0.8 的门第 1 项对原生 POSIX 矩阵的写法“分母取冻结清单，预期失败清单之外零失败”是一个形状（负责人 2026-11-16 已定，ADR-0052 决策 16）；上游测试门在门项里写的是“按通过线”，通过线的数由负责人确认。

**工程要点**

- 名单的选法建议写成标准而不是先点名：至少一个用 autoconf 的 C 库、一个用 CMake 的 C++ 程序、一个要线程与文件系统的；优先选本域别处本来就要的（GMP、libffi、zlib 一类），这样移植不白做。
- 套件运行时间长，在 QEMU 上全跑、在 Pi 5 上跑冻结子集；内存按研究的跨域整理里每作业 1.5–2 GB 的数限并行度。
- 第三方移植准备入库就触发拆仓条件之一（`casxi-build@d09ad4e:docs/decisions/0019-krepi-layout-tiers-checkpoints.md:46`「第三方移植准备入库，此时先分出一个移植与配方仓库」）。
- 状态与多核：无运行期状态；套件里的线程测试在四核上跑。
- 规模（研究推算）：2–4 个任务，5–10 个 PR。

**验证方法**

主机：套件按站点配置在主机上交叉编译（上游支持“一台机器构建、另一台运行”，[L23]），第三方配方交叉构建可重复，许可声明齐全。QEMU：全套件一次脚本化复跑。Pi 5：冻结子集与第三方移植的自带测试；0.8 的上游测试门在 Pi 5 与 CM5 加官方 IO 板上都跑（约定 5）。等级：A0。

**版本落点**

- **0.8：全部。** 交付 libc++ 上游测试套件的冻结清单、站点配置与结果表，以及冻结名单的第三方源码移植，作为「完整 C++、Go 与上游门」在 0.8 的内容，C++ 一栏进 0.8 的门第 1 项。

依赖满足的最早时点：LG05 之后。研究原来的建议是落在现行 0.4，可以排在现行 0.4 的后段，不挡 CPython 与 Lean；定稿照阶段对照落在 0.8（ADR-0052 决策 22）。它仍可以排在 0.8 的后段，但要赶在 0.8 建议的最后一个检查点“矩阵、上游门与稳定契约 v1”之内（ADR-0052 决策 6）。

**风险**

通过线定得过高，被套件里与本系统无关的失败拖住。缓解：通过线写成“冻结分母内除预期失败清单外全部通过”，清单逐条有原因。

### LG07 Go 原生端口：首个配置与运行时核心

**功能描述**

本子功能交付 Go 的官方编译器与运行时在本系统上的端口的前两段：能编译并运行不含 C 代码的 Go 程序（首个配置，`casxi-build@d09ad4e:plans/krepi-target-scope.md:337`「Go 端口首个配置（`CGO_ENABLED=0`）」），以及运行时的核心（调度器把协程放到系统线程上、垃圾回收、栈增长、异步抢占、熵与时钟）。各运行时读并行度的接线里 Go 的一份也由本代码承接（KS13 只留定义）。层次：库与工具。所挂条目是「完整 C++、Go 与上游门」，归属 0.8，本代码是它在归属版本里的内容。边界：网络轮询、cgo、标准库测试门与板上工具链在 LG08；未修改的 Linux Go 程序在 LG23（0.9）；内核机制在 KI、KM。

**示例**

在主机上用带端口的 Go 工具链交叉编译一个程序：起 1,000 个协程、经通道传数据、触发几轮垃圾回收、让一个协程的栈增长到几兆字节，在 QEMU 与 Pi 5 上运行。负例一：一个不含函数调用的死循环协程，只有异步抢占才停得下它，垃圾回收不被它卡死（`krepi@ab35317:docs/domains/runtime-sdk/README.md:756`「The tests of the Go standard library for the native」一节列的必需反例）。负例二：Job 给 2 个处理器，运行时的并行度是 2。负例三：强杀 Go 进程，延迟函数不保证运行，系统照样回收（`casxi-build@d09ad4e:docs/architecture/standard-library-support.md:97`「强制杀进程不保证 defer/finalizer」）。

**理论基础**

Go 运行时对操作系统的要求是一小组原语：创建线程、原子的“比较后睡眠”与唤醒、内存的保留、提交、丢弃与释放、时钟、随机数，以及打断一个正在运行的线程的办法。内核抢占不等于垃圾回收的安全停止（`casxi-build@d09ad4e:docs/architecture/standard-library-support.md:97`「内核抢占只能让出 CPU，不能假称已经完成 Go 的 GC 安全停止」）；安全点由运行时自己判定，异步抢占是向线程发一个打断、在处理函数里检查能否停。Go 的内部调用约定 `casxi-build@d09ad4e:docs/architecture/standard-library-support.md:95`「Go 内部 ABI 不等于 AAPCS64」。

**实际应用**

- 一个端口有多大（实测，Go 1.27.4，按文件名里的系统名统计 `runtime`、`syscall`、`os`、`net`、`internal/poll`、`internal/syscall/unix` 六个目录）：Plan 9 是 72 个文件、约 208 KB；单线程的 WASI 是 26 个文件、约 88 KB；Linux 在 `runtime` 一个目录里就有 87 个文件、约 348 KB [L12]。经 C 库发系统调用的两个端口按同一口径是 AIX 31 个文件、约 209 KB，Solaris 46 个、约 228 KB [L12]（实测，核对时补）：与直接发系统调用的 Plan 9 同一量级，两条到达路线在“端口本身多大”上没有数量级的差别，差别在前提（LG-QA5（0.2、0.8 实例化时问：目标全集 0.2 一节的 B-05、0.8 一节的 Q-103））。按系统名统计不含用构建标签共用的文件，是下限。Haiku 的树外分叉约一万行（研究的跨域整理）。
- 抢占可以后做：Plan 9 的端口写着 [L13]“const preemptMSupported = false”，注释是“Not currently supported.”（已核对）；Go 1.14 引入异步抢占时就把 [L14]“`windows/arm`, `darwin/arm`, `js/wasm`, and `plan9/*`”排除在外（已核对）。没有抢占的端口能跑，代价是紧循环会拖住垃圾回收。
- 到达系统的两条路都有上游先例。Linux 一类直接发系统调用指令。OpenBSD 自 Go 1.16 起 [L16]“system calls are now made through `libc`, instead of directly using the `SYSCALL`/`SVC` instruction”（已核对），Solaris 的运行时经 `sysvicall` 调 libc 的函数指针，AIX 经 `syscall3(&libc_poll, …)` 一类调用 [L41]，macOS 自 Go 1.12 起 [L42]“`libSystem` is now used when making syscalls on Darwin”（均已核对）；Haiku 的分叉照着 Solaris 端口改（研究的跨域整理）。经 C 库的端口在不启用 cgo 时也动态链接 C 库。
- 上游不会收这个端口：新端口要被接受的提案、两名维护者与构建机（研究的跨域整理）。按永久树外估算。
- Go 1.25 起运行时按容器的 CPU 限额定并行度并周期性更新 [L15]（已核对）：端口应当从 Job 的额度取初值。
- 旧树只做了配置审计：`casxi-system@ec8305c:docs/go-library-audit.md:6`「A native `GOOS=casxi` port」是另一件必需的实现；它列的要求之一是 `casxi-system@ec8305c:docs/go-library-audit.md:72`「Pure Go still creates OS threads」。

**接口与结果**

对 Go 程序：标准库的原生目标。对内核机制：不新增操作（`krepi@ab35317:docs/domains/runtime-sdk/README.md:727`「asynchronous preemption of goroutines use asynchronous」上调）。涉及 CAP-22（Go）、DR32。交付物：工具链分叉（编译器、链接器、运行时、`syscall` 与 `os` 的系统部分）、主机上的交叉工具链、运行时测试的首批结果。

**前置条件**

KI03（futex，0.2）、KI07（异步上调，0.2）与它们的跨核版（0.3）、KM04 与 KM10（多线程进程的 VM 操作，0.2）、RT08（熵与时钟，0.2）、KS13（并行度的定义，0.8）；若经 C 库，另要 RT09 与 RT17（0.7）。已定：真实的原生端口（ADR-0009）；抢占由异步上调承载（ADR-0034）；原生 Go 与原生 Lean 留在 1.0 之内、排在原生个性的最后、所在版本实例化之前复核一次，是推荐默认（ADR-0052 决策 48 的 B4-03），复核本身由 0.8 实例化的计划变更提问（目标全集 0.8 一节的 Q-098）；三条语言线落在哪一版，研究写时的 LG-QA12（已定：ADR-0052 决策 1、7、15、36）已由十版结构回答。还没有定的：系统名，即 RT-QA6（0.2 实例化时问：目标全集 0.2 一节的 Q-067）；经哪条路到达系统，即 LG-QA5，路线由 0.8 实例化的计划变更提问（目标全集 0.8 一节的 Q-103），要不要先做探针随 0.2 实例化时的过程默认 B-05 确认。

LG-QA5 研究比较过三种做法：

- **经原生 C 库**（上游 OpenBSD、Solaris 一类端口的做法）。后果：描述符、进程与信号的状态和 C 程序共用一套；Go 排在 glibc 与动态装载（0.7）之后，每个 Go 程序动态链接 C 库；“首个配置不用 cgo”读作“不含 C 代码、不需要 C 编译器”。
- **直接说内核 ABI 与服务协议**（Linux 一类端口的做法）。后果：Go 程序静态、不依赖 glibc，0.2 的机制之后就能开始；要在 Go 里再实现一遍 POSIX 状态与各服务的客户端，没有可照抄的上游端口。
- **先用第二种的最小子集（内存、线程、时钟、标准流）做探针，正式端口走第一种**。后果：运行时对内核的要求早暴露；多一段要丢弃的工作。

研究的推荐是第一种，不做早期探针。理由：已定设计把 POSIX 状态放在 C 库里，绕开它等于再造一套；Haiku 的分叉就是照 Solaris 端口改成的。它要求对已定文字的读法作一处确认，这是研究对 ADR-0009 的 Go 原生端口与条目的“首个配置（`CGO_ENABLED=0`）”的意见：上游有一类端口在不启用 cgo 时也经 C 库发系统调用（OpenBSD 自 Go 1.16 起，[L16] 已核对），本系统的 POSIX 状态按已定设计在 C 库里，所以路线不变，把“首个配置不用 cgo”读作“不含 C 代码、不需要 C 编译器”，不读作“不依赖原生 C 库”；这一读法随路线一题（Q-103）在 0.8 实例化时一并确认。受影响的是「完整 C++、Go 与上游门」条目与本代码的前提与时点。

**工程要点**

- 路线的后果（LG-QA5）：本系统的 POSIX 状态（描述符表、信号处置、当前目录）按已定设计在 C 库里。Go 若绕开 C 库直接说内核与服务协议，就要自己再实现一遍这些状态，并且与同一环境里 C 程序的约定（子进程继承描述符、进程服务的往返）对齐；若经 C 库，这些都现成，代价是 Go 排在 glibc 与动态装载之后、每个程序动态链接。
- 每个会被抢占的线程登记一个上调区；同类请求在挂起位里合并，嵌套超过保存槽时进程以故障结束（ADR-0034 决策 5），所以处理函数里不能再触发同类请求。
- 内存后端对应 KM 的保留、提交、丢弃；协程栈指针与 Go 堆指针不作长期持有的 IPC 或 DMA 缓冲。
- 状态与多核：调度器、堆与垃圾回收状态每进程；M（系统线程）每线程。跨核的正确性靠 futex 与上调的跨核版（0.3，ADR-0052 决策 11）。
- 规模（研究推算）：4–6 个任务，10–18 个 PR（研究的跨域整理估的是 6–10 个任务，含 LG08）。

**验证方法**

主机：交叉编译与静态检查。QEMU 的 1 个与 4 个虚拟处理器：运行时测试的冻结子集与三条负例。Pi 5：1、2、4 核各一遍；0.8 的门项在 Pi 5 与 CM5 加官方 IO 板上都取（约定 5）。主机上的并行度设置与 Linux 交叉构建只作参考（`casxi-build@d09ad4e:docs/architecture/standard-library-support.md:101`「只提供参考」）。等级：A0。

**版本落点**

- **0.8：全部。** 交付 Go 端口的首个配置与运行时核心（调度、垃圾回收、栈增长、异步抢占、熵与时钟）、主机上的交叉工具链与运行时测试的首批结果，作为「完整 C++、Go 与上游门」在 0.8 的内容。

依赖满足的最早时点：直接说内核的路线在 0.2 的机制（跨核版在 0.3）之后技术上就能开始；经 C 库的路线要等 0.7 的 glibc 与动态装载。研究原来的建议是落在现行 0.4，并照研究的跨域整理排在原生个性的最后、实例化前复核；定稿照阶段对照落在 0.8（ADR-0052 决策 22），排后与复核写成推荐默认（ADR-0052 决策 48 的 B4-03）。研究原来还推荐 Go 排在那一版的最后一个检查点；定稿给 0.8 建议的三个检查点里，原生 Go 与包与扩展、证明三门同在第二个，第三个是矩阵、上游门与稳定契约，切分在实例化时定（ADR-0052 决策 6）。

**风险**

永久树外的分叉，每半年要合并一次上游；先例里从第一次尝试到可用隔了十一年（研究的跨域整理）。缓解：先不做抢占与网络把最小配置跑通；按 LG-QA5 选借力多的路线。研究对“原生 Go 与原生 Lean 排在原生个性的最后并复核”的表态是支持，本域的证据（Go 的最小配置可以不做抢占与网络先跑通，有 Plan 9 的先例）不足以要求把它移出 1.0。

### LG08 Go 的网络轮询、cgo、标准库测试门与板上工具链

**功能描述**

本子功能交付 Go 端口的后两段与收尾：网络轮询器（让阻塞在网络与管道上的协程不占系统线程）、cgo（Go 与 C 互相调用）、Go 标准库冻结包的测试门、真实第三方程序的验收，以及 Go 工具链在设备上运行。条目原文是 `casxi-build@d09ad4e:plans/krepi-target-scope.md:337`「netpoll 与 cgo、Go 标准库冻结包测试」。层次：库与验收。所挂条目是「完整 C++、Go 与上游门」，归属 0.8，本代码是它在归属版本里的内容；板上工具链在标准库支持页是“另记”（`casxi-build@d09ad4e:docs/architecture/standard-library-support.md:101`「先验证交叉构建的 Go 程序，板上 Go 工具链自举另记」），条目没有它，属新增内容。边界：网络服务与套接字在 NW04、NW05（0.7）；C 工具链在 LG18。

**示例**

一个 Go 的 HTTP 服务端与客户端在设备上经回环与真实网络通信，TLS 握手成功，一万个空闲连接只占少量线程。一个 cgo 程序调用 C 库函数，C 再回调 Go。`go test` 对冻结的标准库包清单运行。负例一：连接在等待中被对端关闭与被截止时间打断同时发生，协程只被唤醒一次。负例二：C 代码创建的线程回调进 Go，运行时正确接管；该线程退出后不泄漏。负例三：纯 Go 的结果与 cgo 的结果分开登记（`casxi-build@d09ad4e:docs/architecture/standard-library-support.md:99`「纯 Go 与 cgo 分列」）。

**理论基础**

网络轮询器把“描述符可读写”的事件集中到一个等待点，唤醒对应的协程。原生层没有 epoll，等待点要建在 wait set 或 C 库的 `poll` 上；唤醒是合并的，数据是否就绪要重新检查。cgo 是两套调用约定之间的桥：切换栈、保存运行时状态、处理外来线程。

**实际应用**

- 上游的轮询器按系统各一份（实测文件大小，Go 1.27.4）：epoll 的 5.3 KB，kqueue 的 4.8 KB，Solaris 事件端口的 11.6 KB，AIX 的 5.3 KB，WASI 的 6.1 KB，另有给不支持轮询的系统用的桩 1.6 KB [L12]。AIX 的一份建在经 libc 调用的 `poll` 加一条非阻塞的唤醒管道上 [L41]（已核对源文件），是“没有 epoll 的系统”最近的样板。
- Go 的官方工具链自 1.21 起以关闭 cgo 的方式构建：[L43]“Go 1.21 completed the removal of these relevant inputs by building the toolchain with `cgo` disabled”（已核对；研究的跨域整理引的是同一篇），是不含 C 代码的 Go 程序；所以端口一旦能运行 Go 程序，把工具链本身交叉编译到设备上不需要另一次移植。但它在设备上运行时要起子进程（`go` 命令调编译器与链接器）、写出可执行文件并立刻执行它，所以前提是端口的 `os/exec` 完整、构建会话持可执行内存 capability（约定 10），`go test` 还要能运行刚链接的测试程序。它装在设备上约 0.24 GiB（研究的跨域整理）。
- 第三方模块普遍经 `golang.org/x/sys` 按系统名分支（研究的跨域整理）；本系统的名字不在上游，凡用到它的模块都要换带支持的分叉。
- Hurd 至今没有官方 Go 编译器的端口；Haiku 的分叉只支持一种体系结构（研究的跨域整理）。

**接口与结果**

对 Go 程序：完整的标准库（`casxi-build@d09ad4e:docs/architecture/standard-library-support.md:27`「完整 Go 标准库与匹配的 gc 编译器/runtime」）。对 QE：Go 一栏的兼容记录。涉及 CAP-22、DR32；Go 现在不在 IF-21 的参与方与列举里，研究的推荐是把 Go 运行时补进 IF-21 的参与方与列举，写明第 2、3、4、9 项对它适用，即 LG-QB4（0.2 实例化时问：目标全集 0.2 一节的 B-24），它回应的是 RT 域的 RT-QB10（0.2 实例化时问：目标全集 0.2 一节的 B-22）。交付物：轮询器、cgo 的运行时支持与七种构建模式的处置表、标准库测试的冻结清单与结果、设备上的 Go 工具链包。

**前置条件**

LG07；NW04、NW05（网络，0.7）；KI05（wait set 的源，0.3）与 KI16（就绪协议，原生 `poll` 的部分在 0.7）；LG18（cgo 要 C 编译器，0.8）；RT17（共享库与插件模式，0.7）。还没有定的：冻结包清单与通过线的写法，即 LG-QB6（0.2 实例化时问：目标全集 0.2 一节的 B-24），研究的推荐见 LG06；板上工具链是否进 1.0 的必备，即 LG-QA7（0.8 实例化时问：目标全集 0.8 一节的 Q-105），研究的推荐是板上 Go 工具链随 Go 端口作可选包、不进门（比较见 LG19）。

**工程要点**

- 轮询器的等待点若建在 wait set 上，描述符的代次与“关闭与截止竞争”的规则直接来自内核机制；若经 C 库的 `poll`，沿用 RT11（0.7）的就绪通路。两种都要“唤醒后重查”。
- cgo 的外来线程要登记上调区之后才能被抢占；信号掩码、线程局部存储的键与析构由 C 库管。
- 垃圾回收线程、因阻塞调用多起的线程与 cgo 的线程都归同一个 Job 的预算（约定 9）；`debug.SetMemoryLimit` 是软限制，不代替配额。
- 状态与多核：轮询器每进程一个；Pi 5 上 1、2、4 核与满载交互都要验。
- 规模（研究推算）：3–5 个任务，8–14 个 PR。

**验证方法**

主机：冻结包的测试程序全部交叉编译通过，cgo 路径用交叉 C 编译器链接成功（只作构建证据，不作运行证据）。QEMU：标准库冻结包的测试全跑，网络行在虚拟网卡上。Pi 5：真实第三方程序、取消与内存耗尽与进程故障后的重复回收、多核与满载交互（`casxi-build@d09ad4e:docs/architecture/standard-library-support.md:101`「先验证交叉构建的 Go 程序」之后的各项）；0.8 的门第 1 项里 Go 的上游测试门在 Pi 5 与 CM5 加官方 IO 板上都跑（约定 5）。等级：A0。

**版本落点**

- **0.8：全部。** 交付网络轮询器、cgo 的运行时支持、Go 标准库冻结包的测试门、真实第三方程序的验收与设备上的 Go 工具链包，作为「完整 C++、Go 与上游门」在 0.8 的内容；Go 一栏进 0.8 的门第 1 项，板上工具链同版交付但不进门（研究的推荐，随 LG-QA7 定）。

依赖满足的最早时点：LG07 与网络（0.7）之后，cgo 另要同版的 LG18。研究原来的建议是落在现行 0.4，随 LG07，板上工具链同版交付但不进阶段门；定稿照阶段对照落在 0.8（ADR-0052 决策 22），0.8 建议的第二个检查点写的就是“Go 程序与工具链在设备上运行”（ADR-0052 决策 6）。

**风险**

标准库测试里依赖 Linux 特性的用例多，逐个判定“不适用”费工。缓解：冻结清单按包定，跳过项逐条写原因。

### LG09 原生 CPython 的构建与标准库分区

**功能描述**

本子功能交付完整配置的原生 CPython：对着 glibc 原生移植的构建配方、平台身份（解释器自报的系统名与平台串）、各可选依赖的接入，以及一份按冻结的标准库分区逐行登记的运行报告。条目原文是 `casxi-build@d09ad4e:plans/krepi-target-scope.md:338`「原生 CPython 构建配方与按冻结标准库分区的运行报告」。层次：库与验收。所挂条目是「完整 CPython 生态」，归属 0.8，本代码是它在归属版本里的内容。边界：导入授权、worker 与会话在 LG10；pip 与轮子在 LG11；扩展构建在 LG12；C 库与动态装载在 RT（0.7）；TLS 库在 NW14（0.7）。

**示例**

解释器动态链接原生 C 库，`import` 标准库各模块，跑上游回归测试的冻结子集；报告表每行一个模块：通过、上游写明不适用（附出处）、缺口（附承接者）。负例一：`subprocess` 在子进程创建失败时抛出带原因的异常，不挂起。负例二：`ssl` 在信任库缺失时握手失败并说明，不退化为不校验。负例三：把模块从构建里删掉来让报告变绿不被接受（`casxi-build@d09ad4e:docs/architecture/runtime-integration.md:13`「不以裁剪模块关闭完整目标」）。

**理论基础**

CPython 的可移植性建在 C 库上：解释器只认 POSIX 与 C 标准的接口，平台差异收在配置脚本的探测结果与少数几处按系统名的分支里。所以移植的工作量取决于 C 库忠实的程度，而“完整”的分母是标准库的模块清单加每个模块的测试。

**实际应用**

- 补丁量：SerenityOS 5 个、Haiku 21 个（研究的跨域整理）；Termux 在 Android 上 12 个，内容是改写死的路径、关掉多架构探测、修扩展的链接方式一类 [L9]（实测文件名）。新系统不在上游的支持等级里，补丁长期自带（研究的跨域整理）。
- 上游怎样标“不适用”。文档给每个接口写可用性说明；对 WebAssembly 写进程一类接口 [L2]“are not available or always fail with an error”，对移动平台写 [L2]“Python modules that involve console manipulation (such as `curses` and `readline`) are not available on mobile platforms”（已核对）。iOS 的移植提案写子进程不可用、`tkinter` 不可用，测试套件靠一个专门的工程在模拟器里跑 [L3]（已核对）。这给了“上游明确不适用”一个可核对的形式；本系统的分区表可以逐模块引用同类说明，但本系统自己的理由要另写。
- 可选依赖的版本下限由上游写明：`ssl` 与 `hashlib` 要 OpenSSL 1.1.1 以上（页面同时写这是可构建的最低版本、该系列已不再有公开的安全修复，建议用受支持的长期维护系列），`ctypes` 用 libffi（推荐 3.3.0），`tkinter` 要 Tcl/Tk 8.5.12 以上 [L4]（已核对）。这带来一处跨域的约束：NW 若选的 TLS 库不提供 OpenSSL 的接口，CPython 就要自带一份 OpenSSL；而从源码构建 Lean 本来就要求 OpenSSL 3（LG04、LG14 所引），所以原生路径上大概率总有一份 OpenSSL 3，NW 的选型（NW02，0.7）宜把“由它同时供 CPython 与 Lean”列为比较项。研究的推荐是原生路径上 CPython 的 `ssl`、`hashlib` 与 Lean 的构建共用一份 OpenSSL 3：NW 选的 TLS 库若不提供 OpenSSL 的接口，这一份由本域的配方带，并作为 NW02 选型的一个比较项写明，即 LG-QB23（0.2 实例化时问：目标全集 0.2 一节的 B-24）。
- `tkinter` 没有承载者：Tk 只有 X11 后端，X11 只在 Linux 路径上（研究的跨域整理）；按契约 `casxi-build@d09ad4e:docs/architecture/runtime-integration.md:13`「仅上游明确不适用该平台的接口可标为不适用，并说明原因」，而上游并没有说它不适用于一个有 X11 客户端库的 POSIX 系统。
- Hurd 上 Debian 的 CPython 从未修改的源码构建成功（研究的跨域整理）；Redox 十年后 CPython 仍未完成，靠的是另一个 Rust 写的实现（研究的同类系统比较）：差别在 C 库。

**接口与结果**

对 Job 与文档（经 LG10、AP11）：完整的解释器。对 LG11 至 LG13：头文件、共享的解释器库、`sysconfig` 数据。涉及 CAP-13、IF-14、DR30（`casxi-build@d09ad4e:plans/krepi-target-scope.md:188`「statvfs 的 `f_fsid` 与 CPython 的预期不符」一类差异在 glibc 工作里处置）。交付物：构建配方与补丁集、平台身份表、分区报告、许可声明。

**前置条件**

RT09 至 RT18（C 库、线程、信号、进程、动态装载、文件语义，都在 0.7）；ST06（只读映像承载标准库，0.5）；NW14（TLS 库，0.7）；LG05（若带 C++ 写的可选模块，0.8）。已定：完整目标与五层分别登记（ADR-0009）；CAP-13 的原生路径部分（解释器、标准库、与文档和 Job 的接合）在 0.8 的门第 2 项验收（负责人 2026-11-16 已定，ADR-0052 决策 5）。还没有定的：功能版本（LG01）；分区表的来源（原定的审计登记簿已取消，由本条目自己冻结）；`tkinter` 的处置，即 LG-QA9（0.7 实例化时问：目标全集 0.7 一节的 B-07）。

LG-QA9 研究比较过三种做法：

- **原生构建里标为“本平台不提供、由 Linux 路径承载”**，写明原因。后果：不增工作；要在“只有上游明确不适用才能标不适用”的规则旁加一类处置，由负责人认可。
- **原生移植 Tk 与 X11 客户端库**，连到 Linux 路径上的 X 服务器。后果：原生标准库完整；两个大库的移植加一条跨个性的连接，计划里没有。
- **留作缺口**。后果：分区报告里永远有一行缺口，“完整”关不上。

研究的推荐是第一种。理由：图形工具包走 Linux 路径是已定的（ADR-0033 决策 23）；上游对移动平台也是按平台条件标不可用的 [L2]。这一推荐连着研究对运行时契约“仅上游明确不适用该平台的接口可标为不适用”一句的意见：上游对移动平台就是按平台的控制台与图形条件标不可用的 [L2]、[L3]，所以宜增加一类“由另一条已定路径承载”的处置，逐项由负责人认可，防止它被用成裁剪。它只在 CAP-13、CAP-21 分两条路径各验一部分时成立，负责人已取这一读法（ADR-0052 决策 5），这一项随 0.7 实例化时的推荐默认组 B-07 确认。受影响的是 CPython 条目的分区规则与运行时契约的一句。

**工程要点**

- 先在主机上交叉构建（要同版本的主机 Python 与站点配置，LG03 所引），设备上重建解释器放在本机工具链到位之后，作为工具链的一个验收样例而不是前提。
- 线程运行时要 C 库提供单调时钟的条件等待、线程号与线程名（旧树的十个覆盖层给出的清单，`casxi-system@ec8305c:docs/cpython-thread-startup.md:18`「Casxi requires `CONDATTR_MONOTONIC`」）。
- 上游测试套件约 37 MB，默认不随机安装，跑门时再装（研究的跨域整理）；研究的推荐是 CPython 的上游测试套件、官方 Linux 版 Lean 与 Linux 路径的 CPython 都不随机预装、跑门时再装，即 LG-QB13（0.2 实例化时问：目标全集 0.2 一节的 B-24）。
- 实验性的 JIT 与自由线程构建都不取默认：前者见 LG21，后者在 3.14 是“受支持但可选” [L8]（已核对），是否另备一份由引擎 ADR 定。
- 状态与多核：解释器状态每进程，全局解释器锁之下一个作业内只有一个线程在执行字节码；作业间并行靠多进程。
- 规模（研究推算）：3–5 个任务，8–14 个 PR（研究的跨域整理估的是 4–6 个任务）。

**验证方法**

主机：交叉构建可重复。QEMU：回归测试的冻结子集全跑，生成分区报告。Pi 5：同一子集的抽样与性能基线；0.8 的门第 2 项在 Pi 5 与 CM5 加官方 IO 板上取（ADR-0052 决策 4）。等级：A0。

**版本落点**

- **0.8：全部。** 交付原生 CPython 的构建配方与补丁集、平台身份表与按冻结标准库分区逐行登记的运行报告，作为「完整 CPython 生态」在 0.8 的内容，原生路径部分进 0.8 的门第 2 项。

依赖满足的最早时点：0.7 的 glibc 动态装载与文件语义之后；不依赖网络与本机工具链。研究原来的建议是落在现行 0.4，它与 LG10 合起来是“文档里运行完整 Python”这个中间点；定稿照阶段对照落在 0.8（ADR-0052 决策 22），这个中间点就是 0.8 建议的第一个检查点“文档里的完整 Python 与本机工具链”（ADR-0052 决策 6）。

**风险**

分母（模块清单）在执行中才发现，重蹈旧树的覆辙；CPython 每年 10 月一个功能版本（研究的跨域整理），补丁集与分区表每跟一次要前移、重跑一次；`ssl` 一项被 NW 的 TLS 库选型牵住。缓解：第一条判据就冻结分区表；每行只有三种处置；功能版本在 0.8 实例化时选定后钉住（LG24）。

### LG10 CPython 的导入授权、worker 剖面与会话

**功能描述**

本子功能交付把完整 CPython 变成“系统里的一个受控 worker”的那一层：导入路径只来自授权的位置（`casxi-build@d09ad4e:plans/krepi-target-scope.md:338`「导入授权由 PAL 执行」）；worker 拿到的权限只有项目目录、标准流与批准的端点；每会话的标准流（文件结束、背压、输入取消）；交互终端与 REPL 的运行；持久会话与跨作业清理；取消、堆耗尽与重复回收的行为。层次：库（加 worker 程序）。所挂条目有两个，都归属 0.8：「完整 CPython 生态」的场景与导入授权两点，以及「平台 ABI/SDK v1 稳定契约」的“真实 Python 在发布配置上运行”；本代码是两者在归属版本里的内容。持久会话与每会话标准流在条目里没有文字，研究建议写进 CPython 条目，定稿照此处置（推荐默认，ADR-0052 决策 48 的 B2-44）。边界：worker 的授权规则、文档级调用的协议、Job 的取消状态机在 AP11、AP05；终端设备与 shell 在 RT19、RT20（0.7）；终端与编辑器的界面在 kosmo。

**示例**

文档里的一个 Python 单元运行：worker 以隔离方式启动，搜索路径只有只读映像里的标准库与项目的虚拟环境；脚本的输出经有界的流回到界面。持久会话里先定义变量、再在下一个单元里用到它；强杀之后会话丢失并如实显示。负例一：当前目录下放一个与标准库同名的文件，不会被导入。负例二：无限循环在安全点被取消；不响应的被强杀。负例三：把全部内存清零不能当作“会话已清理”（`casxi-build@d09ad4e:docs/architecture/microkernel.md:71`「不能将全部内存归零作为持久会话验收」）。负例四：带副作用的单元不因重绘而重跑（AP10 主）。

**理论基础**

导入授权有两层。进程内的一层管“解释器去哪里找模块”，它防误用、不防攻击（约定 3）；进程外的一层是交给 worker 的文件命名空间，它才是强制点。会话的可停止性来自“一个进程只有一个可独立停止的活动作业”（`casxi-build@d09ad4e:docs/architecture/microkernel.md:71`「同一进程只承载一个可独立停止的活动作业；强杀会丢失该解释器会话状态」）。

**实际应用**

- 上游已有收紧搜索路径的开关：隔离模式蕴含 `-E`、`-P`、`-s` 三个选项，在这一模式下 [L5]“Python does not prepend the potentially unsafe path `sys._path0` to `sys.path`, and ignores all PYTHON* environment variables”（已核对现行文档；原稿所引的英文句子出自旧版文档，意思相同）。旧树发现默认的路径宏不限制运行时导入（DR31，`casxi-build@d09ad4e:plans/krepi-target-scope.md:189`「CPython 的导入授权由 PAL 执行，不依赖路径宏」）；用隔离模式加显式的搜索路径配置，可以不改解释器源码做到进程内的一层。
- Jupyter 把解释器放在独立的内核进程里，前端经消息协议提交代码（AP11 所引）；它的“重启内核”就是强杀后丢会话。
- 计算器的做法：NumWorks 的考试模式可以按地区规则停用 Python 脚本 [L40]（检索摘要）；TI-Nspire 的 Python 在文档内运行（研究的同类系统比较）。
- PTY 到位之前，交互终端只能是“作业流控制台”：界面自己做行编辑，整块提交，输出经作业的有界流返回。这是已入库的 kosmo 研究的结论：`casxi-build@d09ad4e:docs/research/kosmo-target/u-views-first-party-apps.md:1095`「它是 krepi 0.4 之前 Python 交互终端唯一可行的形态」；那一句的“krepi 0.4”是现行的号，定稿里 PTY（RT19）在 0.7、完整 CPython 在 0.8。研究的推荐是把 CAP-13 一行的“交互终端”读作终端设备与 REPL 的运行，终端界面归 kosmo，PTY 到位之前用作业流控制台，即 LG-QB11（0.2 实例化时问：目标全集 0.2 一节的 B-24）。

**接口与结果**

对 Job 服务与文档服务：Python worker 的两种形态（一次性、持久会话）。对 kosmo：标准流与诊断（位置按 UTF-8 字节区间，源版本随作业）。涉及 CAP-13 的验收维度（`casxi-build@d09ad4e:docs/product/capabilities.md:43`「库版本、命名空间、依赖、导入权限、取消与资源上限」）、IF-14、DR31、整机流程 4。交付物：worker 程序、启动配置、会话清理清单、PY 门的场景集。

**前置条件**

LG09、LG02；AP04、AP05（0.2）与 AP11（文档级调用与 checker 绑定的部分在 0.8）；ST09（worker 的命名空间，0.5）；RT19（真正的终端，0.7）。已定：授权边界是进程；工作进程不开窗口。研究写时还待定的“门是否要求编程应用的界面到场”是 LG-QA4（已定：ADR-0052 决策 5）：负责人 2026-11-16 已定 CAP-13、CAP-21 分两条路径各验一部分，原生路径部分（解释器、标准库、与文档和 Job 的接合）在 0.8 的门第 2 项验收；整机流程 4 的设备收据是 0.8 的门第 3 项，锁 kosmo 编程与证明版的标签，标签或证明工作台应用未到时移到 0.9 的首个检查点，并在 1.0 的联合验收里重验。研究原来的推荐是阶段门只认 krepi 一侧、流程 4 的界面部分作不进门的联合验收，比较见 LG15。

**工程要点**

- 跨作业清理的清单要区分保留的（模块、全局变量）与临时的（打开的文件、子进程、线程、临时目录）；可复用的 worker 必须过这份清单才复用，否则每作业一个新进程。
- 取消的接线：上调处理函数只置位，解释器在字节码之间检查；阻塞在系统调用里的由线程中断打断（ADR-0034 决策 5）。
- 堆耗尽：Job 的内存上限落到进程的提交上限，分配失败变成语言级的内存错误；这条路径要在真实上限下测，不能只在主机上模拟。
- 一旦 worker 持可执行内存 capability（装了带原生代码的包），进程内的导入授权不再成立，声明里要写明（约定 3）。
- 状态与多核：会话状态每进程；标准流的有界缓冲在 Job 服务一侧。两个会话在两个核上互不影响。
- 规模（研究推算）：2–4 个任务，6–10 个 PR。

**验证方法**

主机：启动配置与清理清单的单元测试。QEMU：PY 门的场景（`casxi-build@d09ad4e:docs/architecture/runtime-integration.md:60`「无限循环可停止，堆耗尽可控，重复运行资源回收，GUI 联动与保存重开」）加四条负例。Pi 5：同一组，另测会话的常驻内存；0.8 的门第 2 项在 Pi 5 与 CM5 加官方 IO 板上取，流程 4 的设备收据在 CM5 加官方 IO 板与横握整机上取（ADR-0052 决策 4）。等级：A1。

**版本落点**

- **0.8：全部。** 交付 Python worker 的两种形态、启动配置、会话清理清单与 PY 门的场景集，作为「完整 CPython 生态」与「平台 ABI/SDK v1 稳定契约」在 0.8 的内容，赶在稳定契约冻结之前在发布配置上取得收据。

依赖满足的最早时点：随 LG09，另要 0.7 的 PTY。研究原来的建议是落在现行 0.4，与 LG09 同一检查点，稳定契约之前必须完成；定稿照阶段对照落在 0.8（ADR-0052 决策 22），仍与 LG09 同在 0.8 建议的第一个检查点（ADR-0052 决策 6），并赶在 0.8 的门第 4 项（稳定契约冻结）之前。

**风险**

持久会话的清理语义含糊，变成“看起来清了”；隔离模式等上游开关的确切行为随版本改写（3.14 之后的文档已把 `-I` 的说法改成 `sys._path0`），启动配置依赖它们时每次升级要复验。缓解：清单逐项可测；不满足就不复用进程；启动配置的验收用例写成行为（搜索路径里有什么），不写成开关名。

### LG11 venv、pip、包来源与轮子标签

**功能描述**

本子功能交付在设备上装 Python 包的整条路：虚拟环境、随解释器带的 pip、两种来源（离线的轮子仓库与经 TLS 的索引）、按锁定摘要核对、原生平台的轮子标签与 pip 的标签判定。条目原文是 `casxi-build@d09ad4e:plans/krepi-target-scope.md:338`「目标上的 venv、ensurepip 与 pip（离线 wheelhouse 与 TLS 索引，依赖的来源按锁定的摘要核对）」。层次：库与工具。所挂条目是「完整 CPython 生态」，归属 0.8，本代码是它在归属版本里的内容；轮子标签与原生扩展包的来源在条目里没有文字，属新增内容。边界：联网与信任库在 NW15（0.7）、NW16（0.8）；带原生代码的包怎样构建在 LG12；已安装内容的执行权在 SL04，运行时生成代码与装载的处置表在 LG21（KM13 已并入 LG21、RT17、SL04）。

**示例**

在项目目录建虚拟环境，从离线仓库按一份带摘要的需求文件装一组纯 Python 包；再经索引装一次，TLS 校验主机名。负例一：某个文件的摘要对不上，整次安装失败、不留半装的包。负例二：索引返回一个 Linux 的 manylinux 轮子，pip 判定平台不符、不装。负例三：断网时离线仓库齐备则安装照常，不齐备则给出缺哪个包。

**理论基础**

轮子文件名里的三段标签（解释器、ABI、平台）决定它能不能装。平台段是安装方与发布方之间的 ABI 约定：manylinux 的约定是“只依赖一张白名单上的系统库与不高于某版本的符号”（研究的跨域整理）。原生平台需要自己的平台段，它不继承 Linux 的身份（`casxi-build@d09ad4e:docs/decisions/0009-native-runtime-providers.md:22`「原生使用 glibc 不赋予 Linux/manylinux 二进制或 wheel 身份」）。

**实际应用**

- PyPI 只放行固定的几类平台标签，原生平台的轮子传不上去（研究的跨域整理）；所以原生的二进制轮子只有两个来源：设备上从源码构建，或 krepi 自己建轮子仓库。Pyodide 的配方仓库现有 332 个包目录 [L11]（实测），Mobile Forge 在上游接手后半退役 [L10]（已核对）。
- 新平台的标签都带版本：iOS 的是 `ios_12_0_arm64_iphoneos` 的形式，含最低系统版本 [L3]（已核对）；manylinux 带 glibc 版本。旧树定的 `casxi_aarch64` 不带版本，它自己的文档承认 `casxi-system@ec8305c:docs/python-native-tags.md:94`「The versionless platform tag」不能说明库的符号版本与提供者是否兼容。
- pip 的安全安装文档：摘要核对模式 [L7]“is an all-or-nothing proposition”，所有需求与依赖都要钉版本并带摘要，建议同时只收二进制包（已核对）。这正是“按锁定的摘要核对”的现成机制；索引给的摘要 [L7]“is not a useful guard against tampering”，要用本地需求文件里的。
- 旧树发现 pip 随带的标签逻辑对所钉版本会多产出一类自由线程的稳定 ABI 标签，原生适配要去掉它（`casxi-system@ec8305c:docs/python-native-tags.md:53`「The native adaptation must therefore remove `abi3t` for this CPython pin and」拒绝几种覆盖）。

**接口与结果**

对用户与构建脚本：`python -m venv`、`pip`。对 kyto 的软件侧需求 SR02（离线安装、构建与重建）：kyto 的研究判它已有落点，`casxi-build@d09ad4e:docs/research/kyto-target-foundations.md:552`「已有落点：krepi 0.4」，指的是「完整 CPython 生态」的离线轮子仓库；那一句的 krepi 0.4 是现行的号，按条目读作 0.8（ADR-0052 决策 25）。涉及 CAP-13、IF-14。交付物：pip 与标签的适配补丁、平台标签的定义、离线仓库的布局与生成工具（主机上）、两种来源的验收记录。

**前置条件**

LG09；RT14（子进程，pip 要起子进程，0.7）；ST11（可写卷放虚拟环境，0.6）；NW14 至 NW16（索引一路，0.7 与 0.8）。已定：包是工作区代码（ADR-0020 决策 11）；「完整 CPython 生态」的前提补 0.6 的可写文件系统（推荐默认，ADR-0052 决策 48 的 B1-25）。还没有定的：系统名，即 RT-QA6（0.2 实例化时问：目标全集 0.2 一节的 Q-067）；平台标签带不带版本、原生扩展包从哪里来，即 LG-QA8（0.8 实例化时问：目标全集 0.8 一节的 Q-106）。

LG-QA8 研究比较过三种做法：

- **标签带稳定契约的主版本；原生路径只承诺纯 Python 包与冻结样例，不建轮子仓库。** 后果：轮子与 ABI 主版本绑定，主版本退役时旧轮子自然失效；带原生代码的任意包可能装不上，要写明。
- **标签不带版本（旧树的写法），其余同上。** 后果：最简单；ABI 主版本升级时分不清新旧轮子。
- **标签带版本，并由 krepi 自建轮子仓库覆盖前若干个项目。** 后果：体验最好；一项没有尽头的维护（先例是三百多个包的配方）。

研究的推荐是第一种。理由：iOS 与 manylinux 的标签都带版本 [L3]；旧树自己承认无版本标签说明不了符号版本；研究的跨域整理也推荐不建仓库。受影响的是 CPython 条目、平台标签的定义、稳定契约与系统名的定名；与系统名一起定更好。它以 CAP-13、CAP-21 分两条路径各验一部分为前提（负责人 2026-11-16 已定，ADR-0052 决策 5）：要 Linux 轮子的包由 0.9 的 Linux 路径承载。

**工程要点**

- 只读映像里的解释器不允许 pip 往系统目录装；用上游的“外部管理环境”标记把安装引到虚拟环境：标记文件 `EXTERNALLY-MANAGED` 放在 `sysconfig` 的标准库目录里，安装者在虚拟环境之外见到它就报错，虚拟环境不受限 [L47]（已核对）。虚拟环境在可写卷上。
- 标签的判定要在三处一致：索引筛选、直接给轮子文件、缓存。旧树已指出 pip 另有一处独立缓存要用同一策略。
- 离线仓库由主机构建并随可选包安装；numpy 一级的原生轮子主机预构建后放进去（研究的跨域整理）。
- 状态与多核：虚拟环境是文件；并发的两次安装靠文件锁，不靠进程内状态。
- 规模（研究推算）：2–3 个任务，4–8 个 PR（研究的跨域整理估的也是 2–3 个任务）。

**验证方法**

主机：标签序列与上游测试断言对照。QEMU：离线与在线各一次，三条负例；pip 自带测试的冻结子集。Pi 5：离线一次。等级：A0。

**版本落点**

- **0.8：全部。** 交付虚拟环境、pip 与标签的适配补丁、原生平台标签的定义、离线仓库的布局与生成工具，以及离线与经 TLS 索引两种来源的验收记录，作为「完整 CPython 生态」在 0.8 的内容。

依赖满足的最早时点：离线一路在 LG09 与可写卷（0.6）之后；在线一路要网络与 TLS（0.7）与 NW16 的联网接线（0.8）。研究原来的建议是落在现行 0.4，离线一路在 LG09 与可写卷之后，在线一路与 NW16 同一个检查点；定稿照阶段对照落在 0.8（ADR-0052 决策 22），装包在 0.8 建议的第二个检查点“包与扩展、证明三门、原生 Go 与 Linux 最小探针”之内（ADR-0052 决策 6）。

**风险**

平台标签定晚或改名，已发的轮子全部作废；PyPI 不收自定义平台标签（研究的跨域整理），原生轮子只能来自设备上构建或 krepi 自己的离线仓库；pip 与 packaging 的标签逻辑随版本变（旧树已见过 `abi3t` 一例），每次升级 pip 都要重跑标签断言。缓解：标签与系统名、稳定契约的主版本一起定；pip 随解释器钉版本。

### LG12 原生扩展的构建与生态样例包

**功能描述**

本子功能交付“带原生代码的 Python 包”这条链路：CPython 的 C 接口与稳定 ABI、扩展模块的动态装载、在设备上从源码包构建并导入一个 C 或 C++ 扩展、隔离构建与构建后端、一份冻结的生态样例包。条目原文是 `casxi-build@d09ad4e:plans/krepi-target-scope.md:338`「C/C++ 原生扩展在设备上构建与导入，冻结生态样例包」，名单 `casxi-build@d09ad4e:plans/krepi-target-scope.md:338`「生态样例包名单由负责人确认」。层次：库与验收。所挂条目是「完整 CPython 生态」，归属 0.8，本代码是它在归属版本里的内容；隔离构建、构建后端与“其他语言生成的扩展”在条目里没有文字，属新增内容。边界：`dlopen` 与装载工作区代码的序列在 RT17；执行权的机制在 KM12，授予策略在 SL04；各运行时生成代码之处的处置表在 LG21；编译器在 LG18，其他语言的工具链在 LG19。

**示例**

`pip install` 一个只有源码包的小型 C 扩展：pip 建一个隔离的构建环境、装上它声明的构建依赖、起子进程调用构建后端、调本机编译器、产出轮子、装进虚拟环境、`import` 成功。样例包里的 NumPy 从离线仓库装预构建的原生轮子，跑它自带测试的冻结子集。负例一：worker 没有可执行内存 capability 时，刚编出来的扩展装载被拒，错误说明原因。负例二：扩展在装载时改了浮点环境，被拒绝或在返回前恢复（IF-21 第 4 项，RT17 主）。负例三：构建中途内存超限，构建以资源错误结束，虚拟环境不留半成品。

**理论基础**

Python 的打包标准把构建分成前端与后端：[L6]“The actual building is done by each source tree's build backend”，前端 [L6]“should call each hook in a fresh subprocess”，并在构建依赖都可导入的环境里运行（已核对）。所以“设备上构建扩展”要的不只是编译器，还有子进程、虚拟环境、取构建依赖的来源（网络或离线仓库）。契约把这些都列为必需链路（`casxi-build@d09ad4e:docs/architecture/runtime-integration.md:13`「隔离构建及其构建后端」）。

**实际应用**

- 长尾有多长：PyPI 下载量前 1000 的项目里，去掉绑定 GPU 与 Windows 的之后，新平台上必须本地构建的有 152 个；前 360 的样本里 31% 要 Rust 工具链、17 个用 Cython、13 个含 C++，要 Fortran 的只有 SciPy（研究的跨域整理）。契约已预见这一点：`casxi-build@d09ad4e:docs/architecture/runtime-integration.md:13`「其他语言生成的扩展还需其实际工具链与运行库依赖」。
- NumPy 从源码构建要 C 与 C++ 编译器、线性代数库与 pkg-config；常用包里按系统名分支的代码要逐个补（研究的跨域整理举了 psutil、OpenBLAS）。在设备上编译大型 C++ 每个作业 1.5–2 GB（研究的跨域整理），所以研究的跨域整理建议设备上只构建小型扩展。
- 自己维护轮子集合的先例：Pyodide 332 个包目录 [L11]（实测）；Mobile Forge 26 个配方后半退役 [L10]（实测与已核对）；Haiku 的移植集合里有 NumPy、pandas 一类（研究的跨域整理）。都是逐包的长期投入。
- 契约对样例的定位：`casxi-build@d09ad4e:docs/architecture/runtime-integration.md:15`「以 NumPy、SymPy 等真实包作为生态联合验收」，同时样例不缩小通用目标。

**接口与结果**

对包的作者：头文件、`sysconfig` 的编译与链接参数、平台标签。对负责人：样例包名单（附每个包的安装后大小、是否含原生代码、主机构建还是设备构建，这是研究的跨域整理的建议）。涉及 CAP-13、IF-14、IF-21 第 4 项。交付物：扩展构建与装载的验收记录、样例包的结果表、兼容声明（绑定包版本、目标 ABI、构建配置与测试）。

**前置条件**

LG09、LG11、LG18、LG19、LG21（都在 0.8）；RT17（0.7）；KM12（执行权，0.4）与 SL04（授予策略：策略表在 0.6，原生生态消费者的复核在 0.8）；NW16（在线取构建依赖时，0.8）。研究写时依赖的 KM13（装载工作区代码的内存支撑）已并入 LG21、RT17、SL04。已定：CAP-13 里包安装与二进制扩展用 Linux 路径验收的部分在 0.9 的门关闭（负责人 2026-11-16 已定，ADR-0052 决策 5），原生一侧的冻结样例仍在设备上构建。还没有定的：样例包名单照条目原文由负责人确认（旧编号 OD-27、OD-18 的一部分），名单的选法写成按机制分类、不以广度为目标是研究的推荐，即 LG-QB6（0.2 实例化时问：目标全集 0.2 一节的 B-24）；原生路径承诺到哪一步与 LG11 是同一题，即 LG-QA8（0.8 实例化时问：目标全集 0.8 一节的 Q-106），研究的跨域整理推荐只承诺纯 Python 包与少量冻结样例。

**工程要点**

- 设备上构建的样例限定规模：编译单元数、单个作业的内存、总时间三个上限，数值按首样例的内存画像定（研究的跨域整理）。
- 扩展模块与解释器的共享库走文件后备映射，不读进匿名内存（研究的跨域整理）。
- 隔离构建会反复建临时虚拟环境，对文件操作的开销敏感；构建的并行度取 Job 的额度（LG19）。
- 兼容声明逐包写，不外推（约定 4）。
- 状态与多核：已装入的扩展表每进程；构建是多进程的，预算归同一个 Job。
- 规模（研究推算）：3–6 个任务，8–16 个 PR（研究的跨域整理估的也是 3–6 个任务，取决于名单）。

**验证方法**

主机：样例包里由主机预构建的原生轮子可重复构建，平台标签与 `sysconfig` 的编译参数与设备一侧一致。QEMU：C 扩展与 C++ 扩展各一个的“源码到导入”全程，三条负例；样例包的自带测试冻结子集。Pi 5：同一组，记录构建时间与峰值内存。等级：A0。

**版本落点**

- **0.8：全部。** 交付扩展构建与装载的验收记录、隔离构建与构建后端的支持、冻结生态样例包的结果表与逐包的兼容声明，作为「完整 CPython 生态」在 0.8 的内容。

依赖满足的最早时点：LG11 与 LG18 之后，是 CPython 这条线的最后一段。研究原来的建议是落在现行 0.4，在 pip 与本机工具链之后；定稿照阶段对照落在 0.8（ADR-0052 决策 22），在 0.8 建议的第二个检查点“包与扩展、证明三门、原生 Go 与 Linux 最小探针”之内（ADR-0052 决策 6）。

**风险**

名单一长就变成维护一个轮子集合。缓解：名单按机制选（纯 Python、C 扩展、C++ 扩展、数值库依赖各一类），广度交给 Linux 路径（LG23，0.9）。

### LG13 第一方 Python 模块与 kalyx 绑定

**功能描述**

完整的 CPython 到位后，Python 程序还要能碰到这台设备特有的东西。本子功能交付四类第一方模块：读写获准的文档变量与提交结果（文档与 Job 的客户端）；受控 I/O 与采集（CAP-16 的“面向用户脚本”一面）；经受限画布自绘；调用 kalyx 的计算机代数能力。层次：库。研究把它标为**新增**：现行条目都没有写这些模块。研究原来建议文档与 Job 模块挂「完整 CPython 生态」（它的“GUI 联动”场景要用），受控 I/O 模块挂「采集、外设控制与小组件」，画布模块随 kosmo 的受限画布，kalyx 绑定新设条目“kalyx 的 Python 绑定”。定稿把三部分都挂在「完整 CPython 生态」（归属 0.8）之下：文档、Job 与画布模块是它在归属版本里的内容，受控 I/O 模块（0.9）与 kalyx 的 Python 绑定（1.1）是它的余部；没有新设条目。Python 一侧的文档与 Job 模块原先也计在 AP11 里，这一部分由本代码承接，AP11 留协议、会话授权与 checker 绑定。边界：服务协议与授权在 AP11、AP22；画布宿主在 kosmo；绑定的语义规则与契约测试在 kalyx。

**示例**

脚本 `import` 文档模块，读问题变量 `a`，算出一列数，显式提交回文档；`import` 受控 I/O 模块，向采集盒下发一段电平序列；`import` 绘图模块，在受限画布上画一条曲线；`import` kalyx 的绑定，对一个表达式求精确导数，得到的是符号对象而不是浮点数。负例一：没有授权的变量读不到。负例二：脚本被强杀，受控输出由服务一侧回到安全态（AP22），模块不必做任何事。负例三：Python 的浮点数不被静默当成精确值交给 kalyx。

**理论基础**

第一方模块是“语言绑定”：它把服务协议或库的 C ABI 包成 Python 对象。授权不在模块里（约定 3），模块只是把 worker 已有的会话句柄用起来。绑定有三种做法：用 C 接口写扩展模块（可用稳定 ABI，一份二进制跨多个 Python 版本）；用 Rust 写再生成扩展（要面向本系统的 Rust 目标）；纯 Python 经外部函数接口调用 C ABI 的客户端库（不用编译，但回调要 LG21 的支持）。

**实际应用**

- kosmo 已定：`casxi-build@d09ad4e:docs/decisions/0033-kosmo-long-term-plan.md:75`「框架层到 1.0 只给 Rust API；其他语言经协议层的 C ABI 客户端库及其上的绑定接入」，`casxi-build@d09ad4e:docs/decisions/0033-kosmo-long-term-plan.md:331`「文档内的工作进程不开窗口，只经文档区域与受限画布」；自绘的程序拿到的是画布句柄（`kosmo@145628c:docs/scope.md:138`「A program that needs its own graphics gets a restricted canvas」）。
- kalyx 把绑定分成两半：语义规则与契约测试在 kalyx 1.0，`casxi-build@d09ad4e:plans/kalyx-target-scope.md:411`「绑定实现与引擎选定在 1.0 之后」归系统一侧。研究写时 krepi 没有承接它的条目，也没有现行 0.5 之后的阶段；定稿把它排在 1.1（见前置条件）。
- 计算器的 Python 都带厂商模块：把绘图、按键与设备功能做成可导入的模块是通行做法（NumWorks、TI 与 Casio 各有一组，凭已有知识，未核对）；TI-Nspire 的 Lua 用 `var.monitor` 订阅文档变量的变化 [L39]（已核对），是“脚本读文档变量”的同类接口。
- Jupyter 的内核对笔记本文件没有写权（AP11 所引）；本系统给 worker 的是范围受限的会话句柄。

**接口与结果**

对 Python 用户：四个可导入的模块。对 AP11、AP22：协议的 Python 客户端。对 kalyx：绑定的实现与契约测试的运行。涉及 CAP-13（文档级调用）、CAP-16、IF-12、IF-15、IF-26 的相邻面。交付物：模块、类型映射表（Python 值与文档类型化值、与 kalyx 值）、每个模块的越权负例。

**前置条件**

LG09、LG10（0.8）；AP09（类型化共享值：值容器与已登记各类在 0.4，其余各类在 0.9）、AP11（文档级调用的协议，0.8）、AP22（受控 I/O，0.9）；kosmo 的受限画布；kalyx 的语义规则（kalyx 1.0）。

kalyx 绑定由谁在哪一版做，研究写时是 LG-QA11（推荐默认：ADR-0052 决策 48 的 B3-10）。研究比较过三种做法：归 krepi，在现行 0.5 之后增设的版本里交付，与 kalyx 现行文字一致，要求 krepi 在那之后有版本，1.0 时 Python 里不能直接调用 CAS；归 krepi，提前到现行 0.5，前提是 kalyx 把语义规则与契约测试提前到它的某个 0.x 检查点，1.0 时 Python 能调用 CAS，kalyx 要改时点；归候选的 Python 应用仓库或 kalyx 自己，krepi 只验联合场景，krepi 不增条目，但要先定那个仓库。研究推荐第一种，并在本轮的版本结构里留出承接它的位置。定稿照此：kalyx 的 Python 绑定归 krepi 一侧实现，默认排在 1.1；kalyx 已定它在 1.0 之后，后果是 krepi 1.0 时 Python 里不能直接调用 CAS（推荐默认，ADR-0052 决策 48 的 B3-10）；它写进同 kalyx 的分工与 1.1 的内容（ADR-0052 决策 45、47）。

还没有定的：Linux 路径上的 Python 能不能用这些模块，即 AP-QA5（0.8 实例化时问：目标全集 0.8 一节的 Q-107）；绑定用哪种做法，研究的推荐是第一方 Python 模块做成只读映像里的扩展、用稳定 ABI，不做成设备上编译的包，即 LG-QB10（0.2 实例化时问：目标全集 0.2 一节的 B-24），随本域的技术默认这一组在 0.2 实例化时确认。

**工程要点**

- 值映射是难点：Python 的整数是任意精度，浮点是二进制双精度，文档的类型化值与 kalyx 的精确数各有定义域；映射表要写明每种转换是精确的、显式的还是被拒的。0.2 的引擎 ADR 没有 CAS 一侧的映射可依（研究的整理），所以首样例不含任何绑定。
- 用稳定 ABI 写的扩展不必随 Python 的补丁版本重编；它随只读映像发布，由提供者给执行权，不需要 worker 持可执行内存 capability。这是第一方模块宜做成映像内扩展、而不做成设备上编译的包的理由。
- 状态与多核：模块里只有会话句柄与缓存，每进程；阻塞的服务调用要释放全局解释器锁并可被取消。
- 规模（研究推算）：3–5 个任务，8–12 个 PR（文档与 Job 模块 1–2，受控 I/O 模块 1，画布模块 1–2）；kalyx 绑定另计 2–4 个任务。代码目录页在 1.1 那一部分记的任务与 PR 是 0，kalyx 绑定的规模在 1.1 一版另行加计。

**验证方法**

主机：类型映射的往返与拒绝用例。QEMU 与 Pi 5：每个模块的正例与越权负例；整机流程 4 的“GUI 联动与保存重开”。kalyx 绑定跑 kalyx 给的契约测试。等级：A1。

**版本落点**

- **0.8：文档、Job 与画布模块。** 交付读写获准的文档变量与提交结果的模块、Job 客户端与经受限画布自绘的模块，随 LG10 进「完整 CPython 生态」在 0.8 的内容。
- **0.9：受控 I/O 模块。** 交付受控 I/O 与采集的 Python 模块，随 AP22 的受控 I/O SDK 在 0.9 交付，是「完整 CPython 生态」的余部。
- **1.1：kalyx 的 Python 绑定。** 交付 kalyx 计算机代数能力的 Python 绑定与 kalyx 契约测试的运行，在 kalyx 的语义规则定稿之后，是「完整 CPython 生态」的余部。

依赖满足的最早时点：文档与 Job 模块随 LG10；受控 I/O 模块随 AP22；画布模块随 kosmo 的画布宿主；kalyx 绑定最早在 kalyx 的语义规则定稿之后（kalyx 1.0）。研究原来的建议是文档与 Job 模块、画布模块在现行 0.4，受控 I/O 模块在现行 0.5，kalyx 绑定在现行阶段之外、版本待定；定稿照阶段对照落在 0.8 与 0.9（ADR-0052 决策 22），kalyx 绑定在 1.1（推荐默认，ADR-0052 决策 48 的 B3-10）。1.1 是条件版本，内容到位才实例化（ADR-0052 决策 7）。

**风险**

研究写时的风险是没有条目，四类模块在实例化时无人认领，kalyx 绑定落在所有现行阶段之外；研究的缓解是本轮把它们写进条目或新设条目，定稿已把三部分挂在「完整 CPython 生态」之下、kalyx 绑定排在 1.1。余下的风险是 1.1 按条件实例化：kalyx 的语义规则若迟到，绑定跟着推后；1.0 时 Python 里不能直接调用 CAS 是写明的后果，不是缺陷。

### LG14 原生 Lean 工具链的移植

**功能描述**

本子功能交付在设备上原生运行的 Lean 工具链：编译器与前端、运行库、标准库的 `.olean`、Lake、独立检查器，以及它们依赖的库（C++ 运行库、GMP、libuv 的本系统后端）与外部工具。它是三道证明门与 Lake 工程的地基。层次：库与工具。所挂条目是「Lean 与形式化工作台」，归属 0.8，本代码是它在归属版本里的内容（条目只有整体，没有逐项）。边界：三门的定义与分权在 LG15；Lake 工程在 LG16；库缓存在 LG17；官方 Linux 发行包经兼容层运行在 LG23（0.9）；工作台应用在 krino。

**示例**

在设备上 `lean` 一个源文件得到 `.olean` 与诊断；`lean --run` 解释执行；编成 C 后由本机编译器链接成可执行文件并运行；语言服务器作为长驻作业给编辑器持续提供目标与诊断。负例一：源文件有类型错误，诊断带文件、版本与 UTF-8 字节区间。负例二：`.olean` 被截断，装载报错而不是进程故障。负例三：处理器相同或一个小检查器能跑，不算完整支持（`casxi-build@d09ad4e:docs/architecture/runtime-integration.md:28`「完整 Lean 移植是独立工作，不能由 CPU 架构相同推断可运行」）。

**理论基础**

Lean 的模块文件按内存里的表示直接落盘，[L17]“thus the file can be directly memory-mapped”（已核对）；多个进程映射同一个文件时共享物理页（研究的跨域整理）。所以 Lean 对系统的关键要求是文件后备的映射、映射时尊重地址提示（放不到请求的地址就要改写整份文件、变成私有内存，研究的跨域整理），以及内存紧张时这些页可回收。编译路线是先生成 C 再调 C 编译器（LG04 所引），没有运行时生成机器码。

**实际应用**

- 官方只支持几个主流平台，aarch64 Linux 是一等平台（研究的跨域整理）。树外的 FreeBSD 移植是 19 个补丁文件、增 181 行，依赖系统提供的 GMP、libuv、cadical 与单独移植的 `leantar`，构建要求 procfs；它在上游发版次日跟上（研究的跨域整理）。读法：Lean 自己的补丁很小，成本在它的前提。
- 前提里本系统缺的：libuv 的平台后端（每个没有 epoll 与 kqueue 的系统都要在 libuv 里有自己的源文件，研究的跨域整理；量级是共用的 `posix-poll.c` 之外一个约 170 行的平台文件，Hurd、Haiku、QNX 都如此 [L50]，行数实测）；OpenSSL 3（非 WebAssembly 的构建无条件要求它的 Crypto 与 SSL 两个组件 [L19]，已核对；研究的跨域整理也已列出）；用 Rust 写的 `leantar`（研究的跨域整理）；取可执行文件自身路径的办法（FreeBSD 的补丁在这一处加分支，Linux 上读 procfs）。GMP 不是硬前提：关掉 `USE_GMP` 用内建实现（LG04 所引），完整工具链仍宜接 GMP。
- Lake 调 C 编译器时先看环境变量，没有才 [L18]“fall back to the bundled tool in the Lean installation”；它还把一些命令委托给发行包之外的工具，页面点名 git（取 git 依赖）、tar 与 curl（取云端构建档案）等 [L18]（部分核对：页面约 31 万字符，读到前 20 万）。本系统上应让它用 LG18 的本机工具链，不随带第二套。
- 线程池的大小由 `LEAN_NUM_THREADS` 定，否则取逻辑处理器数，而且不是硬上限 [L22]（已核对）；Lake 没有限制并行作业数的选项（社区讨论，检索摘要；参考页前三分之二也没有）；并行度要从系统一侧给。
- 大小与内存：工具链解包后 2.7–3.0 GiB，是每个映像槽里最大的一项；构建一个导入部分 Mathlib 的证明连页缓存 2.6 GiB（研究的跨域整理）。

**接口与结果**

对 LG15、LG16、krino：`lean`、`lake`、检查器与标准库。对 KM：`.olean` 的映射要求（地址提示、可回收）。涉及 CAP-21、CAP-22（支持 Lean 与 Lake 开发）、IF-14。交付物：构建配方与补丁、依赖库的配方、平台后端、大小与内存的登记、许可声明。

**前置条件**

LG05（C++ 运行库）、LG18（C 编译与链接），都在 0.8；RT09 至 RT17（0.7）；KM08（文件后备对象，0.4）与 KM09（回收：收回一步的机制在 0.4，回收策略与整机用例在 0.6）、KM11（映射语义：对应表与内核一侧的缺口在 0.4）；OpenSSL 3（NW02 的 TLS 库选型若不是 OpenSSL，本子功能自带一份，NW14 共；两者共用一份是研究的推荐，即 LG-QB23（0.2 实例化时问：目标全集 0.2 一节的 B-24），比较见 LG09）；GMP 的交叉构建配方（LG04 在首样例用内建实现时，这一份在本子功能做）。已定：Lean 与 Lake 是明确的兼容目标（`casxi-build@d09ad4e:docs/architecture/standard-library-support.md:83`「不以“形式化引擎尚未选型”推迟平台规划」）；原生 Lean 与原生 Go 留在 1.0 之内、排在原生个性的最后、所在版本实例化之前复核一次，是推荐默认（ADR-0052 决策 48 的 B4-03），复核由 0.8 实例化的计划变更提问（目标全集 0.8 一节的 Q-098）；研究对排后与复核的表态是支持，本域的证据（Lean 自己的补丁很小，见 FreeBSD 的移植）不足以要求把它移出 1.0。还没有定的：形式化系统与版本的负责人 ADR（LG01 在 0.8 的部分）；端口放哪个仓库，即 LG-QA3（0.2 实例化时问：目标全集 0.2 一节的 Q-065）；工具链进映像槽还是作可选包，由 0.5 实例化的计划变更提问（目标全集 0.5 一节的 Q-081），研究的跨域整理推荐进槽。

**工程要点**

- 交叉构建：Lean 的引导阶段用仓库里检入的 C 文件，交叉构建的做法与官方发布包一致（凭已有知识，未核对）；设备上自建工具链不作要求。
- libuv 的后端建在 `poll` 式等待、管道与线程上，量级与上游为同类系统写的平台文件相当（约 170 行加共用的 `posix-poll.c`）；若 LG04 在首样例用的是“关掉 libuv”的补丁，这里接回真的 libuv 并撤掉那份补丁。
- 语言服务器每个打开的文件一个工作进程，内存按文件计；作为 Job 运行时它是长驻的，要有内存上限、空闲回收与整体停止（这是研究补的一条义务：证明前端的长驻形态）。
- 每月的上游节奏与“钉住一版”的取舍在 LG24；钉住的代价是只能用那个时点的库缓存。
- 状态与多核：环境与映射每进程；任务线程池每进程，大小取 Job 的额度。
- 规模（研究推算）：4–6 个任务，10–16 个 PR（研究的跨域整理估的是 5–8 个任务，含三门与 Lake）。

**验证方法**

主机：交叉构建可重复。QEMU：Lean 自带测试的冻结子集（FreeBSD 的维护者记到 4,218 个测试中 2 个失败，研究的跨域整理，可作通过线的参照）。Pi 5：编译、解释、语言服务器三种用法的内存画像，文件页与匿名页分列；0.8 的门第 2 项在 Pi 5 与 CM5 加官方 IO 板上取（ADR-0052 决策 4）。等级：A0。

**版本落点**

- **0.8：全部。** 交付原生 Lean 工具链（编译器与前端、运行库、标准库的 `.olean`、Lake、独立检查器）的构建配方与补丁、依赖库的配方、libuv 的平台后端与大小内存的登记，作为「Lean 与形式化工作台」在 0.8 的内容。

依赖满足的最早时点：C++ 运行库与本机工具链（同在 0.8）之后，另要 0.7 的 glibc 与动态装载、0.4 的文件后备对象。研究原来的建议是落在现行 0.4，它与 CPython、Go 两条线互不依赖；定稿照阶段对照落在 0.8（ADR-0052 决策 22），设备上编译、运行、检查证明在 0.8 建议的第二个检查点之内（ADR-0052 决策 6）。

**风险**

前提多而散（libuv 后端、OpenSSL 3、Rust 写的 `leantar`、路径探测）；`leantar` 是 Rust 程序，原生路径上要么等板上 Rust（LG19 的第二层，研究推荐不进 1.0），要么在主机上交叉构建后随包分发；每月跟进要有人。许可：Lean 是 Apache-2.0 [L48]（已核对），OpenSSL 3 是 Apache-2.0 [L48]（已核对 GitHub 的许可识别）。缓解：先交叉构建到“能编译并运行一个模块”，再补工具；`leantar` 只在主机上交叉构建；版本钉住并写刷新规则。

### LG15 证明三门与证明进程的分权

**功能描述**

本子功能把“设备本地的形式化编译、运行、检查”落成三道可验收的门与三类权限不同的进程。PF-C：在设备上从源码与固定依赖完成解析、展开与编译，产物可辨识、可再装载。PF-R：装载并运行 PF-C 声明的产物。PF-K：对声明的逻辑与上下文做证明检查，接受正确的、拒绝错误与损坏的，结果绑定源码、依赖与检查器版本。条目原文是 `casxi-build@d09ad4e:plans/krepi-target-scope.md:339`「冻结样例集在 QEMU 与 Pi 5 的 PF-C、PF-R、PF-K 三门」。层次：库与验收（三个 worker 程序加记录格式）。所挂条目有两个，都归属 0.8：「Lean 与形式化工作台」，与「平台 ABI/SDK v1 稳定契约」的最后一点；本代码是两者在归属版本里的内容。三进程的分阶段授权与认证的检查端点在条目里没有文字，研究建议写进 Lean 条目，定稿照此处置（推荐默认，ADR-0052 决策 48 的 B2-44）。边界：文档服务对检查端点的核对与“证明通过”的显示策略在 AP11 与 krino；检查器内部的逻辑不是 krepi 的验证对象。

**示例**

一个含定理与程序的 Lean 文件：PF-C 的 worker 只读源码与依赖、写私有的临时目录，产出 `.olean` 与可执行文件；PF-R 的 worker 运行可执行文件，报告输出与退出原因，没有提交结论的权利；PF-K 的 worker 只读封存的 `.olean` 与固定的逻辑环境，用独立检查器重放，提交“已接受”，并列出用到的公理与未完成项。负例一：把 `.olean` 的一个字节改掉，PF-K 拒绝。负例二：定理用了占位证明，PF-K 的结果里未完成项非空，界面不能显示“证明通过”。负例三：程序返回 `true`、编译成功、策略没有报错，都不等于 PF-K 通过（`casxi-build@d09ad4e:docs/architecture/runtime-integration.md:68`「“程序运行成功”和“命题已验证”不能共用一个状态」）。负例四：PF-K 的进程试图装载用户的原生插件，被拒（它不持可执行内存 capability）。

**理论基础**

证明助手的可信基是一个小的检查内核；前端（展开器、策略）可以很大、可以出错，只要每个定义最后都经内核检查。把编译、运行、检查分成三个进程是把这条逻辑上的界线变成操作系统上的界线：`casxi-build@d09ad4e:docs/architecture/runtime-integration.md:26`「编译器无证明认可通道，产物无文档提交权，checker 读取封存对象和固定逻辑环境」。认证的进程身份只证明结果的来源，不证明逻辑正确。

**实际应用**

- Lean 的参考手册把内核写成 [L17]“a small, robust implementation of a type checker for the core type theory”，定义入库前 [L17]“must be checked by the kernel to guard against potential bugs in elaboration”；另有用 Rust 与 Lean 写的独立内核实现，并有一个单独的工具 `lean4checker` 可以重新校验一个 `.olean` 里的整个环境是否满足内核 [L17]（已核对）。所以 PF-K 可以是“另起一个进程、用独立检查器重放”，不必与编译器来自不同项目（契约本来也这样写，`casxi-build@d09ad4e:docs/architecture/runtime-integration.md:68`「检查不要求与编译器来自不同项目」）。
- 同一页写编译器 [L17]“can also compile `unsafe` functions that bypass the kernel entirely”（已核对）：编译出的程序不在内核检查之内，这正是 PF-R 与 PF-K 分开的理由。靠编译器求值来完成证明的做法会引入额外的公理，要在结果里列出：自 v4.29.0 起 [L44]“native computation (`native_decide`, `bv_decide`) is represented in the logic as one axiom per computation”，`#print axioms` 显示的是自动生成的公理名，不再是 `Lean.trustCompiler`（已核对发布说明）；检查记录的“公理”一栏要能收这类自动生成的名字。
- krepi 自己的证明门就用独立检查器重放：整体重放约 2.5 GiB，按名字前缀的模式到 11.5 GiB（研究的跨域整理）。设备上的 PF-K 要选前一种用法并登记内存上限。
- Lean 的前端在同一个进程里完成展开并逐个定义调用内核；这属于契约说的“阶段合并”，要记录实际可信基，`casxi-build@d09ad4e:docs/architecture/runtime-integration.md:38`「不能用三个接口名冒充独立隔离」。把 PF-K 做成独立的重放进程就满足了隔离。
- Isabelle 的前端在后台持续处理文档的各个版本、只显示与当前版本相符的结果，已入库的 kosmo 研究引过：`casxi-build@d09ad4e:docs/research/kosmo-target/u-views-first-party-apps.md:776`「Isabelle/PIDE 让证明器在后台持续处理文档的各个版本」；本系统的规则与此同构，结果只对其源版本有效。

**接口与结果**

对文档服务与 krino：三类 worker 与一份检查记录（检查器、逻辑与版本、环境摘要、命题、依赖、公理与假设、未完成项，`casxi-build@d09ad4e:docs/product/capabilities.md:75`「保存 checker、逻辑、公理/假设、库版本及资源结果」）。对 AP19：三门在发布配置上的收据。涉及 CAP-21、IF-14、整机流程 4。交付物：三个 worker 程序、权限配置、封存与摘要绑定的办法、冻结样例集（含错误与损坏样例）、三门各自的支持范围与测试结果。

**前置条件**

LG14（0.8）；AP04、AP05（0.2）与 AP11（文档级调用与 checker 绑定，0.8）；KM14（把产物以不可变的方式交给检查进程，不可变交付的语义结论在 0.2）；KO06（0.6）与 SL04（策略表在 0.6，原生生态消费者的复核在 0.8），决定哪个进程持可执行内存 capability。已定：PF-K 不持该 capability（ADR-0020 决策 7）；三者权限分别配置（`casxi-build@d09ad4e:docs/architecture/runtime-integration.md:38`「PF-C 仅获源码/依赖只读和私有 scratch，子编译器/链接器/构建脚本继承相同预算和更少权限」）。还没有定的：形式化系统与版本（LG01 在 0.8 的部分）。

研究写时还待定的“CAP-21 完整验收是否要 krino 到场、以什么分母关闭”是 LG-QA4（已定：ADR-0052 决策 5）。研究比较过三种读法：

- **认 krepi 一侧。** PY 门、三门、Lake 工程与样例包以命令行与 Job 夹具验收即过门；“完整”的分母是冻结的分区表、样例与工程清单；界面归 kosmo 与 krino 的版本。后果：krepi 的门不被 krino 立项拖住；公开 README 的“full”要改成同一口径；门项里的“整机流程 4（编程与证明）”读成只验 krepi 一侧，是对 ADR-0017 决策 10 门项的改读，要在新 ADR 里写明。
- **要应用到场。** krino 的工作台与 kosmo 的编程应用在整机流程 4 里跑通才过门。后果：krino 立项与 Lean 端口的归属成为硬前提，而 krino 当时没有计划。
- **分两步。** 阶段门认第一种，整机流程 4 的界面部分作不进门的联合验收，随 kosmo 的版本标签记录。后果：krepi 的门不等 krino；kosmo 的编程应用与 krino 的工作台到位时补记联合验收的收据；与第一种一样要在新 ADR 里改读门项，另要写明“不进门的联合验收”由谁、在哪一版关闭，免得它无人收尾。

研究推荐第三种，理由是 kosmo 的编程与证明版只设版本标签（研究的整理）、能力目录没有规定必须哪条路径（研究的跨域整理）、契约把展开、检查、编译、运行分项验收。负责人 2026-11-16 已定（ADR-0052 决策 5）：CAP-13、CAP-21 分两条路径各验一部分，原生路径部分在 0.8 的门第 2 项验收、两项能力在 0.8 只部分关闭，用 Linux 路径验收的部分（包安装、二进制扩展、官方 Lean 工具链）在 0.9 的门第 3 项关闭；整机流程 4 的设备收据是 0.8 的门第 3 项，锁 kosmo 编程与证明版的标签，是队尾门项，标签或证明工作台应用未到时移到 0.9 的首个检查点，并在 1.0 的联合验收里重验。同研究的推荐相比，两条路径分列、0.8 的门不被工作台应用拖住这两点一致；不同的是流程 4 的设备收据写进了门（可移一次），不是不进门的联合验收。krino 已立项登记，内容与版本到它实例化时定（ADR-0052 决策 44）。

**工程要点**

- 编译产物的语义要在选型决策里写明（`casxi-build@d09ad4e:docs/architecture/runtime-integration.md:66`「不能把任意解释执行重新命名为已支持用户要求的编译」）：Lean 的 PF-C 宜定义为“展开加生成 C 加本机编译链接”，解释执行只算 PF-R 的另一种运行方式并分开登记；PF-K 用独立检查器在单独的进程里重放。这是研究的推荐，即 LG-QB18（0.2 实例化时问：目标全集 0.2 一节的 B-24），随本域的技术默认这一组在 0.2 实例化时确认。
- PF-R 要执行刚编出来的原生代码，它所在的会话要持可执行内存 capability；PF-C 的子进程（C 编译器、链接器）继承同一预算与更少的权限。
- “文件被修改后必须重新绑定”靠内容摘要：检查记录绑定源码、环境与产物的摘要，任何一项变了记录就过期。
- 证明的检查不受浮点环境、线程数影响；但内存上限与时间上限要登记，超限是资源错误，不是“未通过”。
- 状态与多核：三类 worker 各是独立进程，可在不同核上；独立的 Python 作业与证明作业同时运行要单独验一次（作业间并行）。
- 规模（研究推算）：3–4 个任务，8–12 个 PR。

**验证方法**

主机：记录格式与摘要绑定的单元测试。QEMU 与 Pi 5：冻结样例集过三门；四条负例；小型检查器、完整前端、设备编译器分项登记（`casxi-build@d09ad4e:docs/architecture/runtime-integration.md:30`「小型 checker、完整前端、设备编译器分项验收」）。0.8 的门第 2 项在 Pi 5 与 CM5 加官方 IO 板上取，流程 4 的设备收据在 CM5 加官方 IO 板与横握整机上取（ADR-0052 决策 4）。等级：A1。

**版本落点**

- **0.8：全部。** 交付 PF-C、PF-R、PF-K 三类 worker 程序、权限配置、封存与摘要绑定的办法与冻结样例集，作为「Lean 与形式化工作台」与「平台 ABI/SDK v1 稳定契约」在 0.8 的内容，赶在稳定契约冻结之前在发布配置上取得收据。

依赖满足的最早时点：LG14 之后。研究原来的建议是落在现行 0.4，与 LG14 同一检查点，稳定契约之前必须完成；定稿照阶段对照落在 0.8（ADR-0052 决策 22），三门在 0.8 建议的第二个检查点之内（ADR-0052 决策 6），并赶在 0.8 的门第 4 项（稳定契约冻结）之前。

**风险**

三门被做成一个进程的三个接口名；“完整验收”的范围含糊。缓解：权限配置是判据；“完整验收”的读法已由负责人定下（决策 5），分母在 0.8 的队首冻结。

### LG16 Lake 工程的设备上构建与离线重建

**功能描述**

本子功能交付“真实的 Lean 工程在设备上能用”：冻结的 Lake 工程在设备上原生构建、运行、检查，并在依赖齐备时离线重建。条目列了五种必须覆盖的形态：`casxi-build@d09ad4e:plans/krepi-target-scope.md:339`「含外部 git 依赖、extern C 库、共享库目标、动态插件与调用子进程的 Lake 脚本」，依赖的来源按锁定的摘要核对。层次：工具与验收。所挂条目是「Lean 与形式化工作台」，归属 0.8，本代码是它在归属版本里的内容。边界：工具链在 LG14；三门在 LG15；库缓存在 LG17；git 与网络在 LG19、NW16；C 编译在 LG18。

**示例**

工程 A 只依赖 Lean 自带库，在设备上从源码全量构建、运行、检查，然后断网、清掉构建目录再重建，产物摘要相同。工程 B 带一个外部 git 依赖与一个 C 写的外部库，Lake 经 git 取依赖、调本机编译器编 C 库、链接成共享库与可执行文件。工程 C 用一个动态插件。负例一：依赖的提交与清单里锁定的不符，构建在取依赖一步失败。负例二：TLS 校验失败时不退化为不校验。负例三：插件要装载原生代码而作业没有可执行内存 capability，装载被拒并说明。负例四：下载一份别人编好的产物来代替本机编译，不算通过（`casxi-build@d09ad4e:docs/architecture/runtime-integration.md:72`「下载预编译结果不能代替本地编译」）。

**理论基础**

可复现构建的三个条件：输入固定（源码与依赖按摘要锁定）、工具固定（工具链版本）、过程不取环境里不受控的东西。Lake 用一份清单文件记下每个依赖的确切版本；[L18]“A manifest tracks the specific versions of other packages that are used in a package”，git 依赖 [L18]“are specified by a Git repository URL along with a revision (branch, tag, or hash)”（已核对）。

**实际应用**

- Lake 的外部库是 [L18]“non-Lean **static** libraries that will be linked to the binaries of the package”，共享库由 C 编译器从 Lean 生成的 C 产物编出；Lake 还支持把整套构建产物上传到远端缓存、再下载进本地缓存 [L18]（已核对；页面只读到前三分之一）。
- 内存：只依赖自带库的工程有余量；依赖 Mathlib 一部分的小工程有一例实测 2.6 GiB；整库导入没有定论（研究的跨域整理）。在设备上从源码构建 Mathlib 约 24–26 个处理器小时，不现实（研究的跨域整理）。所以研究的跨域整理建议冻结工程分两类写。
- kyto 的软件侧需求“离线安装、构建与重建”判为已落在这里（`casxi-build@d09ad4e:docs/research/kyto-target-foundations.md:552`「已有落点：krepi 0.4」，那一句的 krepi 0.4 是现行的号，按条目读作 0.8）。
- 进程创建密集：Lake 构建时不断起 Lean 编译器、C 编译器、链接器与 git（研究的跨域整理）；原生路径上每次 `fork` 多一次进程服务往返，构建时间要实测。

**接口与结果**

对 krino：工程的构建、运行、检查作为证明作业运行。涉及 CAP-21、CAP-22、IF-14、整机流程 4。交付物：冻结工程集（至少覆盖五种形态）、每个工程的并行度上限与内存上限、离线重建的记录、可信基与未完成项按三门分列的报告。

**前置条件**

LG14、LG15、LG18、LG19（git），都在 0.8；NW14、NW15（0.7）与 NW16（0.8）；ST11（可写卷，0.6）；RT17（共享库与插件，0.7）。已定：Lake 依赖是工作区代码；插件按进程权限隔离（`casxi-build@d09ad4e:docs/architecture/runtime-integration.md:72`「插件按进程权限隔离」）；「Lean 与形式化工作台」的前提补 0.6 的可写文件系统（推荐默认，ADR-0052 决策 48 的 B1-25）。还没有定的：依赖 Mathlib 的工程是否进验收，由 0.8 实例化的计划变更提问（目标全集 0.8 一节的 Q-108），研究的意见与推荐见 LG17；冻结工程名单。

**工程要点**

- git 的提交哈希就是 Lake 清单里的“锁定摘要”；它的强度取决于仓库用的哈希算法，声明里如实写。
- 默认并行度由系统按可用内存给（LG19）；每个冻结工程写明并行度与每进程内存上限，验收记录里文件页与匿名页分开。
- 离线重建要求依赖的源码已在工作区；“齐备”的判定是一条命令，不是经验。
- 构建脚本与子进程继承同一 Job 的预算与更少的权限（约定 9）。
- 状态与多核：构建是多进程并行，属“一个作业内并行”的真实例子，可以拿来做多核收益的样例之一。
- 规模（研究推算）：2–4 个任务，6–10 个 PR。

**验证方法**

主机：冻结工程在 Linux aarch64 主机上用同一 Lean 版本构建，记下产物摘要作对照（也是核对 `.olean` 能否跨平台复用的现成试验，研究的跨域整理没有找到明文保证）。QEMU：五种形态各一个工程，四条负例，在线与离线各一遍。Pi 5：同一组，记录构建时间、峰值内存与热状态；长时间构建接外部电源（研究的跨域整理）。等级：A0。

**版本落点**

- **0.8：全部。** 交付冻结 Lake 工程集（覆盖五种形态）在设备上的构建、运行、检查与离线重建记录，以及每个工程的并行度与内存上限，作为「Lean 与形式化工作台」在 0.8 的内容。

依赖满足的最早时点：LG14、LG18 与网络之后，是 Lean 这条线的最后一段。研究原来的建议是落在现行 0.4，要网络与 git；定稿照阶段对照落在 0.8（ADR-0052 决策 22），带外部依赖的 Lake 工程在 0.8 建议的第二个检查点之内（ADR-0052 决策 6）。

**风险**

五种形态里“动态插件”与“调用子进程的脚本”最依赖别的域（执行权、进程服务）；Lake 随 Lean 每月变，冻结工程的清单格式与命令行为可能在两个版本之间不兼容；git 依赖的“锁定摘要”是 git 的提交哈希，强度取决于仓库用的哈希算法。缓解：冻结工程按形态分开，各自过门；工程与 Lean 版本一起钉住；声明里如实写摘要算法。

### LG17 大型证明库的预编译缓存

**功能描述**

Lean 的数学内容大多建在 Mathlib 上，而 Mathlib 在设备上从源码构建不现实。本子功能交付“依赖大型库的工程在设备上能检查”的办法：把库的预编译产物做成一个可选安装的包，全机一份，版本与 Lean 版本锁定，工程只编译自己的文件。层次：工具。所挂条目是「Lean 与形式化工作台」，归属 0.8，本代码是它在归属版本里的内容；缓存包与它的验收地位在条目里没有文字，属新增内容。边界：已安装包的存放与校验在 ST07、SL13（都在 0.6）；依赖 Mathlib 的工程是否进验收由负责人决定（目标全集 0.8 一节的 Q-108）；缓存不代替 LG16 的本机编译。

**示例**

用户装上“Mathlib 缓存”这个可选包；一个导入 Mathlib 若干模块的小工程在设备上构建，只有工程自己的三个文件被编译，检查通过，峰值内存在登记的上限之内。负例一：工程锁的 Mathlib 版本与包的版本不同，Lake 报版本不符，不悄悄去从源码构建整个库。负例二：缓存包的摘要与批准记录不符，映像服务拒绝读取。负例三：用缓存跑通不计为“冻结工程在本机编译”的证据。

**理论基础**

缓存是依赖的一种分发形式：它把“别人已经编译并检查过的模块”直接交给使用者。它的键由工程文件、工具链文件、依赖清单、编译器的版本哈希与文件内容算出（研究的跨域整理），所以只对锁定的那个 Lean 版本有效。信任上，取来的 `.olean` 没有在本机经过内核检查；要把结论算数，PF-K 仍要对工程的最终环境重放。

**实际应用**

- 大小：一份 Mathlib 的构建产物 5.94 GiB，其中导入要用的库目录 5.46 GiB；下载形式是 8,542 个压缩文件、共约 0.40 GiB，约为解包后的十五分之一。两年间从 4.3 GB 长到这个数（研究的跨域整理）。
- 上游的缓存工具要 curl 与解包程序 `leantar`，后者是 Rust 程序，自 2026 年 3 月的每夜版起随工具链分发。缓存能否跨平台复用大概率可以，但没有找到明文保证（研究的跨域整理）。
- 多个工程共用一份有现成做法，代价是所有工程停在同一个 Mathlib 版本（研究的跨域整理）。
- 内存：只导入一部分的证明构建有一例实测 2.6 GiB；整库导入有开发者说 8 GB 不可靠（研究的跨域整理）。
- krepi 自己的证明工具链也依赖上游的缓存服务，新锁没有缓存时镜像构建超时（研究的整理）：缓存的可得性是外部依赖。

**接口与结果**

对用户：一个可选安装的包与“按路径引用它”的工程写法。对 ST07：包的内容与版本锁。涉及 CAP-21。交付物：缓存包的构建办法（在主机上取上游缓存或自建，再按已安装包的格式打包签名）、版本锁定规则、内存画像、一组依赖 Mathlib 的样例工程（若负责人决定纳入）。

**前置条件**

LG14、LG16（0.8）；ST07（已安装包与大件，0.6）、SL13（签名包，0.6）；KM09（文件后备页的回收：收回一步的机制在 0.4，回收策略与整机用例在 0.6；否则映射进来的库只增不减）。还没有定的有三件。

- **依赖 Mathlib 的工程是否进验收、以什么方式**，由 0.8 实例化的计划变更提问（目标全集 0.8 一节的 Q-108）。研究的跨域整理推荐“进，用预编译缓存”，以一次整库导入的内存画像测量为前提，不行时样例限定为部分导入。这一题连着研究对运行时契约“下载预编译结果不能代替本地编译”（Lean 与 Lake 的联合场景）一句的意见：新证据是在设备上从源码构建 Mathlib 约 24–26 个处理器小时，上游自己也只靠缓存分发它（研究的跨域整理）；研究的意见是把这句读作“对被验收的工程自己的文件、以及至少一个不依赖缓存的冻结工程成立”，大型库的预编译缓存作为依赖的分发形式可以用，PF-K 仍对最终环境重放。这一读法随 Q-108 由负责人确认后写进 Lean 条目。
- **缓存包由谁生成、放几份**：研究的推荐是 Mathlib 缓存由 krepi 的发布流程在主机上生成并按已安装包签名，设备不直接连上游的缓存服务；全机一份，与 Lean 版本锁定，即 LG-QB17（0.8 实例化时问：目标全集 0.8 一节的 Q-108），随上一题一并问。
- **大件放槽内还是槽外**，由 0.5 实例化的计划变更提问（目标全集 0.5 一节的 Q-081），分区布局随「存储栈」定。

**工程要点**

- 缓存包宜由 krepi 的发布流程在主机上生成并签名，不让设备直接连上游的缓存服务取未签名的文件；这样来源完整性落在已安装包的机制上。
- 导入的是整库还是指定部分要在样例里写明，两者的内存画像不同（研究的跨域整理）。
- 映射要尊重地址提示（KM11），否则每个文件被改写成私有内存，5 GiB 就成了收不回的匿名内存（研究的跨域整理）。
- PF-K 对最终环境的重放有代价：把根模块连同全部导入重放进空环境的模式，krepi 自己的证明在 4 核 16 GB 的机器上是 2.52 GiB、217–235 秒（研究的跨域整理）；导入 Mathlib 的工程重放时连带重放它导入的那部分 Mathlib，在 CM5 上的时间与内存没有测量（研究的判断：比上面的数大）。若为省时只重放工程自己的声明，取来的缓存就进了检查结论的逻辑可信基，检查记录要把它列为可信基项（运行时契约要求可信基按三门分列）。
- 状态与多核：缓存是只读文件，多个证明作业并行时共享同一批物理页。
- 规模（研究推算）：1–3 个任务，3–6 个 PR（不含 ST07 的包机制）。

**验证方法**

主机：缓存包的生成与签名可重复，包内文件的摘要与上游缓存逐个对上。QEMU：三条负例（版本不符、摘要不符、只靠缓存不计为本机编译）。Pi 5（或登记的 CM5 板）：内存画像测量（整库导入与部分导入各一次，文件页与匿名页分列）、PF-K 对最终环境重放的时间与内存、样例工程的构建与检查。等级：A0。

**版本落点**

- **0.8：全部。** 交付 Mathlib 缓存包的构建与签名办法、版本锁定规则、内存画像与（若负责人决定纳入）依赖 Mathlib 的样例工程，作为「Lean 与形式化工作台」在 0.8 的内容。

依赖满足的最早时点：LG16 与已安装包机制（ST07、SL13，0.6）之后；内存画像的测量可以提前到有 Lean 能在板上的 Linux 里运行时做（研究的跨域整理的建议）。研究原来的建议是挂现行 0.4 的 Lean 条目（研究写时它在现行阶段里没有落点）；定稿照阶段对照落在 0.8（ADR-0052 决策 22）。

**风险**

整库导入在 8 GB 上不可靠时，样例只能限定为部分导入；缓存跨平台复用若不成立，要在本系统上自建一次全库（几十个处理器小时，在主机的模拟或同构机器上做）。

### LG18 设备本机 C/C++ 工具链

**功能描述**

本子功能交付在设备上运行的 C 与 C++ 编译工具链：编译器驱动、汇编器、链接器、归档工具，连同开发用的头文件、库与启动对象；它从只读系统映像装载，在设备上编译、链接并运行固定样例。条目原文是 `casxi-build@d09ad4e:plans/krepi-target-scope.md:335`「设备本机 C/C++ 编译工具链（单一选定工具链，从只读系统映像装载）」，前提是 `casxi-build@d09ad4e:plans/krepi-target-scope.md:335`「本机工具链选型的负责人 ADR」。层次：工具。所挂条目是「终端、shell 与本机工具链」，归属 0.8，本代码是它在归属版本里的内容（条目里的 PTY 与 shell 作为先行部分在 0.7）。边界：shell 与基础工具在 RT20（已定的名单 `casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:124`「不含设备本机的编译工具链」）；构建辅助工具与其他语言的编译器在 LG19；主机上的交叉工具链与 sysroot 在 RT03。

**示例**

在设备的 shell 里编译一个 C 程序与一个带异常的 C++ 程序，链接成动态可执行文件并运行；编一个共享库再用 `dlopen` 装载；Lean 的 C 编译环节与 Python 扩展的构建都调用它。负例一：会话没有可执行内存 capability（或处于受限模式），编出来的程序不能执行，错误说明原因；编译本身照常。负例二：链接时把两套 C 库的对象混在一起，被拒。负例三：10 个并行的大型 C++ 编译作业不被默认允许（内存，LG19）。

**理论基础**

本机工具链与交叉工具链是同一份编译器源码的两种构建：后者在主机上运行、产出本系统的程序，前者自己也是本系统的程序。所以它的前提是“编译器这个大型 C++ 程序能在本系统上运行”，即 LG05 加 RT 的全套。设备上编译的产物是工作区代码（约定 10）；编译器自己不生成并执行代码，不需要执行权。

**实际应用**

- 两个候选的事实。LLVM 系：一个编译器二进制面向所有目标，新系统要的是驱动里的一个工具链类与目标三元组；上游近两年收了两个新系统，2026-04-14 的提交 [L26]“Adds support for the `$arch-unknown-serenity` target to the Clang front end”，新增驱动里的 SerenityOS 工具链源文件，2025-05-09 的提交把 Managarm 加进 LLVM 的支持库 [L27]，作为后续驱动的准备，2025-06-17 的提交合入 Managarm 的 Clang 驱动（新增 `ToolChains/Managarm.cpp`）[L45]（均已核对；提案见 [L28]）。已定的 C++ 运行库本来就是 LLVM 的三件；Lean 的发行包自带 clang 与 lld（研究的跨域整理）。GCC 系：新系统要在 GCC 与 binutils 的配置表里各加条目并带目标头文件（凭已有知识，未核对：参考页打不开）；它自带的 C++ 库是另一套，与已定的 libc++ 并存会在同一进程里出现两个展开域的风险；它的 Fortran 前端 gfortran 久经使用。LLVM 一侧的 Fortran 前端 Flang 在 2024-10 去掉“new”、随 LLVM 20 以 `flang` 之名发布，能构建 SPEC CPU 2017 [L49]（已核对），但对 SciPy 一类真实包的可用性没有查到，所以“只有 GCC 有可用的 Fortran”不再成立，“哪一个对冻结样例够用”要实测。
- 大小（以 Debian arm64 的包为代表）：GCC 的 C 与 C++ 编译器加 make 与 C 库开发文件的闭包约 250 MiB，clang 加 lld 约 394 MiB（研究的跨域整理）；差别对存储预算不构成约束。
- 内存：大型 C++ 每个编译作业 1.5–2 GB，8 GB 上约 3 个并行（研究的跨域整理）。
- 别的系统何时有本机编译器：SerenityOS 第 6 个月有能编小程序的 GCC 移植，Genode 在第 4 年，Redox 的 rustc 与 Cargo 到第 10.75 年才都运行成功（研究的同类系统比较）。差别主要在 C 库与动态链接是否到位。
- 许可事实：LLVM 是“Apache License v2.0 with LLVM Exceptions” [L48]（已核对）；GCC 是 GPLv3，它的运行库带 GCC 运行库例外 3.1 [L48]（部分核对：只读到例外的条文）；GPLv3 的工具装在带签名启动的设备上的含义归 SL23（0.5）与 QE 分析。

**接口与结果**

对设备上的用户、Lean（LG14、LG16）、Python 扩展构建（LG12）、cgo（LG08）：`cc`、`c++`、`ld`、`ar` 与一棵开发用的 sysroot。涉及 CAP-22（配套用户态工具链）、CAP-13 与 CAP-21 的前提。交付物：选型 ADR 的比较提案、本机工具链的构建配方（在主机上交叉构建出设备上运行的编译器）、驱动与目标的补丁、固定样例与负例、大小与内存的登记。

**前置条件**

LG05（0.8）；RT09 至 RT17（0.7）；ST06（只读映像，0.5）；KM12（执行权，0.4）与 SL04（授予策略，0.6；原生生态消费者的复核在 0.8），各运行时装载工作区代码的处置表在 LG21（研究写时引的 KM13 已并入 LG21、RT17、SL04）。已定：单一选定；从只读映像装载；exec 规则；「终端、shell 与本机工具链」的前提补 0.6 的可写文件系统（推荐默认，ADR-0052 决策 48 的 B1-25）。还没有定的：工具链进映像槽还是作可选包，由 0.5 实例化的计划变更提问（目标全集 0.5 一节的 Q-081），研究的跨域整理推荐进槽；选 LLVM 系还是 GCC 系（旧编号 OD-19），即 LG-QA6（0.8 实例化时问：目标全集 0.8 一节的 Q-104）。

LG-QA6 研究比较过两种做法：

- **LLVM 系**（clang、lld，配已定的 libc++ 三件）。后果：与 ADR-0009 的 C++ 运行库是同一套，只有一个展开域；交叉与本机是同一个编译器；上游近两年接纳过新系统的驱动；Fortran 前端 Flang 自 LLVM 20 起转为正式名，对 SciPy 一类真实包够不够用未核对。
- **GCC 系**。后果：Fortran 前端 gfortran 久经使用；它自带另一套 C++ 库，要么改用 libc++、要么设备上两套并存；GPLv3 的工具进签名映像的含义要先由 SL23 分析；GCC 与 binutils 两处都要加新系统的配置。

研究的推荐是 LLVM 系。理由：与已定的 C++ 运行库一致；Lean 的发行包本来就自带 clang 与 lld；大小的差别对预算不构成约束（研究的跨域整理）。受影响的是「终端、shell 与本机工具链」、LG05、LG12、LG14 与 RT03 的 sysroot 约定；题宜在该条目实例化之前、排在 0.8 队列前部问。

**工程要点**

- 主机上的交叉编译器与设备上的本机编译器用同一份源码与补丁，免得两边行为不一；设备上自己重建编译器不作要求。
- 驱动的默认值（搜索路径、默认的 C++ 库与展开库、默认链接器、位置无关代码）要与 RT03 的 sysroot 约定一致，写进一处、两边共用。
- 进映像的只放“编译运行所需”，文档与少用的目标后端不放；大小每次换版本重量（研究的跨域整理）。
- 状态与多核：编译器是无状态的短进程；并行靠构建工具起多个进程，预算归 Job。
- 规模（研究推算）：3–5 个任务，8–14 个 PR（研究的跨域整理估的也是 3–5 个任务）。

**验证方法**

主机：交叉构建本机编译器可重复。QEMU 与 Pi 5：固定样例（C、C++ 异常、共享库与 `dlopen`、静态与动态）加三条负例；编译器自带测试的冻结子集。等级：A0。

**版本落点**

- **0.8：全部。** 交付本机 C/C++ 工具链的选型 ADR 比较提案、构建配方与驱动补丁、从只读系统映像装载的工具链与开发用 sysroot，以及固定样例与负例，作为「终端、shell 与本机工具链」在 0.8 的内容。

依赖满足的最早时点：LG05 与 0.7 的动态装载之后。研究原来的建议是落在现行 0.4，紧随 C++ 运行库，是 LG12、LG14、LG16 与 cgo 的共同前提；定稿照阶段对照落在 0.8（ADR-0052 决策 22），仍紧随 LG05，在 0.8 建议的第一个检查点“文档里的完整 Python 与本机工具链”之内（ADR-0052 决策 6）。

**风险**

选型 ADR 无人承接；选了与已定 C++ 运行库不一致的一套会多出一个运行库。缓解：ADR 排在 0.8 队列前部，比较提案把“与 ADR-0009 的一致性”列为一行。

### LG19 构建工具闭包与其他语言的本机工具链

**功能描述**

只有编译器还构建不了真实的软件。本子功能交付两层东西。第一层是构建工具的闭包：make、CMake、Ninja、pkg-config、git、打补丁与解包工具，以及 Python 一侧的构建工具（Meson、Cython）；并规定这些工具在设备上的默认并行度（构建工具读并行度的接线由本代码承接，KS13 只留定义）。第二层是 C 与 C++ 之外的本机编译器：Rust 的 rustc 与 Cargo、Fortran、Go 工具链（后者在 LG08）。层次：工具。研究把它标为**新增**：条目只写了 C/C++ 编译工具链，标准库支持页把第二层写成 `casxi-build@d09ad4e:docs/architecture/standard-library-support.md:123`「板上运行 rustc/Cargo/完整 C/C++ 编译器属于本机开发工具链的另一层交付」。研究建议挂「终端、shell 与本机工具链」，定稿照此挂靠：条目归属 0.8，本代码是它在归属版本里的内容。边界：C/C++ 编译器在 LG18；shell 与基础工具在 RT20（0.7）；git 与 pip 的联网在 NW16。

**示例**

`git clone` 一个仓库（经 TLS），`cmake -G Ninja` 配置并构建；Lake 用 git 取外部依赖；`pip` 构建一个用 Meson 的扩展。在 8 GB 的设备上 `ninja` 不带参数时起 3 个作业而不是 10 个。负例一：构建脚本探测 `nproc` 得到的是 Job 的额度。负例二：一个要 Rust 的 Python 扩展在没有 Rust 工具链的设备上构建失败，错误指出缺什么（若 Rust 不进 1.0）。负例三：git 在证书校验失败时不继续。

**理论基础**

构建工具的默认并行度按处理器数取，这在内存相对处理器偏小的机器上会耗尽内存；合理的默认值是处理器数与“可用内存除以每作业内存”两者中小的一个。工具闭包的大小由“要构建什么”决定：Lean 工程要 git，Python 扩展要构建后端，SciPy 一类要 Fortran。

**实际应用**

- 条目要求 Lake 工程带外部 git 依赖，所以 git 是必备；Debian arm64 上 CMake 加 Ninja 约 69 MiB，git 约 117 MiB，Fortran 编译器的闭包约 231 MiB（研究的跨域整理）。
- Ninja 的默认作业数是处理器数的两倍加 2，在 CM5 上是 10 个，按每个 1.5–2 GB 远超 8 GB；可用内存下约 3 个（研究的跨域整理）。研究的跨域整理把“由系统按可用内存给默认并行度”列为要求。
- Rust 在新系统上能不能本机运行：官方平台表里，x86_64 的 Hurd 与 Haiku 是第三梯队并带主机工具，Redox 与 Fuchsia 的目标没有主机工具一栏 [L29]（已核对）。Redox 自己让 rustc 与 Cargo 在系统上运行成功用了近 11 年、三次攻关（研究的同类系统比较）；Hurd 的维护者说 Rust 的移植“tedious”、每 40 天一版（研究的跨域整理）。
- 要 Rust 才能构建的 Python 包占前 360 中本地构建样本的 31%（研究的跨域整理）；这些在原生路径上要么等板上 Rust，要么由 Linux 路径承载。

**接口与结果**

对用户与各语言的构建：一组命令与它们的默认配置。对 KS13：并行度的来源。涉及 CAP-22、CAP-13 与 CAP-21 的前提。交付物：工具清单与各自的版本、许可与大小；默认并行度的规则与实现位置；第二层各项“进不进 1.0”的处置表。

**前置条件**

LG18（0.8）、RT20（0.7）；NW14、NW15（git 的 HTTPS，0.7）与 NW16（0.8）；LG09（Meson 与 Cython 是 Python 程序，0.8）；KS13（并行度的定义，0.8）。还没有定的有两件。

- **闭包的范围与第二层进不进 1.0**，即 LG-QA7（0.8 实例化时问：目标全集 0.8 一节的 Q-105）。研究比较过三种做法：1.0 只到构建工具闭包（make、CMake、Ninja、pkg-config、git、Python 的构建后端），Rust 与 Fortran 列为 1.0 之后，板上 Go 工具链随 Go 端口作可选包、不进门，后果是原生路径上要 Rust 或 Fortran 的 Python 扩展不承诺，由 Linux 路径承载；加板上 rustc 与 Cargo，原生路径能构建那三成要 Rust 的扩展，设备上能开发 Rust 程序，但这是一个独立的大移植，先例里最慢的用了近 11 年；再加 Fortran，SciPy 一类可在设备上构建，再多一个编译器前端与运行库。研究的推荐是第一种，理由是每一项都是独立的大移植，而它们服务的长尾已由 Linux 路径覆盖（研究的跨域整理）。受影响的是「终端、shell 与本机工具链」的范围、样例包名单与标准库支持页“另一层交付”的时点；题宜在确认生态样例包名单之前问。
- **并行度规则放在哪里**：研究的推荐是构建工具的默认并行度取“Job 的并行额度”与“可用内存除以每作业 2 GB”中小的一个，规则写进「终端、shell 与本机工具链」条目，即 LG-QB12（0.2 实例化时问：目标全集 0.2 一节的 B-24），随本域的技术默认这一组在 0.2 实例化时确认。

**工程要点**

- 并行度的规则放在一处：系统给进程的“可用处理器数”就取 Job 的额度（KS13），再由一个小的配置把构建工具的默认作业数压到内存允许的值；不逐个改工具的源码。
- git 是这组里依赖最重的（HTTPS、子进程、大量小文件）；先保证取依赖与检出，其余子命令按需。
- 第二层的推荐处置（待 LG-QA7）：1.0 的必备只到第一层；Rust、Fortran 与板上 Go 列为 1.0 之后或可选，理由是每一项都是一个独立的大移植，而它们服务的长尾已由 Linux 路径覆盖。
- 状态与多核：无常驻状态；并行构建是多进程。
- 规模（研究推算）：2–4 个任务，5–10 个 PR（只算第一层）。

**验证方法**

主机：工具清单交叉构建可重复，各工具的版本、大小与许可登记；默认并行度规则的单元测试（不同额度与可用内存下给出的作业数）。QEMU 与 Pi 5：三个示例加三条负例；默认并行度在 8 GB 上的实测峰值内存。等级：A0。

**版本落点**

- **0.8：全部。** 交付构建工具闭包（第一层）的清单、构建配方与默认并行度的规则，以及第二层各项“进不进 1.0”的处置表，作为「终端、shell 与本机工具链」在 0.8 的内容。

依赖满足的最早时点：LG18 与网络之后。研究原来的建议是落在现行 0.4，与 LG18 同一检查点或紧随其后，第二层待 LG-QA7；定稿照阶段对照落在 0.8（ADR-0052 决策 22），第一层宜与 LG18 同在 0.8 建议的第一个检查点或紧随其后（ADR-0052 决策 6）。

**风险**

闭包没有边界，逐个加工具；每个工具都有自己的许可与上游节奏，git 一类 GPL 工具进签名映像的含义与 GCC 同题（交 SL23，git 的许可凭已有知识，未核对）。缓解：清单由“冻结样例实际调用了什么”反推，实例化时冻结；许可按制品登记（LG24）。

### LG20 小组件脚本语言与解释器

**功能描述**

小组件（CAP-14）可以带脚本。本子功能交付语言一侧：选哪门脚本语言；把它的解释器移植并嵌进 AP23 的小组件运行时；解释器向运行时暴露指令预算、内存上限与接口白名单三样钩子；脚本状态用什么数据形式保存与恢复；脚本接口（IF-26）里与语言有关的部分。层次：库。所挂条目是「采集、外设控制与小组件」，归属 0.9，本代码是它在归属版本里的内容；条目的前提是 `casxi-build@d09ad4e:plans/krepi-target-scope.md:354`「小组件脚本语言选型（能力目录以 Lua 为参考路线）」。边界：运行时这个服务、脚本授权、安装登记在 AP23、SL14；受限画布与绘制预算在 kosmo（复核输入已把它们从条目移走）；Python 是另一层更大的脚本环境，不由本子功能代替。

**示例**

一个滑杆演示：脚本订阅滑杆事件、读获准的变量、向画布发绘制命令；保存文档时脚本返回一张状态表，重开后由它恢复。负例一：死循环在指令预算耗尽后被中止。负例二：不断分配内存到上限后分配失败，脚本报错而运行时进程不倒。负例三：脚本找不到文件、网络与进程的任何接口。负例四：预编译的字节码不被装载，只收源码文本。

**理论基础**

脚本是数据（`casxi-build@d09ad4e:docs/decisions/0020-krepi-threat-model-integrity.md:52`「脚本是数据，解释执行由 0.2 的统一策略检查点与导入授权限制」）：解释执行不需要可执行内存，所以受限模式下也可以按策略运行。限制分三层：进程边界（运行时是一个可整体杀掉的受限进程）、解释器的资源钩子、只给白名单里的函数。选型的硬条件由此得出：不要求 JIT；能按指令计数中断；内存分配可由宿主接管；能拒收字节码。

**实际应用**

- Lua：官方页面写源码 [L30]“contains around 32000 lines of C”，64 位 Linux 上解释器连标准库 293K，许可是 MIT，现行版本 5.5.1（已核对）；计数钩子、宿主提供的分配函数与装载时限定环境三样正好对应三种钩子（AP23 所引的参考手册）。能力目录写 `casxi-build@d09ad4e:docs/product/capabilities.md:44`「Lua 是参考路线，具体语言选型另定」。
- Luau（一个为嵌入不可信脚本设计的 Lua 方言）的沙箱说明：去掉了 `io` 与 `package` 库，`os` 只留时间函数；[L31]“To achieve memory safety, access to function bytecode has been removed”；宿主可以随时设中断处理函数；内建表只读，每个脚本有自己的全局表；它也承认 [L31]“the sandboxing isn't formally proven”（已核对）。
- QuickJS（小型 JavaScript 引擎）：有全局内存上限、栈上限与执行中定期回调的中断处理函数；字节码 [L32]“no security check is done before its execution”，所以不能收不可信的字节码（已核对）。
- TI-Nspire 的脚本就是 Lua，没有 `io` 与 `os` 库（社区文档，检索摘要）；它的保存恢复接口是：保存时 [L39]“The script should return a table of data needed to properly restore when the on.restore event handler is called”，变量订阅用 `var.monitor`，被别的应用改动时回调 `on.varChange`，回调的返回值可以否决这次改动（0 接受，−1 超出范围，−2 类型不能用，−3 变量被删而本脚本还要它）（已核对两页）。这与“状态用语言中立的表保存”“读获准的文档变量并接收事件”一一对应；否决语义是 IF-26 要另作取舍的一项：脚本能否拒绝文档服务的提交，按文档服务的受控重算规则（AP10）多半不宜给。能力目录另写小组件能力 `casxi-build@d09ad4e:docs/product/capabilities.md:64`「不自动代表兼容 TI Lua API」。
- kosmo 的研究比较过 Lua（含纯 Rust 的实现）、一门 Rust 的嵌入式脚本语言、Python 的受限子集与解释执行的 WebAssembly，并建议脚本在可整体终止的受限进程里运行；它由执行权的规则推出只考虑解释器：`casxi-build@d09ad4e:docs/research/kosmo-target/u-views-first-party-apps.md:1364`「所以 JIT 类的运行时（LuaJIT、带 JIT 的 WebAssembly 引擎）不适用，只考虑解释器」。

**接口与结果**

对 AP23：一个可嵌入的解释器库与三样钩子。对 IF-26：语言一侧的约定（事件回调的形状、状态表的类型）。涉及 CAP-14、IF-26。交付物：选型的比较材料、解释器的移植与嵌入配置（关掉文件、进程与动态装载库）、恶意脚本语料、许可声明。

**前置条件**

AP23（0.9）、AP08（0.2）；SL14（小组件作为一类包，0.6）；kosmo 的画布宿主。还没有定的：语言选型与 IF-26 的规定者，AP 域的 AP-QA12（0.9 实例化时问：目标全集 0.9 一节的 Q-114）已提问并推荐 Lua；本域的证据支持同一推荐，即 LG-QB14（0.9 实例化时问：目标全集 0.9 一节的 Q-114）：Lua，IF-26 分两半规定；版本在选型时取当时的稳定版（AP 域写的是 5.4，lua.org 现行是 5.5.1 [L30]，两处的版本号要在选型时对齐）；硬条件是不要 JIT、可按指令中断、可限内存、拒收字节码。是否兼容 TI 的 Lua 接口另作待决的兼容工程，不在本子功能。

**工程要点**

- 解释器里的非局部跳转（错误处理）在嵌入层收束，不跨运行时的 Rust 帧（约定 8）；或者直接选纯 Rust 的实现免去这一条。
- 状态保存只收数、字符串与嵌套表，有大小上限；不保存闭包与协程。
- 预算按设备速度标定，在 Pi 5 上实测（AP23 的验证一项）。
- 状态与多核：解释器状态每运行时进程，单线程。
- 规模（研究推算）：1–2 个任务，3–6 个 PR（只算解释器的移植与嵌入；运行时在 AP23）。

**验证方法**

主机：钩子与白名单的单元测试、恶意脚本语料。QEMU 与 Pi 5：四条负例与保存重开；0.9 的门第 4 项（CAP-14 至 CAP-17 的 System 侧验收）在 CM5 加官方 IO 板上取（ADR-0052 决策 4）。等级：A1。

**版本落点**

- **0.9：全部。** 交付小组件脚本语言的选型材料、解释器的移植与嵌入配置、三样钩子与状态保存的数据形式，以及恶意脚本语料，作为「采集、外设控制与小组件」在 0.9 的内容。

依赖满足的最早时点：只依赖一个 C 库子集，0.2 的运行时上就能嵌；但它的消费者（AP23、kosmo 的画布宿主）在 0.9 与 kosmo 0.8。研究原来的建议是落在现行 0.5，照现行；定稿照阶段对照落在 0.9（ADR-0052 决策 22），kosmo 0.8 与 krepi 0.9 配对（ADR-0052 决策 40）。研究的判断是选型宜早，免得 kosmo 无法提前设计；题照现在的写法在 0.9 实例化时问（Q-114）。

**风险**

选型拖到 0.9 实例化，kosmo 一侧的画布宿主只能按假设的语言设计；选了自带 JIT 或难以收紧的语言。缓解：按上面四个硬条件筛。

### LG21 运行时生成代码：JIT、libffi 闭包与执行权的使用

**功能描述**

本子功能交付一张处置表与随之而来的移植：本域各运行时里有哪些地方会在运行期让新的机器码变得可执行，每一处怎样对上本系统的执行权规则，受限模式撤回执行权之后各自表现如何。已知的几处是：Python 的 `ctypes` 回调所用的 libffi 闭包、CPython 的实验性 JIT、设备上编译出的扩展与插件的装载、Lean 的动态插件。层次：库。所挂条目有两个，都归属 0.8：「完整 CPython 生态」与「Lean 与形式化工作台」（两处前提都写了 exec 规则）；本代码是两者在归属版本里的内容，处置表本身是条目里没有的新增内容。KM13（运行时生成代码与动态装载的内存支撑）已并入本代码、RT17 与 SL04：各运行时生成代码之处的处置表在这里，装载序列在 RT17，授予策略的一句就是 SL04 的策略表，映射语义的契约条文在 KM11、KM12。边界：执行权的内核机制在 KM12、KO05，授予策略在 KO06、SL04；Linux 路径上软件光栅化的 JIT 随 LX15 的桌面档。

**示例**

`ctypes` 把一个 Python 函数交给 C 库当回调：libffi 用预先放在只读映像里的跳板页，加一页数据，就给出一个可调用的函数指针，全程没有把可写的页变成可执行。设备上刚编好的扩展模块装载时，装载方出示可执行内存 capability，页先写好、做指令缓存维护、再映射为可执行。负例一：受限模式下撤回 capability，已有的可执行映射被解除，随后调用回调或扩展得到确定的错误而不是任意崩溃。负例二：任何时刻同一页不同时可写与可执行。负例三：检查证明的进程里这些路径一律不可用。

**理论基础**

规则已定：`casxi-build@d09ad4e:docs/decisions/0020-krepi-threat-model-integrity.md:51`「只有带执行权的内存对象能映射为可执行」，`casxi-build@d09ad4e:docs/decisions/0021-krepi-object-abi-vm-execution.md:84`「任何别名下不能同时可写与可执行，页由可写转为可执行前做指令缓存维护」。所以运行时生成代码只能用“先写、后切换”的方式，并且切换要权限。回调跳板有不生成代码的做法：跳板的指令是固定的，变化的只是它旁边的数据，于是指令页可以来自只读映像。

**实际应用**

- 同构的先例是 Fuchsia：给内存对象的句柄加执行权是一个专门的系统调用，摘要是 [L33]“Add execute rights to a VMO”，调用时要出示一项系统资源，它 [L33]“must have resource kind `ZX_RSRC_KIND_SYSTEM` with base `ZX_RSRC_SYSTEM_VMEX_BASE`”（已核对）。持有这项资源的进程才能做 JIT，与本系统的可执行内存 capability 是同一个设计。
- CPython 的 JIT：提案写它 [L20]“is currently not part of the default build configuration”，在转为正式之前 [L20]“should _not_ be used in production”；它在构建期依赖 LLVM、运行期不依赖；数据在可写期间不对程序的其他部分暴露，[L20]“at _no_ point is the data both”可写与可执行（已核对）。它的做法与“先写后切换”相容，但默认不开，也不必开。
- libffi 的静态跳板自 3.4.2（2021-06）起支持 Linux 的 x86_64 与 ARM64，其后加了 s390x、powerpc 与 RISC-V [L35]（已核对发布记录）。Linux 上的做法（已核对 `src/tramp.c`）：读 `/proc/<pid>/maps` 找到 libffi 自己的文件，先预留两倍大小的一段可写匿名区，再把文件里的跳板代码页以只读加执行、固定地址映射到前一半，参数页是紧挨着的后一半，跳板按固定偏移取参数；文件找不到或系统不许把这个文件映射为可执行时，退到先写临时文件再映射。代码页从头到尾不可写。旧树查到：不为本系统写后端时，`casxi-system@ec8305c:docs/libffi-native-closures.md:14`「returns a malloc pointer as executable code」，即把堆上的指针当代码返回，在本系统上必然失败；Linux 实现里“读进程映射表找自己的文件”与“退到临时文件”两步都要换成原生的后端。
- 苹果的做法与本系统同构而更窄：JIT 的内存要用 `MAP_JIT` 映射，启用加固运行时的应用要有 `com.apple.security.cs.allow-jit` 授权，而且只能建一个这样的区；写入经 `pthread_jit_write_with_callback_np()` 与登记的回调白名单，按线程把这片区切成可写不可执行、写完切回，执行前调 `sys_icache_invalidate` [L34]（已核对）。“iOS 上第三方应用不能做 JIT”这一页没有写（只写 `pthread_jit_write_protect_np()` 在 iOS 上不可用），仍是凭已有知识。在这类平台上 CPython 照样受支持，说明“没有 JIT”不妨碍完整的 Python。
- 项目自己的规则：`casxi-build@d09ad4e:docs/architecture/cas-system-codesign.md:56`「JIT 仅在证明瓶颈和收益后提出单独变更」。

**接口与结果**

对各运行时的移植：一个“发布代码”的约定（写好、切换、失败的返回）与一个静态跳板的原生后端。对 SL04：哪类 worker 默认需要可执行内存 capability 的清单（SL04 在 0.8 的部分是原生生态消费者的复核）。涉及 IF-21 第 4 项的插件部分、CAP-19 的前提。交付物：处置表（每一处：用哪种方式、要不要 capability、受限模式下的表现）、libffi 的原生后端、对应的负例。

**前置条件**

KM12 与 KO05（执行权的机制，0.4）；KO06（授予策略与受限模式撤回，0.6）、SL04（全部不授予的平凡一版在 0.4，策略表在 0.6，原生生态消费者的复核在 0.8）；LG09（0.8）、RT17（0.7）。执行权的机制由 0.2 改到 0.4 是负责人 2026-11-16 定的（ADR-0052 决策 37），研究写时它在 0.2。已定：E-B 规则；JIT 默认不做。研究的推荐是 CPython 的实验性 JIT 与自由线程构建在 1.0 不取默认，libffi 用静态跳板，跳板页随只读映像，即 LG-QB15（0.2 实例化时问：目标全集 0.2 一节的 B-24），随本域的技术默认这一组在 0.2 实例化时确认。还没有定的：受限模式撤回后已装入的工作区扩展怎样表现（随 SL17，0.6）。

**工程要点**

- libffi 走静态跳板：跳板页随 libffi 的共享库在只读映像里，由提供者给执行权，回调因此不需要 worker 持 capability；这让只读映像里的第一方模块（LG13）在受限模式下仍可用回调。原生后端对 KM 的映射语义有两项要求：能把只读映像里同一文件页在一个进程里多次映射为可执行（每张跳板表一次），并能在预留区内的固定地址放下这份映射、紧挨着放一页可写的匿名参数页（KM11）；找自己的文件靠动态链接器给的模块信息，不靠伪文件。
- CPython 的 JIT 在构建配置里关掉并写进支持范围说明；以后要开，按“单独变更”走。
- 处置表要覆盖本域之外带进来的生成代码者（正则引擎的 JIT 一类），在各移植的配置里逐个关掉或登记。
- 状态与多核：切换为可执行涉及跨核的指令缓存与映射失效，由 KM12 的代码发布序列保证；运行时一侧只调用一次约定的接口。
- 规模（研究推算）：1–3 个任务，3–8 个 PR；KM13 的内容已由本代码与 RT17 覆盖，不另计。

**验证方法**

主机：对各移植的构建配置做机械检查（搜同时可写可执行的映射请求、JIT 开关与生成代码的入口），libffi 原生后端的单元测试。QEMU 与 Pi 5：回调的正例；三条负例；撤回 capability 前后的行为各一组。等级：A1。

**版本落点**

- **0.8：全部。** 交付各运行时生成代码之处的处置表、libffi 静态跳板的原生后端与对应的负例，作为「完整 CPython 生态」与「Lean 与形式化工作台」在 0.8 的内容，随 LG09 与 LG12。

依赖满足的最早时点：执行权的机制在 0.4，授予策略在 0.6，消费者在 0.8。研究原来的建议是落在现行 0.4，机制在现行 0.2、策略在现行 0.3，消费者随 LG09、LG12；定稿照阶段对照落在 0.8（ADR-0052 决策 22），机制的时点随决策 37 由 0.2 改到 0.4，不改变本代码的落点。

**风险**

某个移植悄悄带进一个要同时可写可执行的路径，到板上才失败。缓解：处置表是各移植任务的判据之一；默认配置下搜一遍映射调用。

### LG22 调试与剖析支持

**功能描述**

设备上能编译程序之后，还要能查出程序错在哪里、慢在哪里。本子功能交付分层的调试与剖析支持，并回答“要不要为它新增内核接口”。层次：工具；若加内核接口则另含内核机制。研究把它标为**新增**：目标全集、ADR 与架构页里没有调试器的落点，内部只有一句与之相关的规定，`casxi-build@d09ad4e:docs/decisions/0020-krepi-threat-model-integrity.md:48`「默认镜像令 EL0 访问 PMU 与调试通信寄存器时陷入」。研究建议挂「终端、shell 与本机工具链」，若加内核接口另挂「证明：新内核入口」；定稿挂在「终端、shell 与本机工具链」（归属 0.8），本代码是它在归属版本里的内容，内核接口加不加还没有定（见前置条件）。故障记录的服务一侧与记录格式由 AP20 承接，本代码留事后转储、进程内调试桩与工具链一侧的调试信息。边界：故障记录、回溯与离线符号化的服务一侧在 AP20；进程列表与状态查询在 RT15；Linux 路径上的 `ptrace` 在 LX。

**示例**

第一层：程序崩溃，系统留下故障记录与回溯，在主机上按构建时留存的符号还原成函数名与行号。第二层：supervisor 在进程以故障结束时写一份转储，设备上或主机上的调试器事后打开它。第三层：程序自愿带一个进程内的调试桩，断点指令触发的同步异常经上调交给桩，桩经一条通道与调试器前端对话。第四层：调试器凭一项调试权利挂起另一个进程的线程、读写它的寄存器与内存、单步。语言级的调试（Python 的逐行调试器、Lean 的诊断）不需要以上任何一层。负例：没有调试权利的进程读不到别的进程的内存；受限模式下第三、四层不可用。

**理论基础**

传统的 `ptrace` 把“观察与控制另一个进程”做成一个全能的系统调用。capability 系统里它拆成几项可以分别授予的权利：接收某个进程的异常、挂起与恢复线程、读写线程状态、读写地址空间。AArch64 上软件断点是一条产生同步异常的指令：0.1 的地址空间契约已把它归为一类用户故障（`krepi@ab35317:docs/domains/memory/address-space/contract.md:535`「`EC` `0x3c`: `BRK` in AArch64 state」），0.2 起按 ADR-0034 决策 5 投给故障线程登记的处理函数（`casxi-build@d09ad4e:docs/decisions/0034-krepi-process-posix-linux-baseline.md:80`「EL0 的同步异常」经上调投给故障线程，KI06），没有处理函数时进程以故障结束；单步与硬件断点在 0.1 的配置里根本不发生（`krepi@ab35317:docs/domains/memory/address-space/contract.md:544`「hardware breakpoints, watchpoints and software step of EL0 do not occur」），要内核改调试控制寄存器的设置并在切换线程时保存调试寄存器，是新增的内核状态与入口。

**实际应用**

- Fuchsia 用异常通道与线程状态读写代替 `ptrace`：异常由用户态经“异常通道”处理，通道分线程、进程、进程调试器、作业与作业调试器几级，投递次序是进程调试器、线程、进程、（第二次）进程调试器、作业，所以调试器先于进程自己得到异常；文档给了对照表，读写线程状态与进程内存的四个系统调用分别对应 `ptrace` 的取寄存器、设寄存器、读内存、写内存 [L36]（已核对；“没有 ptrace”是由对照表读出的，文档没有这样一句）。
- seL4 的用户态硬件调试接口是编译期选项（配置 `HardwareDebugAPI`），提供设置、查询、清除断点与配置单步四个调用，事件发到线程的故障端点；文档写在不支持的 ARM 平台上打开它 [L37]“your kernel will abort at boot”（已核对）。seL4 的已验证配置一律不覆盖“debug/profiling/printing interfaces” [L46]（已核对）：调试接口是在证明之外的。
- Genode 在 23.08 重做了调试监视器：旧的只支持一个被调试的组件，新的拦截组件的保护域与处理器会话、对外说 GDB 的远程协议，支持的内核是 64 位 x86 上的 NOVA 与它自己的内核（64 位 ARM 与 x86），动机是在自己的桌面系统上做到在目标上调试 [L38]（已核对）。那是它首版之后第 15 年。
- Redox 把“自托管的调试器要重做 `ptrace`”列为次要目标（研究的同类系统比较）。
- 剖析：按时间采样的剖析器靠周期性地打断线程、记下被打断处的地址，本系统的异步上调带着完整的保存上下文，进程内的采样做得到；读硬件性能计数器不行，威胁模型把它列为不可观察的输出（ADR-0020 同一条决定里的 N2）。研究写时的判断是：要放开，不能另做一个诊断镜像当产品功能（护栏 5 的单镜像原则，`casxi-build@d09ad4e:plans/krepi.md:120`「每块板一个镜像承载全部产品功能」），只能是同一镜像里按会话授予的运行期开关，或只在开发板的测试构建里做、不作证据；这要先改威胁模型的可观察输出。此后负责人 2026-11-16 已定两条相关的读法：测试、测量与诊断用的构建不是产品 profile，可以另做，条件是不承载任何产品功能、不交给使用者、收据写明构建身份，进阶段门的性能数字都在发布镜像上取（ADR-0052 决策 19）；内核的追踪设施（每 CPU 计数器、定长事件环与受权的采集服务）全部进产品镜像，只授给诊断角色，登记为新增的可观察输出，威胁模型补一项（ADR-0052 决策 33）。读硬件性能计数器不在这两条之内，仍要先改威胁模型（研究的判断，属 SL01 与 LG-QA10（0.8 实例化时问：目标全集 0.8 一节的 Q-097））。

**接口与结果**

对开发者：按层交付的工具（符号化工具、转储的读取、调试桩库、若有则调试器的原生后端）。对内核：第一至三层不新增入口；第四层新增挂起、状态读写、单步与硬件断点几个入口并带证明义务。涉及 CAP-22（开发工具）、稳定契约的入口集合。交付物：分层的处置决定、前三层的实现、第四层的设计草案（若负责人决定做）。

**前置条件**

AP20（故障记录：最小集在 0.2，持久日志与诊断导出在 0.6）、KI06（用户故障处理函数，0.2）、LG18（调试信息由工具链产生，0.8）；第四层另要 KO、KI 的新入口与 FV 的证明安排。已定：内核入口的收口线在 0.8 的门，会新增内核入口的题最晚在 0.8 实例化之前问（负责人 2026-11-16 已定，ADR-0052 决策 15）。还没有定的：做到哪一层、进不进 1.0，即 LG-QA10，它接的是 RT 域留给本域的 RT-QA8（0.8 实例化时问：目标全集 0.8 一节的 Q-097），两者同在 Q-097，由 0.8 实例化的计划变更提问。研究比较过三种做法：

- **做到第三层**（故障记录与符号化、事后转储、进程内的调试桩），不新增内核入口。后果：崩溃可定位，自愿的交互调试可用；不能附着到任意进程，没有单步与硬件断点。
- **另加原生调试接口**（凭调试权利挂起线程、读写状态与内存、单步、硬件断点），赶在稳定契约之前。后果：通用调试器可做；新增带证明义务的特权入口与每线程的调试寄存器状态，改变进程互不可见的默认。
- **1.0 之前只有第一层**。后果：最省；设备上写的程序只能靠打印与故障记录调试。

研究的推荐是第一种，第二种列为 1.0 之后的候选（研究写作“现行 0.5 之后”）。理由：前三层不动内核；同类系统里调试接口都是很晚才做或做成编译期选项（Genode 第 15 年重做，seL4 是配置开关）。受影响的是新增内容的挂靠、稳定契约的入口集合、RT15 与 AP20。

**工程要点**

- 研究推荐的默认（待 LG-QA10）：1.0 之前做到第三层，不新增内核入口；第四层作为 1.0 之后的候选。理由是前三层覆盖“崩溃定位”与“自愿的交互调试”，而第四层要新增带证明的特权入口，并改变“进程互不可见”的默认。
- 第四层若做，宜赶在稳定契约冻结入口集合之前定下形状；定稿里收口线是 0.8 的门，0.8 的门之后不再新增内核入口（ADR-0052 决策 15），所以它最晚随 Q-097 在 0.8 实例化之前定，新增的入口由那一版承接新入口的证明条目承接（ADR-0052 决策 29）。按 ABI 政策新增操作占新号，冻结之后不能改已有的。
- 转储是敏感数据（含进程内存），写到哪里、谁能读，按文档与工作区的授权走。
- 状态与多核：调试桩每进程；第四层的挂起要跨核停住目标的全部线程，复用整组终止用的跨核机制。
- 规模（研究推算）：前三层 2–3 个任务，5–8 个 PR，故障记录的服务一侧计在 AP20 之后任务数的上限少 1 个（代码目录页记 2 个任务、5–7 个 PR）；第四层另加 3–5 个任务（含证明），没有计入。

**验证方法**

主机：符号化与转储读取。QEMU 与 Pi 5：崩溃定位、调试桩的断点与继续、越权负例。第四层若做，按特权入口的规则 A3 或登记。等级：前三层 A0 至 A1（代码目录页记 A1）。

**版本落点**

- **0.8：全部。** 交付调试与剖析的分层处置决定与前三层（符号化工具、事后转储与它的读取、进程内的调试桩库）的实现，作为「终端、shell 与本机工具链」在 0.8 的内容；第四层不在任何部分里，随 Q-097 定。

依赖满足的最早时点：第一层的服务一侧随 AP20 在 0.2 就有故障记录；第二、三层在 0.8 有本机工具链时才有消费者。研究原来的建议是前三层放现行 0.4，第四层在现行 0.5 之后或不做；定稿照阶段对照落在 0.8（ADR-0052 决策 22）。

**风险**

没有任何落点，到语言生态那一版才发现设备上写出的程序无法调试。缓解：本轮给了它一个条目内的位置（「终端、shell 与本机工具链」，0.8）；层级的决定在 0.8 实例化时问，赶在收口线之前。

### LG23 Linux 路径上的语言生态验收

**功能描述**

「Linux 兼容」（归属 0.9）里有两点是语言的：`casxi-build@d09ad4e:plans/krepi-target-scope.md:351`「Linux 路径的 CPython」与 `casxi-build@d09ad4e:plans/krepi-target-scope.md:351`「官方 Linux aarch64 Lean/Lake 发行包经兼容层构建、运行与检查」。本子功能交付这两点与未修改的 Linux Go 程序的验收内容：取哪一份 CPython 构建、装哪些官方轮子、官方 Lean 跑哪些工程、Go 工具链与程序跑什么，各自用上游的哪些测试作场景行，以及与原生路径的差异记录。层次：验收。所挂条目是「Linux 兼容」，归属 0.9，本代码是它在归属版本里的内容。边界：兼容运行时、Linux 用户态与 Linux 矩阵在 LX；Linux 进程调用文档与 Job 的通路在 AP11，即 AP-QA5（0.8 实例化时问：目标全集 0.8 一节的 Q-107）；`tkinter` 等图形经 kosmo 的兼容服务；场景足迹的测量计在 LX16，这一部分由 LX16 承接。

**示例**

在兼容环境里：Linux 版 CPython 建虚拟环境，`pip` 直接装官方的 manylinux 轮子（NumPy、SciPy 一类）并导入运行；官方的 Lean 发行包构建、运行、检查一个冻结的 Lake 工程；官方的 Go 工具链编译并运行一个用到协程与网络的程序。负例一：Linux 轮子里的原生代码在没有可执行内存 capability 的会话里不能装载。负例二：Linux 路径的结果不记作原生路径的验收，两边分列（`casxi-build@d09ad4e:docs/architecture/standard-library-support.md:99`「原生运行与未修改 Linux Go 程序分别验收」）。负例三：处理器相同不代表能跑，要逐项实测。

**理论基础**

这条路线的价值在“上游制品原样可用”：轮子、发行包与工具链都是上游为 aarch64 Linux 发布并测试过的，兼容层保真到哪里，它们就可用到哪里。它们对兼容层的要求可以量：Go 最小（运行时直接发 43 种系统调用），CPython 加轮子与官方 Lean 落在同一段（都是研究的跨域整理）。

**实际应用**

- 广度：PyPI 前 1000 的项目里去掉绑定 GPU 的之后，含平台相关轮子的 183 个里有 175 个可以直接装官方的 manylinux aarch64 轮子，原生路径上要逐个本地构建的是 152 个；这些轮子最高只要求 glibc 2.34，已定基线 2.42 全部满足（研究的跨域整理）。
- Linux 版的 CPython 不是官方网站的现成制品，要从发行版用户态或第三方的独立构建取；新功能版本刚发布时约 14% 的常用项目还没有对应的轮子，研究的跨域整理建议头几个月取低一个版本。
- 官方 Lean 对兼容层的额外要求来自 libuv 的 Linux 后端与 Lake 的工作方式：`epoll`、`eventfd`、读取自身路径的伪文件、大量子进程，`.olean` 的映射要尊重地址提示（研究的跨域整理）。
- 兼容层的验收不能只看系统调用测试：WSL 1 的团队用上游项目自己的测试套件作场景测试；研究的跨域整理建议矩阵里加 pip、CPython 回归测试子集、NumPy、Go 的 `runtime` 与 `os/signal`、Lean 的测试。
- 存储：官方 Linux 版 Lean 解包后 2.98 GiB，研究的跨域整理建议它与 Linux 路径的 CPython 写成验收时安装的可选包，不随机预装；研究的推荐见 LG09 的 LG-QB13（0.2 实例化时问：目标全集 0.2 一节的 B-24）。

**接口与结果**

对 LX：语言生态的场景行与它们的足迹。对 QE：两条路径分列的验收记录与差异表。涉及 CAP-22（Linux 兼容）、IF-22。CAP-13、CAP-21 里用 Linux 路径验收的部分（包安装、二进制扩展、官方 Lean 工具链）在 0.9 的门第 3 项关闭，同一项门写着未修改的 Linux 程序在兼容环境里运行（官方 Go 工具链、官方轮子、官方 Lean 发行包）（负责人 2026-11-16 已定，ADR-0052 决策 4、5）；研究写时这一点还取决于研究的跨域整理里的一道题。交付物：三种生态各一组冻结场景、所取构建的来源与摘要、差异记录。

**前置条件**

LX 的兼容运行时做到动态程序、线程、信号、网络与少量伪文件；Linux 用户态的选取与打包；NW 的网络；ST07（可选包，0.6）。已定：Linux 路径的 CPython 与官方 Lean 都在条目里；两条路径分别验收；Linux 用户态组件由 krepi 打包并审查许可（负责人 2026-11-16 已定，ADR-0052 决策 45）；两个个性层的次序是 Linux 兼容最后，在 0.9（ADR-0052 决策 1）。还没有定的：取哪一份 CPython 构建，研究的推荐是 Linux 路径的 CPython 默认取 Linux 用户态自带的那一份，功能版本不合适时另取独立构建，新功能版本发布后的头几个月取低一个版本，即 LG-QB16（0.2 实例化时问：目标全集 0.2 一节的 B-24）；文档与 Job 的通路（AP-QA5，见功能描述）。

**工程要点**

- 场景的足迹宜先在一台 Linux aarch64 主机上用系统调用跟踪量出来（研究的跨域整理提议的一项试验），它不依赖 krepi 的任何交付，结果同时给 LX 定矩阵的第一层；这项测量的任务计在 LX16。
- 原生 CPython 没有承载者的 `tkinter` 在这条路径上有（经 Xwayland），是 LG-QA9（0.7 实例化时问：目标全集 0.7 一节的 B-07）的候选之一。
- 第一方 Python 模块（LG13）在这条路径上默认不可用；这一点要写进支持范围说明。
- 状态与多核：同原生路径，没有额外的跨核机制。
- 规模（研究推算）：3–5 个任务，6–10 个 PR（研究的跨域整理估的也是 3–5 个任务）。

**验证方法**

Linux 主机：足迹测量与基准结果。QEMU 与 Pi 5：三组场景与三条负例，网络行在虚拟网卡上；0.9 的门第 3 项在 Pi 5 与 CM5 加官方 IO 板上取（ADR-0052 决策 4）。等级：A0。

**版本落点**

- **0.9：全部。** 交付 Linux 路径上 CPython、官方 Lean 与 Go 三种生态各一组冻结场景、所取构建的来源与摘要和同原生路径的差异记录，作为「Linux 兼容」在 0.9 的内容，进 0.9 的门第 3 项。

依赖满足的最早时点：取决于 LX 的进度；Go 的场景在兼容层做到静态程序时就能验，早于动态链接。研究原来的建议是落在现行 0.5，并写明若取研究的跨域整理里让 Linux 个性先到的排法，它提前到服务层之后的第一段；定稿没有取那种排法，Linux 兼容最后（ADR-0052 决策 1），本代码照阶段对照落在 0.9（ADR-0052 决策 22）。0.9 建议的检查点里，静态 Go 程序与官方 Go 工具链在第一个，Linux 路径的 CPython 与官方 Lean 在第二个（ADR-0052 决策 6）。

**风险**

兼容层的缺陷表现为上游软件内部难以定位的错误（研究的跨域整理）；所取的 Linux 用户态与 CPython 构建由 krepi 打包并审查许可（复核输入，`casxi-build@d09ad4e:plans/krepi-target-scope.md:389`「由 krepi 打包并审查许可」），官方轮子新版本对 glibc 的最低要求会上升（2.34 是研究时的值）。缓解：每个场景都有真实 Linux 上的基准结果可逐项对照；场景行的轮子与发行包按摘要钉住。

### LG24 上游跟进、许可核对与支持范围声明

**功能描述**

本域交付的东西几乎全是上游软件加本系统的补丁。本子功能交付让它们长期站得住的三样日常工作：上游发版后的跟进与重新验证规则；按制品的许可清点；每一版对“支持到什么程度”的如实声明（分母、缺口、逐包的兼容声明）。层次：工具与验收。研究把它标为**新增**：条目里只有零散的字句（各条目的“冻结”与 DR29），研究建议挂各语言条目，并在各版的发布任务里各有一条判据。定稿不挂条目，写作每版例行（工程基座与发布工程），同 RT24、FV19、FV20、QE17、SL01 一样从 0.2 起每版执行、不属于任何一个条目的检查点；本代码留语言引擎一域的跟进规则、许可清点与支持范围声明。边界：运行时与 C 库的同类工作在 RT24，基线刷新的总规则在 QE17；许可合规的分析与发布签名在 SL23、QE；公开文档的改写随各子功能。

**示例**

CPython 出了新的补丁版本：按规则只前移补丁集、重跑分区报告的冻结子集与样例包。Lean 出了新的月度版本：钉住的版本不动，除非库缓存或 krino 需要。每版的支持范围说明里，Go 一栏写“标准库冻结包测试通过 N 项、跳过 M 项及原因”，Python 一栏列出不适用与缺口的模块。负例一：README 写“完整的 CPython 生态”而没有说明分母，不被接受。负例二：某个样例包通过，不能写成“第三方包已兼容”。负例三：新引入的制品没有许可声明，构建检查失败。

**理论基础**

“完整”要有分母才可判定；过渡要公开才诚实（约定 4）。上游的节奏决定维护成本：每跟一次是一次补丁前移加一次重验，不跟则逐渐用不上新的生态制品。许可按制品绑定（`casxi-build@d09ad4e:plans/krepi-target-scope.md:187`「每个制品附自己的许可声明，按制品核对」），因为同一个发行包里不同文件的许可可以不同。

**实际应用**

- 原生路线要同时跟的上游至少六个：glibc 每半年、CPython 每年一个功能版本、Go 每半年、Rust 约每 40 天、Lean 每月、LLVM（研究的跨域整理）。Go 给新系统的端口先以“实验性”发布，例如 1.21 加入 WASI 端口时写的是 [L21]“adds an experimental port”（已核对）；树外端口没有这个缓冲，每个大版本都要自己合并。
- 做成之后跟进可以很便宜：Haiku 的 Go 分叉一年内从 1.18 追到 1.27.3，CPython 的补丁集六个版本大小稳定，FreeBSD 的 Lean 次日跟上（研究的跨域整理）。
- 分母的现状：公开 README 写 `krepi@ab35317:README.md:107`「the full CPython ecosystem」与完整的 Go 标准库，目标全集写的是“冻结标准库分区”“冻结包测试”“冻结生态样例包”；两种说法要对齐成同一口径。研究写时把这一点同门项里的“CAP-13、CAP-21 完整验收”放在一起，列为 LG-QA4（已定：ADR-0052 决策 5）；研究对这两处口径不一的意见是统一成“冻结分母加公开缺口”。负责人已定两项能力分两条路径各验一部分、原生路径部分的分母在 0.8 的队首冻结；README 的说法照此改写。
- 许可的事实：CPython 是 PSF 许可第 2 版，Lean 是 Apache-2.0，Go 是 BSD 三条款，LLVM 是 Apache-2.0 加 LLVM 例外，GMP 是 LGPLv3 或 GPLv2 由接受者选，libuv 与 libffi 是 MIT，OpenSSL 3 是 Apache-2.0 [L48]（已核对）；Lua 是 MIT [L30]（已核对），pip 是 MIT（旧树留存了许可文本）；GCC 只核到运行库例外的条文（部分核对）。GMP 的 LGPL 对静态链接的要求、GPLv3 工具与签名启动的关系交 SL23、QE 分析。

**接口与结果**

对各子功能：一张“依赖到受影响测试”的映射表，升级哪个依赖就重跑哪些测试。对发布：每版的支持范围说明里语言平台的一节；0.6 与 1.0 另有发布声明（ADR-0052 决策 18）。涉及 DR29、CAP-13 与 CAP-22 的声明。交付物：版本基线表与刷新规则、许可清单、支持范围说明的模板与每版的填写。研究的推荐是语言平台每版的支持范围说明用同一张模板（分母、通过、不适用、缺口、逐包的兼容声明），公开 README 的“full”按它改写，即 LG-QB21（0.2 实例化时问：目标全集 0.2 一节的 B-24），随本域的技术默认这一组在 0.2 实例化时确认。

**前置条件**

LG01 的版本基线（0.2）；各语言子功能的冻结清单；RT24（同一套规则的运行时部分，每版例行）与 QE17（基线刷新的总规则）。已定：基线版本（POSIX 版次、原生 glibc、GNU 工具、测试套件）钉在已定版本到 1.0，只移植安全修复，每年评估一次、由计划变更决定（负责人 2026-11-16 已定，ADR-0052 决策 48 的 B1-12），这就是研究写时等的 RT-QA4（已定：ADR-0052 决策 38、48 的 B1-12）的同类回答；兼容承诺的分层与“基线版本钉到 1.0”的写法见 ADR-0052 决策 17。还没有定的：各语言引擎钉住还是逐版跟，随 LG01 在 0.2 的引擎与版本 ADR 写定。

**工程要点**

- 刷新规则的推荐写法：功能版本在各版实例化时选定并钉住，补丁版本只在安全修复或被依赖方要求时前移；Lean 因库缓存的约束单独写。
- 1.0 之后的维护量要在版本结构里有位置：本域每多带一个原生端口，就多一条永久的跟进线。
- 状态与多核：无运行期状态。
- 规模（研究推算）：1–2 个任务，2–4 个 PR，另加每次升级的重验；代码目录页把它记在 0.2（1 个任务、1–2 个 PR）与 0.8（0–1 个任务、1–2 个 PR）。

**验证方法**

构建检查（主机与 CI）：每个制品有许可声明与摘要；支持范围说明里的数字与验收记录一致。QEMU 与 Pi 5 没有它自己的用例：它核对的是其他子功能在两处的验收记录。等级：A0。

**版本落点**

- **0.2：上游跟进、许可核对与支持范围。** 随 LG01 的引擎与版本 ADR 写定本域的刷新规则、许可清单的格式与支持范围说明的模板，并为引擎与运行库的试构建做第一次许可清点。
- **0.6：上游跟进、许可核对与支持范围。** 本版的例行（首个整机与首个发布声明）：核对首样例（0.4）以来引入的引擎与依赖的许可与摘要，填写语言平台一节的支持范围说明（Python 与 Lean 只有首样例这一事实如实写）。
- **0.8：上游跟进、许可核对与支持范围。** 本版的例行（语言生态与稳定契约）：完整 CPython、Lean、Go、C++ 与本机工具链进入之后的版本基线、许可清单与支持范围说明，各语言的分母与缺口按 0.8 的门项写。
- **0.9：上游跟进、许可核对与支持范围。** 本版的例行（Linux 兼容）：Linux 路径上所取的 CPython、官方 Lean 与 Go 工具链的来源、摘要与许可，两条路径分列的支持范围说明。

这是每版例行的工作，各版的部分名相同（设计定，随 ADR-0052 审阅，决策 49）；代码目录页只在上面四版各列一个部分（照阶段对照，ADR-0052 决策 22），其余各版有引擎或依赖升级时照同一规则做。依赖满足的最早时点：LG01 的引擎与版本 ADR 写下版本基线之后，0.2 第一次做。研究的建议是从首样例引入第一个上游引擎起就要有、随各版执行；定稿与之一致，只是首样例在 0.4，0.2 的那一次随引擎与版本的决定与试构建做。

**风险**

维护线只增不减。缓解：把“原生端口的数量”作为版本结构决定的一个显式输入；研究写时这是 LG-QA12（已定：ADR-0052 决策 1、7、15、36），十版结构把原生 Go 与原生 Lean 留在 1.0 之内、排在原生个性的最后，所在版本实例化之前复核一次（推荐默认，ADR-0052 决策 48 的 B4-03）。

## 域内依赖与建议顺序

依赖关系：

- LG03、LG04 依赖 LG01：引擎与版本定了才能冻结配置；依赖 LG02：worker 要适配层的薄层，测量照准入的做法。
- LG05 依赖 LG04：首样例的 C++ 异常切片是它的起点。LG06 依赖 LG05、LG18：套件要运行库，也要编译器。
- LG08 依赖 LG07：轮询、cgo 与测试门都建在端口的核心上；其中 cgo 另依赖 LG18。
- LG10 依赖 LG09、LG02：受控的 worker 建在完整解释器与适配层上。LG11 依赖 LG09。LG12 依赖 LG11、LG18、LG19、LG21：构建扩展要 pip、编译器、构建后端与执行权的处置。LG13 依赖 LG09、LG10。
- LG14 依赖 LG05、LG18：Lean 的运行库是 C++，编译路线要 C 编译器；另用 LG04 留下的 GMP 处置记录。LG15、LG16 依赖 LG14；LG16 另依赖 LG19（git）。LG17 依赖 LG16。
- LG18 依赖 LG05：编译器本身是大型 C++ 程序。LG19 依赖 LG18。LG21 依赖 LG09。LG22 依赖 LG18（调试信息）。
- LG20、LG23 不依赖本域其他子功能。LG24 贯穿各版。
- 跨域：LG03、LG04 依赖 RT（newlib 上的线程 RT05、熵与时钟 RT08，都在 0.2）、KI（异步上调 KI07、协作取消 KI09，0.2，跨核版 0.3）、AP（Job 协议与取消 AP04、AP05，0.2；并行额度与 worker 的 C 头文件 AP07，0.4）：首样例是经 Job 运行的多线程 C 程序。
- 跨域：LG05 至 LG19 依赖 RT（glibc 适配层 RT09、线程库 RT10、信号 RT12、进程服务与 `fork` RT13、RT14、装载与动态链接 RT16、RT17、文件语义 RT18、shell 与基础工具 RT20，都在 0.7）：各引擎都是普通的 POSIX 程序。
- 跨域：LG09、LG14、LG18 依赖 ST（只读映像与装载 ST06，0.5）；LG11、LG16 依赖 ST（可写卷 ST11，0.6）；LG10 依赖 ST（命名空间与目录授权 ST09，0.5）：交给 worker 的命名空间是导入授权真正的强制点；LG17 依赖 ST（已安装包与大件 ST07，0.6）与 SL（签名包 SL13，0.6）。
- 跨域：LG11、LG16、LG19 依赖 NW（TLS 库 NW14、信任库 NW15，0.7；联网接线 NW16，0.8）；LG08 依赖 NW（网络服务 NW04、套接字 NW05，0.7）；LG09 的 `ssl` 模块对 NW 的选型（NW02，0.7）有接口要求。
- 跨域：LG12、LG18、LG21 依赖 KM（执行权 KM12，0.4）、KO（可执行内存 capability 的机制 KO05，0.4；授予策略 KO06，0.6）、SL（执行授权策略 SL04，策略表在 0.6）：设备上产生的代码要权限才能执行。研究写时这里还列了 KM13（装载支撑），它已并入 LG21、RT17、SL04。
- 跨域：LG14、LG17 依赖 KM（文件后备对象 KM08、回收 KM09 的机制，0.4；映射语义 KM11，0.4）：`.olean` 靠映射。LG15 依赖 KM（共享缓冲的不可变交付与封存 KM14，语义结论在 0.2）：检查进程读的是封存的产物。LG21 依赖 KM（映射语义 KM11）：libffi 的跳板要在固定地址放下文件后备的可执行页并紧挨一页可写的参数页。
- 跨域：LG14 依赖 NW（TLS 库 NW14、选型 NW02）或自带一份：Lean 的构建要求 OpenSSL 3；LG09 的 `ssl` 模块同样要 OpenSSL 的接口，两者宜共用一份，即 LG-QB23（0.2 实例化时问：目标全集 0.2 一节的 B-24）。
- 跨域：LG07 依赖 KI（futex KI03、异步上调 KI07，0.2）、KM（多线程进程的 VM 操作 KM10，0.2）；LG08 依赖 KI（wait set 的源 KI05，0.3；就绪协议 KI16，原生 `poll` 在 0.7）。
- 跨域：LG10、LG13、LG15 依赖 AP（语言运行时与文档、Job 的接合 AP11，文档级调用与 checker 绑定在 0.8）；LG13 另依赖 AP（类型化共享值 AP09、受控 I/O AP22）；LG20 依赖 AP（小组件脚本运行时 AP23，0.9）。
- 跨域：LG02、LG19 依赖 KS（并行度与预算继承 KS13，0.8）、KP（可用并行度 KP11，0.3）、KM（内存压力信号 KM17，0.2）；各运行时读并行度的接线计在本域（LG02、LG07、LG19），KS13 只留定义。
- 跨域：LG22 依赖 AP（故障记录 AP20，0.2 与 0.6）、KI（用户故障处理函数 KI06，0.2）。LG23 依赖 LX（兼容运行时与 Linux 用户态，0.8 与 0.9），足迹测量计在 LX16。
- 反方向：稳定契约（AP19、RT23，0.8）等 LG10、LG15 在发布配置上的收据；kosmo 的编程与证明版等 LG09 至 LG16；krino 等 LG14 至 LG16 与 LG01 的版本；kalyx 等 LG01 的引擎 ADR；研究的资源预算等 LG02 的内存画像；LX16 等 LG23 的场景行。

**关键路径与并行。** 首样例的关键路径：RT05（线程，0.2）→ 各机制的跨核版（0.3）→ AP07 与 LG02 的薄层（0.4）→ LG03 与 LG04。长杆是 LG04 的三项运行库依赖，它们没有一样在 newlib 上试过；运行库在 newlib 上的试构建随 LG01 在 0.2 就能做，可以先把长杆的不确定性减下来。

语言生态的关键路径：RT 的 glibc 静态剖面与动态装载（0.7）→ LG05 → LG18 → LG14 → LG15 → LG16 →（稳定契约，0.8 的门第 4 项）。CPython 的前半（LG09、LG10）不在这条链上：解释器由主机交叉构建，只等 glibc 的动态装载与文件语义，所以“文档里运行完整 Python”可以早于本机工具链到达。

可以并行的：CPython、Lean、Go 三条线在 LG05 与 LG18 之后互不依赖；LG11 的离线一路与在线一路；LG06 可以拖到 0.8 的后段；LG20 可以在 0.2 的运行时之后任何时候做，但它的消费者在 0.9；LG23 随 LX 的进度，其中 Go 的场景最早。不依赖实现、现在就能做的：LG01 的两份 ADR 的比较材料、LG22 的层级决定、LG24 的规则，以及几个只读的试验（按 newlib 真实头文件的“只构建”，Lean 的无 libuv 分支试链接，Linux 主机上的足迹测量）。

**必须同版或同检查点交付的组合。** LG09 与 LG10（没有受控的 worker，完整解释器无法验收）；LG14 与 LG15（三门就是工具链的验收）；LG05 与 LG18（编译器要运行库，运行库的头文件随编译器用）；LG07 的异步抢占与 LG08 的测试门（测试门里有靠抢占才过的用例）。它们在定稿里都在 0.8。可以分开的：三条语言线之间；文档里的完整 Python 与包和扩展（先有解释器、后有包）；证明三门与 Lake 工程；LG06、LG22、LG13 的各模块都可以晚于所在的线。

建议顺序（与目标全集的版本一致）：

1. **0.2。** LG01 的 Python 与 Lean 的引擎和版本决定，连同运行库在 newlib 上的试构建，排在 0.2 的队列前部（kalyx 与 kosmo 都在等）；移植与配方放哪个仓库的题（Q-065）在第一批上游补丁入库之前问。LG24 第一次执行：刷新规则、许可清单的格式与支持范围说明的模板随引擎 ADR 写定。
2. **0.3。** 本域没有部分。各机制的跨核版在这一版齐备，是首样例经 Job 并行验收的前提。
3. **0.4。** LG02 的 newlib 上的薄层与准入测量，然后 LG03 与 LG04，过 0.4 的门第 1 项（Python 与 Lean 首个样例在 Pi 5 上经 Job 运行，可取消、可强杀，有内存画像）；三项运行库依赖的题（Q-066）在 0.4 实例化时问。首样例的内存画像交 KM24 在 0.4 的部分。
4. **0.5。** 本域没有部分。只读系统映像在这一版，是完整 CPython、Lean 与工具链的闸门；工具链进映像槽还是作可选包的题（Q-081）在 0.5 实例化时问。
5. **0.6。** LG24 的例行。研究的推荐是把首样例的 Python 作业作为整机回归保留到首个整机上、首个发布声明如实写“Python 只有样例”，即 LG-QA13（0.2 实例化时问：目标全集 0.2 一节的 B-24）；可执行内存 capability 的授予策略（KO06、SL04 的策略表）在这一版定稿，本域给的输入是 LG21 的消费者清单。
6. **0.7。** 本域没有部分。glibc 与动态装载、PTY 与 shell、网络与 TLS 在这一版，是本域 0.8 内容的地基；`tkinter` 的处置随推荐默认组 B-07 在 0.7 实例化时确认。
7. **0.8。** 本域的主体。队首：LG01 的形式化系统与版本的决定；本机工具链的选型（Q-104）、其他本机工具链进不进 1.0（Q-105）、Python 原生包（Q-106）、Mathlib 的验收（Q-108）、调试支持的层次（Q-097，最晚在 0.8 实例化之前，因为会新增内核入口）、原生 Go 的路线（Q-103）与 Go、Lean 的复核（Q-098）在 0.8 实例化时问。其后按 0.8 建议的三个检查点（ADR-0052 决策 6）：第一个检查点“文档里的完整 Python 与本机工具链”是 LG05、LG18、LG19 的第一层、LG09、LG10、LG02 的取消接线、标准流与额度告知、LG13 的文档、Job 与画布模块与 LG21 的处置表和回调跳板，LG22 的前三层随本机工具链；第二个检查点“包与扩展、证明三门、原生 Go 与 Linux 最小探针”是 LG11、LG12、LG14、LG15、LG16、LG17、LG07 与 LG08；第三个检查点“矩阵、上游门与稳定契约 v1”是 LG06 的 C++ 上游测试门与 LG08 的 Go 测试门按通过线过门，LG10、LG15 在发布配置上的收据赶在稳定契约冻结之前，LG24 的例行。LG01 的形式化系统决定排在 Lean 一线之前。0.8 的门第 2 项验 CAP-13、CAP-21 的原生路径部分，第 3 项是整机流程 4 的队尾门项。
8. **0.9。** LG23（静态 Go 程序与官方 Go 工具链在第一个检查点，Linux 路径的 CPython 与官方 Lean 在第二个），过 0.9 的门第 3 项；LG20 随 AP23；LG13 的受控 I/O 模块随 AP22；LG24 的例行。小组件脚本语言的题（Q-114）在 0.9 实例化时问。
9. **1.0。** 本域没有部分；整机流程 4 在 1.0 的联合验收里重验。
10. **1.1。** LG13 的 kalyx 的 Python 绑定（推荐默认，ADR-0052 决策 48 的 B3-10）；1.1 内容到位才实例化（ADR-0052 决策 7）。

**本域自然的切分点（研究的分析，按定稿读）。** 研究按依赖把本域切成九段，下面按定稿的版本写出每一段落在哪里、交付之后系统多出什么能验收的能力。

- **首样例**（LG01 至 LG04；0.2 的决定，0.4 的样例）：一个真实的 Python 脚本与一个 Lean 编出的程序在 Pi 5 上经 Job 运行、可取消、有内存画像。研究写时它是现行 0.2 的门项，定稿是 0.4 的门第 1 项。
- **C++ 运行库与本机工具链**（LG05、LG18、LG19 的第一层；0.8）：设备上能编译、链接并运行 C 与 C++ 程序，含异常与共享库。它在 RT 的动态装载（0.7）之后，是后面三条线的共同前提。
- **文档里的完整 Python**（LG09、LG10、LG21 的回调跳板、LG13 的文档与 Job 模块；0.8）：完整标准库的 CPython 作为受控 worker 在文档与终端里运行，分区报告可查。它不需要网络、pip 与上一段。
- **包与扩展**（LG11、LG12；0.8）：虚拟环境、离线与在线安装、设备上构建并导入 C 扩展、样例包。需要网络与本机工具链。
- **证明三门**（LG14、LG15；0.8）：设备上编译、运行、检查证明，三类进程权限分开。需要本机工具链。
- **Lake 工程与库缓存**（LG16、LG17；0.8）：带外部依赖、C 库、共享库与插件的工程在设备上构建并离线重建；依赖大型库的工程用缓存检查。需要网络、git 与证明三门。
- **原生 Go**（LG07、LG08；0.8）：Go 程序与工具链在设备上运行，标准库冻结包测试通过。只依赖 RT 与网络，与文档里的 Python、包与扩展、证明三门、Lake 工程无关。
- **小组件脚本语言**（LG20；0.9）：AP23 的运行时里有一门可计量、可限内存的脚本语言。与其余各段无关。
- **Linux 路径的语言生态**（LG23；0.9）：官方轮子、官方 Lean、官方 Go 工具链在兼容环境里可用。随 LX；其中 Go 的场景可以最早。

kosmo 的锚 R4 把终端与 shell（RT 的那一段）、完整 CPython（本域的文档里的 Python、包与扩展）、Lean 工作台（证明三门、Lake 工程）、稳定契约绑成一个事件。按上面的切法它们本来就不同时到达；定稿把锚 R4 读作 krepi 0.8 的实例化，四样分在 0.7 与 0.8，kosmo 编程与证明版同 krepi 0.8 配对（ADR-0052 决策 25、40），kosmo 一侧按计划变更处理。研究写时还比较过让 Linux 个性先于原生个性的排法（那时 Linux 路径的语言生态会提前到服务层之后，原生 Go 与原生 Lean 排到原生个性的最后并在实例化前用 Linux 路径的收据复核）；定稿没有取它，Linux 兼容最后（ADR-0052 决策 1），排后与复核仍然保留（推荐默认，ADR-0052 决策 48 的 B4-03）。

## 未纳入本域的内容

- **C 库、线程库、动态链接器、进程服务、信号、PTY、shell 与基础工具、Rust `std`、Rust 与 C 的上游测试门、系统名本身**：归 RT 域。基线刷新的总规则计在 QE17，运行时一侧的跟进在 RT24。
- **Job 协议与取消、并行额度与 worker 接口的 C 头文件、文档服务、检查端点的核对、受控 I/O 服务、小组件运行时这个服务、稳定契约、Linux 进程调用第一方服务的通路**：归 AP 域（AP04、AP05、AP07、AP11、AP19、AP22、AP23；最后一项与 LX 域共，题是 Q-107）。worker 的 C 头文件计在 AP07，故障记录的服务一侧与记录格式计在 AP20。
- **执行权与 W^X 的内核机制、文件后备页的回收、内存压力信号、内存画像的设施**：归 KM 域；可执行内存 capability 的机制与授予归 KO 域与 SL 域。运行时生成代码与动态装载的内存支撑原是 KM13，它已并入本域的 LG21 与 RT17、SL04，各运行时生成代码之处的处置表在 LG21。
- **并行度的定义与子进程的预算继承**：归 KS 域（KS13）；各运行时读并行度的接线计在本域的 LG02、LG07、LG19 与 RT04。
- **TLS 库、信任库、pip 与 Lake 与 git 的联网接线**：归 NW 域。**只读映像、已安装包、文件服务**：归 ST 域。**兼容运行时、Linux 用户态、Linux 矩阵**：归 LX 域；Linux 路径上语言生态场景的足迹测量计在 LX16。
- **编程应用、代码编辑器、终端视图、证明区域、受限画布的宿主**：归 kosmo。**形式化工作台应用**：归 krino。**绘图与几何应用**：归 kamp、kyklo。这三样组件已立项登记，内容与版本到各自实例化时定（负责人 2026-11-16 已定，ADR-0052 决策 44）。
- **kalyx 到 krino 的证明证书交换接口**：两个兄弟项目之间的接口，研究写时散在别的接口条目里、没有编号；由接口清单的维护者立号，krepi 只在文档的类型化值里承载（AP09）。
- **krepi 自己的证明工具链**（Lean v4.35.0 与提取工具）：归 FV 域；它与应用一侧的 Lean 是两条线（研究的 LG-QB1（0.2 实例化时问：目标全集 0.2 一节的 B-24），见 LG01）。
- **许可合规的分析、发布签名、整机流程 4 的整机一侧、资源预算的总账**：归 SL 域（SL23）、QE 域与 AP 域（AP16）。
- **与 TI-Basic、TI 的 Lua 接口的兼容**：能力目录写的是另作待决的兼容工程，不在任何域的 1.0 内容里。
- **不在 1.0 的部分。** 本域落在 1.0 之后的只有 LG13 的 kalyx 的 Python 绑定，在 1.1（推荐默认，ADR-0052 决策 48 的 B3-10），后果是 krepi 1.0 时 Python 里不能直接调用 CAS。不在任何一版、研究推荐列为 1.0 之后的有：原生的调试接口（LG22 的第四层，题在 0.8 实例化时问，Q-097）；板上的 Rust 与 Fortran（LG19 的第二层，Q-105）；自建的原生轮子仓库（研究推荐不建，Q-106）；CPython 的 JIT 与自由线程构建（研究推荐 1.0 不取默认，见 LG21）；与 TI 的 Lua 接口的兼容；1.0 的语言集合之外的语言，TI-Basic、Java 与“可扩展其他语言”不在 1.0（推荐默认，ADR-0052 决策 48 的 B4-04）；各语言基线的第一次刷新（研究列为 1.0 之后的候选；C 库、POSIX 版次、GNU 工具与测试套件的基线钉到 1.0 是负责人 2026-11-16 已定的，ADR-0052 决策 48 的 B1-12，语言引擎的刷新规则随 LG01 的 ADR 写）。必需目标的原文既没有要求它们在 1.0 之前，也没有允许把它们放到 1.0 之后（研究的读法）；已定为必需的项（完整 CPython、原生 Go、设备上的 Lean 与 Lake）留在 1.0 之内，排在原生个性的最后、所在版本实例化之前复核一次（推荐默认，ADR-0052 决策 48 的 B4-03）；把它们移到 1.0 之后须负责人另作决定，研究不建议。这些候选只登记，要排进 1.1 须负责人以 ADR 排入，1.1 之后的内容只登记、不分配版本（ADR-0052 决策 7、47）。

## 参考文献

外部资料按代码分组，被两个以上代码引用的与正文没有单独引用的列在“共用”一组；正文写 [L1] 这样的文献记号。核对标注照研究时（2026-11-15）的记录，读法见共用约定页的 [出处、题号与核对标注](../krepi-target-foundations.md#出处题号与核对标注)：已核对（研究时打开原文读到了所述内容）、部分核对（写明哪部分）、检索摘要（只见搜索结果摘要）、未核对（凭已有知识）、未核实（事实本身没有确认）。“实测”指研究时用只读脚本经公开接口取数统计的结果，脚本留在项目组工件目录，不入库。研究的跨域整理与同类系统比较里的事实沿用它们各自的出处与标注，这里不重列。条目里写“核对时补”的，是研究经独立核对之后补读或补加的。研究没有打开、凭已有知识写的内容在正文里都标“未核对”；入库时没有新增外部事实，也没有联网检索。

**共用**

- [L1] Python Software Foundation，PEP 11 – CPython platform support，https://peps.python.org/pep-0011/ 。研究时未重读，事实沿用研究的跨域整理所记的已核对标注；正文没有单独引用。
- [L2] Python Software Foundation，The Python Standard Library：Introduction（Notes on availability），2026，https://docs.python.org/3/library/intro.html 。已核对。
- [L3] R. Keith-Magee，PEP 730 – Adding iOS as a supported platform，2023，https://peps.python.org/pep-0730/ 。已核对。
- [L4] Python Software Foundation，Configure Python（构建要求、交叉构建、各配置开关），2026，https://docs.python.org/3/using/configure.html 。已核对。
- [L5] Python Software Foundation，Command line and environment（`PYTHON_CPU_COUNT`、隔离模式），2026，https://docs.python.org/3/using/cmdline.html 。已核对。
- [L9] Termux，termux-packages 仓库的 `packages/` 与 `packages/python/`，https://github.com/termux/termux-packages 。实测：2,235 个包目录，Python 配方 12 个补丁文件。
- [L10] BeeWare，Mobile Forge 的 README 与 `recipes/`，https://github.com/beeware/mobile-forge 。README 已核对；26 个配方目录为实测。
- [L11] Pyodide，pyodide-recipes 仓库的 `packages/`，https://github.com/pyodide/pyodide-recipes 。实测：332 个包目录。
- [L12] The Go Authors，Go 源码（标签 go1.27.4）的 `src/runtime`、`src/syscall`、`src/os`、`src/net`、`src/internal/poll`、`src/internal/syscall/unix`，https://github.com/golang/go 。实测：按文件名里的系统名统计文件数与字节数。
- [L15] The Go Authors，Go 1.25 Release Notes（Container-aware GOMAXPROCS），2025，https://go.dev/doc/go1.25 。已核对。
- [L17] Lean FRO，The Lean Language Reference：Elaboration and Compilation，https://lean-lang.org/doc/reference/latest/Elaboration-and-Compilation/ 。已核对。
- [L18] Lean FRO，The Lean Language Reference：Lake，https://lean-lang.org/doc/reference/latest/Build-Tools-and-Distribution/Lake/ 。部分核对：页面约 31 万字符，读到前 20 万（核对时补读第二段）。
- [L19] leanprover/lean4，`src/runtime/libuv.cpp` 与 `src/CMakeLists.txt`（标签 v4.35.0），https://github.com/leanprover/lean4/blob/v4.35.0/src/runtime/libuv.cpp 、https://github.com/leanprover/lean4/blob/v4.35.0/src/CMakeLists.txt 。已核对：`LEAN_EMSCRIPTEN` 一支、Emscripten 构建以外部工程链接 libuv v1.48.0、非 Emscripten 构建 `find_package(LibUV 1.0.0 REQUIRED)` 与 `find_package(OpenSSL 3 REQUIRED …)`、`USE_GMP`（默认开）与 `FORCE_GMP`；构建脚本由核对员补读。运行库其余依赖 libuv 的文件未逐个核对。
- [L22] Lean FRO，The Lean Language Reference：Tasks and Threads，https://lean-lang.org/doc/reference/latest/IO/Tasks-and-Threads/ ，与 Lean 社区聊天存档中关于 `LEAN_NUM_THREADS` 的讨论。参考页与运行库源码 `src/runtime/object.cpp`（v4.35.0，`get_lean_num_threads()`）已核对（核对时由检索摘要升级）；“Lake 没有限制并行作业数的选项”仍只是社区讨论的检索摘要。
- [L24] LLVM Project，libc++ 首页（Platform and Compiler Support），https://libcxx.llvm.org/ 。已核对。
- [L26] LLVM Project，提交“[clang] Add support for SerenityOS (#187941)”，2026-04-14，https://lists.llvm.org/pipermail/all-commits/Week-of-Mon-20260413/296020.html 。已核对。
- [L30] Lua.org，About Lua，https://www.lua.org/about.html 。已核对。
- [L39] Texas Instruments，TI-Nspire Lua Scripting API Reference Guide：`on.save` 与 `var.monitor` 两页，https://education.ti.com/html/webhelp/EG_TINspireLUA/EN/content/libraries/eventhandlinglib/save.htm 等。已核对这两页与 `on.varChange` 一页（核对时补，含否决的返回值）；“系统 3.x 用 Lua 5.1、没有 `io` 与 `os` 库”出自社区维基，检索摘要。
- [L41] The Go Authors，`src/runtime/os_solaris.go` 与 `src/runtime/netpoll_aix.go`，https://github.com/golang/go/tree/master/src/runtime 。已核对（核对时补）：Solaris 经 `sysvicall`/`asmsysvicall6` 调 libc，AIX 的轮询器经 libc 的 `poll` 加非阻塞唤醒管道。
- [L45] LLVM Project，提交“[clang] Add managarm support (#139271)”，2025-06-17，https://llvm.googlesource.com/llvm-project/+/e86740e6003739a41139d94e1643a3207f8fd8f8 。已核对（核对时补）：新增 `clang/lib/Driver/ToolChains/Managarm.cpp` 与 `.h`。
- [L48] 各制品的许可文本：leanprover/lean4、golang/go、libuv/libuv、openssl/openssl 的 GitHub 许可识别（Apache-2.0、BSD-3-Clause、MIT、Apache-2.0）；llvm-project `LICENSE.TXT`；libffi `LICENSE`；GNU MP 手册“Copying”一节 https://gmplib.org/manual/Copying ；Python 文档“History and License” https://docs.python.org/3/license.html ；GCC Runtime Library Exception 3.1 https://www.gnu.org/licenses/gcc-exception-3.1.html 。已核对（核对时补）；GCC 本体的 GPLv3 只核到例外条文。
- [L50] libuv，`CMakeLists.txt` 与 `src/unix/posix-poll.c`、`hurd.c`、`haiku.c`、`qnx.c`（v1.x 分支），https://github.com/libuv/libuv 。已核对构建脚本；行数为核对时实测（362、172、172、178 行）。

**LG05 完整 C++ 运行库**

- [L25] LLVM Project，libc++ Vendor Documentation，https://libcxx.llvm.org/VendorDocumentation.html 。已核对。

**LG06 C++ 上游测试门与第三方源码移植**

- [L23] LLVM Project，Testing libc++，https://libcxx.llvm.org/TestingLibcxx.html 。已核对。

**LG07 Go 原生端口：首个配置与运行时核心**

- [L13] The Go Authors，`src/runtime/os_plan9.go`，https://github.com/golang/go/blob/master/src/runtime/os_plan9.go 。已核对。
- [L14] The Go Authors，Go 1.14 Release Notes，2020，https://go.dev/doc/go1.14 。已核对。
- [L16] The Go Authors，Go 1.16 Release Notes，2021，https://go.dev/doc/go1.16 。已核对。
- [L42] The Go Authors，Go 1.12 Release Notes，2019，https://go.dev/doc/go1.12 。已核对（核对时补）：Darwin 改经 `libSystem` 发系统调用。

**LG08 Go 的网络轮询、cgo、标准库测试门与板上工具链**

- [L43] R. Cox，Perfectly Reproducible, Verified Go Toolchains，2023，https://go.dev/blog/rebuild 。已核对（核对时补）：Go 1.21 起工具链以关闭 cgo 的方式构建。

**LG09 原生 CPython 的构建与标准库分区**

- [L8] T. Wouters 等，PEP 779 – Criteria for supported status for free-threaded Python，https://peps.python.org/pep-0779/ 。已核对。

**LG10 CPython 的导入授权、worker 剖面与会话**

- [L40] Wikipedia，NumWorks（考试模式可停用 Python 脚本），https://en.wikipedia.org/wiki/NumWorks 。检索摘要。

**LG11 venv、pip、包来源与轮子标签**

- [L7] Python Packaging Authority，pip 文档：Secure installs，https://pip.pypa.io/en/stable/topics/secure-installs/ 。已核对。
- [L47] Python Packaging Authority，Externally Managed Environments（规范，源于 PEP 668），https://packaging.python.org/en/latest/specifications/externally-managed-environments/ 。已核对（核对时补）。

**LG12 原生扩展的构建与生态样例包**

- [L6] N. Smith、T. Kluyver，PEP 517 – A build-system independent format for source trees，https://peps.python.org/pep-0517/ 。已核对。

**LG15 证明三门与证明进程的分权**

- [L44] Lean FRO，Lean v4.29.0 release notes（Lean 参考手册的发布说明页），https://lean-lang.org/doc/reference/latest/releases/v4.29.0/ 。已核对（核对时补，读的是 4.36.0-rc2 版手册里的同一页）。

**LG18 设备本机 C/C++ 工具链**

- [L27] LLVM Project，提交“[llvm] Add managarm support (#138854)”，2025-05-09，https://llvm.googlesource.com/llvm-project/+/7c7ea1e0eb9fcaf39aefa05cb88f85b771afae25 。已核对。
- [L28] LLVM Discourse，RFC: New proposed Managarm support for LLVM and Clang，https://discourse.llvm.org/t/rfc-new-proposed-managarm-support-for-llvm-and-clang-87845/85884 。检索摘要。
- [L49] LLVM Project Blog，“LLVM Fortran Levels Up: Goodbye flang-new, Hello flang!”，2025-03-11，https://blog.llvm.org/posts/2025-03-11-flang-new/ 。已核对（核对时补）。

**LG19 构建工具闭包与其他语言的本机工具链**

- [L29] The Rust Project，Platform Support，https://doc.rust-lang.org/nightly/rustc/platform-support.html 。已核对。

**LG20 小组件脚本语言与解释器**

- [L31] Luau，Sandboxing，https://luau.org/sandbox 。已核对。
- [L32] F. Bellard，QuickJS Javascript Engine 文档，https://bellard.org/quickjs/quickjs.html 。已核对。

**LG21 运行时生成代码：JIT、libffi 闭包与执行权的使用**

- [L20] B. Bucher 等，PEP 744 – JIT Compilation，https://peps.python.org/pep-0744/ 。已核对。
- [L33] Fuchsia，`zx_vmo_replace_as_executable`，https://fuchsia.dev/reference/syscalls/vmo_replace_as_executable 。已核对。
- [L34] Apple，Porting just-in-time compilers to Apple silicon，https://developer.apple.com/documentation/apple-silicon/porting-just-in-time-compilers-to-apple-silicon （正文经同一地址加 `.md` 取得）。部分核对（核对时补读正文）：`MAP_JIT`、`allow-jit` 授权、回调白名单与按线程切换、指令缓存失效都读到了；iOS 上第三方应用能否 JIT，这一页没有写。
- [L35] libffi，README 的发布记录与 `src/tramp.c`，https://github.com/libffi/libffi 。已核对（核对时补读源码）：静态跳板各版本的条目；Linux 上经 `/proc/<pid>/maps` 找到自己的文件、固定地址映射跳板代码页、参数页紧挨其后，找不到时退到临时文件。

**LG22 调试与剖析支持**

- [L36] Fuchsia，Exception handling（概念文档），https://fuchsia.dev/fuchsia-src/concepts/kernel/exceptions 。已核对。
- [L37] seL4 Foundation，Hardware debugging of userspace threads，https://docs.sel4.systems/projects/sel4-tutorials/debugging-userspace.html 。已核对。
- [L38] Genode Labs，Release notes for the Genode OS Framework 23.08，https://genode.org/documentation/release-notes/23.08 。已核对。
- [L46] seL4 Foundation，“Verified Configurations”。https://docs.sel4.systems/projects/sel4/verified-configurations.html 。本地副本，已核对：已验证配置都不覆盖调试、剖析与打印接口。

**LG24 上游跟进、许可核对与支持范围声明**

- [L21] The Go Authors，Go 1.21 Release Notes，2023，https://go.dev/doc/go1.21 。已核对。
