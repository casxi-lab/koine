# 字节级堆与初始 C 标准库切片验证

日期：2026-10-11（America/Los_Angeles）。system 本地提交 `699608722c34397cbcbf25a81cdce225033c4b1f`，分支 `feat/runtime-foundations`。延续 [授权私有页面](2026-10-11-private-pages.md)，新增 system/M07/T01 的字节级堆与固定 C sysroot，以及 M07/T02 的 C 分配 API 子切片；两项完整任务仍为 IN PROGRESS / QUALIFIED，没有合并、推送或更新 Linear。

## 实现与范围

`crt::brk` 在进程的 Memory grant 内管理四页专用空间，提供字节粒度 old-break 查询、增长和收缩。增长必须完成所有新页面映射后才提交，失败保留原 break 和旧内容，只回收本次新增页面。收缩先提交逻辑范围，再退还完整页面；失效或解除映射失败时仍保留收据与记账，并由后续重试处理，逻辑成功不等于物理释放完成。

实际链接 newlib 4.6.0.20260123 的普通分配器；C shim 用该版本配置头访问 TLS errno，不在 Rust 中复制私有 reent 布局。启用 thread-local reentrancy，关闭 newlib multithreading，应用同样定义 `__SINGLE_THREAD__=1`。当前仅准入每进程一个线程且无异步信号处理，分配器锁不提供线程安全；新增线程之前仍须实现真实锁、每线程 TLS 与析构/回收契约。

真实 C 消费者覆盖 malloc/calloc/realloc/free、对齐分配、空指针与零大小、calloc 溢出、失败扩容后的旧内容、显式 trim 和回收后清零。两进程持有不同的堆内容和 errno，经历主动让出及真实 timer 抢占。memcpy/memmove 在组合链接中由 Rust compiler-builtins 提供，分配入口来自 newlib；不把它们全部归为 newlib 实现。

修正了链接脚本 TLS 结束符号遗漏 `.tbss` 的问题。独立构建检查现在将模板符号、532 字节 TLS 内存范围、对齐、缓冲区大小与 PT_TLS/可写装载段交叉核对；消费者增加 512 字节零初始化 TLS 检查，不能仅靠对齐余量掩盖不足。

## Sysroot 与审计边界

固定源码压缩包 SHA-256 为 `6ff27e3bf022666f43f7802255be680eeff722ac181b1725d21e2e8318604ee3`，使用 Clang 23.1.3、Cortex-A76、静态 local-exec TLS 和明确的单线程配置。固定子进程环境、源码路径映射和 archive 时间戳；输入包含配置、工具、编译器资源头、源文件清单，安装结果包含上游许可证。应用编译记录还绑定 shim、应用对象、实际头文件、库及 Rust target libraries；缓存重新核对安装树，新增或变化文件不能静默命中。

两个独立解压目录和干净构建目录得到逐字节相同的 142 个安装文件。`artifacts/sysroot/newlib-reproduction.json` SHA-256 为 `87533bbdd74ea3e0d66cb2049d92943d656cd1e103f4f9750e802f8226348c18`；libc.a 为 `88f8a64f378ffab3f07a33f841f1e86c5fc859baa793384c82ccf11a0c647ccd`，libm.a 为 `1ac6de63d6d88f8baa6d10111d295ce87315642e2cc84ff45950329bca4f78cb`。libm 目前只建立构建产物，目标数学语义未验。

这是可重建的初始 C 库切片，不是完整 Rust/C/C++/Go sysroot，也不是宿主系统库的 hermetic 闭包。完整接口与上游测试映射、其他库许可/传递配置及 M14/PAL 审计继续开放，E07 不关闭。

## 软件检查与来源绑定

聚合收据 `artifacts/native-libc-validation/20261012T031550.339477Z/summary.json`，SHA-256 `985024dfa69ff37c7b435d8b582d3d703ee470e92caa89c47a552db8c91a1e7b`，completed_checks=PASS，整体 QUALIFIED。相邻 `acceptance.json` 核对 810 个已提交文件的路径与字节完全匹配、提交后工作区干净，SHA-256 `6d8a070a3962b0fe0dccaf895fa88a4435c8dc83077d7da6d2506d5cadb1e4ac`。

- Rust 主机 879 项通过，6 项固件夹具显式忽略；新增七项字节 break 测试覆盖边界、溢出、逐点增长失败、保留旧内容、未完成退还及重试。
- Python 580 项通过；新增 ELF TLS 符号/范围与 sysroot 输入替换、遗漏、额外文件和工具变化的独立负例。
- 格式、主机/内核/17 个 soft-float 服务/硬浮点 CRT lint、300 处本地文档链接与空白检查通过。Python 沿用前一范围已校验的本机逐字节相同 LLVM 工具路径，断言与超时未放宽；身份与重定向调用在 `work/newlib-stage/python-equivalence.json`。
- Rust 静态词法覆盖 113 项，unsafe/汇编/布局覆盖 126 文件、612 处；C/newlib 状态另由初始线程所有权和源码构建清单约束，词法清单不证明 C 或 SMP 安全，parallel_admission=DENIED。
- virt、物理入口 cache-on/cache-off 各三次启动、每次两轮，共 18 轮完整回归通过。最后一次修改仅拆开 raw pointer 创建与解引用以满足 Clippy；逆变换匹配原源码哈希，三个完整可启动 ELF 均与已测试字节相同。`work/newlib-stage/simulation-equivalence.json` 绑定这条关系，保留原测试收据，不把它们改写为最终源码时刻重新运行。
- 限定栈复核 QUALIFIED / 最坏界 NOT_PROVEN。正确缓存开启 Pi 5 ELF 的直接链 55,856/60,352 字节、异常链 6,112/9,936；CRT 入口含分配路径 1,840、main 576、launcher 1,120 字节。未证明任意间接/异常组合的完整最坏界。

## Pi 5 实机

矩阵 `artifacts/pi5-libc-matrix/20261012T031122.838563Z/summary.json`，SHA-256 `b74357faef5ce29a24914fe731c08df06e584bad1378f9bba3a8430ae0779125`：三次网络冷启动、六轮 CRT/newlib 测试全部 PASS。每轮两个 C 消费者均通过，36 次区域创建 = 17 次显式解除映射 + 19 次退出回收；72 次非法页面请求被拒绝，页面峰值十六页，两个 main 都发生真实抢占。页面、域、ASID、进程/线程、能力与 VM 记录恢复基线，并通过新鲜串口挑战和持续 IRQ 检查。

制品 `artifacts/pi5-kernel-boot/20261012T031038Z-29164870`：bundle SHA-256 `322f6759a0c463f5cdb7b8de34f42e65f23c794505d669e9f59bcf813c277ba1`；ELF `b20297729a0a59d579aec173f540fc3e66f4517fcbc493e614db359c063cf2d9`；镜像 `637f27b37d0c082fffc649d99e6f75b969610b615593dd4f0c34f56726be8f47`；build-id `0b89e27f463ee6391235d94d6b891c73b18f51b5`。

首次准备选中了默认旧配置，特性检查在发布和继电器操作之前拒绝，未执行上板启动；原收据 `artifacts/pi5-libc-matrix/20261012T030945.227885Z/summary.json` 保留。随后明确选择 `pi5-storage-cached` 并重新核对 ELF、缓存/驱动特性和栈。三次实际启动均使用上述正确制品。最后 OFF 收据 `artifacts/pi5-relay/20261012T031503Z-7e26773d/summary.json` 为 COMMAND_SENT，无电压反馈。本次没有发送 GPIO、RP1 服务或 SD 请求。

## 后续

M07/T01 继续授权服务 I/O、一般应用入口及完整 SDK/sysroot；M07/T02 继续真实 Rust std、C 数学/格式化/文件、C++ 和 Go 的服务往返。M08 仍按每核所有权/guard/一致性发布 → 固定映射次核 → 跨核调度/预算 → 停止/失效/排空 → Pi 5 四核推进。初始分配器验证不是 E05 分配策略性能对照，实际 CAS/UI 接入前不据此选择优化；E01/E02/E04 的跨核门及 E06 真实交互保持开放。
