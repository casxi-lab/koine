# 2026-10-14 CAS algebra 大类测试迁移

用户在约定落地后要求继续 cas/0.5/F11/T02：建立共享测试辅助代码与按大类合并的测试 crate，以一个大类完成试点迁移，并记录与旧布局的构建时间对比。本记录是执行记录；约定见 casxi-cas 的 `docs/conventions/testing.md`，此前的落地经过见 [约定落地与试点](2026-10-14-conventions-pilot.md)。

## 范围

- 仓库与分支：casxi-cas 的 `test/area-crates`，基于 `main` 的 `45c34a4`，提交 `d89496c`。经用户批准，[PR #12](https://github.com/erthoaers/casxi-cas/pull/12) 以合并提交 `2e43e6c` 进入 `main`。
- 迁移：algebra 大类的 9 个平铺测试文件共 60 项测试移入 `tests/algebra/`，每个功能一个模块（`polynomials`、`polynomial_calculus`、`rational_functions`、`factorization`、`multivariate`、`integers`、`real_algebraic`、`complex_algebraic`、`number_fields`），模块内按 properties、constructions、boundaries、resources 等类别分组。`advanced_algebra.rs` 与 `rational_functions.rs` 按内容拆入 `polynomials` 与 `rational_functions`，旧的 `factorization.rs` 并入试点时建立的模块。类别按测试名与内容逐项判断。
- 共享辅助代码：新增 `tests/support/mod.rs`，提供构造 `Context`、在独立的默认上下文中解析输入，以及固定种子序列的函数。向调用方 `Context` 计费的辅助函数留在各功能模块中，测试内的工作量统计不变。
- 未迁移：core 大类的 `coefficients`、`integer_paths`、`mathematics` 等测试；夹具仍在 `fixtures/`，因为它们的 Python 生成器仍在检查这些文件。
- 同步修改：测试约定（模块名中连字符写作下划线、辅助代码的引入方式、夹具位置）、factorization 功能文档、`docs/supported-scope.md`、`docs/validation.md` 与 `release-policy.json` 中的旧测试路径。全仓库链接检查发现 6 处指向旧测试文件的失效链接，均已改正。

## 结果

- 60 项迁移测试的函数体去掉空白后与原文件逐个比较：59 项完全一致，1 项只差 rustfmt 加入的尾随逗号与换行。
- `cargo xtask check` 八步全部通过，收据为本机 `artifacts/validation/20261014T093824Z/`。debug 与 release 测试均为 494 项，与迁移前相同；测试套件由 87 个减为 78 个。`scripts/test_release_policy.py` 通过。
- 构建时间：同一台 macOS 主机、rustc 1.99.0，旧布局取 `45c34a4` 的副本，新布局取迁移后的工作树，各用独立的目标目录运行相同命令，每项各测一次：

| 场景 | 旧布局 | 新布局 |
| --- | --- | --- |
| 从零执行 `cargo test --locked --no-run` | 20.6 秒 | 19.2 秒 |
| 修改 `src/lib.rs` 后重建全部测试 | 8.2–8.8 秒（3 次） | 7.1–8.0 秒（3 次） |
| `cargo test --locked --tests` | 42.7–43.0 秒（2 次） | 38.7–39.2 秒（2 次） |
| 只修改 integers 测试文件后重建该测试 | 0.2 秒（3 次） | 0.5–1.1 秒（3 次） |
| 测试二进制数量 | 83 | 74 |

合并后整体构建与运行略快，代价是修改单个测试文件时要重新编译整个 algebra 测试 crate。测量只有一到三次、只在一台主机上进行，差异中有一部分可能是噪声；这些数字只用于比较测试布局，不是性能结论。

## 未覆盖项

- core 大类与其余大类的测试迁移留待后续任务；factorization 模块中的命令行与 REPL 用例暂放在 `boundaries`，由 cas/0.5/F11/T03 改为命令行用例文件。
- 夹具的迁移与外部参考答案的替代属于 cas/0.5/F11/T04。
- 没有同步 Linear。
