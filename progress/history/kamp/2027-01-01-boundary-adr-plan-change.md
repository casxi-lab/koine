---
kind: plan-change
date: 2027-01-01
baseline: [koine@6c991b660, kamp@8ff7f590, kalyx@a8de59602, kosmo@0eabf4647]
answers: [kamp-20270102T0336Z]
adrs: [ADR-0129]
resolves: [WD-63]
---

# 计划变更记录：分界稿转成 ADR-0129

- 日期/时区：2027-01-01（America/Los_Angeles；时刻都是 UTC）；基线 koine@6c991b660，kamp@8ff7f590，kalyx@a8de59602，kosmo@0eabf4647。
- 性质：负责人批准的计划变更，项目会话做，单独一个 koine PR，按 TS-03 不计入任何任务预算。0.1 已关闭；任务行、判据、分母与阶段门都不变，也不开新任务。
- 依据：**OD-W26**。2027-01-02T03:36:31Z 在对话里答“同意”，问的是 15 条“送批时写明”都照写、把分界稿转成正式决定、审查与检查都过就合并。`artifacts/kamp/owner-answers/owner-answers-kamp-20270102T0336Z.json`，SHA-256 `45aa92933e78e22474383db1ebb765686f237624cc19afb4904047071ccfa2df`；题稿 `artifacts/kamp/0.1-line/questions/q-06-boundary-adr.md`，SHA-256 `232441ca2912fcd9fc9211bcb934edffdb290cced41453810b8f069b63571dbb`。

## 做了什么

[分界稿](../../../docs/proposals/kamp-boundary.md) 转成 [ADR-0129](../../../docs/decisions/0129-kamp-boundary.md)，整份，没有拆。了结 WD-63：ADR 合入，开 PR 时与进合并队列之前各告知 kalyx、kosmo、kyklo 一次。WD-38 的 48 行（kamp 仓库里等它合入才改的）自此可以动手，落在 0.3 的 Z02，要提前做由负责人准。

- **签过的字不改意思。** ADR 由脚本从稿子逐处替换写成，共 81 条替换：过时的事实（kyklo 已立项、整理稿已交、已批准、已由某任务改好）、来源标签与表头、“本稿”一类的说法、搬到别节的两段、补的几处。没有替换到的逐字相同。
- **补的几处，稿子里没有**：ADR-0116 决策 17 的两行关系（停止后留图、方向键的例外，都在 15 条里）；krepi 2026-12-24 对 kamp 所问几件的答复；OD-W26 没有取的两项；ADR-0116 决策 19（触摸）的复核结论，不改，照 WD-06 的推荐，0.2 实例化时再问负责人一次。
- **引文换了基线**：36 处带引文的行号逐条在新基线里找到原句，8 处行号变了；kalyx 数值契约的一段从 389–400 行移到 431–442 行。
- **几何一侧** 链 kyklo 的整理稿 koine@bc88f1eb4；七句在整理稿、分界稿与 ADR 里逐字相同。整理稿里标“kyklo 的主张”的细目不是 ADR 的决定；kalyx 对条目三至六只答了做不做得到、多少代价与哪里要改，收不收是负责人答的（OD-W11）。

## 变更

| 位置 | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| [接口清单](../../../docs/architecture/interfaces.md) IF-25 一行 | 绘图一份的规定者等分界 ADR；几何一份“正式的分界 ADR 还没有合入” | 绘图一份分两层，含义由 kalyx、批由 kamp 规定，kosmo 会签两处；几何一份去掉等待的话，补上字段的最晚时点 | OD-W26（ADR 决策 7、10） |
| 同页的待决表 | 视图数据契约与小组件脚本接口 | 只剩小组件脚本接口（IF-26） | 随上 |
| [仓库地图](../../../docs/governance/repositories.md) kamp 一格 | 光栅化整个列给 kamp；三件“待 kosmo 会签”，其余“由分界 ADR 定” | 照 ADR 决策 3：二维命令的光栅化与坐标平面归 kosmo，三维曲面与热力图的光栅化归 kamp | 随上 |
| [ADR-0033](../../../docs/decisions/0033-kosmo-long-term-plan.md) 页首 | — | B67、B68 改变读法的注记；B38、B69 照旧 | OD-W26 第 10 条 |
| [ADR-0116](../../../docs/decisions/0116-kamp-project.md) 页首 | — | 默认-4、决策 17 改变读法；决策 17 的两处补充；决策 19 已复核、不改 | OD-W26 第 1 至 6 条 |
| [交付计划](../../../plans/kamp.md) 的用语、范围与跨项目关系 | “kamp 的主张，待分界 ADR 定”等 | 指向 ADR-0129 | 随上 |
| 同页“合并”一条 | 计划变更、ADR 与改别的项目页面仍经负责人 | 审查与 CI 都过由会话合并，他没有定过的内容先问；转公开、标签照旧先问 | OD-D698 |
| 同页“活动位与会话”一条 | 账号照用量选，项目会话所在的账号平时不放 | 照跟踪约定，只比用量与时间；项目会话所在的账号只给审查、不给任务 | OD-D737 |
| [目标全集](../../../plans/kamp-target-scope.md) | “等负责人批准”“候选”“kamp 的主张”等 37 处 | 指向 ADR-0129；归属表与 kosmo 六个代码的表照它改 7 行；kalyx-4、kosmo-1 写已了结 | 随上 |
| [共用约定](../../../docs/research/kamp-target-foundations.md) 一格、[Z 域](../../../docs/research/kamp-target/z-engineering.md) 页首、分界稿页首 | — | 指向 ADR-0129；分界稿标已决定，原文与锚点不动 | 随上 |

“合并”与“活动位与会话”两条与分界无关，是先前的决定留到下次改这一页时带上的。

## 旧新对照

无：不改编号，不拆分、不取消任务。

## 核对

- 35 行、六道共同题、八行“暂按什么做”与七句由 `check_adr.py` 核对，全部通过。引文由 `make_adr.py` 逐条找原句，找不到或不止一处就停。
- 脚本与全部替换的清单在 `artifacts/kamp/0.1-line/wd-63/work/`：`make_adr.py` `4b1553690f5cb066a4c0e5bb839d52ba829f2db6d6a37a2882e8081ac242a0f2`；`edits.py` `27a6e1a71bc0ab5bba060dfe39a93e22c05afd7caab2db757c09f4ad9fe0bdd1`；`check_adr.py` `94ffa1c6b0474f39df6aa76fe1c20b6e15035672f7457de70edec134dea7036c`；`edit_pages.py` `1fc716f3252f6032522f7c28a165cf161492dc766dc8d00fd6934f34609f7265`；`changes.tsv`（与稿子不同的全部地方）`d85fdc291ed588dbd99252b1eba1cdc1d6c579926c00a8b9b992a51b2e53ce3e`。
- 各项目自己的页不动，由主人照 ADR 的“合入以后各方要改的”改。
- 审查：级 0，1 轮 1 个视角，待审。
- 抽取器与其余检查以本 PR 的 CI 为准。
