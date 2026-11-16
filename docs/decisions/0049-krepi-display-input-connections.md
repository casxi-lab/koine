---
kind: adr
date: 2026-11-15
status: accepted
projects: [krepi]
relations:
  - {type: within, adr: ADR-0035, part: "决策 6–11"}
  - {type: within, adr: ADR-0033, part: "决策 16、18、20"}
  - {type: extends, adr: ADR-0035, part: "决策 9"}
  - {type: consistent-with, adr: ADR-0031, part: "决策 9"}
  - {type: consistent-with, adr: ADR-0041, part: "决策 23、24、29"}
delivers: ["krepi/0.1/F01/T04#D4", "krepi/0.1/F01/T04#D5"]
basis: [docs/proposals/krepi-display-input.md, docs/proposals/krepi-connections.md, progress/history/krepi/2026-11-15-f01-t04-decisions.md]
---

# ADR-0049：krepi 的开发显示路径、显示与输入驱动的形态、渲染路径的硬件一侧与连接方式

- 日期：2026-11-15（America/Los_Angeles）。
- 编号：0049。写入时 main 上最大的编号是 0048；开 PR 与合并前再核对一次。
- 状态：已采纳。规则以本 ADR 为准；`krepi/0.1/F01/T04` 批 4 的 krepi PR 合并后，对使用者以 krepi `docs/architecture.md` 的对应各处为准。
- 依据：负责人 2026-11-15 在协调会话中以结构化问题作答，分三组共 10 题，经过见[决策记录](../../progress/history/krepi/2026-11-15-f01-t04-decisions.md)。
  - 两份提案决策摘要的 6 项，即[显示与输入提案](../proposals/krepi-display-input.md)（下称提案一）的 3 项与[连接方式提案](../proposals/krepi-connections.md)（下称提案二）的 3 项，都取推荐。第 3 项负责人先问了 GPU 的时点，重问后取推荐。
  - 提案一的旋转（KD-191）与 D3 的不含项都取推荐。
  - 提案二前提核对第 2 条（KD-193）答“需要”：产品要一条用户可达的有线伴侣路径。负责人随后决定现在写本 ADR，USB 设备模式条件采纳（[旧编号对照](../../plans/krepi-id-migration.md#krepi01f01t04-d4-的停止条件读法2026-11-15)）。
- 关系：
  - 交付 `krepi/0.1/F01/T04` 的 D4、D5；D6 是 1 个 krepi PR。
  - 在 [ADR-0035](0035-krepi-storage-boot-device-trust.md) 决策 6–11 与 [ADR-0033](0033-kosmo-long-term-plan.md) 决策 16、18、20 之内，分界按[计划变更](../../plans/krepi-id-migration.md#随-kosmo-显示栈定位的计划变更2026-11-09)第 2–4 条。
  - 为 ADR-0035 决策 9 的可信基名单加一项，即决策 7。
  - 与 [ADR-0031](0031-kyma-kyto-hardware-line.md) 决策 9（R04 用开发显示与登记型号的 USB 键盘）一致。
  - 与 [ADR-0041](0041-kyto-long-term-plan.md) 决策 23、24、29 一致。USB 设备模式以 ADR-0041 的 DB84 被 kyto 改动为生效前提，本 ADR 不改 ADR-0041。

## 背景

任务行见 [0.1 计划](../../plans/krepi-0.1.md) `:248`，冻结判据与分母清单见[开工记录](../../progress/history/krepi/2026-11-15-f01-t04-start.md)。比较、来源与推断在两份提案中，这里只写规则。候选编号同提案：DD、DF、RP 属提案一，三种技术的推荐属提案二。决策 1–5 对应提案一，决策 6–8 对应提案二。

## 决策

### 显示与输入（提案一）

1. **开发显示路径（DD-1）。** QEMU 的开发显示设备是 `virtio-gpu-device`，即 virtio-mmio 上的 2D，回答 ADR-0035 `:82`。Pi 5 的开发显示是接在 HDMI0 上的显示器，经 HVS 与像素阀 0。
   - 不用固件帧缓冲：mailbox 服务拒绝分配帧缓冲的标签，ADR-0035 决策 11。
   - 交接：BCM2712 显示引擎的驱动在授出任何缓冲之前，经 mailbox 告知固件显示已交接（`NOTIFY_DISPLAY_DONE`，进显示驱动的标签清单），并关掉仍在运行的像素阀。固件缓冲在保留区之外时，按 ADR-0035 决策 10 隔离。
   - virtio-gpu 的槽与 VirtIO-blk 放在不同页，做不到时那一页保留 EL1 守卫（ADR-0035 决策 6）。
   - QEMU 设备没有硬件 vblank，显示设备服务按模式的刷新率用计时器生成 vblank 事件。
   - 交给 0.2「设备权限、输入与显示」实例化核对的：virtio-mmio 默认的 legacy 传输下能否驱动 virtio-gpu；无头采集（`screendump`）的前提；固件交接的实机核对（KD-99）。
2. **显示与输入驱动的形态（DF-1）。**
   - 显示按显示引擎分进程，各运行一个显示设备服务：Pi 5 上，HVS 连同像素阀与两路 HDMI 一个；每个启用的 RP1 DSI 各一个；QEMU 上，virtio-gpu 一个。两路 HDMI 共页，所以不按输出分。
   - 输入：每个 xHCI 一个主机驱动进程；每个 USB HID 设备一个类驱动进程，经 IPC 取报告，运行该设备的输入设备服务；RP1 I²C 上的键盘一个驱动进程。
   - 保留停止键可以是键盘的一个用法，由该键盘的类驱动识别；也可以是一根独立的 RP1 GPIO 线，持 GPIO 页的域把它的边沿转给一个与 USB 无关的 GPIO 按键驱动，后者运行自己的输入设备服务。识别长按的驱动把它直通 root supervisor（计划变更第 3 条）。独立线在 xHCI 驱动或 USB 设备卡住时仍有效。
   - 可信基按 ADR-0035 决策 9：显示驱动与 xHCI 驱动编程 DMA，整个进程在可信基；类驱动、I²C 键盘驱动与 GPIO 按键驱动不编程 DMA，不在。
   - 枚举时描述符的解析仍在 xHCI 驱动中。紧急路径（停止键的识别者及其通往 root supervisor 的能力）是否须进可信基，交 0.3「EL0 可信基可执行规格」定。
3. **渲染路径的硬件一侧（RP-1）。** 客户端与 kosmo 服务器的合成都在 CPU 上软件渲染，每个输出扫描一个平面。VideoCore VII 的 GPU 路径在 1.0 之后，与 kosmo 目标全集的 G03 对齐，不在 krepi 目标全集新增条目。出现下列任一情形时，另立 ADR 改取 VideoCore，并按 ADR-0033 决策 12 复核 kosmo 的 L7：
   - kosmo 或绘图应用在 Pi 5 上测得 3D 曲面达不到要求；
   - kosmo 把 G03 提到 1.0 之前。
4. **旋转（KD-191）。** 显示设备服务的输出枚举写明各输出的扫描硬件能做的变换：HVS 为 0°、180° 与镜像，RP1 DSI 没有。扫描硬件做不到的旋转，由 kosmo 在软件合成时执行。分界不改：计划变更第 2 条列出的驱动执行项（时钟、PHY、扫描 DMA 与模式切换）不含旋转。最小恢复客户端的预渲染位图按面板的原生方向准备，落点在 0.2 前复核中定。
5. **产品屏与键盘的接口假设（D3）。** kyto 的四份屏与键盘选型 ADR 取下面两句，器件参数以这些 ADR 为准。kyto 要用两句不含的路径时，先经计划变更或新 ADR 改本决策。
   - **显示接口**：krepi 的显示驱动覆盖 RP1 的 MIPI DSI，经 RP1 的扫描 DMA；DSI 面板的控制侧信道经 RP1 的 I²C 与 GPIO，由持页域转办。也覆盖 BCM2712 的 HDMI，经 HVS。不含 RP1 的 SPI 屏与 DPI。
   - **输入路径**：krepi 的输入驱动覆盖 RP1 xHCI 上的 USB HID，根口直连或经一级 USB 集线器，集线器驱动的版本落点由 0.2 实例化定。也覆盖 RP1 的 I²C 加一根 RP1 GPIO 中断，以及没有中断线时的 I²C 轮询。不含经 RP1 GPIO 的矩阵扫描，也不含 BCM2712 的 DWC2 口。保留停止键可以走独立的 RP1 GPIO 线。

### 连接方式（提案二）

“采纳”写明 krepi 交付什么、作什么用；产品上有哪些口由 ADR-0041 定。

6. **以太网（RP1）：采纳，用途限开发板与实验台。** 0.4「网络与 TLS」交付 Pi 5 与 CM5 板上的 RP1 以太网驱动，含 CM5 的 PHY，用于开发、0.4 的联网验收与 HIL。它不作产品的用户连接，因为产品没有对外口（ADR-0041 决策 23）。驱动已在 ADR-0035 决策 9 的名单中。
7. **Wi-Fi/蓝牙：采纳。**
   - 0.4 交付 CM5 板上的 Wi-Fi 驱动：CYW43455 经 `sdio2`，芯片固件随镜像，在 CM5 板上验收。它是产品上 CAP-17、CAP-20 的用户传输。
   - 蓝牙部分 1.0 前不交付，`BT_ON` 保持低；蓝牙硬件照旧（ADR-0041 决策 24），1.x 有使用者时另以 ADR 采纳。
   - Pi 5 上不交付，`WL_ON` 保持低。
   - ADR-0035 决策 9 的名单加“Wi-Fi 的 SDIO 主机驱动（`sdio2`，0.4「网络与 TLS」，只在 CM5 板上）”，在 0.3「EL0 可信基可执行规格」冻结之前。
   - 芯片固件算不算受信固件（KD-194）由 0.4 实例化定，krepi 的 `docs/security.md` 随之写明。
   - 天线选择由固件还是驱动设置，0.4 实机确认。关闭线读法的请求由 0.4 实例化纳入或拒绝。
8. **USB 设备模式：采纳，以 kyto 改 DB84 为生效前提。**
   - 负责人答复 KD-193：产品需要一条用户可达的有线伴侣路径。
   - USB 设备模式经 BCM2712 的 DWC2 采纳。生效前提是 kyto 经其计划变更或新 ADR 改 ADR-0041 的 DB84，以及 C19、C20 的规则，给 DWC2 一个用户可达的口。
   - 生效之后，0.4 交付设备模式驱动，它编程 DMA，届时加进 ADR-0035 决策 9 的名单；0.5「电脑伴侣与交换」的 IF-16 规格 ADR 选设备类。
   - 前提满足之前，DWC2 只作 usbboot 的服务口，设备模式驱动不排入任何阶段的实例化。

### 共同

9. **D5。** 本 ADR 的各项决定都不在 0.1 新增内核入口，新增的是 0.2 起与 0.4 起的 EL0 驱动与设备服务。
10. **kosmo 的复核。** 本 ADR 不触发 L4、L7、L8：
    - 事件形态不变；
    - 渲染路径与 kosmo 现行假设相同；
    - 扫描格式的集合不变。

    `kosmo/0.1/F00/T03` D5 吸收下列 L10 的输入：多个服务实例（每个显示引擎、每个 HID 设备的类驱动、I²C 键盘驱动与 GPIO 按键驱动各一个）、各输出的扫描格式与变换、生成的 vblank。

## 随附改动

同一提交：

- [目标全集](../../plans/krepi-target-scope.md)：分母清单 D4 的 71 行逐行处置，改写 25 行，逐行见决策记录。
- [接口清单](../architecture/interfaces.md)：IF-04、IF-05、IF-24 三行。
- [旧编号对照](../../plans/krepi-id-migration.md#krepi01f01t04-d4-的停止条件读法2026-11-15)：开工记录一条停止条件的读法。
- [0.1 状态](../../progress/projects/krepi-0.1.md)：KD-191 改为 RESOLVED，KD-193 改为 TRANSFERRED（DB84 的改动改归 kyto）。

ADR-0035 正文不改：名单的增项由本 ADR 决策 7 写明，名单在 0.3 冻结时汇总。

## 后果与复核条件

- kyto 的 `kyto/0.1/E00/T00`、`kyto/0.1/E00/T01`、`kyto/0.1/E00/T03`、`kyto/0.1/E00/T04` 的 D5 有了本 ADR 这一前提（决策 5）。横握还要等横握形态 ADR。
- 复核条件：
  - kyto 改 DB84 的计划变更或 ADR 合入时，决策 8 生效，0.4 的实例化排入设备模式驱动。
  - kyto 的四份选型 ADR 合入时，核对所选器件的接口仍在决策 5 之内（ADR-0031 复核条件）。
  - 决策 3 的两个触发之一出现时，另立 ADR。
  - 0.2「设备权限、输入与显示」实例化时，核对决策 1 交给它的三点与 KD-98（扫描缓冲的连续性）。
- 风险：
  - virtio-mmio 的 legacy 传输若不能驱动 virtio-gpu，要改 QEMU 命令行，并同时改 VirtIO-blk 的传输。
  - 闭源的无线芯片固件直接面对空口（KD-194）。
  - 在 kyto 改 DB84 之前，产品上用户可达的实时连接只有 Wi-Fi。
