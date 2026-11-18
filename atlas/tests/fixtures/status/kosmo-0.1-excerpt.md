# kosmo 0.1 阶段：当前状态

- 更新时间：2026-11-11（America/Los_Angeles）。
- 范围、依赖、完成判据、版本检查点与 [推进队列](../../plans/kosmo-0.1.md#推进队列) 见 [0.1 阶段计划](../../plans/kosmo-0.1.md)；项目总则、护栏子集与评审分级见 [kosmo 交付计划](../../plans/kosmo.md)；0.2–1.0 的版本与子功能见 [目标全集](../../plans/kosmo-target-scope.md)。
- 规则：状态值的含义见 [跟踪约定](../../docs/governance/tracking.md#工作状态与验证结果)，开工、停止与记录规则见 [任务边界与防扩张规则](../../docs/governance/task-scoping.md)。状态行第 4 列不超过 300 个字符，只写队列位次、判据勾选、批次、阻塞与链接，叙述放在历史记录。里程碑行的 IN PROGRESS 表示已有任务开工或结案、尚未全部完成。线数见 [kosmo 交付计划](../../plans/kosmo.md#任务行与执行)。

负责人于 2026-11-08 决定在现有公开仓库 `casxi-lab/kosmo` 中为 kosmo 立项（[ADR-0030](../../docs/decisions/0030-kosmo-project.md)，过程见 [立项记录](../history/kosmo/2026-11-08-founding.md)）。2026-11-09 负责人回答长期规划的研究与设计问题之后，kosmo 的定位、版本结构与 0.1 的重新实例化由 [ADR-0033](../../docs/decisions/0033-kosmo-long-term-plan.md) 记录（过程见 [长期规划记录](../history/kosmo/2026-11-09-long-term-plan.md)）：kosmo 是 krepi 的桌面环境与桌面应用 GUI 开发框架，承接显示协议与显示服务器、GUI 框架与 SDK、桌面环境与系统界面；版本为 0.1–0.8 与 1.0。显示栈提案（[立场清单](../../docs/proposals/kosmo-display-stack.md)）已以只记录负责人决定的计划变更在 ADR-0033 之前合入（[记录](../history/kosmo/2026-11-09-display-stack-proposal.md)）。同日 `kosmo/0.1/F00/T03` 中停止键的措辞按 ADR-0033 决策 20 改写（[记录](../history/kosmo/2026-11-09-f00-t03-wording.md)）。2026-11-11 给 kyto 两族选型的评审意见改交两族的任务（[记录](../history/kosmo/2026-11-11-kyto-two-families.md)）。
## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kosmo/0.1/F09 | PLANNED | NOT RUN | 桌面环境策略核心：外壳骨架、窗口策略、切换与停止入口的模型、状态区与通知；3 个任务 |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kosmo/0.1/F00/T00 | PLANNED | NOT RUN | 队列第 3 位；dev.1；建议归本任务的发现：UD-02、UD-08–UD-11 |
| kosmo/0.1/F00/T01 | PLANNED | NOT RUN | 队列第 2 位；dev.1；建议归本任务的发现：UD-38 |
| kosmo/0.1/F00/T02 | PLANNED | NOT RUN | 队列第 4 位；dev.1；建议归本任务的发现：UD-38 |
| kosmo/0.1/F00/T03 | PLANNED | NOT RUN | 队列第 8 位；`v0.1.0`；建议归本任务的发现：UD-33、UD-37 |
| kosmo/0.1/F00/T04 | PLANNED | NOT RUN | 队列第 5 位；dev.1；含 krepi [发现登记](krepi-0.1.md#发现登记) KD-27 的 kosmo 一半（D5）；建议归本任务的发现：UD-12 |
| kosmo/0.1/F04/T00 | PLANNED | NOT RUN | 队列第 6 位；dev.1；建议归本任务的发现：UD-04、UD-18；开工输入另有 kalyx 对三项非判据意见的答复（[记录](../history/kosmo/2026-11-09-kalyx-reply.md)） |
| kosmo/0.1/F04/T01 | PLANNED | NOT RUN | 队列第 15 位；dev.1；建议归本任务的发现：UD-13 |
| kosmo/0.1/F04/T02 | COMPLETE | PASS | D1–D4 勾选；提案修订经 PR #327 合入 main `00cd3d2`；1 批，用 1；告知 krepi、kyto 会话的提示词交负责人转交；UD-07、UD-35 已处置；[开工](../history/kosmo/2026-11-11-f04-t02-start.md)、[批 1](../history/kosmo/2026-11-11-f04-t02-batch1.md)、[结案](../history/kosmo/2026-11-11-f04-t02-close.md) |
| kosmo/0.1/F04/T03 | PLANNED | NOT RUN | 队列第 35 位；`v0.1.0` |
| kosmo/0.1/F04/T04 | PLANNED | NOT RUN | 队列第 9 位；`v0.1.0`；建议归本任务的发现：UD-03、UD-05、UD-30–UD-32、UD-39 |
| kosmo/0.1/F09/T02 | PLANNED | NOT RUN | 队列第 34 位；`v0.1.0` |

## 版本检查点

0.1 设两个检查点：`v0.1.0-dev.1`（22 个任务，队列第 1–7、10–24 位）与 `v0.1.0`（14 个任务，第 8、9、25–36 位，即阶段门）。任务集、检查点门与标签规则见 [0.1 阶段计划](../../plans/kosmo-0.1.md#版本检查点)；各任务的进度只看上文的状态行。每个标签在其门满足之后由负责人逐个授权（TS-11），ADR-0030 与 ADR-0033 都不预先授权。门满足并打标签后，标签列写标签与它指向的提交，收据列链接 casxi-build 的检查点记录（不超过 8 KB，以单独的记录 PR 合入）。

| 版本（标签） | 标签 | 收据 |
| --- | --- | --- |
| `v0.1.0-dev.1` | 未打 | — |
| `v0.1.0` | 未打 | — |

## 下一步

按 [推进队列](../../plans/kosmo-0.1.md#推进队列) 投影（TS-17）；活动位是队列中前 3 个可执行条目，线数见 [kosmo 交付计划](../../plans/kosmo.md#任务行与执行)。P0（本次计划变更）不是任务，不占活动位。各项开工前先写开工记录。

1. `kosmo/0.1/F00/T01`（活动，未开工）：首批建议 D1–D5（附候选表的 ADR 草案），D6 在负责人批准之后；预算 M，≤2 PR，用 0。
2. `kosmo/0.1/F00/T00`（活动，未开工）：首批建议 D2–D4；预算 M，≤3 PR，用 0。
3. `kosmo/0.1/F00/T02`（活动，未开工）：首批建议 D1、D2、D4、D5（ADR 草案），D3 的命令与接线开工时先交负责人确认；预算 M，≤2 PR，用 0。
4. `kosmo/0.1/F00/T03`（第 8 位，可执行，不在活动位）：首批建议 D1–D5（附候选表的 ADR 草案），D6 在负责人批准之后；预算 M，≤2 PR，用 0。

活动位与另持有任务的走法见推进队列的“走法”一条。

## 待负责人决定

下列事项需要负责人决定；涉及的任务在决定前停在对应判据（TS-07 第 8 项），agent 不调查替代方案。每项附推荐默认值与受影响的判据（[精简规则](../../plans/kosmo.md#精简规则)）；决定记入 ADR 或计划变更后，从本表删除该行并在历史记录中注明。编号从 OD-U01 起。OD-U01、OD-U02、OD-U04、OD-U05 在登记时或负责人审阅 ADR-0030 草案时即已决定，见 [立项记录](../history/kosmo/2026-11-08-founding.md)。OD-U03（kosmo 0.2 起的版本划分）由负责人 2026-11-09 决定：结构甲的 9 个版本（0.1–0.8 与 1.0，0.6、0.7 次序浮动），记入 [ADR-0033](../../docs/decisions/0033-kosmo-long-term-plan.md)，已从本表删除（[长期规划记录](../history/kosmo/2026-11-09-long-term-plan.md)）。下表四项是长期规划的研究中交负责人、至今仍未定的事项；kosmo 与 kamp、kyklo 的交互分界 ADR 已是 kalyx 0.7 实例化的前提，kosmo 在其中的立场已定，不另登记。

| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |
| --- | --- | --- | --- |
| OD-U06 | 界面语言的范围：只用英文到 1.0，或自首个设备版本起加简体中文（决定字体体积与是否要中文输入法） | 目标全集 0.4 的 W09（界面语言部分）与 0.4 的前提；`kosmo/0.1/F06/T02` 的两款字体 | 负责人 2026-11-09 接受的推荐默认（B59）：在首个设备版本（0.4）实例化之前另定；研究建议在设备内存预算有实测之后定，没有推荐语言本身。决定前不带中日韩字体，本地化与字体覆盖检查的机制照做（`kosmo/0.1/F06/T02`、目标全集 0.2 的 W09） |
| OD-U07 | 数据应用（数据表与统计）与金融界面的归属：kosmo 仓库内的数据应用，或另立组件 | 目标全集的 U09、U10 与 0.8 的 U21（都写“归属待定”），以及它们所在版本的前提 | 负责人 2026-11-09 接受的推荐默认（B69）：现在不定，在 kalyx 0.6 实例化或与 krepi 0.5 配对的 kosmo 版本（0.8）实例化之前定；届时若归 kosmo，金融并入数据应用或计算器，统计图由数据应用用坐标平面画，函数与拟合曲线由 kamp 画。0.1 不受影响 |
| OD-U08 | 打印（CAP-17“截图、打印或报告导出”中的打印）归 kosmo 还是电脑端组件 | 目标全集的覆盖核对（CAP-17 一行）；0.8 的 Y12、H13 与 S12 的导出部分 | 研究与设计都没有覆盖；评审后补的推荐默认（尚未交负责人）：设备端只交 CAP-17 中截屏的采集与导出（目标全集 0.8 的 Y12 与 S12 的导出部分），打印归电脑端组件，在 0.8 实例化之前复核。决定前打印不进任何版本。0.1 不受影响 |
| OD-U09 | 检查脚本是否校验目标全集代码的引用（拆分或改名代码时，非历史文件中写作“目标全集 0.x 的代码”的引用现在要人工核对） | `scripts/check-docs.py`；不涉及 kosmo 的任务 | 候选：(a) 校验被引用的代码在目标全集的代码表中，且所写版本是它的落点之一（次序浮动的两版只写代码，不校验版本）；(b) 只校验代码存在；(c) 不加，人工核对。研究没有推荐；本次推荐 (a)：版本落点在各版实例化时会变，(a) 能同时查出过时的版本。决定前，拆分或改名代码的变更人工核对非历史引用 |

## 发现登记

执行中发现、不在当前任务冻结清单内的问题登记在此（TS-08），当前任务不处理；归属任务开工时把相关条目纳入开工记录或拒绝。编号从 UD-01 起。UD-01–UD-03 是立项时发现的；UD-04–UD-32 是长期规划的研究中发现、处置为登记的条目（2026-11-09），其余发现随本次计划变更改正或交负责人，见 [长期规划记录](../history/kosmo/2026-11-09-long-term-plan.md#研究发现的处置)；UD-33–UD-35 是 2026-11-11 评审 kyto 的 ADR-0039 时发现的（[记录](../history/kosmo/2026-11-11-kyto-two-families.md)）；UD-36–UD-41 是 `kosmo/0.1/F04/T02` 批 1 发现的（[记录](../history/kosmo/2026-11-11-f04-t02-batch1.md)）。

| 编号 | 日期 | 发现 | 建议归属 |
| --- | --- | --- | --- |
| UD-01 | 2026-11-08 | 路线图复核 4.9 第 1、2 项原定随 ADR-0028 的 PR 审阅：kalyx 0.2 计划 F00 的“关闭的需求”加“部分关闭 IF-03：P0 的输出与显示规则”，kalyx 目标全集“决定与边界”写一句 IF-03 的 CAS 侧落点（BC-PARSE 0.1、P0 0.2、A0 的 `approx` 0.3、P1 与 P2 0.7；编辑结构、光标与未完成输入归 kosmo）。ADR-0028 合入时这两处都没有写；第 3 项（接口清单 IF-03 的参与方为 ui / cas）已在 main 上。 | 已处置：kalyx 会话的计划变更经负责人 2026-11-08 同意，由 casxi-build PR #254 落地（[记录](../history/kalyx/2026-11-08-if-03-plan-change.md)）；`kosmo/0.1/F04/T00` D5 按事实改字 |
| UD-07 | 2026-11-09 | kyma 的屏幕比较没有触摸项，键盘比较没有代码编辑与终端所需的文本输入判据；按键重复由 kosmo 服务器产生、保留停止键的位置由输入设备服务配置，键盘固件的选型与此相关 | 已处置：三条评审意见写进 [显示栈提案](../../docs/proposals/kosmo-display-stack.md) 的“给 kyto 选型的评审意见”一节，按键重复与停止键位置交两族键盘任务（`kyto/0.1/E00/T01`、`kyto/0.1/E00/T04`），触摸参数交两族屏任务（`kyto/0.1/E00/T00`、`kyto/0.1/E00/T03`），不作 kyto 的判据（`kosmo/0.1/F04/T02` 批 1，[记录](../history/kosmo/2026-11-11-f04-t02-batch1.md)）；2026-11-11 已随 ADR-0039 的评审答复发给 kyto 会话（[记录](../history/kosmo/2026-11-11-kyto-two-families.md)）。文本输入一半：ADR-0039 把两族键盘的候选都限为 QWERTY（`plans/kyto-0.1.md:95` 的 D1），kosmo 不另提判据；1.0 只用按键，原生应用的触摸在目标全集 1.0 之后的 K10 |
| UD-25 | 2026-11-09 | krepi 的公开文字仍把显示与输入栈、GUI 栈与桌面框架写在 krepi：`krepi@73b8aaa:docs/domains/README.md:33`「GUI, display and input stacks, networking and TLS, CPython, Lean and Lake, desktop frameworks」，README 称 kosmo 为 user interface and graphical shell，EL0 服务清单写 display and input services；保护域图没有 GUI 外壳一项 | 已在 [krepi 发现登记](krepi-0.1.md#发现登记) 登记为 KD-72，建议归属 `krepi/0.1/F01/T04` D6 与下一个改动 krepi README 的任务；kosmo 的任务不改 krepi 的仓库 |
| UD-36 | 2026-11-11 | casxi-build 根 `README.md:31` 与 `CONTRIBUTING.md:14`–`:15` 对 `docs/proposals/` 的说明只写 System、krepi 与 CAS 的提案，没有 kosmo 的显示栈提案；P1 的记录把这处留给 ADR-0033 同一提交（[记录](../history/kosmo/2026-11-09-display-stack-proposal.md)），ADR-0033 没有改 | 下一次改动 casxi-build 根 `README.md` 或 `CONTRIBUTING.md` 的维护变更 |
| UD-37 | 2026-11-11 | ADR-0033 决策 12 的触发条件写法不一：`docs/decisions/0033-kosmo-long-term-plan.md:218`「负责人的复核与该 ADR 同等触发决策 12」，而决策 12 本身（`:113`）、复核条件（`:429`）与 0.1 计划（`plans/kosmo-0.1.md:116`）写负责人按登记的发现“改动 A5、A8 的分界”；负责人复核后不改分界时是否触发，两种读法不同。提案修订取“改动”的写法 | 负责人；`kosmo/0.1/F00/T03` 开工时 D5 的读法写入开工记录，或由下一次 kosmo 计划变更统一 |
| UD-38 | 2026-11-11 | ADR-0033 锁定面表中 L4（`docs/decisions/0033-kosmo-long-term-plan.md:241`「锚 T04 改变事件形态时」）与 L7（`:244`「锚 T04 的渲染路径硬件一侧不取 CPU 软件渲染时」）的复核条件在 0.1 计划中没有执行者：`kosmo/0.1/F00/T03` D5 与复核行的判据模板只复核 L8、L10 与受影响的 `kosmo/0.1/F08` 任务（`plans/kosmo-0.1.md:209`、`:118`） | 下一次 kosmo 计划变更（改判据须经负责人批准，TS-06）；在那之前 `kosmo/0.1/F00/T01`、`kosmo/0.1/F00/T02` 开工时把 L4、L7 的复核条件写进各自 ADR 的风险一节 |
| UD-41 | 2026-11-11 | kosmo 计划页的细小漂移：`plans/kosmo-target-scope.md:544` 把“熄屏的策略在 kosmo”也记在 PR #263 第 2 条名下（第 2 条只有亮度策略，熄屏出自 B56）；kosmo 页称 krepi 目标全集的“0.2 前复核的已定输入”（`plans/kosmo-target-scope.md:491`、`:625`、`:946`、`:963`，`plans/kosmo.md:238`），而 krepi 一侧有两节（`plans/krepi-target-scope.md:369` 的已定输入与 `:380` 的“0.2 前复核的输入：kosmo 长期规划”），所指要逐处核对；`plans/kosmo-0.1.md:97` 的 L10 一行少了 ADR 中“supervisor 控制端点的 IPC 接口与受限 capability 由 krepi 规定”的括注；`kosmo/0.1/F08/T03` D2 写“时间戳”，L4 写“IRQ 时间戳” | 下一次 kosmo 计划变更；最后一处由 `kosmo/0.1/F08/T03` 开工时写入开工记录 |
