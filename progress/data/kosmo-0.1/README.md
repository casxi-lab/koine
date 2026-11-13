# kosmo 0.1 的数据文件

本目录放 [kosmo 0.1 计划](../../../plans/kosmo-0.1.md) 中在 casxi-build 维护的数据文件，主要是各开工记录冻结的长清单。

- **性质**：它是数据文件目录，不是历史记录。文件不受 TS-19 的 8 KB 限制，随所属批次的记录 PR 合入，按 TS-03 不计入任务预算。
- **引用**：开工记录与批次记录以“文件 @ 提交，共 N 项”链接它们。
- **目录位置**：由 `kosmo/0.1/F00/T00` 的 [开工记录](../../history/kosmo/2026-11-13-f00-t00-start.md) 写定，写法同 [kalyx 0.2 的数据文件](../kalyx-0.2/README.md)。

**格式**：数据文件都是 UTF-8 的 TSV。

- 制表符分列，第 1 行是表头，没有注释行与空行，空值写 `-`。
- 字段中的反斜杠、制表符、换行与回车写作 `\\`、`\t`、`\n`、`\r`。
- 引文中的 kosmo 位置写作 `kosmo@<提交>:路径:行`，casxi-build 位置相对仓库根。

| 文件 | 内容 | 列 | 维护 |
| --- | --- | --- | --- |
| [f00-t00-d1-sentences.tsv](f00-t00-d1-sentences.tsv) | `kosmo/0.1/F00/T00` D1 的句子清单：kosmo README、AGENTS、CONTRIBUTING @ `97503c0` 中要删去或改写的句子 | `id`、`location`、`sentence`、`category`、`reason` | 开工记录冻结，共 19 项，此后只减不增 |
| [f00-t00-d1-scope-rows.tsv](f00-t00-d1-scope-rows.tsv) | `kosmo/0.1/F00/T00` D1 的新增行：kosmo `docs/scope.md` 能力表按新定位所补的行，状态都是 `planned` | `id`、`section`、`name`、`description`、`builds_on`、`source` | 开工记录冻结，共 12 项，此后只减不增；`description` 与 `builds_on` 是英文草稿，入库时可以润色 |
| [f00-t00-d4-negatives.tsv](f00-t00-d4-negatives.tsv) | `kosmo/0.1/F00/T00` D4 的负例清单：layout 一步的负例，标“（计入）”的 5 项计入 D4，其余作检查自身的单元测试 | `id`、`check`、`fixture`、`expected` | 开工记录冻结，共 56 项，此后只减不增；消息片段是草稿，入库时可以改写 |
