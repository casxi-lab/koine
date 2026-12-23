---
kind: architecture
projects: [kyto]
lifecycle: legacy
successor: [kyto:docs/bench/formats.md, kyto:docs/scope.md, MD-26]
---

# LCUS-1 控制 Pi 5 电源

本文规定本开发夹具的接线、串口帧和冷启动顺序，与 [无卡网络启动](pi5-network-boot.md) 配套。实际测试结果、串口身份与收据见已冻结的 [部署记录](https://github.com/casxi-lab/koine/blob/d30873de8e48f41e4d92d115703fbd4bb5a389e8/archive/progress/history/system/2026-10-11-network-boot.md)，当前硬件状态见已冻结的 [System 项目页](https://github.com/casxi-lab/koine/blob/d30873de8e48f41e4d92d115703fbd4bb5a389e8/archive/progress/archive/system.md#硬件基线)（2026-11-03 冻结，不再更新）。本页为 legacy（[ADR-0058](../decisions/0058-koine-architecture-split.md) 决策 10）：承接者是 kyto 的实验台工具（`kyto@2ae223e:docs/bench/formats.md` 的 `power` 驱动 `lcus-1` 与 `kyto@2ae223e:docs/scope.md` 的 Rules every bench follows 一节），其中“接线与电气边界”“区分两个 USB 串口”两节等 kyto 写进 `docs/bench/` 并合并（kyto 0.1 的 MD-26，`kyto/0.1/H00/T03` 的[开工记录](../../progress/history/kyto/2026-11-21-h00-t03-start.md)把它记 DEFERRED、转 kyto 目标全集 0.3 的 B09，koine#581；koine 0.1 的 [发现登记](../../progress/projects/koine-0.1.md#发现登记) DD-36 随之记 DEFERRED，[已决定](../../progress/projects/koine-0.1.md#已决定) OD-D26），合并之后冻结并迁入归档。

## 接线与电气边界

LCUS-1 的 USB 接 Mac，为控制器供电并接收命令；继电器触点串联在 Pi 的 USB-C 低压供电通路中。此夹具使用 COM/NO，NC 留空：

```text
Mac USB ── LCUS-1 控制器（独立供电）
                      │ 控制继电器
电源侧 +5V 通路 ── COM ──/ ── NO ── Pi 5 USB-C 的 VBUS 通路
电源侧 GND  ─────────────────────── Pi 5 GND
                       NC 不接
```

这是供电路径示意，不是任意 USB-C 线缆的拆线教程。开关组件必须保留所需 CC/PD 协商与地连接，使应切断的 VBUS 通路全部经过触点；仅断开并联导线中的一根可能无法断电。不要仅按线色接线。UART 使用 TX/RX/GND，适配器 VCC 不接 Pi，核对没有其他供电路径。

COM/NO 吸合为上电，释放为断电；控制 USB 必须留在 Mac，不能依赖被切断的 Pi 供电。这里没有连接 Pi 的 J2 按钮接口：J2 干接点仅模拟按钮，释放按钮并不切断 USB-C 电源，不能充当冷断电证据。

Pi 5 的电源选型见 [平台供电约束](hardware-platform.md#电源散热与装配)。继电器外壳的 `10A @ 30VDC` 是触点标称，不自动成为整块 LCUS-1 PCB、端子、线缆和 USB-C 转接件的持续电流能力。本流程只涉及低压直流；整条路径的额定值、压降、发热和 CC/PD 行为需单独核验，启动成功不能证明 5A 满载能力。

## 区分两个 USB 串口

| 用途 | 此夹具的 USB 身份 | 设置 |
| --- | --- | --- |
| LCUS-1 控制器 | CH340，VID:PID `1a86:7523` | **9600-8N1**，无软/硬件流控 |
| Pi 调试 UART | FT232R，VID:PID `0403:6001` | **115200-8N1**，3.3V TTL，接专用三针口 |

设备节点会因重连改变，不能选择第一个 `cu.usbserial-*`。在 macOS 可用以下只读入口对应 USB 属性与 `IOCalloutDevice`，结合序列号（若有）、USB location 和实际接线核实；多个相同 CH340 时尤其需要区分。

```sh
ioreg -r -n 'USB Serial' -l -w0
ioreg -r -n 'FT232R USB UART' -l -w0
```

在 system 仓库（冻结在 `legacy/2026-11-03`，现行的工具见 kyto 的实验台工具）也可用 `.venv/bin/python scripts/serial_capture.py --list` 列出候选。用 `lsof` 检查选定设备的 `cu.*`、`tty.*` 两个别名，确认没有已有控制者；不要终止别人的采集会话。独占标记只能阻止后续打开，不能撤销已经打开的文件描述符。

## 开关命令

这是单通道串口协议，与 HID USB relay 的控制方式不同：

| 操作 | 发送的四个原始字节 | COM/NO |
| --- | --- | --- |
| ON / 上电 | `A0 01 01 A2` | 吸合、接通 |
| OFF / 断电 | `A0 01 00 A1` | 释放、断开 |

帧为起始字节、通道 `01`、状态和前三字节的低八位求和。发送二进制四字节，不发送 ASCII 文本 `A0 01 ...`，不追加换行。ON 是持续吸合，供电控制不能把它当短按脉冲自动紧接 OFF。只打开/关闭串口不代表已经发送开关命令。

下面示例在 `koine` 根目录运行，只使用系统 `python3` 的标准库。先按下一节完成运行状态/采集检查，再明确填写已识别的端口和动作；它会实际控制供电，不用于探测端口。端口占用检查与设备身份核对须在运行前完成。

```sh
LCUS_PORT=/dev/cu.YOUR_LCUS1
LCUS_STATE=on  # Use off only after the shutdown checks below.
python3 -B - "$LCUS_PORT" "$LCUS_STATE" <<'PY'
import fcntl
import os
import select
import sys
import termios
import time

port, action = sys.argv[1:]
frames = {'on': bytes.fromhex('A0 01 01 A2'),
          'off': bytes.fromhex('A0 01 00 A1')}
if action not in frames:
    raise SystemExit('Choose on or off explicitly')
fd = os.open(port, os.O_RDWR | os.O_NOCTTY | os.O_NONBLOCK)
original = None
exclusive = False
try:
    if not os.isatty(fd):
        raise SystemExit('Selected device is not a tty')
    fcntl.ioctl(fd, termios.TIOCEXCL)
    exclusive = True
    original = termios.tcgetattr(fd)
    configured = original[:]
    configured[6] = original[6][:]
    configured[0] = configured[1] = configured[3] = 0
    clear = termios.CSIZE | termios.PARENB | termios.CSTOPB
    for name in ('CRTSCTS', 'CCTS_OFLOW', 'CRTS_IFLOW', 'CDTR_IFLOW', 'CDSR_OFLOW', 'CCAR_OFLOW'):
        clear |= getattr(termios, name, 0)
    configured[2] = (configured[2] & ~clear) | termios.CS8 | termios.CREAD | termios.CLOCAL
    configured[4] = configured[5] = termios.B9600
    configured[6][termios.VMIN] = configured[6][termios.VTIME] = 0
    termios.tcsetattr(fd, termios.TCSANOW, configured)
    pending = frames[action]
    deadline = time.monotonic() + 2
    while pending:
        remaining = deadline - time.monotonic()
        if remaining <= 0 or not select.select([], [fd], [], remaining)[1]:
            raise TimeoutError('Relay command did not finish')
        try:
            count = os.write(fd, pending)
        except BlockingIOError:
            continue
        if count <= 0:
            raise OSError('Relay write made no progress')
        pending = pending[count:]
    termios.tcdrain(fd)
    print(f'COMMAND_SENT {action}: {frames[action].hex(" ")}')
finally:
    try:
        if original is not None:
            termios.tcsetattr(fd, termios.TCSANOW, original)
    finally:
        try:
            if exclusive:
                fcntl.ioctl(fd, termios.TIOCNXCL)
        finally:
            os.close(fd)
PY
```

本夹具没有经过验证的继电器状态查询或命令应答。`COMMAND_SENT` 只表示主机已发送，不能充当触点/电压遥测；不要移用其他 LCUS 型号的状态查询命令。结合 Pi 指示灯和新 UART 输出判断操作结果，串口静默或继电器灯亮本身都不是电源轨测量。

## 关机与冷启动顺序

1. **识别正在运行的系统。** 若为维护 Linux，先通过已建立的 SSH 连接执行 `sudo poweroff` 并等待停机；若为 Casxi 固定 RAM 诊断镜像，通过现有 UART 所有者请求新的 `?`/`CASXI_STATS`，确认没有待完成的写盘或更新。该查询不是通用关机命令；未来持久化负载必须先完成相应停机流程。EEPROM 写入/验证期间不得切电。
2. **发送 OFF。** 核对 Pi 指示和供电确已停止后才插拔卡。要验证无卡，记录用户实际拔卡确认；没有确认时不能按超时自动上电。
3. **保持断电至少五秒。** 这是本开发流程的冷启动间隔，不是实测电源轨放电时间。此时核对 TFTP 当前代、服务器地址和连接状态，停止其他自动控制者。
4. **先打开 Pi UART 采集。** 每次使用新的独占日志；完整硬件 runner 等待 `PORT_OPEN`，只读 recorder 则确认端口已打开。不要把 115200 的采集器指向 9600 的继电器端口。
5. **向 LCUS-1 发送一次 ON。** 按网络启动文档检查新鲜固件启动链、内核传输、build-id、READY 和运行响应。失败后先保存和检查日志，不自动无限重试开关。
6. **按任务要求结束。** 若要求关机，完成停机检查后发送 OFF，记录结果并保持断电；关机请求不暗含随后再次 ON。

每次会话保留两端 USB 身份、端口/设置、开关帧与时间、采集就绪时刻、断电间隔、启动包/发布代、是否插卡及原始 UART。原始产物放项目共享 artifacts 或 system（冻结在 `legacy/2026-11-03`，现行的工具见 kyto 的实验台工具）的产物目录，build 只保存结果和证据引用。没有硬件反馈的字段明确记为未测，不能用命令发送成功填充物理验收。
