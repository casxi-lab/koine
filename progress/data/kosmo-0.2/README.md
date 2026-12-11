# kosmo 0.2 的数据文件

本目录放 [kosmo 0.2 计划](../../../plans/kosmo-0.2.md) 中在 koine 维护的数据文件：实例化记录的附表，以及以后各开工记录冻结的长清单与批次记录的附表。

- **性质**：它是数据文件目录，不是历史记录。文件不受记录体量的限制（TS-19，[ADR-0073](../../../docs/decisions/0073-koine-record-size.md)），随所属记录的 PR 合入，按 TS-03 不计入任务预算。
- **引用**：记录链接这里的文件，写条数与整个文件的 SHA-256；开工记录与批次记录以“文件 @ 提交，共 N 项”链接它们。
- **写法**：照 [文档元数据](../../../docs/governance/metadata.md#数据文件) 的数据文件方言：UTF-8 的 TSV，制表符分列，第 1 行是表头，没有注释行与空行，空值写 `-`，列表列的各项以 `;` 分隔。位置写作 `路径:行`，相对仓库根，行号在加入该表的提交上；钉住提交的位置写作 `仓库@提交:路径:行`。

| 文件 | 内容 | 列 | 维护 |
| --- | --- | --- | --- |
| [instantiation-derived.tsv](instantiation-derived.tsv) | 0.2 [实例化记录](../../history/kosmo/2026-12-09-0.2-instantiation.md) 的附表：随 0.2 的 22 个新任务行改动或核对的派生处，按 [跟踪约定](../../../docs/governance/tracking.md#编号与变更) 的八类逐处列出，另有改归 0.1 发现与移出待决定事项的几处 | `location`、`category`、`before`、`after`、`basis` | 随该记录合入，不再改；`location` 的行号在加入本表的提交上；`category` 是八类之一，或 `变更`（变更本身，如发现的改归）；`before` 与 `after` 是摘要，不是正文，新文件的行 `before` 为 `-`，只核对、不改的行 `after` 以“不改”开头；`basis` 是 `规则推出`、koine 0.3 项目会话答复的项，或负责人的决定（`OD-U116`） |
| [code-tasks.tsv](code-tasks.tsv) | 同一记录的附表：目标全集 0.2 一节的 36 个代码或部分各由哪些 0.2 的任务承接；目标全集的落点格不写实例化编号，对应只在这里 | `code`、`part`、`task`、`tasks`（列表）、`note` | 随该记录合入，不再改，共 36 行；`part` 是目标全集 0.2 一节所写的部分；`task` 是主落点；`tasks` 是只承担一部分的次落点，没有为 `-`；`note` 写主落点、次落点各自承担的部分与判据，I08、I12 写触发时怎样建行 |
| [f00-t02-d1-versions.tsv](f00-t02-d1-versions.tsv) | `kosmo/0.2/F00/T02` [开工记录](../../history/kosmo/2026-12-10-f00-t02-start.md) 冻结的 D1 分母清单：`kosmo@0849fab9` 三个产品工作区根 `Cargo.toml`（33 处）与三份 `Cargo.lock` 中本仓库包（48 处）从 `0.1.0` 升至 `0.2.0` 的全部 81 处位置 | `entry`、`workspace`、`kind`、`package`、`location`、`before`、`after` | 随开工记录合入，冻结后不再改，共 81 行；`location` 钉在 `kosmo@0849fab9`；`package` 在工作区根 `[workspace.package]` 行为 `-` |
| [f00-t02-d2-docs.tsv](f00-t02-d2-docs.tsv) | `kosmo/0.2/F00/T02` [开工记录](../../history/kosmo/2026-12-10-f00-t02-start.md) 冻结的 D2 分母清单：`kosmo@0849fab9` 上 README Status、AGENTS 与 CONTRIBUTING 的 crate 清单以及盘点出的过时句共 11 处 | `entry`、`category`、`location`、`before`、`after`、`note` | 随开工记录合入，冻结后不再改，共 11 行；`location` 钉在 `kosmo@0849fab9`；`before` 与 `after` 为改动摘要 |
| [f00-t00-d1-needs.tsv](f00-t00-d1-needs.tsv) | `kosmo/0.2/F00/T00` [开工记录](../../history/kosmo/2026-12-10-f00-t00-start.md) 的 D1 冻结清单：对 krepi 需求逐版更新（作业回报的等待形式，UD-59）的新增条目（续编第 65 条 `N65`，共 1 项） | `item`、`section`、`need`、`source`、`krepi_entry`、`kosmo_first`、`already_provided`、`note` | 随开工记录合入，不再改，共 1 行；列结构沿用 `kosmo-0.1/f04-t04-d1-needs.tsv`（首列改称 `item` 以避开通用列名 `id`） |
| [f00-t01-d1-threats.tsv](f00-t01-d1-threats.tsv) | `kosmo/0.2/F00/T01` D1 冻结的 GUI 威胁清单 `GT-01`–`GT-22`：威胁描述、关联资产（`GA1`–`GA8`）、对手（ADR-0020 `T1`–`T4`）、信任边界（`GB1`–`GB6`）、对策组件、验证方法、0.2 未覆盖部分的目标全集去向与出处 | `threat_id`、`threat`、`assets`（列表）、`adversary`（列表）、`boundary`（列表）、`countermeasure`（列表）、`verification`（列表）、`later_scope`（列表）、`source` | 开工记录冻结，共 22 项（全部计入 D1 的 N），此后只减不增；编号不与 ADR-0020 复用且入库后永不复用；`source` 钉 `koine@4c793c27` |
| [f00-t01-decisions.tsv](f00-t01-decisions.tsv) | `kosmo/0.2/F00/T01` 批 1 的决策、复核与纯核心边界清单 `DEC-01`–`DEC-05`、`REV-01`–`REV-03`、`LOCK-01`、`CORE-01`：已定部分、候选（每项 ≤3 个）与受影响的下游 | `item_id`、`criterion`、`item`、`settled`（列表）、`candidates`（列表）、`downstream`（列表）、`source` | 开工记录写定，共 10 项；ADR 草案按此逐项写候选表与复核结论；`source` 钉 `koine@4c793c27` |
| [f00-t01-readings.tsv](f00-t01-readings.tsv) | `kosmo/0.2/F00/T01` 开工冻结的读法与边界 `RD-01`–`RD-10`：ADR-0020 边界、资产 `GA1`–`GA8`、边界 `GB1`–`GB6`、不覆盖范围、0.1 L9 零不一致核对、三纯核心规则、ADR-0051 复核、双查空号与 CI 0 s 份额 | `reading_id`、`criterion`、`item`、`reading`、`source` | 开工记录冻结，共 10 项，此后不放宽；`source` 钉 `koine@4c793c27` 或 `kosmo@0849fab9` |
