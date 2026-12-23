在 krepi、kalyx、kosmo、kyto、krino 这类实现仓库里建分支、提交、推送、开 PR 与合并时调用，也管随后在 koine 写的那份记录。

# koine-impl-pr：实现仓库的 PR

这里只有步骤与链接，规则以链接到的页面为准。链接文字是 koine 仓库内的路径，在 koine 的任务 worktree 中打开（读法同 [`tools/skills/koine-line/SKILL.md`](../koine-line/SKILL.md) 开头一段）。标“仓库中还没有权威页”的步骤，所用规则登记在该步链接的发现登记中。这些事交给工作流或子代理做时，提示中写什么、交回的结果怎样核对，见 [`docs/governance/tracking.md#一次工作的记录流程`](../../../docs/governance/tracking.md#一次工作的记录流程) 中“工作流与子代理也调用 skill”与“派出代理写明模型与推理等级”两条；会话在 Antigravity 中运行时，派代理用 swarm 派，调用 `swarm` 工具、照对照表给每个 worker 定模型（Claude Code 会话照旧；规则在后一条，[`docs/decisions/0091-koine-antigravity-swarm.md`](../../../docs/decisions/0091-koine-antigravity-swarm.md)）。

1. 取切片：`npm run -s slice -- <任务编号> --data <数据包>`（数据包见 [`tools/skills/koine-line/SKILL.md#取上下文`](../koine-line/SKILL.md#取上下文)），确认这个 PR 是哪一批、要勾哪几条判据。
2. 在 `worktrees/<仓库>/<主题>/` 从 `origin/main` 建 worktree；主 checkout、远端、钩子与提交身份，见 [`progress/WORKSPACE.md`](../../../progress/WORKSPACE.md) 的页首与该仓库的一行。
3. 读那个仓库自己的 `AGENTS.md`、`CONTRIBUTING.md` 与 `README.md`（在那个仓库里）；各实现仓库共同遵守的见 [`CONTRIBUTING.md#实现仓库文档与初始化要求`](../../../CONTRIBUTING.md#实现仓库文档与初始化要求)。
4. 钩子与提交说明：[`CONTRIBUTING.md#本地启用`](../../../CONTRIBUTING.md#本地启用)、[`CONTRIBUTING.md#提交信息`](../../../CONTRIBUTING.md#提交信息)。提交说明与 PR 正文的署名，见项目组的 `~/Documents/Repository/projects/calculator/AGENTS.md`（“会话规则”一节中“不加 AI 署名”一条，不在仓库中）。
5. 一个 PR 只装一个 Task ID 的一批（[`CONTRIBUTING.md#分支与提交粒度`](../../../CONTRIBUTING.md#分支与提交粒度)、[`docs/governance/task-scoping.md#开工与执行`](../../../docs/governance/task-scoping.md#开工与执行) 的 TS-09）；和判据无关的改动占多少为限，见 [`docs/governance/task-scoping.md#范围归属`](../../../docs/governance/task-scoping.md#范围归属) 的 TS-15。
6. 往 `casxi-lab` 下的仓库推送之前，对要推的提交跑私有名称的检索；规则与检索模式写在 [`plans/krepi.md#项目边界`](../../../plans/krepi.md#项目边界) 中以“文档语言与角度”开头的那一条。
7. 检查：以该仓库 PR 上的 CI 为准，CI 会跑的不在本机跑（[`docs/governance/tracking.md#一次工作的记录流程`](../../../docs/governance/tracking.md#一次工作的记录流程) 中“检查以 CI 为准”一条；写 Lean 时的例外见同一条）；复现时入口照该仓库的 README，重任务经 heavy.sh（[`tools/heavy/README.md#usage`](../../heavy/README.md#usage)，哪些命令必须经它见 [`tools/skills/koine-line/SKILL.md#检查合并与收尾`](../koine-line/SKILL.md#检查合并与收尾)）。
8. krepi 的规格与证明：陈述 PR 与证明 PR 怎样分见 [`plans/krepi.md#任务行与执行`](../../../plans/krepi.md#任务行与执行)；代理写证明时受的限制见 [`docs/governance/proof-development.md#ai-agent-参与证明`](../../../docs/governance/proof-development.md#ai-agent-参与证明)；改到已登记义务覆盖的代码时看 [`docs/governance/proof-development.md#触发检查`](../../../docs/governance/proof-development.md#触发检查)。
9. 跨仓库的引用与 submodule 指针按什么次序更新：[`docs/governance/submodules.md#开发与更新顺序`](../../../docs/governance/submodules.md#开发与更新顺序)。
10. 审查：调用 `koine-review`（[`tools/skills/koine-review/SKILL.md`](../koine-review/SKILL.md)）。
11. 合并：krepi、kalyx、kosmo、kyto、krino 照各自交付计划“任务行与执行”中的“合并”一条（[`plans/krepi.md#任务行与执行`](../../../plans/krepi.md#任务行与执行)、[`plans/kalyx.md#任务行与执行`](../../../plans/kalyx.md#任务行与执行)、[`plans/kosmo.md#任务行与执行`](../../../plans/kosmo.md#任务行与执行)、[`plans/kyto.md#任务行与执行`](../../../plans/kyto.md#任务行与执行)、[`plans/krino.md#任务行与执行`](../../../plans/krino.md#任务行与执行)）。在本机合并时不动那个仓库的主 checkout：它只能做哪几样操作、合并该在哪里另建 worktree 做，见项目组的 `~/Documents/Repository/projects/calculator/AGENTS.md`（“会话规则”一节中“共享主 checkout”一条，不在仓库中）。
12. 合并以后：原始输出留在实现仓库，koine 里只写引用（[`docs/governance/tracking.md#一次工作的记录流程`](../../../docs/governance/tracking.md#一次工作的记录流程)）；批次或关闭记录调用 `koine-record`（[`tools/skills/koine-record/SKILL.md`](../koine-record/SKILL.md)）写，这份 koine 的记录 PR 怎样计预算见 TS-03（[`docs/governance/task-scoping.md#任务行`](../../../docs/governance/task-scoping.md#任务行)）。
