# 运行时依赖、并发契约与通道测量

日期：2026-10-11（America/Los_Angeles）。按既定实施顺序推进 `system/M07/T00`、`system/M14/T00`、`system/M08/T00`，同时补充 E03/E07 的可执行参考。当前工作状态统一见 [System 项目页](../../projects/system.md)；本记录不把主机样例或契约当作目标标准库、SMP 或完整性能验收。

## 实现边界

system 从 `feat/platform-services@70a042a11a8f069cadd44d5a3f1135c78e53c98e` 建立 `feat/runtime-foundations`，当前本地提交：

- `078de98`：并发所有权契约、109 项 Rust 静态定义清单及漏项/类型变化检查。
- `c2b9340`：真实 Rust/C/C++、Python、Lean/Lake 与 CAS 主机消费者，固定版本与依赖缺口表。
- `14bf64d4a296dd14cc2e7df04f6116169d4dc22c`：通道测量覆盖创建准备到完整回收，加入按独立启动聚合的 A/A 分析器。
- `830df0c5a9eb5d7770566342efcfb974a79d1de1`：UART 挑战保持完整包有界，异常退出提供终止诊断。
- `2b7c0a32fa7f74f82dd0da5a30cfd29a3437dc3e`：QEMU 串口在停止来宾后写日志，保留上限、失败尾部及落盘失败判据。
- `55be56b6e2fc1d34dd6346a574855e89f952b4e5`：计时来源不再隐式改变 TCG 线程模式；标准入口固定单线程，宿主时钟仍不作普遍正确性保证。

实现文档分别位于 system 的 `docs/concurrency-contract.md`、`docs/kernel-state-inventory.json`、`docs/runtime-dependencies.md` 和 `docs/channel-lifecycle.md`。没有建立新 crate、修改 CAS checkout 或引入任意移动的兄弟库依赖。

## E07 真实主机参考

| 消费者 | 固定输入 | 已运行的边界 |
| --- | --- | --- |
| Rust | 1.99.0，commit `b940084d7eb6a299eb4bfeb8e34901bc051e7ac4` | 四线程、条件变量、每线程数据/析构、堆与集合、文件/错误、时间、子进程 |
| C/C++ | LLVM 23.1.3；C17/C++20；Darwin 系统 libc/libc++ | pthread、TLS/errno、数学/文件；C++ 异常展开/析构、RTTI、线程与真实 dlopen 插件 |
| Python | CPython 3.14.8；MicroPython v1.27.0 / `78ff170de9e32c79db6e64d3e33d2bd60002bdcd` | 相同源码的分配/GC、模块、算术、文件与语法拒绝；MicroPython Unix standard 从源码构建，保留线程/socket/SSL/FFI，但未据此宣称完整生态通过 |
| Lean/Lake | 4.34.1 / `5045d0056413266e57c625dcd7c365b10e377c52`；Init/Std/Lake 与固定本地依赖 | Lake 包/模块构建、Lean→C/本机程序、运行、文件、Task 和子进程；真证明及错误证明诊断 |
| CAS | 原样快照 `8eb5d979edc8da4886c938b31cebe5bc9f5201b9` | 四个真实 std worker 各执行 16 个有理式和多项式求导任务，共 64 个；每 worker 独立 Context |

Lean 的 `reference_identity` 输出公理集 `[propext]`，`referenceAnswer_eq` 为 `[]`；检查不含 sorryAx，`0 = 1 by rfl` 必须以指定诊断拒绝。这里没有 mathlib，也没有沿用其他 Lean 工程的编译结论。官方 Darwin arm64 压缩包 SHA-256 为 `65f22a4f047738ec742667b3247e836a86ebf06eabc12655c3dee00637e37866`；来源、构建输入与日志在 system 私有产物中。

最终运行时收据 `artifacts/runtime-audit/20261011T193847.508195Z/summary.json`，SHA-256 `80e166de5f68d3bd031ce1ef08c6d03d3b53bb90d718afdba74832841b169ab9`，45 个命令 PASS。CAS 收据 `artifacts/cas-runtime-audit/20261011T193843.759964Z/summary.json`，SHA-256 `0ac215d6f3f0508bf9966ab0d3571e2f30ad53328a3b24159399b8070acd58d9`。Lean 动态依赖/许可证补充清单 `artifacts/runtime-foundations/lean-runtime-imports/manifest.json`，SHA-256 `7999060a7b29d4366730f06fcd9983542bfb7a857f60998e2dc3be8ae054a4c3`。

这些结果全部属于主机参考。AArch64 对象仅用于识别宽整数、原子和 TLS 的实际编译要求；裸机 Rust target 缺少 std 的负例按预期拒绝，不提供 OS 后端。nm/otool 是静态依赖观察，不能冒充完整 syscall trace。目标 libc、匹配的 libc++/ABI/unwind、GNU/Linux UAPI、shell、网络/TLS、桌面框架的具体版本及完整上游测试映射尚未全部冻结，M07/T00、M14/T00 与完整 E07 保持开放。

保留的失败包括继承 SDKROOT 指向旧 SDK、两次有界 Lake 超时，以及将 Rust LLVM 23 thin-LTO 输入直接交给 Apple LLVM 17 reader 的链接拒绝。最终仅在本次进程明确 SDK 路径，并由同一 Rust LLVM 完成 thin LTO；没有修改全局配置或关闭 FFI 来绕过依赖。

## M08/T00 并发准入契约

明确第一版共享实现采用一个有界内核事务锁，定义锁序、IRQ 禁止取事务锁、锁内禁止执行 EL0/等待/打印/隐式分配，以及需要移出临界区的解析、清零和设备轮询。现存长期独占 `&mut KernelResources` 必须迁入 guard 所有权后才能开放第二个控制器。

分别定义每核栈/异常返回/当前线程/计时器、每线程上下文/TLS、每进程页根/能力空间和共享资源元数据；显式规定唯一执行代次、共享父预算预扣/一次结算、跨核发布、停止与 TLB 确认、设备排空和最后引用回收。未确认 CPU 不允许从回收集合中删掉，也不允许提前返还信用或复用页面。

109 个 Rust 静态定义通过声明清单与漏项检查，最终收据 `artifacts/runtime-foundations/state-inventory-final.json`，SHA-256 `98a93bbf3b0ef116bde7c10dc274d7ab7ebf4948045f24e2aca17062d5ef4bca`。这只是声明级清单和必要防退化检查，不是完整 Rust parser、unsafe/汇编/动态堆访问证明、弱内存验证或已实现的同步原语。次核仍停驻；M08/T00 继续保留迁移审查与实现缺口，SMP 运行 NOT RUN。

## E03 测量定义与软件门

`CASXI_MEASURE` schema 2 新增 `start` 和 `prepared`，分别覆盖创建前及 Frame/端点/通知/能力/队列准备后，再记录发布、投递、唤醒、call/reply、完成与完整撤权清零回收。当前五个场景均为固定 16 字节；copy 场景也保留相同 Frame 授权，因此不是优化后纯 copy 与共享的交叉点实验。

A/A 分析器只接收相同 ELF、schema/频率一致且阶段次序正确的成功运行，按独立启动的均值聚合，拒绝混镜像、重放和旧 schema。启动内的重复样本不冒充独立启动。当前控制器周期 50 ms，生命周期总耗时包含预算/调度等待，不能直接称为 IPC 延迟；还需后续正式 A/B、payload/负载扫描、尾部、冷缓存与设备条件控制。

首版软件最终收据 `artifacts/runtime-foundations-validation/20261011T194845Z/acceptance.json`，SHA-256 `4e88ca762531ba61d805664862be3fb470c895e89e62eb051d4c81c745dc1d69`，绑定 726 个已提交源文件。829 Rust、529 Python、构建/lint、3 次 virt 与 2 次物理入口模拟通过；本轮没有重跑 6 项显式固件夹具。完整恢复矩阵 `artifacts/qemu-recovery/20261011T194234.494635Z/summary.json`，SHA-256 `e8dce858b777e4a1b41a5072b048daf463e891b1f8ee4592ed79ddcbbdef7da8`，26 次恢复启动及两轮既有回归 PASS。

原始总门 `artifacts/runtime-foundations-validation/20261011T193102Z/validation.json` 仍为 FAIL：26 个恢复行为通过后，因主机审计源文件变化，源冻结检查正确拒绝。最终收据显式复用逐字节一致的原生构建/日志，并使用冻结源后的完整恢复重跑，不重写原失败。Pi 5 限定启动直接链 55,872/60,368 字节、异常链 6,112/9,936 加 304 字节入口；栈 QUALIFIED，完整最坏界 NOT_PROVEN。

## 初始实机失败

精确候选 `artifacts/pi5-kernel-boot/20261011T194230Z-0ad01d6e`，build-id `244eb1821699c6acaefd446c6e4807cae6bc88f4`，ELF SHA-256 `9cb07a374cf77315b2ee43d73c50db838c8b99ad55fcadd09554eca1aeae7090`。

- 首次 `artifacts/pi5-channel-baseline-hardware/20261011T194509Z-17650496` 的通道负载通过，但夹具未调用 RP1 准备，外层缺少要求的 fence，整体 FAIL。修正私有负载后先模拟，再重启正式矩阵；该次不计入正式样本。
- `artifacts/pi5-channel-baseline-matrix/20261011T194924Z/matrix.json` 原定六次同镜像冷启动，前四次通过，第五次在正式测量之前的 `uart_service_1` 异常退出而停止。失败会话 `artifacts/pi5-channel-baseline-hardware/20261011T195540Z-312d465c` 保留，结束 OFF 命令已发送。整组为 FAIL，不筛掉失败后把前四次包装为完整验收。

## UART 定位与夹具边界

为保留原有 panic 动态文本省略规则，增加终止路径的 `CASXI_PLATFORM_EXIT` 标量记录；只在 EL0 已停止且不会再恢复的分支接管调试串口，之后仍为失败/停机。诊断候选 `artifacts/pi5-kernel-boot/20261011T201503Z-1e33a034`，build-id `76fdd4cf7289b05386bbaaed14ad8b7213ffe45f`，ELF SHA-256 `af6898c4acf750cfc3bf6892c6fdedda48e9d4700a45ec9acac45289fe91c645`；先完成构建、lint、UART 全链模拟及限定栈检查。

`20261011T201615Z-b24ebe2a` 诊断在主机尚未发送挑战包时，监督者以平台程序第 25 行对应的调用断言退出。`20261011T202024Z-c691da79` 将原始串口数据在有界内存中缓冲后，旧 36 字节挑战在第二次所有者交接再次触发等待失败。两次均保留 FAIL；记录显示等待失败，不足以证明最初第五次失败只有一个根因，也不将 FIFO 溢出写成已捕获的线路错误。

主机挑战改为 24 个十六进制随机字符加 CR，保持 96 位新鲜性；循环/启动/owner 代次继续在严格收据中核对。完整 25 字节请求可在 Pi 5 UART10 的 32 项 FIFO 中等待轮询 owner 恢复，测试范围明确不含无节流流式吞吐。对应主机回归先在旧格式失败，再在新格式通过。主机接收数据在 256 KiB 上限内暂存，关闭串口后写入 Repository 产物；设备的三秒截止未放宽。

外置盘出现明显阻塞，包括本轮一项 ELF 复制在内核 I/O 等待中停留数分钟。首次短包诊断 `20261011T202301Z-94404e71` 因采集进程未在上电前的 20 秒内就绪而 FAIL，未发送 ON。后续只将上电前进程准备上限设为 120 秒，不改变设备等待/错误判据。

`artifacts/pi5-uart-exit-diagnostics/20261011T202544Z-50307031` 在相同诊断镜像下通过连续 20 轮 UART 门：40 次新鲜回显、owner epoch 1 至 60、20 次故障后接管及完整回收，free 均回到 8,582,836,224 字节。该结果是单项诊断，不能替代六次独立完整冷启动的性能基线门。以上均没有发送 SDIO/存储/持久化/恢复命令。

## 最终实机矩阵

`artifacts/pi5-channel-baseline-matrix/20261011T203201Z/matrix.json` 六次独立网络冷启动全部 PASS。A1/A2 按 A1、A2、A2、A1、A1、A2 排列，但标签两侧均为相同 ELF 和负载，没有实现变体；每次保留两轮预热和 RP1 准备后的两轮测量。精确候选沿用 `20261011T201503Z-1e33a034`，不是从旧失败矩阵挑选成功样本拼接。

这组六轮采集的实际 Git HEAD 是 `14bf64d4a296dd14cc2e7df04f6116169d4dc22c`，上述五个 UART 文件当时尚未提交；每个会话逐文件冻结并复核工作树 SHA-256。采集后将完全相同的文件内容提交为 `830df0c5a9eb5d7770566342efcfb974a79d1de1`。审计同时保留观测 HEAD 和干净提交，不把采集时的 HEAD 改写为后来的提交。

最终 TFTP generation 为 `76fdd4cf7289b05386bbaaed14ad8b7213ffe45f-10df87b10197`。结束 OFF 收据 `artifacts/pi5-relay/20261011T204810Z-9f20246e` 的状态是 COMMAND_SENT；这表示专用继电器命令已发送，不表示测量了电压。GPIO 接线保持原样，没有发送 SDIO/存储/持久化/恢复请求；本阶段不重读或改写 M06 留存的测试卡内容。

最终原始记录复核 `artifacts/pi5-channel-baseline-validation/20261011T205136Z/acceptance.json`，SHA-256 `5c91c681497e1d4feb32ddb8c7252af678ab6309ce314509f3ed33fcee06af82`。逐轮重新解析启动身份、UART 新鲜回显、RP1 fence、通道结果和 134 条追踪，核对精确 bundle/源码/原始日志、串口先于 ON、至少十秒断电，以及收尾 OFF。十二轮正式测量合计创建/回收各 132 个对象、60 次预算借用，free 均为 8,582,836,224 字节；另有十二轮预热。五类场景的原始 60 条测量保留，copy/shared 主比较各十二条，独立统计单位为六个启动均值。

描述统计 `artifacts/pi5-channel-baseline-validation/20261011T205136Z/baseline.json`，SHA-256 `5f025b3eba2ff6f229add85adcd3741c701d6a88e799a2fdeb30628eb5a688ce`：copy 生命周期启动均值为 50,181.963 µs（启动间样本标准差 2.321 µs），shared 为 49,997.512 µs（2.188 µs）。54 MHz 是架构计时器频率；这些约 50 ms 的结果包含预算周期等待，不能作为 IPC 延迟或加速比。没有 CPU 频率/温度控制、随机变体比较、p99 或冷缓存验收；功能基线 PASS，性能验收仍为 NOT_EVALUATED。

## 软件复验中的保留失败

`artifacts/runtime-foundations-validation/20261011T201612Z/validation.json` 在 VirtIO 构建的产物复制阶段达到 600 秒外层上限，整体 FAIL；原日志显示编译已结束。对本任务复制进程的一秒采样位于 system `artifacts/runtime-foundations/virtio-copy-sample.txt`，观察到 `fcopyfile` 下的 read/write/lseek；不能由此推断存储硬件故障。续作只复用该次已完成、日志和源哈希一致的十项检查。两次快照间仅 `docs/uart-service.md` 澄清了原生 32 位退出状态，不改变原生构建或测试。

续作 `artifacts/runtime-foundations-validation/20261011T204637Z/validation.json` 的复制、529 项 Python、静态清单和五次固定计时模拟通过，但整体仍为 FAIL。恢复记录 `artifacts/qemu-recovery/20261011T205805.474565Z/summary.json` 前 22 次 PASS，第 23 次在进入恢复负载之前触发 `src/main.rs:185` 的运行时时钟错误停机，未继续剩余三次。动态错误参数未输出，不能把本次精确错误或根因写成已定位。该配置仍使用宿主计时，符合已有 M01 开放问题的范围；没有钳制时钟、放宽单调检查或块 I/O 截止，也不以固定 icount 替代宿主块 I/O 时间契约。

第二次完整复跑 `artifacts/runtime-foundations-validation/20261011T210522Z/validation.json` 及 `artifacts/qemu-recovery/20261011T210618.754211Z/summary.json` 同样保留 FAIL：尚未进入 26 个恢复启动，在先行 icount 回归的 UART 第一轮，以 `CASXI_PLATFORM_EXIT mode=5 task=0 code=0x19` 进入终止诊断。该次是监督者调用断言，不能与上一条运行时时钟停机合并为一个已确定根因。

EL0 QEMU 采集原先每次读取都同步写入/flush 日志，会把卷延迟带入 UART 交互。新测试 `test_log_io_waits_until_guest_exit` 在来宾存活时拒绝日志写入，旧实现按预期失败（`work/deferred-log-negative.log`）。现在在既有 256 KiB 接收验收上限内缓冲，停止来宾后再完整落盘；写入异常、短写和缺失写入仍失败，原始诊断尾部和输出上限检查保留。47 项局部协议测试通过（`work/deferred-log-positive.log`），随后重新执行全量 Python 和全部 QEMU 门；原生 Rust 与精确 Pi 5 ELF 未修改。此修正消除活跃采集中的同步磁盘依赖，不将两个旧故障的唯一根因写成已证明。

`artifacts/runtime-foundations-validation/20261011T211210Z/validation.json` 中 531 项 Python、五次固定计时启动通过。其恢复子运行 `artifacts/qemu-recovery/20261011T211306.023684Z/summary.json` 在第四次宿主计时启动的 `src/user/services/lifecycle.rs:7` 转授结算处失败；具体错误未输出，仍保留 FAIL，不能仅凭停点认定时钟倒退或把结算逻辑记为已修复。

对照仅把宿主计时的 TCG 线程模式固定为 single，保持同一 ELF、宿主时间、块 I/O 截止、串口协议和前置 icount 回归。私有对照脚本及哈希随 `artifacts/qemu-recovery/20261011T211542.742812Z/summary.json` 保存，26 次恢复启动和两轮先行回归全部 PASS。随后把线程模式写入标准 QEMU 入口；`test_clock_choice_does_not_change_tcg_threading` 在旧 host 配置为 `tcg` 时失败，新配置的四项 CPU/profile 测试通过，负例/正例日志分别为 `work/tcg-profile-negative.log` 和 `work/tcg-profile-positive.log`。对照通过只限定这份配置与负载，旧宿主模式的精确根因及一般时钟单调性仍未确认。

## 最终软件检查与续作边界

最终收据 `artifacts/runtime-foundations-validation/20261011T212155Z/acceptance.json`，SHA-256 `4b1d6c5d85da528cfaf3cced2b8a85b0326dc13be14b9bc89f9be30ddc0ffe21`，绑定干净提交 `55be56b6e2fc1d34dd6346a574855e89f952b4e5` 的 726 个源文件。十九项检查均有成功记录；整体结论为 QUALIFIED，保留宿主计时单调性 NOT_QUALIFIED 和限定栈最坏界 NOT_PROVEN。

- 829 Rust、532 Python、格式/lint、用户镜像和五种原生构建通过；六项显式本地固件夹具本批次未重跑。原生输入未变化的十一项记录按源/日志哈希复用；通用采集和 QEMU 入口变化后，全部 Python、五次固定计时启动和完整恢复矩阵重新执行，没有把复用检查称作再次执行。
- 最终生产记录 `artifacts/runtime-foundations-validation/20261011T211850Z/validation.json` 为 PASS。恢复矩阵 `artifacts/qemu-recovery/20261011T211924.686226Z/summary.json`，SHA-256 `17515887a4f04287d449340d76027613ed424686fc36388128d5e28df3629174`：标准入口下 26 次独立恢复启动与两轮先行回归 PASS，宿主块 I/O 仍使用宿主时间、TCG 明确为 single，没有使用私有覆盖脚本或放宽设备截止。
- Pi 5 限定启动直接链 55,872/60,368 字节，异常链 6,112/9,936 加 304 字节入口；virt 分别为 55,808/60,304 和 6,096/9,920。当前 ELF、选定链和边界均重新核对；间接调用、递归和全部中断重叠没有形成完整最坏界证明。
- 六次实机仍绑定 `830df0c` 的原生镜像。其后六个变化文件仅为 QEMU 采集/profile、对应单元测试和文档；最终审计核对所有其他文件、精确 ELF 与板上解析逻辑不变。硬件采集类仍为未修改的 `KernelSerial`，没有把新的主机检查描述为再次上板。
- system 的 272 个本地文档链接通过，记录 `artifacts/runtime-foundations/doc-links-20261011T212157Z.json`。终态两只串口没有打开的占用者；最后由本流程发送的 Pi 5 电源命令仍为上述 OFF，测试卡本批次未访问。

E03 目前交付测量与同镜像先导基线；传输/执行与预算等待分段、正式 A/B/交叉区间、尾部、冷热缓存及热稳态仍开放。E07 是已固定真实主机消费者与部分依赖约束；完整库集/上游测试矩阵、目标 std/Python/Lean 链路及 M08 实际 SMP 均未完成。下一步继续按项目页列出的依赖审计 → CRT/sysroot，以及所有权迁移/同步 → 次核准入顺序推进。所有提交仅在本地，没有合并、推送或同步 Linear。
