# kalyx 0.3 阶段：当前状态

- 更新时间：2026-12-19（America/Los_Angeles）。
- 范围、依赖、完成判据、阶段门与 [推进队列](../../plans/kalyx-0.3.md#推进队列) 见 [0.3 阶段计划](../../plans/kalyx-0.3.md)；项目总则、等级表与护栏子集见 [kalyx 交付计划](../../plans/kalyx.md)；0.4 起的范围见 [目标全集](../../plans/kalyx-target-scope.md)；0.2 的状态与发现见 [0.2 阶段状态](kalyx-0.2.md)，0.1 的见 [0.1 阶段状态](kalyx-0.1.md)。
- 规则：状态值的含义见 [跟踪约定](../../docs/governance/tracking.md#工作状态与验证结果)，开工、停止与记录规则见 [任务边界与防扩张规则](../../docs/governance/task-scoping.md)。状态行第 4 列不超过 300 个字符，只写判据勾选、批次、阻塞与链接，不写队列位次（以推进队列为准），叙述放在历史记录。里程碑行的工作状态、验证结果与说明由任务行推出，“下一步”每项只写 Task ID、本批判据与剩余预算，写法见 [文档元数据](../../docs/governance/metadata.md#计划与状态页的表)。

0.2 于 2026-12-14 以标签 `v0.2.0`（`kalyx@6678fef`）过门关闭。0.3 于同日实例化（[ADR-0096](../../docs/decisions/0096-kalyx-0.3-instantiation.md)，过程见 [实例化记录](../history/kalyx/2026-12-14-0.3-instantiation.md)）：15 个里程碑、62 个任务（S 1、M 55、L 6），实例化预算 209 个 PR（完整门上限 50 次），计划变更线 313.5，链深 11，只设检查点 `v0.3.0`，即阶段门。形式化工具对照 krepi main 同步一次，同步基线由 `kalyx/0.3/V00/T00` 的开工记录冻结（不早于 `krepi@d6f9a24`），0.3 之内要带入更新的门功能经计划变更追加同步（OD-C36 A1）。活动位数 N 取 3（OD-C40 A2），即初值，本页不设“活动位数”一节。负责人的决定见下文 [已决定](#已决定)（OD-C36–OD-C44），其中 OD-C38 A2–A4 与 OD-C40 A3 不是推荐项：库加精确钉版的摘要包、REPL 单列二进制 crate 用信号包，迭代器与用户函数都有值编码，`approx` 另给十进制行尾字段，required 规则集照 ADR-0096 预先写明的条件授权。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kalyx/0.3/F00 | IN PROGRESS | NOT RUN | 共用类型与决策；6 个任务；T00、T01、T02、T03、T04 COMPLETE；T05 IN PROGRESS |
| kalyx/0.3/F01 | IN PROGRESS | NOT RUN | 数值内核；5 个任务；T00–T03 COMPLETE |
| kalyx/0.3/F02 | PLANNED | NOT RUN | 数值求值入口；3 个任务 |
| kalyx/0.3/F03 | PLANNED | NOT RUN | 值模型与集合值；5 个任务 |
| kalyx/0.3/F04 | IN PROGRESS | NOT RUN | 值编码；3 个任务；T00 COMPLETE |
| kalyx/0.3/F05 | PLANNED | NOT RUN | 会话面一：环境、命令行、集合命令、编码入口与随机流；7 个任务 |
| kalyx/0.3/F06 | PLANNED | NOT RUN | 会话面二：程序、依赖提取与 REPL；5 个任务 |
| kalyx/0.3/F07 | PLANNED | NOT RUN | 收尾：覆盖核对、锁定契约与版本；3 个任务 |
| kalyx/0.3/V00 | COMPLETE | PASS | 同步后的门与分片门；3 个任务；T00–T02 COMPLETE |
| kalyx/0.3/V01 | PLANNED | NOT RUN | 承接一：首个 A3 登记、已有规格的两个目标与项核心规格下一版；3 个任务 |
| kalyx/0.3/V02 | PLANNED | NOT RUN | 承接二：三份规格与它们的精化；6 个任务 |
| kalyx/0.3/V03 | PLANNED | NOT RUN | 数值内核的规格与精化一：X3 包含性与 series summer；2 个任务 |
| kalyx/0.3/V04 | PLANNED | NOT RUN | 数值内核的规格与精化二：binary64 的四个标量核；5 个任务 |
| kalyx/0.3/V05 | PLANNED | NOT RUN | 值模型、集合与值编码的规格与精化；5 个任务 |
| kalyx/0.3/V06 | PLANNED | NOT RUN | 形式化收口；1 个任务 |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kalyx/0.3/F00/T00 | COMPLETE | PASS | D1–D4 全部勾选；kalyx#114 并入 kalyx@c95c3af；预算 S，1 PR，用 1；见 [关闭记录](../history/kalyx/2026-12-17-f00-t00-close.md) |
| kalyx/0.3/F00/T01 | COMPLETE | PASS | D1–D4 全部勾选（D1 827/827、D2 7/7、D3 9/9、D4 3/3）；kalyx#122 并入 kalyx@d4738946（7 待启切片、0 `src/`），冻结 0.3 标注 827 行与差异类别 c1–c18；预算 M，≤2 PR，用 1；见 [关闭记录](../history/kalyx/2026-12-18-f00-t01-close.md) |
| kalyx/0.3/F00/T02 | COMPLETE | PASS | D1–D5 全部勾选；[ADR-0102](../../docs/decisions/0102-kalyx-0.3-value-model-and-encoding.md)（koine#1343）与 kalyx#117 并入 kalyx@928fa14e；预算 M，≤2 PR，用 2；见 [关闭记录](../history/kalyx/2026-12-17-f00-t02-close.md) |
| kalyx/0.3/F00/T03 | COMPLETE | PASS | D1–D4 全部勾选（D1 10/10，D4 38 产生式 / 90 正例 / 95 负例）；[ADR-0103](../../docs/decisions/0103-kalyx-0.3-grammar.md)（koine#1358）与 kalyx#124 并入 kalyx@b745deed；预算 M，≤2 PR，用 2；见 [关闭记录](../history/kalyx/2026-12-18-f00-t03-close.md) |
| kalyx/0.3/F00/T04 | COMPLETE | PASS | D1–D6 全部勾选（10/10、10/10、1/1、2/2、5/5、4/4）；[ADR-0104](../../docs/decisions/0104-kalyx-0.3-numerical-and-random.md)（koine#1384，OD-C56–OD-C60）、kalyx#131 并入 kalyx@3f7fbac3（会签 9 栏）与 kalyx#133 并入 kalyx@28c7fa49（4 契约）；预算 M，≤3 PR，用 3；见 [关闭记录](../history/kalyx/2026-12-19-f00-t04-close.md) |
| kalyx/0.3/F00/T05 | IN PROGRESS | NOT RUN | 已开工（[开工记录](../history/kalyx/2026-12-19-f00-t05-start.md)）：冻结 16 项决定点（D1–D6 分母 16/1/7/8/6/5）；批 1 做会话 ADR、Krepi 会签草案与 Kosmo 告知；预算 M，≤3 PR，用 0 |
| kalyx/0.3/F01/T00 | COMPLETE | PASS | D1–D4 全部勾选（D1 18/18、D4 5/5）；kalyx#119 并入 kalyx@f86d13a4（0 `src/` 改动）；预算 M，≤2 PR，用 1；见 [关闭记录](../history/kalyx/2026-12-17-f01-t00-close.md) |
| kalyx/0.3/F01/T01 | COMPLETE | PASS | D1–D4 全部勾选（4 文件 614 行 + `normalize.rs` + 65 测，复认决定 34，4 偏差清 0，X6 契约首版，两目标本机 PT 0 改写可提取）；kalyx#126 并入 kalyx@180668d7；预算 M，≤3 PR，用 1；见 [关闭记录](../history/kalyx/2026-12-18-f01-t01-close.md) |
| kalyx/0.3/F01/T02 | COMPLETE | PASS | D1–D6 全部勾选（6/6、14/14、68/68、15/15、1024/1024、19/19）；kalyx#136 并入 kalyx@76a7cb9f（4 标量部 + 118 冻结测 + 6 标量夹具 1,053 行启切片 + 68 项公开 API + 两目标本机 PT 0 改写 0 `_native`）；预算 M，≤3 PR，用 1；见 [关闭记录](../history/kalyx/2026-12-19-f01-t02-close.md) |
| kalyx/0.3/F01/T03 | COMPLETE | PASS | D1–D6 全部勾选（1,965 生产行 + 37 冻结测 + 8 RB + 500 随机，3 偏差清 0，LIBM 改名 13 处，D5=0，OD-C55 `4+0+2`，PT 可提取）；kalyx#121/#123/#125 并入 kalyx@4337a28c；预算 M，≤4 PR，用 3；见 [关闭记录](../history/kalyx/2026-12-18-f01-t03-close.md) |
| kalyx/0.3/F01/T04 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/F02/T00 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/F02/T01 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/F02/T02 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/F03/T00 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/F03/T01 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/F03/T02 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/F03/T03 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/F03/T04 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/F04/T00 | COMPLETE | PASS | D1–D5 全部勾选（9/9、9/9、4/4、4/4、3/3）；kalyx#129、kalyx#132 并入 kalyx@c09996d9（sha2 =0.11.1 软后端、`src/digest.rs`、5 KAT+流测、单调用点与 0 探测符号检查、D3 双目标、D5 0 目标 std 路径并告知 krepi）；预算 M，≤2 PR，用 2；见 [关闭记录](../history/kalyx/2026-12-19-f04-t00-close.md) |
| kalyx/0.3/F04/T01 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/F04/T02 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/F05/T00 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/F05/T01 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/F05/T02 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/F05/T03 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/F05/T04 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/F05/T05 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/F05/T06 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/F06/T00 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/F06/T01 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/F06/T02 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/F06/T03 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/F06/T04 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/F07/T00 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/F07/T01 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/F07/T02 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/V00/T00 | COMPLETE | PASS | D1–D6 全部勾选（D1 246/246、D2 42/42、D4 55/55）；kalyx#115、kalyx#116、kalyx#118、kalyx#120 并入 kalyx@fadfddb8（113 照抄 0 差、0 `src/`）；预算 L，≤6 PR，用 4；处置 0.2 6 项发现，登记 CD-68；见 [关闭记录](../history/kalyx/2026-12-17-v00-t00-close.md) |
| kalyx/0.3/V00/T01 | COMPLETE | PASS | D1–D6 全部勾选（4/4、5/5、4/4、6/6、1/1、2/2）；kalyx#127、kalyx#128、kalyx#130 并入 kalyx@97f9f13d，D4 50405118929 VERIFIED（315 项，≤3.66 GiB），关 0.2 分片门、解 CD-68、D6 串行；预算 M，≤3 PR 用 3，完整门 ≤2 用 1；见 [关闭记录](../history/kalyx/2026-12-19-v00-t01-close.md) |
| kalyx/0.3/V00/T02 | COMPLETE | PASS | D1–D6 全部勾选（5/5、9/9、9/9、1/1、6/6、2/2）；OD-C61，kalyx#134、kalyx#135 并入 kalyx@e0554a15（67 OPEN=45@0.3/22@0.4，0.3 声明，0 used_by），收口 50550027229 VERIFIED（315 项，≤3.46 GiB）；预算 M，≤2 PR 用 2，完整门 ≤2 用 1；见 [关闭记录](../history/kalyx/2026-12-19-v00-t02-close.md) |
| kalyx/0.3/V01/T00 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/V01/T01 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/V01/T02 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/V02/T00 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/V02/T01 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/V02/T02 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/V02/T03 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/V02/T04 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/V02/T05 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/V03/T00 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/V03/T01 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/V04/T00 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/V04/T01 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/V04/T02 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/V04/T03 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/V04/T04 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/V05/T00 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/V05/T01 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/V05/T02 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/V05/T03 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/V05/T04 | PLANNED | NOT RUN | 未开工 |
| kalyx/0.3/V06/T00 | PLANNED | NOT RUN | 未开工 |

## 版本检查点

0.3 只有一个检查点，即阶段门 `v0.3.0`，条件见 [0.3 阶段计划](../../plans/kalyx-0.3.md#阶段门)；各任务的进度只看上文的状态行。标签在门满足之后由负责人批准（TS-11），实例化不预先授权。阶段门满足并打标签后，标签列写标签与它指向的提交，收据列链接 koine 的检查点记录。

| 版本（标签） | 标签 | 收据 |
| --- | --- | --- |
| `v0.3.0` | 未打 | — |

krepi 到达预警的条件见 [推进队列](../../plans/kalyx-0.3.md#推进队列)。截至本页更新时未触发：`krepi/0.1/F05/T00`（krepi 推进队列第 81 位）未开工，锁定 `v0.3.0` 的 `krepi/0.1/F06/T01` 在第 89 位。

## 下一步

按 [推进队列](../../plans/kalyx-0.3.md#推进队列) 投影（TS-17），活动位是队列中前 3 个可执行条目，另列活动位之外位次最靠前的 2 个可执行条目。

1. `kalyx/0.3/V01/T00`（活动，未开工）：本批判据待开工记录；剩余预算 M，≤4 PR，用 0，完整门 ≤2，用 0。
2. `kalyx/0.3/F00/T05`（活动，已开工）：批 1，D1、D3、D4、D5；剩余预算 M，≤3 PR，用 0。
3. `kalyx/0.3/F01/T04`（活动，未开工）：本批判据待开工记录；剩余预算 M，≤3 PR，用 0。
4. `kalyx/0.3/V05/T00`（可执行，不在活动位）：本批判据待开工记录；剩余预算 M，≤4 PR，用 0，完整门 ≤2，用 0。
5. `kalyx/0.3/V02/T02`（可执行，不在活动位）：本批判据待开工记录；剩余预算 M，≤4 PR，用 0，完整门 ≤2，用 0。

## 待负责人决定

下列事项需要负责人决定；涉及的任务在决定前停在对应判据（TS-07 第 8 项），agent 不调查替代方案。每项附推荐默认值与受影响的判据（[精简规则](../../plans/kalyx.md#精简规则)）；决定记入 ADR 或计划变更后，从本表删去该行，在下面的“已决定”子表加一行，不在导言中写一句话（[文档元数据](../../docs/governance/metadata.md#计划与状态页的表)）。编号跨版本接续（OD-C01 起），0.3 自 OD-C36 起。0.2 关闭时没有仍未定、要移来的事项（[0.2 阶段状态](kalyx-0.2.md#待负责人决定) 暂无条目）。暂无条目。

| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |
| --- | --- | --- | --- |

### 已决定

| 编号 | 决定日期 | 结论 | 记入 |
| --- | --- | --- | --- |
| OD-C36 | 2026-12-14 | 0.3 实例化中形式化工具的同步 4 题，都取推荐项：A1（同步基线）同步基线由 `kalyx/0.3/V00/T00` 的开工记录冻结当时的 krepi main，ADR 只写下限 `krepi@d6f9a24`，之后要带入 krepi 新合入的门功能经计划变更追加同步；A2（OPEN 再顺延）0.2 登记、同步提交上仍缺门功能的 A3 OPEN 由实例化 ADR 按三类（缺库模型差分、缺前提检查、缺可信基分类）批准顺延到目标全集 0.4，实际清单由 `kalyx/0.3/V00/T02` 列出、经负责人以登号的决定确认后才改承接版本，到 0.4 实例化同步时仍缺的不照此再续、须另立 ADR；A3（门结构）krepi 的门结构全部照用（分道、分片、目标轮次、源码变异、`untranslated` 判定、`formal merge`、`cargo xtask check` 的形式化一步与单独作业）；A4（required 硬门的时点）形式化检查在首个 A3 登记时加入 kalyx 的规则集（授权的方式由 OD-C40 A3 修订）。回答文件 `owner-answers-kalyx-20261214T1452Z.json`（SHA-256 `932e1fca41339cfc4e82584a2422f8af03eb074a0fcf0f25c78e6d35856b832f`） | [ADR-0096](../../docs/decisions/0096-kalyx-0.3-instantiation.md#决策) |
| OD-C37 | 2026-12-14 | 0.3 实例化中覆盖棘轮、库模型、规格下一版与集合搬运 4 题，都取推荐项：A1（覆盖棘轮）只清点 A3 目标模块，只到 A2 的模块留在模块清单与 subset 检查中（修订 ADR-0028 决策 4）；A2（库模型差分与 dyn）0.3 都不补，context-budget 登记时拆为两个目标，依赖库模型与 dyn 的一半照 OD-C36 A2 记 OPEN 到 0.4；A3（A2 规格的下一版）只做项核心（`kalyx/0.3/V01/T02`，承接 CD-26、CD-29、CD-42、CD-46、CD-51），系数域（CD-20，含 CD-21）与多元的尾巴（CD-37）推到目标全集 0.4，CD-20 不移回、解除条件改为 0.4 实例化时排入，素域乘积界 `wordModulus_mul_lt` 由 `kalyx/0.3/V01/T01` 开工时核对；A4（集合的搬运）只搬有 0.3 消费者的部分（`collection.rs` 与 tree、text、operation、display、iteration，`literal.rs` 重新设计），数组、数据表与专门化转换随首个调用者在目标全集 0.5、0.6 搬。回答文件 `owner-answers-kalyx-20261214T1454Z.json`（SHA-256 `c280bac29576e1c643fb63e5a8164f99acdb2ba4762e97a7dad02b5c92232ce1`） | [ADR-0096](../../docs/decisions/0096-kalyx-0.3-instantiation.md#决策) |
| OD-C38 | 2026-12-14 | 0.3 实例化中决策任务、第三方包、值编码与近似值显示 4 题：A1（决策任务）四份、按簇（值模型与编码 `kalyx/0.3/F00/T02`、文法 `kalyx/0.3/F00/T03`、数值与随机 `kalyx/0.3/F00/T04`、会话 `kalyx/0.3/F00/T05`），各交付附候选表的负责人 ADR 与 kalyx 文档 PR（推荐项）；A2（第三方包）库加精确钉版的摘要包、不在 crate 内手写，REPL 放进单列的二进制 crate、引精确钉版的信号包，依赖审计覆盖两处（非推荐项，推荐是库不加）；A3（迭代器与用户函数的值编码）两者都编码，目标全集门 5 的原文不改、不登记例外（非推荐项，推荐是两者都作例外）；A4（近似值的显示）`approx` 的输出在有理端点包络与保证等级之外加十进制近似的行尾字段，该字段属命令入口契约的 krepi 会签清单（非推荐项，推荐是只给有理端点包络）。回答文件 `owner-answers-kalyx-20261214T1458Z.json`（SHA-256 `e965eb8f27d6c6bd0760d475a13d6d57bb666de246480e9c8bba473ab9ae9c4f`） | [ADR-0096](../../docs/decisions/0096-kalyx-0.3-instantiation.md#决策) |
| OD-C39 | 2026-12-14 | 0.3 实例化设计之后的第二次答题第一组 4 题，都取推荐项：A1（规格行拆分）规格行的陈述与证明不分设，规格行整行先于实现行（`kalyx/0.3/V05/T00`、`kalyx/0.3/V05/T02`、`kalyx/0.3/V05/T03`、`kalyx/0.3/V05/T04` 各一行）；A2（OPEN 确认）0.3 首次登记的 A3 目标因 krepi 的门功能未就位要记 OPEN 时由负责人登号确认，四组可并成一次；A3（陈述 PR）一份陈述 PR 可含两个目标，过一次审查与一次批准；A4（决策任务上限）带会签草案的两份决策任务（`kalyx/0.3/F00/T04`、`kalyx/0.3/F00/T05`）PR 上限 3。回答文件 `owner-answers-kalyx-20261214T1821Z.json`（SHA-256 `0a6c78c5d19232e649136654f381f9c7238273ed61daddd0239453542020f60b`） | [ADR-0096](../../docs/decisions/0096-kalyx-0.3-instantiation.md#决策) |
| OD-C40 | 2026-12-14 | 0.3 实例化设计之后的第二次答题第二组 3 题：A1（预算规模）照 62 行、209 个 PR 立预算，1.5 倍为 313.5（推荐项）；A2（活动位数）取 3（推荐项）；A3（规则集授权）预先写明条件授权：`kalyx/0.3/V00/T01` D4 的收口运行结论为 VERIFIED 时，`kalyx/0.3/V01/T00` 的任务会话把同步后的门的 6 项 required 检查加入 kalyx 的规则集、改动前后各读回一次，不另问负责人；授权之外的改动停在 `kalyx/0.3/V01/T00` D4 交负责人；修订 OD-C36 A4 中加入时须负责人授权的一句，加入的时机不变（非推荐项，推荐是不预先授权、到时再问）。回答文件 `owner-answers-kalyx-20261214T1824Z.json`（SHA-256 `1a5b78b015fd6e9ffd711708900fe1e2d08ac43f9d092a63fbe3335f3d465e62`） | [ADR-0096](../../docs/decisions/0096-kalyx-0.3-instantiation.md#决策) |
| OD-C41 | 2026-12-14 | CD-67 的落点（内部核验之后的第三次答题第一组第 2 题，取推荐项）：根盒搜索的存储核算改为增量核算，写进目标全集中移植根盒搜索的那一版（根盒搜索属 I4，在 0.6），在该版的范围说明加“存储核算用增量算法”一条，该版实例化时细化为判据；0.3 不处理，CD-67 记 DEFERRED 并写明解除条件；kalyx 0.2 的实根隔离不改。回答文件 `owner-answers-kalyx-20261214T2159Z.json`（SHA-256 `26f7bad56571dcad5ca3ca5051a8d31309612444bc8ffb64d377e19d831e25cf`），与 OD-C42 同一份 | [ADR-0096](../../docs/decisions/0096-kalyx-0.3-instantiation.md#决策) |
| OD-C42 | 2026-12-14 | 内部核验之后的第三次答题第一组中的 3 题（同组第 2 题登为 OD-C41，本号没有 A2），都取推荐项：A1（六项发现的承接）0.2 状态页的 CD-05、CD-06、CD-07、CD-08、CD-19、CD-40 移回 OPEN，指定由同步任务 `kalyx/0.3/V00/T00` 承接，同步到新的 krepi 基线时逐项写核对结论（CD-06 在 D3，其余在 D4），不增加任务与 PR 上限；A3（专门化转换）冻结树集合的专门化转换（`specialized.rs`）随数据表，在目标全集 0.6 的 M1 搬；A4（0.4 的退出门）目标全集 0.4 一节加第 7 项退出门：承接自 0.3 的 OPEN 的 A3 目标 VERIFIED，其中已再顺延一次的到时仍缺 krepi 的门功能时须另立 ADR，系数域与多元多项式 A2 规格的下一版经审查。回答文件 `owner-answers-kalyx-20261214T2159Z.json`（SHA-256 `26f7bad56571dcad5ca3ca5051a8d31309612444bc8ffb64d377e19d831e25cf`） | [ADR-0096](../../docs/decisions/0096-kalyx-0.3-instantiation.md#决策) |
| OD-C43 | 2026-12-14 | 内部核验之后的第三次答题第二组 4 题，都取推荐项，认可草稿照默认写下的各处：A1（同步的取用形式）ADR-0028 复核条件第 1 条已触发，结论是取用形式不变、仍照抄 krepi 的文件，krepi 对 `Layout` 的形状与门的模块划分的改动登记为新的改写点、在 `kalyx/0.3/V00/T00` 的开工记录冻结，冲突落在改写清单之外、合计超过 1,000 行时停下交负责人（1,000 行是停止线，不是预算）；A2（门 2、6 的读法）目标全集 0.3 的退出门 2、6 门文不改，范围说明中“退出门 2、6 所说的 X5 与集合切片指本版交付的部分”一句是 OD-C37 A4 的后果，不算放宽门，不登记例外；A3（门 7 的口径）krepi 的放行表（`krepi/0.1/F05/T01` D1）未定稿时，照 kalyx 自己的清单核对、把差额清单交 krepi、记录写明“未对照”，即算门 7 的 std 接口一项已满足，定稿后由 kalyx 项目会话补对照一次，对不上按 TS-07 停下交负责人，这一支写进目标全集“锁定契约的口径”一条；A4（其余五处写法）都照草稿：ADR-0096 对 ADR-0024 决策 6 的关系写成“修订”并在 ADR-0024 页首加注记，krepi 交付计划“版本内不再同步”一句由 krepi 之后改、这期间以 ADR-0096 决策 1 与 kalyx 交付计划为准，目标全集各代码的落点括注含定下该代码的决策任务所在的 `kalyx/0.3/F00`，评审分级表的三处调整与“档位”一列，0.2 状态页 CD-11 一行加去向“目标全集 0.4 的 ENG-FORMAL”。回答文件 `owner-answers-kalyx-20261214T2204Z.json`（SHA-256 `bae502578572ba9603def8c2fdfcb2c7c43ff878dbb5b62fb6b432f5feb0e5f3`） | [ADR-0096](../../docs/decisions/0096-kalyx-0.3-instantiation.md#决策) |
| OD-C44 | 2026-12-14 | 级 0 评审之后的第三次答题第三组 2 题，都取推荐项：A1（`check.yml` 的拆分）kalyx 的 `check.yml` 照 krepi 拆分（ADR-0068 决策 1），同步时加 `formal step` 与 `check summary` 两个作业；`check summary` 并进预先授权，加入规则集的 required 检查由 6 项改为 7 项（6 项形式化检查加 `check summary`），条件（`kalyx/0.3/V00/T01` D4 的收口运行结论为 VERIFIED）、执行的任务（`kalyx/0.3/V01/T00` D4）与改动前后的读回不变，修订 OD-C40 A3 中“6 项”的范围；A2（第③类的收窄）保留 ADR-0096 决策 4 的收窄：prime-field 的 u32 核心与 context-budget 的计费核心带基线不放行的 `_native` 公理时不记 OPEN、不再顺延，按 TS-07 停下交负责人，阶段门第 10 项不变。回答文件 `owner-answers-kalyx-20261214T2259Z.json`（SHA-256 `90cc2614f35580a87d1897205d00e9a9f5aec6f279a7be8e39706ff6ac44c3fb`） | [ADR-0096](../../docs/decisions/0096-kalyx-0.3-instantiation.md#决策) |
| OD-C45 | 2026-12-14 | 批准 kalyx 0.3 的实例化与 ADR-0096（实例化 PR 的检查通过之后的一题，“批准，进队合并 (Recommended)”）：0.3 的阶段计划、状态页与 ADR-0096 照 PR 所写生效；PR 在补记这项决定、检查再过之后经合并队列以合并提交合入；合并之后由 kalyx 的项目会话按推进队列开工，开局的活动位是 `kalyx/0.3/V00/T00`、`kalyx/0.3/F00/T00` 与 `kalyx/0.3/F00/T02`。回答文件 `owner-answers-kalyx-20261215T0011Z.json`（SHA-256 `6a62e039ac4b975ddcfe46d5ee91acaa29ae3cae9b423abdcc164f043a26d855`） | [ADR-0096](../../docs/decisions/0096-kalyx-0.3-instantiation.md#执行与证据) |
| OD-C46 | 2026-12-17 | `kalyx/0.3/F00/T02` 批 1 第 1 组 4 题（DP01–DP04，值模型核心与 D2 `dyn` 原型结论），全部选定推荐项 A：A1（DP01）采用静态种类描述符表 + 无 `dyn` 泛型 `Tree<Atom>` 集合核 + 单一隔离非 `subset` 原子适配器，为 `quantity`/`date`/`distribution`/`geometry` 留位且 0.3 不可构造，不动 `Answer` 与 `Outcome` 访问器；A2（DP02）采用值层封闭枚举分派 `ErasedPolynomial`（覆盖 0.3 封闭的 5 个基标量环，D2 原型 Charon/Aeneas 0 错 0 警 0 条 `_native` 公理，未触发停止条件 1，`CoefficientRing`/`CoefficientField` 不变并按 `ADR-0025` ② 复核条件第 3 条记注）；A3（DP03）将 `Boolean` 并入单一 `Truth`，`filter` 谓词遇 `Unknown` 结为 `MathState::Undecided`、非 `Truth` 返 `FaultKind::Unsupported`；A4（DP04）`max_depth` 在字面量解析与 X7 编解码边界强制，运行时构造与迭代链改由 `max_nodes`/`max_storage_bytes`/`max_work` 加显式堆栈界定。回答文件 `artifacts/kalyx/0.3-f00-t02/owner-answers-kalyx-20261217T1411Z.json`（SHA-256 `494cb13495ab0ac465388407a23e48e6be13b25eccaa26b6175cbcfc5aeb4c1f`） | [ADR-0102](../../docs/decisions/0102-kalyx-0.3-value-model-and-encoding.md#决策) |
| OD-C47 | 2026-12-17 | `kalyx/0.3/F00/T02` 批 1 第 2 组 4 题（DP05–DP08，限额映射、`Map` 键序、X7 载体与摘要包选型），全部选定推荐项 A：A1（DP05）`Limits` 维持 9 字段不加第 10 项，21 种冻结子集资源名（39 处）按 R1–R4 精确对到 `InputBytes`/`Work`/`Nodes`/`StorageBytes`（双分量溢出优先报 `Nodes` 否则 `StorageBytes`），会话资源直接共享 `max_nodes` 与 `max_storage_bytes` 统一池；A2（DP06）`Map` 采用独立 1 字节键种类标签（`0x00` Bool < `0x01` Integer < `0x02` Text）加标签优先词典序，`Truth::Unknown` 不可作键（报 `Unsupported`），X7 要求严格升序；A3（DP07）沿用 base-255 自定义字节载体与版本 `0x01`，采用分区不相交 1 字节空间（`0x00..=0xBF` 数据值、`0xC0..=0xCF` 留位报 `Unsupported`、`0xD0..=0xDF` 存储类、`0xE0..=0xEF` 快照、`0xFF` 保留转义）加共享结果枚举不重叠 16 码区间；A4（DP08）选定 SHA-256（`sha2 = "=0.11.1"`，`default-features = false`，宿主 `--cfg sha2_backend="soft"`，裸机 aarch64 自动静态 false，三目标通过、0 探测符号、0 非测试 `std`，已告知 krepi 会话）。回答文件 `artifacts/kalyx/0.3-f00-t02/owner-answers-kalyx-20261217T1412Z.json`（SHA-256 `250343a334916039edea6ffafb954081d54ae978627ce3e63accf31a3cb304c8`） | [ADR-0102](../../docs/decisions/0102-kalyx-0.3-value-model-and-encoding.md#决策) |
| OD-C48 | 2026-12-17 | `kalyx/0.3/F00/T02` 批 1 第 3 组 4 题（DP09–DP12，解码器模糊测试、迭代器/用户函数规范形、`binary64` 显示与解码、值种类总表与 `CD-52`），全部选定推荐项 A：A1（DP09）采用 stable 固定种子结构感知与字节级变异测试套（`tests/` 10,000 次 + `#[ignore]` 100,000 次浸泡，6 类算子）加 `checks/allocation` 计数分配器 2,000 次变异验 0 B 泄漏与峰值限额，0 panic、0 `Internal`；A2（DP10）迭代器编码为剪枝后序阶段 DAG 加游标（省略派生 `forecast`，保留 `0x05 Map`/`0x06 Filter` 阶段标签），用户函数与程序编码为编译后规范 AST 加按 UTF-8 键排序的冻结值捕获（不含源码文本）；A3（DP11）`binary64` P0 显示定为纯整数位模式 `binary64(0x<16-hex>)`（固定 28 B，区分 `+0`/`-0`），不支持主机按纯整数 `u64` 校验照常解码成功；A4（DP12）冻结 `N = 53` 活跃可构造值种类（37 既有 + 16 新增，含 `polynomial` 与 `assumption-scope`）加 4 不可构造留位（共 57 槽位），`CD-52` 保持 `DEFERRED`，D5 仅改 `docs/semantics.md` 规则文字不动 11 列 37 行原表。回答文件 `artifacts/kalyx/0.3-f00-t02/owner-answers-kalyx-20261217T1508Z.json`（SHA-256 `3ab30b6c0749b56f6655d213613fa30722ca6adf63e7592004b78f82d9b3b50e`） | [ADR-0102](../../docs/decisions/0102-kalyx-0.3-value-model-and-encoding.md#决策) |
| OD-C49 | 2026-12-17 | 批准 `ADR-0102` 与 `kalyx/0.3/F00/T02` 批 1 PR（`koine#1343` 在级 0 评审与托管 CI 全量 8/8 通过后的最终批准，A1 选定推荐项 A）：`ADR-0102` 照 PR 所写生效，补记本决定并重过 CI 后经合并队列合入，随即启动批 2（D5 `kalyx` 文档 PR）。同次答题未登号的运维题 A2 同步授权开启第 3 活动位 `kalyx/0.3/F01/T00`。回答文件 `artifacts/kalyx/0.3-f00-t02/owner-answers-kalyx-20261217T1824Z.json`（SHA-256 `6eafd651875aa34eead2535eddab63c766ab19579033e86bde44bedf83b083e7`） | [ADR-0102](../../docs/decisions/0102-kalyx-0.3-value-model-and-encoding.md#执行与证据) |
| OD-C50 | 2026-12-17 | `kalyx/0.3/F00/T03` 批 1 第 1 组 3 题（DP01–DP03，保留记号分配、集合双收与字符串词法），全部选定推荐项 A：A1（DP01）按上下文不相交分配加 `LexMode::{Core,Scope,Extended}` 分域（`[]` 列表、`{}` 集合/程序块、`"` 字符串、值位 `:`、`=` 仅绑定、`:=` 延迟 `fn`、新关键字仅按位置或新起始符号取义，完成 `ADR-0038` 复核且 0 冲突）；A2（DP02）集合括号写法与构造函数双收，`(e)` 保持分组，空 `{}` 归空 Map（空 Record 写 `record()`），Map 支持 `Bool`/`Integer`/`Text` 升序键，P0 规范显示统一用构造函数 `list`/`tuple`/`record`/`map(...)`；A3（DP03）字符串沿用冻结 `casxi-cas` 精确转义集（`\"`/`\\`/`\n`/`\r`/`\t`/`\u{1..6hex}` 标量）、拒原始 Unicode 控制字符 `is_control()`、UTF-8 原样直存不做 NFC/NFD、单记号词法隔离。回答文件 `artifacts/kalyx/0.3-f00-t03/owner-answers-kalyx-20261217T2254Z.json`（SHA-256 `cf507922a8ca9b32245993133d8887b76e24723f31a3a577e9cd242980fdac68`） | [ADR-0103](../../docs/decisions/0103-kalyx-0.3-grammar.md#决策) |
| OD-C51 | 2026-12-17 | `kalyx/0.3/F00/T03` 批 1 第 2 组 4 题（DP04–DP07，程序语法、作用域掩码与用户函数调用表），全部选定推荐项 A：A1（DP04）新增 3 个专用程序顶层起始符号 `fn_input`、`program_input`（`[program] { ... }`）与 `call_input`（`call f(a, b)`），不动既有 7 入口，值位 `fn`/`program`/`call` 保持普通符号；A2（DP05）`;` 为唯一规范语句分隔符（释放 `\|` 留 0.5/0.7）、尾 `return`/`if`、淘汰 `if-zero`（以 `if e == 0` 替代）、冻结无 span 规范 `ProgramBody` AST 骨架供 `F06/T00` 与 `V05/T04` 共用；A3（DP06）`scope_input` 增量支持 `&` 与裸 `!` 性质掩码（如 `x: complex&!real`、`!real`，拒 `!!real`，仅 `LexMode::Scope` 生效，覆全 26 个 `mask_basis` 并消除 `format_scope` 报 `Internal`）；A4（DP07）只读无 `dyn` `UserCallTable`（`name->arity`）传入会话/程序入口（`crate::registry` 零条目）加定义期禁遮蔽全部 5 类内置名（保留名报 `Unsupported`，其余 4 类报 `InvalidBinding`）。回答文件 `artifacts/kalyx/0.3-f00-t03/owner-answers-kalyx-20261217T2255Z.json`（SHA-256 `e3409e917cce6231ad14115cf19e1936fad2cee1b6f171eef8ef958d2d22ed66`） | [ADR-0103](../../docs/decisions/0103-kalyx-0.3-grammar.md#决策) |
| OD-C52 | 2026-12-17 | `kalyx/0.3/F00/T03` 批 1 第 3 组 3 题（DP08–DP10，点号访问、0.4 矩阵留位与新解析入口），全部选定推荐项 A：A1（DP08）0.3 明确不收 `r.field`（走 `col-field`，`lexer` 点号路径零改动），并将 L1/L2/L3 与数字吞点及 0.7 `P2`（`.5`/`1.`/`1e-3`）无冲突词法论证写入 ADR 留路；A2（DP09）0.3 不提出矩阵/向量线性写法，为 0.4 `G0a–G0c` 保持 3 条无冲突留位路径全开（`matrix`/`vector` 构造头、专用起始符号、行分号方括号 `[1, 2; 3, 4]`）且列表 P0 显示 `list(...)` 彻底隔离，批 1 向 `Kosmo 0.2` 发出征询（送审不等答复）；A3（DP10）保留既有 7 入口签名不变加按约定 5 新增 5 个强类型入口（`parse_literal`/`parse_user_function`/`parse_program`/`parse_call`/`parse_with_calls`），`true`/`false` 仅在条件/字面量/程序位为 `Truth`（`input` 仍为符号、`unknown` 无字面量），容器/块平摊深度与节点计费，14,579/14,579 语料原型零漂移。回答文件 `artifacts/kalyx/0.3-f00-t03/owner-answers-kalyx-20261217T2304Z.json`（SHA-256 `ab0fad5d26d4d3dcd69d967b490a8ca589ea4d77984828e577ce92b251ce994c`） | [ADR-0103](../../docs/decisions/0103-kalyx-0.3-grammar.md#决策) |
| OD-C53 | 2026-12-17 | 批准 `ADR-0103` 与 `kalyx/0.3/F00/T03` 批 1 PR（`koine#1358` 在级 0 独立评审与托管 CI 全量 8/8 通过后的最终批准，A1 选定推荐项 A）：`ADR-0103` 照 PR 所写生效，将 `status` 改为 `accepted`、补记本决定并重过 CI 后经合并队列合入，随即并行推进 `F00/T03` 批 2（D4 `kalyx` 文档）、`F01/T03` 批 1 记录（`OD-C54`）与批 2 搬运及 `F00/T01` 批 1 切片登记；同次 A2（不登号）核实 `Kosmo 0.2` 仍为旧项目 Antigravity 会话 `d1ccda96` 且跨项目 `agentapi` 报 `PermissionDenied`（不绕过），按 D3“送审不等答复”照常合入，征询稿 `kosmo-consultation.md`（`882fbe82`）仍留由负责人转交。回答文件 `artifacts/kalyx/0.3-f00-t03/owner-answers-kalyx-20261218T0630Z.json`（SHA-256 `69261549a8c9c239a3e6f95ce694a96a49e7d8979161c2e85f7c61eb9490799d`） | [ADR-0103](../../docs/decisions/0103-kalyx-0.3-grammar.md#执行与证据) |
| OD-C54 | 2026-12-17 | `kalyx/0.3/F01/T03` 批 1（级 2）双强审查后的 2 项正式决定（A1、A2 均选定推荐项）与 1 项不登号运维授权（A3）：A1 本批（级 2 批 1）移除占位变体 `Cap::IterationBound`，仅保留 `Cap::ElementarySeries`（变体数 = 1，固定文本照冻结树）并同步更新 `PORTING.md` 与 `docs/components/errors/contract.md`；A2 修订 D3 中 `src/error.rs` 6 处 `expect(dead_code)` 的批 3 处置口径——删去已有生产调用者的 3 处（`Run`、`settle`、`Cap`），将 `Halt` 处的枚举级属性收窄为字段 `1` 级属性（按级 2 审查），`Cap::message` 与 `evaluation_stop` 保留至 0.6 首个生产调用者，并在批记录记明修订后的 3+1+2 口径；同次不登号的 A3 授权立即开工第 3 活动位 `kalyx/0.3/F00/T01`。回答文件 `artifacts/kalyx/0.3-f01-t03/owner-answers-kalyx-20261218T0505Z.json`（SHA-256 `f097d5c9ba24c98bbc66b803dd879e82e88a94cffe806f3905bf3a0f32040cbc`） | [批 1 记录](../history/kalyx/2026-12-17-f01-t03-batch1.md) |
| OD-C55 | 2026-12-18 | `kalyx/0.3/F01/T03` 批 3（`kalyx#125`）跨厂商双强审查通过后 1 项正式决定（A1，选定推荐项）与 1 项不登号运维授权（A2）：A1 修订 OD-C54 A2，采纳 `src/error.rs` 的 `4+0+2` 纯删除口径（删去 `Cap`、`Halt`、`Run`、`settle` 四处 `expect(dead_code)`，保留 `Cap::message` 与 `evaluation_stop` 两处，因 OD-C54 A1 使 `Cap` 成为单变体 ZST 后 `rustc 1.99.0` 在 `-D warnings` 下对 `Halt::Stop.1` 上的 `expect(dead_code)` 报 `unfulfilled_lint_expectations`），立即 `--no-ff` 并入 `kalyx#125`、本机试提取 `series-summation` 并关闭 `F01/T03`；同次不登号的 A2 授权并行开工新空出的活动位 `kalyx/0.3/F01/T01` 与 `kalyx/0.3/F00/T04`。回答文件 `artifacts/kalyx/0.3-f01-t03/owner-answers-kalyx-20261218T0918Z.json`（SHA-256 `807cf98d7fe44882f91b3bce35092af1d2d88a2d1d2335e0da36dc59fe5aea16`） | [关闭记录](../history/kalyx/2026-12-18-f01-t03-close.md) |
| OD-C56 | 2026-12-18 | `kalyx/0.3/F00/T04` 批 1 第 1/3 轮决定点（DP01–DP04：`approx` 行尾十进制字段、单一精度提升驱动、`CAS-FLOAT-001` 未决项），全部选定推荐项 A：A1（DP01）保持 5 种行不变、采用纯整数与有理数端点算出的中点 ± 半径纯 ASCII 第 9 栏（最近偶舍入中点 + 跨零零吸收 + 2 位向 +∞ 向上舍入半径，不可读回、三入口同字节，顺应 kosmo 首选倾向，发 krepi 会签；细节后由 `OD-C59` 细化）；A2（DP02）泛型 `escalate_precision<T, F>` + 三变体 `AttemptOutcome<T>`（`Done`/`Stop`/`Retry`），结构性禁止 `IterationLimit` 提精度、共用 `&mut Context`，0.3 仅 `approximate` 调用并附 0.6 `sign_at`/`numerical_root`/`numerical_integral` 用法；A3（DP03）采纳 (a) 在 `V04/T01` 与 `V04/T04` 补 `dd-normalized` 规范化义务（保留 `dd-not-normalized` 变异）并保留全量已证阈值 `2^1022` 与 `ab = 0` 或 `abs(ab) >= 2^-916`（绑定 JMP2017 Alg 6 与 MR2022 Alg 8）；A4（DP04）`FP-R05` 非有限输入报 `OutsideDomain`、非有限结果报 `NonFinite` 状态入 `V04/T01` A2 规格、0.3 做 A1 测试、A3 精化归 0.6 `binary64-entries`，`F01/T02` 在 `conversion.rs` 补精确有理 `from_rational_nearest`（RN）及 `ties-to-odd` 负例，原语三故障沿用测试接受。回答文件 `artifacts/kalyx/0.3-f00-t04/owner-answers-kalyx-20261218T1349Z.json`（SHA-256 `3c2746b9b1760102f3c2878a3b5f6493f500b7ebca48a0a25e24fe8c8f77055d`） | [ADR-0104](../../docs/decisions/0104-kalyx-0.3-numerical-and-random.md#决策) |
| OD-C57 | 2026-12-18 | `kalyx/0.3/F00/T04` 批 1 第 2/3 轮决定点（DP05–DP08：`CAS-NUM-001` 四条归属、binary64 公开 API 与夹具归属、LIBM 名字扫描复认、数值 `Evidence` 产生者去向），全部选定推荐项 A：A1（DP05）`CAS-NUM-001` 四条按 `0.3` / `0.5 X3-EVAL` / `0.6 I4` 清晰三分，三框架变异确认移出 `series-summation` 改由 `F01/T04` A1 负例覆盖；A2（DP06）`kalyx::binary64` 公开标量库 API（不增 `OPERATIONS`）与 6 个标量夹具 TSV（1,053 数据行）列格式写入 `docs/components/binary64/contract.md` 并固定，不进 `command/contract.md` 的 krepi 会签清单，衔接 IF-21 第 8 项；A3（DP07）复认 `F01/T03`（`kalyx#125`）落地的 13 处 `enclose_*` 方法改名，保持 `xtask/src/scan.rs` fail-closed 零例外；A4（DP08）0.3 无 `Evidence::NumericEvidence` 公开产生者（近似入口返回 `Guarantee`），首个公开产生者排定为 0.6 `P7` 数值证据源，随 `ADR-0104` 在 `plans/kalyx-target-scope.md` 登记例外（单列于 `F07/T00` D5）并同步改写 `shared-results/contract.md` 两句。回答文件 `artifacts/kalyx/0.3-f00-t04/owner-answers-kalyx-20261218T1653Z.json`（SHA-256 `f4e6a44b51611c33fadad0acfa3275f2094acb6ffa20f9f2e826238c7447866a`） | [ADR-0104](../../docs/decisions/0104-kalyx-0.3-numerical-and-random.md#决策) |
| OD-C58 | 2026-12-18 | `kalyx/0.3/F00/T04` 批 1 第 3/3 轮决定点（DP09–DP10：`mpmath`/DLMF 离线参考文件与许可、M5 随机流生成器/KAT/命令形态）及同轮不登号的第 3 活动位 `kalyx/0.3/V00/T01` 开工授权，全部选定推荐项 A：A1（DP09）钉版 `mpmath==1.3.0`（`mp.dps=80` 离线生成 50 位向外十进制括号 TSV：`mpmath-elementary.tsv` ≥220 行 + `mpmath-registry-random.tsv` ≥110 行，CI 绝不装 Python）加 DLMF 逐行出处 TSV（≥30 行、≥40 位），BSD-3 与 NIST 公共领域（17 U.S.C. § 105）均与公开 MIT 仓库兼容；A2（DP10）crate 内纯 `u32` ARX 自研 ChaCha20（0 依赖、0 `unsafe`、RFC 8439 9 条官方 KAT），公开 `#[non_exhaustive] RandomAlgorithm::ChaCha20`（码 `0x01`）、256 位键 + 64 位计数器 + `Vec<u64>` 分叉路径（`"GEN\0"`/`"FORK"` 域分离）、Lemire 2019 无偏取数 + Fisher–Yates 排列（作用于 `list`）及 4 命令 `rand-stream`/`rand-fork`/`rand-int`/`rand-permute` 复用 `random-stream`/`record`（不改 `ADR-0102` 的 N=53）。回答文件 `artifacts/kalyx/0.3-f00-t04/owner-answers-kalyx-20261218T1920Z.json`（SHA-256 `5be262c4a1f8e8c50766b931b302a954712abac063329837b2644242cae047f3`） | [ADR-0104](../../docs/decisions/0104-kalyx-0.3-numerical-and-random.md#决策) |
| OD-C59 | 2026-12-18 | `kalyx/0.3/F00/T04` D3 Krepi R1 会签须改项 K1/K3/K5(vi) 裁定（A1，选定推荐项 A）与同轮不登号的第 3 活动位 `kalyx/0.3/F04/T00` 开工授权（A2）：A1 细化 `OD-C56` A1，`real-ball` 与 `complex-ball` 恒为 9 栏（含 `ball` 与 `approx`，删去“可选”，`complex-ball` 恒用括号对，不改 `ADR-0102` 的 N=53 与线编码）；`Guarantee`（经 `guarantee_keyword`）与 `method` 回显置入第 6 栏展示后缀，十进制近似保持为第 9 栏；第 9 栏固定舍入规则登为 `public-api.md` 约定 17 例外；随后落实 R2/R3 修订并获 Krepi 0.1 于 `2026-12-18T21:26:05Z` 正式确认会签成立（`<CO-SIGN-DATE> = 2026-12-18`）。回答文件 `artifacts/kalyx/0.3-f00-t04/owner-answers-kalyx-20261218T2028Z.json`（SHA-256 `d617c648b536337cf822ec247e697fe6ad601f9443f614f1be41d11d09f48ead`） | [ADR-0104](../../docs/decisions/0104-kalyx-0.3-numerical-and-random.md#d3-专节krepi-01-正式会签结论s6-承诺与非阻塞建议跟踪) |
| OD-C60 | 2026-12-19 | 批准 `ADR-0104` 与 `kalyx/0.3/F00/T04` 批 1 PR（`koine#1384` 在级 0 R1/R2 独立评审与托管 CI 8/8 通过后的最终批准，A1 选定推荐项）：`ADR-0104` 由 `proposed` 转为 `accepted`、顺修 `kosmo-consultation.md` §一.3 措辞（新 SHA-256 `97e2af8f5980ba97b4293f16bc3c5bec6fc0d89254b1ee7aa4f5b8cb5fd9b109`）后于 `2026-12-19T08:25Z` 由负责人转交 `Kosmo 0.2`（延续 `OD-C53` A2 口径，按 D2 送审不等答复），补记本决定与批 1 记录并重过 CI 后经合并队列合入；同次不登号的运维指示 A2 授权以本账号 Gemini 跑 `F04/T00` 批 1（`kalyx#129`）级 2 第二路跨家族审查，A3 确认 `V00/T01` D6 串行合并结论、提交关闭记录并暂不开工 `V00/T02`。回答文件 `artifacts/kalyx/0.3-f00-t04/owner-answers-kalyx-20261219T0825Z.json`（SHA-256 `c614015ce22b0a9108283145654fa2851693f12caa69669e89b524217f476fbc`） | [ADR-0104](../../docs/decisions/0104-kalyx-0.3-numerical-and-random.md#执行与证据) |
| OD-C61 | 2026-12-19 | `kalyx/0.3/V00/T02` 批 1 再顺延清单与 D4 非三类条目裁定（Q1–Q4 全部选定推荐项，A1–A4）及同次不登号的活动位开工授权（Q5，A5）：A1（Q1）批准 `src/coefficient/prime` 整条（`traits.rs` 计费路径与 `from_integer`）按第②类（缺前提检查 `premises`）加第①类（`from_integer` 缺 `num-bigint` 库模型差分）由 `0.3` 再顺延至 `0.4`（`ENG-FORMAL`）；A2（Q2，选项 A）在 `V00/T02` D3 将 `src/coefficient/prime.rs` 拆为 12 个函数行——6 个 u32 核心函数留 `0.3`（`V01/T01` VERIFIED），6 个 `num-bigint` 构造/素性函数按第①类（`CD-11`）顺延至 `0.4`；A3（Q3，选项 A）在 `V00/T02` D3 将 `src/context.rs` 按清点结果拆为 48 个函数行——33 行留 `0.3`（31 个计费核心函数供 `V02/T03` VERIFIED 加 `Context::fmt` 与 `clone_guard::not_clone`），13 个帧表函数按第①类（缺 `Vec::truncate` 库模型差分）顺延至 `0.4`，2 个 `dyn` 构造器（`Context::new`、`Context::with_observers`）作为 D4 非三类条目（Aeneas 不支持 `dyn` 特性对象，依 ADR-0096 决策 4 ① 与决策 8）经负责人明裁入 `0.4`（`carrier` 写明 `dyn` 适配限制，不记“krepi 工具未就位”）；A4（Q4）确认第③类（`_native` 公理）再顺延为 0 项（`Aeneas.Std.toStr` 已改 `decide +kernel`，5 目标实测 0 条 `_native`），`src/error.rs` 4 条（`V02/T01`）、`src/multivariate/order.rs`（`V01/T00`）与 `src/registry.rs`（`V02/T05`）均维持 `0.3` 不改；同次不登号的运维授权 A5（Q5）批准在两个空闲活动位并行开工 `kalyx/0.3/F00/T05` 与 `kalyx/0.3/F01/T02`（各自开工 PR 合入前状态页仍维持“活动，未开工”）。回答文件 `artifacts/kalyx/0.3-v00-t02/b1/owner-answers-kalyx-20261219T2136Z.json`（SHA-256 `f53e8e82ea1fc30a166c6e8c4eb47c9c026fd710ea5ccdc0a9e4864152662a3f`） | [批 1 记录](../history/kalyx/2026-12-19-v00-t02-batch1.md) |

## 发现登记

执行中发现、不在当前任务冻结清单内的问题登记在此（TS-08），当前任务不处理；归属任务开工时把相关条目纳入开工记录或拒绝。状态、来源与“已处置”子表按 [文档元数据](../../docs/governance/metadata.md#计划与状态页的表) 写：处置过的行移到该子表，不删。编号跨版本接续（CD-01 起），0.3 自 CD-67 起；日期不早于 2026-12-02 的行，“发现”一格以“（高）”或“（中）”开头。0.2 登记、由 0.3 承接的发现仍登在 [0.2 发现登记](kalyx-0.2.md#发现登记)，本页不另登同号行：解除条件由 0.3 实例化满足、负责人指定了承接任务的 11 行照改归 (ii) 在该页移回上表、记 OPEN（CD-05、CD-06、CD-07、CD-08、CD-19、CD-40 由 `kalyx/0.3/V00/T00` 承接，OD-C42 A1；CD-26、CD-29、CD-42、CD-46、CD-51 由 `kalyx/0.3/V01/T02` 承接，OD-C37 A3），由承接任务开工时纳入；该页其余 DEFERRED 的行留在它的“已处置”。暂无条目。

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |

### 已处置

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
| CD-67 | 2026-12-14 | DEFERRED | 0.3 [实例化](../history/kalyx/2026-12-14-0.3-instantiation.md#发现的处置)（义务 L306 的核对） | （中）根盒搜索的存储核算按新算法（增量）重写在目标全集中没有落点。ADR-0024 把“四处结构性低效”的第四处记在 X5 名下，原指冻结树的根盒搜索每加一个节点重算全树（`casxi-cas@f2d2fba:src/nonlinear/certified_roots.rs:817`、`:858`）；kalyx 0.2 没有根盒搜索，实根隔离每步重算整张工作表（`kalyx@6678fef:src/real_roots/sturm.rs:579–607`、`kalyx@6678fef:src/real_roots/complex/isolate.rs:1138–1151`），不是增量核算；0.3 的门 2 照 X5 的四处写，不含这一处 | 0.3 不处理，不属于 0.3 的任何任务与阶段门。负责人 2026-12-14 定（OD-C41，[实例化记录](../history/kalyx/2026-12-14-0.3-instantiation.md#发现的处置)）：写进目标全集中移植根盒搜索的那一版，即 [目标全集](../../plans/kalyx-target-scope.md#06-数值计算) 0.6 的 I4，该版的范围说明已加“存储核算用增量算法”一条；kalyx 0.2 的实根隔离不改。解除条件：目标全集 0.6 实例化时把这一条细化为判据并指定承接任务 | — |
| CD-68 | 2026-12-17 | RESOLVED | `kalyx/0.3/V00/T00` 批 4 复核 | （中）`formal::run::check_package`（`kalyx@fadfddb8:xtask/src/formal/run.rs:971–1013`、`:1469–1515`）读取快照提交的 `guard/crates.txt` 并要求与 `Cargo.lock` 注册表包集合双向精确相等，但 `paths.rs::gate_inputs`（`kalyx@fadfddb8:xtask/src/formal/paths.rs:29–40`）未包含 `guard/crates.txt`，且 `xtask/src/guard.rs`（`kalyx@fadfddb8:xtask/src/guard.rs:24–28`）仅强制 `Cargo.lock` 为 `guard/crates.txt` 的子集；仅向 `guard/crates.txt` 新增未用包名的 PR 会通过必需检查并被 `formal impact` 判为 unaffected，导致后续无关门运行或周检被闭失败归因到错误改动（`kalyx/0.3/V00/T00` 批 4 跨厂商复核 m3）。 | 已由 `kalyx/0.3/V00/T01` 批 1（`kalyx#127` 并入 `kalyx@de4da1ab`）处置：收紧 `xtask/src/guard.rs` 强制根 `Cargo.lock` 与 `guard/crates.txt` 双向精确相等，使必需检查 `guard` 先行拦截未用包名（不偏离冻结 R06 的 `gate_inputs`），见 [关闭记录](../history/kalyx/2026-12-19-v00-t01-close.md)。 | `kalyx/0.3/V00/T01` |
