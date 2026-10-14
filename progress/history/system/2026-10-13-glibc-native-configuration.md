# GNU libc 原生配置交接

日期：2026-10-13（America/Los_Angeles）。接续[Rust 原生目标与标准库配置交接](2026-10-13-rust-native-configuration.md)，补齐 M07/T00 "必需配置与依赖图"中的 glibc 配置图。保持[本阶段目标](../../../plans/system.md#本阶段收敛与关闭检查)：M07/T00、M14/T00 继续 IN PROGRESS / QUALIFIED；M08/T00 当前已启用本地源范围 COMPLETE / PASS；E03、E05/E06 暂缓。

## 本批关闭的接口问题

- **目标识别**：随附 `config.sub`（2022-01-03）对两种三元组形式都拒绝——`casxi` 不在 OS 名单，`casxi-gnu` 不在内核／libc 配对名单；`configure` 在无 `--enable-hacker-mode` 时只放行 linux 与 gnu，之后再按 `sysdeps` 目录是否存在判定 OS 是否受支持。端口须在 `config.sub`／`config.guess` 增加 `casxi`、在平台门放行、以 preconfigure 片段设 `base_os`；hacker mode 不是端口。
- **sysdeps 端口目录与系统调用机制**：Linux 层 Implies `nptl`、`gnu`、`unix/inet`，其 AArch64 目录 Implies 机器 NPTL 头；Hurd 层作为非 Linux GNU libc 的先例，Implies `gnu`、`unix/bsd` 和自有线程库，并以 `inhibit-unix-syscalls`、`inhibit-sysdep-asm`、`inhibit-glue` 关闭由 `syscalls.list`（Linux 99 条、通用 unix 91 条）与 `arch-syscall.h`（AArch64 323 个号）生成包装的机制，全部接口用 C 实现。Casxi 目录照 Hurd 先例建立，不复制 Linux 层。
- **ENOSYS 桩与内核 ABI 头库存**：sysdeps 之外有 342 个文件、359 处 `stub_warning` 桩（358 个不同函数名）默认以 ENOSYS 失败并带链接期警告，Linux 层以 609 个顶层文件和 101 个 AArch64 文件覆盖其支持的部分，Hurd 层有 304 个；Linux 的 `bits`／`sys`／内部头各 95／29／10 个定义内核 ABI 常量与结构。每个桩与每个头都需逐项处置，桩不得被"什么都不做的成功"替换。
- **ABI 身份与符号版本**：每个可执行文件携带的 ABI 注记编号来自 `abi-tags`（Linux 0、Hurd 1，无 casxi 项）；加载器只接受 System V 与 GNU 的 ELF OSABI、不检查注记；`libc-abis` 没有 AArch64 三元组条目。`shlib-versions` 按层固定默认符号版本、加载器名与 soname：Linux AArch64 为 `GLIBC_2.17`、`ld-linux-aarch64.so.1`、`libc.so.6`（abilist 含 2,769 个 libc 与 9 个加载器符号），Hurd 为 `GLIBC_2.2.6`、`libc.so.0.3`；generic abilist 为空。Casxi 须新增 abi-tags 行与自己的 shlib-versions，由首次接受的构建用 `update-abi` 生成 abilist，此后 `check-abi` 必须通过。
- **启动、加载器与机器特性**：静态启动与加载器只在层定义 `HAVE_AUX_VECTOR`（仅 Linux 层）时解析辅助向量，共用解析器消费 AT_PHDR／PHNUM／PAGESZ／ENTRY／SECURE／RANDOM／HWCAP–HWCAP4／PLATFORM／CLKTCK／FPUCW／MINSIGSTKSZ／SYSINFO_EHDR 与 rseq 尺寸，栈与指针守卫源自 16 字节 AT_RANDOM；无向量时静态路径靠 `__ehdr_start` 定位且无随机字节。Casxi 启动块定义为携带这些 glibc 语义、不含 Linux 系统调用号的辅助向量；加载器入口 `_dl_sysdep_start` 需自行实现（Linux 基于向量、Hurd 基于自身内核初始化），vDSO 路径保持关闭。Linux AArch64 用 prctl 启用守卫控制栈与内存标记、从 HWCAP 读 CPU 特性，Casxi 以固定 Cortex-A76 特性集替代，不发 prctl。
- **NPTL 的内核接口**：线程创建走 `clone3`／`clone`，所有低层等待走 `futex` 系统调用，线程身份走 `set_tid_address`，robust 互斥走 `set_robust_list`，每线程注册 rseq，取消与凭据变更走保留信号，栈为匿名映射加 guard advice；generic 层假定单线程。端口把这一层映射到原生线程与等待原语（唯一 compare-and-park），rseq 禁用、尺寸为零，robust 互斥要么等价实现要么显式不支持。
- **构建工具与配置选项**：INSTALL／configure 的最低版本（make 4.0、GCC 12.1、binutils 2.39、texinfo 4.7、gawk 3.1.2、bison 2.7、sed 3.02、Python 3.4、gettext 0.10.36）全部由目录锁的版本满足；configure 也接受 LLD 13 或 gold 1.14，但 GNU as／ld 仍是文档化的 bootstrap。`--with-headers`／`--enable-kernel` 仅 Linux；PIE 默认、static PIE、栅护、fortify、bind-now、mathvec、SFrame、内存标记（Cortex-A76 关闭）、static NSS 等逐项待记录决策。
- **编译入路径与数据**：默认 shell、resolver／nsswitch／ld.so 配置与缓存路径编译入库；默认服务开关各库用 files、主机与网络加 dns，构建 files／db／compat 三个服务模块；SUPPORTED 列 500 个 locale 于安装时编译为归档；gconv 61 条内置加 1,355 条额外模块／别名行；树内 tzcode 2024a，区数据来自外部 tzdata。这些是与系统环境审计共同决定的平台数据，不静默继承。
- **测试 harness**：交叉构建无 test-wrapper 不跑测试，上游 wrapper 经 SSH 运行；`tests-unsupported` 显式列出；容器测试依赖 Linux 命名空间；`check-abi` 在构建宿主运行，conformtest 头一致性为仅编译检查。Casxi 复用 harness：自有 wrapper 走原生服务传输，容器测试保持不支持。

记录绑定 glibc 2.42 的 85 个源码成员与 163 处字面锚点（含"不含 casxi"的零计数锚点），16 条选择行中 11 处为必需移植修改、2 处复用族默认、3 处为决策；15 项库存由验证器在 `--sources` 模式重算。父运行时契约按精确输入摘要引用四个新文件，`gnu-toolchain-pins`、`full-configured-graphs` 缺口改为引用该记录并列出剩余处置。

## 独立复核

本批提交后发起一轮独立读源复核，对照 16 条选择行逐项核对解释是否准确、验证器能否被改动过的清单或归档绕过，以及是否遗漏非 Linux GNU libc 端口必需而记录未提及的文件。复核结论与由此产生的修正另行提交并补入本记录。

## 验证与发布

22 条命令、729 项适用工具测试 PASS：glibc 配置 15、runtime target 10、Rust 19、Go 13、LLVM 11、原生提供者 15、GNU 13、CPython 配置 19、engine 33、构建工具审计 51、审计关闭 8、seed 50、Lean PAL 472。glibc `--sources` 对固定归档核验通过（成员字节、锚点、harness 选择器及 15 项库存复算）；Rust／Go／LLVM `--sources`、runtime target、GNU、engine、CPython 配置核验及 `git diff --check`、改动文档本地链接通过；父契约 profile／provider／requirement／upstream 输入段无变化；内核、架构、固件与形式化源码无变化。

1,323 个仓库输入与提交 Git blob 一致，工作区干净。system 提交 `5c86acf58ab0da649d7b19d1aae9a91de06a2657` 已推送 `origin/docs/audit-closure`，远端回读一致。本批无新 main 合并，也没有上游 configure／build／test、完整 sysroot、QEMU 或 Pi 5 执行。此前完整工具套件的两项形式化适配错误仍未解决，本批未重跑完整套件，`formal_acceptance=false`。

以下路径相对 casxi-system：

| 收据 | SHA-256 |
| --- | --- |
| `artifacts/glibc-configuration-integration/20261014T003930.230419Z/summary.json` | `9399d029322d51a4f7fcabbe9604c36540c5ab2353bf675af2dcdd260ec842a7` |
| `artifacts/glibc-configuration-integration/20261014T003930.230419Z/commit-binding.json` | `ba4c0dfd9dcaa5516e84e4645ffa8b93158a0f1cb4101468cefc488ab5af83df` |
| `artifacts/glibc-native-configuration/20261014T003932.655010Z/summary.json` | `5f96cc01d8411492280e1bf26bd80567766fe0c8dac3b0a231c1a24b0f62e576` |

## 剩余依赖与下一步

glibc 记录留五项 AUDIT_OPEN：359 个 ENOSYS 桩的逐项处置、Linux 内核 ABI 头的逐项处置、ABI 常量（OS 编号、默认符号版本、加载器名、soname、缓存标志）决策、configure 选项取值决策、与系统环境审计共同的平台数据选择。端口目录、启动与加载器端口、线程层端口、configure 与构建运行、ABI 基线、一致性与目标测试运行、许可保留为 SPECIFIED_NOT_RUN。后续按 [Go bootstrap 选型](2026-10-13-go-bootstrap-selection.md#剩余依赖与下一步) 列出的逐项处置推进，并转向 M14/T00。
