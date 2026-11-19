---
kind: proposal
task: krepi/0.1/F01/T03
batch: 2
criteria: [D2]
status: decided
decided_by: [ADR-0035]
---

# krepi 设备信任模型与 0.1 的 MMIO 授权方式：比较提案

- **性质**：`krepi/0.1/F01/T03` 批 2 的比较提案，覆盖判据 D2，交负责人决定。按负责人 2026-11-09 的决定（[开工记录][sr]“开工时的决定”第 4 项），T1–T6 六个方面各自不超过 3 个候选，T7 恰为任务行的两种；标“推荐”的是起草建议，不是决定。负责人决定后由 ADR 记录（D3–D5，批 3），规则再写进 krepi 的架构页与 `docs/security.md` 的 K1–K5（D6，批 4）。本提案不增加任何任务的交付物或判据（TS-01）。
- **基线**：casxi-build `main@fb262b1`。开工记录的基线 `57e383d` 到 `fb262b1` 之间只有 #277–#279：三份开工记录、`plans/krepi-0.1.md` 中 `krepi/0.1/F02/T04`、`krepi/0.1/F02/T01`、`krepi/0.1/V01/T00` 三行的原位改写（行数不变）、旧编号对照末尾的追加与状态页的改动；本文所引 casxi-build 文件（状态页除外）的行号与开工记录相同，开工记录中的 P:n、scope:n、MIG:n、MK:n、IFC:n、HW:n 与 A05、A19–A21、A33 的行号照用。krepi `main@3d3c62c`；原型树 `legacy/2026-11-03`，即 `ec8305c`，写作 `legacy@ec8305c`，只用 `git show` 读取。上游资料只读核对，核对日期 2026-11-09，见[参考文献](#参考文献)：固件 wiki 与文档页只读打开；源码与 DTS 经只读的 `gh api` 取得单个文件的副本，存于工件目录、不入库，只用于核对行号；没有克隆源码树，没有构建或运行（开工记录“不下载”一条按停止条件第 4 项读作不取上游源码来构建或运行）。
- **判据与章节**：D2 → [T1](#t1-el0-驱动的-mmio-授权d2)–[T7](#t7-01-最小设备授权切片的-mmio-授权方式d2) 七节，每节一张比较表，比较行按开工记录冻结判据 D2 的判断（T1 4 行、T2 4 行、T3 5 行、T4 4 行、T5 4 行、T6 4 行、T7 5 行），每节另有“显示设备服务”一行，每个候选一格（读法第 4 条，共 20 格）。[D4 预览](#d4-预览)附可信基条目清单的草稿；[对已排任务的影响](#对已排任务的影响)、[D6 预览](#d6-预览)与 [ADR 合并时登记为发现或协调的位置](#adr-合并时登记为发现或协调的位置)是为 ADR 准备的材料，本批不勾选 D3–D6。负责人要决定的 7 项汇总在[决策摘要](#决策摘要)。
- **与批 1 的分工**：存储架构、启动包的交付方式与 Pi 5 的装载布局（S1–S5）在批 1 的 `docs/proposals/krepi-storage-boot.md`；两份提案的决策摘要分开编号。本提案与批 1 相关的三处（T5 的入口维护范围与启动包的交付方式，可信基条目清单中的存储组件，D6 第 1 处的整条删除）只写关系，以批 1 合入后的提交为准。
- **写法**：引号内是原文；标“推断”的是本文的分析；方括号键见参考文献。casxi-build 文件按下表缩写，`缩写:行` 链接到该文件；krepi 文件写作 `KA:行`（`docs/architecture.md`）、`KS:行`（`docs/security.md`）、`KF:行`（`docs/formal-verification.md`），其他 krepi 文件写全路径，都按 `3d3c62c`；legacy 文件写 `legacy@ec8305c` 下的路径。MM、IR、DA、TB、FC、MB 是 T1–T6 的候选编号，MP、MR 是 T7 的两种；OM-、VM-、SC- 指 ADR-0021 的条目，I、R、N、B 指 ADR-0020 的条目。

| 缩写 | 文件 | 缩写 | 文件 |
| --- | --- | --- | --- |
| `plan` | [`plans/krepi-0.1.md`][plan] | `mk` | [`docs/architecture/microkernel.md`][mk] |
| `scope` | [`plans/krepi-target-scope.md`][ts] | `ifc` | [`docs/architecture/interfaces.md`][ifc] |
| `krepi-plan` | [`plans/krepi.md`][kp] | `hw` | [`docs/architecture/hardware-platform.md`][hw] |
| `mig` | [`plans/krepi-id-migration.md`][mig] | `sa` | [`archive/plans/archive/system.md`][sa] |
| `a05` | [`docs/decisions/0005-rust-microkernel.md`][a05] | `a19` | [`docs/decisions/0019-krepi-layout-tiers-checkpoints.md`][a19] |
| `a20` | [`docs/decisions/0020-krepi-threat-model-integrity.md`][a20] | `a21` | [`docs/decisions/0021-krepi-object-abi-vm-execution.md`][a21] |
| `a33` | [`docs/decisions/0033-kosmo-long-term-plan.md`][a33] | `p-tm` | [`docs/proposals/krepi-threat-model-integrity.md`][ptm] |

## 决策摘要

负责人要决定 7 项：T1–T6 各 1 项，T7 1 项（决定第 4 项）。第 4 项的 TB-3 只能随第 3 项的 DA-3 选定，写“随第 3 项”；其余各项之间没有“随第 n 项”的关系，不能同时选定或同时选定时要改写的组合写在各项的相容性中，汇总在表后。T7 不适用“随第 n 项”，任务行要求 ADR 在两种之中选定其一。“选其他候选时”一栏先写主要变化，再写与其余各项的相容性（决定第 4 项）。按开工记录停止条件第 7 项，只有第 1、2 项可以推迟。

| # | 决定项 | 候选 | 推荐 | 主要理由 | 选其他候选时 |
| --- | --- | --- | --- | --- | --- |
| 1 | T1 EL0 驱动的 MMIO 授权（0.2 起的完整设备授权） | MM-1 映射页；MM-2 逐寄存器中介；MM-3 按窗口分类（默认映射，跨授权域的页与写 DMA 地址的寄存器经中介） | MM-1 | 内核不加逐设备的检查代码，OPEN 只有授权语义与页表入口；含多个设备寄存器的页整页授给一个域，并写明不隔离它们（[`mk:135`][mk]），需要分给不同驱动的共享寄存器由持页的域转办（目标全集 0.2 的 RP1 总线管理域，[`scope:289`][ts]）；显示、xHCI 等高频 MMIO 不经 SVC；与第 7 项的推荐相同，0.2 不迁移 | MM-2：每次寄存器访问一次 SVC，内核按目录项的白名单核对，页内共享不成问题，中介代码是新增的内核检查代码（已定约束 7）；MM-3：两套机制，目录项多一个“映射或中介”属性。相容性：与第 2、5 项的各候选都相容；第 3 项取 DA-3（第 4 项随之取 TB-3）时本项不能取 MM-1（写 DMA 地址的寄存器须经内核），取 MM-2，或取 MM-3 并把这些寄存器标为中介；第 4 项取 TB-2 时，MM-1 下含写 DMA 地址或 bus master 使能的寄存器的页整页授给 DMA 核心，同页的其他寄存器由协议进程经核心转办，MM-2、MM-3 下可以按寄存器分给两个进程；第 6 项取 MB-1 时 mailbox 的窗口按本项授给 mailbox 服务，取 MB-2、MB-3 时不授给 EL0，三个候选都可；第 7 项可以与本项不同，不同时 ADR 写 0.2 的迁移 |
| 2 | T2 IRQ 的授权与投递 | IR-1 通知位，arm 与 ack 带 epoch；IR-2 内核以 endpoint 消息投递；IR-3 通知位，电平源用 GIC 的 EOI 分离模式 | IR-1 | 就是 `krepi/0.1/F04/T06` D3 与 legacy 的做法（[`plan:320`][plan]，`legacy@ec8305c docs/features/kernel/device-authority.md:78–94`）；每个绑定同一时刻 ≤1 个待投递事件，IRQ 路径不分配，只改路由记录与一个通知字；撤权与死亡时丢弃事件、epoch 变化；RP1 INTA 的子设备各一个绑定（`krepi/0.1/F02/T03` D4） | IR-2：内核作为消息发送方，消息可以带捕获时刻，每个绑定在 endpoint 上预留一个消息位、排进 P5 的次序；IR-3：不写分发器，ack 写 GICC_DIR，共用一条线的子源要分别记状态。两者都在 0.2 从 0.1 的通知方式迁移，0.1 的判据不改。相容性：与第 1、3–5、7 项的各候选都相容；第 6 项取 MB-1 时 mailbox 的中断按本项绑定给 mailbox 服务，取 MB-2 时由内核自己处理、不经本项，取 MB-3 时没有持有者 |
| 3 | T3 DMA 授权 | DA-1 内核 DMA 授权对象；DA-2 驱动域的启动时 DMA 池；DA-3 EL1 守卫（推广 0.1 的固定 DMA 区） | DA-1 | 目标全集 0.2 的现行写法（[`scope:289`][ts]，原 `system/M16/T00`，[`sa:429`][sa]）：锁页、封存、总线地址类型、缓存维护调用与停止、读回、排空、隔离都在内核对象上，R3 与 VM-4 逐对象执行；驱动看到其缓冲的总线地址，按 ADR-0020 的 N5 属于它的授权（[`p-tm:222`][ptm]，`KS:286–287`）；扫描缓冲是显示设备服务持有的 DMA 缓冲，持有者只映射它 | DA-2：不加 DMA 对象，root 按清单在启动时划出每个驱动域的固定池，回收以整池为单位，池不能增长；DA-3：内核持 DMA 区，EL0 驱动以缓冲句柄与偏移描述 DMA，内核逐设备类核对、换算后发布，显示驱动的扫描地址也由驱动经中介写入（发起仍在驱动，约束 6）；EL1 每多一类设备多一份核对代码，要跟踪协议状态才能核对的类（例如 xHCI 的环，推断）须逐类确认在约束 1 之内（见“已定约束与硬件事实”）。相容性：DA-1、DA-2 与第 1 项的三个候选、第 4 项的 TB-1 与 TB-2 都相容；DA-3 要求第 1 项取 MM-2 或 MM-3、第 4 项取 TB-3，且不能与第 6 项的 MB-1 同时选定（EL0 看不到总线地址，mailbox 服务写不了属性缓冲的地址），这时第 6 项取 MB-2 或 MB-3；MB-1 的属性缓冲在 DA-1 下是该服务的 DMA 缓冲，在 DA-2 下取自它的池，MB-2 的属性缓冲在三个候选下都是内核的固定区；与第 2、5、7 项的各候选都相容（第 5 项在 DA-3 下改措辞，见第 5 项；0.1 的 VirtIO 在第 7 项两种下都经固定区，DA-3 是它的推广） |
| 4 | T4 无 IOMMU 时 DMA 驱动的可信基地位（DR22） | TB-1 做 DMA 的驱动整个进程；TB-2 拆出受信的 DMA 核心进程；TB-3 EL1 守卫（随第 3 项 DA-3） | TB-1 | 就是已定约束的字面：没有经验证的 IOMMU 或等效约束时，可编程 DMA 的驱动属于内存安全可信基（[`a05:25`][a05]），EL0 可信基名单中的“没有 IOMMU 时做 DMA 的驱动”（[`a19:42`][a19]、[`scope:322`][ts]）；不要求拆分驱动；显示驱动同样；只就“设备只访问它持有的 DMA 缓冲”一项受信 | TB-2：每个做 DMA 的驱动拆成受信核心与不受信协议两个进程，A2 只做核心，每个请求多一次往返，xHCI 一类的核心接近整个驱动（推断）；TB-3：可信基是内核的守卫，验证按内核的 OPEN 承接。相容性：TB-1、TB-2 与 DA-1、DA-2 相容，与 DA-3 不相容，TB-3 只随 DA-3；第 1 项：TB-1 与三个候选都相容，TB-2 与 MM-1 同时选定时含写 DMA 地址或 bus master 使能的寄存器的页整页授给 DMA 核心、同页的其他寄存器经核心转办（MM-2、MM-3 下可按寄存器分），TB-3 要求 MM-2 或 MM-3；第 6 项：MB-1 的服务按本项的同一规则进可信基，TB-1 下整个进程，TB-2 下它整个就是 DMA 核心（推断：不必再拆），TB-3 下没有 EL0 的 DMA 可信基规则可让它进可信基，不能取 MB-1，取 MB-2 或 MB-3；与第 2、5、7 项的各候选都相容（第 5 项在 TB-3 下改措辞，见第 5 项） |
| 5 | T5 固件一致性约定（DR11） | FC-1 约定按启动协议并扩到 DTB 与其他装载文件，入口按 VA 失效映像起点到启动包末尾；FC-2 入口先按 set/way 清并失效全部数据缓存；FC-3 入口不做失效，约定覆盖全部缓存 | FC-1 | 维护范围与 `krepi/0.1/F04/T07` D3 一致（[`plan:321`][plan]），也是 krepi 计划中的 `handoff_lines`（`kernel/arch/src/cache_range.rs:66–78`）；约定与 Linux arm64 启动协议有三处不同：协议只要求映像范围清到 PoC、有系统缓存时按 VA 维护（[Linux-booting] `:184–187`），约定扩到 DTB 与其他装载文件；协议要求进入之前静止能做 DMA 的设备（`:159–161`），约定写成进入之后的写者清单；交接时仍在进行的扫描只读固件保留区是协议没有的一条（H9，T5 的显示设备服务一行）；内核一侧的区间正确性在 0.2 证明（[`scope:299`][ts]） | FC-2：约定只剩其他主控与系统缓存两点，但 `krepi/0.1/F02/T02` D2 写进可信边界表的依赖描述要改（停止条件第 3 项）；FC-3：入口没有维护代码，约定最大，`krepi/0.1/F04/T07` D3 要改（同上）。相容性：与第 1–4、6、7 项的各候选都相容，两处措辞随它们改：第 3 项取 DA-3（第 4 项随之取 TB-3）时，写者清单中的“受信驱动的 DMA”改为“按内核守卫发布的地址进行的 DMA”；第 6 项取 MB-1 或 MB-2 时，写者清单含固件写回 mailbox 请求的属性缓冲（MB-1 为 mailbox 服务的 DMA 缓冲，MB-2 为内核的固定区），取 MB-3 时没有这一类；与批 1 的启动包交付方式相关：选单独文件时 FC-1、FC-2 的 VA 范围加该文件 |
| 6 | T6 固件 mailbox 的可信基地位 | MB-1 受信 EL0 mailbox 服务；MB-2 EL1 中介；MB-3 运行期不用 mailbox | MB-1 | 目标全集 0.2 的现行写法（[`scope:289`][ts]）；mailbox 只传属性缓冲的总线地址，固件读请求、把响应写回同一缓冲（[RPi-Mailbox]），能写 mailbox 寄存器的一方就能让固件写它指定的内存，所以持有者按第 4 项的规则进可信基；客户只得到清单为它列出的标签，内存与执行代码一类标签都拒绝；0.3 做到 A2 | MB-2：内核持 mailbox 与属性缓冲，按 capability 上的标签集合转发，没有 EL0 可信基组件，标签核对是新增的内核检查代码；MB-3：运行期没有持有者，频率按 `config.txt` 固定，显示只用固件设定的模式，[`scope:289`][ts]、[`scope:313`][ts] 要改写。相容性：MB-1 的属性缓冲按第 3 项授予（DA-1 为 DMA 缓冲，DA-2 取自池），服务按第 4 项进可信基（TB-1 整个进程，TB-2 下它整个就是 DMA 核心），mailbox 的窗口与中断按第 1、2 项授给服务；MB-1 不能与 DA-3、TB-3 同时选定（EL0 看不到总线地址，也没有 EL0 的 DMA 可信基规则），这时取 MB-2 或 MB-3；MB-2 时第 1、2 项不为 mailbox 授出窗口与中断，属性缓冲是内核的固定区，与第 1–4 项的各候选都相容；MB-3 与第 1–4 项的各候选都相容；三个候选与第 5、7 项都相容（第 5 项的写者清单按本项含或不含固件写回的属性缓冲，见第 5 项；0.1 没有 mailbox） |
| 7 | T7 0.1 最小设备授权切片（`krepi/0.1/F04/T06`）的 MMIO 授权方式 | MP 映射 Device-nGnRnE、非全局、EL0 可读写且 PXN/UXN 的页；MR 逐寄存器白名单中介 | MP | 与第 1 项推荐相同；legacy PL031 的先例（`device-authority.md:70–76`）；内核不加检查代码，只多页表入口（`krepi/0.1/F04/T06` D6 的 XG）；QEMU 的 PL011 独占一页（[QEMU-virt]），UART10 所在的页内 DTS 没有其他节点（推断）；VirtIO-mmio 槽 8 个共一页且含队列地址寄存器，两种候选下都只经 D5 的 EL1 守卫访问 | MR：legacy SDIO 与 VirtIO 守卫的先例；三类设备用同一机制；v1 清单多读、写两个操作；PL011 的寄存器白名单在板 crate；XG 不触发。相容性：与第 1 项不同时写 0.2 的迁移；与第 2–6 项没有约束（0.1 只有 PL011、VirtIO-mmio 与 UART10） |

推荐组合是 MM-1、IR-1、DA-1、TB-1、FC-1、MB-1、MP。合起来的形状：EL0 驱动按页映射寄存器，经通知位收中断；做 DMA 的驱动（含显示驱动）与 mailbox 服务整个进程在 EL0 可信基，0.3 做到 A2；它们给设备的内存只来自内核的 DMA 授权对象；固件的一致性约定是可信项，内核入口按 VA 失效它读取的范围。各项之间不能同时选定的组合有三组：DA-3 与 TB-1、TB-2（DA-3 与 TB-3 同进同退）；DA-3 与 MM-1（写 DMA 地址的寄存器须经内核）；DA-3、TB-3 与 MB-1（EL0 看不到总线地址，也没有 EL0 的 DMA 可信基规则）。同时选定时要改写的组合：TB-2 与 MM-1（含写 DMA 地址的寄存器的页整页授给 DMA 核心）；第 5 项与 DA-3、TB-3（写者清单中受信驱动的 DMA 改为守卫发布的 DMA），以及与 MB-1、MB-2（写者清单含固件写回的属性缓冲）；MB-2 与第 1、2 项（不为 mailbox 授出窗口与中断）；第 7 项与第 1 项不同（写 0.2 的迁移）。其余组合都相容，逐项见上表。

需要负责人在 D3 明确批准的一点：MB-1 把 mailbox 服务加进 EL0 可信基名单。名单在 ADR-0019 决策 2（[`a19:42`][a19]），ADR-0020 决策 9 曾以同样的方式补入组件（[`krepi-plan:200`][kp]），本任务的 ADR 按这一先例写入；不批准时改选 MB-2 或 MB-3。

## 已定约束与硬件事实

候选都在开工记录“执行者写定”的已定约束 1–8 之内（下文写作“约束 n”），本提案不重开。未列为候选的做法与它冲突的约束：

- 不经经验证的 IOMMU 或等效约束，把做 DMA 的驱动移出可信基，或把 BCM2712 的 IOMMU 当作隔离使用：约束 1（[`a05:25`][a05]）、约束 2（ADR-0020 决策 1、12）。
- 由 EL1 运行设备协议（初始化、模式设置、请求队列）：约束 1（[`a05:11`][a05]、[`a05:24`][a05]）。DA-3 在 EL1 只放三类动作：把驱动以缓冲句柄与偏移给出的 DMA 地址核对、换算后写进描述符或寄存器；核对后让设备看到（发布）；回收前的停止与读回。提交什么、何时提交、设备的初始化与模式设置都由 EL0 驱动决定并发起，显示驱动的扫描地址也由驱动经中介写入，内核只核对并换算写入值，所以约束 6 的“扫描 DMA 与模式切换的执行在驱动”仍成立。推断：这三类与 0.1 的 VirtIO 守卫同形（[`plan:320`][plan] D5），属 [`a05:11`][a05] 的“必要的硬件保护原语”；某一设备类要在 EL1 跟踪协议状态才能核对时（例如 xHCI 环的 cycle 位与链接 TRB），它接近由 EL1 管理请求队列，ADR 选 DA-3 时逐类确认，确认不了的类按停止条件第 2 项交负责人。
- 设备授权之外另设 IRQ 对象，或把 MMIO 与 IRQ 分开签发：约束 3 的 OM-1（[`a21:24–25`][a21]）。
- 以持有者提供的页作扫描缓冲，或由持有者编程扫描 DMA：约束 6（[`mig:924`][mig]，[`a33:149–156`][a33]）。
- 把 EL1 固定 DMA 区映射到 EL0：约束 3 的 VM-3（[`a21:69`][a21]）。
- 在设备授权的 MMIO 页上做 futex：约束 5 的 FX-2（`KA:640`）。
- 按编译期 profile 让设备路径互斥：约束 8。

比较用到的硬件与固件事实（核对 2026-11-09）：

| # | 事实 | 来源 | 用在 |
| --- | --- | --- | --- |
| H1 | QEMU virt 的 PL011 在 `0x09000000`，占 4 KiB；VirtIO-mmio 传输从 `0x0a000000` 起每个 `0x200` 字节，共 32 个，即每个 4 KiB 页 8 个；命令行上的 `-device` 按次序落在基址递减的槽中，前 8 个即在地址最高的一页（按地址换算） | [QEMU-virt] `hw/arm/virt.c:148`、`:159–160`、`:1058–1065`，`include/hw/arm/virt.h:44` | T1、T7 |
| H2 | Pi 5 UART10 为 `serial@7d001000`，`reg` 长 `0x200`；DTS 中该 4 KiB 页内没有其他节点 | [RPi-DTS] `bcm2712.dtsi:236–238` | T7 |
| H3 | mailbox 为 `mailbox@7c013880`，`0x40` 字节，SPI 33；固件节点经 `mboxes` 使用它 | [RPi-DTS] `bcm2712.dtsi:229–233`，`bcm2712-rpi.dtsi:8–14` | T6 |
| H4 | 属性接口：缓冲 16 字节对齐，只经 mailbox 传地址的高 28 位，“The response overwrites the request.”；帧缓冲分配（`0x00040001`）返回固件分配的基址与大小；锁定内存返回总线地址；另有在给定总线地址调用函数的标签；设定时钟频率（`0x00038002`）。Linux 以 `dma_alloc_coherent` 分配缓冲，在通道 8 上传其总线地址 | [RPi-Mailbox]；[RPi-FW] `raspberrypi-firmware.h:66–69`、`:82`、`:105`，`raspberrypi.c:96–117` | T6 |
| H5 | BCM2712 有三个 IOMMU：IOMMU2（PISP-BE、HEVC）、IOMMU4（HVS、MPL/TXP）、IOMMU5（PCIe2 即 RP1）；HVS 经 IOMMU4，RP1 的 CSI、DSI、DPI 与 VEC 经 IOMMU5；SD 卡的 `sdio1`、RP1 的以太网与 USB 在所引 DTS 中没有 `iommus`；Linux 驱动令 aperture（默认 40 GB 起）以下的地址“pass straight through to SDRAM”。除 Linux 驱动外没有找到文档 | [RPi-DTS] `bcm2712-ds.dtsi:275–305`、`bcm2712.dtsi:607–613`、`bcm2712-rpi-5-b.dts:241–265`、`rp1.dtsi`；[RPi-IOMMU] `bcm2712-iommu.c:97–100`、`:182–203` | T3、T4，本批登记的发现 |
| H6 | PCIe2（RP1）的入站窗口：PCIe `0x10_0000_0000` 起 64 GiB 映到系统地址 0，另有 4 MiB 的 32 位窗口与 MIP 的 4 KiB；主总线的 `dma-ranges` 恒等；所引 DTS 中 SDHCI 与 PCIe 都没有 `dma-coherent` | [RPi-DTS] `bcm2712.dtsi:435–439`、`:551–557`、`:201–211` | T3、T4 |
| H7 | HVS 的窗口长 `0x1a000`，帧结束中断 ch0–ch2 经二级控制器 `disp_intr`（SPI 97，MOP 与 MOPLET 也在其上）；pixelvalve 各有 SPI；HDMI0 的窗口之一 `0x7c700100` 与 DVP `0x7c700000` 同页；Linux 中 HDMI 与 HVS 的时钟是固件时钟（M2MC、PIXEL_BVB、CORE、DISP） | [RPi-DTS] `bcm2712.dtsi:287–323`、`:365–373`、`:607–613`，`bcm2712-rpi-5-b.dts:274–288`；[RPi-FW] `raspberrypi-firmware.h:166–181` | T1、T2、T6 |
| H8 | GIC-400 的 CPU 接口长 8 KiB，GICC_DIR 可达；Linux 只在 HYP 可用且 CPU 接口不小于 8 KiB 时用 EOI 分离模式（入口写 EOIR，之后写 DIR 停用），缺一即关闭（“Disable split EOI/Deactivate if either HYP is not available or the CPU interface is too small”） | [RPi-DTS] `bcm2712.dtsi:266–271`；[Linux-gic] `irq-gic.c:227–239`、`:340–348`、`:1293–1295`、`:1484–1489` | T2 |
| H9 | Linux arm64 启动协议：进入内核之前静止所有能做 DMA 的设备；MMU 关闭；指令缓存可开可关，但不得含映像的过期项；映像范围要清到 PoC，有系统缓存或其他带缓存的一致主控时通常要按 VA 而不是 set/way 维护 | [Linux-booting] `:159–161`、`:179–191` | T5 |
| H10 | legacy：PL031 以非全局 Device-nGnRnE、EL0 RW、PXN、UXN 的单页授权，撤权先屏蔽排空 IRQ、再解除映射并完成 TLBI、再释放引用；SDIO 不映射物理页、按寄存器白名单访问；VirtIO 守卫在 EL1 持一个 4 KiB 页，寄存器与描述符都经检查；Pi 5 入口只失效自身映像（2 MiB 上限），约定写在文档中；virt 复位路径按 set/way 失效 | `legacy@ec8305c` 的 `docs/features/kernel/device-authority.md:70–94`、`docs/features/services/sd-card-service.md:35–36`、`:61–74`、`docs/virtio-block.md:17–39`、`src/drivers/virtio/guard.rs:161–213`、`docs/features/platform/physical-entry.md:107–121` | T1、T2、T3、T5、T7 |

## T1 EL0 驱动的 MMIO 授权（D2）

0.2「设备权限、输入与显示」的完整设备授权的 MMIO 方式（读法第 5 条）；0.1 的切片见 T7。

- **MM-1 映射页**。设备目录的每个窗口按 4 KiB 页对齐，内核按设备授权直接安装映射（VM-3）。
- **MM-2 逐寄存器中介**。没有 EL0 映射；驱动以 SVC 请求读写，内核按目录项的白名单核对后访问。
- **MM-3 按窗口分类**。目录项把每个窗口标为“映射”或“中介”：默认映射；跨授权域共享的页、写 DMA 地址或 bus master 使能的寄存器标为中介。

| 方面 | MM-1 映射页 | MM-2 逐寄存器中介 | MM-3 按窗口分类 |
| --- | --- | --- | --- |
| 授权的粒度（一页含多个设备的寄存器时的处理，[`mk:135`][mk]） | 4 KiB 页。一页含多个授权域的寄存器时整页只授给一个域，该域持有这几个设备的权力，目录项写明，授权不声称隔离它们（[`mk:135`][mk]“必要时共用一个受信驱动域并记录影响范围”）；要分给不同驱动的共享寄存器（RP1 的时钟、复位与 pinmux）由持页的域按请求转办，即 0.2 的 RP1 总线管理域（[`scope:289`][ts]）。例：VirtIO-mmio 槽 8 个共一页（H1），HDMI0 与 DVP 同页（H7） | 寄存器：目录项为每个设备列出偏移、宽度、可读、可写掩码与禁止值，与页无关；同页的设备可以分给不同驱动 | 映射窗口按页（同 MM-1），中介窗口按寄存器（同 MM-2）；共享页可以按寄存器分给不同驱动 |
| 映射属性或中介方式 | Device-nGnRnE、非全局（随 ASID）、EL0 可读写、PXN 与 UXN（H10 的 PL031）；EL0 不给物理地址、大小与属性（[`plan:320`][plan] D1）；该页上的 futex 以固定错误拒绝（`KA:640`） | SVC 的参数是授权句柄、偏移、宽度与写入值；检查阶段按目录项核对，执行阶段经内核自己的 Device 映射访问并加所需屏障，读值经返回寄存器交回（H10 的 SDIO 与 VirtIO 守卫 bank 0） | 两种都有，目录项决定 |
| 撤权顺序 | 屏蔽并排空 IRQ → 解除映射并确认 TLBI → 释放引用（[`plan:320`][plan] D4，H10）；DMA 缓冲按 T3 | 屏蔽并排空 IRQ → 授权进入 pending，之后的中介调用被拒（R1）→ 释放引用；没有映射与 TLBI | 按窗口各用其一 |
| 对页表组件与 OPEN 登记的影响 | page-tables 组件（`krepi/0.1/V01`）覆盖 Device 属性、非全局的 EL0 映射（XG）；内核没有逐设备代码，OPEN 只有授权语义、映射的安装与撤销与 Route 状态机（[`scope:297`][ts]） | 页表不涉及设备映射；白名单核对与 MMIO 访问是新增的内核检查代码，遵守可证明设计规则，MMIO 站点按 OP 登记（约束 7），核对逻辑进 0.2「证明：设备授权与 IRQ 路由」 | 两者都有 |
| 显示设备服务 | 显示控制器的寄存器按页映射给显示驱动：Pi 5 的 HVS、pixelvalve 与 HDMI（与 DVP 同页，整页授给显示驱动域，H7）；QEMU 的开发显示设备按 `krepi/0.1/F01/T04` 选定；若用 virtio-gpu，它的槽与 0.2 起改接的 virtio-blk 的槽按命令行次序可能同页（H1），整页授给一个域就让显示驱动与块驱动同域，与按控制器故障边界拆域（[`mk:55`][mk]）和“存储驱动另成域”（[`a05:12`][a05]）的写法不一致；处置：在 QEMU 的命令行把两者放进不同页的槽（推断：例如在两者之间插入占位设备，未核对），做不到时这一页保留 EL1 守卫（同 0.1 的 VirtIO，T7），不让两者同域（[`mk:135`][mk] 只在必要时共用一个受信驱动域）。驱动直接写显示列表中的扫描地址（推断：HVS 的显示列表在其寄存器窗口内），所以它是做 DMA 的驱动（T4）；每帧的寄存器写入不经内核 | 显示列表与模式寄存器的每次写入一次 SVC；内核可以核对写进显示列表的扫描地址落在该驱动的扫描缓冲内（推断：只在扫描地址只经寄存器写出时成立，HVS 即如此），可配 DA-3；代价随每帧写入的字数增长 | 模式、时序与事件寄存器映射；显示列表与扫描地址寄存器经中介，核对同 MM-2 |

**推荐 MM-1**，理由：

1. **内核最小**：没有逐设备的白名单表与核对代码，0.2 的证明只涉及授权语义与页表入口。
2. **中介换不来隔离**：做 DMA 的驱动按 T4 本来就在可信基，核对它的 DMA 寄存器不缩小可信基；不做 DMA 的驱动之间的共享寄存器由 EL0 的总线管理域转办（[`scope:289`][ts] 已列）。
3. **性能**：显示、xHCI 等高频 MMIO 的驱动不为每次访问付出一次往返。
4. **与 T7 的推荐相同**，0.2 不迁移。

代价：授权粒度是页，同页的设备只能在一个域中，彼此不隔离，须在授权与文档中写明。

## T2 IRQ 的授权与投递（D2）

- **IR-1 通知位，arm 与 ack 带 epoch**。IRQ 绑定是设备授权的一部分（OM-1），绑定到一个 notification 的一位。
- **IR-2 内核以 endpoint 消息投递**。绑定到驱动的一个 endpoint，内核作为发送方投一条定长消息，回复即 ack。
- **IR-3 通知位，电平源用 EOI 分离模式**。绑定与等待同 IR-1；不在分发器上屏蔽，靠中断的 active 态，ack 写 GICC_DIR。

| 方面 | IR-1 通知位、arm/ack、epoch | IR-2 endpoint 消息 | IR-3 通知位、EOI 分离 |
| --- | --- | --- | --- |
| 绑定与投递（notification、arm、ack、epoch） | 首次投递前要 arm（序号 0）；IRQ 路径识别中断、记下事件序号与捕获时刻（捕获时刻为推断，由 0.2 的契约写定）、置位 notification；驱动以 notification 的 wait 等待（0.2 起也作 wait set 的源），处理后以（epoch，序号）ack；epoch 与序号不回绕（H10，`device-authority.md:78–88`） | 内核投一条定长消息（绑定、序号、捕获时刻），驱动 receive 后处理，回复即 ack；每个绑定在 endpoint 上预留一个消息位，内核来源的消息按 P5 的 FIFO 与进程的 call 一起排队（推断） | 同 IR-1；ack 不解除屏蔽，而是写 GICC_DIR |
| 电平中断的屏蔽与 EOI | 电平源在 EOI 之前在分发器上屏蔽，EOI 后 CPU 接口即可处理其他中断；驱动清除设备原因后 ack，内核先清分发器的 pending 再解除屏蔽（`device-authority.md:85–87`；[`plan:320`][plan] D3） | 同 IR-1，回复时解除屏蔽 | `GICC_CTLR.EOImodeNS` 置位：投递时写 EOIR 只降优先级，中断保持 active、不再发出，不写分发器；ack 写 GICC_DIR 停用（H8；Linux 另以 HYP 可用为条件，推断：这一条件与虚拟化的中断转发有关，`EOImodeNS` 由非安全 EL1 经 CPU 接口设定，没有核对）；多核下由另一个 CPU 停用 SPI 的语义在 0.2「SMP 内核与合并镜像」核对（推断） |
| 洪泛的上界 | 每个绑定同一时刻 ≤1 个待投递事件，ack 之前线保持屏蔽，卡在有效电平的设备也只投一次；IRQ 路径不分配，只改路由记录与一个通知字（`device-authority.md:90–94`）；边沿源在待投递期间合并（推断） | ≤1 条在途消息；预留位使投递不因队列满失败（推断） | 同 IR-1，以 active 态代替屏蔽 |
| 撤权与进程死亡 | 屏蔽并排空：丢弃待投递事件，epoch 改变，旧 epoch 的 ack 与重复 arm 被拒（[`plan:320`][plan] D3、D4 的负例）；新持有者从 arm 开始，先清设备原因 | 在途消息随持有者死亡或 endpoint 关闭丢弃，绑定回到屏蔽态；epoch 同 IR-1 | 先在分发器上屏蔽，再写 DIR 停用仍 active 的中断；其余同 IR-1 |
| 显示设备服务 | 显示驱动的完成与 vblank 中断各一个绑定：pixelvalve 各有 SPI；HVS 的帧结束经 `disp_intr`（H7），整条线授给显示驱动（它同时持 MOP、MOPLET 时），或像 RP1 的 INTA 一样由内核解复用到子设备（推断：0.1 只为 RP1 做解复用，`krepi/0.1/F02/T03` D4，[`plan:266`][plan]）；显示设备服务把事件交给持有者（接口不比较，读法第 4 条）；事件的时刻取内核记下的捕获时刻（推断，由 0.2 的契约写定） | 同一绑定，事件以消息到达，消息直接带捕获时刻 | 同 IR-1；`disp_intr` 由多个子源共用时，一个子源的 ack 不能停用整条线，内核要记各子源的状态（推断；RP1 的 INTA 同） |

**推荐 IR-1**，理由：

1. **已排的做法**：`krepi/0.1/F04/T06` D3 与 legacy 都是它，0.2 不迁移。
2. **有界**：每个绑定 ≤1 个待投递事件，IRQ 路径只写固定大小的记录。
3. **解复用简单**：RP1 INTA 的子设备与 `disp_intr` 的子源各一个绑定，屏蔽在各自的使能位上（`krepi/0.1/F02/T03` D4）。

代价：每次中断两次分发器写入（屏蔽与解除）；捕获时刻不随通知到达，要另行交回（推断：随 ack 的结果返回）。

## T3 DMA 授权（D2）

- **DA-1 内核 DMA 授权对象**。DMA 缓冲是 0.2 新增的内核对象种类（各加一个池与一项配额，[`a21:14`][a21] 的 OM-1），由持 DMA 授权的驱动申请。
- **DA-2 驱动域的启动时 DMA 池**。root 按服务清单在启动时为每个做 DMA 的驱动域划出一段物理连续的池，以 DMA 池对象（0.2 新种类，不改设备授权的内容）交给驱动，驱动在池内自行分配。
- **DA-3 EL1 守卫**。内核为每个设备类持 DMA 区；驱动以缓冲句柄与偏移描述 DMA，内核逐类核对描述符与扫描地址、换算后才发布，推广 0.1 的 EL1 固定 DMA 区（[`plan:320`][plan] D5）。它在约束 1、6 之内的理由与前提见“已定约束与硬件事实”。

| 方面 | DA-1 内核 DMA 授权对象 | DA-2 启动时 DMA 池 | DA-3 EL1 守卫 |
| --- | --- | --- | --- |
| DMA 缓冲的分配、锁页与封存 | 从驱动的配额划出页，按设备要求可以要求物理连续与对齐（上限由契约写定）；页常驻，不换出、不迁移；可以像共享 VM 对象一样映射进别的进程，映射与回收按 VM-1 的共享对象与 VM-4 的规则（推断）；封存：交给设备之前冻结映射集合与内存属性，设备持有期间不能新增映射、改属性或 release，解除封存先排空（推断：与 IF-19 共享队列的封存同形） | 池的大小写在服务清单，随启动包目录的容量记录承载（OM-5 的同一记录，推断）；池的页由内核按授权直接安装（同 VM-3 的设备 MMIO 页），不是 VM 对象；运行期不增长，没有逐缓冲的锁页与封存，整池常驻 | 内核在启动时保留各设备类的区，设备读取描述符的部分不映射到 EL0；驱动以偏移描述请求（H10 的 VirtIO 守卫） |
| 总线地址与 CPU 物理地址 | 总线地址是单独的类型，内核按 DTB 的 `dma-ranges` 由物理地址换算（主总线恒等，RP1 经 PCIe 入站窗口，H6）；交给持 DMA 授权的驱动，按 ADR-0020 的 N5 属于它的授权（[`p-tm:222`][ptm]，`KS:286–287`）；不交 CPU 物理地址，也不交给缓冲的其他映射者 | 池的总线基址与大小随池对象交给驱动，驱动自算缓冲的总线地址；换算同 DA-1 | 驱动看不到总线地址与物理地址（同 0.1，[`plan:320`][plan] D1、D5）；守卫换算并写入 |
| 缓存维护 | 设备路径非一致时（Pi 5 的 SDHCI 与 PCIe 在所引 DTS 中没有 `dma-coherent`，推断按非一致处理；QEMU 的 VirtIO 一致），驱动请求内核对其缓冲的区间做 clean 或 invalidate，失效由内核执行（同 [`sa:429`][sa] D1）；或在创建时选 Normal Non-cacheable 属性，免去维护（推断） | 池整体映射为 Non-cacheable，或驱动对池内区间请求维护（调用同 DA-1，作用于池） | 守卫在发布前与完成后维护，驱动不调用 |
| 停止、读回、排空与隔离 | 撤权或驱动死亡时对象进入 pending：CPU 映射解除，页不回收；保留设备控制权的受信恢复方（[`mk:143`][mk]，重启后的驱动或 root 的恢复组件）停止设备并读回停止状态，确认排空后对象 completed、页回收；超时不算确认，确认不了就隔离页（本次启动内不再分配）并禁用设备（R3、VM-4，`KA:204–209`） | 同一流程以整池为单位：驱动域重启前池保持 pending；确认排空后清零交给新实例（推断），否则隔离整池 | 守卫自己执行设备的停止序列并读回（VirtIO：清 `QueueReady`、复位并读回 0，H10），确认后回收区；确认不了时保留区并禁用设备；每个设备类的停止序列在 EL1，只用于回收前的停止与读回，不承担设备的初始化或错误恢复（推断，见已定约束一节） |
| EL1 固定 DMA 区在该候选中的位置 | 0.1 的 VirtIO-blk 区在 0.2 改接 DMA 授权对象（同 [`sa:429`][sa] D4 的改接），固定区取消，VirtIO 的 EL0 驱动随之按 T4 进可信基；可信基清单的 0.1 那一项在 0.2 改写（推断：也可保留固定区作 QEMU 的特例，代价是两条 DMA 路径并存） | 固定区可以改为 VirtIO 驱动域的池（持有者由 EL1 改为 EL0），或保留 | 固定区就是本候选的第一例，推广到其他设备类 |
| 显示设备服务 | 显示设备服务按模式为每个扫描缓冲申请一个 DMA 缓冲对象（连续性与内存属性由驱动按控制器定；Pi 5 的 HVS 在 krepi 不编程 IOMMU4 时直接以物理地址扫描，需要连续，推断，H5），把 CPU 映射授给持有者：kosmo 显示服务器，0.3 阶段门之前另授 krepi 的最小恢复客户端（两者各用自己的缓冲，推断）；持有者不提供页，持有者死亡只撤掉它的映射，缓冲仍属显示设备服务，扫描照常（保留最后一帧，[`mig:924`][mig]）；显示驱动持这些对象的 DMA 授权，回收前先停止扫描或换到别的缓冲 | 显示设备服务从显示驱动域的池中切出扫描缓冲，把它的映射授给持有者：kosmo 显示服务器，0.3 阶段门之前另授 krepi 的最小恢复客户端（两者各用自己的缓冲，推断）；池的大小在清单中按固定模式与两个持有者的缓冲数定（0.2 的最小帧缓冲子集是单平面、固定模式、单一持有者，[`scope:111`][ts]；恢复客户端的缓冲在它加入时计入，推断）；持有者不提供页，持有者死亡只撤掉它的映射，扫描照常（同 DA-1）；显示驱动持池的 DMA 授权，自算扫描地址；没有逐缓冲回收，池随驱动域整体排空后复用 | 显示设备服务向内核为每个扫描缓冲申请显示类 DMA 区中的一段，得到缓冲句柄，把像素页的映射授给持有者：kosmo 显示服务器，0.3 阶段门之前另授 krepi 的最小恢复客户端（两者各用自己的缓冲，推断）；持有者不提供页，持有者死亡只撤掉它的映射，缓冲仍属显示设备服务，扫描照常；显示驱动以句柄经中介写显示列表中的扫描地址（要求 T1 取 MM-2 或 MM-3），内核核对句柄属于该驱动的扫描缓冲后换算写出，写哪一个、何时写与模式切换由驱动决定（约束 6）；驱动给不出任意地址，不进 DMA 可信基（TB-3）；设备读取的显示列表不映射到 EL0（推断：像素页不是 VM-3 所说的 EL1 固定 DMA 区，映射方式由 0.2 的契约写定） |

**推荐 DA-1**，理由：

1. **已排的写法**：目标全集 0.2 的 DMA 授权对象（[`scope:289`][ts]），总线地址与物理地址分开（[`hw:13`][hw]）。
2. **R3 与 VM-4 逐对象执行**：每个缓冲有自己的 pending、completed 与隔离，不必像 DA-2 那样整池隔离。
3. **扫描缓冲的分界**：缓冲属显示设备服务，持有者只映射，正是约束 6 的理由（[`a33:156`][a33]：“服务器死亡时设备不会扫描到被回收的内存”）。
4. **内核不随设备类增长**：与 DA-3 相比，EL1 不解析各设备的描述符格式。

代价：0.2 新增一种对象与一组调用（申请、封存与解除、维护、释放），由 0.3「证明：内存、页表、设备与 DMA」的 dma-authority 证明（[`scope:319`][ts]）；驱动知道总线地址，靠 T4 的可信基地位兜底。

## T4 无 IOMMU 时 DMA 驱动的可信基地位（DR22，D2）

- **TB-1 整个驱动进程**。每个编程 DMA 的 EL0 驱动整个进程在可信基。
- **TB-2 拆出 DMA 核心**。每个做 DMA 的驱动拆成受信的 DMA 核心进程（持写 DMA 地址的寄存器与描述符所在的缓冲）与不受信的协议进程。
- **TB-3 EL1 守卫（随第 3 项 DA-3）**。EL0 驱动只以缓冲句柄描述 DMA、接触不到总线地址，可信基是内核的守卫。

BCM2712 的 IOMMU（H5）在三个候选中都不算约束：没有出处文档与验证，Linux 也令 aperture 以下的地址直通；它与 PCIe 入站窗口（H6）只列为以后缩小可信基的途径（本批登记一条发现）。

| 方面 | TB-1 整个驱动进程 | TB-2 DMA 核心进程 | TB-3 EL1 守卫 |
| --- | --- | --- | --- |
| 哪些驱动进可信基 | 每个编程 DMA 的 EL0 驱动：Pi 5 的显示驱动（HVS 或 RP1 DPI/DSI，按 `krepi/0.1/F01/T04`）、xHCI（0.2 的 HID 键盘）、SDHCI ADMA2（0.3「存储栈」）、RP1 以太网（0.4）；QEMU 的开发显示（若用 virtio-gpu）与 0.2 起改接的 VirtIO-blk；设置 PCIe 入站窗口与 bus master 使能的组件（推断：它决定 RP1 主控能到达的内存）；mailbox 服务按 T6。不编程 DMA 的驱动（PL011、UART10、GPIO）不进 | 同一批设备的 DMA 核心进，协议进程不进 | 没有 EL0 驱动进；守卫是内核的一部分 |
| 进可信基的范围 | 整个驱动进程（代码、数据与它持有的授权）；只就一项性质受信：设备只访问该驱动持有的 DMA 缓冲，其余按 ADR-0020 的对手 T3（可信基之外的服务与驱动）看待，同该 ADR 决策 9 的写法（[`a20:44`][a20]） | DMA 核心进程：写 DMA 地址的寄存器窗口与描述符所在的缓冲，按协议进程的请求核对后写入；T1 取 MM-1 时含这些寄存器的页整页归核心，同页的其他寄存器也经核心 | 守卫的核对与发布代码、DMA 区与设备的停止序列 |
| 验证等级与承接 | 至少 A2，在 0.3「EL0 可信基可执行规格」（[`scope:322`][ts]，清单在实例化时按本 ADR 的可信基条目清单冻结）；0.2 中先于 A2 运行的驱动，声明写当前等级（A0 或 A1）与承接条目 | DMA 核心至少 A2（同一条目），纯核心以后可升 A3（[`scope:322`][ts] 的“纯核心加外壳”） | 内核代码按 OPEN 时限承接：0.1 的部分随 `krepi/0.1/F04/T06` D6 承接 0.2「证明：设备授权与 IRQ 路由」，0.2 起的守卫承接 0.3 的 dma-authority；规格只说守卫发布的地址落在区内，不说设备的行为（ADR-0020 决策 12，推断） |
| 在声明中的写法 | `tcb.json` 的“DMA（DR22，含 VirtIO 的 EL1 固定 DMA 区）”一类（[`plan:385`][plan] D1）逐个列出驱动组件、版本与等级；`krepi/0.1/V00/T04` D4 的环境前提“没有其他 bus master 写内核内存”的例外写“这些驱动的设备能写它们能编址的内存”；0.1 的声明只有 EL1 固定 DMA 区一项 | 同，列的是 DMA 核心 | 同一类只列 EL1 守卫与其 OPEN；例外写“设备按守卫发布的描述符访问”（设备按规范工作是硬件假设，B5） |
| 显示设备服务 | 显示驱动（显示设备服务所在的进程）整个进可信基，与其余做 DMA 的驱动相同；持有者（kosmo 显示服务器、最小恢复客户端）只写像素、不编程 DMA，不进 | 显示驱动的 DMA 核心（扫描缓冲表与写扫描地址的显示列表）进，模式与事件部分不进 | 显示驱动不进，与其余做 DMA 的驱动相同：它以缓冲句柄经中介写扫描地址，内核核对并换算（T1 取 MM-2 或 MM-3），扫描 DMA 与模式切换仍由驱动发起（约束 6）；持有者同 TB-1，不进 |

**推荐 TB-1**，理由：

1. **已定约束的字面**：做 DMA 的驱动在可信基（[`a05:25`][a05]、`KA:837–839`），名单中的条目也是“驱动”（[`a19:42`][a19]、[`scope:322`][ts]）。
2. **不强加结构**：不要求每个驱动拆成两个进程；拆分在 0.3 实例化时可以逐个驱动按 A2 的工作量再定（推断）。
3. **与 DA-1 配合**：驱动给设备的内存只来自 DMA 授权对象，受信的性质只有一项，A2 规格围绕它写。

代价：0.3 的 A2 要覆盖整个驱动，显示与 xHCI 的规格较大（推断）。

## T5 固件一致性约定（DR11，D2）

- **FC-1 按启动协议并扩到 DTB 与其他装载文件**。入口按 VA 失效映像起点到启动包末尾，约定写明固件已把内核读取的范围写到 PoC。
- **FC-2 入口先按 set/way 清并失效**。入口不依赖固件留下的缓存状态，约定只剩其他主控与系统缓存。
- **FC-3 入口不做失效**。约定覆盖全部缓存：固件交接时缓存中没有有效行。

| 方面 | FC-1 启动协议加 VA 失效 | FC-2 set/way 清并失效 | FC-3 入口不做失效 |
| --- | --- | --- | --- |
| 约定的内容 | 固件进入内核之前，把映像、DTB 与它为内核装载的其他文件写到 PoC，缓存中没有这些范围的脏行；进入之后，除 CPU、受信驱动的 DMA、固件写回 mailbox 请求的属性缓冲（T6）与固件在其保留区内的访问外，没有主控写内存；交接时仍在进行的扫描只读固件保留区（本表显示设备服务一行）。与启动协议的不同（H9）：清到 PoC 的范围扩到 DTB 与其他文件；协议的“进入之前静止能做 DMA 的设备”写成进入之后的写者清单；扫描一句是协议没有的。legacy 的约定是同一形状（`physical-entry.md:111–113`：映像与 DTB 写完、没有脏行、排除外部写者） | 交接时只有启动 CPU 的缓存层级可能持有内核要读的行（次核停在固件中，不写这些行），且没有不受 set/way 维护的系统缓存（推断：BCM2712 有没有这样的缓存没有核对）；不要求固件清缓存 | 固件进入内核时数据缓存与指令缓存中没有有效行，之后的写者与扫描同 FC-1 |
| 内核入口缓存维护的范围 | 开缓存之前按 VA 失效从映像起点到启动包末尾的数据缓存行（[`plan:321`][plan] D3；`handoff_lines`，`kernel/arch/src/cache_range.rs:66–78`，`docs/domains/boot-platform/boot/contract.md:431`），再失效本 CPU 的指令缓存；DTB 在开缓存之前读完，或按约定不另维护（推断）；启动包是单独文件时加该文件的范围（批 1 的 S4） | 先以 DC CISW 逐级清并失效到 LoC，失效指令缓存，再按 FC-1 的 VA 范围失效（可省）；legacy 的 virt 复位路径按 set/way（`physical-entry.md:107–109`） | 只失效本 CPU 的指令缓存（推断） |
| 作为可信项的检测方式 | 运行时不能证明固件此前的缓存行为（`physical-entry.md:119–121`）；靠 Pi 5 HIL 的 cache-on 测试（`krepi/0.1/F02/T02` D2，[`plan:265`][plan]）与入口缓存维护范围的负例（`krepi/0.1/V00/T10` D2），按固件版本登记表，固件升级即复验（护栏 7） | 同；另加 set/way 之后的读回测试（推断） | 同 FC-1，但约定更宽，测试只能抽样 |
| 缩小的途径 | 内核一侧的区间正确性在 0.2「证明：cache/TLB 原语与缓存维护范围」证明（[`scope:299`][ts]）；约定本身只能靠版本与测试；以后可以改用 FC-2 去掉“没有脏行”一点 | 约定只剩两点；set/way 的序列进同一证明条目 | 只能改为 FC-1 或 FC-2（计划变更） |
| 显示设备服务 | 涉及：Pi 5 的固件在接了显示器时显示彩虹启动画面（`disable_splash` 默认 0，[RPi-config]），交接时 HVS 是否仍在扫描固件的帧缓冲、该缓冲在哪段内存没有核对（推断）；仍在扫描时，那是交接后仍在读内存的主控。约定加一句：交接时仍在进行的扫描只读固件保留区（DTB 的 `reserved-memory` 或内存节点之外）的内存，直到显示驱动停止或接管它；不满足时那段内存按 R3 隔离（本批登记一条发现） | 涉及，同 FC-1（set/way 不影响设备的读） | 涉及，同一句写进更宽的约定 |

**推荐 FC-1**，理由：

1. **与已排任务一致**：维护范围就是 `krepi/0.1/F04/T07` D3 的“从映像起点到启动包末尾”，`krepi/0.1/F02/T02` D2 写进可信边界表的依赖按它改写措辞即可，判据不改。
2. **约定贴近固件实际遵守的协议**：Pi 5 的固件按 Linux arm64 启动协议进入（`docs/domains/boot-platform/README.md:81–84`），协议要求按 VA 维护（H9）。
3. **证明可及**：区间正确性是 0.2 已有的证明条目。

代价：DTB 与单独装载文件的“写到 PoC”、交接时的扫描状态是协议没写明的部分，只能靠测试与版本登记。

## T6 固件 mailbox 的可信基地位（D2）

- **MB-1 受信 EL0 mailbox 服务**。一个 EL0 服务独占 mailbox 的设备授权与属性缓冲，按清单为每个客户列出的标签转发请求。
- **MB-2 EL1 中介**。内核持 mailbox 与属性缓冲，客户持“固件请求”capability，以 SVC 发请求，内核按 capability 上的标签集合核对。
- **MB-3 运行期不用 mailbox**。启动后没有持有者，固件的设定只经 `config.txt`，过热靠固件自己降频（推断）。

| 方面 | MB-1 受信 EL0 服务 | MB-2 EL1 中介 | MB-3 运行期不用 |
| --- | --- | --- | --- |
| mailbox 的访问者 | 只有 mailbox 服务持 mailbox 的设备授权（H3；该页其余部分 DTS 中没有节点，推断）与其中断；客户（电源与热服务的频率与温度，显示驱动的时钟）经 endpoint 请求 | 只有内核访问 mailbox；EL0 客户持“固件请求”capability | 启动后没有访问者 |
| 允许的属性标签 | 每个客户的标签集合写在 root 的服务清单中，服务逐条核对标签与参数（例如设定时钟频率只对清单列出的时钟号与频率区间）；对所有客户都拒绝：返回或接受总线地址的内存标签（分配、锁定、解锁、释放，`raspberrypi-firmware.h:66–69`）、在给定总线地址调用函数的标签与帧缓冲分配（H4）；写 OTP、改启动与重启标志的标签只给 root（推断）；清单在 0.2 实例化时冻结 | 同一集合写在 capability 上，由内核核对 | 无 |
| 固件经 mailbox 读写内存与 DMA 规则的关系 | 请求是一块内存缓冲，mailbox 只传它的总线地址，固件读请求并把响应写回同一缓冲（H4）：这是固件按持有者给的地址访问内存。服务以 T3 的 DMA 缓冲作属性缓冲，每次请求前后维护缓存；能写 mailbox 寄存器的一方就能让固件写它指定的总线地址（推断：经 mailbox 只传 32 位地址的高 28 位），所以持有者按 T4 的规则进可信基；固件自身的访问按“固件受信”（B6） | 属性缓冲是内核持有的固定区（同 EL1 固定 DMA 区，不映射到 EL0），内核把请求复制进去、把响应复制出来；EL0 不接触缓冲与地址 | 运行期没有经 mailbox 的固件访问；固件在其保留区内的访问照旧受信 |
| 可信基地位与验证等级 | EL0 可信基，至少 A2，0.3「EL0 可信基可执行规格」；不在现行名单中（[`a19:42`][a19]、[`krepi-plan:200`][kp]），按 ADR-0020 决策 9 补名单的先例由本 ADR 写入（负责人在 D3 明确批准）；[`scope:79`][ts]、[`scope:322`][ts] 随之改写（D4） | 内核代码：标签核对与复制是新增的检查代码（约束 7），入口在 0.2「设备权限、输入与显示」加入，OPEN 承接不晚于 0.3；没有 EL0 可信基组件 | 没有组件；可信项只剩固件 |
| 显示设备服务 | 显示驱动是 mailbox 服务的客户：Pi 5 的 HDMI 与 HVS 时钟在 Linux 中是固件时钟（H7），模式切换的执行经服务的设定时钟频率请求；扫描缓冲不经 mailbox 取得：帧缓冲分配标签由固件在它自己的内存中分配并返回基址与大小（H4），用它就是固件而不是显示设备服务分配扫描缓冲，与约束 6 不合，所以三个候选都不用它，扫描缓冲按 T3 由显示设备服务分配 | 同 MB-1，时钟请求经内核中介 | 显示驱动不改时钟，只用固件按 `config.txt` 设定的模式（0.2 的最小帧缓冲子集是固定模式，[`scope:111`][ts]）；以后要切换模式时改选 MB-1 或 MB-2（推断） |

**推荐 MB-1**，理由：

1. **已排的写法**：目标全集 0.2 的“受信 EL0 固件 mailbox 服务”（[`scope:289`][ts]），0.3 的“经 mailbox 的固定档位频率策略”（[`scope:313`][ts]）。
2. **地位如实**：持有者能让固件写它指定的总线地址，按 T4 的同一规则进可信基，标签白名单把客户挡在外面。
3. **内核不加代码**：与 MB-2 相比，标签核对在 EL0 的 A2 组件中。

代价：EL0 可信基多一个组件（须负责人批准入名单）；属性缓冲要用 T3 的 DMA 缓冲。

## T7 0.1 最小设备授权切片的 MMIO 授权方式（D2）

0.1 切片是 `krepi/0.1/F04/T06` 的范围：QEMU 的 PL011 与所用 VirtIO-mmio 槽、Pi 5 的 UART10，VirtIO-blk 的 DMA 只经 EL1 固定 DMA 区（读法第 5 条）。两种候选照抄任务行（[`plan:247`][plan] D2）。两种候选下 VirtIO-mmio 槽都不映射到 EL0：一页 8 个槽（H1），且槽内有队列地址寄存器，映射即能编程 DMA，违反“EL0 不提交 DMA 或物理地址”（[`plan:320`][plan] D5）；它的寄存器与 DMA 页都经 D5 的 EL1 守卫访问，同 legacy（H10）。所以 T7 的选择决定的是 PL011 与 UART10 的授权方式（推断：D2 的判据不改）。

- **MP 映射页**：映射 Device-nGnRnE、非全局、EL0 可读写且 PXN/UXN 的页。
- **MR 逐寄存器白名单中介**：EL0 以 SVC 请求读写，内核按白名单核对后访问。

| 方面 | MP 映射页 | MR 逐寄存器中介 |
| --- | --- | --- |
| legacy 的先例 | PL031 的单页授权：非全局 Device-nGnRnE、EL0 RW、PXN、UXN，EL0 不给物理地址、大小与属性；撤权先屏蔽排空 IRQ，再解除映射并完成 TLBI，再释放引用（`device-authority.md:70–76`） | SDIO 不映射物理页、按寄存器白名单访问（`sd-card-service.md:35–36`、`:61–63`）；VirtIO 守卫 bank 0 的寄存器白名单（`guard.rs:161–213`） |
| 对 `krepi/0.1/F04/T06` D1、D2、D6 的影响 | D1：映射操作进 v1 清单（1 个非法参数负例）；D2：PL011 与 UART10 以映射页授权，VirtIO-mmio 槽经 D5 的守卫；legacy `src/drivers/pl011` 的寄存器协议落在用户态工作区的 EL0 驱动，内核的控制台仍在 `krepi-qemu-virt`；QEMU 的租用用例不变（租用期间内核控制台停用）；D6：设备映射的页表入口按 XG | D1：读、写两个中介操作进 v1 清单（各 1 个负例）；D2：三类设备都经中介，与 D5 的守卫同一机制；PL011 的寄存器白名单在 `krepi-qemu-virt`，UART10 的在 `krepi-pi5`（ADR-0032 决策 5 的板 crate），协议在用户态工作区；租用用例同；D6：没有设备映射，XG 不触发 |
| OPEN 的登记与承接 | 映射的安装与撤销、授权语义与 Route 状态机按 OP 登记，承接 0.2「证明：设备授权与 IRQ 路由」（[`scope:297`][ts]）；页表入口随 V01 组件按 XG | 同，另加白名单核对与内核的 MMIO 站点，承接同一条目 |
| 隔离与粒度 | 4 KiB 页：QEMU 的 PL011 独占一页（H1），UART10 所在的页内 DTS 没有其他节点（H2，推断其余为空）；EL0 能写页内全部寄存器，包括固件设定的 UART10 分频（“UART10 必须保留固件的分频”由驱动保证，[`scope:151`][ts]，推断） | 逐寄存器：可以只放行数据、标志与中断寄存器，拒绝写波特率与分频，粒度最细；每次访问一次 SVC，控制台每个字节一次往返（推断：0.1 只有回显与诊断，量小） |
| 与 T1 所选方式的关系 | 与 MM-1 相同，0.2 不迁移；T1 取 MM-2 时 0.2 改为中介，去掉设备映射与 XG 部分，驱动的寄存器访问层换实现（推断）；T1 取 MM-3 时 PL011 与 UART10 的窗口标为映射，不迁移 | 与 MM-2 相同；T1 取 MM-1 时 0.2 改为映射页，新增页表入口按 XG；T1 取 MM-3 时两类窗口的属性按 MM-3 写定 |
| 显示设备服务 | 不涉及：0.1 切片没有显示设备（[`plan:320`][plan] D1 的设备目录只有 PL011、VirtIO-mmio 槽与 UART10） | 不涉及，理由同左 |

**推荐 MP**，理由：

1. **与 T1 的推荐相同**，0.2 不迁移，`krepi/0.1/F04/T06` D6 的 XG 本来就为这一种写好。
2. **内核不加检查代码**：0.1 的 OPEN 只有授权语义、映射与 Route 状态机。
3. **粒度够用**：PL011 与 UART10 各在自己的页上（H1、H2）；VirtIO 两种候选下都经守卫，MP 不扩大 VirtIO 的面。

代价：EL0 能写 UART10 的分频寄存器，固件分频的保留靠驱动；UART10 页的其余部分是否为空只能按 DTS 推断。

## 对已排任务的影响

各格写推荐候选下的影响，括号内是其他候选；“改判据”指按开工记录停止条件第 3 项先做计划变更的情形。推荐组合下没有一格要改判据；本任务的决定在 0.1 不新增内核入口（D5 的预备论证：MP 的映射操作与 MR 的读写操作都是 `krepi/0.1/F04/T06` D1 本来要登记的设备授权操作，其余候选的新入口都在 0.2 及以后）。

| 任务（判据） | T1 | T2 | T3 | T4 | T5 | T6 | T7 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `krepi/0.1/F04/T06` D1、D2（[`plan:320`][plan]） | 不影响（0.1 用 T7） | 不影响 | 不影响 | 不影响 | 不影响 | 不影响 | 引用：MP 的映射操作，PL011 与 UART10 映射、VirtIO 经守卫；（MR：读写两个操作，三类都中介） |
| `krepi/0.1/F04/T06` D3、D4 | 不影响 | 引用：IR-1 即 D3；（IR-2、IR-3：0.2 迁移，0.1 判据不改） | 不影响 | 不影响 | 不影响 | 不影响 | 引用：D4 的撤权顺序（MR 下“解除映射加 TLBI”一步为空，判据按计数回到基线判定，推断不改） |
| `krepi/0.1/F04/T06` D5、D6 | 不影响 | 不影响 | 引用：EL1 固定 DMA 区在 0.2 改接（DA-3：推广） | 引用：该区是 DR22 条目（三个候选相同） | 不影响 | 不影响 | 引用：D6 的 XG 触发（MR：不触发） |
| `krepi/0.1/F04/T01` D2、D4（[`plan:315`][plan]） | 不影响 | 不影响 | 不影响：0.1 经固定区 | 不影响 | 不影响 | 不影响 | 引用：UART 服务的驱动经 MP 的映射页 |
| `krepi/0.1/F05/T02` D5（[`plan:345`][plan]） | 不影响 | 不影响 | 不影响 | 不影响 | 不影响 | 不影响 | 引用：UART10 的 EL0 驱动经映射页 |
| `krepi/0.1/F02/T02` D2（[`plan:265`][plan]） | 不影响 | 不影响 | 不影响 | 不影响 | 引用：可信边界表的依赖措辞按 FC-1（FC-2：改判据） | 不影响 | 不影响 |
| `krepi/0.1/F04/T07` D3、D4（[`plan:321`][plan]） | 不影响 | 不影响 | 不影响 | 不影响 | 引用：范围即 D3（FC-3：改判据；单独文件时的范围见批 1 的 S4） | 不影响 | 不影响 |
| `krepi/0.1/F02/T03` D4、D6（[`plan:266`][plan]） | 不影响 | 引用：子设备各一个绑定（IR-3：共用线的子源状态） | 不影响 | 引用：入站窗口与 bus master 的设置者按 TB-1（0.2） | 不影响 | 不影响 | 不影响 |
| `krepi/0.1/V00/T10` D1、D2（[`plan:385`][plan]） | 不影响 | 不影响 | 引用：0.1 的 DMA 类只有固定区 | 引用：DMA 类的写法 | 引用：DR11 一项与入口范围的负例 | 引用：mailbox 一项含 EL0 服务（MB-2、MB-3：只有固件） | 不影响 |
| `krepi/0.1/V00/T04` D3、D4（[`plan:386`][plan]） | 不影响 | 不影响 | 不影响 | 引用：环境前提的 DR22 例外 | 引用：“固件按 DR11 处理 cache”即 FC-1 的约定 | 引用：组件清单含 mailbox 服务（0.2 起） | 不影响 |
| `krepi/0.1/F01/T04` D1（[`plan:248`][plan]） | 引用：显示寄存器按页映射（MM-2：显示列表与模式寄存器的每次写入一次 SVC；MM-3：显示列表与扫描地址寄存器经中介） | 引用：完成与 vblank 的绑定（IR-2：事件以消息到达；IR-3：`disp_intr` 的子源各记状态） | 引用：扫描缓冲是 DMA 缓冲对象（DA-2：取自驱动域的池；DA-3：驱动看不到总线地址，以缓冲句柄经中介写扫描地址） | 引用：显示驱动在可信基（TB-2：拆成 DMA 核心与模式、事件进程；TB-3：不进） | 引用：交接时的扫描状态（三个候选相同） | 引用：显示时钟经 mailbox 服务；不用帧缓冲分配标签（MB-2：时钟请求经内核中介；MB-3：不切换模式，只用固件设定的模式） | 不影响 |
| `krepi/0.1/F04/T04` D3（单镜像） | 不影响 | 不影响 | 不影响 | 不影响 | 不影响 | 不影响 | 不影响：两种都不按 profile 互斥 |
| `krepi/0.1/F03/T09` D1、`krepi/0.1/F03/T05` D4、`krepi/0.1/F06/T01` D6 | 不影响（这三行只受批 1 的 S4 影响） | 同 | 同 | 同 | 同 | 同 | 同 |

决定蕴含的以后的入口（D5：由 `krepi/0.1/F04/T06` 的设备授权契约按共用判据 CT、OP，或目标全集 0.2「设备权限、输入与显示」登记，不在本任务登记）：设备授权的映射（MP，0.1）或中介读写（MR，0.1）；IRQ 的 arm、ack 与 wait（0.1，`krepi/0.1/F04/T06` D3）；DMA 授权对象的申请、封存与解除、缓存维护与释放（DA-1，0.2）；MB-2 下的固件请求入口（0.2）。

## D4 预览

D4 在 ADR 提交中改写目标全集（批 3）。下面写本提案各项落到分母清单 D4 的哪些行；存储与启动各行（S1–S5）在批 1 的提案中。

### 可信基条目清单（草稿）

按冻结判据 D4 的判断，每项写受信的对象与性质、所在、对应 `krepi/0.1/V00/T10` D1 的哪一类（[`plan:385`][plan]）、验证等级与承接、检测或缩小的途径。按推荐候选写；括号内是其他候选下的变化。

| # | 受信的对象与性质 | 所在 | `tcb.json` 的类 | 验证等级与承接 | 检测或缩小的途径 |
| --- | --- | --- | --- | --- | --- |
| C1 固件一致性约定（DR11，按 T5） | 固件进入内核之前把映像、DTB 与它为内核装载的其他文件写到 PoC，这些范围在缓存中没有脏行；进入之后除 CPU、受信驱动的 DMA、固件写回 mailbox 请求的属性缓冲与固件在其保留区内的访问外没有写者；交接时仍在进行的扫描只读固件保留区（FC-2：只剩其他主控与系统缓存两点；FC-3：缓存中没有有效行） | 固件（Pi 5 的 EEPROM、启动固件与 BL31；QEMU 的 loader） | 固件（DR11、mailbox） | 不验证（固件）；内核一侧的入口维护范围是 0.2「证明：cache/TLB 原语与缓存维护范围」的对象 | 检测：Pi 5 HIL 的 cache-on 测试与入口范围的负例（`krepi/0.1/F02/T02` D2、`krepi/0.1/V00/T10` D2），固件版本登记表，升级即复验；缩小：改用 FC-2 |
| C2 无 IOMMU 时做 DMA 的驱动（DR22，按 T4） | 0.1：VirtIO-blk 在 EL1 持有的固定 DMA 区及其守卫（内核映像中一个对齐的 4 KiB 页，不映射到 EL0，描述符检查后才发布，EL0 不提交 DMA 或物理地址，[`plan:320`][plan] D5）；受信的性质：设备只按已发布的描述符访问该页。0.2 起：每个编程 DMA 的 EL0 驱动整个进程，含显示驱动（扫描 DMA）、xHCI、SDHCI ADMA2、RP1 以太网、改接后的 VirtIO-blk 与设置 PCIe 入站窗口和 bus master 的组件；受信的性质：设备只访问该驱动持有的 DMA 缓冲（TB-2：DMA 核心；TB-3：EL1 守卫） | 0.1 在 EL1；0.2 起在 EL0 | DMA（DR22，含 VirtIO 的 EL1 固定 DMA 区） | 0.1 的守卫：`krepi/0.1/F04/T06` D6 的 OPEN 承接 0.2「证明：设备授权与 IRQ 路由」；EL0 驱动：至少 A2，0.3「EL0 可信基可执行规格」，清单在实例化时按本条冻结；0.2 先于 A2 运行的写明当前等级 | 检测：撤权与死亡时的排空负例（0.1 的 poison 用例，0.2 DMA 授权对象的在途撤销反例）；缩小：经验证的 IOMMU 或等效约束，BCM2712 的 IOMMU4、IOMMU5 与 PCIe 入站窗口是候选途径（H5、H6），都未验证 |
| C3 固件 mailbox（按 T6） | 固件经 mailbox 提供的运行期服务（固件受信）；EL0 mailbox 服务：独占 mailbox 的寄存器与属性缓冲，只转发清单为各客户列出的标签，不让固件按客户给的地址读写内存（MB-2：内核中介，不是 EL0 组件；MB-3：只有固件，运行期不用） | 固件；EL0（0.2 起） | 固件（DR11、mailbox） | EL0 服务至少 A2，0.3「EL0 可信基可执行规格」（加入名单）；固件不验证 | 检测：标签白名单的负例（0.2 实例化时写定）；缩小：改用 MB-3 |
| C4 就代码与更新完整性受信的存储组件（可选，按批 1 的 S1、S3） | 按批 1 合入后的提交补列 | — | — | — | — |

### 目标全集（`plans/krepi-target-scope.md`@`57e383d`，本提案涉及的行）

| 组 | 行 | 推荐候选下的改法或结论 | 其他候选下 |
| --- | --- | --- | --- |
| 须更新 | [`scope:280`][ts] | “`krepi/0.1/F01/T03`（设备信任模型）”加新 ADR 的链接与摘要，同该行 `krepi/0.1/F01/T02` 的写法：“MMIO 映射页，IRQ 经通知位，内核 DMA 授权对象；做 DMA 的驱动与 mailbox 服务整个进程在 EL0 可信基” | 摘要按所选改 |
| 须更新 | [`scope:289`][ts] | 前提列的 `krepi/0.1/F01/T03` 加 ADR 链接；“内核 DMA 授权对象（锁页、封存、总线地址类型、缓存维护调用、停止读回排空与隔离）”不改；“受信 EL0 固件 mailbox 服务”后加“（按清单的标签白名单，进 EL0 可信基）”；读法第 3 条之外的内容不动 | DA-2：DMA 授权对象改为“root 按清单签发的 DMA 池（启动时划出，整池排空与隔离）与缓存维护调用”；DA-3：改为“EL1 DMA 守卫（逐设备类检查描述符与扫描地址）”；MB-2：改为“内核的固件 mailbox 中介（按 capability 的标签集合）”；MB-3：删去 mailbox 服务 |
| 须更新 | [`scope:322`][ts] | “没有 IOMMU 时做 DMA 的 EL0 驱动（清单在实例化时按 DR22 的可信基清单冻结）”的括号改为“按新 ADR 的可信基条目清单冻结，含显示驱动”；对象中加“受信 EL0 固件 mailbox 服务”；存储组件一句按批 1 | TB-2：“做 DMA 的驱动的 DMA 核心”；TB-3：删去 DMA 驱动一项；MB-2、MB-3：不加 mailbox 服务 |
| 须更新 | [`scope:308`][ts]、[`scope:312`][ts] | 归批 1；`scope:312` 的“Pi 5 SDHCI ADMA2 驱动经 DMA 授权”在 DA-1 下不改 | DA-2：“经驱动域的 DMA 池”；DA-3：“经 EL1 守卫” |
| 视决定而改 | [`scope:79`][ts] | 随 `scope:322` 加受信 EL0 固件 mailbox 服务 | MB-2、MB-3：不改 |
| 视决定而改 | [`scope:297`][ts] | “MMIO 授权与撤权”不改（MM-1、MP） | MM-2、MM-3、MR：加“逐寄存器中介的白名单检查” |
| 视决定而改 | [`scope:299`][ts] | 不改（FC-1：入口缓存维护范围的区间正确性） | FC-2：加“set/way 维护序列”；FC-3：删去入口范围一项（随计划变更） |
| 视决定而改 | [`scope:313`][ts] | “经 mailbox 的固定档位频率策略”改为“经 mailbox 服务的固定档位频率策略”（措辞，可不改） | MB-2：“经内核 mailbox 中介的”；MB-3：改为“按 `config.txt` 固定的频率，固件自主降频” |
| 视决定而改 | [`scope:319`][ts] | 不改（dma-authority 即 DA-1 的对象） | DA-2：“DMA 池的签发与整池回收”；DA-3：“EL1 DMA 守卫” |
| 视决定而改 | [`scope:321`][ts]、[`scope:335`][ts] | 不改 | DA-2：`scope:335` 的“DMA 经授权”改为“DMA 经驱动域的池” |
| 视决定而改 | [`scope:446`][ts]、[`scope:451`][ts]、[`scope:464`][ts]、[`scope:475`][ts] | `scope:451` 的前提列写新 ADR 的链接；其余不改 | TB-3：`scope:475` 的 0.3「EL0 可信基可执行规格」（无 IOMMU 的 DMA 驱动）删去 |
| 只核对 | [`scope:88`][ts]、[`scope:106`][ts]、[`scope:110`][ts]、[`scope:111`][ts]、[`scope:154`][ts]、[`scope:156`][ts]、[`scope:170`][ts]、[`scope:291`][ts]、[`scope:381`][ts]、[`scope:383`][ts]、[`scope:384`][ts]、[`scope:387`][ts]、[`scope:391`][ts]、[`scope:423`][ts]、[`scope:428`][ts]、[`scope:431`][ts]、[`scope:432`][ts]、[`scope:435`][ts]、[`scope:447`][ts]、[`scope:450`][ts]、[`scope:466`][ts]、[`scope:467`][ts]、[`scope:518`][ts]、[`scope:520`][ts]、[`scope:522`][ts]、[`scope:64`][ts]、[`scope:65`][ts]、[`scope:72`][ts]、[`scope:77`][ts] | 与推荐一致，不改；接口表的 `scope:88`、`:106`、`:110`、`:111` 按开工记录“ADR 提交”一条处理；`scope:381–391` 中的这五行按读法第 3 条不改；DR 表的 `scope:154`、`:156`、`:170` 是定义，不改 | MM-2、MR：`scope:106` 的“MMIO 与 IRQ 白名单”仍成立 |

分母清单 D4 的其余各行（存储栈、启动包与装载布局）属批 1。负责人推迟第 1 或第 2 项时，`scope:297` 只因它们列入，仍核对，写明推迟的去向（停止条件第 7 项）。

## D6 预览

D6 在 ADR 合并后改写 krepi 的架构页与 `docs/security.md` 的 K1–K5（批 4，1 个 krepi PR）。下面是分母清单 D6 中受本提案各项影响的各处（第 8–12、14–16、20、22、23 处与 K4、K5 属批 1）；拟文放在代码围栏内，按公开文字的规则：英文，不写规划编号、决策过程、发现与 DR 编号，不写私有仓库名；落点在批 4 写定。

| # | 位置 | 现行（摘要） | 按推荐的处理 | 选其他候选时 |
| --- | --- | --- | --- | --- |
| 1 | `KA:900–901` | Open design questions 第一条：存储架构与无 IOMMU 设备的信任模型 | 删去整条，两份提案都决定后由批 4 删去；导言与其余两条不动 | 推迟第 1 或第 2 项时仍删去整条，架构页不写推迟（停止条件第 7 项） |
| 2 | `KA:825–831` | 驱动只得到清单授予的寄存器区间与中断；内核识别、屏蔽或结束中断并通知驱动；驱动清除原因后经绑定重新使能 | 拟文 2 | MM-2、MR：改写为中介；MM-3：两种窗口；IR-2：消息投递；IR-3：active 态与停用；推迟第 1 或第 2 项：相应句子确认不变 |
| 3 | `KA:833–839` | 设备权力的范围；CPU 解除映射不停止 DMA；死亡时停止、排空或复位，确认不了就隔离；没有经验证的 IOMMU 约束时做 DMA 的驱动在可信基 | 拟文 3 | DA-2：DMA 池；DA-3 与 TB-3：EL1 守卫；TB-2：DMA 核心；MB-2：内核中介；MB-3：删去 mailbox 一句 |
| 4 | `KA:110` | 设备目录一行 | 确认不变 | 同 |
| 5 | `KA:111` | 设备授权：MMIO 窗口与 IRQ 绑定 | 确认不变 | MR（与 MM-2）：“An MMIO window that the kernel accesses for the driver, and an IRQ binding” |
| 6 | `KA:418–425` | 不是 VM 对象的映射，含设备授权的 MMIO 页；EL1 固定 DMA 区不映射到 EL0 | 确认不变（MP 下设备授权的 MMIO 页即此；DMA 缓冲对象的映射按共享 VM 对象的规则，推断，不属本段）；启动包的部分属批 1 | MR：删去“and the MMIO pages of a device grant”；DA-2：加“and the DMA pool of a grant” |
| 7 | `KA:86–88` | 原型的入口只失效自身映像范围，依赖未证明的固件一致性约定，该约定是可信项 | 拟文 7 | FC-2、FC-3：改写入口维护与约定的内容 |
| 13 | `KA:33` | Block driver：Granted MMIO, IRQ and DMA buffers | 确认不变（T3、T4 的部分；S1 的部分属批 1） | DA-3：“DMA through a region that the kernel holds” |
| 17 | `KA:204–209` | 未排空的 DMA 所及的内存保持 pending 或隔离 | 确认不变 | 同 |
| 18 | `KA:388–393`、`:427–430` | 复用等 DMA 结束；共享对象的页在 DMA 确认结束后回收 | 确认不变（DMA 缓冲对象按同一规则回收）；`:389` 的 W^X 一句不改 | DA-2：加“a DMA pool is reclaimed as a whole” |
| 19 | `KA:784` | 共享状态含设备目录、设备授权与 IRQ 路由 | 确认不变（启动包目录的部分属批 1） | 同 |
| 21 | `KA:841–846` | Pi 5 PCIe 与 RP1 的交接基线 | 确认不变（第 2、3 处不改动它，其问题见 KD-96） | 同 |
| K1 | `KS:39–42` | Trusted 名单 | 拟文 K1：加 mailbox 服务 | MB-2、MB-3：不改；TB-2：“the DMA cores of drivers that program DMA” |
| K2 | `KS:55–58` | 驱动与设备：不做 DMA 的驱动只持清单授予的寄存器与中断 | 确认不变 | 同 |
| K3 | `KS:59–60` | 固件受信，DTB 按不可信输入有界解析 | 拟文 K3 | FC-3、MB-3：括注改写 |

拟文 2（替换 `KA:825–831`）：

```markdown
## Devices and DMA

A driver in EL0 holds a device grant, which only the root issues from the
device directory: the MMIO windows of one device and its interrupt binding.
The kernel maps the windows as whole 4 KiB pages into the address space of
the driver, as Device-nGnRnE memory that is not global, readable and
writable at EL0 and never executable. EL0 never names a physical address, a
size or memory attributes, and a futex operation on these pages fails. A
page that holds registers of more than one device is granted whole to one
domain, which then holds the authority of each of those devices; such a
grant does not isolate them from each other. At first the VirtIO MMIO
transports on QEMU virt are the exception: their registers set the
addresses of the queues that the device reads, so the kernel never maps
them, and the driver reaches them only through the kernel, which checks
each access. Drivers cannot map other physical memory or configure the GIC.

The kernel delivers an interrupt as a bit of the notification that the
binding names, and at most one event of a binding is pending at a time. A
binding delivers nothing before its first arm. For a level-triggered source
the kernel masks the line before it ends the interrupt at the controller;
the driver clears the cause at the device and then acknowledges the event
with the epoch and sequence of the binding, which unmasks the line. An
acknowledgement with an old epoch and a repeated arm are refused.
Revoking a grant, or the death of its holder, masks the line and discards a
pending event, then removes the mappings and waits for the TLB
invalidation, and only then releases the references.
```

拟文 3（替换 `KA:833–839`）：

```markdown
Device authority covers MMIO, interrupts, DMA buffers, clocks and resets,
and buffers in flight. A driver gives a device memory only through DMA
buffer objects that the kernel allocates for it and charges to its quota:
their pages stay resident, the driver learns their bus addresses, which are
a type of their own and not CPU physical addresses, and the kernel performs
the cache maintenance that the driver asks for on them. While a device owns
a buffer, its mappings and memory attributes do not change. Unmapping memory
from the CPU does not stop DMA. When the holder of a grant dies or the grant
is revoked, the device is stopped, read back and drained, or reset, before
its buffers are reclaimed. A timeout is not a confirmation: memory whose
drain is not confirmed stays quarantined and the device stays disabled.

No device path has an IOMMU or an equivalent constraint that is verified.
Every driver that programs DMA is therefore part of the trusted base as a
whole process, trusted only to let its devices reach the DMA buffers that
it holds. So is the service that alone passes requests to the firmware
mailbox, because the firmware reads and writes memory at the address that a
request names; it forwards to each client only the requests that the
manifest allows that client. Each of these components is held to an
executable specification of its own, and running it in EL0 gives only
partial isolation against CPU faults. At first the only DMA is that of the
VirtIO block device on QEMU virt, through a fixed region that the kernel
holds and never maps into EL0: the kernel checks a request before it
publishes it to the device, and the driver names no address.

The display device service allocates the buffers that a display scans out,
as DMA buffers of its display driver, and grants mappings of them to its
holders: the kosmo display server and a minimal recovery client of krepi
that shows only prerendered images and status codes. A holder never
supplies the pages that a device scans out. A holder that dies loses only
its mappings, and the service keeps showing the last frame.
```

拟文 7（替换 `KA:86–88`；启动包是单独文件时，末句按批 1 的 S4 加该文件）：

```markdown
- The firmware coherence convention is a trusted item: before it enters the
  kernel, the firmware writes the image, the device tree and any other file
  it loads for the kernel to the point of coherency and leaves no line of
  these ranges dirty in a cache, and afterwards nothing writes memory except
  the CPUs, the DMA of trusted drivers, the firmware when it answers a
  mailbox request in the buffer of that request, and the firmware in its
  reserved memory. A scan-out that the firmware leaves running reads only
  firmware reserved memory. With its caches still off, the entry code
  invalidates every data cache line from the start of the image to the end
  of the boot bundle by address, and then the instruction cache; it relies
  on no other cache state that the firmware leaves.
```

拟文 K1（替换 `KS:39–42`）：

```markdown
**Trusted.** The kernel, the root, drivers that program DMA, the service
that passes requests to the firmware mailbox, the firmware, the hardware,
the pinned toolchain and CI, and the components that the
[integrity policy](#integrity-policy) trusts. The proof checker is the
logical trusted base of proof-checking results.
```

拟文 K3（替换 `KS:59–60`）：

```markdown
- Firmware and kernel: the firmware is trusted, including the coherence
  convention that the kernel relies on at entry
  ([boot](architecture.md#boot-and-the-resident-root)) and the services
  behind its mailbox ([devices](architecture.md#devices-and-dma)), but the
  kernel parses the device tree as untrusted input, with bounds.
```

链接：拟文 2、3 所在的一节在批 4 链接 `docs/domains/README.md` 的 devices-dma 域（`docs/domains/README.md:29`）与 `docs/formal-verification.md` 的 trusted boundary 一节（冻结判据 D6 的举例）。

## ADR 合并时登记为发现或协调的位置

下列文字与推荐候选不一致或需要协调，不在 D4 与 D6 的分母内，ADR 合并时逐处登记为发现（开工记录“ADR 提交”一条）；负责人在 D3 批准随附改写的除外。

- [`krepi-plan:200`][kp]：EL0 可信基名单没有 mailbox 服务（MB-1 时）；[`a19:42`][a19] 是 ADR，不改，名单的补充写在本 ADR。
- `KF:2036–2038`（krepi 可信边界表）：“Firmware entry and the firmware coherence convention”一行写“beyond its own image range”，FC-1 下范围到启动包末尾；“Firmware mailbox services”一行只写固件，MB-1 下 EL0 服务同为可信项。D6 不改 KF（开工记录停止条件第 6 项），归 `krepi/0.1/V00/T10`（与 KD-01 同一处）。
- [`mk:76`][mk]“白名单 MMIO 映射”：与 MM-1、MP 一致；选 MM-2、MR 时要改为中介。
- [`mk:55`][mk]、[`mk:56`][mk]、[`mk:111`][mk]、[`mk:135`][mk]–[`mk:137`][mk]，[`ifc:29`][ifc]，[`hw:13`][hw]、[`hw:25`][hw]：与推荐一致；选 DA-2、DA-3 时 [`ifc:29`][ifc] 的“DMA/复位域”要写明池或守卫；[`hw:25`][hw] 的“IOMMU/缓存一致性必须逐设备路径核实”与本批登记的 IOMMU 发现相关。
- krepi `docs/domains/README.md:29`（devices-dma 域含 firmware mailbox）：一致，不登记。

## 不在本提案

照抄任务行（[`plan:247`][plan]）中与 D2 相关的部分：0.1 设备授权切片的实现（`krepi/0.1/F04/T06`）；完整设备授权与 DMA 实现（目标全集 0.2「设备权限、输入与显示」）；可信基清单 `tcb.json`（`krepi/0.1/V00/T10`）与声明（`krepi/0.1/V00/T04`）。另按开工记录：

- 显示与输入驱动的形态、开发显示路径、渲染路径的硬件一侧与连接方式（`krepi/0.1/F01/T04`）；显示与输入设备服务接口的其余操作、最小帧缓冲子集的冻结与最小恢复客户端的落点（目标全集“0.2 前复核的输入：kosmo 长期规划”）；完成与 vblank 事件交给持有者的接口；显示协议与显示服务器（kosmo）。
- PCIe 入站窗口、bus master 与首个中断配置（DR13、DR14 与负责人 ADR）；RP1 总线管理域；BCM2712 IOMMU 的编程（本批登记为发现）。
- 电源管理与背光（`krepi/0.1/F01/T05`）；热与频率策略的实现（0.3「电源、热与生命周期设备」）；mailbox 标签清单的冻结（0.2 实例化）。
- 存储架构、启动包的交付方式与 Pi 5 的装载布局（批 1）。
- krepi `docs/formal-verification.md` 的可信边界表、KS 中 K1–K5 之外的各处（D6 不改，与 ADR 不一致时登记）。

## 参考文献

本次打开并核对过原文的来源（核对日期 2026-11-09）：

- [RPi-DTS] Raspberry Pi Linux 内核树，分支 `rpi-6.18.y` 的提交 `ef71464298cd2dd89f6d190c08e812296240281e`，经只读的 `gh api repos/raspberrypi/linux/contents/<路径>?ref=<提交>` 取得：`arch/arm64/boot/dts/broadcom/bcm2712.dtsi`、`bcm2712-ds.dtsi`、`bcm2712-rpi.dtsi`、`bcm2712-rpi-5-b.dts`、`rp1.dtsi`。https://github.com/raspberrypi/linux/tree/ef71464298cd2dd89f6d190c08e812296240281e/arch/arm64/boot/dts/broadcom
- [RPi-IOMMU] 同一提交的 `drivers/iommu/bcm2712-iommu.c`。
- [RPi-FW] 同一提交的 `include/soc/bcm2835/raspberrypi-firmware.h` 与 `drivers/firmware/raspberrypi.c`。
- [RPi-Mailbox] Raspberry Pi firmware wiki，“Mailbox property interface”（“The response overwrites the request.”；“Allocate buffer”的响应为“frame buffer base address in bytes”与“frame buffer size in bytes”；“Lock buffer in place, and return a bus address.”；“Calls the function at given (bus) address and with arguments given.”）。https://github.com/raspberrypi/firmware/wiki/Mailbox-property-interface
- [RPi-config] Raspberry Pi documentation，“config.txt”（`disable_splash`：“If `disable_splash` is set to `1`, the rainbow splash screen will not be shown on boot. The default value is `0`.”）。https://www.raspberrypi.com/documentation/computers/config_txt.html
- [Linux-booting] Linux 内核文档 `Documentation/arch/arm64/booting.rst`，标签 `v6.18`，经只读的 `gh api` 取得。https://github.com/torvalds/linux/blob/v6.18/Documentation/arch/arm64/booting.rst
- [Linux-gic] Linux 内核源码 `drivers/irqchip/irq-gic.c`，标签 `v6.18`，经只读的 `gh api` 取得。https://github.com/torvalds/linux/blob/v6.18/drivers/irqchip/irq-gic.c
- [QEMU-virt] QEMU 源码，标签 `v8.2.2`（krepi CI 所用的版本）：`hw/arm/virt.c` 与 `include/hw/arm/virt.h`，经只读的 `gh api` 取得。https://github.com/qemu/qemu/blob/v8.2.2/hw/arm/virt.c

[plan]: ../../plans/krepi-0.1.md
[ts]: ../../plans/krepi-target-scope.md
[kp]: ../../plans/krepi.md
[mig]: ../../plans/krepi-id-migration.md
[sa]: ../../archive/plans/archive/system.md
[sr]: ../../progress/history/krepi/2026-11-09-f01-t03-start.md
[a05]: ../decisions/0005-rust-microkernel.md
[a19]: ../decisions/0019-krepi-layout-tiers-checkpoints.md
[a20]: ../decisions/0020-krepi-threat-model-integrity.md
[a21]: ../decisions/0021-krepi-object-abi-vm-execution.md
[a33]: ../decisions/0033-kosmo-long-term-plan.md
[ptm]: krepi-threat-model-integrity.md
[mk]: ../architecture/microkernel.md
[ifc]: ../architecture/interfaces.md
[hw]: ../architecture/hardware-platform.md
