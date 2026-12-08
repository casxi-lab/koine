发起、进行或回应一轮审查时调用（koine 的代理审查、kalyx、kosmo 与 kyto 的评审分级、krepi 的陈述与实现审查）：定级别与人数，备审查材料，每一轮对准哪个提交，结论与采纳写到哪里。

# koine-review：审查轮次

这里只有步骤与链接，规则以链接到的页面为准。链接文字是 koine 仓库内的路径，在 koine 的任务 worktree 中打开（读法同 [`tools/skills/koine-line/SKILL.md`](../koine-line/SKILL.md) 开头一段）。审查交给工作流或子代理做时，提示中写什么、审查者先调用哪些 skill、交回的结果怎样核对，见 [`docs/governance/tracking.md#一次工作的记录流程`](../../../docs/governance/tracking.md#一次工作的记录流程) 中“工作流与子代理也调用 skill”与“派出代理写明模型与推理等级”两条。

1. 取切片：`npm run -s slice -- <任务编号> --data <数据包>`（数据包见 [`tools/skills/koine-line/SKILL.md#取上下文`](../koine-line/SKILL.md#取上下文)）；只读、没有 koine worktree 的审查者，`--data` 指向作者已建的数据包（路径由作者给出；选项见 [`atlas/README.md#use`](../../../atlas/README.md#use)）。审查材料是这份切片、开工记录冻结的判据和被审提交的差异。
2. 定要不要审、几个人审、最多几轮：
   - koine：[`plans/koine.md#任务行与执行`](../../../plans/koine.md#任务行与执行) 中“审查”一条；
   - kalyx、kosmo、kyto：各自交付计划“精简规则”里的评审分级（[`plans/kalyx.md#精简规则`](../../../plans/kalyx.md#精简规则)、[`plans/kosmo.md#精简规则`](../../../plans/kosmo.md#精简规则)、[`plans/kyto.md#精简规则`](../../../plans/kyto.md#精简规则)）；一批的代理预算含不含这一批记录 PR 的审查，仓库中还没有权威页（[`progress/projects/koine-0.1.md#发现登记`](../../../progress/projects/koine-0.1.md#发现登记) 的 DD-88）；
   - krepi：[`plans/krepi.md#任务行与执行`](../../../plans/krepi.md#任务行与执行) 中“审查”一条；陈述 PR 见同一节，只到 A2 的规格见 [`plans/krepi.md#验证分级`](../../../plans/krepi.md#验证分级)，审查的清单与结论见 [`docs/governance/proof-development.md#规格审查`](../../../docs/governance/proof-development.md#规格审查)。
3. 找没有参与编写的审查者；作者与审查者怎样分开，见 [`docs/governance/proof-development.md#ai-agent-参与证明`](../../../docs/governance/proof-development.md#ai-agent-参与证明)。
4. 每一轮记下它看的是哪个提交；开工记录的审查每一轮看的对象怎样记（含还没提交的草稿），koine 与 krepi 见 [`templates/task-start.md`](../../../templates/task-start.md) 的“审查”一条，kalyx、kosmo、kyto 怎样记，仓库中还没有权威页（[`progress/projects/koine-0.1.md#发现登记`](../../../progress/projects/koine-0.1.md#发现登记) 的 DD-100）；krepi 的陈述审查对轮次与提交另有规定，见 [`docs/governance/proof-development.md#规格审查`](../../../docs/governance/proof-development.md#规格审查)。
5. 审查报告全文放在项目组工件目录。仓库中的记录：krepi 的规格审查用 [`templates/krepi-spec-review.md`](../../../templates/krepi-spec-review.md)；kalyx 的 A2 规格审查另写审查记录，见 [`plans/kalyx-0.2.md#共用判据`](../../../plans/kalyx-0.2.md#共用判据) 中的 SP；开工记录的审查，koine 与 krepi 写在开工记录的“审查”一条（[`templates/task-start.md`](../../../templates/task-start.md)），kalyx、kosmo、kyto 写在哪里，仓库中还没有权威页（[`progress/projects/koine-0.1.md#发现登记`](../../../progress/projects/koine-0.1.md#发现登记) 的 DD-100）；其余写在那一批记录的“审查”一条，记录里写多少照该线的规则（kalyx 等在第 2 步所引的“精简规则”）。
6. 每条意见的处置（采纳、改写后采纳、不采纳及理由）写在第 5 步所说的那份记录里，写多少照第 5 步所引该线的规则；明细要放进该线的数据文件目录时，那里收什么、记录怎样链接，见该目录的 README（如 [`progress/data/kosmo-0.1/README.md`](../../../progress/data/kosmo-0.1/README.md)）；开工 PR 审查的处置在 kalyx、kosmo、kyto 写在哪里，同第 5 步，仓库中还没有权威页（[`progress/projects/koine-0.1.md#发现登记`](../../../progress/projects/koine-0.1.md#发现登记) 的 DD-100）。记录调用 `koine-record`（[`tools/skills/koine-record/SKILL.md`](../koine-record/SKILL.md)）写。
7. 轮数用完仍没通过：这是 TS-07 的停止条件（[`docs/governance/task-scoping.md#开工与执行`](../../../docs/governance/task-scoping.md#开工与执行)），调用 `koine-record` 写停止记录。
