---
kind: checkpoint
date: 2026-12-23
tag: casxi-build@v0.3.0
commit: casxi-build@386aa19
---

# 检查点记录：koine v0.3.0（阶段门）

- 日期：2026-12-23（America/Los_Angeles；读数写 UTC）。由 koine 0.3 项目会话核对：只核对已有收据，另做门规定的几次读取与运行（第 4、5、9、15 项）。
- 标签：koine 注释标签 `v0.3.0`，标签对象 `348b0c25`，指向 koine@`386aa19b`（koine#1707，`koine/0.3/A04/T00` 的[关闭记录](2026-12-23-a04-t00-close.md)，2026-12-24T01:24:58Z 合并），2026-12-24T02:04:45Z 推送；回读与授权的说明逐字节相同。依据为 [koine 交付计划](../../../plans/koine.md#版本)的“标签”一条与阶段门第 17 项。
- 依据：[0.3 阶段计划](../../../plans/koine-0.3.md#阶段门)的阶段门十七项。YAML 头的 `tag` 与 `commit` 照抽取器的仓库键写作 `casxi-build`（即 koine），同 0.2 的[检查点记录](2026-12-02-checkpoint-v0.2.0.md)。原始输出在项目组工件目录 `koine-03/gate-0.3/`（不入库；`SHA256SUMS` 的 SHA-256 `04bd2bd7…`）。

## 阶段门核对

门所在提交是 koine@`386aa19b`；台账读 ledger@`0945ae63`（导出至 seq 11003，2026-12-24T01:30:36Z 导出，01:30:52Z 读；渲染页 `snapshot/koine-0.3/status.md` 的 SHA-256 `402aa4824497512e56f07755a3739751e9542713058383b8f71f70bea52a842d`）。

1. **任务。** 52 个任务都是 COMPLETE、PASS，最后关闭的是预留行 `koine/0.3/A04/T00`；它追加的 8 个条目都已处置，承接写它的发现中没有 OPEN 的。处置表 [`ledger-findings-reassign.tsv`](../../data/koine-0.3/ledger-findings-reassign.tsv) 所列纳入 0.3 任务的 28 行（另有 DD-183 一行）都在承接任务记录的 `resolves` 中。DD-149、DD-157、DD-158、DD-171 列在开工记录的 `resolves`，关闭见 `koine/0.3/A01/T00` 的[批 2](2026-12-04-a01-t00-batch2.md)与[关闭记录](2026-12-05-a01-t00-close.md)（D4）、`koine/0.3/A00/T00` 的[关闭记录](2026-12-04-a00-t00-close.md)（D3、D5）。
2. **写入第一次就过 CI：13/13。** 记录 5 种的探测 PR koine#1443–koine#1447 第一次推送都 success（50643112564、50643120843、50643127298、50643138389、50643144093），宣称 2 种在测试服务上提出、由对账器确认（seq 2058–2072），见 [`koine/0.3/A03/T00` 关闭记录](2026-12-20-a03-t00-close.md)；台账操作 6 种见 [`koine/0.3/A03/T01` 关闭记录](2026-12-09-a03-t01-close.md)。运行 ID 只对有 CI 的 7 种要求（OD-D367）。
3. **只改措辞时输出不变。** 变异测试 78 例（[`a02-t01-samples.tsv`](../../data/koine-0.3/a02-t01-samples.tsv)）在第 5 项的运行中通过，改措辞的一侧除原样带有该段文字的字段外输出相同。
4. **看板的事实能查到。** 在门所在提交上抽取一次（读 ledger@`f317821d`）、以 `npm run query -- board` 查询（两次输出相同，2026-12-24T02:00:09Z）：四类的值都带来源标记；六个已切换的项目，来源为旧读法的值 0、许可之外的调用 0；没有切换的只有 kamp，旧读法的值 66、调用 77，另列，不计入。输出 `board.json` 的 SHA-256 `108600aa05db74197a46c59c547eee23ae71dcc3123b3221c8fad4ea9cdd4368`。CI 不留数据包，所以在本机运行一次（OD-D648）。
5. **一个解析器、一个门。** 仓库根没有 `scripts/`、`requirements.txt` 与 `tests/test_check_docs.py`；解析包只由解析层导入（`atlas/tests/parse/imports.test.ts` 通过）。规则集 27544034 于 2026-12-24T01:30:52Z 回读：`enforcement: active`、`bypass_actors: []`、必过检查只有 `check`，`updated_at` 2026-12-11T17:26:31-08:00。push 运行 51482166717 第一次就 success：extractor 316、vitest 四片 238、229、206、206、deploy 93、changes 10、check 2 秒，都不超过各自的时限（13、12、5、5、5 分钟）。`vitest-checkout` 为 skipped：它只在改动全在 `progress/`、`plans/` 时跑（ADR-0101 决策 13），推送跑全套，读作不适用。
6. **K04 已退役。** 门所列的四处路径与 `ci-compare` 都不存在，运行中没有两个解析器的比较。
7. **推断的去向：26/26。** 逐项见 [`a02-t01-close-d1.tsv`](../../data/koine-0.3/a02-t01-close-d1.tsv)，第 25 项为“改为字段”；“删去”的 19 条照清单所写的检索（10 条限定在原来的文件）在门所在提交上都为 0；旧读法的函数清单与 `koine/0.3/A02/T01` 关闭时冻结的 SHA-256 `b4b75f20…` 相同。
8. **不合规格的新内容被挡住：八类。** koine#905、koine#906（47497227947、47497232173，[`koine/0.3/A00/T01`](2026-12-05-a00-t01-close.md)）；koine#1024–koine#1027（48033790050、48033797259、48033806122、48033808650，[`koine/0.3/A00/T02`](2026-12-08-a00-t02-close.md)）；台账两类在测试仓库上（`ledger-ref-unleased`、`ledger-pointer-changed`，[`koine/0.3/A05/T01`](2026-12-07-a05-t01-close.md)）。过渡常量为空，第 5 项的运行中门的诊断为 0。
9. **组织设置：4/4。** 四项的去向见 [`koine/0.3/G01/T00` 关闭记录](2026-12-03-g01-t00-close.md)（DD-178–DD-181 在它的 `resolves`）；2026-12-24T01:30:52Z 回读与它所写相同：`enabled_repositories: all`、`allowed_actions: all`、`sha_pinning_required: true`，runner 组 1 为 selected、0 个仓库，自托管 runner 0 个。用量以本机账号只读一次（OD-D651），2026-12-24T01:27:29Z，2026 年 12 月，上次为 2026-12-04T05:04:23Z；koine 在 2026-12-24T00:51:30Z 由负责人转为公开（OD-D679），之前是私有，照列：

   | 私有仓库 | Linux 分钟 | Linux ARM 分钟 | 存储 GB 小时 |
   | --- | --- | --- | --- |
   | koine | 5,369 | 63,388 | 7.4943 |
   | kamp | 0 | 34 | 0.0017 |
   | krino | 0 | 6 | 0.0017 |
   | kyklo | 0 | 2 | 0.0016 |
   | ktema | 0 | 0 | 0 |

   ADR-0101 决策 8 要的一次按月读数即上表 koine 一行；它批准时 2026-12-01 至 16 日为 18,222 分钟（Linux ARM，含其他工作流）。

10. **计划页、项目表、提案的头与指向页。** 当前阶段计划七份：krepi 0.1、kyto 0.1、koine 0.3 与项目表在 `koine/0.3/C00/T00`、`koine/0.3/C00/T02`、`koine/0.3/C00/T04` 中迁移；krino 0.1、kalyx 0.3、kosmo 0.3、kamp 0.1 在 2026-12-08 规格的门生效之后新建（koine@`a38db30f`、koine@`6d86f459`、koine@`67902830`、koine@`e79c810f`）。比较提案 35 份：32 份在 C00 各任务的开工盘点中逐份列出（`c00-t00-`、`c00-t02-`、`c00-t03-`、`c00-t04-inventory.tsv` 的 `proposal` 行：koine 13、kyto 8、kosmo 1、krepi 10；kalyx 没有），其中差异清单有行的 16 份由各自的批 2 逐行定，另 16 份在盘点时没有差异、迁移中头不改，关闭记录没有逐份列名，读作已迁移；3 份在 2026-12-08 之后新建（koine#1246、koine#1496、koine#1676）。头都照规格通过第 5 项的 extractor 作业。六个项目的状态页都是指向页；kamp 的 `progress/projects/kamp-0.1.md` 手写，没有切换，不算（OD-D673）。
11. **三格的表。** 五个项目都已迁移，落点、状态与前提的改动为 0，候选表没有“待确认”的格：[koine](2026-12-11-c00-t00-close.md)、[kalyx](2026-12-12-c00-t01-close.md)、[kyto](2026-12-13-c00-t02-close.md)、[kosmo](2026-12-14-c00-t03-close.md)、[krepi](2026-12-14-c00-t04-close.md)。
12. **发现在台账中。** 五个项目的导入见 [`koine/0.3/C01/T00` 批 1](2026-12-11-c01-t00-batch1.md)，krino 的 58 条事件见 [`koine/0.3/C01/T05`](2026-12-22-c01-t05-single.md)，各写明条数与 SHA-256；kamp 没有切换、没有导入记录，不算（OD-D673）：过门时它的状态页手写，“发现登记”10 行、“已处置”7 行。八份快照中严重度都在“高、中、低、未分级”之内。
13. **清单逐条有去向。** 差异清单 2,523 行、导入候选 268 行与三份征询附表（86 个“行 × 任务”）逐行核过，没有去向的 0 行（`corpus.tsv` 另有 4 行是基线之后新出的，不进分母；工件 `item13/`，SHA-256 `eaf3b2097796755698343fde05146d9bc0abe479017147fdce5c919021ea5f9a`、`c71a6f9de2a19cd1256ad5439663c40100318e3c27be630ea786d6b3e3e36564`；表中发现的状态由没有参与编写的复核者对 `origin/ledger` 导出至 seq 10572 核过）。`koine/0.3/A02/T01` 重算的清单：(a) 4 行都有编号、关闭时 0；(c) 700 行都有编号或已由该线定；前后对照对不上依据的 0。
14. **以字段或唯一的读法关闭：16/16。** 各记录都勾选了处置表所指的判据：
    - 照规格的字段与表类型读：记录与提案的头 DD-18、DD-166、DD-168，仓库键表 DD-163，项目键表与代码表 DD-149、DD-158，状态行与发现、决定两类表 DD-148、DD-151、DD-159；
    - 只由解析层读：锚点 DD-147，总览的第一个链接 DD-150；
    - 只读台账的等待原因与指定：DD-167（koine#981；已切换的项目自 koine#988 起读导出）；
    - 八处两边读法不同，各归一种：DD-169（(1) 工作树的文件列表以 `koine/0.3/A02/T01` 批 1 的 koine#1550 为准：只读索引；(3) 判据行仍用正则，但两侧已并成规则页的一套；(6) 识别一半的修复前失败在 Python 一侧；它所等的 DD-267 由 koine#1550、koine#1610、koine#1644 办完）；
    - 门核对记录头所声明的条目数与 SHA-256：DD-170（koine#961），是新加的核对，没有修复前失败，凭据是用例 `atlas/tests/gate/record-gate.test.ts` 与探测 koine#1027；
    - 没有字段或读法可写的两条，照处置表所指的判据读：DD-157 改的是 CI（koine#864，样例改动时也跑 `atlas/` 的测试），没有修复前失败的用例，凭据是探测 koine#868（47278580364）；DD-160 给两边共用的样例补上两位数的推进队列位次（koine#953），修复前失败见探测 koine#742。

    其余各有修复前失败的用例，写在各自的批次或关闭记录中。没有参与编写的复核者逐个读了关闭它们的 PR，两遍各自独立，再对照定夺：没有一条由只改某一侧正则、不改字段与读法的 PR 关闭（工件 `koine-03/gate-prep/final/item14/results.json`；`koine/0.3/A02/T01` 关闭所据的 koine#1550、koine#1562 都在读过之列）。
15. **台账与证据闸门。** 照 OD-D656 的读法，生产服务的摘要由项目会话直接读一次，没有经台账代理（代理没有这个功能）：2026-12-24T01:27:25Z 读（镜像 `sha256:5cb8a8d2…`，koine@`05a8872e`），seq 10998，投影摘要 `3060be11…`；以门所在提交的服务进程从 ledger@`360a2f30` 重建到同一 seq，摘要相同，状态逐字节相同（`result.json` 的 SHA-256 `f9f561c5…`；CI 连不到生产服务，在本机运行一次，OD-D648）。五种反例见 [`koine/0.3/A05/T01` 关闭记录](2026-12-07-a05-t01-close.md)的 D5。门所在时刻之前的最近一次定时复核 51464156227（2026-12-23T23:42:34Z 完成）success。RPO：koine 切换以来 4,430 条事件的导出滞后中位 9 秒、p95 约 177 秒、最大 1,169 秒，超过 30 秒的 740 条。重建用时：门上这一次 10,998 条 29.9 秒；500,001 条 1,543.44 秒，上限 1,800 秒（OD-D566，2026-12-17 演练，[`koine/0.3/C01/T00` 批 2](2026-12-17-c01-t00-batch2.md)）。
16. **切换。** 六个项目在[台账生效表](../../../docs/governance/tracking.md#台账生效表)中都是“台账”（切换事件 seq：koine 6574、kosmo 7725、kalyx 7755、kyto 7986、krepi 8371、krino 9987）。影子报告与切换演练在 `progress/data/koine-0.3/`，SHA-256 依次为：koine `4f11cd82…`、`e9197d82…`（`c01-t00-b2-`），kalyx `9e3923e1…`、`dcac24d9…`（`c01-t01-b1-`），kyto `130452fd…`、`113906dc…`（`c01-t02-b1-`），kosmo `556785a3…`、`dce744d6…`（`c01-t03-b1-`），krepi `ae5fce9e…`、`9247bf89…`（`c01-t04-b2-`）；krino 照 OD-D661 从简，影子报告 `920122a8…`、演练清单 `d7863b2d…` 在它的单份记录中。导入记录见第 12 项。回退演练过一次（[`koine/0.3/C01/T00`](2026-12-18-c01-t00-close.md) D5，`ab59c7ee…`）。第 5 项的运行中链接与锚点失效 0。
17. **标签。** 第 1–16 项满足之后，经负责人授权打在门所在提交；说明全文见下，不写“已验证”；不移动、不删除。

十七项都满足：koine 0.3 关闭。

## 标签说明（与 koine 标签相同）

```text
koine 0.3.0

The data layer: in the switched projects, what a machine reads from
new content is a field, a strict table or a ledger event, not a guess
from prose; one parser, one gate.

Specification (docs/governance/metadata.md):
- ADR-0074: 0.3 is the data layer. ADR-0078, 0079: table types, the
  grammar of the three landing cells, structured plan columns.
- ADR-0081, 0083: record fields and evidence keys, single records.

Gate and parse layer (atlas/):
- One parse layer; scripts/ and the second parser are retired
  (ADR-0086). The ruleset asks for one job, check, which needs the
  parallel jobs (ADR-0101).
- New content off the specification fails the gate; the old readings
  are sealed and listed by function.

Ledger (ADR-0076, 0080, 0082, 0098):
- Work state, numbers, findings and decisions are signed events on a
  PostgreSQL service, exported to the branch ledger; claims take
  effect when a merged record proves them; a scheduled review.
- Six projects switched: koine, kosmo, kalyx, kyto, krepi, krino.

Corpus: the current plans, the project table, proposal heads and the
landing cells of five target scopes moved to the specification; status
pages of the switched projects are pointer pages.

Tools: record new and ledger:write, query board, the difference list,
six skills. Dispatched agents: ADR-0084, 0085, 0091.

Organisation settings (ADR-0075): actions pinned to a commit SHA, no
repository in the default runner group.

The stage gate's items were checked against receipts at this commit,
with the reads and runs the gate prescribes; see
progress/history/koine/ for the records.
```

## 负责人的决定

- 标签授权：2026-12-24T02:04:23Z 之前在项目会话中答“打，照这份说明”；提问时列出第 1–16 项的结果、门所在提交与说明全文，并写明第 9 项会公开四个私有仓库的用量。回答文件 `koine-03/owner-answers-koine-20261224T0204Z.json`（SHA-256 `c279819e…`），不登号。
- 三处照读法算满足的，写在标签同一题中，选“打”即同意：DD-157、DD-170 以探测 PR 为凭据，DD-157、DD-160 没有字段或读法可写（第 14 项）；`vitest-checkout` 为 skipped（第 5 项）；16 份盘点时没有差异、关闭记录没有逐份列名的提案读作已迁移（第 10 项）。
- 门的读法与用量账号：OD-D367、OD-D651、OD-D656、OD-D673，都已在台账中。

## 审查

- 底稿的复核 1（未参与编写；五份底稿，没有提交）：changes，中 2、低 7、nit 3，都采纳（R1-8 改写后采纳）；核对 1（未参与编写、复核与改正）：changes，低 3、nit 3，都只改文字，由项目会话照改。报告在工件 `koine-03/gate-prep/final/`：`review1/report.md`（SHA-256 `0ba9c051b1fd264f6d51784098aa491d81ee8f81ed76aba52610e327b61b08dd`）、`verify1/report.md`（`ef24575638db71177d6c96ec2f1087eb22606b46e5d6a3475b2247f11c386e6e`）。
- 本记录填好读数之后、打标签之前：复核 1（未参与编写）changes，中 3、低 6、nit 4；核对 1（未参与编写、复核与改正）changes，中 1、低 2、nit 1，中的一条是标签说明的首句；都采纳，改后的说明就是负责人授权的全文。报告在 `gate-prep/final/record/`：`review1/report.md`（`b6c540f2…`）、`verify1/report.md`（`90f7e2ce…`）。

## 之后

- 0.4 照 [koine 交付计划](../../../plans/koine.md#版本)“滚动实例化”另行实例化，经负责人批准后合并；版本表中 0.3 一行随它改。
- 0.3 中仍 OPEN 的发现在 0.4 实例化时定去处。
- koine 换到 0.4 之后，不再支持以回退命令退回 git（OD-D643）。
