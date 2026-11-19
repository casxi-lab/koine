# 2026-10-14 CAS 命令行用例文件与终端测试

用户要求继续 CAS 0.5.0 开发，并批准自动推进与合并所产生的 PR。代理执行 cas/0.5/F11/T03：把命令行用例改为数据驱动的用例文件，用 Rust 的伪终端测试取代 Python 的终端会话脚本。约定见 casxi-cas 的 `docs/conventions/testing.md`。本记录是执行记录。

## 范围

- 仓库与分支：casxi-cas 的 `test/interface-cases`，最初基于 `main@4fdd242` 编写，合并 [PR #14](https://github.com/erthoaers/casxi-cas/pull/14) 后无冲突变基到 `faa5c53`；提交 `f488d70`（开发依赖）与 `7683f02`（用例与终端测试），经 [PR #15](https://github.com/erthoaers/casxi-cas/pull/15) 以合并提交 `7546d14` 进入 `main`。
- 开发依赖：`trycmd =1.2.1` 与只在类 Unix 平台编译的 `rexpect =0.7.1`，登记在测试约定中；`Cargo.lock` 新增 73 个 crate，原有条目不变，生产依赖不变。
- 命令行用例：24 个测试文件中运行二进制的 340 次调用里，334 次改为 `tests/interface/cases/<大类>/` 下的 344 个 trycmd 用例文件（每个文件一条命令；`field-factor`、`mfactor`、`roots` 与 `--help` 因原检查不规定次序而拆成多条）。原测试比较整段输出的仍精确比较，只检查子串、状态或是否为空的改用 trycmd 通配，不额外冻结原测试未检查的输出。不能用用例文件表达的 6 次调用（必须不出现的文本、诊断计数、计算生成的 70,000 字节输入、跟随包版本的 `--version`）保留在 Rust 中。`tests/matrix_cli.rs` 删除，其余文件只删去命令行测试与随之未用的导入。
- 终端测试：`tests/interface/terminal.rs` 用伪终端运行 `casxi-cas repl`（关闭回显），覆盖提示符、赋值与查询、错误后保留绑定、`:help`、`:vars`、`:clear`、`:quit`、`:exit` 与输入结束三种退出方式及其状态行和退出码，并重放 `tests/data/interface/terminal_session.txt` 中的 470 条命令会话。数据文件由 Python 脚本的 `CASES` 一次性生成并验证可往返，测试本身不调用 Python。`scripts/verify_matrix_pty.py` 在 Python 工具归档前继续由 `validate.py` 运行。

## 结果

- 对照方法：先逐条记录原有 340 次调用的参数、标准输入、输出与状态，再由逐命令的规格生成用例文件，并把每个用例的模式与记录的输出逐一核对；另造 14 个故意写错的用例，全部失败，对照用例通过。
- 重放耗时：debug 约 3.0–3.8 秒，release 约 1.0–1.1 秒；重复运行 80 次（其中 30 次在六路并行负载下）均无失败。
- 在 `7683f02` 的干净工作树上 `cargo xtask check` 八步通过，收据为本机 `artifacts/validation/20261014T120748Z/`：debug 与 release 各 473 项、文档测试 8 项（命令行测试函数并入一个 trycmd 运行器，另增 4 个终端测试）；`validate.py --functional-only` 35 步通过且 `source_unchanged` 为真，收据为本机 `artifacts/validation/20261014T121547.628772Z/`，包括 debug 与 release 的 Python 终端会话。

## 发现的问题（未修改）

- 部分单次命令缺少操作数时给出 REPL 用语的提示并以 1 退出（`minpoly`、`crt 2`、`ineq x`、`ode-constant`），另一些以 2 退出（`lu`、`amatrix real`、`program`、`reshape [[1]]`、`cancel`、`divrem x`）。
- REPL 中 `:clear NAME` 对不存在的名称在标准输出给出正常结果，`:get NAME` 则报错；只有一个绑定时 `:clear` 输出 `cleared 1 bindings`。
- `defint x -inf inf` 不接受无穷端点，而 `count-roots` 接受。

## 未覆盖项

- Python 终端脚本与其他 Python 工具的归档属于 cas/0.5/F11/T06；外部参考答案的替代属于 cas/0.5/F11/T04。
- 未同步 Linear。
