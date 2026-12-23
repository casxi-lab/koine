---
kind: plan-change
date: 2026-12-23
tasks: [kalyx/0.3/V05/T04, kalyx/0.3/V05/T02, kalyx/0.3/V05/T01, kalyx/0.3/V02/T03, kalyx/0.3/V02/T05, kalyx/0.3/V04/T03, kalyx/0.3/V04/T04, kalyx/0.3/V06/T00, kalyx/0.3/F06/T00, kalyx/0.3/F06/T01, kalyx/0.3/F06/T02]
baseline: [koine@9e92df61e, kalyx@bc0e421d9]
denominators: {kalyx/0.3/V05/T01#D1: 23, kalyx/0.3/V05/T01#D4: 37}
artifacts: [progress/data/kalyx-0.3/od-c103-plan-change.tsv, progress/data/kalyx-0.3/v05-t01-functions.tsv, progress/data/kalyx-0.3/v05-t01-externals.tsv]
artifact_rows: {progress/data/kalyx-0.3/od-c103-plan-change.tsv: 61, progress/data/kalyx-0.3/v05-t01-functions.tsv: 23, progress/data/kalyx-0.3/v05-t01-externals.tsv: 21}
artifact_sha256: {progress/data/kalyx-0.3/od-c103-plan-change.tsv: "739199957f854bbc171e561ab0d40f30c7bdb0432d0bee7a6028d23c00a0c883", progress/data/kalyx-0.3/v05-t01-functions.tsv: fb94961d70ddba7688c9079fdcbba78c2cadf8db4bd96ee300e00a2580550526, progress/data/kalyx-0.3/v05-t01-externals.tsv: "87db875d89e170ef355d1413da36811d8d1925b5531b4c0e17de788c5710e50e"}
reviews: [{round: 1, role: review, commit: koine@5f21eaaea, verdict: pass, sha256: "eb1f9a1cc4c8b1de6290c48360185c8c167574656b814c166d9166c7b826ac09"}, {round: 1, role: verify, commit: koine@2dc3ddffe, verdict: pass, sha256: "9432e5e9a81039638cbab307dcfa77877982b940c91160945bc3e4620cecfda4"}]
resolves: [OD-C103, OD-C104]
---

# 计划变更记录：kalyx 0.3 上调 V05/T04 的行数估计，四行精化可以先改写源码，V02/T03 把底层函数写成假设，V05/T01 的清单各加一项，改正 ADR-0105 的依赖提取（OD-C103、OD-C104）

- 日期/时区：2026-12-23（America/Los_Angeles）。
- 性质：负责人批准的计划变更（TS-06），按 TS-03 不计入任务预算。
- 依据：回答文件在 `artifacts/kalyx/0.3-line/`（不入库）。OD-C103（四题）：`owner-answers-kalyx-20261223T1425Z.json`，SHA-256 `5e92c18e04b289c15f0d5fee297a275b8f2b45537387275f966518899885599c`。OD-C104（三题）：`owner-answers-kalyx-20261223T1431Z.json`，`eb0a3da0f27e1d78d86fad789af1fb3c0538fe916ca80519632f2e2a9b4cf6cc`。除 OD-C103 A3 选“一次给到另外三个任务”外，都选推荐项。
- 逐处清单：[附表](../../data/kalyx-0.3/od-c103-plan-change.tsv)，61 行，行号取自改动之后的页。

## 变更

| 位置（[0.3 阶段计划](../../../plans/kalyx-0.3.md)） | 改动 | 批准 |
| --- | --- | --- |
| `kalyx/0.3/V05/T04` D2 与预算 | 估计由 1,700 / 1,500 行改为 2,500 / 6,500 行；陈述侧拆版线 3,750、上限 6,250，证明侧两者都是 9,750，到线必须停下问；不拆。`kalyx/0.3/V05/T02` 引用的三份合计随之为 7,100 / 15,800 行 | OD-C103 A2 |
| 共用判据 RF 第 2 组，`kalyx/0.3/V02/T03`、`V02/T05`、`V04/T03`、`V04/T04` | 四行的源码改写 PR 也可以排在陈述 PR 之前，都在“改写至多 1”之内；第一行合并前重新试提取 1 次 | OD-C103 A3 |
| RF 的关闭条件，`kalyx/0.3/V02/T03` 的 D1 与“不含”，阶段门第 10 项 | 切断的 4 个函数写成定理的假设，算 VERIFIED，不另记 OPEN | OD-C103 A4 |
| 共用判据 L2 | 一次例外：`kalyx/0.3/V02/T03` 的改写 PR 同时改 `src/context.rs`、`src/error.rs` 与两个函数的承接版本 | OD-C103 A3、OD-C104 A2 |
| `kalyx/0.3/V02/T03` D1 | 写明 `clone_guard::not_clone` 由改写 PR 改成常量，不再是函数，它的 OPEN 行随之删去 | OD-C103 A3 |
| `kalyx/0.3/V06/T00` D2、D3，阶段门第 10 项，组织原则“OPEN 只认”一条 | 写明四个函数不属三类缺口，是逐个定下的例外 | OD-C104 A2 |
| `kalyx/0.3/V05/T01` D1 与两张附表 | 函数清单加 `Tree::drop`，外部项清单加 `Vec::append` | OD-C104 A1 |
| [ADR-0105](../../../docs/decisions/0105-kalyx-0.3-session.md) 页首，`kalyx/0.3/F06/T00` D3、`F06/T01` D1、`F06/T02` D1 | 改正依赖提取的规则 1、规则 4 与算例 2、算例 7 | OD-C104 A3 |
| `kalyx/0.3/F06` 一节导言 | 程序里能写命令，写法由补充 ADR 定 | OD-C103 A1 |
| [目标全集](../../../plans/kalyx-target-scope.md) 0.4 | 记下 4 条假设与两个承接 0.4 的函数 | OD-C103 A4、OD-C104 A2 |

任务 65 个、PR 219 个、完整门 58 次、推进队列与验收依赖都不变。

## 说明

- **`V05/T04` 的行数。** 按各 PR 在两侧新增的行计，删去又加回的也计。陈述 PR 合并后把证明侧再核一次。4 个 PR 中的缓冲预计用来拆分检查通道，没有余量。
- **先改写源码。** `V02/T03` 试提取的结果不符就停下交负责人。`V02/T05`、`V04/T03`、`V04/T04` 还没有清点，未必都用得上；答复没有给它们重新试提取的例外。后两行在工具拒绝提取时，仍可照共用判据 PT 重试 1 次。
- **4 条假设。** 读一次时钟、读一次取消探针、把一段文字复制成字符串、把限额名拼成错误文字。假设只说会正常返回，不说返回什么。时钟与探针的两条也包括调用方自己的实现，以后去不掉。D1 写明 31 个函数都要证到 VERIFIED，这一句由所选的选项推出。
- **两个格式化函数。** `Context::fmt`、`MonomialOrder::fmt` 改为承接 0.4 是 OD-C64 定的，原文要单独一个级 2 PR，现在并进 `V02/T03` 的改写 PR。它们与 `Context::new`、`Context::with_observers`（OD-C61）都不属三类缺口。阶段门第 10 项原写“只限三类”，不改就与 `V06/T00` 相抵，所以同改。
- **依赖提取。** 用户函数的名字照规则 5 仍算，局部遮蔽的名字照规则 1 仍排除，规则 4 的 `var` 改指 `p` 唯一的那个符号。这三句回答没有写，由原文与文法推出。依赖契约与程序契约由 `F06/T00` 第三批改。
- **程序里的命令只记方向。** `F06/T00` 的第一批与 `V05/T04` 冻结形状表都等补充 ADR；任务行随它的 PR 改。那份 ADR 另走一个 PR，还要负责人批准；本记录没有别的事等负责人批准。

## 旧新对照

| `kalyx/0.3/V05/T01` | 开工时 | 变更后 |
| --- | --- | --- |
| D1 | 22 个函数 | 23 个：加 `Tree::drop`，不证 |
| D4 | 36 项：24 条公理、12 个外部项 | 37 项：外部项加 `Vec::append`，13 个 |

[开工记录](2026-12-23-v05-t01-start.md)的头与正文不改，它写的两张附表的行数与 SHA-256 是开工时的；自本记录合入起以本记录的 `denominators` 与 `artifacts` 为准，原有各行未动。要证的 10 个函数、14 条陈述、51 个向量、9 个变异不变。没有定理用到新加的两项，`Vec::append` 也不是假设。

没有新增、拆分、取消或改号，没有重开已勾选的判据。`V05/T02` 已关闭，只改它引用的合计。

## 核对

- 脚本与输出在 `artifacts/kalyx/0.3-od-c103/`：各表的合计、队列、依赖图与链深同改动前；其余已关闭的 32 行逐字未改；没有删去判据。
- 没有编译 Lean，没有运行 CI 或门。
- 审查：级 0，1 轮，一名没有参与起草的代理看 `koine@5f21eaaea`，结论 pass（minor 2、note 4）。报告 `artifacts/kalyx/0.3-od-c103/review-r1.md`（不入库），SHA-256 `eb1f9a1cc4c8b1de6290c48360185c8c167574656b814c166d9166c7b826ac09`。
- 处置：两条 minor 都已改正：`not_clone` 的去向，局部遮蔽的名字。note 补进三处：`var` 的来处，组织原则指到四个例外，照 PT 的重试。另一条 note 说 kamp 的六条请求还没有批准，会拖住 `kalyx/0.3/V05/T01`：目标全集 0.5、0.6、0.7 与 O 域研究中的文字已撤出，另走一个 PR。审查者写明两条 minor 改后不必再审。
- 核对：另一名没有参与起草与改正的代理核对了改正之后的全部差异（`koine@2dc3ddffe`），结论 pass（note 1：本节原来的末句把“不必再审”说宽了，已改）。报告 `artifacts/kalyx/0.3-od-c103/verify-r1.md`（不入库），SHA-256 `9432e5e9a81039638cbab307dcfa77877982b940c91160945bc3e4620cecfda4`。
