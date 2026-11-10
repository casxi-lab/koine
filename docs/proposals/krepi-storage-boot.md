# krepi 存储架构、启动包的交付方式与 Pi 5 的装载布局：比较提案

- **性质**：`krepi/0.1/F01/T03` 批 1 的比较提案，覆盖判据 D1，交负责人决定。每项不超过 3 个候选；标“推荐”的是起草建议，不是决定。负责人决定后由 ADR 记录（D3–D5），规则再写进 krepi 的架构页与 `docs/security.md` 的 K4、K5（D6）。本提案不增加任何任务的交付物或判据（TS-01）。设备信任模型（D2）在批 2 的 `docs/proposals/krepi-device-trust.md`，两份提案的决策摘要分开编号。
- **基线**：casxi-build `main@fb262b1`，本文 casxi-build 文件的行号都按这个提交。与开工记录的基线 `57e383d` 相比，所引文件中只有 `plans/krepi-0.1.md` 的 :262、:264、:398 三行被原位改写（`krepi/0.1/F02/T04` 开工时的计划变更），`plans/krepi-id-migration.md` 只在末尾加了一节，其余所引文件不变，所以开工记录中的 P:n、scope:n、A20:n 等行号照用；状态页的行号有变化，本文按节引用。krepi `main@3d3c62c`；原型树 `legacy/2026-11-03`，即提交 `ec8305c`，下文写作 `legacy@ec8305c`，只用 `git show` 读取。本提案没有引用 CAS 项目的内容。
- **判据与章节**：D1 → [S1 只读系统映像卷](#s1-只读系统映像卷d1)、[S2 VFS 与命名空间服务](#s2-vfs-与命名空间服务d1)、[S3 可写文件系统后端与盘上格式](#s3-可写文件系统后端与盘上格式d1)、[S4 启动包的交付方式](#s4-启动包的交付方式d1)、[S5 Pi 5 的装载布局](#s5-pi-5-的装载布局d1)，每节一张比较表。S1–S3 的每个候选各有 DR21 一格与 DR05 一格（开工记录读法第 8 条）；S4 另有“DR05 与 DR02”一行，S5 的最大尺寸一行与 `krepi/0.1/F04/T07` D3 的 $B$ 比较。[对已排任务的影响](#对已排任务的影响)、[D4 预览](#d4-预览)、[D6 预览](#d6-预览)、[ADR 提交随附的改动](#adr-提交随附的改动)与 [ADR 合并时登记为发现或协调的位置](#adr-合并时登记为发现或协调的位置)是为 ADR 准备的材料，本批不勾选 D2–D6。负责人要决定的 5 项汇总在[决策摘要](#决策摘要)。
- **状态与开工记录**：[krepi 0.1 状态][st]；[开工记录][sr]，D1–D6 的冻结判据与分母清单以它为准。
- **写法**：引号内是原文；标“推断”的是本文的分析；方括号键见[参考文献](#参考文献)，上游资料的核对日期都是 2026-11-09。casxi-build 文件按下表缩写，`缩写:行` 链接到该文件。krepi 文件写作 `KA:行`（`krepi@3d3c62c docs/architecture.md`）、`KS:行`（`docs/security.md`）、`BP:行`（`docs/domains/boot-platform/README.md`），其他 krepi 文件写 `krepi@3d3c62c 路径:行`；原型树写 `legacy@ec8305c 路径:行`。S1-1 至 S5-3 是本提案五节的候选编号；K1–K5 与“第 n 处”指开工记录分母清单 D6 的各处。

| 缩写 | 文件 | 缩写 | 文件 |
| --- | --- | --- | --- |
| `plan` | [`plans/krepi-0.1.md`][plan] | `a05` | [`docs/decisions/0005-rust-microkernel.md`][a05] |
| `scope` | [`plans/krepi-target-scope.md`][ts] | `a19` | [`docs/decisions/0019-krepi-layout-tiers-checkpoints.md`][a19] |
| `krepi-plan` | [`plans/krepi.md`][kp] | `a20` | [`docs/decisions/0020-krepi-threat-model-integrity.md`][a20] |
| `mig` | [`plans/krepi-id-migration.md`][mig] | `a21` | [`docs/decisions/0021-krepi-object-abi-vm-execution.md`][a21] |
| `sa` | [`plans/archive/system.md`][sa] | `a34` | [`docs/decisions/0034-krepi-process-posix-linux-baseline.md`][a34] |
| `arc` | [`progress/archive/system.md`][arc] | `mk` | [`docs/architecture/microkernel.md`][mk] |
| `t04s` | [`progress/history/krepi/2026-11-09-f02-t04-start.md`][t04s] | `ifc` | [`docs/architecture/interfaces.md`][ifc] |
| `sr` | [`progress/history/krepi/2026-11-09-f01-t03-start.md`][sr] | `hw` | [`docs/architecture/hardware-platform.md`][hw] |

## 决策摘要

负责人要决定 5 项，每节 1 项。“选其他候选时”一栏写主要变化，以及与其余各项的配合。推荐组合是 S1-2、S2-2、S3-3、S4-1、S5-2；各项之间的配合另见各节表末的“与其他各项的配合”一行。

| # | 决定项 | 候选 | 推荐 | 主要理由 | 选其他候选时 |
| --- | --- | --- | --- | --- | --- |
| 1 | 只读系统映像卷（卷格式、校验粒度、卷布局、校验组件与执行权来源） | S1-1 卷级哈希树；S1-2 逐文件哈希树加清单；S1-3 逐文件整体摘要加清单 | S1-2 | 清单的根摘要绑定在内核映像中，每个 A/B 槽一个卷槽（[`a20:39`][a20]）；只读映像服务在块层、块驱动之上，读入每个 4 KiB 块（含重新读入）都按所在文件的树校验，文件服务不进可信基；完整性与执行权都到文件一级，0.3 的已安装包可用同一格式在读取时校验 | S1-1：校验组件最小，但文件到块的对应由不受信的文件服务解释，执行权只能到块一级（被攻破的文件服务能把已批准的块拼成可执行对象，推断），这一弱化要负责人认可；S1-3：格式最简单，但第一次使用前读完整个文件，页面常驻内存，可装载的最大文件受 RAM 限制 |
| 2 | VFS 与命名空间服务（所在域、命名空间的授权、挂载） | S2-1 单一文件服务；S2-2 文件服务持命名空间，持久后端各成一域；S2-3 命名空间服务转交后端会话 | S2-2 | 客户只与文件服务通信，命名空间与挂载都经文件服务（[`a34:38`][a34]）；只读映像与可写文件系统各在自己的域，可写卷的断电恢复缺陷不影响只读映像（[`scope:364`][ts]）；0.1 的文件服务不经手 worker 映像，不就完整性受信 | S2-1：往返最少，但可写文件系统的故障使全部挂载与只读映像一起失效；S2-3：打开之后直接与后端通信，但跨挂载点的路径要回到命名空间服务重新解析，撤销挂载要撤回已交出的后端会话，配额分散在各后端 |
| 3 | 可写文件系统后端与盘上格式（原 OD-24，DR23 第三项） | S3-1 FAT32 加服务层提交协议；S3-2 littlefs v2 的盘上格式；S3-3 krepi 的写时复制格式（双超级块） | S3-3 | 提交是写新块、写屏障、写另一个超级块槽，同卷 rename 与 fsync 都是一次提交，断电恢复只读两个超级块，扫描量固定（[`mk:153–155`][mk]）；每次提交 2 个写屏障，在 DR21 的写入方式下代价最小；硬链接与权限元数据由格式承载；纯核心可按可证明设计规则写，存储组件的规格做到 A2 | S3-1：介质在 PC 上可读写，但格式不能断电恢复，原子替换与耐久要由服务层的提交记录补足，断电后要扫描整个 FAT，DR23 写明的“FAT32 只是介质原型”改为正式格式；S3-2：已有的断电安全设计、BSD-3-Clause，rename 原子，但参考实现是 C，块分配要扫描整个文件系统（完整扫描 O(n²)），没有硬链接与 POSIX 权限位 |
| 4 | 启动包的交付方式 | S4-1 嵌入内核映像；S4-2 单独文件，位置经设备树 `/chosen`；S4-3 单独文件，装在板常量地址 | S4-1 | ADR-0020 决策 6 写明嵌入且 root 直接读取时 0.1 不新增工作（[`a20:39`][a20]）；镜像摘要覆盖启动包，阶段门第 1 项与各任务行不变；入口缓存维护是映像一段，固件一致性约定的范围不扩大 | S4-2、S4-3：都要先做计划变更（[`a20:39`][a20]，开工记录停止条件第 3 项），镜像变为两个文件，root 在运行时比较摘要，固件一致性约定要扩到启动包；S4-2 还要把 QEMU 改为 Linux Image 引导（QEMU 只为 Linux 映像装入 `-initrd`），改变已结案的 QEMU 交接；S4-3 的入口缓存维护是两段 |
| 5 | Pi 5 的装载布局（DTB 的放置与留给内核加启动包的最大尺寸） | S5-1 DTB 固定在 `0x0100_0000`；S5-2 DTB 固定在 `0x1000_0000`；S5-3 不设地址，由固件选择 | S5-2 | 映像在 `0x80000`，五种 RAM 型号上都留出 255.5 MiB（8 GB 之外的型号为推断），远大于 $B$；0.2 的首个 Python 与 Lean 样例在只读卷（0.3）之前只能放进启动包（推断），避免重演 DR05 的固定小上限；构建期可以检查映像与 DTB 不重叠 | S5-1：原型的产品配置，留出 15.5 MiB，0.1 的实测只要不超过它即满足 $B$，0.2 的样例可能超出（推断）；S5-3：位置与最大尺寸只能在实机上测得，只有 8 GB 板可测，`krepi/0.1/F04/T07` D4 的构建期重叠检查做不到，要先改写判据 |

第 4 项与第 5 项相互依赖：S4-1 下窗口要容纳内核加启动包；S4-2、S4-3 下窗口只容纳内核，启动包另占一段，两段与 DTB 都要在 bank 0 中互不重叠。第 1 项与第 3 项相互依赖：S1-1 的卷级树不能用于可写卷上的已安装包，S1-1 下“已安装包不可变”要由 S3 的文件系统服务保证（它因此进可信基）；S1-2、S1-3 下已安装包可以在读取时按批准记录中的摘要校验，文件系统服务不就完整性受信。第 1 项与第 2 项：S1-1 下解释只读文件系统元数据的是文件服务（S2-1）或只读映像后端（S2-2、S2-3），都不受信。

## 已定约束

下列规则已由 ADR 或 krepi 的公开文档固定，本提案在它们之内比较，不重开；与之冲突的做法不列为候选（开工记录停止条件第 2 项）。编号同开工记录“已定约束”。

| # | 已定规则 | 来源 | 本提案怎样对待 |
| --- | --- | --- | --- |
| 1 | EL1 只实现机制，文件系统与普通驱动在 EL0；VFS 与初期文件后端可以在一个文件服务内，存储驱动另成域；一般存储服务不长期进入内核 | ADR-0005 决策 1、2 [`a05:11`][a05]、[`a05:12`][a05]、[`a05:24`][a05]；`KA:38–40` | 校验组件、文件服务与文件系统后端都在 EL0；内核不解析卷与文件系统 |
| 2 | ADR-0020：B7 只信经校验或认证的字节；决策 6 L-A（卷给出根摘要，与内核映像成对更新，A/B 各一份卷槽；读取时的校验放在能做到 A2 的组件（如块层），文件服务不进可信基；卷格式、粒度与布局由本任务定；启动包嵌入且 root 直接读取时 0.1 不新增工作，单独装载先做计划变更）；决策 7 E-B（已校验只读来源由提供者给执行权）；决策 9（就代码与更新完整性受信的存储组件由本任务点名，至少 A2）；决策 10（DR23 的两条边界） | [`a20:18`][a20]、[`a20:39`][a20]、[`a20:40`][a20]、[`a20:44`][a20]、[`a20:46–47`][a20]；`KS:340–354`、`KS:407–417` | S1 写根摘要、卷槽、校验组件与执行权来源；S3 写不可变与独占写；S4 写是否先做计划变更 |
| 3 | ADR-0021：OM-5 容量记录在启动包目录中；VM-3 启动包的 RX、RO 与 BootInfo 页由内核按目录项直接安装；SC-2 容量配置与启动包目录启动后只读 | [`a21:33`][a21]、[`a21:69`][a21]、[`a21:46–58`][a21] | S4 的三个候选都保持目录、容量记录与它们的只读 |
| 4 | EL0 可信基至少 A2，名单含就代码与更新完整性受信的存储组件，在 0.3「EL0 可信基可执行规格」交付 | [`a19:42`][a19]、[`krepi-plan:200`][kp]、[`scope:322`][ts] | 各候选点名的组件都按 A2 写 |
| 5 | ADR-0034 决策 3：挂载与 mount 命名空间经文件服务映射到环境的授权 VFS 命名空间，命名空间随环境而不随内核进程 | [`a34:38`][a34]；`KA:574–576` | S2 的三个候选都经文件服务挂载 |
| 6 | 显示设备服务的分界 | [`mig:924`][mig] | 不涉及本提案（批 2） |
| 7 | 可证明设计规则与 OPEN 的时限：内核新增的检查代码遵守设计规则，站点按共用判据 OP 登记，承接不晚于 0.2 | krepi `docs/conventions/provable-subset.md`；[`krepi-plan:100`][kp] | S4-3 要求内核在启动时检查单独文件的头，写明这一点 |
| 8 | 单镜像原则：每块板一个默认镜像，存储与设备路径不按编译期 profile 互斥 | [`krepi-plan:120`][kp] | 各候选在两块板上都只有一种路径 |

未列为候选的做法与它冲突的约束：

- 只在挂载时整卷校验一次、之后信任介质：第 2 项（“读取时按它校验”，[`a20:39`][a20]；B7 只信经校验的字节）。
- 由文件服务校验只读卷，或由文件服务给执行权：第 2 项（文件服务不进可信基）。
- 内核校验卷或解析文件系统：第 1 项。
- 以 CRC 或其他非密码学校验和作为接受条件：第 2 项的决策 10（[`a20:46`][a20]）。
- 块驱动与文件服务合为一域：第 1 项（存储驱动另成域）。
- 命名空间与挂载只在进程内的库中、不经文件服务：第 5 项。
- 按编译期 profile 在嵌入与单独装载之间选择：第 8 项。

## 读法与阶段划分

开工记录“执行者写定”的读法在本提案中这样落实：

1. **启动包**（读法第 6 条）指 BootInfo、启动包目录（含 OM-5 的容量记录）与其中的 root、服务和 worker 映像（`KA:50–58`、`KA:131–144`，[`a21:33`][a21]、[`a21:69`][a21]）。S4 只比较交付方式与内核得知位置的方式，目录项与 BootInfo 的字段归 `krepi/0.1/F03/T09` D1。
2. **Pi 5 的装载布局**（读法第 7 条）指 `config.txt` 中决定装载位置的各项、DTB 的放置与它留给内核加启动包的最大尺寸。映像地址 `0x80000` 与“DTB 地址取固件经寄存器传入的值”（DR08，[`scope:151`][ts]）是已有任务行的内容，三个候选都不改。只能在实机上确定的写为推断，由 `krepi/0.1/F04/T07` D4 的 HIL 确定（停止条件第 4 项）。
3. **DR21 与 DR05**（读法第 8 条）只对 S1–S3 的候选逐格写；与某个候选无关时写“不涉及”与理由。
4. **DR23**（读法第 2 条）：前两项（CRC 不是认证；A/B 只在预先批准的映像间选择）已由 ADR-0020 决策 10 处置，S1 与 S3 的比较表各有一行写候选与这两条边界的关系；第三项“正式文件系统与盘上格式经存储架构决定”就是第 3 项。
5. **“0.1 中经手 worker 映像的文件服务（若有）”**（[`a20:44`][a20]）按 S2 写：0.1 的 root 从只读启动包读服务清单与映像并请求内核装载（`KA:54–58`，VM-3），文件服务不在这条路径上（推断：三个候选相同）；以后改由文件服务把映像交给装载器时，它按决策 9 进可信基、至少 A2。

现行的阶段划分（不是约束；改变它的候选要写明要改的目标全集条目）：

| 内容 | 现行阶段与条目 | 改变它的候选 |
| --- | --- | --- |
| 只读系统映像卷、VFS 与命名空间服务、可写持久文件系统、Pi 5 SDHCI ADMA2 | 0.3「存储栈」[`scope:312`][ts] | 无 |
| 包与更新、A/B 槽、批准记录与版本下限 | 0.3「安全生命周期」[`scope:315`][ts] | 无 |
| 就完整性受信的存储组件的 A2 规格 | 0.3「EL0 可信基可执行规格」[`scope:322`][ts] | 无 |
| 启动包与大映像装载、Pi 5 装载布局 | 0.1 `krepi/0.1/F04/T07`（[`plan:321`][plan]） | 无；S4-2、S4-3、S5-3 要改写该行的判据 |
| 入口缓存维护范围的证明 | 0.2「证明：cache/TLB 原语与缓存维护范围」[`scope:299`][ts] | 无 |

## S1 只读系统映像卷（D1）

### 三个候选

- **S1-1 卷级哈希树**。卷是一个只读文件系统映像（例如 EROFS 一类为只读介质设计的格式 [EROFS]），后接覆盖整卷 4 KiB 数据块的 SHA-256 哈希树：叶是数据块的摘要，中间节点是一个 4 KiB 哈希块中 128 个子节点摘要的摘要，读取时逐块校验到根，“If they cannot be verified up to the root node of the tree, the root hash, then the I/O will fail” [dm-verity]。校验组件只看块，不解析文件系统。
- **S1-2 逐文件哈希树加清单**。卷由清单与文件内容组成。清单逐个文件列出路径、大小、类型、可执行标记与该文件 4 KiB 块上 SHA-256 哈希树的根（同 fs-verity 的“file digest”，它是一个包含 Merkle 树根哈希的哈希 [fs-verity]）；清单本身按 4 KiB 块组织并有自己的树，它的根就是卷的根摘要。内容可以按树根去重（blobfs 以 Merkle 根为文件名、写入后不可修改 [Blobfs]，推断）。
- **S1-3 逐文件整体摘要加清单**。清单逐个文件列出路径、大小、类型、可执行标记与整个文件的 SHA-256，没有哈希树；第一次读一个文件时读完并校验整个文件，通过后才交出任何一页。

### 只读系统映像卷的比较

| 方面 | S1-1 卷级哈希树 | S1-2 逐文件哈希树加清单 | S1-3 逐文件整体摘要加清单 |
| --- | --- | --- | --- |
| 卷格式与校验粒度 | 只读文件系统映像加整卷的哈希树；粒度是卷的 4 KiB 块。哈希块“stored a depth at a time (starting from the root)” [dm-verity]；1 GiB 卷有 262,144 个数据块，树深 3（推断） | 清单加文件内容，每个文件一棵 4 KiB 块的树；粒度是文件的 4 KiB 块；清单的格式（目录项、路径编码、上限）由 0.3「存储栈」按本项写定 | 清单加文件内容，没有树；粒度是整个文件 |
| 卷布局（含 A/B 各一份卷槽） | GPT 中每个卷槽一个分区：数据区、哈希区与卷头；卷槽 A、B 分别与内核映像的槽 A、B 配对，一起批准、一起切换（[`a20:39`][a20]）。卷头不作接受条件：树的参数随根哈希一起绑定（dm-verity 的内核代码也不读卷头，由用户态工具校验它 [dm-verity]） | 每个卷槽一个分区：头、清单与清单的树、各文件的内容与树；A/B 配对同 S1-1 | 每个卷槽一个分区：头、清单、文件内容；A/B 配对同 S1-1 |
| 根摘要怎样随内核映像发布与绑定 | 构建算出根哈希（连同块大小与算法）写进内核映像受信的一段，与启动包的绑定同处（[`a20:39`][a20]、`KS:347–352`）；内核映像与卷成对发布，配错的一对读任何块都失败 | 清单树的根写进内核映像受信的一段；成对发布同 S1-1 | 清单的 SHA-256 写进内核映像受信的一段；成对发布同 S1-1 |
| 校验组件的位置与它的可信基地位（文件服务不进可信基） | 块层中、块驱动之上的卷校验服务（EL0）：读每个块时校验，缓存已校验的哈希块；只就“返回的块是已批准卷中该位置的块”受信，按 [`a20:44`][a20] 至少 A2。文件服务解释只读文件系统的元数据，不受信 | 块层中、块驱动之上的只读映像服务（EL0）：校验清单，按路径查清单，向客户提供每个文件的只读对象，每次读入一页（含重新读入）都按该文件的树校验（“fs-verity also re-verifies data each time it's paged in” [fs-verity]）；就“对象的内容与路径等于已批准卷中该路径的文件”受信，至少 A2。文件服务从清单构造目录树并转交对象，不受信：它可以谎报目录列表，但改不了对象的内容与它所带的路径（推断） | 位置同 S1-2；读完整个文件、比较摘要之后才交出对象；受信的性质同 S1-2，至少 A2 |
| 作为执行权来源 | 校验服务只能证明每一页属于已批准的卷，不能证明它属于哪个文件：文件到块的对应由不受信的文件服务解释。执行权由校验服务按页给出时，被攻破的文件服务能把卷中已批准的块拼成一个可执行对象（推断）；由文件服务给出时，它就要就执行权受信，与第 2 项冲突。所以执行权只到块一级，这一弱化要负责人认可 | 只读映像服务按清单的可执行标记给文件对象加执行权，是 E-B 的“提供者”（[`a20:40`][a20]）；装载器按路径向它取对象，或核对对象所带的路径（推断）；完整性与执行权都到文件一级 | 同 S1-2，对象在整文件校验之后才有执行权 |
| 与 DR23 两条边界的关系 | 接受条件只有摘要校验，期望值是内核映像中的根哈希；卷头与原型格式中的 CRC 只检测意外损坏（[`a20:46`][a20]）。卷槽随内核映像槽一起批准，启动选择与回退只在有批准记录的一对之间（[`a20:47`][a20]）；卷槽只由更新者写入（见 S3 的完整性一行） | 同 S1-1；另外 0.3 的已安装包可以用同一格式存放：包清单的签名在安装时验证并记入批准记录，读取时由同一组件按记录中的摘要校验（推断） | 同 S1-2，已安装包用整文件摘要 |
| DR21 的处置 | 设备只读这一卷。0.3 验收之前卷由主机写入介质，设备的 SD 写入路径不写它（同原型测试介质由主机写入、设备只读的做法，`legacy@ec8305c docs/storage-media.md:26–33`）。更新者在设备上写非活动卷槽（0.3「安全生命周期」）时按 S3 定的写入方式；整个卷槽大于登记的 64 MiB 窗口，所以设备写卷槽要在可写文件系统验收、窗口按 DR21 的处置解除之后（[`scope:169`][ts]）。读取：PIO（1 bit、25 MHz，原始上限约 3 MB/s，推断）只够小卷，大容量卷要 0.3 的 ADMA2（[`scope:312`][ts]）；哈希块的额外读取约为数据的 1/128（推断） | 同 S1-1；按需读块，大文件不必读完 | 同 S1-1 的写入；读取要在第一次使用前读完整个文件，PIO 下 100 MB 的文件要半分钟以上（推断），比 S1-1、S1-2 更依赖 ADMA2 |
| DR05 的处置 | 大映像按页从已校验的块装载，内核在页变为可执行前做指令缓存维护（VM-4，[`a21:70`][a21]），与入口缓存维护和映像大小无关；这就是 DR05 的处置“大映像从只读系统映像装载，不依赖可写文件系统”（[`scope:143`][ts]）。可装载的大小只受 VM 的启动配置限制（DR02） | 同 S1-1，按页装载 | 大映像整文件读入并常驻，可装载的最大文件受可用 RAM 限制，1 GB 型号上最紧（推断）；仍与入口缓存维护无关 |
| 读取的代价与实现（推断） | 校验组件最小：块号到树节点的算术与 SHA-256；文件系统的解释在不受信的一侧 | 只读映像服务要解析清单（有界格式），规格比 S1-1 大；读取代价与 S1-1 相近 | 格式与校验最简单；首次读的延迟与常驻内存随文件大小增长 |
| 先例 | Linux dm-verity：“This target is read-only”，按块校验，“lightweight hash computation on first read into the page cache” [dm-verity] | fs-verity [fs-verity]；Fuchsia blobfs [Blobfs] | fs-verity 文档把整文件摘要作为对照：对只读其中一小部分的大文件，“It would be slow and wasteful to read and hash the entire file” [fs-verity] |
| 与其他各项的配合 | 第 2 项：只读文件系统的元数据由文件服务（S2-1）或只读映像后端（S2-2、S2-3）解释；第 3 项：可写卷没有静态的树，已安装包的不可变要由文件系统服务保证 | 第 2 项任一；第 3 项：已安装包可以按同一格式在读取时校验，S3-3 的格式可以原样存放每文件的树 | 同 S1-2 |

**推荐 S1-2**，理由：

1. **文件服务不进可信基，执行权仍到文件一级**：只读映像服务按清单把路径、内容与可执行标记绑在一起，文件服务只转交对象。
2. **读取时校验且按需**：每次读入都校验，大文件不必读完，内存不必常驻。
3. **一个格式兼顾系统映像与已安装包**：0.3 的包内容可以在读取时按批准记录校验，减少需要就“不可变”受信的组件。

代价：只读映像服务要解析清单，A2 规格比卷级树大；清单格式由 0.3「存储栈」写定。

## S2 VFS 与命名空间服务（D1）

### 三个候选

- **S2-1 单一文件服务**（现行写法，[`mk:147`][mk]、`KA:32`）。一个 EL0 域持 VFS、路径解析、各环境的命名空间与挂载、启动包、有配额的 tmpfs、只读卷对象的转交（S1-1 下还有只读文件系统的解释）与可写文件系统的盘上格式实现；块驱动另成域。
- **S2-2 文件服务持命名空间，持久后端各成一域**。文件服务持 VFS、路径解析、命名空间与挂载表、启动包与 tmpfs；每个持久后端一个 EL0 域：只读映像后端（S1-2、S1-3 下就是只读映像服务；S1-1 下是解释只读文件系统的服务）与每个可写卷一个的文件系统服务；客户只与文件服务通信，文件服务以自己的会话访问后端。
- **S2-3 命名空间服务转交后端会话**。命名空间服务只持各环境的挂载表与跨挂载点的路径解析；启动包、tmpfs、只读映像后端与文件系统服务各成一域。客户解析到挂载点之后得到后端的会话（目录或文件 capability），之后直接与后端通信。

### VFS 与命名空间服务的比较

| 方面 | S2-1 单一文件服务 | S2-2 文件服务持命名空间，持久后端各成一域 | S2-3 命名空间服务转交后端会话 |
| --- | --- | --- | --- |
| 所在域与故障边界 | 一个文件服务域；它失效时全部会话失败、全部挂载不可用，可写卷未提交的写丢失，重启后从最近的提交恢复（[`mk:143–145`][mk]）；块驱动另成域 | 文件服务失效时全部会话失败，后端保留已提交的状态；一个后端失效只使挂在它上面的会话失败，只读映像不受可写卷的故障影响 | 命名空间服务失效时不能打开新的路径，已持后端会话的客户继续工作；后端失效同 S2-2 |
| 命名空间的授权（目录句柄、环境的授权 VFS 命名空间） | 每个环境一个命名空间记录在文件服务中；进程管理器为环境取得该命名空间根的目录句柄（文件服务的会话 capability，badge 标识环境），环境中的进程只得到由它派生的目录句柄；路径从目录句柄解析，不能经绝对路径、`..` 或符号链接逃出（[`mk:147`][mk]） | 同 S2-1，命名空间与目录句柄都在文件服务；客户不持后端的 capability | 命名空间服务签发的目录句柄就是后端的会话；越过挂载点的 `..` 与绝对路径要回到命名空间服务重新解析，后端要核对会话所属的环境（推断） |
| 挂载 | 文件服务把一个后端卷或目录绑定到某环境命名空间中的一条路径，要求该命名空间的挂载权（由进程管理器授给环境的管理者，推断）；Linux 的 mount 与 mount 命名空间映射到这一操作（[`a34:38`][a34]）；跨卷的 rename 与替换拒绝（[`mk:149`][mk]） | 同 S2-1，挂载对象是后端的 endpoint 与卷 | 经命名空间服务（第 5 项所说的“文件服务”即它）；卸载要撤回已交给客户的后端会话（两阶段撤权，推断） |
| 层级、链接、权限元数据与多客户 | 目录层级、硬链接、符号链接与 POSIX 权限元数据由所在后端的格式承载（第 3 项），格式不能承载的由文件服务另存（推断）；多客户由文件服务按会话与配额串行化（字节、文件数、句柄与在途请求，[`mk:149`][mk]） | 层级、链接与元数据由后端实现、文件服务转发；多客户与配额在文件服务，后端按文件服务给出的主体记账（推断） | 由各后端实现；多客户由各后端各自处理，跨后端的配额要汇总到命名空间服务（推断） |
| 0.1 中提供启动包的文件服务是否就完整性受信（[`a20:44`][a20]） | 否：0.1 的 root 直接从启动包读清单与映像（`KA:54–58`，VM-3），文件服务只把启动包作为只读文件交给客户（`KA:32`），不经手 worker 映像；改由它交映像时进可信基、至少 A2 | 同 S2-1 | 同 S2-1；启动包服务是一个后端 |
| DR21 的处置 | 持有可写块会话的是文件服务；可写文件系统验收前，块层只把登记的 64 MiB 窗口授给这一会话；写入方式按第 3 项 | 持有可写块会话的只有文件系统服务；文件服务与只读映像后端不能写介质 | 同 S2-2 |
| DR05 的处置 | 不涉及入口缓存维护：0.3 的装载器经文件服务取得只读映像服务的对象（S1-2、S1-3）或文件服务按块拼成的对象（S1-1） | 同 S2-1，只读映像服务的对象经文件服务转交 | 装载器直接从只读映像后端取对象 |
| 往返与转发（推断） | 客户到文件服务一次 | 持久文件的每次操作多一次文件服务到后端的往返；大块数据经授权共享缓冲（[`a05:13`][a05]） | 打开时一次命名空间服务往返，之后直接到后端，转发最少 |
| 已定约束的符合 | 第 1 项（VFS 与初期后端在一个文件服务内）、第 5 项 | 第 1 项（“可在一个文件服务内”不排除把后端分开；存储驱动另成域）、第 5 项 | 第 1 项、第 5 项（挂载经命名空间服务） |
| 先例 | 原型的文件服务与另一个 EL0 块 owner 之间的持久文件交换（`legacy@ec8305c docs/features/services/persistent-files.md:26–31`） | 同左，持久部分已在另一个域 | 无直接先例（推断） |
| 与其他各项的配合 | 第 1 项任一；第 3 项的格式实现在文件服务内 | 第 1 项任一；第 3 项的格式实现在文件系统服务内 | 同 S2-2 |

**推荐 S2-2**，理由：

1. **客户只见一个服务**：命名空间、挂载与配额都在文件服务，符合第 5 项，撤销挂载不必追回已交出的后端会话。
2. **故障边界按后端划分**：可写卷的断电恢复单独验收、不挡运行时（[`scope:364`][ts]），它的缺陷也不使只读映像失效。
3. **写介质的只有文件系统服务**：块层的写入授予只有一个持有者，便于 S3 的独占写规则。

代价：持久文件的每次操作多一次跨域往返，由 0.3「存储栈」实测。

## S3 可写文件系统后端与盘上格式（D1）

### 三个候选

本项即原 OD-24 中的文件系统后端与盘上格式（[`arc:155`][arc]、[`mig:335`][mig]）。

- **S3-1 FAT32 加服务层提交协议**。盘上格式为 Microsoft FAT32 [MS-FAT]，原型的介质原型（[`mk:151`][mk]）；格式本身没有日志或写时复制，原子替换与耐久由文件系统服务在卷上维护的两槽提交记录补足（[`mk:155`][mk] 的“服务层补足”；两槽写法同 `legacy@ec8305c docs/features/services/persistent-snapshots.md:44–51`）。
- **S3-2 littlefs v2 的盘上格式**。按 littlefs 的技术规范 [littlefs-SPEC] 存放：目录是元数据对的链表，文件数据是写时复制结构，元数据对提供原子更新；在 EL0 文件系统服务中经 FFI 使用其 C99 参考实现（ADR-0005 决策 6 允许 C 留在受限 EL0 域，[`a05:16`][a05]），或按规范以 Rust 实现。
- **S3-3 krepi 的写时复制格式（双超级块）**。krepi 自定的格式：目录与文件为写时复制的树（树的种类、块大小与上限由 0.3「存储栈」写定），两个超级块槽各带只增的代次与提交标识。它把原型的两槽快照（整个命名空间一次提交，`legacy@ec8305c docs/features/services/persistent-snapshots.md:29–33`）扩为增量的写时复制。

通用的日志式文件系统（例如 ext4）没有列入：它的盘上格式与日志都远大于这三项，可得的实现以 GPL 的 Linux 代码为主，而它给本项带来的只是与 Linux 主机的互通，S3-1 已经覆盖与 PC 的互通（推断）。

### 可写文件系统后端与盘上格式的比较

| 方面 | S3-1 FAT32 加服务层提交协议 | S3-2 littlefs v2 的盘上格式 | S3-3 krepi 的写时复制格式 |
| --- | --- | --- | --- |
| 盘上格式与许可 | Microsoft FAT Specification（2005-08-30，Microsoft 对 SD 协会的贡献，规范文本的许可写在其首页 [MS-FAT]）；FAT32 卷至少 65,525 个簇（§3.5），簇为 512 B 时约 32 MiB 起（推断）；实现在 krepi 中自写 | littlefs v2（v2.11.3，2026-03-25），BSD-3-Clause [littlefs]；参考实现“is written in C, and specifically should compile with any compiler that conforms to the C99 standard” [littlefs] | krepi 自定，随 krepi 以 MIT 发布；规范写进 0.3「存储栈」的组件契约 |
| 写入、flush 与耐久的语义 | 一次文件更新按次序写数据簇、两份 FAT 表项与目录项；FAT[1] 的 ClnShutBitMask 只标出上次没有正常卸载，“The volume contents should be scanned for any damage to file system metadata”（§4.2）。写完成、原子可见与耐久分开（[`mk:153`][mk]）：写入改工作视图，耐久只在服务层提交记录写入并经写屏障之后报告 | 写时复制；“if power is lost the filesystem will fall back to the last known good state”；“file updates are not actually committed to the filesystem until sync or close is called on the file” [littlefs]；耐久在 sync 的元数据提交经写屏障之后报告 | 写入改工作视图；提交 = 写新块 → 写屏障 → 写另一个超级块槽（更高代次、提交标识）→ 写屏障；第二个屏障之后报告耐久 |
| 同卷原子 rename、fsync、断电恢复与恢复扫描的上界、配额 | rename：跨目录要写两个目录项，格式中不是原子的（推断），由提交记录实现原子；fsync = 一次服务层提交；断电恢复：按提交记录回到最近的提交，并扫描 FAT 回收丢失的簇，扫描量与 FAT 大小成正比（1 GiB 卷、4 KiB 簇约 262,144 项、1 MiB，推断）；配额在服务层 | rename：“All POSIX operations, such as remove and rename, are atomic, even in event of power-loss” [littlefs]，跨目录的移动经全局状态完成 [littlefs-DESIGN]；fsync = 文件的 sync；恢复：挂载读超级块与元数据对，块分配器的 lookahead 扫描整个文件系统，设计说明给出完整扫描的复杂度为 O(n²) [littlefs-DESIGN]，上界随文件系统大小增长（推断）；RAM 有界、可静态提供 [littlefs]；配额在服务层 | rename 与 fsync 都是一次提交，原子；恢复读两个超级块，取代次较新且有效的一个，扫描量固定（空闲空间图随提交保存，不必重建，推断）；提交结果可按提交标识查询，证据不足时为 outcome_unknown（[`mk:155`][mk]）；字节与文件数的配额记在元数据中 |
| 层级、链接与权限元数据 | 层级目录；没有硬链接、符号链接与 POSIX 权限位，要由服务层另存（推断） | 层级目录（元数据对的链表，目录项按字母序 [littlefs-SPEC]）；没有硬链接（推断）；权限等可以存为“user attributes”，规范说它们可以存“timestamps, hashes, permissions”，但“There are currently no standard user attributes” [littlefs-SPEC] | 层级目录、硬链接、符号链接与 POSIX 权限元数据由格式承载 |
| 存储组件的完整性角色（已安装包不可变、独占写 A/B 槽与批准记录） | 格式没有不可变标记与逐文件摘要：已安装包的不可变靠 S1-2、S1-3 的读取时校验（摘要另存为旁文件），或由文件系统服务保证（后者因此进可信基、至少 A2）。A/B 槽与批准记录不在 FAT 卷内，各在自己的分区；块层只把这些分区的写入授给更新者，块驱动就“只有更新者能写”受信（推断：块驱动在 Pi 5 上做 DMA，已在可信基内，见批 2） | 同 S3-1；每文件的摘要可以存为 user attribute | 格式可以存每文件的树与不可变标记：已安装包按 S1-2 的同一格式存放，读取时由只读映像服务按批准记录中的摘要校验，文件系统服务不就不可变受信（推断）；A/B 槽与批准记录同 S3-1 |
| DR23 第三项的处置 | ADR 把 FAT32 由“只是介质原型”（[`scope:171`][ts]）定为正式格式，并写定服务层提交协议 | ADR 选定 littlefs v2 的盘上格式与所用的规范版本 | ADR 选定 krepi 的写时复制格式；FAT32 只留在原型路径与主机交换中（推断） |
| DR21 的处置 | 写入只在卡的写缓存不存在或已关闭时进行：写屏障即传输完成、DAT0 就绪与 CMD13 TRAN/READY_FOR_DATA，缓存开启的卡不用于写入，CMD49 的缓存 flush 不实现（同原型，`legacy@ec8305c docs/features/services/storage-service.md:81–86`）；每次提交至少 4 个写屏障（数据、FAT、目录项、提交记录），PIO 下延迟最大（推断）；0.3 起写入经 ADMA2 与 DMA 授权（[`scope:312`][ts]）；可写文件系统验收前写入限于登记的 64 MiB 窗口，窗口内可以建一个最小的 FAT32 卷 | 写缓存与屏障的规则同 S3-1；每次提交为数据块与元数据对各一次写屏障（推断）；窗口内可以建卷 | 写缓存与屏障的规则同 S3-1；每次提交 2 个写屏障；窗口内可以建卷 |
| DR05 的处置 | 不涉及：大映像只从只读卷装载（[`scope:143`][ts]），可写卷上的可执行内容只经可执行内存 capability（[`a20:40`][a20]，0.3 起），都不经入口缓存维护 | 不涉及，理由同 S3-1 | 不涉及，理由同 S3-1；已安装包的可执行内容按页装载，与映像大小无关 |
| 与 PC 的互通 | 介质在 PC 上可直接读写：littlefs 的说明把 FAT 写作“it can't provide power-loss resilience, but it does allow easy interop with PCs” [littlefs] | 要用工具（推断） | 要用主机工具（推断） |
| 实现与证明的成本（推断） | 格式实现中等；提交协议、FAT 扫描与断电注入点最多 | 格式已有设计与参考实现；C 实现要按 C 的规则审查，Rust 重写要逐项对照规范；GB 级卷的分配扫描要实测 | 最高：格式、断电点清单与恢复上界都由 krepi 定（[`sa:479`][sa] 的粗略判据本来就要这些）；纯核心按可证明设计规则写，存储组件的 A2 规格直接对应格式 |
| 先例 | 原型的介质原型评估（[`mk:151`][mk]） | littlefs 的设计说明 [littlefs-DESIGN] | 原型的两槽快照与 `CASXIFS1` 命名空间格式（`legacy@ec8305c docs/features/services/persistent-files.md:53–59`） |
| 与其他各项的配合 | 第 1 项取 S1-1 时，已安装包的不可变要由文件系统服务保证 | 同 S3-1 | 第 1 项取 S1-2 时，已安装包的树原样存放 |

**推荐 S3-3**，理由：

1. **语义由格式给出**：同卷 rename、fsync 与提交标识都是一次超级块写入，恢复只读两个块，满足 [`mk:153–155`][mk] 的写完成、原子可见与耐久分开和恢复上界。
2. **DR21 下代价最小**：每次提交 2 个写屏障。
3. **完整性角色最小**：与 S1-2 配合时，已安装包在读取时校验，文件系统服务不进可信基。

代价：格式与断电注入的设计在 0.3「存储栈」；介质不能直接在 PC 上读写。

## S4 启动包的交付方式（D1）

### 三个候选

- **S4-1 嵌入内核映像**。启动包是内核映像文件中页对齐、只含启动包的一个只读段；内核由链接符号得知它的起止，BootInfo 把位置与大小交给 root（原型同此：`legacy@ec8305c src/user/bootstrap/bundle.rs:6–11` 以 `include_bytes!` 嵌入、4096 对齐，BootInfo 带启动包地址与大小，`docs/features/services/static-bootstrap.md:45–48`）。
- **S4-2 单独文件，位置经设备树 `/chosen`**。Pi 5 的 `config.txt` 写 `initramfs <文件> followkernel`，固件把它装在映像之后 [RPi-boot]；内核从设备树 `/chosen` 的 `linux,initrd-start`、`linux,initrd-end` 得知位置。QEMU 只为 Linux 映像装入 `-initrd`（ELF 映像“Assume that raw images are linux kernels, and ELF images are not”，initrd 只在 `is_linux` 时装入 [QEMU-boot]），所以 QEMU 改以 Linux arm64 Image 引导：QEMU 装入 initrd、在 `/chosen` 写这两项，并由引导桩在 `x0` 交 DTB [QEMU-boot]。
- **S4-3 单独文件，装在板常量地址**。Pi 5 写 `initramfs <文件> <地址>`（或 `ramfsfile` 加 `ramfsaddr` [RPi-boot]）；QEMU 加 `-device loader,file=<文件>,addr=<地址>`，“The memory address where the file should be loaded. This is required for raw images” [QEMU-loader]，ELF 引导不变。内核由板 crate 的常量得知地址，读启动包头（魔数、版本、总长）按不可信输入有界检查之后才建立映射。

S4-2、S4-3 下 root 仍嵌在内核映像中：root 要在装载前校验其余映像（[`a20:39`][a20]），若它也在单独文件中，就要由内核在 EL1 校验它，超出 L-A 的分工（推断）。

### 启动包交付方式的比较

| 方面 | S4-1 嵌入内核映像 | S4-2 单独文件，位置经 `/chosen` | S4-3 单独文件，装在板常量地址 |
| --- | --- | --- | --- |
| QEMU 与 Pi 5 上的装载方式与内核得知启动包位置的方式 | QEMU：启动包是 ELF 的一个只读 PT_LOAD 段，QEMU 的装载器随映像装入（`BP:77–79`）；Pi 5：启动包在 `.img` 中，固件随映像装到 `kernel_address`；内核由链接符号得知位置 | Pi 5：`initramfs … followkernel`；`/chosen` 两项由固件写入是推断（Raspberry Pi 的文档没有写，由 `krepi/0.1/F04/T07` D4 的 HIL 确定）；QEMU：改为 Linux Image 引导，QEMU 写 `/chosen`（[QEMU-boot] `:640–653`），这改变 `krepi/0.1/F02/T00` 已交付的 QEMU 交接（ELF 入口、DTB 在 RAM 起点，`BP:77–79`）；内核经 fdt 组件读 `/chosen` | Pi 5：`initramfs … <地址>`；QEMU：通用装载器装到同一角色的地址；内核读板常量与启动包头 |
| 按 ADR-0020 决策 6 是否要先做计划变更 | 否：“启动包嵌入内核映像且 root 直接从中读取时 0.1 不新增工作”（[`a20:39`][a20]） | 是（[`a20:39`][a20]，停止条件第 3 项）；另要为 QEMU 的 Linux Image 引导改写已结案任务的交接，按 TS-05 由新的任务行承担（推断） | 是（同左）；QEMU 交接不变 |
| 对阶段门第 1 项与 `krepi/0.1/F06/T01` D6 的镜像摘要绑定的影响 | 不变：一块板一个映像文件，摘要覆盖启动包与其中的 worker（[`plan:21`][plan]、[`plan:364`][plan]） | 映像变为两个文件。内核映像受信的一段记启动包的摘要，内核映像的摘要因此间接绑定启动包（`KS:340–344`），但收据、CI 制品与 HIL 取用都要按两个文件写：[`plan:21`][plan] 的“镜像摘要”、`krepi/0.1/F04/T04` D4、`krepi/0.1/F06/T01` D6 与 `krepi/0.1/F02/T02` D5 的制品要改写判据 | 同 S4-2 |
| 对 `krepi/0.1/F03/T09` D1、`krepi/0.1/F03/T05` D4、`krepi/0.1/F04/T07` D2–D4 的影响 | `krepi/0.1/F03/T09` D1：目录在映像中的位置由链接符号给出；`krepi/0.1/F03/T05` D4：不变；`krepi/0.1/F04/T07`：D2 的上限加在目录格式上，D3 的“从映像起点到启动包末尾”即整个映像一段，D4 构建期检查映像（含启动包）与 DTB 不重叠，三条都按字面成立 | `krepi/0.1/F03/T09` D1：目录要自描述（魔数、版本、总长），内核在映射前按不可信输入检查；fdt 组件要读 `/chosen` 的两项（`krepi/0.1/F02/T04` 的契约按“启动存储是板给出的区间表”写，[`t04s:66`][t04s]，解析这两项不在其冻结范围，推断）；`krepi/0.1/F03/T05` D4 不变；`krepi/0.1/F04/T07` D3：followkernel 下两者之间可能有对齐空隙，一段覆盖两者与空隙（推断），D4 的重叠检查加启动包 | `krepi/0.1/F03/T09` D1 同 S4-2；`krepi/0.1/F03/T05` D4 不变；`krepi/0.1/F04/T07` D3：启动包与映像不相邻，“从映像起点到启动包末尾”要改写为两段，D4 构建期检查映像、启动包与 DTB 三者不重叠：都要改写判据 |
| DR05 与 DR02（启动包上限按实测） | 启动包计入映像；入口缓存维护一段覆盖映像（含启动包），不设固定的 2 MiB 上限（`krepi/0.1/F04/T07` D3），用 `handoff_lines` 的窗口（`krepi@3d3c62c docs/domains/boot-platform/boot/contract.md:431–436`）；映像加启动包的上限即 S5 的窗口；启动包总量与目录项数按 `krepi/0.1/F04/T07` D1 的实测乘余量配置，`cargo xtask check` 检查（D5） | 映像窗口只含内核；启动包的上限另行配置，内核在启动时按头与 `/chosen` 检查它不超过配置与 RAM；入口维护一段或两段；实测与检查同 S4-1 | 两段维护；启动包的窗口由板常量定，实测与检查同 S4-1 |
| 固件一致性约定的范围（DR11） | Linux arm64 启动协议只要求“The address range corresponding to the loaded kernel image must be cleaned to the PoC” [Linux-booting]；启动包在映像范围内，约定的范围不变（`KA:86–88`） | 启动包不在映像范围内：固件一致性约定要扩到启动包（可信项变大），或内核在开缓存之前只以 Non-cacheable 读它（推断） | 同 S4-2 |
| root 的位置与校验 | root 的段描述固定在映像中（`KA:50–51`）；其余映像由内核映像本身绑定，root 运行时不比较摘要（`KS:345–347`） | root 在映像中；root 装载每个映像前计算 SHA-256 并与内核映像中的值比较，期望值不来自调用者（`KS:340–344`） | 同 S4-2 |
| 页归属与映射 | 启动包的页属“启动存储”，与内核数据不共页；内核以只读、不可执行映射，不进直接映射（[`t04s:245–249`][t04s] 决定 3）；EL0 映射按 VM-3 | 同 S4-1，启动包在映像之外 | 同 S4-2 |
| 新的内核代码与入口 | 无 | 读 `/chosen` 的两项（fdt 组件内） | 启动时的头检查是新的内核代码，不是 SVC 入口，按可证明设计规则写、按共用判据 OP 登记（第 7 项） |
| 与其他各项的配合 | 第 5 项的窗口容纳内核加启动包 | 第 5 项的窗口只容纳内核，启动包紧随其后 | 第 5 项要再给启动包一段，三段互不重叠 |

**推荐 S4-1**，理由：

1. **0.1 不新增工作**：ADR-0020 决策 6 的写法，各依赖任务的判据按字面成立。
2. **一个文件、一个摘要**：阶段门第 1 项与收据的镜像摘要不变，HIL 只取一个制品。
3. **可信项不扩大**：入口缓存维护与固件一致性约定都只覆盖映像。

代价：启动包变大时内核映像随之变大，上限受第 5 项的窗口限制；0.3 起大映像改从只读卷装载（[`scope:312`][ts]）。

## S5 Pi 5 的装载布局（D1）

### 三个候选

三个候选的映像都在 `0x80000`，由 `kernel_address=0x80000` 设定（Raspberry Pi 文档写 64 位内核默认装在 `0x200000` [RPi-legacy-boot]，原型的两份配置都显式设为 `0x80000`，`legacy@ec8305c boot/pi5-kernel/config.txt:4`、`boot/pi5-probe/config.txt:4`），内核从 `x0` 取 DTB 地址（DR08）。

- **S5-1 DTB 固定在 `0x0100_0000`**。原型的产品配置（`legacy@ec8305c boot/pi5-kernel/config.txt:6`）；另加 `device_tree_end=0x1200000` 给 DTB 一个 2 MiB 的上界。
- **S5-2 DTB 固定在 `0x1000_0000`**。`device_tree_address=0x10000000`，`device_tree_end=0x10200000`。
- **S5-3 不设 DTB 地址，由固件选择**。文档写“By default the firmware will choose a suitable place” [RPi-dt]。

### Pi 5 装载布局的比较

| 方面 | S5-1 DTB 固定在 `0x0100_0000` | S5-2 DTB 固定在 `0x1000_0000` | S5-3 由固件选择 |
| --- | --- | --- | --- |
| `config.txt` 的装载项 | `kernel=<映像>`、`kernel_address=0x80000`、`device_tree_address=0x1000000`、`device_tree_end=0x1200000`（“an (exclusive) limit to the loaded device tree” [RPi-dt]）、`auto_initramfs=0`；`arm_64bit` 在 Pi 5 上被忽略（“Models that only support a 64-bit kernel ignore this flag” [RPi-boot]）；不再加关掉 `linux,cma` 的 overlay（[`t04s:241–244`][t04s] 决定 2；原型的 overlay 见 `legacy@ec8305c boot/pi5-probe/casxi-probe.dts`）；S4-2、S4-3 下另加 `initramfs` 一行 | 同 S5-1，`device_tree_address=0x10000000`、`device_tree_end=0x10200000` | 同 S5-1，不写 `device_tree_address` 与 `device_tree_end` |
| DTB 地址的传递（DR08） | 内核取 `x0`，不写死地址（`krepi/0.1/F02/T02` D1）；启动时可以核对它与映像、启动包不重叠（推断） | 同 S5-1 | 内核取 `x0`，这是唯一的来源 |
| DTB 的放置 | `[0x0100_0000, 0x0120_0000)`，2 MiB 对齐；Linux 的启动协议要求 DTB 8 字节对齐、不超过 2 MiB、不放在须以特定属性映射的 2 MiB 区域内 [Linux-booting]，本布局满足（推断：固件按同一协议交接） | `[0x1000_0000, 0x1020_0000)`，其余同 S5-1 | 位置未公开，只能在实机上测得，可能随 RAM 型号或固件版本变化（推断） |
| 留给内核加启动包的最大尺寸（与 $B$ 比较；五种 RAM 型号） | `0x0100_0000 − 0x0008_0000 = 0x00F8_0000`，即 15.5 MiB（16,252,928 字节）。五种型号相同：DTB 与窗口都在 bank 0 中，8 GB 型号的 bank 0 是原型的实测，1、2、4、16 GB 型号的 bank 0 同为 `[0, 0x3fc0_0000)` 是推断（[`t04s:304`][t04s] 附录 A 末段）。其中 $B$ 取 `krepi/0.1/F04/T07` D1 实测的内核加启动包大小与 8 MiB 中的较大者（[`plan:321`][plan]）：实测不超过 15.5 MiB 时满足；原型 8 GB 实测时映像止于 `0x1a7000`，约 1.15 MiB（[`t04s:302`][t04s] 表 3）；0.2 的首个 Python 样例与 Lean→C 静态 ELF 样例（[`scope:292`][ts]）在只读卷（0.3）之前只能放进启动包，届时可能超出（推断） | `0x1000_0000 − 0x0008_0000 = 0x0FF8_0000`，即 255.5 MiB（267,911,168 字节）；五种型号相同，8 GB 之外为推断（同左）；远大于 $B$，容纳 0.2 的样例（推断）；窗口中没有用到的部分仍是可用 RAM，代价只是 DTB 把 bank 0 分成两段可用区间（fdt 组件的区间上限为 32，[`t04s:34`][t04s]） | 未知：取决于固件选择的地址；HIL 只在 8 GB 板上能测，其余型号不能确定；与 $B$ 的比较只能在 HIL 之后 |
| 与固件保留区、动态 `linux,cma` 保留区和 RAM bank 的关系（DR09） | 固件保留区 `atf@0` `[0, 0x8_0000)` `no-map`（`bcm2712.dtsi:175–178` [RPi5-DTS]）在映像之下、不重叠；8 GB 实测的 62 字节 `no-map` 保留区在 bank 0 与 bank 1 之间的空洞中（[`t04s:301`][t04s]），不在窗口内。动态 `linux,cma` 保留区（大小 64 MiB、允许范围 `[0, 0x4000_0000)`，`bcm2712.dtsi:180–186` [RPi5-DTS]）只核对并记录，不作保留区间，`config.txt` 不再关掉它（决定 2），所以不约束本布局（推断：它是给 Linux 的分配请求，固件不在其中放东西）。bank：1 GB `[0, 0x3fc0_0000)`；2 GB 加 `[0x4000_0000, 0x8000_0000)`；4 GB 加 `[0x4000_0000, 0x1_0000_0000)`；8 GB 三个 bank `[0, 0x3fc0_0000)`、`[0x4000_0000, 0x1_0000_0000)`、`[0x1_0000_0000, 0x2_0000_0000)`（原型的实测）；16 GB 为 4 GB 的两个加 `[0x1_0000_0000, 0x4_0000_0000)`；8 GB 之外为推断（[`t04s:304`][t04s]）。映像、启动包与 DTB 在每种型号上都在 bank 0 内，不进直接映射（决定 3） | 同 S5-1；DTB 在 bank 0 的中部，五种型号上都在 bank 0 内 | 保留区与 `linux,cma` 同 S5-1；DTB 与 bank 的关系未知，可能落在 bank 0 之外或高位 bank 中（推断） |
| 实验台的证据 | 原型的产品配置即此值，原型的探针配置用 `0x200000`（`legacy@ec8305c boot/pi5-probe/config.txt:6`，KD-04 所说的旧值）；本值在 8 GB 板上的启动由 `krepi/0.1/F04/T07` D4 重新确认 | 没有在实验台上用过，由 `krepi/0.1/F04/T07` D4 的 HIL 在最大尺寸下冷启动 3 次确定 | 没有记录 |
| 对 `krepi/0.1/F04/T07` D4、`krepi/0.1/F02/T02` D1 的影响 | D4：`config.txt` 摘要入版本登记表，构建期检查映像末尾不超过 `0x0100_0000`，按字面成立；`krepi/0.1/F02/T02` D1 不变 | 同 S5-1，界限为 `0x1000_0000` | D4 的“构建期检查映像与 DTB 是否重叠”在地址未知时做不到，只能改为启动时检查，要改写判据（停止条件第 3 项）；`krepi/0.1/F02/T02` D1 不变 |
| 与其他各项的配合 | S4-1 下窗口容纳内核加启动包；S4-2、S4-3 下启动包另占窗口内的一段 | 同 S5-1 | 与 S4-3 的固定地址可能冲突（推断） |

**推荐 S5-2**，理由：

1. **上限远离实测**：255.5 MiB 的窗口容纳 0.2 在只读卷之前的样例，避免 DR05 的固定小上限重演。
2. **五种型号同一布局**：窗口与 DTB 都在 bank 0 中，与 RAM 型号无关。
3. **构建期可检查**：地址固定，`krepi/0.1/F04/T07` D4 的重叠检查按字面成立。

代价：这一地址没有实验台记录，由 `krepi/0.1/F04/T07` D4 的 HIL 确认；DTB 把 bank 0 分成两段可用区间。

## 对已排任务的影响

各格写推荐候选下的影响；“改判据”指选该候选时按开工记录停止条件第 3 项先做计划变更的情形。推荐组合下没有一格要改判据，0.1 也不新增内核入口（D5 的预备论证：S1–S3 都在 0.3 的 EL0，S4-1 与 S5 只是构建与配置）。

| 任务（判据） | 第 1 项 S1 | 第 2 项 S2 | 第 3 项 S3 | 第 4 项 S4 | 第 5 项 S5 |
| --- | --- | --- | --- | --- | --- |
| `krepi/0.1/F03/T09` D1（[`plan:280`][plan]） | 不影响 | 不影响 | 不影响 | 引用：目录位置由链接符号给出；S4-2、S4-3 下目录要自描述（不改判据文字，推断） | 不影响 |
| `krepi/0.1/F03/T05` D4（[`plan:282`][plan]） | 不影响 | 不影响 | 不影响 | 不影响：三个候选下 root 都在映像中 | 不影响 |
| `krepi/0.1/F04/T06` D1–D6（[`plan:320`][plan]） | 不影响 | 不影响 | 不影响 | 不影响 | 不影响（设备授权见批 2） |
| `krepi/0.1/F04/T01` D2、D4（[`plan:315`][plan]） | 不影响 | 不影响：0.1 只有文件服务，持久后端在 0.3；原型的两槽快照随服务逻辑搬运，格式含义不变（[`a20:46`][a20]） | 不影响 | 不影响 | 不影响 |
| `krepi/0.1/F04/T07` D2–D4（[`plan:321`][plan]） | 不影响 | 不影响 | 不影响 | 引用：D3 一段、D4 的重叠检查含启动包；S4-3 改判据（D3 两段、D4 三者），S4-2 至少改 D4（推断） | 引用：D4 的 `config.txt` 摘要与界限 `0x1000_0000`；S5-3 改判据（D4 的构建期检查） |
| `krepi/0.1/F02/T02` D1（[`plan:265`][plan]）与 `krepi/0.1/F00/T04` 的版本登记表 | 不影响 | 不影响 | 不影响 | 不影响 | 引用：映像地址不变，`config.txt` 摘要加 `device_tree_address` 与 `device_tree_end` |
| `krepi/0.1/F05/T02` 与 `krepi/0.1/F04/T04` D3（单镜像） | 不影响 | 不影响 | 不影响 | 不影响；S4-2、S4-3 下 `krepi/0.1/F04/T04` D4 的每块板一个摘要要改判据 | 不影响 |
| `krepi/0.1/F06/T01` D6 与阶段门第 1 项（[`plan:364`][plan]、[`plan:21`][plan]） | 不影响 | 不影响 | 不影响 | 不影响；S4-2、S4-3 改判据（两个文件） | 不影响 |
| `krepi/0.1/V00/T10` D1 与 `krepi/0.1/V00/T04`（[`plan:385`][plan]） | 不影响（存储组件在 0.3） | 不影响 | 不影响 | 引用：固件一致性约定只覆盖映像；S4-2、S4-3 下 `tcb.json` 的“固件（DR11）”一类范围变大（不改判据文字，推断） | 不影响 |
| 目标全集 0.3「存储栈」「安全生命周期」「EL0 可信基可执行规格」 | 引用：校验粒度与卷布局、只读映像服务 | 引用：文件服务与后端的分域 | 引用：格式与可写文件系统服务 | 不影响 | 不影响 |
| 目标全集 0.2「证明：cache/TLB 原语与缓存维护范围」 | 不影响 | 不影响 | 不影响 | 引用：入口缓存维护一段；S4-3 下两段 | 不影响 |

`krepi/0.1/F02/T04`（与本任务同时进行）的契约按通用形式写启动存储（[`t04s:66`][t04s]），推荐组合下不受影响；S4-2 要求它的 fdt 组件读 `/chosen` 的两项，那时按它的开工记录处理（推断）。

## D4 预览

本提案各项决定落到开工记录分母清单 D4 的哪些行；改动在批 3 的 ADR 提交中进行，下表是按推荐组合的拟改。只与设备信任有关的行（:280、:289、:297、:313、:319、:321、:335 与覆盖矩阵 :446、:451、:464、:475 等）见批 2 的提案。

| 组 | 行 | 推荐组合下的改法或结论 | 其他候选下要改的 |
| --- | --- | --- | --- |
| 须更新（3，另 2 行在批 2） | [`scope:308`][ts]、[`scope:312`][ts]、[`scope:322`][ts] | :308 的“`krepi/0.1/F01/T03`（存储架构）”加 ADR 的编号与链接，写法同该行的 `krepi/0.1/F01/T00`；:312 的“校验粒度与卷布局由 `krepi/0.1/F01/T03` 定”改为“校验粒度为文件的 4 KiB 块，清单的根摘要绑定在内核映像中，每个 A/B 槽一个卷槽，由块层中的只读映像服务校验”，“VFS 与命名空间服务”补“文件服务持各环境的命名空间与挂载，持久后端各成一域”，“可写持久文件系统”补“krepi 的写时复制格式（双超级块）”，前提列的“后端选型，原 OD-24”写 ADR；:322 的“具体组件由 `krepi/0.1/F01/T03` 的存储架构决定”改为点名“只读映像服务（只读系统映像与已安装包内容的读取时校验）与块层对 A/B 槽和批准记录的写入授予” | S1-1：:312 写“卷的 4 KiB 块”与卷校验服务，:322 加“保证已安装包不可变的文件系统服务”；S1-3：:312 写“整个文件”；S2-1：:312 写“同一文件服务”；S3-1、S3-2：:312 写所选格式，:322 视第 1 项加文件系统服务 |
| 视决定而改（11） | [`scope:79`][ts]、[`scope:267`][ts]、[`scope:299`][ts]、[`scope:315`][ts]、[`scope:364`][ts]、[`scope:417`][ts]、[`scope:433`][ts]、[`scope:455`][ts]、[`scope:458`][ts]、[`scope:474`][ts]、[`scope:476`][ts] | :79 随 :322 改写存储组件的名字；:267 的“`system/M18/T00` 的后端选型（原 OD-24）在 `krepi/0.1/F01/T03`”补“已由该任务的 ADR 选定”；:315 补“槽与批准记录各在自己的分区，块层只把写入授给更新者”；:299、:364、:417、:433、:455、:458、:474、:476 确认不变（:458 的“启动包与 Pi 5 布局的决定”、:476 的 DR23 落点已写；DR23 第三项的处置写进 ADR 的一段） | S4-3：:299 写“两段的入口缓存维护范围”；S4-2、S4-3：:455 补“单独文件的启动包上限”；S1-1：:315 补“文件系统服务保证已安装包不可变” |
| 只核对（23） | :3、:50、:64、:65、:72、:77、:88、:93、:140、:143、:151、:152、:160、:165、:169、:171、:306、:333、:334、:337、:461、:462、:470 | 确认不变：DR 表的行（:140–171）是需求定义，编号是键、含义不改（[`scope:10`][ts]）；:93 是接口清单 IF-06 的镜像，与 [`ifc:16`][ifc] 同提交改动，负责人不批准改 IFC 时两处都不改，登记为发现（开工记录“ADR 提交”）；:151、:152、:461、:462 是 S5 的输入，S5 的候选都在其内；:333、:334、:337 的“经 VFS”“从只读系统映像装载”与推荐一致 | S5-3 不改 DR08、DR09 的行，但改 `krepi/0.1/F04/T07` D4（任务行，计划变更） |

79 行中其余的 42 行按批 2 的提案核对：须更新 :280、:289；视决定而改 :297、:313、:319、:321、:335、:446、:451、:464、:475；只核对 :91、:92、:100、:106、:110、:111、:154、:156、:170、:291、:314、:316、:381、:383、:384、:387、:391、:423、:428、:431、:432、:435、:438、:445、:447、:450、:466、:467、:518、:520、:522。其中 :381–391 按开工记录读法第 3 条不改。本表 37 行加这 42 行共 79 行。

## D6 预览

D6 在 ADR 合并后改写 krepi 架构页与 `docs/security.md` 的 K1–K5（1 个 krepi PR，批 4）。下面按开工记录分母清单 D6 的编号写本提案涉及的各处：现行文字的摘要、按推荐组合的处理与英文拟文、选其他候选时要改的要点。拟文放在代码围栏内，链接是 krepi 内的相对路径，按公开文字的规则写：英文，不写规划编号、决策过程、发现与 DR 编号，不写私有仓库名。落点在批 4 写定，下面暂把存储规则写在 Devices and DMA 之前的新一节“Storage”。第 2–5、7、17、18、21 处与 K1–K3 见批 2 的提案；第 1 处删去 Open design questions 第一条，在两份提案都决定之后进行。

| # | 位置 | 现行文字（摘要） | 按推荐组合的处理 | 选其他候选时 |
| --- | --- | --- | --- | --- |
| 1 | `KA:900–901` | 待决问题第一条：存储架构与无 IOMMU 的设备信任模型 | 删去（批 4，两份提案都决定之后）；导言 `KA:897–898`、其余两条 `KA:902–906` 与结尾 `KA:908–910` 不动 | 同 |
| 6 | `KA:418–425` | 不是 VM 对象的映射：启动包的 RX、RO 与 BootInfo 页等 | 确认不变：三个 S4 候选下都由内核按目录项安装 | 同 |
| 8 | `KA:74–76` | 固件在 EL2 进入、“MMU and caches off”、映像在 `0x80000`、设备树在 `0x200000` | 拟文 8：设备树地址按 S5-2、由 `x0` 取得，缓存的措辞按 `BP:81–84` 改正 | S5-1：写 `0x0100_0000`；S5-3：写“at a place that the firmware chooses” |
| 9 | `KA:50–58` | 启动第 2、3 步 | 拟文 9：第 3 步补“which is part of the kernel image”；第 2 步与“从只读启动包启动文件服务”确认不变 | S4-2、S4-3：写启动包是单独装载的文件、root 在装载前比较摘要 |
| 10 | `KA:131–144` | Capacities：容量记录在启动包目录中，内核映像、启动包与页表之后的内存 | 确认不变 | 同 |
| 11 | `KA:17` | 保护域图 EL0 的服务一行 | 拟文 11：加只读映像服务与文件系统服务 | S2-1：不加；S1-1：写“volume verification service” |
| 12 | `KA:32` | 域表 File service 一行 | 拟文 12：改写该行，加 Read-only image service 与 File system service 两行 | S2-1：只改 File service 一行；S2-3：File service 改为 Namespace service |
| 13 | `KA:33` | 域表 Block driver 一行 | 拟文 13（本提案的部分）：块区间按客户授予；DMA 与可信基的部分见批 2 | 同 |
| 14 | `KA:38–43` | 内核不解析文件系统 | 确认不变 | 同 |
| 15 | `KA:68–70` | 首个服务拓扑：root 与文件、块、流、UART 服务 | 确认不变（持久后端在 0.3） | 同 |
| 16 | `KA:574–576` | 挂载与 mount 命名空间经文件服务 | 确认不变 | S2-3：“through the file service”改为“through the namespace service” |
| 19 | `KA:784` | 共享状态含启动包目录，启动后只读 | 确认不变（启动包目录的部分） | 同 |
| 20 | `KA:606–609` | Not covered here 指向 EL0 services and storage 等域 | 确认不变 | 同 |
| 22 | `KA:435–437` | exec 执行权的授予与撤回仍称 open design question 并链接该节 | 拟文 22：改为链接 `security.md` 的 integrity policy，其余文字不变（与选择无关） | 同 |
| 23 | `KA:79–83` | Pi 5 设备树的旧事实：32-character vendor names、640 MiB placeholder、8 GiB 三个 bank | 拟文 23：按 `BP:264–270`、`BP:296–300` 改正措辞，bank 按五种型号的读法，动态保留区只核对并记录 | S5-3：删去“the image, the boot bundle and the device tree lie in the first bank” |
| K4 | `KS:340–354` | Loading：单独装载与嵌入两种启动包；只读系统映像的根摘要、读取时的校验组件“such as one in the block layer”与卷槽 | 拟文 K4：写定嵌入，删去单独装载的一句；点名只读映像服务 | S4-2、S4-3：保留单独装载的一句并删去嵌入的一句；S1-1：校验组件写“the volume verification service of the block layer” |
| K5 | `KS:415–417` | Trusted base for integrity 末句：存储架构是待决问题，由它点名组件 | 拟文 K5：改为链接架构页的 Storage 一节并点名组件 | S1-1 或 S3-1、S3-2 而不配 S1-2、S1-3 时：加“the file system service that keeps installed packages immutable” |

拟文 8（替换 `KA:74–76`）：

```markdown
- The Pi 5 firmware enters at EL2 with the MMU off. The boot protocol that it
  follows allows the instruction cache to be on, so the entry checks both
  caches; the prototype found them off. The configuration makes the firmware
  load the image at `0x80000` and the device tree at `0x1000_0000`, and the
  kernel takes the address of the device tree from `x0`. UART10 must keep the
  divisor that the firmware set.
```

拟文 9（替换 `KA:54–58` 的第 3 步）：

```markdown
3. The root reads the service manifest from the read-only boot bundle, which
   is part of the kernel image, validates restricted static ELF images and
   asks the kernel to create domains, pages, mappings and threads. Starting
   the file service from the read-only bundle avoids a loader that needs a
   file service that does not exist yet.
```

拟文 11（`KA:17` 一行改为两行，其余不动）：

```text
      file service, read-only image service, file system services
      block driver, stream service, UART service
```

拟文 12（替换 `KA:32`，其后加两行）：

```markdown
| File service | The authorized namespace of each environment with its mounts, path resolution, files and directories, the read-only boot bundle and tmpfs; sessions with the storage back ends | Open file sessions fail and tmpfs contents are lost; the back ends keep their committed state |
| Read-only image service | The read-only system image: its manifest and the files that it lists, checked block by block against the hash tree of each file whenever they are read, and the execute right of the files that the manifest marks executable | Reads of the image fail until it restarts; it holds no state beyond its caches |
| File system service | One writable volume, its commits and its quotas | Writes that were not committed are lost; recovery returns the last commit |
```

拟文 13（`KA:33` 的“Holds”一格，本提案的部分；DMA 的部分随批 2 合写）：

```markdown
| Block driver | Granted MMIO, IRQ and DMA buffers; ranges of blocks, each granted to one client, so that only the updater writes the A/B slots and the approval records | The device is stopped and in-flight operations drained before memory is reclaimed |
```

拟文 22（替换 `KA:435–437` 的末句）：

```markdown
Which processes may add the right, and how it is withdrawn, belong to the
[integrity policy](security.md#integrity-policy) for `exec`.
```

拟文 23（替换 `KA:79–83`）：

```markdown
- The device tree that the firmware ships has 334 properties in its symbol
  node and property names of up to 32 characters. Its reservation for the
  Linux contiguous memory allocator is dynamic, a size and an allowed range
  rather than an address; the kernel checks and records it but does not treat
  it as a reserved range. The memory node of the device tree that Raspberry Pi
  ships is a placeholder of 640 MiB that the firmware replaces. On the 8 GB
  model the firmware describes three banks with a hole of 4 MiB below 1 GiB,
  as the prototype measured; the banks of the 1, 2, 4 and 16 GB models are
  inferred from that measurement, and on every model the image, the boot
  bundle and the device tree lie in the first bank. Using all of the RAM needs
  block mappings and a kernel direct map
  ([physical memory ranges](domains/boot-platform/README.md#physical-memory-ranges)).
```

新的一节（暂定落点：Devices and DMA 之前）：

```markdown
## Storage

- **Read-only system image.** The system image is a read-only volume whose
  manifest lists each file with its path, size and kind and the root of a
  hash tree over its 4 KiB blocks, with SHA-256. The root digest of the
  manifest is bound into the kernel image, so a kernel image and its volume
  are released and updated as a pair: each A/B slot of the kernel image has a
  volume slot of its own. The read-only image service, in the block layer
  above the block driver, checks the manifest against that root digest and
  every block of a file against the hash tree of the file whenever it reads
  the block, also when a page is read again; a block that does not verify is
  never returned. It provides each file as a read-only memory object and gives
  the execute right to the files that the manifest marks executable. The file
  service and the other services that pass these objects on are not trusted
  for their contents.
- **Namespaces and mounts.** The file service holds the authorized namespace
  of each environment and resolves paths from directory handles, which never
  lead out of the directory that they name. It serves the boot bundle and
  tmpfs itself. A mount binds a storage back end, the read-only image service
  or a file system service, at a path of one namespace, through the file
  service and only with the authority to mount in that namespace; Linux mount
  namespaces map onto these mounts. Each back end runs in a domain of its own,
  so the failure of one fails only the sessions of its mounts. A rename or a
  replacement across volumes is refused.
- **Writable file system.** A file system service keeps one writable volume
  in the copy-on-write format of the system, with hierarchical directories,
  links and permission metadata and two superblocks. A commit writes the new
  blocks, completes a write barrier, writes the other superblock with a higher
  generation and completes a second barrier. Recovery reads both superblocks
  and takes the newest valid one, so it reads a fixed number of blocks. A
  write completes in the working view; `fsync` and a rename within a volume
  are commits, and only a completed commit is reported as durable. The result
  of a commit whose reply was lost can be queried by its commit identity.
  Quotas cover bytes, files, handles and requests in flight. On an SD card a
  write barrier is the completion of the write while the card's write cache is
  absent or off; a card whose cache is on is not written.
- **Integrity roles.** Besides the kernel and the root, the read-only image
  service is trusted to verify the system image and, against their approval
  records, the contents of installed packages, and the block driver is trusted
  to grant writes to the A/B slots and the approval records only to the
  updater. The file service and the file system services are not trusted for
  integrity ([integrity policy](security.md#integrity-policy)).
- **Boot bundle and load layout.** The boot bundle is a read-only segment of
  the kernel image, page aligned and holding nothing else. On QEMU virt it is
  loaded with the ELF image. On the Pi 5 the configuration loads the image at
  `0x80000` and the device tree at `0x1000_0000`, with a limit of 2 MiB for
  the device tree, and the kernel takes the address of the device tree from
  `x0`. The image with its boot bundle may take up to 255.5 MiB, on every RAM
  size of the board, and the build refuses an image that would reach the
  device tree. Entry cache maintenance covers the whole image.
- **Not covered here.** The on-disk formats in detail, the capacities and
  limits of volumes, the storage drivers and their DMA, signatures, the update
  path and recovery media are stated by the EL0 services and storage, devices
  and DMA, and security and lifecycle domains
  ([subject domains](domains/README.md#domains)) and the
  [security model](security.md).
```

拟文 K4（替换 `KS:340–354`）：

```markdown
- **Loading.** The boot bundle is part of the kernel image, and the root reads
  its images from there, so the kernel image itself binds them and the root
  compares no digest at run time. Once the read-only system image exists, the
  root digest of its manifest is published with the kernel image, and the
  read-only image service of the block layer verifies every block that it
  reads against the hash tree of its file, so that the file service stays
  outside the trusted base
  ([storage](architecture.md#storage)); the volume is updated together with
  the kernel image, with one volume slot for each A/B slot. Loading only
  verifies: the root parses no signature and uses no key, and authentication
  covers the whole image when an update is installed.
```

拟文 K5（替换 `KS:415–417` 的末句）：

```markdown
  ... Each is held at least to an executable specification of its own. The
  [storage rules](architecture.md#storage) name the storage components among
  them: the read-only image service, which verifies the read-only system
  image and the contents of installed packages, and the block driver, which
  grants writes to the A/B slots and the approval records only to the
  updater.
```

D6 判据的“链接已有的约定或域页面”由新一节对 `domains/README.md` 与 `security.md` 的链接、拟文 23 对 boot-platform 域页面的链接满足；EL0 services and storage 域还没有域页面，新一节只链接域索引。

## ADR 提交随附的改动

按开工记录“ADR 提交”一条，下列改动随批 3 的 ADR 提交进行，不是判据。

- **目标全集**：按 [D4 预览](#d4-预览)，与 ADR 文件同一提交（D4）。
- **DR23 的处置一段**（ADR 中写，拟文）：“DR23 的三项后果中，CRC 不是认证与 A/B 只在预先批准的映像之间选择已由 ADR-0020 决策 10 处置；本 ADR 的只读系统映像与可写文件系统在这两条边界之内：接受条件只有对内核映像中根摘要的校验，卷槽随内核映像槽一起批准，A/B 槽与批准记录只由更新者经块层写入。第三项“正式文件系统与盘上格式经存储架构决定”由本 ADR 第 3 项（所选格式）处置。”同一提交从发现登记删去 KD-03（开工记录读法第 2 条）。
- **状态页**：删去本批登记的“待负责人决定”一行（它在合并时取得的编号），改写本任务的状态行与“下一步”；按停止条件第 7 项推迟的项只在批 2 的一行中出现，本行的 5 项都不可推迟（冻结判据 D3）。
- **有条件的随附改写**：负责人在 D3 批准一并改写 [`mk:50`][mk]、[`mk:56`][mk]、[`mk:147`][mk]、[`mk:151`][mk] 或 [`ifc:16`][ifc] 时，改写与 ADR 同一提交，并按开工记录“发现登记的对照”同时处置 KD-78、KD-79（改 MK 时）或 KD-76、KD-77（改 IFC 时）；改 IFC 时同改 [`scope:93`][ts]。
- **选 S4-2、S4-3 或 S5-3 时**：先做计划变更（停止条件第 3 项；S4-2、S4-3 另按 ADR-0020 决策 6），在旧编号对照登记，并按开工记录处置 KD-47、KD-59、KD-60、KD-80、KD-81；计划变更是否与 ADR PR 同一 PR 由负责人决定。

## ADR 合并时登记为发现或协调的位置

下列文字与推荐组合不一致或需要协调，不在随附改写内（负责人批准的除外），ADR 合并时逐处登记为发现（同 `krepi/0.1/F01/T02`）：

- [`mk:50`][mk]：文件服务一行写“只读资源包、tmpfs；块服务端点”，推荐组合下另有只读映像服务与文件系统服务两个域。
- [`mk:56`][mk]：块驱动一行没有写按客户授予的块区间与 A/B 槽、批准记录的独占写。
- [`mk:147`][mk]：“初期 VFS、路径解析、只读 bundle 与有配额 tmpfs 在同一 EL0 域”与 S2-2 一致，但没有写持久后端另成域。
- [`mk:149`][mk]：“精确 schema 在 system/M06/T01 冻结”指向归档计划的任务。
- [`mk:151`][mk]：“第一介质原型可评估 FAT32，但本决策不冻结磁盘格式或库”，ADR 之后格式已定。
- [`ifc:16`][ifc] 与 [`scope:93`][ts]（IF-06）：“EL0 VFS/bundle/tmpfs……块驱动另域”，没有只读映像服务；验证落点列仍为 `system/M06/T01`、`system/M06/T04`。
- krepi `docs/domains/README.md`@`3d3c62c` :30 的 EL0 services and storage 一行列出“the read-only system image, VFS, writable file systems”，与推荐一致，不登记。

## 不在本提案

照抄任务行（[`plan:247`][plan]）：只读映像、VFS 与文件系统实现（目标全集 0.3「存储栈」）；0.1 设备授权切片的实现（`krepi/0.1/F04/T06`）；完整设备授权与 DMA 实现（目标全集 0.2「设备权限、输入与显示」）；启动包装载实现（`krepi/0.1/F04/T07`）；可信基清单 `tcb.json`（`krepi/0.1/V00/T10`）与声明（`krepi/0.1/V00/T04`）。另按开工记录：

- 设备信任模型的七项（D2），在批 2；
- SD 卡的写入与识别、SDHCI ADMA2 驱动（目标全集 0.3「存储栈」）；签名包、更新、A/B 选择、批准记录与密钥（0.3「安全生命周期」）；启动时认证（U-B）；
- BootInfo 的格式与启动包的最小目录格式（`krepi/0.1/F03/T09` D1）；FDT 解析的上限与页表契约（`krepi/0.1/F02/T04`），DTB 解析与内存区间（`krepi/0.1/F02/T01`）；Pi 5 启动与 `config.txt` 的实机验证（`krepi/0.1/F02/T02`、`krepi/0.1/F04/T07` D4）；
- 大映像上限的数值（随 0.3「存储栈」）与启动包、映像的容量（`krepi/0.1/F04/T07` D1 实测）；
- 只读卷清单、可写格式的字段与上限、断电点清单（0.3「存储栈」按 ADR 写定）；
- krepi `docs/formal-verification.md` 的可信边界表、`docs/security.md` 中 K1–K5 之外的各处；casxi-build 架构页、接口清单与能力目录中与 ADR 不一致的文字（ADR 合并时登记，见上节）；
- 版本检查点 `v0.1.0-dev.1` 的检查点门与标签（[`plan:51`][plan]）。

## 参考文献

本次打开并核对过原文的来源（核对日期 2026-11-09）：

- [RPi-boot] Raspberry Pi documentation，raspberrypi/documentation@`21d772e`（2026-11-05），`documentation/asciidoc/computers/config_txt/boot.adoc`：`arm_64bit`（:26–55，Pi 5 忽略此项见 :55）、`ramfsfile`（:63–67）、`ramfsaddr`（:69–71）、`initramfs`（:73–80，`followkernel` 见 :78）、`auto_initramfs`（:82–85）。https://github.com/raspberrypi/documentation/blob/21d772e7ee022e36a8f43c3ee75e20ca359fb832/documentation/asciidoc/computers/config_txt/boot.adoc
- [RPi-legacy-boot] 同一提交，`documentation/asciidoc/computers/legacy_config_txt/boot.adoc:38–40`（`kernel_address`：“64-bit kernels to address `0x200000`”）。https://github.com/raspberrypi/documentation/blob/21d772e7ee022e36a8f43c3ee75e20ca359fb832/documentation/asciidoc/computers/legacy_config_txt/boot.adoc
- [RPi-dt] 同一提交，`documentation/asciidoc/computers/configuration/reference.adoc:1402–1404`（`device_tree_address`、`device_tree_end`）。https://github.com/raspberrypi/documentation/blob/21d772e7ee022e36a8f43c3ee75e20ca359fb832/documentation/asciidoc/computers/configuration/reference.adoc
- [RPi5-DTS] Raspberry Pi 的 Linux 设备树，raspberrypi/linux@`ef71464`（rpi-6.18.y）`arch/arm64/boot/dts/broadcom/bcm2712.dtsi:175–186`（`atf@0`、`linux,cma`）、`bcm2712-rpi-5-b.dts:17–21`（占位内存节点）。https://github.com/raspberrypi/linux/blob/ef71464298cd2dd89f6d190c08e812296240281e/arch/arm64/boot/dts/broadcom/bcm2712.dtsi
- [Linux-booting] Linux, “Booting AArch64 Linux”，torvalds/linux@`7475ea8` `Documentation/arch/arm64/booting.rst`：DTB 的放置（:53–56）、映像的放置与 initrd（:138–150）、`x0`（:165）、缓存与 MMU（:177–186）。https://github.com/torvalds/linux/blob/7475ea8b58616b33c04afb976cf0fbaad9dd63fb/Documentation/arch/arm64/booting.rst
- [QEMU-boot] QEMU v8.2.2（CI 所用版本）`hw/arm/boot.c`：AArch64 引导桩在 `x0` 交 DTB（:63–75）、`/chosen` 的 `linux,initrd-start` 与 `linux,initrd-end`（:640–653）、“Assume that raw images are linux kernels, and ELF images are not”（:952）、DTB 放在 RAM 起点（:960–971）、initrd 只在 `is_linux` 时装入（:1038–1070）。https://gitlab.com/qemu-project/qemu/-/blob/v8.2.2/hw/arm/boot.c
- [QEMU-loader] QEMU v8.2.2 `docs/system/generic-loader.rst:72–100`（Loading Files）。https://gitlab.com/qemu-project/qemu/-/blob/v8.2.2/docs/system/generic-loader.rst
- [dm-verity] Linux v6.18 `Documentation/admin-guide/device-mapper/verity.rst`：只读（:7）、Theory of operation（:165–181）、Hash Tree（:188–214）、On-disk format（:216–230）。https://github.com/torvalds/linux/blob/v6.18/Documentation/admin-guide/device-mapper/verity.rst
- [fs-verity] Linux v6.18 `Documentation/filesystems/fsverity.rst:6–60`（file digest、整文件摘要的对照、每次读入都重新校验）。https://github.com/torvalds/linux/blob/v6.18/Documentation/filesystems/fsverity.rst
- [EROFS] Linux v6.18 `Documentation/filesystems/erofs.rst:8–30`。https://github.com/torvalds/linux/blob/v6.18/Documentation/filesystems/erofs.rst
- [Blobfs] Fuchsia, “Blobfs”（内容寻址、以 Merkle 根为名、写入后不可修改、叶为一个块的 SHA-256）。https://fuchsia.dev/fuchsia-src/concepts/filesystems/blobfs
- [littlefs] littlefs-project/littlefs v2.11.3（2026-03-25）`README.md`：断电恢复（:14–16）、RAM 有界（:22–25）、操作原子与 sync 提交（:112–114）、C99（:118–119）、对 FAT 的评价（:318–320）；`LICENSE.md`（BSD-3-Clause）。https://github.com/littlefs-project/littlefs/blob/v2.11.3/README.md
- [littlefs-DESIGN] 同一版本 `DESIGN.md`：块分配器的 lookahead 与 O(n²) 扫描（:920–957）、跨目录的原子移动（:1821–1856）。https://github.com/littlefs-project/littlefs/blob/v2.11.3/DESIGN.md
- [littlefs-SPEC] 同一版本 `SPEC.md`：目录（:355–362）、user attributes（:582–594）。https://github.com/littlefs-project/littlefs/blob/v2.11.3/SPEC.md
- [MS-FAT] Microsoft Corporation, “Microsoft FAT Specification”, August 30 2005（对 SD 协会的贡献）；§3.5 Determination of FAT type、§4.2 Reserved FAT entries。取得的副本 SHA-256 `c0aa36d10461d17ca4fd047a23416cf4663395a0293c506feebef668e771d677`。https://academy.cba.mit.edu/classes/networking_communications/SD/FAT.pdf

[plan]: ../../plans/krepi-0.1.md
[ts]: ../../plans/krepi-target-scope.md
[kp]: ../../plans/krepi.md
[mig]: ../../plans/krepi-id-migration.md
[sa]: ../../plans/archive/system.md
[arc]: ../../progress/archive/system.md
[st]: ../../progress/projects/krepi-0.1.md
[sr]: ../../progress/history/krepi/2026-11-09-f01-t03-start.md
[t04s]: ../../progress/history/krepi/2026-11-09-f02-t04-start.md
[a05]: ../decisions/0005-rust-microkernel.md
[a19]: ../decisions/0019-krepi-layout-tiers-checkpoints.md
[a20]: ../decisions/0020-krepi-threat-model-integrity.md
[a21]: ../decisions/0021-krepi-object-abi-vm-execution.md
[a34]: ../decisions/0034-krepi-process-posix-linux-baseline.md
[mk]: ../architecture/microkernel.md
[ifc]: ../architecture/interfaces.md
[hw]: ../architecture/hardware-platform.md
