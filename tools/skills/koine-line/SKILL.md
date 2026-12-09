推进 casξ 的一条任务线（krepi、kalyx、kosmo、kyto 或 koine 的阶段任务）时先调用：开工与续作的第一步、取任务切片、续作文件，再按手上的事转到另外五个 skill。

# koine-line：推进线

这里只有步骤与链接，规则以链接到的页面为准。链接文字是 koine 仓库内的路径：到任务的 worktree 里按这个路径打开，或用 `git -C <koine 主 checkout> show origin/main:<路径>` 读；别从本文件所在的目录出发解析相对链接，经 `Calculator/.claude/skills/` 解析会打开 `Calculator/` 下另一份同名文件。安装、更新与各账号的加载核对见 [`tools/skills/README.md`](../README.md)。项目组的 `~/Documents/Repository/projects/calculator/AGENTS.md` 不在仓库中、不能链接，用到它的步骤写出这个路径与其中的节名。标“仓库中还没有权威页”的步骤，所用规则登记在该步链接的发现登记中。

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
4. 每个要动的仓库都看一遍根目录、分支、HEAD 与未提交的改动（[`AGENTS.md`](../../../AGENTS.md) 第一条）；别的会话留下的东西不碰。接手别人交出的线时，做完这一步转到 `koine-handoff` 的“接手”一节（[`tools/skills/koine-handoff/SKILL.md#接手`](../koine-handoff/SKILL.md#接手)）。

## 选任务

5. 打开这条线的阶段状态页与阶段计划的推进队列；文件在哪里见 [`docs/governance/tracking.md#标识与职责`](../../../docs/governance/tracking.md#标识与职责)。
6. 活动位的总则是 [`docs/governance/task-scoping.md#排序与记录`](../../../docs/governance/task-scoping.md#排序与记录) 的 TS-17、TS-18；各项目的读法在它的交付计划“任务行与执行”一节，koine 在 [`docs/governance/task-scoping.md#读法表`](../../../docs/governance/task-scoping.md#读法表) 的 koine 一列。只接活动位上的任务，一次只做一个。
7. 任务的范围只按任务行（[`docs/governance/task-scoping.md#任务行`](../../../docs/governance/task-scoping.md#任务行) 的 TS-01）；途中看到的别的问题去登记，不顺手改（[`docs/governance/task-scoping.md#开工与执行`](../../../docs/governance/task-scoping.md#开工与执行) 的 TS-08）。

## 取上下文

8. 在 `worktrees/<仓库>/<主题>/` 从 `origin/main` 新建 worktree（位置见 [`progress/WORKSPACE.md`](../../../progress/WORKSPACE.md)）。记录都写在 koine，所以总要一个 koine 的 worktree；动实现仓库时另建那个仓库的。
9. 在 koine worktree 的 `atlas/` 中取切片，命令与选项见 [`atlas/README.md#use`](../../../atlas/README.md#use)：

   ```sh
   cd <koine worktree>/atlas
   npm ci
   npm run sync -- --worktree .. --out <工件目录>/data
   npm run -s slice -- <任务编号> --data <工件目录>/data > <工件目录>/slice.txt
   ```

   `npm ci` 每个 worktree 做一次；不改 koine 时，也可以把推送程序的数据包（`artifacts/atlas-pusher/work/data/`）复制一份到工件目录，作 `--data`。
10. 先读切片的必读层，再读开工记录 `context` 所列、切片没有给全的节。切片已知的两处限制：上限截断，复核的结论见 [`docs/decisions/0066-koine-page-split-review.md#上下文清单d5`](../../../docs/decisions/0066-koine-page-split-review.md#上下文清单d5) 决策 14–16（0.1 的 DD-29）；指针的来源，见 [`progress/projects/koine-0.1.md#已处置`](../../../progress/projects/koine-0.1.md#已处置) 的 DD-31。

## 续作文件

11. 头一次开工时，把续作模板 [`tools/skills/koine-line/resume-template.md`](resume-template.md)（在会话中是 `${CLAUDE_SKILL_DIR}/resume-template.md`）复制到项目组工件目录，例如 `artifacts/<用途>/STATE.md`；它不进任何仓库。
12. 每换一步就整段改写“当前位置”；“日志”只往末尾加，一行一件事，开头写 UTC 时间（两节的格式见 [`tools/skills/koine-line/resume-template.md`](resume-template.md)）。
13. 临时文件、仓库副本与原始输出放在哪里，见项目组的 `~/Documents/Repository/projects/calculator/AGENTS.md`（“会话规则”一节中“不用 `/tmp`”一条，不在仓库中）。

## 按手上的事转到别的 skill

把下面这些事交给工作流或子代理做时，提示中写什么、结果怎样核对，见 [`docs/governance/tracking.md#一次工作的记录流程`](../../../docs/governance/tracking.md#一次工作的记录流程) 中“工作流与子代理也调用 skill”与“派出代理写明模型与推理等级”两条。

14. 写开工、批次、关闭、停止或决定记录：调用 `koine-record`（[`tools/skills/koine-record/SKILL.md`](../koine-record/SKILL.md)）。
15. 改计划或写 ADR：调用 `koine-plan-change`（[`tools/skills/koine-plan-change/SKILL.md`](../koine-plan-change/SKILL.md)）。
16. 在实现仓库开 PR、合并：调用 `koine-impl-pr`（[`tools/skills/koine-impl-pr/SKILL.md`](../koine-impl-pr/SKILL.md)）。
17. 发起或回应一轮审查：调用 `koine-review`（[`tools/skills/koine-review/SKILL.md`](../koine-review/SKILL.md)）。

## 检查、合并与收尾

18. 检查：koine 照 [`CONTRIBUTING.md#提交前检查`](../../../CONTRIBUTING.md#提交前检查)，与 CI 唯一的作业 `check` 同一组命令，新建的 worktree 在 `atlas/` 中 `npm ci` 一次，不建 `.venv`；实现仓库照它自己的 README。重任务经 heavy.sh，用法见 [`tools/heavy/README.md#usage`](../../heavy/README.md#usage)，哪些命令必须经它见项目组的 `~/Documents/Repository/projects/calculator/AGENTS.md`（“重任务”一节，不在仓库中）。
19. 改共享页面（哪些页算，见 [`plans/koine.md#用语`](../../../plans/koine.md#用语)）的 PR，告知与合并的时机照 [`plans/koine.md#任务行与执行`](../../../plans/koine.md#任务行与执行) 中“共享页面的改动”一条。
20. 合并：照这条线交付计划“任务行与执行”中的“合并”一条（[`plans/koine.md#任务行与执行`](../../../plans/koine.md#任务行与执行)、[`plans/krepi.md#任务行与执行`](../../../plans/krepi.md#任务行与执行)、[`plans/kalyx.md#任务行与执行`](../../../plans/kalyx.md#任务行与执行)、[`plans/kosmo.md#任务行与执行`](../../../plans/kosmo.md#任务行与执行)、[`plans/kyto.md#任务行与执行`](../../../plans/kyto.md#任务行与执行)）。合并的 PR 动了 `tools/skills/`，接着照 [`tools/skills/README.md#更新`](../README.md#更新) 快进 `skills-live`。
21. 清理用过的 worktree：清理的条件见项目组的 `~/Documents/Repository/projects/calculator/AGENTS.md`（“会话规则”一节中“磁盘清理”一条，不在仓库中）；`skills-live` 不在清理之列，见 [`progress/WORKSPACE.md`](../../../progress/WORKSPACE.md) 中它的一行。

## 停下

22. 碰到 TS-07 的任一停止条件（[`docs/governance/task-scoping.md#开工与执行`](../../../docs/governance/task-scoping.md#开工与执行)）：调用 `koine-record` 写停止记录。
23. 负责人只是叫暂停一下：怎样处理，见 [`docs/governance/tracking.md#一次工作的记录流程`](../../../docs/governance/tracking.md#一次工作的记录流程) 中讲“先停一下”的一条。
24. 一个工作窗口结束：koine 照 [`plans/koine.md#任务行与执行`](../../../plans/koine.md#任务行与执行) 中“额度”一条报告用量；再改写续作文件的“当前位置”，代理用量一项也写上。要把线交给别的会话或账号，接着调用 `koine-handoff`，照它的“交出”一节做（[`tools/skills/koine-handoff/SKILL.md#交出`](../koine-handoff/SKILL.md#交出)）。
