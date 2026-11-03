# krepi 0.1 阶段：当前状态

- 更新时间：2026-11-03（America/Los_Angeles）。
- 范围、依赖、完成判据与 [推进队列](../../plans/krepi-0.1.md#推进队列) 见 [0.1 阶段计划](../../plans/krepi-0.1.md)；编号规则、护栏与收据规则见 [krepi 交付计划](../../plans/krepi.md)；后续阶段的范围见 [目标全集](../../plans/krepi-target-scope.md)；旧编号见 [旧编号对照](../../plans/krepi-id-migration.md)；冻结的 System 状态见 [状态页归档](../archive/system.md)。
- 规则：状态值的含义见 [跟踪约定](../../docs/governance/tracking.md#工作状态与验证结果)，开工、停止与记录规则见 [任务边界与防扩张规则](../../docs/governance/task-scoping.md)。状态行第 4 列不超过 300 个字符，只写判据勾选、批次、阻塞与链接，叙述放在历史记录。里程碑行的 IN PROGRESS 表示已有任务开工或结案、尚未全部完成。

负责人于 2026-11-03 决定重新立项（[ADR-0017](../../docs/decisions/0017-krepi-refoundation.md)，过程见 [重新立项记录](../history/krepi/2026-11-03-refoundation.md)），0.1 阶段从本日开始。krepi、kosmo、kalyx 的初始内容已在本地准备，`casxi-lab` 下的仓库尚未建立，因此还没有推送，也没有 CI 或实机收据。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| krepi/0.1/F00 | IN PROGRESS | NOT RUN | 仓库与工程基座；T00 进行中，T01–T05 未开工 |
| krepi/0.1/F01 | PLANNED | NOT RUN | 架构与安全基线（决策）；T00–T06 未开工 |
| krepi/0.1/F02 | PLANNED | NOT RUN | 启动与平台搬运（QEMU virt 与 Pi 5） |
| krepi/0.1/F03 | PLANNED | NOT RUN | 内核对象核心（新存储与事务模型，按多核设计） |
| krepi/0.1/F04 | PLANNED | NOT RUN | 常驻 root 与 ABI v1 |
| krepi/0.1/F05 | PLANNED | NOT RUN | 原生 SDK 与静态运行时 |
| krepi/0.1/F06 | PLANNED | NOT RUN | 作业服务与 R03 |
| krepi/0.1/V00 | PLANNED | NOT RUN | 证明工程与首批目标 |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| krepi/0.1/F00/T00 | IN PROGRESS | NOT RUN | 三仓初始提交在 casxi-build 临时分支 `staging/krepi`、`staging/kosmo`、`staging/kalyx`（`ac5b5f0`、`f123dcd`、`772b04f`）；D2–D5 已取得，见 [开工记录](../history/krepi/2026-11-03-f00-t00-start.md)；D1 待 `casxi-lab` 建库后推送 |
| krepi/0.1/F00/T01 | PLANNED | NOT RUN | 队列第 2 位；依赖 `krepi/0.1/F00/T00` |
| krepi/0.1/F00/T02 | PLANNED | NOT RUN | 队列第 6 位；runner 与分支保护待 OD-K01 |
| krepi/0.1/F00/T03 | PLANNED | NOT RUN | 队列第 7 位 |
| krepi/0.1/F00/T04 | PLANNED | NOT RUN | 队列第 13 位；需要 Pi 5、继电器与 TFTP 主机（TS-11） |
| krepi/0.1/F00/T05 | PLANNED | NOT RUN | 队列第 15 位 |
| krepi/0.1/F01/T00 | PLANNED | NOT RUN | 队列第 3 位；无依赖，在活动位，未写开工记录 |
| krepi/0.1/F01/T01 | PLANNED | NOT RUN | 队列第 4 位；无依赖，在活动位，未写开工记录 |
| krepi/0.1/F01/T02 | PLANNED | NOT RUN | 队列第 10 位；涉及 OD-K04 |
| krepi/0.1/F01/T03 | PLANNED | NOT RUN | 队列第 11 位 |
| krepi/0.1/F01/T04 | PLANNED | NOT RUN | 队列第 36 位；器件参数待 OD-K03 |
| krepi/0.1/F01/T05 | PLANNED | NOT RUN | 队列第 37 位；器件参数待 OD-K03 |
| krepi/0.1/F01/T06 | PLANNED | NOT RUN | 队列第 5 位；交付物写入 krepi 仓库 |
| krepi/0.1/F02/T00 | PLANNED | NOT RUN | 队列第 9 位 |
| krepi/0.1/F02/T01 | PLANNED | NOT RUN | 队列第 12 位 |
| krepi/0.1/F02/T02 | PLANNED | NOT RUN | 队列第 16 位；Pi 5 判据经 HIL |
| krepi/0.1/F02/T03 | PLANNED | NOT RUN | 队列第 30 位；Pi 5 判据经 HIL |
| krepi/0.1/F03/T00 | PLANNED | NOT RUN | 队列第 17 位 |
| krepi/0.1/F03/T01 | PLANNED | NOT RUN | 队列第 18 位 |
| krepi/0.1/F03/T02 | PLANNED | NOT RUN | 队列第 21 位 |
| krepi/0.1/F03/T03 | PLANNED | NOT RUN | 队列第 22 位 |
| krepi/0.1/F03/T04 | PLANNED | NOT RUN | 队列第 19 位 |
| krepi/0.1/F04/T00 | PLANNED | NOT RUN | 队列第 23 位 |
| krepi/0.1/F04/T01 | PLANNED | NOT RUN | 队列第 26 位 |
| krepi/0.1/F04/T02 | PLANNED | NOT RUN | 队列第 24 位 |
| krepi/0.1/F04/T03 | PLANNED | NOT RUN | 队列第 25 位 |
| krepi/0.1/F04/T04 | PLANNED | NOT RUN | 队列第 31 位 |
| krepi/0.1/F05/T00 | PLANNED | NOT RUN | 队列第 29 位；涉及 OD-K04、OD-K07 |
| krepi/0.1/F05/T01 | PLANNED | NOT RUN | 队列第 32 位；Pi 5 判据经 HIL |
| krepi/0.1/F06/T00 | PLANNED | NOT RUN | 队列第 33 位 |
| krepi/0.1/F06/T01 | PLANNED | NOT RUN | 队列第 34 位；CAS 来源仓库见 OD-K06 |
| krepi/0.1/V00/T00 | PLANNED | NOT RUN | 队列第 8 位 |
| krepi/0.1/V00/T01 | PLANNED | NOT RUN | 队列第 20 位 |
| krepi/0.1/V00/T02 | PLANNED | NOT RUN | 队列第 27 位 |
| krepi/0.1/V00/T03 | PLANNED | NOT RUN | 队列第 28 位 |
| krepi/0.1/V00/T04 | PLANNED | NOT RUN | 队列第 35 位 |
| krepi/0.1/V00/T05 | PLANNED | NOT RUN | 队列第 14 位；runner 待 OD-K01 |

## 下一步

按 [推进队列](../../plans/krepi-0.1.md#推进队列) 投影；活动位是队列中前 3 个可执行条目（TS-17）。

1. `krepi/0.1/F00/T00`（活动，进行中）：D1 待 `casxi-lab` 下建库后把三个临时分支原样推为各仓 `main`，并删除临时分支；D2–D5 的内容在三个初始提交中；预算 S，尚未使用。
2. `krepi/0.1/F01/T00`（活动，未开工）：先写开工记录，本批 D1、D2（比较提案）；预算 S。
3. `krepi/0.1/F01/T01`（活动，未开工）：先写开工记录，本批 D1–D3（比较提案）；预算 S。
4. `krepi/0.1/F01/T06`（上面一项关闭或停止后进入活动位）：D1、D2 写入 krepi 仓库，需要 `casxi-lab/krepi` 已建立；预算 S。
5. `krepi/0.1/F00/T01`：`krepi/0.1/F00/T00` COMPLETE 后可执行，按位次进入活动位；预算 M，≤4 PR。

## 待负责人决定

下列事项需要负责人决定；涉及的任务在决定前停在对应判据（TS-07 第 8 项），agent 不调查替代方案。决定记入 ADR 或计划变更后，从本表删除该行并在历史记录中注明。

| 编号 | 待决定事项 | 涉及任务 | 决定前的处理 |
| --- | --- | --- | --- |
| OD-K01 | CI runner 的主机、授权与启动时间；krepi、kosmo、kalyx 三个仓库的分支保护设置（原 OD-05） | `krepi/0.1/F00/T02`、`krepi/0.1/F00/T05`、`krepi/0.1/V00/T05` | `krepi/0.1/F00/T02` 可先交付 workflow 文件；runner 注册与分支保护的判据记 NOT RUN 并停止（TS-11）；依赖它的 `krepi/0.1/F00/T05`、`krepi/0.1/V00/T05` 不开工 |
| OD-K02 | 构建系统与固定工具链版本（原 OD-06）：是否引入 Nix、Docker 等新构建系统；rustc、Clang、lld 与 QEMU 固定的版本 | `krepi/0.1/F00/T01` | 用开工时使用的版本固定，沿用 Cargo 与 `cargo xtask`，不引入新构建系统；负责人决定的版本与之不同时以计划变更调整 |
| OD-K03 | R04、R05 器件选型的时间（原 OD-22、OD-28）：决定产品屏、键盘、电源管理任务何时实例化，以及 casxi-hardware、casxi-mechanical 何时建仓 | `krepi/0.1/F01/T04`、`krepi/0.1/F01/T05` | 两个任务按 Pi 5 与开发显示写提案，器件参数标为待选型；产品屏、键盘与电源管理的实现只在目标全集登记，不实例化；不建 casxi-hardware、casxi-mechanical |
| OD-K04 | 0.2 的线程运行时继续建在 newlib 上，还是直接做静态 glibc | `krepi/0.1/F01/T02`、`krepi/0.1/F05/T00` | `krepi/0.1/F05/T00` 按 newlib 搬运静态运行时；`krepi/0.1/F01/T02` 把两种做法列入比较；0.2 的线程运行时里程碑在决定前不实例化 |
| OD-K05 | Linear：恢复同步，还是在跟踪约定里明确停用 | — | 不向 Linear 写入 krepi 编号，状态只以本页为准 |
| OD-K06 | kalyx 迁移时点（默认：cas/0.5 阶段关闭时） | `krepi/0.1/F00/T00`、`krepi/0.1/F06/T01` | 按默认处理：迁移前 CAS 代码与历史留在 `erthoaers/casxi-cas`，kalyx 只有骨架；`krepi/0.1/F06/T01` 从 casxi-cas 锁定提交 |
| OD-K07 | krepi、kosmo、kalyx 三个新仓库的许可证 | `krepi/0.1/F00/T00`、`krepi/0.1/F05/T00` | 三个仓库的 README 写明尚未选定许可证，不添加 LICENSE 文件；`krepi/0.1/F05/T00` 的 SDK 许可声明只覆盖第三方组件 |

## 发现登记

执行中发现、不在当前任务冻结清单内的问题登记在此（TS-08），当前任务不处理；归属任务开工时把相关条目纳入开工记录或拒绝。

| 编号 | 日期 | 发现 | 建议归属 |
| --- | --- | --- | --- |
