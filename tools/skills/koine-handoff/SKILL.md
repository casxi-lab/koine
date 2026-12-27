casξ 的项目会话要把手上的工作交给别的会话或账号，或接手别人交出的工作时调用（任务会话不交接，额度用完就停着等重置）：交出方停在哪里、交接说明写哪几项、告诉谁，接手方核对什么、从哪一步接着做。

# koine-handoff：交接

这里只有步骤与链接，规则以链接到的页面为准。链接文字是 koine 仓库内的路径，在 koine 的任务 worktree 中打开（读法同 [`tools/skills/koine-line/SKILL.md`](../koine-line/SKILL.md) 开头一段）。交接说明放在哪里、路径怎样写、怎样与续作文件互相链接，要列出哪些项目会话、交接前后由谁告知它们，以及交出之后交出方还能做什么，见 [`docs/governance/tracking.md#一次工作的记录流程`](../../../docs/governance/tracking.md#一次工作的记录流程) 中“交接说明”一条。手写工作态的一步（第 5 步）按项目的切换状态分两句写，读法见 [`tools/skills/koine-line/SKILL.md#两种写法`](../koine-line/SKILL.md#两种写法)。

## 交出

任务会话不交接：额度将尽时，照 [`tools/skills/koine-line/SKILL.md#续作文件`](../koine-line/SKILL.md#续作文件) 第 12 步改写“当前位置”，告诉项目会话停在哪里、额度何时重置，然后停着，等重置后由原会话接着做（[`docs/governance/tracking.md#一次工作的记录流程`](../../../docs/governance/tracking.md#一次工作的记录流程) 中“交接说明”一条）。下面各步用于项目会话。

额度将尽、来不及照次序做完时，先写第 5 步的交接说明，其余几步做得到再补，没做的在交接说明中写明。

1. 手上的这一步：做完，或停在一处说得清的地方，交接说明与续作文件都写明是哪一种、停在哪里。碰到 TS-07 的停止条件，或负责人只是叫暂停一下，先照 [`tools/skills/koine-line/SKILL.md#停下`](../koine-line/SKILL.md#停下) 的第 22、23 步做。
2. 在跑的东西：工作流、子代理与后台作业，等它结束或停下；经 heavy.sh 跑的作业用 `--status` 查看，停下之后留下的进程见 [`tools/heavy/README.md#leftover-processes`](../../heavy/README.md#leftover-processes)。在 Antigravity 中开着的 swarm 也算：停下它的 worker，收完留言板上的结果。停不下的逐个写进交接说明：是什么、结果在哪里看、结束后接手方做什么；swarm 另写各 worker 的模型与还没收的结果，它的留言板跨轮留存。本会话设的定时提醒也逐个写上（ID、触发时刻、要做的事），之后不再由本会话处理的就删去，免得触发时又唤醒本会话。
3. 各仓库的改动：提交照 [`CONTRIBUTING.md#提交信息`](../../../CONTRIBUTING.md#提交信息)，署名照项目组 `AGENTS.md`“会话规则”一节中“不加 AI 署名”一条；要推送的，往 `casxi-lab` 下的仓库推之前照 [`tools/skills/koine-impl-pr/SKILL.md`](../koine-impl-pr/SKILL.md) 第 6 步检索；不推送的，在交接说明里逐个写出 worktree、分支与还没推送的提交。
4. 续作文件：照 [`tools/skills/koine-line/SKILL.md#续作文件`](../koine-line/SKILL.md#续作文件) 第 12 步整段改写“当前位置”，再在“日志”末尾加一行交接，写上交接说明的路径。
5. 交接说明：建在项目组的 `artifacts/handoff/<阶段>/<UTC 日期>-<任务>.md`（`<阶段>`、`<任务>` 怎样写，项目会话交出时怎样写，同日同任务再次交接怎样做，见 [`docs/governance/tracking.md#一次工作的记录流程`](../../../docs/governance/tracking.md#一次工作的记录流程) 中“交接说明”一条），开头写续作文件的路径，然后写下面几项（续作文件里已有的照交接时刻再写一遍，接手方据此核对）：
   - 谁交给谁（还不知道由哪个会话接手的，写“由负责人指定”）、为什么交出、交接时刻（UTC），以及负责人对接手的会话说哪一句就表示接这份工作；
   - 阶段、任务与工作状态，本批要勾的判据，停在哪一步（第 1 步），下一步；在途任务的工作目录或状态文件（如工件目录中该任务的状态文件与草稿）；
   - 每个仓库：交接时 `origin/main` 的提交，worktree、分支、HEAD、还没推送的提交、未提交的文件（第 3 步）；
   - 开着的 PR：仓库与编号、head、检查与审查到了哪一步、在等什么；
   - 等负责人回答的事：已登进本项目阶段状态页“待负责人决定”一表的写编号（表的写法见 [`docs/governance/metadata.md#计划与状态页的表`](../../../docs/governance/metadata.md#计划与状态页的表)），只在对话中问过的写原题、候选与提问时刻；
   - 与别的项目会话之间：有往来的是哪几个、各自怎样送达，已发出、还没回复的告知与征询，收到了、还没处理的；
   - 第 2 步留下的作业与定时提醒；
   - 为这份工作另开、交出时还在做或停着的其他会话（如另一个会话写的证明）：标题、所在账号、在做什么，它自己的交接说明或工作记录在哪里；
   - 只在本账号会话记忆中、接手方要用的做法；仓库或项目组 `AGENTS.md` 已经写了的，只写链接或路径；
   - 用量：本窗口用了多少，额度何时恢复（koine 照 [`tools/skills/koine-line/SKILL.md#停下`](../koine-line/SKILL.md#停下) 第 24 步报告）。

   以上工作状态、等负责人回答的事与告知三项，未切换的项目照状态页与消息写；[已切换](../../../docs/governance/tracking.md#台账生效表)的项目照台账的快照写（`ledger` 分支 `snapshot/<项目>-<阶段>/` 的 `tasks.tsv`、`decisions.tsv`、`notices.tsv`，[`docs/governance/metadata.md#t56-台账快照任务`](../../../docs/governance/metadata.md#t56-台账快照任务) 起），项目会话交出时另写本项目租约的状态（各前缀剩余的号段，`leases.tsv`，取代“下一个空号”；已经给了任务会话、还没有登记的号是哪几个、在谁手里）与台账代理的待发队列为空（`npm run -s ledger:write -- flush` 的回答不报待发的事件）。
6. 本会话自己把这次交出告知交接说明列出的项目会话：告知写哪几项、怎样找到它们、找不到或不确定时怎样办，以及交出之后本会话还能不能推进交出的工作、动交接说明列出的 worktree，见 [`docs/governance/tracking.md#一次工作的记录流程`](../../../docs/governance/tracking.md#一次工作的记录流程) 中“交接说明”一条。然后告诉负责人交接说明的路径、交给谁、已告知哪几个会话、要经负责人转告的是哪几个、告知全文在哪里，以及还要负责人做的事（如另开会话）；用量照第 5 步最后一项一并报告。交出之后本会话还收到给交出的工作的告知：接手之前与接手之后各怎样办、怎样找到接手方、找不到或不确定时怎样办，以及追记在哪里，见 [`docs/governance/tracking.md#一次工作的记录流程`](../../../docs/governance/tracking.md#一次工作的记录流程) 中“交接说明”一条。

## 接手

7. 照 [`tools/skills/koine-line/SKILL.md#第一步`](../koine-line/SKILL.md#第一步) 做第 1–4 步（从 `koine-line` 转来的，已经做过）。
8. 先读交接说明（路径由负责人给出，或取 `artifacts/handoff/<阶段>/` 下最新的一份），再读它开头所写的续作文件（[`docs/governance/tracking.md#一次工作的记录流程`](../../../docs/governance/tracking.md#一次工作的记录流程) 中“交接说明”一条）；交接说明末尾的追记也要看。然后在续作文件的“日志”末尾加一行接手，写明自己的送达方式（格式见 [`tools/skills/koine-line/resume-template.md`](../koine-line/resume-template.md)）。
9. 逐个仓库核对：交接说明写的 worktree、分支、HEAD、未推送的提交与未提交的文件，对照实时 Git（`git -C <worktree> status -sb`、`git -C <worktree> log --oneline origin/main..HEAD`）。对不上的写进续作文件的日志，先问交出方或负责人，不去改它。交接说明列出的 worktree 由接手方接着用，没有列出的照 [`tools/skills/koine-line/SKILL.md#第一步`](../koine-line/SKILL.md#第一步) 第 4 步不碰。
10. 开着的 PR、在跑的作业、定时提醒与这份工作的其他会话：逐个看 PR 的 head、检查与审查是否同交接说明相符（`gh pr view <编号> -R casxi-lab/<仓库>`）；经 heavy.sh 跑的作业用 `heavy.sh --status` 查看（[`tools/heavy/README.md#usage`](../../heavy/README.md#usage)），交出方在别的账号时它的工作流与子代理看不到，结果到交接说明所写的位置取。定时提醒在本会话中另设，或问负责人是否还要；交出方的旧提醒还在时，请交出方删去，交出方已经不在的告诉负责人。交接说明列出的这份工作的其他会话，照交接说明所写自己联系、确认它们是否还在，并告知现在由谁接手；找不到或不确定的问负责人（[`docs/governance/tracking.md#一次工作的记录流程`](../../../docs/governance/tracking.md#一次工作的记录流程) 中“交接说明”一条）；要另开的告诉负责人（规格作者、证明作者与审查者怎样分开，见 [`docs/governance/proof-development.md#ai-agent-参与证明`](../../../docs/governance/proof-development.md#ai-agent-参与证明)）。
11. 负责人与别的项目会话：等负责人回答的事照交接说明接着等或再问（问法见 [`tools/skills/koine-record/SKILL.md#决定记录`](../koine-record/SKILL.md#决定记录) 第 20 步）；告诉负责人已经接手，以及第 9、10 步核对出的不一致。本会话自己把接手告知发给交接说明列出的项目会话：告知写哪几项、怎样找到它们、找不到或不确定时怎样办，见 [`docs/governance/tracking.md#一次工作的记录流程`](../../../docs/governance/tracking.md#一次工作的记录流程) 中“交接说明”一条；要经负责人转告的，告诉负责人是哪几个会话、告知全文在哪里。
12. 照 [`tools/skills/koine-line/SKILL.md#续作文件`](../koine-line/SKILL.md#续作文件) 第 12 步改写续作文件的“当前位置”，然后从 [`tools/skills/koine-line/SKILL.md#选任务`](../koine-line/SKILL.md#选任务) 第 5 步起接着做：已有的 worktree 不再新建，切片重取（`npm run -s slice -- <任务编号> --data <数据包>`，数据包见 [`tools/skills/koine-line/SKILL.md#取上下文`](../koine-line/SKILL.md#取上下文)），之后的事写进续作文件。
