---
kind: plan-change
date: 2026-12-23
tasks: [kosmo/0.3/F00/T01, kosmo/0.3/F01/T02, kosmo/0.3/F02/T01, kosmo/0.3/F02/T02, kosmo/0.3/F02/T03, kosmo/0.3/F02/T04, kosmo/0.3/F03/T00, kosmo/0.3/F03/T02, kosmo/0.3/F04/T00, kosmo/0.3/F05/T00, kosmo/0.3/F05/T01, kosmo/0.3/F06/T01, kosmo/0.3/F07/T00, kosmo/0.3/F07/T01, kosmo/0.3/F07/T02, kosmo/0.3/F07/T03, kosmo/0.3/F07/T04]
baseline: [koine@e642303c]
resolves: [OD-U146, OD-U147]
artifacts: [progress/data/kosmo-0.3/adr-0113-wording-plan-change.tsv]
artifact_rows: {progress/data/kosmo-0.3/adr-0113-wording-plan-change.tsv: 45}
artifact_sha256: {progress/data/kosmo-0.3/adr-0113-wording-plan-change.tsv: 47f9185a9c29d13cbe06f53fa62d8def0bf96812c6a6b3e3bf7dd022de5eee7c}
---

# 计划变更记录：照 ADR-0113 改 17 个任务行的字面

- 日期/时区：2026-12-23（America/Los_Angeles）
- 性质：负责人批准的计划变更（TS-06），由项目会话做；按 TS-03 不计任务预算。任务数、PR 上限、依赖、队列与规模都不变
- 依据：
  - OD-U146：负责人选“全部以 ADR 为准”；OD-U147：以后同类的“照 ADR 做，记进开工记录”。回答文件 `kosmo/owner-answers/owner-answers-kosmo-20261223T1107Z.json`，SHA-256 `d68116c3122fcf95bee8ca69a9cce4b6295e83c96781e7e42bda5336e0f6e2f3`
  - [ADR-0113](../../../docs/decisions/0113-kosmo-two-dimensional-math.md)（OD-U144 批准，koine#1613）
- 基线：koine@`e642303c`

## 为什么

1. **批准题漏写。** 批准 ADR-0113 的题稿说它“有两处和原来计划里的字面不同”。`kosmo/0.3/F00/T01` 的批次记录审查查出另有补算次序与取消次序两处，还有 1 处没有第二人看过的改动没有计入（题稿写 20 处，实为 21 处）。项目会话提问时照题稿写，同样漏了。
2. **逐条核对。** 由 8 名代理从决策与任务行两边各对一遍，得 62 条，两边的引文都由脚本在所写的行上逐字核过；按任务行去掉重复后是 37 处，加上原先已知的 2 处。其中 2 处不改：`kosmo/0.3/F03/T01` D3 没有写控件一直没有布局时怎样，写得粗但成立；“复核结论写在哪里”的宽读法不含 ADR-0113，照它自己的字面，结论写进新的 ADR。对照的是合并后的 ADR 与 [前一次计划变更](2026-12-23-partial-redraw-plan-change.md) 之后的计划。
3. **差别的来历。** 计划写在前，ADR 写在后。照旧字面写测试，会与 ADR 相抵，或漏掉 ADR 写明的情形。

## 变更

逐处的原文、改法与依据见 [附表](../../data/kosmo-0.3/adr-0113-wording-plan-change.tsv)。用户感觉得到、已逐条写进问题的如下，都以 ADR 为准：

| 任务行 | 改为 |
| --- | --- |
| `kosmo/0.3/F00/T01` D5、`kosmo/0.3/F05/T00` D3 | 用户点名要的补算排在队首；新提交被拒时补算与队列都不动，从极坐标切回直角坐标也停止补算 |
| `kosmo/0.3/F00/T01` D5、`kosmo/0.3/F05/T01` D3、`kosmo/0.3/F07/T02` D2 | 取消键照取消表：先撤下还在等的一条，再取消上下文命令，然后是最近提交组 |
| `kosmo/0.3/F07/T02` D2 | 定义没有结束时至多让一行等着，再提交的不接受并说明原因 |
| `kosmo/0.3/F03/T00` D6、`kosmo/0.3/F03/T02` D1 | 只移动光标的按键（含收尾的 `)` 与 `,`）不加撤销步 |
| `kosmo/0.3/F04/T00` D1 | 从面板插入上标时选中的内容作底，与键入 `^` 相同。ADR 决策 13 的通则与决策 16 不一，照 16；ADR 只在页首加注记 |
| `kosmo/0.3/F06/T01` D3 | 过宽时缩小的是整个结果 |
| `kosmo/0.3/F07/T01` D3、D4 | 变量改过、又没有精确值的旧条目不能再要更多位数；已知是实数的值不提交极坐标作业 |
| `kosmo/0.3/F07/T02` D4 | 上下文记录到上限时，清除变量不能撤销，执行前先说明 |

其余只影响测试怎样写，或哪一行交付：`fn` 定义的键入只在 `kosmo/0.3/F07/T02`，它的 PR 2 与 D1 原来就有。没有删去判据，也没有放宽；为 ADR 写明的情形补了用例。

以后的同类差别：[交付计划](../../../plans/kosmo.md) “任务行与执行”加一条，[读法表](../../../docs/governance/task-scoping.md#读法表) TS-06 的 kosmo 一格指向它。

## 旧新对照

没有新增、拆分、取消或改号。`kosmo/0.3/F00/T01` 已经开工，它的分母不变（十一条规则加五条、65,536 字节等数目照旧），D3 与 D5 的判定以改后的字面为准，开工记录不改。其余 16 行没有开工。

## 核对

- 脚本重算（护栏 9）：31 行，无环，链深 11，跨里程碑移交最多 3 项，PR 合计 81，都与变更前相同。
- 审查：@@REVIEW@@
- 告知：krepi、kalyx、kyto、krino 与 koine 的项目会话，写台账 `notice.send`。`kosmo/0.3/F07/T00` D2 与 `kosmo/0.3/F07/T03` D1 两行涉及 kalyx。
