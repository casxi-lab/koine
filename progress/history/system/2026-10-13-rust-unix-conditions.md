# Rust 标准库 unix 条件处置

日期：2026-10-13（America/Los_Angeles）。接续[CPython 标准库分层分区](2026-10-13-python-stdlib-partition.md)，处理 M07/T00 中[Rust 原生配置交接](2026-10-13-rust-native-configuration.md)遗留的"unix 实现内 1,725 处 OS 条件"逐项处置。保持[本阶段目标](../../../plans/system.md#本阶段收敛与关闭检查)：M07/T00、M14/T00 继续 IN PROGRESS / QUALIFIED；M08/T00 当前已启用本地源范围 COMPLETE / PASS；E03、E05/E06 暂缓。

## 本批关闭的接口问题

- **评估环境**：由 Rust 配置记录的目标选项推出 `aarch64-unknown-casxi` 的 cfg 环境（`target_os = "casxi"`、`target_env = "gnu"`、`target_family = ["unix"]`、aarch64／unknown／64 位／小端、`panic = "unwind"`、特性 v8a／strict-align／neon、原子宽度至 128），`unix` 与 `target_thread_local` 成立，`windows`／`test`／`doc`／`miri` 等不成立；任何未知谓词使记录失败，当前为零。
- **站点与评估**：剥离注释后，69 个清单文件（与配置记录的 69 文件／1,725 处 `target_os` 比较逐一对应）含 938 处 cfg 站点（`#[cfg]`／`#![cfg]`／`cfg_attr`／`cfg!`，其中 619 处含 `target_os`）与 42 个 `cfg_select!` 块。被守卫项按定义、导入、匹配臂、语句块与模块识别；多行签名与 where 子句、内层属性守卫整模块、`cfg_has_statx!` 式条件宏包装及宏参数谓词均有专门规则。
- **分类**：定义与导入 INCLUDED 95、EXCLUDED_SIBLING_INCLUDED 101、EXCLUDED_ALTERNATIVE_UNCONDITIONAL 3、EXCLUDED_TEST_OR_DOC 10、EXCLUDED_DOC_STUB 3、EXCLUDED_UNREFERENCED 179、**EXCLUDED_REFERENCED 2**；语句含／不含 53／109；`cfg_attr` 适用／不适用 134／195；`cfg!` 真／假 5／39；宏参数谓词 1；条件宏包装排除 9。`cfg_select!` 取具名臂 3、取默认臂 39、无臂 0。
- **移植缺口**：被包含代码引用的排除项只有 `sys/args/unix.rs` 的两个 `mod imp`（Linux 系列与 Apple 两套参数捕获实现），均映射到配置记录已有的 `argument-capture` REQUIRED_PORT_CHANGE 选择；其余被排除定义都有被包含的同名兄弟、无条件替代或不被包含代码引用。
- **libc 符号面**：被包含代码在 44 个文件中点名 377 个 `libc::` 符号（排除 Apple／Linux-gnu 专属路径后），作为 unix 层对 Casxi C 库的最低要求交给 glibc 记录逐项提供、按决定桩化或拒绝。
- **父记录绑定**：Rust 配置记录 `unix-implementation-conditions` 义务由 AUDIT_OPEN 改为 SPECIFIED_NOT_RUN 并引用新记录，`libc-abi-correspondence` 文字补入 377 符号面的最低覆盖要求，审阅摘要重算；其 profile、目标选项、选择、套件与来源输入均未改动。运行时契约新增 `rust_unix_conditions_review` 并按精确摘要绑定四个新文件，刷新 Rust 记录四文件摘要，`full-configured-graphs` 缺口文字记入该处置。子记录只绑定父记录去除义务后的投影，避免哈希环。
- **义务**：`casxi-branch-additions` SPECIFIED_NOT_RUN；`included-generic-paths`、`libc-surface-correspondence`、`unit-test-conditions` AUDIT_OPEN。

## 决策

本批无需用户决策；分类规则与处置全部机械推出并由源模式重算。

## 验证与发布

22 条命令、740 项适用工具测试 PASS：条件处置 14、Rust 配置 19、runtime target 10、glibc 15、Go 配置 13、Go bootstrap 13、LLVM 11、原生提供者 15、GNU 13、构建工具审计 51、seed 50、审计关闭 8、engine 36、Lean PAL 472。条件处置 `--sources` 实际流式读取固定 Rust 归档：按记录规则选出 69 文件、核对摘要并重算全部站点、臂、分类与 libc 符号面；Rust 配置 `--sources` 四份归档核验、runtime target／GNU／engine／构建工具审计核验及 `git diff --check`、改动文档本地链接通过；运行时契约 profile／provider／requirement／upstream 输入段与 Rust 记录除义务外各段无变化；内核、架构、固件与形式化源码无变化。

1,335 个仓库输入与提交 Git blob 一致，工作区干净。system 提交 `57c65943959b11070e081145e8ddd91437ff5073` 已推送 `origin/docs/audit-closure`，远端回读一致。本批无新 main 合并，未编译、未运行任何 Rust 代码，没有工具链构建、QEMU 或 Pi 5 执行。此前完整工具套件的两项形式化适配错误仍未解决，本批未重跑完整套件，`formal_acceptance=false`。

以下路径相对 casxi-system：

| 收据 | SHA-256 |
| --- | --- |
| `artifacts/rust-unix-conditions-integration/20261014T050048.799777Z/summary.json` | `0b2213f272e8f3c9cf6c28d3f105dcb9f6df608daf4a6816cc8260b6090cd6d0` |
| `artifacts/rust-unix-conditions-integration/20261014T050048.799777Z/commit-binding.json` | `9a759c2f45e8db4d45f6c248c3129275971000ae9b974231a4eb004657cdf01f` |
| `artifacts/rust-unix-conditions/20261014T050102.235842Z/summary.json`（`--sources`） | `f41d76c3ff9f8861f3646e083d29cff46123f9ddda0ff1aa24ece74fb5b5a644` |
| `artifacts/rust-unix-conditions/20261014T050104.032944Z/summary.json` | `0bd9fd9857834d606c437d4df9792f0f4bb73904174218b3eff88213ffe9cecb` |
| `artifacts/rust-native-configuration/20261014T050104.379013Z/summary.json` | `f4cc773ca50e30097b48444f89001391311b1a0c31bc99399d24666ed8978af8` |
| `artifacts/runtime-target-contract/20261014T050105.386085Z/summary.json` | `888cd78cc0b59f78391b20b5c72478fcba079cac06d9a6c39d3ee1c1f6319e50` |

## 剩余依赖与下一步

分类是对固定源码在记录目标选项下的静态读取：加入 Casxi 分支、为目标构建标准库并运行其套件仍是 Rust 配置记录的执行义务；95 处被包含的通用路径与 39 个默认臂的 libc 语义须对照 glibc 记录复核；377 个 libc 符号须在 glibc 的 359 个 ENOSYS 桩处置中逐项给出提供／桩化／拒绝结论。宏调用内部的条件（除已识别的包装模式外）未被评估而计为包含，只会高估依赖。M07/T00 其余逐项处置（glibc 桩与内核 ABI 头／generic 占位、ABI 常量与配置选项决策、参考目标选项、编译器 LLVM 源身份、libc ABI 核对方法、提供者 helper／OpenMP／许可）及 M14/T00 的 provider／packaging／backend 缺口不受本批影响。
