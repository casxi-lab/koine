---
kind: maintenance
date: 2026-11-12
---

# 2026-11-12：YAML 头的要求扩到全部记录与提案

- 日期/时区：2026-11-12（America/Los_Angeles）。
- 依据：[ADR-0042](../../../docs/decisions/0042-document-metadata.md) 决策 11、14（每个回填 PR 把要求扩到它所回填的文件，提案的回填删去 `PROPOSALS_WITHOUT_METADATA`），以及负责人 2026-11-12 的回答「按推荐批准合并 (Recommended)」：三个回填 PR 都合并之后，用一个小 PR 让这些目录的全部记录与 `cas-*.md` 以外的全部提案必须带 YAML 头。回填见 [krepi](2026-11-12-record-metadata-krepi.md)、[kalyx](2026-11-12-record-metadata-kalyx.md) 与 [其余目录和提案](2026-11-12-record-metadata-others.md) 的维护记录，以及 [检查的放宽](2026-11-12-record-metadata-relax.md)。不对应任何任务行，不计入任何预算。
- 执行：代理在负责人本机的 worktree `worktrees/casxi-build/record-metadata-require`（分支 `docs/record-metadata-require`，基点 main@`835ece0`，#352 的合并提交）中执行。
- 工作状态：COMPLETE：本分支的改动与检查已完成。负责人 2026-11-12 以同一回答批准本 PR，检查通过后合并。

## 改动

| 文件 | 改动 |
| --- | --- |
| `scripts/check_metadata.py` | `RECORD_DIRS`（krepi、kalyx、kosmo、kyto、kyma 与 maintenance）中以日期开头的记录、`cas-*.md` 以外的提案都必须有 YAML 头；原来只要求 krepi、kalyx、kosmo、kyto 与 maintenance 中文件名日期不早于 `REQUIRED_FROM` 的记录，以及 `PROPOSALS_WITHOUT_METADATA` 以外的提案。删去 `PROPOSALS_WITHOUT_METADATA` 与 `REQUIRED_DIRS`。`REQUIRED_FROM` 保留，只区分 ADR-0042 之前写成的记录：旧式判据行“本批未勾选判据”（`LEGACY_UNCHECKED`，原以“该记录不要求 YAML 头”为条件，改为文件名日期早于 `REQUIRED_FROM`）与检查的放宽所接受的停止记录照旧放行 |
| `scripts/test_check_metadata.py` | 不再替换 `PROPOSALS_WITHOUT_METADATA`；按日期要求的测试改为全部要求（旧日期、kyma 与 maintenance 的记录没有 YAML 头都拒绝，不以日期开头的文件与 System 的记录照旧不要求）；提案的测试去掉清单中的旧提案。旧式判据行的测试不变，现在覆盖要求扩展之后的放行 |
| [文档元数据](../../../docs/governance/metadata.md) | “哪里必需”的表与其后一段；“批次记录”一节写明两种旧写法只在文件名日期早于 `REQUIRED_FROM` 的记录中有效 |
| [其余目录和提案的回填记录](2026-11-12-record-metadata-others.md) | “未做”第二条加指向本记录的链接 |

扩展的范围在 main@`835ece0` 上逐份核对过：`RECORD_DIRS` 中以日期开头的记录 188 份、`cas-*.md` 以外的提案 17 份，都已有 YAML 头，所以本 PR 不改任何记录与提案。模板、ADR 与 `LATER_CHANGE_ERRORS` 不变（ADR 回填时已全部要求）。

## 检查

| 检查 | 结果 |
| --- | --- |
| `.venv/bin/python -B scripts/check-docs.py`（本 worktree 的 `.venv`：CPython 3.14.8，PyYAML 6.0.3 按 `requirements.txt` 的哈希装入） | PASS（`markdown=738`、`metadata=257`），没有警告 |
| `git diff --check`、暂存后的 `git diff --cached --check` | 无输出 |
| `heavy.sh --short .venv/bin/python -B -m unittest discover -s scripts -p "test_*.py"` | 239 个测试 OK（槽 1，2026-11-13T07:48:39Z UTC 起） |
| 反例：临时去掉 `kyma/2026-11-08-founding.md` 与 `archive/docs/proposals/object-wait.md` 的 YAML 头 | FAIL：两份各报 `missing front matter (ADR-0042; see docs/governance/metadata.md)`；恢复后逐字节相同 |
| 反例：临时把 `LEGACY_UNCHECKED` 的条件改回“该记录不要求 YAML 头” | check-docs FAIL：krepi/0.1/F00/T03 批 1、批 2 与 krepi/0.1/V00/T00 批 1、批 2 各报 `the first line after the front matter is the criteria line`；`test_legacy_unchecked_line_only_in_backfilled_records` 失败；恢复后逐字节相同 |

## 未做

- ADR-0042 决策 13 的版本表与登记表两项回填。
