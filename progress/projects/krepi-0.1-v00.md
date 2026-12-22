# krepi/0.1/V00 证明工程、CI 门与声明

[krepi 0.1 阶段：当前状态](krepi-0.1.md) 的里程碑页；里程碑行、下一步、待负责人决定与发现登记见该页。

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| krepi/0.1/V00/T00 | COMPLETE | PASS | D1–D6 均已勾选；krepi #10、#12–#17，main `b7c2b5d`；PR 与 main 的 formal 运行均为 VERIFIED；见 [关闭记录](../history/krepi/2026-11-07-v00-t00-close.md)、[开工记录](../history/krepi/2026-11-05-v00-t00-start.md) |
| krepi/0.1/V00/T04 | PLANNED | NOT RUN | 未开工 |
| krepi/0.1/V00/T05 | COMPLETE | PASS | D1–D6 均已勾选；krepi #50 `ab35317`、#51 `437315b`、#52 `1c6cb9a`、#54 `9f41b6e`；main 的 ruleset 要求门的六个检查，探针 #53 经 GitHub 合并与本机推送都被拒；KD-187–KD-189 新登记，KD-40、KD-41、KD-117 已解决；见 [关闭记录](../history/krepi/2026-11-14-v00-t05-close.md)、[开工记录](../history/krepi/2026-11-13-v00-t05-start.md) |
| krepi/0.1/V00/T06 | COMPLETE | PASS | D1–D6 均已勾选；krepi #36 `9cc19e6`、#37 `d6eedb7`、#40 `e823ddc`；校准运行 42958986004 VERIFIED；见 [关闭记录](../history/krepi/2026-11-10-v00-t06-close.md)、[开工记录](../history/krepi/2026-11-10-v00-t06-start.md)、[批 1](../history/krepi/2026-11-10-v00-t06-batch1.md)、[批 2](../history/krepi/2026-11-10-v00-t06-batch2.md) |
| krepi/0.1/V00/T07 | COMPLETE | PASS | D1–D6 均已勾选；krepi #46 `c63f9fd`、#47 `865f0d3`、#48 `7e291ff`、#49 `1922f76`；main `7e291ff` 上的分片门 VERIFIED，W=1，效率机制不加入；KD-182 新登记，KD-118、KD-138 已解决；见 [关闭记录](../history/krepi/2026-11-13-v00-t07-close.md)、[开工记录](../history/krepi/2026-11-12-v00-t07-start.md) |
| krepi/0.1/V00/T08 | PLANNED | NOT RUN | 预留行，已处置 0 项；空闲时不占活动位、不记 BLOCKED（ADR-0018） |
| krepi/0.1/V00/T09 | COMPLETE | PASS | D1–D6 均已勾选；krepi #18–#20，main `73b8aaa`；金丝雀第一次运行 42503814963 为 PASSED；见 [关闭记录](../history/krepi/2026-11-08-v00-t09-close.md)、[开工记录](../history/krepi/2026-11-07-v00-t09-start.md) |
| krepi/0.1/V00/T10 | PLANNED | NOT RUN | 未开工 |
| krepi/0.1/V00/T11 | PLANNED | NOT RUN | 未开工 |
| krepi/0.1/V00/T12 | COMPLETE | PASS | D1–D3 均已勾选；krepi #55 `177503e`；门 43768038255 VERIFIED，main 推送的收据复核为 CURRENT；KD-188 已解决；见 [关闭记录](../history/krepi/2026-11-15-v00-t12-close.md)、[开工记录](../history/krepi/2026-11-15-v00-t12-start.md) |
| krepi/0.1/V00/T13 | COMPLETE | PASS | D1–D4 均已勾选；krepi #67 `852b53a`（PR 1/1，完整门 1/2）；门 45121110608 VERIFIED，main 推送的收据复核为 CURRENT；金丝雀 45127764198 BROKEN at gate（KD-238）；KD-186、KD-190 已解决；见 [关闭记录](../history/krepi/2026-11-22-v00-t13-close.md)、[开工记录](../history/krepi/2026-11-22-v00-t13-start.md) |
| krepi/0.1/V00/T14 | PLANNED | NOT RUN | 没有验收依赖，不在活动位，未写开工记录；承接 KD-212（koine 的 DD-22，ADR-0058 决策 3；[计划变更](../history/krepi/2026-11-19-v00-t14-plan-change.md)） |
| krepi/0.1/V00/T15 | COMPLETE | PASS | D1–D6 均已勾选；krepi #76 `978ffd8`、#77 `20113b2`、#78 `b5400c9`、#79 `d6d66bd`（PR 4/6，完整门 1/3）；门 46008509468 VERIFIED（合成墙钟 1,492.064 s），main 推送的收据复核为 CURRENT；KD-269、KD-270、KD-274 已解决；见 [关闭记录](../history/krepi/2026-11-27-v00-t15-close.md)、[开工记录](../history/krepi/2026-11-26-v00-t15-start.md) |
| krepi/0.1/V00/T16 | COMPLETE | PASS | D1–D5 均已勾选；krepi #84 `bbe9351`（PR 1/2，完整门 1/2）；校准 46162329441 清单 schema 3；门 46165437536 VERIFIED，main 推送的收据复核为 CURRENT；KD-281 已解决；见 [关闭记录](../history/krepi/2026-11-28-v00-t16-close.md)、[开工记录](../history/krepi/2026-11-28-v00-t16-start.md) |
| krepi/0.1/V00/T17 | PLANNED | NOT RUN | 文档对账，承接发现登记 21 条（OD-K56，[计划变更](../history/krepi/2026-12-02-findings-cleanup-plan-change.md)） |
| krepi/0.1/V00/T18 | PLANNED | NOT RUN | 形式化工具收尾，承接发现登记 14 条，依赖 `krepi/0.1/V00/T11`（OD-K56，[计划变更](../history/krepi/2026-12-02-findings-cleanup-plan-change.md)） |
| krepi/0.1/V00/T19 | PLANNED | NOT RUN | 在活动位，未写开工记录；修补提取工具的枚举实例重名并换镜像，承接 KD-344、KD-398（OD-K112、OD-K113，[计划变更](../history/krepi/2026-12-21-v00-t19-plan-change.md)） |
