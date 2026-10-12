# 每核定时器与设备中断状态

日期：2026-10-11（America/Los_Angeles）。system 本地提交 `c9dfbe2ccae4dafdedcbb6ea6968bdaa5c940fe1`，分支 `feat/runtime-foundations`。本批次关闭 M08/T01 的定时器配置、IRQ 统计和设备捕获槽迁移子范围；持续内核仍只准入 CPU0。没有合并、推送或 Linear 修改。

## 实现与边界

15 项独立全局状态归入 TPIDR_EL1 指向的固定本核记录：物理／虚拟定时器配置、GIC handle、计数、最后 tick、探针命中、异常／伪中断计数，以及 PL031／RP1 路由和代次。配置只初始化一次；访问检查 IRQ 屏蔽、CPU 身份与确切已初始化地址。IRQ 使用 Cell 交换复制值，不借用管理器、不增加原子重试循环。路线的 epoch／sequence、先屏蔽源再 EOI、代次耗尽拒绝和故障隔离要求保持。

GIC 全局 distributor 与设备 lease 仍由 CPU0 独占。预留本核存储不授予次核配置、分派或回收权；共享管理器、IPI、预算与确认后回收仍开放。后续先分离全局 GIC 配置与每核接口，再推进持续内核的共享准入。

## 软件与提交核对

聚合收据 `artifacts/local-irq-validation/20261012T060712.928441Z/summary.json`，SHA-256 `4af133b7f32026b7ce225172e39dbc63f308bd70f93d4482c38f71b2d34d4f88`，completed_checks=PASS，整体 QUALIFIED。相邻 acceptance 核对 838 个已提交文件与冻结输入一致、工作区干净，SHA-256 `36435fd243fe3d08ce50963e80b2a7d697aa4d083bad486ac082438ac223389a`。main 保持 `4d9ac9f535c0465b21d1a9053061c6151aa95475`。

- 883 项 Rust 测试 PASS、6 个固件夹具显式忽略；591 项 Python 测试 PASS。主机、virt 内核、Pi 5 内核 lint，格式、307 个本地文档链接和空白检查 PASS。
- 状态清单 100 项；unsafe／汇编清单 141 文件、697 处；parallel_admission=DENIED，清单本身不构成并发证明。
- 九次 QEMU 启动 PASS：三次定时器／寄存器恢复及 FP 负例、三次 PL031 设备权限／捕获／撤权回归、virt／物理缓存开／物理缓存关各一次完整 CRT 启动、各两轮运行时回归。明细路径及源码／制品哈希见聚合收据。
- 限定直接栈链：缓存通用入口 55,984/60,480、Pi 5 入口 56,032/60,528、异常 5,312/9,136 字节，向量帧另计 304 字节。64 KiB 主栈、16 KiB 异常栈；整体最坏界仍 NOT_PROVEN。

## 六次 Pi 5 冷启动

冻结包 `artifacts/pi5-kernel-boot/20261012T055828Z-ab325ecc`，bundle SHA-256 `93bbde8cb2146de51f56341bd5d523d495d3787ebd1f73a4399a14f8a8d9a0bc`；ELF SHA-256 `786a9c44797cec1dba239fe55b6b9675a318898fd8e9b4a7ddd96a406d50debc`；镜像 SHA-256 `6ee24d8ba8e51fd0277197e447efa59b26510cbf65018074f34e48c260d1a6ae`，2,195,464 字节；build-id `56422e14db8265890288584286c621791439ce1c`。

矩阵 `artifacts/pi5-local-irq-matrix/20261012T055911.039325Z/summary.json` PASS，SHA-256 `db3021f8f45d306b30a1514be1f47a662ba2bec24c40d73996d2893d08340897`。前三次各两轮 CRT/newlib、上下文、权限与回收回归；后三次分别运行真实 RP1 GPIO／中断、设备 lease 交接、故障隔离和随后等待／定时进展，含 UART 服务回归。所有 UART 身份、独占串口、精确 TFTP 文件、输入新鲜性与源码稳定性核对通过，均在 PORT_OPEN 后上电。

最后 session `artifacts/pi5-local-irq-hardware/20261012T060548Z-83e51320`；结束 OFF 收据 `artifacts/pi5-relay/20261012T060700Z-4581abee` 为 COMMAND_SENT，无电气状态反馈。TFTP 保留本候选。本批次未发送 SD 请求或更改测试介质，不计 Pi 5 多核、GUI 或应用并行验收。

只读板级核对另见 system `work/local-irq-stage/pi5-topology-reference.json`：固定固件 DTB 的 PSCI method 为 SMC，CPU affinities 为 0、0x100、0x200、0x300；这不是实际次核启动结果。后续必须验证固件传入的实际 FDT 与返回状态，不沿用 QEMU HVC／连续 Aff0 假设。
