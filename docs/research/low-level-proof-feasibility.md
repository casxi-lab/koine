# 真实低层原语与机器语义可行性

本研究采用 [SYS-LOW-001](../proposals/low-level-proof-pilot.md) 的独立契约，服务 `system/V03/T06` 与 `system/V04/T00`。它提前暴露顺序 Rust 精化与 SMP/架构之间的断点；主线仍为 Lean+Aeneas。任务状态仅维护在 [system 项目页](../../progress/projects/system.md)。

## 实际范围与证据层次

system 形式化分支的 CPU、ExceptionFrame 和 console lease 按整文件原样引入临时 harness。主开发分支 `c214bb654dacd0c3a4ae962b4b7ebabe31095c71` 的 `src/smp/transaction/mod.rs`、`src/smp/publication.rs` 也原样编译；同时审查 Foreground、CPU-local、Header 与并发所有权契约。开发 checkout 后续提交不扩大范围：收据分别记录其当前 HEAD、固定来源 commit 和实际文件 hash，选定文件不一致就拒绝。没有把这些生产文件移植到形式化分支。

实际运行入口是 system 的 `verification/low-level/probe.py`。本次完成的实际观测如下；文件只记录有限证据，不用安装成功或中间编译代替完整原语对应。所有试点收据保持 `formal_acceptance=false`，独立于已验收的等待 required 门。

| 层次 | 能建立的证据 | 不能由此建立 |
| --- | --- | --- |
| Charon 真实源提取 | 输入、MIR/sysroot、配置与 LLBC 产物身份 | Aeneas 支持、Rust UB 不存在、汇编语义 |
| Aeneas 默认和显式 atomic 展开 | 精确失败位置、未知声明审计 | 外部 axiom 的真实共享内存行为 |
| AArch64 目标对象 | 实际优化后指令、符号和重定位、输入绑定 | 编译正确、最终 ELF 布局、全内核对应 |
| 固定 LNSym 解码与执行 | 原始语义能否解码实际指令；受限块性质 | DAIF/弱内存/MMIO/cache 等缺失语义或硬件 |
| 实际 Rust 指令变异 | 正确生成与类型检查后，冻结寄存器契约拒绝 | 所有错误都能被发现、完整并发负例覆盖 |

## 已定位的语义问题

实际 `irq_mask/irq_restore` 的 LLBC 保留 InlineAsm，而当前 Aeneas 后端拒绝该节点。不能通过把 asm 替换成空操作修好证明；正确处理需要真实 EL1 系统寄存器状态、异常屏蔽语义及编译器约束的对应。

默认 preset 下，实际 console lease 可能生成 Lean 并以成功码结束，但 Atomic 类型和 load/store/new 为未知 axioms。生成出的纯函数签名没有提供并发共享 heap 和原子事件模型，因此自动拒绝。显式要求展开 `core::sync::atomic` 后，当前完整 MIR 链进入 intrinsic 常量类型并报不支持；这一步区分默认 opacity 与更深工具边界。修复 intrinsic 类型翻译仍不等于已有 happens-before、UnsafeCell 或弱内存精化。

实际 Transaction/Publication 的对象中有 LDAXRB/STXRB、LDARB/STLRB 等指令，证明路径必须覆盖成功、失败、伪失败、普通内存初始化和 Release/Acquire 可见性。console lease 的 load/store 协议只承诺单 CPU 排他，不可提升为 shared guard。真实 guard 的高阶 callback 与 Drop poison、panic-abort 保留状态也不能在简化模型中删掉。

固定 [LNSym 源码](https://github.com/leanprover/LNSym/tree/5c05220ff970e3bdd7813ad0c9ef3741522c8b92) 提供原生 Lean 的解码和执行定义。当前实际 DAIF 与 acquire/release/exclusive 指令的支持由自动生成的 Lean 检查判断，保留缺失结果。正向小切片使用实际 `stack_registers` 的 SP、x29、x30 复制块；它有真实对象绑定和全输入寄存器证明，不通过手写“IRQ 已关闭”模型绕过缺失的机器行为。LNSym 的状态是平坦字节内存和分离的程序，不自动代表页表、异常或弱内存平台。

## 本轮实际执行

2026-10-12 08:13:29–08:14:33 UTC 的最终实验收据为 system 的 `artifacts/formal/low-level/20261012T081329.841898Z/receipt.json`，SHA-256 `8520be4d9eb766bd7de1d809b4b9ecf53d91ee60ce2d04f3882c8e9d134cff3e`。归档目录按实际开始时间命名，原始收据的执行目录/命令路径保留运行时记录。状态为 `FEASIBILITY_SCOPED_WITH_GAPS`，`formal_acceptance=false`；本次以 `--require-proof` 执行，进程按预期 exit 2，拒绝把不完整 scope 当成正式接受。

- 16 个选定源/配置输入、67 个工具/上游语义输入前后 hash 一致。实际开发 checkout 为 `820c8eac983a032f631913a0c2fec5f844adcbcd`，所选文件与固定 `c214bb6` 来源一致；其后新增 IRQ 功能不在此 scope。
- 实际 CPU/lease 与 SMP 两组目标对象编译通过。5 组 Charon 提取成功；IRQ 被 Aeneas 明确拒绝，默认 atomic 的 5 个外部声明被自动拒绝，透明 atomic 被 intrinsic 类型限制阻止，单独的 Transaction 与 Publication 均在真实 raw pointer dereference 处失败。
- 原始 LNSym 的 59 个模块在独立缓存中从源码编译；13 个实际低层指令实例的解码缺失由 Lean 检查，3 个实际捕获指令为阳性对照。
- 捕获块的 7 项定理（3 个逐指令对应、组合结果、memory/program/NZCV/error/PC frame、其它 GPR、SFP frame）通过，全部仅依赖 `propext`、`Classical.choice`、`Quot.sound`；未使用 `sorryAx` 或新增硬件公理。
- 实际 Rust asm 的 x29→x28 负例经目标编译与 opcode 模块类型检查成功，冻结的寄存器定理给出单一语义拒绝。13 项工具回归通过，覆盖未知声明、非证明生成、错误分类、绑定和缺失公理审计；它们不是内核证明数量。

本轮没有重跑等待 required、整个功能 runtime gate、QEMU 或真机，不继承这些历史产物的运行结论。寄存器块仍不关闭完整 Rust ABI/取指/异常连接，更不关闭真实 IRQ 或 shared guard 的证明。

## 机器语义与 TCB 分配

| 差距 | 承担方式 | 当前边界 / 下一步义务 |
| --- | --- | --- |
| 需求到独立规格 | 独立需求与规格审查、见证、真实负例 | 规格不能由现有实现的输出反向定义；范围保持可追踪 |
| 纯安全 Rust 到提取函数 | Lean+Aeneas 实际源精化；固定提取链 | 既有等待/引用结论仅在各自 scope；新 unsafe/atomic 不继承 |
| mutable/共享别名和初始化 | 需状态/所有权语义与实际 UnsafeCell 证明 | 独占 callback、初始化完成、无逃逸、poison、回收尚需对应 |
| Rust 原子模型 | 需并发事件、内存位置、次序与原子性精化 | Acquire/Release 的跨线程关系不能替换为普通串行变量；weak CAS 可伪失败 |
| Rust 模型到 AArch64 内存模型 | V04/T01 的 OPEN 对应义务，采用可检查证明或逐制品翻译验证；V03/T03 连接原语 | LL/SC 与 LSE 配置、地址/对齐、普通内存与原子交互必须一致；实验暂时信任编译器不关闭该义务 |
| inline asm 与系统寄存器 | 需真实指令语义和寄存器/flags/内存 clobber 对应 | DAIF、MPIDR、TPIDR、ISB、异常和本核归属独立建模 |
| ABI、目标配置与布局 | 固定编译/优化/目标特性并逐层连接 | 实验 soft-float、O3、abort、静态重定位、frame pointer；无隐含 target-cpu；tuple ABI/栈/返回未闭合 |
| LLVM/链接到最终制品 | V04 后续二进制对应/翻译验证 | relocatable object 的 hash/反汇编不是最终 ELF 或优化正确性证明 |
| 机器模型到处理器 | ISA 模型及硬件符合性的明确环境边界 | 需固定架构版本/特性、内存属性、固件入口；模型执行不证明硅片正确 |
| cache、TLBI、MMIO、DMA | 实际架构/设备协议及平台义务 | 不能把普通平坦 RAM 的 load/store 证明挪用到设备/页表 |
| Lean checker 和工具供应 | 固定版本、来源、源码/二进制身份、公理审计 | 本试点用 LNSym 自带旧 Lean，与 Lean 4.31 证明主线隔离；跨版本/命名空间连接不默认为已证 |
| 脚本、对象解析和取样绑定 | 小脚本可复现记录、拒绝测试、独立审查 | 脚本/objdump 仍为该绑定的可信工具；未形成认证 ELF parser 或形式化取指链 |

工具身份由收据记录：目标 Rust `b940084d7eb6a299eb4bfeb8e34901bc051e7ac4`，Charon 与 Aeneas 沿用 system 当前固定安装；LNSym `5c05220ff970e3bdd7813ad0c9ef3741522c8b92` 和其 Lean `nightly-2024-10-07`。实验分别进行 host MIR 提取和 AArch64 对象编译，没有宣称两个中间表示已经对应。既有固定工具资格不因本次观测扩展到新类型/指令。

Rust 对 ordering 和 asm 的语言约束分别见 [atomic Ordering](https://doc.rust-lang.org/std/sync/atomic/enum.Ordering.html) 与 [inline assembly](https://doc.rust-lang.org/reference/inline-assembly.html)。实际 core 源与编译器版本仍按项目固定输入；在线文档不是固定工具链的替代物。

## 生产来源与对应分配

本节补齐 `V04/T00` 的设计契约。2026-10-12 只读核对下列 25 份生产文件，均与 system 本地已提交 `cb2a8d7e1568293e42b00328a0afe614d2ec8889` 逐字一致；共享/CPU-local 的来源仍是前述 `c214bb6`。链接采用仓库的固定提交路径，提交在本地存在不等于已经推送或部署。这里的源码审查不属于 08:13 的 probe 执行：该收据只对应原有 16 项输入与 67 项工具观察，未重新生成、扩展或替换。

| 配置层 | 实际来源及已固定设计事实 | 与 probe 的差异 / 后续承担 |
| --- | --- | --- |
| Rust/Cargo 配置 | [Cargo.toml][src-cargo] 的 release 为 `opt-level=2`、`lto=true`、`codegen-units=1`、`debug=2`、`panic=abort`；[rust-toolchain.toml][src-toolchain] 选择 `stable`、soft-float target 和 rust-src/llvm-tools；[cargo.sh][src-launcher] 优先仓库私有工具，否则用当前 PATH | probe 固定具体 rustc commit，直接 O3 `--emit=obj`，未启用生产 Cargo/LTO。生产 `stable` 不构成版本锁；V04/T01 对精确编译器/LLVM、优化与目标默认特性建立对应，V00/T02 固定供应，V04/T02 绑定实际执行参数 |
| 目标与链接 flags | [.cargo/config.toml][src-config] 的 `aarch64-unknown-none-softfloat` 采用静态重定位、强制 frame pointer、`--build-id=sha1`；没有显式 target-cpu/target-feature override | probe 没有最终链接/build-id；默认 CPU/特性必须随实际 rustc target 定义固定，不能由软浮点名称推出全部 ISA。V04/T01 检查优化后指令与声明特性，V04/T02 拒绝额外环境 flags 或配置漂移 |
| 功能配置选择 | [build.sh][src-build] 为 QEMU 默认 release；[build-physical-kernel.sh][src-physical] 加 physical-kernel-test/可选 cached-physical；[build-pi5-kernel.sh][src-pi5-build] 选择 pi5-kernel 与缓存/RP1/驱动/存储组合；[board/mod.rs][src-board] 选择实际 BSP 并拒绝冲突组合 | 这些组合没有被 probe 遍历或证明。V04/T01 为每个可发布 profile 建立独立对应；V04/T02 记录精确 features，M08 的硬件/多核门分别验收 |
| 链接与内存布局 | [build.rs][src-build-rs] 选择脚本；[QEMU link.ld][src-qemu-link] 的 RAM 起点 `0x40200000`；[Pi 5 kernel/link.ld][src-pi5-link] 起点 `0x80000`；两者区分 RX/R/RW LOAD、KEEP 启动/向量、NOLOAD BSS/栈及边界 ASSERT；[root/link.ld][src-root-link] 单独规定 EL0 `0x31000000` 布局 | V04/T01 证明或翻译验证 section/符号地址、重定位、对齐、BSS/栈初始化、W^X 与实际访问的关系。链接 ASSERT、ELF 检查和 hash 是检查证据，不能代替语义对应；Pi 5 ELF→flat image 的 objcopy/加载关系也保持 OPEN |
| Rust 依赖与嵌入客户制品 | [Cargo.lock][src-lock] 在该快照只列 casxi-system；[bootbundle.py][src-bundle] 与 build.rs 管理嵌入用户制品 | 没有 Cargo 第三方依赖不表示没有 core/compiler_builtins、链接器或嵌入输入。V04/T01 区分特权可执行代码与 EL0 客户数据；后者应用逻辑不纳入内核功能证明，但装载/地址边界与交互仍需 V02/T02。V04/T02 固定 bundle 和依赖清单 |

| 接口 / 语义差距 | 精确生产来源 | 对应方法、建立者与未完成边界 |
| --- | --- | --- |
| 普通 Rust 调用与 inline asm | [cpu.rs][src-cpu] 的 stack_registers/irq_mask/irq_restore；所有 Rust tuple 返回、asm 输入输出与 clobber | V04/T01 将 Rust 值、寄存器/栈和指令块前后状态连接，覆盖函数 prologue/epilogue、调用者及取指。现有三指令定理仅以块入口状态为前提；跨 Lean 版本/namespace 的复用也需可检查连接 |
| 异常帧与 C ABI | [exception.rs][src-exception] 的 `repr(C)` ExceptionFrame，size=304、elr offset=256、vector offset=288；[kernel_vectors.S][src-vectors] 的保存/恢复；[entry.rs][src-entry] 装入向量与启动汇编 | V02/T02 证明异常入口/返回的寄存器、SP、ELR/SPSR 和用户边界前后条件；V04/T01 对接实际汇编偏移、extern C 调用、栈有效区间与异常插入。静态 layout assert 不是该对应证明 |
| 完整用户上下文 | [context.rs][src-context] 的 `repr(C, align(16))` UserContext，size=816，GPR/TLS/FP/SIMD 字段；[context/entry.S][src-context-entry] 的 x19–x30、SP/TLS/DAIF/CPACR 与用户向量保存恢复 | V02/T02 与 V04/T01 连接 AAPCS64 所需寄存器/16 字节栈约束、Rust extern C 边界、EL0/EL1 continuation 和真实 FP/SIMD 指令。汇编显式启用 fp/simd，不可从内核 soft-float 推断这些路径不存在；当前串行返回 SP 与未来 CPU-local 迁移另由 V03/T03–T04 验收 |
| 启动到 Rust 的入口 | [boot.S][src-boot] 要求 QEMU virt/EL1h/MMU-cache off；[Pi 5 boot.S][src-pi5-boot] 接受既定小端 EL1/EL2 物理入口；[boot_el1.S][src-el1] 设置 EL1 环境；[entry.rs][src-entry] 提供 Rust 入口 | 固件/模拟器保证声明的初始 EL、内存可用区与加载位置，属于环境前提。BSS 清零、栈建立、次核停驻、特权寄存器设置到 Rust 前提的实现仍由 V04/T01 证明，不作为可信普通代码绕过；新 SMP 启动不得继承单核前提 |
| 裸指针、外部符号与内存属性 | [mmu.rs][src-mmu] 的 linker extern symbols/asm、[boot_memory.rs][src-boot-memory] 的启动内存关系；CPU-local/Transaction/Publication 另固定于 c214bb6 | V02/T00–T02 建立有效/对齐/初始化区间、provenance/别名、映射和 usercopy 条件；V03/T03–T04 建立共享 UnsafeCell 排他借用、初始化发布、callback 无逃逸、poison 与 Acquire/Release 的真实内存关系；V04/T01 连接裸指针/符号/原子/屏障到机器访问。调用者和启动适配必须证明其承担的前提 |
| 架构/设备环境 | 上述启动、BSP、MMU 和并发契约规定的 EL、地址空间与 Normal/shareable/coherency；外部 firmware/设备提供进入条件和响应 | ISA 模型符合性、硅片/固件按声明工作是明确环境信任；模型不证明硬件。内核设置 cache/TLBI/MMIO/DMA/中断的代码仍分别归 V02/T01、V02/T03、V03 和 V04/T01，缺少这些实现证明不得通过扩大环境假设关闭 |

### 工具来源与供应信任

实际执行采用收据中的 target rustc `b940084d7eb6a299eb4bfeb8e34901bc051e7ac4`、objdump、本地固定 Charon/Aeneas 安装、LNSym 固定 Git commit 与其旧 Lean。LNSym 的 59 份实际导入源码重新编译，工具二进制有该次取样 hash；它们不自动证明构建来源或模型符合 Arm ISA。Lean 内核/三项允许公理和被导入库是逻辑与工具信任边界；未来增补系统寄存器/弱内存语义须单独审查，不能使用新增外部 primitive axiom 来关闭实现义务。

旧 probe 的 67 项观察没有完整封存目标 `libcore`/`compiler_builtins`、rustc/LLVM 动态运行库、旧 Lean 的标准库/runtime、最终链接器或固件。它暂时信任本机所选安装的对应组件、对象解析和脚本按预期运行；破坏这些假设会破坏源码→对象→opcode 的绑定或 Lean 检查可信性。V00/T02 承担完整安装供应/资格，V04/T02 在实际 release 构建中固定工具、库、脚本、配置、嵌入制品和二进制，并检测变化。新的身份清单不能追溯声称旧实验已经对这些未取样组件做过哈希检查。

host MIR 的 Rust/stdlib/Aeneas 配置与 target rustc/AArch64 配置没有已证等价关系。V04/T01 的关闭条件明确保留两者及优化/链接的可检查对应义务，采用对应证明或逐制品翻译验证；在研究阶段信任编译器只允许解释本次试验，不能关闭这项任务。Rust ABI、布局、原子弱内存及特权 asm 的实现缺口同样不转列 TCB。

因此，本设计契约已给出实际配置与来源、各层语义差距、明确环境信任和后续承担任务，并有真实方法探测支撑；V04/T00 的设计范围可独立评审。V04/T01–T03 和 V03/T06 仍按原计划验收，T00 的设计完成不增加任何机器对应或发布证明声明。

[src-cargo]: https://github.com/erthoaers/casxi-system/blob/cb2a8d7e1568293e42b00328a0afe614d2ec8889/Cargo.toml
[src-lock]: https://github.com/erthoaers/casxi-system/blob/cb2a8d7e1568293e42b00328a0afe614d2ec8889/Cargo.lock
[src-config]: https://github.com/erthoaers/casxi-system/blob/cb2a8d7e1568293e42b00328a0afe614d2ec8889/.cargo/config.toml
[src-toolchain]: https://github.com/erthoaers/casxi-system/blob/cb2a8d7e1568293e42b00328a0afe614d2ec8889/rust-toolchain.toml
[src-launcher]: https://github.com/erthoaers/casxi-system/blob/cb2a8d7e1568293e42b00328a0afe614d2ec8889/scripts/cargo.sh
[src-build]: https://github.com/erthoaers/casxi-system/blob/cb2a8d7e1568293e42b00328a0afe614d2ec8889/scripts/build.sh
[src-physical]: https://github.com/erthoaers/casxi-system/blob/cb2a8d7e1568293e42b00328a0afe614d2ec8889/scripts/build-physical-kernel.sh
[src-pi5-build]: https://github.com/erthoaers/casxi-system/blob/cb2a8d7e1568293e42b00328a0afe614d2ec8889/scripts/build-pi5-kernel.sh
[src-build-rs]: https://github.com/erthoaers/casxi-system/blob/cb2a8d7e1568293e42b00328a0afe614d2ec8889/build.rs
[src-qemu-link]: https://github.com/erthoaers/casxi-system/blob/cb2a8d7e1568293e42b00328a0afe614d2ec8889/link.ld
[src-pi5-link]: https://github.com/erthoaers/casxi-system/blob/cb2a8d7e1568293e42b00328a0afe614d2ec8889/src/board/pi5/kernel/link.ld
[src-root-link]: https://github.com/erthoaers/casxi-system/blob/cb2a8d7e1568293e42b00328a0afe614d2ec8889/src/root/link.ld
[src-board]: https://github.com/erthoaers/casxi-system/blob/cb2a8d7e1568293e42b00328a0afe614d2ec8889/src/board/mod.rs
[src-bundle]: https://github.com/erthoaers/casxi-system/blob/cb2a8d7e1568293e42b00328a0afe614d2ec8889/scripts/bootbundle.py
[src-cpu]: https://github.com/erthoaers/casxi-system/blob/cb2a8d7e1568293e42b00328a0afe614d2ec8889/src/arch/aarch64/cpu.rs
[src-exception]: https://github.com/erthoaers/casxi-system/blob/cb2a8d7e1568293e42b00328a0afe614d2ec8889/src/arch/aarch64/exception.rs
[src-vectors]: https://github.com/erthoaers/casxi-system/blob/cb2a8d7e1568293e42b00328a0afe614d2ec8889/src/arch/aarch64/kernel_vectors.S
[src-entry]: https://github.com/erthoaers/casxi-system/blob/cb2a8d7e1568293e42b00328a0afe614d2ec8889/src/entry.rs
[src-context]: https://github.com/erthoaers/casxi-system/blob/cb2a8d7e1568293e42b00328a0afe614d2ec8889/src/arch/aarch64/context.rs
[src-context-entry]: https://github.com/erthoaers/casxi-system/blob/cb2a8d7e1568293e42b00328a0afe614d2ec8889/src/arch/aarch64/context/entry.S
[src-boot]: https://github.com/erthoaers/casxi-system/blob/cb2a8d7e1568293e42b00328a0afe614d2ec8889/src/boot.S
[src-pi5-boot]: https://github.com/erthoaers/casxi-system/blob/cb2a8d7e1568293e42b00328a0afe614d2ec8889/src/board/pi5/boot.S
[src-el1]: https://github.com/erthoaers/casxi-system/blob/cb2a8d7e1568293e42b00328a0afe614d2ec8889/src/arch/aarch64/boot_el1.S
[src-mmu]: https://github.com/erthoaers/casxi-system/blob/cb2a8d7e1568293e42b00328a0afe614d2ec8889/src/mmu.rs
[src-boot-memory]: https://github.com/erthoaers/casxi-system/blob/cb2a8d7e1568293e42b00328a0afe614d2ec8889/src/boot_memory.rs

## 与并发主线的连接顺序

1. 保留现有 Lean+Aeneas 的纯顺序实现证明；SMP 协议的所有权、身份、预算和生命周期状态也可先作明确有限的安全逻辑切片，但不能据此接受真实共享内存访问。
2. 对一个真实 Transaction 或 Publication 冻结共享 heap/action 接口：成功/失败原子点、callback loan、poison、初始化和 frame，列出环境建立者；先选择能表示这些行为的方法，再要求源或机器实现对应。
3. 对真实 IRQ/CPU-local 架构适配建立 DAIF/MPIDR/TPIDR、异常与内存属性的连接；仅补 parser、展开 intrinsic 或声明外部公理都不足。若扩展 LNSym，需对照权威 ISA 语义审查整个新增状态与操作，另做负例；若评估其他机器语义，先重复本次真实 opcode 探测再选择。
4. 组合 sequential invariant、并发原语与架构前提，验证实际共享入口；由 M08 独立进行 1/2/4 CPU 软件/硬件门。最后推进完整 ABI、链接、向量和制品对应。

本次可以确认工具与语义的具体缺口，并给出一块真实指令的正向能力样例；它没有证明这条完整路线不可能，也没有证明弱内存部分已可直接沿用顺序 Aeneas。`V03/T06` 的核心低层对应要求保持开放；`V04/T00` 可按本契约与实际探测证据评审，T01–T03 原有范围不变。
