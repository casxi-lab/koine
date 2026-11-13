---
kind: adr
date: 2026-10-08
status: accepted
projects: [build]
relations:
  - {type: supplements, adr: ADR-0001}
---

# ADR-0002：casxi 名称与标志

- 日期：2026-10-08（America/Los_Angeles）
- 状态：ACCEPTED，依据用户明确选择。
- 后续变更：2026-11-03 [ADR-0017](0017-krepi-refoundation.md) 修订仓库前缀规则：`casxi-lab` 下的仓库以产品名命名（ADR-0017 决策 3）。2026-11-08 [ADR-0031](0031-kyma-kyto-hardware-line.md) 修订仓库对应表中 `casxi-hardware`、`casxi-mechanical` 两项的采用名称，改为 `casxi-lab/kyma`、`casxi-lab/kyto`。2026-11-10 [ADR-0036](0036-kyma-into-kyto-and-hil.md) 修订仓库对应表：`casxi-hardware` 一项改为 `casxi-lab/kyto`，`casxi-mechanical` 仍为 `casxi-lab/kyto`。原文保留决策历史，正文不改。

## 命名

| 用途 | 名称 |
| --- | --- |
| 项目代号与 Linear Initiative | `casxi` |
| 主标志 | `CASΞ` |
| 小图标 | `CΞ` |
| Git 仓库前缀 | `casxi-` |

`casxi` 结合 CAS 与 Xi；标志中的 `Ξ` 使用希腊大写字母 Xi（U+039E）。仓库名称使用小写 ASCII，标志用于视觉展示。

## 仓库对应关系

| 原规划名称 | 采用名称 |
| --- | --- |
| `calculator-build` | `casxi-build` |
| `calculator-system` | `casxi-system` |
| `calculator-cas` | `casxi-cas` |
| `calculator-ui` | `casxi-ui` |
| `calculator-hardware` | `casxi-hardware` |
| `calculator-mechanical` | `casxi-mechanical` |

现有本地协调仓库目录更名为 `Calculator/casxi-build`，父目录仍为 `Calculator/`。其他仓库在对应工作开始时建立，职责与测试归属见 [仓库地图](../governance/repositories.md)。

## 历史与跟踪

- 保留既有 Git 历史、M00 创建记录和原始提交标题，通过此决策解释名称变化。
- 在既有 Linear Initiative 上更新名称与描述，沿用 ID；写入后回读实际链接，记录在 [Linear 对应记录](../../progress/linear.md)。
- 本次为命名统一；阶段进度、实际依赖和项目创建时机继续沿用既有规则。
