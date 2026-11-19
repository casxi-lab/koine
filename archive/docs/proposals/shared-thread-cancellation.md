---
kind: proposal
id: SYS-GROUP-CANCEL-EXP-001
status: superseded
decided_by: [ADR-0017]
---

# SYS-GROUP-CANCEL-EXP-001：固定共享线程组的取消实验

- 稳定提案 ID / 规格版本：`SYS-GROUP-CANCEL-EXP-001` / 1；改变语义时递增规格版本并保留差异。
- 责任仓库 / 支持配置：casxi-system；AArch64、`smp-scheduler-test`、QEMU 2 / 4 CPU、预创建的单进程四线程、固定共享地址空间；通过 `--threads-cancel` 显式启用。
- 对应 CAP / 功能任务：CAP-23；`system/M08/T02`、`system/M08/T03`。
- 证明责任：`system/V00/T28`、`system/V02/T02`、`system/V03/T00`–`system/V03/T04`、`system/V03/T07`、`system/V08/T01`；本实验不关闭这些完整任务。
- 状态与证据：只维护在 [System 项目页](../../progress/archive/system.md)，关闭标准见 [System 计划](../../plans/archive/system.md)，遵循 [证明驱动开发规范](../../../docs/governance/proof-development.md)。
- 需求依据：共享线程组必须在运行中兄弟实际停止并完成结算后才能回收。复用 system `docs/parallel-threads.md` 的整组关闭与退休契约，以及 `Manager::cancel_group_fixed`、精确停止邮箱和分阶段退休 API。

## 需求与非目标

成功见证是：四个原生 EL0 线程在一个共享地址空间中完成原有数据与迁移预热；CPU0 随后作为控制器，其余 `N=cpus-1` 个 CPU 各执行一个精确线程 claim。每个远端 claim 先产生真实 EL0 定时中断观察，继续运行，再接收整组取消通知；控制器取得真实捕获返回，完成一次预算结算和邮箱确认，最后完成单一共享地址空间的失效、引用排空、清零和回收。2 / 4 CPU 分别要求 1 / 3 个远端停止见证，取消时另有 3 / 1 个 Ready sibling。

取消模式仍要求共享计数 `counter=16384`、线程位集 `cohort=15`，并复用原 EL0 完整数据与寄存器检查，包括 GPR、TLS、FP/SIMD 和栈窗口检查；不得为取消降低这些判断标准。原正常 `--threads` 模式保持正常退出语义和原断言，普通线程退出只终止自身，私有域取消模式也保留独立验证。取消模式的新增证据是整组停止、结算与回收顺序，不能由正常负载计数推定。

安全要求是身份、资源和顺序保持。活性要求仅为明确 QEMU 配置和测试截止内观察到有限完成；不推出任意调度公平性。时间要求是主机超时与 guest 截止的失败收容，不声明 WCET。本切片没有性能提升指标，不以吞吐变化代替正确性。

| 需求 ID | 可观察行为和判断标准 | 正例 / 反例 | 真实执行入口 | 证明义务 / required target | 运行验证 |
| --- | --- | --- | --- | --- | --- |
| SGC-R00 | 取消仅由显式、启动后不可变的配置启用；原数据、寄存器和正常模式检查保持 | `counter=16384`、`cohort=15`；错误选择器／不支持组合不能静默进入取消模式 | `user::parallel::threads::mode/prepare/report`、`threads::cancel::enabled/eligible` | SGC-O06；没有现有覆盖目标 | 正常线程与私有取消回归；模式拒绝样例 |
| SGC-R01 | 关闭目标进程全部 siblings；保留首次退出原因，不改变其他进程，不允许关闭后重新准入 | 初次及重复取消保留同一未完成 claim 集合；两次均在邮箱发布前 | `Manager::cancel_group_fixed` → `ObjectPool::terminate_process` → `close_process_owners` | SGC-O01 / O02 / O06；OPEN | 既有元数据正反例；原生终态与无重新分派记录 |
| SGC-R02 | 每个远端 claim 在取消前有真实中断观察；CPU 执行义务在实际捕获前保留，dispatch / grant 在对应 settlement 前保留，栈和根留到退休 | 2 / 4 CPU 分别有 1 / 3 个远端 IRQ 与停止见证；Ready、排队、请求或 IPI 本身不成立 | `threads::cancel::exception/service`、`context_switch::execute_fixed` | SGC-O01 / O02 / O03 / O05 / O06；OPEN | 分开记录观察、请求、拦截、捕获与结算，不合并为一个成功计数 |
| SGC-R03 | 共享事务内按 exact claim 发布停止，退出事务后发通知；旧 notice 不能确认新 dispatch | 重复请求不重收费；stale ack 拒绝；发布失败保留 Stopping、grant 和 backing | `user::parallel::stops::request`、`smp::stop::Requests` | SGC-O02 / O05 / O06；OPEN | claim / CPU / dispatch / notice 对应；迟到与重复记录拒绝 |
| SGC-R04 | 完整捕获并返回 permanent root / foreground stack 后，仍保留未结算义务；随后依次完成预算、Manager settlement、邮箱 ack | 每次 `complete_fixed` 后、`Reservations::settle` 前，退休仍 Busy，pages / ASIDs / ledger 不变；不得伪造事件或提前退还额度 | `user::parallel::execute/complete`、`threads::cancel::check_unsettled/settled`、`Manager::complete_fixed/settle_fixed` | SGC-O02 / O03 / O05 / O06；OPEN | 真实远端返回、完整上下文、exact elapsed、总账一致和零 outstanding grant |
| SGC-R05 | 四线程均 terminal 且真实执行／预算义务清空后，才开始一次进程退休 | 任一 retained sibling 标识同一退休；提前 begin、重复工作包拒绝；运行中不读取仅停机后可读的共享内存 | `Manager::begin_retirement`、`user::parallel::reclaim` | SGC-O04 / O06；OPEN | 四线程终态，active / grants / outstanding 为零；提前退休拒绝 |
| SGC-R06 | descriptor retirement → 全冻结 cohort TLBI ack → 全 sibling 引用排空 → scrub → 一次 commit | 缺 CPU ack 或保留引用不能 scrub/release；重复 ack/commit 拒绝；ASID、页、线程槽回到基线 | `execution::retirement`、`smp::retirement::Retirement`、`user::parallel::reclaim` | SGC-O04 / O05 / O06；OPEN | 原生缺 ack 与 translation-fault 检查；引用阻断沿用宿主用例，不外推为原生覆盖 |
| SGC-R07 | 每次运行绑定源码、镜像、启动代次、CPU 配置与完整事件顺序；失败不产生成功收据 | 缺事件、错身份、错顺序、超时或残留义务拒绝 | `tests/qemu_parallel.py`、`tests/parallel_thread_cancel_protocol.py`、对应协议单测 | SGC-O07；OPEN；解析器测试不是实现证明 | QEMU 2 / 4 CPU、确定性与多线程 TCG 分别留证；NOT RUN 不继承旧结果 |

原生进程 fault 负载及 `Completion::sibling_stops` 的 fault 控制器接线保持 OPEN。该原生取消矩阵不覆盖“先 capture、后才发起 cancel”的竞态，也不覆盖邮箱发布后或结算期间的重复取消；已有宿主元数据测试不能替代这些原生观察。动态创建／join、原子 compare-and-park、动态栈／VM、完整并发服务撤销、pthread/Rust/Go 原生适配、Pi 5 新范围、弱内存与机器／二进制对应仍由原任务承担。

## 独立规格与设计

状态包含一个进程身份、四个线程完整身份、各线程 Owner、每个活动 CPU 的 exact Claim、aggregate Reservations 及其内部 Ledger、停止邮箱和进程 Retirement。CPU cohort 固定为 2 或 4；地址与寄存器采用 AArch64 64 位布局，预算与代次保留原 API 的 checked 运算、溢出拒绝和 stale 身份语义。

prepare 与 freeze 建立初始状态：四线程已初始化，使用共同 root / ASID / backing 和各自用户／内核栈，具有 Ready saved context，没有遗留 wait 或 CPU 义务。四线程先完成原有数据与迁移预热，停在未释放的 spin gate；仅当四者均 Ready、访问过完整 cohort 且活动预算清空时，取消控制器才 armed。真实中断前置由 exception 路径建立，不能从 Manager 状态或启动屏障推定。

取消模式的预算量子为 `frequency.div_ceil(10)`，正常模式仍为 `frequency.div_ceil(100)`；父级、class 和 context 总额保持，已用额度不会因取消补回。每个远端执行先安排早于保留截止的 timer observation；匹配取消 notice 的实际拦截必须来自非 timer 中断并发生在该截止之前。

预热完成显式唤醒 CPU0；远端 timer observation 发布后的取消推进依赖既有 CPU0 10 ms 前台扫描，没有新增 IRQ 写入 wake telemetry 的路径，也不声称仅靠观察唤醒即可推进。

实际调用按以下次序组合既有操作：

1. `threads::cancel::eligible/rendezvous` 令 CPU0 保持控制职责，远端 CPU 各持有一个唯一 dispatch。`exception` 检查真实 frame 的 spin 指令范围和关闭的 gate，发布对应 claim 的 timer observation 并继续执行；`service` 在共享事务中核对每个观察仍对应 Running claim。
2. `service` 调用 `cancel_group_fixed`，保存所有未完成 stop claims，检查 Manager、预算和 CPU 引用保持，要求 `begin_retirement` 返回 Busy；通过另一 retained sibling 重复取消并再次检查。初次及重复取消都发生在邮箱发布前。
3. 同一事务内调用 `stops::request` 发布精确 claims；解锁后发送 wake / IPI hints。丢通知、发布失败、超时或不能确认停止时，保留 grant、栈和 backing，不以通知替代硬件停止。
4. `context_switch` 捕获完整上下文并回到 permanent root / foreground stack。`parallel::complete` 调用 `complete_fixed` 后，先由 `check_unsettled` 逐个确认退休仍 Busy 且 pages / ASIDs / ledger 不变，再按真实 elapsed 调用 `Reservations::settle`，然后 `settle_fixed`，最后由 `threads::cancel::settled` 调用 `stops::settled` 确认邮箱。保留原始事件；不伪造 Exit / IRQ，不重放 SVC。
5. 全部四线程 terminal 且 active / grants / outstanding 为零后，原共享报告读取 stopped-only 数据并检查 `counter=16384`、`cohort=15`。随后以单进程形状执行退休、全 cohort 失效、引用排空、scrub 和一次 commit；CPU0 也属于必须确认的失效 cohort。

本矩阵有两个发布前保留检查，加上每个远端 captured-but-unsettled 的一次检查；`N=cpus-1`，因此 `retention_checks=retirement_busy=2+N`，2 / 4 CPU 分别为 3 / 5 次。计数必须来自真实检查，不能用预期常量代替检查执行。

每个远端收据绑定 claim、notice 和计时点，要求 `start < observed < requested <= intercepted <= returned <= settled`、`returned < deadline <= start+reserved`，以及 `elapsed=returned-start>0`。所有远端记录还必须具有同一个 requested 时间，且晚于全部 observed。时间记录描述观察，不构成释放资源的权限；实际状态转移仍由唯一执行 packet、原 grant、Manager 和退休工作包约束。Ready sibling 不需要伪造硬件返回，其 terminal 计数与运行中 sibling 的实际结算分别产生。

控制器通过已有共享事务保持身份和收据一致；IRQ 只使用 CPU-local 状态及原子 publication / notice，不取得管理器事务。EL0 执行、通知、维护操作和串口输出不跨越管理器锁或借用。允许修改的集合限于目标进程取消及其观察状态，其他进程、正常模式和库 API 的输入域／错误顺序保持。失败不得通过遗漏 claim、减少 cohort、跳过 ack 或重置计数获得成功。

硬件与 unsafe 边界包括 exception frame、完整 context capture、permanent-root / stack 返回、原子发布、AArch64 maintenance 和 coherent backing。真实调用者建立这些前提的实现属于待证明软件，不能转列为可信假设关闭 SGC-O05 / O06。Charon/Aeneas 对实际控制器、原子、IRQ 和汇编的提取／建模能力需独立验证；提取失败、工具失败和语义缺口分别记录，不预设成功。

## 依赖、变更和证明方案

system 的增量技术登记路径为 `docs/concurrency-thread-cancel-review.json`，复用 `scripts/concurrency_review.py` 的 schema 1，保持 `CONDITIONAL_MANUAL_REVIEW`、`whole_kernel_review=INCOMPLETE`、`grants_parallel_admission=false` 和 `NOT_RUN_BY_BINDING_CHECK`。其附加字段映射 SGC-R00–07、真实入口、SGC-O01–07、依赖及正反例；检查器验证输入绑定，不验证这些附加字段已经构成证明。源码摘要、唯一锚点和测试引用均须对应实际受审输入。

这份增量记录不刷新原并发总审计的冻结输入，也不声称全当前源码已经审阅。它不是 `verification/development/features.json` 的条目，不新增 required target，不授权修改遗留保护范围。

| 独立义务 | 证明责任 | 必须补齐的证明 |
| --- | --- | --- |
| SGC-O01 | `system/V00/T28` | process / thread 关闭、首次退出原因、wait termination、active Dying 到 quiesce 的生命周期与完整 frame |
| SGC-O02 | `system/V03/T00` | reserve/start/stop/capture/settle 的唯一 Owner 和 non-reused claim；请求不能证明停止 |
| SGC-O03 | `system/V03/T01`、`system/V03/T04` | 实际 Reservations 与内部 Ledger 的父级总账、一次结算、overshoot/debt 保持和 grant 排空 |
| SGC-O04 | `system/V03/T02`、`system/V03/T07` | 固定 cohort、精确 epoch、stop→invalidate→drain→reclaim；真实持有者集合完整性由组合层建立 |
| SGC-O05 | `system/V03/T03`、`system/V08/T01`、`system/V02/T02` | guard / IRQ / 原子发布／内存序及真实 context / root / stack / maintenance 的对应 |
| SGC-O06 | `system/V03/T04`、`system/V03/T07` | 控制器真实调用图、正常模式保持、全部 caller 前提、失败保留与跨核组合闭包 |
| SGC-O07 | `system/V03/T05` | 有限平台观察与声明范围对应；串口解析通过不推出一般活性、时间界或形式化正确性 |

以上义务保持 OPEN。现有 `wait-core`、`thread-references`、`object-waits` 以及 `SYS-WAIT-001` / `SYS-AUTH-001` 不覆盖该控制器、整组实际停止和跨核回收。完整 required gate 用于已登记范围的回归保护，保留其输入、工具、负例和收据有效性要求，不增加虚构定理映射、不减少旧目标、不刷新遗留哈希。

影响闭包包括 `src/user/parallel/threads/cancel.rs`、`threads/mod.rs`、`src/user/parallel.rs`、`parallel/budgets.rs` 和 `src/user/context_switch.rs` 的实际入口，并沿调用连接到 stop mailbox、Owner、Reservations / Ledger、ObjectPool、Manager 完成／结算和共享退休；镜像选择器与独立串口检查同时绑定。既有库被调用不代表其 caller 前提已经成立。输入域、退出原因、错误顺序、资源 frame 或 TCB 的变化必须列出语义差异并独立复核。

## 验收与修复规则

本提案的交付类型是**实验实现与限定运行证据**，`formal_acceptance=false`。依据 [开发规范](../../../docs/governance/proof-development.md)，带 OPEN 义务的实验可以运行和收集证据，不能标记为正式功能验收。

- 分别审查独立需求、实际源码、共享状态所有权和串口解析器。解析器变异只证明检查器敏感性，不冒充生产实现的形式化负例。
- 运行适用 Rust 单测、目标构建、协议检查、取消模式的 QEMU 2 / 4 CPU 确定性与多线程 TCG，以及原正常共享线程、私有取消和退休回归。主机测试、QEMU native EL0、Pi 5、性能分别记录；未运行项保持 NOT RUN。
- 使用精确 review base 执行 `scripts/check-formal.py check` 和完整 `run`；前者只产生 `METADATA_ONLY`，后者只有全部实际通过才产生 `REQUIRED_TARGETS_VERIFIED`。二者均不证明本取消功能；收据复核不冒充新证明执行。
- `check-feature.py` 将 `src/` 中的实验控制器视作生产输入。未闭合真实入口和组合义务时，不获得已证明函数体释放；功能门拒绝必须如实记录，不能写成 feature PASS，也不能通过刷新 legacy baseline、遮蔽源码或套用旧 theorem 消除拒绝。
- 发现实现违反独立需求时保留真实反例并修复；工具缺失、提取失败、超时和 checker 错误分别处理。未来正式验收需要实际目标／组合证明及独立受审的范围策略迁移，条件审阅记录本身不授予准入。
- required 重证、形式化功能准入、QEMU 有限证据、CI、合并／推送和发布分别记录。本切片不关闭 T00、完整 M07 / M08 或 V03，也不扩大历史 PASS。

## 实施结果引用

实施状态与实际历史记录统一从 [System 项目页](../../progress/archive/system.md) 引用；任务关闭条件见 [System 计划](../../plans/archive/system.md)。最终源码、镜像、配置、工具、proof 与收据身份由对应证据绑定，本提案不维护第二份任务状态。SGC-O01–07 未闭合时持续显式保留。
