---
kind: maintenance
date: 2026-12-01
adrs: [ADR-0073]
---

# 2026-12-01：记录的体量上限与发现的分级（ADR-0073）

- 日期：2026-12-01（America/Los_Angeles）；负责人的要求与决定在 UTC 2026-12-02 01:18Z 至 01:30Z。
- 执行：会话 calculator-d1（不在任何线上）在 `worktrees/koine/record-size`（分支 `docs/koine-record-size`，基点 main@`036c1059`）中执行，照 `koine-plan-change` 的 ADR 一节与 ADR-0072 的线外先例；不对应任务行，不占活动位，不计入任务预算（ADR-0073 执行与证据）。
- 依据的文件：`art:` 指项目组工件目录 `artifacts/koine-data-layer-2026-12-01/`（不入库）。原话与题面以 `art:record-overhead/owner-record-overhead.json` 为准（SHA-256 `67d4727208916dd1b941d3056735d0cec59023b63b99d34a0c64bb0e04dea919`）；量值的复现脚本 `art:record-overhead/measure.sh`（SHA-256 `2a27ea5bf3670f4a0c4c16f50c037fb2e9357747b540b4e6f49d50d6d0153f00`），输出 `art:record-overhead/measure-output.txt`（SHA-256 `27918a713d322adfcd55de4f303b3831eb97199af89ea9cc2e871c7cdda30663`）。
- 检查：check-docs 与 `scripts/test_check_metadata.py`、`scripts/test_krepi_stages.py`，结果见 PR。

## 负责人的要求与决定

时刻为 UTC；“(Recommended)”是提问工具中推荐项的标记，照原样保留。

0. 01:18:53Z 原话：“那你想个办法优化流程呗，之前那个写废了的 casxi-system 库就是 Codex 永无止境的挖一个点，无止境的扩张单个任务，导致跑了 3 个账号 4 周的用量加 20 次周重置都没完成一项任务，我才设置了这么个任务系统来控制流程，而且目前也推进了一大堆任务啊，Krepi 现在每周有稳定产出，内核也完成了一半左右了”。
1. 第 1 轮（01:22:08Z 回答），第 1 题（多选）选“记录硬上限加瘦模板 (Recommended)”“S 级任务只写一份记录”“发现登记分级并移出状态页”，未选“流程改动冻结 4 周”。
2. 第 2 轮（01:24:53Z 回答）：
   - 第 1 题选“并入 0.3 数据层 (Recommended)”，说明为“不单独做……本次 ADR 只加一条过渡规则：新发现只登中、高级，低级的一行写进批次记录不进状态页”；未选“现在就做，修订 OD-D74”“先不动发现登记”。
   - 第 2 题选“线外一个 PR，按新规则吃自己的狗粮 (Recommended)”；未选“完整流程，交给 koine 线”“完整流程，本会话做”。
   - 第 3 题选“8 KB 警告，16 KB 失败”，**不是推荐项**（推荐的是“8 KB，沿用 TS-19”）；未选“12 KB”。
3. 01:25:08Z 原话：“正好我 koine 要定 0.3 的版本内容了，可以一并修了 / 等下，你问下 Atlas 多账号任务管理那个会话，它在负责 0.3 的调研”。Atlas 会话转述负责人在那边的决定：“第 1 项先落地，第 2、3 项进 0.3 (Recommended)”（`art:input-record-overhead.md` 第 3.5 节；原文以该会话为准）。
4. 第 3 轮（01:30:01Z 回答）：
   - 第 1 题选“放进第 1 项的 PR (Recommended)”（过渡规则）；未选“不放，全部等 0.3”。
   - 第 2 题选“放进一个数据文件，不计入上限 (Recommended)”；未选“整个文件都计入”“不计 YAML 头与表格”。

题面与选项说明的全文在上列 JSON 中。第 1 轮选项说明中的“304 KB”与第 2 轮选项中“中位数约 12 KB”是起草时读了未更新的工作区所致，实为 465,093 与 8,864 字节（`art:input-record-overhead.md` 第 1 节的更正）。

## 改动

ADR-0073，以及它“执行与证据”一节所列的规则页、模板、skill、两个检查脚本与测试、ADR-0071 页首的注记。`SIZE_FROM` 与 `SEVERITY_FROM` 在合并时改为合并日的次日。

## 征询与审查

送审前征询 krepi、kalyx、kosmo、kyto 与 koine 五条线；审查一轮 L1。答复与结论写进 PR。
