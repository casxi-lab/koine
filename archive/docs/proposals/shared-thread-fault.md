---
kind: proposal
id: SYS-GROUP-FAULT-EXP-001
status: superseded
decided_by: [ADR-0017]
---

# SYS-GROUP-FAULT-EXP-001：固定共享线程组的真实故障实验

- 稳定提案 ID / 规格版本：`SYS-GROUP-FAULT-EXP-001` / 1。
- 责任仓库与配置：casxi-system；AArch64、`smp-scheduler-test`、QEMU virt/Cortex-A76、2 / 4 CPU、预创建单进程四线程、固定共享映射，显式 `--threads-fault`。
- CAP / 功能责任：CAP-23；`system/M08/T02`、`system/M08/T03`；不关闭 T00。
- 证明责任：`system/V00/T28`、`system/V02/T02`、`system/V03/T00`–`system/V03/T04`、`system/V03/T07`、`system/V08/T01`。实际入口登记与 SGF-O01–08 位于 system `docs/concurrency-thread-fault-review.json`。
- 当前状态只维护在 [System 项目页](../../progress/archive/system.md)，关闭条件见 [System 计划](../../plans/archive/system.md)；遵循 [证明驱动开发规范](../../../docs/governance/proof-development.md)。

## 需求与范围

本提案推进真实 EL0 同步故障到整组关闭的原生接线。它复用 [整组取消提案](shared-thread-cancellation.md) 的 Owner、停止邮箱、原预算结算和共享退休契约，新增的触发原因是实际故障。不能用直接调用取消、损坏保存上下文或人为构造 Outcome 代替该成功见证。

四线程先完成原有共享计数 16384、cohort 15、全部 CPU 迁移以及完整 GPR / NZCV / TLS / FP/SIMD / 栈检查。其后 CPU1..N-1 各运行 thread0..N-2；CPU0 等待这些 exact claim 的真实 timer observation，再分派 thread3 执行精确标记的空地址读取。2 CPU 时另有两个 Ready sibling；4 CPU 时没有 Ready sibling。所有原正常与取消选择器、预算总额及检查保持。

安全目标是保留首次退出原因、唯一执行身份、原始故障事件和完整资源义务。有限 QEMU 运行须在保留截止内结束；其进展不构成任意调度公平性、WCET 或性能结论。Pi 5、动态创建、动态 VM、完整运行时端口不在本切片内。

| 需求 | 可观察成功与失败 | 实际入口 | 独立义务 | 有限验证 |
| --- | --- | --- | --- | --- |
| SGF-R00 | 不变选择器显式启用故障，原 normal/cancel、完整数据与寄存器 oracle 保持 | `threads::mode/prepare`、`fault::enabled/eligible` | SGF-O06/O07 | 不支持配置拒绝；正常和取消独立回归 |
| SGF-R01 | CPU0/thread3 的真实 lower-EL read translation abort；原 ESR/ELR/FAR、有效保存上下文、完整寄存器检查；保留 Fault 首因 | `context_switch::dispatch` → `threads::fault::aborted`；`parallel::execute` → `Prepared::stopped` | SGF-O01/O02/O06/O07 | 精确 load PC、EC=0x24、IL=1、FSC=6、FAR=0、vector=8；同 root PAR 仅交叉核对；拒绝 synthetic/invalid-context 替身 |
| SGF-R02 | 只消费故障源 `complete_fixed` 返回的 exact sibling_stops；源 CPU 不发停止；共享事务发布、事务外唤醒 | `Manager::complete_fixed` → `fault_process/close_process_owners` → `fault::captured` → `stops::request` | SGF-O02/O03/O06/O07 | Running/Ready/Blocked 与已捕获状态；缺 claim、错身份、重复或迟到通知不能假成功 |
| SGF-R03 | 每个实际捕获后尚未结算时退休 Busy；原 Reservations、Manager、remote ack 依次完成，源无虚构 ack | `parallel::complete`、`fault::captured/settled`、`Reservations::settle`、`Manager::settle_fixed` | SGF-O03/O04/O06/O07 | source + remote 共 N 次 Busy；保留原 grant、一次收费和 elapsed，重复结算/确认拒绝 |
| SGF-R04 | 四线程 terminal、active/grants/outstanding 为零后，一次整组失效、引用排空、清零与回收 | `fault::report`、`threads::report`、`parallel::reclaim` | SGF-O05/O06/O07 | 保留原全 cohort ack、延迟最后 ack、旧映射 fault、103 页清零和单一 root/ASID 释放检查 |
| SGF-R05 | 最终源码/镜像/启动代次/配置/验证器/原始记录绑定；故障与回收故障分别留证 | `qemu_parallel.py`、`parallel_thread_fault_protocol.py`、对应宿主测试 | SGF-O08 | 错 PC/ESR/FAR/PAR、漏记录、错顺序、漏计源耗时、提前回收拒绝；parser 反例不冒充生产实现证明 |

## 独立状态与资源契约

状态由共享 process、四线程身份与首次退出原因、Owner、exact Claim、原 aggregate Reservations、停止邮箱、CPU-local fault/IRQ observation 和唯一共享退休构成。固定 CPU cohort 为 2 或 4；沿用 checked 计时、代次及整数拒绝语义。

初始化要求全部线程具有 Ready 的有效完整上下文、共同 root/ASID/backing 及独立栈/TLS；预热完成后四者均停在关闭 gate，已访问全部 CPU，所有旧活动 grant 已结清。CPU0 仅在每个 remote 的真实 timer observation 仍对应 Running claim 时准入故障源。CPU0 进展保留既有 10 ms 前台扫描假设，最终阶段量子 100 ms，父/类别/线程总额不增加。

故障入口检查实际 private kernel stack、lower-EL frame 和当前 root/ASID；frame 保留原 ESR/ELR/FAR。补充 AT S1E0R 读取同 root 的 PAR，不能切换 root、调用需要静止 siblings 的空指针探针、修改原 frame 或借用 Manager。完整 capture 返回 permanent root/foreground stack 后才形成唯一 Stopped packet，并以有效上下文的 `Some(Outcome::Fault)` 进入 Manager。

首次故障关闭所有仍存活的线程。Ready/Blocked 无需虚构硬件停止；Running/Stopping 保留 exact claim 并请求实际停止；已完成但未结算的 Owner 保持 Stopped 并保留原 grant。已有 Exited/Terminated/Fault 原因不会被改写。关闭不能重新准入或恢复已消耗预算，也不能影响其他进程。

资源分阶段释放：ObjectPool CPU 引用在该 CPU 实际捕获并 quiesce 后释放；Manager active 槽与原 grant 保留到各自 settlement；共享映射、栈、页和 ASID 保留到全部停止、结算、全 cohort TLBI acknowledgement、引用排空及 scrub 后的一次 retirement commit。metadata Dead、停止请求、IPI 或串口计数都不是提前回收权限。

故障源 completion 返回的 sibling_stops 必须恰好等于已观察 remote claims。通知在同一事务发布，hint 在释放事务后发送。每个捕获后、预算结算前执行一次 Busy 检查，共 N 次；预算、Manager 结算后才确认 remote notice，源没有 mailbox。所有运行中、等待确认、错误或争用状态均保留义务，不通过减少 cohort、清空计数或重放 EL0 获得成功。

时间关系是 source `start < faulted <= returned <= requested <= settled`；remote `start < observed < source.start` 且共享同一 `requested <= intercepted <= returned <= settled`。各自 `elapsed=returned-start>0`、`returned<deadline<=start+reserved`，source 和 remote 总耗时均计入 aggregate charge。普通共享数据与完整 oracle 保持。

本原生矩阵只覆盖基本 fault。兄弟已实际返回但尚未 complete 时，元数据仍需返回停止 claim、保留唯一旧 Returned 并对晚 notice 结算确认；兄弟已 complete 但未 settle 时，不再发停止、不再释放 CPU 引用、原 grant 必须结清，旧 Completion.terminal 不能覆盖最新 Owner 状态。这两个窗口由有限宿主回归检查，原生覆盖仍为 NOT RUN。Blocked、先前 terminal、重复关闭及持有 sibling 引用阻止回收也不能由本矩阵外推为原生覆盖。

## 证明与影响闭包

| 义务 | 未闭合范围 |
| --- | --- |
| SGF-O01 | 实际 lower-EL 指令、root/ASID、frame、完整 context 与汇编返回对应 |
| SGF-O02 | Object 生命周期、首次原因、全部 sibling 状态/wait、无复活与无关进程 frame |
| SGF-O03 | 唯一 claim、Owner 状态、notice 代次、原子发布、迟到/重复拒绝与捕获后协调 |
| SGF-O04 | 原 Reservations 与内部 Ledger、一次计费、父/类别/线程总账、debt/overshoot 与失败保留 |
| SGF-O05 | 全部实际持有者、固定 cohort/epoch、descriptor→TLBI→drain→scrub→commit |
| SGF-O06 | guard/IRQ、CPU-local publication、弱内存、coherent backing 和机器维护对应 |
| SGF-O07 | 实际控制器全部分支/调用者/失败路径组合，正常与取消行为保持 |
| SGF-O08 | 固定平台证据与范围对应，binary、Pi 5、公平性/WCET/性能分别验收 |

全部义务保持 OPEN。新状态所有权和实际调用影响闭包由 system 增量 JSON 绑定；包括 `user/parallel.rs`、`context_switch.rs`、`parallel/budgets.rs`、`threads/{mod,fixture,fault}.rs`、`probe.S`，以及被调用的 Manager/Object/Owner/Reservations/stop/retirement。低层调用者必须建立的前提仍是待证明软件，不能转列 TCB 消除缺口。库未修改不代表组合已被证明。

增量 JSON 只获得 `CONDITIONAL_MANUAL_REVIEW`，`whole_kernel_review=INCOMPLETE`、`grants_parallel_admission=false`。它不是新的 required proof target，不刷新历史全仓审阅、legacy hashes 或 feature registry。既有 wait-core/thread-references/object-waits 全门仍执行；实际拒绝、工具错误与未运行分别记录。累积实验分支使用原 `bd5112b` review base，不能改用取消提交来隐藏先前未证明变更。

## 验证与交付

运行实际 Rust host 用例、独立协议反例、宿主/目标 clippy、构建，以及 2/4 CPU 两种 TCG 的真实故障；同时回归正常共享线程、显式整组取消、私有取消和 IPC。保留首次失败及修复记录，在稳定最终源码上重新留证。验证器只证明对错误证据敏感，不能代替真实入口精化。

执行完整 required 门、feature 门和元数据检查；`METADATA_ONLY` 不叫 proof PASS，门拒绝不能叫正式功能验收。发现真实生产缺陷按契约修复并保留反例；工具问题在工具边界修复，不能收窄源码或降低业务要求。交付类型为实验实现及限定证据，`formal_acceptance=false`。提交/推送、合并、CI、Pi 5 和正式 M/V 验收分别记录。

完整生态缺口不在本切片处理；既有记录由 system/M07/T00、system/M14/T00 登记簿汇总并 HANDOFF 给具名接收任务（二者按 ADR-0013 决策 6 暂停）。当前切片审阅其直接依赖和实际安全/证明义务，不等待所有生态审计关闭才开始内核实现，也不把机制实验视作完整运行时实现。
