# kyto 0.1 阶段：当前状态（由台账生成，非权威）

- 由台账生成，非权威：由台账代理从台账的事件渲染，与状态页同格式（koine/0.3/A05/T02）；项目切换之前与回退之后以 git 上的状态页为准，链接指向 koine 的 main。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kyto/0.1/H00 | COMPLETE | PASS | HIL 首版；4 个任务；T00–T03 COMPLETE |
| kyto/0.1/H01 | PLANNED | NOT RUN | HIL 输入注入与显示采集（第一段）；2 个任务 |
| kyto/0.1/E00 | IN PROGRESS | NOT RUN | 两族产品屏、键盘与电源的比较与选型；5 个任务；T00–T04 BLOCKED |
| kyto/0.1/M00 | IN PROGRESS | NOT RUN | 工具与结构草模；3 个任务；T00 COMPLETE；T01 IN PROGRESS |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kyto/0.1/H00/T00 | PLANNED | NOT RUN | D1–D6 勾选；kyto #5–#8（main `76c4796`）；PR 用 4/4；[开工](../../progress/history/kyto/2026-11-12-h00-t00-start.md)、[批 1](../../progress/history/kyto/2026-11-13-h00-t00-batch1.md)、[批 2](../../progress/history/kyto/2026-11-13-h00-t00-batch2.md)、[批 3](../../progress/history/kyto/2026-11-13-h00-t00-batch3.md)、[关闭](../../progress/history/kyto/2026-11-13-h00-t00-close.md) |
| kyto/0.1/H00/T01 | PLANNED | NOT RUN | D1–D6 勾选；kyto #9–#11（main `227816c`）；PR 用 3/3；[开工](../../progress/history/kyto/2026-11-13-h00-t01-start.md)、[批 1](../../progress/history/kyto/2026-11-13-h00-t01-batch1.md)、[批 2](../../progress/history/kyto/2026-11-13-h00-t01-batch2.md)、[关闭](../../progress/history/kyto/2026-11-13-h00-t01-close.md) |
| kyto/0.1/H00/T02 | PLANNED | NOT RUN | D1–D6 勾选；kyto #12、#13、#16，ktema #3；PR 用 4/4；[开工](../../progress/history/kyto/2026-11-13-h00-t02-start.md)、[批 1](../../progress/history/kyto/2026-11-13-h00-t02-batch1.md)、[批 2](../../progress/history/kyto/2026-11-14-h00-t02-batch2.md)、[停止](../../progress/history/kyto/2026-11-15-h00-t02-stop.md)、[关闭](../../progress/history/kyto/2026-11-21-h00-t02-close.md) |
| kyto/0.1/H00/T03 | PLANNED | NOT RUN | D1–D6 勾选；kyto #17（main `855423c`）、ktema #4（main `26b29a1`），实机运行 6 次的收据在 ktema；PR 用 2/3；[开工](../../progress/history/kyto/2026-11-21-h00-t03-start.md)、[批 1](../../progress/history/kyto/2026-11-21-h00-t03-batch1.md)、[批 2](../../progress/history/kyto/2026-11-21-h00-t03-batch2.md)、[关闭](../../progress/history/kyto/2026-11-21-h00-t03-close.md) |
| kyto/0.1/H01/T00 | PLANNED | NOT RUN | 未开工；注入器与采集设备的比较与选型（两种板型通用）；验收依赖 `kyto/0.1/H00/T00`；设备采购由选型 ADR 写明是否授权 |
| kyto/0.1/H01/T01 | PLANNED | NOT RUN | 未开工；注入与采集的设备抽象与模拟设备（A0）；验收依赖 `kyto/0.1/H01/T00` |
| kyto/0.1/E00/T00 | BLOCKED | NOT RUN | D1–D4 勾选；[提案](../../docs/proposals/kyto-screen-landscape.md)及两份补充；PR 用 3/4；D5 等横握形态 ADR 合入，不在活动位；[开工](../../progress/history/kyto/2026-11-14-e00-t00-start.md)、[停止](../../progress/history/kyto/2026-11-14-e00-t00-stop.md)、[批 2](../../progress/history/kyto/2026-11-22-e00-t00-batch2.md)、[批 3](../../progress/history/kyto/2026-12-02-e00-t00-stop.md) |
| kyto/0.1/E00/T01 | BLOCKED | NOT RUN | D1–D4 勾选；[提案](../../docs/proposals/kyto-keyboard-landscape.md)及其补充；PR 用 2/3；D5 等横握形态 ADR 合入，不在活动位；[开工](../../progress/history/kyto/2026-11-14-e00-t01-start.md)、[停止](../../progress/history/kyto/2026-11-15-e00-t01-stop.md)、[批 2](../../progress/history/kyto/2026-12-10-e00-t01-stop.md) |
| kyto/0.1/E00/T02 | BLOCKED | NOT RUN | D1–D4 勾选；[提案](../../docs/proposals/kyto-power.md)；PR 用 2/4；D5 等两族形态 ADR 合入，不在活动位；[开工](../../progress/history/kyto/2026-11-15-e00-t02-start.md)、[批 1](../../progress/history/kyto/2026-11-15-e00-t02-stop.md)、[计划变更](../../progress/history/kyto/2026-11-19-e00-t02-pouch-plan-change.md)、[批 2](../../progress/history/kyto/2026-11-22-e00-t02-stop.md) |
| kyto/0.1/E00/T03 | BLOCKED | NOT RUN | D1–D4 勾选；[提案](../../docs/proposals/kyto-screen-clamshell.md) koine#498（main `1b4fa24a`）；PR 用 1/2；D5 等翻盖形态 ADR（`kyto/0.1/M00/T02` D4）合入，不在活动位；[开工](../../progress/history/kyto/2026-11-18-e00-t03-start.md)、[停止记录](../../progress/history/kyto/2026-11-18-e00-t03-stop.md) |
| kyto/0.1/E00/T04 | BLOCKED | NOT RUN | D1–D4 勾选；[提案](../../docs/proposals/kyto-keyboard-clamshell.md) koine#500（main `e96a6dbb`）；PR 用 1/2；D5 等翻盖形态 ADR 合入，不在活动位；D6 含 MD-18、MD-25 的两句；[开工](../../progress/history/kyto/2026-11-18-e00-t04-start.md)、[停止记录](../../progress/history/kyto/2026-11-18-e00-t04-stop.md) |
| kyto/0.1/M00/T00 | PLANNED | NOT RUN | D1–D6 勾选；kyto #14（main `2736a16`）；PR 3/4；[开工](../../progress/history/kyto/2026-11-15-m00-t00-start.md)、[批 1](../../progress/history/kyto/2026-11-15-m00-t00-batch1.md)、[批 2](../../progress/history/kyto/2026-11-15-m00-t00-batch2.md)、[决策](../../progress/history/kyto/2026-11-15-m00-t00-decision.md)、[关闭](../../progress/history/kyto/2026-11-15-m00-t00-close.md) |
| kyto/0.1/M00/T01 | PLANNED | NOT RUN | D1、D2 勾选；[提案](../../docs/proposals/kyto-form-landscape.md)（批 2 koine#1174）；PR 用 2/4；[开工](../../progress/history/kyto/2026-11-19-m00-t01-start.md)、[批 1](../../progress/history/kyto/2026-11-22-m00-t01-batch1.md)、[停止](../../progress/history/kyto/2026-11-23-m00-t01-stop.md)、[批 2](../../progress/history/kyto/2026-12-11-m00-t01-batch2.md) |
| kyto/0.1/M00/T02 | PLANNED | NOT RUN | 未开工；翻盖形态；D1 所等的翻盖产品屏、翻盖键盘与电源三份提案都已合入（电源的软包补充 koine#598）；D3 的纸模由负责人或其指定的人制作；开工记录处置 ADR-0050 决策 5 与 kosmo 像素宽高比的输入 |

## 待负责人决定

| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |
| --- | --- | --- | --- |

### 已决定

| 编号 | 决定日期 | 结论 | 记入 |
| --- | --- | --- | --- |
| OD-M02 | 2026-11-15 | 推荐项：工具链取 KiCad 10.0.8 与 build123d 0.13.0（组合 3）；四项规则照提案的推荐默认，含补充改写的版本固定；试跑与 ADR-0047 决策 3 不同的两处照实记录，不补 | [ADR-0048](../../docs/decisions/0048-kyto-cad-toolchain.md)；[决策记录](../../progress/history/kyto/2026-11-15-m00-t00-decision.md)：`kyto/0.1/M00/T00` D5 |

## 发现登记

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |

### 已处置

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
