# System：完整内核实机故障与固定负载修正

2026-10-09（America/Los_Angeles），`system/M04/T04`。当前状态以 [System 项目页](../../projects/system.md) 为准；延续 [上板准备](2026-10-09-kernel-preparation.md) 的精确候选。

## 首个候选的实机结果

候选 build ID `34a6367e42192f7f5557b6262cc6c7e0c649ab5d`，源码基线 `c65eb59`，工具基线 `ddf8b41`。Pi 5 8GB、27W 电源、主动散热与 Waveshare FT232RNL 专用三针串口；EEPROM `66f33f7e`、BL31 `v2.6-240-gfc45bc492` 均出现在连续启动日志。

- 内核启动到 `CASXI_READY`：EL2→EL1、实际 FDT、低 128MiB 窗口、cache-off MMU、高 RAM 页、页/堆回收检查与 CNTP/GIC 初始化通过。频率 54MHz，INTID 30，10ms 周期；新鲜 `@` 请求返回正常计数。
- 初次主机解析误要求 5 次保护异常；Pi 5 的高 RAM 撤映射检查另增加一次，实际 6 次才正确。修正解析及合成夹具后，原始启动日志离线回归通过；没有改写原始失败收据。
- 完整负载首个 `:` 请求超过 20 秒。另一次连续冷启动保留超时后接收，得到 `IPC scripts did not complete` panic，位置 `src/user/messaging/controller.rs:8`，即 30,000 次调度上限。用匹配的原始 ELF 对保存 LR 符号化，也指向同一控制器。**该候选完整 EL0 验收 FAILED，通过冷启动数为 0。**
- panic 文本与部分栈帧有效，但输出截断，没有 `CASXI_HALTED`。没有据此声称完整致命诊断通过。关闭端口后的乱码片段不作为固件串口故障结论。
- 初始沙箱开端口失败、两次缺失完整启动的采集分别保存；它们不证明内核失败。各正常打开的会话均恢复 tty 属性。

原始证据全部位于 `casxi-system`：

| 收据 | 范围 |
| --- | --- |
| `artifacts/pi5-kernel-hardware-validation/20261009T084419Z/session.json` | 分类汇总开端口失败、不完整采集、主机解析错误、IPC 超时与诊断；该版本 SHA256 `9ec0a566db8f5bdef4fe0f35e404bc1828be542e8612b8917bc5c6dbb83dd7df` |
| `artifacts/pi5-kernel-hardware/20261009T084419Z-28930fe2/boot-recheck.json` | 原始实机启动日志按 6 次保护异常重验；只覆盖启动 |
| `artifacts/pi5-kernel-hardware/20261009T084638Z-159494fa/summary.json` | 首个 IPC 请求超时，未完成任何完整负载循环 |
| `artifacts/pi5-kernel-ipc-diagnostic/20261009T085423Z/summary.json` | 连续冷启动与延长接收；同目录 `raw.bin`、`symbols.json` 保留 panic 和精确 ELF 定位 |

## 修正与模拟边界

System 提交 `f93d7c6e3c5e3368391a2f668fddf874d7ae16b2`（`fix(test): make EL0 scripts independent of instruction speed`）。只提交本轮实现/测试/英文文档，保留用户 `AGENTS.md`、`README.md`、`docs/application-platform.md` 的修改。

原固定脚本的约 244µs 时间片及固定次数空转存在执行速度依赖。通用 virt 调整 icount 后能复现 IPC 定时覆盖断言失败或同样的调度次数上限；此模拟复现支持定位，但不等于 Pi 5 周期精确模型，也未测量实机切换耗时。

- IPC 的超时等待改为私有门控字：实际超时完成后，控制器在域停止且恢复内核地址空间时清除。绝对截止时间在脚本准备后设置；仍要求两个真实超时 IRQ 和全部原计数/权限/回收约束。
- 权限脚本在实际定时 IRQ 停在忙循环后才释放门控字，保留完整寄存器检查。IPC 采用 100ms 功能测试时间片，仍由额度和更早的 40ms 截止限制；权限脚本采用 1/128 秒时间片。这些是固定诊断配置，不是生产时延目标。
- 四域额度测试以三轮各域进展作为结束条件，移除必须恰好同时观察四域节流的结束门槛；逐次独立额度记账、优先级、轮转、债务和回收检查继续保留。
- 硬件工具在失败后继续只接收最多 120 秒，并受原 300 秒/256KiB 总上限约束。晚到日志不能把失败改成通过；新增主机用例检查尾部保留、无额外发送、错误状态和属性恢复。

没有修改 ABI、调度器额度算法、地址空间保护、缓存策略或 CPU 数量。固定域仍不代表一般应用装载或服务系统。

验证汇总：**443 项 Rust 主机测试 PASS，4 项显式 DTB 夹具保持 ignored；325 项 Python 测试 PASS**。格式、两个物理目标 lint、默认/物理/Pi 5 构建与指令审核通过。五档 icount 的 IPC/权限各两轮共 5 次启动通过；完整物理机制矩阵为 5 次正例与 1 次拒绝反例；另有 cached 完整负载与 POSIX 伪串口各 1 次启动，共 **13 次正式 QEMU 启动通过**。

完整负载正式计时范围为 shift 3/4/6；IPC/权限专项为 0/3/4/6/8。探索中的完整 shift 8 运行在四域按期进展断言失败，保留在 `artifacts/physical-timing-diagnostic/20261009T085947Z/`；没有把专项通过扩展到全负载的任意执行速度。各探索失败、中间修正与最终回归保留各自收据。

正式软件收据：`artifacts/pi5-script-fix-validation/20261009T090633.250837Z/summary.json`，SHA256 `020af635bf832210527771cb1572d7d521e16fe08673b01ef0373e15ec7460a1`；专项计时收据：`artifacts/script-timing/20261009T090510.509437Z/summary.json`。新 ELF 限定栈复核为 **QUALIFIED / worst_case_bound=NOT_PROVEN**：四条简单直接调用链的可见预留和仍为 49,040 / 53,136 / 6,128 / 9,936 字节，不能作为完整上界。收据 `artifacts/pi5-kernel-stack-review/20261009T090820Z/review.json`，SHA256 `5ac4fae3fc81d677ffa61d9443707ec4666c72b840475383a9fcc7450beadd6b`。

## 替换候选与写卡

新包：`artifacts/pi5-kernel-boot/20261009T090726Z-964a5e57/`，build ID `1a3f2a02f74d683cc48fd1ce5ad857e64eb2fd90`；ELF SHA256 `7c8d57f605a494b4a82ef2ae528498a1f65de9cc763f629c81357f0e152bd0e6`，raw SHA256 `409bbea3a89e794826d7b5aae1b24007112c18802477574bb9878392852609f0`，734344 字节。`bundle.json` SHA256 `84a56124dbe19c5487d75974319580a62c2bd6cd3a8cb1de872b84d774044b84`。

用户确认断电并把 microSD 插回 Mac 后，重新识别外接约 128GB `CASXI` 卷、UUID 和已装旧候选的 8 个文件。先逐字节备份全部文件，只替换内容发生变化的完整内核镜像和 `bundle.json`；未格式化、未改分区。卸载后只读重挂，8 文件逐字节/哈希回读通过，再安全弹出。备份与收据：`artifacts/pi5-kernel-install/20261009T091115.000196Z/`。

本记录写卡检查点：新候选实机 **NOT RUN**，等待用户装回断电 Pi 5。需要重新采集该候选三次完整冷启动及两轮固定负载；旧候选的启动通过和原有限探针通过都不能替代这一门。未新增 SMP、完整 RAM/缓存、RP1、用户标准库或真实应用验收；未同步 Linear。

## 替换候选的空地址故障检查

随后对 build ID `1a3f2a02f74d683cc48fd1ce5ad857e64eb2fd90` 进行了新的连续冷启动。启动/内存/IRQ 检查通过；首个 IPC 请求进入服务进程故意空地址读取场景后，触发 `src/user/messaging/controller.rs:136` 的故障状态断言。该行硬编码 QEMU 的 L2 translation fault（FSC=6）。前面的异常类型、FAR=0 和读取方向检查已通过；日志没有打印实际 FSC，因此不把 FSC=7 写成已经观测到的数值。

这次失败越过了先前的调度上限停点，但 **完整 IPC 与整轮负载仍 FAILED，接受冷启动数仍为 0**。同目录的采集收据和原始日志为 `artifacts/pi5-kernel-hardware/20261009T091324Z-bda8e55d/`；raw SHA256 `0c310715406e0bba3736e60d552321e46c7badf10e96b327613d67a8070b981c`。失败后继续只接收 120 秒，新增 363 字节，没有完整 `CASXI_HALTED`；会话正常恢复 tty 属性。截断诊断的限制保留。

System 提交 `a058b2f1c0ee2c495e3566fef82064b135df35f0`（`fix(test): derive null fault status from the owned address space`）统一修正 IPC、join 与 capability 的空地址检查：

- 检查所有域已停止、故障域仍被持有且未回收；暂时安装该域的 root/ASID，执行 `AT S1E0R`，保存 PAR_EL1，然后恢复永久内核 root。
- 核对精确的故障指令、地址、异常类别/方向，以及 stage-1 translation fault；ESR 的 FSC 必须与该域的地址转换结果完全一致。权限错误或成功转换均被拒绝。
- 通用物理计时夹具增加相邻页映射，明确验证 L3 空页故障；默认布局仍要求 L2。额外反例把空页映射为仅 EL1 可访问，必须因故障类别错误而失败。选择器和额外映射只编译进 `physical-kernel-test`，不进入 Pi 5 或默认镜像。

本轮 **325 项 Python 测试、格式、默认/Pi 5 构建、两个物理目标 lint 全部 PASS**。通用物理矩阵 7 次正例（每次两轮完整负载）和 2 次拒绝反例通过；cached 完整负载、伪串口各 1 次启动通过，共 11 次正式 QEMU 启动。此前 443 项 Rust 主机测试/4 项 ignored 的结果仅按未修改库源码复用，没有写成新运行。

软件汇总：`artifacts/pi5-null-fault-validation/20261009T092330.802536Z/summary.json`，SHA256 `06b7b52bf583f794583e2e420776917cb788b2c39929d3d68ec497cea0a6db4e`；物理模拟矩阵：`artifacts/physical-kernel-tests/20261009T092252.166641Z/summary.json`。限定栈复核 `artifacts/pi5-kernel-stack-review/20261009T092419.297667Z/review.json` 为 **QUALIFIED / NOT_PROVEN**，SHA256 `8130dbc438318e502a49222836ab120e96198ec44b8e5d191fb81b9fbace1308`。新辅助函数预留 240 字节，既有函数预留和四条最大简单链之和未改变；未声称最坏情况上界。

第三候选包 `artifacts/pi5-kernel-boot/20261009T092420Z-53e00fd5/`：build ID `f6df7231c3d7a2245bc80f57828701008377bb69`，ELF SHA256 `076b1cccd8848b3b550b9697ca6170d0a5767ed1268934702cac4ea2b387a97c`，raw SHA256 `c637bdb5e02665634ebe1d9bfdcce52c685d6e6fa34ec77081e1c7d6c89699e5`，734344 字节；bundle SHA256 `df79808c989b20e89525e1dee157291df1217415142841ef0118afae436b8838`。此检查点尚未写卡，实机 **NOT RUN**，已请求用户断电后把 microSD 插回 Mac。前两个失败候选及模拟范围分别保留，尚未关闭 `system/M04/T04`。

## 第三候选写卡回读

用户确认 microSD 插回 Mac 后，重新核对外接物理约 128GB `CASXI` 卡的卷 UUID、父磁盘和分区容量。卡上第二候选的全部 8 个文件与冻结包逐字节一致，先保存并回读本地备份，再只更新 `casxi-pi5-kernel.img` 和 `bundle.json`。随后卸载、只读重挂，重新检查卷标识和只读状态，8 个文件的字节及 SHA256 全部一致，最后安全弹出。

安装与备份目录：system `artifacts/pi5-kernel-install/20261009T093201.955816Z/`；`readback.json` 为 PASS、`read_only=true`、`ejected=true`，SHA256 `52adad609799c72d8ab886ac993a8f7ccd868fe5dc1bd688a84a5e038550cbc5`。没有格式化或修改分区。已请求用户将卡装回断电 Pi 5；新候选实机仍 **NOT RUN**，前两个候选的失败保持开放，需按该 build ID 重新完成三次完整冷启动。

## 第三候选的完整负载进展与主机校验修正

对 build ID `f6df7231c3d7a2245bc80f57828701008377bb69` 的连续冷启动采集保存在 `artifacts/pi5-kernel-hardware/20261009T093512Z-d6697efd/`。启动、MMU、分配与 IRQ 校验通过；第一轮 IPC、capability、quota、join、budget、scheduler、context 共七类固定负载均通过共享主机校验，并有 IPC 后的新鲜回显及递增 IRQ。原先的 IPC 调度停点与空页层级断言在这一轮均已越过。

主机随后在 isolation 阶段拒绝 `FAR=0x133000`，原因是解析器仍要求 QEMU 的 `0x40200000..0x48000000` 内核范围。实际地址位于该 Pi 5 候选的内核镜像内；固件已输出完整九个故障、生命周期回收及用户态汇总。但汇总另有 `cache=on` 字面常量，与启动验证的 cache-off 配置矛盾。**该次完整验收保持 FAILED，不接受为一次完整冷启动**：第一轮末尾共享对象查询尚未执行，第二轮未运行。没有观测到 panic；失败后只接收 120 秒没有新增数据，tty 属性正常恢复。

原始日志 13449 字节，SHA256 `0d07b4558e8ffde207ea1558953acbfee9da563afb14a110e6ba0350ae1e08ed`。同目录 `partial-recheck.json` 重新验证启动与七类负载，并保留 cache 字段矛盾为失败，SHA256 `5f0a0bdda7722a969f3fa0b56030f7ba66b215ad59c5ede06cb3cefb3af442c3`；没有改写原始字节或把不完整测试升格为通过。会话汇总 `artifacts/pi5-kernel-hardware-validation/20261009T093512Z/session.json` 的接受轮数为 0。

System 提交 `6748a274fe3d48831dc93690a0c8d0f96607da7a`（`fix(test): validate isolation against the selected target profile`）：

- 共享隔离校验显式接收目标内核地址区间和 cache 预期；Pi 5 使用已校验候选 ELF 的 entry/image_end，cached/uncached virt 各有固定配置。报告保存选择的配置，不能从故障输出自行推断为通过。
- 固件在汇总前读取实际 SCTLR_EL1 的 M/C/I 位并核对 BSP，然后输出正确的缓存模式；没有开启缓存、改变页表或放宽故障/回收检查。
- 新主机用例覆盖 Pi 5 正确地址、镜像边界外地址、两种缓存模式互相误报、非法配置，以及硬件 runner 传递正确配置。再次检查共用负载解析路径中的目标地址/缓存假设。

本轮 **330 项 Python 测试 PASS**；格式、默认/物理/Pi 5 构建和两个物理目标 lint 通过。物理机制矩阵 7 次正例及 2 次拒绝反例、cached 完整负载和伪串口各 1 次启动通过，共 11 次 QEMU 启动，正例每次两轮。软件汇总 `artifacts/pi5-isolation-profile-validation/20261009T094050.440561Z/summary.json`，SHA256 `8a0112071e622f41e458fffc96c92b5b6c2a3de9c7c4f454e6c2a467525ce4de`。主机 Rust 库未改变，443 PASS/4 ignored 按前次收据复用，未冒充重跑。

限定栈复核 `artifacts/pi5-kernel-stack-review/20261009T094142.046151Z/review.json` 为 QUALIFIED / NOT_PROVEN，SHA256 `a6d78bfa3b36ab932714e8d2f91805dbd458910d5ea5c5c257b462b5c9cf9a13`。仅主循环 diagnostic 的可见预留增加 16 字节，四条最大简单直接链之和为 49,056 / 53,152 / 6,128 / 9,936 字节；异常/上下文栈切换不变，没有据此证明最坏情况上界。

第四候选包：`artifacts/pi5-kernel-boot/20261009T094142Z-0383ba8f/`；build ID `8bce5e9b46ff0c72957746c27e1e41b39a1ad53d`，ELF SHA256 `b867446220a58eeb9fdb8c022a00d1785dbc9091f274d4e67b110a3859b56d84`，raw SHA256 `31d34a8c6f69efb2e0d86f26867629c0a7e6a5805b15ea72f9fc48db00933363`，734344 字节，bundle SHA256 `8c79d706bb24d23ceffe3b15bd9d4c3886084d94630bf203d29413c331df0072`。此检查点尚未写卡，实机 NOT RUN，已请求用户断电后将 microSD 插回 Mac；仍需该候选三次完整冷启动，未新增一般应用、完整 RAM/缓存、RP1 或 SMP 验收。

## 第四候选写卡回读

用户确认断电并将卡插回 Mac 后，再次重新识别外接物理卡及同一卷 UUID，核对卡上第三候选的 8 文件，逐字节备份后只替换镜像和 bundle。卸载、只读重挂并核对 8 文件字节/哈希后安全弹出；没有格式化或修改分区。收据和备份为 `artifacts/pi5-kernel-install/20261009T094608.766633Z/`，`readback.json` 为 PASS、只读校验且已弹出，SHA256 `315784e492b957cdad2d09154298de50a3b78e4e552f7eb2b0b2df79823e307b`。已请求用户装回断电 Pi 5，第四候选实机仍 NOT RUN。

## 第四候选三次完整冷启动验收

2026-10-09（America/Los_Angeles），用户将卡装回断电 Pi 5，并在每次采集确认 `PORT_OPEN` 后上电；后两次启动前分别确认断开 USB-C、指示灯熄灭。使用同一冻结包 `20261009T094142Z-0383ba8f` 和 build ID `8bce5e9b46ff0c72957746c27e1e41b39a1ad53d`，没有在三轮之间改写镜像。串口为 Waveshare FT232RNL 专用三针 UART，115200-8N1；硬件配置保持 Pi 5 8GB、27W 电源、主动散热。

执行入口为 system `.venv/bin/python -u tests/pi5_kernel_hardware.py --bundle artifacts/pi5-kernel-boot/20261009T094142Z-0383ba8f --port /dev/cu.usbserial-BG00W06M`。代码与校验工具位于 `6748a274fe3d48831dc93690a0c8d0f96607da7a`；用户对 `AGENTS.md`、`README.md`、`docs/application-platform.md` 的未提交修改继续保留，没有修改运行实现。

**三次独立冷启动均 PASS，每次两轮完整固定负载，共六轮。**

- 启动身份、Cortex-A76 MIDR `0x414fd0b1`、EL2→EL1、实际 FDT、cache-off MMU、六项保护异常、高 RAM 页、页/堆分配及回收检查通过。物理计时频率 54MHz、INTID 30，负载前后 IRQ 继续推进。
- 每轮 IPC、capability、quota、join、budget、scheduler、context、isolation 和共享对象终检均通过共享主机验证。隔离检查每轮包含九个故意故障；内核读写故障地址按候选 ELF 区间核对，实际缓存控制位和 `cache=off` 报告一致。
- 六个随机回显挑战互不重复。每轮结束后临时域、ASID 和页分配归零，空闲页字节恢复到 `132763648`；只保留一个根进程和一个根线程。每次启动的两轮累计回收 232 个临时进程，跨负载共享对象计数连续且返回同一存活基线。
- 三份报告均到达 `shared_objects_after_cycle_2`，退出状态成功。每次采集均恢复 tty 属性并释放串口，原始字节、发送记录和报告分别保留。六轮功能通过没有转换为时延或吞吐性能结论。

下列目录均在 system `artifacts/pi5-kernel-hardware/`，每份原始日志为 19269 字节：

| 冷启动 | 目录 | raw.bin SHA256 | summary.json SHA256 |
| --- | --- | --- | --- |
| 1 | `20261009T094849Z-b4e6f8c4` | `f8cb7e2bad8a1eb215cf5a85dab55dd293f11db07ffaa30d6223af2e3c8a3a0f` | `30cd5bbb8a862336b33a825bed47c5e66ca496cc28b5e2f55217fee58fa0c751` |
| 2 | `20261009T095321Z-982f7282` | `df5a29fb625c635d6c06efd0a0b69c0da73c13e871975f78090abcaec7ed333b` | `2d0afa596f805c50e45219ab34c553f81dab12f8e95ce1ca2209be3657c1abe9` |
| 3 | `20261009T095527Z-22109f22` | `e328cb259de9d0005d1af0bcade803be3b3724b1199f7800b9baed4d3d3676cf` | `13ef62066b361feba2e95886d5afa20084d89d3b73c9e7699cab952ceea91493` |

会话汇总 `artifacts/pi5-kernel-hardware-validation/20261009T094849Z/session.json` 为 PASS，SHA256 `23e8d8bb61f6cc678ba23e03fc6b4d34620c8fb21f61fc2a47f6261719d05e69`。汇总重新核对冻结包、三份原始日志/报告哈希、共同启动属性、六个独立挑战与每轮回收，不改写单次报告。

`system/M04/T04` 按已定义范围结案为 COMPLETE / PASS：单 CPU、缓存关闭、低 128MiB 管理窗口和固定链接 EL0 负载。限定栈审查继续为 QUALIFIED / worst_case_bound=NOT_PROVEN；成功负载不能证明完整最坏情况栈上界。此前截断的致命诊断仍是限制，完整诊断和 CPU 修订/errata 核对归后续板级任务。

前三个候选的 FAILED 记录原样保留。完整 RAM/缓存、PCIe/RP1、DMA、SMP、一般应用装载、用户标准库、Python/形式化/Lean 和真实 CAS 性能均无新增验收。`system/M04` 与 R01 仍 IN PROGRESS / QUALIFIED，R01 原宿主时钟模式失败没有被本次实机结果解决。下一板级任务为 `system/M04/T05`；本轮没有同步 Linear。
