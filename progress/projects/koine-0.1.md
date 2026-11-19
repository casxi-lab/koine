# koine 0.1 阶段：当前状态

- 更新时间：2026-11-19（America/Los_Angeles）。
- 范围、依赖、完成判据、阶段门与 [推进队列](../../plans/koine-0.1.md#推进队列) 见 [0.1 阶段计划](../../plans/koine-0.1.md)；项目总则、线数、TS 规则的读法与护栏见 [koine 交付计划](../../plans/koine.md)；0.2 及以后的版本与代码见 [目标全集](../../plans/koine-target-scope.md)。
- 规则：状态值的含义见 [跟踪约定](../../docs/governance/tracking.md#工作状态与验证结果)，开工、停止与记录规则见 [任务边界与防扩张规则](../../docs/governance/task-scoping.md)。状态行第 4 列不超过 300 个字符，只写判据勾选、批次、阻塞与链接，不写队列位次（以推进队列为准），叙述放在历史记录。里程碑行的 IN PROGRESS 表示已有任务开工或结案、尚未全部完成。

立项见 [ADR-0054](../../docs/decisions/0054-koine-project.md) 与 [立项记录](../history/koine/2026-11-17-founding.md)；里程碑、任务、预算与链深见 [0.1 阶段计划](../../plans/koine-0.1.md)。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| koine/0.1/G00 | IN PROGRESS | NOT RUN | 4 个任务；T00、T01、T02 COMPLETE，T03 IN PROGRESS |
| koine/0.1/G01 | PLANNED | NOT RUN | — |
| koine/0.1/A00 | IN PROGRESS | NOT RUN | 2 个任务；T00 COMPLETE |
| koine/0.1/A01 | IN PROGRESS | NOT RUN | 5 个任务；T00 COMPLETE |
| koine/0.1/A02 | IN PROGRESS | NOT RUN | 2 个任务；T01（预留）已开工，空闲（已处置 3 项） |
| koine/0.1/C00 | IN PROGRESS | NOT RUN | 4 个任务；T00 COMPLETE |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| koine/0.1/G00/T00 | COMPLETE | PASS | D1–D6 勾选；ADR-0055；[开工](../history/koine/2026-11-18-g00-t00-start.md)、[批 1](../history/koine/2026-11-18-g00-t00-batch1.md)、[关闭](../history/koine/2026-11-18-g00-t00-close.md)、[计划变更](../history/koine/2026-11-18-g00-t00-plan-change.md)；预算 2 批，用 2 |
| koine/0.1/G00/T01 | COMPLETE | PASS | D1–D6 勾选；ADR-0057；[开工](../history/koine/2026-11-18-g00-t01-start.md)、[批 1](../history/koine/2026-11-18-g00-t01-batch1.md)、[关闭](../history/koine/2026-11-18-g00-t01-close.md)；预算 2 批，用 2 |
| koine/0.1/G00/T02 | COMPLETE | PASS | D1–D5 勾选；ADR-0056；[开工](../history/koine/2026-11-18-g00-t02-start.md)、[批 1](../history/koine/2026-11-18-g00-t02-batch1.md)、[关闭](../history/koine/2026-11-18-g00-t02-close.md)；预算 2 批，用 2 |
| koine/0.1/G00/T03 | IN PROGRESS | NOT RUN | [开工](../history/koine/2026-11-19-g00-t03-start.md)；[批 1](../history/koine/2026-11-19-g00-t03-batch1.md) 比较提案，未勾选（第 1 次）；D2 待负责人（OD-D08）；登记 DD-19；预算 2 批，用 1 |
| koine/0.1/G01/T00 | PLANNED | NOT RUN | — |
| koine/0.1/G01/T01 | PLANNED | NOT RUN | — |
| koine/0.1/A00/T00 | COMPLETE | PASS | D1–D6 勾选；规则集 27544034；[开工](../history/koine/2026-11-18-a00-t00-start.md)、[关闭](../history/koine/2026-11-18-a00-t00-close.md)；预算 1 批，用 1 |
| koine/0.1/A00/T01 | PLANNED | NOT RUN | — |
| koine/0.1/A01/T00 | COMPLETE | PASS | D1–D5 勾选；[开工](../history/koine/2026-11-19-a01-t00-start.md)、[批 1](../history/koine/2026-11-19-a01-t00-batch1.md)、[关闭](../history/koine/2026-11-19-a01-t00-close.md)；纳入 DD-03，登记 DD-21、DD-26；预算 2 个 `atlas/` 的 PR，用 2 |
| koine/0.1/A01/T01 | PLANNED | NOT RUN | — |
| koine/0.1/A01/T02 | PLANNED | NOT RUN | — |
| koine/0.1/A01/T03 | PLANNED | NOT RUN | — |
| koine/0.1/A01/T04 | PLANNED | NOT RUN | — |
| koine/0.1/A02/T00 | PLANNED | NOT RUN | — |
| koine/0.1/A02/T01 | PLANNED | NOT RUN | 预留，已处置 3 项；[开工](../history/koine/2026-11-18-a02-t01-start.md)、[批 1](../history/koine/2026-11-18-a02-t01-batch1.md)、[批 2](../history/koine/2026-11-18-a02-t01-batch2.md)、[批 3](../history/koine/2026-11-19-a02-t01-batch3.md)：条目 3 个（DD-14、DD-15、DD-16），上限 6；D1–D5 各 3/3；预算 6 个 `atlas/` 的 PR，用 3 |
| koine/0.1/C00/T00 | COMPLETE | PASS | D1–D6 勾选；386 个文件迁入 `archive/`；[开工](../history/koine/2026-11-18-c00-t00-start.md)、[批 1](../history/koine/2026-11-18-c00-t00-batch1.md)、[关闭](../history/koine/2026-11-18-c00-t00-close.md)、[计划变更](../history/koine/2026-11-18-c00-t00-plan-change.md)；预算 4 批，用 2 |
| koine/0.1/C00/T01 | PLANNED | NOT RUN | — |
| koine/0.1/C00/T02 | PLANNED | NOT RUN | — |
| koine/0.1/C00/T03 | PLANNED | NOT RUN | — |

## 下一步

按 [推进队列](../../plans/koine-0.1.md#推进队列) 与 koine 交付计划 [TS 规则的读法](../../plans/koine.md#ts-规则的读法) 的 TS-17 一行投影，按线列出。

1. `koine/0.1/A01/T01`（A 线）：本批判据待开工记录；剩余预算 2 个 `atlas/` 的 PR。
2. `koine/0.1/G00/T03`（G/C 线，已开工）：批 2 → D1–D5；剩余预算 1 批。

## 待负责人决定

下列事项需要负责人决定；涉及的任务在决定前停在对应判据（TS-07 第 8 项），agent 不调查替代方案。每项附推荐默认值与受影响的判据；决定记入 ADR 或计划变更后，从本表删去该行，在下面的“已决定”子表加一行，不在导言中写一句话（[文档元数据](../../docs/governance/metadata.md#计划与状态页的表)）。编号从 OD-D01 起。

| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |
| --- | --- | --- | --- |
| OD-D08 | 内核目标架构与形式化组织以哪处为准：krepi 的 `docs/architecture.md` 与 `docs/formal-verification.md`（koine 两页承接后改为索引）；koine 的 `docs/architecture/microkernel.md` 与 `kernel-formal-verification.md`；分层（koine 写跨项目的约束与验收，krepi 写技术设计）。kalyx、kosmo、kyto 与 koine 对应页的分界照所选的原则写（任务行 D2 交负责人） | `koine/0.1/G00/T03` D1、D2、D4；`koine/0.1/C00/T03` D1 | 推荐以 krepi 为准：krepi 0.1 计划有 21 行点名 krepi 的这两页（其中 5 行写明 ADR 定下的规则写入 krepi 的 `docs/architecture.md`），koine 两页 2026-11-03 起也随 ADR、计划变更与立项改了 9、13 次，两处同步维护；krepi 是公开仓库，不能链接 koine。决定前批 2 不写 ADR 正文 |

### 已决定

| 编号 | 决定日期 | 结论 | 记入 |
| --- | --- | --- | --- |
| OD-D01 | 2026-11-18 | main 规则集与 krepi、kosmo、kamp 相同：必过检查 `check`、不设绕过、要求分支与 main 同步、禁止删除与强制推送（负责人选“同 krepi、kosmo、kamp (Recommended)”） | `koine/0.1/A00/T00` 的[开工记录](../history/koine/2026-11-18-a00-t00-start.md) D3 与[关闭记录](../history/koine/2026-11-18-a00-t00-close.md) |
| OD-D02 | 2026-11-18 | 生命周期取五态：active、reference、legacy、frozen、archived，archived 由归档目录表达（负责人选“五态 (Recommended)”） | [ADR-0055](../../docs/decisions/0055-koine-document-categories-lifecycle.md) 决策 4、5 |
| OD-D03 | 2026-11-18 | CAS 治理页 2 份与 System、CAS 的旧编号对照 `archive/plans/id-migration.md`、`archive/plans/cas-id-migration.md` 冻结归档（两组都选“冻结归档 (Recommended)”）；CAS 研究只归档 2 份专题研究，20 份目标研究保留为 reference（选“只归档 2 份专题研究”，不是推荐项） | [ADR-0055](../../docs/decisions/0055-koine-document-categories-lifecycle.md) 决策 8 |
| OD-D04 | 2026-11-18 | DD-05 的 9 个文件与 `archive/progress/history/roadmap/R01-system-foundation.md` 纳入冻结清单，即批准计划变更（负责人选“纳入 9 个与 R01 (Recommended)”） | [ADR-0055](../../docs/decisions/0055-koine-document-categories-lifecycle.md) 决策 9、17；[计划变更记录](../history/koine/2026-11-18-g00-t00-plan-change.md) |
| OD-D05 | 2026-11-18 | 预留行的可执行性只按发现登记的“承接任务”列判定，各页加列起生效：koine 0.1 随 `koine/0.1/G00/T02` 批 2，krepi 0.1 随 `koine/0.1/C00/T02` 的 krepi 一批；ADR-0018 决策 6 加注记，krepi 的计划不改字（负责人选“只按列，各页加列起生效 (Recommended)”） | [ADR-0056](../../docs/decisions/0056-koine-context-and-assignees.md) 决策 11、12 |
| OD-D06 | 2026-11-18 | 研究与目标全集代码的关系进 YAML、与代码表并存：目标研究的域文档写 `codes`，检查核对它与正文的代码小节和 krepi、kosmo、kyto 的代码表（负责人选“进 YAML，与代码表并存”，不是推荐项）；CAS 的 19 份只与正文核对（设计定，随 ADR 审阅） | [ADR-0057](../../docs/decisions/0057-koine-document-fields.md) 决策 6、7 |
| OD-D07 | 2026-11-18 | `koine/0.1/C00/T00` 分两批：kyma 的 4 个文件一批，System、CAS 与工作区归档共 382 个文件一批；ADR-0055 决策 11 与规则页的“按项目分批”读作一个项目不拆到两批，即批准改 D5 分组的计划变更（负责人选“两批：kyma；System、CAS 与工作区归档 (Recommended)”） | [计划变更记录](../history/koine/2026-11-18-c00-t00-plan-change.md)；`koine/0.1/C00/T00` 的[开工记录](../history/koine/2026-11-18-c00-t00-start.md#冻结判据) D5 |

## 发现登记

执行中发现、不在当前任务冻结清单内的问题登记在此（TS-08），当前任务不处理；归属任务开工时把相关条目纳入开工记录或拒绝。状态、来源、承接任务与“已处置”子表按 [文档元数据](../../docs/governance/metadata.md#计划与状态页的表) 写：处置过的行移到该子表，不删；预留行 `koine/0.1/A02/T01` 只在有一行 OPEN、承接任务列含它时可执行（共用判据 SR）。编号从 DD-01 起。

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
| DD-02 | 2026-11-18 | OPEN | `koine/0.1/A00/T00` 开工 | koine 仓库的 Actions 设置为 `allowed_actions: all`、`sha_pinning_required: false`；krepi、kalyx、kosmo 为 `selected` 与 `true`，kamp、kyto、krino、kyklo 与 koine 相同（只读 API，2026-11-18）；工作流中的 action 都按 SHA 钉住，但设置不强制 | 负责人决定是否照 krepi、kalyx、kosmo 收紧（GitHub 仓库设置要负责人批准）；不属于 `koine/0.1/A00/T00` 的判据 | — |
| DD-06 | 2026-11-18 | OPEN | `koine/0.1/G00/T00` 批 2 | 入口可达的检查对 `.github/workflows/check.yml`（`koine/0.1/A00/T00` 加入，晚于本任务的开工提交）给警告；它不在开工记录冻结的 36 项中。之后各线新加的非 Markdown 文件同样只给警告，`koine/0.1/C00/T03` 关闭时改为错误 | `koine/0.1/C00/T03` 开工时纳入或拒绝：开工记录给 `.github/` 写的处置（根 README 目录表加 `.github/` 的目录链接）同时覆盖它；关闭之前再核对一次检查的警告清单 | `koine/0.1/C00/T03` |
| DD-08 | 2026-11-18 | OPEN | `koine/0.1/G00/T00` 批 2（独立审查） | 根 `README.md` 第 23 行“提案、设计与功能证明验收”的路由以 `archive/docs/proposals/object-wait.md` 为例，这份 System 提案已由 [ADR-0055](../../docs/decisions/0055-koine-document-categories-lifecycle.md) 决策 9 冻结；迁移时只改路径，链接仍把现行读者引到冻结材料，`koine/0.1/A02/T00` D4 的诊断也会报它 | `koine/0.1/C00/T03`（负责人 2026-11-18 定） | `koine/0.1/C00/T03` |
| DD-09 | 2026-11-18 | OPEN | `koine/0.1/G00/T02` 批 2（独立审查） | ADR-0056 决策 9 只写了承接任务列在登记与开工拒绝时怎样改，没有写一条 OPEN 的发现被另一任务的 PR 改归时本列怎样改（DD-01 经 koine#479 改归即这种情形） | `koine/0.1/C00/T02`（回填各页时写定并补进 metadata.md） | `koine/0.1/C00/T02` |
| DD-10 | 2026-11-18 | OPEN | `koine/0.1/G00/T02` 批 2（独立审查） | `context` 中带 `./` 前缀的路径能通过检查，读者要先规范化；承接任务列（与正文）中写错主线的其他项目编号哪个项目的检查都不报 | `koine/0.1/A02/T00`（读取时规范化路径；跨项目编号的核对另定） | `koine/0.1/A02/T00` |
| DD-11 | 2026-11-18 | OPEN | `koine/0.1/G00/T01` 开工 | 四类文档插入 YAML 头之后，不带提交而指向它们的 `路径:行` 引文在 HEAD 上错位：`koine@8ffe3b73` 上 999 处、指向 45 个文件，其中现行页 6 个文件 28 处（krepi 0.1 与 kosmo 0.1 的状态页、`plans/kosmo-target-scope.md`、`plans/krepi-target-v0.2.md`、`plans/krepi-id-migration.md`、`docs/architecture/formula-conversion.md`）；钉住提交的 822 处不受影响 | `koine/0.1/C00/T01` 开工时纳入或拒绝：批次记录逐文件写出插入的行数，供按 HEAD 读的引文换算；引文的写法属目标全集 0.2 的 Y05；改写其他项目页面中的行号不在 `koine/0.1/C00/T01` 的判据中 | `koine/0.1/C00/T01` |
| DD-12 | 2026-11-18 | OPEN | `koine/0.1/G00/T01` 批 2 | 抽取器的 `docProjectOf`（`atlas/extractor/sources/docs.ts`）按目录名把 `docs/research/cas-target/` 记为项目 `cas`，[ADR-0057](../../docs/decisions/0057-koine-document-fields.md) 决策 7 的组表记为 `kalyx`；kosmo、kyto 的代码表链接只读成文件级的一般链接，不按代码读出小节 | `koine/0.1/A02/T00` 开工时纳入或拒绝（其 D2 读四类文档的字段与组表）；不影响推送程序 | `koine/0.1/A02/T00` |
| DD-13 | 2026-11-18 | OPEN | `koine/0.1/G00/T01` 批 2 | `AGENTS.md` 第 27 行写“ADR、提案、历史记录与模板的 YAML 头按文档元数据写”，ADR-0057 之后研究、架构、治理与产品文档也带 YAML 头；check-docs 会对新文件报错，但入口页的这一句不全 | `koine/0.1/G01/T01` 开工时纳入或拒绝（其 D3 把 AGENTS 收为路由、规则正文链接治理页） | `koine/0.1/G01/T01` |
| DD-17 | 2026-11-18 | OPEN | `koine/0.1/A02/T01` 批 2（DD-15 的审查） | `atlas/` 的端到端测试中有与改动无关地失败或不稳定的用例：`koine@71ab13b4` 的 `atlas/e2e/graph.spec.ts:187`（第 210 行的摘要 10 秒内未更新、第 211 行的 `count()` 不等待；DD-15 审查的重跑中 head 14 次失败 6 次、基点 14 次失败 2 次），`atlas/e2e/refresh.spec.ts:27`（“有新数据”的标记，在推送程序的真实数据包上读到“刷新”，单独重跑时基点与 head 都失败）。共用判据 AT 只要求与基线 worktree 的同一运行对照、不新增失败，没有判据依赖它们 | 负责人决定是否由某个任务承接；不是文档结构变化引起的，不归预留行 | — |
| DD-18 | 2026-11-18 | OPEN | `koine/0.1/A02/T01` 批 2（`koine/0.1/C00/T00` 批 1 报告中的观察，本批核对） | 抽取器把 koine 任务的预算用量读作 `components`、0：`koine@71ab13b4` 的 `atlas/extractor/join.ts` 的 `budgetUse` 只从预算格认出 casxi-build 的两种写法，其余记为 `components`（只计实现仓库的 PR，`casxi-build#` 的 PR 不计）；koine 的预算按仓库根的批或 `atlas/` 的 PR 计（[TS 规则的读法](../../plans/koine.md#ts-规则的读法) 的 TS-03 一行），这些 PR 都在 koine 仓库。推送 `20261119T064248Z` 的数据包（生成器 `d7374bb6`，koine `728656bf`）上，有 `budgetUse` 的 6 个 koine 任务（`koine/0.1/G00/T00`–`koine/0.1/G00/T02`、`koine/0.1/A00/T00`、`koine/0.1/A02/T01`、`koine/0.1/C00/T00`）都是 `components`、`used` 0、`prs` 为空，`atlas/` 的 PR koine#499 也不计；记录没有写用量的 `koine/0.1/A00/T00` 与 `koine/0.1/C00/T00`（各用 1 批）在站点上显示用 0 | `koine/0.1/A02/T00` 开工时纳入或拒绝（它让抽取器随 koine 的规则对齐）；要给抽取器新增 koine 的计数口径（仓库根的批、`atlas/` 的 PR），属预留行“不含”的新功能，不是文档结构变化或数据引起的修复，不归预留行；不影响推送程序 | `koine/0.1/A02/T00` |
| DD-19 | 2026-11-19 | OPEN | `koine/0.1/G00/T03` 开工 | `koine/0.1/G00/T03` D3 的 9 份 legacy 承接后冻结时，指向它们的现行链接有 12 处在 `koine/0.1/C00/T03` 的判据之外（其 D1–D3 只改架构页，D6 只改 CONTRIBUTING 与 AGENTS）：根 `README.md` 第 21、24 行 4 处（两份 pi5 页与两份 2026-10 内核研究），`docs/governance/tracking.md` 第 61 行与 `repositories.md` 第 54 行各 1 处，`progress/linear.md` 第 45、63 行，以及 `plans/krepi-target-v0.4.md` 第 39 行、`v0.6.md` 第 45–46 行、`v0.8.md` 第 47 行共 4 处（以 `runtime-integration` 的平台适配层与 `system-recovery` 的关机协议为依据）。迁移只改路径，这些页仍把现行读者引到冻结材料（同 DD-08），`koine/0.1/A02/T00` D4 的诊断也会报它们。另有不带提交的 `路径:行` 引文 40 处（kosmo、kyto 的目标研究 9 份与 krepi 0.1 状态页的 KD-22），按 ADR-0055 决策 12 只改路径，所引的行冻结后不变，不在这 12 处之内 | `koine/0.1/C00/T03` 开工时纳入或拒绝：koine 自己的四页随承接改指承接者；krepi 目标全集的三页改指承接者会改变依据，按 [项目边界](../../plans/koine.md#项目边界) 另登 DD 交 krepi，随 `koine/0.1/G00/T03` 批 2 交出的承接条目一并告知 | `koine/0.1/C00/T03` |
| DD-20 | 2026-11-19 | OPEN | `koine/0.1/A02/T01` 批 3（DD-16 的作者报告与审查） | 站点读不到普通改名（不是迁入 `archive/`）之前的 PR：整文件实体的编号随普通改名取新路径，PR 的 `files` 写当时的路径，数据包中没有改名的对应（`koine@c3894d69` 的 `atlas/shared/model.ts` 中 Doc 只有沿改名追溯的 `created`），`Atlas.fileAt` 只认 `archive/<编号>`；文档页的“修改历史”缺改名之前的 PR，PR 页“改动的文件”中写旧路径的行没有站内链接。推送 `20261119T082202Z` 的数据包（koine `662966db`）上以 `c3894d69` 的站点代码读：27 份文件在 git 中有普通改名，其中 17 份（System、CAS 与 kyma 的计划与状态页，先改名到 `plans/archive/`、`progress/archive/`，后迁入 `archive/`）的修改历史共缺 239 行，如 `progress/archive/cas-0.5.md` 缺 77 行、4 份 kyma 文档缺 casxi-build#256 等，其中 7 份页首“创建”的 PR 不在修改历史中；未移动树 `c0b177a8` 上修复前的站点同为 27 份、239 行，不是迁移引起的。复现（项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-01/a02-t01/batch3-scratch/`）：`python3 -I scripts/renamed_docs.py live/bundle/data measure/live0822-merge.jsonl <koine 的 checkout> 662966db`，末行输出“absent rows 239” | 负责人决定是否由某个任务承接；补上要由抽取器在数据包中给出普通改名的对应（数据契约 `shared/model.ts` 加字段），属预留行“不含”的新功能，不是文档结构变化或数据引起的修复，不归预留行；0.1 其余任务行的判据都不含它；不影响推送程序 | — |
| DD-21 | 2026-11-19 | OPEN | `koine/0.1/A01/T00` 开工 | 抽取器的 `build` 项目（协调仓库）自 koine#473 起没有出处与仓库：`atlas/extractor/sources/plans-projects.ts` 按 `docs/governance/repositories.md` 仓库表中 `casxi-build` 一行取出处与仓库，koine#473 把该行改写为 `casxi-lab/koine`（原 `casxi-build`）之后读不到。`koine@fe6113de` 的数据包中 `build` 的 `src` 是该页第 28 行、`repo` 为 `casxi-lab/casxi-build`；`koine@79756225` 上两者都没有，标题仍为 casxi-build，站点的 `atlas/shared/config.ts` 另写 `erthoaers/casxi-build`。`atlas/tests/plans/real.test.ts` 的“当前 head”一例因此失败（DD-03 的三例之一）。复现（项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-01/a01-t00/start-scratch/`，两份数据包由 main 的抽取器在模拟镜像上生成）：`python3 -I build_project.py base-fe6113de*/data base-79756225*/data`，前一行 `src` 为 `docs/governance/repositories.md:28`，后一行 `src` 与 `repo` 都是 `None` | 负责人决定 ADR-0054 之后 `build` 的含义：保留为只改协调仓库规则时的项目键、以 `casxi-lab/koine` 一行为出处，还是并入 koine；定了之后再定承接任务。`koine/0.1/A01/T00` 批 1 只把该例改为对 `build` 之外的实体断言出处，不改抽取器（其 D5 要求默认运行与 main 相同）；不影响推送程序 | — |
| DD-26 | 2026-11-19 | OPEN | `koine/0.1/A01/T00` 批 2（koine#522 的审查） | `npm run sync` 的程序 `atlas/extractor/main.ts` 以经过符号链接的路径指名时什么都不做：`koine@05997f92` 中该文件第 244 行的入口判断（`casxi-atlas@ae3cb031` 起）比较解析过符号链接的模块 URL 与原样的 `process.argv[1]`，两者不等时不读、不写、没有输出，退出码 0。cwd 总是物理路径，所以经相对路径运行不受影响：`npm run sync` 在经链接的目录中照常运行，推送程序以 cwd 为 `atlas/`、相对路径 `extractor/main.ts` 调用（同一提交的 `atlas/deploy/atlas_pusher/pusher.py` 第 333 行）。koine#522 把查询命令的同一判断改为比较真实路径。复现（项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-01/a01-t00/close-scratch/`）：`bash bin/sync-link.sh <koine@05997f92 的 atlas/ 目录，npm ci 之后> <经符号链接的同一目录>`，以未知选项运行 6 种入口，经链接的绝对路径一种退出码 0、输出 0 字节，其余 5 种（物理 cwd 与经链接的 cwd 中的相对路径与 `npm run -s sync`、物理绝对路径）都是用法错误、退出码 2 | `koine/0.1/A01/T01` 开工时纳入或拒绝（它加同样的命令行入口）；不影响推送程序 | `koine/0.1/A01/T01` |

### 已处置

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
| DD-01 | 2026-11-18 | RESOLVED | `koine/0.1/A00/T00` 开工 | `tests/test_check_docs.py` 在 `koine@3798196a` 上 22 项失败，都报 `missing archived System plan or state file`（夹具中没有 System 计划归档）；它不在 `scripts/` 下，不是 `koine/0.1/A00/T00` D1 的测试，CI 不运行它 | 已处置：`koine/0.1/G00/T00` 批 2 按 TS-08 的例外修夹具（System 计划与状态改在两个归档目录，CAS 阶段、YAML 头与类别三种检查隔离），加链接越出仓库的回归；该文件 14 个测试通过（[关闭](../history/koine/2026-11-18-g00-t00-close.md)、[ADR-0055](../../docs/decisions/0055-koine-document-categories-lifecycle.md) 决策 16）；把 `tests/` 加入 CI 仍要计划变更 | `koine/0.1/G00/T00` |
| DD-03 | 2026-11-18 | ABSORBED | `koine/0.1/A00/T00` 批 1（本机模拟） | `atlas/` 读本机 checkout 的 3 个用例（`tests/lib/repos.test.ts`、`tests/plans/real.test.ts`、`tests/timeline/real.test.ts`，没有 checkout 时跳过）在迁移后的本机失败：仍期望 `erthoaers/casxi-build` 的地址，`c7bdb98` 一组的当前 head 一例也不过；CI 上跳过，以空的 `CASXI_REPOS` 在本机运行时与 CI 相同（36 个文件通过、4 个跳过） | `koine/0.1/A01/T00`（A 线下一个改 `atlas/` 的任务，其 AT 要求 `npx vitest run` 通过），开工时纳入或拒绝；只影响本机，不影响 CI 与推送程序；已纳入其[开工记录](../history/koine/2026-11-19-a01-t00-start.md#发现)：D5 的 vitest 另以镜像组运行这三个用例，批 1 改三处期望（两处地址，`plans/real.test.ts` 的当前 head 一例中没有出处的 `build` 项目，见 DD-21），不改抽取器 | `koine/0.1/A01/T00` |
| DD-04 | 2026-11-18 | RESOLVED | `koine/0.1/A00/T00` 批 1（首次 CI 运行 [44291442375](https://github.com/casxi-lab/koine/actions/runs/44291442375)） | `scripts/check-docs.py` 按本机文件系统解析仓库外的绝对路径链接：`progress/history/kalyx/2026-11-07-f02-t01-batch1.md` 第 42–43 行指向 `/Volumes/Repository/…/handoff/` 的两个链接在本机通过、在 runner 上报缺失。负责人 2026-11-18 选“改为行内路径，并登记发现”：两处只改为反引号路径（文字与路径不变）随本批合入 | 已处置：`koine/0.1/G00/T00` 批 2：check-docs 对路径以 `/` 开头或越出仓库根的链接一律报错，规则见 [链接的目标](../../docs/governance/documents.md#链接的目标)（[关闭](../history/koine/2026-11-18-g00-t00-close.md)、[ADR-0055](../../docs/decisions/0055-koine-document-categories-lifecycle.md) 决策 14） | `koine/0.1/G00/T00` |
| DD-05 | 2026-11-18 | RESOLVED | `koine/0.1/G00/T00` 开工 | 只适用于冻结项目、但不在 D3 冻结清单中的 9 个文件：System 的 7 份提案（SYS-*，superseded）、`archive/templates/cas-proposal-record.md` 与 `archive/docs/research/low-level-proof-feasibility.md` | 已处置：负责人 2026-11-18 定纳入（OD-D04），随 [ADR-0055](../../docs/decisions/0055-koine-document-categories-lifecycle.md) 决策 9 与[计划变更](../history/koine/2026-11-18-g00-t00-plan-change.md)加入冻结清单，由 `koine/0.1/C00/T00` 迁移 | — |
| DD-07 | 2026-11-18 | RESOLVED | `koine/0.1/G00/T00` 批 2（独立审查） | 任务行 D3 照盘点把“kyma 的记录”列为冻结材料，这一组只有 `progress/history/kyma/2026-11-08-founding.md`：它的 `projects` 为 `[kyma, kyto]`，也是 kyto 的立项记录，kyto 的交付计划、目标全集、0.1 计划与状态页都链接它，[ADR-0036](../../docs/decisions/0036-kyma-into-kyto-and-hil.md) 决策 2 写明它原地保留；照任务行冻结会与之冲突（TS-01） | 已处置：负责人 2026-11-18 选“保留原位，记为 reference (Recommended)”，经[计划变更](../history/koine/2026-11-18-g00-t00-plan-change.md)从这一组移出、留在原处，D3 冻结 386 项、保留 21 项、共 407 项不变（[ADR-0055](../../docs/decisions/0055-koine-document-categories-lifecycle.md) 决策 7，[关闭](../history/koine/2026-11-18-g00-t00-close.md)） | — |
| DD-14 | 2026-11-18 | RESOLVED | `koine/0.1/C00/T00` 开工 | 抽取器（`koine@c0b177a8` 的 `atlas/`，与服务器报告的生成器 `koine@4d5d455d` 相同）按原路径前缀判定文件的角色与编号，不认识归档目录。触发的提交：草稿合并 `b9da80ca`，在 `koine@c0b177a8` 上把冻结清单的 386 个文件移入 `archive/` 并按迁移的例外改路径（由 `make-moves.sh` 生成，身份与日期固定，重跑得到同一 SHA；未推送）。其上 error 仍为 0、推送程序照常上传，但 344 份历史记录读成普通文档，冻结版本 `cas@0.5`、`kyma@0.1` 连同 24 个里程碑、144 个任务消失，`depends` 边少 386 条，时间线多出 566 条移除事件，135 个 kalyx 代码丢失名称，新增 3 条 `join-dangling-ref` warning；只移 System 的草稿合并 `b7982eb7` 上 224 份记录读成普通文档。复现（项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-01/c00-t00/scout/`）：经 `heavy.sh --short` 运行 `repro.sh <koine@c0b177a8 的 atlas/ 目录，npm ci 之后> b2`；或在 `koine@c0b177a8` 的 checkout 中 `git apply --include='atlas/tests/*' --include='atlas/extractor/lib/archive.ts' dd-a-archive-paths.patch` 后在 `atlas/` 运行 `npx vitest run tests/lib/archive.test.ts tests/join/join.test.ts`，12 个失败 | 已处置：`koine/0.1/A02/T01` 批 1 的 [koine#499](https://github.com/casxi-lab/koine/pull/499) 合并为 main@`d7374bb6`（镜像 `sha256:4798f808…`）：归档目录中的文件按原路径分类、以原路径为实体编号，`path`、`src` 与链接按实际路径读，只改路径的移动不算改动（[批 1](../history/koine/2026-11-18-a02-t01-batch1.md)）；镜像的固定与推送程序的重生成不是该行的判据，是 `koine/0.1/C00/T00` D4 的“上线”，由该任务核对，其各批在上线之后合并 | `koine/0.1/A02/T01` |
| DD-15 | 2026-11-18 | RESOLVED | `koine/0.1/C00/T00` 开工 | 站点的文档浏览按路径前缀 `progress/history/` 区分历史记录（`koine@c0b177a8` 的 `atlas/src/views/lists/docs/model.ts` 第 72 行、`DocsView.tsx` 第 49、106 行）：迁入 `archive/` 的记录编号与种类不变、路径带 `archive/`，被放进目录树并计为文档；在草稿合并 `b9da80ca` 的数据包上（抽取器按 DD-14 的原型修复）文档数由 264 变为 608，历史记录仍为 676 份。复现：在 `koine@c0b177a8` 的 checkout 中 `git apply --include='atlas/tests/*' dd-b-site-docs-tree.patch`（DD-14 的同一目录）后在 `atlas/` 运行 `npx vitest run tests/site/docs-tree.test.ts`，1 个失败 | 已处置：`koine/0.1/A02/T01` 批 2 的 [koine#506](https://github.com/casxi-lab/koine/pull/506) 合并为 main@`71ab13b4`（镜像 `sha256:db9f047c…`）：目录树、文档数与“类型”分面的计数按种类 `record` 认历史记录，归档的记录计入 `progress/history/` 一项，`b9da80ca` 的数据包上文档数回到 264（[批 2](../history/koine/2026-11-18-a02-t01-batch2.md)）；镜像的固定不是该行的判据 | `koine/0.1/A02/T01` |
| DD-16 | 2026-11-18 | RESOLVED | `koine/0.1/A02/T01` 批 2（DD-15 的作者报告与审查） | 站点按文件的当前路径查文档：迁入 `archive/` 之后，文档页的“修改历史”读不到迁移之前的 PR（`koine@71ab13b4` 的 `atlas/src/views/entity/DocPage.tsx` 第 40 行按 `doc.path` 查 `indexes.ts` 的 `prsByPath`，PR 的 `files` 写当时的路径），PR 页“改动的文件”中写原路径的行没有站内链接、标题与“新增/修改”标注（`PrPage.tsx` 第 269、281 行查 `entityByPath` 与 `docByPath`，两表只以当前路径为键）。触发的提交：草稿合并 `b9da80ca` 的数据包（main 的抽取器）上，42 份归档文档的修改历史由 157 行变为 42 行（只剩迁移 PR），迁移之前的 166 个 PR 中 633 行失去链接；`koine/0.1/C00/T00` 批 1 之后（推送 `20261119T064248Z`，koine `728656bf`），4 份 kyma 文档的修改历史各缺 casxi-build#304，#304 的 4 行失去链接。复现（项目组工件目录 `artifacts/doc-governance-2026-11-17/koine-01/a02-t01/dd15/`）：`python3 -I scripts/path_lookups.py out/a-base/data out/b2-base/data`，输出“prsByPath, doc: PR rows by path unmoved 157, migrated 42”与“633 rows in 166 PRs” | 已处置：`koine/0.1/A02/T01` 批 3 的 [koine#510](https://github.com/casxi-lab/koine/pull/510) 合并为 main@`c3894d69`（镜像 `sha256:6cec7ba6…`）：文档页的修改历史与 PR 页“改动的文件”由路径找文件改经新的 `Atlas.fileAt`，当前路径查不到时取恰在 `archive/<编号>` 的文档或记录；`b9da80ca` 的数据包上 42 份归档文档的修改历史回到 199 行、166 个 PR 的 633 行补回链接，koine#509 合并之后的现行数据包相同（[批 3](../history/koine/2026-11-19-a02-t01-batch3.md)）；镜像的固定不是该行的判据 | `koine/0.1/A02/T01` |
