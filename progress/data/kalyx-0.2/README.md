# kalyx 0.2 的数据文件

本目录放 [kalyx 0.2 计划](../../../plans/kalyx-0.2.md) 中在 casxi-build 维护的数据文件：标注表、夹具去向表、差异清单，以及各开工记录冻结的长清单。它是数据文件目录，不是历史记录：文件不受 TS-19 的 8 KB 限制，随所属批次的记录 PR 合入，按 TS-03 不计入任务预算；开工记录与批次记录以“文件 @ 提交，共 N 项”链接它们（[组织原则](../../../plans/kalyx-0.2.md#组织原则)）。目录位置由 `kalyx/0.2/F00/T00` 的 [开工记录](../../history/kalyx/2026-11-08-f00-t00-start.md) 写定。

数据文件都是 UTF-8 的 TSV：制表符分列，第 1 行是表头，没有注释行与空行，空值写 `-`。

| 文件 | 内容 | 列 | 维护 |
| --- | --- | --- | --- |
| [vector-sources.tsv](vector-sources.tsv) | 全量向量的来源、条数与数法，以及 kalyx 中导出物的文件名与列 | `source`、`location`、`object`、`sha256`、`count`、`method`、`kalyx_file`、`kalyx_columns` | `kalyx/0.2/F00/T00` 的开工记录冻结（D2 的分母），此后只减不增 |
| [fixture-destinations.tsv](fixture-destinations.tsv) | 冻结树 31 个夹具的去向表 | `fixture`、`rows`、`sha256`、`reader`、`group`、`destination` | 31 行由 `kalyx/0.2/F00/T00` 的开工记录冻结；`group` 为 `target` 的 14 行由同一任务的 D4 写目标全集的版本与代码 |
| `annotations.tsv` | 标注表：每条向量的旧功能编号、命令与目标全集代码 | `file`、`id`、`feature`、`commands`、`code`、`session` | `kalyx/0.2/F00/T00` D4 |
| `dispatch-commands.tsv` | 0.2 分派表命令清单 | `command`、`code`、`task` | `kalyx/0.2/F00/T00` D4 冻结 |
| `slices.tsv` | 按代码的 0.2 切片清单：每个代码在每个向量文件中的行数 | `code`、`task`、`file`、`rows` | `kalyx/0.2/F00/T00` D4 冻结；各能力任务在开工记录中引用 |
| `difference-categories.tsv` | 预登记的 9 个差异类别 | `category`、`name` | `kalyx/0.2/F00/T00` D3 |
| `differences.tsv` | 差异清单 | `file`、`id`、`task`、`category`、`expected`、`observed`、`finding`、`acceptance` | 表头由 `kalyx/0.2/F00/T00` D3 写定；各能力任务按共用判据 CS 加行；`kalyx/0.2/F08/T00` D1 汇总并填 `acceptance` |
| [v00-t00-copy-list.tsv](v00-t00-copy-list.tsv) | 照抄清单：照抄基线的每个文件，以及 `formal.yml` 中不搬的段 | `path`、`category`、`blob`、`lines`、`level`、`reason`、`kalyx_path` | `kalyx/0.2/V00/T00` 的开工记录冻结（D1），此后只减不增 |
| [v00-t00-rewrites.tsv](v00-t00-rewrites.tsv) | 改写清单：照抄时的每处改写与合并 | `id`、`file`、`location`、`change`、`criterion`、`level` | `kalyx/0.2/V00/T00` 的开工记录冻结（D1），清单之外的改动按 TS-07 停止 |
| [f00-t02-prototype-inputs.tsv](f00-t02-prototype-inputs.tsv) | `kalyx/0.2/F00/T02` D4 原型的输入清单 | `id`、`class`、`input`、`question` | `kalyx/0.2/F00/T02` 的开工记录冻结（D4 的分母），此后只减不增 |

- `fixture-destinations.tsv` 的 `group`：`0.2` 写取用它的 0.2 任务，`0.1` 写 0.1 已随精确数搬运，`target` 写目标全集的版本与代码。`rows` 是冻结树上的数据行数，不计 `#` 开头的行，也不计不以 `#` 开头的表头行（只有 `functions.tsv` 有）；`sha256` 是 `git show f2d2fba:<路径>` 输出的 SHA-256；`reader` 是冻结树的 `src`、`tests`、`benches`、`xtask` 中写出路径 `fixtures/<文件名>` 的文件（`git grep -l -F`），没有的写 `-`（基准测试经命令行参数读取的不在其中）。
- `annotations.tsv` 中 `session` 为 `yes` 的行依赖会话，不进 0.2 切片（共用判据 CS）。
- `differences.tsv` 的 `category` 取 `difference-categories.tsv` 的编号；映射不了的条目写 `-`，`finding` 写发现编号。
- `v00-t00-copy-list.tsv` 的 `category` 取门本体、编译闭包、运行闭包、`subset` 步骤或排除，`level` 取级 1 逐字、级 1 改名、级 2 改写或级 2 合并（排除项写 `-`）；不搬的段在 `path` 中写作 `<文件>:<起行>-<止行>`。改写清单的行号以照抄基线计，kalyx 的文件以 `f9ca441` 计。
