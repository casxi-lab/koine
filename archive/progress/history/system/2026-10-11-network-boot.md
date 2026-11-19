# Pi 5 无卡网络启动与 LCUS-1 控制记录

2026-10-10 至 2026-10-11（America/Los_Angeles），配置维护卡、Mac TFTP 与 Pi EEPROM，随后在用户确认移除 microSD 的条件下完成一次继电器冷启动。**无卡网络装载、精确镜像身份与新鲜状态响应 PASS**。本次属于开发启动设施验证，不关闭新的 System Task；特别不改变 `system/M06/T03` 的 RP1 EL0 首次实机 FAILED，也不代表完整内核三次冷启动验收。长期操作规则见 [网络启动](../../../../docs/architecture/pi5-network-boot.md) 与 [继电器控制](../../../../docs/architecture/pi5-relay-control.md)。

## 环境与精确身份

- 软件来源：`casxi-system` 本地 `feat/platform-services@cbd63ada0c70976d879a1fd4496932842b1072e4`，无源代码修改；使用已冻结旧候选，而非重建该 HEAD。
- 所用包：system `artifacts/pi5-kernel-boot/20261010T131153Z-f31adb76`，来自 `a9aca6d2016b36df4ccf70ffbed22c85f47abbec`；build-id `a026ac3787a4b33c9d88431e0f5a11717af40337`。内核 1,827,968 字节，SHA-256 `2a6b5d35fe5f5a2b0f6afb041350ebe97fc893020295f0fa6cd299a9427e5c70`；内核地址 `0x80000`、DTB 地址 `0x1000000`。新诊断候选 `cbd63ad` 没有因本次网络测试取得硬件通过。
- Pi 5 8GB、27W 电源、主动散热。维护系统为 Raspberry Pi OS Lite；有线地址 `10.0.0.4/8`，网关 `10.0.0.1`、DNS `10.0.0.2`。Mac 保留地址 `10.0.0.3`，当时接口 `en1`；路由器不承担 TFTP，没有修改 DHCP 启动选项。
- EEPROM 从 `2026-05-11` 更新到所装工具提供的 `2026-09-25` release，版本 `1accd6659983613cd104973ce2432da14f1a7682`。无卡日志同时记录 BL31 `v2.6-241-g36761b276`；原硬件成绩仍绑定旧 EEPROM/BL31，不能假定跨固件重验已完成。
- LCUS-1 控制口 CH340 `1a86:7523`，当时 `/dev/cu.usbserial-1130`，9600-8N1；Mac 为模块供电，COM/NO 控制 Pi 的 USB-C 供电，未接 J2。FT232R UART `0403:6001`、序列号 `BG00W06M`，当时 `/dev/cu.usbserial-BG00W06M`，115200-8N1。
- Mac 自定义服务 `dev.casxi.pi5-tftp`，plist `/Library/LaunchDaemons/dev.casxi.pi5-tftp.plist`；根 `/private/tftpboot/casxi-pi5`，客户端根 `10.0.0.4/`，`current` 指向 `releases/a026ac3787a4b33c9d88431e0f5a11717af40337-e14c1a1965e9`。只发布七个载荷，不公开 ELF/凭据。

## 已执行验证

| 范围 | 结果 | 证据与限制 |
| --- | --- | --- |
| 启动包与 TFTP 传输 | PASS | 从维护 Pi 取回七个文件，逐项大小/SHA-256 与冻结包一致；不是只在 Mac 本机读取目录 |
| EEPROM 更新与读回 | PASS | 首次重启执行暂存更新；后续同版本配置通过 A/B 直接写入，committed/valid 均为 B，读回 hash `c5fad9168d128b91836ff1eda1d79a9f64820b4848b06c6e2b16ea27aadedf81`，状态 Success；后续启动日志核对生效 |
| 初版带网关的网络尝试 | FAILED | `GATEWAY=10.0.0.1` 时观察到发往路由器 MAC 的 TFTP 超时，随后成功退回 SD 维护系统；保留原失败 |
| 同子网直达配置 | PASS | 省略 EEPROM 的可选 GATEWAY 后直接解析 Mac MAC；网络软重启和仍插卡的继电器冷启动均到达 Casxi READY |
| 用户确认拔卡后的独立冷启动 | PASS | 2026-10-11 07:15:01.711518 UTC 发送 ON，07:15:37.952069 UTC 完成；新 UART 14,559 字节，NETWORK (02)、TFTP 内核完整读取、精确 build-id、CASXI_READY；没有观察到 SD 后备启动 |
| 无卡启动后的新鲜运行响应 | PASS | 新发送 `?`，返回 `CASXI_STATS seq=1 ... uptime_ms=1060 ... rx_bytes=1`；不是重复旧日志 |
| 完整内核/RP1 EL0 新硬件验收 | NOT RUN | 此流程未运行完整工作负载与三次独立冷启动门；既有 RP1 失败仍见 [首次上板](2026-10-10-rp1-el0.md#首次上板与诊断) |
| 供电测量与重启恢复 | NOT RUN | 未测触点反馈、5A 持续负载、压降/温升、CC/PD 电气时序或电源轨放电；未做 Mac 整机重启后的服务恢复实测 |

“无卡”依据为用户在断电后明确回答“已拔卡，开始测试”，再由此后的新启动日志确认网络路径；不是自动卡检测器的测量。带卡网络启动与最终拔卡测试分开记录。

最终 EEPROM 设置为 `BOOT_UART=1`、`BOOT_ORDER=0xf12`、`NET_INSTALL_AT_POWER_ON=0`、`TFTP_IP=10.0.0.3`、`CLIENT_IP=10.0.0.4`、`SUBNET=255.0.0.0`、`TFTP_PREFIX=1`、`TFTP_PREFIX_STR=current/`，不含 GATEWAY；保存文件为 `eeprom-network.conf`。Linux 正常网关配置保留。

## 操作入口与原始证据

本机证据根为已挂载 Repository 盘下的 `projects/calculator/artifacts/pi5-network-boot/20261011T063545Z/`；通过工作区的 Repository 入口解析，不把这些私有原始日志复制进 Git。共享 artifacts 遵循项目组存储布局，启动包仍归 `casxi-system`。

| 相对证据根的位置 | 内容 |
| --- | --- |
| `result.json` | 汇总与最后电源操作；`completed_at` 为早期配置完成时间，最终拔卡/关机看子收据与 `updated_at` |
| `served-bundle.json` | 七个公开载荷的大小/SHA-256、源包和发布代 |
| `publish.py`、`publications/` | 本机发布入口与发布收据；校验冻结包/临时快照，原子切换 current，不重启 Pi |
| `tftp-preflight.json` | 维护 Pi 取回七文件的摘要核对 |
| `eeprom-before.conf`、`eeprom-network-initial.conf` | 原设置与带网关的失败配置 |
| `eeprom-network.conf`、`eeprom-direct-readback.json` | 最终配置与 A/B 分区读回 |
| `network-first-boot/` | 固件更新、初次 TFTP 超时与 SD 后备路径 |
| `network-direct-boot/`、`network-cold-boot/` | 修正后的软重启及带卡冷启动 |
| `no-card-20261011T071320Z/state.json`、`no-card-20261011T071320Z/boot/` | 用户拔卡确认对应会话、summary.json 与 uart.txt/uart.bin |
| `power-off-20261011T071732Z.json` | 无卡验收后的最终断电命令及新鲜状态记录 |

发布器需要源机器的 Repository 挂载入口、system checkout 自有环境和固定 TFTP 客户端目录，不能作为无需适配的跨机器工具。该文件及证据目录属于本机产物，不随本次文档提交交付。

## 结束状态与续作

用户要求关机后，2026-10-11 07:17:32.975853 UTC 记录 OFF 帧 `A0 01 00 A1`。断电前收到新的 `CASXI_STATS seq=2`，随后采样 UART 为零字节；收据明确 `hardware_state_feedback=false`，没有把串口静默当电压测量。没有再发送 ON，microSD 仍为用户已移除的状态。

本次文档整理只读回原始证据与主机配置，没有再次上电、写 EEPROM 或发布新镜像。后续测试先核对实时电源/接线、发布目标和启动方式，再按新流程运行；原为维护卡配置设置的临时暂停现已结束，但本次记录本身不启动下一轮硬件操作。先前通过的 GPIO/UART 制品与 RP1 EL0 失败候选保持各自结论。
