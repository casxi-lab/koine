---
kind: plan-change
date: 2026-12-23
tasks: [kalyx/0.3/V05/T03, kalyx/0.3/V05/T02, kalyx/0.3/F05/T03, kalyx/0.3/F05/T02, kalyx/0.3/V03/T01, kalyx/0.3/V05/T01]
baseline: [koine@332f4a7e9, kalyx@233ed017d]
artifacts: [progress/data/kalyx-0.3/od-c96-plan-change.tsv]
artifact_rows: {progress/data/kalyx-0.3/od-c96-plan-change.tsv: 53}
artifact_sha256: {progress/data/kalyx-0.3/od-c96-plan-change.tsv: "9a78472aa973dfe1b9613a18f7387027029ca15ad2c8d1760badf59e6b389252"}
resolves: [OD-C96, OD-C98, OD-C99, OD-C100, OD-C101, CD-164]
---

# 计划变更记录：kalyx 0.3 上调 V05/T03 的证明估计，改 F05/T03 的帧判据，两行精化可以先改写源码、把底层函数写成假设，改共用判据 L2（OD-C96、OD-C98 至 OD-C101）


- 日期/时区：2026-12-23（America/Los_Angeles）。
- 性质：负责人批准的计划变更（TS-06），按 TS-03 不计入任务预算。
- 依据：各题都选推荐项，回答文件在 `artifacts/kalyx/0.3-line/`（不入库）。OD-C96：`owner-answers-kalyx-20261223T1025Z.json`，SHA-256 `1bee3196839a78d4ee10cea82aa6f32f341757c06b7060ae499f76783d8f858d`。OD-C97、OD-C98、OD-C100、OD-C101：`owner-answers-kalyx-20261223T1047Z.json`，`81235cf601aff1ad81264fd0af8c1f3720e8d06e05ba506580951a88ee297f95`。OD-C99：`owner-answers-kalyx-20261223T1053Z.json`，`f839c3e1e51b52b736de02bc9ce929f73c663aaf16e63e2dd232142e7f979256`。
- 逐处清单：[附表](../../data/kalyx-0.3/od-c96-plan-change.tsv)，53 行，行号取自改动之后的页。

## 变更

| 位置（[0.3 阶段计划](../../../plans/kalyx-0.3.md)） | 改动 | 批准 |
| --- | --- | --- |
| `kalyx/0.3/V05/T03` D2 与预算 | 证明侧估计由 3,300 行改为 5,500 行，拆版线由 4,950 行改为 8,250 行，上限仍是 8,250 行；不拆版，证明分两个 PR 写完。`kalyx/0.3/V05/T02` 引用的三份合计随之改为 6,300 / 10,800 行 | OD-C96 |
| `kalyx/0.3/F05/T03` 交付物与 D2 | 由“嵌套命令的帧上界”改为“操作自己开的帧的上界”，嵌套操作不计入 | OD-C98；细目为设计定 |
| 共用判据 RF 第 2 组 | 加例外：`kalyx/0.3/V03/T01`、`kalyx/0.3/V05/T01` 的源码改写 PR 排在陈述 PR 之前；前一行合并前重新试提取一次 | OD-C100 |
| 共用判据 RF 的关闭条件，上述两行的 D1 与“不含”，阶段门第 9 项 | 没有证过的底层函数可以写成定理的假设，算 VERIFIED，不另记 OPEN | OD-C101 |
| 共用判据 L2 | kalyx 的 PR 写契约的节名，所依据的编号写在 koine 的批次记录 | OD-C99 |
| “负责人的事集中列出” | 批准命令入口契约的级 2 改动由至多 7 批改为至多 8 批 | OD-C89、OD-C97 |
| [ADR-0025](../../../docs/decisions/0025-kalyx-foundation-interfaces.md)、[ADR-0038](../../../docs/decisions/0038-kalyx-grammar-requests-and-output-lines.md) 页首“后续变更” | 记下嵌套操作不计入 `max_frames` | OD-C98 |
| [目标全集](../../../plans/kalyx-target-scope.md) 0.4 的 ENG-FORMAL 一条 | 记下去掉数值函数的假设一事 | OD-C101 |

任务 65 个、PR 219 个、完整门 58 次、推进队列与验收依赖都不变。

## 说明

- **OD-C96。** `kalyx/0.3/V05/T03` 的完整门仍是 2 次。第一个证明 PR 合并之前的那次门是合并证据，照计划“预算与完整门的计数”一条不计入。[批 1 记录](2026-12-23-v05-t03-batch1.md)写预计到 4,950 行时停下，现在以 8,250 行为准。
- **OD-C98。** 发现 CD-160 说原判据没有对象可测：代码进入嵌套操作时不开帧，`v0.2.0` 已这样发布。
  - 实际开帧的是多项式最大公因式与多元因式分解：`kalyx@233ed017d:src/polynomial/maps.rs:46`，`src/algebra/multivariate/gcd.rs:773`、`:1420`，`src/algebra/multivariate/factor.rs:451`。会用到它们的操作列在 `kalyx@59232e93d:docs/components/command/contract.md:2038–2064`（`kalyx#191`）。只有 `mgcd` 与 `mfactor` 会叠多层，所以新判据点名要测它们。
  - 本记录处置 CD-160 的计划一半。命令入口契约的会签文字由 `kalyx/0.3/F05/T02` 批 4 改；上下文契约等其余各处由 `kalyx/0.3/F05/T03` 对齐。用户函数的帧仍归 `kalyx/0.3/F06`。
- **OD-C100。** 改写 PR 就是预算中原有的“改写至多 1”，PR 上限仍为 5 与 4。提问时选项已写明 `kalyx/0.3/V03/T01` 合并前重新试提取一次，而共用判据 RF 规定精化行不重做试提取，所以把它写成例外。
- **OD-C101。** 判据没有放宽。D1 新写明 `kalyx/0.3/V03/T01` 的 13 个起点与 `kalyx/0.3/V05/T01` 的 10 个函数都要证到 VERIFIED：回答没有写这两个数，这一句由所选的选项推出，没有选的一项是只证不依赖假设的部分。
  - 假设逐条写进组件契约与目标说明，证明它们可以同时满足，并照第 4 组逐项独立审查。
  - 例外照旧只有经负责人确认记 OPEN 的部分，现在只剩两种：写不成假设的，与带 `_native` 公理而基线不放行的。
  - 数值函数的假设等 0.4 的库模型比对去掉；区间运算以后另立精化目标，版本未定。其余的假设（上下文方法与造错误的函数，`Vec::pop`、字符串操作与 4 个 kalyx 自己的函数）何时去掉，回答没有定，先照契约保留。
- **OD-C99。** 处置 CD-164：L2 原来要 PR 描述写决定编号，与“公开仓库与公开面”一条相抵。后者不改。
- **OD-C97 不改任务行。** 它批准 `kalyx#191`，并让 `kalyx/0.3/F05/T02` 的缓冲 PR 去改会签的文字。这样该行有两批契约改动要批准，只改计数。
- **没有一起改的。** 发现 CD-140 指出要角色操作数的操作已是 40 个，计划仍写 36 个。这几份回答没有涉及它，留给 `kalyx/0.3/F05/T03` 开工前处理。

## 旧新对照

没有新增、拆分、取消或改号，没有重开已勾选的判据。`kalyx/0.3/V05/T02` 已关闭，只改它引用的合计，做法同 [OD-C75 的变更](2026-12-22-od-c75-plan-change.md)。

## 核对

- 脚本 `artifacts/kalyx/0.3-od-c96/scripts/`，输出 `draft-checks.txt`：各表的合计、队列、依赖图与链深都与改动前相同；其余已关闭的 32 行逐字未改；没有删去判据。
- 审查：级 0，1 名没有参与起草的审查者看 1 轮，changes（minor 6、note 4），十条都已改正；报告 `draft-review-od-c96.md`。
- 没有编译 Lean，没有运行 CI 或门。
