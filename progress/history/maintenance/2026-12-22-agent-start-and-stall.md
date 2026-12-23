---
kind: maintenance
date: 2026-12-22
resolves: [DD-498, DD-469, OD-D669]
---

# 2026-12-22：台账代理：被驳回的开工再提出后没有人判、合并后停答几分钟（DD-498、DD-469）

- 日期/时区：2026-12-22（America/Los_Angeles；时刻写 UTC）。
- 执行：koine 0.3 项目会话，分支 `koine/maint-agent-fixes`（koine#1594），基点 koine@`baf93d48`。

## 依据

- 负责人 2026-12-23T06:15Z 定（OD-D669，选推荐项“写一个小修复 PR，两个一起修”；项目组工件目录 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261223T0615Z.json`，SHA-256 `a14c99e856fecb94280d32fc2c839063f53dd5febaa1da030c4fd66a63600dfa`）：一个维护 PR 修两条发现，不计任务预算，随下一次重装生效，重装的时间到时另问。没选的：只修 DD-498；都留到 0.4。
- 不对应任务行、不占活动位、不计预算，不改任务行、判据与分母，不写 ADR。
- 下文的 `real/`、`before-fix/`、`fix1/`、`bundles/`、`review1/` 在项目组工件目录 `doc-governance-2026-11-17/koine-03/maint-agent-fixes/`。

## 问题

**DD-498（高）。** 开工记录合并时守卫不过（活动位被先合入的关闭挤掉，或依赖未 COMPLETE），对账器驳回待证的开工。之后任务回到可开工，会话在同一份记录上再提出，却没有人再判它：对账器只取一个提交新增或变了的宣称（`koine@baf93d48:atlas/ledger/reconcile/records.ts:211`），记录已在 main，后来的提交里就没有这次开工。`kalyx/0.3/V02/T01`（seq 9262 驳回，9274 再提出）与 `kalyx/0.3/V04/T02`（seq 9338）碰到，以接续的开工记录带出（koine#1586）。

**DD-469（中）。** 有项目在“影子”或“已回退”时，镜像每跟一个 main 提交就把回答目录同步读一遍（`koine@baf93d48:atlas/ledger/import/answers.ts:200`），其间代理的事件循环停住，会话、对账与导出都等它，停 2–4 分钟。读数与排查见 `doc-governance-2026-11-17/koine-03/agent-stall-20261223/report.md`（SHA-256 `a07997b749d8a035ae601a13da6b91f9d91f91f2ca4d29ba029579db53d1e5b2`）。

## 改动

| 处 | 改动 |
| --- | --- |
| `atlas/ledger/reconcile/reconcile.ts` 的 `proposedStarts` | 每轮跟完 main 之后，取仍待证、记录已由首父上某个提交合并、在最后对账的提交上仍宣称这次开工的，照合并时的守卫以那个提交的计划与当时的台账核。过了写 `claim.confirm`，证据是当初合并该记录的提交；不过留着待证，不写事件。读不了 git 或生效表、写被拒，报新的告警来源 `starts`；一条被拒，后面的照样判 |
| `atlas/ledger/import/answers.ts` | 目录与文件改为异步读，仍一项接一项；次序、取舍与“读不了”的理由不变 |
| `atlas/deploy/launchd/ledger-agent.plist` | `ProcessType` 为 `Interactive` |
| `docs/governance/metadata.md`“宣称与证据键”的“开工” | 加一句：合并时被驳回的，之后怎样再提出 |
| `atlas/README.md`、`atlas/deploy/README.md` | 相应的说明；模板改过时，重装连 plist 一起换并重新载入 |
| `docs/decisions/0080-koine-ledger-rules.md` | “后续变更”加一条，补决策 2；正文不改 |
| `atlas/tests/ledger/` | `reconcile.test.ts` 10 例，`answers.test.ts` 2 例，`import.test.ts` 1 例；`agent-socket.test.ts` 核对模板的一例加 `ProcessType` |

设计定的几处：

- 再核写出的事件 id 以 `rc-start-` 开头，不属于任何提交；自检、状态丢失后的重建与 `ledger:review` 照旧重算每个提交该出的事件，结果不变。
- 台账生效表读最后对账的提交上的，不读它父提交上的：项目刚在这个提交上回退的，不确认。
- 一次只写一条：两个开工争一个活动位时，第二个照第一个写完之后的台账判。
- 任务已由别的开工记录开工的，旧记录上待证的开工照样判，与合并时对待第二份开工记录相同；跳过它，就会一直待证到任务关闭，“下一步”也一直显示在途（复核 1 的 R1-1）。
- 证据取第一个宣称这次开工的合并提交；单份记录与由它转成两份的，照合并时一样只核依赖（ADR-0083 决策 5）。
- 目录不并发读：并发会同时打开几万个句柄。镜像读完之后，算与写仍在代理的队里、照当时的台账做，读的途中会话写进来的不会被盖掉（`import.test.ts` 一例）。
- `ProcessType` 照手册页取：`Standard` 等于没写，仍限 CPU 与读写；`Adaptive` 只在有 XPC 事务时放开，代理没有用 XPC；`Interactive` 不限。没有在代理进程上试过。

## 读数

- **用例。** 在基点上，新用例以断言失败：DD-498 先写的 9 例失败 8 例（另一例核对“不改旧提交该出的事件”，前后都应通过），DD-469 的三处各失败 1 例，逐项比较读出结果的一例前后都通过（`before-fix/`）。复核 1 之后加的一例与改的一例，在 koine@`eb7291b6` 上以断言失败（`fix1/before.log`）。改后全部通过。
- **真实的台账整段重算**（离线；CI 读不到台账）：ledger@`1d2a5c59`（seq 9418）、main 为 koine@`baf93d48`，新旧代码各一遍（`real/compare.txt`）。
  - `ledger:review`：两次的结果相同，摘要同为 `3a7784e6…`，重算的 376 个提交没有一处不合。
  - 没有状态文件时的重建：重建出的状态逐字相同（SHA-256 `1c13b86e…`），差异为 0。
  - 重建之后的一轮：旧代码不写；新代码写一条，确认 `kalyx/0.3/V02/T01` 的开工（待证的 seq 9274，证据为当初合并它的 koine@`4827f226`），正是 DD-498 要补的那一条。这一例其后已由 koine#1586 带出；ledger@`f5105b44`（seq 9505）上没有记录已合并而仍待证的开工，所以重装时不会补写旧的，ledger@`8bc6e99b`（seq 9611）上也没有。
  - 以上用 koine@`eb7291b6` 的代码跑。复核 1 之后只改了 `proposedStarts`：重算与重建不经过它；最后一轮只有上面这一条开工要判，任务当时没有开工、写入也没有被拒，所改的两处都不影响它。没有再跑。
- **真实的回答目录**（44 项，3122 份文件，`real/answers.log`）：前后读出的内容相同（SHA-256 `3cd30e4f…`）。普通优先级，改前 3.4–3.5 s 全程占住事件循环；改后 6.3–7.4 s，最长一次占 22 ms。以 `taskpolicy -c utility` 跑，改前占住 11.9 s，改后 7.4 s、最长 26 ms。
- **安装的文件**（`bundles/compare-fix1.txt`）：变的是 `ledger-agent.mjs`（`a81e0fc2…`）与 `ledger-agent.plist`（`59f6664d…`）；`ledger-cwd-helper.mjs`、`ledger-rebuild.mjs` 与 `ledger:spec` 的输出不变，服务端没有改，镜像不用重钉。

## 何时生效

台账代理重装为含本 PR 的版本、plist 一起换过之后；安装包中 plist 的预期哈希由那一次的包改。在那之前，合并时被驳回的开工仍以接续的开工记录带出。

## 审查

- 复核 1（未参与编写与勘查，对 koine@`eb7291b6`；报告为 `review1/report.md`，SHA-256 `af6efde6be555117752cb59bfb0ee88483fb0881f791dd5559c475aebbc74685`）：changes，低 3、nit 2，没有会确认错、写重或盖掉会话写入的路径。五条都照改：由别的记录开工的，旧的待证开工也判（R1-1）；规则页的括号改成重装前后都成立的写法（R1-2）；ADR-0080 加一条“后续变更”（R1-3）；README 补告警 `starts` 的一种来由（R1-4）；一条被拒，后面的照样判（R1-5）。
- 核对 1（对 koine@`381f5475`）：pass，nit 2（“依据”的目录一句补 `fix1/`、`review1/`；README 一段折行），都照改。五条都改对，没有改出新错；复核 1 的 7 个反例在改后的代码上重跑通过，重建的包哈希相符。
