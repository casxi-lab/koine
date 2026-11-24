---
kind: adr
date: 2026-11-08
status: accepted
projects: [krepi]
relations:
  - {type: supplements, adr: ADR-0019, part: "决策 1"}
---

# ADR-0032：krepi 内核工作区的 crate 划分

- 日期：2026-11-08（America/Los_Angeles）；负责人的决定作于 2026-11-08。
- 编号：0032。main 上最大的编号是 0031（[ADR-0031](0031-kyma-kyto-hardware-line.md)），检查脚本要求编号连续；0032 已与同期会话约定由本 ADR 使用（`krepi/0.1/F01/T02` 的 ADR 取合并时的下一个空号），开 PR 与合并前再查一次。
- 状态：已采纳（经负责人批准后合并）。标“负责人已定”的各条直接来自下列决定 1–7；标“推荐默认”的各条与小点（决策 1、3、4 中注明的小点，决策 6–14、16、17）和标“规则推出”、由决定按规则或先例推出的各条与小点（决策 18，以及决策 1、2、5、6、9、10、11、13、15 中注明的小点），负责人 2026-11-08 在 PR 审阅时整体接受，含决策 5 中 `krepi/0.1/F02/T00` D1 的目的模块由 10 个增为 12 个；KD-65 由负责人同日决定暂时接受现状、靠手工核对（决策 14）。规则以 krepi 交付计划的 [仓库内部布局与拆仓触发](../../plans/krepi.md#仓库内部布局与拆仓触发) 为准；改动的任务行以 [0.1 阶段计划](../../plans/krepi-0.1.md) 为准，逐行登记在 [krepi 旧编号对照](../../plans/krepi-id-migration.md#内核工作区-crate-布局的计划变更2026-11-08)；新登记的发现在 [0.1 状态](../../progress/projects/krepi-0.1.md#发现登记)。
- 后续变更：2026-11-24 [ADR-0065](0065-krepi-portability.md) 按负责人的决定（该 ADR 依据中的第 1 题与题 C）改变决策 3 的读法：ADR-0065 把第二种指令集架构 RISC-V 列为 1.1 之后的具名目标，即决策 3 所说的“某份 ADR 把第二种指令集架构加入目标范围”；“时，才拆成 `kernel/arch/<isa>`”读作由其后第一次版本实例化的计划变更拆，不改正在做的版本，所以 0.1 不动，0.2 实例化的计划变更把 `kernel/arch` 拆成 `kernel/arch/<isa>`，现有内容成为 `kernel/arch/aarch64`；决策 6 中“arch 为 `kernel/arch`”随拆分读作 `kernel/arch/<isa>`，允许的边不变（ADR-0065 决策 7）。复核条件第 2 条的复核由 ADR-0065 作出。原文保留决策历史，正文不改。
- 依据：负责人 2026-11-08 的决定（下文“决定 n”）：
  1. 先调研再选型；调研推荐候选 A：一个可证明核心 crate，不依赖任何 crate，禁止 `unsafe`，除 `#[cfg(test)]` 外不写 `cfg`，每个组件一个模块；arch 放汇编、系统寄存器与 cache/TLB 原语，依赖核心；每块板一个 crate；abi 是叶子。负责人取候选 A；
  2. 取候选 A 的变体 A-r：可证明核心是 `kernel/` 的根包，`kernel/Cargo.toml` 同时有 `[package]` 与 `[workspace]`，源码在 `kernel/src/`，集成测试在 `kernel/tests/`；
  3. 包名 `krepi-kernel`（lib 名 `krepi_kernel`）；
  4. 板放在 `kernel/boards/<板>`（现在 `kernel/boards/qemu-virt`，以后 `kernel/boards/pi5`）；`kernel/arch` 保持一级，不改为 `kernel/arch/aarch64`；只在某份 ADR 把第二种指令集架构加入目标范围时才拆成 `arch/<isa>`；
  5. 核心不依赖 `krepi-abi`；操作号与错误码各有两份，由 xtask 的一致性检查对齐，`krepi/0.1/F04/T00` D2 的核对因此扩到 `krepi-abi`；
  6. GICv2 与 ARM 通用计时器自 `krepi/0.1/F02/T00` 批 2 起放在 `krepi-arch`：驱动代码在 arch，板给出地址、INTID 与所用的计时器（QEMU virt 用虚拟计时器，Pi 5 用物理计时器，后者由 `krepi/0.1/F02/T02` 加入 arch）；控制台留在 qemu-virt 板 crate，到 `krepi/0.1/F02/T02` 再定；arch 的描述由“AArch64 processor primitives”扩为处理器层加各板共用的 ARM 中断控制器与计时器；
  7. 写成 ADR-0032 加计划变更与 krepi 文档；krepi 的布局文档 PR（`docs/architecture.md` 的 Source layout 与 crate 表，`docs/conventions/provable-subset.md` 的 Scope 与 :891 的示例，`docs/conventions/porting.md` 的 crate 根记录规则，`docs/conventions/testing.md` 的测试布局）作为 `krepi/0.1/F02/T04` 的新判据 D5，该任务的预算由“S；1 PR”改为 M、krepi 2 个 PR，文档 PR 先合；不新增任务行，推进队列不变。

  材料在项目组工件目录 `/Volumes/Repository/projects/calculator/artifacts/krepi/crate-layout/`（不入库）：
  - `research.md`（下称调研）：约束 H1–H15、S1–S9、K1–K4，候选 A 的规则 A-R1–A-R8 与第 346 行的变体 A-r，比较与推荐（第 5–7 节），未核实之处（第 8 节）；
  - `candidate-ar/wf-probe.md`（下称探针报告）：在 krepi `e88909c` 的副本上实测 A-r 与 `kernel/boards/`；副本是未提交的工作树 `/Volumes/Repository/projects/calculator/worktrees/krepi/crate-ar-probe`，日志在 `candidate-ar/logs/`，cargo 命令都经 `heavy.sh --short` 运行；
  - `candidate-ar/wf-impact.md`（下称影响审计）与 `candidate-ar/wf-layout.md`（下称布局评估）；布局评估另有自己的小探针，输出在 `candidate-ar/probe/`；
  - `candidate-ar/wf-critique.md`（下称复核）：对上面三份的更正，三者与它不一致处以复核为准。
- 引用写法：K 指 krepi main@`e88909c`，写作 `K:路径:行`；casxi-build 的文件用相对链接，行号指 main@`354a9bb`；“Charon 路径:行”指固定的 Charon 6cc2b5f（K:verification/toolchain.json）的源码，副本在调研工件的 `toolchain/charon-src/`。
- 关系：
  - 补充 [ADR-0019](0019-krepi-layout-tiers-checkpoints.md) 决策 1：三块布局与两条依赖方向之下，定下内核工作区内的 crate 划分。krepi `docs/architecture.md` 中“The crates and modules inside each workspace are described here as they land”（K:docs/architecture.md:554–555）此后只对用户态工作区成立。
  - 取代 `krepi/0.1/F02/T00` [开工记录](../../progress/history/krepi/2026-11-08-f02-t00-start.md) 第 25 行中 GICv2 与虚拟计时器放在 QEMU virt 板 crate 的计划（决策 5）；该记录与 `krepi/0.1/F00/T06` 的开工记录各追加一节“开工后的决定（2026-11-08，ADR-0032）”。两个任务的判据与预算不变；`krepi/0.1/F02/T00` D1 的目的模块数随之扩大（决策 5，TS-06），`krepi/0.1/F00/T06` 的分母不变。
  - 扩大 `krepi/0.1/F04/T00` D2 的一致性核对（决策 4），给 `krepi/0.1/F02/T04` 加 D5 并改预算（决策 15），其余 5 行见决策 15。计划变更只记录负责人决定，按 TS-03 不计入任何任务预算。
  - 不修订 ADR-0019、[ADR-0023](0023-krepi-proof-gate.md) 与 [ADR-0028](0028-kalyx-0.2-instantiation.md)（决策 18）；上列 ADR 的正文不改。
- 基线：casxi-build main@`354a9bb`；krepi main@`e88909c`；kalyx main@`f9ca441`。本 ADR 不改 krepi 与 kalyx。
- 公开性：krepi 是公开仓库。决策 15 的 krepi 文档只写规则本身，不写本 ADR、任务与发现的编号，不写设计来由，不提私有仓库（[krepi 交付计划](../../plans/krepi.md#项目边界)“文档语言与角度”；K:docs/conventions/documentation.md:332–360）。

## 背景

1. **布局没有规则。** 内核工作区有 `abi`、`arch`、`qemu-virt` 三个成员（K:kernel/Cargo.toml:5），布局规则只有“described here as they land”；`krepi/0.1/F02/T00` 的开工记录把首批两个 crate 写作执行者写定。可证明子集 13 个模块的源路径还没定（K:docs/conventions/provable-subset.md:13–15）。
2. **截止点在第 16 位。** `krepi/0.1/F02/T04`（第 16 位）的两份契约要为 Extractability 与 OPEN 行写计划路径；`krepi/0.1/V00/T06`（第 21 位）要定门从哪个包提取；`krepi/0.1/V01/T00`（第 27 位）登记 `start_from` 之后再移动代码就是陈述变化（调研第 1.3 节、K3）。
3. **门要求组合的组件同包。** 提取单位是一个包的 lib；Charon 只透明翻译本 crate；`proves`、`unclosed` 只收本地函数，跨 crate 的项进 `unconstrained`，0.1 的外部声明只能是公理；`krepi/0.1/V06/T01` D1 要求账本函数列入 IPC 目标的 `unclosed`；规则 3、规则 8 的示例让组件入口直接收 `&mut KernelRoot`（调研 H3–H8、K1）。
4. **A-r 的实测。** 探针都在 darwin-arm64 上运行（QEMU 11.1.2），不是 CI；下列实测项经复核与日志核对：
   - 探针报告：根包时，`kernel/` 中的 `cargo build --lib --locked` 只把 `krepi_kernel` 作为 primary 包编译，rustc 收到的源路径相对工作区根，根包的 `src/lib.rs` 就是相对包目录的路径（cargo 1.99.0，`logs/3b-root-softfloat.log`、`3b-root-host.log`）；设了 `default-members` 时 `--lib` 选中所列的全部成员（`logs/3b-default-members-lib.log` 用的是 `stable` 工具链，布局评估的 `probe/out/10-dm-root-lib.log` 在 1.99.0 上结果相同）；
   - 探针报告：现在的镜像构建命令在 `kernel/` 中失败，加 `-p krepi-qemu-virt` 后通过（决策 9）；arch 的汇编从核心取帧偏移可行（决策 12）；
   - 探针报告：根包带依赖、`[features]`、`kernel/build.rs` 且没有 `forbid` 时 manifests 步骤全部放过（`3d-run4-negative.log`）；未更新 53 行过时路径时 `cargo xtask check` 照样通过（`3d-run2.log`，KD-65）；
   - Charon：探针报告没有运行 Charon；布局评估的探针用 CAS 工具目录中的旧版 Charon 0.1.281、宿主三元组运行（`candidate-ar/scripts/charon-probe.sh`），读的是生成的 Lean 注释。1.99.0 工具链没有安装 `aarch64-unknown-none`（探针报告第 2b 节），固定的 Charon 在该三元组上没有实测（决策 8）。

## 决策

### 划分（决定 1–4）

1. **候选 A（负责人已定，决定 1）。** 内核工作区分四类 crate：一个可证明核心、`kernel/arch`、每块板一个 crate、`kernel/abi`。
   - 核心：不依赖任何 crate，`[lints.rust] unsafe_code = "forbid"`，除模块上的 `#[cfg(test)]` 外不写 `cfg`；每个组件一个模块，可证明子集的模块都在核心中。由此（规则推出）：生产、构建、开发依赖都为空；`#![no_std]` 无条件，因为有条件的写法要用 `cfg_attr`；测试模块写 `extern crate std;`（探针中 debug 与 release 的 `cargo test --workspace` 都通过）。
   - arch（`krepi-arch`）：汇编、系统寄存器与 cache/TLB 原语，以及核心之外的适配层（开 MMU 与活表写入、per-CPU 记录与 IRQ 屏蔽、SVC 取内核根后调用核心的分派等），依赖核心。适配层放 arch、不另建 `kernel/glue`（推荐默认，调研第 7 节决定二之后的附带决定）。
   - 板 crate：连线、平台值与那块板唯一的镜像；abi（`krepi-abi`）是叶子，只放 EL0 ABI 的数据。
   - fdt 留在核心，以后是否拆出按决策 10 的 A-R7 判定（推荐默认，同上）。
   - 理由见调研第 2.3、6 节：现行门下 crate 边界在提取中是强制切断（H4、H5）；0.1 的组合定理与 0.3 的整机组合都要求相关组件同包（H6、H7、K1）；规则 3、规则 8 示例的入口写法只有组件与 `KernelRoot` 同 crate 时才写得出（H8）。
2. **核心是 `kernel/` 的根包（负责人已定，决定 2、3）。** `kernel/Cargo.toml` 同时有 `[package]` 与 `[workspace]`；包名 `krepi-kernel`，lib 名 `krepi_kernel`；源码 `kernel/src/`，集成测试 `kernel/tests/`。
   - 由 `krepi/0.1/F02/T01` 的第一个 PR 加入，它交付第一批可证明代码；此前 `kernel/` 是虚拟工作区（规则推出）。
   - 根包时 rustc 收到的源路径相对包目录，与资格夹具同形（实测，背景第 4 条）；固定的 Charon 报告的源路径同形是推断（决策 8）。夹具出自自成工作区的资格 crate（K:verification/qualification/Cargo.toml:13），K:xtask/src/formal/extract.rs:172–177 “relative to the package” 的注释对根包成立，对成员包不成立（布局评估第 1 节，旧版 Charon 实测）。
3. **板与 arch 的目录（负责人已定，决定 4）。**
   - 板：`kernel/boards/<板>`。crate 名 `krepi-<板>`（推荐默认，决策 16）。现有 `kernel/boards/qemu-virt`（`krepi-qemu-virt`，由 `kernel/qemu-virt` 移来，决策 14）；`krepi/0.1/F02/T02` 新建 `kernel/boards/pi5`（`krepi-pi5`）。板目录下不分厂商（推荐默认）。
   - arch：保持 `kernel/arch`。目标范围只有 AArch64（[krepi 交付计划](../../plans/krepi.md) 首段；布局评估第 3 节检索 0 命中）；某份 ADR 把第二种指令集架构加入目标范围时，才拆成 `kernel/arch/<isa>`。
   - `members` 逐项写出（`["abi", "arch", "boards/qemu-virt"]`，以后加 `"boards/pi5"`），不用 `boards/*` 通配（推荐默认）。

### ABI 与板共用的硬件（决定 5、6）

4. **核心不依赖 `krepi-abi`（负责人已定，决定 5）。**
   - 操作号与错误码有两份：核心的分派表一份，`krepi-abi` 为 EL0 一份。xtask 的一致性检查使 v1 清单、核心的分派表与 `krepi-abi` 三者一致，`krepi/0.1/F04/T00` D2 由“清单与分派表”扩为三者。
   - 核心保持零依赖，资格范围不变（调研 H12）；反过来让 `krepi-abi` 依赖核心，EL0 能看到的 ABI 面会随核心的 `pub` 面变化（调研第 7 节决定二的选项 4）。
   - 板 crate 也不依赖 `krepi-abi`，`krepi/0.1/F04/T00` 开工时复议（推荐默认）。
5. **GICv2、通用计时器与控制台（负责人已定，决定 6）。**
   - GICv2 与 ARM 通用计时器自 `krepi/0.1/F02/T00` 批 2 起在 `krepi-arch`：驱动代码在 arch，板 crate 给出地址、INTID 与所用的计时器。QEMU virt 用虚拟计时器（legacy `src/board/qemu/irq.rs:1–2`，INTID 27）；Pi 5 用物理计时器（`krepi/0.1/F02/T02` D1 的 INTID30），由 `krepi/0.1/F02/T02` 加入 arch。legacy 中 Pi 5 的 GIC-400 与物理计时器（KD-51 第 (2) 项的 `gic.rs`、`gic/`、`physical_timer.rs`）因此也落在 arch（规则推出）。
   - `krepi/0.1/F02/T00` D1 的分母因此扩大（规则推出）：附录 A 第 10 项（legacy `src/board/qemu/irq.rs`）中 GICv2 与虚拟计时器的驱动改入 arch，板级 `irq` 只留连线。该项的目的模块由 1 个变为 3 个：arch 中新建的 `gic`（GICv2）与 `timer`（通用计时器，`krepi/0.1/F02/T02` 在其中加物理计时器）两个模块，加板级 `irq`；两个模块名在现有内核 crate 与移植记录中都没有用过（K:docs/porting/）。D1 的目的模块与移植记录由 10 个增为 12 个，第 10 项的 legacy 路径写入它的每个目的模块记录的 `paths`。这是 TS-06 的分母扩大，由决定 6 批准，登记在旧编号对照；附录 A 的 12 项 1,142 行不变。
   - 控制台留在 `krepi-qemu-virt`，由 `krepi/0.1/F02/T02` 决定去向：两块板共用时移入 arch（规则推出，依据决策 11 的“两块板共用的代码放 arch”），移植记录名不变（记录按 `src/` 之下的模块路径命名，K:docs/conventions/porting.md:58–62）；不共用时 Pi 5 的控制台模块取与其他内核 crate 不同的名字（决策 11）。
   - arch 的描述由“AArch64 processor primitives”（K:docs/architecture.md:572；K:kernel/arch/Cargo.toml:4）扩为处理器层，加各板共用的 ARM 中断控制器与计时器。

### 机械检查与门（推荐默认）

6. **依赖边。**
   - 由 `cargo metadata` 按目录核对：核心为 `kernel/` 本身，abi 为 `kernel/abi`，arch 为 `kernel/arch`，板为 `kernel/boards/` 下的一级目录。覆盖每一种依赖（normal、build、dev）与每个 target；按解析后的目录逐一相等比较，不用前缀，因为每个内核 crate 都在 `kernel/` 之内（K:xtask/src/repo.rs:186–187）；位于其他目录的 crate 是问题。
   - 允许的边：`krepi-kernel` → 无；`krepi-abi` → 无；`krepi-arch` → `krepi-kernel`；板 → `krepi-arch`、`krepi-kernel`。板之间不互相依赖，没有 crate 依赖板，板不依赖 `krepi-abi`。这也补上 abi 依赖其他内核 crate 时现行检查不报的漏洞（调研 H2）。
   - 每种非法边 1 个负例。检查写在 K:xtask/src/manifests.rs 的 `check_kernel_metadata`（:359），manifests 步骤（:348）与门（K:xtask/src/formal/run.rs:622）都调用它；kalyx 不照抄这个文件（[照抄清单](../../progress/data/kalyx-0.2/v00-t00-copy-list.tsv) 第 193 行）。由 `krepi/0.1/F02/T01` 的第一个 PR 交付。manifests 步骤是 `krepi/0.1/F00/T01` D4 交付的清单核对，门只是复用它，所以按 TS-13 读作仓库检查，不是 F 任务修证明工具（规则推出）。
7. **根清单的形状。**
   - 允许的表与键：`package` 只有 `name`、`version`、`edition`、`license`、`publish`、`description`、`rust-version`；`workspace` 只有 `resolver`、`members`、`package`；`lints` 只有 `rust`；`profile` 只有 `release`；`lib` 只有 `path`，或没有 `lib`。
   - 拒绝下列 12 类写法：(1) 各种依赖表（含按目标的依赖表与 `[workspace.dependencies]`）；(2) `target`；(3) `features`；(4) `patch`；(5) `replace`；(6) `bin`；(7) `example`；(8) `bench`；(9) `package.metadata`；(10) `workspace.default-members`；(11) `profile.dev`；(12) `kernel/build.rs`。根包的 target 种类只能是 `lib` 与 `test`，从 `cargo metadata` 读取，所以 Cargo 自动发现的 `kernel/build.rs`、`src/main.rs`、`src/bin/`、`examples/` 与 `benches/` 都会被查出，分别计入第 12、6、6、7、8 类。
   - 必备两项：`lints.rust.unsafe_code = "forbid"`；根包 lib 的 crate 属性中有无条件的 `#![no_std]`（形状函数读这些属性，`#![cfg_attr(…, no_std)]` 不算）。
   - 12 类被拒写法与两项必备各 1 个负例，共 14 个；`krepi/0.1/V00/T06` 的开工记录照录这一清单，另加类别是计划变更。
   - 资格 crate 的允许表（K:xtask/src/formal/extract.rs:90–98）拒绝 `[profile]`、只允许空的 `[workspace]`，不能照用。`package.metadata` 中的 `charon` 表会被 Charon 读取（Charon `charon/src/bin/charon/toml_config.rs:62–68`）；Charon 按 dev profile 构建（KD-64），`profile.dev` 会改变提取所见而不改变镜像。
   - 形状函数写在 `manifests.rs`，在 `check_kernel_metadata` 中调用，所以门（K:xtask/src/formal/run.rs:622）与 manifests 步骤（K:xtask/src/manifests.rs:348）都执行它；`kernel/Cargo.toml` 没有 `[package]` 时通过，有 `[package]` 时包名须为 `krepi-kernel` 并符合本决策。由 `krepi/0.1/V00/T06` 交付；`krepi/0.1/F02/T01` 第一个 PR 的根清单须通过它，不另接线。
8. **提取。**
   - 不设 `default-members`；门不传 `-p krepi-kernel`，Charon 的参数除提取三元组外与资格夹具所用的相同（K:xtask/src/formal/extract.rs:335–343，夹具说明 :449–452）：资格 crate 不传 `--target`，内核目标阶段要另传提取三元组（K:verification/extraction.toml:6–9、:20–22、:32–33）。提取包就是 `Layout.kernel` 本身，不加 `[kernel] package` 键，`Kernel` 结构（:42–50）与 `verification/extraction.toml` 的形状不变。
   - `krepi/0.1/F02/T01` 加 `[package]` 之前 `kernel/` 是虚拟工作区：`--lib` 选中全部成员（布局评估的 `probe/out/22-a-root-lib.log`），Charon 翻译每个 primary 包（Charon `charon/src/bin/charon-driver/driver.rs:171–176`、:192），即 arch 与板的代码。`krepi/0.1/V00/T06`（第 21 位，在 `krepi/0.1/F02/T01` 的第 28 位之前）因此在 K:xtask/src/formal/run.rs 的 `check_kernel`（:568–626）中，本次运行要提取内核目标（`verification/targets.json` 登记的目标）而 `kernel/Cargo.toml` 没有 `[package] name = "krepi-kernel"` 时拒绝内核提取；不提取内核目标的运行（校准目标、资格用例、注册表为空）不受影响。根包不符合决策 7 时由形状检查拒绝。
   - 固定的 Charon 在 `aarch64-unknown-none` 上对根包报告的源路径没有实测：布局评估的探针用旧版 Charon、宿主三元组，读的是 Lean 注释，不是门读取的 `translation.json`（复核第 1 节第 6 条）。固定版本只去掉驱动的工作目录（Charon `charon/src/bin/charon-driver/translate/translate_meta.rs:90–93`），结果大概可以沿用（推断）。`krepi/0.1/V00/T06` 实测 1 次。
9. **作用于内核工作区的 cargo 命令。**
   - 选择包的 cargo 命令（`build`、`check`、`test`、`clippy`、`run`、`doc`）作用于内核工作区时，即在 `kernel/` 中运行或带 `--manifest-path kernel/Cargo.toml` 时，写 `-p <包>` 或 `--workspace`：镜像构建写 `-p krepi-<板>`，例子写 `-p krepi-qemu-virt --example …`。`cargo fmt` 没有 `--workspace`，写 `--all`（现行步骤即如此，K:xtask/src/check.rs:318）。门的 Charon 调用按决策 8 不带 `-p`，是唯一的例外。
   - 有了根包之后，不带 `-p` 的命令只作用于核心。仓库现在的镜像构建命令（K:tools/src/qemu_boot.rs:406–421，在 `kernel/` 中运行，:432）以 101 退出，报 “no bin target named `krepi-qemu-virt` in default-run packages”；加 `-p krepi-qemu-virt` 后通过，`cargo xtask qemu-boot` 三次启动 PASS（`logs/3c-image-kernel-cwd.err`、`3c-image-kernel-cwd-p.err`，`qemu-boot-run2/summary.json`）。仓库根带 `--manifest-path kernel/Cargo.toml` 的形式同样选中根包（推断，未实测；K:docs/architecture.md:566 写了这两种形式）。只用 `--lib --bins` 的内核目标 Clippy 不加 `--workspace` 时只 lint 核心，核心没有目标专用模块，缺口不报错（推断）。xtask 现有的 test 与 clippy 步骤已带 `--workspace`（K:xtask/src/check.rs:298、:307、:325）。
   - 核对方式按命令分（规则推出）：
     - `cargo xtask check` 的命令步骤：都以 `--manifest-path` 指定清单（K:xtask/src/check.rs:268–281），由 check 自身的单元测试 `command_steps_cover_their_workspaces`（:837–884，与 `manifests_of` :823–835 同在 `#[cfg(test)] mod tests`，:664）核对。加 `[package]` 的 `krepi/0.1/F02/T01` 第一个 PR 把这条规则写成判断函数加进该测试，另加 1 个违例命令的测试用例；它只覆盖 check 自己的命令步骤。
     - 默认镜像的构建命令：由 K:tools/src/qemu_boot/tests.rs:297–315 对期望命令的断言核对；`krepi/0.1/F02/T00` 批 2 在命令与断言中加 `-p krepi-qemu-virt`。
     - CI、文档与其他 xtask 命令中的 cargo 命令：由审查核对。已开工的 `krepi/0.1/F00/T06` 批 2（重写 `check.yml`、内核目标 Clippy、`suites.toml` 的镜像来源与 `cargo xtask image`）与 `krepi/0.1/F02/T00` 现在就照此写。

### 核心内的规则与落点（推荐默认）

10. **沿用调研的 A-R3–A-R8**，路径改名：`kernel/kern/src` → `kernel/src`，`kernel/kern/tests` → `kernel/tests`，`krepi-kern` → `krepi-kernel`。
    - A-R3 可见性：核心内默认 `pub(crate)`；`pub` 只给 arch 与板要调用的入口和值类型，由各落码任务的审查核对它等于各契约入口表的并集，这条规则由 `krepi/0.1/F02/T04` D5 写进 krepi `docs/architecture.md`；句柄的构造器留在定义模块（规则 6）；核心不为硬件动作定义回调，返回写入计划，由 arch 执行。
    - A-R4 模块顺序：写进 krepi `docs/architecture.md`（`krepi/0.1/F02/T04` D5 以 Scope 表的 13 个角色加内核根为单位写出），先由审查核对。审查中出现第一次越界时，该任务登记一条发现（TS-08），由负责人指派加机械的 `use crate::` 边检查的任务；检查与 A-R5 同样写在 `manifests.rs`（决策 17）。
    - A-R5：`kernel/src/` 下每个 `.rs` 都由某份契约的 `paths` 列出（每个组件一行目录，另加 `kernel/src/lib.rs`，由哪份契约列出在 `krepi/0.1/F02/T01` 写定）；清点只作为测试到达的文件（如 A-R8 的测试模块文件）与 `kernel/tests/` 除外，筛选同 `subset::check`（K:xtask/src/subset.rs:119–128）。有未列出的 `.rs` 即失败，1 个负例。判断写在 `xtask/src/manifests.rs`，由 manifests 步骤调用 `subset::listed`（K:xtask/src/subset.rs:23–48），不改 `subset.rs`（决策 17）。契约在代码入库前没有 `paths` 块（K:docs/conventions/documentation.md:254–256），所以由 `krepi/0.1/F02/T01` 的第一个 PR 交付并自那时生效；按 TS-13 的读法同决策 6（规则推出）。
    - A-R6：内核目标都从根包提取，`start_from` 与 `opaque` 写 `crate::…`；组件之间的切断一律写成显式 `--opaque`，按 G-29 写理由（ADR-0023 第 162 行）。
    - A-R7 拆出核心的条件，三条同时满足：(a) 除以该模块自身为提取对象的目标外，没有已登记的目标到达它；(b) 它与核心其余部分只传值，不碰 `KernelRoot` 与句柄内部；(c) 有实测理由，或出现必须单独使用它的核心之外的消费者。实测阈值暂定为 `krepi-kernel` 单次 Charon 运行墙钟的中位数约 6 s（每次测量取 3 次运行的中位数；31 次约 186 s，约占每目标预算 1,800 s 的 10%；阈值是推断），由 `krepi/0.1/V00/T07` D6 测量；该任务开工时核心还不存在的（按推进队列通常如此），由 `krepi/0.1/F02/T01` D6 测量。超过阈值时登记发现，交负责人按复核条件第 1 条决定。拆出的 crate 是 `kernel/` 的成员，带回提取包的键与成员包源路径的问题（决策 2），所以拆分另写 ADR，并在相关目标的正式登记（首个为 `krepi/0.1/V01/T01`）之前完成。
    - A-R8：`kernel/tests/` 只看得到 `pub` 项；跨模块测试与差分随机测试的主机接口放在 `kernel/src/` 内的 `#[cfg(test)]` 模块（例如 `lib.rs` 中的 `#[cfg(test)] mod drt;`），它在清点中是测试代码（K:docs/formal-verification.md:2081–2085）；不建带 lib 的测试 crate（调研 H13）；各内核 crate 的顶层模块名互不相同，例如核心有 `context`，arch 的保存与恢复模块叫 `switch`。核心不依赖任何 crate（含开发依赖），所以差分随机测试的 JSON 读写在 xtask 一侧，核心的测试模块与 xtask 跨进程交换只用 `std` 即可读写的逐行格式，只提供逐操作的接口（规则推出，K:CONTRIBUTING.md:82–88、:92–95）。
11. **移植记录与模块名。** 核心的 crate 根记录是 `docs/porting/kernel.md`，同时覆盖 `kernel/Cargo.toml` 与 `kernel/Cargo.lock`；板的 crate 根记录取路径的最后一段（`qemu-virt.md` 名字不变）；包括核心在内，各内核 crate 的模块名互不相同，不设名为 `kernel` 的模块（规则在 K:docs/conventions/porting.md:71–76；义务条目也不能恰为 `kernel`，K:xtask/src/formal/inventory.rs:302）。两块板共用的代码放 arch；两块板中角色相同而不共用的模块（连线、派发、故障记录、控制台等），后加的板 crate 取与其他内核 crate 不同的模块名（规则推出）。不设内核驱动层；`boards/` 下不放共用的 crate。
12. **异常帧。** `krepi/0.1/F02/T00` 的当前 EL 报告帧留在 arch；EL0 的保存上下文 `context::Frame` 由 `krepi/0.1/F03/T05`、`krepi/0.1/F03/T06` 定义在核心；两者要合成一个类型时，先把它移进核心。arch 的汇编用 `core::mem::offset_of!(krepi_kernel::context::Frame, …)` 取偏移：探针在 release 的 arch rlib 中得到 `ldr x8, [x0, #0xf8]` 与 `ldr x8, [x0, #0x100]`（`logs/3c-objdump-arch-rlib.txt:53`、`:63`）。
13. **KD-51、KD-52 的落点。** legacy `src/board/cached.rs` → `arch::mmu`；`src/arch/aarch64/local.rs` 与 `transaction.rs` → `arch::percpu`；`src/board/qemu/memory.rs` → 核心加板级连线；`src/board/uncached.rs` → `arch::mmu`（同 `cached.rs`）；KD-51 第 (2) 项的 `src/arch/aarch64/boot_el1.S` 与 `src/board/physical_irq.rs` 由 `krepi/0.1/F02/T02` 的开工记录按决策 5、11 分类（GIC-400 与物理计时器的落点见决策 5）。KD-52 中区域外的 `src/cpu_local.rs` 不在此列，由 KD-52 的接收任务在开工记录中分类。两条登记与建议归属不改，接收任务的开工记录按这些落点列搬运清单（规则推出）。

### 落地

14. **移动板 crate（推荐默认）。**
    - `kernel/qemu-virt` → `kernel/boards/qemu-virt` 是 `krepi/0.1/F02/T00` 批 2 的第一个提交，只做移动：`git mv` 12 个文件；`members` 与板清单中 arch 的路径；批 2 基点上 `git grep -n 'kernel/qemu-virt'` 列出的路径文字。在 `e88909c` 上这是 10 个文件 53 行：8 个文件 45 行手改为 `kernel/boards/qemu-virt`；`verification/open.json` 的 5 行由 `cargo xtask formal check --write` 重新生成；控制台测试夹具中的 3 个位置字符串（K:kernel/qemu-virt/src/console/tests.rs:220、:239、:258）改为镜像实际嵌入的 `boards/qemu-virt/src/main.rs`。移动提交上同一命令为 0 行，命令与结果写入批记录。
    - `cargo xtask formal check` 与 `cargo xtask qemu-boot` 在本机经 `heavy.sh` 运行：docs 步骤与 CI 都查不出过时路径（KD-65）。
    - 不另开 PR：被改的路径文字都由 `krepi/0.1/F02/T00` 批 1（krepi #22）写入，它的任务行不写路径，判据不变；批 2 的批记录写明附录 A 中目的路径的变化，目的模块数的扩大见决策 5。镜像字节随嵌入的位置字符串改变：探针树的镜像为 98,848 字节，批 1 的为 98,800 字节，探针树另含探针专用代码，移动本身的差值没有单独测量；不跨提交钉摘要。
15. **写入方式（负责人已定，决定 7）。**
    - krepi 的布局文档 PR 是 `krepi/0.1/F02/T04` 的 D5，先于该任务的契约 PR 合入；预算由“S；1 PR”改为“M；krepi ≤2 个 PR（布局文档 PR 先合）”，“≤2”是上限写法，同其他 M 行（规则推出）。不新增任务行，推进队列不变。
    - 与同期改 krepi `docs/architecture.md` 的 `krepi/0.1/F02/T00` 批 2（crate 表中 arch 与 qemu-virt 两行）与 `krepi/0.1/F01/T02` D5，以及改 `docs/conventions/testing.md` 的 `krepi/0.1/F00/T06` 批 2，按“后合并的一方把当时的 main 合入分支后重跑检查”处理（[开工记录](../../progress/history/krepi/2026-11-08-f02-t00-start.md) 第 42 行；规则推出）。
    - 同一计划变更把决策 2–11 落到未开工的任务行（规则推出）：`krepi/0.1/V00/T06` D1（决策 7、8 的门一侧）；`krepi/0.1/V00/T07` D6（Charon 的测量）；`krepi/0.1/F02/T01` D1、D6（落点，决策 6 的依赖边，决策 7 的形状，决策 9 的命令核对测试，A-R5，A-R7 的测量）；`krepi/0.1/F02/T02` 的交付物与 D1（Pi 5 板 crate、物理计时器、同名模块的去向与命名）；`krepi/0.1/F04/T00` D2（决策 4）；`krepi/0.1/V02/T02` D6（A-R8）。进行中的 `krepi/0.1/F00/T06`、`krepi/0.1/F02/T00`、`krepi/0.1/F01/T02` 的任务行不改。
16. **名称（推荐默认；`krepi-kernel` 由决定 3 定下）。** `krepi-kernel`、`krepi-arch`、`krepi-abi`、`krepi-qemu-virt`、`krepi-pi5` 在 crates.io 上都未注册（布局评估第 2 节的只读查询）；内核 crate 都是 `publish = false`（K:kernel/Cargo.toml:10），不占名。
17. **kalyx（推荐默认）。** [ADR-0028](0028-kalyx-0.2-instantiation.md#复核条件) 复核条件第 1 条不触发，条件是 krepi 专属的检查只放在 kalyx 不照抄的 `manifests.rs`（[照抄清单](../../progress/data/kalyx-0.2/v00-t00-copy-list.tsv) 第 193 行），或放在 kalyx 改写清单已列的区域内：
    - 依赖边与根清单的形状（决策 6、7）、A-R5 与以后的 A-R4 检查（决策 10）写在 `manifests.rs`；不改照抄并改写的 `subset.rs`（照抄清单第 197 行）。
    - 虚拟工作区时拒绝内核提取（决策 8）写在 `run.rs`（照抄清单第 188 行）的 `check_kernel` 中；kalyx 的改写 R04（[改写清单](../../progress/data/kalyx-0.2/v00-t00-rewrites.tsv) 第 6 行）把 `check_kernel` 整段改为根包核对，三方合并的冲突落在已列的位置。本 ADR 的检查不改 `extract.rs`（照抄清单第 119 行）；内核目标阶段本身是 `krepi/0.1/V00/T06` 原有的工作，不因本 ADR 而变。
    - 命令核对的测试扩展（决策 9）写在 `check.rs` 的测试中；`check.rs` 由改写 R21（改写清单第 23 行）合并。
    - `Layout` 的形状与门的模块划分不变（推断）。复核条件第 2 条也不触发：依赖边与形状检查经 `check_kernel_metadata` 改变 krepi main 上门的判定，但 kalyx 的门不调用它（R04 取代 `check_kernel`），kalyx 的副本没有对应的旧语义。kalyx 的改写 R10（`[kernel]` 段改名为 `[package]`，改写清单第 12 行）照旧适用。
18. **不修订的 ADR（规则推出）。** ADR-0019：A-r 满足决策 1 的“两个工作区的根目录互不包含，也都不是仓库根”，`kernel/` 是工作区根兼核心包的目录，不是仓库根；ADR-0023：前提只连接同包目标的读法（调研 H7）不变；ADR-0028：见决策 17。

## 不采纳的方案

- **候选 A 的原形：核心作成员 `kernel/kern`（`krepi-kern`）。** 要在 `[kernel]` 加 `package` 键（`Kernel` 是 `deny_unknown_fields`，K:xtask/src/formal/extract.rs:44–46）；成员包报告的源路径相对工作区根（`kern/src/lib.rs`，布局评估用旧版 Charon 实测，固定版本为推断），与 K:xtask/src/formal/extract.rs:172–177 的注释不符；`Kernel` 结构的改动是 kalyx 下次同步的一个合并点。它的好处是工作区与包分开，`kernel/` 中不带 `-p` 的命令照旧作用于全部成员。
- **候选 B（每个组件一个 crate）与候选 C（每个域一个 crate）。** 要先修订 ADR-0023（G-19 与资格范围），改写规则 3、规则 8 示例与 smp.md，`krepi/0.1/V00/T06`、`krepi/0.1/V00/T11` 改设计，`krepi/0.1/V06/T01` D1 改读；收益多在 0.2 以后（调研第 4.2、4.3、6 节）。
- **`default-members`。** `--lib` 会选中所列的全部成员，Charon 翻译它们（背景第 4 条）。
- **门传 `-p krepi-kernel`。** Charon 的参数在提取三元组之外也与资格夹具所用的不同（决策 8）。
- **现在改为 `kernel/arch/aarch64`。** 0.1–0.5 没有第二种指令集架构，没有收益；要把移植记录 `arch.md` 改名为 `aarch64.md` 并改 36 行路径（布局评估第 3 节）。
- **板平铺（`kernel/pi5`）。** 依赖边规则要按名字列出板；`kernel/` 顶层还有核心的 `src/` 与 `tests/`，成员不易分辨。
- **单独的共用平台 crate。** arch 可以只留 CPU 部分，但为两三个小模块多一层。
- **移植记录现在加板名前缀。** 要改名 `uart.md`、`console.md`；共用代码进 arch、不共用的同角色模块另取名之后，模块名唯一已够用（决策 11）。

## 未改变的事项

- ADR-0019 的三块布局与两条依赖方向；提取输入仍是内核工作区目录树下的全部已跟踪文件。
- 门的 `Layout` 形状与模块划分、`verification/targets.json` 的字段、`[kernel]` 段的三项与资格范围。
- 任务编号、推进队列的位次、检查点与验收依赖；`krepi/0.1/F02/T04` 之外各行的判据条数；进行中的 `krepi/0.1/F00/T06`、`krepi/0.1/F02/T00`、`krepi/0.1/F01/T02` 的任务行；`krepi/0.1/F02/T00` 附录 A 的 12 项 1,142 行，其目的模块数的扩大见决策 5。
- 发现登记中已有的各条（含 KD-51、KD-52）。
- 用户态工作区的布局仍在首批代码入库时确定。

## 后果与取舍

代价：

- `kernel/` 既是工作区又是核心包，不带 `-p` 的命令只作用于核心，要靠决策 9 的规则：check 的命令步骤自 `krepi/0.1/F02/T01` 起、默认镜像的构建命令自 `krepi/0.1/F02/T00` 批 2 起由测试核对，CI、文档与其他命令只靠审查。
- 核心内部的模块边界没有 Cargo 强制，先靠写下的顺序与审查（A-R4）。每次提取编译整个核心：按 CAS 单 crate 的数据线性外推，0.1 规模单次 1.3–2 s，每目标 31 次约占预算的 2–3%（推断，调研第 4.1 节）；核心中任何一处在 Charon 的工具链下编译不过，全部内核目标都受阻。
- arch 的含义变宽；操作号与错误码有两份；`krepi/0.1/F02/T00` D1 的目的模块由 10 个增为 12 个；`krepi/0.1/F02/T04` 多 1 个 PR，PR 预算上限合计由 290 加到 291。
- 门的 `check_kernel`、manifests 步骤与 check 的单元测试多五项检查（决策 6 的依赖边、决策 7 的形状、决策 8 的拒绝提取、决策 9 的命令核对与 A-R5），各带负例，落在 `krepi/0.1/V00/T06` 与 `krepi/0.1/F02/T01` 的第一个 PR。

收益：

- 组合不被 crate 边界挡住，规则 3、规则 8 示例、premises 与 `krepi/0.1/V06/T01` D1 照现行文字可用。
- 门不加配置键；根包时 rustc 收到的源路径与资格夹具同形（实测），固定 Charon 报告的同形是推断（决策 8）；在决策 17 的放置条件下 kalyx 不多合并点（推断）。
- 纯核心由编译器与检查机械保证（`forbid(unsafe_code)`、无条件 `no_std`、A-R5 的覆盖检查与子集检查），对应 ADR-0019 纯核心的三个条件；提取时不编译汇编与 MMIO。
- 规则在 `krepi/0.1/F02/T04` 开工前定下，第 28 位之后的落码任务按同一规则写；板 crate 在 Pi 5 加入之前移动一次，此后每批只加行。

## 复核条件

- A-R7 的拆分条件成立时，包括 `krepi-kernel` 单次 Charon 墙钟的中位数超过约 6 s 的阈值：在下一个目标正式登记之前复核（首个为 `krepi/0.1/V01/T01`）。
- 某份 ADR 把第二种指令集架构加入目标范围时（`kernel/arch/<isa>`）。
- `krepi/0.1/V00/T06` 对固定 Charon 的实测表明，根包报告的源路径不是相对包目录的路径时。
- Charon 或门有了经资格覆盖的跨包透明提取，且 `krepi/0.1/V00/T11` 支持跨包前提时；或出现必须单独复用某个核心模块的核心之外的消费者时。
- `krepi/0.1/F04/T00` 开工时：板 crate 能否依赖 `krepi-abi`。

复核结论写入新的 ADR，不追改本 ADR。

## 执行与证据

本 ADR 随 casxi-build 的一次计划变更落地，改动的任务行与文字见 [krepi 旧编号对照](../../plans/krepi-id-migration.md#内核工作区-crate-布局的计划变更2026-11-08)，新登记的发现为 KD-64（Charon 按 dev profile 构建）与 KD-65（过时的 crate 路径不被检查发现）。本 ADR 合入时不开工任何任务，不改 krepi，不授予任何 PASS。板 crate 的移动由 `krepi/0.1/F02/T00` 批 2 做，规则由 `krepi/0.1/F02/T04` D5 写进 krepi，形状检查与拒绝提取由 `krepi/0.1/V00/T06` 交付，核心由 `krepi/0.1/F02/T01` 的第一个 PR 加入。
