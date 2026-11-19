---
kind: adr
date: 2026-11-03
status: partially-superseded
projects: [krepi, system]
relations:
  - {type: revises, adr: ADR-0002, part: "仓库前缀规则"}
  - {type: partially-supersedes, adr: ADR-0013, part: "决策 6 的生态审计暂停"}
  - {type: supplements, adr: ADR-0015}
  - {type: supplements, adr: ADR-0016}
  - {type: extends, adr: ADR-0001}
basis: [progress/history/krepi/2026-11-03-refoundation.md]
---

# ADR-0017：System 重新立项为 krepi

- 日期：2026-11-03（America/Los_Angeles）。
- 状态：已采纳；编号规则、阶段索引与护栏见 [krepi 项目总则](../../plans/krepi.md)，0.1 阶段的里程碑、任务与推进队列以 [krepi 0.1 计划](../../plans/krepi-0.1.md) 为准，执行状态与待负责人决定事项以 [krepi 0.1 状态](../../progress/projects/krepi-0.1.md) 为准。
- 后续变更：2026-11-03 [ADR-0018](0018-krepi-0.1-plan-change.md) 修订决策 9 的待决定事项、决策 10 中 0.1 的阶段门、决策 11 的里程碑数与任务数和决策 12 的护栏，在决策 3 的命名规则之外登记一个例外（私有库 `casxi-lab/krepi-hil`），复核条件中“自托管 CI runner（OD-K01）无法落实”一条由 ADR-0018 的复核条件取代。2026-11-06 [ADR-0024](0024-kalyx-refoundation.md) 修订决策 3 中 CAS 迁入 kalyx 的安排。2026-11-08 [ADR-0029](0029-kamp-krino-kyklo-repositories.md) 修订决策 4：kamp、krino、kyklo 在 `casxi-lab` 下建仓。原文保留决策历史，正文不改。2026-11-16 [ADR-0052](0052-krepi-long-term-plan.md) 按负责人的决定修订决策 10 中 0.2 至 0.5 的阶段表与阶段门：0.1 之后改为十版（0.2 至 0.9、1.0 与条件版本 1.1），门按七类写，门项见 ADR-0052 决策 4；复核条件中定在“krepi 0.1 阶段门达成、实例化 0.2 之前”的那次复核由 ADR-0052 提前作出，0.1 阶段门达成时另做增量复查（ADR-0052 决策 1 至 4）。0.1 一行不变；原文保留决策历史，正文不改。
- 依据：负责人审阅 2026-11-03 的 System 全计划复核（过程见 [重新立项记录](../../progress/history/krepi/2026-11-03-refoundation.md)）后，在本会话中作出九项决定，即下文决策 1–9。负责人先选定复核报告的做法 A，随后决定“就用新库 krepi 吧，放到 casxi-lab 组织下，也初始化 ui 库 kosmo 和 cas 库 kalyx”，要求写 README 与文档时“用 user facing 的角度”，形式化验证的规格、证明、模型以及文档的组织格式“参照一下现有 casxi-cas 库”，并把 legacy/新库迁移以及按版本规划的 milestones 安排落实记录下来。
- 关系：修订 [ADR-0002](0002-casxi-name.md) 的仓库前缀规则（决策 3）；取代 [ADR-0013](0013-system-rust-test-tooling.md) 决策 6 的生态审计暂停，以及 system/M20 的剩余任务 T05–T08。补充 [ADR-0015](0015-system-plan-gap-closure.md) 与 [ADR-0016](0016-system-task-scoping.md)：[任务边界与防扩张规则](../governance/task-scoping.md) TS-01–TS-19 继续适用于 krepi 的全部任务。[ADR-0001](0001-multi-repository.md) 的多仓组织扩展到 GitHub 组织 casxi-lab：krepi、kosmo、kalyx 建在该组织下；`erthoaers/casxi-system` 冻结，`erthoaers/casxi-cas` 在迁入 kalyx 之前照常开发。

## 背景

复核核查了 System 计划的 31 个里程碑（已结案的 M00–M03，以及 M04–M20、V00–V09 共 27 个）和 226 个任务行。已细化的 45 个任务基本合理，问题出在计划结构和代码基座上：

1. **远期范围堆积。** 226 行中 122 行是纲要（54%）。细化任务的“不含”列多半把范围移交给纲要行，8 个任务各收到 6–8 项跨里程碑移交，最多的 system/M10/T02 与 system/V09/T00 各 8 项。只有 2 行直接引用 CAP 编号；27 个里程碑中有 11 个的退出条件只写“本节任务全部 COMPLETE”。
2. **基座与决策靠后。** casxi-build、casxi-system、casxi-cas 三个仓库都没有 CI；CI 与固定工具链排在推进队列第 27、28 位；OD-01–OD-32 共 32 项等负责人决定。
3. **依赖链长。** 只计未完成任务、含自身，R03 串口 CAS（system/M09/T04）的依赖深度为 7 层，全平台联合验收（system/M14/T07）为 16 层。system/M08/T04、system/M16/T02 与 system/M15/T13 之间有一个环（OD-09）。R03 还经 system/M07/T05 等待 M20 阶段 2–4 结束。
4. **需求无归属。** 11 类需求没有任务：电源管理、产品屏与键盘、无线连接、小组件运行时、外设控制、电脑伴侣的备份与导出、POSIX 层架构、只读系统映像、VFS、四条整机流程、渲染路径。实现中发现的 48 项技术需求（现编号 DR01–DR48）中，27 项覆盖、5 项已解决、13 项部分覆盖、2 项错位、1 项缺失。
5. **代码基座是演示架构。** EL0 服务只在串口单字节触发的诊断控制器剧本里运行，没有常驻系统；默认镜像带着可由串口触发的自测和故意故障探针。容量写死在 const generic 参数里：`Manager<4, 160>`、`ObjectPool<8, 16>`，另有每进程 32 KiB 堆、512 KiB 映像窗口、启动包不超过 1 MiB。capability、IPC 与通知注册表的变更先把整份 `State` 复制为 `pending`，修改后整体赋回（如 casxi-system 的 `src/capabilities/cleanup.rs`）。`Cargo.toml` 定义 24 个 feature profile，SMP 镜像与 RP1、SD、VirtIO 设备 profile 编译期互斥。已登记的证明约覆盖 0.5% 的特权代码，main 上 required 证明门为 REJECTED。
6. **工具体量。** 复核登记的工具语料（DR41）有 495 个 Python 文件、103,194 行，含 45 个记录校验器；校验器流式读取 49 个固定归档（约 950 MB tar.gz 与 230 MB tar.xz）和 474 个 crate。冻结点 `ec8305c` 仍有 366 个 `.py` 文件、77,182 行（`vendor/` 除外），M20 最多还剩 16 个 PR。

## 决策

1. **计划冻结。** 现行 System 计划（system/M00–M20、system/V00–V09，226 个任务行）整体冻结。计划与状态页已移到 [System 计划归档](../../archive/plans/archive/system.md) 与 [System 状态归档](../../archive/progress/archive/system.md)，引用它们的链接已改写。归档页不再新增或修改任务定义；旧编号只用于引用历史，旧编号的去向见 [旧编号对照](../../plans/krepi-id-migration.md)。
2. **代码重建与旧仓库冻结。** System 代码在新仓库 `casxi-lab/krepi` 重建。产品名 krepi 取自 κρηπίς（神庙台基），是 casξ 的操作系统。`erthoaers/casxi-system` 冻结：在 main@ec8305c 打注释标签 `legacy/2026-11-03`，README 与 AGENTS.md 顶部加冻结说明，经 PR 合入。旧树只作参考与搬运来源，不再接受改动。
3. **kosmo 与 kalyx。** 在 casxi-lab 下同时初始化 UI 与外壳仓库 `kosmo`（κόσμος）和 CAS 仓库 `kalyx`（κάλυξ）。[仓库地图](../governance/repositories.md) 中登记为 `casxi-ui`、尚未创建的 UI 仓库以 kosmo 建立。casxi-lab 下的仓库以产品名命名，不加 `casxi-` 前缀；这修订了 [ADR-0002](0002-casxi-name.md) 的仓库前缀规则，`erthoaers` 下已有的仓库名不变。kalyx 先建骨架；CAS 代码与完整 git 历史仍在 `erthoaers/casxi-cas`，在 CAS 当前阶段 cas/0.5 关闭或负责人另行决定时整体迁入 kalyx，迁入后 casxi-cas 冻结。迁移前 CAS 的编号（cas/0.5/…）、计划与状态页不变。
4. **产品名。** 整机与总品牌为 casξ。另登记三个名称，只登记，不建仓：绘图 kamp（仓库地图候选 `casxi-plot`），形式化工作台 krino（候选 `casxi-proof`），动态几何 kyklo（仓库未定）。
5. **新仓库文档。** krepi、kosmo、kalyx 的 README 与文档用英文，从使用者角度写：产品是什么、能做什么、当前状态、怎样构建运行、文档入口。当前状态如实写，不夸大；构建与运行只写真实可执行的命令。实现仓库文档不写 agent 过程、里程碑编号或历史台账，沿用 [实现仓库文档规则](../../CONTRIBUTING.md#实现仓库文档与初始化要求)。
6. **形式化组织参照 casxi-cas。** krepi 的规格、证明、模型与文档按 casxi-cas 的方式组织：
   - `docs/domains/<domain>/README.md` 写该领域的目标全集；每个组件目录有 `requirements.md`、`contract.md`、`specification.md`、`proof.md` 四份文档；
   - 功能文档为 `docs/features/<area>/<feature>.md`，带元数据块；总说明为 `docs/formal-verification.md`；
   - `verification/` 下设 `toolchain.json`、`tooling/`、Lake 工程、`Krepi/Spec`、`Krepi/Proofs`、`Krepi/Models`、`Krepi/Qualification`、`externals/<Module>/`、`targets.json`、`models.json`、`legacy.json` 与 `qualification/`；
   - 命令族为 `cargo xtask formal …`。

   布局与工具由 krepi/0.1/V00/T00 从 casxi-cas 与 legacy 搬运；krepi/0.1/F00/T00 只建形式化注册表的空骨架。
7. **取消的工作。** 随重新立项取消：system/M20 的剩余任务 T05–T08，ADR-0013 决策 6 的生态审计暂停，system/M07/T00 与 system/M14/T00 的审计登记任务。审计记录留在旧树，按需查阅；此后审计只在实现任务开工时做，只产出 KNOWN、HANDOFF、UNKNOWN 记录。system/M20/T04 已于 2026-11-03 关闭。
8. **项目键与编号。** 新项目键为 `krepi`，显示名 `casξ · krepi`。编号按版本阶段，规则与 CAS 自 0.5 起的规则相同：
   - 里程碑 `krepi/<阶段>/<主线><序号>`，主线 F 为功能、V 为形式化验证、P 为性能；任务 `krepi/<阶段>/<主线><序号>/T<序号>`；
   - 项目总则 `plans/krepi.md`；阶段计划 `plans/krepi-<阶段>.md`；状态页 `progress/projects/krepi-<阶段>.md`；目标全集 `plans/krepi-target-scope.md`，不分配编号；旧编号对照 `plans/krepi-id-migration.md`；
   - 依赖只指向同阶段或更早阶段；未完成的工作到下一阶段另建里程碑，不改旧编号；编号不复用。
9. **需求与待决定事项的编号。** 实现中发现的需求编号为 DR01–DR48，即复核报告的 D01–D48，定义在 [目标全集](../../plans/krepi-target-scope.md)。待负责人决定事项从 OD-K01 起编号，登记在 0.1 状态页。0.1 阶段登记 OD-K01–OD-K07：CI runner 与三仓分支保护，构建系统与固定工具链版本，R04 与 R05 的器件选型时间，0.2 的线程运行时建在 newlib 上还是直接做静态 glibc，Linear 恢复同步还是明确停用，kalyx 迁移时点（默认 cas/0.5 关闭时），三个新仓库的许可证。
10. **版本阶段。** krepi 按以下五个阶段规划：

    | 阶段 | 主题 | 对应跨项目阶段 | 阶段门 |
    | --- | --- | --- | --- |
    | 0.1 | 地基、常驻系统与首个应用 | R01 收尾、R03 | R03 System 侧收据在发布 profile 镜像上取得（冷启动不读串口进入常驻 root，主机/QEMU/Pi 5 逐字节一致）；main 上 CI 与 required 证明门为绿；Pi 5 夜间 HIL 回归为绿；首个声明 profile 与可信基清单入库 |
    | 0.2 | 通用机制、多核与交互设备 | R04 | R04 System 侧收据；QEMU 4 vCPU 与 Pi 5 四核合并镜像冻结回归；Python 与 Lean 首个样例在 Pi 5 运行 |
    | 0.3 | 可持续整机 | R05、R06 | R05/R06 System 侧收据；首个发布声明（写明 SMP 与设备合并镜像是否在范围内）；CAP-18、CAP-19、CAP-23 验收 |
    | 0.4 | 开放平台 I：原生生态 | — | 原生 POSIX 矩阵全 PASS（在合并镜像上）；CAP-13、CAP-21 完整验收；整机流程 4（编程与证明） |
    | 0.5 | 开放平台 II 与 1.0 门 | — | Linux 矩阵全 PASS；CAP-14–17、CAP-20 的 System 侧验收；1.0 联合验收与四条整机流程 |

    0.2–0.5 只写进目标全集，内容取复核报告第 4 节的里程碑，阶段号整体减 0.1（报告的 0.3 即此处的 0.2，依此类推）；这些阶段不分配编号，阶段开始时再实例化。
11. **0.1 阶段。** 0.1 有 8 个里程碑、37 个任务，编号固定：F00 仓库与工程基座，F01 架构与安全基线（决策），F02 启动与平台搬运（QEMU virt 与 Pi 5），F03 内核对象核心（新存储与事务模型，按多核设计），F04 常驻 root 与 ABI v1，F05 原生 SDK 与静态运行时，F06 作业服务与 R03，V00 证明工程与首批目标。预算 S 为 1 个 PR，M 不超过 4 个，L 不超过 8 个；决策类任务交付比较提案（每项不超过 3 个候选）与负责人 ADR。对象核心 F03/T00 采用启动时确定的容量配置（默认不少于 64 个进程、256 个线程），事务按写集提交，不复制整份状态。推进队列是唯一排序来源，活动位是自上而下前 3 个可执行条目。
12. **护栏。** 沿用 TS-01–TS-19，另加以下十条，写进项目总则的“规则”：
    1. 扩张范围的 ADR 在同一次提交里更新目标全集与覆盖矩阵；
    2. 一个任务收到的跨里程碑移交超过 3 项时，下一次计划变更必须拆分；“不含”列只能指向本阶段或下一阶段已登记的任务，或目标全集条目；
    3. 每个里程碑的退出门写明它关闭的需求编号（CAP、IF、DR）；
    4. 只认 CI 或 HIL 产出、入库可取的收据；
    5. 单镜像原则：产品 profile 之间不允许编译期互斥；
    6. 进入证明目标的代码使用可证明的 Rust 子集；
    7. 固件与实验台版本登记，Pi 5 收据引用登记项；
    8. 测试与时间无关，不依赖 CPU 速度或固定 icount；
    9. 依赖图在每次计划变更时由脚本检查环与链深；
    10. 状态从收据派生。
13. **搬运分类。** legacy `src/` 的各区域按 krepi 的搬运约定（krepi 仓库 `docs/conventions/porting.md`）分三类：
    - **搬运**：`src/arch`、`src/board`、`src/mmu`、`src/fdt`、`src/memory`、`src/loader`、`src/crt`、`src/drivers`、`src/services`、`src/platform`。代码连同测试按 krepi 的布局与约定改写后搬入。
    - **重新设计**：`src/objects`、`src/capabilities`、`src/ipc`、`src/waits`、`src/notifications`、`src/scheduler`、`src/execution`、`src/smp`、`src/vm`、`src/abi`、`src/root`。保留规则、不变式与测试，代码按新的对象存储、事务模型与多核设计重写；主机测试作为新代码的测试向量。
    - **退役**：`src/user` 下由串口触发的诊断控制器、Cargo feature profile、Python 工具，不搬运。

    未列出的区域在第一次从中取代码的变更里分类；legacy 工具 crate 的 qemu、serial、serial_capture、receipt、elf、sha 模块随测试搬运（krepi/0.1/F00/T03）。每次搬运在同一变更中写移植记录，来源固定为标签 `legacy/2026-11-03` 指向的提交。旧树的测试、证明与实机收据不作为 krepi 的证据；搬运后的模块在 krepi 中重新测试，需要证明的重新证明。

## 未改变的事项

- 本 ADR 不修改 [产品能力目录](../product/capabilities.md) 与 [接口清单](../architecture/interfaces.md)；它们在 krepi 中的落点见目标全集。
- 归档页中的历史结论（PASS、QUALIFIED、FAILED）原样保留，不撤销，也不计为 krepi 的验收。
- CAS 迁入 kalyx 之前，cas/0.5 的编号、计划与状态页不变。
- TS-01–TS-19 的内容不变，适用范围扩到 krepi。
- Linear 远程仍未同步，处理方式待 OD-K05 决定。

## 后果与取舍

复核报告推荐的是做法 C：保留已结案、进行中和已细化的任务编号，只把 122 个纲要行迁入目标全集，理由是问题几乎都出在纲要行上。负责人选择了做法 A，并决定代码一并重建。

代价：报告列出的做法 A 的代价都要承担，包括 226 行全部重写，进行中与已细化的任务换编号，历史收据、状态页与 Linear 映射需要迁移，重写期间推进停顿。代码重建又加了两项：旧树的 QEMU 与 Pi 5 收据要在 krepi 镜像上重新取得，证明要对新代码重做；从空仓库起算，0.1 的 R03 收据任务 krepi/0.1/F06/T01 的依赖深度为 11 层（含自身），旧计划同口径为 7 层。阅读 2026-11-03 之前的记录时，要经旧编号对照把 system/… 编号对应到 krepi 编号或目标全集条目。kalyx 迁入之前，CAS 在 casxi-cas 开发，kalyx 只有骨架。

收益：远期范围写在目标全集，不再占用任务行；每个阶段的里程碑在本阶段关闭，依赖不指向更晚的阶段。固定工具链与 `cargo xtask check`（F00/T01）在 0.1 推进队列第 2 位，CI 与分支保护（F00/T02）在第 6 位，required 证明门进入 CI（V00/T05）在第 14 位。架构与安全决策（F01）排在依赖它们的机制之前。对象核心（F03）一开始就按启动时确定的容量、写集提交和多核设计。单镜像原则不允许产品 profile 编译期互斥，旧树中 SMP 与设备 profile 的互斥是 OD-09 环的来源。

## 复核条件

- cas/0.5 阶段关闭，或负责人对 OD-K06 作出不同决定时，复核 kalyx 迁移与 casxi-cas 冻结的安排。
- krepi 0.1 阶段门达成、实例化 0.2 之前，复核阶段划分、目标全集与护栏。
- R04、R05 的器件选型（OD-K03）改变 0.2–0.4 的范围时。
- 搬运中发现某个“搬运”区域需要重新设计，或某项“退役”内容需要恢复时。
- 自托管 CI runner（OD-K01）无法落实，使护栏 4 无法执行时。
- ADR-0016 的复核条件（连续两个活动任务因预算停止、冻结清单反复扩大、停止上报过于频繁）同样适用于 krepi 任务。

复核结论写入新的 ADR，不追改本 ADR。

## 执行与证据

本次落地的文件、移动、仓库初始化与旧仓库冻结见 [重新立项记录](../../progress/history/krepi/2026-11-03-refoundation.md)。krepi、kosmo、kalyx 目前只有初始文件，没有可构建或运行的代码。本 ADR 不授予任何未执行项 PASS，不改变任何已有验收结果。
