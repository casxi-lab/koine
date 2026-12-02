---
kind: maintenance
date: 2026-12-01
adrs: [ADR-0073]
---

# 2026-12-01：记录的体量上限与发现的分级（ADR-0073）

- 日期：2026-12-01（America/Los_Angeles）；负责人的要求与决定在 UTC 2026-12-02 01:18Z 至 02:18Z。
- 执行：会话 calculator-d1（不在任何线上）在 `worktrees/koine/record-size`（分支 `docs/koine-record-size`，基点 main@`036c1059`）中执行，照 `koine-plan-change` 的 ADR 一节与 ADR-0072 的线外先例；不对应任务行，不占活动位，不计入任务预算（ADR-0073 执行与证据）。
- 依据的文件：`art:` 指项目组工件目录 `artifacts/koine-data-layer-2026-12-01/`（不入库）。原话与题面以 `art:record-overhead/owner-record-overhead.json` 为准（SHA-256 `b6692bfb85fc305ec385acba36ee1ffbfe962856569709cc2878212f88ac0e26`）；量值的复现脚本 `art:record-overhead/measure.sh`（SHA-256 `2a27ea5bf3670f4a0c4c16f50c037fb2e9357747b540b4e6f49d50d6d0153f00`），输出 `art:record-overhead/measure-output.txt`（SHA-256 `27918a713d322adfcd55de4f303b3831eb97199af89ea9cc2e871c7cdda30663`）。
- 检查：check-docs 与 `scripts/test_check_metadata.py`、`scripts/test_krepi_stages.py`，结果见 PR。

## 负责人的要求与决定

时刻为 UTC；“(Recommended)”是提问工具中推荐项的标记，照原样保留。

0. 01:18:53Z 原话：“那你想个办法优化流程呗，之前那个写废了的 casxi-system 库就是 Codex 永无止境的挖一个点，无止境的扩张单个任务，导致跑了 3 个账号 4 周的用量加 20 次周重置都没完成一项任务，我才设置了这么个任务系统来控制流程，而且目前也推进了一大堆任务啊，Krepi 现在每周有稳定产出，内核也完成了一半左右了”。
1. 第 1 轮（01:22:08Z 回答），第 1 题（多选）选“记录硬上限加瘦模板 (Recommended)”“S 级任务只写一份记录”“发现登记分级并移出状态页”，后两项**不是推荐项**；未选“流程改动冻结 4 周”。
2. 第 2 轮（01:24:53Z 回答）：
   - 第 1 题选“并入 0.3 数据层 (Recommended)”，说明为“不单独做……本次 ADR 只加一条过渡规则：新发现只登中、高级，低级的一行写进批次记录不进状态页”；未选“现在就做，修订 OD-D74”“先不动发现登记”。
   - 第 2 题选“线外一个 PR，按新规则吃自己的狗粮 (Recommended)”；未选“完整流程，交给 koine 线”“完整流程，本会话做”。
   - 第 3 题选“8 KB 警告，16 KB 失败”，**不是推荐项**（推荐的是“8 KB，沿用 TS-19”）；未选“12 KB”。
3. 01:25:08Z 原话：“正好我 koine 要定 0.3 的版本内容了，可以一并修了 / 等下，你问下 Atlas 多账号任务管理那个会话，它在负责 0.3 的调研”。Atlas 会话转述负责人在那边的决定：“第 1 项先落地，第 2、3 项进 0.3 (Recommended)”（`art:input-record-overhead.md` 第 3.5 节；原文以该会话为准）。
4. 第 3 轮（01:30:01Z 回答）：
   - 第 1 题选“放进第 1 项的 PR (Recommended)”（过渡规则）；未选“不放，全部等 0.3”。
   - 第 2 题选“放进一个数据文件，不计入上限 (Recommended)”；未选“整个文件都计入”“不计 YAML 头与表格”。

5. 第 4 轮（02:18:13Z 回答）：第 1 题选“合并日的次日”，**不是推荐项**（推荐的是“固定为 12-03”，与各线按 12-03 的安排一致）；第 2 题选“批准，CI 通过后由你合并 (Recommended)”，未选“先不合，我要先看 PR”。

题面与选项说明的全文在上列 JSON 中。第 1 轮选项说明中的“304 KB”与第 2 轮选项中“中位数约 12 KB”是起草时读了未更新的工作区所致，实为 465,093 与 8,864 字节（`art:input-record-overhead.md` 第 1 节的更正）。

## 改动

ADR-0073，以及它“执行与证据”一节所列的规则页、模板、skill、两个检查脚本与测试、ADR-0016 与 ADR-0071 页首的注记。`SIZE_FROM` 与 `SEVERITY_FROM` 为合并日（2026-12-01）的次日 2026-12-02（第 4 轮第 1 题）；合并前已告知 koine 线与 krepi 线它们 12-02 的记录要照新规则写。

## 征询与审查

- 征询（在 `2db2f4bc` 上）：五条线都无异议，答复全文在 `art:record-overhead/consult-replies.md`（SHA-256 `24b8c7fbe216db6d5eae6373425ccd199cddd5c09f99b9274249c24082f824ec`）。采纳：运行编号与用时等照判据写的例外（kalyx、kosmo、kyto），三份计划“新发现进发现登记”指高、中两级（kalyx、kosmo），低级界定得窄（kalyx），长表含逐条读法与停止条件、日期按 America/Los_Angeles、KD-234 已处置不改（krepi）。
- 审查一轮 L1，两名未参与编写的代理，都对准 `83a33296`，报告在 `art:record-overhead/review-rules-83a33296.md` 与 `review-code-83a33296.md`，都是“改正之后通过”。代码视角必改 1 条（无效日期使 check-docs 崩溃）与建议 S1、S3–S7 采纳，S2 不改（那两种记录本来就报错），S8 写进 ADR 的代价。规则视角必改 9 条：第 1、3–9 条采纳；第 2 条（按 ADR-0054 决策 2 的例外登 OD-D）不采纳，本 PR 不走该例外，是负责人直接决定的 TS 条文，被改页面所属各线已同意，理由写进 ADR 的“关系”一条。建议中采纳：TS-08 写生效、复核条件第 2 条改写、规则只留 TS-19 与文档元数据两处、低级漂移在 0.3 之前不进任务、抽取器 warning 的发现至少为中、决策 5 标负责人已定、执行一节写 PR 号。
- 改正在 `893b1398`，同一两名审查者复核：代码视角“通过”，两条建议（日期格的规则写进文档元数据、只认 ASCII 数字）采纳；规则视角“改正之后通过”，认可第 2 条的不采纳，两处小必改（锚点、决策 8 末句的标签）与三条建议（检查清单、数据文件列进 `context`、本条）采纳，不再开一轮。报告在 `art:record-overhead/review-*-893b1398.md`。
