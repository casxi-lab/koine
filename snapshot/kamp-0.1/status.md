# kamp 0.1 阶段：当前状态（由台账生成，非权威）

- 由台账生成，非权威：由台账代理从台账的事件渲染，与状态页同格式（koine/0.3/A05/T02）；项目切换之前与回退之后以 git 上的状态页为准，链接指向 koine 的 main。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kamp/0.1/C00 | COMPLETE | PASS | 分界 ADR；2 个任务；T00、T01 COMPLETE |
| kamp/0.1/C01 | COMPLETE | PASS | 文档格式与绘图数据；2 个任务；T00、T01 COMPLETE |
| kamp/0.1/C02 | COMPLETE | PASS | 首批请求；3 个任务；T00、T01、T02 COMPLETE |
| kamp/0.1/E00 | COMPLETE | PASS | 仓库、文档与规则；3 个任务；T00、T01、T02 COMPLETE |
| kamp/0.1/E01 | PLANNED | NOT RUN | 收尾；1 个任务 |
| kamp/0.1/P00 | COMPLETE | PASS | 二维原型与首测；1 个任务；T00 COMPLETE |
| kamp/0.1/P01 | COMPLETE | QUALIFIED | 三维原型与首测；1 个任务；T00 COMPLETE |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kamp/0.1/C00/T00 | PLANNED | NOT RUN | D1–D5 已勾；1 批；`v0.1.0`；[开工](../../progress/history/kamp/2026-12-23-c00-t00-start.md)、[关闭](../../progress/history/kamp/2026-12-23-c00-t00-close.md)；[分界稿](../../docs/proposals/kamp-boundary.md) 三家已签，见 [T01 的关闭记录](../../progress/history/kamp/2026-12-24-c00-t01-close.md) |
| kamp/0.1/C00/T01 | PLANNED | NOT RUN | D1–D4 已勾；1 批；`v0.1.0`；纳入 [WD-05](#已处置)；[开工](../../progress/history/kamp/2026-12-24-c00-t01-start.md)、[关闭](../../progress/history/kamp/2026-12-24-c00-t01-close.md)；[处置表](../../progress/data/kamp-0.1/c00-t01-dispositions.tsv) |
| kamp/0.1/C01/T00 | PLANNED | NOT RUN | D1–D6 已勾；2 批；`v0.1.0`；[开工](../../progress/history/kamp/2026-12-23-c01-t00-start.md)、[批 1](../../progress/history/kamp/2026-12-23-c01-t00-batch1.md)、[关闭](../../progress/history/kamp/2026-12-23-c01-t00-close.md) |
| kamp/0.1/C01/T01 | PLANNED | NOT RUN | D1–D6 已勾；3 批；`v0.1.0`；纳入 [WD-07、WD-09、WD-18](#已处置)；[开工](../../progress/history/kamp/2026-12-23-c01-t01-start.md)、[批 1](../../progress/history/kamp/2026-12-23-c01-t01-batch1.md)、[批 2](../../progress/history/kamp/2026-12-24-c01-t01-batch2.md)、[关闭](../../progress/history/kamp/2026-12-24-c01-t01-close.md) |
| kamp/0.1/C02/T00 | IN PROGRESS | NOT RUN | D1–D5 已勾；1 批；`v0.1.0`；[开工](../../progress/history/kamp/2026-12-23-c02-t00-start.md)、[关闭](../../progress/history/kamp/2026-12-23-c02-t00-close.md) |
| kamp/0.1/C02/T01 | PLANNED | NOT RUN | D1–D6 已勾；2 批；`v0.1.0`；[开工](../../progress/history/kamp/2026-12-24-c02-t01-start.md)、[批 1](../../progress/history/kamp/2026-12-24-c02-t01-batch1.md)、[关闭](../../progress/history/kamp/2026-12-24-c02-t01-close.md) |
| kamp/0.1/C02/T02 | PLANNED | NOT RUN | D1–D6 已勾；2 批；`v0.1.0`；纳入 [WD-21、WD-22、WD-23、WD-25、WD-26、WD-39](#已处置)；[开工](../../progress/history/kamp/2026-12-24-c02-t02-start.md)、[批 1](../../progress/history/kamp/2026-12-24-c02-t02-batch1.md)、[关闭](../../progress/history/kamp/2026-12-24-c02-t02-close.md)；[计划变更](../../progress/history/kamp/2026-12-24-request-pages-plan-change.md) |
| kamp/0.1/E00/T00 | PLANNED | NOT RUN | D1–D6 已勾；3 批；`v0.1.0`；[开工](../../progress/history/kamp/2026-12-23-e00-t00-start.md)、[批 1](../../progress/history/kamp/2026-12-23-e00-t00-batch1.md)、[批 2](../../progress/history/kamp/2026-12-23-e00-t00-batch2.md)、[关闭](../../progress/history/kamp/2026-12-23-e00-t00-close.md) |
| kamp/0.1/E00/T01 | PLANNED | NOT RUN | D1–D5 已勾；2 批；`v0.1.0`；[开工](../../progress/history/kamp/2026-12-24-e00-t01-start.md)、[批 1](../../progress/history/kamp/2026-12-24-e00-t01-batch1.md)、[关闭](../../progress/history/kamp/2026-12-24-e00-t01-close.md)；[计划变更](../../progress/history/kamp/2026-12-23-sampling-cases-plan-change.md) |
| kamp/0.1/E00/T02 | PLANNED | NOT RUN | D1–D6 已勾；3 批；`v0.1.0`；[开工](../../progress/history/kamp/2026-12-24-e00-t02-start.md)、[批 1](../../progress/history/kamp/2026-12-24-e00-t02-batch1.md)、[批 2](../../progress/history/kamp/2026-12-24-e00-t02-batch2.md)、[关闭](../../progress/history/kamp/2026-12-24-e00-t02-close.md)；[计划变更](../../progress/history/kamp/2026-12-23-sampling-cases-plan-change.md) |
| kamp/0.1/E01/T00 | PLANNED | NOT RUN | 未开工；`v0.1.0`；承接 [WD-02](#发现登记)；[计划变更](../../progress/history/kamp/2026-12-23-sampling-cases-plan-change.md)、[计划变更二](../../progress/history/kamp/2026-12-24-request-pages-plan-change.md) |
| kamp/0.1/P00/T00 | PLANNED | NOT RUN | D1–D6 已勾；3 批；`v0.1.0`；纳入 [WD-11](#已处置)；未在 Pi 5 上测，见 [OD-W05](#待负责人决定)；[开工](../../progress/history/kamp/2026-12-24-p00-t00-start.md)、[批 1](../../progress/history/kamp/2026-12-24-p00-t00-batch1.md)、[批 2](../../progress/history/kamp/2026-12-24-p00-t00-batch2.md)、[关闭](../../progress/history/kamp/2026-12-24-p00-t00-close.md) |
| kamp/0.1/P01/T00 | PLANNED | NOT RUN | D1–D6 已勾；4 批；`v0.1.0`；自查 1 行没有过；未在 Pi 5 上测，见 [OD-W05](#待负责人决定)；[开工](../../progress/history/kamp/2026-12-24-p01-t00-start.md)、[批 3](../../progress/history/kamp/2026-12-24-p01-t00-batch3.md)、[关闭](../../progress/history/kamp/2026-12-25-p01-t00-close.md)；[计划变更](../../progress/history/kamp/2026-12-24-pause-check-plan-change.md) |

## 活动位数

活动位数 N 由负责人决定（ADR-0079 决策 1–5；[任务行与执行](../../plans/kamp.md#任务行与执行)）；改 N 时在本表加一行，不删旧行。

| 活动位数 | 决定 | 日期 |
| --- | --- | --- |
| 3 | OD-W04 | 2026-12-23 |

## 待负责人决定

下列事项需要负责人决定；涉及的任务在决定前停在对应判据（TS-07 第 8 项），agent 不调查替代方案；行内写明不停的，照该行做（OD-W05 不停）。每项附推荐默认值与受影响的判据（[精简规则](../../plans/kamp.md#精简规则)）；决定记入 ADR 或计划变更后，从本表删去该行，在下面的“已决定”子表加一行（[文档元数据](../../docs/governance/metadata.md#计划与状态页的表)）。编号从 OD-W01 起（P-5），跨版本接续。0.2 起的版本要问的题留在目标全集的 [未决事项](../../plans/kamp-target-scope.md#未决事项)，到各自的最晚时点之前由项目会话登号再问。

| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |
| --- | --- | --- | --- |
| OD-W05 | 0.1 的首测用哪块 Pi 5、什么时候用（目标全集的 Q-C8 后一半）。0.1 开工时问过，负责人答等原型写好再定（2026-12-23）。原型写好后再问，负责人选了 krepi 实验台那块，没有取推荐的“以后再约，先不测”（2026-12-25，回答号 `kamp-20261225T1017Z` 第 3 题）。那次的题面有两处不对：把还没有下单的第二块板说成手上有；没有写明 krepi 那块平时断电、没有装 Linux，要插系统卡、停掉给它供镜像的服务才能测。更正后重问，负责人答“先关任务，以后再测”（回答号 `kamp-20261225T1046Z`）。还没有定的是什么时候测 | `kamp/0.1/P00/T00` D6、`kamp/0.1/P01/T00` D6 中 Pi 5 的读数；不影响其余判据，也不进阶段门 | 推荐用 krepi 实验台那块，等负责人在板子旁边的时候测，连复原约 2 个半小时，避开它的夜间回归；命令全文与程序的 SHA-256 先交负责人确认，确认之后才上板。测成之前写“未在 Pi 5 上测”，两个任务照样关闭 |

### 已决定

| 编号 | 决定日期 | 结论 | 记入 |
| --- | --- | --- | --- |
| OD-W01 | 2026-12-23 | 批准后就立项，只做 0.1（Q-N1）；目录没有点名、课堂上又常用的图形功能在 1.0 之前做，点名的一行数成 14 样（Q-N2）；分界 ADR 由 kamp 起草，kyklo 的一份暂由负责人代看（Q-N3 甲）；拆成两份时，前一份先合入就算满足 kalyx 0.7 的前提（Q-N3 乙） | [ADR-0116](../../docs/decisions/0116-kamp-project.md) 决策 1、4、6、14 |
| OD-W02 | 2026-12-23 | 沿曲线读数、图例、图上拖点归 kamp，方向键默认沿曲线走（Q-N4）；准许每版收尾在 x86_64 上手动跑一次检查（Q-N6）；使用者按停止，已经画出的留下并写明没有算完（Q-N7）；标准窗等比，每单位 80 像素（Q-N8） | [ADR-0116](../../docs/decisions/0116-kamp-project.md) 决策 9、12、17 |
| OD-W03 | 2026-12-23 | 批准立项，起草并开立项 PR，合并之前再请负责人批准（P-1）；首批请求直接发，发完把正文给负责人（P-2）；15 条默认照用，kamp 也为触摸留位（P-3）；研究会话接着做项目会话（P-4） | [ADR-0116](../../docs/decisions/0116-kamp-project.md) 决策 1、3、5、6、15、18、19 |
| OD-W04 | 2026-12-23 | 发现编号 WD、决定编号 OD-W（P-5）；主线 C、P、E（P-6）；活动位数 3（P-7）；合并照 krino，审查分三级（P-8） | [ADR-0116](../../docs/decisions/0116-kamp-project.md) 决策 2、3、21、22 |
| OD-W06 | 2026-12-23 | 分界稿的两个 koine PR（`kamp/0.1/C00/T00`、`kamp/0.1/C00/T01`）审过就由 kamp 自己合；正式的分界 ADR 仍要负责人批准 | 回答文件 `artifacts/kamp/owner-answers/owner-answers-kamp-20261223T1245Z.json`（SHA-256 `270c852d83cfbd1ad575dcda29fd7ec245aef4a1d55a6a433428af942f174728`）；[交付计划](../../plans/kamp.md#任务行与执行) 的“合并”、[0.1 阶段计划](../../plans/kamp-0.1.md#预算与止损) 的“负责人审批” |
| OD-W07 | 2026-12-23 | 0.1 各批的代理数与档位一次定好：不设人数上限，写作由会话自己做，写作与复核都用强档；人数由会话定，每个工作流少于 10 个代理 | 回答文件 `artifacts/kamp/owner-answers/owner-answers-kamp-20261223T1301Z.json`（SHA-256 `f3e61c0362c5e13a2217db2ea936ec023537a39664e683bdcbb766911e0b455a`）；[交付计划](../../plans/kamp.md#任务行与执行) 的“活动位与会话” |
| OD-W08 | 2026-12-23 | kamp 在 koine 0.3 期间照旧手写状态页，koine 0.4 实例化时再排接入（koine 的 OD-D674）；以后新立项的项目从立项起就用台账（OD-D676）。负责人先在 kamp 会话中说“立项时就采用台账格式，避免之后需要切换”，随后在 koine 会话中这样答定；前一份回答文件里会话的读法“现在就接入”作废 | 回答文件 `artifacts/kamp/owner-answers/owner-answers-kamp-20261223T1506Z.json`（SHA-256 `c51113bf59c42e070a0d2d97aa85d424735edf88a7c7900177278fb1af83b21c`）、`artifacts/doc-governance-2026-11-17/koine-03/owner-answers-koine-20261223T1512Z.json`（SHA-256 `5aecf1e8fd9f65cb7e334feb8b7b5af5e387c721c332aa8c08f537c2a6666eb0`）；[koine 的计划变更](../../progress/history/koine/2026-12-23-gate-kamp-plan-change.md)；[交付计划](../../plans/kamp.md#跨项目关系) 的“koine”一条不用改 |
| OD-W09 | 2026-12-23 | kamp#4 审满 3 轮仍有 1 条必改：准再派 1 人只看这次的改动，没有必改的就合并，有就再停下。只管这一次，不改评审分级 | 回答文件 `artifacts/kamp/owner-answers/owner-answers-kamp-20261223T1552Z.json`（SHA-256 `ec9060256b0ed15298a7b8efa7addc1318611d6c93938d07fbd8f760c04c537b`）；[批 1 记录](../../progress/history/kamp/2026-12-23-c01-t00-batch1.md) |
| OD-W10 | 2026-12-23 | kamp#6 审满 3 轮，没有必改，剩 1 条应改（贡献说明一句话）：准改完再派 1 人只看这次的改动，没有必改和应改的就合并，有就再停下。只管这一次，不改评审分级 | 回答文件 `artifacts/kamp/owner-answers/owner-answers-kamp-20261223T2202Z.json`（SHA-256 `9ea0ef531402b4998ee248134bfe72a05697e6e01401e9729108cef9308e4f6b`）；[批 2 记录](../../progress/history/kamp/2026-12-23-e00-t00-batch2.md) |
| OD-W11 | 2026-12-23 | kyklo 请 kalyx 多做的四件都收，做在哪一版由 kalyx 实例化时定：几何步骤的格式由 kalyx 写定并公开读写；一次算出整张图，精确与近似都要；移动途中的三种特殊情形都报，折线路径也由 kalyx 一次收下（没有取推荐项）；动点的轨迹给连续的证据 | 回答文件 `artifacts/kamp/owner-answers/owner-answers-kamp-20261224T0007Z.json`（SHA-256 `f5287eed8665b5c4540567947eb4a8dbbd6313b1921c31dfa093d3664739b83f`）；登在 [计划变更](../../progress/history/kamp/2026-12-23-sampling-cases-plan-change.md)；写进 [分界稿](../../docs/proposals/kamp-boundary.md) 由 `kamp/0.1/C00/T01` 做，kalyx 的目标全集由 kalyx 改 |
| OD-W12 | 2026-12-23 | 代 kyklo 签分界的决定：照它的意见改好、由它的研究会话逐条核过就算签；改走样或碰到要负责人定的再问；正式的分界 ADR 合并之前仍要负责人批准 | 回答文件 `artifacts/kamp/owner-answers/owner-answers-kamp-20261224T0016Z.json`（SHA-256 `2899241993263c23f6f67228687b2215583977793ade17c5d00a0e2aadf881ca`） 第 1 题；登在 [计划变更](../../progress/history/kamp/2026-12-23-sampling-cases-plan-change.md)；由 `kamp/0.1/C00/T01` 照做 |
| OD-W13 | 2026-12-23 | 采样用例集的计划变更：提案含全部 78 条，期望最晚在 kamp 0.2 算完；这个计划变更的 PR 审过、检查通过就合并，不再问 | [计划变更](../../progress/history/kamp/2026-12-23-sampling-cases-plan-change.md)；回答文件 `artifacts/kamp/owner-answers/owner-answers-kamp-20261224T0016Z.json`（SHA-256 `2899241993263c23f6f67228687b2215583977793ade17c5d00a0e2aadf881ca`） 第 2 题 |
| OD-W14 | 2026-12-23 | 旧图可以先显示，标明是旧的，不参与读数（Q-C1）：换窗时按新窗口先画旧数据，新数据到一列换一列，超过 4 倍或盖不住四分之一就不显示；参数、式子或设置变了时留着上一幅，写明是哪个值算的，新的一幅齐了整幅换上。kamp、kyklo、kosmo 照用 | [目标全集](../../plans/kamp-target-scope.md#负责人已定的)；[计划变更](../../progress/history/kamp/2026-12-23-sampling-cases-plan-change.md)；回答文件 `artifacts/kamp/owner-answers/owner-answers-kamp-20261224T0016Z.json`（SHA-256 `2899241993263c23f6f67228687b2215583977793ade17c5d00a0e2aadf881ca`） 第 3、4 题 |
| OD-W15 | 2026-12-23 | 以后分派任务照其他项目现在的方式：每个任务新开一个 Remote Control 会话来接，开在负责人指定的账号。项目会话换成“Kamp 0.1”，留在它现在的账号；取代 OD-W03 中由研究会话接着做项目会话的一项（P-4） | 回答文件 `artifacts/kamp/owner-answers/owner-answers-kamp-20261224T0613Z.json`（分派方式；SHA-256 `9cbef88a9433a62eec5ad29df9ed4e4e121bfeb083f96f0ccd3761a641981268`）、`artifacts/kamp/owner-answers/owner-answers-kamp-20261224T0612Z.json`（换项目会话；SHA-256 `94381411698526d6f6fe535992022cbf2c70a5bf27e4d28bc30a781543b141b5`）、`artifacts/kamp/owner-answers/owner-answers-kamp-20261224T0620Z.json`（第 1 题账号，第 2 题项目会话留在原处；SHA-256 `5b0f19fbbb25e23b7bf67613c22478ed671a94be048c0be2d0bbe00cb4debc7a`）；[交付计划](../../plans/kamp.md#任务行与执行) 的“活动位与会话” |
| OD-W16 | 2026-12-24 | kamp 暴露复核里两类命中都接受：旧提交与 kamp#11 差异页里的 kyklo 仓库路径不改历史；GitHub 为 PR 自动生成的提交上的个人邮箱，连同以后再产生的，都接受。这不是批准转公开 | [关闭记录](../../progress/history/kamp/2026-12-24-e00-t01-close.md)；回答文件 `artifacts/kamp/owner-answers/owner-answers-kamp-20261224T1117Z.json`（SHA-256 `01942f21bcd12fd04216693e8889810ab748a033e162fc271547b228e734d9aa`） |
| OD-W17 | 2026-12-24 | 为照 kosmo 与 kalyx 的答复改需求页加一个小任务：至多 2 个 PR，排在改分界稿之后、收尾之前；0.1 变成 13 个任务、29 个 PR、止损线 43；改计划的 PR 审过、检查通过就合并，不再问 | [计划变更](../../progress/history/kamp/2026-12-24-request-pages-plan-change.md)；回答文件 `artifacts/kamp/owner-answers/owner-answers-kamp-20261224T1352Z.json`（SHA-256 `bd8e9da02106ccb6d786e86d71fa12be85ac245e1c503db265352377282d543e`）第 2 题 |
| OD-W18 | 2026-12-24 | 登记进别的项目页面的 PR，任务行把它列为交付物的才计入预算；koine#1827 不计入 `kamp/0.1/C01/T01` | [交付计划](../../plans/kamp.md#任务行与执行) 的“PR 的计法”；[计划变更](../../progress/history/kamp/2026-12-24-request-pages-plan-change.md)；回答文件 `artifacts/kamp/owner-answers/owner-answers-kamp-20261224T1401Z.json`（SHA-256 `2ba2cd5ad6cf4e52e3ca44afa48e1cf17fc0a74d189bbbec2ffee391483d529c`） |
| OD-W19 | 2026-12-24 | 加的小任务也改绘图数据的格式页，连同另外三份文档里相关的话与 kalyx 对这一页的答复；至多 2 个 PR 不变 | [计划变更](../../progress/history/kamp/2026-12-24-request-pages-plan-change.md)；回答文件 `artifacts/kamp/owner-answers/owner-answers-kamp-20261224T1446Z.json`（SHA-256 `9f63d8664e473f247d2132dce8a0b805a373a1598c90c748e8fcb8ab674ead33`） |
| OD-W20 | 2026-12-24 | 负责人在 kamp 的项目会话里说：“24 小时内自行推进决定和合并，无需问我批准”。会话的理解：自 2026-12-24T14:48:33Z 起 24 小时，kamp 0.1 的决定与合并由项目会话自行定、自行合，审查与检查照旧；仓库转公开、打标签、删除、实机与权限不在内；到期向负责人汇总 | 登在 [计划变更](../../progress/history/kamp/2026-12-24-request-pages-plan-change.md)；回答文件 `artifacts/kamp/owner-answers/owner-answers-kamp-20261224T1448Z.json`（SHA-256 `911ecb0e32724d23bee717353aa12b8ea5131fc7135b86ffc4cf50571f90ce02`） |
| OD-W21 | 2026-12-24 | WD-41 说的旧分支删掉（GitHub 上与本机的），其余不再处理 | [WD-41](#已处置)；回答文件 `artifacts/kamp/owner-answers/owner-answers-kamp-20261224T2310Z.json`（SHA-256 `15ae018302083c4b1c3afa401d49fd288d9eb08a38b3141d434e3bec885f2b9d`） |
| OD-W22 | 2026-12-25 | `kamp/0.1/P01/T00` 的正式计时，自查“多停 10 毫秒”36 行里有 1 行没有过，多出 11.536 毫秒，最多许 11：记录照实写“没有过”，D5 照勾，不重量，不再改判法 | [计划变更](../../progress/history/kamp/2026-12-25-surface-requirements-plan-change.md)；回答文件 `artifacts/kamp/owner-answers/owner-answers-kamp-20261225T1017Z.json`（SHA-256 `aea4d96549eeb589ec3b45d6fe614e1753e94c7c29c2ff98831dde31eab12587`）第 1 题 |
| OD-W23 | 2026-12-25 | 三维的性能要求照提案的三条，现在就登记为正式要求（Q-C8 的前一半；没有取推荐的“登记为暂定”） | [S12](../../docs/research/kamp-target/s-surfaces-3d.md#s12-三维性能要求与-pi-5-测量)；[目标全集](../../plans/kamp-target-scope.md#负责人已定的)；[计划变更](../../progress/history/kamp/2026-12-25-surface-requirements-plan-change.md)；回答文件 `artifacts/kamp/owner-answers/owner-answers-kamp-20261225T1017Z.json`（SHA-256 `aea4d96549eeb589ec3b45d6fe614e1753e94c7c29c2ff98831dde31eab12587`）第 2 题 |

## 发现登记

执行中发现、不在当前任务冻结清单内的问题登记在此（TS-08），当前任务不处理；归属任务开工时把相关条目纳入开工记录或拒绝。状态、来源与“已处置”子表按 [文档元数据](../../docs/governance/metadata.md#计划与状态页的表) 写：处置过的行移到该子表，不删。编号从 WD-01 起（P-5），跨版本接续；WD-01–WD-05 是立项时发现的。

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |

### 已处置

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
