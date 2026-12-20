---
kind: maintenance
date: 2026-12-20
resolves: [OD-D618, OD-D619]
---

# 2026-12-20：S05 的生效日改为 2026-12-20，`koine/0.3/C01/T03` 照旧写两份（OD-D618、OD-D619）

- 日期/时区：2026-12-20（America/Los_Angeles；时刻写 UTC）。
- 执行：写作者代理 1 名（强档），分支 `koine/0.3-single-from-od-d618`，基点 koine@`62cf63d2`，先用 Skill 工具调用 `koine-line`、`koine-impl-pr`、`koine-record` 与 `koine-plan-change`；复核 1 名、核对 1 名（见[负责人的决定](#负责人的决定)第二份回答文件的第 2 题）。原始输出在项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-03/single-from-od/`（不入库，下称工件目录）。

## 依据

- 负责人 OD-D618、OD-D619（见[负责人的决定](#负责人的决定)）。维护 PR：不对应任务行、不占活动位、不计预算，同 [OD-D608 的维护记录](2026-12-19-atlas-test-shards-od-d608.md)（koine#1397）；合并经负责人批准（OD-D618 的回答注记）。`reviews` 不写，同先例。
- 不另写 ADR：[文档元数据](../../../docs/governance/metadata.md#adr) 只在一份 ADR 修订、改变读法、取代或部分取代另一份时要求被关系一方加注记，没有要求负责人的决定另写 ADR；负责人的决定改某份 ADR 的一条，先例都只在该 ADR 的“后续变更”加注记、正文不改，引决定号与记录（ADR-0042 引 OD-D532 的[维护记录](2026-12-13-od-d532-cleanup.md)，ADR-0022 的 OD-K63 与 ADR-0086 的 OD-D461 引计划变更记录）；OD-D618 的回答注记写的也是“ADR-0083 注记”。本 PR 照此给 [ADR-0083](../../../docs/decisions/0083-koine-single-record.md) 加注记。
- 不写计划变更记录：本 PR 不改任务行、判据、分母、预算与推进队列（`koine-plan-change` 第 1 步所列的都不是），只改 C01 一节导言的一句；任务行中写“次日”的三处不改（见[别处不改](#别处不改)）。
- koine 0.3 为“台账”：两个决定不登页，记入处由本记录的 `resolves` 推出，同先例。

## 负责人的决定

第一份回答文件 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261220T0959Z.json`（SHA-256 `e50ae7fb889dab23118e50c42af6d8f057e4aa347cb806f0c054a8b3684e06fd`，问于 2026-12-20T09:57:01Z，`answered_before` 09:59:16Z）；台账 `decision.open` seq 7380，`decision.answer` seq 7382。

- **OD-D618**：负责人在对话中说“A03/T00 改为洛杉矶 12-20 8:00 am”；写入工具与门按日期判、只到天，项目会话以问题工具问读法，负责人选“生效日改为 12-20”：`SINGLE_FROM` 由 2026-12-21 改为 2026-12-20，代替 ADR-0083 决策 13、20 的“合并日的次日”这一次（照回答注记；“次日”的原文在决策 18、20）；以 `atlas/` 维护 PR 改 `atlas/shared/single.ts` 与规则页、ADR-0083 的注记与阶段计划 C01 导言一句；`koine/0.3/A03/T00` 的 D5 在其合并之后做（另两项为推荐项“生效日不改，探测提前”与“五个探测都等 12-21”）。

第二份回答文件 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261220T1024Z.json`（SHA-256 `293f544c057c4a479749580fffcfd8dd55ceac2d85b15790ff374a77cc89671a`，问于 10:00:14Z，`answered_before` 10:24:06Z）；`decision.open` seq 7381，`decision.answer` seq 7383。

- **OD-D619**（第 1 题）：`koine/0.3/C01/T03`（S 级，2026-12-20 开工，开工记录照两份写法在写）作例外，照旧写开工与关闭两份，本 PR 与它的开工记录都写明（推荐项；另一项为“改写单份记录”）。台账 `criteria` 写作 `koine/0.3/C01/T03#D1`，是登记时的误记：这一决定讲记录的写法，不落在 C01/T03 的判据上；不更正，因为更正会把决定重置为待决、要重新转录回答（koine#1432 的核对 1 也同意不更正）。
- 第 2 题（本 PR 的代理数：写作 1、复核 1、核对 1）不登号。

## 改法

`koine/0.3/A03/T00` 批 3 的实现 PR koine#1411 于 2026-12-20T08:47:13Z（洛杉矶 00:47）合并（koine@`8a3523a9`），照原规则 `SINGLE_FROM` 为次日 2026-12-21（koine@8a3523a9:atlas/shared/single.ts:42）。

- `atlas/shared/single.ts`：`SINGLE_FROM` 改为 `'2026-12-20'`；它上面的说明写原规则、koine#1411 的合并日、OD-D618 改为合并当日（这一次，不是次日）与 OD-D619 的例外。
- [文档元数据](../../../docs/governance/metadata.md#单份记录)“单份记录”一节的“适用”一条：生效日写 2026-12-20 与常量名，另写原定的次日、OD-D618 与 OD-D619 的例外。
- [读法表](../../../docs/governance/task-scoping.md#读法表) TS-06 一行 krepi、kalyx、kosmo、kyto、koine 五格中的括注“（`koine/0.3/A03/T00` 最后一个 PR 合并日的次日）”改为“（2026-12-20，负责人 2026-12-20 定，OD-D618）”，koine 一格末尾加 C01/T03 的例外一句。理由：格优先于 ADR 的正文与计划的段落（该节“格”一条），不改则五格仍读作 12-21，koine 一格仍要 C01/T03 写单份记录。表的形状不变（`reading-table` 核对表头、行标签与没有空格，不读格的内容）。
- ADR-0083 的“后续变更”加注记：决策 18、20 的“合并日的次日”这一次改为合并当日，随之改写的几处，决策 20 第 3 条中 C01/T03 的例外；正文不改。
- [0.3 阶段计划](../../../plans/koine-0.3.md#koine03c01-台账的导入与按项目切换) C01 一节导言的一句：S05 自 2026-12-20 生效（`koine/0.3/A03/T00` 最后一个 `atlas/` PR（koine#1411）的合并当日；原定合并日的次日，OD-D618），此前开工的写两份，同日开工的 C01/T03 作例外（OD-D619）。`koine/0.3/C01/T01`、`koine/0.3/C01/T02` 于 2026-12-18 开工，本来就写两份。
- [单份记录模板](../../../templates/single-record.md)“何时用”一条：生效日与常量名，原定与例外指向规则页。

## 别处不改

逐处搜 `SINGLE_FROM`、`2026-12-21` 与讲 S05 生效日的句子（`atlas/`、`docs/`、`plans/`、`templates/`、`tools/skills/`、`progress/data/`，基点 koine@`62cf63d2`）：

- `atlas/README.md`（诊断表 `spec-record-single-early` 一行，The writing tool 的 Records 与 Known limits 中讲 `SINGLE_FROM` 的几句）、`atlas/extractor/record-gate.ts`、`atlas/extractor/spec-gate.ts`、`atlas/ledger/write/record.ts`、`atlas/ledger/write/main.ts`：只写常量名与“S05's effective day”，不写日期与“次日”，报错文字由常量给出日期，不改。
- 测试：`tests/gate/single-gate.test.ts` 的 `'2026-12-21'` 与 `tests/site`、`tests/slice`、`tests/records` 中的 `2026-12-21` 是注入的参数或样例的文件名，与常量无关；读常量的用例（`single-gate.test.ts` 要它是 2026-12-19 之后的真实日期，`record.test.ts`、`single-record.test.ts` 以 `${SINGLE_FROM}` 比对、样例日为 2026-12-07，`record-readback-extractor.test.ts` 以它的 20:00Z 为今天）对 2026-12-20 照旧成立，见[检查](#检查)。`tests/fixtures/` 中的规则页是副本，不改。
- `plans/koine-0.3.md` 的三个任务行：`koine/0.3/G00/T04` D4（已 COMPLETE，TS-05 保留原文）；`koine/0.3/A03/T00` D3（改写判据要负责人批准的计划变更，TS-06；括注引 ADR，读法见 ADR-0083 的注记）；`koine/0.3/A05/T07` 交付物中 DD-421 的背景（改任务行同样要计划变更，差一天不改它的范围）。
- `docs/decisions/0083-koine-single-record.md` 的决策 18、20 与比较提案 `docs/proposals/koine-single-record.md`：正文不改，读法见注记。
- `templates/task-start.md` 的“自 S05 生效之后”与 `tools/skills/koine-record/SKILL.md` 第 22 步：不写日期，不改（`skills-live` 不用快进）。
- 别的常量的“次日”（`metadata.md` 的 `BARE_REFS_FROM`、`SPEC_GATE_FROM`、“新键的生效”与文末几个常量，`tracking.md` 的 ADR-0084，`plans/koine-0.3.md`、`templates/` 中 `koine/0.3/A00/T02` 的生效日）与本事无关。
- 已合并的记录（`koine/0.3/A03/T00` 的批 1、批 2 记录，`kalyx/0.3/V05/T00` 开工记录“基线”中的 `SINGLE_FROM=2026-12-21`）与 `koine/0.3/A03/T00` 冻结的清单第 37 行不改写。
- `koine/0.3/A05/T07` 开工冻结的设计表 [`a05-t07-design.tsv`](../../data/koine-0.3/a05-t07-design.tsv) 第 7 行（“S05 自 … 合并日的次日起生效，此后开工的 S 级任务照它写单份记录（如 `koine/0.3/C01/T03` …）”）：冻结、不改，读法见 ADR-0083 的注记与 OD-D619。

## 检查

日志在工件目录 `checks/<head8>/`；重任务经 `heavy.sh`，临时文件在存储盘上（不用 `/tmp`），台账的用例用临时 PostgreSQL 17（`deploy/pgtemp.py`）。

| 检查 | 结果 |
| --- | --- |
| `git diff --check origin/main...HEAD`、typecheck（koine@`7713ae70`） | 没有输出；退出 0 |
| `npx vitest run` 读常量、规则页与模板的 9 处（`tests/gate/single-gate.test.ts`、`tests/ledger/record.test.ts`、`tests/ledger/single-record.test.ts`、`tests/ledger/record-readback-extractor.test.ts`、`tests/records`、`tests/readings`、`tests/lib/metadata.test.ts`、`tests/slice/single.test.ts`、`tests/site/task-outputs.test.ts`） | 21 个文件、331 例全过 |
| `npx vitest run` 全套（本机同时有别的重任务） | 3122 例中 3089 过、29 跳过；3 例超时（`tests/ci/ledger-refs.test.ts`、`tests/ledger/import.test.ts`、`tests/ledger/reconcile.test.ts` 各 1 例），另 `tests/join/real.test.ts` 的 `beforeAll` 超时，单独重跑这 4 个文件 186 例全过；另 1 例为已登的 DD-323（`tests/lib/repos.test.ts` 的 `headTime`，main 的头是合并队列的提交时本机必失败，与本 PR 无关） |
| `ci-extract --rev HEAD`（koine@`7713ae70`，只判本记录） | 退出 0；warning 5 条 `repo-missing`，与 `extractor-warnings.tsv` 相合；台账引用 0 问题（origin/ledger `7386bb95`，seq 7389） |
| `ci-extract --rev` 不推送的合并提交 `7ddb59d0`（第一父 main koine@`4e581763`，第二父 koine@`7713ae70`；与 PR 上 CI 所读同形，即第一父 main、第二父分支头的本机合并提交） | 退出 0；warning 相合；台账引用 0 问题（origin/ledger `bd6394b0`，seq 7391）；所改各页没有 error、warning，本记录只有 info 级 `record-size`。前一次对第一父为 koine@`62cf63d2` 的合并提交 `ffa69ad8` 因克隆 kosmo 超时多出 `repo-missing` 与 `join-dangling-ref` 两条，改以 koine@`4e581763` 为第一父重做即无 |
| `git merge-tree` 对 origin/main koine@`4e581763` | 没有冲突（koine#1431 只改 kalyx 的页） |
| head koine@`bbf5ed44`：PR 上 CI 运行 50618615581；`ci-extract --rev HEAD`、`pending --rev HEAD`、`id verify --base origin/main`（`checks/bbf5ed44/`） | CI 通过；`ci-extract` 退出 0，warning 5/5 相合，台账引用 0 问题（origin/ledger `c16bbddd`，seq 7403），本记录 11,345 字节、只有 info 级 `record-size`；`pending` 报 OD-D618、OD-D619 两个新号，记录没有宣称；`id verify` 没有撞号 |
| koine@`78af04e0`（复核 1 之后）：PR 上 CI 运行 50622528389；`ci-extract --rev HEAD`、`pending --rev HEAD`、`id verify --base origin/main`（`f1/checks/78af04e0/`） | CI 通过；`ci-extract` 退出 0，warning 5/5 相合，台账引用 0 问题（origin/ledger `4c75f3bb`，seq 7410），本记录 14,368 字节、只有 info 级 `record-size`；`pending` 报 OD-D618、OD-D619 两个新号，记录没有宣称；`id verify` 没有撞号 |

## 审查

- 复核 1（对 koine@`bbf5ed44`，未参与编写的复核者 1 名；报告为工件目录 `r1/report.md`，SHA-256 `41db795aad7dbf5f0d751d6298d8a3e82cc2cdbb97be7c3753490851139a5d14`）：changes，低 3、nit 4，没有要负责人定的；其余各项（常量与读它的代码、OD-D619 的例外、规则页与读法表、走维护 PR、YAML 头、告知全文与 CI）没有意见。改正第 1 轮（改正者 1 名，强档）逐条处置：
  - R1-1（低）：检查表中本机合并提交改称与 CI 所读同形，“重跑”改为换第一父重做，补 head 一行。照改。
  - R1-2（低）：台账中 OD-D619 的 `criteria`：不更正，在[负责人的决定](#负责人的决定) OD-D619 一条写明误记与理由。
  - R1-3（低）：进队之前的告知为 `pre-merge`，见[告知](#告知)。照改。
  - R1-4（nit）：删去没有日志的 `native:build`；全套 vitest 的超时改为 3 例与一个 `beforeAll`。
  - R1-5（nit）：“别处不改”补设计表第 7 行，搜索范围补 `progress/data/`。
  - R1-6（nit）：读法表 koine 一格改为“于生效日 2026-12-20 开工”，两处括注都写“负责人 2026-12-20 定”；计划 C01 导言改为“最后一个 `atlas/` PR（koine#1411）的合并当日”。
  - R1-7（nit）：OD-D618 一条注明“次日”的原文在决策 18、20；ADR 注记的改写清单补模板一条。
  - 对写作者问题的意见：“后续”一节写明 A03/T00 关闭记录写两个值、本 PR 不计入其 `budget_prs`；“之后”改名“后续”。发现草稿不登（复核同意，见“别处不改”）。
- 核对 1（对 koine@`78af04e0`，未参与编写、复核与改正的核对者 1 名，中档；报告为工件目录 `v1/report.md`，SHA-256 `ad264315198b9d07f0cecfe9da9e421613b6edd8e625b534c2125c33d42318f2`）：pass，nit 2：本记录“改法”一节转述计划一句的用词照新句改（项目会话照改）；改正提交的说明正文有两行 73 列（标题不过 72，不违规，不改）。核对认可顺手改的“原定合并日的次日”，建议进队之前的告知写明本轮的措辞改动（见[告知](#告知)），并照先例为 `78af04e0` 补检查表一行。其后项目会话只改本记录，那一个提交以它上面的 CI 全过为准，不另派核对。

## 告知

改动的共享页面（[用语](../../../plans/koine.md#用语)）：`docs/governance/metadata.md`、`docs/governance/task-scoping.md`、`plans/koine-0.3.md`，另有 ADR-0083 与单份记录模板。项目会话开 PR 时告知 krepi、kalyx、kosmo、kyto、krino 的项目会话，写 `notice.send`（`--kind shared-page`，seq 7402）；进队之前再告知一次，写 `--kind pre-merge`，并写明复核后只改措辞、含义不变的两处（读法表 koine 一格、计划 C01 导言一句）。影响：只有台账生效表中为“台账”的项目自生效日起照单份记录写 S 级任务，现在只有 koine；其他项目的格只改了括注中的日期，自各自切换起才适用。

## 后续

- `koine/0.3/A03/T00` 的 D5（五种记录各一个探测，含单份记录，与测试服务上的两种宣称）在本 PR 合并之后做。关闭记录照它的 D3（“次日”一句）与冻结的清单第 37 行（“关闭记录写常量与合并日”）两个值都写：批 3（koine#1411）照原规则写 2026-12-21，合并日 2026-12-20，本 PR 照 OD-D618 改为 2026-12-20。关闭记录同时写明：本 PR 是负责人选定的维护 PR，不计入 A03/T00 的 `budget_prs`。
- `koine/0.3/C01/T03` 的开工记录写明 OD-D619 的例外。
- 台账代理不用重装：本 PR 不改 `atlas/shared/ledger/` 与投影 `atlas_server/ledger.py`（[部署事项](../../../atlas/deploy/README.md#deployment-items)第 1 条）；`SINGLE_FROM` 只由写入工具与门读，代理的守卫与对账器只按路径认单份记录、不读它（`atlas/shared/single.ts` 页首的说明）。基于含本 PR 的 main 的 worktree 中，写入工具与门即用新值。
