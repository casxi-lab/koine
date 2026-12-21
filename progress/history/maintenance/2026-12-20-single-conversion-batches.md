---
kind: maintenance
date: 2026-12-20
findings: [DD-441, DD-442, DD-443]
resolves: [DD-424, DD-441, OD-D617, OD-D627]
---

# 2026-12-20：单份记录转为两份写法时另加 `batches` 及其取值（OD-D617、OD-D627，DD-424、DD-441）

- 日期/时区：2026-12-20（America/Los_Angeles；时刻写 UTC）。
- 执行：写作者代理 1 名（强档），分支 `docs/koine-dd424-single-to-two-batches`，基点 koine@`27b50700`（koine#1464 的合并），先用 Skill 工具调用 `koine-line`、`koine-record` 与 `koine-plan-change`；改正第 1 轮改正者 1 名（强档），另调用 `koine-review`。原始输出在项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-03/dd424-maint/`（不入库，下称工件目录）。

## 依据

- 负责人 OD-D617、OD-D627（见[负责人的决定](#负责人的决定)）。维护 PR：不对应任务行、不占活动位、不计预算，同 [OD-D618 的维护记录](2026-12-20-single-from-od-d618.md)（koine#1435）；合并经负责人批准。`reviews` 不写，同先例。
- 改的是记录的做法：照 OD-D617 的回答注记，送审之前由项目会话征询各项目会话（见[征询与告知](#征询与告知)）。
- 不另写 ADR，给 [ADR-0083](../../../docs/decisions/0083-koine-single-record.md) 加注记：理由同 OD-D618 维护记录“依据”的第 2 条。决策 9 第 2 条写“转换只改 `kind`……、标题……与文件名……，删去 `frozen`”（koine@27b50700:docs/decisions/0083-koine-single-record.md:103），另加的 `batches` 在所列之外，是回答注记所说的“必要处”。
- 不写计划变更记录：不改任务行、判据、分母、预算与推进队列（`koine-plan-change` 第 1 步所列的都不是）。
- 只改文字、不改键与枚举：规则页的改动照 `koine-plan-change` 第 16 步同 PR 改受影响的模板；检查脚本与测试不涉及，见[别处不改](#别处不改)第 1 条。
- koine 0.3 为“台账”：OD-D617、OD-D627 不登页，记入处由本记录的 `resolves` 推出。DD-424（seq 7113）与 DD-441（seq 7722）的承接为空（台账快照 `snapshot/koine-0.3/findings.tsv`），维护记录可以处置它们（koine@27b50700:docs/governance/metadata.md:544）。

## 负责人的决定

- **OD-D617**：回答文件 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261220T0118Z.json`（SHA-256 `5e797472080146c75ff973998db0c7ebc949f39f3b3514ac7dc73cfbb3871865`，Koine 0.3 [bbd2d9] 问于 2026-12-20T01:15:07Z，`answered_before` 01:18:15Z），第 2 题；台账 `decision.open` seq 7109，`decision.answer` seq 7112。选推荐项“转换时另加 batches，维护 PR”：规则页“转为两份写法”一条加半句，转换时另加 `batches`（取冻结一节“预算与停止条件”中的批次划分），koine-record 第 25 步同改，必要处注 ADR-0083 决策 9；送审之前征询各项目会话；DD-424 由这份维护记录了结。另两项为“冻结时就写 batches”与“承接‘—’，等第一次转换再定”。第 1 题不登号，与本记录无关。
- **OD-D627**：回答文件 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261221T0402Z.json`（SHA-256 `135231c0f780643e5014ac86f88714a0cf06309bf8d55c2f5ba7bb7882bfff75`，Koine 0.3 [b1ef77] 问于 2026-12-21T03:49:40Z，`answered_before` 04:02:39Z，洛杉矶 2026-12-20）；台账 `decision.open` seq 7724，`decision.answer` seq 7726。选推荐项“缺省批 1 = 全部判据”：冻结一节“预算与停止条件”写了批次划分的取所写，没写的取批 1 = 全部判据；冻结一节的写法不改；规则页与模板的同名一条在本 PR 中同改，`resolves` 加 DD-441、OD-D627。另两项为“冻结一节必写批次”（krepi 的建议）与“暂不定”。

## 问题

**DD-424**（中；`koine/0.3/A03/T00` 批 3 实现 PR koine#1411 复核 1 的 R1-1，由 [A03/T00 关闭记录](../koine/2026-12-20-a03-t00-close.md)登记）：“转为两份写法”只改 `kind`、标题、文件名与“基线”一条并删去 `frozen`（koine@27b50700:docs/governance/metadata.md:321）。单份记录的头没有 `batches`（键表中它的种类不含 `single`，`:218`），而开工记录自 ADR-0081 的生效日起必填它（种类表 `start` 一行，`:166`；门按 `requiredFrom` 核，koine@27b50700:atlas/extractor/record-gate.ts:317–318）。转出的开工记录日期是冻结日，不早于 `SINGLE_FROM`，照规则转出的必报 error `spec-record-required`、挡合并（复核 1 的探测 P1）。koine#1411 先在 koine-record 第 25 步写明这一冲突与临时做法。

**DD-441**（中；本 PR 写作时登记，见[发现](#发现)）：照 OD-D617 取冻结一节“预算与停止条件”中的批次划分，但单份记录模板的那一节只要求写预算与停止条件（koine@27b50700:templates/single-record.md:79–81），不像开工记录模板的“预算与批次”要求写预计的批次划分（koine@27b50700:templates/task-start.md:39–41），照模板写成的单份记录转换时可能取不到值。

## 改法

| 位置 | 改动 |
| --- | --- |
| [文档元数据](../../../docs/governance/metadata.md#单份记录)“单份记录”一节“转为两份写法”一条 | “删去 `frozen`”之后加：另加 `batches`（冻结一节“预算与停止条件”写了批次划分的取所写，没写的取批 1 = 全部判据；开工记录自 ADR-0081 的生效日起必填它，单份记录的头中没有；OD-D617 定另加，补决策 9 所列的改动；OD-D627 定取值；链到本记录）；其余不改 |
| [koine-record](../../../tools/skills/koine-record/SKILL.md) 第 25 步 | 删去“规则页的半句由维护 PR 补（DD-424）；在那之前也照此另加……并在转换的 PR 正文中写明”，改为照规则页那一条另加 `batches`、取值同那一条，保留缺了它门挡下的说明；保留手写的理由不改 |
| [单份记录模板](../../../templates/single-record.md)“转为两份写法”一条 | 所列改动加一项：另加 `batches`，取值同规则页，链到规则页；不改则模板照旧只列原来几项，照它转出的开工记录同样被挡 |
| ADR-0083 的“后续变更” | 加注记：决策 9 第 2 条所列之外另加 `batches` 与其取值（OD-D627），理由与随之改写的三处；正文不改 |

## 别处不改

基点 koine@`27b50700` 上逐处搜“转为两份写法”“转成的开工记录”“转出的开工记录”与 `convert`（`docs/`、`templates/`、`tools/skills/`、`plans/`、`atlas/`）；改正时在 origin/main koine@`f2dc0954` 上重搜，没有新增：

1. 门、写入工具、台账与测试：写入工具不做转换（koine-record 第 25 步照旧手写）；门从种类表读 `requiredFrom`（koine@27b50700:atlas/extractor/record-gate.ts:107），不读这一条的文字；对账器凭台账认转出的开工记录（同一历史目录中 `-single.md` 路径上待证的开工，koine@27b50700:atlas/ledger/reconcile/decide.ts:296–303），开工的宣称值为 `{}`（koine@27b50700:atlas/ledger/reconcile/records.ts:135），头里多了 `batches` 不改变比对（`differs`，koine@27b50700:atlas/ledger/reconcile/decide.ts:345）。没有键与枚举改动，取值是写法，代码与测试不改。
2. 对账器认转换的说明（koine@27b50700:atlas/README.md:2879–2880，koine@27b50700:atlas/ledger/reconcile/decide.ts:26–27）把决策 9 转述为“只改 `kind`、标题与文件名结尾”，讲的是怎样认出转换，原来就没列删去 `frozen` 与“基线”；不改，改要另开 `atlas/` 的 PR，登为 DD-442。
3. 键表 `batches` 一行（koine@27b50700:docs/governance/metadata.md:218）的种类不加 `single`，单份记录模板冻结一节的“预算与停止条件”也不加批次一行：两者分别是 OD-D617、OD-D627 没选的一项。
4. [开工记录模板](../../../templates/task-start.md) 导言（转出的照它写，`batches` 的写法已在其中）、[跟踪约定](../../../docs/governance/tracking.md#一次工作的记录流程)“一份记录合并后再开下一批”一条（讲合并的先后，不讲键）：不改。
5. ADR-0083 正文与比较提案 `docs/proposals/koine-single-record.md`：不改，读法见注记。`atlas/tests/fixtures/` 中规则页的副本是冻结的样例，不改。
6. 已合并的记录：A03/T00 关闭记录中 DD-424 一条（“在那之前照 koine-record 第 25 步另加”）不改写。

## 发现

现象、证据与建议在台账，不复述。

- （中）DD-441：转换时 `batches` 的取值来源可能为空（见[问题](#问题)）。来源：本 PR 的写作（seq 7699，登为低；复核 1 的 R1-2 改为中，seq 7722）。由本记录照 OD-D627 处置。
- （低）DD-442：`atlas/` 的说明与注释转述转换不全（见[别处不改](#别处不改)第 2 条），不影响行为。来源：本 PR 的写作（seq 7701）。承接空，去向下一个改到那两处的 `atlas/` PR。
- （中）DD-443：本 PR 首跑的 CI 上 vitest 1/4 一例与本 PR 无关的偶发失败（`atlas/tests/ledger/import.test.ts` 的时序竞争）。来源：复核 1 的 R1-7（seq 7723）。承接空，去向下一个改到该文件的 `atlas/` PR，在那之前遇到照重跑失败的作业。
- 发现：DD-441（中）、DD-442（低）、DD-443（中）；DD-441 由本记录处置，DD-442、DD-443 仍 OPEN，不列进 `resolves`。

## 检查

日志在工件目录 `checks/<head8>/`；重任务经 `heavy.sh --short`，临时文件在存储盘上（不用 `/tmp`），都不设台账 socket。

| 检查 | 结果 |
| --- | --- |
| koine@`bf65f63f`：`git diff --check origin/main...HEAD`；`git merge-tree` 对 koine@`27b50700`；vitest 定向（`tests/records tests/lib/metadata.test.ts tests/adrs tests/readings tests/gate/single-gate.test.ts tests/gate/record-gate.test.ts tests/ledger/single-record.test.ts`） | 没有输出；没有冲突；20 个文件、344 例全过（全跑由 CI 的作业 `check` 做） |
| koine@`bf65f63f`：探测（不入库，`probe.test.ts`）：照改后的一条转出的开工记录（日期 2026-12-22），在 main 与本分支的规则页上各过门 | 两页读出的规则逐字节相同；无 `batches` 的都报 error `spec-record-required`，有的都没有诊断 |
| koine@`bf65f63f`：`ci-extract`；`pending`；`id verify` | `ci-extract` 退出 0，warning 5 条 `repo-missing` 与 `extractor-warnings.tsv` 相合，台账引用 0 问题（origin/ledger `d9e6db3c`，seq 7693），所改各页没有 error、warning（规则页只有与本改动无关的 info `spec-key-untyped`）；`pending` 只宣称处置 DD-424，没有新号；`id verify` 没有撞号 |
| koine@`56bc9fca`（只改本节）与本机合并提交 `21f4fc2a`（第一父 koine@`27b50700`，第二父 koine@`56bc9fca`，与 PR 上 CI 所读同形，不推送）：`ci-extract`；`pending`、`id verify`（`56bc9fca`）；PR 上的 CI | `ci-extract` 都退出 0，warning 5/5 相合，台账引用 0 问题（origin/ledger `3cc04d03` seq 7694、`28870e59` seq 7695），本记录 10,015 字节、只有 info 级 `record-size`；`pending` 同上；`id verify` 没有撞号；CI 首跑只有 DD-443 的一例失败，重跑（run 50722160458 第 2 次）success |
| 改正第 1 轮的提交（父 koine@`56bc9fca`，即本行所在的提交）：`git diff --check origin/main...HEAD`；`git merge-tree` 对 koine@`f2dc0954`；同上 vitest 定向；`ci-extract`；`pending`；`id verify`（填本行之前在同一树上运行）；PR 上的 CI | 没有输出；没有冲突；20 个文件、344 例全过；`ci-extract` 退出 0，warning 5/5 相合，台账引用 0 问题（origin/ledger `2c7d9f16`，seq 7744），所改各页没有 error、warning，本记录只有 info 级 `record-size`；`pending` 宣称处置 DD-424、DD-441，首用的号 4 个（DD-441–DD-443、OD-D627），没有不合；`id verify` 没有撞号；CI run 50733451922 success |

## 审查

- 复核 1（对 koine@`56bc9fca`，未参与编写的复核者 1 名，强档；报告为工件目录 `r1/report.md`，SHA-256 `69e705df1459ce3995a95527f506780e3d1d3a8d2627f34182d3bca5deda70b3`）：changes，中 2、低 2、nit 3，全采纳；规则页、skill、模板与 ADR 注记如实落实 OD-D617，“别处不改”各条在代码中核过。改正第 1 轮（改正者 1 名，强档）逐条处置，台账的事由项目会话做：
  - R1-1（中）：漏列写作时登的 DD-441、DD-442。照改：头加 `findings`（连同 DD-443），加[发现](#发现)一节，“别处不改”第 2 条写编号。
  - R1-7（中，既有）：CI 首跑一例偶发失败。项目会话重跑失败的作业，另登 DD-443。
  - R1-2（低）：DD-441 应为中。项目会话改级（seq 7722）。
  - R1-3（低）：只有 consult，没有 shared-page 告知。照改为告知与征询合为一条，补答复。
  - R1-4（nit）：半句中“生效日”的指代。照改为“ADR-0081 的生效日”，“改法”“问题”同改。
  - R1-5（nit）：“现在只有 koine”过时。照改，钉 koine@`27b50700`。
  - R1-6（nit）：检查表补 koine@`56bc9fca`（连同合并提交）与改正后 head 两行。照补。
  - 复核请负责人定的 DD-441 缺省与落实的 PR：负责人定为 OD-D627，并进本 PR。
- 核对 1（中档，未参与编写、复核与改正）看 koine@`0a6b596c`：pass，nit 2（PR 正文一个重字；本记录余量）；报告在工件目录 `v1/report.md`（`b879c380`）。

## 征询与告知

- 开 PR 时的告知与征询合为一条：项目会话于 2026-12-21T03:36Z 写 `notice.send --kind consult`（seq 7703），发给 krepi、kalyx、kosmo、kyto、krino 五方的项目会话；文字为项目组工件目录 `doc-governance-2026-11-17/koine-03/notices/2026-12-21-open-1465-consult-1466.md`（SHA-256 `2edf67e4c516a7988283778de9880e49f31ee77339234b49f9e7a05eac370a1b`，同条另告知 koine#1465）。
- 答复（`notice.ack`；原文在同一目录的 `2026-12-21-from-<项目>-1465-1466.md`，括注为其 SHA-256 的前 8 位）：五方都同意本 PR。DD-441 的倾向：
  - krino（seq 7705，`c6f6c83d`）、kyto（seq 7709，`871af394`）：缺省批 1 = 全部判据，冻结一节写了批次划分的取所写。
  - kosmo（seq 7707，`35abbb1c`）：缺省批 1 = 全部判据，因拆批触发转换的按转换时的划分；不要求冻结一节预写。
  - krepi（seq 7711，`c2b452f8`）：冻结一节必写批次划分，缺省只作旧记录的兜底。
  - kalyx（seq 7746，`e3e3c493`，答在 OD-D627 之后）：缺省批 1 = 全部判据。
- 负责人据此定 OD-D627（见[负责人的决定](#负责人的决定)）。
- 改动的共享页面（[用语](../../../plans/koine.md#用语)）：`docs/governance/metadata.md`，另有单份记录模板、ADR-0083 与 koine-record。进队之前以 `notice.send --kind pre-merge` 告知五方，写明本 PR 已并入 OD-D627 的取值。
- 影响：只有台账生效表中为“台账”、自 S05 生效日起写单份记录的项目，在单份记录合并之前要写别的记录、转为两份写法时，另加 `batches`；koine@`27b50700` 时只有 koine，kosmo 自 koine#1458（`25f51ca4`）起，kalyx、kyto 自各自切换（koine#1460、koine#1459）起适用；krepi 与 krino 未切换，不受影响。

## 后续

- 合并之后，合并的会话照 [`tools/skills/README.md`](../../../tools/skills/README.md#更新) 快进 `skills-live`（本 PR 改了 `tools/skills/`）。
- 台账代理不用重装：本 PR 不改 `atlas/`。
