# krepi 交付计划

项目键 `krepi`，显示名 `casξ · krepi`，实现仓库 `casxi-lab/krepi`。krepi（κρηπίς，神庙台基）是 casξ 的操作系统：AArch64 上用 Rust 编写的微内核、QEMU virt 与 Raspberry Pi 5 的板级支持（Raspberry Pi Compute Module 5（CM5）从 0.2 起，见目标全集 0.2「CM5 板级支持」，[ADR-0039](../docs/decisions/0039-kyto-form-families-and-cm5-platform.md)）、EL0 驱动与服务、用户态库与 SDK，以及内核的形式化验证。负责人于 2026-11-03 决定重新立项（[ADR-0017](../docs/decisions/0017-krepi-refoundation.md)，过程见 [重新立项记录](../progress/history/krepi/2026-11-03-refoundation.md)）：原 System 计划整体冻结归档，代码在新仓库重建。同日的 0.1 计划变更（[ADR-0018](../docs/decisions/0018-krepi-0.1-plan-change.md)，过程见 [计划变更记录](../progress/history/krepi/2026-11-03-plan-change.md)）改为规格先行，扩大 0.1 的证明覆盖，把三个实现仓库公开，并把 CI 改到 GitHub 托管 runner。同日的 [ADR-0019](../docs/decisions/0019-krepi-layout-tiers-checkpoints.md)（过程见 [布局、分级与检查点记录](../progress/history/krepi/2026-11-03-layout-tiers-checkpoints.md)）确定 0.1 期间单仓可拆的内部布局、按角色的验证分级，以及 0.1 内的五个版本检查点。里程碑按版本阶段编号，每个阶段有自己的计划页与状态页；当前状态从 [0.1 阶段状态](../progress/projects/krepi-0.1.md) 进入。

## 项目边界

- **交付范围**：EL1 内核机制、板级支持、EL0 驱动与服务、用户态标准库与 SDK、系统集成，以及内核的规格、证明与发布声明。CAS 数学，显示协议与显示服务器、GUI 框架、桌面环境与界面交互（kosmo，[ADR-0033](../docs/decisions/0033-kosmo-long-term-plan.md)），语言引擎源码及其组件测试归各自仓库。
- **仓库**：`casxi-lab/krepi` 是实现仓库。旧仓库 `erthoaers/casxi-system` 冻结：在 main@ec8305c 打注释标签 `legacy/2026-11-03`，README 与 AGENTS.md 顶部加冻结说明（走 PR）。旧树只作参考与搬运来源，不再接受改动。搬运进 krepi 的代码在 krepi 重新测试，需要证明的部分重新证明；旧树的收据与证明只说明旧树，不作为 krepi 的证据。krepi 内部的布局与拆仓触发见 [仓库内部布局与拆仓触发](#仓库内部布局与拆仓触发)。
- **公开与许可**：krepi、kosmo、kalyx 三个仓库公开，许可证为 MIT，版权人为 “The casξ Authors”，作者列在各仓库的 `AUTHORS` 文件或 README 的 Authors 一节（`krepi/0.1/F00/T07`）。从 legacy 搬运的代码以 MIT 发布。形式化工具按需求清单在 krepi 中实现（ADR-0023），其中照抄的 CAS 项目函数与保留的资格用例以 MIT 发布，负责人已批准（ADR-0018 的批准覆盖这部分），移植的 Aeneas 补丁保留 Apache-2.0。第三方代码保留原许可并附声明，legacy `vendor/` 不搬运。已推送的历史默认不改写。casxi-cas 保持私有，CAS 的公开路径见 [跨项目关系](#跨项目关系)。
- **CI 与实机**：CI 只用 GitHub 托管 runner，不用自托管 runner。公开仓库用标准 arm64 runner（krepi 为 `ubuntu-24.04-arm`）；更大的 runner 是计费的，只在实测并用 API 核查可用性之后作为后备。Pi 5 的 HIL 由固定提交的 kyto HIL 工具在负责人 Mac 上本地运行：实例配置取自私有实例库 `casxi-lab/ktema`（`kyto/0.1/H00/T02` 或 `krepi/0.1/F00/T04` 中先开工者开工时建立），按 SHA-256 取 krepi 的 CI 制品镜像，收据提交到 ktema；krepi 的构建与检查不依赖 kyto（[ADR-0036](../docs/decisions/0036-kyma-into-kyto-and-hil.md) 决策 5、6）。
- **旧计划**：System 计划（system/M00–M20、system/V00–V09，226 个任务行）冻结在 [计划归档](archive/system.md) 与 [状态页归档](../progress/archive/system.md)，不再新增或修改定义。旧编号只用于引用历史，旧新对照见 [krepi 旧编号对照](krepi-id-migration.md)。
- **随重新立项取消的工作**：`system/M20/T05`–`system/M20/T08`，[ADR-0013](../docs/decisions/0013-system-rust-test-tooling.md) 决策 6 的生态审计暂停，`system/M07/T00` 与 `system/M14/T00` 的审计登记。审计记录留在旧树，实现任务开工时才按需查阅，只产出 KNOWN、HANDOFF、UNKNOWN 记录（TS-12）。`system/M20/T04` 已于 2026-11-03 关闭。
- **文档语言与角度**：`casxi-lab` 下各仓库（krepi、kosmo、kalyx，[ADR-0029](../docs/decisions/0029-kamp-krino-kyklo-repositories.md) 建立的 kamp、krino、kyklo，以及 [ADR-0031](../docs/decisions/0031-kyma-kyto-hardware-line.md) 建立、按 [ADR-0036](../docs/decisions/0036-kyma-into-kyto-and-hil.md) 并入原 kyma 与 HIL 的 kyto）的 README 与文档用英文，从使用者角度写：产品是什么、能做什么、当前状态（如实，不夸大）、怎样构建运行（只写真实可执行的命令）、文档入口。实现仓库文档不写 agent 过程、里程碑编号或历史台账；这些内容只写在本仓库。这些仓库已公开或将转为公开，不提私有仓库（casxi-system、casxi-cas、casxi-build、krepi-hil（未建立，已由 ktema 取代）、ktema 与已归档的 kyma）的名称与链接：需要指向其内容时用中性说法：原型树（casxi-system）、CAS 项目（casxi-cas）、协调记录（casxi-build）、私有的实验台实例（ktema），英文说法由各仓库的文档定；kyma 的内容一律以 kyto 指称；追溯所需的来源只写提交 SHA 与路径（移植记录的来源写作 `prototype@<完整 SHA>`，形式化工具为 `cas-project@<完整 SHA>`），中性说法与私有仓库的对应只记在本仓库；这条规则与它的检索模式 `casxi-(system|cas|build)|krepi-h[i]l|kt[e]ma|ky[m]a|erthoaers[/]`（不区分大小写）只写在本仓库，这些仓库中不写这条规则、检索模式或专门的检查，以免反而暴露私有仓库的存在（负责人 2026-11-04 决定）；向 `casxi-lab` 下的仓库推送前（私有实例库 ktema 除外；已归档的 kyma 不再接受推送），对要推送的每个提交的树（`git grep`）与提交说明执行这一检索，命中为 0 才推送。`casxi-lab` 下尚未公开的产品仓库（kamp、krino、kyklo）不属于上述私有仓库：它们的产品名可以写在任何仓库，但在转公开之前，公开仓库不写它们的链接与 `casxi-lab/` 路径（负责人 2026-11-08 决定，ADR-0031 决策 3）。这一条不另加检索模式。

## 仓库内部布局与拆仓触发

决定见 [ADR-0019](../docs/decisions/0019-krepi-layout-tiers-checkpoints.md) 决策 1、5。

- **单仓，三块布局。** 0.1 期间 `casxi-lab/krepi` 是一个仓库，内部分三块：
  - 内核工作区：EL1 内核、BSP、ABI crate 与 v1 清单，有自己的 `Cargo.lock`；
  - `verification/`：Lean 工程、注册表与工具清单，见 [形式化验证的组织](#形式化验证的组织)；
  - 用户态工作区：root、服务、驱动、SDK 与 worker，有自己的 `Cargo.lock`。worker crate 是用户态工作区的成员，不列入它的 `default-members`，与它共用 `Cargo.lock`，只由专用 CI 作业构建；`krepi/0.1/F04/T07` D1、`krepi/0.1/F06/T01` D1 与 `krepi/0.1/F04/T04` D4 所说的“krepi 默认工作区之外”按此理解。

  两个工作区的根目录互不包含，也都不是仓库根；xtask 与主机工具 crate 在两个工作区目录树之外。两个工作区的目录名、ABI crate 名，以及 xtask 与主机工具 crate 的位置，由 `krepi/0.1/F00/T01` D5 写定并写进 krepi `docs/architecture.md`。
- **依赖方向。** 内核工作区的 crate 不依赖内核工作区目录树之外的 crate，所以也不依赖用户态工作区的 crate；用户态工作区的 crate 只经 ABI crate 依赖内核工作区。`cargo xtask check` 机械检查这两条（`krepi/0.1/F00/T01` D4）。
- **内核工作区的 crate 划分。** 决定见 [ADR-0032](../docs/decisions/0032-krepi-kernel-crate-layout.md)。可证明核心 `krepi-kernel` 是 `kernel/` 的根包，源码在 `kernel/src/`：不依赖任何 crate，禁止 `unsafe`，除 `#[cfg(test)]` 外不写 `cfg`，每个组件一个模块。`kernel/arch`（`krepi-arch`）放汇编、系统寄存器、cache/TLB 原语、适配层与各板共用的 GICv2 和通用计时器，只依赖核心；每块板一个 crate `kernel/boards/<板>`（`krepi-<板>`），只依赖 arch 与核心；`kernel/abi`（`krepi-abi`）是叶子，核心也不依赖它。依赖边与根清单的形状由 manifests 步骤与门机械核对。作用于内核工作区的 cargo 命令写 `-p` 或 `--workspace`（`cargo fmt` 写 `--all`，门的 Charon 调用除外）：`cargo xtask check` 的命令步骤与默认镜像的构建命令由测试核对，CI 与文档中的命令由审查核对。规则写进 krepi `docs/architecture.md`。用户态工作区的布局在首批代码入库时确定。
- **三组输入。**
  - 提取输入：内核工作区目录树下的全部已跟踪文件，加仓库根的 `rust-toolchain.toml` 与 `.cargo/`。
  - 镜像构建输入：提取输入，加用户态工作区目录树下的全部已跟踪文件（含 worker crate 与锁定 CAS 提交的 submodule 指针）。阶段门第 1 项与 `krepi/0.1/V00/T04` D5 按这组输入逐文件绑定镜像与阶段关闭提交，所以用户态代码同样受绑定。两个工作区目录树之外的 `verification/`、`docs/`、xtask、主机工具 crate 与 CI 配置不属于镜像构建输入。
  - 门输入：提取输入、`verification/`、工具链清单（`rust-toolchain.toml` 与 `krepi/0.1/F00/T01` 的按宿主工具链清单文件）、`xtask formal` 与 `.github/workflows/`。`xtask formal` 读作 xtask 的整个目录树（清单、`Cargo.lock` 与源码，含路径限定跳过的分类代码），因为 `formal` 与 xtask 的其他模块共用清单、锁文件与公共模块；`.github/workflows/` 定义形式化作业与 required 检查。PR 不改动门输入时判定为“不受影响”，跳过完整门；比较不做改名检测，改名与删除的两侧路径都计入（`krepi/0.1/V00/T05` D2）。
- **`src/` 的读法。** 计划、任务行与 `formal guard` 中指 krepi 生产源码的 `src/`，读作两个工作区目录树下的 Rust 源码（含 `build.rs`）。可证明核心的源码目录也叫 `src/`（`kernel/src/`，ADR-0032），计划文字指核心时写全 `kernel/src/`，不简写为 `src/`。
- **内核与它的规格、证明不拆。** 同源提取、`formal guard` 与提取输入的逐文件绑定要求它们在同一个仓库，任何时候都不分仓。
- **拆仓触发条件。** 下列任一条成立时登记一条发现，在最近的阶段边界复核拆仓，结论写成新的 ADR。复核登记为 OD-K11，决定之前保持单仓。
  1. 交付目标全集 0.4「平台 ABI/SDK v1 稳定契约」；
  2. 第三方移植准备入库，此时先分出一个移植与配方仓库；
  3. 用户态快速线超过 20 min，或 Actions 缓存逼近 10 GB（超过 `krepi/0.1/F00/T06` D5 开工记录写定的阈值）；
  4. 出现外部的 SDK 消费者或独立的贡献者；
  5. 不再触发（[ADR-0028](../docs/decisions/0028-kalyx-0.2-instantiation.md)）。原条件：OD-C01 决定拆出共享形式化工具仓时；OD-C01 取照抄，这一条件不再出现。
- **等级不随仓库变化。** 组件的验证等级按角色定，见 [验证分级](#验证分级)。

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
- **V 主线按组件编号**：每个阶段的 `krepi/<阶段>/V00` 是证明工程、CI 门与声明；从 `krepi/<阶段>/V01` 起，每个有规格任务的组件一个里程碑，其中 T00 为规格行，T01 为精化行，需要时另有组合、试点或校准行。0.1 的组件对应见 [0.1 阶段计划](krepi-0.1.md) 的“功能与证明的对应”。
- **依赖方向**：依赖只指向同一阶段或更早阶段的里程碑与任务。功能与形式化验证任务不依赖性能任务。
- **编号不复用**：同一阶段内编号不重复，取消的编号不再分配；归档编号冻结，不分配给新工作。一次实验、提交或新对话不会自动产生里程碑。取消的编号只登记在阶段计划的“取消的任务”一节与 [旧编号对照](krepi-id-migration.md) 的作废编号表：不作依赖、不进队列、不设状态行，计划的其他位置也不再引用。
- **文件位置**：项目总则为本页；阶段计划为 `plans/krepi-<阶段>.md`，状态页为 `progress/projects/krepi-<阶段>.md`；目标全集为 [plans/krepi-target-scope.md](krepi-target-scope.md)，不分配编号；旧编号对照为 [plans/krepi-id-migration.md](krepi-id-migration.md)。编号、依赖与状态值由文档检查脚本校验。

## 阶段

| 阶段 | 主题 | 对应跨项目阶段 | 阶段门 | 配对与外部前提 | 计划与状态 |
| --- | --- | --- | --- | --- | --- |
| 0.1 | 地基、常驻系统与首个应用 | R01 收尾、R03 | R03 System 侧收据在发布 profile 镜像上取得，镜像按摘要绑定（冷启动不读串口进入常驻 root，主机/QEMU/Pi 5 逐字节一致）；main 上 CI 与 required 证明门为绿，阶段关闭的形式化运行为 fresh，校验阶梯与外部 checker 复查通过；Pi 5 夜间 HIL 回归为绿；声明逐项标注 v1 清单的操作号与异常入口，每个 OPEN 的承接阶段不晚于 0.2；全部里程碑的退出条件满足 | 锁定 kalyx `v0.1.0`；锁定 kalyx `v0.3.0`；前提：kyto「HIL 首版」 | [0.1 阶段计划](krepi-0.1.md)、[0.1 阶段状态](../progress/projects/krepi-0.1.md) |
| 0.2 | 通用机制、多核与交互设备 | R04 | R04 System 侧收据；QEMU 4 vCPU 与 Pi 5 四核合并镜像冻结回归；Python 与 Lean 首个样例在 Pi 5 运行 | 与 kosmo 0.4 配对；锁定不早于 kalyx `v0.3.0` 的标签；前提：kyto「HIL 输入注入与显示采集」 | [目标全集](krepi-target-scope.md)，未实例化 |
| 0.3 | 可持续整机 | R05、R06 | R05/R06 System 侧收据，其中「整机验收」的整机收据，在 kyto 横握手持直板（简称横握）的整机样机（首版起为 CM5 加 kyto 自研载板，[ADR-0039](../docs/decisions/0039-kyto-form-families-and-cm5-platform.md)）上经登记的实验台取得，存储栈、更新与恢复等条目自己的收据可以先在 CM5 IO Board 上取得；首个发布声明（写明 SMP 与设备合并镜像，以及横握样机的镜像是否在范围内）；CAP-18、CAP-19、CAP-23 验收 | 与 kosmo 0.5 配对；前提：kyto 0.3 的横握首版整机样机；前提：kyto「HIL 的 CM5 板型」的横握载板板型 | [目标全集](krepi-target-scope.md)，未实例化 |
| 0.4 | 开放平台 I：原生生态 | — | 原生 POSIX 矩阵全 PASS（在合并镜像上）；CAP-13、CAP-21 完整验收；整机流程 4（编程与证明） | 与 kosmo 编程与证明版配对 | [目标全集](krepi-target-scope.md)，未实例化 |
| 0.5 | 开放平台 II 与 1.0 门 | — | Linux 矩阵全 PASS；CAP-14–17、CAP-20 的 System 侧验收；1.0 联合验收与四条整机流程 | 与 kosmo 0.8 配对 | [目标全集](krepi-target-scope.md)，未实例化 |

0.2–0.5 只写进目标全集，内容取自 2026-11-03 计划复核报告第 4 节的里程碑明细，报告的阶段号整体减 0.1（报告的 0.3 即此处 0.2，依此类推）；0.1 计划变更另在 0.2 新增了 6 个条目，承接 0.1 登记的 OPEN 与调研规则。这些阶段不分配编号，阶段开始时按 [目标全集与里程碑实例化](#目标全集与里程碑实例化) 建立里程碑。

### 版本检查点

决定见 [ADR-0019](../docs/decisions/0019-krepi-layout-tiers-checkpoints.md) 决策 3。

- **检查点不是阶段。** 阶段内可以设若干版本检查点，作为可验收、可打标签的发布节点。检查点不改变任务编号、推进队列、OPEN 期限、预留行与阶段门；检查点不设开工屏障，任务仍按推进队列与验收依赖开工。是否设检查点、怎样切分，在阶段实例化时由计划变更决定；0.1 的五个检查点见 [0.1 阶段计划](krepi-0.1.md#版本检查点)。本节、阶段计划的“版本检查点”一节、状态页的检查点表与检查点记录中单说“检查点”时，指版本检查点，与陈述 PR 的检查点（[陈述 PR 与证明 PR](#任务行与执行)）无关。
- **版本号。** 阶段 0.y 设检查点时，默认依次命名为预发布版本 `0.y.0-dev.1`、`0.y.0-dev.2`……，最后一个检查点是版本 `0.y.0`，即该阶段的阶段门；0.1 按这一命名。0.y.z 期间不承诺兼容（[SemVer](https://semver.org/) 第 4 条）。
- **任务集。** 阶段计划为每个检查点列出任务与队列位次。每个任务恰好属于一个检查点；每个检查点的任务只依赖本检查点与更早检查点的任务；预留行在最后一个检查点。文档检查脚本核对这三条与队列位次。
- **检查点门。** 只核对已有收据，不另行运行，各项写在阶段计划。核对与打标签不是任务：不占活动位，不计入任何任务的预算；核对由负责人或当时不持有活动任务的会话进行，核对结果写成 casxi-build 的检查点记录（`progress/history/krepi/`），以单独的记录 PR 合入，不属于任何任务的批次；状态页的检查点表链接它。
- **标签与发布说明。** 检查点门满足后，在 krepi 上为该提交打注释标签 `v0.y.0-dev.N`，最后一个为 `v0.y.0`。标签说明就是发布说明：写明已证目标、OPEN 数与各组件的 [验证等级](#验证分级)，不用“内核已验证”一类说法；同一内容写进检查点记录。负责人在 ADR-0019 中一次性授权，为 0.1 的五个检查点（`v0.1.0-dev.1`–`v0.1.0`）在各自的检查点门满足后打注释标签，这就是 krepi `CONTRIBUTING.md` 要求的另行授权；以后阶段的检查点标签，由设立这些检查点的计划变更另行取得授权；GitHub release 与 release asset 仍按 `krepi/0.1/F00/T06` D4 另行授权。已打的标签不移动、不删除。

## 规则

### 任务行与执行

[任务边界与防扩张规则](../docs/governance/task-scoping.md) 的 TS-01–TS-19 适用于 krepi 的全部任务。任务表为六列：Task ID、交付物、验收依赖、完成判据、不含、预算，写法见 [任务行](../docs/governance/task-scoping.md#任务行)。任务行就是该任务的全部范围；本页、阶段计划的其他段落、状态页、提案与历史记录都不给任务增加交付物或判据（TS-01）。

- **判据**：按 D1–D6 编号，每条有限、可判定；需要集合时写冻结清单（清单文件 @ 提交，共 N 项）。开工记录冻结后分母只减不增，判据不删、不放宽（TS-02、TS-06）。阶段计划可以为契约行、规格行、精化行与预留行设共用模板，模板展开后每行仍不超过 6 条判据。
- **预算**：S 为 1 个 PR，M 不超过 4 个，L 不超过 8 个；形式化任务另写完整门运行次数上限，默认 2 次；规格行、精化行与组合行另写陈述与规格审查的轮次上限（默认 3 轮），审查时长单列记录。预算用尽、连续 2 批没有勾选判据或出现其他停止条件时，停止、记 BLOCKED 并上报（TS-03、TS-07；决策任务在 ADR 判据上等负责人决定时除外，见下文“条文对应”）。预算只计实现仓库的 PR：casxi-build 的 PR（比较提案、ADR、开工记录、批次与历史记录、状态行）都不计入任务预算（负责人 2026-11-08 决定）；只改 casxi-build 的任务在预算列写批次上限，规模按批数取 S、M、L（每批对应一个 casxi-build PR），用尽按 TS-07 停止；只记录负责人决定的 PR 按 TS-03 不计入批次上限。"决策"类任务交付比较提案（casxi-build `docs/proposals/`，每项 ≤3 个候选）与负责人 ADR；ADR 定下的规则由同一任务写进 krepi `docs/architecture.md` 中对应的 Open design questions 条目（决策记录不进 krepi），这个 krepi PR 计入任务预算；任务行另行指定页面的写在该页（`krepi/0.1/F01/T00` 的 `docs/security.md`、`krepi/0.1/F01/T06` 的 `docs/conventions/` 两份规范），架构页的对应条目改为指向该页的链接（`krepi/0.1/F01/T00` 为一段指向它的概述），其余决策任务不新建文件。
- **完整门的计数**：计入上限的只有 CI 在本任务下一个要合并的 head 上、为满足本任务某条判据而发起的完整运行（例如精化行与组合行 D5 的 VERIFIED 门、`krepi/0.1/V00/T04` D5 的 fresh 运行、`krepi/0.1/V00/T08` 每个条目的重验），包括 main 前进之后为同一判据在新 head 上的重跑；分片门在该 head 上经 `cargo xtask formal merge` 合并出结论后计 1 次。`krepi/0.1/V00/T05` 使分片完整门成为每个待合并 head 上的 required 检查之后，任务其余 PR 上的这类运行是合并证据，不计入上限。PR 快速作业、SCOPED 运行、`krepi/0.1/V00/T05` COMPLETE 之前的非 required 形式化作业、main 上的收据复核、每周定时的 fresh 运行与工具链金丝雀作业都不计。F 任务 PR 上的门运行是合并证据，不计入该任务的预算；门挡住合并时不重试，按 [触发检查](../docs/governance/proof-development.md#触发检查) 第 3 行写豁免，重验转交 `krepi/0.1/V00/T08`。
- **阶段内全为完整任务行**：当前阶段的任务行都按 TS 规则写完整判据，不设纲要行（TS-04 的纲要只在实例化之前存在于目标全集，不进任务表）。
- **功能与证明分开关闭**：F 任务按自身判据关闭；规格、证明与门由 V 任务交付。新增内核入口时，契约行在组件的 `requirements.md` 与 `contract.md` 中登记入口、错误码与 OPEN 义务；没有 V 任务的组件，由实现行自身的契约判据登记。这就是 TS-13 所说的入口提案。
- **规格先行**：有规格任务的组件按“契约行 → 规格行 → 实现行 → 精化行”推进（护栏 11）：契约行是规格行的验收依赖，规格行是首个实现行的验收依赖，精化行排在实现行之后。V 任务排在 F 任务之前只是排序做法，不改变编号的含义。
- **陈述 PR 与证明 PR**：改动陈述侧（定义见 [Lean 布局](#形式化验证的组织) 一条）的 PR 是陈述 PR。规格行、精化行与组合行的第一个 PR 就是陈述 PR，即检查点：交付规格、不变量清单与定理陈述骨架，证明为计划态（`statements.json` 中标为计划态，不进公理白名单报告与 comparator 挑战，只由 `formal guard` 比对陈述哈希；阶段关闭时计划态为 0）。陈述 PR 由两名未参与编写的审查者（一人从需求与契约出发，一人从 Lean 严格性出发）加一名复核者审查，修订是同一个 PR 上的提交，审查轮次上限 3，结论经复核者确认、负责人批准之后才合并，记录按 casxi-build 的规格审查模板写入历史。只做到 A2 的组件（[验证分级](#验证分级)），规格 PR 同样是陈述 PR，带 `spec` 标签，由 `formal guard` 比对陈述哈希，但审查按 A2 的规则，不适用上述两名审查者、复核者与负责人逐个批准。只补证明的 PR 是证明 PR：不改规格、公开陈述、`externals/`、公理与 Rust 源码；证明作者与该组件规格的作者是不同的 agent 会话（护栏 13）。
- **缺陷与重设计通道**：V 任务发现的问题分三路处理，V 任务自己不改变功能行为：
  - (a) 会改变行为的实现缺陷登记为发现，由预留行 `krepi/0.1/F03/T10` 以最小反例、修复与回归处理；
  - (b) 冻结范围内、不改变行为的改写由 V 任务自己做，单独 1 个 PR，依据 `krepi/0.1/F01/T06` 的 ADR，以逐字副本差分对照返回值、错误码与状态改动；
  - (c) 设计阻碍证明时登记为发现，由预留行 `krepi/0.1/F03/T11` 提出重设计，负责人决定；契约或规格有语义变化时，先由 `krepi/0.1/F03/T11` 按规格行 D5 的审查出陈述 PR。
  需要 (a) 或 (c) 的结果时，V 任务在受影响的判据处停止（TS-07 第 4 项）。
- **预留行**：`krepi/0.1/F03/T10`、`krepi/0.1/F03/T11`、`krepi/0.1/V00/T08` 按阶段计划的预留行规则执行：发现登记中有归属该行、尚未处置的条目时才可执行；空闲时状态为 PLANNED，注明“预留，已处置 k 项”，不占活动位，也不记 BLOCKED；每个条目在开工记录中追加冻结，分母随之增加，直到行内写定的上限；超出上限的条目按触发检查新建 S 级行；`krepi/0.1/F06/T01` 与全部精化行、组合行 COMPLETE，且已追加的条目全部处置之后，预留行关闭。
- **OPEN 的时限**：每个 OPEN 义务写明承接者：本阶段的某个 V 任务，或目标全集条目加阶段。承接阶段不晚于下一阶段，0.1 中即不晚于 0.2；不设延期清单，0.1 的 OPEN 不推迟到 0.2 之后（ADR-0018）。
- **工作量校准**：`krepi/0.1/V02/T03` 用对象表与 FDT、页表两个组件的规格与精化记录（规格、证明与生成定义的规模，人与 agent 的工时，审查与门耗时）校准 V 侧预算；capability、IPC 与等待的规格行以及上下文校验的精化行 `krepi/0.1/V03/T01` 依赖它，计划需要调整时按 TS-06 做计划变更。内核对象核心另有重设计预留行 `krepi/0.1/F03/T11`。
- **条文对应**：TS 规则中指向 System 的部分按以下对应理解：
  - "System 项目页"的发现登记与决策表，指当前阶段状态页的 [发现登记](../progress/projects/krepi-0.1.md#发现登记) 与 [待负责人决定](../progress/projects/krepi-0.1.md#待负责人决定)；
  - M 任务与 V 任务，指 F 任务与 V 任务；
  - TS-02：阶段计划的共用模板展开后，每行仍不超过 6 条判据；
  - TS-03、TS-10：完整门的计数见上文“完整门的计数”；TS-03 中“只改 casxi-build 的任务按 casxi-build 的 PR 计”在 krepi 中不适用，casxi-build 的 PR 都不计入预算，这类任务改计批次，见上文“预算”一条（负责人 2026-11-08 决定）；
  - TS-06、TS-17、TS-18：预留行的分母按条目追加；空闲时为 PLANNED，不占活动位，不记 BLOCKED；
  - TS-07 第 5 项中"以工具或后端为交付物的 V07、V08 任务"，指交付物是证明工具或门的 V 任务（0.1 为 `krepi/0.1/V00/T00`、`krepi/0.1/V00/T05`、`krepi/0.1/V00/T06`、`krepi/0.1/V00/T07`、`krepi/0.1/V00/T09`、`krepi/0.1/V00/T11`、`krepi/0.1/V00/T12`）；第 8 项：决策任务交付比较提案之后、在 ADR 判据上等负责人决定时，不记 BLOCKED，仍为 IN PROGRESS 并占住活动位（负责人 2026-11-08 决定）。这与 [ADR-0016](../docs/decisions/0016-system-task-scoping.md) 决策 6 对 System 的读法（到达该判据时“按 TS-07 第 8 项停止并记 BLOCKED”）不同，krepi 以本条为准；这只是 krepi 对该项的读法，不改任何 ADR 的条文；
  - TS-11 中"Pi 5 特有问题转到 M04、M16 或 M17 的任务"，改为登记发现；TS-11 中的形式化宿主（Darwin/arm64 宿主、`work/formal-installations/` 下的封存安装与 `artifacts/` 下的本地收据）读作托管 arm64 runner 加封存运行镜像（`krepi/0.1/V00/T00`），计费的更大 runner 属于付费 CI；
  - TS-13：入口提案就是契约行，或没有 V 任务的组件在自身行内的契约判据；krepi 不设"交叉门表"，也不设"正式功能准入"标记，F 任务、精化 V 任务与声明（`krepi/0.1/V00/T04`）分别关闭；"登记 M 侧任务"读作缺陷与重设计通道 (a)、(c)，超出预留行上限时按触发检查第 10 行新建 S 级行；V 任务的证明 PR 不改 Rust 源码，不改变行为的改写按通道 (b) 单独提交；
  - 迁移对照指 [krepi 旧编号对照](krepi-id-migration.md)。
  - [以证明约束功能开发](../docs/governance/proof-development.md) 的条文与 [触发检查](../docs/governance/proof-development.md#触发检查) 中点名的 system 任务：新建的 S 级重验或再资格任务行建在当前阶段的 V 里程碑；操作号登记的检查指 `krepi/0.1/F04/T00` D2 的清单一致性检查；`unsafe` 站点与未证生产函数的登记缺失由 `krepi/0.1/V00/T09` D1 的覆盖棘轮（`verification/open.json`）拒绝，`system/V04/T05` 的义务字段读作 `open.json` 的条目字段，拒绝未登记 `unsafe` 站点的独立检查在目标全集 0.2「证明：启动、板级汇编与 unsafe 站点」交付，交付前由 PR 审查核对；门状态文件读作 `krepi/0.1/V00/T05` D3 的豁免记录加 `krepi/0.1/V00/T08` 的常设重验；并发契约指 `krepi/0.1/F01/T06` 的 SMP 设计规则；Pi 5 固件升级后的复验按护栏 7 以 `krepi/0.1/F00/T04` 的版本登记表为准，新任务行建在当前阶段的 F 里程碑。触发检查第 8–12 行直接写 krepi 任务（第 12 行由拆分 `krepi/0.1/F00/T04` 的计划变更新增，其余由 0.1 计划变更新增）。

### 护栏

1. 扩张范围的 ADR 在同一次提交里更新目标全集与覆盖矩阵；没有落点的需求不合入。
2. 一个任务收到的跨里程碑移交（其他里程碑任务行"不含"列中出现的该任务编号，按引用行去重）不超过 3 项，超过时下一次计划变更必须拆分它，计划检查脚本对超过 3 项的任务报错。"不含"列只能指向四类去处：本阶段或下一阶段已登记的任务；目标全集条目，写作“目标全集 0.x「条目名」”；当前阶段状态页的发现登记（TS-08）；触发检查的某一行。
3. 每个里程碑的退出门写明它关闭或部分关闭的需求编号（CAP、IF、DR）。
4. 只认 CI 或 HIL 产出、入库可取的收据。CI 只用 GitHub 托管 runner，不用自托管 runner；HIL 运行由固定提交的 kyto HIL 工具以 `casxi-lab/ktema` 中的实例配置在负责人 Mac 上按 CI 制品摘要执行，收据提交到私有库 ktema；HIL 收据须出自版本登记表登记的实验台并引用其中一行，才作 krepi 的证据，kyto 的自检与实机鉴定收据不作 krepi 的证据（ADR-0036 决策 4、11）；除这种 HIL 运行外，Mac 上的本地构建与运行只用于迭代与诊断，不作关闭证据。例外：只改 casxi-build 的决策与计划任务（如 `krepi/0.1/F01/T07`、`krepi/0.1/V02/T03`）一律以合并提交与历史记录关闭；`krepi/0.1/F00/T00`、`krepi/0.1/F00/T01`、`krepi/0.1/F00/T07`、`krepi/0.1/F01/T00`–`krepi/0.1/F01/T06` 在 `krepi/0.1/F00/T02` 关闭之前结案时同样如此。此后实现仓库任务的关闭收据只取 CI 运行与 HIL 运行的产出，`krepi/0.1/F00/T05` 把这条规则写进 krepi 的检查。
5. 单镜像原则：每块板一个镜像承载全部产品功能，产品 profile 之间不允许编译期互斥（DR20）；需要互斥时先在同一镜像里做窄切片。
6. 进入证明目标的模块使用可证明的 Rust 子集，并遵守可证明设计规则（`krepi/0.1/F01/T06`，DR34）。约束范围是阶段计划“功能与证明的对应”中有规格任务的全部模块，与 `provable-subset.md` 的模块清单一一对应；自该模块的第一个 F PR 起生效，不以目标是否已登记为条件；清单随计划变更在同一 PR 更新。机械检查由 `krepi/0.1/V00/T09` D4 交付。
7. 固件与实验台登记：板卡、EEPROM、BL31 与其他固件版本、`config.txt` 摘要、实验台设备型号、所用 kyto 工具提交与实验台硬件版本、实例配置在 ktema 中的提交与摘要写进版本登记表；每份 Pi 5 收据引用登记表的一行，升级或工具、实验台硬件改变即触发复验（DR16、DR17；ADR-0036 决策 5、6）。
8. 测试与时间无关：测试不依赖 CPU 速度或固定 icount；时间片、超时、截止时间、宽限期、退避与自旋上限使用注入的时间源或平台参数（DR45）。
9. 每次计划变更由脚本检查依赖图的环、链深与跨里程碑移交（每个任务不超过 3 项），并报告每个 BLOCKED 任务的传递下游数量。链深只计未完成任务、含自身，链深上限为 19；经负责人批准的计划变更可以调整这个数值，同一变更在历史记录中说明理由，不另写 ADR。
10. 状态从收据派生：状态页只写判据勾选、批次与收据链接；计划只写范围与顺序，不写实时门状态。
11. 规格先行：有规格任务的组件依次经过契约行（满足阶段计划的契约模板：入口表、检查与执行两阶段、工作量上界、确定性、状态字段表、OPEN 登记与冻结的 legacy 测试向量）、规格行（可执行状态机、不变量先行、声明式性质层、规格测试定理与向量重放、陈述检查点）、实现行（可提取性判据）与精化行。
12. 门的成本与证据纪律：完整门只在已评审、下一个要合并的 head 上以 fresh 方式分片运行，经 `formal merge` 合并出结论；0.1 不设结果库，也不复用结论（结果库、影子比对与复用读取在目标全集 0.2「证明门的预算、复用与进展登记」）；每个目标登记时间预算，每条工具命令有时限，超出即失败；运行目录、CI 制品与缓存都有上限与保留期，数值见 [门的运行与成本](#门的运行与成本)；完整门次数按“完整门的计数”计。
13. 证明的机械限权与校验阶梯：证明 PR 不改规格、公开陈述（比较陈述哈希）、`externals/`、公理与 Rust 源码；公理白名单、`leanchecker`（模式见 [证明的校验阶梯](#证明的校验阶梯)）、comparator 与 `formal guard` 是 required 硬门；`native_decide`、`decide +native`、`bv_decide` 默认禁止，使用时须登记为可信基项（0.1 中证明模块里的原生判定过不了 comparator，第一个需要它的目标先经计划变更另立 S 级行，见 [证明的校验阶梯](#证明的校验阶梯)）；含 AI 生成证明的 PR 带 `ai-proof` 标签。

## 依赖

任务表的"验收依赖"列只列真实前置的完整 ID；开工前这些依赖必须全部 COMPLETE（TS-06）。引用整个里程碑表示其全部任务完成，引用具体任务只需要该切片。取消的编号不作依赖。阶段计划的"推进队列"是唯一的排序来源（TS-17），每一项的验收依赖都已 COMPLETE 或排在它前面；调整顺序、插入或删除条目是计划变更，同一 PR 更新状态页的"下一步"。

工程基座（CI、QEMU 运行器、HIL、收据规则）与证明工程（最小证明流水线、CI 形式化作业、覆盖棘轮）在推进队列中排在实现任务之前。实现任务执行时发现依赖列之外的前置（例如所需的运行器尚未交付），按 TS-07 第 4 项停止上报，不在当前任务里补建。

## 目标全集与里程碑实例化

[目标全集](krepi-target-scope.md) 以需求编号为键（CAP、IF、DR），列出尚未排进阶段的全部工作及其计划阶段，不分配编号，也不写成纲要任务行。

1. **实例化**：一个阶段开始时，从目标全集中计划在该阶段的条目建立里程碑与完整任务行，写进新的 `plans/krepi-<阶段>.md`，同一提交在目标全集中把这些条目标为已实例化并写明里程碑编号，同时更新覆盖矩阵。上一阶段登记、承接条目在本阶段的 OPEN 义务，随该条目进入里程碑的冻结范围。
2. **退出门**：每个里程碑的退出门写明关闭或部分关闭的需求编号；部分关闭时写明剩余部分在目标全集中的条目。
3. **未完成工作**：阶段结束时未完成的范围，在下一阶段另建里程碑并写明来源，原里程碑不改号、不改写为完成。
4. **范围变更**：扩大或缩小目标全集的 ADR 在同一提交里更新目标全集与覆盖矩阵（护栏 1）。

## 功能验收的共同要求

- **环境分列**：主机测试、QEMU 与 Pi 5 结果分别记录，一种通过不替代另一种；固定 icount 不换算为真机速度。通用机制先在 QEMU virt 验收，Pi 5 结果只由 HIL 运行取得，收据存于 `casxi-lab/ktema` 并引用版本登记表行。
- **搬运带移植记录**：从 `legacy/2026-11-03` 搬运代码、测试或数据的每次改动附移植记录，写明来源路径与提交、改动、带过来的测试、行为变化与不带过来的部分（格式见 krepi `docs/conventions/porting.md`）。旧树的串口触发诊断控制器、Cargo feature profile 与 Python 工具不搬运。
- **重写的部分**：对象、capability、IPC、等待、调度、执行、SMP、VM、ABI 与 root 按新的对象存储与事务模型重写，旧树的主机测试作为测试向量，规则写成组件的需求与契约条款。
- **测试语言**：测试与工具只用 Rust，经 `cargo test` 与 `cargo xtask check` 运行。
- **按多核设计**：每份状态都标为每 CPU、每线程、每进程或共享，单核执行的阶段也一样；组件契约的状态字段表另写保护它的锁或所有者与线性化点。

## 形式化验证的组织

形式化验证的规格、证明、模型与文档组织参照 casxi-cas（[CAS 形式化验证契约](../docs/architecture/cas-formal-verification.md)）；krepi 的补充与偏离记在 ADR-0018 与 ADR-0023：

| 位置（krepi 仓库） | 内容 |
| --- | --- |
| `docs/domains/<domain>/README.md` | 该主题域的目标全集 |
| `docs/domains/<domain>/<component>/` | 组件四份文档：`requirements.md`、`contract.md`、`specification.md`、`proof.md` |
| `docs/features/<area>/<feature>.md` | 带元数据块的功能文档 |
| `docs/formal-verification.md` | 布局、工具、命令、收据、宿主与可信边界 |
| `verification/toolchain.json`、`verification/tooling/` | 固定工具版本（linux-aarch64 与 darwin-arm64 两份清单，同一组精确版本）与经审查的工具补丁 |
| `verification/` 下的 Lake 工程 | `Krepi/Spec`（可执行状态机）、`Krepi/SpecProperties`（声明式性质）、`Krepi/SpecTests`（规格测试定理与向量重放）、`Krepi/Proofs`、`Krepi/Models`、`Krepi/Qualification`；陈述与证明的文件划分见下文 Lean 布局一条 |
| `verification/externals/<Module>/` | 经审查的外部声明 |
| `verification/targets.json`、`models.json`、`legacy.json`、`open.json`、`statements.json`、`axioms.json`、`tcb.json` | 证明目标与模型；`legacy.json` 按设计为空；`open.json` 登记未证生产函数及其承接者，`unsafe` 条目另写“是否读写已验证状态”；`statements.json` 登记公开陈述的哈希；`axioms.json` 登记 Aeneas 库公理；`tcb.json` 是分类冻结的可信基清单 |
| `verification/vectors/`、`verification/mutants/`、`verification/drt/` | 冻结的 legacy 测试向量与对照结果、源码变异的存活分类、差分随机测试的最小化语料 |
| `verification/qualification/` | 工具资格用例 |
| 封存运行镜像 | 托管 runner 上构建、只从 main 发布到 ghcr.io 的运行时镜像（Lean 工具链，自带 `leanchecker`、`lake comparator` 与外部 checker；带 Mathlib 的 Aeneas 后端；Charon 的 Rust nightly；bubblewrap），按摘要固定在清单中 |
| `cargo xtask formal …` | 资格回归、证明门、注册表检查、范围守卫（`formal guard`）与影响分析（`formal impact`）、收据，以及向量对照（`formal vectors`）、源码变异（`formal mutants`）与分片合并（`formal merge`）；按需求清单渐进实现（[ADR-0023](../docs/decisions/0023-krepi-proof-gate.md)） |

- **需求、契约与规格先行**：有证明任务的组件，契约行先入库，规格行由契约行已入库的 `requirements.md` 与 `contract.md` 写出 Lean 规格（`specification.md`），不由实现或生成定义反推；首个实现行依赖规格行，精化行在实现行之后。规格行先交付抽象状态机、不变量清单（每条写建立者、保持者、消费者）与不变量保持定理，然后才做逐入口精化；精化定理以这些不变量为前提，经表示关系连接。
- **规格的形态**：
  - 可执行：`Krepi/Spec` 的状态与转换写成可计算的 `def`（以 `@[expose]` 公开定义体），不用 `noncomputable` 或 `Classical.choice` 定义转换；契约冻结的 legacy 测试向量在规格上重放（`#guard` 或 `lake exe`，属于测试，不用 `native_decide`），结果与 Rust 主机测试逐项相等，由 `cargo xtask formal vectors` 核对；
  - 声明式性质层：`Krepi/SpecProperties` 写出横切性质（如权利只减不增、配额守恒、预算转借总额不变、撤权后无可用派生），在规格上证明，审查先看这一层；
  - 规格测试：每条需求一条规格必须接受的正例定理与一条必须拒绝的反例定理；0.1 每个目标做 1–2 个人工规格变异，变异工具在目标全集 0.2「证明：规格测试与变异工具」；
  - 共享对象写成“持有令牌才能执行的事务”，0.1 单核时令牌由唯一的执行者平凡提供；
  - 差分随机测试只在对象表试点（`krepi/0.1/V02/T02`），是否推广由目标全集 0.2「差分随机测试推广决定」决定。
- **Lean 布局**：按 Lean module system 组织，证明体 private。**陈述侧**是决定陈述含义的全部手写输入：规格定义、性质与规格测试的陈述、精化与组合定理的陈述、表示关系与不变量，以及 `externals/`、`axioms.json` 与 Lake 工程文件；陈述侧不依赖证明。**陈述哈希**是陈述侧的哈希，记在 `statements.json`；陈述与证明的文件划分与哈希的算法由 `krepi/0.1/V00/T00` D4 按 ADR-0023 决策 3 选定，写入 krepi `docs/formal-verification.md`。根模块由 xtask 生成，导入每个工程内模块；`#print axioms` 在导入根模块的非 module 审计文件中运行。
- **同源输入**：证明对象是 krepi 的生产源码经 Charon 和 Aeneas 生成的定义；不手写镜像实现，不手改生成物。
- **负例与收据**：每个入口有使定理失败的源码变异；全入口源码变异的存活者归入缺引理、无任何定理、语义等价三类，“无任何定理”的提取函数计入覆盖棘轮。源码、规格、工具或依赖变化后取得绑定当前输入的新收据。
- **范围诚实**：新增的内核入口在同一阶段有 V 任务；本阶段不能证明的入口与汇编、`unsafe`、MMIO 站点登记为 OPEN，写明承接的 V 任务或目标全集条目加阶段，不晚于下一阶段，不设延期清单。每个阶段的声明写明已验证的特权入口、分类冻结的可信基与 OPEN 义务，并统计 OPEN 的比例，另逐组件写明 [验证等级](#验证分级)；不用“内核已验证”一类说法。工具缺口不转为可信项。
- **工具来源**：门按需求清单在 krepi 中实现（[ADR-0023](../docs/decisions/0023-krepi-proof-gate.md)）；CAS 项目（casxi-cas，冻结于 `f2d2fba`）的代码只作参考，其中由事故得来的检查是需求清单的核对项，读懂后照抄的函数在移植记录中逐项写明来源与测试（`krepi/0.1/V00/T00` 冻结来源提交）。资格用例取 CAS 项目中外部项不涉及 num-* 的 103 例的翻译结论与 3 个通用写法的证明（ADR-0023 决策 2）。证明对象、目标登记与收据分别保存在各自仓库。
- **旧证明不迁移**：旧树的证明只说明旧树代码；搬进 krepi 的模块对照 krepi 组件契约重新证明。

### 验证分级

决定见 [ADR-0019](../docs/decisions/0019-krepi-layout-tiers-checkpoints.md) 决策 2。等级按组件的角色定，不按所在仓库定。

| 等级 | 交付 | 声明用语 |
| --- | --- | --- |
| A0 测试 | 主机、QEMU 与 HIL 的测试与收据 | 已测试，按环境分列 |
| A1 契约 | `requirements.md` 与 `contract.md`，契约测试与负例，对不可信输入的模糊测试 | 契约已测试 |
| A2 可执行规格 | 可执行的 Lean 状态机、声明式性质层、每条需求一条正例与一条反例的规格测试定理、向量重放，已决定推广的组件另有差分随机测试；不做精化 | 规格已检查；不写“已验证” |
| A3 精化 | Charon/Aeneas 由生产源码生成的定义精化 A2 规格，经分片完整门，有收据 | 写目标名与收据 |
| A4 组合与系统性质 | 组合定理与系统级性质 | 写定理与前提 |

- **按角色定级：**
  - 特权内核入口：A3，或登记为 OPEN 并写明承接者，承接阶段不晚于下一阶段（规则不变，见上文“范围诚实”）；
  - EL0 可信基至少 A2：root 的服务清单校验与初始授权（对应 seL4 的 capDL 初始化器）、没有 IOMMU 时做 DMA 的驱动、受信 EL0 固件 mailbox 服务（[ADR-0035](../docs/decisions/0035-krepi-storage-boot-device-trust.md) 决策 11）、以后的密钥服务，以及包与更新共用的签名清单验证与批准记录组件、就代码与更新完整性受信的存储组件（如只读系统映像的校验组件，[ADR-0020](../docs/decisions/0020-krepi-threat-model-integrity.md)）；
  - Job 服务的取消与回收状态机、驱动的共享队列协议：A2；
  - 其他服务与驱动：A1；
  - SDK、移植与工具：A0–A1。
- **承接。** EL0 可信基与上述两类协议的 A2 由目标全集 0.3「EL0 可信基可执行规格」交付；0.3 之后新增的可信基组件在其实例化的阶段按同一规则定级。0.1 不为分级新增 V 任务。
- **升级。** 从 A2 升到 A3 只对“纯核心”：不用内部可变性、不用 `unsafe`、不依赖 std 的状态机或计算。组件按“纯核心加外壳”编写。
- **审查。** A2 的规格由一名未参与编写的审查者从需求出发审查，负责人抽查，先审性质层。A2 的规格 PR 仍是陈述 PR：带 `spec` 标签，PR 描述写 A2 审查记录的编号，`formal guard` 照常比对陈述哈希，只是不适用陈述 PR 的两名审查者、复核者与负责人逐个批准。A3 与 A4 沿用 [陈述 PR 与证明 PR](#任务行与执行) 的规则。A2 的审查强度在 `v0.1.0-dev.2` 复核。
- **声明。** 阶段声明逐组件写明等级（0.1 为 `krepi/0.1/V00/T04` D4）；EL0 可信基组件当期未达 A2 的，写明当前等级与承接条目。

### 门的运行与成本

下列默认数值由表中“交付任务”列的任务行交付；托管 runner 上的实测（`krepi/0.1/V00/T07`）可以按任务行判据重定数值，改动写进开工记录与历史记录。

| 项 | 规则与默认数值 | 交付任务 |
| --- | --- | --- |
| 分层 | PR 每次推送跑阻塞的快速作业：`formal check`（含覆盖棘轮）、`formal guard`、`formal vectors` 与 `formal impact --base`，与非形式化快速线一起不超过 20 min。受影响目标的 `--target` 运行放在单独的 SCOPED 矩阵作业中，不作合并证据。完整门只在已评审、下一个要合并的 head 上以 fresh 方式分片运行，经 `formal merge` 合并；PR 不改动 [门输入](#仓库内部布局与拆仓触发) 时机械判定为不受影响，跳过完整门，这一判定不读结果库；main 每周定时跑一次 fresh 完整运行，阶段关闭的运行同样是 fresh 完整运行 | `krepi/0.1/F00/T06`、`krepi/0.1/V00/T05`、`krepi/0.1/V00/T07` |
| 时限与预算 | 每条命令的时限取上限（Lake 7,200 s、`lake env lean` 1,800 s、Charon 1,800 s、Aeneas 3,600 s）与所在单元剩余预算中较小的，超时判 TOOL_FAILURE 或 BUDGET。每个目标登记时间预算，默认 1,800 s（W=1），登记时变异 ≤30 个，超出判 BUDGET。完整门的墙钟上限为 3,600 s，分片上限等于它减去合并的时间；资格作业与分片并行，合成墙钟取最慢分片与资格作业中较长者，加合并，超过 2,880 s（上限的 80%）时按触发检查第 9 行新建 S 级行 | `krepi/0.1/V00/T00`、`krepi/0.1/V00/T06`、`krepi/0.1/V00/T07` |
| 工作进程与副本 | 每个目标与每个变异在运行目录的新 stage 中构建，镜像中的后端只读；工作进程默认 W=1。W=2、种子与两段流水等效率机制只在托管 runner 的实测超出界限时加入（`krepi/0.1/V00/T07` D6） | `krepi/0.1/V00/T00`、`krepi/0.1/V00/T07` |
| 复用与结果库 | 0.1 不设结果库，`formal run` 不提供 `--reuse`；fresh 运行是在清单固定的镜像中从干净检出跑完的完整运行（`krepi/0.1/V00/T05` D5）。结果库、键、影子比对、`formal compare` 与开启复用读取在目标全集 0.2「证明门的预算、复用与进展登记」，须 ADR、影子期证据与负责人认可 | `krepi/0.1/V00/T05` |
| 存储与磁盘 | 每个目标的 cargo 目录与资格用例的提取目录用完即删；运行目录在运行结束后删除，`--keep` 时保留，供本地迭代；可用磁盘小于 1.5 倍实测峰值时拒绝启动，记 NOT RUN | `krepi/0.1/V00/T07` |
| 制品与缓存 | 制品只含收据、摘要与压缩日志，保留期 PR 30 天、main 90 天；关闭收据与其绑定的镜像以 release asset 长期保存，附 SHA-256，含 CAS 的镜像同样发布（CAS 来自公开的 kalyx）。cargo 缓存以锁文件加工具链为键，CI 工具以清单摘要为键，合计不超过 10 GB；镜像与缓存只从 main 发布或保存，PR 作业只恢复 | `krepi/0.1/F00/T06` |
| 用量 | 每次运行记录作业分钟数；月度汇总列出标准与更大 runner 的分钟数、制品加 Packages 相对 50 GB 的用量、各仓库缓存相对 10 GB 的用量，超过开工记录写定的阈值时登记发现 | `krepi/0.1/F00/T06` |
| 心跳遥测 | 收据记录每个目标的墙钟与每个声明的心跳数；新增调高 `maxHeartbeats` 而没有审查编号时 `formal guard` 失败。PR 摘要的心跳增量、心跳阈值与超阈拒绝在目标全集 0.2「证明门的预算、复用与进展登记」 | `krepi/0.1/V00/T00` |
| 宿主 | 证据宿主是托管 linux-aarch64 runner 上的封存运行镜像；darwin-arm64 只用于本地迭代（DR39）。第二个合格宿主在目标全集 0.2「证明门的预算、复用与进展登记」 | `krepi/0.1/V00/T00`、`krepi/0.1/V00/T07` |

### 证明的校验阶梯

- **工具版本**：Lean v4.35.0（下限 ≥4.32.2 不变；Aeneas 的 `lean-toolchain` 没有指向过 4.32.x–4.34.x），加开工当日 Aeneas 主线的提交。v4.32.2 于 2026-07-28 发布，修复 kernel soundness 问题 #14576（PR #14577）：恶意元程序可以让 kernel 接受 False，发布说明写明即使使用 comparator 也能利用。Aeneas 取 `backends/lean/lean-toolchain` 与所选 Lean 一致的提交，从源码构建；Charon 与 Rust nightly 取该 Aeneas 提交钉住的版本（`krepi/0.1/V00/T00` D1）。
- **每次门运行**：`leanchecker` 检查 krepi Lake 工程自己的全部模块（合并 head 与每周运行的模式按 [ADR-0023](../docs/decisions/0023-krepi-proof-gate.md) 决策 4），版本写入收据；公理白名单对 krepi 自写模块的全部公开定理运行，为 `propext`、`Classical.choice`、`Quot.sound`，加 `verification/axioms.json` 逐条登记的 Aeneas 库公理，目标定理另许本目标登记为 `unconstrained` 或 `opaque` 的生成声明，以及 `verification/tcb.json` 登记的项（[ADR-0023](../docs/decisions/0023-krepi-proof-gate.md) G-22），其他公理与 `sorryAx` 使门失败（计划态陈述除外：它们不进公理白名单报告与 comparator 挑战，只由 `formal guard` 比对哈希，`krepi/0.1/V00/T00` D4）；`native_decide`、`decide +native`、`bv_decide` 出现即失败，除非在 `verification/tcb.json` 登记为可信基项；证明模块中的原生判定（含 `bv_tac` 的 SAT 阶段由 `bv_decide` 按每处使用生成的私有公理）挑战写不出，0.1 中登记了也过不了下一条的 comparator，第一个需要它的目标先经计划变更另立 S 级行（负责人 2026-11-14 决定，[计划变更](krepi-id-migration.md#krepi01v00t05-批-3-之前的计划变更2026-11-14)）。
- **合并前的硬门**：公理白名单报告、`leanchecker`、comparator（`lake comparator`：挑战取已证的陈述，布局见 [Lean 布局](#形式化验证的组织) 一条，`permitted_axioms` 取上一条的审计在同一运行中对该目标已证定理报告并放行的公理（可含 `tcb.json` 登记的项），另加 `propext`、`Classical.choice`、`Quot.sound`，`sorryAx` 与证明模块的私有名字除外，是上一条所列该目标放行集合的子集；挑战写不出的名字不另放行：证明模块中的原生判定（含 `bv_tac` 的 SAT 阶段）判 REJECTED 或工具失败，被用到而只在挑战导入之外声明的受信公理或 `axioms.json` 公理判工具失败，见 ADR-0023 G-25 及其“后续变更”中的读法注记）与 `formal guard`，与分片门结论一起列为 required 检查（`krepi/0.1/V00/T05`）。
- **阶段声明之前**：在 `krepi/0.1/V00/T04` 的待合并 head 上，用 comparator 加一个支持所固定 Lean 版本的最新外部 checker（开工记录在 nanoda、lean4lean 等中选定）复查声明的目标集一次，当日核对 Lean、Aeneas、Charon 的安全公告。
- **安全公告**：Lean、Aeneas 或 Charon 发布安全公告或 kernel soundness 修复时，按触发检查第 11 行核对所固定的版本，受影响时在当前阶段的证明工程里程碑（0.1 为 `krepi/0.1/V00`）新建 S 级升级行。
- **工具链金丝雀**：非 required 的每周作业用 Aeneas 的主线提交、其 `backends/lean/lean-toolchain` 指定的 Lean，以及该提交钉住的 Charon 与 Rust nightly 跑一次门，只记录破坏，不阻断合并；正式升级按触发检查第 1 行另立任务，按 krepi `docs/formal-upgrade.md` 的升级手册修复证明并记录修复成本（`krepi/0.1/V00/T09`）。

### AI agent 参与证明

- **分工**：定理陈述、规格、公理选择、循环不变量与抽象设计由人负责，或经负责人审定；agent 负责证明修复与结构性引理。
- **机械限权**：`cargo xtask formal guard` 在证明 PR 改动陈述侧（陈述哈希记在 `verification/statements.json`，定义见 [Lean 布局](#形式化验证的组织) 一条）、`externals/`、公理声明或 Rust 源码（`src/`，读法见 [仓库内部布局与拆仓触发](#仓库内部布局与拆仓触发)）时失败；陈述哈希的变化只允许出现在带 `spec` 标签、PR 描述写有审查记录与负责人批准的编号及所批准的陈述哈希的陈述 PR 中（编号与本仓库记录的对应只记在本仓库），只做到 A2 的组件写 A2 审查记录的编号，负责人抽查（[验证分级](#验证分级)）（护栏 13）。
- **检查点**：规格行、精化行与组合行的第一个 PR 只交付规格或定理陈述骨架，陈述审查通过之后才开始证明；证明 PR 只能针对 `statements.json` 中已登记的陈述。
- **作者分离**：规格作者与证明作者是不同的 agent 会话，作者以不透明编号写入 PR 描述（编号与会话的对应只记在本仓库；`krepi/0.1/V00/T09` D6 在 krepi 的 PR 模板中加入对应字段）；审查者先审性质层与规格测试定理，再审状态机，审查清单含活性与终止条目，审查者核对正例、拒绝行为与反例，不只读定理名。
- **标签**：含 AI 生成证明的 PR 带 `ai-proof` 标签，收据记录该标签。
- **规划说明**：LLM 证明能力的公开数字只作预期参照，不作预算依据；V 侧预算以 `krepi/0.1/V02/T03` 的实测校准。

## 跨项目关系

- **kalyx（`casxi-lab/kalyx`，κάλυξ，CAS 库）**：随三个仓库一起公开。CAS 在 kalyx 从地基重建（[ADR-0024](../docs/decisions/0024-kalyx-refoundation.md)，计划见 [kalyx 交付计划](kalyx.md)）；casxi-cas 冻结在 `f2d2fba`，不迁入 kalyx，只作参考与差分神谕（OD-K06 结案）。`krepi/0.1/F04/T07` 按 [submodule 规则](../docs/governance/submodules.md) 锁定 kalyx 的标签提交（R02 锁定为 `v0.1.0`），`krepi/0.1/F06/T01` 锁定 `v0.3.0`（KD-33 取 (b)），让 CAS 作为普通 EL0 程序在 krepi 上运行。
- **CAS 的公开路径**：锁定的 CAS 源码是 kalyx 的公开 MIT 提交，含它的 R03 镜像与收据同其他镜像一样进入公开 CI 与 release asset（OD-K09 取 (b)，ADR-0024）。casxi-cas 保持私有，本计划不公开它的任何部分。
- **形式化工具**：krepi 的门按需求清单在 krepi 中实现，照抄的 CAS 项目函数以 MIT 发布（ADR-0018 的批准覆盖这部分）。kalyx 在固定的 krepi 提交上照抄 krepi 的形式化工具，首次照抄之后每版实例化时对照 krepi main 同步一次，版本内不再同步，镜像按摘要取自 krepi（OD-C01 取照抄，[ADR-0028](../docs/decisions/0028-kalyx-0.2-instantiation.md)；各版的基线与做法见 [kalyx 交付计划](kalyx.md#跨项目关系)）。照抄不给 krepi 增加义务：krepi 的任务行、判据、推进队列与预算不因 kalyx 改变，kalyx 不请 krepi 新增或前移任务，所同步的 krepi 提交上尚未实现的门功能由 kalyx 记 OPEN；kalyx 在副本中发现的工具缺陷告知 krepi 会话，由 krepi 决定是否登记发现；krepi 的工具与镜像改动到 kalyx 下一版同步时才带入，krepi 不承担 kalyx 的兼容义务，镜像的公开与保留也不是 krepi 对 kalyx 的义务。
- **kosmo（`casxi-lab/kosmo`，κόσμος，桌面环境与桌面应用 GUI 开发框架）**：显示协议与显示服务器、GUI 框架与 SDK、桌面环境与系统界面都在 kosmo（[ADR-0033](../docs/decisions/0033-kosmo-long-term-plan.md)）；与 krepi 同时初始化，随三个仓库一起公开。R04 的交互闭环使用 kosmo，krepi 侧的落点在目标全集 0.2「R04 交互闭环」。krepi 的显示与输入驱动以显示设备服务与输入设备服务交给 kosmo 的显示服务器，分界见 [计划变更](krepi-id-migration.md#随-kosmo-显示栈定位的计划变更2026-11-09)；kosmo 定义的设备端口与传输端口由 krepi 的集成入口实现（集成入口以 submodule 锁定 kosmo 的标签提交），kosmo 不依赖 krepi 的 crate。
- **kyto（`casxi-lab/kyto`，κύτος，硬件：电气设计、结构设计与 HIL）**：按 [ADR-0031](../docs/decisions/0031-kyma-kyto-hardware-line.md) 立项、按 [ADR-0036](../docs/decisions/0036-kyma-into-kyto-and-hil.md) 并入原 kyma，在 `casxi-lab` 建仓，2026-11-10 按 ADR-0036 决策 12 转公开，计划见 [kyto 交付计划](kyto.md)；kyma 已归档（[归档记录](../progress/history/maintenance/2026-11-10-kyma-archive.md)，计划冻结在 [kyma 计划归档](archive/kyma.md)）；krepi 侧的承接见目标全集的跨项目条目。kyto 管 HIL 怎样运行（工具、板型描述、收据格式与判定原语、自检、实验台硬件），krepi 管运行什么、怎样算通过（HIL 回归清单、版本登记表、krepi 的 Pi 5 判据与结论）；kyto 可按固定提交照抄 krepi 公开的 MIT 源码，在 kyto 写来源记录（krepi 的提交与路径），照抄不给 krepi 增加义务；krepi 的构建与检查不依赖 kyto，kyto 不依赖 krepi 的 crate（ADR-0036 决策 5、6；负责人 2026-11-10）；krepi 不以 git 依赖或 submodule 固定 kyto，所用 kyto 提交只记在收据与版本登记表；kyto 发现的 krepi 源码缺陷告知 krepi 会话，由 krepi 决定是否登记发现（同 kalyx 的先例）。私有实验室实例库 `casxi-lab/ktema` 不是产品仓库，在 `kyto/0.1/H00/T02` 或 `krepi/0.1/F00/T04` 中先开工者开工时建立（ADR-0036 决策 6）。kyto 首个产品有横握手持直板（简称横握）与翻盖小本（简称翻盖）两个形态族，横握领先一版；两族的首版整机样机都是 CM5 加 kyto 自研载板，载板的核心电路块两族共用、每族一块主板；开发板为 Pi 5 整板与 CM5 加官方 CM5 IO Board（[ADR-0039](../docs/decisions/0039-kyto-form-families-and-cm5-platform.md)，修订 ADR-0004）。krepi 0.1 与 kyto 0.1「HIL 首版」（`kyto/0.1/H00`）只用 Pi 5；CM5 的板级支持从 0.2 起，见目标全集 0.2「CM5 板级支持」与跨项目条目 kyto「CM5 载板」「HIL 的 CM5 板型」。
- **跨项目阶段**：[路线图](roadmap.md) 的 R01 在 0.1 收尾，R03 在 0.1 交付 System 侧收据，R04 在 0.2，R05 与 R06 在 0.3；0.4、0.5 的开放平台没有对应的 R 阶段。
- **其他产品名与仓库**：整机与总品牌 casξ 只登记，不建仓；绘图 kamp、形式化工作台 krino 与动态几何 kyklo 按 [ADR-0029](../docs/decisions/0029-kamp-krino-kyklo-repositories.md) 在 `casxi-lab` 建仓，没有产品代码与计划，krepi 侧的承接见目标全集“其他组件”一行。
