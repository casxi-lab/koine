# krepi 0.1 阶段里程碑

本页定义 krepi 0.1 阶段（0.1.x 版本）的全部里程碑与任务。功能里程碑编号为 `krepi/0.1/F00` 起，形式化验证里程碑为 `krepi/0.1/V00` 起，任务写作 `krepi/0.1/F00/T00`。编号规则、任务行规则、护栏与共同验收要求见 [krepi 交付计划](krepi.md)，当前状态只读 [0.1 阶段状态](../progress/projects/krepi-0.1.md)，后续阶段的范围见 [目标全集](krepi-target-scope.md)，承接的旧任务见 [旧编号对照](krepi-id-migration.md)。

## 阶段目标

0.1 在新仓库 `casxi-lab/krepi` 中建立地基、常驻系统与首个应用，对应跨项目阶段 R01 的收尾与 R03。阶段内先建工程基座（仓库、固定工具链、CI、QEMU 运行器、Pi 5 HIL、收据规则）和架构决策，再从 `legacy/2026-11-03` 搬运启动与平台代码，按新的对象存储与事务模型重写内核对象核心，交付常驻 root、ABI v1、原生 SDK 与 Job 服务，最后取得 R03 的 System 侧收据。证明工程与首批证明目标同步建立。

0.1 只在单核上执行，内核数据结构按多核设计。线程、futex、COW 与共享 VM、SMP、设备授权、存储栈、电源管理与 POSIX 的实现不在本阶段，见目标全集 0.2–0.5；其中存储、电源、POSIX 与连接方式的架构决策在 `krepi/0.1/F01` 做出。

## 阶段门

阶段门只核对已有收据，不另行运行。下列四项都满足时 0.1 关闭：

1. **R03 System 侧收据在发布 profile 镜像上取得**：`krepi/0.1/F06/T01` D2 的主机、QEMU、Pi 5 三份收据逐字节一致；三份收据所记的镜像摘要与通过 `krepi/0.1/F04/T04` D1 ELF 检查的默认镜像一致；`krepi/0.1/F05/T01` D3 的 HIL 收据显示 Pi 5 冷启动不读串口进入常驻 root。
2. **main 上 CI 与 required 证明门为绿**：阶段关闭提交上，三个仓库的 CI 检查（`krepi/0.1/F00/T02`）通过，krepi 的形式化门（`krepi/0.1/V00/T05`）结论为 VERIFIED。
3. **Pi 5 夜间 HIL 回归为绿**：HIL 回归清单（`krepi/0.1/F00/T04` D5）含 `krepi/0.1/F02/T02`、`krepi/0.1/F02/T03`、`krepi/0.1/F05/T01`、`krepi/0.1/F06/T01` 的负载，阶段关闭前最近一次夜间运行 PASS。
4. **首个声明 profile 与可信基清单入库**：`krepi/0.1/V00/T04` COMPLETE。

## 功能里程碑

| ID | 成果 | 关闭条件 |
| --- | --- | --- |
| krepi/0.1/F00 | 仓库与工程基座 | 三个仓库初始化；固定工具链与 `cargo xtask check`；三仓 CI 与分支保护；QEMU 运行器与收据库；Pi 5 HIL 与版本登记表；已知失败台账与收据规则；关闭的需求见本节 |
| krepi/0.1/F01 | 架构与安全基线（决策） | 威胁模型与完整性策略、对象/ABI/VM 模型、进程模型与 POSIX 基线、存储与设备信任模型、GUI 与连接方式、电源管理、SMP 规则与可证明 Rust 子集的 ADR 都已记录，目标全集同步更新 |
| krepi/0.1/F02 | 启动与平台搬运（QEMU virt 与 Pi 5） | aarch64 原语、QEMU 启动、FDT 与页表、Pi 5 启动与板级诊断、PCIe/RP1 交接基线在 krepi 镜像上重新取得，附移植记录 |
| krepi/0.1/F03 | 内核对象核心（新存储与事务模型，按多核设计） | 启动时配置容量的对象表、写集事务、capability 表与撤权、IPC 与预算转借、通知与 wait set、预算调度交付，legacy 主机测试作为测试向量 |
| krepi/0.1/F04 | 常驻 root 与 ABI v1 | 统一 SVC 分派与 v1 操作号清单、常驻 root 与四服务、EL0 创建授权、单线程 VM 对象、发布 profile 与栈界交付 |
| krepi/0.1/F05 | 原生 SDK 与静态运行时 | 可重建的 SDK 包，Rust std、C、C++ 切片程序经常驻 root 在 QEMU 与 Pi 5 运行 |
| krepi/0.1/F06 | 作业服务与 R03 | Job 服务 v0；串口 CAS 程序经 Job 服务在主机、QEMU、Pi 5 逐字节一致，预算、取消、强杀与回收可测 |

## 形式化验证里程碑

证明主线以 Lean 4 为证明环境，用 Charon 提取 krepi 的生产 Rust 源码、Aeneas 生成 Lean 定义，再证明生成定义满足由组件需求与契约独立写出的规格。组织方式参照 casxi-cas，见 [形式化验证的组织](krepi.md#形式化验证的组织)。

| ID | 成果 | 关闭条件 |
| --- | --- | --- |
| krepi/0.1/V00 | 证明工程与首批目标 | `verification/` 布局与工具、对象核心、capability/IPC/等待、SVC 分派与装载校验三组证明目标，首个声明 profile 与可信基声明，required 证明门进入 CI 与合并门纪律 |

## 组织原则

- **基座与决策先行**：CI、固定工具链、QEMU 运行器、HIL 与收据规则排在实现任务之前；VM 模型、ABI 政策、可证明子集等跨多层的决定在实现它们的机制之前做出。
- **搬运带记录，诊断不搬**：启动、板级、驱动与服务代码从 `legacy/2026-11-03` 按模块搬运，每次附移植记录；旧树的串口触发诊断控制器、feature profile 分支与 Python 工具一律不搬。
- **QEMU 先行，Pi 5 经 HIL**：通用机制先在 QEMU virt 验收；Pi 5 判据只经 `krepi/0.1/F00/T04` 的 HIL 命令运行，收据引用版本登记表。验收依赖链上没有 `krepi/0.1/F00/T04` 的任务不设 Pi 5 判据。
- **需求与契约先行**：实现组件的任务交付该组件的 `requirements.md` 与 `contract.md`，`krepi/0.1/F03` 的任务与 `krepi/0.1/F04/T03` 在写实现之前入库；V 任务由它们写出规格。
- **按多核设计、单核执行**：0.1 的内核状态都标注每 CPU、每线程、每进程或共享，跨核语义在 0.2 按机制逐个补上。
- **一个镜像**：每块板一个默认镜像，默认镜像即发布 profile；测试构建不是产品 profile。
- **功能与证明分开关闭**：F 任务登记入口并标 OPEN，V 任务交付规格、证明与门；对应关系见 [功能与证明的对应](#功能与证明的对应)。

## 依赖

```mermaid
flowchart LR
    F00["F00 工程基座"] --> F02["F02 启动与平台"]
    F00 --> V00["V00 证明工程"]
    F01["F01 架构决策"] --> F03["F03 对象核心"]
    F02 --> F03
    F01 --> F04["F04 常驻 root 与 ABI v1"]
    F03 --> F04
    F04 --> F05["F05 SDK 与静态运行时"]
    F02 --> F05
    F04 --> F06["F06 作业与 R03"]
    F05 --> F06
    F03 --> V00
    F04 --> V00
```

图中只画里程碑间的主要依赖，任务级依赖以下文任务表为准，排序以 [推进队列](#推进队列) 为准。

## 功能任务

### krepi/0.1/F00 仓库与工程基座

在 `casxi-lab` 下建立 krepi、kosmo、kalyx 三个仓库，交付固定工具链、`cargo xtask check`、三仓 CI 与分支保护、QEMU 运行器与收据库、Pi 5 HIL 与版本登记表、已知失败台账与收据规则。本节关闭后，实现任务的证据来自 CI 与 HIL。

**退出条件：** 本节任务全部 COMPLETE；核对 2 项已有任务结果，不另行运行：（1）`krepi/0.1/F00/T02` D4 中三个仓库各有一个被远端拒绝合并的 PR 记录；（2）`krepi/0.1/F00/T04` D5 的夜间运行收据已入库。

**关闭的需求：** DR28（固定工具链，`krepi/0.1/F00/T01`）、DR48（搬运模块的行为差异测试，`krepi/0.1/F00/T03`）。部分关闭：DR16（固件、EEPROM 与 BL31 版本登记表，`krepi/0.1/F00/T04`；Pi 5 结果在登记的固件上重新取得归 `krepi/0.1/F02`）；IF-20（只交付收据入库与 CI、HIL 证据通道；PERF-01 基线在目标全集 0.3「多核收益与满载交互」）；DR17（继电器的独立确认与网络启动生效确认；读卡器与原始盘写入等其余实验台问题不在本阶段）；DR41（工具从第一天只用 Rust，限于搬运的模块）；DR44（干净克隆中检查通过）；DR45（搬运模块与 HIL 的测试不依赖 CPU 速度）；DR46（已知失败按台账登记，根因调查不在本阶段）。R01 的 System 侧与 `krepi/0.1/F02` 一起关闭。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| krepi/0.1/F00/T00 | `casxi-lab` 下 krepi、kosmo、kalyx 三个仓库的初始提交：面向使用者的英文 README、AGENTS.md、CONTRIBUTING.md、文档骨架、Conventional Commits 提交钩子、`.gitignore`；krepi 另含形式化注册表空骨架 | — | D1：三个仓库在 `casxi-lab` 下建立，默认分支 main，初始提交已推送，三个提交 SHA 写入状态页；建库需要负责人授权，不可用时本条记 NOT RUN（TS-11）。D2：每个 README 用英文，从使用者角度写明产品是什么、能做什么、当前状态（没有可构建或可运行的内容时如实写明）、构建运行命令（只列当前可执行的命令，没有则写明没有）与文档入口；三个仓库的文档不含里程碑编号、agent 过程与历史台账。D3：每个仓库含 AGENTS.md、CONTRIBUTING.md、`.gitignore` 与 `.githooks/commit-msg`；启用 `core.hooksPath=.githooks` 后，一条不符合 Conventional Commits 的提交说明被钩子拒绝（每仓 1 个负例，记入历史记录）。D4：文档骨架按开工记录冻结的文件清单入库，krepi 至少含 `docs/domains/README.md`、`docs/features/README.md`、`docs/formal-verification.md` 与 `docs/conventions/` 下的文档、测试、移植三份约定；三个仓库的相对链接失效数为 0。D5：krepi 的 `verification/targets.json`、`models.json`、`legacy.json` 是合法 JSON 的空注册表，`docs/formal-verification.md` 把尚未建立的部分标为计划中。D6：V：无（不新增内核入口）。 | 固定工具链与 `cargo xtask`（`krepi/0.1/F00/T01`）；CI 与分支保护（`krepi/0.1/F00/T02`）；形式化工具与 Lake 工程（`krepi/0.1/V00/T00`）；CAS 代码迁入 kalyx（OD-K06）；许可证文件（OD-K07） | S；每仓 1 次初始推送，合计按 1 个 PR 计 |
| krepi/0.1/F00/T01 | krepi 的 `rust-toolchain.toml`（精确 rustc）、工具链清单文件（Clang、lld 与 QEMU 的精确版本）与 `xtask` crate 的 `cargo xtask check`（格式、Clippy、主机测试、文档与链接检查）（承接 `system/M17/T03` D1、D2、D4 与 `system/M17/T07`：构建链从第一天只用 Rust） | `krepi/0.1/F00/T00` | D1：`rust-toolchain.toml` 固定精确 rustc 版本与组件，工具链清单写明 Clang、lld 与 QEMU 的精确版本；版本按 OD-K02 的决定，决定前用开工时使用的版本；`cargo xtask check` 读取并核对实际版本，不一致即失败。D2：故意改动 rustc 版本与 Clang 版本的 2 个负例使检查失败，负例作为测试入库。D3：`cargo xtask check` 依次运行格式检查、Clippy（警告即失败）、主机测试与文档检查；每一步失败时检查以非零状态退出并报告步骤名（4 个负例）。D4：文档检查核对 Markdown 相对链接与锚点，并核对 README 与文档中出现的 `cargo xtask <子命令>` 都是 xtask 实际提供的子命令；失效链接与不存在的子命令各 1 个负例被拒。D5：在只含已跟踪文件的新克隆中（没有 `target/`、`artifacts/`）`cargo xtask check` 通过；开工记录列出检查读取的路径类别，其中没有 Git 忽略的路径。D6：V：无（不新增内核入口）。 | CI 与 runner（`krepi/0.1/F00/T02`）；QEMU 运行器（`krepi/0.1/F00/T03`）；形式化工具的固定版本（`krepi/0.1/V00/T00`）；引入新构建系统（OD-K02） | M；≤4 PR |
| krepi/0.1/F00/T02 | krepi、kosmo、kalyx 的自托管 runner、CI workflow 与 main 分支保护（承接 `system/M17/T00`） | `krepi/0.1/F00/T01` | D1：自托管 runner 已注册，主机、授权与启动时间按 OD-K01 的决定，不可用时本条记 NOT RUN 并停止该条（TS-11）；主机身份、标签与 CPU、内存、磁盘写入历史记录，runner 上安装工具链清单所列版本。D2：krepi 的 workflow 在 PR 与 main 上对精确候选 SHA 运行 `cargo xtask check` 并上传结果制品，制品中的提交 SHA 与工作树干净标记可核对；kosmo、kalyx 的 workflow 运行各自仓库已有的检查入口，没有 Cargo 工作区时运行开工记录写定的文档链接与提交说明检查。D3：三个仓库的 main 分支保护要求 D2 的检查通过并禁止强推，保护设置的回读结果写入历史记录。D4：每个仓库一个故意使检查失败的 PR 被拒绝合并，记录写入历史记录。D5：形式化门 runner 以单独标签注册（可与 D1 同一主机），登记 CPU、内存与磁盘。D6：V：无（不新增内核入口）。 | 形式化门进入 CI 与合并门纪律（`krepi/0.1/V00/T05`）；已知失败台账（`krepi/0.1/F00/T05`）；Pi 5 HIL（`krepi/0.1/F00/T04`） | M；≤4 PR |
| krepi/0.1/F00/T03 | krepi 工具 crate 中由 legacy `tools/` 搬运的 qemu、serial、serial_capture、receipt、elf 与 sha（sha1、sha256、sha512）模块及其测试，附移植记录 | `krepi/0.1/F00/T01` | D1：legacy `tools/src/` 下的 `qemu.rs`、`serial.rs`、`serial_capture.rs`、`receipt.rs`、`elf.rs`、`sha1.rs`、`sha256.rs`、`sha512.rs` 及它们引用的辅助模块（开工记录按 `legacy/2026-11-03` 列出）搬入 krepi，每个模块一份移植记录；只为对照 Python 输出而存在的部分不搬，在移植记录中列出。D2：legacy 中这些模块的测试冻结为清单（开工记录列出测试名与条数），每项在 krepi 有对应测试并在 `cargo xtask check` 的主机测试中 PASS，或在移植记录写明不带过来的理由。D3：legacy 记录的、涉及这些模块的行为差异冻结为清单（来源为 legacy 模块文档与 legacy 发现登记，含 DS-26 的 SIGXFSZ 与 DS-28 的 `raw.bin` 长于收据 `bytes` 两项；开工记录列出条数），每项在 krepi 有一条测试固定 krepi 的行为，与 legacy 不同的写入移植记录。D4：搬运后的代码不调用 Python，不含 legacy feature profile 名称；超时与轮询间隔按平台参数给出，legacy DS-32 记录的抓取测试情形在后台优先级下通过（1 例）。D5：QEMU 运行器的 `cargo xtask` 入口（名称写入开工记录）能启动一个测试用 ELF，按收据格式写出串口转录、退出原因与制品摘要；收据格式写进 krepi `docs/conventions/testing.md`。D6：V：无（不新增内核入口）。 | 继电器、TFTP 与 HIL（`krepi/0.1/F00/T04`）；内核启动套件（`krepi/0.1/F02/T00`）；故障符号化命令（`krepi/0.1/F02/T02`）；已知失败台账（`krepi/0.1/F00/T05`） | M；≤4 PR |
| krepi/0.1/F00/T04 | Pi 5 HIL 的 `cargo xtask` 命令（继电器上电与独立确认、TFTP 发布、网络启动生效确认、串口采集、断电与收据）、HIL 回归清单，及固件/EEPROM/BL31 版本登记表（承接 `system/M17/T02`） | `krepi/0.1/F00/T03` | D1：版本登记表入库（路径写入开工记录），每行记板卡、EEPROM 版本与提交、BL31 版本、`config.txt` 摘要、TFTP 主机与网络配置、继电器与串口适配器型号；首行按当前实验台（EEPROM `2026-09-25` / `1accd66`，BL31 `v2.6-241-g36761b276`）填写，并以一次实机启动日志核对。D2：HIL 命令一次无人值守完成上电、TFTP 发布、串口采集、断电与收据写出，收据含继电器命令日志、串口转录、镜像摘要与登记表行；以开工记录按 SHA-256 写定的 Pi 5 自检镜像连续 3 次冷启动 PASS。D3：收据核对启动日志中的网络启动标记（`NETWORK (02)`、TFTP 地址与 `current/` 下的内核读取）；TFTP 服务停止时固件退回 SD 卡的启动判为失败（1 个负例）。D4：上电与断电各有一个不依赖继电器回执的确认信号（方式写入开工记录，如串口心跳或供电侧测量）；注入启动超时与缺启动标记 2 个故障时，命令报告失败并确认已断电；需要新增测量硬件时按 TS-07 第 8 项停止。D5：启动日志中的 BL31 版本与所引用的登记表行不一致时收据判为失败（1 个负例）；HIL 回归清单文件入库，首项为自检镜像，`cargo xtask` 提供按清单运行的入口；夜间定时运行配置入库，有 1 次夜间运行收据。D6：V：无（不新增内核入口）。 | EEPROM、固件更新与写卡（负责人逐次授权）；各任务的 Pi 5 验收负载（`krepi/0.1/F02/T02`、`krepi/0.1/F02/T03`、`krepi/0.1/F05/T01`、`krepi/0.1/F06/T01`）；多板与排队调度（目标全集 0.3「质量与性能」）；实机问题排查（TS-11，登记发现） | M；≤4 PR |
| krepi/0.1/F00/T05 | krepi 的版本化已知失败台账、`cargo xtask check` 的台账检查，以及收据来源规则（krepi `docs/conventions/testing.md`）（承接 `system/M17/T06`） | `krepi/0.1/F00/T02` | D1：krepi `docs/conventions/testing.md` 写明证据来源：只有 CI 运行（记运行 ID、提交与制品）与 HIL 运行（记收据文件与登记表行）产出、可按入库路径或 CI 链接取回的收据是证据，本地运行只作诊断。D2：台账文件入库，每项含测试 ID、首次失败的提交与 casxi-build 发现登记编号；`cargo xtask check` 读取台账：台账内的失败不使检查失败，台账外的新失败使检查失败，台账内的测试已通过时检查要求删除该项（3 个样例）。D3：台账由 `cargo xtask` 子命令从测试结果生成；手工改动后与生成结果不一致时检查失败（1 个负例）。D4：CI 在 main 上运行 D2 的检查并把生成的台账作为制品上传，1 次 main 运行的链接写入历史记录。D5：V：无（不新增内核入口）。 | 修复台账内的失败（各归属任务）；QEMU 运行器与 HIL（`krepi/0.1/F00/T03`、`krepi/0.1/F00/T04`）；形式化门结论（`krepi/0.1/V00/T05`） | S；1 PR |

### krepi/0.1/F01 架构与安全基线（决策）

跨多层的决定集中在本节：每个任务交付比较提案（casxi-build `docs/proposals/`，每项 ≤3 个候选）与负责人 ADR，同一提交更新目标全集与覆盖矩阵（护栏 1）。决策任务不写实现；提案交付后停在 ADR 判据等负责人决定，期间不再调查其他方案（TS-07 第 8 项）。

**退出条件：** 本节任务全部 COMPLETE，七份 ADR 已记录，目标全集与覆盖矩阵已在各 ADR 的同一提交中更新。

**关闭的需求：** DR34（Aeneas 拒绝写法的处理方式与可证明子集规范，`krepi/0.1/F01/T06`）。部分关闭，均为设计前提，实现在后续阶段：CAP-17（连接方式，`krepi/0.1/F01/T04`）；CAP-18（存储与电源管理架构，`krepi/0.1/F01/T03`、`krepi/0.1/F01/T05`）；CAP-19（完整性策略与受限模式的前提，`krepi/0.1/F01/T00`）；CAP-22（对象、ABI 与 VM 模型，进程模型、POSIX 架构与基线清单，`krepi/0.1/F01/T01`、`krepi/0.1/F01/T02`）；DR11、DR22（设备信任模型与可信基条目，`krepi/0.1/F01/T03`）；DR23（更新与存储的完整性边界，`krepi/0.1/F01/T00`、`krepi/0.1/F01/T03`）。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| krepi/0.1/F01/T00 | 威胁模型、安全性质与完整性策略（装载、exec、包、更新）的比较提案与负责人 ADR（承接 `system/M18/T01` 的规格部分） | — | D1：提案具名列出资产、对手、信任边界与安全性质（隔离、权限不可伪造、撤权生效、信息流边界），并写明不覆盖的威胁（如物理攻击与侧信道）。D2：完整性策略分装载、exec、包、更新四项，每项 ≤3 个候选并比较；比较写明各候选对 POSIX exec、设备上编译产物的装载与只读系统映像的影响。D3：负责人决策已记录（ADR）；DR23 的两条边界（CRC 不是认证；A/B 只能在预先批准的映像之间选择）在 ADR 中各有处置。D4：同一提交更新目标全集（含覆盖矩阵）中受影响的条目，条目名单写入开工记录。D5：ADR 写明哪些安全性质进入内核规格，作为 `docs/domains/security-lifecycle` 的需求来源；V：无（本任务不写规格，不新增内核入口）。 | 密钥服务、签名包与更新、受限使用模式（目标全集 0.3「安全生命周期」）；存储架构（`krepi/0.1/F01/T03`） | S；1 PR（casxi-build） |
| krepi/0.1/F01/T01 | 内核对象模型、ABI 版本政策（生产与诊断操作号分开）与 VM 对象模型（匿名、COW、共享、文件后备、EL0 pager）的比较提案与负责人 ADR | — | D1：对象模型写明对象种类、身份与代次、启动时的容量配置、元数据配额的归属与按写集提交的事务，存储与事务方式 ≤3 个候选并比较，以 legacy 的固定容量（`Manager<4,160>`、`ObjectPool<8,16>`、每进程 32 KiB 堆，DR02）为对照。D2：ABI 版本政策写明操作号空间（生产与诊断分段）、版本号与协商、未知操作号与未知版本的拒绝、弃用规则，≤3 个候选。D3：VM 对象模型覆盖匿名、COW、共享、文件后备与 EL0 pager 五种对象，≤3 个候选；写明 0.1 只实现单线程匿名对象（`krepi/0.1/F04/T03`），其余在目标全集 0.2「内存对象 v2」。D4：负责人决策已记录（ADR），同一提交更新目标全集（含覆盖矩阵）。D5：ADR 列出 `krepi/0.1/F03/T00`、`krepi/0.1/F04/T00`、`krepi/0.1/F04/T03` 开工记录需引用的条目（对象种类清单、操作号分段、VM 操作集合），并写明状态按每 CPU、每线程、每进程与共享分类的规则。D6：V：无（不新增内核入口）。 | 实现（`krepi/0.1/F03/T00`、`krepi/0.1/F04/T00`、`krepi/0.1/F04/T03`）；进程模型（`krepi/0.1/F01/T02`）；SMP 规则（`krepi/0.1/F01/T06`） | S；1 PR（casxi-build） |
| krepi/0.1/F01/T02 | 进程模型、POSIX 层架构与 Linux 兼容方式的比较提案与 ADR，以及 POSIX/GNU/Linux 基线选型与机器可读冻结清单（casxi-build）（原 `system/M10/T05`） | — | D1：架构提案写明进程模型（进程、线程组、会话与作业的关系，fork 与 spawn 的取舍）、POSIX 层所在位置与 Linux 兼容方式，每项 ≤3 个候选；写明 2026-10-15 的决定（原生 glibc 不提供 epoll、eventfd、timerfd、pidfd、mount，这些只由 Linux 兼容层实现）在各候选中的位置。D2：基线选型提案：POSIX 版本与选项组、GNU 扩展范围、AArch64 Linux UAPI 与 glibc 版本、shell 与基础工具名单、上游测试套件，每项 ≤3 个候选；OD-K04（0.2 的线程运行时建在 newlib 上还是直接做静态 glibc）作为一项列入比较。D3：负责人决策已记录（ADR）。D4：D3 记录后，清单由选定标准与 glibc 版本的接口索引机械生成，生成脚本入库，行数 N 补记入开工记录（只补记一次，之后只减不增）；每行有接口族与目标全集中的归属条目。D5：每行的上游测试 ID 由生成脚本按选定套件的目录与命名规则匹配，无匹配的行标"无上游测试，需自写"；负责人批准清单，清单文件 @ 提交与哈希写入目标全集。D6：V：无（不新增内核入口）。 | 接口实现与测试运行（目标全集 0.4「原生 POSIX/GNU」、0.5「Linux 兼容」）；组件来源与许可登记（使用该组件的实现任务）；网络与 TLS 库选型（目标全集 0.4「网络与 TLS」）；本机工具链选型（目标全集 0.4「终端、shell 与本机工具链」） | M；≤4 PR（casxi-build） |
| krepi/0.1/F01/T03 | 存储架构（只读系统映像、VFS、可写文件系统后端，原 OD-24）与设备信任模型（无 IOMMU 的 DMA、可信基）的比较提案与负责人 ADR | — | D1：存储架构提案覆盖只读系统映像卷、VFS 与命名空间服务、可写文件系统后端与盘上格式三项，每项 ≤3 个候选；写明 DR21（SD 写入只在卡的写缓存不存在或已关闭时可靠，只能 PIO，写入限于登记的 64 MiB 窗口）与 DR05（缓存维护假定映像不超过 2 MiB）在各候选下的处置。D2：设备信任模型提案写明 EL0 驱动的 MMIO、IRQ 与 DMA 授权方式，无 IOMMU 时 DMA 驱动的可信基地位（DR22），固件一致性约定（DR11）与固件 mailbox 的可信基地位，≤3 个候选。D3：负责人决策已记录（ADR）。D4：ADR 附可信基条目清单，至少含 DR11、DR22 与固件 mailbox 三项；同一提交更新目标全集（含覆盖矩阵）的存储栈与设备条目。D5：V：无（不新增内核入口）。 | 只读映像、VFS 与文件系统实现（目标全集 0.3「存储栈」）；设备授权与 DMA 实现（目标全集 0.2「设备权限、输入与显示」）；可信基声明文件（`krepi/0.1/V00/T04`） | S；1 PR（casxi-build） |
| krepi/0.1/F01/T04 | GUI、显示、输入栈与渲染路径，以及连接方式（以太网、Wi-Fi/蓝牙、USB 设备模式）的比较提案与负责人 ADR | — | D1：GUI 提案写明开发显示路径、输入栈、渲染路径（软件渲染或 VideoCore）与 kosmo 在栈中的位置，每项 ≤3 个候选。D2：连接方式提案比较以太网（RP1）、Wi-Fi/蓝牙与 USB 设备模式，≤3 个候选，写明每个候选对 CAP-17 电脑伴侣、CAP-20 学习活动与 CAP-15 采集的影响。D3：产品屏与键盘的器件参数标为待 R04 选型（OD-K03），提案只写接口假设。D4：负责人决策已记录（ADR），同一提交更新目标全集（含覆盖矩阵）的设备、GUI 与连接条目。D5：V：无（不新增内核入口）。 | 显示与输入驱动（目标全集 0.2「设备权限、输入与显示」）；GUI 桥接（目标全集 0.2「文档与 GUI 桥接」）；网络栈（目标全集 0.4「网络与 TLS」）；电脑伴侣（目标全集 0.5「电脑伴侣与交换」） | S；1 PR（casxi-build） |
| krepi/0.1/F01/T05 | 电源管理架构（电量、充电、背光、休眠、低电保存关机）的比较提案与负责人 ADR；器件细节待 R05 选型 | — | D1：提案写明电源管理服务的位置与接口，覆盖电量、充电状态、背光、自动休眠、CPU 空闲与低电保存关机六项，每项 ≤3 个候选。D2：低电保存关机的顺序写明文档保存边界、服务停止顺序与断电前的确认。D3：依赖具体器件的参数标为待 R05 选型（OD-K03）。D4：负责人决策已记录（ADR），同一提交更新目标全集 0.3「电源、热与生命周期设备」及覆盖矩阵。D5：V：无（不新增内核入口）。 | 电源、热与看门狗实现（目标全集 0.3「电源、热与生命周期设备」）；Pi 5 四核所需的最小温控切片（目标全集 0.2「SMP 内核与合并镜像」） | S；1 PR（casxi-build） |
| krepi/0.1/F01/T06 | SMP 设计规则与可证明 Rust 子集编码规范（krepi `docs/conventions/`，英文），以及负责人 ADR（原 OD-02 的处理） | `krepi/0.1/F00/T00` | D1：SMP 设计规则入库：状态分为每 CPU、每线程、每进程与共享四类，共享状态的同步原语与内存序约定，跨核回收只在确认后进行，单核运行时也按分类写；每条规则附一个违反示例。D2：可证明 Rust 子集规范入库，Aeneas 拒绝的写法冻结为清单，来源为 `system/V07/T00` D1 的阻断与 DR34（带高阶或晚绑定生命周期的函数项如 `Option::is_some`、`Iterator::any` 与 `flatten`、未限定闭包、生命周期停止路径上的借用合并，Lean 侧的全局实例名冲突与私有枚举），每项给出替代写法。D3：负责人决策已记录（ADR）：证明目标内遇到工具不支持的写法时，按规范改写源码，还是按 TS-14 修工具；ADR 同时消除"修工具、不为工具改生产 Rust"与提取阻断之间的冲突。D4：规范写明只约束登记为证明目标的模块；清单每项注明 casxi-cas `verification/qualification/cases.json` 中对应的资格用例名，没有对应用例的项单独标出。D5：V：无（不新增内核入口）。 | 工具修补（按 ADR 另立任务）；SMP 机制实现（目标全集 0.2「SMP 内核与合并镜像」）；并发与 AArch64 系统语义后端选型（目标全集 0.2 的形式化条目） | S；1 PR |

### krepi/0.1/F02 启动与平台搬运（QEMU virt 与 Pi 5）

从 `legacy/2026-11-03` 搬运 aarch64 原语、QEMU virt 与 Pi 5 的启动和板级代码，在 krepi 镜像上重新取得启动、内存、Pi 5 板级与 PCIe/RP1 的结果。旧树的结果不作为证据；每个搬运模块附移植记录。

**退出条件：** 本节任务全部 COMPLETE；核对 1 项已有任务结果，不另行运行：`krepi/0.1/F02/T02` D5 的 10 次冷启动收据引用了版本登记表行。

**关闭的需求：** R01 的 System 侧（与 `krepi/0.1/F00/T01`、`krepi/0.1/F00/T04` 一起：真机可重复启动与串口交互，异常可定位，固件、工具链与板卡版本已登记）；DR07（8 GiB 的块映射与内核直接映射，`krepi/0.1/F02/T01`）、DR08（Pi 5 入口契约与 UART10 分频，`krepi/0.1/F02/T02`）、DR09（Pi 5 DTB 边界，`krepi/0.1/F02/T01`）、DR10（GIC-400 与固件配置的 Group1 路由，`krepi/0.1/F02/T02`）、DR12（PCIe/RP1 bring-up 与 Cortex-A76 勘误审查，`krepi/0.1/F02/T02`、`krepi/0.1/F02/T03`）、DR13（零 BAR 交接基线，`krepi/0.1/F02/T03`）、DR15（故障符号化，`krepi/0.1/F02/T02`）、DR16（Pi 5 结果在版本登记表所记的固件上重新取得，收据引用登记表行，与 `krepi/0.1/F00/T04` 一起）。部分关闭：IF-01（启动与内存；DMA 与缓存一致性的 DMA 部分在目标全集 0.2「设备权限、输入与显示」）；DR14（RP1 INTA 解复用；首个中断配置与 MSI-X 在目标全集 0.2）。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| krepi/0.1/F02/T00 | krepi 内核的 aarch64 原语与 QEMU virt 启动：EL1 入口、异常向量、上下文保存恢复、cache/TLB 维护、串口回显，每个搬运模块附移植记录 | `krepi/0.1/F00/T01`、`krepi/0.1/F00/T03` | D1：从 legacy `src/arch`、`boot.S`、`src/board` 的 QEMU virt 部分与 `src/drivers/pl011` 搬运的模块冻结为清单（开工记录按 `legacy/2026-11-03` 列出路径与条数），每个模块一份移植记录；不带 legacy 的诊断钩子、串口触发探针与 feature profile 分支。D2：QEMU virt（Cortex-A76，QEMU 版本取工具链清单）默认镜像冷启动进入 EL1，PL011 串口输出启动标记并回显输入字节，QEMU 3 次启动一致。D3：异常向量：EL1 BRK、定时器 IRQ 与注入的 SError 各 1 例，向量报告异常类别与 ELR、ESR、FAR，并按固定格式停机或返回；EL1 访问浮点寄存器被陷入（1 例）；上下文保存恢复后 X0–X30、SP、ELR、SPSR 与 NZCV 逐项一致（1 例）。D4：cache 与 TLB 维护原语（按 VA 清理与失效、TLBI 加屏障、代码发布的 IC 失效）各有一个 QEMU 测试；原语注明适用的共享域，按每 CPU 调用设计。D5：QEMU 启动套件接入 `cargo xtask check` 的 QEMU 步骤并 PASS；测试不依赖固定 icount 或 CPU 速度。D6：V：新增的汇编与 `unsafe` 站点写进 `docs/domains/boot-platform` 下组件 `contract.md` 的入口表并标 OPEN；0.1 没有对应证明目标。 | FDT、物理内存与页表（`krepi/0.1/F02/T01`）；Pi 5 启动与 GIC-400（`krepi/0.1/F02/T02`）；次核启动（目标全集 0.2「SMP 内核与合并镜像」） | M；≤4 PR |
| krepi/0.1/F02/T01 | FDT 解析（含 Pi 5 DTB 边界）、物理内存范围、页表与内核直接映射，附移植记录 | `krepi/0.1/F02/T00` | D1：legacy `src/fdt`、`src/memory`、`src/mmu`、`src/boot_memory` 的搬运清单（开工记录列出）与移植记录。D2：FDT 解析的上限与 Pi 5 DTB 边界各有主机测试，输入为构造的测试 DTB：334 个符号属性、32 字符的厂商名、动态 `linux,cma` 保留区、3 个 RAM bank 共 8 GiB 且中间有 4 MiB 空洞、上游 640 MiB 占位 RAM 节点（DR09）。D3：物理内存范围由 FDT 得出并扣除保留区与内核映像；页归属表初始化后每页恰好归属一方（主机测试 1 例）。D4：内核直接映射覆盖 FDT 给出的 RAM，8 GiB 用块映射（DR07）；RO、NX、guard 页与 Device 属性各 1 例；QEMU 上读写开工记录列出的边界页（≤8 个）PASS；同一页不同时可写可执行（1 个负例）。D5：QEMU virt 3 次启动的解析与映射结果一致；套件接入 `cargo xtask check` 的 QEMU 步骤。D6：V：新入口与 `unsafe` 站点写进 `docs/domains/memory` 下组件 `contract.md` 并标 OPEN；0.1 没有对应证明目标。 | Pi 5 实机运行（`krepi/0.1/F02/T02`）；VM 对象（`krepi/0.1/F04/T03`）；ASID 代次与跨核 TLB 维护（目标全集 0.2「线程、等待、上调与用户拷贝」「SMP 内核与合并镜像」） | M；≤4 PR |
| krepi/0.1/F02/T02 | krepi 的 Pi 5 启动：EL2→EL1、GIC-400、UART10、cache-on、故障符号化、Cortex-A76 勘误表、10 次冷启动，及 krepi 的板级说明（承接 `system/M04/T07`） | `krepi/0.1/F02/T01`、`krepi/0.1/F00/T04` | D1：legacy `src/board/pi5` 等 Pi 5 代码的搬运清单与移植记录；镜像符合 Pi 5 入口契约（固件在 EL2 进入，MMU 与缓存关闭，映像加载在 0x80000，DTB 在 0x200000，DR08），经 HIL 冷启动完成 EL2→EL1，GIC-400 定时器 IRQ 1 例（INTID30 的 Group1 路由由固件配置，DR10），UART10 保留固件分频并回显。D2：cache-on：开工记录冻结的内存属性、屏障与代码同步测试（≤6 项）经 HIL PASS；入口代码只失效自身映像范围这一固件一致性依赖写进 `boot-platform` 组件 `contract.md` 的可信项（DR11）。D3：故障符号化：默认镜像触发 EL1 BRK 与 EL1 数据中止 2 个固定故障，PC、LR 与帧经 `cargo xtask` 的符号化命令（从 legacy `tools/src/symbolize.rs` 搬运，附移植记录）解析到"文件:行"，build-id 一致，3 次冷启动各复现。D4：记录 CPU0 的 MIDR_EL1 与 REVIDR_EL1；Cortex-A76 勘误文档（版本写入表头）中涉及 MMU、TLBI、缓存维护、原子、异常与计时器的条目冻结为清单（≤40 项），逐项标不适用、已缓解或未缓解，未缓解项登记发现。D5：同一精确镜像经 HIL 10 次冷启动均回显并完成开工记录写定的固定负载（含 D1–D3 的检查），收据引用版本登记表行；该负载加入 HIL 回归清单。D6：krepi 板级说明（`docs/` 下，文件名写入开工记录）写明 EEPROM 与固件版本、`config.txt` 摘要、电源与散热配置、断电、TFTP 回滚与 SD 恢复命令；V：新增汇编与 `unsafe` 站点写进 `boot-platform` 组件 `contract.md` 并标 OPEN。 | 勘误规避（未缓解项登记发现，由负责人决定是否立任务）；PCIe 与 RP1（`krepi/0.1/F02/T03`）；风扇与温控（目标全集 0.2「SMP 内核与合并镜像」的最小温控切片）；复位与看门狗（目标全集 0.3「电源、热与生命周期设备」）；次核与 SMP（目标全集 0.2「SMP 内核与合并镜像」）；EEPROM 与固件写入（负责人逐次授权） | M；≤4 PR |
| krepi/0.1/F02/T03 | Pi 5 PCIe/RP1 链路与交接基线：独立复位控制器、RESCAL、PHY、Gen2 x4 训练、零 BAR 基线、RP1 INTA 解复用，附移植记录 | `krepi/0.1/F02/T02` | D1：legacy PCIe/RP1 bring-up 代码（`src/platform/rp1`、`src/drivers/rp1` 等，开工记录列出）的搬运清单与移植记录；复位经独立复位控制器执行，不走根内 SW_INIT（legacy 读出 0xdeaddead 的路径）；RESCAL、54 MHz PHY 与 AXI 勘误控制按 legacy 顺序执行。D2：经 HIL 3 次冷启动，链路训练到 Gen2 x4，收据记录链路状态读数与 RP1 SYSINFO 读数。D3：交接基线：链路建立后关闭桥窗口、BAR 清零，固件留下的窗口与 BAR 值记入收据（DR13）；故意保留固件 BAR 值的情形被检查拒绝（主机测试 1 例）。D4：RP1 INTA 解复用：INT_STAT 按各向量的 ENABLE 位屏蔽，共享 INTA 线上不归 krepi 的以太网中断源不投递给其他向量（DR14），主机测试 2 例；开工记录写定的 RP1 中断源（legacy 用 GPIO17/27 回环）经 HIL 投递 1 例。D5：D2 与 D4 的负载加入 HIL 回归清单。D6：V：PCIe 与 RP1 的 MMIO 站点写进 `docs/domains/devices-dma` 下组件 `contract.md` 并标 OPEN；0.1 没有对应证明目标。 | RP1 总线管理域、时钟与复位请求、bus master、入站窗口与 MSI-X（目标全集 0.2「设备权限、输入与显示」）；DMA 授权（同上）；以太网驱动（目标全集 0.4「网络与 TLS」） | M；≤4 PR |

### krepi/0.1/F03 内核对象核心（新存储与事务模型，按多核设计）

内核对象核心按 `krepi/0.1/F01/T01` 的对象模型重写：启动时确定容量、代次防重用、元数据配额、按写集提交的事务、capability 表与撤权、IPC 与预算转借、通知与 wait set、预算调度。legacy 的 `src/objects`、`src/capabilities`、`src/ipc`、`src/waits`、`src/notifications`、`src/scheduler` 只提供规则与主机测试，代码重写。0.1 单核执行，数据结构按每 CPU 设计。

**退出条件：** 本节任务全部 COMPLETE。

**关闭的需求：** 部分关闭：CAP-22（权限与配额的内核机制）；IF-10（Process 与 capability、IPC 与预算、认证身份、转授与撤权、等待竞争与错误；动态线程与复制或共享页在目标全集 0.2）；DR02（对象容量改为启动时配置；映像窗口与启动包上限由 `krepi/0.1/F06/T01` D4 按资源画像处理）；DR03（每进程 capability 表与 wait set 基础；线程创建、futex、上调与用户拷贝在目标全集 0.2「线程、等待、上调与用户拷贝」）；DR06（legacy 回放发现的四类缺陷作为测试向量；证明在 `krepi/0.1/V00/T01`）；DR45（调度与超时测试使用注入的时间源）。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| krepi/0.1/F03/T00 | krepi 的对象表：启动时确定的容量配置（默认 ≥64 进程、≥256 线程）、代次防重用、元数据配额与按写集提交的事务，及其组件文档（承接 `system/M15/T01` 的容量与配额部分） | `krepi/0.1/F01/T01`、`krepi/0.1/F02/T00` | D1：`docs/domains/objects-capabilities/README.md` 与对象表组件的 `requirements.md`、`contract.md` 先于实现入库，按 `krepi/0.1/F01/T01` 的 ADR 写出对象种类、身份与代次、容量配置、配额归属与事务语义，契约写明每个错误码与失败时不改状态的范围。D2：容量在启动时由配置给出（默认进程 ≥64、线程 ≥256，endpoint、notification 与 capability 槽数写入开工记录）；满容量创建再销毁 3 轮后计数归零（主机与 QEMU 各 1 例）；配置超出可用内存时启动报告固定错误（1 例）。D3：代次防重用：对象释放后，持旧代次句柄的访问返回固定错误（每类对象 1 例）；测试构建缩小代次宽度触发 ≥2 次回绕，回绕按契约处理（1 例）。D4：每类对象创建按调用域扣元数据配额，超配额返回固定错误且状态不变（每类 1 个负例）。D5：事务按写集提交：一次多对象操作只复制写集中的对象；在开工记录冻结的失败注入点（≤10 个）中途失败后，对象表与配额逐项等于操作前；状态按每 CPU、每进程与共享分类标注。D6：legacy 主机测试冻结为测试向量清单（文件 @ `legacy/2026-11-03` 与条数，含 DR06 回放发现的四类缺陷：owner 缺失或越界、接受错误的 owner key、非法 CPU 下标、P=0 的池），每项在 krepi 有对应测试并 PASS，或在移植记录写明不适用的理由；V：新入口写进 `contract.md` 并标 OPEN，证明归 `krepi/0.1/V00/T01`。 | capability 表与撤权（`krepi/0.1/F03/T01`）；IPC（`krepi/0.1/F03/T02`）；调度（`krepi/0.1/F03/T04`）；SVC 入口（`krepi/0.1/F04/T00`）；动态线程、ASID 代次与跨核行为（目标全集 0.2「线程、等待、上调与用户拷贝」「SMP 内核与合并镜像」） | L；≤8 PR |
| krepi/0.1/F03/T01 | krepi 的每进程 capability 表、转授与撤权排空，及其组件文档（承接 `system/M15/T10`） | `krepi/0.1/F03/T00` | D1：capability 组件的 `requirements.md`、`contract.md` 先于实现入库：权利集合、转授只减不增、撤权的两阶段语义（撤销后新使用立即被拒，在途使用排空后才报告完成）与错误码。D2：每进程一张 capability 表，槽数取自 `krepi/0.1/F03/T00` 的容量配置；转授时增加权利被拒（1 个负例）；伪造槽号、越界槽号与旧代次句柄各 1 个负例。D3：撤权后新调用立即被拒；有在途使用时完成报告推迟到在途使用结束（1 个确定性用例）；级联撤权覆盖派生的 capability（开工记录写定的派生链，深度 ≤4，1 例）。D4：legacy `src/capabilities` 的主机测试冻结为测试向量清单（文件 @ `legacy/2026-11-03` 与条数），每项在 krepi 有对应测试并 PASS，或在移植记录写明不适用的理由。D5：主机测试与 QEMU 单核 PASS；状态按分类标注；V：新入口写进 `contract.md` 并标 OPEN，证明归 `krepi/0.1/V00/T02`。 | IPC（`krepi/0.1/F03/T02`）；SVC 入口（`krepi/0.1/F04/T00`）；跨核撤权（目标全集 0.2「SMP 内核与合并镜像」） | M；≤4 PR |
| krepi/0.1/F03/T02 | krepi 的 IPC call/receive/reply 与同步预算转借（结算后唤醒、单一赢家、预算不复制），及其组件文档 | `krepi/0.1/F03/T01` | D1：IPC 组件的 `requirements.md`、`contract.md` 先于实现入库：call、receive、reply 的状态机、一次性 reply 与错误码，以及同步预算转借规则（唯一执行预算持有者，不复制额度，调用超时、服务端死亡与取消后归还）。D2：call/receive/reply 往返、服务端死亡、客户端取消各 1 例；一次性 reply 第二次使用被拒（1 个负例）。D3：结算后唤醒：预算结算完成之前被调用者不被唤醒（1 个确定性交错用例）；多个等待者竞争同一事件时只有一个赢家（1 例）。D4：转借期间调用者与服务端的预算总额不变，主机测试对开工记录冻结的交错（≤8 个）逐项核对；调用超时、服务端死亡与取消三种情形下额度全额归还（各 1 例）。D5：legacy `src/ipc` 与 `src/abi/ipc` 的主机测试冻结为测试向量清单并逐项处置（同 `krepi/0.1/F03/T01` D4 的规则）；主机与 QEMU 单核 PASS；V：新入口写进 `contract.md` 并标 OPEN，证明归 `krepi/0.1/V00/T02`。 | 通知、超时与 wait set（`krepi/0.1/F03/T03`）；优先级继承策略（目标全集 0.2「线程、等待、上调与用户拷贝」）；跨核 IPC（目标全集 0.2「SMP 内核与合并镜像」） | M；≤4 PR |
| krepi/0.1/F03/T03 | krepi 的通知、超时与 wait set 基础，及其组件文档 | `krepi/0.1/F03/T02` | D1：等待组件的 `requirements.md`、`contract.md` 先于实现入库：通知的置位与消费，超时只表示调用者停止等待，wait set 的登记、触发与移除，以及错误码。D2：通知置位先于等待与晚于等待各 1 例，重复置位合并（1 例）；超时到期返回超时状态；到期与事件同时发生时只报告一种结果（1 个确定性用例）。D3：wait set 登记的源（endpoint 与 notification，上限写入契约）中任一源触发时唤醒一次并报告触发源；等待中移除源与销毁源各 1 例。D4：超时测试使用平台参数化的时间源，主机测试注入时间，不依赖 CPU 速度或固定 icount（DR45）。D5：主机与 QEMU 单核 PASS；V：新入口写进 `contract.md` 并标 OPEN，证明归 `krepi/0.1/V00/T02`。 | futex 式等待、PI 与跨核等待（目标全集 0.2「线程、等待、上调与用户拷贝」）；挂钟服务（目标全集 0.2「线程化运行时、熵与挂钟」） | M；≤4 PR |
| krepi/0.1/F03/T04 | krepi 的预算调度（单核执行，数据结构按每 CPU 设计），及其组件文档 | `krepi/0.1/F03/T00` | D1：调度组件的 `requirements.md`、`contract.md` 先于实现入库：优先级类别、预算与补充、抢占、控制保留额度与准入；时间片与补充周期是平台参数。D2：运行队列与预算账本按每 CPU 实例化（单核时 1 个实例），跨 CPU 共享的字段在 `contract.md` 逐项列出。D3：预算耗尽的线程在补充之前不运行；更高优先级就绪时由定时器 IRQ 抢占较低优先级；控制保留额度在满载时仍能调度控制线程；QEMU 各 1 例。D4：QEMU 与 Pi 5 的时间片与补充周期分别作为平台参数写进 `contract.md`；测试以注入的时间源验证，不依赖 CPU 速度（DR45）。D5：legacy `src/scheduler` 的主机测试冻结为测试向量清单并逐项处置（同 `krepi/0.1/F03/T01` D4 的规则）；V：新入口写进 `contract.md` 并标 OPEN；0.1 没有调度证明目标。 | 预算转借（`krepi/0.1/F03/T02`）；Pi 5 实机运行（`krepi/0.1/F05/T01`）；多核调度与迁移（目标全集 0.2「SMP 内核与合并镜像」）；公平性与时间界证明（目标全集的形式化条目） | M；≤4 PR |

### krepi/0.1/F04 常驻 root 与 ABI v1

把内核对象核心接到 EL0：统一 SVC 分派与 v1 操作号清单、冷启动不读串口进入的常驻 root 与四个服务、EL0 创建授权、单线程 VM 对象，以及发布 profile 与栈界。旧树的诊断控制器不搬运，常驻 root 取代它们。本节只在 QEMU 验收；Pi 5 上的常驻 root 由 `krepi/0.1/F05/T01` 与 `krepi/0.1/F06/T01` 经 HIL 验收。

**退出条件：** 本节任务全部 COMPLETE；核对 3 项已有任务结果，不另行运行：（1）`krepi/0.1/F04/T01` D1 收据显示 QEMU 默认镜像冷启动不读串口字节即进入常驻 root；（2）`krepi/0.1/F04/T00` D2 的清单一致性检查在 `cargo xtask check` 中；（3）`krepi/0.1/F04/T04` D1 的 ELF 符号检查在 `cargo xtask check` 中。

**关闭的需求：** DR01（常驻 root 取代串口触发的诊断剧本，默认镜像不含串口自测与故意故障探针）。部分关闭：CAP-22（版本化 syscall 与服务协议的第一版）；IF-10（v1 分派表与操作号清单；稳定 ABI 契约在目标全集 0.4「平台 ABI/SDK v1 稳定契约」）；IF-18（root 授权、EL0 装载、服务依赖与 epoch、死亡与重启；Job 与文档的恢复边界不在本阶段）；DR02（VM 提交上限 ≥1 MiB，取代每进程 32 KiB 堆）；DR04（栈上界报告与每 CPU 应急栈；最坏界证明在目标全集的形式化条目）；DR20（单镜像检查；SMP 与设备合并镜像在目标全集 0.2「SMP 内核与合并镜像」）。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| krepi/0.1/F04/T00 | krepi 的统一 SVC 分派表与入库的 v1 操作号清单（op、版本、参数、错误码），生产与诊断操作号分开；含 EL0 装载请求的 EL1 复验（承接 `system/M15/T08`） | `krepi/0.1/F01/T01`、`krepi/0.1/F03/T01` | D1：v1 操作号清单为冻结清单（开工记录列出 `krepi/0.1/F03/T00`、`krepi/0.1/F03/T01` 已交付入口对应的调用与装载请求调用，≤40 项）并入库，每项记 op、版本、参数、所需权利与错误码；生产与诊断操作号分属 `krepi/0.1/F01/T01` ADR 规定的两段编号空间。D2：`cargo xtask check` 校验清单与分派表代码一致，人为漂移时失败（1 个负例）。D3：清单内每个操作号 1 个非法参数拒绝用例，另有未知操作号与未知版本拒绝用例各 1 个，QEMU PASS。D4：EL0 装载请求的 EL1 复验（从 legacy `src/loader/segments.rs` 的 `validate` 搬运，附移植记录）作为装载请求调用的参数校验：段不重叠、W^X、边界与对齐、失败不改状态，各 1 个拒绝用例。D5：`docs/domains/runtime-sdk` 下分派组件的 `requirements.md`、`contract.md` 入库；V：清单入口与装载复验写进 `contract.md` 并标 OPEN，证明归 `krepi/0.1/V00/T03`。 | EL0 创建调用（`krepi/0.1/F04/T02`）；VM 调用（`krepi/0.1/F04/T03`）；发布 profile（`krepi/0.1/F04/T04`）；Linux syscall 编号兼容（目标全集 0.5「Linux 兼容」）；分派与装载校验的证明（`krepi/0.1/V00/T03`） | M；≤4 PR |
| krepi/0.1/F04/T01 | krepi 默认镜像冷启动不读串口即进入常驻 EL0 root，文件、块、流、UART 四个服务（服务逻辑从 legacy 搬运），附 Rust 常驻套件（承接 `system/M15/T00`） | `krepi/0.1/F04/T00`、`krepi/0.1/F03/T03` | D1：开工记录冻结服务拓扑（4 个服务、启动顺序、就绪握手、退避表与重启上限）；QEMU 默认镜像冷启动全程无串口输入进入 root，四个服务按拓扑顺序完成就绪握手，收据记录顺序与 epoch，3 次冷启动一致。D2：服务逻辑从 legacy `src/services` 与 `src/drivers/virtio` 搬运（清单写入开工记录），附移植记录；legacy `src/user` 下的诊断控制器与串口命令分派不搬运，在移植记录中列出。D3：每个服务各注入 1 次崩溃：按退避表重启，超过上限进入降级态；持旧 epoch 句柄的调用返回固定错误码。D4：块服务在 QEMU 以 VirtIO 块设备为后端；板上没有块设备时块服务报告固定的无设备状态，其余三个服务照常就绪（QEMU 去掉块设备 1 例）。D5：Rust 常驻套件的场景为冻结清单（开工记录列出，≤12 项，含文件服务读写往返与流服务的输入输出），QEMU PASS。D6：`docs/domains/services-storage` 下服务组件的 `requirements.md`、`contract.md` 入库；`krepi/0.1/F03/T02`、`krepi/0.1/F03/T03` 入口对应的调用（call、receive、reply、通知与 wait set）加入 v1 清单并经分派表分派，每个新操作号 1 个非法参数拒绝用例；V：新入口写进 `contract.md` 并标 OPEN，0.1 没有服务证明目标。 | Pi 5 运行（`krepi/0.1/F05/T01`）；Pi 5 块设备驱动、VFS 与持久文件系统（目标全集 0.3「存储栈」）；EL0 创建授权（`krepi/0.1/F04/T02`）；发布 profile 与 ELF 检查（`krepi/0.1/F04/T04`）；Job 服务（`krepi/0.1/F06/T00`） | M；≤4 PR |
| krepi/0.1/F04/T02 | krepi 中 root 凭 capability 创建 endpoint、notification 与子进程的 3 组调用，登记于 v1 清单（承接 `system/M15/T09`） | `krepi/0.1/F04/T00` | D1：3 组调用的参数、所需权利与错误码表入库并加入 v1 清单，容量取自 `krepi/0.1/F03/T00` 的配置。D2：三类创建各 4 个用例：正例、权利不足、配额耗尽、中途失败回滚且状态不变，QEMU PASS。D3：子进程退出后其 endpoint、notification 与页计数回到创建前的基线，连续 3 轮。D4：子进程映像经 `krepi/0.1/F04/T00` D4 的装载复验：1 个被拒的映像，1 个正常映像。D5：V：新入口写进 `contract.md` 并标 OPEN；分派与装载复验的证明归 `krepi/0.1/V00/T03`，创建语义在 0.1 没有证明目标。 | 线程创建（目标全集 0.2「线程、等待、上调与用户拷贝」）；exec、wait 等进程语义（目标全集 0.4「原生 POSIX/GNU」）；Pi 5 运行（`krepi/0.1/F05/T01`） | M；≤4 PR |
| krepi/0.1/F04/T03 | krepi 的单线程 VM 对象调用（reserve、commit、decommit、mprotect、release）与撤权两阶段报告，提交上限 ≥1 MiB（承接 `system/M15/T03` 的单线程部分） | `krepi/0.1/F04/T00`、`krepi/0.1/F01/T01` | D1：VM 组件（`docs/domains/memory` 下）的 `requirements.md`、`contract.md` 先于实现入库，按 `krepi/0.1/F01/T01` 的 VM 对象模型写出匿名对象的五种操作；用户 VA 窗口与每进程提交上限写成常量（提交上限 ≥1 MiB，数值写入开工记录）；五种操作加入 v1 清单。D2：五种操作各 1 个正例，另有重叠、越界、超配额、W+X 四个负例；按提交上限一半 commit 并读写的用例 1 个。D3：pending 后新访问立即被拒，completed 只在 unmap、TLBI 与引用排空后报告；1 个在途引用推迟 completed 的确定性用例。D4：commit 中途配额不足时回滚且状态不变，释放配额后重试成功，各 1 例；QEMU 单核 PASS。D5：V：新入口写进 `contract.md` 并标 OPEN；0.1 没有 VM 证明目标。 | 多线程 VM、COW、共享与文件后备对象及 EL0 pager（目标全集 0.2「内存对象 v2」）；用户拷贝与 PAN（目标全集 0.2「线程、等待、上调与用户拷贝」）；跨核 shootdown（目标全集 0.2「SMP 内核与合并镜像」） | M；≤4 PR |
| krepi/0.1/F04/T04 | krepi 的发布 profile 与栈界：默认镜像不含诊断与故障探针，ELF 符号检查，EL1 入口栈上界报告与每 CPU 应急栈，单镜像检查（承接 `system/M15/T05`、`system/M15/T06`，以及 `system/M17/T08` 的 ELF 与内核栈检查部分） | `krepi/0.1/F04/T01` | D1：默认镜像即发布 profile：禁止符号模式清单（诊断命令、故意故障探针、串口自测）入库，`cargo xtask check` 对开工记录列出的每块板的默认镜像运行 ELF 检查；人为加入 1 个故障探针符号时检查失败。D2：调用图工具与版本固定并登记，需要新的外部工具时按 TS-07 第 8 项停止；boot、SVC、IRQ、FIQ、SError 五类 EL1 入口各输出栈上界；间接调用站点在入库注解表中，未注解站点或未注解深度的递归使检查失败；链接脚本断言栈尺寸不小于上界加余量；人为加入超大帧时检查失败；注解站点超过 50 个时停止并交负责人决定。D3：每 CPU 应急栈：测试构建中故意溢出栈的探针进入应急栈并报告、隔离，QEMU 3 次。D4：`cargo xtask check` 拒绝在产品 profile 之间引入编译期互斥的改动（`compile_error!` 或互斥的 feature 组合，1 个负例）；Cargo feature 只用于测试构建，清单入库。D5：开工记录冻结的默认负载清单（≤10 项，含 `krepi/0.1/F04/T01` 的常驻套件）在默认镜像上 QEMU PASS。D6：V：发布 profile 的构建配置文件路径写进 `docs/formal-verification.md`，供 `krepi/0.1/V00/T04` 的声明 profile 使用；栈上界报告不是证明，在 `contract.md` 中标为 OPEN。 | SMP 与设备合并镜像（目标全集 0.2「SMP 内核与合并镜像」）；WCET 与栈界证明（目标全集的形式化条目）；发布声明（`krepi/0.1/V00/T04`）；Pi 5 运行（`krepi/0.1/F05/T01`、`krepi/0.1/F06/T01`） | M；≤4 PR |

### krepi/0.1/F05 原生 SDK 与静态运行时

搬运 CRT、newlib sysroot 配方与 Rust target 补丁，交付可重建的 SDK 包，让 Rust std、C 与 C++ 的静态切片程序经常驻 root 在 QEMU 与 Pi 5 运行。线程与 glibc 不在本阶段（OD-K04）。

**退出条件：** 本节任务全部 COMPLETE。

**关闭的需求：** DR26（newlib libm 的弱符号与重复 `frexpl` 成员）、DR27（CRT 的 16 KiB break 上限与 C++ sysroot 的可重建性）。部分关闭：CAP-22（Rust std、C 与 C++ 的静态切片）；IF-10（SDK 包）；IF-21 第 1、2、4–7 项（第 3 项分在目标全集 0.2 的线程、上调与 SMP 条目，第 8 项在 0.2「R04 交互闭环」，第 9 项在 0.2「并行作业，Python 与 Lean 首样例」，逐项见 [IF-21 的九项要求](krepi-target-scope.md#if-21-浮点环境的九项要求)；第 5、6 项的反汇编检查在 `krepi/0.1/F06/T01`）；DR29（SDK 包的许可声明）；DR33（IF-21 的上述各项）。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| krepi/0.1/F05/T00 | krepi 的 CRT、应用入口与可重建的 SDK 包：搬运 CRT、newlib sysroot 配方与 Rust target 补丁；IF-21 第 1、2、4–7 项（承接 `system/M07/T01`、`system/M07/T05`） | `krepi/0.1/F04/T02`、`krepi/0.1/F04/T03` | D1：SDK 清单冻结（target、链接脚本、CRT，C、C++ 与 Rust 三种 sysroot 的文件与摘要，宿主工具与目标产物分列，每行记版本、来源与许可），内容从 legacy `src/crt`、sysroot 配方与 Rust target 补丁搬运并附移植记录；clang 与 rustc 各按工具链清单记一行信任根。D2：三个 sysroot 从固定源码在两个干净目录重建，逐字节一致（含调试路径前缀映射，DR27）。D3：经 EL0 子进程创建调用装载的静态 ELF 收到参数、环境与栈，堆由 VM 对象提供，不再使用固定的 16 KiB break（DR27）；正常退出与立即退出后资源回到基线，QEMU PASS。D4：IF-21 各一条可执行检查：硬浮点与硬件 FMA（第 1 项）；新进程默认 FPCR，不接受加载时开启 flush-to-zero 的对象（第 2、4 项）；没有改变浮点代码生成的选项，sysroot 不提供 fma 与 sqrt 符号（第 5、6 项的工具链与库部分）；目标契约记录浮点特性、初始 FPCR 与工具链版本（第 7 项）。D5：newlib libm 的弱符号与重复 `frexpl` 成员的处理随配方搬运，有一条链接检查（DR26）；SDK 包由 `cargo xtask` 子命令生成，随包带许可声明，Rust sysroot 的 Unicode-3.0 声明有一条检查（DR29）。D6：V：内核前提（装载、初始寄存器与 FPCR）写进 `docs/domains/runtime-sdk` 下组件 `contract.md` 并标 OPEN。 | 线程、pthread 与动态 TLS（目标全集 0.2「线程化运行时、熵与挂钟」）；glibc 与动态链接（目标全集 0.4「glibc 与动态装载」）；Go 与 C++ 异常（目标全集 0.4「完整 C++、Go 与上游门」）；Pi 5 运行（`krepi/0.1/F05/T01`） | M；≤4 PR |
| krepi/0.1/F05/T01 | Rust std、C、C++ 切片程序经 krepi 常驻 root 在 QEMU 与 Pi 5 的运行收据（承接 `system/M07/T02`） | `krepi/0.1/F05/T00`、`krepi/0.1/F04/T01`、`krepi/0.1/F02/T02` | D1：冻结切片清单（开工记录列出 3 个程序、≤40 个 API 名，含所选 libm 函数名：Rust std 集合、输出、文件与时间，C 分配、数学、格式化与文件，C++ 容器与析构），每项有对应测试。D2：三个程序经常驻 root 装载，不经串口诊断，在 QEMU 运行，完成文件服务与流服务往返，退出后服务端资源计数回到基线。D3：同一精确镜像经 HIL 在 Pi 5 冷启动 3 次：冷启动不读串口进入常驻 root，四个服务按拓扑就绪（块服务按 `krepi/0.1/F04/T01` D4 报告无设备状态），D2 的三个程序运行，结果与 QEMU 分列，收据引用版本登记表行。D4：D2 与 D3 的负载加入 HIL 回归清单。D5：V：无（不新增内核入口）。 | 线程（目标全集 0.2「线程化运行时、熵与挂钟」）；C++ 异常与 iostream、上游测试套件（目标全集 0.4「完整 C++、Go 与上游门」）；清单外 libm 与 glibc（目标全集 0.4「glibc 与动态装载」） | M；≤4 PR |

### krepi/0.1/F06 作业服务与 R03

交付 Job 服务 v0 与 Rust worker 接口，再让锁定 CAS 精确提交的串口 CAS 程序经 Job 服务在主机、QEMU、Pi 5 逐字节一致，取得 R03 的 System 侧收据。

**退出条件：** 本节任务全部 COMPLETE；核对 1 项已有任务结果，不另行运行：`krepi/0.1/F06/T01` D6 记录的镜像摘要与通过 `krepi/0.1/F04/T04` D1 ELF 检查的默认镜像一致（阶段门第 1 项）。

**关闭的需求：** R03 的 System 侧。部分关闭：CAP-01–08 的 System 侧（CAS 作为 EL0 程序经 Job 服务运行，预算、取消与回收；并行 worker 与文档类型化值在目标全集 0.2）；IF-02（预算与取消检查点、临时与结果内存的所有权）；IF-11（唯一终态、取消确认、停算与回收；跨核配额与嵌套并行额度在目标全集 0.2「并行作业，Python 与 Lean 首样例」）；IF-21 第 5、6 项（反汇编检查）；DR02（按 R02 资源画像调整的容量）；DR33（IF-21 第 5、6 项）。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| krepi/0.1/F06/T00 | krepi 的 EL0 Job 服务 v0、Rust SDK 与 Rust worker 接口表（承接 `system/M09/T01`） | `krepi/0.1/F04/T01`、`krepi/0.1/F04/T02` | D1：状态机 queued→running→completed/failed/cancelled/resource_exhausted，另加 cancel_requested，终态唯一；完成与取消竞争、排队中取消各有确定性测试（主机与 QEMU）。D2：请求字段固定（JobId、调用者、作用域、版本字段、输入、预算，版本字段按 IF-02 在开工记录写定），源与依赖以文件服务的只读句柄传入。D3：stdout、诊断与产物三条有界队列，上限写进契约；洪泛时截断并报告丢弃字节数，终态不丢。D4：预算归账到作业作用域：超限为 resource_exhausted，协作取消为 cancelled，超过宽限期由 supervisor 强杀；取消确认、停算与回收分别上报；死循环、OOM 与故障夹具各 20 次后内存与句柄回到基线（QEMU）。D5：Rust worker 接口表（≤10 个调用）与 Rust SDK crate 入库，有 ABI 布局测试；Job 组件的 `requirements.md`、`contract.md`（`docs/domains/services-storage` 下）逐项对照 IF-02、IF-11 的字段。D6：V：无（不新增内核入口）。 | C 头文件与语言引擎接入、并行 worker 与嵌套额度（目标全集 0.2「并行作业，Python 与 Lean 首样例」）；Pi 5 运行（`krepi/0.1/F06/T01`）；产物持久化（目标全集 0.3「存储栈」） | M；≤4 PR |
| krepi/0.1/F06/T01 | R03 System 侧收据：锁定 CAS 精确提交的 EL0 串口 CAS 程序经 Job 服务在主机、QEMU、Pi 5 逐字节一致（承接 `system/M09/T04`） | `krepi/0.1/F06/T00`、`krepi/0.1/F05/T01` | D1：按 [submodule 规则](../docs/governance/submodules.md) 锁定 CAS 库的精确提交（kalyx 迁移前取自 `erthoaers/casxi-cas`，迁移时点见 OD-K06），R02 算例冻结清单（文件 @ 提交与条数）入库。D2：同一清单在主机、QEMU 与 Pi 5（同一精确镜像，经 HIL）输出逐字节一致，三份收据分列；有差异即判失败，不在本任务修 CAS。D3：串口经 EL0 会话流路由；总预算超限、协作取消、超限强杀各 1 个夹具；求值重复 100 次后内存与句柄回到基线。D4：按 R02 资源画像记录堆、镜像与启动包所需大小；只调整容量配置并回归装载复验；需要改装载结构时按 TS-07 第 3 项停止上报。D5：IF-21 第 5、6 项：反汇编 CAS 可执行文件，确认 `f64::mul_add` 降为 FMADD、`f64::sqrt` 降为 FSQRT、没有 fma 与 sqrt 库符号引用且可复现路径没有 libm 调用，脚本与结果入库。D6：三份收据记录镜像摘要与构建 profile；D2 的负载加入 HIL 回归清单；V：无（不新增内核入口）。 | GUI 与 R04（目标全集 0.2「R04 交互闭环」）；R02 之外的算例；CAS 的数学正确性（CAS 项目自验）；CAS binary64 逐位夹具（目标全集 0.2「R04 交互闭环」）；多核 Job（目标全集 0.2「并行作业，Python 与 Lean 首样例」） | M；≤4 PR |

## 形式化验证任务

### krepi/0.1/V00 证明工程与首批目标

从 casxi-cas 与 legacy 搬运证明工具，建立 `verification/` 布局与 `cargo xtask formal` 命令族，为对象核心、capability/IPC/等待、SVC 分派与装载校验写出规格并证明生产源码精化规格，发布首个声明 profile 与可信基声明，并让 required 证明门进入 CI。V 任务不改功能行为；发现的实现缺陷登记为 F 侧任务（TS-13）。

**退出条件：** 本节任务全部 COMPLETE；核对 1 项已有任务结果，不另行运行：`krepi/0.1/V00/T05` D5 的 main 收据结论为 VERIFIED。

**关闭的需求：** DR11（固件一致性约定列入可信基声明，`krepi/0.1/V00/T04`）、DR40（工具链与 casxi-cas 共用，`krepi/0.1/V00/T00`）、DR42（形式化门进入 `cargo xtask check` 与 CI，`krepi/0.1/V00/T05`）、DR43（门的输入不含 Python，`krepi/0.1/V00/T00`）。部分关闭：内核形式化（对象核心、capability、IPC、等待、SVC 分派与装载校验的顺序精化；并发、架构与二进制层在目标全集的形式化条目）；DR22（无 IOMMU 的 DMA 驱动列入可信基）；DR34（变异与资格用例）；DR38（特权入口逐项标为已登记目标或 OPEN）；DR39（宿主平台写入文档；第二宿主平台资格不在本阶段）。DR37（旧树的准入基线受阻）由 `krepi/0.1/V00/T00` 关闭：注册表从空开始，不迁移旧树的准入基线，`legacy.json` 按采纳基线写。DR36（object-waits 超出时间预算）的预算与复用机制在目标全集 0.2「证明门的预算、复用与进展登记」。

| Task ID | 交付物 | 验收依赖 | 完成判据 | 不含 | 预算 |
| --- | --- | --- | --- | --- | --- |
| krepi/0.1/V00/T00 | krepi 的 `verification/` 布局与工具（`toolchain.json`、`tooling/`、Lake 工程、`Krepi/Spec`、`Krepi/Proofs`、`Krepi/Models`、`Krepi/Qualification`、`externals/`、targets/models/legacy 注册表、`qualification/`）、`cargo xtask formal` 命令族与工具资格回归，从 casxi-cas 与 legacy 搬运（承接 `system/V00/T02` 的干净目录 bootstrap、`system/V07/T00` 的封存工具安装与 `system/V07/T02` 的准入基线） | `krepi/0.1/F00/T01` | D1：`verification/` 按 krepi `docs/formal-verification.md` 的布局建立；`toolchain.json` 的固定版本与开工时 casxi-cas main 上的 `verification/toolchain.json` 一致（2026-11-03 为 Lean 4.31.0、Aeneas `nightly-2026.10.11-d119a47`、Charon 0.1.281），差异逐项写明理由。D2：`cargo xtask formal` 的 setup、tools、qualify、run、check、impact、inventory 与 legacy write 子命令从 casxi-cas `xtask/src/formal/` 搬运，附移植记录；适配 `no_std` 内核与 aarch64 目标的改动写进移植记录。D3：`verification/qualification/` 的代码形状与期望结果（`cases.json`）从 casxi-cas 搬运，开工记录冻结用例数 n；在封存安装上 n 项结果符合预期；篡改安装文件、错误工具版本 2 个负例被拒。D4：`cargo xtask formal inventory` 在 krepi `src/` 上运行；`legacy.json` 按开工记录写明的采纳基线提交写定；`cargo xtask formal check` 报告既不在 legacy 清单中、也没有证明的新函数。D5：门的输入清单不含 Python 文件，检查拒绝 `.py` 输入（1 个负例，DR43）；生成物、日志与收据写入 Git 忽略的 `artifacts/formal/`，收据格式与 casxi-cas 一致。D6：一次 `cargo xtask formal run` 在空目标集上完成资格回归与规格构建并写出收据；工具支持的宿主平台写进 `docs/formal-verification.md`（DR39）。 | 证明目标（`krepi/0.1/V00/T01`、`krepi/0.1/V00/T02`、`krepi/0.1/V00/T03`）；CI 接入与合并门纪律（`krepi/0.1/V00/T05`）；结论复用、第二宿主平台资格与工具修补（目标全集的形式化条目；工具修补按 TS-14 另立任务） | M；≤4 PR，完整门 ≤2 次 |
| krepi/0.1/V00/T01 | 对象核心证明目标：由对象表组件的 requirements 与 contract 写出的 Lean 规格（`Krepi/Spec`），以及 `krepi/0.1/F03/T00` 入口的精化证明（`Krepi/Proofs`）（承接 `system/V00/T05`、`system/V00/T27`、`system/V07/T01` 在新对象模型上的对应部分） | `krepi/0.1/V00/T00`、`krepi/0.1/F03/T00` | D1：对象表规格由 `krepi/0.1/F03/T00` 的 `requirements.md` 与 `contract.md` 写出，不由生成定义反推；规格给出输入量词、机器位宽、错误优先级与修改集合，并证明初始状态与成功路径非空；组件 `specification.md` 入库。D2：`targets.json` 登记对象表目标，`start_from` 为开工记录冻结的 `krepi/0.1/F03/T00` 入口（≤12 个），`proves`、`unclosed` 与 `unconstrained` 与提取结果一致。D3：每个冻结入口一条精化定理：失败时对象表与配额不变，成功时修改集合精确；组件 `proof.md` 入库。D4：每个冻结入口至少 1 个使定理失败的源码变异登记并被拒（合计 ≤12 个），DR06 的四类缺陷各对应一个变异。D5：门收据为 VERIFIED 并绑定 main 上的提交；未闭合项按实际范围登记，不写成组件已证明。 | capability、IPC 与等待（`krepi/0.1/V00/T02`）；调度、并发与架构层（目标全集的形式化条目） | M；≤4 PR，完整门 ≤2 次 |
| krepi/0.1/V00/T02 | capability、IPC 与等待证明目标：规格与 `krepi/0.1/F03/T01`–`krepi/0.1/F03/T03` 入口的精化证明（承接 `system/V00/T04`、`system/V01/T00`–`system/V01/T03` 在新代码上的对应部分） | `krepi/0.1/V00/T01`、`krepi/0.1/F03/T02`、`krepi/0.1/F03/T03` | D1：规格由 `krepi/0.1/F03/T01`、`krepi/0.1/F03/T02`、`krepi/0.1/F03/T03` 的 `requirements.md` 与 `contract.md` 写出：权利只减不增、撤权两阶段、call/receive/reply 状态机、预算转借总额不变、单一赢家、通知与 wait set 的语义；三个组件的 `specification.md` 入库。D2：capability、IPC、等待三个目标登记，入口冻结（合计 ≤24 个）。D3：每个冻结入口一条精化定理；预算转借总额不变与单一赢家各有一条跨入口的组合定理。D4：每个冻结入口至少 1 个源码变异被拒。D5：门收据为 VERIFIED；三个组件的 `proof.md` 入库；未闭合项按实际范围登记。 | 跨核与弱内存（目标全集 0.2 的形式化条目）；调度与时间界（目标全集的形式化条目） | M；≤4 PR，完整门 ≤2 次 |
| krepi/0.1/V00/T03 | SVC 分派与装载校验证明目标：规格与 `krepi/0.1/F04/T00` 分派表及装载复验的精化证明（承接 `system/V02/T05`、`system/V02/T13`） | `krepi/0.1/V00/T00`、`krepi/0.1/F04/T00` | D1：规格由 `krepi/0.1/F04/T00` 的 v1 清单与分派组件契约写出：未知操作号拒绝、未知版本拒绝、参数校验顺序、失败不改状态；装载复验：映射计划不重叠、W^X、边界与对齐、失败不改状态。D2：分派与装载校验两个目标登记，操作号表冻结为开工时 main 上的 v1 清单版本（至少含 `krepi/0.1/F04/T00` 结案时的条目，条数写入开工记录）。D3：每个目标的义务 ≤6 条，每条有定理；组件 `specification.md` 与 `proof.md` 入库。D4：每个目标 ≤4 个源码变异，均被拒。D5：门收据为 VERIFIED；冻结版本之后新增的操作号在 `contract.md` 中标为 OPEN。 | 各操作自身的语义（`krepi/0.1/V00/T01`、`krepi/0.1/V00/T02` 与目标全集的形式化条目）；动态装载（目标全集 0.4「glibc 与动态装载」） | M；≤4 PR，完整门 ≤2 次 |
| krepi/0.1/V00/T04 | 首个声明 profile 文件与声明文档：已验证目标、OPEN 项与可信基清单（固件一致性约定 DR11、无 IOMMU 的 DMA 驱动、固件 mailbox）（承接 `system/V04/T04` 的 profile 部分） | `krepi/0.1/V00/T03`、`krepi/0.1/F04/T04` | D1：声明 profile 文件入库：板型、目标三元组与 `krepi/0.1/F04/T04` 发布 profile 的构建配置。D2：声明文档列出该 profile 下已 VERIFIED 的目标（`krepi/0.1/V00/T01`–`krepi/0.1/V00/T03` 结案时的状态）与 OPEN 项；异常向量与 v1 清单的每个特权入口标为已登记目标或 OPEN。D3：可信基清单入库，含固件一致性约定（入口代码只失效自身映像范围，DR11）、无 IOMMU 时的 DMA 驱动（DR22）与固件 mailbox 三项；每项写明提供者、影响的定理、检测方式，以及该 profile 是否用到。D4：声明只用已 VERIFIED 的层级，不出现超出范围的说法（如"整个内核已证明"）；经一次独立复核，复核记录写入历史记录。D5：声明绑定镜像摘要、源码提交与门收据摘要。 | 二进制对应与机器语义（目标全集的形式化条目）；SMP 与设备合并镜像的声明（目标全集 0.2「SMP 内核与合并镜像」） | S；1 PR，完整门 ≤2 次 |
| krepi/0.1/V00/T05 | required 证明门进入 krepi CI，合并门纪律：门为红不能合并，豁免必须是入库记录（承接 `system/V07/T03`、`system/V07/T05`） | `krepi/0.1/V00/T00`、`krepi/0.1/F00/T02` | D1：CI 在形式化门 runner 上运行 `cargo xtask formal run`，工具由 setup 准备并封存，对 PR 与 main 的精确候选 SHA 产出收据制品。D2：分支保护把门结论列为 required 检查；门为 REJECTED 时合并被阻止（1 个远端拒绝样例）。D3：豁免记录格式入库（理由、范围、期限、PR 作者）；无豁免被拒、过期豁免被拒、有效豁免通过，各 1 例。D4：`cargo xtask check` 包含形式化步骤，`--skip-formal` 时摘要记 NOT_RUN，CI 不接受跳过形式化步骤的检查结果（DR42）。D5：main 上 1 次 VERIFIED 收据的链接写入历史记录。 | 证明内容（各 V 任务）；结论复用（目标全集的形式化条目）；runner 注册（`krepi/0.1/F00/T02`） | S；1 PR，完整门 ≤2 次 |

## 功能与证明的对应

功能侧与证明侧按各自任务行分别关闭，不设联合关闭；F 任务把新入口写进组件契约并标 OPEN，V 任务以对应 F 任务为前提。下表中 0.1 没有证明目标的入口保持 OPEN，由后续阶段的 V 里程碑或声明中的 OPEN 列表承接。

| 范围 | 功能任务 | 证明任务 |
| --- | --- | --- |
| 对象表、容量、代次、配额与事务 | `krepi/0.1/F03/T00` | `krepi/0.1/V00/T01` |
| capability、IPC、通知与 wait set | `krepi/0.1/F03/T01`、`krepi/0.1/F03/T02`、`krepi/0.1/F03/T03` | `krepi/0.1/V00/T02` |
| SVC 分派与装载复验 | `krepi/0.1/F04/T00`、`krepi/0.1/F04/T02` 的新增操作号 | `krepi/0.1/V00/T03` |
| 发布 profile 与声明 | `krepi/0.1/F04/T04` | `krepi/0.1/V00/T04` |
| 启动原语、页表、调度、服务、VM 对象与 Pi 5 平台 | `krepi/0.1/F02/T00`–`krepi/0.1/F02/T03`、`krepi/0.1/F03/T04`、`krepi/0.1/F04/T01`、`krepi/0.1/F04/T03` | 0.1 没有证明目标，入口为 OPEN |

## 推进队列

本表是 0.1 唯一的排序来源（TS-17）。活动位是自上而下前 3 个可执行条目：未 COMPLETE，未因停止条件（TS-07、TS-11）或负责人暂停记为 BLOCKED，且验收依赖已全部 COMPLETE。依赖未满足的条目不占活动位，依赖关闭后按位次进入。同时处于 IN PROGRESS 的任务只能在活动位上；每项的验收依赖都已 COMPLETE 或排在它前面。一次工作只处理一个活动任务，负责人另行指定的除外。调整顺序、插入或删除条目是计划变更，同一 PR 更新状态页的"下一步"。

| 位次 | Task ID | 目标 |
| --- | --- | --- |
| 1 | `krepi/0.1/F00/T00` | 三个仓库的初始提交 |
| 2 | `krepi/0.1/F00/T01` | 固定工具链与 `cargo xtask check` |
| 3 | `krepi/0.1/F01/T00` | 威胁模型与完整性策略 ADR |
| 4 | `krepi/0.1/F01/T01` | 对象、ABI 与 VM 模型 ADR |
| 5 | `krepi/0.1/F01/T06` | SMP 规则与可证明 Rust 子集 |
| 6 | `krepi/0.1/F00/T02` | 三仓 CI 与分支保护 |
| 7 | `krepi/0.1/F00/T03` | QEMU 运行器、串口采集与收据库 |
| 8 | `krepi/0.1/V00/T00` | 证明工程布局与工具 |
| 9 | `krepi/0.1/F02/T00` | aarch64 原语与 QEMU virt 启动 |
| 10 | `krepi/0.1/F01/T02` | 进程模型、POSIX 架构与基线清单 |
| 11 | `krepi/0.1/F01/T03` | 存储架构与设备信任模型 ADR |
| 12 | `krepi/0.1/F02/T01` | FDT、物理内存与页表 |
| 13 | `krepi/0.1/F00/T04` | Pi 5 HIL 与版本登记表 |
| 14 | `krepi/0.1/V00/T05` | required 证明门进入 CI |
| 15 | `krepi/0.1/F00/T05` | 已知失败台账与收据规则 |
| 16 | `krepi/0.1/F02/T02` | Pi 5 启动与板级诊断 |
| 17 | `krepi/0.1/F03/T00` | 对象表、容量、配额与写集事务 |
| 18 | `krepi/0.1/F03/T01` | capability 表与撤权排空 |
| 19 | `krepi/0.1/F03/T04` | 预算调度 |
| 20 | `krepi/0.1/V00/T01` | 对象核心证明目标 |
| 21 | `krepi/0.1/F03/T02` | IPC 与同步预算转借 |
| 22 | `krepi/0.1/F03/T03` | 通知、超时与 wait set |
| 23 | `krepi/0.1/F04/T00` | SVC 分派表与 v1 操作号清单 |
| 24 | `krepi/0.1/F04/T02` | EL0 创建授权 |
| 25 | `krepi/0.1/F04/T03` | 单线程 VM 对象 |
| 26 | `krepi/0.1/F04/T01` | 常驻 root 与四个服务 |
| 27 | `krepi/0.1/V00/T02` | capability、IPC 与等待证明目标 |
| 28 | `krepi/0.1/V00/T03` | SVC 分派与装载校验证明目标 |
| 29 | `krepi/0.1/F05/T00` | CRT、应用入口与 SDK |
| 30 | `krepi/0.1/F02/T03` | PCIe/RP1 链路与交接基线 |
| 31 | `krepi/0.1/F04/T04` | 发布 profile 与栈界 |
| 32 | `krepi/0.1/F05/T01` | 切片程序在 QEMU 与 Pi 5 运行 |
| 33 | `krepi/0.1/F06/T00` | Job 服务 v0 |
| 34 | `krepi/0.1/F06/T01` | R03 System 侧收据 |
| 35 | `krepi/0.1/V00/T04` | 首个声明 profile 与可信基 |
| 36 | `krepi/0.1/F01/T04` | GUI、显示、输入与连接方式 ADR |
| 37 | `krepi/0.1/F01/T05` | 电源管理架构 ADR |
