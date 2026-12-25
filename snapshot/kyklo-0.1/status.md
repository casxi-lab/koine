# kyklo 0.1 阶段：当前状态（由台账生成，非权威）

- 由台账生成，非权威：由台账代理从台账的事件渲染，与状态页同格式（koine/0.3/A05/T02）；项目切换之前与回退之后以 git 上的状态页为准，链接指向 koine 的 main。
- 里程碑与任务由台账推出：里程碑表照 T08 由任务的状态推出，任务表由宣称与事件推出，说明一格写判据勾选、批次与批内阶段和最新合并的记录（koine/0.3/A05/T06）。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| kyklo/0.1/B00 | PLANNED | NOT RUN | 仓库与规则；2 个任务 |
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
| kyklo/0.1/B00/T00 | PLANNED | NOT RUN | 未开工 |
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

## 待负责人决定

| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |
| --- | --- | --- | --- |
| OD-Y06 | 批准把 kyklo 的立项 PR（koine#1679，[ADR-0126](/docs/decisions/0126-kyklo-project.md)）合并进 koine 的 main 吗；台账代理刚重装，等不等它的自检（koine 的 R5b） | — | 批准，等自检通过再合并；批准，现在就合并；先不合并 |

### 已决定

| 编号 | 决定日期 | 结论 | 记入 |
| --- | --- | --- | --- |
| OD-Y01 | 2026-12-25 | 写完请求文字就立项；没有真实几何的版本可以打标签，写明没有几何能力；1.0 加外部文件与触摸，文件格式是 GeoGebra 读写再加 i2g；可以组合 kalyx 的步骤，近似坐标也向它要；几何值归 kalyx，构造记录归 kyklo，页面数据归 kyklo、kosmo 会签；拖动途中少量保存，整次算一步撤销；交点固定编号，并检查整段移动；圆锥现在提请求，排在 0.5；触摸只求留位；四份请求过目后全发。Q3 与它的两次追问、请求发不发没有照推荐项；Q9 当次跳过，后来在 OD-Y02 答 | [ADR-0126](../../docs/decisions/0126-kyklo-project.md) |
| OD-Y02 | 2026-12-25 | 批准，起草并开立项 PR，合并前再请他批准；同方向再按一次就继续；交点走回来不停，在状态区列出；不做的单子照定；触摸在 1.0 里是浮动内容；几何值由谁定义在立项 ADR 里写定；仓库在 0.6 首次进设备镜像之前转公开 | [ADR-0126](../../docs/decisions/0126-kyklo-project.md) |
| OD-Y03 | 2026-12-25 | 主线 C、M、P、B；0.1 照现在的切法，即必做 18 个任务、56 个 PR，触摸另有 1 个任务、5 个 PR，不挡过门，必做的超过 84 个 PR 就停下请他定；同时 3 个任务。前缀当时答 GD 与 OD-G，与别的编号相撞，由 OD-Y04 改定 | [ADR-0126](../../docs/decisions/0126-kyklo-project.md) |
| OD-Y04 | 2026-12-25 | 前缀 YD 与 OD-Y；合并与评审照 krino 与 kamp；由研究会话接着作项目会话；每版收尾准在 x86_64 的托管机上手动跑一次，结果只作记录 | [ADR-0126](../../docs/decisions/0126-kyklo-project.md) |
| OD-Y05 | 2026-12-25 | 意见现在发；以后的意见与补充由另一个代理核过就发、事后告诉他，范围、版本、归属这类要他决定的仍先问；`kyklo/0.1/C00/T00` 的 koine PR 由 kyklo 的会话合并。第一题的题面把 8 项同意、18 项请改误写成 9 与 17 | [ADR-0126](../../docs/decisions/0126-kyklo-project.md) |

## 发现登记

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |

### 已处置

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
