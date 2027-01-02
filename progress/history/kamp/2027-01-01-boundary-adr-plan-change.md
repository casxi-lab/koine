---
kind: plan-change
date: 2027-01-01
baseline: [koine@6c991b660, kamp@8ff7f590, kalyx@a8de59602, kosmo@0eabf4647]
reviews: [{round: 1, role: review, commit: koine@0545802b1, verdict: changes, sha256: "137a27f38599c4540bea328a3d4a34894b5aa7c0b439835610290ac8a660fd10"}]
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

- **签过的字不改意思。** ADR 由脚本从稿子逐处替换写成，共 83 条替换：过时的事实（kyklo 已立项、整理稿已交、已批准、已由某任务改好）、来源标签与表头、“本稿”一类的说法、搬到别节的两段、补的几处。替换以外的不同只有三样：引文换基线与其中 8 处行号；页首另写；稿子的“与研究稿不同的地方”一节没有收，留在原处。其余逐字相同。四样都列在 `changes.tsv`，由 `verify_list.py` 套回稿子与 ADR 逐行比过，没有漏列。
- **补的几处，稿子里没有**：关系表的五行（ADR-0116 决策 17 的停止后留图与方向键例外、默认-1，ADR-0126 决策 13 与 16，内容都在 15 条与稿子里）；krepi 2026-12-24 对 kamp 所问几件的答复；OD-W26 没有取的两项；ADR-0116 决策 19（触摸）的复核，会话推荐不改（WD-06），负责人还没有答，0.2 实例化时问他；15 条里他批准时看的短写没有写到的五处细目，逐处写明。
- **引文换了基线**：36 处带引文的行号逐条在新基线里找到原句，8 处行号变了；kalyx 数值契约的一段从 389–400 行移到 431–442 行。
- **几何一侧** 链 kyklo 的整理稿 koine@bc88f1eb4；七句在整理稿、分界稿与 ADR 里逐字相同。整理稿里标“kyklo 的主张”的细目不是 ADR 的决定；kalyx 对条目三至六只答了做不做得到、多少代价与哪里要改，收不收是负责人答的（OD-W11）。

## 变更

| 位置 | 原文 | 改为 | 批准 |
| --- | --- | --- | --- |
| [接口清单](../../../docs/architecture/interfaces.md) IF-25 一行 | 绘图一份的规定者等分界 ADR；几何一份“正式的分界 ADR 还没有合入” | 绘图一份分两层，含义由 kalyx、批由 kamp 规定，kosmo 会签两处；几何一份去掉等待的话，补上字段的最晚时点 | OD-W26（ADR 决策 7、10） |
| 同页的待决表 | 视图数据契约与小组件脚本接口 | 只剩小组件脚本接口（IF-26） | 随上 |
| [仓库地图](../../../docs/governance/repositories.md) kamp 一格 | 光栅化整个列给 kamp；三件“待 kosmo 会签”，其余“由分界 ADR 定” | 照 ADR 决策 3：二维命令的光栅化与坐标平面归 kosmo，三维曲面与热力图的光栅化归 kamp | 随上 |
| [ADR-0033](../../../docs/decisions/0033-kosmo-long-term-plan.md) 页首 | — | B67、B68 改变读法的注记；B38、B69 照旧 | OD-W26 第 10 条 |
| [ADR-0116](../../../docs/decisions/0116-kamp-project.md) 页首 | — | 默认-4、决策 17 改变读法；决策 17 的两处补充；决策 19 已复核，推荐不改，0.2 实例化时问负责人 | OD-W26 第 1 至 6 条 |
| [交付计划](../../../plans/kamp.md) 的用语、范围与跨项目关系 | “kamp 的主张，待分界 ADR 定”等 | 指向 ADR-0129 | 随上 |
| 同页“合并”一条 | 计划变更、ADR 与改别的项目页面仍经负责人 | 审查与 CI 都过由会话合并，他没有定过的内容先问；转公开、标签照旧先问 | OD-D698 |
| 同页“活动位与会话”一条 | 账号照用量选，项目会话所在的账号平时不放 | 照跟踪约定，只比用量与时间；项目会话所在的账号只给审查、不给任务 | OD-D737 |
| [目标全集](../../../plans/kamp-target-scope.md) | “等负责人批准”“候选”“kamp 的主张”等 42 处 | 指向 ADR-0129；归属表与 kosmo 六个代码的表照它改 12 行，其中 M12、A12、L09 标明还没有定；Q-C15 的最晚时候照 ADR 补上；kalyx-4、kosmo-1 写已了结 | 随上 |
| [共用约定](../../../docs/research/kamp-target-foundations.md) 一格、[Z 域](../../../docs/research/kamp-target/z-engineering.md) 页首、分界稿页首 | — | 指向 ADR-0129；分界稿标已决定，原文与锚点不动 | 随上 |

“合并”与“活动位与会话”两条与分界无关，是先前的决定留到下次改这一页时带上的。

## 旧新对照

无：不改编号，不拆分、不取消任务。

## 核对

- 35 行、六道共同题、八行“暂按什么做”与七句由 `check_adr.py` 核对，全部通过；交给旧的核对脚本之前，先把表头、决策 11 的标签与“还没有会签”一句换回稿子的写法，那一句说的是几何区域数据的草案，不在这次会签之内。引文由 `make_adr.py` 逐条找原句，找不到或不止一处就停。
- 脚本与清单在 `artifacts/kamp/0.1-line/wd-63/work/`：`make_adr.py` `31bca85c787994d8c42f755c3d95a61628a74cd1288e18c8419b5db3e57be415`；`edits.py` `70afcc83209549991f336a470cd76801b6962d9e99189cfdf40b9f15c53e8151`；`check_adr.py` `94ffa1c6b0474f39df6aa76fe1c20b6e15035672f7457de70edec134dea7036c`；`edit_pages.py` `f65873911c57240772eb5791c08be0c6ef302c3881e60319296268f3902961e8`；`verify_list.py` `a6e8c5c3c8bbaf70900a88d25da4222364cecf0656a685431690098c55116cff`；`changes.tsv`（与稿子不同的全部地方）`d8e95de9dab16b6da32e0e8528a99eabd5c9ea48e518078b60876d110e498879`。
- 各项目自己的页不动，由主人照 ADR 的“合入以后各方要改的”改。
- 审查：级 0，1 轮 1 个视角，对准 `0545802b1`，结论改后通过：没有高级意见，中 4 条、低 9 条，另 1 条可改可不改，都采纳。中级四条是：没有答的 KX-25 与 Q-C2 一半标成了已定；几处写“负责人看过”而题面里没有；页首新写的“要改归属照退法办”没有人签过；清单没有列全不同之处。报告 `artifacts/kamp/0.1-line/wd-63/review/r1-report.md`，SHA-256 `137a27f38599c4540bea328a3d4a34894b5aa7c0b439835610290ac8a660fd10`。kalyx、kosmo、kyklo 也各自比过同一提交，没有异议；kalyx 与 kosmo 请补的“照字面签过的，改之前要再问它们”已补回页首与复核条件。
- 抽取器与其余检查以本 PR 的 CI 为准。
