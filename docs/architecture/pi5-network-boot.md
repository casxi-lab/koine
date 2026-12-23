---
kind: architecture
projects: [kyto]
lifecycle: legacy
successor: [kyto:docs/bench/requirements.md, kyto:docs/bench/contract.md, kyto:docs/bench/formats.md, MD-26]
---

# Pi 5 无卡网络启动

本文定义开发环境的 EEPROM/TFTP 启动、镜像发布与恢复流程；配合 [LCUS-1 电源控制](pi5-relay-control.md) 可免去日常插拔 microSD 和手动上电。板级约束见 [Pi 5 平台](hardware-platform.md)，当前部署与验证结果见已冻结的 [System 项目页](https://github.com/casxi-lab/koine/blob/d30873de8e48f41e4d92d115703fbd4bb5a389e8/archive/progress/archive/system.md#硬件基线)，精确制品与原始收据见已冻结的 [无卡启动记录](https://github.com/casxi-lab/koine/blob/d30873de8e48f41e4d92d115703fbd4bb5a389e8/archive/progress/history/system/2026-10-11-network-boot.md)（2026-11-03 冻结，不再更新）。本页为 legacy（[ADR-0058](../decisions/0058-koine-architecture-split.md) 决策 10）：承接者是 kyto 的实验台工具（`kyto@2ae223e:docs/bench/requirements.md`、`contract.md`、`formats.md` 与 `tools/`，实验台的地址与目录在私有的 ktema 实例配置），其中“Mac 服务安装与检查”“第一次配置 EEPROM”“故障与维修”三节等 kyto 写进 `docs/bench/` 并合并（kyto 0.1 的 MD-26，`kyto/0.1/H00/T03` 的[开工记录](../../progress/history/kyto/2026-11-21-h00-t03-start.md)把它记 DEFERRED、转 kyto 目标全集 0.3 的 B09，koine#581；koine 0.1 的 [发现登记](../../progress/projects/koine-0.1.md#发现登记) DD-36 随之记 DEFERRED，[已决定](../../progress/projects/koine-0.1.md#已决定) OD-D26），合并之后冻结并迁入归档。

## 启动边界

```text
Mac 上的已校验启动包 → TFTP 服务 → Pi 5 EEPROM 启动固件
                                        ↓ 加载到 RAM
                                  Casxi 镜像与 DTB
```

网络下载由 Pi 5 的启动固件完成，`casxi-system` 不需要先实现网卡、IP、TFTP、SSH 或网络文件系统。Raspberry Pi OS Lite microSD 用于首次配置 EEPROM 和后续维修；完成配置后，正常网络启动不需要卡。每次冷启动仍需 Mac 在线、TFTP 可用、网线接通；此流程没有把 Casxi 镜像永久写入 Pi。

这只解决开发镜像的装载。Casxi 启动后的网络/TLS、持久存储、系统更新与掉电恢复仍按各自任务实现、验收；不能由网络启动推定这些能力已经具备。

## 网络参数

以下是这套局域网的配置模板，换网络时同时修改 EEPROM、Mac 监听地址和客户端目录。使用路由器/交换机上的有线网络，不依赖路由器提供 TFTP 或 DHCP 启动选项。

| 项目 | 值与用途 |
| --- | --- |
| Mac / TFTP 服务器 | `10.0.0.3`；在路由器保留 DHCP 地址 |
| Pi 5 / EEPROM 静态地址 | `10.0.0.4`，避免与其他设备或 DHCP 分配冲突 |
| 子网掩码 | `255.0.0.0`（`/8`，不是 `/24`） |
| 维护 Linux 网关 / DNS | `10.0.0.1` / `10.0.0.2`；与 EEPROM 配置分开 |
| EEPROM 网关 | 同子网直达服务器，本模板不设置 `GATEWAY` |
| 固件请求前缀 | `current/` |

`CLIENT_IP`、`SUBNET`、`TFTP_IP` 齐备时，固件可跳过 DHCP；`BOOT_ORDER` 从右向左解释，`2` 为网络、`1` 为 SD、`f` 为循环。配置语义见 [官方启动配置](https://www.raspberrypi.com/documentation/computers/raspberry-pi.html#bootloader-configuration)。本地曾在设置网关时发生 TFTP 超时，移除后成功；这项现场现象和适用固件见历史记录，不推广为所有版本的通用缺陷。

## Mac 服务安装与检查

使用 macOS 自带 `/usr/libexec/tftpd`，服务名 `dev.casxi.pi5-tftp`，配置文件 `/Library/LaunchDaemons/dev.casxi.pi5-tftp.plist`。目录布局：

```text
/private/tftpboot/casxi-pi5/              root:wheel，0755
└── 10.0.0.4/                           发布用户可写，0755
    ├── current -> releases/<generation>
    └── releases/                       发布用户可写，0755
        └── <generation>/               只发布完整、核验过的一代
            ├── config.txt
            ├── casxi-pi5-kernel.img
            ├── bcm2712-rpi-5-b.dtb
            ├── bcm2712d0-rpi-5-b.dtb
            ├── COPYING.linux
            └── overlays/
                ├── bcm2712d0.dtbo
                └── casxi-probe.dtbo
```

启动文件为 `0644`，目录为 `0755`；`host/`、ELF、`bundle.json`、凭据和操作日志留在私有工作目录，不进入 TFTP 根目录。首次安装由管理员建立顶层目录和 LaunchDaemon，仅把此 Pi 的客户端目录交给日常发布用户。不要对整个 `/private/tftpboot` 递归放宽权限。

`tftpd -c -s` 按来源 IPv4 进入对应子目录，再以低权限提供文件；因此 Pi 请求的是 `current/config.txt`，不是 `10.0.0.4/current/config.txt`。没有相应客户端目录的请求会被拒绝。此配置只发布可公开的启动载荷，不启用上传；TFTP 本身没有身份认证，只用于受信局域网。选项以目标 Mac 的 `man 8 tftpd` 为准。

在临时目录准备以下 plist，先校验，再由管理员安装为 `root:wheel`、`0644`：

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>dev.casxi.pi5-tftp</string>
  <key>ProgramArguments</key>
  <array>
    <string>/usr/libexec/tftpd</string>
    <string>-l</string><string>-c</string><string>-s</string>
    <string>/private/tftpboot/casxi-pi5</string>
  </array>
  <key>InitGroups</key><true/>
  <key>inetdCompatibility</key><dict><key>Wait</key><true/></dict>
  <key>Sockets</key><dict><key>Listeners</key><dict>
    <key>SockFamily</key><string>IPv4</string>
    <key>SockNodeName</key><string>10.0.0.3</string>
    <key>SockServiceName</key><string>69</string>
    <key>SockType</key><string>dgram</string>
    <key>SockProtocol</key><string>UDP</string>
  </dict></dict>
</dict>
</plist>
```

确认 Mac 已取得 `10.0.0.3` 且目录/载荷就绪后，加载已安装的服务：

```sh
plutil -lint /Library/LaunchDaemons/dev.casxi.pi5-tftp.plist
sudo launchctl bootstrap system /Library/LaunchDaemons/dev.casxi.pi5-tftp.plist
sudo launchctl print system/dev.casxi.pi5-tftp
```

已加载的服务不重复 `bootstrap`。它按 UDP socket 请求启动，空闲时 `state = not running` 不等于故障。需要维护重载时，只卸载/加载这个自定义服务，不修改系统原生 plist；操作前确保 Pi 没在取文件。防火墙须允许这项局域网 TFTP 服务及其响应流量，不靠关闭整机防火墙解决。

macOS 管理员权限不自动解除 Documents/外接卷的隐私访问限制。若安装进程无法读源目录，先以普通用户把必要的公开载荷和 plist 暂存到 `/private/tmp`，校验后再安装，不通过关闭隐私保护处理。日常发布只写已授权的客户端子目录，无需重复安装系统服务。

## 第一次配置 EEPROM

1. 在已核验身份的 microSD 上准备 Raspberry Pi OS Lite，启用受控 SSH 登录，把有线地址设为上表参数；网线连接路由器。卡仅用于维护，不使用旧的磁盘编号判断介质。
2. 从维护系统检查 Pi 型号、当前 bootloader/EEPROM 版本，保存 `sudo rpi-eeprom-config` 输出；按该系统安装的 `rpi-eeprom-update` 工具选择并记录具体固件版本，不把“最新版”当可复现身份。
3. 将下列字段合并到保存的配置，检查是否有冲突覆盖；本模板有意省略 `GATEWAY`。保存为维护系统上的 `eeprom-network.conf`，执行 `sudo rpi-eeprom-config --apply eeprom-network.conf`。

```ini
[all]
BOOT_UART=1
BOOT_ORDER=0xf12
NET_INSTALL_AT_POWER_ON=0
TFTP_IP=10.0.0.3
CLIENT_IP=10.0.0.4
SUBNET=255.0.0.0
TFTP_PREFIX=1
TFTP_PREFIX_STR=current/
```

4. 根据工具实际输出完成更新。部分流程先在卡上暂存更新，需重启执行；支持 A/B EEPROM 更新的版本可能已直接写入。写入和验证期间保持供电，不以 `/boot/firmware/pieeprom.upd` 是否存在作为唯一成功判据。
5. 保存工具成功状态、有效 EEPROM 分区/配置读回和重启后的固件身份，并从新 UART 日志核对网络参数与启动顺序。先在卡仍插着时验证网络失败可退回维护系统，再执行明确拔卡的独立测试。

EEPROM 工具和恢复流程以 [官方固件文档](https://www.raspberrypi.com/documentation/computers/configuration.html#firmware) 为准。把配置写到普通启动分区的 `config.txt` 不会替代 EEPROM 网络配置；维护 Linux 的默认网关也无需随 EEPROM 的省略规则删除。

## 发布新镜像

先在 `casxi-system`（冻结在 `legacy/2026-11-03`，现行的工具见 kyto 的实验台工具）完成候选自身的软件/模拟验证与适用栈审查，用其 `scripts/prepare-pi5-kernel-boot.py` 生成新的冻结包。按包内的配置、DTB、overlay 和镜像整体发布，不能只替换 `.img`；不要把旧有限探针的 DTB 地址覆盖进完整内核包。

现有本机发布器的位置由已冻结的 [部署记录](https://github.com/casxi-lab/koine/blob/d30873de8e48f41e4d92d115703fbd4bb5a389e8/archive/progress/history/system/2026-10-11-network-boot.md#操作入口与原始证据)（2026-11-03 冻结，不再更新）定位。它是宿主辅助文件，不是 build 仓库交付的通用安装器。设置明确路径后，可从 `casxi-system`（冻结在 `legacy/2026-11-03`，现行的工具见 kyto 的实验台工具）根目录执行：

```sh
# Set both paths to existing, inspected artifacts before running.
NETBOOT_PUBLISHER=/absolute/path/to/publish.py
PI5_BUNDLE=/absolute/path/to/frozen-pi5-bundle
.venv/bin/python -B "$NETBOOT_PUBLISHER" "$PI5_BUNDLE"
```

发布器依赖该 Mac 的 `~/Documents/Repository` 挂载入口、`casxi-system`（冻结在 `legacy/2026-11-03`，现行的工具见 kyto 的实验台工具）自有 `.venv` 和已安装的 TFTP 客户端目录；在另一台机器上先检查并适配这些假设。不要混用 build 与 system（冻结在 `legacy/2026-11-03`）的 Python 环境。

发布应满足以下契约：

1. 重新校验冻结包、ELF/build-id、配置和所有载荷的大小/SHA-256；保存的 `PASS` 字段不能代替内容检查。
2. 复制到临时快照并再次核验，只取清单内七个公开载荷；不公开宿主 ELF 和私有记录。
3. 在 `releases/` 写入完整的新一代，核对已有同名代不得被静默覆盖；记录旧目标，以同文件系统的原子替换切换相对符号链接 `current`。
4. 记录源包、精确 build-id、文件摘要、旧/新发布代与时间。一次引导或验收期间冻结 `current`；单次链接切换是原子的，但跨多个 TFTP 请求并没有整包事务。
5. 发布只改变下次取到的文件，不重启 Pi，也不记作上板通过。回滚时重新发布保留的旧冻结包，同样重新校验并保留收据。

首次安装或网络变化后，从维护 Pi 的 `10.0.0.4` 实际取回全部七个载荷并比对大小/SHA-256。Mac 本机测试可能因按客户端 IP 分目录而被拒绝，不能据此直接判断 Pi 访问失败。TFTP 获取成功证明传输，实际固件加载与运行仍另验。

## 冷启动与无卡验收

1. 按 [电源流程](pi5-relay-control.md#关机与冷启动顺序) 停止运行中的工作并断电，核对本次发布代、供电接线和串口身份。若声称无卡启动，先得到实际拔卡的确认并记入收据。
2. 先独占打开 Pi UART，确认采集就绪，再发送继电器 ON。保留本次全新原始日志和开关时间，不能用旧日志或单次回显代替冷启动。
3. 核对固件进入 `NETWORK (02)`、目标 TFTP 地址、`current/` 下的内核完整读取，以及预期 `CASXI_BUILD build_id=...` 和 `CASXI_READY`；不得把退回 SD 后的启动算成网络通过。
4. 通过同一个 UART 所有者发送新的 `?`，核对新 `CASXI_STATS`，保存完整启动链和新鲜响应。此项仅验启动与存活。
5. 若目标是完整内核硬件验收，使用 system（冻结在 `legacy/2026-11-03`，现行的工具见 kyto 的实验台工具）的 `tests/pi5_kernel_hardware.py --bundle <冻结包> --port <Pi串口>`，按其文档完成独立冷启动及全部适用负载门；READY/一次状态响应不能代替三次冷启动与完整回归。

只收日志可用 system（冻结在 `legacy/2026-11-03`，现行的工具见 kyto 的实验台工具）的 `.venv/bin/python scripts/serial_capture.py --port <Pi串口> --seconds 120`；该工具为只读采集，结束后才报告结果，不发送 `?`，也不打印 `PORT_OPEN`。可通过 `lsof` 确认其已占用选定端口；完整硬件 runner 则会先打印 `PORT_OPEN`。不得同时打开第二个工具争抢同一 UART。

## 故障与维修

| 现象 | 核查与处理 |
| --- | --- |
| 没有串口输出 | 核对 Pi 供电、专用三针 UART、3.3V TTL、115200-8N1 和采集是否先打开；与继电器 9600 端口区分 |
| 固件 TFTP 超时 | 核对 Mac 地址/睡眠、网线、服务监听、访问权限和防火墙；此同子网模板省略 EEPROM `GATEWAY` |
| 必需文件找不到 | 核对 `10.0.0.4/current` 的相对链接、文件权限和实际 `current/` 请求；不要额外拼入客户端 IP |
| 有部分 File not found | 固件可能探测可选的更新、cmdline、overlay map 或自定义 armstub；结合必需文件完整加载与最终启动判断，不把所有探测缺失都视作失败 |
| 启动了旧镜像 | 核对 `current`、发布收据、日志 build-id 以及是否退回 SD；运行中镜像不会因切换目录自动更新 |
| 启动后 RP1/应用测试失败 | 保存失败，分别定位传输与运行时；网络启动成功不消除该镜像原有硬件失败 |

进入维护系统时，在 Pi 已断电的前提下插入保留的 OS Lite 卡，暂时停止此 TFTP 服务或使网络不可用，让 `0xf12` 的 SD 后备路径生效；仍须先开 UART，再上电并等候网络超时后的 SD 启动。修复完成后恢复服务、核对 EEPROM、正常关闭维护 Linux，再按无卡步骤恢复。后备失败时按官方 EEPROM 恢复流程处理，不反复盲目断电。
