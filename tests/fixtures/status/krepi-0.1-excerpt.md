# krepi 0.1 阶段：当前状态

- 更新时间：2026-11-11（America/Los_Angeles）。
- 范围、依赖、完成判据与 [推进队列](../../plans/krepi-0.1.md#推进队列) 见 [0.1 阶段计划](../../plans/krepi-0.1.md)；编号规则、护栏与收据规则见 [krepi 交付计划](../../plans/krepi.md)；后续阶段的范围见 [目标全集](../../plans/krepi-target-scope.md)；旧编号与作废编号见 [旧编号对照](../../plans/krepi-id-migration.md)；冻结的 System 状态见 [状态页归档](../archive/system.md)。
- 规则：状态值的含义见 [跟踪约定](../../docs/governance/tracking.md#工作状态与验证结果)，开工、停止与记录规则见 [任务边界与防扩张规则](../../docs/governance/task-scoping.md)。状态行第 4 列不超过 300 个字符，只写判据勾选、批次、阻塞与链接，叙述放在历史记录。里程碑行的 IN PROGRESS 表示已有任务开工或结案、尚未全部完成。预留行 `krepi/0.1/F03/T10`、`krepi/0.1/F03/T11`、`krepi/0.1/V00/T08` 在发现登记中有归属条目时才可执行，空闲时为 PLANNED，不占活动位（[ADR-0018](../../docs/decisions/0018-krepi-0.1-plan-change.md) 决策 6）。

负责人于 2026-11-03 决定重新立项（[ADR-0017](../../docs/decisions/0017-krepi-refoundation.md)，过程见 [重新立项记录](../history/krepi/2026-11-03-refoundation.md)），0.1 阶段从本日开始；同日决定 0.1 计划变更（[ADR-0018](../../docs/decisions/0018-krepi-0.1-plan-change.md)，过程见 [计划变更记录](../history/krepi/2026-11-03-plan-change.md)）：规格先行，形式化验证扩为证明工程 `krepi/0.1/V00` 与按组件的 `krepi/0.1/V01` 至 `krepi/0.1/V11`；三个仓库经 `krepi/0.1/F00/T07` 公开（MIT，版权人 “The casξ Authors”）；CI 只用 GitHub 托管 runner，Pi 5 HIL 收据存私有库 `casxi-lab/krepi-hil`。同日的 [ADR-0019](../../docs/decisions/0019-krepi-layout-tiers-checkpoints.md)（过程见 [布局、分级与检查点记录](../history/krepi/2026-11-03-layout-tiers-checkpoints.md)）确定 0.1 期间单仓可拆的内部布局、按角色的验证分级与 0.1 内的五个版本检查点，`krepi/0.1/F00/T01` 在它合并之后开工。krepi、kosmo、kalyx 已在 `casxi-lab` 下建立（`krepi/0.1/F00/T00`），2026-11-04 转为 public（`krepi/0.1/F00/T07`），`main` 是负责人决定改写历史后的单个根提交；三仓的 CI 与 main 规则集自 `krepi/0.1/F00/T02` 起建立，尚无实机收据。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| krepi/0.1/F00 | IN PROGRESS | NOT RUN | 仓库与工程基座；T00–T03、T06–T08 已关闭，T04、T05 未开工 |
| krepi/0.1/F01 | IN PROGRESS | NOT RUN | 架构与安全基线（决策）；T00–T03、T06 已关闭（ADR-0020–ADR-0022、ADR-0034、ADR-0035），T04、T05、T07 未开工 |
| krepi/0.1/F04 | IN PROGRESS | NOT RUN | 常驻 root 与 ABI v1；T08 已开工，T00–T07、T09、T10 未开工 |
| krepi/0.1/V11 | PLANNED | NOT RUN | 进程生命周期状态机的规格与精化 |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| krepi/0.1/F00/T00 | COMPLETE | PASS | D1–D6 均已勾选；`casxi-lab` 三仓 `main`：krepi `ac5b5f0`、kosmo `f123dcd`、kalyx `772b04f`；D1、D6 见 [关闭记录](../history/krepi/2026-11-03-f00-t00-close.md)，D2–D5 见 [开工记录](../history/krepi/2026-11-03-f00-t00-start.md) |
| krepi/0.1/F00/T04 | BLOCKED | NOT RUN | 队列第 23 位；负责人暂停（2026-11-10）：`kyto/0.1/H00` 的关闭记录合入前不开工、不占活动位；解除条件：该记录合入（[计划变更](../../plans/krepi-id-migration.md#拆分-krepi01f00t04-的计划变更2026-11-10)）；需要 Pi 5、继电器与 TFTP 主机（TS-11）；夜间 HIL 的固定维护人是负责人，夜间 FAIL、实验台故障、拒绝运行或收据不作证据时登记发现，在下一个工作会话内分派 |
| krepi/0.1/F00/T05 | PLANNED | NOT RUN | 队列第 26 位；依赖均已 COMPLETE，随 `krepi/0.1/F04/T08` 恢复离开活动位（2026-11-11），未写开工记录 |
| krepi/0.1/F03/T07 | COMPLETE | PASS | D1–D4 均已勾选；krepi #35 `0f2fc85`（objects，向量 36 项）、#38 `5e3c8d8`（capabilities，向量 38 项）；负责人认可 3 项偏离；KD-121、KD-124、KD-125 新登记，KD-108 改写；见 [关闭记录](../history/krepi/2026-11-10-f03-t07-close.md)、[开工记录](../history/krepi/2026-11-10-f03-t07-start.md)、[批 1](../history/krepi/2026-11-10-f03-t07-batch1.md) |
| krepi/0.1/F03/T08 | COMPLETE | PASS | D1–D5 均已勾选；krepi #41 `7c1d4bf`（scheduling）、#42 `7b131a5`（ipc-waits 与 capabilities 一格）；负责人认可 3 项偏离；KD-142–KD-144 新登记，KD-106、KD-125 已删去；见 [关闭记录](../history/krepi/2026-11-11-f03-t08-close.md)、[开工记录](../history/krepi/2026-11-10-f03-t08-start.md)、[批 1](../history/krepi/2026-11-11-f03-t08-batch1.md) |
| krepi/0.1/F04/T08 | IN PROGRESS | NOT RUN | 队列第 20 位；D3 已勾选（批 1：vm，krepi #43 `540baf6`），D5 推进 7/28 与规则来源 1/4；批 1 后负责人暂停，2026-11-11 [恢复](../history/krepi/2026-11-11-f04-t08-batch1.md#恢复)；含开工时的[计划变更](../../plans/krepi-id-migration.md#krepi01f04t08-开工时的计划变更2026-11-11)；KD-161–KD-163 新登记；见 [开工记录](../history/krepi/2026-11-11-f04-t08-start.md) |
| krepi/0.1/V11/T01 | PLANNED | NOT RUN | 队列第 67 位 |

## 版本检查点

任务集、检查点门与标签规则见 [0.1 阶段计划](../../plans/krepi-0.1.md#版本检查点)；各任务的进度只看上文的任务状态行。检查点门满足并打标签后，标签列写标签与它指向的提交，收据列链接 casxi-build 的检查点记录。

| 版本（标签） | 标签 | 收据 |
| --- | --- | --- |
| `v0.1.0-dev.1` | 未打 | — |
| `v0.1.0-dev.2` | 未打 | — |
| `v0.1.0-dev.3` | 未打 | — |
| `v0.1.0-dev.4` | 未打 | — |
| `v0.1.0` | 未打 | — |

## 下一步

按 [推进队列](../../plans/krepi-0.1.md#推进队列) 投影；活动位是队列中前 3 个可执行条目（TS-17）。

1. `krepi/0.1/F04/T08`（第 20 位，活动，进行中；D3 已勾选；负责人 2026-11-11 暂停后恢复）：批 2 为 creation 与 lifecycle 组件（`docs/domains/objects-capabilities/` 下）的需求与契约（勾选 D2、D4，推进 D5 到 21/28 与规则来源 3/4）；预算 M，krepi ≤3 个 PR，用 1 个。
2. `krepi/0.1/V00/T07`（第 22 位，依赖均已 COMPLETE，随 `krepi/0.1/V00/T06` 关闭进入活动位，未开工）：开工前写开工记录；每目标分片、收据合并、测量与按实测的效率机制，D6 的校准分片用 `krepi/0.1/V00/T06` 的校准目标；预算 L，krepi ≤6 个 PR；完整门 ≤2 次。
3. `krepi/0.1/F00/T04`（第 23 位，依赖均已 COMPLETE，负责人暂停记 BLOCKED，`kyto/0.1/H00` 的关闭记录合入前不开工、不占活动位）：Pi 5 HIL 的版本登记表、回归清单与夜间运行，以「HIL 首版」的固定提交可用为判据级前提；预算 M，≤4 PR（krepi 与 ktema 合计）。
4. `krepi/0.1/F01/T04`（第 25 位，无依赖，在活动位，未开工）：开工前问负责人，再写开工记录；显示与输入（krepi 一侧）与连接方式的比较提案与 ADR；预算 S，krepi 1 个 PR。
5. `krepi/0.1/F00/T05`（第 26 位，依赖均已 COMPLETE，随 `krepi/0.1/F04/T08` 恢复离开活动位，未开工）：开工前写开工记录；已知失败台账、`cargo xtask check` 的台账检查与收据来源规则；预算 S，krepi 1 个 PR。

## 待负责人决定

下列事项需要负责人决定；涉及的任务在决定前停在对应判据（TS-07 第 8 项；决策任务在 ADR 判据上等负责人决定时仍为 IN PROGRESS、占住活动位，不记 BLOCKED，见 [krepi 交付计划](../../plans/krepi.md#任务行与执行)“条文对应”），agent 不调查替代方案。决定记入 ADR 或计划变更后，从本表删除该行并在历史记录中注明。OD-K01（CI runner 与分支保护）与 OD-K07（许可证）已由 [ADR-0018](../../docs/decisions/0018-krepi-0.1-plan-change.md) 作出结论，删除情况见 [计划变更记录](../history/krepi/2026-11-03-plan-change.md)；OD-K12、OD-K13、OD-K14 分别已由 [ADR-0020](../../docs/decisions/0020-krepi-threat-model-integrity.md)、[ADR-0021](../../docs/decisions/0021-krepi-object-abi-vm-execution.md)、[ADR-0022](../../docs/decisions/0022-krepi-extraction-blockers.md) 作出结论，删除情况见 [F01 决策记录](../history/krepi/2026-11-05-f01-decisions.md)；OD-K15 已由 [ADR-0023](../../docs/decisions/0023-krepi-proof-gate.md) 作出结论，删除情况见 [计划变更记录](../history/krepi/2026-11-05-proof-gate-plan-change.md)；OD-K16 由负责人 2026-11-06 决定取 (b)，删除情况见 `krepi/0.1/V00/T00` [开工记录](../history/krepi/2026-11-05-v00-t00-start.md#开工后的决定2026-11-06)；OD-K06、OD-K09、OD-K10 已由 [ADR-0024](../../docs/decisions/0024-kalyx-refoundation.md) 作出结论，删除情况见 [随附变更](../../plans/krepi-id-migration.md#2026-11-06-随-kalyx-立项的随附变更)；OD-K03（R04、R05 器件选型的时间与硬件仓库的建立）已由 [ADR-0031](../../docs/decisions/0031-kyma-kyto-hardware-line.md) 作出结论：硬件线现在启动，电气 kyma 与结构 kyto 立项，两仓在 ADR-0031 合入之后于 `casxi-lab` 建立（private），不设排期目标；R04 收据仍用开发显示与登记型号的 USB 键盘，产品屏与键盘驱动只在 0.2 实例化时样件已在实验台上才进 0.2，否则进 0.3「产品屏与键盘驱动」；`krepi/0.1/F01/T04` 前移到 `krepi/0.1/V00/T05` 之后，删除情况见 [随附的计划变更](../../plans/krepi-id-migration.md#随硬件线启动的计划变更2026-11-08)；OD-K17–OD-K20 由负责人 2026-11-08 登记时即作出决定（comparator 的回退、`bv_tac` 与原生判定公理、`krepi/0.1/F00/T04` 的建库与采购授权、决策任务等待 ADR 时的状态），不进本表，内容与落点见 [计划变更记录](../history/krepi/2026-11-08-plan-change.md#待负责人决定的变化)；OD-K04、OD-K21、OD-K22 已由 [ADR-0034](../../docs/decisions/0034-krepi-process-posix-linux-baseline.md) 作出结论（`krepi/0.1/F01/T02` 的 D3），删除情况见 [F01/T02 决策记录](../history/krepi/2026-11-09-f01-t02-decisions.md)；OD-K23、OD-K24 已由 [ADR-0035](../../docs/decisions/0035-krepi-storage-boot-device-trust.md) 作出结论（`krepi/0.1/F01/T03` 的 D3），删除情况见 [F01/T03 决策记录](../history/krepi/2026-11-09-f01-t03-decisions.md)；OD-K26（`krepi/0.1/F00/T04` 在 ADR-0036 与拆分它的 krepi 计划变更合入之前不开工）由 [该计划变更](../../plans/krepi-id-migration.md#拆分-krepi01f00t04-的计划变更2026-11-10) 办完，负责人 2026-11-10 同时决定本任务在「HIL 首版」关闭前暂停（见其状态行），删除情况见 [拆分记录](../history/krepi/2026-11-10-f00-t04-split.md)。

| 编号 | 待决定事项 | 涉及任务 | 决定前的处理 |
| --- | --- | --- | --- |
| OD-K02 | 构建系统与固定工具链版本（原 OD-06）：是否引入 Nix、Docker 等新构建系统；rustc、Clang、lld 与 QEMU 固定的版本 | `krepi/0.1/F00/T01` | 用开工时使用的版本固定，沿用 Cargo 与 `cargo xtask`，不引入新构建系统；清单按宿主分列（CI 为 linux-aarch64，本地为 darwin-arm64）；负责人决定的版本与之不同时以计划变更调整。形式化工具的版本不在本项，见 `krepi/0.1/V00/T00` |
| OD-K05 | Linear：恢复同步，还是在跟踪约定里明确停用 | — | 不向 Linear 写入 krepi 编号，状态只以本页为准 |
| OD-K08 | EL1 调用图与栈上界工具的选型与固定方式；最迟在 `krepi/0.1/F04/T04`（队列第 74 位）开工之前决定 | `krepi/0.1/F04/T09` | `krepi/0.1/F04/T09` 先做 D4、D5（QEMU 与 Pi 5 的应急栈探针），在 D1 停止，D2、D3 不开工；栈最坏界仍为 0.2「证明门的预算、复用与进展登记」的 OPEN |
| OD-K11 | 拆仓复核：krepi 是否、何时、按什么边界拆成多个仓库。触发条件见 [仓库内部布局与拆仓触发](../../plans/krepi.md#仓库内部布局与拆仓触发)：交付目标全集 0.4「平台 ABI/SDK v1 稳定契约」；第三方移植准备入库；用户态快速线超过 20 min，或 Actions 缓存逼近 10 GB；出现外部的 SDK 消费者或独立的贡献者。第 5 条“OD-C01 决定拆出共享形式化工具仓”不再触发（OD-C01 取照抄，[ADR-0028](../../docs/decisions/0028-kalyx-0.2-instantiation.md)） | — | 保持单仓（ADR-0019）：内核工作区、`verification/` 与用户态工作区三块，两个工作区各有 `Cargo.lock`，依赖方向由 `cargo xtask check` 检查；任一触发条件成立时登记发现，在最近的阶段边界复核，结论写成新的 ADR；内核与它的规格、证明不拆 |

## 发现登记

执行中发现、不在当前任务冻结清单内的问题登记在此（TS-08），当前任务不处理；归属任务开工时把相关条目纳入开工记录或拒绝。

| 编号 | 日期 | 发现 | 建议归属 |
| --- | --- | --- | --- |
| KD-01 | 2026-11-04 | krepi `docs/formal-verification.md`@`786f3f4` :191–204 的 trusted boundary 表没有侧信道一行，与 ADR-0018 的 12 类可信基（含“侧信道（明确排除）”）不一致；`krepi/0.1/F01/T00` 开工时发现 | `krepi/0.1/V00/T10` |
| KD-21 | 2026-11-05 | 内核形式化契约（`docs/architecture/kernel-formal-verification.md:118`）要求锁序在开通共享访问之前固定，开通跨核共享的是 0.2「SMP 内核与合并镜像」（`plans/krepi-target-scope.md:287`），而 0.2「证明：SMP 原语与并发后端」（`:296`）只比较锁的数目与粒度；目标全集与计划都没有条目承接锁序（ADR-0021 决策 5） | 负责人决定：实例化 0.2 时归入其中一个条目 |
| KD-33 | 2026-11-06 | 随 kalyx 立项（[ADR-0024](../../docs/decisions/0024-kalyx-refoundation.md)），`krepi/0.1/F04/T07` 锁定 kalyx `v0.1.0`；kalyx 0.1 的 R02 切片只走精确计算、禁用 libm，没有 f64 路径，`krepi/0.1/F06/T01` D5 的 FMADD 与 FSQRT 确认（目标全集 IF-21 第 5 项）在该提交上无从执行。负责人 2026-11-06 选 (b)：`krepi/0.1/F06/T01` 改锁 kalyx `v0.3.0`，D1、D4、D5 按此改写，见 [随附变更](../../plans/krepi-id-migration.md#2026-11-06-随-kalyx-立项的随附变更) | 负责人（随 ADR-0024 审阅），在 `krepi/0.1/F06/T01` 开工之前；已决定，取 (b) |
| KD-34 | 2026-11-06 | krepi `docs/conventions/provable-subset.md:115–118`（@`c880c4c`）写 R1 的提取“generates no Lean”；资格用例 `r1-function-item-value` 在固定工具链与 CAS 的旧工具链（Charon 0.1.281、Aeneas `d119a47`）上都是 Aeneas 以 1 退出、仍写出部分 `Funs.lean`，其中 `any_active` 的函数体为 `sorry`（[批 3 记录](../history/krepi/2026-11-06-v00-t00-batch3.md)） | 负责人决定是否经计划变更改写该项（ADR-0022 决策 1；`krepi/0.1/F01/T06` 已结案，TS-05） |
| KD-35 | 2026-11-06 | krepi `docs/conventions/provable-subset.md:243–264`（@`c880c4c`）把 `Result::map_err` 列为 R4 中接收闭包的组合子（:245–246）并以它为示例（:258–264），Outcome 写 R4“Translated with unproved external declarations”（:249）；Aeneas 库在 `d119a47` 与 `4acbb6d` 都已定义 `map_err`（`backends/lean/Aeneas/Std/Core/CoreResult.lean`），资格用例 `r4-closure-callback` 完整翻译、没有外部项；Outcome 所举的 `Option::filter` 仍是外部声明（[批 3 记录](../history/krepi/2026-11-06-v00-t00-batch3.md)） | 同 KD-34 |
| KD-40 | 2026-11-07 | krepi 没有 `spec`、`proof` 标签（2026-11-10 只读 `gh api repos/casxi-lab/krepi/labels`：默认标签、`accessibility`、`formal-measure`、`full-check` 与 `ai-proof`；`ai-proof` 由 `krepi/0.1/V00/T06` 批 2 建立，[批 2 记录](../history/krepi/2026-11-10-v00-t06-batch2.md)）；guard 已有的规则（krepi `xtask/src/formal/guard.rs`@`b7c2b5d` :77–111）与 `krepi/0.1/V00/T09` D6 的两条新规则按这些标签判定，建立标签是远端操作（TS-11），没有任务行承接（[开工记录](../history/krepi/2026-11-07-v00-t09-start.md)） | 首个使用者 `krepi/0.1/V01/T00`（ADR-0023 G-33）开工时由负责人授权建立 |
| KD-87 | 2026-11-09 | 要求 SHA 钉住之后，GitHub 管理的动态 workflow 能否运行取决于 GitHub 是否豁免它：CodeQL 默认设置按 GitHub 2025-11-25 的更新说明不受组织级 Actions 策略限制（说明没有提 SHA 钉住与仓库级策略）；上游 github/codeql#21732（open）报告 Copilot 代码审查与 GHAS 动态分析的动态 workflow 以可变标签引用 action，在要求 SHA 钉住时失败或一直排队。krepi、kosmo、kalyx 开工时只有 CodeQL 一个动态 workflow，Dependabot 安全更新关闭；以后启用 Dependabot 更新或 Copilot 代码审查时可能被收紧后的设置挡住（[开工记录](../history/krepi/2026-11-09-f00-t08-start.md)）。`krepi/0.1/F00/T08` 的 D3 只实测了 CodeQL：三仓在仓库级 `allowed_actions: selected`、`sha_pinning_required: true` 下的第一次默认设置运行都为 success，作业仍按标签取用 `actions/checkout@v6` 与 `github/codeql-action@v4`，没有被挡住（[关闭记录](../history/krepi/2026-11-10-f00-t08-close.md)） | 负责人决定：启用这类功能之前核对，或在计划中写明 |
| KD-140 | 2026-11-10 | HIL 收据公开时的暴露：kyto 的收据格式保存串口的原始字节与电源命令（`kyto/0.1/H00/T00` D4，`plans/kyto-0.1.md:79`）。Pi 5 固件日志可能含 MAC、板卡序列号与地址；板型描述中的 TFTP 读取行（同一任务 D3）含 TFTP 服务器地址与路径前缀，固件的默认前缀即板卡序列号；电源命令中可能有继电器编号。TFTP 服务器地址、路径前缀与继电器编号属于实例配置，按 ADR-0036 决策 4、6 与 `kyto/0.1/H00/T02` D4（:81）只放在 ktema；kyto 只在入库的录制转录与模糊测试语料中去掉地址、MAC 与板卡序列号（`kyto/0.1/H00/T01` D3、D6，:80）。而 `krepi/0.1/F06/T01` D6（`plans/krepi-0.1.md:364`）与 0.1 阶段门第 1 条（:25）要把镜像与收据作为公开的 krepi 的 release asset 保存，附 SHA-256。收据只由工具写出、经格式校验并按 SHA-256 引用；到 `krepi/0.1/F06/T01` 再去敏，得到的文件不是工具写出的，SHA-256 也与关闭记录所引的 ktema 收据不同。可选的做法：工具一侧生成收据的公开版本（在收据格式定稿前加入代价最小），或负责人接受这些信息公开（[拆分 krepi/0.1/F00/T04 的计划变更](../../plans/krepi-id-migration.md#拆分-krepi01f00t04-的计划变更2026-11-10)） | `kyto/0.1/H00/T00` 的开工记录（收据格式定稿前，经 kyto 发现登记 MD-03 转交，[kyto 0.1 状态](kyto-0.1.md#发现登记)）；发布一步仍在 `krepi/0.1/F06/T01`；MD-03 处置后，由其后第一个 krepi 会话删去本条，或改归 `krepi/0.1/F06/T01` |
