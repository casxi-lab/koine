# 2026-10-14 CAS 测试体系验收（只装 Rust 的干净环境）

用户批准把 cas/0.5/F11 推进到完成并自动合并所产生的 PR。代理执行 cas/0.5/F11/T07：在只装 Rust 工具链的干净环境中运行 `cargo xtask check`，确认测试路径不调用 Python 或外部计算机代数系统，并给出新旧覆盖对照。本记录是执行记录。

## 环境与方法

- 对象：casxi-cas `main@cb073fe`（Python 工具归档后的主线）。
- 目录：`projects/calculator/artifacts/cas-rust-only-acceptance/20261014T180748Z/`（权限 0700），其中有全新克隆、全新的 `HOME`、`CARGO_HOME` 与 `RUSTUP_HOME`。
- 工具链：用官方 `rustup-init` 装入空的 `RUSTUP_HOME`，按仓库的 `rust-toolchain.toml` 安装 stable 最小配置与 clippy、rustfmt：`rustc 1.99.0 (b940084d7 2026-09-28)`，`cargo 1.99.0 (5f94df478 2026-08-27)`。依赖从 crates.io 重新下载，不用本机已有的缓存与构建目录。
- 环境：以 `env -i` 清空环境变量，只设 `HOME`、`USER`、`LOGNAME`、`TMPDIR`、`LANG`、`TERM=dumb`、`CARGO_HOME`、`RUSTUP_HOME` 与 `PATH`；`PATH` 为守卫目录、新 `CARGO_HOME/bin` 与系统的 `/usr/bin:/bin:/usr/sbin:/sbin`（链接器与 `git`），不含 Homebrew 等目录。
- 守卫：守卫目录放在 `PATH` 最前，内有 `python`、`python3`、`python3.9`–`python3.13`、`pip`、`pip3`、`sage`、`giac`、`maxima`、`maple`、`mathematica` 与 `wolfram` 同名脚本，被调用时记录命令行并以 127 退出；事先确认守卫会拦截并记录调用。
- 静态核对：测试与 `xtask` 中启动的进程只有被测的 `casxi-cas` 二进制（47 处 `CARGO_BIN_EXE_casxi-cas` 与 3 处同值变量，以及 trycmd 用例和伪终端测试启动的同一二进制）与 `xtask` 调用的 `cargo`、`git`、`rustc`。

## 结果

- `cargo xtask check --slow` 八步全部通过，用时 216 秒（含全部依赖的首次构建）：格式、两种特性组合的 Clippy、debug 与 release 测试各 868 项（含 4 个慢测试，其中有 trycmd 用例与伪终端测试）、文档测试 8 项、基准构建与文档检查。收据记录提交 `cb073fe92c3bb502f55eb2e296fe05969e947794`、工作树干净与上述工具版本，位于该目录下 `casxi-cas/artifacts/validation/20261014T180757Z/`；环境变量、工具版本与完整日志在 `logs/`。
- 守卫日志为空：整个检查过程中没有任何对 Python 或外部计算机代数系统的调用。
- 同样的环境此前在归档前的 `783312d` 上预演一次，结果相同（868 项，守卫无调用）；预演目录已删除。
- 验收后删除了构建目录、依赖与工具链缓存，只保留日志、环境记录与收据（约 25 MB）。

## 新旧覆盖对照

`validate.py --functional-only` 的 35 步与外部参考选项逐项对应如下；各项的逐条对照见各执行记录。

| 原检查 | 现状 |
| --- | --- |
| 格式、Clippy（默认与全部特性）、debug 与 release 构建和测试（7 步） | `cargo xtask check` 的同名步骤，另加文档测试与基准构建 |
| 本地 Markdown 链接检查（1 步） | `cargo xtask docs check` 检查仓库根与 `docs/` 下全部 Markdown 的本地链接与锚点 |
| 22 个夹具生成器与剖析语料生成器的 `--check`（23 步） | 夹具作为固定数据保留并由测试读取；可独立复算的答案由 Rust 测试重算（实根、方程、矩阵工具、LU、导数夹具等，见 [外部参考答案的替代](2026-10-14-reference-replacement.md)）；生成器在 `python-tools-v0.4` 标签中 |
| Python 自测（1 步） | 随所测工具归档 |
| 非线性资源示例收集（1 步） | 资源基准 `nonlinear_resources` 仍由 `cargo xtask check` 构建；收集脚本归档 |
| debug 与 release 伪终端会话（2 步） | `tests/interface/terminal.rs` 在 debug 与 release 测试中重放同一 470 条命令会话 |
| 命令行调用（原平铺测试中的 340 次） | 344 个 trycmd 用例文件与 6 处 Rust 测试，见 [命令行用例文件与终端测试](2026-10-14-interface-cases.md) |
| 平铺集成测试（65 个文件） | 全部移入九个大类测试 crate 的类别子模块，函数体逐个比对，见 [功能文档批量迁移与平铺测试迁移](2026-10-14-feature-documents.md) 与 [Python 工具归档](2026-10-14-python-tools-archive.md) |
| 25 个外部参考套件（可选） | 108 个独立 Rust 测试与 6 个命令行用例；只删去与其他浮点求解器的一致性比较，范围收窄写在功能文档中 |
| 计时基准（非 `--functional-only` 时运行） | `cargo bench`，见 casxi-cas 的 `docs/validation.md`；不属于正确性检查 |

## 未覆盖项

- 只在本机 macOS（aarch64）上验收；Linux 与其他平台未运行。伪终端测试只在类 Unix 平台编译。
- 守卫只拦截经 `PATH` 查找的调用；以绝对路径调用的情形由上面的静态核对排除。
- 未同步 Linear。
