发起、进行或回应一轮审查时调用（koine 的代理审查、kalyx、kosmo 与 kyto 的评审分级、krepi 的陈述与实现审查）：定级别与人数，备审查材料，每一轮对准哪个提交，结论与采纳写到哪里。

# koine-review：审查轮次

这里只有步骤与链接，规则以链接到的页面为准。链接文字是 koine 仓库内的路径，在 koine 的任务 worktree 中打开（读法同 [`tools/skills/koine-line/SKILL.md`](../koine-line/SKILL.md) 开头一段）。

1. 取切片：`npm run -s slice -- <任务编号> --data <数据包>`（数据包见 [`tools/skills/koine-line/SKILL.md#取上下文`](../koine-line/SKILL.md#取上下文)）。审查材料是这份切片、开工记录冻结的判据和被审提交的差异。
2. 定要不要审、几个人审、最多几轮：
   - koine：[`plans/koine.md#任务行与执行`](../../../plans/koine.md#任务行与执行) 中“审查”一条；
   - kalyx、kosmo、kyto：各自交付计划“精简规则”里的评审分级（[`plans/kalyx.md#精简规则`](../../../plans/kalyx.md#精简规则)、[`plans/kosmo.md#精简规则`](../../../plans/kosmo.md#精简规则)、[`plans/kyto.md#精简规则`](../../../plans/kyto.md#精简规则)）；
   - krepi：陈述 PR 见 [`plans/krepi.md#任务行与执行`](../../../plans/krepi.md#任务行与执行)，只到 A2 的规格见 [`plans/krepi.md#验证分级`](../../../plans/krepi.md#验证分级)，审查的清单与结论见 [`docs/governance/proof-development.md#规格审查`](../../../docs/governance/proof-development.md#规格审查)。
3. 找没有参与编写的审查者；作者与审查者怎样分开，见 [`docs/governance/proof-development.md#ai-agent-参与证明`](../../../docs/governance/proof-development.md#ai-agent-参与证明)。
4. 每一轮记下它看的是哪个提交；krepi 的陈述审查对轮次与提交另有规定，见 [`docs/governance/proof-development.md#规格审查`](../../../docs/governance/proof-development.md#规格审查)。
5. 审查报告全文放在项目组工件目录。仓库中的记录：krepi 的规格审查用 [`templates/krepi-spec-review.md`](../../../templates/krepi-spec-review.md)；kalyx 的 A2 规格审查另写审查记录，见 [`plans/kalyx-0.2.md#共用判据`](../../../plans/kalyx-0.2.md#共用判据) 中的 SP；其余写在那一批记录的“审查”一条，记录里写多少照该线的规则（kalyx 等在第 2 步所引的“精简规则”）。
6. 每条意见的处置（采纳、改写后采纳、不采纳及理由）写进批次记录；记录调用 `koine-record`（[`tools/skills/koine-record/SKILL.md`](../koine-record/SKILL.md)）写。
7. 轮数用完仍没通过：这是 TS-07 的停止条件（[`docs/governance/task-scoping.md#开工与执行`](../../../docs/governance/task-scoping.md#开工与执行)），调用 `koine-record` 写停止记录。
