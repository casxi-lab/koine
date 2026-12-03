---
kind: plan-change
date: 2026-12-03
tasks: [koine/0.3/G00, koine/0.3/A02, koine/0.3/A03, koine/0.3/A05, koine/0.3/C00, koine/0.3/C01, koine/0.3/G00/T00, koine/0.3/G00/T01, koine/0.3/G00/T02, koine/0.3/G00/T03, koine/0.3/G00/T05, koine/0.3/A00/T00, koine/0.3/A00/T02, koine/0.3/A02/T00, koine/0.3/A02/T01, koine/0.3/A03/T00, koine/0.3/A03/T01, koine/0.3/A04/T00, koine/0.3/A05/T00, koine/0.3/A05/T01, koine/0.3/A05/T02, koine/0.3/C00/T00, koine/0.3/C00/T01, koine/0.3/C00/T02, koine/0.3/C00/T03, koine/0.3/C00/T04, koine/0.3/C01/T00, koine/0.3/C01/T01, koine/0.3/C01/T02, koine/0.3/C01/T03, koine/0.3/C01/T04]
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

不改号、不取消、不拆分。新增里程碑 `koine/0.3/A05`、`koine/0.3/C01` 与 9 个任务；`koine/0.3/G00` 改名为“规格、字段与台账（决策）”，`koine/0.3/A02`、`koine/0.3/A03`、`koine/0.3/C00` 的成果改写。32 个任务的去留（新增 9、改写 13、小改 3、不变 7）逐行写在附表 [`ledger-plan-change-tasks.tsv`](../../data/koine-0.3/ledger-plan-change-tasks.tsv)（32 行，SHA-256 `a65db4a8f0a27f1155af9029a40b84e1770f4322c48ca242f77b7e00dc7b1961`）。尚未完成的责任的去向：状态页一侧的结构列（S02）与发现的数据文件（S04）并入 S13，由 `koine/0.3/G00/T05`、`koine/0.3/G00/T03` 定规则、`koine/0.3/A05/T00`–`koine/0.3/A05/T02` 与 `koine/0.3/A03/T01` 实施、`koine/0.3/C01/T00`–`koine/0.3/C01/T04` 执行；原拟的 `replay` 与写受检镜像的 `status` 取消（ADR-0076 决策 23）。

## 发现处置表的改承接

实例化处置表中纳入 0.3 任务的 28 行与 0.3 的 DD-183 写在附表 [`ledger-findings-reassign.tsv`](../../data/koine-0.3/ledger-findings-reassign.tsv)（29 行，SHA-256 `aaa7c85acb91c24b520054ba86e1bf2c4b5e25c9987a5c2b68a07a1e5bc82430`）：改承接 2 行（0.2 的 DD-167、0.3 的 DD-183 改为 G00/T05、A03/T01，照 [改归 (i)](../../../docs/governance/metadata.md#计划与状态页的表) 在两页改），判据改指 2 行（DD-121、DD-151），其余不变；阶段门第 14 项的 16 行中改指的是 DD-151、DD-167。

本次另登记 DD-184（中）：三条线时抽取器只算得出一个 A 主线的活动位；负责人定交预留行 `koine/0.3/A04/T00` 先做（OD-D180 第 4 题），它因此优先取得数据线的活动位。

## 派生之处

新增任务行之后由任务数、依赖或预算算出的各处，照 [跟踪约定](../../../docs/governance/tracking.md#编号与变更) 的八类逐处写在附表 [`ledger-plan-change-derived.tsv`](../../data/koine-0.3/ledger-plan-change-derived.tsv)（43 行，SHA-256 `bb248f12a0e53a5f362fab3bcb3379f7f1d05b772d00aa1b88277e1b288aadf9`）。护栏 9（工件目录中的脚本 `write/writer/edit/build_plan03.py`）：32 个任务、82 条边，没有环；链深最大 5（只有 A02/T01）；移交最多 3（A03/T01）；传递下游最大 G00/T00 26；同设计小组的读数。

## 与设计稿不同之处

- 写入的试用（门第 2 项）分在两处：台账操作在 `koine/0.3/A03/T01`，记录与宣称在 `koine/0.3/A03/T00`（记录的命令在后者）。
- “拆分的代码”表不加 S02、S04、S12：该表是跨版本的代码，去向写在各码的内容格。
- “下一步”为 G00/T00 与预留行 A04/T00（DD-184，OD-D180 第 4 题），不是 G00/T00 与 A00/T00。

## 第二批题

OD-D180 第 1–3 题都选推荐项（代理数写成规则；租约由 G00/T05 按读数定；低级发现进台账、过渡期不补导入），写进 ADR-0076 决策 30–32、G00/T05 D2 与 D3、G00/T03 D3 与目标全集 0.4 一节。

## 核对

在合并 main@`dc5b4f12` 之后的 `4aa14b9e` 上（日志在工件目录 `…/write/writer/checks/r4/`）：check-docs PASS（warning 都是 main 上已有的）；`git diff --check` 无输出；`scripts/` 的 458 个测试通过；`ci-extract` 未登记与过期为 0，`ci-compare` 19 项一致；`--worktree` 数据包 error 0、warning 0、`active-slot-mismatch` 0，诊断计数同 main@`dc5b4f12`，活动位为 `koine/0.3/G00/T00`、`koine/0.3/A04/T00`；25 个任务的切片都成功。

## 告知与审查

待写：开 PR 时告知四线并征询方向，合并前再告知；1 名代理审查，改正时加 1 名核对（OD-D175）；经负责人批准后合并。
