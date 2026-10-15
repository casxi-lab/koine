# CAS 0.5 阶段：当前状态

更新时间：2026-10-15（America/Los_Angeles）。范围与依赖见 [0.5 阶段计划](../../plans/cas-0.5.md)，技术契约见 [CAS 形式化验证契约](../../docs/architecture/cas-formal-verification.md)，CAS 总览见 [CAS 当前状态](cas.md)。规划经过见 [地基规划记录](../history/cas/2026-10-13-v05-foundation-planning.md)、[按阶段重新编号记录](../history/cas/2026-10-13-stage-milestones.md) 与 [文档与测试约定记录](../history/cas/2026-10-14-documentation-and-testing-conventions.md)；执行记录见 [约定落地与试点](../history/cas/2026-10-14-conventions-pilot.md) 、[algebra 测试迁移](../history/cas/2026-10-14-algebra-test-crate.md)、[源码按大类分组](../history/cas/2026-10-14-source-layout.md)、[公开接口清理](../history/cas/2026-10-14-public-api-cleanup.md)、[形式化工具链探查](../history/cas/2026-10-14-formal-toolchain-probe.md) 、[命令行用例文件与终端测试](../history/cas/2026-10-14-interface-cases.md) 、[功能文档批量迁移与平铺测试迁移](../history/cas/2026-10-14-feature-documents.md)、[外部参考答案的替代](../history/cas/2026-10-14-reference-replacement.md) 、[生成用例的失败报告、取消测试的确定性与文档验收](../history/cas/2026-10-14-test-determinism-and-doc-acceptance.md)、[Python 工具归档](../history/cas/2026-10-14-python-tools-archive.md)、[只装 Rust 的干净环境验收](../history/cas/2026-10-14-rust-only-acceptance.md) 、[形式化工程起步](../history/cas/2026-10-14-formal-engineering.md) 、[地基组件的规格](../history/cas/2026-10-14-component-specs.md) 、[地基契约、性质测试工具与代码形状资格](../history/cas/2026-10-15-foundation-contracts.md)、[`Limits` 与 `Context` 可扩展化、迭代上限改为结果状态](../history/cas/2026-10-15-context-interface-and-result-states.md)、[共享单变量接口、函数注册表迁移与注册表的证明目标](../history/cas/2026-10-15-field-interface-and-function-registry.md) 与 [块消元序与注册表的定义域和特殊值](../history/cas/2026-10-15-block-order-and-registry-items.md)。

0.5 阶段已开始执行文档与测试约定（cas/0.5/F10、cas/0.5/F11）：两项约定、`xtask` 骨架、两个功能的试点、与 `validate.py` 的对照以及旧文档的迁移映射已在 casxi-cas 完成并通过检查，经 [PR #11](https://github.com/erthoaers/casxi-cas/pull/11) 合并到 `main`（`45c34a4`）；algebra 大类的测试迁移经 [PR #12](https://github.com/erthoaers/casxi-cas/pull/12) 合并（`2e43e6c`）；源码按大类分组经 [PR #13](https://github.com/erthoaers/casxi-cas/pull/13) 合并（`4fdd242`）。公开接口清理（cas/0.5/F00）的约定、可扩展类型与关键字解析经 [PR #14](https://github.com/erthoaers/casxi-cas/pull/14) 合并（`faa5c53`）；命令行用例文件与终端测试（cas/0.5/F11/T03）经 [PR #15](https://github.com/erthoaers/casxi-cas/pull/15) 合并（`7546d14`）；功能文档批量迁移与平铺测试迁移（cas/0.5/F10/T04 及 cas/0.5/F11/T05 的测试迁移）按大类经 [PR #16](https://github.com/erthoaers/casxi-cas/pull/16) 至 [PR #24](https://github.com/erthoaers/casxi-cas/pull/24) 合并（`1818126`）；外部参考答案的替代（cas/0.5/F11/T04）经 [PR #25](https://github.com/erthoaers/casxi-cas/pull/25) 合并（`646ed13`）；生成用例的失败报告与取消测试的确定性（cas/0.5/F11/T05）经 [PR #26](https://github.com/erthoaers/casxi-cas/pull/26) 合并（`bf4b20f`）；文档验收（cas/0.5/F10/T05）经 [PR #27](https://github.com/erthoaers/casxi-cas/pull/27) 合并（`783312d`）；Python 工具以注解标签 `python-tools-v0.4` 固定后经 [PR #28](https://github.com/erthoaers/casxi-cas/pull/28) 从主线移除（`cb073fe`，cas/0.5/F11/T06），并在只装 Rust 的干净环境中验收通过（cas/0.5/F11/T07）。形式化验证 cas/0.5/V00 已开始：固定工具链、资格回归、提取边界试验、外部模型与差分检查、证明工程与目标登记、接入 `cargo xtask check` 的 required 门、变更影响检查与遗留清单已在 casxi-cas 的 `verify/formal-engineering` 分支完成，并以素数域机器字运算为试点目标通过本地门；首个提案 CAS-CTX-001 与 `Context` 规格已交付；该分支经 [PR #29](https://github.com/erthoaers/casxi-cas/pull/29) 合并到 `main`（`5406650`）。地基组件 cas/0.5/V02–V09 的规格任务（各组件的 T00）已在 `verify/component-specs` 交付：八份 `CAS-` 提案与十个规格模块，与 `Context` 规格一起登记在 `verification/targets.json` 的 `specifications` 中并由门构建、做公理审计；`Context` 规格同时补上了计划要求的调用帧核算上界与迭代上限的结果状态划分。经 [PR #31](https://github.com/erthoaers/casxi-cas/pull/31) 合并到 `main`（`b401d4b`）。地基组件 cas/0.5/F01–F03 已开始：三份契约与性质测试工具经 [PR #33](https://github.com/erthoaers/casxi-cas/pull/33)、[PR #34](https://github.com/erthoaers/casxi-cas/pull/34) 合并；函数注册表迁移、注册表的证明目标与共享单变量接口经 [PR #35](https://github.com/erthoaers/casxi-cas/pull/35)、[PR #36](https://github.com/erthoaers/casxi-cas/pull/36)、[PR #38](https://github.com/erthoaers/casxi-cas/pull/38) 合并（`4fb5e0e`）；块消元序与注册表的定义域和特殊值经 [PR #39](https://github.com/erthoaers/casxi-cas/pull/39)、[PR #40](https://github.com/erthoaers/casxi-cas/pull/40) 合并（`ceb17b9`）。cas/0.5/F04–F09 与 cas/0.5/V10 仍为 PLANNED / NOT RUN。状态值与含义遵循 [跟踪约定](../../docs/governance/tracking.md)；任务在开始执行后才增加状态行。

## 功能里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| cas/0.5/F00 | IN PROGRESS | NOT RUN | 公开接口的可扩展化与一致性清理；T00–T04 已合并（T01 经 casxi-cas PR #30，T03 经 PR #41）；T05 清理验收未开始 |
| cas/0.5/F01 | IN PROGRESS | NOT RUN | 0.5.0 地基：系数域抽象；T00 契约、T01 性质测试工具、T02 共享单变量接口与 T04 块消元序已合并，见任务表；T03 消元骨架与 T05 同态框架待开始 |
| cas/0.5/F02 | IN PROGRESS | NOT RUN | 0.5.0 地基：函数注册表；T00 记录模式与 T01 注册表迁移已合并，T02 的第 1–2 步（定义域与割线、特殊值与对称）已合并，第 3–4 步（导数、级数）待开始，第 5 步（数值分派）等 cas/0.5/F00/T03；T03 排在 T02 之后 |
| cas/0.5/F03 | IN PROGRESS | NOT RUN | 0.5.0 地基：特殊函数数值内核；T00 求值框架契约已合并；T01 所依赖的 cas/0.5/F02/T01 已合并，仍等另一会话的 cas/0.5/F00/T03 合并 |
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
| cas/0.5/F00/T01 | IN PROGRESS | PASS | 按 CAS-CTX-001 的可证明设计改写观测者、命令进入/离开与组合子；`Limits` 标注可扩展并提供 24 个 `with_*` 方法（467 处调用迁移）；1,089 个参数、92 个闭包参数与 2 个字段统一命名为 `context`，逐词元比较无其他改动；`5572469` 上 `cargo xtask check`（含证明门，883 项）通过；经 PR #30 合并；验收依赖 V01/T00 未结案 |
| cas/0.5/F00/T02 | COMPLETE | PASS | 99 个枚举与 13 个记录类型标注可扩展，4 个请求记录新增构造函数，仓库内其他 crate 改用构造函数与通配分支；提交 `64c0242`，干净工作树 `cargo xtask check` 通过，测试数不变；经 PR #14 合并 |
| cas/0.5/F00/T03 | IN PROGRESS | PASS | 规格 `Casxi.Spec.ResultStates` 先行并经两名审查者审查；删除 `ErrorKind::IterationLimit`，新增 `Bounded<T>`（29 个签名）、`EvaluationLimit` 与 `IntegrationLimit` 状态、`Value::IterationLimit`，21 个访问器改为 `Option`，根盒搜索在触限盒处继续；两处既有内层上限偏差一并修正；新增 25 个命令行用例；`4ec15a2` 上 `cargo xtask check --slow`（含证明门，1,051 项）通过；经 PR #41 合并；验收依赖 V01/T00 未结案 |
| cas/0.5/F00/T04 | COMPLETE | PASS | `Rounding`、`Property`、`Relation` 改为 `FromStr`；105 个 `storage_cost` 统一为 crate 内部签名，环境逐值成本改名 `environment_cost`；提交 `e5c877f`，干净工作树 `cargo xtask check`（497 项）与 `validate.py --functional-only` 通过；经 PR #14 合并 |
| cas/0.5/F01/T00 | COMPLETE | PASS | casxi-cas `docs/conventions/coefficient-fields.md`：域清单与规范形、零与单位约定、错误映射与优先级、按定义数据判等、同态图边表与平行路径、三值判零与主元、记账、共享单变量接口规则、性质测试义务、与 `Casxi.Spec.Fields`/`Monomials`/`Polynomials` 的逐项对应与当前偏差；提交 `133e463`，经 PR #33 合并（`5b93413`） |
| cas/0.5/F01/T01 | COMPLETE | PASS | crate 内部的性质测试框架与有理数、数域、素域三个适配器：环与域公理、对照独立模型的规范形、判零、带余除法、GCD 与 Bezout、同态律与平行路径交换、逐预算记账；36 个测试加 3 个慢测试，23 个注入变异全部检出，未发现生产代码缺陷；提交 `b309112`，经 [PR #34](https://github.com/erthoaers/casxi-cas/pull/34) 合并（`548c4f7`） |
| cas/0.5/F01/T02 | IN PROGRESS | PASS | crate 私有的 `CoefficientField`/`UnivariatePolynomials` 接口与一份共享的乘积、带余除法、求余、首一与数乘、Euclid 与扩展 GCD、求幂；有理数、数域与素域实例由钩子给出全部检查、计费与报错，素域委托已证明的元素运算；迁移测试在每个预算、调低限额、取消与过期上下文下与逐字副本一致，唯一的行为变化是素域零除数改报 `DivisionByZero`；性能修正后基准的退休指令数与基线相差约 1% 以内；以固定工具实际提取，切断 25 个遗留函数后三个实例与共享算法翻译并通过类型检查，另增 13 个资格用例；提交 `9020f30`、`3689db0`、`0ee6d98`，经 [PR #38](https://github.com/erthoaers/casxi-cas/pull/38) 合并（`4fb5e0e`）；依赖的 cas/0.5/V02/T00 未结案 |
| cas/0.5/F01/T04 | IN PROGRESS | PASS | 多元环记录系数域（目前只有有理数）；`MonomialOrder::block(first)` 为两个分次反字典序组成的块序，与规格 `blockFin grevlex grevlex` 一致，消元接受第一块恰为被消去变量的块序；比较函数改写后与旧比较穷举一致，旧序的 Groebner 基、消元、报错与计费不变；内层序固定为分次反字典序，列为偏差；提交 `0c41b47`，经 [PR #39](https://github.com/erthoaers/casxi-cas/pull/39) 合并；依赖的 cas/0.5/F01/T02 未结案 |
| cas/0.5/F02/T00 | COMPLETE | PASS | casxi-cas `docs/conventions/function-registry.md`：记录身份、六项内容与字段、判定标准、DLMF 来源与偏离、基线填写表、与 `Casxi.Spec.Functions` 的对应；注册名按资格回归改为字节数组；提交 `2922115`，经 PR #33 合并 |
| cas/0.5/F02/T01 | IN PROGRESS | PASS | `src/symbolic/functions/registry.rs`：11 条 `Copy` 记录（字节数组名称、元数、参数角色），顺序同规格的键，查找不计费；解析器查表、显示读记录，错误、位置与计费不变，迁移证据与边界测试固定旧行为；提交 `600d038`，经 [PR #35](https://github.com/erthoaers/casxi-cas/pull/35) 合并（`28ed37c`）；依赖的 cas/0.5/V03/T00 未结案 |
| cas/0.5/F02/T02 | IN PROGRESS | PASS | 第 1–2 步：第二张静态表 `ITEMS` 记录定义域、实值支撑、割线、周期、奇偶、符号规则、特殊点的值、值族与性质推断，构造调用、去周期、性质推断与连续性改为读表，构造次序与计费不变（约 145 万次逐预算对照与 59 项结果表），已证明的身份表与其变异不变；提交 `e3e00d2`，经 [PR #40](https://github.com/erthoaers/casxi-cas/pull/40) 合并；第 3–5 步未开始 |
| cas/0.5/F03/T00 | COMPLETE | PASS | casxi-cas `docs/conventions/numerical-evaluators.md`：验证顺序、结果划分、方法区域与分派、误差界与级数步约定、余项界、记账与差分证据；`Casxi.Spec.Enclosures` 随之改为规格版本 2（CAS-NUM-001 v2）；提交 `2922115`、`07ad783`，经 PR #33 合并 |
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
| cas/0.5/F11/T07 | COMPLETE | PASS | `cb073fe` 的全新克隆在 `env -i`、全新 rustup 与 cargo 目录、Python 与外部 CAS 守卫下 `cargo xtask check --slow` 通过（868 项，216 秒），守卫无调用；新旧覆盖对照见记录。PR #29 合并后 `cargo xtask check` 默认含形式化门，该条件改为 `--skip-formal`（用户 2026-10-14 决定） |

## 形式化验证里程碑

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| cas/0.5/V00 | IN PROGRESS | NOT RUN | 形式化工程与准入流程；T00–T03、T05 完成并通过本地门，T04 已开始（首个提案 CAS-CTX-001 与规格已交付，实现与证明未开始），见下方任务表；此前的 [工具链探查](../history/cas/2026-10-14-formal-toolchain-probe.md) 结论已被采纳 |
| cas/0.5/V01 | IN PROGRESS | NOT RUN | 请求预算与接口一致性，对应 cas/0.5/F00；T00 的规格与可证明设计已交付（见任务表）；按可证明设计改写的观测者与命令进入/离开已随 casxi-cas [PR #30](https://github.com/erthoaers/casxi-cas/pull/30) 合入 `main`（`79f2281`，另一会话执行，其任务记录由该会话补写），T01–T02 进行中：`context-budget` 目标在分支 `verify/context-budget` 上登记并通过目标门（22 个定理、5 个变异）；T03 依赖 F00/T05 |
| cas/0.5/V02 | IN PROGRESS | NOT RUN | 系数域与同态，对应 cas/0.5/F01；T00 的规格与可证明设计已交付（[CAS-FIELD-001](../../docs/proposals/cas-coefficient-fields.md)）；T01 所需的 cas/0.5/F01/T02 已合并，共享接口与三个实例已能以固定工具提取并通过类型检查，目标登记、`xtask` 的登记缺口、库模型与证明待做，见任务表 |
| cas/0.5/V03 | IN PROGRESS | NOT RUN | 函数注册表，对应 cas/0.5/F02；T00 的规格与可证明设计已交付（[CAS-FUNC-001](../../docs/proposals/cas-function-registry.md)）；T01 的 `function-registry` 目标已合并，T02 完成身份部分，内容事实等 cas/0.5/F02/T02 迁入记录，见任务表 |
| cas/0.5/V04 | IN PROGRESS | NOT RUN | 数值求值框架的误差界，对应 cas/0.5/F03；T00 的规格与可证明设计已交付（[CAS-NUM-001](../../docs/proposals/cas-numerical-evaluation.md)），T01–T03 等待 cas/0.5/F03 的实现，见任务表 |
| cas/0.5/V05 | IN PROGRESS | NOT RUN | 重写引擎的可靠性与终止，对应 cas/0.5/F04；T00 的规格与可证明设计已交付（[CAS-REWRITE-001](../../docs/proposals/cas-rewrite-engine.md)），T01–T03 等待 cas/0.5/F04 的实现，见任务表 |
| cas/0.5/V06 | IN PROGRESS | NOT RUN | 集合值与受控迭代，对应 cas/0.5/F05；T00 的规格与可证明设计已交付（[CAS-COLL-001](../../docs/proposals/cas-collections.md)），T01–T03 等待 cas/0.5/F05 的实现，见任务表 |
| cas/0.5/V07 | IN PROGRESS | NOT RUN | 机器浮点路径，对应 cas/0.5/F06；T00 的规格与可证明设计已交付（[CAS-FLOAT-001](../../docs/proposals/cas-binary64.md)），T01–T03 等待 cas/0.5/F06 的实现，见任务表 |
| cas/0.5/V08 | IN PROGRESS | NOT RUN | 稳定值编码，对应 cas/0.5/F07；T00 的规格与可证明设计已交付（[CAS-ENC-001](../../docs/proposals/cas-stable-encoding.md)），T01–T03 等待 cas/0.5/F07 的实现，见任务表 |
| cas/0.5/V09 | IN PROGRESS | NOT RUN | 渐近快速算术，对应 cas/0.5/F08；T00 的规格与可证明设计已交付（[CAS-FAST-001](../../docs/proposals/cas-fast-arithmetic.md)），T01–T03 等待 cas/0.5/F08 的实现，见任务表 |
| cas/0.5/V10 | PLANNED | NOT RUN | 地基证明组合与可信边界审计，对应 cas/0.5/F09 |

## 已执行的形式化任务

| ID | 工作状态 | 验证结果 | 说明 |
| --- | --- | --- | --- |
| cas/0.5/V00/T00 | COMPLETE | PASS | 与 System 相同的 Lean 4.31.0、Mathlib `v4.31.0`、Charon `7980165`、Aeneas `d119a47` 加已审查补丁；`cargo xtask formal setup` 从固定来源冷安装并封存（批次 `20261014T120000Z`，摘要 `a54fcab1…`）；26 例资格回归 QUALIFIED；nightly 与 stable 的差异登记在可信边界 |
| cas/0.5/V00/T01 | COMPLETE | PASS | 按条目限定的提取方式与不透明写法、整 crate 提取不可行的诊断；`num-bigint`/`num-rational`/`BTreeMap`/`Vec`/`String`/`Arc`/`Instant` 的 Lean 模型、`models.json` 登记（公理与锁定版本）与 10,815 例差分检查（0 不一致，负对照被拒绝）；`Instant::now` 与原子标志有意不建模，只作为经 `&mut` 观测者的观测 |
| cas/0.5/V00/T02 | COMPLETE | PASS | `verification/` Lake 工程、`targets.json` 目标登记、逐文件记录输入的运行收据与 `formal receipt` 校验、生成物不入库；本地门通过 |
| cas/0.5/V00/T03 | COMPLETE | QUALIFIED | `cargo xtask formal run` 门接入 `cargo xtask check`（`--skip-formal` 记 NOT_RUN）、`formal impact` 变更影响检查、4 个源码变异负例、工具与证明失败分开呈现；本地门 PASS，干净主机 bootstrap 与 CI 为 NOT RUN |
| cas/0.5/V00/T04 | IN PROGRESS | NOT RUN | CAS 规范、`CAS-` 编号与提案模板以 [CAS-CTX-001](../../docs/proposals/cas-context-budget.md) 生效；提案与规格两步已交付，实现与证明未开始，全流程尚未走通 |
| cas/0.5/V00/T05 | COMPLETE | PASS | `verification/legacy.json` 以 `cb073fe` 为基线登记 2,519 个未证明生产函数，另 4 个由试点目标 prime-field 证明；清单只因证明而缩小 |
| cas/0.5/V01/T00 | IN PROGRESS | PASS | `verification/Casxi/Spec/Context.lean`：记账、错误优先级、时钟读取点、命令深度、调用帧与临时量核算的上界（不变量 `FramesFit`）以及迭代上限作为结果状态的划分（`iterate`、`Run.report`、`liftInner`），53 个登记定理，由门构建并做公理审计；可证明设计（`&mut` 观测者、命令进入/离开成对方法、组合子改写）写入提案，实现已随 casxi-cas PR #30 合入；依赖 V00/T04 未结案 |
| cas/0.5/V02/T00 | IN PROGRESS | PASS | `Casxi.Spec.Fields`、`Monomials`、`Polynomials`（90、41、49 个定理）：有理数、机器字素域与数域的规范表示及其到 `ℚ`、`ZMod p`、`AdjoinRoot m` 的解释与唯一性，三值判零，带错误种类与优先级的运算层（数域不匹配先于除零），记账不退还已扣的计费与整数位数限额；`lex`、`grlex` 取 Mathlib，构造 `grevlex` 与环变量上的块消元序并证明全序、良基、与乘法相容和消元性质，多元除法契约；带余除法与首一 GCD 的唯一性，一元与多元分式域的既约形式，存储表示的解释，映射失败为结果状态的部分同态；需求与留给 T01–T03 的义务见 [CAS-FIELD-001](../../docs/proposals/cas-coefficient-fields.md)；依赖 V00/T04 未结案 |
| cas/0.5/V03/T00 | IN PROGRESS | PASS | `Casxi.Spec.Functions`（120 个定理）：十一条记录的名称、元数与查找（全函数、唯一），以 Mathlib 为语义且定义域显式的 `semantics`，先报元数（语法）错误再报定义域错误的 `call`，按功能文档区分的三种指数语义；特殊值、定义域、导数（全纯与实路径）、恒等式（精确与保持定义域两种）与割线（在负实轴上锐利）各类事实的命题形式都绑定 `semantics`，现有函数的事实逐条证明；需求与留给 T01–T03 的义务见 [CAS-FUNC-001](../../docs/proposals/cas-function-registry.md)；依赖 V00/T04 未结案 |
| cas/0.5/V03/T01 | IN PROGRESS | PASS | `function-registry` 目标：以 `lookup`、`record`、`Function::id`、`Function::head` 为根提取注册表，无外部项、库模型与受信公理；登记数据经提取得到，不另抄 Lean 表；资格用例 `literal-variant-match`；提交 `be605a8`，经 [PR #36](https://github.com/erthoaers/casxi-cas/pull/36) 合并（`0a3a116`）；依赖的 cas/0.5/V03/T00 未结案 |
| cas/0.5/V03/T02 | IN PROGRESS | QUALIFIED | 已证明的部分：`Casxi.Proofs.FunctionRegistry` 的 20 个定理，覆盖表与规格键的名称、长度、元数和顺序，`lookup` 为全函数且在 UTF-8 名称上精化规格的查找，元数恰好给出 `call` 的语法错误，调用头与 `sqrt` 为次数 2 的 `rootn`；14 个变异全部被拒绝，只依赖标准公理。未覆盖：六项内容的事实（等 cas/0.5/F02/T02 迁入记录后逐条证明）、规格没有命题形式的参数角色与零填充（只作约定固定）、解析器与显示 |
| cas/0.5/V04/T00 | IN PROGRESS | PASS | `Casxi.Spec.Enclosures`（157 个定理，规格版本 2：级数步、指数端点顺序与计费按代码对齐）：有理端点区间各运算的包含性、向外舍入契约、单调内核、级数与交错级数、连分式与递推的误差界陈述、定义域三分、结果状态与评估、保护位序列与重试规则、二进制分裂 `(P, Q, T)` 的精确性；需求与留给 T01–T03 的义务见 [CAS-NUM-001](../../docs/proposals/cas-numerical-evaluation.md)；依赖 V00/T04 未结案 |
| cas/0.5/V05/T00 | IN PROGRESS | PASS | `Casxi.Spec.Rewriting`（69 个定理）：带定义域的表达式语义、交换结合等价保持解释、匹配正确性与确定性、三值守卫、规则可靠性与条件写回、改写步的同余与预算下的策略轨迹、只在可靠候选中选优，含不可靠规则的反例；需求与留给 T01–T03 的义务见 [CAS-REWRITE-001](../../docs/proposals/cas-rewrite-engine.md)；依赖 V00/T04 未结案 |
| cas/0.5/V06/T00 | IN PROGRESS | PASS | `Casxi.Spec.Collections`（73 个定理）：集合值类型、从 0 开始的索引与半开切片、记录与关联表、多维数组与矩阵转换、成本按 UTF-8 字节可加、先检后分配、原子赋值与 `ResourceLimit`、在计费上下文中运行的循环在额度内终止、物化不漏元素；需求与留给 T01–T03 的义务见 [CAS-COLL-001](../../docs/proposals/cas-collections.md)；依赖 V00/T04 未结案 |
| cas/0.5/V07/T00 | IN PROGRESS | PASS | `Casxi.Spec.Binary64`（160 个定理）：参数化的 binary64 格式、最近偶舍入（溢出与带符号零）、定向舍入、IEEE 运算与 NaN 传播、单次舍入的 `fma`、TwoSum/TwoProduct 与误差界义务、向外舍入区间的包含性与错误/待定划分、双双精度、只在残差检验通过时出证书的后验验证桥；需求与留给 T01–T03 的义务见 [CAS-FLOAT-001](../../docs/proposals/cas-binary64.md)；依赖 V00/T04 未结案 |
| cas/0.5/V08/T00 | IN PROGRESS | PASS | `Casxi.Spec.Encoding`（97 个定理）：值分类与同值、规范形（含多项式变量名）、具体编解码器的往返、单射与规范字节、版本与标签、读取元素前按节点预算检查限额、快照的名称顺序与接收方重验、存储格式与验证器重跑、摘要只依赖编码；需求与留给 T01–T03 的义务见 [CAS-ENC-001](../../docs/proposals/cas-stable-encoding.md)；依赖 V00/T04 未结案 |
| cas/0.5/V09/T00 | IN PROGRESS | PASS | `Casxi.Spec.FastArithmetic`（86 个定理）：中国剩余的存在与唯一、有理重建在 `2ND < m` 下的唯一性与契约、Karatsuba 对任意阈值等于朴素乘积、Kronecker 打包、数论变换契约、Newton 除法与半 GCD 归结到带余除法与 GCD 的唯一性、多模方法的验证谓词蕴含正确性、机器字乘积的 `u64` 上界；需求与留给 T01–T03 的义务见 [CAS-FAST-001](../../docs/proposals/cas-fast-arithmetic.md)；依赖 V00/T04 未结案 |

## 下一步

1. 地基组件的下一批：cas/0.5/V02/T01 补 `xtask` 的两处登记缺口（默认方法的键名、派生 `Clone` 实现），登记 `univariate-arithmetic` 目标并证明共享算法的结构引理，外部项（`BTreeMap` 的迭代、`range` 与 `entry`，`Ratio`、`BigInt`）先作为假设，再补库模型；cas/0.5/F01/T05 同态框架与 cas/0.5/F01/T03 消元骨架；cas/0.5/F02/T02 第 3–4 步（导数、级数与渐近），之后才做 cas/0.5/F02/T03 多参数调用节点。cas/0.5/F03/T01 与 cas/0.5/F02/T02 第 5 步等另一会话的 cas/0.5/F00/T03 合并后开始。cas/0.5/V03/T02 的内容事实随 cas/0.5/F02/T02 迁入记录逐步证明，`str::as_bytes` 的库模型只在 cas/0.5/V03/T03 提取解析器时需要。
2. 地基组件的规格已合并。各提案列出的 T01–T03 义务（例如 binary64 舍入的半 ulp 界、TwoSum 的精确性、数值内核的余项界、内置规则逐条可靠）随对应功能任务的实现进入提取与精化证明。
3. [CAS-CTX-001](../../docs/proposals/cas-context-budget.md) 的可证明设计（`&mut` 观测者、命令进入/离开成对方法）已随 casxi-cas PR #30 合入 `main`；接着做 cas/0.5/V01/T01–T03：对新的 `src/context.rs` 提取、精化证明到 `Casxi.Spec.Context` 并登记目标 `context-budget`，使 cas/0.5/V00/T04 与 cas/0.5/V01/T00 结案。
4. 文档与测试迁移中发现、尚未修改的实现问题待安排：`dmat-*`/`fmat-*` 无操作数时落入 `simplify` 并以 0 退出、`lu` 系列分派分支不可达、操作数错误与 `--work` 的退出码和提示不一致、单次命令行 `member` 总在空环境执行、`FunctionExpression::expanded` 对和的指数不规范排序，详见 [功能文档批量迁移](../history/cas/2026-10-14-feature-documents.md) 与 [外部参考答案的替代](../history/cas/2026-10-14-reference-replacement.md)。
5. casxi-cas 主线已没有 CI 工作流；是否新增运行 `cargo xtask check` 的工作流待定；若新增，须同时决定形式化门在 CI 中的运行方式。
