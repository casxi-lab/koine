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
