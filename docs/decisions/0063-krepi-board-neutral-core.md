---
kind: adr
date: 2026-11-23
status: accepted
projects: [krepi]
relations:
  - {type: supplements, adr: ADR-0032, part: "决策 10 的 A-R3"}
basis: [progress/history/krepi/2026-11-23-v01-t02-start.md, progress/history/krepi/2026-11-23-v01-t01-start.md]
---

# ADR-0063：krepi 可证明核心不按板命名，板之间的差异以描述值传入（补充 ADR-0032 决策 10 的 A-R3）

- 日期：2026-11-23（America/Los_Angeles）；负责人的决定作于同日。
- 编号：0063。写作时 main（`fb12d578`，koine #627 的合并提交）上最大的编号是 0062（[ADR-0062](0062-kyto-second-screen-supplement-count.md)）；本机各 worktree、本地分支与 origin 的全部分支中都没有占用 0063 的草稿；检查脚本要求编号连续，开 PR 与合并前再查一次，先合并者取号。
- 状态：已采纳（经负责人批准后合并）。标“负责人已定”的各条直接来自 `krepi/0.1/V01/T02` 开工第 1–5 题的所选项，写明题号；标“规则推出”的各条与小点由决定按任务行、规则或先例推出；标“读法”的一条是题面写明、负责人选推荐项而没有另作说明的读法。本 ADR 与 `krepi/0.1/V01/T02` 的开工记录及其开工时的计划变更在同一个 PR 中提交（开工第 6 题）。规则以本 ADR 为准；`krepi/0.1/V01/T02` 的陈述 PR 合并后，对使用者以 krepi `docs/architecture.md` 的 “The provable core” 一节与 fdt 契约的入口表为准。
- 后续变更：暂无。
- 依据：负责人 2026-11-23 在协调会话（`krau1`）中以结构化问题作出的决定。回答原文是协调会话的记录，在项目组工件目录 `/Volumes/Repository/projects/calculator/artifacts/krepi/v01-t02/owner-answers.md`（不入库）；题面与各选项的说明在同一目录的 `start-questions.md`（不入库）；负责人在对话中看到的是这些说明的简述（照录于下），所选是简述所指的那一项，简述没有写出的细节（如决策 3 的代码形状）是该项在问题文件中的说明，由陈述 PR 的规格审查复核；问题、所选与未选见 [开工记录](../../progress/history/krepi/2026-11-23-v01-t02-start.md#开工时的决定负责人)。与本 ADR 有关的回答照录如下，第 1–6 题都是推荐项：
  1. `krepi/0.1/V01/T01` 开工时的决定 8 与 12（[开工记录](../../progress/history/krepi/2026-11-23-v01-t01-start.md#开工时的决定负责人)）：KD-233 选“现在改为板中立入口”（不是推荐项，推荐的是 0.1 照现状），新设 `krepi/0.1/V01/T02` 与 `krepi/0.1/F02/T05`；入口形状的 ADR 选“作为 `krepi/0.1/V01/T02` D1 的第一点”（推荐项），在该任务开工时以结构化问题定下。
  2. 开工第 1 题（2026-11-23T18:08Z）：“开工第 1 题（规则管到哪里、写到哪里）选“整个核心并写进文档”（推荐）：ADR 写规则，另写明它也管模块名与私有辅助项；陈述 PR 在 krepi `docs/architecture.md` “The provable core” 一节加同样一段，并改正 KD-244 的两行（KD-244 并入本任务）；本开工 PR 中做一次小的计划变更（交付物与 D1 各加一句），不计预算。”
  3. 开工第 2 题（同时）：“开工第 2 题（描述值的形状、传法与保存）选“两个描述值，BootMemory 存下”（推荐）：交接描述值（暂名 `HandOverProfile`）作 `discover_boot_memory` 的参数；`CpuProfile` 由枚举改为结构，照旧作 `discover_cpus` 的参数；字段公开、按值传（`Copy`），计时器记录是可选值，compatible 是 NUL 分隔的字节；`BootMemory` 另存所用的上限与对齐，`Consistent` 仍是值自身的性质。”
  4. 开工第 3 题（同时）：“开工第 3 题（哪些值进描述值）选“只放这 8 项”（推荐）：交接一侧 3 项、CPU 一侧 5 项；根 cells、CPU compatible 与 PSCI 列表照旧是核心规则，ADR 写复核条件；`TIMER_INTERRUPTS` 与 `is_pi5` 移出核心。”
  5. 开工第 4 题（同时）：“开工第 4 题（Pi 5 与 QEMU 值的落点）选“先只作测试数据，不迁移”（推荐）：有生产调用者之前只写在核心 fdt 的测试模块（F02/T05）与 `Krepi/SpecTests`（本任务）；之后 Pi 5 的交接描述值由 F02/T02 写进 `krepi-pi5` 并加对照测试，CPU 描述值随 0.2 SMP 写进各板；不改任务行。”
  6. 开工第 5 题（2026-11-23T18:13Z）：“开工第 5 题（16 项的去向）选“逐项一一对应”（推荐）：按入口取名的 5 条陈述与 2 个变异名随入口改名；STP 保留名字只改内容；`DirectMapCountsOfPi5Models` 不改；根 64、变异 29 不变；回到计划态 35 条；具体名字在陈述 PR 中定稿、经规格审查。”
  7. 开工第 6 题（同时）：“开工第 6 题（ADR 的 PR 与审查）选“本开工 PR，确认兼审 ADR”（推荐）：ADR（预计 ADR-0063）写在本开工 PR 中；确认者另对照负责人回答、`templates/adr.md`、`metadata#adr` 与 ADR-0032 决策 10 逐条审 ADR；批 1 是陈述 PR。”

  同一轮的第 7 题（证明作者，选推荐项 `krau2`）与第 8 题（本任务在共用窗口中的停点，2026-11-23T18:29Z 与 `krepi/0.1/V01/T01` 的第 19 题同问，选推荐项）不属本 ADR，见开工记录。
- 关系：补充 [ADR-0032](0032-krepi-kernel-crate-layout.md) 决策 10 的 A-R3。A-R3 定下核心内默认 `pub(crate)`、`pub` 只给 arch 与板要调用的入口和值类型，由审查核对它等于各契约入口表的并集；本 ADR 另定这些入口与核心中其余各项的名字不按板命名，以及板之间的差异怎样传入核心。A-R3 的原文与 ADR-0032 的其余决策不改，ADR-0032 的正文不改；补充关系不要求被关系的 ADR 加注记（[文档元数据](../governance/metadata.md#adr)），本 PR 不在 ADR-0032 页首加注记。本 ADR 只记录负责人决定，与开工记录同一个 PR，按 TS-03 不计入任何任务预算。
- 基线：koine main@`fb12d578`；krepi main@`852b53a`（krepi #67 的合并）。下文 K 指 krepi@`852b53a`，写作 `K:路径:行`；FDC、FDR、FDP 分别指 K 的 `docs/domains/boot-platform/fdt/` 下 `contract.md`、`requirements.md`、`proof.md`；P:n 指 [krepi 0.1 计划](../../plans/krepi-0.1.md) 第 n 行。本 ADR 不改 krepi。
- 公开性：本 ADR 在私有的 koine 仓库中。写进 krepi 的文字（`docs/architecture.md` 的一段、fdt 契约与组件文档）按 [krepi 交付计划](../../plans/krepi.md#项目边界) 的“文档语言与角度”一条只写规则本身：不写本 ADR、任务与发现的编号，不写设计来由，不提私有仓库。

## 背景

事实的盘点在 `krepi/0.1/V01/T02` [开工记录](../../progress/history/krepi/2026-11-23-v01-t02-start.md) 的“开工时的实测”，16 项的清单是其表 B（[v01-t02-items.tsv](../../progress/data/krepi-0.1/v01-t02-items.tsv)）。

1. **KD-233 与任务行。** 核心 fdt 模块按板命名了 16 项：Pi 5 的 `Fdt::discover_pi5_boot_memory`、类型 `Pi5BootMemory` 及其 8 个方法、`MemoryPlan::from_pi5` 与 `PI5_MAX_BLOB_SIZE`，QEMU virt 的 `CpuTopology::validate_qemu_timers`，以及 `CpuProfile` 的变体 `QemuHvc`、`QemuSmc`、`Pi5`。它们落在 FDC 入口表（FDC:104–114）的 6 行，其中 11 项是计划态目标 `fdt` 的 64 个根中的 11 个。负责人决定改为板中立入口（依据 1）。`krepi/0.1/V01/T02` 的任务行 D1（P:404）要求本 ADR 定下：核心的入口、类型、方法、变体与常量不按板命名；板之间的差异（设备树的大小上限、地址对齐、启动存储的区间、根 `compatible`、CPU 的 conduit 与 affinity 位移、计时器中断记录）由板 crate 以描述值传入核心，核对逻辑留在核心、仍属目标 `fdt`；Pi 5 的描述值在 `krepi-pi5` 建立之前与之后的落点，之后若要迁移，写明承接的任务行。解析上限、Pi 5 输入的覆盖（DR09）与错误优先级不变。
2. **16 项之外的板专用之处。** 私有常量 `TIMER_INTERRUPTS`（K:kernel/src/fdt/cpus.rs:128，QEMU virt 计时器的私有中断 13、14、11、10、12）；私有函数 `is_pi5`（:24）带的三条 Pi 5 规则：affinity 位移 8（:62）、恰为 4 个 CPU（:245）、CPU 0 也要有 `enable-method`（:196），后两条 KD-233 没有点名；模块名 `fdt::pi5`（K:kernel/src/fdt.rs:48）及其子模块 `selection`，规格模块 `Spec/Fdt/Pi5.lean`。核心现在只有 `fdt` 与 `page_tables` 两个模块，`page_tables` 的非测试代码中没有板名。
3. **两块板的差异分两组。** 交接一侧：设备树的大小上限（Pi 5 为 128 KiB，K:kernel/src/fdt.rs:86）、树地址的对齐（8）、根 `compatible` 必须含的两项（`raspberrypi,5-model-b`、`brcm,bcm2712`）；QEMU virt 不走交接检查。CPU 一侧：affinity 位移（Pi 5 为 8、QEMU virt 为 0）、PSCI 的 conduit（HVC 或 SMC）、允许的 CPU 数（Pi 5 恰为 4，QEMU virt 为 1、2 或 4）、CPU 0 是否也要 `enable-method`、计时器的私有中断（QEMU virt 为 13、14、11、10，有 EL2 时另加 12；Pi 5 的计时器不在这里检查，现在一律 `BadProperty`，FDR:283）。
4. **写死在核心的另三条规则。** 根的 `#address-cells` 与 `#size-cells` 为 2 和 2（K:kernel/src/fdt/pi5.rs:162、:165）：只有交接检查核对它，现在只有 Pi 5 走交接检查，通用的内存发现允许 1 或 2 个 cells。CPU 节点的 `compatible` 恰为 `arm,cortex-a76`（K:kernel/src/fdt/cpus.rs:181）：两块板都走、取值相同，legacy 的 QEMU 板曾把它作板常量 `CPU_COMPATIBLE`（K:docs/porting/qemu-virt.md:232–234，未搬运）。`/psci` 的三种 `compatible` 列表（K:kernel/src/fdt/cpus.rs:254）：两块板都走，是 PSCI 协议的取值。
5. **调用者。** `kernel/boards` 与 `kernel/arch` 中调用 16 项的 0 处，其余调用者都是核心的主机测试。QEMU virt 板在 0.1 不调用交接检查，也不做 CPU 发现（次核启动在目标全集 0.2「SMP 内核与合并镜像」）。`krepi-pi5`（`kernel/boards/pi5`）由 `krepi/0.1/F02/T02` 建立，它依赖 `krepi/0.1/F02/T05`；0.1 中只有它会调用交接检查。
6. **已有的参数、保存与工具限制。** “启动存储的区间”（映像、树与 `more`）已是入口的参数，由板给出：`discover_pi5_boot_memory` 的 `image` 与 `dtb_address`，`from_pi5` 的 `window` 与 `more`；核心中没有它的板常量。`Pi5BootMemory.Consistent`（K:verification/Krepi/SpecProperties/Fdt/Invariants.lean:225–229）含“树的大小 ≤ 128 KiB 且地址是 8 的倍数”，是值自身的性质，FDP 的前提表（FDP:116）与 `krepi/0.1/F04/T10` 启动时的不变量检查都按值自身来读；`CpuTopology` 本来就存着它的 `CpuProfile`。Aeneas 不支持嵌套借用（K:docs/conventions/provable-subset.md 的 “Constructs the tools do not support”），CPU 拓扑要存进共享的启动状态，所以 CPU 描述值不能带借用。计时器的“不在这里检查”若用“0 条记录”表示，按“逐字节等于这些记录”的规则，空的 `interrupts` 对 Pi 5 就会被接受，是语义修订。
7. **规则写在哪里。** ADR-0032 决策 10 的 A-R3 由 `krepi/0.1/F02/T04` D5 写进 krepi `docs/architecture.md` 的 “The provable core” 一节（K:docs/architecture.md:1447–1458），那一节没有命名规则；其后 “Module order in the core” 一节的 :1470 与 :1475 把已存在的 `fdt` 与 `page_tables` 写作计划中（KD-244，承接者是下一个改动该页的任务）。koine 是私有仓库，公开的 krepi 文档不能引用本 ADR。

## 决策

### 规则（开工第 1 题）

1. **核心中的名字不按板命名（负责人已定，第 1 题；范围照任务行 D1）。** 可证明核心 `krepi-kernel` 中，入口、类型、方法、变体、常量、模块与私有辅助项的名字都不含板名；板之间的差异由板 crate 以描述值或入口参数传入核心（决策 2–6），核对留在核心（决策 7）。
   - 适用于整个可证明核心，不只 fdt；以后的新组件（对象表、上下文、IPC 等）照此写，由各规格任务与落码任务的审查核对。不加机械检查；要加时另行登记发现，定承接的任务。
   - 以某块板的输入为例的测试数据可以带板名：核心的 `#[cfg(test)]` 测试模块与 `Krepi/SpecTests` 中两块板的描述值、树与型号表，以及按输入所属的板取名的 STP（决策 9）。这与 `krepi/0.1/F02/T05` D1 的“测试以某块板的输入为例的除外”一致（规则推出）。
   - 不扩到 `kernel/arch` 与板 crate：arch 不提取、不证明，它与板的分工照 ADR-0032 决策 5（板给出地址、INTID 与所用的计时器）；板 crate 本来就按板命名（第 1 题未取第 3 项）。
   - 写进 krepi：`krepi/0.1/V01/T02` 的陈述 PR 在 krepi `docs/architecture.md` 的 “The provable core” 一节加一段写出这条规则，并改正其后 “Module order in the core” 一节中把已存在的模块写作计划中的两行（KD-244，由该任务纳入）。这超出任务行原来的交付物，由同一 PR 中开工时的 [计划变更](../../plans/krepi-id-migration.md#krepi01v01t02-开工时的计划变更2026-11-23) 给交付物与 D1 各加一句（第 1 题所选的说明）。

### 描述值（开工第 2、3 题）

2. **两个描述值，各作读它的那个入口的参数（负责人已定，第 2 题）。**
   - 交接描述值（暂名 `HandOverProfile`）作交接检查入口（暂名 `Fdt::discover_boot_memory`，即现在的 `discover_pi5_boot_memory`）的参数。
   - CPU 描述值：`CpuProfile` 由枚举改为结构，照旧作 `Fdt::discover_cpus` 的参数，`CpuTopology` 照旧保存它；`discover_cpus` 等 CPU 一侧入口的名字与参数个数不变。
   - 两部分不合成一个板描述值：Pi 5 在 `krepi/0.1/F02/T02` 只用交接一侧，QEMU virt 在 0.1 两侧都不用（背景 5）。
3. **字段的写法（负责人已定，第 2 题：字段公开、按值传、计时器记录为可选值、compatible 为以 NUL 分隔的字节；其余代码形状的小点是所选项在问题文件中的说明，负责人在对话中看到的是简述，陈述 PR 的规格审查复核）。** 字段公开，按值传（`Copy`），每个取值都有确定的行为；规格与陈述对任意描述值成立，不另加前提。
   - affinity 级用 MPIDR 四级的枚举，对齐写成 2 的幂，允许的 CPU 数写成集合。
   - 根 `compatible` 必须含的项写成一段以 NUL 分隔的字节，不用切片的切片。
   - 计时器记录是可选值：有值时为定长数组加个数，照旧按“逐字节等于这些记录”核对；没有值表示核心不检查该板的计时器，计时器的校验入口对任何输入都是 `BadProperty`，即 Pi 5 现在的行为。不用“个数为 0”表示不检查（背景 6：那是语义修订）。
   - CPU 描述值不带借用：CPU 拓扑存进共享的启动状态，Aeneas 不支持嵌套借用（背景 6，规则推出）。
   - 这些形状由 FDP 的 Code shapes 一节写出，供 `krepi/0.1/F02/T05` 按共用判据 XG 检查；可证明子集没有覆盖的新写法由它各加 1 个资格用例（规则推出）。
4. **`BootMemory` 保存所用的上限与对齐（负责人已定，第 2 题）。** 交接检查的结果类型（暂名 `BootMemory`，即现在的 `Pi5BootMemory`）另存检查它所用的大小上限与对齐，作私有字段，不存 compatible 列表。不变量 `BootMemory.Consistent` 仍是值自身的性质，上限与对齐取自值本身，对 Pi 5 的描述值取值即得原来的命题；交接发现的性质另写出这两个字段等于传入的描述值（规则推出）。不变量表、FDP 的前提表与 `krepi/0.1/F04/T10` 启动时的检查都不需要另给描述值，与 `CpuTopology` 保存 `CpuProfile` 对称。
5. **启动存储的区间照旧作入口参数（读法：第 2 题的题面写明这一读法，并请负责人认为它也要进描述值时另行说明；负责人选推荐项，没有另作说明）。** 任务行 D1 把“启动存储的区间”列在由板 crate 以描述值传入的差异中；它现在已是入口的参数、由板给出（背景 6），读作任务行的“由板 crate 传入核心”，不进描述值。交接检查的 `image` 与 `dtb_address`、`from_pi5`（暂名 `from_boot_memory`）的 `window` 与 `more` 照旧是参数。
6. **进描述值的 8 项与留在核心的规则（负责人已定，第 3 题）。**
   - 交接描述值 3 项：设备树的大小上限、树地址的对齐、根 `compatible` 必须含的项。
   - CPU 描述值 5 项：PSCI 的 conduit、affinity 级、允许的 CPU 数、CPU 0 是否也要 `enable-method`、计时器记录。
   - 照旧是核心规则：根的 `#address-cells` 与 `#size-cells` 为 2 和 2，CPU 节点的 `compatible` 恰为 `arm,cortex-a76`，`/psci` 的三种 `compatible` 列表（背景 4）；描述值以外的规则照旧逐字节核对。要为它们加字段的条件见“复核条件”。
   - 私有常量 `TIMER_INTERRUPTS` 与私有函数 `is_pi5` 移出核心：前者的取值成为 QEMU virt 的 CPU 描述值中的计时器记录，后者带的三条规则成为 CPU 描述值的 affinity 级、CPU 数与 CPU 0 一项（规则推出）。
7. **核对留在核心，描述值是证明之外的输入（规则推出：任务行 D1，开工记录执行者写定第 16 项）。**
   - 交接检查、CPU 发现与计时器校验的每一条核对都留在核心，仍属目标 `fdt`，由规格与证明覆盖；描述值只给出取值。身份核对不移到板 crate，那样核对会离开证明。
   - 规格与陈述对任意描述值成立；某块板的描述值是否等于该板的事实（如 Pi 5 的 128 KiB、根 `compatible`、affinity 级、CPU 数）不在任何定理中，是板给出、证明之外的输入。FDP 的 “Not proved” 一节加一条写明这一点；取值由板的测试（Pi 5 由决策 8 的对照测试）与 HIL 核对。
   - 解析上限、Pi 5 输入的覆盖（DR09）、错误优先级与 Pi 5、QEMU virt 的每个向量都不变；改写中出现语义修订，按 `krepi/0.1/V01/T02` 开工记录的停止条件 2 停下。

### 落点（开工第 4 题）

8. **Pi 5 与 QEMU virt 的值在有生产调用者之前只作测试数据（负责人已定，第 4 题）。**
   - 之前：两块板的值只写在核心 fdt 的 `#[cfg(test)]` 测试模块（`krepi/0.1/F02/T05` 写）与 `Krepi/SpecTests`（`krepi/0.1/V01/T02` 写）；不写生产常量，`krepi/0.1/F02/T05` 不给任何板 crate 加描述值常量。
   - 之后：Pi 5 的交接描述值由第一个生产调用者 `krepi/0.1/F02/T02` 写进 `krepi-pi5`，它的开工记录加一个对照测试，用 `krepi-pi5` 的常量跑 Pi 5 的向量树，把测试与生产两份值连起来；两块板的 CPU 描述值随目标全集 0.2「SMP 内核与合并镜像」写进各自的板 crate，届时实例化的任务行写明承接者。
   - 不迁移，不改任务行：`krepi/0.1/F02/T05` 的任务行已写“板的描述值按 `krepi/0.1/V01/T02` D1 的落点给出”，`krepi/0.1/F02/T02` 的对照测试由它的开工记录写定（规则推出）。

### 16 项的去向（开工第 5 题）

9. **逐项一一对应（负责人已定，第 5 题）。** 下表的新名字都是暂名，在 `krepi/0.1/V01/T02` 的陈述 PR 中定稿，经规格审查；定稿的名字照决策 1 不含板名。

   | KD-233 的项 | 去向 |
   | --- | --- |
   | `Fdt::discover_pi5_boot_memory` | 改名并加交接描述值参数：`Fdt::discover_boot_memory` |
   | `Pi5BootMemory` | 改名：`BootMemory`，另存上限与对齐（决策 4） |
   | `Pi5BootMemory` 的 8 个方法 `ram`、`reserved`、`dynamic`、`dtb`、`image`、`ram_bytes`、`is_available`、`find_available` | 随类型改名，方法名不变 |
   | `MemoryPlan::from_pi5` | 改名：`MemoryPlan::from_boot_memory`，参数类型为 `BootMemory` |
   | `PI5_MAX_BLOB_SIZE` | 删去，成为交接描述值的大小上限字段 |
   | `CpuTopology::validate_qemu_timers` | 改名：`CpuTopology::validate_timers`，计时器记录取自 CPU 描述值 |
   | `CpuProfile` 的变体 `QemuHvc`、`QemuSmc`、`Pi5` | 删去；`CpuProfile` 成为 CPU 描述值结构，三个变体的取值成为测试数据（决策 8） |

   - 随之改名（规则推出）：规格模块 `Spec/Fdt/Pi5.lean`，证明模块 `Proofs/Fdt/Pi5.lean` 与 `Pi5Lemmas.lean`，不变量 `Pi5BootMemory.Consistent`；`Proofs/Fdt/StpPi5.lean` 保留名字（其中的 STP 按输入所属的板取名，决策 1 对测试数据的例外）；Rust 模块 `fdt::pi5` 及其子模块 `selection` 由 `krepi/0.1/F02/T05` 改名（决策 1）。`CpuProfile` 的方法 `logical_id`、`affinity_shift`、`conduit` 名字不变，签名中的类型改变。
   - 陈述与变异名：按入口取名的 5 条陈述（如 `DiscoverPi5BootMemoryWellFormed`）与 2 个变异名（`pi5-size-off-by-one`、`pi5-image-on-tree-unchecked`）随入口改名；按输入所属的板取名的 STP（如 `Pi5AcceptsTreeAtLimit`、`CpusAcceptsQemuPair`）保留名字，只改写内容；页表逻辑的 `DirectMapCountsOfPi5Models` 不改，它的命题不用 16 项的定义。
   - 计数：目标 `fdt` 的根 64 个（改名 11 个）与登记变异 29 个（改名 2 个）都不变；回到计划态的陈述 35 条（开工记录的 [表 L](../../progress/data/krepi-0.1/v01-t02-statements.tsv) S01–S35）。`krepi/0.1/V01/T01` 之后重写 fdt 的根、变异与分母的计划变更因此只改名。

## 不采纳的方案

各题未取的选项，题面与说明见开工问题，后果见开工记录“开工时的决定”：

- **`krepi/0.1/V01/T01` 决定 8 的推荐项。** “0.1 照现状”（KD-233 登记为发现，0.2 实例化时定承接的条目）：负责人没有取，改为现在改为板中立入口（依据 1）；本 ADR 的规则由此而来，理由与后果见该任务 [开工记录](../../progress/history/krepi/2026-11-23-v01-t01-start.md#开工时的决定负责人) 的决定 8 与 KD-233。
- **第 1 题。** 照任务行所列只写进 ADR、不改 krepi 文档（第 2 项）：规则不约束模块名，公开的 krepi 文档里没有这条规则，以后的组件只能靠 koine 一侧的审查记得它，KD-244 照旧留给下一个改该页的任务。规则扩到核心与 `kernel/arch`（第 3 项）：比任务行宽，要计划变更；arch 不提取、不证明，“每加一块板就要改经过证明的核心”这条理由对它不成立。“只适用于 fdt”收窄任务行 D1，没有作为选项。
- **第 2 题。** `BootMemory` 不存描述值、`Consistent` 改为带描述值参数的性质（第 2 项）：不变量不再是值自身的性质，FDP 前提表、`find_available`、`from_boot_memory` 与 `krepi/0.1/F04/T10` 的检查都要拿到同一个描述值，“同一个”由调用者保证，又多一个前提。一个板描述值（暂名 `BoardProfile`），每个入口都收整个值（第 3 项）：入口收到用不着的字段，规格与陈述对整个值量化，CPU 一侧入口的签名也变。“在冷入口装进启动状态一次”要改契约的状态字段表、加一个事务与一批启动状态的陈述，没有作为选项。
- **第 3 题。** 根 cells 也进交接描述值（第 2 项）：多 1 个字段，规格要对任意 cells 取值都有确定的行为，交接检查的几条证明引理多推广一步。根 cells 进交接描述值、CPU `compatible` 也进 CPU 描述值（第 3 项）：再多 1 个字段，规格要对任意 compatible 字节串成立，证明侧还要多改 `cpuOfChild` 一类的引理，而 0.1 中两块板取值相同，用不上。“把身份核对移到板 crate、核心只做通用发现”与任务行 D1（核对留在核心）不符，核对会离开证明，没有作为选项。
- **第 4 题。** 由 `krepi/0.1/F02/T05` 先建一个只含描述值的最小 `krepi-pi5`（第 2 项）：要改两行任务行（计划变更），提前加工作区成员、移植记录与清单检查，而这个常量在 `krepi/0.1/F02/T02` 之前没有使用者。QEMU virt 的值现在由 `krepi/0.1/F02/T05` 写进 `krepi-qemu-virt`（第 3 项）：0.1 中没有调用者，是死代码，只是提前给出一个示例。
- **第 5 题。** 另把所有带板名的陈述名、STP 名与测试数据名也改掉（第 2 项）：回到计划态的陈述 36 条，页表逻辑一侧的陈述侧也要改名，审查面更大，而测试以某块板的输入为例本来就允许带板名。`Pi5BootMemory` 并入 `MemoryMap`、`discover_memory` 收一个可选的交接描述值（第 3 项）：根约 60 个，`discover_memory` 及其陈述与 QEMU 板的调用都要改，错误次序要重新论证，`krepi/0.1/V01/T01` 的分母也要变，风险与工作量最大。
- **第 6 题**（ADR 的 PR 与审查）见“执行与证据”。未取的是确认之前另派 1 名 ADR 核对者（多用 1 个代理），以及单独开一个 koine ADR PR 作批 1（多一个 PR、一轮核对与一份记录，约多用 2–3 个代理）。

## 未改变的事项

- ADR-0032 的全部决策：决策 10 的 A-R3 原文（核心内默认 `pub(crate)`，`pub` 只给 arch 与板要调用的入口和值类型，由审查核对它等于各契约入口表的并集）、决策 5（板给出 GIC 与计时器的地址、INTID 与所用的计时器）与决策 11（各内核 crate 的模块名互不相同）。
- fdt 的解析上限（FDC Format and bounds 的上限表）、Pi 5 输入的覆盖（DR09）、错误优先级、向量文件及其期望值；page-tables 的入口与陈述的命题。
- 任务编号、推进队列、各行的判据条数、依赖与预算；`krepi/0.1/F02/T05`、`krepi/0.1/F02/T02` 与 `krepi/0.1/V01/T01` 的任务行。`krepi/0.1/V01/T02` 的任务行只加决策 1 所说的两句。
- 发现登记：KD-233 与 KD-244 由 `krepi/0.1/V01/T02` 的开工记录纳入；KD-198（`find_available` 的界不含启动包）照旧归 `krepi/0.1/F02/T02`，名称随改名而变，语义不变；其余各条不变。
- 留给以后：描述值的类型与字段的定名（`krepi/0.1/V01/T02` 的陈述 PR）；0.2 中 CPU 描述值的承接任务行（0.2 实例化）；机械的板名检查（需要时另行登记）。

## 后果与取舍

代价：

- 规格侧要把交接检查与 CPU 发现推广到任意描述值：35 条陈述回到计划态并重证，57 条见证重写；经改写定义的规格声明约 1,494 行，受影响的证明约 877 行，要真正推广的是 CPU 一侧由 3 个具体值推广到任意描述值的几条引理与交接检查的引理（开工记录“开工时的实测”与执行者写定第 11 项）。
- 描述值的取值离开证明，正确与否靠板的测试与 HIL（决策 7）；Pi 5 的值在 `krepi-pi5` 建立之后有测试与生产两份，由对照测试连起来（决策 8）。
- 交接检查的入口多一个参数，`CpuProfile` 由枚举改为结构；陈述 PR 合并到 `krepi/0.1/F02/T05` 合并之间，加 `full-check` 的 krepi PR 上 fdt 的非 required `formal scoped` 作业会因新根找不到而为红（开工记录执行者写定第 4 项）。
- 规则只靠审查核对，没有机械检查；三条留在核心的规则在出现新板时要复核。

收益：

- 加一块板只在板 crate 中写描述值，不再改经过证明的核心，不再加按板命名的入口、陈述与变异；规格对任意描述值成立，新板的取值不改定理。
- 规则写进公开的 krepi 文档，以后的组件按同一规则写、按同一规则审；KD-244 的两行一并改正。
- 根数、变异数与 CPU 一侧入口的签名形状不变，`krepi/0.1/V01/T01` 之后的计划变更只改名；`BootMemory.Consistent` 仍是值自身的性质，下游的不变量检查不变。

## 复核条件

- 出现要走交接入口、而根的 `#address-cells` 或 `#size-cells` 不是 2 和 2 的板时：为交接描述值加字段。
- 出现 CPU 节点的 `compatible` 不是 `arm,cortex-a76` 的板，或 `/psci` 的 `compatible` 不在现有三种列表中的板时：为 CPU 描述值加字段。
- 目标全集 0.2「SMP 内核与合并镜像」实例化、两块板的 CPU 描述值要写进板 crate 时：复核 CPU 描述值的 5 项是否够用，以及 QEMU virt 是否要改走交接检查。
- 描述值的某个形状属 krepi 可证明子集 “Constructs the tools do not support” 所列的写法、又没有局部替代时（`krepi/0.1/V01/T02` 开工记录的停止条件 7），或规格审查要求改动决策 2–4 的形状时。
- 审查发现已合并的核心代码中有按板命名的名字，或负责人要求机械的板名检查时：登记发现，定检查的承接任务。

前两条的处置都经计划变更。复核结论写入新的 ADR，不追改本 ADR。

## 执行与证据

- 本 ADR 随 `krepi/0.1/V01/T02` 的开工记录在同一个 koine PR 中提交（负责人已定，开工第 6 题）。同一 PR 还有：开工记录与三张冻结表（表 B、L、W）、数据目录 README 的导言一句与三行；开工时的计划变更（P:404 的交付物与 D1 各加一句，登记在 [krepi 旧编号对照](../../plans/krepi-id-migration.md#krepi01v01t02-开工时的计划变更2026-11-23) 新的一节）；[0.1 状态](../../progress/projects/krepi-0.1.md) 的任务行、里程碑行、“下一步”第 3 项与发现登记（KD-233、KD-244 移入“已处置”子表）。ADR-0032 不加注记。
- 审查：开工记录的确认一轮兼作本 ADR 的独立核对（开工第 6 题）。确认者没有参与起草、核对、修订与决定一轮，对照负责人回答、`templates/adr.md`、[文档元数据](../governance/metadata.md#adr) 与 ADR-0032 决策 10 逐条审本 ADR，结论写进开工记录的“审查”一条；之后经负责人批准合并。只记录负责人决定，按 TS-03 不计入任何任务预算。
- 合入后：`krepi/0.1/V01/T02` 的陈述 PR（批 1）按决策 1–9 改 fdt 契约、规格、陈述、见证、`start_from`、组件文档与 krepi `docs/architecture.md`，定稿新名字；证明 PR 由另一会话补证（开工记录决定 7）；`krepi/0.1/F02/T05` 按修订后的契约与 FDP 的 Code shapes 改 `kernel/src/fdt`，不加板常量；`krepi/0.1/F02/T02` 在 `krepi-pi5` 写 Pi 5 的交接描述值与对照测试；0.2 的 CPU 描述值由届时实例化的任务行承接。
