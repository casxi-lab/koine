---
kind: plan-change
date: 2026-12-26
task: krepi/0.1/V00/T20
tasks: [krepi/0.1/V00/T20]
baseline: [koine@3b24fe9e5, krepi@bb716d7f]
reviews: [{round: 1, role: review, draft_sha256: "7ac255a73a23f0097b543b4cc40cbac25b22f88b44574025f43170c1f524f18f", verdict: changes, sha256: "4cb11b7ba986dfce80abd94d835b8d30581bfe03417e6fa14586ac8a9f048717"}, {round: 1, role: verify, draft_sha256: "794ccf4cc41cd8735e6622ed300898c8702ff67e8d3efe597eec08ef66ba6186", verdict: changes, sha256: "4f0d11f7b8d4609f8e07b958db05e97383ce6017675d4f8cfc6ad6aba7423443"}]
answers: [krepi-644]
---

# 计划变更记录：krepi/0.1/V00/T20 收 KD-465 与 KD-495，用例数与名单位置改到现状

- 日期/时区：2026-12-26（America/Los_Angeles）。
- 性质：开工时做的计划变更（TS-06），与 [开工记录](2026-12-26-v00-t20-start.md) 同一个 PR。按 TS-03 不计入任何任务预算。
- 依据：项目会话照 `krepi-644` 第 4 题（OD-K189，到 2026-12-28T09:07:11Z 为止）（`artifacts/krepi/answers/owner-answers-krepi-644.json`，`e48438870032d80db56560c63d94fa07db59d6c0c4db5a0d1aa9282f4f634678`）所定，**不是负责人的回答**。题与答在项目组工件目录 `artifacts/krepi/v00-t20/questions/`（不入库）：`q-01.md`（`45117474b863e38602174b3c63e9b79c8277dcdb153ebf73816fc26248b32661`）、`q-01-answer.md`（`72ec90dab10939fc4c2351c111a74951a1778121381054bec7589356f2b1d480`）。
- 基线：koine@`3b24fe9e5`，krepi@`bb716d7f`。

## 变更

任务还没有开工，没有冻结过的分母，也没有勾选过的判据。

| 位置 | 原文 | 改为 |
| --- | --- | --- |
| [`krepi/0.1/V00/T20`](../../../plans/krepi-0.1-v00.md)，交付物 | — | 加一句：收 KD-465 与 KD-495 |
| 同行，D2 | — | 加一句：四处测试起 Git 都经公用库的一个函数，一条测试核对它去掉三个 Git 变量 |
| 同行，D4 | “现为 156 与 159” | 开工时为 182 与 185，`krepi/0.1/V07/T01` 的登记 PR 合并之后为 185 与 188；移走时照当时的 `cases.json` |
| [krepi 交付计划](../../../plans/krepi.md#任务行与执行)，“规模上限的读法” | 点名 `xtask/src/formal/qualify.rs` 的冻结名单 | 写明移走之后的新位置与何时换 |
| [krepi 0.1 数据目录](../../data/krepi-0.1/README.md) | — | 登记本任务的两张表 |
| [ADR-0110](../../../docs/decisions/0110-krepi-single-repository.md)，“后续变更” | “暂无” | 加一句：kalyx 0.3 追加了一次同步；正文不改 |

## 理由

- **KD-465。** 本任务本来就要给测试建公用函数；另立任务做，要为几十行多过一次完整门。它会写坏真仓库，等不到自然的承接任务。限度：只改测试，插入不超过 40 行，不动门的生产代码；超过就不做，发现留 OPEN。
- **KD-465 写进 D2，不另立一条。** 每行至多 6 条判据（TS-02），这一行已有 6 条；核的是公用库的函数，与 D2 同一处。
- **KD-495。** 改后每个调用点拿到的工具与改前相同，不是门行为的改动（只有没人直接传的 `PremiseTerms` 由构建改为审计，见开工记录）；以后漏写新的调用点，编译不过。
- **ADR-0110 的注记。** 只写已成事实的部分。两边的先后等 Kalyx 冻结基线之后写进关闭记录。

## 不改的

D1、D3、D5、D6、不含、依赖、规模与预算（M，≤4 个 krepi PR，完整门 ≤2 次）、推进队列的位次与活动位；ADR-0110 的决策与正文。

## 旧新对照

无：没有新增、拆分、作废或改号。

## 核对

- 各处原文在所在的行或页里各恰好出现一次，由脚本替换（`artifacts/krepi/v00-t20/start/record/plans.py`）。
- [krepi 交付计划](../../../plans/krepi.md) 是共享页面：PR 开出时告知项目会话，由它告知其他项目。
