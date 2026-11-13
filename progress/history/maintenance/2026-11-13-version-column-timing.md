---
kind: maintenance
date: 2026-11-13
adrs: [ADR-0042]
---

# 2026-11-13：版本表一列加两种时间位置

- 日期/时区：2026-11-13（America/Los_Angeles）。
- 依据：[ADR-0042](../../../docs/decisions/0042-document-metadata.md) 决策 15，以及负责人 2026-11-13 经提问工具的回答：对“0.2、0.3 的‘krepi 0.1 后段’与 1.0 的‘krepi 0.5 门前后’不在五种引出语之内，怎样处理？”选「规则页加两种引出语 (Recommended)」（另一选项为「改为‘期间’」）。原文在项目组工件目录 `kosmo/version-column-2026-11-13/decisions.md`，不入库；同一组回答中 kosmo 一侧的两处改写见 [计划变更记录](../kosmo/2026-11-13-version-column.md)（PR #364）。不对应任何任务行，不计入任何预算。
- 执行：代理在负责人本机的 worktree `worktrees/casxi-build/version-column-timing`（分支 `docs/version-column-timing`，基点 main@`ff9fc01`）中执行。
- 工作状态：COMPLETE：本分支的改动与检查已完成。负责人 2026-11-13 批准合并 PR #365（所选“批准，现在合并 (Recommended)”）。

## 改动

| 文件 | 改动 |
| --- | --- |
| [文档元数据](../../../docs/governance/metadata.md#计划与状态页的表) | 版本表“配对与外部前提”一条的引出语在“… 期间”之后加“… 后段”“… 门前后”，并写明后三种是时间位置 |

ADR-0042 的正文不改：决策 15 把这条规则写在文档元数据中。

## kosmo 一列的结果

[维护记录](2026-11-13-version-table-relations.md#kosmo-一列的核对) 列出的 5 处，PR #364 改写 2 处，其余 3 处（0.2、0.3 的“krepi 0.1 后段”，1.0 的“krepi 0.5 门前后”）在本改动后合语法。按七种引出语逐句核对 main@`ff9fc01` 的 kosmo 版本表，11 个子句都合语法；krepi、kalyx 与 kyto 的三列不受影响。

## 检查

| 检查 | 结果 |
| --- | --- |
| `.venv/bin/python -B scripts/check-docs.py` | PASS（`markdown=749`），无警告 |
| `.venv/bin/python -B scripts/test_check_metadata.py` | 24 项通过 |
| `heavy.sh --short .venv/bin/python -B -m unittest discover -s scripts -p "test_*.py"` | 239 项通过 |
| `git diff --check` | 无输出 |
