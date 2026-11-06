# 2026-10-14 CAS 功能文档批量迁移与平铺测试迁移

用户要求继续 CAS 0.5.0 开发，随后指定按大类逐个推进批量迁移，每个大类一个 PR，并批准自动推进与合并所产生的 PR。代理执行 cas/0.5/F10/T04（批量迁移）及 cas/0.5/F11/T05 中的测试迁移：把 casxi-cas 的主题文档全部迁移为按功能 ID 组织的功能文档，为每个用例补测试，反向标注源码模块，删除旧文档，并把剩余的平铺集成测试移入各大类的测试 crate。迁移映射见 casxi-cas 的 `docs/conventions/feature-migration.md`（迁移完成后改写为保留与待归档清单），约定见 `docs/conventions/documentation.md` 与 `docs/conventions/testing.md`。本记录是执行记录。

## 方法

- 撰写：九个后台代理按大类并行撰写功能文档与用例测试，各自只改本大类的文档与测试模块；每个代理核对代码、搬运旧文档的全部技术内容，并报告吸收的段落和代码与旧文档的不一致之处。主代理按各文档的 `modules` 字段写入 `//! Feature:` 标注、生成功能目录、删除旧文档、改写共享文档与链接。该阶段在 `docs/feature-documents` 分支完成，合入公开接口清理（[PR #14](https://github.com/erthoaers/casxi-cas/pull/14)）与命令行用例文件（[PR #15](https://github.com/erthoaers/casxi-cas/pull/15)）后形成整合分支 `docs/feature-final`。
- 平铺测试迁移：七个后台代理在整合分支上把 63 个平铺测试文件中的测试按功能与类别移入 `tests/<大类>/` 的类别子模块，函数体只允许改动辅助函数路径、夹具相对路径与导入；各代理逐项与原文件比对，并报告跨大类移动和需同步修改的引用。整合提交 `bb87849` 前后 `#[test]` 均为 697 个，`cargo xtask check` 通过。
- 拆分：以整合分支为终态，按 algebra、core、equations、linear-algebra、symbolic、numerics、nonlinear、environment、interface 的次序从当时的 `main` 依次切出九个 PR。每个 PR 带入该大类的功能文档、用例测试与标注，删除该大类的旧文档并改写其余文档中指向它们的链接，移入目标为该大类的平铺测试（只剩其他大类测试的平铺文件同时删去不再使用的辅助代码），并同步 `release-policy.json` 中的测试路径。指向尚未迁移大类的文档链接与 `tests` 条目暂作纯文本或省略，在相应大类的 PR 中恢复。共享页面（`semantics.md`、`architecture.md`、`validation.md`、README、CONTRIBUTING）的改写与跨大类旧文档（`environment.md`、`supported-scope.md`、`nonlinear-workflows.md`）的删除放在最后的 interface PR，避免中间状态丢失内容。最后一个 PR 的树与整合分支逐文件一致。

## 各 PR

| PR | 大类 | 功能文档 | 新增用例测试 | 移入测试 | 删除旧文档 | 合并提交 | debug/release 测试数 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [#16](https://github.com/erthoaers/casxi-cas/pull/16) | algebra | 8（另有试点 1） | 48 | 15 | 8 | `7812cb4` | 521 |
| [#17](https://github.com/erthoaers/casxi-cas/pull/17) | core | 3（另有试点 1） | 16，另 9 个语义测试 | 18 | 0 | `a7393fb` | 546 |
| [#18](https://github.com/erthoaers/casxi-cas/pull/18) | equations | 6 | 36 | 48 | 5 | `80f9811` | 582 |
| [#19](https://github.com/erthoaers/casxi-cas/pull/19) | linear-algebra | 10 | 60 | 107 | 8 | `2f67827` | 642 |
| [#20](https://github.com/erthoaers/casxi-cas/pull/20) | symbolic | 4 | 24 | 38 | 3 | `da6e513` | 666 |
| [#21](https://github.com/erthoaers/casxi-cas/pull/21) | numerics | 3 | 18，另 5 个语义测试 | 11 | 1 | `d2b4e0a` | 689 |
| [#22](https://github.com/erthoaers/casxi-cas/pull/22) | nonlinear | 8 | 47 | 59 | 7 | `c0a7892` | 736 |
| [#23](https://github.com/erthoaers/casxi-cas/pull/23) | environment | 2 | 12 | 22 | 1 | `b7b75d5` | 748 |
| [#24](https://github.com/erthoaers/casxi-cas/pull/24) | interface | 2 | 12 | 4 | 3 | 1818126 | 760 |

每个 PR 都在干净工作树上通过 `cargo xtask check` 八步（文档测试均为 8 项）与 `validate.py --functional-only` 35 步（`source_unchanged` 为真）；收据在本机 `projects/calculator/worktrees/casxi-cas/feature-carve/artifacts/validation/`。每个 PR 都用脚本把移入的测试与 `main` 上的原函数逐个比对：322 个移入测试中，函数体在空白规范化后不同的只有夹具路径多一级 `../`、辅助函数改用 `support::limited` 或加模块前缀、函数体开头为避免别名冲突加的 `use` 行，以及 rustfmt 在更深缩进下补的一个尾逗号。

## 结果

- 功能文档：48 份（新写 46 份，加两份试点），按大类 core 4、symbolic 4、algebra 9、equations 6、linear-algebra 10、numerics 3、nonlinear 8、environment 2、interface 2。每份都有元数据、九个固定章节和 3–6 个编号用例；用例共 284 个（含两份试点的 11 个），对应 284 个 `exN_` 测试函数，均为可手算或经构造、代回独立核对的答案；core 与 numerics 另有 14 个核对文档陈述的边界、性质与资源测试。
- 反向标注：169 个源码文件中 165 个带 `//! Feature:` 行，单元测试文件继承其父模块的功能；只剩 crate 根 `src/lib.rs` 与只声明子模块的 `src/algebra.rs`、`src/equations.rs`、`src/linear_algebra.rs`。
- 旧文档：删除 36 份主题文档；`semantics.md` 改为共享语义（输入语法、精确值、结果与错误、完整的默认限额表、兼容性与排除项），`architecture.md` 只保留源码目录、表示原则与边界，`validation.md` 只保留验证驱动与测量工具，`numerical-backends.md` 不变；13 份性能、发布与外部参考文档链接改指功能文档，待 cas/0.5/F11/T06 随工具归档。
- 测试布局：`#[test]` 函数由 410 个增至 697 个（新增 273 个用例测试与 14 个语义测试，移动不改变数目）；63 个平铺测试文件中的 322 个测试全部移入九个大类 crate 的类别子模块，平铺文件删除。只剩属于性能剖析工具的 `tests/profiles.rs` 与 `tests/algebra_profiles.rs`，随 cas/0.5/F11/T06 处理。跨大类移动 1 项：`tests/advanced_equations.rs` 中只检查函数表达式的反三角与周期测试移入 symbolic 的 `functions` 模块。
- 各代理报告的旧文档与代码不一致处，新文档一律按代码描述。较重要的有：三角函数特殊值只在 π/2 的整数倍处求值，反三角函数只在 -1、0、1 处求值（即 [目标全集改动清单](../../../plans/archive/cas-target-scope.md#决定引出的改动清单) 第 7 项指出的措辞问题）；`sqrt(x)` 与 `x^(1/2)` 求导时附带的条件不同；`RationalFunction::compose` 与 `substitute` 实际存在；`Matrix` 已提供特征多项式、最小多项式与有理标准形；`2^4095` 在默认限额下因保守位数估计失败而 `2^4094` 可以计算。

## 发现的代码问题（未修改，留待后续任务）

- `casxi-cas dmat-det`、`dmat-qr` 等 `dmat-*`、`fmat-*` 命令不带操作数时，被当作减法表达式交给 `simplify`，输出 `-det + dmat` 一类结果并以 0 退出。
- `src/main.rs` 中 `lu`、`lu-det`、`lu-solve` 的直接分派分支不可达，命令先被矩阵命令模块接管。
- 用法说明中关于 `--work` 的描述与实际不符；操作数个数错误时只有部分命令族以 2 退出，其余以 1 退出；各模块对非法 `--work` 的提示不一致。
- 单次命令行的 `member` 总在空环境中执行，只能失败；商与余数对参与算术时报 `InvalidBinding` 并提示"cannot be assigned to one name"；函数常量的提升错误提示为"collections and matrices are not scalar expressions"。
- 雅可比预条件遇到零对角元返回 `Breakdown` 状态，组合算子没有对角元时是 `UnsupportedValue` 错误；这与旧文档不同，但不一定是缺陷。

## 同步修改

- 本仓库研究文档、形式化验证契约与目标全集计划中 310 处指向旧文档的引用改指新功能文档（本 PR 的第一个提交）；所引路径均已在 casxi-cas 的最终树中核对存在。历史记录中的路径按跟踪约定不改。

## 未覆盖项

- cas/0.5/F10/T05：把"每个源码文件属于某个功能""标注与文档一致"等改为文档检查的硬性失败。
- cas/0.5/F11/T05 的其余部分：属性测试固定种子已满足，失败用例的持久化规则与生成式测试的失败信息尚未落地。
- 功能文档 Verification 章节中依赖外部参考系统的段落按 cas/0.5/F11/T04 处理；Python 工具归档属于 cas/0.5/F11/T06。
- 未同步 Linear。
