# 2026-10-14 CAS 源码按大类分组

algebra 测试迁移合并后，用户询问对应的功能代码是否也要做文件夹迁移。代理的建议是不按功能一对一拆分模块，而是按大类整模块分组：

- Rust 模块是封装边界，功能是对外的分类。例如函数表达式模块同时承载 symbolic、equations、numerics 三个大类的 6 个功能，其子模块中有 47 处 `super::` 引用，按功能拆分就要放宽私有实现的可见性。
- 功能与代码之间的双向查找已由反向标注和 `cargo xtask docs find` 解决。
- 分组应在批量迁移功能文档（cas/0.5/F10/T04）与首次证明提取（cas/0.5/V00/T01）之前完成：功能文档的元数据写有模块路径，提取出的 Lean 定义名也带模块路径。

用户批准后，计划新增 cas/0.5/F10/T06（[PR #20](https://github.com/erthoaers/casxi-build/pull/20)，合并提交 `c17c007`），F10/T04 与 V00/T01 改为依赖它；约定设计页新增"源码目录"一节。本记录是执行记录。

## 范围

- 仓库与分支：casxi-cas 的 `refactor/source-layout`，基于 `main` 的 `2e43e6c`，提交 `ef9cddf`。经用户批准，[PR #13](https://github.com/erthoaers/casxi-cas/pull/13) 以合并提交 `4fdd242` 进入 `main`。
- 目录：

| 模块根 | 大类 | 模块 |
| --- | --- | --- |
| `src/` 顶层 | core | `context`、`error`、`expression`、`number`、`stack`（不变） |
| `src/` 顶层 | interface | `command`、`main.rs`、`repl.rs`（不变） |
| `src/symbolic.rs` | symbolic | `symbolic`，并入子模块 `functions` |
| `src/algebra.rs`（新增） | algebra | `polynomial`、`rational_function`、`factorization`、`multivariate`、`integer`、`real_algebraic`、`complex_algebraic`、`number_field` |
| `src/equations.rs`（新增） | equations | `equation`、`real_roots`、`real_set` |
| `src/linear_algebra.rs`（新增） | linear-algebra | `matrix`、`matrix_literal`、`algebraic_matrix`、`function_matrix`、`parameter_matrix`、`numeric_matrix`、`sparse_matrix` |
| `src/numerical.rs` | numerics | 不变 |
| `src/nonlinear.rs` | nonlinear | `nonlinear`，并入子模块 `model` 与 `certified_roots` |
| `src/environment.rs` | environment | 不变 |

- `lib.rs` 按大类声明模块；255 个重新导出的条目从原文件程序化提取，只改路径前缀；`integer` 与 `command` 两个公开模块的路径不变。
- 内部路径：改写 183 处 `crate::` 路径、12 处 `use` 列表中的引用和 1 处 `include_str!` 相对路径。`algebraic_matrix` 的 3 处 `pub(super)` 在新位置仍只在线性代数目录内使用，编译确认无需放宽。
- casxi-cas 内同步：`release-policy.json` 的 39 处源码路径、迁移映射、factorization 功能文档与生成的功能目录；`docs/architecture.md` 新增 Source layout 一节，`CONTRIBUTING.md` 指向它。
- 本仓库同步：目标全集各域文档、形式化验证契约与 0.5 阶段计划中的 102 处源码路径（11 个文件）。历史记录中的源码路径只指当时，按跟踪约定不改。

## 结果

- 公开接口：迁移前后由 rustdoc 生成的 `all.html` 都列出 280 个条目，路径完全相同；rustdoc 警告前后都是原有的 2 条。
- 改名检测：被移动模块下的 86 个文件全部被 Git 识别为改名，69 个内容不变，17 个只改内部路径（相似度 94%–99%）。
- 在 `ef9cddf` 的干净工作树上：`cargo xtask check` 八步全部通过，收据为本机 `artifacts/validation/20261014T100150Z/`，debug 与 release 各 494 项测试；`validate.py --functional-only` 35 步全部通过且 `source_unchanged` 为真，收据为本机 `artifacts/validation/20261014T100750.156646Z/`，测试 500 项。两者的测试数与迁移前的对应关系不变。

## 影响与未覆盖项

- 约 20 个 2026-10-09 的未合并性能实验分支改过 `real_roots`、`factorization` 与 `number`，迁移后不能直接变基。性能工作已暂停，恢复时按新约定重写所需部分。
- 迁移只改变文件位置与路径，不改变库的行为；没有改动任何模块的内部结构。
- 没有同步 Linear。
