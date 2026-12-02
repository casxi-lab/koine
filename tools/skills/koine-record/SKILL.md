写 casξ 阶段任务的开工、批次、关闭、停止或决定记录时调用：每种记录用哪个模板、YAML 头与判据行照哪页写、放在哪里，以及阶段状态页要跟着改的几处。

# koine-record：任务记录

这里只有步骤与链接，规则以链接到的页面为准。链接文字是 koine 仓库内的路径，在 koine 的任务 worktree 中打开（读法同 [`tools/skills/koine-line/SKILL.md`](../koine-line/SKILL.md) 开头一段）。记录交给工作流或子代理写时，提示中写什么、交回的结果怎样核对，见 [`docs/governance/tracking.md#一次工作的记录流程`](../../../docs/governance/tracking.md#一次工作的记录流程) 中“工作流与子代理也调用 skill”一条。

## 五种记录都要做的

1. 先取切片：`npm run -s slice -- <任务编号> --data <数据包>`；数据包从哪里来见 [`tools/skills/koine-line/SKILL.md#取上下文`](../koine-line/SKILL.md#取上下文)。记录链接切片里已有的边界与规则，不再复述一遍；整个记录超过 8 KiB 给警告、超过 16 KiB 不通过，长表放进数据文件，运行明细留在 PR，判据、阶段计划或开工记录冻结的读法要求写进记录的照写（[`docs/governance/task-scoping.md#排序与记录`](../../../docs/governance/task-scoping.md#排序与记录) 的 TS-19，写法见 [`docs/governance/metadata.md#历史记录`](../../../docs/governance/metadata.md#历史记录) 的“体量”一段）。
2. 文件放在 `progress/history/<项目>/`，文件名以记录日期开头；日期的写法见 [`docs/governance/metadata.md#引用的写法`](../../../docs/governance/metadata.md#引用的写法)；标题照所用的模板，批次、关闭、停止与决定记录的文件名结尾见批次记录模板中的表，开工记录的结尾仓库中只有例子（上面所链的引用写法表中“文档”一行）。
3. YAML 头的种类与各键：[`docs/governance/metadata.md#历史记录`](../../../docs/governance/metadata.md#历史记录)；批次、关闭、停止与决定记录的判据行：[`docs/governance/metadata.md#批次记录`](../../../docs/governance/metadata.md#批次记录)。
4. 记录写好后改阶段状态页：该任务的一行与“下一步”（限长与投影见第 1 步链接的那一节的 TS-19、TS-17，各项目的读法见 [`tools/skills/koine-line/SKILL.md#选任务`](../koine-line/SKILL.md#选任务) 第 6 步），以及发现登记与待负责人决定两张表的写法（[`docs/governance/metadata.md#计划与状态页的表`](../../../docs/governance/metadata.md#计划与状态页的表)）；状态值是什么意思，见 [`docs/governance/tracking.md#工作状态与验证结果`](../../../docs/governance/tracking.md#工作状态与验证结果)。改完“下一步”，先在分支上提交，再在改好的 worktree 上重做数据包，看有没有诊断 `active-slot-mismatch`（查询命令见 [`atlas/README.md#use`](../../../atlas/README.md#use)；`--worktree` 读哪些文件、历史到哪个提交为止，见同一节讲它的一段）：koine 照 [`docs/governance/task-scoping.md#读法表`](../../../docs/governance/task-scoping.md#读法表) 中 koine 一列 TS-17 一格的末句，kalyx 照 [`plans/kalyx.md#任务行与执行`](../../../plans/kalyx.md#任务行与执行) 中“活动位核对”一条，krepi 照 [`plans/krepi.md#任务行与执行`](../../../plans/krepi.md#任务行与执行) 中的同名一条；kosmo、kyto 要不要这样核对，仓库中还没有权威页，各线的登记是 [`progress/projects/kosmo-0.1.md#发现登记`](../../../progress/projects/kosmo-0.1.md#发现登记) 的 UD-73 与 [`progress/projects/kyto-0.1.md#发现登记`](../../../progress/projects/kyto-0.1.md#发现登记) 的 MD-29。
5. 检查与提交：[`CONTRIBUTING.md#提交前检查`](../../../CONTRIBUTING.md#提交前检查) 与 [`CONTRIBUTING.md#提交信息`](../../../CONTRIBUTING.md#提交信息)；一批之内跑哪些检查，见 [`docs/governance/task-scoping.md#开工与执行`](../../../docs/governance/task-scoping.md#开工与执行) 的 TS-10 与第 4 步所说的各项目读法。提交说明与 PR 正文的署名，见项目组的 `~/Documents/Repository/projects/calculator/AGENTS.md`（“会话规则”一节中“不加 AI 署名”一条，不在仓库中）。

## 开工记录

6. 开工之前核对依赖、活动位与“没有开工记录就不开工”这几项：TS-06（[`docs/governance/task-scoping.md#开工与执行`](../../../docs/governance/task-scoping.md#开工与执行)）与 TS-17（第 1 步链接的那一节）。
7. 复制 [`templates/task-start.md`](../../../templates/task-start.md)；`baseline`、`denominators` 与 `context` 几个键照 [`docs/governance/metadata.md#开工记录`](../../../docs/governance/metadata.md#开工记录)。
8. 按模板各节冻结判据的细化、分母清单、不含、预算与批次、本任务自己的停止条件（[`docs/governance/task-scoping.md#开工与执行`](../../../docs/governance/task-scoping.md#开工与执行) 的 TS-06）；krepi 的“预算与批次”另照 [`plans/krepi.md#任务行与执行`](../../../plans/krepi.md#任务行与执行) 中“规模上限的读法”一条；要问负责人的先问，回答写进记录（问法见下面“决定记录”第 20 步）。
9. 状态页上该任务改为 IN PROGRESS（[`docs/governance/tracking.md#工作状态与验证结果`](../../../docs/governance/tracking.md#工作状态与验证结果)），“下一步”写这一批的判据与剩余预算。

## 批次记录

10. 复制 [`templates/batch-record.md`](../../../templates/batch-record.md)，`kind` 写 `batch`；一批是一个 PR、一个 Task ID（[`docs/governance/task-scoping.md#开工与执行`](../../../docs/governance/task-scoping.md#开工与执行) 的 TS-09）。上一份记录（开工记录或上一批）的 PR 还没合并时能不能开这一批，见 [`docs/governance/tracking.md#一次工作的记录流程`](../../../docs/governance/tracking.md#一次工作的记录流程) 中“一份记录合并后再开下一批”一条。
11. 判据行写这一批勾了哪几条，或写第几次没有勾；推进了计数型判据就写 `criteria_progress`（[`docs/governance/metadata.md#批次记录`](../../../docs/governance/metadata.md#批次记录)）。还没勾的判据、留给下一批的事与剩下的预算，写在记录的哪一节，见批次记录模板（[`templates/batch-record.md#剩余判据与下一批`](../../../templates/batch-record.md#剩余判据与下一批)）。
12. 冻结清单以外新看到的问题，这个任务不处理，先按 TS-08 分级（[`docs/governance/task-scoping.md#开工与执行`](../../../docs/governance/task-scoping.md#开工与执行)）：高、中级登记进状态页的发现登记，“发现”一格以“（高）”或“（中）”开头，编号写进 YAML 头的 `findings`；低级只在记录的“发现”一条写一行、以“（低）”开头，不编号。
13. 已经连续两批既没勾判据、也没推进计数型判据：改写停止记录（[`docs/governance/task-scoping.md#开工与执行`](../../../docs/governance/task-scoping.md#开工与执行) 的 TS-07 第 2 项）。

## 关闭记录

14. 仍用批次记录模板（[`templates/batch-record.md`](../../../templates/batch-record.md)），`kind` 写 `close` 并加 `closes`；每条判据都满足才关闭，还有 NOT RUN 的判据不能关闭（[`docs/governance/task-scoping.md#开工与执行`](../../../docs/governance/task-scoping.md#开工与执行) 的 TS-11）。
15. 状态页：任务一行改为 COMPLETE 并写验证结果（[`docs/governance/tracking.md#工作状态与验证结果`](../../../docs/governance/tracking.md#工作状态与验证结果)）；里程碑一行的说明跟着改；“下一步”换成下一个可执行的条目。

## 停止记录

16. 对照 [`docs/governance/task-scoping.md#开工与执行`](../../../docs/governance/task-scoping.md#开工与执行) 中 TS-07 的各项判断是不是要停；koine 的读法见 [`docs/governance/task-scoping.md#读法表`](../../../docs/governance/task-scoping.md#读法表) 的 koine 一列，其他项目见各自交付计划的“任务行与执行”。
17. 仍用批次记录模板（[`templates/batch-record.md`](../../../templates/batch-record.md)），`kind` 写 `stop`，写清已勾与剩下的判据、受阻的原因与不超过 3 个处置选项。
18. 状态页记 BLOCKED，写明依据与解除条件（[`docs/governance/task-scoping.md#排序与记录`](../../../docs/governance/task-scoping.md#排序与记录) 的 TS-18），然后结束这次工作。负责人只是叫暂停一下时不写这份记录，见 [`tools/skills/koine-line/SKILL.md#停下`](../koine-line/SKILL.md#停下)。

## 决定记录

19. 负责人在任务进行中作了决定时写：仍用批次记录模板（[`templates/batch-record.md`](../../../templates/batch-record.md)），`kind` 写 `decision`，`adrs` 写这次的 ADR。
20. 问负责人的方式：koine 照 [`plans/koine.md#任务行与执行`](../../../plans/koine.md#任务行与执行) 中“决策任务”一条；kalyx、kosmo、kyto 照各自交付计划“精简规则”中“负责人问题”一条（[`plans/kalyx.md#精简规则`](../../../plans/kalyx.md#精简规则)）；要负责人作选型的，照 TS-07 第 8 项登进状态页的待负责人决定表。
21. 决定改了计划，或要写成 ADR：调用 `koine-plan-change`（[`tools/skills/koine-plan-change/SKILL.md`](../koine-plan-change/SKILL.md)）。
