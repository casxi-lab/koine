---
kind: review
date: 2026-11-24
---

# krepi 每周运行记录：2026-11-23 至 2026-11-29

- 规则：[证明驱动开发规范](../../../docs/governance/proof-development.md#常设重验豁免与金丝雀)的“金丝雀与校准”一条。
- 查看者：推进 `krepi/0.1/F02/T05` 的协调会话，2026-11-25 00:45 UTC 前后查看；本周之后的查看（校准 11-25、金丝雀 11-28）追加在本记录。
- 范围：[上一份记录](2026-11-17-weekly-runs.md)最后一次查看（2026-11-21 22:30 UTC 前后）之后的全部定时运行，以只读 `gh api …/actions/workflows/<file>/runs?event=schedule` 读取：
  - 金丝雀 `formal-canary.yml`：0 次，下次为周六 2026-11-28；
  - 校准 `formal-calibration.yml`：0 次，下次为周三 2026-11-25 13:23 UTC；
  - 门的每周 fresh 运行 `formal.yml`：1 次，见下表。
- 2026-11-23 的两次金丝雀（45116399307、45127764198）是手动运行，不是定时运行，见 `krepi/0.1/V00/T13` 的[关闭记录](2026-11-22-v00-t13-close.md)（KD-251）。

## 结论与处理

| 运行 | 被测提交 | 结论（来源） | 处理 |
| --- | --- | --- | --- |
| 门的每周 fresh 运行 45503542779（2026-11-24T22:43:14Z–23:29:58Z） | main `5ffa296` | `formal merge` 记录 VERIFIED，complete，合成墙钟 2,581 s：资格 VERIFIED 2,333 s，comparator VERIFIED 215 s，合并 34 s；321 个单元都是 VERIFIED，axioms、leanchecker、comparator 三项检查都过，没有豁免；同一作业中 `formal receipt --require-fresh` 的回读判 CURRENT and fresh | 不登记，见下 |

- 这是第一次 fresh 的每周运行。合并记录的计划态陈述为 0：fdt 的 35 条由 `krepi/0.1/V01/T02` 批 2（krepi #71）证完，上一份记录所说的 82 条都已证完。之后再有任务登记计划态陈述时，每周运行回到 “CURRENT, not fresh”，读法同上一份记录。
- 合成墙钟比上一次（44178103655，1,435 s）长，主要在资格一部分（这次 2,333 s）；两部分都没有超出各自的预算（`over_seconds` 为 false），`over_80_percent` 为 false。结论是 VERIFIED，所以不重跑，也不登记发现。
- 时间：这次运行比 cron（`37 12 * * 2`）晚约 10.1 小时，略长于本库定时运行通常的 6–10 小时。

## 2026-11-26 的查看

- 查看者：推进 `krepi/0.1/V01/T01` 的协调会话（2026-11-26 接手的会话），2026-11-26 01:40 UTC 前后查看。
- 范围：2026-11-25 00:45 UTC 那次查看之后的定时运行，读法同上：
  - 金丝雀 0 次，下次为周六 2026-11-28；
  - 校准 1 次，见下表；
  - 门的每周 fresh 运行 0 次，下次为周二 2026-12-01。

| 运行 | 被测提交 | 结论（来源） | 处理 |
| --- | --- | --- | --- |
| 校准 45714811991（2026-11-25T22:37:25Z–23:05:04Z） | main `512ed1b` | `formal merge --calibration` 记录 VERIFIED，complete，合成墙钟 1,494 s：资格 VERIFIED 1,421 s，comparator VERIFIED 41 s，校准分片 VERIFIED 213 s（31 个单元 VERIFIED，目标 `calibration` 206 s，预算 3,000 s），合并 31 s；axioms、leanchecker、comparator 三项检查都过；`planned example` 作业的收据为 SCOPED（目标 `calibration-planned` 15 s，预算 1,800 s）；`calibration run` 作业对 comparator 两个负例（陈述不符、公理）的检查通过（作业日志） | 不重跑，不登记 |

- 校准 45714811991：各部分都 VERIFIED，校准目标用了预算的约 7%；计划态示例的 SCOPED 与 comparator 负例的预期失败是这一工作流的设计，不是失败。被测提交 `512ed1b` 是 `krepi/0.1/V01/T01` 批 3（krepi #73）的合并，main 上登记了 95 条计划态精化陈述，读法同上一份记录的 “not fresh”。这次运行比 cron（`23 13 * * 3`，每周三 13:23 UTC）晚约 9.2 小时，在本库定时运行通常的 6–10 小时之内。

## 2026-11-28 的查看

- 查看者：推进 `krepi/0.1/V01/T01` 的协调会话，2026-11-28 18:20 UTC 前后查看。
- 范围：2026-11-26 01:40 UTC 那次查看之后的定时运行，读法同上：
  - 金丝雀 1 次，见下表；
  - 校准 0 次，下次为周三 2026-12-02；
  - 门的每周 fresh 运行 0 次，下次为周二 2026-12-01。

| 运行 | 被测提交 | 结论（来源） | 处理 |
| --- | --- | --- | --- |
| 金丝雀 46170825683（2026-11-28T17:30:24Z–18:12:26Z） | main `bbe9351` | BROKEN at `gate`（`verdict` 作业的 `verdict.json`，SHA-256 `7d7115b1…0ec2f`）。所测工具为 Aeneas 主线 `b434e6e`、Lean v4.36.0、Charon 0.1.329 `d8d7ce8`、Rust nightly-2026-11-25（`verification/toolchain.json` 中为 Aeneas `4acbb6d`、Lean v4.35.0、Charon 0.1.312、nightly-2026-09-17）。`canary limits` 分为 qualification、lane/fdt、lane/page-tables 3 部分：资格部分的收据 REJECTED、complete，1,337.308 s，129 个单元 VERIFIED，7 个资格用例 REJECTED（`atomics`、`collection-value-instance`、`match-machine`、`match-machine-arc`、`shared-pointers`、`shared-term`、`term-layout-cut`）；两道的提取与生成定义的构建都通过，基础构建 `lake build --no-cache --wfail +Krepi` 在 krepi 自己的模块中有错误或警告（fdt 道 12 处、page-tables 道 8 处），fdt 道 147 个单元 REJECTED、page-tables 道 134 个 REJECTED，各有 1 个 NOT_RUN，审计、`leanchecker --fresh` 与 `lean --version` 都没有运行，两道的 comparator 一步以 1 结束（作业日志） | 不重跑；KD-238 补记本次，KD-187、KD-252 各补一句 |

- 金丝雀 46170825683：结论在第一个没有通过的部分（资格的门）返回。破坏与 KD-238 同类，都来自上游工具（krepi `docs/formal-upgrade.md`：金丝雀的破坏只由升级修复），比上一次（44926326363：fdt 的证明 1 处错误、3 处警告，资格用例 1 个）大；其间 main 加了两个目标的精化陈述与证明（krepi #73、#75、#81，`krepi/0.1/V01/T01` 批 3、4、6），Aeneas 主线与 Charon 也又前进了一段。逐处的位置在作业日志中没有展开，升级任务照该文档分诊；本次不登新的发现。
- 被测提交 `bbe9351` 是 `krepi/0.1/V00/T16`（krepi #84）的合并，17:00:50 进 main。它只改变异的判定，金丝雀不跑变异，资格用例与基础构建的失败与它无关；它的开工记录停止条件 7 后半（合并后的金丝雀因本任务的改动失败）不适用。
- 这是第一次有分道行的定时运行（KD-252）：`canary limits` 给出 3 部分，两道各建一次镜像并运行到基础构建，金丝雀自己的步骤（limits、镜像、填写、探针）都没有失败；两道的通过判定与 comparator 要等 KD-238 修好之后的金丝雀再确认。
- 时间：这次运行比 cron（`17 9 * * 6`，每周六 09:17 UTC）晚约 8.2 小时，在本库定时运行通常的 6–10 小时之内。同日 `krepi/0.1/V00/T16` 的校准标签运行（15:54–16:27）与计入的门（16:29–16:59）都在它开跑之前结束，`krepi/0.1/V01/T01` 临时分支上的测量运行 46174690566 在它结束之后（18:13）才发起，没有重叠。
- 制品在项目组工件目录 `artifacts/krepi/weekly/2026-11-28/canary-46170825683/`（不入库）。
