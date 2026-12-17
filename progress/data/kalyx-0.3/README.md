# kalyx 0.3 的数据文件

本目录放 [kalyx 0.3 计划](../../../plans/kalyx-0.3.md) 中在 koine 维护的数据文件：0.3 [实例化记录](../../history/kalyx/2026-12-14-0.3-instantiation.md) 的附表，以及以后各开工记录冻结的长清单与批次记录的附表（如切片的标注表、差异清单、试提取的结论表与 A3 目标的 OPEN 对照表），由各自的任务加入并在下表登记。

- **性质**：它是数据文件目录，不是历史记录。文件不受记录体量的限制（TS-19，[ADR-0073](../../../docs/decisions/0073-koine-record-size.md)），随所属记录的 PR 合入，按 TS-03 不计入任务预算。kalyx 在 [台账生效表](../../../docs/governance/tracking.md#台账生效表) 上是影子，这里的表只在 git 中，不导入台账。
- **引用**：记录链接这里的文件，写条数与整个文件的 SHA-256；开工记录与批次记录以“文件 @ 提交，共 N 项”链接它们。
- **写法**：照 [文档元数据](../../../docs/governance/metadata.md#数据文件) 的数据文件方言。位置写作 `路径:行`，相对仓库根，行号在加入该表的提交上；钉住提交的位置写作 `仓库@提交:路径:行`。
- **实例化附表的出处**：义务 L001–L313、题 Q01–Q12 与默认项 D01–D32 指项目组工件目录 `kalyx/0.3-instantiation/research/` 中的 `obligations.tsv` 与 `questions.md`（后者的 SHA-256 与回答文件见 [ADR-0096](../../../docs/decisions/0096-kalyx-0.3-instantiation.md) 的“依据”），不入库。从中照录的文字里，缩写 TS、KP、KR、A28、K02、K02S 分别指 `koine@581802b0` 上的 `plans/kalyx-target-scope.md`、`plans/kalyx.md`、`plans/krepi.md`、ADR-0028、`plans/kalyx-0.2.md` 与 `progress/projects/kalyx-0.2.md`，冒号后是该提交上的行号。落点照定稿的设计骨架，逐处以各页为准。

| 文件 | 内容 | 列 | 维护 |
| --- | --- | --- | --- |
| [obligations.tsv](obligations.tsv) | 实例化记录的附表：研究列出的义务 L001–L313 各落在哪里（0.3 的任务行、别处页面或 ADR-0096） | `obligation`、`category`、`code`、`landing`、`tasks`（列表）、`elsewhere`、`adr`、`text` | 随该记录合入，不再改，共 313 行；`landing` 是 `任务行`、`别处页面`、`任务行与别处页面`、`ADR-0096` 或 `作废`（L223 并入 L300）；`elsewhere` 写别处页面的落点，`adr` 写 ADR-0096 中的位置；`category`、`code` 与 `text` 照录研究的总表 |
| [a3-targets.tsv](a3-targets.tsv) | 同一记录的附表：0.3 的 16 个 A3 目标名（承接 0.2 的与新登记的，按变异数拆分之后）的处置、规格行、陈述与证明的承接行与风险 | `target`、`component`、`source`、`disposition`、`reason`、`spec_task`、`statement_task`、`proof_task`、`risks` | 随该记录合入，不再改，共 16 行；三列 `*_task` 是文字，含“已有”“目标全集 0.4”一类的说明；实际的 VERIFIED 与 OPEN 以 `kalyx/0.3/V06/T00` 的汇总为准 |
| [defaults.tsv](defaults.tsv) | 同一记录的附表：默认项 D01–D32 的默认、依据、否决时要改的地方、所关的义务、归属与落点 | `item`、`topic`、`default`、`basis`、`if_rejected`、`obligations`（列表）、`class`、`answer`、`landing` | 随该记录合入，不再改，共 32 行；前五列照录研究；`class` 照 ADR-0096 决策 21 分三类，`answer` 是改动它的负责人决定 |
| [v02-findings.tsv](v02-findings.tsv) | 同一记录的附表：0.2 状态页上 23 条 DEFERRED 与相关的两条 ABSORBED 发现在 0.3 实例化中的处置 | `id`、`location`、`status_before`、`status_after`、`tasks`（列表）、`basis`、`disposition` | 随该记录合入，不再改，共 25 行；`location` 是改动之后该行在 0.2 状态页上的位置；`tasks` 是 0.3 中承接或要核对它的任务 |
| [v02-pointers.tsv](v02-pointers.tsv) | 同一记录的附表：0.2 阶段计划中指向“目标全集 0.3”的 33 行各由 0.3 的哪些任务承接，或改了落点（L292） | `location`、`place`、`item`、`obligations`（列表）、`verdict`、`tasks`（列表）、`disposition` | 随该记录合入，不再改，共 33 行；`place` 中的任务编号省去 `kalyx/0.2/`；`item` 照录研究的原话节选；`verdict` 是 `有`、`偏` 或 `缺 1` |
| [instantiation-derived.tsv](instantiation-derived.tsv) | 同一记录的附表：随 0.3 的 62 个新任务行与负责人的决定改动或核对的派生处，按 [跟踪约定](../../../docs/governance/tracking.md#编号与变更) 的八类逐处列出 | `location`、`category`、`before`、`after`、`basis` | 随该记录合入，不再改；`category` 是八类之一，或 `变更`（变更本身：规则、判据、发现的改归与随决定的改写）；`before` 与 `after` 是摘要，新加的行 `before` 为 `-`，只核对、不改的行 `after` 以“不改”开头；`basis` 是 `规则推出`、负责人的决定、ADR-0096 的决策或默认项，或别的会话的答复 |
| [f00-t02-decision-points.tsv](f00-t02-decision-points.tsv) | `kalyx/0.3/F00/T02` [开工记录](../../history/kalyx/2026-12-17-f00-t02-start.md) 冻结的 12 项决定点清单（覆盖值模型、限额原则、X7 编码与摘要包选型、值种类总表与 CD-52） | `point`、`topic`、`criteria`（列表）、`scope`、`candidates`、`tasks`（列表） | 随开工记录合入，冻结 12 行，不增删；`criteria` 为本任务判据键（D1–D5），`tasks` 为 0.3 下游承接任务 |
