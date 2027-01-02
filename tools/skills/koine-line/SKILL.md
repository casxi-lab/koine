推进 casξ 的阶段任务（krepi、kalyx、kosmo、kyto、kamp、krino、kyklo 或 koine，任务会话或项目会话）时先调用：开工与续作的第一步、取任务切片、续作文件，手写工作态在项目切换到台账前后的两种写法，再按手上的事转到另外五个 skill。

# koine-line：推进任务

这里只有步骤与链接，规则以链接到的页面为准。链接文字是 koine 仓库内的路径：到任务的 worktree 里按这个路径打开，或用 `git -C <koine 主 checkout> show origin/main:<路径>` 读；别从本文件所在的目录出发解析相对链接，经 `/Volumes/Repository/.claude/skills/` 或兼容入口 `Calculator/.claude/skills/` 解析，打开的是该开工目录下的同名路径（如它的 `AGENTS.md`），不是 koine 中的文件。安装、更新与各账号的加载核对见 [`tools/skills/README.md`](../README.md)。项目组的 `~/Documents/Repository/projects/calculator/AGENTS.md` 不在仓库中、不能链接，用到它的步骤写出这个路径与其中的节名。标“仓库中还没有权威页”的步骤，所用规则登记在该步链接的发现登记中。

## 两种写法

本 skill 与另外五个中手写工作态的步骤（状态页的任务行、里程碑行、活动位数与“下一步”，待负责人决定与发现两表，编号，告知，批内阶段与审查轮次）按项目的切换状态各写两句；切换状态以 [`docs/governance/tracking.md#台账生效表`](../../../docs/governance/tracking.md#台账生效表) 为准。

- 未切换（表中没有该项目，或为“影子”“已回退”）：照旧手写 git 上的状态页。
- 已切换（为“台账”；从立项起就用台账的项目，自立项 PR 合并起就照这一条）：该项目当前阶段的状态页是指向页，不改（[`docs/governance/metadata.md#指向页`](../../../docs/governance/metadata.md#指向页)）；工作态由会话在任务的 worktree 中用写入工具写进台账：`cd <worktree>/atlas && npm run -s ledger:write -- <命令> … --write`，不加 `--write` 只预演（命令与选项见 [`atlas/README.md#the-writing-tool`](../../../atlas/README.md#the-writing-tool)，事件与守卫见 [`docs/governance/metadata.md#台账`](../../../docs/governance/metadata.md#台账)）；台账代理按写入工具进程的工作目录认项目（代理自己读，写入工具没有 `--cwd`，给了即用法错误）：koine 以外的项目，会话在目录名以本项目键加 `-` 开头的 koine worktree 中运行；在 koine 的其他 worktree 中运行会被认作 koine，写本项目的主体即被拒（[`docs/governance/metadata.md#写入者`](../../../docs/governance/metadata.md#写入者) 的“认项目”一条）；读工作态看 `ledger` 分支上该项目当前阶段的快照与渲染页（`snapshot/<项目>-<阶段>/`，[`docs/governance/metadata.md#导出对账与重建`](../../../docs/governance/metadata.md#导出对账与重建)）。记录照旧写、照旧经 PR 合并，其中的宣称由对账器确认；一份记录宣称了什么、台账中待证的是哪些，用 `npm run -s ledger:write -- pending --pr <编号>` 看。
- 影子期中的 koine（表中 koine 为“影子”）：照未切换的写，另以写入工具把同一件事试写一次（这时它取 `shadow` 模式；试写的号只作对照，不写进记录，[`docs/governance/metadata.md#三种模式`](../../../docs/governance/metadata.md#三种模式)）。影子期中的其他项目只照未切换的写。
- 写台账的是会话：会话派出的代理与工作流不写，只交回预演输出（加 `--json`）或事件草稿，会话核对后以 `submit --draft <文件> --write` 写；要新登的号，项目会话先给了的直接写，没有给的写占位、由项目会话在提交之前填入（[`docs/governance/tracking.md#一次工作的记录流程`](../../../docs/governance/tracking.md#一次工作的记录流程) 中“写台账”一段）。

## 第一步

1. 存储盘与目录约定：照 [`progress/WORKSPACE.md`](../../../progress/WORKSPACE.md) 页首一段核对，盘不在就停。
2. 取远端：`git -C <主 checkout> fetch origin`。主 checkout 上还能做哪些操作，见项目组的 `~/Documents/Repository/projects/calculator/AGENTS.md`（“会话规则”一节中“共享主 checkout”一条，不在仓库中）。
3. 比较 skill 的两个树 ID：

   ```sh
   K=/Users/erthoaers/Documents/Repository/projects/calculator
   git -C $K/worktrees/koine/skills-live rev-parse HEAD:tools/skills
   git -C $K/repos/koine rev-parse origin/main:tools/skills
   ```

   两者不同，照 [`tools/skills/README.md#更新`](../README.md#更新) 快进 `skills-live`；快进不成，就在本次的报告中写明 skill 落后于 main，再接着做。
4. 每个要动的仓库都看一遍根目录、分支、HEAD 与未提交的改动（[`AGENTS.md`](../../../AGENTS.md) 第一条）；别的会话留下的东西不碰。接手别人交出的工作时，做完这一步转到 `koine-handoff` 的“接手”一节（[`tools/skills/koine-handoff/SKILL.md#接手`](../koine-handoff/SKILL.md#接手)）。

## 选任务

5. 打开本项目的阶段状态页与阶段计划的推进队列；文件在哪里见 [`docs/governance/tracking.md#标识与职责`](../../../docs/governance/tracking.md#标识与职责)。未切换的项目照旧在状态页读工作态；[已切换](../../../docs/governance/tracking.md#台账生效表)的项目，状态页是指向页，工作态读 `ledger` 分支上的快照（`snapshot/<项目>-<阶段>/`，任务为 `tasks.tsv`，[`docs/governance/metadata.md#t56-台账快照任务`](../../../docs/governance/metadata.md#t56-台账快照任务)），推进队列仍在阶段计划。
6. 活动位的总则是 [`docs/governance/task-scoping.md#排序与记录`](../../../docs/governance/task-scoping.md#排序与记录) 的 TS-17、TS-18；各项目的读法在它的交付计划“任务行与执行”一节，koine 在 [`docs/governance/task-scoping.md#读法表`](../../../docs/governance/task-scoping.md#读法表) 的 koine 一列。只接活动位上的任务，一次只做一个。未切换的项目照旧从状态页的“下一步”与活动位数读；[已切换](../../../docs/governance/tracking.md#台账生效表)的项目，活动位由 `atlas/shared` 的函数从台账与计划算出（[`atlas/README.md#active-slots-and-the-next-step`](../../../atlas/README.md#active-slots-and-the-next-step)），读快照 `tasks.tsv` 的 `slot` 一列；活动位数的登记写 `slots.set`，负责人另行指定与让出写 `slot.assign`、`slot.release`（[`docs/governance/metadata.md#事件`](../../../docs/governance/metadata.md#事件)）。
7. 任务的范围只按任务行（[`docs/governance/task-scoping.md#任务行`](../../../docs/governance/task-scoping.md#任务行) 的 TS-01）；途中看到的别的问题去登记，不顺手改（[`docs/governance/task-scoping.md#开工与执行`](../../../docs/governance/task-scoping.md#开工与执行) 的 TS-08）。未切换的项目登在状态页的发现登记；[已切换](../../../docs/governance/tracking.md#台账生效表)的项目写 `finding.open`，由持租约的项目会话写；两种的做法都见 [`tools/skills/koine-record/SKILL.md#批次记录`](../koine-record/SKILL.md#批次记录) 第 12 步。

## 取上下文

8. 在 `worktrees/<仓库>/<主题>/` 从 `origin/main` 新建 worktree（位置见 [`progress/WORKSPACE.md`](../../../progress/WORKSPACE.md)）。记录都写在 koine，所以总要一个 koine 的 worktree；动实现仓库时另建那个仓库的。
9. 在 koine worktree 的 `atlas/` 中取切片，命令与选项见 [`atlas/README.md#use`](../../../atlas/README.md#use)：

   ```sh
   cd <koine worktree>/atlas
   npm ci
   cp -c -R <项目组工件目录>/atlas-pusher/work/data <工件目录>/data-<UTC>
   npm run -s slice -- <任务编号> --data <工件目录>/data-<UTC> > <工件目录>/slice.txt
   ```

   `npm ci` 每个 worktree 做一次。数据包复制推送程序的一份（`artifacts/atlas-pusher/work/data/`，读的是它上一次成功时各仓库的 main，切片每段印出所读的提交），每次复制到一个新目录：目标已存在时 `cp` 会套成 `data/data`，切片照读旧的，不报错。不在本机另跑抽取；要读的合并比它新时，等下一次推送，或以 `git show origin/main:<路径>` 直接读那一页；切片非要读分支上还没合并的改动时（CI 不给数据包），才以 `npm run sync -- --worktree .. --out <工件目录>/data` 重做一次，经 heavy.sh，一次一份（[`docs/governance/tracking.md#一次工作的记录流程`](../../../docs/governance/tracking.md#一次工作的记录流程) 中“检查以 CI 为准”一条）。
10. 先读切片的必读层，再读开工记录 `context` 所列、切片没有给全的节。切片已知的两处限制：上限截断，复核的结论见 [`docs/decisions/0066-koine-page-split-review.md#上下文清单d5`](../../../docs/decisions/0066-koine-page-split-review.md#上下文清单d5) 决策 14–16（0.1 的 DD-29）；指针的来源，见 [`progress/projects/koine-0.1.md#已处置`](../../../progress/projects/koine-0.1.md#已处置) 的 DD-31。

## 续作文件

11. 头一次开工时，把续作模板 [`tools/skills/koine-line/resume-template.md`](resume-template.md)（在会话中是 `${CLAUDE_SKILL_DIR}/resume-template.md`）复制到项目组工件目录，例如 `artifacts/<用途>/STATE.md`；它不进任何仓库。
12. 每换一步就整段改写“当前位置”；“日志”只往末尾加，一行一件事，开头写 UTC 时间（两节的格式见 [`tools/skills/koine-line/resume-template.md`](resume-template.md)）。
13. 临时文件、仓库副本与原始输出放在哪里，见项目组的 `~/Documents/Repository/projects/calculator/AGENTS.md`（“会话规则”一节中“不用 `/tmp`”一条，不在仓库中）。

## 按手上的事转到别的 skill

审查、核对一类由任务会话派代理做，项目会话只在几种例外里派（[`docs/governance/tracking.md#一次工作的记录流程`](../../../docs/governance/tracking.md#一次工作的记录流程) 中“审查由任务会话派，项目会话不派代理”一条）。把下面这些事交给工作流或子代理做时，提示中写什么、结果怎样核对，见 [`docs/governance/tracking.md#一次工作的记录流程`](../../../docs/governance/tracking.md#一次工作的记录流程) 中“工作流与子代理也调用 skill”与“派出代理写明模型与推理等级”两条；会话在 Antigravity 中运行时，派代理用 swarm 派，调用 `swarm` 工具、照对照表给每个 worker 定模型（Claude Code 会话照旧；规则在后一条，[`docs/decisions/0091-koine-antigravity-swarm.md`](../../../docs/decisions/0091-koine-antigravity-swarm.md)）；已切换的项目，代理只交回写入工具的预演输出或草稿，见同一节“写台账”一段与上文“两种写法”。

14. 写开工、批次、关闭、停止或决定记录：调用 `koine-record`（[`tools/skills/koine-record/SKILL.md`](../koine-record/SKILL.md)）。
15. 改计划、写 ADR 或实例化下一版：调用 `koine-plan-change`（[`tools/skills/koine-plan-change/SKILL.md`](../koine-plan-change/SKILL.md)）。
16. 在实现仓库开 PR、合并：调用 `koine-impl-pr`（[`tools/skills/koine-impl-pr/SKILL.md`](../koine-impl-pr/SKILL.md)）。
17. 发起或回应一轮审查：调用 `koine-review`（[`tools/skills/koine-review/SKILL.md`](../koine-review/SKILL.md)）。

## 检查、合并与收尾

18. 检查：以 PR 上的 CI 为准，CI 会跑的不在本机跑（[`docs/governance/tracking.md#一次工作的记录流程`](../../../docs/governance/tracking.md#一次工作的记录流程) 中“检查以 CI 为准”一条，各项目都适用；写 Lean 时的例外见同一条）。复现用的命令：koine 见 [`CONTRIBUTING.md#提交前检查`](../../../CONTRIBUTING.md#提交前检查)，不建 `.venv`；实现仓库照它自己的 README。koine 的复核者与核对者读 PR 上的 CI，合 main 之后也不另派核对（[`plans/koine.md#任务行与执行`](../../../plans/koine.md#任务行与执行) 中“审查”一条）。仍要在本机跑的重任务经 heavy.sh，用法见 [`tools/heavy/README.md#usage`](../../heavy/README.md#usage)，哪些命令必须经它见项目组的 `~/Documents/Repository/projects/calculator/AGENTS.md`（“重任务”一节，不在仓库中）。
19. 改共享页面（哪些页算，见 [`docs/governance/metadata.md#共享页面`](../../../docs/governance/metadata.md#共享页面)）的 PR，告知与合并的时机照 [`plans/koine.md#任务行与执行`](../../../plans/koine.md#任务行与执行) 中“共享页面的改动”一条。未切换的项目照旧只在消息与记录中告知；[已切换](../../../docs/governance/tracking.md#台账生效表)的项目，发出告知时另写 `notice.send <任务编号> --to <项目键> --about <PR> --kind shared-page --write`，收方的项目会话答复时写 `notice.ack`，0.3 中可由发方转录（[`docs/governance/metadata.md#告知与回执`](../../../docs/governance/metadata.md#告知与回执)）。
20. 合并：哪些要负责人批准，照 [`docs/governance/tracking.md#一次工作的记录流程`](../../../docs/governance/tracking.md#一次工作的记录流程) 中“合并与清理不逐个问负责人”一条；怎样合，照本项目交付计划“任务行与执行”中的“合并”一条（`plans/<项目键>.md#任务行与执行`，项目键见 [`docs/governance/metadata.md#项目键表`](../../../docs/governance/metadata.md#项目键表)）。合并的 PR 动了 `tools/skills/`，接着照 [`tools/skills/README.md#更新`](../README.md#更新) 快进 `skills-live`。未切换的项目照旧，批内阶段不另记；[已切换](../../../docs/governance/tracking.md#台账生效表)的项目，请负责人批准合并时写 `batch.phase <任务编号> --batch <k> --phase awaiting-owner --write`，CI 与审查都过时（要负责人批准的在批准之后）写 `--phase ready`，有实现 PR 的批（实现仓库的批与 koine `atlas/` 的任务）在实现 PR 合并时写 `--phase recording`，koine 仓库根的批没有实现 PR、不写；等合并期间写 `wait.set`（`--reason merge`，`--on` 写 PR），合并后写 `wait.clear`（[`docs/governance/metadata.md#批内阶段`](../../../docs/governance/metadata.md#批内阶段)、[`docs/governance/metadata.md#等待原因`](../../../docs/governance/metadata.md#等待原因)）。
21. 清理用过的 worktree：清理的条件见项目组的 `~/Documents/Repository/projects/calculator/AGENTS.md`（“会话规则”一节中“磁盘清理”一条，不在仓库中）；`skills-live` 不在清理之列，见 [`progress/WORKSPACE.md`](../../../progress/WORKSPACE.md) 中它的一行。

## 停下

22. 碰到 TS-07 的任一停止条件（[`docs/governance/task-scoping.md#开工与执行`](../../../docs/governance/task-scoping.md#开工与执行)）：调用 `koine-record` 写停止记录。
23. 负责人只是叫暂停一下：怎样处理，见 [`docs/governance/tracking.md#一次工作的记录流程`](../../../docs/governance/tracking.md#一次工作的记录流程) 中讲“先停一下”的一条。
24. 一个工作窗口结束：koine 照 [`plans/koine.md#任务行与执行`](../../../plans/koine.md#任务行与执行) 中“额度”一条报告用量；再改写续作文件的“当前位置”，代理用量一项也写上。任务会话不交接，额度用完就停着等重置（[`docs/governance/tracking.md#一次工作的记录流程`](../../../docs/governance/tracking.md#一次工作的记录流程) 中“交接说明”一条）；项目会话要把手上的工作交给别的会话或账号，接着调用 `koine-handoff`，照它的“交出”一节做（[`tools/skills/koine-handoff/SKILL.md#交出`](../koine-handoff/SKILL.md#交出)）。

## Antigravity 的任务会话

任务在 Antigravity 里做时，项目会话照第 25、26 步开与续，任务会话照第 27 步。谁能发给谁、什么算送到、收到的当什么，见 [`docs/governance/tracking.md#一次工作的记录流程`](../../../docs/governance/tracking.md#一次工作的记录流程) 中“Antigravity 的任务会话怎样开、续、互相发消息”一条；命令 `agy-session` 的用法与退出码见 [`atlas/deploy/README.md#sessions-in-antigravity`](../../../atlas/deploy/README.md#sessions-in-antigravity)。

25. 开：先照上面所引一条的“能不能开，开在哪个账号”核对；开场照常写成文件，里面写一句“照 `koine-line` 第 27 步主动用 swarm”，再运行 `agy-session open --title "<项目> <版本> <任务>" --model <模型> --opening <开场文件>`。模型照“派出代理写明模型与推理等级”一条所引的对照表取。它说 skill 没有跟上的，先照 [`tools/skills/README.md#antigravity-的转发层`](../README.md#antigravity-的转发层) 重写转发文件。
26. 续（停下、App 重启或额度重置之后）：运行 `agy-session send --to "<标题>" --file <文件>`，正文叫它先读自己的续作文件，再接着做。那个会话已经归档的，照第 25 步开一个新的，开场里写明续作文件在哪里。
27. 任务会话在 Antigravity 里照上面第 1–24 步做，三处不同：给项目会话发消息运行 `agy-session tell --file <文件>`；派代理用 swarm，有实质的工作就主动派（上面所引一条），派法见“按手上的事转到别的 skill”一节开头；普通审查与改后的核对不用 swarm，运行 `agy-session review` 开一次性的 Claude Code 会话做（同一条的“审查谁来派”），账号每次照 [`docs/governance/tracking.md#一次工作的记录流程`](../../../docs/governance/tracking.md#一次工作的记录流程) 中“任务与审查开在哪个账号”一条取，用法与退出码见 [`atlas/deploy/README.md#sessions-in-antigravity`](../../../atlas/deploy/README.md#sessions-in-antigravity)。
