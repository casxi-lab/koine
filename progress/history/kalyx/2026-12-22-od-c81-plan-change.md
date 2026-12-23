---
kind: plan-change
date: 2026-12-22
tasks: [kalyx/0.3/V00/T03, kalyx/0.3/V03/T01, kalyx/0.3/V05/T01, kalyx/0.3/V02/T03, kalyx/0.3/V02/T05, kalyx/0.3/V04/T03, kalyx/0.3/V04/T04]
baseline: [koine@001aa2360, kalyx@c5bf258aa, krepi@d2d42f229]
artifacts: [progress/data/kalyx-0.3/od-c81-plan-change.tsv]
artifact_rows: {progress/data/kalyx-0.3/od-c81-plan-change.tsv: 65}
artifact_sha256: {progress/data/kalyx-0.3/od-c81-plan-change.tsv: e3cbac40c5865e05b421d8f383b38568c4a7dbd5f68f510a77ab1d3b1aaf5a7d}
resolves: [OD-C81]
---

# 计划变更记录：kalyx 0.3 新增 V00/T03，追加同步一次 krepi 的形式化工具与镜像（OD-C81）

- 日期/时区：2026-12-22（America/Los_Angeles）。
- 性质：负责人批准的计划变更（TS-06），按 TS-03 不计入任务预算。
- 依据：OD-C81，选推荐项“现在就排进计划”，即回答文件的第 2 题。回答文件 `artifacts/kalyx/0.3-line/owner-answers-kalyx-20261223T0401Z.json`（不入库），SHA-256 `c2942a87a5f482d165aff5500794a09d8ad03ff798fa2849d2beb5ce14e28c05`。同一文件的第 1 题（OD-C80）不改计划，由 `kalyx/0.3/V02/T01` 批 1 的记录处置。
- 基线：见 YAML 头；各数与行号照它取，只有附表第 55 行的行号取自合入 main 之后。
- 逐处清单：[附表](../../data/kalyx-0.3/od-c81-plan-change.tsv)，65 行。

## 变更

| 位置（[0.3 阶段计划](../../../plans/kalyx-0.3.md)） | 改动 | 批准 |
| --- | --- | --- |
| `kalyx/0.3/V00/T03`（新行，推进队列第 44 位） | 照抄的形式化工具对照 krepi main 追加同步一次，换用新镜像并收口。依赖 `kalyx/0.3/V00/T02`；M，≤2 PR，完整门 ≤2；判据 D1–D5 | OD-C81；判据的写法为设计定 |
| `kalyx/0.3/V03/T01`、`kalyx/0.3/V05/T01`、`kalyx/0.3/V02/T03`、`kalyx/0.3/V02/T05`、`kalyx/0.3/V04/T03`、`kalyx/0.3/V04/T04` 的依赖 | 各加 `kalyx/0.3/V00/T03` | OD-C81 |
| “照抄的门，同步一次”与“同步基线”两条，[交付计划](../../../plans/kalyx.md) 与 [目标全集](../../../plans/kalyx-target-scope.md) 的同一句 | 写明已经追加一次 | OD-C81 |
| 共用判据 RF 第 1 组“枚举名在各目标之间唯一” | 加注：新行关闭之后，几个目标各自提取同一个枚举不算重名，不同的枚举仍各取不同的名字，这一条严于新基线的 R6 | OD-C81 推出；写法为设计定 |
| 共用判据 L2 的适用行 | 19 行改为 20 行，新行的改写点随同步 PR 按级 2 审，不另成批 | 设计定 |

派生的数：任务 63 改为 64；PR 214 改为 216，完整门 54 改为 56，1.5 倍线 321 改为 324；S/M/L 由 1/56/6 改为 1/57/6；原第 44–63 位各加 1。

## 说明

- **起因。** `kalyx/0.3/V02/T01` 开工时查出 CD-130：几个目标都提取 `Error` 牵连的枚举时，旧镜像把枚举的 `Discriminant` 实例放在各目标的命名空间之外，两份生成代码不能一起导入，`formal merge` 也会拒绝。`krepi#135`（`krepi@48aae02`）改了 Aeneas 补丁与镜像，枚举实例移进各目标的命名空间，`.hash` 文件缺的前导零（KD-398）也补齐了。
- **共用判据 RF 没有放宽。** 原文要求各目标之间枚举名唯一，防的是两个不同的枚举同名。同一个枚举由两个目标各提取一次，仍是一个枚举；旧镜像做不到，OD-C81 批准的同步正是为了做到。不同的枚举仍各取不同的名字，尽管新基线的 R6 已不要求。
- **实际带入多少。** 从 `krepi@1d8ba6f3f` 到 `krepi@d2d42f229` 共改 36 个文件：照抄清单范围 32 个，规则页与 `docs/formal-verification.md`，以及 krepi 另外两页形式化文档。
  - 照抄 7 个：补丁、工具清单、镜像摘要、资格用例等。
  - 改写 4 个：`qualify.rs`、`run.rs`、`toolchain.rs` 与 `formal.yml`，保留 kalyx 的改写点。`toolchain.rs` 只取 5 行钉版值；它新增的 8 个测试都是为镜像配方、镜像工作流或候选目录写的，kalyx 没有这些，不带入。
  - kalyx 自己的文档 2 个，照新基线改写。
  - 不带入 23 个：krepi 自己的登记 6 个，照抄清单原已排除的 15 个，kalyx 没有的文档 2 个（`docs/formal-upgrade.md` 与 `docs/porting/verification-qualification.md`）。
  - 照抄与改写的 11 个文件合计约 +800/−23 行，三方合并预演没有冲突，所以一个 PR 够用，另留 1 个缓冲。
- **与提问时所报的数。** 提问写约 1 个 PR、18 个文件、约 1,000 行，那是 krepi 一侧几条路径的改动量；kalyx 实际取的较少。PR 上限写 2，含 1 个缓冲；完整门上限写 2，另 1 次留给 main 前进后的重跑，同其他各行。规模因此是 M：照 TS-03，S 只能是 1 个 PR。
- **基线的取法。** 只看 `check summary` 与 `formal receipt review` 两项，不看工作流的总结论。`krepi#135` 的门（运行 51091356531）合并记录为 VERIFIED，工作流 `formal` 的结论却是 failure：非必需的 `formal scoped ipc` 与 `formal scoped capabilities` 失败，因为 krepi 这两个计划态目标还没有写全。合并之后，`krepi@48aae02` 上的收据复核为 CURRENT，镜像发布一项没有成功（KD-408）。这几项失败都与 kalyx 无关。`krepi/0.1/V00/T11`（前提检查）若在冻结之前合入，取它之前最后一个绿的提交，要不要带入交负责人；所以新基线不带来新的门功能，已确认的 OPEN 与顺延不受影响。
- **判据 D3 为什么另加一项本机核对。** 资格用例 `r6-same-enum-name` 试的是两个同名的枚举，不是同一个枚举被提取两次（krepi 的 KD-411）。所以另用 `result-states` 与 `series-summation` 各提取一次、一起导入来证明，两者共用 10 个枚举。这时 CI 上还没有两个这样的目标，CI 给不出这个结果；第一次真的合并由 `kalyx/0.3/V03/T01` 的门给出。
- **六行依赖逐行核过。** 在各行的试提取输出中比对与 result-states 共用的枚举：series summer 10 个，collection、context-budget 计费核心、binary64-interval、binary64-double-double 与 function-registry 含 `resolve` 的一个目标各 6 个。
  - `kalyx/0.3/V02/T05` 的纯表目标与 result-states 共用 0 个，仍整行加依赖：两个目标的精化陈述在同一个陈述 PR 中，而且它们彼此共用枚举。
  - `kalyx/0.3/V04/T02` 的两个目标不用这些枚举，不加依赖。
- **KD-398 的限制写在哪里。** 7 个模块不能导入这一条只写在 koine 的开工记录、数据表与任务书中，kalyx 的文档与规则里没有。数据表是 `koine@4a192d16b:progress/data/kalyx-0.3/v05-t03-items.tsv` 第 56–62 行，属在途的 `kalyx/0.3/V05/T03` D5。已合并的记录不改，由新行的关闭记录写明解除，并告知在途的会话，其中点名告知这个任务。
- **CD-130 的另一类不在本行。** 几个目标都用到同一个外部函数时，声明仍会重名，新镜像不解决，照旧随 `kalyx/0.3/V03/T01`。试提取输出中另看到：除 `String` 的转换之外，binary64 的三组目标共用 `binary64::primitive` 的 `add`、`sub`、`mul`、`fma`，其中 binary64-eft 属 `kalyx/0.3/V04/T02`，排在 `kalyx/0.3/V03/T01` 之前。
- **里程碑的状态。** 已关闭的三行不重开；里程碑由 COMPLETE 推回 IN PROGRESS / NOT RUN。

## 旧新对照

新增编号 `kalyx/0.3/V00/T03`；没有拆分、取消或改号，没有重开已勾选的判据。

## 核对

- 脚本 `artifacts/kalyx/0.3-od-c81/scripts/`，输出 `draft-checks.txt`：任务行与各表的合计相符；队列第 1–64 位连续，每个任务恰好一次，依赖都排在前面；无环，链深 11；依赖图的 55 个箭头与任务行一致；跨里程碑移交不超过 3 项。
- 审查：级 0，一轮，一名没有参与起草的代理，结论 changes（minor 6、note 4），报告 `artifacts/kalyx/0.3-od-c81/review-r1.md`（不入库），SHA-256 `c78d2dcea549380f5f079ef33565a230dbccd7e44bb77d8158445b3bbb70d547`；意见都已处理。
- 没有运行提取工具、CI 或门；同步的规模出自文件比对与三方合并预演。
