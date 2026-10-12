# SDIO 只读识别与驱动隔离验收

日期：2026-10-11（America/Los_Angeles）。范围为 `system/M06/T04` 的板级存储前置门，持久写入、VirtIO、flush 和掉电恢复仍未完成。

## 实现与软件门

system `feat/platform-services@65e9f9c6e52ebc765ddb158cf6f4dbbcebf01550` 新增独立 EL0 SDIO1 PIO 驱动与主备 GPT 校验。原生层限定标量寄存器授权、唯一 owner/epoch、停止及故障隔离；普通命令序列和分区解析不进入 EL1。固定支持 3.3V、单线、25MHz、CSD v2 的 SDHC/SDXC，只允许读取；DMA/CQE、写卡/擦除命令及 FIFO 写入均拒绝。

软件验收 `artifacts/sdio-validation/20261011T120706Z/acceptance.json`，SHA-256 `bdebc83a15c4794ee61e239069947d9fb398649256500dce6c461263b19dcaee`，绑定 631 个已提交文件。779 项 Rust、6 项固件夹具、509 项 Python、11 种构建、5 次 QEMU/10 轮回归及 2 次 pseudo-TTY 通过。最终主机采集脚本修正只影响三个 Python 文件；Rust/制品与前一轮完整软件结果逐字节一致，其余验证按收据复跑。QEMU 检查 SDIO 明确不可用，不模拟 Pi 5 控制器。

限定栈审查为 QUALIFIED，最坏界 NOT_PROVEN：Pi 5 启动直接链 55,872/60,368 字节、异常 6,112/9,936 加 304 字节入口；控制器最大 56,656；EL0 SDIO 2,400/2,448，低于各自固定栈容量。

## 三次冷启动

镜像 build-id `7ca52f8917ba395777f0c6b3e19bfc0cf6a90cae`，包 `artifacts/pi5-kernel-boot/20261011T121017Z-b2eb0fd5`。三轮原始记录：

- `artifacts/pi5-sdio-hardware/20261011T121337Z-f0243724`
- `artifacts/pi5-sdio-hardware/20261011T121459Z-c74e56fc`
- `artifacts/pi5-sdio-hardware/20261011T121637Z-fc2edcb5`

每轮先验证精确网络启动与既有完整回归，再运行两个正常 owner 和一个读取中途故障 owner。六次完整 CID/CSD、主备 GPT 及全部分区项读取一致；三次故障发生于 CMD17 发出而 FIFO 尚未读取，停机后权限撤回且设备永久隔离至下次冷启动。合计 15 个进程创建/回收、9 次授权/释放、171 次拒绝、27 次预算借用全部归还、45 次阻塞/唤醒，介质写入为零。6 次既有完整回归、GPIO legacy IRQ 的 27 捕获/24 消费/3 故障丢弃、12 个 UART 加 3 个 SDIO 新鲜挑战通过；每轮空闲页恢复至 8,583,057,408 字节，域/ASID/分配量归零，仅剩根进程/线程。

聚合验收 `artifacts/pi5-sdio-hardware-validation/20261011T121802Z/acceptance.json`，SHA-256 `0b903fa12dee1922433c60a6932fa062a409ad92dc7ffcd1aab8ef38808ca2e5`。逐轮源文件、ELF、TFTP 代次、原始日志、串口先就绪、至少 10 秒断电及继电器顺序均重新核对。最后 OFF 收据为 `artifacts/pi5-relay/20261011T121751Z-d6b0587e/summary.json`，仅证明指令已发出，无电气反馈。

## 介质与后续写入边界

实际卡容量为 123,596,800 个 512 字节扇区，与主机登记一致；GPT 磁盘 UUID 为 `b3c3846f-db55-4f66-9777-4e7d82bc63c1`，分区 UUID 为 `28036a52-2b91-4dab-a919-52db1f5bd9d3`，起始 LBA 40、长度 123,596,720。CID/CSD 原始响应与身份绑定保存在同聚合目录的 `identified-media.json`，SHA-256 `da2fa1296ddfec7951a2af551f45dc1c479e5bbba33963e134042da255571f33`；不以可变盘号识别卡。

后续写入必须匹配这份 CID、容量和 GPT 身份，限制在 LBA 4096 起的 131,072 扇区测试区，保留两份 GPT 及其分区项。该区尚未初始化，未接受任何持久化或 flush 结论。Raspberry Pi OS Lite 维护卡始终排除。继续 T04 的固定格式/真实 VirtIO/SD 写入及掉电门，之后才进入 T05 更新和系统恢复；TFTP 发布不等于系统更新实现。
