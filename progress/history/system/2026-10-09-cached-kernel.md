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
