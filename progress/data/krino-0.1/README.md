# krino 0.1 的数据文件

本目录放 [krino 0.1 计划](../../../plans/krino-0.1.md) 中各开工记录冻结的长清单与批次记录的附表，由各自的任务加入并在下表登记。

- **性质**：它是数据文件目录，不是历史记录。文件不受记录体量的限制（TS-19，[ADR-0073](../../../docs/decisions/0073-koine-record-size.md)），随所属记录的 PR 合入，按 TS-03 不计入任务预算。
- **引用**：记录链接这里的文件，写条数与整个文件的 SHA-256。
- **写法**：照 [文档元数据](../../../docs/governance/metadata.md#数据文件) 的数据文件方言。

| 文件 | 内容 | 列 | 维护 |
| --- | --- | --- | --- |
| [e00-t00-readings.tsv](e00-t00-readings.tsv) | `krino/0.1/E00/T00` [开工记录](../../history/krino/2026-12-23-e00-t00-start.md) 的附表：D1–D5 各条怎样读、怎样数，两份语料的组成，以及核心库 `.olean` 的个数 | `reading_id`、`criterion`、`reading`、`basis` | 随该记录冻结，不再改，共 18 行；`reading_id` 只在本表内有效；`basis` 是读法的依据 |
| [e00-t00-sources.tsv](e00-t00-sources.tsv) | 同一记录冻结的 D1 清单：研究引用的上游源码行，分导出版本头、`Lean.runMain`、检查器退出码、githash 与 `.olean` 头四类 | `source_id`、`topic`、`claim`、`upstream`（列表）、`cited_in`（列表） | 开工时定 34 行，行不增不减，结果写在批次记录的附表；`claim` 是研究的说法；`upstream` 写作 `仓库@标签或提交:路径:行`，研究没有给行号的只写路径；`cited_in` 是研究中引它或复述它的行 |
| [e00-t00-recheck.tsv](e00-t00-recheck.tsv) | `krino/0.1/E00/T00` [批 2 记录](../../history/krino/2026-12-24-e00-t00-batch2.md) 的附表：`e00-t00-sources.tsv` 的 34 行逐条对照所锁提交（Lean v4.37.1）的结果 | `source_id`、`result`、`upstream`（列表）、`note` | 随该记录冻结，不再改，共 34 行；`source_id` 与 `e00-t00-sources.tsv` 一一对应；`result` 取“文字与行号都相同”“行号移动”“有改动而说法仍成立”“说法不成立”之一；`upstream` 是所锁提交上的位置；`note` 写差别 |
| [h01-t00-readings.tsv](h01-t00-readings.tsv) | `krino/0.1/H01/T00` [开工记录](../../history/krino/2026-12-31-h01-t00-start.md) 的附表：D1–D6、J08 主机子集、`NeedsExecRight` 落位与 FD-17 的逐条读法 | `reading_id`、`criterion`、`reading`、`basis` | 随该记录冻结，不再改，共 19 行；`reading_id` 只在本表内有效；`basis` 是读法的依据 |
| [h01-t00-kosmo-sequences.tsv](h01-t00-kosmo-sequences.tsv) | 同一记录冻结的 D1 与 kosmo 状态机七条规则对照的事件序列清单 | `seq_id`、`kosmo_rule`、`events`、`expected_terminal`、`submit_effects`、`note` | 开工时定 22 行，行不增不减，由 `crates/krino-job` 测试逐条重放并与期望终态、提交次数核对；`seq_id` 只在本表内有效 |
| [c00-t00-readings.tsv](c00-t00-readings.tsv) | `krino/0.1/C00/T00` [开工记录](../../history/krino/2026-12-31-c00-t00-start.md) 的附表：D1–D6、FD-21、仓内 path 依赖放行、工具链交接、JCS 规范化、可信/编排边界与 D4 证明体区间的逐条读法 | `reading_id`、`criterion`、`reading`、`basis` | 随该记录冻结，不再改，共 16 行；`reading_id` 只在本表内有效；`basis` 是读法的依据 |
| [c00-t00-corpus.tsv](c00-t00-corpus.tsv) | 同一记录冻结的 D2 正例语料清单：`krino@65b4c31d:corpus/core/` 中 5 个文件共 7 个目标定理及其证明体语法形态 | `case_id`、`file`、`theorem`、`syntax_kind`、`note` | 开工时定 7 行，行不增不减，由 `crates/krino-check` 与 `crates/krino-export` 的 CI 测试逐条核对闭包、封存与确定性；`case_id` 只在本表内有效 |
| [e01-t00-readings.tsv](e01-t00-readings.tsv) | `krino/0.1/E01/T00` [开工记录](../../history/krino/2026-12-31-e01-t00-start.md) 的附表：D1–D6、冻结样例、执行权、环境变量白名单、`FD-22` 吸收与 `krino-job` 必备改动的逐条读法 | `reading_id`、`criterion`、`reading`、`basis` | 随该记录冻结，不再改，共 18 行；`reading_id` 只在本表内有效；`basis` 是读法的依据 |
| [c00-t01-readings.tsv](c00-t01-readings.tsv) | `krino/0.1/C00/T01` [开工记录](../../history/krino/2027-01-01-c00-t01-start.md) 的附表：D1–D5、FD-19、结构 2/3、5×4 合成表、con-ron 退出码 2 边界、命名预算、动态库清单与分批安排的逐条读法 | `reading_id`、`criterion`、`reading`、`basis` | 随该记录冻结，不再改，共 14 行；`reading_id` 只在本表内有效；`basis` 是读法的依据 |
| [c00-t01-corpus.tsv](c00-t01-corpus.tsv) | 同一记录冻结的 D5 样例清单：7 个核心定理正例与 7 个反例/预算例（共 14 例）及其双检查器与合成期望 | `case_id`、`category`、`source_spec`、`target`、`con_ron_expected`、`paranoid_expected`、`combined_expected`、`disagreement`、`retryable`、`note` | 开工时定 14 行，行不增不减，由托管 CI `cargo xtask check` 逐例端到端核对；`case_id` 只在本表内有效 |
| [c00-t02-readings.tsv](c00-t02-readings.tsv) | `krino/0.1/C00/T02` [开工记录](../../history/krino/2027-01-01-c00-t02-start.md) 的附表：D1–D5、单遍留存、`FD-23` 吸收、两条闭包分道、三条标准公理传递摘要、三条旧原生公理移交、陈述对照与双侧 `sorry` 边界、安全/命题渲染、模糊测试、双侧内存估算与分批安排的逐条读法 | `reading_id`、`criterion`、`reading`、`basis` | 随该记录冻结，不再改，共 16 行；`reading_id` 只在本表内有效；`basis` 是读法的依据 |
| [c00-t02-corpus.tsv](c00-t02-corpus.tsv) | 同一记录冻结的 D4 样例与交叉核对清单：7 个核心定理正例、12 个公理/未完成/原生/冒名/旧原生/递归子规则例与 10 个陈述对照正反例（共 29 例，每行核对一个目标，导出的目标集合见 `note`）及 krino 与 `con-ron` / `con-ron --compare` 期望 | `case_id`、`category`、`source_spec`、`target`、`krino_axioms_expected`、`krino_compare_expected`、`con_ron_expected`、`con_ron_compare_expected`、`note` | 开工时定 29 行，行不增不减，由托管 CI `cargo xtask check` 逐例核对并写入组件文档；`con_ron_expected` 指证明侧导出跑 `con-ron` 的期望，`con_ron_compare_expected` 指双侧导出跑 `con-ron --compare` 的期望，`-` 表示该格不测；`case_id` 只在本表内有效 |
| [h01-t01-readings.tsv](h01-t01-readings.tsv) | `krino/0.1/H01/T01` [开工记录](../../history/krino/2027-01-01-h01-t01-start.md) 的附表：D1–D6、包边界与无 `unsafe`、三处结构（自有工作进程、强制 cgroup、阻断 `lake`）、不可信展开与受限模式边界、增量回退与越界列定法、`FD-24` 吸收与分批安排的逐条读法 | `reading_id`、`criterion`、`reading`、`basis` | 随该记录冻结，不再改，共 17 行；`reading_id` 只在本表内有效；`basis` 是读法的依据 |
