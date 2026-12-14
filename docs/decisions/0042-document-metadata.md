---
kind: adr
date: 2026-11-12
status: accepted
projects: [build, krepi, kalyx, kosmo, kyto]
relations:
  - {type: revises, adr: ADR-0016, part: "决策 1 采用的 TS-09"}
  - {type: applies, adr: ADR-0016, part: "决策 5 的 TS-15"}
  - {type: consistent-with, adr: ADR-0011, part: "决策 1"}
  - {type: consistent-with, adr: ADR-0001}
  - {type: consistent-with, adr: ADR-0002}
---

# ADR-0042：casxi-build 文档的 YAML 头元数据与 casxi-atlas

- 日期：2026-11-12（America/Los_Angeles）；负责人的要求与决定作于 2026-11-11。
- 编号：0042。krepi、kalyx、kosmo 与 kyto 共用本仓库 `docs/decisions/` 的编号，检查脚本要求连续。写作时 main（`c7bdb98`，#336 的合并提交）上最后一号是 0040（[ADR-0040](0040-krepi-child-initial-capabilities.md)）；0041 由 kyto 的长期规划占用（当时 worktree `kyto-long-term-plan` 中的草稿写明 0041 已告知 krepi 会话由 kyto 占用、krepi 的 ADR 自 0042 起），已于 2026-11-12 经 #339 合入 main（[ADR-0041](0041-kyto-long-term-plan.md)），所以本 ADR 取 0042。开 PR 与合并前再查一次（含在途 PR），先合并者取号：krepi 的 ADR 先占 0042 时本 ADR 顺延，同一 PR 替换全部引用，包括 YAML 头、检查脚本的常量与维护记录。
- 状态：已采纳（经负责人批准后合并）。各条的标注有三种：“负责人已定”的直接来自下列依据中的回答，写明题号；“规则推出”的由回答按现行规则或先例推出；“设计定，随本 ADR 审阅”的是起草时在回答之内自定、没有单独提问的取舍（决策 2、6、7、10、11，以及决策 3、4、5、8、13–17 中注明的部分），多数照 casxi-atlas 的字段草案（依据 5），负责人批准本 ADR 即接受，也可以逐条否决；负责人 2026-11-12 以“按草案批准”接受了这些条目（依据第 3 批第 1 题），并批准合并（依据第 4 批）：合并之前提出的在合并之前改写，合并之后提出的以新的 ADR 改写。规则以 [文档元数据](../governance/metadata.md) 为准，TS-09 以 [任务边界与防扩张规则](../governance/task-scoping.md#开工与执行) 为准；落地过程见 [维护记录](../../progress/history/maintenance/2026-11-12-document-metadata.md)。
- 后续变更：2026-11-17 [ADR-0054](0054-koine-project.md) 修订决策 17：casxi-atlas 整仓归入 Project koine，并入 koine 仓库（`casxi-lab/koine`，由本仓库转移改名）的 `atlas/` 目录后归档，开发计入 koine 的任务与预算；部署仍按决策 18，生成的数据仍不写回文档。ADR-0054 同时写下复核条件中两条的结论：“casxi-atlas 建立远端或公开任何部分”的结论即上述修订；“casxi-build 加 CI”由负责人决定加，起步为不含抽取器的必过检查，执行在 `koine/0.1/A00/T00`。ADR-0054 另扩展决策 6、11 的位置清单，加 koine 的历史记录目录。YAML 头扩到研究、架构、治理与产品文档的方向由负责人定下，决策 6、11、13 的相应修订由 `koine/0.1/G00/T01` 的 ADR 承担。正文不改。 2026-11-18 [ADR-0056](0056-koine-context-and-assignees.md) 修订决策 16：发现登记在“建议归属”之后加第七列“承接任务”，“以完整编号写承接任务”一句由这一列承担，“建议归属”照旧写文字；同时扩展决策 7，加开工记录 `context` 键的条目与锚点的写法。正文不改。 2026-11-18 [ADR-0057](0057-koine-document-fields.md) 修订决策 6、11、13：YAML 头的位置与种类加研究、架构、治理与产品文档（类别表中这四类、冻结清单之外的文件，`kind` 为类别键）；“哪里必需”加这四类中加入日期不早于 `FOUR_KINDS_FROM` 与还没有提交的文件；回填加第五项“研究、架构、治理与产品文档”，由 `koine/0.1/C00/T01` 执行。“不采纳的方案”中“同时回填 `docs/research/`”一条已由负责人在 ADR-0054 的第 1 批第 3 题推翻。正文不改。 2026-12-01 [ADR-0074](0074-koine-data-layer.md) 改变决策 17 的读法：页上受检的镜像（里程碑行、“下一步”、状态页上的发现计数、状态行中的勾选复述，可由写入工具起草、CI 核对与源事实相等、抽取器不从中读事实）是“不写回”明列的例外；正文不改。 2026-12-03 [ADR-0076](0076-koine-ledger-task-board.md) 修订决策 17：生成的数据不写回 main，例外是同一仓库的 `ledger` 分支，保存台账事件（权威事实的持久副本）与标明派生的快照；改变决策 3 的读法：“任务的当前状态（以状态页为准）”读作各项目切换到台账之后以台账为准；补充决策 18：atlas 卷从此持有权威数据，备份核对与恢复演练在 homelab-build 与阶段门中做。正文不改。 2026-12-05 [ADR-0082](0082-koine-findings-ledger.md) 修订决策 16：发现登记的表只对各项目切换到台账之前的状态页适用，切换之后发现的状态、承接任务等是台账中发现的属性，当前阶段状态页的两节为指向。正文不改。 2026-12-08 [ADR-0086](0086-koine-single-gate.md) 修订决策 1、4、9、10：仓库根的 Python 检查退役（`scripts/` 与 `requirements.txt` 删去，不建 `.venv`），YAML 头由抽取器的解析层按 YAML 1.2 读、由抽取器的诊断检查（`atlas/extractor/sources/front-matter.ts`），解析包由 `atlas/package-lock.json` 锁定；改变其余决策中“检查脚本”的读法：泛称的“检查脚本”读作抽取器的诊断与它的测试。正文不改。 2026-12-13 负责人定清理 koine 0.1–0.3 状态页已登的操作性回答（OD-D532、OD-D534，[维护记录](../../progress/history/maintenance/2026-12-13-od-d532-cleanup.md)）；本次清理给决策 16“不在导言中写一句话”加一个例外：koine 0.1–0.3 的“已决定”表删去操作性回答的行，各页导言后一段列出清掉的号，号与回答文件的对照表在 `progress/data/koine-0.3/od-d532-cleared.tsv`。正文不改。
- 依据：负责人 2026-11-11 至 11-12 在协调会话中的要求与以结构化问题作出的决定（下文“第 n 批第 m 题”按提问次序编号；标签照提问工具中负责人所选选项的原文录，“(Recommended)”是工具中推荐项的标记，照原样保留）：
  1. 要求（原话，原文分行，此处连写）：“Casxi 项目可视化可持续化追踪：之前我只做了 ~/Documents/Repository/projects/calculator/artifacts/roadmap-timeline-2026-11-11/version-timeline.jsx 这个交互页面用于追踪 casxi 项目的依赖关系、时间线、任务进度等等，然而以下问题：1. 每次都要根据一系列 PR、ADR、文档变更和会话上下文等来对信息进行更新，而不能直接根据结构化的元数据来生成 2. 内容聚合度、整合度不够高，例如ADR、文档、版本、里程碑、任务、发现和决定没有相互关联在一起，还做不到通过点击卡片或链接进入更深层状态查看和原始文档查看 3. 可视化不够直观和详细，例如版本没任务之间的依赖未有可视化，里程碑的依赖可视化是表格而不是交互图表 此外还有一些小问题，例如交互不够 fancy、页面和手机适配不好、变化与时间线页面较为固定无法选定指定周期查看等等 能不能帮我做一个这样的全新的网站，来实现整个项目的全局追踪和微观探索呢？”
  2. 要求（原话）：“例如我想知道某任务创建了哪些 PR、ADR和其他artifacts，登记了哪些发现，每批标记完成了哪些目标，详细的目标列表是什么，这些内容虽然在批记录里有，但不够结构化，没办法统一解析”
  3. 第 1 批：第 1 题（新网站（生成器加前端）放在哪里？）“新建本地私有库 (Recommended)”；第 2 题（“结构化元数据”从哪里来？）负责人自填：“从现有文档推导、并补写/改写到现有文档中，以后的新文档应遵循拥有结构化信息的模板”；第 3 题（手机和其他设备怎么访问这个网站？）“部署到 homelab”；第 4 题（冻结或归档的旧项目（casxi-system、casxi-cas、kyma）收录到什么程度？）“作为冻结节点加链接 (Recommended)”。
  4. 第 2 批：第 1 题（结构化元数据用什么格式写进 casxi-build 文档？）“YAML 头，锁定 PyYAML”（**不是推荐项**；推荐“YAML 头，受限语法”）；第 2 题（批记录加了 YAML 头之后，TS-09 的“第一行写本批勾选”怎么读？）“改为 YAML 头后的第一行 (Recommended)”；第 3 题（哪些现有文档要回填结构化信息？（多选））“40 份 ADR (Recommended)”“现行项目历史与提案 (Recommended)”“版本表加跨项目列 (Recommended)”“状态页登记表结构”；第 4 题（网站发布到 homelab 的哪里？）“独立服务加 authentik 登录”（**不是推荐项**；推荐“artifacts 架，完整内容”）。回填的 PR 上限按选项说明：ADR 1 个 PR，现行项目历史与提案 ≤3 个 PR，版本表 1 个 PR，状态页登记表未写上限。
  5. 第 3 批（2026-11-12）：第 1 题（ADR-0042 草案里标为“设计定”的条目（见上文）怎么处理？）“按草案批准 (Recommended)”；第 2 题（状态页上已经删掉的旧发现（如 krepi 约 41 条已处置的 KD），回填时要不要恢复到新的“已处置”子表？）“不恢复，网站从 git 还原 (Recommended)”。同批另两题属 homelab 的部署，记在 homelab-build 的 casxi-atlas 专项。
  6. 第 4 批（2026-11-12）：第 1 题（casxi-build PR #342（ADR-0042 文档元数据）怎么处理？）“批准合并 (Recommended)”。
  7. 原话与所选在项目组工件目录 `/Volumes/Repository/projects/calculator/artifacts/casxi-atlas-2026-11-11/decisions.md`（不入库）；各选项的原文说明只在当时的会话中。提问之前的调查在同一工件目录的 `casxi-atlas-survey/` 中：`governance.md`（检查脚本的确切行为、落地顺序与风险）、`adrs.md`（ADR 的状态、后续变更、关系与决策结构）与 `history.md`（历史记录的种类、模板与改写规则）；字段的设计草案是 casxi-atlas 仓库的 `docs/metadata-schema.md`。上列题中，第 2 批第 1、4 题不是推荐项；第 1 批第 2 题为负责人自填；第 1 批第 3 题与第 2 批第 3 题的“状态页登记表结构”一项所选不带推荐标记，工件没有写这两题的推荐项是哪一个；其余各题（含第 3、4 批）都取推荐项。
- 关系：
  - **修订 [ADR-0016](0016-system-task-scoping.md) 决策 1 采用的 TS-09。** 批次记录的判据行从“第一行”改为 YAML 头之后的第一行，并写进 YAML 头（决策 8）；TS-09 的其余部分与其他 TS 条文不变。TS 规则经 [ADR-0017](0017-krepi-refoundation.md)、[ADR-0024](0024-kalyx-refoundation.md) 决策 7、[ADR-0030](0030-kosmo-project.md) 决策 2 与 [ADR-0031](0031-kyma-kyto-hardware-line.md) 决策 12 扩到 krepi、kalyx、kosmo 与 kyto，修订后的 TS-09 同样适用于这四个项目（规则推出）。
  - **按 ADR-0016 决策 5 的 TS-15 安排回填。** 回填现有文档属于 TS-15 所说的统一改写，按它的做法转写成具名文件清单加 PR 上限，由负责人确认（决策 13、14）。
  - **与 [ADR-0011](0011-cas-documentation-and-testing-conventions.md) 决策 1 同向。** ADR-0011 让 casxi-cas 的功能文档带受检的元数据、由工具生成目录；本 ADR 对 casxi-build 的文档做同类的事。ADR-0011 只适用于冻结的 casxi-cas，不改。
  - **与 [ADR-0001](0001-multi-repository.md) 和 [ADR-0002](0002-casxi-name.md) 一致（规则推出）。** 生成器与网站是独立的仓库，casxi-build 只保存文档、规则与检查；部署归 ADR-0001 参考的 homelab-build（决策 17、18）。casxi-atlas 不在 casxi-lab 下，沿用 ADR-0002 的 `casxi-` 前缀（[ADR-0017](0017-krepi-refoundation.md) 决策 3 只对 casxi-lab 下的仓库改为产品名）。
  - 本 PR 改写 README 与 CONTRIBUTING 中“检查脚本没有第三方依赖”的说法（决策 4），以及 TS-09 在 AGENTS 与 CONTRIBUTING 中的复述（决策 8）；这些不是 ADR。上列 ADR 的正文不改；ADR-0016 页首的“后续变更”注记不随本 PR 加入，由 ADR 的回填 PR 加（决策 14），在此之前检查脚本对缺少的注记给出警告。本 PR 不改任何既有的 ADR 与历史记录。
- 基线：casxi-build main@`c7bdb98`（写作时本 ADR 所在分支的基点；开 PR 前变基到 main@`6e086b3`，#341 的合并提交，其间合入 ADR-0041）；casxi-atlas 本地 main@`e5e2145`（没有远端；字段草案 `docs/metadata-schema.md` 在 `1664344` 加入，之后未改）。本 ADR 与同一 PR 不改 casxi-atlas，也不改 krepi、kalyx、kosmo、kyto 的仓库。
- 公开性：本 ADR、casxi-build 与 casxi-atlas 都是私有的；网站只在 authentik 登录之后可见（决策 18）。YAML 头与生成的数据可以写私有仓库名与路径，不写进公开仓库；公开仓库的文档照旧按 [krepi 交付计划](../../plans/krepi.md#项目边界) 的“文档语言与角度”一条。

## 背景

1. **要从结构化的数据生成，而不是逐次手工更新。** 负责人现用的时间线页面要按 PR、ADR、文档变更与会话上下文手工更新，ADR、版本、里程碑、任务、发现与决定之间没有关联，也不能从卡片进入原始文档（依据 1、2）。这些事实散在 ADR 的页首条目、历史记录的标题与正文、状态页与计划的表中，写法不统一。
2. **现有的写法（调查，依据 5）。** 40 份 ADR 都有页首条目，标签有 16 种，“状态”是自由文字，“关系”与“后续变更”的动词与否定都写在正文中；被后来的 ADR 修订或取代的 ADR 中，有 8 份没有“后续变更”注记。514 份历史记录中只有 116 份的标题以日期开头；批次记录的判据行 28 份在第 1 行（标题之前），63 份在第 3 行（标题之后）。模板只有开工、步骤、联合验收、规格审查与功能提案五种，批次、关闭、停止、计划变更与 ADR 都没有模板；开工记录模板仍写“system@待填写”，联合验收模板仍写 system、cas、ui。
3. **检查脚本的现状。** `scripts/check-docs.py` 只用标准库：标题计数、数学式、链接、表宽与编号引用都在原文上做，ADR-0008 与 ADR-0009 要求文件以 `# ADR-000N：` 开头；文件开头加 YAML 头时，除这两份与 0008 的历史入口外都能通过，而 YAML 的注释行会被当作第二个标题，`$` 会被数学式检查拒绝。casxi-build 没有 CI，检查靠各会话在本地运行（AGENTS 第 27 行）。
4. **并行的会话。** 多个会话同时在各自的 worktree 中写记录与计划；在途的分支变基到要求 YAML 头的 main 之后会失败，所以要求只对以后的文件生效，现有文件按负责人确认的清单回填。

## 决策

### 格式与依赖

1. **YAML 头（负责人已定，第 2 批第 1 题“YAML 头，锁定 PyYAML”）。** 结构化元数据写在文件开头的 YAML 头中：第 1 行是 `---`，到下一个恰为 `---` 的行结束，之前不能有任何内容（没有 BOM，没有空行）；之后空一行，再写标题（批次一类的记录先写判据行，决策 8）。内容用 PyYAML 的安全加载解析，结果必须是映射，重复的键是错误；`kind` 必填，决定适用的字段表，字段表之外的键是错误。没有 YAML 头的文件在不要求它的位置照旧有效（决策 11）。
2. **块内只写数据（设计定，随本 ADR 审阅）。** 键是 ASCII 的 `snake_case`。不加引号的值只能是 ASCII 记号（编号、引用、路径、日期、整数与 `true`），其余字符串（中文、含空格的文字）用双引号；列表用流式或块式；流式映射只用在字段表允许的键上。不用锚点、别名、标签、指令、多文档、注释、块标量、单引号与嵌套的块映射；不写 `$`、反引号与 Markdown 链接。理由：GitHub 把 YAML 头显示为表，其中的链接不能点，说明文字放在正文；块内只有数据，读取器不必处理排版。
3. **不重复正文与 git 已有的事实（规则推出，AGENTS 第 8 行“每类事实只维护一个权威位置”）。** YAML 头不写 ADR 的编号与标题（以文件名与标题为准）、记录所属的项目（以目录为准）、任务的当前状态（以状态页为准），也不写加入该文件的 casxi-build PR、合并提交、合并时间与以后的修改（由读取器从 git 得到）。少数值与正文中的文字重复，检查脚本核对两者一致：ADR 的 `date` 等于“日期”一条的第一个日期，记录的 `date` 等于文件名的日期，判据行与 `criteria_checked` 或 `criteria_unchecked` 一致。ADR 的 `status` 是“状态”一条的枚举形式，取代或部分取代一份 ADR 的 PR 同时改它的 `status` 并加“后续变更”注记（设计定）。
4. **锁定 PyYAML（负责人已定，同一题；平台的取舍与升级规则为设计定）。** 本仓库根目录的 `requirements.txt` 锁定 `PyYAML==6.0.3`，带源码包与以下 wheel 的 SHA-256：CPython 3.14 的 macOS arm64（本机），CPython 3.12 与 3.14 的 Linux aarch64 与 x86_64（ubuntu-24.04 的系统 Python 是 3.12）；哈希取自 PyPI 的发布数据。按 AGENTS 第 22 行装进本仓库自己的 `.venv`（规则推出）：`.venv/bin/python -m pip install --require-hashes -r requirements.txt`，每个 worktree 各装一次。只有 YAML 头的检查用 PyYAML，其余脚本仍只用标准库；PyYAML 没装而仓库中有 YAML 头时，检查失败并给出这条安装命令。升级时版本与全部哈希在同一个 PR 中改，检查通过后合并。README 与 CONTRIBUTING 中“检查脚本仅使用 Python 标准库、没有第三方依赖”的说法随本 PR 改写（规则推出）。

### 规则页、模板与检查

5. **字段表只在一页（规则推出，CONTRIBUTING 的信息归属：规则在 `docs/governance/`）。** 块的写法、引用的写法、各种类的字段表、哪里必需与示例写在 [文档元数据](../governance/metadata.md)，[跟踪约定](../governance/tracking.md#文档元数据) 末尾加一小节链接它；模板与检查脚本照它实现。casxi-atlas 的字段草案只是设计输入，本 ADR 合并之后以中文规则页为准，casxi-atlas 读它（规则推出）。以后增改种类、键或枚举值，在同一个 PR 中改规则页、模板、检查脚本与测试，写一份维护记录，不另写 ADR；改变本 ADR 的决策（格式、解析器、判据行、哪里必需、回填清单）另写 ADR（设计定）。
6. **种类与位置（设计定，随本 ADR 审阅；位置的排除为规则推出）。** ADR 的 `kind` 是 `adr`，提案是 `proposal`；历史记录按记录的种类取 `start`、`batch`、`close`、`stop`、`decision`、`plan-change`、`owner-pause`、`founding`、`instantiation`、`checkpoint`、`sample`、`maintenance`、`review`、`reply`、`directive`、`step` 与 `integration` 之一，`maintenance` 只用在 `progress/history/maintenance/`，其他种类只用在项目目录。YAML 头只出现在 ADR（不含 0008 的历史入口）、`docs/proposals/` 中 `cas-*.md` 以外的提案、`progress/history/` 下 krepi、kalyx、kosmo、kyto、kyma 与 maintenance 目录中以日期开头的记录，以及模板（不含冻结的 `cas-proposal-record.md`）中；其他位置出现即是错误。冻结的计划与状态归档、System 与 CAS 的历史记录、路线图记录、Linear 登记与 CAS 提案记录不加（规则推出：AGENTS 第 6、7 行，归档“不再新增或修改”）；计划与状态页的结构化数据写在表中，不用 YAML 头（决策 15、16）。
7. **引用的写法（设计定，随本 ADR 审阅）。** 任务与里程碑写完整编号，须在阶段计划中有定义，取消的编号只在历史记录与 ADR 中可用；判据写作“任务编号 `#` Dn”；ADR 写作 `ADR-` 加四位编号，须存在；发现、负责人决定项与稳定提案 ID 按现有的格式；PR 写作“仓库键 `#` 编号”，提交写作“仓库键 `@` 7–40 位提交号”；其他仓库的文件写作“仓库键 `@` 提交号 `:` 路径”或“仓库键 `:` 路径”，casxi-build 的文件写仓库内的路径，须存在；日期按 America/Los_Angeles 写 `YYYY-MM-DD`。仓库键是 casxi-build、krepi、kalyx、kosmo、kyto、kamp、krino、kyklo、kyma、ktema、casxi-cas、casxi-system 与 casxi-atlas。归档的 system/… 与 cas/… 编号、作废的 kyma/… 编号只在现有检查已允许的位置可用。
8. **判据行（负责人已定，第 2 批第 2 题“改为 YAML 头后的第一行 (Recommended)”；镜像与核对为设计定）。** TS-09 改为：批次记录（含关闭、停止与决策记录）在 YAML 头之后的第一行写“本批勾选：Dk”或“本批未勾选（第 n 次）”，与 YAML 头之间空一行，之后空一行再写标题；YAML 头的 `criteria_checked` 列出同样的判据键，或 `criteria_unchecked` 写同一个 n，检查脚本核对两者一致。本 ADR 之前写成、还没有回填的记录照原样（判据行在文件第 1 行或标题之后）。TS-09 在 [AGENTS](../../AGENTS.md) 与 [CONTRIBUTING](../../CONTRIBUTING.md) 中的复述随本 PR 改写（规则推出）。
9. **check-docs 先去掉 YAML 头（规则推出，由背景 3 与决策 1 推出）。** `scripts/check-docs.py` 在标题计数、数学式、链接、表宽与编号引用的检查之前，把 YAML 头的各行换成空行，正文的行号不变；ADR-0008 与 ADR-0009 可以带 YAML 头，0008 的历史入口不能带，内容仍须逐字节相同；行尾空格的检查仍覆盖 YAML 头。块本身由决策 10 的检查负责。
10. **YAML 头的检查（设计定，随本 ADR 审阅）。** 新增 `scripts/check_metadata.py`，在 check-docs 的检查链中运行：核对块的写法（决策 1、2）、种类与位置（决策 6）、键与必填键、值的形状与枚举、引用（决策 7）、YAML 头之后的版式与判据行（决策 8），以及决策 3 的一致性；修订、取代、部分取代或改变读法的关系，被关系的 ADR 须有提到本 ADR 的“后续变更”注记，ADR 回填之前给出警告，回填之后是错误（决策 14）。模板只核对键与版式，值是占位，看起来像具体编号、引用或日期的值是错误。测试在 `scripts/test_check_metadata.py`，用法写进 CONTRIBUTING。
11. **哪里必需（设计定，随本 ADR 审阅；以次日与清单为界由背景 4 推出）。** 有 YAML 头的文件都按本 ADR 检查；以下文件必须有：
    - 编号不小于本 ADR 的 ADR（本 ADR 是第一份）；
    - `progress/history/` 下 krepi、kalyx、kosmo、kyto 与 maintenance 目录中，文件名日期不早于本 ADR 合并日次日的记录；
    - 本 ADR 合并时 main 上还没有的提案（`cas-*.md` 除外）；
    - 模板（`cas-proposal-record.md` 除外）。

    合并日的次日与合并时已有提案的清单是检查脚本中的常量（`REQUIRED_FROM` 与 `PROPOSALS_WITHOUT_METADATA`），合并前按实际改定；用次日与清单而不用合并当日，是为了不让其他会话当天已写或在途的记录在变基之后失败。kyma 的记录可以带，不要求。其余位置与回填之前的现有文件：有就检查，没有不报错；每个回填 PR 把要求扩到它所回填的文件（决策 14）。
12. **模板（负责人已定，第 1 批第 2 题负责人自填的“以后的新文档应遵循拥有结构化信息的模板”）。** 新增 [ADR 模板](../../templates/adr.md)、[批次记录模板](../../templates/batch-record.md)（批次、关闭、停止与决策记录共用）与 [计划变更记录模板](../../templates/plan-change-record.md)（负责人暂停也用它）；[开工记录](../../templates/task-start.md)、[步骤记录](../../templates/step-record.md)、[规格审查](../../templates/krepi-spec-review.md)、[功能提案](../../templates/feature-proposal.md) 与 [联合验收](../../templates/integration-record.md) 模板加 YAML 头。同时改掉模板中冻结之前的说法（规则推出）：开工记录模板的基线一行改为实现仓库与 casxi-build，步骤记录与联合验收模板的示例编号与项目改为 krepi、kalyx、kosmo 与 kyto。模板的页首条目与章节不变。

### 回填

13. **回填的清单与上限（负责人已定，第 2 批第 3 题；ADR 清单的增补为规则推出，状态页一项的上限为设计定）。** 回填分四项，各自独立成 PR，按 TS-15 的做法以具名清单与上限写定：
    - **ADR**：ADR-0001–ADR-0041（41 份，不含 0008 的历史入口；ADR-0041 由 #339 合入，没有 YAML 头），加上在本 ADR 之前合并、没有 YAML 头的其他 ADR；1 个 PR；
    - **现行项目的历史记录与提案**：`progress/history/` 下 krepi、kalyx、kosmo、kyto、kyma 与 maintenance 目录中，文件名日期早于 `REQUIRED_FROM` 的记录，以及 `docs/proposals/` 中 `cas-*.md` 以外的提案；不超过 3 个 PR；
    - **版本表**：[krepi 交付计划](../../plans/krepi.md) 的阶段表、[kalyx 交付计划](../../plans/kalyx.md) 与 [kyto 交付计划](../../plans/kyto.md) 的版本表加“配对与外部前提”一列（决策 15）；1 个 PR；
    - **状态页的登记表**：四个阶段状态页的发现登记与待负责人决定改为决策 16 的结构；负责人的回答没有写上限，本 ADR 提议 1 个 PR，负责人批准本 ADR 即接受（设计定）。
14. **回填的做法（规则推出，由 TS-15、TS-05 与第 1 批第 2 题推出；顺序与时段为设计定）。** 每个回填 PR：
    - 值由 casxi-atlas 的抽取器从现有正文、表与 git 历史生成；抽取器不能确定的值（例如关系的类型、ADR 的 `status`、记录的主任务、判据行缺少的次数）先以提问工具问负责人，推荐项在前，回答之前不写；
    - 正文不改，只有两处例外：ADR 的回填 PR 给被后来的 ADR 修订、取代、部分取代或改变读法而缺少注记的 ADR 加“后续变更”注记（含 ADR-0016 的一条，“关系”一节）；历史记录的回填 PR 把批次、关闭、停止与决策记录的判据行移到 YAML 头之后的第一行，文字不变。不顺带改链接、记号或措辞；
    - 只在文件开头插入 YAML 头，合并前变基并运行检查；把检查脚本的要求扩到所回填的文件（ADR 的回填把要求扩到全部 ADR，并把缺少注记的警告改为错误；提案的回填删去 `PROPOSALS_WITHOUT_METADATA`）；写一份维护记录。四项的先后是 ADR、历史记录与提案、版本表、登记表，尽量在并行会话少的时段合并。
15. **版本表的“配对与外部前提”列（负责人已定，第 2 批第 3 题“版本表加跨项目列 (Recommended)”；语法为设计定，随本 ADR 审阅）。** 列名与 [kosmo 交付计划](../../plans/kosmo.md#版本) 的同名列相同。语法：子句以“；”分隔，每个子句只写一个其他项目的版本（如“kosmo 0.4”）、标签或目标全集条目，以“与 … 配对”“锁定 …”“前提：…”“门在 … 之后”或“… 期间”之一引出；没有时写“—”。kosmo 的这一列在同一 PR 中按此语法核对，不合语法的子句列给负责人决定是否改写。规则写在 [文档元数据](../governance/metadata.md#计划与状态页的表)。
16. **状态页的登记表（负责人已定，第 2 批第 3 题“状态页登记表结构”；结构为设计定，随本 ADR 审阅）。** 发现登记的列改为“编号、日期、状态、来源、发现、建议归属”，状态取 OPEN、ABSORBED（纳入某任务的开工记录）、RESOLVED、TRANSFERRED（改归另一项目）与 DEFERRED，来源写登记它的任务（及批次）或 PR，建议归属照旧写文字并以完整编号写承接任务；处置过的行移到同列的“已处置”子表，不删；登记表改写之前已删去的行不恢复（负责人已定，第 3 批第 2 题），由 casxi-atlas 从 git 历史还原。待负责人决定在四个项目中统一为“编号、待决定事项、涉及的任务与判据、推荐默认值与决定前的处理”四列，决定之后在“已决定”子表加一行“编号、决定日期、结论、记入”，不在导言中写一句话。TS-08 的内容不变；表的结构自登记表的 PR 起生效，在此之前照现有格式。

### casxi-atlas 与发布

17. **casxi-atlas（负责人已定，第 1 批第 1 题“新建本地私有库 (Recommended)”与第 4 题“作为冻结节点加链接 (Recommended)”；仓库名与登记为设计定）。** 生成器与前端在私有的工具仓库 casxi-atlas 中，现为本地仓库，没有远端；它读取 casxi-build 的文档、YAML 头、表与 git 历史，以及各组件仓库固定提交的内容。生成的索引与数据只在 casxi-atlas，不写回 casxi-build（规则推出：同一事实不存两处）。冻结或归档的项目（casxi-system、casxi-cas、kyma）作为冻结节点并链接原文。casxi-atlas 不是 Project，没有阶段计划与任务行，不计入任何预算；它的文档按 CONTRIBUTING 对实现仓库的要求写（规则推出）。在 [仓库地图](../governance/repositories.md) 与 [当前工作区](../../progress/WORKSPACE.md) 的登记另用一个小 PR（这两页是并行会话常改的页），本 PR 不改。
18. **发布（负责人已定，第 1 批第 3 题“部署到 homelab”与第 2 批第 4 题“独立服务加 authentik 登录”）。** 网站部署为 homelab 上的独立服务，经 authentik 登录后访问；部署、域名、登录与更新方式在 homelab-build 中定，不属本 ADR，也不在 casxi-build 中记录部署的状态。

## 不采纳的方案

- **YAML 头，受限语法（第 2 批第 1 题的推荐项）。** 照 casxi-cas `xtask/src/docs.rs` 的先例，用标准库按行解析只含标量与列表的块：不需要第三方包，README 与 CONTRIBUTING 的说法不变，各 worktree 不必联网安装。负责人取锁定 PyYAML；块内的写法仍按决策 2 限制，所以两者写出的块大体相同，差别在解析器。
- **网站放进项目组工件目录，内容全部可见（第 2 批第 4 题的推荐项）。** 负责人取独立服务加 authentik 登录。
- **只用页首条目，不加 YAML 头（调查的另一种格式）。** 页首条目的标签不统一，新加的条目紧挨着各会话常改的“后续变更”等行，并行修改时容易冲突；YAML 头插在第 1 行，与这些行不相邻。
- **判据只写进字段，不再写判据行。** 负责人取判据行移到 YAML 头之后的第一行；人读记录时仍先看到本批勾选了什么，字段只作镜像。
- **不回填历史记录，由抽取器从目录、文件名、标题与页首条目推导（调查的建议）。** 负责人选了回填现行项目的历史记录与提案；冻结项目的历史记录仍只由抽取器推导（决策 6）。
- **在 casxi-build 中保存生成的索引（如 `progress/data/` 下的历史记录索引）。** 同一事实会有两个位置，生成物会与原文漂移；索引只在 casxi-atlas（决策 17）。
- **立即要求所有新文件带 YAML 头，以合并当日为界。** 其他会话当天写成或在途的记录在变基之后会失败；用合并日的次日与已有提案的清单为界（决策 11）。
- **同时回填 `docs/research/`。** 不在负责人选定的清单中；研究文档不加 YAML 头（决策 6）。

## 未改变的事项

- TS-01–TS-19 中除 TS-09 判据行位置以外的条文；TS-19 的长度限制；TS-08 的发现登记规则。
- 既有的 ADR、历史记录、提案与计划在本 PR 中都不改；`plans/` 与 `progress/projects/` 不改，回填与表的改动在决策 13 的各 PR 中做。
- ADR 页首条目的写法与次序、各记录的页首条目与章节；ADR 的编号规则（连续，先合并者取号）。
- 冻结与归档的计划、状态页、历史记录与 CAS 提案记录；`archive/templates/cas-proposal-record.md` 与 `scripts/check_cas_records.py`。
- 其余检查脚本只用标准库；提交钩子不变；casxi-build 仍没有 CI，检查由各会话在本地运行。
- Linear 的同步规则；各实现仓库的文档规则与公开仓库的写法。

## 后果与取舍

代价：

- **第三方依赖。** 每个 worktree 的 `.venv` 都要联网装一次 PyYAML，没装时 check-docs 失败；哈希只覆盖列出的平台，其他 CPython 版本会回退到源码包。PyYAML 的升级与安全公告要有人跟进。
- **重复与核对。** 日期与判据在 YAML 头与正文各写一次，靠检查脚本核对；ADR 的 `status` 与“状态”一条也可能不一致，检查只能核对枚举。
- **显示。** GitHub 把 YAML 头显示为页首的表，其中的链接不能点，列表与长值会让表变宽。
- **回填的改动面。** 回填改动数百个文件的第 1 行，其中 63 份记录的判据行要移位；合并前要变基，期间与并行会话的改动可能冲突。回填完成之前，判据行有三种位置并存，“后续变更”注记缺少的只是警告。
- **编号。** 0041 已合入；合并前仍要再查有没有在途的 ADR 先占 0042，被占时改号，检查脚本的常量随之改。

收益：

- casxi-atlas 能直接解析任务的 PR、ADR、制品、登记的发现与每批勾选的判据（依据 2），不再逐次手工更新。
- 引用在写入时就检查：未定义的任务编号、不存在的 ADR 与文件、判据行与字段不一致都在 check-docs 中报出。
- 批次、关闭、停止、计划变更与 ADR 有了模板；TS-09 的判据行只有一种位置。

## 复核条件

- PyYAML 有影响安全加载的公告，或本机与 CI 主机的 CPython 版本不在哈希覆盖之内时。
- 抽取器在回填或日常读取中反复要用字段表之外的键，或某个键在回填中多数要问负责人时：复核字段表。
- 判据行与字段的不一致在一个月内出现多次时：复核镜像是否值得保留。
- casxi-build 加 CI，或 YAML 头的检查要从本地改到 CI 时。
- casxi-atlas 建立远端或公开任何部分时。

复核结论写入新的 ADR，不追改本 ADR。

## 执行与证据

- **同一 PR。** 本 ADR、[文档元数据](../governance/metadata.md) 与 [跟踪约定](../governance/tracking.md#文档元数据) 中的链接、TS-09 及其复述、README 与 CONTRIBUTING 的环境说明、`requirements.txt`、`scripts/check_metadata.py` 与 `scripts/test_check_metadata.py`、check-docs 的改动、8 份模板与 [维护记录](../../progress/history/maintenance/2026-11-12-document-metadata.md) 同一 PR 合入。不对应任何任务行，不计入任何预算；经负责人批准后合并，不由会话自行合并。
- **合并之前。** 重查编号（编号一条）；把 `REQUIRED_FROM` 改为合并日的次日，把 `PROPOSALS_WITHOUT_METADATA` 改为合并时 main 上的提案；告知 krepi、kalyx、kosmo 与 kyto 会话（会话不在线时由负责人转交）：自 `REQUIRED_FROM` 起新写的记录与新提案要带 YAML 头，各 worktree 的 `.venv` 要按 `requirements.txt` 装 PyYAML。
- **合并之后。** 按决策 13、14 依次做四个回填 PR，每个经负责人批准；另用一个小 PR 在仓库地图与当前工作区登记 casxi-atlas（决策 17）；homelab 上的部署在 homelab-build 中做（决策 18）。
- **不授予结果。** 本 ADR 不开工任何任务，不改任何任务行、判据、推进队列或预算，不授予任何 PASS。
