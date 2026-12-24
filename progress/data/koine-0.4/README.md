# koine 0.4 的数据文件

本目录放 [koine 0.4 计划](../../../plans/koine-0.4.md) 中在 koine 维护的数据文件：0.4 [实例化记录](../../history/koine/2026-12-23-0.4-instantiation.md) 的附表，以及以后各开工记录冻结的长清单与批次记录的附表，由各自的任务加入并在下表登记。

- **性质**：它是数据文件目录，不是历史记录。文件不受记录体量的限制（TS-19，[ADR-0073](../../../docs/decisions/0073-koine-record-size.md)），随所属记录的 PR 合入，按 TS-03 不计入任务预算。koine 以 atlas 台账为准（[台账生效表](../../../docs/governance/tracking.md#台账生效表)）：发现与决定的现状看台账，这里的表只留实例化时的去向与依据。
- **引用**：记录链接这里的文件，写条数与整个文件的 SHA-256；开工记录与批次记录以“文件 @ 提交，共 N 项”链接它们。
- **写法**：照 [文档元数据](../../../docs/governance/metadata.md#数据文件) 的数据文件方言。位置写作 `路径:行`，相对仓库根，行号在加入该表的提交上；钉住提交的位置写作 `仓库@提交:路径:行`。

| 文件 | 内容 | 列 | 维护 |
| --- | --- | --- | --- |
| [instantiation-findings.tsv](instantiation-findings.tsv) | 0.4 [实例化记录](../../history/koine/2026-12-23-0.4-instantiation.md) 的附表：0.3 留下、实例化时还没有处置的 101 条发现（100 条 OPEN、1 条 DEFERRED）在 0.4 的去向 | `id`、`ledger_seq`、`severity`、`status_before`、`content`、`recheck`、`disposition`、`tasks`（列表）、`criteria`（列表）、`trigger`、`after_merge`、`basis` | 随该记录合入，不再改，共 101 行：由 0.4 的任务承接 82 行，由该记录关闭 10 行，不动 9 行；`ledger_seq` 是核对现状时该条在台账中的最后一个事件，读自 `ledger` 分支 2026-12-24T05:24Z 的导出；`recheck` 是复核时毛病在 main 上还在不在；`tasks` 是处置它的任务，与阶段计划点名它的任务行相同；`criteria` 是任务行中点到它的判据，没有逐条点到的写处置它的那一条；`trigger` 是不动的各条什么时候再处理；`after_merge` 是合并之后由项目会话写的台账事件，没有为 `-`；`basis` 先写负责人的决定编号，再写理由或另由谁做的部分 |
| [instantiation-derived.tsv](instantiation-derived.tsv) | 同一记录的附表：随 0.4 的 25 个任务行与负责人的决定改动或核对的派生处，按 [跟踪约定](../../../docs/governance/tracking.md#编号与变更) 的八类逐处列出 | `location`、`category`、`before`、`after`、`basis` | 随该记录合入，不再改，共 102 行；`category` 是八类之一，或 `变更`（变更本身：规则、门与随决定的改写）；`before` 与 `after` 是摘要，不是正文，新加的行与新页 `before` 为 `-`；`basis` 是 `规则推出`、`设计定`、负责人的决定、ADR 或发现编号 |
| [a00-t00-inbound-cases.tsv](a00-t00-inbound-cases.tsv) | `koine/0.4/A00/T00` [开工记录](../../history/koine/2026-12-24-a00-t00-start.md#分母清单) 冻结的 D1–D3、D6 用例清单：GitHub 入站、运行表、补查与叫醒 | `no`、`criterion`、`side`、`case`、`expected` | 随该记录合入，冻结之后不改，共 36 行：D1 13、D2 10、D3 10、D6 3；`side` 是用例在哪一侧跑，“Mac 一侧”指台账代理 |
| [a00-t00-number-forms.tsv](a00-t00-number-forms.tsv) | 同一记录冻结的 D5 清单：开工提交上发现号与决定号只认 2–3 位的各处，与规格页事件表没有写守卫 `number-form` 的 3 处 | `no`、`area`、`location`、`reads`、`now`、`after` | 随该记录合入，冻结之后不改，共 22 行；以 SHA-256 锁定的 `atlas/extractor/old-reading/` 不改，不列入 |
| [g00-t01-places.tsv](g00-t01-places.tsv) | `koine/0.4/G00/T01` [开工记录](../../history/koine/2026-12-23-g00-t01-start.md) 冻结的清单：D1–D5 要改的 49 处，逐处写现状与改法 | `no`、`criterion`、`path`、`line`、`finding`、`before`、`after` | 随该记录合入，不再改，共 49 行：D1 16 行，D2 16 行，D3 5 行，D4 7 行，D5 5 行；`line` 是 `koine@32510f131` 上的行号，要新写的一句没有原处，为 `-`；`finding` 是该处所属的发现，不属发现的为 `-`；`before` 与 `after` 是摘要，不是正文 |
| [a00-t02-cases.tsv](a00-t02-cases.tsv) | `koine/0.4/A00/T02` [开工记录](../../history/koine/2026-12-24-a00-t02-start.md) 冻结的八种单文件改动（D1、D2、D3 共用），另有一行参考 | `case`、`counted`、`repository`、`path`、`change` | 随开工记录冻结，不再改，共 9 行；`counted` 为“是”的 8 行计入分母；改动都做在 koine@`32510f131` 上，`contract` 做在当时的 krepi main 上 |
| [a00-t02-baseline.tsv](a00-t02-baseline.tsv) | 同一记录的附表：上表各种改动在开工提交上全量抽取一次的各段用时，单位秒 | `step`、`plan`、`record`、`spec`、`delete`、`adr`、`overview`、`data`、`contract`、`ledger`、`none` | 随开工记录冻结，不再改，共 28 行；一列一种改动，`none` 是什么都不改；`extract/` 开头的八段同时跑，数是从抽取开始到该段结束，不能相加；在 CI 的 runner 上量，磁盘缓存已填满；`plan` 到 `delete` 四列、`adr` 到 `data` 三列加 `ledger`、`contract` 与 `none` 两列各在一台 runner 上 |
