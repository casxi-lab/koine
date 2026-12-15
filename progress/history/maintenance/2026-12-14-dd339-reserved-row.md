---
kind: maintenance
date: 2026-12-14
resolves: [DD-339]
---

# 2026-12-14：预留行以推进队列“预留”列为准，DD-339 了结

- 日期/时区：2026-12-14（America/Los_Angeles）。
- 依据：krepi 的计划变更 koine#1264（合并为 koine@`4bd0f97f`）把三句前提句改为指向前提表、给 SR 去名；它的[记录](../krepi/2026-12-14-prereq-plan-change.md)写明 DD-339 由此了结、由 koine 处置（koine@4bd0f97f:progress/history/krepi/2026-12-14-prereq-plan-change.md:28），另有一条（低）交 koine：规则页仍以 SR 点名定义预留行（同一记录 `:69`）。不改任务行、判据、分母、推进队列与预算，不是计划变更；DD-339 承接“—”，照处置守卫（koine@6d86f459:docs/governance/metadata.md:543）可由维护记录处置。不占活动位，不计预算，不写 ADR。
- 执行：Koine 0.3 [53f5a8] 派写作者代理 1 名，分支 `docs/koine-0.3-dd339`，基点 koine@`6d86f459`；原始输出与普查在项目组工件目录 `doc-governance-2026-11-17/koine-03/dd339/`（不入库，下称工件目录）。

## 改法

| 位置 | 改动 |
| --- | --- |
| [文档元数据](../../../docs/governance/metadata.md#计划与状态页的表)“承接任务列”的预留行一条 | 旧：“预留行（各阶段计划‘SR：预留任务的规则’一条点名的任务）”。新：“预留行（阶段计划推进队列‘预留’列为 `是` 的任务，见下文‘推进队列的列与表前的计划变更’一条，ADR-0079 决策 9；迁移之前的阶段为该阶段计划‘SR：预留任务的规则’一条点名的任务）”。其后整句照留 |
| [koine 0.3 状态](../../projects/koine-0.3.md) | DD-339 移到“已处置”（RESOLVED），“建议归属”末尾写处置依据；别的行不改 |

- 改以列为准，是落实 ADR-0079 决策 9（SR“只留规则，不再点名”）与同页“推进队列的列”一条；决策 18 改规则页时没有改到这一句。迁移之前的阶段（已关闭的 koine 0.1、0.2）照“结构列的生效”一条，仍以 SR 点名认。
- 抽取器在 `koine/0.3/A02/T01` 收口之前 SR 点名优先、列兜底（koine@6d86f459:atlas/extractor/sources/plans-stage.ts:729–734，`stages.ts:640–643`、`stage-pages.ts:403–408` 同）。本 PR 不改代码；现在两种读法认出的预留行相同，不合 0 处。
- 不改的：基点上 koine 0.3 的 SR 仍点名 `koine/0.3/A04/T00`，`plans/koine.md`“预留行”一条与读法表 koine 一列三格仍写 SR 点名；这几处由负责人 2026-12-14 另定的 koine 0.3 计划变更去名并补迁移之后的认法（回答文件为项目组工件目录 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261215T0140Z.json`，SHA-256 `bd06f80b61b3ecce317cbb8fca5046a65fdca5ab1f674d0379f2b70f685868f5`），不在本 PR。
- krepi 那条（低）由本记录了结。

## 发现

无新登的发现。Kalyx 0.3 实例化在 koine#1267 进队前告知的本机 vitest 三例失败即已登、仍 OPEN 的 DD-323（koine@6d86f459:progress/projects/koine-0.3.md:408，repos.test.ts 一例）与 DD-350（同页 `:423`，answers.test.ts 两例），不另登：负责人先定登（项目组工件目录 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261215T0033Z.json`，SHA-256 `b68c142b3063cadf3a2f53b2c754e8cbfd501fc6fe20c0fb885cb98fdcdf9193`），查明重合后改定不登（同目录 `owner-answers-koine-20261215T0208Z.json`，SHA-256 `9e00dc80951254c33d2942c17e326cecd9f88d7481449962e918622b49057fd2`），两份都是操作类，不登号。

## 检查

在 koine@`a5878bf3`（合 main 之前的 head）上，经 `heavy.sh --short`，日志在工件目录 `checks/r5-*`：

| 检查 | 结果 |
| --- | --- |
| `git diff --check origin/main...HEAD` | 无输出 |
| `npm run -s typecheck` | 退出 0 |
| vitest `tests/records tests/status tests/stages tests/lib/metadata.test.ts` | 30 个文件、576 例都过 |
| `--worktree` 数据包，与基点 koine@`6d86f459` 对照 | error、warning、`gate-*`、`active-slot-mismatch`、`next-step-shape` 都为 0，诊断除 `search-budget` 的字节数外逐条相同；DD-339 由 OPEN 变 RESOLVED；各项目的预留行不变 |
| 第一父为基点的测试合并提交（`--ref`），与同样读出的基点对照 | 同上；新增的实体只有本记录与提交实体（测试合并提交与新钉的 koine@`6d86f459`） |
| `ci-extract`，第一父为当时 origin/main 的测试合并提交 | 抽取器退出 0，warning 与登记表相符 |
| 钉住的引用 | 都以 `git show` 解析 |
| `git merge-tree`，对当时的 origin/main 与在途各 PR 的 head | 只与 `koine/0.3/C00/T04` 批 3 的 PR 在状态页“已处置”表末的相邻插入处冲突（DD-285 对 DD-339），两边都留 |

## 审查

照 OD-D327：写作 1、复核 1，改正后加核对 1。

- 复核 1（未参与编写）看 koine@`6fc8c21b`：可合并（高 0、中 0、低 3）；新句与 ADR-0079 决策 9 相符，普查无漏改，合 main 的解法机械，分支上登过又删去的一行不进 main 属实；PR 上 `check` 为 run 49449715536（通过）。报告在工件目录 `rev1/report.md`（SHA-256 `f32ad9336b1d1ecc51df27e6fb72edc32351da7f85f4ce03c475162d18d0cca9`）。项目会话照低 1、低 2 改本记录（日期与说法、读数所据的提交），照低 3 改 PR 正文。
- 核对 1（未参与编写、复核与改正）看 koine@`3cffb94d`：通过（高 0、中 0、低 1）；低 1–3 照改属实，复核 1 一句与报告相符、不写 `reviews` 成立，`6fc8c21b..3cffb94d` 只改本记录，`--worktree` 数据包在 head 上 error、warning、`gate-*` 都为 0、预留行与 main 相同；PR 上 `check` 为 run 49453301558（通过）。报告在工件目录 `ver1/report.md`（SHA-256 `6da1f9b235a7f14cb6453ee0e2cd1647296547d5bcc37ecde34953a9e6226847`）。项目会话照低 1 改复核 1 一句的用语。

## 告知

本 PR 改两处共享页面：规则页与 koine 0.3 状态页。照“共享页面的改动”一条，由项目会话告知 krepi、kalyx、kosmo、kyto 与 krino：预留行改以列认，各项目认出的行不变。
