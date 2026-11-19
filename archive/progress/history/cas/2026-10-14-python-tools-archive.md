# 2026-10-14 CAS Python 工具归档

用户批准把 cas/0.5/F11 推进到完成并自动合并所产生的 PR。代理执行 cas/0.5/F11/T06：性能、发布、参考与脚本自测相关的 Python 工具以注解标签固定后从主线移除，`validate.py` 由 `xtask` 取代，并保留一页说明标签、清单与恢复方式。本记录是执行记录。

## 标签

- 注解标签 `python-tools-v0.4` 指向 casxi-cas 的 `783312d5676af6f200c02a3a800fd843a593bab3`（移除前主线的最后一个提交，含全部工具），已推送到 GitHub。标签说明按组列出归档路径。

## 清点与处理

后台代理逐个文件查明 `scripts/`、`fixtures/`、`docs/`（功能文档与约定以外）、`.github/`、`benches/`、`examples/`、`release-policy.json` 与两个剩余平铺测试的使用者，按"主线的 Rust 检查、基准、示例或功能文档需要则保留，只服务于 Python 工具或运行它们的工作流则归档"分类。

| 组 | 文件 | 主线中的替代 |
| --- | --- | --- |
| 验证驱动 | `validate.py`、`check_local_links.py` | `cargo xtask check`（含 `--slow`）与其中的文档和链接检查 |
| 夹具生成器 | 21 个 | 不再需要：夹具作为固定数据保留，功能文档说明其来源，可独立复算的部分已在 cas/0.5/F11/T04 由 Rust 测试重算 |
| 外部参考套件 | 25 个及 3 个依赖清单 | cas/0.5/F11/T04 的独立 Rust 测试 |
| 终端会话脚本 | `verify_matrix_pty.py` | `tests/interface/terminal.rs` 重放同一会话（470 条输入与输出逐条一致） |
| 剖析工具 | 18 个脚本与 6 个 JSON 证书和覆盖夹具 | 无；剖析所驱动的资源基准与测量程序保留在 `benches/` 与 `examples/` |
| 外部性能对照 | 10 个脚本、`scripts/performance/`（22 个文件）与 1 个计划夹具 | 无 |
| 发布证据 | 16 个脚本、`release-policy.json` 与 3 个发布夹具 | 无；发布决定由人或代理按 CONTRIBUTING 记录在 casxi-build |
| 工作流 | 2 个 GitHub 工作流 | 无；主线不再有 CI 工作流 |
| 脚本自测 | 39 个 | 随所测工具归档 |
| 文档 | 13 份性能、发布与参考文档 | `validation.md` 的测量部分与 `archived-tools.md` |

- 共移除 183 个文件，`scripts/` 整个删除；保留被测试、基准或单元测试读取的 33 个夹具（含 4 个基准语料）、全部基准与示例，以及基准按路径引用的语料辅助模块。
- 最后两个平铺测试原样移入大类 crate：规模语料测试移入 `tests/core/exact_arithmetic.rs` 的 `properties`，代数语料测试移入 `tests/equations/real_roots.rs` 的 `resources`；相关功能文档同步。
- 功能文档用文字说明夹具来源并指向标签，终端脚本的引用改指 `tests/interface/terminal.rs`；`validation.md` 改写为 `cargo xtask check`、计时基准、资源基准与测量程序；README、CONTRIBUTING 与 AGENTS 以 `cargo xtask check` 为验证入口；`docs/conventions/feature-migration.md` 的待归档清单已空，按其自述删除；新增 `docs/archived-tools.md`（标签、各组用途、替代与无替代项、恢复方式与依赖）。
- 恢复核对：在标签快照上，23 个生成器 `--check` 通过，490 个 Python 自测通过，`validate.py --functional-only` 35 步通过。

## 验证

- 经 [PR #28](https://github.com/erthoaers/casxi-cas/pull/28) 以合并提交 `cb073fe` 进入 `main`。提交 `359909e` 的干净工作树上 `cargo xtask check --slow` 八步通过（debug 与 release 各 868 项，与归档前相同；文档测试 8 项），收据为本机 `projects/calculator/worktrees/casxi-cas/python-archive/artifacts/validation/20261014T180424Z/`；归档前后 `cargo test -- --list` 只差两个移动测试的名称；`cargo bench --locked --no-run` 构建全部基准。

## 无替代项与后续

- 性能剖析与统计门、高级与矩阵扩展基准语料的独立核对（证书在归档的 JSON 中，`advanced_resources` 现只报告答案）、外部性能对照与发布证据在主线中没有替代，见 casxi-cas 的 `docs/archived-tools.md`。
- 主线不再有 CI 工作流；是否新增运行 `cargo xtask check` 的工作流未决定。
- 未同步 Linear。
