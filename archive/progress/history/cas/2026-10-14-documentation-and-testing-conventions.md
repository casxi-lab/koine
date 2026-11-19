# 2026-10-14 CAS 功能文档与测试约定规划

用户认为 casxi-cas 的文档格式与结构混乱，测试大量依赖随用随加的 Python 脚本，要求先定立文档约定（每个功能给出接口、用例、原理、参考、代码位置与形式化定理，并能结构化快速查找），并把测试统一到固定的 Rust 测试框架。规划问答中选定：文档约定先覆盖 casxi-cas 的功能文档；完全去掉外部参考系统；采用 cargo test 加少量锁定版本的开发依赖；性能与发布相关的 Python 工具归档。本记录是规划记录，没有改动 casxi-cas。

## 依据

2026-10-14 核对 casxi-cas 的 `origin/main@9d14d31`：`docs/` 53 份平铺文档，`tests/` 80 个平铺集成测试，`fixtures/` 43 份数据，`scripts/` 151 个 Python 脚本（约 2 MB），其中约 50 个生成或核对外部参考答案，39 个是脚本自测，约 20 个以上服务性能与发布，另有验证总入口 `validate.py`。

## 产出

- [CAS 功能文档与测试约定](../../../docs/governance/cas-documentation-and-testing.md)：功能文档的目录、功能 ID、元数据字段、固定章节、反向标注、生成目录与查找、文档校验；测试的唯一入口、`xtask` 编排、目录结构、测试类别、独立答案来源、数据格式、确定性规则、工具归档与迁移原则。
- [ADR-0011](../../../../docs/decisions/0011-cas-documentation-and-testing-conventions.md)：决策、代价（失去外部系统给出的独立答案）与复核条件。
- [0.5 阶段计划](../../../plans/archive/cas-0.5.md)：新增 cas/0.5/F10（功能文档约定与迁移，6 个任务）与 cas/0.5/F11（测试体系统一，8 个任务）；cas/0.5/F00/T00 依赖两项约定的落地与 `xtask` 骨架，cas/0.5/V00/T03 的证明门经 `xtask` 调用，cas/0.5/F09/T00 的覆盖审计包含两项新里程碑；涉及外部参考套件的验收表述改为新的测试入口。
- [CAS 交付计划](../../../plans/archive/cas.md) 的功能验收共同要求去掉参考 CAS 对照；研究总览注明详细文档中的参考系统只作研究对照。

## 边界

- 新里程碑为 PLANNED / NOT RUN；没有在 casxi-cas 中创建约定文件、`xtask`、移动文档或测试、删除脚本。
- 开发依赖的具体 crate（proptest、trycmd、rexpect）与测试数据格式是候选，在 cas/0.5/F11/T00 中确定。
- 没有同步 Linear。
