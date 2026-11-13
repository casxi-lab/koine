---
kind: maintenance
date: 2026-11-12
---

# 2026-11-12：YAML 头检查对两类旧记录的放宽

- 日期/时区：2026-11-12（America/Los_Angeles）。
- 依据：[ADR-0042](../../../docs/decisions/0042-document-metadata.md) 决策 10、14 与负责人 2026-11-12 的回答「放宽检查，不改正文 (Recommended)」（kalyx 历史记录回填 PR #353 待确认的第 2、3 条）。不对应任何任务行，不计入任何预算。
- 执行：代理在负责人本机的 worktree `worktrees/casxi-build/record-metadata-relax`（分支 `docs/record-metadata-relax`，基点 main@`d74a317`）中执行。
- 工作状态：COMPLETE：本分支的改动与检查已完成。负责人 2026-11-12 以同一回答批准这一维护 PR，检查通过后合并。

## 问题

ADR-0042 决策 14 只许回填把已有的判据行移到 YAML 头之后，正文不改。kalyx 目录中 ADR-0042 之前写成的 3 份记录照现行检查写不出有效的 YAML 头：

- [kalyx/0.1/F01/T04 的停止记录](../kalyx/2026-11-06-f01-t04-stop.md) 与 [kalyx/0.1/F02/T00 的停止记录](../kalyx/2026-11-07-f02-t00-stop.md) 没有判据行，只在页首条目写“已勾选判据：无。”，而 `stop` 要求 YAML 头之后的判据行；
- [每个版本标签都发布到 crates.io 的计划变更](../kalyx/2026-11-09-release-each-tag.md) 只改 kalyx 交付计划的标签一条，不改任务、判据与推进队列，而 `plan-change` 要求 `tasks`。

## 改动

| 文件 | 改动 |
| --- | --- |
| `scripts/check_metadata.py` | `stop` 记录的文件名日期早于 `REQUIRED_FROM`（即不晚于 ADR-0042 的合并日 2026-11-12）、YAML 头之后空一行就是标题、页首条目“已勾选判据：”的值以“无”开头时，以该条目代替判据行，YAML 头须写 `criteria_unchecked`（`LEGACY_STOP_BULLET`、`legacy_stop`）；`plan-change` 的 `tasks` 改为可选 |
| `scripts/test_check_metadata.py` | 两个测试：旧停止记录以页首条目代替判据行（接受；缺 `criteria_unchecked`、文件名日期不早于 `REQUIRED_FROM`、条目不是“无”、种类不是 `stop` 都拒绝；仍写判据行的照常接受）；计划变更不写 `tasks`（接受；写出的编号照旧核对；负责人暂停仍须写 `tasks`） |
| [文档元数据](../../../docs/governance/metadata.md) | 历史记录的种类表与表下一段写计划变更何时写 `tasks`；“批次记录”一节写旧停止记录的读法；两处都链接本记录 |
| [计划变更记录模板](../../../templates/plan-change-record.md) | `tasks` 一句加“不改任务行时删去该行” |

检查脚本不能判断一份计划变更是否改了任务行，所以 `tasks` 是否该写由规则页的文字约束、在审阅中核对；写出的编号照旧核对。TS-09 对 ADR-0042 之后的记录不变：放宽只看文件名日期早于 `REQUIRED_FROM` 的停止记录。本 PR 不改任何历史记录：3 份 kalyx 记录的 YAML 头由 kalyx 的回填 PR（#353）在本 PR 合并之后加。

## 检查

| 检查 | 结果 |
| --- | --- |
| `.venv/bin/python -B scripts/check-docs.py`（本 worktree 的 `.venv`：CPython 3.14.8，PyYAML 6.0.3 按 `requirements.txt` 的哈希装入） | PASS（`markdown=734`、`metadata=62`），没有警告 |
| `git diff --check`、暂存后的 `git diff --cached --check` | 无输出 |
| `heavy.sh --short .venv/bin/python -B -m unittest discover -s scripts -p "test_*.py"` | 239 个测试 OK（槽 1，2026-11-13T07:32:19Z UTC 起），比 main 多本 PR 的 2 个 |
| 试写：临时给 3 份 kalyx 记录加 kalyx 回填审阅表推荐的块（两份停止记录为 `stop`、`batch: 1`、`criteria_unchecked: 1` 与各自的 `adrs`，不加判据行；计划变更只有 `kind` 与 `date`） | PASS（`metadata=65`）；main 的检查对同样的块报缺少判据行与 `missing keys for kind plan-change: tasks`（kalyx 回填的维护记录） |
| 反例：同上，再把两份停止记录的 `criteria_unchecked: 1` 换成 `criteria_checked: [D1]` | FAIL：`progress/history/kalyx/2026-11-06-f01-t04-stop.md:9: the 已勾选判据：无 bullet stands for the criteria line only with criteria_unchecked`，另一份同样；恢复后 3 份与原文件逐字节相同（SHA-256 核对） |

## 未做

- 3 份 kalyx 记录的 YAML 头：本 PR 合并之后在 kalyx 的回填 PR（#353）中加。
- 三个回填 PR 合并之后，把 YAML 头的要求扩到这些目录的全部记录与全部提案（另一个小 PR）；那时旧式判据行与本记录放宽的两类照旧放行。
