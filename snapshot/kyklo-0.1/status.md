# kyklo 0.1 阶段：当前状态（由台账生成，非权威）

- 由台账生成，非权威：由台账代理从台账的事件渲染，与状态页同格式（koine/0.3/A05/T02）；项目切换之前与回退之后以 git 上的状态页为准，链接指向 koine 的 main。
- 里程碑与任务由台账推出：里程碑表照 T08 由任务的状态推出，任务表由宣称与事件推出，说明一格写判据勾选、批次与批内阶段和最新合并的记录（koine/0.3/A05/T06）。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kyklo/0.1/B00 | IN PROGRESS | NOT RUN | 仓库与规则；2 个任务；T00 IN PROGRESS |
| kyklo/0.1/B01 | PLANNED | NOT RUN | 语料与证据；1 个任务 |
| kyklo/0.1/C00 | PLANNED | NOT RUN | 给别的项目的文字；4 个任务 |
| kyklo/0.1/C01 | PLANNED | NOT RUN | 记录格式；1 个任务 |
| kyklo/0.1/M00 | PLANNED | NOT RUN | 构造模型；4 个任务 |
| kyklo/0.1/M01 | PLANNED | NOT RUN | 几何端口；3 个任务 |
| kyklo/0.1/P00 | PLANNED | NOT RUN | 命令与行模式；3 个任务 |
| kyklo/0.1/P01 | PLANNED | NOT RUN | 触摸里不等别人的部分（浮动）；1 个任务 |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kyklo/0.1/B00/T00 | IN PROGRESS | NOT RUN | 批 1（verifying）；[2026-12-31-b00-t00-start](../../progress/history/kyklo/2026-12-31-b00-t00-start.md) |
| kyklo/0.1/B00/T01 | PLANNED | NOT RUN | 未开工 |
| kyklo/0.1/B01/T00 | PLANNED | NOT RUN | 未开工 |
| kyklo/0.1/C00/T00 | PLANNED | NOT RUN | 未开工 |
| kyklo/0.1/C00/T01 | PLANNED | NOT RUN | 未开工 |
| kyklo/0.1/C00/T02 | PLANNED | NOT RUN | 未开工 |
| kyklo/0.1/C00/T03 | PLANNED | NOT RUN | 未开工 |
| kyklo/0.1/C01/T00 | PLANNED | NOT RUN | 未开工 |
| kyklo/0.1/M00/T00 | PLANNED | NOT RUN | 未开工 |
| kyklo/0.1/M00/T01 | PLANNED | NOT RUN | 未开工 |
| kyklo/0.1/M00/T02 | PLANNED | NOT RUN | 未开工 |
| kyklo/0.1/M00/T03 | PLANNED | NOT RUN | 未开工 |
| kyklo/0.1/M01/T00 | PLANNED | NOT RUN | 未开工 |
| kyklo/0.1/M01/T01 | PLANNED | NOT RUN | 未开工 |
| kyklo/0.1/M01/T02 | PLANNED | NOT RUN | 未开工 |
| kyklo/0.1/P00/T00 | PLANNED | NOT RUN | 未开工 |
| kyklo/0.1/P00/T01 | PLANNED | NOT RUN | 未开工 |
| kyklo/0.1/P00/T02 | PLANNED | NOT RUN | 未开工 |
| kyklo/0.1/P01/T00 | PLANNED | NOT RUN | 未开工 |

## 活动位数

| 活动位数 | 决定 | 日期 |
| --- | --- | --- |
| 3 | OD-Y03 | 2026-12-23 |

## 待负责人决定

| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |
| --- | --- | --- | --- |

### 已决定

| 编号 | 决定日期 | 结论 | 记入 |
| --- | --- | --- | --- |
| OD-Y01 | 2026-12-25 | 写完请求文字就立项；没有真实几何的版本可以打标签，写明没有几何能力；1.0 加外部文件与触摸，文件格式是 GeoGebra 读写再加 i2g；可以组合 kalyx 的步骤，近似坐标也向它要；几何值归 kalyx，构造记录归 kyklo，页面数据归 kyklo、kosmo 会签；拖动途中少量保存，整次算一步撤销；交点固定编号，并检查整段移动；圆锥现在提请求，排在 0.5；触摸只求留位；四份请求过目后全发。Q3 与它的两次追问、请求发不发没有照推荐项；Q9 当次跳过，后来在 OD-Y02 答 | [ADR-0126](../../docs/decisions/0126-kyklo-project.md) |
| OD-Y02 | 2026-12-25 | 批准，起草并开立项 PR，合并前再请他批准；同方向再按一次就继续；交点走回来不停，在状态区列出；不做的单子照定；触摸在 1.0 里是浮动内容；几何值由谁定义在立项 ADR 里写定；仓库在 0.6 首次进设备镜像之前转公开 | [ADR-0126](../../docs/decisions/0126-kyklo-project.md) |
| OD-Y03 | 2026-12-25 | 主线 C、M、P、B；0.1 照现在的切法，即必做 18 个任务、56 个 PR，触摸另有 1 个任务、5 个 PR，不挡过门，必做的超过 84 个 PR 就停下请他定；同时 3 个任务。前缀当时答 GD 与 OD-G，与别的编号相撞，由 OD-Y04 改定 | [ADR-0126](../../docs/decisions/0126-kyklo-project.md) |
| OD-Y04 | 2026-12-25 | 前缀 YD 与 OD-Y；合并与评审照 krino 与 kamp；由研究会话接着作项目会话；每版收尾准在 x86_64 的托管机上手动跑一次，结果只作记录 | [ADR-0126](../../docs/decisions/0126-kyklo-project.md) |
| OD-Y05 | 2026-12-25 | 意见现在发；以后的意见与补充由另一个代理核过就发、事后告诉他，范围、版本、归属这类要他决定的仍先问；`kyklo/0.1/C00/T00` 的 koine PR 由 kyklo 的会话合并。第一题的题面把 8 项同意、18 项请改误写成 9 与 17 | [ADR-0126](../../docs/decisions/0126-kyklo-project.md) |
| OD-Y06 | 2026-12-25 | 批准，等自检通过再合并。只开 0.1，不包括转公开、打标签与开 0.2；头一批任务先不开，等他说可以开新任务 | [2026-12-31-owner-decisions-plan-change](../../progress/history/kyklo/2026-12-31-owner-decisions-plan-change.md) |
| OD-Y07 | 2026-12-26 | 跟 kamp 一样改：每件登一条延后的发现，写明谁跟、等什么、最晚何时；到期没有自动提醒，由 kyklo 的项目会话盯着。改动随 kyklo 的下一次计划变更做 | [2026-12-31-owner-decisions-plan-change](../../progress/history/kyklo/2026-12-31-owner-decisions-plan-change.md) |
| OD-Y08 | 2026-12-26 | 任务会话自行决定（负责人自己写的，不是选项） | [2026-12-31-owner-decisions-plan-change](../../progress/history/kyklo/2026-12-31-owner-decisions-plan-change.md) |

## 发现登记

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
| YD-01 | 2026-12-25 | OPEN | [立项记录](../../progress/history/kyklo/2026-12-25-founding.md) | （中）krepi 的计划文字还照 kyklo 没有计划、没有立项写：`plans/krepi-target-scope.md` 的 791、816、817、828 行，例如 `koine@586311fc2:plans/krepi-target-scope.md:791`「kyklo 还没有立项」；`plans/krepi-target-v0.2.md` 的第 32 题写 `koine@586311fc2:plans/krepi-target-v0.2.md:116`「还没有写进 ADR」 | krepi 的项目会话改自己的页：立项写成 ADR-0126，第 32 题引它的决策 11；第 119 行讲转公开，时间已定（决策 22）。kyklo 的项目会话告知并跟到改完 | — |
| YD-04 | 2026-12-25 | OPEN | [立项记录](../../progress/history/kyklo/2026-12-25-founding.md) | （中）kosmo 与 kyklo 锁的 kalyx 不是同一版：kosmo `v0.2.0` 锁 kalyx 0.1.0，kyklo 0.1 锁 `v0.2.0`。0.2 取用 kosmo 以后，一个程序里不许有两个 kalyx | 0.2 实例化时照 kosmo 锁的一版走，写进取用 kosmo 的任务；`kyklo-model` 里取数的一个文件可能要改 | — |
| YD-05 | 2026-12-25 | OPEN | [立项记录](../../progress/history/kyklo/2026-12-25-founding.md) | （中）在 kosmo `v0.2.0` 的主机窗口里，上、下、上一页、下一页四个键没有键义；应用久不取事件时，松键会丢。两点 kosmo 都已登记（UD-156、UD-145），还没有随标签发布 | 0.2 实例化时看所锁的标签有没有这两处改动：没有的，自己补四个键义，松键丢失时照多来的一次 `FocusIn` 处理；真键盘与真窗口上的试验要另请负责人准许 | — |

### 已处置

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
| YD-02 | 2026-12-25 | RESOLVED | [立项记录](../../progress/history/kyklo/2026-12-25-founding.md) | （中）kosmo 的计划还照 kyklo 没有立项写：`plans/kosmo-target-scope.md` 的 960、977、1107 行，例如 `koine@9884a2e87:plans/kosmo-target-scope.md:1107`「kyklo 仍没有 Project」。ADR-0033 另写着 kamp、kyklo、krino 之一在首次发布之前立项时要复核发布次序。它的需求文档写几何对象由提供对象的应用定义，对几何值与 ADR-0126 决策 11 不同 | kosmo 的项目会话改自己的页；kyklo 用 submodule，不请它提前发布；IF-12 的补登推后到 `kyklo/0.1/C00/T02` D2。kyklo 的项目会话告知并跟到改完 | — |
| YD-03 | 2026-12-25 | RESOLVED | [立项记录](../../progress/history/kyklo/2026-12-25-founding.md) | （中）kamp 的计划写 kyklo 没有立项，会签由负责人代看：`koine@586311fc2:plans/kamp.md:150`「还没有立项，分界 ADR 中几何一侧暂由负责人代看」，同样的话还在 `plans/kamp-target-scope.md` 的 172、390、771 行与 `plans/kamp-0.1.md` 的“负责人审批”一条。ADR-0116 的两条复核条件随立项成立 | kamp 的项目会话改自己的页，并复核它的决策 19（触摸在 kyklo 是浮动内容）；分界稿 kyklo 一份 2026-12-24 已由负责人代签，以后的会签由 kyklo 的项目会话做。kyklo 的项目会话告知并跟到改完 | — |
