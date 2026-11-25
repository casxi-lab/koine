# krepi 0.1 的数据文件

本目录放 [krepi 0.1 计划](../../../plans/krepi-0.1.md) 中开工记录与计划变更冻结的长清单，现有 `krepi/0.1/V01/T00` 的 [开工记录](../../history/krepi/2026-11-16-v01-t00-start.md) 的五份表（该记录“基线”一条以简称表 R、E、V、M、S 指它们）与 `krepi/0.1/V01/T02` 的 [开工记录](../../history/krepi/2026-11-23-v01-t02-start.md) 的三份表（简称表 B、L、W），以及 `krepi/0.1/V01/T01` [续做前的计划变更](../../history/krepi/2026-11-24-v01-t01-plan-change.md) 冻结的一份表（简称表 A）；各记录的“分母清单”一节写明哪几份是计数型判据的分母。数据文件都是 UTF-8 的 TSV：制表符分列，第 1 行是表头。

| 文件 | 内容 | 列 | 维护 |
| --- | --- | --- | --- |
| [v01-t00-requirements.tsv](v01-t00-requirements.tsv) | 表 R：`krepi/0.1/V01/T00` D1 的冻结需求清单，fdt 10 条、页表逻辑 12 条 | `id`、`component`、`line`、`title`、`entries` | 开工记录冻结，共 22 项（D1 的分母） |
| [v01-t00-entries.tsv](v01-t00-entries.tsv) | 表 E：同一任务 D4 的冻结入口，fdt 11 行、页表逻辑 11 行，另有 1 行按 D4 排除 | `row`、`component`、`line`、`names`、`kind`、`names_count`、`target`、`note` | 开工记录冻结，共 22 项（D4 的分母） |
| [v01-t00-vectors.tsv](v01-t00-vectors.tsv) | 表 V：同一任务 D3 的冻结向量，fdt 90 条、页表逻辑 53 条 | `id`、`component`、`contract`、`legacy`、`test`、`entry`、`replay`、`note` | 开工记录冻结，共 143 项（D3 的分母） |
| [v01-t00-files.tsv](v01-t00-files.tsv) | 表 M：同一任务的文件与规模的规划，41 行 | `id`、`component`、`path`、`side`、`batch`、`estimate`、`cap`、`imports`、`criterion`、`content` | 随开工记录冻结，不是计数型判据的分母；P14 行的 `cap` 由 [计划变更](../../history/krepi/2026-11-19-v01-t00-cap-plan-change.md) 改为 22,000 |
| [v01-t00-sp.tsv](v01-t00-sp.tsv) | 表 S：同一任务的流程读法，16 项 | `id`、`item`、`reading`、`source`、`basis`、`criterion` | 随开工记录冻结，不是计数型判据的分母 |
| [v01-t02-items.tsv](v01-t02-items.tsv) | 表 B：`krepi/0.1/V01/T02` D1 的冻结清单，KD-233 所列核心中按板命名的 16 项，各项的位置、契约行、根、规格定义、调用者与去向 | `id`、`item`、`kind`、`rust`、`contract`、`root`、`spec`、`uses`、`disposition`、`note` | 开工记录冻结，共 16 项（D1 的分母）；`disposition` 按 [ADR-0063](../../../docs/decisions/0063-krepi-board-neutral-core.md) 决策 9 写，新名字暂定 |
| [v01-t02-statements.tsv](v01-t02-statements.tsv) | 表 L：同一任务 D2 要改写的陈述，fdt 35 条、页表逻辑 1 条 | `id`、`statement`、`theorem`、`component`、`reason`、`side`、`disposition`、`after_statement_pr` | 开工记录冻结，共 36 项（D2 的分母） |
| [v01-t02-witnesses.tsv](v01-t02-witnesses.tsv) | 表 W：同一任务 D3 要重写的见证定理，fdt 57 条 | `id`、`theorem`、`entry`、`kind`、`proved_in` | 开工记录冻结，共 57 项（D3 的分母） |
| [v01-t01-mutants.tsv](v01-t01-mutants.tsv) | 表 A：`krepi/0.1/V01/T01` 的登记变异在 krepi@`d8cf185` 上的位置，fdt 29 个（7 个的代码由 `krepi/0.1/F02/T05` 改写，`moved` 为 `yes`）、页表逻辑 29 个；`find` 是在该文件中恰出现一次的锚点，`\n` 表示换行，`fails` 是必须失败的精化定理所属的根 | `target`、`name`、`file`、`line`、`at_852b53a`、`find`、`fails`、`moved`、`note` | 随该计划变更冻结，共 58 项（D3 第 1 点的登记变异）；登记 PR 的 `find` 取含锚点、仍恰出现一次的一段 |
