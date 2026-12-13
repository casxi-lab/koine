---
kind: plan-change
date: 2026-11-03
tasks: [krepi/0.1/F00, krepi/0.1/F00/T01, krepi/0.1/V00/T04, krepi/0.1/V00/T05]
baseline: [casxi-build@2544a88, krepi@ac5b5f0]
adrs: [ADR-0019]
---

# krepi 仓库内部布局、验证分级与版本检查点（2026-11-03）

- 日期：2026-11-03（America/Los_Angeles）。
- 依据：负责人 2026-11-03 的七项决定，见 [ADR-0019](../../../docs/decisions/0019-krepi-layout-tiers-checkpoints.md)。
- 基线：casxi-build main@2544a88，在 `docs/krepi-adr-0019` 分支上起草；krepi main@ac5b5f0。
- 性质：规划记录。不开工任何任务，不授予任何 PASS，不打任何标签；`krepi/0.1/F00/T00` 的 COMPLETE 不重开（TS-05）。

## 输入

下列材料在项目组目录 `~/Documents/Repository/projects/calculator/artifacts/krepi/` 下，没有入库。

| 材料 | 路径 |
| --- | --- |
| 决策备忘（推荐“组合 1”） | `split-analysis/synthesis.md` |
| 仓库拆分分析：seL4 生态对照、组件分层与验证分级 | `split-analysis/repo.md` |
| 版本拆分分析：方案 A–E、排程模型与重新编号的成本 | `split-analysis/version.md` |
| 定量脚本与输出 | `split-analysis/split_analysis.py`、`split_analysis.json`、`split_analysis.out.txt` |
| 检查点任务集的核对脚本（本次新写） | `adr-0019/verify_checkpoints.py` |

## 决定

负责人采纳备忘的组合 1，七项决定的落点见 ADR-0019：

- 0.1 期间单仓，内部分为内核工作区、`verification/` 与用户态工作区，两个工作区各有 `Cargo.lock`，依赖方向机械检查；拆仓触发条件登记，复核为 OD-K11（决策 1）。
- 验证分级 A0–A4，按角色定级；EL0 可信基至少 A2，由目标全集新条目 0.3「EL0 可信基可执行规格」交付；0.1 不新增 V 任务（决策 2）。
- 0.1 内五个版本检查点 `v0.1.0-dev.1`–`dev.4` 与 `v0.1.0`，任务集按版本分析第 8 节的方案 D；检查点门只核对收据；注释标签由 ADR-0019 一次性授权（决策 3）。
- 路径限定的完整门跳过进入 `krepi/0.1/V00/T05` D2（决策 4）；提取输入改为内核工作区路径，镜像构建输入仍覆盖两个工作区（决策 5）。
- `krepi/0.1/F00/T01` 加入布局与依赖方向检查，在 ADR-0019 合并后开工；`krepi/0.1/F00/T07` 仍在“下一步”第一项（决策 6）。

## 检查点任务集的核对

`python3 -I verify_checkpoints.py <casxi-build 检出>` 从 0.1 计划读出 82 个任务、355 条依赖边与推进队列，对照方案 D 的五个任务集：

| 检查点 | 任务（F / V） | 队列位次 |
| --- | --- | --- |
| `v0.1.0-dev.1` | 24（17 / 7），含已 COMPLETE 的 `krepi/0.1/F00/T00` | #1–#15、#20–#27、#31 |
| `v0.1.0-dev.2` | 16（8 / 8） | #16–#19、#32–#43 |
| `v0.1.0-dev.3` | 10（3 / 7） | #44–#53 |
| `v0.1.0-dev.4` | 15（7 / 8） | #54–#68 |
| `v0.1.0` | 17（14 / 3） | #28–#30、#69–#82 |

结果：82 个任务各属一个检查点；每个检查点对自身与更早的检查点依赖闭合；三个预留行在 `v0.1.0`。不计 `krepi/0.1/F00/T00` 时为 23、16、10、15、17，与版本分析一致。`scripts/check_krepi_stages.py` 新增同样三项检查并核对队列位次，入库的计划上无报错。

## 预算与计数

- `krepi/0.1/V00/T05` 的预算按负责人要求复核：路径分类器、它在 required 检查中的接线、强制完整运行的入口与用例表另需 1 个 PR，由 M ≤3 PR 改为 M ≤4 PR，完整门上限不变。
- PR 预算上限合计由 286 改为 287（F 侧 166，V 侧 121）；完整门上限合计 70、任务 82、推进队列、链深 19 与跨里程碑移交最多 3 项都不变。

## 改动的文件

- 新增：[ADR-0019](../../../docs/decisions/0019-krepi-layout-tiers-checkpoints.md) 与本记录。
- [krepi 交付计划](../../../plans/krepi.md)：新增“仓库内部布局与拆仓触发”“版本检查点”“验证分级”三处，改写“范围诚实”与门的分层一行。
- [0.1 阶段计划](../../../plans/krepi-0.1.md)：新增“版本检查点”一节；改写阶段门第 1 项、`krepi/0.1/F00` 的成果与引言，以及 `krepi/0.1/F00/T01`、`krepi/0.1/V00/T04`、`krepi/0.1/V00/T05` 三个任务行。
- [目标全集](../../../plans/krepi-target-scope.md)：新增 0.3「EL0 可信基可执行规格」与内核形式化表的一行，改写 0.2「证明门的预算、复用与进展登记」，覆盖矩阵改写内核形式化、IF-11、IF-18、IF-19、DR22 五行。
- [0.1 状态](../../projects/krepi-0.1.md)：检查点表、OD-K11、`krepi/0.1/F00/T01` 的状态行与“下一步”。
- [旧编号对照](../../../plans/krepi-id-migration.md)（按 TS-06 登记改动的任务行）、[仓库地图](../../../docs/governance/repositories.md)、[内核形式化契约](../../../docs/architecture/kernel-formal-verification.md)、[证明驱动开发规范](../../../docs/governance/proof-development.md)（A2 的审查与按路径的机械判定）、AGENTS.md、[工作区](../../WORKSPACE.md)。
- `scripts/check_krepi_stages.py` 与 `scripts/test_krepi_stages.py`（6 个新测试，含检查点标签的名称与顺序）。

## 审查与修订

草稿经两轮只读审查，修订后的要点（规则以计划与 ADR-0019 为准）：

- A2 的规格 PR 仍是陈述 PR，`formal guard` 照常比对哈希，审查按 A2 规则；陈述 PR 规则、守卫与证明驱动开发规范写明这一例外。
- 指 krepi 生产源码的 `src/` 读作两个工作区目录树下的 Rust 源码；worker 是用户态工作区中不列入 `default-members` 的成员。
- 两个工作区根目录互不包含、都不是仓库根，xtask 与主机工具 crate 在两个工作区目录树之外，不属于镜像构建输入；内核工作区 crate 的路径依赖（含 build 依赖与 `[patch]`）、符号链接与 `include!` 类宏不出内核工作区目录树（`krepi/0.1/F00/T01` D4、D5）。
- 门输入的 `xtask formal` 读作 xtask 的整个目录树，另加 `.github/workflows/`；比较不做改名检测；每类门输入与移出内核工作区的改名各一个负例；强制完整运行的入口供阶段关闭使用（`krepi/0.1/V00/T05` D2）。
- `krepi/0.1/V00/T04` D5 改为比较两个提交的 Git 树条目（两个负例），D4 的组件数记作 C，profile 文件放在两个工作区目录树之外。
- 检查点门第 3 项另要求 main 每周的 fresh 运行没有 REJECTED，第 7 项的组件取 krepi `docs/architecture.md`；打标签授权只覆盖 0.1 的五个标签；状态页检查点表去掉手工维护的完成数。
- 目标全集 0.3 条目补上 DMA 驱动与密钥服务的实现前提；ADR-0019 改正所补充的 ADR-0017 决策编号，并写明阶段门第 1 项输入集合的改动。

## 验证

- `.venv/bin/python scripts/check-docs.py`：PASS，`krepi_stage_tasks=82`、`krepi_stage_depth=19`、`krepi_stage_handoffs=3`、`krepi_stage_cancelled=3`、`krepi_stage_checkpoints=5`。
- `python3 -I -m unittest discover -s scripts -p test_krepi_stages.py`：62 个测试通过。
- `git diff --check`：无输出。

## 未做

- krepi、kosmo、kalyx 与 casxi-cas 没有改动；没有打任何标签，也没有建立源码树（`krepi/0.1/F00/T01`）。
- ADR-0017、ADR-0018 的正文不改；OD-K11 与其他待决定事项未代为决定。
- 0.3「EL0 可信基可执行规格」未实例化；0.2 是否设检查点在 0.2 实例化时决定。
