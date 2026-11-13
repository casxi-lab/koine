---
kind: maintenance
date: 2026-11-12
---

# 2026-11-12：ADR 的 YAML 头回填

- 日期/时区：2026-11-12（America/Los_Angeles）。
- 依据：[ADR-0042](../../../docs/decisions/0042-document-metadata.md) 决策 13、14 的 ADR 一项：ADR-0001–ADR-0041，41 份，不含 0008 的历史入口，1 个 PR；不对应任何任务行，不计入任何预算。
- 执行：代理在负责人本机的 worktree `worktrees/casxi-build/adr-metadata-backfill`（分支 `docs/adr-metadata-backfill`，基点 main@`1c11e76`）中执行。值由 casxi-atlas 的抽取器生成（本地 main@`17042c1`，只读，不改），代理再逐条对照 ADR 正文审阅；抽取器不能确定、审阅后仍有疑问的值列在下文“待负责人确认”，由负责人在 PR 中审阅。
- 工作状态：COMPLETE：本分支的改动与检查已完成。负责人 2026-11-12 批准合并 PR #351，待确认的 10 项都取推荐读法（所选“按推荐批准合并 (Recommended)”）；合并前已对照当时的 main@`1c11e76` 重跑检查。

## 改动

| 文件 | 改动 |
| --- | --- |
| 下表 41 份 ADR | 第 1 行插入 YAML 头，空一行之后是原标题；14 份加入或扩展“后续变更”注记（ADR-0042 决策 14 的例外）；正文的其余部分不改 |
| `scripts/check_metadata.py` | `ADR_REQUIRED_FROM` 由 42 改为 1，每份编号 ADR 都必须有 YAML 头，历史入口照旧不带；`LATER_CHANGE_ERRORS` 改为真，缺少注记从警告变为错误，错误信息改为在同一 PR 中加注记 |
| `scripts/test_check_metadata.py` | 新增 1 个测试：回填后的常量要求 ADR-0001 带 YAML 头，历史入口不带也通过；改写注记的测试：默认是错误，常量为假时是警告，reinterprets、supersedes、partially-supersedes 同样要求注记，supplements 不要求 |
| [文档元数据](../../../docs/governance/metadata.md) | “哪里必需”一表与其后一段写两个常量回填后的值；ADR 一节写缺少注记是错误 |
| [文档元数据的维护记录](2026-11-12-document-metadata.md) | “未做”第一条加指向本记录的链接 |

没有改动 `plans/`、`progress/projects/`、ADR-0042、历史入口、模板与其他历史记录；casxi-atlas 与各实现仓库都没有改动。

### 41 份 ADR

| ADR | “后续变更”注记（写出的关系方） |
| --- | --- |
| [ADR-0001](../../../docs/decisions/0001-multi-repository.md) | — |
| [ADR-0002](../../../docs/decisions/0002-casxi-name.md) | 新加：ADR-0017、ADR-0031、ADR-0036 |
| [ADR-0003](../../../docs/decisions/0003-extensible-application-platform.md) | 扩展：ADR-0033 |
| [ADR-0004](../../../docs/decisions/0004-raspberry-pi-5-platform.md) | — |
| [ADR-0005](../../../docs/decisions/0005-rust-microkernel.md) | — |
| [ADR-0006](../../../docs/decisions/0006-required-multicore-parallelism.md) | — |
| [ADR-0007](../../../docs/decisions/0007-userspace-standard-libraries.md) | — |
| [ADR-0008](../../../docs/decisions/0008-kernel-formal-verification.md) | 新加：ADR-0022 |
| [ADR-0009](../../../docs/decisions/0009-native-runtime-providers.md) | — |
| [ADR-0010](../../../docs/decisions/0010-cas-foundations-and-formal-verification.md) | — |
| [ADR-0011](../../../docs/decisions/0011-cas-documentation-and-testing-conventions.md) | — |
| [ADR-0012](../../../docs/decisions/0012-cas-domain-documents.md) | — |
| [ADR-0013](../../../docs/decisions/0013-system-rust-test-tooling.md) | 新加：ADR-0015、ADR-0017 |
| [ADR-0014](../../../docs/decisions/0014-cas-proof-gate-result-reuse.md) | — |
| [ADR-0015](../../../docs/decisions/0015-system-plan-gap-closure.md) | 新加：ADR-0016 |
| [ADR-0016](../../../docs/decisions/0016-system-task-scoping.md) | 新加：ADR-0042 |
| [ADR-0017](../../../docs/decisions/0017-krepi-refoundation.md) | 新加：ADR-0018、ADR-0024、ADR-0029 |
| [ADR-0018](../../../docs/decisions/0018-krepi-0.1-plan-change.md) | 扩展：ADR-0019、ADR-0023、ADR-0024 |
| [ADR-0019](../../../docs/decisions/0019-krepi-layout-tiers-checkpoints.md) | 新加：ADR-0024 |
| [ADR-0020](../../../docs/decisions/0020-krepi-threat-model-integrity.md) | 扩展：ADR-0034 |
| [ADR-0021](../../../docs/decisions/0021-krepi-object-abi-vm-execution.md) | 新加：ADR-0034 |
| [ADR-0022](../../../docs/decisions/0022-krepi-extraction-blockers.md) | — |
| [ADR-0023](../../../docs/decisions/0023-krepi-proof-gate.md) | 新加：ADR-0028 |
| [ADR-0024](../../../docs/decisions/0024-kalyx-refoundation.md) | 新加：ADR-0028 |
| [ADR-0025](../../../docs/decisions/0025-kalyx-foundation-interfaces.md) | 新加：ADR-0026、ADR-0027、ADR-0028、ADR-0037、ADR-0038 |
| [ADR-0026](../../../docs/decisions/0026-kalyx-sum-rules.md) | — |
| [ADR-0027](../../../docs/decisions/0027-kalyx-coefficient-measure.md) | — |
| [ADR-0028](../../../docs/decisions/0028-kalyx-0.2-instantiation.md) | — |
| [ADR-0029](../../../docs/decisions/0029-kamp-krino-kyklo-repositories.md) | — |
| [ADR-0030](../../../docs/decisions/0030-kosmo-project.md) | — |
| [ADR-0031](../../../docs/decisions/0031-kyma-kyto-hardware-line.md) | — |
| [ADR-0032](../../../docs/decisions/0032-krepi-kernel-crate-layout.md) | — |
| [ADR-0033](../../../docs/decisions/0033-kosmo-long-term-plan.md) | — |
| [ADR-0034](../../../docs/decisions/0034-krepi-process-posix-linux-baseline.md) | — |
| [ADR-0035](../../../docs/decisions/0035-krepi-storage-boot-device-trust.md) | — |
| [ADR-0036](../../../docs/decisions/0036-kyma-into-kyto-and-hil.md) | — |
| [ADR-0037](../../../docs/decisions/0037-kalyx-term-core-extension-and-algebraic-numbers.md) | — |
| [ADR-0038](../../../docs/decisions/0038-kalyx-grammar-requests-and-output-lines.md) | — |
| [ADR-0039](../../../docs/decisions/0039-kyto-form-families-and-cm5-platform.md) | — |
| [ADR-0040](../../../docs/decisions/0040-krepi-child-initial-capabilities.md) | — |
| [ADR-0041](../../../docs/decisions/0041-kyto-long-term-plan.md) | — |

注记的位置：没有“后续变更”一条的，加在“状态”一条之后（ADR-0024、ADR-0025 在“编号”“状态”之后）；已有的，按日期插入原有的条目之间或之后，原有文字不动。每条注记写关系方 ADR 的日期、链接与它在“关系”一节中写的改动，以“原文保留决策历史，正文不改。”结尾，没有写“按负责人的决定”。已有注记、不用改的：ADR-0004、ADR-0007、ADR-0030、ADR-0031、ADR-0036。

## 抽取与审阅

- **抽取。** 项目组工件目录 `/Volumes/Repository/projects/calculator/artifacts/casxi-atlas-scratch/backfill-adr/`（不入库）中的 `derive.mts` 以 casxi-atlas 的 `createContext` 读 casxi-build 的 `origin/main`，经 `extractAdrs` 与 `deriveAdrFrontMatter` 得出每份 ADR 的 YAML 头与各字段的置信度（`relations` 一律为 heuristic，ADR-0001–0009 的 `projects` 为 owner）；首次在 main@`191edbc` 运行，在 main@`1c11e76` 重跑结果逐字相同。审阅后的值写成 `final.json`，`render.mts` 用 casxi-atlas 的 `renderAdrFrontMatter` 写出各块，`apply.py` 插入各块与注记。
- **审阅的做法。** 照 [文档元数据](../../../docs/governance/metadata.md#adr) 的关系类型表：类型跟子句的动词走；“修订”一条之下明写“由本 ADR……取代”的子句另记 partially-supersedes；“不修订”“不变”“正文不改”“保留”一类否定的说法与“同……的做法”“……的先例”不是关系；part 照正文写编号类的定位，要加注记的四种关系在只写编号会夸大范围时带上正文的限定语；方向一律是本 ADR 指向被关系的 ADR，从目标 ADR 的注记反推出的关系逐条核对。`projects` 写给哪个项目，加上本页或后来的 ADR 明确约束的后继项目。
- **结果。** 抽取器给出 114 条关系，审阅后 122 条：与抽取一致 76 条；改 part 31 条（多为补上漏读的部分或照正文写出限定语，如 ADR-0033 → ADR-0030 补上决策 6、ADR-0036 → ADR-0031 补上决策 3），改类型 5 条（如 ADR-0038 → ADR-0025 由 related 改为 reinterprets、ADR-0035 → ADR-0019 由 related 改为 supplements），从同一条拆出 1 条（ADR-0018 → ADR-0017 的复核条件一条为 partially-supersedes），新增 9 条，删去 2 条（ADR-0041 对 ADR-0031、ADR-0036 的 implements，是从目标 ADR 注记中的“写定”“执行”误读的）。`status` 改 6 份为 `partially-superseded`，`projects` 改 8 份；`date`、`delivers`、`concludes` 与 `basis` 照抽取。置信度 high 103 条、medium 18 条、low 1 条。
- **逐条审阅表** 在项目组工件目录 `/Volumes/Repository/projects/calculator/artifacts/casxi-atlas-scratch/backfill-adr/review.md`（不入库）：每条关系一行（ADR、类型、目标、part、正文子句的引文、抽取值与审阅值、置信度），另列删去的、否定的与考虑过未写的子句，以及 `status`、`projects` 与注记的对照。

## 待负责人确认

推荐的读法已写进本分支；负责人否决的，在合并之前改写。

1. ADR-0003、0013、0015、0017、0018、0036 的 `status` 为 `partially-superseded`（照“取代或部分取代它的 PR 改为后两者之一”回填）；另一选项是全部 `accepted`。
2. “修订”之下的“取代”子句另记 partially-supersedes：ADR-0018 → ADR-0017（复核条件中 OD-K01 一条）、ADR-0039 → ADR-0036（决策 13 与未改变的事项第 2 条）；另一选项是并入 revises，这两份保持 `accepted`。
3. ADR-0001–0016 的 `projects` 加上后继项目：ADR-0003 加 krepi、kosmo，ADR-0005、0007、0009 加 krepi，ADR-0010–0012 加 kalyx，ADR-0016 加 krepi、kalyx、kosmo、kyto；ADR-0001、0002 仍为 `build`，ADR-0006 仍为 `system`。另一选项是只写写给的项目。ADR-0017–0041 的 `projects` 保持抽取器的值，没有按同一规则复核。
4. 改变读法记 reinterprets 并加注记：新改的 ADR-0037、ADR-0038 → ADR-0025，保留的 ADR-0022 → ADR-0008、ADR-0028 → ADR-0025、ADR-0033 → ADR-0003、ADR-0034 → ADR-0020 与 ADR-0021。
5. “修订……的读法”按动词记 revises（ADR-0033 → ADR-0007、ADR-0028 → ADR-0024 与 ADR-0023）；另一选项是 reinterprets，注记不变。
6. ADR-0018 在 ADR-0017 决策 3 的命名规则之外登记的例外（krepi-hil）并入 revises 的 part；另一选项是不记。
7. ADR-0012 → ADR-0011 记 supplements（“在其旁增加”，没有表内动词）；另一选项是不记。
8. “按 ADR-X ……”记 applies（照 ADR-0042 自己的先例），新增 6 条；另一选项是删去程序性的几条。
9. 没有动词的引用记 related（ADR-0028 → ADR-0019、ADR-0030 → ADR-0028、ADR-0031 → ADR-0029），ADR-0037 → ADR-0028 记 implements。
10. 14 份注记的措辞。

## 检查

| 检查 | 结果 |
| --- | --- |
| `.venv/bin/python -B scripts/check-docs.py`（本 worktree 的 `.venv`：CPython 3.14.8，PyYAML 6.0.3 按 `requirements.txt` 的哈希装入） | PASS（`markdown=730`、`metadata=58`），没有警告 |
| `git diff --check`、暂存后的 `git diff --cached --check` | 无输出 |
| `heavy.sh --short .venv/bin/python -B -m unittest discover -s scripts -p "test_*.py"` | 237 个测试 OK（原有 236 个，新增 1 个）；其中 `scripts/test_check_metadata.py` 22 个 |
| 正文差异核对：逐份对照 main@`1c11e76`，去掉 YAML 头与其后的空行后比较 | 41 份中只有以“- 后续变更：”开头的行不同：新加 11 行，改 3 行（ADR-0003、0018、0020），改的 3 行逐字包含原有文字；`docs/decisions/` 共增 496 行、删 3 行 |
| 反例：临时删去 ADR-0016 注记中的 ADR-0042 | FAIL：`docs/decisions/0042-document-metadata.md: ADR-0016 has no 后续变更 note naming ADR-0042 (revises); add the note to its 后续变更 bullet in the same PR`；恢复后与原文件逐字节相同 |
| 反例：临时去掉 ADR-0001 的 YAML 头 | FAIL：`docs/decisions/0001-multi-repository.md:1: missing front matter (ADR-0042; see docs/governance/metadata.md)`；恢复后逐字节相同 |
| 反例：在 `scripts/` 的副本中把两个常量改回 42 与假 | `test_check_metadata.py` 中新增与改写的 2 个测试失败，其余通过 |

## 未做

- 合并：须负责人批准；合并之前变基、重跑检查，并按负责人对上列各条的回答改写。
- ADR-0042 决策 13 的其余三项回填：现行项目的历史记录与提案、版本表、登记表。现行项目的历史记录与提案一项中，krepi 目录的记录见 [krepi 历史记录的 YAML 头回填](2026-11-12-record-metadata-krepi.md)。
  - 现行项目的历史记录与提案中 kalyx 目录的一个 PR：见 [kalyx 历史记录的 YAML 头回填](2026-11-12-record-metadata-kalyx.md)。
- ADR-0017–0041 的 `projects` 按后继项目规则的复核（上列第 3 条）。
