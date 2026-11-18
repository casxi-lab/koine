---
kind: maintenance
date: 2026-11-17
---

# 2026-11-17：文档元数据加 koine 的项目键、仓库键、前缀与目录

- 日期/时区：2026-11-17（America/Los_Angeles）。
- 依据：[ADR-0054](../../../docs/decisions/0054-koine-project.md) 决策 1、4 与 10（koine 立项），负责人 2026-11-17 的要求“发现登记与待负责人决定的前缀用 DD 和 OD-D”与第 10 批“单一私有仓库 koine (Recommended)”。[文档元数据](../../../docs/governance/metadata.md) 首段要求：增改种类、键或枚举值时，在同一个 PR 中改规则页、模板、检查脚本与测试，并写一份维护记录；本记录即这一份，与 ADR-0054 在同一 PR 中提交（过程见 [立项记录](../koine/2026-11-17-founding.md)）。
- 工作状态：随立项 PR 完成；检查结果见该 PR。

## 改动

| 位置 | 增补 | 检查脚本 |
| --- | --- | --- |
| 引用表的发现 | 前缀 `DD`（koine 的发现登记） | `scripts/check_metadata.py` 的发现编号 |
| 引用表的负责人决定项 | 前缀 `OD-D` | 同上，负责人决定项 |
| 引用表的制品与文档 | “本仓库”写明迁移前后的键：迁移之前为 `casxi-build`，迁移之后为 `koine` | `check_metadata.py` 的制品引用：未钉提交的 `casxi-build:<路径>` 与 `koine:<路径>` 都要写成仓库路径 |
| 仓库键 | `koine`；按被引用对象的时间取键，迁移之前的 PR 与提交写 `casxi-build`（工具写 `casxi-atlas`），迁移之后的写 `koine`，已有引用不改写 | `check_metadata.py` 的仓库键 |
| 项目键 | `koine` | `check_metadata.py` 的项目键 |
| 带 YAML 头的历史记录目录 | `progress/history/koine/`（扩展 ADR-0042 决策 6、11 的位置清单） | `check_metadata.py` 的记录目录 |

模板不变：没有新增种类或字段，现有模板的键都照用。测试在 `scripts/test_check_metadata.py` 中增加 koine 的记录、前缀与仓库键的用例，以及未钉提交的 `koine:plans/koine-0.1.md` 被拒收的反例；koine 的阶段编号由 `scripts/check_krepi_stages.py` 校验（主线 G、C、A、X）。
