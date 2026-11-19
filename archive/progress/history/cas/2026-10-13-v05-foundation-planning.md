# 2026-10-13 CAS 0.5.0 地基与形式化规划

用户在审阅 [CAS 目标功能全集](../../../plans/archive/cas-target-scope.md) 与参考库对照后作出三项决定：0.5.0 先专注于横切前置工程的实现，先把底层地基设计好再向上拓展功能；把形式化证明引入 CAS，考虑通过 Aeneas 与 Charon 把证明固化为开发流程的一部分；之前规划的性能工作里程碑暂时到 0.4.0 为止，不再每个小版本都进行性能测试和优化。随后在规划问答中选定：形式化工作使用独立的 `cas/V` 编号序列；`num-bigint` 保留并列入可信边界；0.5.0 的首批证明尽量覆盖全部地基组件；规划完成后提交、推送并合并。本记录是规划记录，不是功能或证明验收。

## 产出

- [ADR-0010](../../../../docs/decisions/0010-cas-foundations-and-formal-verification.md)：记录上述决定、取舍与复核条件。
- [功能计划](../../../plans/archive/cas-0.5.md)：新增 cas/F41–F50 共十个里程碑及其任务与依赖。cas/F41 是接口清理，承接全集改动清单的第 1 至 6 项；cas/F42–F49 依次对应 X1–X8；cas/F50 是地基综合验收。原计划"按实测准入"的事项（中点半径数类型、重写引擎的多对一索引、整数层快速算法）不在 0.5.0 范围。
- [形式化验证计划](../../../plans/archive/cas-0.5.md) 与 [验证状态](../../archive/cas-0.5.md)：新建第三条主线，cas/V00 为形式化工程与准入流程，cas/V01–V09 对应各地基组件的规格与证明，cas/V10 为组合与可信边界审计。
- [CAS 形式化验证契约](../../../../docs/architecture/cas-formal-verification.md) 与 [CAS 证明驱动开发规范](../../../docs/governance/cas-proof-development.md)：证明层次、验收门、可信边界、提取资格与构建纪律；开发流程沿用 System 规范并按 CAS 调整，功能验收与形式化验收分开记录。
- [版本计划](../../../plans/archive/cas-versions.md)：新增 0.5.x 阶段与"性能节奏暂停"规则；0.3 批次的首轮优化与 0.4 批次的性能阶段不再排期。[性能计划](../../../plans/archive/cas-performance.md) 与性能状态页同步注明 cas/P07 的 T05–T06 不再排期。
- 编号校验脚本支持 `cas/V` 序列：V 任务不得依赖性能任务，V 里程碑必须有状态行；新增 5 个回归测试，并调整版本次序测试以覆盖 0.5.x 行。
- 入口与同步：CAS 交付计划改为三条主线；README、仓库地图、功能状态页、CAS 总览与目标功能全集的相关表述同步更新。

## 边界

- 全部新里程碑为 PLANNED / NOT RUN。没有在 casxi-cas 中安装工具、建立证明目录、提取或证明任何代码，也没有改动实现仓库。
- 形式化验证契约中关于 Charon、Aeneas、Lean 与 Mathlib 能力的陈述是规划依据，未经 casxi-cas 上的实际提取试验验证；cas/V00/T01 负责实际验证。
- 性能节奏暂停不撤销 0.4 范围内已开始的性能任务，也不追改既有性能成绩与历史收据。
- 没有同步 Linear。

## 校验

在独立 worktree 的 `docs/cas-v05-foundation` 分支上执行 `.venv/bin/python scripts/check-docs.py`、`.venv/bin/python -m unittest discover -s scripts -p test_cas_tracks.py` 与 `git diff --check`，结果见提交时的检查输出。结果只适用于文档的链接、锚点、编号、依赖与结构一致性。
