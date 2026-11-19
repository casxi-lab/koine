# RP1 legacy INTA 与 EL0 中断交接

日期：2026-10-11（America/Los_Angeles）。范围为 `system/M04/T06` 的设备 IRQ 与 `system/M06/T03` 的普通驱动交接；前置轮询子范围见 [网络启动验收](2026-10-11-rp1-netboot.md)。验收门已提前固定在 [System 计划](../../../plans/archive/system.md#systemm06-el0-基础服务与恢复)。三次独立冷启动、每轮两个正常 owner 各四个边沿及第三 owner 已捕获未消费时故障，全部通过后才结案；MSI/MSI-X、DMA 和 SMP 不在此范围。

## 软件候选

`893e22f80d7b4a3e94b20208071840b463fabc21` 实现 GIC SPI 261 配置、RP1 INTA 固定路由、WAIT-only 通知、代次/序列检查和 pending IRQ 故障排空。GPIO 普通配置/源清除/IACK 在 EL0，原生层仅保留权限与停止保护；GPIO27 中断支持范围固定，其他来源拒绝。QEMU 仍不模拟 RP1，只运行通用回归及明确不可用路径。

软件收据 `artifacts/rp1-el0-validation/20261011T093841Z/acceptance.json`，SHA-256 `c8d91c15c2cb4a52f43b1bf623105ea52c5843b7aa70d2e8c308abfc27dbfa07`：602 个提交源文件、758 Rust、5 固件夹具、496 Python、九种构建、五次 QEMU / 十轮 UART、两份 pseudo-TTY 通过；限定栈 QUALIFIED、最坏界 NOT_PROVEN。

第一份硬件包 `artifacts/pi5-kernel-boot/20261011T094647Z-09756938`，build-id `c96d770c1caf14ccafade2c7e3c0ad823cc18321`。完整内核尚未进入就绪状态，在 `src/board/pi5/kernel/memory.rs:120` 添加 INTC 页时失败：设备表容量为 10，完整配置需要 11 个窗口。设备 IRQ 未运行，首轮 FAILED 后自动 OFF，没有执行后两轮。

## 完整映射回归

`1812675e2da9e44ed88fa51521bc774dfa874163` 将可选 Pi 5 映射组合移入纯库入口，五个 profile 使用同一投影逻辑；完整 EL0 配置显式容纳 11 个窗口。主机测试覆盖每个实际窗口、晚期 FDT 错误/容量失败的原子回滚，并对三种固定固件 overlay 全部配置复核。

软件收据 `artifacts/rp1-el0-validation/20261011T095607Z/acceptance.json`，SHA-256 `4739626e83cfd2d75e2fc63e2dc8e96bd87270cdf38f2e4f9e04dfe740a20b4e`：604 个提交源文件、760 Rust、5 固件、496 Python、九种构建、五次 QEMU 和串口模拟通过。Pi 5 启动直接栈链 55,872/60,368 字节、异常 6,112/9,936 字节另加 304 字节帧；RP1 用户态 1,936/1,984 字节，仍为限定 QUALIFIED / 最坏界 NOT_PROVEN。一次审计在验证清单仍为 RUNNING 时拒绝执行，等待清单完成后重新审计通过，不计作硬件或软件测试失败。

冻结包 `artifacts/pi5-kernel-boot/20261011T100333Z-910fa70a`，build-id `5b9bf91ba97a13351e0e83cc8b402d3fdeff9ced`。首轮实机完成内核启动、既有负载、PCIe/BAR/SYSINFO 和 GPIO 轮询，到中断开启前失败：EL0 owner 在标量调用结果断言处退出，没有 `CASXI_RP1_IRQ` 成功记录。结果 FAILED，停止后两轮并自动 OFF；仅据此日志不能确定 RP1 准入检查或 GIC 配置中的具体失败字段。后续诊断补充最后寄存器读值和 GIC 错误，不放宽权限条件。

## 原始收据

路径均相对 system；会话位于 `artifacts/pi5-netboot-hardware/`，原始数据为会话内 `capture/raw.bin`，结束 OFF 位于 `artifacts/pi5-relay/`。

| 提交 | 会话目录 | 会话 SHA-256 | UART SHA-256 | 结束 OFF 目录 |
| --- | --- | --- | --- | --- |
| `893e22f` | `20261011T094718Z-2373fcb6` | `03f8d6004c74a63665c80a70afb8dae2f9b0a00996f73106ddfcf1bdbcc18a98` | `12bbfe7184551f3ff2108d434250f841343d01ec609a71727e710b6ef5519ce7` | `20261011T094805Z-7f8aba6c` |
| `1812675` | `20261011T100352Z-a81641ca` | `22318937bbd6a732b9871de83290f26bd463a522dc7cb9caa5e356af0515d389` | `5bae3a00c67af1fcbb0adf6b2d18b530a6b97ed386dbaafcc5b170228d60bc4c` | `20261011T100503Z-e0a766f2` |

两次均为新的独立网络冷启动，发布七文件及固件/源清单核对，串口先打开再 ON。继电器回执只证明命令发送，没有触点/电压反馈。旧轮询候选的通过结论保持其原范围；两份中断候选的失败不能记为中断通过。备用卡只读身份已登记，仍未写入，维护卡不属于目标。

## 中断来源诊断

`2c1c76208a08ea865461d3c8a0f9a0a51ff450bc` 增加 RP1 准入最后寄存器读值、GIC 配置错误和 EL0 IRQ 调用错误记录；权限条件不变。软件收据 `artifacts/rp1-el0-validation/20261011T100704Z/acceptance.json`，SHA-256 `9d7b3a0471f4a1f46abd95070e8390ace7b98173f72cb3c21035c43b6b4128bd`；604 个提交源文件、760 Rust、5 固件、496 Python、完整构建/QEMU/串口回归通过，栈范围未变。

冻结包 `artifacts/pi5-kernel-boot/20261011T102022Z-f20c4915`，build-id `2ce55a13271cb7982b250f9429d1a9b423e44ddd`。首轮 FAILED，后两轮未运行；原始日志明确为 `CASXI_RP1_IRQ_ADMISSION ... block=7 offset=0x108 value=0x40`，即 RP1 INT_STAT_LOW 的以太网原始输入位。此前 61 个实现向量的 ENABLE/TEST 检查已通过；不是 GIC 配置错误，也尚未完成 GPIO IRQ 投递。

Circle 固定源码的处理器把 INT_STAT 与软件使能掩码相交，Linux 固定源码分别管理各向量 ENABLE。复核据此区分原始输入和实际转发：保持所有其他向量 ENABLE/TEST 禁用；只要求 GPIO-bank-0 的原始状态清除，且不清除或应答未拥有的以太网来源。主机回归覆盖所有 60 个未拥有来源的置位输入、使能变化拒绝和故障应答不改变无关位。另根据 GICv2 私有中断字段语义补齐有界 CPU 目标扫描及 RAZ/不一致掩码测试；这是独立边界修正，不将其追认作此次实机根因。新修正尚待完整软件和新镜像硬件验收。

会话 `artifacts/pi5-netboot-hardware/20261011T102119Z-cdd02f76/session.json` SHA-256 `c5929f8d96cf01eb9b6d7323322dd93a3926e2a380c1b1bba38cc52e458070cc`；`capture/raw.bin` SHA-256 `a587d5e29bcf76a1750ceed5c73c5483862a6bdc8cc9e89e1bf4d37df6ef5227`。结束 OFF 为 `artifacts/pi5-relay/20261011T102226Z-7693ed64/summary.json`，无电气反馈。

## 首次中断与上下文暂停

`d3e0125000da87b286e6c3d42b8a11a96f76456a` 区分已屏蔽原始输入与实际转发，并补齐 GIC 私有目标字段扫描。软件收据 `artifacts/rp1-el0-validation/20261011T102531Z/acceptance.json`，SHA-256 `e9f02fc9ea9cea64e135375b88583d03bb7388ef5d44a82ce35d4f00d73bab5b`；604 个提交源文件、763 Rust、5 固件、496 Python、九种构建、五次 QEMU 和两份串口模拟通过，栈仍 QUALIFIED / 最坏界 NOT_PROVEN。

冻结包 `artifacts/pi5-kernel-boot/20261011T103218Z-80395123`，build-id `0aebb7fa8ef5cdd2149033350ed8bc907cbaa626`。首轮成功准入 RP1/GIC 并 arm GPIO IRQ，随后在 `src/user/context_switch.rs:285` 的旧计数断言失败：物理处理器已进入 RP1 路径，而上下文暂停只统计定时器与 QEMU 设备 catalog 计数，Pi 5 catalog 返回零。此结果不构成完整投递验收，仍为 FAILED，后两轮未运行。

后续修正以板级处理器的本次处理结果授权暂停，QEMU/物理处理器都只接受已处理定时器或当前 armed owner 的新 capture；无 owner、重复、已撤销及序号耗尽均拒绝，异常/伪中断检查保留。主机回归覆盖拒绝路径不改变状态，完整软件与新镜像实机验收仍待完成。

会话 `artifacts/pi5-netboot-hardware/20261011T103233Z-1d2c0cde/session.json` SHA-256 `7a8dffba52c45909070b412c21180bf9bcb08c31f9652eb314bf8bab39e99784`；`capture/raw.bin` SHA-256 `1408eec57517f8ed75b19f050cad524590d00b42b46126ad7ddd53fd501e5bff`。结束 OFF 为 `artifacts/pi5-relay/20261011T103337Z-10109f49/summary.json`；没有触点或电压反馈。

## 通知接收者约束

`cc1ae59749797a1f2cdd70a95bf281372436faf9` 修正中断暂停授权，软件收据 `artifacts/rp1-el0-validation/20261011T103628Z/acceptance.json`，SHA-256 `f7cf8afb578a1d8c053d4b1bcb83a58e6dcc34c4f47ee7f52909608544454fef`；604 个提交源文件、764 Rust、5 固件、496 Python、完整构建与模拟回归通过，限定栈仍 QUALIFIED / 最坏界 NOT_PROVEN。

冻结包 `artifacts/pi5-kernel-boot/20261011T104303Z-0a4f9060`，build-id `078dc2eb91701ee40683964a977ddea3aac65164`。首轮出现真实 `CASXI_RP1_IRQ ... op=4 value=1`，随后驱动在通用标量返回断言处退出；原生停止路径丢弃一个未消费中断并隔离。完整候选仍 FAILED，后两轮未运行。日志没有记录失败调用的返回状态，不把源码推断冒充串口字段。

源码复核发现：IRQ 通知绑定 supervisor，但现有等待机制只允许绑定线程消费，给另一个线程 WAIT capability 不能改变接收者。修正方案为通知绑定实际驱动，并增加不可变的 native-only closure 属性；两套通知 ABI 都检查该属性，保留普通通知原有关闭语义。主机组合测试覆盖真实接收、其他线程拒绝、WAIT-only 不得 SIGNAL、即使 ALL capability 也不得关闭 native 通知、原生关闭与引用回收。驱动还会在等待错误时输出调用编号和原始状态；此修正正在软件验证，尚未发布实机。

会话 `artifacts/pi5-netboot-hardware/20261011T104315Z-cc5cfb0a/session.json` SHA-256 `f263a18600b524d8d3b9019a2a3e46575bb6526640b417de58b1570d7d0011bd`；`capture/raw.bin` SHA-256 `ac5fab669ab8a2ac4196cdac2c799596ac16234fc8bc29198d86c524e2a998da`。结束 OFF 为 `artifacts/pi5-relay/20261011T104419Z-f9d62bce/summary.json`。

## 接收者修正与三次实机验收

`c8a091f63be6227c43aa78ac1636ed6591158aa2` 将原生 IRQ 通知绑定驱动线程，同时以不可变对象属性保留原生关闭权；两套 ABI 都拒绝用户关闭，普通通知语义不变。软件收据 `artifacts/rp1-el0-validation/20261011T104903Z/acceptance.json`，SHA-256 `14be7be07f31331784337dca15016d389a9e986677200b432fa4ca0bdefa383e`：604 个提交源文件、767 Rust、5 固件、496 Python、九种构建、五次 QEMU / 十轮 UART 及两份 pseudo-TTY PASS。Pi 5 启动直接链 55,872/60,368 字节、异常 6,112/9,936 字节另加 304 字节帧；RP1 EL0 1,952/2,000 字节，限定栈 QUALIFIED、最坏界 NOT_PROVEN。

同一冻结包 `artifacts/pi5-kernel-boot/20261011T105701Z-d815faee`，build-id `977fe7c277e5aa30a87b736c22988c789e1d8048`，三次独立网络冷启动全部 PASS。每次完成两个正常 owner 各四个 GPIO 边沿，第三 owner 在捕获且通知已消费、设备序列尚未消费时发生预期数据异常。合计 27 次真实 capture、24 次 consume、3 次故障 discard；六次正常交接、三次永久隔离和之后不可用检查通过。普通驱动协议与 GPIO 应答在 EL0；原生层负责路由、投递、权限和故障停止。

聚合收据 `artifacts/pi5-netboot-hardware-validation/20261011T110122Z/acceptance.json`，SHA-256 `02999ca6ad37ad521c6f5ad290bb273e21203d8920ef6e98af75a6764f105400`。三轮源清单、软件/镜像、七文件 TFTP 发布、固件身份、UART 原始日志、32 条中断转换/轮和 OFF→采集就绪→ON→结束 OFF 顺序均核对。既有完整负载六轮、12 个新鲜 UART 挑战通过；RP1 共创建/回收 15 个任务、9 次 claim/release、27 次预算借用全部归还，36 次阻塞全部唤醒。每轮空闲量恢复至 8,583,102,464 字节，分配/域/ASID 归零，仅保留根进程/线程；定时器继续进展，unexpected/spurious 均零。

| 会话目录 | 会话 SHA-256 | UART SHA-256 | 结束 OFF 目录 |
| --- | --- | --- | --- |
| `20261011T105716Z-b1939d20` | `e5e89ac15bd66a78362362032c47fc01e7bae57999e15a9c21a3764075cc1f62` | `2156dedd800efb8ec24a7c9969561361cde6e847c696bedfad5cd3a589499139` | `20261011T105822Z-d7109790` |
| `20261011T105852Z-de5a332d` | `0bfb03885463780863e88209db77ec8f63e1c83d17e768f44c8a5df2e0ef38e3` | `40d56bae186d9b12f21b9e9698f22623ba27e1a9be5c4f4f56e80824c81c7c13` | `20261011T105958Z-5f2092d0` |
| `20261011T105959Z-0fc76d60` | `e33605a5e8460916b5c02dd9bb1031f1367b0cc3014e4997b883a5baa5d0f693` | `d8b598fabffe13512579ea9f20754d8ad8cefd1220707802984a495879cd7bec` | `20261011T110105Z-d44fc94e` |

以上关闭 `system/M04/T06` 的既定单核 PCIe/RP1/GPIO/设备 IRQ 范围，以及 `system/M06/T03` 已支持 UART/RP1 普通驱动交接；进入 T04。MSI/MSI-X、所有入站窗口和 bus mastering 保持禁用，首次 DMA 前仍另验停止/一致性/隔离与引用排空。单核固定夹具结果不覆盖 SMP、信号时序/示波器、完整性能、存储或更新。继电器无触点/电压反馈；最后 OFF 为 `artifacts/pi5-relay/20261011T110105Z-d44fc94e/summary.json`。备用卡仍在 Mac，未执行格式化或写卡。
