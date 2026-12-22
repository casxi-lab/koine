---
kind: maintenance
date: 2026-12-22
resolves: [DD-294, DD-342, DD-433, DD-434, DD-439, DD-442]
---

# 2026-12-22：处置六条不必开任务的发现（DD-294、DD-342、DD-433、DD-434、DD-439、DD-442）

- 日期/时区：2026-12-22（America/Los_Angeles）。
- 执行：koine 0.3 项目会话派出写作，分支 `docs/maint-findings-group-e`，基点 koine@`af93e6b2`；台账读 ledger@`5a2ad344`（seq 1–8481）。
- 读数在项目组工件目录 `doc-governance-2026-11-17/koine-03/maint-group-e/readings/`（不入库），`SHA256SUMS` 的 SHA-256 为 `6bc0385694838a410cecd1cbe6643349ec0bd30caf473422b09e3c4ddc159385`。

## 依据

- 2026-12-22 归类 koine 0.3 没有承接的 OPEN 发现（项目组工件目录 `doc-governance-2026-11-17/koine-03/triage-20261222/triage-report.md`，SHA-256 `6deff68486e8d17f08392bd52ef6928eb4d57af0609eda2ea7764644add47e10`），E 组不必开任务。归类没有逐条重看代码，本记录逐条在基点上重核。
- 六条的承接都为空，照处置的守卫（koine@af93e6b2:docs/governance/metadata.md:544）维护记录可以处置，守卫不分严重度；先例 [DD-339](2026-12-14-dd339-reserved-row.md)、[DD-440](2026-12-22-dd440-close.md)。
- DD-434、DD-439 只与导入、影子期有关。五个项目在[台账生效表](../../../docs/governance/tracking.md#台账生效表)中都已是“台账”，这两样现在不再读任何项目。
- 不对应任务行、不占活动位、不计预算；规则页与代码的行为不改，不写 ADR。

## 随本 PR 改的（2 条）

| 编号 | 改动 |
| --- | --- |
| DD-433（低） | `atlas/README.md` “The writing tool” 讲单份记录的一条，指“Guards and the ledger agent”一节的 below 改为 above（koine@af93e6b2:atlas/README.md:2581，该节在 `:2157`）。全页以节名加 above、below 指路的，只有这一处方向不对 |
| DD-442（低） | `atlas/README.md` “Reconciler” 一节（koine@af93e6b2:atlas/README.md:2997–2998）与 `decide.ts` 的页首注释（koine@af93e6b2:atlas/ledger/reconcile/decide.ts:26–27）不再逐项转述单份记录转为两份写法时改什么，改为指向规则页[“转为两份写法”](../../../docs/governance/metadata.md#单份记录)一条；注释留下路径由 `-single.md` 变为 `-start.md` 一句，对账器凭路径认。只改文字与注释：台账代理与重建两个打包文件改前改后逐字节相同（`dd442-bundles.out`），代理不用重装 |

## 不改而关闭的（4 条）

| 编号 | 结论 | 依据与读数 |
| --- | --- | --- |
| DD-342（中） | 已做完 | 四份旧回答文件已改名为 `.v1.json`，重写的四份与[计划变更](../koine/2026-12-13-c01-t00-dd332-plan-change.md)所列 SHA-256 相同，以基点的 `nonconformance` 核都合格式。八个决定都已指到重写的文件：OD-D517 见台账快照，其余七个见 [od-d532-cleared.tsv](../../data/koine-0.3/od-d532-cleared.tsv)。根因（写之前没有核格式）留在 DD-320 |
| DD-294（中） | 不改 | 旧写法还在四行，都不会再改。kalyx 0.1（koine@af93e6b2:plans/kalyx-0.1.md:44）、kalyx 0.2（koine@af93e6b2:plans/kalyx-0.2.md:44）与 kosmo 0.1（koine@af93e6b2:plans/kosmo-0.1.md:36）已关闭，表格的门对它们只判表头，读数都是 0。krepi 0.1 的 `v0.1.0-dev.1`（koine@af93e6b2:plans/krepi-0.1.md:51）标签 2026-12-02 已打，32 个任务都已完成；同表其余四行 krepi 已改为新写法。门只判改动的行，真要改时照新写法写 |
| DD-434（中） | 不改，不补读 | 原因已查明：导入器照合入时的文件重放。krepi 现有 53 份开工记录，合入时没有 YAML 头的恰为那 21 份，其余 32 份都有 `kind: start`。事后回填的头不产生新宣称（[历史记录](../../../docs/governance/metadata.md#历史记录)的“新键的生效”），所以没有重放是对的，错的只是候选的理由（koine@af93e6b2:atlas/ledger/import/importer.ts:532），只供人看。台账中这 21 个任务是 COMPLETE、`start` 为 `-`，不影响状态与判据；其他四个项目的当前阶段没有这样的任务。补读与否由 koine 定，krepi 不坚持 |
| DD-439（中） | 不改 | 基点上仍会读错：“≤4 PR，用 2，完整门 ≤2，用 0”读成“用 0”（`budgetCore`，koine@af93e6b2:atlas/ledger/shadow/compare.ts:109–114）。它只让日报多出差异，页与台账本身一致；切换时出现的几条都已在 [kalyx](../koine/2026-12-20-c01-t01-close.md)、[krepi](../koine/2026-12-21-c01-t04-close.md) 切换任务的关闭记录或附表中写明去向。五个项目都不再对照 |

## 同组中不由本记录处置的

- **DD-440**（中）：已由 [DD-440 的维护记录](2026-12-22-dd440-close.md)处置（seq 8399）。以同一脚本重扫 ledger@`5a2ad344`：照页重设仍是那 15 条，有害回退 0。
- **DD-308**（中）：留 OPEN。CI 的 smoke 用夹具，不触发（OD-D459），但真数据包上比登记时重（`dd308-decisions.out`，取自已有日志，没有重跑）。登记时 `decisions renders` 只有 mobile 两例的整页截图超 45 s；`koine/0.3/A04/T05` 批 1 与 `koine/0.3/A05/T07` 批 1 的对照中，桌面与 mobile 四例在基线与分支上都不过，桌面停在等 `main [aria-busy="true"]` 消失的 10 s（koine@af93e6b2:atlas/e2e/smoke.spec.ts:76），在截图之前，原来建议的视口截图或单独时限不够。改站点的 PR 照共用判据 AT 第 3 条要在真数据包上跑（koine@af93e6b2:plans/koine-0.3.md:100），仍会碰到。读数以 `finding.note` 补记，处置与 DD-306 一并定。
- **DD-425、DD-436、DD-446**（都是低）：都不修，仍 OPEN。低级发现修不了而关闭的，由[集中处置](../../../docs/governance/metadata.md#发现)写 `kind: review` 的记录；负责人定每个项目自切换之日起每 14 天一次（[ADR-0082](../../../docs/decisions/0082-koine-findings-ledger.md) 决策 13）。koine 于 2026-12-18 切换，第一次是 2027-01-01，规则没有写可以提前，本记录不代替它。给那一次用的读数：
  - DD-425 与 DD-323（中，OPEN）是同一行断言（koine@af93e6b2:atlas/tests/lib/repos.test.ts:70），本机单跑仍失败；留 DD-323。
  - DD-436：误写的阶段只有登记所列五条，其后没有再写；0.3 改仓库根的 19 个任务都已 COMPLETE，本阶段不会再出现。
  - DD-446：两份记录仍是原文，已合并的记录不改写。
- **DD-302**（中）：说的是 kyto 0.1 计划页的七条判据，归 kyto 定。经它同意已转出（seq 8527），由 kyto 以 MD-41 接收（seq 8532）。

## 审查

- 复核 1（对 koine@`b3c0d0f6`，未参与编写的复核者；报告为工件目录 `maint-group-e/review1/report.md`，SHA-256 `ed37412f4749d82bd9607480d7f532d7cc7eab0ec0c3c3ad44e3df7a4e820e3f`）：changes，中 1、低 2、nit 3，全采纳，改在 koine@`4e52c82d`：DD-308 由关闭改为留 OPEN（中），DD-294 补 kalyx 0.1 一行，补本节与“检查”（低），其余为出处与措辞。
- 核对 1（对 koine@`ef67d309`，未参与编写、复核与改正）：pass，低 1、nit 1，都照改（DD-302 已转出，读数所据的提交）。

## 检查

- 在 koine@`ef67d309` 上，`git diff --check`：无输出；`id verify`：没有新号，没有相撞；`pending`：宣称恰为 `resolves` 的六条。其余由 PR 上的 CI 核对。

## 之后

- 某个项目回退到“已回退”时，镜像、再次切换前的导入与影子对照会重新读它，DD-434 的情形会再出现；DD-439 的要到页上再有“用 n，完整门 ≤m，用 g”这种写法时才出现（回退命令把已用写在最后，不触发；完整门子句现在只在 krepi、kalyx 的预算中有）。照本记录判读，那时要改代码的另登发现。
- krino 接入台账（koine 0.4 或它自己的版本，OD-D344）时也用这两样。它的第一份开工记录（koine#1515，koine@`50c68683`，在本记录的基点之后合入）就带 YAML 头，计划中也没有完整门子句，照此两种情形都不会出现。
