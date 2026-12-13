---
kind: plan-change
date: 2026-11-03
tasks: [krepi/0.1/F00/T06, krepi/0.1/F00/T07, krepi/0.1/F01/T07, krepi/0.1/F02/T04, krepi/0.1/F03/T05, krepi/0.1/F03/T06, krepi/0.1/F03/T07, krepi/0.1/F03/T08, krepi/0.1/F03/T09, krepi/0.1/F03/T10, krepi/0.1/F03/T11, krepi/0.1/F04/T05, krepi/0.1/F04/T06, krepi/0.1/F04/T07, krepi/0.1/F04/T08, krepi/0.1/F04/T09, krepi/0.1/F04/T10, krepi/0.1/F05/T02, krepi/0.1/V00/T06, krepi/0.1/V00/T07, krepi/0.1/V00/T08, krepi/0.1/V00/T09, krepi/0.1/V00/T10, krepi/0.1/V01, krepi/0.1/V02, krepi/0.1/V03, krepi/0.1/V04, krepi/0.1/V05, krepi/0.1/V06, krepi/0.1/V07, krepi/0.1/V08, krepi/0.1/V09, krepi/0.1/V10, krepi/0.1/V11, krepi/0.1/V00/T01, krepi/0.1/V00/T02, krepi/0.1/V00/T03]
baseline: [casxi-build@a63d88b, krepi@ac5b5f0, casxi-cas@bc5e9de]
adrs: [ADR-0018]
resolves: [OD-K01, OD-K07]
---

# krepi 0.1 计划变更（2026-11-03）

- 日期：2026-11-03（America/Los_Angeles）。
- 依据：负责人 2026-11-03 的两批决定，见 [ADR-0018](../../../docs/decisions/0018-krepi-0.1-plan-change.md)。
- 基线：casxi-build main@a63d88b、krepi main@ac5b5f0、casxi-cas origin/main@bc5e9de、casxi-system `legacy/2026-11-03`。协调文档在 casxi-build 的 `docs/krepi-0.1-plan-change` 分支上起草。
- 性质：规划记录。不开工任何任务，不授予任何 PASS；`krepi/0.1/F00/T00` 的 COMPLETE 不重开（TS-05）。

## 输入

下列材料在项目组目录 `~/Documents/Repository/projects/calculator/artifacts/krepi/plan-change-0.1/` 下，没有入库。

| 材料 | 路径 |
| --- | --- |
| 0.1 计划的对抗式复核，去重后的变更清单 | `research/gap-list.md` |
| casxi-cas 的规格先行结构 | `research/cas-spec-first.md` |
| casxi-cas 的检查加速与存储机制 | `research/cas-ci.md` |
| 缺失功能的 legacy 来源 | `research/legacy-sources.md` |
| 验证流程调研：五份经引用核对的报告与综合报告 | `survey/*.checked.md`、`survey/synthesis.md` |
| 设计稿、两轮设计复核与修订稿 | `skeleton/` 下的 `draft.md`、`critique-1.md`、`critique-2.md`、`revised.md` |
| 定稿设计 | `draft/skeleton-final.md` |

## 决定

两批决定（第一批 16 项，第二批 7 项）的要点与落点见 ADR-0018：

- 复核清单整体采纳，被反驳的部分不执行；规格先行；V 侧按组件拆分（决策 1、2）。
- 调研综合报告中标为“部分”或“缺”的规则按报告的落点采纳（决策 2、3、10、12、13）；差分随机测试只在对象表试点；内核执行模型交 `krepi/0.1/F01/T01`，负责人在 ADR 中决定。
- OPEN 义务不推迟到 0.2 之后，新建 6 个 0.2 条目承接（决策 4）。
- 缺陷与重设计通道、预留行、完整门计数（决策 5–7）。
- 三个仓库公开，MIT，版权人 “The casξ Authors”；批准以 MIT 公开 casxi-cas 来源的形式化工具；新增 OD-K09（决策 8）。
- 只用 GitHub 托管 runner；HIL 由私有库 `casxi-lab/krepi-hil` 在负责人的 Mac 上本地运行；形式化门按目标分片、收据合并（决策 9、10）。
- krepi 单独升级到 Lean ≥4.32.2，作为对 DR40 的偏离记录（决策 11）。

## 复核与调研的处理

- 两轮设计复核：覆盖复核 25 条、结构复核 39 条，逐条处置。C1-8、C2-13、C2-32 部分采纳，其余采纳；处置表在定稿设计的 J 节。
- 调研规则共 59 条（A1–A15、B1–B10、C1–C8、D1–D9、E1–E7、F1–F3、G1–G7）。标为“部分”或“缺”的 54 条按报告的落点采纳：49 条落在 0.1 的任务行与治理文档，C6、E5、E6、E7 落在 0.2 条目，G7 作规划说明。标为“已有”的 B1、B9、D6、D9 保持；G6 作规划说明。逐条位置在定稿设计的 K 节。
- 入库前对未提交的改动另做一轮分组复核（四组，每组一名复核者加一名反驳者）。成立的发现直接改在本分支，原始结果存于上述目录的 `review/review.json`。对定稿设计的主要更正：
  - 阶段门第 1 项只比较程序输出，镜像与关闭提交只比较构建镜像与提取的输入；第 4 项与 `krepi/0.1/V00/T04` D2 改为“冻结入口的 OPEN 为 0”。
  - IPC、通知与 wait set 的操作号改由 `krepi/0.1/F04/T05` 加入 v1 清单；`krepi/0.1/F03/T08` 把调度拆成 budget-ledger 与 scheduler 两个组件。
  - 检查点合入的陈述标为计划态，阶段关闭时为 0；完整门上限合计由 64 改为 70。
  - 调度公平性与时间界的证明按修订稿留在 0.3「证明：SMP 组合与进展」，请负责人确认。

## 前后对比

| 项 | 变更前 | 变更后 |
| --- | --- | --- |
| 里程碑 | 8 | 19 |
| 任务 | 37 | 82（未完成 81）：保留 34，新增 48，作废 3 |
| 推进队列 | 37 项 | 82 项 |
| PR 预算上限合计 | 122 | 286（F 侧 166，V 侧 120） |
| 完整门上限合计 | 12 | 70 |
| 陈述与规格审查轮次上限 | — | 23 行，合计 69 轮 |
| 依赖深度（未完成、含自身） | 10 | 19；从空仓库起算 20 |
| 单个任务收到的跨里程碑移交 | — | 最多 3 项 |

- 新增编号：`krepi/0.1/F00/T06`、`krepi/0.1/F00/T07`、`krepi/0.1/F01/T07`、`krepi/0.1/F02/T04`、`krepi/0.1/F03/T05` 至 `krepi/0.1/F03/T11`、`krepi/0.1/F04/T05` 至 `krepi/0.1/F04/T10`、`krepi/0.1/F05/T02`、`krepi/0.1/V00/T06` 至 `krepi/0.1/V00/T10`，以及 `krepi/0.1/V01` 至 `krepi/0.1/V11` 的 25 个任务。
- 作废编号：krepi/0.1/V00/T01、krepi/0.1/V00/T02、krepi/0.1/V00/T03，去向见旧编号对照的“0.1 计划变更”一节。
- 活动位：`krepi/0.1/F00/T07`、`krepi/0.1/F00/T01`、`krepi/0.1/F01/T00`。

## 待负责人决定的变化

- 删除 OD-K01。结论：CI 只用 GitHub 托管 runner，没有自托管 runner；更大的 runner 只在实测并核查后作为计费的后备；HIL 经私有库 `casxi-lab/krepi-hil` 在负责人的 Mac 上本地运行。
- 删除 OD-K07。结论：MIT，版权人 “The casξ Authors”，作者在 `AUTHORS` 文件或 README 的 Authors 一节列出。
- 新增 OD-K08（EL1 调用图与栈上界工具）、OD-K09（锁定的 CAS 源码与含 CAS 的 R03 镜像怎样进入公开 CI 与 release asset）、OD-K10（DR40 的工具版本何时恢复一致）。
- 改写 OD-K02（工具链清单按宿主分列）与 OD-K06（迁入 kalyx 会公开 CAS 的完整历史，与 OD-K09 联动）。

## 改动的文件

[krepi 0.1 计划](../../../plans/krepi-0.1.md)、[krepi 交付计划](../../../plans/krepi.md)、[目标全集](../../../plans/krepi-target-scope.md)（6 个 0.2 新条目）、[旧编号对照](../../../plans/krepi-id-migration.md)、[0.1 状态](../../projects/krepi-0.1.md)、[内核形式化契约](../../../docs/architecture/kernel-formal-verification.md)、[证明驱动开发规范](../../../docs/governance/proof-development.md)、[跟踪约定](../../../docs/governance/tracking.md)、[任务边界规则](../../../docs/governance/task-scoping.md)（只加读法指引，条文不改）、[功能提案模板](../../../templates/feature-proposal.md)、新增的 [规格审查记录模板](../../../templates/krepi-spec-review.md) 与 [验证流程调研](../../../docs/research/verified-kernel-processes.md)、检查脚本 `scripts/check_krepi_stages.py` 及其测试，以及 AGENTS.md、CONTRIBUTING.md、README.md、路线图、仓库地图与 [CAS 规范](../../../archive/docs/governance/cas-proof-development.md) 中的相关说法。

验证：定稿设计的依赖、队列、移交与预算另由只读脚本复算。本分支的改动上：`.venv/bin/python scripts/check-docs.py` 为 PASS（`krepi_stage_milestones=19`、`krepi_stage_tasks=82`、`krepi_stage_depth=19`、`krepi_stage_handoffs=3`、`krepi_stage_cancelled=3`）；`python3 -I -m unittest discover -s scripts -p test_krepi_stages.py` 的 56 个测试通过；`git diff --check` 无输出。`scripts/` 下全部测试另有 `test_cas_stages` 的 2 个失败，在 main@a63d88b 上同样失败，与本变更无关。

## 未做

- 三个仓库仍为 private；许可证文件、转公开、CI、分支保护与 krepi-hil 都尚未建立（`krepi/0.1/F00/T07`、`krepi/0.1/F00/T02`、`krepi/0.1/F00/T04`）。
- krepi、kosmo、kalyx、casxi-cas 与 casxi-system 都没有改动；CAS 的任何部分都没有公开。
- ADR-0017 与 ADR-0008 的正文不改。
- `docs/architecture/microkernel.md` 的内核栈说明随 `krepi/0.1/F01/T01` 的 ADR 改写；krepi 的 PR 模板与 `docs/formal-upgrade.md` 由 `krepi/0.1/V00/T09` 交付。
- 项目组 AGENTS.md 中 `heavy.sh` 的适用范围扩到 krepi、kosmo、kalyx，是给维护者的建议，不在本次变更中。
- OD-K02–OD-K06、OD-K08–OD-K10 未代为决定；Linear 未同步（OD-K05）。
