---
kind: maintenance
date: 2026-12-17
findings: [DD-403]
resolves: [OD-D581, OD-D582, OD-D583, OD-D584, OD-D586, OD-D587]
---

# 2026-12-17：`koine/0.3/C01/T00` 批 2 的负责人决定与 DD-403 在切换之前登页（OD-D581–OD-D584、OD-D586、OD-D587）

- 日期/时区：2026-12-17（America/Los_Angeles）。
- 执行：项目会话“Koine 0.3 [32415f]”派代理 3 名（写作、只读复核、改正），分支 `docs/koine-0.3-c01-t00-b2-registrations`，基点 koine@`35f245d9`（koine#1353 的合并）；只改 [0.3 状态页](../../projects/koine-0.3.md) 的“已决定”与“发现登记”两表，加本记录；草稿与生成脚本在项目组工件目录 `doc-governance-2026-11-17/koine-03/c01-t00/b2/w2/maint2/`。

## 依据

- `koine/0.3/C01/T00` 批 2 的切换 PR 的复核 1（高 1、高 2；报告：项目组工件目录 `doc-governance-2026-11-17/koine-03/c01-t00/b2/w2/reports/review-1.md`，SHA-256 `eeddcee50a354100d3ebc5518f08f278a13a49044916391a11819a1d6efb9540`）：切换 PR 的合并提交上镜像不读页的表，批 2 期间负责人的决定与新登的发现只有在切换之前登页、由镜像导入，才进台账（见[发现](#发现)）。
- [负责人的回答文件](../../../docs/governance/metadata.md#负责人的回答文件)：切换之前，“已决定”一行照各项目现行写法登记（“状态页”一条），登号照“登不登号”一条。先例：OD-D585 由[维护记录](2026-12-17-atlas-dd398-dd397.md)登页、镜像导入。
- 不对应任务行、不占活动位、不计预算（OD-D522、OD-D576 第 3 题的先例）；不写 ADR：只登已作的决定与一条发现，不改规则。
- 本记录合并、镜像在其合并提交上导入之后，批 2 的切换 PR 照其核对 1 中 1 的清单（项目组工件目录 `doc-governance-2026-11-17/koine-03/c01-t00/b2/w2/reports/check-1.md`，SHA-256 `b501b55e9327296ce414369342f160e66a0c5e181b5eaa98c94d3b0b5239c91a`）换基到新的 main 并重跑；批 2 记录以 `resolves` 记入这六项，不在 `findings` 中登 DD-403。

## 负责人的决定

项目会话以问题工具问；回答文件都在项目组工件目录，本记录把它们登进“已决定”（决定日期按 America/Los_Angeles 读 `answered_before`）：

- **OD-D581–OD-D584**（`doc-governance-2026-11-17/koine-03/owner-answers-koine-20261217T0746Z.json`，照键表重写，原件为同目录的 `.v1.json`；SHA-256 `a63ca184462ff20272c0a60e8f4a72f3198e8600eaf67bf5b6c92482c7bc39c0`，`answered_before` 2026-12-17T07:46:14Z，决定日期 2026-12-16）：镜像与代理钉 koine@`4586d5b5`、代理同时重装（推荐项）；授权“全部由会话自行办”（不是推荐项；sops/age 封装与 Mac 上的 sudo 仍由负责人办）；负责人自填“paperless 让出全部 20 给代理”，合计仍 80；“先演练，后迁移”（推荐项），偏离 ADR-0098 的字面，写进批 2 记录。
- **OD-D586**（`doc-governance-2026-11-17/koine-03/owner-answers-koine-20261218T0037Z.json`，SHA-256 `84142c4ec45bcf69179df68d6563736897df794c5d25266dcf8df30c7afd085c`，`answered_before` 2026-12-18T00:37:51Z）：“照记录的读法勾 D2”（推荐项；另两项为“现在补试写”“本批不勾 D2”）。该文件的 `note` 写由批 2 记录登“已决定”，照复核 1 高 1 改由本记录登，回答文件不改。
- **OD-D587**（`doc-governance-2026-11-17/koine-03/owner-answers-koine-20261218T0236Z.json`，SHA-256 `157bc424cbc496bca32db559add60fc3cf085801f1ca4fb2820f2585fac3b7b5`，`answered_before` 2026-12-18T02:37:17Z）：DD-361 选“维持 OPEN 到批 3”（推荐项；另两项为“切换前先查明”“改归 atlas 维护 PR”）：承接 `koine/0.3/C01/T00` 批 3，范围补上该窗口中取出的代理日志中另三条 `server-409` 被拒、没有重发（读数为项目组工件目录 `doc-governance-2026-11-17/koine-03/c01-t00/b2/w2/fix1/dd361/refusals.out`，SHA-256 `79edc5642d15dd2273f140ec7e827e659b92be226294812fb0ed6d9dcb32de4a`）；切换之后 D4 的试点在台账模式下看代理的写入，被拒的逐条登 DD；告知 kosmo 项目会话没有补写的那条 `claim.confirm`。它改了 DD-361 的范围并把它交给批 3，不只是由发现承载的维持现状，照“登不登号”登号。

## 发现

- **DD-403**（本记录登记，高）：切换 PR 自己登的决定与发现号进不了台账：切换 PR 的合并提交上，镜像对该项目只读号的下限与记录的重放、不读页的表（koine@35f245d9:atlas/README.md:2839–2842）；记录的 `resolves` 只写决定记在哪里（koine@35f245d9:atlas/ledger/reconcile/records.ts:69），`findings` 只供处置的守卫（koine@35f245d9:atlas/ledger/reconcile/decide.ts:326），都不建实体；切换之后 `decision.open`、`finding.open` 要号在本项目的租约中（koine@35f245d9:atlas/shared/ledger/guards.ts:215–217、`:282–283`），租约从下限之上取（koine@35f245d9:atlas/deploy/atlas_server/ledger.py:807–814）。koine 0.3 批 2 期间负责人的 OD-D581–OD-D584、OD-D586 在 ledger@`394ffc10` 的 `decisions.tsv` 中都没有；OD-D 的下限 2026-12-17T14:18Z 已因 OD-D585 的维护记录为 585（seq 6235），OD-D581–OD-D584 已在其下，批 2 记录若自登 OD-D586 会把它抬到 586；该记录改正前的 head koine@`cc88e34b`（本地提交）上抽取器报 `join-dangling-ref`（`record.resolves` 的 5 个号不是实体），不在 `extractor-warnings.tsv` 中，作业 `check` 不过，阻断 D3（同 DD-398 定为高）；批 2 记录自登的新发现同样进不了台账。建议：本次由切换之前合并的本维护记录登页、由镜像导入（同 OD-D585），批 2 记录只以 `resolves` 记入、不在 `findings` 中登新号，`koine/0.3/C01/T00` 的一份由此办完，不列承接；其余四个项目的切换 PR（`koine/0.3/C01/T01`–`koine/0.3/C01/T04`）照此：切换 PR 不登新号，切换之前的决定与发现先经维护 PR 登页；长期在[文档元数据](../../../docs/governance/metadata.md#切换回退与演练)写明这一条（或由导入器在切换提交上读记录所登的决定与发现），由项目会话交一个任务；不是抽取器的缺陷，不归预留行。承接 `koine/0.3/C01/T01`–`koine/0.3/C01/T04`；不含 `koine/0.3/C01/T00`：本任务的一份由本记录（切换之前登页、由镜像导入）与批 2 记录的写法（只以 `resolves` 记入、不登新号）办完，切换之后不必为它写 `finding.assign`。

## 改法

| 位置 | 改动 |
| --- | --- |
| 0.3 状态页“已决定” | OD-D585 之前加 OD-D581–OD-D584，之后加 OD-D586、OD-D587，“记入”写本记录 |
| 0.3 状态页“发现登记” | DD-402 之后加 DD-403 一行，OPEN；DD-361 一行只在“发现”格末尾加一句 OD-D587 定的范围（四条 `server-409`），其余格不改 |

镜像读得到这几处：对“影子”的项目逐个第一父提交重读页、只写有变化的事实（koine@35f245d9:atlas/ledger/import/mirror.ts:12–16），`finding.row` 的值含整行各格（koine@35f245d9:atlas/ledger/import/importer.ts:566、`:587`），与台账所存的值整体比较（koine@35f245d9:atlas/ledger/import/write.ts:95），所以 DD-361 改过的一行在本记录的合并提交上作为新的 `finding.row` 写入；OD-D585 一行的 `after` 由 OD-D580 变为 OD-D584，也重写一条 `decision.row`（koine@35f245d9:atlas/ledger/import/importer.ts:384–390、`:430`）。合并之后镜像把 DD 的下限抬到 403、OD-D 的抬到 587；导入的 `genesis` 不核号（koine@35f245d9:atlas/shared/ledger/guards.ts:526–527），OD-D581–OD-D584 虽在下限之下也照样写入。

## 审查

会话自审（[koine 交付计划](../../../plans/koine.md#任务行与执行)“审查”一条：本 PR 不属要派审查的几类）；另派只读复核一轮（看改正前的本地提交 koine@`44d45354`），结论 ok，意见的处置、检查的读数与所据提交写在 PR 正文。合并前告知各项目会话（改共享页面），照常经合并队列。
