---
kind: plan-change
date: 2026-12-13
baseline: [koine@a7715188]
resolves: [OD-D543, OD-D544, OD-D545, OD-D548]
reviews: [{round: 1, role: review, commit: koine@9a4a99f3, verdict: changes, sha256: 8d19b5e8f306daa153dcd5cc8e07f552a2dd01b5f869f132eef0856ea63fd1ce}, {round: 1, role: verify, commit: koine@32c56bdf, verdict: changes, sha256: 11719bfe593fa9be41a52087a0c2557627ca183c275cbab44cd49d3aec4fdf30}]
---

# 计划变更记录：负责人回答的登号分类与引法各项目共用，合并批准不登号（OD-D543、OD-D544、OD-D545）

- 日期/时区：2026-12-13（America/Los_Angeles；读数写 UTC）。
- 性质：负责人决定的计划变更（[TS-06](../../../docs/governance/task-scoping.md#开工与执行)）：[koine 交付计划](../../../plans/koine.md#任务行与执行)“负责人的回答”一条的分类移进 [文档元数据](../../../docs/governance/metadata.md#负责人的回答文件)，作六个项目共用的“登不登号”一条，不登号回答的引法一并统一。阶段级变更，不写 `task`、`tasks`，任务行、判据、分母、推进队列与预算都不变；按 TS-03 不计入任何任务预算。
- 依据：OD-D543、OD-D544、OD-D545（下一节）。
- 批准：负责人 OD-D548（下一节）。
- 基线：koine@`a7715188`（koine#1242 的合并）。

## 负责人的决定

负责人批准合并 koine#1242，照 OD-D531 的“改规则页或仓库设置的 PR 的批准”登为 OD-D542（回答文件 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261214T0430Z.json`，SHA-256 `91b8fc82c1624b36ccaface126d5a96c08defe749519d8e58185bc10d07e01b4`）。随后问合并批准怎么还登号，在对话中说“改，各项目间不应该有规则尺度的差异”；项目会话以问题工具问两题，回答文件 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261214T0437Z.json`，SHA-256 `501f32975b4c7ae1e77c57567297431d079872c116ecb5e8752f9c536dd9f0d3`，`answered_before` 2026-12-14T04:37:39Z：

- **OD-D543**（第 1 题）：选推荐项“五项目同一分类，合并批准一律不登号”：koine 的分类作各项目（含 krino）共用的规则；任何 PR 的合并批准（含改规则页的）只留回答文件，ADR、计划变更的批准仍登号；OD-D542 不登行，号算用过（另一项为“照 koine 现行不变”；题面列出 kalyx、kosmo、kyto、krino、krepi 与 koine，“五项目（含 krino）”读作这六个项目）。
- **OD-D544**（第 2 题）：选推荐项“照写，只是不登号”：不登号的回答照写回答文件，状态页与台账不记（另一项为“合并批准不写回答文件”）。

复核 1 的中 3 指出条文把 koine 的引法扩成各项目共用，推荐引法回到只管 koine；项目会话因负责人 OD-D543 时的原话“各项目间不应该有规则尺度的差异”把这一项交负责人定，以问题工具问一题，回答文件 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261214T0537Z.json`，SHA-256 `05e00cf8b78685d116d2a9676e9b483fc2ace8efca1bf957b2a39ae6fac19cd3`，`answered_before` 2026-12-14T05:37:07Z：

- **OD-D545**：选推荐项“一并统一成路径加 SHA-256”：各项目此后在记录与 PR 正文中引不登号的回答，都写回答文件在项目组工件目录中的路径与完整 SHA-256，已合并的记录不动；进队前的告知写明 krepi、kalyx、kyto 要改的写法（另一项为“只统一登不登，引法照旧”，即复核 1 的推荐）。题面写明这一答属规则，登号。

复核 1、改正 1、核对 1（改后通过，照改）之后，五个项目会话都无异议，项目会话以问题工具请负责人批准，回答文件 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261214T0620Z.json`，SHA-256 `39ce9d5a6d26baf65dd2bf42f48b796ace77c2849c80c803319df6216943668d`：

- **OD-D548**：选推荐项“批准，CI 过后合并”（另两项为“先给我看改动再定”“暂不合并”）。这是计划变更的批准，照现行规则登号。

四条由本记录登进 [0.3 阶段状态](../../projects/koine-0.3.md#已决定)的“已决定”，不带任务。

## 变更

| 位置 | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| `koine@a7715188:docs/governance/metadata.md:648` 之后 | — | 新加“登不登号”一条，细目照 `koine@a7715188:plans/koine.md:104`，改两处：规则一类删去“改规则页或仓库设置的 PR 的批准”；“实现、部署、homelab 与记录 PR 的合并批准”改为“任何 PR 的合并批准（含改规则页或仓库设置的 PR）”。另加：登不登号都写回答文件，不登号的不进“已决定”、台账不写 `decision.*`（OD-D544）；停止条件下负责人只对本批认可的例外与读法归登号一侧；兼为计划变更、实例化或 ADR 的批准时照那一项登号，设置的取值仍属规则；前缀与登在哪里照旧；引不登号的回答写路径与完整 SHA-256，各项目共用（OD-D545）；自本 PR 合并起适用于此后登记的回答，已登的行不回收 | OD-D543、OD-D544、OD-D545；“照那一项登号”为设计定，停止条件一项照字面与 OD-D531 的 U8 推出 |
| `koine@a7715188:docs/governance/metadata.md:648` | 登不登决定编号照各项目现行规则 | 照下一条 | OD-D543 |
| `koine@a7715188:docs/governance/metadata.md:627` | 登不登号见 koine 交付计划 | 见本节“登不登号” | OD-D543 |
| `koine@a7715188:plans/koine.md:104` | 两类的全部细目 | 只留 koine 的（登为 OD-D、登在哪里、回答号的写法为设计定），登不登与引法链共用一条 | OD-D543、OD-D545 |
| `koine@a7715188:plans/koine.md:70`、`koine@a7715188:plans/koine-0.3.md:74` | 链“负责人的回答”一条 | 链共用一条 | OD-D543 |
| `koine@a7715188:plans/kalyx.md:95`“负责人问题” | 负责人的决定只写进 ADR 与决策表 | 登号的只写进 ADR 与决策表，不登号的只留回答文件，登不登号链共用一条 | OD-D543（改含义，见下） |
| `koine@a7715188:docs/decisions/0054-koine-project.md:18` | — | 页首“后续变更”末尾加注记，正文不改 | OD-D543、OD-D545 |
| `koine@a7715188:tools/skills/koine-plan-change/SKILL.md:15`、`koine@a7715188:tools/skills/koine-record/SKILL.md:43` | 照本项目现行规则 | 照各项目共用的一条 | OD-D543 |
| `koine@a7715188:templates/krepi-spec-review.md:49` | 负责人批准：日期与记录链接 | 日期、回答文件的路径与完整 SHA-256 与记录链接 | OD-D545 |
| `koine@a7715188:progress/projects/koine-0.3.md:345` 之后 | — | 加 OD-D543、OD-D544、OD-D545、OD-D548 | 规则推出 |

kalyx 的原句照字面要求负责人的决定都进决策表，与“只留回答文件”一类不合；kosmo、kyto、krino 的“精简规则”照它（`koine@a7715188:plans/kosmo.md:209`、`koine@a7715188:plans/kyto.md:177`、`koine@a7715188:plans/krino.md:117`），随它改、页面不动。这是改其他项目页面的含义（`koine@a7715188:plans/koine.md:13`），由负责人 OD-D543 定。

不改的：`koine@a7715188:docs/governance/tracking.md:37`；各状态页的导言与已登的行；各交付计划的编号表与“合并”一条；已关闭的 `koine@a7715188:plans/koine-0.1.md:45`、`koine@a7715188:plans/koine-0.2.md:45`；`koine@a7715188:tools/archive-offload/README.md:235`（批准本不登号）；其余 `templates/` 与 `atlas/`（不依赖这一分类）。写引法的只有 krepi 规格审查模板的“负责人批准”一条（`koine@a7715188:templates/krepi-spec-review.md:49`），随本条改；krepi 陈述 PR 描述的 `Approval` 写审查记录的编号（`koine@a7715188:plans/krepi.md:273`），不是引回答，不改；其余交付计划、模板与 skill 没有写引法的句子，OD-D545 只改此后的写法。逐处的理由见项目组工件目录 `doc-governance-2026-11-17/koine-03/answer-numbering/survey.md`。

## 为什么不写 ADR

- `metadata.md` 只加一条规则、改两处指向，不增改种类、键或枚举值，照 ADR-0042 决策 5（`koine@a7715188:docs/decisions/0042-document-metadata.md:55`）不另写 ADR，同 OD-D531 的[计划变更](2026-12-13-answer-numbering-review-plan-change.md#为什么不写-adr)。
- 没有 ADR 的决策文字定“各项目照各自规则登号”：ADR-0080 决策 15、34 定回答文件、回答号的序列与切换前照现行写法；ADR-0042 决策 16 定表的结构；ADR-0076 决策 30 定代理数记入开批事件，与新规则同向；ADR-0087 决策 34 使共用一条照样适用于 krino。“照各项目现行规则”一句只在规则页。
- ADR-0054 决策 2 限的是 koine 的任务自行改其他项目的含义；本次由负责人直接定、对各项目一并适用；照 OD-D532 给 ADR-0042 加注记的先例，在 ADR-0054 页首加一句注记，正文不改。

## OD-D542

照 OD-D543 不登行，号算用过、不再分配。[od-d532-cleared.tsv](../../data/koine-0.3/od-d532-cleared.tsv) 照数据目录 README（`koine@a7715188:progress/data/koine-0.3/README.md:139`）“随该记录合入，不再改”，状态页导言后的一段照 `koine@a7715188:docs/governance/metadata.md:412` 只列 OD-D532 清理的号，都不加；已用由本记录与 OD-D543 一行写明。

## 过渡

- 已登的行不回收、不清理（同 OD-D531 的读法）：已登的合并批准照留，如 koine 的 OD-D129、OD-D401，krepi 按批并登的 head 批准。共用一条自本 PR 合并起适用于此后登记的回答，含此前作答而尚未登记的；引法同样只管此后的记录与 PR 正文。
- 本 PR 的合并批准同时是本计划变更的批准，照新规则登号，负责人批准后登为 OD-D548。
- 不改 `atlas/`；OD-D543、OD-D544、OD-D545 在台账中的试写照 OD-D524 由项目会话做。

## 旧新对照

无：不改编号，不拆分、不取消任务。

## 核对

经 heavy.sh `--short` 跑 `git diff --check`、typecheck、定向 vitest、`--worktree` 数据包与 merge-tree；读数与所据的提交在 PR 正文，原始输出在项目组工件目录 `doc-governance-2026-11-17/koine-03/answer-numbering/` 的 `checks/` 与 `fix1/checks/`。

## 审查

复核 1 由 1 名未参与编写的代理对 koine@`9a4a99f3` 做：改后可合并（高 0、中 7、低 6）；报告在项目组工件目录 `doc-governance-2026-11-17/koine-03/answer-numbering/rev1/report.md`（SHA-256 见 `reviews`）。

- 改正 1：先合 main（koine#1245 的 OD-D541 与本 PR 的两行按号序并排）；中 1、2、4–7 与低 1–6 照报告的改法改，中 7 的注记连 OD-D545 同写；中 3 不取推荐项，照负责人 OD-D545 取报告写的另一做法：引法为各项目共用，删去“本条只统一登不登”的限定，告知写明 krepi、kalyx、kyto 要改的写法。
- 核对 1（未参与编写）对 koine@`32c56bdf`：改后通过（高 0、中 1、低 2）；报告 `doc-governance-2026-11-17/koine-03/answer-numbering/ver1/report.md`，SHA-256 `11719bfe…`。中 1（krepi 规格审查模板的引法）、低 2 照改，低 1 改 PR 正文。

## 告知

本 PR 改共享页面（`docs/governance/metadata.md`、`docs/decisions/`、`plans/`、`tools/skills/` 与 0.3 状态页）。开 PR 时征询另五个项目会话（项目组工件目录 `doc-governance-2026-11-17/koine-03/notices/2026-12-14-open-1251.md`）：krino、kyto 无异议；krepi 无异议，并请写明停止条件的单次例外归哪一侧，照复核 1 的中 4 写进登号一侧；kalyx、kosmo 无异议（kosmo 另确认没有要随改的页）。进队之前与合并之后再告知：登不登号照共用一条，合并批准不登号、回答文件照写，前缀与登在哪里不变，已登的行不动；kalyx 的“负责人问题”随之改，kosmo、kyto、krino 经继承同改；此后引不登号的回答都写路径与完整 SHA-256（OD-D545），krepi（现只写回答号）、kalyx（现写文件名加 SHA-256 前缀）、kyto（现写路径、不写 SHA-256）要改，krepi 的规格审查记录照模板新句写，已合并的记录不动。

krepi 回执（同目录 `from-krepi-consult-1251.md`，SHA-256 `feac416399aea200f091efec2e6164218222c69c6adc6a44a2c228c5dfe80893`）的处置：碰到停止条件时负责人只对本批认可、不做计划变更的例外与读法归登号一侧。依据：字面（判据的读法含一次性的放宽，冻结清单是 TS-06 的分母，只留回答文件一侧没有例外与读法）；OD-D531 的[两类的界线](2026-12-13-answer-numbering-review-plan-change.md#两类的界线)定 U8 判据登号，所据的分类复核写明含判据的一次性放宽，先例为只对一批的 OD-D161。照适用时点一句，krepi 批 2 中尚未登记的这类回答登号，已随批 1 记录合并的照留。

## 后续

- 合并之后照 [`tools/skills/README.md`](../../../tools/skills/README.md#更新) 快进 `skills-live`。
