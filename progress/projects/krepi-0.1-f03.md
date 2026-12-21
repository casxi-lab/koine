# krepi/0.1/F03 内核对象核心（新存储与事务模型，按多核设计）

[krepi 0.1 阶段：当前状态](krepi-0.1.md) 的里程碑页；里程碑行、下一步、待负责人决定与发现登记见该页。

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| krepi/0.1/F03/T00 | COMPLETE | PASS | D1–D6 均已勾选；krepi #95 `111e71c`、#101 `b36da77`、#103 `77b1360`（PR 3/8）；FT23 上板 3/3，整份清单 PASS，作证据；KD-336、KD-337 新登记；见 [关闭记录](../history/krepi/2026-12-03-f03-t00-close.md)、[开工记录](../history/krepi/2026-11-30-f03-t00-start.md)、[批 3 中变更](../history/krepi/2026-12-03-f03-t00-b3-plan-change.md) |
| krepi/0.1/F03/T01 | IN PROGRESS | NOT RUN | 批 1–3 不勾判据（krepi#125 objects 源码与豁免，krepi#128 objects 陈述，krepi#129 objects 证明、撤豁免）；下一批批 4，表与 7 个入口；KD-383–KD-385、KD-390 新登记；见 [开工记录](../history/krepi/2026-12-19-f03-t01-start.md)、[计划变更记录](../history/krepi/2026-12-19-f03-t01-plan-change.md)、[批 3 记录](../history/krepi/2026-12-21-f03-t01-batch3.md) |
| krepi/0.1/F03/T02 | PLANNED | NOT RUN | 交付物引用共用判据 FD（[计划变更](../history/krepi/2026-12-02-findings-cleanup-plan-change.md)） |
| krepi/0.1/F03/T03 | PLANNED | NOT RUN | 交付物引用共用判据 FD（[计划变更](../history/krepi/2026-12-02-findings-cleanup-plan-change.md)） |
| krepi/0.1/F03/T04 | IN PROGRESS | NOT RUN | 批 1 勾 D5（krepi#124）、批 2 勾 D4（krepi#127）；D1 10/11、D6 17/19；下一批批 3，勾 D1、D2、D3、D6；KD-386–KD-389 新登记；见 [开工记录](../history/krepi/2026-12-19-f03-t04-start.md)、[批 2 记录](../history/krepi/2026-12-20-f03-t04-batch2.md)、[批 3 前的计划变更](../history/krepi/2026-12-21-f03-t04-b3-plan-change.md) |
| krepi/0.1/F03/T05 | COMPLETE | PASS | D1–D6 均已勾选；krepi#110 `a92d8fb`、krepi#112 `dd66251`、krepi#114 `9d286b4`（PR 3/4）；新登 KD-348、KD-353–KD-359、KD-363；见 [关闭记录](../history/krepi/2026-12-12-f03-t05-close.md)、[开工记录](../history/krepi/2026-12-11-f03-t05-start.md)、[批 3 中的计划变更](../history/krepi/2026-12-12-f03-t05-b3-qemu-plan-change.md) |
| krepi/0.1/F03/T06 | COMPLETE | PASS | D1–D6 均已勾选；krepi#116 `c2e2c86`、krepi#117 `d6f9a24`、krepi#118 `42f3de6`（PR 3/4）；KD-110 纳入；OD-K75–OD-K78；新登 KD-366–KD-373；见 [关闭记录](../history/krepi/2026-12-14-f03-t06-close.md)、[开工记录](../history/krepi/2026-12-13-f03-t06-start.md)、[批 2](../history/krepi/2026-12-13-f03-t06-batch2.md) |
| krepi/0.1/F03/T07 | COMPLETE | PASS | D1–D4 均已勾选；krepi #35 `0f2fc85`（objects，向量 36 项）、#38 `5e3c8d8`（capabilities，向量 38 项）；负责人认可 3 项偏离；KD-121、KD-124、KD-125 新登记，KD-108 改写；见 [关闭记录](../history/krepi/2026-11-10-f03-t07-close.md)、[开工记录](../history/krepi/2026-11-10-f03-t07-start.md)、[批 1](../history/krepi/2026-11-10-f03-t07-batch1.md) |
| krepi/0.1/F03/T08 | COMPLETE | PASS | D1–D5 均已勾选；krepi #41 `7c1d4bf`（scheduling）、#42 `7b131a5`（ipc-waits 与 capabilities 一格）；负责人认可 3 项偏离；KD-142–KD-144 新登记，KD-106、KD-125 已删去；见 [关闭记录](../history/krepi/2026-11-11-f03-t08-close.md)、[开工记录](../history/krepi/2026-11-10-f03-t08-start.md)、[批 1](../history/krepi/2026-11-11-f03-t08-batch1.md) |
| krepi/0.1/F03/T09 | COMPLETE | PASS | D1–D4 均已勾选；krepi #34 `dc973a0`（context）、#39 `8af7f86`（address-space，page-tables 低区池 32 张）；KD-129、KD-130 新登记，KD-103、KD-115 改写；见 [关闭记录](../history/krepi/2026-11-10-f03-t09-close.md)、[开工记录](../history/krepi/2026-11-10-f03-t09-start.md)、[批 1](../history/krepi/2026-11-10-f03-t09-batch1.md) |
| krepi/0.1/F03/T10 | PLANNED | NOT RUN | 预留行，已处置 0 项；空闲时不占活动位、不记 BLOCKED（ADR-0018） |
| krepi/0.1/F03/T11 | PLANNED | NOT RUN | 预留行，已处置 0 项；空闲时不占活动位、不记 BLOCKED（ADR-0018） |
