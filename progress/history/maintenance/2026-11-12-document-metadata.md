---
kind: maintenance
date: 2026-11-12
adrs: [ADR-0042]
artifacts: [docs/governance/metadata.md, requirements.txt, scripts/check_metadata.py, scripts/test_check_metadata.py, templates/adr.md, templates/batch-record.md, templates/plan-change-record.md]
---

# 2026-11-12：文档元数据的规则、检查与模板

- 日期/时区：2026-11-12（America/Los_Angeles）。
- 依据：[ADR-0042](../../../docs/decisions/0042-document-metadata.md) 决策 1–12；不对应任何任务行，不计入任何预算。
- 执行：代理在负责人本机的 worktree `worktrees/casxi-build/document-metadata`（分支 `docs/document-metadata`，基点 main@`c7bdb98`，开 PR 前变基到 main@`6e086b3`）中执行；负责人的要求与决定见 ADR-0042 的依据。本记录只写本分支的改动与检查；推送、PR 与合并等负责人批准，另行记录。
- 工作状态：COMPLETE：本分支的改动与检查已完成，0041 已于 2026-11-12 经 #339 合入；负责人 2026-11-12 批准合并 PR #342（“批准合并 (Recommended)”，ADR-0042 依据第 4 批），合并即完成。ADR-0042 决策 13 的四个回填 PR 与 casxi-atlas 的登记未开始。

## 改动

| 文件 | 改动 | ADR-0042 |
| --- | --- | --- |
| [ADR-0042](../../../docs/decisions/0042-document-metadata.md) | 新 ADR，自带 YAML 头，是第一份 | 全部 |
| [文档元数据](../../../docs/governance/metadata.md) | 新规则页：块的写法、引用的写法、各种类的字段表、计划与状态页的表、哪里必需、模板与检查 | 决策 2、3、5–7、11、15、16 |
| [跟踪约定](../../../docs/governance/tracking.md#文档元数据) | 末尾加“文档元数据”一节，链接规则页与三个新模板 | 决策 5 |
| [任务边界规则](../../../docs/governance/task-scoping.md#开工与执行) | TS-09 的判据行改为 YAML 头之后的第一行，写进 YAML 头并由检查脚本核对 | 决策 8 |
| [AGENTS](../../../AGENTS.md) | 第 27 行加 PyYAML 与规则页；第 28 行判据行的复述 | 决策 4、8 |
| [CONTRIBUTING](../../../CONTRIBUTING.md) | 第 112 行判据行的复述；第 117 行的安装命令、依赖说明与新的测试命令 | 决策 4、8、10 |
| [README](../../../README.md) | 环境一段：安装命令，只有 YAML 头的检查用 PyYAML | 决策 4 |
| `requirements.txt` | `PyYAML==6.0.3`，6 个 SHA-256 | 决策 4 |
| `scripts/check_metadata.py` | YAML 头的检查 | 决策 1、2、6–8、10、11 |
| `scripts/test_check_metadata.py` | 21 个测试 | 决策 10 |
| `scripts/check-docs.py` | 正文检查之前把 YAML 头换成空行；ADR-0008 与 ADR-0009 可带 YAML 头；检查链中调用 `validate_metadata`，打印警告 | 决策 9、10 |
| [ADR 模板](../../../templates/adr.md)、[批次记录模板](../../../templates/batch-record.md)、[计划变更记录模板](../../../templates/plan-change-record.md) | 新模板 | 决策 12 |
| [开工记录](../../../templates/task-start.md)、[步骤记录](../../../templates/step-record.md)、[规格审查](../../../templates/krepi-spec-review.md)、[功能提案](../../../templates/feature-proposal.md)、[联合验收](../../../templates/integration-record.md) 模板 | 加 YAML 头与填写说明；开工记录的基线一行、步骤记录的示例编号、联合验收的范围示例与版本表改为现行的仓库与项目 | 决策 12 |

没有改动 `plans/`、`progress/projects/`、既有的 ADR、历史记录与提案；casxi-atlas 与各实现仓库都没有改动。

## 环境

- 本 worktree 的 `.venv`：CPython 3.14.8（`/opt/homebrew/opt/python@3.14`），`python3 -m venv .venv` 建立，`.venv/bin/python -m pip install --require-hashes -r requirements.txt` 装入 PyYAML 6.0.3（`yaml.__version__` 为 `6.0.3`）；site-packages 只有 pip 与 PyYAML。
- 哈希在 2026-11-12 与 PyPI 的 `https://pypi.org/pypi/PyYAML/6.0.3/json` 逐项核对：源码包 `pyyaml-6.0.3.tar.gz`；`cp314-cp314-macosx_11_0_arm64`；`cp312-cp312` 与 `cp314-cp314` 的 `manylinux2014_aarch64` 与 `manylinux2014_x86_64`。下载的 JSON 存在项目组工件目录 `casxi-atlas-scratch/adr/pypi/`（不入库）。

## 检查

| 检查 | 结果 |
| --- | --- |
| `.venv/bin/python -B scripts/check-docs.py`（本 worktree，变基到 main@`6e086b3` 之后） | PASS（`markdown=721`、`metadata=10`）；1 项警告：ADR-0016 没有提到 ADR-0042 的“后续变更”注记（ADR-0042 决策 10、14）。变基之前 0041 还不在 main 上，唯一的错误是编号不连续 |
| `git diff --check`、暂存后的 `git diff --cached --check` | 无输出 |
| `heavy.sh --short .venv/bin/python -B -m unittest discover -s scripts -p "test_*.py"` | 236 个测试 OK（原有 215 个，`scripts/test_check_metadata.py` 21 个），变基后重跑相同 |
| `heavy.sh --short .venv/bin/python -B -m unittest discover -s tests -p "test_*.py"` | 13 个测试中 22 项失败，都是 `missing archived System plan or state file` 一类；main@`c7bdb98` 的副本上结果相同，与本分支无关，没有处理；CONTRIBUTING 没有列出这个测试 |
| 可选的 YAML 头：临时给 ADR-0009 与 `progress/history/krepi/2026-11-03-f00-t00-close.md` 加合法的 YAML 头 | 本 worktree 中错误不变（只有编号一项），`metadata=12`；改名副本中 PASS |
| 同上，改为非法的值（关系类型 `amends`、日期与“日期”一条不符、`criteria_checked` 与判据行不符） | FAIL，三项错误各指出文件、行号与原因，如 `progress/history/krepi/2026-11-03-f00-t00-close.md:10: the criteria line ticks D1, D6 but criteria_checked is ['D1', 'D2']`；之后两个文件恢复原样，`git diff` 为空 |
| 没有 PyYAML 的 Python 3.14 运行改名副本的 check-docs | FAIL：`PyYAML is not installed; run .venv/bin/python -m pip install --require-hashes -r requirements.txt` |
| 在新建的 venv 中运行 `pip install --require-hashes -r requirements.txt` | 从 PyPI 下载 `pyyaml-6.0.3-cp314-cp314-macosx_11_0_arm64.whl`，哈希通过，`import yaml` 得到 `6.0.3` |

## 未做

- ADR-0042 决策 13 的四个回填 PR（ADR；现行项目的历史记录与提案；版本表；登记表），每个经负责人批准。ADR 一项见 [ADR 的 YAML 头回填](2026-11-12-adr-metadata-backfill.md)；现行项目的历史记录与提案一项中，kosmo、kyto、kyma 与 maintenance 目录的记录和提案见 [这一部分的回填](2026-11-12-record-metadata-others.md)；版本表一项见 [版本表的“配对与外部前提”列](2026-11-13-version-table-relations.md)。登记表一项见 [登记表的回填](2026-11-13-register-structure.md)。
- casxi-atlas 在仓库地图与当前工作区的登记（决策 17），另一个小 PR。
- 合并之前：重查编号，把 `REQUIRED_FROM` 改为合并日的次日、`PROPOSALS_WITHOUT_METADATA` 改为合并时 main 上的提案，告知 krepi、kalyx、kosmo 与 kyto 会话（ADR-0042 的执行与证据）。本会话没有发送任何通知。
- homelab 上的部署在 homelab-build 中做（决策 18）。
