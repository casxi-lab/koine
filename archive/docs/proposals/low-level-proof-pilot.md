---
kind: proposal
id: SYS-LOW-001
status: superseded
decided_by: [ADR-0017]
---

# 低层证明试点：共享原语与机器语义

- 稳定提案 ID / 规格版本：`SYS-LOW-001` / 1。
- 责任仓库 / 支持配置：system 交付独立工具探测与有限指令证明；build 维护需求和跨层契约。AArch64 64 位、EL1、实际 soft-float 目标；本轮不改生产实现。
- 对应功能 / 证明任务：`system/M08/T00–T04`、`system/V03/T06`、`system/V04/T00`；不新增编号，不缩减既有关闭条件。
- 提案工作状态：实验设计；任务成绩以 [system 项目页](../../progress/archive/system.md) 为准。
- 需求依据：实际 CPU/console lease、开发分支的 transaction/publication/CPU-local 以及并发所有权契约；参见 [多核架构](../../../docs/architecture/multicore.md)、[形式化架构](../../../docs/architecture/kernel-formal-verification.md)。

## 需求与非目标

试点必须尽早发现安全 Rust 顺序证明无法连接真实低层行为的断点。工具返回成功、生成模型、顺序测试或反汇编相同都不能成为硬件/并发精化的替代证据。工具不支持先区分配置、实现限制与语义缺口，保留实际失败；不能把未证明的普通实现改列 TCB 来关闭任务。

| 需求 ID | 判断标准与正反例 | 真实入口 | 义务与验收 |
| --- | --- | --- | --- |
| LOW-R01 | 原样使用实际文件，固定配置、前后输入稳定；缺文件/漂移拒绝 | CPU、ExceptionFrame、console lease、Transaction、Publication | 提取与目标编译分别绑定源码、工具和输出；不修改生产代码 |
| LOW-R02 | 区分明确拒绝与表面成功的未知语义；无公理文件仍不自动接受 | `cpu::irq_mask/irq_restore`、`lease::available/claim/release` | 默认与显式展开 atomic 两次实际探测；未知 axioms 自动拒绝 |
| LOW-R03 | 使用实际目标指令执行原始机器模型，并设置阳性对照 | `cpu::stack_registers` 的连续三条 asm | 全量输入寄存器下的结果和内存/程序/NZCV/error frame；PC 增加 12；不包含 wrapper ABI 或取指连接 |
| LOW-R04 | 冻结规格对真实错误敏感；类型/工具错误不能代替反例 | 同上，在隔离副本将 x29 改成 x28 | 实际 Rust 变异→目标对象→opcode 模块类型检查→原定理语义拒绝 |
| LOW-R05 | 针对真实原子操作检查支持，不把顺序 load/store 当锁 | `Transaction::try_with`、Guard drop、`Publication::publish/get` | 编译实际 CAS/load/store，核对弱失败、排他借用、poison、发布读取；未连接的义务保持开放 |
| LOW-R06 | 本核 IRQ、共享内存、CPU 本地绑定各有独立环境义务 | Foreground、CPU-local initialize/with、Header bind/continuation | 固定 DAIF/MPIDR/TPIDR、别名、初始化、映射、coherency 前提及建立者；本轮为源码审查与契约 |
| LOW-R07 | 试点收据不能成为 required/整核/二进制接受 | `verification/low-level/probe.py` | `formal_acceptance=false`；要求完整 scope proof 时非零退出；不能添加 accepted primitive axioms |

非目标包括整套共享等待注册表、调度/回收协议、完整 Rust ABI、链接后内核、异常向量、MMIO、页表/TLBI、Pi 5 与 SMP 硬件证明。它们仍归 V01–V04 与 M08 原有任务。实际行为缺陷若出现，按既定独立契约形成生产修复、负例和影响重验；本轮不把工具拒绝误报为生产缺陷。

## 独立规格与设计

寄存器捕获块以进入该三指令块时的架构状态为输入：所有 64 位 SP/x29/x30 和其余 LNSym 状态任意，输出 x9=SP、x10=x29、x11=x30，程序/内存/NZCV/error 不变，PC 按 64 位加法推进 12。模型执行无异步异常插入；这不是把 wrapper 创建栈帧之前的调用者寄存器误当本块输入。证明直接使用上游解码和指令执行定义；opcode 从当前实际对象对应连续位置生成，规格不从运行结果反向生成。

IRQ masking 的待证契约是 EL1 当前 CPU 的完整 DAIF 快照、设置 I 位及原样恢复；不能推定跨 CPU 排他，不能替代数据完成屏障。快照只能由同一执行上下文产生和恢复，调用者保持 CPU 归属、嵌套和 callback 有界约束。

Transaction 的状态 0/1/2 分别为可用/占用/poison；成功的 weak CAS 才授予唯一可变借用，真实值通过不可逃逸的高阶 callback 使用。失败含允许的伪失败，不暴露值、不旋转；正常完成 Release 回 0，unwind Release 置 2，abort 不解除。初始化 raw pointer 的完全独占时期必须终止后才能共享。Publication 在唯一成功 CAS 后初始化全值，Release 标记完成；Acquire 看见完成后才能读取，且不 reset、不复用。上述是要与真实共享内存连接的需求，尚不以单线程模型作为证明。

CPU-local 需每核独占、初始化一次、永久有效的精确槽，MPIDR-to-slot 与 TPIDR 匹配，DAIF 排除本核 IRQ，所有选用地址空间保留一致特权映射。另需 boot/coherency 建立者保证参与 CPU 的 Normal、Inner Shareable、对齐和属性一致。原子次序不能自行建立物理环境。

## 生产配置与后续对应契约

设计来源按 system 的已提交 `cb2a8d7e1568293e42b00328a0afe614d2ec8889` 固定；共享原语继续使用前述 `c214bb6`。精确文件、配置差异和义务承担者见 [生产来源与对应分配](../research/low-level-proof-feasibility.md#生产来源与对应分配)。此补充只记录源码审查，不扩展旧 probe 收据的输入或证明结论。

生产 `Cargo.toml` 的 release 为 O2、LTO、单 codegen unit、debug=2、panic=abort；目标为 `aarch64-unknown-none-softfloat`，`.cargo/config.toml` 另规定静态重定位、frame pointer 和 SHA-1 build-id。实验独立 rustc 的 O3 relocatable object 未使用该 Cargo/LTO/链接流程，不能代表这些生产优化。`stable` 只是生产工具选择标签；交付对应必须另固定实际 rustc/LLVM、target 默认特性、sysroot、链接器与全部 flags。实验记录的 `b940084d7eb6a299eb4bfeb8e34901bc051e7ac4` 不替所有生产配置建立这个绑定。

`V04/T01` 承担优化、Rust ABI/外部调用、asm 约束、EL1/EL0 入口、结构布局、重定位与最终链接对应；`V02/T02` 承担上下文/异常接口的源级前后条件，`V03/T03–T04` 承担共享内存与跨核组合。QEMU/Pi 5/EL0 的链接脚本、特权映射、FP/SIMD 汇编扩展和固件进入条件分别列出；soft-float 不意味着系统没有用户 FP/SIMD 汇编。未证明的内核汇编和链接实现保留为 OPEN 实现义务，不改列可信项以关闭 T01。

临时工具信任包括本机编译/解析工具、安装的目标标准库和 Lean 运行库；硬件环境信任包括选定 ISA 符合性与入口固件条件。每项来源、使用层与失效影响必须进入发布证明包；完整供应身份由 `V00/T02`、精确发布制品绑定由 `V04/T02` 承担。这些环境假设不能替代 Rust→机器码、共享原语或用户隔离的对应证明。

## 依赖、变更与证明方案

system 的 `verification/low-level/contract.json` 固定实际输入、工具版本、指令证明与剩余义务；本实验不登记到 `targets.json` 或既有功能准入的 accepted 目标。新机器级证明只支撑明确列出的指令块；将其用于源级结论前，需要把 Aeneas 状态关系、Rust inline-asm 约束、ABI 及目标取指/异常连接起来。

主线仍为 Lean+Aeneas 的实际安全 Rust 精化。共享原语须另有能够表示共享 heap、原子事件、别名及 happens-before 的语义层；接入 Lean 的接口契约须由真实实现对应证明支撑，不能只有外部公理。机器层候选先在真实指令探测中证明支持，再决定扩展现有模型还是评估其他架构语义。新增模型能力需要独立规格/解码/执行审查和实际负例；不是修复提取报错后直接宣布弱内存问题解决。

本轮复用固定 Aeneas 安装进行观测，独立安装 LNSym 所需旧 Lean，隔离缓存，不更改已验收 Lean 4.31 工程。变更实际文件、模型、编译器、目标配置或公理策略后重新探测；正式纳入 required 前另做完整工具资格和变化失效检查。

## 验收与后续条件

本轮交付可复现源码→目标对象→原模型解码/执行、受限指令证明、公理审计、真实变异、失败分类和机器语义差距分配。`V03/T06` 原条件要求代表共享 guard/原子发布/IRQ 或页表原语的可检查对应；寄存器块的正向能力与失败证据不足以关闭这些核心缺口。`V04/T00` 只验方法探测与 TCB/语义契约，不关闭 T01 的源到二进制对应。

QEMU/真机/完整 required 重验不由本实验继承历史成绩；本轮未运行者明确记 NOT RUN。具体观测及继续采用条件见 [研究记录](../research/low-level-proof-feasibility.md)；开发约束见 [证明开发规范](../../../docs/governance/proof-development.md)。
