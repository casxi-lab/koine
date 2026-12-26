---
kind: plan-change
date: 2026-12-26
tasks: [kalyx/0.3/F08/T00, kalyx/0.3/F08/T01, kalyx/0.3/F08/T02, kalyx/0.3/F08/T03, kalyx/0.3/V01/T03, kalyx/0.3/V00/T04, kalyx/0.3/F05/T01, kalyx/0.3/F07/T01, kalyx/0.3/F07/T02, kalyx/0.3/V06/T00, kalyx/0.3/F08, kalyx/0.3/V00, kalyx/0.3/V01]
baseline: [koine@de202a09d, kalyx@183bc02b9, krepi@17bbf6a6]
reviews: [{round: 1, role: review, draft_sha256: a61541f5bb4133418baa78cce603cb731ef9d6a12e2833d6249380794d7fdd5f, verdict: changes, sha256: d50d6193533efbec074bbb46ab4cd7ed95bbd1605646d105ba344a9b7a8a825d}, {round: 1, role: verify, draft_sha256: c76a62299dbe59e5e2bf366e413e38ea35060858f19762b699eb048dc47a5552, verdict: changes, sha256: "54a6f128f18aef9e5baf2b70552b4d634ee3437920251440f3347b732744dfe1"}, {round: 1, role: verify, draft_sha256: f7bd99bb808adf855451e7a5077391d27d90261bc53d32200d5e99d4bac3e5fe, verdict: pass, sha256: "063b9b3b8fe594586f8b5ac34dc1c4c7aa63d453fb44eb250f083cb4829b50fe"}]
artifacts: [progress/data/kalyx-0.3/od-c143-plan-change.tsv, progress/data/kalyx-0.3/f05-t01-rules.tsv, progress/data/kalyx-0.3/f05-t01-forms.tsv, progress/data/kalyx-0.3/f05-t01-cases.tsv]
artifact_rows: {progress/data/kalyx-0.3/od-c143-plan-change.tsv: 125, progress/data/kalyx-0.3/f05-t01-rules.tsv: 39, progress/data/kalyx-0.3/f05-t01-forms.tsv: 79, progress/data/kalyx-0.3/f05-t01-cases.tsv: 149}
artifact_sha256: {progress/data/kalyx-0.3/od-c143-plan-change.tsv: e1723fb75cd3f1394c9bd33b297f50719d037479c1d53e30c0466b3184f48cc8, progress/data/kalyx-0.3/f05-t01-rules.tsv: cab706baa281546ef72acc4d87a9b3cfe5592684c625bd04ac1ed6e4ed82ee1c, progress/data/kalyx-0.3/f05-t01-forms.tsv: "36323384e14551ba7cacbfd7d954000c3ab29533db6981af60fc289814e5112d", progress/data/kalyx-0.3/f05-t01-cases.tsv: "05dc52374c9bb12b6d28bd22d765ab8dff67c74b8cd0302d9ccd226c18aad78a"}
resolves: [OD-C140, OD-C141, OD-C142, OD-C143, OD-C144, OD-C145, OD-C146, OD-C147]
---

# 计划变更记录：kalyx 0.3 加六个任务：错值的改正（里程碑 F08 与 V01/T03）与形式化工具再同步（V00/T04）（OD-C140 至 OD-C147）

- 日期/时区：2026-12-26（America/Los_Angeles）。
- 性质：负责人批准的计划变更（TS-06），按 TS-03 不计入任务预算。
- 依据：三份回答文件，在 `artifacts/kalyx/0.3-line/`（不入库）。
  - `owner-answers-kalyx-20261225T2331Z.json`，SHA-256 `167c019f1bfb99c43b96012ea15f88d397426541787a64c675daf87a3faf5280`：OD-C140 `kalyx#265` 再查出本批带来的错值就把“名字写进形式”拿出；OD-C141 错值“0.3 全部修完”；OD-C142 工具“完整再同步一次”。后两题没有取推荐项。
  - `owner-answers-kalyx-20261226T0907Z.json`，`693bd83f503bd373d2b8237209d55d969ce3ce16e4915f17d15740f647bc0f6e`：OD-C143 加 6 个任务、18 个 PR、6 次完整门，审过就合（改已证陈述、送会签、合并 kalyx 的 PR 仍逐个问）；OD-C144 答不出的答案 0.3 不收回；OD-C145 `approx` 的 `defined(0*log(x))` 照契约为真；OD-C146 本变更合入后恢复开新任务。都取推荐项。
  - `owner-answers-kalyx-20261226T0909Z.json`，`ab1d748719738ccb2c63054d0f9a8704e824bc423b2c63926ffe5f110f44a7c6`：OD-C147“活动位改为3”，本页原来就写 3，不改。
- 基线：见 YAML 头；`kalyx#265` 于 2026-12-26 合入（`484576eb0`），不在基线内。
- 逐处清单：[附表](../../data/kalyx-0.3/od-c143-plan-change.tsv)，125 行。

## 变更

| 位置（[0.3 阶段计划](../../../plans/kalyx-0.3.md)） | 改动 |
| --- | --- |
| 新里程碑 `kalyx/0.3/F08` | T00 内核（M，3 PR，完整门 1）；T01 函数代入（M，3）；T02 `approx` 判条件（M，2）；T03 会话里的名字（M，3） |
| `kalyx/0.3/V01/T03` | 项核心规格随内核改一次（L，4 PR，完整门 3） |
| `kalyx/0.3/V00/T04` | 形式化工具再同步一次，七个目标补跑源码变异（M，3 PR，完整门 2） |
| `kalyx/0.3/F05/T01` | D2 加例外：写在 `derivative`、`substitute` 第一个操作数里的名字照原来的算法读，移到 `kalyx/0.3/F08/T03` |
| 依赖与前提表 | `kalyx/0.3/F07/T01`、T02 等 F08；`kalyx/0.3/V06/T00` 等 `kalyx/0.3/V00/T04`；三行判据级前提 |
| 共用判据 SP、RF、L2 | 适用行；SP 写明规格先合、实现后合的一处例外；L2 写明会签条目随行为 PR 的一处例外；OD-C131、OD-C134 也适用于 `kalyx/0.3/V00/T04` |
| [目标全集](../../../plans/kalyx-target-scope.md) | 0.4 加 OD-C144 一条；0.7 登记采样用例集的提案（KX-27） |

旧新各数：任务 66 改为 72，里程碑 15 改为 16，PR 228 改为 246，完整门 59 改为 65，1.5 倍线 342 改为 369，S/M/L 2/58/6 改为 2/63/7，级 2 行 21 改为 24，依赖图箭头 56 改为 61；链深仍为 11；原第 49–66 位各加 6。

## 说明

- **两个数，都是研究代码的数，不是交付保证。**
  - 拿出“名字写进形式”之后的 `kalyx#265`：会话随机对照 630,157 点，错值由 main 的 12,701 降到 7,905。
  - 合成的试验版：约 210 万点，错值 0，main 约 1.8%；约 2% 由对变成答不出，都在 `approx`。试验版含本版不做的收回答案的代码，随机式里没有 `log` 一类函数；已知 `log` 包着极点时仍错。
- **次序。** `kalyx/0.3/F08/T02` 先于 T00 合入是核对研究时查出的：只改内核时有一类 `approx` 答案由对变错。它不是任务级依赖，写进前提表；`kalyx/0.3/V01/T03` 删旧等内核合入，也在那里。
- **V01/T03 的估计。** 陈述侧约 350 行：试写的规格 150、陈述 120，规格测试估 80。证明侧约 2,850 行：改写 1,500–2,500 与新增 700–1,000 各取中点。它在 `kalyx/0.3/V05/T04` 之后送审，照 [评审分级](../../../plans/kalyx.md#精简规则) 由两人审、交三样材料。
- **会签条目随行为的 PR**：由本变更定，见共用判据 L2 的例外；送出之前、会签之后各经负责人一次。
- **两处口径。** 消掉的函数调用只有 OD-C145、没有发现号，对错口径第 3 条许可归到这种例外，另写条数；已发布操作里因此由对变错的，逐类写进会签条目。CD-242 (4) 取“绑定的值的极点一律留住”，合函数契约 FEX-R13 的现文，没有单独问过负责人，送会签之前说明。
- **枚举取名的规则不改**：共用判据 RF 第 1 组严于 krepi 的一句，没有问过负责人。
- **冻结的数据文件。** F05/T01 的 [规则](../../data/kalyx-0.3/f05-t01-rules.tsv)（R25、R26、R27、R36、R37、R39）、[形式](../../data/kalyx-0.3/f05-t01-forms.tsv)（F79）、[用例](../../data/kalyx-0.3/f05-t01-cases.tsv)（Z18 前半）直接改，行数与 D2 的分母 133 不变；自本记录合入起以本记录的 `artifacts` 为准，开工记录不改。

## 发现的承接

合入之后由项目会话在台账改：

| 发现 | 承接 |
| --- | --- |
| CD-234、CD-237、CD-241 | `kalyx/0.3/F08/T00` |
| CD-236、CD-240、CD-242、CD-243 | `kalyx/0.3/F08/T01` |
| CD-235、CD-238、CD-239 | `kalyx/0.3/F08/T02` |
| CD-220、CD-222、CD-229，CD-155、CD-170 各一半 | `kalyx/0.3/V00/T04`；两条余下的一半归 `kalyx/0.3/V06/T00` |
| CD-231 | 不变，`kalyx/0.3/F06/T01` |

## 旧新对照

新增编号：`kalyx/0.3/F08` 与它的 T00–T03、`kalyx/0.3/V01/T03`、`kalyx/0.3/V00/T04`。由 `kalyx/0.3/F05/T01` 移到 `kalyx/0.3/F08/T03` 的只有上述例外。没有取消或改号，没有重开已勾选的判据。

## 核对

- 脚本与输出在 `artifacts/kalyx/0.3-od-c143/`（不入库，`check.out`）：各表合计、队列、依赖、无环与链深、箭头、移交、附表之外逐行未变、链接与锚点、数据文件的行数与 SHA-256、公开仓库检索。
- 审查：级 0，一轮，要改（阻断 1、重要 3、次要 6、说明 2）；核对改正又提 6 条（重要 1、次要 3、说明 2），报告与答复在同一目录。都改了，再核对通过；三条说明不用改：ADR-0110 第 142 行归 krepi 会话定；“收满 3 项的有 8 个”是原有的错；CD-242 (4) 的取法照上文。
- 没有编译，没有运行 CI、提取工具或门；没有跑整库抽取。
