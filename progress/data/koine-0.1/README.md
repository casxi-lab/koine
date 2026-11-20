# koine 0.1 的数据文件

本目录放 [koine 0.1 计划](../../../plans/koine-0.1.md) 中开工记录冻结的长清单与批次记录的附表。它是数据文件目录，不是历史记录：文件不受 TS-19 的约 8 KB 限制，随所属记录的 PR 合入，不另开 PR；记录链接这里的文件，写条数与整个文件的 SHA-256。目录位置由 `koine/0.1/G01/T00` 的 [开工记录](../../history/koine/2026-11-19-g01-t00-start.md) 写定。

写法同 [kalyx 0.2 的数据文件](../kalyx-0.2/README.md)：UTF-8 的 TSV，制表符分列，第 1 行是表头，没有注释行与空行，空值写 `-`；字段中不含制表符、换行、回车与反斜杠，列表列的各项以 `;` 分隔。位置写作 `路径:行`，相对仓库根，行号在所属开工记录的基线上。

| 文件 | 内容 | 列 | 维护 |
| --- | --- | --- | --- |
| [g01-t00-d1-items.tsv](g01-t00-d1-items.tsv) | `koine/0.1/G01/T00` D1 的读法清单：针对 TS 规则的现行读法，每项一处，及其对应的读法表的格 | `id`、`origin`、`location`、`project`、`cells`、`reading`、`provenance` | 开工记录冻结，共 88 项（D1 的分母），此后只减不增；`origin` 为 `I`（只在盘点第 3 节所引之处）、`I+C`（第 3 节与“条文对应”都有）、`C`（只在“条文对应”）或 `K`（koine 读法表）；`cells` 是读法表的行标签，`reading` 是摘要，不是格的正文 |
| [g01-t00-d1-excluded.tsv](g01-t00-d1-excluded.tsv) | 同一任务 D1 不计入的 11 处：引导句、koine 读法表的导言与复述 | `id`、`location`、`reason` | 随开工记录冻结，不是分母 |
| [g01-t00-d1-outside.tsv](g01-t00-d1-outside.tsv) | 同一任务 D1 来源之外的 11 处：与某格同义或给出生效点，只作格的出处 | `location`、`cells`、`note` | 随开工记录冻结，不是分母；`cells` 写作“项目:行标签” |
| [g01-t00-d3-cells.tsv](g01-t00-d3-cells.tsv) | 同一任务 D3 的格：读法表 23 行 × 5 列，每格开工时的状态、写进它的 D1 项与决定它的负责人回答 | `rule`、`project`、`status`、`items`、`decision` | 开工记录冻结，共 115 项（D3 的分母），此后只减不增；`status` 为 `读法`、`继承`（只经继承句）或 `照原文`；`decision` 为 OD-D09–OD-D12 之一或 `-` |
| [g01-t00-d1-landing.tsv](g01-t00-d1-landing.tsv) | 同一任务 D1 的逐项对照：88 项各写进读法表的哪些格 | `id`、`location`、`project`、`cells`、`source` | 批 1 的关闭记录写成，共 88 行，与 `g01-t00-d1-items.tsv` 逐行对应；`cells` 是写进该项的格在 `project` 一列的行标签，`source` 为 `取代`（出处所在的单元改为链接读法表）或 `保留`（出处的文字照旧） |
| [g01-t00-d3-comparison.tsv](g01-t00-d3-comparison.tsv) | 同一任务 D3 的逐格对照：115 格改写前的出处原文与改写后的格 | `rule`、`project`、`status`、`items`、`before`、`after`、`decision`、`same`、`note` | 批 1 的关闭记录写成，共 115 行，`rule`、`project`、`status`、`items` 与 `decision` 五列与 `g01-t00-d3-cells.tsv` 逐行相同；`before` 是各项出处在开工基线上的原文（写作“〔项 路径:行〕原文”，以“；”连接，来源之外的出处写“来源之外”），`after` 是读法表中该格的全文，`same` 是语义是否相同的判断，`note` 写判断的依据 |
| [a01-t04-skill-steps.tsv](a01-t04-skill-steps.tsv) | `koine/0.1/A01/T04` 批 1 的附表：五个 `SKILL.md` 的每一步（`0` 为第一步之前的文字）、它链接的页与 D2 的不复制核对 | `location`、`skill`、`step`、`pages`、`shared` | 随批次记录合入，不再改；由工件目录的一次性脚本生成，`location` 的行号与 `pages` 在 `9ddb2f69` 上（行号与内容提交 `6be28fc6` 相同）；`pages` 是该步链接到的仓库内路径（含锚点），`shared` 是该步与 `tools/skills/` 之外的 Markdown 共有的 24 字符以上的段数 |
| [a01-t04-memory-rules.tsv](a01-t04-memory-rules.tsv) | 同一批逐条核对的只在会话记忆中的规则：每条查过仓库的哪些页、结果 | `rule`、`memory`、`checked`、`result` | 随批次记录合入，不再改；`memory` 是本机会话记忆中该条的键名，`checked` 中写明不在仓库中的页，`result` 是登记的发现编号或不登记的理由 |
| [a01-t05-plan-change.tsv](a01-t05-plan-change.tsv) | 新建 `koine/0.1/A01/T05` 的 [计划变更记录](../../history/koine/2026-11-20-a01-t05-plan-change.md) 的附表：随之改的每一处 | `location`、`before`、`after`、`basis` | 随该记录合入，不再改；`location` 的行号在加入本表的提交上；`before` 与 `after` 是摘要，不是正文，新加的行 `before` 为 `-`；`basis` 是批准的依据：`规则推出`、`设计定`、记录“依据”一条中负责人回答的题号，或 `DD-55`（止损线的写法） |
