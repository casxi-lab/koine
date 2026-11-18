# 低层证明试点：共享原语与机器语义

- 稳定提案 ID / 规格版本：`SYS-LOW-001` / 1。
- 责任仓库 / 支持配置：system 交付独立工具探测与有限指令证明；build 维护需求和跨层契约。AArch64 64 位、EL1、实际 soft-float 目标；本轮不改生产实现。
- 对应功能 / 证明任务：`system/M08/T00–T04`、`system/V03/T06`、`system/V04/T00`；不新增编号，不缩减既有关闭条件。
- 提案工作状态：实验设计；任务成绩以 [system 项目页](../../progress/archive/system.md) 为准。
- 需求依据：实际 CPU/console lease、开发分支的 transaction/publication/CPU-local 以及并发所有权契约；参见 [多核架构](../architecture/multicore.md)、[形式化架构](../architecture/kernel-formal-verification.md)。

## 需求与非目标

试点必须尽早发现安全 Rust 顺序证明无法连接真实低层行为的断点。工具返回成功、生成模型、顺序测试或反汇编相同都不能成为硬件/并发精化的替代证据。工具不支持先区分配置、实现限制与语义缺口，保留实际失败；不能把未证明的普通实现改列 TCB 来关闭任务。

