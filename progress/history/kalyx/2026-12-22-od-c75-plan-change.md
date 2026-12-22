---
kind: plan-change
date: 2026-12-22
tasks: [kalyx/0.3/V05/T05, kalyx/0.3/V05/T02, kalyx/0.3/V05/T03, kalyx/0.3/V05/T04, kalyx/0.3/V04/T00, kalyx/0.3/V04/T01, kalyx/0.3/V04/T02, kalyx/0.3/V04/T03, kalyx/0.3/V04/T04, kalyx/0.3/V06/T00, kalyx/0.3/F03/T03, kalyx/0.3/F04/T01, kalyx/0.3/F04/T02, kalyx/0.3/F05/T04]
baseline: [koine@af93e6b29, kalyx@17798129f, casxi-cas@f2d2fba]
artifacts: [progress/data/kalyx-0.3/f04-t01-spec-gaps.tsv, progress/data/kalyx-0.3/od-c75-plan-change.tsv]
artifact_rows: {progress/data/kalyx-0.3/f04-t01-spec-gaps.tsv: 17, progress/data/kalyx-0.3/od-c75-plan-change.tsv: 85}
artifact_sha256: {progress/data/kalyx-0.3/f04-t01-spec-gaps.tsv: "d37962c8c0c0df9f0d65e804e1424633d1c3ff8f5c4f96eb7d84c8669d2dd117", progress/data/kalyx-0.3/od-c75-plan-change.tsv: "11d33c7e748a71d3f3f2c1f453554b09a1705552d861d49656bcef8a406b66e4"}
findings: ["CD-99"]
resolves: [OD-C75, OD-C76]
---

# 计划变更记录：kalyx 0.3 新增 V05/T05，改两份规格的估计、三条依赖与 Repeat（OD-C75、OD-C76）

- 日期/时区：2026-12-22（America/Los_Angeles）。
- 性质：负责人批准的计划变更（TS-06），按 TS-03 不计入任务预算。
- 依据（回答文件在 `artifacts/kalyx/0.3-line/`，不入库；六题都选推荐项）：
  - OD-C75：`owner-answers-kalyx-20261222T1538Z.json`，SHA-256 `cf4512eb1fa80606ffc84bb11a2ff86c2fb770bbb8b6fc9f6e01a3921e620a99`。
  - OD-C76：`owner-answers-kalyx-20261222T1539Z.json`，SHA-256 `7140f303538921a7fbf843a8332199bccf68434ba2bd26eee2dbee8ca886f315`。
- 基线：见 YAML 头的 `baseline`；各数与行号都在这三个提交上取。
- 逐处清单：[附表](../../data/kalyx-0.3/od-c75-plan-change.tsv)，85 行。

## 变更

| 位置（[0.3 阶段计划](../../../plans/kalyx-0.3.md)） | 改动 | 批准 |
| --- | --- | --- |
| `kalyx/0.3/V05/T05`（新行，推进队列第 31 位） | 第一份编码规格的改正。依赖 `kalyx/0.3/V05/T02`、`kalyx/0.3/F03/T00`；M，≤4 PR，完整门 ≤2 | OD-C75 A1 |
| `kalyx/0.3/V05/T03` 的依赖 | 加 `kalyx/0.3/V05/T05` | OD-C75 A1 |
| 前提表 | 加一行：`kalyx/0.3/F04/T01` 的 D1、D2、D5、D6 等 `kalyx/0.3/V05/T05`；批 1（勾 D3、D4）不等 | OD-C75 A1 |
| `kalyx/0.3/V04/T01` D2 | 1,800 / 2,700 行改为 2,200 / 4,800 | OD-C75 A2 |
| `kalyx/0.3/V04/T02`–T04 的依赖 | T02 加 T01，它的 D2、D6 随之补 T01；T03、T04 加 T02 | OD-C75 A3 |
| `kalyx/0.3/V05/T03` D2 | 1,000 / 900 行改为 2,100 / 3,300 | OD-C75 A4 |
| `kalyx/0.3/V05/T03`、`kalyx/0.3/F03/T03`、`kalyx/0.3/F04/T02`、`kalyx/0.3/F05/T04`；[ADR-0102](../../../docs/decisions/0102-kalyx-0.3-value-model-and-encoding.md) 加注记 | 支持 `Repeat`：迭代阶段加标签 `0x07`，由 5 种变为 6 种 | OD-C76 A1 |
| `kalyx/0.3/V05/T04` D2、D3 | 存储值与带上下文入口的陈述覆盖全部值种类；估计开工时重估 | OD-C76 A2 |

派生的数：任务 62 改为 63；计划写的 PR 209、完整门 50、1.5 倍线 313.5 改为 214、54、321；原第 31–62 位各加 1。

预算的口径：[2026-12-20 的计划变更](2026-12-20-v02-t02-plan-change.md) 让预算表维持实例化基线，`kalyx/0.3/V01/T00` 加的 1 个 PR 与 2 次完整门（OD-C65 A1）只列合计 210 与 52、不改表。表中加了新行就不再是那份基线，所以自本次起改为现数，在 210 与 52 上加新行的 4 与 2。

## 说明

- **为什么另设一行。** `kalyx/0.3/V05/T02` 已关闭，它的结论仍是对当时陈述的结论，判据不重开，该行只在 D2 加注。新行是同一版第一份的改正，不算“每个组件每版至多一个规格新版本”中的第二个版本。
- **载荷的计费作参数（设计定）。** 第一份有 28 种带不透明载荷（`StructuredKind` 26 种、`query`、`relation`），现行代码按树规模或各字段之和计费，从载荷长度算不出来。陈述因此以载荷的计费函数作参数，契约的表给出逐种公式；不把载荷建成结构。
- **新行的估计（设计定）**：陈述约 1,400 行、证明约 2,700 行，按改动量计。
  - `kalyx@17798129f` 上第一份实有陈述侧 3,014 行、证明侧 5,614 行，比为 1.86。
  - 照名称找出入表触及的声明与测试（脚本 `artifacts/kalyx/0.3-od-c75/scripts/touched.py`）：陈述侧 65 段共 1,062 行，证明侧 58 段共 2,052 行；其余只因加参数而要改的，66 行与 43 行。命中的整段计，偏高；不写这些名称的不算，偏低。
  - 新写的参数、前提、字段、公式与每项 ≥1 条测试约 300 行（判断），证明照 1.86 折约 560 行。合计取整。
- **没有公式的种类（设计定）。** 现行代码有 14 种值还没有存储公式，名单在 D3，出处是 `artifacts/kalyx/0.3-f04-t01/survey.md`“现有入口”一节。编码器等规格，规格又要写它们的计费，所以由新行写定。
- **V04/T01 的分项删去。** 原分项只有区间与双双精度，没有列邻值、步进与定向舍入，而后者折算约 2,400–2,800 行证明。
- **V04/T02 的依赖更正 OD-C66 的前提。** binary64-eft 有 2 个变异要靠 `kalyx/0.3/V04/T01` 的邻值陈述拒绝；`kalyx/0.3/V04/T03`、`kalyx/0.3/V04/T04` 用到 `kalyx/0.3/V04/T02` 证明的 `TwoSumExact`。`kalyx/0.3/V04/T00` D1 中“零依赖”一句随之加注。
- **契约由谁改（设计定）。** 编码契约的阶段表由 `kalyx/0.3/V05/T03` 的陈述 PR 改，值模型契约的 COL-R13 由 `kalyx/0.3/F03/T03` 改。
- **活动位。** `kalyx/0.3/V05/T03` 的依赖未关闭，让出活动位；`kalyx/0.3/V05/T05` 按位次进入。

## 发现

- （高）CD-99：值编码规格第一份与实现有 17 处出入，见 [出入表](../../data/kalyx-0.3/f04-t01-spec-gaps.tsv)。负责人作答时报的是开工清点的 13 处；审查补 G14–G16（`assumption-scope`、`query` 的真值与证据、素域模数的宽度），G17（深度限额）来自开工清点的表外一项。补的几处不改变所选的方案。契约与已合并的测试都与代码一致，错在规格。它阻断 `kalyx/0.3/F04/T01` 的 D2、D5，承接 `kalyx/0.3/V05/T05`。

## 旧新对照

新增编号 `kalyx/0.3/V05/T05`；没有拆分、取消或改号，没有重开已勾选的判据。

## 核对

- 脚本 `artifacts/kalyx/0.3-od-c75/scripts/check_plan.py`，输出 `draft-checks.txt`：任务行与各表的合计相符；队列第 1–63 位连续，每个任务恰好一次，依赖都排在前面；无环，链深 11；依赖图的 55 个箭头与任务行一致；移交不超过 3 项。
- 审查一轮（`review-r1.md`，SHA-256 `e7c0290d505db42258fe7b57c577da5a1a52b4d994ef4ff5b316a6927ebb778b`）：major 3、minor 5，都已改正。
