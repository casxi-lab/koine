# krepi 交付计划

项目键 `krepi`，显示名 `casξ · krepi`，实现仓库 `casxi-lab/krepi`。krepi（κρηπίς，神庙台基）是 casξ 的操作系统：AArch64 上用 Rust 编写的微内核、QEMU virt 与 Raspberry Pi 5 的板级支持、EL0 驱动与服务、用户态库与 SDK，以及内核的形式化验证。负责人于 2026-11-03 决定重新立项（[ADR-0017](../docs/decisions/0017-krepi-refoundation.md)，过程见 [重新立项记录](../progress/history/krepi/2026-11-03-refoundation.md)）：原 System 计划整体冻结归档，代码在新仓库重建。里程碑按版本阶段编号，每个阶段有自己的计划页与状态页；当前状态从 [0.1 阶段状态](../progress/projects/krepi-0.1.md) 进入。

## 项目边界

- **交付范围**：EL1 内核机制、板级支持、EL0 驱动与服务、用户态标准库与 SDK、系统集成，以及内核的规格、证明与发布声明。CAS 数学、UI 交互、语言引擎源码及其组件测试归各自仓库。
- **仓库**：`casxi-lab/krepi` 是实现仓库。旧仓库 `erthoaers/casxi-system` 冻结：在 main@ec8305c 打注释标签 `legacy/2026-11-03`，README 与 AGENTS.md 顶部加冻结说明（走 PR）。旧树只作参考与搬运来源，不再接受改动。搬运进 krepi 的代码在 krepi 重新测试，需要证明的部分重新证明；旧树的收据与证明只说明旧树，不作为 krepi 的证据。
- **旧计划**：System 计划（system/M00–M20、system/V00–V09，226 个任务行）冻结在 [计划归档](archive/system.md) 与 [状态页归档](../progress/archive/system.md)，不再新增或修改定义。旧编号只用于引用历史，旧新对照见 [krepi 旧编号对照](krepi-id-migration.md)。
- **随重新立项取消的工作**：`system/M20/T05`–`system/M20/T08`，[ADR-0013](../docs/decisions/0013-system-rust-test-tooling.md) 决策 6 的生态审计暂停，`system/M07/T00` 与 `system/M14/T00` 的审计登记。审计记录留在旧树，实现任务开工时才按需查阅，只产出 KNOWN、HANDOFF、UNKNOWN 记录（TS-12）。`system/M20/T04` 已于 2026-11-03 关闭。
- **文档语言与角度**：krepi、kosmo、kalyx 三个仓库的 README 与文档用英文，从使用者角度写：产品是什么、能做什么、当前状态（如实，不夸大）、怎样构建运行（只写真实可执行的命令）、文档入口。实现仓库文档不写 agent 过程、里程碑编号或历史台账；这些内容只写在本仓库。

## 里程碑编号

| 层次 | 形式 | 例子 | 说明 |
| --- | --- | --- | --- |
| 阶段里程碑 | `krepi/<阶段>/<主线><序号>` | `krepi/0.1/F00`、`krepi/0.1/V00` | 阶段取 minor 版本；主线 F 为功能、V 为形式化验证、P 为性能；每个阶段各自从 00 编号 |
| 阶段任务 | `krepi/<阶段>/<主线><序号>/T<序号>` | `krepi/0.1/F00/T02` | 每个里程碑内从 T00 编号 |
| 实现中发现的需求 | DR01–DR48 | DR11 | 即 2026-11-03 计划复核报告的 D01–D48，定义在 [目标全集](krepi-target-scope.md) |
| 待负责人决定 | OD-K01 起 | OD-K02 | 登记在当前阶段状态页，0.1 见 [待负责人决定](../progress/projects/krepi-0.1.md#待负责人决定) |
| 归档编号 | system/M00–M20、system/V00–V09 | `system/M04/T07` | 冻结，只用于引用历史 |

显示名带阶段，例如 `0.1/F00 · 仓库与工程基座`，任务标题相应写作 `0.1/F00/T02`。计划、状态页与历史记录中的编号一律写完整形式（`krepi/0.1/F00/T02`）。

- **阶段归属**：里程碑属于其编号中的阶段，在该阶段关闭。到下一阶段仍未完成的工作，在新阶段另建里程碑并在状态页写明来源，不改原编号，也不把原里程碑改写为已完成。
- **依赖方向**：依赖只指向同一阶段或更早阶段的里程碑与任务。功能与形式化验证任务不依赖性能任务。
- **编号不复用**：同一阶段内编号不重复，取消的编号不再分配；归档编号冻结，不分配给新工作。一次实验、提交或新对话不会自动产生里程碑。
- **文件位置**：项目总则为本页；阶段计划为 `plans/krepi-<阶段>.md`，状态页为 `progress/projects/krepi-<阶段>.md`；目标全集为 [plans/krepi-target-scope.md](krepi-target-scope.md)，不分配编号；旧编号对照为 [plans/krepi-id-migration.md](krepi-id-migration.md)。编号、依赖与状态值由文档检查脚本校验。

## 阶段

| 阶段 | 主题 | 对应跨项目阶段 | 阶段门 | 计划与状态 |
| --- | --- | --- | --- | --- |
| 0.1 | 地基、常驻系统与首个应用 | R01 收尾、R03 | R03 System 侧收据在发布 profile 镜像上取得（冷启动不读串口进入常驻 root，主机/QEMU/Pi 5 逐字节一致）；main 上 CI 与 required 证明门为绿；Pi 5 夜间 HIL 回归为绿；首个声明 profile 与可信基清单入库 | [0.1 阶段计划](krepi-0.1.md)、[0.1 阶段状态](../progress/projects/krepi-0.1.md) |
| 0.2 | 通用机制、多核与交互设备 | R04 | R04 System 侧收据；QEMU 4 vCPU 与 Pi 5 四核合并镜像冻结回归；Python 与 Lean 首个样例在 Pi 5 运行 | [目标全集](krepi-target-scope.md)，未实例化 |
| 0.3 | 可持续整机 | R05、R06 | R05/R06 System 侧收据；首个发布声明（写明 SMP 与设备合并镜像是否在范围内）；CAP-18、CAP-19、CAP-23 验收 | [目标全集](krepi-target-scope.md)，未实例化 |
| 0.4 | 开放平台 I：原生生态 | — | 原生 POSIX 矩阵全 PASS（在合并镜像上）；CAP-13、CAP-21 完整验收；整机流程 4（编程与证明） | [目标全集](krepi-target-scope.md)，未实例化 |
| 0.5 | 开放平台 II 与 1.0 门 | — | Linux 矩阵全 PASS；CAP-14–17、CAP-20 的 System 侧验收；1.0 联合验收与四条整机流程 | [目标全集](krepi-target-scope.md)，未实例化 |

0.2–0.5 只写进目标全集，内容取自 2026-11-03 计划复核报告第 4 节的里程碑明细，报告的阶段号整体减 0.1（报告的 0.3 即此处 0.2，依此类推）。这些阶段不分配编号，阶段开始时按 [目标全集与里程碑实例化](#目标全集与里程碑实例化) 建立里程碑。

## 规则

### 任务行与执行

[任务边界与防扩张规则](../docs/governance/task-scoping.md) 的 TS-01–TS-19 适用于 krepi 的全部任务。任务表为六列：Task ID、交付物、验收依赖、完成判据、不含、预算，写法见 [任务行](../docs/governance/task-scoping.md#任务行)。任务行就是该任务的全部范围；本页、阶段计划的其他段落、状态页、提案与历史记录都不给任务增加交付物或判据（TS-01）。

- **判据**：按 D1–D6 编号，每条有限、可判定；需要集合时写冻结清单（清单文件 @ 提交，共 N 项）。开工记录冻结后分母只减不增，判据不删、不放宽（TS-02、TS-06）。
- **预算**：S 为 1 个 PR，M 不超过 4 个，L 不超过 8 个；形式化任务另写完整门运行次数上限，默认 2 次。预算用尽、连续 2 批没有勾选判据或出现其他停止条件时，停止、记 BLOCKED 并上报（TS-03、TS-07）。"决策"类任务交付比较提案（casxi-build `docs/proposals/`，每项 ≤3 个候选）与负责人 ADR，按 casxi-build 的 PR 计；只记录负责人决定的 ADR PR 不计入预算。
- **阶段内全为完整任务行**：当前阶段的任务行都按 TS 规则写完整判据，不设纲要行（TS-04 的纲要只在实例化之前存在于目标全集，不进任务表）。
- **功能与证明分开关闭**：F 任务按自身判据关闭；新增内核入口时，F 任务在组件的 `requirements.md` 与 `contract.md` 中登记入口与错误码并把义务标为 OPEN，这就是 TS-13 所说的入口提案。规格、证明与门由 V 任务交付；V 任务不改功能行为，发现的实现缺陷登记为 F 侧任务（TS-13）。
- **条文对应**：TS 规则中指向 System 的部分按以下对应理解：
  - "System 项目页"的发现登记与决策表，指当前阶段状态页的 [发现登记](../progress/projects/krepi-0.1.md#发现登记) 与 [待负责人决定](../progress/projects/krepi-0.1.md#待负责人决定)；
  - M 任务与 V 任务，指 F 任务与 V 任务；
  - TS-07 第 5 项中"以工具或后端为交付物的 V07、V08 任务"，指交付物是证明工具的 V 任务（0.1 为 `krepi/0.1/V00/T00`）；
  - TS-11 中"Pi 5 特有问题转到 M04、M16 或 M17 的任务"，改为登记发现；
  - 迁移对照指 [krepi 旧编号对照](krepi-id-migration.md)。
  - [以证明约束功能开发](../docs/governance/proof-development.md) 的条文与 [触发检查](../docs/governance/proof-development.md#触发检查) 中点名的 system 任务：新建的 S 级重验或再资格任务行建在当前阶段的 V 里程碑；操作号登记的检查指 `krepi/0.1/F04/T00` D2 的清单一致性检查；unsafe 站点清单检查在目标全集 0.2「SMP 内核与合并镜像」交付，交付前由 PR 审查核对；并发契约指 `krepi/0.1/F01/T06` 的 SMP 设计规则；Pi 5 固件升级后的复验按护栏 7 以 `krepi/0.1/F00/T04` 的版本登记表为准，新任务行建在当前阶段的 F 里程碑。

### 护栏

1. 扩张范围的 ADR 在同一次提交里更新目标全集与覆盖矩阵；没有落点的需求不合入。
2. 一个任务收到的跨里程碑移交超过 3 项时，下一次计划变更必须拆分它；"不含"列只能指向本阶段或下一阶段已登记的任务，或目标全集条目。
3. 每个里程碑的退出门写明它关闭或部分关闭的需求编号（CAP、IF、DR）。
4. 只认 CI 或 HIL 产出、入库可取的收据。`krepi/0.1/F00/T02` 关闭之前结案的任务（`krepi/0.1/F00/T00`、`krepi/0.1/F00/T01` 与只改 casxi-build 的决策任务）以合并提交与历史记录关闭；此后实现仓库任务的关闭收据只取 CI 运行与 HIL 运行的产出，`krepi/0.1/F00/T05` 把这条规则写进 krepi 的检查。
5. 单镜像原则：每块板一个镜像承载全部产品功能，产品 profile 之间不允许编译期互斥（DR20）；需要互斥时先在同一镜像里做窄切片。
6. 进入证明目标的模块使用可证明的 Rust 子集，写法清单与处理方式见 `krepi/0.1/F01/T06`（DR34）。
7. 固件与实验台登记：EEPROM、BL31、固件版本与实验台配置写进版本登记表；每份 Pi 5 收据引用登记表的一行，升级即触发复验（DR16、DR17）。
8. 测试与时间无关：测试不依赖 CPU 速度或固定 icount，时间片、超时与自旋上限按平台参数化（DR45）。
9. 每次计划变更由脚本检查依赖图的环、链深与暂停任务的下游数量。
10. 状态从收据派生：状态页只写判据勾选、批次与收据链接；计划只写范围与顺序，不写实时门状态。

## 依赖

任务表的"验收依赖"列只列真实前置的完整 ID；开工前这些依赖必须全部 COMPLETE（TS-06）。引用整个里程碑表示其全部任务完成，引用具体任务只需要该切片。阶段计划的"推进队列"是唯一的排序来源（TS-17），每一项的验收依赖都已 COMPLETE 或排在它前面；调整顺序、插入或删除条目是计划变更，同一 PR 更新状态页的"下一步"。

工程基座（CI、QEMU 运行器、HIL、收据规则）在推进队列中排在实现任务之前。实现任务执行时发现依赖列之外的前置（例如所需的运行器尚未交付），按 TS-07 第 4 项停止上报，不在当前任务里补建。

## 目标全集与里程碑实例化

[目标全集](krepi-target-scope.md) 以需求编号为键（CAP、IF、DR），列出尚未排进阶段的全部工作及其计划阶段，不分配编号，也不写成纲要任务行。

1. **实例化**：一个阶段开始时，从目标全集中计划在该阶段的条目建立里程碑与完整任务行，写进新的 `plans/krepi-<阶段>.md`，同一提交在目标全集中把这些条目标为已实例化并写明里程碑编号，同时更新覆盖矩阵。
2. **退出门**：每个里程碑的退出门写明关闭或部分关闭的需求编号；部分关闭时写明剩余部分在目标全集中的条目。
3. **未完成工作**：阶段结束时未完成的范围，在下一阶段另建里程碑并写明来源，原里程碑不改号、不改写为完成。
4. **范围变更**：扩大或缩小目标全集的 ADR 在同一提交里更新目标全集与覆盖矩阵（护栏 1）。

## 功能验收的共同要求

- **环境分列**：主机测试、QEMU 与 Pi 5 结果分别记录，一种通过不替代另一种；固定 icount 不换算为真机速度。通用机制先在 QEMU virt 验收，Pi 5 结果只由 HIL 运行取得，收据引用版本登记表行。
- **搬运带移植记录**：从 `legacy/2026-11-03` 搬运代码、测试或数据的每次改动附移植记录，写明来源路径与提交、改动、带过来的测试、行为变化与不带过来的部分（格式见 krepi `docs/conventions/porting.md`）。旧树的串口触发诊断控制器、Cargo feature profile 与 Python 工具不搬运。
- **重写的部分**：对象、capability、IPC、等待、调度、执行、SMP、VM、ABI 与 root 按新的对象存储与事务模型重写，旧树的主机测试作为测试向量，规则写成组件的需求与契约条款。
- **测试语言**：测试与工具只用 Rust，经 `cargo test` 与 `cargo xtask check` 运行。
- **按多核设计**：每份状态都标为每 CPU、每线程、每进程或共享，单核执行的阶段也一样。

## 形式化验证的组织

形式化验证的规格、证明、模型与文档组织参照 casxi-cas（[CAS 形式化验证契约](../docs/architecture/cas-formal-verification.md)）：

| 位置（krepi 仓库） | 内容 |
| --- | --- |
| `docs/domains/<domain>/README.md` | 该主题域的目标全集 |
| `docs/domains/<domain>/<component>/` | 组件四份文档：`requirements.md`、`contract.md`、`specification.md`、`proof.md` |
| `docs/features/<area>/<feature>.md` | 带元数据块的功能文档 |
| `docs/formal-verification.md` | 布局、工具、命令、收据与可信边界 |
| `verification/toolchain.json`、`verification/tooling/` | 固定工具版本与经审查的工具补丁 |
| `verification/` 下的 Lake 工程 | `Krepi/Spec`、`Krepi/Proofs`、`Krepi/Models`、`Krepi/Qualification` |
| `verification/externals/<Module>/` | 经审查的外部声明 |
| `verification/targets.json`、`models.json`、`legacy.json` | 证明目标、模型与无证明生产函数的注册表 |
| `verification/qualification/` | 工具资格用例 |
| `cargo xtask formal …` | 工具准备、资格回归、证明门、注册表检查、影响分析与清单 |

- **需求与契约先行**：实现一个组件的 F 任务先写组件的 `requirements.md` 与 `contract.md`；V 任务由它们写出 Lean 规格（`specification.md`），不由实现或生成定义反推。
- **同源输入**：证明对象是 krepi 的生产源码经 Charon 和 Aeneas 生成的定义；不手写镜像实现，不手改生成物。
- **负例与收据**：每个目标有使定理失败的源码变异；源码、规格、工具或依赖变化后取得绑定当前输入的新收据。
- **范围诚实**：每个阶段的声明写明已验证的特权入口、可信基与 OPEN 义务；新增内核入口在同一阶段有对应的 V 任务，或在组件契约中登记为 OPEN。工具缺口不转为可信项。
- **与 CAS 共用工具**：固定工具版本尽量与 casxi-cas 相同，工具资格的结论两边可以对照；证明对象、目标登记与收据分别保存在各自仓库。
- **旧证明不迁移**：旧树的证明只说明旧树代码；搬进 krepi 的模块对照 krepi 组件契约重新证明。

## 跨项目关系

- **kalyx（`casxi-lab/kalyx`，κάλυξ，CAS 库）**：先建骨架。CAS 代码与完整 git 历史仍在 `erthoaers/casxi-cas`，在 CAS 当前阶段（cas/0.5）关闭或负责人另行决定时整体迁入 kalyx，迁入后 casxi-cas 冻结（时点见 OD-K06）。迁移前 CAS 的编号（cas/0.5/…）与 [CAS 交付计划](cas.md) 不变。`krepi/0.1/F06/T01` 按 [submodule 规则](../docs/governance/submodules.md) 锁定 CAS 的精确提交，让 CAS 作为普通 EL0 程序在 krepi 上运行。
- **kosmo（`casxi-lab/kosmo`，κόσμος，UI 与外壳）**：与 krepi 同时初始化。R04 的交互闭环使用 kosmo，krepi 侧的落点在目标全集 0.2「R04 交互闭环」。
- **跨项目阶段**：[路线图](roadmap.md) 的 R01 在 0.1 收尾，R03 在 0.1 交付 System 侧收据，R04 在 0.2，R05 与 R06 在 0.3；0.4、0.5 的开放平台没有对应的 R 阶段。
- **只登记、不建仓的产品名**：整机与总品牌 casξ；绘图 kamp（casxi-plot）；形式化工作台 krino（casxi-proof）；动态几何 kyklo（仓库未定）。casxi-hardware、casxi-mechanical 的建仓时间随 R04、R05 器件选型决定（OD-K03）。
