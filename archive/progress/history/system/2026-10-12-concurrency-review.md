# 所选并发路径的源码绑定审查与 GIC 顺序验证

日期：2026-10-12（America/Los_Angeles）。对应 `system/M08/T00` 与 E01 的适用内存序／通知检查，沿用 [目标校准](2026-10-12-scope-calibration.md) 的审计优先顺序。实现提交为 `d336d5418ec0b06393cfa5b26030aa50c54f2db9`，分支 `feat/runtime-foundations`，父提交 `403ef159f561aa4295d6ad218a04868e3870b559`。

## 本次关闭的缺口

既有静态／unsafe 清单能检测覆盖和源码变化，但不包含所选同步路径的逐步论证。本次在 system 的 `docs/concurrency-review.json` 和技术说明中增加五条有条件人工审查记录，关联 26 个完整输入文件的摘要、唯一源码／测试锚点、所有权、内存序、锁序、失败保留、前提与未覆盖范围。

| 记录 | 本次审查边界 | 保留限制 |
| --- | --- | --- |
| publication | 唯一初始化、Release/Acquire 发布、不可变读取 | 实际缓存准入、负载内部指针寿命另审 |
| resource-transaction | 独占控制器交接、有界事务、IRQ 排除和拥有型执行包 | 全部回调时间界、所有 unsafe 别名另审 |
| stop-mailbox | 全 SeqCst 快照、精确执行身份、非回绕复用 | 请求／观察不代表线程实际停止 |
| stop-completion | 有限私有域／服务调用者实际返回、预算结算后确认 | 共享组原生故障／强制终止、全部服务 teardown 仍开放 |
| work-hint-and-gic | 持久工作标记、Busy 重发、idle 交接、SGIR 和 EOI 顺序 | WFI／缓存平台前提、实机应用唤醒及最坏时延仍开放 |

绑定完整文件只用于检测变更，不表示已经审查其中全部函数或 unsafe。检查器只返回 `BINDINGS_VALID`，明确保留 `whole_kernel_review=INCOMPLETE`、`grants_parallel_admission=false` 和 `test_execution=NOT_RUN_BY_BINDING_CHECK`；测试执行与收据另列。没有自动刷新摘要入口。

GIC 既有实现的屏障顺序正确，但测试只计数，无法拒绝把两个屏障都移到发送之后。本次仅加强 `src/arch/aarch64/gic_sgi/tests.rs`，分别对指定目标和单核 self-filter 验证 `barrier → SGIR write → barrier`。隔离副本的错序变异保留原来的两次屏障，精确触发两项顺序测试失败，其余四项通过；未改真实驱动。

## 验证与收据

system 内原始目录为 `artifacts/concurrency-review-validation/20261013T064309.430462Z/`。最终 `final-checks.json` 的 SHA-256：`063811f37c9f70e37ac963903edcac4b1fb813908da6ad74fd69125091e3f59c`。

- 1,047 个输入在检查前后逐文件一致，并另关联到提交 tree；26 个审查输入绑定通过。
- Rust 主机测试 1,009 PASS、6 个显式忽略；主机严格 lint、格式和空白检查通过。
- Python 全量最终 730 PASS，包含新增 12 项绑定检查器回归：源码变化、歧义锚点、缺失论证／限制、重复键、路径与软链接、过度验收声明及读取中变化拒绝。
- 初次全量 Python 的一项 LLVM 符号化调用超时，保存在原 `summary.json`／`python-all.log`；独立符号化 12 项及随后全量 730 项在相同源码、工具和时限下通过。重跑时没有同时执行 Cargo 检查；超时根因未确定，不删除首次失败或声称已修复工具超时。
- GIC 原始隔离副本 6 PASS；错序副本得到预期 2 FAIL／4 PASS。该反例只验证测试能识别适配器调用错序，不证明硬件屏障语义或弱内存性质。
- 静态清单 143 项、unsafe／汇编清单 186 文件／911 处保持一致；402 个本地 Markdown 路径通过，不含远程 URL 或锚点验证。
- 固件生产输入未变化，源码差异仅在 `cfg(test)` 子模块、审查文档及主机工具。本次未重建或运行 QEMU／Pi 5，没有新板级验收，也未操作 TFTP、继电器或存储卡。

## 剩余工作与状态

M08/T00 继续 IN PROGRESS / QUALIFIED。本次不关闭任何 Task，不把五项有条件论证解释为全文件／全内核审查或并行准入。剩余包括启动／每核状态、全部共享与动态 unsafe 所有权、预算与等待寿命、映射／失效／回收、运行时及服务准入、平台与进展假设。

M07/T00、M14/T00 的完整配置、依赖、许可和接口／测试关系仍按 [收敛顺序](../../../plans/archive/system.md#本阶段收敛与关闭检查) 先完成。之后依次推进一般 ELF／SDK／sysroot、共享运行时机制、Go 切片与完整通用／板级并行门。E03、E05/E06 继续暂缓，E01/E02/E04 的正确性证据与候选性能比较保持区分。

本批为本地提交，未合并、推送或同步 Linear。既有实际执行范围仍见 [共享线程组](2026-10-12-parallel-threads.md) 和 [Pi 5 固定映射四核](2026-10-12-pi5-smp.md)。
