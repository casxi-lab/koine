---
kind: adr
date: 2026-10-08
status: accepted
projects: [system, krepi, kyto]
relations:
  - {type: partially-supersedes, adr: ADR-0003, part: "第 1 项的板型"}
---

# ADR-0004：开发板改为 Raspberry Pi 5

- 日期：2026-10-08（America/Los_Angeles）。
- 状态：已采纳。
- 替代范围：原 Zero 2 WH 目标及 ADR-0003 第 1 项的板型；其余产品方向保留。
- 后续变更：2026-11-11 [ADR-0039](0039-kyto-form-families-and-cm5-platform.md) 按负责人 2026-11-11 的决定修订本 ADR：首版整机原型的基线由 Raspberry Pi 5 整板改为 CM5 加 kyto 自研载板，首个产品的两个形态族（横握手持直板与翻盖小本）都如此；开发板为 Raspberry Pi 5 整板与 CM5 加官方 CM5 IO Board 并用；krepi 0.1 与 kyto 0.1「HIL 首版」只用 Pi 5，CM5 从 krepi 与 kyto 的 0.2 起进入。BCM2712/RP1、自研 ARM64 微内核、不运行 Linux、保留平台固件加载与先模拟再真机的顺序不变。原文保留决策历史，正文不改。

## 决策与原因

casxi 的开发板与首版整机原型以 **Raspberry Pi 5 整板**为基线。用户基于 I/O、内存和计算能力作出调整，以承载 CAS、绘图、Python、本机形式化编译/运行/检查及多应用界面。Rust、自研裸机、不运行 Linux、独立仓库和先模拟再真机的顺序保持。

官方规格列出 BCM2712 四核 Cortex-A76，以及多个内存容量选项；Pi 5 还提供 USB、PCIe 和显示等接口。这些硬件资源为应用规模提供空间，但不代表自研系统已获得对应驱动、桌面运行时兼容性或性能保证。[Pi 5 产品规格](https://www.raspberrypi.com/products/raspberry-pi-5/)

## 影响与记录归属

采用 Pi 5 整板，重新适配 BCM2712/RP1、完整位宽地址、固件入口、供电、散热和机械结构；不继承 Zero 2 WH 的到货、接线或性能结论。保留平台固件加载自研 ARM64 微内核，Linux 用户程序兼容不改变内核选择。

通用 QEMU 验证先于新硬件范围的实机验收，QEMU virt 不作为 Pi 5 模型。单核探针仅为阶段证据，最终多核范围由 [ADR-0006](0006-required-multicore-parallelism.md) 明确；普通驱动的 EL0 边界遵循 [ADR-0005](0005-rust-microkernel.md)。

技术细节归 [平台契约](../architecture/hardware-platform.md)；到货澄清、旧排期和验收经过归 [Pi 5 历史证据](../../archive/progress/history/system/pi5.md)；当前配置及结果归 [System 项目](../../archive/progress/archive/system.md)。此 ADR 只记录平台选择，不维护测试状态或采购/写卡授权。
