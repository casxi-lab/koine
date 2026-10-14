# GNU libc 桩处置

日期：2026-10-13（America/Los_Angeles）。接续[Rust 标准库 unix 条件处置](2026-10-13-rust-unix-conditions.md)，处理 M07/T00 中[glibc 原生配置交接](2026-10-13-glibc-native-configuration.md)遗留的"359 个 ENOSYS 桩逐项处置"。保持[本阶段目标](../../../plans/system.md#本阶段收敛与关闭检查)：M07/T00、M14/T00 继续 IN PROGRESS / QUALIFIED；M08/T00 当前已启用本地源范围 COMPLETE / PASS；E03、E05/E06 暂缓。

## 本批关闭的接口问题

- **搜索路径**：按 glibc 配置记录"sysdeps/casxi（含 aarch64 子目录）以 Implies 选择 nptl、gnu、unix/inet 与机器 NPTL 头"的移植决定，用 configure 的实际算法（被蕴含目录前置、父目录后置、generic 收尾）从归档 Implies 文件推出规划搜索路径：casxi/aarch64 → aarch64/nptl → casxi → nptl → pthread → gnu → unix/inet → aarch64/fpu → aarch64 → wordsize-64 → ieee754/* → unix → posix → ieee754 → generic；Linux AArch64 路径同法推出作参考。路径中不含任何 Linux 目录。
- **实现选择**：对每个桩文件，沿路径取第一个同名 `.c`／`.S` 或 `syscalls.list` 条目；按"syscall 机制"选择（抑制封装生成与 unix 汇编桩），只有 `.c` 算可复用。
- **消费者与 POSIX**：Rust unix 层 377 个 libc 符号面（点名 82 个桩）、CPython 分区行与已映射行的 C 源调用名（点名 214 个桩，含 `_signal` 等已映射行源）、POSIX 系统接口索引 1,243 名（220 个桩属 POSIX）。
- **五类处置**：358 个桩名（359 处 `stub_warning`）：GENERIC_C_REUSED 77（规划路径已选到通用 C 实现：posix 52、aarch64 机器层 17、unix 5、gnu 2、nptl 1）；NATIVE_REQUIRED_CONSUMED 177（无可复用实现且有测得消费者，须在 sysdeps/casxi 按族对应的原生服务实现）；NATIVE_REQUIRED_POSIX 37（仅 POSIX 要求，排在消费集之后并可按决定保留不支持）；VARIANT_OF_BASE 29（64 位／time64／fortify／内部变体，由基接口承担处置，如 open64→open、spawni→posix_spawn）；UNSUPPORTED_EXTENSION_STUB 38（acct、ptrace、reboot、swapon、sigreturn、recvmmsg 等扩展，保留诚实失败桩并记录其实际 errno）。每桩记录实际失败行为（errno 集合、是否 abort）与 Linux 参考实现。
- **族与服务**：以桩文件目录为接口族（io 73、misc 77、posix 50、signal 25、socket 22、math 17、dirent 13、rt 12、sysvipc 12、inet 10、time 8、termios 8、stdlib 7、login 7、resource 7、stdio-common 6、setjmp 2、resolv 1、gmon 1），各族手工对应原生服务描述；手工输入（队列、规划 Implies、族描述、3 个内部变体名）只受审阅摘要保护并在文档中声明。
- **父记录绑定**：glibc 配置记录 `stub-disposition` 义务由 AUDIT_OPEN 改为 SPECIFIED_NOT_RUN 并引用新记录，审阅摘要重算，其余各段不变；运行时契约新增 `glibc_stub_review` 绑定四个新文件、刷新 glibc 记录四文件摘要并在 `full-configured-graphs` 缺口记入；两份文档相应段落更新。子记录以摘要绑定三份消费者记录（Rust 条件、标准库分区、标准库审计）与三个 pin（glibc、cpython、posix-functions）。
- **义务**：`native-implementation` SPECIFIED_NOT_RUN；`generic-dependency-closure`（复用实现的被调接口闭包）、`posix-unconsumed-schedule`、`consumer-coverage`（LLVM 运行库、Go、Lean、OpenSSL 等尚未测量）AUDIT_OPEN。

## 决策

本批无需用户决策；分类全部由固定源码、消费者记录与 POSIX 索引机械推出。NATIVE_REQUIRED_POSIX 37 项中哪些在初始 profile 保留不支持，留待后续决定。

## 验证与发布

24 条命令、750 项适用工具测试 PASS：桩处置 10、Rust unix 条件 14、Rust 配置 19、runtime target 10、glibc 15、Go 配置 13、Go bootstrap 13、LLVM 11、原生提供者 15、GNU 13、构建工具审计 51、seed 50、审计关闭 8、engine 36、Lean PAL 472。桩处置 `--sources` 实际流式读取 glibc 与 CPython 归档并读取 POSIX 索引：重算两条搜索路径、全部 358 桩的选择、失败行为、消费者标记与分类，并核对 359 处 `stub_warning` 计数；glibc 配置、Rust 条件、runtime target、GNU、engine、构建工具审计核验及 `git diff --check`、改动文档本地链接通过；运行时契约 profile／provider／requirement／upstream 输入段与 glibc 记录除义务外各段无变化；内核、架构、固件与形式化源码无变化。

1,339 个仓库输入与提交 Git blob 一致，工作区干净。system 提交 `bf18b9a9726063ebb2999dcc4139740c103d1012` 已推送 `origin/docs/audit-closure`，远端回读一致。本批无新 main 合并，未配置、未构建、未运行 glibc 或任何消费者；没有 QEMU 或 Pi 5 执行。此前完整工具套件的两项形式化适配错误仍未解决，本批未重跑完整套件，`formal_acceptance=false`。

以下路径相对 casxi-system：

| 收据 | SHA-256 |
| --- | --- |
| `artifacts/glibc-stub-integration/20261014T052815.830382Z/summary.json` | `55498b4d2b601b88f62c52c59ee960b7b59b05c234d20b3cf9865824337fb0f4` |
| `artifacts/glibc-stub-integration/20261014T052815.830382Z/commit-binding.json` | `7da46790702ff9bcb40854bcdd217759831be9f61d7faee1877131ca6d10b1ac` |
| `artifacts/glibc-stub-dispositions/20261014T052818.557219Z/summary.json`（`--sources`） | `9ad8f945feb5f720da13b49476cc891c25cc603277328ce4ff2db56a5c6aa44a` |
| `artifacts/glibc-stub-dispositions/20261014T052819.959152Z/summary.json` | `7fd90cd2a4692b8463acc8a8d119942c45efdf86079ebd08d73641daf5f4773c` |
| `artifacts/glibc-native-configuration/20261014T052820.030166Z/summary.json` | `20315daad3d263e634f6024a7cfa833bccf9c4d1a6ec393c2538393d4cb9c5d6` |
| `artifacts/runtime-target-contract/20261014T052820.148961Z/summary.json` | `6a942a40ea3c6f41e9e8de047c2f5435b4ce46292ad6f7012bf136b4db5bb93d` |

## 剩余依赖与下一步

77 个复用实现各自调用的接口须列出并确认已实现或同样复用，不得暗中落到桩；37 个仅 POSIX 要求的桩按消费集之后排序并记录初始 profile 保留不支持的决定；消费者测量尚缺 LLVM 运行库、Go、Lean、OpenSSL 等提供者。M07/T00 其余逐项处置（Linux 内核 ABI 头／generic 占位、线程库 67 处系统调用站点映射、ABI 常量与配置选项决策、参考目标选项、编译器 LLVM 源身份、libc ABI 核对方法、提供者 helper／OpenMP／许可）及 M14/T00 的 provider／packaging／backend 缺口不受本批影响。Rust 条件记录与本记录的独立复核另行记录。
