# kamp 0.1 阶段：当前状态

- 更新时间：2026-12-24（America/Los_Angeles）。
- 范围、依赖、完成判据、版本检查点与 [推进队列](../../plans/kamp-0.1.md#推进队列) 见 [0.1 阶段计划](../../plans/kamp-0.1.md)；项目总则、护栏与评审分级见 [kamp 交付计划](../../plans/kamp.md)；0.2–1.0 的版本与子功能见 [目标全集](../../plans/kamp-target-scope.md)。
- 规则：状态值的含义见 [跟踪约定](../../docs/governance/tracking.md#工作状态与验证结果)，开工、停止与记录规则见 [任务边界与防扩张规则](../../docs/governance/task-scoping.md)，表的写法见 [文档元数据](../../docs/governance/metadata.md#计划与状态页的表)。状态行第 4 列不超过 300 个字符，只写判据勾选、批次、阻塞与链接，叙述放在历史记录。

负责人于 2026-12-23 决定在现有的 `casxi-lab/kamp` 中为 kamp 立项（[ADR-0116](../../docs/decisions/0116-kamp-project.md)，过程见 [立项记录](../history/kamp/2026-12-23-founding.md)）：kamp 是 casξ 的绘图组件，图形的数学归 kalyx，kamp 承担交互与渲染。0.1 先写别的项目在等的文字，再用两个离屏原型量出首批性能数字；做完以后没有给使用者的能力。规模：7 个里程碑、12 个任务（S 4、M 7、L 1），实例化预算 27 个 PR，止损线 40，链深 4。立项 PR 于 2026-12-23 合并（koine#1627），任务从这时起开工，对外的请求也从这时起发出。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kamp/0.1/C00 | IN PROGRESS | NOT RUN | 分界 ADR；2 个任务；T00 COMPLETE |
| kamp/0.1/C01 | IN PROGRESS | NOT RUN | 文档格式与绘图数据；2 个任务；T00 COMPLETE；T01 IN PROGRESS |
| kamp/0.1/C02 | COMPLETE | PASS | 首批请求；2 个任务；T00、T01 COMPLETE |
| kamp/0.1/E00 | IN PROGRESS | NOT RUN | 仓库、文档与规则；3 个任务；T00 COMPLETE；T01 IN PROGRESS |
| kamp/0.1/E01 | PLANNED | NOT RUN | 收尾；1 个任务 |
| kamp/0.1/P00 | PLANNED | NOT RUN | 二维原型与首测；1 个任务 |
| kamp/0.1/P01 | PLANNED | NOT RUN | 三维原型与首测；1 个任务 |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kamp/0.1/C00/T00 | COMPLETE | PASS | D1–D5 已勾；1 批；`v0.1.0`；[开工](../history/kamp/2026-12-23-c00-t00-start.md)、[关闭](../history/kamp/2026-12-23-c00-t00-close.md)；[分界稿](../../docs/proposals/kamp-boundary.md) 送签中 |
| kamp/0.1/C00/T01 | PLANNED | NOT RUN | 未开工；`v0.1.0`；承接 [WD-05、WD-10](#发现登记)；分界稿里 Q-C1 与 KX-27 的几行照 [计划变更](../history/kamp/2026-12-23-sampling-cases-plan-change.md) 改 |
| kamp/0.1/C01/T00 | COMPLETE | PASS | D1–D6 已勾；2 批；`v0.1.0`；[开工](../history/kamp/2026-12-23-c01-t00-start.md)、[批 1](../history/kamp/2026-12-23-c01-t00-batch1.md)、[关闭](../history/kamp/2026-12-23-c01-t00-close.md) |
| kamp/0.1/C01/T01 | IN PROGRESS | NOT RUN | D1–D5 已勾；批 2；`v0.1.0`；承接 [WD-18](#发现登记)，纳入 [WD-07、WD-09](#已处置)；[开工](../history/kamp/2026-12-23-c01-t01-start.md)、[批 1](../history/kamp/2026-12-23-c01-t01-batch1.md) |
| kamp/0.1/C02/T00 | COMPLETE | PASS | D1–D5 已勾；1 批；`v0.1.0`；[开工](../history/kamp/2026-12-23-c02-t00-start.md)、[关闭](../history/kamp/2026-12-23-c02-t00-close.md) |
| kamp/0.1/C02/T01 | COMPLETE | PASS | D1–D6 已勾；2 批；`v0.1.0`；[开工](../history/kamp/2026-12-24-c02-t01-start.md)、[批 1](../history/kamp/2026-12-24-c02-t01-batch1.md)、[关闭](../history/kamp/2026-12-24-c02-t01-close.md) |
| kamp/0.1/E00/T00 | COMPLETE | PASS | D1–D6 已勾；3 批；`v0.1.0`；[开工](../history/kamp/2026-12-23-e00-t00-start.md)、[批 1](../history/kamp/2026-12-23-e00-t00-batch1.md)、[批 2](../history/kamp/2026-12-23-e00-t00-batch2.md)、[关闭](../history/kamp/2026-12-23-e00-t00-close.md) |
| kamp/0.1/E00/T01 | IN PROGRESS | NOT RUN | D1–D4 已勾；批 2；`v0.1.0`；[开工](../history/kamp/2026-12-24-e00-t01-start.md)、[批 1](../history/kamp/2026-12-24-e00-t01-batch1.md)；[计划变更](../history/kamp/2026-12-23-sampling-cases-plan-change.md) |
| kamp/0.1/E00/T02 | PLANNED | NOT RUN | 未开工；`v0.1.0`；承接 [WD-15](#发现登记)，纳入 [WD-17](#已处置)；[计划变更](../history/kamp/2026-12-23-sampling-cases-plan-change.md) |
| kamp/0.1/E01/T00 | PLANNED | NOT RUN | 未开工；`v0.1.0`；承接 [WD-02](#发现登记)；[计划变更](../history/kamp/2026-12-23-sampling-cases-plan-change.md) |
| kamp/0.1/P00/T00 | PLANNED | NOT RUN | 未开工；`v0.1.0`；Pi 5 见 [OD-W05](#待负责人决定)；承接 [WD-11](#发现登记) |
| kamp/0.1/P01/T00 | PLANNED | NOT RUN | 未开工；`v0.1.0`；Pi 5 见 [OD-W05](#待负责人决定) |

## 版本检查点

0.1 只设一个检查点 `v0.1.0`，12 个任务都属它，它就是阶段门。检查点门与标签规则见 [0.1 阶段计划](../../plans/kamp-0.1.md#版本检查点)；各任务的进度只看上文的状态行。标签在门满足之后由负责人授权（TS-11），ADR-0116 不预先授权。门满足并打标签后，标签列写标签与它指向的提交，收据列链接 koine 的检查点记录。

| 版本（标签） | 标签 | 收据 |
| --- | --- | --- |
| `v0.1.0` | 未打 | — |

## 活动位数

活动位数 N 由负责人决定（ADR-0079 决策 1–5；[任务行与执行](../../plans/kamp.md#任务行与执行)）；改 N 时在本表加一行，不删旧行。

| 活动位数 | 决定 | 日期 |
| --- | --- | --- |
| 3 | OD-W04 | 2026-12-23 |

## 下一步

按 [推进队列](../../plans/kamp-0.1.md#推进队列) 投影（TS-17）；活动位是队列中前 3 个可执行条目。

1. `kamp/0.1/C01/T01`（活动，已开工）：批 2，不勾判据；剩余预算 M，≤3 PR，用 1。
2. `kamp/0.1/E00/T01`（活动，已开工）：批 2，D5；剩余预算 M，≤2 PR，用 1。
3. `kamp/0.1/E00/T02`（活动，未开工）：先写开工记录；预算 M，≤3 PR，用 0。

## 待负责人决定

下列事项需要负责人决定；涉及的任务在决定前停在对应判据（TS-07 第 8 项），agent 不调查替代方案；行内写明不停的，照该行做（OD-W05 不停）。每项附推荐默认值与受影响的判据（[精简规则](../../plans/kamp.md#精简规则)）；决定记入 ADR 或计划变更后，从本表删去该行，在下面的“已决定”子表加一行（[文档元数据](../../docs/governance/metadata.md#计划与状态页的表)）。编号从 OD-W01 起（P-5），跨版本接续。0.2 起的版本要问的题留在目标全集的 [未决事项](../../plans/kamp-target-scope.md#未决事项)，到各自的最晚时点之前由项目会话登号再问。

| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |
| --- | --- | --- | --- |
| OD-W05 | 0.1 的首测用哪块 Pi 5、什么时候用（目标全集的 Q-C8 后一半）。0.1 开工时问过，负责人答等原型写好再定（2026-12-23）；两个原型写好时再问 | `kamp/0.1/P00/T00` D6、`kamp/0.1/P01/T00` D6 中 Pi 5 的读数；不影响其余判据，也不进阶段门 | 推荐照 kosmo 的做法：命令全文与程序的 SHA-256 先交负责人确认，确认之后才在板上跑。用哪块、什么时候没有推荐，看负责人手上的板。没有答之前，两个原型只在主机与 CI 上跑，写“未在 Pi 5 上测”，任务照样能关闭 |

### 已决定

| 编号 | 决定日期 | 结论 | 记入 |
| --- | --- | --- | --- |
| OD-W01 | 2026-12-23 | 批准后就立项，只做 0.1（Q-N1）；目录没有点名、课堂上又常用的图形功能在 1.0 之前做，点名的一行数成 14 样（Q-N2）；分界 ADR 由 kamp 起草，kyklo 的一份暂由负责人代看（Q-N3 甲）；拆成两份时，前一份先合入就算满足 kalyx 0.7 的前提（Q-N3 乙） | [ADR-0116](../../docs/decisions/0116-kamp-project.md) 决策 1、4、6、14 |
| OD-W02 | 2026-12-23 | 沿曲线读数、图例、图上拖点归 kamp，方向键默认沿曲线走（Q-N4）；准许每版收尾在 x86_64 上手动跑一次检查（Q-N6）；使用者按停止，已经画出的留下并写明没有算完（Q-N7）；标准窗等比，每单位 80 像素（Q-N8） | [ADR-0116](../../docs/decisions/0116-kamp-project.md) 决策 9、12、17 |
| OD-W03 | 2026-12-23 | 批准立项，起草并开立项 PR，合并之前再请负责人批准（P-1）；首批请求直接发，发完把正文给负责人（P-2）；15 条默认照用，kamp 也为触摸留位（P-3）；研究会话接着做项目会话（P-4） | [ADR-0116](../../docs/decisions/0116-kamp-project.md) 决策 1、3、5、6、15、18、19 |
| OD-W04 | 2026-12-23 | 发现编号 WD、决定编号 OD-W（P-5）；主线 C、P、E（P-6）；活动位数 3（P-7）；合并照 krino，审查分三级（P-8） | [ADR-0116](../../docs/decisions/0116-kamp-project.md) 决策 2、3、21、22 |
| OD-W06 | 2026-12-23 | 分界稿的两个 koine PR（`kamp/0.1/C00/T00`、`kamp/0.1/C00/T01`）审过就由 kamp 自己合；正式的分界 ADR 仍要负责人批准 | 回答文件 `artifacts/kamp/owner-answers/owner-answers-kamp-20261223T1245Z.json`（SHA-256 `270c852d83cfbd1ad575dcda29fd7ec245aef4a1d55a6a433428af942f174728`）；[交付计划](../../plans/kamp.md#任务行与执行) 的“合并”、[0.1 阶段计划](../../plans/kamp-0.1.md#预算与止损) 的“负责人审批” |
| OD-W07 | 2026-12-23 | 0.1 各批的代理数与档位一次定好：不设人数上限，写作由会话自己做，写作与复核都用强档；人数由会话定，每个工作流少于 10 个代理 | 回答文件 `artifacts/kamp/owner-answers/owner-answers-kamp-20261223T1301Z.json`（SHA-256 `f3e61c0362c5e13a2217db2ea936ec023537a39664e683bdcbb766911e0b455a`）；[交付计划](../../plans/kamp.md#任务行与执行) 的“活动位与会话” |
| OD-W08 | 2026-12-23 | kamp 在 koine 0.3 期间照旧手写状态页，koine 0.4 实例化时再排接入（koine 的 OD-D674）；以后新立项的项目从立项起就用台账（OD-D676）。负责人先在 kamp 会话中说“立项时就采用台账格式，避免之后需要切换”，随后在 koine 会话中这样答定；前一份回答文件里会话的读法“现在就接入”作废 | 回答文件 `artifacts/kamp/owner-answers/owner-answers-kamp-20261223T1506Z.json`（SHA-256 `c51113bf59c42e070a0d2d97aa85d424735edf88a7c7900177278fb1af83b21c`）、`artifacts/doc-governance-2026-11-17/koine-03/owner-answers-koine-20261223T1512Z.json`（SHA-256 `5aecf1e8fd9f65cb7e334feb8b7b5af5e387c721c332aa8c08f537c2a6666eb0`）；[koine 的计划变更](../history/koine/2026-12-23-gate-kamp-plan-change.md)；[交付计划](../../plans/kamp.md#跨项目关系) 的“koine”一条不用改 |
| OD-W09 | 2026-12-23 | kamp#4 审满 3 轮仍有 1 条必改：准再派 1 人只看这次的改动，没有必改的就合并，有就再停下。只管这一次，不改评审分级 | 回答文件 `artifacts/kamp/owner-answers/owner-answers-kamp-20261223T1552Z.json`（SHA-256 `ec9060256b0ed15298a7b8efa7addc1318611d6c93938d07fbd8f760c04c537b`）；[批 1 记录](../history/kamp/2026-12-23-c01-t00-batch1.md) |
| OD-W10 | 2026-12-23 | kamp#6 审满 3 轮，没有必改，剩 1 条应改（贡献说明一句话）：准改完再派 1 人只看这次的改动，没有必改和应改的就合并，有就再停下。只管这一次，不改评审分级 | 回答文件 `artifacts/kamp/owner-answers/owner-answers-kamp-20261223T2202Z.json`（SHA-256 `9ea0ef531402b4998ee248134bfe72a05697e6e01401e9729108cef9308e4f6b`）；[批 2 记录](../history/kamp/2026-12-23-e00-t00-batch2.md) |
| OD-W11 | 2026-12-23 | kyklo 请 kalyx 多做的四件都收，做在哪一版由 kalyx 实例化时定：几何步骤的格式由 kalyx 写定并公开读写；一次算出整张图，精确与近似都要；移动途中的三种特殊情形都报，折线路径也由 kalyx 一次收下（没有取推荐项）；动点的轨迹给连续的证据 | 回答文件 `artifacts/kamp/owner-answers/owner-answers-kamp-20261224T0007Z.json`（SHA-256 `f5287eed8665b5c4540567947eb4a8dbbd6313b1921c31dfa093d3664739b83f`）；登在 [计划变更](../history/kamp/2026-12-23-sampling-cases-plan-change.md)；写进 [分界稿](../../docs/proposals/kamp-boundary.md) 由 `kamp/0.1/C00/T01` 做，kalyx 的目标全集由 kalyx 改 |
| OD-W12 | 2026-12-23 | 代 kyklo 签分界的决定：照它的意见改好、由它的研究会话逐条核过就算签；改走样或碰到要负责人定的再问；正式的分界 ADR 合并之前仍要负责人批准 | 回答文件 `artifacts/kamp/owner-answers/owner-answers-kamp-20261224T0016Z.json`（SHA-256 `2899241993263c23f6f67228687b2215583977793ade17c5d00a0e2aadf881ca`） 第 1 题；登在 [计划变更](../history/kamp/2026-12-23-sampling-cases-plan-change.md)；由 `kamp/0.1/C00/T01` 照做 |
| OD-W13 | 2026-12-23 | 采样用例集的计划变更：提案含全部 78 条，期望最晚在 kamp 0.2 算完；这个计划变更的 PR 审过、检查通过就合并，不再问 | [计划变更](../history/kamp/2026-12-23-sampling-cases-plan-change.md)；回答文件 `artifacts/kamp/owner-answers/owner-answers-kamp-20261224T0016Z.json`（SHA-256 `2899241993263c23f6f67228687b2215583977793ade17c5d00a0e2aadf881ca`） 第 2 题 |
| OD-W14 | 2026-12-23 | 旧图可以先显示，标明是旧的，不参与读数（Q-C1）：换窗时按新窗口先画旧数据，新数据到一列换一列，超过 4 倍或盖不住四分之一就不显示；参数、式子或设置变了时留着上一幅，写明是哪个值算的，新的一幅齐了整幅换上。kamp、kyklo、kosmo 照用 | [目标全集](../../plans/kamp-target-scope.md#负责人已定的)；[计划变更](../history/kamp/2026-12-23-sampling-cases-plan-change.md)；回答文件 `artifacts/kamp/owner-answers/owner-answers-kamp-20261224T0016Z.json`（SHA-256 `2899241993263c23f6f67228687b2215583977793ade17c5d00a0e2aadf881ca`） 第 3、4 题 |
| OD-W15 | 2026-12-23 | 以后分派任务照其他项目现在的方式：每个任务新开一个 Remote Control 会话来接，开在负责人指定的账号。项目会话换成“Kamp 0.1”，留在它现在的账号；取代 OD-W03 中由研究会话接着做项目会话的一项（P-4） | 回答文件 `artifacts/kamp/owner-answers/owner-answers-kamp-20261224T0613Z.json`（分派方式；SHA-256 `9cbef88a9433a62eec5ad29df9ed4e4e121bfeb083f96f0ccd3761a641981268`）、`artifacts/kamp/owner-answers/owner-answers-kamp-20261224T0612Z.json`（换项目会话；SHA-256 `94381411698526d6f6fe535992022cbf2c70a5bf27e4d28bc30a781543b141b5`）、`artifacts/kamp/owner-answers/owner-answers-kamp-20261224T0620Z.json`（第 1 题账号，第 2 题项目会话留在原处；SHA-256 `5b0f19fbbb25e23b7bf67613c22478ed671a94be048c0be2d0bbe00cb4debc7a`）；[交付计划](../../plans/kamp.md#任务行与执行) 的“活动位与会话” |

## 发现登记

执行中发现、不在当前任务冻结清单内的问题登记在此（TS-08），当前任务不处理；归属任务开工时把相关条目纳入开工记录或拒绝。状态、来源与“已处置”子表按 [文档元数据](../../docs/governance/metadata.md#计划与状态页的表) 写：处置过的行移到该子表，不删。编号从 WD-01 起（P-5），跨版本接续；WD-01–WD-05 是立项时发现的。

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
| WD-02 | 2026-12-23 | OPEN | [ADR-0116](../../docs/decisions/0116-kamp-project.md) | （中）koine 的 skill、交付计划与模板列举项目时没有 kamp，照它们做的会话会漏掉 kamp。五份 skill 是 `tools/skills/` 下的 `koine-line`、`koine-plan-change`、`koine-impl-pr`、`koine-record` 与 `koine-review`（最后一份连 krino 也没有）；交付计划是“共享页面的改动”与“跨项目关系”两条（`koine@6c4d5b4b6:plans/koine.md:109`、`koine@6c4d5b4b6:plans/koine.md:135`）；模板是 `templates/task-start.md` 与 `templates/integration-record.md`，这两份连 krino 也没有 | koine 的项目会话决定由谁改；kamp 不改这些文件，立项合并后告知，过门时核对改了没有。koine 已改（koine#1637，[维护记录](../history/maintenance/2026-12-23-kamp-lists.md)），还没有核对 | `kamp/0.1/E01/T00` |
| WD-05 | 2026-12-23 | OPEN | [ADR-0116](../../docs/decisions/0116-kamp-project.md) | （中）分界 ADR 可能拆成两份，kosmo 的文字写的是整份。ADR-0033 的 B68 写“分界 ADR 在 kalyx 0.7 实例化之前”（`koine@6c4d5b4b6:docs/decisions/0033-kosmo-long-term-plan.md:347`），kosmo 目标全集的前提与门同样不分份（`koine@6c4d5b4b6:plans/kosmo-target-scope.md:597`、`koine@6c4d5b4b6:plans/kosmo-target-scope.md:605`）；负责人已定前一份先合入就算满足 kalyx 0.7 的前提（Q-N3 乙，ADR-0116 决策 14） | 分界 ADR 的稿子写明这一读法；真的拆开时，前一份写明与 ADR-0033 的关系并在 ADR-0033 加注记，kosmo 目标全集的两处由 kosmo 改。读法已写进分界稿的决策 12 并送签（[关闭记录](../history/kamp/2026-12-23-c00-t00-close.md)），剩下拆不拆与注记，由 `kamp/0.1/C00/T01` 承接 | `kamp/0.1/C00/T01` |
| WD-06 | 2026-12-23 | OPEN | `kamp/0.1/C01/T00` 批 1 | （中）“指点与触摸在 1.0 之后”要复核了。ADR-0116 写着，kosmo 改了“1.0 的原生应用只用按键”，或 kyklo 的触摸在 1.0 里的分量定下来，就复核决策 19 与默认-15（`koine@ab19125d:docs/decisions/0116-kamp-project.md:276`；目标全集写的是 kyklo“若把触摸放进 1.0”，`koine@ab19125d:plans/kamp-target-scope.md:1170`）。后一个条件已成立：负责人 2026-12-23 把 kyklo 的触摸定为 1.0 的浮动内容，写进 1.0 的计划，先做不等别人的部分，kosmo、krepi、kyto 没到时写“等待”，不挡过门（`artifacts/kyklo/owner-answers/owner-answers-kyklo-20261223T1506Z.json` 的 Q9，SHA-256 `8448b3d472dacba90370f2c21a9df17d0e7ec09527b02254d3518718aa210af3`）。kosmo 的一句没有变 | 推荐不改：1.0 之前仍只留位，不实现。0.2 实例化时随别的题问负责人；在那之前 kosmo 改了那一句的，提前问 | — |
| WD-10 | 2026-12-23 | OPEN | `kamp/0.1/C00/T00` 批 1 | （中）写分界稿时改了研究稿的几处主张，研究页没有跟着改，有四处照研究页做会做错。一，给 kalyx 的字段表还列着“法线”（`koine@9c65f938:docs/research/kamp-target/z-engineering.md:851`），分界稿改为只请切点与方向，另补含义一层的版本号与折线的偏差界；二，绘图数据的轨迹负例（时间从 0.9 跳到 1.1，`koine@9c65f938:docs/research/kamp-target/d-data-jobs.md:145`）本身是合法的一步，解码判不出，改成停止处之后还有样本，见分界稿 KX-23；三，动作表带两份键位，用 `=` 与 `j` 打开键入框（`koine@9c65f938:docs/research/kamp-target/a-trace-analysis.md:1577–1582`），分界稿推荐 `=` 一律键入、`j` 归 kyklo、只留一份键位，kyklo 还没有答；四，kalyx 的工作量或输出限额用完，作业服务里应记失败，研究页记资源用尽（`koine@9c65f938:docs/research/kamp-target/d-data-jobs.md:1018`） | 以分界稿为准，对 Z04 一节的差别另列在它的“与研究稿不同的地方”（[分界稿](../../docs/proposals/kamp-boundary.md#与研究稿不同的地方)）。第一、三处由 `kamp/0.1/C02/T01` 照改，第二处已由 `kamp/0.1/C01/T01` 改好（[批 1 记录](../history/kamp/2026-12-23-c01-t01-batch1.md)），第四处在 0.2 实例化写 D08 的任务行时照改。会签改了主张的，由 `kamp/0.1/C00/T01` 再对一次。第一处已由 `kamp/0.1/C02/T01` 批 1 办完：给 kalyx 的页只请切点与方向，见[批 1](../history/kamp/2026-12-24-c02-t01-batch1.md)。另有与目标全集、研究页不同的地方，见[对照表](../data/kamp-0.1/c02-t01-differences.tsv)，0.2 起写任务行时照它。第三处已由 `kamp/0.1/C02/T01` 批 2 办完：动作表只有一份键位，`=` 打开键入框，不用 `j`，见[关闭](../history/kamp/2026-12-24-c02-t01-close.md)。剩第四处与会签后的核对 | `kamp/0.1/C00/T01` |
| WD-11 | 2026-12-23 | OPEN | `kamp/0.1/E00/T00` 开工 | （中）kamp 与 kosmo 的锁文件里同名的包，`deps` 一步只核对版本，不核对打开的特性。特性不同也可能改变画出的像素：kosmo 的 `num-traits` 由 kalyx 带入 `std` 特性（`koine@030c82a3:plans/kosmo.md:107`），kamp 的闭包里没有 kalyx，打开的特性多半不同（推断） | 第一次用 kosmo 的渲染库画图时，列出两边特性不同的包，画同一份显示列表比字节；有差别的，把特性对齐也加进 `deps` 一步 | `kamp/0.1/P00/T00` |
| WD-15 | 2026-12-23 | OPEN | `kamp/0.1/E00/T00` 批 2 | （中）kamp#6 的审查与复核留下的小处，现在的代码都是对的：一，`kosmo-testkit` 只供测试用，写进画图 crate 的一般依赖时 `layout` 与 `deps` 都不提；二，submodule 的仓库本身坏了时（不是 `deps/kosmo` 目录坏了），检查提示的命令恢复不了；三，`xtask/src/deps.rs` 讲锁文件的一条注释说得不准；四，五处测试盲点，最要紧的是 `links` 一条：测试的样例是真实中不会有的包，规则若写反，对真实的包全部失效而测试照样通过；另有一处（`repo::output` 不经 `repo::git`）还没有写测试；五，`CONTRIBUTING.md` 里“操作系统”没有说是包所运行的那个，仓库别处用这个词指 krepi | 由 `kamp/0.1/E00/T02` 改，它本来就要往 `layout` 步加静态检查。做法与写好的四处测试在 `artifacts/kamp/0.1-e00-t00/b2-r3/`（`report-a.md` 可改 3、`report-b.md` 可改 1–3、`work-b/tools/newtests.diff`）与 `b2-verify/report.md` | `kamp/0.1/E00/T02` |
| WD-16 | 2026-12-23 | OPEN | `kamp/0.1/E00/T00` 批 2 | （中）`deps` 现在不准任何一份锁文件里有 kalyx（`kamp@cf3fb29:xtask/src/deps.rs:289`），以后有两件事会撞上：一，建 `worker/`、第一次锁 kalyx 时，它的锁文件本来就要有 kalyx；同时没有一步查 `worker/` 不经 `kamp-render2d` 间接带进 kosmo。二，计算器上的程序经 `kosmo-sdk` 取用框架时会带进 kosmo 钉的 kalyx | 第一件由目标全集 [Z15](../../docs/research/kamp-target/z-engineering.md#z15-kalyx-标签取用与跟进) 落到的任务做：准许 `worker/Cargo.lock` 有 kalyx，另查它没有 kosmo。第二件由建那个程序的任务做：改成逐个 crate 查。两版实例化时各写进任务行 | — |
| WD-18 | 2026-12-23 | OPEN | `kamp/0.1/C01/T01` 批 1 | （中）kamp#8 的第 3 轮审查都是 pass，留下 15 条没有改（应改 9、可改 6）。没有一条会画出假的连线；有两处照页的字面写会被拒收，得走页上没有说的另一种写法。一，格式页四处（`kamp@ea8d2aa:docs/requirements/plot-data.md`）：点的误差没有证明时，闭的段端写不出来，页上没有说走哪条路；内估计没有说只算误差已证的值；窗口边上照样收窗口外的极限，左窗口边会多画标记；同一处写两个不同的值也收。二，读程序两处与页不合，只差多报的错误名：不该出现的字段照样拿来查，末块没有收齐时前面的块查不查随消息的先后而变。三，有 11 处规则没有小报文守着，或小报文打偏；读程序的上限没有东西核对；写例子的脚本慢了三倍；另 5 条小处 | 送 kosmo、kalyx 会签之前改，免得会签以后又换固定提交：`kamp/0.1/C01/T01` 批 2 用 1 个 kamp PR 改，在它的预算之内，批 3 送签。反例与改法在 `artifacts/kamp/0.1-c01-t01/b1-r3/` 的 `report-a.md`、`report-b.md`、`report-c.md` | `kamp/0.1/C01/T01` |
| WD-23 | 2026-12-24 | OPEN | `kamp/0.1/C02/T01` 批 2（kosmo 的逐条答复） | （中）kosmo 逐条答了给它的 19 条，并请 kamp 回六件。第一件（旧图的例子）已在 kamp#12 改好，其余要改分界稿或给 kosmo 的页，还没有改。一，改尺寸时长边界怎样舍入。页上写先把使用者要的窗口向外舍入（`kamp@3f34cbdf:docs/requirements/kosmo.md:127–130`）；kosmo 请改成屏上的窗口从舍入过的一份算，使用者要的窗口原样留着，到下一条平移或缩放才改用舍入过的一份，这样来回改尺寸能逐位还原。二，刻度标签的矩形要画之前的上界，还是晚一帧的实际值。三，角度制的步长在 15 度以上只留 30、45、90 与 90 的倍数，kyklo 已同意，还没有写进稿子。四，带坐标平面的一版要不要早锁检查点，要的话锁哪几样、什么时候要。五，几处要顺手写明：界外的窗口准许往界内走；没有改到的一轴不舍入；图区不足 800 行时每单位 40 像素随正式 ADR 送批；步长函数返回步长、单位、刻度三样；六种曲线颜色也不等于焦点框的颜色，图例的选中底色另算，数值由 kamp 提；按住一个键时只保证同一串命令结果相同（`kamp@3f34cbdf:docs/requirements/kosmo.md:160`）；没有 Alt 时“没有别的办法”一句可以改窄（`kamp@3f34cbdf:docs/requirements/kosmo.md:384`）。六，窗口上限“宽与较大边界之比不小于 `2^-34`”（`kamp@3f34cbdf:docs/requirements/kosmo.md:220`）会挡住 kyklo 写定的一个检查：坐标 `10^12`、窗宽 1/1000。它接受放宽，也接受保留、超过时拒绝并给出原因。这个数是样本按绝对坐标存成双精度时的精度界（`koine@3f8ae375:docs/research/kamp-target/v-viewport.md:179`、`koine@3f8ae375:docs/research/kamp-target/v-viewport.md:283`），样本改存列号加列内偏移以后可以放宽 | 答法由 `kamp/0.1/C00/T01` 随分界稿的改稿定，并答 kosmo 与 kyklo；照答法改给 kosmo 的页与 `coordinate_plane.py` 归 `kamp/0.1/E01/T00`，在它的 1 个 kamp PR 里。答复全文 `artifacts/kamp/0.1-c02-t01/delivery/replies/kosmo-2026-12-24-r19.md`，SHA-256 `d359715fabaefc8e5f33c2ee56fd58e92c773511a2943a56ac125fca8a16d10a` | `kamp/0.1/C00/T01`、`kamp/0.1/E01/T00` |

### 已处置

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
| WD-01 | 2026-12-23 | RESOLVED | [ADR-0116](../../docs/decisions/0116-kamp-project.md) | （中）krepi 的计划文字还按 kamp 没有立项写。目标全集三处写“没有产品代码与计划”“各自立项时”“立项与实例化时定”（`koine@6c4d5b4b6:plans/krepi-target-scope.md:791`、`koine@6c4d5b4b6:plans/krepi-target-scope.md:816`、`koine@6c4d5b4b6:plans/krepi-target-scope.md:826`），版本与范围现在由 ADR-0116 决策 4 与 kamp 目标全集写定。0.2 实例化要问的 B-20 组里，“应用怎样进镜像”一条只写了 kyklo 仓库私有（`koine@6c4d5b4b6:plans/krepi-target-v0.2.md:119`），没有写 kamp 现在也是私有，公开的 krepi 同样锁不了它的提交 | krepi 的项目会话起草 krepi 的计划变更；kamp 不改 krepi 的页面，立项合并后告知，进镜像的一问随 `kamp/0.1/C01/T00` 交给 krepi 的请求再提一次。已办：krepi 的几处由 koine#1652 改好，进镜像的一问随 krepi-2 提了（[批 1 记录](../history/kamp/2026-12-23-c01-t00-batch1.md)） | `kamp/0.1/C01/T00` |
| WD-03 | 2026-12-23 | RESOLVED | [ADR-0116](../../docs/decisions/0116-kamp-project.md) | （中）kosmo 目标全集里图形的登记时点与立项的安排不同。IF-12 一行写“kamp、kyklo 与数据应用在各自立项时补登”（`koine@6c4d5b4b6:plans/kosmo-target-scope.md:958`），kamp 的补登不随立项 PR，由 `kamp/0.1/C01/T00` 在 krepi 0.2 实例化之前做。另有两处还按 kamp 没有立项写：“kamp、kyklo（各自立项时）”（`koine@6c4d5b4b6:plans/kosmo-target-scope.md:974`）与“kamp、kyklo 没有 Project”（`koine@6c4d5b4b6:plans/kosmo-target-scope.md:1104`） | IF-12 的补登由承接任务登在该行之下，立项合并后先告知 kosmo 推后到哪里；另两处由 kosmo 的项目会话在它自己的计划变更中改。已办：三处旧句由 koine#1664 改好，IF-12 的补登由 koine#1666 登记（[关闭记录](../history/kamp/2026-12-23-c01-t00-close.md)） | `kamp/0.1/C01/T00` |
| WD-04 | 2026-12-23 | RESOLVED | [ADR-0116](../../docs/decisions/0116-kamp-project.md) | （中）打开一张图时方向键默认做什么，kosmo 的研究与负责人的决定不同。kosmo 假设“图形视图里方向键平移一格”，追踪是另一个模式（`koine@6c4d5b4b6:docs/research/kosmo-target/k-input-focus.md:622`，原文标明是产品键盘未定时的假设）；负责人定的是默认沿曲线走，按一个键切到移动窗口（Q-N4，ADR-0116 决策 17）。坐标平面若把方向键写死在自己的键位表里，追踪就走不动 | kamp 在分界 ADR 与坐标平面的请求里写明：坐标平面只给命令，方向键的绑定归图层的提供方；kosmo 会签之后由 kosmo 改自己的页面，另有一处同样的假设（`koine@9c65f938:docs/research/kosmo-target/k-input-focus.md:618`）。分界稿一半已写并送签（[关闭记录](../history/kamp/2026-12-23-c00-t00-close.md)），剩下坐标平面的请求，由 `kamp/0.1/C02/T01` 承接。已纳入 `kamp/0.1/C02/T01` 批 1，见[开工记录](../history/kamp/2026-12-24-c02-t01-start.md)。已办：给 kosmo 的页写明方向键归应用，坐标平面不带自己的键位，见[批 1](../history/kamp/2026-12-24-c02-t01-batch1.md)。kosmo 的两处研究页由 kosmo 自己改（会签时答应），还没有改 | `kamp/0.1/C02/T01` |
| WD-07 | 2026-12-23 | ABSORBED | `kamp/0.1/C01/T00` 批 1 | （中）kamp#4 的复核与批 1 记录的审查留下几处没有改，都不动已写的字节：一、给视图状态加必有字段，版本一节有两种读法，升主版本还是只升视图状态自己的版本（`kamp@7213fc4f:docs/requirements/saved-graphs.md:417–419`、`kamp@7213fc4f:docs/requirements/saved-graphs.md:431–433`）；二、需求 9 说能重算的数据不进文档，与需求 6 准许提供方存一份画面字面不合（`kamp@7213fc4f:docs/requirements/saved-graphs.md:194–195`）；三、带值钉在图上的标记，在它的类别被拒绝时显示不显示，两页都没有写（`kamp@7213fc4f:docs/requirements/saved-graphs.md:199–201`、`kamp@7213fc4f:docs/requirements/krepi.md:138`）；四、核对脚本的自检没有换两行次序的改动页，也没有改错规则 1 后两个数的例子的改动页，脚本入口失效时 `cargo xtask check` 照样通过（`kamp@7213fc4f:docs/requirements/checks/saved_graphs.py:882–899`、`kamp@7213fc4f:docs/requirements/checks/saved_graphs.py:822`、`kamp@7213fc4f:docs/requirements/checks/saved_graphs.py:943–944`） | `kamp/0.1/C01/T01`：它在同一目录写绘图数据的格式页，也往同一步检查里加脚本。改法见 `artifacts/kamp/0.1-c01-t00/review-verify/report.json`。在 krepi 0.2 实例化之前改完，之后要走接口变更流程；改了格式页，IF-12 登记行的提交跟着更新；改了 krepi 一页，告知 krepi。已纳入 `kamp/0.1/C01/T01` 批 1，见[开工记录](../history/kamp/2026-12-23-c01-t01-start.md)；已改好（[批 1 记录](../history/kamp/2026-12-23-c01-t01-batch1.md)） | `kamp/0.1/C01/T01` |
| WD-08 | 2026-12-23 | RESOLVED | `kamp/0.1/C00/T00` 开工 | （中）kamp 给 kalyx 的连续性需求只写了式子在区间上连续（`kamp@7213fc4f:docs/requirements/kalyx.md:77`），没有写几何应用 kyklo 也用同一个三值字段。kyklo 请在旁边注明：问的是构造里一个从动点在驱动参数的一段闭区间上连不连续，三种说法的意思不变。那一条的期限是 kalyx 0.5 实例化之前，最晚 0.6 之前，比分界 ADR 早 | 下一个改那一页的任务加一句，写明只是多一个读者，不请 kalyx 在那时做几何的计算；加完告知 kalyx 与 kyklo。`kamp/0.1/C02/T01` 开工时纳入。kalyx 0.5 先要实例化的，单独先加。已纳入 `kamp/0.1/C02/T01` 批 1，见[开工记录](../history/kamp/2026-12-24-c02-t01-start.md)。已办：给 kalyx 的页第 1 节加了这一段，已告知 kalyx 与 kyklo，见[批 1](../history/kamp/2026-12-24-c02-t01-batch1.md) | `kamp/0.1/C02/T01` |
| WD-09 | 2026-12-23 | ABSORBED | `kamp/0.1/C00/T00` 批 1 | （中）kamp 请 krepi 准许计算进程在两个作业之间留着编译好的表达式，需求页却没有写除此之外还留什么、怎样保证上一个作业的数据不漏到下一个；内存只给了整个进程 64 MiB 的起步估计，没有写两个作业之间留下的部分最多占多少（`kamp@7213fc4f:docs/requirements/krepi.md:164–199`）。krepi 的答复写明，这一条能不能照 kamp 的意思定，就看这三样；它要在 krepi 0.2 实例化之前看到 | 与 WD-07 改同一目录的页，一起改；写完把新的固定提交发给 krepi。krepi 0.2 先要实例化的，单独先写。krepi 的答复全文 `artifacts/krepi/kamp-requests/reply.md`，SHA-256 `91d161236d5bedc41f0f172e167f846cc7f4b486fd007e8391a07dcde316e8e4`。已纳入 `kamp/0.1/C01/T01` 批 1，见[开工记录](../history/kamp/2026-12-23-c01-t01-start.md)；已改好（[批 1 记录](../history/kamp/2026-12-23-c01-t01-batch1.md)） | `kamp/0.1/C01/T01` |
| WD-12 | 2026-12-23 | RESOLVED | `kamp/0.1/C00/T00` 送签 | （中）给 kalyx 的连续性需求里“区间变小，包络不变宽”一条，kalyx 会签时答签不了：它现有的程序就有反例（`kamp@7213fc4f:docs/requirements/kalyx.md:110–115`、`kamp@7213fc4f:docs/requirements/kalyx.md:148`）。它给的替换是：在一个区间上已证明连续，在它的每个子区间上也已证明连续，可以直接用；两次请求之间不承诺包络一定不变宽 | 与 WD-08 同一页，一起改；先核对替换的说法够不够粗细两级用（目标全集的 D10），改完给 kalyx 新的固定提交。答复全文 `artifacts/kamp/0.1-c00-t00/replies/kalyx-reply.md`，SHA-256 `53e84b5a3ccca373ab47ea34c840485e9c8584ef6a05a5ef2700d658d13d26e1`。已纳入 `kamp/0.1/C02/T01` 批 1，见[开工记录](../history/kamp/2026-12-24-c02-t01-start.md)。已办：换成 kalyx 给的说法，粗细两级够用，已告知 kalyx，见[批 1](../history/kamp/2026-12-24-c02-t01-batch1.md) | `kamp/0.1/C02/T01` |
| WD-13 | 2026-12-23 | RESOLVED | `kamp/0.1/E00/T00` 批 1 | （中）检查自己的测试会写到真仓库。Git 在 hook 与 `git rebase -x` 里导出 `GIT_DIR`，`xtask/src/commits.rs` 的测试起 Git 时没有去掉它，于是测试里的 `update-ref` 改的是真仓库的当前分支与 `origin/main`，后者由所有 worktree 共用。kamp 在克隆里实测过，已在 kamp#5 改好。另外四个仓库的同一个测试写法相同，应当有同样的问题（由代码推断，没有在那里跑）：`kosmo@97328ea4:xtask/src/commits.rs:530`、`kalyx@53d0299b:xtask/src/commits.rs:542`、`kyto@420a42b1:xtask/src/commits.rs:389`、`krino@85475c1f:xtask/src/commits.rs:425`。krepi 没有这个测试，另有四处同类写法，其中 `krepi@d124adbe:xtask/src/suite/tests.rs:403` 还会提交与切分支（批 2 时查到，同样由代码推断） | 五个仓库由各自的项目会话改，kamp 不改；kamp 把现象与 `kamp@a017db3:xtask/src/repo.rs` 的改法告知五家，都回执以后处置。已办：kyto（MD-48）、kalyx（CD-195）、krino、kosmo（UD-175）、krepi 都核实属实，各自登记，由各家自己改 | `kamp/0.1/E00/T00` |
| WD-14 | 2026-12-23 | RESOLVED | `kamp/0.1/E00/T00` 批 1 | （中）研究稿 Z01 的验证方法写“`kamp-spec`、`kamp-data` 在没有 submodule 的检出里也能编译与测试”（`koine@030c82a3:docs/research/kamp-target/z-engineering.md:230`），实测做不到：同一工作区里只要有一个成员以路径依赖 kosmo，Cargo 就要先读到它的清单，读不到时整个工作区都打不开 | 不做。没有判据要求它；要做就得把这两个 crate 移出 `plot/`，会改布局。没有取 submodule 时，检查先报要跑哪条命令（批 2 的 `deps` 步） | `kamp/0.1/E00/T00` |
| WD-17 | 2026-12-23 | ABSORBED | kalyx 的 OD-C111 | （中）负责人在 kalyx 的会话里答定：kalyx 0.7 开工之前，采样用例集几类全要，都由 kamp 出（kalyx 的 OD-C111 A3，回答文件 `artifacts/kalyx/0.3-line/owner-answers-kalyx-20261223T2204Z.json`，SHA-256 `6ac8db899239047838c42dda0566502e1732f4e8ebeb5298251c29321c956ffc`）。kamp 的计划只写了二维的 40 条；图形分析、曲面、方向场与相图三类在首批清单里有 38 条，期望原定 0.3、0.4 才算 | 提一次计划变更，报负责人批准：`kamp/0.1/E00/T02` D5 的提案改为全部几类，期望提前到 0.2 算完（目标全集的 Z10、kalyx-6、KX-27 三处）。分界稿的 KX-27 由 `kamp/0.1/C00/T01` 写成已答。已纳入 `kamp/0.1/E00/T02`，见[计划变更](../history/kamp/2026-12-23-sampling-cases-plan-change.md) | `kamp/0.1/E00/T02` |
