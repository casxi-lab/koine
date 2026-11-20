# koine 0.1 的数据文件

本目录放 [koine 0.1 计划](../../../plans/koine-0.1.md) 中开工记录冻结的长清单与批次记录的附表。它是数据文件目录，不是历史记录：文件不受 TS-19 的约 8 KB 限制，随所属记录的 PR 合入，不另开 PR；记录链接这里的文件，写条数与整个文件的 SHA-256。目录位置由 `koine/0.1/G01/T00` 的 [开工记录](../../history/koine/2026-11-19-g01-t00-start.md) 写定。

写法同 [kalyx 0.2 的数据文件](../kalyx-0.2/README.md)：UTF-8 的 TSV，制表符分列，第 1 行是表头，没有注释行与空行，空值写 `-`；字段中不含制表符、换行、回车与反斜杠，列表列的各项以 `;` 分隔。位置写作 `路径:行`，相对仓库根，行号在所属开工记录的基线上。

| 文件 | 内容 | 列 | 维护 |
| --- | --- | --- | --- |
| [g01-t00-d1-items.tsv](g01-t00-d1-items.tsv) | `koine/0.1/G01/T00` D1 的读法清单：针对 TS 规则的现行读法，每项一处，及其对应的读法表的格 | `id`、`origin`、`location`、`project`、`cells`、`reading`、`provenance` | 开工记录冻结，共 88 项（D1 的分母），此后只减不增；`origin` 为 `I`（只在盘点第 3 节所引之处）、`I+C`（第 3 节与“条文对应”都有）、`C`（只在“条文对应”）或 `K`（koine 读法表）；`cells` 是读法表的行标签，`reading` 是摘要，不是格的正文 |
| [g01-t00-d1-excluded.tsv](g01-t00-d1-excluded.tsv) | 同一任务 D1 不计入的 11 处：引导句、koine 读法表的导言与复述 | `id`、`location`、`reason` | 随开工记录冻结，不是分母 |
| [g01-t00-d1-outside.tsv](g01-t00-d1-outside.tsv) | 同一任务 D1 来源之外的 11 处：与某格同义或给出生效点，只作格的出处 | `location`、`cells`、`note` | 随开工记录冻结，不是分母；`cells` 写作“项目:行标签” |
| [g01-t00-d3-cells.tsv](g01-t00-d3-cells.tsv) | 同一任务 D3 的格：读法表 23 行 × 5 列，每格开工时的状态、写进它的 D1 项与决定它的负责人回答 | `rule`、`project`、`status`、`items`、`decision` | 开工记录冻结，共 115 项（D3 的分母），此后只减不增；`status` 为 `读法`、`继承`（只经继承句）或 `照原文`；`decision` 为 OD-D09–OD-D12 之一或 `-` |
