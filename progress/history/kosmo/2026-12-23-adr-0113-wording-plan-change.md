---
kind: plan-change
date: 2026-12-23
tasks: [kosmo/0.3/F00/T01, kosmo/0.3/F01/T01, kosmo/0.3/F01/T02, kosmo/0.3/F02/T01, kosmo/0.3/F02/T02, kosmo/0.3/F02/T03, kosmo/0.3/F02/T04, kosmo/0.3/F03/T00, kosmo/0.3/F03/T02, kosmo/0.3/F04/T00, kosmo/0.3/F05/T00, kosmo/0.3/F05/T01, kosmo/0.3/F06/T01, kosmo/0.3/F07/T00, kosmo/0.3/F07/T01, kosmo/0.3/F07/T02, kosmo/0.3/F07/T03, kosmo/0.3/F07/T04]
baseline: [koine@e642303c]
resolves: [OD-U146, OD-U147]
reviews: [{round: 1, role: review, commit: koine@226cd495c837fa9acd16eeb0b4f4f3de48bdda53, verdict: changes, sha256: 326d479e974d0270e1e7cedbbfccf026719ff9bd17d766857ee04656ad902b3e, pr: koine#1623}, {round: 1, role: verify, commit: koine@142f304e8a73049a1f19cb6682ad8276abc80958, verdict: pass, sha256: 20d84f258e6189e169d55c945460a90373ee74f4adab464fedec9b721879a160, pr: koine#1623}]
artifacts: [progress/data/kosmo-0.3/adr-0113-wording-plan-change.tsv]
artifact_rows: {progress/data/kosmo-0.3/adr-0113-wording-plan-change.tsv: 52}
artifact_sha256: {progress/data/kosmo-0.3/adr-0113-wording-plan-change.tsv: 1ee3ca21fd6ee0010fe5fc0a76688ae26366480c889c8f82e6d3d1042be9a54a}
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
2. **逐条核对。** 由 8 名代理从决策与任务行两边各对一遍，得 62 条，两边的引文都由脚本在所写的行上逐字核过；按任务行去掉重复后是 37 处，加上原先已知的 2 处。其中 2 处不改：`kosmo/0.3/F03/T01` D3 没有写控件一直没有布局时怎样，写得粗但成立；“复核结论写在哪里”的宽读法不含 ADR-0113，照它自己的字面，结论写进新的 ADR。代理另列了 42 条拿不准的，其中 11 条随本次改，其余在开任务时转给任务会话；清单是工件 `kosmo/0.3-line/plan-change-2/crosscheck.json`（SHA-256 `80b9b034f359d68f45ce20dd07acc95b1ab15fb2266fa5cee46c8bcfcbaa4fc8`）的 `unsure`。对照的是合并后的 ADR 与 [前一次计划变更](2026-12-23-partial-redraw-plan-change.md) 之后的计划。
3. **差别的来历。** 计划写在前，ADR 写在后。照旧字面写测试，会与 ADR 相抵，或漏掉 ADR 写明的情形。

## 变更

逐处的原文、改法与依据见 [附表](../../data/kosmo-0.3/adr-0113-wording-plan-change.tsv)。用户感觉得到、已逐条写进问题的如下，都以 ADR 为准：

| 任务行 | 改为 |
| --- | --- |
| `kosmo/0.3/F00/T01` D5、`kosmo/0.3/F05/T00` D3 | 用户点名要的补算排在队首；新提交被拒时补算与队列都不动，从极坐标切回直角坐标也停止补算 |
| `kosmo/0.3/F00/T01` D5、`kosmo/0.3/F05/T01` D3、`kosmo/0.3/F07/T02` D2 | 取消键照取消表：先撤下还在等的一条，再取消上下文命令，然后是最近提交组 |
| `kosmo/0.3/F07/T02` D2 | 定义或上下文命令没有结束时，后一行等它；至多等一行，再提交的不接受并说明原因 |
| `kosmo/0.3/F03/T00` D6、`kosmo/0.3/F03/T02` D1 | 只移动光标的按键（含根式、绝对值与分段里收尾的 `)` 与 `,`）不加撤销步 |
| `kosmo/0.3/F04/T00` D1 | 从面板插入上标时选中的内容作底，与键入 `^` 相同。ADR 决策 13 的通则与决策 16 不一，照 16；ADR 只在页首加注记 |
| `kosmo/0.3/F06/T01` D3 | 过宽时缩小的是整个结果 |
| `kosmo/0.3/F07/T01` D3、D4 | 变量改过、又没有精确值的旧条目不能再要更多位数；已知是实数的值不提交极坐标作业 |
| `kosmo/0.3/F07/T02` D4 | 上下文记录到上限时，清除变量不能撤销，执行前先说明 |

其余只影响测试怎样写，或哪一行交付。

**收窄或移走的主要有下列各处。** 旧字面照 ADR 做不到，或自相矛盾，随 OD-U146 一并批准：

- 收窄：`kosmo/0.3/F02/T01` D2（错误只写明是哪一款字体，不说格式）；`kosmo/0.3/F02/T02` D2（下标两种不计）与 D3（总高的下限带容差，到段数上限时除外）；`kosmo/0.3/F03/T00` D4（“同样的结构”改为运算树相同）与 D6（源版本与标识计数器除外，只移动光标的不撤销）；`kosmo/0.3/F03/T02` D1（同样只有改了内容的操作才撤销一步）；`kosmo/0.3/F06/T01` D3（行数只在字号级相同时比）；`kosmo/0.3/F07/T01` D3（有式子可用才提交）与 D4（正负实数不再求模与辐角）；`kosmo/0.3/F07/T02` D4（撤销生效后版本才变大，记录到上限时的清除不能撤销）；`kosmo/0.3/F07/T04` D1（写不下时不存编码）。
- 移走：`fn` 定义的键入、转换与显示由 `kosmo/0.3/F07/T00` D3 移到 `kosmo/0.3/F07/T02` D1，后者的 PR 2 原来就写了键入与提交。`kosmo/0.3/F01/T01` “不含”列的指向随改，不计入 17 行；`kosmo/0.3/F07/T02` 因此收满 3 项跨里程碑移交。

为 ADR 写明的情形补了用例，PR 上限不变。

以后的同类差别：[交付计划](../../../plans/kosmo.md) “任务行与执行”加一条，只管开工时发现、而 ADR 写在任务行之后的；[读法表](../../../docs/governance/task-scoping.md#读法表) TS-06 的 kosmo 一格指向它。

## 旧新对照

没有新增、拆分、取消或改号。`kosmo/0.3/F00/T01` 已经开工，它的分母不变（十一条规则加五条、65,536 字节等数目照旧），开工记录不改。它的批 1 记录（koine#1621）勾了 D3 与 D5，已照 ADR 判过，就是改后的字面，所以不重开，不写 `criteria_reopened`。其余 16 行没有开工。

## 核对

- 脚本重算（护栏 9）：31 行，无环，链深 11，跨里程碑移交最多 3 项，PR 合计 81，都与变更前相同。
- 审查：级 0，1 人 1 轮，看 koine@`226cd495`，结论为要改：中 5、低 10、建议 4。采纳 17 条。不采纳 2 条：`kosmo/0.3/F05/T01` D3 的“前一列与 0.2 相同”与 ADR 不相抵（0.2 的执行键在作业运行时照样提交，只有菜单里的求值是灰的），菜单要不要放开留给它的开工核对；`kosmo/0.3/F02/T01` 的 PR 次序不是字面差别，转给它的会话。原审查者核对改正 1 次（OD-U145），看 koine@`142f304e`，结论通过；另提 3 条低，都采纳：`kosmo/0.3/F07/T02` D4 的清除一句加“这时”，上面的收窄补 3 处，随本次改的拿不准条目由 9 改为 11。报告在工件目录 `kosmo/0.3-line/plan-change-2/review/`
- 告知：krepi、kalyx、kyto、krino 与 koine 的项目会话，写台账 `notice.send`。`kosmo/0.3/F07/T00` D2 与 `kosmo/0.3/F07/T03` D1 两行涉及 kalyx。
