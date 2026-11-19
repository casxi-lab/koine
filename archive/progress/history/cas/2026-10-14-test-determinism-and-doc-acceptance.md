# 2026-10-14 CAS 生成用例的失败报告、取消测试的确定性与文档验收

用户批准把 cas/0.5/F10 与 cas/0.5/F11 推进到完成并自动合并所产生的 PR。代理完成 cas/0.5/F11/T05 的剩余部分（属性测试固定种子并持久化失败用例）与 cas/0.5/F10/T05（文档验收）。约定见 casxi-cas 的 `docs/conventions/testing.md` 与 `docs/conventions/documentation.md`。本记录是执行记录。

## 生成用例与取消测试（cas/0.5/F11/T05）

- 现状：生成输入都已用固定种子（共享的 `support::Sequence` 与少数测试内的线性同余序列），没有引入属性测试库；失败可在重跑时复现，但多数失败信息不指明是哪个生成用例。
- 失败报告：`support::Sequence` 在测试恐慌时报告种子与已抽取的数值个数，新增的 `support::case` 为不经该序列的生成循环标出失败用例（随机解析输入改为打印出错的输入）；生成的数值不变。以临时变异核对了两种报告。
- 持久化规则写入测试约定：暴露过缺陷的生成用例作为固定输入加入该功能的 `regressions` 模块，按缺陷命名，生成器、种子或用例数改变后仍运行。
- 取消测试：外部参考替代 PR 的第一次 `validate.py` 运行中，一个"运行中取消"测试在高负载下失败。用 8 路并行、每路 12 轮在 release 下压力运行全部 68 个取消类测试，复现出 3 个依赖时序的测试共 114 次失败：取消晚到时计算先触发整数位数或输出字节上限，或计算已结束，或取消早于计算开始。修正后其余上限全部放开，未取消时的工作量在 release 下为秒级（128 阶精确逆、2 的 809 次方根、强迫项为 `x^8000*exp(-x)*sin(x)` 的 ODE），ODE 测试在取消早于任何工作时以更长的延迟重试；相应规则写入测试约定。修正后同样的压力运行（每个测试 160 次）无失败。
- 经 [PR #26](https://github.com/erthoaers/casxi-cas/pull/26) 以合并提交 `bf4b20f` 进入 `main`；提交 `23d6dbb` 的干净工作树上 `cargo xtask check --slow` 八步通过（debug 与 release 各 868 项），`validate.py --functional-only` 35 步通过且 `source_unchanged` 为真。

## 文档验收（cas/0.5/F10/T05）

- 文档检查已是 `cargo xtask check` 的一步，任何错误都使总检查失败。本次补上反向检查：除 crate 根与只声明子模块的文件外，每个源码文件都有 `//! Feature:` 标注；每条标注指向存在的功能，且该功能文档在 `modules` 或 `tests` 中列出该文件；每个大类测试 crate 的测试模块（`main.rs` 与 `common.rs` 除外）都被某份功能文档的 `tests` 列出。
- 9 个 `src/` 下的单元测试文件此前有标注而未被任何文档列出，现列入所属功能的 `tests`。
- 以 5 个反例核对新检查：删去标注、未知功能、文档未列出的标注、未列出的测试模块、带代码的大类根文件，均报错；恢复后检查通过。
- 每个文档用例都有同名测试、功能目录与文档一致、元数据引用的路径与公开项存在，这些原有检查不变。
- 经 [PR #27](https://github.com/erthoaers/casxi-cas/pull/27) 以合并提交 `783312d` 进入 `main`；提交 `d101fa3` 的干净工作树上 `cargo xtask check` 八步通过（debug 与 release 各 864 项，4 个慢测试按约定忽略），`validate.py --functional-only` 35 步通过且 `source_unchanged` 为真。

## 未覆盖项

- `src/` 中三个单元测试文件仍用各自的线性同余序列，不经 `support::Sequence`；它们的失败信息不报告种子。
- 未同步 Linear。
