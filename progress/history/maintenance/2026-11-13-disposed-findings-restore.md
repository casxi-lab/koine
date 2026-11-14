---
kind: maintenance
date: 2026-11-13
adrs: [ADR-0042]
---

# 2026-11-13：补回登记表改写之前删去的已处置发现

- 日期/时区：2026-11-13（America/Los_Angeles）。
- 依据：[ADR-0042](../../../docs/decisions/0042-document-metadata.md) 决策 13、16 与 [登记表的回填](2026-11-13-register-structure.md)。那次负责人第 3 批第 2 题选“不恢复，网站从 git 还原 (Recommended)”，改写之前已删去的行不恢复。负责人 2026-11-13 看到此前处置的发现都已删去、之后的仍留在表内，对“是否开一个 casxi-build PR，把 #362 之前删除的 47 条已处置发现回填到各自的‘已处置’子表？”选「回填，逐条核对处置结果 (Recommended)」（另一选项为「不回填」），取代前一个回答。表的写法以 [文档元数据](../../../docs/governance/metadata.md#计划与状态页的表) 为准。不对应任何任务行，不计入任何预算。
- 执行：代理在负责人本机的 worktree `worktrees/casxi-build/backfill-disposed`（分支 `docs/backfill-disposed-findings`，基点 main@`946a28a`）中执行。
- 工作状态：COMPLETE：本分支的改动与检查已完成。负责人 2026-11-13 批准合并 PR #382，待确认的各条都取推荐读法（所选“按推荐读法批准合并 (Recommended)”）。

## 改动

| 文件 | 改动 |
| --- | --- |
| [krepi 0.1](../../projects/krepi-0.1.md) 的状态页 | 发现登记的“已处置”子表按编号插入 46 行：KD-03–KD-10、KD-12–KD-17、KD-19、KD-20、KD-23–KD-26、KD-29、KD-30、KD-44、KD-45、KD-56、KD-57、KD-63、KD-64、KD-66、KD-69–KD-71、KD-74、KD-76–KD-79、KD-104、KD-106、KD-108、KD-115、KD-116、KD-125、KD-127、KD-140、KD-143 |
| [kalyx 0.1](../../projects/kalyx-0.1.md) 的状态页 | 同一子表插入 1 行：CD-04 |
| [文档元数据](../../../docs/governance/metadata.md) | 登记表一条中“改写之前已删去的行不恢复”改为补回，并指向本记录 |

其他行、两页的其他部分、规则页的其他文字、检查脚本、模板与历史记录都不改；casxi-atlas 与各实现仓库也不改。

## 每行的值

- **编号、日期、发现。** 取该行被删去之前的最后一版：删去它的 main 合并提交的第一父提交中该行的原文，逐字不改。47 行都是改写之前的四列格式。
- **建议归属。** 同一版本的原文不改，其后接一句处置说明（原文以句号结束时直接接，否则以分号隔开），写怎样处置并链接作出处置的记录。
- **状态。** 由删去它的 PR 与其中的记录核定：代理逐个读删去这些行的 28 个 PR（#180–#360）与其记录（YAML 头的 `resolves`、正文中删去该行的句子），另一代理对每行独立复核。结果 RESOLVED 46 行，ABSORBED 1 行（KD-23：经 2026-11-08 的计划变更纳入 `krepi/0.1/F03/T05` D5，该任务尚未交付）。状态写现在的处置：删去时只被某任务纳入、其后已由该任务交付的行（KD-03、KD-70、KD-71 等）写 RESOLVED。复核改写了两行的说明（KD-12、KD-104 所引的 PR 与范围），状态都不变。
- **来源。** 按 [登记表的回填](2026-11-13-register-structure.md) 的规则：YAML 头 `findings` 列出该编号的记录中，与该行同一 PR 加入的那一份（否则第一份）有 `task` 时写该任务，批次、关闭、停止与决策记录另写“批 n”；没有时写把该行加入状态页的 casxi-build PR。35 行是 krepi 的任务，1 行是 kalyx 的任务，11 行是 PR。
- **逐行审阅表** 在项目组工件目录 `/Volumes/Repository/projects/calculator/artifacts/casxi-atlas-scratch/backfill-disposed/`（不入库）：`inputs.json`（每行被删去之前的原文、加入与删去它的 PR）、`determinations.json`（核定与复核的状态、说明与证据）、`review.json`（写入的每一行）。

## 待负责人确认

推荐的读法已写进本分支；负责人 2026-11-13 都取推荐读法。

1. KD-140 取 RESOLVED：负责人 2026-11-11 经 kyto 的 MD-03 选由 HIL 工具写收据的公开版本，`kyto/0.1/H00/T00` 已交付，krepi 的决定记录写“问题在工具一侧解决”。另一读法：TRANSFERRED（该行原写经 MD-03 转交）。
2. KD-24 取 RESOLVED：2026-11-08 计划变更改了 `krepi/0.1/V03/T01` 的预算，问题即已解决。另一读法：ABSORBED（该任务尚未开工）。
3. KD-74 取 RESOLVED：负责人 2026-11-09 决定附录 D 的 X4 按契约的 `mask` 规则读，开工记录不改。另一读法：DEFERRED（这一读法要由尚未实例化的 0.2 规格任务采用，计划中没有指向它的文字）。
4. KD-13 取 RESOLVED，但只处置了 0.1 的部分：运行期才变为可执行的帧留给完整 VM 对象模型；ADR-0021 的 VM-4 与两份提案仍指向 KD-13 说明 0.2 的情形。补回之后，这些指向读到一行 RESOLVED。

## 变基

状态页几乎每次合并都改。本分支的页面改动由工件目录中的 `restore.py` 生成：在新的 main 上建分支，取本分支的维护记录与规则页的改动，再运行 `restore.py` 与 `verify.py`，不手工解冲突。

## 检查

| 检查 | 结果 |
| --- | --- |
| `.venv/bin/python -B scripts/check-docs.py`（本 worktree 的 `.venv`：PyYAML 6.0.3 按 `requirements.txt` 的哈希装入） | PASS（`markdown=768`），没有警告 |
| 补回核对（`verify.py`，与 `restore.py` 独立）：与基点相比两页只有新增的行；每行在“已处置”子表中、按编号排列；编号、日期与发现与从 git 重新读出的删去前一版相同，建议归属以该版原文开头；状态不是 OPEN；来源是任务（可带“批 n”）或基点上已合并的 PR；每个编号在页内只出现一次 | PASS：47 行 |
| 反例：临时改动一行补回的发现中的一个字 | `verify.py` FAIL，报出该行；恢复后 PASS |
| `git diff --check` | 无输出 |
| `heavy.sh --short .venv/bin/python -B -m unittest discover -s scripts -p "test_*.py"` | 239 个测试 OK |

## 未做

- [krepi 0.1](../../projects/krepi-0.1.md) 由 krepi 的会话维护（已移交另一账号）；合并后由负责人转告。
- 删去这些行的 28 个 PR 与其历史记录不改；KD-13 的 0.2 部分不另登记新编号。
