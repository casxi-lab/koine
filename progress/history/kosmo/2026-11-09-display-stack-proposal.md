---
kind: plan-change
date: 2026-11-09
tasks: [krepi/0.1/F01/T04]
baseline: [casxi-build@960cc1a]
artifacts: [docs/proposals/kosmo-display-stack.md]
---

# kosmo 显示栈提案先行合入（2026-11-09）

- 日期：2026-11-09（America/Los_Angeles）；负责人决定作于 2026-11-08（定位）与 2026-11-09（A 组、B 组与设计阶段的回答）。
- 性质：只记录负责人决定的计划变更。负责人对设计阶段的 Q1 取 (b)：在 kosmo 的新 ADR 合入之前，先把显示栈提案的立场清单合入 `docs/proposals/`，使 `krepi/0.1/F01/T04` 冻结开工记录时能以它为比较输入。只改 casxi-build；不开工任何任务，不增减编号，不改任何任务行，按 TS-03 不计入任何任务预算与 kosmo 0.1 的实例化预算。
- 依据：负责人 2026-11-09 的回答（A 组 13 题，B 组 74 条整体接受，设计阶段 3 题），记录在项目组工件目录 `/Volumes/Repository/projects/calculator/artifacts/kosmo-long-term-2026-11-08/`（不入库）中的 `decisions.md`，题目、候选与推荐默认在同一目录的 `research/final-questions.md` 与 `design/questions.md`。A4、A5、A8 的回答已由 PR #263 按 A13 (a) 登记为 krepi 两个任务的已定输入，该节导言记 2026-11-08 的定位（[计划变更](../../../plans/krepi-id-migration.md#随-kosmo-显示栈定位的计划变更2026-11-09)）。
- 基线：casxi-build 分支 `docs/kosmo-display-stack-proposal`，起点 main@`960cc1a`（含 PR #263）；实现仓库不涉及。

## 负责人回答的落点

提案各项的编号见 [提案](../../../docs/proposals/kosmo-display-stack.md) 的“一览”。

| 题 | 所取的候选 | 落在提案哪一项 |
| --- | --- | --- |
| 方向 3、4（2026-11-08） | kosmo 是桌面环境与 GUI 开发框架，承接显示协议、显示服务器与合成、工具包与桌面环境 | 1、2、11 |
| 设计 Q1 | (b) 立场清单在 kosmo 的新 ADR 之前以只记录负责人决定的计划变更合入 | 性质；合入方式；不在本提案中（kyma、kalyx 的意见） |
| 设计 Q2 | (a) 维持排法，“交给 F01/T04 可运行的端口”这条利不兑现 | 用途（`krepi/0.1/F01/T04` 一条） |
| A13 | (a) 已定输入，先以只改 casxi-build 的小计划变更登记 | 效力（PR #263 第 1–4 条） |
| A4 | (c) 自有协议加 Wayland 对照表 | 1 |
| A5 | (a) 设备服务式分界，子项按推荐 | 2–9；14（理由一段的研究判断列为未定） |
| A8 | (c) 短按经服务器，保留键长按经 krepi 驱动直通 supervisor | 6、9、10 |
| A3 | (a) 在基础 crate 上自建，子项 (a) | 11、13 |
| A6 | (a) 自建 Lean 工程到 A2，子项按推荐 | 11（子项 (i)、(iii)）、12（推荐默认中的胶水与端口等级） |
| A10 | (a) 1.0 含 Wayland 兼容服务，子项按推荐 | 1（子项 (i)、(ii)）；不在本提案中（子项 (iv)） |
| A12 | (a)，子项 (a) | 1、4、5、8、10、11 的需求文档与新需求；不在本提案中 |
| A2 | (b)，子项 (i)–(v) 按推荐 | 各项的 kosmo 一侧承接（显示协议 v0 暂定、无头与嵌套的服务器骨架、客户端库、桌面环境策略核心） |
| B07 | 推荐默认 | 10 |
| B10 | 推荐默认 | 14 |
| B25 | 推荐默认 | 12 |
| B26 | 推荐默认 | 1、2、4、5、8、12 |
| B27 | 推荐默认 | 9 |
| B30 | 推荐默认 | 10、13 |
| B36 | 推荐默认 | 5 |
| B37 | 推荐默认 | 11 |
| B41 | 授权 Pi 5 上的参考测量，开工时先确认命令 | 11 |
| B51 | 推荐默认 | 5 |
| B53 | 推荐默认 | 1 |
| B55 | 推荐默认 | 不在本提案中（触摸参数的评审意见） |
| B56 | 推荐默认 | 3、6、7、14 |

## 产出

- [提案](../../../docs/proposals/kosmo-display-stack.md)：14 项立场，每项写 kosmo 的立场、要 krepi 提供的接口或行为、出处与 kosmo 一侧的承接；PR #263 第 1–4 条在引号内逐字引用，引号外的转述只作索引；末尾为未定的事项与不在本提案中的事项。kosmo 0.1 的新任务只写作“kosmo 的新 ADR 所定的 0.1 任务”，不写编号；文中的“0.1”指重新实例化之后的 0.1，在那之前现行 0.1 计划与 ADR-0030 仍有效（提案的“效力”）。
- [kosmo 0.1 状态](../../projects/kosmo-0.1.md)：更新时间改为 2026-11-09，导言加一句；状态表与发现登记不改。
- [krepi 0.1 状态](../../projects/krepi-0.1.md)：`krepi/0.1/F01/T04` 状态行的说明列末尾加一句与提案的链接；别处不改。

## 与任务行的关系

`krepi/0.1/F01/T03`、`krepi/0.1/F01/T04`、`krepi/0.1/F01/T05` 都没有开工记录。`krepi/0.1/F01/T04` D1 已写明以已合入的提案为比较输入，本次不改它的任务行；另两个任务行没有提到提案，本次也不改，提案对它们只作参考（TS-01）。kosmo 0.1 的现行计划（ADR-0030）与目标全集不改；提案的核对任务随 kosmo 的新 ADR 入库。判据条数、依赖、预算与推进队列的位次都不变，所以不在旧编号对照登记。

## 未做

- kosmo 的新 ADR 与 kosmo 0.1 的重新实例化，以及新 ADR 合入之后提案与它的逐项核对。
- 给 kyma 选型的评审意见（新 ADR 合入之后补上）；给 kalyx 的三项意见（随新 ADR 送审发出）。
- 告知 krepi 会话：本次不给其他会话发消息，留给合入本变更的会话或负责人。
- 仓库根 `README.md` 对 `docs/proposals/` 的说明（System 提案、krepi 决策任务的比较提案与 CAS 提案记录）与 `CONTRIBUTING.md` 文档信息归属表中的提案两行（System、CAS）都没有写到 kosmo 的提案，本次没有改，留给 kosmo 的新 ADR 同一提交改写。
- 没有 commit、push，没有运行 cargo。

## 检查

- `.venv/bin/python scripts/check-docs.py` 的最后一行：

  ```text
  PASS: markdown=599, links=6602, anchors=2085, milestones=31, tasks=226, capabilities=23, interfaces=22, cas_milestones=49, cas_tasks=207, cas_aliases=31, cas_stage_milestones=23, cas_stage_tasks=141, krepi_stages=1, krepi_stage_milestones=19, krepi_stage_tasks=84, krepi_stage_depth=17, krepi_stage_handoffs=3, krepi_stage_blocked=0, krepi_stage_cancelled=3, krepi_stage_checkpoints=5, kalyx_stages=2, kalyx_stage_milestones=16, kalyx_stage_tasks=55, kalyx_stage_depth=10, kalyx_stage_handoffs=3, kalyx_stage_blocked=0, kalyx_stage_cancelled=0, kalyx_stage_checkpoints=2, kosmo_stages=1, kosmo_stage_milestones=6, kosmo_stage_tasks=12, kosmo_stage_depth=7, kosmo_stage_handoffs=2, kosmo_stage_blocked=0, kosmo_stage_cancelled=0, kosmo_stage_checkpoints=1, kyma_stages=1, kyma_stage_milestones=1, kyma_stage_tasks=3, kyma_stage_depth=1, kyma_stage_handoffs=0, kyma_stage_blocked=0, kyma_stage_cancelled=0, kyma_stage_checkpoints=0, kyto_stages=1, kyto_stage_milestones=1, kyto_stage_tasks=2, kyto_stage_depth=1, kyto_stage_handoffs=0, kyto_stage_blocked=0, kyto_stage_cancelled=0, kyto_stage_checkpoints=0, cas_records=9
  ```

- `git diff --check` 无输出；两份新文件（未跟踪）另以 `grep` 核对，没有行尾空白。
- 提案的 `路径:行`「摘录」按本分支的文件逐处核对，30 处，0 处有问题。`krepi/0.1/F01/T04` 状态行第 4 列 275 个字符（≤300）。
