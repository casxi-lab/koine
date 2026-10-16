# 共享线程组故障与整组取消

本批按 [SYS-GROUP-STOP-001](../../../docs/proposals/shared-group-stop.md) 推进 `system/M08/T00`、`system/M08/T02`、`system/M08/T03`。从 system `docs/audit-closure@d1e58983b0debe629c8580c34ba996522e60dbb8` 建立独立 `feat/shared-group-stop` 工作树；协调分支为 `docs/shared-group-stop`。实现提交 `0c082cbea71bc50d578eb1c903ab5874dbeba50c`。本批状态为 **RUNTIME_VALIDATED_FORMAL_OPEN**，不关闭 M08 或新增形式化范围。

## 功能与实际入口

固定共享地址空间的四线程完成既有原子汇合、16,384 次累加和完整 GPR/TLS/FP/SIMD 跨核迁移检查后，分别进入真实 EL0 空地址故障或通过 SVC 触发受权控制者整组取消。控制入口使用既有进程 CONTROL 句柄，不新增公共 syscall ABI。1 核验证未运行兄弟，2/4 核确认远端兄弟已处于非合作执行再触发；不会把单核交错当作同时运行。

实际 `parallel::complete` 消费 Manager 返回的精确 sibling stop，保留首次进程原因。运行中及已捕获未结算线程仍保有 CPU claim、grant 和资源；真正返回永久根与前台栈后才按账本、execution owner、stop notice 的顺序结算。捕获之后才发布的通知也能完成匹配确认，重复确认被拒绝。关闭后的线程不可再次调度。全部线程停止并结算后，沿用逐核失效、缺失确认拒绝、引用排空和 scrub 门，最终回收 103 页共同资源并保留父／类别累计消费。

直接相关审查覆盖生命周期、等待排除、权限、事务/发布/停止邮箱内存序、预算、实际返回和回收；新增三项 Publication 状态，词法清单为 146 项。并发清单 20 份绑定均有效，14 份间接受影响清单完成语义影响或无影响复核；新增共享组关闭论证仍为 CONDITIONAL_MANUAL_REVIEW，whole_kernel 为 INCOMPLETE。词法覆盖、输入摘要和人工论证均不代替形式化或弱内存证明。

此原生 profile 没有服务 registry 等待或 IPC budget loan；已有主机组合回归覆盖 Ready/Blocked/Running/已捕获状态、反向结算、late notice、重复操作与退休拒绝。它不验收通用应用准入、动态创建、全部服务 teardown 或任意共享撤权。

## 验证结果

所有最终 QEMU 收据重新核对当前源码、build、ELF 与协议检查器身份：

| 检查 | 结果 |
| --- | --- |
| 共享组 fault，1/2/4 核 × single/multi TCG × 三轮 | 18 次启动 PASS |
| 共享组 cancel，相同矩阵 | 18 次启动 PASS |
| 普通共享线程退出，相同拓扑与 TCG | 6 次启动 PASS |
| 私有域停止，2/4 核 × 两种 TCG | 4 次启动 PASS |
| 私有域退休，1/2/4 核 × 两种 TCG | 6 次启动 PASS |
| 完整 Rust library | 1,024 PASS，0 FAILED，6 既有 ignored |
| 共享线程协议／上下文协议 | 43／24 PASS，含伪造、缺失和错序拒绝 |
| 栈分析器／并发记录／静态清单回归 | 5／18／2 PASS |
| 格式、主机与实际并行目标 clippy、镜像构建 | PASS |
| 20 份并发摘要绑定、146 项声明、31 个改动文档本地路径、空白 | PASS，限定机械范围 |

最终矩阵共 **52 次 QEMU 启动**。此前两个 4 核探索运行通过，但发生在最后诊断计数修正前，不计入最终矩阵。过程中命令/工具失败与旧门拒绝日志保留；错误地尝试 system 不存在的文档脚本不计为文档检查通过，实际改动文件路径另行核验。

当前并行镜像限定直接调用链字节和为前台 54,864／59,312、异常 5,456／9,280（分别不含／含失败路径）；栈分析为 REVIEW_REQUIRED，完整最坏界 NOT_PROVEN。没有新增 Pi 5 验收或并行性能结论。

## 证明进展与拒绝边界

独立契约定义 GS-01–07；`verification/group-stop/obligations.json` 将初始化、权限、关闭、等待、通知、捕获、账本、组合、回收、并发、机器层和有限轨迹拆为 15 项父义务，全部 OPEN。完整生产源码未经改写复制后，七组实际入口均通过 Charon 抽取。

Owner 实际生成代码与五个手写 Lean 引理已经编译，覆盖取消 frame、幂等、Running/Captured claim 保留及取消后的 reservation 拒绝；公理库存仅含 `propext`、`Classical.choice`、`Quot.sound`，无 `sorryAx`。最新收据确认源码快照、当前工作树、proof、工具和 Lean binary 未变。结论为 **HELPER_LEMMAS_CHECKED_UNQUALIFIED**，不关闭实际 Manager 调用者或任一父义务。

其他实际根仍有具体限制：生命周期、group-close、completion 在 Aeneas 合并 `stop_thread` 借用上下文时失败；退休的循环提前返回不受支持；notice 原始指针身份不受支持；budget 生成结果含未知 Option 等操作公理，不接受。CAS 工具安装仅用于隔离诊断，尚未取得 system 工具资格及 full-MIR 对应；实际 firmware/assembly 调用者未由 host library 抽取。

现有正式门已实际尝试：`check-formal.py check` 仅 METADATA_ONLY；`run` 因缺少合格 Charon 安装而 REJECTED。feature `check/run` 因继承的 `ObjectPool::activate` 范围与当前每核 Activation 表示失配而 REJECTED。该旧范围仍指向 lifecycle.rs 与单个 Option<Key>，实际入口已位于 activation.rs；不能只改文件路径、摘要或冻结 baseline 后宣布恢复证明。

下一批先恢复独立 system 工具安装与资格，显式审查旧激活表示／target／projection／source-negative 的迁移，再修复实际抽取边界并完成初始化、状态保持、调用组合、并发/机器层义务及完整 required/feature 门。未证明软件不加入 TCB，旧证明义务和 baseline 来源保留。原生回归通过不解除这些要求。

## 精确证据

原始产物位于 system 的 `shared-group-stop` 工作树：

- 聚合 `artifacts/group-stop-validation/20261016/summary.json`；SHA-256 `5a9eef5f93e52ae69c7780f8caef354e4062814f5741baa703472c540d637b4b`；绑定 1,493 个版本输入和全部日志。
- ELF SHA-256 `bd5d1ead7e358483cec5f3f25fc9aacb8b5db15e7c9b45153e25d1ab4f794a09`。
- 五组 QEMU `artifacts/qemu-parallel/` 目录依次为 `20261016T224356.624562Z`、`20261016T224408.719642Z`、`20261016T224420.844129Z`、`20261016T224424.931469Z`、`20261016T224428.317875Z`，每组保留 summary、原始串口与逐次镜像。
- 实际 helper 证明 `artifacts/formal/group-stop-pilot/20261016-ownership-checked/receipt.json`；SHA-256 `614b9417a0734105abf2df8f360e7455ef9178483c33d2610d27a4e032e663a9`。
- 七根首次诊断 `artifacts/formal/group-stop-pilot/20261016-env/receipt.json` 保留旧快照，并明确 worktree_matches_snapshot=false；不能冒充最终候选全量证明。
- required 拒绝 `artifacts/formal/runs/20261016T224252Z-8293776e/receipt.json` 与 `artifacts/group-stop-formal-run.log`；feature 拒绝在 `artifacts/group-stop-feature-check.log`、`artifacts/group-stop-feature-run.log`。
- 提交及远端身份另存同聚合目录 `commit-binding.json`；源码与暂存 Git blob 全量一致才提交，成功推送后才回读并登记精确主题分支。

本批首次推送被自动审批拦截，未执行外传；用户随后明确批准两个仓库和主题分支。system `feat/shared-group-stop@0c082cbea71bc50d578eb1c903ab5874dbeba50c` 与 build `docs/shared-group-stop@a23f228b5ee9f91489b43494db9e43fb39e673d6` 均已推送并回读精确远端 ref。本条补记继续保存到同一已授权协调分支。不合并 main、不发布镜像、不操作硬件、不同步 Linear。M07/T00、M14/T00 在另一工作线并行且保持未完成，完整生态最终范围不缩减；当前功能仅以直接相关审计为前置。
