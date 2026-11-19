# GNU libc 原生配置交接

日期：2026-10-13（America/Los_Angeles）。接续[Rust 原生目标与标准库配置交接](2026-10-13-rust-native-configuration.md)，补齐 M07/T00 "必需配置与依赖图"中的 glibc 配置图。保持[本阶段目标](../../../plans/archive/system.md#本阶段收敛与关闭检查)：M07/T00、M14/T00 继续 IN PROGRESS / QUALIFIED；M08/T00 当前已启用本地源范围 COMPLETE / PASS；E03、E05/E06 暂缓。本记录描述经独立复核修正后的最终状态（system `4c14fe6`）；首次提交 `5c86acf` 的差异见下文"独立复核与修正"。

## 本批关闭的接口问题

- **目标识别**：随附 `config.sub`（2022-01-03）对两种三元组形式都拒绝——`casxi` 不在 OS 名单，`casxi-gnu` 不在内核／libc 配对名单。`configure` 的平台门匹配 `*-gnu*`，因此一旦 `config.sub` 放行，宿主串 `aarch64-casxi-gnu` 不改门即可通过，只有裸 `casxi` 形式被挡；其他情况的文档化绕过方式是 preconfigure 片段置 `libc_config_ok`，不是 hacker mode。让 `abi-tags` 区分 Hurd 与 Linux 的 `gnu→gnu-gnu` 改名只作用于开头的 gnu，故 `abi-tags` 看到的是 `aarch64--casxi-gnu`，需要自己的行。过门之后 `configure` 再按 `sysdeps` 目录是否存在判定 OS 是否受支持；sysdeps 搜索会依次尝试带与不带 libc 后缀的 OS 名，preconfigure 片段只在 `sysdeps` 下一层被发现，所以 `sysdeps/casxi/preconfigure` 是放端口设置的位置。
- **sysdeps 端口目录与系统调用机制**：Linux 层 Implies `nptl`、`gnu`、`unix/inet`，其 AArch64 目录 Implies 机器 NPTL 头；Hurd 层 Implies `gnu`、`unix/bsd` 和自有线程库，经 BSD 层到达 `unix/inet`。公共集合之外的源码目录来自 `Subdirs`：`unix/inet` 带入 inet、resolv、hesiod、sunrpc、nis、nscd、nss，POSIX 层带入 login。Casxi 目录因此须 Implies `nptl`、`gnu`、`unix/inet` 与机器 NPTL 头，漏掉 `unix/inet` 就不会编 resolver 和名字服务模块。Hurd 以 `inhibit-unix-syscalls`、`inhibit-sysdep-asm`、`inhibit-glue` 关闭由 `syscalls.list`（Linux 99 条、通用 unix 91 条）与 `arch-syscall.h`（AArch64 323 个号）生成包装的机制，全部接口用 C 实现；Casxi 照此办理，不复制 Linux 层。
- **ENOSYS 桩与内核 ABI 头库存**：sysdeps 之外有 342 个文件、359 处带链接期警告的桩（358 个不同函数名）。警告标记并不固定失败值：多数以 ENOSYS 失败，但浮点环境桩不设 errno 且被 AArch64 机器层覆盖，`_exit` 桩直接 abort，`getpgid` 桩把参数当成功值返回，少数以 EINVAL 失败。Linux 层以 609 个顶层文件和 101 个 AArch64 文件覆盖其支持的部分，Hurd 层有 304 个。Linux 的 `bits`／`sys`／内部头各 95／29／10 个定义内核 ABI 常量与结构；generic 层还有每个端口都必须替换的占位文件：`bits/errno.h` 与 `arch-fd_to_filename.h` 直接 `#error`，`bits/posix_opt.h` 为空，`internal-signals.h` 不保留任何信号，generic 加载器入口文件 `#error`，rseq 头只存在于 Linux 层却被线程库无条件包含。每个桩与每个头都需逐项处置，桩不得被"什么都不做的成功"替换。
- **ABI 身份与符号版本**：每个可执行文件携带的 ABI 注记编号来自 `abi-tags`（Linux 0、Hurd 1，无 casxi 项），注记头由该文件生成，宿主无匹配行时构建失败；加载器只接受 System V 与 GNU 的 ELF OSABI、不检查注记；`libc-abis` 没有 AArch64 三元组条目。`shlib-versions` 按层固定默认符号版本、加载器名与 soname：Linux AArch64 为 `GLIBC_2.17`、`ld-linux-aarch64.so.1`、`libc.so.6`（abilist 含 2,769 个 libc 与 9 个加载器符号），Hurd 为 `GLIBC_2.2.6`、`libc.so.0.3`。构建期望 generic abilist 保持为空，但 generic libc 列表实际含一条 `pidfd_getfd`，且 `update-abi` 规则以已存在的 abilist 为前置。Casxi 须新增 abi-tags 行、自己的 shlib-versions，在端口目录先建立空 abilist，再由首次接受的构建用 `update-abi` 生成基线，此后 `check-abi` 必须通过。
- **启动、加载器与机器特性**：静态启动与加载器只在层定义 `HAVE_AUX_VECTOR`（仅 Linux 层，Hurd 不定义）时解析辅助向量，共用解析器消费 AT_PHDR／PHNUM／PAGESZ／ENTRY／SECURE／RANDOM／HWCAP–HWCAP4／PLATFORM／CLKTCK／FPUCW／MINSIGSTKSZ／SYSINFO_EHDR 与 rseq 尺寸，栈与指针守卫源自 16 字节 AT_RANDOM。`__ehdr_start` 回退位于向量初始化器内部，服务于缺 AT_PHDR 的向量；没有向量特性时公共启动代码不设置程序头，Hurd 自行设置并同时设 secure 标志。静态 libc 链接 generic 的 secure 标志，默认值为 secure，所以没有向量的静态程序会以 secure 模式运行除非端口清除；没有随机字节时栈 canary 为固定终止符值、指针守卫等于栈守卫。Casxi 启动块定义为携带这些 glibc 语义、不含 Linux 系统调用号的辅助向量，secure 标志与随机字节为必填；加载器入口 `_dl_sysdep_start` 需自行实现，vDSO 路径保持关闭。Linux AArch64 用 prctl 启用守卫控制栈与内存标记、从 HWCAP 读 CPU 特性，Casxi 以固定 Cortex-A76 特性集替代，不发 prctl。随机数门面仅在熵调用返回 ENOSYS 时回退到 random／urandom 设备文件，其他失败直接终止进程，端口要么实现熵调用，要么保留 ENOSYS 桩并提供两个设备文件。
- **NPTL 的内核接口**：NPTL 没有可分离的"OS 层"：15 个线程库源文件在 67 处直接发 Linux 系统调用，涉及 clone（经机器包装）、futex／futex_time64（含优先级继承操作）、gettid／tgkill、set_tid_address、set_robust_list、rt_sigprocmask／rt_tgsigqueueinfo、sched_getaffinity／setaffinity／setscheduler／yield，以及被取消的主线程走裸 exit。凭据变更以裸系统调用号广播到每个线程，预设每线程内核凭据；取消与凭据变更用 generic 信号头并未保留的保留信号；rseq 头仅 Linux 有却被无条件包含；优先级继承与 robust 互斥路径只在定义 futex 系统调用号时编译，不定义就静默丢失。端口须把每个站点映射到原生线程与等待原语（唯一 compare-and-park），rseq 以尺寸零禁用，robust 互斥要么等价实现要么显式不支持，是否提供优先级继承互斥须明确决策。
- **构建工具与配置选项**：INSTALL 列出的最低版本（make 4.0、GCC 12.1、binutils 2.39、texinfo 4.7、gawk 3.1.2、bison 2.7、sed 3.02、Python 3.4、gettext 0.10.36）全部由目录锁的版本满足，并明确只支持 GNU as／ld；configure 只对链接器、make、gawk、bison、编译器和 Python 缺失或过旧报错，msgfmt、makeinfo、sed 缺失只警告，且不检查汇编器版本；configure 也接受 LLD 13 或 gold 1.14，但不作为选项。`--enable-kernel` 仅 Linux；`--with-headers` 是通用的系统头机制（`-nostdinc -isystem`），Hurd 先例即以此提供自己的系统头，Casxi 的系统头目录是待记录决策之一；PIE 默认、static PIE、栈护、fortify、bind-now、mathvec、SFrame、内存标记（Cortex-A76 关闭）、static NSS 等逐项待记录。
- **编译入路径与数据**：默认 shell、resolver／nsswitch／ld.so 配置与缓存路径编译入库；编译入的服务开关默认（`nss_database.c`）各库用 files、主机与网络用 files 再 dns，随附 `nsswitch.conf` 只是同样默认的样本，构建 files／db／compat 三个服务模块。SUPPORTED 列 500 个 locale 由单独的 make 目标（非普通 install）编译为归档；可装载字符集转换器为共享对象并随 61 条内置列表加 1,355 条额外模块／别名行安装，内置转换器另在编译表中；树内 tzcode 2024a，区数据来自外部 tzdata。这些是与系统环境审计共同决定的平台数据，不静默继承。
- **测试 harness**：交叉构建须在 `make check` 时以 make 变量给出 test-wrapper 才跑测试，上游 wrapper 经 SSH 运行；`tests-unsupported` 显式列出；容器测试依赖 Linux 命名空间；`check-abi` 在构建宿主运行，conformtest 头一致性为仅编译检查。Casxi 复用 harness：自有 wrapper 走原生服务传输，容器测试保持不支持。

记录绑定 glibc 2.42 的 112 个源码成员与 209 处字面锚点（含"不含 casxi"的零计数锚点），17 条选择行中 12 处为必需移植修改、2 处复用族默认、3 处为决策；16 项库存（含 ENOSYS 桩与线程库裸系统调用两项名称库存）由验证器在 `--sources` 模式重算。父运行时契约按精确输入摘要引用四个新文件，`gnu-toolchain-pins`、`full-configured-graphs` 缺口改为引用该记录并列出剩余处置。

## 独立复核与修正

首次提交 `5c86acf` 后发起一轮独立读源复核，对照 16 条原始选择行逐项核对。复核确认 14 条问题，全部对源码核实成立并在 `4c14fe6` 修正：

- **四条选择行的"未修改源码"陈述有误**：三元组识别（configure 门其实放行 `casxi-gnu`，绕过方式是 preconfigure 而非 hacker mode）；启动向量（`__ehdr_start` 回退写反，且漏掉无向量时静态程序默认 secure、守卫退化）；ENOSYS 桩（"全部以 ENOSYS 失败"不实）；NPTL 内核接口（严重低估：不是一个可替换的 OS 层，而是 15 个文件 67 处裸系统调用，含 gettid／tgkill、按系统调用号的 setxid、裸 exit、sched 调用、PI futex、仅 Linux 的 rseq 头、generic 信号头不保留信号）。
- **一条"要求"写错**：端口目录的 Implies 漏了 `unix/inet`，照原文建目录不会编 resolver／NSS，与同记录的编译入路径行自相矛盾。
- **遗漏项**：每个端口必须替换的 generic 占位文件；generic libc abilist 不为空、`update-abi` 需先有 abilist 文件；`csu/Makefile` 由 abi-tags 生成注记头；熵调用失败时 arc4random 的回退与致命条件；preconfigure 片段的放置深度。
- **措辞不精确**：locale 由单独 make 目标安装；gconv-modules 是可装载模块列表而非"内置"；configure 对 msgfmt／makeinfo／sed 只警告；`--with-headers` 是通用机制而非仅 Linux；服务开关默认应引用 `nss_database.c`；test-wrapper 是 make 变量。

修正后选择行由 16 条扩为 17 条（新增熵来源一行），证据成员由 85 个增至 112 个，锚点由 163 处增至 209 处，新增"线程库裸系统调用"名称库存与"线程系统调用站点处置"义务，AUDIT_OPEN 由五项增至六项。复核另确认验证器无法在改动过的清单或归档上通过，文档规则无违规。

## 决策

2026-10-13 用户决定：初始原生 profile **暂不提供优先级继承互斥**。glibc 侧的处置是不定义 futex 系统调用号，`PTHREAD_PRIO_INHERIT` 协议显式返回 `ENOTSUP`，而不是因编译条件静默丢失；日后提供需要内核新增优先级继承机制，归 M08 调度策略复核时另行决定。该处置已写入 system 记录（`463279e`，线程行与线程系统调用站点义务），不改变其他六项 AUDIT_OPEN。

## 验证与发布

两次整批验证各 22 条命令、729 项适用工具测试 PASS：glibc 配置 15、runtime target 10、Rust 19、Go 13、LLVM 11、原生提供者 15、GNU 13、CPython 配置 19、engine 33、构建工具审计 51、审计关闭 8、seed 50、Lean PAL 472。glibc `--sources` 对固定归档核验通过（成员字节、锚点、harness 选择器及全部库存复算）；Rust／Go／LLVM `--sources`、runtime target、GNU、engine、CPython 配置核验及 `git diff --check`、改动文档本地链接通过；父契约 profile／provider／requirement／upstream 输入段无变化；内核、架构、固件与形式化源码无变化。

1,327 个仓库输入与提交 Git blob 一致，工作区干净。system 提交 `4c14fe6490a10b2e32b6d7644fb08468e2b6f698` 已推送 `origin/docs/audit-closure`，远端回读一致；决策记录提交 `463279e956a82af518ae8b16f2c1aa49fb465da5` 另经同一验证脚本 PASS（729 项）并推送；首次提交为 `5c86acf58ab0da649d7b19d1aae9a91de06a2657`（1,323 输入绑定）。本批无新 main 合并，也没有上游 configure／build／test、完整 sysroot、QEMU 或 Pi 5 执行。此前完整工具套件的两项形式化适配错误仍未解决，本批未重跑完整套件，`formal_acceptance=false`。

以下路径相对 casxi-system：

| 收据 | SHA-256 |
| --- | --- |
| `artifacts/glibc-configuration-integration/20261014T011055.483074Z/summary.json` | `f845a4330235333c0c6857d35e2e23567fed2a85d8f3a26558032d49618e25f8` |
| `artifacts/glibc-configuration-integration/20261014T011055.483074Z/commit-binding.json` | `91006f219baf6def5f83a76d30166c5e382e346713df31a5f2e22f129cab72b7` |
| `artifacts/glibc-native-configuration/20261014T011057.843043Z/summary.json` | `97bd7c22dd204a862305a7ba0aff840168dab38718e0851587657b370af6cbe1` |
| `artifacts/glibc-configuration-integration/20261014T003930.230419Z/summary.json`（首次） | `9399d029322d51a4f7fcabbe9604c36540c5ab2353bf675af2dcdd260ec842a7` |

## 剩余依赖与下一步

glibc 记录留六项 AUDIT_OPEN：359 个桩的逐项处置（须读各自实际失败值）、Linux 内核 ABI 头与 generic 占位文件的逐项处置、线程库 67 处系统调用站点的逐项映射（含优先级继承互斥决策）、ABI 常量（OS 编号、默认符号版本、加载器名、soname、缓存标志）决策、configure 选项取值（含系统头目录）决策、与系统环境审计共同的平台数据选择。端口目录、启动与加载器端口、线程层端口、configure 与构建运行、ABI 基线、一致性与目标测试运行、许可保留为 SPECIFIED_NOT_RUN。后续按 [Go bootstrap 选型](2026-10-13-go-bootstrap-selection.md#剩余依赖与下一步) 列出的逐项处置推进，并转向 M14/T00。
