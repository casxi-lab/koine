---
kind: research
date: "待填写"
baseline: ["待填写"]
codes: ["待填写"]
projects: ["待填写"]
lifecycle: "待填写"
successor: ["待填写"]
---

# 待填写标题

研究、架构、治理与产品文档用本模板，放在 `docs/research/`、`docs/architecture/`、`docs/governance/` 或 `docs/product/`；本模板的链接相对 `templates/`，复制后改为相对所在目录。YAML 头按 [文档元数据](../docs/governance/metadata.md#研究架构治理与产品) 填写：`kind` 写所在目录的类别（`research`、`architecture`、`governance` 或 `product`），下表之外的键都删去，没有内容的键也删去。

| 键 | 目标研究的域文档 | 目标研究的共用约定页 | 专题研究 | 架构、治理与产品 |
| --- | --- | --- | --- | --- |
| `date` | 必填：页首日期行的日期 | 同左 | 同左 | 不写 |
| `baseline` | 页首有快照提交时必填：只列快照提交，引文（`仓库@提交:路径`）留在正文 | 同左 | 同左 | 不写 |
| `codes` | 必填：正文代码小节的代码，按出现次序；同一提交改代码表 | 不写 | 不写 | 不写 |
| `projects` | 不写：项目由目录给出 | 不写：项目由文件名给出 | 必填 | 必填 |
| `lifecycle` | 只在与默认的 `reference` 不同时写 | 同左 | 同左 | 只在与默认的 `active` 不同时写 |
| `successor` | `lifecycle` 为 `legacy` 时必填，否则不写 | 同左 | 同左 | 同左 |

研究的页首照各组的约定写，例如：

整理日期：待填写（America/Los_Angeles）。本文展开待填写。本文是候选研究，不代表方案已被采纳或任何功能已验收。实现现状依据待填写。

架构、治理与产品页不写日期行，页首写这一页的范围与依据。

## 待填写
