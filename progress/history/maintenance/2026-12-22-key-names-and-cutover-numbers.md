---
kind: maintenance
date: 2026-12-22
resolves: [DD-195, DD-212, DD-218, DD-228, DD-271, DD-403]
---

# 2026-12-22：规则页的键名写法、回答文件键表与切换之前登号，另关闭三条已过去的发现（DD-195、DD-212、DD-218、DD-228、DD-271、DD-403）

- 日期/时区：2026-12-22（America/Los_Angeles；时刻写 UTC）。
- 执行：koine 0.3 项目会话派出写作，分支 `koine/maint-findings-group-c`，基点 koine@`50c68683`；台账读 ledger@`15d141c0`（导出至 seq 8511）。
- 读数与脚本在项目组工件目录 `doc-governance-2026-11-17/koine-03/maint-group-c/readings/`（不入库，下称读数目录），`SHA256SUMS` 的 SHA-256 为 `936d2bcf5e24efa794b18102fe09ab3b59db58ae0cf829bd50692654285ae65a`。审查与检查写在 PR 正文。

## 依据

- 2026-12-22 归类 koine 0.3 没有承接的 OPEN 发现（工件目录 `doc-governance-2026-11-17/koine-03/triage-20261222/triage-report.md`，SHA-256 `6deff68486e8d17f08392bd52ef6928eb4d57af0609eda2ea7764644add47e10`），DD-212、DD-218 归入阶段门之前的一个规则页 PR。两条登记时写“交负责人定归属”；问 OD-D641 时已向负责人说明，当时要安排的 14 条以外都“不急、另行分派”，两条在其中，由项目会话安排进本 PR。本记录逐条在基点上重核。
- 承接为空的发现，维护记录可以处置（`koine@50c68683:docs/governance/metadata.md:544`），守卫不分严重度；规则页随维护记录改、不写 ADR 的先例是 [DD-339](2026-12-14-dd339-reserved-row.md)。DD-195 还列着两个承接任务，项目会话先以 `finding.assign` 把承接改空，本记录再处置它，先例为 seq 8365–8367。
- 不改任务行、判据、分母、预算与推进队列；不对应任务行、不占活动位、不计预算。

## 随本 PR 改的（3 条）

| 编号 | 重核 | 改动 |
| --- | --- | --- |
| DD-212（中） | 仍成立：规格把“键名”写作 `snake_case`（`koine@50c68683:docs/governance/metadata.md:728`），键名的列中有 8 格含 `-`，与登记时相同；门照小写字母、数字、`_`、`-` 与同列不重复判（`koine@50c68683:atlas/extractor/spec-gate.ts:585`、`:372`） | [值类型](../../../docs/governance/metadata.md#值类型)“键名”一行改写成门的读法，并写明 YAML 头的键另照“块的写法”为 `snake_case`，这一条规则不变。`spec-gate.ts` 只改一处注释：它原来说的例外（OD-D257 第 4 题“定义列照现值读”）现在就是规格，判法不用改 |
| DD-218（中） | 仍成立：把该表的表头一行当作改动的行判，报 `spec-table-section`（`koine@50c68683:docs/governance/metadata.md:631`） | [回答文件](../../../docs/governance/metadata.md#负责人的回答文件)键表的表头由“键、必填、值”改为“字段、必填、值”，不再与 T19、T20 相同；各键与含义不变。没有代码读这张表的表头 |
| DD-403（高） | 仍成立：切换 PR 的合并提交上，镜像对该项目只读号的下限与记录、不读页上的表（`koine@50c68683:atlas/README.md:3317–3320`）；`decision.open`、`finding.open` 的号须在租约中（`koine@50c68683:atlas/shared/ledger/guards.ts:233`、`:299`），租约从下限之上取（`koine@50c68683:atlas/deploy/atlas_server/ledger.py:814`） | [切换、回退与演练](../../../docs/governance/metadata.md#切换回退与演练)加“切换之前登号”一条：切换 PR 不登本项目的新号，先由维护 PR 登页、镜像导入。五次切换都照此做，规则页原来没有写。末句“合并之后才看到漏登的，另取新号、写明原号”是新写的（设计定）：没有先例，由上面两处守卫与“已关闭 koine 阶段的 DEFERRED 解除时新登记一条、来源写原编号”的做法推出 |

改后以同一脚本（读数目录 `scripts/probe.mts`）整页重判：键名的列都合规格，DD-218 的一条不再报，原有的另两处 `spec-cell-value`（`koine@50c68683:docs/governance/metadata.md:168`、`:173`）不在本 PR 之内；由规则页生成的台账规格改前改后逐字节相同，台账代理与服务端不用动。

## 要防的事已经过去的（3 条）

| 编号 | 结论与依据 |
| --- | --- |
| DD-228（中） | 候选都已写去向。五个切换任务都已 COMPLETE，本项目的一份各写在关闭记录（[koine](../koine/2026-12-18-c01-t00-close.md)、[kalyx](../koine/2026-12-20-c01-t01-close.md)、[kyto](../koine/2026-12-20-c01-t02-close.md)、[kosmo](../koine/2026-12-20-c01-t03-close.md)、[krepi](../koine/2026-12-21-c01-t04-close.md)）。登记时点名的 kyto 判据级前提，`kyto/0.1/E00/T02`–`kyto/0.1/E00/T04` 在台账中已是等待原因 `prerequisite`（seq 7941–7943），其余两个任务已 COMPLETE；kalyx 最后新出的 OD-C64 已有记入处（seq 8470）。照导入留空的 `recorded_in`，日后有记录列出时由对账器填；一个决定分几份回答文件的读法另在 DD-286（DEFERRED） |
| DD-271（中） | 五个切换 PR（koine#1364、koine#1458、koine#1460、koine#1459、koine#1497）都以合并提交合并，生效表一行与指向页在同一个第一父提交上。main 的规则集要求合并队列，队列的合并方式为 MERGE、没有绕过名单，与[交付计划](../../../plans/koine.md#任务行与执行)“合并”一条相同，所以窗口内的回退 PR 与以后的切换 PR 也不会以 rebase 或快进合并。前提另写在 `atlas/README.md` 与 `mirror.ts` 页首（OD-D346） |
| DD-195（中） | `koine/0.3/C00/T00`–`koine/0.3/C00/T04` 都已 COMPLETE，没有 PR 再被它挡住。`koine/0.3/C00/T00`、`koine/0.3/C00/T01`、`koine/0.3/C00/T03` 开工时拒绝；`koine/0.3/C00/T02` 的两处与 `koine/0.3/C00/T04` 的一处已改写（[批 3](../koine/2026-12-13-c00-t02-batch3.md)、[批 2](../koine/2026-12-14-c00-t04-batch2.md)），基点上都是改后的写法。余下的存量照“裸引用”一条（`koine@50c68683:docs/governance/metadata.md:48`）不改写、归 `koine/0.3/A02/T01`；谁改到那些行，谁随手改成规定的写法，门这样判是有意的 |

## 之后

- 项目回退到“已回退”时，镜像会重新读它的页，导入的候选可能再出现；照各切换任务的关闭记录判读，要改的另登发现。
- `koine/0.3/A04/T07` 也要改“切换、回退与演练”一节的“回退”“演练”两条。本 PR 只在“切换”之前加一条，不动那几条；若有冲突，由后合并的一方改。
