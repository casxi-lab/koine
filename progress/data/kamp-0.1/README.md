# kamp 0.1 的数据文件

本目录放 [kamp 0.1 计划](../../../plans/kamp-0.1.md) 中在 koine 维护的数据文件：批次记录的附表与开工记录冻结的长清单，由各自的任务加入并在下表登记。

- **性质**：它是数据文件目录，不是历史记录。文件不受记录体量的限制（TS-19，[ADR-0073](../../../docs/decisions/0073-koine-record-size.md)），随所属记录的 PR 合入，按 TS-03 不计入任务预算。
- **引用**：记录链接这里的文件，写条数与整个文件的 SHA-256。
- **写法**：照 [文档元数据](../../../docs/governance/metadata.md#数据文件) 的数据文件方言。位置写作 `仓库@提交:路径:行`；项目组工件目录中的文件写作 `artifacts/…` 加行号，它不在任何仓库中。

| 文件 | 内容 | 列 | 维护 |
| --- | --- | --- | --- |
| [c00-t01-sources.tsv](c00-t01-sources.tsv) | `kamp/0.1/C00/T01` 开工记录冻结的来源表：分界稿的三份会签答复与 7 份后到的答复 | `file`、`party`、`kind`、`sha256`、`items`、`extra`、`extra_lines`（列表） | 随开工记录合入，不再改，共 10 行；`kind` 取“会签”或“后到”；`items` 是答复自己编了行的分项数；`extra` 是分项之外明写要改稿、要写进正式 ADR 或要转告别人的条数，一行算一条，`extra_lines` 是它们在答复里的行号；后到的答复不计数，这三格为 `-` |
| [c02-t01-items.tsv](c02-t01-items.tsv) | `kamp/0.1/C02/T01` 批 1 的条目表：给 kosmo、kyto 与 kalyx 的 22 条请求，每条八格 | `item`、`what`、`use`、`minimum`、`fallback`、`deadline`、`registered`、`state` | 随批 1 的记录合入，共 22 行；`item` 是 [目标全集](../../../plans/kamp-target-scope.md#跨项目条目) 的号；写在需求页上的，各格是页上的摘要，以页为准，`kosmo-2 之二`、`kosmo-3 之一`、`kosmo-3 之二` 三行只写在信里；`registered` 以“等待”开头的，对方还没有逐条答复，后面写它此前答过什么、登在哪里；`state` 取 [域内共同约定](../../../docs/research/kamp-target/z-engineering.md#域内共同约定) 的六种之一。kosmo 的 19 行（`kosmo-14` 以外）随关闭记录照它 2026-12-24 的逐条答复改过这两格：“收”是它记成发现、到写明的时点办，不表示哪一版一定有。以后对方登记或答复，由项目会话改 `registered` 与 `state` 两格 |
| [c02-t01-delivery.tsv](c02-t01-delivery.tsv) | 同一记录的送达清单：22 条各在哪一页哪一节、哪封信里送到 | `item`、`receiver`、`page`、`sections`（列表）、`page_sha256`、`letter`、`letter_sha256`、`sent` | 随批 1 的记录合入，不再改，共 22 行；`page` 写固定提交，只写在信里的为 `-`；`letter` 是项目组工件目录中的原文；`sent` 是发出的 UTC 时刻；`kosmo-14` 一行引 `kamp/0.1/E00/T00` 已有的送达，`sections` 为 `-`，指整页 |
| [c02-t01-differences.tsv](c02-t01-differences.tsv) | 同一记录的对照表：需求页与目标全集、研究稿不同的地方 | `kind`、`item`、`place`、`was`、`now`、`why` | 随批 1 的记录合入，不再改，共 22 行；`kind` 取“窄”（比目标全集窄，10 行）或“改”（改了写法，12 行）；`place` 是原来那一处 |
| [c02-t01-action-codes.tsv](c02-t01-action-codes.tsv) | `kamp/0.1/C02/T01` 关闭记录的附表：kamp 动作表的每个动作归目标全集的哪些代码、哪些版本 | `action`、`research_name`、`codes`（列表）、`versions`（列表）、`source`、`hides`、`note` | 随关闭记录合入，共 183 行，次序与 `kamp@3f34cbdf:docs/requirements/actions.tsv` 相同；`research_name` 是研究页里的名字，一行管几个方向的拆成几行；`versions` 带“台”的指主机绘图台，带“浮动”的指那一版可以不做；`source` 省去了前缀 `koine@4fca263b:docs/research/kamp-target/`；`note` 写与研究页不同的地方与本表补的，里面的行号也照同一个提交；`hides` 是同一个键在 kosmo 框架里原来的意思，被图遮住。动作表改了，由改它的任务更新 |
| [e00-t01-commits.tsv](e00-t01-commits.tsv) | `kamp/0.1/E00/T01` 暴露复核冻结的提交清单：2026-12-24T10:29:47Z 从 kamp 的任一引用（含 `refs/pull/*`）可达的全部提交 | `no`、`commit`、`kind`、`refs`（列表）、`hits`（列表） | 随该任务的 [关闭记录](../../history/kamp/2026-12-24-e00-t01-close.md) 冻结，不再改，共 58 行；父提交排在子提交之前；`kind` 为 `own`（我们写的）或 `trial_merge`（GitHub 自动试合并的）；`refs` 是直接指向它的引用；`hits` 只列问过负责人的两类：`kyklo_path`、`personal_mail` |
| [e00-t01-classes.tsv](e00-t01-classes.tsv) | 同一次复核逐个提交查的类别：查什么、用什么模式、命中多少、怎样处置 | `class_id`、`what`、`pattern`、`controls`、`commits`、`sites`、`verdict` | 随该记录冻结，共 13 行；`controls` 是阳性对照的条数；`commits` 是有命中的提交数，`sites` 是去重后的“位置加文字”数；模式中的专名只写有这一项；这些模式只写在本仓库，不写进 kamp |
| [e00-t01-surfaces.tsv](e00-t01-surfaces.tsv) | 同一次复核另查的、提交清单以外转公开时会一起露出来的内容，不计入提交数（试合并的提交有 2 个已在清单里） | `surface`、`what`、`size`、`verdict` | 随该记录冻结，共 14 行；`size` 是个数，没有查的写“没有查”；PR 与运行读于 2026-12-24T10:29:58Z 起，自动提交数到 10:34Z |
| [e00-t02-components.tsv](e00-t02-components.tsv) | `kamp/0.1/E00/T02` 开工记录冻结的组件名单（D6）：0.1 要登记测法与等级的组件 | `component`、`level`、`way`、`home`、`state` | 随开工记录合入，不再改，共 15 行；等级照 [验证分级](../../../plans/kamp.md#验证分级)；还没有写的标 planned，`home` 是将来放的地方；以后以 kamp 的 `docs/testing.md` 为准 |
| [e00-t02-questions.tsv](e00-t02-questions.tsv) | 同一记录附的口径：随采样用例集的提案请 kalyx 答的事 | `item`、`kind`、`cases`、`question`、`written_now` | 随开工记录合入，不再改，共 13 行；`kind` 取“问”或“请确认”，后者是会签时已经答过、或照它的写法写了的；`cases` 是 [Z10](../../../docs/research/kamp-target/z-engineering.md#z10-算例库与负例) 首批算例的号；`written_now` 是答复之前算例里怎样写 |
