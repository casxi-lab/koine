---
kind: maintenance
date: 2026-12-14
findings: [DD-368]
resolves: [DD-339]
---

# 2026-12-14：预留行以推进队列“预留”列为准，DD-339 了结，登 DD-368

- 日期/时区：2026-12-14（America/Los_Angeles）。
- 依据：krepi 的计划变更 koine#1264（合并为 koine@`4bd0f97f`）把三句前提句改为指向前提表、给 SR 去名；它的[记录](../krepi/2026-12-14-prereq-plan-change.md)写明 DD-339 由此了结、由 koine 处置（koine@4bd0f97f:progress/history/krepi/2026-12-14-prereq-plan-change.md:28），另有一条（低）交 koine：规则页仍以 SR 点名定义预留行（同一记录 `:69`）。不改任务行、判据、分母、推进队列与预算，不是计划变更；DD-339 承接“—”，照处置守卫（koine@6d86f459:docs/governance/metadata.md:543）可由维护记录处置。不占活动位，不计预算，不写 ADR。
- 执行：Koine 0.3 [53f5a8] 派写作者代理 1 名，分支 `docs/koine-0.3-dd339`，基点 koine@`6d86f459`；原始输出与普查在项目组工件目录 `doc-governance-2026-11-17/koine-03/dd339/`（不入库，下称工件目录）。

## 改法

| 位置 | 改动 |
| --- | --- |
| [文档元数据](../../../docs/governance/metadata.md#计划与状态页的表)“承接任务列”的预留行一条 | 旧：“预留行（各阶段计划‘SR：预留任务的规则’一条点名的任务）”。新：“预留行（阶段计划推进队列‘预留’列为 `是` 的任务，见下文‘推进队列的列与表前的计划变更’一条，ADR-0079 决策 9；迁移之前的阶段为该阶段计划‘SR：预留任务的规则’一条点名的任务）”。其后整句照留 |
| [koine 0.3 状态](../../projects/koine-0.3.md) | DD-339 移到“已处置”（RESOLVED），“建议归属”末尾写处置依据；发现登记加 DD-368；别的行不改 |

- 改以列为准，是落实 ADR-0079 决策 9（SR“只留规则，不再点名”）与同页“推进队列的列”一条；决策 18 改规则页时没有改到这一句。迁移之前的阶段（已关闭的 koine 0.1、0.2）照“结构列的生效”一条，仍以 SR 点名认。
- 抽取器在 `koine/0.3/A02/T01` 收口之前 SR 点名优先、列兜底（koine@6d86f459:atlas/extractor/sources/plans-stage.ts:729–734，`stages.ts:640–643`、`stage-pages.ts:403–408` 同）。本 PR 不改代码；现在两种读法认出的预留行相同，不合 0 处。
- 不改的：koine 0.3 的 SR 仍点名 `koine/0.3/A04/T00`，`plans/koine.md`“预留行”一条与读法表 koine 一列三格仍写 SR 点名。koine 0.3 的 SR 去名另由 OD-D553 的计划变更做。
- krepi 那条（低）由本记录了结。

## 发现

- DD-368（中）：Kalyx 0.3 实例化 [3779a7] 在 koine#1267 进队前告知，本机 vitest 有 3 例失败。负责人答“登 DD-368，随 DD-339 PR”；回答文件为项目组工件目录 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261215T0033Z.json`（SHA-256 `b68c142b3063cadf3a2f53b2c754e8cbfd501fc6fe20c0fb885cb98fdcdf9193`），操作类，不登号。
  - 级别：回答不定级别，依规则登中。本条涉及测试，照 ADR-0082 决策 10 不是低级；切换之前低级也不登（koine@6d86f459:docs/governance/metadata.md:404）。
  - 复现：工件目录 `dd368/` 复现了 3 例。answers 两例即 DD-350、随它修；本条待 repos.test.ts 一例，它即 DD-323、随它修。

## 检查

在 koine@`9520a9e4` 上，经 `heavy.sh --short`，日志在工件目录 `checks/`；其后的提交只改本记录，在最终的 head 上重跑前四项，结果相同：

| 检查 | 结果 |
| --- | --- |
| `git diff --check origin/main...HEAD` | 无输出 |
| `npm run -s typecheck` | 退出 0 |
| vitest `tests/records tests/status tests/stages tests/lib/metadata.test.ts` | 30 个文件、576 例都过 |
| `--worktree` 数据包，与基点 koine@`6d86f459` 的对照 | error、warning、`gate-*`、`active-slot-mismatch`、`next-step-shape` 都为 0；DD-339 由 OPEN 变 RESOLVED；新增的实体只有本记录、DD-368 与提交实体（本 PR 的各提交与新钉的 koine@`6d86f459`）；各项目的预留行与基点相同 |
| 钉住的引用 | 都以 `git show` 解析 |
| `git merge-tree` | origin/main 与 koine#1268 干净；koine#1266 只在状态页两表末的相邻插入处冲突（DD-365–DD-367 对 DD-368，DD-285 对 DD-339），两边都留 |

## 审查

照 OD-D327：写作 1、复核 1，改正后加核对 1。

- 复核 1：〔待派〕

## 告知

本 PR 改两处共享页面：规则页与 koine 0.3 状态页。照“共享页面的改动”一条，由项目会话告知 krepi、kalyx、kosmo、kyto 与 krino：预留行改以列认，各项目认出的行不变。
