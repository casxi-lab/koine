---
kind: plan-change
date: 2026-12-13
baseline: [koine@a7715188]
resolves: [OD-D543, OD-D544]
---

# 计划变更记录：负责人回答的登号分类各项目共用，合并批准不登号（OD-D543、OD-D544）

- 日期/时区：2026-12-13（America/Los_Angeles；读数写 UTC）。
- 性质：负责人决定的计划变更（[TS-06](../../../docs/governance/task-scoping.md#开工与执行)）：[koine 交付计划](../../../plans/koine.md#任务行与执行)“负责人的回答”一条的分类移进 [文档元数据](../../../docs/governance/metadata.md#负责人的回答文件)，作六个项目共用的“登不登号”一条。阶段级变更，不写 `task`、`tasks`，任务行、判据、分母、推进队列与预算都不变；按 TS-03 不计入任何任务预算。
- 依据：OD-D543、OD-D544（下一节）。
- 批准：〔待批〕
- 基线：koine@`a7715188`（koine#1242 的合并）。

## 负责人的决定

负责人批准合并 koine#1242，照 OD-D531 的“改规则页或仓库设置的 PR 的批准”登为 OD-D542（回答文件 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261214T0430Z.json`，SHA-256 `91b8fc82c1624b36ccaface126d5a96c08defe749519d8e58185bc10d07e01b4`）。随后问合并批准怎么还登号，在对话中说“改，各项目间不应该有规则尺度的差异”；项目会话以问题工具问两题，回答文件 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261214T0437Z.json`，SHA-256 `501f32975b4c7ae1e77c57567297431d079872c116ecb5e8752f9c536dd9f0d3`，`answered_before` 2026-12-14T04:37:39Z：

- **OD-D543**（第 1 题）：选推荐项“五项目同一分类，合并批准一律不登号”：koine 的分类作各项目（含 krino）共用的规则；任何 PR 的合并批准（含改规则页的）只留回答文件，ADR、计划变更的批准仍登号；OD-D542 不登行，号算用过（另一项为“照 koine 现行不变”）。
- **OD-D544**（第 2 题）：选推荐项“照写，只是不登号”：不登号的回答照写回答文件，状态页与台账不记（另一项为“合并批准不写回答文件”）。

两条由本记录登进 [0.3 阶段状态](../../projects/koine-0.3.md#已决定)的“已决定”，不带任务。

## 变更

| 位置 | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| `koine@a7715188:docs/governance/metadata.md:648` 之后 | — | 新加“登不登号”一条，细目照 `koine@a7715188:plans/koine.md:104`，改两处：规则一类删去“改规则页或仓库设置的 PR 的批准”；“实现、部署、homelab 与记录 PR 的合并批准”改为“任何 PR 的合并批准（含改规则页或仓库设置的 PR）”。另加：兼为计划变更、实例化或 ADR 的批准时照那一项登号，设置的取值仍属规则；前缀与登在哪里照旧 | OD-D543、OD-D544；“照那一项登号”为设计定 |
| `koine@a7715188:docs/governance/metadata.md:648` | 登不登决定编号照各项目现行规则 | 照下一条 | OD-D543 |
| `koine@a7715188:docs/governance/metadata.md:627` | 登不登号见 koine 交付计划 | 见本节“登不登号” | OD-D543 |
| `koine@a7715188:plans/koine.md:104` | 两类的全部细目 | 只留 koine 的（登为 OD-D、登在哪里），登不登链共用一条 | OD-D543 |
| `koine@a7715188:plans/koine.md:70`、`koine@a7715188:plans/koine-0.3.md:74` | 链“负责人的回答”一条 | 链共用一条 | OD-D543 |
| `koine@a7715188:plans/kalyx.md:95`“负责人问题” | 负责人的决定只写进 ADR 与决策表 | 写进 ADR 与决策表，登不登号链共用一条，不登号的只留回答文件 | OD-D543（改含义，见下） |
| `koine@a7715188:tools/skills/koine-plan-change/SKILL.md:15`、`koine@a7715188:tools/skills/koine-record/SKILL.md:43` | 照本项目现行规则 | 照各项目共用的一条 | OD-D543 |
| `koine@a7715188:progress/projects/koine-0.3.md:345` 之后 | — | 加 OD-D543、OD-D544 | 规则推出 |

kalyx 的原句照字面要求负责人的决定都进决策表，与“只留回答文件”一类不合；kosmo、kyto、krino 的“精简规则”照它（`koine@a7715188:plans/kosmo.md:209`、`koine@a7715188:plans/kyto.md:177`、`koine@a7715188:plans/krino.md:117`），随它改、页面不动。这是改其他项目页面的含义（`koine@a7715188:plans/koine.md:13`），由负责人 OD-D543 定。

不改的：`koine@a7715188:docs/governance/tracking.md:37`；各状态页的导言与已登的行；各交付计划的编号表与“合并”一条；已关闭的 `koine@a7715188:plans/koine-0.1.md:45`、`koine@a7715188:plans/koine-0.2.md:45`；`koine@a7715188:tools/archive-offload/README.md:235`（批准本不登号）；`templates/`、ADR 与 `atlas/`（不依赖这一分类）。逐处的理由见项目组工件目录 `doc-governance-2026-11-17/koine-03/answer-numbering/survey.md`。

## 为什么不写 ADR

- `metadata.md` 只加一条规则、改两处指向，不增改种类、键或枚举值，照 ADR-0042 决策 5（`koine@a7715188:docs/decisions/0042-document-metadata.md:55`）不另写 ADR，同 OD-D531 的[计划变更](2026-12-13-answer-numbering-review-plan-change.md#为什么不写-adr)。
- 没有 ADR 的决策文字定“各项目照各自规则登号”：ADR-0080 决策 15、34 定回答文件、回答号的序列与切换前照现行写法；ADR-0042 决策 16 定表的结构；ADR-0076 决策 30 定代理数记入开批事件，与新规则同向；ADR-0087 决策 34 使共用一条照样适用于 krino。“照各项目现行规则”一句只在规则页。
- ADR-0054 决策 2 限的是 koine 的任务自行改其他项目的含义；本次由负责人直接定、对各项目一并适用。

## OD-D542

照 OD-D543 不登行，号算用过、不再分配。[od-d532-cleared.tsv](../../data/koine-0.3/od-d532-cleared.tsv) 照数据目录 README（`koine@a7715188:progress/data/koine-0.3/README.md:139`）“随该记录合入，不再改”，状态页导言后的一段照 `koine@a7715188:docs/governance/metadata.md:412` 只列 OD-D532 清理的号，都不加；已用由本记录与 OD-D543 一行写明。

## 过渡

- 已登的行不回收、不清理（同 OD-D531 的读法）：已登的合并批准照留，如 koine 的 OD-D129、OD-D401，krepi 按批并登的 head 批准；共用一条自本 PR 合并起适用。
- 本 PR 的合并批准同时是本计划变更的批准，照新规则登号，号由项目会话在批准后登。
- 不改 `atlas/`；OD-D543、OD-D544 在台账中的试写照 OD-D524 由项目会话做。

## 旧新对照

无：不改编号，不拆分、不取消任务。

## 核对

经 heavy.sh `--short` 跑 `git diff --check`、typecheck、定向 vitest、`--worktree` 数据包与 merge-tree；读数与所据的提交在 PR 正文，原始输出在项目组工件目录 `doc-governance-2026-11-17/koine-03/answer-numbering/checks/`。

## 告知

本 PR 改共享页面（`docs/governance/metadata.md`、`plans/`、`tools/skills/` 与 0.3 状态页）。开 PR、进队之前与合并之后，项目会话告知另五个项目会话：登不登号照共用一条，合并批准不登号、回答文件照写，前缀与登在哪里不变，已登的行不动；kalyx 的“负责人问题”随之改，kosmo、kyto、krino 经继承同改。

## 后续

- 合并之后照 [`tools/skills/README.md`](../../../tools/skills/README.md#更新) 快进 `skills-live`。
