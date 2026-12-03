# krepi/0.1/F03 内核对象核心（新存储与事务模型，按多核设计）

[krepi 0.1 阶段：当前状态](krepi-0.1.md) 的里程碑页；里程碑行、下一步、待负责人决定与发现登记见该页。

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| krepi/0.1/F03/T00 | IN PROGRESS | NOT RUN | D2–D5 已勾选（批 1，krepi#95 `111e71c`；门 46726540537 VERIFIED，`formal scoped objects` SCOPED）；PR 用 1/8；批 2 勾 D1、D6；见 [开工](../history/krepi/2026-11-30-f03-t00-start.md)、[批 1 中的计划变更](../history/krepi/2026-12-01-f03-t00-plan-change.md)（OD-K48）、[批 1](../history/krepi/2026-12-01-f03-t00-batch1.md) |
| krepi/0.1/F03/T01 | PLANNED | NOT RUN | 队列第 54 位；交付物引用共用判据 FD（[计划变更](../history/krepi/2026-12-02-findings-cleanup-plan-change.md)） |
| krepi/0.1/F03/T02 | PLANNED | NOT RUN | 队列第 56 位；交付物引用共用判据 FD（[计划变更](../history/krepi/2026-12-02-findings-cleanup-plan-change.md)） |
| krepi/0.1/F03/T03 | PLANNED | NOT RUN | 队列第 58 位；交付物引用共用判据 FD（[计划变更](../history/krepi/2026-12-02-findings-cleanup-plan-change.md)） |
| krepi/0.1/F03/T04 | PLANNED | NOT RUN | 队列第 51 位；交付物引用共用判据 FD（[计划变更](../history/krepi/2026-12-02-findings-cleanup-plan-change.md)） |
| krepi/0.1/F03/T05 | PLANNED | NOT RUN | 队列第 45 位；交付物引用共用判据 FD（[计划变更](../history/krepi/2026-12-02-findings-cleanup-plan-change.md)） |
| krepi/0.1/F03/T06 | PLANNED | NOT RUN | 队列第 48 位；交付物引用共用判据 FD（[计划变更](../history/krepi/2026-12-02-findings-cleanup-plan-change.md)） |
| krepi/0.1/F03/T07 | COMPLETE | PASS | D1–D4 均已勾选；krepi #35 `0f2fc85`（objects，向量 36 项）、#38 `5e3c8d8`（capabilities，向量 38 项）；负责人认可 3 项偏离；KD-121、KD-124、KD-125 新登记，KD-108 改写；见 [关闭记录](../history/krepi/2026-11-10-f03-t07-close.md)、[开工记录](../history/krepi/2026-11-10-f03-t07-start.md)、[批 1](../history/krepi/2026-11-10-f03-t07-batch1.md) |
| krepi/0.1/F03/T08 | COMPLETE | PASS | D1–D5 均已勾选；krepi #41 `7c1d4bf`（scheduling）、#42 `7b131a5`（ipc-waits 与 capabilities 一格）；负责人认可 3 项偏离；KD-142–KD-144 新登记，KD-106、KD-125 已删去；见 [关闭记录](../history/krepi/2026-11-11-f03-t08-close.md)、[开工记录](../history/krepi/2026-11-10-f03-t08-start.md)、[批 1](../history/krepi/2026-11-11-f03-t08-batch1.md) |
| krepi/0.1/F03/T09 | COMPLETE | PASS | D1–D4 均已勾选；krepi #34 `dc973a0`（context）、#39 `8af7f86`（address-space，page-tables 低区池 32 张）；KD-129、KD-130 新登记，KD-103、KD-115 改写；见 [关闭记录](../history/krepi/2026-11-10-f03-t09-close.md)、[开工记录](../history/krepi/2026-11-10-f03-t09-start.md)、[批 1](../history/krepi/2026-11-10-f03-t09-batch1.md) |
| krepi/0.1/F03/T10 | PLANNED | NOT RUN | 队列第 37 位；预留行，已处置 0 项；空闲时不占活动位、不记 BLOCKED（ADR-0018） |
| krepi/0.1/F03/T11 | PLANNED | NOT RUN | 队列第 38 位；预留行，已处置 0 项；空闲时不占活动位、不记 BLOCKED（ADR-0018） |
