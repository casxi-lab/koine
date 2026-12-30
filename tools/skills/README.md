# koine 的工作流 skill

本目录是 casξ 各项目的任务会话与项目会话所用 Claude Code skill 的源文件：六个 skill，加上推进任务用的续作文件模板，由 `koine/0.1/A01/T04` 交付（[开工记录](../../progress/history/koine/2026-11-20-a01-t04-start.md)）。源文件在 koine 中版本化、本机经链接装进会话开工目录下的 `.claude/skills/`，这是负责人的决定 OD-D13（[`progress/projects/koine-0.1.md#已决定`](../../progress/projects/koine-0.1.md#已决定)）。开工目录有两个：Claude rc 的根目录 `/Volumes/Repository`（OD-D454）与兼容入口 `Calculator/`；兼容入口保留期间两处各装一份链接（读法，负责人确认，OD-D456）。两项见 [`progress/projects/koine-0.3.md#已决定`](../../progress/projects/koine-0.3.md#已决定)。会话从 [`AGENTS.md`](../../AGENTS.md) 中“开工、续作、选任务”一行（指向 `koine-line`）进入。

## 六个 skill

| skill | 什么时候调用 | 覆盖的事 |
| --- | --- | --- |
| [`koine-line`](koine-line/SKILL.md) | 每次开工或续作 | 第一步、取切片、续作文件（[模板](koine-line/resume-template.md)）、转到其余五个、在 Antigravity 里开与续任务会话 |
| [`koine-record`](koine-record/SKILL.md) | 写任务记录 | 开工、批次、关闭、停止、决定五种记录与 S 级任务的单份记录，以写入命令 `record new` 写出 |
| [`koine-plan-change`](koine-plan-change/SKILL.md) | 改计划、写 ADR 或实例化下一版 | 计划变更、ADR、实例化下一版 |
| [`koine-impl-pr`](koine-impl-pr/SKILL.md) | 在实现仓库开 PR | 实现仓库的 PR，以及随后在 koine 写的记录 |
| [`koine-review`](koine-review/SKILL.md) | 一轮审查 | 审查轮次 |
| [`koine-handoff`](koine-handoff/SKILL.md) | 交出或接手一个项目会话的工作 | 交接（交出与接手） |

## 写法

- `SKILL.md` 没有 YAML 头：`tools/` 下的文件不带它（[`docs/governance/metadata.md#哪里必需`](../../docs/governance/metadata.md#哪里必需)）。第一个非空行是一句用途，Claude Code 拿它当 description；后面是唯一的一级标题。
- 只写步骤与链接；规则的正文留在链接到的页面，改 skill 时也不把它抄进来（例外见 [ADR-0091](../../docs/decisions/0091-koine-antigravity-swarm.md) 决策 5）。
- 只在会话记忆中、仓库里还没有权威页的规则，skill 不写，登记在 koine 当前版本状态页的发现登记（哪一页见 [`plans/koine.md#版本`](../../plans/koine.md#版本) 的版本表）。
- 用中文写（[`CONTRIBUTING.md#目录与语言`](../../CONTRIBUTING.md#目录与语言)）；skill 的名称、命令与路径用代码格式。
- 不授予任何操作，也不改任何设置：不写 `allowed-tools`、`hooks` 一类字段，不写以感叹号加反引号开头、展开时就会执行的命令；安装与更新不动任何账号目录中的 `settings.json`、权限规则与记忆。

## 安装

合并本目录首个版本的会话做一次，装过之后不再重跑。`skills-live` 是只读的 worktree，detached 在 `origin/main`，不在里面提交，也不改其中的文件；两处 `.claude/skills/`（`/Volumes/Repository/.claude/skills/` 与兼容入口 `/Users/erthoaers/Documents/Calculator/.claude/skills/`）下各有六个条目，各是一个符号链接，指向它的 `tools/skills/` 中的同名目录；兼容入口保留期间两处都要有。

```sh
K=/Users/erthoaers/Documents/Repository/projects/calculator
git -C $K/repos/koine fetch origin
git -C $K/repos/koine worktree add --detach $K/worktrees/koine/skills-live origin/main
for d in /Volumes/Repository /Users/erthoaers/Documents/Calculator; do
  mkdir -p $d/.claude/skills
  for s in koine-line koine-record koine-plan-change koine-impl-pr koine-review koine-handoff; do
    ln -sn $K/worktrees/koine/skills-live/tools/skills/$s $d/.claude/skills/$s
  done
done
```

循环用 `ln -sn`：链接已经在的，只报 File exists。用 `ln -s` 重跑会跟着已有的链接，在 `skills-live` 的 `tools/skills/<名称>/` 里再建一个链接，它的 `status --porcelain` 就不再为空，下一节的核对不通过。

## 更新

每合并一个改了 `tools/skills/` 的 PR，由合并它的会话快进 `skills-live` 并核对两个树 ID；推进任务的 skill `koine-line` 的第一步（第 3 步）做同样的比较。

```sh
K=/Users/erthoaers/Documents/Repository/projects/calculator
git -C $K/repos/koine fetch origin
test -z "$(git -C $K/worktrees/koine/skills-live status --porcelain)"
git -C $K/worktrees/koine/skills-live merge --ff-only origin/main
test "$(git -C $K/worktrees/koine/skills-live rev-parse HEAD:tools/skills)" = \
     "$(git -C $K/repos/koine rev-parse origin/main:tools/skills)"
```

- 第二条不通过，说明有人改过这个 worktree：不快进，报告。
- 合并的 PR 新增了一个 skill：快进之后只给它在两处 `.claude/skills/` 各加一个链接（下面的命令），不要重跑“安装”一节的循环。改名的，先删去两处 `.claude/skills/` 下旧名的那个链接，再给新名加链接。
- 合并的 PR 改了某个 skill 的第一个非空行，或增删、改名了 skill：快进之后接着照 [Antigravity 的转发层](#antigravity-的转发层) 重跑生成脚本。
- 在线的会话没有看到改动时，用 `/reload-skills` 或新开一个会话。

```sh
K=/Users/erthoaers/Documents/Repository/projects/calculator
s=<新 skill 的名称>
for d in /Volumes/Repository /Users/erthoaers/Documents/Calculator; do
  ln -sn $K/worktrees/koine/skills-live/tools/skills/$s $d/.claude/skills/$s
done
```

## Antigravity 的转发层

Antigravity 的会话从工作区的 `.agents/skills/<名称>/SKILL.md` 读 skill，那里的文件要有 YAML 头。`Calculator/.agents/skills/` 下的六个转发文件由 [`agy-session skills`](../../atlas/deploy/README.md#sessions-in-antigravity) 生成，不手改：头里的说明取源文件的第一个非空行，正文让会话去读 `skills-live` 中的源文件。

- **什么时候重跑。** 改了某个 skill 的第一个非空行，或增删、改名了 skill 的，快进 `skills-live` 之后由同一个会话重跑，再加 `--check` 核对。只改正文的不用重跑。删去或改名的，旧名的转发目录命令不删，照它的提示手工删去，再 `--check`。没有跟上时，`agy-session open` 不开会话。

  ```sh
  S=/Users/erthoaers/Documents/Repository/projects/calculator/repos/koine/atlas/deploy/agy-session
  $S skills
  $S skills --check
  ```

- **没有转发层的会话。** `/Volumes/Repository` 下没有装转发层；经 `agentapi` 开的会话可以没有工作区。这两种会话都从 `skills-live` 的 `tools/skills/<名称>/SKILL.md` 读，路径由开会话的一方写在提示里，怎样算调用见 [`docs/governance/tracking.md#一次工作的记录流程`](../../docs/governance/tracking.md#一次工作的记录流程) 中“工作流与子代理也调用 skill”一条。

## 清理的例外

`skills-live` 长期保留。按磁盘清理的条件它会被当作可以删的 worktree；例外写在 [`progress/WORKSPACE.md`](../../progress/WORKSPACE.md) 中它的一行，清理之前先看那一行。

## 各账号能否加载

四个账号的本机会话按开工目录读各自那一处的链接：从 `/Volumes/Repository` 开工的读 `/Volumes/Repository/.claude/skills/`，从兼容入口 `Calculator/` 开工的读 `Calculator/.claude/skills/`；两处的链接都指向同一个 `skills-live`。逐个账号的核对方法与判定照开工记录的 D1（[冻结判据](../../progress/history/koine/2026-11-20-a01-t04-start.md#冻结判据)）：由该账号自己的会话（或负责人为它新开的会话）回报所见的 skill 名称，并调用一次 `koine-line`；推进 koine 的会话不在账号目录里运行任何命令。结果写进该任务的关闭记录。
