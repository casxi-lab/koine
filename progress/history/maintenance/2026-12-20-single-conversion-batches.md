---
kind: maintenance
date: 2026-12-20
resolves: [DD-424, OD-D617]
---

# 2026-12-20：单份记录转为两份写法时另加 `batches`（OD-D617，DD-424）

- 日期/时区：2026-12-20（America/Los_Angeles；时刻写 UTC）。
- 执行：写作者代理 1 名（强档），分支 `docs/koine-dd424-single-to-two-batches`，基点 koine@`27b50700`（koine#1464 的合并），先用 Skill 工具调用 `koine-line`、`koine-record` 与 `koine-plan-change`。原始输出在项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-03/dd424-maint/`（不入库，下称工件目录）。

## 依据

- 负责人 OD-D617（见[负责人的决定](#负责人的决定)）。维护 PR：不对应任务行、不占活动位、不计预算，同 [OD-D618 的维护记录](2026-12-20-single-from-od-d618.md)（koine#1435）；合并经负责人批准。`reviews` 不写，同先例。
- 改的是记录的做法：照 OD-D617 的回答注记，送审之前由项目会话征询各项目会话（见[征询与告知](#征询与告知)）。
- 不另写 ADR，给 [ADR-0083](../../../docs/decisions/0083-koine-single-record.md) 加注记：理由同 OD-D618 维护记录“依据”的第 2 条（负责人的决定改某份 ADR 的一条，先例只在“后续变更”加注记、正文不改）。决策 9 第 2 条写“转换只改 `kind`……、标题……与文件名……，删去 `frozen`”（koine@27b50700:docs/decisions/0083-koine-single-record.md:103），另加的 `batches` 在所列之外，是回答注记所说的“必要处”。
- 不写计划变更记录：不改任务行、判据、分母、预算与推进队列（`koine-plan-change` 第 1 步所列的都不是）。
- 只改文字、不改键与枚举：规则页的改动照 `koine-plan-change` 第 16 步同 PR 改受影响的模板；检查脚本与测试不涉及，见[别处不改](#别处不改)第 1 条。
- koine 0.3 为“台账”：OD-D617 不登页，记入处由本记录的 `resolves` 推出。DD-424 的承接为空（台账快照 `snapshot/koine-0.3/findings.tsv`，seq 7113），维护记录可以处置它（koine@27b50700:docs/governance/metadata.md:544）。

## 负责人的决定

回答文件 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261220T0118Z.json`（SHA-256 `5e797472080146c75ff973998db0c7ebc949f39f3b3514ac7dc73cfbb3871865`，Koine 0.3 [bbd2d9] 问于 2026-12-20T01:15:07Z，`answered_before` 01:18:15Z），第 2 题；台账 `decision.open` seq 7109，`decision.answer` seq 7112。

- **OD-D617**：选推荐项“转换时另加 batches，维护 PR”：DD-424 由维护 PR 在 koine#1411 合并之后承接；规则页“转为两份写法”一条加半句，转换时另加 `batches`（取冻结一节“预算与停止条件”中的批次划分），koine-record 第 25 步同改，必要处注 ADR-0083 决策 9；送审之前征询各项目会话；DD-424 由这份维护记录了结。另两项为“冻结时就写 batches”（键表中 `batches` 的种类加 `single`，改模板与写入工具）与“承接‘—’，等第一次转换再定”。
- 第 1 题（`koine/0.3/A05/T07` 的代理数）不登号，与本记录无关。

## 问题

**DD-424**（中；`koine/0.3/A03/T00` 批 3 实现 PR koine#1411 复核 1 的 R1-1，报告为工件目录上一级的 `a03-t00/b3/r1/report.md`，SHA-256 `c42ad56d5418229a2b194a742c9aeee2a0ed80e333d12cc66c0fd5ca4dfbb855`；由 [A03/T00 关闭记录](../koine/2026-12-20-a03-t00-close.md)登记）：“转为两份写法”只改 `kind`、标题、文件名与“基线”一条并删去 `frozen`（koine@27b50700:docs/governance/metadata.md:321）。单份记录的头没有 `batches`（键表中它的种类不含 `single`，`:218`），而开工记录自生效日起必填它（种类表 `start` 一行，`:166`；门按 `requiredFrom` 核，koine@27b50700:atlas/extractor/record-gate.ts:317–318）。转出的开工记录日期是冻结日，不早于 `SINGLE_FROM`，照规则转出的必报 error `spec-record-required`、挡合并（复核 1 的探测 P1）。koine#1411 先在 koine-record 第 25 步写明这一冲突与临时做法。

## 改法

| 位置 | 改动 |
| --- | --- |
| [文档元数据](../../../docs/governance/metadata.md#单份记录)“单份记录”一节“转为两份写法”一条 | “删去 `frozen`”之后加：另加 `batches`（取冻结一节“预算与停止条件”中的批次划分：开工记录自生效日起必填它，单份记录的头中没有；OD-D617，补决策 9 所列的改动，链到本记录）；其余不改 |
| [koine-record](../../../tools/skills/koine-record/SKILL.md) 第 25 步 | 删去“规则页的半句由维护 PR 补（DD-424）；在那之前也照此另加……并在转换的 PR 正文中写明”，改为照规则页那一条另加 `batches`，保留缺了它门挡下的说明；保留手写的理由不改 |
| [单份记录模板](../../../templates/single-record.md)“转为两份写法”一条 | 所列改动加一项：另加 `batches`，取冻结一节“预算与停止条件”中的批次划分，链到规则页；不改则模板照旧只列原来几项，照它转出的开工记录同样被挡 |
| ADR-0083 的“后续变更” | 加注记：决策 9 第 2 条所列之外另加 `batches`，理由与随之改写的三处；正文不改 |

## 别处不改

基点 koine@`27b50700` 上逐处搜“转为两份写法”“转成的开工记录”“转出的开工记录”与 `convert`（`docs/`、`templates/`、`tools/skills/`、`plans/`、`atlas/`）：

1. 门、写入工具、台账与测试：写入工具不做转换（koine-record 第 25 步照旧手写）；门从种类表读 `requiredFrom`（koine@27b50700:atlas/extractor/record-gate.ts:107），不读这一条的文字；对账器凭台账认转出的开工记录（同一历史目录中 `-single.md` 路径上待证的开工，koine@27b50700:atlas/ledger/reconcile/decide.ts:296–303），开工的宣称值为 `{}`（koine@27b50700:atlas/ledger/reconcile/records.ts:135），头里多了 `batches` 不改变比对（`differs`，koine@27b50700:atlas/ledger/reconcile/decide.ts:345）。转出的开工记录的 `batches` 照常作为开工记录的批次划分读。没有键与枚举改动，所以代码与测试不改。
2. 对账器认转换的说明（koine@27b50700:atlas/README.md:2879–2880，koine@27b50700:atlas/ledger/reconcile/decide.ts:26–27）把决策 9 转述为“只改 `kind`、标题与文件名结尾”，讲的是怎样认出转换，原来就没列删去 `frozen` 与“基线”；不改，改要另开 `atlas/` 的 PR。
3. 键表 `batches` 一行（koine@27b50700:docs/governance/metadata.md:218）的种类：不加 `single`，那是 OD-D617 没选的一项。
4. [开工记录模板](../../../templates/task-start.md) 导言（转出的照它写，`batches` 的写法已在其中）、[跟踪约定](../../../docs/governance/tracking.md#一次工作的记录流程)“一份记录合并后再开下一批”一条（讲合并的先后，不讲键）：不改。
5. ADR-0083 正文与比较提案 `docs/proposals/koine-single-record.md`：不改，读法见注记。`atlas/tests/fixtures/` 中规则页的副本是冻结的样例，不改。
6. 已合并的记录：A03/T00 关闭记录中 DD-424 一条（“在那之前照 koine-record 第 25 步另加”）不改写。

## 检查

在 koine@`bf65f63f` 上运行（之后只改本记录这一节），日志在工件目录 `checks/bf65f63f/`；重任务经 `heavy.sh --short`，临时文件在存储盘上（不用 `/tmp`）。

| 检查 | 结果 |
| --- | --- |
| `git diff --check origin/main...HEAD`；`git merge-tree` 对 origin/main koine@`27b50700` | 没有输出；没有冲突 |
| `npx vitest run tests/records tests/lib/metadata.test.ts tests/adrs tests/readings tests/gate/single-gate.test.ts tests/gate/record-gate.test.ts tests/ledger/single-record.test.ts` | 20 个文件、344 例全过；没有全跑，全跑由 CI 的作业 `check` 做 |
| 探测（不入库，`probe.test.ts`）：门从 main 与本分支的规则页读出的规则；照改后的一条转出的开工记录（日期 2026-12-22），无 `batches` 与有 `batches` 各一份过门 | 两页读出的规则逐字节相同（`start` 的 `requiredFrom` 为 `batches`）；两页上无 `batches` 的都报 error `spec-record-required`，有的都没有诊断 |
| `ci-extract --rev HEAD` | 退出 0；warning 5 条 `repo-missing`，与 `extractor-warnings.tsv` 相合；台账引用 0 问题（origin/ledger `d9e6db3c`，seq 7693）；所改各页没有 error、warning，本记录只有 info 级 `record-size`，规则页只有与本改动无关的 info `spec-key-untyped` |
| `pending --rev HEAD --json`；`id verify --rev HEAD --base origin/main` | 本记录宣称处置 DD-424（`resolves`），没有新号；没有撞号 |

## 审查

待项目会话补：复核与核对的人数、档位、所看的提交、结论与报告的 SHA-256。

## 征询与告知

- 征询（送审之前，项目会话发给 krepi、kalyx、kosmo、kyto、krino 的项目会话，写 `notice.send --kind consult`）：文字草稿在工件目录 `consult.md`。答复：待项目会话补。
- 改动的共享页面（[用语](../../../plans/koine.md#用语)）：`docs/governance/metadata.md`，另有单份记录模板、ADR-0083 与 koine-record。开 PR 时告知各项目会话（`--kind shared-page`），进队之前再告知一次（`--kind pre-merge`）。
- 影响：只有台账生效表中为“台账”、自 S05 生效日起写单份记录的项目，在单份记录合并之前要写别的记录、转为两份写法时，另加 `batches`；现在只有 koine，kalyx、kosmo、kyto 自各自切换起适用，krepi 与 krino 未切换，不受影响。

## 后续

- 合并之后，合并的会话照 [`tools/skills/README.md`](../../../tools/skills/README.md#更新) 快进 `skills-live`（本 PR 改了 `tools/skills/`）。
- 台账代理不用重装：本 PR 不改 `atlas/`。
