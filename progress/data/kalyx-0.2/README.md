# kalyx 0.2 的数据文件

本目录放 [kalyx 0.2 计划](../../../plans/kalyx-0.2.md) 中在 casxi-build 维护的数据文件：标注表、夹具去向表、差异清单，以及各开工记录冻结的长清单。它是数据文件目录，不是历史记录：文件不受 TS-19 的 8 KB 限制，随所属批次的记录 PR 合入，按 TS-03 不计入任务预算；开工记录与批次记录以“文件 @ 提交，共 N 项”链接它们（[组织原则](../../../plans/kalyx-0.2.md#组织原则)）。目录位置由 `kalyx/0.2/F00/T00` 的 [开工记录](../../history/kalyx/2026-11-08-f00-t00-start.md) 写定。

数据文件都是 UTF-8 的 TSV：制表符分列，第 1 行是表头，没有注释行与空行，空值写 `-`。字段中的反斜杠、制表符、换行、回车与其他控制字符按 kalyx `vectors/README.md` 的转义规则写（`\\`、`\t`、`\n`、`\r`、`\x` 加两位小写十六进制，值恰为 `-` 时写 `\-`）；`annotations.tsv` 的 `commands` 列是列表列，多于一项时各项以制表符连接后再转义，分隔符读作 `\t`，`cli-kinds.tsv` 的 `message` 列也按这一规则写。

| 文件 | 内容 | 列 | 维护 |
| --- | --- | --- | --- |
| [vector-sources.tsv](vector-sources.tsv) | 全量向量的来源、条数与数法，以及 kalyx 中导出物的文件名与列 | `source`、`location`、`object`、`sha256`、`count`、`method`、`kalyx_file`、`kalyx_columns` | `kalyx/0.2/F00/T00` 的开工记录冻结（D2 的分母），此后只减不增 |
| [fixture-destinations.tsv](fixture-destinations.tsv) | 冻结树 31 个夹具的去向表 | `fixture`、`rows`、`sha256`、`reader`、`group`、`destination` | 31 行由 `kalyx/0.2/F00/T00` 的开工记录冻结；`group` 为 `target` 的 14 行由同一任务的 D4 写目标全集的版本与代码 |
| [annotations.tsv](annotations.tsv) | 标注表：每条向量的旧功能编号、命令与目标全集代码 | `file`、`id`、`feature`、`commands`、`code`、`session` | `kalyx/0.2/F00/T00` D4 |
| [dispatch-commands.tsv](dispatch-commands.tsv) | 0.2 分派表命令清单 | `command`、`code`、`task` | `kalyx/0.2/F00/T00` D4 冻结 |
| [slices.tsv](slices.tsv) | 按代码的 0.2 切片清单：每个代码在每个向量文件中的行数 | `code`、`task`、`file`、`rows` | `kalyx/0.2/F00/T00` D4 冻结；各能力任务在开工记录中引用 |
| [cli-kinds.tsv](cli-kinds.tsv) | 单发 CLI 用例 `kind` 的判定依据：每个用例取的消息、所得种类、冻结树的种类、所用规则与决定它的消息模板在冻结树中的位置 | `id`、`status`、`message`、`outcome`、`frozen_kind`、`rule`、`sites` | `kalyx/0.2/F00/T00` D3，由导出运行写出，与 kalyx 的 `vectors/cli_cases.tsv` 同批冻结，此后不改 |
| [difference-categories.tsv](difference-categories.tsv) | 预登记的 9 个差异类别 | `category`、`name` | `kalyx/0.2/F00/T00` D3 |
| [differences.tsv](differences.tsv) | 差异清单 | `file`、`id`、`task`、`category`、`expected`、`observed`、`finding`、`acceptance` | 表头由 `kalyx/0.2/F00/T00` D3 写定；各能力任务按共用判据 CS 加行；`kalyx/0.2/F08/T00` D1 汇总并填 `acceptance` |
| [v00-t00-copy-list.tsv](v00-t00-copy-list.tsv) | 照抄清单：照抄基线的每个文件，以及 `formal.yml` 中不搬的段 | `path`、`category`、`blob`、`lines`、`level`、`reason`、`kalyx_path` | `kalyx/0.2/V00/T00` 的开工记录冻结（D1），此后只减不增 |
| [v00-t00-rewrites.tsv](v00-t00-rewrites.tsv) | 改写清单：照抄时的每处改写与合并 | `id`、`file`、`location`、`change`、`criterion`、`level` | `kalyx/0.2/V00/T00` 的开工记录冻结（D1），清单之外的改动按 TS-07 停止 |
| [v00-t01-spec-files.tsv](v00-t01-spec-files.tsv) | `kalyx/0.2/V00/T01` 的分母：冻结树 `verification/Casxi/Spec` @ `f2d2fba` 的 49 个文件 | `path`、`lines`、`blob`、`compile_order`、`spec_imports` | `kalyx/0.2/V00/T01` 的开工记录冻结（D1 的分母），此后只减不增 |
| [v00-t01-calibration.tsv](v00-t01-calibration.tsv) | `kalyx/0.2/V00/T01` D1 的逐文件校准结果：分母的 49 个文件各自的错误数、弃用警告数与消错改行数 | `path`、`lines`、`compile_order`、`blocked_runs`、`counted_run`、`errors`、`deprecated`、`fix_hunks`、`fix_lines` | `kalyx/0.2/V00/T01` D1 |
| [f00-t02-prototype-inputs.tsv](f00-t02-prototype-inputs.tsv) | `kalyx/0.2/F00/T02` D4 原型的输入清单 | `id`、`class`、`input`、`question` | `kalyx/0.2/F00/T02` 的开工记录冻结（D4 的分母），此后只减不增 |
| [f03-t00-operations.tsv](f03-t00-operations.tsv) | `kalyx/0.2/F03/T00` 的运算表：整数核与受 CD-03 牵动的有理数运算的定义域、位数界、计费、结果与存储（D2–D4） | `id`、`operation`、`domain`、`bits`、`charge`、`result`、`storage`、`criterion` | `kalyx/0.2/F03/T00` 的开工记录冻结，此后只减不增 |
| [f03-t00-tests.tsv](f03-t00-tests.tsv) | `kalyx/0.2/F03/T00` 的测试表：冻结树整数核的 23 个测试的去向、新增测试与受牵动的计费断言 | `id`、`kind`、`source`、`test`、`kalyx_file`、`criterion`、`note` | `kalyx/0.2/F03/T00` 的开工记录冻结，此后只减不增；受牵动断言的实改条数写入结案记录 |
| [f03-t00-witnesses.tsv](f03-t00-witnesses.tsv) | `kalyx/0.2/F03/T00` D4 的见证表：CAS-FIELD-001 版本 4 问题 3 的见证、冻结上限与按 kalyx 存储公式重算的上限 | `id`、`witness`、`source`、`call`、`expected`、`frozen_bits`、`frozen_nodes`、`frozen_bytes`、`counted`、`bits`、`nodes`、`bytes`、`other_limits`、`no_value`、`task` | `kalyx/0.2/F03/T00` 的开工记录冻结，此后只减不增 |
| [f03-t00-rb-inputs.tsv](f03-t00-rb-inputs.tsv) | `kalyx/0.2/F03/T00` D5 的代表输入（共用判据 RB） | `id`、`operation`、`input`、`expected`、`work`、`storage`、`note` | `kalyx/0.2/F03/T00` 的开工记录冻结，此后只减不增；`work` 写“实测”的项由批次记录填写 |
| [f03-t00-changes.tsv](f03-t00-changes.tsv) | `kalyx/0.2/F03/T00` 登记的行为变化 | `id`、`change`、`frozen`、`kalyx`、`registered`、`criterion` | `kalyx/0.2/F03/T00` 的开工记录冻结，此后只减不增 |
| [f03-t01-porting.tsv](f03-t01-porting.tsv) | `kalyx/0.2/F03/T01` 的搬运清单：冻结树性质测试工具及相关文件的逐项处置与 kalyx 中的位置 | `source`、`lines`、`item`、`disposition`、`kalyx`、`note` | `kalyx/0.2/F03/T01` 的开工记录冻结，此后只减不增 |
| [f03-t01-checks.tsv](f03-t01-checks.tsv) | `kalyx/0.2/F03/T01` 的检查清单：各检查组、所用的界、神谕、例数与测试名 | `id`、`criterion`、`group`、`bound`、`check`、`oracle`、`cases`、`source`、`test` | `kalyx/0.2/F03/T01` 的开工记录冻结，此后只减不增 |
| [f01-t01-slots.tsv](f01-t01-slots.tsv) | `kalyx/0.2/F01/T01` 的槽表：记录模式的 39 个槽与 4 个身份字段，各自在冻结树中的出处、填写的记录条数或豁免项与 0.2 的读者（D1、D2） | `id`、`item`、`slot`、`frozen`、`fill`、`reader`、`criterion`、`note` | `kalyx/0.2/F01/T01` 的开工记录冻结，此后只减不增 |
| [f01-t01-exemptions.tsv](f01-t01-exemptions.tsv) | `kalyx/0.2/F01/T01` D2 的豁免清单：15 个豁免槽所属的负责人决定 7 的组、承接版本、契约中的名称与目标全集代码 | `id`、`group`、`slot`、`version`、`name`、`code` | `kalyx/0.2/F01/T01` 的开工记录冻结，此后只减不增 |
| [f01-t01-identities.tsv](f01-t01-identities.tsv) | `kalyx/0.2/F01/T01` D1 的恒等式清单：入口名、陈述、类别、涉及的记录与施加它的任务 | `id`、`entry`、`statement`、`class`、`records`、`reader`、`source`、`note` | `kalyx/0.2/F01/T01` 的开工记录冻结，此后只减不增 |
| [f01-t01-tests.tsv](f01-t01-tests.tsv) | `kalyx/0.2/F01/T01` 的测试表：冻结树 `registry/tests.rs` 的 38 个测试的去向与新增测试 | `id`、`kind`、`source`、`test`、`kalyx_file`、`criterion`、`note` | `kalyx/0.2/F01/T01` 的开工记录冻结，此后只减不增 |
| [f01-t02-operations.tsv](f01-t02-operations.tsv) | `kalyx/0.2/F01/T02` 的运算表：`Evidence`、`Truth` 的组合运算、规则与出处（D1、D2） | `id`、`type`、`operation`、`rule`、`criterion`、`source` | `kalyx/0.2/F01/T02` 的开工记录冻结，此后只减不增 |
| [f01-t02-tests.tsv](f01-t02-tests.tsv) | `kalyx/0.2/F01/T02` 的测试表：产生各变体的测试、`compile_fail` 文档测试与 D2 的负例 | `id`、`criterion`、`kind`、`test`、`place`、`check` | `kalyx/0.2/F01/T02` 的开工记录冻结，此后只减不增 |
| [f01-t02-conventions.tsv](f01-t02-conventions.tsv) | `kalyx/0.2/F01/T02` D3 的约定表：`public-api.md` 新写两条的编号、标题、锚点、冻结树反例与正文要点 | `id`、`criterion`、`number`、`title`、`anchor`、`counterexample`、`shows`、`rule` | `kalyx/0.2/F01/T02` 的开工记录冻结，此后只减不增 |
| [f01-t02-cd15.tsv](f01-t02-cd15.tsv) | CD-15 的入口清单：接口约定第 17 条（严格读法）下不合规的已有公开入口，各自的量、写定的定义、文档出处、其他定义与 kalyx 契约中加交叉引用的规则 | `id`、`entry`、`quantity`、`definition`、`documented`、`alternatives`、`contract_rule`、`note` | `kalyx/0.2/F01/T02` 按负责人 2026-11-12 的决定普查 kalyx 已有的公开入口写定；以后的任务交付同型入口时在各自开工时回显或在此加行 |

- `fixture-destinations.tsv` 的 `group`：`0.2` 写取用它的 0.2 任务，`0.1` 写 0.1 已随精确数搬运，`target` 写目标全集的版本与代码。`rows` 是冻结树上的数据行数，不计 `#` 开头的行，也不计不以 `#` 开头的表头行（只有 `functions.tsv` 有）；`sha256` 是 `git show f2d2fba:<路径>` 输出的 SHA-256；`reader` 是冻结树的 `src`、`tests`、`benches`、`xtask` 中写出路径 `fixtures/<文件名>` 的文件（`git grep -l -F`），没有的写 `-`（基准测试经命令行参数读取的不在其中）。
- `annotations.tsv` 的 `file` 是 kalyx 的 `vectors/<文件名>`，`id` 是该文件的 `id` 列，两列合为连接键，每条向量恰好一行；`feature` 取冻结树 `docs/features/**/*.md` 的 50 个 `id` 之一；`commands` 列出该行运行的冻结命令：CLI 用例与终端会话的行由参数与输入推出、按首次运行的次序去重，集成测试的行取 `integration_tests.tsv` 的 `commands`，库观察与 `root_calls.tsv` 的行只有该运算或请求对应的冻结命令（如 `fexpr`、`f-diff`），这些行不经冻结二进制执行。
- 0.1 的多项式展开与求导写代码 `X1`（0.1 阶段计划称 $\mathbb{Q}[x]$ 类型为“X1 的第一个切片”）：库观察中输入在 0.1 文法下表示 $\mathbb{Q}[x]$ 多项式的 `expand` 行（8 个输入），以及 0.1 命令 `expand`、`diff` 的 CLI 用例；库观察其余的 `expand` 行写 `B1`。0.1 已交付的其余行保留各自的 `BC-*` 代码。这些行在 `slices.tsv` 中 `task` 写 `-`。
- `slices.tsv` 中 `task` 不为 `-` 的行就是 0.2 切片清单；`task` 为 `-` 的是依赖会话的行、后续版本代码的行、0.1 已交付的行与库观察的 `expand` 行。
- `cli-kinds.tsv` 每个 CLI 用例一行，`outcome` 与 kalyx `cli_cases.tsv` 的 `kind` 相同；`rule` 是导出工具的规则编号 `R0`–`R7`，对应 kalyx `vectors/README.md` 的规则 1–6（R0→1，R1→2，R2→3，R3→4，R4、R5→5，R6、R7→6），`R5` 可带 `+shadowed:<种类>`（被更具体的模板盖过的种类）；`frozen_kind` 是冻结树的种类，没有的写 `-`；`sites` 是决定种类的消息模板的位置 `src/<路径>:<行>`，多个位置以空格分隔，没有的写 `-`。
- `annotations.tsv` 中 `session` 为 `yes` 的行依赖会话，不进 0.2 切片（共用判据 CS）。
- `differences.tsv` 的 `category` 取 `difference-categories.tsv` 的编号；映射不了的条目写 `-`，`finding` 写发现编号。
- 按规则定为 `c5` 的行不逐行写入 `differences.tsv`：库观察中未取消、预算既不是 0 也不是全额的行，`--work N` 的 N 不为 0 的 CLI 用例，以及正预算内的终端会话行。它们的结果依赖冻结树的工作量计数，按规则归 `c5`，以条数预登记在 [`kalyx/0.2/F00/T00` 批 2 的记录](../../history/kalyx/2026-11-10-f00-t00-batch2.md) 中。
- `difference-categories.tsv` 的 `name` 是任务行 D3 所列类别的简写，次序与编号 `c1`–`c9` 由开工记录 D3 冻结；`c1` 即负责人决定 8 中批量接受的一类。
- `v00-t00-copy-list.tsv` 的 `category` 取门本体、编译闭包、运行闭包、`subset` 步骤或排除，`level` 取级 1 逐字、级 1 改名、级 2 改写或级 2 合并（排除项写 `-`）；不搬的段在 `path` 中写作 `<文件>:<起行>-<止行>`。改写清单的行号以照抄基线计，kalyx 的文件以 `f9ca441` 计。
- `v00-t01-calibration.tsv` 的 `path`、`lines` 与 `compile_order` 同 `v00-t01-spec-files.tsv`；`blocked_runs` 是该文件导入受阻的轮数，`counted_run` 是计数所取的一轮（`p1`–`p4`，即第一次未受阻的一轮），`errors`、`deprecated` 是该轮中该文件自身的错误数与弃用警告数；`fix_hunks`、`fix_lines` 按 `git diff -U0` 比较冻结的文件与消错后的副本，每个 hunk 取删行数与增行数的较大者相加。
- `f01-t01-*.tsv` 中冻结树的路径以 `cas-project@f2d2fba26cbf09474e6df8e59650014ae58dec78` 为根：`slots` 的 `frozen`、`identities` 的 `source` 与 `tests` 的 `source` 都写冻结树全路径；`note` 中的“冻结契约 :N”指冻结树 `docs/domains/cross-cutting/function-registry/contract.md` 的第 N 行，“tests.rs:N”指冻结树 `src/symbolic/functions/registry/tests.rs` 的第 N 行。“ADR-0037 :N”指本仓库 [ADR-0037](../../../docs/decisions/0037-kalyx-term-core-extension-and-algebraic-numbers.md) 的第 N 行；以 `kalyx` 开头的路径以 kalyx@`28738af` 计。
- `f01-t01-slots.tsv`：`I01`–`I04` 是身份字段，`S01`–`S39` 是槽。D1 的槽清单由这 39 个槽与 `f01-t01-identities.tsv` 的 10 条恒等式组成。`item` 按冻结契约的分组与 `kalyx/0.2/F02/T05` D3 的写法，任务行 D1 列在割线一类的共轭对称、零点与极点、未定义点在此归“特殊值与对称”（冻结契约 :333–343），槽本身不变。`frozen` 写冻结树代码中的字段（行号与字段名），标“新增”的写冻结契约中的槽行，冻结树代码中没有这一字段：冻结树 `FunctionItems`（`src/symbolic/functions/registry.rs:586–649`）的 23 个字段沿用 22 个，`singular` 拆为 S22、S23，新增 15 个。冻结契约“其他字段”表的第 5 行 Source（:630，DLMF 出处）不设槽，写在契约正文。`fill` 是填写的记录条数（满为 11），豁免槽写“豁免”加豁免表的编号。每个槽的枚举另有一个专设的空变体，只出现在豁免槽与 S21 中 `asin`、`acos`、`atan` 三格；“无”“无割线”“单值”“无极点”与空集区域都是普通的值。`reader` 是 0.2 中读该槽的任务，豁免槽写 `-`。
- `f01-t01-exemptions.tsv`：`group` 是负责人决定 7 的四组之一（1 数值槽与 binary64 入口槽，2 连接规则槽，3 无穷远行为与分支点展开槽，4 输出名槽与量纲角度槽）；`name` 是契约中的名称；`code` 是目标全集代码，只写在 casxi-build。
- `f01-t01-identities.tsv`：`class` 取无条件、需假设、保留左侧定义域三类；`records` 是该条涉及的记录，11 个函数各在至少 1 条中；`reader` 是施加该条的任务。
- `f01-t01-tests.tsv`：`kind` 取 `carried`（带入，含改名与改写）、`not-carried-f64`（以 f64 与平台数学库为预言机，不带入，即任务行 D3 的 N 个）、`not-carried-other`（所测为本任务不搬的代码或豁免槽的数据，不带入）与 `new`；不带入的 `kalyx_file` 写 `PORTING.md`，`note` 写理由与去向（具名任务的判据，或目标全集的版本与代码）。
