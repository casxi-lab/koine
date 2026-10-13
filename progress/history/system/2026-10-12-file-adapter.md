# 授权文件描述符与 RPC 完成状态

日期：2026-10-12（America/Los_Angeles）。system 本地提交 `a52816c09cc56b9f7ea669e880c0cc4d88e0ecc3`，分支 `feat/runtime-foundations`。M07/T01 授权 I/O 的初始文件适配子范围 PASS，完整 T01–T02 保持 IN PROGRESS / QUALIFIED。未合并、推送或修改 Linear。

## 实现范围

共用复制 RPC 客户端区分未执行、结果未知和已收到结果；保留请求身份及失败帧。失联或畸形回复后停止后续调用，不自动重放；结果完成 RELEASE 前不修改调用者输出。既有持久文件、卷及恢复客户端沿用此规则。七项主机测试覆盖每个请求／回复边界的丢失、畸形长度／状态／填充、错误结果、容量和 ID 耗尽。

初始线程文件适配拥有目录授权、私有描述符和每次打开的独立位置，支持只读／读写／原子独占创建、实际短读写、EOF、seek/stat、unlink 与显式 close_all。失败关闭保留引用，连接中断需要监督者处理；不伪造一般路径、追加或打开即截断语义。六项主机测试直接接入真实 RPC Server 与 VFS，包括独立 peer、容量、权限和失败保留。

独立 EL0 消费者通过实际 endpoint grant 与新的文件服务实例往返，完成 20 次调用／两次远端错误，随后正常退出；最后一个服务明确阻塞在 receive 后被停止并排空。联合文件收据 v2 要求 86 次调用、16 次远端拒绝、两次服务替换、五个任务回收，以及恰好一条 abandoned wait；其他 blocked 必须全部 wake，全部贷款归还。它是普通 Rust no_std 文件消费者，还不是 C stdio 或 Rust std 切片。

## 验证与保留失败

- 最终 Rust 918 PASS／6 忽略、Python 609 PASS；主机、相关 EL0 镜像和 Pi 5 固件 lint、格式、330 个本地文档链接与空白检查通过。
- 33 次模拟启动 PASS：缓存文件三次、无缓存与常规文件各一次，缓存 CRT 一次；另有一次完整存储前置回归和 26 次管理更新／保存恢复启动。文件／CRT 启动各两周期；恢复介质为模拟文件，写入范围独立核对。
- 同一 Pi 5 候选四次 TFTP 冷启动 PASS：一次 CRT／两周期，三次文件／流／UART／RP1 GPIO IRQ 联合组。新文件适配共六周期，引用、预算、页面、对象回到基线；未访问实际 microSD，没有新增 Pi 5 SMP、性能或 GUI 结论。
- 静态清单 122 项；unsafe／汇编词法清单 152 文件／747 处，原 parallel_admission=DENIED 范围保持。内核直接栈链最大 60,560 字节、异常链 9,120（向量另计 304）；file-client 2,064、files 1,952、platform 3,200、volume 2,544、recovery 2,880，均在各自 4,096 字节用户栈内。限定栈 QUALIFIED，完整最坏界 NOT_PROVEN。

初次将消费者内联到监督程序导致 64 KiB 代码窗口链接失败，改为独立映像，原窗口限制保持。先后两次模拟停于旧的服务替换次数断言和 blocked=woken 断言；最终协议精确计入新消费者和明确的阻塞退出，未放宽资源回收条件。原始失败及日志哈希保留在聚合中。丢包／畸形 peer 的故障注入仅主机验收，实机对应正常、拒绝及确定性阻塞退出。

## 精确身份

聚合 `artifacts/file-adapter-validation/20261012T104741.041943Z/summary.json`，SHA-256 `16e9e91ba7a1561cd427665a4cd338bf4f8d6997f297107f8f38116f66b6a203`；相邻 `commit-acceptance.json` 绑定 878 个提交文件，SHA-256 `7238fc92e5ffaf5c5ded283f8b614a3b60da66a27d7ffac73a2536fb3c3c6a61`。

实机矩阵 `artifacts/pi5-file-adapter-regression/20261012T104128.959979Z/summary.json`，SHA-256 `bba6b1be8bb0864c2e031e17e8d7579f8cf9f135391fd383dd3cbdcada668c2c`。冻结包 `artifacts/pi5-kernel-boot/20261012T104111Z-c14f2cc5`，bundle SHA-256 `d4e58a694ab313d6cd5095f3522a9e1c9d2ca6fcaad0dec02ec6e33b2781cbf8`；ELF `e4679b0325f19f9c095454677561df9db9b36c76e65618087453948a9ee2d20f`，build-id `d9fab6e98ca6d0f175bbfc079b51927d06dd206c`；镜像 `29767672fc16d9da6014d67a6e30bd6d80fe5ccb0baf46f609773d1f01690ee8`，2,236,424 字节。

最后会话 `artifacts/pi5-local-irq-hardware/20261012T104544Z-0e46793e` 为 PASS；OFF 指令收据 `artifacts/pi5-relay/20261012T104706Z-a2923161`。TFTP 保留上述候选；继电器没有电气状态反馈。

## 后续接口

接下来共享 native CRT／服务控制器的内存授权和启动机制，再接 C errno／stdio、标准流、正常退出与析构。一般入口、独立 SDK、Rust std/C++/Go 目标切片与完整 E07 继续开放；此文件适配不关闭完整标准库、POSIX、SMP 或 E05/E06。
