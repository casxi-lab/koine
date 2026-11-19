# GNU libc Linux 层决定与复核修正

日期：2026-10-15（America/Los_Angeles）。接续 [Linux 层处置](2026-10-13-glibc-linux-layer-dispositions.md)。实现库沿用 `docs/audit-closure@ae4e502` 的未提交候选；协调库从 `docs/audit-closure@f1e2bfd` 在独立工作树续作，主 checkout 的 CAS 进展未改动。

## 已确认的选择

用户明确选择：原生 glibc 端口不提供 epoll、eventfd、timerfd、pidfd、mount；robust 互斥沿用 glibc 库级回退；CPU 亲和性支持每线程核集；提供原生实时策略。五个接口、robust、亲和性设置／查询、调度策略合计九项选择均已记录。完整 Linux 兼容与 POSIX/GNU 目标保留。

`linux-api-decisions` 与 `thread-primitive-decisions` 记录为 `SPECIFIED_NOT_RUN`，含义为选择及相应后续义务已列明。`generic-header-review` 和新增 `scheduler-semantics` 仍为 `AUDIT_OPEN`；两项父义务 `kernel-abi-header-disposition`、`thread-syscall-site-disposition` 也保持 `AUDIT_OPEN`。撤回第一轮候选仅凭选型即关闭线程父义务的做法。

## 复核修正与接口边界

- **配置及回退**：CPython 的 epoll 函数检测是独立编译探测，不能由函数可链接性推断；要求隔离 sysroot、无旧缓存和 Linux 头污染。PollSelector 还依赖 poll 的无效描述符及空集合行为。timerfd 常量有独立宏守卫；pidfd 的 signal 接口与 P_PIDFD 也须缺失。固定 CPython 子进程 watcher 使用 waitid／WNOWAIT，通用 ENOSYS 实现不能冒充可用。
- **mount 与测试支撑**：CPython 的 mount 头仅在 Apple 分支使用；原生头不定义 CLONE_NEWNS。记录 FUSE 和 container 的不支持路径，以及 tst-lchmod 只执行部分路径的边界。
- **robust 与 PI**：回退只遍历 start_thread 处理的 robust 链表，不处理 list_op_pending、主线程退出／取消和原生强杀；后续首次取得锁者收到 EOWNERDEAD，不保证是被唤醒的等待者。普通 robust 分支不在 PI 的 syscall-number 守卫中，但仍需原生等待适配。PI 的内部 unlock 探测返回 ENOSYS（底层 -ENOSYS），公开 pthread_mutex_init 才返回 ENOTSUP；直接将内部结果写成 ENOTSUP 可能 abort。
- **亲和性与调度**：保留每线程核集和原生 FIFO／RR 的选择，移除第一轮候选未经独立规格确定的优先级数目、固定类排序和错误码细则。创建属性在 child 的应用入口前通过库锁协调，并非内核尚未调度 child；失败要等待 TID 清零与唤醒后再回收。CPU 数量、当前 CPU 测试适配、default-sched 收集器和特性宏都有后续义务。
- **测试分类**：tst-tpp.h 是辅助头而非测试；mutexpp 与 RR interval 包含 xtests，必须显式执行且排除提前成功。robust8 类可能提前返回成功，robust-fork 在不支持的组合上会失败；这些结果不能计为语义通过。依赖 Linux affinity skeleton 和 raw syscall 的测试需原生等价版本，原覆盖缺口继续保留。
- **机器检查**：新增清单行／手工处置一致性、精确覆盖、未决项责任归属及父子状态约束的反例。原 128 个安装头名、31 个直接调用站点、67 个出现计数的分类和来源保持不变；源码模式只重算这些事实与输入身份，不证明所有语义文字。

本轮使用之前完成的 16 代理独立复核报告作为待核对发现，修订后另运行本地检查；未重新宣称一次新的独立复核通过。报告保存在实现库 `artifacts/linux-layer-decision-review/prior-independent-review.json`。

## 验证与提交

27 条本批适用命令、783 项工具测试 PASS；包含 Linux 层处置 12 项测试、glibc 原生配置、桩处置、Rust 条件、运行时／引擎契约和相关审计回归。固定 glibc／CPython 等归档的源码模式重算、文档与 JSON 对照、本地链接和空白检查通过。验证期间全部跟踪输入及未跟踪文件集合不变；1343 个输入已与提交 Git blob 逐一绑定，零失配。

实现库提交 `bb0f38ca854f3a1d6db40aba0f2041f4037e71aa` 已推送 `origin/docs/audit-closure`，远端回读一致。没有新增 main 合并；协调库在同名分支单独记录本批，CAS 主 checkout 保持原样。未改内核、架构、固件、形式化源码或运行时选型主体；本批不执行完整内核／形式化套件，不消除既有两项形式化适配错误。glibc 构建及原生消费者、QEMU、Pi 5 均为 NOT_RUN，`formal_acceptance=false`。

本轮专项首次运行暴露合成归档夹具仍携带未选头处置的错误，以及负例预期错误消息顺序变化；已令夹具按实际头集合提供输入，并保留校验器的完整覆盖规则，最终集成通过。此处不以历史 PASS 代替本次验证。

以下路径相对 casxi-system；验证收据 UTC 日期为 2026-10-16，对应本地 2026-10-15：

| 收据 | SHA-256 |
| --- | --- |
| `artifacts/linux-layer-decisions-integration/20261016T011237.516187Z/summary.json` | `14205103125cbe7b985f1e878b264b50576b4d7d10f4fce72f380492647f77f1` |
| `artifacts/linux-layer-decisions-integration/20261016T011237.516187Z/commit-binding.json` | `b2a101bb9952a049a7028fe31d582ec3bf922891c6ce192a2cb9afc0cb632596` |
| `artifacts/linux-layer-decision-review/scope-check.json` | `bbbd73f23012a20a1709767c937464cab6a86b74d79a9645910760f9e7759132` |
| `artifacts/linux-layer-decision-review/prior-independent-review.json` | `6e1000cadd277d3ac6d1413d05fccc85797abe2fcbd2604781864cc2bd92734c` |

## 剩余依赖

1. 逐项复核 58 个通用头与原生服务语义；继续 ABI 常量、配置选项和平台数据审计。
2. 为每线程亲和性及原生实时调度形成独立功能提案、规格和实际入口证明义务，归属 M07/T00、M08/T00 与后续 M08/T02。明确权限、缓冲区与错误、迁移完成、优先级范围、FIFO／RR 规则、量子、继承、预算／控制容量、策略转换和优先级上限互斥；不能用选型或测试名称关闭这些问题。
3. 已清楚的适配／上游测试责任交给 M07/T01–T03 和对应完整兼容任务；M14/T00 的 provider／packaging／backend 缺口继续。M07/T00、M14/T00 保持 IN PROGRESS / QUALIFIED，不以本批计数推断完成比例。
