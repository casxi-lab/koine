---
kind: plan-change
date: 2026-12-26
baseline: [koine@e8aee3000, kamp@e7a2a0293]
findings: [WD-63, WD-64, WD-65]
defers: [WD-63, WD-64, WD-65]
resolves: [OD-W24, OD-W25]
answers: [koine-20261226T1056Z, kamp-20261226T2313Z]
reviews: [{round: 1, role: review, commit: koine@fa8ef235b, verdict: changes, sha256: b78146933afbc74b26b840aef3f2562c8b9cdc641d3a2d687344e5e4a6a1bd64}]
---

# 计划变更记录：0.1 过门时没有了结的三件期限，登成延后的发现

- 日期/时区：2026-12-26（America/Los_Angeles；时刻都是 UTC）；基线 koine@e8aee3000，kamp@e7a2a0293；接在 koine#2053（koine@31deaf122）之后，“原文”照它改过的字。
- 性质：负责人批准的计划变更，项目会话做，单独一个 koine PR，按 TS-03 不计入任何任务预算。0.1 的任务行、判据、分母、依赖、推进队列与阶段门都不变。
- 依据：负责人 2026-12-26T23:13:58Z 作答，`artifacts/kamp/owner-answers/owner-answers-kamp-20261226T2313Z.json`，SHA-256 `194ce7366b7bc463c1d9568f10ab6eefd6e331efd89724120a585120f6da8ed5`。
  - **OD-W24**：三件怎样跟，选“登成延后事项（推荐）”，没有选“各建一个小任务”。
  - **OD-W25**：Q-C13 作不作废，选“作废（推荐）”。
- 随带的一句：ADR-0116 页首写任务会话的账号照用量选，依据是 OD-D694（`artifacts/koine/0.4-line/answers/owner-message-koine-20261226T1056Z.json`，SHA-256 `25933b38e9c6fd0c30cbd7cc4f893fbb32223dda7bf0441cf1b66ded3a05315a`），是 koine#2053 留到这次续的，不属上面两项。
- 来历：`kamp/0.1/E01/T00` D6 逐件核对期限，草稿原写各建一个 S 级任务（`artifacts/kamp/0.1-e01-t00/plan-change-draft.md`，SHA-256 `363af68c08c8c9809efd290d2232f0bac1ae1851c7eda33e762f20524613efc4`）。koine 的项目会话照代码核过：0.2 还没有实例化，任务只能留在 0.1，那要改阶段门；建议改登发现。

## 延后的三条

都由 kamp 的项目会话跟。解除条件到了，由负责人指定承接的任务（可以是下一阶段的），以 `finding.reopen` 移回。那时 0.2 多半还没有实例化，没有任务可以指定；没有开着的版本，或不用建任务就办得完的，由项目会话办完，用计划变更记录的 `resolves` 直接了结（会话的读法，负责人选的字是“条件到了再指定任务”）。台账到期不自动提醒；对方一侧也有登记，见末列。

| 发现 | 跟到什么算完 | 解除条件 | 最晚 | 对方一侧 |
| --- | --- | --- | --- | --- |
| WD-63 正式的分界 ADR 合入 | ADR 合入 koine main，告知 kalyx、kosmo、kyklo | kyklo 可以公开的整理稿交来，或 kosmo 0.3 过门（近路要它），或 kalyx 0.6 开始实例化，先到者 | kalyx 0.7 实例化之前（硬）；走 kosmo 主机版本的近路时，krepi 0.2 实例化之前（软） | [kalyx 目标全集](../../../plans/kalyx-target-scope.md) 0.7 的前提；kosmo 的 UD-195；kyklo 的整理稿就是 `kyklo/0.1/C00/T00` D1 要交的 `docs/proposals/kyklo-boundary-entries.md`，含七条的“怎样检查”、次序表与译表，现在没有日期（kyklo 的项目会话 2026-12-26 答） |
| WD-64 坐标平面的两条必需项（kosmo-7 之一、之二） | kosmo 的任务判据写有这两条，记下任务号与判据号；第一条随主机版本先做的，先记那一处，两条都有了才算完 | 那一版，或先放图层宿主的主机版本，实例化草稿出来；在它合并之前核对 | 那一版实例化时（硬） | kosmo 的 UD-197、UD-195 |
| WD-65 数据应用与金融各归哪个组件（data-1 的第一件，Q-C14） | 负责人定下，告知 kalyx、kosmo、kyklo | kalyx 0.6 开始实例化 | 照 B69，kalyx 0.6 实例化之前问；硬期限是金融在 kalyx 0.7、两样在 kosmo 结构化数学版实例化之前 | kosmo 的 OD-U07 |

- WD-65 不是现在催负责人定：他 2026-11-09 整体接受的推荐默认写着“现在不定”，在 kalyx 0.6 或 kosmo 0.8 实例化之前定（[ADR-0033](../../../docs/decisions/0033-kosmo-long-term-plan.md) 的 B69）。后一个时点晚于两版的前提，所以照前一个问；同时问 Q-C10。
- 期限表里另三件已了结：IF-12 的登记（[kosmo 目标全集](../../../plans/kosmo-target-scope.md) 的 kamp 补登一行）、kosmo-3 之二与 kosmo-2 之二（OD-U158）。逐件的核对将写在 `kamp/0.1/E01/T00` 的记录里。

## 变更

| 位置 | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| [交付计划](../../../plans/kamp.md#标签与滚动实例化) 的“过门时交代期限” | 由计划变更各建一个 S 级任务，没有开着的版本时也照建 | 由计划变更登成延后的发现，不建任务，由项目会话跟；解除条件到了再指定任务，没有任务可指定的由项目会话了结 | OD-W24 |
| [目标全集](../../../plans/kamp-target-scope.md) 的“从全集到版本计划”第 9 条 | 同上 | 同上，写上三条发现的号；“拆分的代码”讲 Z04 的一句、[L 域](../../../docs/research/kamp-target/l-document-app.md) 一句跟着改 | OD-W24 |
| [ADR-0116](../../../docs/decisions/0116-kamp-project.md) 页首“后续变更” | — | 决策 8 末段改为登发现；决策 10 的 Q-C13 已作废；任务会话的账号照用量选（OD-D694）。正文不改 | OD-W24、OD-W25；OD-D694 |
| 目标全集的“负责人已定的”与“未决事项”、[共用约定](../../../docs/research/kamp-target-foundations.md) | Q-C13 在未决事项的两张表里，未答的共 12 题 | 移到“负责人已定的”，写作废；未答的共 11 题；“研究的推荐”一条不再引它 | OD-W25 |
| 讲 kosmo-2 之二的各处：目标全集的“两条外部链”与 0.5 一节、退法表两行、条目表的 kosmo-2 之二与 kosmo-10、“要别的项目决定的”；共用约定一句；[V 域](../../../docs/research/kamp-target/v-viewport.md) 一行 | 先请 kosmo 写清那一版的门；谈不成时照 Q-C13 | 已答：用 kosmo 仓库里的替身图层走通就算，不等 kamp、kyklo 先交图（OD-U158，koine#1838）。用不上的三种试法与退法删去 | 随 OD-W25 |
| 交付计划“锁 kosmo”一条 | 例外另问（Q-C13，还没有答） | 要例外时另问负责人 | OD-W25 |
| [Z 域](../../../docs/research/kamp-target/z-engineering.md) 页首 | — | 注明讲这几件的各处是那以前的话 | 随上 |

## 旧新对照

无：不改编号，不拆分、不取消任务。Q-C13 的号照留，不再用。

## 核对

- 没有新增、改写或取消任务行，依赖图、活动位、预算与止损线不受影响。
- `kamp/0.1/E01/T00` D6 写“没有了结的，把计划变更的草稿交负责人”，这份就是；判据不改。
- 改动由脚本写，每处原文先核对恰好出现一次；“要别的项目决定的”里 kosmo 一条照 [条目表](../../data/kamp-0.1/c02-t01-items.tsv) 的状态一列重写。
- 审查：级 0，1 轮 1 个视角，对准 koine@fa8ef235b，结论是要改，没有必改，应改 6、可改 7，都已采纳。最要紧的两条：解除条件到时可能没有任务可以指定，补了怎样了结；目标全集漏改的三处旧话。
- 抽取器与其余检查以本 PR 的 CI 为准。
