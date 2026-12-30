---
kind: architecture
projects: [krepi, kalyx, kosmo, kamp, krino]
---

# 用户空间标准库与程序移植

本文落实 [ADR-0007：用户空间标准库与原生应用平台](../decisions/0007-userspace-standard-libraries.md)。Rust `std`、C/C++ 与 Go 标准库，以及完整 POSIX/GNU 扩展、Linux syscall/二进制兼容、通用 shell、动态链接器/共享库/`dlopen` 插件、完整网络/TLS 库和桌面应用框架，均为 Casxi 最终应用平台的必需交付，用于 UI/CAS、Lean 和其他通用应用；桌面应用框架由 kosmo 交付（[ADR-0033](../decisions/0033-kosmo-long-term-plan.md)）。它们属于 [CAP-22](../product/capabilities.md)；提供者组合见 [ADR-0009](../decisions/0009-native-runtime-providers.md)，版本与配置由 system（krepi）的源锁和 target contract 固定，不影响必需属性。最小静态程序闭环可以先完成，不能据此关闭完整平台目标。ADR 保存架构决定与理由，本文维护技术设计与验收契约；实际进度只在 [krepi 0.1 阶段状态](../../progress/projects/krepi-0.1.md) 维护。

## 系统边界

| 层次 | 责任 |
| --- | --- |
| EL1 微内核 | 继续使用 Rust `no_std`；提供地址空间、线程、抢占、capability、IPC、等待与必要 IRQ 机制 |
| EL0 系统服务 | 进程/装载、文件、控制台、设备、时间等服务，按权限与故障边界划域 |
| EL0 标准库与平台适配 | Rust `std`、libc/libm、C++ 标准库及 ABI runtime、Go 标准库/runtime；库函数通过 Casxi SDK/PAL 调用受权 syscall 或服务 IPC |
| EL0 应用 | UI、CAS、其他运行时与移植程序可正常使用已支持的标准库 API；具体服务仍通过 SDK 接入 |

原生 Casxi ABI 与 Linux 兼容 ABI 分开识别、路由和验证。兼容环境需提供程序预期的进程、文件、身份及网络命名空间，并映射到受授权的系统资源；未修改的 Linux 程序无需自行调用 Casxi SDK。Linux syscall 入口所需机制由内核提供，兼容语义、通用装载、网络栈和框架适配优先在 EL0 实现；这项兼容目标保留自研微内核方向，不改为运行 Linux 内核。

标准库通常链接进各进程，不为每种语言单独建立一个“标准库服务”。例如 `std::fs`、C `fopen` 与 C++ 文件流最终使用同一文件服务的授权语义；EL1 不需要为这些库函数逐一增加 syscall。文件描述符只是进程内适配表，不能成为可伪造的 capability 或隐式全局文件权限。

CAS 库 `kalyx` 按普通 Rust 库与用户态程序开发，数学核心和服务均正常使用 `std`，不要求 `no_std`，也不以 `no_std` 兼容筛选依赖。主机开发和数学验收可独立推进，Casxi 用户态运行通过本平台标准库与适配层接入。UI 程序和服务编排同样可以使用 `std`；最早启动、尚无完整服务依赖的 root/运行库 bootstrap 仍可使用 `no_std`。

## 四种语言标准库的交付内容

| 交付 | 必需内容 | 实现方向与选型边界 |
| --- | --- | --- |
| Rust | 真正的 Rust `std` 平台移植；集合/字符串、标准 I/O、文件、时间、线程/同步、TLS、进程启动参数及退出；支持范围有测试 | 为 Casxi 用户态定义独立 target、启动/链接契约、系统后端与配套 sysroot；可按接口复用 libc，但不要求所有 Rust 操作都经 libc |
| C | libc/libm、头文件、CRT 启停、分配、字符串/格式化、标准流/文件、数学/浮点环境、错误状态与声明的线程设施 | 初始配置使用 newlib；完整原生配置选择 glibc Casxi OS/sysdeps/NPTL/rtld 移植，Linux 兼容配置独立验收，少量同名函数不构成完整支持 |
| C++ | 容器、算法、字符串、智能指针，以及标准 I/O/文件系统、时间、线程/同步；构造/析构、new/delete、TLS、异常与 RTTI 所需的 ABI runtime | 完整原生组合为 LLVM libc++、libc++abi 与 libunwind；配置、符号提供者、TLS／展开域及许可依赖须完整审计 |
| Go | 完整 Go 标准库与匹配的 gc 编译器/runtime；goroutine/channel/select、GC/栈增长、panic/defer/recover、同步/原子、文件/时间/进程、网络/DNS/crypto/TLS、反射及 cgo 边界 | 原生 GOOS/arm64 后端与 Linux/arm64 兼容路径分列；不能以 TinyGo、纯 Go 子集、禁用 cgo 或仅可链接的 Linux ELF 关闭最终目标 |

采用成熟上游库并维护小范围平台适配；不计划从头重写四种语言的标准库。语言标准版本、Rust 编译器版本、locale/宽字符/时区、浮点和异常模式必须随支持矩阵明确。阶段性裁剪允许先交付可用切片，但裁剪项仍是公开的缺口；`core`/`alloc`、单线程 C++ STL、TinyGo 或 hello-world 都不能代替最终目标。

Rust 官方的 `aarch64-unknown-none*` 只提供 `core`/`alloc`，当前内核目标不能直接变成应用 `std` 目标。[官方目标说明](https://doc.rust-lang.org/rustc/platform-support/aarch64-unknown-none.html)。自定义 target 还需要平台库适配和构建支持；`-Z build-std` 负责重建库，不能自动实现缺少的 OS 语义，并且当前属于 nightly 功能。[新 target 指南](https://rustc-dev-guide.rust-lang.org/building/new-target.html)、[Cargo build-std](https://doc.rust-lang.org/cargo/reference/unstable.html#build-std)。

newlib 提供 OS 接口和可重入适配点，可作为初期 libc 候选；多线程仍需真实的锁与每线程状态。[newlib 系统接口与可重入说明](https://sourceware.org/newlib/libc.html#Syscalls)。musl 建立在 Linux syscall 层上，因此若采用 musl，需承担 Linux 语义适配或维护相应移植，不能直接把现成 `linux-musl` 程序当作 Casxi 程序。[musl 支持平台](https://wiki.musl-libc.org/supported-platforms)。

libc++ 的 ABI 库、异常、RTTI、文件系统及线程后端需要成套配置和验证，不能只复制头文件。[libc++ 移植配置](https://libcxx.llvm.org/VendorDocumentation.html)、[线程适配接口](https://libcxx.llvm.org/DesignDocs/ThreadingSupportAPI.html)。提供者设计见 ADR-0009，实际配置、传递依赖及移植仍须单独验证。

## Casxi 需要的基础库清单

以下按 Casxi 应用需要的能力记录，不照搬 Linux 的软件包或共享库文件名。“必需”表示最终交付责任，实施按原 system/M07、原 system/M10–M14 分期；已选运行时提供者遵循 ADR-0009，其他上游实现按依赖审计固定。

### 必需的平台基础

本表“归属与验收落点”一列的 system/… 编号是归档编号，只说明来源，system 由 krepi 承担。
| 部分 | Casxi 交付范围 | 归属与验收落点 |
| --- | --- | --- |
| Rust/C/C++/Go 标准库 | 前节定义的 Rust `std`、libc/libm、C++ 标准库及 Go 标准库/runtime；数学函数及浮点行为纳入 C/C++ 测试 | system 适配，system/M07/T02–T04、system/M07/T06–T14；`libm` 是基础数值函数，不能替代自研 CAS 的精确数与符号语义 |
| 编译器辅助运行库 | 所选 Rust/C/C++ 工具链实际生成代码所需的 builtins；C/C++ 侧评估匹配的 compiler-rt 或 GCC runtime，不要求同时引入两套 | system/M07/T05 清单登记初始 sysroot 的辅助运行库，system/M07/T01–T02 交叉链接并实际执行，覆盖相关整数/浮点辅助运算 |
| 原子操作后端 | 优先使用目标支持且语义正确的原子指令；若编译器生成辅助调用，提供配套 compiler-rt、libatomic 或经验证的等效实现 | system，system/M07/T07（原子后端在其 D1 冻结；上游套件汇总于 system/M07/T03）；核对类型宽度、对齐、内存序、锁自由声明与多线程/跨核行为，不能用空锁补符号 |
| C++ ABI 与栈展开 | 与 C++ 标准库配套的 ABI/异常运行时，例如 libc++abi 配合所选 unwinder，或 GCC 对应组合 | system，system/M07/T09（汇总于 system/M07/T03）；验证异常传播、析构、RTTI、TLS 及 FFI 边界，不按库名强制重复引入不同实现 |
| CRT 与程序启停 | 入口、参数/环境、初始化/构造、TLS、正常退出/析构及异常退出；明确启动对象和链接布局 | system，system/M07/T01、system/M07/T07–T08；真实 EL0 程序启动/退出、线程局部状态与资源回收 |
| 公共 OS 接口与兼容适配 | 四种语言共用授权文件/标准流、内存、线程/同步、时间和随机来源；初期提供 POSIX 样式 API 子集，最终补齐下述完整兼容目标，底层仍使用 Casxi capability/IPC | 内核机制与 EL0 服务 + system/M07/T02–T03、system/M07/T06–T09、system/M10；实际 I/O、错误码、短读写、超时、可靠等待和拒绝越权，不为每种语言复制一套服务语义 |
| 静态装载与 SDK/sysroot | 受限静态 ELF 装载、SDK、头文件、启动对象、库、链接配置及固定编译器/补丁版本；区分开发机工具与目标产物 | system，system/M07/T05、system/M07/T01、system/M07/T04；按固定版本从源码构建、装载运行并追溯产物，动态链接不作为初期前置条件 |

compiler runtime、原子库、C++ ABI 库与 unwinder 的组合需匹配实际工具链；这些层的职责和可选实现见 [Clang 工具链说明](https://clang.llvm.org/docs/Toolchain.html)。库的功能边界也不等于文件拆分：glibc 同时提供 ISO C、POSIX 和 GNU 扩展，且从 2.34 起将原 libpthread、libdl 等功能并入 libc。Casxi 记录线程或动态装载的 API/行为需求，不把这些历史名字逐个变成独立库交付项。[glibc 接口范围](https://sourceware.org/glibc/manual/latest/html_node/Introduction.html)、[glibc 2.34 合并说明](https://sourceware.org/pipermail/libc-announce/2021/000032.html)。

### 随应用需求选择的库

本表“责任”一列的 system 由 krepi 承担。
| 能力或依赖 | 触发条件与边界 | 责任 |
| --- | --- | --- |
| Python 基础模块与证明工具运行库 | Python 和本地形式化链路仍必需；随选定引擎固定真实导入、I/O、数学和运行需求。主机 CPython 标准库清单不自动变成设备模块承诺 | 引擎组件负责移植与模块测试，system 提供 PAL 和联合验收；按 PY、PF-C/PF-R/PF-K 验收 |
| 大整数、高精度和线性代数库 | 从实际 CAS 算法需求、精度与资源基线选型；GMP 等仅是可评估例子，也可采用 Rust 生态或组件自身实现 | cas/数值组件；保持普通 Rust `std` 开发，核对数学正确性、FFI 分配/释放和取消边界 |
| 字体、文字与图像处理库 | 根据 UI 的字体渲染、排版和图像格式选择；FreeType 是候选例子，不提前绑定具体 UI 栈 | ui 负责布局、渲染和库集成，显示服务器在 kosmo；system 提供资源（只读系统映像中的字体文件等）与设备服务；按实际字体/字符/格式和内存预算验收 |
| 压缩、序列化及数据存储库 | 由文档、资源包、导入格式或持久化方案产生需求后选型；不因 Linux 常见就全部引入 | 消费组件定义格式/版本，system 协调文件和持久化语义；覆盖损坏输入、大小上限、往返与恢复 |

这些库属于组件依赖，不能统一标成“系统标准库”。实际产品所需的数学、文字呈现和文档功能仍需交付，待选的是实现方式；引入某个库不自动意味着其全部 API 成为平台承诺。实例来源：[GMP](https://gmplib.org/)、[FreeType](https://freetype.org/)；完整 [CPython 标准库](https://docs.python.org/3/library/) 与生态属于 CAP-13 的必需目标，按 [运行时契约](runtime-integration.md) 审计平台适用性及扩展依赖，不能以 MicroPython 模块子集替代。

### 最终必需的兼容与桌面环境

以下能力全部进入最终交付，不作为原 system/M07/T01–T02 最小闭环的前置条件；下表“工作包与归属”一列的 system/… 编号是归档编号，只说明来源，system 由 krepi 承担。实际应用决定实现顺序和测试负载，不能成为取消这些能力的条件；静态链接或裁剪引擎配置只满足相应阶段，不能代替动态链接、Linux 二进制兼容或完整环境的验收。

| 必需能力 | 交付与验收要求 | 工作包与归属 |
| --- | --- | --- |
| 完整 POSIX 与 GNU 扩展 | 固定 POSIX 版本/选项组及 GNU 扩展清单，完整追踪接口和语义；覆盖文件/链接/权限、进程创建与执行/等待、信号、线程/同步、终端/PTY、locale/时间及网络接口。运行标准/上游测试，未实现项保留缺口，不能仅以若干应用可运行为“完整” | 基线选型见 [ADR-0034](../decisions/0034-krepi-process-posix-linux-baseline.md) 决策 8–12，冻结清单见 `krepi/0.1/F01/T07`（[清单](../../progress/data/krepi-0.1/f01-t07-baseline-checklist.tsv)），实现按清单 `scope_entry` 列归 krepi 0.7「原生 POSIX/GNU」「glibc 与动态装载」「网络与 TLS」与 0.8「终端、shell 与本机工具链」（原 system/M10）；krepi 的 libc/PAL 与进程、文件、终端服务 |
| Linux syscall 与二进制兼容 | 以 Pi 5 对应 AArch64 Linux 用户态 ABI 为首个目标，固定 Linux UAPI、ELF/装载器、libc/符号版本及依赖基线；真实实现 syscall 编号、参数布局、返回/错误、进程/线程/信号、内存映射、文件、futex/事件等待及基线所需系统接口。验收未经 Casxi 重新编译或修改的静态和动态 Linux 程序 | system/M10/T05 清单，system/M10/T02（静态）、system/M10/T07（动态）、system/M10/T08（网络），矩阵汇总见 system/M10/T03；system，应用组件参与真实程序验收 |
| 通用 shell 与基础命令环境 | 可交互且可运行构建脚本，具备管道/重定向、环境与路径、子进程/退出码、信号/作业控制、终端/PTY及配套命令；所选 shell 的 GNU 扩展按基线验收，GUI 外壳不代替命令 shell | system/M10；system 提供进程/终端环境，shell/工具复用上游并固定版本 |
| 动态链接器、共享库与 `dlopen` 插件 | ELF 解释器启动、依赖搜索/符号解析、重定位与符号版本、线程本地存储、构造/析构、`dlopen`/`dlsym`/`dlclose` 和引用寿命；验证缺库/版本冲突、并发与重复装卸、卸载时仍在执行的代码/回调、W^X 和指令缓存同步 | system/M11；system 装载器/运行库，组件验证实际插件；Linux [ld.so](https://man7.org/linux/man-pages/man8/ld.so.8.html) 作行为参考 |
| 完整网络与 TLS 库 | 网络设备/驱动、网络栈、IPv4/IPv6、TCP/UDP/socket、DNS、超时/异步等待，以及 TLS 协议库、密码依赖、熵源、时间和证书信任配置；按固定协议/库版本验证客户端与服务端通信、证书/主机名校验、失败与断连恢复。此处 TLS 指传输层安全，区别于线程本地存储 | system/M12；system/驱动与网络库适配，真实设备联网另验 |
| 桌面应用框架 | kosmo 的桌面应用框架与框架 SDK（控件、布局、文字与字体、渲染、输入与焦点、命令、撤销与剪贴板、无障碍、主题、应用模型，以及模板工程与开发文档），经 kosmo 的显示协议接入窗口/surface、事件循环、剪贴板、文件与系统服务；未修改的 Linux 桌面程序经 kosmo 的 Wayland 兼容服务接入，X11 与 D-Bus 的范围见 [IF-22](interfaces.md#初始接口清单)；Qt、GTK 等成熟工具包不作原生移植目标，其程序经 Linux 兼容以未修改的二进制运行，工具包原生后端只写 SDL3 与 winit；必需的开发能力不待定。实际开发和移植桌面应用，验证多窗口交互、文件往返、后台任务、故障隔离与资源回收 | kosmo 交付框架、SDK、显示协议与兼容服务（版本见 [kosmo 目标全集](../../plans/kosmo-target-scope.md)）；krepi 提供驱动与设备服务、共享缓冲与 IPC、运行时与平台 SDK、兼容所需的 Linux ABI 机制（Linux 用户态组件的打包是 kosmo 的需求，由 krepi 打包并审查许可；负责人已定，2026-11-16，ADR-0052 决策 45），以及 kosmo 端口在设备上的实现，依赖 system/M10–M12 中所需能力；原 system/M13 的框架选型与平台后端由 [ADR-0033](../decisions/0033-kosmo-long-term-plan.md) 改划（修订 ADR-0007 决策 5 的读法） |

标准版本、GNU 扩展、Linux UAPI/glibc 组合、shell/工具与上游测试已由 [ADR-0034](../decisions/0034-krepi-process-posix-linux-baseline.md) 决策 8–12 选型并由 `krepi/0.1/F01/T07` 冻结为 [清单](../../progress/data/krepi-0.1/f01-t07-baseline-checklist.tsv)（原 system/M10/T05），网络协议栈与 TLS 库由原 system/M12/T06 提出比较，由负责人决定；桌面应用框架的路线（在基础 crate 上自建）与第三方工具包、X11、D-Bus 的范围已由 ADR-0033 决定，框架架构与显示协议的设计分别由 kosmo 的框架设计 ADR 与显示栈设计 ADR 决定，显示与输入栈中 krepi 一侧的部分（开发显示路径、驱动的形态、渲染路径的硬件一侧）由 `krepi/0.1/F01/T04` 比较、负责人决定；原 system/M07/T00 只把既有审计记录机械汇总为登记簿，这些兼容行 HANDOFF 到原 system/M10–原 system/M14 的接收任务（TS-12）。版本/架构基线用于使兼容承诺可验证，不能把已确认的完整目标缩成“恰好够一个样例”；未完成项由冻结清单上的具名任务承接，任何范围收缩需重新记录产品决策。

### Lean 与桌面应用的联合验证

Lean/Lake 是明确的兼容目标与依赖审计对象，具体版本/库集待固定，不以“形式化引擎尚未选型”推迟平台规划。Lean 官方列出 AArch64 Linux/glibc 平台；Lake 文档包含本地原生构建、共享库和动态插件目标。因此要验证实际工具链、库及 OS 依赖，CPU 相同或小型 checker 可运行均不足以证明完整支持。[Lean 支持平台](https://lean-lang.org/doc/reference/latest/platforms/)、[Lake 构建与分发](https://lean-lang.org/doc/reference/latest/Build-Tools-and-Distribution/Lake/)。

Lean/Lake 本地构建、运行、证明检查及依赖/插件联合流程统一见 [运行时集成](runtime-integration.md#leanlake-联合场景)。

桌面应用另需使用 kosmo 框架的真实程序验证开发工具链、动态依赖、GUI/文件/网络和生命周期，未修改的 Linux 桌面程序经 kosmo 的兼容服务另行验证；离屏演示或主机预览不能代替设备桌面应用支持。Linux 兼容测试与 Casxi 原生移植分别记录，重新编译成功不算未修改二进制通过。

Go 标准库与配套 runtime 是必需交付；Java 等其他语言运行时仍按后续产品需求决定。各依赖的版本/配置、所需 API 与上游测试在接收实现任务的 D1 冻结（TS-12）；原 system/M07/T00 登记簿只汇总既有记录并逐行处置为 KNOWN、HANDOFF 或 UNKNOWN。库的并行、分配与取消策略同时遵循 [CAS 与系统协同设计](cas-system-codesign.md)。

### Go runtime 与系统边界

Go 的 G/M/P 调度在 EL0 内运行，M 对应的系统线程、内存映射、可靠等待和进程回收仍由 Casxi 提供。`GOMAXPROCS` 只限定 Go 调度并行度，不能替代系统的 Job 累计 CPU/内存额度；GC worker、阻塞调用产生的线程以及 cgo 工作都必须归同一主体，不能复制预算。

依赖审计固定 Go 编译器/runtime/标准库同一版本，记录源代码与本地工具摘要、公开包/API 与上游测试清单；native port 的 GOOS、arm64 汇编入口、TLS/g 寄存器和栈元数据须与编译器匹配。Go 内部 ABI 不等于 AAPCS64；C/Go FFI 经 cgo 桥接，不能把 goroutine 栈指针或 Go 堆指针当作可长期持有的 IPC/DMA 缓冲。

需要实现堆 reserve/commit/decommit、栈增长/复制、栈扫描与写屏障、GC safe point/stop-the-world、异步抢占及 fault/signal 适配、线程 park/unpark、定时器与 netpoll。内核抢占只能让出 CPU，不能假称已经完成 Go 的 GC 安全停止。`debug.SetMemoryLimit` 是 runtime 软限制，不能替代系统配额。正常返回可运行 defer；强制杀进程不保证 defer/finalizer，系统仍须撤权、停线程、排空并回收。

原生运行与未修改 Linux Go 程序分别验收；后者需要真实 mmap、线程/信号、futex、事件轮询、socket 等 Linux 语义，不以设置 `GOOS=linux` 代替。纯 Go 与 cgo 分列，cgo 的回调、外部线程、锁定线程、指针寿命及阻塞退出另测。网络/DNS/TLS 依赖原 system/M12，插件依赖原 system/M11，工具与 shell/进程依赖原 system/M10；这些依赖不缩减完整标准库目标。

先验证交叉构建的 Go 程序，板上 Go 工具链自举另记；上游测试、真实第三方程序、取消/OOM/进程故障后的重复回收，以及 Pi 5 1/2/4 核和满载交互均保留。主机 `GOMAXPROCS=1/4`、回环 TLS 与 Linux 交叉构建只提供参考。参考 [Go runtime 约束](https://go.dev/src/runtime/HACKING.md)、[GC 指南](https://go.dev/doc/gc-guide) 和 [工具链构建](https://go.dev/doc/install/source)。

## 现在需要纳入的系统契约

| 基础 | 对内核机制与 EL0 服务的要求 |
| --- | --- |
| 程序启动与装载 | 首步受限静态 ELF；冻结入口、栈对齐、参数/环境、授权资源、CRT 初始化/退出、代码缓存同步、TLS 模板和支持的重定位。不能沿用固定链接探针作为通用程序装载 |
| 内存与 OOM | 有配额的用户映射/释放与进程内分配器；对齐、零初始化、失败回滚、跨 FFI 分配/释放配对。Rust infallible 分配及 C++ throwing new 的失败策略需声明，不能承诺所有 OOM 都可恢复 |
| 线程、TLS 与同步 | 从每进程单线程扩展到同地址空间多线程；每线程栈、TLS/errno、退出/join、析构及等待/唤醒。原子检查并等待或等效机制必须防丢唤醒；单核也需真实同步语义，线程支持不以 SMP 为前提 |
| 文件与标准流 | 授权目录与进程内描述符表、路径/权限、EOF/短读写/seek、背压、服务死亡与关闭；bundle/tmpfs 先验证语义，持久性另验 |
| 时间与随机 | 单调时钟和超时、挂钟及其不可用状态；标准库内部随机需求也纳入依赖审计，缺熵时按声明策略失败，不能用固定测试种子冒充系统熵源 |
| ABI 与异常 | 用户态 Rust/C/C++ 调用约定及浮点 ABI 一致，独立于内核 softfloat；异常展开只在已支持的用户栈/ABI 边界内进行，不跨 SVC/IPC 或未经设计的 FFI |
| 工具链与 sysroot | 固定编译器/库源码、补丁、头文件、启动对象、链接器、库与构建配置；Rust `std` 与编译器配套，C/C++ ABI runtime 配套；Go 编译器/runtime/标准库同版本并单独审计内部 ABI；宿主工具和目标产物分离 |

最终常用线程/同步、文件/I/O 等能力为必需工作，不能以“暂时没有某个引擎需要”为由长期保留假实现。初期可用 `panic=abort`、静态链接和单线程程序建立切片；C++ 无异常配置必须标为受限配置，不能据此宣称一般 C++ 兼容。强制终止不执行可靠的用户析构，跨进程资源仍由系统服务回收。

## 源码移植与兼容承诺

第一条交付路径是电脑上使用固定 Casxi 工具链交叉编译，再在 Casxi 用户态装载运行。开发者可以使用 Rust `std`、常用 C/C++ 库和 Go 标准库；依赖 `cfg(unix)`、pthread、进程创建、shell、socket 或特定 OS 接口的项目仍需审计和移植。不得仅为让依赖编译而伪装 Linux target。

完整 POSIX/GNU、Linux syscall/二进制兼容、shell、动态链接/插件、网络/TLS 和桌面应用框架全部必需，源码移植是先行路径。原生与 Linux 兼容目标分别构建和测试；Linux ABI 身份必须对应真实兼容实现，不能通过伪装 target 掩盖缺失语义。当前缺失接口应在构建期拒绝或按 API 契约返回明确错误，不返回假成功；错误返回表示能力尚未交付，不能据此关闭最终要求。

板上运行 rustc/Cargo/完整 C/C++ 编译器属于本机开发工具链的另一层交付，不是应用能链接标准库的前置条件。既有形式化本地编译目标保留；若选定证明系统需要本机 C 编译/链接，它仍必须实际完成该链路。

## 验证与交付入口

任务、依赖与关闭条件原统一见 [System 计划](https://github.com/casxi-lab/koine/blob/d30873de8e48f41e4d92d115703fbd4bb5a389e8/archive/plans/archive/system.md)，现见 [krepi 0.1 阶段计划](../../plans/krepi-0.1.md) 与 [krepi 目标全集](../../plans/krepi-target-scope.md)，旧 SL 编号见 [迁移对照](https://github.com/casxi-lab/koine/blob/d30873de8e48f41e4d92d115703fbd4bb5a389e8/archive/plans/id-migration.md)。以下为共同验证规则。

每份结果固定工具链/库版本、配置、源码/制品身份、API 范围与缺口。正例覆盖动态集合、浮点/数学、真实文件往返、多线程/同步；反例覆盖 OOM、越权、失效资源、服务退出和重复装载/终止后资源基线。主机、交叉链接、QEMU 和 Pi 5 分别记录。

标准库常用能力、真实 std UI/CAS 和 Python/形式化必需链路通过后，才能发布覆盖这些能力的稳定 ABI；较窄声明明确范围，QEMU 不覆盖 Pi 5。完整兼容、动态插件、网络/TLS、桌面应用框架各自的兼容矩阵全部通过，才可关闭完整 CAP-22；桌面应用框架的兼容矩阵指 kosmo 显示协议与平台接口的一致性测试在 QEMU 与 Pi 5 上全部通过，并通过冻结清单上的应用场景（含未修改的 Linux 桌面程序）。

## 所有权

平台 target、SDK/PAL、标准库适配补丁、工具链/sysroot 构建和系统联合测试归 krepi；上游源码按固定版本管理，不因此改为自研标准库。CAS 的程序逻辑，以及显示服务器、GUI 框架、桌面环境与应用的程序逻辑和组件测试归各自仓库。保持现有内核单 Cargo package，独立构建用户态 sysroot，不把用户标准库链接进内核，也不为规划预建空仓库。
