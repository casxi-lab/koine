# 原生 CRT、静态 TLS 与 C 程序实机验证

日期：2026-10-11（America/Los_Angeles）。system 本地提交 `23714d02a88f34addc157b4a82b0ad51c917bc68`，分支 `feat/runtime-foundations`。这是 system/M07/T01 的初始线程子范围，完整任务仍为 IN PROGRESS / QUALIFIED；没有合并、推送或更新 Linear。整体实施顺序继续按 [System 计划](../../../plans/archive/system.md#当前推进顺序)，当前状态见 [项目页](../../archive/system.md)。

## 实现范围

独立 EL0 launcher 解析静态 ELF，经现有 Spawner 权限提交标量装载请求。内核按实际 RW 段大小分配并记账，另保留一页 RO/NX 启动快照；完整源范围先做 EL0 Normal-memory 权限检查，再经精确 fault fixup 复制。调用者保持停止，复制失败释放未发布的全部资源，成功后父进程修改原页不会改变子进程参数。通用 ELF/TLS 解析仍在 EL0。

Rust CRT 使用硬浮点 AAPCS64 用户 ABI，初始化 AArch64 variant-I 静态 local-exec TLS，在调用构造函数前设置 TPIDR_EL0；参数重编码到进程私有可写页。真实 freestanding C `main` 使用可写 argv/envp、初始化与零填充 TLS、浮点运算，正常返回后按逆序调用析构函数。两个独立 C 进程具有不同 TLS 值；真实定时抢占和 yield 后继续核对。异常退出跳过用户析构，由内核完成停止和回收。

ELF 打包器保留 TLS 与所属 LOAD 的文件偏移关系，接受合法的较大源段对齐并归一为 4 KiB 运行映射；拒绝越界、重复 TLS、权限错误和不一致模板。原有私有内存布局保持可用，新增可变布局、配额、零化失败和失效失败时保留记账的回归。

编译配方固定 Clang 23.1.3 和 Rust 1.99.0 精确 commit，记录编译器、实际 C 头文件、安装的目标运行库、构建命令与目标制品哈希；复用包前重查输入。为避开外置卷上的工具加载延迟，执行器使用已逐字节核对相同的本机编译器，缓存与产物继续位于 Repository。此记录不等于从源码重建的完整 sysroot。

## 软件与物理验证

最终收据 `artifacts/native-crt-validation/20261012T013235.361712Z/summary.json`，SHA-256 `e565a5654fcc5f60747bf0cf52380913a84f0d8a1c8ce683634570ab7bcd913f`，completed_checks=PASS、整体 QUALIFIED。同目录 `acceptance.json` 核对 786 个已提交文件及路径集合与验证输入一致，SHA-256 `dba4e84b64f2622b8611bc432ade900f69fb8faf9173511be32620def49a5d36`。

- 857 项 Rust 主机测试 PASS，6 项固件夹具显式忽略；573 项 Python 测试、格式、主机/内核/独立服务/硬浮点 CRT lint、本地文档链接和空白检查通过。
- 111 项静态状态和 123 文件/603 处 unsafe、汇编及布局义务通过词法覆盖检查；并行准入仍为 DENIED，不是语义安全证明。
- 最终 QEMU virt、物理入口 cache-on、物理入口 cache-off 各三次新启动、每次两轮 CRT，18 轮全部通过，并包含既有隔离、等待、预算、权限转授、共享与静态装载回归。
- 每轮 CRT 包含五个子进程：两个正常 C 程序、一个畸形启动页、两个真实 RO-write/NX-execute 故障；另有三次复制失败回滚和一次短页拒绝。退出后物理页、域、ASID、对象和能力恢复，随后验证新鲜串口回显及 IRQ 继续推进。
- 限定栈复核为 QUALIFIED，最坏界 NOT_PROVEN。内核直接调用链统计为 55,856/60,352 字节，异常路径为 6,112/9,936 字节；CRT 初始路径为 1,568 字节、launcher 为 1,120 字节，间接构造/析构和 C 入口另作有限目标复核。不能把这些统计当作完整栈证明。

最终 Pi 5 三次网络冷启动、每次两轮 CRT 全部 PASS。矩阵 `artifacts/pi5-crt-matrix/20261012T012818.340334Z/summary.json`，SHA-256 `e31842f892796be3cfaf4becdd6f74867a39a15d295bce5d34c81abc2e494cf8`。六轮定时抢占分别为 120、119、120、119、120、120 次；每轮两个 C main 都被抢占，并有两个同时就绪的子进程。固定时间片为 5,400 个 54 MHz 定时器 tick，即 100 微秒。这是功能覆盖配置，不是吞吐或调度最优参数实验。

制品为 `artifacts/pi5-kernel-boot/20261012T012721Z-4dfb8b6b`：bundle SHA-256 `04765955d365ba91f3e76c6c7708b9bcb987804d738b3cab9aa594624bed11b4`；ELF `f298485a3a845c105b31c5c97b6ef0fafa59ce1377aff746079a1448ee7932a8`；镜像 `1470ab6d2b379367753c96f5aa40f02a9421786006534ea83f52759ebe9b2d93`；build-id `9da8492ee41004b79fa42427cc71ac030472c6d6`。

每次均核对 UART/继电器身份、至少 10 秒断电间隔、PORT_OPEN 后上电、实际 NETWORK/TFTP 镜像链、前后源/制品哈希及串口恢复。最后断电收据为 `artifacts/pi5-relay/20261012T013119Z-7d6b3327/summary.json`、COMMAND_SENT；继电器没有电压反馈。本次没有发送 GPIO、RP1 服务或 SD 请求。

## 保留的失败与边界

首个 Pi 5 候选在最后的组合调度覆盖断言失败，原始记录保留于 `artifacts/pi5-crt-hardware/20261012T011657Z-8183561c`；已先通过该轮的构造/析构计数和资源基线断言。默认 10 ms 时间片没有提供可靠的固定 C 工作量抢占覆盖。最终改为显式 100 微秒时间片，并加强为两个 main 各自发生真实 timer stop，未删除抢占或同伴就绪要求；随后重新构建、模拟和实机验证。失败制品不继承最终通过。

当前仍是一进程一线程的实验性静态入口，由诊断控制器驱动；不是一般应用平台或完整 libc/std。授权堆增长/收缩、errno、atexit、线程内共享地址空间和 TLS 析构、真正可重建 sysroot、服务 I/O 适配和 Rust/C/C++/Go 标准库切片仍须按顺序实现。M07/T00、M14/T00/E07 的完整语义和许可闭包，以及 M08 的实际多核、E01/E02/E04 跨核验证、真实应用后的 E05/E06，均未由本批次关闭。
