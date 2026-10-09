# System：缓存物理入口与代码发布验证

2026-10-09（America/Los_Angeles），`system/M04/T05` 的单 CPU 缓存部分。当前状态以 [System 项目页](../../projects/system.md) 为准；完整 RAM 管理仍须满足 [任务定义](../../../plans/system.md)。本条不扩大 [cache-off 三轮实机验收](2026-10-09-kernel-hardware.md) 的范围。

## 实现与边界

System 提交 `2db2afd9d8638b7f8340c99e2966930bc0be084d`，`feat(arm64): add cached physical-kernel execution checks`。用户已有 `AGENTS.md`、`README.md`、`docs/application-platform.md` 修改保持未提交；本轮没有修改这些文件。

- 增加显式 `cached-physical`，由 `build-pi5-kernel.sh --cached` 和 `build-physical-kernel.sh --cached` 分别构建 Pi 5 / generic virt 候选。默认物理构建仍为 cache-off；缓存候选使用独立目录。
- 共享 WBWA Normal 内存和页表 walk 属性，开启 MMU、D/I cache 与 WXN，MMIO 保持 Device-nGnRnE。继续单 CPU、低 128MiB 管理窗口、物理计时器 CNTP 和有界固定 EL0 负载。
- 物理入口只失效内核私有镜像范围内的旧数据缓存行，再同步本地指令缓存；不沿用默认 virt 冷复位的整组 set/way 操作。前提是固件已将镜像/DTB 写入一致内存、镜像无待保留脏行且无外部写者，不能把入口寄存器检查当作该固件契约的证明。
- 启动时单独拥有一页，连续写入并执行两版跨指令缓存行的机器码，按 data clean → 映射撤销/TLBI → RX → I-cache invalidate/屏障顺序发布。每轮检验 RX 写故障与恢复 RW/NX 后的执行故障，最终零化为 RW/NX；两次执行结果、四个故障和实际控制寄存器一并报告。
- GIC 初始化在 MMU 开启时先核对实际读/写转换、身份 PA 和 Device 属性，之后才访问 MMIO。保留单核所有权、Secure timer 拒绝、无 exclusive/RMW 指令等边界。
- ELF 的绝对符号绑定缓存模式；启动包从已校验 ELF 选择串口协议，缓存目标必须有完整 `CASXI_CACHE` 记录。旧的无符号物理 ELF 保持 cache-off 兼容。已接受的旧启动包重新只读验证 PASS。

完整 RAM 不能仅把 128MiB 常量调大：当前 4KiB 页表容量与固定 EL0 VA 布局需要另行处理块映射、内核直接映射和用户地址分离。先隔离缓存变量做实机验收，再推进全部可用/保留 RAM 的映射与分配测试；`system/M04/T05` 仍为 IN PROGRESS / QUALIFIED。此实现不是应用 JIT API，也不提供 SMP、DMA、一致性域接入、热启动或性能结论。

## 验证结果

软件汇总为 system `artifacts/pi5-cache-validation/20261009T102756.044420Z/summary.json`，SHA256 `ecf40d5e53752a34b18388ae761c880673b2848ecc3134f499a957f5d8543a66`：**软件 PASS，实机 NOT RUN，栈审查 QUALIFIED / worst_case_bound=NOT_PROVEN**。

- 445 项 Rust 主机测试 PASS；4 项显式固件 DTB 夹具保持 ignored。格式、主机 lint、默认目标、Pi 5 和物理 fixture 的 cache-off/cache-on 两组目标 lint，以及独立探针各目标 lint 通过。
- 最终 338 项 Python 测试 PASS，包括缓存寄存器/记录拒绝、ELF 缓存标识篡改、启动包模式伪造、指令审核与已有协议/资源检查。中间完整日志为 339 项，之后删除一个重复的接线断言并对最终制品重跑全部发现；汇总明确保存两者区别。
- 正式回归共 27 次 QEMU 启动：缓存与非缓存物理矩阵各 9 次（各 7 个完整负载正例、2 个拒绝反例），缓存 tty 1 次，默认 cached virt 1 次，有限入口/中断/内存探针 7 次。完整负载正例每次两轮；反例通过表示按预期拒绝，不能记为成功内核启动。
- 模拟采用 Cortex-A76、单 CPU、固定 icount；物理矩阵覆盖 EL1、EL2、Non-secure EL2、不同执行速度、L2/L3 null-page fault 和 Secure PPI 拒绝。没有把模拟换算成实机缓存延迟或吞吐。
- Pi 5 缓存 ELF/flat image、配置、固件锁定和 overlay 组合均通过。共享 GIC 变更后的有限探针重新链接与制品测试通过，不继承旧探针实机结论。

原始收据均位于 `casxi-system`，完整 SHA256 由汇总关联：

| 范围 | 收据 |
| --- | --- |
| 主机/格式/各 lint | `artifacts/pi5-cache-validation/20261009T102054.434778Z/summary.json` |
| 最终 cached Pi 5 / physical / default 构建 | `artifacts/pi5-cache-builds/20261009T102327.499908Z/summary.json` |
| 缓存物理矩阵 | `artifacts/physical-kernel-tests/20261009T102403.912499Z/summary.json` |
| 非缓存物理矩阵 | `artifacts/physical-kernel-tests/20261009T102012.553014Z/summary.json` |
| QEMU 缓存伪终端传输路径 | `artifacts/kernel-serial-tests/20261009T102403.916002Z/summary.json` |
| 默认 cached virt | `artifacts/qemu-ipc/20261009T102403.911123Z-53835/summary.json` |
| 有限入口/中断/内存探针 | `artifacts/boot-entry/20261009T102446.457823Z/summary.json` |
| 独立 Pi 5 探针重建 | `artifacts/pi5-cache-probe-regression/20261009T102630.399397Z/summary.json` |

非缓存回归保留自己的精确 ELF/源码快照；其后的 Rust 调整仅为 cached-only 启动探针内的裸指针 lint 写法，未改变 cache-off 执行路径。最终缓存矩阵的完整源码哈希与提交工作区匹配。

探索失败保留：首次缓存物理模拟在旧 GIC 的 cache-off CPU 条件处拒绝，收据 `artifacts/physical-kernel-tests/20261009T100944.552131Z/`；修正为访问前转换/设备属性核对后通过。两次工具验证中分别发现 host `no_std` 测试误用 `std::Vec` 和裸指针写法触发 Clippy，保留 `artifacts/pi5-cache-validation/20261009T101621.507945Z/`、`20261009T102011.381713Z/`，均已修正，不能将这些旧结果改写为 PASS。

## 候选与限定栈复核

准备的启动包为 `artifacts/pi5-kernel-boot/20261009T102423.987814Z-cached/`，当时尚未写卡或实机启动：

| 身份 | 值 |
| --- | --- |
| build ID | `7e293ae7c1e1146177feb2803f7ec574d77db0d1` |
| ELF SHA256 | `9e19bc130932d2b98f8240a8a685d80b397ff3e2b3b760d85b23e5022263c79f` |
| flat image SHA256 | `e7873d39572d485f23d92582b034fd7d1ef7593a5fdaa68a2d30c814d8fd4bfb` |
| flat image 长度 | 738,440 字节 |
| bundle.json SHA256 | `13730d2da80bd9607e9074ca1ce03576f96b2e6bd6a947ea234991d646eb75f8` |
| 加载范围 | entry `0x80000`，image end `0x152000`，低于 DTB `0x200000` |

精确 ELF 指令审核识别 79,925 条指令、72 处物理计数器读取，`DC IVAC`、`DC CVAU`、`IC IVAU` 各 1 处，无 set/way、exclusive/RMW 或虚拟计数器读取。数量表示解码静态位置，不表示运行次数或性能。

栈复核 `artifacts/pi5-kernel-stack-review/cached-20261009T102423.987814Z/review.json`，SHA256 `99482d0bbfae80380ec73a17113960018379df835a843b63e6ac0dee2dad24b3`。boot 栈仍为 64KiB、domain 内核栈 16KiB、异常帧 304 字节。`kernel_start` 固定预留增加 32 字节至 14,112；新增缓存 helper 为 16/16/32 字节。生成代码仅 `MOV W0,#imm; RET`，不使用栈或数据。四条简单直接链预留和为 49,088 / 53,184 / 6,128 / 9,936 字节；已有间接格式化、递归失败、损坏 SP 和 emergency stack 缺口继续保留，不能把这些和视作全程序最坏界。

下一道门是这一个候选的三次独立 Pi 5 冷启动，每次核对实际缓存控制、代码同步/权限、完整负载、资源回收和新鲜串口回显；通过之前硬件结果保持 NOT RUN。写卡、回读和弹出另行记录。本轮未同步 Linear。

## microSD 更新与回读

用户确认 Pi 5 已断电并将卡插回 Mac。重新读取设备信息后，目标为外置 USB 物理介质 `disk24`（127,865,454,592 字节）及 FAT32 `disk24s1`，卷名 `CASXI`、UUID `ACDBB330-3DC6-3152-A303-1857377E6A07`；未仅凭沿用的磁盘编号写入。卡上原包清单 SHA256 `8c79d706bb24d23ceffe3b15bd9d4c3886084d94630bf203d29413c331df0072` 与全部原 payload 匹配，属于已接受的 cache-off 候选。

安装收据为 system `artifacts/pi5-kernel-install/20261009T103247.958264Z/`。先保存并核对全部原启动文件，仅替换 `casxi-pi5-kernel.img` 和 `bundle.json`，其余 payload 哈希不变；没有格式化、修改分区或擦除其他文件。同步后卸载，再只读挂载逐字节回读 7 个 payload 与清单，共 **8 文件 PASS**。随后安全弹出成功，备份保留在收据目录 `backup/`。

`readback.json` SHA256 `8529a5208d16df522168b6cb0531aa386ce7417a4a4fbd34cf6329d6f3e24438`，记录只读挂载、设备身份、各文件长度/哈希及弹出结果。装卡候选仍为 build ID `7e293ae7c1e1146177feb2803f7ec574d77db0d1`；写卡通过不代表启动通过，实机仍 **NOT RUN**。已请用户装回 Pi 5 并保持断电，待确认后先打开串口采集，再通知上电。

## 首次缓存实机失败与存活复测

用户确认上电后，候选 `7e293ae7c1e1146177feb2803f7ec574d77db0d1` 的首次完整测试为 **FAIL**，没有完成任何完整负载循环。收据为 system `artifacts/pi5-kernel-hardware/20261009T180637Z-39c4dd4b/summary.json`，SHA256 `20505dc8b5117fe503acc0b9b5eb9441c049699ec686e4c618dd280b5c3e9633`。

- 精确身份、Cortex-A76 `0x414fd0b1`、EL2→EL1、FDT/MMU、分配器及物理 IRQ 初始化通过。实际缓存控制为 SCTLR `0x30d81805`、MAIR `0xff00`、TCR `0x200803519`；两次机器码执行、代码同步、四个 W^X/撤销故障和最终 RW/NX 状态通过。这是部分机制的实机观察，不能代替完整缓存内核验收。
- 第一轮 IPC、capability、新鲜回显和 IRQ 进展通过；`quota_regression_1` 的记录在 732 字节处截断，尾部为 `processes_after=1 threa`，未到 1024 字节消息上限。20 秒响应超时后，额外接收 120 秒没有新字节或 halt 标记；不将截断记录中的局部 PASS 接受为完整 quota 结果。
- 原始记录 10,292 字节，SHA256 `e498014e2851ea09d1d47cf9134976c112b929184bc9ea031990915455caf976`。独占串口和 tty 属性恢复均通过。

单独的有界存活复测为 PASS：新鲜回显成功，IRQ 计数由 23,566 增至 23,578，物理计数器由 12,873,782,188 增至 12,880,350,460。收据 `artifacts/pi5-cache-liveness/20261009T181057.589809Z/summary.json`，SHA256 `5f7c5d241c2597dcf151f2787b5a20874010d9cacec6b8e1772c81557c1771bd`；原始数据 SHA256 `aca62be74d2a58b290c736211998666f6afb3b3dce5e37283ac118c7f140e7be`。端口已恢复并关闭。该复测表明采集截断时内核仍可交互，不改变原测试的 FAIL。

源码检查发现 Pi 5 原格式化器对整条消息共用一百万次轮询额度，集成适配器还会忽略格式化失败。缓存开启后 CPU 更快，同样的 115200 波特率等待会消耗更多轮询次数；这与记录未到字节上限却提前截断、后续内核仍存活相符。替换候选仍须实机验证这一修正。

## 串口修正与替换候选

System 提交 `246c19251a16b71dd9de718614c4772db966a059`，`fix(uart): bound diagnostic output by time and per-byte progress`。Pi 5 与 generic virt 的前台输出共用一个不分配缓冲的 writer：每条记录 250 ms、1024 字节（包含 CRLF），每字节一百万次停滞上限；成功字节只恢复自身轮询额度，不重置总截止时间。错误进入静态 `CASXI_UART_FAIL`/`CASXI_HALTED` 输出及 halt；最后输出仍有独立有限次数上限。IRQ、fatal 路径与有限探针保留各自策略。

软件汇总 `artifacts/pi5-uart-validation/20261009T182425.305341Z/summary.json`，SHA256 `70dd1db4c8c6c916c2736554f57564b953693bfc8a1dc75dc63094e04c65cad6`：**软件 PASS、限定栈复核 QUALIFIED、新候选写卡及实机 NOT RUN**。汇总校验所有测试收据、原始日志哈希、源码哈希及冻结启动包身份。

- 453 项 Rust 测试 PASS、4 项 DTB 夹具 ignored；新增 8 项覆盖不同 CPU 轮询速度/相同串口速率的长记录、忙设备、停滞/回绕计时器、固定总截止、CRLF 长度、无效预算及忽略错误的 formatter。338 项 Python 测试 PASS。
- 默认 virt、Pi 5 cache-off/on、physical fixture cache-off/on 五组构建及指令检查、主机/各目标/探针 lint、格式、文档链接和空白检查通过。用户原有三个文档改动保持未提交。
- 25 次 QEMU 启动检查 PASS：cached/uncached 物理矩阵各 9（各含 2 个拒绝反例）、cached tty 1、默认 cached virt 完整负载 1，以及 uncached physical fixture 的 IPC/capability 指令时间 shift 0/3/4/6/8 共 5。完整负载与 IPC/capability 正例均每次两轮。模拟不证明实际 UART 波特时序或缓存性能。

| 范围 | system 收据 |
| --- | --- |
| 五组构建 | `artifacts/pi5-uart-builds/20261009T181756.783501Z/summary.json` |
| 主机/格式/lint/Python | `artifacts/pi5-cache-validation/20261009T181838.026455Z/summary.json` |
| cached / uncached 物理矩阵 | `artifacts/physical-kernel-tests/20261009T181900.931190Z/summary.json` / `20261009T181854.960525Z/summary.json` |
| cached tty | `artifacts/kernel-serial-tests/20261009T181853.499485Z/summary.json` |
| uncached physical IPC/capability 时间矩阵 | `artifacts/script-timing/20261009T181855.749136Z/summary.json` |
| 默认 cached virt 完整负载 | `artifacts/qemu-ipc/20261009T182400.930150Z-15122/summary.json` |
| 精确栈复核 | `artifacts/pi5-kernel-stack-review/uart-20261009T182000Z/review.json` |

新冻结包为 `artifacts/pi5-kernel-boot/20261009T181936Z-7b404069/`：

| 身份 | 值 |
| --- | --- |
| build ID | `9b81595a5b44e3cbcffe582aab0510adfab34ae0` |
| ELF SHA256 | `8d93d4b21efbe16c96f18f3a36588b0aaef9fb7f4008ff57f2ed1ce44c0caedd` |
| flat image SHA256 | `7aa79154000f6b88e88418f489868c72e724abd8a5eff4a3c0349c170fe59fdc` |
| flat image / image end | 738,440 字节 / `0x152000` |
| bundle.json SHA256 | `4a9363fa9be7d9fe0d031ddcbc5b12d209ab0520d1a7c17174d6a0c199e41507` |

栈复核 SHA256 `4a761a2b1dca2ce01bb6649c5f92a035677a0271c983921aef237e5c30be0679`；boot/domain/vector 几何保持 64KiB/16KiB/304 字节。UART print 固定预留由 32 增至 96 字节，writer 的 write_str/write_char/write_fmt 为 16/32/16 字节，轮询内无额外 SP 下降或大缓冲。`kernel_start` 保持 14,112，diagnostic 减至 11,232。四条简单直接链预留和为 49,072 / 53,168 / 6,128 / 9,936；间接格式化、递归失败和损坏 SP 的限制仍在，最坏界 NOT_PROVEN。

此时卡上仍是首次失败的缓存候选；替换包尚未写卡。下一步重新识别返回 Mac 的 microSD，备份/替换/只读回读并弹出，再对新包进行三次独立冷启动。缓存子范围及完整 RAM 仍未验收，不关闭 `system/M04/T05`；本轮未同步 Linear。

## 串口修正候选写卡与回读

用户确认断电后将 microSD 插回 Mac。重新核对 `disk24` / `disk24s1` 为外置 USB 物理介质，容量分别为 127,865,454,592 / 127,864,406,016 字节，FAT32 卷 `CASXI`、UUID `ACDBB330-3DC6-3152-A303-1857377E6A07`。卡上旧清单 SHA256 `13730d2da80bd9607e9074ca1ce03576f96b2e6bd6a947ea234991d646eb75f8` 及全部原 payload 与首次失败候选匹配；新包和软件汇总再次核验通过。

安装收据为 system `artifacts/pi5-kernel-install/20261009T182654.980019Z/`。全部 8 个旧文件已备份并核对，仅替换 `casxi-pi5-kernel.img` 与 `bundle.json`，其余 6 文件保持原内容；没有格式化或修改分区。同步、卸载后只读挂载，逐字节核对 7 个 payload 和清单共 **8 文件 PASS**，随后安全弹出成功，挂载点已消失。

- 新包：`artifacts/pi5-kernel-boot/20261009T181936Z-7b404069/`，build ID `9b81595a5b44e3cbcffe582aab0510adfab34ae0`。
- `copy.json` SHA256：`e3d1d97e27ea4bb1ae67cc719871d2f22f1557325d344d93c09310b43bcf3da0`。
- `readback.json` SHA256：`6bc9ff0167baa5a424e450163042b62e4169e339acc2c2c3e20967fb3b4ff9bc`，包含只读设备信息、各文件长度/哈希与成功弹出结果。

此替换候选实机仍 **NOT RUN**。下一步将卡装回断电的 Pi 5，先打开新串口采集再通知上电；三次独立冷启动门尚未开始。原候选 FAIL 和单独存活 PASS 收据均保留；本轮未同步 Linear。
