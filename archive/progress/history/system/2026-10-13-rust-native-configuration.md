# Rust 原生目标与标准库配置交接

日期：2026-10-13（America/Los_Angeles）。接续[Go 构建模式、原生提供者与 wheel tag 交接](2026-10-13-go-provider-tag-handoff.md)，补齐其列出的三条缺边之一：完整原生 profile 的 Rust 配置图。保持[本阶段目标](../../../plans/archive/system.md#本阶段收敛与关闭检查)：M07/T00、M14/T00 继续 IN PROGRESS / QUALIFIED；M08/T00 当前已启用本地源范围 COMPLETE / PASS；E03、E05/E06 暂缓。

## 本批关闭的接口问题

- **目标选项**：从运行时目标契约推出 `aarch64-unknown-casxi`（OS `casxi`、环境 `gnu`、族 `unix`）的 14 项必需目标选项，每项标明来源：线程与原子保持启用、默认 unwind、动态链接、原生 TLS、尊重显式静态 C 运行时请求，并排除 Linux 参考启用的 outline atomics，因而标准库的 LSE 初始化器不会编译。固定编译器的 OS 是封闭枚举，内建目标须有具名变体与注册项，开放值只接受 JSON 规范。查清在静态 C 运行时下请求 dylib／cdylib／proc-macro 时，编译器以警告丢弃该类型并从支持列表中省略、继续编译其余类型，退出码为零不构成检查依据；只有显式 `+crt-static` 才选中静态运行时。六组 Linux 参考选项（含两个 LLVM 版本都接受的 triple／data layout）标为仅参考、待定。
- **标准库 feature**：`backtrace` 可捕获帧但对未列出 OS 的已装载对象发现为空；`panic-unwind` 经 unix 族选中 Itanium ABI 实现与 GCC 兼容 personality。父契约选定的 `system-llvm-libunwind` 在固定源码中只改变 musl、OpenHarmony 和 Linux gnu／uclibc 的链接子句（Cargo 清单注释写的是 Linux 与 Fuchsia），对 Casxi 有无该 feature 都没有任何 `#[link]` 生效；端口必须自行添加链接唯一原生 LLVM unwinder 的子句，unwind crate 与 libc crate 都不得引入 GNU unwinder。
- **平台分派**：unix 族自动选中分配、环境、描述符、文件、终端检测、socket、主机名、管道、进程、标准流、时间与错误模块的 unix 实现，同步原语走 pthread／queue 实现，CPU 特性检测回落到编译期集合。另有 15 处选择必须显式修改移植，其中 8 处在固定源码下无法编译或链接：`restricted_std` 使整个库标为 unstable、依赖者全部编译失败；libc crate 对未列出 OS 没有平台定义；熵后端没有匹配分支、填充函数未定义；参数捕获模块与可执行路径查询只在具名 OS 条件下定义却被无条件使用；unix 扩展模块与线程命名的导入无法解析；errno 访问函数只对具名 OS 绑定 `__errno_location`，Casxi 会要求固定 glibc 2.42 并不定义的未修饰符号，每次链接都失败。其余 7 处可以构建但结果错误或退化：环境常量回退为空的族名、OS 名和库前后缀；可用并行度返回不支持；backtrace 对象发现为空；`strerror_r` 按 XSI 签名声明却绑定到 glibc 的 GNU 变体，返回指针被当作整数检查，每条 OS 错误文本为空或 panic；`MSG_NOSIGNAL` 在 socket 实现及 unix stream／datagram 扩展中对未列出 OS 定义为零，向已关闭对端写入可能触发管道信号而非错误；TLS 析构走 pthread key 列表而非 C 库的 DSO 句柄登记，另有 std 自有的 guard key 析构不受该登记保护，含标准库的共享对象在线程存活时卸载仍不安全。四项复用默认值带有比 Linux 弱的保证需要决策：close-on-exec 非原子设置、文件锁不支持、栈溢出处理为空模块、跳过 glibc 最小栈查询。
- **测试入口**：绑定 std 集成测试中的五个文件与两个 run-make 目录的精确测试名或指令。`thread.rs` 选中的测试不创建线程，其中 `available_parallelism` 仅对五个具名平台 should_panic，未修改源码的"不支持"结果会使该测试失败而非通过；compiletest 的 `only-linux` 按目标 OS 而非宿主评估，原子宽度测试对 Casxi 目标会被跳过，须新增用例；C-unwind 夹具以普通 C 驱动编译，原生驱动需默认发出 unwind 表。

契约绑定 135 个源码成员：Rust 1.99.0、glibc 2.42（三份 errno／strerror／exit 源文件，用于符号事实）、libc crate 0.2.189 与 backtrace 子模块，126 处字面锚点含 "不含 casxi" 的零计数锚点。父运行时契约按精确输入摘要引用四个新文件；`full-configured-graphs` 缺口改为引用 Rust 记录并列出其余项。

## 独立复核与修正

提交前由一轮独立读源复核对照 14 条原始选择行：参数捕获一行为假（原记为复用族默认，实为未声明模块、无法编译）；平台层一行夸大（漏掉 `current_exe`、`errno_location`、`strerror_r` 与 `MSG_NOSIGNAL`）；`system-llvm-libunwind` 的 Linux／Fuchsia 归因来自注释而非代码；`restricted_std` 实为构建即失败而非静默；"拒绝" crate 类型实为警告丢弃；`thread.rs` 选中测试并不创建线程、`only-linux` 针对目标而非宿主。全部在提交前修正：选择行由 14 条扩为 19 条（15 处必需修改、3 处复用默认、1 处弱保证决策），新增 glibc 来源与 46 处锚点，验证器补充测试类型与入口路径对应、来源角色与夹具范围一致性、清单范围内链接成员拒绝，以及允许属性续行的测试选择器匹配。复核确认验证器无法在改动过的清单或归档上通过，本地文档规则无违规。

## 验证与发布

21 条命令、722 项适用工具测试 PASS：Rust 配置 19、runtime target 10、Go 13、LLVM 11、原生提供者 15、GNU 13、CPython 配置 19、engine 33、构建工具审计 51、审计关闭 8、seed 50、Rust sysroot 8、Lean PAL 472。Rust `--sources` 对四份固定归档核验通过（含 69 个文件／1,725 处 OS 条件的清单计数复算）；Go／LLVM `--sources`、runtime target、GNU、engine、CPython 配置核验及 `git diff --check`、改动文档本地链接通过；父契约的 profile／provider／requirement／upstream 输入段无变化；内核、架构、固件与形式化源码无变化。

1,319 个仓库输入与提交 Git blob 一致，工作区干净。system 提交 `608034d90f62111ccf4ec870f9cc517d765111bc` 已推送 `origin/docs/audit-closure`，远端回读一致。本批无新 main 合并，也没有上游 configure／build／test、完整 sysroot、QEMU 或 Pi 5 执行。此前完整工具套件的两项形式化适配错误仍未解决，本批未重跑完整套件，`formal_acceptance=false`。

以下路径相对 casxi-system：

| 收据 | SHA-256 |
| --- | --- |
| `artifacts/rust-configuration-integration/20261014T000803.229407Z/summary.json` | `eda80224e56fa97b64e5614db1c129e9493de5b461f180b54ff7b85b4446f8d6` |
| `artifacts/rust-configuration-integration/20261014T000803.229407Z/commit-binding.json` | `0eb57e65ee5cb5f7e0d2ba5eb77484f9a1cf5726d40fa2d329c880fb984dd697` |
| `artifacts/rust-native-configuration/20261014T000740.026617Z/summary.json` | `4c10cfd26cedd5acdaef4dbb4b46f8a4af97f389a061526b61c2174a2c53faf6` |

## 剩余依赖与下一步

M07/T00 "必需运行时配置与依赖图"仍缺 glibc 配置图与 Go bootstrap gc 精确身份两条边；Rust 记录另留四项 AUDIT_OPEN：unix 实现文件内 1,725 处 OS 条件（69 个文件，含 unix 扩展模块与共享 socket 实现）尚未逐条处置，本批 19 行只是已发现的部分；六组仅参考目标选项未定值；编译器 LLVM 源码（`.gitmodules` 只给仓库与分支，子模块提交不在归档或任何锁文件中）无精确绑定；libc crate Casxi 模块对照原生 glibc 头文件的核对方法未选定。目标规范、库移植、unwinder 链接图、配置后依赖图、套件执行、crate 类型检查与许可保留为 SPECIFIED_NOT_RUN。下一项优先补 glibc 原生配置图（CRT／NPTL／loader 端口配置）与 Go bootstrap 身份，复用已固定来源和平台契约。

M14/T00 不受本批影响：provider 锁／生命周期／模块隔离、认证信任更新与 pip 信任组合、backend／样例图、测试 harness 依赖和发行归属仍开放；CPython 标准库分区仍为 40 已映射／249 必需未映射。

已明确的平台行为、适配责任与正反测试交给后续实现，实际生成物身份随构建取得；不重新逐函数审查成熟上游算法，不递归展开未选测试／开发／CI。审计完整关闭后按既定顺序推进一般应用入口、运行时线程／等待／VM、真实标准库切片及通用／Pi 5 多核。
