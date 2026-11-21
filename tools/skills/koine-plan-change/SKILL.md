改 casξ 的阶段计划（任务行、判据、分母、推进队列、预算、拆分、取消或实例化）或写 ADR 时调用：计划变更记录与 ADR 各照哪个模板、哪一页写，谁批准，同一个 PR 里还要改什么。

# koine-plan-change：计划变更与 ADR

这里只有步骤与链接，规则以链接到的页面为准。链接文字是 koine 仓库内的路径，在 koine 的任务 worktree 中打开（读法同 [`tools/skills/koine-line/SKILL.md`](../koine-line/SKILL.md) 开头一段）。

## 计划变更

1. 先看是不是非走计划变更不可：要扩大冻结的分母或增改判据（[`docs/governance/task-scoping.md#开工与执行`](../../../docs/governance/task-scoping.md#开工与执行) 的 TS-06 与 TS-07 第 3 项）、要细化纲要行（[`docs/governance/task-scoping.md#任务行`](../../../docs/governance/task-scoping.md#任务行) 的 TS-04）、触发条件要新建任务行（[`docs/governance/task-scoping.md#范围归属`](../../../docs/governance/task-scoping.md#范围归属) 的 TS-16）、负责人决定新建任务行（新增的任务行由计划变更记录登记，见 [`docs/governance/metadata.md#历史记录`](../../../docs/governance/metadata.md#历史记录) 种类表下面第一段），或要在推进队列中插入条目（这条线阶段计划“推进队列”一节的导言，如 [`plans/koine-0.1.md#推进队列`](../../../plans/koine-0.1.md#推进队列)）。
2. 每个受影响的任务都取一次切片：`npm run -s slice -- <任务编号> --data <数据包>`（数据包见 [`tools/skills/koine-line/SKILL.md#取上下文`](../koine-line/SKILL.md#取上下文)）。新建的任务在 main 的数据包里查不到：先在改好计划的 worktree 上带 `--worktree` 重做数据包，再对它取（选项见 [`atlas/README.md#use`](../../../atlas/README.md#use)）。
3. 改计划的次序、编号与旧新对应：[`docs/governance/tracking.md#编号与变更`](../../../docs/governance/tracking.md#编号与变更)。
4. 新增了任务行，计划与状态页里由任务数、依赖或预算算出来的各处也要跟着改；这些处有哪几类，仓库中还没有权威页（[`progress/projects/koine-0.1.md#发现登记`](../../../progress/projects/koine-0.1.md#发现登记) 的 DD-60）。新建 `koine/0.1/A01/T05` 时逐处改过的，见那次计划变更的附表 [`progress/data/koine-0.1/a01-t05-plan-change.tsv`](../../../progress/data/koine-0.1/a01-t05-plan-change.tsv)。
5. 记录：复制 [`templates/plan-change-record.md`](../../../templates/plan-change-record.md)，`tasks` 与 `criteria_reopened` 两个键照 [`docs/governance/metadata.md#历史记录`](../../../docs/governance/metadata.md#历史记录)；krepi 的变更还要登进 [`plans/krepi-id-migration.md`](../../../plans/krepi-id-migration.md)。
6. 受影响任务的开工记录已经合并：它的正文不改写（[`CONTRIBUTING.md#文档信息归属`](../../../CONTRIBUTING.md#文档信息归属) 中讲历史记录与 ADR 的一句），YAML 头改不改，仓库中还没有权威页（[`progress/projects/koine-0.1.md#发现登记`](../../../progress/projects/koine-0.1.md#发现登记) 的 DD-60）；分母怎样变、冻结的判定从此怎样读，登在 TS-06 所说的迁移对照：koine、kalyx、kosmo、kyto 是上一步的记录，krepi 的迁移对照就是上一步的旧编号对照（[`docs/governance/task-scoping.md#读法表`](../../../docs/governance/task-scoping.md#读法表) 的 TS-06 一行）。
7. 负责人的回答：登进状态页“已决定”子表，写法见 [`docs/governance/metadata.md#计划与状态页的表`](../../../docs/governance/metadata.md#计划与状态页的表) 中“待负责人决定”一条；编号先查空号，取下一个没有用过的（[`docs/governance/tracking.md#编号与变更`](../../../docs/governance/tracking.md#编号与变更)）。
8. 状态页与阶段计划：受影响任务的状态行和阶段计划都链接这份记录（模板 [`templates/plan-change-record.md`](../../../templates/plan-change-record.md) 的导言）；“下一步”中这些任务的本批判据与剩余预算照变更后的计划改（投影见 [`docs/governance/task-scoping.md#排序与记录`](../../../docs/governance/task-scoping.md#排序与记录) 的 TS-17，各项目的读法见 [`tools/skills/koine-line/SKILL.md#选任务`](../koine-line/SKILL.md#选任务) 第 6 步）；重开的判据在状态页改回未勾选（[`docs/governance/metadata.md#历史记录`](../../../docs/governance/metadata.md#历史记录) 种类表下面讲 `criteria_reopened` 的一段）。
9. 依赖图：照这条线交付计划“护栏”一节的护栏 9 用脚本检查（如 [`plans/koine.md#护栏`](../../../plans/koine.md#护栏)、[`plans/krepi.md#护栏`](../../../plans/krepi.md#护栏)、[`plans/kalyx.md#护栏`](../../../plans/kalyx.md#护栏)）。活动位：在改好的 worktree 上重做数据包，看有没有诊断 `active-slot-mismatch`（查询命令见 [`atlas/README.md#use`](../../../atlas/README.md#use)）；koine 照 [`plans/koine-0.1.md#推进队列`](../../../plans/koine-0.1.md#推进队列) 中“计划变更的检查”一条，其他线要不要这样核对，仓库中还没有权威页（[`progress/projects/koine-0.1.md#发现登记`](../../../progress/projects/koine-0.1.md#发现登记) 的 DD-61）。
10. 告知与审查：阶段计划与状态页都在共享页面之列（[`plans/koine.md#用语`](../../../plans/koine.md#用语)），告知与合并的时机照 [`plans/koine.md#任务行与执行`](../../../plans/koine.md#任务行与执行) 中“共享页面的改动”一条；合并之前的审查调用 `koine-review`（[`tools/skills/koine-review/SKILL.md`](../koine-review/SKILL.md)）。
11. 批准与合并是两件事：变更本身经负责人批准（[`docs/governance/task-scoping.md#开工与执行`](../../../docs/governance/task-scoping.md#开工与执行) 的 TS-06）；PR 谁来合并、何时合并，照这条线交付计划“任务行与执行”中的“合并”一条（[`plans/koine.md#任务行与执行`](../../../plans/koine.md#任务行与执行)、[`plans/kalyx.md#任务行与执行`](../../../plans/kalyx.md#任务行与执行)、[`plans/kosmo.md#任务行与执行`](../../../plans/kosmo.md#任务行与执行)、[`plans/kyto.md#任务行与执行`](../../../plans/kyto.md#任务行与执行)），krepi 的这一条仓库中还没有权威页（[`progress/projects/krepi-0.1.md#发现登记`](../../../progress/projects/krepi-0.1.md#发现登记) 的 KD-235）。这类 PR 算不算任务预算，见 [`docs/governance/task-scoping.md#任务行`](../../../docs/governance/task-scoping.md#任务行) 的 TS-03。

## ADR

12. 决策任务怎样交付：koine 见 [`plans/koine.md#任务行与执行`](../../../plans/koine.md#任务行与执行) 的“决策任务”一条，0.1 的共用内容是 [`plans/koine-0.1.md#共用判据`](../../../plans/koine-0.1.md#共用判据) 中的 DA；krepi 见 [`plans/krepi.md#任务行与执行`](../../../plans/krepi.md#任务行与执行) 的“预算”一条；kalyx、kosmo、kyto 见各自交付计划“任务行与执行”中的“决策任务”一条（[`plans/kalyx.md#任务行与执行`](../../../plans/kalyx.md#任务行与执行)、[`plans/kosmo.md#任务行与执行`](../../../plans/kosmo.md#任务行与执行)、[`plans/kyto.md#任务行与执行`](../../../plans/kyto.md#任务行与执行)）。
13. 上一步所引的那一条要求比较提案时，先写提案：YAML 头照 [`docs/governance/metadata.md#提案`](../../../docs/governance/metadata.md#提案)，版式参照 [`templates/feature-proposal.md`](../../../templates/feature-proposal.md)。
14. 问负责人：koine 照 [`plans/koine-0.1.md#组织原则`](../../../plans/koine-0.1.md#组织原则) 中“决策用选择题”一条，其他线见 [`tools/skills/koine-record/SKILL.md#决定记录`](../koine-record/SKILL.md#决定记录) 第 20 步；回答怎样写进 ADR，见下一步模板中的“依据”一条。
15. 复制 [`templates/adr.md`](../../../templates/adr.md)；键、关系的种类与被关系一方的注记照 [`docs/governance/metadata.md#adr`](../../../docs/governance/metadata.md#adr)。编号在开 PR 之前与合并之前各查一次空号。
16. ADR 改了某条规则：规则页、模板、检查脚本与测试在同一个 PR 中改（[`docs/governance/metadata.md`](../../../docs/governance/metadata.md) 页首一段）。
17. 影响其他项目写法的：送审之前征询各线，合并之前告知；koine 能改到什么程度见 [`plans/koine.md#项目边界`](../../../plans/koine.md#项目边界)。
18. 合并之前的审查调用 `koine-review`（[`tools/skills/koine-review/SKILL.md`](../koine-review/SKILL.md)）；合并要负责人批准（这条线交付计划中的“合并”一条）；随附的历史记录调用 `koine-record`（[`tools/skills/koine-record/SKILL.md`](../koine-record/SKILL.md)）写。
