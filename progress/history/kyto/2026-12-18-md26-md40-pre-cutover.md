---
kind: review
date: 2026-12-18
baseline: [koine@41d0da15]
prs: [koine#1316]
merges: [koine@1467ed54]
resolves: [MD-40]
---

# kyto 0.1 切换前发现处置与重导记录：MD-26、MD-40（2026-12-18）

- 日期：2026-12-18（America/Los_Angeles）。
- 性质：`kind: review`，不带 `task`（[ADR-0082](../../../docs/decisions/0082-koine-findings-ledger.md) 决策 6）；不改任何阶段计划、任务行、完成判据或活动位，不新登任何 `MD` 或 `OD-M` 编号，不计入任何任务预算。
- 依据：负责人决定 `OD-D597`（koine 台账 seq 6769，对应 `koine#1377` / `koine@41d0da15` 的 `koine/0.3/C01/T02` 开工推进）、`DD-384`、`koine#1316`（`koine@1467ed54`），以及负责人第 197 批作答（`kyto-197`，回答文件 `kyto/0.1-line/owner-answers/owner-answers-kyto-197.json`，SHA-256 `6c82ce91785a12be711c3caf8aa1119ad8c349ae109cd6c517c174812b977d64`，依 `OD-D543`–`OD-D545` 不登 `OD-M` 号）。
- 基线：`koine@41d0da15`（`koine#1377` 合并提交）。

## 逐条

| 发现 | 原状态（`koine@41d0da15`） | 依据与关联 PR / 提交 | 处置与台账效果 |
| --- | --- | --- | --- |
| MD-26 | `DEFERRED`（`koine@41d0da15:progress/projects/kyto-0.1.md:132`，承接任务 `—`） | `OD-D597`（koine 台账 seq 6769）、`DD-384`；原延后依据为负责人第 90 批问 8（`kyto-90`）与 [`h00-t03-readings.tsv`](../../data/kyto-0.1/h00-t03-readings.tsv) R20（转 kyto 目标全集 0.3 的 `B09`） | 整次导入重放 `2026-11-21-h00-t03-start.md` YAML 头 `resolves` 致台账投影误显 `RESOLVED`（`DD-384`）。照 `OD-D597`，仅在 [kyto 0.1 状态页](../../projects/kyto-0.1.md#已处置) `MD-26` 行“建议归属”格补记 `DD-384` 与本记录链接，页上状态维持 `DEFERRED`，本记录 YAML `resolves` 明确不列 `MD-26`，供镜像随本 PR 合并提交重导该行、使台账投影恢复为 `DEFERRED` |
| MD-40 | `OPEN`（`koine@41d0da15:progress/projects/kyto-0.1.md:105`，承接任务 `—`） | `koine#1316`（合并提交 `koine@1467ed54`，2026-12-16，`koine/0.3/A04/T05` 检索索引分片） | `koine#1316` 已通过检索索引分片消除 `search-budget` 警告并删去根目录 `extractor-warnings.tsv` 中的暂登行。本 PR 将 `MD-40` 自 [发现登记](../../projects/kyto-0.1.md#发现登记) 移至 [已处置](../../projects/kyto-0.1.md#已处置) 置 `RESOLVED`，并以本记录 YAML `resolves: [MD-40]` 闭环，避免切换到台账时出现缺记录候选 |

## 审查

- 级 0 独立审查（1 轮、1 个视角，代理上限由负责人第 197 批题 2 / `kyto-197` 确认）：对提交 `koine@d80c7e60` 复核变更范围、YAML 头（确认 `resolves` 仅列 `MD-40`、未列 `MD-26`）、基线行号与台账事实、`koine#1316` 变更及 `owner-answers-kyto-197.json` 摘要，结论 `pass`（Blocking 0 / Major 0 / Minor 0 / Nit 3）；3 项 Nit（补注 `kyto-197`/`kyto-90`、`OD-D597` 出处措辞微调、补齐本审查节）均于本提交采纳。审查报告存档：`kyto/0.1-line/md26-md40-pre-cutover/reviews/level0-r1.md`（SHA-256 `37868e271bca0115b573ad29d3147bb54c8bac007c8b8fb24a06b9ddfd4f688d`）。
