# CAS 0.5 阶段：当前状态

更新时间：2026-10-14（America/Los_Angeles）。范围与依赖见 [0.5 阶段计划](../../plans/cas-0.5.md)，技术契约见 [CAS 形式化验证契约](../../docs/architecture/cas-formal-verification.md)，CAS 总览见 [CAS 当前状态](cas.md)。规划经过见 [地基规划记录](../history/cas/2026-10-13-v05-foundation-planning.md)、[按阶段重新编号记录](../history/cas/2026-10-13-stage-milestones.md) 与 [文档与测试约定记录](../history/cas/2026-10-14-documentation-and-testing-conventions.md)；执行记录见 [约定落地与试点](../history/cas/2026-10-14-conventions-pilot.md) 、[algebra 测试迁移](../history/cas/2026-10-14-algebra-test-crate.md)、[源码按大类分组](../history/cas/2026-10-14-source-layout.md)、[公开接口清理](../history/cas/2026-10-14-public-api-cleanup.md)、[形式化工具链探查](../history/cas/2026-10-14-formal-toolchain-probe.md) 、[命令行用例文件与终端测试](../history/cas/2026-10-14-interface-cases.md) 、[功能文档批量迁移与平铺测试迁移](../history/cas/2026-10-14-feature-documents.md)、[外部参考答案的替代](../history/cas/2026-10-14-reference-replacement.md) 、[生成用例的失败报告、取消测试的确定性与文档验收](../history/cas/2026-10-14-test-determinism-and-doc-acceptance.md)、[Python 工具归档](../history/cas/2026-10-14-python-tools-archive.md) 与 [只装 Rust 的干净环境验收](../history/cas/2026-10-14-rust-only-acceptance.md)。

0.5 阶段已开始执行文档与测试约定（cas/0.5/F10、cas/0.5/F11）：两项约定、`xtask` 骨架、两个功能的试点、与 `validate.py` 的对照以及旧文档的迁移映射已在 casxi-cas 完成并通过检查，经 [PR #11](https://github.com/erthoaers/casxi-cas/pull/11) 合并到 `main`（`45c34a4`）；algebra 大类的测试迁移经 [PR #12](https://github.com/erthoaers/casxi-cas/pull/12) 合并（`2e43e6c`）；源码按大类分组经 [PR #13](https://github.com/erthoaers/casxi-cas/pull/13) 合并（`4fdd242`）。公开接口清理（cas/0.5/F00）的约定、可扩展类型与关键字解析经 [PR #14](https://github.com/erthoaers/casxi-cas/pull/14) 合并（`faa5c53`）；命令行用例文件与终端测试（cas/0.5/F11/T03）经 [PR #15](https://github.com/erthoaers/casxi-cas/pull/15) 合并（`7546d14`）；功能文档批量迁移与平铺测试迁移（cas/0.5/F10/T04 及 cas/0.5/F11/T05 的测试迁移）按大类经 [PR #16](https://github.com/erthoaers/casxi-cas/pull/16) 至 [PR #24](https://github.com/erthoaers/casxi-cas/pull/24) 合并（`1818126`）；外部参考答案的替代（cas/0.5/F11/T04）经 [PR #25](https://github.com/erthoaers/casxi-cas/pull/25) 合并（`646ed13`）；生成用例的失败报告与取消测试的确定性（cas/0.5/F11/T05）经 [PR #26](https://github.com/erthoaers/casxi-cas/pull/26) 合并（`bf4b20f`）；文档验收（cas/0.5/F10/T05）经 [PR #27](https://github.com/erthoaers/casxi-cas/pull/27) 合并（`783312d`）；Python 工具以注解标签 `python-tools-v0.4` 固定后经 [PR #28](https://github.com/erthoaers/casxi-cas/pull/28) 从主线移除（`cb073fe`，cas/0.5/F11/T06），并在只装 Rust 的干净环境中验收通过（cas/0.5/F11/T07）。形式化方面只做了工具链与提取探查，尚未建立证明工程；其余里程碑仍为 PLANNED / NOT RUN。状态值与含义遵循 [跟踪约定](../../docs/governance/tracking.md)；任务在开始执行后才增加状态行。

## 功能里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| cas/0.5/F00 | IN PROGRESS | NOT RUN | 公开接口的可扩展化与一致性清理；T00、T02、T04 已合并，T01、T03 等待 cas/0.5/V01/T00 的规格 |
| cas/0.5/F01 | PLANNED | NOT RUN | 0.5.0 地基：系数域抽象 |
| cas/0.5/F02 | PLANNED | NOT RUN | 0.5.0 地基：函数注册表 |
| cas/0.5/F03 | PLANNED | NOT RUN | 0.5.0 地基：特殊函数数值内核 |
| cas/0.5/F04 | PLANNED | NOT RUN | 0.5.0 地基：重写引擎 |
| cas/0.5/F05 | PLANNED | NOT RUN | 0.5.0 地基：集合值与受控迭代 |
| cas/0.5/F06 | PLANNED | NOT RUN | 0.5.0 地基：机器浮点路径 |
| cas/0.5/F07 | PLANNED | NOT RUN | 0.5.0 地基：稳定值编码 |
| cas/0.5/F08 | PLANNED | NOT RUN | 0.5.0 地基：渐近快速算术 |
| cas/0.5/F09 | PLANNED | NOT RUN | 0.5.0 地基：地基综合验收与移交 |
| cas/0.5/F10 | COMPLETE | PASS | 功能文档约定与迁移；T00–T06 全部完成，见下方任务表；定理的反向标注待形式化工程建立后随各定理补上 |
| cas/0.5/F11 | COMPLETE | PASS | 测试体系统一；T00–T07 全部完成，测试只经 `cargo test` 与 `cargo xtask check` 运行，见下方任务表 |

## 已执行任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| cas/0.5/F00/T00 | COMPLETE | PASS | `docs/conventions/public-api.md` 与 `docs/api-changes.md`：参数名、错误与结果状态、可扩展枚举（七个闭合枚举除外）与记录类型、`Limits` 构造、`parse` 与关键字 `FromStr`、内部存储成本、现存偏差与 CLI/REPL 不变范围；提交 `2c79d47`，经 PR #14 合并 |
| cas/0.5/F00/T02 | COMPLETE | PASS | 99 个枚举与 13 个记录类型标注可扩展，4 个请求记录新增构造函数，仓库内其他 crate 改用构造函数与通配分支；提交 `64c0242`，干净工作树 `cargo xtask check` 通过，测试数不变；经 PR #14 合并 |
| cas/0.5/F00/T04 | COMPLETE | PASS | `Rounding`、`Property`、`Relation` 改为 `FromStr`；105 个 `storage_cost` 统一为 crate 内部签名，环境逐值成本改名 `environment_cost`；提交 `e5c877f`，干净工作树 `cargo xtask check`（497 项）与 `validate.py --functional-only` 通过；经 PR #14 合并 |
| cas/0.5/F10/T00 | COMPLETE | PASS | `docs/conventions/documentation.md`：九个大类、功能 ID、元数据字段（不含里程碑）、九个固定章节、`//! Feature:` 反向标注 |
| cas/0.5/F10/T01 | COMPLETE | PASS | `cargo xtask docs check`、`index`、`find`；人为制造的未知公开项与命令、章节错序、用例无测试、失效链接均被拒绝 |
| cas/0.5/F10/T02 | COMPLETE | PASS | 试点 `cas.core.context` 与 `cas.algebra.factorization`：两份功能文档、5 个源码文件标注、`tests/core` 与 `tests/algebra` 各 11 项测试 |
| cas/0.5/F10/T03 | COMPLETE | PASS | `docs/conventions/feature-migration.md`：53 份旧文档逐份给出去处，拟定 48 个功能 ID 及主要模块，13 份性能、发布与参考文档随工具归档；缺口与重复列明；所引源码路径均存在 |
| cas/0.5/F10/T04 | COMPLETE | PASS | 48 份功能文档（新写 46 份）、284 个用例及其 `exN_` 测试、165/169 个源码文件标注、删除 36 份旧文档；按大类九个 PR 合并（#16–#24），每个 PR 的 `cargo xtask check` 与 `validate.py --functional-only` 均通过 |
| cas/0.5/F10/T05 | COMPLETE | PASS | 文档检查新增反向检查：每个源码文件属于某个功能（crate 根与只声明子模块的文件除外）、每条标注被所指功能文档列出、每个测试模块被某份文档列出；9 个单元测试文件列入 `tests`；5 个反例均被拒绝；`d101fa3` 上 `cargo xtask check` 通过；经 PR #27 合并 |
| cas/0.5/F10/T06 | COMPLETE | PASS | 整模块移入 `algebra/`、`equations/`、`linear_algebra/`，`functions` 并入 `symbolic`，`model` 与 `certified_roots` 并入 `nonlinear`，core 与 interface 留在顶层；公开接口 280 项前后一致；86 个文件均识别为改名；`cargo xtask check` 与 `validate.py --functional-only` 通过；本仓库 102 处源码路径同步 |
| cas/0.5/F11/T00 | COMPLETE | PASS | `docs/conventions/testing.md`：目录结构、六个测试类别、独立答案来源、确定性规则；开发依赖暂为空 |
| cas/0.5/F11/T01 | COMPLETE | PASS | 在 `a0b300b` 的干净工作树上 `cargo xtask check`（八步）与 `validate.py --functional-only` 均通过；Rust 测试数逐项对应，Python 独有的步骤分别归入 F11/T03、T04、T06 |
| cas/0.5/F11/T02 | COMPLETE | PASS | algebra 大类 9 个测试文件（60 项）并入 `tests/algebra`，每个功能一个模块、模块内按类别分组；共享辅助代码 `tests/support/mod.rs`；测试函数体逐项比对不变；debug 与 release 均 494 项通过；构建时间对比见记录 |
| cas/0.5/F11/T03 | COMPLETE | PASS | 340 次命令行调用中 334 次改为 344 个 trycmd 用例文件，6 次保留在 Rust；伪终端测试覆盖提示符、会话命令、三种退出方式并重放 470 条命令会话；开发依赖 `trycmd`、`rexpect`；`7683f02` 上 `cargo xtask check`（473 项）与 `validate.py --functional-only` 通过；经 PR #15 合并 |
| cas/0.5/F11/T04 | COMPLETE | PASS | 25 个外部参考套件逐项清点：可独立复现的检查改写为 108 个 Rust 测试（4 个慢测试由 `--slow` 运行）与 6 个命令行用例，只删去与其他浮点求解器的一致性比较；33 份功能文档写明覆盖变化；`acd6e6b` 上 `cargo xtask check --slow`（868 项）与 `validate.py --functional-only` 通过；经 PR #25 合并 |
| cas/0.5/F11/T05 | COMPLETE | PASS | 63 个平铺测试文件中的 322 个测试随各大类 PR 移入类别子模块，函数体逐个比对；生成用例固定种子，失败时报告种子与用例，暴露缺陷的用例转为 `regressions` 固定输入；3 个依赖时序的取消测试改为只能由取消结束，压力运行无失败；经 PR #16–#24 与 #26 合并；剩余属于剖析工具的两个平铺文件随 T06 处理 |
| cas/0.5/F11/T06 | COMPLETE | PASS | 注解标签 `python-tools-v0.4`（`783312d`）固定后移除 183 个文件（验证驱动、生成器、参考套件、终端脚本、剖析、外部性能对照、发布证据、自测、工作流与 13 份文档）；两个语料测试移入大类 crate；`docs/archived-tools.md` 说明标签、替代与恢复；`359909e` 上 `cargo xtask check --slow`（868 项）通过；经 PR #28 合并 |
| cas/0.5/F11/T07 | COMPLETE | PASS | `cb073fe` 的全新克隆在 `env -i`、全新 rustup 与 cargo 目录、Python 与外部 CAS 守卫下 `cargo xtask check --slow` 通过（868 项，216 秒），守卫无调用；新旧覆盖对照见记录 |

## 形式化验证里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| cas/0.5/V00 | IN PROGRESS | NOT RUN | 形式化工程与准入流程；完成工具链与提取探查（System 固定版本可复用，请求上下文可端到端提取，三份单变量多项式实现受工具限制无法提取），尚未在 casxi-cas 建立配方或证明目录 |
| cas/0.5/V01 | PLANNED | NOT RUN | 请求预算与接口一致性，对应 cas/0.5/F00 |
| cas/0.5/V02 | PLANNED | NOT RUN | 系数域与同态，对应 cas/0.5/F01 |
| cas/0.5/V03 | PLANNED | NOT RUN | 函数注册表，对应 cas/0.5/F02 |
| cas/0.5/V04 | PLANNED | NOT RUN | 数值求值框架的误差界，对应 cas/0.5/F03 |
| cas/0.5/V05 | PLANNED | NOT RUN | 重写引擎的可靠性与终止，对应 cas/0.5/F04 |
| cas/0.5/V06 | PLANNED | NOT RUN | 集合值与受控迭代，对应 cas/0.5/F05 |
| cas/0.5/V07 | PLANNED | NOT RUN | 机器浮点路径，对应 cas/0.5/F06 |
| cas/0.5/V08 | PLANNED | NOT RUN | 稳定值编码，对应 cas/0.5/F07 |
| cas/0.5/V09 | PLANNED | NOT RUN | 渐近快速算术，对应 cas/0.5/F08 |
| cas/0.5/V10 | PLANNED | NOT RUN | 地基证明组合与可信边界审计，对应 cas/0.5/F09 |

## 下一步

1. cas/0.5/V00/T00：按 [形式化工具链探查](../history/cas/2026-10-14-formal-toolchain-probe.md) 的结论，在 casxi-cas 建立复用 System 固定版本的工具配方、准备步骤与资格回归，并登记与 System 的差异。
2. cas/0.5/V00/T01：以请求上下文的限定提取为首个目标；对循环内提前返回、返回借用的闭包、`impl FnOnce(&mut Context)` 等阻塞写法，决定是约束待证明代码的写法还是做窄范围的工具适配。
3. cas/0.5/F00/T01 实施前，解决参数名 `context` 与生成的 Lean 命名空间冲突：重命名私有模块 `context`、给 Aeneas 打补丁或调整约定，三者择一。
4. 各组件的规格任务（cas/0.5/V01/T00 至 cas/0.5/V09/T00）先于对应功能任务的实现开始。
5. 文档与测试迁移中发现、尚未修改的实现问题待安排：`dmat-*`/`fmat-*` 无操作数时落入 `simplify` 并以 0 退出、`lu` 系列分派分支不可达、操作数错误与 `--work` 的退出码和提示不一致、单次命令行 `member` 总在空环境执行、`FunctionExpression::expanded` 对和的指数不规范排序，详见 [功能文档批量迁移](../history/cas/2026-10-14-feature-documents.md) 与 [外部参考答案的替代](../history/cas/2026-10-14-reference-replacement.md)。
6. casxi-cas 主线已没有 CI 工作流；是否新增运行 `cargo xtask check` 的工作流待定。
