---
kind: review
date: 2026-11-14
findings: [KD-187]
---

# krepi 每周运行记录：2026-11-09 至 2026-11-15

- 规则：[证明驱动开发规范](../../../docs/governance/proof-development.md#常设重验豁免与金丝雀)的“金丝雀与校准”一条，由 `krepi/0.1/V00/T05` 批 4 写入（[开工记录](2026-11-13-v00-t05-start.md)的决定 7）。
- 查看者：krepi 推进执行者，本次由推进 `krepi/0.1/V00/T05` 批 4 的会话于 2026-11-14 查看。
- 范围：开工记录冻结 D6 清单（2026-11-13T20:44:11Z）之后的全部定时运行，以只读 `gh api …/actions/workflows/<file>/runs?event=schedule` 读取：
  - 金丝雀 `formal-canary.yml` 1 次；
  - 校准 `formal-calibration.yml` 0 次（下次为周三 13:23 UTC）；
  - 门的每周 fresh 运行 `formal.yml` 0 次（首次定时为 2026-11-17 12:37 UTC）。
- 冻结清单中的校准 43094834663 不在本记录，补查结果写在该任务批 4 的关闭记录。

## 结论与处理

| 运行 | 被测提交 | 结论（来源） | 处理 |
| --- | --- | --- | --- |
| 金丝雀 43612028912（2026-11-14T15:47Z） | main `437315b` | `BROKEN` at `gate`（`verdict.json`） | 登记 KD-187；不重跑 |

## 分诊

按 krepi `docs/formal-upgrade.md` 的“Canary verdicts”：

- **新工具**：Aeneas 主线 `0d21a9e`，Lean v4.36.0-rc2（固定为 v4.35.0），Charon 0.1.315（固定为 0.1.312），Mathlib `9d581df`。
- **门的结论**：TOOL_FAILURE。
  - 单元 `base` 为 TOOL_FAILURE：`lake env leanchecker Krepi` 运行 65.8 s 后以 139 退出（被信号结束），标准输出与标准错误都为空；之后的 `leanchecker KrepiGen` 没有运行。
  - 其余 115 个单元都是 VERIFIED，其中资格用例 112 个；基础轮的构建通过。
- **对照**：main `437315b` 推送运行 43581232915 的合并记录（schema 2，116 个单元都是 VERIFIED）。在 `437315b` 的检出上，`cargo xtask formal receipt` 判该记录 CURRENT。两者相比，坏掉的只有 `base`。
- **说明**：这次运行测的是批 3 合并之前的 main，基础轮的 leanchecker 还不带 `--fresh`。批 3 之后 main 上的门以 `--fresh` 重放（krepi `1c6cb9a`），之后的金丝雀运行会测这一方式。
- **重跑**：结论不是 `FAILED` 或 `DEFECT`，不重跑。

证据（不入库）：项目组工件目录 `artifacts/krepi/v00-t05/batch4/evidence/canary-43612028912/`，含金丝雀制品、`437315b` 的合并记录与 `formal receipt` 的输出。
