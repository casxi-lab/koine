---
kind: maintenance
date: 2026-11-13
adrs: [ADR-0042]
---

# 2026-11-13：记录中 artifacts 的口径

- 日期/时区：2026-11-13（America/Los_Angeles）。
- 依据：[ADR-0042](../../../docs/decisions/0042-document-metadata.md) 决策 5、14，以及负责人的两个回答：2026-11-12 对“三个记录回填 PR 里，历史记录的 artifacts（产物）字段统一算哪些文件？”选「产生或改动的文件 (Recommended)」，记录回填按此统一（[其余目录和提案的回填记录](2026-11-12-record-metadata-others.md)“制品的统一”一条）；2026-11-13 对“规则页和批次记录模板里，artifacts 字段仍写作‘本次产生或冻结的文件’，和你定的‘产生或改动’不一致。要不要用一个小 PR 改过来？”选「改，检查通过后自行合并 (Recommended)」。不对应任何任务行，不计入任何预算。
- 执行：代理在负责人本机的 worktree `worktrees/casxi-build/artifacts-definition`（分支 `docs/artifacts-definition`，基点 main@`75f4dcd`）中执行。
- 工作状态：COMPLETE：本分支的改动与检查已完成，检查通过后合并。

## 改动

| 文件 | 改动 |
| --- | --- |
| [文档元数据](../../../docs/governance/metadata.md) | 历史记录字段表中 `artifacts` 一行：由“本次产生或冻结的文件”改为本批产生或改动、正文点名且本批合并确实改动了的文件，关闭记录另列按判据冻结了 SHA-256 的文件，开工记录只列分母清单冻结的文件 |
| `templates/batch-record.md` | 说明中 `artifacts` 一句同上 |

已有记录不改：三个记录回填 PR 合并时已按这一口径写成。

## 检查

| 检查 | 结果 |
| --- | --- |
| `.venv/bin/python -B scripts/check-docs.py` | PASS（`markdown=739`），无警告 |
| `git diff --check` | 无输出 |
