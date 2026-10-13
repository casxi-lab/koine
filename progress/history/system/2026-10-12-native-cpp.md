# 原生 C++ 标准库初始线程切片

日期：2026-10-12（America/Los_Angeles）。system 本地提交 `563cd3fa1ebebad45c6b8150668b791c3921a0e4`，分支 `feat/runtime-foundations`。M07/T01–T02 的初始线程 C++ 子范围通过模拟、独立 sysroot 重建和 Pi 5 验证；完整任务、依赖语义审计及 SMP 仍为 IN PROGRESS / QUALIFIED。未合并、推送或修改 Linear。

## 实现与限制

固定 LLVM 23.1.3（`0d261d1ca552c95a8f007e061c787ac7132fbcbc`）的真实 libc++/libc++abi 为 `a76-static-initial-thread-cpp` 单独构建，消费者复用共用 CRT、newlib、授权堆及 EL0 文件／流服务。静态链接、单初始线程、私有内存；禁用异常、消费者 RTTI、多线程、文件系统库、区域化、宽字符、random_device、时区和单调时钟库接口。ABI 内部 RTTI 保留，不冒充消费者 RTTI 或完整 C++ 支持。

C++20 程序覆盖参数、标量 TLS、vector、128 项 map/string、unique_ptr、字符串替换、文件 seek／错误、stdin EOF、128 字节 stderr，以及全局／局部静态／自动对象析构、atexit／fini。257 字节／256 对齐的 nothrow 分配、1 MiB OOM 与后续恢复均核对；返回得到 CMDALGF，exit 得到 CMALGF，立即退出无缓冲输出。另运行固定上游 vector initializer_list、map clear、string initializer_list 三个测试。链接图确认 17 个真实 newlib、六个 ABI 和两个 libc++ 提供方；没有用成功空实现代替库行为。

首次模拟因 CRT 内部 16 KiB break 上限触发真实 bad_alloc，保留失败日志及调试器栈。将 CRT 记录容量对齐到既有八页授权上限；原生 Memory grant 和内核配额没有扩大。最终应用峰值六页，三个应用共映射／回收 18 页，OOM 负例继续有效。一般 SDK 入口、C++ TLS 对象析构、展开／异常、多线程和 Go 运行时仍开放。

sysroot 绑定 14,868 个源码输入、1,151 项所用依赖、50 条编译命令和 1,694 个安装文件。独立重新解包／编译后，1,694 文件逐字节一致。首轮重建的库调试路径不同、机器码节相同；固定源码补丁将上游追加的 debug-prefix-map 目标归一化，保留行信息、补丁前后哈希及失败记录，并拒绝非固定源码或重复锚点。该重建不等于跨宿主复现、宿主工具密闭或完整语义／逐文件许可审计。

## 验证

- 927 Rust PASS／6 忽略、648 Python PASS；格式、主机／C++ 原生／监督者／Pi 5 严格 lint、356 个文档路径和空白检查通过。Python 工具位置替换绑定逐字节相同的 LLVM 可执行文件及其宿主库，原断言与超时保持。
- 最终源码四次 QEMU 启动 PASS：C++ 常规 virt、物理入口缓存开／关各一次，以及缓存 CRT 回归一次，均两周期。更早候选模拟独立保留，不加入最终源码计数。
- 同一冻结镜像五次 Pi 5 网络冷启动 PASS：C++ 三次／六周期／18 次实际应用；CRT 一次；RP1 GPIO／IRQ／UART／文件与流联合回归一次。对象、等待、ASID、域和内存按收据恢复，新鲜回显及中断进展通过；没有发送实卡存储请求。
- 131 项静态、166 文件／831 处 unsafe 和汇编绑定通过；parallel_admission 仍 DENIED，词法覆盖不关闭并发审计。Pi 5 内核限定直接链最大 60,560 字节，异常 9,120 加 304；C++ 最大 5,952／16,384，Rust 4,016／16,384，C 标准流 5,504／16,384，监督者 1,760／4,096。栈 QUALIFIED，完整最坏界 NOT_PROVEN。

## 精确身份

聚合 `artifacts/native-cpp-validation/20261012T175629.941109Z/summary.json`，SHA-256 `9bd05bbc968c4a6d45cb5a0bd2dacaf5c840da50b2a3bb6274c1596c21e0467c`；相邻 `commit-acceptance.json` 逐个核对 941 个提交 blob，SHA-256 `d588838e8a5a07643f655de4c9f3e7e84f1b067c318b878dfc5915c1b3ea601b`。

sysroot `artifacts/sysroot/cpp-initial/8b9551662b871ae6924f/manifest.json`；独立重建 `artifacts/cpp-sysroot-reproduction/20261012T173201.359057Z/summary.json`，SHA-256 `7c520164f0b14b49b4da7daa570e5c2d4dbd3be6fc83860de3597f4794713673`。原生链接清单为 `artifacts/user-images/cpp-std/cpp-build.json`，具体输入哈希在聚合中。

实机矩阵 `artifacts/pi5-cpp-std-regression/20261012T174544.978109Z/summary.json`，SHA-256 `dbc76d0d934b551d293ae60237a2e4f79c4a54d8c5ae1e520c427b35d2df3c4b`。冻结包 `artifacts/pi5-kernel-boot/20261012T174434Z-552e05cf`，bundle SHA-256 `d022bc62844c2321684958a3b426aa3b92461fe54fd6ac84179d527f74a882af`；ELF `f0f85293874535e02a5e3f75a82a731c46fa45f1afc17b9303e0824461a400a7`，build-id `8188a5dc9ca4ef92af37bb78389338c0e87b5b1d`；镜像 `7429dc07502196e503a025e5eeb4a735e07d4a498c417eb2e0e139cc23c86ba3`，2,613,256 字节。

最终 OFF 指令收据 `artifacts/pi5-relay/20261012T175528Z-c796c9e3`；继电器无电气状态反馈。TFTP 保留此冻结候选，创建包时的 NOT_RUN 保留，独立实机矩阵提供接受状态。Pi 5 四核、真实 CAS/UI、性能比较和 HDMI 交互不由本批次验收。

## 继续顺序

继续真实配置／语义／许可审计、一般 SDK 入口和 Go 运行时依赖；Go 的 goroutine 切片需要真实线程、等待及内存机制，不能以单线程假实现替代。SMP 继续 IPC／取消／唤醒竞争、跨核失效确认与排空后回收，再验 Pi 5 四核。E05/E06 在真实 CAS/UI 和显示／输入接入后执行；显示器和键鼠已确认可用，尚未确认接线。
