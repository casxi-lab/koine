---
kind: plan-change
date: 2026-12-14
baseline: [koine@3386ee6f]
resolves: [OD-D552]
reviews: [{round: 1, role: review, commit: koine@325bbc34, verdict: pass, sha256: ba405bb3313153561c16ff5bf735ecf57a235dcc94b688b0a5929cef3817df5c}]
---

# 计划变更记录：krepi 所挂条目的相对位置加“浮动”“待定”（OD-D552）

- 日期/时区：2026-12-14（America/Los_Angeles；读数写 UTC）。
- 性质：负责人决定的计划变更（[TS-06](../../../docs/governance/task-scoping.md#开工与执行)）：[文档元数据](../../../docs/governance/metadata.md#三格的文法)“三格的文法”落点格中 krepi 所挂条目的相对位置加两词。阶段级变更，不写 `task`、`tasks`；任务行、判据、分母、推进队列、预算与活动位数都不变；照 TS-03 不计入任何任务预算。
- 依据与批准：OD-D552（下一节），变更的内容即所选项。
- 基线：koine@`3386ee6f`（koine#1263 的合并）。

## 负责人的决定

起因：`koine/0.3/C00/T04` 批 3（koine#1266，在途）给 `plans/krepi-target-codes.md`“拆分的代码”补项目名时，10 行 13 处所挂条目的相对位置写作“浮动”（11 处）、“待定”（2 处），文法只给本版、先行、余部，门报 10 处；koine#1266 照基点不改这 10 行，登一条中级发现（文法缺这两词）并征询 krepi。krepi 选由 koine 加词、13 处原词照留：条目表的代码格本身有以落点词作段头的段（如 `koine@3386ee6f:plans/krepi-target-v0.4.md:38` 的“浮动：BP01（…）…”），所挂条目后的“浮动”指的就是这一段，改为“本版”就与条目表对不上；答复存于项目组工件目录 `doc-governance-2026-11-17/koine-03/notices/from-krepi-reply-1266-part4-rows.md`，SHA-256 `db35ef1bebcdf777ee225e9d324bd52177902b74e774819fe0a29d3f78febe50`。

项目会话以问题工具问一题；回答文件 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261214T1825Z.json`，SHA-256 `727d4a6545824977803fd83e45a4f02120f9e3b9fabb6ac855ce014a4300eafa`，`answered_before` 2026-12-14T18:25:35Z：

- **OD-D552**：选推荐项“批准，另开计划变更PR”：只改落点格的相对位置（加“浮动”“待定”）及随之要改的测试，照常告知各项目，在批 4 开批前合入；批 4 再照 krepi 原词给这 10 行补项目名（另两项为“批准，随批 4 一起改”“不改文法”）。属规则，照“登不登号”一条登号，由本记录登进[已决定](../../projects/koine-0.3.md#已决定)。

## 变更

| 位置 | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| `koine@3386ee6f:docs/governance/metadata.md:841`（落点格） | 各带相对位置（本版、先行、余部），照“条目引用”一条读； | 各带相对位置（本版、先行、余部、浮动、待定），照“条目引用”一条读，其中“浮动”“待定”是落点词，指该条目在条目表代码格中以同一落点词作段头的段（负责人 2026-12-14 定，OD-D552）； | OD-D552 |
| `koine@3386ee6f:atlas/extractor/lib/three-cells.ts:59`、`koine@3386ee6f:atlas/shared/model.ts:1080`（注释） | 列三词 | 列五词，注 OD-D552 | 随规则页；不改代码 |
| [0.3 阶段状态](../../projects/koine-0.3.md) | — | “已决定”加 OD-D552 | 规则推出 |

不改：抽取器的代码，它从这一句的括号读词表、按“、”切开（`koine@3386ee6f:atlas/extractor/lib/three-cells.ts:81`），所以括号里只放词、说明写在括号外；部分的版本仍取它的头（这 10 行中带这两词的部分，头也是同一个落点词，不落版本），所挂条目的相对位置只作记录。测试与夹具：读词表的断言（`koine@3386ee6f:atlas/tests/gate/spec-gate.test.ts:405`）读钉在旧提交的夹具副本，不随规则页改。同节的条目表落点（`koine@3386ee6f:docs/governance/metadata.md:843`，段头本可为落点词，即新句所指的一方）与条目引用（`koine@3386ee6f:docs/governance/metadata.md:846`，括号中的“本版”“余部”是举例，不是词表）。“不排”：拆分的代码中没有作相对位置的。krepi 的页（如 `koine@3386ee6f:plans/krepi-target-codes.md:542` 列三词）由 krepi 定。写法表 NM05 的改写本就保留相对位置，不改；发现 DD-359 所说“下一次改三格的文法与写法表时”要补的几型不在 OD-D552 所批之内。逐处的普查在项目组工件目录 `doc-governance-2026-11-17/koine-03/rel-pos/survey.md`。

## 为什么不写 ADR

- 负责人直接定的规则补缺（OD-D552），没有决策任务行；ADR 是决策任务的交付物，同 OD-D543、OD-D550 的计划变更。
- 不改 ADR 决策的含义：定这套文法的 [ADR-0078](../../../docs/decisions/0078-koine-table-spec.md) 决策 10、14 与 [ADR-0075](../../../docs/decisions/0075-koine-org-actions-landing-grammar.md) 决策 7–9 都没有列举相对位置的词；决策 10 说这些括号作落点不改写、只补项目名，13 处原词照留正合此意。页首不加注记，同 OD-D362、OD-D363 改这一节的先例。
- 不增改种类、键或枚举值（[ADR-0042](../../../docs/decisions/0042-document-metadata.md) 决策 5）；落点词表不变，两词原已在表中。

## 后续

`koine/0.3/C00/T04` 批 4 照 krepi 原词给这 10 行补项目名，并处置 koine#1266 登的那条发现；本变更须在批 4 开批前合入。

## 合并

本 PR 不在 [koine 交付计划](../../../plans/koine.md#任务行与执行)“合并”一条要负责人批准之列（计划变更的内容已由 OD-D552 批准），检查与审查过后由会话合并。

## 旧新对照

无：不改编号，不拆分、不取消任务。

## 核对

经 heavy.sh `--short` 跑 `git diff --check`、typecheck、定向 vitest、`--worktree` 数据包、批 4 的可行性探针、钉住引用的解析与 merge-tree；读数在 PR 正文，原始输出在项目组工件目录 `doc-governance-2026-11-17/koine-03/rel-pos/` 的 `checks/` 与 `probe-b4/`。

## 审查

- 复核 1（未参与编写）看 koine@`325bbc34`：可合并（高 0、中 0、低 2）；报告 `doc-governance-2026-11-17/koine-03/rel-pos/rev1/report.md`（SHA-256 `ba405bb3313153561c16ff5bf735ecf57a235dcc94b688b0a5929cef3817df5c`）。项目会话照低 1 改 PR 正文；低 2（状态页一行补“并处置 koine#1266 登的那条发现”）不改：“后续”一节已写。
