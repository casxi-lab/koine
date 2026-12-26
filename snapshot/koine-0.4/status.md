# koine 0.4 阶段：当前状态（由台账生成，非权威）

- 由台账生成，非权威：由台账代理从台账的事件渲染，与状态页同格式（koine/0.3/A05/T02）；项目切换之前与回退之后以 git 上的状态页为准，链接指向 koine 的 main。
- 里程碑与任务由台账推出：里程碑表照 T08 由任务的状态推出，任务表由宣称与事件推出，说明一格写判据勾选、批次与批内阶段和最新合并的记录（koine/0.3/A05/T06）。

## 里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| koine/0.4/A00 | IN PROGRESS | NOT RUN | 实时链路；4 个任务；T00–T02 COMPLETE；T03 IN PROGRESS |
| koine/0.4/A01 | IN PROGRESS | NOT RUN | 看板；3 个任务；T00、T01 COMPLETE；T02 IN PROGRESS |
| koine/0.4/A02 | PLANNED | NOT RUN | 签名与推进；4 个任务 |
| koine/0.4/A03 | IN PROGRESS | NOT RUN | 会话与用量；3 个任务；T00 COMPLETE |
| koine/0.4/A04 | PLANNED | NOT RUN | 权限批复；1 个任务 |
| koine/0.4/A05 | IN PROGRESS | NOT RUN | 预留与遗留；7 个任务；T01–T05 COMPLETE；T06 IN PROGRESS |
| koine/0.4/C00 | IN PROGRESS | NOT RUN | kamp 接入台账；1 个任务；T00 IN PROGRESS |
| koine/0.4/G00 | COMPLETE | PASS | 规则；2 个任务；T00、T01 COMPLETE |

## 任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| koine/0.4/A00/T00 | COMPLETE | PASS | D1–D6 勾选；批 4；[2026-12-24-a00-t00-close](../../progress/history/koine/2026-12-24-a00-t00-close.md) |
| koine/0.4/A00/T01 | COMPLETE | PASS | D1–D5 勾选；批 2；[2026-12-24-a00-t01-close](../../progress/history/koine/2026-12-24-a00-t01-close.md) |
| koine/0.4/A00/T02 | COMPLETE | PASS | D1–D6 勾选；批 5；[2026-12-26-a00-t02-close](../../progress/history/koine/2026-12-26-a00-t02-close.md) |
| koine/0.4/A00/T03 | IN PROGRESS | NOT RUN | 批 1（opened）；[2026-12-26-a00-t03-start](../../progress/history/koine/2026-12-26-a00-t03-start.md) |
| koine/0.4/A01/T00 | COMPLETE | PASS | D1–D6 勾选；批 2；[2026-12-24-a01-t00-close](../../progress/history/koine/2026-12-24-a01-t00-close.md) |
| koine/0.4/A01/T01 | COMPLETE | PASS | D1–D6 勾选；批 3；[2026-12-24-a01-t01-close](../../progress/history/koine/2026-12-24-a01-t01-close.md) |
| koine/0.4/A01/T02 | IN PROGRESS | NOT RUN | D1、D2 勾选；批 2（ready）；[2026-12-26-a01-t02-batch1](../../progress/history/koine/2026-12-26-a01-t02-batch1.md) |
| koine/0.4/A02/T00 | PLANNED | NOT RUN | 未开工 |
| koine/0.4/A02/T01 | PLANNED | NOT RUN | 未开工 |
| koine/0.4/A02/T02 | PLANNED | NOT RUN | 未开工 |
| koine/0.4/A02/T03 | PLANNED | NOT RUN | 未开工 |
| koine/0.4/A03/T00 | COMPLETE | PASS | D1–D6 勾选；批 3；[2026-12-24-a03-t00-close](../../progress/history/koine/2026-12-24-a03-t00-close.md) |
| koine/0.4/A03/T01 | PLANNED | NOT RUN | 未开工 |
| koine/0.4/A03/T02 | PLANNED | NOT RUN | 未开工 |
| koine/0.4/A04/T00 | PLANNED | NOT RUN | 未开工 |
| koine/0.4/A05/T00 | PLANNED | NOT RUN | 批 1（recording）；[2026-12-24-a05-t00-batch1](../../progress/history/koine/2026-12-24-a05-t00-batch1.md) |
| koine/0.4/A05/T01 | COMPLETE | PASS | D1–D6 勾选；批 3；[2026-12-24-a05-t01-close](../../progress/history/koine/2026-12-24-a05-t01-close.md) |
| koine/0.4/A05/T02 | COMPLETE | PASS | D1–D6 勾选；批 1；[2026-12-24-a05-t02-single](../../progress/history/koine/2026-12-24-a05-t02-single.md) |
| koine/0.4/A05/T03 | COMPLETE | PASS | D1–D6 勾选；批 2；[2026-12-24-a05-t03-close](../../progress/history/koine/2026-12-24-a05-t03-close.md) |
| koine/0.4/A05/T04 | COMPLETE | PASS | D1–D6 勾选；批 3；[2026-12-24-a05-t04-close](../../progress/history/koine/2026-12-24-a05-t04-close.md) |
| koine/0.4/A05/T05 | COMPLETE | PASS | D1–D6 勾选；批 3；[2026-12-24-a05-t05-close](../../progress/history/koine/2026-12-24-a05-t05-close.md) |
| koine/0.4/A05/T06 | IN PROGRESS | NOT RUN | D1 勾选；批 2（opened）；[2026-12-24-a05-t06-batch1](../../progress/history/koine/2026-12-24-a05-t06-batch1.md) |
| koine/0.4/C00/T00 | IN PROGRESS | NOT RUN | D1 勾选；批 2（review）；[2026-12-26-c00-t00-batch1](../../progress/history/koine/2026-12-26-c00-t00-batch1.md) |
| koine/0.4/G00/T00 | COMPLETE | PASS | D1–D5 勾选；批 1；[2026-12-24-g00-t00-close](../../progress/history/koine/2026-12-24-g00-t00-close.md) |
| koine/0.4/G00/T01 | COMPLETE | PASS | D1–D6 勾选；批 2；[2026-12-24-g00-t01-close](../../progress/history/koine/2026-12-24-g00-t01-close.md) |

## 活动位数

| 活动位数 | 决定 | 日期 |
| --- | --- | --- |
| 3 | OD-D693 | 2026-12-26 |

## 待负责人决定

| 编号 | 待决定事项 | 涉及的任务与判据 | 推荐默认值与决定前的处理 |
| --- | --- | --- | --- |

### 已决定

| 编号 | 决定日期 | 结论 | 记入 |
| --- | --- | --- | --- |
| OD-D588 | 2026-12-18 | 不用试点这么久了，直接做关闭批吧 | [2026-12-18-c01-t00-d4-plan-change](../../progress/history/koine/2026-12-18-c01-t00-d4-plan-change.md) |
| OD-D589 | 2026-12-18 | 批准，CI 过后进队 (Recommended) | [2026-12-18-c01-t00-d4-plan-change](../../progress/history/koine/2026-12-18-c01-t00-d4-plan-change.md) |
| OD-D590 | 2026-12-18 | 新建任务行修，四个切换等它 | [2026-12-18-a05-t06-plan-change](../../progress/history/koine/2026-12-18-a05-t06-plan-change.md) |
| OD-D591 | 2026-12-18 | 并入 A05/T06 (Recommended) | [2026-12-18-a05-t06-plan-change](../../progress/history/koine/2026-12-18-a05-t06-plan-change.md) |
| OD-D592 | 2026-12-18 | 算满足，PASS 不变 (Recommended) | [2026-12-18-c01-t00-close](../../progress/history/koine/2026-12-18-c01-t00-close.md) |
| OD-D593 | 2026-12-18 | 并入 A05/T06 (Recommended) | [2026-12-18-a05-t06-plan-change](../../progress/history/koine/2026-12-18-a05-t06-plan-change.md) |
| OD-D594 | 2026-12-18 | 批准，CI 过后进队 (Recommended) | [2026-12-18-a05-t06-plan-change](../../progress/history/koine/2026-12-18-a05-t06-plan-change.md) |
| OD-D595 | 2026-12-18 | 承接“—”，留到 0.4 (Recommended) | [2026-12-18-c01-t01-start](../../progress/history/koine/2026-12-18-c01-t01-start.md) |
| OD-D596 | 2026-12-18 | 接受跳号，留到 0.4 (Recommended) | [2026-12-18-c01-t01-start](../../progress/history/koine/2026-12-18-c01-t01-start.md) |
| OD-D597 | 2026-12-18 | 切换前改页 (Recommended) | [2026-12-20-c01-t02-close](../../progress/history/koine/2026-12-20-c01-t02-close.md) |
| OD-D598 | 2026-12-18 | 新建 A05 任务一并承接 (Recommended) | [2026-12-18-a05-t07-plan-change](../../progress/history/koine/2026-12-18-a05-t07-plan-change.md) |
| OD-D599 | 2026-12-18 | 批准，第 43 位 (Recommended) | [2026-12-18-a05-t07-plan-change](../../progress/history/koine/2026-12-18-a05-t07-plan-change.md) |
| OD-D600 | 2026-12-18 | 任务提案，你来定 (Recommended) | [2026-12-18-a05-t07-plan-change](../../progress/history/koine/2026-12-18-a05-t07-plan-change.md) |
| OD-D601 | 2026-12-18 | 并入 A05/T07 作 (c) (Recommended) | [2026-12-18-a05-t07-plan-change](../../progress/history/koine/2026-12-18-a05-t07-plan-change.md) |
| OD-D602 | 2026-12-18 | A 不交，示出 (Recommended) | [2026-12-18-a03-t00-start](../../progress/history/koine/2026-12-18-a03-t00-start.md) |
| OD-D603 | 2026-12-18 | a 派生读法 (Recommended) | [2026-12-18-a03-t00-start](../../progress/history/koine/2026-12-18-a03-t00-start.md) |
| OD-D604 | 2026-12-18 | 并入 A05/T07，DD-409 改中 (Recommended) | [2026-12-18-a05-t07-dd417-plan-change](../../progress/history/koine/2026-12-18-a05-t07-dd417-plan-change.md) |
| OD-D605 | 2026-12-18 | 承接“—”，照写法避开 (Recommended) | [2026-12-23-0.4-instantiation](../../progress/history/koine/2026-12-23-0.4-instantiation.md) |
| OD-D606 | 2026-12-18 | 承接“—”，等触发再定 (Recommended) | [2026-12-23-0.4-instantiation](../../progress/history/koine/2026-12-23-0.4-instantiation.md) |
| OD-D607 | 2026-12-18 | 批准：≤4，(d) 单独一个 (Recommended) | [2026-12-18-a05-t07-dd417-plan-change](../../progress/history/koine/2026-12-18-a05-t07-dd417-plan-change.md) |
| OD-D608 | 2026-12-19 | 维护 PR (Recommended) | [2026-12-19-atlas-test-shards-od-d608](../../progress/history/maintenance/2026-12-19-atlas-test-shards-od-d608.md) |
| OD-D609 | 2026-12-19 | 改约定，并入维护 PR (Recommended) | [2026-12-19-atlas-test-shards-od-d608](../../progress/history/maintenance/2026-12-19-atlas-test-shards-od-d608.md) |
| OD-D610 | 2026-12-19 | 并入 A05/T07 | [2026-12-19-a05-t07-dd421-plan-change](../../progress/history/koine/2026-12-19-a05-t07-dd421-plan-change.md) |
| OD-D611 | 2026-12-19 | 认可为本任务的读法 (Recommended) | [2026-12-20-a03-t00-close](../../progress/history/koine/2026-12-20-a03-t00-close.md) |
| OD-D612 | 2026-12-19 | 预先授权，触发时维护 PR (Recommended) | [2026-12-19-atlas-test-shards-od-d608](../../progress/history/maintenance/2026-12-19-atlas-test-shards-od-d608.md) |
| OD-D613 | 2026-12-19 | 放宽，并入 koine#1397 (Recommended) | [2026-12-19-atlas-test-shards-od-d608](../../progress/history/maintenance/2026-12-19-atlas-test-shards-od-d608.md) |
| OD-D614 | 2026-12-19 | README 先行，其余照决策 7 (Recommended) | [2026-12-19-atlas-test-shards-od-d608](../../progress/history/maintenance/2026-12-19-atlas-test-shards-od-d608.md) |
| OD-D615 | 2026-12-19 | 以 koine#1397 的新表回应 (Recommended) | [2026-12-19-atlas-test-shards-od-d608](../../progress/history/maintenance/2026-12-19-atlas-test-shards-od-d608.md) |
| OD-D616 | 2026-12-19 | 批准：≤4，(e) 与 (d) 同一个 PR (Recommended) | [2026-12-19-a05-t07-dd421-plan-change](../../progress/history/koine/2026-12-19-a05-t07-dd421-plan-change.md) |
| OD-D617 | 2026-12-19 | 转换时另加 batches，维护 PR (Recommended) | [2026-12-20-single-conversion-batches](../../progress/history/maintenance/2026-12-20-single-conversion-batches.md) |
| OD-D618 | 2026-12-20 | 生效日改为 12-20 | [2026-12-20-single-from-od-d618](../../progress/history/maintenance/2026-12-20-single-from-od-d618.md) |
| OD-D619 | 2026-12-20 | 例外，照旧写两份 (Recommended) | [2026-12-20-single-from-od-d618](../../progress/history/maintenance/2026-12-20-single-from-od-d618.md) |
| OD-D621 | 2026-12-20 | 并入 A05/T07 批 4 | [2026-12-20-dd431-dd438-plan-change](../../progress/history/koine/2026-12-20-dd431-dd438-plan-change.md) |
| OD-D622 | 2026-12-20 | (A) 近 3–5 次每文件中位用时 | [2026-12-21-atlas-test-shards-od-d622](../../progress/history/maintenance/2026-12-21-atlas-test-shards-od-d622.md) |
| OD-D623 | 2026-12-20 | 用 A02/T01 探测，写明偏离 (Recommended) | [2026-12-20-a03-t00-close](../../progress/history/koine/2026-12-20-a03-t00-close.md) |
| OD-D624 | 2026-12-20 | 计划变更放宽，先合并 (Recommended) | [2026-12-20-dd431-dd438-plan-change](../../progress/history/koine/2026-12-20-dd431-dd438-plan-change.md) |
| OD-D625 | 2026-12-20 | 认作本意，切换前各扫一次 (Recommended) | [2026-12-22-dd440-close](../../progress/history/maintenance/2026-12-22-dd440-close.md) |
| OD-D626 | 2026-12-20 | 并进在写的计划变更，新建任务 (Recommended) | [2026-12-20-dd431-dd438-plan-change](../../progress/history/koine/2026-12-20-dd431-dd438-plan-change.md) |
| OD-D627 | 2026-12-20 | 缺省批 1 = 全部判据 (Recommended) | [2026-12-20-single-conversion-batches](../../progress/history/maintenance/2026-12-20-single-conversion-batches.md) |
| OD-D628 | 2026-12-20 | 取位就开工 (Recommended) | [2026-12-20-dd431-dd438-plan-change](../../progress/history/koine/2026-12-20-dd431-dd438-plan-change.md) |
| OD-D629 | 2026-12-21 | 全部批准 (Recommended) | [2026-12-20-dd431-dd438-plan-change](../../progress/history/koine/2026-12-20-dd431-dd438-plan-change.md) |
| OD-D630 | 2026-12-21 | 5 次，不足时取 3 次 | [2026-12-21-atlas-test-shards-od-d622](../../progress/history/maintenance/2026-12-21-atlas-test-shards-od-d622.md) |
| OD-D631 | 2026-12-21 | 同 (a)：没有增删改 (Recommended) | [2026-12-21-atlas-test-shards-od-d622](../../progress/history/maintenance/2026-12-21-atlas-test-shards-od-d622.md) |
| OD-D632 | 2026-12-21 | 维持，另加一句 (Recommended) | [2026-12-21-atlas-test-shards-od-d622](../../progress/history/maintenance/2026-12-21-atlas-test-shards-od-d622.md) |
| OD-D633 | 2026-12-21 | 新页承接、旧页冻结 (Recommended) | [2026-12-21-a04-t06-single](../../progress/history/koine/2026-12-21-a04-t06-single.md) |
| OD-D634 | 2026-12-21 | 新建 S 级任务，赶在重装前：以计划变更新建一个 S 级 atlas/ 任务修 GitTree.catFile 对 missing 的读法（带导入、镜像与计划视图的复现），排在 A05/T08 之后，在 A05/T07 与 A05/T08 共用的那次代理重装之前合并、随同一次重装生效；计划变更另请负责人批准 | [2026-12-21-a05-t09-plan-change](../../progress/history/koine/2026-12-21-a05-t09-plan-change.md) |
| OD-D635 | 2026-12-21 | 一并并入 A05/T09：加一条判据（或并进 D3），镜像一轮读失败时设警报、在 status 与导出中可见、恢复时清除；仍是 S、1 个 atlas/ 的 PR，预算数字不变 | [2026-12-21-a05-t09-plan-change](../../progress/history/koine/2026-12-21-a05-t09-plan-change.md) |
| OD-D636 | 2026-12-21 | 全部照推荐批准 (Recommended) | [2026-12-21-a05-t09-plan-change](../../progress/history/koine/2026-12-21-a05-t09-plan-change.md) |
| OD-D637 | 2026-12-21 | 自动顺延 (Recommended) | [2026-12-21-a05-t07-close](../../progress/history/koine/2026-12-21-a05-t07-close.md) |
| OD-D638 | 2026-12-21 | 两处都并入 (Recommended) | [2026-12-21-a05-t09-dd456-plan-change](../../progress/history/koine/2026-12-21-a05-t09-dd456-plan-change.md) |
| OD-D639 | 2026-12-21 | 走维护 PR (Recommended) | [2026-12-21-atlas-dd458](../../progress/history/maintenance/2026-12-21-atlas-dd458.md) |
| OD-D640 | 2026-12-21 | 照此批准 (Recommended) | [2026-12-21-a05-t09-dd456-plan-change](../../progress/history/koine/2026-12-21-a05-t09-dd456-plan-change.md) |
| OD-D641 | 2026-12-21 | 新开两个小任务 (Recommended) | [2026-12-21-a04-t07-a05-t10-plan-change](../../progress/history/koine/2026-12-21-a04-t07-a05-t10-plan-change.md) |
| OD-D642 | 2026-12-21 | 赶得上就一起 (Recommended) | [2026-12-21-a04-t07-a05-t10-plan-change](../../progress/history/koine/2026-12-21-a04-t07-a05-t10-plan-change.md) |
| OD-D643 | 2026-12-21 | 写明不支持 (Recommended) | [2026-12-21-a04-t07-a05-t10-plan-change](../../progress/history/koine/2026-12-21-a04-t07-a05-t10-plan-change.md) |
| OD-D644 | 2026-12-22 | 都批准，T10 多修那一条 (Recommended) | [2026-12-21-a04-t07-a05-t10-plan-change](../../progress/history/koine/2026-12-21-a04-t07-a05-t10-plan-change.md) |
| OD-D645 | 2026-12-22 | 两处都写上 (Recommended) | [2026-12-21-a04-t07-a05-t10-plan-change](../../progress/history/koine/2026-12-21-a04-t07-a05-t10-plan-change.md) |
| OD-D646 | 2026-12-22 | 照测试作业的办法 (Recommended) | [2026-12-22-od-d646-od-d647](../../progress/history/maintenance/2026-12-22-od-d646-od-d647.md) |
| OD-D647 | 2026-12-22 | 同时可跑的代理数不再做限制 | [2026-12-22-od-d646-od-d647](../../progress/history/maintenance/2026-12-22-od-d646-od-d647.md) |
| OD-D648 | 2026-12-22 | 以后已有 CI 的任务不再跑本地重任务，全部依赖 CI；适用于全部项目 | [2026-12-22-od-d648-ci-only](../../progress/history/maintenance/2026-12-22-od-d648-ci-only.md) |
| OD-D649 | 2026-12-22 | 放进 0.4 (Recommended) | [2026-12-23-0.4-instantiation](../../progress/history/koine/2026-12-23-0.4-instantiation.md) |
| OD-D650 | 2026-12-22 | 改三条，带一条，关一条 (Recommended) | [2026-12-22-key-names-and-cutover-numbers](../../progress/history/maintenance/2026-12-22-key-names-and-cutover-numbers.md) |
| OD-D651 | 2026-12-22 | 照上次，用本机账号 (Recommended) | — |
| OD-D652 | 2026-12-22 | 写，凡写 Lean 的项目都适用 | [2026-12-22-od-d648-ci-only](../../progress/history/maintenance/2026-12-22-od-d648-ci-only.md) |
| OD-D653 | 2026-12-22 | 现在就收口，不给退回留路 | [2026-12-22-a02-t01-start](../../progress/history/koine/2026-12-22-a02-t01-start.md) |
| OD-D654 | 2026-12-22 | 只删没用的 2 处 (Recommended) | [2026-12-22-a02-t01-start](../../progress/history/koine/2026-12-22-a02-t01-start.md) |
| OD-D655 | 2026-12-22 | 全部批准 (Recommended) | [2026-12-22-a02-t01-plan-change](../../progress/history/koine/2026-12-22-a02-t01-plan-change.md) |
| OD-D656 | 2026-12-22 | 会话直接读线上一次 (Recommended) | — |
| OD-D657 | 2026-12-22 | 做到时用真页面试 (Recommended) | [2026-12-23-0.4-instantiation](../../progress/history/koine/2026-12-23-0.4-instantiation.md) |
| OD-D658 | 2026-12-22 | 推广到所有写 Rust 的项目 (Recommended) | [2026-12-22-od-d658-rust-exception](../../progress/history/maintenance/2026-12-22-od-d658-rust-exception.md) |
| OD-D659 | 2026-12-22 | 认可这一次 (Recommended) | [2026-12-22-a05-t10-single](../../progress/history/koine/2026-12-22-a05-t10-single.md) |
| OD-D660 | 2026-12-22 | 从计划表里取名字 (Recommended) | [2026-12-23-0.4-instantiation](../../progress/history/koine/2026-12-23-0.4-instantiation.md) |
| OD-D661 | 2026-12-22 | 第 1 题：现在就做，0.3 不等它 (Recommended)；第 2 题：两处都省 (Recommended)；第 3 题：条件都满足就合并 (Recommended) | [2026-12-22-krino-ledger-plan-change](../../progress/history/koine/2026-12-22-krino-ledger-plan-change.md) |
| OD-D662 | 2026-12-22 | 全部删去，放进批 3；几类值变加进允许的变化清单，由计划变更登记（推荐） | [2026-12-22-a02-t01-od-d662-plan-change](../../progress/history/koine/2026-12-22-a02-t01-od-d662-plan-change.md) |
| OD-D663 | 2026-12-22 | 从清理时留下的数据文件（od-d532-cleared.tsv）与记录头、ADR 头读，照旧显示为已决定，不写台账（推荐） | [2026-12-22-a02-t01-od-d662-plan-change](../../progress/history/koine/2026-12-22-a02-t01-od-d662-plan-change.md) |
| OD-D664 | 2026-12-22 | 现在就修，今晚一起装 (Recommended) | [2026-12-22-number-form](../../progress/history/maintenance/2026-12-22-number-form.md) |
| OD-D665 | 2026-12-22 | 全部照办，放进批 3，值变写进允许的变化 | [2026-12-22-a02-t01-od-d662-plan-change](../../progress/history/koine/2026-12-22-a02-t01-od-d662-plan-change.md) |
| OD-D666 | 2026-12-22 | 写进规格，成为固定写法 | [2026-12-22-a02-t01-od-d662-plan-change](../../progress/history/koine/2026-12-22-a02-t01-od-d662-plan-change.md) |
| OD-D667 | 2026-12-22 | 都显示 | [2026-12-22-a02-t01-od-d662-plan-change](../../progress/history/koine/2026-12-22-a02-t01-od-d662-plan-change.md) |
| OD-D668 | 2026-12-22 | 拆成两个 PR，上限加到 5 个 | [2026-12-22-a02-t01-od-d662-plan-change](../../progress/history/koine/2026-12-22-a02-t01-od-d662-plan-change.md) |
| OD-D669 | 2026-12-22 | 一个维护 PR 两条一起修，随下一次重装 | [2026-12-22-agent-start-and-stall](../../progress/history/maintenance/2026-12-22-agent-start-and-stall.md) |
| OD-D670 | 2026-12-23 | 留到 koine 0.4 再修；下次重装只装 koine#1594 | [2026-12-23-0.4-instantiation](../../progress/history/koine/2026-12-23-0.4-instantiation.md) |
| OD-D671 | 2026-12-23 | 放进 koine 0.4 第一批 | [2026-12-23-0.4-instantiation](../../progress/history/koine/2026-12-23-0.4-instantiation.md) |
| OD-D672 | 2026-12-23 | 先不加 | [2026-12-23-0.4-instantiation](../../progress/history/koine/2026-12-23-0.4-instantiation.md) |
| OD-D673 | 2026-12-23 | 写明 kamp 不算 | [2026-12-23-gate-kamp-plan-change](../../progress/history/koine/2026-12-23-gate-kamp-plan-change.md) |
| OD-D674 | 2026-12-23 | 照旧留到 0.4 | [2026-12-23-0.4-instantiation](../../progress/history/koine/2026-12-23-0.4-instantiation.md) |
| OD-D675 | 2026-12-23 | 照 krino，各条都成立就由项目会话合并，不再问 | [2026-12-23-0.4-instantiation](../../progress/history/koine/2026-12-23-0.4-instantiation.md) |
| OD-D676 | 2026-12-23 | 要，写成规则 | [2026-12-23-0.4-instantiation](../../progress/history/koine/2026-12-23-0.4-instantiation.md) |
| OD-D677 | 2026-12-23 | 放进 0.4，第一个做 | [2026-12-23-0.4-instantiation](../../progress/history/koine/2026-12-23-0.4-instantiation.md) |
| OD-D678 | 2026-12-23 | 告知各会话 24 小时内需要我批准的合并等等操作均可自行操作，无需再请示我批准 | — |
| OD-D679 | 2026-12-23 | 转公开吧（2026-12-24T00:28:38Z）；我已知悉风险并手动转公开（00:53:34Z） | [ADR-0121](../../docs/decisions/0121-koine-public.md) |
| OD-D680 | 2026-12-23 | 都不加 | [2026-12-23-0.4-instantiation](../../progress/history/koine/2026-12-23-0.4-instantiation.md) |
| OD-D681 | 2026-12-23 | 6 个 | [2026-12-23-0.4-instantiation](../../progress/history/koine/2026-12-23-0.4-instantiation.md) |
| OD-D682 | 2026-12-23 | 1 用底稿，复核后由会话直接合并；2 接受；3 网页推送；4 合成一个任务，都修 | [2026-12-23-0.4-instantiation](../../progress/history/koine/2026-12-23-0.4-instantiation.md) |
| OD-D683 | 2026-12-23 | 1 答过题的不用再批；2 按项目分行，每张卡是一个任务；3 不设个数限制，做完自动关（自填）；4 挑几类操作，总是先问 | [2026-12-23-0.4-instantiation](../../progress/history/koine/2026-12-23-0.4-instantiation.md) |
| OD-D684 | 2026-12-23 | 1 照开，只提醒；2 照旧不提；3 暂时不加 | [2026-12-23-0.4-instantiation](../../progress/history/koine/2026-12-23-0.4-instantiation.md) |
| OD-D685 | 2026-12-23 | 照原话：任务分配按现在其他各项目会话的方式分派到任务会话，使用 me@icefires.cc 账号；再检查下 0.3 留下的发现项，看看有没有需要纳入 0.4 的，然后重新修任务 | [2026-12-23-0.4-instantiation](../../progress/history/koine/2026-12-23-0.4-instantiation.md) |
| OD-D686 | 2026-12-23 | 1 照 24 个做；2 加；3 在 0.4 里恢复（另加一个小任务，修好后负责人在场做一次恢复演练）；4 照旧写在 koine | [2026-12-23-0.4-instantiation](../../progress/history/koine/2026-12-23-0.4-instantiation.md) |
| OD-D687 | 2026-12-24 | 可以：koine 不受这条限制，路径与说明文字的短引文都可以写，代码、密钥与账号信息照旧不写，其他公开仓库不变 | [ADR-0121](../../docs/decisions/0121-koine-public.md) |
| OD-D688 | 2026-12-24 | 同意：抽取的时限放宽到 3 小时，台账复核的 1 小时不变；取代 OD-D479 中不放宽时限的一处 | [2026-12-24-0.4-findings-plan-change](../../progress/history/koine/2026-12-24-0.4-findings-plan-change.md) |
| OD-D689 | 2026-12-24 | 分三级，前两级用中档，最高一级用强档（选推荐项） | [ADR-0122](../../docs/decisions/0122-koine-signed-references.md) |
| OD-D690 | 2026-12-24 | koine 0.4 不再逐批问，由会话定（选推荐项）；换到下一版时再问 | [ADR-0122](../../docs/decisions/0122-koine-signed-references.md) |
| OD-D691 | 2026-12-24 | 同意七条写法；写它们的 ADR 审查通过即由会话合并，不再另请批准 | [ADR-0122](../../docs/decisions/0122-koine-signed-references.md) |
| OD-D692 | 2026-12-24 | 24 小时内自行推进决定和合并，无需问我批准（到 2026-12-25T14:48:44Z；只对 koine 这条线，删除、花钱、凭据与仓库设置不在内，照回答文件的 note） | [2026-12-24-0.4-findings-plan-change](../../progress/history/koine/2026-12-24-0.4-findings-plan-change.md) |
| OD-D693 | 2026-12-26 | 照原话：活动位改3，开工，任务账号可选。会话的读法：koine 的活动位数由 6 改为 3，取代 OD-D681；koine 可以开新任务与新任务会话；任务会话开在哪个账号由项目会话照用量选，不再固定一个，改 OD-D685 的这一处 | [2026-12-26-c00-t00-batch1](../../progress/history/koine/2026-12-26-c00-t00-batch1.md) |
| OD-D694 | 2026-12-26 | 照原话：可以的，还有要注意的一点是本账号负责承接了所有的项目会话，尽量在重置前还有余量的时候再把任务会话放到本账号。会话的读法：任务会话照各账号用量选账号；项目会话所在的账号平时不放任务会话，只在每周重置之前还有余量、任务又做得完时才放 | [2026-12-26-c00-t00-batch1](../../progress/history/koine/2026-12-26-c00-t00-batch1.md) |
| OD-D695 | 2026-12-26 | 照原话：批准，现在就可以。会话的读法：选推荐的一项，D3 改为一整天真实更新 p50 ≤15 秒、p95 ≤60 秒，由会话写计划变更并合并，然后关闭任务；A00/T03 的 D5 与阶段门第 3 项不改，新 Mac 到后重新量一天 | — |
| OD-D696 | 2026-12-26 | 照原话：同意。会话的读法：选推荐的一项，算满足；D3 不计的四样与 4 个不同写进计划变更记录与关闭记录，其余条件（演练、复核与 CI、kamp 没有异议）照 OD-D675 成立后由会话合并切换 | [2026-12-26-c00-t00-d3-plan-change](../../progress/history/koine/2026-12-26-c00-t00-d3-plan-change.md) |

## 发现登记

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
| DD-534 | 2026-12-24 | OPEN | `koine/0.4/A05/T03` 批 1（koine#1776） | （中）整库回读删去之后，抽取器里只为它写的 `GitRepo.useOverlay`（`koine@4591ea414:atlas/extractor/lib/git.ts`）与 `createContext` 的 `overlay`（`koine@4591ea414:atlas/extractor/lib/context.ts`）没有别处用，三处注释还指向已删的 `atlas/ledger/write/readback.ts`。 | 连同用例一并删。由下一个改这两个文件的任务承接。 | — |
| DD-536 | 2026-12-24 | OPEN | `koine/0.4/A00/T00` 批 2 写作者（koine#1814） | （中）目标全集条目的前提格里，决定编号与不带“决策 n”的 ADR 编号被认成 kalyx 的代码：kalyx 的代码形状 `[A-Z0-9]+(-[A-Z0-9]+)+`（`koine@10956a644:docs/governance/metadata.md:87`）也匹配它们，而代码先判（`koine@10956a644:atlas/extractor/lib/three-cells.ts`）。结果是引用的 `ids` 得到 `scope:kalyx:OD-D100` 这样不存在的条目，写错位数的决定编号也不报。影响小：这类引用不连边，站点没有用到这些 `ids`。 | 先判决定与 ADR，再判代码；或让 kalyx 的代码形状排除这两种开头。由下一个改 `three-cells.ts` 的任务承接。 | — |
| DD-539 | 2026-12-24 | OPEN | `koine/0.4/G00/T00` 开工记录的复核 1（koine#1833） | （中）写记录的命令还不认 `answers` 与 `commands` 两个键：选项表里没有（`koine@4aabea62d:atlas/ledger/write/record.ts:105–112`），给了报用法错（`:499`）。只能在文件写出之后手工加，`--replace` 重写时会丢；单份记录在冻结时手工加了的，`--complete` 照抄旧头，遇到没有写法的键就抛错（`:248`、`:560`）。读代码与探针得出，没有实际写过这样的记录 | 选项表与键的次序加这两个键，单份记录的 `--complete` 照抄它们，各加一例；`commands` 从对照脚本的 `NO_FIELD` 移到 `KEYS`，站点读它。连同两个键的核对由 koine/0.4/A02/T00 做 | `koine/0.4/A02/T00` |
| DD-542 | 2026-12-24 | OPEN | koine/0.4/A05/T04 批 1（koine#1825；开工前读代码得出） | （中）阶段检查对“已处置”的发现也判承接任务（koine@10956a644:atlas/extractor/sources/stage-pages.ts:531–536）：承接任务已在计划里取消的报 error。已切换到台账的项目，`finding.assign` 只收 OPEN 的发现，更正 `finding.open` 又保留原来的承接任务，所以取消一个仍被已处置发现指着的任务时，这条 error 没有事件可以消掉，那个计划变更合不进去。现在没有实例，没有实测。 | 已处置的行只降为 info，或让更正能改已处置发现的承接任务；二者取一，由下一个改 `atlas/extractor/sources/stage-pages.ts` 的任务承接，或碰到第一例时处理。 | — |
| DD-544 | 2026-12-24 | OPEN | koine/0.4/A00/T02 批 2 核对 1（koine#1842） | （中）时间线重放读不到某个对象时，会把“空页加诊断 `timeline-blob-missing`”存进磁盘缓存（`koine@e6d88a81:atlas/extractor/timeline.ts` 的 `gitReplayIO`），键是对象的 SHA：以后读得到也不重算，重起进程也一样；增量会话的抽查又不看磁盘缓存。main 上原有的写法，不是该 PR 带来的；已知会触发它的一条路径（镜像在原处重建后，长驻的 git 子进程读不出对象）已由该 PR 去掉。 | 读不到就不存进缓存，照旧报诊断；加一例：第一次读不到、第二次读得到时，结果与从头读的相同。由下一个改 `atlas/extractor/timeline.ts` 的任务承接。 | — |
| DD-550 | 2026-12-24 | OPEN | koine/0.4/A05/T04 批 3（koine#1839） | （中）计划已取消而台账有事件的任务，汇合读作取消、不计入总数之后，时间线的回放仍按渲染页的行计它（koine@10956a644:atlas/extractor/timeline.ts:688–697）：燃尽图末点，与选了日期时版本的计数会多 1；没有选日期时的计数不受影响。现在没有实例。 | 回放按各提交的计划判取消；由下一个改 `atlas/extractor/timeline.ts` 回放的任务承接。 | — |
| DD-551 | 2026-12-24 | OPEN | koine/0.4/A05/T04 批 3 复核 1（koine#1839） | （中）承接任务照“被检提交的计划与同一份导出”两处判之后（DD-429 的修法，koine/0.4/A05/T04 D3 所定），计划变更删掉一行任务、改号或写错编号而没有登进“取消的任务”，又有 OPEN 的发现承接它时，这个 PR 上不报 `finding-assignee-unknown`：导出还是旧计划的，旧编号在 T56 里（koine@35aa3536c:atlas/extractor/sources/stage-pages.ts:543）。合并、导出改读新计划之后，没有台账事件的任务，main 与每个开着的 PR 才报 error，要等 `finding.assign` 改了承接、导出再写一次才消；有台账事件的，T56 一直列着它，之后也不报，只有 info `stage-status-undefined`，这条发现就一直指着计划里没有的任务。照规矩登进“取消的任务”的照旧当场报。现在没有实例；用真实的 main（koine@7bab67fe5）与台账试过两种：koine/0.4/A02/T00（没有事件）与 koine/0.4/A05/T00（有事件）。 | 拿被检提交的第一父（或与 main 的分叉点）的计划比一下：那里有定义、被检提交没有的，仍报 error；被检提交较旧的照旧不报。由下一个改 `atlas/extractor/sources/stage-pages.ts` 的任务承接。 | — |
| DD-552 | 2026-12-24 | OPEN | koine/0.4/A00/T00 批 4 写作者（koine#1862） | （中）一个项目第一次导入时，台账代理把它的全部事件放在一轮里写完，这一轮占着队，别的会话的写入都等到它结束。生产台账里最大的一轮有 1,290 条，从第一条到最后一条 111 秒（按事件的 `at` 算，整秒）；写入工具等满 60 秒就报没有答复。`status` 自 koine#1862 起不等，写入照旧等。不丢事件，也不写错。kamp 切换时会碰到。 | kamp 导入时先告知各会话停写几分钟；或把一次导入分成几轮写，两轮之间让会话的请求先走。 | `koine/0.4/C00/T00` |
| DD-555 | 2026-12-24 | OPEN | koine/0.4/A05/T06 开工前的核查；2026-12-17 金丝雀调查的核对者先提到 | （中）归档工具只在批次目录的第 1–2 层找工作树名（koine@82fd206ba:tools/archive-offload/archive-offload.py:1396–1416 的 worktree_names），用来认出没写归档路径、只写原工作树名的引用。本机 264 批中有 95 批的工作树名只在第 3 层，另有 19 批第 3 层还有别的名：引用它们的记录认不出，被引用的运行目录与文件不会留在本机，也不进引用核对。负载在云端仍查得到、取得回，不丢数据 | 多看一层，先量名数变多之后工作树名正则的耗时（DD-402 登记时的读数：300 个名 10.2 MiB/s）；在回填其余各批之前改。不由 koine/0.4/A05/T06 改：它的 D1 要求所认的引用不变 | — |
| DD-556 | 2026-12-24 | OPEN | koine/0.4/A05/T06 开工前的核查 | （中）归档工具自己的配置与安装步骤里写着云端项目名、存储桶名与上传用的服务账号（tools/archive-offload/archive-offload.toml、DEPLOY.md 第 1 节）；koine 已于 2026-12-24T00:51:30Z 转公开，这些随 main 与历史一起可见。不是凭据：存储桶不公开访问，要有授权的账号才读得到；但与“公开仓库里不写存储桶名”的做法不合 | 把这几项移到本机的 site.toml（不入库），仓库里只留键名与说明；历史里的不改写。由下一个改归档工具的 PR 做 | — |
| DD-557 | 2026-12-24 | OPEN | `koine/0.4/A05/T05` 批 1 的记录（第三个 PR 的写作代理报告） | （中）经 stdin 调 git 的同步调用，除 DD-303 登记的一处外还有 4 处不带时限：`koine@86c3f7f57:atlas/tests/ledger/agent-fixture.ts:160`、`koine@86c3f7f57:atlas/tests/ci/changes.test.ts:104`、`koine@86c3f7f57:atlas/tests/lib/git-keep.test.ts:178`、`koine@86c3f7f57:atlas/tests/lib/git-child.test.ts:29`。其中 `changes.test.ts` 一处就是 `hash-object -w --stdin`，与两次挂起的命令相同。子进程卡住时用例的时限不触发，整个运行停住。这几处至今没有挂过。`koine/0.4/A05/T05` 的冻结清单只有 DD-303 的一处，所以没有改。 | 改用 `atlas/tests/lib/ledger-branch.ts` 的 `gitSync`，每处约一行；由下一个改这几份测试的任务顺手加上。；补记（2026-12-24，progress/history/koine/2026-12-24-a05-t05-batch1.md）：登记的 4 处取自 `koine@86c3f7f57` 的测试。同一提交上另有一处不在测试里：`koine@86c3f7f57:atlas/ci/cases.ts:90`；`koine@70c3ef505` 上又多两处：`koine@70c3ef505:atlas/tests/ledger/plan.test.ts:223`（`hash-object -w --stdin`，与两次挂起的命令相同）与 `koine@70c3ef505:atlas/tests/ledger/plan.test.ts:225`。处置时照 `git grep` 当时的结果逐处改。 | — |
| DD-558 | 2026-12-24 | OPEN | koine/0.4/A05/T06 批 1 的计时 | （中）归档工具的引用扫描，时间主要花在归档路径的正则上，不在读文件上：它以惰性匹配的前缀开头（koine@82fd206ba:tools/archive-offload/archive-offload.py:1345–1351），长而没有空白的文本上接近平方级。本机一组 760 MiB 的文本里，只有 88 MiB 含归档路径，这部分的正则就用了 28.5 s，其余各步合计约 8 s；一份 3.4 MB 的单行 JSON 要 1.6–2.6 s。整次扫描 1.7–1.8 小时，网站数据包这类文件越攒越多，还会变慢。DD-402 的改法把读盘量减到约一半，整次用时在这组文件上看不出差别 | 先找固定的一段（归档目录与类别名），再往回取前缀，所认的引用不变；2026-12-17 的核对者用过等价的线性写法，400 个文件上与原正则逐项相同。加一例长文本的用例与同一组文件上的对照。由下一个改归档工具的 PR 做，在回填其余各批之前 | — |
| DD-559 | 2026-12-24 | OPEN | koine/0.4/A05/T06 批 1 复核 1（koine#1892）的 R1-5 | （中）归档工具从原文认归档路径（koine@82fd206ba:tools/archive-offload/archive-offload.py:1345–1351、1379–1395），JSON 与 JSONL 里的路径后面紧跟转义的换行（反斜杠加 n）或转义的引号时，转义符被并进路径，认不出引用的是哪个文件：这个文件不会因被引而留在本机，删除前的核对不拦，audit --citations 把它报成 pre-existing (never in the batch) 并返回 0。负载在云端仍取得回，不丢数据。金丝雀批次涉及的 42 份真实单行 JSON 里没有这样的路径 | 对 JSON 另从解码后的字符串认一遍路径，或把反斜杠列为路径的结束符；加 JSON、JSONL 与套一层 JSON 的用例。与 DD-555、DD-558 一起由下一个改归档工具的 PR 做，在回填其余各批之前；补记（2026-12-24，koine#1892）：批 1 核对 2 提出：同一个原因还有两种更重的形状，整个批次都认不出被引用，连引用它的文件也不记：批次目录自己的路径后面紧跟转义的换行，如 pwd 输出存进 JSON 的 cwd；工作树名在正文的行首或制表符之后，前面转义符的 n、t 被当成名字的一部分。1.0.2 与 1.0.3 相同。改的时候两头都要管：路径的尾巴，与工作树名的前面 | — |
| DD-560 | 2026-12-24 | OPEN | koine/0.4/A05/T06 批 1 复核 1（koine#1892）的 R1-8 | （中）归档工具的 restore 还有几处与 DD-329 同类（koine@82fd206ba:tools/archive-offload/archive-offload.py:3561–3615）：--dest 是普通文件或在普通文件之下时打印回溯而不是说明；还没有留存说明的批次做 restore，抛出未捕获的 FileNotFoundError；--dest 等于归档根目录，或在不分大小写的卷上换了大小写写归档目录时，不被“不得在归档之内”拒绝，会在归档目录里建出批次同名目录与日志。都不覆盖、不删除任何文件 | restore_dest 里先判已有的上级是不是目录，按文件系统的身份（设备号与节点号）逐级比较是不是在归档之内；stub_index 找不到收据时给说明；各加一例。由下一个改归档工具的 PR 做 | — |
| DD-561 | 2026-12-24 | OPEN | `koine/0.4/A05/T05` 批 2 的记录（端到端清单在 CI 上的运行 51645398096，时间线一例） | （中）站点上很快地连点两个会写进地址的开关，后一个会丢掉前一个的改动。时间线上先点“全部”再点 krepi，时段回到“今天”，列表是空的（CI 上四次运行碰到一次）；依赖图的开关是同一种写法。原因：`koine@9b26473be:atlas/src/views/timeline/params.ts:192` 与 `koine@9b26473be:atlas/src/views/graph/scope.ts:141` 等处以函数形式调 `setSearchParams`，但 react-router 8.5.1 给这个函数的是上一次渲染时的参数，不排队；新地址渲染出来之前的第二次点击照旧参数算。用到 `useSearchParams` 的共 13 份文件，没有逐份核对。端到端用例因此在两次点击之间等页面画完。 | 包一层共用的钩子：从当前地址（而不是上一次渲染）取参数再改，各页换用它，补一条单元测试；`koine/0.4/A01` 重做这些页面时一并处理。；补记（2026-12-24，progress/history/koine/2026-12-24-a05-t05-batch2.md）：建议里的承接要改：`koine/0.4/A01` 的三个任务只重做总览、项目、版本、任务与 PR 页，看板、时间线、待决队列与手机底栏，会碰到的只有时间线、任务与总览几页；依赖图、路线图、各列表与文档页不在其中，要另定承接。 | — |
| DD-562 | 2026-12-24 | OPEN | `koine/0.4/A05/T05` 批 2 的记录（端到端清单在 CI 上的运行 51644657661） | （中）路线图的连线列表：鼠标停在一行上时按 Esc 关掉列表，画布仍只突出那条连线，搜索的变淡也被它盖住，直到鼠标再经过别的卡或连线。原因：`koine@9b26473be:atlas/src/views/roadmap/EdgeList.tsx:93` 在鼠标移入时记下悬停，只在移出时清；关掉列表时这一行直接卸下，不会有移出。触摸不受影响（抬手即移出）。 | 行卸下时以 `releaseHover` 清掉自己记下的悬停（同一目录的 `nodes.tsx` 失焦时就这样做），补一条单元测试或端到端用例；`koine/0.4/A01` 重做路线图时若换掉这份列表，随之关闭。；补记（2026-12-24，progress/history/koine/2026-12-24-a05-t05-batch2.md）：建议里的承接要改：`koine/0.4/A01` 不重做路线图，这一条不会随它关闭，要另定承接。 | — |
| DD-563 | 2026-12-24 | OPEN | koine/0.4/A05/T01 批 3 写作时读代码得出 | （中）台账复核（koine@ee5944ea4:atlas/ledger/review/review.ts:394）重放导出时，克隆里的 main 若比导出旧、导出里又有 main 的键表还没有的新项目的事件，重放会抛错、以 3 退出，前面已经查出的问题也报不出来。与 DD-529 是同一个毛病，那一条只写了回退与重建两处。定时复核每次都取全部分支，平时碰不到；没有实测。 | 复核也改用宽读的重放（koine/0.4/A05/T01 为 DD-529 所改的读法），并让重放抛错时仍把前面查出的问题写进报告；各加一例。由下一个改 atlas/ledger/review 的任务承接。 | — |
| DD-564 | 2026-12-24 | OPEN | koine/0.4/A01/T01 批 2 备稿 | （中）“下一步”函数给“已告知 n/m”（规则 12）时，拿告知的 `about` 与任务编号比（koine@3041e673d:atlas/shared/ledger/next.ts 的 `nextSteps`）；台账里 `shared-page` 的告知 `about` 全是 PR（到 seq 13022 共 175 条，没有一条等于任务编号），所以它在真实数据上总是空的。用例用的是 `about` 等于任务编号的造例，没有发现。只少显示一句，不影响给哪一步。 | 投影的 `Notice` 记下事件的主体（任务），函数照主体对任务；或由调用者给出 PR 所属的任务。加一例 `about` 为 PR 的用例。由 koine/0.4/A02/T01（推进卡的按钮，用同一个函数）或下一个改 next.ts 的任务承接。 | — |
| DD-565 | 2026-12-24 | OPEN | koine/0.4/A01/T01 批 1 写作报告 | （中）一批还在做、先合并了一份同批号的决定记录时，“下一步”函数当这一批已做完：给“开下一批”而不是“在途”。原因是 `recordMerged`（koine@3041e673d:atlas/shared/ledger/next.ts）把任何写了这个批号的记录（批次、关闭、停止、决定、单份）都算作这一批的记录；守卫 `previousRecordMerged` 用同一个函数，这时 `batch.open` 也会放行。在构造的例子上复现过，台账里现在没有实例。 | 决定记录不算这一批的记录已合并，除非这个批号只有决定记录；守卫与函数各加一例。守卫在台账代理里，要重装才生效。由 koine/0.4/A02/T01 或下一个改守卫的任务承接。；补记（2026-12-24，koine#1925）：修它时一并改 docs/governance/metadata.md 两处字句：键表 batches 一行的“只有决定记录的也算”补上“还在做的批除外”；“审查还没过时不写进决定记录”改为“审查通过之前不写进决定记录”（koine/0.4/A01/T01 批 1 核对 3 的低 2、低 3） | — |
| DD-566 | 2026-12-24 | OPEN | `koine/0.4/A05/T05` 批 3（端到端清单的运行 51656817465，探测 koine#1926） | （中）从列表点进实体页，在实体页显示出来之前就点侧栏回同一个列表，列表回到顶上，不恢复原来的位置，历史里也没有留下这次点过的实体页。原因：实体页懒加载时地址已变、画面仍是旧列表，侧栏的链接照上一次渲染的地址判断自己指向当前页，react-router 8.5.1 于是把导航当成替换；列表对替换不恢复位置（`koine@40695ff12:atlas/src/views/lists/scroll.ts:91`）。等实体页显示之后再点，位置照常恢复。CI 上重复 360 次碰到 24 次，都是这一种；与 koine#1903 无关。端到端用例因此先等列表离开画面再点（koine#1928）。 | 与 DD-561 同类（照上一次渲染的地址判断），做它那个共用钩子时一并看：侧栏的链接以当前地址判断是不是替换；不值得单独做。 | — |
| DD-567 | 2026-12-24 | OPEN | koine/0.4/A05/T01 批 2 复核 1（koine#1916） | （中）`record new … --write` 的宣称整个没有被台账代理接下时（答 `peer-cwd-timeout` 或 `peer-cwd`），给 PR 正文的那一行印成“台账：；合并后由对账器写 `record.merged`（…）”：宣称一段是空的，也不说记录文件已写、宣称没有交（koine@a53c6f284:atlas/ledger/write/record.ts 的 `prLine`）。照抄进 PR 正文的会话会以为宣称已在台账里。原来就有，不写错台账。 | 最后一个答复不 ok、又没有 outcomes 时，照代理不在时的那句写“宣称未交”，并印怎样补交；加一例。由下一个改 `atlas/ledger/write/record.ts` 的任务承接。 | — |
| DD-568 | 2026-12-24 | OPEN | koine/0.4/A01/T01 批 1 第 1 轮复核（koine#1925） | （中）“下一步”给以后各批排判据时（`atlas/shared/ledger/next.ts` 的 `batchPlan`），不去掉排在后面、却已经勾上的判据，两种情形会派人去做已勾的判据：停止之后的下一批先做了自己原定的判据，漏掉的由后来的决定记录勾上（计划 `{1:[D1],2:[D2],3:[D3],4:[D4]}`，批 2 停止、批 3 勾 D3、决定记录勾 D2，只剩 D4，却给“批 4，D3”，D4 排到批 5）；判据由别的任务的记录以 `criteria_others` 勾上。重算 1,389 个历史时点，没有一份记录碰到第一种；`criteria_others` 只用过一次。只影响“下一步”的条目与开批时的警告，不拒绝写入；在记录里重写 `batches` 可以绕开。 | 给 `batchPlan` 传入台账里已生效的判据，排给以后各批的去掉它们；因此变空的批怎样编号（留空，还是后面的补上）要先定，并重算全部历史时点。由下一个改 `atlas/shared/ledger/next.ts` 的任务承接。 | — |
| DD-570 | 2026-12-24 | OPEN | koine/0.4/A00/T02 批 3 核对 3（koine#1871） | （中）推送程序新克隆一个镜像时，`git clone` 若在服务器答复之前被杀，会留下没有 `remote.origin.fetch` 的 `.git`：以后每次取回都成功，却没有 `refs/remotes/origin/main`，每一轮都失败，不会自己恢复，要手动删掉那个镜像目录（koine@a698ea3e5:atlas/deploy/atlas_pusher/pusher.py 的 `sync_mirrors`）。原来就有；只在新加仓库或镜像被删之后才碰得到。 | 先克隆到旁边的临时目录，成功之后再改名；加一例。被杀的 git 留下的 `objects/maintenance.lock` 不挡取回，但会让 git 的自动整理一直跳过，改的时候一起看。由下一个改 `atlas/deploy/atlas_pusher/` 的任务承接。 | `koine/0.4/A00/T03` |
| DD-571 | 2026-12-24 | OPEN | koine/0.4/A01/T00 批 2（koine#1942）的端到端运行 | （中）网站的筛选写进网址的共用函数（koine@93f5e0da9:atlas/src/views/task/url-state.ts 的 `useParamState`）：两次筛选点得比页面重画还快时，后一次按旧的网址算，前一次的选择从网址里丢掉。各页共用；原来就有，人手很难碰到，端到端用例碰到过一次。 | 写网址时以当时的网址为底，不用上次重画时读到的那份；加一例连点两次。由下一个改这几页筛选的任务承接。 | — |
| DD-572 | 2026-12-24 | OPEN | koine/0.4/A05/T01 批 3 复核 1（koine#1913） | （中）DD-238 原文有两处缺口，koine#1913 只补了标签一处。另一处还在：台账的定时复核不核对投影与快照中能确定的几类表是否一致，只报摘要；`atlas/ledger/review/review.ts` 文件头第 2 条只说明了 T56、T58 不比的理由，没有讲 T57、T59 至 T61。这几类若渲染错了，要等有人看出来。 | 复核时把投影重算出的 T57、T59 至 T61 与快照逐行比，不同的报 error；不比的写明理由；加一例改坏一行的用例。由下一个改 `atlas/ledger/review/` 的任务承接。 | — |
| DD-573 | 2026-12-24 | OPEN | koine/0.4/A01/T01 批 2 复核 1（koine#1939） | （中）站点判断一个任务是不是已经提出关闭，只看最近 500 条事件（`atlas/src/board/steps.ts` 的 `pendingCloses`）：关闭的宣称提出之后，又写入 500 条以上事件还没有判的，页面会把它写成“可以关闭”。真实台账中最长隔 332 条，还没有碰到；同一天里最忙时 500 条只有约 3 小时。 | 让投影或实时答复带上还没有判的关闭宣称，页面不再从最近事件推；做到之前，最近事件不含该任务开工以来的全部时不写“可以关闭”。加一例隔 500 条以上的用例。由下一个改 `atlas/src/board/` 的任务承接。 | — |
| DD-574 | 2026-12-24 | OPEN | koine/0.4/A01/T01 批 2 复核 1（koine#1939） | （中）不在活动位上的任务，“能做的任务里排第几”（`atlas/shared/ledger/next.ts` 的 `rank`）只数推进队列中能做的任务，不数另行指定（`slot.assign`）占去的活动位。指定的任务在队列中排得靠后时，名次会小于活动位数：kalyx/0.3/F05/T04 显示“排第 5”，而 9 个活动位都占着，读的人会以为该轮到它。同一字段的注释写“N + 1 是下一个”，这时不成立。活动位的分配本身没有错，只是名次的说法。 | 名次把占着活动位的任务先数进去（或另给一个“前面还有几个”的数），注释与说明同改，加一例有指定任务的用例。由下一个改 `atlas/shared/ledger/next.ts` 的任务承接。 | — |
| DD-576 | 2026-12-26 | OPEN | `koine/0.4/C00/T00` 开工记录的清单（koine#2019），`progress/data/koine-0.4/c00-t00-places.tsv` 中“不改，登发现”的 9 行 | （低）kamp 接入台账之后，任务行所列各页之外还有几处说法变得不对，都不改行为。(1) 第 1 批合并即不对：`koine@d8136c55a:atlas/README.md:1318`、`koine@d8136c55a:atlas/ci/ledger-refs.ts:29` 与 `koine@d8136c55a:atlas/ci/ledger-refs.ts:120` 的注释、`koine@d8136c55a:atlas/tests/ci/ledger-refs.test.ts:325` 的用例名，都举 kamp 作没有行的项目。(2) 切换之后不对：`koine@d8136c55a:tools/skills/koine-plan-change/SKILL.md:17` 与 `koine@d8136c55a:tools/skills/koine-record/SKILL.md:12` 举 kamp 的“活动位核对”作未切换项目的例子；`koine@d8136c55a:docs/governance/metadata.md:692` 只写 krino 回退时 ADR 号由谁领，没有 kamp，`koine-plan-change` 第 15 步同；`koine@d8136c55a:plans/kamp-target-scope.md:861` 与 `koine@d8136c55a:docs/research/kamp-target/z-engineering.md:988`、`koine@d8136c55a:docs/research/kamp-target/z-engineering.md:2179` 仍写以后切换。 | `atlas/` 的几处改成不点名；两个 skill 去掉例子；规则页“下限”一条改成“五个项目之外的项目”。由下一个改这些页的任务顺带做；kamp 的两页由 kamp 的项目会话改。；补记（2026-12-26，koine#2033）：复核时又看到三处，都不在清单里，也不改行为：`koine@ff79f2af:docs/proposals/kamp-boundary.md:13` 与 `koine@ff79f2af:docs/research/kamp-target/z-engineering.md:579` 仍写 ADR 的号由 koine 的会话代领，切换之后由 kamp 自己领；`koine@ff79f2af:plans/kamp.md:93` 写 koine 的 PR 在 `worktrees/koine/<主题>` 中写，切换之后目录名要以 `kamp-` 开头，不然台账会把它认作 koine 而拒收。三处都由 kamp 的项目会话改。 | — |
| DD-577 | 2026-12-26 | OPEN | `koine/0.4/C00/T00` 开工时的试撤（koine@de202a09d） | （低）koine#1693 之后，项目回退之前要先撤回它（`atlas/README.md` 的 Rollback 一节），而它已不能直接撤回：有 5 个文件冲突（`atlas/extractor/join.ts`、`atlas/tests/ledger/origins.test.ts`、`docs/governance/metadata.md`、`docs/governance/tracking.md`、`progress/data/koine-0.3/README.md`），另有两个测试（`koine@d8136c55a:atlas/tests/join/registers.test.ts:408`、`koine@d8136c55a:atlas/tests/join/assignees.test.ts:315`）写了撤回之后不存在的字段，不改就过不了类型检查。回退本来就急，到时现解容易出错。只在有项目回退时才碰到。 | 解法写成可重放的脚本（项目组工件目录 `koine/0.4-c00-t00/scripts/revert-1693.py`），由本任务的回退预演验证，写进关闭记录。main 又改到这几个文件时脚本会停下，要照着重解。各项目的回退窗口都过了，就不再需要。 | `koine/0.4/C00/T00` |
| DD-578 | 2026-12-26 | OPEN | `koine/0.4/C00/T00` 切换演练的第 5 份（koine#2033） | （中）私有项目打第一个检查点标签时，那个 PR 一定过不了作业 `extractor`：检查点记录要写 `kamp@<提交>`，而 CI 不克隆私有的 kamp 仓库，抽取器于是报一条没有登记的 `join-dangling-ref`（`record.commit`）。与切换到台账无关。不能提前登记：登记了而没有出现的警告也不通过。kamp 打 `v0.1.0` 时会碰到，kyklo 同样。 | 打标签的那个 PR 同时在 `extractor-warnings.tsv` 加一行，挂本条的号；改这个文件会让该 PR 跑全套检查。长远的办法是抽取器对没有克隆的仓库不报这一条，由以后改抽取器的任务定。 | — |
| DD-579 | 2026-12-26 | OPEN | `koine/0.4/C00/T00` 的正式演练（koine#2033） | （中）导入的决定在切换之后更正登记（`decision.open` 带 `corrects`），新的题面与选项不显示：渲染页的那一行仍照导入时的格写（`koine@ff79f2af:atlas/ledger/import/render.ts:292`），站点读的是同一份行。更正只有 `tasks` 与 `criteria` 生效，新文字只在事件里看得到，写入时也没有提示。演练中看到：测试台账里更正 OD-W05 之后，渲染页仍是原来的题面。kamp 的 OD-W05 切换之后就会这样；它的原文没有错，不误导。已有结论的导入决定不能更正登记，不受影响。 | 改渲染：导入的决定有更正登记时，题面与选项取更正的；或在规则页写明更正不改显示。 | — |
| DD-580 | 2026-12-26 | OPEN | `koine/0.4/C00/T00` 的正式演练（koine#2033） | （中）台账快照 T57 的 `recorded_in`（决定记在哪）对 kamp 的 OD-W01–OD-W04 为空，照规则应为 `docs/decisions/0116-kamp-project.md`：它的 `concludes` 列了这四条。原因是从代码推出来的，没有重现：立项提交 `koine@ff55802f` 同时加了 kamp 的决定字母与 ADR-0116，当时装的代理照旧的键表读，认不出这四个号；读法已由 `koine@69bcc824` 改好，现装的 `koine@8fe10076` 含它，但走过的提交不重读，所以一直空着。页面与站点不丢内容：导入的“记入”一格原样保留，切换前后的投影没有因此不同；空着的只有快照这一列。 | 下一次重装台账代理时补读，或给一条补记的办法。 | — |
| DD-581 | 2026-12-26 | OPEN | `koine/0.4/C00/T00` 的正式演练（koine#2033） | （中）`koine@ff79f2af:atlas/tests/ci/checkout-readers.test.ts:46` 的用例在一个循环里对名单中的每份文件重扫一遍 `atlas/`，本来就长，机器一慢就超过统一的 60 秒时限（`koine@ff79f2af:atlas/vitest.config.ts:21`）。kamp 切换演练的第 5 份头一次因此没有通过：它跑了 72,267 毫秒，那时本机内存换页很重；同一例在第 6 份里跑了 27,006 毫秒，通过。同一文件里核对模块名单的一例（`the module list without one row…`）也是这样的循环，在第 6 份里跑了 35,389 毫秒。没有断言不对。 | 把循环拆成逐份的用例，或给这两例单独的时限。 | — |

### 已处置

| 编号 | 日期 | 状态 | 来源 | 发现 | 建议归属 | 承接任务 |
| --- | --- | --- | --- | --- | --- | --- |
| DD-525 | 2026-12-23 | RESOLVED | koine 0.4 实例化的发现复核（koine#1758）；2026-12-24T04:13Z 起的台账复核以 1 退出 | （中）台账复核误报：一份记录把同一条发现同时写在 absorbs 与 resolves 时，对账器写出两条确认，而复核（`koine@32510f131:atlas/ledger/review/review.ts:199`，notCarried）按编号与宣称的种类只取第一条来比，第二条对不上，报 ledger-review-reread。先例是 krino/0.1/H00/T01 的单份记录（FD-05、FD-11）；以后凡是纳入并处置同一条发现的单份记录都会触发，GitHub 上每 6 小时一次的 ledger-review 随之变红 | notCarried 在同一编号、同一种类的全部宣称中找相符的一条，都不相符才报；加一例修复前失败的用例。由 koine/0.4/A00/T00 的第一个 PR 做（D4） | `koine/0.4/A00/T00` |
| DD-526 | 2026-12-23 | RESOLVED | koine 0.4 实例化的发现复核（koine#1758）；2026-12-17 试跑归档时看到 | （低）归档工具把整份写成一行的 JSON 判为引用的 SHA 不在：引用扫描按行收 64 位的 SHA（`koine@32510f131:tools/archive-offload/archive-offload.py:1907` 的 line_shas），一行 JSON 中凡与该批次无关的 SHA 也算作这一行所引，因而报 cited_sha_missing、扣下整批 | 先把单行的 JSON 解码成逻辑行再判，所认的引用不变；加一例修复前失败的回归。由 koine/0.4/A05/T06 第 1 批做（D1）；开工时另看一眼工作树名只看两层的缺口，要改的一并登记 | `koine/0.4/A05/T06` |
| DD-527 | 2026-12-24 | RESOLVED | kosmo 的项目会话 2026-12-24T10:1xZ 的询问（kosmo/0.3/F02/T03 的批 3，kosmo#152）；koine 的项目会话答复 | （中）规则没有写明，下一批的草稿 PR 能不能在开批之前送审。跟踪约定“一份记录合并后再开下一批”只讲开批，文档元数据的“批内阶段”只允许给已开的批写审查阶段；几个 PR 叠着开成草稿时，会话会各自理解。项目会话答的读法：代码可以先写、推草稿 PR、看 CI，审查等开批之后才派；已经派出的算进那一批的轮次与代理数，开批之后补写派出与收回，实际时刻写进批次记录 | 在跟踪约定这一条补一句，写明上面的读法。改之前征询各项目，一并考虑 kosmo 提的例外：上一批的实现 PR 已合并、只剩记录 PR 时，可以先审紧接着的下一批（不隔批）；轮次、代理数与评审级照那一批算，派出时记下提交，开批之后补写台账，或让 batch.phase 能写给下一批的审查 | — |
| DD-528 | 2026-12-24 | RESOLVED | koine 0.4 项目会话写台账（2026-12-24T07:00Z–09:36Z，本机负载 100–340） | （中）台账代理认写入者的工作目录时，辅助程序 5 秒没有应答即拒绝（peer-cwd）。本机负载高、换页多时，同一条事件连续几十次被拒，会话只能反复重跑预演；拒绝与真正认不出目录的情形用同一个代码，重试脚本分不开 | 辅助程序超时另给一个可重试的代码，或在代理一侧等得久一些、重问一次；写入工具遇到它自动重试。可并入 koine/0.4/A00/T00 批 4 的“答得及”，或另归一处 | `koine/0.4/A05/T01` |
| DD-529 | 2026-12-24 | RESOLVED | `koine/0.4/A05/T02` 的核对 1（koine#1773）与单份记录的复核（koine#1782） | （中）`ledger:rollback`（`atlas/ledger/rollback/main.ts`）与 `ledger:rebuild`（`atlas/ledger/rebuild.ts`）以检出的项目键表严格重放台账的事件。工作区还没有合进某个项目的立项 PR，而台账里已有它的任务事件时，两个命令都停在一句 `TypeError`，看不出原因。抽取器与 CI 的台账引用核对原来也这样，koine#1773 已改好；回退照例从新的 main 开分支，重建平时指明代理的克隆，所以很少碰到（读代码得出，没有运行） | 两处改用 `replayExport`（`atlas/ledger/spec-json.ts`），各加一个用例：导出里有键表没有的项目的任务事件 | `koine/0.4/A05/T01` |
| DD-530 | 2026-12-24 | RESOLVED | `koine/0.4/A00/T00` 批 1 写作者（koine#1781） | （中）对账器一轮中没有接住的异常没有警报：koine@32510f13:atlas/ledger/reconcile/reconcile.ts:517 写事件的一步（算事件或发送时抛出）不在 try 里，抛到 koine@32510f13:atlas/ledger/agent/main.ts 后只写一行日志，status 的对账器一格没有警报，每轮照样重来。与 DD-471 同类，那一条只管镜像。读代码得出，没有实测。 | 同镜像一样在 tick 接住，报警 unexpected（文字带正在读的提交），往前走了就清除；一例单元测试。由下一个改 reconcile.ts 的任务承接。 | `koine/0.4/A05/T01` |
| DD-531 | 2026-12-24 | RESOLVED | `koine/0.4/A00/T00` 批 1 写作者（koine#1781） | （中）代理与导出在时限杀掉 git fetch 时只杀 git，它起的 ssh 或远端助手要等自己退出，每次停住的 fetch 留一个。原来就如此；读取本身 5 秒内返回并报错。 | 起 git 时另开进程组，到时限杀整组。 | `koine/0.4/A05/T01` |
| DD-532 | 2026-12-24 | RESOLVED | `koine/0.4/G00/T01` 批 2（会话读代码得出） | （中）`id.void` 的守卫只认标签为 `v<阶段>.0` 的检查点记录（`koine@3f8ae375e:atlas/ledger/plan.ts:207`），而规则写的是“阶段门的关闭记录合并之后”（`koine@3f8ae375e:docs/governance/metadata.md:617`）。不设检查点的项目（现为 kyto）过了阶段门之后，守卫仍答 `void-too-early`，未用的号作废不了。影响小：号可以留到下一版接着用。与 DD-480 第 (1) 条同一处，那一条只改规则页的写法。没有实测。 | 守卫另认该阶段的阶段门关闭记录；加一个不设检查点的项目的用例。由下一个改 `atlas/ledger/plan.ts` 的任务承接。 | `koine/0.4/A05/T01` |
| DD-533 | 2026-12-24 | RESOLVED | `koine/0.4/A05/T03` 批 1 复核第 1 轮 R1-5；`koine/0.4/A00/T00` 批 2 写作者（koine#1814） | （中）`id verify` 报真撞号时，建议的号取 git 上的最大号加 1（`koine@4591ea414:atlas/ledger/write/numbers.ts`），可能是台账已经用过或租出的。计划与规格页里写作例子的四位号也被它当成真号：0.4 阶段计划中 `koine/0.4/A00/T00` 一行与 metadata.md“引用的写法”的例格各有发现与决定的四位例号，那时会建议取例号的下一个；koine 若回退再重新导入，这两个前缀的下限也会成为例号。平时不受影响：取号走台账的租约。 | 已切换到台账的项目改说以 `take <前缀> --write` 取号，不读 git 上最大的号；回退之前先看导入算出的下限。由下一个改 `atlas/ledger/write` 的任务承接。 | `koine/0.4/A05/T01` |
| DD-535 | 2026-12-24 | RESOLVED | `koine/0.4/A05/T03` 批 1（koine#1776） | （中）台账代理没能读预演（如 `peer-cwd`）时，`record new` 说成“a claim of the record is refused by the guards”（`koine@4591ea414:atlas/ledger/write/record.ts:701`）；带 `--json` 时标准错误里没有真正的原因，只在 JSON 的 `code` 与 `reason` 里。 | 照 `main.ts` 的 report 把 `code` 与 `reason` 说出来，与守卫的拒绝分开。由下一个改 `atlas/ledger/write` 的任务承接。 | `koine/0.4/A05/T01` |
| DD-537 | 2026-12-24 | RESOLVED | `koine/0.4/A00/T00` 批 2 写作者（koine#1814） | （中）已知引文清单的 `dd` 列把发现前缀写死为 KD、CD、UD、MD、DD（`koine@10956a644:atlas/extractor/sources/citations.ts:57`），不认 kamp 的 WD 与 krino 的 FD，也不随项目键表增加。清单里现在只有 DD 的号，所以还没有误报。 | 前缀改从项目键表取，与别处一致；加 WD、FD 各一例。由下一个改 `citations.ts` 的任务承接。 | `koine/0.4/A05/T05` |
| DD-538 | 2026-12-24 | RESOLVED | `koine/0.4/G00/T00` 批 1（处置 DD-219、DD-276 时留下的代码一侧） | （中）`koine/0.4/G00/T00` 批 1 把链深上限写进各交付计划“护栏”一节末尾的小表，把“依赖列能不能写别的项目的编号”写进项目键表的最后一列；抽取器还没有改读这两处：链深上限仍从护栏 9 的句子里读（`koine@4aabea62d:atlas/extractor/sources/stages.ts:118`、`:685–690`），缺省写死在 `:138–144`，其中 kyto 为 4，与现行的 5 不同；能写别的项目的名单写死在 `koine@4aabea62d:atlas/extractor/lib/projects.ts:40`。小表与句子的数、键表与名单不一致时，没有检查报错 | 抽取器改读小表与键表的新列，同时核对护栏 9 的数与小表相同、不同即报错（kalyx 的答复）；再删去写死的缺省与名单，并从七份护栏 9 的句子里删去那个数，讲怎样计链深的话留着。规格的两处新写法照文档元数据的表类型读。由预留行 koine/0.4/A05/T00 做 | `koine/0.4/A05/T00` |
| DD-540 | 2026-12-24 | RESOLVED | koine/0.4/A05/T03 批 2 复核第 1 轮（koine#1844） | （中）回答文件的键表没有地方写“这一题属于哪个任务”：`task` 只写一个主任务，其余只能写进 `context` 的叙述，程序读不出。kalyx 有 18 份回答文件因此不写顶层 `task`，改在每题里写 `tasks`；另有 11 份（kalyx 5、kosmo 6）把顶层 `task` 写成列表。 | 键表给 `answers` 的每一项加选填的 `tasks`（列表）；现在这样写也不会被拒，只是没有写明。由下一个改 `docs/governance/metadata.md`“负责人的回答文件”一节的任务承接。 | — |
| DD-541 | 2026-12-24 | RESOLVED | koine/0.4/A05/T03 批 2 复核第 1 轮（koine#1844） | （中）核对回答文件时，`source` 只要是对象就算转换出的文件，连空对象也算，其后各处的 `原文无` 都放行（`atlas/ledger/import/answers.ts` 的 `nonconformance`）；规格写的是 `source` 有 `path`、`locator`、`sha256` 三个键，而且只给 0.3 转换出的文件用。会话新写的文件加一个空的 `source` 就能绕过核对。旧有的读法，koine/0.4/A05/T03 批 2 没有动。 | 改为三个键齐全才算转换出的文件；先用台账所引的文件核一遍，判断不变的才改。由下一个改 `atlas/ledger/import/answers.ts` 的任务承接。 | `koine/0.4/A05/T01` |
| DD-543 | 2026-12-24 | RESOLVED | koine/0.4/A05/T04 批 1 核对 1（koine#1825） | （中）时间线页的历史面板（koine@cd2f1c4f5:atlas/src/views/timeline/EntityTimeline.tsx:257、315）对任务与里程碑拿计划页去解析说明文字的链接，而说明是状态页那一行的格子：真实数据包（koine@04189a81d）上 1,862 个相对链接坏 1,624 个，改从该版本的状态页解析后只坏 1 个；标着“当时的状态页”的链接打开的也是计划页，其中任务 396 步、里程碑 98 步所指的文件在那个提交上不存在。任务页的“状态史”另传状态页，没有这个问题。原有的毛病，不是该 PR 带入的。 | 任务与里程碑也按状态页解析（该版本的 `statusPage`，或把 `statusPageAt` 用到它们身上），与发现、决定同一处。由下一个改时间线页的任务承接。 | `koine/0.4/A01/T02` |
| DD-545 | 2026-12-24 | RESOLVED | koine/0.4/A00/T00 批 3 写作者（koine#1822） | （中）上传端口上，等 `/api/ledger/wait` 的一方断开时，服务端写答案得到连接错误，没有人接，标准库往日志里打一段回溯（koine@79adcfcc:atlas/deploy/atlas_server/server.py 的 `make_upload_handler`；页面端口的处理器自己接了 `BrokenPipeError` 与 `ConnectionResetError`，这里没有）。不影响别的请求与台账，只是日志里多出像出错的回溯，台账代理每次重启都可能有一段。 | 照页面端口的 `handle()` 接住这两种错误，加一例。由下一个改 server.py 的任务承接。 | `koine/0.4/A05/T01` |
| DD-546 | 2026-12-24 | RESOLVED | koine/0.4/A00/T00 批 1、批 2 的记录合并之后 | （中）记录合并之后，`batch.open` 最多要等 5 分钟才写得成，之前报 `record-unmerged`：台账代理每 5 分钟才重读一次 main 上的计划与记录（koine@79adcfcc:atlas/ledger/agent/main.ts 的 `followMain`，`fetchMinutes` 默认 5），守卫看的是那一份。本任务的两次开批都遇到。不写错东西，只是多等一轮，报文也看不出是代理还没读到。 | 入站的叫醒（koine/0.4/A00/T00 批 4）听到 main 有新提交时，连同这一份一起重读；或报文写明代理读的是哪个提交。 | `koine/0.4/A05/T01` |
| DD-547 | 2026-12-24 | RESOLVED | koine#1870 的审查第 1 轮（R1-1） | （中）回答文件的顶层 `task` 写成列表时，写入工具拒绝转录并提示“further tasks go into `context`”（koine@d2c5b3bbf:atlas/ledger/write/forms.ts 的 `ASKED`，用例 atlas/tests/ledger/write.test.ts）。koine#1870 把规则改为：各题所涉的任务写进该题的 `tasks`。照提示改的会话会写回旧写法。不写错台账。 | 提示改为 one task id as text, the main one, or "-" for none; the tasks a question concerns go into that item's `tasks`；用例同改。改好之前以 docs/governance/metadata.md 的键表为准。 | `koine/0.4/A05/T01` |
| DD-548 | 2026-12-24 | RESOLVED | kyto 项目会话 2026-12-24 的告知 | （中）评审级里“另加 1 次复核”在记录的 `reviews` 里记哪种 `role`，两份 ADR 相反：ADR-0081 附表 A 的 kyto 一行（docs/decisions/0081-koine-record-fields.md）把级 1、级 2 与电气设计源的复核列在 `verify` 一栏，docs/governance/metadata.md 讲 `reviews` 的一段指向这张表；ADR-0084 决策 4（负责人答，kyto-154）把同一次复核定为 `role: review`，受它的决策 11 约束，文中没有提附表 A。kyto 0.2 已合并的三份批次记录照附表 A 写了 `verify`。 | 以后定的 ADR-0084 决策 4 为准：附表 A 加注记，metadata.md 那一段补一句；已合并的记录不改。kyto 从此照决策 4 写（`role: review`、`round` 取末轮、`lens: recheck`）。 | — |
| DD-549 | 2026-12-24 | RESOLVED | koine 0.4 项目会话 2026-12-24 查台账代理占内存（项目组工件目录 `koine/0.4-line/agent-mem-result.json`） | （中）台账代理每小时自检一次，期间占用数（top 的 MEM，含压缩与换出）约 1.6–1.76 GB，平时 0.4–0.8 GB；这一次用 12.6 分钟 CPU、约 24 分钟（本机，koine@05a8872e，约 645 个 main 提交）。原因：（1）`GitTree.all()` 从整份 `git ls-tree -r` 输出里切出 blob 号当缓存的键（koine@d2c5b3bb:atlas/ledger/import/tree.ts:142），V8 的切片留住整份输出，每个带新记录的提交多留约 0.48 MB，缓存只按条数封顶，两份实例合计估每天涨 130–170 MB；（2）自检从导入点起重算全部提交，每个提交重新解析一次 metadata.md（koine@d2c5b3bb:atlas/ledger/plan.ts:157），解析时事件循环停住，别的请求等着；（3）自检没有防重入（koine@d2c5b3bb:atlas/ledger/reconcile/reconcile.ts:699），照近两天的提交速度约 5–7 天后一次会超过一小时、与下一次并行。没有看到算错或丢事件。 | （1）存进映射前把 blob 号复制成独立字符串（1 行，加注释说明为什么）；（2）表规格按 metadata.md 的 blob 记住上一份（约 4 行；独立核过 45 个提交，读出的计划逐字节相同，读计划的 CPU 降约 79%）；（3）自检加忙标记（2–3 行）。赶在第一次重装定最终提交之前合并。plist 不加堆上限。 | `koine/0.4/A00/T00` |
| DD-553 | 2026-12-24 | RESOLVED | koine/0.4/A05/T06 开工前的核查（git ls-remote 与读代码） | （高）归档工具删除前的核对与 audit --citations 都把引用扫描的每条错误算作问题（koine@82fd206ba:tools/archive-offload/archive-offload.py:3234–3235、4424–4429），而主 checkout 中冻结的 kyma 的远端仓库已不存在，每次扫描都记一条 fetch 失败（2026-12-17 的两次 plan 已有这条警告）：删除步一定停下，audit --citations 一定报错，koine/0.4/A05/T06 的 D4 做不成 | 配置里列出远端已不在的仓库，只扫本机已有的 origin/main、不去取；没有列出的取不到照旧算错；加回归。照 TS-08 的例外由 koine/0.4/A05/T06 第 1 批修 | `koine/0.4/A05/T06` |
| DD-554 | 2026-12-24 | RESOLVED | koine/0.4/A05/T06 开工前的核查（读代码） | （中）归档工具的 restore 从批次目录里的收据与索引读（koine@82fd206ba:tools/archive-offload/archive-offload.py:3561–3576），这两份要到 run --approval 写留存说明时才有；安装步骤第 5 节第 1 条却把 restore --all --dest 与整树比对排在批准与留存说明之前，照做会报错 | 次序改为：批准、写留存说明（--until stub，不删）、整批恢复并比对、负责人看留存说明、再删。照 TS-08 的例外由 koine/0.4/A05/T06 第 1 批改 | `koine/0.4/A05/T06` |
| DD-569 | 2026-12-24 | RESOLVED | koine 项目会话，换镜像之后重新起推送程序时 | （中）推送程序被 `launchctl bootout` 停下时，正在跑的 `git checkout` 随进程组一起被杀，在它自己的生成器检出里留下空的 `.git/index.lock`；以后每一轮都在 `checkout` 这一步以 128 退出，不会自己恢复，网站停在旧数据（koine@371bfdf28:atlas/deploy/atlas_pusher/pusher.py 的检出一步）。2026-12-24T18:32:14Z 停下时留的锁，使 20:41Z 重新起来之后的第一轮在 20:43:58Z 失败。`atlas/deploy/README.md` 写了“被杀的一轮从头来过”，没有写这一种。 | 推送程序拿到自己的锁之后（此时不会有别的一轮在用），检出之前去掉自己检出与镜像里留下的 `index.lock`，记一行日志；加一例，并在 README 的停、起一段写明。由下一个改 `atlas/deploy/atlas_pusher/` 的任务承接（koine/0.4/A00/T02 正在改它）。 | `koine/0.4/A00/T02` |
| DD-575 | 2026-12-24 | RESOLVED | koine/0.4/A03/T00 批 2 复核 1 的 F11（koine#1948） | （低）同一个任务，会话停着时“会话与用量”页写“等项目会话”，总览与任务页写“你，可以开第 2 批”“你，可以关闭”或“审查代理”：前者照 A03/T00 开工记录冻结的表（第 5 条），后者照任务的下一步，两处说的“在等谁”不一样。 | 定一种说法：会话停着而任务的下一步要负责人、项目会话或审查代理时，各页写同一句；先定开批、关闭这类由项目会话做的事该不该写成“你”。 | `koine/0.4/A01/T02` |
