---
kind: plan-change
date: 2026-12-23
tasks: [kalyx/0.3/F05/T04, kalyx/0.3/F06, kalyx/0.3/F06/T00, kalyx/0.3/F06/T01, kalyx/0.3/F06/T02, kalyx/0.3/F06/T04, kalyx/0.3/V05/T04]
baseline: [koine@6b21c62dd, kalyx@bc0e421d9]
artifacts: [progress/data/kalyx-0.3/command-calls-plan-change.tsv]
artifact_rows: {progress/data/kalyx-0.3/command-calls-plan-change.tsv: 38}
artifact_sha256: {progress/data/kalyx-0.3/command-calls-plan-change.tsv: "94fc8a7a0e1d4285c803c5c404489d5050225537bdcf243d8dd38b468a0e207a"}
reviews: [{round: 1, role: review, lens: grammar, commit: koine@75912a7de, verdict: changes, sha256: "ba8c2e700695e549d8cd22227d52f577f508016d47a9852dcfb0a875a1973132"}, {round: 1, role: review, lens: impact, commit: koine@75912a7de, verdict: changes, sha256: "abbb387d3da7ce42f4aed7e402d10e305e1904ef6638d13cfc1f29dd0cd820de"}, {round: 2, role: review, lens: grammar, commit: koine@c4706fad5, verdict: changes, sha256: "a055e58ac77e45e3056af80b49724b4e6aee98db4ce5e66862440047c4178ecf"}, {round: 2, role: review, lens: impact, commit: koine@c4706fad5, verdict: changes, sha256: "ced591bd8574987377352ef6a7021f322803c50f244241353eb823db226a4869"}, {round: 2, role: verify, commit: koine@eecd55edb, verdict: pass, sha256: "45dc6466f1722cf1b621b14ce9e33b58331599c5380553f948a05d12919692db"}, {round: 3, role: review, commit: koine@7d0b02933, verdict: pass, sha256: "3743ed5086cd988e6c83dbaa4510d131e3aefbb66fc777623c06cfb948776f99"}, {round: 3, role: verify, commit: koine@d07c4989c, verdict: pass, sha256: "319a360f754cbd117efdd522d2ea1ec36ab620f3b78289263c97471a0b65cc06"}]
resolves: [OD-C105, OD-C106, OD-C109]
adrs: ["{{ADR:command-calls}}"]
---

# 计划变更记录：kalyx 0.3 的程序里能写命令，目标全集登记 kamp 的六条请求（OD-C103 A1、OD-C105 A4、OD-C106、OD-C109）

- 日期/时区：2026-12-23（America/Los_Angeles）。
- 性质：负责人批准的计划变更（TS-06），按 TS-03 不计入任务预算。
- 依据：回答文件在 `artifacts/kalyx/0.3-line/`（不入库）。
  - OD-C103 A1：`owner-answers-kalyx-20261223T1425Z.json`，SHA-256 `5e92c18e04b289c15f0d5fee297a275b8f2b45537387275f966518899885599c`。程序里能写命令，先批补充 ADR 再做。
  - OD-C106（三题）：`owner-answers-kalyx-20261223T1614Z.json`，`3fb6d2556b5966aef24712715092a0ac3c1aa999ab3425345af2aa08db67fe80`。都选推荐项：A1 写作 `run iter-range(0, 3)`，A2 第一批开放 22 个命令，A3 凡 `call f(…)` 能写的地方都能写。
  - OD-C105 A4：`owner-answers-kalyx-20261223T1540Z.json`，`f4868a7f2b78c22d715683850cfb5929a87d1a852cb20a98d777b7ef3a8f27da`。kamp 的六条请求登进目标全集，随本 PR 合。
  - 补充 ADR 是 [{{ADR:command-calls}}](../../../docs/decisions/NNNN-kalyx-0.3-command-calls.md)，决策 9 列出下表前七行的改动。它的全文与这些改动一起批准，即它的题 4，负责人已批准（OD-C109：`owner-answers-kalyx-20261223T1645Z.json`，`34346573fb9d82a8e0ab4ea7ccce954d4155509b247365f8ed2c1701841882bd`）。
- 逐处清单：[附表](../../data/kalyx-0.3/command-calls-plan-change.tsv)，38 行，行号取自改动之后的页。

## 变更

| 位置 | 改动 | 由来 | 批准 |
| --- | --- | --- | --- |
| `kalyx/0.3/F06/T00` D1–D3 | 产生式加命令调用 4 条，编译结构加它的结点与开放表；命令名、`run`、字段名与舍入方式不算自由名 | 负责人已定：OD-C106 A1–A3；自由名一条是设计定 | OD-C109 |
| `kalyx/0.3/F06/T01` D1、D4、D5 | 执行机含命令调用，加 3 个测试，每个命令 ≥1 条正例；显示；31 个用到命令的旧测试照 ADR 的表改写、登差异或推迟 | 负责人已定：OD-C106；测试是设计定 | OD-C109 |
| `kalyx/0.3/F06/T02` D1、D3 | 算例加 3 条，契约向量中命令调用 ≥3 条 | 设计定 | OD-C109 |
| `kalyx/0.3/F06/T04` D3，`kalyx/0.3/F05/T04` D3 | 程序内 `approx` 的写法照 ADR；要定义用户函数或运行程序的旧测试也留给 `kalyx/0.3/F06/T01` | 规则推出 | OD-C109 |
| `kalyx/0.3/V05/T04` D1、D3 与停止条件 (1) | 规格含命令调用的形状；陈述以开放表为参数，不列命令名 | 设计定 | OD-C109 |
| `kalyx/0.3/F06` 的里程碑行与导言 | 摘要加“命令调用”；“写法由一份补充 ADR 定”改为指向这份 ADR | 负责人已定：OD-C103 A1、OD-C106 | OD-C109 |
| 组织原则“负责人的事集中列出” | 批准 ADR 由 5 次改为 7 次；另有命令入口契约的两句说明随 ADR 批准 | 规则推出 | OD-C109 |
| [ADR-0103](../../../docs/decisions/0103-kalyx-0.3-grammar.md)、[ADR-0105](../../../docs/decisions/0105-kalyx-0.3-session.md) 页首“后续变更” | 各加一段注记，正文不改 | 规则推出：修订关系要注记 | 随 ADR |
| [目标全集](../../../plans/kalyx-target-scope.md) 0.5、0.6、0.7 的“范围说明” | 登记 kamp 的六条请求 | 负责人已定 | OD-C105 A4 |
| [O 域研究](../../../docs/research/cas-target/o-language-workflow.md) O7 | 进度由 `Context::with_progress` 改为单独的接收器参数，照 kalyx 现行约定 | 负责人已定 | OD-C105 A4 |

前七行是 [0.3 阶段计划](../../../plans/kalyx-0.3.md) 的改动，共 17 处。任务 65 个、PR 219 个、完整门 58 次、推进队列与验收依赖都不变。

## 为什么改

- **任务行要跟着写法走。** `kalyx/0.3/F06` 一节的导言原来只写“写法由一份补充 ADR 定”；任务行只提到重放程序内的 `approx`，没有说谁建表、谁执行、谁规格、谁测。写法定了，这几件事分到已有的任务，不另开任务。
- **ADR 的次数。** 5 次是实例化时的数。ADR-0108 在 OD-C79 批准时这一处没有改，一并补上；加上本次的 ADR 是 7 次。
- **两句说明。** 命令入口契约写着别处不登记操作。开放表会列出操作名，所以加两句说明它不登记。契约的改动要负责人批准，两句随 ADR 批准；krepi 会话看过，无异议。
- **留给 `kalyx/0.3/F06/T01` 的旧测试。** `kalyx/0.3/F05/T04` 的切片里有几个测试要先定义用户函数或运行程序，那时还没有执行机，跑不了。
- **kamp 的六条。** 写成那一版实例化时要逐条答的请求，收不收那时定，不是承诺。原文在 `kamp@cdd3567b:docs/requirements/kalyx.md`。0.5 登 1 条，0.6 登 3 条并接着 0.5 没有答的，0.7 登 2 条。

## 不变的

- 各行的 PR 与完整门上限、队列位次、依赖。没有新增、拆分、取消或改号，没有删去判据，没有重开已勾选的判据；改的六行都没有开工。
- `kalyx/0.3/V05/T04` 的行数估计仍是 2,500 / 6,500（OD-C103 A2）。命令调用约多 80 行陈述，在拆版线 3,750 之内，由它的开工记录复核后冻结。
- OD-C105 A2 对 `kalyx/0.3/V05/T04` 评审的改动在 [另一份记录](2026-12-23-od-c105-plan-change.md)，已合并。
- 会签清单。命令登记进分派表时，“未知操作”的消息变长，回退行上界的当前值由登记的那一批照实改，不要会签。

## 旧新对照

无。

## 核对

- 脚本与输出在 `artifacts/kalyx/0.3-command-calls/` 的 `scripts/` 与 `checks.txt`：改动只落在附表所列的行；表格列数、任务行数、PR 与完整门的合计、队列、依赖图与链深同改动前；所加链接的页面与锚点都在；附表的行号与内容对得上；ADR 决策 9 的表与计划页逐条相符。
- 没有编译 Lean，没有运行 CI 或门。
- 审查：审查与核对都另派代理做，报告不入库，SHA-256 见头部。
  - ADR 正文 2 轮，每轮两个视角：文法与编码（`grammar`）、使用者与下游任务（`impact`）。报告 `review-r{1,2}-{grammar,impact}.md`，结论都是 changes：第 1 轮 major 4，第 2 轮 major 0、minor 7。第 2 轮的改正另由一人核对，pass（note 1），报告 `verify-r2.md`。
  - 成稿（ADR 与本次计划变更）1 轮 1 个视角，记作第 3 轮：pass（minor 2、note 6），报告 `review-r3.md`；逐条处置在 `response-r3.md`，改正另由一人核对，pass，报告 `verify-r3.md`。
