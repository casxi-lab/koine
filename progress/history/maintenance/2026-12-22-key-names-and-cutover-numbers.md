---
kind: maintenance
date: 2026-12-22
resolves: [DD-195, DD-212, DD-218, DD-228, DD-271, DD-393, DD-403, OD-D650]
---

# 2026-12-22：规则页的键名写法、回答文件键表与切换之前登号，另关闭四条（DD-195、DD-212、DD-218、DD-228、DD-271、DD-393、DD-403）

- 日期/时区：2026-12-22（America/Los_Angeles；时刻写 UTC）。
- 执行：koine 0.3 项目会话派出写作，分支 `koine/maint-findings-group-c`，基点 koine@`50c68683`；台账读 ledger@`15d141c0`（seq 8511），OD-D650 另读 ledger@`02d9d714`（seq 8535）。
- 读数与脚本在项目组工件目录 `doc-governance-2026-11-17/koine-03/`（不入库，下称工件目录）的 `maint-group-c/readings/`（下称读数目录），`SHA256SUMS` 的 SHA-256 为 `c99e49a64d5515ba3283cb9ea2e68d30f79c0191737725bdd9ac8589d7ef740d`。检查写在 PR 正文。

## 依据

- 负责人 2026-12-22 定（OD-D650；项目组工件目录 `doc-governance-2026-11-17/koine-03/owner-answers-koine-20261222T1600Z.json` 第 3 题，SHA-256 `02c47970ec40b7cc1710fe523043af116051c4d641dfb0a07179479af71d87f6`；seq 8514、8525），选推荐项“改三条，带一条，关一条”：DD-212、DD-218、DD-403 现在以一个维护 PR 改，DD-393 没有再出现、关闭，DD-392 带到 0.4、仍 OPEN。没选的：五条都带到 0.4；逐条再问。DD-195、DD-228、DD-271 不在题中，照下一条处置。逐条在基点上重核。
- 承接为空的发现，维护记录可以处置（`koine@50c68683:docs/governance/metadata.md:544`），守卫不分严重度；规则页随维护记录改、不写 ADR 的先例是 [DD-339](2026-12-14-dd339-reserved-row.md)。DD-195 还列着两个承接任务，项目会话先以 `finding.assign` 把承接改空，本记录再处置，先例为 seq 8365–8367。
- 不改任务行、判据、分母、预算与推进队列；不对应任务行、不占活动位、不计预算。

## 随本 PR 改的（3 条）

| 编号 | 重核 | 改动 |
| --- | --- | --- |
| DD-212（中） | 仍成立：规格把“键名”写作 `snake_case`（`koine@50c68683:docs/governance/metadata.md:728`），键名的列中有 8 格含 `-`，与登记时相同；门照小写字母、数字、`_`、`-` 与同列不重复判（`koine@50c68683:atlas/extractor/spec-gate.ts:585`、`:372`） | [值类型](../../../docs/governance/metadata.md#值类型)“键名”一行改写成门的读法，并写明 YAML 头的键另照“块的写法”为 `snake_case`。`spec-gate.ts` 只改一处注释：它原来说的例外（OD-D257 第 4 题“定义列照现值读”）现在就是规格，判法不用改 |
| DD-218（中） | 仍成立：把该表的表头一行当作改动的行判，报 `spec-table-section`（`koine@50c68683:docs/governance/metadata.md:631`） | [回答文件](../../../docs/governance/metadata.md#负责人的回答文件)键表的表头由“键、必填、值”改为“字段、必填、值”，不再与 T19、T20 相同；各键与含义不变，没有代码读这个表头 |
| DD-403（高） | 仍成立：切换 PR 的合并提交上，镜像对该项目只读号的下限与记录、不读页上的表（`koine@50c68683:atlas/README.md:3317–3320`）；`decision.open`、`finding.open` 的号须在租约中（`koine@50c68683:atlas/shared/ledger/guards.ts:233`、`:299`），租约从下限之上取（`koine@50c68683:atlas/deploy/atlas_server/ledger.py:814`） | [切换、回退与演练](../../../docs/governance/metadata.md#切换回退与演练)加“切换之前登号”一条：切换 PR 不登所切换项目的新号，先由别的 PR 登页。五次切换都如此：koine 的先由[维护记录](2026-12-17-c01-t00-b2-registrations.md)登页，其余四个照各切换任务的盘点由该项目自己的 PR 先登；后四个切换 PR 的记录列了 koine 自己的新 DD 号，那时 koine 已切换，所以写明只限所切换的项目。“赶不上的”起是新写的（设计定），由左列两处守卫与“已关闭 koine 阶段的 DEFERRED 解除时新登记一条、来源写原编号”的做法推出 |

另改[记录种类表](../../../docs/governance/metadata.md#历史记录) `close`、`owner-pause` 两行的“模板”格：“同上”换成所指的链接（`koine@50c68683:docs/governance/metadata.md:168`、`:173`）。规格要链接，不换则改到这两行的 PR 会被 `spec-cell-value` 挡下；当场改掉，不另取号。

改后以同一脚本（读数目录 `scripts/probe.mts`）整页重判，一条不报；由规则页生成的台账规格改前改后逐字节相同，台账代理与服务端不用动。

## 要防的事已经过去的（4 条）

| 编号 | 结论与依据 |
| --- | --- |
| DD-228（中） | 候选都已写去向。五个切换任务都已 COMPLETE，本项目的一份各写在关闭记录（[koine](../koine/2026-12-18-c01-t00-close.md)、[kalyx](../koine/2026-12-20-c01-t01-close.md)、[kyto](../koine/2026-12-20-c01-t02-close.md)、[kosmo](../koine/2026-12-20-c01-t03-close.md)、[krepi](../koine/2026-12-21-c01-t04-close.md)）。登记时点名的 kyto 判据级前提，`kyto/0.1/E00/T02`–`kyto/0.1/E00/T04` 在台账中已是等待原因 `prerequisite`（`wait.set` seq 7938–7940，停止由 seq 7941–7943 去掉），其余两个任务已 COMPLETE；kalyx 最后新出的 OD-C64 已由 [`kalyx/0.3/V01/T01` 的关闭记录](../kalyx/2026-12-21-v01-t01-close.md)记入（seq 7778）。照导入留空的 `recorded_in`，日后有记录列出时由对账器填；一个决定分几份回答文件的读法另在 DD-286（DEFERRED） |
| DD-271（中） | 五个切换 PR（koine#1364、koine#1458、koine#1460、koine#1459、koine#1497）都以合并提交合并，生效表一行与指向页在同一个第一父提交上。main 的规则集要求合并队列，队列的合并方式为 MERGE、没有绕过名单（同[交付计划](../../../plans/koine.md#任务行与执行)“合并”一条），所以回退 PR 与以后的切换 PR 也不会以 rebase 或快进合并 |
| DD-195（中） | `koine/0.3/C00/T00`–`koine/0.3/C00/T04` 都已 COMPLETE，没有 PR 再被它挡住。`koine/0.3/C00/T00`、`koine/0.3/C00/T01`、`koine/0.3/C00/T03` 开工时拒绝；`koine/0.3/C00/T02` 的两处与 `koine/0.3/C00/T04` 的一处已改写（[批 3](../koine/2026-12-13-c00-t02-batch3.md)、[批 2](../koine/2026-12-14-c00-t04-batch2.md)），基点上都是改后的写法。余下的存量照“裸引用”一条（`koine@50c68683:docs/governance/metadata.md:48`）不改写、归 `koine/0.3/A02/T01`；改到那些行的 PR 随手改成规定的写法，门这样判是有意的 |
| DD-393（中） | 没有再现，照 OD-D650 关闭。2026-12-15T00:13Z 至 12-22T15:39Z 的 974 次 `check` 运行中，合登记的认法（各步都是 success，作业却是 cancelled、带超时注记）的只有登记的那一次（run 49947344705）。另有 5 个作业也带超时注记：`vitest 2/4`（run 49802141585、50440688824）、`vitest 1/4`（run 50800298021）超 9 分钟，`check`（run 49894409407、49920010344）超 20 分钟；各有测试一步被取消，是真超时，不算再现（读数目录 `dd393-jobs.out`；运行与作业清单在工件目录 `gate-prep/reads/dd393/`）。以后再现的，另登一条 |

## 之后

- 项目回退到“已回退”时，镜像会重新读它的页，导入的候选可能再出现；照各切换任务的关闭记录判读，要改的另登发现。
- `koine/0.3/A04/T07` 也要改“切换、回退与演练”一节的“回退”“演练”两条。本 PR 不动那两条；若有冲突，由后合并的一方改。

## 审查

- 复核 1（对 koine@`781ac21f`；报告为工件目录 `maint-group-c/review1/report.md`，SHA-256 `2c7309b0eafe3ac95fea03361134369d8e7c498d66e228afe2af966fbd07095c`）：changes，中 2、低 2、nit 1。中（补 DD-393 与 OD-D650；“切换之前登号”写明范围、由哪个 PR 登、赶不上的怎么办）、低（DD-228 两处 seq）与 nit（本 PR 之外的命令）照改；低（种类表两格“同上”）建议取号登记，改为在本 PR 当场改掉。
