# kyklo 0.1 的数据文件

本目录放 [kyklo 0.1 计划](../../../plans/kyklo-0.1.md) 中在 koine 维护的数据文件：批次记录的附表与开工记录冻结的长清单，由各自的任务加入并在下表登记。

- **性质**：它是数据文件目录，不是历史记录。文件不受记录体量的限制（TS-19，[ADR-0073](../../../docs/decisions/0073-koine-record-size.md)），随所属记录的 PR 合入，按 TS-03 不计入任务预算。
- **引用**：记录链接这里的文件，写条数与整个文件的 SHA-256。
- **写法**：照 [文档元数据](../../../docs/governance/metadata.md#数据文件) 的数据文件方言。位置写作 `仓库@提交:路径:行`；项目组工件目录中的文件写作 `artifacts/…`，它不在任何仓库中。

| 文件 | 内容 | 列 | 维护 |
| --- | --- | --- | --- |
| [c00-t00-requests.tsv](c00-t00-requests.tsv) | `kyklo/0.1/C00/T00` 的请求登记（D2、D4）：给 kalyx、kosmo、krepi、kyto 的 61 条请求，各自的答复、窗口与退路 | `request`、`receiver`、`topic`、`codes`（列表）、`weight`、`answer`（列表）、`answer_date`、`registered_at`（列表）、`quote`、`window`、`window_past`、`fallback`、`page_sections`（列表）、`note` | 随该任务的 PR 合入，共 61 行，次序照 [目标全集](../../../plans/kyklo-target-scope.md) 的请求表；`request` 是请求的编号；`answer` 只用“收”“已在计划里”“改成这样”“不收”“由负责人定”“等待”“已登记，尚未合并”，只作告知的写“不用答”，问的事实已答完的写“已答”，没有发出的两条（KO-17、KY-05）写“没有写成请求”；对方只写进要问负责人的题面、没有答收的（KR-01 的由谁定义一件、KR-02、KR-04 与补充第 9 条），写“由负责人定”，不照 Z08 记成“收”；一条请求分几件、答得不同的写几个词，每件是什么写在 `note`；`registered_at` 是对方登记的位置，`quote` 是它第一处的原文；`window` 是窗口表的一行，没有窗口的三条（KR-07、KO-17、KY-05）写“无”；`page_sections` 是 kyklo 仓库 `docs/requirements/` 里的页与节。对方答复或登记以后，由项目会话改 `answer` 起的几格 |
| [c00-t00-windows.tsv](c00-t00-windows.tsv) | 同一任务的外部截止点表（D5）：21 个窗口，每个窗口的收件方、在它之前要定下来的请求与错过的后果 | `window`、`receiver`、`before`（列表）、`state`、`past`、`if_missed`、`evidence`（列表） | 随该任务的 PR 合入，共 21 行，次序照 [Z08](../../../docs/research/kyklo-target/z-engineering-coordination.md#z08-分界-adr截止点表与分批请求)；`before` 只写请求的编号，补充与别的事写在 `state`；`past` 写“否”，或写过去的日期与那时走的退路；`if_missed` 是错过的后果。由项目会话每月核对一次，首次核对的日期写在该任务的关闭记录里 |
| [c00-t00-destinations.tsv](c00-t00-destinations.tsv) | 同一任务的去向表（D3）：缺口、归属未定的事与核心行各写去向、版本与没有时怎样办 | `kind`、`key`、`what`、`codes`（列表）、`releases`（列表）、`destination`、`requests`（列表）、`fallback`、`sources`（列表）、`note` | 随该任务的 PR 合入，共 154 行：`kind` 取“缺口”（27 行，`key` 是 G01 至 G27）、“归属未定”（10 行，目标全集那一节的第一张表）、“核心行”（117 行，`key` 是能力矩阵的行号；矩阵的 R01、G11、S01 等行号与请求、缺口、代码的编号同名，`note` 里写明）；`releases` 是做它的版本；`requests` 只列没有它时这一行的做法或门的证据要照退路来的请求，代码对得上而没有列的，理由写在 `note`；`fallback` 是没有时怎样办；`sources` 是依据的位置。目标全集改了，由改它的任务更新 |
| [c00-t00-supplements.tsv](c00-t00-supplements.tsv) | 同一任务的补充表（D6）：2026-12-23 另发的 16 条补充，各自送到哪里、怎样答 | `number`、`receiver`、`topic`、`codes`（列表）、`sent`、`session`、`answer`（列表）、`answer_date`、`registered_at`（列表）、`quote`、`fallback`、`page_sections`（列表）、`note` | 随该任务的 PR 合入，共 16 行，与目标全集“已发出的补充”逐行对应；`number` 是那张表的序号；`session` 是收下它的项目会话；`answer` 起的几格写法同请求表；第 13、16 条只问与告知，不进需求页，`page_sections` 为空；由项目会话随请求表一起更新 |
| [c00-t03-freeze.tsv](c00-t03-freeze.tsv) | `kyklo/0.1/C00/T03` 开工记录冻结的分母清单（D1 36 个有名构造与研究坐标次数、D3 kalyx 2026-12-23 答复全部 44 项实测） | `criterion`、`item_key`、`category`、`summary`、`expected_value`、`source_note` | 随开工记录 PR 合入并冻结，共 80 行（D1 36 行、D3 44 行）；后续不改写，英文名与语料号对照另在批 1 记录附表登记 |
