# krino 0.1 阶段：当前状态（由台账生成，非权威）

- 由台账生成，非权威：由台账代理从台账的事件渲染，与状态页同格式（koine/0.3/A05/T02）；项目切换之前与回退之后以 git 上的状态页为准，链接指向 koine 的 main。
- 里程碑与任务由台账推出：里程碑表照 T08 由任务的状态推出，任务表由宣称与事件推出，说明一格写判据勾选、批次与批内阶段和最新合并的记录（koine/0.3/A05/T06）。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| krino/0.1/E00 | COMPLETE | PASS | 工具链、钉版与补丁规则；1 个任务；T00 COMPLETE |
| krino/0.1/E01 | IN PROGRESS | NOT RUN | 编译、运行与 Lake 工程（主机）；2 个任务；T00 COMPLETE |
| krino/0.1/E02 | PLANNED | NOT RUN | 给 krepi 的首批与 8 GB 参考测量；2 个任务 |
| krino/0.1/C00 | COMPLETE | PASS | 导出、检查器与分析器；3 个任务；T00–T02 COMPLETE |
| krino/0.1/C01 | IN PROGRESS | NOT RUN | 验收策略、检查记录与负例；2 个任务；T00 IN PROGRESS |
| krino/0.1/H00 | COMPLETE | PASS | 公开与仓库文字；2 个任务；T00、T01 COMPLETE |
| krino/0.1/H01 | IN PROGRESS | NOT RUN | 作业、源码与行模式前端；3 个任务；T00 COMPLETE；T01 IN PROGRESS |
| krino/0.1/H02 | IN PROGRESS | NOT RUN | 给 kosmo、kalyx、kyto 的输入；2 个任务；T01 BLOCKED |
| krino/0.1/H03 | PLANNED | NOT RUN | 0.1 收尾；1 个任务 |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| krino/0.1/E00/T00 | COMPLETE | PASS | D1–D5 勾选；批 3；[2026-12-24-e00-t00-close](../../progress/history/krino/2026-12-24-e00-t00-close.md) |
| krino/0.1/E01/T00 | COMPLETE | PASS | D1–D6 勾选；批 3；[2027-01-01-e01-t00-close](../../progress/history/krino/2027-01-01-e01-t00-close.md) |
| krino/0.1/E01/T01 | PLANNED | NOT RUN | 未开工 |
| krino/0.1/E02/T00 | PLANNED | NOT RUN | 未开工 |
| krino/0.1/E02/T01 | PLANNED | NOT RUN | 未开工 |
| krino/0.1/C00/T00 | COMPLETE | PASS | D1–D6 勾选；批 3；[2027-01-01-c00-t00-close](../../progress/history/krino/2027-01-01-c00-t00-close.md) |
| krino/0.1/C00/T01 | COMPLETE | PASS | D1–D5 勾选；批 3；[2027-01-01-c00-t01-close](../../progress/history/krino/2027-01-01-c00-t01-close.md) |
| krino/0.1/C00/T02 | COMPLETE | PASS | D1–D5 勾选；批 3；[2027-01-01-c00-t02-close](../../progress/history/krino/2027-01-01-c00-t02-close.md) |
| krino/0.1/C01/T00 | IN PROGRESS | NOT RUN | 批 1（opened）；[2027-01-02-c01-t00-start](../../progress/history/krino/2027-01-02-c01-t00-start.md) |
| krino/0.1/C01/T01 | PLANNED | NOT RUN | 未开工 |
| krino/0.1/H00/T00 | COMPLETE | PASS | D1–D5 勾选；批 1；[2026-12-22-h00-t00-close](../../progress/history/krino/2026-12-22-h00-t00-close.md) |
| krino/0.1/H00/T01 | COMPLETE | PASS | D1–D5 勾选；批 1；[2026-12-23-h00-t01-single](../../progress/history/krino/2026-12-23-h00-t01-single.md) |
| krino/0.1/H01/T00 | COMPLETE | PASS | D1–D6 勾选；批 4；[2026-12-31-h01-t00-close](../../progress/history/krino/2026-12-31-h01-t00-close.md) |
| krino/0.1/H01/T01 | IN PROGRESS | NOT RUN | D2、D3 勾选；批 3（verifying）；[2027-01-01-h01-t01-batch2](../../progress/history/krino/2027-01-01-h01-t01-batch2.md) |
| krino/0.1/H01/T02 | PLANNED | NOT RUN | 未开工 |
| krino/0.1/H02/T00 | PLANNED | NOT RUN | 未开工 |
| krino/0.1/H02/T01 | BLOCKED | NOT RUN | D1 勾选；批 1；[2026-12-22-h02-t01-stop](../../progress/history/krino/2026-12-22-h02-t01-stop.md) |
| krino/0.1/H03/T00 | PLANNED | NOT RUN | 未开工 |

## 活动位数

活动位数 N 由负责人决定（ADR-0079 决策 1–5；[任务行与执行](../../plans/krino.md#任务行与执行)）；改 N 时在本表加一行，不删旧行。

| 活动位数 | 决定 | 日期 |
| --- | --- | --- |
| 3 | OD-F26 | 2027-01-02 |

## 待负责人决定

下列事项需要负责人决定；涉及的任务在决定前停在对应判据（TS-07 第 8 项），agent 不调查替代方案。每项附推荐默认值与受影响的判据（[精简规则](../../plans/krino.md#精简规则)）；决定记入 ADR 或计划变更后，从本表删去该行，在下面的“已决定”子表加一行（[文档元数据](../../docs/governance/metadata.md#计划与状态页的表)）。编号从 OD-F01 起（第 33 题定形式，第 36 题把字母由 N 改为 F）；立项时的问题都在 ADR-0087 合入之前由负责人回答，登在“已决定”子表；第 13–15、30、35、38 题是研究、修订与起草的安排，不是计划的决定，不登。

暂无。

| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |
| --- | --- | --- | --- |
| OD-F27 | krino/0.1/H01/T01（源码、目标与诊断）的 krino#61 审查次数用完了：2 轮，另加 1 次改后复核。最后一次复核确认上一轮的代码问题都已改好，另报两处：中级 1 处，改文档时漏了两行，讲内存上限什么时候才生效的两句话断了；低级 1 处，一条取消功能的测试有时可能误报失败，程序本身没有错。怎样继续？ | `krino/0.1/H01/T01`、`krino/0.1/H01/T01#D1` | 补好这两处，再复核一次（推荐）：强档改，中档复核，只看这点改动；再有中级以上意见仍停下交负责人；只补这两处，不再复核：项目会话全文看差异，检查通过后合并；照现在的样子先合并，两处放进下一个 PR 改，随它一起审 |

### 已决定

| 编号 | 决定日期 | 结论 | 记入 |
| --- | --- | --- | --- |
| OD-F01 | 2026-12-08 | 在现有的 `casxi-lab/krino` 立 Project，0.1 写代码、做主机检查台；六版结构；Lean 端口在 krino；导出加双检查器加分析器；立项时转公开；活动位数 N=2、本会话作项目会话、不设证明角色；Mathlib 与内存、行模式界面、IF-25 的证明一份由 krino 规定、kalyx 证书的导出目标、Unicode 的缩写展开（第 1–12 题） | [ADR-0087](../../docs/decisions/0087-krino-project.md) 决策 1、4、5、10、14、17、25–27、29、30、36 |
| OD-F02 | 2026-12-08 | 先删私有仓库一行、复核、接受残留后转公开；0.1 为 18 个任务加 `v0.1.0-dev.1`；门只认 krino 的组件证据、收据只引用；第 5 题选项文字之外的展开全部确认（第 16–19 题） | [ADR-0087](../../docs/decisions/0087-krino-project.md) 决策 6–8、10、11、37 |
| OD-F03 | 2026-12-08 | 请 krepi 提供不少于 47 位的用户地址空间；只用格式中立的补丁并开 GMP；每月演练、检查点评估换锁、锁龄不超过 6 个月；大型库缓存的收窄读法（第 20–23 题） | [ADR-0087](../../docs/decisions/0087-krino-project.md) 决策 18–24 |
| OD-F04 | 2026-12-08 | 一个问题的证明单元组成一个虚拟模块；设“相对于所列假设成立”；受限模式的范围；PF-C 默认不授执行权；Pi 5 整板主测、CM5 8 GB 复测；接受 24 项推荐默认、大数一项改 GMP（第 24–29 题） | [ADR-0087](../../docs/decisions/0087-krino-project.md) 决策 13、16、28、31–33 |
| OD-F05 | 2026-12-08 | 批准最终提案，按批准清单执行（选项文字：保留 GMP，许可分析交 krepi、答复前 release 只作开发者下载）；Pi 5 整板为 8 GB（第 31、32 题） | [ADR-0087](../../docs/decisions/0087-krino-project.md) 决策 5、13、21 |
| OD-F06 | 2026-12-08 | 发现编号 FD、决定编号 OD-F（第 33 题定形式，第 36 题因 ND 与 krepi 的 ND-01–ND-03 冲突改定前缀与字母）；主线 E、C、H（第 33、34、36 题） | [ADR-0087](../../docs/decisions/0087-krino-project.md) 决策 1 |
| OD-F07 | 2026-12-08 | krino 仓库与它在 koine 的记录 PR，审查与 CI 通过后由 krino 会话以 noreply 身份本机 `--no-ff` 自行合并；计划变更、ADR、转公开、标签与改别的项目页面仍经负责人（第 37 题） | [ADR-0087](../../docs/decisions/0087-krino-project.md) 决策 4；[任务行与执行](../../plans/krino.md#任务行与执行) 的“合并”一条 |
| OD-F08 | 2026-12-22 | 键盘意见中的括号：kyto 翻盖键盘的三对括号可以放在 Shift 层，不能放在 Fn 层；反斜杠、Tab 或空格与其余常用记号仍在基本层单键直达（第 62 题） | [H02/T01 停止记录](../../progress/history/krino/2026-12-22-h02-t01-stop.md) |
| OD-F13 | 2026-12-23 | 接手后按照 Kalyx、Kosmo 模式分派任务 | [2026-12-23-path-deps-review-rules-plan-change](../../progress/history/krino/2026-12-23-path-deps-review-rules-plan-change.md) |
| OD-F14 | 2026-12-23 | 接受，照原计划做 (Recommended) | [2026-12-23-h00-t01-single](../../progress/history/krino/2026-12-23-h00-t01-single.md) |
| OD-F15 | 2026-12-23 | 一并接受，照原计划做 (Recommended) | [2026-12-23-h00-t01-single](../../progress/history/krino/2026-12-23-h00-t01-single.md) |
| OD-F16 | 2026-12-23 | 可以，{ } 放到 Shift (Recommended) | — |
| OD-F17 | 2026-12-23 | 确认，现在公开 (Recommended) | [2026-12-23-h00-t01-single](../../progress/history/krino/2026-12-23-h00-t01-single.md) |
| OD-F18 | 2026-12-23 | v4.37.1 (Recommended) | [2026-12-24-e00-t00-batch2](../../progress/history/krino/2026-12-24-e00-t00-batch2.md) |
| OD-F19 | 2026-12-23 | 只收所锁版本写的那一种 (Recommended) | [2026-12-24-e00-t00-batch2](../../progress/history/krino/2026-12-24-e00-t00-batch2.md) |
| OD-F20 | 2026-12-23 | 从上游发布那天 (Recommended) | [2026-12-24-e00-t00-batch2](../../progress/history/krino/2026-12-24-e00-t00-batch2.md) |
| OD-F21 | 2026-12-24 | 都同意（选推荐项：这一版不再逐批问，由会话定） | [2026-12-24-agent-count-plan-change](../../progress/history/krino/2026-12-24-agent-count-plan-change.md) |
| OD-F22 | 2026-12-24 | 24 小时内自行推进决定和合并，无需问我批准 | [2026-12-24-agent-count-plan-change](../../progress/history/krino/2026-12-24-agent-count-plan-change.md) |
| OD-F23 | 2027-01-01 | 同意：换高一档改，再核对一次（强档改、中档核对）；没有中级以上意见、检查全过后由项目会话放行合并 | [2027-01-01-e01-t00-batch1](../../progress/history/krino/2027-01-01-e01-t00-batch1.md) |
| OD-F24 | 2027-01-01 | 可以（照推荐）：C00/T00 关闭后先开 C00/T01，E01/T00 照留活动位，N 仍为 2；E01/T00 关闭以后接着开 C00/T02，不再另问 | — |
| OD-F25 | 2027-01-01 | 同意（照推荐）：krino 在主机上用 Lean 自带的语言服务器（lean --server 加 RPC）取诊断与证明目标，不用社区的 REPL | [2027-01-01-h01-t01-batch2](../../progress/history/krino/2027-01-01-h01-t01-batch2.md) |
| OD-F26 | 2027-01-02 | 可以：活动位数改为 3；开 krino/0.1/C01/T00；别的任务照旧逐个准 | — |

## 发现登记

执行中发现、不在当前任务冻结清单内的问题登记在此（TS-08），当前任务不处理；归属任务开工时把相关条目纳入开工记录或拒绝。状态、来源与“已处置”子表按 [文档元数据](../../docs/governance/metadata.md#计划与状态页的表) 写：处置过的行移到该子表，不删。编号从 FD-01 起（第 33 题定形式，第 36 题把前缀由 ND 改为 FD）；FD-01–FD-04 是立项时发现的。

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
| FD-01 | 2026-12-08 | OPEN | [ADR-0087](../../docs/decisions/0087-krino-project.md) | （中）krepi 的计划文字与 krino 立项的决定不一致：目标全集的 Q-065（语言引擎补丁的归属）、语言引擎的分界、Q-066 与 LG04（大数库）、LG14、LG15（PF-K 的输入）、LG-QB1、LG-QB17、LG-QB18 与 AP-QB19，以及与 kamp、kyklo 共用的句子中 krino 的一份（ADR-0087 决策 8、17、18、21–24、31、32） | krepi 的项目会话按 `krino/0.1/E02/T00` D3 送达的首批清单起草 krepi 的计划变更；krino 不改 krepi 的页面 | `krino/0.1/E02/T00` |
| FD-02 | 2026-12-08 | OPEN | 立项研究（[W05 的版本落点](../../docs/research/krino-target/w-lake-libraries-versions.md#w05-共享库目标与动态插件)） | （中）研究推导与目标全集的落点不同：W05（共享库目标与动态插件）落在 0.3、0.4，而主机上 0.1 就能跑，0.1 的冻结工程（W13 的主机部分）要覆盖共享库目标与动态插件 | 维持目标全集的落点；0.1 中由 `krino/0.1/E01/T01` D4 在主机上各留一例、只作参照、不进门；差异在承接任务开工时复核 | `krino/0.1/E01/T01` |
| FD-03 | 2026-12-08 | OPEN | 立项研究（[W06 的版本落点](../../docs/research/krino-target/w-lake-libraries-versions.md#w06-lake-脚本与子进程)） | （中）研究推导与目标全集的落点不同：W13（冻结工程集）的 0.1 主机版要覆盖调子进程的 Lake 脚本，而这一类的代码 W06（Lake 脚本与子进程）只落在 0.4 | 维持目标全集的落点；0.1 中由 `krino/0.1/E01/T01` D4 在主机上留一例、只作参照、不进门；差异在承接任务开工时复核 | `krino/0.1/E01/T01` |
| FD-04 | 2026-12-08 | OPEN | 立项研究（[I07 的风险](../../docs/research/krino-target/i-interface.md#i07-检查记录面板与可信徽标的数据)） | （中）研究推导与目标全集的落点不同：I07（检查记录面板与可信徽标的数据）只落在 0.4，而 0.1 行模式的 `show <job>` 打印同样的字段与次序（I01），字段次序表实际在 0.1 就要定 | 维持目标全集的落点；记录字段的次序要不要在 0.1 定，在 `krino/0.1/H01/T02` 开工时复核，需要时纳入开工记录或经计划变更 | `krino/0.1/H01/T02` |
| FD-12 | 2026-12-23 | OPEN | ADR-0087 | （中）上游 Lean 从 v4.38 起不再用 GMP：lean4#16240（提交 `f204aa24`，2026-12-08 合入，已在 v4.38.0-rc2 中，不在 v4.37.1 中）把大数运算改为用 Lean 写成并证明，删去 `USE_GMP` 选项，`.olean` 头的版本由 4 变为 5。负责人第 21 题“开 GMP”、ADR-0087 决策 21 的大数与许可部分，以及 `krino/0.1/E00/T00` D3 的 LGPLv3 登记、`krino/0.1/E02/T00` D4 给 krepi 的 GMP 许可请求、目标全集 0.2 的 GMP 移植（E05）都以引擎用 GMP 为前提；最近一次换次版本就会碰到 | 在 `krino/0.1/E00/T00` D1 请负责人选锁时一并说明：锁 v4.37.x 时 GMP 的各项照做，写明下一次换次版本会碰到；锁 v4.38 或以后时，GMP 部分由负责人重新决定并经计划变更，再告知 krepi（Q-066、LG04、许可分析） | `krino/0.1/E02/T00` |
| FD-20 | 2026-12-31 | OPEN | koine#2213 | （中）0.1 里没有任务承接 J12 的“可拆分工作声明”与它的主机证据。目标全集 0.1 的“作业与进程（主机模拟）”含 J12 的主机部分，研究把它落在 0.1：写明拆哪些工作（Lake 构建的模块、检查请求内的两个检查器）、各自的前提，并在冻结工程上比较并行度 1、2、4 的产物与结论相同；krino 的范围文档也对外写着会说明拆分哪些工作并测试拆分结果。`krino/0.1/H01/T00` 的交付物列有 J12，判据 D6 只要求并行与会话的测试；它依赖的 Lake 工程与导出要到 `krino/0.1/E01/T01`、`krino/0.1/C00/T01` 才有，而这两行的判据都没有写拆分：前者只讲冻结工程、离线重建与缓存，后者 D3 只定两个检查器默认串行 | 在 `krino/0.1/E01/T01` 开工之前定：(1) 由计划变更给它加一条判据，冻结工程在并行度 1、2、4 下构建与导出，摘要相同，并写一页拆分声明（增改判据，要负责人先定，TS-06）；或 (2) 由负责人定把声明与证据移到 0.4 的 J12，目标全集与范围文档随改。两个检查器并行与串行结论相同的测试可以随 `krino/0.1/C00/T01` D3 做 | `krino/0.1/E01/T01` |
| FD-25 | 2027-01-01 | OPEN | krino#47 | （中）两个检查器的运行器的真实工具链测试有一处会误报失败的窗口与两处小盲点，不影响检查结论。(1) 启动标记在检查器启动之后才写（`krino@63813ed2:crates/krino-check-runner/src/bin/krino-check-worker.rs:265`），主机后端一见内存超限就停掉整个作业（`krino@63813ed2:crates/krino-job/src/host/linux.rs:1179`）；超限恰好落在两者之间时标记缺失，两个内存超限用例（`both_low_memory` 与 `asymmetric_memory`）因 `checker_launched` 为假而红。只会误报失败，不会误报通过；合并前 3 次运行共 9 个超限的检查器没有遇到。摘要行在全部断言之后才印，真遇到时日志里看不出是哪一种。(2) 同一组断言用子串 `spawn` 排除“没有启动”（`krino@63813ed2:crates/krino-check-runner/tests/pinned_corpus_e2e.rs:546`），检查器已启动、读输出的线程却没开成时也会被算进去。(3) 工作进程启动失败时不写标记这一条没有用真实工作进程测过；末尾带斜杠的真实暂存目录应被接受，也没有正例 | 下一个改 `crates/krino-check-runner` 的任务一次改齐：断言之前先印摘要，并附主机记录里的标准错误；把 `spawn` 子串换成三条确切的诊断；补启动失败不写标记与真实目录带斜杠两个用例；组件文档写明标记缺失不证明检查器没有启动。在这之前别的 PR 若在这两个用例上因标记缺失而红，先看那次日志再决定重跑，不要当成检查器的问题 | `krino/0.1/E02/T01` |
| FD-26 | 2027-01-02 | OPEN | krino#61 | （中）交互展开会话里，用户取消停不下 Lean 正在做的展开。工作进程收到取消后只发 `$/cancelRequest`（`krino@dd1d8a40:crates/krino-source/src/bin/krino-source-worker.rs:674`），而所锁的 Lean 只给那条请求设标记（`lean4@6be762c4:src/Lean/Server/FileWorker.lean:609`–`:614`），`waitForDiagnostics` 不看标记，一直等到整份展开做完（`lean4@6be762c4:src/Lean/Server/FileWorker/RequestHandling.lean:516`–`:532`）。剩余展开超过宽限（默认 2 秒）时，不论它配不配合，都整树重启，丢掉增量状态并计入 `max_restarts`（默认 3，累计不归零），第 4 次会话永久关闭。krino#61 只在组件文档里照实写明。这是读源码的结论，没有运行 | 做停止命令时（`krino/0.1/H01/T02` D5）一并定：取消时另发一版截短的文本（`didChange`，只留问题头或已展开完的前缀），让 Lean 自己取消后面的展开，进程与已导入的环境都保住，整树重启只留给真停不下的；要给这种版本另编号，它的诊断不得当成源版本的诊断。不做就在前端写明停止的代价 | `krino/0.1/H01/T02` |
| FD-27 | 2027-01-02 | OPEN | krino#61 | （中）交互会话的传输层接纳已经存在的代次目录。`krino@0eab09d6:crates/krino-job/src/host/session_io.rs` 开新代次时用 `create_private_dir_if_missing` 建 `inc-<作业号>/`，目录已在且不是符号链接就直接用，不看里面有什么，也不看权限。作业号依次递增，猜得到；展开期的宏与工作进程同一个用户，可以在本代次里先把下一代次的目录建好，放进 `resp-*.txt`、`cancel-*.txt` 或 `shutdown.txt`，重启之后新代次就会读到它们，把在途请求判成协议错误或让工作进程退出。造不出通过的结果：`krino-source` 的 `blobs-inc-<作业号>/` 已经拒绝预先存在的目录，伪造的响应过不了摘要核对；主机模拟也不声称隔离。krino#61 不改 `krino-job`，只在组件文档里写明两个目录的差别。这是读源码的结论，没有运行 | 下一个改 `crates/krino-job` 交互会话的任务（`krino/0.1/H01/T02`，同 FD-26 一起）：代次目录只准新建，已存在（不论是目录、文件还是链接）就报启动失败；配一条预先放了 `resp-1.txt` 的用例，并改作业模型文档相应一句 | `krino/0.1/H01/T02` |

### 已处置

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
| FD-05 | 2026-12-22 | RESOLVED | [H00/T00 关闭记录](../../progress/history/krino/2026-12-22-h00-t00-close.md) | （中）krino 的 `AGENTS.md`（`krino@85475c1:AGENTS.md:6`–`:9`）仍把引擎的构建配方判给 krepi，与 ADR-0087 决策 17 和改写后的范围页相反；`:21` 仍写 “the chosen proof system”，而证明系统已定为 Lean 与 Lake。它是在 krino 工作的代理先读的规则，会随转公开一起公开 | 转公开之前在 `krino/0.1/H00/T01` 的 krino PR 中改这两句；开工时纳入开工记录或拒绝 | `krino/0.1/H00/T01` |
| FD-10 | 2026-12-23 | RESOLVED | koine#1637 | （中）krino 的交付计划没有写两件事：一批的代理预算含不含这一批记录 PR 的审查；开工记录的审查（看了哪个对象、结论与处置）写在哪里。`koine@99a8b048:plans/krino.md:117` 的“精简规则”只继承 kalyx 的 PR 规模、记录长度、负责人问题三条，kalyx 写这两件事的“评审分级”与“开工 PR 的审查”不在其内。S 级任务的单份记录除外：读法表 TS-06 一行 krino 一格已写明 | 由 krino 的下一次计划变更写进“精简规则”，经负责人批准；可以写“同 kalyx”，kamp 的写法见 koine#1640。写好后告诉 koine，由它改 `koine-review` 的四处 | — |
| FD-11 | 2026-12-23 | RESOLVED | koine#1522 | （中）krino 的 `krino@85475c1:AGENTS.md:75`–`:80` 与 `krino@85475c1:CONTRIBUTING.md:3`–`:17` 仍要求提交之前先在本机跑 `cargo xtask check`，与“检查以 CI 为准”（OD-D648）相反；这两页是在 krino 工作的代理与外部贡献者先读的规则，会随转公开一起公开 | 在 `krino/0.1/H00/T01` 的 krino PR 中与 FD-05 一起改，写明以 PR 上的 CI 为准、本机只跑正在写的 crate 的检查与点名的测试；负责人已定随这个 PR 一起改（krino-66） | `krino/0.1/H00/T01` |
| FD-13 | 2026-12-23 | ABSORBED | kamp#5 | （中）`xtask` 起 Git 的三处（`krino@85475c1:xtask/src/commits.rs:119`、`krino@85475c1:xtask/src/commits.rs:425`、`krino@85475c1:xtask/src/repo.rs:42`）都没有去掉 `GIT_DIR`、`GIT_INDEX_FILE`、`GIT_WORK_TREE`。在 Git hook 或 `git rebase -x` 里跑测试时，`commits` 的测试会把 `update-ref HEAD` 与 `update-ref refs/remotes/origin/main` 写到真仓库，而 `origin/main` 由所有 worktree 共用；直接跑 `cargo xtask check` 与 CI 不受影响。kamp 的同一写法已由审查者实测改到真仓库，krino 只核过代码、没有跑过 | 在 `krino/0.1/E00/T00` 改 `xtask` 的 PR 中照 kamp#5 改：所有 Git 命令经一个函数起，只去掉这三个变量，加一条测试；在此之前不在 hook 与 `git rebase -x` 里跑 krino 的测试 | `krino/0.1/E00/T00` |
| FD-14 | 2026-12-23 | ABSORBED | koine#1703 | （低）krino 的 `CONTRIBUTING.md`（`krino@2314da06:CONTRIBUTING.md:118`–`:124`）写着不要点名、链接未公开的仓库，与负责人 2026-11-04 定的“公开仓库里不写这条规则”（`plans/krepi.md` 的“项目边界”）相反；它照立项第 16 题的选项加入，没有点名任何仓库，已随转公开进入公开历史。负责人答第 72 题时已看到，选项说明写的是以后的 PR 可以顺带删 | 下一个改 `CONTRIBUTING.md` 的 krino PR 顺带删去这一节 | `krino/0.1/E00/T00` |
| FD-15 | 2026-12-23 | ABSORBED | koine#1703 | （低）krino 的 CI（`krino@2314da06:.github/workflows/check.yml`）没有 `timeout-minutes` 与 `concurrency`；仓库公开后，外部 PR 的运行可能长时间占用 runner。fork PR 的审批设置（`all_external_contributors`）已挡住大半 | 由下一个改 CI 的任务加上两项 | `krino/0.1/E00/T00` |
| FD-16 | 2026-12-23 | RESOLVED | koine#1741 | （低）目标全集与任务行对首次演练的写法不同：`koine@d109a9685:plans/krino-target-scope.md:95` 写所锁版本比 v4.36.0 新时“先做一次 E19 演练”，`docs/research/krino-target/e-engine-port.md` 的 E19 一节另写了从 v4.36 重定基到新版与导出格式 3.2.0 的演练；`krino/0.1/E00/T00` 的任务行只要求在所锁标签上以空补丁序列构建并比较，没有重定基，也没有 3.2.0。该任务照任务行做。补丁序列在 0.1 为空，重定基这时没有内容 | 维持任务行。krino 的下一次计划变更把目标全集那一句改为与任务行一致；3.2.0 的读取在换到 v4.38 或更新的版本之前，由换锁的计划变更安排演练 | — |
| FD-17 | 2026-12-24 | ABSORBED | krino#5 | （中）`cargo xtask check` 的 `deps` 步骤核对成员继承的依赖版本时，只在一个 Cargo 工作区下测过（`krino@2c8bb80e:xtask/src/deps.rs` 的 `WORKSPACES` 现在只有 `xtask`）。单点变异 u13（任何清单都能向成员提供版本）因此存活：只有一个工作区时它与原写法等价，有了第二个工作区就不等价，而没有测试能看出来 | 把第二个工作区（`crates/`）加进 `WORKSPACES` 的那个 krino PR，同时加一个两个根对同一个包提供不同版本的测试，并重跑 u13 一类的变异；补记（2026-12-24，koine#1854）：更正位置：`WORKSPACES` 定义在 `krino@2c8bb80e:xtask/src/check.rs`，`xtask/src/deps.rs` 只是引用它；严重度由低改为中，测试盲点按 TS-08 至少为中 | `krino/0.1/H01/T00` |
| FD-18 | 2026-12-24 | DEFERRED | koine#1888 | （中）重核研究所引的上游源码行时，两条说法对所锁的 v4.37.1 不成立，都属 0.3 的范围，现在没有任务承接。(1) SR-24（E11 的负例，`koine@d109a9685:docs/research/krino-target/e-engine-port.md:904`）：截去末尾字节的 `.olean` 不一定被拒绝，上游读文件时不拿文件长度核对头里写的长度，v4.36.0 也一样；这是读源码的结论，没有运行。(2) SR-33（E14，`koine@d109a9685:docs/research/krino-target/e-engine-port.md:1129`）：带闭包的紧缩区域用“头的第 3 版”不成立，v4.37.1 的头只有第 4 版；用 `dl_iterate_phdr` 找基址这一半成立。照研究的原文写判据或负例会得到错的测试 | 实例化 krino 0.3、写 E11 与 E14 的判据时改用附表 `progress/data/krino-0.1/e00-t00-recheck.tsv` 的结论：负例换成上游确实拒绝的一种损坏，先在主机上实跑确认；换锁到 v4.38 或更新时头是第 5 版，再核一次；补记（2026-12-24，koine#1888）：更正 (1)：SR-24 中“不拿文件长度核对头里写的长度，v4.36.0 也一样”只对 v4.37.1 成立。v4.36.0 的普通 `.olean` 头里没有长度，数据长度由文件长度减去头算出（`lean4@v4.36.0:src/library/module.cpp:584`），只有带闭包的第 3 版才写长度；截短了同样不报错，所以“不一定被拒绝”的结论不变。承接写 `krino/0.1/E00/T00`，只为由它的批 2 记录延后（带任务的记录只能处置由该任务承接的发现） | `krino/0.1/E00/T00` |
| FD-19 | 2026-12-24 | ABSORBED | krino#7 | （中）con-ron 的退出码 0 不等于检查过声明。读所锁的 `con-ron@45af676e` 源码推断（没有运行）：空文件或只有首行的导出文件没有错误，返回 0，并打印接受了 0 个声明；`--help` 也返回 0。`krino/0.1/C00/T01` D1 写“结论只读退出码，accepts 一类的输出行不作结论”，照字面做，一份空的导出会被 con-ron 判为接受。上游自己的配对测试要求输出里有 `accepted [1-9]`（`lean4@6be762c4:tests/pkg/con-ron/run_test.sh`）。另一个检查器 leanchecker-paranoid 的退出码 1 混着拒绝、解析失败与内部 panic，未知选项静默忽略 | C00/T01 开工时先在托管 CI 上实跑空文件、只有首行与 `--help` 三种情形；属实则在运行器调用检查器之前自己核对导出非空、含要查的陈述与证明，或另核接受的声明数不小于 1，写进契约并各加负例。“输出行不作结论”可以保留：声明数只用来拒绝，不用来接受；补记（2026-12-24，koine#1966）：另一个检查器也一样：读所锁提交的源码推断（没有运行），`leanchecker-paranoid --from-export` 对空的或只有首行的导出也返回 0：`lean4@6be762c4:src/LeanExport/Parse.lean` 的 `parseMdata` 读掉第一行就丢，`parseItems` 遇到文件末尾就停，`src/LeanChecker.lean` 的 `checkExport` 对空的常量表重放 0 条后返回 0。所以“两者都接受才算接受”挡不住空的导出，导出是否完整要由运行器在调用检查器之前核对 | `krino/0.1/C00/T01` |
| FD-21 | 2026-12-31 | ABSORBED | krino#9 | （中）xtask 的 deps 步骤按包名核对 third-party.toml 的 used-by（krino@07516723:xtask/src/deps.rs:731 与 :744），但未拒绝跨工作区重名包。在 xtask 与 crates 两个工作区并存后，若 crates/ 下出现与 xtask 同名的包，可借用对方的 used-by 许可或掩盖过期登记（krino#9 级 2 视角 1 V1-3；本任务开工记录已冻结不改 deps.rs） | 在下一个需改 xtask/src/deps.rs 放行检查的任务（或首次在 crates/ 新增第二个包之前）在 check_files 中拒绝跨工作区重复的本地包名，并配负例测试与单点变异 | `krino/0.1/C00/T00` |
| FD-22 | 2026-12-31 | ABSORBED | krino/0.1/E01/T00 | （中）作业的并行度预算管不住 `lean` 进程。`krino-job` 由 `JobBudget::parallelism` 只推出环境变量 `LEAN_NUM_THREADS`（`krino@65b4c31d:crates/krino-job/src/host/budget.rs:170`），而所锁的 `lean` 程序不读它：默认线程数取硬件并发数，只有 `-j`/`--threads` 能改（`lean4@6be762c4:src/Lean/Shell.lean:210`–`:214`，`src/util/shell.cpp:348`）；读这个变量的是编译出来的 Lean 程序（`lean4@6be762c4:src/runtime/object.cpp:1132`–`:1148`），例如 `leanexport` 与检查器。所以几个展开作业并行时，每个都按整机的线程数开。这是读源码的结论，没有运行；`krino/0.1/H01/T00` 的判据只写时间、内存与输出三种预算，不受影响 | `krino/0.1/E01/T00` 的第一个实现 PR 在 `WorkerBudgetEnv::cli_args` 里加 `-j <parallelism>`（它与 `--memory`、`-DmaxHeartbeats` 一样只给 `lean` 用），改功能文档相应一句，并在托管 CI 上核实际的线程数；起编译出来的程序时照旧用环境变量 | `krino/0.1/E01/T00` |
| FD-23 | 2027-01-01 | ABSORBED | krino#27 | （中）导出编排与它的测试留有四处不影响封存结论的小缺陷（读码得出，没有实测）。(1) 暂存目录清不掉时，这一条在三类错误里不上报：后端把“scratch cleanup failed”写进 `teardown_note`，而 `krino@14c22566:crates/krino-export/src/runner.rs:116` 只在未确认停下或 `JobFailed` 时附上它，所以 `ElaborationFailed`、`ExportTruncated`、`SpanExtractionFailed` 丢掉这一条；组件文档只写了 `ExportOversized` 一个例外。(2) 子进程输出不是 UTF-8、原始字节没有超限而替换符把长度撑过上限时，`krino@14c22566:crates/krino-export/src/bin/krino-export-worker.rs:115` 只留末尾，也不写省略标记。(3) `krino@14c22566:crates/krino-check/tests/body_seal_fuzz.rs:1215` 写 8,556 个键，循环实际只生成 8,464 个两字符键，上界的结论不变。(4) `krino@14c22566:xtask/src/corpus.rs:305` 的忽略属性检查会把 `let ignore = read_mode();` 与行首的 `ignore == other` 也当成忽略属性（现在 `crates/` 中没有命中），多行属性里同一行的裸 `ignore,` 仍漏判 | 下一个改 `crates/krino-export` 或 `crates/krino-check` 的任务一次改齐：(1) 附加条件加上 `rec.scratch_cleanup` 为 `CleanupFailed`，配一条用例；(2) 这种情形也头尾都留并写省略标记；(3) 补上 92 个一字符键并断言总数，或把数字改成 8,464；(4) 收紧为 `ignore = r"` 与 `ignore = r#`，行首判断排除 `==`，并拦下同一行的裸写法 | `krino/0.1/C00/T02` |
| FD-24 | 2027-01-01 | ABSORBED | krino#35 | （中）主机后端在没有 cgroup 的退路模式下会偶发误报“未确认停下”。进程组已空时，`krino@4c87ab96:crates/krino-job/src/host/linux.rs:1574` 立即定为可以收尾，收尾只再读一遍管道（不等），这时输出管道还有写端开着，就由同文件 `:254` 判 `Unconfirmed`。写端开着不一定是作业留下了进程：同一进程的另一个线程正在 `fork` 与 `exec` 之间时，它的子进程会短暂继承这个写端。托管 CI 上见过两次（`check` 53176345696 第 2 次、53176357236 第 1 次），都是 `host_run_lean` 的 `elaborate_unit_for_interpret_rejects_stale_symlinks_and_rolls_back_oversized`，用例 0.06 秒内结束，排除了等停超时；日志里没有印出收尾附注，原因是对照代码用排除法得出的。误判只朝安全的一边（多报未确认、留下暂存目录、拒收结果），不会把没停下的作业报成停下 | 下一个改 `crates/krino-job` 的任务：退路模式下进程组已空而管道还没读到结尾时，在一个写明的短时限内继续等，到时仍开着才判 `Unconfirmed`；配两条用例（写端短暂被别的子进程占着，最后判 `ProcessGroupOnly`；写端一直开着，照旧判 `Unconfirmed`），并改组件文档相应一句。krino#35 先在 `crates/krino-build` 的主机测试里让起子进程的用例一次只跑一个，只避开测试里的并发，不改产品代码 | `krino/0.1/H01/T01` |
