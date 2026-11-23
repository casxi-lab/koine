# kosmo 0.1 的数据文件

本目录放 [kosmo 0.1 计划](../../../plans/kosmo-0.1.md) 中在 koine 维护的数据文件，主要是各开工记录冻结的长清单。

- **性质**：它是数据文件目录，不是历史记录。文件不受 TS-19 的 8 KB 限制，随所属批次的记录 PR 合入，按 TS-03 不计入任务预算。
- **引用**：开工记录与批次记录以“文件 @ 提交，共 N 项”链接它们。
- **目录位置**：由 `kosmo/0.1/F00/T00` 的 [开工记录](../../history/kosmo/2026-11-13-f00-t00-start.md) 写定，写法同 [kalyx 0.2 的数据文件](../kalyx-0.2/README.md)。

**格式**：数据文件都是 UTF-8 的 TSV。

- 制表符分列，第 1 行是表头，没有注释行与空行，空值写 `-`。
- 字段中的反斜杠、制表符、换行与回车写作 `\\`、`\t`、`\n`、`\r`。
- 引文中的 kosmo 位置写作 `kosmo@<提交>:路径:行`，koine 位置相对仓库根。

| 文件 | 内容 | 列 | 维护 |
| --- | --- | --- | --- |
| [f00-t00-d1-sentences.tsv](f00-t00-d1-sentences.tsv) | `kosmo/0.1/F00/T00` D1 的句子清单：kosmo README、AGENTS、CONTRIBUTING @ `97503c0` 中要删去或改写的句子 | `id`、`location`、`sentence`、`category`、`reason` | 开工记录冻结，共 19 项，此后只减不增 |
| [f00-t00-d1-scope-rows.tsv](f00-t00-d1-scope-rows.tsv) | `kosmo/0.1/F00/T00` D1 的新增行：kosmo `docs/scope.md` 能力表按新定位所补的行，状态都是 `planned` | `id`、`section`、`name`、`description`、`builds_on`、`source` | 开工记录冻结，共 12 项，此后只减不增；`description` 与 `builds_on` 是英文草稿，入库时可以润色 |
| [f00-t00-d4-negatives.tsv](f00-t00-d4-negatives.tsv) | `kosmo/0.1/F00/T00` D4 的负例清单：layout 一步的负例，标“（计入）”的 5 项计入 D4，其余作检查自身的单元测试 | `id`、`check`、`fixture`、`expected` | 开工记录冻结，共 56 项，此后只减不增；消息片段是草稿，入库时可以改写 |
| [f00-t02-d1-platform-traits.tsv](f00-t02-d1-platform-traits.tsv) | `kosmo/0.1/F00/T02` D1 的平台接口 trait 清单：框架与平台之间的端口 | `id`、`name`、`purpose`、`backends`、`source` | 开工记录冻结，共 10 项，按 trait 计，方法与事件种类由 ADR 写定；此后只减不增；`name` 是暂名 |
| [f00-t02-d1-rules.tsv](f00-t02-d1-rules.tsv) | `kosmo/0.1/F00/T02` D1 的框架须内建的已定规则 R1–R11：[框架核心研究](../../../docs/research/kosmo-target/w-framework-core.md) @ `946a28a` 第 62–72 行的表，加两个基线上的出处核对 | `id`、`rule`、`source`、`research_row`、`landing`、`kosmo_now`、`casxi_now` | 开工记录冻结，共 11 项；`source` 照抄研究表，其中的 `kosmo:` 指 kosmo@`deecfee`；`landing` 照录研究写的框架要求与主要代码，不是 ADR 的落点 |
| [f00-t02-d1-decisions.tsv](f00-t02-d1-decisions.tsv) | `kosmo/0.1/F00/T02` D1 的决策项 A1–A11：已定部分、要比较的候选与受影响的下游 | `id`、`item`、`settled`、`compare`、`downstream` | 开工记录写定，每项 ≤3 个候选；ADR 照此逐项写候选表 |
| [f00-t02-d2-items.tsv](f00-t02-d2-items.tsv) | `kosmo/0.1/F00/T02` D2 的决策项 G1–G10：候选、已定部分与受影响的下游 | `id`、`item`、`candidates`、`settled`、`downstream`、`source` | 同上 |
| [f00-t02-d2-libraries.tsv](f00-t02-d2-libraries.tsv) | `kosmo/0.1/F00/T02` D2 的候选库：2026-11-13 crates.io 上能共解的一组版本与要测的特性 | `id`、`item`、`candidate`、`packages`、`version`、`features`、`declared_license`、`note` | 开工记录写定，共 5 项；起草期间不追新版，安全公告与构建失败除外；放行条目由 ADR 冻结 |
| [f00-t02-d3-scenes.tsv](f00-t02-d3-scenes.tsv) | `kosmo/0.1/F00/T02` D3 的参考测量场景 | `id`、`name`、`content`、`size`、`frames`、`metric`、`why` | 开工记录冻结，共 6 项，此后不增，未测的场景在 ADR 写明原因；`metric` 中帧时间以外的各项是附记，不属 D3 |
| [f00-t04-d3-licenses.tsv](f00-t04-d3-licenses.tsv) | `kosmo/0.1/F00/T04` D3 所接受的 SPDX 写法：许可标识、运算符、求值规则、旧式写法与例外表的规则 | `id`、`kind`、`writing`、`rule`、`observed`、`source` | 开工记录冻结，共 23 项；`observed` 是开工时的实测，只作参考 |
| [f00-t04-d4-negatives.tsv](f00-t04-d4-negatives.tsv) | `kosmo/0.1/F00/T04` D4 的负例清单：fetch 与 deps 两步、放行、许可、构建脚本与收据的负例；`counted` 为“计入”的 9 项计入 D4，其余作检查自身的单元测试 | `id`、`step`、`fixture`、`expected`、`counted` | 开工记录冻结，共 72 项，此后只减不增；消息片段与清单字段名是草稿，入库时可以改写 |
| [f04-t00-d1-landings.tsv](f04-t00-d1-landings.tsv) | `kosmo/0.1/F04/T00` D1 的落点清单：IF-03 在 CAS 侧（C1–C5）与 kosmo 侧（K1–K5）的落点 | `id`、`side`、`item`、`landing`、`source` | 开工记录冻结，共 10 项，此后只减不增；`landing` 是开工时的写法，约定页可以细化 |
| [f04-t00-d2-rules.tsv](f04-t00-d2-rules.tsv) | `kosmo/0.1/F04/T00` D2 的交换规则 R1–R6 | `id`、`rule`、`source` | 开工记录冻结，共 6 条，此后只减不增；措辞是草稿，约定页可以改写 |
| [f04-t00-d3-display-needs.tsv](f04-t00-d3-display-needs.tsv) | `kosmo/0.1/F04/T00` D3 的显示需求清单 N1–N8：kosmo 的呈现树与结果视图对 kalyx 输出的需求 | `id`、`need`、`kalyx_landing_at_start`、`consumer`、`source` | 开工记录冻结，共 8 项，此后只减不增；`kalyx_landing_at_start` 照录 2026-11-09 的答复，约定页按 kalyx 的现状写落点 |
| [f01-t00-d1-incomplete.tsv](f01-t00-d1-incomplete.tsv) | `kosmo/0.1/F01/T00` D1 的未完成输入清单 I1–I11：屏上写法、根块的子项、空位与构造它的编辑 | `id`、`screen`、`items`、`holes`、`built_by` | 开工记录冻结，共 11 项，此后只减不增；`built_by` 是一种构造方法，测试可以用别的编辑序列得到同一结构 |
| [f01-t00-d2-operations.tsv](f01-t00-d2-operations.tsv) | `kosmo/0.1/F01/T00` D2 的编辑操作清单 O1–O13 与各自的正例、负例与边界用例 | `id`、`operation`、`effect`、`positive`、`negative`、`boundary` | 开工记录冻结，共 13 项，此后只减不增；`operation` 是暂名 |
| [f00-t03-d1-objects.tsv](f00-t03-d1-objects.tsv) | `kosmo/0.1/F00/T03` D1 的协议 v0 对象清单：显示服务器研究的对象草案，各对象在 v0 中的状态、依据与消费者 | `id`、`object`、`role`、`status_in_v0`、`basis`、`consumers`、`research`、`wayland` | 开工记录冻结，共 15 行；`status_in_v0` 为 `v0` 的 6 项计入 D1 的 N，此后只减不增；`wayland` 照录草案的对应与翻译难度 |
| [f00-t03-decisions.tsv](f00-t03-decisions.tsv) | `kosmo/0.1/F00/T03` D1–D5 的决策项 P1–P6、C1–C7、Q1–Q10、H1–H5、R1–R6：已定部分、候选与受影响的下游 | `id`、`criterion`、`item`、`settled`、`compare`、`downstream` | 开工记录写定，共 34 项，每项 ≤3 个候选；ADR 照此逐项写候选表 |
| [f00-t03-d4-hostlibs.tsv](f00-t03-d4-hostlibs.tsv) | `kosmo/0.1/F00/T03` D4 的主机窗口库候选 W1–W3 与要测的各项 | `id`、`candidate`、`packages`、`version`、`released`、`declared_license`、`linux_system_libs`、`build_scripts`、`closure`、`main_thread`、`macos`、`research`、`note` | 开工记录写定，共 3 项；测量各栏由起草组填写，结果由 ADR 冻结；起草期间不追新版 |
| [f04-t04-d1-needs.tsv](f04-t04-d1-needs.tsv) | `kosmo/0.1/F04/T04` D1 的需求清单 N01–N64：kosmo 对 krepi 的显示与设备需求 v1，各项的出处、所供的 krepi 目标全集条目、kosmo 最早需要它的版本与代码，以及 krepi 已写定的部分 | `id`、`group`、`need`、`source`、`krepi_entry`、`kosmo_first`、`already_provided`、`note` | 开工记录冻结，共 64 项，此后只减不增；`krepi_entry` 与 `kosmo_first` 是 D3 对照的草稿，对照以关闭时的登记为准；`need` 是中文草稿，需求文档用英文写；引文中的 krepi 位置写作 `krepi@<提交>:路径:行` |
| [f01-t01-d1-complete.tsv](f01-t01-d1-complete.tsv) | `kosmo/0.1/F01/T01` D1 的完成输入清单 C01–C24：构造、行、转换所得的文本、期望文本、要排除的误读、kalyx 0.1.0 的解析结果与覆盖 | `id`、`built_by`、`line`、`text`、`expected`、`rules_out`、`outcome`、`covers` | 开工记录冻结，共 24 项，此后只减不增；`built_by` 是一种构造方法，测试可以用别的编辑序列得到同一结构；`outcome` 是开工时的实测，C07–C10 的种类与 span 由测试断言，其余行只作参考 |
| [f01-t01-d3-errors.tsv](f01-t01-d3-errors.tsv) | `kosmo/0.1/F01/T01` D3 的错误用例 SP01–SP14：构造、行、转换所得的文本、kalyx 0.1.0 的错误行、span 与期望的节点 | `id`、`built_by`、`line`、`text`、`operation`、`error_line`、`span`、`node`、`covers` | 开工记录冻结，共 14 项，此后只减不增；`text` 为 `-` 的 SP12–SP14 不经转换，行本身交给 kalyx；`error_line` 是开工时 kalyx 0.1.0 的真实输出，消息一栏不属接口 |
| [f02-t00-d1-values.tsv](f02-t00-d1-values.tsv) | `kosmo/0.1/F02/T00` D1 的值行 R01–R47：r02 中插入上限之内的 47 条 ok 答案（UD-60）所属请求的值行、显示文本的字节数与期望的渲染 | `id`、`vector`、`line`、`text_bytes`、`rendered` | 开工记录冻结，共 47 项，此后只减不增；`line` 是开工时 kalyx 0.1.0 的真实输出，不带行尾换行 |
| [f02-t00-d3-errors.tsv](f02-t00-d3-errors.tsv) | `kosmo/0.1/F02/T00` D3 的错误用例 E01–E11（10 种错误种类与清单以外的种类各 1 项）：请求、所提交的行、版本、错误行与取法、span、期望的节点与渲染 | `id`、`kind`、`request`、`typed_line`、`versions`、`error_line`、`obtained`、`span`、`node`、`rendered` | 开工记录冻结，共 11 项，此后只减不增；`error_line` 不带行尾换行，`obtained` 写明是真实输出还是构造；消息一栏不属接口，不进渲染 |
| [f02-t00-d2-d5-cases.tsv](f02-t00-d2-d5-cases.tsv) | `kosmo/0.1/F02/T00` D2、D4、D5 的用例：版本标注 V1、V2，有界 L1、L2，状态行 S1 | `id`、`criterion`、`case`、`line`、`versions`、`current`、`obtained`、`rendered` | 开工记录冻结，共 5 项，此后只减不增；`versions` 与 `current` 写（源，上下文，设置）；`line` 不带行尾换行，只有 L1 的 `line` 写命令、行的字节数与 sha256（行有 83 KB，不入库，测试按 `obtained` 在 kalyx 0.1.0 上取得），它的 `rendered` 写期望渲染的字节数与 sha256 |
| [f02-t01-cases.tsv](f02-t01-cases.tsv) | `kosmo/0.1/F02/T01` D1–D5 的用例：计入的 D1-1、D2-1–D2-9、D3-1–D3-4、D4-1、D4-2、D5-1–D5-3，D4 的有界穷举 D4-E（范围与预计的交错数），以及不计入的 U1–U8（UD-44、UD-45 的强杀与 CPU 预算，回显不符、后端内部错误、另两条关闭路径与请求之间取消的可控后端写法） | `id`、`criterion`、`case`、`setup`、`expected`、`counted`、`batch`、`source` | 开工记录冻结，共 28 项，`counted` 为 `yes` 的 19 项计入，此后只减不增；`setup` 是开工时的做法，测试可以用别的门与探针得到同一次序；`batch` 是计划的批次；D4-E 的交错数是预计值，实际数写入勾选 D4 的批次记录；引文中的 kalyx 位置写作 `kalyx@<提交>:路径:行` |
| [f02-t01-d1-fields.tsv](f02-t01-d1-fields.tsv) | `kosmo/0.1/F02/T01` D1、D6 的字段对照底稿 F01–F22：协议桩的字段（暂名）对 IF-02（`docs/architecture/interfaces.md` 第 12 行的 6 项与第 46 行“实现前统一”的 7 项，文档/上下文版本并入 F07）与 kalyx `Request` 的 7 个字段 | `id`、`kosmo_field`、`if02_item`、`request_field`、`note`、`source` | 开工记录写定，共 22 项，此后不放宽；字段名是暂名，feature 文档照此写对照表，不写接口编号（编号一栏只在 koine 的记录中） |
| [f02-t01-readings.tsv](f02-t01-readings.tsv) | `kosmo/0.1/F02/T01` 的读法与落点 RD01–RD31：判据的读法、ADR 交本任务定的事项（端口、栈、布局表、判定函数）、UD-44 与 UD-45 的纳入读法、D6 的范围页行与 feature 文档路径 | `id`、`criterion`、`item`、`reading`、`source` | 开工记录冻结，共 31 项，此后不放宽；改读法先经级 2 评审，改写判据的按 TS-06 走计划变更，涉及锁定面 L2、L3 已定文字的按开工记录的停止条件交负责人 |
| [f03-t00-cases.tsv](f03-t00-cases.tsv) | `kosmo/0.1/F03/T00` D1–D4 的用例：计入的 D1-1、D1-2、D2-1–D2-4、D3-1、D3-2、D4-1，以及不计入的 U1–U5（构造与受理之间的编辑、被拒绝的提交、被淘汰条目的运行中作业、不可复用的结果、不是操作数的片段） | `id`、`criterion`、`case`、`setup`、`expected`、`counted`、`batch`、`source` | 开工记录冻结，共 14 项，`counted` 为 `yes` 的 9 项计入，此后只减不增；`setup` 是开工时的做法（每例一个新的 Scratchpad，条目取自当前行），测试可以用别的门与编辑序列得到同一状态；D2、D3 的源版本只写增量；回报行是开工时 kalyx 0.1.0 的真实输出，不带行尾换行；`batch` 是计划的批次 |
| [f03-t00-readings.tsv](f03-t00-readings.tsv) | `kosmo/0.1/F03/T00` 的读法与落点 RD01–RD18：crate 与层、UD-48 的提交两步、条目与判定、条数上限与淘汰、复用的指称与可复用的结果、副本与源版本、只在内存中、D5 的范围页行与 feature 文档路径、测试后端与开工时的 check 用时 | `id`、`criterion`、`item`、`reading`、`source` | 开工记录冻结，共 18 项，此后不放宽；改读法先经级 1 评审，改写判据的按 TS-06 走计划变更，涉及 L1–L3、L6 已定文字的按开工记录的停止条件交负责人 |
