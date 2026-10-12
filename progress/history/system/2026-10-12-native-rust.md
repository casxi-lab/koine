# 原生 Rust 标准库初始线程切片

日期：2026-10-12（America/Los_Angeles）。system 本地提交 `1d0ddacf1348b1363ffe28300ac9f4284fc5d491`，分支 `feat/runtime-foundations`。M07/T01–T02 的初始线程 Rust 子范围通过模拟和 Pi 5 验证；完整任务、依赖语义审计及 SMP 仍为 IN PROGRESS / QUALIFIED。未合并、推送或修改 Linear。

## 实现与限制

固定 Rust 1.99.0（`b940084d7eb6a299eb4bfeb8e34901bc051e7ac4`）的真实 std/alloc/core/panic_abort 为 `aarch64-casxi-initial` 单独构建。普通 Rust main 复用 C CRT、授权堆、静态 TLS 和 EL0 文件／流服务；内核仍为 no_std。配置为单初始线程、私有内存、静态链接、local-exec TLS 和 panic abort；不提供并发 Rust 原子／多线程分配器，也不推断 Linux ABI 支持。

真实程序覆盖参数／环境复制、构造函数、静态与惰性 TLS 及析构、Vec/String/BTreeMap、对齐与清零／重分配、实际容量失败后的分配恢复、stdin EOF、文件内容／seek／权限拒绝、显式不支持的 append、128 字节 stderr、单调 Instant 和 yield。直接调用 System 检验分配失败与实际对齐，避免全局分配调用被编译器消除或假定成功。正常返回得到 MSTCF，process::exit 得到 MTCF，C _Exit 无缓冲输出；各自验证资源回收。

平台适配只支持已声明的文件／流／时间切片。线程创建、共享 Rust 内存、挂钟、熵、网络、进程、目录、文件锁、动态装载及完整 POSIX/GNU 仍开放；HashMap 随机种子不伪造。C++、Go 的目标切片和一般应用入口也未由本次通过。

sysroot 收据固定两份源码包、30 个 registry 来源、2,393 项原始库源码输入、23 项精确配置修改、编译器／宿主库／target／配方和 91 个安装文件；离线私有源树构建，消费者只使用安装的库。拒绝修改、缺失／多余文件和安装树符号链接。保留许可证输入不等于逐文件许可审计完成；独立重建与完整语义／传递依赖映射仍开放。

GNU ELF 标记只作为 LLVM 保留段元数据处理：先检查完整段／符号表，拒绝动态依赖、分配重定位、GNU unique/IFUNC 和未定义强符号，再生成原生规范映像；既有权限、入口和 TLS 校验仍有效。链接图要求十个实际 C 服务／分配／退出入口由固定 newlib 对象提供。

## 验证

- 927 Rust PASS／6 忽略、638 Python PASS；格式、主机／Rust 原生／监督者／Pi 5 严格 lint、349 个文档路径及空白检查通过。Python 工具替身仅改变可执行文件位置，逐字节核对 LLVM 身份并保留原断言与超时。
- 最终源码四次 QEMU 启动 PASS：Rust 常规 virt、物理入口缓存开／关各一次，以及缓存 CRT／数学回归一次，均两周期。此前候选重复模拟另存，不并入最终源码计数。
- 同一冻结镜像五次 Pi 5 网络冷启动 PASS：Rust 三次、六周期、18 次实际 Rust 应用；CRT 一次；RP1 GPIO／IRQ／UART／标准流／文件联合组一次。对象、等待、ASID、域及页／堆按各收据恢复，新鲜回显与中断进展通过；没有发送实卡存储请求。
- 130 项静态、166 文件／830 处 unsafe 和汇编绑定通过，parallel_admission 仍 DENIED，词法覆盖不关闭 SMP 同步审计。Pi 5 内核限定直接链最大 60,560 字节，异常 9,120 加 304；Rust 原生 4,016／16,384，C 原生 13,744／16,384，监督者 1,680／4,096。栈 QUALIFIED，完整最坏界 NOT_PROVEN。

保留源配置、链接与严格 lint 的早期失败。一次全局分配失败断言被优化为必然 panic，导致后续文件路径及库符号消失；改用直接 System 分配后，真实失败／恢复及 C 符号提供方均已验证。监督者字节数组长度和安全注释位置修正后重新构建并执行最终模拟及实机矩阵。

## 精确身份

聚合 `artifacts/native-rust-validation/20261012T155540.977195Z/summary.json`，SHA-256 `e4b0b7a76b92352a96d0bccbd4bb2ca6643354c9e1d8557be60d2df384a42e17`；相邻 `commit-acceptance.json` 逐个核对 929 个提交 blob，SHA-256 `2d3c272d318abc33e492104fa13f0114f59d6b3bfbd6d804cdbcefac6a5fd450`。

Rust sysroot `artifacts/sysroot/rust-initial/567c38c31684a4156cfb/manifest.json`；目标链接清单 `artifacts/user-images/rust-std/rust-build.json` 的精确哈希保存在聚合中。

实机矩阵 `artifacts/pi5-rust-std-regression/20261012T153948.456294Z/summary.json`，SHA-256 `9472b8d467fbfcfb2e865e4a4608931315c20203b0cbcd53092ba071f21c5a07`。冻结包 `artifacts/pi5-kernel-boot/20261012T153556Z-e1841c3c`，bundle SHA-256 `81c14258f6ee131658161ce0c9832fa025289fb9015f746edac1b4f93c74d74e`；ELF `e20c58fe99f3bd4dc29fe73dfd803618d564cb8cc92960108a0dd9cd224e697a`，build-id `eefc91967a88e278538e9f199c2bf556cbd51d8b`；镜像 `f36e1b2d325a4d346ab4c18c24908aa20349f76f8fd06dbdd9b2c48144c72064`，2,498,568 字节。

最终 OFF 指令收据 `artifacts/pi5-relay/20261012T155242Z-5ec14806`；继电器无电气状态反馈。TFTP 保留此冻结候选，包创建时的 NOT_RUN 保留，独立实机矩阵给出接受状态。Pi 5 四核、真实 CAS/UI、性能比较及 HDMI 交互均未由本批次验收。

## 继续顺序

继续真实配置／语义／许可审计，一般 SDK 入口，以及 C++ 容器／析构和 Go 运行时切片。SMP 继续 IPC／取消／唤醒竞争、跨核失效确认和排空后回收，再验 Pi 5 四核。E05/E06 在真实 CAS/UI 与显示／输入接入后执行；已确认显示器和键鼠可用，尚未确认接线。
