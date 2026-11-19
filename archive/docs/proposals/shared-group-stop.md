---
kind: proposal
id: SYS-GROUP-STOP-001
status: superseded
decided_by: [ADR-0017]
---

# SYS-GROUP-STOP-001：共享线程组故障与整组取消

- 稳定提案 ID / 规格版本：`SYS-GROUP-STOP-001` / 1。
- 责任仓库：casxi-system；QEMU virt、Cortex-A76、固定拓扑 1/2/4 核、同地址空间线程。
- 对应能力：CAP-23；功能 `system/M08/T00`、`system/M08/T02`、`system/M08/T03`；证明 `system/V00/T05`、`system/V00/T28`、`system/V03`、`system/V07/T02`（准入；原 `system/V06/T01–T02` 已结案）。
- 需求依据：进程隔离、整组终止、跨核累计预算与安全回收；普通兄弟线程退出仍保留其他线程运行。
- 提案工作状态：IN PROGRESS；执行与验收事实只在项目页和证据记录维护。

## 需求与独立契约

system 的 `verification/group-stop/contract.md` 是本功能独立契约与实际入口义务的权威位置；GS-01–07 分别要求：关闭准入与首次原因保持、全部线程状态与等待处理、精确停止通知、真实捕获与一次预算结算、捕获后通知竞争、全核失效后安全回收，以及原生故障/取消运行验证。

正例为同一进程至少两个运行中线程：一个发生真实 EL0 故障或控制者发起整组取消，兄弟线程由中断返回，累计预算结算后全部停止并回收。单核另验 Ready 成员，不伪称同时运行。反例包括权限不足、旧代次、重复结算、异常捕获后才发布通知、等待未排空、缺失 CPU 确认与重复回收。所有允许的 Ready/Blocked/Running/Stopping/已捕获未结算状态均在输入域，不通过收窄前提消除竞争。

## 直接相关审计和实现边界

只把线程生命周期、等待、共享 owner/锁序、原子发布、CONTROL 权限、预算和回收路径的审查作为前置。完整生态的既有审计记录由 system/M07/T00、system/M14/T00 登记簿汇总并 HANDOFF 给具名接收任务（二者按 ADR-0013 决策 6 暂停），不阻塞无关内核功能；完整生态最终范围不缩减。

实际入口包含 `Manager::cancel_group_fixed/complete_fixed/settle_fixed`、ObjectPool 终止/静止、原生 `parallel::complete`、停止邮箱、IRQ/context switch 和 staged retirement。状态变更由共享事务串行化；硬件执行与中断通知不持有 Manager 借用。请求不释放活跃 CPU/预算/栈；真实返回后才结算，最后全核失效和引用排空后 scrub/释放。

## 激活依赖的显式规格迁移

共享组派发依赖当前每核 Activation 收据。system 的 `verification/group-stop/activation-migration.md` 以 `SYS-ACTIVATION-MIGRATION-001` 独立规定两种实际激活入口的完整输入域、错误优先级、完整拒绝 frame、owner 全 key 校验、0–255 原始 CPU 输入和 serial 耗尽语义。损坏元数据必须普通拒绝，不能 panic；计数耗尽不能重新使用旧 serial。

旧 OW-13 的单一 active 表示与当前行为并不等价，必须版本化替代并另证兼容关系。旧契约、定理、负例和冻结来源保留；当前新入口须在全部可表示输入上证明，再对明确兼容域连接旧规格。初始化、其他 OW/REF 义务继续对真实当前源码重证，不能用历史收据释放新 body，也不能只移动路径或刷新整个 baseline。`quiesce_on`、生命周期保持及原生调用组合仍是独立义务，不从两入口修复推定完成。

system 的 `verification/group-stop/obligations.json` 将上述依赖分解为构造、全域入口、派发失败处理、分阶段收据关系、同池 serial 保持和版本兼容六个子义务，并连接原有父义务；具体入口和证明要求统一维护在该映射中，列入映射本身不构成证明或准入。

## 证明和运行验证

初始化、状态保持、权限检查、生命周期、预算、通知和回收须连接真实调用者。未证明软件依赖保持 OPEN，不能改列 TCB。现有 required 证明保留；新增目标/范围需独立审查策略迁移，不刷新遗留快照绕过。真实生产 Rust 提取、独立规格精化、有效源码负例、完整 required 与 feature gate 共同构成证明门。

适用普通验证包括实际方法的线程状态/竞争/拒绝回归、全部 Rust library、目标构建、协议反例、原生 QEMU 1/2/4 核 single/multi TCG 故障/取消、普通共享线程退出与既有停止/回收回归。QEMU 必须保留缺少确认时拒绝回收及回收后 timer/idle/UART 检查。Pi 5、最坏时间界和弱内存证明独立列界，不从 QEMU 推定。

发现生产错误按契约修复；工具错误在工具边界修复。原始日志属于 system `artifacts/`；当前状态见 [System 项目页](../../progress/archive/system.md)。
