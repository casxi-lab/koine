---
kind: maintenance
date: 2026-12-10
resolves: [OD-D405]
---

# 2026-12-10：交接前后的告知由会话自己发（OD-D405）

- 日期/时区：2026-12-10（America/Los_Angeles）。
- 依据：负责人的长期指示 OD-D405（见[负责人的决定](#负责人的决定)）。维护 PR，照 OD-D327 派，写作 1 + 复核 1；不对应任何任务行，不占活动位，不计入任何预算，检查与审查都过之后由项目会话合并；不写 ADR。先例：[OD-D429 的维护记录](2026-12-10-krino-label.md)、[OD-D437 的维护记录](2026-12-10-image-concurrency.md)、[DD-290 的维护记录](2026-12-10-single-gate-review.md)（koine#1124）。
- 执行：作者代理 1 名，分支 `koine/maint-handoff-notices`，基点 koine@`87c127ea`（koine#1124 的合并），先用 Skill 工具调用 `koine-line`、`koine-record` 与 `koine-handoff`；原始输出在项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-03/maint-handoff-notices/`（不入库，下称工件目录）。

## 问题

- [跟踪约定](../../../docs/governance/tracking.md#一次工作的记录流程)“交接说明”一条写“交接说明列出有往来的项目会话；接手后由负责人转告它们，不发给旧会话”（koine@87c127ea:docs/governance/tracking.md:96）。这一句是 0.1 的 DD-48 的处置：负责人 2026-11-20 以问题工具定写进项目组 AGENTS 的“交接说明”一条（[`koine/0.1/A01/T04` 关闭记录](../koine/2026-11-20-a01-t04-close.md)），后随 0.1 的 OD-D18 移入跟踪约定（koine@`fd71e4de`）。
- `koine-handoff` 照它写了三处：页首一段“要列出哪些项目会话、由谁转告”（koine@87c127ea:tools/skills/koine-handoff/SKILL.md:5），第 6 步“还要负责人做的事（另开会话、转交告知等）”与“交接说明要列出哪些项目会话、由谁转告它们”（`:28`），第 11 步“要不要告诉别的项目会话现在由谁接手、由谁转告”（`:36`）。第 5 步交接说明“与别的项目会话之间”一项不写各会话怎样送达（`:21`）。
- koine 0.3（2026-12-09）与 kosmo 0.2（2026-12-10）的项目会话交接时，告知都由会话自己发，与上面几处不符；有的项目会话不在本机的 Claude Code 中，要照它写明的方式送达，交接说明中没有一项写这个。

## 负责人的决定

- **OD-D405**（长期指示）：项目会话“Koine 0.3 [3feee0]”接手 koine 0.3 之后，负责人在对话中主动指示，不是问题工具（没有题面与选项），原话：“不需要我转告，交接后联系其他会话都由你自行告知，遇到无法联系上的再通知我”。回答文件 `doc-governance-2026-11-17/koine-03/owner-answers-od-d405.json`，SHA-256 `a1a1e8a6374bfa501c988e80d9b779134a5ce4d8fc94ffedeff0f4950d21caef`，`answered_before` 2026-12-10T05:48:23Z（America/Los_Angeles 为 2026-12-09）。它的 `note` 写明：“交接说明”一条随下一份合适的计划变更或规则改动改写，或由记录登进“已决定”；到 koine@`87c127ea` 为止两样都没有做。
- **再次指示**：负责人 2026-12-10（2026-12-11T02:26Z）在 kosmo 0.2 的项目会话中说（原话）：“tracking.md 的交接说明该改改了，每次交接后应该自行找到会话告知，如果找不到或不确定再通过我转告”；由 kosmo 0.2 的项目会话转给 koine 0.3 的项目会话，存在项目组工件目录 `doc-governance-2026-11-17/koine-03/notices/from-kosmo-takeover-20261211.md` 第 3 条，SHA-256 `a3f8cfbefec0125e304316f654c7ef58f00d18ade14afba41a0e361c78de8dd9`。它重申 OD-D405，并写明“不确定”时同样经负责人，不另编号。
- 它取代的只是 DD-48 处置时所定的“由负责人转告”。同一处置中交出之后交出方不再推进、不动交接说明列出的 worktree，DD-49 的路径写法，ADR-0079 决策 4、5 的分工，以及台账切换之后交接说明另写的租约与待发队列，都不改。

## 改法

| 位置 | 改动 |
| --- | --- |
| [跟踪约定](../../../docs/governance/tracking.md#一次工作的记录流程)“交接说明”一条 | 旧句“交接说明列出有往来的项目会话；接手后由负责人转告它们，不发给旧会话；”改写为：交接说明另列各会话的送达方式；交出方在交出时、接手方在接手后各自告知这些会话，各写哪几项；找收方照什么，不发给已交出的旧会话；找不到或不确定能否送达的才经负责人转告，并告诉负责人是哪几个会话、告知全文在哪里。其后 DD-48 一句与本条其余各句不改 |
| `tools/skills/koine-handoff/SKILL.md` 页首一段 | “由谁转告”改为“交接前后由谁告知它们” |
| 同文件第 5 步“与别的项目会话之间”一项 | 加“各自怎样送达” |
| 同文件第 6 步 | 先由本会话自己把交出告知交接说明列出的项目会话（写哪几项、怎样找、找不到或不确定时怎样办，链接到上面一条），再告诉负责人交接说明的路径、交给谁、已告知哪几个会话、要经负责人转告的是哪几个，以及还要负责人做的事（如另开会话）；删去“转交告知等”；末句（交出之后收到的告知追记在交接说明末尾）不改 |
| 同文件第 11 步 | “要不要告诉别的项目会话现在由谁接手、由谁转告”改为本会话自己把接手告知发给交接说明列出的项目会话（链接同上），要经负责人转告的告诉负责人是哪几个会话 |
| [koine 0.3 状态](../../projects/koine-0.3.md#已决定) | “已决定”按编号在 OD-D404 之后加 OD-D405 一行，记入本记录 |

读法与设计定：

- 交出方在交出时也告知：OD-D405 的原话说交接后联系其他会话都由会话自己告知，不分交出与接手；kosmo 0.2 的项目会话 2026-12-10 交出时照负责人的话自己告知了各项目会话，并写明接手方接线之前给它的告知怎样处理。两份告知各写哪几项为设计定，随本 PR 审阅。
- skill 只写步骤与链接，告知写哪几项、怎样找、找不到时怎样办都只在跟踪约定写（[`tools/skills/README.md`](../../../tools/skills/README.md) 的“写法”）。
- 交接前后的告知不是台账的 `notice.send`：它的种类只有共享页面的改动、合并前告知、征询、切换与回退、跨项目前提的转告与判据要求的其他告知（[文档元数据](../../../docs/governance/metadata.md#告知与回执)），其余往来照旧只走消息。

别处不改：在 koine@`87c127ea` 上检索 `docs/`、`tools/skills/`、`plans/`、`CONTRIBUTING.md`、`AGENTS.md`、`progress/WORKSPACE.md` 与 `templates/` 中的“转告”“转交”“转达”“负责人转”与讲接手、交接之后的文字（清单在工件目录 `grep-relay.txt`），与本条相抵的只有上面几处。其余的不关交接之后的告知：台账的告知种类“跨项目前提的转告”（koine@87c127ea:docs/governance/metadata.md:595，ADR-0080 决策 9）；项目会话不在线时由负责人转交（koine@87c127ea:plans/koine.md:107，koine@87c127ea:plans/koine-0.3.md:5、`:375`），与 OD-D405“联系不上的再通知负责人”相合；没有项目会话的仓库转告负责人（koine@87c127ea:plans/koine.md:58）；评审视角或送审材料经负责人转给别的项目会话（koine@87c127ea:docs/governance/task-scoping.md:80，koine@87c127ea:plans/kyto.md:150、`:184`）；任务、判据或对象的“转交”（如 koine@87c127ea:docs/governance/task-scoping.md:47）。ADR、提案、研究、已关闭阶段的计划与迁移对照中的同类文字只记当时，不改。

## 检查

在 koine@`e4dcc531` 上运行（其后只改本记录），重任务经 `heavy.sh --short`，日志在工件目录 `e4dcc531/`：

| 检查 | 结果 |
| --- | --- |
| `git diff --check origin/main...HEAD` | 无输出 |
| `npm run typecheck`、`native:build` | 通过 |
| `--worktree` 数据包 | error、warning 都为 0（诊断都是 info），`gate-*`、`active-slot-mismatch`、`next-step-shape` 与 `link-*` 都为 0；所改三页没有诊断，本记录只有 info `record-size`；OD-D405 为 decided，决定者为本记录，不带任务 |
| 定向 vitest：`tests/stages`、`tests/links` | 11 个文件、278 例通过 |
| `ci-extract`：克隆中以 main 的 koine@`87c127ea` 为第一父合本分支（模拟合并 `700ffff0`） | 通过，warning 5 条与登记表相符 |
| merge-tree | 对 main、koine#1126、koine#1128 无冲突；对 koine#1125、koine#1127 在状态页各有两处冲突，都在它们与 main 上 koine#1124 的改动之间（以 main 代本分支也是这两处），不涉 OD-D405 一行 |

`atlas/` 的代码与测试不改；`atlas/` 在跟踪约定中只读台账生效表与工作状态、验证结果的取值表，本 PR 都不改，全量 vitest 不在本机跑，由 PR 上的作业 `check` 跑。

## 审查

〔待派〕

## 告知

本 PR 改共享页面 `docs/governance/tracking.md`（“交接说明”一条）与 `progress/projects/koine-0.3.md`（“已决定”加 OD-D405 一行），并改 skill `koine-handoff`。照 [koine 交付计划](../../../plans/koine.md#任务行与执行) 的“共享页面的改动”，开 PR 时与合并之前由项目会话告知 krepi、kalyx、kosmo、kyto 与 krino 的项目会话：各项目正在写的记录不受影响；合并之后，各项目会话交接时照改后的一条自己发交出告知与接手告知，交接说明列出各会话的送达方式，找不到或不确定的才经负责人转告。合并之后照 [`tools/skills/README.md`](../../../tools/skills/README.md#更新) 快进 `skills-live`。
