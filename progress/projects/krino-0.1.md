# krino 0.1 阶段：当前状态

- 更新时间：2026-12-22（America/Los_Angeles）。
- 范围、依赖、完成判据、版本检查点与 [推进队列](../../plans/krino-0.1.md#推进队列) 见 [0.1 阶段计划](../../plans/krino-0.1.md)；项目总则、护栏与评审分级见 [krino 交付计划](../../plans/krino.md)；0.2–1.0 的版本与子功能见 [目标全集](../../plans/krino-target-scope.md)。
- 规则：状态值的含义见 [跟踪约定](../../docs/governance/tracking.md#工作状态与验证结果)，开工、停止与记录规则见 [任务边界与防扩张规则](../../docs/governance/task-scoping.md)，表的写法见 [文档元数据](../../docs/governance/metadata.md#计划与状态页的表)。状态行第 4 列不超过 300 个字符，只写判据勾选、批次、阻塞与链接，叙述放在历史记录。

负责人于 2026-12-08 决定在现有的 `casxi-lab/krino` 中为 krino 立项（[ADR-0087](../../docs/decisions/0087-krino-project.md)，过程见 [立项记录](../history/krino/2026-12-08-founding.md)）：krino 是 casξ 的 Lean 引擎端口、证明检查与作业层，0.1 在 aarch64 Linux 主机与托管 CI 上做主机检查台，交给 krepi 0.2、kosmo、kalyx、kyto 的输入，并在 8 GB 板上做参考测量。规模：9 个里程碑、18 个任务（S 4、M 11、L 3），实例化预算 72 个 PR，止损线 108，链深 9。立项时没有开工任何任务；立项 PR 与 atlas 的前置改动（`koine/0.3/A02/T02`）合并之前不开工。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| krino/0.1/E00 | PLANNED | NOT RUN | 工具链、钉版与补丁规则；1 个任务 |
| krino/0.1/E01 | PLANNED | NOT RUN | 编译、运行与 Lake 工程（主机）；2 个任务 |
| krino/0.1/E02 | PLANNED | NOT RUN | 给 krepi 的首批与 8 GB 参考测量；2 个任务 |
| krino/0.1/C00 | PLANNED | NOT RUN | 导出、检查器与分析器；3 个任务 |
| krino/0.1/C01 | PLANNED | NOT RUN | 验收策略、检查记录与负例；2 个任务 |
| krino/0.1/H00 | IN PROGRESS | NOT RUN | 公开与仓库文字；2 个任务；T00 COMPLETE |
| krino/0.1/H01 | PLANNED | NOT RUN | 作业、源码与行模式前端；3 个任务 |
| krino/0.1/H02 | IN PROGRESS | NOT RUN | 给 kosmo、kalyx、kyto 的输入；2 个任务；T01 BLOCKED |
| krino/0.1/H03 | PLANNED | NOT RUN | 0.1 收尾；1 个任务 |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| krino/0.1/E00/T00 | PLANNED | NOT RUN | 未开工；`v0.1.0-dev.1` |
| krino/0.1/E01/T00 | PLANNED | NOT RUN | 未开工；`v0.1.0-dev.1` |
| krino/0.1/E01/T01 | PLANNED | NOT RUN | 未开工；`v0.1.0-dev.1`；承接 [FD-02、FD-03](#发现登记) |
| krino/0.1/E02/T00 | PLANNED | NOT RUN | 未开工；`v0.1.0-dev.1`；承接 [FD-01](#发现登记) |
| krino/0.1/E02/T01 | PLANNED | NOT RUN | 未开工；`v0.1.0`；需要实机 |
| krino/0.1/C00/T00 | PLANNED | NOT RUN | 未开工；`v0.1.0-dev.1` |
| krino/0.1/C00/T01 | PLANNED | NOT RUN | 未开工；`v0.1.0-dev.1` |
| krino/0.1/C00/T02 | PLANNED | NOT RUN | 未开工；`v0.1.0-dev.1` |
| krino/0.1/C01/T00 | PLANNED | NOT RUN | 未开工；`v0.1.0-dev.1` |
| krino/0.1/C01/T01 | PLANNED | NOT RUN | 未开工；`v0.1.0-dev.1` |
| krino/0.1/H00/T00 | COMPLETE | PASS | 已勾 D1–D5（krino#3）；用 1/1 PR；`v0.1.0-dev.1`；见 [关闭记录](../history/krino/2026-12-22-h00-t00-close.md)、[开工记录](../history/krino/2026-12-22-h00-t00-start.md) |
| krino/0.1/H00/T01 | PLANNED | NOT RUN | 未开工；`v0.1.0-dev.1`；承接 [FD-05](#发现登记) |
| krino/0.1/H01/T00 | PLANNED | NOT RUN | 未开工；`v0.1.0-dev.1` |
| krino/0.1/H01/T01 | PLANNED | NOT RUN | 未开工；`v0.1.0-dev.1` |
| krino/0.1/H01/T02 | PLANNED | NOT RUN | 未开工；`v0.1.0-dev.1`；承接 [FD-04](#发现登记) |
| krino/0.1/H02/T00 | PLANNED | NOT RUN | 未开工；`v0.1.0-dev.1` |
| krino/0.1/H02/T01 | BLOCKED | NOT RUN | 已勾 D1；用 0/1 PR；等 `krino/0.1/E00/T00#D3` 与 `krino/0.1/E02/T01#D2`、`#D3`、`#D5`；`v0.1.0`；见 [停止记录](../history/krino/2026-12-22-h02-t01-stop.md)、[开工记录](../history/krino/2026-12-22-h02-t01-start.md) |
| krino/0.1/H03/T00 | PLANNED | NOT RUN | 未开工；`v0.1.0` |

## 版本检查点

0.1 设两个检查点：`v0.1.0-dev.1`（15 个任务，队列第 1–2、4–8、10–17 位）与 `v0.1.0`（3 个任务，第 3、9、18 位，即阶段门）。任务集、检查点门与标签规则见 [0.1 阶段计划](../../plans/krino-0.1.md#版本检查点)；各任务的进度只看上文的状态行。每个标签在其门满足之后由负责人逐个授权（TS-11），ADR-0087 不预先授权。门满足并打标签后，标签列写标签与它指向的提交，收据列链接 koine 的检查点记录。

| 版本（标签） | 标签 | 收据 |
| --- | --- | --- |
| `v0.1.0-dev.1` | 未打 | — |
| `v0.1.0` | 未打 | — |

## 活动位数

活动位数 N 由负责人决定（ADR-0079 决策 1–5；[任务行与执行](../../plans/krino.md#任务行与执行)）；改 N 时在本表加一行，不删旧行。

| 活动位数 | 决定 | 日期 |
| --- | --- | --- |
| 2 | OD-F01 | 2026-12-08 |

## 下一步

按 [推进队列](../../plans/krino-0.1.md#推进队列) 投影（TS-17）；活动位是队列中前 2 个可执行条目。

1. `krino/0.1/H00/T01`（活动，未开工）：本批判据待开工记录；剩余预算 S，1 PR，用 0。

## 待负责人决定

下列事项需要负责人决定；涉及的任务在决定前停在对应判据（TS-07 第 8 项），agent 不调查替代方案。每项附推荐默认值与受影响的判据（[精简规则](../../plans/krino.md#精简规则)）；决定记入 ADR 或计划变更后，从本表删去该行，在下面的“已决定”子表加一行（[文档元数据](../../docs/governance/metadata.md#计划与状态页的表)）。编号从 OD-F01 起（第 33 题定形式，第 36 题把字母由 N 改为 F）；立项时的问题都在 ADR-0087 合入之前由负责人回答，登在“已决定”子表；第 13–15、30、35、38 题是研究、修订与起草的安排，不是计划的决定，不登。

暂无。

| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |
| --- | --- | --- | --- |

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
| OD-F08 | 2026-12-22 | 键盘意见中的括号：kyto 翻盖键盘的三对括号可以放在 Shift 层，不能放在 Fn 层；反斜杠、Tab 或空格与其余常用记号仍在基本层单键直达（第 62 题） | [H02/T01 停止记录](../history/krino/2026-12-22-h02-t01-stop.md) |

## 发现登记

执行中发现、不在当前任务冻结清单内的问题登记在此（TS-08），当前任务不处理；归属任务开工时把相关条目纳入开工记录或拒绝。状态、来源与“已处置”子表按 [文档元数据](../../docs/governance/metadata.md#计划与状态页的表) 写：处置过的行移到该子表，不删。编号从 FD-01 起（第 33 题定形式，第 36 题把前缀由 ND 改为 FD）；FD-01–FD-04 是立项时发现的。

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
| FD-01 | 2026-12-08 | OPEN | [ADR-0087](../../docs/decisions/0087-krino-project.md) | （中）krepi 的计划文字与 krino 立项的决定不一致：目标全集的 Q-065（语言引擎补丁的归属）、语言引擎的分界、Q-066 与 LG04（大数库）、LG14、LG15（PF-K 的输入）、LG-QB1、LG-QB17、LG-QB18 与 AP-QB19，以及与 kamp、kyklo 共用的句子中 krino 的一份（ADR-0087 决策 8、17、18、21–24、31、32） | krepi 的项目会话按 `krino/0.1/E02/T00` D3 送达的首批清单起草 krepi 的计划变更；krino 不改 krepi 的页面 | `krino/0.1/E02/T00` |
| FD-02 | 2026-12-08 | OPEN | 立项研究（[W05 的版本落点](../../docs/research/krino-target/w-lake-libraries-versions.md#w05-共享库目标与动态插件)） | （中）研究推导与目标全集的落点不同：W05（共享库目标与动态插件）落在 0.3、0.4，而主机上 0.1 就能跑，0.1 的冻结工程（W13 的主机部分）要覆盖共享库目标与动态插件 | 维持目标全集的落点；0.1 中由 `krino/0.1/E01/T01` D4 在主机上各留一例、只作参照、不进门；差异在承接任务开工时复核 | `krino/0.1/E01/T01` |
| FD-03 | 2026-12-08 | OPEN | 立项研究（[W06 的版本落点](../../docs/research/krino-target/w-lake-libraries-versions.md#w06-lake-脚本与子进程)） | （中）研究推导与目标全集的落点不同：W13（冻结工程集）的 0.1 主机版要覆盖调子进程的 Lake 脚本，而这一类的代码 W06（Lake 脚本与子进程）只落在 0.4 | 维持目标全集的落点；0.1 中由 `krino/0.1/E01/T01` D4 在主机上留一例、只作参照、不进门；差异在承接任务开工时复核 | `krino/0.1/E01/T01` |
| FD-04 | 2026-12-08 | OPEN | 立项研究（[I07 的风险](../../docs/research/krino-target/i-interface.md#i07-检查记录面板与可信徽标的数据)） | （中）研究推导与目标全集的落点不同：I07（检查记录面板与可信徽标的数据）只落在 0.4，而 0.1 行模式的 `show <job>` 打印同样的字段与次序（I01），字段次序表实际在 0.1 就要定 | 维持目标全集的落点；记录字段的次序要不要在 0.1 定，在 `krino/0.1/H01/T02` 开工时复核，需要时纳入开工记录或经计划变更 | `krino/0.1/H01/T02` |
| FD-05 | 2026-12-22 | OPEN | [H00/T00 关闭记录](../history/krino/2026-12-22-h00-t00-close.md) | （中）krino 的 `AGENTS.md`（`krino@85475c1:AGENTS.md:6`–`:9`）仍把引擎的构建配方判给 krepi，与 ADR-0087 决策 17 和改写后的范围页相反；`:21` 仍写 “the chosen proof system”，而证明系统已定为 Lean 与 Lake。它是在 krino 工作的代理先读的规则，会随转公开一起公开 | 转公开之前在 `krino/0.1/H00/T01` 的 krino PR 中改这两句；开工时纳入开工记录或拒绝 | `krino/0.1/H00/T01` |

### 已处置

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
