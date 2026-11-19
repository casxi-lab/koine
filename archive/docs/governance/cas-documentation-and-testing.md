# CAS 功能文档与测试约定

> **只适用于冻结的 casxi-cas。** casxi-cas 于 2026-11-05 冻结在 `f2d2fba26cbf09474e6df8e59650014ae58dec78`，CAS 改在 kalyx 从地基重建（[ADR-0024](../../../docs/decisions/0024-kalyx-refoundation.md)）；本页只用于阅读冻结前的记录，正文不再修改。kalyx 不沿用本页，以 [kalyx 交付计划](../../../plans/kalyx.md) 与 ADR-0024 为准，ADR-0011 对 kalyx 的适用见 ADR-0024 决策 14。

本约定规定 casxi-cas 的功能文档如何组织、怎样结构化查找，以及测试如何统一到固定的 Rust 测试框架。决策理由见 [ADR-0011](../../../docs/decisions/0011-cas-documentation-and-testing-conventions.md)，落地工作由 [0.5 阶段计划](../../plans/archive/cas-0.5.md) 的 cas/0.5/F10 与 cas/0.5/F11 承担。本页是协调层的设计；约定落地后，casxi-cas 以英文的 `CONTRIBUTING.md` 与 `docs/conventions/` 保存可执行的版本，本页只保留设计依据与边界，不重复维护细则。地基组件的文档与全部目标域的功能索引位于 casxi-cas 的 `docs/domains/`，规则见该仓库 `docs/conventions/documentation.md` 的“Domain documents”一节。

现状（2026-10-14 核对 casxi-cas 的 `main`）：`docs/` 下 53 份按主题平铺的契约文档，章节与详略各不相同；`tests/` 下 80 个平铺的集成测试文件；`fixtures/` 下 43 份数据；`scripts/` 下 151 个 Python 脚本，其中约 50 个生成或核对独立参考答案（SymPy、mpmath、SciPy、python-flint、Sage、Giac），39 个是给脚本自身写的测试，约 20 个以上服务性能画像与发布资格，另有 `validate.py` 作为验证总入口。

## 适用范围

- 适用于 casxi-cas 的功能文档、测试代码、测试数据与验证编排。
- casxi-build 的中文协调文档继续遵循 [开发约定](../../../CONTRIBUTING.md) 与 [跟踪约定](../../../docs/governance/tracking.md)，只增加以下引用规则：引用 CAS 功能时写功能文档 ID（例如 `cas.algebra.factorization`），使两个仓库可以互相查找；引用地基组件时写 casxi-cas 组件路径（例如 `docs/domains/cross-cutting/rewriting/`），引用需求时写需求 ID（例如 `RW-R03`）。
- 形式化证明的工程规则见 [CAS 证明驱动开发规范](cas-proof-development.md)；本约定只规定文档与测试如何引用证明。

## 功能文档

### 一个功能一份文档

功能是可以独立说明、调用和验收的一组能力，例如"单变量多项式分解""稀疏迭代求解""请求预算"。每个功能恰好一份文档，位于 `docs/features/<area>/<feature>.md`；`area` 取少量稳定的大类，清单为 `core`、`symbolic`、`algebra`、`equations`、`linear-algebra`、`numerics`、`nonlinear`、`environment`、`interface`，以 casxi-cas 的 `docs/conventions/documentation.md` 为准，新增大类时同步修改该清单。架构、约定和跨功能的语义说明放在 `docs/architecture/` 与 `docs/conventions/`，不算功能文档。地基组件的契约位于 `docs/domains/cross-cutting/<组件>/contract.md`；`docs/conventions/` 只保留全仓约定（`documentation.md`、`public-api.md`、`testing.md`）。

每份功能文档有稳定的功能 ID，形式为 `cas.<area>.<feature>`，全小写，用连字符分词。ID 一经发布不改不复用；功能拆分或合并时保留旧 ID 作为别名并写明去向。

### 元数据

文档开头是一段受检的元数据块，供脚本解析和建立索引。字段如下，细则以 casxi-cas 的约定为准：

| 字段 | 内容 | 校验 |
| --- | --- | --- |
| `id` | 功能 ID | 全局唯一，与文件路径一致 |
| `title` | 英文标题 | 非空 |
| `status` | `implemented`、`partial`、`planned` 之一 | 取值合法 |
| `since` | 首次交付的版本 | 合法版本号 |
| `modules` | 实现所在的源码路径 | 路径存在 |
| `items` | 公开的 Rust 项，例如 `Polynomial::factor` | 在源码中存在且为公开项 |
| `commands` | CLI 与 REPL 命令、环境 `Operation` 变体 | 在命令表与枚举中存在 |
| `tests` | 对应的测试模块路径 | 存在且非空 |
| `theorems` | Lean 定理的完整名称，尚无证明时写 `none` | 在证明工程中存在；`none` 不得与已验证状态并存 |
| `related` | 相关功能 ID | ID 存在 |
| `aliases` | 拆分或合并前的旧功能 ID | 不与现有 ID 冲突 |

元数据不含里程碑编号：casxi-cas 的文档不得出现规划编号。里程碑与功能的对应由本仓库维护，阶段计划与状态页在说明交付范围时写出功能 ID（例如 `cas.algebra.factorization`），两个仓库通过功能 ID 互相查找。

### 固定章节

正文使用固定的英文章节，顺序不变；某章确实不适用时保留标题并写明原因。

1. **Summary**：一段话说明做什么、适用的数学域、不做什么。
2. **Interface**：Rust API（类型、函数签名、结果与状态枚举）、CLI 与 REPL 用法、环境中的 `Operation` 与 `Value`。
3. **Semantics**：定义域与约定、分支与退化情形、错误与结果状态的划分、资源限额与取消、保证等级。
4. **Examples**：编号的用例（`ex1`、`ex2` 等），每个用例都有对应的测试；至少一个退化或不适用的用例。
5. **Theory**：算法与关键定理、复杂度与适用条件。
6. **References**：文献与规范来源，按作者、题名、年份给出。
7. **Implementation**：源码位置的说明，指向元数据中的模块与关键函数，说明各部分的职责。
8. **Verification**：测试的分类与覆盖、性质与不变量、对应的 Lean 定理及其覆盖范围、可信边界、已知未验证的部分。
9. **Limitations**：明确的限制与未来工作。

### 反向标注与查找

查找必须双向可行：从功能找到代码、测试与证明，也从任意源码位置、公开项、测试或定理找到所属功能。

- 每个源码模块的模块级文档注释写明所属功能 ID（例如 `//! Feature: cas.algebra.factorization`）。一个模块属于多个功能时逐一列出。
- 测试模块按功能 ID 组织（见下文目录结构），用例名与文档中的用例编号对应（例如 `ex1_factors_cyclotomic`）。
- Lean 定理的文档注释写明功能 ID，证明目标登记中也记录功能 ID。
- `cargo xtask docs index` 生成 `docs/features/README.md` 中的功能目录（按大类分组，列出 ID、标题、状态、模块与验证情况）；`cargo xtask docs find <路径或名称>` 输出某个源码文件、公开项、测试或定理所属的功能文档。`docs/domains/<域>/README.md` 是该域完整功能集的人工索引（含尚未交付的功能）并链接已有的功能文档；`docs/features/README.md` 仍是由功能文档生成的目录。

### 源码目录

源码按大类分组，但不按功能拆分。Rust 模块是封装边界，类型的私有字段与不变量只在模块内可见；功能是对外的分类，一个模块可以实现多个大类的功能（例如函数表达式模块同时承载符号积分、常微分方程与数值求积）。因此：

- 每个模块整体放在其主要类型所属大类的目录中，例如 `src/algebra/`、`src/linear_algebra/`；不为了与功能一一对应而拆分模块或放宽私有项的可见性。
- core 与 interface 大类的模块留在 `src/` 顶层：前者为全库共用，且 `core` 与 Rust 内置 crate 同名，不宜作模块名；后者是命令与二进制入口。
- 公开接口通过重新导出保持扁平，目录调整不改变公开路径。
- 跨大类的功能靠反向标注与 `cargo xtask docs find` 查找，不依赖目录位置。

目录在批量迁移功能文档与首次证明提取之前确定（cas/0.5/F10/T06）：功能文档的元数据写有模块路径，Charon 与 Aeneas 提取出的 Lean 定义名也带模块路径，之后再移动会使两者随之改动、证明收据失效。

### 文档校验

`cargo xtask docs check` 是文档的唯一检查入口，并纳入总检查。它至少验证：元数据字段齐全且合法；元数据引用的路径、公开项、命令、测试与定理都存在；每个公开模块至少属于一个功能；每个文档用例都有同名测试；章节齐全且顺序正确；相对链接与锚点有效；生成的功能目录与当前文档一致。它同时检查 `docs/domains/` 的目录结构、组件元数据、需求编号以及每份功能文档都被某个域页面链接，并在它读取的全部 Markdown（仓库根与 `docs/`）中检查规划编号；规划编号的检查还覆盖 `src/`、`tests/` 与 `benches/` 中 Rust 源码的注释、`verification/` 中 Lean 文件的注释与 `verification/targets.json` 的 `description` 字段，这些注释与字段中写出的 `docs/` 下 Markdown 路径必须存在；`verification/targets.json` 登记的每个规格模块与每个目标都恰由一个组件的元数据列出（规格模块列在 `specification.md`，目标列在 `proof.md`）。检查失败阻止合并。

## 测试

### 唯一的测试框架与入口

- 测试一律使用 Rust 内置测试框架，入口是 `cargo test`。测试路径中不运行 Python 或其他外部解释器，也不调用外部计算机代数系统。
- 开发依赖只引入少量经批准的 crate，并在 `Cargo.toml` 中写精确版本、由 `Cargo.lock` 锁定。首批候选：属性测试用 `proptest`，命令行用例用 `trycmd`，终端交互用 `rexpect`（只在类 Unix 平台编译）。新增开发依赖需要在约定中登记用途与版本；它们不进入生产依赖。
- 总编排由仓库内的 Rust 工具 `xtask`（独立的 workspace 成员）承担，取代 `validate.py`：`cargo xtask check` 先依次运行格式与两次 Clippy，之后（cas/0.5/V00 建立后的）形式化证明门与 debug、release 两条测试线并行：debug 线依次运行 debug 测试、`--slow` 的栈深测试、文档测试、基准构建与文档校验，release 线运行 release 测试；任一步失败即取消其余各步，`--sequential` 恢复依次运行的顺序。检查在 `artifacts/validation/` 写出绑定源码与工具身份的收据。CI 调用同一入口。

### 目录结构

- **单元测试**放在源码模块内的 `#[cfg(test)]` 模块中，测试私有函数与不变量。
- **集成测试**按大类合并为少量测试 crate：`tests/<area>/main.rs` 作为入口，`tests/<area>/<feature>.rs` 为各功能的模块。这样减少链接时间，并让测试路径与功能 ID 一一对应。
- **共享辅助代码**放在 `tests/support/`（或独立的开发用 crate），不复制到各测试文件。
- **命令行与终端用例**放在 `tests/cli/`：命令行用例以 `trycmd` 的用例文件描述输入、输出与退出状态；终端交互用例覆盖提示符、续行、错误恢复与退出。

### 测试分类

每个功能的测试按以下类别组织，类别名作为子模块名：

| 类别 | 内容 |
| --- | --- |
| `examples` | 功能文档中的编号用例，逐一对应 |
| `properties` | 性质测试：恒等式、重组与代回、与等价计算路径的一致性；随机输入由固定种子生成 |
| `constructions` | 由已知结构构造输入并核对输出，例如由给定因子构造多项式再分解、由给定特征值构造矩阵 |
| `boundaries` | 零、空形状、退化与奇异情形、定义域边界、非法输入 |
| `resources` | 预算不足、运行中取消、截止时间、接收方更严限额的重验、失败回滚 |
| `regressions` | 已修复缺陷的最小复现，名称写明原因 |

### 独立答案的来源

不再使用外部参考系统生成或核对答案。正确性证据来自与被测实现相互独立的路径：

- **构造法**：从已知答案出发构造问题（已知因子、已知根、已知解、已知分解），比较求解结果与已知答案。
- **代回与重组**：分解结果相乘复原、根代回原方程、解代回方程组、反变换复原；这些检查使用库中与被测算法不同的、更简单的路径。
- **恒等式与性质**：代数恒等式、对称性、单调性、与等价表述的一致性。
- **手算与文献值**：小规模的手算结果和文献中公认的特殊值，作为固定数据保存。
- **形式化证明**：已证明的组件以定理为最强的证据，测试仍保留用例与回归。

现有夹具中由外部参考系统生成的答案，在迁移时逐项判断：能由上述方法独立复现的改为 Rust 测试中的构造或固定数据；只能由外部系统给出的删除，并在功能文档的 Verification 章节写明这部分覆盖的变化。

### 测试数据

- 数据文件放在 `tests/data/<area>/`，使用一种统一的文本格式（落地时在 TOML 与 TSV 之间选定一种），每个文件开头写明来源（手算、文献、构造）与生成方式。
- 生成数据的代码也是 Rust（`cargo xtask fixtures`），不手工编辑生成的数据；手写数据与生成数据分开存放。
- 属性测试的失败用例按 `proptest` 的机制持久化并纳入版本库，作为回归数据。

### 确定性与资源

- 测试不访问网络，不依赖系统时间（截止时间测试使用注入的时钟或足够宽的界限），不依赖环境变量与本地安装的工具。
- 随机测试使用固定种子与固定的用例数量；在 CI 与本地给出相同结果。
- 每个测试使用自己的 `Context` 与明确的限额；长时间运行的测试标注 `#[ignore]` 并由 `cargo xtask check --slow` 显式运行，不在默认路径中静默跳过；`--slow` 可以只在 release 测试中运行它们，但依赖 debug 栈帧大小的测试（如按 debug 帧标定栈大小的深嵌套测试）须另在 debug 中按名运行，并核对每一项确实运行（例如日志中的通过计数）。

### 归档的工具

性能画像、发布资格、性能证据打包、外部参考桥接以及给这些脚本写的测试，从 casxi-cas 的 `main` 中移出：先以注解标签固定它们最后所在的提交，再从主线删除，并在 `docs/` 中留一页说明标签名、内容清单与恢复方式。性能工作恢复时按本约定以 Rust 重写所需部分，不直接恢复旧脚本。`benches/` 中的 Rust 基准保留可编译状态，但不进入默认检查。

## 迁移原则

1. **先立约定，再迁移**：约定文档、元数据模式、`xtask` 骨架与文档校验先落地，并用一两个功能完成全流程试点，再批量迁移。
2. **不丢覆盖**：每份旧文档的内容、每个旧测试的覆盖都要有去处；迁移清单逐项登记旧位置与新位置。确实删除的覆盖（外部参考答案）逐项列明。
3. **行为不变**：迁移只改变文档与测试的组织，不改变库的行为；迁移期间旧测试与新测试并行运行，直到新测试覆盖完整后再删除旧测试。
4. **与地基工作衔接**：0.5 阶段的地基组件从一开始就按新约定编写文档与测试，不再新增旧格式的文档或脚本。地基组件按 `docs/domains/` 的约定编写，迁移分两批，见 [ADR-0012](../../../docs/decisions/0012-cas-domain-documents.md)。
