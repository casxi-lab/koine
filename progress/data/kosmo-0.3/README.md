# kosmo 0.3 的数据文件

本目录放 [kosmo 0.3 计划](../../../plans/kosmo-0.3.md) 中在 koine 维护的数据文件：0.3 [实例化记录](../../history/kosmo/2026-12-22-0.3-instantiation.md) 的附表，以及以后各开工记录冻结的长清单与批次记录的附表，由各自的任务加入并在下表登记。

- **性质**：它是数据文件目录，不是历史记录。文件不受记录体量的限制（TS-19，[ADR-0073](../../../docs/decisions/0073-koine-record-size.md)），随所属记录的 PR 合入，按 TS-03 不计入任务预算。kosmo 以 atlas 台账为准（[台账生效表](../../../docs/governance/tracking.md#台账生效表)）：发现与决定的现状看台账，这里的表只留实例化时的去向与依据。
- **引用**：记录链接这里的文件，写条数与整个文件的 SHA-256；开工记录与批次记录以“文件 @ 提交，共 N 项”链接它们。
- **写法**：照 [文档元数据](../../../docs/governance/metadata.md#数据文件) 的数据文件方言。位置写作 `路径:行`，相对仓库根，行号在加入该表的提交上；钉住提交的位置写作 `仓库@提交:路径:行`。

| 文件 | 内容 | 列 | 维护 |
| --- | --- | --- | --- |
| [instantiation-derived.tsv](instantiation-derived.tsv) | 0.3 [实例化记录](../../history/kosmo/2026-12-22-0.3-instantiation.md) 的附表：随 0.3 的 30 个新任务行与负责人的决定改动或核对的派生处，按 [跟踪约定](../../../docs/governance/tracking.md#编号与变更) 的八类逐处列出 | `location`、`category`、`before`、`after`、`basis` | 随该记录合入，不再改，共 137 行，其中 12 行只核对、不改；同一页里几处同改的合成一行，`location` 写主要的一处，其余行号写在 `after` 末尾的“同改的行”；`category` 是八类之一，或 `变更`（变更本身：规则、判据与随决定的改写）；`before` 与 `after` 是摘要，不是正文，新加的行与新页 `before` 为 `-`，不改的行 `after` 以“不改”开头；`basis` 是 `规则推出`、负责人的决定、ADR，或 koine 0.3 项目会话答复的项 |
| [code-tasks.tsv](code-tasks.tsv) | 同一记录的附表：目标全集 0.3 一节原有的 33 个代码各由哪些 0.3 的任务承接；目标全集的落点格不写任务编号，对应只在这里 | `code`、`part`、`task`、`tasks`（列表）、`note` | 随该记录合入，不再改，共 36 行：30 个代码有任务，各一行；另 6 行没有任务，是移出或 0.3 不做的（E10、I04、I07 三个代码，G04、N04、Y12 各一部分），`note` 写去处与决定；`part` 是目标全集 0.3 一节所写的部分；`task` 是主落点，取做出主体的任务；`tasks` 是只承担一部分的次落点，没有为 `-`；`note` 写各自承担的部分 |
| [prior-findings.tsv](prior-findings.tsv) | 同一记录的附表：0.1、0.2 留下、实例化时还没有处置的 21 条发现（15 条 DEFERRED、6 条 OPEN）在 0.3 的去向 | `id`、`ledger_seq`、`status_before`、`status_after`、`content`、`tasks`（列表）、`disposition`、`trigger`、`before_merge`、`after_merge`、`basis` | 随该记录合入，不再改，共 21 行：由 0.3 承接 7 行，由该记录关闭 2 行，继续延后 12 行；`ledger_seq` 是核对现状时该条在台账中的最后一个事件，读自 `ledger` 分支 2026-12-23T03:02Z 的导出；`status_after` 是合并后的事件写完之后的状态；`tasks` 只列承接任务，只核对它的任务写在 `disposition`；`trigger` 是继续延后的解除条件；`before_merge` 与 `after_merge` 是合并前后各写什么，没有为 `-` |
| [f00-t02-readings.tsv](f00-t02-readings.tsv) | `kosmo/0.3/F00/T02` [开工记录](../../history/kosmo/2026-12-22-f00-t02-start.md) 的附表：D1–D6 各条怎样读、怎样数，以及开工时的现有数 | `reading_id`、`criterion`、`item`、`reading` | 随该记录冻结，不再改，共 21 行 |
| [f00-t02-d5-probes.tsv](f00-t02-d5-probes.tsv) | 同一记录的附表：D5 的分母，五个 crate 要加的调用探针 | `crate`、`probe`、`entry`、`locations`（列表）、`why` | 随该记录冻结，不再改，共 27 行，合 33 处源码位置；行号在 `kosmo@611f5992` 上；`entry` 是入口的函数，几个变体共用一个探针名时并列 |
| [f00-t02-d6-sites.tsv](f00-t02-d6-sites.tsv) | 同一记录的附表：D6 要清掉的编号与要改的过时文档 | `location`、`group`、`kind`、`now`、`target` | 随该记录冻结，不再改，共 61 行：`group` 为 `编号` 的 40 行是 D6 的分母，`kind` 写编号的种类，`target` 是建议改写的英文；为 `文档` 的 21 行，`kind` 为 `判据` 的 11 行由任务行点名，为 `同页` 的 10 行在同两页里一起改；`location` 写起始行，行段写在 `now` |
