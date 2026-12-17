# kosmo 0.2 阶段：当前状态

- 更新时间：2026-12-16（America/Los_Angeles）。
- 范围、依赖、完成判据、阶段门与 [推进队列](../../plans/kosmo-0.2.md#推进队列) 见 [0.2 阶段计划](../../plans/kosmo-0.2.md)；项目总则、护栏子集与评审分级见 [kosmo 交付计划](../../plans/kosmo.md)；0.3–1.0 的版本与子功能见 [目标全集](../../plans/kosmo-target-scope.md)；0.1 的状态与发现见 [0.1 阶段状态](kosmo-0.1.md)。
- 规则：状态值的含义见 [跟踪约定](../../docs/governance/tracking.md#工作状态与验证结果)，开工、停止与记录规则见 [任务边界与防扩张规则](../../docs/governance/task-scoping.md)。状态行第 4 列不超过 300 个字符，只写判据勾选、批次、阻塞与链接，不写队列位次（以推进队列为准），叙述放在历史记录。里程碑行的工作状态、验证结果与说明由任务行推出，“下一步”每项只写 Task ID、本批判据与剩余预算，写法见 [文档元数据](../../docs/governance/metadata.md#计划与状态页的表)。

0.1 于 2026-12-09 以标签 `v0.1.0`（`kosmo@0849fab9`）过门关闭。0.2 于同日实例化（[实例化记录](../history/kosmo/2026-12-09-0.2-instantiation.md)；负责人定两项决策任务、N=3、不写实例化 ADR，OD-U116）：9 个里程碑、22 个任务（S 3、M 19），实例化预算 59 个 PR，止损线 88.5，链深 8，只设检查点 `v0.2.0`，即阶段门。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kosmo/0.2/F00 | COMPLETE | PASS | 登记、决策与基座；4 个任务；T00–T03 COMPLETE |
| kosmo/0.2/F01 | COMPLETE | PASS | 锁定面增补与可信核心；5 个任务；T00–T04 COMPLETE |
| kosmo/0.2/F02 | COMPLETE | PASS | 一行编辑的撤销；1 个任务；T00 COMPLETE |
| kosmo/0.2/F03 | IN PROGRESS | NOT RUN | 弹出层、菜单与对话框；4 个任务；T00、T01 COMPLETE；T02 IN PROGRESS |
| kosmo/0.2/F04 | IN PROGRESS | NOT RUN | 命令面板与帧时钟；2 个任务；T00 COMPLETE |
| kosmo/0.2/F05 | IN PROGRESS | NOT RUN | 跨客户端复制粘贴；2 个任务；T00 COMPLETE |
| kosmo/0.2/F06 | IN PROGRESS | NOT RUN | 受信呈现与逻辑输出；2 个任务；T00 COMPLETE |
| kosmo/0.2/F07 | IN PROGRESS | NOT RUN | 重连；1 个任务；T00 IN PROGRESS |
| kosmo/0.2/F08 | PLANNED | NOT RUN | 0.2 收尾；1 个任务 |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kosmo/0.2/F00/T00 | COMPLETE | PASS | 批 1 勾选 D1–D3（kosmo#73 → `kosmo@26059b19`，新增第 65 条，接口表追加登记并告知 `krepi` 会话；[UD-59](kosmo-0.1.md#已处置) 转 RESOLVED）；见 [关闭记录](../history/kosmo/2026-12-10-f00-t00-close.md) |
| kosmo/0.2/F00/T01 | COMPLETE | PASS | 2 批全勾 D1–D6（D1 22/22，[ADR-0089](../../docs/decisions/0089-kosmo-gui-threat-model.md) koine#1139→`koine@80764065`，kosmo#75→`kosmo@bba58eb5`）；[开工](../history/kosmo/2026-12-10-f00-t01-start.md)、[批 1](../history/kosmo/2026-12-10-f00-t01-batch1.md)、[关闭](../history/kosmo/2026-12-10-f00-t01-close.md) |
| kosmo/0.2/F00/T02 | COMPLETE | PASS | 2 批全勾 D1–D5（[开工](../history/kosmo/2026-12-10-f00-t02-start.md)、[批 1](../history/kosmo/2026-12-10-f00-t02-batch1.md)、[关闭](../history/kosmo/2026-12-10-f00-t02-close.md)；kosmo#72→`kosmo@94b27902`、kosmo#74→`kosmo@d6ffa00b`）；[UD-116](kosmo-0.1.md#已处置) 转 `RESOLVED` |
| kosmo/0.2/F00/T03 | COMPLETE | PASS | D1–D6（[ADR-0090](../../docs/decisions/0090-kosmo-display-framework-02-supplement.md)，kosmo#78，2/≤2 PR）；[UD-53/55](kosmo-0.1.md#已处置) RESOLVED；[开工](../history/kosmo/2026-12-10-f00-t03-start.md)、[批 1](../history/kosmo/2026-12-11-f00-t03-batch1.md)、[关闭](../history/kosmo/2026-12-11-f00-t03-close.md) |
| kosmo/0.2/F01/T00 | COMPLETE | PASS | 2 批全勾 D1–D6（D1 17/17、D3 9/9、D4 12/12；kosmo#87/#91→`kosmo@4902094c`，2/≤3 PR；IF-23 0.2 再登记告 `krepi`）；[UD-121](#发现登记) OPEN、[UD-123](#已处置) ABSORBED；[开工](../history/kosmo/2026-12-15-f01-t00-start.md)、[批 1](../history/kosmo/2026-12-15-f01-t00-batch1.md)、[关闭](../history/kosmo/2026-12-15-f01-t00-close.md) |
| kosmo/0.2/F01/T01 | COMPLETE | PASS | 2 批全勾 D1–D5（D1 10/10、D2 8/8、D3 8/8、D4 9/9，97 金样，kosmo#88/#92，2/≤3 PR）；[OD-U119](#已决定)、[OD-U120](#已决定)；[UD-119/120/122/124](#发现登记) OPEN；[开工](../history/kosmo/2026-12-15-f01-t01-start.md)、[批 1](../history/kosmo/2026-12-15-f01-t01-batch1.md)、[关闭](../history/kosmo/2026-12-15-f01-t01-close.md) |
| kosmo/0.2/F01/T02 | COMPLETE | PASS | 2 批全勾 D1–D6（D2 12/12、D3 8/8、D4 961 态/27,612 转移/1,990,176 B；kosmo#89→`kosmo@719f72f1`、kosmo#90→`kosmo@57934863`，2/≤2 PR）；OD-U119 A3；[开工](../history/kosmo/2026-12-15-f01-t02-start.md)、[批 1](../history/kosmo/2026-12-15-f01-t02-batch1.md)、[关闭](../history/kosmo/2026-12-15-f01-t02-close.md) |
| kosmo/0.2/F01/T03 | COMPLETE | PASS | 2 批全勾 D1–D5（D2 14/14、D3 5/5 RB、D4 371 态/5,796 跳；kosmo#81→`kosmo@2c22dedb`、kosmo#83→`kosmo@565f3dc3`，2/≤3 PR）；[开工](../history/kosmo/2026-12-11-f01-t03-start.md)、[批 1](../history/kosmo/2026-12-11-f01-t03-batch1.md)、[关闭](../history/kosmo/2026-12-11-f01-t03-close.md) |
| kosmo/0.2/F01/T04 | COMPLETE | PASS | 2 批全勾 D1–D5（D2 12/12、D3 12/12、D4 288 态/5,184 跳与 161 态/1,717 跳；kosmo#80→`kosmo@90cf737a`、kosmo#84→`kosmo@2f5ffd65`，2/≤3 PR）；[开工](../history/kosmo/2026-12-11-f01-t04-start.md)、[批 1](../history/kosmo/2026-12-11-f01-t04-batch1.md)、[关闭](../history/kosmo/2026-12-11-f01-t04-close.md) |
| kosmo/0.2/F02/T00 | COMPLETE | PASS | 2 批全勾 D1–D6（D2 14/14，E15 500 ms；kosmo#77→`kosmo@31c34e38`、kosmo#79→`kosmo@e7ce8ff5`，2/≤3 PR）；[开工](../history/kosmo/2026-12-10-f02-t00-start.md)、[批 1](../history/kosmo/2026-12-11-f02-t00-batch1.md)、[关闭](../history/kosmo/2026-12-11-f02-t00-close.md) |
| kosmo/0.2/F03/T00 | COMPLETE | PASS | 3 批全勾 D1–D6（D1 4/4、89 金样、kosmo#82/kosmo#85/kosmo#86，3/≤4 PR）；[UD-118](#发现登记) OPEN；[开工](../history/kosmo/2026-12-11-f03-t00-start.md)、[批 1](../history/kosmo/2026-12-11-f03-t00-batch1.md)、[批 2](../history/kosmo/2026-12-11-f03-t00-batch2.md)、[关闭](../history/kosmo/2026-12-11-f03-t00-close.md) |
| kosmo/0.2/F03/T01 | COMPLETE | PASS | 2 批全勾 D1–D5（D2 16/16、D3 1,683 态/11,466 转移/519,814 B、D4 5/5；kosmo#95/#96→`kosmo@58d00ab1`，2/≤3 PR）；[UD-124](#已处置) RESOLVED；[开工](../history/kosmo/2026-12-16-f03-t01-start.md)、[批 1](../history/kosmo/2026-12-16-f03-t01-batch1.md)、[关闭](../history/kosmo/2026-12-16-f03-t01-close.md) |
| kosmo/0.2/F03/T02 | IN PROGRESS | NOT RUN | 批 1 合入（kosmo#101→`kosmo@20c28e85`，1/≤3 PR，不勾判据，纯 `display/wm/`）；下批 D1–D3（级 2）；[UD-119](#已处置) ABSORBED；[OD-U122](#已决定)；[计划变更](../history/kosmo/2026-12-16-f03-t02-plan-change.md)、[开工](../history/kosmo/2026-12-16-f03-t02-start.md)、[批 1](../history/kosmo/2026-12-16-f03-t02-batch1.md) |
| kosmo/0.2/F03/T03 | PLANNED | NOT RUN | 未开工；承接 0.1 的 [UD-99](kosmo-0.1.md#发现登记) |
| kosmo/0.2/F04/T00 | COMPLETE | PASS | 3 批全勾 D1–D6（IF-20 3 点告 `krepi`，kosmo#94/#97/#99，3/≤4 PR）；[UD-123](#已处置) RESOLVED；[开工](../history/kosmo/2026-12-16-f04-t00-start.md)、[批 1](../history/kosmo/2026-12-16-f04-t00-batch1.md)、[批 2](../history/kosmo/2026-12-16-f04-t00-batch2.md)、[关闭](../history/kosmo/2026-12-16-f04-t00-close.md) |
| kosmo/0.2/F04/T01 | PLANNED | NOT RUN | 未开工 |
| kosmo/0.2/F05/T00 | COMPLETE | PASS | 批 1 全勾 D1–D4（D2 5/5，沿用决策 13，kosmo#76→`kosmo@4726ea4b`）；[UD-53](kosmo-0.1.md#已处置) 本半边完成维持 ABSORBED（待 `F00/T03` 结案）；[开工](../history/kosmo/2026-12-10-f05-t00-start.md)、[关闭](../history/kosmo/2026-12-11-f05-t00-close.md) |
| kosmo/0.2/F05/T01 | PLANNED | NOT RUN | 未开工 |
| kosmo/0.2/F06/T00 | COMPLETE | PASS | 3 批全勾 D1–D6（D4 5/5、D5 3/3，103 金样；kosmo#93/kosmo#98/kosmo#100→`kosmo@0aa70e3b`，3/≤3 PR）；[OD-U121](#已决定)；[UD-126](#已处置) RESOLVED；[开工](../history/kosmo/2026-12-16-f06-t00-start.md)、[批 1](../history/kosmo/2026-12-16-f06-t00-batch1.md)、[关闭](../history/kosmo/2026-12-16-f06-t00-close.md) |
| kosmo/0.2/F06/T01 | PLANNED | NOT RUN | 未开工 |
| kosmo/0.2/F07/T00 | IN PROGRESS | NOT RUN | 已开工（D2 6、D3 6，纳入 [UD-122](#已处置)，换 `UNSUP-08`，级 2，M ≤3 PR 用 0）；[OD-U122](#已决定)；见 [开工](../history/kosmo/2026-12-16-f07-t00-start.md) |
| kosmo/0.2/F08/T00 | PLANNED | NOT RUN | 未开工 |

## 版本检查点

0.2 只有一个检查点，即阶段门 `v0.2.0`，条件见 [0.2 阶段计划](../../plans/kosmo-0.2.md#阶段门)；各任务的进度只看上文的状态行。标签在门满足之后由负责人授权（TS-11），实例化不预先授权。打标签后，标签列写标签与它指向的提交，收据列链接 koine 的检查点记录（不超过 8 KB，以单独的记录 PR 合入）。

| 版本（标签） | 标签 | 收据 |
| --- | --- | --- |
| `v0.2.0` | 未打 | — |

## 下一步

按 [推进队列](../../plans/kosmo-0.2.md#推进队列) 投影（TS-17），活动位是队列中前 3 个可执行条目，另列活动位之外位次最靠前的 2 个可执行条目。

1. `kosmo/0.2/F03/T02`（活动，已开工）：批 2，D1、D2、D3；剩余预算 M，≤3 PR，用 1。
2. `kosmo/0.2/F07/T00`（活动，已开工）：批 1，D1–D3；剩余预算 M，≤3 PR，用 0。

## 待负责人决定

下列事项需要负责人决定；涉及的任务在决定前停在对应判据（TS-07 第 8 项），agent 不调查替代方案。每项附推荐默认值与受影响的判据（[精简规则](../../plans/kosmo.md#精简规则)）；决定记入 ADR 或计划变更后，从本表删去该行，在下面的“已决定”子表加一行，不在导言中写一句话（[文档元数据](../../docs/governance/metadata.md#计划与状态页的表)）。编号跨版本接续 0.1（OD-U01 起），0.2 自 OD-U116 起。OD-U06、OD-U07、OD-U09 是 0.1 关闭时仍未定的事项，0.2 实例化时从 [0.1 阶段状态](kosmo-0.1.md#待负责人决定) 移来；OD-U09 的“涉及”一格原写 `scripts/check-docs.py`，该脚本已退役，移来时改指它的去处。

| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |
| --- | --- | --- | --- |
| OD-U06 | 界面语言的范围：只用英文到 1.0，或自首个设备版本起加简体中文（决定字体体积与是否要中文输入法） | 目标全集 0.4 的 W09（界面语言部分）与 0.4 的前提；`kosmo/0.1/F06/T02` 的两款字体 | 负责人 2026-11-09 接受的推荐默认（B59）：在首个设备版本（0.4）实例化之前另定；研究建议在设备内存预算有实测之后定，没有推荐语言本身。决定前不带中日韩字体，本地化与字体覆盖检查的机制照做（`kosmo/0.1/F06/T02`、目标全集 0.2 的 W09） |
| OD-U07 | 数据应用（数据表与统计）与金融界面的归属：kosmo 仓库内的数据应用，或另立组件 | 目标全集的 U09、U10 与 0.8 的 U21（都写“归属待定”），以及它们所在版本的前提 | 负责人 2026-11-09 接受的推荐默认（B69）：现在不定，在 kalyx 0.6 实例化或与 krepi 0.9 配对的 kosmo 版本（0.8）实例化之前定；届时若归 kosmo，金融并入数据应用或计算器，统计图由数据应用用坐标平面画，函数与拟合曲线由 kamp 画。0.1 不受影响 |
| OD-U09 | 检查脚本是否校验目标全集代码的引用（拆分或改名代码时，非历史文件中写作“目标全集 0.x 的代码”的引用现在要人工核对） | `atlas/` 的抽取器（原写 `scripts/check-docs.py`，已由 [ADR-0086](../../docs/decisions/0086-koine-single-gate.md) 决策 1 退役，文档检查都在抽取器）；不涉及 kosmo 的任务 | 候选：(a) 校验被引用的代码在目标全集的代码表中，且所写版本是它的落点之一（次序浮动的两版只写代码，不校验版本）；(b) 只校验代码存在；(c) 不加，人工核对。研究没有推荐；本次推荐 (a)：版本落点在各版实例化时会变，(a) 能同时查出过时的版本。决定前，拆分或改名代码的变更人工核对非历史引用 |

### 已决定

| 编号 | 决定日期 | 结论 | 记入 |
| --- | --- | --- | --- |
| OD-U116 | 2026-12-09 | kosmo 0.2 实例化的决定，问题工具五次共 15 题，都选推荐项：本会话接任 kosmo 项目会话；研究 6 个代理，设计 3 名架构师加 1 名评委（写作、复核、核对另计，共 8 个）；两项决策任务（GUI 威胁模型 ADR；显示栈与框架的 0.2 补充 ADR，另写 L4、L10、L12）；推进队列 UD-59 行第 1、S18 第 2；UC 的调用者分开交；S17 沿用 ADR-0051 决策 13；N=3；不写实例化 ADR；UD-116、UD-53、UD-55、UD-59、UD-99 改由 0.2 的任务承接；`kosmo/0.2/F05/T01`、`kosmo/0.2/F06/T00` 的服务器外壳部分与 `kosmo/0.2/F03/T02` 中改动会话与角色、视图树、焦点的 PR 按级 2；按定稿写作；批准本次计划变更，CI 过后由项目会话合并（另一题是本机工作树的清理） | [实例化记录](../history/kosmo/2026-12-09-0.2-instantiation.md#负责人的决定)；回答文件 `owner-answers-kosmo-20261209T1810Z.json`、`owner-answers-kosmo-20261209T1904Z.json`、`owner-answers-kosmo-20261209T1906Z.json`、`owner-answers-kosmo-20261209T2017Z.json`、`owner-answers-kosmo-20261209T2113Z.json`（项目组工件目录 `kosmo/owner-answers/`） |
| OD-U117 | 2026-12-10 | `kosmo/0.2/F00/T01`（S18 GUI 威胁模型 ADR）5 项设计选型，问题工具两次共 5 题，4 题选推荐项、1 题选非推荐项：`DEC-01` 逻辑状态归可信标示纯核心 `kosmo-indicator`（D1），像素绘制单列为 `kosmo-server` Tier A 外层受信呈现模块；`DEC-02` 列为 `krepi 0.6` 外部引用对象（仅登记边界假设与门第 8 项输入，A2 留在 `kosmo` 工程）；`DEC-05` 沿用 ADR-0051 决策 26，0.2 仍与 `kosmo-server` 同进程、维持可拆分 `WindowPolicy` 边界；`DEC-03` 剪贴板中介 `kosmo-clipboard` 采用复制时整份封存交付（Eager snapshot on copy）；`DEC-04`（非推荐项）在 `kosmo-proto` 预留 `Capture` 槽位但绑定返回 `Unsupported`（具体 `>= 12` 对象号与对照表行交 `kosmo/0.2/F00/T03` D3 定号，发布构建仍 0 角色 0 入口）。级 0 审阅通过，负责人批准 ADR-0089 合并 | [ADR-0089](../../docs/decisions/0089-kosmo-gui-threat-model.md#负责人的回答)、[批 1 记录](../history/kosmo/2026-12-10-f00-t01-batch1.md)；回答文件 `owner-answers-kosmo-20261211T0616Z.json`、`owner-answers-kosmo-20261211T0617Z.json`、`owner-answers-kosmo-20261211T0658Z.json`（项目组工件目录 `kosmo/owner-answers/`） |
| OD-U118 | 2026-12-11 | `kosmo/0.2/F00/T03`（0.2 显示栈与框架补充 ADR）5 项设计选型与最终批准，问题工具 `q-08` Q1–Q5 与 `q-09` Q1 全选推荐项：`DEC-01` 启用既有 `Rgba8Premul` 为 0.2 规范 Alpha 格式（保留 `Argb8888Premul` 扫描输出转换，0.1 金样不变）；`DEC-02` 预生成入库纯 MIT `.px` 受信呈现位图与 `MANIFEST.toml` + `xtask` 重新生成与 SHA-256 核对（零 `build.rs`，`UD-55` 核对与 B21 零冲突）；`DEC-03` 单对象 `13 Clipboard` 对齐 `ADR-0089` `DEC-03` 整份封存 + `Dialog` 归 `AppView` v2（12 号起一次定号 `12 Popup`、`13 Clipboard`、`14 Output`、`15 FrameCredit`、`16 PresentationFeedback`、`17 Capture` 预留 `Bind` 返回 `Unsupported`）；`DEC-04` `Session` v2 单帧上限提至 `8_192 B`（v1 保持 `512 B`），剪贴板整份快照内联为有界帧段，`L6-02` `MAX_CLIPBOARD_BYTES` 同步定为 `4_096 B`；`DEC-05` L10 `ClientTransport` 保持“不改”（重连工厂闭包置于 trait 外），且 L6 同轮内 `RegionGen` 递增后丢弃该轮剩余缓冲键。级 0 独立复核通过，负责人于 `q-09` 最终批准 ADR-0090 改为 `accepted` 并在 CI 通过后合并、随即推进批 2 | [ADR-0090](../../docs/decisions/0090-kosmo-display-framework-02-supplement.md#负责人的回答)、[批 1 记录](../history/kosmo/2026-12-11-f00-t03-batch1.md)；回答文件 `owner-answers-kosmo-20261211T1723Z.json`、`owner-answers-kosmo-20261211T1754Z.json`（项目组工件目录 `kosmo/owner-answers/`） |
| OD-U119 | 2026-12-15 | `kosmo/0.2/F01/T01` 与 `kosmo/0.2/F01/T02` 开工审查 3 项决定（问题工具 1 次 3 题，2 题选推荐项、1 题选非推荐项）：A1（非推荐项）保留 `UNSUP-06`（`SurfaceRole::Overlay`）在 `F08/T00` D5 归零清单中，登 `UD-119` 并于 `F03/T02` 开工前经计划变更扩充 `F03/T02` D4（允许具外壳角色的会话经 `0x0101 ShellSurface` v2 接通 `DisplayBackend` 的 `Overlay`）；A2（推荐项）登 `UD-120` 记录 `ADR-0090:74` 与 `koine@074f3ac8:plans/kosmo-0.2.md:270`、`koine@074f3ac8:plans/kosmo-0.2.md:395` 的不一致，保留 `UNSUP-07`（`CapsChanged`）不支持测试（不凭空造 L6 以外的公开桩方法名）待 `F06/T01` 开工前计划变更承接归零（不新增 `F01/T01` 移交边）；A3（推荐项）`kosmo-scene` 中 `Layer::Background` 归外壳（`ViewKind::Shell` 允许 `Background`、`Shell`、`Overlay`，`ViewKind::Application` 仅 `Application`，`ViewKind::Popup` 仅 `Overlay`，`Layer::Trusted` 全拒），对齐 `s-display-server.md:499`（`wlr-layer-shell`）与 `ADR-0090:116`（`L8-08`），明确覆盖 `s-display-server.md:506` 旧句 | [F01/T01 开工记录](../history/kosmo/2026-12-15-f01-t01-start.md)、[F01/T02 开工记录](../history/kosmo/2026-12-15-f01-t02-start.md)；回答文件 `owner-answers-kosmo-20261215T2238Z.json`（SHA-256 `7ea45108683e7989a5bc3542e12a8d98b357f26c76f58229aec569b1bf96bc0e`，项目组工件目录 `kosmo/owner-answers/`） |
| OD-U120 | 2026-12-15 | `kosmo/0.2/F01/T01` D1 `C21` 验收读法选定推荐项（A1）：认可 L6 可观察面（0 新增 L6 trait 方法，承接 `OD-U119` A2），批 2 将 `Dialog` 拒 `Overlay` 父级扩展至祖先链，合成叠放顺序归 `F01/T02`（`SC-07`/`SC-08`/`SC-12`）与 `F03/T02` D4 验证，批 2 完成后补勾 `F01/T01` D1 | [F01/T01 关闭记录](../history/kosmo/2026-12-15-f01-t01-close.md)；回答文件 `owner-answers-kosmo-20261216T0346Z.json`（SHA-256 `7e97bd57428a590b20276da074d82fe702ad107bbbd281ff3e694e3fe3fd8059`，项目组工件目录 `kosmo/owner-answers/`） |
| OD-U121 | 2026-12-16 | `kosmo/0.2/F06/T00` `UD-126` 慢档 CI 份额两轮决定（`q-20`、`q-21` 均选推荐项）：`q-20` 批准使用第 3 预算 PR（`kosmo#100`，`3/≤3 PR`）作零删测/零删断言的测试目标收敛优化；批 3 合并后（`kosmo@0aa70e3b`）`main` 慢档 CI 以 a2（`43685ff0`）对照 `0e885f63` 合计 `+7.63<=+37 s`、各工作区步与合并 `test-hooks` 均达标，仅 `test-capture` 单步慢档 `4.37 s`（超 `+0.37 s`），另 `a1`/`PR` 合并 `test-hooks` `+4.62/+4.55 s`、`a1` `framework +0.59 s`，批 1–3 累计 `xtask ~+3.9 s`、`layout +1.03 s`、`framework +0.03 s`，对 `1651de9a` 跨档原始差 `+66.50 s`；`q-21` 接受该慢档残余，置 `UD-126` `RESOLVED`、关闭 `kosmo/0.2/F06/T00` 并解锁 `kosmo/0.2/F07/T00` | [F06/T00 关闭记录](../history/kosmo/2026-12-16-f06-t00-close.md)；回答文件 `owner-answers-kosmo-20261216T2110Z.json`（SHA-256 `ec8acd95e3548d87c96491ed07a3daba1b06172e5968333a9c13eddf04fb9590`）、`owner-answers-kosmo-20261216T2241Z.json`（SHA-256 `e95b3370d07183f80a2e6783c72c49d36357b8f38c12affcd87d411bf768ec41`，项目组工件目录 `kosmo/owner-answers/`） |
| OD-U122 | 2026-12-16 | 批准两项开工前事项（`q-22` Q1–Q2，均选推荐项）：Q1 批准 `UD-119` 计划变更（照 `OD-U119` A1 扩充 `kosmo/0.2/F03/T02` D4 允许具外壳角色会话经 `0x0101` `ShellSurface` v2 接通 `DisplayBackend` 的 `Overlay` 以换掉 `F01/T01` 的 `UNSUP-06`，0 PR 预算，带护栏 9 检查）并与 `F03/T02` 开工记录同 PR 合入；Q2 批准将 `UD-122`（`framework/client/tests/d2_headless_server.rs` `hc05` 托管 CI 偶发挂起超 300 s）随 `kosmo/0.2/F07/T00` 开工纳入排查（于 `F07/T00` 开工时转 `ABSORBED`，不超 3 PR 预算）。（同份回答文件另含与本计划/范围决定无关的题项，不录于此。） | [F03/T02 计划变更](../history/kosmo/2026-12-16-f03-t02-plan-change.md)、[F03/T02 开工记录](../history/kosmo/2026-12-16-f03-t02-start.md)；回答文件 `owner-answers-kosmo-20261217T0035Z.json`（SHA-256 `83057ba5dc9c0ec0b38535e08bb6a5b5bee87d4817acce6442897cc13d19d8ae`，项目组工件目录 `kosmo/owner-answers/`） |

## 发现登记

执行中发现、不在当前任务冻结清单内的问题登记在此（TS-08），当前任务不处理；归属任务开工时把相关条目纳入开工记录或拒绝。状态、来源、承接任务与“已处置”子表按 [文档元数据](../../docs/governance/metadata.md#计划与状态页的表) 写：处置过的行移到该子表，不删。编号跨版本接续 0.1（UD-01 起），0.2 自 UD-117 起；实例化时由 0.2 的任务承接的 0.1 的发现（UD-53、UD-55、UD-59、UD-99、UD-116）留在 [0.1 阶段状态](kosmo-0.1.md#发现登记)，由承接任务开工时纳入。

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
| UD-117 | 2026-12-09 | OPEN | kyto 0.1 线对 0.2 实例化征询的答复（[实例化记录](../history/kosmo/2026-12-09-0.2-instantiation.md#送审与告知)） | （中）kyto 横握产品屏的候选中，补充二的 Focus E70RA-FW1700-N（该部分的起草建议）与 Focus E70GA-I-MW800-CB 都是 1024 × 600 对 154.21 × 85.92 mm，像素宽高比约 1.052:1（`koine@3aa08044:docs/proposals/kyto-screen-landscape.md:887`、`koine@3aa08044:docs/proposals/kyto-screen-landscape.md:912`、`koine@3aa08044:docs/proposals/kyto-screen-landscape.md:1150`）；UD-66 只写了翻盖的两款，横握的选型 ADR（`kyto/0.1/E00/T00` D5）也可能选定非方形像素的屏 | 同 UD-66：目标全集产品屏的部分（S07、S10 的 0.5 横握部分）实例化时纳入或拒绝：端口是否给出物理尺寸或像素宽高比，渲染是否按轴补偿；横握的选型 ADR 若选定非方形像素的屏，交下一次 kosmo 计划变更提前定；kyto 线答应在选型 ADR 合入时告知 | — |
| UD-118 | 2026-12-11 | OPEN | `kosmo/0.2/F03/T00` 开工记录（[开工](../history/kosmo/2026-12-11-f03-t00-start.md)） | （中）`C01` 其余基础控件中 `Checkbox`（复选框）、`Switch`（开关）、`RadioGroup`（单选组）、`SplitView`（分隔视图）、`KeyHintBar`（键位提示条）以及 `ToggleButton` 子变体与 `List` 虚拟化/多选在 0.2 全部任务中均无用户可见调用者（见 [f03-t00-d1-controls.tsv](../data/kosmo-0.2/f03-t00-d1-controls.tsv)）；按分配规则第 4 条与计划页组织原则不在 0.2 建造 | 经计划变更移至目标全集 0.4/0.5 有首个用户可见调用者的版本（设置页 0.5 `H08`、变量绑定 0.5 `C04`、多区域分屏 0.4/0.5 `W12`/`H02`、产品键盘键位提示 0.4/0.5 `K08`、文件与长列表 0.5 `H13`/`C05`） | — |
| UD-120 | 2026-12-15 | OPEN | `kosmo/0.2/F01/T01` 开工审查与 `OD-U119`（[开工](../history/kosmo/2026-12-15-f01-t01-start.md)） | （高）`ADR-0090:74` 写明 `F06/T01` 落实 `CapsChanged`，但 `koine@074f3ac8:plans/kosmo-0.2.md:270` 标明 `F06/T01` 已收满 3 项跨里程碑移交且 `koine@074f3ac8:plans/kosmo-0.2.md:395` 未列 `F01/T01` 依赖或换掉不支持；负责人于 `OD-U119` A2 定保留 `UNSUP-07` 不支持测试待计划变更承接归零 | `kosmo/0.2/F06/T01` 开工前计划变更明确 `F06/T01` D1 换掉 `F01/T01` `UNSUP-07`（`F01/T01` 已为 `F06/T01` 传递前置，不新增 `F01/T01` 移交边） | — |
| UD-121 | 2026-12-15 | OPEN | `kosmo/0.2/F01/T00` 批 1 审查（[批 1](../history/kosmo/2026-12-15-f01-t00-batch1.md)） | （中）`kosmo-proto` 零分配解码（`DECODE_MAX_HEAP_ALLOC=0`，`RD-13` 停止条件）目前仅靠人工核对与 `Copy` 静态断言维持，缺少 `alloc` feature 门控或 `xtask --no-default-features` 机械回归检查 | 待后续工程基座/协议维护任务纳入（不属 `F01/T00` 批 1 范围，批 1 人工核对解码路径 0 堆分配） | — |
| UD-125 | 2026-12-16 | OPEN | krepi 0.1 会话对 koine#1299 `IF-23` 0.2 再登记的核对意见（[答复记录](../history/kosmo/2026-12-16-if23-krepi-reply.md)） | （中）三项须在 `krepi 0.2` 实例化前对齐的协议/需求漂移：(1) `MAX_FRAME_V2 = 8_192 B` 超出需求 56 的 512 B（`koine@8cb9220f:plans/krepi-target-scope.md:555`、`kosmo@4902094c:docs/requirements/display-and-devices.md:437`）；(2) 事件环保留槽 `R` 未给出普通会话与外壳会话各自最大帧数，影响需求 59 记账（`kosmo@4902094c:docs/architecture.md:2705-2714`、`kosmo@4902094c:docs/features/display/proto.md:389-395`）；(3) `kosmo@4902094c:docs/architecture.md` 5 处（`:2536`、`:2572`、`:2599-2600`、`:2731-2734`、`:4313`，对方列 4 处另补规则 1）仍写 `MAX_FRAME`（512） | 不晚于 `krepi 0.2` 实例化之前更新 `docs/requirements/display-and-devices.md`、`docs/architecture.md` 与 `plans/krepi-target-scope.md` 需求表，交专项计划变更或 `kosmo/0.2/F08/T00` 前置承接 | — |

### 已处置

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
| UD-123 | 2026-12-15 | RESOLVED | `kosmo/0.2/F01/T00` 批 2 审查（[关闭](../history/kosmo/2026-12-15-f01-t00-close.md)，`C [LOW-07]`） | （中）`kosmo@4902094c:display/proto-conformance/src/stub.rs:1258-1307` 中 `emit_frame_credit`（`:1268`）与 `emit_presentation_*`（`:1286,1307`）在调用 `enqueue_ordinary` 前即推进 `last_time` 或退役 one-shot `PresentationFeedback`；普通队列溢出丢弃 `Presented` 后对象已退役，客户端随后合法 `Destroy` 将得 `UnknownObject(68)` 并关闭会话，与 `ADR-0051` 决策 13 溢出期会话保持及 `harness.rs:233-257` 契约不齐 | 归 `kosmo/0.2/F04/T00` D2（S09“每次提交恰有一次呈现反馈”）并对照 `F05/T00` 溢出语义，由该任务开工时纳入或拒绝；已纳入 `kosmo/0.2/F04/T00` 开工记录（D2 `PF-06`/`RD-04`，[开工](../history/kosmo/2026-12-16-f04-t00-start.md)），由[关闭记录](../history/kosmo/2026-12-16-f04-t00-close.md)结案 | `kosmo/0.2/F04/T00` |
| UD-124 | 2026-12-15 | RESOLVED | `kosmo/0.2/F01/T01` 批 2 审查与关闭（[关闭](../history/kosmo/2026-12-15-f01-t01-close.md)，`B [LOW-08]`） | （中）`kosmo@1651de9a:framework/ui/src/round.rs:447-451` 中 `forget_surface` 删除 `layouts`/`drawn`/`pushed` 三项，但 `scripts_extended.rs` 仅断言无障碍推送，且 `layouts.remove`/`drawn.remove` 无断言无变异；`kosmo@1651de9a:framework/ui/src/shell.rs:347-350` 收到 `SurfaceClosed` 仅调 `forget_surface`，未像 `SurfaceLost` 经事件清焦点表 | `kosmo/0.2/F03/T01`；由[开工记录](../history/kosmo/2026-12-16-f03-t01-start.md)纳入（[读法](../data/kosmo-0.2/f03-t01-readings.tsv) RD-04），由[关闭记录](../history/kosmo/2026-12-16-f03-t01-close.md)结案 | `kosmo/0.2/F03/T01` |
| UD-126 | 2026-12-16 | RESOLVED | `kosmo/0.2/F06/T00` 批 1 批次记录（[批 1](../history/kosmo/2026-12-16-f06-t00-batch1.md)） | （中）批 1 托管 CI 实测中 xtask（PR +3.56 s / main +5.82 s，份额 <=+2 s）、framework（PR +2.89 s / main +9.18 s，份额 +0 s）及 main 遍 clippy（+7.26 s，份额 <=+4 s）与合计（+41.77 s，份额 <=+37 s）超出 RD-11 份额（含未改动工作区波动与 framework/text/tests/trusted_assets.rs 编译开销） | `kosmo/0.2/F06/T00`；批 2（kosmo#98）以 `required-features` 隔离 `trusted_assets.rs`、批 3（kosmo#100）零删测合并集成测试与收窄 `FEATURE_TEST_TARGETS`，经负责人 [OD-U121](#已决定) 接受慢档残余并由[关闭记录](../history/kosmo/2026-12-16-f06-t00-close.md)结案 | `kosmo/0.2/F06/T00` |
| UD-119 | 2026-12-15 | ABSORBED | `kosmo/0.2/F01/T01` 开工审查与 `OD-U119`（[开工](../history/kosmo/2026-12-15-f01-t01-start.md)） | （高）`ADR-0090:72` 与 `koine@074f3ac8:plans/kosmo-0.2.md:343`（`F03/T02` D4）仅要求 `F03/T02` 替换 `Popup` 与 `Dialog`，且 L8 协议无非特权应用 `Overlay` 对象，使 `UNSUP-06`（`SurfaceRole::Overlay`）在现行 `F03/T02` 判据中无承接；负责人于 `OD-U119` A1 定保留 `UNSUP-06` 在 `F08/T00` D5 归零清单内 | `kosmo/0.2/F03/T02` 开工前计划变更扩充 `F03/T02` D4，允许具外壳角色的会话经 `0x0101 ShellSurface` v2 接通 `DisplayBackend` 的 `Overlay`，以换掉 `F01/T01` 的 `UNSUP-06`；经 [OD-U122](#已决定) Q1 批准，由[计划变更](../history/kosmo/2026-12-16-f03-t02-plan-change.md)与[开工记录](../history/kosmo/2026-12-16-f03-t02-start.md)纳入 | `kosmo/0.2/F03/T02` |
| UD-122 | 2026-12-15 | ABSORBED | `kosmo/0.2/F01/T01` 批 1 主干 CI（[批 1](../history/kosmo/2026-12-15-f01-t01-batch1.md)，run 49692235135 attempt 1） | （中）跨进程测试 `framework/client/tests/d2_headless_server.rs` 的 `hc05_input_inject_focus_in_key_stamp_and_focus_out` 在 `kosmo@7dd06fb7` 主干 CI 首跑偶发挂起超 300 s（重跑 attempt 2 通过；kosmo#88 未改 `framework/client/` 与 `display/`，属范围外缺陷，类先例 0.1 `UD-113` `hc06`） | 经负责人 [OD-U122](#已决定)（`q-22` Q2，回答文件 `owner-answers-kosmo-20261217T0035Z.json`）批准，由 `kosmo/0.2/F07/T00` [开工记录](../history/kosmo/2026-12-16-f07-t00-start.md) 纳入批 1 根治与回归（[读法](../data/kosmo-0.2/f07-t00-rd.tsv) `RD-04`、[用例](../data/kosmo-0.2/f07-t00-cases.tsv) `D1-U122`） | `kosmo/0.2/F07/T00` |
