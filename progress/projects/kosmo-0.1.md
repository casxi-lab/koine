# kosmo 0.1 阶段：当前状态

- 更新时间：2026-11-15（America/Los_Angeles）。
- 范围、依赖、完成判据、版本检查点与 [推进队列](../../plans/kosmo-0.1.md#推进队列) 见 [0.1 阶段计划](../../plans/kosmo-0.1.md)；项目总则、护栏子集与评审分级见 [kosmo 交付计划](../../plans/kosmo.md)；0.2–1.0 的版本与子功能见 [目标全集](../../plans/kosmo-target-scope.md)。
- 规则：状态值的含义见 [跟踪约定](../../docs/governance/tracking.md#工作状态与验证结果)，开工、停止与记录规则见 [任务边界与防扩张规则](../../docs/governance/task-scoping.md)。状态行第 4 列不超过 300 个字符，只写队列位次、判据勾选、批次、阻塞与链接，叙述放在历史记录。里程碑行的 IN PROGRESS 表示已有任务开工或结案、尚未全部完成。线数见 [kosmo 交付计划](../../plans/kosmo.md#任务行与执行)。

负责人于 2026-11-08 决定在现有公开仓库 `casxi-lab/kosmo` 中为 kosmo 立项（[ADR-0030](../../docs/decisions/0030-kosmo-project.md)，过程见 [立项记录](../history/kosmo/2026-11-08-founding.md)）。2026-11-09 负责人回答长期规划的研究与设计问题之后，kosmo 的定位、版本结构与 0.1 的重新实例化由 [ADR-0033](../../docs/decisions/0033-kosmo-long-term-plan.md) 记录（过程见 [长期规划记录](../history/kosmo/2026-11-09-long-term-plan.md)）：kosmo 是 krepi 的桌面环境与桌面应用 GUI 开发框架，承接显示协议与显示服务器、GUI 框架与 SDK、桌面环境与系统界面；版本为 0.1–0.8 与 1.0。显示栈提案（[立场清单](../../docs/proposals/kosmo-display-stack.md)）已以只记录负责人决定的计划变更在 ADR-0033 之前合入（[记录](../history/kosmo/2026-11-09-display-stack-proposal.md)）。同日 `kosmo/0.1/F00/T03` 中停止键的措辞按 ADR-0033 决策 20 改写（[记录](../history/kosmo/2026-11-09-f00-t03-wording.md)）。2026-11-11 给 kyto 两族选型的评审意见改交两族的任务（[记录](../history/kosmo/2026-11-11-kyto-two-families.md)）。2026-11-12 kosmo 会话评审 kyto 的长期版本 ADR（ADR-0041，casxi-build PR #339，负责人批准后合入 `833f55d`）；按负责人的回答，翻盖的产品部分与合盖部分写进目标全集的编程与证明版（可移 0.8），0.1 不受影响（[记录](../history/kosmo/2026-11-12-kyto-adr0041-review.md)）。2026-11-13 kosmo 交付计划版本表的“配对与外部前提”一列按 ADR-0042 的语法改写两处（[记录](../history/kosmo/2026-11-13-version-column.md)）。

0.1 仍只在主机上。检查点 `v0.1.0-dev.1` 交付框架上的一行计算器与只用 `std` 的行模式终端（一行输入、精确显示、带版本的主机作业层、Scratchpad、R04 例 1 的主机部分），会签 IF-03 约定，以固定提交登记 IF-12 v1；`v0.1.0`（阶段门）交付显示协议 v0（暂定）、可信核心纯核心、无头与嵌套的显示服务器骨架、客户端库与桌面环境策略核心，并以固定提交登记协议 v0、设备端口的 kosmo 一侧假设与对 krepi 的需求 v1。规模：10 个里程碑、36 个任务（S 9、M 27），实例化预算 77 个 PR，止损线 115，链深 10；立项的 12 个编号全部沿用（保留 1、改写 11），新增 24 个，取消 0 个。kosmo 的 `main` 为 `760285d`（有 `desktop/` 工作区、bin 包 `kosmo`、layout 与 fetch、deps 检查，收据经 `serde_json` 写出，文档已按新定位改写，`docs/architecture.md` 有框架与渲染两节），还没有功能代码；依赖的 kalyx 为 crates.io 上的 `kalyx 0.1.0`（标签 `v0.1.0` → `f9ca441`）。`kosmo/0.1/F04/T02` 于 2026-11-11 开工并关闭（[关闭记录](../history/kosmo/2026-11-11-f04-t02-close.md)）；`kosmo/0.1/F00/T01` 于 2026-11-12 开工、2026-11-13 关闭（[关闭记录](../history/kosmo/2026-11-13-f00-t01-close.md)）；`kosmo/0.1/F00/T00` 于 2026-11-13 开工并关闭（[关闭记录](../history/kosmo/2026-11-13-f00-t00-close.md)）；`kosmo/0.1/F00/T02` 于 2026-11-13 开工（[开工记录](../history/kosmo/2026-11-13-f00-t02-start.md)），2026-11-13 批 1 以 [ADR-0045](../../docs/decisions/0045-kosmo-framework-rendering-determinism.md) 勾选 D1–D5（[批 1](../history/kosmo/2026-11-13-f00-t02-batch1.md)），2026-11-14 关闭（[关闭记录](../history/kosmo/2026-11-14-f00-t02-close.md)）；`kosmo/0.1/F00/T04` 于 2026-11-14 开工并关闭（[关闭记录](../history/kosmo/2026-11-14-f00-t04-close.md)）；`kosmo/0.1/F04/T00` 与 `kosmo/0.1/F01/T00` 于 2026-11-15 开工（[F04/T00 开工记录](../history/kosmo/2026-11-15-f04-t00-start.md)、[F01/T00 开工记录](../history/kosmo/2026-11-15-f01-t00-start.md)）；`kosmo/0.1/F04/T00` 的 IF-03 约定经 kalyx 会签、负责人批准，同日合并，kosmo 一侧的规则写进 kosmo 文档后同日关闭（[批 1](../history/kosmo/2026-11-15-f04-t00-batch1.md)、[关闭记录](../history/kosmo/2026-11-15-f04-t00-close.md)）；`kosmo/0.1/F01/T00` 建立 `framework/` 工作区与 `kosmo-math-model`，同日关闭（[关闭记录](../history/kosmo/2026-11-15-f01-t00-close.md)）；`kosmo/0.1/F00/T03` 同日开工（[开工记录](../history/kosmo/2026-11-15-f00-t03-start.md)）；其余任务都未开工。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kosmo/0.1/F00 | IN PROGRESS | NOT RUN | 基座与设计决策：仓库规则、布局与供应链检查；编辑结构、版本、作业层与事件记录；框架；显示栈（v0 暂定）；5 个任务（T03 属 `v0.1.0`，其余属 dev.1）；T00–T02、T04 COMPLETE |
| kosmo/0.1/F01 | IN PROGRESS | NOT RUN | 一行输入与公式转换；2 个任务；T00 COMPLETE |
| kosmo/0.1/F02 | PLANNED | NOT RUN | 精确显示与主机作业层；2 个任务 |
| kosmo/0.1/F03 | PLANNED | NOT RUN | Scratchpad、R04 例 1 的主机部分与行模式终端；3 个任务 |
| kosmo/0.1/F04 | IN PROGRESS | NOT RUN | 跨项目接口：IF-03 约定、IF-12 v1、显示栈与 GUI 需求提案、协议 v0 与设备端口 v0 的登记、对 krepi 的显示与设备需求 v1；5 个任务（T03、T04 属 `v0.1.0`）；T00、T02 COMPLETE |
| kosmo/0.1/F05 | PLANNED | NOT RUN | 0.1 收尾；1 个任务 |
| kosmo/0.1/F06 | PLANNED | NOT RUN | 框架核心：共享类型、运行时、渲染、文字、布局、平台接口与无头后端、无障碍、基础与数学控件；7 个任务 |
| kosmo/0.1/F07 | PLANNED | NOT RUN | 第一个消费者：框架上的一行计算器，先经无头后端，再作为显示服务器的第一个客户端；2 个任务（T01 属 `v0.1.0`） |
| kosmo/0.1/F08 | PLANNED | NOT RUN | 显示协议 v0（暂定）、可信核心纯核心、无头与嵌套的服务器骨架、客户端库；6 个任务 |
| kosmo/0.1/F09 | PLANNED | NOT RUN | 桌面环境策略核心：外壳骨架、窗口策略、切换与停止入口的模型、状态区与通知；3 个任务 |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kosmo/0.1/F00/T00 | COMPLETE | PASS | D1–D6 勾选；kosmo #8 → main `53f3ab9`、#9 → main `145628c`；PR 用 2/3；UD-02、UD-08–UD-11 已处置；[开工](../history/kosmo/2026-11-13-f00-t00-start.md)、[批 1](../history/kosmo/2026-11-13-f00-t00-batch1.md)、[结案](../history/kosmo/2026-11-13-f00-t00-close.md) |
| kosmo/0.1/F00/T01 | COMPLETE | PASS | D1–D6 勾选；ADR-0043（#350）、ADR-0044（#358）；kosmo #7 → main `97503c0`；PR 用 2/2；[开工](../history/kosmo/2026-11-12-f00-t01-start.md)、[批 1](../history/kosmo/2026-11-12-f00-t01-batch1.md)、[批 2](../history/kosmo/2026-11-12-f00-t01-decision.md)、[结案](../history/kosmo/2026-11-13-f00-t01-close.md) |
| kosmo/0.1/F00/T02 | COMPLETE | PASS | D1–D6 勾选；ADR-0045（#390）；kosmo #10 → main `8c6830f`；登记 UD-47–UD-51；PR 用 2/2；[开工](../history/kosmo/2026-11-13-f00-t02-start.md)、[批 1](../history/kosmo/2026-11-13-f00-t02-batch1.md)、[结案](../history/kosmo/2026-11-14-f00-t02-close.md) |
| kosmo/0.1/F00/T03 | IN PROGRESS | NOT RUN | 队列第 8 位；`v0.1.0`；D1 的 N=6；决策项 34；以 ADR-0049（`d10c2b0`）为输入；纳入 UD-33，UD-37 已处置；批 1 → D1–D5（ADR），批 2 → D6；PR 用 0/2；[开工](../history/kosmo/2026-11-15-f00-t03-start.md) |
| kosmo/0.1/F00/T04 | COMPLETE | PASS | D1–D6 勾选；kosmo #11 → main `1cf95eb`、#12 → main `147918b`；UD-12 已处置；PR 用 2/3；[开工](../history/kosmo/2026-11-14-f00-t04-start.md)、[批 1](../history/kosmo/2026-11-14-f00-t04-batch1.md)、[批 2](../history/kosmo/2026-11-14-f00-t04-batch2.md)、[结案](../history/kosmo/2026-11-14-f00-t04-close.md) |
| kosmo/0.1/F01/T00 | COMPLETE | PASS | D1–D6 勾选；kosmo #14 → main `760285d`；PR 用 1/2；评审级 1 两轮加复核；[开工](../history/kosmo/2026-11-15-f01-t00-start.md)、[结案](../history/kosmo/2026-11-15-f01-t00-close.md) |
| kosmo/0.1/F01/T01 | PLANNED | NOT RUN | 队列第 10 位；dev.1；建议归本任务的发现：UD-19 |
| kosmo/0.1/F02/T00 | PLANNED | NOT RUN | 队列第 11 位；dev.1 |
| kosmo/0.1/F02/T01 | PLANNED | NOT RUN | 队列第 12 位；dev.1 |
| kosmo/0.1/F03/T00 | PLANNED | NOT RUN | 队列第 13 位；dev.1 |
| kosmo/0.1/F03/T01 | PLANNED | NOT RUN | 队列第 16 位；dev.1 |
| kosmo/0.1/F03/T02 | PLANNED | NOT RUN | 队列第 14 位；dev.1 |
| kosmo/0.1/F04/T00 | COMPLETE | PASS | D1–D5 勾选；约定 casxi-build#436 → main `c016863`（kalyx 会签，负责人批准）；kosmo #13 → main `b01ab20`；PR 用 2/2；UD-18 已处置；[开工](../history/kosmo/2026-11-15-f04-t00-start.md)、[批 1](../history/kosmo/2026-11-15-f04-t00-batch1.md)、[结案](../history/kosmo/2026-11-15-f04-t00-close.md) |
| kosmo/0.1/F04/T01 | PLANNED | NOT RUN | 队列第 15 位；dev.1；建议归本任务的发现：UD-13 |
| kosmo/0.1/F04/T02 | COMPLETE | PASS | D1–D4 勾选；提案修订经 PR #327 合入 main `00cd3d2`；1 批，用 1；告知 krepi、kyto 会话的提示词交负责人转交；UD-07、UD-35 已处置；[开工](../history/kosmo/2026-11-11-f04-t02-start.md)、[批 1](../history/kosmo/2026-11-11-f04-t02-batch1.md)、[结案](../history/kosmo/2026-11-11-f04-t02-close.md) |
| kosmo/0.1/F04/T03 | PLANNED | NOT RUN | 队列第 35 位；`v0.1.0` |
| kosmo/0.1/F04/T04 | PLANNED | NOT RUN | 队列第 9 位；`v0.1.0`；建议归本任务的发现：UD-03、UD-05、UD-30–UD-32、UD-39 |
| kosmo/0.1/F05/T00 | PLANNED | NOT RUN | 队列第 36 位；`v0.1.0` |
| kosmo/0.1/F06/T00 | PLANNED | NOT RUN | 队列第 17 位；dev.1 |
| kosmo/0.1/F06/T01 | PLANNED | NOT RUN | 队列第 18 位；dev.1 |
| kosmo/0.1/F06/T02 | PLANNED | NOT RUN | 队列第 20 位；dev.1 |
| kosmo/0.1/F06/T03 | PLANNED | NOT RUN | 队列第 21 位；dev.1 |
| kosmo/0.1/F06/T04 | PLANNED | NOT RUN | 队列第 19 位；dev.1 |
| kosmo/0.1/F06/T05 | PLANNED | NOT RUN | 队列第 22 位；dev.1 |
| kosmo/0.1/F06/T06 | PLANNED | NOT RUN | 队列第 23 位；dev.1 |
| kosmo/0.1/F07/T00 | PLANNED | NOT RUN | 队列第 24 位；dev.1 |
| kosmo/0.1/F07/T01 | PLANNED | NOT RUN | 队列第 31 位；`v0.1.0` |
| kosmo/0.1/F08/T00 | PLANNED | NOT RUN | 队列第 27 位；`v0.1.0` |
| kosmo/0.1/F08/T01 | PLANNED | NOT RUN | 队列第 25 位；`v0.1.0` |
| kosmo/0.1/F08/T02 | PLANNED | NOT RUN | 队列第 26 位；`v0.1.0` |
| kosmo/0.1/F08/T03 | PLANNED | NOT RUN | 队列第 28 位；`v0.1.0`；建议归本任务的发现：UD-41（末一处） |
| kosmo/0.1/F08/T04 | PLANNED | NOT RUN | 队列第 29 位；`v0.1.0` |
| kosmo/0.1/F08/T05 | PLANNED | NOT RUN | 队列第 30 位；`v0.1.0` |
| kosmo/0.1/F09/T00 | PLANNED | NOT RUN | 队列第 32 位；`v0.1.0` |
| kosmo/0.1/F09/T01 | PLANNED | NOT RUN | 队列第 33 位；`v0.1.0` |
| kosmo/0.1/F09/T02 | PLANNED | NOT RUN | 队列第 34 位；`v0.1.0` |

## 版本检查点

0.1 设两个检查点：`v0.1.0-dev.1`（22 个任务，队列第 1–7、10–24 位）与 `v0.1.0`（14 个任务，第 8、9、25–36 位，即阶段门）。任务集、检查点门与标签规则见 [0.1 阶段计划](../../plans/kosmo-0.1.md#版本检查点)；各任务的进度只看上文的状态行。每个标签在其门满足之后由负责人逐个授权（TS-11），ADR-0030 与 ADR-0033 都不预先授权。门满足并打标签后，标签列写标签与它指向的提交，收据列链接 casxi-build 的检查点记录（不超过 8 KB，以单独的记录 PR 合入）。

| 版本（标签） | 标签 | 收据 |
| --- | --- | --- |
| `v0.1.0-dev.1` | 未打 | — |
| `v0.1.0` | 未打 | — |

## 下一步

按 [推进队列](../../plans/kosmo-0.1.md#推进队列) 投影（TS-17）；活动位是队列中前 3 个可执行条目，线数见 [kosmo 交付计划](../../plans/kosmo.md#任务行与执行)。P0（本次计划变更）不是任务，不占活动位。各项开工前先写开工记录。

1. `kosmo/0.1/F00/T03`（活动，IN PROGRESS，线的主任务）：批 1 分四组起草 ADR 草案（D1–D4，D5 随拼装），评审按级 0，交负责人逐题决定与批准；送审后进入纯等待，线的主任务转为 `kosmo/0.1/F01/T01`；批 2 → D6；预算 M，≤2 PR，用 0。
2. `kosmo/0.1/F01/T01`（活动，未开工）：依赖都已 COMPLETE；`kosmo-math-kalyx` 中的公式转换、区间映射与读回，`framework/` 的 `kalyx = "=0.1.0"`；开工时核实 UD-19；预算 M，≤2 PR，用 0。
3. `kosmo/0.1/F06/T00`（活动，未开工）：依赖都已 COMPLETE；框架核心运行时 `kosmo-ui` 与共享类型 crate `kosmo-types`（`display/` 随它建立）；预算 M，≤3 PR，用 0。

活动位与另持有任务的走法见推进队列的“走法”一条。

## 待负责人决定

下列事项需要负责人决定；涉及的任务在决定前停在对应判据（TS-07 第 8 项），agent 不调查替代方案。每项附推荐默认值与受影响的判据（[精简规则](../../plans/kosmo.md#精简规则)）；决定记入 ADR 或计划变更后，从本表删去该行，在下面的“已决定”子表加一行，不在导言中写一句话（[文档元数据](../../docs/governance/metadata.md#计划与状态页的表)）；登记表改写之前作出的决定照原样留在导言中。编号从 OD-U01 起。OD-U01、OD-U02、OD-U04、OD-U05 在登记时或负责人审阅 ADR-0030 草案时即已决定，见 [立项记录](../history/kosmo/2026-11-08-founding.md)。OD-U03（kosmo 0.2 起的版本划分）由负责人 2026-11-09 决定：结构甲的 9 个版本（0.1–0.8 与 1.0，0.6、0.7 次序浮动），记入 [ADR-0033](../../docs/decisions/0033-kosmo-long-term-plan.md)，已从本表删除（[长期规划记录](../history/kosmo/2026-11-09-long-term-plan.md)）。下表四项是长期规划的研究中交负责人、至今仍未定的事项；kosmo 与 kamp、kyklo 的交互分界 ADR 已是 kalyx 0.7 实例化的前提，kosmo 在其中的立场已定，不另登记。

| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |
| --- | --- | --- | --- |
| OD-U06 | 界面语言的范围：只用英文到 1.0，或自首个设备版本起加简体中文（决定字体体积与是否要中文输入法） | 目标全集 0.4 的 W09（界面语言部分）与 0.4 的前提；`kosmo/0.1/F06/T02` 的两款字体 | 负责人 2026-11-09 接受的推荐默认（B59）：在首个设备版本（0.4）实例化之前另定；研究建议在设备内存预算有实测之后定，没有推荐语言本身。决定前不带中日韩字体，本地化与字体覆盖检查的机制照做（`kosmo/0.1/F06/T02`、目标全集 0.2 的 W09） |
| OD-U07 | 数据应用（数据表与统计）与金融界面的归属：kosmo 仓库内的数据应用，或另立组件 | 目标全集的 U09、U10 与 0.8 的 U21（都写“归属待定”），以及它们所在版本的前提 | 负责人 2026-11-09 接受的推荐默认（B69）：现在不定，在 kalyx 0.6 实例化或与 krepi 0.5 配对的 kosmo 版本（0.8）实例化之前定；届时若归 kosmo，金融并入数据应用或计算器，统计图由数据应用用坐标平面画，函数与拟合曲线由 kamp 画。0.1 不受影响 |
| OD-U08 | 打印（CAP-17“截图、打印或报告导出”中的打印）归 kosmo 还是电脑端组件 | 目标全集的覆盖核对（CAP-17 一行）；0.8 的 Y12、H13 与 S12 的导出部分 | 研究与设计都没有覆盖；评审后补的推荐默认（尚未交负责人）：设备端只交 CAP-17 中截屏的采集与导出（目标全集 0.8 的 Y12 与 S12 的导出部分），打印归电脑端组件，在 0.8 实例化之前复核。决定前打印不进任何版本。0.1 不受影响 |
| OD-U09 | 检查脚本是否校验目标全集代码的引用（拆分或改名代码时，非历史文件中写作“目标全集 0.x 的代码”的引用现在要人工核对） | `scripts/check-docs.py`；不涉及 kosmo 的任务 | 候选：(a) 校验被引用的代码在目标全集的代码表中，且所写版本是它的落点之一（次序浮动的两版只写代码，不校验版本）；(b) 只校验代码存在；(c) 不加，人工核对。研究没有推荐；本次推荐 (a)：版本落点在各版实例化时会变，(a) 能同时查出过时的版本。决定前，拆分或改名代码的变更人工核对非历史引用 |

### 已决定

| 编号 | 决定日期 | 结论 | 记入 |
| --- | --- | --- | --- |

## 发现登记

执行中发现、不在当前任务冻结清单内的问题登记在此（TS-08），当前任务不处理；归属任务开工时把相关条目纳入开工记录或拒绝。状态、来源与“已处置”子表按 [文档元数据](../../docs/governance/metadata.md#计划与状态页的表) 写：处置过的行移到该子表，不删。编号从 UD-01 起。UD-01–UD-03 是立项时发现的；UD-04–UD-32 是长期规划的研究中发现、处置为登记的条目（2026-11-09），其余发现随本次计划变更改正或交负责人，见 [长期规划记录](../history/kosmo/2026-11-09-long-term-plan.md#研究发现的处置)；UD-33–UD-35 是 2026-11-11 评审 kyto 的 ADR-0039 时发现的（[记录](../history/kosmo/2026-11-11-kyto-two-families.md)）；UD-36–UD-41 是 `kosmo/0.1/F04/T02` 批 1 发现的（[记录](../history/kosmo/2026-11-11-f04-t02-batch1.md)）；UD-42、UD-43 是 2026-11-12 评审 kyto 的 ADR-0041 时发现的（[记录](../history/kosmo/2026-11-12-kyto-adr0041-review.md)）。UD-44、UD-45 是核对 krepi 对 B38 告知的答复时发现的（[记录](../history/kosmo/2026-11-13-krepi-b38-reply.md)）；UD-46 是 `kosmo/0.1/F00/T02` 开工时发现的（[开工记录](../history/kosmo/2026-11-13-f00-t02-start.md)）；UD-47–UD-51 是它批 1 的 ADR-0045 留给下游的新义务，负责人 2026-11-13 决定登记（Q32，[记录](../history/kosmo/2026-11-13-f00-t02-batch1.md)）。UD-52 是 `kosmo/0.1/F00/T04` 开工时发现的（[开工记录](../history/kosmo/2026-11-14-f00-t04-start.md)）。

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 |
| --- | --- | --- | --- | --- | --- |
| UD-03 | 2026-11-08 | OPEN | `casxi-build#250` | kosmo 经 crates.io 锁 `kalyx 0.1.0`，krepi 以 submodule 锁 kalyx 的标签提交，R04 的 CAS 不早于 `v0.3.0`（路线图 R04 一行）。krepi 集成 kosmo 时，kosmo 的注册表依赖与 krepi 锁定的 kalyx 若不是同一版本，镜像里就有两份 kalyx；[submodule 规则](../../docs/governance/submodules.md) 只写了 Cargo Git 引用，没有写注册表依赖。 | 并入依赖集对齐（ADR-0033，设计定，随本 ADR 审阅）：krepi 的集成入口构建 kosmo 的 crate 时，外部包版本与 kosmo 所锁标签上的 `Cargo.lock` 一致，kalyx 是其中一项；`kosmo/0.1/F04/T04` D1 写进对 krepi 的需求 v1，目标全集 0.4 的前提核对；krepi 一侧随 krepi 0.2「R04 交互闭环」的实例化由负责人定 |
| UD-04 | 2026-11-09 | OPEN | `casxi-build#267` | kalyx 目标全集的文法扩展清单（0.7 加 L2 的单位字面量、O2、O3、P2 的语法与数字字面量）没有矩阵与向量的线性写法；kosmo 的矩阵输入在 kalyx 的结构化输入之前转换不出去 | 给 `kalyx/0.2/F00/T01` 的非判据意见已随 P0 送审发出，kalyx 会话 2026-11-09 答复（[记录](../history/kosmo/2026-11-09-kalyx-reply.md)）：写法留到 kalyx 0.4 实例化时定（首个消费者是 0.4 的 G0a），`kalyx/0.2/F00/T01` 的 ADR 把“不占用将来矩阵与向量写法的括号”列为区间与集合写法的一条考量（不作判据）。`kosmo/0.1/F04/T00` 开工时把该答复纳入开工记录，D3 的 IF-03 草案照附询问与答复（答复不作判据）；答复之前矩阵输入只做编辑模型（目标全集 0.3 的 E10）；2026-11-15 随 IF-03 会签请求再问（Q2），kalyx 答复写法到 kalyx 0.3、0.4 实例化时一并定，括号能否给矩阵用取决于 0.3 的 X5 取了哪些写法，建议 kosmo 的承接任务在 kalyx 0.3 实例化时再提 B32（[答复记录](../history/kosmo/2026-11-15-kalyx-cosign-reply.md)） |
| UD-05 | 2026-11-09 | OPEN | `casxi-build#267` | krepi 目标全集的 Linux 兼容（0.4「原生 POSIX/GNU」、0.5「Linux 兼容」）没有写 AF_UNIX、描述符传递、memfd 与文件封存，也没有与显示有关的授权命名空间路径（`$XDG_RUNTIME_DIR`、X11 套接字、字体与 fontconfig）；原生层不提供 epoll。kosmo 的 Wayland 兼容服务与 X11 桥（目标全集 0.8 的 J07、J08）以这些为前提 | 兼容所需的 krepi 0.5 内容由 P0 登记为 krepi 目标全集“0.2 前复核的已定输入”，`kosmo/0.1/F04/T04` D1 写进对 krepi 的需求 v1；条目的改写与 AF_UNIX、描述符传递是否进 0.4 的冻结清单交 krepi 会话，在 krepi 0.4、0.5 实例化时处理 |
| UD-06 | 2026-11-09 | OPEN | `casxi-build#267` | krepi 0.3「EL0 可信基可执行规格」的对象清单（root 的服务清单校验与初始授权等）没有会话策略与受限模式的检查点组件；CAP-19 的可信链中只有 kosmo 呈现的一端（目标全集 0.5 的 Z07、H10）做到 A2 | krepi 会话：krepi 0.2 前复核或 0.3 实例化的输入，root 的服务清单对两项设备服务的授予（持有者按 PR #263 的已定输入）一并写明；kosmo 不改 krepi 的条目 |
| UD-13 | 2026-11-09 | OPEN | `casxi-build#267` | IF-12 需求的“以后”清单漏了复数、几何对象与证明对象；精确结果登记为 kalyx 显示文本只是过渡（kalyx 0.3 的 P3 是类型化值的编码入口）；几何对象、表格列等值种类在 kosmo 之外没有提出方 | `kosmo/0.1/F04/T01` D2 的“以后”各行；kalyx 0.3 之后的更新在目标全集 0.3 的 N17 |
| UD-15 | 2026-11-09 | OPEN | `casxi-build#267` | krepi 0.2「R04 交互闭环」的 CAS 前提仍写“CAS 为 kalyx 的固定提交（OD-K06 已由 ADR-0024 结案）”，已定输入是标签提交、不早于 `v0.3.0` | krepi 会话：krepi 0.2 前复核时按“0.2 前复核的已定输入”改写；kosmo 不改 krepi 的条目 |
| UD-16 | 2026-11-09 | OPEN | `casxi-build#267` | 低电保存关机与关机准备没有 kosmo 一侧的接口：`krepi/0.1/F01/T05` D2 要写文档保存边界，IF-07 的参与方不含 ui；自动休眠的“用户活动”信号由输入设备服务直接报告还是经 kosmo 服务器，也没有写 | `krepi/0.1/F01/T05` 开工时把外壳与服务器的需求作为输入，不改其判据；用户活动信号的路径未定、由 krepi 定，`kosmo/0.1/F04/T02` D1 的立场清单把它列为未定项；kosmo 一侧在目标全集 0.5 的 H11 与 S10 |
| UD-17 | 2026-11-09 | OPEN | `casxi-build#267` | krepi 0.2「R04 交互闭环」的主机 OS 后端何时到没有定，kosmo 主机作业桩的替换时点随之不定 | krepi 会话：krepi 0.2 实例化时定；kosmo 的作业层按 `kosmo/0.1/F00/T01` D3 写成换后端时不改，kosmo 一侧在目标全集 0.4 的 W14 |
| UD-19 | 2026-11-09 | OPEN | `casxi-build#267` | `kosmo/0.1/F01/T01` D4 要读 kalyx 0.1.0 包内的 `vectors/r02.tsv`；按 kalyx `f9ca441` 的 `Cargo.toml`，`vectors/` 不在 exclude 之列，但 crates.io 上的包内是否有该文件、kosmo 的测试怎样取到它，没有核实 | `kosmo/0.1/F01/T01` 开工时核实，在“经 `cargo metadata` 定位包内文件”与“带出处的副本入库”之间选定，写入开工记录 |
| UD-20 | 2026-11-09 | OPEN | `casxi-build#267` | 诊断位置的单位不一：kosmo 用 UTF-8 字节的半开区间（`kosmo:docs/scope.md:68`「version and a half-open range of UTF-8 bytes; the math editor uses stable node」），LSP 与 Lean 对外用 UTF-16，换算由谁做没有定 | kosmo 与 krino 的接口约定（krino 立项时），推荐由 krino 给 UTF-8 字节区间；kosmo 一侧在目标全集的 C08、C12 |
| UD-21 | 2026-11-09 | OPEN | `casxi-build#267` | kalyx 0.7 的 Q1 分块流式产出只在库层（`plans/kalyx-target-scope.md:257`「只在库层，1.0 由 O7 提升为跨进程作业」），0.7 到 1.0 之间设备上分块的绘图数据由谁包装没有写 | kamp 与 kalyx 的分界约定（kalyx 0.7 实例化之前的分界 ADR），推荐由 kamp 的绘图 worker 包装；kosmo 一侧在目标全集的 U02 |
| UD-22 | 2026-11-09 | OPEN | `casxi-build#267` | Python 值与文档值的映射在 kalyx 1.0 才有语义规则（P5），绑定实现与引擎在 1.0 之后（仓库地图），早期只能是窄子集；文档中 Python 输出的保存范围也没写 | 目标全集 U11 所在版本的设计：早期导入导出的类型子集，推荐默认只存摘要与终态 |
| UD-23 | 2026-11-09 | OPEN | `casxi-build#267` | 应用平台设计写跨文档复用走显式库导入，krepi 目标全集中没有跨文档库的落点；kosmo 的库引用（目标全集的 N13 的库引用部分）以它为前提 | krepi 会话：krepi 0.2 前复核的输入；kosmo 不改 krepi 的条目 |
| UD-24 | 2026-11-09 | OPEN | `casxi-build#267` | 架构文档中与 kosmo 无关的旧仓库名与归档计划的指针（例如接口清单落点列中的 system/M 编号）本次没有改 | 下一次整理 casxi-build 架构文档的维护变更 |
| UD-26 | 2026-11-09 | OPEN | `casxi-build#267` | kamp、kyklo、krino 的 README 与范围页把 kosmo 称为 user interface and shell，并以 krepi 的显示服务、GUI 桥接与渲染路径为前提（`kyklo:docs/scope.md:55`「to kosmo; focus, semantic commands and the clipboard belong to krepi.」） | 三仓有工作时由其首个改动 README 或范围页的任务纳入；公开文字不写私有仓库名与计划编号 |
| UD-27 | 2026-11-09 | OPEN | `casxi-build#267` | 设备上的时间来源（Pi 5 固件 RTC 断电后是否保时未核实，网络校时在 krepi 0.4）与状态区“时间未设定”的处理没有落点；krepi 0.2「线程化运行时、熵与挂钟」只写 EL0 挂钟服务 | krepi 会话：krepi 0.2「线程化运行时、熵与挂钟」实例化时；kosmo 一侧在目标全集 0.4 的 H06 |
| UD-28 | 2026-11-09 | OPEN | `casxi-build#267` | Pi 5 的 HVS 可能支持多个硬件平面（BCM2712 的平面能力未核实）；若 krepi 的显示驱动能把保留区做成独立平面，受限模式标示可以不依赖 kosmo 的合成 | `krepi/0.1/F01/T04` 的比较输入，不作判据；与已定分界不合时按 PR #263 第 4 条登记发现、交负责人复核；kosmo 一侧在目标全集 0.2 的 S15；ADR-0049 决策 3 定每个输出扫描一个平面，独立平面要经它的多平面扩展（0.2 之后，只在 HDMI 上，并复核 L8、L10），2026-11-15 告知（[记录](../history/kosmo/2026-11-15-krepi-adr0049-notice.md)） |
| UD-29 | 2026-11-09 | OPEN | `casxi-build#267` | 依赖 llvmpipe 的 Linux 程序要可执行内存，而受限模式撤回可执行内存 capability（krepi 0.3「安全生命周期」）；CAP-19 的产品规格要写明受限模式下哪些程序可用 | krepi 会话：krepi 0.3「安全生命周期」实例化时写进受限模式规格；kosmo 一侧在目标全集 0.8 的 J07 |
| UD-30 | 2026-11-09 | OPEN | `casxi-build#267` | 受限模式标示所附的“策略摘要短码”由 krepi 给出，尚无设计 | `kosmo/0.1/F04/T04` D1 写进对 krepi 的需求 v1，krepi 0.3「安全生命周期」实例化时承接；kosmo 一侧在目标全集 0.5 的 S15、H10 与 W16 |
| UD-31 | 2026-11-09 | OPEN | `casxi-build#267` | krepi 的内存压力通知协议未定，而 kosmo 要接内存压力信号（目标全集 0.4 的 W17） | `kosmo/0.1/F04/T04` D1 写进对 krepi 的需求 v1，krepi 0.2「文档与 GUI 桥接」实例化时承接 |
| UD-32 | 2026-11-09 | OPEN | `casxi-build#267` | 停止键短按经 kosmo 服务器、保留键长按经 krepi 驱动直通 supervisor（PR #263 第 3 条）之后，“前台会话”在显示服务器与 supervisor 之间怎样登记没有设计 | `kosmo/0.1/F04/T04` D1 写进对 krepi 的需求 v1，krepi 0.2「文档与 GUI 桥接」实例化时承接；`krepi/0.1/F01/T04` 开工时可作比较输入，不作判据；kosmo 一侧在目标全集 0.4 的 K05 与 S14 |
| UD-33 | 2026-11-11 | OPEN | `casxi-build#324` | kosmo 研究中键位表的层状态草图只有 Shift、Alpha 与 PC 修饰键，没有 Fn 层（`docs/research/kosmo-target/k-input-focus.md:248`）；kyto 的 ADR-0039 定翻盖的数学键在 Fn 层，kosmo 的评审答复建议 Fn 作为有自己物理码的键上报、在 kosmo 解析 | `kosmo/0.1/F00/T03` D3（键位表引擎的形状）的候选包含 Fn 层；Fn 是按住、锁存还是锁定，由该 ADR 定 |
| UD-36 | 2026-11-11 | OPEN | `kosmo/0.1/F04/T02` 批 1 | casxi-build 根 `README.md:31` 与 `CONTRIBUTING.md:14`–`:15` 对 `docs/proposals/` 的说明只写 System、krepi 与 CAS 的提案，没有 kosmo 的显示栈提案；P1 的记录把这处留给 ADR-0033 同一提交（[记录](../history/kosmo/2026-11-09-display-stack-proposal.md)），ADR-0033 没有改 | 下一次改动 casxi-build 根 `README.md` 或 `CONTRIBUTING.md` 的维护变更 |
| UD-38 | 2026-11-11 | OPEN | `kosmo/0.1/F04/T02` 批 1 | ADR-0033 锁定面表中 L4（`docs/decisions/0033-kosmo-long-term-plan.md:260`「锚 T04 改变事件形态时」）与 L7（`:263`「锚 T04 的渲染路径硬件一侧不取 CPU 软件渲染时」）的复核条件在 0.1 计划中没有执行者：`kosmo/0.1/F00/T03` D5 与复核行的判据模板只复核 L8、L10 与受影响的 `kosmo/0.1/F08` 任务（`plans/kosmo-0.1.md:209`、`:118`） | 部分处置：L4 的复核条件已写进 ADR-0043 复核条件第 4 条（`kosmo/0.1/F00/T01`，[结案](../history/kosmo/2026-11-13-f00-t01-close.md)）；L7 的一半已写进 ADR-0045 的风险第 2 条与复核条件第 2 条（`kosmo/0.1/F00/T02` 批 1，[记录](../history/kosmo/2026-11-13-f00-t02-batch1.md)）；两者的执行者仍待下一次 kosmo 计划变更定（改判据须经负责人批准，TS-06）；锚 T04 的首次触发（ADR-0049）中，L4、L7 的复核条件按 krepi 的核对都不成立（[记录](../history/kosmo/2026-11-15-krepi-adr0049-notice.md)），执行者的空缺对以后的触发仍在 |
| UD-39 | 2026-11-11 | OPEN | `kosmo/0.1/F04/T02` 批 1 | `kosmo/0.1/F04/T04` D1 的“至少含”清单（`plans/kosmo-0.1.md:266`）没有显示协议在 krepi 上的传输需求（会话的建立、队列与通知的用法）；提案第 1 项写明 kosmo 对它的需求以需求文档登记 | `kosmo/0.1/F04/T04` 开工时纳入冻结清单或拒绝 |
| UD-40 | 2026-11-11 | OPEN | `kosmo/0.1/F04/T02` 批 1 | `docs/research/kosmo-target/` 的 12 份研究文档共 63 行仍写 kyma（2026-11-12 PR #339 改掉 `k-input-focus.md` 的 1 处，余 62 行），其中 6 处引 `plans/kyma-0.1.md`（该文件已移到 `plans/archive/kyma-0.1.md`，如 `k-input-focus.md:155`、`h-desktop-environment.md:426`）。研究文档的引文按入库的提交核对（`docs/research/kosmo-target-foundations.md:5`），在 P0 的合并提交 `51cefbd` 上全部成立；所引的页之后有改动，在 main 上按行号查会对不上，例如 `s-display-server.md:864` 所引的 `plans/krepi-target-scope.md:313` 在 `7ed97f3` 上是 `:314` | 下一次改动这些研究文档的计划变更，或第一个引用它们的 kosmo 任务的开工记录 |
| UD-41 | 2026-11-11 | OPEN | `kosmo/0.1/F04/T02` 批 1 | kosmo 计划页的细小漂移：`plans/kosmo-target-scope.md:544` 把“熄屏的策略在 kosmo”也记在 PR #263 第 2 条名下（第 2 条只有亮度策略，熄屏出自 B56）；kosmo 页称 krepi 目标全集的“0.2 前复核的已定输入”（`plans/kosmo-target-scope.md:491`、`:625`、`:946`、`:963`，`plans/kosmo.md:238`），而 krepi 一侧有两节（`plans/krepi-target-scope.md:369` 的已定输入与 `:380` 的“0.2 前复核的输入：kosmo 长期规划”），所指要逐处核对；`plans/kosmo-0.1.md:97` 的 L10 一行少了 ADR 中“supervisor 控制端点的 IPC 接口与受限 capability 由 krepi 规定”的括注；`kosmo/0.1/F08/T03` D2 写“时间戳”，L4 写“IRQ 时间戳” | 下一次 kosmo 计划变更；最后一处由 `kosmo/0.1/F08/T03` 开工时写入开工记录 |
| UD-42 | 2026-11-12 | OPEN | `casxi-build#341` | 驱动不后移时 kosmo 的产品部分落在哪一版，两处读法不一：0.5 的范围说明 `plans/kosmo-target-scope.md:549`「**产品屏与产品键盘**是条件内容：驱动后移到 krepi 0.3 时随本版，否则已在 krepi 0.2。」，而代码目录把产品部分只放在 0.5（`:702` S07、`:705` S10、`:713` K02 等），0.4 的内容没有产品部分 | kosmo 0.4 或 0.5 实例化的计划变更（或更早改动这些代码的计划变更）写明驱动在 krepi 0.2 时产品部分的落点 |
| UD-43 | 2026-11-12 | OPEN | `casxi-build#341` | 目标全集的触摸写法不一：1.0 的理由一句 `plans/kosmo-target-scope.md:689`「指点与触摸只在兼容路径」，而 0.8 的兼容范围 `:641` 写兼容路径只支持 USB 指点设备、「触摸仍在 1.0 之后」；K10 的拆分为 0.8 兼容路径的指点、1.0 之后原生应用的指点与触摸 | 下一次改动目标全集的 kosmo 计划变更：`:689` 改为“指点只在兼容路径（USB 指点设备），触摸在 1.0 之后” |
| UD-44 | 2026-11-13 | OPEN | `kosmo/0.1/F00/T01` 告知的答复（[记录](../history/kosmo/2026-11-13-krepi-b38-reply.md)） | ADR-0043 表 D 下的表外情形只写了后端报告的强杀的映射（`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:423`「后端报告的强杀在 cancel_requested 中为 cancelled，否则为 resource_exhausted，都标强杀」），没有为 CPU 预算单列；决策 16 的停止原因含「只由后端报告的强杀与 CPU 预算」（`:140`），kosmo `docs/architecture.md`@`145628c`:538 也只映射强杀。krepi 的答复请 kosmo 写明：没有已受理取消时 CPU 预算耗尽的强杀终于 resource_exhausted，cancel_requested 中终于 cancelled；资源作用域其他耗尽的终态由 krepi 的 Job 契约写定，核心不先假定 | `kosmo/0.1/F02/T01` 开工记录纳入或拒绝：终态函数把 CPU 预算列为单独的停止原因，映射同强杀；强杀只指 kalyx Forced stop 所列宽限期之后的停止，不兜底其他耗尽；feature 文档写明其他耗尽在 0.1 没有输入；kosmo `docs/architecture.md` 的终态一节随该任务补明。要改表 D 的文字时交负责人 |
| UD-45 | 2026-11-13 | OPEN | `kosmo/0.1/F00/T01` 告知的答复（[记录](../history/kosmo/2026-11-13-krepi-b38-reply.md)） | ADR-0043 决策 10 第 3 点（`docs/decisions/0043-kosmo-edit-structure-versions-jobs-events.md:104`「所带的行与结果丢弃，记录只记 cancelled。」）与表 D 下的表外情形（`:423`「都标强杀」）写法不一，kosmo `docs/architecture.md`@`145628c`:273 与 :538 同样；决策 15 的回报 `Finished(id, 各请求的报告, 请求之间看到的停止)`（`:139`）字面上不含请求中途的强杀；“被强杀”标注是停止原因的一个值还是并存的标志未定（如截止宽限期之后被强杀）。krepi 的答复说 cancelled 与 resource_exhausted 都可能带这个标注，核心要能接受 | `kosmo/0.1/F02/T01` 开工记录纳入或拒绝：读法为终态只记 cancelled、行与结果丢弃，停止原因与强杀标注保留，标注属终态记录、不是交付的行；回报的停止一栏能承载请求中途的强杀与标注；照决策 16「这两种输入只由可控后端在单元测试中给出」，为 cancelled 加强杀、resource_exhausted 加强杀各设 1 例；kosmo 文档随之写清。也可以由下一次改动 ADR-0043 的计划变更或负责人 ADR 统一 |
| UD-46 | 2026-11-13 | OPEN | `kosmo/0.1/F00/T02` 开工 | `kosmo/0.1/F00/T02` D2 要求确定性规则写明浮点超越函数的来源，「在渲染、文字与布局路径中禁用或改用纯 Rust 实现，并由检查核对」（`plans/kosmo-0.1.md:208`），但没有一个下游任务的判据交付这项检查与它的负例：`kosmo/0.1/F06/T01` D5（`:291`）只写「跨主机确定性规则（按框架 ADR，开工记录冻结 J 条）写进 testkit 的规则文档；本机（macOS）与托管 CI 的金样摘要逐个比较」 | 部分处置：检查的规则已写入 ADR-0045 决策 44，执行方式的建议在决策 46（`kosmo/0.1/F00/T02` 批 1）；检查与负例的执行者由下一次 kosmo 计划变更定，或由 `kosmo/0.1/F06/T01` 的开工记录把 D5 读作含这项检查（改判据须经负责人批准，TS-06） |
| UD-47 | 2026-11-13 | OPEN | `kosmo/0.1/F00/T02` 批 1 | 框架的定时器在 0.1 没有用户可见的调用者（ADR-0045 决策 13）：`kosmo/0.1/F06/T00` D4 要求「定时与超时只经注入的时钟」（`plans/kosmo-0.1.md:290`），但公式编辑控件的光标闪烁不在 `kosmo/0.1/F06/T06` 的判据中（`:296` 只写「空位与光标的绘制有像素金样」），`kosmo/0.1/F07/T00` D3 冻结的公共入口清单也没有定时器（`:308`），与 `plans/kosmo.md:141`「公共部件在同一版内至少有一个用户可见的调用者。」不合 | 下一次 kosmo 计划变更或负责人决定：给 `kosmo/0.1/F06/T06` D2 加光标闪烁、给 `kosmo/0.1/F07/T00` D3 的入口加定时器，或 0.1 只按 `kosmo/0.1/F06/T00` D4 的用例实现定时表 |
| UD-48 | 2026-11-13 | OPEN | `kosmo/0.1/F00/T02` 批 1 | ADR-0045 决策 7 的 Effect 由事件循环在更新遍之后执行，受理回执下一轮才到；`kosmo/0.1/F03/T00` 的 Scratchpad 提交若写成一步（构造请求并经作业层提交），`kosmo/0.1/F07/T00` 经框架的执行端口装配时要在 Scratchpad 之外另写一层。`kosmo/0.1/F03/T00` 不依赖 `kosmo/0.1/F00/T02`（`plans/kosmo-0.1.md:248`），队列先于 `kosmo/0.1/F06/T00` | `kosmo/0.1/F03/T00` 开工记录纳入或拒绝：提交分成“由当前行构造请求”与“受理后以作业标识记下最近一次提交并追加历史条目”两个函数，或对提交端口泛型；终端路径照旧直接用作业层并 `wait` |
| UD-49 | 2026-11-13 | OPEN | `kosmo/0.1/F00/T02` 批 1 | ADR-0045 决策 11 的外壳 `run` 与单轮入口在 `kosmo-ui` 中、要用 `kosmo-platform`，不能放在先于 `kosmo/0.1/F06/T04` 的 `kosmo/0.1/F06/T00`；`kosmo/0.1/F06/T04` 的任务行只列 `kosmo-platform`、`kosmo-backend-headless` 与 `kosmo-testkit`（`plans/kosmo-0.1.md:294`），`run` 没有执行者 | `kosmo/0.1/F06/T04` 开工记录纳入（随 `kosmo-platform` 在 `kosmo-ui` 中写 `run`、单轮入口与启动时经 P8 取字体），或下一次 kosmo 计划变更指定 |
| UD-50 | 2026-11-13 | OPEN | `kosmo/0.1/F00/T02` 批 1 | ADR-0045 决策 44（负责人 Q25 取“改用纯 Rust 实现”）要求确定性路径的超越函数只经 `kosmo-render` 中的一个包装模块调用精确锁定的 `libm 0.2.16`，`libm` 进 `kosmo-render` 的放行项（决策 49 第 5 行）。包装模块与它的单元测试不在 `kosmo/0.1/F06/T01` 的判据中（D2 只写光栅库的放行项），“包装之外禁用 `libm`”的检查与 UD-46 一样没有执行者 | 与 UD-46 一并处置：`kosmo/0.1/F06/T01` 开工记录纳入（建包装模块，`libm` 的放行项按 `kosmo/0.1/F00/T02` D2 的读法随 D2 写入），或下一次 kosmo 计划变更写定 |
| UD-51 | 2026-11-13 | OPEN | `kosmo/0.1/F00/T02` 批 1 | ADR-0045 的交叉构建取 `kosmo/0.1/F00/T02` D4 的后一结果（`krepi/0.1/F05/T00` 冻结时为 PLANNED），复核条件第 3 条在目标全集 0.3 的 Z04 实例化时补做；`krepi/0.1/F05/T00` 若先成为 COMPLETE，没有任务负责提前做 | 下一次 kosmo 计划变更在 `krepi/0.1/F05/T00` COMPLETE 之后决定是否在 Z04 之前提前建交叉构建行 |
| UD-52 | 2026-11-14 | OPEN | `kosmo/0.1/F00/T04` 开工 | 几个包的构建脚本按仓库外的环境变量改变构建结果：4 个 icu 数据包在设了 `ICU4X_DATA_DIR` 时换用仓库外的 Unicode 数据（`icu_segmenter_data@2.3.0:build.rs:6`「if std::env::var("ICU4X_DATA_DIR").is_ok() {」），会改变 parley 的断行与规范化，从而改变金样；`libm@0.2.16:build.rs:13`「if env::var("ENSURE_NO_PANIC").is_ok() {」同类，只加断言。这正是 `plans/kosmo.md:57` 所说检查防不了的“仓库外的配置”，供应链检查不判定 | `kosmo/0.1/F06/T02` 开工记录纳入或拒绝：在托管 CI 与本机的检查环境中确认这些变量未设，或在金样规则中写明；不改 `kosmo/0.1/F00/T04` 的判据 |

### 已处置

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 |
| --- | --- | --- | --- | --- | --- |
| UD-01 | 2026-11-08 | RESOLVED | `casxi-build#250` | 路线图复核 4.9 第 1、2 项原定随 ADR-0028 的 PR 审阅：kalyx 0.2 计划 F00 的“关闭的需求”加“部分关闭 IF-03：P0 的输出与显示规则”，kalyx 目标全集“决定与边界”写一句 IF-03 的 CAS 侧落点（BC-PARSE 0.1、P0 0.2、A0 的 `approx` 0.3、P1 与 P2 0.7；编辑结构、光标与未完成输入归 kosmo）。ADR-0028 合入时这两处都没有写；第 3 项（接口清单 IF-03 的参与方为 ui / cas）已在 main 上。 | 已处置：kalyx 会话的计划变更经负责人 2026-11-08 同意，由 casxi-build PR #254 落地（[记录](../history/kalyx/2026-11-08-if-03-plan-change.md)）；`kosmo/0.1/F04/T00` D5 按事实改字 |
| UD-02 | 2026-11-08 | RESOLVED | `casxi-build#250` | kosmo `docs/scope.md`@`deecfee` 的能力表没有设备管理一行（CAP-18：文件组织、容量、电量与充电、背光与自动休眠），路线图复核 6.1 要求立项时写进 kosmo 的范围；CAP-19 已有 Usage restrictions 一行。 | 已处置：`kosmo/0.1/F00/T00` D1 在 kosmo `docs/scope.md` 的 Desktop environment and system interface 一节加了 Device management 一行（`planned`），kosmo #9 → main `145628c`（[记录](../history/kosmo/2026-11-13-f00-t00-close.md)） |
| UD-07 | 2026-11-09 | RESOLVED | `casxi-build#267` | kyma 的屏幕比较没有触摸项，键盘比较没有代码编辑与终端所需的文本输入判据；按键重复由 kosmo 服务器产生、保留停止键的位置由输入设备服务配置，键盘固件的选型与此相关 | 已处置：三条评审意见写进 [显示栈提案](../../docs/proposals/kosmo-display-stack.md) 的“给 kyto 选型的评审意见”一节，按键重复与停止键位置交两族键盘任务（`kyto/0.1/E00/T01`、`kyto/0.1/E00/T04`），触摸参数交两族屏任务（`kyto/0.1/E00/T00`、`kyto/0.1/E00/T03`），不作 kyto 的判据（`kosmo/0.1/F04/T02` 批 1，[记录](../history/kosmo/2026-11-11-f04-t02-batch1.md)）；2026-11-11 已随 ADR-0039 的评审答复发给 kyto 会话（[记录](../history/kosmo/2026-11-11-kyto-two-families.md)）。文本输入一半：ADR-0039 把两族键盘的候选都限为 QWERTY（`plans/kyto-0.1.md:95` 的 D1），kosmo 不另提判据；1.0 只用按键，原生应用的触摸在目标全集 1.0 之后的 K10 |
| UD-08 | 2026-11-09 | RESOLVED | `casxi-build#267` | kosmo `docs/scope.md` 与 `README.md`@`deecfee` 与新定位不符：没有显示协议与服务器、框架与 SDK、桌面环境与 Linux 程序兼容的能力行；`kosmo:docs/scope.md:53`「kosmo draws into surfaces that the display service owns and composes」与显示服务器归 kosmo 相反；Keyboard and display 一行把去抖、背光等驱动层事项写成 kosmo 提供；计算器、图形、Notes 都写成 kosmo 本身的能力；首个集成目标仍写三个完整的端到端例子，而 R04 例 2 已移出 R04、例 3 只验机制 | 已处置：`kosmo/0.1/F00/T00` D1 把 kosmo 的 README 与 `docs/scope.md` 按新定位改写：能力表分五节；显示服务器归 kosmo；键盘一行只写 kosmo 的部分，去抖归 krepi 的驱动或键盘控制器；计算器、图形与 Notes 写作第一方应用；首个集成目标只写 R04 例 1 与例 3 的机制。kosmo #9 → main `145628c`（[记录](../history/kosmo/2026-11-13-f00-t00-close.md)） |
| UD-09 | 2026-11-09 | RESOLVED | `casxi-build#267` | kosmo `CONTRIBUTING.md`@`deecfee` 把连接真实 CAS 与 kosmo 的联合测试归 krepi（`kosmo:CONTRIBUTING.md:114`「on krepi, and the joint tests that connect the real CAS and kosmo belong to」），而 0.1 的主机集成测试正是连 crates.io 上真实 kalyx 的测试 | 已处置：`kosmo/0.1/F00/T00` D1 在 kosmo CONTRIBUTING 的 Tests 一节写明，主机上与锁定的 kalyx 一起跑的集成测试属于 kosmo，连 krepi 服务或设备的联合测试属于 krepi，kosmo #9 → main `145628c`（[记录](../history/kosmo/2026-11-13-f00-t00-close.md)） |
| UD-10 | 2026-11-09 | RESOLVED | `casxi-build#267` | kosmo `CONTRIBUTING.md`@`deecfee` 要求实现能力的同一变更改范围页的状态（`kosmo:CONTRIBUTING.md:89`「interface, examples, limitations and tests, and the same change links that」），立项的 0.1 却留到收尾任务统一改 | 已处置：`kosmo/0.1/F00/T00` D1 在 kosmo CONTRIBUTING 的 Documentation 一节写明，交付 feature 文档的变更把范围页的对应行改为 `partial` 并链接，kosmo #9 → main `145628c`（[记录](../history/kosmo/2026-11-13-f00-t00-close.md)） |
| UD-11 | 2026-11-09 | RESOLVED | `casxi-build#267` | kosmo `CONTRIBUTING.md`@`deecfee` 没有数学式的写法规则，而 `CONTRIBUTING.md:26`「本仓库和各实现仓库的 Markdown 文档用 LaTeX 书写数学式」 | 已处置：`kosmo/0.1/F00/T00` D1 在 kosmo CONTRIBUTING 的 Documentation 一节写进数学式的 LaTeX 写法，`docs/architecture.md` 的公式随之改写，kosmo #9 → main `145628c`（[记录](../history/kosmo/2026-11-13-f00-t00-close.md)） |
| UD-12 | 2026-11-09 | RESOLVED | `casxi-build#267` | ADR-0029 的复核条件 `docs/decisions/0029-kamp-krino-kyklo-repositories.md:48`「kosmo 与 kalyx 修复 KD-27 时，复核 kosmo、kalyx、kamp、krino、kyklo 的 xtask 是否重新对齐」没有进入 0.1 的判据；KD-27 的 kosmo 一半在 `kosmo/0.1/F00/T04` D5 | `kosmo/0.1/F00/T04` 开工时纳入（复核结果写入历史记录）或拒绝；已处置：`kosmo/0.1/F00/T04` 开工时纳入，负责人 2026-11-14 定为写入关闭记录、不另立 ADR；复核结论是共同的检查入口已重新对齐，ADR-0029 决策 2 所记的唯一差别已消失，不改其他仓库（[关闭记录](../history/kosmo/2026-11-14-f00-t04-close.md#ud-12五个仓库-xtask-的复核)） |
| UD-14 | 2026-11-09 | RESOLVED | `casxi-build#267` | kalyx 只对 0.2 写明发布到 crates.io（`plans/kalyx-0.2.md:46`「之后同 0.1 建 GitHub release 并发布到 crates.io」），0.3 起是否每版发布没有写；kosmo 只经 crates.io 取用 kalyx | 已处置：kalyx 会话 2026-11-09 接受 B24 的请求（[答复记录](../history/kosmo/2026-11-09-kalyx-reply.md)），由 kalyx 的计划变更写进 [kalyx 交付计划](../../plans/kalyx.md) 的“标签”一条：每个版本标签打好之后建 GitHub release 并发布到 crates.io，两步都不是任务、由负责人逐个批准（casxi-build PR #270，[记录](../history/kalyx/2026-11-09-release-each-tag.md)）；目标全集 0.3 的前提与跨项目一行按事实改字，某版未发布时仍按 TS-07 第 8 项交负责人，不改依赖政策 |
| UD-18 | 2026-11-09 | RESOLVED | `casxi-build#267` | kalyx 目标全集写请求的 `settings` 与 `settings_version` 在 0.2–0.6 以显式字段使用、0.7 由 O8 正式启用，位数与记数法由 0.7 的 P1 生成；kosmo 的显示设置要知道 0.2–0.6 中哪些设置字段有效，研究的读法不一 | 已处置：`kosmo/0.1/F04/T00` 随会签请求向 kalyx 确认（Q3，不作判据）；kalyx 会话 2026-11-15 答复 0.2 不加设置字段，0.3–0.6 没有计划设置字段，各版实例化时再定，`settings` 与 `settings_version` 照旧存在并回显（[答复记录](../history/kosmo/2026-11-15-kalyx-cosign-reply.md)）；kosmo 一侧在目标全集 0.3 的 Y08 不变 |
| UD-25 | 2026-11-09 | TRANSFERRED | `casxi-build#267` | krepi 的公开文字仍把显示与输入栈、GUI 栈与桌面框架写在 krepi：`krepi@73b8aaa:docs/domains/README.md:33`「GUI, display and input stacks, networking and TLS, CPython, Lean and Lake, desktop frameworks」，README 称 kosmo 为 user interface and graphical shell，EL0 服务清单写 display and input services；保护域图没有 GUI 外壳一项 | 已在 [krepi 发现登记](krepi-0.1.md#发现登记) 登记为 KD-72，建议归属 `krepi/0.1/F01/T04` D6 与下一个改动 krepi README 的任务；kosmo 的任务不改 krepi 的仓库 |
| UD-34 | 2026-11-11 | RESOLVED | `casxi-build#324` | 目标全集的锚 HW 与产品屏、产品键盘的部分（S07、S08、S10、K02、K05、K08、I08 的产品部分；`plans/kosmo-target-scope.md:41`）按一种产品写；kyto 的 ADR-0039 定了两个形态族，横握领先一版，kosmo 的第一台整机是横握 | 已处置：ADR-0041 所在的 casxi-build PR #339（main@`833f55d`）按负责人的回答改写目标全集：锚 HW 分横握与翻盖，0.5 的产品部分指横握（拆分的代码导言），翻盖的同一组代码的翻盖部分在编程与证明版，翻盖整机进入 krepi 0.5 的验收时移到 0.8（[记录](../history/kosmo/2026-11-12-kyto-adr0041-review.md)） |
| UD-35 | 2026-11-11 | RESOLVED | `casxi-build#324` | 已合入的 [显示栈提案](../../docs/proposals/kosmo-display-stack.md) 仍写 kyma 与 kyma 的键盘选型任务编号（`:73`、`:77`、`:80`、`:103`、`:153`、`:157`）；PR #304 只改了 kosmo 的计划页，ADR-0039 又把选型分给两族 | 已处置：提案修订中 6 处都改为 kyto 两族的任务编号（横握 `kyto/0.1/E00/T00`、`kyto/0.1/E00/T01`，翻盖 `kyto/0.1/E00/T03`、`kyto/0.1/E00/T04`），kyma 只在说明更名的两句中出现（`kosmo/0.1/F04/T02` 批 1，[记录](../history/kosmo/2026-11-11-f04-t02-batch1.md)） |
| UD-37 | 2026-11-11 | RESOLVED | `kosmo/0.1/F04/T02` 批 1 | ADR-0033 决策 12 的触发条件写法不一：`docs/decisions/0033-kosmo-long-term-plan.md:218`「负责人的复核与该 ADR 同等触发决策 12」，而决策 12 本身（`:113`）、复核条件（`:429`）与 0.1 计划（`plans/kosmo-0.1.md:116`）写负责人按登记的发现“改动 A5、A8 的分界”；负责人复核后不改分界时是否触发，两种读法不同。提案修订取“改动”的写法 | 已处置：负责人 2026-11-15 定取“改动”的读法（负责人复核并改动了 A5 或 A8 的分界才触发，复核后不改分界的不触发），`kosmo/0.1/F00/T03` 的开工记录写入，ADR 的复核条件照此写（[开工记录](../history/kosmo/2026-11-15-f00-t03-start.md)） |
