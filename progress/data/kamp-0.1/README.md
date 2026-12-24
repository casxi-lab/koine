# kamp 0.1 的数据文件

本目录放 [kamp 0.1 计划](../../../plans/kamp-0.1.md) 中各任务冻结的长清单与批次记录的附表，由各自的任务加入并在下表登记。

- **性质**：它是数据文件目录，不是历史记录。文件不受记录体量的限制（TS-19，[ADR-0073](../../../docs/decisions/0073-koine-record-size.md)），随所属记录的 PR 合入，按 TS-03 不计入任务预算。
- **引用**：记录链接这里的文件，写条数与整个文件的 SHA-256。
- **写法**：照 [文档元数据](../../../docs/governance/metadata.md#数据文件) 的数据文件方言。

| 文件 | 内容 | 列 | 维护 |
| --- | --- | --- | --- |
| [e00-t01-commits.tsv](e00-t01-commits.tsv) | `kamp/0.1/E00/T01` 暴露复核冻结的提交清单：2026-12-24T10:29:47Z 从 kamp 的任一引用（含 `refs/pull/*`）可达的全部提交 | `no`、`commit`、`kind`、`refs`（列表）、`hits`（列表） | 随该任务的关闭记录冻结，不再改，共 58 行；从旧到新；`kind` 为 `own`（我们写的）或 `trial_merge`（GitHub 自动试合并的）；`refs` 是直接指向它的引用；`hits` 只列问过负责人的两类：`kyklo_path`、`personal_mail` |
| [e00-t01-classes.tsv](e00-t01-classes.tsv) | 同一次复核逐个提交查的类别：查什么、用什么模式、命中多少、怎样处置 | `class_id`、`what`、`pattern`、`controls`、`commits`、`sites`、`verdict` | 随该记录冻结，共 13 行；`controls` 是阳性对照的条数；`commits` 是有命中的提交数，`sites` 是去重后的“位置加文字”数；模式中的专名只写有这一项；这些模式只写在本仓库，不写进 kamp |
| [e00-t01-surfaces.tsv](e00-t01-surfaces.tsv) | 同一次复核另查的、提交以外转公开时会一起露出来的内容，不计入提交数 | `surface`、`what`、`size`、`verdict` | 随该记录冻结，共 12 行；`size` 是个数，没有查的写“没有查”；PR 与运行读于 2026-12-24T10:29:58Z 起，引用到不了的对象枚举到 11:05Z |
