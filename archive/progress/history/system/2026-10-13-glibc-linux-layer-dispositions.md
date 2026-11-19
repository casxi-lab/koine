# GNU libc Linux 层头文件与线程库系统调用处置

日期：2026-10-13（America/Los_Angeles）。接续[GNU libc 桩处置](2026-10-13-glibc-stub-dispositions.md)，处理 M07/T00 中[glibc 原生配置交接](2026-10-13-glibc-native-configuration.md)遗留的"内核 ABI 头／generic 占位处置"与"线程库 67 处系统调用站点映射"。保持[本阶段目标](../../../plans/archive/system.md#本阶段收敛与关闭检查)：M07/T00、M14/T00 继续 IN PROGRESS / QUALIFIED；M08/T00 当前已启用本地源范围 COMPLETE / PASS；E03、E05/E06 暂缓。

## 本批关闭的接口问题

- **头文件分类**：Linux 层 bits／sys／include 下 134 个头文件（128 个安装名）按三项固定事实机械分类：Linux 与 Hurd 层之外是否存在同路径通用头（顶层 `include/` 构建内部包装不计）、Linux／Hurd 层之外的源文件是否包含它、分区行与已映射行的 CPython C 源是否包含它。结果：GENERIC_COUNTERPART 58（其中 18 个 Hurd 也自行覆盖，优先复核）、GENERIC_PLACEHOLDER_MUST_REPLACE 2（`bits/errno.h`、`bits/posix_opt.h`）、LINUX_ONLY_REQUIRED_OUTSIDE 7（`bits/pthread_stack_min-dynamic.h`、`bits/stdio_lim.h`、`bits/types/idtype_t.h` 由通用源包含须提供 Casxi 等价；`sys/epoll.h`、`sys/inotify.h` 为 nscd 可选特性；`sys/mount.h` 仅测试支撑；`sys/prctl.h` 为线程命名与 pt_chown）、LINUX_PUBLIC_API_CONSUMED 4（`sys/eventfd.h`、`sys/timerfd.h`、`sys/pidfd.h`、`sys/user.h` 仅被 CPython 源在配置守卫下包含）、LINUX_ONLY_EXCLUDED 57。七个占位文件（配置记录点名的 `bits/errno.h`、`bits/posix_opt.h`、`arch-fd_to_filename.h`、`internal-signals.h`、`elf/dl-sysdep.c`、`rseq-internal.h`、`kernel-features.h`）核实存在并记录替换方式。
- **线程库系统调用**：按配置记录的清单模式重算 67 处 `INTERNAL_SYSCALL` 出现（15 个文件），其中 31 处为调用站点、点名 13 个系统调用（futex 6、futex_time64 5、tgkill 4、rt_sigprocmask 3、set_robust_list 3、sched_setaffinity 2、exit 2、其余各 1），每处记录所在函数或宏（如 `__futex_abstimed_wait_common64`、`create_thread`、`lll_futex_syscall!`）。13 个系统调用各映射到一个原生原语：futex 等待／唤醒映射到比较并停泊原语（REALTIME／MONOTONIC 绝对超时，优先级继承站点按既定决定返回 ENOTSUP）、线程身份、线程定向信号与掩码、yield、exit 为 SPECIFIED；robust 列表、CPU 亲和性（设置／查询）与调度策略为 DECISION_REQUIRED。
- **待用户决定（9 项）**：epoll、eventfd、timerfd、pidfd、mount 五个 Linux 专有接口是原生提供还是报告缺失（影响 CPython configure 结果与 nscd 回退）；robust 互斥（原生 owner-death 列表或 `pthread_mutexattr_setrobust` 返回 ENOTSUP）；CPU 亲和性（遵循 SMP 核集或仅接受全集）；调度策略（仅 SCHED_OTHER 还是原生实时策略）。记录列出全部决定与建议值，两项父义务保持 AUDIT_OPEN 直至记录决定。
- **父记录绑定**：glibc 配置记录 `kernel-abi-header-disposition` 与 `thread-syscall-site-disposition` 义务文字引用新记录并列出待决项（状态保持 AUDIT_OPEN），审阅摘要重算，其余各段不变；运行时契约新增 `glibc_linux_layer_review` 绑定四个新文件、刷新 glibc 记录摘要并在 `full-configured-graphs` 缺口记入；两份文档相应段落更新。
- **义务**：`casxi-headers` SPECIFIED_NOT_RUN；`linux-api-decisions`、`thread-primitive-decisions`、`generic-header-review` AUDIT_OPEN。

## 决策

后续：用户已选择五项 Linux 接口缺失、库级 robust 回退、每线程亲和性和原生实时策略；本节保留当时建议，最终选择与复核修正见 [决定与修正](2026-10-15-glibc-linux-layer-decisions.md)。仅记录选择不足以关闭通用头复核或调度语义父义务。

本批提出 9 项待决（见上），尚未决定；建议值：五个 Linux 专有接口初始均报告缺失（CPython selectors 回退 poll，os 模块相应函数不可用，nscd 不启用 epoll／inotify）；robust 互斥初始不支持并显式返回 ENOTSUP；亲和性初始仅接受全核集、其他掩码返回 EINVAL；调度策略初始仅 SCHED_OTHER、其他策略返回 ENOTSUP。

## 验证与发布

26 条命令、759 项适用工具测试 PASS：Linux 层处置 9、桩处置 10、Rust unix 条件 14、Rust 配置 19、runtime target 10、glibc 15、Go 配置 13、Go bootstrap 13、LLVM 11、原生提供者 15、GNU 13、构建工具审计 51、seed 50、审计关闭 8、engine 36、Lean PAL 472。Linux 层处置 `--sources` 实际流式读取 Linux／Hurd 层之外的全部 glibc 源与 CPython 消费者源：重算全部头文件行、占位文件、31 处站点与 67 处出现计数；桩处置、glibc 配置、Rust 条件、runtime target、GNU、engine、构建工具审计核验及 `git diff --check`、改动文档本地链接通过；运行时契约 profile／provider／requirement／upstream 输入段与 glibc 记录除义务外各段无变化；内核、架构、固件与形式化源码无变化。

1,343 个仓库输入与提交 Git blob 一致，工作区干净。system 提交 `f0836a29d127caa91eb886f4e4fa55cca1f486eb` 已推送 `origin/docs/audit-closure`，远端回读一致。本批无新 main 合并，未构建、未运行 glibc 或任何消费者；没有 QEMU 或 Pi 5 执行。此前完整工具套件的两项形式化适配错误仍未解决，本批未重跑完整套件，`formal_acceptance=false`。

以下路径相对 casxi-system：

| 收据 | SHA-256 |
| --- | --- |
| `artifacts/glibc-linux-layer-integration/20261014T054322.973578Z/summary.json` | `5c99c6eceb9f794c1edd63a0e146cd52065d3c85e3cecb9e94279130cb7afa86` |
| `artifacts/glibc-linux-layer-integration/20261014T054322.973578Z/commit-binding.json` | `ed1c08a5b0a2cfa6e44964d0fb9268cb71666650c92fdddc6135418b61b4e3bb` |
| `artifacts/glibc-linux-layer-dispositions/20261014T054326.257305Z/summary.json`（`--sources`） | `7468ae775842de31f8ba5e12e66c31f5a20e2c8bf5fff5eb4e845b81e4eb94ee` |
| `artifacts/glibc-linux-layer-dispositions/20261014T054327.604884Z/summary.json` | `a2fbbdf23d4e91c44c161208a7c810c87460f76baf0184086a83e68583ed6149` |
| `artifacts/glibc-native-configuration/20261014T054327.746114Z/summary.json` | `c0a165d1fc756db1acb21e1c78afdaf93ae04afc0e7c11eb2cf234843d6e4d31` |
| `artifacts/runtime-target-contract/20261014T054327.874581Z/summary.json` | `c7ddf318acc5e4876b71ad01e3589d56db7d3554afaf226d7a6bedcbb0c0a3c7` |

## 剩余依赖与下一步

9 项决定记录后两项父义务可改为 SPECIFIED_NOT_RUN；58 个复用通用头须逐一对照原生服务语义复核；clone3 创建路径在 Linux 层清单之外，由父选择覆盖。Rust unix 条件与 glibc 桩两份记录的独立复核因会话额度中断，已重新发起并另行记录。M07/T00 其余逐项处置（ABI 常量与配置选项决策、参考目标选项、编译器 LLVM 源身份、libc ABI 核对方法、提供者 helper／OpenMP／许可）及 M14/T00 的 provider／packaging／backend 缺口不受本批影响。
