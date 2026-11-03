# 授权私有页面与 C 程序堆验证

日期：2026-10-11（America/Los_Angeles）。system 本地提交 `4b3642b2aaea948835c97f62bf5d5b2f5adf0751`，分支 `feat/runtime-foundations`。这是 system/M07/T01 的页面机制子范围；完整任务仍为 IN PROGRESS / QUALIFIED，没有合并、推送或更新 Linear。延续 [原生 CRT](2026-10-11-native-crt.md)，实施顺序仍见 [System 计划](../../../plans/archive/system.md#当前推进顺序)。

## 实现与边界

新增 `vm` 模块，以 Memory 能力绑定实际调用进程、专用 VA 范围、页面额度及控制预留。物理页面继续使用 execution manager 的唯一分配器；每个额外区域保留独立的 process mapping 引用和实际页面记账，不重新登记同一片 RAM。用户只提交标量地址、页数和区域代数，不接触物理地址或 Rust 内部句柄。转授到另一进程的 Memory 能力不能改变原 grant 的归属。

分配先核对当前 CONTROL 权限、范围、重叠、单进程/聚合额度、记录槽和代数，再清零和建立私有 RW/NX 映射。部分映射失败、unmap 失败或失效确认失败会保留页面、VA 区间、额度和所有者引用；未发布给应用的失败区域也有可信重试入口。回收完成所有失效后再次检查分配收据身份，才清零、归还页面并释放引用，旧收据不能清零已复用页面。

原生启动在 x2 提供 Memory 能力，构造函数之前由 CRT 保存；操作 103/104 分别映射/解除映射。当前一进程一线程，专用窗口为 `0x34000000..0x34100000`，每个 C 子进程额度八页，单请求上限十六页。记录与控制预留是 registry 的准入保证，不等于其他域耗尽物理 RAM 后仍能分配。当前后端只接受停止的根表和本核 IRQ 屏蔽；SMP 准入仍禁止。

真实 C 消费者从构造函数开始分配，在两个进程中保持不同内容，逐字节检查新页面和复用页面清零；拒绝无效/衰减权限、错误地址、重叠、额度耗尽及旧代数。正常返回的析构函数访问保留页面；退出后由内核回收剩余区域。另有启动页 RO/NX、堆 NX 和解除映射后的实际访问故障。

这不是 malloc、Rust 全局分配器、POSIX mmap 或 newlib `_sbrk`。接下来仍须实现上游分配器适配、字节粒度 old-break/增长/收缩及 errno/锁契约，再推进从固定源码重建 sysroot 和真实标准库切片。通用应用入口、服务 I/O、进程内多线程、动态 TLS/atexit/unwind 等仍开放。

## 软件检查

聚合收据 `artifacts/native-heap-validation/20261012T021312.544398Z/summary.json`，SHA-256 `4f4bc72cbfbe30620278d27bdcf0ce60e3c73e431bb5d424e9ab56636e686390`，completed_checks=PASS，整体 QUALIFIED。同目录 `acceptance.json` 核对 798 个已提交文件及路径集合与验证输入一致、提交后工作区干净，SHA-256 `cb4ea81855ad4144d60f7a8a02cf3f3477fa32cf6f8c422b168a74ae0ad4d2db`。

- Rust 主机 872 项通过、6 项固件夹具显式忽略；新增 15 项 VM 测试覆盖实际记账、故障注入、权限撤销、控制预留、资源耗尽、同伴存活和迟延回收。
- Python 573 项通过，格式、主机/内核/17 个 soft-float 服务/硬浮点 CRT lint、296 处本地文档链接及空白检查通过。
- 两次默认外置盘 LLVM 路径下的 Python 检查发生工具启动超时，原始日志保留。最终测试仅在创建进程时将 LLVM 可执行路径替换为本机逐字节一致副本；配置解析、断言和超时值均未放宽。可执行文件和自带 LLVM dylib 的前后 SHA、三次重定向调用及 573 项结果绑定在 `work/heap-stage/python-equivalence.json`；不宣称默认外置路径的超时问题已修复。
- 状态词法覆盖 112 项；unsafe/汇编/布局覆盖 125 文件、610 处，parallel_admission=DENIED，不是并发语义证明。
- 最终 virt、物理入口 cache-on、cache-off 各三次 QEMU 启动、每次两轮，合计 18 轮通过，并包含既有静态装载及隔离/生命周期回归。
- 限定栈复核 QUALIFIED / 最坏界 NOT_PROVEN。Pi 5 内核直接链统计仍为 55,856/60,352 字节、异常路径 6,112/9,936；CRT 入口 1,568、C main 144、launcher 1,120 字节。实际 ELF 哈希与复核记录一致，有限间接构造/析构目标单独核对；不是完整栈证明。

## Pi 5 实机

矩阵 `artifacts/pi5-heap-matrix/20261012T020913.354116Z/summary.json`，SHA-256 `09feac8f91c57f97298a98bca92793c4aab5531891a8caa88aed736a91cd59a8`：三次网络冷启动、六轮 CRT/私有页面测试全部 PASS。

每轮七个子进程包含两个正常 C 程序、一个畸形启动页和四个真实权限/失效访问故障。24 次区域创建 = 7 次显式解除映射 + 17 次退出回收，72 次无效页面请求被拒绝；并发保留页面峰值八页，每个 main 都有真实抢占，每轮总计 128 次 timer stop。最终物理页、域、ASID、对象、能力与 VM 记录恢复基线，新鲜串口挑战及 IRQ 持续推进。

制品 `artifacts/pi5-kernel-boot/20261012T020812Z-2cf54ded`：bundle SHA-256 `ce2fa896ad73a13b9e8d1dec0a957318c71c106d82727377ed23a60f0b9bd9db`；ELF `6fa8864cdc876982102dfab4874f8c7482ea83cfa3d274736c71f0f3f91941cf`；镜像 `38500164020f53c24c2a34193f9d08fac179b5bbf84a89c1725df15c0d2647ba`；build-id `88af2a64b4bea84a080016abe29b853e081e4154`。

逐轮核对 UART/继电器身份、至少十秒断电、采集打开后上电、实际 NETWORK/TFTP 制品、源/镜像前后哈希和串口恢复。最后 OFF 收据 `artifacts/pi5-relay/20261012T021219Z-a9dbc3d6/summary.json` 为 COMMAND_SENT，没有电压反馈。本次没有发送 GPIO、RP1 服务或 SD 请求。以上结果只补充 E01/E04 的单核失效与回收证据，不关闭实际 SMP、完整 E03/E07 或真实 CAS/UI 的 E05/E06。
