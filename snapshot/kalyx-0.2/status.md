# kalyx 0.2 阶段：当前状态（由台账生成，非权威）

- 由台账生成，非权威：由台账代理从台账的事件渲染，与状态页同格式（koine/0.3/A05/T02）；项目切换之前与回退之后以 git 上的状态页为准，链接指向 koine 的 main。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kalyx/0.2/F00 | COMPLETE | PASS | 基座：全量向量、两项决策与输出规则；4 个任务；T00–T03 COMPLETE |
| kalyx/0.2/F01 | COMPLETE | PASS | 项核心扩展、函数注册表与证据类型；5 个任务；T00–T04 COMPLETE |
| kalyx/0.2/F02 | COMPLETE | PASS | 函数表达式；6 个任务；T00–T05 COMPLETE |
| kalyx/0.2/F03 | COMPLETE | PASS | 系数域：整数、素域与多项式环；7 个任务；T00–T06 COMPLETE |
| kalyx/0.2/F04 | COMPLETE | PASS | 有理数域上的精确代数；3 个任务；T00–T02 COMPLETE |
| kalyx/0.2/F05 | COMPLETE | PASS | 数域与 Completeness 类型；2 个任务；T00、T01 COMPLETE |
| kalyx/0.2/F06 | IN PROGRESS | NOT RUN | 实根与代数数；4 个任务；T00–T02 COMPLETE |
| kalyx/0.2/F07 | COMPLETE | PASS | 不等式；1 个任务；T00 COMPLETE |
| kalyx/0.2/F08 | PLANNED | NOT RUN | 0.2 收尾：差异接受、冻结清单与版本号；1 个任务 |
| kalyx/0.2/V00 | IN PROGRESS | NOT RUN | 证明工程：照抄的门、校准与 A3 结论；3 个任务；T00、T01 COMPLETE |
| kalyx/0.2/V01 | COMPLETE | PASS | 项核心规范形的规格；1 个任务；T00 COMPLETE |
| kalyx/0.2/V02 | COMPLETE | PASS | 系数域与单变量多项式的规格；2 个任务；T00、T01 COMPLETE |
| kalyx/0.2/V03 | COMPLETE | PASS | 多元多项式与单项式序的规格；1 个任务；T00 COMPLETE |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kalyx/0.2/F00/T00 | PLANNED | NOT RUN | D1–D6 勾选；kalyx #22、#25、#28（main `2e3b859`），CI 42977286607；PR 用 3/4；切片已启用 2、待启用 13；[开工](../../progress/history/kalyx/2026-11-08-f00-t00-start.md)、[结案](../../progress/history/kalyx/2026-11-10-f00-t00-close.md) |
| kalyx/0.2/F00/T01 | PLANNED | NOT RUN | D1–D5 勾选；[ADR-0038](../../docs/decisions/0038-kalyx-grammar-requests-and-output-lines.md)（krepi 会签成立）、kalyx #30（main `0cd7971`）；PR 用 2/2；[开工](../../progress/history/kalyx/2026-11-10-f00-t01-start.md)、[批 1](../../progress/history/kalyx/2026-11-11-f00-t01-batch1.md)、[结案](../../progress/history/kalyx/2026-11-11-f00-t01-close.md) |
| kalyx/0.2/F00/T02 | PLANNED | NOT RUN | D1–D5 勾选；[ADR-0037](../../docs/decisions/0037-kalyx-term-core-extension-and-algebraic-numbers.md)、kalyx #27（main `0e54a1b`）；PR 用 2/2；[开工](../../progress/history/kalyx/2026-11-10-f00-t02-start.md)、[结案](../../progress/history/kalyx/2026-11-10-f00-t02-close.md) |
| kalyx/0.2/F00/T03 | PLANNED | NOT RUN | D1–D6 勾选；kalyx #39、#40（main `40eeafa`），CI 43515774602；PR 用 2/3；登记 CD-17；[开工](../../progress/history/kalyx/2026-11-13-f00-t03-start.md)、[批 1](../../progress/history/kalyx/2026-11-13-f00-t03-batch1.md)、[结案](../../progress/history/kalyx/2026-11-13-f00-t03-close.md) |
| kalyx/0.2/F01/T00 | PLANNED | NOT RUN | D1–D4 勾选；kalyx #29（main `fcda051`），CI 42993859154；PR 用 1/1；[开工](../../progress/history/kalyx/2026-11-10-f01-t00-start.md)、[结案](../../progress/history/kalyx/2026-11-11-f01-t00-close.md) |
| kalyx/0.2/F01/T01 | PLANNED | NOT RUN | D1–D6 勾选；kalyx #35（main `40e8716`），CI 43355763926；PR 用 1/3；[开工](../../progress/history/kalyx/2026-11-12-f01-t01-start.md)、[结案](../../progress/history/kalyx/2026-11-12-f01-t01-close.md) |
| kalyx/0.2/F01/T02 | PLANNED | NOT RUN | D1–D4 勾选；kalyx #36（main `414dfaf`），CI 43362745103；PR 用 1/1；CD-15 扩为 28 项、CD-16；[开工](../../progress/history/kalyx/2026-11-12-f01-t02-start.md)、[结案](../../progress/history/kalyx/2026-11-12-f01-t02-close.md) |
| kalyx/0.2/F01/T03 | PLANNED | NOT RUN | D1–D6 勾选；kalyx #57、#59、#61、#64（main `dc22356`），CI 46748326990；PR 用 4/4；含 0.1 的 [CD-01](../../progress/projects/kalyx-0.1.md#发现登记) 的修正；OD-C15；登记 CD-53、CD-54；[开工](../../progress/history/kalyx/2026-11-30-f01-t03-start.md)、[批 3](../../progress/history/kalyx/2026-12-01-f01-t03-batch3.md)、[结案](../../progress/history/kalyx/2026-12-01-f01-t03-close.md) |
| kalyx/0.2/F01/T04 | PLANNED | NOT RUN | D1–D4 勾选；kalyx#76、kalyx#77（main `72f93bf`），收口 47585642649；PR 用 2/3；[开工](../../progress/history/kalyx/2026-12-05-f01-t04-start.md)、[批 1](../../progress/history/kalyx/2026-12-05-f01-t04-batch1.md)、[结案](../../progress/history/kalyx/2026-12-05-f01-t04-close.md) |
| kalyx/0.2/F02/T00 | PLANNED | NOT RUN | D1–D6 勾选；kalyx#78、kalyx#79、kalyx#80、kalyx#81（kalyx@a5c78a5），收口 47637393412；PR 用 4/5；OD-C19；登记 CD-60–CD-65；[开工](../../progress/history/kalyx/2026-12-05-f02-t00-start.md)、[批 3](../../progress/history/kalyx/2026-12-06-f02-t00-batch3.md)、[结案](../../progress/history/kalyx/2026-12-06-f02-t00-close.md) |
| kalyx/0.2/F02/T01 | PLANNED | NOT RUN | D1–D6 勾选；kalyx#85、kalyx#86（kalyx@0399c56），收口 47910107695；PR 用 2/4；OD-C21；[开工](../../progress/history/kalyx/2026-12-07-f02-t01-start.md)、[批 1](../../progress/history/kalyx/2026-12-07-f02-t01-batch1.md)、[结案](../../progress/history/kalyx/2026-12-07-f02-t01-close.md) |
| kalyx/0.2/F02/T02 | PLANNED | NOT RUN | D1–D4 勾选；kalyx#100、kalyx#101（kalyx@6932573c），main CI 48808129026；PR 用 2/3；OD-C30；[开工](../../progress/history/kalyx/2026-12-11-f02-t02-start.md)、[批 1](../../progress/history/kalyx/2026-12-11-f02-t02-batch1.md)、[结案](../../progress/history/kalyx/2026-12-11-f02-t02-close.md) |
| kalyx/0.2/F02/T03 | PLANNED | NOT RUN | D1–D5 勾选；kalyx#92、kalyx#93（kalyx@aa72bb1a），收口 48235833113；PR 用 2/3；OD-C26；[开工](../../progress/history/kalyx/2026-12-08-f02-t03-start.md)、[批 1](../../progress/history/kalyx/2026-12-08-f02-t03-batch1.md)、[结案](../../progress/history/kalyx/2026-12-08-f02-t03-close.md) |
| kalyx/0.2/F02/T04 | PLANNED | NOT RUN | D1–D5 勾选；kalyx#94、kalyx#95（kalyx@9776c509），收口 48706816357；PR 用 2/3；OD-C27；[开工](../../progress/history/kalyx/2026-12-09-f02-t04-start.md)、[批 1](../../progress/history/kalyx/2026-12-09-f02-t04-batch1.md)、[结案](../../progress/history/kalyx/2026-12-10-f02-t04-close.md) |
| kalyx/0.2/F02/T05 | PLANNED | NOT RUN | D1–D4 勾选；kalyx#97（kalyx@cfc9dc33），main CI 48747374796；PR 用 1/2；OD-C29；[开工](../../progress/history/kalyx/2026-12-10-f02-t05-start.md)、[结案](../../progress/history/kalyx/2026-12-11-f02-t05-close.md) |
| kalyx/0.2/F03/T00 | PLANNED | NOT RUN | D1–D6 勾选；kalyx #32、#33、#34（main `28738af`），CI 43152223605；PR 用 3/3；含 0.1 的 [CD-03](../../progress/projects/kalyx-0.1.md#发现登记)；[开工](../../progress/history/kalyx/2026-11-11-f03-t00-start.md)、[批 1](../../progress/history/kalyx/2026-11-11-f03-t00-batch1.md)、[结案](../../progress/history/kalyx/2026-11-11-f03-t00-close.md) |
| kalyx/0.2/F03/T01 | PLANNED | NOT RUN | D1–D4 勾选；kalyx #31（main `142397d`），CI 43133742494；PR 用 1/2；[开工](../../progress/history/kalyx/2026-11-11-f03-t01-start.md)、[结案](../../progress/history/kalyx/2026-11-11-f03-t01-close.md) |
| kalyx/0.2/F03/T02 | PLANNED | NOT RUN | D1–D4 勾选；kalyx #37、#38（main `f715039`），CI 43411128343；PR 用 2/2；[开工](../../progress/history/kalyx/2026-11-12-f03-t02-start.md)、[计划变更](../../progress/history/kalyx/2026-11-12-f03-t02-plan-change.md)、[批 1](../../progress/history/kalyx/2026-11-13-f03-t02-batch1.md)、[结案](../../progress/history/kalyx/2026-11-13-f03-t02-close.md) |
| kalyx/0.2/F03/T03 | PLANNED | NOT RUN | D1–D4 勾选；kalyx #49（main `af0d54d`），CI 43810127152、43812817840；PR 用 1/1；[开工](../../progress/history/kalyx/2026-11-15-f03-t03-start.md)、[结案](../../progress/history/kalyx/2026-11-15-f03-t03-close.md) |

## 待负责人决定

| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |
| --- | --- | --- | --- |

### 已决定

| 编号 | 决定日期 | 结论 | 记入 |
| --- | --- | --- | --- |

## 发现登记

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |

### 已处置

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
