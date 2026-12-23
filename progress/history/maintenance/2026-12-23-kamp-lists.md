---
kind: maintenance
date: 2026-12-23
resolves: [DD-490, DD-509]
---

# 2026-12-23：skill、交付计划与模板的项目列举补上 kamp 与 krino（DD-509）

- 日期/时区：2026-12-23（America/Los_Angeles）。
- 执行：koine 0.3 项目会话派出写作，分支 `docs/koine-kamp-lists`，基点 koine@`02c9db2f`。检查与审查写在 PR 正文。

## 依据

- DD-509（中）：kamp 立项（koine#1627，[ADR-0116](../../../docs/decisions/0116-kamp-project.md)）之后，koine 的五份 skill、交付计划与两份模板列举项目时没有 kamp，其中 `koine-review` 与两份模板连 krino 也没有。kamp 自己登的是 [WD-02](../../projects/kamp-0.1.md#发现登记)，由 kamp 核对之后处置，本记录不动它。
- 顺带的两条：DD-490（低）要求规则页与 `koine-plan-change` 第 6 步都写“各项目”，规则页已由 koine#1627 改，第 6 步由本记录改，一并处置。DD-275（中）中 skill 与模板的列举由本记录改完；它的另一半，即 CI 克隆与抽取器中写死的仓库名单，照旧 OPEN。
- 逐处看那句话说的是什么，再定加不加：每个项目都有的规则，先在 [kamp 交付计划](../../../plans/kamp.md) 与 [读法表](../../../docs/governance/task-scoping.md#读法表) kamp 一列核到同一条才加；只说已切换到台账的项目，或记当时决定的，不加。能不列名而意思不变的，改为指向项目键表、仓库键表或读法表，下一个项目立项时不用再改。
- 只改列举与因此要改的字，不改规则的含义，不改任何任务行、判据、推进队列与状态值；不对应任务行、不占活动位、不计预算。

## 改了的

| 处 | 改动 |
| --- | --- |
| `koine-line`、`koine-impl-pr`、`koine-review` 开头的用途句 | 会话靠它找到 skill，照旧列名：都加 kamp，`koine-review` 另加 krino |
| `koine-line` 第 20 步、`koine-plan-change` 第 11 步、`koine-impl-pr` 第 11 步（合并） | 逐个项目的链接改为 `plans/<项目键>.md#任务行与执行` 与 [项目键表](../../../docs/governance/metadata.md#项目键表)；七份交付计划都有“合并”一条 |
| `koine-record` 第 4 步、`koine-plan-change` 第 9 步（活动位核对） | 改为“其他项目照各自交付计划‘活动位核对’一条”。原文说 kyto 还没有权威页（MD-29），现在不成立：MD-29 已处置，[kyto 交付计划](../../../plans/kyto.md#任务行与执行) 有这一条 |
| `koine-plan-change` 第 6 步（迁移对照） | 改为“各项目”；读法表 TS-06 一行七格都把迁移对照读作该次计划变更的历史记录 |
| `koine-plan-change` 第 12 步（决策任务） | 改为“其他项目”，指向 `plans/<项目键>.md#任务行与执行`。kamp 的做法不同，另写一句：它的交付计划没有“决策任务”一条，指向读法表 TS-03 一行 kamp 一格 |
| `koine-plan-change` 第 15 步（ADR 编号） | “krino 的状态不计”改为“其余项目的状态不计”；由 koine 的项目会话代领的，改为没有切换到台账的项目（现为 kamp）与回退之后的 krino。krino 已切换，“切换之前”去掉；另写明代领的 ADR 的 `projects` 要加 `koine`；与 [编号与租约](../../../docs/governance/metadata.md#编号与租约) 相符 |
| `koine-line`“两种写法”、`koine-record` 第 2 步（从哪个 worktree 运行写入工具） | 改为“koine 以外的项目”。前一处仍在“已切换”一条之下，现在不管 kamp；后一处管 kamp：`record new` 不看切换状态，项目与 worktree 不合即拒（`koine@02c9db2f:atlas/ledger/write/record.ts:508`） |
| `koine-record` 第 20 步（负责人问题） | 改为“koine、krepi 以外的项目”照各自的“精简规则”；正文在 kalyx 一份，其余各份写“同 kalyx” |
| `koine-review` 第 2 步（评审分级） | 改为“koine、krepi 以外的项目”照各自的“精简规则” |
| `koine-review` 第 2、4、5、6 步（代理预算含不含记录 PR 的审查，开工记录的审查怎样记、写在哪里） | kamp 写在它的“精简规则”（koine#1640）；krino 的交付计划还没有写，写明还没有权威页，指到 krino 的发现 FD-10 |
| [koine 交付计划](../../../plans/koine.md) 的“编号与文件”、“共享页面的改动”与“跨项目关系” | 改为“其他各项目”，后两处指明是读法表中 koine 以外的各列；讲切换的一句注明 0.3 的 C01 没有 kamp，它要不要、何时切换还没有定（DD-510） |
| [`templates/task-start.md`](../../../templates/task-start.md) 的“基线”与“审查” | 实现仓库指向 [仓库键表](../../../docs/governance/metadata.md#仓库键表)；不写“审查”一条的，改为“其他项目” |
| [`templates/integration-record.md`](../../../templates/integration-record.md) | 编号中的项目指向项目键表 |

## krino 还没有写的

krino 的交付计划没有写两件事：代理预算含不含记录 PR 的审查，开工记录的审查写在哪里。krino 的项目会话已登 FD-10，由它自己的计划变更写；写好之后，koine 改 `koine-review` 的四处。kamp 原来同样没有写，已由 koine#1640 补上。S 级任务的单份记录除外：冻结一节的草稿审阅记入草稿 PR 正文与工件目录（读法表 TS-06 一行 kosmo 一格；krino 同）。

## 特意不改的

- `koine-plan-change` 第 15 步的“五个项目都为台账”：指的是 koine、kalyx、kosmo、kyto 与 krepi，kamp 与 krino 都不算。
- `koine-plan-change` 第 9 步所列三份交付计划的护栏：只是举例。
- koine 交付计划“项目边界”中的两处“五个项目”：目标全集三格的迁移（ADR-0075）与活动位数（OD-D202），记的是当时的决定。
- `templates/integration-record.md` 的“krepi / kalyx / kosmo 与应用仓库”：kamp 与 krino 是应用仓库，已在其中。
- `tools/skills/README.md`、续作模板、`koine-handoff` 与其余八份模板没有这类列举。

## 谁受影响

- **kamp**：照这五份 skill 与两份模板写记录、改计划、开 PR 与审查时，各步都说到了 kamp。
- **krino**：`koine-review` 与两份模板现在把它算进来。
- **koine**：改共享页面的 PR，从此也告知 kamp 的项目会话。
- **krepi、kalyx、kosmo、kyto**：做法不变；已写成与正在写的记录都不用改。
- 会话用的是 `skills-live`：本 PR 合并、它快进之后才看得到新的写法（[更新](../../../tools/skills/README.md#更新)）。
