---
kind: maintenance
date: 2026-12-23
---

# 2026-12-23：工作流 `check` 的作业 `extractor` 照公式把时限提到 13 分钟

- 日期/时区：2026-12-23（America/Los_Angeles；读数与时刻写 UTC）。
- 执行：koine 0.3 项目会话派出写作，分支 `koine/maint-extractor-timeout-13`（koine#1694），基点 koine@`66cd5c23`；API 的原始答复与算法在项目组工件目录 `doc-governance-2026-11-17/koine-03/maint-extractor-13/raw/`。检查与审查写在 PR 正文。
- 依据：[`atlas/README.md`](../../../atlas/README.md#the-workflow-check)“The workflow check”的 `extractor` 一条（负责人 OD-D646，[上一次](2026-12-22-od-d646-od-d647.md)）：作业用时过自己时限的 80%，由项目会话照 [ADR-0101](../../../docs/decisions/0101-koine-check-parallel-jobs.md) 决策 6 的公式另开 PR 提时限，不再问。不对应任务行，不占活动位，不计预算。
- 过线的运行：时限 11 分钟，线为 528 s；51373938738 用 548 s，51404497936 用 554 s，51405295749 用 543 s，都在 12-23。

## 新的时限

main 最近两次完整的推送运行（19:41Z 查；秒数为作业的 `started_at` 到 `completed_at`）：

| 运行 | 提交 | `extractor`（s） |
| --- | --- | --- |
| 51417155607 | koine@`fb19db24` | 499 |
| 51419249725 | koine@`75daf720` | 341 |

499 × 1.5 = 748.5 s，合 12.5 分钟，取 **13 分钟**，不超过 20。341 s 是在快的 runner 上；再前一次 51417151761 为 495 s，换它来算也是 13。之后不随新的运行重取，同 [vitest 的先例](2026-12-22-atlas-vitest-timeout.md)：到 19:53Z 又完成的三次为 514（51420019700）、512（51420382150）、542 s（51420510337），末一次也过 528 s，单看它为 813 s，合 14 分钟；三次都没有过新的线 624 s。

改了 `.github/workflows/check.yml` 的 `timeout-minutes` 与页首注释。ADR-0101“后续变更”写着“时限随之为 11 分钟”，加半句：现行值以工作流为准。

## 复核线

- `extractor` 自己的线由 528 s 变为 624 s。墙钟的线是最大时限的 80%：最大的由 vitest 的 12 分钟变为这 13 分钟，墙钟线由 576 s 变为 624 s。vitest 各片自己的线仍为 576 s。
- 后果：koine#1528 合并后至 19:41Z 完成的 153 次推送运行，20 次过原来的线，照新线只有 3 次，都是 vitest 作业过 576 s。不再算过线的 17 次：上面三次，与只有墙钟过 576 s 的 14 次（577–600 s，最长的作业都是 vitest）。
- 本 PR 合并之前的运行仍照原来的线读；vitest 引起的，照 README“Unit test shards”由项目会话办，不在这里。

## 用时为什么变长

按 UTC 日，成功的推送运行的中位为 354（12-20）、365.5、395、456 s（12-23 至 19:41Z），几乎全加在“抽取器”一步，其中最长的是回放历史的 timeline；没有看到哪个 PR 单独使它明显变慢，main 的第一父提交同期由 1481 增到 1757。
