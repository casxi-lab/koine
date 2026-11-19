# System 历史证据：内存、用户态与上下文

归档于 2026-10-09（America/Los_Angeles）。以下保留原日期、编号、检查点措辞及限定结论；“当前”“下一步”均指记录当时。最新状态以 [System 项目](../../archive/system.md) 为准，编号迁移见 [对照表](../../../plans/id-migration.md)。

## 历史检查点 M05-C 完整上下文完成限定验收

2026-10-08，system 提交 `f748e3f8c82be3414a87671005d276d7a05ce0cc`，分支 `feat/user-address-spaces`。**M05-C COMPLETE / PASS，限定 QEMU virt/Cortex-A76、单核与固定链接负载。** M05 整体保持 IN PROGRESS，下一工作包为 M05-B；本次不表示调度器、任意应用或 Pi 5 已可用。

`src/arch/aarch64/context/` 提供 816 字节、16 字节对齐的内部上下文：x0–x30、SP、ELR/SPSR、TPIDR_EL0/TPIDRRO_EL0、全部 q0–q31 的 128 位内容、FPCR/FPSR。地址空间和 ASID 继续由执行域独占。内核保持 softfloat，默认 FP trap；只为已配置域启用用户 FP，切换时主动保存/恢复，返回控制器前清零向量和浮点控制状态并恢复内核 TLS/CPACR。没有 lazy FP、SVE/SME 或公共上下文 ABI。

执行管理器新增一次性配置、只读状态副本和暂停接口。真正返回启动栈与永久根后，暂停才释放 CPU 引用并把 Running 变为 Ready；页、ASID 和对象身份保持。退出/故障才进入终态，Dead 与 stale 句柄不能恢复。非法 PC/SP/PSTATE 被拒绝；故意将用户 SP 置零再暂停会只终止该域，内核继续运行。这不覆盖坏 EL1 SP、紧急栈或嵌套异常恢复。

新 `>` 诊断交错运行两个独立用户域，使用 SVC 与实际定时 IRQ 暂停；每次 IRQ 暂停检查 timer count 确实增加、无 spurious/unexpected 增量。所有 GPR、NZCV、TLS、完整向量、浮点加法/除零结果及 FPCR/FPSR 与独立预期比较，并检查实际 TTBR/ASID、用户栈数据及返回后的内核控制状态。额外验证新域寄存器清零、暂停后销毁、FP 禁止陷阱、非法用户 SP 的故障包含与资源回收。内部 SVC immediate 协议不改变现有 `+` 的实验 syscall 接口。

| 验收 | 结果 |
| --- | --- |
| Rust 主机测试 | PASS 152/152，新增 11 项架构上下文和 9 项保存/暂停生命周期测试 |
| Python 工具与协议 | PASS 98/98，含 24 项上下文协议/源码记录反例测试 |
| 格式、host/target Clippy、构建与 ELF 校验 | PASS |
| 同一 ELF 的完整 QEMU | PASS 25/25：foundations5、smoke3、IRQ3、memory5、runtime3、userspace3、context3 |
| 上下文专项 | PASS 3 次启动 × 2 轮：30 对进程/线程创建并回收，30 次成功 SVC 暂停、18 次定时 IRQ 暂停、12 次正常退出、12 次包含故障、6 次暂停后销毁 |
| 交错回归与资源 | 每轮追加 `+` 的 22 对对象和 `&` 的 6 对对象，共 33 对；累计计数/代次一致。每轮 free_before=free_after=131510272，分配字节/域/ASID 为 0，Process/Thread 恢复 root 1/1 |
| 文档与工作区 | 英文技术文档、相对链接、空白检查 PASS；仅暂存本次修改，原有 stable/编辑器/符号化未提交修改逐项核对保留 |

完整收据 `artifacts/context-validation/20261008T225937Z/summary.json`；上下文专项 `artifacts/qemu-context/20261008T225954.692100Z-553/summary.json`；隔离专项 `artifacts/qemu-userspace/20261008T225954.016782Z-541/summary.json`。ELF SHA256 `64449c2f701ca9237c9d0c21f6159ec390a8a595ac5f0f0730cb155074d47b31`，build-id `65340249dde6e4111458f50ddf4775ab8da7ed25`。上下文报告记录 55 项源码/测试哈希，完成后与实际文件逐项一致；生成物本机保存、Git 忽略。测试使用当前工作区 Rust 1.99.0、QEMU 11.1.2、仓库 `.venv` Python 3.14.7，工作区包含原有未提交工具链/符号工具修改，不能归给纯净提交工具链。

[Embassy 参考](../../../../docs/research/embassy-runtime.md) 已记录版本化官方来源、两层调度、运行时无关 CAS 核心、预算步进、取消/排空/提交、有界队列、临界区及候选实验。候选集成仍 NOT RUN，未引入 Embassy 依赖或创建 CAS 仓库。

尚无一般 runnable queue、优先级/CPU 预算、阻塞 syscall 延续、join、capability/IPC、通用装载与稳定 ABI；每进程一个线程，最多两个域，测试由受信固定控制器驱动。固定忙循环的 IRQ 恢复不是调度公平性或强制停止任意程序的验收。实际缓存/DMA/SMP、Pi 5、Python 与形式化工具均未验收。下一步推进 M05-B，M05、R01 和 System 不关闭；本次未写入 Linear。

## 历史检查点 M05-A 资源生命周期完成限定验收

2026-10-08，system 提交 `b66b9d15a3d616ce7d5db393fb03a304e1110b6b`，分支 `feat/user-address-spaces`。**M05-A COMPLETE / PASS，限定单核 QEMU 与固定链接负载。** M05 整体仍 IN PROGRESS，下一工作包为 M05-C；完成本工作包不表示调度、任意应用或真机系统可用。

新增 `src/execution/`：保留页分配器、ASID 池和分配凭据，使用与 `&` 相同的 Process/Thread 池。创建前检查固定页预算与容量；四段清零分配和页表准备全部成功才发布对象。每域 88 页（页表结构81、数据2、用户栈1、内核栈4），guard 无物理 backing。内核栈在各域的私有 nG VA 映射，永久全局映射保持一致。

EL0 入口前将实际线程标记 Running 并持有 CPU 引用；IRQ/SVC 不借用主循环的资源对象。正常退出或受控故障返回启动栈和永久根后才确认 quiescent，终态线程不可再次执行。销毁先验证外部引用已清，再退休描述符、完成 ASID TLBI、清零/归还物理页并回收对象。TLBI 故障注入保留页、ASID、计账与对象，禁止退休根继续运行，重试成功后才归还；活跃期间拒绝任何创建/销毁。

| 验收 | 结果 |
| --- | --- |
| Rust 主机测试 | PASS 132/132，含 15 项执行资源测试、3 项私有内核映射/初始化测试 |
| Python 工具与协议 | PASS 74/74，用户态协议反例 40 项 |
| 格式、host/target Clippy、构建与 ELF 校验 | PASS |
| 同一 ELF 的完整 QEMU | PASS 22/22：foundations5、smoke3、IRQ3、memory5、runtime3、userspace3 |
| 用户态专项 | PASS 3 次启动 × 2 轮：132 次 EL0 执行/进程创建/销毁、858 次 SVC、54 次精确故障、30 次创建失败回滚 |
| 资源恢复 | 每轮 free_before=free_after=131534848；分配字节/域/ASID 全为 0，对象回到 root 1/1；交错 `&` 的累计计数与新代次一致 |
| 文档与提交边界 | 英文技术文档、相对链接、空白检查 PASS；原有 stable/编辑器/符号化未提交修改逐项核对保留 |

QEMU 检查包括同 VA 不同 PA、故障域销毁后同伴原数据仍在、ASID/物理地址复用前完整清零、配额/容量/引用拒绝、stale handle、五处创建回滚及 TLBI 重试。每轮 22 对是真实新建对象，终态对象不会被复用执行；既有九种故障、usercopy、cache-on 与 IRQ 返回继续通过。

ELF SHA256 `d9db73d44298882d0fc7d1ccaa129601f1521eddbd896208c80432c7867cdcd2`，build-id `01b3be38a176740690d518469e9781891d8443d4`。收据 `artifacts/lifecycle-validation/20261008T222507Z/summary.json`，专项 `artifacts/qemu-userspace/20261008T222526.901528Z-90929/summary.json`。测试使用 Rust 1.99.0、QEMU 11.1.2/Cortex-A76 和仓库 `.venv` Python 3.14.7；运行对象为含原有未提交工具链/符号工具修改的当前工作区，不能把当前测试误归给纯净提交工具链。源文件哈希与测试后的工作区一致。生成物本机保留、Git 忽略；技术说明归 system `docs/userspace.md` / `docs/testing.md`。

仍无通用装载、可暂停上下文、抢占/join、capability/IPC、稳定 ABI、完整 FP/TLS；每进程目前一个线程，域容量为 2，内存预算为固定 backing 准入，不是动态应用 heap。实际缓存/DMA/SMP、坏 SP/紧急栈、Pi 5、Python 与形式化工具均未验收。下一步先实现 M05-C 的暂停/恢复上下文，再推进 B/E/D/F/G；M05、R01 和 System 均不关闭。本次未写入 Linear。

## 历史检查点 M05-A 固定双域隔离

2026-10-08，system 提交 `381b742c22c85637a3ae44417c45428c07cdfb7d`，分支 `feat/user-address-spaces`。模拟平台已在 `42df31a` 对齐 Cortex-A76；当前保留一个 Cargo package、`src/` 内功能目录和英文技术说明。

**M05-A 固定双域切片 PASS；工作包整体 IN PROGRESS。** 两个链接时固定的 EL0 测试域使用各自的页表根、8 位模式 ASID、数据/用户栈和带保护页的内核栈；以同 VA 不同 PA 验证隔离。真实 SVC 执行有界 64 字节 usercopy，先核对整段及逐页 EL0 权限，再使用 LDTRB/STTRB 和精确指令故障恢复。未知调用、越界、溢出、跨页空洞和只读目标被拒绝。

九种真实用户异常覆盖内核 RW 数据读写、用户代码写入、数据执行、栈保护页、BRK、FP、撤销映射和只读页写入；逐项核对 ELR、FAR、EC、FSC 和读写方向，内核哨兵不变。故障记录在返回控制栈后输出，用户异常处理器不阻塞串口；每次错误后另一域仍运行，最终串口和定时器继续服务。独立内核栈从有效启动栈执行真实 guard 访问验证。

地址空间切换不使用 flush-all；ASID 耗尽、失效令牌和复用，VA break-before-make 撤销/重映射，静态页表清空/复用均已验证。数据、用户栈、内核栈和备用页在退出循环后清零，backing 仍归固定控制器所有，没有物理页返还分配器。QEMU 冷启动启用 Normal WBWA、页表遍历缓存和 I/D cache；模拟不证明实体 cache/DMA/SMP 正确性。

| 验收 | 结果 |
| --- | --- |
| Rust 主机测试 | PASS 114/114 |
| Python 工具与协议测试 | PASS 56/56；包含 22 项用户态协议反例测试 |
| 格式、host/target Clippy、构建与 ELF 校验 | PASS |
| 同一 ELF 的完整 QEMU 回归 | PASS 22/22：foundations5、smoke3、IRQ3、memory5、runtime3、userspace3 |
| 用户态专项 | PASS 3 次启动 × 2 轮，共 132 次 EL0 执行、858 次 SVC、54 次受控故障，且有真实 EL0 定时 IRQ |

ELF SHA256 `ebb988ca69b8b9c7ec4aaeec2757435a0887ada2d40a6d4bfb97702d8ba80114`，build-id `776c889a7ce4efb72578b071c9cd1ff0ffcb15e2`。system 技术说明 `docs/userspace.md` / `docs/testing.md`；汇总 `artifacts/userspace-validation/20261008T210652Z/summary.json`，专项 `artifacts/qemu-userspace/20261008T210709.693465Z-77372/summary.json`。测试运行于当前工作区 Rust 1.99.0；原有 stable 工具链、编辑器和符号工具修改保持未提交，未混入本次提交。以上生成物本地保存、Git 忽略。

尚未接入真实 Process/Thread 对象生命周期、动态地址空间/物理页回收、调度、完整 FP/TLS 上下文、EL0 ELF 装载、capability/IPC 与稳定应用 ABI。固定有限循环不能证明强制停止任意程序；坏 SP、紧急栈、Pi 5 和应用运行时继续 NOT RUN。下一步把 M05-A 资源接入对象与页分配器，覆盖创建失败回滚、配额、终止后回收，再推进 C/B。M05、R01 与 System 均不关闭。本次没有写入 Linear。

## 历史检查点 M05-0 完成限定验收

2026-10-08 按用户授权完成 **system/M05-0 COMPLETE / PASS**。system 分支 `feat/m05-0-foundations`，实现/测试/说明提交 `2b888ea2cd8b1324c503ba68a82b1d9f7541ae15`。M05 整体保持 IN PROGRESS，后续 A/C/B/E/D/F/G 均 NOT RUN；M04/M06/M07 仍 PLANNED / NOT RUN，R01 与 System 均未完成。

已交付固定 Process/Thread 对象池、内部权限衰减/代次句柄、串行等待唯一终态、创建失败不发布、配额/控制保留槽、终止及延迟回收契约。主循环在 BSS 保留池与 root 元数据，真实 IRQ 之间反复耗尽普通槽、回收并恢复 1/1 基线。Job 继续属于 EL0 服务；当前记录不是实际用户进程、独立栈或硬件回收，prepare 的外部副作用需由未来后端自己撤回。

诊断保留帧指针、最多16帧、损坏FP安全停止；GNU build-id 匹配离线 ELF 后解析函数/源码。固定故障缓冲与发送尝试预算不依赖对象池/堆，panic 避免执行动态 Display。仍要求有效SP和足够处理栈空间，不宣称紧急栈、实际栈溢出恢复或系统故障隔离。

| 验收 | 结果 |
| --- | --- |
| Rust 主机 | PASS 92/92，既有55 + objects18 + diagnostics19 |
| Python 工具/协议 | PASS 31/31，ELF13 + 符号化12 + 反例协议6 |
| 格式/host与target Clippy/交叉构建/反汇编 | PASS |
| 同输入强制重新链接 | PASS，完整ELF哈希不变 |
| 最终同一构建的 QEMU | PASS 19/19：M05-0专项5、启动3、运行时3、中断3、内存5 |

ELF SHA256：`aa16ab880805e2e5edac4343bcaacfc24037f4b673b439f467559aa437db3af0`；build-id：`4434df223d8af028cfd233b6679ae0b94d440b1a`。权威实现说明和原始证据归 system：`docs/m05-foundations.md`、`docs/validation.md`、`artifacts/m05-0-final/summary.json`；专项摘要 `artifacts/qemu-foundations/20261008T193211.382219Z-57133/summary.json`。生成物为本机忽略目录，不随 Git 备份。

M01 原宿主时间模式 FAILED / 根因待查以及 M02/M03 历史收据保留。当前仍单核/cache-off；Pi 5、EL0/SVC、真实调度、完整FP、capability/IPC、Python/PF-C/PF-R/PF-K 均 NOT RUN。下一工作包为 **M05-A 地址空间与用户入口**，RT-00/01 可并行但尚未开展；不会据此关闭全 M05。

## 历史检查点 M02 和 M03

2026-10-08 按用户要求推进至 M03。system 分支 `feat/m02-m03-foundations`，M02 提交 `16ad592`；M03 提交 `8772c00da2da6c8398d1d9cc45671d7f3ba02862`。Rust 主机测试 55/55、ELF 实际字节变异测试 12/12、交叉构建/格式/Clippy/反汇编 PASS；最终同一 ELF 的 smoke、runtime、IRQ 各 3/3，memory 五组 5/5，全为固定 icount QEMU 单核 EL1。

最终 ELF SHA-256：`60af0771e984aebf9beb5de7daaefd7f3a2ac63c6d8c5892afe5b2ce861d9c7a`。原始输出与完整说明保存在 system 的 `docs/validation.md`、`docs/interrupts.md`、`docs/memory.md`；协调仓库只记录引用。memory 摘要为 `artifacts/qemu-memory/20261008T103530.774988Z-480/summary.json`。

M03 默认仍为 128MiB。额外 4097MiB 配置仅验证 PA 0x100000000 的真实映射读写，分配池仍限低 128MiB；另以非页对齐保留区确认整页未映射/不可分配。未武装访存故障保持致命。缓存未开启，AT 用户权限查询不是 EL0 应用验收，共用栈 guard 不保证损坏 SP 可恢复。FDT 的 PCI 三 cell、动态保留区与一般 DTB 自保留策略留待 BSP 扩展。

M04–M07 仍 PLANNED / NOT RUN；R01 与 System 保持 IN PROGRESS。M04 Pi 5 仍需确认 RAM SKU、硬件到手、电源/散热和启动条件。架构更新后的下一模拟切片为 M05-0 契约/诊断/持久资源和 M05-A EL0/地址空间；实现尚未开始。实际 Python/形式化预算及 RT-00 引擎审计仍待开展，未因基础通过而关闭 M07。

## 已完成成果与历史映射

- `system/M00` 对应旧记录 `M01-01`；system 基线提交 `d6e6f2b3110b725871ab0a82e62c472f93816709`。Python venv 后续提交 `c779617e1d424927546102cecd8d94aa23ccf724`。
- `system/M01` 对应旧记录 `M01-02`；system 提交 `f61ffe0ecd149dbc7e459b28bd4fa990f335ab55`。主机 16/16、固定 icount 对照 20/20、最终启动和运行时各 3/3 PASS；原时间模式失败证据保留。
- 详细执行记录继续保存在 [历史系统基础记录](../roadmap/R01-system-foundation.md)，不重写旧提交、测试日志或证据编号。实现与原始结果仍在 system 仓库。
- 整体路线图的 R01（旧 M01）还要求真机基础验收，目前 IN PROGRESS / QUALIFIED；局部模拟里程碑完成不能关闭 R01，也不能关闭整个 System Project。

## 已结案基础阶段的原验收契约

以下从原实施计划移入，保留 M02/M03 当时的验收要求、源码路径及限定范围；应用配额与后续扩展仍按当前计划实施。

### M02：从当前代码进入可返回中断

M02 前 `src/boot.S` 只提供致命诊断；现已完成返回型中断的保存/恢复路径，`src/runtime.rs` 仍由主循环独占。下表保留验收要求。文件名为 system 内相对路径，后续新增模块在实现时才创建。

| 工作包 | 实现落点 | 必须验证的行为 |
| --- | --- | --- |
| M02-A 返回帧 | `src/boot.S`、`src/arch.rs`、Rust 异常分派；必要时拆 `exception` 模块 | 在改写参数寄存器前保存 x0–x30、ELR/SPSR 及所需栈状态；汇编偏移与 Rust 布局一致，栈对齐；IRQ 返回保持 ELR，不普遍加 4 跳过故障 |
| M02-B CPU/中断源契约 | QEMU BSP 的 GIC/定时器适配 | 核实入口 EL/DAIF、GIC 版本/中断号、定时器频率/来源；配置、应答、重装、结束与屏蔽顺序有依据，不能复制到 Pi BSP |
| M02-C 最小 IRQ 工作 | `src/main.rs` / `runtime` 的事件接收 | IRQ 只做有界记账、重装与事件通知；避免在中断中借用主循环 Runtime 或阻塞 UART；队列满/事件合并明确计数；fatal/panic 显式处理 IRQ 屏蔽，不沿用永久屏蔽假设 |
| M02-D 模拟与反向验收 | 本仓主机测试和新的 QEMU IRQ 测试入口 | 寄存器哨兵/栈恢复、重复 IRQ、串口负载下任务推进；意外异常可诊断，既有启动/运行时测试回归通过 |

M02 保持 FP/SIMD 不使用，显式设置并核验 CPACR_EL1 的 FPEN 禁用策略，加入意外 FP 指令陷入诊断的检查。仅采用 softfloat 编译目标不能代替硬件访问控制证据。此阶段不需要先实现浮点任务切换，也不能宣称 GPR 帧已经足以保存未来所有应用上下文。

定时中断触发与返回的验证和 M01 的时钟单调性问题分开：原宿主时间派生模式 FAILED/根因待查保留，固定 icount 不提供硬件延迟保证。

### M03：内存基础与应用资源准备

1. 明确保留区、内核映像、启动栈、中断栈、堆、页池及后续用户地址空间的所有权；先主机测试分配逻辑，再验证裸机集成。
2. 实现分配、释放、对齐与耗尽路径；单独记录连续分配/碎片、泄漏和内核保留量，避免用户计算耗尽系统停止/诊断所需内存。页转交新所有者前清零；拒绝重复释放和跨所有者释放。
3. 建立页分配、页表映射、权限和栈保护；Normal/Device 属性、缓存/屏障/TLB 生命周期按真实方案验收。分配器 PASS 不代表页隔离 PASS。
4. 为应用设置可计量的堆/栈预算与错误路径；引擎内的 GC/对象分配器属于各运行时，不放进内核。
5. 物理地址/范围使用 `u64`，覆盖高于 4GiB 的设备窗口及按 SKU 出现的 RAM；校验加法、页取整和整数转换。解析 FDT 多 cell、`ranges`、`dma-ranges` 和保留区，区分 CPU 物理/虚拟与总线/DMA 地址。MMIO 寄存器访问宽度仍按设备规定。新增高地址模拟/主机用例独立记录，不修改既有低内存测试证据。

不先拍定 Python/证明堆大小。预算必须由系统保留量和真实样例的峰值数据导出；QEMU RAM 配置需明确限制，不能依靠比设备更大的模拟内存掩盖问题。正式设备预算基于板上实际可用区域测量。

M03 实际边界：固定容量元数据的显式页/堆 API、所有者/代次与清零、低 128MiB 池、共用 64KiB EL1 栈加 guard；页表支持 39 位 VA / 32–48 位 PA，M03 验收时 Cortex-A53 实测 40 位 PA。Normal Non-cacheable、cache 关闭；真正的应用地址空间/配额在 M05 落实。FDT 支持 1–2 数值 cell 及静态保留区，PCI 三 cell 与动态保留区在 M04 按真实 BSP 扩展。
