# EL0 UART 交接软件验收

日期：2026-10-10（America/Los_Angeles）。任务 `system/M06/T03` 的 UART 切片；T03 仍未完成，RP1 迁移与 GPIO/新镜像实机均未验收。顺序保持 T03→T04→T05。

System `feat/platform-services@01ce45938919901c60585f2c2afbc0da338197bd`，572 个提交源文件逐项核对验收哈希；未合并或推送。实现/英文接口文档在 system `src/drivers/pl011`、`src/root/uart`、`src/root/platform/uart.rs`、`src/user/services/io`、`src/board/console_lease.rs` 与 `docs/uart-service.md`。

## 实现范围

- 普通 PL011 收发流程在独立 EL0 进程，选择 QEMU UART 或 Pi 5 专用 UART10；物理地址固定在原生适配层，用户只提交带 Device 权限和代次的寄存器请求。
- 内核保留地址/寄存器权限与唯一租约，租约期间旧轮询收发均停止；另一子进程争用、旧 token/epoch、跨命名空间、任意地址、IRQ/DMA/时钟/波特率写入均拒绝。
- 实际流程包含一次正常交接、持有设备的驱动故障、另一代次恢复及两次新鲜主机挑战；旧驱动在另一实例持有设备期间仍存活，其访问被拒绝。
- 死进程经受信命名空间关闭回收权限，撤销设备引用后等待有界 FIFO 排空，再恢复引导诊断适配器。原生调用无保留用户指针、无 IRQ 生产者、无 DMA；故障诊断仅在不再返回用户态的路径接管 UART。
- 明确为单核、轮询和逐寄存器原生传输。cache-off 配置不允许独占 RMW，租约和代次采用唯一关中断所有者下的原子读/写；没有宣称 SMP 或高吞吐验收。

## 验证与收据

收据：system `artifacts/uart-validation/20261010T122525Z/acceptance.json`；SHA-256 `6965fc2449e67b8b4759481f72f1d3d3c750fa34218605c93c036a49751bf106`。

| 检查 | 结果 |
| --- | --- |
| Rust 主机、显式固件夹具、Python | 730 / 5 / 483 PASS |
| 格式、各适用 lint、七种构建 | PASS；物理配置禁止独占 RMW 的扫描保持生效 |
| 完整 QEMU 回归 | 3 次 virt、1 次 physical cache-on、1 次 cache-off；各两轮 UART 门，10 轮 PASS |
| UART 累计 | 50 个域创建/回收，30 次设备授予/回收，320 次拒绝，3,560 次读/1,900 次写，20 次新鲜回显、10 次预期驱动故障 |
| 原生核算 | 9,380 次 SVC，80 次借预算全部归还，130 次阻塞 = 120 次唤醒 + 10 次终止放弃 |
| 完整 pseudo-TTY | cache-on/off 各两轮 UART 和全部前置链，独占/属性恢复 PASS |
| Pi 5 新候选运行 | NOT RUN |

限定栈审查 QUALIFIED、最坏界 NOT_PROVEN：Pi 5 启动直接链 55,872/60,368 字节，异常链 6,112/9,936 字节另加 304 字节帧；控制器最大直接链 56,656 字节。EL0 UART 928/976 字节，platform 2,800/2,848 字节；用户栈 4KiB。间接调用、递归、IRQ 重叠与切栈最坏界仍未证明。

保留失败：`artifacts/uart-debug/20261010T121810.747876Z/raw.log` 记录故障实例不能使用普通调用者权限关闭接口，改用受信命名空间清理后重验；`artifacts/uart-validation/20261010T122129Z/validation.json` 保留独占 RMW 的物理配置拒绝。最终收据属于修正后的完整独立运行。

## 联合上板候选

新包：system `artifacts/pi5-kernel-boot/20261010T123141Z-a284fe5c`；manifest SHA-256 `38b865225e97dc22b0297c867b20114f8340694e173d182b2b9024095aeff1ff`；build-id `7f26465306882fb7e8af9f8a8ed285737cb271ae`；ELF SHA-256 `ded110c6f0f37867a80c56c61f0a8938664d7f0f47fe455841b2bc8b71e40f52`。已核对为软件验收的同一 GPIO/cache-on ELF。

此包准备联合测试 GPIO 启动回环、T00/T01/T02 平台服务及 EL0 UART；此前已准备但未写卡的 T02 包保留为 NOT RUN。当前 microSD 仍应以实际识别/回读确认，不根据聊天推定电源或插卡状态。更新脚本绑定卡 UUID、上次已装 manifest、冻结 ELF、提交源哈希、旧文件备份和只读回读；后续 RP1 源码变动不会替换已冻结候选。

仍需 M04/T06 GPIO 实机、RP1 EL0 交接、T04 实际 QEMU/Pi 5 存储与掉电恢复、T05 更新/关机恢复。M06 保持开放，不将寄存器模型、Pi 5 交叉构建或 QEMU physical-entry 视作板级验收。

## 写卡与上板准备

2026-10-10（America/Los_Angeles），用户确认 microSD 插回 Mac 后，实时识别为外接 USB 物理 `disk4` / `disk4s1`、CASXI/FAT32、分区 127,864,406,016 字节；UUID `ACDBB330-3DC6-3152-A303-1857377E6A07` 与原卡一致。磁盘编号只记录此次观测，后续操作继续按 UUID/容量/父盘关系识别。

旧包 manifest SHA-256 `ef68594f6021f3ae748d9ac4e8807346a9e5002996948f7cd1e8a3691a0b71e5` 及各旧文件核对后，先保存备份，再安装本页冻结 GPIO/UART 包。八文件只读重新挂载回读 PASS，安全弹出且挂载点消失；未格式化、未改分区或 EEPROM。

安装记录：system `artifacts/pi5-kernel-install/20261010T214524.278773Z/copy.json`，SHA-256 `2da67be4668ac241f5e304b672b8e7f8e8e3c2f1e1c043af0479eeada7cabc3a`；回读 `readback.json`，SHA-256 `3df262188abbba453c4f479f2305430f106560fc01aea41e8986bd2a17235bc6`。安装脚本、原文件备份与身份记录同目录保留。已装候选 build-id `7f26465306882fb7e8af9f8a8ed285737cb271ae`，尚未运行实机测试。

用户已有 1kΩ 电阻和跳线；已请求断电装卡并连接 GPIO17（物理 11）经电阻至 GPIO27（物理 13），接线完成尚待确认。按既定流程先确认串口采集打开，再提示上电，要求三次独立冷启动、每次两轮完整 UART/平台服务回归，以及启动 GPIO 回环/恢复。后续 EL0 RP1 候选仍未写卡，不能混用两份镜像的实机结论。

## 联合硬件结果

后续三次独立继电器冷启动、六轮完整回归 PASS，精确制品与电源/接线/资源/回显记录见 [GPIO/UART 联合实机验收](2026-10-10-gpio-uart-hardware.md)。本页前述 NOT RUN 保留软件验收与写卡时点；RP1 EL0 使用独立候选验收。
