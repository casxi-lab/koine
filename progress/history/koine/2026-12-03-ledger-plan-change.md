---
kind: plan-change
date: 2026-12-03
tasks: [koine/0.3/G00, koine/0.3/A02, koine/0.3/A03, koine/0.3/A05, koine/0.3/C00, koine/0.3/C01, koine/0.3/G00/T00, koine/0.3/G00/T01, koine/0.3/G00/T02, koine/0.3/G00/T03, koine/0.3/G00/T05, koine/0.3/A00/T00, koine/0.3/A00/T02, koine/0.3/A01/T01, koine/0.3/A01/T02, koine/0.3/A02/T00, koine/0.3/A02/T01, koine/0.3/A03/T00, koine/0.3/A03/T01, koine/0.3/A04/T00, koine/0.3/A05/T00, koine/0.3/A05/T01, koine/0.3/A05/T02, koine/0.3/C00/T00, koine/0.3/C00/T01, koine/0.3/C00/T02, koine/0.3/C00/T03, koine/0.3/C00/T04, koine/0.3/C01/T00, koine/0.3/C01/T01, koine/0.3/C01/T02, koine/0.3/C01/T03, koine/0.3/C01/T04]
adrs: [ADR-0076]
findings: [DD-184]
---

# 计划变更记录：台账与任务看板（ADR-0076），0.3 重划为 10 个里程碑、32 个任务

- 日期/时区：2026-12-03（America/Los_Angeles）；负责人的回答作于 UTC 2026-12-03T11:56Z 至 21:14Z（OD-D173–OD-D180）。
- 性质：负责人批准的范围扩张与计划变更（koine 交付计划的护栏 1，TS-06）。[ADR-0076](../../../docs/decisions/0076-koine-ledger-task-board.md) 与随附的改写在同一个 PR 中提交（OD-D175 第 1 题），按 TS-03 不计入任何任务预算；不开工任何任务，不授予任何 PASS。改写的任务都未开工、判据都未冻结，所以不写 `criteria_reopened`。本记录就是这次变更的对照（[编号与文件](../../../plans/koine.md#编号与文件)）。
- 依据：ADR-0076 的“依据”一条（OD-D173–OD-D180 的题面、所选与另几项；设计小组两轮的材料与第二版示意图，在项目组工件目录 `doc-governance-2026-11-17/koine-04-console/`，不入库）；OD-D173–OD-D180 登进 [0.3 阶段状态](../../projects/koine-0.3.md#已决定) 的“已决定”。
- 基线：koine main@`158e0551`。

## 依据的文件

负责人的回答文件、回答时刻文件与设计材料的 SHA-256 写在附表 [`ledger-plan-change-basis.tsv`](../../data/koine-0.3/ledger-plan-change-basis.tsv)（36 行，SHA-256 `8e8ae9f2a5dcc4f54d1547c1d9ffec498990d3f9b45d77ee3f6cfd43b131791f`，见 [数据目录](../../data/koine-0.3/README.md)），路径以 `art:` 开头，指上面的工件目录。

## 经过

第一轮设计（git 为准）之后负责人改选拆开数据源（OD-D173–OD-D177）；第二轮设计的三题与第二版示意图之后答 OD-D178、OD-D179；写作者在 main@`158e0551` 上写 ADR-0076 与以下改写，草稿之后负责人答第二批题与 DD-184 的安排（OD-D180，四题都选推荐项）。

## 变更

| 位置 | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| [目标全集](../../../plans/koine-target-scope.md) | 55 个代码；0.3 为 S01–S12、K05；0.4 为控制台 L04–L10，约 7–9 个任务 | 62 个代码：S02、S04 拆开，S01、S08、S09、S11、S12 改写，加 S13、S14 与 L11–L15；0.3 为数据层与台账，退出门加台账与切换；0.4 为任务看板，四期、约 16 个任务，退出门加秒级阈值 | 决策 15–23 |
| [koine 交付计划](../../../plans/koine.md) | 用语、项目边界、仓库与工具、版本表、线数、合并、审查、生成物不写回、跨项目关系 | 台账的用语、代码与部署的例外；导出分支；0.3、0.4 两行；三条线；切换 PR 与公钥文件经负责人批准；`ledger` 分支的例外 | 决策 8、14、24、25、27 |
| [读法表](../../../docs/governance/task-scoping.md#读法表) koine 一列 TS-17、TS-18 两格 | 两条线，合计 IN PROGRESS ≤3 | 0.3 期间三条线（数据线 A1、台账线 A2、G/C 线），合计 ≤4，“下一步”合计仍 ≤5 | OD-D178 第 3 题；决策 24 |
| [0.3 阶段计划](../../../plans/koine-0.3.md) | 8 个里程碑、23 个任务；门 15 项；仓库根 32 批、`atlas/` 的 PR 36 个 | 10 个里程碑、32 个任务；门 17 项；仓库根 42 批（止损 63）、`atlas/` 的 PR 45 个（止损 67）；共用判据加 CU；推进队列三条线；台账专有的止损 | 决策 11–14、23、24 |
| [0.3 阶段状态](../../projects/koine-0.3.md) | 8 行里程碑、23 行任务；“下一步”两项；已决定到 OD-D172 | 10 行、32 行，链接本记录；“下一步”为 G00/T00 与 A04/T00；OD-D173–OD-D180；DD-183 改归，DD-184 登记 | 决策 24、26 |
| [0.2 阶段状态](../../projects/koine-0.2.md#发现登记) DD-167 | 承接 G00/T02、A02/T01 | 改归 G00/T05、A03/T01 | 决策 26 |
| ADR-0042、ADR-0054、ADR-0066、ADR-0072、ADR-0074 页首 | 后续变更 | 加 ADR-0076 的注记 | ADR-0076 关系一条 |

## 旧新对照

不改号、不取消、不拆分。新增里程碑 `koine/0.3/A05`、`koine/0.3/C01` 与 9 个任务；`koine/0.3/G00` 改名为“规格、字段与台账（决策）”，`koine/0.3/A02`、`koine/0.3/A03`、`koine/0.3/C00` 的成果改写。32 个任务的去留（新增 9、改写 13、小改 5、不变 5）逐行写在附表 [`ledger-plan-change-tasks.tsv`](../../data/koine-0.3/ledger-plan-change-tasks.tsv)（32 行，SHA-256 `a30c30e8a747b462458611bb650ba32bd2f6efbeff082834d2ce1ca442309617`）。尚未完成的责任的去向：状态页一侧的结构列（S02）与发现的数据文件（S04）并入 S13，由 `koine/0.3/G00/T05`、`koine/0.3/G00/T03` 定规则、`koine/0.3/A05/T00`–`koine/0.3/A05/T02` 与 `koine/0.3/A03/T01` 实施、`koine/0.3/C01/T00`–`koine/0.3/C01/T04` 执行；原拟的 `replay` 与写受检镜像的 `status` 取消（ADR-0076 决策 23）。

## 发现处置表的改承接

实例化处置表中纳入 0.3 任务的 28 行与 0.3 的 DD-183 写在附表 [`ledger-findings-reassign.tsv`](../../data/koine-0.3/ledger-findings-reassign.tsv)（29 行，SHA-256 `aaa7c85acb91c24b520054ba86e1bf2c4b5e25c9987a5c2b68a07a1e5bc82430`）：改承接 2 行（0.2 的 DD-167、0.3 的 DD-183 改为 G00/T05、A03/T01，照 [改归 (i)](../../../docs/governance/metadata.md#计划与状态页的表) 在两页改），判据改指 2 行（DD-121、DD-151），其余不变；阶段门第 14 项的 16 行中改指的是 DD-151、DD-167。

本次另登记 DD-184（中）：三条线时抽取器只算得出一个 A 主线的活动位；负责人定交预留行 `koine/0.3/A04/T00` 先做（OD-D180 第 4 题），它因此优先取得数据线的活动位。

## 派生之处

新增任务行之后由任务数、依赖或预算算出的各处，照 [跟踪约定](../../../docs/governance/tracking.md#编号与变更) 的八类逐处写在附表 [`ledger-plan-change-derived.tsv`](../../data/koine-0.3/ledger-plan-change-derived.tsv)（43 行，SHA-256 `5b66dcfdf7c52a2ad2165884b136fd2f68915dbeef4a95494e7f618bb9fc4896`）。护栏 9（工件目录中的脚本 `write/writer/edit/build_plan03.py`）：32 个任务、94 条边，没有环；链深最大 5（只有 A02/T01）；移交最多 3（A03/T01）；传递下游最大 G00/T00 26；链深同设计小组的读数，第六、七轮核对加的 12 条边（C01 五个任务依赖第二、三组移植，A03/T00 依赖证据闸门，第三组依赖台账的规则）不改链深。

## 与设计稿不同之处

- 写入的试用（门第 2 项）分在两处：台账操作在 `koine/0.3/A03/T01`，记录与宣称在 `koine/0.3/A03/T00`（记录的命令在后者）。
- “拆分的代码”表不加 S02、S04、S12：该表是跨版本的代码，去向写在各码的内容格。
- “下一步”为 G00/T00 与预留行 A04/T00（DD-184，OD-D180 第 4 题），不是 G00/T00 与 A00/T00。
- 0.4 第 3 期不列“L09 的固定阈值准入”，ADR-0072 决策 21 不改：这是 OD-D174 第 4 题负责人没有选的推荐项的形状，负责人选的是“维持 ADR-0072 的选择”（闭环取代固定阈值，固定阈值只是信号不够时的退路；审查意见 R10）。

## 第二批题

OD-D180 第 1–3 题都选推荐项（代理数写成规则；租约由 G00/T05 按读数定；低级发现进台账、过渡期不补导入），写进 ADR-0076 决策 30–32、G00/T05 D2 与 D3、G00/T03 D3 与目标全集 0.4 一节。

## 核对

最后一次全套检查在 `bc77f9a9`（`71726fb1` 合并 main@`5efca297`）上（日志在工件目录 `…/koine-04-console/write/coordinator/checks/c3/`；本记录所在的提交另跑一次，日志在 `…/write/writer/checks/r10/`）：check-docs PASS，warning 14 条都是 TS-19，其中 13 条是 main 上已有的，另一条是本记录自己（超过 8 KiB）；`git diff --check` 无输出；`scripts/` 的 458 个测试通过；`ci-extract` 未登记与过期为 0，`ci-compare` 19 项一致；`--worktree` 数据包 error 0、warning 0、info 384、`active-slot-mismatch` 0，活动位为 `koine/0.3/G00/T00`、`koine/0.3/A04/T00`；32 个任务的切片都成功。

## 告知与审查

- **审查（OD-D175 第 1 题）。** 1 名未参与编写的代理对准 `8b3bf457` 审查，结论“改正之后通过”，改正提交 `e7f70b78`（R1–R9：影子期的记录数与“差异为 0”、p95 ≤10 秒的范围补台账事件、0.4 任务数的出处、第 3 期去掉“跨线回执”、附表的 SHA-256、三处标签与两处事实）；1 名未参与编写与审查的代理在 `e7f70b78` 上核对，结论“通过”。报告在工件目录 `…/koine-04-console/write/reviewer/report.md`（SHA-256 `9a522bbc4ef19efaff947aef118f941e09ca103d7ef1afb57038763ae2c155d5`）与 `…/write/verifier/report.md`（SHA-256 `d2be8fc8e47e9ca684dee612cfc6af57f455e5cc70d8a1986bebbb9c4efcd239`）。
- **交协调会话的意见（R10–R16）与核对的两条。** 采纳 R10（见“与设计稿不同之处”最后一条）、R11（决策 20 的标签写明“另唤醒对账器”为读法）、R12（`projects` 改为五个项目，决策 7、11–14 约束各项目）、R14（目标全集 0.4 的前提加台账专有止损第 5 条的情形）、R16（OD-D176 一行与决策 16 的标签改语序）与核对的两条（OD-D177 引文去掉“另”字；“核对”一节改指处置之后的提交 `6db3bbf1`）；不改 R13（决策 24 已在修订 ADR-0074 的关系之下，抽取器只出 info）。（低）R15：[跟踪约定](../../../docs/governance/tracking.md#一次工作的记录流程) 交接说明一条“一次交出 koine 两条线时两个短写以 `+` 相连”在三条线时不全，由 `koine/0.3/G00/T05` 改规则页时一并改（ADR-0076 决策 28）。
- **处置之后的核对。** 1 名未参与编写与审查的代理在 `6db3bbf1` 上核对处置，结论“不通过”：决策 20 的标签一句与决策 1、20 的正文矛盾，本记录两处（R10 的指向、核对的第二条未处置），决策 21 一处引文不是设计稿原文；照它的最小改法改于 `79571487`（报告 `…/write/verifier2/report.md`，SHA-256 `49f9ba4ed1295c4750585181378af682c4ac513e8084b3ce79d95f073e32bff0`）；又 1 名核对在 `79571487` 上核对，结论“通过”，另提两处很低的措辞，改于本记录写告知的提交（报告 `…/write/verifier3/report.md`，SHA-256 `33a156b311402a879ab6c53a5712b26e3c7484beb6e0f4273f9a9420280b5b13`）。

其后各轮核对都对准下表的提交，照最小改法与协调会话定的改法改于其后的提交。结构上的改动：第六轮 C01/T00–T04 加依赖 `koine/0.3/A01/T01`、A03/T00 加依赖 `koine/0.3/A05/T01`；第七轮 C01/T00–T04 加依赖 `koine/0.3/A01/T02`、A01/T02 加依赖 `koine/0.3/G00/T05`，决策 10 加现行检查对已切换项目的一条原则，窗口内的回退改为新建再次切换的任务行，新分配的号与引用已分配的号分开；推进队列两次把移植移到 `koine/0.3/C01/T00` 之前（各线内的次序不变），护栏 9 各重算一次。

| 轮 | 提交 | 核对与结论 | 报告（工件目录 `…/write/`）与 SHA-256 |
| --- | --- | --- | --- |
| 第四轮 | `72aa857a` | 1 名，不通过，13 条 | `verifier4/report.md` `18cef9c4568b16b6bb1ef416f6f5e53d5bd0bc132909cd0bb36b1131e2580c5b` |
| 第五轮 | `bc1fd0fc` | 1 名，不通过，9 条 | `verifier5/report.md` `3eb4521b1d510cc20e7a2b22ca17838bfdc7882fa090aabc1f8903cf9ffb700c` |
| 第六轮 | `f5669d9e` | 2 名，都不通过：A 3 条，B 13 条 | `verifier6-A/report.md` `ba9bee55fd92d5150909ffb092d8491297dcb251b743cbd78cdd2b6431661f57`；`verifier6-B/report.md` `5ab43ae2b7f41f0017f9cb1a68e2c5130f85e3ebea4324bbee8d2b58702279d4` |
| 第七轮 | `bc77f9a9` | 2 名，都不通过：A 高 1、中 1、低 5，B 中 2、低 7 | `verifier7-A/report.md` `9956470981b23c8db327cbc4f4995b3f6a1c268b8d0cb08adf0d73afab521f3b`；`verifier7-B/report.md` `28b8dbc185072d54321c7e21ded591fdd217e5c923ccedf195d88c73068fa197` |

- **告知。** koine#850 开出之后，2026-12-03T21:47Z 告知 Krepi 0.1、Kalyx 0.2、Kyto 0.1（本机会话）与 Kosmo 0.1（远程会话）并征询方向（`art:design2/adrs.md` 第 7 节“ADR-0076 送审前”一行：指向页与写入工具、编号与租约、切换的窗口、对在写记录的影响），文本在工件目录 `…/write/notices/consult-850.md`（SHA-256 `20d79820efe9adc0310a48ba193446c5cec765c923a1d3c144739ac8ddb82183`）。四线在 21:5xZ 前后回复，对方向都无异议；原文在工件目录 `…/write/notices/replies-850/`（kyto.md `d7551cedab94c3687bb90a1bbed391c849cc598ff4ffec7258e1948bc1c64abf`、krepi.md `f86899cfbfdef3ac9e622bf0efa3a0e349ed2b66252bba249a3e1c02d6b623a2`、kalyx.md `cbaa2207434c1b88724331785ad464f59b521c25b2382ec5bf7809df88bf09e0`、kosmo.md `cea799b2cd269399bc55135e5e095d750c0e10a26e0261ee9e8b0189fdd593a1`），逐点的处置写在附表 [`ledger-consult-850.tsv`](../../data/koine-0.3/ledger-consult-850.tsv)（60 行，SHA-256 `dce942a8f7024f3226bb1a412b2c0ab9a0ee82df5fc97e3b1693a7179a32215d`：本 PR 改 4 行、已符 31 行、承接 24 行、承接（0.4）1 行）；本 PR 据此改的决策与判据见附表的 `criterion` 列，各轮核对另改的见本节前面各条与上表；不改编号与预算，依赖与推进队列的改动见上表之前的一段。合并前的告知在合并前补写于此，向 kosmo 写明代理数一行（kosmo 4 第 3 点前半之二）与负责人的回答不同，向 krepi 写明影响它几点的改动（`koine/0.3/A03/T01` D1、D3）。经负责人批准后合并。
