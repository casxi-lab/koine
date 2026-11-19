# 2026-10-17 `Error` 的公开构造函数

[公开接口清理验收](2026-10-16-interface-acceptance.md) 留下一个设计问题：`Error` 标注为可扩展且只有 crate 内部的构造函数 `Error::new`，crate 外实现 `SparseLinearOperator` 时不能新建错误，只能返回库与计费给出的错误或改写其字段。用户决定增加公开构造函数。

## 改动

casxi-cas [PR #46](https://github.com/erthoaers/casxi-cas/pull/46)（提交 `39893ab`，合并为 `7e6bcff`）：

- `Error::new(kind, span, message)` 由 `pub(crate)` 改为 `pub`，签名与函数体不变，因此目标 `context-budget` 的 `error_new_spec` 照旧成立。文档注释附文档测试，并说明计算中的请求失败（`ResourceLimit`、`Cancelled`、`DeadlineExceeded`）应是上下文返回、以 `?` 传出的错误；crate 外构造这几种错误是允许的，但那是调用方自己的报告，不表示上下文的限额、取消或截止被触发。
- 测试：`tests/core/errors.rs` 新增 ex6（crate 外构造带与不带位置的错误、与库的语法错误比较相等、构造的 `ResourceLimit` 不消耗上下文额度）；`tests/linear_algebra/sparse.rs` 新增外部 `SparseLinearOperator` 返回自建错误、CG 与 GMRES 原样返回的边界用例。
- 文档：`docs/features/core/errors.md`（接口、语义、例子、实现与验证）、`docs/features/linear-algebra/sparse.md`、`docs/conventions/public-api.md`；`docs/api-changes.md` 只记需要调用方修改的变化，新增的构造函数不另立条目，但 0.5.0 的“Result records”一节原说 `Error` 没有公开构造函数，已改为以 `Error::new` 代替原结构体表达式。

## 验证

- `39893ab` 上干净工作树的 `cargo xtask check --slow` 通过（`artifacts/validation/20261018T010421Z/summary.json`，`formal: RUN`），证明门 `REQUIRED_TARGETS_VERIFIED`（`artifacts/formal/runs/20261018T013447Z/receipt.json`，`cargo xtask formal receipt` 为 `CURRENT`）；`cargo xtask formal impact --base origin/main` 为 `NO_SCOPE_REDUCTION`。
- 合并前审阅了源码、测试与文档的差异与 PR 正文。合并时 `main` 仍为检查所基于的 `7a27259`。
- 未同步 Linear。
